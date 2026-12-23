// props3d.js: the camp's and the villages' things in low-poly detail (review of the 3D elements, 23 December 2026).
//
// country.js drew these as a few plain boxes, cones and cylinders. Here each is built from boards, staves, hoops, folded
// cloth and rope with the kit's tools (lowpoly-kit.js), bent and uneven, its shade baked in, and takes the place of the
// old one of the same name in V3D_KIT.PROPS: the same origin, front (+x) and ground, so that the places of the data and the
// marks of the walk grids still hold. A prop is made once and copied; a function returns a list of one geometry, as before.
// (country.js keeps its own shapes for the case that this file or the kit is missing.)
(() => {
  'use strict';
  const K = window.V3D_KIT, L = window.LPK; if (!K || !K.PROPS || !L) return;
  const TAU = Math.PI * 2, V = L.V, lerp = (a, b, t) => a + (b - a) * t;
  const WOOD = ['#8a6a48', '#7b5c3d', '#967552', '#836140'], DARK = ['#5f4630', '#6b4f36', '#574029'], IRON = '#3d3e42', ROPE = '#a3946f', CANVAS = ['#e9e0c6', '#e2d8bb', '#efe7d0', '#dcd1b3'], SOIL = '#a3916c';
  const mv = (P, x, y, z, ry = 0, rz = 0, rx = 0) => { if (rx) L.rotateAxis(P, [1, 0, 0], rx); if (rz) L.rotateAxis(P, [0, 0, 1], rz); if (ry) L.rotateY(P, ry); return L.translate(P, [x, y, z]); };
  const box = (w, h, d, c, b = 0.012) => L.bevelBox(w, h, d, b, c);
  const bx = (w, h, d, c) => { const P = L.part(), k = L.C(c); for (const y of [-1, 1]) for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) L.vert(P, x * w / 2, y * h / 2, z * d / 2, k); P.t.push(0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; P.t.push(i, j, j + 4, i, j + 4, i + 4); } return L.orientConvex(P, [0, 0, 0]); };   // twelve faces
  const board = (l, w, t, o) => L.rotateAxis(L.plank(l, w, t, Object.assign({ segs: 2, chamfer: 0 }, o)), [1, 0, 0], Math.PI / 2);   // a plank lying flat (L.plank stands on its edge)
  const rod = (a, b, r, c, n = 5, r2 = r) => L.tube([a, b], [r, r2], n, { capStart: true, capEnd: true, col: c });
  const disc = (r, y, c, n = 10, rz = r) => { const P = L.part(), k = L.C(c), o = L.vert(P, 0, y, 0, k), v = []; for (let i = 0; i < n; i++) v.push(L.vert(P, Math.cos(i / n * TAU) * r, y, Math.sin(i / n * TAU) * rz, k)); for (let i = 0; i < n; i++) P.t.push(o, v[(i + 1) % n], v[i]); return P; };
  const slack = (a, b, r, c, sag = 0.08, n = 4) => { const p = []; for (let i = 0; i <= n; i++) { const t = i / n, q = V.lerp(a, b, t); q[1] -= sag * Math.sin(Math.PI * t); p.push(q); } return L.tube(p, r, 3, { col: c }); };
  // a sheet of cloth seen from either side: f(u, v) gives the point, c(u, v) the colour
  // (each cell has its own corners, so that a stripe or a hem keeps its colour), its inner side darker by `back`
  // (negative: the cells' first side is the inner one)
  function cloth(nu, nv, f, c, back = 0.8) {
    const P = L.part(), G = []; for (let i = 0; i <= nu; i++) { G.push([]); for (let j = 0; j <= nv; j++) G[i].push(f(i / nu, j / nv)); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { let k = L.C(c(i / nu, j / nv, i, j)), d = k.clone().multiplyScalar(Math.abs(back)); if (back < 0) [k, d] = [d, k]; const q = [G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1]], a = q.map(p => L.vert(P, p[0], p[1], p[2], k)), b = q.map(p => L.vert(P, p[0], p[1], p[2], d)); P.t.push(a[0], a[1], a[2], a[0], a[2], a[3], b[0], b[2], b[1], b[0], b[3], b[2]); }
    return P;
  }
  const mixc = (a, b, t) => L.mix(a, b, t), ground = (P, reach = 0.35, st = 0.5) => L.bakeAO(P, { ground: 0, groundReach: reach, strength: st, min: 0.45 });
  const MADE = new Map(), once = (k, f) => { if (!MADE.has(k)) { const parts = f(L.rng(L.hashSeed(977, k.length * 131 + k.charCodeAt(0) * 7 + k.charCodeAt(k.length - 1)))); MADE.set(k, L.geometry(parts, { seed: k.length + 3, facet: 0.05 })); } return MADE.get(k).clone(); };

  // ---------- canvas ----------
  const guy = (out, a, b, R) => { out.push(slack(a, [b[0], 0.1, b[2]], 0.009, ROPE, 0.03, 2)); const d = V.norm([b[0] - a[0], 0, b[2] - a[2]]); out.push(rod([b[0] + d[0] * 0.05, -0.08, b[2] + d[2] * 0.05], [b[0] - d[0] * 0.04, 0.17, b[2] - d[2] * 0.04], 0.026, DARK[R.int(0, 2)], 4, 0.032)); };
  // the officer's marquee: walls of canvas panels, a hipped roof that sags between its two poles, a scalloped valance edged
  // in red, the door's two curtains tied back over the camp bed and the carpet, ropes to pegs, the company's pennant
  function officerTent(R) {
    const out = [], HX = 2.35, HZ = 1.8, HW = 1.62, HT = 3.05, RX = 0.75, rn = L.noise3(41);
    const per = 2 * (HX + HZ) * 2, at = s => {                                    // a point along the wall's plan from the front's middle, s 0..1
      let d = s * per; const seg = [[HX, 0, 0, 1, HZ], [HX, HZ, -1, 0, 2 * HX], [-HX, HZ, 0, -1, 2 * HZ], [-HX, -HZ, 1, 0, 2 * HX], [HX, -HZ, 0, 1, HZ]];
      for (const [x, z, dx, dz, l] of seg) { if (d <= l + 1e-6) return [x + dx * d, z + dz * d, -(-dz) , dx]; d -= l; } return [HX, 0, 1, 0]; };
    const D0 = 0.62 / per, N = 34;                                                // the wall, from one side of the door round to the other
    out.push(cloth(N, 3, (u, v) => { const s = lerp(D0, 1 - D0, u), p = at(s), f = 1 + 0.02 * Math.sin(u * N * 1.7) * (1 - v * 0.6) + (1 - v) * 0.03; return [p[0] * f, v * HW, p[1] * f]; },
      (u, v, i) => v < 0.2 ? mixc(CANVAS[i % 3], SOIL, 0.45) : mixc(CANVAS[Math.floor(i / 2) % 4], '#c9bd9c', 0.25 * (1 - v)), -0.4));
    // the roof: four faces to a short ridge, in courses, sagging
    const NR = 28, ro = 1.09, eave = u => { const p = at((u + 0.0) % 1); return [p[0] * ro, HW + 0.02, p[1] * ro]; }, ridge = u => { const p = at(u % 1); return [Math.max(-RX, Math.min(RX, p[0])), HT, 0]; };
    out.push(cloth(NR, 5, (u, v) => { const a = eave(u), b = ridge(u), q = V.lerp(a, b, v), s = Math.sin(Math.PI * v); q[1] -= 0.2 * s + 0.03 * s * rn(u * 9, v * 4, 1); return q; },
      (u, v, i) => mixc(CANVAS[(i + (v > 0.5 ? 1 : 0)) % 4], '#cdbf9b', 0.18 * (1 - v)), -0.45));
    // the valance: scallops under the eave with a red binding
    const NV = 72, row = [0, 0.16, 0.74, 1]; out.push(cloth(NV, 3, (u, w) => { const v = row[Math.round(w * 3)], a = eave(u), k = Math.round(u * NV) % 4, dr = v * (k === 0 ? 0.17 : k === 2 ? 0.29 : 0.255); return [a[0] * (1.006 + v * 0.012), a[1] + 0.012 - dr, a[2] * (1.006 + v * 0.012)]; }, (u, v, i, j) => j === 1 ? '#efe6cd' : '#a5372b'));
    out.push(mv(bx(2 * HX - 0.1, 0.02, 2 * HZ - 0.1, '#75683f'), 0, 0.012, 0));
    // the inside, dark, with a carpet, a camp bed and a table with its papers
    out.push(mv(L.paint(cloth(1, 1, (u, v) => [HX - 0.25, v * 1.6, lerp(-0.62, 0.62, u)], () => '#3b3024'), '#3b3024'), -0.9, 0, 0));
    out.push(mv(box(2.2, 0.02, 1.3, '#8a3b30'), 1.25, 0.02, 0), mv(box(1.6, 0.02, 0.8, '#c9a55c'), 1.25, 0.035, 0));
    // the door's curtains, gathered and tied
    for (const s of [-1, 1]) out.push(cloth(6, 6, (u, v) => { const tie = 1 - 0.55 * Math.sin(Math.PI * Math.min(1, v * 1.5)) * (v < 0.67 ? 1 : 0), w = 0.6 * (v > 0.66 ? lerp(1, 0.6, (1 - v) * 2.9) : 0.42 * tie + 0.12); return [HX + 0.07 + 0.045 * Math.sin(u * 5 * 2.2) , v * (HW - 0.02), s * (0.66 - u * w)]; }, (u, v, i) => CANVAS[i % 4]));
    for (const s of [-1, 1]) out.push(mv(box(0.1, 0.05, 0.2, '#a5372b'), HX + 0.09, 0.98, s * 0.56));
    // the poles, their gilt balls, the pennant
    for (const x of [-RX, RX]) out.push(rod([x, 0, 0], [x, HT + 0.34, 0], 0.04, DARK[1], 6), mv(L.paint(L.scale(L.icosphere(1), 0.075), '#c9a24a'), x, HT + 0.4, 0));
    out.push(rod([RX, HT + 0.3, 0], [RX, HT + 1.1, 0], 0.02, DARK[0], 5), cloth(6, 2, (u, v) => [RX - u * 0.85, HT + 1.05 - 0.36 * lerp(v, 0.5, u * 0.75), 0.07 * Math.sin(u * 6)], (u, v) => u < 0.34 ? '#27427f' : u < 0.67 ? '#efe9da' : '#b0392e'));
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { guy(out, [x * HX * ro, HW, z * HZ * ro], [x * (HX + 0.95), 0, z * (HZ + 0.85)], R); guy(out, [x * 0.8, HW, z * HZ * ro], [x * 0.85, 0, z * (HZ + 1.05)], R); }
    guy(out, [-HX * ro, HW, 0], [-HX - 1.1, 0, 0], R);
    return out;
  }
  // the bell of arms and the guard's bell tent: a cone of panels that hangs from its pole, a short wall, the door laid back
  function bellTent(R) {
    const out = [], N = 18, r0 = 1.72, H = 2.75, hw = 0.34, a0 = TAU / N, rad = v => lerp(r0, 0.07, Math.pow(v, 0.86));
    const op = v => a0 * 1.35 * Math.max(0, 1 - Math.max(0, v - 0.18) / 0.5) + 0.0, ang = (u, v) => op(v) + u * (TAU - 2 * op(v)), hem = (u, v, r) => { const a = ang(u, 0); return [Math.cos(a) * r, v, Math.sin(a) * r]; };   // op: the door, a tall gap that closes two thirds of the way up
    out.push(cloth(N - 2, 6, (u, v) => { const a = ang(u, v), r = rad(v) * (1 + 0.018 * Math.cos(u * (N - 2) * Math.PI) * (1 - v)); return [Math.cos(a) * r, hw + v * (H - hw), Math.sin(a) * r]; }, (u, v, i) => mixc(CANVAS[i % 4], '#cbbf9e', 0.25 * (1 - v)), -0.36));
    out.push(cloth(N - 2, 2, (u, v) => hem(u, v * hw, r0 * (1.04 - v * 0.04)), (u, v, i) => v < 0.5 ? mixc(SOIL, CANVAS[1], 0.3) : CANVAS[i % 3], -0.36));
    out.push(cloth(2 * N, 1, (u, v) => { const k = Math.round(u * 2 * N) % 2; return hem(u, hw + 0.03 - v * (k ? 0.09 : 0.17), r0 * (1.05 + v * 0.01)); }, () => '#d6cbab'));
    for (const s of [-1, 1]) out.push(cloth(3, 5, (u, v) => { const y = v * (H * 0.62), t = Math.max(0, (y - hw) / (H - hw)), a = s * (op(t) + u * 0.42 * (1 - v)), r = rad(t) * (1.02 + (0.05 + 0.08 * Math.sin(u * 3.1)) * (1 - v)); return [Math.cos(a) * r, y, Math.sin(a) * r]; }, (u, v, i) => CANVAS[(i + 1) % 4]));
    out.push(mv(disc(1.6, 0.02, '#8a7544', 14), 0, 0, 0), mv(truss(0.9, 0.2, 0.6, 71), -0.75, 0.02, 0.5, 0.5), mv(bx(0.42, 0.3, 0.26, '#6e5a3c'), -0.5, 0.17, -0.55, 0.4));
    out.push(rod([0, 0, 0], [0, H + 0.32, 0], 0.035, DARK[1], 6), mv(L.paint(L.scale(L.icosphere(0), 0.07), '#c9a24a'), 0, H + 0.36, 0), L.tube([[0, H - 0.22, 0], [0, H + 0.05, 0]], [0.19, 0.06], 8, { col: '#8c6a3e' }));
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; guy(out, [Math.cos(a) * r0 * 1.02, hw + 0.02, Math.sin(a) * r0 * 1.02], [Math.cos(a) * 2.45, 0, Math.sin(a) * 2.45], R); }
    return out;
  }

  // ---------- staves, boards and straw ----------
  // a cask of oak staves, swollen in the middle, with four hoops, its head sunk and its bung
  function cask(x = 0, z = 0, y = 0, o = {}) {
    const out = [], R = L.rng(L.hashSeed(o.seed || 5, Math.round(x * 97 + z * 31 + y * 7) + 9)), H = o.h || 0.86, r = o.r || 0.29, N = 12, P = L.part(), ro = t => r * (1 + 0.17 * Math.sin(Math.PI * t)), ph = R.range(0, 6);
    for (let i = 0; i < N; i++) { const c = L.C(WOOD[R.int(0, 3)]).clone().multiplyScalar(R.range(0.86, 1.08)); const a = ph + i / N * TAU, b = ph + (i + 1) / N * TAU, v = [0, 0.25, 0.5, 0.75, 1].map(t => [L.vert(P, Math.cos(a) * ro(t), t * H, Math.sin(a) * ro(t), c), L.vert(P, Math.cos(b) * ro(t), t * H, Math.sin(b) * ro(t), c)]);
      for (let k = 0; k < 4; k++) P.t.push(v[k][0], v[k + 1][1], v[k][1], v[k][0], v[k + 1][0], v[k + 1][1]); }
    out.push(P, disc(r * 0.97, H - 0.045, o.top || '#a07c50', N), L.rotateAxis(disc(r * 0.97, 0, o.top || '#97744a', N), [1, 0, 0], Math.PI)); L.translate(out[2], [0, 0.03, 0]); out.push(L.rotateAxis(L.tube([[0, -0.045, 0], [0, 0, 0]], [r * 0.93, r * 0.995], N, { col: '#6e5237' }), [1, 0, 0], Math.PI));
    out.push(L.tube([[0, H - 0.045, 0], [0, H, 0]], [r * 0.93, r * 1.0], N, { col: '#6e5237' }));
    for (const t of [0.07, 0.3, 0.7, 0.93]) out.push(L.tube([[0, t * H - 0.022, 0], [0, t * H + 0.022, 0]], [ro(t) * 1.025, ro(t) * 1.025], N, { col: IRON }));
    for (const s of [-1, 1]) out.push(mv(box(r * 1.7, 0.012, 0.035, '#7d5d3b', 0.004), 0, H - 0.036, s * r * 0.33));
    const B = L.combine(out); if (o.lie) { L.rotateAxis(B, [0, 0, 1], Math.PI / 2); L.translate(B, [H / 2, ro(0.5), 0]); } if (o.ry) L.rotateY(B, o.ry); L.translate(B, [x, y, z]); return y < 0.05 ? ground(B) : B;
  }
  // a case of boards on battens, its lid a little askew
  function crate(w, h, d, seed, lid = true) {
    const out = [], R = L.rng(seed), n = Math.max(2, Math.round(h / 0.17)), c = () => WOOD[R.int(0, 3)], inn = bx(w - 0.05, h - 0.02, d - 0.05, '#5a4430'); out.push(mv(inn, 0, h / 2, 0));
    for (let i = 0; i < n; i++) { const hh = h / n - 0.012, y = (i + 0.5) * h / n; for (const s of [-1, 1]) out.push(mv(bx(w, hh, 0.03, c()), 0, y, s * d / 2), mv(bx(0.03, hh, d, c()), s * w / 2, y, 0)); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { out.push(mv(bx(0.075, h, 0.02, '#7a5a3a'), sx * (w / 2 - 0.045), h / 2, sz * (d / 2 + 0.022)), mv(bx(0.02, h, 0.075, '#7a5a3a'), sx * (w / 2 + 0.022), h / 2, sz * (d / 2 - 0.045))); }
    if (lid) { const m = Math.max(3, Math.round(d / 0.19)); for (let i = 0; i < m; i++) out.push(mv(bx(w + 0.06, 0.03, d / m - 0.012, c()), R.range(-0.012, 0.012), h + 0.015, (i + 0.5) * d / m - d / 2)); for (const s of [-1, 1]) out.push(mv(bx(0.07, 0.025, d, '#7a5a3a'), s * w * 0.32, h + 0.04, 0)); }
    return L.combine(out);
  }
  function sackOf(seed, h = 0.78, c = '#c9b68c') {                               // a full sack: slumped, tied at the neck with ears
    const R = L.rng(seed), P = L.icosphere(2), n = L.noise3(seed);
    L.deform(P, v => { const y = v[1], sq = 1 + 0.16 * (1 - Math.abs(y)); return [v[0] * 0.235 * sq * (y > 0.55 ? 1 - (y - 0.55) * 1.3 : 1), Math.max(-0.93, y) * h * 0.46 + h * 0.43, v[2] * 0.2 * sq * (y > 0.55 ? 1 - (y - 0.55) * 1.3 : 1)]; }); L.jitter(P, 0.05, seed, 3.6);
    L.paint(P, c); L.shade(P, v => 0.86 + 0.16 * v[1] / h + 0.1 * n(v[0] * 9, v[1] * 9, v[2] * 9)); void R;
    const top = h * 0.86, N = L.tube([[0, top - 0.03, 0], [0, top + 0.03, 0], [0.02, top + 0.13, 0.01]], [0.075, 0.045, 0.1], 7, { col: c, capEnd: true }); return ground(L.combine([P, N, L.tube([[0, top + 0.01, 0], [0, top + 0.045, 0]], [0.055, 0.055], 6, { col: '#7c6a45' })]), 0.25);
  }
  function straws(P, R, n, f, l = 0.22, cols = ['#dcc478', '#c9ad5c', '#e6d391']) {   // loose stalks lying out of a bale or a stack
    for (let i = 0; i < n; i++) { const { p, d } = f(i), c = L.C(cols[i % 3]), q = V.add(p, V.mul(d, l * R.range(0.5, 1.1))), s = V.mul(V.norm(V.cross(d, [0.3, 1, 0.2])), 0.012), a = L.vert(P, p[0] - s[0], p[1] - s[1], p[2] - s[2], c), b = L.vert(P, p[0] + s[0], p[1] + s[1], p[2] + s[2], c), e = L.vert(P, q[0], q[1] - 0.03, q[2], c); P.t.push(a, b, e, a, e, b); } return P; }
  function truss(l, h, w, seed) {                                                // a truss of hay: uneven, tied by two cords
    const R = L.rng(seed), P = L.part(), N = 5, S = 10, c = ['#cdb263', '#d8c077', '#c2a555'], rings = [];
    for (let i = 0; i <= N; i++) { const x = (i / N - 0.5) * l, e = i === 0 || i === N ? 0.86 : i === 1 || i === N - 1 ? 0.95 : 1.02, v = []; for (let k = 0; k < S; k++) { const a = k / S * TAU + 0.31, q = Math.pow(Math.abs(Math.cos(a)), 0.45) * Math.sign(Math.cos(a)), z = Math.pow(Math.abs(Math.sin(a)), 0.45) * Math.sign(Math.sin(a)); v.push(L.vert(P, x + R.range(-0.02, 0.02), h / 2 + z * h / 2 * e * R.range(0.95, 1.03), q * w / 2 * e * R.range(0.95, 1.03), L.C(c[R.int(0, 2)]))); } rings.push(v); }
    for (let i = 0; i < N; i++) for (let k = 0; k < S; k++) { const a = rings[i][k], b = rings[i][(k + 1) % S], d = rings[i + 1][k], e = rings[i + 1][(k + 1) % S]; P.t.push(a, e, b, a, d, e); }
    for (const [i, s] of [[0, -1], [N, 1]]) { const o = L.vert(P, s * l * 0.51, h / 2, 0, L.C('#b89a4e')); for (let k = 0; k < S; k++) s > 0 ? P.t.push(o, rings[i][(k + 1) % S], rings[i][k]) : P.t.push(o, rings[i][k], rings[i][(k + 1) % S]); }
    const out = [L.orientConvex(P, [0, h / 2, 0])]; for (const x of [-0.24, 0.24]) out.push(L.tube([[x * l - 0.012, h / 2, 0], [x * l + 0.012, h / 2, 0]], [[w * 0.53, h * 0.53], [w * 0.53, h * 0.53]], [[1, 0.55], [0.55, 1], [-0.55, 1], [-1, 0.55], [-1, -0.55], [-0.55, -1], [0.55, -1], [1, -0.55]], { col: '#8a7440', up: [0, 1, 0] }));
    out.push(straws(L.part(), R, 26, () => { const e = R.sign(), a = R.range(0, TAU); return R() < 0.5 ? { p: [e * l * 0.49, h / 2 + Math.sin(a) * h * 0.4, Math.cos(a) * w * 0.4], d: V.norm([e, R.range(-0.5, 0.3), R.range(-0.5, 0.5)]) } : { p: [R.range(-0.45, 0.45) * l, h * 0.97, R.range(-0.4, 0.4) * w], d: V.norm([R.range(-1, 1), 0.35, R.range(-1, 1)]) }; }, 0.16));
    return L.combine(out);
  }
  const log = (a, b, r, seed, c) => { const R = L.rng(seed), P = L.tube([a, V.lerp(a, b, 0.5), b], [r * R.range(0.92, 1.06), r, r * R.range(0.86, 1.02)], L.ngon(7, 1, seed), { capStart: true, capEnd: true, col: c || ['#6f5440', '#7d6048', '#65503e'][R.int(0, 2)], capCol: ['#c9a676', '#bb9563', '#d3b385'][R.int(0, 2)] }); return P; };

  // a spoked wheel standing in the x-y plane: rim in felloes, tyre, ten spokes, turned nave
  function wheel(r, n = 10, c = '#6b4d33') {
    const out = [], N = 20, ring = (r0, r1, w, col) => { const P = L.part(), k = L.C(col), v = []; for (let i = 0; i < N; i++) { const a = i / N * TAU, x = Math.cos(a), y = Math.sin(a), q = k.clone().multiplyScalar(i % 4 ? 1 : 0.84); v.push([L.vert(P, x * r1, y * r1, -w, q), L.vert(P, x * r1, y * r1, w, q), L.vert(P, x * r0, y * r0, w, q), L.vert(P, x * r0, y * r0, -w, q)]); } for (let i = 0; i < N; i++) { const a = v[i], b = v[(i + 1) % N]; for (let j = 0; j < 4; j++) { const j2 = (j + 1) % 4; P.t.push(a[j], b[j], b[j2], a[j], b[j2], a[j2]); } } return P; };
    out.push(ring(r * 0.86, r * 0.975, 0.034, c), ring(r * 0.97, r, 0.038, '#4a4a4d'));
    for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU; out.push(rod([Math.cos(a) * r * 0.14, Math.sin(a) * r * 0.14, 0], [Math.cos(a) * r * 0.88, Math.sin(a) * r * 0.88, 0], 0.026, i % 2 ? c : '#765639', 4, 0.021)); }
    out.push(L.tube([[0, 0, -0.13], [0, 0, -0.06], [0, 0, 0.06], [0, 0, 0.13]], [0.06, 0.1, 0.1, 0.06], 8, { capStart: true, capEnd: true, col: '#5c412b' }), L.tube([[0, 0, 0.1], [0, 0, 0.15]], 0.05, 6, { capEnd: true, col: IRON }), L.tube([[0, 0, -0.15], [0, 0, -0.1]], 0.05, 6, { capStart: true, col: IRON }));
    return L.combine(out);
  }
  function cart(R) {                                                             // a two-wheeled tumbril of the farms: raved sides, floor boards, shafts forward (+x), propped on its leg
    const out = [], Y = 0.86, w = () => WOOD[R.int(0, 3)];
    for (const s of [-1, 1]) out.push(L.tube([[-1.35, Y - 0.06, s * 0.52], [1.2, Y - 0.06, s * 0.5], [2.1, Y - 0.14, s * 0.46], [3.0, Y - 0.36, s * 0.42]], [0.055, 0.055, 0.045, 0.03], 6, { capStart: true, capEnd: true, col: '#6e5036' }));
    for (const x of [-1.15, -0.2, 0.95]) out.push(mv(box(0.09, 0.09, 1.36, '#694c33'), x, Y, 0));
    for (let i = 0; i < 7; i++) out.push(mv(board(2.5, 0.185, 0.03, { seed: 60 + i, col: w(), bend: 0.004, sag: 0.004, twist: 0.01 }), 0, Y + 0.065, -0.57 + i * 0.19));
    for (const s of [-1, 1]) { for (let k = 0; k < 6; k++) { const x = -1.18 + k * 0.47; out.push(rod([x, Y + 0.02, s * 0.67], [x * 1.02, Y + 0.56, s * 0.8], 0.024, '#694c33', 4)); }
      for (let k = 0; k < 2; k++) out.push(mv(L.plank(2.5, 0.16, 0.03, { segs: 2, chamfer: 0, seed: 80 + k + s, col: w(), bend: 0.006 }), 0, Y + 0.2 + k * 0.19, s * (0.695 + k * 0.045)));
      out.push(L.tube([[-1.28, Y + 0.55, s * 0.8], [1.28, Y + 0.57, s * 0.8]], 0.034, 5, { capStart: true, capEnd: true, col: '#7a5a3c' }));
      out.push(mv(wheel(0.62), -0.12, 0.62, s * 0.88)); }
    for (let k = 0; k < 3; k++) out.push(mv(box(0.03, 0.16, 1.4, w(), 0.006), -1.27, Y + 0.17 + k * 0.17, 0));
    out.push(rod([-0.12, 0.62, -0.95], [-0.12, 0.62, 0.95], 0.045, IRON, 6), rod([1.35, Y - 0.1, 0], [1.42, 0.0, 0.02], 0.035, DARK[0], 5), mv(box(0.06, 0.06, 1.0, '#694c33'), 1.35, Y - 0.05, 0));
    out.push(cask(-0.75, 0.25, Y + 0.08, { seed: 3 }), mv(crate(0.62, 0.44, 0.56, 12), -0.7, Y + 0.08, -0.36), mv(sackOf(33), 0.1, Y + 0.08, 0.3), mv(sackOf(34, 0.72, '#bfa97c'), 0.12, Y + 0.08, -0.24, 0.7), mv(L.rotateAxis(sackOf(35, 0.74), [0, 0, 1], 1.35), 1.0, Y + 0.26, 0.02));
    return out;
  }
  function table(w, d) {
    const out = [], R = L.rng(17), n = 4; for (let i = 0; i < n; i++) out.push(mv(board(w, d / n - 0.012, 0.045, { seed: 20 + i, col: WOOD[i % 4], bend: 0.004, sag: 0.006 }), 0, 0.755, (i + 0.5) * d / n - d / 2));
    for (const sx of [-1, 1]) { const x = sx * (w / 2 - 0.22); out.push(mv(box(0.08, 0.06, d * 0.86, DARK[0]), x, 0.71, 0)); for (const s of [-1, 1]) out.push(L.tube([[x, 0.7, s * d * 0.32], [x, -0.03, -s * d * 0.36]], 0.032, 5, { col: DARK[1], capEnd: true })); }
    out.push(mv(box(w - 0.4, 0.05, 0.06, DARK[2]), 0, 0.36, 0));
    // on it: a loaf, a jug, bowls, a candle in its bottle
    const loaf = L.scale(L.icosphere(1), [0.15, 0.075, 0.1]); L.paint(loaf, '#b98548'); L.shade(loaf, v => 0.85 + 2.2 * v[1]); out.push(mv(loaf, -w * 0.2, 0.83, 0.08, 0.5));
    out.push(L.tube([[w * 0.16, 0.78, -0.1], [w * 0.16, 0.86, -0.1], [w * 0.16, 0.95, -0.1], [w * 0.16, 1.0, -0.1]], [0.06, 0.085, 0.045, 0.055], 8, { col: '#9b6a45', capStart: true }));
    for (const [x, z] of [[-0.05, -0.2], [0.42, 0.16], [-0.55, -0.12]]) out.push(L.tube([[x, 0.78, z], [x, 0.83, z]], [0.045, 0.09], 8, { col: '#cfc3a8' }), mv(disc(0.082, 0.822, '#8d6a43', 8), x, 0, z));
    out.push(L.tube([[0.12, 0.78, 0.2], [0.12, 0.9, 0.2], [0.12, 0.96, 0.2]], [0.04, 0.04, 0.015], 6, { col: '#3f5a43' }), rod([0.12, 0.95, 0.2], [0.12, 1.08, 0.2], 0.012, '#efe6cc', 5)); void R;
    return out;
  }
  function benches(w) { const out = []; for (const sz of [-0.78, 0.78]) { out.push(mv(board(w, 0.27, 0.05, { seed: 71 + sz, col: WOOD[1], bend: 0.006 }), 0, 0.45, sz)); for (const sx of [-1, 1]) for (const s of [-1, 1]) out.push(rod([sx * (w / 2 - 0.2), 0.44, sz + s * 0.05], [sx * (w / 2 - 0.1), -0.03, sz + s * 0.13], 0.025, DARK[1], 5)); } return out; }
  function hay() {
    const out = [mv(truss(1.12, 0.46, 0.56, 1), 0, 0, 0), mv(truss(1.08, 0.45, 0.55, 2), 0.02, 0, 0.6, 0.04), mv(truss(1.1, 0.45, 0.55, 3), -0.02, 0.45, 0.3, -0.07), mv(truss(1.1, 0.46, 0.56, 4), 1.17, 0, 0.32, 0.22)], R = L.rng(9);
    out.push(mv(L.part(), 0, 0, 0)); const P = L.part(); straws(P, R, 60, () => { const a = R.range(0, TAU), r = R.range(0.5, 1.3); return { p: [0.4 + Math.cos(a) * r, 0.05, 0.3 + Math.sin(a) * r * 0.8], d: V.norm([R.range(-1, 1), 0.02, R.range(-1, 1)]) }; }, 0.3); out.push(P); return out.map(p => ground(p, 0.25, 0.4));
  }
  function woodpile(R) {                                                         // split logs stacked between two stakes, bark and pale cut ends
    const out = [], c = 5; for (let r = 0; r < c; r++) for (let k = 0; k < 6 - (r % 2); k++) { const z = -0.56 + k * 0.225 + (r % 2) * 0.11, y = 0.1 + r * 0.185, j = R.range(-0.06, 0.06); out.push(log([-0.62 + j, y + R.range(-0.01, 0.01), z], [0.62 + j, y + R.range(-0.01, 0.01), z], R.range(0.09, 0.115), 200 + r * 9 + k)); }
    for (const s of [-1, 1]) for (const x of [-0.4, 0.4]) out.push(L.post(1.2, 0.035, { seed: 50 + s + x * 5, col: DARK[1] }).p.length ? mv(L.post(1.18, 0.035, { seed: 50 + s + Math.round(x * 5), col: DARK[1], lean: 0.03 }), x, 0, s * 0.72) : L.part());
    out.push(log([0.95, 0.09, -0.3], [1.2, 0.1, 0.35], 0.085, 301)); const P = L.part(); straws(P, R, 22, () => ({ p: [R.range(-0.9, 1.3), 0.03, R.sign() * R.range(0.7, 1.0)], d: V.norm([R.range(-1, 1), 0, R.range(-1, 1)]) }), 0.1, ['#c9a676', '#a8855a', '#d9bd90']); out.push(P);
    return out.map(p => ground(p, 0.3, 0.45));
  }
  function block(R) {                                                           // the chopping block, the axe in it, split billets round it
    const B = L.tube([[0, -0.03, 0], [0, 0.08, 0], [0.01, 0.46, 0]], [0.35, 0.29, 0.27], L.ngon(10, 1, 7), { col: '#6a5140', capEnd: true, capCol: '#c2a070' }), out = [ground(B, 0.2)];
    out.push(L.tube([[-0.05, 0.47, 0], [0.18, 0.66, 0.06], [0.44, 0.93, 0.12]], [0.02, 0.018, 0.022], 5, { col: '#a88254', capEnd: true })); const H = box(0.2, 0.11, 0.045, '#6f757c', 0.01); L.deform(H, v => [v[0], v[1] * (v[0] < 0 ? 1.35 : 0.8), v[2] * (v[0] < 0 ? 0.25 : 1)]); out.push(mv(H, -0.08, 0.48, 0, -0.25, 0.85));
    for (const [x, z, a] of [[0.55, 0.25, 0.4], [0.5, -0.32, 2.1], [-0.45, 0.42, 1.2], [-0.55, -0.15, 2.7]]) { const P = L.tube([[-0.2, 0.07, 0], [0.2, 0.07, 0]], 0.09, [[1, -0.6], [0, 0.9], [-1, -0.6]], { capStart: true, capEnd: true, col: '#8b6a4a', capCol: '#cfae7d', up: [0, 1, 0] }); out.push(mv(P, x, 0, z, a)); }
    const P = L.part(); straws(P, R, 26, () => ({ p: [R.range(-0.7, 0.7), 0.025, R.range(-0.7, 0.7)], d: V.norm([R.range(-1, 1), 0, R.range(-1, 1)]) }), 0.09, ['#d4b484', '#b99566', '#e3cba0']); out.push(P); return out;
  }
  function campfire(R) {
    const out = [], n = 11; for (let i = 0; i < n; i++) { const a = i / n * TAU + R.range(-0.1, 0.1), r = R.range(0.11, 0.17), S = L.scale(L.icosphere(1), [r * 1.15, r * 0.85, r]); L.jitter(S, 0.03, 40 + i, 5); L.paint(S, ['#8b867c', '#777168', '#9a9488'][i % 3]); L.shade(S, v => v[1] < 0 ? 0.6 : 0.95 + v[1]); out.push(mv(S, Math.cos(a) * 0.56, 0.06, Math.sin(a) * 0.56, a)); }
    out.push(mv(L.jitter(disc(0.5, 0.03, '#3a332d', 12), 0.03, 3), 0, 0, 0), mv(disc(0.27, 0.04, '#8d857a', 9), 0.03, 0, 0.02));
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; out.push(L.tube([[Math.cos(a) * 0.46, 0.05, Math.sin(a) * 0.46], [Math.cos(a + 0.2) * 0.07, 0.3 + 0.03 * i, Math.sin(a + 0.2) * 0.07]], [0.06, 0.045], 6, { col: '#5a4332', colEnd: '#241d18', capStart: true, capEnd: true, capCol: '#b18d5f' })); }
    for (let i = 0; i < 7; i++) { const a = i * 2.4, S = L.paint(L.scale(L.icosphere(0), 0.045), i % 2 ? '#e2662a' : '#f0a03c'); out.push(mv(S, Math.cos(a) * 0.17, 0.07, Math.sin(a) * 0.17)); }
    out.push(log([0.85, 0.12, -0.55], [0.95, 0.12, 0.6], 0.13, 77)); return out;
  }
  function cauldron() {                                                          // two forked stakes, a cross bar, the pot on its chain and hook, the ladle
    const out = []; for (const s of [-1, 1]) out.push(L.tube([[0.03 * s, -0.05, s * 0.8], [0, 0.6, s * 0.77], [0, 1.2, s * 0.75]], [0.04, 0.035, 0.032], 6, { col: DARK[0] }), rod([0, 1.18, s * 0.75], [0.09, 1.38, s * 0.76], 0.022, DARK[1], 5), rod([0, 1.18, s * 0.75], [-0.09, 1.37, s * 0.75], 0.022, DARK[1], 5));
    out.push(L.rail([0.0, 1.27, -0.95], [0.0, 1.27, 0.95], 0.028, { seed: 4, col: DARK[2], sag: 0.05 }));
    for (let i = 0; i < 5; i++) out.push(mv(L.tube([[0, -0.045, 0], [0, 0.045, 0]], [[0.022, 0.012], [0.022, 0.012]], 4, { col: IRON }), 0, 1.18 - i * 0.075, 0, i % 2 ? 1.57 : 0));
    const pot = L.tube([[0, 0.33, 0], [0, 0.36, 0], [0, 0.45, 0], [0, 0.6, 0], [0, 0.7, 0], [0, 0.74, 0]], [0.1, 0.2, 0.28, 0.29, 0.24, 0.27], 12, { capStart: true, col: '#2c2c2f', colEnd: '#434348' }); out.push(pot, mv(disc(0.235, 0.69, '#8c6a3f', 12), 0, 0, 0)); for (const [x, z] of [[0.08, 0.05], [-0.1, 0.02], [0.0, -0.12]]) out.push(mv(L.paint(L.scale(L.icosphere(0), [0.045, 0.025, 0.04]), '#c98a3a'), x, 0.695, z));
    const h = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI; h.push([0, 0.7 + Math.sin(a) * 0.17, Math.cos(a) * 0.27]); } out.push(L.tube(h, 0.011, 4, { col: IRON })); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; out.push(rod([Math.cos(a) * 0.18, 0.36, Math.sin(a) * 0.18], [Math.cos(a) * 0.23, 0.25, Math.sin(a) * 0.23], 0.02, '#2c2c2f', 4)); }
    out.push(rod([0.1, 0.66, 0.1], [0.27, 1.0, 0.2], 0.012, '#a88254', 5)); return out;
  }
  function stall() {                                                             // the sutler's stall: a counter of boards with a cloth, a striped awning that sags, wares, casks
    const out = [], R = L.rng(61); for (let i = 0; i < 9; i++) out.push(mv(L.plank(0.92, 0.25, 0.03, { segs: 1, chamfer: 0, seed: 90 + i, col: WOOD[i % 4], bend: 0.004, sag: 0 }), -1.08 + i * 0.27, 0.47, 0.35, 0, Math.PI / 2, 0)); // the front boards, upright
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) out.push(mv(box(0.03, 0.9, 0.22, WOOD[(i + 1) % 4], 0.006), s * 1.2, 0.46, -0.24 + i * 0.235));
    for (let i = 0; i < 4; i++) out.push(mv(board(2.6, 0.19, 0.045, { seed: 100 + i, col: WOOD[(i + 2) % 4], bend: 0.004, sag: 0.004 }), 0, 0.97, -0.28 + i * 0.2));
    for (const sx of [-1.2, 1.2]) for (const [z, h] of [[-0.35, 2.4], [0.95, 2.02]]) out.push(L.tube([[sx, -0.05, z], [sx * 1.005, h, z]], [0.042, 0.034], 6, { col: DARK[1], capEnd: true }));
    out.push(L.rail([-1.35, 2.4, -0.35], [1.35, 2.4, -0.35], 0.03, { seed: 6, col: DARK[0], sag: 0.02 }), L.rail([-1.35, 2.02, 0.95], [1.35, 2.02, 0.95], 0.03, { seed: 7, col: DARK[0], sag: 0.02 }));
    const N = 12; out.push(cloth(N, 5, (u, v) => { const s = Math.sin(Math.PI * v), z = lerp(-0.42, 1.05, v), e = 0.035 * Math.sin(u * 7); return [lerp(-1.36, 1.36, u), lerp(2.45, 2.06, v) - 0.13 * s * (0.6 + 0.4 * Math.sin(Math.PI * u)) + e * s, z]; }, (u, v, i) => i % 2 ? '#ece3cc' : '#a63a2d', 0.6));
    out.push(cloth(24, 1, (u, v) => [lerp(-1.36, 1.36, u), 2.07 - v * (Math.round(u * 24) % 2 ? 0.13 : 0.24), 1.06 + v * 0.02], (u, v, i) => Math.floor(i / 2) % 2 ? '#ece3cc' : '#a63a2d'));
    // the wares: loaves, a cheese, bottles, apples in a basket, sausages hung from the bar, a pewter measure
    for (let i = 0; i < 4; i++) { const b = L.scale(L.icosphere(1), [0.13, 0.07, 0.09]); L.paint(b, i % 2 ? '#b98548' : '#a87339'); out.push(mv(b, -0.95 + (i % 2) * 0.24 + i * 0.02, 1.05 + (i > 1 ? 0.09 : 0), -0.1 + (i % 2) * 0.12, i)); }
    out.push(L.tube([[-0.35, 0.99, 0.05], [-0.35, 1.1, 0.05]], 0.15, 10, { col: '#d9b75c', capEnd: true })); for (let i = 0; i < 5; i++) { const x = -0.02 + i * 0.1, z = -0.2 + (i % 2) * 0.1; out.push(L.tube([[x, 0.99, z], [x, 1.14, z], [x, 1.19, z], [x, 1.27, z]], [0.036, 0.036, 0.014, 0.016], 6, { col: i % 2 ? '#3d5a41' : '#5a4327', capEnd: true })); }
    out.push(L.tube([[0.75, 0.99, 0.05], [0.75, 1.13, 0.05]], [0.15, 0.2], 10, { col: '#a8854f' })); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.055 * Math.sqrt(i); out.push(mv(L.paint(L.scale(L.icosphere(0), 0.05), i % 3 ? '#b8402e' : '#c9a23a'), 0.75 + Math.cos(a) * r, 1.14, 0.05 + Math.sin(a) * r)); }
    for (let i = 0; i < 5; i++) out.push(L.tube([[-0.8 + i * 0.13, 2.36, -0.33], [-0.8 + i * 0.13, 2.2, -0.3], [-0.77 + i * 0.13, 2.02 - 0.03 * (i % 2), -0.32]], [0.018, 0.03, 0.02], 5, { col: '#8c4632', capEnd: true }));
    out.push(cask(-0.62, -0.78, 0, { seed: 8 }), cask(0.1, -0.85, 0, { seed: 11, h: 0.62, r: 0.22 }), mv(crate(0.6, 0.36, 0.42, 15, false), 0.9, 0, -0.75)); void R; return out;
  }
  function laundry() {                                                           // the washing: shirts, breeches, sheets and stockings that hang and blow from the rope
    const out = [], ry = x => 1.9 - 0.13 * Math.cos(x / 2.05 * Math.PI / 2); for (const s of [-1, 1]) { out.push(L.tube([[s * 2.05, -0.06, 0], [s * 2.03, 1.96, 0]], [0.045, 0.036], 6, { col: DARK[1], capEnd: true })); out.push(slack([s * 2.03, 1.9, 0], [s * 2.6, 0.03, 0.05], 0.009, ROPE, 0.02, 2)); }
    { const p = []; for (let i = 0; i <= 10; i++) { const x = lerp(-2.03, 2.03, i / 10); p.push([x, ry(x), 0]); } out.push(L.tube(p, 0.011, 3, { col: ROPE })); }
    const hang = (x, w, h, col, shape = () => 1, wave = 0.07, nv = 5) => out.push(cloth(5, nv, (u, v) => { const xx = x + (u - 0.5) * w * shape(v); return [xx, ry(x + (u - 0.5) * w) - v * h - 0.012 * Math.sin(u * Math.PI * 2), wave * v * Math.sin(u * 5 + x * 3) + 0.12 * v * v]; }, (u, v, i) => mixc(col, '#ffffff', 0.12 * ((i % 2) - v * 0.8))));
    hang(-1.5, 0.75, 0.95, '#e9e2d0'); hang(1.35, 0.8, 0.88, '#e4dcc6');
    // two shirts by the hem, sleeves hanging; breeches; a blue waistcoat; stockings
    for (const [x, c] of [[-0.72, '#efeadd'], [0.62, '#e7dfca']]) { hang(x, 0.46, 0.62, c, v => 1 - 0.12 * v); for (const s of [-1, 1]) out.push(cloth(2, 4, (u, v) => [x + s * (0.2 + 0.03 * v + (u - 0.5) * 0.11), ry(x) - 0.5 - v * 0.42, 0.06 + 0.1 * v + 0.03 * Math.sin(v * 5 + s)], () => c)); }
    for (const s of [-1, 1]) out.push(cloth(2, 5, (u, v) => [-0.08 + s * 0.09 + (u - 0.5) * 0.17, ry(0) - v * 0.72, 0.05 * v * Math.sin(v * 4 + s) + 0.07 * v], () => '#c3ab82'));
    hang(0.2, 0.3, 0.42, '#4d6a93', v => 1 - 0.1 * Math.sin(v * 3)); for (let i = 0; i < 3; i++) hang(-0.36 + i * 0.075, 0.055, 0.42, i % 2 ? '#d6cdb8' : '#b9b0a0', () => 1, 0.02, 3);
    const PG = [-1.86, -1.14, -0.9, -0.54, -0.2, 0.04, 0.34, 0.45, 0.8, 0.98, 1.72]; for (const x of PG) out.push(mv(box(0.018, 0.075, 0.03, '#a8845a', 0.004), x, ry(x) + 0.012, 0)); return out;
  }
  function tub() { const out = [], N = 14, c = (r, h, y, k) => { const P = L.part(); for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU, q = L.C(WOOD[(i * 3 + k) % 4]), v = [[a, r * 0.88, y], [b, r * 0.88, y], [b, r, y + h], [a, r, y + h], [b, r * 0.9, y + h], [a, r * 0.9, y + h], [b, r * 0.8, y + 0.05], [a, r * 0.8, y + 0.05]].map(([t, rr, yy]) => L.vert(P, Math.cos(t) * rr, yy, Math.sin(t) * rr, q)); P.t.push(v[0], v[2], v[1], v[0], v[3], v[2], v[3], v[4], v[2], v[3], v[5], v[4], v[5], v[6], v[4], v[5], v[7], v[6]); } return P; };
    out.push(c(0.52, 0.4, 0, 0), mv(disc(0.455, 0.31, '#8fb0b4', N), 0, 0, 0)); for (const t of [0.08, 0.3]) out.push(L.tube([[0, t - 0.018, 0], [0, t + 0.018, 0]], [0.47 + t * 0.13, 0.47 + t * 0.13], N, { col: IRON })); for (let i = 0; i < 7; i++) { const a = i * 2.4; out.push(mv(L.paint(L.scale(L.icosphere(0), [0.07, 0.035, 0.06]), '#eef1ee'), Math.cos(a) * 0.26, 0.32, Math.sin(a) * 0.26)); }
    out.push(mv(L.plank(0.62, 0.26, 0.03, { seed: 5, col: WOOD[2] }), 0.28, 0.42, 0, 0, 1.0), c(0.2, 0.26, 0, 1).p.length ? mv(c(0.2, 0.26, 0, 1), 0.75, 0, 0.45) : L.part()); return out; }
  function calvary() {                                                           // a wayside cross on three worn steps, a small roof over the figure
    const out = [], S = (w, h, y, s) => { const B = L.jitter(box(w, h, w, '#a9a294', 0.05), 0.02, s, 2); L.shade(B, v => 0.9 + 0.2 * v[1]); return mv(B, 0, y, 0); }; out.push(S(1.5, 0.24, 0.1, 1), S(1.12, 0.22, 0.32, 2), S(0.76, 0.24, 0.54, 3));
    out.push(L.tube([[0, 0.6, 0], [0, 3.35, 0]], [0.095, 0.08], L.rectProfile(2, 2, 0.4), { col: '#5d4532', capEnd: true }), L.tube([[0, 2.75, -0.72], [0, 2.75, 0.72]], 0.075, L.rectProfile(2, 2, 0.4), { col: '#654b36', capStart: true, capEnd: true }));
    for (const s of [-1, 1]) out.push(mv(box(0.42, 0.03, 0.62, '#59636a'), 0.02, 3.42, s * 0.24, 0, 0, s * 0.72)); const F = '#d8cdb6'; out.push(L.tube([[0.12, 1.85, 0], [0.13, 2.2, 0.02], [0.13, 2.6, 0]], [0.04, 0.075, 0.08], 6, { col: F, capStart: true, capEnd: true }), mv(L.paint(L.scale(L.icosphere(1), [0.065, 0.08, 0.065]), F), 0.15, 2.74, 0.03)); for (const s of [-1, 1]) out.push(rod([0.13, 2.58, s * 0.05], [0.1, 2.76, s * 0.5], 0.027, F, 5));
    for (let i = 0; i < 9; i++) { const a = i * 2.4; out.push(mv(L.paint(L.scale(L.icosphere(0), 0.05), ['#c94f4a', '#e7d9a4', '#7f9a52'][i % 3]), 0.44 + Math.cos(a) * 0.08, 0.48 + 0.02 * (i % 3), Math.sin(a) * 0.2)); } return out.map((p, i) => i < 3 ? ground(p, 0.3, 0.4) : p);
  }
  function signpost() {                                                          // a fingerpost: two hewn arms with pointed ends and lines of lettering
    const out = [mv(L.post(2.45, 0.07, { seed: 8, col: '#6d5138', top: 'point', lean: 0.02 }), 0, 0, 0)], arm = (len, seed) => { const P = L.part(), c = L.C('#d9cba6'), h = 0.13, t = 0.025, q = [[0.05, -h], [len - 0.16, -h], [len, 0], [len - 0.16, h], [0.05, h]], f = q.map(p => L.vert(P, p[0], p[1], t, c)), b = q.map(p => L.vert(P, p[0], p[1], -t, c)); for (let i = 1; i < 4; i++) { P.t.push(f[0], f[i], f[i + 1], b[0], b[i + 1], b[i]); } for (let i = 0; i < 5; i++) { const j = (i + 1) % 5; P.t.push(f[i], b[i], b[j], f[i], b[j], f[j]); } const o = [L.jitter(P, 0.008, seed, 3)]; for (const s of [-1, 1]) for (let k = 0; k < 5; k++) o.push(mv(box(0.09, 0.09, 0.006, '#4a3a2a', 0.001), 0.2 + k * 0.13, 0, s * (t + 0.004))); for (const x of [0.02]) o.push(mv(box(0.05, 0.3, 0.07, IRON), x + 0.03, 0, 0)); return L.combine(o); };
    out.push(mv(arm(1.12, 2), 0.03, 2.08, 0), mv(arm(1.05, 3), 0, 1.76, -0.03, Math.PI / 2)); for (let i = 0; i < 5; i++) { const a = i * 1.3, S = L.paint(L.scale(L.icosphere(1), [0.12, 0.08, 0.1]), i % 2 ? '#8f897d' : '#9d978a'); L.jitter(S, 0.02, i + 3, 5); out.push(mv(S, Math.cos(a) * 0.17, 0.03, Math.sin(a) * 0.17)); } return out;
  }

  const NEW = { officerTent, bellTent, campfire, cauldron, hay, woodpile, block, stall, laundry, tub, cart, calvary, signpost,
    barrels: () => [cask(0, 0, 0, { seed: 1 }), cask(0.7, 0.1, 0, { seed: 2 }), cask(0.31, 0.68, 0, { seed: 4 }), cask(0.32, 0.27, 0.83, { seed: 6, lie: true, ry: -0.35 })],
    crates: () => [ground(crate(0.72, 0.58, 0.7, 21)), ground(mv(crate(0.68, 0.56, 0.68, 22), 0.82, 0, 0.05, 0.2)), mv(crate(0.6, 0.46, 0.56, 23), 0.35, 0.65, 0.05, 0.5), ground(mv(L.rotateAxis(crate(0.5, 0.4, 0.4, 24, false), [1, 0, 0], 0.0), 0.35, 0, 0.75, -0.3))],
    sack: () => [sackOf(51), mv(sackOf(52, 0.74, '#bda87c'), 0.52, 0, 0.18, 1), mv(L.rotateAxis(sackOf(53, 0.76, '#d1bf97'), [0, 0, 1], -1.38), -0.62, 0.24, 0.34, 0.6)] };
  // ---------- the roadside, the range and the depot's place ----------
  const ST = ['#b3aa98', '#a9a08e', '#bcb3a0', '#9f9786'], MOSS = '#7f8658';
  const ashlar = (w, h, d, seed, c) => { const R = L.rng(seed), P = L.bevelBox(w, h, d, Math.min(w, h, d) * 0.12, c || ST[R.int(0, 3)]); L.jitter(P, Math.min(w, h, d) * 0.05, seed, 2.4); return P; };   // a dressed stone, its edges worn
  Object.assign(NEW, {
    wayCross(R) {                                                              // three steps, a chamfered plinth with its tablet, an octagonal shaft, the cross with splayed ends
      const out = []; [[1.35, 0.16], [1.02, 0.16]].forEach(([w, h], i) => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) out.push(mv(ashlar(w / 2 - 0.01, h, w / 2 - 0.01, 31 + i * 4 + sx + 2 * sz), sx * w / 4, 0.08 + i * 0.16, sz * w / 4)); });
      out.push(mv(ashlar(0.66, 0.6, 0.66, 41, '#bdb5a3'), 0, 0.62, 0), mv(ashlar(0.78, 0.1, 0.78, 43), 0, 0.97, 0), mv(box(0.03, 0.3, 0.36, '#8e8776', 0.008), 0.335, 0.64, 0));
      for (let i = 0; i < 3; i++) out.push(mv(bx(0.01, 0.018, 0.24 - i * 0.05, '#6f695c'), 0.353, 0.72 - i * 0.07, 0));
      out.push(L.tube([[0, 1.0, 0], [0, 1.14, 0], [0, 1.2, 0], [0, 2.35, 0], [0, 2.42, 0]], [0.17, 0.15, 0.115, 0.095, 0.13], 8, { capEnd: true, col: '#b8af9d' }));
      const arm = (a) => { const P = L.tube([[0, 0.02, 0], [0, 0.27, 0], [0, 0.36, 0]], [0.075, 0.072, 0.12], 4, { capEnd: true, col: '#c0b7a4', up: [1, 0, 1] }); L.rotateAxis(P, [1, 0, 0], a); return L.translate(P, [0, 2.72, 0]); };
      out.push(arm(0), arm(Math.PI / 2), arm(-Math.PI / 2), arm(Math.PI), mv(L.paint(L.scale(L.icosphere(0), 0.1), '#a79e8c'), 0, 2.72, 0));
      for (let i = 0; i < 7; i++) { const a = R.range(0, TAU), g = L.scale(L.icosphere(0), [R.range(0.07, 0.15), 0.035, R.range(0.07, 0.15)]); out.push(mv(L.paint(g, MOSS), Math.cos(a) * 0.5, 0.33, Math.sin(a) * 0.5)); }
      return out;
    },
    trough() {                                                                 // a trough cut from one stone, hollow, its water, and the pump of oak with its iron handle
      const out = [], w = 0.78, l = 2.0, h = 0.56, t = 0.1; for (const s of [-1, 1]) out.push(mv(ashlar(t, h, l, 51 + s, '#a39b8b'), s * (w - t) / 2, h / 2, 0), mv(ashlar(w - 2 * t, h, t, 55 + s, '#a9a190'), 0, h / 2, s * (l - t) / 2));
      out.push(mv(bx(w - 0.2, 0.04, l - 0.2, '#4c6068'), 0, h - 0.12, 0), mv(bx(w - 0.24, 0.005, l * 0.35, '#7d949a'), 0, h - 0.095, 0.25));
      out.push(mv(L.tube([[0, 0, 0], [0, 1.45, 0]], [0.14, 0.115], 8, { capEnd: true, col: '#7a5a3b' }), -0.22, 0, -1.22), mv(L.tube([[0, 1.45, 0], [0, 1.62, 0]], [0.16, 0.02], 8, { col: '#5f4630' }), -0.22, 0, -1.22));
      for (const y of [0.35, 1.18]) out.push(mv(L.tube([[0, y - 0.03, 0], [0, y + 0.03, 0]], [0.145, 0.142], 8, { col: IRON }), -0.22, 0, -1.22));
      out.push(L.tube([[-0.16, 1.0, -1.16], [0.02, 1.0, -0.98], [0.05, 0.86, -0.93]], 0.032, 6, { capEnd: true, col: IRON }), L.tube([[-0.3, 1.36, -1.22], [-0.52, 1.42, -1.24], [-0.66, 1.1, -1.26], [-0.68, 0.72, -1.27]], 0.018, 5, { capEnd: true, capStart: true, col: IRON }), mv(ashlar(0.7, 0.08, 0.6, 58), -0.15, 0.03, -1.2));
      return out;
    },
    tollBar() {                                                                // two posts, the striped pole raised between them on its iron pin, its counterweight of stone
      const out = [], a = 1.25, c = Math.cos(a), s = Math.sin(a), at = t => [c * t, 1.25 + s * t, 0], N = 9, L0 = -0.85, L1 = 5.0;
      for (const z of [-1, 1]) out.push(mv(box(0.2, 1.5, 0.13, '#8d7050'), 0, 0.72, z * 0.17), mv(L.tube([[0, 1.47, 0], [0, 1.6, 0]], [0.15, 0.03], 4, { col: DARK[0], up: [1, 0, 1] }), 0, 0, z * 0.17), mv(ashlar(0.42, 0.22, 0.3, 61 + z), 0, 0.08, z * 0.22));
      for (let k = 0; k < N; k++) { const t0 = lerp(L0, L1, k / N), t1 = lerp(L0, L1, (k + 1) / N), r = t => lerp(0.085, 0.05, (t - L0) / (L1 - L0)); out.push(L.tube([at(t0), at(t1)], [r(t0), r(t1)], 7, { col: k % 2 ? '#ece5d4' : '#a93a2f', capStart: k === 0, capEnd: k === N - 1 })); }
      out.push(rod([0, 1.25, -0.27], [0, 1.25, 0.27], 0.03, IRON, 6)); const p = at(-0.72); out.push(mv(ashlar(0.3, 0.3, 0.26, 65), p[0], p[1] - 0.12, 0), L.tube([[p[0], p[1] - 0.29, 0], [p[0], p[1] + 0.08, 0]], [0.165, 0.165], 4, { col: IRON, up: [1, 0, 1] }));
      return out;
    },
    target(R) {                                                                // the range's target: boards on two posts and two braces, painted rings, shot holes
      const out = []; for (const z of [-0.52, 0.52]) out.push(mv(box(0.09, 2.2, 0.09, DARK[1]), -0.06, 1.08, z), rod([-0.7, 0, z], [-0.08, 1.5, z], 0.035, DARK[0], 5));
      const cols = ['#ece3cc', '#e4dabf', '#f0e8d4']; for (let i = 0; i < 6; i++) out.push(mv(bx(0.035, 0.285, 1.2 + R.range(-0.02, 0.03), cols[i % 3]), 0, 0.5 + i * 0.295, R.range(-0.01, 0.01)));
      const ring = (r, x, c) => { const P = L.part(), k = L.C(c), o = L.vert(P, x, 1.35, 0, k), v = []; for (let i = 0; i < 16; i++) v.push(L.vert(P, x, 1.35 + Math.cos(i / 16 * TAU) * r, Math.sin(i / 16 * TAU) * r, k)); for (let i = 0; i < 16; i++) P.t.push(o, v[i], v[(i + 1) % 16]); return P; };   // facing +x
      out.push(ring(0.44, 0.022, '#2d2b2a'), ring(0.33, 0.026, '#e8dfc8'), ring(0.21, 0.03, '#2d2b2a'), ring(0.09, 0.034, '#a93a2f'));
      for (let i = 0; i < 9; i++) { const h = L.C('#17130f'), P = L.part(), y = 1.35 + R.range(-0.6, 0.5), z = R.range(-0.5, 0.5), v = [0, 1, 2, 3].map(j => L.vert(P, 0.038, y + Math.cos(j * TAU / 4) * 0.022, z + Math.sin(j * TAU / 4) * 0.022, h)); P.t.push(v[0], v[1], v[2], v[0], v[2], v[3]); out.push(P); }
      return out;
    },
    butts(R) {                                                                 // the range's bank: sods over earth, its face shored with planks and stakes (drawn with the face toward +z, then turned to the firing line)
      const out = [], X = 11, N = 22, prof = [[-3.6, 0], [-2.6, 1.15], [-1.3, 2.6], [-0.3, 3.35], [0.75, 3.2], [1.05, 2.3]], n = L.noise3(77), P = L.part(), v = [];
      for (let i = 0; i <= N; i++) { const x = lerp(-X, X, i / N), e = Math.min(1, (X - Math.abs(x)) / 2.6 + 0.02), q = Math.pow(e, 0.7); v.push(prof.map(([z, y], j) => { const yy = y * q + (y ? 0.16 * n(x * 0.7, y, z) * q : -0.1), g = n(x * 0.5, j * 1.3, 4); return L.vert(P, x + 0.1 * n(z, x, 1), Math.max(-0.1, yy), z * (z < 0 ? 0.55 + 0.45 * q : 1) + 0.1 * n(x, z, 2), L.C(j > 3 ? '#8d7852' : g > 0.12 ? '#7f8a4a' : g < -0.18 ? '#8f8152' : '#748044')); })); }
      for (let i = 0; i < N; i++) for (let j = 0; j < prof.length - 1; j++) P.t.push(v[i][j], v[i + 1][j + 1], v[i + 1][j], v[i][j], v[i][j + 1], v[i + 1][j + 1]);
      for (const i of [0, N]) for (let j = 1; j < prof.length - 1; j++) i ? P.t.push(v[i][0], v[i][j + 1], v[i][j]) : P.t.push(v[i][0], v[i][j], v[i][j + 1]); out.push(P);
      for (let r = 0; r < 8; r++) { const w = X - 1.1 - Math.max(0, r - 4) * 0.35; for (let x = -w; x < w - 0.3;) { const l = Math.min(R.range(2.4, 3.6), w - x); out.push(mv(bx(l - 0.03, 0.3, 0.07, WOOD[R.int(0, 3)]), x + l / 2, 0.15 + r * 0.315, 1.12 + R.range(-0.015, 0.015))); x += l; } }
      for (let x = -X + 1.4; x < X - 1; x += 1.9) out.push(rod([x, -0.2, 1.24], [x, 2.5 - (Math.abs(x) > 8.4 ? 0.5 : 0), 1.2], 0.075, DARK[R.int(0, 2)], 6, 0.06));
      return out.map(q => L.rotateY(q, Math.PI));
    }
  });
  const TR = window.V3D_TREES;
  if (TR && TR.mass) NEW.lime = () => {                                        // the place's lime, clipped to a round head: a straight bole, its limbs, the head as one body of leaves
    const R = L.rng(77), out = [], c = [0, 4.1, 0], B = [{ c, r: 0.95, sy: 0.9 }];
    out.push(L.tube([[0, -0.1, 0], [0, 0.25, 0], [0.03, 1.5, 0.02], [0, 2.7, 0], [0.04, 3.9, 0]], [0.27, 0.17, 0.14, 0.12, 0.06], 7, { col: '#6f5d49' }));
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3, r = 0.95 + 0.25 * (i % 2); out.push(L.tube([[0, 2.35 + 0.1 * (i % 3), 0], [Math.cos(a) * r * 0.45, 2.85, Math.sin(a) * r * 0.45], [Math.cos(a) * r, 3.7, Math.sin(a) * r]], [0.075, 0.055, 0.03], 5, { col: '#66543f' })); }
    for (let i = 0; i < 24; i++) { const y = 1 - 2 * (i + 0.5) / 24, q = Math.sqrt(1 - y * y), a = i * 2.39996; B.push({ c: [Math.cos(a) * q * 1.18, 4.1 + y * 1.02 + R.range(-0.08, 0.08), Math.sin(a) * q * 1.18], r: R.range(0.44, 0.58), sy: 0.85 }); }
    out.push(TR.dye(TR.mass(B, 78, { cell: 0.27, amp: 0.13, k: 0.1, freq: 2.1 }), ['#5f7538', '#86a052', '#a8bb6a'], { c, r: [1.75, 1.55, 1.75] }, 78)); return out;
  };

  const P = K.PROPS; for (const k of Object.keys(NEW)) if (P[k]) P[k] = () => [once(k, NEW[k])];
  P.table = (w = 1.8, d = 0.8) => [once('table' + w + ',' + d, () => table(w, d))];
  P.benches = (w = 1.8) => [once('benches' + w, () => benches(w))];
  P.barrel = (x = 0, z = 0, y = 0) => { const g = once('barrel', () => [cask()]); g.translate(x, y, z); return [g]; };
  // the camp's troop tents: the villages' and the bivouacs' own tent (houses3d.js), five of them in turn; Baixa keeps the light one
  const HS = window.V3D_HOUSES, light = P.troopTent, TENTS = new Map(); let nTent = 0;
  if (HS && HS.tentGeo) P.troopTent = (l = 3.34, w = 2.5, h = 1.75) => { if (window.V3D_GFX && V3D_GFX.get && !V3D_GFX.get('stones')) return light(l, w, h);
    const k = [l, w, h, nTent++ % 5].join(), g = TENTS.get(k) || HS.tentGeo(l, w, h, 40 + nTent % 5 * 17); TENTS.set(k, g); return [g.clone()]; };
  window.V3D_PROPS3 = { names: [...Object.keys(NEW), 'table', 'benches', 'barrel'], cloth, cask, crate, wheel, truss, sackOf };
})();
