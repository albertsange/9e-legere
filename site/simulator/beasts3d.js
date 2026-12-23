// 9e Simulator · web3d prototype: the beasts and the field gun (23 December 2026).
// The cattle, the game, the farm beasts and the birds were boxes; here each one is a few tubes drawn through measured
// stations (trunk, neck, head, thighs), flat shaded, its back, flanks and belly in their own colours. The field gun of the
// battles is made in the same way: a turned bronze barrel, tapered cheeks, dished wheels.
//
// A classic script: window.V3D_BEASTS. Every builder takes the kit of web3d.js, { T3, merge }, and returns lists of
// geometries (or one, where noted) in local metres: +x the front, y up, standing on y = 0.
//   wild(kit)[kind]     the bodies of wildlife.js, one geometry each; their legs and wings are shared: leg(kit), wing(kit)
//   farm.cow / sheep / hen(kit, colours)   { body, head } for country.js: the head turns about the neck (its origin)
//   horse(kit), dog(kit, hex)              whole standing beasts (the towns)
//   wagon(kit)                             { body, wheel(r) }: the ammunition wagon
//   gun(kit, { wood, iron, metal })        one geometry: the axle over the origin, the muzzle to +x
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  // colours: a hex, or a function (x, y, z, up) => hex; up is the y of the facet's normal
  const coat = (back, side, belly, a = 0.55, b = -0.45) => (x, y, z, up) => up > a ? back : up < b ? belly : side;
  function facets(T3, V, colour) {                                              // V: a flat list of triangles
    const n = V.length / 3, P = new Float32Array(V), N = new Float32Array(n * 3), C = new Float32Array(n * 3), c = new T3.Color();
    for (let i = 0; i < n; i += 3) { const o = i * 3, ax = P[o + 3] - P[o], ay = P[o + 4] - P[o + 1], az = P[o + 5] - P[o + 2], bx = P[o + 6] - P[o], by = P[o + 7] - P[o + 1], bz = P[o + 8] - P[o + 2];
      let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
      c.set(typeof colour === 'function' ? colour((P[o] + P[o + 3] + P[o + 6]) / 3, (P[o + 1] + P[o + 4] + P[o + 7]) / 3, (P[o + 2] + P[o + 5] + P[o + 8]) / 3, y) : colour);
      for (let k = 0; k < 3; k++) { N[o + k * 3] = x; N[o + k * 3 + 1] = y; N[o + k * 3 + 2] = z; C[o + k * 3] = c.r; C[o + k * 3 + 1] = c.g; C[o + k * 3 + 2] = c.b; } }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(P, 3)); g.setAttribute('normal', new T3.BufferAttribute(N, 3)); g.setAttribute('color', new T3.BufferAttribute(C, 3)); return g;
  }
  // tube: n sides through stations [x, y, half height, half width, direction in degrees (0 forward, 90 up), z]
  function tube(T3, st, colour, n = 7) {
    const V = [], R = st.map(([x, y, ry, rz, deg = 0, z = 0]) => { const a = deg * Math.PI / 180, out = [];
      for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * TAU, u = Math.cos(t) * ry; out.push([x - Math.sin(a) * u, y + Math.cos(a) * u, z + Math.sin(t) * rz]); } return out; });
    const tri = (a, b, c) => V.push(...a, ...b, ...c);
    for (let k = 0; k < R.length - 1; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; if ((i + k) % 2) { tri(R[k][i], R[k][j], R[k + 1][j]); tri(R[k][i], R[k + 1][j], R[k + 1][i]); } else { tri(R[k][i], R[k][j], R[k + 1][i]); tri(R[k][j], R[k + 1][j], R[k + 1][i]); } }
    for (const [r, q, f] of [[R[0], st[0], 1], [R[R.length - 1], st[st.length - 1], 0]]) for (let i = 0; i < n; i++) { const c = [q[0], q[1], q[5] || 0], j = (i + 1) % n; if (f) tri(c, r[j], r[i]); else tri(c, r[i], r[j]); }
    return facets(T3, V, colour);
  }
  // spine: a tapering rod through points [x, y, z, radius]
  function spine(T3, pts, colour, n = 4) {
    const V = [], v = (a, b) => [b[0] - a[0], b[1] - a[1], b[2] - a[2]], norm = (a) => { const l = Math.hypot(...a) || 1; return a.map(q => q / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const R = pts.map((p, i) => { const d = norm(v(pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)])), s = norm(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), w = cross(s, d);
      return Array.from({ length: n }, (_, k) => { const t = k / n * TAU, a = Math.cos(t) * p[3], b = Math.sin(t) * p[3]; return [0, 1, 2].map(q => p[q] + s[q] * a + w[q] * b); }); });
    const tri = (a, b, c) => V.push(...a, ...b, ...c);
    for (let k = 0; k < R.length - 1; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(R[k][i], R[k + 1][j], R[k][j]); tri(R[k][i], R[k + 1][i], R[k + 1][j]); }
    for (let i = 1; i < n - 1; i++) { tri(R[0][0], R[0][i], R[0][i + 1]); const e = R[R.length - 1]; tri(e[0], e[i + 1], e[i]); }
    return facets(T3, V, colour);
  }
  // leaf: a flat pointed blade (an ear, a wattle, a feather), drawn on both faces: root, tip, half width, the way its face looks
  function leaf(T3, a, b, w, face, colour, inner = colour) {
    const d = [0, 1, 2].map(k => b[k] - a[k]), s = [d[1] * face[2] - d[2] * face[1], d[2] * face[0] - d[0] * face[2], d[0] * face[1] - d[1] * face[0]], l = Math.hypot(...s) || 1, m = (t, u) => [0, 1, 2].map(k => a[k] + d[k] * t + s[k] / l * w * u);
    const q = [m(0, -0.45), m(0, 0.45), m(0.45, 1), m(1, 0), m(0.45, -1)], F = [], B = [];
    for (const [i, j, k] of [[0, 1, 2], [0, 2, 4], [4, 2, 3]]) { F.push(...q[i], ...q[j], ...q[k]); B.push(...q[i].map((v, o) => v - face[o] * 0.004), ...q[k].map((v, o) => v - face[o] * 0.004), ...q[j].map((v, o) => v - face[o] * 0.004)); }
    return [facets(T3, F, inner), facets(T3, B, colour)];
  }
  const eyes = (T3, x, y, z, r = 0.014, hex = '#17120f') => [1, -1].map(s => tube(T3, [[x - r, y, r * 0.6, r * 0.5, 0, s * z], [x, y, r, r * 0.8, 0, s * z], [x + r, y, r * 0.6, r * 0.5, 0, s * z]], hex, 4));
  const both = (f) => [...f(1), ...f(-1)].flat();

  // ---------- the wild beasts and the farm's (wildlife.js draws their legs and wings) ----------
  function deer(T3, s, back, side, belly, rump, ant) {
    const C = coat(back, side, belly), S = (st) => st.map(q => q.map((v, i) => i === 4 ? v : v * s));
    const P = [tube(T3, S([[-0.47, 0.86, 0.09, 0.075], [-0.42, 0.85, 0.17, 0.13], [-0.22, 0.82, 0.18, 0.15], [0.04, 0.79, 0.185, 0.16], [0.28, 0.82, 0.2, 0.15], [0.42, 0.87, 0.15, 0.105], [0.48, 0.9, 0.08, 0.06]]), (x, y, z, up) => x < -0.405 * s ? rump : C(x, y, z, up)),
      tube(T3, S([[0.33, 0.87, 0.15, 0.1, 40], [0.45, 1.0, 0.1, 0.07, 55], [0.53, 1.14, 0.075, 0.055, 62], [0.56, 1.21, 0.065, 0.05, 60]]), C, 6),
      tube(T3, S([[0.48, 1.22, 0.05, 0.045, -5], [0.54, 1.23, 0.082, 0.066, -14], [0.63, 1.2, 0.07, 0.054, -20], [0.74, 1.15, 0.042, 0.035, -22], [0.8, 1.125, 0.034, 0.03, -20]]), C, 6),
      tube(T3, S([[0.785, 1.135, 0.03, 0.028, -20], [0.815, 1.12, 0.022, 0.022, -20]]), '#211a17', 5), ...eyes(T3, 0.62 * s, 1.215 * s, 0.05 * s, 0.013 * s),
      tube(T3, S([[-0.45, 0.93, 0.03, 0.03], [-0.52, 0.9, 0.028, 0.028], [-0.55, 0.84, 0.012, 0.015]]), back, 4)];
    for (const z of [1, -1]) {
      P.push(...leaf(T3, [0.52 * s, 1.28 * s, 0.04 * s * z], [0.46 * s, 1.42 * s, 0.13 * s * z], 0.035 * s, [0.75, 0, 0.66 * z], side, '#d9c3a4'));
      P.push(tube(T3, S([[-0.33, 0.93, 0.05, 0.05, -90, 0.1 * z], [-0.33, 0.8, 0.13, 0.055, -90, 0.105 * z], [-0.33, 0.66, 0.08, 0.04, -90, 0.1 * z], [-0.33, 0.56, 0.04, 0.03, -90, 0.1 * z]]), side, 6),   // the haunch
        tube(T3, S([[0.33, 0.9, 0.05, 0.04, -90, 0.09 * z], [0.33, 0.77, 0.1, 0.05, -90, 0.105 * z], [0.33, 0.6, 0.05, 0.035, -90, 0.1 * z]]), side, 6));                                                                  // the shoulder
      if (ant) { const H = '#cdbd9c', b = [0.55 * s, 1.28 * s, 0.035 * s * z], h = ant * s, t = [b[0] - h * 0.28, b[1] + h, b[2] + h * 0.42 * z], at = (k, dx, dy, dz, r) => [b[0] + (t[0] - b[0]) * k + dx * h, b[1] + (t[1] - b[1]) * k + dy * h, b[2] + (t[2] - b[2]) * k + dz * h * z, r * s];
        P.push(spine(T3, [at(0, 0, 0, 0, 0.018), at(0.45, -0.1, 0, 0.13, 0.014), at(1, 0.06, 0, 0, 0.006)], H));
        P.push(spine(T3, [at(0.45, -0.1, 0, 0.13, 0.012), at(0.5, 0.2, 0.12, 0.1, 0.005)], H));
        if (ant > 0.4) P.push(spine(T3, [at(0.12, 0, 0, 0.03, 0.013), at(0.14, 0.3, 0.12, 0.03, 0.005)], H), spine(T3, [at(0.78, -0.03, 0, 0.06, 0.011), at(0.88, 0.16, 0.12, 0.12, 0.005)], H), spine(T3, [at(0.8, -0.03, 0, 0.06, 0.011), at(1.02, -0.18, 0.05, 0.12, 0.005)], H)); }
    }
    return P;
  }
  function boar(T3) {
    const C = coat('#3b3028', '#57473a', '#43362c');
    return [tube(T3, [[-0.5, 0.66, 0.1, 0.09], [-0.42, 0.64, 0.22, 0.17], [-0.12, 0.62, 0.26, 0.21], [0.14, 0.66, 0.31, 0.21], [0.32, 0.66, 0.27, 0.18], [0.46, 0.6, 0.19, 0.14], [0.62, 0.52, 0.115, 0.09], [0.76, 0.46, 0.075, 0.06], [0.83, 0.44, 0.068, 0.058]], C),
      tube(T3, [[0.825, 0.44, 0.062, 0.055], [0.85, 0.435, 0.05, 0.045]], '#6d574d', 6), ...eyes(T3, 0.56, 0.61, 0.105, 0.014),
      ...[-0.34, -0.2, -0.06, 0.08, 0.2, 0.32].flatMap((x, i) => { const y = [0.84, 0.86, 0.9, 0.94, 0.95, 0.9][i]; return leaf(T3, [x + 0.05, y - 0.03, 0], [x - 0.13, y + 0.035, 0], 0.045, [0, 0, 1], '#2a211b'); }),   // the bristles
      ...both(z => [leaf(T3, [0.42, 0.77, 0.09 * z], [0.36, 0.91, 0.14 * z], 0.045, [0.8, 0, 0.6 * z], '#2a211b'), spine(T3, [[0.7, 0.42, 0.06 * z, 0.014], [0.75, 0.45, 0.095 * z, 0.01], [0.74, 0.53, 0.105 * z, 0.003]], '#efe8d8'),
        tube(T3, [[-0.33, 0.7, 0.1, 0.05, -90, 0.13 * z], [-0.33, 0.52, 0.14, 0.06, -90, 0.13 * z], [-0.33, 0.34, 0.06, 0.045, -90, 0.13 * z]], '#4e4034', 6), tube(T3, [[0.33, 0.62, 0.1, 0.05, -90, 0.13 * z], [0.33, 0.48, 0.11, 0.05, -90, 0.13 * z], [0.33, 0.32, 0.06, 0.045, -90, 0.13 * z]], '#4e4034', 6)]),
      spine(T3, [[-0.49, 0.72, 0, 0.018], [-0.56, 0.62, 0, 0.012], [-0.57, 0.48, 0, 0.02]], '#241d18')];
  }
  function pig(T3) {                                                            // (tinted per beast: the pale pink is the lightest)
    const C = coat('#dca695', '#e6b3a2', '#d59a89');
    return [tube(T3, [[-0.47, 0.6, 0.1, 0.09], [-0.4, 0.57, 0.23, 0.18], [-0.12, 0.54, 0.255, 0.225], [0.14, 0.54, 0.25, 0.22], [0.34, 0.57, 0.22, 0.19], [0.46, 0.58, 0.175, 0.15], [0.58, 0.54, 0.12, 0.105], [0.67, 0.5, 0.078, 0.075], [0.7, 0.49, 0.078, 0.076]], C),
      tube(T3, [[0.695, 0.49, 0.075, 0.074], [0.72, 0.485, 0.066, 0.066]], '#cf8a7b', 7), ...eyes(T3, 0.575, 0.6, 0.092, 0.013),
      ...both(z => [leaf(T3, [0.44, 0.73, 0.09 * z], [0.6, 0.71, 0.17 * z], 0.06, [0.2, 0.9, 0.35 * z], '#d2907f'), tube(T3, [[0.728, 0.485, 0.012, 0.01, 0, 0.026 * z], [0.732, 0.485, 0.006, 0.005, 0, 0.026 * z]], '#7a463c', 4),
        tube(T3, [[-0.28, 0.6, 0.1, 0.05, -90, 0.145 * z], [-0.28, 0.42, 0.13, 0.06, -90, 0.145 * z], [-0.28, 0.24, 0.05, 0.045, -90, 0.14 * z]], '#e0ab9a', 6), tube(T3, [[0.28, 0.54, 0.09, 0.04, -90, 0.14 * z], [0.28, 0.4, 0.1, 0.05, -90, 0.145 * z], [0.28, 0.22, 0.05, 0.045, -90, 0.14 * z]], '#e0ab9a', 6)]),
      spine(T3, [[-0.47, 0.68, 0, 0.014], [-0.53, 0.72, 0.03, 0.012], [-0.55, 0.67, -0.02, 0.011], [-0.52, 0.65, 0.0, 0.009], [-0.55, 0.61, 0.03, 0.006]], '#d2907f')];
  }
  function hare(T3) {
    const C = coat('#8f7150', '#a78862', '#d8c7a8');
    return [tube(T3, [[-0.26, 0.2, 0.06, 0.05], [-0.2, 0.22, 0.13, 0.1], [-0.05, 0.23, 0.13, 0.105], [0.1, 0.22, 0.105, 0.085], [0.18, 0.25, 0.07, 0.06]], C, 7),
      tube(T3, [[0.12, 0.27, 0.06, 0.05, 30], [0.2, 0.33, 0.065, 0.055, 0], [0.28, 0.32, 0.05, 0.042, -15], [0.34, 0.295, 0.024, 0.024, -15]], C, 6), ...eyes(T3, 0.255, 0.345, 0.046, 0.013),
      tube(T3, [[-0.24, 0.26, 0.03, 0.03, 40], [-0.29, 0.3, 0.038, 0.035, 60], [-0.3, 0.35, 0.015, 0.015, 80]], (x, y, z, up) => x > -0.27 ? '#3a2c20' : '#f2eee4', 5),
      ...both(z => [leaf(T3, [0.18, 0.38, 0.022 * z], [0.07, 0.6, 0.055 * z], 0.032, [0.8, 0.3, 0.5 * z], '#8a6c4c', '#c9ab8c'), tube(T3, [[-0.2, 0.17, 0.09, 0.03, 0, 0.09 * z], [-0.1, 0.17, 0.1, 0.04, 0, 0.09 * z], [0.0, 0.13, 0.05, 0.025, 0, 0.085 * z]], '#97784f', 5),
        tube(T3, [[-0.2, 0.05, 0.05, 0.028, 0, 0.09 * z], [-0.12, 0.05, 0.05, 0.03, 0, 0.09 * z], [0.03, 0.024, 0.024, 0.024, 0, 0.09 * z]], '#a78862', 5), spine(T3, [[-0.15, 0.13, 0.09 * z, 0.045], [-0.18, 0.04, 0.09 * z, 0.03]], '#97784f', 5), spine(T3, [[0.12, 0.18, 0.045 * z, 0.03], [0.15, 0.07, 0.045 * z, 0.018], [0.18, 0.012, 0.045 * z, 0.018]], '#a78862', 5)])];
  }
  function fox(T3) {
    const C = coat('#b0531f', '#c9692f', '#eee6d8', 0.55, -0.3), W = '#efe8dc';
    return [tube(T3, [[-0.32, 0.41, 0.06, 0.05], [-0.26, 0.4, 0.1, 0.08], [-0.02, 0.385, 0.1, 0.085], [0.18, 0.4, 0.115, 0.085], [0.28, 0.44, 0.08, 0.06]], C, 7),
      tube(T3, [[0.2, 0.43, 0.09, 0.065, 35], [0.3, 0.5, 0.075, 0.06, 40]], (x, y, z, up) => up < 0.1 && x > 0.25 ? W : C(x, y, z, up), 6),
      tube(T3, [[0.28, 0.52, 0.05, 0.05, 0], [0.34, 0.525, 0.075, 0.078, -8], [0.41, 0.505, 0.052, 0.05, -15], [0.5, 0.475, 0.026, 0.024, -12], [0.535, 0.465, 0.018, 0.018, -10]], (x, y, z, up) => up < -0.05 ? W : C(x, y, z, up), 6),
      tube(T3, [[0.525, 0.472, 0.016, 0.016], [0.545, 0.468, 0.01, 0.01]], '#1d1714', 4), ...eyes(T3, 0.4, 0.53, 0.046, 0.01),
      tube(T3, [[-0.29, 0.42, 0.035, 0.035, 15], [-0.42, 0.37, 0.07, 0.065, 18], [-0.58, 0.31, 0.085, 0.075, 12], [-0.72, 0.28, 0.06, 0.055, 5], [-0.82, 0.275, 0.015, 0.015, 0]], (x, y, z, up) => x < -0.68 ? W : up > 0.3 ? '#a94f1e' : '#c46430', 6),
      ...both(z => [leaf(T3, [0.32, 0.575, 0.045 * z], [0.3, 0.69, 0.07 * z], 0.036, [0.85, 0, 0.5 * z], '#2c211b', '#e6d3bd'), tube(T3, [[-0.2, 0.45, 0.05, 0.03, -90, 0.06 * z], [-0.2, 0.34, 0.075, 0.035, -90, 0.065 * z], [-0.2, 0.24, 0.03, 0.022, -90, 0.06 * z]], '#bf6129', 5)])];
  }
  function goat(T3) {
    const C = coat('#d9d2c2', '#ebe6da', '#cfc7b5');
    return [tube(T3, [[-0.38, 0.74, 0.07, 0.06], [-0.33, 0.71, 0.15, 0.11], [-0.1, 0.67, 0.17, 0.145], [0.12, 0.67, 0.17, 0.14], [0.3, 0.71, 0.15, 0.105], [0.38, 0.76, 0.08, 0.06]], C, 7),
      tube(T3, [[0.26, 0.76, 0.12, 0.075, 40], [0.36, 0.89, 0.085, 0.055, 55], [0.42, 0.98, 0.07, 0.05, 55]], C, 6),
      tube(T3, [[0.36, 1.02, 0.045, 0.04, -20], [0.42, 1.02, 0.07, 0.055, -30], [0.51, 0.95, 0.052, 0.042, -38], [0.59, 0.885, 0.036, 0.033, -35]], C, 6), ...eyes(T3, 0.475, 1.0, 0.047, 0.011),
      spine(T3, [[0.53, 0.88, 0, 0.022], [0.52, 0.81, 0, 0.018], [0.5, 0.74, 0, 0.004]], '#bdb39d', 4), spine(T3, [[-0.37, 0.8, 0, 0.022], [-0.43, 0.87, 0, 0.022], [-0.46, 0.94, 0, 0.006]], '#d9d2c2', 4),
      ...both(z => [spine(T3, [[0.4, 1.07, 0.025 * z, 0.02], [0.34, 1.18, 0.05 * z, 0.015], [0.24, 1.23, 0.085 * z, 0.01], [0.16, 1.2, 0.11 * z, 0.004]], '#8f7f66', 5), leaf(T3, [0.39, 1.05, 0.05 * z], [0.34, 1.0, 0.16 * z], 0.028, [0.5, 0.7, 0.3 * z], '#ddd5c5'),
        tube(T3, [[-0.25, 0.8, 0.06, 0.035, -90, 0.085 * z], [-0.25, 0.66, 0.1, 0.04, -90, 0.09 * z], [-0.25, 0.46, 0.035, 0.028, -90, 0.09 * z]], '#e4decf', 5), tube(T3, [[0.25, 0.78, 0.06, 0.03, -90, 0.085 * z], [0.25, 0.64, 0.075, 0.035, -90, 0.09 * z], [0.25, 0.46, 0.035, 0.028, -90, 0.09 * z]], '#e4decf', 5)])];
  }
  // a farm dog, white so that the tint gives its coat (hex: its own colour, for the dogs that stand still)
  function dogBody(T3, hex) {
    const m = new T3.Color(hex || '#ffffff'), sh = (k) => '#' + m.clone().multiplyScalar(k).getHexString(), C = coat(sh(0.72), sh(0.95), sh(1));
    return [tube(T3, [[-0.3, 0.51, 0.06, 0.05], [-0.24, 0.49, 0.105, 0.085], [0.0, 0.47, 0.1, 0.085], [0.17, 0.47, 0.13, 0.095], [0.28, 0.52, 0.09, 0.065]], C, 7),
      tube(T3, [[0.19, 0.53, 0.09, 0.065, 40], [0.29, 0.62, 0.075, 0.06, 45]], C, 6), tube(T3, [[0.25, 0.66, 0.05, 0.05, 0], [0.32, 0.67, 0.082, 0.077, -5], [0.4, 0.645, 0.055, 0.05, -10], [0.5, 0.62, 0.036, 0.034, -6], [0.53, 0.615, 0.03, 0.03, 0]], C, 6),
      tube(T3, [[0.52, 0.632, 0.02, 0.02], [0.548, 0.63, 0.013, 0.014]], '#1a1612', 4), ...eyes(T3, 0.385, 0.675, 0.046, 0.011),
      spine(T3, [[-0.28, 0.55, 0, 0.028], [-0.38, 0.62, 0, 0.024], [-0.44, 0.73, 0, 0.016], [-0.41, 0.8, 0, 0.005]], sh(0.85), 5),
      ...both(z => [leaf(T3, [0.3, 0.73, 0.06 * z], [0.35, 0.61, 0.105 * z], 0.04, [0.3, 0.25, 0.9 * z], sh(0.6)), tube(T3, [[-0.2, 0.55, 0.05, 0.03, -90, 0.065 * z], [-0.2, 0.42, 0.08, 0.038, -90, 0.07 * z], [-0.2, 0.3, 0.03, 0.024, -90, 0.07 * z]], sh(0.92), 5)])];
  }
  // the birds: body, neck, head and bill; standing legs where the bird stands on dry ground; folded wings on the back
  function bird(T3, o) {
    const P = [tube(T3, o.body, o.coat, 7), tube(T3, o.head, o.headC, 6), tube(T3, o.bill, o.billC, 4)];
    if (o.neck) P.push(spine(T3, o.neck, o.neckC, 5)); if (o.eye) P.push(...eyes(T3, ...o.eye));
    for (const z of [1, -1]) { if (o.fold) for (const [a, b, w, c] of o.fold) P.push(...leaf(T3, [a[0], a[1], a[2] * z], [b[0], b[1], b[2] * z], w, [0, 0.35, 0.94 * z], c));
      if (o.leg) P.push(spine(T3, [[o.leg[0], o.leg[1], o.leg[2] * z, o.leg[3]], [o.leg[0] - 0.015, o.leg[1] * 0.5, o.leg[2] * z, o.leg[3] * 1.15], [o.leg[0], 0.01, o.leg[2] * z, o.leg[3] * 0.9]], o.leg[4], 4), ...leaf(T3, [o.leg[0] - o.leg[3] * 2, 0.012, o.leg[2] * z], [o.leg[0] + o.leg[3] * 7, 0.01, o.leg[2] * z], o.leg[3] * 3, [0, 1, 0], o.leg[4])); }
    return P;
  }
  const BIRDS = {
    duck: { body: [[-0.3, 0.17, 0.012, 0.03], [-0.2, 0.13, 0.07, 0.08], [-0.04, 0.1, 0.105, 0.115], [0.12, 0.1, 0.095, 0.1], [0.2, 0.13, 0.045, 0.05]], coat: (x, y, z, up) => x > 0.09 ? '#6b4630' : up > 0.55 ? '#7a6b58' : x < -0.2 ? '#26241f' : '#a8a193', neck: [[0.16, 0.13, 0, 0.045], [0.2, 0.2, 0, 0.035], [0.21, 0.25, 0, 0.036]], neckC: (x, y) => y < 0.215 ? '#f0ece0' : '#2c6238',
      head: [[0.15, 0.27, 0.035, 0.03], [0.2, 0.285, 0.058, 0.048], [0.26, 0.27, 0.036, 0.034]], headC: coat('#35764a', '#2c6238', '#245230'), bill: [[0.25, 0.268, 0.024, 0.026], [0.33, 0.25, 0.01, 0.03], [0.35, 0.247, 0.006, 0.02]], billC: '#d6a13a', eye: [0.225, 0.295, 0.044, 0.008], fold: [[[0.08, 0.17, 0.085], [-0.2, 0.18, 0.05], 0.06, '#6d6050'], [[-0.02, 0.13, 0.112], [-0.12, 0.13, 0.098], 0.022, '#3f63a6']] },
    heron: { body: [[-0.34, 0.76, 0.02, 0.03, 20], [-0.2, 0.82, 0.095, 0.08, 20], [0.02, 0.9, 0.125, 0.1, 22], [0.18, 0.97, 0.075, 0.06, 30]], coat: coat('#7f868d', '#9aa1a8', '#dfe2e4'), neck: [[0.14, 0.97, 0, 0.05], [0.25, 1.05, 0, 0.034], [0.22, 1.17, 0, 0.028], [0.3, 1.28, 0, 0.027], [0.31, 1.33, 0, 0.028]], neckC: '#d6d9dc',
      head: [[0.26, 1.355, 0.02, 0.018], [0.32, 1.36, 0.038, 0.033], [0.4, 1.35, 0.02, 0.018]], headC: (x, y, z, up) => up > 0.4 ? '#2a2d33' : '#e6e8ea', bill: [[0.39, 1.35, 0.018, 0.016], [0.6, 1.325, 0.003, 0.003]], billC: '#d9b040', eye: [0.35, 1.365, 0.026, 0.007], fold: [[[0.12, 0.98, 0.075], [-0.36, 0.76, 0.05], 0.095, '#6f767e'], [[-0.12, 0.84, 0.085], [-0.42, 0.7, 0.03], 0.05, '#33373d'], [[0.28, 1.37, 0.012], [0.12, 1.3, 0.02], 0.008, '#22252b']], leg: [0.0, 0.8, 0.045, 0.011, '#8c7a52'] },
    stork: { body: [[-0.38, 0.86, 0.02, 0.03, 15], [-0.24, 0.92, 0.11, 0.09, 15], [0.0, 1.0, 0.145, 0.115, 18], [0.2, 1.07, 0.085, 0.065, 30]], coat: coat('#f6f4ee', '#efece4', '#dcd8cd'), neck: [[0.16, 1.07, 0, 0.055], [0.27, 1.16, 0, 0.038], [0.28, 1.27, 0, 0.032], [0.33, 1.36, 0, 0.033]], neckC: '#f2f0ea',
      head: [[0.27, 1.385, 0.022, 0.02], [0.34, 1.39, 0.045, 0.04], [0.41, 1.37, 0.024, 0.022]], headC: '#f2f0ea', bill: [[0.4, 1.372, 0.024, 0.02], [0.68, 1.3, 0.004, 0.004]], billC: '#cf4a33', eye: [0.37, 1.4, 0.033, 0.009], fold: [[[0.1, 1.07, 0.09], [-0.26, 0.93, 0.075], 0.1, '#f2f0ea'], [[-0.1, 0.96, 0.105], [-0.48, 0.82, 0.03], 0.075, '#1d1d20']], leg: [0.0, 0.9, 0.055, 0.013, '#cf4a33'] },
    crow: { body: [[-0.28, 0.15, 0.008, 0.035], [-0.16, 0.16, 0.05, 0.05], [0.0, 0.17, 0.078, 0.07], [0.1, 0.2, 0.055, 0.05]], coat: coat('#22222b', '#18181e', '#141418'), neck: [[0.08, 0.2, 0, 0.045], [0.14, 0.25, 0, 0.038]], neckC: '#1b1b22',
      head: [[0.09, 0.265, 0.025, 0.022], [0.14, 0.27, 0.044, 0.038], [0.19, 0.265, 0.024, 0.022]], headC: '#1d1d25', bill: [[0.18, 0.263, 0.019, 0.014], [0.26, 0.25, 0.004, 0.004]], billC: '#2c2c31', eye: [0.165, 0.277, 0.031, 0.006, '#6b6b74'], fold: [[[0.07, 0.21, 0.05], [-0.26, 0.17, 0.025], 0.045, '#121217']], leg: [0.01, 0.11, 0.028, 0.007, '#2a2a2e'] }
  };
  function wild(K) {
    const { T3, merge } = K, B = {
      roe: deer(T3, 1, '#8a5a34', '#a06f43', '#cfae86', '#efe6d6', 0.2), red: deer(T3, 1.38, '#6a452a', '#845938', '#b39870', '#dcc59c', 0.6),
      boar: boar(T3), hare: hare(T3), fox: fox(T3), pig: pig(T3), goat: goat(T3), dog: dogBody(T3) };
    for (const k in BIRDS) B[k] = bird(T3, BIRDS[k]);
    for (const k in B) B[k] = merge(B[k].flat()); return B;
  }
  // The shared leg: 1 m long under its hip and 1 m thick at the shank, stretched by the drawer; white, the hoof dark (the
  // drawer's tint gives the coat). The forearm is thicker, the knee marked, the pastern fine.
  function leg(K) {
    const { T3, merge } = K;
    return merge([tube(T3, [[0, 0.12, 0.7, 0.5, -90], [0, -0.12, 0.78, 0.58, -90], [-0.08, -0.38, 0.56, 0.48, -90], [0.02, -0.5, 0.6, 0.52, -90], [0, -0.6, 0.42, 0.4, -90], [0, -0.84, 0.4, 0.38, -90], [0.12, -0.92, 0.5, 0.44, -90]], '#ffffff', 6),
      tube(T3, [[0.12, -0.915, 0.52, 0.47, -90], [0.24, -1, 0.68, 0.58, -90]], '#3a332d', 6)]);
  }
  // The shared wing, open in flight: root at z = 0, the tip at z = 1.1, the leading edge forward; five primaries at the tip
  function wing(K) {
    const { T3, merge } = K, W = '#ffffff', D = '#c9c9c9', P = [], up = [0, 1, 0];
    const quad = (a, b, c, d, col) => P.push(facets(T3, [...a, ...b, ...c, ...a, ...c, ...d], col), facets(T3, [...a, ...c, ...b, ...a, ...d, ...c].map((v, i) => i % 3 === 1 ? v - 0.006 : v), col));
    quad([0.3, 0, 0], [-0.22, 0, 0], [-0.3, 0.015, 0.36], [0.33, 0.03, 0.36], W); quad([0.33, 0.03, 0.36], [-0.3, 0.015, 0.36], [-0.24, 0.02, 0.68], [0.24, 0.035, 0.72], W);
    for (let i = 0; i < 4; i++) { const z = 0.08 + i * 0.16; P.push(...leaf(T3, [-0.18, 0.006, z], [-0.42, 0.0, z + 0.05], 0.08, up, D)); }
    for (let i = 0; i < 5; i++) { const a = 0.05 + i * 0.27, x = 0.2 - i * 0.09; P.push(...leaf(T3, [x, 0.03, 0.64], [x - Math.sin(a) * 0.42 + 0.03, 0.03, 0.64 + Math.cos(a) * 0.46], 0.062, up, D)); }
    return merge(P.flat());
  }

  // ---------- the farm's cattle and poultry (country.js) ----------
  // A cow's patches: a slow wave over the hide, the same for every cow of the coat
  const patch = (a, b, k) => (x, y, z) => Math.sin(x * 4.1 + k) + Math.sin(y * 5.3 + z * 3.7 + k * 2) + Math.sin(z * 6 - x * 2.3) > 0.35 ? b : a;
  const farm = {
    cow(K, c, p) {
      const { T3 } = K, H = patch(c, p, 1.3), HF = (x, y, z, up) => up < -0.75 ? '#d9b3a2' : H(x, y, z);
      const body = [tube(T3, [[-0.84, 1.16, 0.12, 0.1], [-0.8, 1.12, 0.27, 0.24], [-0.58, 1.05, 0.34, 0.31], [-0.2, 0.98, 0.38, 0.36], [0.2, 0.98, 0.37, 0.34], [0.5, 1.03, 0.35, 0.29], [0.7, 1.09, 0.27, 0.2], [0.8, 1.13, 0.16, 0.12]], HF, 9),
        tube(T3, [[-0.52, 0.72, 0.1, 0.1], [-0.38, 0.63, 0.13, 0.15], [-0.22, 0.65, 0.1, 0.12]], '#e2b0a0', 6), spine(T3, [[-0.83, 1.27, 0, 0.035], [-0.93, 1.1, 0, 0.022], [-0.92, 0.72, 0, 0.018], [-0.92, 0.6, 0, 0.045], [-0.92, 0.46, 0, 0.01]], c, 5)];
      for (const z of [0.22, -0.22]) for (const [x, f] of [[0.49, 1], [-0.62, 0]])
        body.push(tube(T3, f ? [[x, 1.06, 0.1, 0.05, -90, z * 0.85], [x, 0.78, 0.15, 0.08, -90, z], [x, 0.48, 0.08, 0.065, -90, z], [x + 0.01, 0.42, 0.085, 0.07, -90, z], [x, 0.34, 0.055, 0.05, -90, z], [x, 0.14, 0.055, 0.05, -90, z], [x + 0.02, 0.09, 0.07, 0.06, -90, z]]
          : [[x + 0.03, 1.12, 0.2, 0.07, -90, z], [x + 0.02, 0.84, 0.2, 0.09, -90, z], [x - 0.04, 0.58, 0.1, 0.065, -90, z], [x - 0.09, 0.48, 0.085, 0.06, -90, z], [x - 0.05, 0.36, 0.06, 0.05, -90, z], [x - 0.03, 0.14, 0.055, 0.05, -90, z], [x, 0.09, 0.07, 0.06, -90, z]], H, 6),
        tube(T3, [[x + (f ? 0.02 : 0), 0.095, 0.075, 0.065, -90, z], [x + 0.03, 0, 0.09, 0.075, -90, z]], '#2a2420', 6));
      const head = [tube(T3, [[-0.16, -0.09, 0.24, 0.13, 14], [0.02, 0.0, 0.18, 0.11, 20], [0.17, 0.07, 0.14, 0.1, 12]], H, 7),
        tube(T3, [[0.1, 0.12, 0.09, 0.09, -22], [0.18, 0.11, 0.15, 0.125, -28], [0.32, 0.03, 0.125, 0.1, -32], [0.47, -0.07, 0.085, 0.08, -32], [0.53, -0.11, 0.088, 0.088, -28]], (x, y, z, up) => x > 0.44 ? '#d6ab9b' : Math.abs(z) < 0.045 && up > 0.3 ? p : c, 7), ...eyes(T3, 0.25, 0.1, 0.112, 0.02),
        ...both(z => [leaf(T3, [0.13, 0.15, 0.08 * z], [0.05, 0.15, 0.29 * z], 0.055, [0.75, 0.6, 0.1 * z], c, '#d8b0a0'), spine(T3, [[0.15, 0.22, 0.07 * z, 0.028], [0.17, 0.29, 0.16 * z, 0.022], [0.22, 0.38, 0.19 * z, 0.006]], '#e6dfca', 5), tube(T3, [[0.535, -0.1, 0.017, 0.013, 0, 0.045 * z], [0.542, -0.103, 0.008, 0.006, 0, 0.045 * z]], '#5a3a32', 4)])];
      return { body: body.flat(), head: head.flat() };
    },
    sheep(K, wool) {
      const { T3 } = K, dk = '#2e2a28', m = new T3.Color(wool), sh = (k) => '#' + m.clone().multiplyScalar(k).getHexString();
      // the fleece: a tube whose stations swell and shrink, each facet a little lighter or darker
      const F = (x, y, z, up) => sh((up > 0.4 ? 1 : up < -0.4 ? 0.62 : 0.84) + 0.07 * Math.sin(x * 31 + z * 23 + y * 17));
      const bump = (g) => { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + 0.055 * Math.sin(x * 19 + y * 13) * Math.sin(z * 17 + y * 11 + 1); P.setXYZ(i, x, 0.66 + (y - 0.66) * k, z * k); } return g; };
      const body = [bump(tube(T3, [[-0.56, 0.68, 0.1, 0.1], [-0.5, 0.67, 0.22, 0.2], [-0.32, 0.66, 0.29, 0.27], [-0.12, 0.65, 0.31, 0.3], [0.08, 0.65, 0.31, 0.3], [0.28, 0.67, 0.29, 0.26], [0.45, 0.7, 0.22, 0.19], [0.54, 0.74, 0.11, 0.1]], F, 11)), tube(T3, [[-0.53, 0.74, 0.05, 0.05, 60], [-0.6, 0.62, 0.05, 0.045, 80], [-0.6, 0.5, 0.02, 0.02, 80]], F, 5)];
      for (const [x, z] of [[0.3, 0.14], [0.3, -0.14], [-0.32, 0.14], [-0.32, -0.14]]) body.push(tube(T3, [[x, 0.5, 0.065, 0.055, -90, z], [x, 0.28, 0.042, 0.037, -90, z], [x, 0.24, 0.044, 0.04, -90, z], [x, 0.06, 0.03, 0.03, -90, z], [x + 0.015, 0, 0.048, 0.042, -90, z]], dk, 5));
      const head = [tube(T3, [[-0.12, -0.04, 0.17, 0.13, 25], [0.0, 0.04, 0.13, 0.11, 25], [0.06, 0.09, 0.11, 0.095, 0]], F, 8), tube(T3, [[0.03, 0.07, 0.07, 0.065, -20], [0.1, 0.05, 0.085, 0.07, -28], [0.21, -0.01, 0.06, 0.05, -34], [0.29, -0.06, 0.038, 0.037, -30]], dk, 6), ...eyes(T3, 0.14, 0.06, 0.062, 0.011, '#8a7a5a'),
        ...both(z => [leaf(T3, [0.06, 0.1, 0.06 * z], [0.02, 0.07, 0.19 * z], 0.034, [0.6, 0.75, 0.1 * z], dk)])];
      return { body: body.flat(), head: head.flat() };
    },
    hen(K, c) {
      const { T3 } = K, m = new T3.Color(c), sh = (k) => '#' + m.clone().multiplyScalar(k).getHexString(), C = coat(sh(0.9), sh(1), sh(0.75));
      const body = [tube(T3, [[-0.17, 0.35, 0.05, 0.045, -20], [-0.09, 0.3, 0.115, 0.095, -10], [0.04, 0.27, 0.13, 0.11, 0], [0.15, 0.31, 0.085, 0.07, 25], [0.2, 0.36, 0.045, 0.04, 40]], C, 7)];
      for (const [dx, dy, dz, k] of [[-0.3, 0.56, 0, 0.8], [-0.33, 0.49, 0.03, 0.7], [-0.33, 0.49, -0.03, 0.7], [-0.3, 0.42, 0.04, 0.85], [-0.3, 0.42, -0.04, 0.85]]) body.push(...leaf(T3, [-0.13, 0.35, dz * 0.5], [dx, dy, dz], 0.045, [0, 0.1, dz < 0 ? -1 : 1], sh(k)));   // the tail
      for (const z of [1, -1]) body.push(...leaf(T3, [0.1, 0.31, 0.1 * z], [-0.17, 0.3, 0.075 * z], 0.065, [0, 0.25, 0.96 * z], sh(0.82)), spine(T3, [[0.02, 0.18, 0.05 * z, 0.026], [0.0, 0.11, 0.05 * z, 0.012], [0.02, 0.008, 0.05 * z, 0.01]], '#d9a032', 4), ...[-0.5, 0, 0.5].flatMap(a => leaf(T3, [0.01, 0.01, 0.05 * z], [0.01 + Math.cos(a) * 0.065, 0.008, 0.05 * z + Math.sin(a) * 0.065], 0.01, [0, 1, 0], '#d9a032')));
      const head = [tube(T3, [[-0.02, -0.08, 0.06, 0.05, 60], [0.02, 0.0, 0.05, 0.043, 60], [0.05, 0.035, 0.045, 0.04, 20], [0.085, 0.04, 0.028, 0.026, 0]], C, 6), tube(T3, [[0.08, 0.038, 0.018, 0.016], [0.125, 0.026, 0.004, 0.004]], '#d9a032', 4), ...eyes(T3, 0.07, 0.05, 0.033, 0.007),
        ...[[0.075, 0.105, 0.02], [0.045, 0.12, 0.022], [0.012, 0.105, 0.02]].flatMap(([x, y, w]) => leaf(T3, [x - 0.01, 0.065, 0], [x, y, 0], w, [0, 0, 1], '#c42a2a')), ...leaf(T3, [0.085, 0.022, 0], [0.085, -0.035, 0], 0.016, [0, 0, 1], '#c42a2a')];
      return { body: body.flat(), head: head.flat() };
    }
  };
  // a draught horse at rest (the towns): the same build as the troopers' horses, heavier, with its collar
  function horse(K, c = '#7a4f30', d = '#3f2a1a') {
    const { T3 } = K, C = coat('#6b4429', c, '#5e3c25'), P = [tube(T3, [[-0.88, 1.22, 0.12, 0.1], [-0.82, 1.2, 0.27, 0.25], [-0.6, 1.2, 0.34, 0.33], [-0.25, 1.15, 0.33, 0.34], [0.1, 1.13, 0.34, 0.34], [0.4, 1.17, 0.36, 0.31], [0.62, 1.22, 0.33, 0.24], [0.78, 1.22, 0.18, 0.14]], C, 9),
      tube(T3, [[0.52, 1.28, 0.3, 0.15, 42], [0.72, 1.48, 0.235, 0.125, 50], [0.9, 1.68, 0.17, 0.1, 50], [0.98, 1.78, 0.14, 0.085, 35]], C, 8),
      tube(T3, [[0.9, 1.84, 0.09, 0.08, -35], [0.99, 1.82, 0.15, 0.11, -46], [1.12, 1.68, 0.125, 0.09, -50], [1.25, 1.52, 0.085, 0.07, -52], [1.31, 1.44, 0.078, 0.066, -50]], (x, y, z, up) => x + (1.7 - y) > 1.42 ? '#4a3123' : Math.abs(z) < 0.03 && up > 0.1 ? '#e9e2d4' : c, 7), ...eyes(T3, 1.06, 1.8, 0.105, 0.02),
      spine(T3, [[-0.86, 1.33, 0, 0.06], [-0.98, 1.2, 0, 0.075], [-1.0, 0.85, 0, 0.07], [-0.97, 0.52, 0, 0.015]], d, 6)];
    for (let i = 0; i < 7; i++) { const k = i / 6, x = 0.48 + k * 0.42, y = 1.56 + k * 0.32; P.push(...leaf(T3, [x, y, 0], [x - 0.05, y - 0.27, 0.15], 0.12, [0.1, 0.4, 0.9], d)); }   // the mane, fallen to the left
    P.push(...leaf(T3, [0.94, 1.92, 0], [1.09, 1.76, 0.02], 0.05, [0.6, 0.75, 0], d));
    for (const z of [1, -1]) { P.push(...leaf(T3, [0.93, 1.87, 0.045 * z], [0.95, 2.05, 0.075 * z], 0.038, [0.9, 0, 0.4 * z], c));
      for (const [x, f] of [[0.47, 1], [-0.6, 0]]) P.push(tube(T3, f ? [[x, 1.18, 0.12, 0.06, -90, 0.17 * z], [x, 0.92, 0.17, 0.09, -90, 0.2 * z], [x, 0.6, 0.095, 0.075, -90, 0.2 * z], [x + 0.01, 0.53, 0.1, 0.08, -90, 0.2 * z], [x, 0.44, 0.065, 0.058, -90, 0.2 * z], [x, 0.2, 0.065, 0.06, -90, 0.2 * z], [x + 0.03, 0.11, 0.1, 0.085, -90, 0.2 * z]]
        : [[x + 0.04, 1.2, 0.24, 0.09, -90, 0.2 * z], [x + 0.03, 0.92, 0.23, 0.11, -90, 0.2 * z], [x - 0.04, 0.68, 0.12, 0.08, -90, 0.2 * z], [x - 0.1, 0.58, 0.1, 0.075, -90, 0.2 * z], [x - 0.06, 0.46, 0.07, 0.06, -90, 0.2 * z], [x - 0.04, 0.2, 0.065, 0.06, -90, 0.2 * z], [x - 0.01, 0.11, 0.1, 0.085, -90, 0.2 * z]], (x2, y) => y < 0.42 ? d : c, 7),
        tube(T3, [[x + (f ? 0.03 : -0.01), 0.11, 0.095, 0.085, -90, 0.2 * z], [x + 0.03, 0, 0.12, 0.105, -90, 0.2 * z]], '#1c1a18', 7)); }
    const t = new T3.TorusGeometry(0.31, 0.065, 5, 10).toNonIndexed(); t.scale(0.8, 1.15, 1); t.rotateY(Math.PI / 2); t.rotateZ(-0.62); t.translate(0.6, 1.36, 0); P.push(facets(T3, [...t.attributes.position.array], '#4a3626'));   // the collar
    return P;
  }
  function dog(K, hex) { const { T3 } = K, P = dogBody(T3, hex), d = '#' + new T3.Color(hex).multiplyScalar(0.85).getHexString();
    for (const [x, z] of [[0.17, 0.065], [0.17, -0.065], [-0.2, 0.065], [-0.2, -0.065]]) P.push(tube(T3, [[x, 0.45, 0.05, 0.034, -90, z], [x - 0.01, 0.24, 0.03, 0.026, -90, z], [x, 0.05, 0.022, 0.022, -90, z], [x + 0.02, 0, 0.036, 0.028, -90, z]], d, 5)); return P; }

  // ---------- the field gun ----------
  // A light 6-pounder of the 1790s: the bronze barrel turned with its rings, dolphins and cascabel; two tapered cheeks that
  // run back into the trail, tied by transoms; the ammunition coffer between them; dished wheels of twelve spokes with an
  // iron tyre; the elevating screw, the trail's handspike, the sponge hung under the axle. The axle over the origin.
  function gun(K, { wood = '#c79c3c', dark = '#a8822f', iron = '#2a2624', metal = '#b07c45' } = {}) {
    const { T3, merge } = K, P = [], AX = 0.66, BY = 1.02, box = (x0, x1, y0, y1, z0, z1, c, k = 0) => {          // k: how much it leans with x (y = k x)
      const v = (x, y, z) => [x, y + k * x, z], A = [v(x0, y0, z0), v(x1, y0, z0), v(x1, y1, z0), v(x0, y1, z0), v(x0, y0, z1), v(x1, y0, z1), v(x1, y1, z1), v(x0, y1, z1)], V = [];
      for (const [a, b, d, e] of [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [3, 7, 6, 2], [1, 2, 6, 5], [0, 4, 7, 3]]) V.push(...A[a], ...A[b], ...A[d], ...A[a], ...A[d], ...A[e]); return facets(T3, V, c); };
    const slab = (pts, z0, z1, c) => { const V = [], n = pts.length;                                                        // a plank cut to an outline [x, y] (convex, counter-clockwise seen from +z), z0 < z1
      for (let i = 1; i < n - 1; i++) { V.push(...pts[0], z1, ...pts[i], z1, ...pts[i + 1], z1, ...pts[0], z0, ...pts[i + 1], z0, ...pts[i], z0); }
      for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; V.push(...a, z1, ...a, z0, ...b, z0, ...a, z1, ...b, z0, ...b, z1); } return facets(T3, V, c); };
    const lathe = (pts, c, n = 12) => tube(T3, pts.map(([x, r]) => [x, BY, r, r]), c, n), br = (x, y, z, up) => up > 0.75 ? '#c9945a' : metal;
    P.push(lathe([[-0.4, 0.1], [-0.39, 0.142], [-0.33, 0.142], [-0.32, 0.128], [0.12, 0.122], [0.13, 0.132], [0.17, 0.132], [0.18, 0.115], [0.62, 0.107], [0.63, 0.115], [0.67, 0.115], [0.68, 0.099], [1.4, 0.082], [1.43, 0.093], [1.45, 0.082], [1.54, 0.104], [1.6, 0.112], [1.62, 0.1]], br), lathe([[1.612, 0.062], [1.624, 0.062]], '#17120f', 10),
      lathe([[-0.54, 0.02], [-0.52, 0.05], [-0.48, 0.055], [-0.45, 0.035], [-0.43, 0.045], [-0.39, 0.1]], br, 9));                                                                                              // the cascabel
    for (const z of [1, -1]) { P.push(spine(T3, [[0.36, BY + 0.1, 0.05 * z, 0.018], [0.39, BY + 0.165, 0.05 * z, 0.018], [0.52, BY + 0.165, 0.05 * z, 0.018], [0.55, BY + 0.095, 0.05 * z, 0.018]], metal, 5));   // the dolphins
      const Z = (a, b) => z > 0 ? [a, b] : [-b, -a], ck = Z(0.135, 0.215);
      P.push(slab([[-0.42, 0.62], [0.42, 0.72], [0.5, 0.84], [0.42, 1.0], [0.12, 1.02], [-0.42, 0.9]], ...ck, wood), slab([[-1.75, 0.2], [-0.42, 0.62], [-0.42, 0.9], [-1.62, 0.46]], ...ck, wood), slab([[-2.36, 0.0], [-2.2, 0.0], [-1.75, 0.2], [-1.62, 0.46], [-2.3, 0.24], [-2.42, 0.12]], ...Z(0.1, 0.18), wood));
      const st = Z(0.13, 0.222); for (const [x, y0, y1, k] of [[-0.6, 0.55, 0.86, 0.33], [-1.35, 0.3, 0.6, 0.33], [-0.1, 0.65, 0.985, 0.1]]) P.push(box(x - 0.025, x + 0.025, y0 - k * x, y1 - k * x, ...st, iron, k));
      P.push(tube(T3, [[0.18, BY, 0.045, 0.045, 0, 0.17 * z], [0.24, BY, 0.045, 0.045, 0, 0.17 * z]], metal, 6), slab([[0.12, 0.99], [0.34, 1.0], [0.33, 1.075], [0.14, 1.07]], ...Z(0.14, 0.225), iron));                                                                                              // the trunnion and its cap
      // the wheel
      const wz = 0.73 * z, N = 16, R0 = 0.66, V = [], VI = [], at = (r, a, zz) => [Math.cos(a) * r, AX + Math.sin(a) * r, zz];
      const ring = (O, ro, ri, w) => { for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU, z0 = wz - w, z1 = wz + w, q = (p1, p2, p3, p4) => O.push(...p1, ...p2, ...p3, ...p1, ...p3, ...p4);
        q(at(ro, a, z0), at(ro, b, z0), at(ro, b, z1), at(ro, a, z1)); q(at(ri, a, z1), at(ri, b, z1), at(ri, b, z0), at(ri, a, z0)); q(at(ro, a, z1), at(ro, b, z1), at(ri, b, z1), at(ri, a, z1)); q(at(ri, a, z0), at(ri, b, z0), at(ro, b, z0), at(ro, a, z0)); } };
      ring(V, R0 - 0.02, R0 - 0.105, 0.036); ring(VI, R0, R0 - 0.02, 0.042); P.push(facets(T3, V, wood), facets(T3, VI, iron));
      for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU, c = Math.cos(a), s = Math.sin(a); P.push(spine(T3, [[c * 0.07, AX + s * 0.07, wz - 0.03 * z, 0.026], [c * 0.57, AX + s * 0.57, wz, 0.019]], dark, 4)); }
      const nave = (r, a, b, c) => { const g = new T3.CylinderGeometry(r, r, b - a, 9).toNonIndexed(); g.rotateX(Math.PI / 2); g.translate(0, AX, (a + b) / 2 * z); return facets(T3, [...g.attributes.position.array], c); };
      P.push(nave(0.092, 0.6, 0.85, wood), nave(0.1, 0.6, 0.635, iron), nave(0.098, 0.8, 0.835, iron), nave(0.04, 0.83, 0.9, iron)); }
    P.push(box(-0.06, 0.06, AX - 0.06, AX + 0.07, -0.62, 0.62, dark), box(-0.035, 0.035, AX - 0.085, AX - 0.055, -0.62, 0.62, iron));                                              // the axle-tree
    for (const [x, y] of [[0.36, 0.76], [-0.5, 0.62], [-1.5, 0.3], [-2.2, 0.06]]) P.push(box(x - 0.05, x + 0.05, y, y + 0.14, -0.14, 0.14, dark));                                  // the transoms
    P.push(box(-1.28, -0.72, 0.72 + 0.33, 0.98 + 0.33, -0.2, 0.2, wood, 0.33), box(-1.3, -0.7, 0.98 + 0.33, 1.02 + 0.33, -0.215, 0.215, dark, 0.33)); for (const x of [-1.14, -0.86]) P.push(box(x - 0.02, x + 0.02, 1.05, 1.36, -0.22, 0.22, iron, 0.33));   // the coffer
    P.push(spine(T3, [[-0.32, 0.72, 0, 0.022], [-0.32, 0.9, 0, 0.022]], iron, 6), spine(T3, [[-0.4, 0.74, 0, 0.012], [-0.24, 0.74, 0, 0.012]], iron, 4), spine(T3, [[-2.34, 0.17, 0, 0.022], [-2.95, 0.4, 0, 0.017]], dark, 5), spine(T3, [[-2.36, 0.1, -0.06, 0.018], [-2.46, 0.1, 0, 0.018], [-2.36, 0.1, 0.06, 0.018]], iron, 5));   // the screw, the handspike, the trail's ring
    P.push(spine(T3, [[-1.5, 0.36, 0.27, 0.014], [0.5, 0.72, 0.27, 0.014]], '#8a6a44', 4), tube(T3, [[0.48, 0.717, 0.045, 0.045, 10, 0.27], [0.68, 0.753, 0.045, 0.045, 10, 0.27]], '#cfc4ac', 6), tube(T3, [[-1.58, 0.345, 0.04, 0.04, 10, 0.27], [-1.48, 0.363, 0.04, 0.04, 10, 0.27]], '#8a6a44', 6));   // the sponge and rammer
    return merge(P);
  }
  // ---------- the ammunition wagon ----------
  // wagon(kit): { body, wheel(r) }, the axles at x = -0.95 (wheels 0.62 m) and 1.0 (0.55 m), the shafts forward to a horse
  // at 3.75: a boat-shaped bed of planks between stakes and raves, a canvas tilt sagging between its hoops and gathered at
  // the ends, a tool chest in front, a barrel and a bucket slung outside.
  function wagon(K) {
    const { T3, merge } = K, WD = '#80603a', WL = '#957246', DK = '#4f3824', IR = '#2a2624', CV = '#e2dac4', P = [];
    const bar = (a, b, r, c, n = 4) => P.push(spine(T3, [[...a, r], [...b, r]], c, n)), sag = (x) => 0.1 * (x / 1.5) ** 2;          // the bed rises to its ends
    const N = 6, X = Array.from({ length: N + 1 }, (_, i) => -1.5 + 3 * i / N), quad = (V, a, b, c, d) => V.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i < N; i++) { const a = X[i], b = X[i + 1], V = [];
      quad(V, [a, 0.9 + sag(a), 0.5], [b, 0.9 + sag(b), 0.5], [b, 0.9 + sag(b), -0.5], [a, 0.9 + sag(a), -0.5]); quad(V, [a, 0.84 + sag(a), -0.5], [b, 0.84 + sag(b), -0.5], [b, 0.84 + sag(b), 0.5], [a, 0.84 + sag(a), 0.5]); P.push(facets(T3, V, DK));
      for (const z of [1, -1]) for (let k = 0; k < 3; k++) { const y0 = 0.84 + k * 0.19, y1 = y0 + 0.182, w = (y) => (0.5 + (y - 0.84) * 0.17) * z, S = [], q = (A, B, C, D) => z > 0 ? quad(S, A, B, C, D) : quad(S, D, C, B, A), t = 0.035 * z;   // the planks, leaning out
        q([a, y0 + sag(a), w(y0)], [b, y0 + sag(b), w(y0)], [b, y1 + sag(b), w(y1)], [a, y1 + sag(a), w(y1)]); q([a, y1 + sag(a), w(y1) - t], [b, y1 + sag(b), w(y1) - t], [b, y0 + sag(b), w(y0) - t], [a, y0 + sag(a), w(y0) - t]); q([a, y1 + sag(a), w(y1)], [b, y1 + sag(b), w(y1)], [b, y1 + sag(b), w(y1) - t], [a, y1 + sag(a), w(y1) - t]); P.push(facets(T3, S, k % 2 ? WD : WL)); } }
    for (const z of [1, -1]) { P.push(spine(T3, X.map(x => [x * 1.03, 1.44 + sag(x), 0.61 * z, 0.034]), DK, 4));
      for (const x of [-1.42, -0.72, 0, 0.72, 1.42]) bar([x, 0.8 + sag(x), 0.51 * z], [x, 1.46 + sag(x), 0.63 * z], 0.032, DK);
      P.push(spine(T3, [[0.9, 0.78, 0.44 * z, 0.045], [2.2, 0.9, 0.46 * z, 0.042], [3.7, 1.06, 0.45 * z, 0.032], [4.45, 1.12, 0.4 * z, 0.026]], WD, 5)); }                // the shafts
    for (const x of [-1.5, 1.5]) { const V = [], s = Math.sign(x), y = sag(x), A = [x, 0.86 + y, 0.5], B = [x, 0.86 + y, -0.5], C = [x, 1.42 + y, -0.59], D = [x, 1.42 + y, 0.59]; quad(V, A, B, C, D); quad(V, D, C, B, A); P.push(facets(T3, V, s > 0 ? WD : WL)); bar([x + 0.03 * s, 1.05 + y, 0.55], [x + 0.03 * s, 1.05 + y, -0.55], 0.03, DK); }
    // the tilt: arches along the bed, high at the hoops and sagging between them, drawn in at both ends
    const M = 9, arch = (x, k, f = 1) => Array.from({ length: M + 1 }, (_, j) => { const a = Math.PI * j / M; return [x, 1.42 + sag(x) + Math.pow(Math.sin(a), 0.72) * 0.78 * k, Math.cos(a) * 0.63 * f]; });
    const st = [[-1.62, 0.8, 0.93], [-1.42, 1, 1], [-0.95, 0.955, 0.985], [-0.47, 1, 1], [0, 0.955, 0.985], [0.47, 1, 1], [0.95, 0.955, 0.985], [1.42, 1, 1], [1.62, 0.8, 0.93]].map(([x, k, f]) => arch(x, k, f)), V = [], VI = [];
    for (let i = 0; i < st.length - 1; i++) for (let j = 0; j < M; j++) { quad(V, st[i][j], st[i + 1][j], st[i + 1][j + 1], st[i][j + 1]); quad(VI, st[i][j + 1], st[i + 1][j + 1], st[i + 1][j], st[i][j]); }
    P.push(facets(T3, V, (x, y, z, up) => up > 0.7 ? '#ebe4d0' : up > 0.2 ? CV : '#d3cab2'), facets(T3, VI, '#8d846e'));
    for (const x of [-1.42, -0.47, 0.47, 1.42]) P.push(spine(T3, arch(x, 0.985, 0.985).map(p => [...p, 0.022]), DK, 4));
    // the gear underneath: axle-trees, bolsters, the perch, the tool chest, the barrel and the bucket
    for (const [x, y] of [[-0.95, 0.62], [1.0, 0.55]]) { P.push(tube(T3, [[x - 0.06, y, 0.06, 0.62], [x + 0.06, y, 0.06, 0.62]], IR, 4)); for (const z of [0.36, -0.36]) bar([x, y, z], [x, 0.88, z], 0.05, DK); bar([x, 0.82, 0.52], [x, 0.82, -0.52], 0.055, WD); }
    bar([-0.95, 0.66, 0], [1.0, 0.6, 0], 0.045, WD); bar([2.55, 0.94, 0.45], [2.55, 0.94, -0.45], 0.035, WD);
    P.push(tube(T3, [[-0.32, 0.66, 0.13, 0.13, 0, 0.5], [-0.17, 0.66, 0.16, 0.16, 0, 0.5], [0.12, 0.66, 0.16, 0.16, 0, 0.5], [0.27, 0.66, 0.13, 0.13, 0, 0.5]], WL, 9)); for (const x of [-0.2, 0.15]) P.push(tube(T3, [[x - 0.018, 0.66, 0.166, 0.166, 0, 0.5], [x + 0.018, 0.66, 0.166, 0.166, 0, 0.5]], IR, 9));
    P.push(tube(T3, [[-1.5, 0.7, 0.13, 0.13, -90, -0.2], [-1.5, 0.46, 0.1, 0.1, -90, -0.2]], WL, 8), spine(T3, [[-1.5, 0.7, -0.32, 0.01], [-1.5, 0.86, -0.2, 0.01], [-1.5, 0.7, -0.08, 0.01]], IR, 3));
    const wheel = (r) => { const Q = [], T = 14, at = (q, a, z) => [Math.cos(a) * q, Math.sin(a) * q, z];
      const ring = (ro, ri, w, c) => { const O = []; for (let i = 0; i < T; i++) { const a = i / T * TAU, b = (i + 1) / T * TAU; quad(O, at(ro, a, -w), at(ro, b, -w), at(ro, b, w), at(ro, a, w)); quad(O, at(ri, a, w), at(ri, b, w), at(ri, b, -w), at(ri, a, -w)); quad(O, at(ro, a, w), at(ro, b, w), at(ri, b, w), at(ri, a, w)); quad(O, at(ri, a, -w), at(ri, b, -w), at(ro, b, -w), at(ro, a, -w)); } Q.push(facets(T3, O, c)); };
      ring(r - 0.018, r - 0.1, 0.036, WD); ring(r, r - 0.018, 0.042, IR);
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; Q.push(spine(T3, [[...at(0.06, a, 0), 0.026], [...at(r - 0.09, a, 0), 0.02]], WL, 4)); }
      const nave = (q, d, c) => { const g = new T3.CylinderGeometry(q, q, d, 8).toNonIndexed(); g.rotateX(Math.PI / 2); Q.push(facets(T3, [...g.attributes.position.array], c)); }; nave(0.088, 0.2, WL); nave(0.095, 0.06, IR); nave(0.036, 0.28, IR); return merge(Q); };
    return { body: merge(P), wheel };
  }
  window.V3D_BEASTS = { tube, spine, leaf, wild, leg, wing, farm, horse, dog, gun, wagon };
})();
