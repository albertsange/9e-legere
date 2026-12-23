// 9e Simulator · web3d prototype: the technical base of the 3D view (window.V3D_PERF; art direction v4, 9 December 2026).
// The game must run on every computer while the scenery grows. This file gives every builder of the view the same
// small tools, so that each does not invent its own (docs/WEB3D_PERFORMANCE.md, «Budgets per preset» and «The shared
// tools»):
//
//   V3D_PERF.budget()                    the budget of the current quality preset (triangles, draw calls, ms a frame
//                                        for the streamed builders, distances): see BUDGETS below
//   V3D_PERF.preset()                    'Baixa' | 'Mitjana' | 'Alta' | 'HD' (the nearest one for custom settings)
//
//   V3D_PERF.stream.add(name, tick, prio)  a streamed builder: tick(x, z, msLeft) is called once a frame with the view's
//                                        ground point and the milliseconds left of the frame's one budget for all of
//                                        them (0 when spent: then only scan and unload, build nothing). A builder that
//                                        measures its own time (houses3d, fortify3d) needs no other change.
//   V3D_PERF.stream.job(name, fn, prio)  a one-time piece of work run in a later frame, within the same budget (to
//                                        spread a load over frames). Returns a promise of fn's result.
//   V3D_PERF.stream.tick(x, z)           called once a frame by web3d.js (frame), before the scene is drawn
//   V3D_PERF.stream.burst(ms)            a larger budget for the next ms (the loading screen, a level's first second)
//   V3D_PERF.stream.pending()            the number of one-time jobs still waiting
//   V3D_PERF.stream.stats()              { budgetMs, lastMs, avgMs, peakMs, over, per: { name: { ms, peak } }, jobs, load }
//
//   V3D_PERF.chunk.parts(parts, merge, mat, opts)   many placed parts (non-indexed geometries in world space, as country.js
//                                        and web3d.js make them) merged into one mesh per square cell of opts.cell metres
//                                        (default 96), as a Group marked userData.chunked: each cell is frustum-culled
//                                        and distance-culled on its own instead of the whole map being drawn at once
//   V3D_PERF.chunk.split(geometry, cell) a merged non-indexed geometry cut by triangle into cells: [{ geometry, x, z }]
//   V3D_PERF.chunk.mesh(geometry, mat, opts)        split() made into a Group of meshes (as parts())
//   V3D_PERF.chunk.instanced(geometry, mat, n, place, opts)  n instances placed by place(i, m4, color) -> [x, z] cut into
//                                        one InstancedMesh per cell, each with its own bounds
//   V3D_PERF.cull.add(obj, x, z, r, kind) / .update(x, z, far)  distance culling of objects by kind ('far': the drawing
//                                        distance; 'detail': small things, the preset's shorter detail distance)
//   V3D_PERF.keep(obj)                   marks an object's geometries and materials as cached, so that web3d.js does
//                                        not dispose of them when it rebuilds the world (see cache below)
//   V3D_PERF.cache                       a small store of built results across rebuilds of the same world
//                                        (get(key), put(key, value), clear()); the roads and the forts use it
//   V3D_PERF.time(label, fn)             runs fn and keeps its time in stream.stats().load[label]
//   V3D_PERF.shadowProxy(full, proxy)    a plain mesh casts the shadow of a detailed one (see 6.); (full, null) undoes it
//
// View only: nothing here changes a rule of the web game.
(function () {
  'use strict';
  const T3 = window.THREE;
  const now = () => performance.now();

  // ---------- 1. The budgets per preset ----------
  // Measured on 9 December 2026 (docs/WEB3D_PERFORMANCE.md): what each preset may cost at the game camera of the open
  // world, at its heaviest places (Lille, Mons: a town in a fortress). tris and calls count every pass of a frame (the
  // shadow cascades draw their casters again). streamMs is the one budget of the streamed builders per frame, all
  // together; burstMs the same while the loading screen is up. far: the drawing distance of trees, houses and the
  // scenery (gfx.far gives the player's own choice); detail: small things (hedges, fences, stones, walls' copings);
  // houseNear / fortNear: the distance within which the full houses and the fortresses' near stones are built.
  const BUDGETS = {
    Baixa: { tris: 1.3e6, calls: 220, frameMs: 33, streamMs: 2, burstMs: 24, loadMs: 1500, far: 260, detail: 200, houseNear: 110, fortNear: 90 },
    Mitjana: { tris: 3e6, calls: 450, frameMs: 22, streamMs: 3, burstMs: 30, loadMs: 1500, far: 430, detail: 300, houseNear: 150, fortNear: 120 },
    Alta: { tris: 6e6, calls: 750, frameMs: 16.7, streamMs: 4, burstMs: 40, loadMs: 1500, far: 430, detail: 340, houseNear: 190, fortNear: 150 },
    HD: { tris: 7e6, calls: 800, frameMs: 16.7, streamMs: 5, burstMs: 40, loadMs: 1500, far: 430, detail: 380, houseNear: 220, fortNear: 170 }
  };
  const NAMES = ['Baixa', 'Mitjana', 'Alta', 'HD'];
  function preset() {
    const G = window.V3D_GFX; if (!G || !G.PRESETS) return 'Mitjana';
    const g = G.all(), exact = G.PRESETS.findIndex(([, o]) => Object.keys(o).every(k => k === 'dynres' || g[k] === o[k]));
    if (exact >= 0) return NAMES[exact];
    // custom settings: the preset that shares the most settings with them
    let best = 1, bn = -1; G.PRESETS.forEach(([, o], i) => { const n = Object.keys(o).filter(k => g[k] === o[k]).length; if (n > bn) { bn = n; best = i; } });
    return NAMES[best];
  }
  function budget() { const B = Object.assign({}, BUDGETS[preset()]); const G = window.V3D_GFX; if (G && G.get('far') === 'near') B.far = Math.min(B.far, 260); return B; }

  // ---------- 2. The one scheduler of the streamed builders ----------
  const S = { list: [], jobs: [], rot: 0, last: 0, avg: 0, peak: 0, over: 0, burstUntil: 0, load: {}, per: {}, frames: 0 };
  const stream = {
    add(name, tick, prio = 1) { stream.remove(name); S.list.push({ name, tick, prio }); S.list.sort((a, b) => b.prio - a.prio); S.per[name] = S.per[name] || { ms: 0, peak: 0 }; },
    remove(name) { S.list = S.list.filter(s => s.name !== name); },
    job(name, fn, prio = 1) { return new Promise((res, rej) => { S.jobs.push({ name, fn, prio, res, rej }); S.jobs.sort((a, b) => b.prio - a.prio); }); },
    burst(ms) { S.burstUntil = Math.max(S.burstUntil, now() + ms); },
    pending() { return S.jobs.length; },                         // one-time jobs still waiting (loading.js keeps its screen up)
    get loading() { return !!(window.V3D_LOADSCR && V3D_LOADSCR.on()); },   // (the screen is position: fixed: no offsetParent)
    tick(x, z) {
      const B = budget(), t0 = now(), cap = t0 < S.burstUntil || stream.loading ? B.burstMs : B.streamMs;
      let used = 0;
      // the builders take turns at the head of the frame (the highest priority first, then in rotation), so that none
      // waits for ever behind another; each is called every frame, with 0 ms left when the budget is spent
      const L = S.list, n = L.length, start = n ? S.rot++ % n : 0;
      const order = n ? L.slice().sort((a, b) => b.prio - a.prio || ((L.indexOf(a) - start + n) % n) - ((L.indexOf(b) - start + n) % n)) : L;
      for (const s of order) {
        const a = now();
        try { s.tick(x, z, Math.max(0, cap - used)); } catch (e) { console.warn('V3D_PERF stream ' + s.name + ':', e); }
        const d = now() - a; used += d; const P = S.per[s.name]; P.ms += (d - P.ms) * 0.05; P.peak = Math.max(P.peak, d);
      }
      // one-time jobs: at least one a frame when any is waiting (a job may be larger than the budget), more while it lasts
      let ran = 0;
      while (S.jobs.length && (ran === 0 || used < cap)) {
        const j = S.jobs.shift(), a = now();
        try { j.res(j.fn()); } catch (e) { console.warn('V3D_PERF job ' + j.name + ':', e); j.rej(e); }
        const d = now() - a; used += d; ran++;
        const P = S.per['job:' + j.name] || (S.per['job:' + j.name] = { ms: 0, peak: 0, n: 0 }); P.ms += d; P.n++; P.peak = Math.max(P.peak, d);
      }
      S.last = used; S.avg += (used - S.avg) * 0.05; S.peak = Math.max(S.peak, used); if (used > cap * 1.5 && cap === B.streamMs) S.over++; S.frames++;
    },
    stats() {
      const per = {}; for (const k in S.per) per[k] = { ms: +S.per[k].ms.toFixed(2), peak: +S.per[k].peak.toFixed(1), n: S.per[k].n };
      return { preset: preset(), budgetMs: budget().streamMs, lastMs: +S.last.toFixed(2), avgMs: +S.avg.toFixed(2), peakMs: +S.peak.toFixed(1), over: S.over, frames: S.frames, jobs: S.jobs.length, per, load: Object.assign({}, S.load) };
    },
    resetPeak() { S.peak = 0; S.over = 0; S.frames = 0; for (const k in S.per) S.per[k].peak = 0; }
  };
  function time(label, fn) { const a = now(); try { return fn(); } finally { S.load[label] = +(now() - a).toFixed(1); } }

  // ---------- 3. Chunks: merged meshes per cell ----------
  const _b = T3 && new T3.Box3();
  function cellKey(x, z, cell) { return Math.floor(x / cell) + ',' + Math.floor(z / cell); }
  function group(name, meshes, o) {
    const g = new T3.Group(); g.name = name || 'chunks'; g.userData.chunked = true; g.userData.kind = o.kind || 'far';
    for (const m of meshes) { m.castShadow = o.shadow !== false; m.receiveShadow = o.receive !== false; if (o.renderOrder != null) m.renderOrder = o.renderOrder; g.add(m); }
    return g;
  }
  // parts: non-indexed geometries already in world space (position, normal, color), merged by the cell of their centre
  function parts(list, merge, mat, o = {}) {
    const cell = o.cell || 96, by = new Map();
    for (const p of list) {
      if (!p.boundingBox) p.computeBoundingBox();
      const c = p.boundingBox.getCenter(new T3.Vector3()), k = cellKey(c.x, c.z, cell);
      let a = by.get(k); if (!a) by.set(k, a = []); a.push(p);
    }
    const meshes = [];
    for (const a of by.values()) { const g = merge(a); g.computeBoundingSphere(); const m = new T3.Mesh(g, mat); m.name = (o.name || 'chunk') + '-cell'; meshes.push(m); }
    return group(o.name, meshes, o);
  }
  // a merged non-indexed geometry cut into cells by the centre of each triangle (every attribute is carried)
  function split(geo, cell = 96) {
    const pos = geo.attributes.position, n = pos.count / 3, A = Object.keys(geo.attributes), by = new Map(), P = pos.array;
    for (let t = 0; t < n; t++) {
      const i = t * 9, k = cellKey((P[i] + P[i + 3] + P[i + 6]) / 3, (P[i + 2] + P[i + 5] + P[i + 8]) / 3, cell);
      let a = by.get(k); if (!a) by.set(k, a = []); a.push(t);
    }
    const out = [];
    for (const [k, tris] of by) {
      const g = new T3.BufferGeometry();
      for (const name of A) {
        const src = geo.attributes[name], w = src.itemSize, arr = new src.array.constructor(tris.length * 3 * w);
        tris.forEach((t, j) => arr.set(src.array.subarray(t * 3 * w, t * 3 * w + 3 * w), j * 3 * w));
        g.setAttribute(name, new T3.BufferAttribute(arr, w, src.normalized));
      }
      g.computeBoundingSphere();
      const [i, j] = k.split(',').map(Number); out.push({ geometry: g, x: (i + 0.5) * cell, z: (j + 0.5) * cell });
    }
    return out;
  }
  function mesh(geo, mat, o = {}) {
    if (geo.index) geo = geo.toNonIndexed();
    const meshes = split(geo, o.cell || 96).map(c => { const m = new T3.Mesh(c.geometry, mat); m.name = (o.name || 'chunk') + '-cell'; return m; });
    if (o.dispose !== false) geo.dispose();
    return group(o.name, meshes, o);
  }
  function capacity(n) { if (n > 1000) return n; let c = 16; while (c < n) c *= 2; return c; }
  // n instances: place(i, m4, color) sets the matrix (and the colour, if colors) and returns [x, z] of the instance
  function instanced(geo, mat, n, place, o = {}) {
    const cell = o.cell || 96, M = new T3.Matrix4(), C = new T3.Color(), by = new Map();
    for (let i = 0; i < n; i++) {
      const at = place(i, M, C); if (!at) continue;
      const k = cellKey(at[0], at[1], cell); let a = by.get(k); if (!a) by.set(k, a = { m: [], c: [] }); a.m.push(M.clone()); if (o.colors) a.c.push(C.clone());
    }
    const meshes = [];
    for (const a of by.values()) {
      // three r180 bakes the size of an instanced mesh of up to 1000 instances into its shader (a uniform array), so
      // that every new size compiles a new pipeline (a stall of up to seconds the first time a cell comes into view):
      // the capacity is rounded up to a power of two (16 to 1024; above 1000 three passes attributes), a few shaders in all
      const cap = capacity(a.m.length), m = new T3.InstancedMesh(geo, mat, cap);
      a.m.forEach((q, i) => { m.setMatrixAt(i, q); if (o.colors) m.setColorAt(i, a.c[i]); });
      m.count = a.m.length; m.computeBoundingSphere(); m.name = (o.name || 'inst') + '-cell'; meshes.push(m);
      // o.far: a plainer geometry for the cells beyond o.farAt metres (their near edge), on the same matrices and colours
      if (o.far) { const f = new T3.InstancedMesh(o.far, mat, cap); f.instanceMatrix = m.instanceMatrix; f.instanceColor = m.instanceColor; f.count = m.count; f.boundingSphere = m.boundingSphere; f.name = m.name + '-far'; f.visible = false; f.userData.twin = true; m.userData.farMesh = f; m.userData.farAt = o.farAt || 20; meshes.push(f); }
    }
    return group(o.name, meshes, o);
  }

  // ---------- 4. Distance culling ----------
  const CULL = [];
  const cull = {
    add(obj, x, z, r = 0, kind = 'far') { CULL.push({ o: obj, x, z, r, kind }); },
    // every object of a chunked group (userData.chunked), by its bounding sphere
    addGroup(g) {
      g.updateMatrixWorld(true);
      for (const m of g.children) { if (!m.geometry || g.children.some(q => q.userData.farMesh === m)) continue; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); const s = m.boundingSphere || m.geometry.boundingSphere; cull.add(m, s.center.x, s.center.z, s.radius, g.userData.kind); }
    },
    clear() { CULL.length = 0; },
    update(x, z, far) {
      const B = budget(), F = far || B.far, D = Math.min(F, B.detail);
      for (const q of CULL) { const lim = q.kind === 'detail' ? D : F; const d = Math.hypot(q.x - x, q.z - z) - q.r, on = d < lim + 30, f = q.o.userData.farMesh; q.o.visible = on && !(f && d > q.o.userData.farAt); if (f) f.visible = on && !q.o.visible; }
    },
    get count() { return CULL.length; }
  };

  // ---------- 5. A cache of built results across rebuilds ----------
  const STORE = new Map();
  const cache = { get: k => STORE.get(k), put(k, v) { STORE.set(k, v); return v; }, has: k => STORE.has(k), clear() { STORE.clear(); }, delete: k => STORE.delete(k) };
  function keep(obj) { obj.traverse(o => { if (o.geometry) o.geometry.userData.v3dKeep = true; if (o.material && !Array.isArray(o.material)) o.material.userData.v3dKeep = true; }); return obj; }

  // ---------- 6. Shadow proxies ----------
  // A detailed mesh (a full house: 2 000 to 9 000 triangles) is drawn again in every shadow pass (two cascades in
  // Alta and HD). shadowProxy(full, proxy) lets a plain mesh cast its shadow instead: a copy of proxy's geometry,
  // shrunk a little towards the object's origin (so that it stays inside the detailed walls and roof and never shades
  // their lit faces), on SHADOW_LAYER, which only the shadow cameras see (syncShadowLayers, once a frame, from
  // web3d.js); the full mesh stops casting. shadowProxy(full, null) undoes it. Returns the proxy mesh (or null).
  const SHADOW_LAYER = 5;
  let proxyOn = !/[?&]noproxy\b/.test(location.search);                 // «?noproxy»: the full meshes cast, for an A/B
  function shadowProxy(full, proxy, shrink = 0.965) {
    if (!full) return null;
    const old = full.userData.v3dShadowProxy;
    if (!proxy || !proxyOn) { if (old) { old.parent && old.parent.remove(old); full.userData.v3dShadowProxy = null; } if (proxy === null) full.castShadow = true; return null; }
    if (old) return old;
    const m = new T3.Mesh(proxy.geometry, proxy.material); m.name = 'shadow-proxy';
    m.position.copy(proxy.position); m.quaternion.copy(proxy.quaternion); m.scale.copy(proxy.scale).multiplyScalar(shrink);
    m.castShadow = true; m.receiveShadow = false; m.layers.set(SHADOW_LAYER);
    (proxy.parent || full.parent).add(m); full.castShadow = false; full.userData.v3dShadowProxy = m;
    return m;
  }
  // the shadow cameras see the proxies' layer as well as the scene's (three r180 keeps a shadow camera's own layers when
  // it has any besides layer 0; otherwise it takes the view camera's)
  function syncShadowLayers(lights) { for (const l of lights) if (l && l.shadow && l.shadow.camera) { const c = l.shadow.camera.layers; if (!c.isEnabled(SHADOW_LAYER)) { c.enable(0); c.enable(SHADOW_LAYER); } } }

  window.V3D_PERF = { BUDGETS, budget, preset, stream, chunk: { parts, split, mesh, instanced }, cull, cache, keep, time, capacity, shadowProxy, syncShadowLayers, SHADOW_LAYER, set proxies(v) { proxyOn = !!v; }, get proxies() { return proxyOn; } };
})();
