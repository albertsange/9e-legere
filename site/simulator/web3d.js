// 9e Simulator · web3d prototype (low-poly three.js view)
// This file replaces only the drawing of the web game. The simulation, orders, rules and interface are the web
// game's own (index.html, version 1.8.62), unchanged: each frame this view reads the positions and states that the
// simulation already keeps (co.members, ENEMY, ALLY, CORPSES, FX, level.captain) and draws them in 3D.
// Map axes: web x (east) -> world X; web y (south) -> world Z; height -> world Y. One unit = one metre.
(() => {
  'use strict';
  if (!window.THREE || !window.V3D_R3) { console.warn('web3d: three.js did not load; the 2D view is kept.'); return; }
  const T3 = THREE, TSL = THREE.TSL;                     // three.js r180, WebGPU build (boot3d.js); TSL: the node shading language
  window.V3D = true;

  // ---------- 0. The marks the levels draw on the ground: one plain style for all (owner, 4 December 2026) ----------
  // On the 3D ground, under fog, the web's faint dashed marks could not be seen. Every level draws its places to reach
  // (goal: green; go: gold; danger: red), its capture or hold progress (a gold ring filling up) and the enemy's
  // vision cones (red, stronger as the enemy notices) through these, and only in the 3D view; the web's 2D drawing is
  // unchanged. Drawing only: no rule depends on them.
  const MK_COL = { goal: [70, 170, 90, 30, 110, 50], go: [232, 182, 52, 150, 108, 22], danger: [205, 55, 35, 150, 30, 20] };
  const mkPulse = () => (performance.now() % 1600) / 1600;
  const mkArea = (ctx, M, path, kind, o) => {
    const c = MK_COL[kind] || MK_COL.goal; o = o || {};
    ctx.save(); ctx.setLineDash([]); path();
    ctx.fillStyle = 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (o.on ? 0.30 : 0.17) + ')'; ctx.fill();
    ctx.strokeStyle = 'rgba(' + c[3] + ',' + c[4] + ',' + c[5] + ',.95)'; ctx.lineWidth = Math.max(4, 0.6 * M); ctx.stroke();   // a dark edge with a light line inside it: it shows on grass, sand and mud alike
    ctx.strokeStyle = 'rgba(255,248,220,.85)'; ctx.lineWidth = Math.max(1.5, 0.18 * M); ctx.stroke(); ctx.restore();
  };
  window.MARK3D = {
    ring(ctx, M, x, y, r, kind, o) {                         // a round place; o: { on: pulse (it is the place to go now), prog: 0..1 }
      o = o || {}; const c = MK_COL[kind] || MK_COL.goal;
      mkArea(ctx, M, () => { ctx.beginPath(); ctx.arc(x * M, y * M, r * M, 0, Math.PI * 2); }, kind, o);
      ctx.save();
      if (o.on !== false) { const k = mkPulse(); ctx.strokeStyle = 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (0.7 * (1 - k)).toFixed(2) + ')'; ctx.lineWidth = Math.max(2, 0.3 * M); ctx.beginPath(); ctx.arc(x * M, y * M, (r + 0.4 + Math.max(2.5, r * 0.3) * k) * M, 0, Math.PI * 2); ctx.stroke(); }
      if (o.prog > 0) { ctx.strokeStyle = 'rgba(240,200,60,.95)'; ctx.lineWidth = Math.max(3, 0.6 * M); ctx.beginPath(); ctx.arc(x * M, y * M, Math.max(0.5, r - 0.5) * M, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, o.prog)); ctx.stroke(); }
      ctx.restore();
    },
    poly(ctx, M, pts, kind, o) { mkArea(ctx, M, () => { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x * M, y * M) : ctx.moveTo(x * M, y * M)); ctx.closePath(); }, kind, o); },
    box(ctx, M, z, kind, o) { this.poly(ctx, M, [[z.x0, z.y0], [z.x1, z.y0], [z.x1, z.y1], [z.x0, z.y1]], kind, o); },
    line(ctx, M, pts, kind) {                                // a line to reach or hold: thick, with a light running along it
      const c = MK_COL[kind] || MK_COL.goal; ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const p = () => { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x * M, y * M) : ctx.moveTo(x * M, y * M)); };
      ctx.strokeStyle = 'rgba(' + c[3] + ',' + c[4] + ',' + c[5] + ',.9)'; ctx.lineWidth = Math.max(3, 0.45 * M); p(); ctx.stroke();
      ctx.strokeStyle = 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',.95)'; ctx.lineWidth = Math.max(2, 0.25 * M); ctx.setLineDash([1.2 * M, 1.2 * M]); ctx.lineDashOffset = -mkPulse() * 2.4 * M; p(); ctx.stroke();
      ctx.restore();
    },
    cone(ctx, M, x, y, r, h, half, k, rgb) {                 // an enemy's sight: k 0..1, how near he is to seeing the unit
      this.conePoly(ctx, M, null, k, rgb, () => { ctx.beginPath(); ctx.moveTo(x * M, y * M); ctx.arc(x * M, y * M, r * M, h - half, h + half); ctx.closePath(); });
    },
    conePoly(ctx, M, pts, k, rgb, path) {
      const c = rgb || '200,50,30'; k = Math.max(0, Math.min(1, k || 0));
      ctx.save(); ctx.setLineDash([]);
      if (path) path(); else { ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q.x * M, q.y * M) : ctx.moveTo(q.x * M, q.y * M)); ctx.closePath(); }
      ctx.fillStyle = 'rgba(' + c + ',' + (0.26 + 0.3 * k).toFixed(2) + ')'; ctx.fill();
      ctx.strokeStyle = 'rgba(' + c + ',.8)'; ctx.lineWidth = Math.max(1.5, 0.14 * M); ctx.stroke(); ctx.restore();
    }
  };

  // ---------- 1. Keep the arguments of every map item (the web items only keep a draw function) ----------
  const A = MapKit.A;
  for (const k of Object.keys(A)) {
    const f = A[k];
    A[k] = function (...args) { const r = f.apply(this, args); if (r && typeof r === 'object') { r._k = k; r._a = args; } return r; };
  }

  // ---------- 2. Renderer, scene, lights ----------
  // The renderer is created and initialised by boot3d.js: WebGPU, or three's WebGL2 backend where WebGPU is missing.
  const R3 = window.V3D_R3, glc = R3.domElement;
  glc.id = 'c3d'; glc.style.pointerEvents = 'none'; glc.style.display = 'none';
  canvas.parentNode.insertBefore(glc, canvas);
  R3.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  R3.shadowMap.enabled = true; R3.shadowMap.type = T3.VSMShadowMap;                        // soft, blurred shadows
  // three r180: a bind group can be first built while its texture node has no value yet (the open world's ground tiles
  // drawn in a nested pass the frame they arrive); its texture is then undefined and WebGPU stopped drawing for good
  // ("Invalid value used as weak map key", 3 December 2026). Such a texture is skipped: the binding's own update puts
  // the real one in on the next frame.
  if (R3._textures && R3._textures.updateTexture) { const TX = R3._textures, upd = TX.updateTexture.bind(TX); TX.updateTexture = (t, o) => { if (t) upd(t, o); }; }
  // and an object whose bindings fail to build is skipped for that frame only (they are built again on the next), so
  // that one bad object never stops the whole drawing
  // v4 ground (9 December 2026): the same race still reached the bindings' own update (a texture binding whose node
  // had no value yet: "Invalid value used as weak map key", then "No bind group set" and the ground drawn black or not
  // at all for good). Such a binding is given a 1 x 1 stand-in until its node has the real texture, which the
  // binding's next update notices, so the bind group is rebuilt with it on a later frame.
  let BGFIX = false; const STANDIN = new T3.DataTexture(new Uint8Array([128, 160, 90, 255]), 1, 1); STANDIN.needsUpdate = true;
  function bindFix() {
    BGFIX = true;
    const fix = group => { for (const b of group.bindings) if (b.isSampledTexture || b.isSampler) {
      if (!b.texture) b.texture = (b.textureNode && b.textureNode.value) || STANDIN;
      const d = R3.backend.get(b.texture); if (!d.texture && !d.externalTexture && !b.texture.isRenderTargetTexture && !b.texture.isDepthTexture) { R3._textures.updateTexture(b.texture); if (!R3.backend.get(b.texture).texture) b.texture = STANDIN; }
    } };
    const B = R3._bindings, up = B._update.bind(B); B._update = (group, bindings) => { fix(group); return up(group, bindings); };
    const U = R3.backend && R3.backend.bindingUtils; if (U && U.createBindGroup) { const cb = U.createBindGroup.bind(U); U.createBindGroup = (group, ...r) => { fix(group); return cb(group, ...r); }; }
    if (!R3._textures.get(STANDIN).initialized) R3._textures.updateTexture(STANDIN);
  }
  if (R3.renderObject) { const ro = R3.renderObject.bind(R3); let warned = 0; R3.renderObject = function (...a) { if (!BGFIX && R3._bindings) bindFix(); try { return ro(...a); } catch (e) { if (!warned++) console.warn('web3d: an object was skipped this frame:', e && e.message); const m = a[4] || (a[0] && a[0].material); } }; }
  R3.toneMapping = T3.ACESFilmicToneMapping; R3.toneMappingExposure = 1.05;
  const scene = new T3.Scene(); window.V3D_SCENE = scene;   // (tools/float-audit.js and the probes read it)
  const HAZE = new T3.Color('#f4dcc2');                                                     // warm late-afternoon haze
  const skyCv = document.createElement('canvas'); skyCv.width = 4; skyCv.height = 256;
  const skyTex = new T3.CanvasTexture(skyCv); skyTex.colorSpace = T3.SRGBColorSpace; scene.background = skyTex;
  function paintSky(stops) {
    const g = skyCv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, stops[0]); gr.addColorStop(0.55, stops[1]); gr.addColorStop(1, stops[2]); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
    skyTex.needsUpdate = true;
  }
  scene.fog = new T3.Fog(HAZE, 150, 400);
  const FOV0 = 32, cam3 = new T3.PerspectiveCamera(FOV0, 1, 0.5, 2000);
  const hemi = new T3.HemisphereLight('#fff0dc', '#7f8f4e', 1.55);
  scene.add(hemi);
  let sun = new T3.DirectionalLight('#ffd7a6', 3.4);                                        // replaced when the shadow type changes (applyGfx)
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 5; sun.shadow.blurSamples = 12;
  scene.add(sun, sun.target);
  const SUN_DIR = new T3.Vector3(-0.85, 0.46, 0.42).normalize();                            // low sun from the west-south-west: long shadows

  // ---------- 2a. The sky (owner's visual list, item 3; 3 December 2026) ----------
  // A painted dome round the camera instead of the flat screen gradient: from the haze at the horizon through the
  // level's three sky stops to a zenith colour, a glow round the sun (or the moon) and its disc, and stars at night.
  // Low-poly clouds with flat bottoms stand round the horizon and drift slowly; how many, and their light and shade,
  // follow the level's hour and weather (ATMOS, TOD_KEYS: 'cover' and 'cloud'). Both live in the camera's own space,
  // just inside the far plane, so they never come between the camera and the field. They write no view distance,
  // so the outline and the fog pass treat them as the sky, as before. Off (gfx.sky false) the flat gradient is kept.
  // skyColor(dir) is shared with the water (country.js), which reflects the same sky.
  const SKY = { zen: TSL.uniform(new T3.Color()), top: TSL.uniform(new T3.Color()), mid: TSL.uniform(new T3.Color()), hor: TSL.uniform(new T3.Color()),
    haze: TSL.uniform(new T3.Color()), sun: TSL.uniform(new T3.Color()), dir: TSL.uniform(SUN_DIR), night: TSL.uniform(0),
    lit: TSL.uniform(new T3.Color()), shade: TSL.uniform(new T3.Color()), cover: 0.5, drift: 0 };
  const skyColor = TSL.Fn(([d]) => {
    const { mix, smoothstep, max, pow, dot, float } = TSL, e = d.y;
    const c = mix(SKY.haze, SKY.hor, smoothstep(-0.03, 0.03, e)).toVar();
    c.assign(mix(c, SKY.mid, smoothstep(0.03, 0.16, e)));
    c.assign(mix(c, SKY.top, smoothstep(0.16, 0.45, e)));
    c.assign(mix(c, SKY.zen, smoothstep(0.45, 0.95, e)));
    const s = max(dot(d, SKY.dir), 0), day = float(1).sub(SKY.night);
    c.addAssign(SKY.sun.mul(pow(s, 6).mul(0.22).add(pow(s, 48).mul(0.35)).mul(day.mul(0.8).add(0.2)).mul(smoothstep(-0.05, 0.05, e))));   // the glow round the sun
    return c;
  });
  const SKYDOME = (() => {
    const { Fn, vec3, vec4, float, normalize, positionLocal, smoothstep, max, dot, mix, floor, fract, length, hash, cross } = TSL;
    const mat = new T3.MeshBasicNodeMaterial({ side: T3.BackSide, depthWrite: false, fog: false });
    mat.colorNode = Fn(() => {
      const d = normalize(positionLocal), c = skyColor(d).toVar(), s = max(dot(d, SKY.dir), 0);
      // the sun's disc; at night a larger crescent moon (a disc less a second one set off to its side), as in the concept
      const disc = smoothstep(mix(0.99955, 0.99928, SKY.night), mix(0.99975, 0.99942, SKY.night), s);
      const side = normalize(cross(SKY.dir, vec3(0, 1, 0))), d2 = normalize(SKY.dir.add(side.mul(0.022)).add(vec3(0, 0.01, 0)));
      const moon = disc.mul(float(1).sub(smoothstep(0.99930, 0.99944, max(dot(d, d2), 0)).mul(SKY.night)));
      c.assign(mix(c, mix(SKY.sun.mul(1.6).add(0.4), vec3(0.95, 0.94, 0.86), SKY.night), moon.mul(smoothstep(-0.02, 0.02, d.y))));
      const g = d.mul(260), cell = floor(g), f = fract(g).sub(0.5), h = hash(cell.x.add(cell.y.mul(57)).add(cell.z.mul(113)));   // stars: one dot in a few cells
      const star = smoothstep(0.995, 1, h).mul(smoothstep(0.3, 0.12, length(f))).mul(smoothstep(0.06, 0.3, d.y)).mul(SKY.night);
      return c.add(vec3(star.mul(0.75)));
    })();
    mat.mrtNode = TSL.mrt({ vz: vec4(0) });                                                // the sky for the outline and fog pass
    const m = new T3.Mesh(new T3.SphereGeometry(1, 32, 16), mat);
    m.frustumCulled = false; m.renderOrder = -1000; scene.add(m);
    return m;
  })();
  // The clouds, in the style of the low-poly kit (docs/LOWPOLY_KIT.md, `LPK.padBlob`): each is a cluster of three to
  // five wide pads, as the kit's foliage pads are built: an irregular prism of six to eight sides with a bevelled flat
  // underside, the widest girth low and a low dome on top, moved by a smooth field so the big planar facets never look
  // stamped, about 42 triangles a pad. Colour as the kit bakes it: two-tone from the sun's side, the cool underside
  // darker than the warm top (attribute 'tone', by height) and each facet a few per cent lighter or darker; towards
  // the horizon they fade into the sky colour. Three shapes, as instances.
  const CLOUDS = (() => {
    const { Fn, vec3, vec4, normalize, mix, smoothstep, dot, positionWorld, cameraPosition, normalFlat, cameraWorldMatrix, attribute } = TSL;
    const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(71);
    const pad = (P, T, cx, cy, cz, r, h, H) => {                   // one pad into the positions P and tones T (H: the cloud's height)
      const n = 6 + Math.floor(rnd() * 3), ph = [rnd() * 9, rnd() * 9, rnd() * 9], prof = [];
      for (let i = 0; i < n; i++) { const a = (i + (rnd() - 0.5) * 0.36) / n * Math.PI * 2, rr = 0.86 + rnd() * 0.24; prof.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
      const k = [0.72 + rnd() * 0.1, 1, 0.72 + rnd() * 0.12], ys = [0, h * 0.3, h * 0.78], ox = (rnd() - 0.5) * 0.3 * r, oz = (rnd() - 0.5) * 0.3 * r;
      const wob = (x, y, z) => [x + Math.sin(z * 1.3 + ph[0]) * r * 0.06, y + Math.sin(x * 1.1 + z * 0.7 + ph[1]) * h * 0.06, z + Math.sin(x * 1.2 + ph[2]) * r * 0.06];
      const ring = j => prof.map(([u, v]) => wob(cx + u * r * k[j] + ox * ys[j] / h, cy + ys[j], cz + v * r * k[j] + oz * ys[j] / h));
      const R = [0, 1, 2].map(ring), top = wob(cx + ox, cy + h, cz + oz), bot = [cx, cy, cz];
      const tri = (a, b, c) => { const t = (1 + (rnd() * 2 - 1) * 0.04) * (0.84 + 0.2 * Math.min(1, ((a[1] + b[1] + c[1]) / 3) / H)); P.push(...a, ...c, ...b); T.push(t, t, t); };   // wound outwards
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        tri(bot, R[0][j], R[0][i]);
        for (let q = 0; q < 2; q++) { tri(R[q][i], R[q][j], R[q + 1][i]); tri(R[q + 1][i], R[q][j], R[q + 1][j]); }
        tri(R[2][i], R[2][j], top);
      }
    };
    const shapes = [3, 4, 5].map(np => {
      const P = [], T = [], H = 1.2;
      pad(P, T, 0, 0, 0, 1.25, 0.75, H);                                                      // the main pad, then smaller ones beside and above it
      for (let i = 1; i < np; i++) { const sd = i % 2 ? 1 : -1, x = sd * (0.9 + rnd() * 0.6) * Math.ceil(i / 2) * 0.8;
        pad(P, T, x, (rnd() - 0.3) * 0.15, (rnd() - 0.5) * 0.6, 0.6 + rnd() * 0.35, 0.45 + rnd() * 0.25, H); }
      pad(P, T, (rnd() - 0.5) * 0.6, 0.45, (rnd() - 0.5) * 0.3, 0.7, 0.5, H);
      const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('tone', new T3.Float32BufferAttribute(T, 1));
      g.computeVertexNormals(); return g;
    });
    const mat = new T3.MeshBasicNodeMaterial({ fog: false });
    mat.colorNode = Fn(() => {
      const n = normalize(cameraWorldMatrix.mul(vec4(normalFlat, 0)).xyz), k = smoothstep(-0.15, 0.45, dot(n, SKY.dir)).mul(0.85).add(n.y.max(0).mul(0.15));
      const c = mix(SKY.shade, SKY.lit, k).mul(attribute('tone', 'float')), d = normalize(positionWorld.sub(cameraPosition));
      return mix(c, skyColor(d), smoothstep(0.16, 0.0, d.y).mul(0.75).add(0.1));                    // into the haze towards the horizon
    })();
    mat.mrtNode = TSL.mrt({ vz: vec4(0) });
    const N = 14, list = [];                                                                      // 14 of each shape
    const meshes = shapes.map(g => { const m = new T3.InstancedMesh(g, mat, N); m.frustumCulled = false; m.renderOrder = -999; m.instanceMatrix.setUsage(T3.DynamicDrawUsage); scene.add(m); return m; });
    for (let i = 0; i < N * 3; i++) list.push({ m: i % 3, a: rnd() * Math.PI * 2, e: 0.035 + Math.pow(rnd(), 1.6) * 0.3, s: 0.8 + rnd() * 0.7, sy: 0.75 + rnd() * 0.5, ry: rnd() * Math.PI, o: rnd() });
    list.sort((p, q) => p.o - q.o);                                                                   // a low cover shows the first ones
    return { meshes, list };
  })();
  const _cm = new T3.Matrix4(), _cq = new T3.Quaternion(), _cp = new T3.Vector3(), _cs = new T3.Vector3(), _cy = new T3.Vector3(0, 1, 0);
  function skyTick(dt) {                                   // once a frame: the dome and the clouds follow the camera
    const on = SKYDOME.visible; for (const m of CLOUDS.meshes) m.visible = on && SKY.cover > 0.01;
    if (!on) return;
    const R = cam3.far * 0.9, c = cam3.position; SKYDOME.position.copy(c); SKYDOME.scale.setScalar(R); SKYDOME.updateMatrixWorld();
    SKY.drift += dt * 0.0035;
    const D = cam3.far * 0.78, n = Math.round(CLOUDS.list.length * Math.min(1, SKY.cover)), cnt = [0, 0, 0], big = 1 + Math.max(0, SKY.cover - 0.8) * 2;
    for (let i = 0; i < n; i++) {
      const q = CLOUDS.list[i], a = q.a + SKY.drift * (0.7 + q.s * 0.3), e = q.e / big, ce = Math.cos(e), k = D * 0.065 * q.s * big;
      _cp.set(c.x + Math.cos(a) * ce * D, c.y + Math.sin(e) * D, c.z + Math.sin(a) * ce * D);
      _cq.setFromAxisAngle(_cy, -a - Math.PI / 2 + (q.ry - 1.5) * 0.3); _cs.set(k, k * q.sy, k);
      CLOUDS.meshes[q.m].setMatrixAt(cnt[q.m]++, _cm.compose(_cp, _cq, _cs));
    }
    CLOUDS.meshes.forEach((m, j) => { m.count = cnt[j]; m.instanceMatrix.needsUpdate = true; });
  }

  // ---------- 2c. Aerial perspective and the palette (art direction v4, docs/ART_DIRECTION_V4.md; 9 December 2026) ----------
  // The scene's fog is a node of its own (scene.fogNode); scene.fog keeps its near and far distances, which the camera
  // sets and the post pass and the cascades read. In every material that takes fog, after the light and before the tone
  // mapping:
  // - the palette (gfx.palette 'soft'): the colours are softened towards the concept art's muted sage, ochre and brick,
  //   the most saturated the most (an inverse vibrance: the lawn-green grass and the orange tiles lose about a third of
  //   their colour, stone and timber almost nothing); 'vivid' keeps the colours of before;
  // - aerial perspective (gfx.air): a layered haze by distance, warm near the camera (the hour's haze) and paler and
  //   bluer far off (the hour's far haze, which is also the sky's horizon), thinner up a hill than over the low ground,
  //   brighter towards the sun; then the closing fog, which reaches the far haze at scene.fog.far so that the edge of
  //   the drawn map is never seen. Off: the plain closing fog of before (one haze colour from near to far).
  // A few operations per pixel and no extra pass, so it costs the same in every preset (Baixa included).
  const AIR = { near: TSL.uniform(new T3.Color('#e9d9bd')), far: TSL.uniform(new T3.Color('#dcdcd4')), sun: TSL.uniform(new T3.Color('#ffd6a0')),
    n: TSL.uniform(60), f: TSL.uniform(280), on: TSL.uniform(1), pal: TSL.uniform(1), dens: TSL.uniform(1), wb: TSL.uniform(new T3.Color(1, 1, 1)), nite: TSL.uniform(0) };
  // the render group, as three's own fog: updated once per render for every material (in the default object group the
  // materials compiled later, as the open world streams in, kept zeros and drew flat white)
  for (const u of Object.values(AIR)) u.setGroup(TSL.renderGroup);
  scene.fogNode = (() => {
    const { vec3, vec4, float, output, positionView, positionWorld, cameraPosition, normalize, length, smoothstep, mix, max, min, exp, pow, dot, luminance, clamp, select } = TSL;
    {
      // the palette works on the colours as if under a white light (divided by the hour's light colour, wb, and
      // multiplied back after), so that the gold of the evening and the blue of the moon are kept whole
      const c0 = output.rgb.div(max(AIR.wb, vec3(1e-3)));
      const hi = max(c0.r, max(c0.g, c0.b)), lo = min(c0.r, min(c0.g, c0.b)), s = hi.sub(lo).div(hi.add(1e-4));
      const c1 = mix(vec3(luminance(c0)), c0, float(1).sub(s.mul(s).mul(AIR.nite.mul(0.3).add(0.35)).mul(AIR.pal)));   // an inverse vibrance (more by night)
      // then the hues of the concept art: the lawn greens towards khaki and olive (red brought up towards green), the
      // reds of tiles and bricks a little towards ochre (green brought up towards red); by moonlight the greens stay cool
      const r2 = c1.r.add(max(c1.g.sub(max(c1.r, c1.b)), 0).mul(0.4).mul(AIR.pal).mul(float(1).sub(AIR.nite)));
      const g2 = c1.g.add(max(r2.sub(max(c1.g, c1.b)), 0).mul(0.12).mul(AIR.pal));
      const c3 = vec3(r2, g2, c1.b).mul(AIR.wb);
      const c = mix(c3, vec3(luminance(c3)).mul(vec3(0.62, 0.76, 1.12)), AIR.nite.mul(0.5).mul(AIR.pal));   // moonlight: grey-blue
      const d = length(positionView), dir = normalize(positionWorld.sub(cameraPosition));
      const low = mix(0.62, 1, exp(max(positionWorld.y, 0).mul(-1 / 35)));                          // thinner up the hills
      const tt = clamp(d.sub(AIR.n.mul(0.6)).div(AIR.f.sub(AIR.n.mul(0.6))), 0, 1);                // 0 a little before the view's centre, 1 at the far end
      const air = pow(tt, 2).mul(0.6).mul(AIR.dens).mul(low);                                    // aerial perspective
      const close = smoothstep(mix(AIR.n, AIR.f, 0.3), AIR.f, d);                                    // the closing fog
      const fa = float(1).sub(float(1).sub(air).mul(float(1).sub(close)));
      const f = select(AIR.on.greaterThan(0.5), fa, smoothstep(AIR.n, AIR.f, positionView.z.negate()));
      const col = mix(AIR.near, AIR.far, smoothstep(0.1, 0.9, tt)).add(AIR.sun.mul(pow(max(dot(dir, SKY.dir), 0), 5).mul(0.3).mul(AIR.on)));
      return vec4(mix(c, col, clamp(f, 0, 1)), output.a);
    }
  })();

  // ---------- 2b. Graphics options (Menú → Gràfics, owner 2026-12-01): view only, kept in this browser ----------
  // light: 'gold' (a warmer, lower-feeling sun and haze) or 'neutral' (the earlier light); outline: dark silhouette
  // lines from one full-screen pass over the depth buffer (no extra geometry); shadows: 'soft' (VSM 2048), 'simple'
  // (PCF 1024) or 'off'; res: 'high' (up to 2 pixels per point) or 'normal' (1); grass (tufts and wild flowers),
  // stones, birds, wind (trees, bushes, grass and flowers sway) and water (moving glints): on or off. The dialog also
  // offers four presets (config.js): Baixa, Mitjana, Alta and HD. dynres (2026-12-02): dynamic resolution, the internal
  // resolution drops (down to half) while the frames take longer than the budget and comes back when they are quick.
  // The film look (2026-12-03, docs/WEB3D_PERFORMANCE.md): ao (ambient occlusion, GTAO at half resolution), bloom (a
  // soft glow round the brightest light), grade (a warm colour grade and a light vignette), dof (depth of field, only
  // while a cinematic camera is on) and shadows 'csm' (cascaded shadow maps: two maps along the view, sharp near the
  // camera and still present far away). The Baixa preset turns them all off.
  // terrain (2026-12-03): the ground's detail textures (section 8, TERRAIN): 'relief' (detail and normal maps), 'flat'
  // (detail only) or 'off' (the painted ground alone, nothing downloaded).
  const GFX_KEY = 'web3d.gfx', GFX_DEF = { men: 'model', outline: 'soft', air: true, palette: 'soft', light: 'gold', shadows: 'csm', res: 'high', dynres: true, far: 'far', autoq: true, grass: true, stones: true, birds: true, wind: true, water: true, sky: true, reflect: true, terrain: 'relief', trees: 'rich', treeLod: 'far', flora: 'rich',
    ao: true, bloom: true, grade: true, dof: true };
  GFX_DEF.river = 'rich';                                                   // rivers (water3d.js, v4): 'rich' sunken channels, bridges of arches, boats; 'simple' the flat ribbon (Baixa)
  // v4 ground (terrain.js): 'rich' (near tiles in smaller facets, far hills, the fields' vines, garden rows and stooks),
  // 'fine' (the facets and far hills without the dressing) or 'plain' (the ground of before). Rebuilds the map's ground.
  GFX_DEF.ground = 'rich';
  // trees (3 December 2026, flora.js): 'rich' (layered crowns, large woods in the country) or 'simple' (one crown); treeLod:
  // where a tree changes to its far shape, 'far' (95 m) or 'near' (55 m); flora: 'rich' (the plants by the kind of ground)
  // or 'plain' (the tufts, flowers and stones of before). trees and flora rebuild the map's scenery when changed.
  const ADD = window.V3D_ADDONS || {};                                      // the three.js add-ons that loaded (boot3d.js)
  let clutter = null, floraBuilt = null;                                    // { grass, stones }: groups of the current map (section 8); the trees and flora it was built with
  const ANIM = { uTime: TSL.uniform(0), uWind: TSL.uniform(1), uWater: TSL.uniform(1), uRefl: TSL.uniform(1) };   // shared by the wind and water node materials
  const gfx = Object.assign({}, GFX_DEF, (() => { try { return JSON.parse(localStorage.getItem(GFX_KEY)) || {}; } catch (e) { return {}; } })());
  try { const o = JSON.parse(localStorage.getItem(GFX_KEY) || 'null'); if (o && !('ground' in o)) gfx.ground = o.terrain === 'off' ? 'plain' : o.terrain === 'flat' ? 'fine' : 'rich'; } catch (e) { /* none */ }   // settings saved before v4: the ground follows the Terra option's level
  if (gfx.detail === 'low') gfx.grass = gfx.stones = false; delete gfx.detail;                 // the earlier single Detall option
  try { const o = JSON.parse(localStorage.getItem(GFX_KEY) || 'null'); if (o && !('autoq' in o)) gfx.dynres = true; } catch (e) { /* none */ }   // settings saved before 9 December 2026: the dynamic resolution on, as in every preset now
  // settings saved before the look of v4 (9 December 2026): the outline becomes the thin one, and the earlier Mitjana
  // (simple shadows, no ambient occlusion, the colour grade) takes the light ambient occlusion it has now
  try { const o = JSON.parse(localStorage.getItem(GFX_KEY) || 'null'); if (o && !('air' in o)) { if (gfx.outline === true) gfx.outline = 'soft'; if (gfx.shadows === 'simple' && !gfx.ao && gfx.grade) gfx.ao = 'low'; } } catch (e) { /* none */ }
  // The quality presets (config.js, bench.js and the automatic quality below read them from here). Every preset keeps
  // the dynamic resolution on (owner, 9 December 2026: a fanless laptop slows down once it is warm). far: how far the
  // large open maps draw their trees and houses ('far' 430 m, 'near' 260 m, the haze closing before).
  const PRESETS = [
    ['Baixa', { men: 'model', res: 'normal', dynres: true, far: 'near', shadows: 'off', outline: false, air: true, grass: false, stones: false, birds: false, wind: false, water: false, sky: false, reflect: false, terrain: 'off', trees: 'simple', treeLod: 'near', flora: 'plain', ao: false, bloom: false, grade: false, dof: false }],
    ['Mitjana', { men: 'model', res: 'normal', dynres: true, far: 'far', shadows: 'simple', outline: 'soft', air: true, grass: false, stones: true, birds: true, wind: false, water: true, sky: true, reflect: true, terrain: 'flat', trees: 'rich', treeLod: 'near', flora: 'plain', ao: 'low', bloom: true, grade: true, dof: false }],
    ['Alta', { men: 'model', res: 'normal', dynres: true, far: 'far', shadows: 'csm', outline: 'soft', air: true, grass: true, stones: true, birds: true, wind: true, water: true, sky: true, reflect: true, terrain: 'relief', trees: 'rich', treeLod: 'far', flora: 'rich', ao: true, bloom: true, grade: true, dof: true }],
    ['HD', { men: 'model', res: 'high', dynres: true, far: 'far', shadows: 'csm', outline: 'soft', air: true, grass: true, stones: true, birds: true, wind: true, water: true, sky: true, reflect: true, terrain: 'relief', trees: 'rich', treeLod: 'far', flora: 'rich', ao: true, bloom: true, grade: true, dof: true }]];
  for (const [n, o] of PRESETS) o.river = n === 'Baixa' ? 'simple' : 'rich';   // (water3d.js, v4)
  for (const [n, o] of PRESETS) o.ground = n === 'Baixa' ? 'plain' : n === 'Mitjana' ? 'fine' : 'rich';   // v4 ground, one level per preset
  const presetOf = () => PRESETS.findIndex(([, o]) => Object.keys(o).every(k => gfx[k] === o[k]));
  // The first time (no saved settings), the quality is chosen from the graphics card (owner, 9 December 2026: the game
  // always started at HD and crawled on simpler computers). HD is never chosen by itself; the measure below adjusts it.
  const AQ_KEY = 'web3d.gfxAuto';
  let AQ = (() => { try { return JSON.parse(localStorage.getItem(AQ_KEY)) || null; } catch (e) { return null; } })();
  function gpuTier() {
    let id = '';
    try { const B = R3.backend, d = B && B.device; const i = (d && d.adapterInfo) || (B && B.adapter && B.adapter.info) || {}; id = [i.vendor, i.architecture, i.device, i.description].join(' '); } catch (e) { /* no adapter info */ }
    try { const gl = R3.backend && R3.backend.gl; if (gl) { const x = gl.getExtension('WEBGL_debug_renderer_info'); id += ' ' + (x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) + ' ' + gl.getParameter(x.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.RENDERER)); } } catch (e) { /* hidden */ }
    id = id.toLowerCase();
    const cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 8;
    const mobile = /android|iphone|ipad|mobile/i.test(navigator.userAgent) || (matchMedia('(pointer: coarse)').matches && Math.min(window.screen.width, window.screen.height) < 820);
    let t;
    if (/swiftshader|llvmpipe|softpipe|software|basic render|microsoft basic/.test(id) || mobile) t = 0;
    else if (/nvidia|geforce|rtx|gtx|quadro|radeon (rx|pro)|\brx ?[5-9]\d{2,3}\b/.test(id)) t = 2;
    else if (/intel/.test(id)) t = /iris|arc|xe/.test(id) ? 1 : 0;
    else t = 1;                                                              // Apple and the rest: Mitjana; the measure moves it
    if (window.V3D_BACKEND !== 'webgpu') t = Math.min(t, 1);
    if (cores <= 4 || mem <= 4) t = Math.max(0, t - 1);
    return { t, id: id.trim().slice(0, 120) };
  }
  if (!localStorage.getItem(GFX_KEY) && !/[?&]bench\b|#bench/.test(location.href)) {
    const g = gpuTier(); Object.assign(gfx, PRESETS[g.t][1]);
    AQ = { first: PRESETS[g.t][0], gpu: g.id, down: 0, up: 0 };
    try { localStorage.setItem(AQ_KEY, JSON.stringify(AQ)); localStorage.setItem(GFX_KEY, JSON.stringify(gfx)); } catch (e) { /* private window */ }
    console.info('web3d: first quality ' + PRESETS[g.t][0] + ' for «' + g.id + '»');
  }
  // far (art direction v4, 9 December 2026): the colour of the far haze and of the sky's horizon (section 2c); haze is
  // the warmer haze near the camera. shade: how dark the sun's shadows are (1 black; the concept art's are light and
  // cool, the sky's light filling them). The golden light was made paler and less orange (it turned the grass yellow
  // and the tiles fiery), with a cooler sky light and a quieter ground bounce, and a pale cream-and-blue sky.
  const LIGHTS = {
    neutral: { sky: '#fff0dc', ground: '#7f8f4e', hemi: 1.55, sun: '#ffd7a6', power: 3.4, exp: 1.05, haze: '#f4dcc2', far: '#e4e0d6', stops: ['#efc9a6', '#f6dcc0', '#fbeedd'], zen: '#c4d0d8', cover: 0.45 },
    gold: { sky: '#ece9e2', ground: '#8c8568', hemi: 1.5, sun: '#ffd09a', power: 3.5, exp: 1.14, haze: '#e8d6b8', far: '#dcdbd2', stops: ['#aecbdd', '#d5e2e4', '#efe6d2'], zen: '#7fa8c8', cover: 0.5, cloud: ['#fffaf0', '#dfdeda'], shade: 0.9 }
  };
  // The level's own light (owner 2026-12-02): campaign 1 level 3 is played at night (moonlight, a dark blue sky and
  // haze, the wagon's lantern); in a fog level (level.fogR, campaign 1 level 4) a grey dawn, and the fog closes round
  // the company in the post pass (FOGP): clear within a third of fogR, white at fogR, so the men fade into it.
  const ATMOS = {
    night: { sky: '#6a7fb4', ground: '#20283a', hemi: 1.0, sun: '#b4c6f0', power: 1.7, exp: 1.0, haze: '#121a2e', far: '#1a2541', stops: ['#0b1430', '#16244a', '#26385f'], fog: [0.75, 0.7], zen: '#070d22', cover: 0.35, cloud: ['#34446c', '#121a33'], shade: 0.7 },
    // rain (campaign 1 level 10, Châtelet): a low grey sky, dull light, grey haze
    rain: { sky: '#b9c2c8', ground: '#4c5446', hemi: 1.25, sun: '#d2d6d8', power: 1.0, exp: 0.98, haze: '#8f989c', far: '#9ca4a8', stops: ['#6f777c', '#858d91', '#9aa1a4'], fog: [0.85, 0.85], zen: '#5f676c', cover: 1, cloud: ['#a3abb0', '#5a6267'], shade: 0.6 },
    mist: { sky: '#e9eeee', ground: '#6a705a', hemi: 1.45, sun: '#efe9dc', power: 1.6, exp: 1.02, haze: '#d4d9d6', far: '#dee2e0', stops: ['#c9cfcd', '#d6dbd8', '#e2e5e2'], fog: [1, 1], zen: '#c2c9c9', cover: 0.9, cloud: ['#e8ecec', '#b9c0c0'], shade: 0.6 }
  };
  let ATM = null;
  // The hour of the day (owner, 2 December 2026): a walk between two levels (level.tod() gives the hour, 0 to 24,
  // carried from the previous level's hour to the next one's along the road) blends the light between these keys, and
  // the sun goes round from the east at dawn to the west at dusk; at night the moon stands still.
  const TOD_KEYS = [
    [0, 'night'], [4.3, 'night'],
    [5.6, { sky: '#b8a9c4', ground: '#3e4638', hemi: 1.2, sun: '#ffb58c', power: 1.8, exp: 1.0, haze: '#c9aaa0', far: '#aeb0c2', stops: ['#4a5884', '#b597a6', '#e9c4a6'], fog: [0.85, 0.8], zen: '#2c3862', cover: 0.45, cloud: ['#f0bea8', '#6e6688'], shade: 0.75 }],
    [7.6, { sky: '#e6ecf2', ground: '#82806a', hemi: 1.6, sun: '#ffe4c0', power: 3.0, exp: 1.06, haze: '#e4dccb', far: '#d0dae0', stops: ['#adc2d4', '#d8dfdf', '#ebe8de'], fog: [1, 1], zen: '#8eaac6', cover: 0.4, shade: 0.78 }],
    [10, 'day'], [15, 'day'], [17.6, 'gold'],
    [19.6, { sky: '#c2a49a', ground: '#3e3c34', hemi: 1.1, sun: '#ff9a66', power: 2.0, exp: 1.02, haze: '#bb8a76', far: '#a08a8e', stops: ['#34406a', '#97727e', '#dba07e'], fog: [0.85, 0.8], zen: '#222c56', cover: 0.45, cloud: ['#eaa880', '#544868'], shade: 0.75 }],
    [21, 'night'], [24, 'night']];
  const _ca = new T3.Color(), _cb = new T3.Color();
  const mixC = (a, b, k) => '#' + _ca.set(a).lerp(_cb.set(b), k).getHexString();
  // the sky dome's zenith and the clouds' lit and shaded colours, where a key does not give its own
  const skyZen = L => L.zen || L.stops[0];
  const farOf = L => L.far || L.haze;
  const cloudOf = L => L.cloud || [mixC(L.sun, '#ffffff', 0.55), mixC(mixC(L.stops[1], L.ground, 0.3), '#8a93a6', 0.35)];
  function todKey(v) { return v === 'night' ? ATMOS.night : v === 'gold' ? LIGHTS.gold : v === 'day' ? (LIGHTS[gfx.light] || LIGHTS.gold) : v; }
  function todLight(h) {
    h = ((h % 24) + 24) % 24;
    let i = 1; while (i < TOD_KEYS.length - 1 && TOD_KEYS[i][0] < h) i++;
    const [h0, a0] = TOD_KEYS[i - 1], [h1, b0] = TOD_KEYS[i], a = todKey(a0), b = todKey(b0), k = h1 > h0 ? (h - h0) / (h1 - h0) : 0;
    const f = (x, y) => x + (y - x) * k, fa = a.fog || [1, 1], fb = b.fog || [1, 1];
    return { sky: mixC(a.sky, b.sky, k), ground: mixC(a.ground, b.ground, k), hemi: f(a.hemi, b.hemi), sun: mixC(a.sun, b.sun, k), power: f(a.power, b.power),
      exp: f(a.exp, b.exp), haze: mixC(a.haze, b.haze, k), far: mixC(farOf(a), farOf(b), k), shade: f(a.shade ?? 0.85, b.shade ?? 0.85), stops: a.stops.map((c, j) => mixC(c, b.stops[j], k)), fog: [f(fa[0], fb[0]), f(fa[1], fb[1])],
      zen: mixC(skyZen(a), skyZen(b), k), cover: f(a.cover ?? 0.45, b.cover ?? 0.45), cloud: [0, 1].map(j => mixC(cloudOf(a)[j], cloudOf(b)[j], k)),
      night: h < 4.3 || h > 21 ? 1 : h < 5.6 ? (5.6 - h) / 1.3 : h > 19.6 ? (h - 19.6) / 1.4 : 0 };
  }
  const SUN0 = SUN_DIR.clone(), MOON = new T3.Vector3(0.35, 0.62, 0.5).normalize(), _sv = new T3.Vector3();
  let todH = null, todWx = '';
  function todTick() {                                     // once a frame: the light of the hour, when it has moved enough
    const L = level, h = L && L.tod ? L.tod() : null;
    if (h == null) {                                       // no hour any more (the menu's cinematic left): the level's own light again
      if (todH !== null) { todH = null; sunAt.L = null; SUN_DIR.copy(SUN0); if (L) { ATM = L.night ? ATMOS.night : L.rain ? ATMOS.rain : L.fogR ? ATMOS.mist : null; L.nightK = 0; applyLight(); } }
      return;
    }
    const wk = (L.wx ? (L.wx.rain || 0) + ':' + (L.wx.mist || 0) + ':' + (L.wx.grey || 0) : '') + (L.look ? '|' + L.look.k.toFixed(3) : '');   // the depot's weather of the season (depot.js, view only); a cinematic's own light
    if (todH !== null && Math.abs(h - todH) < 0.03 && wk === todWx) return;
    todH = h; todWx = wk;
    let T = todLight(h);
    const mixA = (A, k) => { if (!(k > 0)) return; const m = (x, y) => x + (y - x) * k; T = Object.assign(T, { sky: mixC(T.sky, A.sky, k), ground: mixC(T.ground, A.ground, k), hemi: m(T.hemi, A.hemi),
      sun: mixC(T.sun, A.sun, k), power: m(T.power, A.power), exp: m(T.exp, A.exp ?? T.exp), haze: mixC(T.haze, A.haze, k), far: mixC(T.far, A.far, k), shade: m(T.shade, A.shade), stops: T.stops.map((c, j) => mixC(c, A.stops[j], k)),
      fog: [m(T.fog[0], (A.fog || T.fog)[0]), m(T.fog[1], (A.fog || T.fog)[1])], zen: mixC(T.zen, A.zen, k), cover: m(T.cover, A.cover), cloud: T.cloud.map((c, j) => mixC(c, cloudOf(A)[j], k)) }); };
    if (L.wx) { mixA(ATMOS.rain, Math.max(L.wx.grey || 0, L.wx.rain ? 0.7 : 0)); mixA(ATMOS.mist, L.wx.mist || 0); }   // mixed into the hour's light: grey (overcast), mist, rain, each 0…1
    // a cinematic's own light (opening.js: the dawn of the opening), a key like TOD_KEYS' mixed in by L.look.k (view only)
    if (L.look && L.look.key) mixA(L.look.key, Math.max(0, Math.min(1, L.look.k)));
    if (L.rain) { const r = ATMOS.rain, m = (x, y) => x + (y - x) * 0.7; T = Object.assign(T, { sky: mixC(T.sky, r.sky, 0.7), ground: mixC(T.ground, r.ground, 0.7), hemi: m(T.hemi, r.hemi),
      sun: mixC(T.sun, r.sun, 0.7), power: m(T.power, r.power), haze: mixC(T.haze, r.haze, 0.7), far: mixC(T.far, r.far, 0.7), shade: m(T.shade, r.shade), stops: T.stops.map((c, j) => mixC(c, r.stops[j], 0.7)), fog: r.fog,
      zen: mixC(T.zen, r.zen, 0.7), cover: 1, cloud: T.cloud.map((c, j) => mixC(c, r.cloud[j], 0.7)) }); }
    ATM = T; L.nightK = T.night; applyLight();
    // The sun's direction is held still during play (owner, 18 December 2026: «les ombres es segueixen movent, les dels
    // edificis també»): the depot's clock runs fast, and a sun that followed it moved every shadow across the ground every
    // few seconds. It is placed when a scene starts, follows the hour only in a cinematic (the opening's sunrise), and
    // moves again only after a jump of the clock of more than two hours (an interval, a march). The light's colours
    // still follow the hour: they move no shadow.
    const cine = !!(window.V3D_OPEN && V3D_OPEN.on) || CINE.focus > 0;
    if (!cine && sunAt.L === L && sunAt.h !== null && Math.abs(h - sunAt.h) < 2) return;
    sunAt.L = L; sunAt.h = h;
    const hh = Math.min(19.6, Math.max(5.6, ((h % 24) + 24) % 24)), az = (hh - 6) / 12 * Math.PI, el = Math.max(0.16, Math.sin(Math.PI * (hh - 5.4) / 14.4) * 0.95);
    _sv.set(Math.cos(az) * Math.cos(Math.asin(el)), el, Math.sin(az) * Math.cos(Math.asin(el))).lerp(MOON, T.night).normalize();
    SUN_DIR.copy(_sv);
  }
  const sunAt = { L: null, h: null };
  let drawn = false;                                                        // a frame has been drawn (the materials are built)
  // Dynamic resolution: a running average of the frame time; above the budget (60 frames a second) for half a second
  // the pixel ratio drops by a step, below three quarters of it for two seconds it climbs back.
  const DYN = { k: 1, ema: 16.7, last: 0, slow: 0, quick: 0, BUDGET: 1000 / 58 };
  const basePR = () => gfx.res === 'normal' ? 1 : Math.min(2, window.devicePixelRatio || 1);
  function dynRes(now) {
    const raw = DYN.last ? now - DYN.last : 16.7, dt = Math.min(100, raw); DYN.last = now;
    if (!gfx.dynres) return;
    const L = typeof level !== 'undefined' ? level : null; if (L !== DYN.lv) { DYN.lv = L; DYN.lvT = now; DYN.slow = 0; }
    if (now - (DYN.lvT || 0) < 6000) return;                                // (and the first seconds of a level or a walk, while its scenery streams in)
    if (raw > 250) return;                                                   // (19 December 2026) a stall (a load, a build) is no slow drawing: the resolution fell to 0.6 after every entry into the open world
    DYN.ema += (dt - DYN.ema) * 0.1;
    DYN.slow = DYN.ema > DYN.BUDGET ? DYN.slow + dt : 0; DYN.quick = DYN.ema < DYN.BUDGET * 0.75 ? DYN.quick + dt : 0;
    let k = DYN.k;
    if (DYN.slow > 500 && k > 0.5) k = Math.max(0.5, k * 0.85);
    else if (DYN.quick > 2000 && k < 1) k = Math.min(1, k / 0.85);
    if (k !== DYN.k) { DYN.k = k; DYN.slow = DYN.quick = 0; R3.setPixelRatio(basePR() * k); }
  }
  // The automatic quality (owner, 9 December 2026): while a level, a walk or the open world is played, the frames are
  // timed in windows of 8 s (the first 6 s after a level starts, a hidden tab and the long stalls of loading are left
  // out). Two slow windows in a row (under 38 frames a second, with the dynamic resolution already at its floor or off)
  // step the quality down one preset, with a notice that can undo it; three quick ones (over 80, full resolution) step
  // it up one, at most to Alta and never again after a step down (a warm laptop would swing). Only while the settings
  // are one of the presets and «Ajust automàtic» is on.
  const AQW = { t0: 0, n: 0, busy: 0, slow: 0, quick: 0, lv: null, lvT: 0, last: 0, cool: 0 };
  function autoQ(now) {
    const dt = AQW.last ? now - AQW.last : 0; AQW.last = now;
    if (!gfx.autoq || document.hidden || typeof screen === 'undefined' || screen !== 'game' || window.V3D_BENCH) { AQW.t0 = 0; return; }
    const L = typeof level !== 'undefined' ? level : null;
    if (L !== AQW.lv) { AQW.lv = L; AQW.lvT = now; AQW.t0 = 0; }
    if (now - AQW.lvT < 6000 || now < AQW.cool) { AQW.t0 = 0; return; }   // (a paused game is still drawn: it counts)
    if (!AQW.t0) { AQW.t0 = now; AQW.n = 0; AQW.busy = 0; return; }
    if (dt > 250) AQW.busy += dt; else AQW.n++;
    const span = now - AQW.t0 - AQW.busy;
    if (span < 8000) return;
    const fps = AQW.n * 1000 / Math.max(1, span); AQW.t0 = 0;
    if (AQW.busy > 2500) return;                                             // a window spent loading says nothing
    const floor = !gfx.dynres || DYN.k <= 0.55, pi = presetOf();
    AQW.slow = fps < 38 && floor ? AQW.slow + 1 : 0;
    AQW.quick = fps > 80 && DYN.k >= 1 ? AQW.quick + 1 : 0;
    if (pi < 0) return;
    if (AQW.slow >= 2 && pi > 0) stepQ(pi, pi - 1, fps);
    else if (AQW.quick >= 3 && pi < 2 && !(AQ && AQ.down)) stepQ(pi, pi + 1, fps);
  }
  function stepQ(from, to, fps) {
    AQW.slow = AQW.quick = 0; AQW.cool = performance.now() + 20000;
    const keep = { light: gfx.light, men: gfx.men, palette: gfx.palette };
    for (const [k, v] of Object.entries(PRESETS[to][1])) gfx[k] = v;
    Object.assign(gfx, keep); DYN.k = 1; applyGfx(); if (world) world.at = null;
    if (V3D_GFX.onChange) V3D_GFX.onChange();
    AQ = Object.assign({ down: 0, up: 0 }, AQ || {}); if (to < from) AQ.down++; else AQ.up++;
    try { localStorage.setItem(GFX_KEY, JSON.stringify(gfx)); localStorage.setItem(AQ_KEY, JSON.stringify(AQ)); } catch (e) { /* private window */ }
    console.info('web3d: quality ' + PRESETS[from][0] + ' → ' + PRESETS[to][0] + ' (' + fps.toFixed(0) + ' fps)');
    qNotice(from, to);
  }
  function qNotice(from, to) {
    const tr = s => (typeof i18nTr === 'function' ? i18nTr(s) : s);
    let el = document.getElementById('v3dQ');
    if (!el) {
      el = document.createElement('div'); el.id = 'v3dQ';
      el.style.cssText = 'position:fixed;left:50%;top:128px;transform:translateX(-50%);z-index:60;display:flex;gap:14px;align-items:center;padding:9px 14px;border-radius:10px;background:rgba(20,24,30,.86);color:#f2ece0;font:600 13px/1.35 system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.35);backdrop-filter:blur(8px);transition:opacity .4s';
      document.body.appendChild(el);
    }
    const down = to < from, nm = tr(PRESETS[to][0]);
    el.innerHTML = '<span></span><button type="button" style="font:inherit;color:#f2ece0;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.25);border-radius:6px;padding:3px 10px;cursor:pointer"></button>';
    el.firstChild.textContent = down ? tr('Qualitat %s, perquè el joc vagi fluid').replace('%s', nm) : tr('El joc va sobrat: qualitat %s').replace('%s', nm);
    el.lastChild.textContent = tr('Desfer');
    el.lastChild.onclick = () => {                                           // back to the preset before, and no more automatic steps
      for (const [k, v] of Object.entries(PRESETS[from][1])) if (k !== 'light' && k !== 'men' && k !== 'palette') gfx[k] = v;
      gfx.autoq = false; DYN.k = 1; applyGfx(); if (world) world.at = null;
      try { localStorage.setItem(GFX_KEY, JSON.stringify(gfx)); } catch (e) { /* private window */ }
      if (V3D_GFX.onChange) V3D_GFX.onChange();
      el.style.opacity = 0; setTimeout(() => el.remove(), 400);
    };
    el.style.opacity = 1; clearTimeout(qNotice.t); qNotice.t = setTimeout(() => { el.style.opacity = 0; setTimeout(() => el.remove(), 400); }, 9000);
  }
  // Instanced meshes are filled up to their count each frame, but three uploads the whole buffer (a few hundred KB a
  // frame in the open world): before each render, a buffer that changed is uploaded only up to its count.
  // An instanced mesh with no instance this frame (most of the men's parts, the empty ghosts) is still prepared by
  // three for every pass (its uniforms written, its bindings checked) before the draw is skipped: it is moved to a layer
  // no camera sees until it has instances again (V3D_PERF, 9 December 2026).
  const INSTV = new WeakMap(), EMPTY_LAYER = 6;
  // Cleared ground (owner, 16 December 2026: «arbres i arbustos flotant ... que no torni a passar mai més»). The
  // scenery's vegetation is placed once, when the world is built; anything that takes ground afterwards (the bivouac's
  // tents and fires, a camp, a cart) used to stand on top of it, and a bush inside a tent showed through the canvas as a
  // bush lying on the roof. KIT.clear.add(id, [[x, z, r]...]) clears circles of the scene (scene coordinates): every
  // instance of every instanced mesh of the world (trees, crowns, bushes, hedges, plants, fences; the wildlife moves
  // and is left alone) whose foot stands within r + CLEAR_REACH of a centre is hidden (its matrix saved and scaled to
  // nothing), and given back by KIT.clear.remove(id). Meshes whose matrices are rewritten later (the trees' LOD) are
  // cleared again before the next frame is drawn (clearTick, by the buffer's version).
  // (userData.twin: a far shape that shares its near mesh's matrices, perf3d.js; read twice, each reading would mark the
  // matrices as rewritten for the other and both would be cleared again every frame)
  const CLEARS = new Map(), CLEAR_REACH = 2.6, CLEARED = new WeakMap(), ZERO4 = new T3.Matrix4().makeScale(0, 0, 0);
  let CLR_LIST = null, CLR_AT = 0;
  function clearMeshes() {                                                   // the world's instanced meshes, refreshed every 20 frames (chunks stream in)
    if (CLR_LIST && CLR_LIST.root === (world && world.root) && ++CLR_AT % 20) return CLR_LIST.list;
    const out = []; if (world && world.root) world.root.traverse(o => { if (o.isInstancedMesh && !o.userData.twin && !/wild|bird|fish|deer|hare|fowl|animal|beast/i.test(o.name || '')) out.push(o); });
    CLR_LIST = { root: world && world.root, list: out }; return out;
  }
  // (19 December 2026: the grazing beasts, which move every frame, were tested again every frame: a tenth of the game's
  // time; like the wild animals, they are scenery that walks, not scenery standing on claimed ground)
  // an instance is in a cleared place when its foot is in a circle (with CLEAR_REACH), or a test (the houses' and forts'
  // own ground, in the world's own coordinates) holds at its foot or at four points of its reach (a crown's half-width)
  const _cM = new T3.Matrix4(), _cP = new T3.Vector3(), _cL = new T3.Vector3(), _cS = new T3.Vector3(), _cQ = new T3.Quaternion(), _cInv = new T3.Matrix4();
  // (performance, 19 December 2026: every instance was tested against every claimed circle, 1.6 s of the open world's
  // load; the circles are now listed by 16 m cells, each in every cell its reach touches, and an instance asks its own cell)
  let CLR_GRID = null;
  function clearGrid(circles) {
    if (CLR_GRID && CLR_GRID.ver === CLEAR_API.ver && CLR_GRID.n === circles.length) return CLR_GRID;
    const m = new Map(), C = 16;
    for (const c of circles) { const [x, z, r] = c, e = r + CLEAR_REACH;
      for (let j = Math.floor((z - e) / C); j <= Math.floor((z + e) / C); j++) for (let i = Math.floor((x - e) / C); i <= Math.floor((x + e) / C); i++) { const k = i * 65536 + j; let L = m.get(k); if (!L) m.set(k, L = []); L.push(c); } }
    return (CLR_GRID = { ver: CLEAR_API.ver, n: circles.length, get: (x, z) => m.get(Math.floor(x / C) * 65536 + Math.floor(z / C)) || [] });
  }
  function clearHit(P, L, ext, circles, tests) {
    for (const [x, z, r] of clearGrid(circles).get(P.x, P.z)) if (Math.hypot(P.x - x, P.z - z) < r + CLEAR_REACH) return true;
    for (const f of tests) { if (f(L.x, L.z)) return true; if (ext > 0.3) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (f(L.x + a * ext, L.z + b * ext)) return true; }
    return false;
  }
  function clearApply(m) {
    const _t0 = performance.now(); CLR_STAT.n++; CLR_STAT.inst += m.count; const _nm = m.name || (m.parent && m.parent.name) || '?'; CLR_STAT.by[_nm] = (CLR_STAT.by[_nm] || 0) + 1;
    let st = CLEARED.get(m); if (!st) CLEARED.set(m, st = { saved: new Map(), ver: -1 });
    const all = [...CLEARS.values()], circles = [].concat(...all.filter(Array.isArray)), tests = all.filter(c => typeof c === 'function');
    m.updateMatrixWorld(); _cInv.copy(world.root.matrixWorld).invert();
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    const bb = m.geometry.boundingBox, half = Math.max(-bb.min.x, bb.max.x, -bb.min.z, bb.max.z);
    for (let i = 0; i < m.count; i++) {
      m.getMatrixAt(i, _cM); const e = _cM.elements;
      if (st.saved.has(i)) { if (e[0] === 0 && e[5] === 0 && e[10] === 0) continue; st.saved.delete(i); }   // rewritten by its owner since: test it afresh
      _cM.decompose(_cP, _cQ, _cS); if (_cS.y === 0) continue;
      _cP.applyMatrix4(m.matrixWorld); _cL.copy(_cP).applyMatrix4(_cInv);
      if (clearHit(_cP, _cL, Math.min(3, half * _cS.x * 0.6), circles, tests)) { st.saved.set(i, _cM.clone()); m.setMatrixAt(i, ZERO4); }
    }
    for (const [i, M0] of [...st.saved]) {                                    // given back where nothing claims the ground any more
      M0.decompose(_cP, _cQ, _cS); _cP.applyMatrix4(m.matrixWorld); _cL.copy(_cP).applyMatrix4(_cInv);
      if (!clearHit(_cP, _cL, Math.min(3, half * _cS.x * 0.6), circles, tests)) { m.setMatrixAt(i, M0); st.saved.delete(i); }
    }
    m.instanceMatrix.needsUpdate = true; st.ver = m.instanceMatrix.version;
    CLR_STAT.ms += performance.now() - _t0;
  }
  const CLR_STAT = { n: 0, inst: 0, ms: 0, by: {} };
  function clearAll() { CLR_LIST = null; for (const m of clearMeshes()) clearApply(m); }
  function clearTick() {
    if (!CLEARS.size || !world || !world.root || window.V3D_NOCLEAR) return;   // (V3D_NOCLEAR: an A/B of its cost)
    for (const m of clearMeshes()) { const st = CLEARED.get(m); if (!st || st.ver !== m.instanceMatrix.version) clearApply(m); }
  }
  const CLEAR_API = {
    // add(id, [[x, z, r]...]) circles in scene coordinates, or add(id, (x, z) => bool) a test in the world's coordinates
    add(id, c) { CLEARS.set(id, typeof c === 'function' ? c : c.map(q => q.slice())); CLEAR_API.ver++; if (world && world.root) clearAll(); },
    remove(id) { if (!CLEARS.delete(id)) return; CLEAR_API.ver++; if (world && world.root) clearAll(); },
    // fell(circles, minH): copies of the scenery that stands in the circles now (whole trees, bushes), to be brought down
    // in sight before the ground is claimed (bivouac.js: the camp in a wood, owner 27 December 2026). Each { x, z, h, set(ang,
    // dir, k) }: leaning ang radians towards dir (web angle), its size times k; flush() after the frame's changes, dispose() at the end.
    fell(circles, minH = 0.5) {
      const by = new Map(), made = [], M = new T3.Matrix4(), A = new T3.Matrix4(), ax = new T3.Vector3(), col1 = new T3.Color();
      for (const m of clearMeshes()) {
        if (!m.visible || !m.count || m.layers.mask !== 1 || (m.material && (m.material.colorWrite === false || (m.material.transparent && m.renderOrder === 4)))) continue;
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
        const top = m.geometry.boundingBox.max.y, got = []; m.updateMatrixWorld();
        for (let i = 0; i < m.count; i++) {
          m.getMatrixAt(i, M); if (M.elements[5] === 0) continue; M.premultiply(m.matrixWorld); const e = M.elements, x = e[12], z = e[14], g = hgtW(x, z), h = e[13] + top * Math.hypot(e[4], e[5], e[6]) - g;
          if (h < minH || e[13] - g > 6 || !circles.some(c => Math.hypot(x - c[0], z - c[1]) < c[2] + CLEAR_REACH)) continue;
          got.push([i, M.clone(), x, z, h]);
        }
        if (!got.length || got.length > 400) continue;
        const c = new T3.InstancedMesh(m.geometry, m.material, got.length); c.castShadow = c.receiveShadow = true; c.frustumCulled = false; c.name = 'felled'; scene.add(c); made.push(c);
        got.forEach(([i, M0, x, z, h], j) => { c.setMatrixAt(j, M0); if (m.instanceColor) { m.getColorAt(i, col1); c.setColorAt(j, col1); }
          const k = Math.round(x * 5) + ',' + Math.round(z * 5); let t = by.get(k); if (!t) by.set(k, t = { x, z, h: 0, parts: [] }); t.h = Math.max(t.h, h); t.parts.push([c, j, M0]); });
      }
      const list = [...by.values()]; for (const t of list) { const y = hgtW(t.x, t.z);
        t.set = (ang, dir, k) => { A.makeRotationAxis(ax.set(Math.sin(dir), 0, -Math.cos(dir)), -ang); A.scale(_cS.set(k, k, k)); const e = A.elements, a = -t.x, b = -y, d = -t.z;   // about its foot
          const tx = e[0] * a + e[4] * b + e[8] * d, ty = e[1] * a + e[5] * b + e[9] * d, tz = e[2] * a + e[6] * b + e[10] * d; e[12] = tx + t.x; e[13] = ty + y; e[14] = tz + t.z;
          for (const [c, j, M0] of t.parts) c.setMatrixAt(j, M.multiplyMatrices(A, M0)); }; }
      return { list, flush() { for (const c of made) c.instanceMatrix.needsUpdate = true; }, dispose() { for (const c of made) { scene.remove(c); c.dispose(); } made.length = 0; } };
    },
    has: id => CLEARS.has(id), get size() { return CLEARS.size; }, stat: () => CLR_STAT,
    // (16 December 2026) at(x, z, m): is the point (world coordinates) claimed, within m metres; for the builders
    // that place scenery of their own after the world (wildlife.js's plants), so that they skip claimed ground
    at(x, z, m = 0) { for (const c of CLEARS.values()) { if (typeof c === 'function') { if (c(x, z)) return true; } else for (const [cx, cz, r] of c) if (Math.hypot(x - cx, z - cz) < r + m) return true; } return false; },
    ver: 0,  // counts the changes of the claims
    gen: 0   // counts the worlds built: scenery made from hgt() before a world was built must be made again
  };
  // The scenery on the ground (owner, 16 December 2026: «que no torni a passar mai més»). Every builder places its
  // instances at hgt() itself, and each new builder has been one more chance to forget (a lift for a bank that is not
  // there, a height taken before the relief was baked, a place a fort dug out afterwards). Once the world is built, every
  // instanced mesh of the world whose shape stands on its origin (its lowest point within 0.35 m of it) and whose
  // instances stand on the ground as a rule (their median height within 0.2 m of hgt) has its exceptions brought down:
  // an instance more than 0.2 m above hgt is set on it (0.05 m in). Whatever else stands at the very same spot (a crown on
  // its trunk) comes down with it. Nothing is ever raised: a foot sunk in the ground is not seen.
  function settleScenery() {
    if (!world || !world.root) return 0;
    const root = world.root, inv = new T3.Matrix4().copy(root.matrixWorld).invert(), M = new T3.Matrix4(), P = new T3.Vector3(), L = [], drop = new Map(), key = (x, z) => Math.round(x * 10) + ',' + Math.round(z * 10);
    let n = 0;
    // the trees first, in their own list: their meshes hold only those in view and are filled again from it (layoutTrees),
    // so a tree brought down in a mesh alone went up again at the next change
    for (const t of world.trees) { const d = t.base - hgtW(t.x, t.y); if (d <= 0.2) continue; const dy = d + 0.05; for (const k of ['cm', 'fm', 'tm', 'sm']) if (t[k]) t[k].elements[13] -= dy; t.base -= dy; t.top -= dy; t.cy -= dy; n++; }
    if (n) layoutTrees();
    root.updateMatrixWorld(true);
    root.traverse(o => { if (o.isInstancedMesh && o.count && !o.userData.twin && !/wild|bird/i.test(o.name || '')) L.push(o); });
    for (const m of L) {
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox;
      if (bb.min.y < -0.35 || bb.min.y > 0.35) continue;
      const rel = new T3.Matrix4().multiplyMatrices(inv, m.matrixWorld), gaps = [];
      for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); if (M.elements[5] === 0) continue; P.setFromMatrixPosition(M).applyMatrix4(rel); gaps.push(P.y - hgtW(P.x, P.z)); }
      if (gaps.length < 3) continue; const med = gaps.slice().sort((a, b) => a - b)[gaps.length >> 1]; if (Math.abs(med) > 0.2) continue;
      let ch = false;
      for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); if (M.elements[5] === 0) continue; P.setFromMatrixPosition(M).applyMatrix4(rel);
        const d = P.y - hgtW(P.x, P.z); if (d <= 0.2) continue;
        const dy = d + 0.05; M.elements[13] -= dy; m.setMatrixAt(i, M); drop.set(key(P.x, P.z), dy); ch = true; n++; }
      if (ch) m.instanceMatrix.needsUpdate = true;
    }
    if (drop.size) for (const m of L) {                                          // the parts standing on a dropped foot (a crown, its shadow)
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox; if (bb.min.y >= -0.35 && bb.min.y <= 0.35) continue;
      const rel = new T3.Matrix4().multiplyMatrices(inv, m.matrixWorld); let ch = false;
      for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); P.setFromMatrixPosition(M).applyMatrix4(rel); const dy = drop.get(key(P.x, P.z)); if (dy === undefined) continue; M.elements[13] -= dy; m.setMatrixAt(i, M); ch = true; }
      if (ch) m.instanceMatrix.needsUpdate = true;
    }
    world.settled = n; return n;
  }
  function trimUploads() {
    scene.traverseVisible(o => {
      if (!o.isInstancedMesh) return;
      if (o.count === 0) { if (o.layers.mask !== 1 << EMPTY_LAYER) { o.userData.v3dMask = o.layers.mask; o.layers.set(EMPTY_LAYER); } return; }
      if (o.layers.mask === 1 << EMPTY_LAYER && o.userData.v3dMask != null) { o.layers.mask = o.userData.v3dMask; o.userData.v3dMask = null; }
      for (const [a, w] of [[o.instanceMatrix, 16], [o.instanceColor, 3]]) {
        // the range is set afresh at every change (owner, 10 December 2026, «arbres flotants»): three's WebGPU renderer
        // copies the ranges into its own buffer and clears only that copy, so a range once set stayed at the first count
        // and the instances added later (fruit trees, shrubs, animals) kept the matrices of earlier frames
        if (!a) continue;
        const n = Math.max(1, Math.min(o.count, a.count)), key = a.version * 1e6 + n;
        if (key === INSTV.get(a)) continue; INSTV.set(a, key);
        a.clearUpdateRanges();
        a.addUpdateRange(0, n * w);
      }
    });
  }
  // Where a fog level's veil is open: round the company in play; during the level's opening cinematic (context.js) round
  // the point its camera looks at, and wide enough for the shot, or two of the three shots are a blank screen (owner,
  // 22 December 2026). The men out of the opening are not drawn. The rules (level.fogR) do not change.
  function fogAt() {
    if (!level || !level.fogR) return null;
    const X = window.V3D_CTX, q = X && X.on && X.cam;
    if (q) return { x: q.ax, y: q.az, r: Math.max(80, 1.1 * Math.hypot(q.ax - q.px, q.az - q.pz)) };
    if (!co.members.length) return null;
    const c = unitCentre(); return { x: c.x, y: c.y, r: level.fogR };
  }
  const FOGP = { on: false, r: 24, c: new T3.Vector2() }, _one = new T3.Color(1, 1, 1);
  function applyLight() {
    const L = ATM || LIGHTS[gfx.light] || LIGHTS.gold;
    hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi;
    sun.color.set(L.sun); sun.intensity = L.power; R3.toneMappingExposure = L.exp;
    HAZE.set(L.haze); scene.fog.color.copy(HAZE); paintSky(L.stops);
    SKY.zen.value.set(skyZen(L)); SKY.top.value.set(L.stops[0]); SKY.mid.value.set(L.stops[1]); SKY.hor.value.set(L.stops[2]);
    // aerial perspective (section 2c): the near and the far haze; without it, one haze colour as before
    const air = gfx.air !== false; AIR.on.value = air ? 1 : 0; AIR.pal.value = gfx.palette === 'vivid' ? 0 : 1;
    AIR.near.value.copy(HAZE); AIR.far.value.set(air ? farOf(L) : L.haze); AIR.sun.value.set(L.sun).multiplyScalar(L === ATMOS.night || (L.night || 0) > 0.5 ? 0.15 : 0.5);
    SKY.haze.value.copy(AIR.far.value);
    { const w = AIR.wb.value.set(L.sun), y = 0.2126 * w.r + 0.7152 * w.g + 0.0722 * w.b; w.multiplyScalar(1 / Math.max(1e-3, y)).lerp(_one, 0.5); }   // half the light's tint (the sky's light is cooler), luminance 1
    AIR.nite.value = L === ATMOS.night ? 1 : L.night || 0;
    sun.shadow.intensity = L.shade ?? 0.85; if (csm) for (const l of csm.lights) l.shadow.intensity = sun.shadow.intensity;
    SKY.sun.value.set(L.sun); SKY.night.value = L === ATMOS.night ? 1 : L.night || 0; SKY.cover = L.cover ?? 0.45;
    const cl = cloudOf(L); SKY.lit.value.set(cl[0]); SKY.shade.value.set(cl[1]);
  }
  // Cascaded shadows: the sun's shadow node is replaced by three's CSMShadowNode, which renders one map per cascade
  // (soft PCF, 2048 each) and follows the view; the cascades reach as far as the haze (updated in render()).
  let csm = null, csmKey = '';
  function applyGfx() {
    applyLight();
    const sh = gfx.shadows === 'csm' && !ADD.csm ? 'soft' : gfx.shadows, cs = sh === 'csm';
    // v4 (9 December 2026): the simple shadows take a smaller radius (5 texels of a 1024 map, meant for the VSM blur,
    // washed them out). (The cascades keep the PCFSoft filter: a type of their own is what rebuilds the materials
    // when the quality changes while playing; with the same type as the simple shadows, these were lost.)
    const type = sh === 'simple' ? T3.PCFShadowMap : cs ? T3.PCFSoftShadowMap : T3.VSMShadowMap, size = sh === 'simple' ? 1024 : 2048;
    sun.shadow.radius = sh === 'simple' ? 2.2 : 5; sun.shadow.normalBias = sh === 'simple' ? 0.09 : 0.02;   // simple: larger texels, which striped the sloping banks
    if (R3.shadowMap.enabled !== (sh !== 'off') || R3.shadowMap.type !== type || sun.shadow.mapSize.x !== size || !!csm !== cs) {
      // WebGPURenderer builds one shadow node per light, for the shadow type and size of that moment, and rebuilds the
      // materials only when the lights change: so a new sun (a copy of the old one) takes the new type and size (a
      // shadow node dropped while the shadows were off must not be reused either).
      if (csm) { csm.dispose(); csm = null; }
      if (drawn) {
        const old = sun; sun = old.clone(); sun.shadow.mapSize.set(size, size);
        scene.remove(old, old.target); scene.add(sun, sun.target); old.dispose();
      }
      R3.shadowMap.enabled = sun.castShadow = sh !== 'off'; R3.shadowMap.type = type; sun.shadow.mapSize.set(size, size);
      delete sun.shadow.shadowNode;                                          // (three tests it against undefined)
      if (cs) { csm = new ADD.csm.CSMShadowNode(sun, { cascades: 2, maxFar: 200, mode: 'practical', lightMargin: 80 }); csm.fade = true; sun.shadow.shadowNode = csm; csmKey = ''; }
    }
    if (!gfx.dynres) DYN.k = 1;
    R3.setPixelRatio(basePR() * DYN.k);
    if (clutter) { clutter.grass.visible = gfx.grass; clutter.stones.visible = gfx.stones; }
    ANIM.uWind.value = gfx.wind ? 1 : 0; ANIM.uWater.value = gfx.water ? 1 : 0; ANIM.uRefl.value = gfx.reflect ? 1 : 0;
    SKYDOME.visible = !!gfx.sky; scene.background = gfx.sky ? null : skyTex;
    if (window.V3D_TERRAIN) V3D_TERRAIN.apply();                              // section 8 (defined later)
  }
  function setGfx(k, v) {
    if (!(k in GFX_DEF)) return; gfx[k] = v; applyGfx();
    if (k === 'far' && world) world.at = null;                               // the open map streams again at the new distance
    try { localStorage.setItem(GFX_KEY, JSON.stringify(gfx)); } catch (e) { /* private window */ }
  }

  // The post pass (three's node post-processing, TSL). The scene is drawn into a multisampled target with a second
  // target that keeps the distance along the view, then one full-screen pass puts the picture together:
  // - outline: darkens the pixels where the distance breaks (both sides of each silhouette, so the line is about two
  //   pixels wide); the lines fade with the distance so the far woods do not turn into scribbles;
  // - ao (2026-12-03): ambient occlusion from three's GTAO node, at half resolution, softened by four taps here and
  //   faded out with the distance like the outline;
  // - bloom (2026-12-03): three's bloom node, a weak, wide glow round the brightest light only;
  // - the fog round the company (FOGP);
  // - dof (2026-12-03): three's depth-of-field node, only while a cinematic camera is on (cinema.js, context.js,
  //   interlude.js), focused on the point the camera looks at;
  // - then tone mapping and the sRGB output, and in display space the colour grade (grade, 2026-12-03): a warm white
  //   balance and warm lift in the shadows (by the light of the hour: none at night), a little more saturation and a
  //   gentle S-curve, and the light vignette.
  // The graph is rebuilt only when ao, bloom or dof change (one graph per combination, kept); the rest are uniforms.
  // Without any of them (the Baixa preset), the scene is drawn straight to the screen.
  const PU = { px: TSL.uniform(new T3.Vector2()), cn: TSL.uniform(0.5), cf: TSL.uniform(2000), f0: TSL.uniform(100), f1: TSL.uniform(300),
    outl: TSL.uniform(1), fogOn: TSL.uniform(0), fogC: TSL.uniform(new T3.Vector2()), fogR: TSL.uniform(24), fogK: TSL.uniform(1), fogCol: TSL.uniform(new T3.Color()),
    pInv: TSL.uniform(cam3.projectionMatrixInverse), camW: TSL.uniform(cam3.matrixWorld),     // the camera's own matrices, by reference
    grade: TSL.uniform(1), warm: TSL.uniform(1), vig: TSL.uniform(1), aoK: TSL.uniform(0.85),
    olSoft: TSL.uniform(1),
    focus: TSL.uniform(30), focal: TSL.uniform(20), bokeh: TSL.uniform(1.6) };
  const POST = new T3.PostProcessing(R3);
  POST.outputColorTransform = false;                                                             // done in the graph, before the grade
  const CINE = { focus: 0 };                                                                     // > 0 while a cinematic camera is on (placeCamera)
  const PP = (() => {
    const { Fn, If, vec2, vec3, vec4, float, uv, screenUV, smoothstep, mix, max, abs, length, clamp, select, getViewPosition, viewZToPerspectiveDepth, renderOutput, luminance } = TSL;
    // A multisampled depth buffer cannot be read in WebGPU, so the scene pass writes the distance along the view (a
    // second, multisampled colour target, half float): whole metres in x and the rest in y, so it keeps millimetres
    // at any distance (the multisample resolve averages each part, and the parts still add up). Its alpha is 0, so
    // the see-through smoke, glints and flashes leave it unchanged, as they left the depth buffer before.
    const sp = TSL.pass(scene, cam3, { samples: 4 });
    const zv = TSL.positionView.z.negate();
    sp.setMRT(TSL.mrt({ output: TSL.output, vz: vec4(zv.floor(), zv.fract(), 0, 0) }));
    const tCol = sp.getTextureNode('output'), tVz = sp.getTextureNode('vz');
    const vzAt = p => { const t = tVz.sample(p); return t.x.add(t.y); };
    const lz = p => { const v = vzAt(p); return select(v.greaterThan(0), v, PU.cf); };           // the sky: as far as the far plane
    // GTAO reads a depth texture: the distance turned back into depth, in a float target (the sky at 1, which it skips)
    let aoN = null, aoTex = null, aoRT = [];
    if (ADD.ao) {
      const v = vzAt(uv());                                     // (plain expressions: an RTT input must not be a Fn with a return)
      const dep = TSL.rtt(vec4(select(v.greaterThan(0), viewZToPerspectiveDepth(v.negate(), PU.cn, PU.cf), 1), 0, 0, 1), 1, 1, { type: T3.FloatType, format: T3.RedFormat });
      // the normals from the same distances (flat faces, as the models are): GTAO's own way needs a real depth texture
      const p = getViewPosition(uv(), viewZToPerspectiveDepth(v.negate(), PU.cn, PU.cf), PU.pInv), n = TSL.normalize(TSL.cross(TSL.dFdx(p), TSL.dFdy(p)));
      const nrm = TSL.rtt(vec4(select(TSL.dot(n, p).greaterThan(0), n.negate(), n), 1), 1, 1, { type: T3.HalfFloatType });   // facing the camera
      aoRT = [dep, nrm];                                        // at half resolution, as GTAO itself (sized in render())
      aoN = ADD.ao.ao(dep, nrm, cam3);
      aoN.resolutionScale = 0.5; aoN.radius.value = 1.5; aoN.samples.value = 12; aoN.thickness.value = 1; aoN.distanceFallOff.value = 1;
      aoTex = aoN.getTextureNode();
    }
    const aoAt = p => {                                         // four bilinear taps one AO texel apart: about 4 × 4 texels, as GTAO's noise needs
      const t = vec2(1).div(aoN.resolution);
      return aoTex.sample(p.add(t.mul(vec2(-1, -1)))).r.add(aoTex.sample(p.add(t.mul(vec2(1, -1)))).r)
        .add(aoTex.sample(p.add(t.mul(vec2(-1, 1)))).r).add(aoTex.sample(p.add(t)).r).mul(0.25);
    };
    let bl = null;
    if (ADD.bloom) bl = ADD.bloom.bloom(tCol, 0.2, 0.6, 1.05);   // strength, radius, threshold (luminance before tone mapping)
    const hdrBody = o => {                                      // the picture before tone mapping (called inside a Fn)
      const uv0 = screenUV, c = tCol.sample(uv0).rgb.toVar(), z = lz(uv0), d = viewZToPerspectiveDepth(z.negate(), PU.cn, PU.cf);
      const far = float(1).sub(smoothstep(PU.f0, PU.f1, z));
      if (o.ao) c.mulAssign(mix(1, aoAt(uv0), PU.aoK.mul(far)));
      const zl = lz(uv0.sub(vec2(PU.px.x, 0))), zr = lz(uv0.add(vec2(PU.px.x, 0))), zd = lz(uv0.sub(vec2(0, PU.px.y))), zu = lz(uv0.add(vec2(0, PU.px.y)));
      const sh = zl.add(zr).sub(z.mul(2)), sv = zd.add(zu).sub(z.mul(2));
      const e = max(abs(sh), abs(sv)).div(z);                                                       // a plane leaves (almost) nothing here
      const a = smoothstep(0.004, 0.014, e).mul(far);
      // the thin outline (v4, 'soft'): only on the near side of a silhouette (one point wide), half as dark, and gone
      // by the middle distance; the concept art has none, so it only keeps the men readable against the ground
      const as = smoothstep(0.006, 0.03, max(sh, sv).div(z)).mul(float(1).sub(smoothstep(PU.f0.mul(0.45), PU.f1.mul(0.45), z)));
      c.assign(mix(c, c.mul(mix(0.12, 0.5, PU.olSoft)), mix(a.mul(0.9), as.mul(0.55), PU.olSoft).mul(PU.outl)));
      if (o.bloom) c.addAssign(bl.rgb);
      If(PU.fogOn.greaterThan(0.5), () => {                                                              // the fog round the company
        const w = PU.camW.mul(vec4(getViewPosition(uv0, d, PU.pInv), 1)).xyz;
        const r = select(d.greaterThan(0.99999), float(1e4), length(w.xz.sub(PU.fogC)));
        const f = smoothstep(PU.fogR.mul(0.3), PU.fogR, r).mul(0.97).add(smoothstep(0, PU.fogR.mul(0.3), r).mul(0.03)).toVar();
        f.assign(max(f, smoothstep(0, 1.4, float(1).sub(w.y)).mul(0.18).mul(smoothstep(PU.fogR.mul(0.15), PU.fogR.mul(0.5), r))));   // a low mist on the ground
        c.assign(mix(c, PU.fogCol, clamp(f, 0, 1).mul(PU.fogK)));
      });
      return vec4(c, 1);
    };
    const build = o => Fn(() => {
      // with depth of field the picture is first drawn into a target that the node blurs (one Fn each, none nested)
      const h = o.dof ? ADD.dof.dof(Fn(() => hdrBody(o))(), lz(uv()).negate(), PU.focus, PU.focal, PU.bokeh) : hdrBody(o);
      {
        // the grade (v4): a soft, warm tone curve after the concept art. No more white balance (it turned the tiles
        // fiery) and no S-curve: the mid-tones are lifted a little, the blacks raised to a warm, milky grey and the
        // whites held just under white, so the picture is light and of low contrast; a faint warmth in the shadows
        // follows the hour (none at night).
        const c = clamp(renderOutput(h).rgb, 0, 1).toVar(), g = PU.grade, w = PU.warm.mul(g);
        c.assign(mix(c, c.mul(c.mul(-0.12).add(1.12)), g));                                                // lift the mid-tones
        c.assign(mix(c, vec3(0.032, 0.028, 0.022).add(c.mul(0.955)), g));                                // milky, warm blacks; softer whites
        c.addAssign(vec3(0.014, 0.006, -0.006).mul(w).mul(c.oneMinus().mul(c.oneMinus())));              // warmth in the shadows
        c.mulAssign(mix(1, smoothstep(0.78, 0.3, length(uv().sub(0.5).mul(vec2(1.25, 1)))).mul(0.12).add(0.88), PU.vig));   // the light vignette
        return vec4(c, 1);
      }
    })();
    const graphs = new Map();
    let cur = null;
    return {
      aoN, bl,
      halfSize(w, h) { for (const t of aoRT) if (t.width !== w || t.height !== h) t.setSize(w, h); },
      use(o) {                                                    // o: { ao, bloom, dof } that can be drawn
        o = { ao: !!(o.ao && aoN), bloom: !!(o.bloom && bl), dof: !!(o.dof && ADD.dof) };
        const k = (o.ao ? 'a' : '') + (o.bloom ? 'b' : '') + (o.dof ? 'd' : '');
        if (k === cur) return;
        if (!graphs.has(k)) graphs.set(k, build(o));
        POST.outputNode = graphs.get(k); POST.needsUpdate = true; cur = k;
      } };
  })();
  function render() {
    drawn = true; { const t = performance.now(); dynRes(t); autoQ(t); }
    if (csm && csm.camera) {                                    // the cascades follow the view's projection and reach to the haze
      const mf = Math.min(cam3.far, scene.fog.far), k = [cam3.near, cam3.far, cam3.fov, cam3.aspect, mf].map(v => v.toFixed(3)).join();
      if (k !== csmKey) {
        csmKey = k; csm.maxFar = mf; csm.updateFrustums();
        for (const l of csm.lights) { l.shadow.camera.near = 1; l.shadow.camera.far = 80 + 2.5 * mf; l.shadow.camera.updateProjectionMatrix(); }
      }
    }
    clearTick(); trimUploads();
    if (window.V3D_PERF && R3.shadowMap.enabled) V3D_PERF.syncShadowLayers(csm && csm.lights ? [sun, ...csm.lights] : [sun]);   // the shadow proxies' layer (perf3d.js)
    AIR.n.value = scene.fog.near; AIR.f.value = scene.fog.far;                 // the aerial perspective's distances (section 2c)
    const dof = gfx.dof && CINE.focus > 0;
    if (!gfx.outline && !FOGP.on && !gfx.ao && !gfx.bloom && !gfx.grade && !dof) { R3.render(scene, cam3); return; }
    PP.use({ ao: gfx.ao, bloom: gfx.bloom, dof });
    if (gfx.ao && PP.aoN) {                                     // AO at half the screen's points, whatever the pixel ratio (HD: a quarter of its pixels)
      // 'low' (v4, the Mitjana preset): a quarter of the points and half the samples, about a sixth of the work; the
      // four taps below then blur it wider, which suits the soft contact shadows of the concept art
      const low = gfx.ao === 'low', q = (low ? 0.25 : 0.5) / Math.max(1, R3.getPixelRatio()); PP.aoN.resolutionScale = q; PP.aoN.samples.value = low ? 6 : 12;
      PP.halfSize(Math.max(1, Math.round(glc.width * q)), Math.max(1, Math.round(glc.height * q)));
    }
    const k = Math.max(1, R3.getPixelRatio());                                                       // one point wide whatever the resolution
    PU.px.value.set(k / glc.width, k / glc.height);
    PU.cn.value = cam3.near; PU.cf.value = cam3.far; PU.f0.value = scene.fog.near * 0.6; PU.f1.value = scene.fog.far * 0.7;
    PU.outl.value = gfx.outline ? 1 : 0; PU.olSoft.value = gfx.outline === 'soft' ? 1 : 0; PU.fogOn.value = FOGP.on ? 1 : 0;
    PU.grade.value = PU.vig.value = gfx.grade ? 1 : 0;
    // the warmth of the grade: full in the golden light, a little in the neutral one, less in rain and mist, none at night
    PU.warm.value = !ATM ? (gfx.light === 'gold' ? 1 : 0.35) : ATM === ATMOS.night ? 0 : ATM.night != null ? 1 - ATM.night : 0.4;
    if (FOGP.on) {
      // The veil of a daylight fog level is seen through (owner, 25 December 2026: level 4 was all white, the cinematic
      // and the play). The web's veil, 96 % opaque at fogR, hid three quarters of the 3D picture. It is now a grey haze
      // of 60 % at the most in play and 35 % in the opening, which closes a little beyond fogR: the ground, the trees and
      // the way stay readable. The enemies still appear only within level.fogR (the rule). A night level keeps its dark veil.
      const day = !(level && level.night), X = window.V3D_CTX, cine = !!(X && X.on && X.cam);
      PU.fogC.value.copy(FOGP.c); PU.fogR.value = FOGP.r * (day && !cine ? 1.35 : 1); PU.fogK.value = !day ? 1 : cine ? 0.35 : 0.6;
      PU.fogCol.value.copy(HAZE); if (day) PU.fogCol.value.multiplyScalar(0.7);
    }
    if (dof) { PU.focus.value = CINE.focus; PU.focal.value = Math.max(6, CINE.focus * 0.7); PU.bokeh.value = 1.6 * Math.max(1, R3.getPixelRatio()); }
    POST.render();
  }
  applyGfx();
  window.V3D_GFX = { PRESETS, auto: () => AQ, aqw: AQW, get: k => gfx[k], set: setGfx, all: () => Object.assign({}, gfx), setAll(o) { for (const k of Object.keys(o)) if (k in GFX_DEF) gfx[k] = o[k]; setGfx('outline', gfx.outline); } };                    // for Menú → Gràfics (ui.js)

  // Camera tilt (owner decision for the 3D port, docs/PORT_AUDIT.md §10): ↑ towards top-down, ↓ towards third person.
  const TILT_MIN = 18 * Math.PI / 180, TILT_MAX = 89.5 * Math.PI / 180;
  let tilt = 52 * Math.PI / 180;

  // ---------- 3. Small geometry helpers (vertex-coloured, merged, flat-shaded) ----------
  const col = (hex) => new T3.Color(hex);
  function piece(geo, hex, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z);
    const c = col(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new T3.BufferAttribute(a, 3));
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k);
    return g;
  }
  function merge(parts) {
    let n = 0; for (const p of parts) n += p.attributes.position.count;
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0;
    for (const p of parts) { P.set(p.attributes.position.array, o * 3); N.set(p.attributes.normal.array, o * 3); C.set(p.attributes.color.array, o * 3); o += p.attributes.position.count; }
    const g = new T3.BufferGeometry();
    g.setAttribute('position', new T3.BufferAttribute(P, 3)); g.setAttribute('normal', new T3.BufferAttribute(N, 3)); g.setAttribute('color', new T3.BufferAttribute(C, 3));
    g.computeBoundingSphere(); return g;
  }
  const box = (w, h, d) => new T3.BoxGeometry(w, h, d);
  const cyl = (r0, r1, h, s = 7) => new T3.CylinderGeometry(r0, r1, h, s);
  const MAT = new T3.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const MAT_TINT = new T3.MeshLambertMaterial({ vertexColors: true, flatShading: true });   // used with instanceColor
  // Wind (owner 2026-12-01, view only): a copy of a material whose vertices sway with their height above the piece's
  // foot (local y + base), in world space so a whole wood moves as one gust. The shadows stay still.
  // Never give a material both positionNode and castShadowPositionNode (owner, 22 December 2026: «les ombres de les cases
  // del tutorial segueixen fent onades»): three r180 keeps the shared shadow material's own positionNode in one variable
  // for both, so after a tree it put the tree's wind back instead of nothing, and every house and wall drawn into the
  // shadow map after a tree swayed there with the wind. The one node below gives the still position in a shadow pass.
  function windy(mat, k, base = 0) {
    const m = new T3.MeshLambertNodeMaterial();
    m.setValues({ vertexColors: mat.vertexColors, flatShading: mat.flatShading, depthWrite: mat.depthWrite, transparent: mat.transparent, side: mat.side });
    const { Fn, vec4, max, sin, positionLocal, positionGeometry, modelWorldMatrix, modelWorldMatrixInverse } = TSL;
    m.positionNode = Fn((builder) => {                              // positionLocal: after the instance matrix
      if (builder.material && builder.material.isShadowPassMaterial) return positionLocal;   // the shadows stay still
      const wp = modelWorldMatrix.mul(vec4(positionLocal, 1));
      const wh = max(0, positionGeometry.y.add(base)).mul(k).mul(ANIM.uWind), wph = ANIM.uTime.mul(1.5).add(wp.x.mul(0.13)).add(wp.z.mul(0.09));
      const dx = wh.mul(sin(wph).add(sin(wph.mul(2.7).add(1.3)).mul(0.35)).add(0.3)), dz = wh.mul(0.45).mul(sin(wph.mul(0.8).add(2)).add(0.2));
      return positionLocal.add(modelWorldMatrixInverse.mul(vec4(dx, 0, dz, 0)).xyz);
    })();
    return m;
  }
  const W_CROWN = windy(MAT_TINT, 0.06, 1.2), W_CONE = windy(MAT_TINT, 0.05), W_BUSH = windy(MAT_TINT, 0.05, 1), W_TREE = windy(MAT_TINT, 0.022), WINDY = new Set([W_CROWN, W_CONE, W_BUSH, W_TREE]);   // W_TREE: a whole tree of the kit, foot at 0
  function inst(geo, max, mat = MAT, shadow = true) {
    const m = new T3.InstancedMesh(geo, mat, max);
    m.instanceMatrix.setUsage(T3.DynamicDrawUsage); m.castShadow = shadow; m.receiveShadow = true; m.count = 0; m.frustumCulled = false;
    scene.add(m); return m;
  }

  // ---------- 4. The figures (low poly from primitives: body, two legs, two arms, the musket) ----------
  // Shapes and sizes measured on the reference sheet ~/Personal/9e/generations/9e_chasseur-lowpoly-primitives-final_1796115516.png
  // (front, side and back views; README "The figures"). The joints are unchanged: hips at 0.86 m, shoulders at
  // 1.42 m and ±0.2 m, so the web's postures and the drill keep their places.
  // Local axes: +X forward, +Y up, +Z right. Feet at y = 0. Files are 0.65 m apart in the web: the body stays narrow.
  const ico = (r, d = 1) => new T3.IcosahedronGeometry(r, d);
  function prism(n, rt, rb, h, sx = 1, sz = 1, caps = 'both') {                               // n-sided prism; an octagon shows a flat face forward
    let g = new T3.CylinderGeometry(rt, rb, h, n).toNonIndexed();                               // caps that are always hidden are left out
    if (caps !== 'both') {
      const keep = g.groups.filter(G => G.materialIndex === 0 || (caps === 'top' && G.materialIndex === 1) || (caps === 'bottom' && G.materialIndex === 2 && rt > 0) || (caps === 'bottom' && G.materialIndex === 1 && rt === 0));
      const out = new T3.BufferGeometry();
      for (const k of ['position', 'normal']) {
        const A = g.attributes[k], parts = keep.map(G => A.array.slice(G.start * 3, (G.start + G.count) * 3)), arr = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
        let o = 0; for (const p of parts) { arr.set(p, o); o += p.length; } out.setAttribute(k, new T3.BufferAttribute(arr, 3));
      }
      g = out;
    }
    if (n === 8) g.rotateY(Math.PI / 8);
    g.scale(sx, 1, sz); return g;
  }
  function tbox(dx, h, dz, kx = 1, kz = 1) {                                                   // a box whose top face is scaled by kx (depth), kz (width)
    const g = box(dx, h, dz), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * kx); p.setZ(i, p.getZ(i) * kz); }
    return g;
  }
  const FACE = { x: Math.PI / 2, '-x': -Math.PI / 2, z: 0, '-z': Math.PI };
  function flat(w, h, face, kt = 1) {                                                          // a one-sided patch (two triangles) facing +X, -X, +Z or -Z; kt narrows its top
    const g = new T3.PlaneGeometry(w, h), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setX(i, p.getX(i) * kt);
    g.rotateY(FACE[face]); return g;
  }
  // A lofted tube through rings [y, width (z), depth (x), forward offset]: n sides, a flat face forward; the hexagon
  // has its corners at the sides. Caps: 'top', 'bottom', 'both' or 'none'.
  function loft(n, rings, caps = 'none') {
    const V = [], ring = (r) => { const [y, w, d, dx = 0] = r, k = 1 / Math.cos(Math.PI / n), rx = d / 2 * k, rz = n === 6 ? w / 2 : w / 2 * k, out = [];
      for (let i = 0; i < n; i++) { const t = (i + 0.5) * 2 * Math.PI / n; out.push([dx + Math.cos(t) * rx, y, Math.sin(t) * rz]); } return out; };
    const R = rings.map(ring), tri = (a, b, c) => V.push(...a, ...b, ...c);
    for (let k = 0; k < R.length - 1; k++) {
      const lo = R[k][0][1] < R[k + 1][0][1] ? R[k] : R[k + 1], hi = lo === R[k] ? R[k + 1] : R[k];
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(lo[i], hi[i], hi[j]); tri(lo[i], hi[j], lo[j]); }
    }
    const top = R.reduce((a, r) => r[0][1] > a[0][1] ? r : a), bot = R.reduce((a, r) => r[0][1] < a[0][1] ? r : a), mid = (r) => [r.reduce((a, v) => a + v[0], 0) / n, r[0][1], 0];
    if (caps === 'top' || caps === 'both') { const c = mid(top); for (let i = 0; i < n; i++) tri(c, top[(i + 1) % n], top[i]); }
    if (caps === 'bottom' || caps === 'both') { const c = mid(bot); for (let i = 0; i < n; i++) tri(c, bot[i], bot[(i + 1) % n]); }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(V, 3)); g.computeVertexNormals(); return g;
  }
  // The coat's outline, measured on the sheet: [height, width, depth, forward offset].
  const COAT = [[0.83, 0.42, 0.26], [0.97, 0.41, 0.25], [1.12, 0.43, 0.27, 0.005], [1.3, 0.46, 0.29, 0.01], [1.43, 0.46, 0.27], [1.5, 0.4, 0.22, -0.005], [1.545, 0.22, 0.17]];
  function coatFront(y, side = 1) {                                                             // x of the coat's front (side 1) or back (-1) face at height y
    for (let k = 0; k < COAT.length - 1; k++) { const [y0, , d0, o0 = 0] = COAT[k], [y1, , d1, o1 = 0] = COAT[k + 1];
      if (y <= y1 || k === COAT.length - 2) { const t = Math.max(0, Math.min(1, (y - y0) / (y1 - y0))); return (o0 + (o1 - o0) * t) + side * (d0 + (d1 - d0) * t) / 2; } }
  }
  function coatX(y, z) {                                                                       // x of the coat's front surface at height y, across at z (the octagon's slanted faces)
    let r = [...COAT[COAT.length - 1], 0];
    for (let k = 0; k < COAT.length - 1; k++) { const A = COAT[k], B = COAT[k + 1];
      if (y <= B[0] || k === COAT.length - 2) { const t = Math.max(0, Math.min(1, (y - A[0]) / (B[0] - A[0]))); r = [0, 1, 2, 3].map(i => (A[i] || 0) + ((B[i] || 0) - (A[i] || 0)) * t); break; } }
    const [, w, d, o] = r, zf = w / 2 * Math.tan(Math.PI / 8), az = Math.abs(z);
    return o + (az <= zf ? d / 2 : d / 2 - (az - zf) / (w / 2 - zf) * (d / 2) * (1 - Math.tan(Math.PI / 8)));
  }
  function bodyGeo(U) {
    const P = [], C = U.coat, W = U.belt;
    // Coat: torso (waist 0.95 to shoulders 1.47; 0.42 wide at the waist, 0.45 at the chest, 0.26-0.28 deep), the
    // sloping shoulders, the hips over the legs.
    P.push(piece(loft(8, COAT, 'top'), C));
    // Front details lie on the coat's faces (coatFront); each belt is drawn in two halves to follow the chest.
    const fx = (y) => coatFront(y) + 0.003, bx = (y) => coatFront(y, -1) - 0.003, tilt = (y0, y1, f) => Math.atan2(f(y1) - f(y0), y1 - y0);
    if (U.vest) P.push(piece(flat(0.3, 0.3, 'x', 0.4), U.vest, fx(1.12), 1.12, 0, 0, 0, -tilt(0.97, 1.27, fx)));   // waistcoat in the opening of the coat
    if (U.lapel) P.push(piece(flat(0.16, 0.36, 'x'), U.lapel, fx(1.27) + 0.002, 1.27, 0, 0, 0, -tilt(1.09, 1.45, fx)));     // lapels
    if (!U.noBelts) for (const s of [-1, 1]) for (const h of [-1, 1]) {                       // crossbelts, in front and behind (oneBelt: only the one from that shoulder)
      if (U.oneBelt && s !== U.oneBelt) continue;
      const y = 1.27 + h * 0.15, dz = s * h * 0.15 * Math.tan(0.6);
      P.push(piece(flat(0.06, 0.37, 'x'), W, fx(y) + 0.002, y, dz, s * 0.6, 0, -tilt(y - 0.15, y + 0.15, fx)));
      P.push(piece(flat(0.06, 0.37, '-x'), W, bx(y) - 0.002, y, dz, s * 0.6, 0, tilt(y - 0.15, y + 0.15, bx)));
    }
    if (U.tails && !U.longTails) for (const s of [-1, 1]) {                                     // coat tails with their turnbacks, down to 0.6 m
      P.push(piece(box(0.03, 0.38, 0.13), C, -0.135, 0.78, s * 0.075, 0, 0, -0.1));
      P.push(piece(flat(0.11, 0.3, '-x', 0.25), U.turn, -0.156, 0.76, s * 0.075, 0, 0, -0.1));
    }
    if (U.longTails) for (const s of [-1, 1]) {                                                // the officer's tails, down to 0.5 m: piped turnbacks, a horn at the foot
      const pc = U.pipe;
      P.push(piece(box(0.03, 0.48, 0.13), C, -0.14, 0.73, s * 0.075, 0, 0, -0.1));
      P.push(piece(flat(0.115, 0.42, '-x', 0.3), pc, -0.16, 0.73, s * 0.075, 0, 0, -0.1));
      P.push(piece(flat(0.095, 0.4, '-x', 0.22), C, -0.163, 0.735, s * 0.075, 0, 0, -0.1));
      P.push(piece(flat(0.04, 0.035, '-x'), pc, -0.142, 0.55, s * 0.075, 0, 0, -0.1));
      P.push(piece(flat(0.012, 0.2, '-x'), pc, -0.12, 0.98, s * 0.13, -s * 0.25));             // pocket flaps, piped
      for (const y of [0.92, 1.0]) P.push(piece(flat(0.022, 0.022, '-x'), pc, bx(y) - 0.004, y, s * 0.07));
    }
    if (U.pipe && U.noBelts) {                                                                 // officer's coat front (owner 2026-12-01): two rows of buttons, the piping outside them,
      const fp = (y0, z0, y1, z1) => { const y = (y0 + y1) / 2, h = Math.hypot(y1 - y0, z1 - z0) + 0.012;   // notched under the collar and running down to the hips
        P.push(piece(flat(0.013, h, 'x'), U.pipe, coatX(y, (z0 + z1) / 2) + 0.007, y, (z0 + z1) / 2, -Math.atan2(z1 - z0, y1 - y0), 0, -tilt(y0 - 0.02, y1 + 0.02, fx))); };
      for (const s of [-1, 1]) {
        const L = [[0.9, 0.185], [1.44, 0.15], [1.485, 0.135], [1.45, 0.11], [1.49, 0.085], [1.47, 0.062]];
        for (let i = 0; i < L.length - 1; i++) fp(L[i][0], s * L[i][1], L[i + 1][0], s * L[i + 1][1]);
        for (let i = 0; i < 5; i++) { const y = 1.15 + i * 0.065;
          P.push(piece(flat(0.022, 0.022, 'x'), U.pipe, coatX(y, 0.115) + 0.006, y, s * 0.115, 0, 0, -tilt(y - 0.05, y + 0.05, fx))); }
      }
    }
    if (U.waistbelt) {                                                                         // white belt under the coat, its plate in front
      P.push(piece(flat(0.29, 0.045, 'x'), U.waistbelt, fx(0.995) + 0.005, 0.995, 0, 0, 0, -tilt(0.97, 1.02, fx)));
      P.push(piece(flat(0.06, 0.042, 'x'), U.plate || '#c9ccd2', fx(0.995) + 0.008, 0.995, 0, 0, 0, -tilt(0.97, 1.02, fx)));
    }
    if (U.gorget) P.push(piece(flat(0.1, 0.045, 'x', 1.6), U.gorget, fx(1.48) + 0.012, 1.48, 0, 0, 0, -0.25));   // gorget at the throat
    P.push(piece(prism(8, 0.095, 0.1, 0.08, 1, 1, 'top'), U.collar, 0, 1.54, 0));             // standing collar
    // Head: an octagonal block 0.21 wide, two eyes, a nose, hair at the back.
    P.push(piece(loft(8, [[1.555, 0.15, 0.16], [1.6, 0.19, 0.2, 0.005], [1.66, 0.21, 0.21, 0.005], [1.75, 0.205, 0.2], [1.775, 0.19, 0.19]]), U.skin));
    P.push(piece(box(0.06, 0.1, 0.19), U.hair || '#5a3b22', -0.075, 1.69, 0));
    if (U.hairSides) for (const s of [-1, 1]) P.push(piece(box(0.09, 0.07, 0.02), U.hair, -0.035, 1.67, s * 0.105));
    if (U.curls) for (const s of [-1, 1]) P.push(piece(prism(6, 0.025, 0.025, 0.07, 1, 1, 'both'), U.hair, -0.01, 1.655, s * 0.112, Math.PI / 2, 0, 0));   // powdered side curls
    if (U.tache) P.push(piece(flat(0.075, 0.018, 'x', 1.3), U.tache, 0.109, 1.628, 0));          // moustache
    if (U.btnRow) for (let i = 0; i < 7; i++) { const y = 1.0 + i * 0.07;                         // the closed coat's single row of buttons
      P.push(piece(flat(0.022, 0.022, 'x'), U.btnRow, fx(y) + 0.006, y, 0, 0, 0, -tilt(y - 0.05, y + 0.05, fx))); }
    if (U.straps) for (const s of [-1, 1]) P.push(piece(box(0.07, 0.018, 0.14), U.straps, 0, 1.505, s * 0.175));   // shoulder straps
    if (U.chestCord) {                                                                         // the jäger's green cords, from the left shoulder across the chest, with a tassel
      for (const [y, z, h, a] of [[1.38, -0.1, 0.25, -0.95], [1.32, -0.085, 0.33, -0.7]])
        P.push(piece(flat(0.014, h, 'x'), U.chestCord, coatX(y, z) + 0.008, y, z, a, 0, -tilt(y - 0.1, y + 0.1, fx)));
      P.push(piece(prism(6, 0, 0.026, 0.08, 1, 1, 'none'), U.chestCord, coatX(1.18, 0.03) + 0.02, 1.17, 0.03));
    }
    if (U.lace) for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const y = 1.17 + i * 0.065;   // the British white lace loops across the front
      P.push(piece(flat(0.075, 0.016, 'x'), U.lace, coatX(y, 0.075) + 0.007, y, s * 0.075, 0, 0, -tilt(y - 0.05, y + 0.05, fx))); }
    if (U.backRoll) {                                                                          // the gunner's rolled blanket across the back, right shoulder to left hip
      P.push(piece(prism(6, 0.075, 0.075, 0.62), U.backRoll, bx(1.2) - 0.07, 1.2, 0, 0.95, 0, 0));
      P.push(piece(flat(0.03, 0.2, '-x'), W, bx(1.2) - 0.15, 1.2, 0, 0.95 - Math.PI / 2));
    }
    if (!U.pack && U.pouch) P.push(piece(box(0.1, 0.17, 0.26), U.pouch, -0.15, 0.94, 0.17));   // cartridge pouch at the back, right
    if (U.hipPouch) {                                                                          // the gunner's white pouch on the right hip, its brass badge
      P.push(piece(box(0.2, 0.17, 0.07), U.hipPouch, -0.08, 0.86, 0.235));
      P.push(piece(flat(0.06, 0.06, 'z'), '#c9a23a', -0.08, 0.87, 0.272));
    }
    if (U.haversack) {                                                                         // haversack on the left hip, canteen beside it
      P.push(piece(box(0.07, 0.24, 0.22), U.haversack, -0.04, 0.84, -0.22));
      if (U.canteen) P.push(piece(prism(8, 0.085, 0.085, 0.045, 1, 1, 'both'), U.canteen, -0.13, 0.95, -0.23, Math.PI / 2, 0, 0));
    }
    if (U.horn) P.push(piece(tbox(0.045, 0.17, 0.045, 0.5, 0.5), U.horn, 0.15, 0.9, -0.13, -Math.PI / 2 + 0.25, 0, 0));   // powder horn across the left front hip, tip inward
    for (const s of [-1, 1]) P.push(piece(flat(0.03, 0.024, 'x'), '#2a1d16', 0.106, 1.69, s * 0.046));
    P.push(piece(tbox(0.035, 0.055, 0.035, 0.4, 1), U.skin, 0.11, 1.655, 0));
    if (U.hat === 'shako') {
      P.push(piece(prism(8, 0.157, 0.124, 0.28, 1, 1, 'top'), U.hatc, 0, 1.87, 0));              // bell-topped shako, 0.23 at the band, 0.29 at the top
      if (U.hatband) P.push(piece(prism(8, 0.16, 0.16, 0.03, 1, 1, 'none'), U.hatband, 0, 1.995, 0));
      P.push(piece(box(0.12, 0.016, 0.24), U.hatc, 0.15, 1.745, 0, 0, 0, -0.15));                // peak
      P.push(piece(flat(0.07, 0.07, 'x'), '#c9a23a', 0.131, 1.84, 0, Math.PI / 4, 0, -0.11));   // brass lozenge
      P.push(piece(flat(0.055, 0.055, 'x'), '#1f3a78', 0.143, 1.965, 0, Math.PI / 4, 0, -0.11)); // cockade
      P.push(piece(flat(0.026, 0.026, 'x'), '#c2262d', 0.145, 1.965, 0, Math.PI / 4, 0, -0.11));
      const cord = U.cord || '#f2efe6';
      if (U.cord !== null) for (const s of [-1, 1]) {                                                               // cords looped across the front, tassels at the sides
        P.push(piece(flat(0.17, 0.016, 'x'), cord, 0.135, 1.79, s * 0.075, -s * 0.35, 0, -0.11));
        P.push(piece(prism(6, 0, 0.027, 0.07, 1, 1, 'none'), cord, 0.02, 1.76, s * 0.15));
      }
      if (U.pompom) P.push(piece(ico(0.045, 0), U.pompom, 0.1, 2.045, 0));                     // the line company's pompom
      else {
        P.push(piece(prism(6, 0.05, 0.02, 0.22, 1, 1, 'none'), U.plume, 0.08, 2.12, 0));        // plume, green with a red tip
        P.push(piece(prism(6, 0, 0.05, 0.065, 1, 1, 'none'), U.plume2, 0.08, 2.262, 0));
      }
    } else if (U.hat === 'stove') {                                                             // British stovepipe shako: brass plate, tuft at the front
      P.push(piece(prism(8, 0.13, 0.126, 0.21, 1, 1, 'top'), U.hatc, 0, 1.86, 0));
      P.push(piece(box(0.11, 0.014, 0.22), U.hatc, 0.15, 1.745, 0, 0, 0, -0.15));                // peak
      P.push(piece(flat(0.085, 0.11, 'x', 0.8), U.plate || '#c9a23a', 0.132, 1.83, 0));          // plate
      if (U.sidePlume) P.push(piece(prism(6, 0.035, 0.02, 0.26, 1, 1, 'top'), U.sidePlume, 0.02, 2.08, -0.13));   // tall plume on the left
      else P.push(piece(prism(6, 0.035, 0.03, 0.14, 1, 1, 'top'), U.plume, 0.11, 2.03, 0));     // tuft
      if (U.cord) for (const s of [-1, 1]) P.push(piece(flat(0.16, 0.016, 'x'), U.cord, 0.137, 1.8, s * 0.07, -s * 0.4));   // cords across the front
    } else if (U.hat === 'raupen') {                                                            // Austrian leather helmet: brass front plate, crest over the top from front to back
      P.push(piece(loft(8, [[1.715, 0.225, 0.235], [1.775, 0.237, 0.247], [1.835, 0.218, 0.228], [1.872, 0.15, 0.16]], 'top'), U.hatc));
      P.push(piece(box(0.1, 0.014, 0.2), U.hatc, 0.145, 1.725, 0, 0, 0, -0.2));                   // peak
      P.push(piece(flat(0.12, 0.11, 'x', 1.3), U.plate || '#c9a23a', 0.13, 1.79, 0, 0, 0, -0.18));     // front plate
      for (const [x, y, a, l] of [[0.095, 1.895, -0.85, 0.1], [0.022, 1.935, -0.25, 0.11], [-0.068, 1.93, 0.3, 0.11], [-0.13, 1.885, 0.95, 0.08]]) {
        P.push(piece(box(l, 0.085, 0.07), U.plume, x, y, 0, 0, 0, a));
      }
      if (U.plume2) P.push(piece(box(0.05, 0.08, 0.074), U.plume2, 0.12, 1.875, 0, 0, 0, -1.1));   // black tip of the crest at the front
      if (U.sidePlume) P.push(piece(prism(6, 0.045, 0.022, 0.26, 1, 1, 'none'), U.sidePlume, -0.01, 1.99, -0.12, -0.12, 0, 0));   // the jäger's plume on the left
    } else if (U.hat === 'helmet') {                                                            // Austrian leather helmet with a crest
      P.push(piece(prism(8, 0.15, 0.132, 0.2, 1, 1, 'top'), U.hatc, 0, 1.83, 0));
      P.push(piece(box(0.32, 0.09, 0.07), U.plume, -0.01, 1.975, 0));
      P.push(piece(flat(0.11, 0.09, 'x'), U.plume2, 0.14, 1.82, 0));                            // front plate
    } else if (U.hat === 'bicorne') {                                                           // officer
      P.push(piece(tbox(0.19, 0.17, 0.48, 0.3, 0.75), U.hatc, 0, 1.84, 0));                      // worn across, its top narrower
      P.push(piece(flat(0.06, 0.06, 'x'), U.cockade || '#c2262d', 0.075, 1.86, -0.13, Math.PI / 4, 0, -0.43));    // cockade
    }
    if (U.offEpaul) {                                                                          // left: small silver epaulette, short fringe; right: strap with a red edge, no fringe
      P.push(piece(prism(6, 0.07, 0.085, 0.05, 1, 0.9, 'none'), U.offEpaul, 0, 1.495, -0.235));
      P.push(piece(box(0.13, 0.022, 0.15), U.offEpaul, 0, 1.53, -0.235));
      P.push(piece(box(0.1, 0.02, 0.17), U.collar, 0, 1.52, 0.2));
      P.push(piece(box(0.08, 0.026, 0.16), U.offEpaul, 0, 1.522, 0.2));
    }
    if (U.epaul) for (const s of [-1, 1]) {                                                    // epaulettes over the top of the arms: fringe and crescent
      P.push(piece(prism(6, 0.075, 0.1, 0.07, 1, 0.9, 'none'), U.epaul, 0, 1.48, s * 0.235));
      P.push(piece(box(0.15, 0.022, 0.15), U.cresc || U.epaul, 0, 1.525, s * 0.235));
    }
    if (U.pack) {
      P.push(piece(box(0.15, 0.36, 0.4), U.pack, -0.212, 1.26, 0));                             // knapsack, 1.08 to 1.44 m
      if (U.patch) {                                                                           // calfskin
        for (const [y, z, h, w] of [[1.36, 0.06, 0.1, 0.15], [1.17, -0.09, 0.13, 0.1], [1.24, 0.13, 0.07, 0.08], [1.13, 0.08, 0.05, 0.07], [1.38, -0.13, 0.05, 0.06]])
          P.push(piece(flat(w, h, '-x'), U.patch, -0.289, y, z));
        for (const s of [-1, 1]) P.push(piece(flat(0.09, 0.09, s > 0 ? 'z' : '-z'), U.patch, -0.22, 1.22 + s * 0.05, s * 0.201));
      }
      if (U.roll) P.push(piece(prism(6, 0.09, 0.09, 0.44), U.roll, -0.2, 1.5, 0, Math.PI / 2, 0, 0));   // rolled greatcoat
      for (const s of [-1, 1]) P.push(piece(flat(0.03, 0.36, '-x'), U.packStrap || W, -0.29, 1.26, s * 0.11));   // straps down the pack
      P.push(piece(box(0.1, 0.17, 0.28), U.pouch || '#1d1a17', -0.15, 0.94, 0.17));            // cartridge box on the right
    }
    if (U.briquet) {                                                                           // short sabre on the left hip, tip back
      const a = -0.3, hx = -0.08 - 0.27 * Math.sin(a), hy = 0.66 + 0.27 * Math.cos(a);
      P.push(piece(box(0.022, 0.46, 0.04), '#16161a', -0.08, 0.66, -0.25, 0, 0, a));
      P.push(piece(box(0.035, 0.1, 0.035), '#c9a23a', hx, hy, -0.25, 0, 0, a));
      if (U.knot !== null) {
        P.push(piece(prism(6, 0, 0.03, 0.08, 1, 1, 'none'), U.knot || '#2f8a3a', hx + 0.02, hy - 0.09, -0.268));
        P.push(piece(box(0.03, 0.03, 0.03), '#c2262d', hx + 0.02, hy - 0.045, -0.268));
      }
    }
    if (U.scabbard) {                                                                          // the officer's empty scabbard on the left hip, tip back (he holds the sabre)
      const a = -0.22;
      P.push(piece(box(0.024, 0.78, 0.042), U.scabbard, -0.06, 0.52, -0.25, 0, 0, a));
      P.push(piece(box(0.03, 0.07, 0.048), '#c9a23a', -0.06 - 0.36 * Math.sin(a), 0.52 + 0.36 * Math.cos(a), -0.25, 0, 0, a));
      P.push(piece(box(0.03, 0.08, 0.048), '#c9a23a', -0.06 + 0.36 * Math.sin(a), 0.52 - 0.36 * Math.cos(a), -0.25, 0, 0, a));
    }
    if (U.sash) P.push(piece(loft(8, [[0.905, 0.425, 0.265], [0.975, 0.425, 0.265]]), U.sash));
    // the country people (people.js): a long skirt over the legs, an apron in front of it, the smith's leather apron,
    // the priest's white bands, the woman's linen cap and the round hat
    if (U.skirt) P.push(piece(loft(8, [[0.12, 0.6, 0.52], [0.55, 0.52, 0.42], [0.99, 0.44, 0.29]]), U.skirt));
    if (U.apron) P.push(piece(flat(0.34, 0.66, 'x', 0.75), U.apron, 0.238, 0.6, 0, 0, 0, 0.16));
    if (U.bib) P.push(piece(flat(0.3, 0.92, 'x', 0.85), U.bib, fx(0.95) + 0.03, 0.88, 0, 0, 0, 0.05));
    if (U.bands) P.push(piece(flat(0.05, 0.08, 'x'), U.bands, 0.1, 1.5, 0, 0, 0, -0.2));
    if (U.hat === 'cap') P.push(piece(loft(8, [[1.6, 0.225, 0.235, -0.015], [1.7, 0.245, 0.25, -0.015], [1.8, 0.23, 0.235, -0.02], [1.86, 0.15, 0.16, -0.025]], 'top'), U.hatc));
    if (U.hat === 'round') { P.push(piece(prism(10, 0.24, 0.24, 0.02, 1, 1, 'both'), U.hatc, 0, 1.765, 0)); P.push(piece(prism(8, 0.1, 0.11, 0.13, 1, 1, 'top'), U.hatc, 0, 1.84, 0)); }
    return merge(P);
  }
  function legGeo(U) {                                                                          // the thigh, from the hip (origin) to the knee at -0.44
    const P = [piece(loft(6, [[0, 0.22, 0.21], [-0.2, 0.2, 0.19, 0.005], [-0.36, 0.165, 0.16], [-0.47, 0.15, 0.15]]), U.trou)];
    if (U.knotCol) {                                                                           // Hungarian knot on the front of the thigh, yellow and black
      P.push(piece(flat(0.08, 0.1, 'x', 1.5), U.knotCol[1], 0.107, -0.12, 0, 0, 0, -0.08));
      P.push(piece(flat(0.055, 0.075, 'x', 1.6), U.knotCol[0], 0.11, -0.115, 0, 0, 0, -0.08));
    }
    return merge(P);
  }
  const KNEE = 0.44;
  function shinGeo(U) {                                                                         // the shin and foot, from the knee (origin); the sole at -0.42
    const P = [
      piece(loft(6, [[0.01, 0.17, 0.17], [-0.12, 0.175, 0.17, -0.005], [-0.3, 0.15, 0.14], [-0.385, 0.14, 0.13]]), U.gait),
      piece(tbox(0.32, 0.08, 0.13, 0.8, 0.9), U.shoe || '#1c1c1f', 0.06, -0.38, 0)
    ];
    if (U.tassel) { if (U.pom !== null) P.push(piece(box(0.04, 0.04, 0.04), U.pom || '#c2262d', 0.088, -0.0, 0)); P.push(piece(prism(6, 0, 0.027, 0.07, 1, 1, 'none'), U.tassel, 0.09, -0.06, 0)); }
    if (U.bootTop) P.push(piece(prism(6, 0.092, 0.092, 0.022, 1, 1, 'none'), U.bootTop, 0, 0.0, 0));
    return merge(P);
  }
  const ARM_L = 0.64;                                                                           // shoulder to the middle of the hand
  function armGeo(U) {                                                                          // hangs from the shoulder (origin) along -Y: 0.15 wide at the top, 0.11 at the wrist
    return merge([
      piece(loft(6, [[0.02, 0.14, 0.14], [-0.14, 0.145, 0.13], [-0.3, 0.115, 0.11], [-0.38, 0.12, 0.11], [-0.49, 0.105, 0.1]]), U.coat),
      piece(prism(6, 0.064, 0.064, 0.09, 1, 1, 'none'), U.cuff || U.collar, 0, -0.525, 0),
      piece(prism(6, 0.065, 0.065, 0.012, 1, 1, 'none'), U.pipe || '#e9e6dc', 0, -0.486, 0),
      piece(box(0.085, 0.1, 0.05), U.hand || U.skin, 0, -ARM_L + 0.01, 0)
    ]);
  }
  // The Charleville of 1777 (musket3d.js, 18 December 2026; it was four boxes and a cylinder): along +Y, butt at the
  // origin, the barrel's top towards -X (up when the musket is aimed along +X at Joue), the lock and bayonet on +Z
  // (the right). The figures use the middle detail; the modelled men take all three, by distance (SKIN.guns).
  const MUSKET3 = window.V3D_MUSKET;
  const musketGeo = MUSKET3 ? MUSKET3.charleville(T3, { lod: 1, top: [-1, 0, 0] }) : merge([
    piece(box(0.065, 0.34, 0.045), '#6b4424', 0, 0.17, 0),
    piece(box(0.04, 0.74, 0.04), '#7a4e2a', 0, 0.71, 0),
    piece(cyl(0.015, 0.015, 0.56, 5), '#9aa2ab', 0, 1.24, 0),
    piece(box(0.011, 0.33, 0.011), '#dfe4ea', 0, 1.67, 0.016)
  ]);
  const sabreGeo = merge([piece(box(0.02, 0.8, 0.035), '#d9dde3', 0, 0.48, 0), piece(box(0.05, 0.03, 0.12), '#c9a23a', 0, 0.06, 0), piece(cyl(0.018, 0.018, 0.12, 5), '#3a2a20', 0, 0, 0)]);
  const CH = { lapel: null, vest: '#f1efe8', tails: true, turn: '#f1efe8', belt: '#f4f1e6', collar: '#c2262d', cuff: '#c2262d', cresc: '#c2262d', skin: '#efc19c',
    hat: 'shako', hatc: '#17171b', plume: '#2f8a3a', plume2: '#d0262d', epaul: '#2f8a3a', pack: '#7a4a2a', patch: '#ece8de', roll: '#8d8f96', gait: '#1c1c1f',
    tassel: '#2f8a3a', briquet: true };                                                          // the chasseur of the reference sheet
  const UNIFORM = {
    fr: { ...CH, coat: '#1f2f6b', trou: '#1f2f6b' },
    al: { ...CH, coat: '#3557a6', trou: '#3557a6' },
    // Austrian fusilier, after the Godot port's ~/Personal/9e/generations/9e_austrian-turnaround-pack_1795531365.png: crested
    // leather helmet with a brass plate, white coat closed by one row of buttons, light blue facings, moustache.
    au: { coat: '#efeee6', vest: null, tails: true, turn: '#8fb6d8', belt: '#e4e0d2', collar: '#8fb6d8', cuff: '#8fb6d8', pipe: '#efeee6', skin: '#efc19c',
      hat: 'raupen', hatc: '#1b1a18', plume: '#e3bf3a', plume2: '#1b1a18', plate: '#c9a23a', epaul: null, straps: '#8fb6d8', btnRow: '#d4d6da',
      hair: '#d4d1c8', hairSides: true, curls: true, tache: '#3a2a1e', pack: '#7a4a2a', patch: '#ece8de', roll: '#8d8f96', trou: '#e9e7de', gait: '#1c1c1f',
      briquet: true, knot: null },
    // Austrian jäger, after ~/Personal/9e/generations/9e_jager-turnaround-pack_1795622505.png: pike grey with green facings, brass
    // buttons, brown helmet with a green crest and plume, green cords, one brown belt, calfskin pack, brown boots.
    // French line fusilier, after the Godot port's fusilier_real (docs/PORT_AUDIT.md §18): shako with a brass lozenge and
    // a green pompom, blue coat with white lapels, red collar and cuffs, white waistcoat and breeches, black gaiters.
    ln: { ...CH, coat: '#1f2f6b', lapel: '#efeee6', turn: '#c2262d', trou: '#e9e6da', cord: null, pompom: '#2f8a3a', epaul: null, straps: '#1f2f6b',
      tassel: null, knot: '#efeee6' },
    // Austrian artillery gunner (owner's plate, 2026-12-01): the Austrian body and helmet, wolf brown coat with red
    // facings, red crest, white breeches, boots, a rolled blanket across the back and no knapsack; no musket.
    ga: { coat: '#8a6a55', vest: null, tails: true, turn: '#c2262d', belt: '#ece9de', collar: '#c2262d', cuff: '#c2262d', pipe: '#8a6a55', skin: '#efc19c',
      hat: 'raupen', hatc: '#1b1a18', plume: '#c8302a', plume2: null, plate: '#c9a23a', epaul: null, straps: '#8a6a55', btnRow: '#c9a23a',
      hair: '#d4d1c8', hairSides: true, curls: true, pack: null, backRoll: '#8b7d6a', pouch: '#1d1a17', trou: '#ece9de', gait: '#141416', shoe: '#141416',
      briquet: true, knot: null },
    // Hungarian infantry (owner's plate, 2026-12-01; the web's Prinz Karl regiments): the Austrian body and helmet, white
    // coat with red facings, light blue Hungarian trousers with yellow and black knots, short boots, moustache.
    hu: { coat: '#efeee6', vest: null, tails: true, turn: '#c2262d', belt: '#e4e0d2', collar: '#c2262d', cuff: '#c2262d', pipe: '#efeee6', skin: '#efc19c',
      hat: 'raupen', hatc: '#1b1a18', plume: '#e3bf3a', plume2: '#1b1a18', plate: '#c9a23a', epaul: null, straps: '#efeee6', btnRow: '#d4d6da',
      hair: '#d4d1c8', hairSides: true, curls: true, tache: '#3a2a1e', pack: '#8a5a38', patch: null, roll: '#55575c', trou: '#7fb0d8', gait: '#7fb0d8',
      shoe: '#141416', knotCol: ['#d8b43a', '#1b1a18'], briquet: true, knot: null },
    // British foot (owner's plate, 2026-12-01): red coat with white lace, stovepipe shako with a green tuft, grey
    // trousers, black knapsack with the greatcoat, haversack and canteen; the 33rd faced red, the 14th buff.
    b33: { coat: '#c0302a', vest: null, tails: true, turn: '#efeee6', belt: '#efeee6', collar: '#c0302a', cuff: '#c0302a', pipe: '#efeee6', skin: '#efc19c',
      hat: 'stove', hatc: '#17171b', plume: '#2f6b3a', plate: '#c9a23a', epaul: '#efeee6', cresc: '#efeee6', lace: '#f4f1e6', hair: '#6b4a2b',
      pack: '#1c1c1f', patch: null, roll: '#7d8a9c', packStrap: '#efeee6', pouch: '#1d1a17', haversack: '#e9e4d4', canteen: '#3a5a8a',
      trou: '#8d8f8c', gait: '#8d8f8c', shoe: '#141416' },
    // Austrian light horse (chevau-léger, owner's plates 2026-12-01): green coat with red collar and cuffs, the crested
    // helmet, one white belt, white breeches, black riding boots, moustache.
    cv: { coat: '#2f6b44', vest: null, tails: false, turn: '#2f6b44', belt: '#efeee6', oneBelt: -1, collar: '#c2262d', cuff: '#c2262d', pipe: '#2f6b44', skin: '#efc19c',
      hat: 'raupen', hatc: '#1b1a18', plume: '#e3bf3a', plume2: '#1b1a18', plate: '#c9a23a', epaul: null, straps: '#2f6b44', btnRow: '#c9a23a',
      hair: '#d4d1c8', hairSides: true, curls: true, tache: '#3a2a1e', pack: null, trou: '#ece9de', gait: '#141416', shoe: '#141416', waistbelt: '#efeee6' },
    // British artillery gunner (owner's plate, 2026-12-01): dark blue coat with red collar and cuffs and yellow lace,
    // one white belt with a white pouch, white breeches, black gaiters, shako with gold cords and a white plume.
    ba: { coat: '#1d2a55', vest: null, tails: true, turn: '#c0302a', belt: '#efeee6', oneBelt: -1, collar: '#c0302a', cuff: '#c0302a', pipe: '#d9b24a', skin: '#efc19c',
      hat: 'stove', hatc: '#17171b', sidePlume: '#f2efe6', cord: '#d9b24a', plate: '#c9a23a', epaul: null, straps: '#c0302a', lace: '#d9b24a', hair: '#6b4a2b',
      pack: null, hipPouch: '#efeee6', trou: '#ece9de', gait: '#141416', shoe: '#141416' },
    jg: { coat: '#8f979f', vest: null, tails: true, turn: '#2f6b3a', belt: '#4a3122', oneBelt: -1, collar: '#2f6b3a', cuff: '#2f6b3a', pipe: '#8f979f', skin: '#efc19c',
      hat: 'raupen', hatc: '#3a2a22', plume: '#2c5a2e', plume2: null, plate: '#c9a23a', sidePlume: '#2c5a2e', epaul: null, straps: '#2f6b3a', btnRow: '#c9a23a',
      chestCord: '#2f6b3a', horn: '#cdb68c', hair: '#d4d1c8', hairSides: true, curls: true, tache: '#3a2a1e',
      pack: '#7a4a2a', patch: '#ece8de', roll: null, packStrap: '#4a3122', pouch: '#4a3122', trou: '#8f979f', gait: '#4a3326', shoe: '#3a2a20',
      briquet: true, knot: null },
    sg: { ...CH, coat: '#1f2f6b', trou: '#1f2f6b', hatband: '#c9ccd2', epaul: '#c9ccd2', cresc: '#c9ccd2', cord: '#d7dbe2' },
    // Captain Le Jay (and the last lesson's captain), after ~/Personal/9e/generations/9e_lejay-lowpoly-primitives_1796132843.jpg, made from
    // the Godot port's Le Jay (9e_lejay-turnaround2): very dark navy, silver lace, gorget, white gloves, riding boots.
    of: { coat: '#20284a', trou: '#20284a', vest: '#f1efe8', noBelts: true, waistbelt: '#f4f1e6', plate: '#c9ccd2', tails: true, longTails: true, pipe: '#c9ccd2',
      collar: '#c2262d', cuff: '#c2262d', skin: '#e9b896', hair: '#d8d5cc', hairSides: true, hand: '#f4f3ee', gorget: '#d2a73c',
      hat: 'shako', hatc: '#17171b', hatband: '#c9ccd2', cord: '#d7dbe2', plume: '#2f8a3a', plume2: '#d0262d', offEpaul: '#c9ccd2',
      gait: '#141416', shoe: '#141416', bootTop: '#c9ccd2', tassel: '#c9ccd2', pom: null, scabbard: '#141416' }
  };
  UNIFORM.b14 = { ...UNIFORM.b33, collar: '#d8c49a', cuff: '#d8c49a' };
  // Civilians (the walking interludes, December 2026): a countryman in a brown coat and a cocked hat with the
  // tricolour cockade, and a carter in a blue smock, bare headed. No belts, no pack, no musket.
  const CIV = { vest: null, tails: false, noBelts: true, epaul: null, straps: null, pack: null, briquet: false, knot: null, plume: null, tassel: null, shoe: '#2a1d16', skin: '#e8b48e' };
  UNIFORM.cvl = { ...CIV, coat: '#6b4a2b', turn: '#6b4a2b', collar: '#6b4a2b', cuff: '#5a3d22', pipe: '#6b4a2b', vest: '#c9b58a', tails: true, belt: '#6b4a2b',
    hat: 'bicorne', hatc: '#2a2420', hair: '#4a3222', trou: '#8a7a5e', gait: '#6a5a46' };
  UNIFORM.cvb = { ...CIV, coat: '#4b6a8f', turn: '#4b6a8f', collar: '#4b6a8f', cuff: '#4b6a8f', pipe: '#4b6a8f', belt: '#4b6a8f',
    hat: null, hair: '#3a2a1a', trou: '#a89a7a', gait: '#b9ab8a' };
  // The open world's country people (people.js, December 2026): two women (a bodice, a long skirt and an apron, a white
  // linen cap and a kerchief at the throat), the priest in his black cassock and round hat with its white bands, and the
  // smith in his shirt sleeves with a long leather apron. Children are the same figures drawn smaller (level.civils sc).
  UNIFORM.cvw = { ...CIV, coat: '#7a3b2e', turn: '#7a3b2e', collar: '#efe8d6', cuff: '#7a3b2e', pipe: '#7a3b2e', belt: '#7a3b2e', skirt: '#5b3326', apron: '#e6dfcc',
    hat: 'cap', hatc: '#f1ece0', hair: '#5a3b22', trou: '#5b3326', gait: '#8a8478', shoe: '#2a1d16' };
  UNIFORM.cvx = { ...CIV, coat: '#5e5a4a', turn: '#5e5a4a', collar: '#e9dcc0', cuff: '#5e5a4a', pipe: '#5e5a4a', belt: '#5e5a4a', skirt: '#3f5873', apron: '#d8cdb2',
    hat: 'cap', hatc: '#ece6d8', hair: '#3a2a1a', trou: '#3f5873', gait: '#6a6458', shoe: '#2a1d16' };
  UNIFORM.cvp = { ...CIV, coat: '#1c1b1e', turn: '#1c1b1e', collar: '#1c1b1e', cuff: '#1c1b1e', pipe: '#1c1b1e', belt: '#1c1b1e', skirt: '#1c1b1e', bands: '#f2efe6',
    hat: 'round', hatc: '#151417', hair: '#8a8478', trou: '#1c1b1e', gait: '#1c1b1e', shoe: '#141416', btnRow: '#2c2a30' };
  UNIFORM.cvs = { ...CIV, coat: '#e4dccb', turn: '#e4dccb', collar: '#e4dccb', cuff: '#e4dccb', pipe: '#e4dccb', belt: '#e4dccb', bib: '#4e3423',
    hat: null, hair: '#2a2018', trou: '#4a4038', gait: '#6a5a46', skin: '#d9a07a' };
  // Campaign 1, levels 6 and 8 (December 2026): the volunteer of 1792-1794 (the short blue «carmagnole» coat with red
  // collar and cuffs, white waistcoat and breeches, a bicorne with the tricolour cockade), mixed into the 9e after the
  // amalgame; and the Dutch (States) infantry of the Prince of Orange: dark blue coat, white facings and breeches, bicorne.
  UNIFORM.vb = { ...CH, coat: '#22357a', tails: false, turn: '#c2262d', collar: '#c2262d', cuff: '#c2262d', vest: '#f1efe8', trou: '#ece9de', gait: '#1c1c1f',
    hat: 'bicorne', hatc: '#17171b', plume: null, plume2: null, epaul: null, tassel: null, cord: null, pompom: null, straps: '#22357a', knot: null };
  UNIFORM.nl = { ...CH, coat: '#1d2a5c', lapel: '#efeee6', turn: '#efeee6', collar: '#efeee6', cuff: '#efeee6', vest: '#efeee6', trou: '#ece9de', gait: '#1c1c1f',
    hat: 'bicorne', hatc: '#17171b', plume: null, plume2: null, epaul: null, tassel: null, cord: null, pompom: null, straps: '#1d2a5c', knot: null, cresc: null, cockade: '#e07a1f' };
  const MAXMEN = 300;
  const MEN = {};
  for (const k of Object.keys(UNIFORM)) MEN[k] = { body: inst(bodyGeo(UNIFORM[k]), MAXMEN), leg: inst(legGeo(UNIFORM[k]), MAXMEN * 2), shin: inst(shinGeo(UNIFORM[k]), MAXMEN * 2), arm: inst(armGeo(UNIFORM[k]), MAXMEN * 2) };
  const MUSKETS = inst(musketGeo, MAXMEN * 4), SABRES = inst(sabreGeo, 120);
  // The British colour-serjeant's spontoon (owner 2026-12-02, after Hamilton Smith's 9th Foot, 1813): an ash shaft of
  // about 2.6 m, a leaf blade and a crossbar under it; the Austrian sergeant beside the colour carries the same.
  const pikeGeo = merge([piece(cyl(0.017, 0.02, 2.4, 6), '#6e4a2a', 0, 1.2, 0), piece(box(0.16, 0.025, 0.025), '#9aa2ab', 0, 2.42, 0),
    piece(new T3.OctahedronGeometry(0.06, 0).scale(0.55, 3, 0.25), '#c9ced6', 0, 2.6, 0), piece(cyl(0.02, 0.02, 0.06, 6), '#c9a23a', 0, 2.38, 0)]);
  const PIKES = inst(pikeGeo, 60);

  // The field guns (beasts3d.js, V3D_BEASTS.gun): a bronze barrel on a carriage in its nation's paint, ochre with black
  // ironwork for the Austrian 6-pounder, lead grey for the British. +X is the muzzle's way, the axle over the origin.
  const GUNS3 = { ga: inst(window.V3D_BEASTS.gun({ T3, merge }), 16, MAT_TINT), ba: inst(window.V3D_BEASTS.gun({ T3, merge }, { wood: '#7f8890', dark: '#666e75' }), 16, MAT_TINT) };
  const GUN_CREW_SPOTS = [[-2.3, -0.9], [-2.4, 0.9], [-0.2, -1.4]];                             // the web's three crew for a gun with no crew unit
  const GUN_REFS = new WeakMap();
  const BLOBS = inst(merge([piece(new T3.CircleGeometry(0.32, 10).rotateX(-Math.PI / 2), '#000000')]), MAXMEN * 3, new T3.MeshBasicMaterial({ color: '#2c3a18', transparent: true, opacity: 0.28, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), false);
  BLOBS.renderOrder = 2;                                                                        // soft contact shade under each man

  // Musket positions (web co.arm values): where the butt is, how the musket turns, which point of the musket each
  // hand holds (metres along it from the butt; null: the arm hangs).
  const POSE = {
    portez:  { p: [0.08, 0.98, -0.25], r: [0.12, 0, 0.2], L: 0.03, R: null },
    repose:  { p: [0.16, 0.02, 0.3], r: [0, 0, 0.04], L: null, R: 1.08 },
    charge:  { p: [0.3, 0.32, -0.04], r: [0.06, 0, -0.1], L: 0.82, R: 'load' },
    apprete: { p: [0.12, 0.98, 0.14], r: [0, 0, -0.7], L: 0.72, R: 0.27 },
    joue:    { p: [0.02, 1.43, 0.15], r: [0, 0, -Math.PI / 2], L: 0.74, R: 0.27 },
    croise:  { p: [-0.02, 1.0, 0.18], r: [0, 0, -1.3], L: 0.66, R: 0.2 },
    sergeant: { p: [0.14, 0.62, 0.27], r: [0, 0, 0], L: null, R: 0.62 },        // upright against the front of the right shoulder, held by the guard
    // L'arme à volonté (EdP 62, the march on the road): the musket sloped on the right shoulder, the butt in the right
    // hand before the hip, the barrel back over the shoulder
    volonte: { p: [0.22, 0.95, 0.24], r: [0, 0, 0.55], L: null, R: 0.08 },
    // L'arme au bras (École du soldat, maniement des armes; the walking interludes): the musket upright on the left side,
    // resting on the left forearm, which crosses the body under the cock
    bras: { p: [0.16, 0.72, -0.2], r: [0.06, 0, 0.06], L: 0.42, R: null },
    // L'arme sur l'épaule droite: the musket on the right shoulder, the barrel up and back, the right hand at the butt
    epaule: { p: [0.2, 0.98, 0.22], r: [0.04, 0, 0.36], L: null, R: 0.06 }
  };
  for (const k of Object.keys(POSE)) { const P = POSE[k]; P.q = new T3.Quaternion().setFromEuler(new T3.Euler(P.r[0], P.r[1], P.r[2])); P.v = new T3.Vector3(...P.p); P.name = k; }

  // Per-man animation memory (walk phase, pose blend, fall), kept outside the simulation.
  const MEM = new WeakMap();
  const _base = new T3.Matrix4(), _m4 = new T3.Matrix4(), _m5 = new T3.Matrix4(), _q = new T3.Quaternion(), _q2 = new T3.Quaternion(), _v = new T3.Vector3(), _v2 = new T3.Vector3(), _s = new T3.Vector3(1, 1, 1), _e = new T3.Euler();
  const UPY = new T3.Vector3(0, 1, 0), DOWN = new T3.Vector3(0, -1, 0);
  let FRAME_DT = 1 / 60, SIM_T = 0;
  // The step: every man of a unit treads in the same cadence (one shared phase per unit, advanced by the unit's mean
  // speed over the web's step, TUNE.moviment.pas), left foot first; a man standing still lets his legs come to rest.
  const STEP_M = typeof STEP === 'number' ? STEP : 0.65, CADENCE = new WeakMap(), LIVE = new Set();
  const COLMEN = new WeakMap();                                          // level 8's column: its drawn men (level.column), kept for their step
  function cadence(u) { let g = CADENCE.get(u); if (!g) { g = { ph: 0, acc: 0, n: 0, idle: 0 }; CADENCE.set(u, g); } LIVE.add(g); return g; }
  function stepCadences() {
    // in the oblique of 1791 (OWNER.oblic) a step gains less ground than STEP_M: the legs keep the cadence
    const og = co.mode === 'oblic' && co.state === 'marxa' && !OWNER.webOblic ? CADENCE.get(co) : null;
    for (const g of LIVE) {
      if (g.n) { g.ph += FRAME_DT * (g.acc / g.n) / (g === og ? STEP_M * OWNER.oblic.k : STEP_M) * Math.PI; g.idle = 0; }
      else if ((g.idle += FRAME_DT) > 0.5) g.ph = 0;
      g.acc = g.n = 0;
    }
  }
  function anim(m, x, y, g) {
    let a = MEM.get(m);
    if (!a) { a = { x, y, ph: 0, amp: 0, pose: null, pv: new T3.Vector3(), pq: new T3.Quaternion(), seed: Math.random() }; MEM.set(m, a); }
    const d = Math.hypot(x - a.x, y - a.y); a.x = x; a.y = y;
    const sp = d < 1.5 ? d / Math.max(1e-3, FRAME_DT) : 0;
    if (g) { if (sp > 0.2) { g.acc += sp; g.n++; } a.ph = g.ph; }
    else a.ph += d < 1.5 ? d / STEP_M * Math.PI : 0;
    a.amp += ((sp > 0.2 ? Math.min(1, sp / 0.7) : 0) - a.amp) * Math.min(1, FRAME_DT * 8);
    return a;
  }
  // The loading, simplified (owner 2026-11-30): the right hand goes to the cartridge box, to the mouth, primes the pan,
  // rams three times at the muzzle and comes back to the musket; ld is the web's own loading progress (0..1).
  const POUCH = new T3.Vector3(0.0, 0.95, 0.22), MOUTH = new T3.Vector3(0.16, 1.58, 0.04);
  function loadHand(ld, out, musketAt) {
    const k = ld;
    if (k < 0.12) return out.copy(POUCH);
    if (k < 0.24) return out.copy(MOUTH);
    if (k < 0.36) return musketAt(0.55, out);
    if (k < 0.86) { const r = (k - 0.36) / 0.5, b = Math.abs(Math.sin(r * Math.PI * 3)); return musketAt(1.35 + 0.35 * b, out).add(_v2.set(0, 0.0, 0.04)); }
    return musketAt(0.9, out);
  }
  const SHOULDER = [new T3.Vector3(0, 1.42, -0.23), new T3.Vector3(0, 1.42, 0.23)];
  const _hand = new T3.Vector3(), _dir = new T3.Vector3(), _mq = new T3.Quaternion(), _tapAt = new T3.Vector3(0.5, 1.4, 0.1);   // the shoulder of the man ahead
  function armTo(set, idx, base, side, target) {                                                // one rigid arm from the shoulder towards the hand's target
    const S = SHOULDER[side];
    _dir.subVectors(target, S); const len = _dir.length() || 1; _dir.divideScalar(len);
    _q2.setFromUnitVectors(DOWN, _dir);
    _m4.compose(S, _q2, _s.set(1, Math.max(0.6, Math.min(1.12, len / ARM_L)), 1)); _s.set(1, 1, 1);
    set.arm.setMatrixAt(idx.a++, _m5.multiplyMatrices(base, _m4));
    if (_ins) for (const k of _ins[side]) { const I = INS[k]; if (I.count < I.max) I.setMatrixAt(I.count++, _m5); }
  }
  // Sleeve insignia (owner 2026-11-26, docs/PORT_AUDIT.md: corporals, long service, the sergeant, Louis), drawn on the
  // arm's own frame: laces above the cuff of both arms, chevrons (point up) on the outer side of the left upper arm.
  let _ins = null;
  const INS = {};
  {
    const lace = (n, hex, edge) => { const P = []; for (let i = 0; i < n; i++) { const y = -0.46 + i * 0.04; P.push(piece(cyl(0.066, 0.064, 0.024, 6), hex, 0, y, 0)); if (edge) P.push(piece(cyl(0.0655, 0.0645, 0.006, 6), edge, 0, y + 0.015, 0)); } return merge(P); };
    const chev = (n, hex, edge) => { const P = []; for (let i = 0; i < n; i++) { const y = -0.17 - i * 0.042; for (const sx of [-1, 1]) { P.push(piece(box(0.1, 0.026, 0.014), hex, sx * 0.034, y, -0.077, 0, 0, sx * 0.6)); if (edge) P.push(piece(box(0.1, 0.007, 0.015), edge, sx * 0.034, y - 0.016, -0.077, 0, 0, sx * 0.6)); } } return merge(P); };
    const defs = { cpl: lace(2, '#f4f1e8', '#b3261e'), sg: lace(1, '#d9dde2', '#b3261e'), sgm: lace(2, '#d9dde2', '#b3261e'),
      c1: chev(1, '#b3261e'), c2: chev(2, '#b3261e'), c3: chev(3, '#b3261e'), s3: chev(3, '#d9dde2', '#b3261e') };
    for (const [k, g] of Object.entries(defs)) { const m = inst(g, MAXMEN * 2); m.max = MAXMEN * 2; m.castShadow = false; INS[k] = m; }
  }
  // The company's roll (ServiceRoll, simplified): a fixed deal of long service over the 20 men, the same in every
  // level; the corporals are the front-rank men at both ends of each section and each has at least one chevron.
  const ROLL = new WeakMap();
  function rollCall() {
    const ms = co.members, n = ms.length; if (!n) return;
    const deal = []; for (const [share, c] of [[0.06, 3], [0.12, 2], [0.2, 1]]) for (let i = 0; i < Math.round(n * share); i++) deal.push(c);
    while (deal.length < n) deal.push(0);
    let sd = 1793; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = deal.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [deal[i], deal[j]] = [deal[j], deal[i]]; }
    const files = ms.reduce((a, m) => Math.max(a, m.file + 1), 1), s2 = Math.floor((files + 1) / 2), CF = new Set([0, s2 - 1, s2, files - 1]);
    const cpl = ms.map(m => m.rank === 0 && CF.has(m.file));
    ms.forEach((m, i) => { if (cpl[i] && !deal[i]) { const j = deal.findIndex((c, k) => c > 0 && !cpl[k]); if (j >= 0) [deal[i], deal[j]] = [deal[j], deal[i]]; } });
    ms.forEach((m, i) => { const c = deal[i] ? 'c' + deal[i] : null, lace = cpl[i] ? ['cpl'] : [];
      ROLL.set(m, lace.length || c ? [[...lace, ...(c ? [c] : [])], lace] : null); });
  }
  const _resetRoll = reset;
  reset = function () { const r = _resetRoll.apply(this, arguments); try { rollCall(); } catch (e) { console.error(e); } return r; };
  // Writes one man (body, legs, arms, musket) into the instanced meshes. fall: 0 standing .. 1 lying on his back.
  const _m6 = new T3.Matrix4(), _m7 = new T3.Matrix4();
  function putMan(set, idx, x, y, h, a, pose, fall = 0, ld = 1, extra) {
    _ins = extra && extra.ins || null;
    // Walk: each thigh swings 0.42 rad about the hip; the knee bends while its leg swings forward and the foot clears
    // the ground; the hips drop as the legs open (the standing leg stays straight); the body leans a little forward and
    // the hanging arms swing against the legs.
    const p = a.ph, mv = a.amp * (1 - fall), A = 0.42 * mv, lean = 0.05 * mv;
    const legPh = (s) => s < 0 ? p : p + Math.PI;
    const drop = 0.86 * (1 - Math.cos(A * Math.abs(Math.sin(p))));
    const gy = hgtFoot(x, y);
    _q.setFromAxisAngle(UPY, -h);
    if (fall > 0) { const e = fall < 1 ? 1 - Math.pow(1 - fall, 3) : 1; _q2.setFromEuler(_e.set(0, 0, e * Math.PI / 2)); _q.multiply(_q2); }
    else if (lean) _q.multiply(_q2.setFromEuler(_e.set(0, 0, -lean)));
    const sc = extra && extra.sc; if (sc) _s.setScalar(sc);                                     // a child (people.js): the same figure, smaller
    const base = _base.compose(_v.set(x, gy + (fall > 0 ? 0.14 * fall : -drop * (sc || 1)), y), _q, _s);
    if (sc) _s.set(1, 1, 1);
    set.body.setMatrixAt(idx.b++, base);
    for (const s of [-1, 1]) {
      const c = Math.cos(legPh(s)), knee = c > 0 ? 1.05 * mv * c * c : 0.06 * mv;
      _m4.compose(_v.set(0, 0.86, s * 0.115), _q2.setFromEuler(_e.set(0, 0, A * Math.sin(legPh(s)) + lean)), _s);
      _m5.multiplyMatrices(base, _m4); set.leg.setMatrixAt(idx.l, _m5);
      _m6.makeRotationZ(-knee).setPosition(0, -KNEE, 0);
      set.shin.setMatrixAt(idx.l++, _m7.multiplyMatrices(_m5, _m6));
    }
    if (fall < 1 && idx.blob && idx.blob.n < MAXMEN * 3) BLOBS.setMatrixAt(idx.blob.n++, _m4.compose(_v.set(x, gy + 0.03, y), _q.identity(), _s.set(1 - fall, 1, 1 - fall)));
    _s.set(1, 1, 1);
    const hang = (side, out) => { const al = (side ? 1 : -1) * 0.36 * mv * Math.sin(p); return out.set(0.03 + Math.sin(al) * 0.62, 1.42 - Math.cos(al) * 0.62, side ? 0.27 : -0.27); };
    if (extra && extra.sabre) {                                                                // officer: sabre upright in the right hand
      hang(0, _hand); armTo(set, idx, base, 0, _hand);
      _hand.set(0.2, 1.0, 0.22); armTo(set, idx, base, 1, _hand);
      _m4.compose(_v.set(0.2, 0.98, 0.22), _q2.setFromEuler(_e.set(0, 0, -0.15)), _s);
      SABRES.setMatrixAt(idx.sab.n++, _m5.multiplyMatrices(base, _m4));
      return;
    }
    if (extra && extra.colour) {                                                               // colour-bearer: both hands on the staff, before his right shoulder
      _hand.set(0.24, 1.12, 0.2); armTo(set, idx, base, 1, _hand);
      _hand.set(0.27, 1.45, 0.1); armTo(set, idx, base, 0, _hand);
      return;
    }
    if (extra && extra.pike) {                                                                 // sergeant: the spontoon upright in the right hand, butt on the ground
      hang(0, _hand); armTo(set, idx, base, 0, _hand);
      _hand.set(0.2, 1.05, 0.27); armTo(set, idx, base, 1, _hand);
      if (idx.pk.n < 60) PIKES.setMatrixAt(idx.pk.n++, _m5.multiplyMatrices(base, _m4.compose(_v.set(0.2, 0.03, 0.28), _q2.identity(), _s)));
      return;
    }
    const tap = extra && extra.tap > 0 ? extra.tap : 0;
    if (!pose) { for (const side of [0, 1]) { hang(side, _hand); if (side && tap) _hand.lerp(_tapAt, tap); armTo(set, idx, base, side, _hand); } return; }
    if (!a.pose) { a.pv.copy(pose.v); a.pq.copy(pose.q); }
    a.pose = pose; const k = Math.min(1, FRAME_DT * 7);
    a.pv.lerp(pose.v, k); a.pq.slerp(pose.q, k);
    const musketAt = (along, out) => out.set(0, along, 0).applyQuaternion(a.pq).add(a.pv);
    for (const side of [0, 1]) {
      const g = side ? pose.R : pose.L;
      if (g === null || g === undefined || fall > 0) hang(side, _hand);
      else if (g === 'load') loadHand(ld, _hand, musketAt);
      else musketAt(g, _hand);
      if (side && tap && fall === 0) _hand.lerp(_tapAt, tap);
      armTo(set, idx, base, side, _hand);
    }
    if (fall > 0) {                                                                             // the musket lies on the ground beside him
      _q2.setFromAxisAngle(UPY, -h + 0.5).multiply(_mq.setFromEuler(_e.set(0, 0, -Math.PI / 2)));
      MUSKETS.setMatrixAt(idx.m.n++, _m5.compose(_v.set(x + Math.cos(h + 1.3) * 0.55 - Math.cos(h) * 0.5, gy + 0.04, y + Math.sin(h + 1.3) * 0.55 - Math.sin(h) * 0.5), _q2, _s));
      return;
    }
    _m4.compose(a.pv, a.pq, _s);
    MUSKETS.setMatrixAt(idx.m.n++, _m5.multiplyMatrices(base, _m4));
  }

  // ---------- 4a. The deaths (owner 2026-12-02), after the Godot port's six clips (tools/blender/author_drill.py) ----------
  // die_knees (sinks to his knees, falls on his face), die_side (onto his side), die_back (onto his back), die_stagger
  // (a hand to the arm, two steps forward, then down on his face), die_spin (spun half round, then on his face) and
  // die_sit (both hands to the belly, sits down, lies back). Each fallen man takes one at random and plays it in 2.2 to
  // 3 s (the port plays them slowly, so they are seen); the musket drops from his hands at the start. The keys:
  // [u (0..1 of the clip), sink (on his knees), sit, lean (forward), tilt (back +, face -), side (onto his side), turn,
  // fwd (m stepped forward)].
  const DIE_COMMON = [[0, 0, 0, 0, 0, 0, 0, 0], [0.06, 0, 0, -0.1, 0, 0, 0, 0], [0.13, 0.45, 0, 0.2, 0, 0, 0, 0], [0.21, 0.62, 0, 0.28, 0, 0, 0, 0],
    [0.33, 1, 0, 0.21, 0, 0, 0, 0], [0.5, 1, 0, 0.1, 0, 0, 0, 0], [0.6, 1, 0, 0.25, 0, 0, 0, 0]];
  const HP = Math.PI / 2;
  const DIES = {
    knees: { hands: 'chest', k: DIE_COMMON.concat([[0.69, 0.9, 0, 0.3, -0.52, 0, 0, 0], [0.79, 0.35, 0, 0, -1.36, 0, 0, 0], [0.85, 0.15, 0, 0, -HP, 0, 0, 0]]) },
    side: { hands: 'chest', k: DIE_COMMON.concat([[0.69, 0.9, 0, 0.2, 0, -0.49, 0, 0], [0.79, 0.45, 0, 0, 0, -1.4, 0, 0], [0.85, 0.35, 0, 0, 0, -HP, 0, 0]]) },
    back: { hands: 'chest', k: DIE_COMMON.concat([[0.69, 0.5, 0, -0.1, 0.52, 0, 0, 0], [0.79, 0.2, 0, 0, 1.4, 0, 0, 0], [0.85, 0.1, 0, 0, HP, 0, 0, 0]]) },
    stagger: { hands: 'arm', k: [[0, 0, 0, 0, 0, 0, 0, 0], [0.06, 0, 0, -0.09, 0, 0, 0.35, 0], [0.14, 0.15, 0, 0.28, 0, 0, 0.4, 0.12], [0.21, 0.1, 0, 0.38, 0, 0, 0.35, 0.36],
      [0.3, 0.15, 0, 0.45, 0, 0, 0.17, 0.62], [0.39, 0.35, 0, 0.49, 0, 0, 0, 0.75], [0.52, 1, 0, 0.35, 0, 0, 0, 0.78], [0.64, 1, 0, 0.5, 0, 0, 0, 0.8],
      [0.73, 0.9, 0, 0.3, -0.56, 0, 0, 0.82], [0.82, 0.35, 0, 0, -1.4, 0, 0, 0.82], [0.86, 0.15, 0, 0, -HP, 0, 0, 0.82]] },
    spin: { hands: 'chest', k: [[0, 0, 0, 0, 0, 0, 0, 0], [0.05, 0, 0, -0.1, 0, 0, -0.35, 0], [0.15, 0.15, 0, 0.1, 0, 0, -1.22, 0], [0.27, 0.25, 0, 0.2, 0, 0, -2.0, 0],
      [0.39, 0.55, 0, 0.3, 0, 0, -2.27, 0], [0.52, 1, 0, 0.25, 0, 0, -2.36, 0], [0.64, 1, 0, 0.45, 0, 0, -2.36, 0],
      [0.73, 0.9, 0, 0.3, -0.52, 0, -2.36, 0], [0.82, 0.35, 0, 0, -1.4, 0, -2.36, 0], [0.86, 0.15, 0, 0, -HP, 0, -2.36, 0]] },
    sit: { hands: 'belly', k: [[0, 0, 0, 0, 0, 0, 0, 0], [0.06, 0, 0, 0.25, 0, 0, 0, 0], [0.14, 0.5, 0, 0.5, 0, 0, 0, 0], [0.25, 0, 0.7, 0.6, 0, 0, 0, 0],
      [0.36, 0, 1, 0.6, 0, 0, 0, 0], [0.53, 0, 1, 0.42, 0, 0, 0, 0], [0.64, 0, 1, 0.17, 0, 0, 0, 0], [0.75, 0, 1, -0.35, 0, 0, 0, 0],
      [0.83, 0, 0.45, 0, 1.4, 0, 0, 0], [0.88, 0, 0.3, 0, HP, 0, 0, 0]] }
  };
  const DIE_KINDS = Object.keys(DIES), _dk = [0, 0, 0, 0, 0, 0, 0, 0];
  function dieKeys(kind, u) {
    const K = DIES[kind].k;
    let i = 1; while (i < K.length && K[i][0] < u) i++;
    if (i >= K.length) { for (let j = 0; j < 8; j++) _dk[j] = K[K.length - 1][j]; return _dk; }
    const a = K[i - 1], b = K[i], f = Math.max(0, Math.min(1, (u - a[0]) / Math.max(1e-6, b[0] - a[0]))), e = f * f * (3 - 2 * f);
    for (let j = 0; j < 8; j++) _dk[j] = a[j] + (b[j] - a[j]) * e;
    return _dk;
  }
  const _hand2 = new T3.Vector3();
  function putDead(set, idx, c) {
    if (!c.die) { c.die = DIE_KINDS[Math.floor(Math.random() * DIE_KINDS.length)]; c.dur = 2.2 + Math.random() * 0.8; }
    const u = Math.min(1, c.t / c.dur), [, sink, sit, lean, tilt, side, turn, fwd] = dieKeys(c.die, u);
    const h = c.a, x = c.x + Math.cos(h) * fwd, y = c.y + Math.sin(h) * fwd, gy = hgtFoot(x, y);
    const down = Math.max(Math.abs(tilt), Math.abs(side)) / HP;
    const drop = (0.4 * sink + 0.6 * sit) * (1 - down);
    _q.setFromAxisAngle(UPY, -h + turn);
    _q.multiply(_q2.setFromEuler(_e.set(side, 0, tilt - lean)));
    const base = _base.compose(_v.set(x, gy - drop + 0.14 * Math.abs(Math.sin(tilt)) + 0.24 * Math.abs(Math.sin(side)), y), _q, _s);
    set.body.setMatrixAt(idx.b++, base);
    for (const s of [-1, 1]) {
      const th = 0.2 * sink + 1.35 * sit + lean + (s > 0 ? 0.06 : -0.04) * sink, knee = 1.55 * sink + 0.5 * sit;
      _m4.compose(_v.set(0, 0.86, s * 0.115), _q2.setFromEuler(_e.set(0, 0, th)), _s);
      _m5.multiplyMatrices(base, _m4); set.leg.setMatrixAt(idx.l, _m5);
      _m6.makeRotationZ(-knee).setPosition(0, -KNEE, 0);
      set.shin.setMatrixAt(idx.l++, _m7.multiplyMatrices(_m5, _m6));
    }
    const grab = Math.max(0, Math.min(1, (u - 0.04) / 0.12)), kind = DIES[c.die].hands;
    for (const sd of [0, 1]) {
      _hand.set(0.03, 0.8, sd ? 0.27 : -0.27);
      if (kind === 'chest') _hand2.set(0.2, 1.2, sd ? 0.05 : -0.07);
      else if (kind === 'belly') _hand2.set(0.22, 0.97, sd ? 0.07 : -0.08);
      else _hand2.copy(sd ? _v2.set(0.1, 1.27, -0.2) : _hand);                  // die_stagger: the right hand to the left arm
      armTo(set, idx, base, sd, _hand.lerp(_hand2, grab));
    }
    if (u < 0.08) {                                                             // the musket still in his hands, then on the ground
      _m4.compose(POSE.portez.v, POSE.portez.q, _s); MUSKETS.setMatrixAt(idx.m.n++, _m5.multiplyMatrices(base, _m4));
    } else {
      _q2.setFromAxisAngle(UPY, -h + 0.5).multiply(_mq.setFromEuler(_e.set(0, 0, -Math.PI / 2)));
      MUSKETS.setMatrixAt(idx.m.n++, _m5.compose(_v.set(c.x + Math.cos(h + 1.3) * 0.55 - Math.cos(h) * 0.2, hgtFoot(c.x, c.y) + 0.04, c.y + Math.sin(h + 1.3) * 0.55 - Math.sin(h) * 0.2), _q2, _s));
    }
    return u;
  }

  // ---------- 4a2. The modelled men (3 December 2026): skinned crowds on the GPU (crowd.js) ----------
  // The chasseur (models/chasseur.glb), the Austrian fusilier (austrian.glb) and the jäger (jager.glb), made in Tripo
  // and rigged on one skeleton, play the Godot port's drill clips (tools/blender/author_drill.py) instead of the
  // figures from primitives. The Hungarians and the Austrian gunners wear the Austrian repainted (skins.js). The figures stay for the other uniforms (the Dutch,
  // the riders) until each has its model, and for all men with Configuració → Gràfics → Soldats
  // → Simples. The simulation is untouched: each man's clip and time are chosen here from what the figure would show
  // (the musket's position, his walk, the web's loading progress, the way he falls).
  const SKIN = { ready: false, keys: { fr: 'models/chasseur.glb', au: 'models/austrian.glb', jg: 'models/jager.glb' }, set: {}, Cs: {}, guns: {}, tool: {}, ins: null, C: null,
    lazy: { ln: ['fusilier'], vb: ['volunteer'], br: ['british'], ba: ['gunner', 'gunner-life'], nl: ['volunteer', null, 'volunteer-dutch'] }, asked: {}, load: null };
  const SKIN_K = 0.85, SKIN_MAX = 400, SKIN_LOD = [22, 60], SKIN_FIST = [-0.01, 0.03, -0.03];                    // metres per model unit (author_drill SCALE); LOD distances
  (async () => {
    try {
      const ver = typeof GAME_VERSION === 'string' ? '?v=' + GAME_VERSION : '';
      const CR = await import('./crowd.js' + ver), C = await CR.loadCrowd(T3, SKIN.keys.fr + ver);
      // each model has its own skeleton, fitted to its arms, and its own drill clips (owner 2026-12-03: with one
      // shared skeleton the Austrians' and jägers' arms turned about joints outside them)
      SKIN.Cs.fr = C;
      // the Austrian also bakes the gunners' clips without a musket (models/austrian-life.glb: idle and walk)
      for (const k of ['au', 'jg']) SKIN.Cs[k] = await CR.loadCrowd(T3, SKIN.keys[k] + ver, k === 'au' ? 'models/austrian-life.glb' + ver : undefined);
      // the Austrian's texture as an atlas of uniforms (skins.js, 18 December 2026): the Austrian fusilier, the
      // Hungarian and the Austrian gunner, repainted from the Austrian's own texture
      const SKS = await import('./skins.js' + ver), AT = await SKS.austrianAtlas(T3, SKIN.Cs.au), AV = SKS.AUSTRIAN_VARIANTS;
      // the game's musket (the Charleville of musket3d.js: butt at the origin, along +Y; the bone's +Z is the top of the
      // barrel) on the Musket bone, whose origin is the trigger; three details, chosen by distance as the men's LODs
      const mgs = (MUSKET3 ? [0, 1, 2].map(l => MUSKET3.charleville(T3, { lod: l, top: [0, 0, 1] })) : [musketGeo]).map(g => g.clone().translate(0, -0.37, 0));
      const skBuild = (k) => {
        const Ck = SKIN.Cs[k], au = k === 'au';
        SKIN.guns[k] = mgs.map(mg => { const G = CR.crowdLayer(T3, Ck, CR.onBone(T3, Ck, mg, 'Musket', 1 / SKIN_K), { color: new T3.Color('#ffffff') }, SKIN_MAX);
          G.mesh.material.vertexColors = true; scene.add(G.mesh); return G; });
        // the cadre's own arms on the same bone, in the sergeant's hold: the sabre upright, the spontoon (skTool), moved from
        // the trigger to the middle of the closed hand (SKIN_FIST, measured on the finger bones of every model)
        const tool = (g) => { const L = CR.crowdLayer(T3, Ck, CR.onBone(T3, Ck, g, 'Musket', 1 / SKIN_K), { color: new T3.Color('#ffffff') }, 60); L.mesh.material.vertexColors = true; scene.add(L.mesh); return L; };
        SKIN.tool[k] = { sabre: tool(sabreGeo.clone().translate(...SKIN_FIST)), pike: tool(pikeGeo.clone().translate(SKIN_FIST[0], -0.78, SKIN_FIST[2])) };
        SKIN.set[k] = Ck.lods.map(g => { const L = CR.crowdLayer(T3, Ck, g, au ? { map: AT.tex } : Ck.material, SKIN_MAX, au ? AT.N : 0); scene.add(L.mesh); return L; });
      };
      for (const k in SKIN.Cs) skBuild(k);
      // the soldiers rigged in December 2026 (tools/blender/prep_tripo.py, rig_soldier.py, author_drill.py), loaded the
      // first time a level shows their uniform (about 4 MB each): the French line fusilier (ln), the volunteer of 1792
      // (vb), the British foot of the 33rd and the 14th (b33, b14: one model) and the British gunner (ba: no musket,
      // his idle and walk clips in models/gunner-life.glb, as the Austrian gunners')
      SKIN.load = (k) => {
        const f = SKIN.lazy[k]; if (!f || SKIN.asked[k]) return; SKIN.asked[k] = true;
        Promise.all([CR.loadCrowd(T3, 'models/' + f[0] + '.glb' + ver, f[1] ? 'models/' + f[1] + '.glb' + ver : undefined),
          f[2] && SKS.skinTexture(T3, 'models/' + f[2] + '.jpg' + ver)])                          // f[2]: the same man repainted (tools/blender/repaint_men.py)
          .then(([Ck, map]) => { if (map) Ck.material = { map }; SKIN.Cs[k] = Ck; skBuild(k); }, e => console.warn('web3d: models/' + f[0] + '.glb could not load (' + (e && e.message) + '); the figures are kept.'));
      };
      // the Hungarians (hu) and the gunners (ga) draw with the Austrians' own layers, each in its column of the atlas;
      // the gunners carry no musket (owner, 18 December 2026: the same knapsack and greatcoat as the fusiliers)
      const inAtlas = (L, v, own) => ({ mesh: L.mesh, begin: () => own && L.begin(), end: () => own && L.end(),
        put: (x, y, z, h, clip, t, sc, loop = true) => L.put(x, y, z, h, clip, t, sc, loop, v) });
      SKIN.Cs.hu = SKIN.Cs.ga = SKIN.Cs.au;
      SKIN.set.hu = SKIN.set.au.map(L => inAtlas(L, AV.hu, false)); SKIN.guns.hu = SKIN.guns.au; SKIN.tool.hu = SKIN.tool.au;
      SKIN.set.ga = SKIN.set.au.map(L => inAtlas(L, AV.ga, false));
      // the Austrian light horse (22 December 2026): the Austrian in the green coat, without his knapsack (skins.js riderGeo)
      const cvt = await SKS.skinTexture(T3, 'models/austrian-horse.jpg' + ver);
      SKIN.Cs.cv = SKIN.Cs.au; SKIN.guns.cv = SKIN.guns.au; SKIN.tool.cv = SKIN.tool.au;
      SKIN.set.cv = SKIN.Cs.au.lods.map(g => { const L = CR.crowdLayer(T3, SKIN.Cs.au, SKS.riderGeo(T3, SKIN.Cs.au, g), { map: cvt }, 120); scene.add(L.mesh); return L; });
      // sergent-major Louis (owner 2026-12-03): the chasseur in his own texture (models/louis.jpg: the silver band of the
      // shako, silver threads in the epaulettes); his laces and chevrons, like every man's, are pieces on the arm's bones
      const lt = await new T3.TextureLoader().loadAsync('models/louis.jpg' + ver);
      lt.flipY = false; lt.colorSpace = T3.SRGBColorSpace;
      SKIN.set.lo = C.lods.map(g => { const L = CR.crowdLayer(T3, C, g, { map: lt }, 8); scene.add(L.mesh); return L; });
      SKIN.Cs.lo = C; SKIN.guns.lo = SKIN.guns.fr;
      SKIN.ins = skInsignia(CR, C); SKIN.CR = CR;
      SKIN.C = C; SKIN.ready = true; window.V3D_SKIN = SKIN;
      console.info('web3d: modelled men ready (' + Object.keys(C.clips).length + ' clips)');
      // the officer (models/officer.glb: Captain Le Jay, his own skeleton with the Sabre bone on the right hand and the
      // drill clips authored with the sabre held upright, author_drill.py GUN=sabre); the game's sabre on that bone
      const O = await CR.loadCrowd(T3, 'models/officer.glb' + ver);
      SKIN.of = { C: O, set: O.lods.map(g => { const L = CR.crowdLayer(T3, O, g, O.material, 120); scene.add(L.mesh); return L; }),
        sab: CR.crowdLayer(T3, O, CR.onBone(T3, O, sabreGeo, 'Sabre', 1 / SKIN_K), { color: new T3.Color('#ffffff') }, 120) };
      SKIN.of.sab.mesh.material.vertexColors = true; scene.add(SKIN.of.sab.mesh);
      // the officers and the ensigns of the other regiments (23 December 2026): Le Jay's body in each nation's uniform, with
      // the volunteer's cocked hat (skins.js cadreGeo, CADRE); made the first time a level shows one, the soldier till then
      let hat = null, geos = null; SKIN.of.nat = {};
      SKIN.of.load = (k) => { if (SKIN.asked['of-' + k]) return; SKIN.asked['of-' + k] = true;
        hat = hat || CR.loadCrowd(T3, 'models/volunteer.glb' + ver);
        hat.then(async V => { geos = geos || O.lods.map((g, l) => SKS.cadreGeo(T3, O, V, l)); const map = await SKS.cadreTexture(T3, V, k, ver);
          SKIN.of.nat[k] = geos.map(g => { const L = CR.crowdLayer(T3, O, g.clone(), { map }, 60); scene.add(L.mesh); return L; });
        }).catch(e => console.warn('web3d: the officers (' + k + ') could not load (' + (e && e.message) + '); their stand-ins are kept.')); };
    } catch (e) { console.warn('web3d: the modelled men could not load (' + (e && e.message) + '); the figures are kept.'); }
  })();
  // ---------- 4a3. The country people modelled (15 December 2026) ----------
  // A countryman and a countrywoman made in Tripo after François Watteau de Lille's fair at Lille (1785) and rigged on
  // the chasseur's skeleton (tools/blender/rig_citizen.py, the clips idle, walk and talk from build_life_clips.py CIVIL=1)
  // replace the civilians' figures (cvl, cvb, cvs, cvp: the man; cvw, cvx: the woman). The clothes are repainted here:
  // each triangle of the model is sorted into a garment by its place on the body and its colour (the Tripo texture has
  // one flat colour per garment), the garments are drawn into a map of the texture, and the texture is copied once per
  // set of clothes, side by side in one atlas, keeping the light and shade of each texel. Each person keeps one set
  // (from the hash of his animation seed); the priest is all in black. Children are the same figures drawn smaller.
  const CIV3 = { ready: false, of: { cvl: 'm', cvb: 'm', cvs: 'm', cvp: 'm', cvw: 'f', cvx: 'f' }, M: {} };
  const CIV_PAL = {
    m: { slots: ['hat', 'coat', 'vest', 'trou', 'hose'], sets: [
      ['#2b2420', '#6e5338', '#c4ae84', '#5a4632', '#d2ccbd'], ['#1f1d1c', '#3d5070', '#a83e30', '#c8b993', '#dcd7ca'],
      ['#3a2e24', '#7d7a70', '#94723f', '#4a423b', '#9a9ea3'], ['#2b2420', '#5c6340', '#d4c8a6', '#6a5238', '#c6c0b0'],
      ['#1a1a1a', '#86643f', '#e2dccb', '#86643f', '#dcd7ca'], ['#3a2e24', '#557aa0', '#d6cfb9', '#ad9f7e', '#cfc9ba'],
      ['#151417', '#1c1b1e', '#1c1b1e', '#1c1b1e', '#1c1b1e'],                     // 6: the priest
      ['#2a2018', '#e4dccb', '#4e3423', '#4a4038', '#6a5a46']],                    // 7: the smith, in his shirt and leather apron
      pick: { cvp: [6], cvs: [7], cvb: [5, 1, 2, 3], cvl: [0, 1, 2, 3, 4] } },
    f: { slots: ['bodice', 'skirt', 'apron'], sets: [
      ['#3a2c24', '#7a3b2e', '#e6dfcc'], ['#2f3d55', '#3f5873', '#d8cdb2'], ['#4a3a2a', '#8a6a3e', '#ece6d8'],
      ['#1f1d1c', '#5e5a4a', '#cfd6dc'], ['#6b2a24', '#4c5233', '#e6dfcc'], ['#3a2c24', '#9a8a5e', '#d9d2bf']],
      pick: { cvw: [0, 2, 4, 5], cvx: [1, 3, 5, 2] } }
  };
  // the garment of one triangle of the model at rest (model units, feet at 0, about 1.7 tall, facing +Z): its centre p and
  // its colour c (0..255); 0 keeps the texture (skin, hair, shoes, linen)
  function civSlot(kind, p, c) {
    const [r, g, b] = c, lum = (r + g + b) / 3, ax = Math.abs(p.x), warm = r - b;
    if (r > g + 18 && r > 140 && g > b - 8) return 0;                              // skin
    if (p.y < 0.07) return 0;                                                      // shoes
    if (kind === 'm') {
      if (p.y > 1.44) return lum < 110 ? 1 : 0;                                    // the hat
      if (p.y < 0.47) return lum > 125 ? 5 : 0;                                    // stockings (the shoes stay black)
      if (p.y > 1.15 && ax < 0.1 && lum > 175) return 0;                           // the neckcloth
      if (p.y < 0.76 && warm > 14 && ax < 0.2) return 4;                           // breeches
      if (p.z > 0.02 && ax < 0.14 && p.y > 0.62 && p.y < 1.28 && lum > 130 && warm < 30) return 3;   // the waistcoat
      return lum < 185 ? 2 : 0;                                                    // the coat
    }
    if (p.y > 1.42) return 0;                                                      // the cap and the hair
    if (p.y >= 1.0) return lum > 150 ? 0 : 1;                                      // kerchief and sleeves, or the bodice
    return (lum > 120 && warm < 22) ? 3 : 2;                                       // the apron or the skirt
  }
  function civAtlas(C, kind) {
    const P = CIV_PAL[kind], img = C.material.map.image, TW = img.width, TH = img.height, N = P.sets.length;
    const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH; const cx = cv.getContext('2d');
    cx.drawImage(img, 0, 0); const base = cx.getImageData(0, 0, TW, TH).data;
    // the garment map: every triangle of every LOD filled (and its edges stroked, against seams) with its garment's code
    const mp = document.createElement('canvas'); mp.width = TW; mp.height = TH; const mx = mp.getContext('2d');
    mx.fillStyle = '#000'; mx.fillRect(0, 0, TW, TH); mx.lineWidth = 2; mx.lineJoin = 'round';
    const v = [new T3.Vector3(), new T3.Vector3(), new T3.Vector3()], ctr = new T3.Vector3();
    for (const geo of C.lods.slice().reverse()) {
      const pos = geo.attributes.position, uv = geo.attributes.uv, idx = geo.index;
      for (let i = 0; i < idx.count; i += 3) {
        const a = idx.getX(i), b = idx.getX(i + 1), d = idx.getX(i + 2);
        [a, b, d].forEach((q, j) => v[j].fromBufferAttribute(pos, q).applyMatrix4(C.bind));
        ctr.copy(v[0]).add(v[1]).add(v[2]).divideScalar(3);
        const u = (uv.getX(a) + uv.getX(b) + uv.getX(d)) / 3, w = (uv.getY(a) + uv.getY(b) + uv.getY(d)) / 3;
        const o = (Math.min(TH - 1, Math.max(0, Math.floor(w * TH))) * TW + Math.min(TW - 1, Math.max(0, Math.floor(u * TW)))) * 4;
        const s = civSlot(kind, ctr, [base[o], base[o + 1], base[o + 2]]);
        const col = 'rgb(' + s * 40 + ',0,0)'; mx.fillStyle = mx.strokeStyle = col;
        mx.beginPath(); mx.moveTo(uv.getX(a) * TW, uv.getY(a) * TH); mx.lineTo(uv.getX(b) * TW, uv.getY(b) * TH); mx.lineTo(uv.getX(d) * TW, uv.getY(d) * TH);
        mx.closePath(); mx.fill(); mx.stroke();
      }
    }
    const slot = mx.getImageData(0, 0, TW, TH).data, S = new Uint8Array(TW * TH), L = new Float32Array(TW * TH);
    const ref = new Float64Array(8), cnt = new Float64Array(8);
    for (let i = 0; i < TW * TH; i++) {
      const s = Math.round(slot[i * 4] / 40), l = (base[i * 4] + base[i * 4 + 1] + base[i * 4 + 2]) / 3;
      S[i] = s; L[i] = l; ref[s] += l; cnt[s]++;
    }
    for (let s = 1; s < 8; s++) ref[s] = cnt[s] ? ref[s] / cnt[s] : 128;
    // the atlas: one column per set of clothes, each garment's texel the set's colour times its own light and shade
    const at = document.createElement('canvas'); at.width = TW * N; at.height = TH; const ax = at.getContext('2d');
    const out = ax.createImageData(TW, TH), od = out.data, cl = new T3.Color();
    for (let k = 0; k < N; k++) {
      const cols = P.sets[k].map(h => { cl.set(h); return [cl.r * 255, cl.g * 255, cl.b * 255]; });
      for (let i = 0; i < TW * TH; i++) {
        const s = S[i], o = i * 4;
        if (!s || s > cols.length) { od[o] = base[o]; od[o + 1] = base[o + 1]; od[o + 2] = base[o + 2]; }
        else { const f = 0.6 + 0.4 * Math.min(1.6, L[i] / ref[s]), c = cols[s - 1]; od[o] = Math.min(255, c[0] * f); od[o + 1] = Math.min(255, c[1] * f); od[o + 2] = Math.min(255, c[2] * f); }
        od[o + 3] = 255;
      }
      ax.putImageData(out, k * TW, 0);
    }
    const tex = new T3.CanvasTexture(at); tex.flipY = false; tex.colorSpace = T3.SRGBColorSpace; tex.anisotropy = 4;
    return { tex, N };
  }
  (async () => {
    try {
      const ver = typeof GAME_VERSION === 'string' ? '?v=' + GAME_VERSION : '';
      const CR = await import('./crowd.js' + ver);
      for (const kind of ['m', 'f']) {
        const C = await CR.loadCrowd(T3, 'models/citizen-' + kind + '.glb' + ver), A = civAtlas(C, kind);
        CIV3.M[kind] = { C, N: A.N, tex: A.tex, set: C.lods.map(g => { const L = CR.crowdLayer(T3, C, g, { map: A.tex }, 48, A.N); scene.add(L.mesh); return L; }) };
      }
      CIV3.ready = true; window.V3D_CIV3 = CIV3;
      console.info('web3d: the country people modelled ready');
    } catch (e) { console.warn('web3d: the country people could not load (' + (e && e.message) + '); the figures are kept.'); }
  })();
  const civOn = (k) => CIV3.ready && gfx.men !== 'simple' && !!CIV3.of[k];
  function civPut(k, m, x, y, h, a, extra, blob) {
    const kind = CIV3.of[k], M = CIV3.M[kind], gy = hgtFoot(x, y), d = Math.hypot(cam3.position.x - x, cam3.position.z - y);
    const L = M.set[d < SKIN_LOD[0] ? 0 : d < SKIN_LOD[1] ? 1 : M.set.length - 1], C = M.C;
    if (a.civV == null) { const pk = CIV_PAL[kind].pick[k]; a.civV = pk[Math.floor(a.seed * 9973) % pk.length]; }
    let clip = 'idle', t = SIM_T + a.seed * 7;
    if (a.amp > 0.35) { clip = 'walk'; t = ((a.ph % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) / (2 * Math.PI) * C.clips.walk.dur; }
    else if (window.DLG && DLG.on() && window.PEOPLE && PEOPLE.talking && PEOPLE.talking() === m) clip = 'talk';
    const sc = (extra && extra.sc) || 1;
    L.put(x, gy, y, skHead(h), clip, t, SKIN_K * sc * (kind === 'f' ? 0.97 : 1), true, a.civV);
    if (blob && blob.n < MAXMEN * 3) BLOBS.setMatrixAt(blob.n++, _m4.compose(_v.set(x, gy + 0.03, y), _q.identity(), _s.set(sc, 1, sc))); _s.set(1, 1, 1);
  }
  // Sleeve insignia on the modelled men (owner 2026-12-03: the corporals' and sergeants' laces were lost; then: "they
  // do not follow the shape of the arm"): the laces and chevrons of the figures (section 3b) laid on the sleeve itself.
  // In the frame of the forearm or upper-arm bone, every point of a lace or a chevron is cast onto the model's own
  // surface from outside and lifted a hair above it, so the ribbon follows the sleeve's shape; the pieces are small
  // skinned layers that play each man's clip.
  function skInsignia(CR, C) {
    const names = Object.keys(C.boneIndex), bn = (s) => names.find(n => n.replace(/^mixamorig:?/, '') === s);
    const lod = C.lods[0], pos = lod.attributes.position, idx = lod.index, K = 1 / SKIN_K;   // model units per metre
    const BI = (b) => C.boneInverses[C.boneIndex[b]], Y = new T3.Vector3(0, 1, 0);
    const ray = new T3.Raycaster(), _o = new T3.Vector3(), _d = new T3.Vector3(), _n = new T3.Vector3();
    function sleeve(b, child) {                  // the model's triangles round the bone, in the bone's frame (model units)
      const T = new T3.Matrix4().copy(BI(b)).multiply(C.bind);
      const len = new T3.Vector3().setFromMatrixPosition(new T3.Matrix4().copy(BI(child)).invert()).applyMatrix4(BI(b)).y;
      const P = [], UV = [], q = [new T3.Vector3(), new T3.Vector3(), new T3.Vector3()], uv = lod.attributes.uv;
      for (let i = 0; i < idx.count; i += 3) {
        for (let j = 0; j < 3; j++) q[j].fromBufferAttribute(pos, idx.getX(i + j)).applyMatrix4(T);
        const cy = (q[0].y + q[1].y + q[2].y) / 3, cr = Math.hypot((q[0].x + q[1].x + q[2].x) / 3, (q[0].z + q[1].z + q[2].z) / 3);
        if (cy > -0.1 * len && cy < 1.1 * len && cr < 0.16) for (let j = 0; j < 3; j++) { P.push(q[j].x, q[j].y, q[j].z); UV.push(uv.getX(idx.getX(i + j)), uv.getY(idx.getX(i + j))); }
      }
      const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(UV, 2));
      const mesh = new T3.Mesh(g, new T3.MeshBasicMaterial({ side: T3.DoubleSide })); mesh.updateMatrixWorld();
      return { len, mesh };
    }
    // the model's texture, read once: a point of the sleeve painted scarlet is the cuff's flap (the sardinette), which
    // the laces must not cover (owner 2026-12-03)
    const img = C.material.map && C.material.map.image, TW = img ? img.width : 0, TH = img ? img.height : 0;
    let tex = null;
    if (img) { const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH; const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0); tex = cx.getImageData(0, 0, TW, TH).data; }
    const scarlet = (uv) => {
      if (!tex || !uv) return false;
      const o = (Math.min(TH - 1, Math.max(0, Math.floor(uv.y * TH))) * TW + Math.min(TW - 1, Math.max(0, Math.floor(uv.x * TW)))) * 4;
      return tex[o] > 100 && tex[o + 1] < 64 && tex[o + 2] < 77;
    };
    // the point of the sleeve at height y and angle th (about the bone, th = 0 along e1), lifted by `lift` units; .flap
    // tells whether it lies on the flap
    function onSleeve(S, e1, e2, th, y, lift) {
      _d.copy(e1).multiplyScalar(Math.cos(th)).addScaledVector(e2, Math.sin(th));
      _o.set(0, y, 0).addScaledVector(_d, 0.5); ray.set(_o, _n.copy(_d).negate()); ray.far = 0.5;
      const h = ray.intersectObject(S.mesh, false)[0];
      const p = h ? h.point.clone().addScaledVector(_d, lift) : new T3.Vector3(0, y, 0).addScaledVector(_d, 0.07 + lift);
      p.flap = !!h && scarlet(h.uv); return p;
    }
    function ribbon(A, B, hex, closed, skip) {    // a strip between two rows of points (skip[i]: leave out the i-th quad)
      const P = [], n = A.length, m = closed ? n : n - 1;
      for (let i = 0; i < m; i++) { if (skip && skip[i]) continue; const j = (i + 1) % n; P.push(...A[i].toArray(), ...B[i].toArray(), ...A[j].toArray(), ...A[j].toArray(), ...B[i].toArray(), ...B[j].toArray()); }
      const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
      const c = new T3.Color(hex), cs = new Float32Array(P.length); for (let i = 0; i < cs.length; i += 3) { cs[i] = c.r; cs[i + 1] = c.g; cs[i + 2] = c.b; }
      g.setAttribute('color', new T3.BufferAttribute(cs, 3)); return g;
    }
    const basis = (b, side) => {                  // e1: the arm's outer side, square to the bone; e2 completes the frame
      const e1 = new T3.Vector3(side, 0, 0).transformDirection(BI(b)); e1.addScaledVector(Y, -e1.y).normalize();
      return [e1, new T3.Vector3().crossVectors(Y, e1)];
    };
    // laces above the cuff (docs/PORT_AUDIT.md, the Godot port's insignia shader): 36 mm broad, a 5 mm red edge on each
    // side, 10 mm apart, slanting (owner 2026-12-03: "the sergeants' and corporals' laces go diagonally"): the lace rises
    // towards the back of the sleeve, 0.8 of the distance across the arm (the Godot shader's 0.3 read as level)
    const lace = (b, child, side, n, hex, edge) => {
      const S = sleeve(b, child), [e1, e2] = basis(b, side), N = 28, P = [], SLOPE = 0.8, FROM = 0.11;
      const fr = new T3.Vector3(0, 0, 1).transformDirection(BI(b)); fr.addScaledVector(Y, -fr.y).normalize();   // the man's front
      const row = (d0, lift) => Array.from({ length: N }, (_, i) => {   // the sleeve d0 m above the wrist, slanted
        const th = i / N * 2 * Math.PI; let p = onSleeve(S, e1, e2, th, S.len - d0 * K, lift);
        for (let it = 0; it < 2; it++) p = onSleeve(S, e1, e2, th, S.len - (d0 - SLOPE * (p.x * fr.x + p.z * fr.z) * SKIN_K) * K, lift);
        return p;
      });
      // the lowest lace sits just above the cuff's flap (owner 2026-12-03: "a little higher"): from FROM upwards, the
      // first height at which no point of the lace lies on the flap, plus a few millimetres
      let lo = FROM;
      const onFlap = (d) => [d, d + 0.012, d + 0.024, d + 0.036].some(x => row(x, 0).some(p => p.flap));
      while (lo < 0.2 && onFlap(lo)) lo += 0.004;
      lo += 0.006;
      for (let k = 0; k < n; k++) {
        const d0 = lo + k * 0.046, R = [row(d0, 0.005), row(d0 + 0.005, 0.005), row(d0 + 0.018, 0.004), row(d0 + 0.031, 0.005), row(d0 + 0.036, 0.005)];
        // where the lace meets the flap it passes under it: those quads are left out across the whole lace
        const skip = Array.from({ length: N }, (_, i) => R.some(r => r[i].flap || r[(i + 1) % N].flap));
        if (edge) {
          P.push(ribbon(R[0], R[1], edge, true, skip));
          P.push(ribbon(R[1], R[3], hex, true, skip));
          P.push(ribbon(R[3], R[4], edge, true, skip));
        } else P.push(ribbon(R[0], R[4], hex, true, skip));
      }
      return merge(P);
    };
    const chev = (n, hex, edge) => {             // chevrons, point up, on the outer side of the left upper arm
      const b = bn('LeftArm'), S = sleeve(b, bn('LeftForeArm')), [e1, e2] = basis(b, 1), r = onSleeve(S, e1, e2, 0, 0.5 * S.len, 0).setY(0).length();
      const L = 0.075 * K, w = 0.02 * K, ang = 0.6, P = [];
      // a bar from the apex (arc s = 0, height yA) down and out; points in (arc, height), cast onto the sleeve
      const bar = (yA, sx, w0, w1, hexB, lift) => {
        const dx = sx * Math.cos(ang), dy = Math.sin(ang), A = [], B = [];
        for (let k = 0; k <= 6; k++) {
          const t = k / 6 * L, s0 = dx * t, y = yA + dy * t;
          A.push(onSleeve(S, e1, e2, (s0 - sx * dy * 0) / r, y + w0, lift)); B.push(onSleeve(S, e1, e2, s0 / r, y + w1, lift));
        }
        return ribbon(A, B, hexB, false);
      };
      for (let i = 0; i < n; i++) for (const sx of [-1, 1]) {
        const yA = 0.42 * S.len + i * 0.036 * K;
        P.push(bar(yA, sx, -w / 2, w / 2, hex, 0.004));
        if (edge) P.push(bar(yA, sx, w / 2, w / 2 + 0.006 * K, edge, 0.005));
      }
      return [[b, merge(P)]];
    };
    const arms = (n, hex, edge) => [['LeftForeArm', 'LeftHand', 1], ['RightForeArm', 'RightHand', -1]].map(([b, c, sd]) => [bn(b), lace(bn(b), bn(c), sd, n, hex, edge)]);
    const defs = { cpl: arms(2, '#f4f1e8', '#b3261e'), sg: arms(1, '#d9dde2', '#b3261e'), sgm: arms(2, '#d9dde2', '#b3261e'),
      c1: chev(1, '#b3261e'), c2: chev(2, '#b3261e'), c3: chev(3, '#b3261e'), s3: chev(3, '#d9dde2', '#b3261e') };
    const Ls = {};
    for (const [k, list] of Object.entries(defs)) Ls[k] = list.map(([b, g]) => {
      const lay = CR.crowdLayer(T3, C, CR.onBone(T3, C, g, b, 1), { color: new T3.Color('#ffffff') }, 64);
      lay.mesh.material.vertexColors = true; lay.mesh.material.side = T3.DoubleSide; lay.mesh.castShadow = false; scene.add(lay.mesh); return lay;
    });
    return Ls;
  }
  // (bras, epaule, volonte: the carriages of the walks, their own clips since the new rig of December 2026; a model
  // without them falls back to garde)
  const SK_POSE = { portez: 'garde', sergeant: 'sergent', volonte: 'volonte', bras: 'bras', epaule: 'epaule', repose: 'reposez', charge: 'charge',
    apprete: 'apprete', joue: 'joue', croise: 'croise' };
  // the 9e's other companies (al) and its sergeants (sg) wear the chasseur's coat: the same model for now
  // (the British 33rd and 14th wear one model, models/british.glb)
  const SK_ALIAS = { al: 'fr', sg: 'fr', b33: 'br', b14: 'br' }, skKey = (k) => SK_ALIAS[k] || k;
  // the officers: Le Jay ('of', always) and every French regiment's officers wear the officer's model
  // the other nations' officers and their ensigns with the colour wear it too, in their own uniform and the cocked hat
  // (CAD: the uniform of each regiment's cadre); the French colour stays with a sergeant-major, one of the soldiers
  const CAD = { br: 'br', ln: 'ln', vb: 'ln', au: 'au', ga: 'au', hu: 'hu', jg: 'jg', nl: 'nl' };
  const skCad = (k) => { const c = SKIN.of && SKIN.of.nat && CAD[skKey(k)]; if (!c) return null; if (!SKIN.of.nat[c]) SKIN.of.load(c); return SKIN.of.nat[c] || null; };
  const skOff = (k, extra) => { if (!SKIN.of) return false; if (k === 'of') return true; if (!extra) return false; const fr = skKey(k) === 'fr' || k === 'ln' || k === 'vb';
    return !!(extra.sabre ? fr || skCad(k) : extra.colour && !fr && skCad(k)); };
  // Until each has a model of his own (docs/MODELS_PENDING.md), the other officers, the colour-bearers and the sergeants
  // with the spontoon wear their regiment's soldier (owner, 21 December 2026: no more old figures among the cadre), in the
  // sergeant's hold with the sabre, the staff or the spontoon in place of the musket. The Dutch, men and cadre, wear the
  // volunteer's model repainted (22 December 2026: models/volunteer-dutch.jpg).
  const skTool = (extra) => extra ? extra.sabre ? 'sabre' : extra.colour ? 'colour' : extra.pike ? 'pike' : null : null;
  const skOn = (k, extra) => SKIN.ready && gfx.men !== 'simple' && (skOff(k, extra) || (SKIN.set[skKey(k)] || (SKIN.load(skKey(k)), false)));
  const skInsL = () => SKIN.ins ? Object.values(SKIN.ins).flat() : [];
  const skLayers = () => [...Object.values(SKIN.set).flat(), ...Object.values(SKIN.guns).flat(), ...Object.values(SKIN.tool).flatMap(t => [t.sabre, t.pike]), ...skInsL(), ...(SKIN.of ? [...SKIN.of.set, SKIN.of.sab, ...Object.values(SKIN.of.nat || {}).flat()] : [])];
  const civLayers = () => CIV3.ready ? Object.values(CIV3.M).flatMap(M => M.set) : [];
  function skBegin() { for (const L of civLayers()) L.begin(); if (!SKIN.ready) return; for (const L of skLayers()) L.begin(); }
  function skEnd() {
    for (const L of civLayers()) { if (gfx.men === 'simple') L.begin(); L.end(); L.mesh.visible = gfx.men !== 'simple'; }
    if (!SKIN.ready) return;
    const on = gfx.men !== 'simple';
    for (const L of skLayers()) { if (!on) L.begin(); L.end(); L.mesh.visible = on; }
  }
  function skLayer(k, x, y) { k = skKey(k); const d = Math.hypot(cam3.position.x - x, cam3.position.z - y); return SKIN.set[k][d < SKIN_LOD[0] ? 0 : d < SKIN_LOD[1] ? 1 : Math.min(2, SKIN.set[k].length - 1)]; }
  function skGun(k, x, y) { const G = SKIN.guns[skKey(k)], d = Math.hypot(cam3.position.x - x, cam3.position.z - y); return G[Math.min(G.length - 1, d < SKIN_LOD[0] ? 0 : d < SKIN_LOD[1] ? 1 : 2)]; }   // the musket's detail by distance
  const skHead = (h) => Math.PI / 2 - h;                                       // web heading -> about Y (the model faces +Z)
  // a standing or walking man; a = his animation memory (anim), pose = POSE entry or null, ld = the web's loading 0..1
  const _skm1 = new T3.Matrix4(), _skm2 = new T3.Matrix4();
  function skPut(k, m, x, y, h, a, pose, ld, extra, blob) {
    if (skOff(k, extra)) {                                                     // the officer: the sabre upright, standing or marching
      const O = SKIN.of, gy = hgtFoot(x, y), hh = skHead(h), d = Math.hypot(cam3.position.x - x, cam3.position.z - y);
      const S = k !== 'of' && skCad(k) || O.set, L = S[d < SKIN_LOD[0] ? 0 : d < SKIN_LOD[1] ? 1 : S.length - 1];
      let clip = 'garde', t = SIM_T + a.seed * 4;
      if (a.amp > 0.35) { clip = 'march'; t = ((a.ph % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) / (2 * Math.PI) * O.C.clips.march.dur; }
      L.put(x, gy, y, hh, clip, t, SKIN_K, true);
      if (!(extra && extra.colour)) O.sab.put(x, gy, y, hh, clip, t, SKIN_K, true);
      else {                                                                   // the ensign: the staff stands in the hand that holds the sabre (placeColour)
        const B = SKIN.CR.boneMatrix(T3, O.C, 'Sabre', clip, t, true, _skm1);
        a.skMus = (a.skMus || new T3.Matrix4()).makeTranslation(x, gy, y).multiply(_skm2.makeRotationY(hh)).multiply(_skm2.makeScale(SKIN_K, SKIN_K, SKIN_K))
          .multiply(B).multiply(_skm2.copy(O.C.boneInverses[O.C.boneIndex.Sabre]).invert()).multiply(_skm2.makeScale(1 / SKIN_K, 1 / SKIN_K, 1 / SKIN_K)).multiply(_skm2.makeTranslation(-SKIN_FIST[0], -0.37 - SKIN_FIST[1], -SKIN_FIST[2]));
        a.skMusT = SIM_T;
      }
      if (blob && blob.n < MAXMEN * 3) BLOBS.setMatrixAt(blob.n++, _m4.compose(_v.set(x, gy + 0.03, y), _q.identity(), _s.set(1, 1, 1)));
      return;
    }
    if (extra && extra.lo && SKIN.set.lo) k = 'lo';                            // sergent-major Louis: his own texture
    const C = SKIN.Cs[skKey(k)], gy = hgtFoot(x, y), rank1 = m && m.rank === 1;
    const tool = skTool(extra);
    if ((k === 'ga' || k === 'ba') && C.clips.idle) {                                        // the gunners carry no musket: they stand or walk
      const walk = a.amp > 0.35, clip = walk ? 'walk' : 'idle', hh = skHead(h);
      const t = walk ? ((a.ph % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) / (2 * Math.PI) * C.clips.walk.dur : SIM_T + a.seed * 7;
      skLayer(k, x, y).put(x, gy, y, hh, clip, t, SKIN_K, true);
      if (blob && blob.n < MAXMEN * 3) BLOBS.setMatrixAt(blob.n++, _m4.compose(_v.set(x, gy + 0.03, y), _q.identity(), _s.set(1, 1, 1)));
      return;
    }
    const bare = !tool && !pose && !!(extra && extra.bare);                    // the muskets are in the stacks: empty hands, at work where the man is at a table (bare 'work')
    let clip = tool ? 'sergent' : pose ? SK_POSE[pose.name] || 'garde' : bare ? extra.bare === 'work' ? 'bras' : 'epaule' : 'garde', t, loop = false;
    if (!C.clips[clip]) clip = 'garde';
    if (a.amp > 0.35 && clip === 'sergent' && C.clips.march_sg) { clip = 'march_sg'; t = ((a.ph % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) / (2 * Math.PI) * C.clips.march_sg.dur; loop = true; }
    else if (clip === 'sergent') { t = SIM_T + a.seed * 4; loop = true; }
    else if (a.amp > 0.35 && (clip === 'croise' || clip === 'croise2') && C.clips.croise_walk) { clip = 'croise_walk'; t = ((a.ph % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) / (2 * Math.PI) * C.clips.croise_walk.dur; loop = true; a.skc = null; a.skCw = true; }   // Croisez on the march
    else if (a.amp > 0.35 && clip === 'apprete' && C.clips.apprete_walk) { clip = 'apprete_walk'; t = ((a.ph % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) / (2 * Math.PI) * C.clips.apprete_walk.dur; loop = true; a.skc = null; a.skCw = true; }   // a skirmisher moving at Apprêtez (crowd.js)
    else if (a.amp > 0.35 && (clip === 'bras' || clip === 'epaule' || clip === 'volonte') && C.clips['march_' + clip]) { clip = 'march_' + clip; t = ((a.ph % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) / (2 * Math.PI) * C.clips[clip].dur; loop = true; a.skc = null; a.skCw = true; }   // the carriages of the walks, on the march
    else if (a.amp > 0.35 && (clip === 'garde' || clip === 'reposez')) { clip = 'march'; t = ((a.ph % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) / (2 * Math.PI) * C.clips.march.dur; loop = true; }
    else if (clip === 'charge') { if (rank1) clip = 'charge2'; t = Math.max(0, Math.min(1, ld)) * C.clips[clip].dur; }
    else if (clip === 'garde') { t = SIM_T + a.seed * 4; loop = true; }
    else {
      if (rank1 && (clip === 'joue' || clip === 'croise')) clip += '2';
      if (a.skc !== clip) { a.skc = clip; a.skt = a.skCw && (clip.startsWith('croise') || clip === 'apprete' || clip === 'bras' || clip === 'epaule' || clip === 'volonte') ? SIM_T - C.clips[clip].dur : SIM_T; }   // a new position: its clip plays from the start, then holds (after a march at Croisez or Apprêtez: already held)
      a.skCw = false;
      t = SIM_T - a.skt;
    }
    if (clip !== 'apprete' && clip !== 'joue' && clip !== 'joue2' && clip !== 'croise' && clip !== 'croise2' && clip !== 'reposez' && clip !== 'bras' && clip !== 'epaule' && clip !== 'volonte') a.skc = null;
    const hh = skHead(h);
    skLayer(k, x, y).put(x, gy, y, hh, clip, t, SKIN_K, loop);
    if (!tool) { if (!bare) skGun(k, x, y).put(x, gy, y, hh, clip, t, SKIN_K, loop); }
    else if (tool !== 'colour') SKIN.tool[skKey(k)][tool].put(x, gy, y, hh, clip, t, SKIN_K, loop);
    if (extra && extra.ins && SKIN.ins && C === SKIN.Cs.fr) for (const kind of extra.ins[0]) for (const L of SKIN.ins[kind] || []) L.put(x, gy, y, hh, clip, t, SKIN_K, loop);
    if (clip === 'sergent' || clip === 'march_sg') {                            // the musket's frame, for the fanion at its muzzle
      const B = SKIN.CR.boneMatrix(T3, C, 'Musket', clip, t, loop, _skm1), bi = C.boneInverses[C.boneIndex.Musket];
      a.skMus = (a.skMus || new T3.Matrix4()).makeTranslation(x, gy, y).multiply(_skm2.makeRotationY(hh)).multiply(_skm2.makeScale(SKIN_K, SKIN_K, SKIN_K))
        .multiply(B).multiply(_skm2.copy(bi).invert()).multiply(_skm2.makeScale(1 / SKIN_K, 1 / SKIN_K, 1 / SKIN_K)).multiply(_skm2.makeTranslation(0, -0.37, 0));
      a.skMusT = SIM_T;
    }
    if (blob && blob.n < MAXMEN * 3) BLOBS.setMatrixAt(blob.n++, _m4.compose(_v.set(x, gy + 0.03, y), _q.identity(), _s.set(1, 1, 1)));
  }
  // a fallen man: his death clip (die_knees ... die_sit, the same choice as the figures'), the musket on the ground
  function skDead(k, c) {
    if (!c.die) { c.die = DIE_KINDS[Math.floor(Math.random() * DIE_KINDS.length)]; c.dur = 2.2 + Math.random() * 0.8; }
    const CK = SKIN.Cs[skKey(k)], clip = 'die_' + c.die, D = CK.clips[clip] ? CK.clips[clip].dur : 2, u = Math.min(1, c.t / c.dur), h = c.a, gy = hgtFoot(c.x, c.y);
    skLayer(k, c.x, c.y).put(c.x, gy, c.y, skHead(h), clip, u * D, SKIN_K, false);
    if (u < 0.08 && k !== 'ga' && k !== 'ba' && k !== 'cv') skGun(k, c.x, c.y).put(c.x, gy, c.y, skHead(h), clip, u * D, SKIN_K, false);   // (the gunners and the light horse carry no musket)
    if (u >= 0.08 && k !== 'ga' && k !== 'ba' && k !== 'cv') {
      _q2.setFromAxisAngle(UPY, -h + 0.5).multiply(_mq.setFromEuler(_e.set(0, 0, -Math.PI / 2)));
      return _m5.compose(_v.set(c.x + Math.cos(h + 1.3) * 0.55 - Math.cos(h) * 0.2, gy + 0.04, c.y + Math.sin(h + 1.3) * 0.55 - Math.sin(h) * 0.2), _q2, _s.set(1, 1, 1));
    }
    return null;
  }

  // ---------- 4b. The Austrian light horse (owner's plates, 2026-12-01): the horse and its rider ----------
  // Horse: +X forward, the hooves at y = 0, the withers at 1.52 m, about 2.4 m long. Made again on 22 December 2026 for the
  // modelled riders: the trunk, the neck and the head are tubes through measured stations, the shabraque lies on the back
  // and hangs down the sides (hDrape), each leg is two pieces (forearm or gaskin, and the cannon with the hoof) that overlap
  // at the knee or the hock and swing in a trot (diagonal pairs) with the web's own speed. Two coats: chestnut and grey.
  // hTube: n sides through stations [x, y, half height, half width, direction in degrees (0 = forward, 90 = up)]
  function hTube(n, st, caps = true) {
    const V = [], R = st.map(([x, y, ry, rz, deg]) => { const a = deg * Math.PI / 180, out = [];
      for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * 2 * Math.PI, u = Math.cos(t) * ry; out.push([x - Math.sin(a) * u, y + Math.cos(a) * u, Math.sin(t) * rz]); } return out; });
    const tri = (a, b, c) => V.push(...a, ...b, ...c);
    for (let k = 0; k < R.length - 1; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(R[k][i], R[k][j], R[k + 1][j]); tri(R[k][i], R[k + 1][j], R[k + 1][i]); }
    if (caps) for (const [r, q, f] of [[R[0], st[0], 1], [R[R.length - 1], st[st.length - 1], 0]]) for (let i = 0; i < n; i++) { const c = [q[0], q[1], 0], j = (i + 1) % n; if (f) tri(c, r[j], r[i]); else tri(c, r[i], r[j]); }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(V, 3)); g.computeVertexNormals(); return g;
  }
  const H_TRUNK = [[-0.88, 1.2, 0.1, 0.09, 0], [-0.82, 1.2, 0.22, 0.2, 0], [-0.62, 1.22, 0.3, 0.29, 0], [-0.35, 1.19, 0.29, 0.3, 0], [0, 1.16, 0.29, 0.315, 0], [0.3, 1.17, 0.31, 0.29, 0], [0.52, 1.2, 0.32, 0.25, 0], [0.7, 1.2, 0.26, 0.2, 0], [0.82, 1.18, 0.14, 0.12, 0]];
  // hDrape: a cloth on the trunk from x0 to x1, down each side to the angle t1 (radians from the top of the back), off metres
  // above the coat; past the widest point it hangs straight; back = how far its lower rear corner runs back
  function hDrape(x0, x1, t1, off, back = 0) {
    const V = [], at = (x) => { let k = 0; while (k < H_TRUNK.length - 2 && x > H_TRUNK[k + 1][0]) k++; const A = H_TRUNK[k], B = H_TRUNK[k + 1], u = (x - A[0]) / (B[0] - A[0]); return [1, 2, 3].map(i => A[i] + (B[i] - A[i]) * u); };
    const pt = (u, v) => { const t = v * t1, x = x0 - back * Math.abs(v) ** 2 + (x1 - x0 + back * Math.abs(v) ** 2) * u, [y, ry, rz] = at(x);
      return [x, y + Math.cos(t) * (ry + off), Math.sign(v) * (Math.abs(t) > Math.PI / 2 ? 1 : Math.abs(Math.sin(t))) * (rz + off)]; };
    const NU = 4, NV = 10;
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const u0 = i / NU, u1 = (i + 1) / NU, v0 = j / NV * 2 - 1, v1 = (j + 1) / NV * 2 - 1, A = pt(u0, v0), B = pt(u1, v0), C = pt(u1, v1), D = pt(u0, v1);
      V.push(...A, ...C, ...B, ...A, ...D, ...C); }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(V, 3)); g.computeVertexNormals(); return g;
  }
  function hStrap(A, B, w, c) {                                                                // a thin strap from A to B
    const d = new T3.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]), g = box(d.length(), w, 0.012);
    g.applyQuaternion(new T3.Quaternion().setFromUnitVectors(new T3.Vector3(1, 0, 0), d.clone().normalize()));
    return piece(g, c, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2);
  }
  function horseBodyGeo(c, mane, harness) {
    const P = [], LEA = '#1e1712';
    P.push(piece(hTube(10, H_TRUNK), c));
    P.push(piece(hTube(8, [[0.46, 1.24, 0.27, 0.2, 48], [0.68, 1.46, 0.22, 0.14, 50], [0.86, 1.69, 0.165, 0.1, 52], [1.0, 1.88, 0.135, 0.085, 46], [1.09, 1.96, 0.1, 0.075, 25]]), c));   // neck
    P.push(piece(hTube(8, [[1.03, 1.98, 0.07, 0.06, -40], [1.1, 1.92, 0.13, 0.095, -48], [1.2, 1.8, 0.13, 0.1, -50], [1.33, 1.63, 0.085, 0.07, -52], [1.42, 1.51, 0.075, 0.062, -52], [1.46, 1.46, 0.05, 0.045, -52]]), c));   // head
    P.push(piece(hTube(6, [[1.4, 1.53, 0.079, 0.066, -52], [1.445, 1.475, 0.072, 0.06, -52], [1.475, 1.44, 0.04, 0.038, -52]]), mane));   // muzzle
    for (const s of [-1, 1]) {
      P.push(piece(prism(4, 0, 0.032, 0.14), c, 1.08, 2.08, s * 0.055, s * 0.12, 0, -0.12));   // ears
      P.push(piece(box(0.035, 0.035, 0.02), '#141210', 1.2, 1.855, s * 0.092));                // eyes
    }
    P.push(piece(hTube(4, [[0.44, 1.49, 0.03, 0.03, 45], [0.57, 1.61, 0.075, 0.035, 50], [0.75, 1.8, 0.075, 0.035, 50], [0.91, 1.98, 0.07, 0.035, 45], [1.05, 2.05, 0.05, 0.035, 10], [1.17, 1.99, 0.03, 0.03, -45]]), mane));   // mane and forelock
    P.push(piece(hTube(6, [[-0.8, 1.36, 0.045, 0.045, 190], [-0.93, 1.28, 0.06, 0.055, 230], [-1.02, 1.05, 0.09, 0.075, 260], [-1.03, 0.78, 0.095, 0.08, 270], [-1.0, 0.5, 0.03, 0.03, 275]]), mane));   // tail
    for (const [st, w] of [[[1.32, 1.643, 0.093, 0.078], 0.03], [[1.13, 1.885, 0.139, 0.104], 0.025]]) P.push(piece(hTube(8, [[...st, -51], [st[0] + w * 0.63, st[1] - w * 0.78, st[2] - 0.002, st[3] - 0.002, -51]], false), LEA));   // noseband, headstall
    for (const s of [-1, 1]) P.push(hStrap([1.15, 1.82, s * 0.108], [1.33, 1.6, s * 0.08], 0.022, LEA));                                   // cheek straps
    if (harness) {                                                                              // a draught horse (the wagon): collar, saddle pad, breeching
      P.push(piece(new T3.TorusGeometry(0.3, 0.07, 5, 12), '#3a2a1c', 0.6, 1.38, 0, 0, Math.PI / 2, 0).rotateZ(0));
      P.push(piece(hDrape(-0.2, 0.1, 1.2, 0.025), '#2a1f16'));
      for (const s of [-1, 1]) P.push(piece(box(1.5, 0.06, 0.02), '#2a1f16', -0.1, 1.12, s * 0.335));
      return merge(P);
    }
    // The saddle: the shabraque (red, yellow border), the black sheepskin on the seat, the girth, the rolled cloak, the reins.
    P.push(piece(hDrape(-0.56, 0.3, 2.25, 0.014, 0.16), '#d8b43a'), piece(hDrape(-0.51, 0.25, 2.08, 0.024, 0.14), '#b8242b'));
    P.push(piece(hDrape(-0.28, 0.27, 1.15, 0.05), '#1b1a18'));
    P.push(piece(prism(8, 0.075, 0.075, 0.54), '#d9d6cc', -0.36, 1.57, 0, Math.PI / 2, 0, 0));
    for (const s of [-1, 1]) {
      P.push(piece(box(0.03, 0.155, 0.156), LEA, -0.36, 1.57, s * 0.16));
      P.push(hStrap([1.38, 1.55, s * 0.075], [0.78, 1.7, s * 0.135], 0.02, LEA), hStrap([0.78, 1.7, s * 0.135], [0.3, 1.8, -0.06 + s * 0.03], 0.02, LEA));   // reins to the left hand
    }
    return merge(P);
  }
  const HOOF = '#1c1a18';
  const hUpper = (c, front) => merge([piece(front ? loft(8, [[0.16, 0.12, 0.2], [0.02, 0.18, 0.26], [-0.28, 0.125, 0.16], [-0.44, 0.1, 0.12], [-0.54, 0.09, 0.105]], 'both')
    : loft(8, [[0.2, 0.14, 0.32], [0.02, 0.23, 0.42, 0.02], [-0.22, 0.16, 0.25, -0.02], [-0.42, 0.105, 0.145, -0.07], [-0.54, 0.09, 0.12, -0.085]], 'both'), c)]);
  const hLower = (c, front) => { const d = front ? 0 : 0.03, x = front ? 0 : 0.01;                              // the cannon, the fetlock, the pastern and the hoof
    return merge([piece(loft(8, [[0.05, 0.085, 0.1], [-0.03, 0.098, 0.118], [-0.12, 0.072, 0.084], [-0.32 - d, 0.066, 0.078], [-0.4 - d, 0.086, 0.1, x], [-0.48 - d, 0.074, 0.085, x + 0.03]], 'top'), c),
      piece(loft(8, [[-0.46 - d, 0.1, 0.11, x + 0.03], [-0.55 - d, 0.13, 0.155, x + 0.05]], 'both'), HOOF)]); };
  const H_KNEE = (front) => front ? 0 : -0.08;                                                  // the lower leg's joint, forward of the upper's (the hock lies behind)
  const HORSES = [['#7d4a2a', '#3c2618', '#4a2e1c'], ['#a3a29c', '#5e6062', '#7c7c79']].map(([c, mn, lg]) => ({ body: inst(horseBodyGeo(c, mn), 60),   // [front, hind] legs
    up: [1, 0].map(f => inst(hUpper(c, f), 120)), lo: [1, 0].map(f => inst(hLower(lg, f), 120)) }));
  const HLEGS_W = [[0.52, 1.05, 0.16, 0], [0.52, 1.05, -0.16, Math.PI], [-0.55, 1.08, 0.16, Math.PI * 1.5], [-0.55, 1.08, -0.16, Math.PI * 0.5]];   // a four-beat walk
  // ---------- 4c. The ammunition wagon of campaign 1 level 3 (owner 2026-12-02) ----------
  // The web draws it as a box on the map; here it is a four-wheeled wagon with a canvas tilt, drawn by one horse in
  // shafts and led by a driver; the wheels turn with the distance it rolls, and at night a lantern hangs at the front.
  const WAGON = (() => {
    const G = new T3.Group(), W3 = window.V3D_BEASTS.wagon({ T3, merge }), wheel = W3.wheel;       // the shapes: beasts3d.js
    const B = new T3.Mesh(W3.body, MAT); B.castShadow = B.receiveShadow = true; G.add(B);
    const wheels = [];
    for (const [x, r] of [[-0.95, 0.62], [1.0, 0.55]]) for (const s of [-1, 1]) { const w = new T3.Mesh(wheel(r), MAT); w.position.set(x, r, s * 0.72); w.castShadow = true; w.userData.r = r; G.add(w); wheels.push(w); }
    // the horse in the shafts
    const H = new T3.Group(); H.position.set(3.75, 0, 0); G.add(H);
    const hb = new T3.Mesh(horseBodyGeo('#6e4428', '#3a2616', true), MAT); hb.castShadow = true; H.add(hb);
    const hl = HLEGS_W.map(([x, y, z]) => { const up = new T3.Mesh(hUpper('#6e4428', x > 0), MAT), lo = new T3.Mesh(hLower('#4a2e1c', x > 0), MAT); up.position.set(x, y, z); lo.position.set(H_KNEE(x > 0), -0.5, 0); up.add(lo); up.castShadow = lo.castShadow = true; H.add(up); return [up, lo]; });
    // the lantern under the front of the tilt
    const lan = new T3.Mesh(merge([piece(box(0.16, 0.22, 0.16), '#2a2624', 0, 0, 0), piece(box(0.13, 0.16, 0.17), '#ffd27a', 0, 0, 0), piece(prism(4, 0.0, 0.12, 0.1), '#2a2624', 0, 0.16, 0)]), new T3.MeshBasicMaterial({ vertexColors: true }));
    lan.position.set(1.55, 1.55, 0.5); G.add(lan);
    const light = new T3.PointLight('#ffb766', 0, 16, 1.6); light.position.set(1.7, 1.6, 0.5); G.add(light);
    G.visible = false; scene.add(G);
    return { G, wheels, H, hl, lan, light, x: null, y: null, h: 0, ph: 0, roll: 0, amp: 0, driver: {} };
  })();
  function placeWagon(put) {
    const f = level && level.wagon, c = f && f();
    WAGON.G.visible = !!c; if (!c) { WAGON.x = null; return; }
    if (WAGON.x === null) { WAGON.x = c.x; WAGON.y = c.y; }
    const dx = c.x - WAGON.x, dy = c.y - WAGON.y, d = Math.hypot(dx, dy);
    if (d > 0.002 && d < 3) WAGON.h = Math.atan2(dy, dx);
    WAGON.x = c.x; WAGON.y = c.y;
    const sp = d < 3 ? d / Math.max(1e-3, FRAME_DT) : 0;
    WAGON.amp += ((sp > 0.2 ? Math.min(1, sp / 1.2) : 0) - WAGON.amp) * Math.min(1, FRAME_DT * 5);
    WAGON.roll += d < 3 ? d : 0; WAGON.ph += d < 3 ? d / 1.7 * Math.PI : 0;
    const gy = hgtFoot(c.x, c.y), front = hgtFoot(c.x + Math.cos(WAGON.h) * 3.7, c.y + Math.sin(WAGON.h) * 3.7);
    WAGON.G.position.set(c.x, gy, c.y); WAGON.G.rotation.set(0, -WAGON.h, Math.atan2(front - gy, 3.7) * 0.5);
    for (const w of WAGON.wheels) w.rotation.z = -WAGON.roll / w.userData.r;
    const p = WAGON.ph, mv = WAGON.amp, A = 0.42 * mv;                                              // the horse walks with the wagon
    WAGON.H.position.y = 0.04 * mv * Math.abs(Math.sin(p));
    WAGON.hl.forEach(([up, lo], i) => { const ph = HLEGS_W[i][3], sn = Math.sin(p + ph), cs = Math.cos(p + ph), front_ = HLEGS_W[i][0] > 0;
      up.rotation.z = A * sn * (front_ ? 1 : 0.8); lo.rotation.z = (front_ ? -1 : 0.8) * (cs > 0 ? 1.0 * mv * cs * cs : 0.05 * mv); });
    const night = !!(level && level.night);
    WAGON.lan.visible = night; WAGON.light.intensity = night ? 9 + Math.sin(SIM_T * 9) * 0.6 + Math.sin(SIM_T * 23) * 0.3 : 0;
    // the driver walks at the horse's head, on its left
    const ch = Math.cos(WAGON.h), sh = Math.sin(WAGON.h), dxp = c.x + ch * 5.0 + sh * 1.25, dyp = c.y + sh * 5.0 - ch * 1.25;
    put(c.driver || 'ln', WAGON.driver, dxp, dyp, WAGON.h, null, 0, 1, null);
  }
  const HLEGS = [[0.52, 1.05, 0.16, 0], [0.52, 1.05, -0.16, Math.PI], [-0.55, 1.08, 0.16, Math.PI], [-0.55, 1.08, -0.16, 0]];   // x, y, z of the joint, trot phase
  const HCOUNT = HORSES.map(() => ({ b: 0 }));
  const _rb = new T3.Matrix4(), SEAT = 0.86;                                   // SEAT: how far a modelled rider's feet-origin stands above the horse's
  function putCav(set, idx, m, x, y, h, a, fall) {
    const k = (MEM.get(m) || a).seed < 0.5 ? 0 : 1, H = HORSES[k], C = HCOUNT[k];
    if (C.b >= 60) return;
    const p = a.ph * 0.45, mv = a.amp * (1 - fall), A = 0.55 * mv, gy = hgtFoot(x, y);
    _q.setFromAxisAngle(UPY, -h); if (fall > 0) _q.multiply(_q2.setFromEuler(_e.set(fall * 1.45, 0, 0)));
    const bob = 0.06 * mv * Math.abs(Math.sin(p));
    _base.compose(_v.set(x, gy + bob - fall * 0.35, y), _q, _s);
    H.body.setMatrixAt(C.b++, _base);
    for (const [lx, ly, lz, ph] of HLEGS) {
      const sn = Math.sin(p + ph), c = Math.cos(p + ph), fold = c > 0 ? 1.1 * mv * c * c : 0.05 * mv, front = lx > 0;
      _m4.compose(_v.set(lx, ly - bob, lz), _q2.setFromEuler(_e.set(0, 0, A * sn * (front ? 1 : 0.8))), _s);
      _m5.multiplyMatrices(_base, _m4); const f = front ? 0 : 1, n = (C.b - 1) * 2 + (lz > 0 ? 0 : 1); H.up[f].setMatrixAt(n, _m5);
      _m6.makeRotationZ(front ? -fold : fold * 0.8).setPosition(H_KNEE(front), -0.5, 0);
      H.lo[f].setMatrixAt(n, _m7.multiplyMatrices(_m5, _m6));
    }
    if (fall < 1 && idx.blob && idx.blob.n < MAXMEN * 3) BLOBS.setMatrixAt(idx.blob.n++, _m4.compose(_v.set(x, gy + 0.03, y), _q.identity(), _s.set(2.4, 1, 1.5)));
    _s.set(1, 1, 1);
    // The modelled rider (22 December 2026): the clip ride of his model (crowd.js), its hips on the saddle; standing upright only
    if (!(fall > 0) && set === MEN.cv && skOn('cv')) { const hh = skHead(h), yy = gy + bob + SEAT; skLayer('cv', x, y).put(x, yy, y, hh, 'ride', 0, SKIN_K, true); SKIN.tool.cv.sabre.put(x, yy, y, hh, 'ride', 0, SKIN_K, true); return; }
    if (!(fall > 0) && set === MEN.of && SKIN.of && skOn('of')) {
      const O = SKIN.of, hh = skHead(h), yy = gy + bob + SEAT, d = Math.hypot(cam3.position.x - x, cam3.position.z - y);
      O.set[d < SKIN_LOD[0] ? 0 : d < SKIN_LOD[1] ? 1 : O.set.length - 1].put(x, yy, y, hh, 'ride', 0, SKIN_K, true); O.sab.put(x, yy, y, hh, 'ride', 0, SKIN_K, true); return;
    }
    // The rider's old figure: seated, his hips over the saddle, thighs forward and apart round the horse, shins down.
    _rb.multiplyMatrices(_base, _m4.makeTranslation(-0.02, 0.7, 0));
    set.body.setMatrixAt(idx.b++, _rb);
    for (const s of [-1, 1]) {
      _q2.setFromEuler(_e.set(-s * 0.75, 0, 1.25));
      _m4.compose(_v.set(0, 0.86, s * 0.14), _q2, _s);
      _m5.multiplyMatrices(_rb, _m4); set.leg.setMatrixAt(idx.l, _m5);
      _v2.set(0, -KNEE, 0).applyQuaternion(_q2).add(_v);                                      // the knee, in the rider's frame
      _m4.compose(_v2, _q2.setFromEuler(_e.set(-s * 0.12, 0, -0.12)), _s);                      // the shin hangs down the horse's side
      set.shin.setMatrixAt(idx.l++, _m7.multiplyMatrices(_rb, _m4));
    }
    _hand.set(0.42, 1.08, -0.1); armTo(set, idx, _rb, 0, _hand);                                // reins in the left hand
    _hand.set(0.3, 1.12, 0.24); armTo(set, idx, _rb, 1, _hand);                                 // sabre in the right, sloped up
    if (idx.sab.n < 120) { _m4.compose(_v.set(0.3, 1.1, 0.24), _q2.setFromEuler(_e.set(0, 0, -0.35)), _s); SABRES.setMatrixAt(idx.sab.n++, _m5.multiplyMatrices(_rb, _m4)); }
  }

  // ---------- 5. Corpses (the men lying down) and blood ----------
  const bloodGeo = new T3.CircleGeometry(1, 12); bloodGeo.rotateX(-Math.PI / 2);
  const BLOOD = inst(bloodGeo, 400, new T3.MeshLambertMaterial({ color: '#6a0a0d', transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), false);
  BLOOD.castShadow = false; BLOOD.renderOrder = 2;

  // ---------- 5b. The fanions and the colours (owner 2026-12-02; references in docs/reference/colours/) ----------
  // The 9e's fanion: the Godot port's own cloth (assets/textures/insignia/fanion_9e.png): dark green, the 9 in the
  // centre and a hunting horn round a 9 in each corner, all in cream.
  function texFrom(src) { const img = new Image(), t = new T3.Texture(img); t.colorSpace = T3.SRGBColorSpace; img.onload = () => { t.needsUpdate = true; }; img.src = src; return t; }
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 4; return t; }
  const FAN_TEX = texFrom('textures/fanion_9e.webp');
  // Every other French regiment's fanion: from the owner's sheet of fanions (Kennedy & Chantelat), for now the last of
  // its first column for all of them (3e de ligne, voltigeurs): cut on the diagonal, blue by the staff above, red below.
  const FR_FAN_TEX = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#c8202a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1f3fbf'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(0, h); g.closePath(); g.fill();
  });
  function makeFanion(tex) {
    const g = new T3.PlaneGeometry(0.62, 0.5, 8, 4); g.translate(0.31, -0.25, 0);
    const m = new T3.Mesh(g, new T3.MeshLambertMaterial({ map: tex, side: T3.DoubleSide }));
    m.userData.base = Float32Array.from(g.attributes.position.array); m.castShadow = true; m.visible = false; scene.add(m); return m;
  }
  const FANIONS = [0, 1].map(() => makeFanion(FAN_TEX));
  // Every other regiment's right guide carries a fanion only if it is French (drill.js): the 9e's other companies the
  // green 9, the rest the diagonal one. The British and the Austrians have none: they carry the colour instead.
  const UNIT_FANIONS = new Map();
  function unitFanion(u) { let f = UNIT_FANIONS.get(u); if (!f) { f = makeFanion(u.flag === '9e' || !u.flag ? FAN_TEX : FR_FAN_TEX); UNIT_FANIONS.set(u, f); } return f; }

  // The colours, carried behind the centre of each regiment (drill.js, colourParty). Each cloth hangs from its staff
  // (x = 0 at the staff, the canvas's left edge) and waves like the fanion.
  //   gb: the regimental colour, about 1.75 by 1.45 m: the facing colour (33rd red, 14th buff), the Union in the upper
  //       canton by the staff, the number in roman figures on red within a wreath under the crown; staff of 3.2 m.
  //   au: the Ordinärfahne, about 1.6 by 1.2 m: yellow, the black double eagle, a border of flames in black, yellow,
  //       red and white; staff of 3.1 m.
  //   fr: the 1804 drapeau, smaller, 0.85 m square, fringed with gold: the white lozenge with blue and red corners,
  //       the dedication in gold; staff of 2.6 m with the gilt eagle.
  const GOLD = '#d8b04a';
  function unionJack(g, x, y, w, h) {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.fillStyle = '#1b2f6e'; g.fillRect(x, y, w, h);
    const diag = (c, lw) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y + h); g.moveTo(x + w, y); g.lineTo(x, y + h); g.stroke(); };
    diag('#f4f1e8', h * 0.2); diag('#c8202a', h * 0.07);
    g.fillStyle = '#f4f1e8'; g.fillRect(x + w / 2 - h * 0.17, y, h * 0.34, h); g.fillRect(x, y + h * 0.33, w, h * 0.34);
    g.fillStyle = '#c8202a'; g.fillRect(x + w / 2 - h * 0.1, y, h * 0.2, h); g.fillRect(x, y + h * 0.4, w, h * 0.2);
    g.restore();
  }
  const COLOUR_KIND = {
    gb: { w: 1.75, h: 1.45, staff: 3.2, tex: (u) => canvasTex(288, 240, (g, w, h) => {
      const roman = u.flag === 'b14' ? 'XIV' : 'XXXIII';
      g.fillStyle = u.flag === 'b14' ? '#d6bd84' : '#b51f24'; g.fillRect(0, 0, w, h);
      unionJack(g, 0, 0, w * 0.42, h * 0.42);
      const cx = w * 0.56, cy = h * 0.58;
      g.strokeStyle = '#3f7a2e'; g.lineWidth = 8; g.beginPath(); g.arc(cx, cy, 52, 0.15 * Math.PI, 0.85 * Math.PI, true); g.stroke();
      g.fillStyle = '#5b9a3c'; for (let i = 0; i < 16; i++) { const t = 0.15 * Math.PI - i * (1.3 * Math.PI / 15); g.beginPath(); g.ellipse(cx + Math.cos(t) * 52, cy + Math.sin(t) * 52, 9, 4, t + 1, 0, 6.3); g.fill(); }
      g.fillStyle = '#b51f24'; g.strokeStyle = GOLD; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, 36, 0, 6.3); g.fill(); g.stroke();
      g.fillStyle = GOLD; g.font = '700 ' + (roman.length > 4 ? 20 : 28) + 'px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(roman, cx, cy + 1);
      g.beginPath(); g.moveTo(cx - 18, cy - 44); g.lineTo(cx - 12, cy - 60); g.lineTo(cx - 4, cy - 50); g.lineTo(cx, cy - 64); g.lineTo(cx + 4, cy - 50); g.lineTo(cx + 12, cy - 60); g.lineTo(cx + 18, cy - 44); g.closePath(); g.fill();   // the crown
    }) },
    au: { w: 1.6, h: 1.2, staff: 3.1, tex: () => canvasTex(512, 384, (g, w, h) => {
      g.scale(2, 2); w /= 2; h /= 2;
      g.fillStyle = '#f1c62f'; g.fillRect(0, 0, w, h);
      const F = ['#1a1a1a', '#f4f1e8', '#c8202a'], d = 16; let k = 0;              // the border of flames
      const flame = (x, y, dx, dy, nx, ny) => { g.fillStyle = F[k++ % 3]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx, y + dy); g.lineTo(x + dx / 2 + nx * d, y + dy / 2 + ny * d); g.closePath(); g.fill(); };
      for (let x = 0; x < w; x += d) { flame(x, 0, d, 0, 0, 1); flame(x, h, d, 0, 0, -1); }
      for (let y = 0; y < h; y += d) { flame(0, y, 0, d, 1, 0); flame(w, y, 0, d, -1, 0); }
      const cx = w / 2, cy = h / 2 + 2, BLK = '#141414', eg = new Path2D();                     // the double eagle, displayed (redrawn 23 December 2026)
      const feather = (x, y, a, L, z) => { const c = Math.cos(a), n = Math.sin(a); eg.moveTo(x - n * z, y + c * z); eg.quadraticCurveTo(x + c * L * 0.75 - n * z * 1.3, y + n * L * 0.75 + c * z * 1.3, x + c * L, y + n * L); eg.quadraticCurveTo(x + c * L * 0.7 + n * z * 1.2, y + n * L * 0.7 - c * z * 1.2, x + n * z, y - c * z); eg.closePath(); };
      g.save(); g.translate(cx, cy); g.fillStyle = g.strokeStyle = BLK; g.lineJoin = g.lineCap = 'round';
      for (const sx of [-1, 1]) {
        g.save(); g.scale(sx, 1);
        // the wing: the arm rises from the shoulder and curls out; seven feathers hang from it, the outer ones longest
        g.lineWidth = 9; g.beginPath(); g.moveTo(6, -10); g.bezierCurveTo(16, -24, 26, -40, 40, -42); g.stroke();
        for (const [x, y, a, L] of [[40, -43, -0.42, 30], [38, -40, 0.0, 36], [34, -36, 0.36, 40], [29, -29, 0.68, 42], [24, -21, 0.95, 41], [18, -12, 1.18, 38], [12, -4, 1.36, 34]]) feather(x - Math.cos(a) * 9, y - Math.sin(a) * 9, a, L + 11, 4.6);
        // the neck and the head, the beak open outwards, the tongue red
        g.lineWidth = 8; g.beginPath(); g.moveTo(2, -16); g.bezierCurveTo(4, -30, 12, -34, 13, -46); g.stroke();
        g.beginPath(); g.ellipse(15, -49, 7, 6, 0.2, 0, 6.3); g.fill(); g.beginPath(); g.moveTo(19, -54); g.quadraticCurveTo(29, -53, 30, -44); g.lineTo(20, -46); g.closePath(); g.fill();
        // the leg: the thigh, the shank and three claws, with the sword and the orb left out at this size
        g.lineWidth = 7; g.beginPath(); g.moveTo(8, 18); g.lineTo(20, 31); g.stroke(); g.lineWidth = 3; g.beginPath(); for (const [x, y] of [[33, 32], [29, 41], [19, 43]]) { g.moveTo(20, 31); g.lineTo(x, y); } g.stroke();
        g.restore();
      }
      for (const a of [-0.62, -0.31, 0, 0.31, 0.62]) feather(Math.sin(a) * 4, 22, Math.PI / 2 - a, 34 - Math.abs(a) * 8, 4);   // the tail, five feathers
      g.fill(eg); g.scale(-1, 1); g.fill(eg);                                                  // (the feathers of one wing, and the same turned over)
      g.beginPath(); g.ellipse(0, 4, 14, 26, 0, 0, 6.3); g.fill();
      g.fillStyle = '#f1c62f'; for (const sx of [-1, 1]) { g.beginPath(); g.arc(sx * 17, -50, 1.4, 0, 6.3); g.fill(); }
      g.restore();
      g.fillStyle = GOLD; g.beginPath(); g.moveTo(cx - 9, cy - 58); g.lineTo(cx - 11, cy - 70); g.lineTo(cx - 4, cy - 64); g.lineTo(cx, cy - 73); g.lineTo(cx + 4, cy - 64); g.lineTo(cx + 11, cy - 70); g.lineTo(cx + 9, cy - 58); g.closePath(); g.fill(); g.strokeStyle = '#141414'; g.lineWidth = 1.6; g.stroke();   // the crown
      g.fillStyle = '#c8202a'; g.fillRect(cx - 8, cy - 4, 16, 18); g.fillStyle = '#f4f1e8'; g.fillRect(cx - 8, cy + 2, 16, 6);   // the shield
    }) },
    fr: { w: 0.85, h: 0.85, staff: 2.6, tex: (u) => canvasTex(256, 256, (g, w, h) => {
      const leg = u.flag === '9e' || !u.flag, n = leg ? '9' : String(u.flag).replace(/\D/g, '') || '9';
      g.fillStyle = '#1f3fbf'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#c8202a'; g.beginPath(); g.moveTo(w, 0); g.lineTo(w, h / 2); g.lineTo(w / 2, 0); g.closePath(); g.fill(); g.beginPath(); g.moveTo(0, h); g.lineTo(0, h / 2); g.lineTo(w / 2, h); g.closePath(); g.fill();
      g.fillStyle = '#f6f3ea'; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w, h / 2); g.lineTo(w / 2, h); g.lineTo(0, h / 2); g.closePath(); g.fill();
      g.fillStyle = '#b8902e'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const L = [["L'EMPEREUR", 15], ['DES FRANÇAIS', 15], ['AU ' + n + (n === '1' ? 'er' : 'e'), 24], ['RÉGIMENT', 15], ["D'INFANTERIE", 14], [leg ? 'LÉGÈRE' : 'DE LIGNE', 15]];
      L.forEach(([t, z], i) => { g.font = '700 ' + z + 'px Georgia, serif'; g.fillText(t, w / 2, h / 2 + (i - 2.5) * 22); });
      g.strokeStyle = GOLD; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);                // the gold fringe
      g.strokeStyle = '#a8842c'; g.lineWidth = 2; g.beginPath(); for (let i = 6; i < w; i += 7) { g.moveTo(i, 0); g.lineTo(i, 11); g.moveTo(i, h); g.lineTo(i, h - 11); g.moveTo(w, i); g.lineTo(w - 11, i); } g.stroke();
    }) }
  };
  // the Hanoverians (owner, 21 December 2026; they carried the Austrian eagle): the white horse of Hanover on red, with
  // a gold border and scrolls, on the British staff and at the British size
  COLOUR_KIND.hn = { w: 1.6, h: 1.4, staff: 3.2, tex: () => canvasTex(288, 252, (g, w, h) => {
    g.fillStyle = '#b51f24'; g.fillRect(0, 0, w, h);
    g.strokeStyle = GOLD; g.lineWidth = 5; g.strokeRect(9, 9, w - 18, h - 18);
    for (const [x, y] of [[28, 28], [w - 28, 28], [28, h - 28], [w - 28, h - 28]]) { g.fillStyle = GOLD; g.beginPath(); g.arc(x, y, 8, 0, 6.3); g.fill(); g.fillStyle = '#b51f24'; g.beginPath(); g.arc(x, y, 3.5, 0, 6.3); g.fill(); }
    g.save(); g.translate(w / 2, h / 2 + 2); g.scale(1.12, 1.12); g.fillStyle = '#f6f3ea'; g.lineJoin = g.lineCap = 'round';
    const leg = (P, z) => { g.strokeStyle = '#f6f3ea'; g.lineWidth = z; g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
    g.beginPath(); g.moveTo(-50, 2); g.bezierCurveTo(-50, -20, -26, -22, -8, -16); g.bezierCurveTo(6, -14, 14, -26, 22, -42);   // the croup, the back, the crest
    g.bezierCurveTo(28, -54, 36, -58, 42, -58); g.lineTo(44, -66); g.lineTo(49, -57); g.lineTo(68, -40); g.lineTo(65, -32); g.lineTo(58, -32); g.lineTo(47, -39);   // the ears, the muzzle, the jaw
    g.bezierCurveTo(42, -24, 44, -10, 38, 4); g.bezierCurveTo(28, 16, 4, 10, -12, 14); g.bezierCurveTo(-26, 26, -50, 22, -50, 2); g.closePath(); g.fill();   // the chest, the belly, the thigh
    leg([[32, 0], [56, -4], [58, 14]], 8); leg([[28, 6], [48, 16], [40, 32]], 8);                // the forelegs, at the gallop
    leg([[-40, 12], [-52, 30], [-42, 46], [-32, 48]], 9); leg([[-30, 14], [-30, 32], [-14, 42], [-6, 46]], 9);   // the hind legs on the ground
    g.lineWidth = 9; g.beginPath(); g.moveTo(-48, -4); g.bezierCurveTo(-66, -26, -74, -6, -72, 18); g.stroke();   // the tail
    g.strokeStyle = '#c9c3b2'; g.lineWidth = 3; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(36 - i * 6, -52 + i * 8); g.lineTo(26 - i * 6, -44 + i * 9); g.stroke(); }   // the mane
    g.fillStyle = '#2a2420'; g.beginPath(); g.arc(51, -48, 1.8, 0, 6.3); g.fill();
    g.restore();
  }) };
  const staffGeo = {}, UNIT_COLOURS = new Map();
  function staffOf(kind) {
    if (staffGeo[kind]) return staffGeo[kind];
    const L = COLOUR_KIND[kind].staff, P = [piece(cyl(0.02, 0.022, L, 6), kind === 'fr' ? '#1f2f7a' : '#6e4a2a', 0, L / 2, 0)];
    if (kind === 'fr') P.push(piece(box(0.1, 0.05, 0.1), GOLD, 0, L + 0.03, 0), piece(new T3.OctahedronGeometry(0.07, 0).scale(1, 1.3, 0.8), GOLD, 0, L + 0.14, 0),
      piece(box(0.025, 0.12, 0.24), GOLD, 0, L + 0.2, 0, 0.5, 0, 0), piece(new T3.SphereGeometry(0.035, 6, 4), GOLD, 0.03, L + 0.26, 0));   // the eagle, wings half open
    else P.push(piece(new T3.OctahedronGeometry(0.06, 0).scale(0.6, 2.6, 0.3), GOLD, 0, L + 0.15, 0), piece(new T3.SphereGeometry(0.035, 6, 4), GOLD, 0, L, 0));
    return (staffGeo[kind] = merge(P));
  }
  function unitColour(u) {
    let c = UNIT_COLOURS.get(u); if (c) return c;
    const kind = DRILL.nation(u), K = COLOUR_KIND[kind];
    const g = new T3.PlaneGeometry(K.w, K.h, 10, 6); g.translate(K.w / 2, -K.h / 2, 0);
    const cloth = new T3.Mesh(g, new T3.MeshLambertMaterial({ map: K.tex(u), side: T3.DoubleSide }));
    cloth.userData.base = Float32Array.from(g.attributes.position.array); cloth.castShadow = true;
    const staff = new T3.Mesh(staffOf(kind), MAT); staff.castShadow = true;
    for (const m of [cloth, staff]) { m.matrixAutoUpdate = false; m.visible = false; scene.add(m); }
    c = { K, cloth, staff }; UNIT_COLOURS.set(u, c); return c;
  }
  // The staff held before the bearer's right shoulder, its foot at his belt (0.8 m), the cloth flying from its top.
  // (a modelled bearer: the staff stands in his right hand, _hold)
  const _hold = new T3.Vector3();
  function placeColour(C, b) {
    const K = C.K, base = _base.compose(_v.set(b.x, hgtFoot(b.x, b.y), b.y), _q.setFromAxisAngle(UPY, -b.h), _s), t = SIM_T;
    const a = MEM.get(b); _hold.set(0.25, 0.8, 0.18);
    if (a && a.skMus && a.skMusT === SIM_T) { _hold.set(SKIN_FIST[0], 0.37 + SKIN_FIST[1], SKIN_FIST[2]).applyMatrix4(a.skMus).applyMatrix4(_m4.copy(base).invert()); _hold.y -= 0.35; }
    C.staff.matrix.copy(base).multiply(_m4.makeTranslation(_hold.x, _hold.y, _hold.z)); C.staff.matrixWorldNeedsUpdate = true;
    C.cloth.matrix.copy(base).multiply(_m4.makeTranslation(_hold.x, _hold.y + K.staff - 0.06, _hold.z)).multiply(_m4.makeRotationY(Math.PI * 0.82 + 0.35 * Math.sin(t * 0.5)));
    C.cloth.matrixWorldNeedsUpdate = true;
    const P = C.cloth.geometry.attributes.position, B = C.cloth.userData.base, amp = 0.09 * K.w;
    for (let i = 0; i < P.count; i++) { const x = B[i * 3], y = B[i * 3 + 1], k = x / K.w; P.setZ(i, Math.sin(x * 5.5 - t * 4.5 + y * 1.5) * amp * k); P.setY(i, y - k * k * 0.08 * K.h); }
    P.needsUpdate = true; C.cloth.geometry.computeVertexNormals(); C.staff.visible = C.cloth.visible = true;
  }
  function placeFanion(f, c, a) {
    if (a.skMus && a.skMusT === SIM_T) _m5.copy(a.skMus);                       // a modelled sergeant: his musket's frame this frame
    else {
      const base = _base.compose(_v.set(c.x, hgtFoot(c.x, c.y), c.y), _q.setFromAxisAngle(UPY, -c.h), _s);
      _m4.compose(a.pv, a.pq, _s); _m5.multiplyMatrices(base, _m4);                 // the musket's frame: the cloth at its muzzle
    }
    f.matrixAutoUpdate = false; f.matrix.copy(_m5).multiply(_m4.makeTranslation(0, 1.82, 0)).multiply(_m4.makeRotationY(Math.PI / 2 + 0.6 * Math.sin(SIM_T * 0.7)));
    f.matrixWorldNeedsUpdate = true;
    const P = f.geometry.attributes.position, B = f.userData.base, t = SIM_T;
    for (let i = 0; i < P.count; i++) { const x = B[i * 3], y = B[i * 3 + 1], k = x / 0.62; P.setZ(i, Math.sin(x * 9 - t * 6.5 + y * 2) * 0.07 * k); P.setY(i, y - k * k * 0.05); }
    P.needsUpdate = true; f.geometry.computeVertexNormals(); f.visible = true;
  }

  // ---------- 6. Captain Le Jay (the web's golden ball) ----------
  const capG = new T3.Group();
  const capBall = new T3.Mesh(new T3.IcosahedronGeometry(0.42, 1), new T3.MeshLambertMaterial({ color: '#f6c945', emissive: '#a77a10', emissiveIntensity: 0.6, flatShading: true }));
  capBall.castShadow = true; capG.add(capBall);
  const ringCols = ['#1f3a78', '#ffffff', '#b3261e'], rings = ringCols.map((c, i) => { const r = new T3.Mesh(new T3.TorusGeometry(0.62, 0.05, 5, 24, 1.9), new T3.MeshBasicMaterial({ color: c })); r.rotation.x = Math.PI / 2; r.userData.o = i * 2.09; capG.add(r); return r; });
  scene.add(capG); capG.visible = false;

  // ---------- 7. Smoke, muzzle flashes, dust (sprites) ----------
  function radialTex(stops) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [o, s] of stops) gr.addColorStop(o, s); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; return t;
  }
  const TEX_SMOKE = radialTex([[0, 'rgba(255,255,255,1)'], [0.55, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']]);
  const TEX_FLASH = radialTex([[0, 'rgba(255,252,220,1)'], [0.3, 'rgba(255,196,70,.95)'], [1, 'rgba(240,90,20,0)']]);
  const sprites = [];
  function sprite(i) {
    if (!sprites[i]) { const s = new T3.Sprite(new T3.SpriteMaterial({ map: TEX_SMOKE, transparent: true, depthWrite: false })); s.renderOrder = 5; scene.add(s); sprites[i] = s; }
    return sprites[i];
  }
  const MAXPUFF = 900, PUFF_SEED = new WeakMap(), WIND = [0.55, 0.22], _pc = new T3.Color();   // wind for the eye only (m/s)
  const PUFFS = inst(merge([piece(ico(1, 0), '#ffffff')]), MAXPUFF, new T3.MeshLambertMaterial({ vertexColors: true, flatShading: true, transparent: true, opacity: 0.82, depthWrite: false }), false);
  PUFFS.setColorAt(0, _pc.setScalar(1)); PUFFS.renderOrder = 6;

  // ---------- 7b. Birds (owner 2026-12-01, view only): a few flocks wheeling over the map, flapping and gliding ----------
  const BIRD = '#3a342e', FLOCKS = 3, PER = 9, NB = FLOCKS * PER;
  function flatTris(tris, hex) {                                          // one-sided triangles, given both ways round
    const P = [], c = col(hex), C = [];
    for (const t of tris) for (const v of [t[0], t[1], t[2], t[0], t[2], t[1]]) { P.push(...v); C.push(c.r, c.g, c.b); }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
    return g;
  }
  // a slim body, a pointed head, a fanned tail; each wing a swept-back triangle (span about 0.75 m)
  const birdBody = inst(merge([piece(new T3.OctahedronGeometry(0.1, 0).scale(1.6, 0.45, 0.5), BIRD), piece(new T3.ConeGeometry(0.035, 0.1, 4), BIRD, 0.19, 0.01, 0, 0, 0, -Math.PI / 2),
    flatTris([[[-0.12, 0, 0], [-0.3, 0, 0.08], [-0.3, 0, -0.08]]], BIRD)]), NB, MAT, false);
  const wingL = inst(flatTris([[[0.06, 0, 0.02], [-0.1, 0, 0.02], [-0.16, 0, 0.38]]], BIRD), NB, MAT, false), wingR = inst(flatTris([[[0.06, 0, -0.02], [-0.16, 0, -0.38], [-0.1, 0, -0.02]]], BIRD), NB, MAT, false);
  birdBody.name = 'birds-body'; wingL.name = wingR.name = 'birds-wing';   // named: the floating check (tools/float-audit.js) leaves what flies alone
  let flocks = null, flocksFor = null;
  const _bm = new T3.Matrix4(), _wm = new T3.Matrix4(), _bq = new T3.Quaternion(), _be = new T3.Euler(), _bv = new T3.Vector3(), _bs = new T3.Vector3(1, 1, 1);
  function animBirds(t) {
    if (!gfx.birds || !world) { birdBody.count = wingL.count = wingR.count = 0; return; }
    if (flocksFor !== world.L) {
      const Rb = seeded(331); flocksFor = world.L;
      flocks = Array.from({ length: FLOCKS }, () => ({ cx: MAPW * (0.15 + 0.7 * Rb()), cz: MAPH * (0.15 + 0.7 * Rb()), r: 25 + Rb() * 35, h: 8 + Rb() * 6, w: (Rb() < 0.5 ? -1 : 1) * (0.16 + Rb() * 0.08), a: Rb() * 6.28,
        men: Array.from({ length: PER }, (_, i) => ({ b: -0.9 * Math.ceil(i / 2) + Rb() * 0.5, s: (i % 2 ? 1 : -1) * 0.8 * Math.ceil(i / 2) + Rb() * 0.5, u: (Rb() - 0.5) * 1.2, f: Rb() * 6.28 })) }));
    }
    let n = 0;
    for (const F of flocks) {
      const th = F.a + F.w * t, dx = -Math.sin(th) * Math.sign(F.w), dz = Math.cos(th) * Math.sign(F.w), cx = F.cx + F.r * Math.cos(th), cz = F.cz + F.r * Math.sin(th);
      const yaw = Math.atan2(-dz, dx), bank = 0.35 * Math.sign(F.w), cy = hgt(F.cx, F.cz) + F.h;
      for (const B of F.men) {
        const x = cx + dx * B.b - dz * B.s, z = cz + dz * B.b + dx * B.s, y = cy + B.u + 0.3 * Math.sin(t * 0.9 + B.f);
        const glide = Math.sin(t * 0.35 + B.f) > 0.4, flap = glide ? 0.12 : 0.65 * Math.sin(t * 11 + B.f);
        _bm.compose(_bv.set(x, y, z), _bq.setFromEuler(_be.set(bank, yaw, 0, 'YXZ')), _bs);
        birdBody.setMatrixAt(n, _bm);
        wingL.setMatrixAt(n, _wm.makeRotationX(-flap).premultiply(_bm)); wingR.setMatrixAt(n, _wm.makeRotationX(flap).premultiply(_bm));
        n++;
      }
    }
    birdBody.count = wingL.count = wingR.count = n;
    for (const m of [birdBody, wingL, wingR]) m.instanceMatrix.needsUpdate = true;
  }
  // ---------- 7c. The open world's beasts and mists (phase 2 of docs/OPEN_WORLD_IMMERSION.md, 3 December 2026) ----------
  // View only, in the open world (biome.js): beasts that live round the view and react to the column, and the mists.
  // Crows peck in the fields and the ducks and herons stand in the marsh; deer browse at the edges of the woods. When
  // the column comes near, the birds fly up and away and the deer bound off; they are let go far from the view and
  // others appear elsewhere (a few dozen at most, every kind one instanced mesh). Morning (and evening) mist lies over
  // the marsh, and in the forests of the Ardennes pale shafts of light fall between the trees. The beasts follow
  // Gràfics → Ocells (gfx.birds); the mist follows Aigua (gfx.water); the shafts follow Flora «Rica».
  const FAUNA = (() => {
    const W = '#ffffff', NBIRD = 60, NHERON = 12, NDEER = 16;
    const body = inst(merge([piece(new T3.OctahedronGeometry(0.1, 0).scale(1.6, 0.5, 0.55), W), piece(new T3.ConeGeometry(0.035, 0.1, 4), '#e0c060', 0.19, 0.01, 0, 0, 0, -Math.PI / 2),
      piece(new T3.OctahedronGeometry(0.05, 0), W, 0.13, 0.05, 0), flatTris([[[-0.12, 0, 0], [-0.3, 0, 0.08], [-0.3, 0, -0.08]]], W)]), NBIRD, MAT_TINT, false);
    const wl = inst(flatTris([[[0.06, 0, 0.02], [-0.1, 0, 0.02], [-0.16, 0, 0.38]]], W), NBIRD, MAT_TINT, false), wr = inst(flatTris([[[0.06, 0, -0.02], [-0.16, 0, -0.38], [-0.1, 0, -0.02]]], W), NBIRD, MAT_TINT, false);
    body.name = 'birds-fauna'; wl.name = wr.name = 'birds-fauna-wing';   // the crows and ducks fly up: left alone by the floating check
    const heron = inst(merge([piece(cyl(0.015, 0.015, 0.75, 4), '#8a7a5a', 0.02, 0.37, 0.05), piece(cyl(0.015, 0.015, 0.75, 4), '#8a7a5a', -0.02, 0.37, -0.05),
      piece(new T3.OctahedronGeometry(0.2, 0).scale(1.6, 0.8, 0.7), '#9aa3a8', 0, 0.85, 0, 0, 0, 0.35), piece(cyl(0.03, 0.04, 0.45, 4), '#c9cfd2', 0.26, 1.1, 0, 0, 0, -0.5),
      piece(new T3.OctahedronGeometry(0.06, 0).scale(1.3, 1, 1), '#e6e8e8', 0.38, 1.3, 0), piece(new T3.ConeGeometry(0.02, 0.2, 4), '#d9a032', 0.5, 1.29, 0, 0, 0, -Math.PI / 2)]), NHERON, MAT, true);
    const DC = '#8a5a36', deer = inst(merge([piece(box(1.0, 0.42, 0.34), DC, 0, 0.92, 0), piece(box(0.18, 0.16, 0.2), '#efe6d6', -0.52, 0.98, 0), piece(box(0.16, 0.42, 0.14), DC, 0.5, 1.2, 0, 0, 0, -0.45),
      piece(box(0.3, 0.16, 0.15), DC, 0.66, 1.42, 0), piece(box(0.05, 0.14, 0.05), '#5a3a22', 0.58, 1.56, 0.06), piece(box(0.05, 0.14, 0.05), '#5a3a22', 0.58, 1.56, -0.06),
      ...[[0.38, 0.11], [0.38, -0.11], [-0.38, 0.11], [-0.38, -0.11]].map(([x, z]) => piece(box(0.07, 0.72, 0.07), DC, x, 0.36, z))]), NDEER, MAT, true);
    const TINT = { crow: col('#2b2a2e'), duck: col('#7a6448'), heron: col('#a3abb0') }, SC = { crow: 1.25, duck: 1.35, heron: 2.7 };
    const FLUSH = { crow: 26, duck: 22, heron: 34, deer: 42 };
    const shaftTex = (() => { const c = document.createElement('canvas'); c.width = 16; c.height = 64; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 64);
      gr.addColorStop(0, 'rgba(255,240,200,0)'); gr.addColorStop(0.3, 'rgba(255,240,200,.9)'); gr.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, 16, 64);
      const h = g.createLinearGradient(0, 0, 16, 0); h.addColorStop(0, 'rgba(0,0,0,1)'); h.addColorStop(0.5, 'rgba(0,0,0,0)'); h.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = h; g.fillRect(0, 0, 16, 64);
      const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; return t; })();
    const mistMat = new T3.MeshBasicMaterial({ map: TEX_SMOKE, color: '#eef0ec', transparent: true, opacity: 0, depthWrite: false, fog: false });
    const shaftMat = new T3.MeshBasicMaterial({ map: shaftTex, transparent: true, opacity: 0.1, depthWrite: false, blending: T3.AdditiveBlending, side: T3.DoubleSide });
    const mistG = new T3.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), shaftG = new T3.PlaneGeometry(1, 1).translate(0, 0.5, 0);
    const mist = inst(mistG, 90, mistMat, false), shafts = inst(shaftG, 60, shaftMat, false); mist.renderOrder = shafts.renderOrder = 7; mist.receiveShadow = shafts.receiveShadow = false;
    let S = null, next = 0;
    const _m = new T3.Matrix4(), _w = new T3.Matrix4(), _q2 = new T3.Quaternion(), _e2 = new T3.Euler(), _v2 = new T3.Vector3(), _s2 = new T3.Vector3();
    function reset() {
      const BIO = window.V3D_BIOMES, R = seeded(509);
      S = { L: world.L, list: [], R, mist: BIO.sample('marsh', 70, R, 0.55).map(([x, y]) => ({ x, y, s: 16 + R() * 22, h: 0.6 + R() * 1.8, ph: R() * 6.28 })),
        shafts: world.trees.filter(t => t.w && BIO.at(t.x, t.y) === BIO.IDX.ardennes && R() < 0.04).slice(0, 400).map(t => ({ x: t.x + (R() - 0.5) * 4, y: t.y + (R() - 0.5) * 4, w: 1.2 + R() * 1.6, h: 9 + R() * 6, ph: R() * 6.28 })) };
    }
    const edgeOfWood = (x, y) => { let near = false; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const L = world.trunkCells.get((Math.floor(x / 4) + i) + ',' + (Math.floor(y / 4) + j)); if (!L) continue;
      for (const t of L) { const d = Math.hypot(t.x - x, t.y - y); if (d < 4) return false; if (d < 11) near = true; } } return near; };
    function spawn(cx, cz, col) {
      const BIO = window.V3D_BIOMES, R = S.R;
      for (let tries = 0; tries < 6; tries++) {
        const a = R() * 6.28, d = 50 + R() * 130, x = cx + Math.cos(a) * d, y = cz + Math.sin(a) * d;
        if (x < 0 || y < 0 || x > MAPW || y > MAPH || (col && Math.hypot(col.x - x, col.y - y) < 60)) continue;
        const b = BIO.NAMES[BIO.at(x, y)], add = (k, n, sp) => { for (let i = 0; i < n; i++) S.list.push({ k, x: x + (R() - 0.5) * sp, y: y + (R() - 0.5) * sp, h: R() * 6.28, st: 0, t: R() * 9, z: 0, vx: 0, vy: 0, ph: R() * 6.28 }); };
        if (edgeOfWood(x, y)) { if (b === 'ardennes' || b === 'bocage' || R() < 0.4) add('deer', 1 + Math.floor(R() * 3), 6); return; }
        if (b === 'marsh') { if (R() < 0.35) add('heron', 1, 0); else add('duck', 3 + Math.floor(R() * 4), 3); return; }
        if (world.trunkCells.get(Math.floor(x / 4) + ',' + Math.floor(y / 4))) continue;
        add('crow', 4 + Math.floor(R() * 5), 7); return;
      }
    }
    function tick(t, dt) {
      const on = gfx.birds && world && world.L.world && window.V3D_BIOMES && V3D_BIOMES.active();
      if (!on || LES) { body.count = wl.count = wr.count = heron.count = deer.count = mist.count = shafts.count = 0; S = null; return; }
      if (!S || S.L !== world.L) reset();
      const cx = VIEW_T.x, cz = VIEW_T.z, col = co.members.length ? unitCentre() : null;
      if (t > next) { next = t + 1.2; if (S.list.length < 46) spawn(cx, cz, col); }
      S.list = S.list.filter(c => Math.hypot(c.x - cx, c.y - cz) < 240 && c.st < 2);
      let nb = 0, nh = 0, nd = 0;
      for (const c of S.list) {
        const bird = c.k !== 'deer';
        if (!c.st && col && Math.hypot(col.x - c.x, col.y - c.y) < FLUSH[c.k]) {   // the column is near: away they go
          const a = Math.atan2(c.y - col.y, c.x - col.x) + (Math.random() - 0.5) * 0.8, v = bird ? (c.k === 'heron' ? 5 : 8) : 7;
          c.st = 1; c.t = 0; c.vx = Math.cos(a) * v; c.vy = Math.sin(a) * v; c.h = a;
        }
        let y0 = hgt(c.x, c.y), pitch = 0, flap = 0;
        if (c.st) { c.t += dt; c.x += c.vx * dt; c.y += c.vy * dt;
          if (bird) { c.z = Math.min(16, c.z + dt * (c.k === 'heron' ? 2 : 4)); flap = 0.7 * Math.sin(t * (c.k === 'heron' ? 6 : 13) + c.ph); }
          else c.z = Math.abs(Math.sin(c.t * 7 + c.ph)) * 0.55;
          if (c.t > (bird ? 9 : 7)) c.st = 2;
        } else { c.t += dt;
          if (c.k === 'crow' && Math.sin(c.t * 2.3 + c.ph) > 0.3) pitch = 0.5;                     // pecking
          if (c.k === 'crow' && Math.sin(c.t * 0.21 + c.ph) > 0.97) c.h += dt * 2;
          if (c.k === 'duck') c.z = 0.03 * Math.sin(c.t * 1.7 + c.ph);
          if (c.k === 'deer') pitch = Math.sin(c.t * 0.3 + c.ph) > 0 ? 0.42 : 0;                    // browsing
        }
        if (c.k === 'heron' && !c.st) { if (nh >= NHERON) continue; heron.setMatrixAt(nh++, _m.compose(_v2.set(c.x, y0, c.y), _q2.setFromAxisAngle(UPY, -c.h), _s2.set(1, 1, 1))); continue; }
        if (c.k === 'deer') { if (nd >= NDEER) continue; deer.setMatrixAt(nd++, _m.compose(_v2.set(c.x, y0 + c.z, c.y), _q2.setFromEuler(_e2.set(0, -c.h, -pitch, 'YXZ')), _s2.set(1, 1, 1))); continue; }
        if (nb >= NBIRD) continue;
        const sc = SC[c.k], fold = c.st ? 0 : 1.35;
        _m.compose(_v2.set(c.x, y0 + 0.12 * sc + c.z, c.y), _q2.setFromEuler(_e2.set(0, -c.h, -pitch, 'YXZ')), _s2.set(sc, sc, sc));
        body.setMatrixAt(nb, _m); wl.setMatrixAt(nb, _w.makeRotationX(-flap - fold).premultiply(_m)); wr.setMatrixAt(nb, _w.makeRotationX(flap + fold).premultiply(_m));
        for (const m of [body, wl, wr]) m.setColorAt(nb, TINT[c.k]);
        nb++;
      }
      body.count = wl.count = wr.count = nb; heron.count = nh; deer.count = nd;
      for (const m of [body, wl, wr, heron, deer]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
      // the mist: thick at dawn, gone by late morning, back at dusk (the hour of the day, todTick)
      const h = todH, md = h == null ? 0 : h < 4 ? 0.55 : h < 8.5 ? 1 : h < 11 ? (11 - h) / 2.5 : h > 21 ? 0.6 : h > 19 ? (h - 19) / 3.3 : 0;
      let nm = 0;
      if (gfx.water && md > 0.01) for (const M of S.mist) { if (Math.hypot(M.x - cx, M.y - cz) > 320 || nm >= 90) continue;
        mist.setMatrixAt(nm++, _m.compose(_v2.set(M.x + 3 * Math.sin(t * 0.05 + M.ph), hgt(M.x, M.y) + M.h, M.y + 2 * Math.cos(t * 0.04 + M.ph)), _q2.identity(), _s2.set(M.s * 1.6, 1, M.s))); }
      mist.count = nm; mistMat.opacity = 0.32 * md; mist.instanceMatrix.needsUpdate = true;
      let ns = 0; const yaw = Math.atan2(cam3.position.x - cx, cam3.position.z - cz), lean = Math.atan2(SUN_DIR.x, SUN_DIR.y) * 0.25;
      if (gfx.flora === 'rich' && h != null && h > 6 && h < 19) for (const L of S.shafts) { if (ns >= 60 || Math.hypot(L.x - cx, L.y - cz) > 160) continue;
        shafts.setMatrixAt(ns++, _m.compose(_v2.set(L.x, hgt(L.x, L.y), L.y), _q2.setFromEuler(_e2.set(0, yaw, lean, 'YXZ')), _s2.set(L.w * (0.85 + 0.15 * Math.sin(t * 0.3 + L.ph)), L.h, 1))); }
      shafts.count = ns; shafts.instanceMatrix.needsUpdate = true;
    }
    return { tick };
  })();
  const capGlow = new T3.Sprite(new T3.SpriteMaterial({ map: TEX_FLASH, transparent: true, depthWrite: false, blending: T3.AdditiveBlending, opacity: 0.55 }));
  capG.add(capGlow); capGlow.scale.set(2.6, 2.6, 1);

  // ---------- 8. The level: ground texture painted from the web map items, and the props in 3D ----------
  const PAD = 40; let GPX = 12;                 // ground texture: 40 m of country around the map, 12 px per metre (fewer on a large map: see buildWorld)
  let OVPX = 6;                                 // overlay texture (orders' marks): px per metre (fewer on a large map)
  const TILE_G = 128, TPX = 8, TILE_NEAR = 80, TILE_FAR = 190; let SEE_FAR = 430;   // a large map: ground tiles, their fine texture (px per metre), when a tile takes it and lets it go; trees and houses drawn within SEE_FAR
  let world = null, builtFor = null;
  // Ground height, for the eye only: a gentle swell inside the map (±0.5 m) and hills rising outside it.
  // A level may raise mounds (level.mounds: [{x, y, r, h}], e.g. the tumulus of Middelwinden); for the eye only too.
  let MAPW = 100, MAPH = 100, MOUNDS = [], OPEN = 0, RELIEF = null, MGRID = null; const GPAD = 110;
  // the open world (campaign/c1-world.js): its relief grid (the swell, the valleys, the Ardennes plateau, 20 m cells,
  // read bilinearly) and, for its many hills, a grid of 100 m cells listing the hills that reach each one
  function moundGrid(list) {
    if (list.length < 24) return null; const G = new Map();
    for (const m of list) for (let i = Math.floor((m.x - m.r) / 100); i <= Math.floor((m.x + m.r) / 100); i++) for (let j = Math.floor((m.y - m.r) / 100); j <= Math.floor((m.y + m.r) / 100); j++) { const k = i * 4096 + j; if (!G.has(k)) G.set(k, []); G.get(k).push(m); }
    return G;
  }
  const NOMOUNDS = [];
  function relief(x, z) {
    const R = RELIEF, u = Math.max(0, Math.min(R.nx - 1.001, x / R.c)), v = Math.max(0, Math.min(R.ny - 1.001, z / R.c)), i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, g = R.g, n = R.nx;
    return (g[j * n + i] * (1 - fu) + g[j * n + i + 1] * fu) * (1 - fv) + (g[(j + 1) * n + i] * (1 - fu) + g[(j + 1) * n + i + 1] * fu) * fv;
  }
  // The open world's height is baked once per level (terrain.js, V3D_RELIEF.bake: the Ardennes' relief, the plateaus
  // of the towns and stops, the roads' gentle beds); outside the bake, and on every other level, it is computed here.
  let BAKE = null;
  // A tutorial lesson drawn at its place in the depot (lessons3d.js, owner 15 December 2026): the depot's world is built
  // in its own coordinates (hgtW) inside a group shifted by LES (ox, h0, oy), and the lesson's men, marks and camera keep
  // the web's coordinates, whose ground is hgt. WSTAT > 0 while the world is being built or streamed: hgt is then the
  // world's, as every builder expects.
  let LES = null, WSTAT = 0, ROOM = null;
  function hgt(x, z) { return LES && !WSTAT ? hgtW(x + LES.ox, z + LES.oy) - LES.h0 : hgtW(x, z); }
  function hgtW(x, z) {
    if (ROOM && !WSTAT && x > ROOM.x0 && x < ROOM.x1 && z > ROOM.y0 && z < ROOM.y1) return ROOM.h;   // the room of a house entered alone (stages.js), built above the house
    if (BAKE) { const b = BAKE.at(x, z); if (b !== null) return b; }
    let h = 0.42 * Math.sin(x * 0.09 + 1.3) * Math.sin(z * 0.11 + 0.4) + 0.25 * Math.sin(x * 0.043 - z * 0.061 + 2);
    for (const m of MGRID ? MGRID.get(Math.floor(x / 100) * 4096 + Math.floor(z / 100)) || NOMOUNDS : MOUNDS) { const d = Math.hypot(x - m.x, z - m.y); if (d < m.r) { const k = 1 - d / m.r; h += m.h * k * k * (3 - 2 * k); } }
    if (RELIEF) h += relief(x, z);
    const d = Math.max(0, -x, x - MAPW, -z, z - MAPH) - OPEN;          // an open map (level.open, the walks) keeps the hills far off
    if (d > 0) { const k = Math.min(1, d / 30), s = k * k * (3 - 2 * k); h += s * (5 + 3 * Math.sin(x * 0.05 + 0.7) * Math.cos(z * 0.06)); }
    return h;
  }
  // The walking surface (owner, 16 December 2026: «els peus submergits al camí, passa a tot arreu»): the roads' ribbons
  // (roads3d.js), their setts and the fortresses' paved decks and bridges (fortify3d.js) lie a few centimetres above the
  // ground, and the ribbons write no depth, so a man stood at hgt had his feet drawn under them. Those builders record
  // here how far their surface stands above hgt, in half-metre cells (each write also fills its eight neighbours, so the
  // gaps between a ribbon's vertices are covered); the men, the civilians, their shadows and the wagon stand on
  // hgtFoot. View only: the web game's positions are untouched. Emptied with each new world.
  const SURF = new Map(), SURF_C = 0.5, surfKey = (i, j) => (i + 32768) * 65536 + (j + 32768);
  function surfPut(x, z, lift) {
    if (!(lift > 0.004)) return; lift = Math.min(lift, 6);
    const i0 = Math.round(x / SURF_C), j0 = Math.round(z / SURF_C);
    for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) { const k = surfKey(i, j), v = SURF.get(k); if (v === undefined || lift > v) SURF.set(k, lift); }
  }
  const surfAt = (x, z) => SURF.size ? SURF.get(surfKey(Math.round(x / SURF_C), Math.round(z / SURF_C))) || 0 : 0;
  function hgtFoot(x, z) { return hgt(x, z) + (LES && !WSTAT ? surfAt(x + LES.ox, z + LES.oy) : surfAt(x, z)); }
  // Kit for country.js (the props and the country round the map, built at load time; filled in by that file).
  const KIT = window.V3D_KIT = { room: r => { ROOM = r; }, clear: CLEAR_API, surf: (x, z, y) => surfPut(x, z, y - hgtW(x, z)), ANIM, SKY, skyColor, hemi, T3, piece, merge, box, cyl, col, MAT, hgt: (x, z) => hgtW(x, z),
    // the 3D canvas's box without a layout read (19 December 2026): it is fixed at the window's top left, as large as the
    // game's canvas, and the labels that asked getBoundingClientRect every frame forced the page's layout each time
    viewRect: () => { const W = canvas.width, H = canvas.height; return { left: 0, top: 0, width: W, height: H, right: W, bottom: H }; },
    seeded: (s) => seeded(s), paint: null, build: null, farTrees: null };
  function rectOf(poly) {                                                     // an oriented rectangle round a polygon, along its first edge
    const a = Math.atan2(poly[1][1] - poly[0][1], poly[1][0] - poly[0][0]), c = Math.cos(a), s = Math.sin(a);
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const [x, y] of poly) { const u = x * c + y * s, v = -x * s + y * c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const uc = (u0 + u1) / 2, vc = (v0 + v1) / 2;
    return { x: uc * c - vc * s, y: uc * s + vc * c, w: u1 - u0, h: v1 - v0, rot: a };
  }
  function buildCountry(L, items, root) { if (KIT.build) KIT.build(L, items, root); if (KIT.live) KIT.live(L, root); }

  // Small things on the grass (owner 2026-12-01): tufts in clumps, stones and patches of wild flowers. They go only
  // where the painted ground is grass (read from the ground texture, so never on roads, water, fields, the square or
  // the earth round the houses), cast no shadow and are drawn as instances: a few draw calls for the whole map.
  // Menú → Configuració → Gràfics → Detall: Baix hides them.
  function bladeGeo() {
    const P = [], C = [], base = col('#5f8f36'), tip = col('#b4d46a');
    for (let k = 0; k < 4; k++) {
      const a = k * 1.571 + 0.4, ca = Math.cos(a), sa = Math.sin(a), h = 0.18 + 0.05 * (k % 3), lean = 0.09;
      const v = [[0.03 * ca - 0.06 * sa, 0, 0.03 * sa + 0.06 * ca], [0.03 * ca + 0.06 * sa, 0, 0.03 * sa - 0.06 * ca], [(0.03 + lean) * ca, h, (0.03 + lean) * sa]];
      for (const tri of [[0, 1, 2], [1, 0, 2]]) for (const i of tri) { P.push(...v[i]); const c = i === 2 ? tip : base; C.push(c.r, c.g, c.b); }
    }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
    return g;
  }
  // The tufts and flowers write no depth, so the outline pass leaves them alone (their blades are thinner than its
  // line); they are drawn after the solid things, against whose depth they are still tested.
  const CL_TINT = windy(Object.assign(MAT_TINT.clone(), { depthWrite: false }), 0.18), CL_MAT = windy(Object.assign(MAT.clone(), { depthWrite: false }), 0.18);
  // The ground's kinds (3 December 2026, item 6 of the owner's visual list; Flora «Rica», gfx.flora 'rich'): a map of
  // metre cells says where the floor of a wood is (and its edge), where the verges of the roads and the banks of the
  // water are; the meadow is the rest. Each kind has its own plants: ferns, toadstools and mossy stones in the woods,
  // foxgloves at their edges and on the banks, tall grass and cow parsley on the verges, more stones by the roads,
  // and in the meadow the tufts and flower patches of before with some tall grass. «Simple» ('plain') keeps the
  // tufts, flowers and stones of before, in the same places.
  function groundKinds(L, items, trees, X0, Y0, W, H) {
    const cv = document.createElement('canvas'); cv.width = Math.ceil(W); cv.height = Math.ceil(H);
    const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height);
    g.setTransform(1, 0, 0, 1, -X0, -Y0); g.globalCompositeOperation = 'lighter';
    for (const t of trees) {                                                    // red: the woods, strong inside, weak at the edge
      const r = t.r * 2.4 + 1.5, gr = g.createRadialGradient(t.x, t.y, 0, t.x, t.y, r);
      gr.addColorStop(0, 'rgba(255,0,0,.55)'); gr.addColorStop(1, 'rgba(255,0,0,0)'); g.fillStyle = gr; g.fillRect(t.x - r, t.y - r, 2 * r, 2 * r);
    }
    g.lineCap = g.lineJoin = 'round';
    for (const it of items) if (it._k === 'road') {                             // green: the verges
      const [pts, o = {}] = it._a, w = o.width || { main: 5, lane: 3.5, track: 3, path: 1 }[o.kind || 'lane'], line = o.smooth === false ? pts : MapKit.smooth(pts);
      g.beginPath(); line.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.strokeStyle = '#00ff00'; g.lineWidth = w + 5; g.stroke();
    }
    g.strokeStyle = '#0000ff';                                                  // blue: the banks
    for (const it of items) if (it._k === 'river' && it.line) { const l = it.line.map(p => Array.isArray(p) ? p : [p.x, p.y]); g.beginPath(); l.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.lineWidth = (it.width || 3) + 7; g.stroke(); }
    for (const it of items) if (it._k === 'pond' && it._a && it._a[0]) { g.beginPath(); it._a[0].forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.lineWidth = 7; g.stroke(); }
    const px = g.getImageData(0, 0, cv.width, cv.height).data, cw = cv.width, ch = cv.height;
    // 'wood', 'edge' (of a wood), 'verge', 'bank' or 'meadow'
    return (x, y) => { const i = Math.floor(x - X0), j = Math.floor(y - Y0); if (i < 0 || j < 0 || i >= cw || j >= ch) return 'meadow';
      const k = (j * cw + i) * 4, w = px[k]; return px[k + 2] > 100 ? 'bank' : px[k + 1] > 100 ? 'verge' : w > 150 ? 'wood' : w > 45 ? 'edge' : 'meadow'; };
  }
  // a clump of reeds and bulrushes (the marsh and the valleys' banks of the open world): thin blades and a few brown
  // heads, tinted by the region (biome.js); made for each tile (a tile's geometries are freed with it)
  function reedGeo() {
    const R = seeded(401), P = [];
    for (let i = 0; i < 9; i++) { const h = 0.8 + R() * 0.9, a = R() * 6.28, d = R() * 0.3, lx = (R() - 0.5) * 0.3, lz = (R() - 0.5) * 0.3;
      P.push(piece(new T3.ConeGeometry(0.03, h, 3), R() < 0.5 ? '#a9b468' : '#c0b974', Math.cos(a) * d, h / 2, Math.sin(a) * d, lx, R() * 6.28, lz));
      if (i % 3 === 0) P.push(piece(cyl(0.04, 0.04, 0.18, 5), '#86583a', Math.cos(a) * d - lz * h * 0.45, h * 0.9, Math.sin(a) * d + lx * h * 0.45)); }
    return merge(P);
  }
  // rc / ppm: the part of the ground the canvas gcv covers (see paintGround); a tile of a large map adds its own groups
  // (into: { grass, stones }) and keeps them, to drop them when it is let go; dens thins the tufts.
  function buildClutter(L, gcv, root, items, trees, rc, ppm, into, dens = 1) {
    rc = rc || { x0: -PAD, y0: -PAD, w: L.w + 2 * PAD, h: L.h + 2 * PAD }; ppm = ppm || GPX;
    if (!into) { clutter = { grass: new T3.Group(), stones: new T3.Group() }; clutter.grass.visible = gfx.grass; clutter.stones.visible = gfx.stones; root.add(clutter.grass, clutter.stones); }
    const grp0 = into || clutter;
    const gr0 = L.world && window.V3D_BIOMES && V3D_BIOMES.active() ? 10 : 22;   // the open world's olive grass of the marsh is grass too (biome.js)
    const SC = 2, sw = Math.round(gcv.width / ppm * SC), sh = Math.round(gcv.height / ppm * SC), sm = document.createElement('canvas');
    sm.width = sw; sm.height = sh; const sg = sm.getContext('2d'); sg.drawImage(gcv, 0, 0, sw, sh);
    const px = sg.getImageData(0, 0, sw, sh).data;
    const HO = window.V3D_HOUSES, MW = (L.mills || []).filter(m => m.k !== 'water' && m.x > rc.x0 - 6 && m.x < rc.x0 + rc.w + 6 && m.y > rc.y0 - 6 && m.y < rc.y0 + rc.h + 6);
    const walled = (x, y) => !!(L.world && HO && HO.occupied && HO.occupied(x, y, 0.4)) || MW.some(m => (m.x - x) * (m.x - x) + (m.y - y) * (m.y - y) < 20);   // no plant or stone inside a building's walls (houses3d.js) or under a windmill's trestle
    const grass = (x, y) => { const i = (Math.floor((y - rc.y0) * SC) * sw + Math.floor((x - rc.x0) * SC)) * 4; if (x < rc.x0 || y < rc.y0 || x >= rc.x0 + rc.w || i < 0 || i >= px.length) return false;
      const r = px[i], g = px[i + 1], b = px[i + 2]; return g > r + gr0 && g > b + 55 && g > 95 && g < 215 && !walled(x, y) && !(L.world && window.V3D_WATER && V3D_WATER.inChannel(x, y)); };   // not in a sunk river channel (water3d.js, when present)
    const sd = Math.abs(Math.round((rc.x0 + PAD) * 3 + (rc.y0 + PAD) * 5));   // 0 for the whole map, as before; each tile of a large map its own
    const R = seeded(211 + sd), X0 = rc.x0, Y0 = rc.y0, W = rc.w, H = rc.h, area = W * H * dens, M4 = new T3.Matrix4(), Q = new T3.Quaternion(), E = new T3.Euler(), S = new T3.Vector3(), V = new T3.Vector3(), C = new T3.Color();
    const FLO = KIT.flora, rich = gfx.flora !== 'plain' && !!FLO, RZ = seeded(223 + sd), kind = rich ? groundKinds(L, items, trees, X0, Y0, W, H) : () => 'meadow', PL = rich ? FLO.plants() : null;
    // Frustum culling (2026-12-02): each kind may be cut into square tiles of TILE metres, one instanced mesh per tile
    // with its own bounds, so that the tiles out of the view are skipped. The benchmark (docs/WEB3D_PERFORMANCE.md)
    // found the extra draw calls cost more than the culling saves, so by default each kind stays one mesh (bounds over
    // the whole map, always drawn); «?tile» in the address turns the 48 m tiles on for further tests. make() collects
    // the instances, done() builds the meshes. The wind moves a blade by a few centimetres, inside the bounds' margin.
    const TILE = /[?&]tile\b/.test(location.search) ? 48 : 1e6, TW = Math.ceil(W / TILE), sets = [];
    const make = (geo, mat, n, grp = grp0.grass) => { const m = { count: 0, M: [], C: [], setMatrixAt(i, M4) { this.M[i] = M4.clone(); }, setColorAt(i, c) { this.C[i] = c.clone(); },
      done() { const T = new Map();
        for (let i = 0; i < this.count; i++) { const e = this.M[i].elements, k = Math.floor((e[12] - X0) / TILE) + TW * Math.floor((e[14] - Y0) / TILE); (T.get(k) || T.set(k, []).get(k)).push(i); }
        for (const ids of T.values()) { const q = new T3.InstancedMesh(geo, mat, window.V3D_PERF ? V3D_PERF.capacity(ids.length) : ids.length); q.count = ids.length; q.renderOrder = mat.depthWrite ? 0 : 1; q.castShadow = false; q.receiveShadow = true;
          ids.forEach((i, j) => { q.setMatrixAt(j, this.M[i]); if (this.C[i]) q.setColorAt(j, this.C[i]); });
          q.computeBoundingSphere(); q.boundingSphere.radius += 0.5; grp.add(q); } } };
      sets.push(m); return m; };
    // On the near ground in smaller facets (terrain.js fine(), with the relief) the drawn ground is a plane across each
    // 2.3 m facet, which on a convex rim (a plateau's edge, a glacis) lies below hgt by about how far hgt stands above
    // the mean of its neighbours 1.15 m off, plus the facets' few centimetres of jitter: the foot is set down by that
    // much, so that nothing stands above the ground the player sees (a buried foot is not seen).
    const FINE = !!into && gfx.ground !== 'plain' && !!window.V3D_RELIEF && !!BAKE, e1 = 1.15;   // (the streamed tiles only, as tileLoad2)
    const foot = (x, y) => { const h = hgt(x, y); if (!FINE) return h;
      const hx0 = hgt(x - e1, y), hx1 = hgt(x + e1, y), hz0 = hgt(x, y - e1), hz1 = hgt(x, y + e1), c = h - (hx0 + hx1 + hz0 + hz1) / 4;
      const sl = Math.max(Math.abs(hx1 - hx0), Math.abs(hz1 - hz0)) / (2 * e1);   // (17 December 2026) on a steep bank the facets' jitter leaves a tuft 0.2 m up
      const e2 = 2.3, c2 = h - (hgt(x + e2, y) + hgt(x - e2, y) + hgt(x, y + e2) + hgt(x, y - e2)) / 4;   // (17 December 2026) a bump wider than a facet
      return h - Math.max(0, c * 1.2, c2 * 0.9) - 0.04 - (sl > 0.15 ? Math.min(0.3, 0.5 * sl) : 0); };
    const put = (m, x, y, sx, sy, sz, ry, rx = 0, dy = 0) => { M4.compose(V.set(x, foot(x, y) + dy, y), Q.setFromEuler(E.set(rx, ry, 0)), S.set(sx, sy, sz)); m.setMatrixAt(m.count++, M4); };
    // tufts: clumps of 2 to 6 (rich: tall grass on the verges and banks and now and then in the meadow, ferns in the woods)
    const BIO = L.world && rich && window.V3D_BIOMES && V3D_BIOMES.active() ? V3D_BIOMES : null, BI = BIO ? BIO.IDX : {};   // the open world's regions (biome.js)
    const NT = Math.min(20000, Math.round(area / 3)), tufts = make(bladeGeo(), CL_TINT, NT);
    const tall = rich ? make(PL.tall, CL_TINT, Math.round(NT * 0.5)) : null, ferns = rich ? make(PL.fern, CL_TINT, Math.round(NT * (BIO ? 0.5 : 0.3))) : null;
    // the open world's regions (biome.js): reeds and bulrushes in the marsh, ferns in the Ardennes, each region's tint
    const reeds = BIO ? make(reedGeo(), CL_TINT, Math.round(NT * 0.4)) : null;
    // v4 ground: the tufts, the tall grass and the bracken gather in groups where a patchiness field is high (terrain.js,
    // V3D_FIELDS.patch), with fewer and larger clumps; the same number of tufts in all
    const PF = gfx.ground !== 'plain' && window.V3D_FIELDS ? V3D_FIELDS.patch : null;
    for (let tries = 0, nt = 0; nt < NT - 6 && tries < NT * (PF ? 20 : 6); tries++) {   // (v4 ground: more tries, as the patches turn most away)
      const cx = X0 + R() * W, cy = Y0 + R() * H; if (!grass(cx, cy)) continue;
      const pk = PF ? PF(cx, cy) : 0; if (PF && RZ() > 0.12 + 0.88 * pk) continue;
      const z = kind(cx, cy), u = RZ(); let alt = !rich ? null : (z === 'wood' && u < 0.6) || (z === 'edge' && u < 0.3) ? ferns : (z === 'verge' && u < 0.65) || (z === 'bank' && u < 0.75) || (z === 'meadow' && u < 0.16) ? tall : null;
      const bi = BIO ? BIO.at(cx, cy, RZ()) : 0, tt = BIO ? BIO.TUFT[bi] : null;
      if (BIO) { const v = RZ();
        if (bi === BI.marsh && z !== 'wood') alt = v < (z === 'bank' ? 0.8 : 0.45) ? reeds : v < 0.75 ? tall : alt;
        else if (bi === BI.ardennes && (z === 'meadow' || z === 'edge') && v < 0.35) alt = ferns;
        else if (bi === BI.valley && z === 'bank' && v < 0.5) alt = reeds; }
      const spread = PF ? 1.2 + 1.6 * pk : 1.2;
      for (let k = 3 + Math.floor(R() * 6) + (PF ? Math.round(pk * 7) : 0); k > 0; k--) {
        const x = cx + (R() - 0.5) * spread, y = cy + (R() - 0.5) * spread; if (!grass(x, y)) continue;
        const s = 0.8 + R() * 0.7, sy = s * (0.8 + R() * 0.5), ry = R() * 6.28, c0 = 0.88 + R() * 0.22, c1 = 0.9 + R() * 0.15, c2 = 0.75 + R() * 0.2;
        const m = alt || tufts; nt++;
        if (m === ferns) put(m, x, y, s * 0.9, s * (0.8 + RZ() * 0.4), s * 0.9, ry); else if (m === reeds) put(m, x, y, s * 0.8, s * (0.85 + RZ() * 0.5), s * 0.8, ry); else put(m, x, y, s, sy, s, ry);
        m.setColorAt(m.count - 1, tt ? C.setRGB(c0 * tt[0], c1 * tt[1], c2 * tt[2]) : C.setRGB(c0, c1, c2));
      }
    }
    // stones: alone or in twos and threes, half sunk (rich: mossy stones in the woods, more and smaller by the roads)
    const NS = Math.round(area / 140), stones = make(rich ? PL.rock : merge([piece(ico(1, 0), '#ffffff')]), MAT_TINT, NS * 3, grp0.stones);   // rich: the kit's rock (0.5 m round, its colours baked in)
    const mossy = rich ? make(PL.moss, MAT_TINT, NS, grp0.stones) : null;
    for (let n = 0, tries = 0; n < NS && tries < NS * 20; tries++) {
      const cx = X0 + R() * W, cy = Y0 + R() * H; if (!grass(cx, cy)) continue; n++;
      const z = kind(cx, cy), wood = rich && (z === 'wood' || (z === 'edge' && RZ() < 0.4) || (BIO && BIO.at(cx, cy) === BI.ardennes && RZ() < 0.55));   // the Ardennes: mossy rocks in the open too
      for (let k = 1 + Math.floor(R() * R() * 3); k > 0; k--) {
        const x = cx + (R() - 0.5) * 0.9, y = cy + (R() - 0.5) * 0.9, s = 0.12 + R() * R() * 0.35, a = s * (1 + R() * 0.5), b = s * (0.5 + R() * 0.3), ry = R() * 6.28, rx = (R() - 0.5) * 0.4, g = 0.55 + R() * 0.2;
        if (wood) { const f = 2 * (1.6 + RZ() * 0.8); put(mossy, x, y, a * f, s * f, s * f, ry, rx * 0.5, -0.04 * f); mossy.setColorAt(mossy.count - 1, C.setRGB(0.85 + g * 0.25, 0.85 + g * 0.25, 0.85 + g * 0.25)); continue; }
        if (rich) { put(stones, x, y, a * 2, s * 2, s * 2, ry, rx * 0.5, -0.02); stones.setColorAt(stones.count - 1, C.setRGB(0.82 + g * 0.25, 0.82 + g * 0.25, 0.82 + g * 0.24)); continue; }
        put(stones, x, y, a, b, s, ry, rx, -0.03); stones.setColorAt(stones.count - 1, C.setRGB(g, g * 0.97, g * 0.9));
      }
    }
    if (BIO && PL.bush) {                                                        // the open world's woods (visual audit, 3 December 2026): bushes
      const NB = Math.round(area / 55), bush = make(PL.bush, MAT_TINT, NB, grp0.stones), logs = make(PL.log, MAT_TINT, Math.round(NB / 6), grp0.stones);   // at the edges and under the trees, fallen logs
      for (let n = 0, tries = 0; n < NB && tries < NB * 25; tries++) {
        const x = X0 + RZ() * W, y = Y0 + RZ() * H, z = kind(x, y); if (z !== 'edge' && z !== 'wood') continue;
        if (!grass(x, y) || (z === 'wood' && RZ() < 0.45)) continue; n++;
        if (z === 'wood' && RZ() < 0.16) { const s = 0.8 + RZ() * 0.5; put(logs, x, y, s, s, s, RZ() * 6.28, 0, -0.06); const g = 0.85 + RZ() * 0.2; logs.setColorAt(logs.count - 1, C.setRGB(g, g, g)); continue; }
        const s = (z === 'edge' ? 1.1 : 0.85) * (0.7 + RZ() * 0.8); put(bush, x, y, s, s * (0.8 + RZ() * 0.4), s, RZ() * 6.28, 0, -0.05);
        const tt = BIO.TREE[BIO.at(x, y)], g = 0.85 + RZ() * 0.25; bush.setColorAt(bush.count - 1, C.setRGB(g * tt[0], g * tt[1], g * tt[2]));
      }
    }
    if (BIO && PL.stalks) {                                                      // the open world's crops stand in rows (visual audit, 3 December 2026)
      const CROP = { rye: [1.02, 0.9, 0.62], wheat: [1.08, 0.92, 0.55], green: [0.62, 0.86, 0.45], flax: [0.6, 0.72, 0.85], plain: [0.98, 0.86, 0.6] };
      const fields = items.filter(it => it._k === 'field' && (it._a[1] || {}).kind === 'arable'), stalks = make(PL.stalks, CL_TINT, Math.min(60000, fields.length * 420));
      for (const it of fields) {
        const LK = window.V3D_FIELDS ? V3D_FIELDS.LOOK[V3D_FIELDS.look(it)] : null; if (LK && !LK.stalks) continue;   // v4 ground: bare ground, stubble, gardens and vines have no standing crop
        const P = it._a[0], o = it._a[1] || {}, tint = LK ? LK.stalks : CROP[o.crop] || CROP.plain, ph = LK ? LK.stalks[3] : o.crop === 'green' || o.crop === 'flax' ? 0.6 : 1;
        const a = Math.atan2(P[1][1] - P[0][1], P[1][0] - P[0][0]), ca = Math.cos(a), sa = Math.sin(a);
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of P) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
        if (x1 < X0 || y1 < Y0 || x0 > X0 + W || y0 > Y0 + H) continue;
        const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rr = Math.hypot(x1 - x0, y1 - y0) / 2;
        for (let v = -rr; v < rr; v += PF ? 1.4 : 1.05) for (let u = -rr; u < rr; u += 0.75) {   // v4 ground: wider rows, so the painted furrows show between them
          const x = cx + u * ca - v * sa + (RZ() - 0.5) * 0.3, y = cy + u * sa + v * ca + (RZ() - 0.5) * 0.3;
          if (x < X0 || y < Y0 || x >= X0 + W || y >= Y0 + H || !inPolyXY(x, y, P) || kind(x, y) === 'verge') continue;
          const s = (0.85 + RZ() * 0.3) * ph; put(stalks, x, y, s, s * (0.9 + RZ() * 0.2), s, RZ() * 6.28);
          const g = 0.9 + RZ() * 0.18; stalks.setColorAt(stalks.count - 1, C.setRGB(g * tint[0], g * tint[1], g * tint[2]));
        }
      }
    }
    if (BIO && gfx.ground === 'rich' && window.V3D_FIELDS) V3D_FIELDS.dress({ make, put, items, X0, Y0, W, H, RZ, C, K: KIT, solid: MAT_TINT, grp: grp0.stones, verge: (x, y) => kind(x, y) === 'verge' });   // v4 ground: vines, garden rows, stooks
    if (rich) for (let n = 0, tries = 0; n < NS && tries < NS * 30; tries++) {   // pebbles along the roads
      const cx = X0 + RZ() * W, cy = Y0 + RZ() * H; if (kind(cx, cy) !== 'verge' || !grass(cx, cy)) continue; n++;
      for (let k = 2 + Math.floor(RZ() * 4); k > 0; k--) {
        const x = cx + (RZ() - 0.5) * 1.4, y = cy + (RZ() - 0.5) * 1.4, s = 0.06 + RZ() * 0.1; if (!grass(x, y)) continue;
        put(stones, x, y, 2 * s * (1 + RZ() * 0.6), 1.4 * s, 2 * s, RZ() * 6.28, 0, -0.01); const g = 0.85 + RZ() * 0.2; stones.setColorAt(stones.count - 1, C.setRGB(g * 1.02, g, g * 0.94));
      }
    }
    // wild flowers: patches of one kind (daisies, buttercups, poppies, cornflowers, mallows); rich: in the woods white
    // anemones and bluebells, on the verges daisies and buttercups, none on the banks
    const BFL = BIO ? { [BI.brabant]: ['#d8442f', '#d8442f', '#c8362a', '#5f83d6'], [BI.marsh]: ['#e8c93a', '#f4f1e6', '#c27ad0'], [BI.ardennes]: ['#7d86e8', '#f4f1e6'] } : {};
    const FL = ['#f4f1e6', '#f2c94c', '#d8442f', '#5f83d6', '#c27ad0'], FLZ = { wood: ['#f4f1e6', '#7d86e8'], edge: ['#f4f1e6', '#7d86e8', '#f2c94c'], verge: ['#f4f1e6', '#f2c94c', '#f2c94c'] }, NP = Math.round(area / 90);
    const stems = make(merge([piece(box(0.025, 0.3, 0.025), '#5b8a35', 0, 0.15, 0), piece(box(0.12, 0.012, 0.05), '#5b8a35', 0.04, 0.1, 0, 0, 0, 0.5)]), CL_MAT, NP * 10);
    const heads = make(merge([piece(new T3.OctahedronGeometry(0.06, 0), '#ffffff', 0, 0.31, 0)]), CL_TINT, NP * 10);
    for (let n = 0, tries = 0; n < NP && tries < NP * (PF ? 40 : 20); tries++) {
      const cx = X0 + R() * W, cy = Y0 + R() * H; if (!grass(cx, cy)) continue;
      const pf = PF ? PF(cx, cy, 1) : 0; if (PF && RZ() > 0.08 + 0.92 * pf) continue; n++;   // v4 ground: drifts of one flower where the patchiness is high
      C.set(FL[Math.floor(R() * FL.length)]);
      const z = kind(cx, cy); if (rich && FLZ[z]) C.set(FLZ[z][Math.floor(RZ() * FLZ[z].length)]);
      if (BIO && (z === 'meadow' || z === 'verge')) { const bi = BIO.at(cx, cy, RZ()), F = BFL[bi]; if (F) C.set(F[Math.floor(RZ() * F.length)]); }   // poppies and cornflowers in Brabant, yellow flags in the marsh
      const skip = rich && z === 'bank', low = rich && (z === 'wood' || z === 'edge') ? 0.6 : 1;
      const fs = PF ? 1.6 + 2.2 * pf : 1.6;
      for (let k = 4 + Math.floor(R() * 7) + (PF ? Math.round(pf * 10) : 0); k > 0; k--) {
        const x = cx + (R() - 0.5) * fs, y = cy + (R() - 0.5) * fs; if (!grass(x, y)) continue;
        const s = 0.8 + R() * 0.5, ry = R() * 6.28; if (skip) continue;
        put(stems, x, y, s, s * low, s, ry); put(heads, x, y, s, s * low, s, ry); heads.setColorAt(heads.count - 1, C);
      }
    }
    if (rich) {
      // cow parsley on the verges, foxgloves at the edges of the woods and on the banks, toadstools in the woods
      const umbels = make(PL.umbel, CL_MAT, NP * 4), spikes = make(PL.spike, CL_MAT, NP * 3), toads = make(PL.toad, MAT, NP * 3);
      for (let n = 0, tries = 0; n < NP * 1.5 && tries < NP * 40; tries++) {
        const cx = X0 + RZ() * W, cy = Y0 + RZ() * H, z = kind(cx, cy); if (z === 'meadow' || !grass(cx, cy)) continue;
        const m = z === 'verge' ? umbels : z === 'wood' ? (RZ() < 0.45 ? toads : BIO && BIO.at(cx, cy) === BI.ardennes ? spikes : null) : z === 'bank' || RZ() < 0.3 ? spikes : null; if (!m) continue; n++;
        for (let k = 2 + Math.floor(RZ() * (m === toads ? 5 : 4)); k > 0; k--) {
          const x = cx + (RZ() - 0.5) * (m === toads ? 0.8 : 1.4), y = cy + (RZ() - 0.5) * (m === toads ? 0.8 : 1.4); if (!grass(x, y)) continue;
          const s = m === toads ? 0.7 + RZ() * 0.7 : 0.75 + RZ() * 0.5; put(m, x, y, s, s * (0.85 + RZ() * 0.3), s, RZ() * 6.28, (RZ() - 0.5) * 0.15);
        }
      }
    }
    for (const m of sets) if (m.count) m.done();
  }
  function seeded(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }
  function flatItems(sc) { const out = []; const walk = (it) => { if (!it) return; if (Array.isArray(it)) { it.forEach(walk); return; } out.push(it); if (it.items) it.items.forEach(walk); }; walk(sc.items || []); return out; }

  // rc: the part of the ground to paint ({ x0, y0, w, h } in metres; the whole map and its margin by default) and ppm its
  // pixels per metre. A large map (level.world) is painted once coarsely for the far ground and the minimap, and again
  // in tiles near the camera (tileTick); a tile is given only the items that reach it.
  const inPolyXY = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  function paintGround(L, items, rc, ppm) {
    rc = rc || { x0: -PAD, y0: -PAD, w: L.w + 2 * PAD, h: L.h + 2 * PAD }; ppm = ppm || GPX;
    const W = rc.w, H = rc.h, cv = document.createElement('canvas');
    cv.width = Math.round(W * ppm); cv.height = Math.round(H * ppm);
    const g = cv.getContext('2d'), R = seeded(77 + Math.abs(Math.round((rc.x0 + PAD) * 7 + (rc.y0 + PAD) * 13)));   // 77 for the whole map, as before
    g.setTransform(ppm, 0, 0, ppm, -rc.x0 * ppm, -rc.y0 * ppm);
    g.fillStyle = '#86b052'; g.fillRect(rc.x0, rc.y0, W, H);                                   // clean flat grass: the facets of the ground mesh give the variety
    const BIO = L.world && window.V3D_BIOMES; if (BIO) BIO.paint(g, rc);                        // the open world: each region its own grass, blended (biome.js)
    for (let i = 0; i < W * H / 60 && ppm > 3; i++) {                                           // a few broad, very soft patches
      const x = rc.x0 + R() * W, y = rc.y0 + R() * H, r = 4 + R() * 8, dark = R() < 0.5;
      // soft stamps, not canvas gradients: the browser dithers a gradient in a fixed pattern, and hundreds of them over
      // each other drew a fine lattice on the grass (measured 23 December 2026: 1.84 against 0.03 levels)
      if (window.V3D_FIELDS && V3D_FIELDS.softSpot) V3D_FIELDS.softSpot(g, x, y, r, r, 0, dark ? 'rgba(90,140,50,.12)' : 'rgba(180,210,110,.12)');
    }
    // the grass itself (23 December 2026): small patches of darker, drier and fresher grass, a few of bare earth
    const SPOT = ppm > 3 && window.V3D_FIELDS && V3D_FIELDS.softSpot;
    if (SPOT) for (let i = Math.round(W * H / 9); i > 0; i--) { const u = R(), r = 0.5 + R() * R() * 3.2; SPOT(g, rc.x0 + R() * W, rc.y0 + R() * H, r * 1.5, r * (0.5 + R() * 0.5), R() * 6.3, u < 0.42 ? 'rgba(74,112,44,.17)' : u < 0.72 ? 'rgba(190,188,104,.17)' : u < 0.95 ? 'rgba(140,188,82,.17)' : 'rgba(150,122,78,.2)'); }
    if (KIT.paint) KIT.paint(g, L, items, 'under');                                             // fields, the country round the map, water, the square, camp earth
    if (L.world && window.V3D_RELIEF) V3D_RELIEF.paint(g, rc, ppm);                              // v4 ground: bare rock on the steep faces (terrain.js)
    for (const it of items) {                                                                   // soft darker floor under the woods (contact shade)
      if (it._k !== 'wood' || ppm < 3) continue;
      for (const t of it.trees) { const r = 3 * t.r, gr = g.createRadialGradient(t.x, t.y, 0, t.x, t.y, r); gr.addColorStop(0, 'rgba(60,100,40,.32)'); gr.addColorStop(1, 'rgba(60,100,40,0)'); g.fillStyle = gr; g.fillRect(t.x - r, t.y - r, 2 * r, 2 * r); }
    }
    // the open world (phase 2, deeper woods): under every tree of a wood a dark floor of leaf litter and shade, so
    // that a wood reads as a forest from the road; also under the forest beside the Ardennes roads (biome.js)
    if (BIO && ppm >= 3) for (const it of items) {                                              // the woods' floor (visual audit, 3 December 2026): darker, with leaf litter
      if (it._k !== 'wood' || !it.poly) continue;
      const P = it.poly, RL = seeded(401 + Math.round(P[0][0] * 3 + P[0][1] * 7));
      g.save(); g.fillStyle = g.strokeStyle = 'rgba(54,80,32,.32)'; g.lineJoin = 'round';
      g.beginPath(); P.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fill(); g.fill(); for (const w of [5, 2.5]) { g.lineWidth = w; g.stroke(); } g.restore();   // soft at the edge
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of P) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      if (x1 < rc.x0 || y1 < rc.y0 || x0 > rc.x0 + W || y0 > rc.y0 + H) continue;
      x0 = Math.max(x0, rc.x0); y0 = Math.max(y0, rc.y0); x1 = Math.min(x1, rc.x0 + W); y1 = Math.min(y1, rc.y0 + H);   // only this tile's part
      const LIT = ['rgba(122,92,48,.55)', 'rgba(140,108,58,.5)', 'rgba(96,74,40,.55)', 'rgba(150,126,70,.45)'];
      for (let n = Math.min(6000, Math.round((x1 - x0) * (y1 - y0) / 3)); n > 0; n--) {
        const x = x0 + RL() * (x1 - x0), y = y0 + RL() * (y1 - y0); if (x < rc.x0 || y < rc.y0 || x > rc.x0 + W || y > rc.y0 + H || !inPolyXY(x, y, P)) continue;
        g.fillStyle = LIT[Math.floor(RL() * LIT.length)]; g.fillRect(x, y, 0.25 + RL() * 0.35, 0.18 + RL() * 0.25);
      }
    }
    if (BIO && ppm >= 3 && world && world.L === L) for (const t of world.trees) {
      if (!t.w || t.x < rc.x0 - 8 || t.y < rc.y0 - 8 || t.x > rc.x0 + W + 8 || t.y > rc.y0 + H + 8) continue;
      const r = 3.4 * t.r, gr = g.createRadialGradient(t.x, t.y, 0, t.x, t.y, r); gr.addColorStop(0, 'rgba(58,72,34,.34)'); gr.addColorStop(1, 'rgba(58,72,34,0)'); g.fillStyle = gr; g.fillRect(t.x - r, t.y - r, 2 * r, 2 * r);
    }
    // roads; on the open world only a plain earth underlayer, under the 3D roads of roads3d.js (window.V3D_ROADS)
    if (L.world && window.V3D_ROADS) V3D_ROADS.paint(g, L, items);
    else for (const it of items) {                                                              // roads
      if (it._k !== 'road') continue;
      const [pts, o = {}] = it._a, kind = o.kind || 'lane', w = o.width || { main: 5, lane: 3.5, track: 3, path: 1 }[kind];
      const line = o.smooth === false ? pts : MapKit.smooth(pts);
      const ext = line.slice(); if (ext.length > 1) for (const [a, b] of [[0, 1], [ext.length - 1, ext.length - 2]]) {   // roads run on past the map edge
        const p = ext[a], q = ext[b], dx = p[0] - q[0], dy = p[1] - q[1], d = Math.hypot(dx, dy) || 1, out = (p[0] <= 0.5 || p[1] <= 0.5 || p[0] >= L.w - 0.5 || p[1] >= L.h - 0.5) ? PAD : 0;
        if (out) { const e = [p[0] + dx / d * out, p[1] + dy / d * out]; if (a === 0) ext.unshift(e); else ext.push(e); }
      }
      const path = () => { g.beginPath(); ext.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); };
      g.lineCap = g.lineJoin = 'round';
      path(); g.strokeStyle = 'rgba(214,184,128,.45)'; g.lineWidth = w + 1.4; g.stroke();         // soft edge into the grass
      path(); g.strokeStyle = '#e9cb92'; g.lineWidth = w; g.stroke();
      if (w >= 2) for (const s of [-0.22, 0.22]) {                                              // faint wheel ruts
        g.beginPath(); line.forEach((p, i) => { const q = line[Math.min(line.length - 1, i + 1)], r = line[Math.max(0, i - 1)], dx = q[0] - r[0], dy = q[1] - r[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d * s * w, ny = dx / d * s * w; i ? g.lineTo(p[0] + nx, p[1] + ny) : g.moveTo(p[0] + nx, p[1] + ny); });
        g.strokeStyle = 'rgba(190,150,95,.35)'; g.lineWidth = 0.35; g.stroke();
      }
      // worn edges, grass creeping in from the verge and, on a track or a lane, tufts along the middle (23 December 2026)
      const RE = seeded(503 + Math.abs(Math.round(line[0][0] * 7 + line[0][1] * 3)));
      for (let i = 0; i + 1 < ext.length && w >= 2; i++) {
        const p = ext[i], q = ext[i + 1], dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
        for (let n = d * (kind === 'main' ? 5 : 7) + RE(); n >= 1; n--) {
          const t = RE() * d, u = RE(), mid = kind !== 'main' && u > 0.8, side = RE() < 0.5 ? -1 : 1, o = mid ? (RE() - 0.5) * w * 0.16 : side * (w / 2 + (RE() - 0.45) * 0.6), X = p[0] + ux * t - uy * o, Y = p[1] + uy * t + ux * o, s = 0.1 + RE() * (mid ? 0.16 : 0.3), r = Math.atan2(uy, ux) + (RE() - 0.5) * 1.2;
          g.fillStyle = mid ? 'rgba(134,164,82,.5)' : u < 0.45 ? 'rgba(132,170,80,.6)' : u < 0.7 ? 'rgba(226,196,140,.7)' : 'rgba(186,152,100,.35)';
          g.beginPath(); g.ellipse(X, Y, s * 1.8, s * 0.7, r, 0, 6.29); g.fill();
        }
      }
    }
    if (SPOT && L.world) for (const it of items) if (it._k === 'tent') {                        // the trodden ground of a camp: before, between and behind the tents
      const [x, y] = it._a, RT = seeded(601 + Math.abs(Math.round(x * 13 + y * 7)));
      for (let n = 0; n < 7; n++) { const a = RT() * 6.28, d = 1 + RT() * 3.4, r = 1.1 + RT() * 1.9; SPOT(g, x + Math.cos(a) * d, y + Math.sin(a) * d, r * 1.3, r, RT() * 6.3, n % 3 ? 'rgba(170,142,96,.36)' : 'rgba(134,110,72,.26)'); }
    }
    for (const it of items) {                                                                   // trodden earth round the houses
      if (it._k !== 'building') continue; const p = it.poly; if (!p) continue;
      if (window.V3D_HOUSES) {                                                                  // villages v4: a soft worn patch, not a hard yellow pad
        const cx = it._a[0].x, cy = it._a[0].y, rr = Math.hypot(it._a[0].w || 8, it._a[0].h || 5) * 0.62, gr = g.createRadialGradient(cx, cy, rr * 0.3, cx, cy, rr);
        gr.addColorStop(0, 'rgba(150,134,96,.26)'); gr.addColorStop(1, 'rgba(150,134,96,0)'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, rr, 0, 7); g.fill(); continue;
      }
      g.fillStyle = 'rgba(160,140,90,.35)'; g.beginPath(); p.forEach((q, i) => { const cx = it._a[0].x, cy = it._a[0].y, x = cx + (q[0] - cx) * 1.35, y = cy + (q[1] - cy) * 1.45; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.fill();
    }
    if (KIT.paint) KIT.paint(g, L, items, 'over');                                              // benchmarks and letters
    for (const it of items) {                                                                   // map names, written on the ground as on the web map
      if (it._k !== 'label' || window.V3D_NOLABELS) continue;                                   // V3D_NOLABELS: the campaign thumbnails are taken without them
      const [text, x, y, o = {}] = it._a, s = (o.scale || 1) * (o.kind === 'town' ? 5.2 : 3.6);
      g.save(); g.translate(x, y); g.rotate(o.rot || 0);
      g.font = (o.kind === 'town' ? '600 ' : 'italic 500 ') + s + 'px "Alegreya", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 0.5; g.strokeStyle = 'rgba(255,250,230,.55)'; g.strokeText(text, 0, 0);
      g.fillStyle = 'rgba(40,52,24,.78)'; g.fillText(text, 0, 0); g.restore();
    }
    const tex = new T3.CanvasTexture(cv); tex.colorSpace = T3.SRGBColorSpace; tex.anisotropy = R3.getMaxAnisotropy();
    return tex;
  }

  // Ground detail (owner's visual list, item 5, 2026-12-03): real textures blended on the painted ground. Four CC0
  // materials from Poly Haven (sparse_grass, dirt_floor, brown_mud_02, park_dirt), packed by tools/terrain-tex.py into
  // one small WebP each (textures/ground_<kind>_<512|1024>.webp): R, G = the normal map's x and y, B = the softened
  // luminance centred on 0.5. The painted ground keeps every colour (and so the map stays as the web game draws it);
  // the detail only lightens or darkens it and, with relief, bends the facet's normal. Which material a pixel takes is
  // read from the painted colour itself: green over red is grass, blue over red is water (no detail), and the rest is
  // road (light), earth (middle) or mud (dark), with soft edges between them. The textures tile in world metres,
  // the grass at two scales turned against each other so that its repetition does not show. The look follows the
  // low-poly kit's concept images (branch claude/lowpoly-kit-c60a9f, tools/lookdev-ref/): a smooth painted ground with
  // broad soft patches and its big facets, no photographic grain, so the textures are blurred wide when packed.
  // Configuració → Gràfics → Terra: Relleu, Simple or No; Resolució Alta takes the 1024 px set (248 KB),
  // Normal the 512 px one (88 KB). Nothing is downloaded while it is off.
  const TERRAIN = (() => {
    const KINDS = ['grass', 'earth', 'mud', 'road'], cache = {}, U = { relief: TSL.uniform(1), str: TSL.uniform(1.6) };
    let mesh = null, plain = null, detail = null, nodes = null, want = 0;
    const size = () => gfx.res === 'high' ? 1024 : 512;
    function load(n) {                                                           // the four textures of one size, once
      if (!cache[n]) cache[n] = Promise.all(KINDS.map(k => new T3.TextureLoader().loadAsync('textures/ground_' + k + '_' + n + '.webp').then(t => {
        t.wrapS = t.wrapT = T3.RepeatWrapping; t.colorSpace = T3.NoColorSpace; t.anisotropy = Math.min(8, R3.getMaxAnisotropy()); return t; })));
      return cache[n];
    }
    function material(gTex, tex) {
      const { texture, uv, vec2, vec3, float, positionWorld, normalFlat, cameraViewMatrix, smoothstep, clamp, dot, pow, normalize } = TSL;
      const base = texture(gTex, uv()), s = pow(base.rgb, vec3(1 / 2.2));      // the painted colour, back in sRGB to sort it
      const lum = dot(s, vec3(0.3, 0.59, 0.11));
      const wet = smoothstep(0.0, 0.06, s.z.sub(s.x)), dry = float(1).sub(wet);
      const wG = smoothstep(0.02, 0.13, s.y.sub(s.x)).mul(dry), rest = dry.sub(wG);
      const wR = smoothstep(0.64, 0.72, lum).mul(rest), wM = float(1).sub(smoothstep(0.4, 0.52, lum)).mul(rest), wE = clamp(rest.sub(wR).sub(wM), 0, 1);
      const p = positionWorld.xz, q = vec2(p.x.mul(0.825).sub(p.y.mul(0.565)), p.x.mul(0.565).add(p.y.mul(0.825)));   // p turned by 0.6 rad
      const T = (i, at) => texture(tex[i], at);
      const g1 = T(0, p.div(7.3)), g2 = T(0, q.div(19.1)), e = T(1, p.div(6.4)), m = T(2, p.div(5.6)), r = T(3, p.div(7.6));
      const g = g1.mul(0.5).add(g2.mul(0.5));
      // the luminance: each material's strength. The grass stays gentle, below the facets' own shades, which remain the
      // main variety of the low-poly ground; the bare ground (earth, mud, road) takes more.
      const d = wG.mul(g.z.sub(0.5).mul(0.5)).add(wE.mul(e.z.sub(0.5).mul(0.85))).add(wM.mul(m.z.sub(0.5).mul(1.2))).add(wR.mul(r.z.sub(0.5).mul(0.8)));
      const mat = new T3.MeshLambertNodeMaterial({ vertexColors: true, flatShading: true });
      mat.colorNode = base.rgb.mul(d.mul(U.str).add(1));
      // the relief: the facet's own normal (flat shading) bent by the materials' normals, in world space
      const nxy = (t) => t.xy.mul(2).sub(1);
      const n = nxy(g).mul(wG.mul(0.3)).add(nxy(e).mul(wE.mul(0.8))).add(nxy(m).mul(wM.mul(0.9))).add(nxy(r).mul(wR.mul(0.55))).mul(U.relief);
      const nW = normalFlat.transformDirection(cameraViewMatrix);              // view to world (the vector before the matrix: its transpose)
      mat.normalNode = cameraViewMatrix.transformDirection(normalize(nW.add(vec3(n.x, 0, n.y.negate()))));
      nodes = { tex: [g1, g2, e, m, r], idx: [0, 0, 1, 2, 3] };
      return mat;
    }
    // Called by buildWorld with the new ground; the detail material is made for each map (its painted texture).
    function setGround(m, gTex) {
      if (mesh && mesh.material !== plain && plain) { if (plain.map) plain.map.dispose(); plain.dispose(); }   // buildWorld disposed only the one in use
      mesh = m; plain = m.material; if (detail) detail.dispose(); detail = null; nodes = null;
      mesh.userData.gTex = gTex; apply();
    }
    function apply() {
      if (!mesh) return;
      const on = gfx.terrain === 'relief' || gfx.terrain === 'flat', n = size(), my = ++want;
      U.relief.value = gfx.terrain === 'relief' ? 1 : 0;
      if (!on) { mesh.material = plain; return; }
      load(n).then(tex => {
        if (my !== want || !mesh) return;                                        // a newer choice came in meanwhile
        if (!detail) detail = material(mesh.userData.gTex, tex);
        else nodes.tex.forEach((t, i) => { t.value = tex[nodes.idx[i]]; });
        mesh.material = detail;
      }).catch(err => { console.warn('web3d: ground textures', err); });
    }
    return { setGround, apply, U };
  })();
  window.V3D_TERRAIN = TERRAIN;

  // The depot of Longwy and its lessons are one world (lessons3d.js): from the depot to a lesson and back the
  // world is not built again, it is only shifted so that the lesson's origin falls on its place (owner, 16 December
  // 2026: the company walks from one lesson to the next, with no loading between them).
  const atmKey = L0 => L0.night ? 'night' : L0.rain ? 'rain' : L0.fogR ? 'fog' + L0.fogR : '';
  function reuseWorld(L0, L, LP) {
    if (!world || !world.L || !L.world || !L.walk || world.L.scene !== L.scene || world.L.walk !== L.walk || world.atm !== atmKey(L0)) return false;
    if (floraBuilt.trees !== gfx.trees || floraBuilt.flora !== gfx.flora || floraBuilt.river !== gfx.river || floraBuilt.ground !== gfx.ground) return false;
    LES = LP ? { ox: LP.at.ox, oy: LP.at.oy, h0: hgtW(LP.flat.x, LP.flat.y) } : null;
    world.root.position.set(LES ? -LES.ox : 0, LES ? -LES.h0 : 0, LES ? -LES.oy : 0);
    world.root.updateMatrixWorld(true);
    world.L = L; layoutTrees();
    if (window.V3D_MINI) Object.assign(V3D_MINI, { L: L0, px: V3D_MINI.pad + (LES ? LES.ox : 0), py: V3D_MINI.pad + (LES ? LES.oy : 0) });
    builtFor = L0;
    return true;
  }
  function buildWorld(L0) {
    const LP = L0 && L0.at && window.LESSONS3D ? LESSONS3D.place(L0) : null, L = LP || L0;
    if (reuseWorld(L0, L, LP)) return;
    CLEARS.delete('houses'); CLEARS.delete('forts'); CLR_LIST = null;        // the old world's claims go with it (KIT.clear; the new houses and forts claim theirs)
    WSTAT++;
    try { buildWorldIn(L0, L, LP); settleScenery(); CLEAR_API.gen++; } finally { WSTAT--; }
  }
  function buildWorldIn(L0, L, LP) {
    LES = null; SURF.clear();
    if (world) { scene.remove(world.root); world.root.traverse(o => { if (o.geometry && !o.geometry.userData.v3dKeep) o.geometry.dispose(); if (o.material && !o.material.userData.v3dKeep && o.material !== MAT && o.material !== MAT_TINT && o.material !== CL_TINT && o.material !== CL_MAT && !WINDY.has(o.material)) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); }
    const root = new T3.Group(), items = flatItems(L.scene), R = seeded(13);
    if (window.V3D_BIOMES) V3D_BIOMES.set(L, items, PAD);                                       // the regions of the open world (biome.js), before the ground is painted
    ATM = L0.night ? ATMOS.night : L0.rain ? ATMOS.rain : L0.fogR ? ATMOS.mist : null; todH = null; FOGP.on = !!L0.fogR; FOGP.r = L0.fogR || 24; applyGfx();
    // ground
    MAPW = L.w; MAPH = L.h; MOUNDS = L.mounds || []; MGRID = moundGrid(MOUNDS); RELIEF = L.world && window.WALK_OPEN && WALK_OPEN[L.walk || 'mon1'] && WALK_OPEN[L.walk || 'mon1'].relief || null; OPEN = L.open ? 60 : 0;
    // a lesson's place: the ground under the lesson's map is a plateau of the bake (a place of the depot's data, added by
    // lessons3d.js), and the level it settles at is the lesson's 0
    BAKE = null; if (L.world && window.V3D_RELIEF) BAKE = V3D_RELIEF.bake(L, items, hgtW);       // v4 ground: the relief of the open world (terrain.js)
    GPX = Math.min(12, 4096 / Math.max(L.w + 2 * PAD, L.h + 2 * PAD));                         // the texture stays within 4096 px a side
    const gTex = paintGround(L, items);
    // ground: a faceted low-poly mesh (jittered triangles, flat shading) with gentle relief that is only for the
    // eye (the web simulation stays on a flat plane); hills rise outside the map to frame it.
    // v4 ground: a small map takes smaller facets (3.2 m) unless the ground is «Simple»; the open world keeps 4.6 m
    // and cuts its near tiles finer (tileLoad, V3D_RELIEF.fine). Each facet takes a gentle colour of its own (tint).
    const FT = window.V3D_RELIEF && gfx.ground !== 'plain' ? V3D_RELIEF.tint : null;
    const CELL = !L.world && FT ? 3.2 : 4.6, X0 = -GPAD, Z0 = -GPAD, NX = Math.ceil((L.w + 2 * GPAD) / CELL), NZ = Math.ceil((L.h + 2 * GPAD) / CELL), RJ = seeded(29);
    const vx = [], vz = [];
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
      const edge = i === 0 || j === 0 || i === NX || j === NZ, jx = edge ? 0 : (RJ() - 0.5) * CELL * 0.7, jz = edge ? 0 : (RJ() - 0.5) * CELL * 0.7;
      vx.push(X0 + i * CELL + jx); vz.push(Z0 + j * CELL + jz);
    }
    const P = [], UV = [], UVO = [], C = [], vid = (i, j) => j * (NX + 1) + i, TW = L.w + 2 * PAD, TH = L.h + 2 * PAD;
    const pushV = (k, shade) => { const x = vx[k], z = vz[k]; P.push(x, hgt(x, z), z); UV.push((x + PAD) / TW, 1 - (z + PAD) / TH); if (Array.isArray(shade)) C.push(shade[0], shade[1], shade[2]); else C.push(shade, shade, shade); };
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const a = vid(i, j), b = vid(i + 1, j), c = vid(i, j + 1), d = vid(i + 1, j + 1), flip = (i + j) % 2;
      for (const tri of flip ? [[a, c, b], [b, c, d]] : [[a, c, d], [a, d, b]]) { const s = 0.9 + RJ() * 0.14;
        if (FT) { const t = FT((vx[tri[0]] + vx[tri[1]] + vx[tri[2]]) / 3, (vz[tri[0]] + vz[tri[1]] + vz[tri[2]]) / 3, (s - 0.9) / 0.14); for (const k of tri) pushV(k, t); }
        else for (const k of tri) pushV(k, s); }
    }
    const gGeo = new T3.BufferGeometry();
    gGeo.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); gGeo.setAttribute('uv', new T3.Float32BufferAttribute(UV, 2)); gGeo.setAttribute('color', new T3.Float32BufferAttribute(C, 3));
    let tiles = null;
    if (L.world) {
      // A large map (the open world, 2026-12-03): the ground is cut into tiles of TILE_G metres (each triangle goes to the
      // tile of its centre), each its own mesh. All share the coarse texture of the whole map; the tiles near the camera
      // take a finer texture of their own and their tufts and stones (tileTick).
      const gm = new T3.MeshLambertMaterial({ map: gTex, vertexColors: true, flatShading: true }), B = new Map();
      for (let t = 0; t < P.length / 9; t++) {
        const cx = (P[t * 9] + P[t * 9 + 3] + P[t * 9 + 6]) / 3, cz = (P[t * 9 + 2] + P[t * 9 + 5] + P[t * 9 + 8]) / 3;
        const i = Math.floor((cx - X0) / TILE_G), j = Math.floor((cz - Z0) / TILE_G), k = i + ',' + j;
        let b = B.get(k); if (!b) B.set(k, b = { i, j, P: [], UV: [], C: [] });
        for (let q = 0; q < 9; q++) { b.P.push(P[t * 9 + q]); b.C.push(C[t * 9 + q]); } for (let q = 0; q < 6; q++) b.UV.push(UV[t * 6 + q]);
      }
      tiles = [];
      for (const b of B.values()) {
        const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(b.P, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(b.UV, 2)); g.setAttribute('color', new T3.Float32BufferAttribute(b.C, 3));
        g.computeVertexNormals();
        const mesh = new T3.Mesh(g, gm); mesh.receiveShadow = true; root.add(mesh);
        tiles.push({ x0: X0 + b.i * TILE_G, z0: Z0 + b.j * TILE_G, mesh, gm, hi: null });
      }
      clutter = { grass: new T3.Group(), stones: new T3.Group() }; clutter.grass.visible = gfx.grass; clutter.stones.visible = gfx.stones; root.add(clutter.grass, clutter.stones);
    } else {                                                                     // (the ground textures of TERRAIN: not on a large map)
      gGeo.computeVertexNormals();
      const ground = new T3.Mesh(gGeo, new T3.MeshLambertMaterial({ map: gTex, vertexColors: true, flatShading: true }));
      ground.receiveShadow = true; root.add(ground); TERRAIN.setGround(ground, gTex);
    }
    // overlay for the web's map marks (turn lines, fire strips, reload clocks of the AI units, hover), laid on the same facets
    OVPX = Math.min(6, 4096 / Math.max(L.w + 2 * PAD, L.h + 2 * PAD));
    const ov = document.createElement('canvas'); ov.width = Math.round((L.w + 2 * PAD) * OVPX); ov.height = Math.round((L.h + 2 * PAD) * OVPX);
    const ovTex = new T3.CanvasTexture(ov); ovTex.colorSpace = T3.SRGBColorSpace;
    const oGeo = new T3.BufferGeometry(); oGeo.setAttribute('position', new T3.Float32BufferAttribute(P.map((v, i) => i % 3 === 1 ? v + 0.04 : v), 3)); oGeo.setAttribute('uv', gGeo.attributes.uv);
    // the offset is small (owner, 17 December 2026: «els soldats tornen a tenir els peus enfonsats a la sorra»): a slope
    // factor of -4 pulled the marks so far forward at a low camera that the lesson's tinted squares were drawn over the shoes
    const ovMat = new T3.MeshBasicMaterial({ map: ovTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    // V3D_PERF (perf3d.js): on a large map the overlay is cut into the ground's tiles, so that only those in view are
    // drawn (it was one mesh of the whole map, about 450 000 triangles, drawn every frame)
    if (L.world && window.V3D_PERF) root.add(V3D_PERF.chunk.mesh(oGeo, ovMat, { name: 'overlay', cell: TILE_G, renderOrder: 3, shadow: false, receive: false, dispose: false }));
    else { const ovMesh = new T3.Mesh(oGeo, ovMat); ovMesh.renderOrder = 3; root.add(ovMesh); }
    if (BAKE && gfx.ground !== 'plain') V3D_RELIEF.outcrops(Object.assign({ MAT_TINT }, KIT), root);   // v4 ground: rock faces on the steepest ground (terrain.js)

    // trees
    const trees = [];
    for (const it of items) {
      if (it._k === 'wood') for (const t of it.trees) trees.push({ x: t.x, y: t.y, r: t.r, k: t.k, w: 1 });
      if (it._k === 'tree') { const [x, y, o = {}] = it._a; if (L.start && Math.hypot(x - L.start.x, y - L.start.y) <= 9) continue;   // as the 3D port: none on the unit's start
        trees.push({ x, y, r: o.r || 1.2, k: o.kind || 'broad' }); }
      if (it._k === 'treeLine') { /* not used by any level */ }
    }
    if (L.world && gfx.trees !== 'simple') {                                    // the woodland edge (the concept pictures, 3 December 2026): young birches and
      const RE = seeded(733), rd = [];                                          // bushy trees a few metres out from every wood, before its tall trees
      for (const it of items) if (it._k === 'road') { const l = it._a[0]; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of l) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } rd.push([l, x0 - 8, y0 - 8, x1 + 8, y1 + 8]); }
      const sd = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy, k = q ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / q)) : 0; return Math.hypot(x - a[0] - k * dx, y - a[1] - k * dy); };
      const onRd = (x, y) => rd.some(([l, x0, y0, x1, y1]) => x > x0 && x < x1 && y > y0 && y < y1 && l.some((p, i) => i && sd(x, y, l[i - 1], p) < 6));
      const WD = window.WALK_OPEN && WALK_OPEN[L.walk || 'mon1'], BX = WD ? (WD.blocks || []).map(b => b.box) : [];   // not in the walks' own ground (their camps, tents and fields)
      const inBlk = (x, y) => BX.some(b => x > b[0] - 4 && x < b[2] + 4 && y > b[1] - 4 && y < b[3] + 4) || (WD && WD.places.some(p => p.k === 'town' && Math.hypot(p.x - x, p.y - y) < (p.r || 30) + 10));
      for (const it of items) if (it._k === 'wood' && Array.isArray(it._a[0])) {
        const P = it._a[0]; let cx = 0, cy = 0; for (const [x, y] of P) { cx += x; cy += y; } cx /= P.length; cy /= P.length;
        for (let i = 0; i < P.length; i++) {
          const a = P[i], b = P[(i + 1) % P.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
          for (let u = RE() * 6; u < d; u += 5 + RE() * 4) {
            if (RE() < 0.35) continue;
            const x0 = a[0] + (b[0] - a[0]) * u / d, y0 = a[1] + (b[1] - a[1]) * u / d, ox = x0 - cx, oy = y0 - cy, ol = Math.hypot(ox, oy) || 1, o = 3 + RE() * 6;
            const x = x0 + ox / ol * o, y = y0 + oy / ol * o; if (onRd(x, y) || inBlk(x, y)) continue;
            trees.push({ x, y, r: 0.75 + RE() * 0.3, k: 'broad', w: 1, sp: RE() < 0.6 ? 'birch' : RE() < 0.5 ? 'alder' : null, edge: true });
          }
        }
      }
    }
    if (KIT.farTrees) for (const t of KIT.farTrees(L, items, gfx.trees !== 'simple')) trees.push(t);   // with Arbres «Detallats», large woods too   // woods and copses out in the country
    const BIO = L.world && window.V3D_BIOMES && V3D_BIOMES.active() ? V3D_BIOMES : null, RB = seeded(131);   // the regions of the open world (biome.js): their own draws
    if (BIO && gfx.trees !== 'simple') for (const t of BIO.forest(L, items, RB)) trees.push(t);   // the forest beside the Ardennes roads, the willows of the polders
    // vegetation v4 (forest3d.js): the undergrowth and young trees of the woods, the hedgerow trees, the weeping willows
    // of the banks and the orchards by the towns; marked own, so that they draw their own random numbers (RO, below)
    if (BIO && gfx.trees !== 'simple' && window.V3D_FOREST) for (const t of V3D_FOREST.trees(L, items, { rich: gfx.flora === 'rich' })) trees.push(t);
    if (L.world) {                                                              // the open world: no tree stands in a river (its woods were drawn before its rivers, 3 December 2026)
      const segD = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy, k = q ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / q)) : 0; return Math.hypot(x - a[0] - k * dx, y - a[1] - k * dy); };
      const rv = items.filter(it => it._k === 'river' && it.line).map(it => { const l = it.line.map(p => Array.isArray(p) ? p : [p.x, p.y]), m = (it.width || 4) / 2 + 2.5; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of l) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return { l, m, bb: [x0 - m - 3, y0 - m - 3, x1 + m + 3, y1 + m + 3] }; });
      // each river's segments by cells of 16 m, widened by the reach of the widest tree: the same answer as every segment
      // against every tree, which took over a second of the open world's loading (owner, 24 December 2026)
      let reach = 1.2; for (const t of trees) if (t.r > reach) reach = t.r;
      for (const R of rv) { R.g = new Map(); const e = R.m + reach + 0.01;
        for (let i = 1; i < R.l.length; i++) { const a = R.l[i - 1], b = R.l[i];
          for (let cy = Math.floor((Math.min(a[1], b[1]) - e) / 16); cy <= Math.floor((Math.max(a[1], b[1]) + e) / 16); cy++) for (let cx = Math.floor((Math.min(a[0], b[0]) - e) / 16); cx <= Math.floor((Math.max(a[0], b[0]) + e) / 16); cx++) {
            const k = cx * 65536 + cy, c = R.g.get(k); if (c) c.push(i); else R.g.set(k, [i]); } } }
      const wet = t => rv.some(R => t.x > R.bb[0] && t.x < R.bb[2] && t.y > R.bb[1] && t.y < R.bb[3] && (R.g.get(Math.floor(t.x / 16) * 65536 + Math.floor(t.y / 16)) || []).some(i => segD(t.x, t.y, R.l[i - 1], R.l[i]) < R.m + (t.r || 1.2)));
      const works = window.V3D_FORT ? (t => V3D_FORT.covers(t.x, t.y, L)) : () => false;   // nor on a fortress' works (fortify3d.js)
      for (let i = trees.length - 1; i >= 0; i--) if (wet(trees[i]) || works(trees[i])) trees.splice(i, 1);
    }
    const broad = trees.filter(t => t.k !== 'con'), con = trees.filter(t => t.k === 'con');
    // Item 6 of the owner's visual list (3 December 2026), in the style of the low-poly kit (lowpoly-kit.js, flora.js):
    // with Arbres «Detallats» (gfx.trees 'rich') every tree is one of the kit's trees (oaks and umbrella trees for the
    // broad-leaved, the kit's conifer for the pines), a whole tree in one instanced geometry with its colours baked in;
    // «Simples» keeps the trunk, single crown and cone of before. Beyond a distance (gfx.treeLod) a tree is drawn as
    // its far shape (layoutTrees). The random draws of before are kept in their order (the same sizes and greens);
    // the new choices take their own sequence.
    const FLO = KIT.flora, KT = FLO ? FLO.kitTrees(gfx.trees === 'simple' ? 'low' : gfx.flora === 'rich') : null, rich = !!KT, RV = seeded(97);
    const trunkG = merge([piece(cyl(0.13, 0.2, 2.0, 6), '#7a5638', 0, 1.0, 0)]);
    const CG = {}, VAR = {};
    if (rich) for (const v of KT.variants) { CG[v.key] = v.geo; VAR[v.key] = v; }
    else { CG.ball = merge([piece(new T3.IcosahedronGeometry(1, 1), '#ffffff', 0, 0, 0)]); CG.cone = merge([piece(new T3.ConeGeometry(1, 2.6, 8), '#ffffff', 0, 1.3, 0)]); }
    const GREENS = ['#74ad4e', '#84b957', '#66a249', '#93c060', '#79ad4f', '#9bc263'], CON_G = ['#5c9a4b', '#4f8e45', '#68a553'];
    const RVO = seeded(1917);                                                   // forest3d's own trees draw their own numbers
    const pick = (kind, G = RV) => { const vs = KT.variants.filter(v => v.kind === kind); return vs[Math.floor(G() * vs.length)].key; };
    for (const t of broad) { const G = t.own ? RVO : RV, u = G(); t.v = rich ? pick(!t.w && u < 0.3 ? 'umbrella' : 'oak', G) : 'ball'; }   // umbrella trees stand alone or in copses, not in the woods
    for (const t of con) t.v = rich ? pick('pine', t.own ? RVO : RV) : 'cone';
    if (rich && BIO) {   // the trees of each region: willows and alders in the marsh, beeches in the Ardennes, walnuts alone in Brabant, alders in the valleys
      const pickB = (kind, G = RB) => { const vs = KT.variants.filter(v => v.kind === kind); return vs[Math.floor(G() * vs.length)].key; };
      for (const t of broad) {
        if (t.own) { if (t.sp) t.v = pickB(t.sp, RVO); continue; }                // forest3d's trees name their kind
        const b = BIO.NAMES[BIO.at(t.x, t.y, RB())], u = RB();
        const k = b === 'marsh' ? (u < 0.6 ? 'willow' : 'alder') : b === 'ardennes' ? (u < 0.62 ? 'beech' : u < 0.7 ? 'birch' : null) : b === 'brabant' ? (!t.w && u < 0.65 ? 'walnut' : t.w && u < 0.2 ? 'beech' : null) : b === 'valley' ? (u < 0.3 ? 'alder' : t.w && u < 0.42 ? 'birch' : null) : null;
        // the woods of the other regions mix their kinds (visual audit, 3 December 2026): oaks with beeches, birches and alders
        const k2 = !k && t.w ? (u < 0.22 ? 'beech' : u < 0.36 ? 'birch' : u < 0.44 ? 'alder' : null) : k;
        if (t.sp || k2) t.v = pickB(t.sp || k2);
      }
    }
    const nOf = (v) => trees.filter(t => t.v === v).length, KEYS = Object.keys(CG).filter(v => nOf(v));
    const trunks = new T3.InstancedMesh(trunkG, MAT, Math.max(1, rich ? 1 : trees.length)), crowns = {};
    for (const v of KEYS) crowns[v] = new T3.InstancedMesh(CG[v], rich ? W_TREE : v === 'cone' ? W_CONE : W_CROWN, nOf(v));
    for (const m of [trunks, ...Object.values(crowns)]) { m.castShadow = true; m.receiveShadow = true; m.count = 0; root.add(m); }
    // (review of 23 December 2026) three shapes of every tree (trees3d.js): the full one close by, the plainer one from
    // LOD_NEAR on (cmid), and the kind's far shape. The plainer one also casts the shadow of the first two, on the shadow
    // cameras' own layer (cshad; perf3d.js), so that the leaves are drawn once a frame and not again in every cascade.
    const cshad = {}, cmid = {};
    if (rich) for (const { key, geo, shadow } of KT.variants) if (shadow !== geo) {
      if (!crowns[key]) { shadow.dispose(); continue; }
      const n = nOf(key), m = cmid[key] = new T3.InstancedMesh(shadow, W_TREE, n), px = window.V3D_PERF && V3D_PERF.proxies; m.count = 0; m.receiveShadow = true; m.castShadow = !px; root.add(m);
      if (px) { const q = cshad[key] = new T3.InstancedMesh(shadow, MAT, n); q.count = 0; q.castShadow = true; q.receiveShadow = false; q.layers.set(V3D_PERF.SHADOW_LAYER); crowns[key].castShadow = false; root.add(q); }
    }
    // owner, 4 December 2026 («arbres volant»): a thin trunk casts no shadow the shadow map can hold, so with the sun in
    // front of the camera a crown's shadow lay apart from its tree and the tree looked afloat. A shadow-only trunk, a
    // little thicker, joins the two (drawn neither in colour nor in depth: only the light sees it).
    const tsG = new T3.CylinderGeometry(0.32, 0.4, 1, 5, 1, true); tsG.translate(0, 0.5, 0);
    const tshad = new T3.InstancedMesh(tsG, new T3.MeshLambertMaterial({ colorWrite: false, depthWrite: false }), Math.max(1, trees.length));
    tshad.castShadow = true; tshad.receiveShadow = false; tshad.frustumCulled = false; tshad.count = 0; root.add(tshad);
    const RT = seeded(307), RO = seeded(1913);                                  // the open world: trees of every age (visual audit, 3 December 2026); RO: forest3d's own trees
    trees.forEach((t) => {
      const Rk = t.own ? RO : R, s = 0.85 + Rk() * 0.4, rot = Rk() * 6.28, age = BIO ? (0.72 + (t.own ? RO : RT)() * 0.6) * (t.edge ? 0.62 : t.young ? 0.55 : 1) : 1;   // the woodland edge, the young trees of the undergrowth
      const sy = t.k === 'con' ? 0.7 * s : s * (0.9 + t.r * 0.3), g = hgt(t.x, t.y) - 0.1 - (BIO && window.V3D_FOREST && V3D_FOREST.sink ? V3D_FOREST.sink(t.x, t.y) : 0);   // forest3d.js: how far the drawn facets lie below hgt()
      if (rich) {   // the kit's tree, as tall as the tree of before (5.8 m, the pine 6.3 m, for the web's r of 1.2), its
        // crown narrowed where it would be much wider than before (2.3 times r in a wood, 2.8 alone)
        const V0 = VAR[t.v], top = V0.cy + V0.ry, kh = age * t.r / 1.2 * (t.k === 'con' ? 6.3 : 5.8) / top * (0.9 + s * 0.15) * (V0.hk || 1) * (BIO && t.k === 'con' && BIO.at(t.x, t.y) === BIO.IDX.ardennes ? 1.35 : 1);   // the spruces of the Ardennes stand taller
        const k = Math.min(kh, t.r * (t.k === 'con' ? 1.5 : t.w ? (BIO ? 2.75 : 2.3) : 2.8) / V0.rx), ky = kh * (0.95 + (sy / s - 1) * 0.25);
        _m4.compose(_v.set(t.x, g + 0.08, t.y), _q.setFromAxisAngle(UPY, rot), _s.set(k, ky, k));
        Object.assign(t, { cm: _m4.clone(), fm: _m4.clone(), fk: V0.kind, base: g, top: g + V0.low * ky, cy: g + V0.cy * ky, rx: V0.rx * k * 0.85, ry: V0.ry * ky * 0.9 });
        return;
      }
      _m4.compose(_v.set(t.x, g, t.y), _q.setFromAxisAngle(UPY, rot), _s.set(s, sy, s));
      Object.assign(t, { tm: _m4.clone(), base: g, top: g + 2 * sy });
    });
    for (const t of trees) t.sm = _m4.compose(_v.set(t.x, t.base, t.y), _q.identity(), _s.set(1, Math.max(0.6, t.top - t.base + 0.4), 1)).clone();
    _s.set(1, 1, 1);
    const _cv = new T3.Color();
    broad.forEach((t) => {
      const Rq = t.own ? RO : R, rr = t.r * (1.45 + Rq() * 0.3), hh = 2.0 * (0.9 + t.r * 0.3) + rr * 0.7;
      const ry = rr * (0.85 + Rq() * 0.25), E = _e.set(Rq() * 0.6, Rq() * 6.28, Rq() * 0.6), c = col(GREENS[Math.floor(Rq() * GREENS.length)]);
      if (rich) { t.col = _cv.setRGB(0.94 + c.r * 0.2, 0.94 + c.g * 0.12, 0.94 + c.b * 0.2).clone(); if (BIO) { const q = BIO.TREE[BIO.at(t.x, t.y)]; t.col.r *= q[0]; t.col.g *= q[1]; t.col.b *= q[2]; } if (t.tint) { t.col.r *= t.tint[0]; t.col.g *= t.tint[1]; t.col.b *= t.tint[2]; } return; }   // t.tint: each wood tree's own shade (forest3d.js)   // the kit's colours, varied a little (and by region)
      _m4.compose(_v.set(t.x, hgt(t.x, t.y) + hh, t.y), _q.setFromEuler(E), _s.set(rr, ry, rr));
      t.col = c.clone(); if (t.tint) { t.col.r *= t.tint[0]; t.col.g *= t.tint[1]; t.col.b *= t.tint[2]; }
      Object.assign(t, { cm: _m4.clone(), fm: _m4.clone(), fk: 'broad', cy: hgt(t.x, t.y) + hh, rx: rr * 0.9, ry: ry * 0.9 });
    });
    con.forEach((t) => {
      const Rq = t.own ? RO : R, rr = t.r * (1.2 + Rq() * 0.3);
      const sy = rr * (1.6 + Rq() * 0.5), a = Rq() * 6.28, c = col(CON_G[Math.floor(Rq() * CON_G.length)]);
      if (rich) { t.col = _cv.setRGB(0.94 + c.r * 0.2, 0.94 + c.g * 0.12, 0.94 + c.b * 0.2).clone(); if (BIO) { const q = BIO.TREE[BIO.at(t.x, t.y)]; t.col.r *= q[0]; t.col.g *= q[1]; t.col.b *= q[2]; } if (t.tint) { t.col.r *= t.tint[0]; t.col.g *= t.tint[1]; t.col.b *= t.tint[2]; } return; }   // t.tint: each wood tree's own shade (forest3d.js)
      _m4.compose(_v.set(t.x, hgt(t.x, t.y) + 0.9, t.y), _q.setFromAxisAngle(UPY, a), _s.set(rr * 0.95, sy, rr * 0.95));
      t.col = c.clone(); if (t.tint) { t.col.r *= t.tint[0]; t.col.g *= t.tint[1]; t.col.b *= t.tint[2]; }
      Object.assign(t, { cm: _m4.clone(), fm: _m4.clone(), fk: 'con', cy: hgt(t.x, t.y) + 0.9 + 0.9 * sy, rx: rr * 0.75, ry: 1.3 * sy });
    });
    _s.set(1, 1, 1);
    // the far trees: the kit's reduced trees (rich) or one low shape per kind (simple); none without flora.js
    const far = {};
    if (FLO) { const FG = rich ? KT.far : FLO.farTrees(GREENS), FGk = rich ? FG : { broad: FG.broad, con: FG.pine };
      for (const k of Object.keys(FGk)) { const n = trees.filter(t => t.fk === k).length; if (!n) continue;
        const m = far[k] = new T3.InstancedMesh(FGk[k], MAT_TINT, n); m.castShadow = true; m.receiveShadow = true; m.count = 0; root.add(m); } }
    // the far trees' shadows in meshes of their own, on the shadow cameras' layer, as those of the near ones: they hold only
    // the trees whose shadow reaches the view (layoutTrees)
    const fshad = {};
    if (window.V3D_PERF && V3D_PERF.proxies) for (const k in far) { const m = far[k], q = fshad[k] = new T3.InstancedMesh(m.geometry, MAT, m.instanceMatrix.count); q.count = 0; q.castShadow = true; q.receiveShadow = false; q.layers.set(V3D_PERF.SHADOW_LAYER); m.castShadow = false; root.add(q); }
    const trunkCells = new Map();                                              // 4 m cells -> the trunks the men step round
    for (const t of trees) { const k = Math.floor(t.x / 4) + ',' + Math.floor(t.y / 4); if (!trunkCells.has(k)) trunkCells.set(k, []); trunkCells.get(k).push(t); }
    // the see-through copies: translucent trees drawn instead of the opaque ones, and shadow-only copies so the light stays
    const gMat = new T3.MeshLambertMaterial({ vertexColors: true, flatShading: true, transparent: true, opacity: GHOST_ALPHA, depthWrite: false });
    const sMat = new T3.MeshLambertMaterial({ colorWrite: false, depthWrite: false });
    const ghost = {};
    for (const [k, g] of [...(rich ? [] : [['trunks', trunkG]]), ...KEYS.map(v => [v, CG[v]])]) {
      const n = Math.min(256, Math.max(1, trees.length)), gm = new T3.InstancedMesh(g, gMat, n), sm = new T3.InstancedMesh(g, sMat, n);
      gm.count = sm.count = 0; gm.renderOrder = 4; sm.castShadow = true; gm.frustumCulled = sm.frustumCulled = false; gm.visible = sm.visible = false; root.add(gm, sm);
      ghost[k] = { gm, sm };
    }
    for (const v of Object.keys(CG)) if (!KEYS.includes(v)) CG[v].dispose();
    if (rich) for (const k of Object.keys(KT.far)) if (!far[k]) KT.far[k].dispose();
    // hedges: rows of round bushes along the web line
    const bushes = [];
    for (const it of items) if (it._k === 'hedge') {
      const line = MapKit.smooth(it._a[0]);
      for (let i = 1; i < line.length; i++) {
        const a = line[i - 1], b = line[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(d / 1.1));
        for (let k = 0; k < n; k++) bushes.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
      }
    }
    const HEDGE3 = KIT.flora && KIT.flora.hedgeClump;     // (review of 23 December 2026) every level has the open world's hedge, not only the open world
    if (bushes.length && !L.world && !HEDGE3) {
      const bm = new T3.InstancedMesh(merge([piece(new T3.IcosahedronGeometry(1, 0), '#ffffff')]), W_BUSH, bushes.length);
      bushes.forEach(([x, y], i) => { const r = 0.75 + R() * 0.3; bm.setMatrixAt(i, _m4.compose(_v.set(x, hgt(x, y) + 0.6, y), _q.setFromEuler(_e.set(R(), R() * 6, R())), _s.set(r, r * 0.95, r))); bm.setColorAt(i, col(['#5a9645', '#4f8a3f', '#66a24d'][Math.floor(R() * 3)])); });
      _s.set(1, 1, 1); bm.castShadow = bm.receiveShadow = true; root.add(bm);
    }
    // The open world's hedges (vegetation v4, 9 December 2026; concept art): taller (1.3 to 2.6 m) and uneven, each
    // bush a clump of two or three faceted balls of a darker, varied green, now and then a holly or hawthorn standing
    // above the rest. Drawn in squares of 640 m (Arbres «Simples»: the old ball shape, one mesh as before), one instanced mesh each, so that the view culls those out of sight and
    // streamTick those beyond the drawing distance (one mesh for the whole map before). The random numbers drawn per
    // bush are the same as before (five), so that what follows keeps its layout. Their trees and banks: forest3d.js.
    else if (bushes.length) {
      const HC = HEDGE3 ? KIT.flora.hedgeClump(gfx.trees !== 'simple' && gfx.flora === 'rich') : merge([piece(new T3.IcosahedronGeometry(1, 0), '#ffffff')]), CH = gfx.trees === 'simple' ? 1e5 : 640, cells = new Map();
      const HG = ['#5a8a3e', '#4f7a3c', '#679343', '#76a049', '#5c8240'], BANK = gfx.trees !== 'simple' && window.V3D_FOREST;   // BANK: the hedge stands on forest3d.js's earth bank
      bushes.forEach(([x, y]) => {
        const r = 0.75 + R() * 0.3, ex = R(), ey = R() * 6, ez = R(), c = HG[Math.floor(R() * 3) + (Math.abs(Math.floor(x * 3.7 + y * 1.3)) % 3 === 0 ? 2 : 0)];
        const n = Math.sin(x * 0.13 + y * 0.07) * Math.sin(y * 0.11 - x * 0.05), tall = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1 < 0.08;
        const h = (1.0 + 0.32 * (n + 1) + (tall ? 0.55 : 0)) * (0.9 + r * 0.2), w = r * (1.2 + 0.3 * ((n + 1) / 2)), bz = 0;   // (owner, 16 December 2026) never lifted onto forest3d's bank: where the bank is left out (a gate, a road, a fort) a lifted hedge floated 0.3 m; on the bank its foot is buried, which is not seen
        const k = Math.floor(x / CH) + ',' + Math.floor(y / CH); if (!cells.has(k)) cells.set(k, []);
        cells.get(k).push([_m4.compose(_v.set(x, hgt(x, y) - 0.1 + bz, y), _q.setFromEuler(_e.set((ex - 0.5) * 0.2, ey, (ez - 0.5) * 0.2)), _s.set(w, h, w)).clone(), col(c)]);
      });
      if (window.V3D_PERF && L.world) {                                          // the shared 96 m cells, rounded capacities, culled at the preset's detail distance (perf3d.js)
        const all = [].concat(...cells.values());
        root.add(V3D_PERF.chunk.instanced(HC, W_BUSH, all.length, (i, m4, c) => { m4.copy(all[i][0]); c.copy(all[i][1]); return [m4.elements[12], m4.elements[14]]; }, { name: 'hedges', colors: true, kind: 'detail', cell: 128, far: gfx.trees !== 'simple' && KIT.flora ? KIT.flora.hedgeClump(false) : null, farAt: 20 }));
      } else for (const L0 of cells.values()) {
        const g = new T3.Group(), bm = new T3.InstancedMesh(HC, W_BUSH, L0.length);
        L0.forEach(([m, c], i) => { bm.setMatrixAt(i, m); bm.setColorAt(i, c); });
        bm.castShadow = bm.receiveShadow = true; bm.computeBoundingSphere(); bm.computeBoundingBox(); g.add(bm); root.add(g);
      }
      _s.set(1, 1, 1);
    }

    // fences: posts and two rails
    const posts = [], rails = [];
    for (const it of items) if (it._k === 'fence') {
      const pts = it._a[0];
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(d / 2.2)), ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
        for (let k = 0; k <= n; k++) posts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
        for (let k = 0; k < n; k++) { const x = a[0] + (b[0] - a[0]) * (k + 0.5) / n, y = a[1] + (b[1] - a[1]) * (k + 0.5) / n; for (const hh of [0.45, 0.9]) rails.push([x, hh, y, ang, d / n]); }
      }
    }
    if (posts.length && L.world && window.V3D_PERF) {                             // a large map: by cells, at the detail distance (perf3d.js)
      const PG = merge([piece(box(0.13, 1.15, 0.13), '#7a5532', 0, 0.575, 0)]), RG = merge([piece(box(1, 0.09, 0.06), '#93693f')]);
      root.add(V3D_PERF.chunk.instanced(PG, MAT, posts.length, (i, m4) => { const [x, y] = posts[i]; m4.compose(_v.set(x, hgt(x, y) - 0.05, y), _q.setFromAxisAngle(UPY, R()), _s.set(1, 0.9 + R() * 0.2, 1)); return [x, y]; }, { name: 'fence-posts', kind: 'detail', cell: 192, shadow: false }));
      root.add(V3D_PERF.chunk.instanced(RG, MAT, rails.length, (i, m4) => { const [x, hh, y, ang, len] = rails[i]; m4.compose(_v.set(x, hgt(x, y) + hh, y), _q.setFromAxisAngle(UPY, -ang), _s.set(len, 1, 1)); return [x, y]; }, { name: 'fence-rails', kind: 'detail', cell: 192, shadow: false }));   // (17 December 2026) the depot's parcels: 192 m cells, and a rail's shadow is a thread nobody sees
      _s.set(1, 1, 1);
    } else if (posts.length) {
      const pm = new T3.InstancedMesh(merge([piece(box(0.13, 1.15, 0.13), '#7a5532', 0, 0.575, 0)]), MAT, posts.length);
      posts.forEach(([x, y], i) => pm.setMatrixAt(i, _m4.compose(_v.set(x, hgt(x, y) - 0.05, y), _q.setFromAxisAngle(UPY, R()), _s.set(1, 0.9 + R() * 0.2, 1))));
      const rm = new T3.InstancedMesh(merge([piece(box(1, 0.09, 0.06), '#93693f')]), MAT, rails.length);
      rails.forEach(([x, hh, y, ang, len], i) => rm.setMatrixAt(i, _m4.compose(_v.set(x, hgt(x, y) + hh, y), _q.setFromAxisAngle(UPY, -ang), _s.set(len, 1, 1))));
      _s.set(1, 1, 1);
      for (const m of [pm, rm]) { m.castShadow = m.receiveShadow = true; root.add(m); }
    }

    // houses: whitewashed walls, red tiled gable roof, chimney, door and windows
    // their details (owner 2026-12-01): stone quoins, courses of tiles, window bars, a door frame and step, a chimney
    // pot and, at some, a woodpile against a gable. Their own random numbers, so the walls and roofs keep their colours.
    const RH = seeded(91), FRAME = '#e9dfca', QUOIN = '#cfc4ab';
    function houseDetail(parts, Lx, Lz, top, rh, hw, slope, sl, rc, barn) {
      const dark = '#' + new T3.Color(rc).multiplyScalar(0.8).getHexString();
      for (const sz of [-1, 1]) {                                                                         // courses of tiles along each slope
        const cz = sz * (Lz / 4 + 0.08), cy = top + rh / 2 + 0.02, uy = Math.sin(slope), uz = -sz * Math.cos(slope), ny = Math.cos(slope), nz = sz * Math.sin(slope);
        for (const f of [-0.62, -0.31, 0, 0.31, 0.62]) { const o = f * sl / 2;
          parts.push(piece(box(Lx + 0.58, 0.07, 0.12), dark, 0, cy + uy * o + ny * 0.1, cz + uz * o + nz * 0.1, sz * slope, 0, 0)); }
      }
      if (!barn) for (const cx of [-1, 1]) for (const cz of [-1, 1]) for (let y = 0.95, k = 0; y < top - 0.2; y += 0.6, k++) {   // quoins
        const w = k % 2 ? 0.62 : 0.38, d = k % 2 ? 0.38 : 0.62;
        parts.push(piece(box(w, 0.3, d), QUOIN, cx * (Lx / 2 - w / 2 + 0.04), y, cz * (Lz / 2 - d / 2 + 0.04)));
      }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {                                               // window bars
        const wx = sx * Lx * 0.3, wz = sz * (Lz / 2 + 0.06);
        parts.push(piece(box(0.06, 0.8, 0.04), FRAME, wx, hw * 0.62, wz), piece(box(0.75, 0.06, 0.04), FRAME, wx, hw * 0.62 + 0.06, wz));
      }
      for (const sx of [-1, 1]) parts.push(piece(box(0.04, 0.8, 0.06), FRAME, sx * (Lx / 2 + 0.05), hw * 0.62, 0), piece(box(0.04, 0.06, 0.8), FRAME, sx * (Lx / 2 + 0.05), hw * 0.62 + 0.06, 0));
      parts.push(piece(box(1.3, 2.15, 0.06), FRAME, 0, 1.06, Lz / 2 + 0.005),                             // door frame, its two panels, the step
        piece(box(0.04, 1.7, 0.04), '#47301c', 0, 1.0, Lz / 2 + 0.07), piece(box(0.85, 0.05, 0.04), '#47301c', 0, 1.2, Lz / 2 + 0.07),
        piece(box(1.6, 0.22, 0.7), '#b3a892', 0, 0.42, Lz / 2 + 0.35));
      parts.push(piece(cyl(0.13, 0.15, 0.4), '#9a5a3a', Lx * 0.28, top + rh * 0.7 + 1.0, -Lz * 0.12));     // chimney pot
      if (RH() < 0.6) { const ex = (RH() < 0.5 ? -1 : 1) * (Lx / 2 + 0.3);                                    // a woodpile against a gable
        for (let r = 0; r < 3; r++) for (let i = 0; i < 5 - r; i++) parts.push(piece(cyl(0.12, 0.12, 0.9, 6), i % 2 ? '#8a6239' : '#9b7144', ex, 0.47 + r * 0.21, (i - (4 - r) / 2) * 0.25 - Lz * 0.15, Math.PI / 2, 0, 0)); }
    }
    const ROOFS = ['#b4523a', '#a6472f', '#c0613f', '#8f4b34'], WALLS = ['#f1e6cc', '#ecdcbc', '#f4ecd8'], houses3 = [];
    // the open world's houses by region (visual audit, 3 December 2026; the river-village concept picture): grey stone
    // and slate along the Meuse and in the Ardennes, brick and tile in Flanders, whitewash, stone and tile elsewhere;
    // drawn from their own sequence, so the other levels keep their houses
    const BLD = L.world && window.V3D_BIOMES && V3D_BIOMES.active() ? (x, y) => V3D_BIOMES.NAMES[V3D_BIOMES.at(x, y)] : null, RHL = seeded(419);
    const HOUSE_LOOK = {
      ardennes: [['#a9a59a', '#b4ad9d', '#9c978c', '#bdb6a4'], ['#4f5864', '#5a636e', '#46505b', '#6b4a3a']],
      valley: [['#b4ad9d', '#c4bba7', '#a9a59a', '#efe4cc'], ['#55606b', '#4f5864', '#a6472f', '#8f4b34']],
      flanders: [['#a8593f', '#b5674b', '#9c4f38', '#efe4cc'], ['#a6472f', '#b4523a', '#8f4b34', '#6b4a3a']],
      marsh: [['#a8593f', '#efe4cc', '#b5674b'], ['#a6472f', '#8f4b34', '#b8a46a']],
      bocage: [['#efe4cc', '#d9cfb8', '#b4ad9d', '#c9b18f'], ['#b4523a', '#a6472f', '#55606b', '#8f4b34']],
      brabant: [['#efe4cc', '#e6d5b4', '#b5674b', '#d9cfb8'], ['#a6472f', '#c0613f', '#8f4b34', '#55606b']]
    };
    const HS = window.V3D_HOUSES;
    if (HS) HS.begin(MAT, L);                                                     // houses3d.js: stone, brick, timber and thatch (owner, 4 December 2026)
    for (const it of items) if (it._k === 'building') {
      const o = it._a[0].poly ? rectOf(it._a[0].poly) : it._a[0], kind = it._a[0].kind || 'house';   // owner: the church (Philippeville) is drawn as a farmhouse
      if (kind === 'tent') continue;
      const w = o.w || 8, d = o.h || 5, along = w >= d, Lx = along ? w : d, Lz = along ? d : w, ruin = kind === 'ruin';
      if (HS) {
        const reg = BLD ? BLD(o.x, o.y) : null, barn = kind === 'barn';
        if (!ruin) R(); if (!barn && !ruin && !(reg && HOUSE_LOOK[reg])) R(); if (!barn && !(reg && HOUSE_LOOK[reg])) R(); R();   // the shared sequence moves on as before, so the rest of the level is unchanged
        const hm = HS.make(o, kind, reg, Lx, Lz);
        hm.position.set(o.x, hgt(o.x, o.y), o.y); hm.rotation.y = -(o.rot || 0) - (along ? 0 : Math.PI / 2);
        root.add(hm); houses3.push(hm);
        const c = hm.userData.chimL;
        if (c && L.world) { const a = hm.rotation.y; hm.userData.chim = [o.x + c[0] * Math.cos(a) + c[1] * Math.sin(a), o.y - c[0] * Math.sin(a) + c[1] * Math.cos(a), c[2]]; }
        continue;
      }
      const hw = ruin ? 1.1 : 2.6 + R() * 0.5, rh = Lz * 0.45;
      const roof = new T3.BufferGeometry(), hx = Lx / 2, hz = Lz / 2;   // flush with the walls: the slope is the slabs', so they cover it (no wall-coloured band at the eaves)
      const V = [[-hx, 0, -hz], [hx, 0, -hz], [hx, rh, 0], [-hx, rh, 0], [-hx, 0, hz], [hx, 0, hz]];
      const tri = (a, b, c) => [...V[a], ...V[b], ...V[c]];
      roof.setAttribute('position', new T3.Float32BufferAttribute([...tri(0, 3, 2), ...tri(0, 2, 1), ...tri(4, 5, 2), ...tri(4, 2, 3), ...tri(0, 4, 3), ...tri(1, 2, 5)], 3));
      roof.computeVertexNormals();
      const barn = kind === 'barn', reg = BLD ? BLD(o.x, o.y) : null, P_ = reg && HOUSE_LOOK[reg], wc = barn ? '#8b6a48' : ruin ? '#c9bea6' : P_ ? P_[0][Math.floor(RHL() * P_[0].length)] : WALLS[Math.floor(R() * WALLS.length)], rc = barn ? '#6e5a4a' : P_ ? P_[1][Math.floor(RHL() * P_[1].length)] : ROOFS[Math.floor(R() * ROOFS.length)], sh = ['#4f7a4a', '#6b4a2b', '#3f6a7a'][Math.floor(R() * 3)], top = hw + 0.35;
      const parts = [
        piece(box(Lx, top, Lz), wc, 0, top / 2, 0),                                                       // walls
        piece(box(Lx + 0.12, 0.75, Lz + 0.12), '#b9ae99', 0, 0.38, 0),                                      // stone plinth
        piece(roof, wc, 0, top, 0),                                                                         // gables
        piece(box(0.7, 1.5, 0.7), '#a39684', Lx * 0.28, top + rh * 0.7, -Lz * 0.12),                        // chimney
        piece(box(0.8, 0.12, 0.8), '#8d806f', Lx * 0.28, top + rh * 0.7 + 0.75, -Lz * 0.12),
        piece(box(1.0, 1.9, 0.08), '#5b3a22', 0, 1.0, Lz / 2 + 0.02),                                      // door
        piece(box(1.2, 0.12, 0.14), '#e9dfca', 0, 2.0, Lz / 2 + 0.05)                                       // lintel
      ];
      if (ruin) parts.length = 2;                                                                          // a ruin: broken walls, no roof
      const slope = Math.atan2(rh, Lz / 2), sl = Math.hypot(rh, Lz / 2) + 0.4;
      if (!ruin) {
      for (const sz of [-1, 1]) parts.push(piece(box(Lx + 0.55, 0.16, sl), rc, 0, top + rh / 2 + 0.02, sz * (Lz / 4 + 0.08), sz * slope, 0, 0));   // roof slabs with thickness
      parts.push(piece(box(Lx + 0.6, 0.12, 0.22), rc, 0, top + rh + 0.06, 0));                              // ridge
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const wx = sx * Lx * 0.3, wz = sz * (Lz / 2 + 0.02);
        parts.push(piece(box(0.75, 0.8, 0.06), '#3d5566', wx, hw * 0.62, wz));
        for (const k of [-1, 1]) parts.push(piece(box(0.36, 0.85, 0.05), sh, wx + k * 0.58, hw * 0.62, wz + sz * 0.02));   // shutters
        parts.push(piece(box(0.9, 0.08, 0.14), '#e9dfca', wx, hw * 0.62 - 0.46, wz + sz * 0.04));                         // sill
      }
      parts.push(piece(box(0.06, 0.8, 0.8), '#3d5566', Lx / 2 + 0.02, hw * 0.62, 0), piece(box(0.06, 0.8, 0.8), '#3d5566', -Lx / 2 - 0.02, hw * 0.62, 0));
      houseDetail(parts, Lx, Lz, top, rh, hw, slope, sl, rc, barn);
      }
      const hm = new T3.Mesh(merge(parts), MAT);
      hm.position.set(o.x, hgt(o.x, o.y) - 0.35, o.y); hm.rotation.y = -(o.rot || 0) - (along ? 0 : Math.PI / 2);
      hm.castShadow = hm.receiveShadow = true; root.add(hm); houses3.push(hm);
      if (!ruin && L.world) { const lx = Lx * 0.28, lz = -Lz * 0.12, a = hm.rotation.y;   // the chimney's top (the open world's smoke, visual audit, 3 December 2026)
        hm.userData.chim = [o.x + lx * Math.cos(a) + lz * Math.sin(a), o.y - lx * Math.sin(a) + lz * Math.cos(a), top + rh * 0.7 + 0.5]; }
    }
    // a level's few houses: all in full at once (the open world: tick), after link(), so that their gardens and woodpiles
    // know this level's roads (made before it, they read the free ground of the level opened before: gardens on the road)
    if (HS && !L.world && houses3.length) { HS.link(); for (const hm of houses3) HS.full(hm, true); }
    if (!L.world) buildClutter(L, gTex.image, root, items, trees);
    buildCountry(L, items, root);
    if (window.V3D_FOREST) try { V3D_FOREST.dress(L, items, root, { trees: gfx.trees, flora: gfx.flora }); } catch (e) { console.warn('forest3d:', e); }   // vegetation v4: tracks, banks, hedge banks
    if (LP) { LES = { ox: LP.at.ox, oy: LP.at.oy, h0: hgtW(LP.flat.x, LP.flat.y) }; root.position.set(-LES.ox, -LES.h0, -LES.oy); }
    scene.add(root);
    { // the minimap's ground (owner 2026-12-02, minimap.js): the painted ground with the woods, hedges and houses over it
      const MPX = Math.min(3, 4096 / Math.max(TW, TH)), mc = document.createElement('canvas'); mc.width = Math.round(TW * MPX); mc.height = Math.round(TH * MPX);
      const g = mc.getContext('2d'); g.drawImage(gTex.image, 0, 0, mc.width, mc.height);
      g.setTransform(MPX, 0, 0, MPX, PAD * MPX, PAD * MPX);
      g.fillStyle = 'rgba(52,96,40,.55)'; for (const t of trees) { g.beginPath(); g.arc(t.x, t.y, Math.max(1.1, t.r * 1.3), 0, 7); g.fill(); }
      g.fillStyle = 'rgba(62,108,46,.75)'; for (const [x, y] of bushes) g.fillRect(x - 0.6, y - 0.6, 1.2, 1.2);
      g.lineWidth = 0.4; g.strokeStyle = 'rgba(70,35,25,.85)'; g.fillStyle = '#b8563c';
      for (const it of items) if (it._k === 'building' && it.poly) { g.beginPath(); it.poly.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fill(); g.stroke(); }
      window.V3D_MINI = { cv: mc, pad: PAD, ppm: MPX, L: L0, px: PAD + (LES ? LES.ox : 0), py: PAD + (LES ? LES.oy : 0) };   // a lesson: the depot's ground round its map
    }
    world = { root, ov, ovCtx: ov.getContext('2d'), ovTex, L, trees, trunkCells, ghost, ghosted: new Set(), tset: { trunks, crowns, far, tshad, cshad, cmid, fshad, lod: -1, at: 0 },
      tiles, items, houses: houses3, at: null, atm: atmKey(L0) };
    floraBuilt = { trees: gfx.trees, flora: gfx.flora, river: gfx.river, ground: gfx.ground };
    layoutTrees();
    builtFor = L0;
  }

  // ---------- 8a. The tap on the shoulder while opening the files (owner 2026-11-24, view only) ----------
  // In his last step each man reaches out with his right hand to the man ahead of him (the same rank of the next file
  // in his direction of travel, or that file's other man when his own file mate has fallen); the outermost files tap
  // no one. The places and the timing are the web's (skRespace); the 3D port also held the man TAP_HOLD before facing
  // front, which is left out here to keep the web's timing.
  const TAPS = new Map(), TAP_LEAD = 0.3, TAP_T = 0.6;
  const _skRespace = skRespace;
  skRespace = function (anchor, gap) {
    TAPS.clear();
    const opening = gap > FRONT + 0.01 && co.members.length > 1;
    let plan = null;
    if (opening) {                                                               // the same frame and order as the web's skRespace
      const F = skFrame(), c = unitCentre(), files0 = [...new Set(co.members.map(m => m.file))], qf = {};
      for (const f of files0) { const ms = co.members.filter(m => m.file === f), l = ms.find(m => m.rank === 0) || ms[0]; qf[f] = (l.x - c.x) * F.rx + (l.y - c.y) * F.ry; }
      const files = files0.sort((a, b) => qf[b] - qf[a] || a - b), n = files.length, Q = files.map(f => qf[f]);
      const a = anchor === 'first' ? 0 : n - 1, mid = (Q[0] + Q[n - 1]) / 2;
      const D = files.map((f, j) => (anchor === 'centre' ? mid + ((n - 1) / 2 - j) * gap : Q[a] + (a - j) * gap) - Q[j]);
      plan = { F, files, D };
    }
    const r = _skRespace.apply(this, arguments);
    if (plan) {
      const { F, files, D } = plan;
      files.forEach((f, j) => {
        const d = D[j]; if (Math.abs(d) < 0.05) return;
        const ja = j - Math.sign(d); if (ja < 0 || ja >= files.length || Math.sign(D[ja]) !== Math.sign(d) || Math.abs(D[ja]) < 0.05) return;
        const mine = co.members.filter(m => m.file === f), ahead = co.members.filter(m => m.file === files[ja]);
        for (const m of mine) {
          const to = ahead.find(o => o.rank === m.rank) || (mine.length === 1 ? ahead[0] : null);
          if (to) TAPS.set(m, { to, x: m.x + F.rx * d, y: m.y + F.ry * d, t: -1 });
        }
      });
    }
    return r;
  };
  function tapOf(m) {
    const p = TAPS.get(m); if (!p) return 0;
    if (p.t < 0) { if (Math.hypot(m.x - p.x, m.y - p.y) > TAP_LEAD + 0.05) return 0; if (!co.members.includes(p.to)) { TAPS.delete(m); return 0; } p.t = 0; }
    p.t += FRAME_DT; if (p.t >= TAP_T) { TAPS.delete(m); return 0; }
    return p.t < 0.15 ? p.t / 0.15 : p.t < 0.35 ? 1 : 1 - (p.t - 0.35) / (TAP_T - 0.35);
  }

  // ---------- 8b. Trees round the men (owner 2026-11-25, view only; the web's men walk through its trees) ----------
  // Each man steps round a trunk he would walk into (unit_view.gd: TRUNK_CLEAR), and a tree that hides one of our men
  // turns translucent while it does (forest_ghost.gd), keeping its shadow.
  const TRUNK_CLEAR = 0.45, OFFSET_RATE = 8, GHOST_ALPHA = 0.22, SIGHT_H = [0.9, 1.6], SIGHT_MEN = 40;
  const OFF = new WeakMap();
  function stepRound(m, x0, y0) {
    const ox = LES ? LES.ox : 0, oy = LES ? LES.oy : 0, x = x0 + ox, y = y0 + oy;   // the trunks stand in the world's coordinates
    let px = x, py = y;
    const cx = Math.floor(x / 4), cy = Math.floor(y / 4);
    for (let j = cy - 1; j <= cy + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) {
      const L = world.trunkCells.get(i + ',' + j); if (!L) continue;
      for (const t of L) { const dx = px - t.x, dy = py - t.y, l = Math.hypot(dx, dy); if (l < TRUNK_CLEAR) { const k = l > 1e-4 ? TRUNK_CLEAR / l : 0; px = t.x + (k ? dx * k : TRUNK_CLEAR); py = t.y + dy * k; } }
    }
    let o = OFF.get(m); if (!o) { o = { x: 0, y: 0 }; OFF.set(m, o); }
    const k = Math.min(1, FRAME_DT * OFFSET_RATE); o.x += (px - x - o.x) * k; o.y += (py - y - o.y) * k;
    return [x0 + o.x, y0 + o.y];
  }
  // Whether the segment from the camera to p passes through tree t (crown as an ellipsoid, trunk as a thin post).
  function hides(t, cx, cy, cz, px, py, pz) {
    const dx = px - cx, dy = py - cy, dz = pz - cz;
    if (t.rx) {                                                                   // crown: squash y so the ellipsoid is a sphere
      const f = t.rx / t.ry, ox = cx - t.x, oy = (cy - t.cy) * f, oz = cz - t.y, vy = dy * f;
      const L2 = dx * dx + vy * vy + dz * dz, u = Math.max(0, Math.min(1, -(ox * dx + oy * vy + oz * dz) / (L2 || 1)));
      const qx = ox + dx * u, qy = oy + vy * u, qz = oz + dz * u;
      if (qx * qx + qy * qy + qz * qz < t.rx * t.rx) return true;
    }
    const L2 = dx * dx + dz * dz, u = Math.max(0, Math.min(0.97, ((t.x - cx) * dx + (t.y - cz) * dz) / (L2 || 1)));   // trunk
    const qx = cx + dx * u - t.x, qz = cz + dz * u - t.y, h = cy + dy * u;
    return qx * qx + qz * qz < 0.3 * 0.3 && h > t.base && h < t.top;
  }
  function ghostTrees() {
    const now = new Set(), men = co.members, n = men.length;
    if (n) {
      const LO = LES || { ox: 0, oy: 0, h0: 0 }, c = { x: cam3.position.x + LO.ox, y: cam3.position.y + LO.h0, z: cam3.position.z + LO.oy }, uc0 = unitCentre(), uc = { x: uc0.x + LO.ox, y: uc0.y + LO.oy }; let rad = 0;
      for (const m of men) rad = Math.max(rad, Math.hypot(m.x + LO.ox - uc.x, m.y + LO.oy - uc.y));
      const sx = uc.x - c.x, sz = uc.y - c.z, sl = sx * sx + sz * sz || 1;
      const near = (world.live || world.trees).filter(t => {                                     // trees near the line from the camera to the unit
        const u = Math.max(0, Math.min(1, ((t.x - c.x) * sx + (t.y - c.z) * sz) / sl)), qx = c.x + sx * u - t.x, qz = c.z + sz * u - t.y;
        const r = rad + (t.rx || 0) + 1; return qx * qx + qz * qz < r * r;
      });
      if (near.length) for (let i = 0; i < n; i += Math.max(1, Math.ceil(n / SIGHT_MEN))) {
        const m = men[i], g = hgt(m.x, m.y) + LO.h0;
        for (const t of near) if (!now.has(t)) for (const h of SIGHT_H) if (hides(t, c.x, c.y, c.z, m.x + LO.ox, g + h, m.y + LO.oy)) { now.add(t); break; }
      }
    }
    const old = world.ghosted;
    if (now.size === old.size && [...now].every(t => old.has(t))) return;
    world.ghosted = now;
    const G = world.ghost;
    for (const k in G) G[k].gm.count = G[k].sm.count = 0;
    for (const t of now) {
      for (const [k, mx] of [['trunks', t.tm], [t.v, t.cm]]) {
        const q = G[k]; if (!q || !mx || q.gm.count >= q.gm.instanceMatrix.count) continue;
        const j = q.gm.count++; q.sm.count++;
        q.gm.setMatrixAt(j, mx); q.sm.setMatrixAt(j, mx); if (k !== 'trunks' && t.col) q.gm.setColorAt(j, t.col);
      }
    }
    for (const k in G) { const q = G[k]; q.gm.visible = q.sm.visible = q.gm.count > 0; q.gm.instanceMatrix.needsUpdate = q.sm.instanceMatrix.needsUpdate = true; if (q.gm.instanceColor) q.gm.instanceColor.needsUpdate = true; }
    layoutTrees();
  }
  // The trees into their instanced meshes (3 December 2026): a near tree as its trunk and layered crown, a far one as
  // its low shape (flora.js), a see-through one only in the ghost copies. Called when a tree changes over (treeLodTick)
  // or turns see-through (ghostTrees); a few thousand matrices, well under a millisecond.
  // (23 December 2026, the great forests) An instanced mesh is drawn whole, so the trees behind the camera and beside the
  // view, two thirds of a forest, cost as much as those in sight. Only the trees within the view are laid out, and only
  // those whose shadow (their sphere, drawn out away from the sun) can reach it cast one. The view is widened by TV_PAD
  // metres and TV_ANG of the distance, and laid out again before it has moved or turned by that much (treesMoved).
  const TV = { P: [], pr: new T3.Matrix4(), fr: new T3.Frustum(), pos: new T3.Vector3(), dir: new T3.Vector3(), sun: new T3.Vector3(), d: new T3.Vector3(), all: false, n: 0, ms: 0, fov: 0, asp: 0, les: null, sh: 0 };
  const TV_PAD = 7, TV_ANG = 0.07;
  function treesMoved() {
    cam3.getWorldDirection(TV.d);
    return TV.les !== LES || TV.pos.distanceToSquared(cam3.position) > 25 || TV.dir.dot(TV.d) < 0.9991 || TV.sun.dot(SUN_DIR) < 0.9995 || Math.abs(TV.fov - cam3.fov) > 0.02 * TV.fov || Math.abs(TV.asp - cam3.aspect) > 0.02 * TV.asp;
  }
  function treeView() {
    cam3.updateMatrixWorld(); TV.pr.multiplyMatrices(cam3.projectionMatrix, cam3.matrixWorldInverse); TV.fr.setFromProjectionMatrix(TV.pr, cam3.coordinateSystem);
    TV.pos.copy(cam3.position); cam3.getWorldDirection(TV.dir); TV.sun.copy(SUN_DIR); TV.fov = cam3.fov; TV.asp = cam3.aspect; TV.les = LES; TV.sh = 1.4 / Math.max(0.12, SUN_DIR.y);
    TV.P = TV.fr.planes.slice(0, 4).map(p => [p.normal.x, p.normal.y, p.normal.z, p.constant - (LES ? p.normal.x * LES.ox + p.normal.y * LES.h0 + p.normal.z * LES.oy : 0)]);   // the four sides, in the trees' own coordinates
  }
  // 0: out of the view; 1: only its shadow may be seen; 2: in the view
  function treeSeen(t) {
    if (TV.all) return 2;                                                     // the checks (tools/float-audit.js) count every tree
    const r = t.vr || (t.vr = Math.max(t.rx * 1.2, t.ry * 1.15, t.cy - t.base) + 0.5), c = TV.pos, O = LES;
    const dx = t.x - (O ? O.ox : 0) - c.x, dz = t.y - (O ? O.oy : 0) - c.z, m = r + TV_PAD + TV_ANG * Math.sqrt(dx * dx + dz * dz), l = Math.min(90, (2 * r + 3) * TV.sh); let v = 2;
    for (const p of TV.P) {
      const d = p[0] * t.x + p[1] * t.cy + p[2] * t.y + p[3];
      if (d < -m) { v = 1; if (d - (p[0] * SUN_DIR.x + p[1] * SUN_DIR.y + p[2] * SUN_DIR.z) * l < -m) return 0; }
    }
    return v;
  }
  function layoutTrees() {
    const T = world.tset, { trunks, crowns, far, tshad, cshad, cmid, fshad } = T, ghosted = world.ghosted, t0 = performance.now();
    treeView(); for (const k in fshad) fshad[k].count = 0;
    trunks.count = 0; for (const k in crowns) crowns[k].count = 0; for (const k in far) far[k].count = 0; if (tshad) tshad.count = 0;
    for (const o of [cshad, cmid]) for (const k in o) o[k].count = 0;
    for (const t of world.live || world.trees) {                               // a large map: only the trees within SEE_FAR (streamTick)
      if (ghosted.has(t)) continue;                                              // drawn by the ghost copies only
      if (t.far && t.under) continue;                                           // the undergrowth (forest3d.js) is not drawn far off
      const see = treeSeen(t); if (!see) continue;
      if (tshad && t.sm && !t.under) tshad.setMatrixAt(tshad.count++, t.sm);     // its trunk's shadow, near or far
      if (t.far && far[t.fk]) { const m = far[t.fk], q = fshad[t.fk]; if (q) { q.setMatrixAt(q.count++, t.fm); if (see < 2) continue; } m.setMatrixAt(m.count, t.fm); m.setColorAt(m.count++, t.col); continue; }
      if (see < 2 && cshad[t.v]) { const q = cshad[t.v]; q.setMatrixAt(q.count++, t.cm); continue; }   // only its shadow
      if (t.tm) trunks.setMatrixAt(trunks.count++, t.tm);
      const cs = cshad[t.v]; if (cs) cs.setMatrixAt(cs.count++, t.cm);
      const c = (t.mid && cmid[t.v]) || crowns[t.v]; c.setMatrixAt(c.count, t.cm); c.setColorAt(c.count++, t.col);
    }
    for (const m of [trunks, ...Object.values(crowns), ...Object.values(far), ...Object.values(cshad), ...Object.values(cmid), ...Object.values(fshad), ...(tshad ? [tshad] : [])]) {
      m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
      if (m.count) m.computeBoundingSphere();                                    // the bounds follow the trees it now holds
    }
    TV.n++; TV.ms += performance.now() - t0;
  }
  // Far trees (gfx.treeLod: 'far', the change at 95 m, or 'near', at 55 m; as seen through the game's lens, so a wider
  // lens changes over sooner): checked four times a second, with 6 m of slack so a tree does not flicker between the two.
  const LOD_D = { far: 95, near: 55 }, LOD_NEAR = 74;                         // LOD_NEAR: the full shape, with every leaf, is drawn nearer than this
  function treeLodTick(now) {
    const T = world.tset, moved = treesMoved(); if (!Object.keys(T.far).length) { if (moved) layoutTrees(); return; }
    if (now - T.at < 250 && T.lod === gfx.treeLod) { if (moved) layoutTrees(); return; }
    const D = LOD_D[gfx.treeLod] || 0, k = Math.tan(cam3.fov * Math.PI / 360) / Math.tan(FOV0 * Math.PI / 360), c = cam3.position;
    let changed = T.lod !== gfx.treeLod; T.at = now; T.lod = gfx.treeLod;
    for (const t of world.live || world.trees) {
      const d = D ? Math.hypot(t.x - c.x - (LES ? LES.ox : 0), t.cy - c.y - (LES ? LES.h0 : 0), t.y - c.z - (LES ? LES.oy : 0)) * k : 0, f = D > 0 && !world.ghosted.has(t) && (t.far ? d > D - 6 : d > D + 6);
      const md = !world.ghosted.has(t) && (t.mid ? d > LOD_NEAR - 4 : d > LOD_NEAR + 4);
      if (f !== !!t.far || md !== !!t.mid) { t.far = f; t.mid = md; changed = true; }
    }
    if (changed || moved) layoutTrees();
  }

  // ---------- 9. Camera: the web camera (cam, zoom, rot) seen from the tilt ----------
  const VIEW_T = { x: 0, z: 0 };                                              // the ground point the camera looks at
  const ray = new T3.Raycaster(), PLANE = new T3.Plane(new T3.Vector3(0, 1, 0), 0), _hit = new T3.Vector3(), _ndc = new T3.Vector2();
  // the height the game camera looks at: the mean of the ground round the view's centre (on the open world only),
  // eased in time; and the ground under a screen point, found by marching along the ray over hgt() (v4 ground)
  const VY = { y: 0, at: 0, L: null };
  function viewY(tx, tz) {
    if (!BAKE) { VY.y = 0; VY.L = null; return 0; }
    let m = 0; for (const [dx, dz] of [[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9]]) m += hgt(tx + dx, tz + dz); m /= 5;
    const now = performance.now(), dt = Math.min(0.5, (now - VY.at) / 1000); VY.at = now;
    if (VY.L !== level) { VY.L = level; VY.y = m; } else if (dt > 0) VY.y += (m - VY.y) * Math.min(1, dt * 6);
    return VY.y;
  }
  const _rp = new T3.Vector3();
  function rayGround(out) {
    if (!BAKE) return ray.ray.intersectPlane(PLANE, out);
    const o = ray.ray.origin, d = ray.ray.direction; let t0 = 0, t = 1, step = 2;
    for (let n = 0; n < 900 && t < 4000; n++) {
      ray.ray.at(t, _rp);
      if (_rp.y <= hgt(_rp.x, _rp.z)) { let a = t0, b = t; for (let q = 0; q < 12; q++) { const c = (a + b) / 2; ray.ray.at(c, _rp); if (_rp.y <= hgt(_rp.x, _rp.z)) b = c; else a = c; } return ray.ray.at(b, out); }
      t0 = t; step = Math.max(1, t * 0.015); t += step;
      if (d.y >= 0 && _rp.y > o.y + 200) break;
    }
    return ray.ray.intersectPlane(PLANE, out);
  }
  function placeCamera() {
    const W = canvas.width, H = canvas.height;
    if (glc.width !== Math.round(W * R3.getPixelRatio()) || glc.height !== Math.round(H * R3.getPixelRatio())) R3.setSize(W, H, true);
    cam3.aspect = W / Math.max(1, H);
    const CI = [window.V3D_BENCH, window.V3D_PARTY, window.V3D_STORY, window.V3D_CTX, window.V3D_VISTA, window.V3D_OPEN].find(c => c && c.on && c.cam) || window.V3D_CINE;   // a story scene (interlude.js), a level's context cinematic (context.js) or the menu's (cinema.js)   // a level's context cinematic (context.js) or the menu's (cinema.js)
    CINE.focus = 0;
    if (CI && CI.on && CI.cam) {                                        // the cinematic's own camera
      const q = CI.cam; cam3.fov = q.fov;
      cam3.position.set(q.px, hgt(q.px, q.pz) + q.ph, q.pz); cam3.up.set(0, 1, 0); cam3.lookAt(q.ax, hgt(q.ax, q.az) + q.ah, q.az);
      cam3.near = 0.3; cam3.far = 900; cam3.updateProjectionMatrix(); cam3.updateMatrixWorld(); VIEW_T.x = q.ax; VIEW_T.z = q.az;
      scene.fog.near = q.fogN || 45; scene.fog.far = q.fogF || 280;
      if (CI !== window.V3D_BENCH || CI.dof) CINE.focus = Math.hypot(q.ax - q.px, hgt(q.ax, q.az) + q.ah - hgt(q.px, q.pz) - q.ph, q.az - q.pz);   // depth of field: on the point looked at
      sunBox(q.ax, 0, q.az, 70);
      return;
    }
    cam3.fov = FOV0;
    const tx = (cam.x + W / 2) / M, tz = (cam.y + H / 2) / M, d = (H / M / 2) / Math.tan(cam3.fov * Math.PI / 360);
    const fx = -Math.sin(rot), fz = -Math.cos(rot);                     // map direction that is up on the screen
    // v4 ground: the camera looks at the ground's own height (the open world's relief reaches 30 m), eased over a
    // quarter of a second so that it glides over the hills; elsewhere the ground stays near 0 and so does this
    const gy = viewY(tx, tz);
    cam3.position.set(tx - fx * d * Math.cos(tilt), gy + d * Math.sin(tilt), tz - fz * d * Math.cos(tilt));
    cam3.up.set(0, 1, 0); cam3.lookAt(tx, gy, tz);
    cam3.near = Math.max(0.3, d * 0.02); cam3.far = d * 12 + 400; cam3.updateProjectionMatrix(); cam3.updateMatrixWorld();
    VIEW_T.x = tx; VIEW_T.z = tz;
    const fk = ATM ? ATM.fog : [1, 1]; scene.fog.near = d * 1.0 * fk[0]; scene.fog.far = (d * 3.4 + 50) * fk[1];
    if (world && world.tiles) { scene.fog.far = Math.min(scene.fog.far, SEE_FAR - 30); scene.fog.near = Math.min(scene.fog.near, scene.fog.far * 0.45); }   // a large map: the haze closes before the trees and houses end
    sunBox(tx, gy, tz, Math.min(140, Math.max(40, Math.ceil(d * 1.1 / 10) * 10)));   // the shadow box follows the view (its size in 10 m steps)
  }
  // The sun's shadow box, centred on (x, y, z) and snapped to the shadow map's texels (owner, 18 December 2026: «les ombres
  // dels murs onegen com si fossin arbres»): a box that slid with the view sampled the map at a new fraction of a texel
  // every frame, so a straight shadow (a wall, a house) crawled along its edges as the view followed the column. The
  // centre is moved, across the light only, to the nearest texel, so the map's texels stay put on the ground; the size
  // only changes in steps. (The cascades of Alta snap their own boxes: CSMShadowNode.)
  const _sbR = new T3.Vector3(), _sbU = new T3.Vector3(), _sbC = new T3.Vector3();
  function sunBox(x, y, z, S) {
    const L = SUN_DIR, tex = 2 * S / (sun.shadow.mapSize.x || 2048);
    _sbR.set(L.z, 0, -L.x); if (_sbR.lengthSq() < 1e-6) _sbR.set(1, 0, 0); _sbR.normalize(); _sbU.crossVectors(L, _sbR).normalize();
    _sbC.set(x, y, z); const r = _sbC.dot(_sbR), u = _sbC.dot(_sbU);
    _sbC.addScaledVector(_sbR, Math.round(r / tex) * tex - r).addScaledVector(_sbU, Math.round(u / tex) * tex - u);
    sun.target.position.copy(_sbC); sun.position.set(_sbC.x + L.x * 120, _sbC.y + L.y * 120, _sbC.z + L.z * 120);
    const c = sun.shadow.camera; if (c.left !== -S || c.far !== 320) { Object.assign(c, { left: -S, right: S, top: S, bottom: -S, near: 1, far: 320 }); c.updateProjectionMatrix(); }
  }
  // Screen <-> map, used by the web for clicks, the alignment pick and the speech bubbles.
  toWorldPx = function (sx, sy) {
    _ndc.set(sx / canvas.width * 2 - 1, -(sy / canvas.height) * 2 + 1); ray.setFromCamera(_ndc, cam3);
    if (!rayGround(_hit)) { ray.ray.at(1e4, _hit); }
    return { x: _hit.x * M, y: _hit.z * M };
  };
  // Zoom towards the cursor in 3D (owner 2026-12-02): the web's setZoom moved the camera with its flat 2D formula,
  // so near the horizon, where the cursor's ray meets the ground far away, the camera flew off. Here the ground
  // point under the cursor is found before and after the zoom and the camera is shifted by the difference; a
  // point beyond twice the view's depth, or none at all, zooms about the centre.
  const groundAt = (sx, sy) => { _ndc.set(sx / canvas.width * 2 - 1, -(sy / canvas.height) * 2 + 1); ray.setFromCamera(_ndc, cam3); return rayGround(_hit) ? { x: _hit.x, z: _hit.z } : null; };
  setZoom = function (z, sx, sy) {
    z = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, z));
    const W = canvas.width, H = canvas.height, tx = (cam.x + W / 2) / M, tz = (cam.y + H / 2) / M;
    placeCamera(); let a = groundAt(sx, sy);
    const reach = 2 * (H / M / 2) / Math.tan(FOV0 * Math.PI / 360);
    if (a && Math.hypot(a.x - tx, a.z - tz) > reach) a = null;
    zoom = z; M = BASE_M * zoom;
    cam.x = tx * M - W / 2; cam.y = tz * M - H / 2;
    if (a) { placeCamera(); const b = groundAt(sx, sy); if (b) { cam.x += (a.x - b.x) * M; cam.y += (a.z - b.z) * M; } }
    clampCam();
  };
  toScreen = function (wx, wy) { _v.set(wx / M, BAKE ? hgt(wx / M, wy / M) : 0, wy / M).project(cam3); return { x: (_v.x + 1) / 2 * canvas.width, y: (1 - _v.y) / 2 * canvas.height }; };
  function proj(x, y, z) { _v.set(x, y, z).project(cam3); return { x: (_v.x + 1) / 2 * canvas.width, y: (1 - _v.y) / 2 * canvas.height, ok: _v.z < 1 }; }

  // ↑ / ↓ tilt instead of zooming (owner decision, docs/PORT_AUDIT.md §10); ← → still turn the map.
  const _updateRot = updateRot;
  updateRot = function (dt) {
    const u = keysDown.delete('ArrowUp'), d = keysDown.delete('ArrowDown');
    if (u || d) { tilt = Math.max(TILT_MIN, Math.min(TILT_MAX, tilt + ((u ? 1 : 0) - (d ? 1 : 0)) * 0.9 * dt)); INPUT.keyZoom = true; }   // the camera guide's ↑ ↓ step
    _updateRot(dt);
    if (u) keysDown.add('ArrowUp'); if (d) keysDown.add('ArrowDown');
  };
  // Right-button drag also tilts.
  let rDrag = null;
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => { if (e.button === 2) { rDrag = { y: e.clientY, t: tilt }; e.stopImmediatePropagation(); } }, true);
  window.addEventListener('pointermove', e => { if (rDrag) tilt = Math.max(TILT_MIN, Math.min(TILT_MAX, rDrag.t + (e.clientY - rDrag.y) * 0.006)); });
  window.addEventListener('pointerup', e => { if (e.button === 2) rDrag = null; });
  const _showScreen = showScreen;
  showScreen = function (name) { glc.style.display = name === 'game' || (name === 'title' && window.V3D_CINE && V3D_CINE.on) ? 'block' : 'none'; return _showScreen.apply(this, arguments); };

  // ---------- rain (level.rain; campaign 1 level 10): short grey streaks falling round the camera's target ----------
  const RAIN_N = 2600, RAIN = (() => {
    const g = new T3.BufferGeometry(), p = new Float32Array(RAIN_N * 6);
    g.setAttribute('position', new T3.BufferAttribute(p, 3));
    const m = new T3.LineSegments(g, new T3.LineBasicMaterial({ color: 0xc9d2d8, transparent: true, opacity: 0.45, depthWrite: false }));
    m.frustumCulled = false; m.visible = false; scene.add(m);
    return { m, p, d: Array.from({ length: RAIN_N }, () => ({ x: 0, y: -1, z: 0 })) };
  })();
  function rainTick() {
    const on = !!(level && (level.rain || (level.wx && level.wx.rain)) && gfx.rain !== false); RAIN.m.visible = on; if (!on) return;
    const c = co.members.length ? unitCentre() : { x: level.w / 2, y: level.h / 2 }, R = 38, dt = Math.min(0.05, FRAME_DT), p = RAIN.p;
    RAIN.d.forEach((q, i) => {
      if (q.y < 0 || Math.abs(q.x - c.x) > R || Math.abs(q.z - c.y) > R) { q.x = c.x + (Math.random() * 2 - 1) * R; q.z = c.y + (Math.random() * 2 - 1) * R; q.y = q.y < -0.5 ? Math.random() * 26 : 22 + Math.random() * 4; }
      q.y -= 13 * dt; q.x += 1.1 * dt;
      const j = i * 6; p[j] = q.x; p[j + 1] = q.y; p[j + 2] = q.z; p[j + 3] = q.x - 0.06; p[j + 4] = q.y + 0.55; p[j + 5] = q.z;
    });
    RAIN.m.geometry.attributes.position.needsUpdate = true;
  }

  // ---------- 9a. A large map (level.world): the ground tiles, the trees and houses near the camera ----------
  function bbOf(it) {                                                         // the box of an item (its points, with a margin)
    if (it._bb) return it._bb;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, n = 0;
    const pt = (x, y) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); };
    const scan = (v, d) => {
      if (!v || d > 5 || n++ > 20000) return;
      if (Array.isArray(v)) {
        if (typeof v[0] === 'number' && typeof v[1] === 'number') { pt(v[0], v[1]); return; }
        if (typeof v[0] === 'string' && typeof v[1] === 'number' && typeof v[2] === 'number') pt(v[1], v[2]);
        for (const e of v) if (e && typeof e === 'object') scan(e, d + 1);
        return;
      }
      if (typeof v === 'object') { if (typeof v.x === 'number' && typeof v.y === 'number') pt(v.x, v.y); for (const k of ['pts', 'poly', 'trees']) if (v[k]) scan(v[k], d + 1); }
    };
    scan(it._a, 0); if (it.trees) scan(it.trees, 0); if (it.poly) scan(it.poly, 0);
    const m = 24; return it._bb = x0 === Infinity ? [-1e9, -1e9, 1e9, 1e9] : [x0 - m, y0 - m, x1 + m, y1 + m];
  }
  // in two steps on two frames (V3D_PERF, 9 December 2026: a tile took 150 to 200 ms in one frame): the texture is
  // painted, then the next frame the material and the tufts and stones are made
  const TILE_MS = { n: 0, paint: 0, clutter: 0, peak: 0 };
  function tileLoad(T) {
    const L = world.L, mg = 3, rc = { x0: T.x0 - mg, y0: T.z0 - mg, w: TILE_G + 2 * mg, h: TILE_G + 2 * mg }, t0 = performance.now();
    const its = world.items.filter(it => { const b = bbOf(it); return b[2] >= rc.x0 && b[0] <= rc.x0 + rc.w && b[3] >= rc.y0 && b[1] <= rc.y0 + rc.h; });
    const tex = paintGround(L, its, rc, TPX);
    T.step = { rc, its, tex }; TILE_MS.paint = performance.now() - t0;
  }
  function tileLoad2(T) {
    const L = world.L, { rc, its, tex } = T.step, t0 = performance.now(); T.step = null;
    // the drawn mesh has the tile's own uv (0 to 1): the whole map's uv, scaled up to one tile, lacks the precision (23 December 2026: a fine lattice over the grass)
    const mat = new T3.MeshLambertMaterial({ map: tex, vertexColors: true, flatShading: true });
    T.mesh.material = mat;
    const cl = { grass: new T3.Group(), stones: new T3.Group() };
    buildClutter(L, tex.image, null, its, world.trees.filter(t => t.x > rc.x0 - 12 && t.x < rc.x0 + rc.w + 12 && t.y > rc.y0 - 12 && t.y < rc.y0 + rc.h + 12), rc, TPX, cl, 0.42);
    clutter.grass.add(cl.grass); clutter.stones.add(cl.stones);
    T.hi = { tex, mat, cl };
    if (gfx.ground !== 'plain' && window.V3D_RELIEF && BAKE) {                  // v4 ground: the near tile in smaller facets (terrain.js)
      // its own mesh beside the coarse one, which leaves the drawn layer meanwhile (the renderer keeps each mesh's
      // geometry and material; the coarse mesh keeps the shared ground material, so nothing it holds is disposed)
      T.hi.fine = V3D_RELIEF.fine(T.mesh.geometry, hgt, { T3, flat: BAKE.flat, x0: rc.x0, z0: rc.y0, w: rc.w, h: rc.h });
      const fm = T.hi.fineMesh = new T3.Mesh(T.hi.fine, mat); fm.receiveShadow = true; world.root.add(fm);
      T.mesh.material = T.gm; T.mesh.layers.set(31);
    } else {                                                                    // the plain ground: the coarse facets with the tile's own uv
      const G0 = T.mesh.geometry, p = G0.attributes.position, uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) { uv[2 * i] = (p.getX(i) - rc.x0) / rc.w; uv[2 * i + 1] = 1 - (p.getZ(i) - rc.y0) / rc.h; }
      const G = T.hi.fine = new T3.BufferGeometry(); for (const k in G0.attributes) if (k !== 'uv') G.setAttribute(k, G0.attributes[k].clone()); G.setAttribute('uv', new T3.BufferAttribute(uv, 2)); if (G0.index) G.setIndex(G0.index.clone());
      G.computeBoundingSphere(); const fm = T.hi.fineMesh = new T3.Mesh(G, mat); fm.receiveShadow = true; world.root.add(fm);
      T.mesh.material = T.gm; T.mesh.layers.set(31);
    }
    TILE_MS.clutter = performance.now() - t0; TILE_MS.n++; TILE_MS.peak = Math.max(TILE_MS.peak, TILE_MS.paint, TILE_MS.clutter);
  }
  // A dropped tile's texture, material and clutter are disposed a few frames later, not at once: the renderer's
  // nested passes (shadows, reflections) may still hold the old material for the frame, and a texture disposed under
  // them made WebGPU stop drawing ("Invalid value used as weak map key", 3 December 2026).
  const TILE_BIN = [];
  function tileDrop(T) {
    if (!T.hi) return;
    T.mesh.material = T.gm; if (T.hi.fineMesh) { world.root.remove(T.hi.fineMesh); T.mesh.layers.set(0); }
    for (const g of [T.hi.cl.grass, T.hi.cl.stones]) if (g.parent) g.parent.remove(g);
    TILE_BIN.push({ hi: T.hi, n: 4 }); T.hi = null;
  }
  function tileBin() {
    for (let i = TILE_BIN.length - 1; i >= 0; i--) {
      const b = TILE_BIN[i]; if (--b.n > 0) continue;
      b.hi.tex.dispose(); b.hi.mat.dispose(); if (b.hi.fine) b.hi.fine.dispose();
      for (const g of [b.hi.cl.grass, b.hi.cl.stones]) g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); });
      TILE_BIN.splice(i, 1);
    }
  }
  function tileTick(tx, tz, ms = 1) {
    tileBin();
    const half = world.tiles.find(T => T.step);                                // a tile painted last frame: its second step first
    if (half) { tileLoad2(half); return; }
    let load = null, best = TILE_NEAR;
    for (const T of world.tiles) {
      const dx = Math.max(T.x0 - tx, 0, tx - T.x0 - TILE_G), dz = Math.max(T.z0 - tz, 0, tz - T.z0 - TILE_G), d = Math.hypot(dx, dz);
      if (T.hi && d > TILE_FAR) tileDrop(T);
      else if (!T.hi && d < best) { best = d; load = T; }
    }
    if (load && (ms > 0 || best < TILE_G * 0.5)) tileLoad(load);               // one a frame, within the stream budget (V3D_PERF) unless the view stands on it
  }
  // The open world's chimneys smoke (visual audit, 3 December 2026): a slow puff now and then from the houses near the
  // view, more at the hours of the fire (morning and evening), little in the heat of the day, none deep in the night.
  let chimAt = 0;
  function chimneyTick(now) {
    if (now - chimAt < 350 || !world.houses.length) return; chimAt = now;
    const h = level && level.tod ? level.tod() : 12, rate = h < 5 || h > 23 ? 0 : h < 9 || h > 17 ? 1 : 0.45;
    if (!rate || FX.length > 400) return;
    for (const m of world.houses) {
      const c = m.userData.chim; if (!c || !m.visible || Math.abs(c[0] - VIEW_T.x) > 130 || Math.abs(c[1] - VIEW_T.z) > 130) continue;
      if (Math.random() > 0.07 * rate) continue;
      FX.push({ k: 'smoke', x: c[0] + (Math.random() - 0.5) * 0.2, y: c[1] + (Math.random() - 0.5) * 0.2, h: c[2], vx: 0, vy: 0, r0: 0.08, g: 0.5, up: 3.5, t: 0, life: 3.5 + Math.random() * 1.5 });
    }
  }
  // the trees within SEE_FAR of the view's centre are packed at the front of the instanced meshes (again after every
  // 40 m); the others are not drawn. The houses farther than SEE_FAR are hidden.
  function streamTick(tx, tz) {
    const a = world.at; if (a && Math.hypot(a[0] - tx, a[1] - tz) < 40) return;
    world.at = [tx, tz];
    SEE_FAR = gfx.far === 'near' ? 260 : 430;
    const G = world.ghost, R2 = SEE_FAR * SEE_FAR;
    for (const k in G) { G[k].gm.count = G[k].sm.count = 0; G[k].gm.visible = G[k].sm.visible = false; }
    world.ghosted = new Set();
    world.live = world.trees.filter(t => { const dx = t.x - tx, dz = t.y - tz; return dx * dx + dz * dz <= R2; });
    layoutTrees();
    for (const h of world.houses) h.visible = Math.hypot(h.position.x - tx, h.position.z - tz) < SEE_FAR + 20;
    // Every other piece of the map's scenery (fences, walls, merged props, bank stones, road ribbons...) is hidden too
    // beyond SEE_FAR (owner, 9 December 2026: about 3 000 of them were drawn far into the haze, each a draw call).
    if (!world.cull) {
      const H = new Set(world.houses), box = new T3.Box3(), sp = new T3.Sphere(); world.cull = [];
      const take = o => { if (H.has(o) || (o.isInstancedMesh && !(o.parent && o.parent.userData.chunked)) || !o.visible) return; box.setFromObject(o); if (box.isEmpty()) return; box.getBoundingSphere(sp); world.cull.push({ o, x: sp.center.x + (LES ? LES.ox : 0), z: sp.center.z + (LES ? LES.oy : 0), r: sp.radius }); };   // (a lesson at its place: in the world's coordinates)
      world.root.updateMatrixWorld(true);
      for (const c of world.root.children) { if (c.name === 'roads3d' || c.userData.chunked || (c.isGroup && c.children.length > 40)) c.children.forEach(take); else take(c); }
      for (const q of world.cull) q.detail = q.o.parent && q.o.parent.userData.kind === 'detail';   // V3D_PERF chunks of small things: the preset's detail distance
    }
    const DET = window.V3D_PERF ? Math.min(SEE_FAR, V3D_PERF.budget().detail) : SEE_FAR;
    for (const q of world.cull) {
      const d = Math.hypot(q.x - tx, q.z - tz) - q.r, on = d < (q.detail ? DET : SEE_FAR) + 30, f = q.o.userData.farMesh, nr = !f || d < q.o.userData.farAt;
      q.o.visible = on && nr; if (f) f.visible = on && !nr;                      // a cell of instances with a plainer far shape (perf3d.js, chunk.instanced)
    }
  }

  // The streamed builders of the open world on the one scheduler of perf3d.js (V3D_PERF.stream): each is given what is
  // left of the frame's budget, and the preset's distances for the full houses and the forts' near stones.
  if (window.V3D_PERF) {
    const PS = V3D_PERF.stream;
    PS.add('tiles', (x, z, ms) => { if (world && world.tiles) tileTick(x, z, ms); }, 3);
    PS.add('houses', (x, z, ms) => { const H = window.V3D_HOUSES; if (!H || !world || !world.tiles) return; H.near = V3D_PERF.budget().houseNear; H.budget = ms; H.tick(x, z); }, 2);
    PS.add('forts', (x, z, ms) => { const F = window.V3D_FORT; if (!F || !world || !world.tiles) return; F.near = V3D_PERF.budget().fortNear; F.budget = ms; F.tick(x, z); }, 1);
  }

  // Which way every unit faces (owner, 23 December 2026): in a lesson or a battle, a flat chevron on the ground ahead of
  // the front of each unit, always on: gold for ours, blue for our friends, red for the enemy. View only.
  const FACEM = new WeakMap();
  function facingMarks(ctx, M) {
    if (!level || level.world || level.walk || level.interlude || screen !== 'game') return;
    const fc = fogAt(), fogR = fc && fc.r;
    const mark = (u, men, h, fill, edge) => {
      if (men.length < 1 || !Number.isFinite(h)) return;
      const fx = Math.cos(h), fy = Math.sin(h), rx = -fy, ry = fx; let f1 = -Infinity, l0 = Infinity, l1 = -Infinity;
      for (const m of men) { const f = m.x * fx + m.y * fy, l = m.x * rx + m.y * ry; if (f > f1) f1 = f; if (l < l0) l0 = l; if (l > l1) l1 = l; }
      const f = f1 + 1.5, l = (l0 + l1) / 2, x = f * fx + l * rx, y = f * fy + l * ry, w = 1.25;
      let s = FACEM.get(u); if (!s || Math.hypot(s.x - x, s.y - y) > 25) { s = { x, y, h }; FACEM.set(u, s); }
      const q = Math.min(1, FRAME_DT * 7); s.x += (x - s.x) * q; s.y += (y - s.y) * q; s.h += Math.atan2(Math.sin(h - s.h), Math.cos(h - s.h)) * q;
      ctx.save(); ctx.translate(s.x * M, s.y * M); ctx.rotate(s.h); ctx.scale(M, M);
      ctx.beginPath(); ctx.moveTo(0, -w); ctx.lineTo(1.05, 0); ctx.lineTo(0, w); ctx.lineTo(0, w * 0.5); ctx.lineTo(0.55, 0); ctx.lineTo(0, -w * 0.5); ctx.closePath();
      ctx.lineJoin = 'round'; ctx.lineWidth = 0.26; ctx.strokeStyle = edge; ctx.stroke(); ctx.fillStyle = fill; ctx.fill(); ctx.restore();
    };
    const ownH = u => u === co && u.state === 'auto' && window.V3D_CADRE ? V3D_CADRE.state.h : u.members.length ? u.members[0].h : NaN;
    if (!co.alignPick) mark(co, co.members, ownH(co), '#f0c75e', 'rgba(31,42,84,.85)');
    if (typeof SQ !== 'undefined' && SQ && SQ.G && SQ.G.members) mark(SQ.G, SQ.G.members, ownH(SQ.G), '#f0c75e', 'rgba(31,42,84,.85)');
    const others = (list, fill, edge, fog) => { for (const u of list) {
      if (u.routed || u.gun || GUNS.some(g => g.crewUnit === u)) continue;
      const men = u.men.filter(m => m.alive && !m.gone && !m.fl && !(fog && fc && Math.hypot(m.x - fc.x, m.y - fc.y) > fogR)); if (men.length) mark(u, men, u.about ? men[0].h ?? u.h : u.h, fill, edge);
    } };
    others(ALLY, '#8fb6ee', 'rgba(20,34,74,.8)', false); others(ENEMY, '#e2584a', 'rgba(70,12,10,.8)', true);
  }

  // ---------- 10. Each frame ----------
  function armOf(m, u = co) { return u.sk ? (u === co ? skArm(m) : m.rl ? 'charge' : 'apprete') : u.reloading && m.rl ? 'charge' : u.arm === 'volonte' ? ((m.file * 7 + m.rank * 3) % 4 ? 'volonte' : 'portez') : u.arm; }   // at will: most slope it, a few keep it on the left shoulder
  let lastT = performance.now(), lastSim = 0, FARH = null;
  function frame() {
    const now = performance.now(), simT = STAT.t, dSim = simT - lastSim;            // simulation time when it runs, real time when paused
    FRAME_DT = Math.min(0.1, Math.max(0.001, dSim > 0 && dSim < 1 ? dSim : (now - lastT) / 1000)); lastT = now; lastSim = simT;
    if (dSim > 0 && dSim < 1) SIM_T += dSim;   // the view's own motion (fanion, captain) stops while the game is paused
    if (!level) return;
    if (builtFor !== level || floraBuilt.trees !== gfx.trees || floraBuilt.flora !== gfx.flora || floraBuilt.river !== gfx.river || floraBuilt.ground !== gfx.ground) buildWorld(level);
    glc.style.display = 'block';
    placeCamera();
    if (window.V3D_RELIEF) {                                                    // v4 ground: the far hills on the horizon (terrain.js)
      if (!FARH) { FARH = V3D_RELIEF.farHills(T3); scene.add(FARH.group); }
      FARH.update(cam3, scene.fog, VY.y, gfx.ground !== 'plain', AIR.on.value > 0.5 ? AIR.far.value : null);
    }
    if (world.tiles) {
      const vx = VIEW_T.x + (LES ? LES.ox : 0), vz = VIEW_T.z + (LES ? LES.oy : 0);   // a lesson at its place: the world streams in its own coordinates
      WSTAT++;
      try {
        streamTick(vx, vz);
        if (window.V3D_PERF) V3D_PERF.stream.tick(vx, vz);             // the tiles, houses and forts (and any later builder) share one budget a frame (perf3d.js)
        else { tileTick(vx, vz); if (window.V3D_HOUSES) V3D_HOUSES.tick(vx, vz); if (window.V3D_FORT) V3D_FORT.tick(vx, vz); }
      } finally { WSTAT--; }
    }
    if (world.tiles && !LES) chimneyTick(now);
    {                                                                   // a night level's opening cinematic is lit brighter than its play (owner, 22 December 2026)
      const X = window.V3D_CTX;
      R3.toneMappingExposure = (ATM || LIGHTS[gfx.light] || LIGHTS.gold).exp * (level && level.night && X && X.on && X.cam ? 2.2 : 1);
    }
    if (FOGP.on) { const F = fogAt(); if (F) { FOGP.c.set(F.x, F.y); FOGP.r = F.r; } }
    rainTick();
    ghostTrees();
    treeLodTick(now);
    todTick(); skyTick(FRAME_DT);
    KIT.watch = co.members.length ? unitCentre() : null;                                        // the beasts of country.js look at the column
    if (KIT.tick) KIT.tick(FRAME_DT, SIM_T);                                                    // the mills and the beasts (country.js)

    // the men: our company, the AI units (allies of the 9e and the Austrians), the cadre, the dead
    const idx = {}, shared = { m: { n: 0 }, blob: { n: 0 }, sab: { n: 0 }, pk: { n: 0 } };
    for (const k of Object.keys(MEN)) idx[k] = Object.assign({ b: 0, l: 0, a: 0 }, shared);
    const put = (k, m, x, y, h, pose, fall, ld, extra, g) => { const I = idx[k]; if (I.b >= MAXMEN) return; if (!fall) [x, y] = stepRound(m, x, y);
      if (!fall && civOn(k)) { civPut(k, m, x, y, h, anim(m, x, y, g), extra, shared.blob); return; }
      const w = k;
      if (!fall && skOn(w, extra)) { skPut(w, m, x, y, h, anim(m, x, y, g), pose, ld ?? 1, extra, shared.blob); return; }
      putMan(MEN[k], I, x, y, h, anim(m, x, y, g), pose, fall || 0, ld ?? 1, extra); };
    skBegin();
    stepCadences();
    const arms = armMode();   // (m.armed: a man who keeps his musket while the others' are stacked, the camp's guard: bivouac.js)
    if (TAPS.size && co.state !== 'auto') for (const [m, p] of TAPS) if (p.t < 0) TAPS.delete(m);   // a new order: no more taps pending
    for (const k in INS) INS[k].count = 0;
    const ours = (u) => { for (const m of u.members) { if (m.away) continue; const tp = u === co && TAPS.size ? tapOf(m) : 0, ins = ROLL.get(m); put(m.uni || 'fr', m, m.x, m.y, m.h + (m.hd || 0), arms ? POSE[armOf(m, u)] || POSE.portez : m.armed ? POSE[m.armed] || POSE.portez : null, 0, m.ld ?? 1, !arms && !m.armed ? { tap: tp, ins, bare: m.work ? 'work' : true } : tp || ins ? { tap: tp, ins } : null, cadence(u)); } };
    ours(co); if (typeof SQ !== 'undefined' && SQ && SQ.G && SQ.G.members) ours(SQ.G);
    if (window.V3D_EXTRA) { for (const u of V3D_EXTRA) if (u !== co && u.members && !(typeof SQ !== 'undefined' && SQ && u === SQ.G)) ours(u); V3D_EXTRA.clear(); }   // other units the level draws as ours (drawCo inside withCo), e.g. the guard squad of campaign 1 level 4
    const aiPose = (u) => u.script ? (u.rest ? POSE.repose : POSE.portez) : u.ai ? (u.ph === 'aim' || u.ph === 'fire' ? POSE.joue : u.ph === 'load' && u.reload > 0 ? POSE.charge : POSE.portez) : (u.shoots && u.alert && u.reload > 0 ? POSE.charge : u.aimT > 0 ? POSE.joue : POSE.portez);
    const aiLd = (u) => u.reloadMax ? Math.max(0, Math.min(1, 1 - u.reload / u.reloadMax)) : 0.5;
    // French line units (the demi-brigades, campaign 1 level 1's army at the ford) wear the line fusilier's figure;
    // the 9e's own other companies keep the chasseur's
    const allyUni = (a) => a.uni || ((a.flag && a.flag[0] === 'f') || a.name === 'Exèrcit francès' ? 'ln' : 'al');
    for (const a of ALLY) for (const m of a.men) if (m.alive) put(allyUni(a), m, m.x, m.y, m.h ?? a.h, aiPose(a), 0, aiLd(a), null, cadence(a));
    // Level 8's friendly column (level.column): the web draws it in drawColumn as blue discs, rows 0.6 m apart and
    // files FRONT apart; the 3D view left it out (16 December 2026). Drawn here at the same places as line fusiliers;
    // the front rank stands at Joue while its own volley's flashes are on the field.
    const LC = level && level.column;
    if (LC) {
      const men = COLMEN.get(LC) || COLMEN.set(LC, []).get(LC), c = Math.cos(LC.h || 0), sn = Math.sin(LC.h || 0), g = cadence(LC);
      const fire = FX.some(f => f.k === 'shot' && Math.abs(f.x - (LC.cx + 1.25)) < 0.3 && Math.abs(f.y - LC.cy) < LC.cols * FRONT);
      let i = 0;
      for (let r = 0; r < LC.rows; r++) for (let f = 0; f < LC.cols; f++, i++) {
        const a = -r * 0.6, l = (LC.cols / 2 - 0.5 - f) * FRONT, m = men[i] || (men[i] = {});
        m.x = LC.cx + c * a - sn * l; m.y = LC.cy + sn * a + c * l;
        put('ln', m, m.x, m.y, LC.h || 0, r === 0 && fire ? POSE.joue : POSE.portez, 0, 1, null, g);
      }
    }
    const fc = fogAt(), fogR = fc && fc.r;   // in fog the web draws only the enemies near the unit (drawEnemies)
    const crewGun = new Map(); for (const g of GUNS) if (g.crewUnit) crewGun.set(g.crewUnit, g);
    const gunnerUni = (g) => /angl/i.test(g.name || '') ? 'ba' : 'ga';                          // owner 2026-12-01: Austrian and British gunners
    // the Hanoverians of Hondschoote (the pickets, the counter-attacking battalions) wear the British red, as the game's own
    // text says; they were drawn as Austrians (owner, 21 December 2026: the British model on the other English units)
    const enemyUni = (e) => e.uni ? e.uni : crewGun.has(e) ? gunnerUni(crewGun.get(e)) : e.jager ? 'jg' : e.flag === 'b33' || e.flag === 'b14' ? e.flag : DRILL.nation(e) === 'hn' ? 'b33' : e.flag === 'hun' ? 'hu' : 'au';
    for (const e of ENEMY) for (const m of e.men) {
      if (m.gone || (!m.alive && !m.fl)) continue;
      if (fc && Math.hypot(m.x - fc.x, m.y - fc.y) > fogR) continue;
      if (e.cav) {
        const I = idx.cv; if (I.b >= MAXMEN) continue;
        let px = m.x, py = m.y; if (!m.fl) [px, py] = stepRound(m, px, py);
        putCav(MEN.cv, I, m, px, py, m.fl ? Math.atan2(m.fl.vy, m.fl.vx) : e.cstate === 'circle' ? (m.h ?? e.h) : e.h, anim(m, px, py), 0);   // as the web draws them: the unit's heading, their own round the square
        continue;
      }
      const crew = crewGun.has(e);
      put(enemyUni(e), m, m.x, m.y, m.fl ? Math.atan2(m.fl.vy, m.fl.vx) : (m.h ?? e.h), crew ? null : m.fl ? POSE.portez : aiPose(e), 0, aiLd(e), null, m.fl ? null : cadence(e));
    }
    for (const r of (level && level.riders) || []) if (r.on) { const k = r.uni || 'of'; putCav(MEN[k], idx[k], r, r.x, r.y, r.h, anim(r, r.x, r.y), 0); }   // a rider a level puts on the road (the interludes' messenger)
    for (const k in HORSES) { const H = HORSES[k], C = HCOUNT[k]; H.body.count = C.b; H.body.instanceMatrix.needsUpdate = true; for (const L of [...H.up, ...H.lo]) { L.count = C.b * 2; L.instanceMatrix.needsUpdate = true; } C.b = 0; }
    const gn = { ga: 0, ba: 0 };                                                                // the guns, and the crew the web draws with a gun that has no crew unit
    for (const g of GUNS) {
      const gk = gunnerUni(g), G3 = GUNS3[gk]; if (gn[gk] >= 16) continue;
      const gy = hgt(g.x, g.y);
      _q.setFromAxisAngle(UPY, -g.h); if (g.down) _q.multiply(_q2.setFromEuler(_e.set(0.35, 0, 0.12)));
      G3.setMatrixAt(gn[gk], _m4.compose(_v.set(g.x, gy - (g.down ? 0.25 : 0), g.y), _q, _s));
      G3.setColorAt(gn[gk]++, _pc.set(g.down ? '#4a4440' : '#ffffff'));
      if (!g.crewUnit && !g.down) {
        let R = GUN_REFS.get(g); if (!R) { R = GUN_CREW_SPOTS.map(() => ({})); GUN_REFS.set(g, R); }
        const c = Math.cos(g.h), sn = Math.sin(g.h);
        GUN_CREW_SPOTS.forEach(([a, l], i) => put(gunnerUni(g), R[i], g.x + c * a - sn * l, g.y + sn * a + c * l, g.h, null, 0, 1, null));
      }
    }
    for (const k in GUNS3) { const G3 = GUNS3[k]; G3.count = gn[k]; G3.instanceMatrix.needsUpdate = true; if (G3.instanceColor) G3.instanceColor.needsUpdate = true; }
    let fi = 0;
    if (window.V3D_CADRE) for (const c of V3D_CADRE.list()) {
      if (c.ref && c.ref.away) continue;                                                       // the company waits on the road while a few men, or Le Jay alone, play a stage (stages.js)
      put(c.uni, c.ref, c.x, c.y, c.h, c.pose ? POSE[c.pose] : null, 0, 1, c.sabre ? { sabre: true } : c.role === 'gd' || c.role === 'gi' ? { ins: [['sg', 'c2'], ['sg']] } : c.role === 't' ? { ins: [['sgm', 's3'], ['sgm']], lo: true } : null, cadence(co));
      if (c.fanion && fi < FANIONS.length) { const a = MEM.get(c.ref); if (a) placeFanion(FANIONS[fi++], c, a); }
    }
    // the sentries at the gates of the fortress towns (people.js, level.sentries: [{ x, y, h, uni }]): a soldier of the
    // garrison at Portez armes, still (owner, 16 December 2026: «haurien d'haver-hi guàrdies a la porta»)
    { const SN = level && level.sentries; if (SN) for (const c of SN) put(c.uni || 'ln', c, c.x, c.y, c.h, POSE.portez, 0, 1, null); }
    // civilians (and idle soldiers) a level puts on the map (level.civils: [{ x, y, h, uni }]), with no weapon
    { const CV = (level && level.civils) || window.V3D_CIVILS; if (CV) for (const c of CV) put(c.uni || 'cvl', c.ref || c, c.x, c.y, c.h, null, 0, 1, c.sc ? (c._ex || (c._ex = { sc: c.sc })) : null); }
    // the people of a stage of an errand (stages.js): the squad, Le Jay, the townsfolk, the enemy's sentries
    { const SF = window.STAGE && STAGE.figs(); if (SF) for (const c of SF) if (c.dead >= 0 && skOn(c.uni)) { c.a = c.h; c.t = c.dead; const gm = skDead(c.uni, c); if (gm) MUSKETS.setMatrixAt(shared.m.n++, gm); } else put(c.uni, c, c.x, c.y, c.h, c.pose ? POSE[c.pose] : null, c.dead >= 0 ? 1 : 0, c.ld ?? 1, c.ex || null); }
    for (let i = fi; i < FANIONS.length; i++) FANIONS[i].visible = false;
    // the cadre of every other regiment (drill.js): captain and lieutenant with the sabre, the guides and the colour's
    // sergeants with the musket upright (the British and Austrian one with the spontoon), the French right guide with the
    // fanion, the colour-bearer with the colour; in the regiment's own uniform
    const shownF = new Set();
    if (window.DRILL) for (const u of DRILL.drilled(crewGun)) {
      if (fc && Math.hypot(u.cx - fc.x, u.cy - fc.y) > fogR) continue;
      const st = DRILL.cadreOf(u, FRAME_DT); if (!st) continue;
      const k = ENEMY.includes(u) ? enemyUni(u) : allyUni(u), g = cadence(u);
      for (const r in st) {
        const c = st[r], off = r === 'cp' || r === 't';
        put(k, c, c.x, c.y, c.h, off || r === 'cl' || r === 'pk' ? null : POSE.sergeant, 0, 1, off ? { sabre: true } : r === 'cl' ? { colour: true } : r === 'pk' ? { pike: true } : null, g);
        // owner 2026-12-02: the pickets carry no colours, and only the French a fanion (the British and Austrians the colour)
        if (r === 'gd' && !u.picket && DRILL.nation(u) === 'fr') { const a = MEM.get(c), f = unitFanion(u); if (a) { placeFanion(f, c, a); shownF.add(f); } }
        if (r === 'cl') { const C = unitColour(u); placeColour(C, c); shownF.add(C); }
      }
    }
    for (const f of UNIT_FANIONS.values()) if (!shownF.has(f)) f.visible = false;
    for (const C of UNIT_COLOURS.values()) if (!shownF.has(C)) C.staff.visible = C.cloth.visible = false;
    let bi = 0;
    for (const c of CORPSES) {
      // each fallen man in his own unit's uniform (owner 2026-12-02; the view drew every enemy as an Austrian): found
      // once, from the dead man the simulation left at the very spot of the corpse
      if (!c.uni) {
        c.uni = c.own ? 'fr' : 'au';
        if (c.own) { out: for (const a of ALLY) for (const m of a.men) if (!m.alive && m.x === c.x && m.y === c.y) { c.uni = allyUni(a); break out; } }
        else { out2: for (const e of ENEMY) for (const m of e.men) if (!m.alive && m.x === c.x && m.y === c.y) { c.uni = e.cav ? 'cv' : enemyUni(e); break out2; } }
      }
      const I = idx[c.uni]; if (I.b >= MAXMEN) continue;
      let u;
      if (skOn(c.uni)) { const gm = skDead(c.uni, c); if (gm) MUSKETS.setMatrixAt(shared.m.n++, gm); u = c; } else u = putDead(MEN[c.uni], I, c);
      const lt = c.t - 0.85 * c.dur;
      if (bi < 400 && lt > 0 && !(level.sham && screen !== 'title')) { const g = Math.min(1, 0.2 + 0.8 * Math.sqrt(lt / 1.8)), r = Math.max(...c.rad) * g * 1.3; BLOOD.setMatrixAt(bi++, _m4.compose(_v.set(c.x + c.ox, hgt(c.x + c.ox, c.y + c.oy) + 0.06, c.y + c.oy), _q.identity(), _s.set(r, 1, r * 0.8))); }
    }
    _s.set(1, 1, 1);
    for (const k of Object.keys(MEN)) { const S = MEN[k]; S.body.count = idx[k].b; S.leg.count = S.shin.count = idx[k].l; S.arm.count = idx[k].a; S.body.instanceMatrix.needsUpdate = S.leg.instanceMatrix.needsUpdate = S.shin.instanceMatrix.needsUpdate = S.arm.instanceMatrix.needsUpdate = true; }
    MUSKETS.count = shared.m.n; MUSKETS.instanceMatrix.needsUpdate = true;
    skEnd();
    for (const k in INS) INS[k].instanceMatrix.needsUpdate = true;
    SABRES.count = shared.sab.n; SABRES.instanceMatrix.needsUpdate = true;
    PIKES.count = shared.pk.n; PIKES.instanceMatrix.needsUpdate = true;
    BLOBS.count = shared.blob.n; BLOBS.instanceMatrix.needsUpdate = true;
    BLOOD.count = bi; BLOOD.instanceMatrix.needsUpdate = true;

    placeWagon(put);
    for (const k of Object.keys(MEN)) { const S = MEN[k]; S.body.count = idx[k].b; S.leg.count = S.shin.count = idx[k].l; S.arm.count = idx[k].a; }   // with the wagon's driver
    MUSKETS.count = shared.m.n;

    // captain
    const k = level.captain, t = now / 1000;
    capG.visible = false;   // owner (3D port): the last lesson's captain is drawn with the officer's figure (cadre.js)
    if (k) { capG.position.set(k.x, hgt(k.x, k.y) + 2.4 + Math.sin(t * 2.2) * 0.15, k.y); rings.forEach(r => { r.rotation.z = t * 1.6 + r.userData.o; }); capGlow.material.opacity = 0.45 + 0.12 * Math.sin(t * 3); }

    // smoke, flashes, dust
    let si = 0, pi = 0;
    for (const f of FX) {
      if (f.k === 'smoke') {                                                                    // faceted puffs that grow, rise, drift with the wind and shrink away
        let o = PUFF_SEED.get(f); if (!o) { o = [0, 1, 2].map(() => [(Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.9, 0.6 + Math.random() * 0.5, Math.random() * 6]); PUFF_SEED.set(f, o); }
        const q = f.t / f.life, r0 = (f.r0 + (f.g || 1.9) * Math.sqrt(q)) * Math.min(1, f.t / 0.08) * (1 - q * q);
        for (const [ox, oz, k, rr] of o) {
          if (pi >= MAXPUFF) break;
          const x = f.x + ox * r0 + WIND[0] * f.t, z = f.y + oz * r0 + WIND[1] * f.t, r = r0 * k * 0.75;
          PUFFS.setMatrixAt(pi, _m4.compose(_v.set(x, hgt(f.x, f.y) + (f.h || 1.25) + q * (f.up || 1.4) + k * 0.3, z), _q.setFromEuler(_e.set(rr, rr * 2, 0)), _s.set(r, r * 0.85, r)));
          PUFFS.setColorAt(pi++, _pc.setScalar(0.92 + 0.08 * k));
        }
        _s.set(1, 1, 1);
      } else if (f.k === 'dust') {
        const q = f.t / f.life, r = 0.6 + 2.2 * Math.sqrt(q), s = sprite(si++);
        s.material.map = TEX_SMOKE; s.material.blending = T3.NormalBlending; s.material.color.set('#a3875c'); s.material.opacity = 0.7 * (1 - q);
        s.position.set(f.x, hgt(f.x, f.y) + 0.6 + q, f.y); s.scale.set(r * 2, r * 1.6, 1); s.visible = true;
      } else if (f.t >= 0) {
        const s = sprite(si++), L = (f.big ? 2.2 : 1.3) * (1 - f.t / 0.12 * 0.5);
        s.material.map = TEX_FLASH; s.material.blending = T3.AdditiveBlending; s.material.color.set('#ffffff'); s.material.opacity = 1;
        s.position.set(f.x, hgt(f.x, f.y) + (f.big ? 0.9 : 1.42), f.y); s.scale.set(L * 1.6, L * 1.6, 1); s.visible = true;
      }
    }
    for (let i = si; i < sprites.length; i++) sprites[i].visible = false;
    PUFFS.count = pi; PUFFS.instanceMatrix.needsUpdate = true; if (PUFFS.instanceColor) PUFFS.instanceColor.needsUpdate = true;

    // the web's own map marks, drawn by the web functions into the ground overlay
    const O = world.ovCtx, sCtx = ctx, sM = M;
    O.setTransform(1, 0, 0, 1, 0, 0); O.clearRect(0, 0, world.ov.width, world.ov.height); O.translate((PAD + (LES ? LES.ox : 0)) * OVPX, (PAD + (LES ? LES.oy : 0)) * OVPX);
    ctx = O; M = OVPX;
    const bare = (window.V3D_CINE && V3D_CINE.on && screen === 'title') || (window.V3D_OPEN && (V3D_OPEN.on || V3D_OPEN.armed));   // the menu's cinematic and the opening (opening.js): no marks on the ground                        // the menu's cinematic: no marks on the ground
    try { marks: {
      if (bare) break marks;
      if (level.over) level.over(ctx, M, false);
      const z = level.zone;
      if (z) window.MARK3D.box(ctx, M, z, 'go', { on: true });   // the training levels' formation zone, in the plain style of the marks (owner, 4 December 2026)
      if (typeof SQ !== 'undefined' && SQ) withCo(SQ.G, () => drawCo());
      facingMarks(ctx, M);
      drawCo();
      if (k && k.near) { ctx.strokeStyle = 'rgba(199,154,43,.6)'; ctx.setLineDash([0.6 * M, 0.6 * M]); ctx.lineWidth = Math.max(1, 0.1 * M); ctx.beginPath(); ctx.arc(k.x * M, k.y * M, TUNE.capita.dist * M, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); }
    } } finally { ctx = sCtx; M = sM; }
    world.ovTex.needsUpdate = true;

    ANIM.uTime.value = now / 1000; animBirds(now / 1000); FAUNA.tick(now / 1000, FRAME_DT);
    render();

    // screen marks: speech bubbles, alignment pick, reload clocks above the heads, the captain's name
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (arms) for (const m of co.members) {
      const a = armOf(m); if (a !== 'charge' && !(m.okT > 0)) continue;
      const p = proj(m.x, 2.55, m.y); if (!p.ok) continue; const Rr = 6;
      if (m.ld < 1) {
        ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(p.x, p.y, Rr, 0, 6.283); ctx.fill();
        ctx.fillStyle = '#c79a2b'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.arc(p.x, p.y, Rr * 0.85, -Math.PI / 2, -Math.PI / 2 + m.ld * Math.PI * 2); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#7a5d14'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(p.x, p.y, Rr, 0, 6.283); ctx.stroke();
      } else { ctx.globalAlpha = Math.min(1, m.okT / 0.4); ctx.fillStyle = '#2e7d32'; ctx.beginPath(); ctx.arc(p.x, p.y, Rr, 0, 6.283); ctx.fill(); ctx.globalAlpha = 1; }
    }
    if (k) {
      const p = proj(k.x, hgt(k.x, k.y) + 2.45, k.y);
      if (p.ok) {
        ctx.font = '700 12px "Alegreya Sans SC", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,250,235,.9)';
        const trK = t => (typeof i18nTr === 'function' ? i18nTr(t) : t), kN = trK('Capità Le Jay'), kR = trK('recàrrega −5 s');   // canvas text: the page's translator does not see it
        ctx.strokeText(kN, p.x, p.y); ctx.fillStyle = '#7a5d14'; ctx.fillText(kN, p.x, p.y);
        if (k.near && (co.arm === 'charge' || co.reloading || (co.sk && co.members.some(m => m.rl)))) { ctx.strokeText(kR, p.x, p.y - 14); ctx.fillStyle = '#2e7d32'; ctx.fillText(kR, p.x, p.y - 14); }
      }
    }
    drawAlignPick(); drawBubbles(); updateTip();
  }
  draw = frame;

  window.V3D_VIEW = { hgt, sunDir: SUN_DIR, tileMs: TILE_MS, get flocks() { return flocks; }, birds: birdBody, cam3, scene, R3, gfx, AIR, dyn: DYN, taps: TAPS, fig: { bodyGeo, legGeo, shinGeo, armGeo, KNEE, musketGeo, UNIFORM, MAT }, get ghosted() { return world ? world.ghosted.size : 0; }, get world() { return world; }, treeStat: TV, get allTrees() { return TV.all; }, set allTrees(v) { TV.all = !!v; if (world) { layoutTrees(); clearTick(); } }, get tilt() { return tilt; }, set tilt(v) { tilt = Math.max(TILT_MIN, Math.min(TILT_MAX, v)); } };   // for checks from the console
  // Prototype entry: «#nivell6» in the address (or the older «#nivell10») opens the last lesson straight away.
  if (window.DEV_HOST && /nivell(10|6)/.test(location.hash)) setTimeout(() => { try { startLevel(LEVELS.length - 1); } catch (e) { console.error(e); } }, 1200);
})();
