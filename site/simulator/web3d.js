// 9e Simulator · web3d prototype (low-poly three.js view)
// This file replaces only the drawing of the web game. The simulation, orders, rules and interface are the web
// game's own (index.html, version 1.8.62), unchanged: each frame this view reads the positions and states that the
// simulation already keeps (co.members, ENEMY, ALLY, CORPSES, FX, level.captain) and draws them in 3D.
// Map axes: web x (east) -> world X; web y (south) -> world Z; height -> world Y. One unit = one metre.
(() => {
  'use strict';
  if (!window.THREE) { console.warn('web3d: three.js did not load; the 2D view is kept.'); return; }
  const T3 = THREE;
  window.V3D = true;

  // ---------- 1. Keep the arguments of every map item (the web items only keep a draw function) ----------
  const A = MapKit.A;
  for (const k of Object.keys(A)) {
    const f = A[k];
    A[k] = function (...args) { const r = f.apply(this, args); if (r && typeof r === 'object') { r._k = k; r._a = args; } return r; };
  }

  // ---------- 2. Renderer, scene, lights ----------
  const glc = document.createElement('canvas');
  glc.id = 'c3d'; glc.style.pointerEvents = 'none'; glc.style.display = 'none';
  canvas.parentNode.insertBefore(glc, canvas);
  const R3 = new T3.WebGLRenderer({ canvas: glc, antialias: true, powerPreference: 'high-performance' });
  R3.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  R3.shadowMap.enabled = true; R3.shadowMap.type = T3.VSMShadowMap;                        // soft, blurred shadows
  R3.toneMapping = T3.ACESFilmicToneMapping; R3.toneMappingExposure = 1.05;
  const scene = new T3.Scene();
  const HAZE = new T3.Color('#f4dcc2');                                                     // warm late-afternoon haze
  {
    const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#efc9a6'); gr.addColorStop(0.55, '#f6dcc0'); gr.addColorStop(1, '#fbeedd'); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
    const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; scene.background = t;
  }
  scene.fog = new T3.Fog(HAZE, 150, 400);
  const FOV0 = 32, cam3 = new T3.PerspectiveCamera(FOV0, 1, 0.5, 2000);
  scene.add(new T3.HemisphereLight('#fff0dc', '#7f8f4e', 1.55));
  const sun = new T3.DirectionalLight('#ffd7a6', 3.4);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 5; sun.shadow.blurSamples = 12;
  scene.add(sun, sun.target);
  const SUN_DIR = new T3.Vector3(-0.85, 0.46, 0.42).normalize();                            // low sun from the west-south-west: long shadows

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
  function inst(geo, max, mat = MAT, shadow = true) {
    const m = new T3.InstancedMesh(geo, mat, max);
    m.instanceMatrix.setUsage(T3.DynamicDrawUsage); m.castShadow = shadow; m.receiveShadow = true; m.count = 0; m.frustumCulled = false;
    scene.add(m); return m;
  }

  // ---------- 4. The figures (low poly from primitives: body, two legs, two arms, the musket) ----------
  // Shapes and sizes measured on the reference sheet ~/generations/9e_chasseur-lowpoly-primitives-final_1796115516.png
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
  function bodyGeo(U) {
    const P = [], C = U.coat, W = U.belt;
    // Coat: torso (waist 0.95 to shoulders 1.47; 0.42 wide at the waist, 0.45 at the chest, 0.26-0.28 deep), the
    // sloping shoulders, the hips over the legs.
    P.push(piece(loft(8, COAT, 'top'), C));
    // Front details lie on the coat's faces (coatFront); each belt is drawn in two halves to follow the chest.
    const fx = (y) => coatFront(y) + 0.003, bx = (y) => coatFront(y, -1) - 0.003, tilt = (y0, y1, f) => Math.atan2(f(y1) - f(y0), y1 - y0);
    if (U.vest) P.push(piece(flat(0.3, 0.3, 'x', 0.4), U.vest, fx(1.12), 1.12, 0, 0, 0, -tilt(0.97, 1.27, fx)));   // waistcoat in the opening of the coat
    if (U.lapel) P.push(piece(flat(0.16, 0.36, 'x'), U.lapel, fx(1.27), 1.27, 0, 0, 0, -tilt(1.09, 1.45, fx)));     // lapels
    for (const s of [-1, 1]) for (const h of [-1, 1]) {                                        // crossbelts, in front and behind
      const y = 1.27 + h * 0.15, dz = s * h * 0.15 * Math.tan(0.6);
      P.push(piece(flat(0.06, 0.37, 'x'), W, fx(y) + 0.002, y, dz, s * 0.6, 0, -tilt(y - 0.15, y + 0.15, fx)));
      P.push(piece(flat(0.06, 0.37, '-x'), W, bx(y) - 0.002, y, dz, s * 0.6, 0, tilt(y - 0.15, y + 0.15, bx)));
    }
    if (U.tails) for (const s of [-1, 1]) {                                                    // coat tails with their turnbacks, down to 0.6 m
      P.push(piece(box(0.03, 0.38, 0.13), C, -0.135, 0.78, s * 0.075, 0, 0, -0.1));
      P.push(piece(flat(0.11, 0.3, '-x', 0.25), U.turn, -0.156, 0.76, s * 0.075, 0, 0, -0.1));
    }
    P.push(piece(prism(8, 0.095, 0.1, 0.08, 1, 1, 'top'), U.collar, 0, 1.54, 0));             // standing collar
    // Head: an octagonal block 0.21 wide, two eyes, a nose, hair at the back.
    P.push(piece(loft(8, [[1.555, 0.15, 0.16], [1.6, 0.19, 0.2, 0.005], [1.66, 0.21, 0.21, 0.005], [1.75, 0.205, 0.2], [1.775, 0.19, 0.19]]), U.skin));
    P.push(piece(box(0.06, 0.1, 0.19), U.hair || '#5a3b22', -0.075, 1.69, 0));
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
      for (const s of [-1, 1]) {                                                               // cords looped across the front, tassels at the sides
        P.push(piece(flat(0.17, 0.016, 'x'), cord, 0.135, 1.79, s * 0.075, -s * 0.35, 0, -0.11));
        P.push(piece(prism(6, 0, 0.027, 0.07, 1, 1, 'none'), cord, 0.02, 1.76, s * 0.15));
      }
      P.push(piece(prism(6, 0.05, 0.02, 0.22, 1, 1, 'none'), U.plume, 0.08, 2.12, 0));          // plume, green with a red tip
      P.push(piece(prism(6, 0, 0.05, 0.065, 1, 1, 'none'), U.plume2, 0.08, 2.262, 0));
    } else if (U.hat === 'helmet') {                                                            // Austrian leather helmet with a crest
      P.push(piece(prism(8, 0.15, 0.132, 0.2, 1, 1, 'top'), U.hatc, 0, 1.83, 0));
      P.push(piece(box(0.32, 0.09, 0.07), U.plume, -0.01, 1.975, 0));
      P.push(piece(flat(0.11, 0.09, 'x'), U.plume2, 0.14, 1.82, 0));                            // front plate
    } else if (U.hat === 'bicorne') {                                                           // officer
      P.push(piece(tbox(0.19, 0.17, 0.48, 0.3, 0.75), U.hatc, 0, 1.84, 0));                      // worn across, its top narrower
      P.push(piece(flat(0.06, 0.06, 'x'), '#c2262d', 0.075, 1.86, -0.13, Math.PI / 4, 0, -0.43));    // cockade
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
      P.push(piece(prism(6, 0.09, 0.09, 0.44), U.roll, -0.2, 1.5, 0, Math.PI / 2, 0, 0));      // rolled greatcoat
      for (const s of [-1, 1]) P.push(piece(flat(0.03, 0.36, '-x'), W, -0.29, 1.26, s * 0.11));   // straps down the pack
      P.push(piece(box(0.1, 0.17, 0.28), '#1d1a17', -0.15, 0.94, 0.17));                        // cartridge box on the right
    }
    if (U.briquet) {                                                                           // short sabre on the left hip, tip back
      const a = -0.3, hx = -0.08 - 0.27 * Math.sin(a), hy = 0.66 + 0.27 * Math.cos(a);
      P.push(piece(box(0.022, 0.46, 0.04), '#16161a', -0.08, 0.66, -0.25, 0, 0, a));
      P.push(piece(box(0.035, 0.1, 0.035), '#c9a23a', hx, hy, -0.25, 0, 0, a));
      P.push(piece(prism(6, 0, 0.03, 0.08, 1, 1, 'none'), U.knot || '#2f8a3a', hx + 0.02, hy - 0.09, -0.268));
      P.push(piece(box(0.03, 0.03, 0.03), '#c2262d', hx + 0.02, hy - 0.045, -0.268));
    }
    if (U.sash) P.push(piece(loft(8, [[0.905, 0.425, 0.265], [0.975, 0.425, 0.265]]), U.sash));
    return merge(P);
  }
  function legGeo(U) {                                                                          // the thigh, from the hip (origin) to the knee at -0.44
    return merge([piece(loft(6, [[0, 0.22, 0.21], [-0.2, 0.2, 0.19, 0.005], [-0.36, 0.165, 0.16], [-0.47, 0.15, 0.15]]), U.trou)]);
  }
  const KNEE = 0.44;
  function shinGeo(U) {                                                                         // the shin and foot, from the knee (origin); the sole at -0.42
    const P = [
      piece(loft(6, [[0.01, 0.17, 0.17], [-0.12, 0.175, 0.17, -0.005], [-0.3, 0.15, 0.14], [-0.385, 0.14, 0.13]]), U.gait),
      piece(tbox(0.32, 0.08, 0.13, 0.8, 0.9), U.shoe || '#1c1c1f', 0.06, -0.38, 0)
    ];
    if (U.tassel) { P.push(piece(box(0.04, 0.04, 0.04), '#c2262d', 0.088, -0.0, 0)); P.push(piece(prism(6, 0, 0.027, 0.07, 1, 1, 'none'), U.tassel, 0.09, -0.06, 0)); }
    return merge(P);
  }
  const ARM_L = 0.64;                                                                           // shoulder to the middle of the hand
  function armGeo(U) {                                                                          // hangs from the shoulder (origin) along -Y: 0.15 wide at the top, 0.11 at the wrist
    return merge([
      piece(loft(6, [[0.02, 0.14, 0.14], [-0.14, 0.145, 0.13], [-0.3, 0.115, 0.11], [-0.38, 0.12, 0.11], [-0.49, 0.105, 0.1]]), U.coat),
      piece(prism(6, 0.064, 0.064, 0.09, 1, 1, 'none'), U.cuff || U.collar, 0, -0.525, 0),
      piece(prism(6, 0.065, 0.065, 0.012, 1, 1, 'none'), U.pipe || '#e9e6dc', 0, -0.486, 0),
      piece(box(0.085, 0.1, 0.05), U.skin, 0, -ARM_L + 0.01, 0)
    ]);
  }
  const musketGeo = merge([                                                                     // along +Y, butt at the origin (90 % size, bayonet fixed)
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
    au: { coat: '#efeee6', vest: '#efeee6', tails: true, turn: '#8fb6d8', belt: '#d9d3c0', collar: '#8fb6d8', cuff: '#8fb6d8', pipe: '#efeee6', skin: '#efc19c',
      hat: 'helmet', hatc: '#1b1a18', plume: '#e8c64a', plume2: '#d6b23a', epaul: null, pack: '#7a4a2a', patch: '#ece8de', roll: '#6f6a60', trou: '#e9e7de', gait: '#1c1c1f' },
    sg: { ...CH, coat: '#1f2f6b', trou: '#1f2f6b', hatband: '#c9ccd2', epaul: '#c9ccd2', cresc: '#c9ccd2', cord: '#d7dbe2' },
    of: { coat: '#1b2a60', lapel: '#1b2a60', tails: true, turn: '#f1efe8', belt: '#1b2a60', collar: '#c2262d', cuff: '#c2262d', skin: '#efc19c', hat: 'bicorne', hatc: '#141416', epaul: '#d9b24a', trou: '#ece9de', gait: '#141416', sash: '#d9b24a' }
  };
  const MAXMEN = 300;
  const MEN = {};
  for (const k of Object.keys(UNIFORM)) MEN[k] = { body: inst(bodyGeo(UNIFORM[k]), MAXMEN), leg: inst(legGeo(UNIFORM[k]), MAXMEN * 2), shin: inst(shinGeo(UNIFORM[k]), MAXMEN * 2), arm: inst(armGeo(UNIFORM[k]), MAXMEN * 2) };
  const MUSKETS = inst(musketGeo, MAXMEN * 4), SABRES = inst(sabreGeo, 8);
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
    sergeant: { p: [0.14, 0.62, 0.27], r: [0, 0, 0], L: null, R: 0.62 }          // upright against the front of the right shoulder, held by the guard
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
  function cadence(u) { let g = CADENCE.get(u); if (!g) { g = { ph: 0, acc: 0, n: 0, idle: 0 }; CADENCE.set(u, g); } LIVE.add(g); return g; }
  function stepCadences() {
    for (const g of LIVE) {
      if (g.n) { g.ph += FRAME_DT * (g.acc / g.n) / STEP_M * Math.PI; g.idle = 0; }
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
    const gy = hgt(x, y);
    _q.setFromAxisAngle(UPY, -h);
    if (fall > 0) { const e = fall < 1 ? 1 - Math.pow(1 - fall, 3) : 1; _q2.setFromEuler(_e.set(0, 0, e * Math.PI / 2)); _q.multiply(_q2); }
    else if (lean) _q.multiply(_q2.setFromEuler(_e.set(0, 0, -lean)));
    const base = _base.compose(_v.set(x, gy + (fall > 0 ? 0.14 * fall : -drop), y), _q, _s);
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

  // ---------- 5. Corpses (the men lying down) and blood ----------
  const bloodGeo = new T3.CircleGeometry(1, 12); bloodGeo.rotateX(-Math.PI / 2);
  const BLOOD = inst(bloodGeo, 400, new T3.MeshLambertMaterial({ color: '#6a0a0d', transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), false);
  BLOOD.castShadow = false; BLOOD.renderOrder = 2;

  // ---------- 5b. The guide's fanion: green wool with a white 9, hanging from the muzzle, waving in the wind ----------
  const FAN_TEX = (() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 96; const g = c.getContext('2d');
    g.fillStyle = '#2f6b3a'; g.fillRect(0, 0, 128, 96); g.strokeStyle = '#e9e3cf'; g.lineWidth = 5; g.strokeRect(5, 5, 118, 86);
    g.fillStyle = '#f2eedf'; g.font = '700 64px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('9', 64, 52);
    const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; return t;
  })();
  const FANIONS = [0, 1].map(() => {
    const g = new T3.PlaneGeometry(0.62, 0.44, 8, 4); g.translate(0.31, -0.22, 0);
    const m = new T3.Mesh(g, new T3.MeshLambertMaterial({ map: FAN_TEX, side: T3.DoubleSide }));
    m.userData.base = Float32Array.from(g.attributes.position.array); m.castShadow = true; m.visible = false; scene.add(m); return m;
  });
  function placeFanion(f, c, a) {
    const base = _base.compose(_v.set(c.x, hgt(c.x, c.y), c.y), _q.setFromAxisAngle(UPY, -c.h), _s);
    _m4.compose(a.pv, a.pq, _s); _m5.multiplyMatrices(base, _m4);                   // the musket's frame: the cloth at its muzzle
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
  const capGlow = new T3.Sprite(new T3.SpriteMaterial({ map: TEX_FLASH, transparent: true, depthWrite: false, blending: T3.AdditiveBlending, opacity: 0.55 }));
  capG.add(capGlow); capGlow.scale.set(2.6, 2.6, 1);

  // ---------- 8. The level: ground texture painted from the web map items, and the props in 3D ----------
  const PAD = 40, GPX = 12;                     // ground texture: 40 m of country around the map, 8 px per metre
  const OVPX = 6;                               // overlay texture (orders' marks): px per metre
  let world = null, builtFor = null;
  // Ground height, for the eye only: a gentle swell inside the map (±0.5 m) and hills rising outside it.
  let MAPW = 100, MAPH = 100; const GPAD = 110;
  function hgt(x, z) {
    let h = 0.42 * Math.sin(x * 0.09 + 1.3) * Math.sin(z * 0.11 + 0.4) + 0.25 * Math.sin(x * 0.043 - z * 0.061 + 2);
    const d = Math.max(0, -x, x - MAPW, -z, z - MAPH);
    if (d > 0) { const k = Math.min(1, d / 30), s = k * k * (3 - 2 * k); h += s * (5 + 3 * Math.sin(x * 0.05 + 0.7) * Math.cos(z * 0.06)); }
    return h;
  }
  // Kit for country.js (the props and the country round the map, built at load time; filled in by that file).
  const KIT = window.V3D_KIT = { T3, piece, merge, box, cyl, col, MAT, hgt: (x, z) => hgt(x, z), seeded: (s) => seeded(s), paint: null, build: null, farTrees: null };
  function rectOf(poly) {                                                     // an oriented rectangle round a polygon, along its first edge
    const a = Math.atan2(poly[1][1] - poly[0][1], poly[1][0] - poly[0][0]), c = Math.cos(a), s = Math.sin(a);
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const [x, y] of poly) { const u = x * c + y * s, v = -x * s + y * c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const uc = (u0 + u1) / 2, vc = (v0 + v1) / 2;
    return { x: uc * c - vc * s, y: uc * s + vc * c, w: u1 - u0, h: v1 - v0, rot: a };
  }
  function buildCountry(L, items, root) { if (KIT.build) KIT.build(L, items, root); }
  function seeded(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }
  function flatItems(sc) { const out = []; const walk = (it) => { if (!it) return; if (Array.isArray(it)) { it.forEach(walk); return; } out.push(it); if (it.items) it.items.forEach(walk); }; walk(sc.items || []); return out; }

  function paintGround(L, items) {
    const W = L.w + 2 * PAD, H = L.h + 2 * PAD, cv = document.createElement('canvas');
    cv.width = Math.round(W * GPX); cv.height = Math.round(H * GPX);
    const g = cv.getContext('2d'), R = seeded(77);
    g.setTransform(GPX, 0, 0, GPX, PAD * GPX, PAD * GPX);
    g.fillStyle = '#86b052'; g.fillRect(-PAD, -PAD, W, H);                                     // clean flat grass: the facets of the ground mesh give the variety
    for (let i = 0; i < W * H / 60; i++) {                                                      // a few broad, very soft patches
      const x = -PAD + R() * W, y = -PAD + R() * H, r = 4 + R() * 8, gr = g.createRadialGradient(x, y, 0, x, y, r), dark = R() < 0.5;
      gr.addColorStop(0, dark ? 'rgba(90,140,50,.12)' : 'rgba(180,210,110,.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    if (KIT.paint) KIT.paint(g, L, items, 'under');                                             // fields, the country round the map, water, the square, camp earth
    for (const it of items) {                                                                   // soft darker floor under the woods (contact shade)
      if (it._k !== 'wood') continue;
      for (const t of it.trees) { const r = 3 * t.r, gr = g.createRadialGradient(t.x, t.y, 0, t.x, t.y, r); gr.addColorStop(0, 'rgba(60,100,40,.32)'); gr.addColorStop(1, 'rgba(60,100,40,0)'); g.fillStyle = gr; g.fillRect(t.x - r, t.y - r, 2 * r, 2 * r); }
    }
    for (const it of items) {                                                                   // roads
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
    }
    for (const it of items) {                                                                   // trodden earth round the houses
      if (it._k !== 'building') continue; const p = it.poly; if (!p) continue;
      g.fillStyle = 'rgba(160,140,90,.35)'; g.beginPath(); p.forEach((q, i) => { const cx = it._a[0].x, cy = it._a[0].y, x = cx + (q[0] - cx) * 1.35, y = cy + (q[1] - cy) * 1.45; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.fill();
    }
    if (KIT.paint) KIT.paint(g, L, items, 'over');                                              // benchmarks and letters
    for (const it of items) {                                                                   // map names, written on the ground as on the web map
      if (it._k !== 'label') continue;
      const [text, x, y, o = {}] = it._a, s = (o.scale || 1) * (o.kind === 'town' ? 5.2 : 3.6);
      g.save(); g.translate(x, y); g.rotate(o.rot || 0);
      g.font = (o.kind === 'town' ? '600 ' : 'italic 500 ') + s + 'px "Alegreya", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 0.5; g.strokeStyle = 'rgba(255,250,230,.55)'; g.strokeText(text, 0, 0);
      g.fillStyle = 'rgba(40,52,24,.78)'; g.fillText(text, 0, 0); g.restore();
    }
    const tex = new T3.CanvasTexture(cv); tex.colorSpace = T3.SRGBColorSpace; tex.anisotropy = R3.capabilities.getMaxAnisotropy();
    return tex;
  }

  function buildWorld(L) {
    if (world) { scene.remove(world.root); world.root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material !== MAT && o.material !== MAT_TINT) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); }
    const root = new T3.Group(), items = flatItems(L.scene), R = seeded(13);
    // ground
    MAPW = L.w; MAPH = L.h;
    const gTex = paintGround(L, items);
    // ground: a faceted low-poly mesh (jittered triangles, flat shading) with gentle relief that is only for the
    // eye (the web simulation stays on a flat plane); hills rise outside the map to frame it.
    const CELL = 4.6, X0 = -GPAD, Z0 = -GPAD, NX = Math.ceil((L.w + 2 * GPAD) / CELL), NZ = Math.ceil((L.h + 2 * GPAD) / CELL), RJ = seeded(29);
    const vx = [], vz = [];
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
      const edge = i === 0 || j === 0 || i === NX || j === NZ, jx = edge ? 0 : (RJ() - 0.5) * CELL * 0.7, jz = edge ? 0 : (RJ() - 0.5) * CELL * 0.7;
      vx.push(X0 + i * CELL + jx); vz.push(Z0 + j * CELL + jz);
    }
    const P = [], UV = [], UVO = [], C = [], vid = (i, j) => j * (NX + 1) + i, TW = L.w + 2 * PAD, TH = L.h + 2 * PAD;
    const pushV = (k, shade) => { const x = vx[k], z = vz[k]; P.push(x, hgt(x, z), z); UV.push((x + PAD) / TW, 1 - (z + PAD) / TH); C.push(shade, shade, shade); };
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const a = vid(i, j), b = vid(i + 1, j), c = vid(i, j + 1), d = vid(i + 1, j + 1), flip = (i + j) % 2;
      for (const tri of flip ? [[a, c, b], [b, c, d]] : [[a, c, d], [a, d, b]]) { const s = 0.9 + RJ() * 0.14; for (const k of tri) pushV(k, s); }
    }
    const gGeo = new T3.BufferGeometry();
    gGeo.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); gGeo.setAttribute('uv', new T3.Float32BufferAttribute(UV, 2)); gGeo.setAttribute('color', new T3.Float32BufferAttribute(C, 3));
    gGeo.computeVertexNormals();
    const ground = new T3.Mesh(gGeo, new T3.MeshLambertMaterial({ map: gTex, vertexColors: true, flatShading: true }));
    ground.receiveShadow = true; root.add(ground);
    // overlay for the web's map marks (turn lines, fire strips, reload clocks of the AI units, hover), laid on the same facets
    const ov = document.createElement('canvas'); ov.width = Math.round((L.w + 2 * PAD) * OVPX); ov.height = Math.round((L.h + 2 * PAD) * OVPX);
    const ovTex = new T3.CanvasTexture(ov); ovTex.colorSpace = T3.SRGBColorSpace;
    const oGeo = new T3.BufferGeometry(); oGeo.setAttribute('position', new T3.Float32BufferAttribute(P.map((v, i) => i % 3 === 1 ? v + 0.04 : v), 3)); oGeo.setAttribute('uv', gGeo.attributes.uv);
    const ovMesh = new T3.Mesh(oGeo, new T3.MeshBasicMaterial({ map: ovTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
    ovMesh.renderOrder = 3; root.add(ovMesh);

    // trees
    const trees = [];
    for (const it of items) {
      if (it._k === 'wood') for (const t of it.trees) trees.push({ x: t.x, y: t.y, r: t.r, k: t.k });
      if (it._k === 'tree') { const [x, y, o = {}] = it._a; if (L.start && Math.hypot(x - L.start.x, y - L.start.y) <= 9) continue;   // as the 3D port: none on the unit's start
        trees.push({ x, y, r: o.r || 1.2, k: o.kind || 'broad' }); }
      if (it._k === 'treeLine') { /* not used by any level */ }
    }
    if (KIT.farTrees) for (const t of KIT.farTrees(L, items)) trees.push(t);   // woods and copses out in the country
    const broad = trees.filter(t => t.k !== 'con'), con = trees.filter(t => t.k === 'con');
    const trunkG = merge([piece(cyl(0.13, 0.2, 2.0, 6), '#7a5638', 0, 1.0, 0)]);
    const crownG = merge([piece(new T3.IcosahedronGeometry(1, 1), '#ffffff', 0, 0, 0)]);
    const coneG = merge([piece(new T3.ConeGeometry(1, 2.6, 8), '#ffffff', 0, 1.3, 0)]);
    const trunks = new T3.InstancedMesh(trunkG, MAT, trees.length), crowns = new T3.InstancedMesh(crownG, MAT_TINT, Math.max(1, broad.length)), cones = new T3.InstancedMesh(coneG, MAT_TINT, Math.max(1, con.length));
    for (const m of [trunks, crowns, cones]) { m.castShadow = true; m.receiveShadow = true; root.add(m); }
    const GREENS = ['#74ad4e', '#84b957', '#66a249', '#93c060', '#79ad4f', '#9bc263'], CON_G = ['#5c9a4b', '#4f8e45', '#68a553'];
    trees.forEach((t, i) => {
      const s = 0.85 + R() * 0.4, rot = R() * 6.28;
      const sy = t.k === 'con' ? 0.7 * s : s * (0.9 + t.r * 0.3);
      trunks.setMatrixAt(i, _m4.compose(_v.set(t.x, hgt(t.x, t.y) - 0.1, t.y), _q.setFromAxisAngle(UPY, rot), _s.set(s, sy, s)));
      Object.assign(t, { ti: i, tm: _m4.clone(), base: hgt(t.x, t.y) - 0.1, top: hgt(t.x, t.y) - 0.1 + 2 * sy });
    });
    _s.set(1, 1, 1);
    broad.forEach((t, i) => {
      const rr = t.r * (1.45 + R() * 0.3), hh = 2.0 * (0.9 + t.r * 0.3) + rr * 0.7;
      const ry = rr * (0.85 + R() * 0.25);
      crowns.setMatrixAt(i, _m4.compose(_v.set(t.x, hgt(t.x, t.y) + hh, t.y), _q.setFromEuler(_e.set(R() * 0.6, R() * 6.28, R() * 0.6)), _s.set(rr, ry, rr)));
      crowns.setColorAt(i, t.col = col(GREENS[Math.floor(R() * GREENS.length)]).clone());
      Object.assign(t, { ci: i, cm: _m4.clone(), cy: hgt(t.x, t.y) + hh, rx: rr * 0.9, ry: ry * 0.9 });
    });
    con.forEach((t, i) => {
      const rr = t.r * (1.2 + R() * 0.3);
      const sy = rr * (1.6 + R() * 0.5);
      cones.setMatrixAt(i, _m4.compose(_v.set(t.x, hgt(t.x, t.y) + 0.9, t.y), _q.setFromAxisAngle(UPY, R() * 6.28), _s.set(rr * 0.95, sy, rr * 0.95)));
      cones.setColorAt(i, t.col = col(CON_G[Math.floor(R() * CON_G.length)]).clone());
      Object.assign(t, { ci: i, cm: _m4.clone(), cy: hgt(t.x, t.y) + 0.9 + 0.9 * sy, rx: rr * 0.75, ry: 1.3 * sy });
    });
    _s.set(1, 1, 1);
    crowns.count = broad.length; cones.count = con.length;
    const trunkCells = new Map();                                              // 4 m cells -> the trunks the men step round
    for (const t of trees) { const k = Math.floor(t.x / 4) + ',' + Math.floor(t.y / 4); if (!trunkCells.has(k)) trunkCells.set(k, []); trunkCells.get(k).push(t); }
    // the see-through copies: translucent trees drawn instead of the opaque ones, and shadow-only copies so the light stays
    const gMat = new T3.MeshLambertMaterial({ vertexColors: true, flatShading: true, transparent: true, opacity: GHOST_ALPHA, depthWrite: false });
    const sMat = new T3.MeshLambertMaterial({ colorWrite: false, depthWrite: false });
    const ghost = {};
    for (const [k, g, src] of [['trunks', trunkG, trunks], ['crowns', crownG, crowns], ['cones', coneG, cones]]) {
      const n = Math.max(1, k === 'trunks' ? trees.length : k === 'crowns' ? broad.length : con.length);
      const gm = new T3.InstancedMesh(g, gMat, n), sm = new T3.InstancedMesh(g, sMat, n);
      gm.count = sm.count = 0; gm.renderOrder = 4; sm.castShadow = true; gm.frustumCulled = sm.frustumCulled = false; root.add(gm, sm);
      ghost[k] = { src, gm, sm };
    }

    // hedges: rows of round bushes along the web line
    const bushes = [];
    for (const it of items) if (it._k === 'hedge') {
      const line = MapKit.smooth(it._a[0]);
      for (let i = 1; i < line.length; i++) {
        const a = line[i - 1], b = line[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(d / 1.1));
        for (let k = 0; k < n; k++) bushes.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
      }
    }
    if (bushes.length) {
      const bm = new T3.InstancedMesh(merge([piece(new T3.IcosahedronGeometry(1, 0), '#ffffff')]), MAT_TINT, bushes.length);
      bushes.forEach(([x, y], i) => { const r = 0.75 + R() * 0.3; bm.setMatrixAt(i, _m4.compose(_v.set(x, hgt(x, y) + 0.6, y), _q.setFromEuler(_e.set(R(), R() * 6, R())), _s.set(r, r * 0.95, r))); bm.setColorAt(i, col(['#5a9645', '#4f8a3f', '#66a24d'][Math.floor(R() * 3)])); });
      _s.set(1, 1, 1); bm.castShadow = bm.receiveShadow = true; root.add(bm);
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
    if (posts.length) {
      const pm = new T3.InstancedMesh(merge([piece(box(0.13, 1.15, 0.13), '#7a5532', 0, 0.575, 0)]), MAT, posts.length);
      posts.forEach(([x, y], i) => pm.setMatrixAt(i, _m4.compose(_v.set(x, hgt(x, y) - 0.05, y), _q.setFromAxisAngle(UPY, R()), _s.set(1, 0.9 + R() * 0.2, 1))));
      const rm = new T3.InstancedMesh(merge([piece(box(1, 0.09, 0.06), '#93693f')]), MAT, rails.length);
      rails.forEach(([x, hh, y, ang, len], i) => rm.setMatrixAt(i, _m4.compose(_v.set(x, hgt(x, y) + hh, y), _q.setFromAxisAngle(UPY, -ang), _s.set(len, 1, 1))));
      _s.set(1, 1, 1);
      for (const m of [pm, rm]) { m.castShadow = m.receiveShadow = true; root.add(m); }
    }

    // houses: whitewashed walls, red tiled gable roof, chimney, door and windows
    const ROOFS = ['#b4523a', '#a6472f', '#c0613f', '#8f4b34'], WALLS = ['#f1e6cc', '#ecdcbc', '#f4ecd8'];
    for (const it of items) if (it._k === 'building') {
      const o = it._a[0].poly ? rectOf(it._a[0].poly) : it._a[0], kind = it._a[0].kind || 'house';   // owner: the church (Philippeville) is drawn as a farmhouse
      if (kind === 'tent') continue;
      const w = o.w || 8, d = o.h || 5, along = w >= d, Lx = along ? w : d, Lz = along ? d : w, ruin = kind === 'ruin', hw = ruin ? 1.1 : 2.6 + R() * 0.5, rh = Lz * 0.45;
      const roof = new T3.BufferGeometry(), hx = Lx / 2 + 0.25, hz = Lz / 2 + 0.3;
      const V = [[-hx, 0, -hz], [hx, 0, -hz], [hx, rh, 0], [-hx, rh, 0], [-hx, 0, hz], [hx, 0, hz]];
      const tri = (a, b, c) => [...V[a], ...V[b], ...V[c]];
      roof.setAttribute('position', new T3.Float32BufferAttribute([...tri(0, 3, 2), ...tri(0, 2, 1), ...tri(4, 5, 2), ...tri(4, 2, 3), ...tri(0, 4, 3), ...tri(1, 2, 5)], 3));
      roof.computeVertexNormals();
      const barn = kind === 'barn', wc = barn ? '#8b6a48' : ruin ? '#c9bea6' : WALLS[Math.floor(R() * WALLS.length)], rc = barn ? '#6e5a4a' : ROOFS[Math.floor(R() * ROOFS.length)], sh = ['#4f7a4a', '#6b4a2b', '#3f6a7a'][Math.floor(R() * 3)], top = hw + 0.35;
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
      }
      const hm = new T3.Mesh(merge(parts), MAT);
      hm.position.set(o.x, hgt(o.x, o.y) - 0.35, o.y); hm.rotation.y = -(o.rot || 0) - (along ? 0 : Math.PI / 2);
      hm.castShadow = hm.receiveShadow = true; root.add(hm);
    }
    buildCountry(L, items, root);
    scene.add(root);
    world = { root, ov, ovCtx: ov.getContext('2d'), ovTex, L, trees, trunkCells, ghost, ghosted: new Set() };
    builtFor = L;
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
  function stepRound(m, x, y) {
    let px = x, py = y;
    const cx = Math.floor(x / 4), cy = Math.floor(y / 4);
    for (let j = cy - 1; j <= cy + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) {
      const L = world.trunkCells.get(i + ',' + j); if (!L) continue;
      for (const t of L) { const dx = px - t.x, dy = py - t.y, l = Math.hypot(dx, dy); if (l < TRUNK_CLEAR) { const k = l > 1e-4 ? TRUNK_CLEAR / l : 0; px = t.x + (k ? dx * k : TRUNK_CLEAR); py = t.y + dy * k; } }
    }
    let o = OFF.get(m); if (!o) { o = { x: 0, y: 0 }; OFF.set(m, o); }
    const k = Math.min(1, FRAME_DT * OFFSET_RATE); o.x += (px - x - o.x) * k; o.y += (py - y - o.y) * k;
    return [x + o.x, y + o.y];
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
      const c = cam3.position, uc = unitCentre(); let rad = 0;
      for (const m of men) rad = Math.max(rad, Math.hypot(m.x - uc.x, m.y - uc.y));
      const sx = uc.x - c.x, sz = uc.y - c.z, sl = sx * sx + sz * sz || 1;
      const near = world.trees.filter(t => {                                     // trees near the line from the camera to the unit
        const u = Math.max(0, Math.min(1, ((t.x - c.x) * sx + (t.y - c.z) * sz) / sl)), qx = c.x + sx * u - t.x, qz = c.z + sz * u - t.y;
        const r = rad + (t.rx || 0) + 1; return qx * qx + qz * qz < r * r;
      });
      if (near.length) for (let i = 0; i < n; i += Math.max(1, Math.ceil(n / SIGHT_MEN))) {
        const m = men[i], g = hgt(m.x, m.y);
        for (const t of near) if (!now.has(t)) for (const h of SIGHT_H) if (hides(t, c.x, c.y, c.z, m.x, g + h, m.y)) { now.add(t); break; }
      }
    }
    const old = world.ghosted;
    if (now.size === old.size && [...now].every(t => old.has(t))) return;
    const G = world.ghost, Z = new T3.Matrix4().makeScale(0, 0, 0);
    for (const t of old) if (!now.has(t)) { G.trunks.src.setMatrixAt(t.ti, t.tm); if (t.cm) G[t.k === 'con' ? 'cones' : 'crowns'].src.setMatrixAt(t.ci, t.cm); }
    for (const k of ['trunks', 'crowns', 'cones']) { G[k].gm.count = G[k].sm.count = 0; }
    for (const t of now) {
      G.trunks.src.setMatrixAt(t.ti, Z);
      for (const [k, i, mx] of [['trunks', -1, t.tm], [t.k === 'con' ? 'cones' : 'crowns', t.ci, t.cm]]) {
        if (!mx) continue; const q = G[k], j = q.gm.count++; q.sm.count++;
        q.gm.setMatrixAt(j, mx); q.sm.setMatrixAt(j, mx); if (t.col && k !== 'trunks') q.gm.setColorAt(j, t.col);
        if (i >= 0) q.src.setMatrixAt(i, Z);
      }
    }
    for (const k of ['trunks', 'crowns', 'cones']) { const q = G[k]; q.src.instanceMatrix.needsUpdate = q.gm.instanceMatrix.needsUpdate = q.sm.instanceMatrix.needsUpdate = true; if (q.gm.instanceColor) q.gm.instanceColor.needsUpdate = true; }
    world.ghosted = now;
  }

  // ---------- 9. Camera: the web camera (cam, zoom, rot) seen from the tilt ----------
  const ray = new T3.Raycaster(), PLANE = new T3.Plane(new T3.Vector3(0, 1, 0), 0), _hit = new T3.Vector3(), _ndc = new T3.Vector2();
  function placeCamera() {
    const W = canvas.width, H = canvas.height;
    if (glc.width !== Math.round(W * R3.getPixelRatio()) || glc.height !== Math.round(H * R3.getPixelRatio())) R3.setSize(W, H, true);
    cam3.aspect = W / Math.max(1, H);
    const CI = window.V3D_CINE;
    if (CI && CI.on && CI.cam) {                                        // the menu cinematic's own camera (cinema.js)
      const q = CI.cam; cam3.fov = q.fov;
      cam3.position.set(q.px, hgt(q.px, q.pz) + q.ph, q.pz); cam3.up.set(0, 1, 0); cam3.lookAt(q.ax, hgt(q.ax, q.az) + q.ah, q.az);
      cam3.near = 0.3; cam3.far = 900; cam3.updateProjectionMatrix(); cam3.updateMatrixWorld();
      scene.fog.near = 45; scene.fog.far = 280;
      sun.position.set(q.ax + SUN_DIR.x * 120, SUN_DIR.y * 120, q.az + SUN_DIR.z * 120); sun.target.position.set(q.ax, 0, q.az);
      Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 320 }); sun.shadow.camera.updateProjectionMatrix();
      return;
    }
    cam3.fov = FOV0;
    const tx = (cam.x + W / 2) / M, tz = (cam.y + H / 2) / M, d = (H / M / 2) / Math.tan(cam3.fov * Math.PI / 360);
    const fx = -Math.sin(rot), fz = -Math.cos(rot);                     // map direction that is up on the screen
    cam3.position.set(tx - fx * d * Math.cos(tilt), d * Math.sin(tilt), tz - fz * d * Math.cos(tilt));
    cam3.up.set(0, 1, 0); cam3.lookAt(tx, 0, tz);
    cam3.near = Math.max(0.3, d * 0.02); cam3.far = d * 12 + 400; cam3.updateProjectionMatrix(); cam3.updateMatrixWorld();
    scene.fog.near = d * 1.0; scene.fog.far = d * 3.4 + 50;
    const S = Math.min(140, Math.max(40, d * 1.1));                     // the shadow box follows the view
    sun.position.set(tx + SUN_DIR.x * 120, SUN_DIR.y * 120, tz + SUN_DIR.z * 120); sun.target.position.set(tx, 0, tz);
    Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 1, far: 320 }); sun.shadow.camera.updateProjectionMatrix();
  }
  // Screen <-> map, used by the web for clicks, the alignment pick and the speech bubbles.
  toWorldPx = function (sx, sy) {
    _ndc.set(sx / canvas.width * 2 - 1, -(sy / canvas.height) * 2 + 1); ray.setFromCamera(_ndc, cam3);
    if (!ray.ray.intersectPlane(PLANE, _hit)) { ray.ray.at(1e4, _hit); }
    return { x: _hit.x * M, y: _hit.z * M };
  };
  toScreen = function (wx, wy) { _v.set(wx / M, 0, wy / M).project(cam3); return { x: (_v.x + 1) / 2 * canvas.width, y: (1 - _v.y) / 2 * canvas.height }; };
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

  // ---------- 10. Each frame ----------
  function armOf(m) { return co.sk ? (m.rl ? 'charge' : 'apprete') : co.reloading && m.rl ? 'charge' : co.arm; }
  let lastT = performance.now(), lastSim = 0;
  function frame() {
    const now = performance.now(), simT = STAT.t, dSim = simT - lastSim;            // simulation time when it runs, real time when paused
    FRAME_DT = Math.min(0.1, Math.max(0.001, dSim > 0 && dSim < 1 ? dSim : (now - lastT) / 1000)); lastT = now; lastSim = simT;
    if (dSim > 0 && dSim < 1) SIM_T += dSim;   // the view's own motion (fanion, captain) stops while the game is paused
    if (!level) return;
    if (builtFor !== level) buildWorld(level);
    glc.style.display = 'block';
    placeCamera();
    ghostTrees();

    // the men: our company, the AI units (allies of the 9e and the Austrians), the cadre, the dead
    const idx = {}, shared = { m: { n: 0 }, blob: { n: 0 }, sab: { n: 0 } };
    for (const k of Object.keys(MEN)) idx[k] = Object.assign({ b: 0, l: 0, a: 0 }, shared);
    const put = (k, m, x, y, h, pose, fall, ld, extra, g) => { const I = idx[k]; if (I.b >= MAXMEN) return; if (!fall) [x, y] = stepRound(m, x, y); putMan(MEN[k], I, x, y, h, anim(m, x, y, g), pose, fall || 0, ld ?? 1, extra); };
    stepCadences();
    const arms = armMode();
    if (TAPS.size && co.state !== 'auto') for (const [m, p] of TAPS) if (p.t < 0) TAPS.delete(m);   // a new order: no more taps pending
    for (const k in INS) INS[k].count = 0;
    const ours = (u) => { for (const m of u.members) { const tp = u === co && TAPS.size ? tapOf(m) : 0, ins = ROLL.get(m); put('fr', m, m.x, m.y, m.h + (m.hd || 0), arms ? POSE[armOf(m)] || POSE.portez : null, 0, m.ld ?? 1, tp || ins ? { tap: tp, ins } : null, cadence(u)); } };
    ours(co); if (typeof SQ !== 'undefined' && SQ && SQ.G && SQ.G.members) ours(SQ.G);
    const aiPose = (u) => u.script ? (u.rest ? POSE.repose : POSE.portez) : u.ai ? (u.ph === 'aim' || u.ph === 'fire' ? POSE.joue : u.ph === 'load' && u.reload > 0 ? POSE.charge : POSE.portez) : (u.shoots && u.alert && u.reload > 0 ? POSE.charge : u.aimT > 0 ? POSE.joue : POSE.portez);
    const aiLd = (u) => u.reloadMax ? Math.max(0, Math.min(1, 1 - u.reload / u.reloadMax)) : 0.5;
    for (const a of ALLY) for (const m of a.men) if (m.alive) put('al', m, m.x, m.y, m.h ?? a.h, aiPose(a), 0, aiLd(a), null, cadence(a));
    for (const e of ENEMY) for (const m of e.men) {
      if (m.gone || (!m.alive && !m.fl)) continue;
      put('au', m, m.x, m.y, m.fl ? Math.atan2(m.fl.vy, m.fl.vx) : (m.h ?? e.h), m.fl ? POSE.portez : aiPose(e), 0, aiLd(e), null, m.fl ? null : cadence(e));
    }
    let fi = 0;
    if (window.V3D_CADRE) for (const c of V3D_CADRE.list()) {
      put(c.uni, c.ref, c.x, c.y, c.h, c.pose ? POSE[c.pose] : null, 0, 1, c.sabre ? { sabre: true } : c.role === 'gd' ? { ins: [['sg', 'c2'], ['sg']] } : c.role === 't' ? { ins: [['sgm', 's3'], ['sgm']] } : null, cadence(co));
      if (c.fanion && fi < FANIONS.length) { const a = MEM.get(c.ref); if (a) placeFanion(FANIONS[fi++], c, a); }
    }
    for (let i = fi; i < FANIONS.length; i++) FANIONS[i].visible = false;
    let bi = 0;
    for (const c of CORPSES) {
      put(c.own ? 'fr' : 'au', c, c.x, c.y, c.a, POSE.portez, Math.min(1, 0.05 + c.t / 0.9));
      if (bi < 400 && c.t > 0.6) { const g = Math.min(1, 0.2 + 0.8 * Math.sqrt((c.t - 0.6) / 1.8)), r = Math.max(...c.rad) * g * 1.3; BLOOD.setMatrixAt(bi++, _m4.compose(_v.set(c.x + c.ox, hgt(c.x + c.ox, c.y + c.oy) + 0.06, c.y + c.oy), _q.identity(), _s.set(r, 1, r * 0.8))); }
    }
    _s.set(1, 1, 1);
    for (const k of Object.keys(MEN)) { const S = MEN[k]; S.body.count = idx[k].b; S.leg.count = S.shin.count = idx[k].l; S.arm.count = idx[k].a; S.body.instanceMatrix.needsUpdate = S.leg.instanceMatrix.needsUpdate = S.shin.instanceMatrix.needsUpdate = S.arm.instanceMatrix.needsUpdate = true; }
    MUSKETS.count = shared.m.n; MUSKETS.instanceMatrix.needsUpdate = true;
    for (const k in INS) INS[k].instanceMatrix.needsUpdate = true;
    SABRES.count = shared.sab.n; SABRES.instanceMatrix.needsUpdate = true;
    BLOBS.count = shared.blob.n; BLOBS.instanceMatrix.needsUpdate = true;
    BLOOD.count = bi; BLOOD.instanceMatrix.needsUpdate = true;

    // captain
    const k = level.captain, t = now / 1000;
    capG.visible = false;   // owner (3D port): level 10's captain is drawn with the officer's figure (cadre.js)
    if (k) { capG.position.set(k.x, hgt(k.x, k.y) + 2.4 + Math.sin(t * 2.2) * 0.15, k.y); rings.forEach(r => { r.rotation.z = t * 1.6 + r.userData.o; }); capGlow.material.opacity = 0.45 + 0.12 * Math.sin(t * 3); }

    // smoke, flashes, dust
    let si = 0, pi = 0;
    for (const f of FX) {
      if (f.k === 'smoke') {                                                                    // faceted puffs that grow, rise, drift with the wind and shrink away
        let o = PUFF_SEED.get(f); if (!o) { o = [0, 1, 2].map(() => [(Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.9, 0.6 + Math.random() * 0.5, Math.random() * 6]); PUFF_SEED.set(f, o); }
        const q = f.t / f.life, r0 = (f.r0 + 1.9 * Math.sqrt(q)) * Math.min(1, f.t / 0.08) * (1 - q * q);
        for (const [ox, oz, k, rr] of o) {
          if (pi >= MAXPUFF) break;
          const x = f.x + ox * r0 + WIND[0] * f.t, z = f.y + oz * r0 + WIND[1] * f.t, r = r0 * k * 0.75;
          PUFFS.setMatrixAt(pi, _m4.compose(_v.set(x, hgt(f.x, f.y) + 1.25 + q * 1.4 + k * 0.3, z), _q.setFromEuler(_e.set(rr, rr * 2, 0)), _s.set(r, r * 0.85, r)));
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
    O.setTransform(1, 0, 0, 1, 0, 0); O.clearRect(0, 0, world.ov.width, world.ov.height); O.translate(PAD * OVPX, PAD * OVPX);
    ctx = O; M = OVPX;
    try {
      if (level.over) level.over(ctx, M, false);
      const z = level.zone;
      if (z) { ctx.setLineDash([8, 6]); ctx.strokeStyle = T.ecarlate; ctx.lineWidth = 2; ctx.strokeRect(z.x0 * M, z.y0 * M, (z.x1 - z.x0) * M, (z.y1 - z.y0) * M); ctx.setLineDash([]); }
      if (typeof SQ !== 'undefined' && SQ) withCo(SQ.G, () => drawCo());
      drawCo();
      if (k && k.near) { ctx.strokeStyle = 'rgba(199,154,43,.6)'; ctx.setLineDash([0.6 * M, 0.6 * M]); ctx.lineWidth = Math.max(1, 0.1 * M); ctx.beginPath(); ctx.arc(k.x * M, k.y * M, TUNE.capita.dist * M, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); }
    } finally { ctx = sCtx; M = sM; }
    world.ovTex.needsUpdate = true;

    R3.render(scene, cam3);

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
        ctx.strokeText('Capità Le Jay', p.x, p.y); ctx.fillStyle = '#7a5d14'; ctx.fillText('Capità Le Jay', p.x, p.y);
        if (k.near && (co.arm === 'charge' || co.reloading || (co.sk && co.members.some(m => m.rl)))) { ctx.strokeText('recàrrega −5 s', p.x, p.y - 14); ctx.fillStyle = '#2e7d32'; ctx.fillText('recàrrega −5 s', p.x, p.y - 14); }
      }
    }
    drawAlignPick(); drawBubbles(); updateTip();
  }
  draw = frame;

  window.V3D_VIEW = { taps: TAPS, fig: { bodyGeo, legGeo, shinGeo, armGeo, KNEE, musketGeo, UNIFORM, MAT }, get ghosted() { return world ? world.ghosted.size : 0; }, get tilt() { return tilt; }, set tilt(v) { tilt = Math.max(TILT_MIN, Math.min(TILT_MAX, v)); } };   // for checks from the console
  // Prototype entry: «#nivell10» in the address opens level 10 straight away.
  if (/nivell10/.test(location.hash)) setTimeout(() => { try { startLevel(9); } catch (e) { console.error(e); } }, 1200);
})();
