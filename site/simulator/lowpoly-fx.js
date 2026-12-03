// 9e Simulator · web3d prototype: low-poly powder smoke, muzzle flashes, cartridge paper and dust (window.LPFX).
// Classic script; needs the global THREE of the three.js r180 WebGPU build (window.THREE with THREE.TSL), and works on
// both of its backends (WebGPU and the WebGL2 fallback). View only: it never changes the game's rules.
//
// Design (see docs/LOWPOLY_FX.md):
// - Three instanced meshes, one draw call each: smoke and dust puffs (faceted icospheres), flashes, paper bits.
// - Every particle is written once, when it is born, into a ring-buffer pool of instanced attributes (origin, birth
//   time, velocity, life, seed, size). The vertex stage (TSL) computes its whole life in closed form from the current
//   time, so the CPU does no per-particle work per frame and nothing is allocated after creation.
// - Wind is integrated on the CPU into one uniform (metres travelled since the start); a puff drifts by the
//   difference between that value now and at its birth, so a change of wind moves all the smoke smoothly.
// - Fading uses a screen-space dither (discard), so the smoke stays opaque, sorts correctly and needs no blending;
//   puffs also thin out near the camera to keep the game readable.
//
// API:
//   const fx = LPFX.create(scene, { quality: 'medium', ground: (x, z) => 0, seed: 1, nearFade: [3, 12] });
//   fx.volley(points, dir, spread)   points: [{x,y,z}] muzzle positions; dir: {x,y,z} aim; spread: seconds of ragged
//                                    fire (number) or an array of per-point delays.
//   fx.shot(point, dir, delay)       one musket.
//   fx.cannon(point, dir, delay)     a gun (bigger flash and cloud).
//   fx.update(dt, wind)              wind: {x, z} in m/s (or [x, z]).
//   fx.setQuality('low'|'medium'|'high'), fx.clear(), fx.dispose(), fx.stats()
(function () {
  'use strict';

  const QUALITY = {
    //          smoke pool, puffs per musket, life (s) min..max, paper bits, dust puffs
    low:    { pool: 1500, puffs: 5,  life: [7, 11],  paper: 1, dust: 1 },
    medium: { pool: 2600, puffs: 8,  life: [10, 16], paper: 2, dust: 2 },
    high:   { pool: 4000, puffs: 12, life: [13, 20], paper: 3, dust: 2 },
  };
  const FLASH_POOL = 512, PAPER_POOL = 1024;

  function rng(seed) {                                    // mulberry32: deterministic, allocation-free
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0; let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // A pool of instances whose attributes are vec4s, written in a ring.
  function Pool(T, geo, n, names) {
    const g = new T.InstancedBufferGeometry();
    g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
    g.instanceCount = 0;
    const attrs = {};
    for (const k of names) {
      const a = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4);
      a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); attrs[k] = a;
    }
    // A born-dead slot: birth far in the future would show it later, so mark every slot as long dead.
    for (let i = 0; i < n; i++) { attrs[names[0]].array[i * 4 + 3] = -1e6; attrs[names[1]].array[i * 4 + 3] = 0.001; }
    return { geo: g, attrs, n, next: 0, used: 0, lo: n, hi: -1, wrapped: false };
  }
  function slot(p) {
    const i = p.next; p.next = (p.next + 1) % p.n; if (p.next === 0) p.wrapped = true;
    if (p.used < p.n) p.used++;
    if (i < p.lo) p.lo = i; if (i > p.hi) p.hi = i;
    return i;
  }
  function flush(p) {
    if (p.hi < 0) return;
    for (const k in p.attrs) {
      const a = p.attrs[k]; a.clearUpdateRanges();
      if (!p.wrapped) a.addUpdateRange(p.lo * 4, (p.hi - p.lo + 1) * 4);
      a.needsUpdate = true;
    }
    p.geo.instanceCount = p.used; p.lo = p.n; p.hi = -1; p.wrapped = false;
  }
  function put(a, i, x, y, z, w) { const r = a.array, o = i * 4; r[o] = x; r[o + 1] = y; r[o + 2] = z; r[o + 3] = w; }

  function create(scene, opts) {
    opts = opts || {};
    const T = window.THREE, L = T.TSL;
    const { Fn, vec3, vec4, float, attribute, instancedDynamicBufferAttribute, uniform, positionLocal, cameraPosition, exp, sin, cos,
      smoothstep, mix, clamp, max, min, normalize, cross, screenCoordinate, fract, Discard, If, varying } = L;
    const ground = opts.ground || (() => 0);
    let Q = QUALITY[opts.quality] || QUALITY.medium, rand = rng(opts.seed || 1);

    const uNow = uniform(0), uWind = uniform(new T.Vector2(0, 0)), uNear = uniform(new T.Vector2(...(opts.nearFade || [3, 12])));
    const uSun = uniform(new T.Color(opts.smokeColor || '#f4ece0')), uDust = uniform(new T.Color(opts.dustColor || '#cdb894'));
    let now = 0; const W = [0, 0];

    // Dither threshold from the screen position (4x4 ordered pattern plus a little hash), used to fade opaque parts.
    const dither = Fn(() => {
      const p = screenCoordinate.xy.floor();
      const b = fract(p.x.mul(0.5).add(p.y.mul(0.25)).add(fract(p.x.mul(0.25)).mul(0.5)).add(fract(p.y.mul(0.5)).mul(0.125)));
      return fract(b.add(fract(sin(p.x.mul(12.9898).add(p.y.mul(78.233))).mul(43758.55)).mul(0.11)));
    });
    // Rotation of a local vertex by two angles (about Y, then X): cheap random orientation of a puff.
    const rot2 = (v, a, b) => {
      const ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b);
      const x1 = v.x.mul(ca).add(v.z.mul(sa)), z1 = v.z.mul(ca).sub(v.x.mul(sa));
      return vec3(x1, v.y.mul(cb).sub(z1.mul(sb)), v.y.mul(sb).add(z1.mul(cb)));
    };

    // ---------- smoke and dust ----------
    // a0: origin xyz, birth · a1: velocity xyz, life · a2: wind-at-birth xz, seed, size · a3: rise, tone (0 smoke, 1 dust), heat, -
    const sGeo = new T.IcosahedronGeometry(1, 1);
    let smoke = Pool(T, sGeo, Q.pool, ['a0', 'a1', 'a2', 'a3']);
    function smokeMaterial(P) {
      const A = k => instancedDynamicBufferAttribute(P.attrs[k], 'vec4');
      const a0 = A('a0'), a1 = A('a1'), a2 = A('a2'), a3 = A('a3');
      const vAge = varying(float(0), 'vAge'), vFade = varying(float(0), 'vFade'), vUnder = varying(float(0), 'vUnder');
      const m = new T.MeshLambertNodeMaterial({ flatShading: true });
      m.positionNode = Fn(() => {
        const t = uNow.sub(a0.w), life = a1.w, q = clamp(t.div(life), 0, 1), seed = a2.z, size = a2.w, dust = a3.y;
        const alive = t.greaterThanEqual(0).and(t.lessThan(life));
        // forward burst with drag (k = 2.2 for smoke, 3.5 for dust), buoyant rise, wind drift, slow wobble
        const k = mix(1.9, 3.5, dust), burst = float(1).sub(exp(t.negate().mul(k))).div(k);
        const windK = mix(0.55, 0.95, fract(seed.mul(7.31))).mul(smoothstep(0, 1.5, t).mul(0.6).add(0.4)).mul(float(1).sub(dust.mul(0.5)));
        const drift = uWind.sub(a2.xy).mul(windK);
        const wob = vec3(sin(t.mul(0.37).add(seed.mul(17))), sin(t.mul(0.29).add(seed.mul(9))).mul(0.5), cos(t.mul(0.33).add(seed.mul(13)))).mul(min(t.mul(0.08), 0.5));
        const centre = a0.xyz.add(a1.xyz.mul(burst)).add(vec3(drift.x, min(a3.x.mul(t), 1.1).add(burst.mul(0.1)), drift.y)).add(wob);
        // grows fast out of the muzzle, keeps swelling, shrinks a little at the very end
        const grow = float(0.3).add(float(0.7).mul(float(1).sub(exp(t.negate().mul(2.2))))).add(t.mul(mix(0.025, 0.1, dust)));
        const r = min(size.mul(grow), 1.5).mul(float(1).sub(smoothstep(0.55, 1.0, q)));
        const lv = rot2(positionLocal.mul(vec3(1, 0.82, 1)), seed.mul(6.28), seed.mul(3.1));
        vAge.assign(t); vUnder.assign(lv.y.mul(0.5).add(0.5));
        // fade: end of life, birth (a few ms), near the camera
        const dc = cameraPosition.distance(centre);
        vFade.assign(smoothstep(uNear.x, uNear.y, dc));
        return alive.select(centre.add(lv.mul(r)), vec3(0, -1e5, 0));
      })();
      m.colorNode = Fn(() => {
        const base = mix(uSun, uDust, a3.y);
        const under = smoothstep(0.05, 0.85, vUnder);                     // darker and warmer underneath
        const tone = float(0.94).add(fract(a2.z.mul(31.7)).mul(0.1));     // each puff a little lighter or darker
        return vec4(base.mul(mix(vec3(0.68, 0.65, 0.63), vec3(1, 1, 1), under)).mul(tone), 1);
      })();
      // the fresh puff glows with the flash for a moment
      m.emissiveNode = vec3(1.0, 0.55, 0.18).mul(exp(vAge.negate().mul(10)).mul(2.6).add(exp(vAge.negate().mul(1.2)).mul(0.22)).mul(a3.z)).add(mix(uSun, uDust, a3.y).mul(vec3(0.2, 0.18, 0.15)).mul(mix(0.5, 1.0, vUnder)));   // flash glow, plus sky fill so the shade stays light
      m.opacityNode = Fn(() => { If(vFade.lessThan(dither()), () => { Discard(); }); return float(1); })();
      return m;
    }
    const sMesh = new T.Mesh(smoke.geo, smokeMaterial(smoke));
    sMesh.frustumCulled = false; sMesh.castShadow = !!opts.smokeShadows; sMesh.receiveShadow = false; sMesh.renderOrder = 6;
    scene.add(sMesh);

    // ---------- muzzle flashes ----------
    // a0: origin xyz, birth · a1: dir xyz, life · a2: length, seed, big, -
    function flashGeometry() {
      const parts = [];
      const jet = new T.IcosahedronGeometry(1, 0); jet.scale(0.26, 0.26, 0.85); jet.translate(0, 0, 0.75); parts.push(jet);
      const core = new T.IcosahedronGeometry(1, 0); core.scale(0.34, 0.34, 0.3); core.translate(0, 0, 0.12); parts.push(core);
      for (let i = 0; i < 2; i++) {                                         // side petals
        const c = new T.ConeGeometry(0.1, 0.55, 4, 1); c.rotateX(Math.PI / 2); c.translate(0, 0, 0.27);
        c.rotateY((i % 2 ? 1 : -1) * 0.45); c.rotateZ(0.4); c.translate(0, 0, 0.18); parts.push(c);
      }
      const P = [];
      for (const p of parts) { const n = p.index ? p.toNonIndexed() : p; P.push(...n.attributes.position.array); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
      return g;
    }
    const flash = Pool(T, flashGeometry(), FLASH_POOL, ['a0', 'a1', 'a2']);
    const fMat = (() => {
      const A = k => instancedDynamicBufferAttribute(flash.attrs[k], 'vec4');
      const a0 = A('a0'), a1 = A('a1'), a2 = A('a2'), vZ = varying(float(0), 'vZ'), vQ = varying(float(0), 'vQ');
      const m = new T.MeshBasicNodeMaterial();
      m.positionNode = Fn(() => {
        const t = uNow.sub(a0.w), life = a1.w, q = clamp(t.div(life), 0, 1), alive = t.greaterThanEqual(0).and(t.lessThan(life));
        const f = normalize(a1.xyz), r = normalize(cross(f, vec3(0, 1, 0))), u = cross(r, f);
        const sc = a2.x.mul(smoothstep(0, 0.18, q)).mul(float(1).sub(q.mul(q).mul(0.6)));
        const lp = positionLocal, roll = a2.y.mul(6.28);
        const lx = lp.x.mul(cos(roll)).sub(lp.y.mul(sin(roll))), ly = lp.x.mul(sin(roll)).add(lp.y.mul(cos(roll)));
        const wid = mix(1.0, 1.25, q);
        vZ.assign(lp.z); vQ.assign(q);
        const w = r.mul(lx.mul(wid)).add(u.mul(ly.mul(wid))).add(f.mul(lp.z.mul(mix(1, 1.15, a2.y))));
        return alive.select(a0.xyz.add(w.mul(sc)), vec3(0, -1e5, 0));
      })();
      m.colorNode = Fn(() => {
        const hot = vec3(2.2, 1.2, 0.2), warm = vec3(1.7, 0.36, 0.02);
        return vec4(mix(hot, warm, smoothstep(0.1, 1.2, vZ).add(vQ.mul(0.5)).min(1)), 1);
      })();
      return m;
    })();
    const fMesh = new T.Mesh(flash.geo, fMat); fMesh.frustumCulled = false; fMesh.renderOrder = 7; scene.add(fMesh);

    // ---------- paper bits (cartridge paper and wadding) ----------
    // a0: origin xyz, birth · a1: velocity xyz, landing time · a2: spin axis xz, spin (rad/s), ground y · a3: life, seed, -, -
    const pGeo = new T.PlaneGeometry(0.2, 0.13); pGeo.rotateX(-Math.PI / 2);
    const paper = Pool(T, pGeo, PAPER_POOL, ['a0', 'a1', 'a2', 'a3']);
    const pMat = (() => {
      const A = k => instancedDynamicBufferAttribute(paper.attrs[k], 'vec4');
      const a0 = A('a0'), a1 = A('a1'), a2 = A('a2'), a3 = A('a3');
      const vF = varying(float(0), 'vF');
      const m = new T.MeshLambertNodeMaterial({ side: T.DoubleSide, flatShading: true });
      m.positionNode = Fn(() => {
        const t = uNow.sub(a0.w), life = a3.x, alive = t.greaterThanEqual(0).and(t.lessThan(life)), tl = min(t, a1.w);
        const p = a0.xyz.add(a1.xyz.mul(tl)).add(vec3(0, tl.mul(tl).mul(-2.2), 0));   // light paper: weak gravity, flutters down
        const ang = a2.z.mul(tl), ax = normalize(vec3(a2.x, 0.3, a2.y));
        const v = positionLocal, c = cos(ang), s = sin(ang);
        const rv = v.mul(c).add(cross(ax, v).mul(s)).add(ax.mul(ax.dot(v)).mul(float(1).sub(c)));   // Rodrigues
        vF.assign(float(1).sub(smoothstep(life.mul(0.7), life, t)));
        return alive.select(vec3(p.x, max(p.y, a2.w.add(0.02)), p.z).add(rv), vec3(0, -1e5, 0));
      })();
      m.colorNode = vec4(0.93, 0.89, 0.78, 1); m.emissiveNode = vec3(0.3, 0.28, 0.24);
      m.opacityNode = Fn(() => { If(vF.lessThan(dither()), () => { Discard(); }); return float(1); })();
      return m;
    })();
    const pMesh = new T.Mesh(paper.geo, pMat); pMesh.frustumCulled = false; scene.add(pMesh);

    // ---------- emitters ----------
    const _f = [0, 0, 0];
    function aim(dir) {
      let x = dir.x, y = dir.y || 0, z = dir.z; const l = Math.hypot(x, y, z) || 1;
      _f[0] = x / l; _f[1] = y / l; _f[2] = z / l; return _f;
    }
    function puff(x, y, z, vx, vy, vz, birth, life, size, rise, tone, heat) {
      const i = slot(smoke), A = smoke.attrs;
      put(A.a0, i, x, y, z, birth); put(A.a1, i, vx, vy, vz, life);
      put(A.a2, i, W[0], W[1], rand(), size); put(A.a3, i, rise, tone, heat, 0);
    }
    function shot(p, dir, delay, big) {
      const f = aim(dir), birth = now + (delay || 0), K = big ? 2.4 : 1, gy = ground(p.x, p.z);
      const rx = -f[2], rz = f[0];                                           // right of the aim, on the ground
      // flash
      const fi = slot(flash); put(flash.attrs.a0, fi, p.x, p.y, p.z, birth);
      put(flash.attrs.a1, fi, f[0], f[1], f[2], (big ? 0.16 : 0.1) + rand() * 0.05);
      put(flash.attrs.a2, fi, (big ? 3.6 : 1.9) * (0.85 + rand() * 0.3), rand(), big ? 1 : 0, 0);
      // smoke: a jet of puffs out of the muzzle, the nearest ones hot
      const n = Math.round(Q.puffs * (big ? 2.2 : 1));
      for (let j = 0; j < n; j++) {
        const u = (j + rand()) / n, sp = (2.5 + 9 * Math.pow(u, 2)) * K, side = (rand() - 0.5) * 2.6 * K, sz = rand();
        const life = (Q.life[0] + rand() * (Q.life[1] - Q.life[0])) * (big ? 1.3 : 1);
        puff(p.x + (rand() - 0.5) * 0.3, p.y - 0.3 + (rand() - 0.5) * 0.25, p.z + (rand() - 0.5) * 0.3,
          f[0] * sp + rx * side, f[1] * sp + (rand() - 0.3) * 0.8, f[2] * sp + rz * side,
          birth + u * 0.03, life, (0.25 + 0.85 * sz * sz * sz) * (0.75 + 0.5 * u) * (big ? 1.9 : 1), 0.03 + rand() * 0.06, 0, u < 0.5 ? 1 : 0.4);
      }
      // pan puff at the lock, by the man's face
      if (!big) puff(p.x - f[0] * 1.15, p.y - 0.05, p.z - f[2] * 1.15, rx * 0.6, 0.5, rz * 0.6, birth, Q.life[0] * 0.9, 0.38, 0.12, 0, 0.6);
      // dust at the feet, kicked up by the recoil
      for (let j = 0; j < Q.dust * (big ? 4 : 1); j++)
        puff(p.x - f[0] * (1.4 + rand()), gy + 0.15, p.z - f[2] * (1.4 + rand()), (rand() - 0.5) * 1.2, 0.15, (rand() - 0.5) * 1.2,
          birth + 0.05, 2.0 + rand() * 1.2, 0.22 + rand() * 0.18, 0.06, 1, 0);
      // paper bits, thrown forward with the charge, fluttering to the ground
      for (let j = 0; j < Q.paper; j++) {
        const sp = 3 + rand() * 6, vy = 0.6 + rand() * 1.8, s = (rand() - 0.5) * 0.5;
        const vx = (f[0] + rx * s) * sp, vz = (f[2] + rz * s) * sp, h = p.y - gy;
        const tl = (vy + Math.sqrt(vy * vy + 4 * 2.2 * h)) / (2 * 2.2);       // time to the ground
        const k = Math.max(1, Math.round(tl * (8 + rand() * 10) / Math.PI));   // whole half-turns: lands flat
        const i = slot(paper);
        put(paper.attrs.a0, i, p.x, p.y, p.z, birth); put(paper.attrs.a1, i, vx * 0.35, vy, vz * 0.35, tl);
        put(paper.attrs.a2, i, rand() - 0.5, rand() - 0.5, k * Math.PI / tl, gy); put(paper.attrs.a3, i, 9 + rand() * 6, rand(), 0, 0);
      }
    }
    function volley(points, dir, spread) {
      for (let i = 0; i < points.length; i++) {
        const d = Array.isArray(spread) ? spread[i] : rand() * (spread == null ? 0.25 : spread) * (rand() < 0.1 ? 2.5 : 1);
        shot(points[i], dir, d, false);
      }
    }

    const fx = {
      volley, shot: (p, dir, delay) => shot(p, dir, delay, false), cannon: (p, dir, delay) => shot(p, dir, delay, true),
      update(dt, wind) {
        const wx = wind ? (wind.x != null ? wind.x : wind[0]) : 0, wz = wind ? (wind.z != null ? wind.z : wind[1]) : 0;
        now += dt; W[0] += wx * dt; W[1] += wz * dt;
        uNow.value = now; uWind.value.set(W[0], W[1]);
        flush(smoke); flush(flash); flush(paper);
      },
      setQuality(name) {
        if (!QUALITY[name] || QUALITY[name] === Q) return; Q = QUALITY[name];
        const old = smoke; smoke = Pool(T, sGeo, Q.pool, ['a0', 'a1', 'a2', 'a3']);
        const om = sMesh.material; sMesh.geometry = smoke.geo; sMesh.material = smokeMaterial(smoke); om.dispose(); old.geo.dispose();
      },
      setNearFade(a, b) { uNear.value.set(a, b); },
      clear() { for (const p of [smoke, flash, paper]) { for (let i = 0; i < p.n; i++) p.attrs.a0.array[i * 4 + 3] = -1e6; p.lo = 0; p.hi = p.n - 1; } },
      stats() { return { now, smoke: smoke.used, flash: flash.used, paper: paper.used, quality: Object.keys(QUALITY).find(k => QUALITY[k] === Q) }; },
      dispose() { for (const m of [sMesh, fMesh, pMesh]) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); } },
      meshes: [sMesh, fMesh, pMesh],
    };
    return fx;
  }

  window.LPFX = { create, QUALITY };
})();
