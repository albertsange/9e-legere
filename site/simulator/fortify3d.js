// 9e Simulator · web3d prototype: fortifications (town walls and bastions), procedural and low-poly. The method is
// kept as a project skill in .claude/skills/lowpoly-fortifications/SKILL.md.
//
// window.V3D_FORT builds, from a trace (a centre, a radius and a number of sides, or an explicit polygon), one of
// three enceintes:
// - 'vauban': a bastioned front after Vauban's first system on every side of the polygon (exterior side s, the
//   perpendicular s/8 (s/7 on a pentagon, s/6 on a square), faces 2/7 s, the flanks struck from the opposite
//   shoulder, the curtain between them); a rampart of earth behind a battered escarp of stone or brick with its
//   cordon, an earth parapet with embrasures and guns, échauguettes on the salients; a ditch (wet or dry) whose
//   counterscarp is struck round the salients and aimed at the opposite shoulders; ravelins before the curtains with
//   their own ditch; the covered way with its banquette and palisade, and the glacis falling to the country;
// - 'medieval': a curtain wall with its wall walk and crenellations, round towers at the corners and along the
//   curtains, twin-tower gates, a berm and a moat with earth banks;
// - 'mixed': the medieval wall with earth bastions (lunettes) in a wide moat before it.
// Gates are put where the roads cross the trace (the polygon is first turned, and its corners eased, so that the roads
// meet the middle of a curtain); a road passes the rampart in a gatehouse, the ditch on a bridge (a drawbridge next
// to the gate), the ravelin in a cut and the covered way and glacis in a cut. Fronts that would stand in a river or
// the sea lose their outworks; a medieval curtain that would stand in the water is left out (the river is the wall).
//
// The view only: V3D_FORT.solid() gives the open world's collision grid its codes (interlude.js genOpen), and the web
// game's rules are not changed. The ditch is made by lowering the ground mesh's own vertices inside it (the faceted
// tiles of web3d.js buildWorld); everything that rises from the ground is draped on KIT.hgt, its foot sunk a little.
// Everything of one fort is merged into one flat-shaded, vertex-coloured mesh (and one mesh of water).
//
// API (web metres, y down the map; the 3D view's z is the map's y):
//   V3D_FORT.plan(spec) -> plan       spec: { x, y, r, sides, rot, poly, style, ditch: 'wet'|'dry'|'none',
//                                     stone: 'stone'|'brick', ravelins, coveredWay, roads: [[x,y]...][], water:
//                                     { lines: [{pts, width}], polys: [[x,y]...][] }, keep: [[x,y,r]], seed, ground }
//   V3D_FORT.solid(plan, x, y)        0 free, 2 water, 3 wall (the open world's grid codes)
//   V3D_FORT.zone(plan, x, y)         0 out, 1 glacis, 2 covered way, 3 ditch, 4 rampart/wall, 5 town, 6 gate road
//   V3D_FORT.covers(x, y)             a point of any fort of the open world but its town (no trees, rocks, houses)
//   V3D_FORT.build(plan, opts)        -> THREE.Group (needs V3D_KIT); opts: { hgt }
//   V3D_FORT.lowerGround(plan, meshes) lowers the ground meshes' vertices in the ditch
//   V3D_FORT.paint(g, plan)           paints the plan on a ground canvas (minimap, far ground)
(() => {
  'use strict';
  const TAU = Math.PI * 2;

  // ---------- 2D geometry ----------
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], add = (a, b) => [a[0] + b[0], a[1] + b[1]], mul = (a, k) => [a[0] * k, a[1] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1], crs = (a, b) => a[0] * b[1] - a[1] * b[0], len = a => Math.hypot(a[0], a[1]);
  const nrm = a => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; }, lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const perp = a => [-a[1], a[0]];
  const lerp1 = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
  function lineX(p, d, q, e) { const den = crs(d, e); if (Math.abs(den) < 1e-9) return null; const t = crs(sub(q, p), e) / den; return [p[0] + d[0] * t, p[1] + d[1] * t, t]; }
  const segD = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy, k = q ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / q)) : 0; return Math.hypot(x - a[0] - k * dx, y - a[1] - k * dy); };
  // a grid of segments (performance, 19 December 2026: the fortress towns' fitting tested every point against every road
  // segment of the town, and unblock against every segment of the world, about 5 s of the open world's load): each
  // segment is listed in every cell of size C that its box, grown by C, touches, so the nearest segment within C metres
  // of a point is always among the segments of the point's own cell. near(x, y) returns { d, sg } exactly when d <= C,
  // else { d: 1e9 } (or more, never less, than the true distance).
  function segGrid(segs, C) {
    const m = new Map(), K = (cx, cy) => cx * 65536 + cy;
    for (const g of segs) { const [p, q] = g;
      for (let cy = Math.floor((Math.min(p[1], q[1]) - C) / C); cy <= Math.floor((Math.max(p[1], q[1]) + C) / C); cy++)
        for (let cx = Math.floor((Math.min(p[0], q[0]) - C) / C); cx <= Math.floor((Math.max(p[0], q[0]) + C) / C); cx++) { const k = K(cx, cy); let L = m.get(k); if (!L) m.set(k, L = []); L.push(g); } }
    return (x, y) => { const L = m.get(K(Math.floor(x / C), Math.floor(y / C))); let d = 1e9, sg = null; if (L) for (const g of L) { const dd = segD(x, y, g[0], g[1]); if (dd < d) { d = dd; sg = g; } } return { d, sg }; };
  }
  function inPoly(x, y, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  function area(P) { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
  // the Delaunay triangulation of 2D points (Bowyer-Watson; a few hundred points): [[i, j, k]...], counter-clockwise
  function delaunay(pts) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    const d = Math.max(x1 - x0, y1 - y0) * 20 + 10, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, n = pts.length;
    const P = pts.map((p, i) => [p[0] + (hash(i, 1.3) - 0.5) * 2e-4, p[1] + (hash(i, 7.1) - 0.5) * 2e-4]).concat([[cx - d, cy - d], [cx + d, cy - d], [cx, cy + d]]);   // a hair of jitter: no four points on one circle
    const circ = (i, j, k) => { const [ax, ay] = P[i], [bx, by] = P[j], [qx, qy] = P[k], D = 2 * (ax * (by - qy) + bx * (qy - ay) + qx * (ay - by));
      const ux = ((ax * ax + ay * ay) * (by - qy) + (bx * bx + by * by) * (qy - ay) + (qx * qx + qy * qy) * (ay - by)) / D, uy = ((ax * ax + ay * ay) * (qx - bx) + (bx * bx + by * by) * (ax - qx) + (qx * qx + qy * qy) * (bx - ax)) / D;
      return [ux, uy, (ax - ux) ** 2 + (ay - uy) ** 2]; };
    let T = [[n, n + 1, n + 2, ...circ(n, n + 1, n + 2)]];
    for (let p = 0; p < n; p++) {
      const [x, y] = P[p], bad = [], keep = [];
      for (const t of T) ((x - t[3]) ** 2 + (y - t[4]) ** 2 < t[5] ? bad : keep).push(t);
      const E = new Map();
      for (const t of bad) for (const [a, b] of [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]]) { const k = a < b ? a + ',' + b : b + ',' + a; E.has(k) ? E.delete(k) : E.set(k, [a, b]); }
      for (const [a, b] of E.values()) keep.push([a, b, p, ...circ(a, b, p)]);
      T = keep;
    }
    const out = [];
    for (const t of T) { if (t[0] >= n || t[1] >= n || t[2] >= n) continue; const [a, b, c] = t, cr = (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]); out.push(cr > 0 ? [a, b, c] : [a, c, b]); }
    return out;
  }
  function polyDist(x, y, P) { let d = 1e9; for (let i = 0; i < P.length; i++) d = Math.min(d, segD(x, y, P[i], P[(i + 1) % P.length])); return d; }
  function centroid(P) { let x = 0, y = 0; for (const p of P) { x += p[0]; y += p[1]; } return [x / P.length, y / P.length]; }
  // a closed polygon moved outwards by d (inwards for d < 0), one vertex for each of P's, mitred; an edge that the
  // offset turns round (a loop) is folded to a point, so that the strips between offsets keep their vertices paired
  // (v4) the distance from c to polygon P along the bearing a (the farthest crossing; 0 if none)
  function polyRay(P, c, a) {
    const d = [Math.cos(a), Math.sin(a)]; let best = 0;
    for (let i = 0; i < P.length; i++) { const A = P[i], B = P[(i + 1) % P.length], e = sub(B, A), den = d[0] * e[1] - d[1] * e[0]; if (Math.abs(den) < 1e-9) continue;
      const w = sub(A, c), t = (w[0] * e[1] - w[1] * e[0]) / den, u = (w[0] * d[1] - w[1] * d[0]) / den; if (t > 0 && u >= 0 && u <= 1) best = Math.max(best, t); }
    return best;
  }
  function offsetPoly(P, d) {
    const n = P.length, s = Math.sign(area(P)) || 1, N = [], E = [];
    for (let i = 0; i < n; i++) { const e = nrm(sub(P[(i + 1) % n], P[i])); E.push(e); N.push([e[1] * s, -e[0] * s]); }
    const out = [];
    for (let i = 0; i < n; i++) {
      const k = (i - 1 + n) % n, a = add(P[i], mul(N[k], d)), b = add(P[i], mul(N[i], d));
      let X = Math.abs(crs(E[k], E[i])) < 1e-6 ? b : (lineX(a, E[k], b, E[i]) || b);
      const m = sub(X, P[i]), ml = len(m); if (ml > 4 * Math.abs(d)) X = add(P[i], mul(m, 4 * Math.abs(d) / ml));
      out.push([X[0], X[1]]);
    }
    for (let it = 0; it < n; it++) {                                           // fold the edges turned round
      let bad = -1; for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (dot(sub(out[j], out[i]), E[i]) < -1e-6) { bad = i; break; } }
      if (bad < 0) break;
      const i = bad, j = (i + 1) % n, ip = (i - 1 + n) % n, jn = (j + 1) % n;
      const X = lineX(out[i], E[ip], out[j], E[j]) || lerp(out[i], out[j], 0.5);
      out[i] = [X[0], X[1]]; out[j] = [X[0], X[1]];
    }
    return out;
  }
  // keeps the part of polygon P where dot(n, x) <= c (Sutherland-Hodgman)
  function clipHalf(P, n, c) {
    const out = [], f = p => dot(n, p) - c;
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length], fa = f(a), fb = f(b);
      if (fa <= 0) out.push(a);
      if ((fa < 0 && fb > 0) || (fa > 0 && fb < 0)) out.push(lerp(a, b, fa / (fa - fb)));
    }
    return out;
  }
  function rayMax(c, th, P) {                                                   // the farthest crossing of a ray from c
    const d = [Math.cos(th), Math.sin(th)]; let best = -1;
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], e = sub(b, a), den = crs(d, e); if (Math.abs(den) < 1e-12) continue;
      const t = crs(sub(a, c), e) / den, u = crs(sub(a, c), d) / den; if (t > 0 && u >= -1e-9 && u <= 1 + 1e-9) best = Math.max(best, t); }
    return best;
  }
  const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + 74.7) * 43758.5453; return s - Math.floor(s); };
  const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
  // the crossings of a polyline with a closed polygon: [{ p, i (segment of the line), t (along it), e (edge of P) }]
  function crossings(L, P) {
    const out = []; let s0 = 0;
    for (let i = 1; i < L.length; i++) {
      const a = L[i - 1], b = L[i], d = sub(b, a), sl = len(d);
      for (let k = 0; k < P.length; k++) { const p = P[k], q = P[(k + 1) % P.length], e = sub(q, p), den = crs(d, e); if (Math.abs(den) < 1e-12) continue;
        const t = crs(sub(p, a), e) / den, u = crs(sub(p, a), d) / den; if (t >= 0 && t < 1 && u >= 0 && u < 1) out.push({ p: add(a, mul(d, t)), i, s: s0 + t * sl, e: k, dir: nrm(d) }); }
      s0 += sl;
    }
    return out.sort((a, b) => a.s - b.s);
  }

  // ---------- the profiles (game metres; the game's country is compressed, the men are not) ----------
  const VB = {
    // (round 6, 16 December 2026: the v5 references) a taller escarp and a broad, rounded parapet: a mound of grass that
    // fills most of the rampart's top, the terreplein a band of trodden earth behind it for the guns
    Wr: 12, talusIn: 2.6, Hc: 5.2, Ht: 5.6, band: 0.82, parapet: [[-0.32, 1.02, 'cor'], [-0.9, 1.6, 'pex'], [-1.6, 2.1, 'pc1'], [-2.5, 2.45, 'pc2'], [-3.5, 2.55, 'ptop'], [-4.5, 2.3, 'pc3'], [-5.4, 1.65, 'pin'], [-6.1, 0.9, 'ban'], [-6.6, 0.4, 'ter']],
    parapetEarth: [[0, 0.18, 'cor'], [-0.45, 0.95, 'pc0'], [-1.0, 1.5, 'pex'], [-1.6, 1.74, 'pc1'], [-2.3, 1.86, 'pc2'], [-3.0, 1.74, 'ptop'], [-3.5, 0.95, 'pin'], [-4.2, 0.95, 'ban'], [-4.6, 0.4, 'ter']],
    talus: 0.2, wd: 10, depth: 2.4, wcw: 4.2, crest: 1.4, wg: 11, Hr: 3.4, wr: 6.5, gateW: 9.6, passHW: 3.3
  };
  const MD = { tw: 2.0, Hw: 6.4, berm: 2.6, wd: 9, depth: 2.2, rT: 2.8, rM: 2.3, spacing: 24, gap: 2.3 };
  const COL = {
    stone: ['#b8ab90', '#ab9e84', '#c2b598', '#a39679'], brick: ['#9c6652', '#905d4a', '#a76f59', '#8a5a48'], med: ['#aaa293', '#9d9586', '#b3ab9b', '#958d80'],
    quoin: '#cbbf a2'.replace(' ', ''), cordon: '#d0c4a6', grass: '#86a552', grassD: '#789b48', grassL: '#8fae5a', earth: '#a48f6c', gravel: '#ae9f80',
    sett: '#9c958a', wood: '#7a5634', woodD: '#5d4129', iron: '#3d3d42', slate: '#58626e', tile: '#a65a40', water: '#5f9db2', moat: '#39534c', ditch: '#7d8f4c', earthBank: '#8b8f55',
    terre: '#b39c74', terreD: '#a48d66', plank: '#8a6a45', roofTile: '#9c5a42', roofSlate: '#5d6670', lime: '#d8cfba', shot: '#2f3034',   // (v4)
    rock: ['#8f897c', '#7f796d', '#9a9486', '#757064'], rockTop: '#7d8a55',   // (v4) the castles' crags
    glacis: '#85a352', glacisL: '#8baa57', stake: '#6b5e4c', stakeD: '#544a3d'   // (17 December 2026) the glacis' own turf (a smooth engineered slope) and the palisade's weathered oak
  };

  // ---------- water ----------
  function waterFn(spec, box) {
    const W = spec.water || {}, segs = [], polys = [];
    for (const w of W.lines || []) { const P = w.pts, hw = (w.width || 4) / 2; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i];
      if (Math.max(a[0], b[0]) < box[0] - 60 || Math.min(a[0], b[0]) > box[2] + 60 || Math.max(a[1], b[1]) < box[1] - 60 || Math.min(a[1], b[1]) > box[3] + 60) continue; segs.push([a, b, hw]); } }
    // the sea (polygons): only its edges near the box count for the distance; inside or not from a grid of 2 m cells
    const X0 = box[0] - 100, Y0 = box[1] - 100, GW = Math.ceil((box[2] - box[0] + 200) / 2), GH = Math.ceil((box[3] - box[1] + 200) / 2);
    let sea = null;
    for (const P of W.polys || []) {
      let near = false;
      for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length];
        if (Math.max(a[0], b[0]) < X0 || Math.min(a[0], b[0]) > X0 + GW * 2 || Math.max(a[1], b[1]) < Y0 || Math.min(a[1], b[1]) > Y0 + GH * 2) continue; segs.push([a, b, 0]); near = true; }
      if (!sea) sea = new Uint8Array(GW * GH);
      if (!near && !inPoly(box[0], box[1], P)) continue;
      for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) if (!sea[j * GW + i] && inPoly(X0 + i * 2 + 1, Y0 + j * 2 + 1, P)) sea[j * GW + i] = 1;
    }
    if (!segs.length && !sea) return () => 1e9;
    // the segments in buckets of 16 m (exact up to 24 m beyond a segment's half-width; farther counts as 40 m)
    const CELL = 16, REACH = 24, bk = new Map();
    for (const s of segs) { const [a, b, hw] = s, e = hw + REACH;
      for (let cy = Math.floor((Math.min(a[1], b[1]) - e) / CELL); cy <= Math.floor((Math.max(a[1], b[1]) + e) / CELL); cy++)
        for (let cx = Math.floor((Math.min(a[0], b[0]) - e) / CELL); cx <= Math.floor((Math.max(a[0], b[0]) + e) / CELL); cx++) { const k = cx * 65536 + cy; let L = bk.get(k); if (!L) bk.set(k, L = []); L.push(s); } }
    return (x, y) => {
      if (sea) { const i = Math.floor((x - X0) / 2), j = Math.floor((y - Y0) / 2); if (i >= 0 && j >= 0 && i < GW && j < GH && sea[j * GW + i]) return -1; }
      const L = bk.get(Math.floor(x / CELL) * 65536 + Math.floor(y / CELL)); let d = 40; if (L) for (const [a, b, hw] of L) d = Math.min(d, segD(x, y, a, b) - hw); return d;
    };
  }

  // ---------- the bastioned trace ----------
  // the corners' angles: a regular polygon turned so that the roads meet the middles of its sides, then its corners
  // eased (each side 0.86 to 1.28 of the mean) so that each road meets its side's middle
  function cornerAngles(n, rot, roadAngles) {
    const step = TAU / n; let best = rot != null ? rot : 0, bc = 1e9;
    if (roadAngles.length) for (let k = 0; k < 720; k++) {
      const r0 = (rot != null ? rot : 0) + k / 720 * step, used = new Set(); let c = 0, ok = true;
      for (const th of roadAngles) { const u = ((th - r0) % TAU + TAU) % TAU, j = Math.floor(u / step), off = u - (j + 0.5) * step; if (used.has(j)) { ok = false; c += 50; } used.add(j); c += off * off; }
      if (!ok) c += 100; if (c < bc) { bc = c; best = r0; }
    }
    const A = []; for (let j = 0; j <= n; j++) A.push(best + j * step);
    const gated = new Map();
    for (const th of roadAngles) { const u = ((th - best) % TAU + TAU) % TAU, j = Math.floor(u / step); if (!gated.has(j)) gated.set(j, best + u); }
    for (let it = 0; it < 300; it++) for (let j = 1; j < n; j++) {
      let s = (A[j - 1] + A[j + 1]) / 2, w = 1;
      if (gated.has(j - 1)) { s += 1.5 * (2 * gated.get(j - 1) - A[j - 1]); w += 1.5; }
      if (gated.has(j)) { s += 1.5 * (2 * gated.get(j) - A[j + 1]); w += 1.5; }
      A[j] = Math.max(A[j - 1] + step * 0.86, Math.min(A[j + 1] - step * 0.86, s / w));
    }
    // corner 0 (and n) too: move the whole polygon a little if side 0 or n-1 is gated
    let sh = 0, ws = 0; if (gated.has(0)) { sh += gated.get(0) - (A[0] + A[1]) / 2; ws++; } if (gated.has(n - 1)) { sh += gated.get(n - 1) - (A[n - 1] + A[n]) / 2; ws++; }
    if (ws) { const k = sh / ws / 2; A[0] += k; A[n] += k; }
    return A.slice(0, n);
  }
  function vaubanFronts(c, ang, Re) {
    const n = ang.length, S = ang.map(a => [c[0] + Re * Math.cos(a), c[1] + Re * Math.sin(a)]), F = [];
    for (let j = 0; j < n; j++) {
      const A = S[j], B = S[(j + 1) % n], s = len(sub(B, A)), mid = lerp(A, B, 0.5);
      let nin = nrm(perp(sub(B, A))); if (dot(nin, sub(c, mid)) < 0) nin = mul(nin, -1);
      const p = s / (n >= 6 ? 8 : n === 5 ? 7 : 6), D = add(mid, mul(nin, p));
      const dA = nrm(sub(D, A)), dB = nrm(sub(D, B)), f = 2 * s / 7;
      const EA = add(A, mul(dA, f)), EB = add(B, mul(dB, f)), rs = len(sub(EA, EB));
      const GA = add(B, mul(dB, f + rs)), GB = add(A, mul(dA, f + rs));
      F.push({ j, A, B, s, mid, nin, out: mul(nin, -1), D, dA, dB, EA, EB, GA, GB });
    }
    return { S, F };
  }
  function tangentFrom(A, R, P, c) {                                          // the tangent point on circle (A, R) seen from P, the one farther from c
    const v = sub(P, A), L = len(v); if (L <= R) return null;
    const ph = Math.acos(R / L), b = Math.atan2(v[1], v[0]);
    const t1 = [A[0] + R * Math.cos(b + ph), A[1] + R * Math.sin(b + ph)], t2 = [A[0] + R * Math.cos(b - ph), A[1] + R * Math.sin(b - ph)];
    return len(sub(t1, c)) > len(sub(t2, c)) ? t1 : t2;
  }
  function arcPts(C, R, a0, a1, mid, step) {                                  // from angle a0 to a1 round circle C, the way through angle `mid`
    let d = wrapA(a1 - a0); const dm = wrapA(mid - a0);
    if ((d > 0) !== (dm > 0) || Math.abs(dm) > Math.abs(d)) d = d > 0 ? d - TAU : d + TAU;
    const n = Math.max(1, Math.ceil(Math.abs(d) / step)), out = [];
    for (let k = 1; k < n; k++) { const a = a0 + d * k / n; out.push([C[0] + R * Math.cos(a), C[1] + R * Math.sin(a)]); }
    return out;
  }

  function planVauban(spec) {
    const c = [spec.x, spec.y], n = spec.sides || 6, P = Object.assign({}, VB, spec.profile || {});
    const roads = spec.roads || [];
    const aIn = (spec.r || 30) * (spec.inner || 0.95), aC = aIn + P.Wr;
    // the roads' bearings where they meet the curtains' circle (first guess of the size)
    const ratio = (() => { const t = vaubanFronts([0, 0], Array.from({ length: n }, (_, j) => j * TAU / n), 1); const f = t.F[0]; return Math.abs(dot(sub(f.GA, [0, 0]), f.nin)); })();
    let Re = aC / ratio;
    const bearings = [];
    for (const L of roads) for (const X of crossings(L, circle(c, aC / Math.cos(Math.PI / n) * 0.98, 48))) bearings.push(Math.atan2(X.p[1] - c[1], X.p[0] - c[0]));
    const uniq = []; for (const b of bearings) if (!uniq.some(u => Math.abs(wrapA(u - b)) < 0.12)) uniq.push(b);
    const ang = spec.angles || cornerAngles(n, spec.rot, uniq);
    let T = null;
    for (let it = 0; it < 4; it++) { T = vaubanFronts(c, ang, Re); let mn = 1e9; for (const f of T.F) mn = Math.min(mn, Math.abs(dot(sub(f.GA, c), f.nin))); Re *= aC / mn; }
    T = vaubanFronts(c, ang, Re);
    const { S, F } = T;
    // the magistral line M (the escarp's top, the cordon): per bastion j: S, then per front: EA, GA, GB, EB
    const M = [], meta = [];
    for (const f of F) { M.push(f.A, f.EA, f.GA, f.GB, f.EB); meta.push({ t: 'S', j: f.j }, { t: 'E', j: f.j }, { t: 'G', j: f.j }, { t: 'G2', j: f.j }, { t: 'E2', j: f.j }); }
    const edgeType = i => ({ S: 'face', E: 'flank', G: 'curtain', G2: 'flank', E2: 'face' })[meta[i].t];
    // the inner lines: the curtains' lines moved in (the terreplein's edge and the foot of the inner talus)
    const curtainLine = f => ({ p: f.GA, d: nrm(sub(f.GB, f.GA)), nin: f.nin });
    const innerAt = (dd) => F.map((f, j) => { const g = F[(j - 1 + n) % n], a = curtainLine(g), b = curtainLine(f);
      const X = lineX(add(a.p, mul(a.nin, dd)), a.d, add(b.p, mul(b.nin, dd)), b.d); return X ? [X[0], X[1]] : add(f.A, mul(nrm(sub(c, f.A)), Re - aC + dd)); });
    const inTer = innerAt(P.Wr - P.talusIn), inToe = innerAt(P.Wr);
    const box0 = [c[0] - Re - 60, c[1] - Re - 60, c[0] + Re + 60, c[1] + Re + 60], wDist = waterFn(spec, box0);
    // a front by a river: the works that would stand in the water are pulled in (radially) until they stand 3 m from
    // it, never nearer the centre than the town (aIn + 2); that front then is a quay-like wall on the river
    let pulled = 0;
    // the water seen from the centre: per half degree, the distance to the first water (a river or the sea)
    const NB = 720, rW = new Float32Array(NB).fill(1e9), Rmax = Re + 90;
    for (let k = 0; k < NB; k++) { const th = k / NB * TAU, d = [Math.cos(th), Math.sin(th)]; for (let r = aIn * 0.6; r <= Rmax;) { const w = wDist(c[0] + d[0] * r, c[1] + d[1] * r); if (w < 0.5) { rW[k] = r; break; } r += Math.max(0.7, w - 0.5); } }   // (marched by the distance itself)
    const waterAt = (x, y) => rW[(Math.round(((Math.atan2(y - c[1], x - c[0]) % TAU + TAU) % TAU) / TAU * NB)) % NB];
    const beyond = (x, y, m = 0) => Math.hypot(x - c[0], y - c[1]) > waterAt(x, y) - m;
    const rmin = aIn + 2, wetRay = (p) => { const w = waterAt(p[0], p[1]); return len(sub(p, c)) > w - 3 ? w - 3 : -1; };
    const wetEdge = (a, b) => { for (let k = 0; k <= 10; k++) { const p = lerp(a, b, k / 10); if (wDist(p[0], p[1]) < 3) return true; } return false; };
    for (let it = 0; it < 6; it++) {
      let moved = false;
      for (let i = 0; i < M.length; i++) { const r = wetRay(M[i]); if (r >= 0) { const d = nrm(sub(M[i], c)), rr = Math.max(rmin, r); M[i] = [c[0] + d[0] * rr, c[1] + d[1] * rr]; pulled++; moved = true; } }
      for (let i = 0; i < M.length; i++) { const j = (i + 1) % M.length; if (!wetEdge(M[i], M[j])) continue;
        for (const k of [i, j]) { const d = nrm(sub(M[k], c)), r = len(sub(M[k], c)); if (r > rmin + 0.1) { M[k] = add(c, mul(d, Math.max(rmin, r - 2))); moved = true; pulled++; } } }
      if (!moved) break;
    }
    if (pulled) for (const [Q, back] of [[inTer, P.Wr - P.talusIn], [inToe, P.Wr]]) for (let j = 0; j < Q.length; j++) {
      const th = Math.atan2(Q[j][1] - c[1], Q[j][0] - c[0]), rM = rayMax(c, th, M), r = len(sub(Q[j], c));
      if (rM > 0 && r > rM - back) { const d = nrm(sub(Q[j], c)), rr = Math.max(4, rM - back); Q[j] = [c[0] + d[0] * rr, c[1] + d[1] * rr]; }
    }
    const keep = spec.keep || [], kept = (x, y, m = 0) => keep.some(([kx, ky, kr]) => Math.hypot(x - kx, y - ky) < kr + m);
    // the counterscarp: arcs round the salients, tangents aimed at the opposite shoulders; the ravelins and their ditch
    const wd = P.wd, ravelins = [], Cpts = [], cMeta = [];
    const TA = [], TB = [], X = [];
    for (const f of F) {
      const ta = tangentFrom(f.A, wd, f.EB, c), tb = tangentFrom(f.B, wd, f.EA, c);
      TA.push(ta); TB.push(tb);
      const x = ta && tb ? lineX(ta, nrm(sub(f.EB, ta)), tb, nrm(sub(f.EA, tb))) : null; X.push(x ? [x[0], x[1]] : add(f.mid, mul(f.out, wd)));
    }
    for (const f of F) {
      const j = f.j, jp = (j - 1 + n) % n, ta = TA[j], tb = TB[j], x = X[j];
      // the arc round salient A, from the previous front's tangent to this one's
      const a0 = Math.atan2(TB[jp][1] - f.A[1], TB[jp][0] - f.A[0]), a1 = Math.atan2(ta[1] - f.A[1], ta[0] - f.A[0]), am = Math.atan2(f.A[1] - c[1], f.A[0] - c[0]);
      Cpts.push(TB[jp].slice()); cMeta.push('arc');
      for (const q of arcPts(f.A, wd, a0, a1, am, 0.42)) { Cpts.push(q); cMeta.push('arc'); }
      Cpts.push(ta.slice()); cMeta.push('cs');
      // the ravelin
      let rav = null;
      if (spec.ravelins !== false) {
        const V = add(x, mul(f.out, 0.3 * f.s)), FA = lerp(f.EA, f.A, 0.33), FB = lerp(f.EB, f.B, 0.33);
        const la = { p: ta, d: nrm(sub(x, ta)) }, lb = { p: tb, d: nrm(sub(x, tb)) };
        const ga = lineX(la.p, la.d, V, nrm(sub(FA, V))), gb = lineX(lb.p, lb.d, V, nrm(sub(FB, V)));
        if (ga && gb) {
          const fa = nrm(sub([ga[0], ga[1]], V)), fb = nrm(sub([gb[0], gb[1]], V));
          const mid = lerp(V, x, 0.5), out = (fd, g) => { let o = perp(fd); if (dot(o, sub(mid, g)) > 0) o = mul(o, -1); return o; };
          const na = out(fa, [ga[0], ga[1]]), nb = out(fb, [gb[0], gb[1]]), capOut = f.out;
          const qa = lineX(la.p, la.d, add(V, mul(na, P.wr)), fa), qb = lineX(lb.p, lb.d, add(V, mul(nb, P.wr)), fb);
          const tx = len(sub(x, ta)), txb = len(sub(x, tb));
          const ok = qa && qb && qa[2] > 1 && qa[2] < ga[2] - 1 && ga[2] < tx - 1 && qb[2] > 1 && qb[2] < gb[2] - 1 && gb[2] < txb - 1;
          if (ok) {
            const R = [[ga[0], ga[1]], V, [gb[0], gb[1]], x.slice()];
            const far = [add(V, mul(capOut, P.wr)), [qa[0], qa[1]], [qb[0], qb[1]]];
            if (!far.concat(R).some(p => wDist(p[0], p[1]) < 6 || beyond(p[0], p[1], 6) || kept(p[0], p[1], 2))) rav = { R, V, ga: R[0], gb: R[2], x, qa: [qa[0], qa[1]], qb: [qb[0], qb[1]], na, nb, fa, fb, j };
          }
        }
      }
      if (rav) {
        ravelins.push(rav);
        Cpts.push(rav.qa); cMeta.push('cs');
        const va = add(rav.V, mul(rav.na, P.wr)), vb = add(rav.V, mul(rav.nb, P.wr));
        Cpts.push(va); cMeta.push('rcs');
        const b0 = Math.atan2(va[1] - rav.V[1], va[0] - rav.V[0]), b1 = Math.atan2(vb[1] - rav.V[1], vb[0] - rav.V[0]), bm = Math.atan2(f.out[1], f.out[0]);
        for (const q of arcPts(rav.V, P.wr, b0, b1, bm, 0.5)) { Cpts.push(q); cMeta.push('rcs'); }
        Cpts.push(vb); cMeta.push('rcs');
        Cpts.push(rav.qb); cMeta.push('cs');
      } else { Cpts.push(x.slice()); cMeta.push('cs'); }
      Cpts.push(tb.slice()); cMeta.push('arc');
    }
    // remove points too close together (the arcs' ends)
    const C = [], CM = []; for (let i = 0; i < Cpts.length; i++) { const p = Cpts[i], q = C[C.length - 1]; if (q && len(sub(p, q)) < 0.3) continue; C.push(p); CM.push(cMeta[i]); }
    if (len(sub(C[0], C[C.length - 1])) < 0.3) { C.pop(); CM.pop(); }
    // fronts by the water: the counterscarp is pulled in so that a bank of 4 m stays between the ditch and the water
    const Mout = offsetPoly(M, (P.Hc + P.depth) * P.talus);
    const wetC = C.map(p => wDist(p[0], p[1]) < 4 || beyond(p[0], p[1], 4));
    for (let i = 0; i < C.length; i++) if (wetC[i]) {
      const p = C[i], d = nrm(sub(p, c)); let r = Math.min(len(sub(p, c)), waterAt(p[0], p[1]) - 4); const rmin = rayMax(c, Math.atan2(d[1], d[0]), Mout) + 2.5;
      while (r > rmin && wDist(c[0] + d[0] * r, c[1] + d[1] * r) < 4) r -= 0.5;
      C[i] = [c[0] + d[0] * Math.max(r, rmin), c[1] + d[1] * Math.max(r, rmin)];
    }
    const plan = { kind: 'vauban', spec, P, c, n, Re, ang, S, F, M, meta, edgeType, Mout, inTer, inToe, C, CM, wetC, ravelins, wDist, kept, beyond };
    plan.Rout = ravelins.map(r => offsetPoly(r.R, (P.Hr + P.depth) * P.talus));
    // the covered way and the glacis (none on the fronts by the water)
    if (spec.coveredWay !== false) {
      plan.cw = [0, P.wcw - 1.5, P.wcw - 1.1, P.wcw - 0.7, P.wcw].map(o => o ? offsetPoly(C, o) : C.map(p => p.slice()));
      plan.K = plan.cw[4];
      plan.toeOf = (th) => {                                                   // the glacis' foot on a ray: wg from the crest
        const rK = rayMax(c, th, plan.K); if (rK < 0) return null; const d = [Math.cos(th), Math.sin(th)];
        let lo = rK, hi = rK + P.wg * 2.2;
        for (let k = 0; k < 12; k++) { const m = (lo + hi) / 2; if (polyDist(c[0] + d[0] * m, c[1] + d[1] * m, plan.K) < P.wg) lo = m; else hi = m; }
        return { rK, rT: (lo + hi) / 2 };
      };
      const toe = []; for (let k = 0; k < 120; k++) { const th = k / 120 * TAU, q = plan.toeOf(th); if (q) toe.push([c[0] + Math.cos(th) * q.rT, c[1] + Math.sin(th) * q.rT]); }
      plan.toe = toe;
    }
    plan.outer = plan.toe || offsetPoly(C, 3);
    gatesOf(plan, roads);
    return plan;
  }
  function circle(c, r, n) { const P = []; for (let k = 0; k < n; k++) { const a = k / n * TAU; P.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]); } return P; }

  // the gates: where a road crosses the main line; the road's runs through every layer (for the cuts and bridges)
  function gatesOf(plan, roads) {
    const main = plan.kind === 'vauban' ? plan.M : plan.Wp, gates = [], runs = [];
    for (let ri = 0; ri < roads.length; ri++) {
      const L = roads[ri];
      for (const X of crossings(L, main)) {
        if (gates.some(g => len(sub(g.p, X.p)) < 6)) continue;
        // outwards: the road's direction there, turned to point away from the town
        let d = X.dir; const inside = add(X.p, mul(d, -2)); if (!inPoly(inside[0], inside[1], main)) d = mul(d, -1);
        gates.push({ p: X.p, d, road: ri, s: X.s, e: X.e, sign: Math.sign(dot(d, X.dir)) });
      }
    }
    plan.gates = gates;
    plan.roads = roads;
  }

  // ---------- the medieval wall ----------
  function planMedieval(spec) {
    const c = [spec.x, spec.y], P = Object.assign({}, MD, spec.profile || {}), mixed = spec.style === 'mixed';
    let Wp = spec.poly;
    if (!Wp) {
      const r = (spec.r || 30) * 1.0, n = spec.sides || Math.max(7, Math.round(TAU * r / 17)), rot = spec.rot || 0, sd = spec.seed || 1; Wp = [];
      for (let k = 0; k < n; k++) { const a = rot + (k + (hash(sd, k) - 0.5) * 0.3) / n * TAU, rr = r * (0.97 + hash(sd * 3, k) * 0.08); Wp.push([c[0] + rr * Math.cos(a), c[1] + rr * Math.sin(a)]); }
    }
    if (area(Wp) < 0) Wp = Wp.slice().reverse();
    let wdM = mixed ? P.wd + 13 : P.wd;
    // a stop of the walk (a post, its guard, a sign) keeps 2.5 m of firm ground before the moat
    for (const [kx, ky, kr] of spec.keep || []) { const d = polyDist(kx, ky, Wp) - P.tw / 2 - P.berm - kr - 2.5; if (!inPoly(kx, ky, Wp) && d < wdM) wdM = Math.max(4, d); }
    const box0 = [c[0] - 120, c[1] - 120, c[0] + 120, c[1] + 120], wDist = waterFn(spec, box0);
    const kept = (x, y, m = 0) => (spec.keep || []).some(([kx, ky, kr]) => Math.hypot(x - kx, y - ky) < kr + m);
    const plan = { kind: 'medieval', mixed, spec, P, c, Wp, wDist, kept, wdM };
    plan.Wo = offsetPoly(Wp, P.tw / 2); plan.Wi = offsetPoly(Wp, -P.tw / 2);
    // (v4) a ruined castle on its crag (Bouillon, Namur's citadel): the wall stands on a rock plinth of its own, `crag`
    // metres high (readable on flat ground; it rides on any relief the ground has); no gate, no town, no moat; one or
    // two curtains breached; the whole plinth is solid ground for the walk (nobody climbs it)
    if (spec.castle) {
      plan.castle = true; plan.Hc = spec.crag || 7;
      const nC = 22, sd2 = (spec.seed || 1) * 7 + 3, crag = [];
      for (let k = 0; k < nC; k++) { const a = k / nC * TAU, d = polyRay(Wp, c, a) + P.tw / 2 + 2.6 + hash(sd2, k) * 2.2; crag.push([c[0] + Math.cos(a) * d, c[1] + Math.sin(a) * d]); }
      plan.crag = crag; plan.cragMid = crag.map((p, k) => { const o = nrm(sub(p, c)); return add(p, mul(o, plan.Hc * (0.08 + hash(sd2 + 5, k) * 0.45))); });
      plan.cragBase = crag.map((p, k) => { const o = nrm(sub(p, c)); return add(p, mul(o, plan.Hc * (0.4 + hash(sd2 + 9, k) * 0.8))); });
      const brk = Math.floor(hash(sd2, 77) * Wp.length); plan.breach = [brk, (brk + Math.floor(Wp.length / 2)) % Wp.length];
    }
    // an edge in the water is left out (the river is the wall there)
    plan.dry = Wp.map((a, i) => { const b = Wp[(i + 1) % Wp.length]; for (let k = 0; k <= 6; k++) { const p = lerp(a, b, k / 6); if (wDist(p[0], p[1]) < P.tw + 2) return false; } return true; });
    if (spec.ditch !== 'none') { plan.Dn = offsetPoly(Wp, P.tw / 2 + P.berm); plan.Dout = offsetPoly(Wp, P.tw / 2 + P.berm + wdM); }
    plan.outer = plan.Dout ? offsetPoly(Wp, P.tw / 2 + P.berm + wdM + 3) : offsetPoly(Wp, P.tw / 2 + 4);
    if (plan.castle) plan.outer = offsetPoly(plan.cragBase, 3.5);
    gatesOf(plan, plan.castle ? [] : spec.roads || []);
    plan.gates = plan.gates.filter(g => plan.dry[g.e]);
    // towers: at the corners (both sides dry or a run's end) and along the curtains, none at a gate
    const towers = [], gateNear = (p, m) => plan.gates.some(g => len(sub(g.p, p)) < m);
    const n = Wp.length;
    for (let i = 0; i < n; i++) {
      const a = Wp[i], prevDry = plan.dry[(i - 1 + n) % n], nextDry = plan.dry[i];
      if ((prevDry || nextDry) && !gateNear(a, 9) && wDist(a[0], a[1]) > P.rT + 1) {
        const o = nrm(sub(plan.Wo[i], a)); towers.push({ p: add(a, mul(o, P.rT * 0.45)), r: P.rT, corner: true, k: i });
      }
      if (!nextDry) continue;
      const b = Wp[(i + 1) % n], L = len(sub(b, a)), m = Math.max(0, Math.round(L / P.spacing) - 1 + (L > P.spacing * 1.4 ? 1 : 0)), o = nrm(sub(plan.Wo[i], a)), e = nrm(sub(b, a));
      let on = perp(e); if (dot(on, o) < 0) on = mul(on, -1);
      for (let k = 1; k <= m; k++) { const p = lerp(a, b, k / (m + 1)); if (!gateNear(p, 9)) towers.push({ p: add(p, mul(on, P.tw / 2 + P.rM * 0.35)), r: P.rM, corner: false, k: i }); }
    }
    plan.towers = towers;
    // mixed: earth bastions (lunettes) in the moat before the corners, not before a gate nor by the water
    // nor on a road: a road that slants away from its gate ran straight into the mound (Namur's west and south gates), so
    // the road's whole line is measured, not only the gate (the mound's foot stands 1.2 m out, the deck is 2.6 m a side)
    const onRoad = L => (spec.roads || []).some(R => R.some((A, s) => {
      const Z = R[s + 1] || A, m = Math.max(1, Math.ceil(len(sub(Z, A))));
      for (let k = 0; k <= m; k++) { const p = lerp(A, Z, k / m); if (inPoly(p[0], p[1], L) || polyDist(p[0], p[1], L) < 4.8) return true; }
      return false;
    }));
    plan.lunettes = [];
    if (mixed && plan.Dout) for (let i = 0; i < n; i++) {
      if (i % 2 || !plan.dry[i] || !plan.dry[(i - 1 + n) % n]) continue;
      const a = Wp[i], o = nrm(sub(plan.Wo[i], a)), q = perp(o), base = P.tw / 2 + P.berm + 3;
      const V = add(a, mul(o, base + 13)), sh = 8.5;
      const L = [add(add(a, mul(o, base)), mul(q, -sh * 0.7)), add(add(a, mul(o, base + 5)), mul(q, -sh)), V, add(add(a, mul(o, base + 5)), mul(q, sh)), add(add(a, mul(o, base)), mul(q, sh * 0.7))];
      if (gateNear(V, 18) || onRoad(L) || L.some(p => wDist(p[0], p[1]) < 5 || kept(p[0], p[1], 2))) continue;
      plan.lunettes.push(L);
    }
    return plan;
  }

  // ---------- the zones (a raster of 1 m cells over the fort) ----------
  function raster(plan) {
    const O = plan.outer; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [x, y] of O) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    x0 = Math.floor(x0) - 2; y0 = Math.floor(y0) - 2; x1 = Math.ceil(x1) + 2; y1 = Math.ceil(y1) + 2;
    const w = x1 - x0, h = y1 - y0, a = new Uint8Array(w * h);
    const fill = (P, v, test) => {                                              // scanline, cell centres, even-odd
      for (let j = 0; j < h; j++) {
        const y = y0 + j + 0.5, xs = [];
        for (let i = 0, k = P.length - 1; i < P.length; k = i++) { const A = P[i], B = P[k]; if ((A[1] > y) !== (B[1] > y)) xs.push(A[0] + (y - A[1]) * (B[0] - A[0]) / (B[1] - A[1])); }
        xs.sort((p, q) => p - q);
        for (let m = 0; m + 1 < xs.length; m += 2) { const i0 = Math.max(0, Math.ceil(xs[m] - x0 - 0.5)), i1 = Math.min(w - 1, Math.floor(xs[m + 1] - x0 - 0.5));
          for (let i = i0; i <= i1; i++) if (!test || test(x0 + i + 0.5, y, a[j * w + i])) a[j * w + i] = v; }
      }
    };
    const R = { x0, y0, w, h, a };
    if (plan.kind === 'vauban') {
      const P = plan.P;
      if (plan.toe) { fill(plan.toe, 1); fill(offsetPoly(plan.C, P.wcw + P.wg * 0.45), 2); }
      fill(plan.C, 3); for (const r of plan.Rout) fill(r, 4); fill(plan.Mout, 4); fill(plan.inToe, 5);
      // the fronts by the water: no outworks there
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i; const x = x0 + i + 0.5, y = y0 + j + 0.5; if ((a[k] === 1 || a[k] === 2 || a[k] === 3) && (plan.wDist(x, y) < 1 || plan.beyond(x, y))) a[k] = 0; }
    } else {
      const P = plan.P;
      if (plan.Dout) { fill(plan.outer, 1); fill(plan.Dout, 3, (x, y) => plan.wDist(x, y) > 0); fill(plan.Dn, 2); }
      else fill(plan.outer, 1);
      for (const L of plan.lunettes) fill(L, 4);
      if (plan.castle) fill(offsetPoly(plan.cragBase, 1.6), 4, (x, y) => !plan.kept(x, y, 0.5));   // (v4) the crag: solid, a stop of the walk kept free
      else fill(plan.Wi, 5);
      // the wall and its towers, where they stand
      const n = plan.Wp.length;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const x = x0 + i + 0.5, y = y0 + j + 0.5; let wall = false;
        for (let e = 0; e < n && !wall; e++) if (plan.dry[e] && segD(x, y, plan.Wp[e], plan.Wp[(e + 1) % n]) < P.tw / 2 + 0.4) wall = true;
        for (const t of plan.towers) if (!wall && Math.hypot(x - t.p[0], y - t.p[1]) < t.r + 0.3) wall = true;
        if (wall) a[j * w + i] = 4;
        else if (a[j * w + i] === 2 && plan.wDist(x, y) < 1.5) a[j * w + i] = 0;
      }
    }
    R.base = a.slice();                                                         // the zones before the roads' corridors
    // the gates' roads: free through every layer (2.8 m each side of the road's line)
    for (const L of plan.roads) {
      let any = false; for (const p of L) if (p[0] > x0 - 40 && p[0] < x0 + w + 40 && p[1] > y0 - 40 && p[1] < y0 + h + 40) { any = true; break; } if (!any) continue;
      for (let s = 1; s < L.length; s++) { const A = L[s - 1], B = L[s];
        for (let j = Math.max(0, Math.floor(Math.min(A[1], B[1]) - 3 - y0)); j <= Math.min(h - 1, Math.ceil(Math.max(A[1], B[1]) + 3 - y0)); j++)
          for (let i = Math.max(0, Math.floor(Math.min(A[0], B[0]) - 3 - x0)); i <= Math.min(w - 1, Math.ceil(Math.max(A[0], B[0]) + 3 - x0)); i++) {
            const k = j * w + i; if (a[k] && a[k] !== 5 && segD(x0 + i + 0.5, y0 + j + 0.5, A, B) < 2.8) a[k] = 6; } }
    }
    plan.R = R; plan.box = [x0, y0, x0 + w, y0 + h];
    return R;
  }
  function zone(plan, x, y) { const R = plan.R, i = Math.floor(x - R.x0), j = Math.floor(y - R.y0); return i < 0 || j < 0 || i >= R.w || j >= R.h ? 0 : R.a[j * R.w + i]; }
  function zoneBase(plan, x, y) { const R = plan.R, i = Math.floor(x - R.x0), j = Math.floor(y - R.y0); return i < 0 || j < 0 || i >= R.w || j >= R.h ? 0 : R.base[j * R.w + i]; }
  function solid(plan, x, y) { const z = zone(plan, x, y); return z === 2 || z === 4 ? 3 : z === 3 ? (plan.spec.ditch === 'wet' ? 2 : 3) : 0; }

  function plan(spec) {
    const t0 = performance.now();
    const p = spec.style === 'medieval' || spec.style === 'mixed' ? planMedieval(spec) : planVauban(spec);
    raster(p); p.ms = Math.round(performance.now() - t0);
    return p;
  }

  // ======================================================================================================
  // ---------- the 3D build ----------
  // ======================================================================================================
  // (round 5, owner 16 December 2026: «si a un lloc hi ha herba que es noti, no que sigui una capa verda») the earthworks
  // in the ground's own manner: every grass or earth triangle of the main mesh is cut into facets of at most SOFT[col].e
  // metres (an edge is split when it is longer, by its own length alone, so that two triangles sharing an edge cut it
  // alike and no crack opens), each facet takes its own shade of the colour (lighter, darker, yellower), and on grass
  // the points inside a triangle (never on its edges, which may meet masonry) are pushed out along its normal by up to
  // SOFT[col].a metres, so the parapets, ravelins, banks and glacis read as rounded, lumpy turf (9e_ref-fort-v5-*)
  const SOFT = {};
  for (const k of ['grass', 'grassD', 'grassL']) SOFT[COL[k]] = { e: 2.3, a: 0.28, v: 0.11, y: 0.7 };   // (17 December 2026) v 0.2 -> 0.11: the glacis read as a chequer
  SOFT[COL.glacis] = SOFT[COL.glacisL] = { e: 3.4, a: 0.05, v: 0.045, y: 0.35 };   // (17 December 2026) the glacis is a clean slope: hardly any facet shading (it read as a chequer)
  SOFT[COL.earthBank] = { e: 2.4, a: 0.12, v: 0.12, y: 0.5 };
  for (const k of ['earth', 'terre', 'terreD']) SOFT[COL[k]] = { e: 2.8, a: 0, v: 0.13, y: 0.3 };
  SOFT[COL.rockTop] = { e: 2.4, a: 0.15, v: 0.12, y: 0.5 };
  function builder(T3, soft) {
    const P = [], N = [], C = [];
    const cc = new Map(), colOf = h => { let c = cc.get(h); if (!c) cc.set(h, c = new T3.Color(h)); return c; };
    const shades = new Map();                                                       // 12 shades of each soft colour
    function shadeOf(col, S, h) {
      let L = shades.get(col);
      if (!L) { const b = colOf(col); L = []; for (let i = 0; i < 12; i++) { const u = (i * 0.618034) % 1, w = (i * 0.414214 + 0.3) % 1, k = 1 + (u - 0.5) * 2 * S.v, y = (w - 0.35) * S.y * 0.09;
        L.push(new T3.Color(Math.min(1, b.r * k + y), Math.min(1, b.g * k + y * 0.55), Math.max(0, b.b * k - y * 0.6))); } shades.set(col, L); }
      return L[Math.floor(h * 12) % 12];
    }
    function softTri(a, b, c, col, S, n, oe, depth) {
      const e = [[a, b], [b, c], [c, a]].map(([p, q]) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) > S.e);
      if (depth > 7 || (!e[0] && !e[1] && !e[2])) {
        const cx = (a[0] + b[0] + c[0]) / 3, cz = (a[2] + b[2] + c[2]) / 3;
        rawTri(a, b, c, shadeOf(col, S, hash(cx * 0.71, cz * 0.53)), null, 1); return;
      }
      const mid = (p, q, orig) => {
        const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]; if (orig || !S.a) return m;
        const d = S.a * hash(m[0] * 3.1 + m[1] * 0.37, m[2] * 2.7); return [m[0] + n[0] * d, m[1] + n[1] * d, m[2] + n[2] * d];
      };
      const m0 = e[0] && mid(a, b, oe[0]), m1 = e[1] && mid(b, c, oe[1]), m2 = e[2] && mid(c, a, oe[2]), d1 = depth + 1;
      const go = (p, q, r, o) => softTri(p, q, r, col, S, n, o, d1);
      const ns = e[0] + e[1] + e[2];
      if (ns === 3) { go(a, m0, m2, [oe[0], 0, oe[2]]); go(m0, b, m1, [oe[0], oe[1], 0]); go(m2, m1, c, [0, oe[1], oe[2]]); go(m0, m1, m2, [0, 0, 0]); return; }
      if (ns === 1) {
        if (e[0]) { go(a, m0, c, [oe[0], 0, oe[2]]); go(m0, b, c, [oe[0], oe[1], 0]); }
        else if (e[1]) { go(a, b, m1, [oe[0], oe[1], 0]); go(a, m1, c, [0, oe[1], oe[2]]); }
        else { go(a, b, m2, [oe[0], 0, oe[2]]); go(m2, b, c, [0, oe[1], oe[2]]); }
        return;
      }
      // two edges: the corner they share is cut off, the rest is a quad split along its shorter diagonal
      if (!e[2]) { go(m0, b, m1, [oe[0], oe[1], 0]); go(a, m0, m1, [oe[0], 0, 0]); go(a, m1, c, [0, oe[1], oe[2]]); }
      else if (!e[0]) { go(m1, c, m2, [oe[1], oe[2], 0]); go(a, b, m1, [oe[0], oe[1], 0]); go(a, m1, m2, [0, 0, oe[2]]); }
      else { go(a, m0, m2, [oe[0], 0, oe[2]]); go(m0, b, c, [oe[0], oe[1], 0]); go(m0, c, m2, [0, oe[2], 0]); }
    }
    function tri(a, b, c, col, hint, k = 1) {
      const S = soft && typeof col === 'string' && SOFT[col];
      if (!S) return rawTri(a, b, c, col, hint, k);
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz); if (l < 1e-9) return;
      nx /= l; ny /= l; nz /= l;
      if (hint && nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { const t = b; b = c; c = t; nx = -nx; ny = -ny; nz = -nz; }
      else if (!hint && ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
      softTri(a, b, c, col, S, [nx, ny, nz], [1, 1, 1], 0);
    }
    function rawTri(a, b, c, col, hint, k = 1) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz); if (l < 1e-9) return;
      nx /= l; ny /= l; nz /= l;
      if (window.FORT_DEBUG && !(a[1] + b[1] + c[1] === a[1] + b[1] + c[1])) { window.FORT_DEBUG.push(new Error().stack.split('\n').slice(1, 4).join(' | ')); return; }
      if (hint && nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { const t = b; b = c; c = t; nx = -nx; ny = -ny; nz = -nz; }
      const q = typeof col === 'string' ? colOf(col) : col;
      for (const p of [a, b, c]) { P.push(p[0], p[1], p[2]); N.push(nx, ny, nz); C.push(q.r * k, q.g * k, q.b * k); }
    }
    function quad(a, b, c, d, col, hint, k = 1) { tri(a, b, c, col, hint, k); tri(a, c, d, col, hint, k); }
    // the grass of the earthworks (round 3): the triangles drawn in a grass colour are kept for the tufts (tuftChunks)
    const GRASS = new Set([COL.grass, COL.grassD, COL.grassL, COL.glacis, COL.glacisL]), sink = [];
    function grassTri(a, b, c, col) { if (GRASS.has(col)) sink.push([a, b, c]); }
    function geo(g, x = 0, y = 0, z = 0, ry = 0, col = '#ffffff', k = 1) {       // a three geometry (non-indexed), turned about y and placed
      const G = g.index ? g.toNonIndexed() : g, p = G.attributes.position, q = typeof col === 'string' ? colOf(col) : col, cs = Math.cos(ry), sn = Math.sin(ry);
      for (let i = 0; i + 2 < p.count; i += 3) {
        const v = [0, 1, 2].map(o => { const X = p.getX(i + o), Y = p.getY(i + o), Z = p.getZ(i + o); return [x + X * cs + Z * sn, y + Y, z - X * sn + Z * cs]; });
        tri(v[0], v[1], v[2], q, null, k);
      }
    }
    function mesh(mat) {
      const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(C, 3));
      g.computeBoundingSphere(); const m = new T3.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m;
    }
    return { tri, quad, geo, mesh, colOf, grassTri, sink, get count() { return P.length / 9; } };
  }
  const UP = [0, 1, 0];
  const h3 = (p, y) => [p[0], y, p[1]];
  const outH = v => [v[0], 0, v[1]];

  // ---------- masonry: the stones of the walls (round 2, 9 December 2026) ----------
  // As houses3d.js does for the houses: every stone or brick is its own piece of vertex colour, and near the view it
  // stands out of the wall in relief. A wall is recorded as a patch (a plane between a straight top edge and a straight
  // foot), and the patches are laid in courses from the top (the cordon) down, so the courses stay level under the
  // cordon whatever the ditch's floor does. Two levels of detail:
  // - far: every stone a flat quad (bricks: runs of colour a course high) a hair in front of the mortar, merged into
  //   one mesh per fort, always drawn (about 2 triangles a stone);
  // - near: the stones in relief (a face standing out and four bevels, ten triangles; bricks two), built per chunk of
  //   the walls within MAS_NEAR metres of the view and dropped beyond MAS_NEAR + 50 (V3D_FORT.tick, a few ms a frame).
  // Dressed quoins (long and short in turn) on the convex corners, a waterline stain on a wet ditch's escarp.
  const MAS = {
    // (17 December 2026, owner: «les pedres son massa grans en comparació amb les cases») the stones at true scale:
    // courses of 0.25-0.31 m and stones of 0.48-1.0 m (a 5 m escarp has about eighteen courses; the reviewer of round 2 still read 0.3-0.38 m as too coarse), as the ashlar of
    // Longwy; q: the long and short quoins
    ashlar: { ch: [0.25, 0.31], len: [0.48, 1.0], gap: 0.045, d: [0.025, 0.07], bev: 0.045, jit: 0.015, vary: 0.06, q: [0.95, 0.55], far: { len: [0.9, 1.9] } },   // far: two stones a quad (only seen beyond 150 m)
    rustic: { ch: [0.42, 0.42], len: [0.8, 1.3], gap: 0.1, d: [0.08, 0.13], bev: 0.1, jit: 0.0, vary: 0.04, q: [1.1, 0.65] },
    // (18 December 2026) the buildings of the works (the powder magazines): a finer, flatter dressed stone, as the
    // villages' houses, with quoins that stand out a little only (qd: a quoin's extra relief, 0.08 m elsewhere)
    dressed: { ch: [0.24, 0.33], len: [0.42, 0.9], gap: 0.032, d: [0.014, 0.032], bev: 0.028, jit: 0.008, vary: 0.05, q: [0.72, 0.42], qd: 0.025 },
    rubbleS: { ch: [0.2, 0.32], len: [0.32, 0.7], gap: 0.04, d: [0.018, 0.04], bev: 0.035, jit: 0.025, vary: 0.08, q: [0.6, 0.35], qd: 0.02 },   // (18 December 2026) a garden wall's small rubble
    rubble: { ch: [0.26, 0.42], len: [0.4, 0.85], gap: 0.06, d: [0.04, 0.1], bev: 0.09, jit: 0.05, vary: 0.09, q: [0.9, 0.5] },
    brick: { ch: [0.19, 0.19], len: [0.56, 0.56], gap: 0.035, d: [0.02, 0.035], bev: 0, jit: 0, vary: 0.07, q: [1.45, 0.8] }
  };
  const PAL = {
    stone: { s: ['#b9ad93', '#ad9f84', '#c4b79c', '#a59779', '#b3a487', '#bfb08f'], m: '#8e846f', q: '#ded4b9' },   // (third round) the quoins lighter, so the salients read from afar
    bld: { s: ['#b9ad93', '#ad9f84', '#c4b79c', '#a59779', '#b3a487', '#bfb08f'], m: '#9d927c', q: '#d6cbb0' },   // (18 December 2026) the magazines: a paler mortar, the joints read as joints and not as gaps
    brick: { s: ['#9c6652', '#905d4a', '#a76f59', '#8a5a48', '#a06a55', '#ad7660'], m: '#b8a894',   // (round 6) a muted, rosier brick (v5 references)
      q: '#cdbf a2'.replace(' ', '') },
    med: { s: ['#aaa293', '#9d9586', '#b3ab9b', '#958d80', '#a29a88', '#8c857a'], m: '#7d776b', q: '#bdb5a3' }
  };
  let MAS_NEAR = 100, masBudget = 4;                                         // (17 December 2026) 150 -> 100: the stones at true scale (0.25-0.31 m courses) are three times as many, and their relief is not seen beyond
  const V3 = {
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
    len: a => Math.hypot(a[0], a[1], a[2]), nrm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
    crs: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
  };
  // a patch: the wall between a straight top line T0 -> T1 and a straight foot line F0 -> F1 (2D), at the heights
  // yT(x, y) and yF(x, y) (so it follows the ground as the wall does); out: the outward direction (2D); opts:
  // { q0, q1 (quoins at the start / end), wl (no stones below this height), stain (a waterline at wl), u0, seed }
  function wallPatch(list, kind, pal, T0, T1, F0, F1, yT, yF, out, o = {}) {
    const L = len(sub(T1, T0)); if (L < 0.3) return;
    const k = Math.max(1, Math.ceil(L / 14));                                    // pieces of at most 14 m: the near level is built and dropped by parts
    const e = nrm(sub(T1, T0));
    for (let i = 0; i < k; i++) {
      const t0 = i / k, t1 = (i + 1) / k;
      list.push({ kind, pal, T0: lerp(T0, T1, t0), T1: lerp(T0, T1, t1), F0: lerp(F0, F1, t0), F1: lerp(F0, F1, t1), yT, yF, out, e, L: L / k,
        q0: i === 0 && o.q0, q1: i === k - 1 && o.q1, wl: o.wl, stain: o.stain, u0: (o.u0 || 0) + L * t0, seed: ((o.seed || 1) * 31 + i * 7 + Math.round(T0[0] * 3 + T0[1] * 5)) >>> 0,
        holes: o.holes, uo: L * t0, cap: o.cap, noTufts: o.noTufts });
    }
  }
  // a point of a patch: u along the top line, s down the face from it, d out of it
  function patchAt(p) {
    return (u, s, d) => {
      const t = u / p.L, a = lerp(p.T0, p.T1, t), b = lerp(p.F0, p.F1, t), top = [a[0], p.yT(a[0], a[1]), a[1]], bot = [b[0], p.yF(b[0], b[1]), b[1]];
      const D = V3.sub(bot, top), dl = V3.len(D) || 1, n = V3.nrm(V3.crs([p.e[0], 0, p.e[1]], D)), sg = n[0] * p.out[0] + n[2] * p.out[1] < 0 ? -1 : 1;
      return V3.add(V3.add(top, V3.mul(D, Math.min(s, dl) / dl)), V3.mul(n, d * sg));
    };
  }
  function patchOk(p) {                                                         // a stone's foot (u, s): above the foot of the wall and the water
    return (u, s) => { const t = u / p.L, a = lerp(p.T0, p.T1, t), b = lerp(p.F0, p.F1, t), yt = p.yT(a[0], a[1]), yb = p.yF(b[0], b[1]), dl = Math.hypot(len(sub(b, a)), yt - yb);
      if (s > dl - 0.02) return false; return p.wl == null || yt + (yb - yt) * s / dl > p.wl - 0.25; };
  }
  const pN = p => [p.out[0], 0.15, p.out[1]];
  // lay a patch's courses; emit(c0, c1, c2, c3, col, d, rough, isQuoin) for each stone: c* are the (u, s) corners
  // (u along the top edge, s down the face from it), d its relief
  function layPatch(p, emit, far) {
    const M = far && MAS[p.kind].far ? Object.assign({}, MAS[p.kind], MAS[p.kind].far) : MAS[p.kind], r = (() => { let a = p.seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
    const L = p.L, depth = u => { const t = u / L, a = lerp(p.T0, p.T1, t), b = lerp(p.F0, p.F1, t); return Math.hypot(len(sub(b, a)), p.yT(a[0], a[1]) - p.yF(b[0], b[1])); };
    const brick = p.kind === 'brick', gap = M.gap;
    let s = 0, row = 0; const sMax = Math.max(depth(0), depth(L));
    while (s < sMax - 0.05) {
      const ch = brick ? M.ch[0] : M.ch[0] + (M.ch[1] - M.ch[0]) * r(), s0 = s, s1 = s + ch;
      // the quoins: long and short in turn, the other face of the corner the other way round
      let u = 0, uEnd = L;
      const blk = brick ? Math.floor(row / 3) : row, first = !brick || row % 3 === 0, qs1 = brick ? s0 + ch * 3 : s1;
      const qLen = par => (par ? M.q[0] : M.q[1]);
      const quoin = (a, b) => { if (first) emit(a, s0 + gap / 2, b, qs1 - gap / 2, p.pal.q, 0, true); };
      if (p.q0) { const q = qLen(blk % 2 === 0); quoin(0, q - gap / 2); u = q + gap / 2; }
      if (p.q1) { const q = qLen(blk % 2 === 1); quoin(L - q + gap / 2, L); uEnd = L - q - gap / 2; }
      if (brick) { const Lb = M.len[0], off = (row % 2) * Lb / 2; u = u - ((u + p.u0 + off) % Lb + Lb) % Lb; }
      else u -= r() * 0.3;
      const uS = p.q0 ? (qLen(blk % 2 === 0) + gap / 2) : 0;
      while (u < uEnd - 0.05) {
        const Ls = brick ? M.len[0] : M.len[0] + (M.len[1] - M.len[0]) * r();
        let a = Math.max(uS, u) + gap / 2, b = Math.min(uEnd, u + Ls) - gap / 2; u += Ls;
        if (b - a < 0.12) continue;
        emit(a, s0 + gap / 2, b, s1 - gap / 2, null, Math.floor(r() * p.pal.s.length), false, r);
      }
      s = s1; row++;
    }
  }
  // (18 December 2026) a stone left out of a patch: in one of its holes ([u0, u1, y0, y1]: u along the whole wall from
  // its start, y the height; a door, a vent) or above its cap (cap(x, z) -> the highest y there: a gable under its
  // raking coping, the stones stepped beneath it as a mason lays them)
  function blocked(p, at, a, b, s0, s1) {
    if (!p.holes) return false;
    const A = at(a, s0, 0), Bt = at(b, s0, 0);
    if (p.holes) { const ua = a + p.uo, ub = b + p.uo, y1 = Math.max(A[1], Bt[1]), y0 = Math.min(at(a, s1, 0)[1], at(b, s1, 0)[1]);
      for (const h of p.holes) if (ua < h[1] && ub > h[0] && y1 > h[2] && y0 < h[3]) return true; }
    return false;
  }
  // a stone [a, b] of a course whose top s0 is cut by a patch's cap: shortened to the part whose top stands under the
  // cap (the cap is straight or a ridge along a course: the lowest point found among five, then halved towards each
  // end); null when no part of it is under the cap or the rest is shorter than 0.12 m
  function capClip(p, at, a, b, s0) {
    const f = u => { const P3 = at(u, s0, 0); return P3[1] - p.cap(P3[0], P3[2]) - 0.02; };
    if (f(a) <= 0 && f(b) <= 0) return [a, b];
    let m = a, fm = 1e9; for (let k = 0; k <= 4; k++) { const u = a + (b - a) * k / 4, v = f(u); if (v < fm) { fm = v; m = u; } }
    if (fm > 0) return null;
    let a1 = a, b1 = b;
    if (f(a) > 0) { let lo = a, hi = m; for (let k = 0; k < 9; k++) { const md = (lo + hi) / 2; if (f(md) > 0) lo = md; else hi = md; } a1 = hi; }
    if (f(b) > 0) { let lo = m, hi = b; for (let k = 0; k < 9; k++) { const md = (lo + hi) / 2; if (f(md) > 0) hi = md; else lo = md; } b1 = lo; }
    return b1 - a1 < 0.12 ? null : [a1, b1];
  }
  // the far level of a list of patches into builder B: flat stones out of the mortar (the wall behind is the mortar)
  // (18 December 2026) an item with draw (near-only detail of a building: roof slabs, ironwork) is drawn by the near
  // chunk it falls in, never here
  function masonryFar(B, patches) {
    for (const p of patches) {
      if (p.draw) continue;
      const M = MAS[p.kind], L = p.L, at = patchAt(p), ok = patchOk(p), N = pN(p);
      if (p.kind === 'brick') {                                                    // bricks far away: runs of colour two courses high
        let s = 0, row = 0;
        while (row < 80) { const s0 = s, s1 = s + M.ch[0] * 2; if (!ok(L / 2, s0) && !ok(0.2, s0) && !ok(L - 0.2, s0)) break;
          for (let u = -hash(p.seed, row) * 2; u < L; u += 1.6 + hash(row, u) * 1.6) { const a = Math.max(0, u), b = Math.min(L, u + 1.6 + hash(u, row) * 1.4); if (b - a < 0.1 || !ok((a + b) / 2, s1)) continue;
            B.quad(at(a, s0, 0.03), at(b, s0, 0.03), at(b, s1, 0.03), at(a, s1, 0.03), p.pal.s[Math.floor(hash(row + p.seed % 97, u) * p.pal.s.length)], N, stainK(p, at, a, b, s1, 0.9 + hash(u, row + 1) * 0.12)); }
          s = s1; row++; }
        layPatch(Object.assign({}, p, { kind: 'brick' }), (a, s0, b, s1, qc, ci, isQ) => { if (isQ && ok((a + b) / 2, s1)) B.quad(at(a, s0, 0.05), at(b, s0, 0.05), at(b, s1, 0.05), at(a, s1, 0.05), qc, N); });
        continue;
      }
      layPatch(p, (a, s0, b, s1, qc, ci, isQ) => {
        if (p.cap) { const c = capClip(p, at, a, b, s0); if (!c) return; a = c[0]; b = c[1]; }
        if (!ok((a + b) / 2, s1) || blocked(p, at, a, b, s0, s1)) return;
        const col = weather(p, B.colOf(isQ ? qc : p.pal.s[ci]), a, b, s0, s1), k = isQ ? 1 : 0.92 + hash(a + p.seed % 97, s0) * 0.14;
        B.quad(at(a, s0, 0.03), at(b, s0, 0.03), at(b, s1, 0.03), at(a, s1, 0.03), col, N, stainK(p, at, a, b, s1, k));
      }, true);
    }
  }
  // the waterline: the stones just above the water darker and greener
  function stainK(p, at, a, b, s1, k) { if (!p.stain || p.wl == null) return k; const y = at((a + b) / 2, s1, 0)[1] - p.wl; return y < 0.9 ? k * (0.72 + 0.28 * Math.max(0, y) / 0.9) : k; }
  // (17 December 2026) the weathering of a dry wall: dark streaks run down from the cordon where the rain leaves it
  // (one column in four, 1-3.5 m long, greener at the top), and the rising damp darkens and greens the courses within
  // 0.9 m of the foot; it returns the stone's colour (a scratch colour, read at once by the builder) for a base colour
  const MOSS = [0.36, 0.42, 0.25], WX = { r: 0, g: 0, b: 0 };
  function weather(p, base, a, b, s0, s1) {
    if (p.wl != null || p.kind === 'brick') return base;
    const u = (a + b) / 2 + p.u0, col = Math.floor(u / 1.3), h = hash(col * 1.7 + (p.seed % 89), 3.3);
    let dk = 0.88 + 0.16 * hash(Math.floor(u / 4.5), p.seed % 53), ms = 0;                    // broad patches of a lighter or darker stone
    if (h > 0.62) { const Ls = 1.5 + hash(col, 9.1) * 3.5, t = s0 / Ls; if (t < 1) { dk *= 0.56 + 0.44 * t; ms = Math.max(ms, 0.5 * (1 - t)); } }   // (round 2 of the review) wider, darker streaks
    const t2 = p.L > 0 ? Math.min(1, (a + b) / 2 / p.L) : 0.5, A = lerp(p.T0, p.T1, t2), Bf = lerp(p.F0, p.F1, t2);
    const dl = Math.hypot(len(sub(Bf, A)), p.yT(A[0], A[1]) - p.yF(Bf[0], Bf[1])) - 0.3, f = dl - s1;
    if (f < 1.5) { const t = Math.max(0, f) / 1.5; dk *= 0.68 + 0.32 * t; ms = Math.max(ms, 0.5 * (1 - t)); }
    WX.r = (base.r * (1 - ms) + MOSS[0] * ms) * dk; WX.g = (base.g * (1 - ms) + MOSS[1] * ms) * dk; WX.b = (base.b * (1 - ms) + MOSS[2] * ms) * dk;
    return WX;
  }
  // the near level: stones in relief
  function masonryNear(B, patches) {
    for (const p of patches) {
      if (p.draw) { p.draw(B); continue; }
      const M = MAS[p.kind], at = patchAt(p), ok = patchOk(p), N = pN(p);
      layPatch(p, (a, s0, b, s1, qc, ci, isQ, r) => {
        if (p.cap) { const c = capClip(p, at, a, b, s0); if (!c) return; a = c[0]; b = c[1]; }
        if (!ok((a + b) / 2, s1) || blocked(p, at, a, b, s0, s1)) return;
        const w0 = weather(p, B.colOf(isQ ? qc : p.pal.s[ci]), a, b, s0, s1), base = w0 === WX ? { r: WX.r, g: WX.g, b: WX.b } : w0, k0 = stainK(p, at, a, b, s1, isQ ? 1 : 0.92 + hash(a + p.seed, s0) * 0.14);
        if (p.kind === 'brick') { const d = M.d[0] + hash(a, s0) * (M.d[1] - M.d[0]) + (isQ ? 0.03 : 0); B.quad(at(a, s0, d + 0.02), at(b, s0, d + 0.02), at(b, s1, d + 0.02), at(a, s1, d + 0.02), base, N, k0); return; }
        const rr = r || (() => hash(a * 3.1 + s0, b));
        let d = M.d[0] + rr() * (M.d[1] - M.d[0]); if (isQ) d += M.qd != null ? M.qd : 0.08; else if (rr() < 0.08) d += M.qd != null ? 0.02 : 0.07;          // now and then a stone stands out further
        const j = M.jit, bv = Math.min(M.bev, (b - a) * 0.3, (s1 - s0) * 0.3);
        const c = [[a + rr() * j, s0 + rr() * j], [b - rr() * j, s0 + rr() * j], [b - rr() * j, s1 - rr() * j], [a + rr() * j, s1 - rr() * j]];
        const mu = (a + b) / 2, ms = (s0 + s1) / 2, tu = (rr() - 0.5) * d * 0.5, ts = (rr() - 0.5) * d * 0.5;
        const q = c.map(([u, s]) => at(u, s, 0.04));
        const f = c.map(([u, s]) => { const iu = u + Math.sign(mu - u) * bv, is = s + Math.sign(ms - s) * bv * 0.8; return at(iu, is, 0.04 + d + (iu - mu) / (b - a) * tu + (is - ms) / (s1 - s0) * ts); });
        B.quad(f[0], f[1], f[2], f[3], base, N, k0);
        for (let i = 0; i < 4; i++) { const kk = (i + 1) % 4; B.quad(q[i], q[kk], f[kk], f[i], base, N, k0 * (i === 0 ? 1.06 : i === 2 ? 0.8 : 0.88)); }   // the top bevel lit, the lower one in shade
      });
    }
  }
  // the near chunks of every fort built so far: { c: [x, z], patches, parent, mesh }
  const CHUNKS = [];
  let lastScan = 0, mqueue = [], MSTATS = { near: 0, trisNear: 0, msNear: 0 };
  function chunkPatches(patches, parent, plan) {
    const by = new Map();
    for (const p of patches) { const m = lerp(p.T0, p.T1, 0.5), k = Math.floor(m[0] / 28) + ':' + Math.floor(m[1] / 28);
      let c = by.get(k); if (!c) by.set(k, c = { c: [0, 0], n: 0, patches: [], parent, plan, mesh: null }); c.patches.push(p); c.c[0] += m[0]; c.c[1] += m[1]; c.n++; }
    const out = []; for (const c of by.values()) { c.c = [c.c[0] / c.n, c.c[1] / c.n]; out.push(c); CHUNKS.push(c); }
    return out;
  }
  function nearOn(c, on) {
    const KIT = window.V3D_KIT, T3 = KIT && KIT.T3; if (!T3) return;
    if (on && !c.mesh) {
      const t0 = performance.now(), B = builder(T3); masonryNear(B, c.patches); c.mesh = B.mesh(c.parent.userData.mat || KIT.MAT); c.mesh.castShadow = false; c.mesh.name = 'fort-stones';
      c.parent.add(c.mesh); MSTATS.near++; MSTATS.trisNear += B.count; MSTATS.msNear += performance.now() - t0; c.tris = B.count;
    } else if (!on && c.mesh) { c.parent.remove(c.mesh); c.mesh.geometry.dispose(); c.mesh = null; MSTATS.near--; MSTATS.trisNear -= c.tris; }
  }
  // once a frame (web3d.js): the near stones within MAS_NEAR of the view, built a few at a time
  function tick(x, z) {
    const now = performance.now();
    if (now - lastScan > 400) {
      lastScan = now; mqueue = [];
      // (v4) the near stones follow Gràfics → pedres: off in Baixa (the far stones stay), as the tufts follow the grass
      const near = !window.V3D_GFX || V3D_GFX.get('stones') !== false ? MAS_NEAR : -1;
      for (let i = CHUNKS.length - 1; i >= 0; i--) { const c = CHUNKS[i];
        if (!c.parent.parent) { if (c.mesh) { c.mesh.geometry.dispose(); MSTATS.near--; MSTATS.trisNear -= c.tris; } CHUNKS.splice(i, 1); continue; }   // a fort no longer in the scene
        const d = Math.hypot(c.c[0] - x, c.c[1] - z); if (d < near && !c.mesh) mqueue.push([d, c]); else if ((near < 0 || d > near + 50) && c.mesh) nearOn(c, false); }
      const grass = !window.V3D_GFX || V3D_GFX.get('grass') !== false;
      for (let i = TCHUNKS.length - 1; i >= 0; i--) { const c = TCHUNKS[i];
        if (!c.parent.parent) { if (c.mesh) { c.mesh.geometry.dispose(); MSTATS.tufts--; MSTATS.trisTufts -= c.tris; } TCHUNKS.splice(i, 1); continue; }
        const d = Math.hypot(c.c[0] - x, c.c[1] - z); if (grass && d < TUFT_NEAR && !c.mesh) mqueue.push([d, c, 1]); else if ((!grass || d > TUFT_NEAR + 40) && c.mesh) tuftOn(c, false); }
      mqueue.sort((a, b) => a[0] - b[0]);
    }
    const t0 = performance.now();
    while (mqueue.length && performance.now() - t0 < masBudget) { const q = mqueue.shift(); if (q[2]) tuftOn(q[1], true); else nearOn(q[1], true); }
  }

  // ---------- the tufts of the earthworks (round 3, 9 December 2026) ----------
  // The game's own tufts (web3d.js buildClutter) stand on the painted ground at hgt(), so the raised earthworks (the
  // parapets, the terreplein, the ravelins, the covered way's crest, the glacis) were bare green slabs. Their grass
  // triangles (builder.grassTri) are sown here with clumps of blades like the game's (three blades, both faces, dark at
  // the foot and light at the tip), in chunks of 28 m built near the view only (TUFT_NEAR) by tick, as the near stones
  // are. They write no depth (as the game's tufts: the outline pass leaves them alone) and follow Gràfics → herba.
  let TUFT_NEAR = 120, TMAT = null; const TCHUNKS = [];
  function tuftChunks(tris, parent, seed) {
    let a = (seed * 2654435761) >>> 0; const rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const by = new Map(); let acc = 0;
    for (const [A, Bv, C] of tris) {
      const u = V3.sub(Bv, A), v = V3.sub(C, A), nn = V3.crs(u, v), l = V3.len(nn); if (l < 1e-6) continue;
      const ny = Math.abs(nn[1]) / l; if (ny < 0.55) continue;                   // not on the steep cheeks and slopes
      acc += l / 2 * 0.15;                                                       // clumps a square metre (each of 3 to 6 tufts)
      while (acc >= 1) { acc--;
        let r1 = rnd(), r2 = rnd(); if (r1 + r2 > 1) { r1 = 1 - r1; r2 = 1 - r2; }
        for (let k = 3 + Math.floor(rnd() * 4); k > 0; k--) {
          const s1 = r1 + (rnd() - 0.5) * 0.25, s2 = r2 + (rnd() - 0.5) * 0.25; if (s1 < 0 || s2 < 0 || s1 + s2 > 1) continue;
          const p = V3.add(A, V3.add(V3.mul(u, s1), V3.mul(v, s2))), key = Math.floor(p[0] / 28) + ':' + Math.floor(p[2] / 28);
          let c = by.get(key); if (!c) by.set(key, c = { c: [0, 0], n: 0, pts: [], parent, mesh: null });
          c.pts.push(p[0], p[1] - 0.02, p[2], 0.8 + rnd() * 0.75, rnd() * TAU, 0.85 + rnd() * 0.25); c.c[0] += p[0]; c.c[1] += p[2]; c.n++;
        }
      }
    }
    for (const c of by.values()) { c.c = [c.c[0] / c.n, c.c[1] / c.n]; TCHUNKS.push(c); }
    return by.size;
  }
  // (17 December 2026) weeds at the foot of the dry walls: clumps of taller blades every 0.5-1.5 m along each faced
  // patch's foot (not in water, not on brick), into the same tuft chunks (built near the view, with Gràfics → herba)
  // (24 December 2026: the masonry over a gate's arch says noTufts: its foot is in the air, and grass grew on the façades)
  function footTufts(patches, parent, seed) {
    let a = (seed * 2246822519) >>> 0; const rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const by = new Map();
    for (const p of patches) {
      if (p.draw || p.noTufts || p.wl != null || p.kind === 'brick') continue;
      { const M0 = lerp(p.T0, p.T1, 0.5), M1 = lerp(p.F0, p.F1, 0.5); if (p.yT(M0[0], M0[1]) - p.yF(M1[0], M1[1]) < 1.3) continue; }   // the parapet's revetment band stands on the cordon, not on the ground
      for (let u = rnd() * 0.8; u < p.L; u += 0.45 + rnd() * 1.1) {
        if (rnd() < 0.25) continue;
        const t = u / p.L, F = lerp(p.F0, p.F1, t), y = p.yF(F[0], F[1]) + 0.3, n = rnd() < 0.3 ? 5 + Math.floor(rnd() * 4) : 2 + Math.floor(rnd() * 3);
        for (let k = 0; k < n; k++) {
          const o = 0.12 + rnd() * 0.55, sv = (rnd() - 0.5) * 0.6, x = F[0] + p.out[0] * o + p.e[0] * sv, z = F[1] + p.out[1] * o + p.e[1] * sv, key = Math.floor(x / 28) + ':' + Math.floor(z / 28);
          let c = by.get(key); if (!c) by.set(key, c = { c: [0, 0], n: 0, pts: [], parent, mesh: null });
          c.pts.push(x, y - 0.03, z, 1.2 + rnd() * 1.4, rnd() * TAU, 0.75 + rnd() * 0.3); c.c[0] += x; c.c[1] += z; c.n++;
        }
      }
    }
    for (const c of by.values()) { c.c = [c.c[0] / c.n, c.c[1] / c.n]; TCHUNKS.push(c); }
    return by.size;
  }
  // (17 December 2026) the sward of a dry ditch: clumps on its lowered floor (the game's own tufts stand at hgt(), so
  // they are kept off the works and would float there), scattered by a 1.7 m jittered grid, thicker at the foot of the
  // counterscarp bank and the escarp where the mower does not reach; never on the bank itself (its slope) nor in a road
  function ditchTufts(plan, G, parent, seed, mat) {
    if (plan.kind !== 'vauban' || plan.spec.ditch === 'wet' || !plan.C || !plan.Mout) return 0;
    let a = (seed * 2246822519) >>> 0; const rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const fl = floorOf(plan, G), by = new Map(), C = plan.C, M = plan.Mout, st = 1.7;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of C) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    for (let gx = x0; gx < x1; gx += st) for (let gy = y0; gy < y1; gy += st) {
      const x = gx + rnd() * st, z = gy + rnd() * st;
      if (zone(plan, x, z) !== 3 || !inPoly(x, z, C) || inPoly(x, z, M)) continue;
      const dc = polyDist(x, z, C), dm = polyDist(x, z, M); if (dc < 5 || dm < 0.5) continue;   // the ground facets (4.6 m) that cross the counterscarp are not lowered whole
      if (rnd() > (dc < 6.2 || dm < 1.4 ? 0.5 : 0.14)) continue;
      const y = fl(x, z), n = 2 + Math.floor(rnd() * 4), key = Math.floor(x / 28) + ':' + Math.floor(z / 28);
      let c = by.get(key); if (!c) by.set(key, c = { c: [0, 0], n: 0, pts: [], parent, mesh: null });
      for (let k = 0; k < n; k++) { const xx = x + (rnd() - 0.5) * 0.8, zz = z + (rnd() - 0.5) * 0.8; c.pts.push(xx, fl(xx, zz) - 0.03, zz, 0.9 + rnd() * 1.2, rnd() * TAU, 0.72 + rnd() * 0.34); c.c[0] += xx; c.c[1] += zz; c.n++; }
    }
    // (third round) stones fallen from the escarp along its foot, and a few over the floor: one merged mesh, always drawn
    const T3 = window.V3D_KIT && V3D_KIT.T3;
    if (T3 && mat) {
      const R = builder(T3), rock = new T3.DodecahedronGeometry(1, 0), cols = ['#a89c82', '#968b74', '#b3a78c', '#8d8470'];
      for (let i = 0; i < M.length; i++) { const a = M[i], b = M[(i + 1) % M.length], L = len(sub(b, a)), e = nrm(sub(b, a)), o = [e[1], -e[0]];
        for (let u = rnd() * 3; u < L; u += 1.2 + rnd() * 3.2) {
          const off = 0.5 + Math.pow(rnd(), 2) * 3.2, p = add(add(a, mul(e, u)), mul(o, off)); let q = p;
          if (inPoly(q[0], q[1], M)) q = add(add(a, mul(e, u)), mul(o, -off));   // the outward side of this edge
          if (inPoly(q[0], q[1], M) || zone(plan, q[0], q[1]) !== 3 || polyDist(q[0], q[1], C) < 5) continue;
          const r = 0.12 + Math.pow(rnd(), 2) * 0.32, g = rock.clone(); g.scale(r * (1 + rnd() * 0.5), r * (0.55 + rnd() * 0.3), r);
          R.geo(g, q[0], fl(q[0], q[1]) + r * 0.25, q[1], rnd() * TAU, cols[Math.floor(rnd() * 4)], 0.9 + rnd() * 0.15);
        } }
      if (R.count) { const m = R.mesh(mat); m.name = 'fort-rubble'; m.castShadow = false; parent.add(m); }
    }
    for (const c of by.values()) { c.c = [c.c[0] / c.n, c.c[1] / c.n]; TCHUNKS.push(c); }
    return by.size;
  }
  function tuftOn(c, on) {
    const KIT = window.V3D_KIT, T3 = KIT && KIT.T3; if (!T3) return;
    if (on && !c.mesh) {
      if (!TMAT) { TMAT = KIT.MAT.clone(); TMAT.depthWrite = false; }
      const P = [], C = [], N = [], base = [0.27, 0.42, 0.15], tip = [0.5, 0.64, 0.27];
      for (let i = 0; i < c.pts.length; i += 6) {
        const x = c.pts[i], y = c.pts[i + 1], z = c.pts[i + 2], sc = c.pts[i + 3], r0 = c.pts[i + 4], k = c.pts[i + 5];
        for (let b = 0; b < 3; b++) {
          const ang = r0 + b * 2.09, ca = Math.cos(ang), sa = Math.sin(ang), h = (0.2 + 0.06 * ((b + i) % 3)) * sc, w = 0.06 * sc, lean = 0.1 * sc;
          const v0 = [x + 0.03 * ca - w * sa, y, z + 0.03 * sa + w * ca], v1 = [x + 0.03 * ca + w * sa, y, z + 0.03 * sa - w * ca], v2 = [x + (0.03 + lean) * ca, y + h, z + (0.03 + lean) * sa];
          for (const [p, q, r] of [[v0, v1, v2], [v1, v0, v2]]) { P.push(...p, ...q, ...r); C.push(base[0] * k, base[1] * k, base[2] * k, base[0] * k, base[1] * k, base[2] * k, tip[0] * k, tip[1] * k, tip[2] * k); N.push(0, 1, 0, 0, 1, 0, 0, 1, 0); }
        }
      }
      const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(C, 3)); g.computeBoundingSphere();
      c.mesh = new T3.Mesh(g, TMAT); c.mesh.castShadow = false; c.mesh.receiveShadow = true; c.mesh.renderOrder = 1; c.mesh.name = 'fort-tufts'; c.parent.add(c.mesh);
      c.tris = P.length / 9; MSTATS.tufts = (MSTATS.tufts || 0) + 1; MSTATS.trisTufts = (MSTATS.trisTufts || 0) + c.tris;
    } else if (!on && c.mesh) { c.parent.remove(c.mesh); c.mesh.geometry.dispose(); c.mesh = null; MSTATS.tufts--; MSTATS.trisTufts -= c.tris; }
  }

  // the moat's water (round 2): dark, still and greenish at every hour. The rivers' material (country.js, K.WATER)
  // rocks small triangles of its surface and takes a specular glint from them, which on a wide still ditch in a low sun
  // read as a white chequer; the moat has its own: no specular at all (Lambert), the colour of deep standing water, and
  // only a faint mirror of the painted sky at a grazing look (K.skyColor, the dome's own), never brighter than the sky.
  let MOAT = null;
  function moatMat(KIT, T3) {
    if (MOAT) return MOAT;
    const TSL = T3.TSL;
    if (TSL && T3.MeshLambertNodeMaterial && KIT.skyColor) {
      const { Fn, vec3, float, normalize, positionWorld, cameraPosition, reflect, dot, max, abs, pow, mix } = TSL;
      const m = new T3.MeshLambertNodeMaterial({ color: COL.moat });
      m.emissiveNode = Fn(() => {
        const up = vec3(0, 1, 0), v = normalize(positionWorld.sub(cameraPosition)), r = reflect(v, up), g = float(1).sub(max(dot(v.negate(), up), 0));
        const fres = mix(0.02, 0.3, pow(g, 4));
        return KIT.skyColor(normalize(vec3(r.x, abs(r.y), r.z))).mul(vec3(0.62, 0.74, 0.68)).mul(fres.mul(0.5));
      })();
      MOAT = m;
    } else MOAT = new T3.MeshLambertMaterial({ color: COL.moat });
    return MOAT;
  }
  function build(plan, opts = {}) {
    const KIT = window.V3D_KIT, T3 = KIT && KIT.T3; if (!T3) return null;
    const t0 = performance.now(), G = opts.hgt || plan.spec.ground || KIT.hgt, B = builder(T3, opts.soft !== false), W = builder(T3);
    const ctx = { plan, G, B, W, T3, KIT, sd: plan.spec.seed || 7, skin: [], extra: [] };
    if (plan.kind === 'vauban') buildVauban(ctx); else if (plan.castle) buildCastle(ctx); else buildMedieval(ctx);
    const group = new T3.Group(); group.name = 'fort';
    const mat = KIT.MAT; group.userData.mat = mat;
    if (B.count) group.add(B.mesh(mat));
    for (const o of ctx.extra) group.add(o);                                   // (round 6) the guard houses, built by houses3d
    // the masonry: the far stones merged with the fort, the near ones by chunks (tick)
    const tm = performance.now(), F = builder(T3); masonryFar(F, ctx.skin);
    if (F.count) { const fm = F.mesh(mat); fm.castShadow = false; fm.name = 'fort-far-stones'; group.add(fm); }
    const chunks = chunkPatches(ctx.skin, group, plan);
    if (opts.near === 'all') for (const c of chunks) nearOn(c, true);
    const t0t = TCHUNKS.length, ntc = tuftChunks(B.sink, group, ctx.sd + 101) + footTufts(ctx.skin, group, ctx.sd + 202) + ditchTufts(plan, G, group, ctx.sd + 303, mat);
    if (opts.near === 'all') for (const c of TCHUNKS.slice(t0t)) tuftOn(c, true);
    plan.masonry = { patches: ctx.skin.length, chunks: chunks.length, trisFar: F.count, msFar: Math.round(performance.now() - tm) };
    plan.masonry.tuftChunks = ntc; plan.masonry.tufts = TCHUNKS.slice(t0t).reduce((a, c) => a + c.pts.length / 6, 0);
    if (W.count) {
      // (owner, 10 December 2026: «l'aigua no es veu bé», a flat dark-green plate) the wet ditch takes the rivers' water
      // (country.js K.WATER_O: facets that rock, the sky and the banks mirrored), still and (round 6, after the v5 references) deep and dark green
      const useRiver = !!(KIT.WATER_O && KIT.waterGeo), wm = W.mesh(useRiver ? KIT.WATER_O : moatMat(KIT, T3));
      if (useRiver) { const g = wm.geometry, n = g.attributes.position.count; g.setAttribute('shore', new T3.Float32BufferAttribute(new Float32Array(n).fill(1), 1)); g.setAttribute('depth', new T3.Float32BufferAttribute(new Float32Array(n).fill(0.92), 1)); g.setAttribute('flow', new T3.Float32BufferAttribute(new Float32Array(n).fill(-1), 1)); g.setAttribute('foam', new T3.Float32BufferAttribute(new Float32Array(n), 1)); }
      wm.castShadow = false; wm.receiveShadow = true; wm.name = 'fort-water'; group.add(wm);
    }
    plan.built = { ms: Math.round(performance.now() - t0), tris: B.count + W.count + F.count };
    return group;
  }

  // the height of a ditch's floor (lowered ground) and of its water
  function floorOf(plan, G) {
    if (plan.spec.ditch === 'wet') {
      if (plan.Lw == null) { const pts = plan.kind === 'vauban' ? plan.C.concat(plan.Mout) : plan.Dout.concat(plan.Dn); let mn = 1e9; for (const p of pts) if (plan.wDist(p[0], p[1]) > 3) mn = Math.min(mn, G(p[0], p[1])); plan.Lw = (mn < 1e8 ? mn : G(plan.c[0], plan.c[1])) - 0.9; }
      return () => plan.Lw - 1.0;
    }
    const d = plan.P.depth; return (x, y) => G(x, y) - d;
  }

  // a strip along a closed polygon's edges between offset rows: rows = [{ P: polygon, h: (x, y, i, t) => height, col }]
  // (the quad between row k and k+1 takes row k's colour); stations on each edge at 'stations(i)' (t in 0..1); a quad
  // is left out where skip(x, y) holds at its centre
  // (round 5) more stations on a long edge, one every 'step' metres (2.2) where none stands within 0.9 m: the rows'
  // heights are taken from the ground (G) at the stations only, and between stations 40 m apart the works floated
  // above or sank under the faceted ground by up to half a metre, opening slits against the parts that follow it
  function densify(ts, L, step = 2.2) {
    if (!(L > step * 1.5)) return ts;
    const out = ts.slice(), base = ts.slice().sort((a, b) => a - b);
    for (let u = step; u < L - step * 0.4; u += step) { const t = u / L; let near = false; for (const q of base) if (Math.abs(q - t) * L < 0.9) { near = true; break; } if (!near) out.push(t); }
    return out.sort((a, b) => a - b);
  }
  function strip(B, rows, opts) {
    const n = rows[0].P.length;
    for (let i = 0; i < n; i++) {
      if (opts.edge && !opts.edge(i)) continue;
      const ts = densify(opts.stations ? opts.stations(i) : [0, 1], len(sub(rows[0].P[(i + 1) % n], rows[0].P[i])), opts.step);
      for (let s = 1; s < ts.length; s++) {
        const t0 = ts[s - 1], t1 = ts[s]; if (t1 - t0 < 1e-5) continue;
        const pts = rows.map(r => { const a = r.P[i], b = r.P[(i + 1) % n]; const p0 = lerp(a, b, t0), p1 = lerp(a, b, t1); return [p0, p1]; });
        const cm = lerp(pts[0][0], pts[0][1], 0.5); if (opts.skip && opts.skip(cm[0], cm[1], i, (t0 + t1) / 2)) continue;
        for (let k = 0; k + 1 < rows.length; k++) {
          const r0 = rows[k], r1 = rows[k + 1], [a0, a1] = pts[k], [b0, b1] = pts[k + 1];
          const A0 = h3(a0, r0.h(a0[0], a0[1], i, t0)), A1 = h3(a1, r0.h(a1[0], a1[1], i, t1)), B1 = h3(b1, r1.h(b1[0], b1[1], i, t1)), B0 = h3(b0, r1.h(b0[0], b0[1], i, t0));
          const col = typeof r0.col === 'function' ? r0.col(i, t0, t1, k) : r0.col;
          const hint = r0.hint ? r0.hint(i) : UP;
          B.quad(A0, A1, B1, B0, col, hint);
          if (opts.tufts) { B.grassTri(A0, A1, B1, col); B.grassTri(A0, B1, B0, col); }
        }
      }
    }
  }
  const outNormal = (P, i) => { const a = P[i], b = P[(i + 1) % P.length], e = nrm(sub(b, a)), s = Math.sign(area(P)) || 1; return [e[1] * s, -e[0] * s]; };

  // the gate zones (a gatehouse's width, near the gate): skip(x, y) for the strips along the main line
  function gateSkip(plan, half, back = 16, front = 8) {
    return (x, y) => plan.gates.some(g => { const v = [x - g.p[0], y - g.p[1]], q = perp(g.d), u = dot(v, g.d); return Math.abs(dot(v, q)) < half && u > -back && u < front; });
  }
  // the runs of a road through a fort: samples every 0.5 m from the gate inwards and outwards, each with its zone
  function roadRun(plan, g, from, to) {
    const L = plan.roads[g.road], out = []; let s0 = 0; const cum = [0];
    for (let i = 1; i < L.length; i++) { s0 += len(sub(L[i], L[i - 1])); cum.push(s0); }
    const at = s => { s = Math.max(0, Math.min(s0, s)); let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const t = (s - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1); return lerp(L[i - 1], L[i], t); };
    for (let k = from; k <= to; k += 0.5) { const s = g.s + k * g.sign; if (s < 0 || s > s0) continue; const p = at(s); out.push({ k, p, z: zoneBase(plan, p[0], p[1]) }); }
    return out;
  }

  // ---------- Vauban ----------
  function buildVauban(ctx) {
    const { plan, G, B, W, T3 } = ctx, P = plan.P, c = plan.c, M = plan.M, n = M.length, brick = plan.spec.stone === 'brick', earthen = plan.spec.finish === 'earth';
    const floor = floorOf(plan, G), wet = plan.spec.ditch === 'wet';
    const masonry = brick ? COL.brick : COL.stone, pal = brick ? PAL.brick : PAL.stone;
    const Hc = P.Hc, Ht = P.Ht;
    const gHalf = P.gateW / 2;
    const skipG = gateSkip(plan, gHalf);
    const sd = ctx.sd;
    // stations along each edge of M: the ends, a block every 2.2 m (jittered), the gates' edges
    const edgeLen = i => len(sub(M[(i + 1) % n], M[i]));
    const cutTs = (A, Bp) => { const ts = []; for (const g of plan.gates) { const q = perp(g.d), e = sub(Bp, A); for (const sgn of [-1, 1]) { const den = dot(q, e); if (Math.abs(den) < 1e-9) continue; const t = (sgn * gHalf - dot(q, sub(A, g.p))) / den; if (t > 0 && t < 1) ts.push(t); } } return ts; };
    const stationsM = (i, step = 2.2) => { const L = edgeLen(i), ts = [0, 1]; for (let u = step * (0.6 + 0.4 * hash(sd + i, 1)); u < L - 0.6; u += step * (0.8 + 0.4 * hash(i, u))) ts.push(u / L); ts.push(...cutTs(M[i], M[(i + 1) % n])); return ts.sort((a, b) => a - b); };
    // convex corners of M (salients and shoulders) get quoins
    const convex = M.map((p, i) => { const a = M[(i - 1 + n) % n], b = M[(i + 1) % n]; return crs(sub(p, a), sub(b, p)) * Math.sign(area(M)) > 0; });

    // 1. the escarp: battered masonry in courses, quoins at the convex corners, from the ditch's floor to the cordon
    const bands = [0, 0.3, 0.62, 1];
    for (let i = 0; i < n; i++) {
      const a = M[i], b = M[(i + 1) % n], a2 = plan.Mout[i], b2 = plan.Mout[(i + 1) % n], L = edgeLen(i), ts = stationsM(i), on = outNormal(M, i), hint = [on[0], 0.3, on[1]];
      for (let s = 1; s < ts.length; s++) {
        const t0 = ts[s - 1], t1 = ts[s], tm = (t0 + t1) / 2, pm = lerp(a, b, tm); if (skipG(pm[0], pm[1])) continue;
        for (let k = 1; k < bands.length; k++) {
          const v0 = bands[k - 1], v1 = bands[k];
          const pt = (t, v) => { const top = lerp(a, b, t), bot = lerp(a2, b2, t), xy = lerp(bot, top, v), yb = floor(bot[0], bot[1]) - 0.3, yt = G(top[0], top[1]) + Hc; return [xy[0], yb + (yt - yb) * v, xy[1]]; };
          const near0 = tm * L < 1.4 && convex[i], near1 = (1 - tm) * L < 1.4 && convex[(i + 1) % n];
          const col = earthen ? (k === 3 ? COL.grassD : COL.earthBank) : pal.m;     // the mortar: the stones are laid on it (masonryFar / masonryNear)
          B.quad(pt(t0, v0), pt(t1, v0), pt(t1, v1), pt(t0, v1), col, hint, earthen ? 0.94 + hash(i + s * 3, k) * 0.1 : 1);
        }
      }
      // the escarp's stones, between the gates' cuts
      if (!earthen) { const cs = [0, ...cutTs(a, b), 1].sort((x, y) => x - y);
        for (let s = 1; s < cs.length; s++) { const t0 = cs[s - 1], t1 = cs[s], pm = lerp(a, b, (t0 + t1) / 2); if (t1 - t0 < 1e-4 || skipG(pm[0], pm[1])) continue;
          wallPatch(ctx.skin, brick ? 'brick' : 'ashlar', pal, lerp(a, b, t0), lerp(a, b, t1), lerp(a2, b2, t0), lerp(a2, b2, t1), (x, y) => G(x, y) + Hc - 0.24, (x, y) => floor(x, y) - 0.3, on,
            { q0: t0 === 0 && convex[i], q1: t1 === 1 && convex[(i + 1) % n], wl: wet ? plan.Lw : null, stain: wet, seed: sd * 13 + i, u0: t0 * L }); } }
    }
    // 2. the cordon (a round moulding of light stone) and 3. the parapet of earth, with its embrasures
    const embr = []; for (let i = 0; i < n; i++) { const t = plan.edgeType(i), L = edgeLen(i); if (t === 'flank') embr.push([i, L > 9 ? [0.3, 0.7] : [0.5]]); else if (t === 'face') embr.push([i, L > 26 ? [0.26, 0.5, 0.74] : L > 12 ? [0.32, 0.64] : [0.5]]); else if (t === 'curtain' && L > 30) embr.push([i, [0.3, 0.7]]); }
    const embAt = new Map(embr.map(([i, ts]) => [i, ts]));
    // (round 3) the cordon is a fat round moulding (a half torus, 0.45 m high, 0.24 m proud); above it the escarp goes
    // on as the parapet's revetment (0.7 m of the same masonry, upright) under a stone tablette, and only then the
    // earth parapet begins (reference: 9e_ref-fort-wall-detail)
    const PAR = earthen ? P.parapetEarth : P.parapet;
    if (!earthen) {
      const cutSt = i => [0, ...cutTs(M[i], M[(i + 1) % n]), 1].sort((a, b) => a - b), oN = (i, y) => { const o = outNormal(M, i); return [o[0], y, o[1]]; };
      const prof = [[0, -0.25, -0.9], [0.1, -0.2, -0.6], [0.2, -0.1, -0.2], [0.245, 0.02, 0.2], [0.2, 0.13, 0.6], [0.1, 0.19, 0.95], [-0.08, 0.2]];
      strip(B, prof.map(([o, h, ny]) => ({ P: o ? offsetPoly(M, o) : M, h: (x, y) => G(x, y) + Hc + h, col: COL.cordon, hint: i => oN(i, ny) })), { stations: cutSt, skip: skipG });
      const Mb = offsetPoly(M, -0.08), Mt = offsetPoly(M, 0.05), Mi = offsetPoly(M, -0.32);
      strip(B, [{ P: Mb, h: (x, y) => G(x, y) + Hc + 0.12, col: pal.m, hint: i => oN(i, 0) }, { P: Mb, h: (x, y) => G(x, y) + Hc + P.band }], { stations: cutSt, skip: skipG });
      strip(B, [{ P: Mb, h: (x, y) => G(x, y) + Hc + P.band, col: COL.cordon, hint: i => oN(i, -0.8) }, { P: Mt, h: (x, y) => G(x, y) + Hc + P.band + 0.02, col: COL.cordon, hint: i => oN(i, 0) },
        { P: Mt, h: (x, y) => G(x, y) + Hc + P.band + 0.15, col: COL.cordon, hint: i => oN(i, 0.9) }, { P: Mi, h: (x, y) => G(x, y) + Hc + P.band + 0.2 }], { stations: cutSt, skip: skipG });
      for (let i = 0; i < n; i++) {                                                // the revetment's stones, cut at the gates
        const a = Mb[i], b = Mb[(i + 1) % n], on = outNormal(M, i), cs = [0, ...cutTs(M[i], M[(i + 1) % n]), 1].sort((x, y) => x - y), L = len(sub(b, a));
        for (let s = 1; s < cs.length; s++) { const t0 = cs[s - 1], t1 = cs[s], pm = lerp(a, b, (t0 + t1) / 2); if (t1 - t0 < 1e-4 || skipG(pm[0], pm[1])) continue;
          wallPatch(ctx.skin, brick ? 'brick' : 'ashlar', pal, lerp(a, b, t0), lerp(a, b, t1), lerp(a, b, t0), lerp(a, b, t1), (x, y) => G(x, y) + Hc + P.band - 0.02, (x, y) => G(x, y) + Hc + 0.12, on,
            { q0: t0 === 0 && convex[i], q1: t1 === 1 && convex[(i + 1) % n], seed: sd * 29 + i, u0: t0 * L }); }
      }
    }
    const rowsP = PAR.map(([o, dh, kind]) => ({ P: o ? offsetPoly(M, o) : M, dh, kind }));
    const PCOL = { cor: COL.grassD, pc0: COL.grassD, pex: COL.grass, pc1: COL.grassL, pc2: COL.grass, ptop: COL.grassL, pc3: COL.grass, pin: COL.grassD, ban: COL.earth, ter: COL.grass };
    // the embrasures (round 3): splayed, narrow at the inner crest (0.8 m each side of the axis) and wide at the mouth
    // (1.45 m), their sole above the tablette; the quads between the rows' stations make the sloped cheeks
    const HWE = earthen ? { pc0: 0.77, pex: 0.77, pc1: 0.77, pc2: 0.77, ptop: 0.77, pin: 0.77 } : { pex: 1.6, pc1: 1.45, pc2: 1.25, ptop: 1.05, pc3: 0.9, pin: 0.8 };
    const low = earthen ? { pc0: Ht + 0.15 - Hc, pex: Ht + 0.15 - Hc, pc1: Ht + 0.15 - Hc, pc2: Ht + 0.15 - Hc, ptop: Ht + 0.15 - Hc, pin: 0.55 } : { pex: P.band + 0.3, pc1: P.band + 0.28, pc2: P.band + 0.26, ptop: P.band + 0.24, pc3: P.band + 0.23, pin: P.band + 0.22 };
    const embD = earthen ? [0.75, 1.35] : [0.8, 1.05, 1.3, 1.6, 1.85, 2.2];
    const embT = i => { const e = embAt.get(i); if (!e) return []; const L = edgeLen(i), out = []; for (const t of e) for (const d of embD) out.push(t - d / L, t + d / L); return out; };
    const isLow = (i, t, kind) => { const e = embAt.get(i); if (!e || HWE[kind] == null) return false; const L = edgeLen(i); return e.some(te => Math.abs(t - te) * L < HWE[kind] + 0.02); };
    for (let k = 0; k + 1 < rowsP.length; k++) {
      const r0 = rowsP[k], r1 = rowsP[k + 1];
      strip(B, [{ P: r0.P, h: (x, y, i, t) => G(x, y) + Hc + (isLow(i, t, r0.kind) ? low[r0.kind] : r0.dh), col: (i, t0, t1) => PCOL[r0.kind], hint: () => UP },
        { P: r1.P, h: (x, y, i, t) => G(x, y) + Hc + (isLow(i, t, r1.kind) ? low[r1.kind] : r1.dh) }],
        { stations: i => [0, 1, ...embT(i), ...cutTs(M[i], M[(i + 1) % n])].filter(t => t >= 0 && t <= 1).sort((a, b) => a - b), skip: skipG, tufts: true });
    }
    // the guns behind the embrasures
    const IN4 = rowsP[rowsP.length - 1].P;
    for (const [i, ts] of embr) for (const t of ts) {
      const a = IN4[i], b = IN4[(i + 1) % n], p = lerp(a, b, t), on = outNormal(M, i), q = sub(p, mul(on, 1.0)); if (skipG(q[0], q[1])) continue;
      if (hash(sd + i, t * 10) < 0.35) continue;
      (ctx.guns || (ctx.guns = [])).push({ q, on, i, t });                       // (round 6) drawn after the bastions' buildings, which they make way for
    }
    // (18 December 2026) the guns as guns: a carriage with its trucks on a platform of sleepers and planks, the shot
    // beside some, the rammer and sponge leant against the parapet, gabions or a water barrel at the platform's side
    const Gt = (x, y) => G(x, y) + Ht, free = (pt, r) => !(ctx.props || []).some(o => len(sub(o, pt)) < r + 1.2) && !(ctx.blocks || []).some(([p, e, w, d]) => { const v = sub(pt, p); return Math.abs(dot(v, e)) < w / 2 + r && Math.abs(dot(v, perp(e))) < d / 2 + r; })
      && !(plan.spec.keep || []).some(k => Math.hypot(pt[0] - k[0], pt[1] - k[1]) < k[2] + r + 1.5)
      && !plan.gates.some(g => { const v = sub(pt, g.p); return Math.abs(dot(v, perp(g.d))) < P.passHW + r + 1.5 && dot(v, g.d) > -42 && dot(v, g.d) < 8; });
    const drawGuns = () => { const shown = []; for (const { q, on, i, t } of ctx.guns || []) {
      if ((ctx.blocks || []).some(([p, e, w, d, mg = 3.2]) => { const v = sub(q, p); return Math.abs(dot(v, e)) < w / 2 + mg && Math.abs(dot(v, perp(e))) < d / 2 + mg; })) continue;
      if (shown.some(o => len(sub(o, q)) < 3.6)) continue; shown.push(q);
      const r = hash(i, t), y0 = Gt(q[0], q[1]), at = (u, v) => add(add(q, mul(on, u)), mul(perp(on), v));
      platform(B, q, on, y0, r);
      cannon(B, T3, q, Math.atan2(on[1], on[0]), y0 + 0.12, hash(t * 3, i * 5));
      const side = hash(i * 3, t) < 0.5 ? 1 : -1;
      if (hash(t * 7, i) < 0.55) shotPile(B, T3, at(-1.75, side * 1.05), y0 + 0.13, Math.atan2(on[1], on[0]));
      if (hash(i, t * 11) < 0.6) { const A = at(-0.35, -side * 1.32), Z = at(1.75, -side * 1.6); rammer(B, T3, [A[0], y0 + 0.16, A[1]], [Z[0], y0 + 1.05, Z[1]]); }
      const pr = hash(i * 13, t * 3);
      if (pr < 0.3) { for (let k = 0; k < 3; k++) { const g = at(0.35 - k * 0.74, side * 2.05); if (free(g, 0.4) && !shown.some(o => len(sub(o, g)) < 1.9)) gabion(B, T3, g, Gt(g[0], g[1]) - 0.05, hash(k, i)); } }
      else if (pr < 0.55) { const g = at(-1.2, -side * 1.95); if (free(g, 0.3)) barrel(B, T3, g, Gt(g[0], g[1]) - 0.03, hash(i, t + 2)); }
    } plan.gunPts = shown.map(q => q.map(v => +v.toFixed(1))); };
    // 4. the terreplein, front by front, cut at the gates
    const parBack = rowsP[rowsP.length - 1].P, nF = plan.F.length, TP = [];
    for (let j = 0; j < nF; j++) {
      const k0 = j * 5, poly = [plan.inTer[j]]; for (let q = 0; q <= 5; q++) poly.push(parBack[(k0 + q) % n]); poly.push(plan.inTer[(j + 1) % nF]);
      let parts = [poly];
      for (const g of plan.gates) {
        const q = perp(g.d), next = [];
        for (const pg of parts) {
          const mid = clipHalf(clipHalf(pg, q, dot(q, g.p) + P.passHW), mul(q, -1), -(dot(q, g.p) - P.passHW));
          if (mid.length < 3 || Math.abs(area(mid)) < 0.3) { next.push(pg); continue; }
          const cm = centroid(mid), u = dot(sub(cm, g.p), g.d); if (u < -30 || u > 8) { next.push(pg); continue; }
          const L = clipHalf(pg, q, dot(q, g.p) - P.passHW), R = clipHalf(pg, mul(q, -1), -(dot(q, g.p) + P.passHW));
          if (L.length > 2) next.push(L); if (R.length > 2) next.push(R);
        }
        parts = next;
      }
      // (v4) the terreplein in trodden earth, as in the concept art: the guns, platforms and magazines stand on it
      // (third round, the reviewer: «untextured tan slab») grass, with the trodden earth kept to the gun way behind the
      // parapet (4.5 m)
      for (const pg of parts) TP.push(pg);
    }
    // (18 December 2026) the terreplein is drawn after the bastions' buildings: their paths of trodden earth (ctx.paths,
    // polylines with a half width) are cut into its mesh, their edges laid as points of the triangulation
    const onPath = (x, y) => (ctx.paths || []).some(([L, hw]) => { for (let k = 1; k < L.length; k++) if (segD(x, y, L[k - 1], L[k]) < hw) return true; return false; });
    const terCol = (x, y) => { if (onPath(x, y)) return COL.terre; if (polyDist(x, y, parBack) < 4.5 + hash(Math.round(x), Math.round(y)) * 1.2) return COL.terre; return COL.grassD; };
    const drawTer = () => { const extra = [];
      for (const [L, hw] of ctx.paths || []) for (let k = 1; k < L.length; k++) { const a = L[k - 1], b = L[k], d = nrm(sub(b, a)), n2 = perp(d), Ls = len(sub(b, a));
        for (let u = 0; u <= Ls; u += 1.1) { const m = add(a, mul(d, u)); for (const sg of [-1, 1]) extra.push(add(m, mul(n2, sg * (hw + (hash(m[0], m[1] + sg) - 0.5) * 0.25)))); } }
      for (const pg of TP) fan(B, T3, pg, (x, y) => G(x, y) + Hc + PAR[PAR.length - 1][1], terCol, UP, extra, onPath); };
    // 5. the inner talus (grass), cut at the gates
    const passSkip = (x, y) => plan.gates.some(g => { const v = [x - g.p[0], y - g.p[1]]; return Math.abs(dot(v, perp(g.d))) < P.passHW && dot(v, g.d) > -30 && dot(v, g.d) < 2; });
    const passTs = (A, Bp) => { const ts = []; for (const g of plan.gates) { const q = perp(g.d), e = sub(Bp, A); for (const sgn of [-1, 1]) { const den = dot(q, e); if (Math.abs(den) < 1e-9) continue; const t = (sgn * P.passHW - dot(q, sub(A, g.p))) / den; if (t > 0 && t < 1) ts.push(t); } } return ts; };
    // (v4) the ramps up the inner rampart: one on each curtain's inner talus that no gate passes, climbing along it from
    // the rue du rempart to the terreplein (a sloped band of earth in place of the talus there, a low stone wall on its
    // town side); within the talus' own band, so that the rue du rempart and the town stay as they were
    const RAMPS = [], RL = 12.5;
    for (let j = 0; j < nF; j++) {
      const a = plan.inTer[j], b = plan.inTer[(j + 1) % nF], L = len(sub(b, a)); if (L < RL + 10) continue;
      const tm = 0.5 + (hash(sd, j) - 0.5) * 0.3, t0 = tm - RL / 2 / L, t1 = tm + RL / 2 / L;
      if (plan.gates.some(g => { for (const t of [t0, tm, t1]) { const p = lerp(a, b, t); if (Math.abs(dot(sub(p, g.p), perp(g.d))) < P.passHW + 7 && dot(sub(p, g.p), g.d) > -40) return true; } return false; })) continue;
      RAMPS.push({ j, t0, t1, up: hash(j, sd) < 0.5 ? 1 : -1 });
    }
    const inRamp = (i, t) => RAMPS.some(r => r.j === i && t > r.t0 && t < r.t1);
    strip(B, [{ P: plan.inTer, h: (x, y) => G(x, y) + Ht, col: COL.grassD }, { P: plan.inToe, h: (x, y) => G(x, y) - 0.3 }],
      { stations: i => [0, 1, ...passTs(plan.inTer[i], plan.inTer[(i + 1) % nF]), ...RAMPS.filter(r => r.j === i).flatMap(r => [r.t0, r.t1])].sort((a, b) => a - b),
        skip: (x, y, i, t) => passSkip(x, y) || inRamp(i, t), tufts: true });
    for (const r of RAMPS) ramp(ctx, plan.inTer[r.j], plan.inTer[(r.j + 1) % nF], plan.inToe[r.j], plan.inToe[(r.j + 1) % nF], r.t0, r.t1, r.up, Ht);
    // (v4) the bastions' buildings on the terreplein: a powder magazine, barracks or a store in each bastion's gorge
    bastionBuildings(ctx, TP, parBack, brick);
    drawGuns();
    drawTer();
    // 6. the gates: the passage's retaining walls, the gatehouse, the bridge
    for (const g of plan.gates) gateVauban(ctx, g);
    // 7. échauguettes on the salients
    if (!earthen) for (let j = 0; j < nF; j++) {
      const S = M[j * 5]; if (plan.gates.some(g => len(sub(g.p, S)) < 10)) continue;
      const a = M[(j * 5 - 1 + n) % n], b = M[j * 5 + 1], bis = nrm(add(nrm(sub(S, a)), nrm(sub(S, b)))), p = add(S, mul(bis, 0.25)), y = G(S[0], S[1]) + Hc;
      // a corbel of three rings, the hexagonal box with its slits, a cornice, a stone dome and its finial (reference:
      // 9e_ref-fort-bastion-close); in a brick fort the box is brick between stone quoins
      const qc = PAL.stone.q, bx = brick ? PAL.brick.s[0] : PAL.stone.s[2];
      B.geo(new T3.CylinderGeometry(0.42, 0.16, 0.5, 6), p[0], y - 1.05, p[1], 0, qc);
      B.geo(new T3.CylinderGeometry(0.62, 0.42, 0.35, 6), p[0], y - 0.62, p[1], 0, qc);
      B.geo(new T3.CylinderGeometry(0.8, 0.62, 0.32, 6), p[0], y - 0.28, p[1], 0, qc);
      B.geo(new T3.CylinderGeometry(0.74, 0.74, 2.0, 6), p[0], y + 0.88, p[1], 0, bx);
      for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, cq = [p[0] + Math.sin(a) * 0.74, p[1] + Math.cos(a) * 0.74];   // the box's corners in dressed stone
        B.geo(new T3.BoxGeometry(0.16, 2.0, 0.16), cq[0], y + 0.88, cq[1], a, qc); }
      B.geo(new T3.CylinderGeometry(0.9, 0.8, 0.18, 6), p[0], y + 1.97, p[1], 0, qc);
      const dome = new T3.SphereGeometry(0.82, 6, 3, 0, TAU, 0, Math.PI / 2); dome.scale(1, 1.15, 1);
      B.geo(dome, p[0], y + 2.06, p[1], 0, brick ? COL.slate : qc);
      B.geo(new T3.CylinderGeometry(0.06, 0.12, 0.42, 5), p[0], y + 3.15, p[1], 0, qc);
      B.geo(new T3.SphereGeometry(0.11, 5, 3), p[0], y + 3.42, p[1], 0, qc);
      for (const a of [0, 1.05, -1.05]) { const dr = [Math.cos(Math.atan2(bis[1], bis[0]) + a), Math.sin(Math.atan2(bis[1], bis[0]) + a)];   // the slits, out and to the sides
        B.geo(new T3.BoxGeometry(0.06, 0.62, 0.13), p[0] + dr[0] * 0.75, y + 1.0, p[1] + dr[1] * 0.75, -Math.atan2(dr[1], dr[0]), '#2e2924'); }
    }
    // 8. the ravelins
    plan.ravelins.forEach((rv, k) => ravelin(ctx, rv, plan.Rout[k], floor, masonry));
    // 9. the counterscarp (masonry from the floor to the covered way), 10. the covered way, 11. the glacis
    const C = plan.C, nc = C.length, cwSkip = cutSkipOuter(plan, 3.4, C);
    const cTs = i => [0, 1, ...cutTsLine(plan, C[i], C[(i + 1) % nc], 3.4)].sort((a, b) => a - b);
    const dryEdge = i => !(plan.wetC[i] && plan.wetC[(i + 1) % nc]);
    // (v4) the counterscarp is a bank of grass falling to the ditch (the concept art), a band of bare earth at its foot
    // (spec.counterscarp 'masonry' keeps round 3's revetment in courses); an earthen fort keeps its plain bank
    if (!earthen && plan.spec.counterscarp !== 'masonry') {
      const C1 = offsetPoly(C, -1.1), C2 = offsetPoly(C, -2.7), hm = (x, y) => { const f = floor(x, y), g = G(x, y) + 0.12; return f + (g - f) * 0.62; };
      const hint = i => { const o = outNormal(C, i); return [-o[0], 0.75, -o[1]]; };
      strip(B, [{ P: C2, h: (x, y) => floor(x, y) - 0.3, col: COL.earthBank, hint }, { P: C1, h: hm, col: COL.grassD, hint }, { P: C, h: (x, y) => G(x, y) + 0.12 }], { stations: cTs, skip: cwSkip, edge: dryEdge, tufts: true });
      // its ends at the road cuts: an earth face from the ditch's floor to the bank, square to the road
      for (const k of outerCuts(plan, C)) for (const side of [-1, 1]) {
        const q = perp(k.d), o0 = add(add(k.p, mul(q, side * 3.4)), mul(k.d, -12)), pts = [];
        for (const Pp of [C2, C1, C]) { const t = rayHit(o0, k.d, Pp); if (t == null) break; pts.push(add(o0, mul(k.d, t))); }
        const hr = [p => floor(p[0], p[1]) - 0.3, p => hm(p[0], p[1]), p => G(p[0], p[1]) + 0.12], nn = [-side * q[0], 0, -side * q[1]];
        for (let r = 1; r < pts.length; r++) { const a = pts[r - 1], b = pts[r];
          B.quad(h3(a, floor(a[0], a[1]) - 0.3), h3(b, floor(b[0], b[1]) - 0.3), h3(b, hr[r](b)), h3(a, hr[r - 1](a)), COL.earthBank, nn); } }
    } else if (!earthen) { strip(B, [{ P: C, h: (x, y) => floor(x, y) - 0.3, col: pal.m, hint: i => { const o = outNormal(C, i); return [-o[0], 0.2, -o[1]]; } }, { P: C, h: (x, y) => G(x, y) + 0.12 }], { stations: cTs, skip: cwSkip, edge: dryEdge });
      for (let i = 0; i < nc; i++) { if (!dryEdge(i)) continue; const a = C[i], b = C[(i + 1) % nc], cs = cTs(i), on = outNormal(C, i);
        for (let k = 1; k < cs.length; k++) { const t0 = cs[k - 1], t1 = cs[k], pm = lerp(a, b, (t0 + t1) / 2); if (t1 - t0 < 1e-4 || cwSkip(pm[0], pm[1])) continue;
          wallPatch(ctx.skin, brick ? 'brick' : 'ashlar', pal, lerp(a, b, t0), lerp(a, b, t1), lerp(a, b, t0), lerp(a, b, t1), (x, y) => G(x, y) + 0.1, (x, y) => floor(x, y) - 0.3, [-on[0], -on[1]], { wl: wet ? plan.Lw : null, stain: wet, seed: sd * 7 + i * 3 }); } } }
    else strip(B, [{ P: offsetPoly(C, -1.5), h: (x, y) => floor(x, y) - 0.3, col: COL.earthBank, hint: i => { const o = outNormal(C, i); return [-o[0], 0.6, -o[1]]; } }, { P: C, h: (x, y) => G(x, y) + 0.12 }], { stations: cTs, skip: cwSkip, edge: dryEdge });
    if (plan.cw) {
      const R = plan.cw, hs = [0.12, 0.12, 0.55, 0.55, P.crest], cs = [COL.grassD, COL.grass, COL.grassD, COL.grassL];   // (v4) grassed, as in the concept art
      const rows = R.map((Pp, k) => ({ P: Pp, h: (x, y) => G(x, y) + hs[k], col: cs[k], hint: () => UP }));
      const wetCW = i => { for (const q of [C[i], C[(i + 1) % nc]]) if (plan.wDist(q[0], q[1]) < 5) return false; return true; };
      strip(B, rows, { stations: cTs, skip: cwSkip, edge: wetCW, tufts: true });
      // the cuts' cheeks through the covered way and the palisade along its banquette (round 3: close set stakes,
      // three-sided and pointed, 0.36 m apart, held by a rail on the inner side; reference: 9e_ref-fort-wall-detail)
      const pal = offsetPoly(C, P.wcw - 1.25), railIn = offsetPoly(C, P.wcw - 1.1);
      for (let i = 0; i < nc; i++) {
        if (!wetCW(i)) continue;
        const a = pal[i], b = pal[(i + 1) % nc], L = len(sub(b, a)), e = nrm(sub(b, a)), o = outNormal(C, i), q = [-o[0], -o[1]];
        let r0 = null;
        for (let u = 0.18; u < L; u += 0.36) { const p = add(a, mul(e, u)); if (cwSkip(p[0], p[1])) { r0 = null; continue; }
          const y = G(p[0], p[1]) + 0.42, h = 1.02 + hash(i, u) * 0.3, w = 0.12, k = 0.8 + hash(u, i) * 0.32;   // (17 December 2026) lower: only the points show over the glacis crest
          const f = [add(p, mul(e, -w)), add(p, mul(e, w)), add(p, mul(q, w * 1.1))];          // a triangular stake, its edge out
          const fc = mul(add(add(f[0], f[1]), f[2]), 1 / 3);                                  // (round 5) its axis: the hint of the side f0-f1 was nil, so that side faced in or out by chance
          for (let m = 0; m < 3; m++) { const A = f[m], Bq = f[(m + 1) % 3], mid = lerp(A, Bq, 0.5), hn = sub(mid, fc);
            B.quad(h3(A, y - 0.4), h3(Bq, y - 0.4), h3(Bq, y + h), h3(A, y + h), COL.stake, [hn[0], 0, hn[1]], k * (m === 2 ? 0.8 : 1));
            B.tri(h3(A, y + h), h3(Bq, y + h), [p[0] + q[0] * 0.04, y + h + 0.26, p[1] + q[1] * 0.04], COL.stakeD, [hn[0], 0.6, hn[1]], k); }
          const rp = add(add(a, mul(e, u)), mul(q, w * 1.1 + 0.05));
          if (r0) for (const yy of [0.45, 1.05]) for (const sg of [1, -1]) { const o = mul(q, sg < 0 ? -0.06 : 0), r0o = add(r0, o), rpo = add(rp, o);   // a plank 6 cm thick: both faces
            B.quad(h3(r0o, G(r0[0], r0[1]) + 0.42 + yy * 0.85), h3(rpo, y + yy * 0.85), h3(rpo, y + yy * 0.85 + 0.12), h3(r0o, G(r0[0], r0[1]) + 0.42 + yy * 0.85 + 0.12), COL.stakeD, [sg * q[0], 0, sg * q[1]]); }
          r0 = rp; }
      }
      cutCheeks(ctx, R, hs, cTs, cwSkip);
      glacis(ctx);
    }
    // 12. the water of a wet ditch (the ground under it was lowered, see lowerGround)
    if (wet) {
      const holes = [plan.Mout].concat(plan.Rout);
      const tri = T3.ShapeUtils.triangulateShape(C.map(p => new T3.Vector2(p[0], p[1])), holes.map(h => h.map(p => new T3.Vector2(p[0], p[1]))));
      const all = C.concat(...holes);
      for (const t of tri) W.tri(h3(all[t[0]], plan.Lw), h3(all[t[1]], plan.Lw), h3(all[t[2]], plan.Lw), COL.water, UP);
    }
  }
  // a road's cut through an outer layer: skip(x, y) and the t of the cut's edges on an edge
  function cutSkipOuter(plan, hw, ring) {
    const cuts = outerCuts(plan, ring);
    return (x, y) => cuts.some(k => { const v = [x - k.p[0], y - k.p[1]]; return Math.abs(dot(v, perp(k.d))) < hw && Math.abs(dot(v, k.d)) < 18; });
  }
  function outerCuts(plan, ring) {                                               // where the roads cross a ring (C), with their direction there
    if (ring._cuts) return ring._cuts;
    const out = []; for (const L of plan.roads) for (const X of crossings(L, ring)) if (!out.some(o => len(sub(o.p, X.p)) < 5)) out.push({ p: X.p, d: X.dir });
    ring._cuts = out; return out;
  }
  function cutTsLine(plan, A, Bp, hw) {
    const ts = []; for (const k of plan.C._cuts || outerCuts(plan, plan.C)) { const q = perp(k.d), e = sub(Bp, A); for (const sgn of [-1, 1]) { const den = dot(q, e); if (Math.abs(den) < 1e-9) continue; const t = (sgn * hw - dot(q, sub(A, k.p))) / den; if (t > 0 && t < 1) ts.push(t); } } return ts;
  }
  // a polygon (2D) filled with a fan of triangles (earcut), each vertex at h(x, y)
  // (round 5) the polygon filled with a mesh of points about 2.2 m apart (its edges sampled every 1.3 m, a jittered grid
  // inside, Delaunay), every vertex at h(x, y): a few earcut triangles 40 m long did not follow the ground between their
  // corners, so a terreplein stood half a metre off the talus and the ramps beside it; grass is bumped a little inside
  function fan(B, T3, pg, h, col, hint = UP, extra = null, flat = null) {
    if (pg.length < 3) return;
    const pts = [], key = new Set(), addP = p => { const k = Math.round(p[0] * 50) + ',' + Math.round(p[1] * 50); if (!key.has(k)) { key.add(k); pts.push(p); } };
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < pg.length; i++) { const a = pg[i], b = pg[(i + 1) % pg.length], L = len(sub(b, a)), m = Math.max(1, Math.round(L / 1.3)); for (let k = 0; k < m; k++) addP(lerp(a, b, k / m));
      x0 = Math.min(x0, a[0]); y0 = Math.min(y0, a[1]); x1 = Math.max(x1, a[0]); y1 = Math.max(y1, a[1]); }
    // (third round) col may be a function (x, y) -> colour: the terreplein is grass with a trodden band behind the parapet
    const cf = typeof col === 'function' ? col : () => col, isG = c => c === COL.grass || c === COL.grassD || c === COL.grassL, nb = pts.length;
    // (18 December 2026) extra points (a path's edges) are laid first; the grid keeps 0.6 m from them
    const ex = (extra || []).filter(p => p[0] > x0 && p[0] < x1 && p[1] > y0 && p[1] < y1 && inPoly(p[0], p[1], pg) && polyDist(p[0], p[1], pg) > 0.7);
    for (const p of ex) addP(p);
    for (let y = y0 + 1.1; y < y1; y += 2.0) for (let x = x0 + 1.1; x < x1; x += 2.3) { const p = [x + (hash(x, y) - 0.5) * 1.1, y + (hash(y, x) - 0.5) * 1.0]; if (inPoly(p[0], p[1], pg) && polyDist(p[0], p[1], pg) > 1.05 && !ex.some(e => Math.abs(e[0] - p[0]) < 0.6 && Math.abs(e[1] - p[1]) < 0.6)) addP(p); }
    const H = pts.map((p, i) => h(p[0], p[1]) + (i >= nb && isG(cf(p[0], p[1])) && !(flat && flat(p[0], p[1])) ? (hash(p[0] * 2.1, p[1] * 1.3) - 0.3) * 0.12 : 0));
    for (const [i, j, k] of delaunay(pts)) {
      const a = pts[i], b = pts[j], c = pts[k], m = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3]; if (!inPoly(m[0], m[1], pg)) continue;
      const cl = cf(m[0], m[1]), A = h3(a, H[i]), Bb = h3(b, H[j]), C = h3(c, H[k]); B.tri(A, Bb, C, cl, hint, 0.96 + hash(a[0], b[1]) * 0.08); B.grassTri(A, Bb, C, cl);
    }
  }
  // ---------- (v4) the life of the ramparts: platforms, shot, ramps, magazines, barracks and stores ----------
  // (18 December 2026, owner: «com pot ser que hi hagin aquestes cases tan horribles?») the guns, their platforms and the
  // stores of the gun line, at the detail of the villages' houses
  // a rod between two 3D points (a staff, a lightning rod): an n-sided cylinder of radius r0 at A and r1 at Z
  const Y1 = [0, 1, 0];
  function rod(B, T3, A, Z, r0, r1, col, n = 5, k = 1) {
    const d = V3.sub(Z, A), L = V3.len(d); if (L < 1e-4) return;
    const g = new T3.CylinderGeometry(r1, r0, L, n, 1, false); g.translate(0, L / 2, 0);
    const qn = new T3.Quaternion().setFromUnitVectors(new T3.Vector3(...Y1), new T3.Vector3(d[0] / L, d[1] / L, d[2] / L)); g.applyQuaternion(qn);
    B.geo(g, A[0], A[1], A[2], 0, col, k);
  }
  // the barrel of a gun (a lathe along +X, the trunnions' axis at the origin): cascabel and its neck, the base ring, the
  // first and second reinforces with their rings, the chase, the astragal and the muzzle swell (a French 12-pounder's
  // lines, 2.8 m); 8 sides
  const BARREL = [[0, -1.47], [0.068, -1.41], [0.04, -1.33], [0.17, -1.24], [0.215, -1.14], [0.2, -1.08], [0.196, -0.46],
    [0.212, -0.42], [0.18, -0.38], [0.178, 0.17], [0.194, 0.2], [0.16, 0.23], [0.13, 1.06], [0.15, 1.12], [0.128, 1.16], [0.174, 1.34], [0.086, 1.37], [0.08, 1.15]];
  const barrelGeo = (T3, el) => { const g = new T3.LatheGeometry(BARREL.map(([r, y]) => new T3.Vector2(r, y + 0.33)), 8); g.rotateZ(-Math.PI / 2 + el); return g; };
  function cannon(B, T3, p, ang, y, r = 0.5) {
    const c = Math.cos(ang), s = Math.sin(ang), at = (u, v) => [p[0] + c * u - s * v, p[1] + s * u + c * v], ry = -ang;
    const bronze = r < 0.72, metal = bronze ? '#8d6c3f' : '#45464b', wood = r < 0.4 ? '#6e5136' : '#7a5a3a', woodD = '#4f3926', iron = '#34353a';
    // the cheeks: stepped brackets (garrison carriage), the trunnion beds at the front
    const sh = new T3.Shape(); [[0.48, 0.16], [0.48, 0.6], [0.3, 0.72], [0.0, 0.72], [-0.07, 0.6], [-0.42, 0.6], [-0.48, 0.48], [-1.02, 0.48], [-1.02, 0.16]].forEach(([u, h], i) => i ? sh.lineTo(u, h) : sh.moveTo(u, h));
    for (const v of [-0.24, 0.24]) { const g = new T3.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: false }); g.translate(0, 0, v - 0.05); B.geo(g, p[0], y, p[1], ry, wood); }
    for (const [u, h0, h1] of [[0.38, 0.2, 0.52], [-0.92, 0.2, 0.44]]) { const g = new T3.BoxGeometry(0.16, h1 - h0, 0.4); g.translate(u, (h0 + h1) / 2, 0); B.geo(g, p[0], y, p[1], ry, woodD); }   // the transoms
    for (const u of [0.3, -0.82]) { const g = new T3.BoxGeometry(0.15, 0.13, 0.98); g.translate(u, 0.21, 0); B.geo(g, p[0], y, p[1], ry, woodD);                         // the axletrees and their trucks
      for (const v of [-0.43, 0.43]) { const t = new T3.CylinderGeometry(0.21, 0.21, 0.09, 8); t.rotateX(Math.PI / 2); t.translate(u, 0.21, v); B.geo(t, p[0], y, p[1], ry, woodD);
        const hub = new T3.BoxGeometry(0.1, 0.1, 0.13); hub.translate(u, 0.21, v + Math.sign(v) * 0.05); B.geo(hub, p[0], y, p[1], ry, iron); } }
    for (const v of [-0.24, 0.24]) { const g = new T3.BoxGeometry(0.2, 0.04, 0.12); g.translate(0.15, 0.735, v); B.geo(g, p[0], y, p[1], ry, iron);                       // the capsquares and the cheeks' iron bands
      for (const u of [-0.3, -0.75]) { const b = new T3.BoxGeometry(0.05, 0.36, 0.12); b.translate(u, u > -0.5 ? 0.42 : 0.33, v); B.geo(b, p[0], y, p[1], ry, iron); } }
    { const g = new T3.BoxGeometry(0.42, 0.08, 0.3); g.rotateZ(0.12); g.translate(-0.72, 0.52, 0); B.geo(g, p[0], y, p[1], ry, woodD); }                                // the quoin under the breech
    { const g = barrelGeo(T3, 0.035); g.translate(0.15, 0.73, 0); B.geo(g, p[0], y, p[1], ry, metal); }
    { const g = new T3.CylinderGeometry(0.072, 0.072, 0.62, 6); g.rotateX(Math.PI / 2); g.translate(0.15, 0.73, 0); B.geo(g, p[0], y, p[1], ry, metal); }               // the trunnions
    if (bronze) for (const v of [-0.075, 0.075]) { const g = new T3.BoxGeometry(0.16, 0.06, 0.035); g.translate(-0.08, 0.95, v); B.geo(g, p[0], y, p[1], ry, metal); }     // the dolphins (handles)
  }
  // a gun's platform (Vauban's plate-forme): three sleepers along the line of fire, planks across them with their joints
  // showing, the sleepers' ends standing out front and back, a hurter beam at the front that stops the trucks
  function platform(B, p, on, y, r) {
    const q = perp(on), at = (u, v) => add(add(p, mul(on, u)), mul(q, v)), y0 = y + 0.12;
    for (let k = 0; k < 8; k++) { const u0 = -2.3 + k * 0.425, u1 = u0 + 0.395, kk = 0.84 + hash(r * 9 + k, 3) * 0.24, dy = hash(k, r * 5) * 0.025, sv = (hash(k, r) - 0.5) * 0.12;
      const P0 = h3(at(u0, -1.5 + sv), y0 + dy), P1 = h3(at(u0, 1.5 + sv), y0 + dy), P2 = h3(at(u1, 1.5 + sv), y0 + dy), P3 = h3(at(u1, -1.5 + sv), y0 + dy);
      B.quad(P0, P1, P2, P3, COL.plank, UP, kk);
      for (const sg of [-1, 1]) { const A = at(u0, sg * 1.5 + sv), Z = at(u1, sg * 1.5 + sv); B.quad(h3(A, y - 0.06), h3(Z, y - 0.06), h3(Z, y0 + dy), h3(A, y0 + dy), COL.woodD, [sg * q[0], 0, sg * q[1]], kk * 0.85); }
      if (k === 0) { const A = at(u0, -1.5 + sv), Z = at(u0, 1.5 + sv); B.quad(h3(A, y - 0.06), h3(Z, y - 0.06), h3(Z, y0 + dy), h3(A, y0 + dy), COL.woodD, [-on[0], 0, -on[1]], kk * 0.85); } }
    for (const v of [-1.05, 0, 1.05]) for (const [u0, u1, sg] of [[-2.55, -2.3, -1], [1.1, 1.3, 1]]) {                                              // the sleepers' ends
      const a = at(u0, v - 0.11), b = at(u1, v - 0.11), c = at(u1, v + 0.11), d = at(u0, v + 0.11), e = sg > 0 ? [b, c] : [a, d];
      B.quad(h3(a, y + 0.09), h3(b, y + 0.09), h3(c, y + 0.09), h3(d, y + 0.09), COL.woodD, UP, 0.9);
      B.quad(h3(e[0], y - 0.1), h3(e[1], y - 0.1), h3(e[1], y + 0.09), h3(e[0], y + 0.09), COL.woodD, [sg * on[0], 0, sg * on[1]], 0.75);
      for (const s2 of [-1, 1]) { const A = at(u0, v + s2 * 0.11), Z = at(u1, v + s2 * 0.11); B.quad(h3(A, y - 0.1), h3(Z, y - 0.1), h3(Z, y + 0.09), h3(A, y + 0.09), COL.woodD, [s2 * q[0], 0, s2 * q[1]], 0.8); } }
    { const a = at(0.82, -1.25), b = at(1.02, -1.25), c = at(1.02, 1.25), d = at(0.82, 1.25), yt = y0 + 0.2;                                         // the hurter
      B.quad(h3(a, yt), h3(b, yt), h3(c, yt), h3(d, yt), COL.wood, UP, 0.95);
      B.quad(h3(a, y0), h3(d, y0), h3(d, yt), h3(a, yt), COL.woodD, [-on[0], 0, -on[1]]); B.quad(h3(b, y0), h3(c, y0), h3(c, yt), h3(b, yt), COL.woodD, [on[0], 0, on[1]], 0.8);
      for (const [A, Z, sg] of [[a, b, -1], [d, c, 1]]) B.quad(h3(A, y0), h3(Z, y0), h3(Z, yt), h3(A, yt), COL.woodD, [sg * q[0], 0, sg * q[1]], 0.85); }
  }
  // a pyramid of round shot in its frame (nine, four and one balls)
  function shotPile(B, T3, p, y, ang = 0) {
    const c = Math.cos(ang), s = Math.sin(ang), at = (u, v) => [p[0] + c * u - s * v, p[1] + s * u + c * v];
    for (const [u0, v0, u1, v1] of [[-0.36, -0.36, 0.36, -0.3], [-0.36, 0.3, 0.36, 0.36], [-0.36, -0.3, -0.3, 0.3], [0.3, -0.3, 0.36, 0.3]]) {
      const g = new T3.BoxGeometry(u1 - u0, 0.08, v1 - v0); g.translate((u0 + u1) / 2, 0.04, (v0 + v1) / 2); B.geo(g, p[0], y, p[1], -ang, COL.woodD); }
    const ball = (u, v, h) => { const q = at(u, v); B.geo(new T3.OctahedronGeometry(0.105, 0), q[0], y + 0.1 + h, q[1], hash(u * 7, v * 3) * 3, COL.shot, 0.9 + hash(u, v) * 0.2); };
    for (const u of [-0.2, 0, 0.2]) for (const v of [-0.2, 0, 0.2]) ball(u, v, 0);
    for (const u of [-0.1, 0.1]) for (const v of [-0.1, 0.1]) ball(u, v, 0.15);
    ball(0, 0, 0.3);
  }
  // the rammer and sponge (one staff, the rammer's head at one end, the sponge at the other) leant against the parapet
  function rammer(B, T3, A, Z) {
    const d = V3.nrm(V3.sub(Z, A));
    rod(B, T3, A, Z, 0.025, 0.025, '#8a6c48', 4);
    rod(B, T3, V3.sub(A, V3.mul(d, 0.02)), V3.add(A, V3.mul(d, 0.17)), 0.075, 0.075, COL.woodD, 6);
    rod(B, T3, V3.sub(Z, V3.mul(d, 0.3)), V3.add(Z, V3.mul(d, 0.02)), 0.085, 0.08, '#3f372e', 6);
  }
  // a gabion: a wicker basket filled with earth (a lathe in wicker with two darker withies, the earth on top)
  function gabion(B, T3, p, y, k) {
    const ry = k * 3, g = new T3.CylinderGeometry(0.4, 0.38, 0.86, 10, 1, true); g.translate(0, 0.42, 0); B.geo(g, p[0], y, p[1], ry, '#a08a5e', 0.92 + k * 0.14);
    for (const h of [0.14, 0.42, 0.7]) { const r = new T3.CylinderGeometry(0.41, 0.405, 0.05, 10, 1, true); r.translate(0, h, 0); B.geo(r, p[0], y, p[1], ry, '#7d6a48'); }
    for (let a = 0; a < 5; a++) { const t = a / 5 * TAU + k, x = p[0] + Math.cos(t) * 0.405, z = p[1] + Math.sin(t) * 0.405; B.geo(new T3.BoxGeometry(0.04, 0.98, 0.04), x, y + 0.46, z, -t, '#6b5a3c'); }   // the stakes
    const t = new T3.ConeGeometry(0.4, 0.16, 10); t.translate(0, 0.9, 0); B.geo(t, p[0], y, p[1], ry, COL.terreD, 0.92);
  }
  // a barrel (powder or water): a bellied lathe and two pairs of iron hoops
  function barrel(B, T3, p, y, k) {
    const g = new T3.LatheGeometry([[0, 0], [0.2, 0], [0.23, 0.15], [0.245, 0.33], [0.23, 0.51], [0.2, 0.66], [0, 0.66]].map(([r, h]) => new T3.Vector2(r, h)), 7);
    B.geo(g, p[0], y, p[1], k * 2, '#7d5a37', 0.9 + k * 0.15);
    for (const h of [0.08, 0.17, 0.49, 0.58]) { const r = new T3.CylinderGeometry(h > 0.3 && h < 0.5 ? 0.247 : 0.235, 0.24, 0.035, 7, 1, true); r.translate(0, h, 0); B.geo(r, p[0], y, p[1], k * 2, '#3b3936'); }
  }
  // a wooden sentry box (guérite) on a stone step: boarded sides with corner posts, an open front turned to fr (2D)
  // with its dark inside, a gabled slate roof with eaves and a little finial
  function sentryBox(B, T3, p, fr, y) {
    const ang = Math.atan2(fr[1], fr[0]), ry = -ang, put = (g, col, k = 1) => B.geo(g, p[0], y, p[1], ry, col, k), wd = '#9a7b55', wdD = '#6e5438';
    { const g = new T3.BoxGeometry(1.3, 0.16, 1.3); g.translate(0, 0.08, 0); put(g, PAL.stone.s[3]); }
    for (const [u, v] of [[-0.48, -0.48], [-0.48, 0.48], [0.48, -0.48], [0.48, 0.48]]) { const g = new T3.BoxGeometry(0.13, 2.05, 0.13); g.translate(u, 1.18, v); put(g, wdD); }
    { const g = new T3.BoxGeometry(0.07, 2.0, 0.86); g.translate(-0.48, 1.16, 0); put(g, wd, 0.9); }
    for (const sg of [-1, 1]) { const g = new T3.BoxGeometry(0.86, 2.0, 0.07); g.translate(0, 1.16, sg * 0.48); put(g, wd, sg > 0 ? 0.88 : 1);
      for (const u of [-0.22, 0.0, 0.22]) { const b = new T3.BoxGeometry(0.02, 1.9, 0.08); b.translate(u, 1.16, sg * 0.48); put(b, wdD); }
      const w2 = new T3.BoxGeometry(0.22, 0.12, 0.09); w2.translate(0.05, 1.7, sg * 0.48); put(w2, '#2a2420'); }                                    // a peep slit each side
    for (const sg of [-1, 1]) { const g = new T3.BoxGeometry(0.1, 2.0, 0.16); g.translate(0.48, 1.16, sg * 0.4); put(g, wd, 0.95); }
    { const g = new T3.BoxGeometry(0.1, 0.32, 0.86); g.translate(0.48, 2.04, 0); put(g, wd, 0.95); }
    { const g = new T3.BoxGeometry(0.04, 1.72, 0.66); g.translate(-0.42, 1.02, 0); put(g, '#2b241e'); }
    { const g = new T3.BoxGeometry(0.06, 0.08, 1.0); g.translate(0.5, 2.22, 0); put(g, wdD); }
    for (const sg of [-1, 1]) { const g = new T3.BoxGeometry(1.35, 0.07, 0.86); g.rotateX(sg * 0.62); g.translate(0, 2.48, sg * 0.33); put(g, COL.slate, sg > 0 ? 0.86 : 1.02); }
    { const g = new T3.CylinderGeometry(0.5, 0.5, 0.98, 3, 1, false, Math.PI / 2); g.rotateZ(Math.PI / 2); g.scale(1, 0.36, 1); g.translate(0, 2.5, 0); put(g, wd, 0.9); }   // the gables, boarded
    { const g = new T3.BoxGeometry(1.4, 0.08, 0.1); g.translate(0, 2.73, 0); put(g, '#47505c'); }
    { const g = new T3.SphereGeometry(0.07, 5, 3); g.translate(0.6, 2.82, 0); put(g, wdD); }
  }
  // a ramp in the inner talus of edge (a, b) (the terreplein's edge) / (ta, tb) (the talus' foot), from t0 to t1,
  // climbing towards t1 (up 1) or t0 (up -1): a band of trodden earth from the foot to the terreplein, a coping wall on
  // its town side and a stone face against the terreplein's edge where the ramp is below it
  function ramp(ctx, a, b, ta, tb, t0, t1, up, Ht) {
    const { G, B } = ctx, N = 10, side = nrm(sub(lerp(ta, tb, 0.5), lerp(a, b, 0.5)));
    const hAt = t => { const f = (t - t0) / (t1 - t0), k = up > 0 ? f : 1 - f; return -0.3 + (Ht + 0.3) * k; };
    let prev = null;
    for (let k = 0; k <= N; k++) {
      const t = t0 + (t1 - t0) * k / N, pa = lerp(a, b, t), pb = lerp(ta, tb, t), h = hAt(t), ya = G(pa[0], pa[1]) + h, yb = G(pb[0], pb[1]) + h;
      const cur = { pa, pb, ya, yb, top: G(pa[0], pa[1]) + Ht, foot: G(pb[0], pb[1]) - 0.3 };
      if (prev) {
        B.quad(h3(prev.pa, prev.ya), h3(cur.pa, cur.ya), h3(cur.pb, cur.yb), h3(prev.pb, prev.yb), COL.terreD, UP, 0.95 + hash(k, t0) * 0.08);
        B.quad(h3(prev.pa, prev.ya - 0.05), h3(cur.pa, cur.ya - 0.05), h3(cur.pa, cur.top), h3(prev.pa, prev.top), PAL.stone.m, [side[0], 0, side[1]]);   // against the terreplein
        const pw = add(prev.pb, mul(side, -0.35)), cw = add(cur.pb, mul(side, -0.35));                                   // the coping wall on the town side
        B.quad(h3(prev.pb, prev.foot), h3(cur.pb, cur.foot), h3(cur.pb, cur.yb + 0.7), h3(prev.pb, prev.yb + 0.7), PAL.stone.s[2], [side[0], 0, side[1]]);
        B.quad(h3(pw, prev.yb + 0.7), h3(cw, cur.yb + 0.7), h3(cur.pb, cur.yb + 0.7), h3(prev.pb, prev.yb + 0.7), COL.cordon, UP);
        B.quad(h3(pw, prev.yb - 0.1), h3(cw, cur.yb - 0.1), h3(cw, cur.yb + 0.7), h3(pw, prev.yb + 0.7), PAL.stone.s[1], [-side[0], 0, -side[1]]);
      }
      if (k === 0 || k === N) {                                                    // (round 5) the ends: the cut talus beside the ramp was open there
        const e = nrm(sub(b, a)), ta = G(pa[0], pa[1]) + Ht, tb = G(pb[0], pb[1]) - 0.3;
        for (const sg of [-1, 1]) { const hn = [sg * e[0], 0, sg * e[1]], o = mul(e, sg * 0.015), A = add(pa, o), Bq = add(pb, o); B.tri(h3(A, ya), h3(A, ta), h3(Bq, tb), COL.earth, hn); B.tri(h3(A, ya), h3(Bq, tb), h3(Bq, yb), COL.earth, hn); }
      }
      prev = cur;
    }
  }
  // a building of the works: footprint w x d centred at p (2D), turned so that w runs along e; kinds: 'magazine' (a
  // powder magazine: thick stone walls with buttresses, a steep stone-slab roof, a low wall round it), 'barracks' (a
  // long two-storey block with chimneys and rows of windows), 'store' (a low shed with a tiled roof), 'guard' (a guard
  // house). y: the ground's height (flat terreplein). Flat-shaded quads into B.
  function building(B, T3, p, e, w, d, y, kind, brick, k0 = 1) {
    const q = perp(e), at = (u, v) => add(add(p, mul(e, u)), mul(q, v)), W = w / 2, D = d / 2;
    const H = { magazine: 3.4, barracks: 5.4, store: 2.6, guard: 2.8 }[kind] || 3, roofH = kind === 'magazine' ? 2.6 : kind === 'barracks' ? 2.5 : 1.7;
    const wall = kind === 'magazine' || kind === 'guard' ? PAL.stone.s[2] : brick ? PAL.brick.s[2] : COL.lime, roofC = kind === 'magazine' ? '#9d9482' : kind === 'guard' ? COL.roofSlate : kind === 'store' ? COL.roofTile : brick ? COL.roofTile : COL.roofSlate;   // (round 6) the guard houses in stone under slate, as the gatehouses
    const corners = [at(-W, -D), at(W, -D), at(W, D), at(-W, D)];
    for (let i = 0; i < 4; i++) { const A = corners[i], Z = corners[(i + 1) % 4], o = nrm(sub(lerp(A, Z, 0.5), p));
      B.quad(h3(A, y - 0.3), h3(Z, y - 0.3), h3(Z, y + H), h3(A, y + H), wall, [o[0], 0, o[1]], k0 * (i % 2 ? 0.92 : 1)); }
    // gable roof along e (ridge at the middle of d), eaves 0.25 m out
    const ov = 0.25, R = [at(-W - ov, -D - ov), at(W + ov, -D - ov), at(W + ov, D + ov), at(-W - ov, D + ov)], r0 = at(-W - ov, 0), r1 = at(W + ov, 0), yr = y + H + roofH;
    B.quad(h3(R[0], y + H - 0.1), h3(R[1], y + H - 0.1), h3(r1, yr), h3(r0, yr), roofC, [-q[0], 1, -q[1]], 0.98);
    B.quad(h3(R[3], y + H - 0.1), h3(R[2], y + H - 0.1), h3(r1, yr), h3(r0, yr), roofC, [q[0], 1, q[1]], 0.86);
    B.quad(h3(R[0], y + H - 0.22), h3(R[1], y + H - 0.22), h3(r1, yr - 0.12), h3(r0, yr - 0.12), '#6f665a', [q[0], -1, q[1]]);   // (round 5) the roof's underside: its eaves and verges were open from below
    B.quad(h3(R[3], y + H - 0.22), h3(R[2], y + H - 0.22), h3(r1, yr - 0.12), h3(r0, yr - 0.12), '#6f665a', [-q[0], -1, -q[1]]);
    for (const [i, j] of [[0, 1], [3, 2]]) for (const [A, Z] of [[R[i], R[j]]]) B.quad(h3(A, y + H - 0.22), h3(Z, y + H - 0.22), h3(Z, y + H - 0.1), h3(A, y + H - 0.1), roofC, [...(i === 0 ? [-q[0], 0, -q[1]] : [q[0], 0, q[1]])], 0.8);   // the eaves' edge
    for (const [i, rr] of [[0, r0], [1, r1]]) for (const k of [i === 0 ? 3 : 2]) { const s0 = i === 0 ? -1 : 1, h = [s0 * e[0], 0, s0 * e[1]];   // the verges' edge
      B.quad(h3(R[i], y + H - 0.22), h3(rr, yr - 0.12), h3(rr, yr), h3(R[i], y + H - 0.1), roofC, h, 0.8); B.quad(h3(R[k], y + H - 0.22), h3(rr, yr - 0.12), h3(rr, yr), h3(R[k], y + H - 0.1), roofC, h, 0.8); }
    for (const sg of [-1, 1]) { const A = at(sg * W, -D), Z = at(sg * W, D), m = at(sg * W, 0); B.tri(h3(A, y + H), h3(Z, y + H), h3(m, yr - 0.15), wall, [sg * e[0], 0, sg * e[1]], k0 * 0.95); }
    const win = (u, v, yy, sg, ww = 0.5, hh = 0.8, col = '#3a3530') => { const o = mul(q, sg * 0.04), A = add(at(u - ww / 2, v), o), Z = add(at(u + ww / 2, v), o); B.quad(h3(A, yy), h3(Z, yy), h3(Z, yy + hh), h3(A, yy + hh), col, [sg * q[0], 0, sg * q[1]]); };
    if (kind === 'magazine') {
      for (const sg of [-1, 1]) for (const u of [-W * 0.55, 0, W * 0.55]) { const b0 = at(u - 0.3, sg * D), b1 = at(u + 0.3, sg * D), b2 = at(u + 0.3, sg * (D + 0.8)), b3 = at(u - 0.3, sg * (D + 0.8));   // buttresses
        B.quad(h3(b3, y - 0.2), h3(b2, y - 0.2), h3(b2, y + 0.4), h3(b3, y + 0.4), PAL.stone.s[0], [sg * q[0], 0.4, sg * q[1]]); B.quad(h3(b0, y + 2.9), h3(b1, y + 2.9), h3(b2, y + 0.4), h3(b3, y + 0.4), PAL.stone.s[0], [sg * q[0], 1, sg * q[1]]);
        B.quad(h3(b0, y - 0.2), h3(b3, y - 0.2), h3(b3, y + 0.4), h3(b0, y + 2.9), PAL.stone.s[3], [-e[0], 0, -e[1]]); B.quad(h3(b1, y - 0.2), h3(b2, y - 0.2), h3(b2, y + 0.4), h3(b1, y + 2.9), PAL.stone.s[3], [e[0], 0, e[1]]); }
      { const o = mul(e, 0.04), A = add(at(W, -0.55), o), Z = add(at(W, 0.55), o); B.quad(h3(A, y), h3(Z, y), h3(Z, y + 1.9), h3(A, y + 1.9), COL.woodD, [e[0], 0, e[1]]); }   // the door, in the gable
      const E2 = [at(-W - 1.6, -D - 1.6), at(W + 1.6, -D - 1.6), at(W + 1.6, D + 1.6), at(-W - 1.6, D + 1.6)];                                       // the enclosure wall
      for (let i = 0; i < 4; i++) { const A = E2[i], Z = E2[(i + 1) % 4], o = nrm(sub(lerp(A, Z, 0.5), p)); if (i === 1) continue;
        B.quad(h3(A, y - 0.2), h3(Z, y - 0.2), h3(Z, y + 1.3), h3(A, y + 1.3), PAL.stone.s[1], [o[0], 0, o[1]]); B.quad(h3(add(A, mul(o, -0.4)), y + 1.3), h3(add(Z, mul(o, -0.4)), y + 1.3), h3(Z, y + 1.3), h3(A, y + 1.3), COL.cordon, UP);
        const Ai = add(A, mul(o, -0.4)), Zi = add(Z, mul(o, -0.4)); B.quad(h3(Ai, y - 0.2), h3(Zi, y - 0.2), h3(Zi, y + 1.3), h3(Ai, y + 1.3), PAL.stone.s[2], [-o[0], 0, -o[1]]);   // (round 5) its inner face
        if (i === 0 || i === 2) for (const [P0, sg] of [[i === 0 ? Z : A, 1]]) { const Pi = add(P0, mul(o, -0.4)), en = nrm(sub(P0, i === 0 ? A : Z)); B.quad(h3(P0, y - 0.2), h3(Pi, y - 0.2), h3(Pi, y + 1.3), h3(P0, y + 1.3), PAL.stone.s[1], [en[0], 0, en[1]]); } }   // the wall's ends at the gap
    } else if (kind === 'barracks') {
      for (const sg of [-1, 1]) for (let u = -W + 1.1; u <= W - 1.0; u += 1.8) { win(u, sg * D, y + 0.9, sg); win(u, sg * D, y + 3.3, sg); }
      for (const u of [-W * 0.6, 0, W * 0.6]) { const m = at(u, 0); B.geo(new T3.BoxGeometry(0.6, 1.4, 0.8), m[0], yr - 0.1, m[1], -Math.atan2(e[1], e[0]), brick ? PAL.brick.s[0] : PAL.stone.s[3]); }
    } else { win(0, -D, y, -1, 1.2, 1.9, COL.woodD); if (kind === 'guard') { win(-W * 0.55, -D, y + 1.0, -1); win(W * 0.55, -D, y + 1.0, -1); } }
  }
  // (round 6, owner 16 December 2026: «les cases dels baluards es veuen fatal») a guard house as the villages' houses
  // are built (houses3d.js: rubble or brick walls with quoins, framed windows and a door, a slate or tile roof with its
  // eaves, a chimney), one storey or a storey and a half, in the fort's stone; the far version beyond 110 m. Seeds are
  // tried until the plan has the fort's walling, no thatch and no lean-to or outside stair. False without houses3d.
  function guardHouse(ctx, p, e, w, d, y, brick) {
    const H = window.V3D_HOUSES, T3 = ctx.T3; if (!H || !H.plan || !H.buildGeometry) return false;
    const region = brick ? 'flanders' : 'ardennes';
    let P = null;
    for (let k = 0; k < 40 && !P; k++) { const o = { x: p[0] + k * 0.37, y: p[1] - k * 0.21, w, h: d }, Q = H.plan(o, 'house', region, w, d);
      if (Q.cover !== 'thatch' && Q.wall === (brick ? 'brick' : 'rubble') && !Q.lean && !Q.stair && Q.storeys <= 1.5) P = Q; }
    if (!P) return false;
    const lod = new T3.LOD(), full = new T3.Mesh(H.buildGeometry(P, 0), ctx.KIT.MAT), far = new T3.Mesh(H.buildGeometry(P, 1), ctx.KIT.MAT);
    full.castShadow = full.receiveShadow = far.castShadow = far.receiveShadow = true;
    lod.addLevel(full, 0); lod.addLevel(far, 110);
    lod.position.set(p[0], y, p[1]); lod.rotation.y = -Math.atan2(e[1], e[0]); lod.name = 'fort-guardhouse';
    ctx.extra.push(lod); return true;
  }
  // (18 December 2026, owner: «com pot ser que hi hagin aquestes cases tan horribles?») a Vauban powder magazine, at
  // the detail of the villages' houses: ashlar walls with quoins and a chamfered plinth, three stepped buttresses a side
  // with sloped stone caps, chicane vents between them, a moulded cornice, a steep roof of stone slabs (lauzes) with its
  // ridge between two gables that rise over it under raking copings and kneelers, a heavy door in a dressed surround
  // with iron straps, an oculus in each gable, a lightning rod; round it a rubble enclosure wall with a saddle-back
  // coping, corner piers and a gate between two piers with ball finials, its leaves open. footprint w x d centred at p
  // (2D), w along e, door and gate at +e; y: the terreplein. The walls are masonry patches (far flat stones, near relief
  // stones in the fort's chunks); the roof slabs and the ironwork are near-only items of the same chunks, the far roof a
  // plain deck in the fort's mesh: no draw call of its own. Returns the polyline of its path's start (door -> gate).
  const MAG = { H: 3.25, rise: 3.0, ov: 0.38, bw: 0.62, en: 2.25, eh: 1.95, et: 0.45, gate: 1.9 };
  const SLAB = ['#76726b', '#6d6964', '#7f7a71', '#68655f', '#7a756c', '#716d67'];   // stone slabs, a cool grey (the warm sun turns them brown)
  function magazine(ctx, p, e, w, d, y, k0 = 1) {
    const { B, T3 } = ctx, q = perp(e), W = w / 2, D = d / 2, M = MAG, at = (u, v) => add(add(p, mul(e, u)), mul(q, v)), P3 = (u, v, h) => h3(at(u, v), h);
    const pal = PAL.bld, mort = pal.m, cap = '#c9bea2', yH = y + M.H, ov = M.ov, yE = yH - 0.16, k = (y + M.H + M.rise - yE) / (D + ov), yRid = y + M.H + M.rise;
    const roofY = v => yE + k * (D + ov - Math.abs(v));                                 // the roof's surface above (u, v)
    const vOf = (x, z) => dot(sub([x, z], p), q), N = (u, v) => [u * e[0] + v * q[0], 0, u * e[1] + v * q[1]];
    const skin = ctx.skin, seed = Math.round(p[0] * 7 + p[1] * 13);
    // the walls: the mortar behind, the stones as patches
    const vents = [-1.2, 1.2], ventH = [y + 1.05, y + 1.85];
    for (const sg of [-1, 1]) {
      const A = at(-W, sg * D), Z = at(W, sg * D);
      B.quad(h3(A, y - 0.3), h3(Z, y - 0.3), h3(Z, yH), h3(A, yH), mort, N(0, sg));
      wallPatch(skin, 'dressed', pal, A, Z, A, Z, () => yH - 0.02, () => y + 0.38, [sg * q[0], sg * q[1]], { q0: true, q1: true, seed: seed + sg * 3, holes: vents.map(u => [u + W - 0.24, u + W + 0.24, ventH[0] - 0.2, ventH[1] + 0.25]) });
    }
    for (const sg of [-1, 1]) {
      const A = at(sg * W, -D), Z = at(sg * W, D), apex = at(sg * W, 0);
      if (sg < 0) B.quad(h3(A, y - 0.3), h3(Z, y - 0.3), h3(Z, yH), h3(A, yH), mort, N(sg, 0));
      else for (const [v0, v1, h0] of [[-D, -0.6, y - 0.3], [0.6, D, y - 0.3], [-0.6, 0.6, y + 2.0]]) B.quad(P3(W, v0, h0), P3(W, v1, h0), P3(W, v1, yH), P3(W, v0, yH), mort, N(1, 0));
      { const yv = roofY(D) + 0.02, L2 = h3(A, yv), R2 = h3(Z, yv), Ap = h3(apex, yRid + 0.05);
        B.tri(h3(A, yH), h3(Z, yH), Ap, mort, N(sg, 0)); B.tri(h3(A, yH), Ap, L2, mort, N(sg, 0)); B.tri(h3(Z, yH), R2, Ap, mort, N(sg, 0)); }
      for (const s2 of [-1, 1]) B.quad(h3(at(sg * W, s2 * D), yH), h3(at(sg * W, s2 * (D + ov)), yE), h3(at(sg * W, s2 * (D + ov)), roofY(D + ov) + 0.05), h3(at(sg * W, s2 * D), roofY(D) + 0.05), mort, N(sg, 0));
      const holes = [[D - 0.42, D + 0.42, yRid - 1.82, yRid - 0.98]];
      if (sg > 0) holes.push([D - 0.92, D + 0.92, y - 0.5, y + 2.6]);
      wallPatch(skin, 'dressed', pal, A, Z, A, Z, () => yRid + 0.05, () => y + 0.38, [sg * e[0], sg * e[1]], { q0: true, q1: true, seed: seed + 11 + sg, holes, cap: (x, z) => Math.min(yRid, roofY(vOf(x, z))) - 0.05 });
    }
    // the corners: a bead of mortar 0.1 m square down every convex edge closes the joint between the two faces' stones
    const bead = (pt, h0, h1) => B.geo(new T3.BoxGeometry(0.1, h1 - h0, 0.1), pt[0], (h0 + h1) / 2, pt[1], -Math.atan2(e[1], e[0]), mort);
    for (const su of [-1, 1]) for (const sv of [-1, 1]) bead(at(su * W, sv * D), y - 0.2, yH);
    for (const sv of [-1, 1]) for (const u of [-2.45, 0, 2.45]) for (const su of [-1, 1]) { bead(at(u + su * M.bw / 2, sv * (D + 1.0)), y - 0.2, y + 1.45); bead(at(u + su * M.bw / 2, sv * (D + 0.58)), y + 1.78, y + 2.55); }
    // the plinth: a course of larger, darker stone 0.12 m proud, chamfered back to the wall (cut at the door)
    const pl = 0.13, yP = y + 0.38;
    for (const [u0, v0, u1, v1, nu, nv, xa, xb] of [[-W, -D, W, -D, 0, -1, 1, 1], [W, D, -W, D, 0, 1, 1, 1], [-W, D, -W, -D, -1, 0, 1, 1], [W, -D, W, -0.9, 1, 0, 1, 0], [W, 0.9, W, D, 1, 0, 0, 1]]) {
      const a0 = at(u0, v0), b0 = at(u1, v1), dr = nrm(sub(b0, a0)), n2 = [nu * e[0] + nv * q[0], nu * e[1] + nv * q[1]], a = add(sub(a0, mul(dr, pl * xa)), mul(n2, pl)), b = add(add(b0, mul(dr, pl * xb)), mul(n2, pl));
      B.quad(h3(a, y - 0.3), h3(b, y - 0.3), h3(b, yP), h3(a, yP), pal.s[3], N(nu, nv), 0.92 * k0);
      B.quad(h3(a, yP), h3(b, yP), h3(b0, yP + 0.12), h3(a0, yP + 0.12), cap, [n2[0] * 0.7, 0.7, n2[1] * 0.7], 0.95);
      for (const [A, s2] of [[a, -1], [b, 1]]) if (s2 < 0 ? !xa : !xb) { const W2 = s2 < 0 ? a0 : b0; B.quad(h3(sub(A, mul(n2, pl)), y - 0.3), h3(A, y - 0.3), h3(A, yP), h3(W2, yP + 0.12), pal.s[3], [dr[0] * s2, 0, dr[1] * s2], 0.85); }
      const Lp = len(sub(b, a));
      for (let s = 0.5 + hash(seed, u0) * 0.4; s < Lp - 0.3; s += 0.8 + hash(s, seed + v0) * 0.6) { const m = add(lerp(a, b, s / Lp), mul(n2, 0.006));   // its joints
        B.quad(h3(m, y - 0.05), h3(add(m, mul(dr, 0.04)), y - 0.05), h3(add(m, mul(dr, 0.04)), yP - 0.02), h3(m, yP - 0.02), mort, N(nu, nv)); }
    }
    // the buttresses: two stages, each with a sloped stone cap
    const bw = M.bw / 2, stages = [[1.0, y - 0.3, y + 1.45, 0.58, y + 1.78], [0.58, y + 1.78, y + 2.55, 0, y + 3.05]];
    for (const sg of [-1, 1]) for (const u of [-2.45, 0, 2.45]) for (const [pr, ya, yb, pr2, yc] of stages) {
      const F0 = at(u - bw, sg * (D + pr)), F1 = at(u + bw, sg * (D + pr)), W0 = at(u - bw, sg * D), W1 = at(u + bw, sg * D), C0 = at(u - bw, sg * (D + pr2)), C1 = at(u + bw, sg * (D + pr2));
      B.quad(h3(F0, ya), h3(F1, ya), h3(F1, yb), h3(F0, yb), mort, N(0, sg));
      for (const [Wq, Fq, Cq, s2] of [[W0, F0, C0, -1], [W1, F1, C1, 1]]) { B.quad(h3(Wq, ya), h3(Fq, ya), h3(Fq, yb), h3(Cq, yc), mort, N(s2, 0)); if (pr2 > 0) B.quad(h3(Wq, ya), h3(Cq, yc), h3(Cq, yc), h3(Wq, yc), mort, N(s2, 0)); }
      wallPatch(skin, 'dressed', pal, F0, F1, F0, F1, () => yb - 0.02, () => ya + (ya < y ? 0.68 : 0), [sg * q[0], sg * q[1]], { seed: seed + u * 5 + sg + ya, noTufts: ya > y });
      for (const [Wq, Fq, s2] of [[W0, F0, -1], [W1, F1, 1]]) wallPatch(skin, 'dressed', pal, Wq, Fq, Wq, Fq, () => yc - 0.04, () => ya + (ya < y ? 0.68 : 0), [s2 * e[0], s2 * e[1]], { seed: seed + u * 7 + s2 * 3 + ya, noTufts: true, cap: (x, z) => { const t = Math.abs(vOf(x, z)) - D; return t <= pr2 ? yc : yc + (yb - yc) * (t - pr2) / Math.max(0.01, pr - pr2); } });
      // the cap: a slab 0.07 m proud of the faces, sloped from the face's top to the wall (or the upper stage)
      const o = 0.07, Fo0 = at(u - bw - o, sg * (D + pr + o)), Fo1 = at(u + bw + o, sg * (D + pr + o)), Co0 = at(u - bw - o, sg * (D + pr2)), Co1 = at(u + bw + o, sg * (D + pr2)), nn = V3.nrm([sg * q[0] * (yc - yb), pr - pr2, sg * q[1] * (yc - yb)]);
      B.quad(h3(Fo0, yb + 0.1), h3(Fo1, yb + 0.1), h3(Co1, yc + 0.1), h3(Co0, yc + 0.1), cap, nn, 0.98);
      B.quad(h3(Fo0, yb - 0.04), h3(Fo1, yb - 0.04), h3(Fo1, yb + 0.1), h3(Fo0, yb + 0.1), cap, N(0, sg), 0.9);
      B.quad(h3(Fo0, yb - 0.04), h3(Fo1, yb - 0.04), h3(F1, yb - 0.04), h3(F0, yb - 0.04), cap, [0, -1, 0], 0.7);
      for (const [A, Cq, s2] of [[Fo0, Co0, -1], [Fo1, Co1, 1]]) B.quad(h3(A, yb - 0.04), h3(Cq, yc - 0.04), h3(Cq, yc + 0.1), h3(A, yb + 0.1), cap, N(s2, 0), 0.85);
    }
    // the chicane vents: a dark slit in a dressed surround with a sill
    for (const sg of [-1, 1]) for (const u of vents) {
      const o = sg * (D + 0.02), a = at(u - 0.07, o), b = at(u + 0.07, o);
      B.quad(h3(a, ventH[0]), h3(b, ventH[0]), h3(b, ventH[1]), h3(a, ventH[1]), '#2a2622', N(0, sg));
      for (const [u0, u1, h0, h1] of [[-0.24, -0.07, ventH[0], ventH[1]], [0.07, 0.24, ventH[0], ventH[1]], [-0.24, 0.24, ventH[1], ventH[1] + 0.24], [-0.28, 0.28, ventH[0] - 0.18, ventH[0]]]) {
        const pr = u1 - u0 > 0.5 ? 0.12 : 0.08, A0 = at(u + u0, sg * D), A1 = at(u + u1, sg * D), F0 = at(u + u0, sg * (D + pr)), F1 = at(u + u1, sg * (D + pr));
        B.quad(h3(F0, h0), h3(F1, h0), h3(F1, h1), h3(F0, h1), pal.q, N(0, sg), 0.96);
        B.quad(h3(A0, h1), h3(A1, h1), h3(F1, h1), h3(F0, h1), pal.q, UP, 1.04);
        B.quad(h3(A0, h0), h3(A1, h0), h3(F1, h0), h3(F0, h0), pal.q, [0, -1, 0], 0.7);
        for (const [Aq, Fq, s2] of [[A0, F0, -1], [A1, F1, 1]]) B.quad(h3(Aq, h0), h3(Fq, h0), h3(Fq, h1), h3(Aq, h1), pal.q, N(s2, 0), 0.85);
      }
    }
    // the cornice under the eaves: a moulded band, its underside chamfered back to the wall
    for (const sg of [-1, 1]) {
      const a0 = at(-W - 0.12, sg * D), a1 = at(W + 0.12, sg * D), b0 = at(-W - 0.12, sg * (D + 0.24)), b1 = at(W + 0.12, sg * (D + 0.24));
      B.quad(h3(a0, yH - 0.42), h3(a1, yH - 0.42), h3(b1, yH - 0.2), h3(b0, yH - 0.2), cap, [sg * q[0] * 0.7, -0.7, sg * q[1] * 0.7], 0.8);
      B.quad(h3(b0, yH - 0.2), h3(b1, yH - 0.2), h3(b1, yH + 0.06), h3(b0, yH + 0.06), cap, N(0, sg), 0.97);
      for (const [A, Bq, s2] of [[a0, b0, -1], [a1, b1, 1]]) B.quad(h3(A, yH - 0.42), h3(Bq, yH - 0.2), h3(Bq, yH + 0.06), h3(A, yH + 0.06), cap, N(s2, 0), 0.85);
    }
    // the roof's deck (far: the slabs' average colour; near the slabs cover it), its eaves edge and soffit, the ridge
    const ur = W - 0.06;
    for (const sg of [-1, 1]) {
      const E0 = P3(-ur, sg * (D + ov), yE), E1 = P3(ur, sg * (D + ov), yE), R0 = P3(-ur, 0, yRid), R1 = P3(ur, 0, yRid), nr = V3.nrm([sg * q[0] * k, 1, sg * q[1] * k]);
      B.quad(E0, E1, R1, R0, '#716d66', nr, sg > 0 ? 0.92 : 1);
      B.quad(P3(-ur, sg * (D + ov), yE - 0.16), P3(ur, sg * (D + ov), yE - 0.16), E1, E0, '#6d675d', N(0, sg), 0.85);
      B.quad(P3(-ur, sg * (D + ov), yE - 0.16), P3(ur, sg * (D + ov), yE - 0.16), P3(ur, sg * D, yH - 0.05), P3(-ur, sg * D, yH - 0.05), '#5e584f', [0, -1, 0]);
    }
    for (const sg of [-1, 1]) B.quad(P3(-ur, sg * 0.17, yRid - 0.05), P3(ur, sg * 0.17, yRid - 0.05), P3(ur, 0, yRid + 0.15), P3(-ur, 0, yRid + 0.15), '#9b9486', [sg * q[0], 1.2, sg * q[1]], sg > 0 ? 0.92 : 1.02);
    // the gables' raking copings (0.55 m deep, standing 0.22 m over the slabs), the kneelers at the eaves, the apex stone
    for (const sg of [-1, 1]) {
      const u0 = sg * (W + 0.08), u1 = sg * (W - 0.5), yC = v => roofY(v) + 0.24;
      for (const s2 of [-1, 1]) {
        const v0 = s2 * (D + ov - 0.05), v1 = 0, A0 = P3(u0, v0, yC(v0)), A1 = P3(u0, v1, yC(v1)), B0 = P3(u1, v0, yC(v0)), B1 = P3(u1, v1, yC(v1)), nn = V3.nrm([s2 * q[0] * k, 1, s2 * q[1] * k]);
        B.quad(A0, A1, B1, B0, cap, nn, 0.98);
        B.quad(P3(u0, v0, yC(v0) - 0.44), P3(u0, v1, yC(v1) - 0.44), A1, A0, cap, N(sg, 0), 0.9);
        B.quad(P3(u1, v0, yC(v0) - 0.3), P3(u1, v1, yC(v1) - 0.3), B1, B0, cap, N(-sg, 0), 0.82);
        B.quad(P3(u0, v0, yC(v0) - 0.44), P3(u0, v1, yC(v1) - 0.44), P3(u1, v1, yC(v1) - 0.3), P3(u1, v0, yC(v0) - 0.3), cap, [0, -1, 0], 0.7);
        const kn = new T3.BoxGeometry(0.72, 0.5, 0.62), km = at(sg * (W - 0.2), s2 * (D + ov - 0.25)); B.geo(kn, km[0], yE + 0.18, km[1], -Math.atan2(e[1], e[0]), cap, 0.95);
      }
      const ap = at(sg * (W - 0.2), 0); B.geo(new T3.BoxGeometry(0.62, 0.36, 0.5), ap[0], yRid + 0.42, ap[1], -Math.atan2(e[1], e[0]), cap);
      B.geo(new T3.IcosahedronGeometry(0.17, 0), ap[0], yRid + 0.78, ap[1], 0, cap, 0.95);
      // the oculus: a dark round vent in a ring of dressed stone
      const oc = at(sg * (W + 0.03), 0), yo = yRid - 1.4;
      const ring = new T3.CylinderGeometry(0.4, 0.4, 0.1, 8); ring.rotateZ(Math.PI / 2); B.geo(ring, oc[0], yo, oc[1], -Math.atan2(e[1], e[0]), pal.q);
      const dk = new T3.CylinderGeometry(0.22, 0.22, 0.12, 8); dk.rotateZ(Math.PI / 2); B.geo(dk, oc[0] + e[0] * sg * 0.02, yo, oc[1] + e[1] * sg * 0.02, -Math.atan2(e[1], e[0]), '#2a2622');
    }
    // the door, deep in the gable (+e), in a surround of dressed stone with a keystone, a step before it
    { const dw = 0.6, dh = 2.0, rec = 0.28, ang = -Math.atan2(e[1], e[0]);
      B.quad(P3(W - rec, -dw, y + 0.4), P3(W - rec, dw, y + 0.4), P3(W - rec, dw, y + dh), P3(W - rec, -dw, y + dh), '#4a3626', N(1, 0));
      for (const s2 of [-1, 1]) B.quad(P3(W, s2 * dw, y + 0.4), P3(W - rec, s2 * dw, y + 0.4), P3(W - rec, s2 * dw, y + dh), P3(W, s2 * dw, y + dh), mort, N(0, -s2), 0.8);
      B.quad(P3(W, -dw, y + dh), P3(W, dw, y + dh), P3(W - rec, dw, y + dh), P3(W - rec, -dw, y + dh), mort, [0, -1, 0], 0.6);
      B.quad(P3(W, -dw, y + 0.4), P3(W, dw, y + 0.4), P3(W - rec, dw, y + 0.4), P3(W - rec, -dw, y + 0.4), pal.q, UP);
      for (const [v0, v1, h0, h1, pr] of [[-dw - 0.3, -dw, y + 0.38, y + dh, 0.1], [dw, dw + 0.3, y + 0.38, y + dh, 0.1], [-dw - 0.36, dw + 0.36, y + dh, y + dh + 0.38, 0.13]]) {
        const m = at(W + pr / 2 - 0.02, (v0 + v1) / 2), g = new T3.BoxGeometry(pr + 0.04, h1 - h0, v1 - v0); B.geo(g, m[0], (h0 + h1) / 2, m[1], ang, pal.q, 0.98); }
      for (const h of [0.5, 1.05, 1.6]) { const m = at(W + 0.08, -dw - 0.15), g = new T3.BoxGeometry(0.03, 0.02, 0.3); B.geo(g, m[0], y + h + 0.3, m[1], ang, '#8a8070'); const m2 = at(W + 0.08, dw + 0.15); B.geo(g, m2[0], y + h + 0.3, m2[1], ang, '#8a8070'); }   // the surround's joints
      { const m = at(W + 0.1, 0), g = new T3.BoxGeometry(0.2, 0.5, 0.36); B.geo(g, m[0], y + dh + 0.22, m[1], ang, pal.q, 1.06); }
      { const m = at(W + 0.45, 0), g = new T3.BoxGeometry(0.55, 0.42, 1.7); B.geo(g, m[0], y + 0.12, m[1], ang, pal.s[3], 0.95); }   // the step
      const near = B2 => {                                                         // the near-only ironwork and boards
        for (const v of [-0.3, 0, 0.3]) { const a = P3(W - rec + 0.01, v - 0.012, 0), g = new T3.BoxGeometry(0.02, dh - 0.45, 0.02); B2.geo(g, a[0], y + 0.4 + (dh - 0.4) / 2, a[2], ang, '#3d2c1f'); }
        for (const h of [0.75, 1.45, 1.85]) { const m = at(W - rec + 0.03, -0.05), g = new T3.BoxGeometry(0.03, 0.08, 1.05); B2.geo(g, m[0], y + h, m[1], ang, '#26262a'); }
        for (const h of [0.75, 1.45, 1.85]) for (const v of [-0.4, -0.1, 0.2, 0.45]) { const m = at(W - rec + 0.05, v); B2.geo(new T3.BoxGeometry(0.03, 0.04, 0.04), m[0], y + h, m[1], ang, '#1f1f22'); }
        { const m = at(W - rec + 0.05, 0.42); B2.geo(new T3.BoxGeometry(0.04, 0.16, 0.1), m[0], y + 1.15, m[1], ang, '#26262a'); }
      };
      skin.push({ draw: near, T0: p, T1: p });
    }
    // the near-only roof: slabs in courses from the eave, each a raised lower edge, staggered, with a little variation
    { const T = Math.hypot(D + ov, yRid - yE), Ls = 0.42, rows = Math.floor(T / Ls);
      const roofNear = B2 => {
        for (const sg of [-1, 1]) {
          const S = V3.nrm([-sg * q[0] * (D + ov), yRid - yE, -sg * q[1] * (D + ov)]), Nn = V3.nrm([sg * q[0] * k, 1, sg * q[1] * k]), E = h3(at(0, sg * (D + ov)), yE);
          const SP = (u, t, dd) => [E[0] + e[0] * u + S[0] * t + Nn[0] * dd, E[1] + S[1] * t + Nn[1] * dd, E[2] + e[1] * u + S[2] * t + Nn[2] * dd];
          for (let r = 0; r < rows; r++) {
            const t0 = r * Ls, t1 = Math.min(T - 0.12, t0 + Ls + 0.08); if (t1 <= t0) continue;
            let u = -ur - hash(r, seed + sg) * 0.4;
            while (u < ur - 0.05) {
              const sw = 0.42 + hash(u * 3 + r, seed) * 0.5, a = Math.max(-ur, u), b = Math.min(ur, u + sw); u += sw; if (b - a < 0.12) continue;
              const ci = Math.floor(hash(a * 5 + r * 1.7, sg + seed) * SLAB.length), kk = 0.88 + hash(r, a * 3) * 0.2, lo = 0.1, j = (hash(r * 9, sg) - 0.5) * 0.04;
              const c0 = SP(a, t0 + j, lo), c1 = SP(b, t0 + j, lo), c2 = SP(b, t1, 0.03), c3 = SP(a, t1, 0.03);
              B2.quad(c0, c1, c2, c3, SLAB[ci], Nn, kk);
              B2.quad(SP(a, t0 + j, 0.0), SP(b, t0 + j, 0.0), c1, c0, SLAB[ci], [-S[0], -S[1], -S[2]], kk * 0.62);
            }
          }
          for (let u = -ur; u < ur - 0.1; u += 0.48) { const a = u + 0.02, b = Math.min(ur, u + 0.46);                       // the ridge's capping stones
            const r0 = h3(at(a, 0), yRid + 0.17), r1 = h3(at(b, 0), yRid + 0.17), s0 = h3(at(a, sg * 0.21), yRid - 0.02), s1 = h3(at(b, sg * 0.21), yRid - 0.02);
            B2.quad(r0, r1, s1, s0, '#a29b8c', V3.nrm([sg * q[0], 1.1, sg * q[1]]), 0.94 + hash(u, sg) * 0.12); }
        }
        // the lightning rod on the ridge at the back gable, its iron stay
        const lr = at(-W + 0.75, 0); rod(B2, T3, [lr[0], yRid + 0.1, lr[1]], [lr[0], yRid + 2.1, lr[1]], 0.035, 0.018, '#2f3034', 4);
        rod(B2, T3, [lr[0], yRid + 0.15, lr[1]], [lr[0] + e[0] * 0.5, yRid + 0.15, lr[1] + e[1] * 0.5], 0.02, 0.02, '#2f3034', 3);
      };
      skin.push({ draw: roofNear, T0: at(-W, 0), T1: at(W, 0) });
    }
    // the enclosure: a rubble wall under a saddle-back coping, piers at the corners, a gate at +e
    const en = M.en, eh = y + M.eh, et = M.et, ex = W + en, ez = D + en, gh = M.gate / 2;
    const runs = [[[-ex, -ez], [ex, -ez], [0, -1]], [[ex, ez], [-ex, ez], [0, 1]], [[-ex, ez], [-ex, -ez], [-1, 0]], [[ex, -ez], [ex, -gh - 0.3], [1, 0]], [[ex, gh + 0.3], [ex, ez], [1, 0]]];
    for (const [[u0, v0], [u1, v1], [nu, nv]] of runs) {
      const o = [nu * e[0] + nv * q[0], nu * e[1] + nv * q[1]], A = at(u0, v0), Z = at(u1, v1), Ai = add(A, mul(o, -et)), Zi = add(Z, mul(o, -et));
      B.quad(h3(A, y - 0.3), h3(Z, y - 0.3), h3(Z, eh), h3(A, eh), mort, [o[0], 0, o[1]]);
      B.quad(h3(Ai, y - 0.3), h3(Zi, y - 0.3), h3(Zi, eh), h3(Ai, eh), mort, [-o[0], 0, -o[1]]);
      wallPatch(skin, 'rubbleS', PAL.bld, A, Z, A, Z, () => eh - 0.03, () => y - 0.3, o, { seed: seed + 41 + u0 * 3 + v0 });
      wallPatch(skin, 'rubbleS', PAL.bld, Ai, Zi, Ai, Zi, () => eh - 0.03, () => y - 0.3, [-o[0], -o[1]], { seed: seed + 43 + u0 * 5 + v0 });
      const Ao = add(A, mul(o, 0.07)), Zo = add(Z, mul(o, 0.07)), Aq = add(Ai, mul(o, -0.07)), Zq = add(Zi, mul(o, -0.07)), Am = add(A, mul(o, -et / 2)), Zm = add(Z, mul(o, -et / 2));
      B.quad(h3(Ao, eh - 0.06), h3(Zo, eh - 0.06), h3(Zm, eh + 0.2), h3(Am, eh + 0.2), cap, [o[0], 1.4, o[1]], 0.98);
      B.quad(h3(Aq, eh - 0.06), h3(Zq, eh - 0.06), h3(Zm, eh + 0.2), h3(Am, eh + 0.2), cap, [-o[0], 1.4, -o[1]], 0.9);
      B.quad(h3(Ao, eh - 0.14), h3(Zo, eh - 0.14), h3(Zo, eh - 0.06), h3(Ao, eh - 0.06), cap, [o[0], 0, o[1]], 0.85);
      B.quad(h3(Aq, eh - 0.14), h3(Zq, eh - 0.14), h3(Zq, eh - 0.06), h3(Aq, eh - 0.06), cap, [-o[0], 0, -o[1]], 0.8);
    }
    const ang = -Math.atan2(e[1], e[0]), pier = (u, v, s, h) => { const m = at(u, v);
      B.geo(new T3.BoxGeometry(s, h - y + 0.3, s), m[0], (h + y - 0.3) / 2, m[1], ang, pal.s[2], 0.98);
      B.geo(new T3.BoxGeometry(s + 0.14, 0.14, s + 0.14), m[0], h + 0.07, m[1], ang, cap);
      B.geo(new T3.ConeGeometry((s + 0.04) * 0.7, 0.24, 4), m[0], h + 0.26, m[1], ang + Math.PI / 4, cap, 0.94); };
    for (const [u, v] of [[-ex, -ez], [ex, -ez], [ex, ez], [-ex, ez]]) pier(u - Math.sign(u) * (et / 2 - 0.12), v - Math.sign(v) * (et / 2 - 0.12), 0.7, eh + 0.22);
    for (const s2 of [-1, 1]) { const pu = ex - et / 2, pv = s2 * (gh + 0.3); pier(pu, pv, 0.62, eh + 0.6); const m = at(pu, pv);
      B.geo(new T3.IcosahedronGeometry(0.2, 0), m[0], eh + 0.6 + 0.48, m[1], 0, cap);
      // the gate's leaves, open inward against the wall
      const hg = at(pu - 0.1, s2 * (gh - 0.02)), lw = gh - 0.08;
      const ld = nrm(add(mul(e, -Math.cos(1.2)), mul(q, -s2 * Math.sin(1.2)))), tip = add(hg, mul(ld, lw)), mm = lerp(hg, tip, 0.5);
      B.geo(new T3.BoxGeometry(lw, 1.55, 0.06), mm[0], y + 0.95, mm[1], -Math.atan2(ld[1], ld[0]), '#6a4d32', 0.95);
      for (const hh of [0.45, 1.45]) B.geo(new T3.BoxGeometry(lw, 0.1, 0.09), mm[0], y + hh, mm[1], -Math.atan2(ld[1], ld[0]), '#4f3926'); }
    return [at(W + 0.75, 0), at(ex + 0.6, 0)];
  }
  // the bastions' gorges: one building each where it fits on the terreplein (TP: its parts), well inside the parapet's
  // back (parBack) and the talus' edge; a magazine every third bastion, barracks or a store in turn
  function bastionBuildings(ctx, TP, parBack, brick) {
    const { plan, G, B, T3, sd } = ctx, P = plan.P, nF = plan.F.length, c = plan.c, out = [];
    const inTP = p => TP.some(pg => inPoly(p[0], p[1], pg)), placed = [];
    for (let j = 0; j < nF; j++) {
      const S = plan.M[j * 5]; if (plan.gates.some(g => len(sub(g.p, S)) < 26)) continue;
      const inw = nrm(sub(c, S)), e = perp(inw), kinds = j % 3 === 0 ? ['magazine', 'guard'] : j % 3 === 1 ? ['guard'] : [];   // (round 6) the v5 references: open gun platforms, few and low buildings
      let done = false;
      for (const kind of kinds) { if (done) break;
        const [w, d] = { magazine: [7.2, 4.6], barracks: [12, 4.6], store: [5.2, 3.6], guard: [6.4, 4.6] }[kind], m = kind === 'magazine' ? MAG.en + 0.45 : 0.6;
        for (let t = 10; t < 34 && !done; t += 1) {
          const p = add(S, mul(inw, t)), cs = [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]].map(([u, v]) => add(add(p, mul(e, u * (w / 2 + m))), mul(inw, v * (d / 2 + m))));
          if (!cs.every(inTP) || cs.some(q => polyDist(q[0], q[1], parBack) < 1.2 || polyDist(q[0], q[1], plan.inTer) < 0.6)) continue;
          if (plan.gates.some(g => { const v = sub(p, g.p); return Math.abs(dot(v, perp(g.d))) < P.passHW + w / 2 + 2 && dot(v, g.d) > -40; })) continue;
          if ((ctx.guns || []).filter(g => { const v = sub(g.q, p); return Math.abs(dot(v, e)) < w / 2 + 2.4 && Math.abs(dot(v, inw)) < d / 2 + 2.4; }).length > 1) continue;   // (round 6) one gun at most makes way for it
          if (kind === 'magazine') {
            // (18 December 2026) the magazine at the houses' detail; its door and gate face the side of the bastion
            // nearer the town's centre... the gate (+e) is turned to the side with more room, and a path of trodden
            // earth runs from its door out of the gate and along the gorge to the town
            const room = sg => { let t2 = 0; for (; t2 < 20; t2 += 0.5) { const qq = add(p, mul(e, sg * (w / 2 + m + t2))); if (!inTP(qq) || polyDist(qq[0], qq[1], parBack) < 1.5) break; } return t2; };
            const ee = room(1) >= room(-1) ? e : mul(e, -1), y0 = G(p[0], p[1]) + P.Ht;
            const st = magazine(ctx, p, ee, w, d, y0, 0.96 + hash(j, sd) * 0.08), path = st.slice();
            let cur = add(st[1], mul(ee, 1.6)); path.push(cur);
            for (let k = 0; k < 40; k++) { const nx = add(cur, mul(inw, 1)); if (!inTP(nx) || polyDist(nx[0], nx[1], plan.inTer) < 1.2) break; cur = nx; }
            if (len(sub(cur, path[path.length - 1])) > 0.5) path.push(cur);
            (ctx.paths || (ctx.paths = [])).push([path, 0.8]);
            (ctx.blocks || (ctx.blocks = [])).push([p, e, w + 2 * (MAG.en + 0.3), d + 2 * (MAG.en + 0.3), 2.6]);
          } else {
            if (!(kind === 'guard' && guardHouse(ctx, p, e, w, d, G(p[0], p[1]) + P.Ht, brick))) building(B, T3, p, e, w, d, G(p[0], p[1]) + P.Ht, kind, brick, 0.96 + hash(j, sd) * 0.08);
            (ctx.blocks || (ctx.blocks = [])).push([p, e, w, d]);
          }
          placed.push([kind, j]); done = true;
        }
      }
    }
    plan.buildings = placed;
    // (18 December 2026) a sentry box behind the parapet at each bastion's salient that has none of the gates near it,
    // facing the town, with a short path of trodden earth to the gun way
    for (let j = 0; j < nF; j++) {
      const S = plan.M[j * 5]; if (plan.gates.some(g => len(sub(g.p, S)) < 26)) continue;
      const inw = nrm(sub(c, S));
      for (let t = 6; t < 16; t += 0.5) {
        const p = add(S, mul(inw, t)); if (!inTP(p) || polyDist(p[0], p[1], parBack) < 1.6) continue;
        if ([[0.9, 0.9], [-0.9, 0.9], [0.9, -0.9], [-0.9, -0.9]].some(([a, b]) => !inTP(add(p, [a, b])))) continue;
        if ((ctx.guns || []).some(g => len(sub(g.q, p)) < 3.4) || (ctx.blocks || []).some(([bp, e, w, d]) => { const v = sub(p, bp); return Math.abs(dot(v, e)) < w / 2 + 3 && Math.abs(dot(v, perp(e))) < d / 2 + 3; })) break;
        if ((plan.spec.keep || []).some(k => Math.hypot(p[0] - k[0], p[1] - k[1]) < k[2] + 2.5)) break;
        sentryBox(B, T3, p, inw, G(p[0], p[1]) + P.Ht);
        (ctx.props || (ctx.props = [])).push(p);
        out.push(p); break;
      }
    }
    plan.sentries = out.length;
    plan.blocks = (ctx.blocks || []).map(([p, e, w, d]) => [p.map(v => +v.toFixed(1)), e.map(v => +v.toFixed(3)), w, d]);
  }
  // the gate of a bastioned front: the passage through the rampart, the gatehouse on the escarp, the bridge and the
  // drawbridge over the ditch
  function gateVauban(ctx, g) {
    const { plan, G, B, T3 } = ctx, P = plan.P, q = perp(g.d), Hc = P.Hc, Ht = P.Ht, brick = plan.spec.stone === 'brick', earthen = plan.spec.finish === 'earth';
    const at = (u, v) => add(add(g.p, mul(g.d, u)), mul(q, v)), ang = Math.atan2(g.d[1], g.d[0]);
    // the retaining walls of the passage, from the gatehouse's back to the inner foot of the rampart
    const inner = rayHit(g.p, mul(g.d, -1), plan.inToe) || 14;
    const topAt = (p) => { const dM = polyDist(p[0], p[1], plan.M), pr = earthen ? P.parapetEarth : P.parapet; if (dM < -pr[pr.length - 1][0]) { for (let k = 1; k < pr.length; k++) if (-pr[k][0] >= dM) { const a = pr[k - 1], b = pr[k], t = (dM + a[0]) / (a[0] - b[0]); return Hc + a[1] + (b[1] - a[1]) * t; } }
      if (inPoly(p[0], p[1], plan.inTer)) { const dT = polyDist(p[0], p[1], plan.inTer); return Math.max(-0.3, Ht - dT / P.talusIn * (Ht + 0.3)); } return Ht; };
    for (const side of [-1, 1]) {
      let prev = null;
      for (let u = -5.2; u >= -inner - 0.01; u -= 1) {
        const p = at(Math.max(u, -inner), side * P.passHW), top = G(p[0], p[1]) + topAt(p), bot = G(p[0], p[1]) - 0.3;
        if (prev) B.quad(h3(prev.p, prev.bot), h3(p, bot), h3(p, top), h3(prev.p, prev.top), earthen ? COL.earthBank : PAL.stone.m, [-side * q[0], 0, -side * q[1]]);
        prev = { p, top, bot };
      }
      if (!earthen) { const A = at(-5.2, side * P.passHW), Z = at(-inner, side * P.passHW);         // its stones
        wallPatch(ctx.skin, 'ashlar', PAL.stone, A, Z, A, Z, (x, y) => G(x, y) + topAt([x, y]) - 0.05, (x, y) => G(x, y) - 0.3, [-side * q[0], -side * q[1]], { seed: 991 + side }); }
    }
    // the gatehouse: a pavilion of dressed stone with an arched gate, a pediment and a slate roof
    const gw = P.gateW, gd = 5.4, y0 = G(g.p[0], g.p[1]), base = floorOf(plan, G)(g.p[0], g.p[1]) - 0.3, top = y0 + Hc + 2.6;
    const sh = new T3.Shape(); sh.moveTo(-gw / 2, base - y0); sh.lineTo(gw / 2, base - y0); sh.lineTo(gw / 2, top - y0); sh.lineTo(-gw / 2, top - y0); sh.closePath();
    const hole = new T3.Path(), aw = 2.3, ah = 3.3; hole.moveTo(-aw, -0.05); hole.lineTo(aw, -0.05); hole.lineTo(aw, ah);
    for (let k = 1; k < 8; k++) { const a = k / 8 * Math.PI; hole.lineTo(aw * Math.cos(a), ah + aw * 0.55 * Math.sin(a)); }
    hole.lineTo(-aw, ah); hole.closePath(); sh.holes.push(hole);
    const eg = new T3.ExtrudeGeometry(sh, { depth: gd, bevelEnabled: false, curveSegments: 1 });
    eg.translate(0, 0, -gd); eg.rotateY(Math.PI / 2);                            // its depth along -x, the façade at x = 0, facing +x
    B.geo(eg, g.p[0], y0, g.p[1], -ang, PAL.stone.m);
    if (!earthen) {                                                                // the façade in rusticated courses, round the arch
      const yT = () => top - 0.05, yF = () => base, yA = () => y0 + ah + aw * 0.55 + 0.25, o = g.d;
      for (const [v0, v1, f] of [[-gw / 2, -aw - 0.05, yF], [aw + 0.05, gw / 2, yF], [-aw - 0.05, aw + 0.05, yA]]) { const A = at(0, v0), Z = at(0, v1); wallPatch(ctx.skin, 'rustic', PAL.stone, A, Z, A, Z, yT, f, o, { seed: 77, q0: true, q1: true, noTufts: f === yA }); }
    }
    // pilasters, cornice, pediment and roof
    const cornice = new T3.BoxGeometry(gd + 0.6, 0.35, gw + 0.6); { const m = at(-gd / 2 + 0.3, 0); B.geo(cornice, m[0], top + 0.17, m[1], -ang, COL.cordon); }
    for (const v of [-gw / 2 + 0.45, -aw - 0.55, aw + 0.55, gw / 2 - 0.45]) { const m = at(0.12, v); B.geo(new T3.BoxGeometry(0.3, top - y0 - 0.2, 0.55), m[0], y0 + (top - y0) / 2 - 0.1, m[1], -ang, COL.cordon); }
    const ped = new T3.Shape(); ped.moveTo(-gw / 2 - 0.2, 0); ped.lineTo(gw / 2 + 0.2, 0); ped.lineTo(0, 1.5); ped.closePath();
    const pg = new T3.ExtrudeGeometry(ped, { depth: 0.6, bevelEnabled: false }); pg.translate(0, 0, -0.3); pg.rotateY(Math.PI / 2); { const m = at(0.15, 0); B.geo(pg, m[0], top + 0.34, m[1], -ang, COL.cordon); }
    const roof = new T3.ConeGeometry(1, 1, 4, 1); roof.rotateY(Math.PI / 4); roof.scale((gd - 0.2) / 1.414, 2.1, (gw - 0.4) / 1.414); { const m = at(-gd / 2 - 0.2, 0); B.geo(roof, m[0], top + 0.35 + 1.05, m[1], -ang, COL.slate); }
    if (!earthen) {                                                                // (round 3) its back and its sides above the rampart, dressed too
      const yT = () => top - 0.05, yA = () => y0 + ah + aw * 0.55 + 0.25, back = mul(g.d, -1);
      for (const [v0, v1, f] of [[gw / 2, aw + 0.05, () => y0 - 0.3], [-aw - 0.05, -gw / 2, () => y0 - 0.3], [aw + 0.05, -aw - 0.05, yA]]) { const A = at(-gd, v0), Z = at(-gd, v1); wallPatch(ctx.skin, 'rustic', PAL.stone, A, Z, A, Z, yT, f, back, { seed: 79, q0: true, q1: true, noTufts: f === yA }); }
      for (const sg of [-1, 1]) { const A = at(-gd, sg * gw / 2), Z = at(0, sg * gw / 2); wallPatch(ctx.skin, 'rustic', PAL.stone, sg > 0 ? A : Z, sg > 0 ? Z : A, sg > 0 ? A : Z, sg > 0 ? Z : A, yT, () => y0 + Hc + 1.2, mul(q, sg), { seed: 83 + sg, q0: true, q1: true }); }
    }
    // (round 3) the inner portal: the passage leaves the rampart into the town under an arch in a dressed frontispiece
    // standing out of the inner talus, its cornice level with the parapet (reference: 9e_ref-town-street, the gate
    // tunnel in the rampart); the arch (5.4 m) is wider than the column's corridor through the works (2 x 2.8 m)
    if (!earthen && inner > gd + 4) {
      const pw = 2 * P.passHW + 4.6, pd = 2.4, pa = 2.7, ph = 3.5, yb = G(...at(-inner, 0)) - 0.7, pt = G(...at(-inner, 0)) + Ht + 1.1;
      const sh2 = new T3.Shape(); sh2.moveTo(-pw / 2, yb - y0); sh2.lineTo(pw / 2, yb - y0); sh2.lineTo(pw / 2, pt - y0); sh2.lineTo(-pw / 2, pt - y0); sh2.closePath();
      const yr = G(...at(-inner, 0)) - y0, h2 = new T3.Path(); h2.moveTo(-pa, yr - 0.3); h2.lineTo(pa, yr - 0.3); h2.lineTo(pa, yr + ph);
      for (let k = 1; k < 8; k++) { const a = k / 8 * Math.PI; h2.lineTo(pa * Math.cos(a), yr + ph + pa * 0.5 * Math.sin(a)); }
      h2.lineTo(-pa, yr + ph); h2.closePath(); sh2.holes.push(h2);
      const eg2 = new T3.ExtrudeGeometry(sh2, { depth: pd, bevelEnabled: false, curveSegments: 1 }); eg2.translate(0, 0, -pd); eg2.rotateY(Math.PI / 2);
      const m0 = at(-inner + pd, 0); B.geo(eg2, m0[0], y0, m0[1], -ang, PAL.stone.m);
      const yTp = () => pt - 0.05, yAp = () => y0 + yr + ph + pa * 0.5 + 0.2, fwd = mul(g.d, -1);
      for (const [v0, v1, f] of [[pw / 2, pa + 0.05, () => yb], [-pa - 0.05, -pw / 2, () => yb], [pa + 0.05, -pa - 0.05, yAp]]) { const A = at(-inner, v0), Z = at(-inner, v1); wallPatch(ctx.skin, 'rustic', PAL.stone, A, Z, A, Z, yTp, f, fwd, { seed: 91, q0: true, q1: true, noTufts: f === yAp }); }
      for (const [v0, v1, f] of [[-pw / 2, -pa - 0.05, () => yb], [pa + 0.05, pw / 2, () => yb], [-pa - 0.05, pa + 0.05, yAp]]) { const A = at(-inner + pd, v0), Z = at(-inner + pd, v1); wallPatch(ctx.skin, 'ashlar', PAL.stone, A, Z, A, Z, yTp, f, g.d, { seed: 93, noTufts: f === yAp }); }
      const cm = at(-inner + pd / 2, 0); B.geo(new T3.BoxGeometry(pd + 0.5, 0.32, pw + 0.5), cm[0], pt + 0.16, cm[1], -ang, COL.cordon);   // cornice, keystone, imposts
      const ks = at(-inner - 0.05, 0); B.geo(new T3.BoxGeometry(0.4, 0.75, 0.7), ks[0], y0 + yr + ph + pa * 0.5 - 0.05, ks[1], -ang, COL.cordon);
      for (const sg of [-1, 1]) { const ip = at(-inner - 0.04, sg * (pa + 0.25)); B.geo(new T3.BoxGeometry(0.3, 0.28, 0.75), ip[0], y0 + yr + ph, ip[1], -ang, COL.cordon); }
      for (let v = -pw / 2 + 0.3; v <= pw / 2 - 0.2; v += 0.9) { const bp = at(-inner + 0.3, v); B.geo(new T3.BoxGeometry(0.45, 0.55, 0.5), bp[0], pt + 0.6, bp[1], -ang, COL.cordon); }   // a balustrade of plain blocks
    }
    // (v4) the tunnel: the passage under the rampart is vaulted from the gatehouse to the inner portal, the earth of the
    // terreplein carried over it (reference: the concept art and 9e_ref-fort-walled-town-gate); a barrel vault of dressed
    // stone (a half ellipse springing at 2.6 m, 1.8 m rise) seen through both arches
    if (!earthen && inner > gd + 4) {
      const u0 = -gd + 0.05, u1 = -inner + 2.35, hw = P.passHW, ow = hw + 0.45, sp = 2.6, rise = 1.8, NA = 8;
      const yG = u => G(...at(u, 0));
      let prev = null;
      for (let u = u0; u >= u1 - 0.01; u -= 1.2) {
        const uu = Math.max(u, u1), y = yG(uu), ring = [];
        for (let k = 0; k <= NA; k++) { const a = k / NA * Math.PI, v = -hw * Math.cos(a); ring.push(h3(at(uu, v), y + sp + rise * Math.sin(a))); }
        const top = y + Ht, L = h3(at(uu, -ow), top), Rr = h3(at(uu, ow), top), sl = topAt(at(uu, -ow)), sr = topAt(at(uu, ow));
        if (prev) {
          for (let k = 0; k < NA; k++) { const m = (k + 0.5) / NA * Math.PI, v = -Math.cos(m), hint = [-v * q[0], -Math.sin(m), -v * q[1]];
            B.quad(prev.ring[k], prev.ring[k + 1], ring[k + 1], ring[k], PAL.stone.s[k % 2 ? 0 : 3], hint, 0.62 + 0.06 * (k % 2)); }
          for (const sg of [-1, 1]) { const a = sg < 0 ? prev.ring[0] : prev.ring[NA], b = sg < 0 ? ring[0] : ring[NA];   // the walls below the springing
            B.quad(h3(at(prev.u, sg * hw), prev.y - 0.3), h3(at(uu, sg * hw), y - 0.3), b, a, PAL.stone.s[1], [-sg * q[0], 0, -sg * q[1]], 0.7); }
          B.quad(prev.L, prev.R, Rr, L, COL.terre, UP, 0.97);                                                  // the earth over it
          for (const [sg, A0, A1, s0, s1] of [[-1, prev.L, L, prev.sl, sl], [1, prev.R, Rr, prev.sr, sr]])       // its sides, down to the rampart
            if (Math.min(A0[1] - (prev.y + s0), A1[1] - (y + s1)) > 0.05) B.quad(A0, A1, [A1[0], y + s1, A1[2]], [A0[0], prev.y + s0, A0[2]], COL.grassD, [sg * q[0], 0, sg * q[1]]);
        }
        prev = { u: uu, y, ring, L, R: Rr, sl, sr };
        if (uu === u1) break;
      }
    }
    // the gate's leaves, open against the passage
    for (const side of [-1, 1]) { const m = at(-1.5, side * (aw - 0.15)); B.geo(new T3.BoxGeometry(2.2, 3.4, 0.14), m[0], y0 + 1.7, m[1], -ang + side * 0.15, COL.woodD); }
    // the bridge: from inside the gate to beyond the counterscarp (and through a ravelin), a paved deck on the ground;
    // over the ditch a timber deck on stone piers, the first 5 m a drawbridge with its lifting beams
    const run = roadRun(plan, g, -7, 80);
    let end = 0; for (const r of run) { if (r.k > 0 && (r.z === 3 || r.z === 4 || r.z === 6) && plan.kind === 'vauban' && !inOuter(plan, r.p)) break; if (r.k > 0 && zoneBeyondC(plan, r.p)) { end = r.k + 5; break; } end = r.k; }
    const deck = run.filter(r => r.k <= end);
    bridgeDeck(ctx, deck, 5.6, floorOf(plan, G), g);
  }
  const inOuter = (plan, p) => plan.C && inPoly(p[0], p[1], plan.C);
  const zoneBeyondC = (plan, p) => plan.C && !inPoly(p[0], p[1], plan.C);
  function rayHit(p, d, P) { let best = null; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], e = sub(b, a), den = crs(d, e); if (Math.abs(den) < 1e-12) continue; const t = crs(sub(a, p), e) / den, u = crs(sub(a, p), d) / den; if (t > 0 && u >= 0 && u <= 1 && (best == null || t < best)) best = t; } return best; }
  // a deck along road samples [{ k, p, z }]: paved on the land, timber over the ditch (z 3) on piers, with rails
  function bridgeDeck(ctx, S, w, floor, g) {
    const { plan, G, B, T3 } = ctx; if (S.length < 2) return;
    const hw = w / 2, yOf = p => G(p[0], p[1]) + 0.14;
    const dirAt = k => { const a = S[Math.max(0, k - 1)].p, b = S[Math.min(S.length - 1, k + 1)].p; return nrm(sub(b, a)); };
    let lastPier = -9, firstWet = S.findIndex(r => r.z === 3 && r.k > 0);
    for (let k = 1; k < S.length; k++) {
      const a = S[k - 1], b = S[k], da = dirAt(k - 1), db = dirAt(k), qa = perp(da), qb = perp(db), ya = yOf(a.p), yb = yOf(b.p);
      const over = a.z === 3 || b.z === 3, draw = over && firstWet >= 0 && b.k <= S[firstWet].k + 5.5 && b.k > 0;
      const col = over ? (draw ? COL.woodD : COL.wood) : COL.sett;
      const A0 = add(a.p, mul(qa, -hw)), A1 = add(a.p, mul(qa, hw)), B0 = add(b.p, mul(qb, -hw)), B1 = add(b.p, mul(qb, hw));
      B.quad(h3(A0, ya), h3(B0, yb), h3(B1, yb), h3(A1, ya), col, UP, 0.95 + hash(k, 3) * 0.1);
      if (window.V3D_KIT && V3D_KIT.surf) for (let f = 0; f <= 1; f += 0.25) for (let v = -hw + 0.3; v <= hw - 0.3; v += 0.5) {   // the men walk on the deck (web3d.js, hgtFoot)
        const P = add(add(a.p, mul(sub(b.p, a.p), f)), mul(lerp(qa, qb, f), v)); V3D_KIT.surf(P[0], P[1], ya + (yb - ya) * f); }
      for (const [P0, P1, sg] of [[A0, B0, -1], [A1, B1, 1]]) B.quad(h3(P0, ya), h3(P1, yb), h3(P1, yb - 0.45), h3(P0, ya - 0.45), over ? COL.woodD : COL.stone[1], [sg * qa[0], 0, sg * qa[1]]);   // (round 5) facing out (no hint: by chance)
      if (over) B.quad(h3(A0, ya - 0.45), h3(B0, yb - 0.45), h3(B1, yb - 0.45), h3(A1, ya - 0.45), COL.woodD, [0, -1, 0], 0.7);                                         // its underside
      if (over) {
        for (const sgn of [-1, 1]) {                                            // rails
          const r0 = add(a.p, mul(qa, sgn * (hw - 0.1))), r1 = add(b.p, mul(qb, sgn * (hw - 0.1)));
          B.quad(h3(r0, ya + 0.95), h3(r1, yb + 0.95), h3(r1, yb + 1.08), h3(r0, ya + 1.08), COL.wood, [sgn * qa[0], 0.3, sgn * qa[1]]);
          B.quad(h3(r0, ya + 0.95), h3(r1, yb + 0.95), h3(r1, yb + 1.08), h3(r0, ya + 1.08), COL.wood, [-sgn * qa[0], 0.3, -sgn * qa[1]]);
          if (Math.floor(b.k) !== Math.floor(a.k) && Math.floor(b.k) % 2 === 0) { const pp = add(b.p, mul(qb, sgn * (hw - 0.1))); B.geo(new T3.BoxGeometry(0.14, 1.05, 0.14), pp[0], yb + 0.52, pp[1], 0, COL.woodD); }
        }
        if (b.k - lastPier >= 4.5 && !draw) {                                    // a pier down to the floor
          const fl = floor(b.p[0], b.p[1]) - 0.4, hgt = yb - 0.45 - fl, m = b.p, ang = Math.atan2(db[1], db[0]);
          if (hgt > 0.3) pier(ctx, m, db, fl, yb - 0.45, w + 0.4);
          lastPier = b.k;
        }
      }
    }
    // the drawbridge's lifting beams (flèches) over the gate, with their chains
    if (firstWet >= 0 && g && plan.kind === 'vauban') {
      const P = plan.P, q = perp(g.d), y0 = G(g.p[0], g.p[1]), ang = Math.atan2(g.d[1], g.d[0]), tip = S[Math.min(S.length - 1, firstWet + 10)];
      for (const side of [-1, 1]) {
        const root = add(add(g.p, mul(g.d, -1.5)), mul(q, side * 2.1)), outp = add(add(g.p, mul(g.d, 3.6)), mul(q, side * 2.1));
        const beam = new T3.BoxGeometry(5.6, 0.22, 0.22); const m = lerp(root, outp, 0.5); B.geo(beam, m[0], y0 + P.Hc + 0.4, m[1], -ang, COL.woodD);
        if (tip) { const e = add(tip.p, mul(q, side * 2.3)), a = [outp[0], y0 + P.Hc + 0.4, outp[1]], b = [e[0], G(e[0], e[1]) + 0.3, e[1]];
          const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), cyl = new T3.CylinderGeometry(0.03, 0.03, L, 3);
          const qq = new T3.Quaternion().setFromUnitVectors(new T3.Vector3(0, 1, 0), new T3.Vector3(d[0] / L, d[1] / L, d[2] / L)); cyl.applyQuaternion(qq);
          B.geo(cyl, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, 0, COL.iron); }
      }
    }
  }
  // a pier of the bridge (round 3): dressed stone, pointed cutwaters up and down the ditch, a projecting cap under the
  // deck; its long faces in coursed ashlar (the near stones)
  function pier(ctx, m, d, y0, y1, wd) {
    const { B } = ctx, q = perp(d), hw = 0.7, hl = wd / 2, pal = PAL.stone, at = (u, v) => add(add(m, mul(d, u)), mul(q, v));
    const outline = [at(hw, -hl), at(hw, hl), at(0, hl + 1.0), at(-hw, hl), at(-hw, -hl), at(0, -hl - 1.0)];
    for (let i = 0; i < outline.length; i++) { const A = outline[i], Bq = outline[(i + 1) % outline.length], mid = lerp(A, Bq, 0.5), on = nrm(sub(mid, m));
      B.quad(h3(A, y0), h3(Bq, y0), h3(Bq, y1 - 0.2), h3(A, y1 - 0.2), pal.m, [on[0], 0, on[1]]);
      wallPatch(ctx.skin, 'ashlar', pal, A, Bq, A, Bq, () => y1 - 0.22, () => y0, on, { seed: Math.round(m[0] * 3 + m[1] * 7) + i, q0: i % 3 !== 0, q1: i % 3 !== 2 }); }
    const cap = outline.map(p => add(p, mul(nrm(sub(p, m)), 0.15)));
    for (let i = 0; i < cap.length; i++) { const A = cap[i], Bq = cap[(i + 1) % cap.length], a0 = outline[i], b0 = outline[(i + 1) % outline.length], on = nrm(sub(lerp(A, Bq, 0.5), m));
      B.quad(h3(a0, y1 - 0.2), h3(b0, y1 - 0.2), h3(Bq, y1 - 0.12), h3(A, y1 - 0.12), COL.cordon, [on[0], -0.6, on[1]]);
      B.quad(h3(A, y1 - 0.12), h3(Bq, y1 - 0.12), h3(Bq, y1), h3(A, y1), COL.cordon, [on[0], 0, on[1]]); }
    for (let i = 1; i + 1 < cap.length; i++) B.tri(h3(cap[0], y1), h3(cap[i], y1), h3(cap[i + 1], y1), COL.cordon, UP);
  }
  function ravelin(ctx, rv, Rout, floor, masonry) {
    const { plan, G, B, T3 } = ctx, P = plan.P, R = rv.R, Hr = P.Hr, earthen = plan.spec.finish === 'earth';
    const cuts = outerCuts(plan, R), hw = P.passHW;
    const skip = (x, y) => cuts.some(k => { const v = [x - k.p[0], y - k.p[1]]; return Math.abs(dot(v, perp(k.d))) < hw && Math.abs(dot(v, k.d)) < 30; });
    const tk = (A, Bp) => { const o = []; for (const k of cuts) { const q = perp(k.d), e = sub(Bp, A); for (const s of [-1, 1]) { const den = dot(q, e); if (Math.abs(den) < 1e-9) continue; const t = (s * hw - dot(q, sub(A, k.p))) / den; if (t > 0 && t < 1) o.push([t, k.d]); } } return o; };
    const ts = (A, Bp) => tk(A, Bp).map(o => o[0]);
    // (owner, 27 December 2026: two stone slabs standing alone beside Mons's bridge) what a road takes off a face is
    // decided on the escarp's top line R for every row: strip() asks at its first row, the foot, which stands a metre
    // further out, so at a shoulder the road cuts off whole the escarp stayed up with nothing behind it
    const skipR = (x, y, i, t) => { const p = lerp(R[i], R[(i + 1) % 4], t); return skip(p[0], p[1]); };
    const st = i => { const a = R[i], b = R[(i + 1) % 4], L = len(sub(b, a)), o = [0, 1, ...ts(a, b)]; for (let u = 2.2; u < L - 0.5; u += 2.2) o.push(u / L); return o.sort((x, y) => x - y); };
    const brick = plan.spec.stone === 'brick', pal = brick ? PAL.brick : PAL.stone;
    strip(B, [{ P: Rout, h: (x, y) => floor(x, y) - 0.3, col: (i, t0, t1) => earthen ? COL.earthBank : pal.m, hint: i => { const o = outNormal(R, i); return [o[0], 0.3, o[1]]; } }, { P: R, h: (x, y) => G(x, y) + Hr }], { stations: st, skip: skipR });
    if (!earthen) for (let i = 0; i < 4; i++) {                                    // its stones, the salient's quoins
      const a = R[i], b = R[(i + 1) % 4], cs = [0, 1, ...ts(a, b)].sort((x, y) => x - y), on = outNormal(R, i), wet = plan.spec.ditch === 'wet';
      for (let k = 1; k < cs.length; k++) { const t0 = cs[k - 1], t1 = cs[k], pm = lerp(a, b, (t0 + t1) / 2); if (t1 - t0 < 1e-4 || skip(pm[0], pm[1])) continue;
        wallPatch(ctx.skin, brick ? 'brick' : 'ashlar', pal, lerp(a, b, t0), lerp(a, b, t1), lerp(Rout[i], Rout[(i + 1) % 4], t0), lerp(Rout[i], Rout[(i + 1) % 4], t1), (x, y) => G(x, y) + Hr - 0.02, (x, y) => floor(x, y) - 0.3, on,
          { q0: t0 === 0 && i === 1, q1: t1 === 1 && i === 0, wl: wet ? plan.Lw : null, stain: wet, seed: rv.j * 17 + i }); }
    }
    // (owner, 16 December 2026: «cantonades trencades, es veu l'interior») where a road's cut ends a face, the battered
    // escarp stopped open: between its top at R, its foot at Rout and the cut's cheek the earth inside showed. Each end
    // is closed by a wall of the escarp's own colour, from the top (over the cordon) down to the ditch floor.
    for (let i = 0; i < 4; i++) {
      const a = R[i], b = R[(i + 1) % 4], e = nrm(sub(b, a)), L = len(sub(b, a));
      for (const [t, d] of tk(a, b)) {
        // (27 December 2026) a cap only where the escarp stands on one side of the cut's edge and not on the other
        const kept = u => { if (u <= 0 || u >= 1) return false; const p = lerp(a, b, u); return !skip(p[0], p[1]); };
        if (kept(t - 0.1 / L) === kept(t + 0.1 / L)) continue;
        const top = lerp(a, b, t), foot = lerp(Rout[i], Rout[(i + 1) % 4], t), yT = G(top[0], top[1]) + Hr + 0.16, yF = Math.min(floor(top[0], top[1]), floor(foot[0], foot[1])) - 0.3;
        // the cap reaches 0.9 m into the work along the road, under the cheek (square to the face it stood out over a
        // road that crosses the face at a slant)
        const inw = mul(d, dot(d, sub(top, foot)) < 0 ? -0.9 : 0.9), back = add(top, inw), col = earthen ? COL.earthBank : pal.m;
        for (const sg of [-1, 1]) {
          const h = [sg * e[0], 0, sg * e[1]];
          B.tri(h3(top, yT), h3(foot, yF), h3(top, yF), col, h);
          B.quad(h3(top, yT), h3(top, yF), h3(back, yF), h3(back, yT), col, h);
        }
      }
    }
    // (v4) a cordon along the ravelin's escarp top (a half-round moulding of light stone), cut where a road passes
    if (!earthen) { const prof = [[0, -0.22, -0.9], [0.12, -0.12, -0.4], [0.18, 0.0, 0.2], [0.12, 0.11, 0.8], [-0.02, 0.14]];
      strip(B, prof.map(([o, h, ny]) => ({ P: o ? offsetPoly(R, o) : R, h: (x, y) => G(x, y) + Hr + h, col: COL.cordon, hint: i => { const on = outNormal(R, i); return [on[0], ny == null ? 1 : ny, on[1]]; } })), { stations: st, skip: skipR }); }
    const faces = i => i === 0 || i === 1;                                       // ga->V and V->gb are the faces; the gorge has no parapet
    // (round 5, owner 16 December 2026: «trencades en molts llocs, formes més orgàniques») the ravelin's top is one
    // mound of turf (9e_ref-fort-v5-ravelin): a height field over a Delaunay mesh of points 1.5 m apart, the parapet a
    // rounded bank along the faces by the distance to them (RP: [distance, height]), falling to a flat top with a
    // platform of trodden earth at the throat; the gorge has a low rim. In place of rows offset from R, which crossed
    // at the acute shoulders and left the inside open there.
    // (round 6) after the v5 reference: a full mound, high along the faces and still high over the inside, falling to
    // the gorge and to a small platform of trodden earth at the throat
    const RP = [[0, 0.12], [0.45, 0.85], [1.1, 1.6], [1.9, 2.2], [2.9, 2.55], [4.0, 2.45], [5.3, 2.05], [7.0, 1.7]];
    const prof1 = d => { for (let k = 1; k < RP.length; k++) if (d < RP[k][0]) return lerp1(RP[k - 1][1], RP[k][1], (d - RP[k - 1][0]) / (RP[k][0] - RP[k - 1][0])); return RP[RP.length - 1][1]; };
    const dFace = p => Math.min(segD(p[0], p[1], R[0], R[1]), segD(p[0], p[1], R[1], R[2])), dGorge = p => Math.min(segD(p[0], p[1], R[2], R[3]), segD(p[0], p[1], R[3], R[0]));
    const bump = p => { const df = dFace(p), dg = dGorge(p); return Math.min(1, df / 0.6, dg / 0.6) * (hash(p[0] * 1.7, p[1] * 2.3) - 0.35) * 0.16; };
    const xr0 = rv.R[3], rPl = 0.2 * len(sub(rv.R[1], xr0));
    const prof = p => { const dg = dGorge(p), hf = prof1(dFace(p)), t = Math.min(1, dg / 3.2), u = Math.min(1, Math.max(0, (len(sub(p, xr0)) - rPl) / (0.7 * rPl)));
      return lerp1(0.12, lerp1(0.22, hf, u * u * (3 - 2 * u)), t * t * (3 - 2 * t)); };
    // the roads through it (sampled every metre with their direction): the cut is the band within hw of a road's line
    const RS = []; for (const L of plan.roads) { const S = []; for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], n = Math.max(1, Math.ceil(len(sub(b, a)))), e = nrm(sub(b, a)); for (let k = 0; k < n; k++) S.push([lerp(a, b, k / n), e]); }
      if (S.some(([p]) => inPoly(p[0], p[1], R))) RS.push(S); }
    const dRoad = (x, y) => { let d = 1e9; for (const S of RS) for (let i = 1; i < S.length; i++) d = Math.min(d, segD(x, y, S[i - 1][0], S[i][0])); return d; };
    const inCut = (x, y) => cuts.length && RS.length && dRoad(x, y) < hw;
    {
      const pts = [], key = new Set(), addP = p => { const k = Math.round(p[0] * 20) + ',' + Math.round(p[1] * 20); if (!key.has(k)) { key.add(k); pts.push(p); } };
      for (let i = 0; i < 4; i++) { const a = R[i], b = R[(i + 1) % 4], L = len(sub(b, a)), n = Math.max(1, Math.round(L / 1.1)), tt = [...ts(a, b)]; for (let k = 0; k < n; k++) addP(lerp(a, b, k / n)); for (const t of tt) addP(lerp(a, b, t)); }
      for (const S of RS) for (const [m, e] of S) for (const sg of [-1, 1]) { const p = add(m, mul(perp(e), sg * hw)); if (inPoly(p[0], p[1], R) && polyDist(p[0], p[1], R) > 0.3) addP(p); }
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of R) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
      for (let y = y0 + 0.4; y < y1; y += 1.35) for (let x = x0 + 0.4; x < x1; x += 1.5) { const p = [x + (hash(x, y) - 0.5) * 0.9, y + (hash(y, x) - 0.5) * 0.9];
        if (inPoly(p[0], p[1], R) && polyDist(p[0], p[1], R) > 0.55 && (!RS.length || Math.abs(dRoad(p[0], p[1]) - hw) > 0.45)) addP(p); }
      const hOf = p => { const onEdge = polyDist(p[0], p[1], R) < 0.02, nearCut = RS.length ? Math.min(1, Math.abs(dRoad(p[0], p[1]) - hw) / 0.6) : 1; return G(p[0], p[1]) + Hr + prof(p) + (onEdge ? 0 : bump(p) * nearCut); };
      const H = pts.map(hOf), xr = rv.R[3];
      for (const [i, j, k] of delaunay(pts)) {
        const a = pts[i], b = pts[j], c = pts[k], m = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3];
        if (!inPoly(m[0], m[1], R) || inCut(m[0], m[1])) continue;
        const flat = dFace(m) > 4.2 && dGorge(m) > 0.9, platform = flat && len(sub(m, xr)) < rPl * 1.15;
        const col = platform ? COL.terre : COL.grass, A = h3(a, H[i]), Bp = h3(b, H[j]), C = h3(c, H[k]);
        B.tri(A, Bp, C, col, UP); B.grassTri(A, Bp, C, col);
      }
    }
    // the cut's cheeks: along each road's own line (round 3; straight lines from each crossing ran across the
    // ravelin where a road enters it at a slant or clips a shoulder)
    // (owner, 10 December 2026: tilted green slabs over the passage) the cheek rises with the parapet it cuts: its top
    // follows the ravelin's profile (the parapet on the faces, 1.15-1.35 m, the top of the rampart elsewhere), so that the
    // parapet's cut end is closed by the cheek instead of standing open over the road
    if (cuts.length) for (const L of plan.roads) {
      const S = []; for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], n = Math.max(1, Math.ceil(len(sub(b, a)))), e = nrm(sub(b, a)); for (let k = 0; k < n; k++) S.push([lerp(a, b, k / n), e]); }
      if (!S.some(([p]) => inPoly(p[0], p[1], R))) continue;
      for (const side of [-1, 1]) {
        let run = [], qo = null;
        const flush = () => { if (run.length > 1) cheekWall(ctx, run, qo); run = []; };
        for (const [m, e] of S) { const q = perp(e), p = add(m, mul(q, side * hw)); if (!inPoly(p[0], p[1], R)) { flush(); continue; } qo = [-side * q[0], -side * q[1]]; run.push([p[0], p[1], G(p[0], p[1]) + Hr + prof(p)]); }
        flush();
      }
    }
  }
  // the cheeks of the cuts through the covered way: at each cut's edge a wall from the ground to the rows' heights
  // ((v4) a row that the ray misses ends the cheek there instead of leaving the whole end bare: Lille's open ends)
  function cutCheeks(ctx, R, hs, cTs, skip) {
    const { plan, G, B } = ctx, cuts = outerCuts(plan, plan.C), P = plan.P;
    for (const k of cuts) for (const side of [-1, 1]) {
      const q = perp(k.d), base = add(k.p, mul(q, side * 3.4)), pts = [];
      for (const Pp of R) { const t = rayHit(add(base, mul(k.d, -12)), k.d, Pp); if (t == null || t > 45) break; pts.push(add(add(base, mul(k.d, -12)), mul(k.d, t))); }   // (10 December 2026) a ray that misses the near side of a row found the far side of the fort, 150 m off: a long beam across the ditch
      if (pts.length > 1) cheekWall(ctx, pts.map((a, r) => [a[0], a[1], G(a[0], a[1]) + hs[r]]), [-side * q[0], -side * q[1]]);
    }
  }
  // a retaining wall along the side of a road's cut (round 3): tops [[x, y, height]...] (2D points and the wall's top
  // there), out: the face's direction (2D, towards the road); dressed stone in courses under a coping
  function cheekWall(ctx, tops, out) {
    const { G, B } = ctx, pal = PAL.stone;
    for (let r = 1; r < tops.length; r++) {
      const a = tops[r - 1], b = tops[r], A = [a[0], a[1]], Bq = [b[0], b[1]], L = len(sub(Bq, A)); if (L < 0.05) continue;
      const yT = (x, y) => { const t = Math.max(0, Math.min(1, dot(sub([x, y], A), sub(Bq, A)) / (L * L))); return a[2] + (b[2] - a[2]) * t; };
      if (Math.max(a[2] - G(a[0], a[1]), b[2] - G(b[0], b[1])) < 0.15) continue;
      B.quad(h3(A, G(A[0], A[1]) - 0.3), h3(Bq, G(Bq[0], Bq[1]) - 0.3), h3(Bq, b[2]), h3(A, a[2]), pal.m, [out[0], 0, out[1]]);
      wallPatch(ctx.skin, 'ashlar', pal, A, Bq, A, Bq, (x, y) => yT(x, y) - 0.1, (x, y) => G(x, y) - 0.3, out, { seed: Math.round(a[0] * 5 + a[1] * 3) });
      const o = mul(out, 0.08), ib = mul(out, -0.3), A1 = add(A, o), B1 = add(Bq, o), A2 = add(A, ib), B2 = add(Bq, ib);   // the coping
      B.quad(h3(A1, a[2] - 0.1), h3(B1, b[2] - 0.1), h3(B1, b[2] + 0.08), h3(A1, a[2] + 0.08), COL.cordon, [out[0], 0, out[1]]);
      B.quad(h3(A1, a[2] + 0.08), h3(B1, b[2] + 0.08), h3(B2, b[2] + 0.1), h3(A2, a[2] + 0.1), COL.cordon, UP);
    }
  }
  // the glacis: from the covered way's crest down to the country, in sectors of rays from the centre
  function glacis(ctx) {
    const { plan, G, B } = ctx, P = plan.P, c = plan.c, K = plan.K;
    const cuts = outerCuts(plan, K), hw = 3.6, ang = new Set();
    for (const p of K) ang.add(+Math.atan2(p[1] - c[1], p[0] - c[0]).toFixed(5));
    const cutAng = [];
    for (const k of cuts) { const r = len(sub(k.p, c)), th = Math.atan2(k.p[1] - c[1], k.p[0] - c[0]), dth = Math.asin(Math.min(0.9, hw / r)) * 1.05; cutAng.push([th, dth]); ang.add(+(th - dth).toFixed(5)); ang.add(+(th + dth).toFixed(5)); }
    let A = [...ang].map(a => wrapA(a)).sort((a, b) => a - b);
    const F = []; for (let i = 0; i < A.length; i++) { const a = A[i], b = i + 1 < A.length ? A[i + 1] : A[0] + TAU; F.push(a); for (let k = 1, m = Math.ceil((b - a) / 0.05); k < m; k++) F.push(a + (b - a) * k / m); }
    A = F;
    const pts = A.map(th => { const q = plan.toeOf(th); if (!q) return null; const d = [Math.cos(th), Math.sin(th)], rM = q.rK + (q.rT - q.rK) * 0.45;
      const k = add(c, mul(d, q.rK)), m = add(c, mul(d, rM)), t = add(c, mul(d, q.rT)); return { th, k, m, t, wet: plan.wDist(t[0], t[1]) < 3 || plan.wDist(k[0], k[1]) < 5 || plan.beyond(t[0], t[1], 2) || plan.kept(m[0], m[1], 1) }; });
    const inCut = th => cutAng.some(([a, d]) => Math.abs(wrapA(th - a)) < d * 0.999);
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length]; if (!a || !b || a.wet || b.wet) continue;
      const mth = a.th + wrapA(b.th - a.th) / 2; if (inCut(mth)) continue;
      const hk = p => G(p[0], p[1]) + P.crest, hm = p => G(p[0], p[1]) + P.crest * 0.42, ht = p => G(p[0], p[1]) - 0.35;
      const sh = 0.97 + hash(i, 5) * 0.04;
      const K0 = h3(a.k, hk(a.k)), K1 = h3(b.k, hk(b.k)), M1 = h3(b.m, hm(b.m)), M0 = h3(a.m, hm(a.m)), T1 = h3(b.t, ht(b.t)), T0 = h3(a.t, ht(a.t));
      B.quad(K0, K1, M1, M0, COL.glacisL, UP, sh); B.quad(M0, M1, T1, T0, COL.glacis, UP, sh);
      B.grassTri(K0, K1, M1, COL.glacisL); B.grassTri(K0, M1, M0, COL.glacisL); B.grassTri(M0, M1, T1, COL.glacis); B.grassTri(M0, T1, T0, COL.glacis);
      // a cheek where the next sector is cut
      for (const [p, o] of [[a, b], [b, a]]) { const oth = p === a ? a.th - 0.001 : b.th + 0.001; if (!inCut(oth)) continue;
        const side = perp(nrm(sub(p.t, p.k))), dir = mul(side, p === a ? -1 : 1);   // perp turns towards the larger angle: a's cut lies below it, b's above
        cheekWall(ctx, [[p.k[0], p.k[1], hk(p.k)], [p.m[0], p.m[1], hm(p.m)], [p.t[0], p.t[1], ht(p.t) + 0.3]], dir); }
    }
  }

  // ---------- medieval (and mixed) ----------
  function buildMedieval(ctx) {
    const { plan, G, B, W, T3 } = ctx, P = plan.P, Wp = plan.Wp, n = Wp.length, sd = ctx.sd, wet = plan.spec.ditch === 'wet';
    const floor = plan.Dout ? floorOf(plan, G) : null, stone = COL.med;
    const gHalf = 5.3, skipG = (x, y) => plan.gates.some(g => { const v = [x - g.p[0], y - g.p[1]]; return Math.abs(dot(v, perp(g.d))) < gHalf && Math.abs(dot(v, g.d)) < 6; });
    const ts = (i) => { const a = Wp[i], b = Wp[(i + 1) % n], L = len(sub(b, a)), o = [0, 1]; for (let u = 1.8; u < L - 0.3; u += 1.8 + hash(i, u) * 0.6) o.push(u / L);
      for (const g of plan.gates) { const q = perp(g.d), e = sub(b, a); for (const s of [-1, 1]) { const den = dot(q, e); if (Math.abs(den) < 1e-9) continue; const t = (s * gHalf - dot(q, sub(a, g.p))) / den; if (t > 0 && t < 1) o.push(t); } } return o.sort((x, y) => x - y); };
    const yb = (x, y) => (floor && plan.Dout ? Math.min(G(x, y), G(x, y)) : G(x, y)) - 0.5, yt = (x, y) => G(x, y) + P.Hw;
    const dry = i => plan.dry[i];
    // the curtain: outer and inner faces, the wall walk; merlons on the outer edge, a low parapet on the inner
    strip(B, [{ P: plan.Wo, h: yb, col: PAL.med.m, hint: i => { const o = outNormal(Wp, i); return [o[0], 0.1, o[1]]; } }, { P: plan.Wo, h: yt }], { stations: ts, skip: skipG, edge: dry });
    for (let i = 0; i < n; i++) {                                                  // the curtain's stones (coursed rubble), outside and in
      if (!dry(i)) continue; const cs = ts(i).filter((t, k, A) => k === 0 || k === A.length - 1 || plan.gates.some(g => { const p = lerp(Wp[i], Wp[(i + 1) % n], t); return Math.abs(dot(sub(p, g.p), perp(g.d))) - gHalf < 0.01 && Math.abs(dot(sub(p, g.p), perp(g.d))) - gHalf > -0.01; }));
      const on = outNormal(Wp, i);
      for (let k = 1; k < cs.length; k++) { const t0 = cs[k - 1], t1 = cs[k], pm = lerp(plan.Wo[i], plan.Wo[(i + 1) % n], (t0 + t1) / 2); if (t1 - t0 < 1e-4 || skipG(pm[0], pm[1])) continue;
        for (const [Ln, o, top] of [[plan.Wo, on, yt], [plan.Wi, [-on[0], -on[1]], (x, y) => yt(x, y) + 0.45]]) { const a = lerp(Ln[i], Ln[(i + 1) % n], t0), b = lerp(Ln[i], Ln[(i + 1) % n], t1);
          wallPatch(ctx.skin, 'rubble', PAL.med, a, b, a, b, (x, y) => top(x, y) - 0.02, yb, o, { seed: sd * 5 + i * 2 + (o === on ? 0 : 1), wl: wet ? plan.Lw : null, stain: wet }); } }
    }
    strip(B, [{ P: plan.Wi, h: yb, col: PAL.med.m, hint: i => { const o = outNormal(Wp, i); return [-o[0], 0.1, -o[1]]; } }, { P: plan.Wi, h: (x, y) => yt(x, y) + 0.45 }], { stations: ts, skip: skipG, edge: dry });
    strip(B, [{ P: plan.Wo, h: yt, col: COL.earth }, { P: plan.Wi, h: yt }], { stations: ts, skip: skipG, edge: dry });
    // (round 5) the inner parapet's own outer face and top: it rose 0.45 m over the walk as a bare skin, open from outside
    { const Wq = plan.Wi.map((p, i) => lerp(p, plan.Wo[i], 0.38 / P.tw));
      strip(B, [{ P: Wq, h: yt, col: PAL.med.m, hint: i => { const o = outNormal(Wp, i); return [o[0], 0.1, o[1]]; } }, { P: Wq, h: (x, y) => yt(x, y) + 0.45 }], { stations: ts, skip: skipG, edge: dry });
      strip(B, [{ P: Wq, h: (x, y) => yt(x, y) + 0.45, col: PAL.med.s[2] }, { P: plan.Wi, h: (x, y) => yt(x, y) + 0.45 }], { stations: ts, skip: skipG, edge: dry }); }
    const Wm = offsetPoly(Wp, P.tw / 2 - 0.25);
    for (let i = 0; i < n; i++) {
      if (!dry(i)) continue;
      const a = Wm[i], b = Wm[(i + 1) % n], L = len(sub(b, a)), e = nrm(sub(b, a)), ang = Math.atan2(e[1], e[0]);
      for (let u = 0.8; u < L - 0.5; u += 1.75) { const p = add(a, mul(e, u)); if (skipG(p[0], p[1]) || plan.towers.some(t => len(sub(t.p, p)) < t.r + 0.6) || (plan.castle && hash(i * 5 + 1, u) < 0.42)) continue;
        B.geo(new T3.BoxGeometry(1.0, 1.0, 0.5), p[0], yt(p[0], p[1]) + 0.5, p[1], -ang, stone[Math.floor(hash(i, u) * 4)]); }
    }
    // the ends of a run of wall by the water
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (dry(i) !== dry(j) && !plan.towers.some(t => len(sub(t.p, Wp[j])) < 4)) { const a = plan.Wo[j], b = plan.Wi[j]; B.quad(h3(a, yb(a[0], a[1])), h3(b, yb(b[0], b[1])), h3(b, yt(b[0], b[1])), h3(a, yt(a[0], a[1])), stone[2], null); } }
    // towers
    for (const t of plan.towers) { const hh = hash(sd, t.k * 3 + (t.corner ? 1 : 0));
      if (plan.castle) tower(ctx, t.p, t.r, (P.Hw + 2.9) * (hh < 0.4 ? 0.62 + hh * 0.5 : 1), false, stone, hh < 0.4);   // (v4) a ruin: no roofs, some towers broken
      else tower(ctx, t.p, t.r, P.Hw + 2.3 + (t.corner ? 0.6 : 0), hh < 0.45, stone); }
    // gates: two round towers, the gatehouse between them with its arch, a bridge over the moat
    for (const g of plan.gates) {
      const q = perp(g.d), y0 = G(g.p[0], g.p[1]), ang = Math.atan2(g.d[1], g.d[0]);
      for (const s of [-1, 1]) tower(ctx, add(add(g.p, mul(q, s * 5.0)), mul(g.d, 1.2)), 3.0, P.Hw + 3.4, true, stone);
      const gw = 7.0, gd = P.tw + 3.2, top = y0 + P.Hw + 1.6;
      const sh = new T3.Shape(); sh.moveTo(-gw / 2, -0.5); sh.lineTo(gw / 2, -0.5); sh.lineTo(gw / 2, top - y0); sh.lineTo(-gw / 2, top - y0); sh.closePath();
      const hole = new T3.Path(), aw = 2.1, ah = 3.2; hole.moveTo(-aw, -0.05); hole.lineTo(aw, -0.05); hole.lineTo(aw, ah); hole.lineTo(aw * 0.55, ah + 1.0); hole.lineTo(0, ah + 1.45); hole.lineTo(-aw * 0.55, ah + 1.0); hole.lineTo(-aw, ah); hole.closePath(); sh.holes.push(hole);
      const eg = new T3.ExtrudeGeometry(sh, { depth: gd, bevelEnabled: false, curveSegments: 1 }); eg.translate(0, 0, -gd / 2); eg.rotateY(Math.PI / 2);
      const m = add(g.p, mul(g.d, 0.8)); B.geo(eg, m[0], y0, m[1], -ang, PAL.med.m);
      for (const sg of [1, -1]) { const at = (u, v) => add(add(m, mul(g.d, u)), mul(q, v)), u = sg * gd / 2;           // its stones, both faces
        for (const [v0, v1, f] of [[-gw / 2, -aw - 0.05, () => y0 - 0.5], [aw + 0.05, gw / 2, () => y0 - 0.5], [-aw - 0.05, aw + 0.05, () => y0 + ah + 1.6]]) {
          const A = at(u, v0), Z = at(u, v1); wallPatch(ctx.skin, 'rubble', PAL.med, A, Z, A, Z, () => top - 0.03, f, mul(g.d, sg), { seed: 313 + sg, q0: true, q1: true, noTufts: v0 === -aw - 0.05 }); } }
      for (let k = -3; k <= 3; k += 1.5) { const p = add(add(g.p, mul(g.d, 0.8 + gd / 2 - 0.25)), mul(q, k)); B.geo(new T3.BoxGeometry(0.5, 0.95, 0.9), p[0], top + 0.47, p[1], -ang, stone[0]); }
      const roof = new T3.ConeGeometry(1, 1, 4, 1); roof.rotateY(Math.PI / 4); roof.scale((gd - 1.2) / 1.414, 2.4, (gw - 1.0) / 1.414); const rm = add(g.p, mul(g.d, 0.2)); B.geo(roof, rm[0], top + 1.2, rm[1], -ang, COL.tile);
      for (const v of [-1, 1]) { const pm = add(add(g.p, mul(g.d, 0.8 + gd / 2 - 0.4)), mul(q, v * 2.25)); B.geo(new T3.BoxGeometry(0.4, 3.4, 0.25), pm[0], y0 + 1.7, pm[1], -ang, COL.woodD); }   // the portcullis' grooves
      if (plan.Dout) {
        const run = roadRun(plan, g, -6, 60); let end = run.length - 1;
        for (let i = 0; i < run.length; i++) if (run[i].k > 2 && !inPoly(run[i].p[0], run[i].p[1], plan.Dout)) { end = Math.min(run.length - 1, i + 9); break; }
        bridgeDeck(ctx, run.slice(0, end + 1).map(r => Object.assign({}, r, { z: r.z === 3 || (plan.Dout && inPoly(r.p[0], r.p[1], plan.Dout) && !inPoly(r.p[0], r.p[1], plan.Dn)) ? 3 : r.z })), 5.2, floor, g);
      }
    }
    // mixed: the earth bastions in the moat
    for (const L of plan.lunettes) {
      const top = offsetPoly(L, -3.2), h = (x, y) => G(x, y) + 3.2, b = offsetPoly(L, 1.2);
      strip(B, [{ P: b, h: (x, y) => floor(x, y) - 0.3, col: COL.grassD, hint: i => { const o = outNormal(L, i); return [o[0], 0.6, o[1]]; } }, { P: L, h: (x, y) => h(x, y) - 0.2, col: COL.grass, hint: () => UP }, { P: top, h }], { tufts: true });
      fan(B, T3, top, h, COL.grassL);
    }
    // the water of a wet moat
    if (wet && plan.Dout) {
      const holes = [plan.Dn].concat(plan.lunettes.map(L => offsetPoly(L, 1.2)));
      const tri = T3.ShapeUtils.triangulateShape(plan.Dout.map(p => new T3.Vector2(p[0], p[1])), holes.map(h => h.map(p => new T3.Vector2(p[0], p[1]))));
      const all = plan.Dout.concat(...holes);
      for (const t of tri) { const [a, b, c] = t.map(k => all[k]); if ([a, b, c].some(p => plan.wDist(p[0], p[1]) < 3)) continue; W.tri(h3(a, plan.Lw), h3(b, plan.Lw), h3(c, plan.Lw), COL.water, UP); }
    }
  }
  // (v4) a ruined castle on its crag: the rock plinth (three rows of jagged facets, a grassed top), then the medieval
  // wall built on the plinth's flat top with two curtains breached, roofless towers (some broken), a ruined keep and
  // heaps of fallen stones; no gate (the walk goes round, below)
  function buildCastle(ctx) {
    const { plan, G, B, T3 } = ctx, P = plan.P, c = plan.c, sd = ctx.sd, Hc = plan.Hc, R = COL.rock;
    let g0 = -1e9; for (const p of plan.crag) g0 = Math.max(g0, G(p[0], p[1])); const Yt = g0 + Hc;
    const rock = (i, t0, t1, k) => R[Math.floor(hash(sd + k * 7, i * 3) * R.length)];
    const outH = (Pg) => i => { const o = outNormal(Pg, i); return [o[0], 0.35, o[1]]; };
    strip(B, [{ P: plan.cragBase, h: (x, y) => G(x, y) - 0.8, col: rock, hint: outH(plan.cragBase) },
      { P: plan.cragMid, h: (x, y, i, t) => Yt - Hc * (0.3 + hash(i * 7 + 3, Math.round(t * 4)) * 0.45), col: rock, hint: outH(plan.cragMid) },
      { P: plan.crag, h: () => Yt }], { stations: () => [0, 0.5, 1] });
    fan(B, T3, plan.crag, () => Yt, COL.rockTop);
    for (let k = 0; k < plan.cragBase.length; k += 2) { const p = plan.cragBase[k], q = add(p, mul(nrm(sub(p, c)), 0.3 + hash(sd, k) * 0.6)), sz = 0.8 + hash(k, sd) * 1.1;   // fallen boulders at its foot
      B.geo(new T3.DodecahedronGeometry(sz, 0), q[0], G(q[0], q[1]) + sz * 0.3, q[1], hash(sd, k * 3) * 3, R[k % R.length]); }
    // the wall on the plinth: the medieval builder on a flat ground at the plinth's top; the breached curtains are left out
    const dry0 = plan.dry; plan.dry = dry0.map((d, i) => d && !plan.breach.includes(i));
    buildMedieval(Object.assign({}, ctx, { G: () => Yt }));
    plan.dry = dry0;
    const stone = COL.med, n = plan.Wp.length;
    // the breaches: the curtain's broken ends stand lower, heaps of fallen stones in the gap and down the rock
    for (const i of plan.breach) { const a = plan.Wp[i], b = plan.Wp[(i + 1) % n], e = nrm(sub(b, a)), on = outNormal(plan.Wp, i), Lb = len(sub(b, a)), ang = Math.atan2(e[1], e[0]);
      for (let u = 2.5; u < Lb - 2.5; u += 2.2) { const p = add(a, mul(e, u)), hgt = 1.6 + 2.2 * Math.abs(Math.sin(u / Lb * Math.PI * 1.3 + i)) * hash(i, u);
        B.geo(new T3.BoxGeometry(2.4, hgt, P.tw), p[0], Yt + hgt / 2 - 0.3, p[1], -ang, PAL.med.m); }
      for (let k = 0; k < 9; k++) { const u = (0.2 + hash(i * 11, k) * 0.6) * Lb, v = (hash(i * 13, k) - 0.2) * 4.5, p = add(add(a, mul(e, u)), mul(on, v)), sz = 0.6 + hash(k, i) * 0.9;
        B.geo(new T3.BoxGeometry(sz * 1.3, sz * 0.7, sz), p[0], Yt + sz * 0.3, p[1], hash(i, k) * 3, stone[k % 4]); } }
    // the keep: a square donjon off the centre, its top broken in steps
    const kp = add(c, [P.tw * 1.6 * Math.cos(sd), P.tw * 1.6 * Math.sin(sd)]), kw = Math.min(9, Math.max(6.5, (plan.spec.r || 15) * 0.5)), kH = P.Hw + 8 + (plan.spec.r || 15) * 0.15, ka = sd * 0.37;
    B.geo(new T3.BoxGeometry(kw, kH, kw), kp[0], Yt + kH / 2 - 0.4, kp[1], ka, PAL.med.m);
    const cs = Math.cos(ka), sn = Math.sin(ka), at = (u, v) => [kp[0] + u * cs + v * sn, kp[1] - u * sn + v * cs];
    for (const [u, v, hh] of [[-1, -1, 3.2], [1, -1, 1.2], [-1, 1, 2.1], [1, 1, 0.4]]) { const q = at(u * kw * 0.3, v * kw * 0.3);   // the broken top: four stubs of wall
      B.geo(new T3.BoxGeometry(kw * 0.4, hh, kw * 0.4), q[0], Yt + kH - 0.4 + hh / 2, q[1], ka, PAL.med.m); }
    for (const [u, v] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const q = at(u * (kw / 2 + 0.02), v * (kw / 2 + 0.02));                     // windows: dark slits
      for (const yy of [kH * 0.45, kH * 0.75]) B.geo(new T3.BoxGeometry(u ? 0.08 : 0.5, 1.4, u ? 0.5 : 0.08), q[0], Yt + yy, q[1], ka, COL.woodD); }
    if (ctx.skin) { const corner = (u, v) => at(u * kw / 2, v * kw / 2), F = [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]];   // its stones
      F.forEach(([[u0, v0], [u1, v1]], k) => { const A = corner(u0, v0), Z = corner(u1, v1), m = lerp(A, Z, 0.5); wallPatch(ctx.skin, 'rubble', PAL.med, A, Z, A, Z, () => Yt + kH - 0.45, () => Yt - 0.4, nrm(sub(m, kp)), { seed: sd * 17 + k }); }); }
    // a ruined hall against the curtain: two gable walls and a long wall, no roof
    const hi = (plan.breach[0] + 2) % n, ha = plan.Wi[hi], hb = plan.Wi[(hi + 1) % n], he = nrm(sub(hb, ha)), hn = mul(outNormal(plan.Wp, hi), -1), hm = add(lerp(ha, hb, 0.5), mul(hn, 3.4)), hAng = Math.atan2(he[1], he[0]);
    if (len(sub(hb, ha)) > 12) { for (const s2 of [-1, 1]) { const q = add(hm, mul(he, s2 * 4.6)); B.geo(new T3.BoxGeometry(0.8, 5.2, 6.2), q[0], Yt + 2.2, q[1], -hAng, PAL.med.m); }
      const q = add(hm, mul(hn, 3)); B.geo(new T3.BoxGeometry(9.2, 2.6, 0.8), q[0], Yt + 0.9, q[1], -hAng, PAL.med.m); }
  }
  function tower(ctx, p, r, H, roof, stone, broken) {
    const { G, B, T3, sd } = ctx, y0 = G(p[0], p[1]) - 0.6;
    const ry = hash(p[0], p[1]); B.geo(new T3.CylinderGeometry(r, r * 1.1, H + 0.6, 10), p[0], y0 + (H + 0.6) / 2, p[1], ry, PAL.med.m);
    if (ctx.skin) { const cs = Math.cos(ry), sn = Math.sin(ry), V = (k, rr) => { const th = k / 10 * TAU, X = rr * Math.sin(th), Z = rr * Math.cos(th); return [p[0] + X * cs + Z * sn, p[1] - X * sn + Z * cs]; };   // its stones, facet by facet
      for (let k = 0; k < 10; k++) wallPatch(ctx.skin, 'rubble', PAL.med, V(k, r), V(k + 1, r), V(k, r * 1.1), V(k + 1, r * 1.1), () => y0 + H + 0.58, () => y0, sub(lerp(V(k, r), V(k + 1, r), 0.5), p), { seed: Math.round(p[0] * 7 + p[1]) + k * 13, wl: ctx.plan.spec.ditch === 'wet' ? ctx.plan.Lw : null, stain: ctx.plan.spec.ditch === 'wet' }); }
    B.geo(new T3.CylinderGeometry(r * 1.13, r, 0.6, 10), p[0], y0 + H + 0.3, p[1], 0, stone[2]);
    const yt = y0 + H + 0.6;
    for (let k = 0; k < 10; k++) { const a = (k + 0.5) / 10 * TAU, q = [p[0] + Math.cos(a) * (r * 1.13 - 0.25), p[1] + Math.sin(a) * (r * 1.13 - 0.25)]; if (k % 2 || (broken && k > 3)) continue; B.geo(new T3.BoxGeometry(0.5, 0.95, r * 0.55), q[0], yt + 0.47, q[1], -a, stone[0]); }
    for (let k = 0; k < 10; k += 2) { if (broken) break; const a = (k + 1.5) / 10 * TAU, q = [p[0] + Math.cos(a) * (r * 1.13 - 0.25), p[1] + Math.sin(a) * (r * 1.13 - 0.25)]; B.geo(new T3.BoxGeometry(0.5, 0.95, r * 0.55), q[0], yt + 0.47, q[1], -a, stone[1]); }
    if (roof) B.geo(new T3.ConeGeometry(r * 1.2, r * 1.5, 10), p[0], yt + r * 0.75, p[1], 0, COL.slate);
    else B.geo(new T3.CylinderGeometry(r * 0.95, r * 0.95, 0.1, 10), p[0], yt + 0.02, p[1], 0, COL.earth);
  }

  // ---------- the ground: the ditch made by lowering the faceted ground's own vertices ----------
  function lowerTest(plan) {
    if (plan.kind === 'vauban') {
      return (x, y) => {
        if (!inPoly(x, y, plan.C)) return false;
        if (plan.wDist(x, y) < 3) return false;
        if (inPoly(x, y, plan.M)) {                                              // under the rampart: only near the escarp, never in a gate's passage
          if (polyDist(x, y, plan.M) > 6) return false;
          if (plan.gates.some(g => { const v = [x - g.p[0], y - g.p[1]]; return Math.abs(dot(v, perp(g.d))) < plan.P.passHW + 0.6 && dot(v, g.d) > -30; })) return false;
        }
        for (const r of plan.ravelins) if (inPoly(x, y, r.R) && outerCuts(plan, r.R).some(k => { const v = [x - k.p[0], y - k.p[1]]; return Math.abs(dot(v, perp(k.d))) < plan.P.passHW + 0.6; })) return false;
        return true;
      };
    }
    if (!plan.Dout) return () => false;
    return (x, y) => inPoly(x, y, plan.Dout) && !inPoly(x, y, plan.Dn) && plan.wDist(x, y) > 3 && !plan.lunettes.some(L => inPoly(x, y, L) && false);
  }
  // (owner, 16 December 2026: «arbres i arbustos flotant») the ground lowered for a ditch, in 2 m cells, every cell within
  // 3.4 m of a lowered vertex (a facet slopes down to it from its unlowered neighbours): whatever the builders placed
  // there at hgt() floats over the ditch, so web3d.js KIT.clear hides it ('ditches', claimed by the world's build)
  const DITCH = new Set(), DC = 2, dKey = (i, j) => i * 65536 + j;
  function ditchMark(x, z) { const r = Math.ceil(3.4 / DC), i0 = Math.floor(x / DC), j0 = Math.floor(z / DC); for (let i = i0 - r; i <= i0 + r; i++) for (let j = j0 - r; j <= j0 + r; j++) if (Math.hypot((i + 0.5) * DC - x, (j + 0.5) * DC - z) < 3.4 + DC * 0.7) DITCH.add(dKey(i, j)); }
  const inDitch = (x, z) => DITCH.has(dKey(Math.floor(x / DC), Math.floor(z / DC)));
  function lowerGround(plan, meshes, G) {
    if (plan.kind !== 'vauban' && !plan.Dout) return 0;
    const KIT = window.V3D_KIT; G = G || plan.spec.ground || KIT.hgt;
    const test = lowerTest(plan), fl = floorOf(plan, G), [x0, y0, x1, y1] = plan.box; let n = 0;
    // a medieval moat's banks: the ground within 5 m of the moat slopes down to it (its facets are larger than the moat)
    const bank = plan.kind === 'medieval' ? (x, z) => inPoly(x, z, plan.Dout) ? (inPoly(x, z, plan.Wo) ? 99 : polyDist(x, z, plan.Dn)) : polyDist(x, z, plan.Dout) : null;
    for (const m of meshes) {
      const g = m.geometry, p = g.attributes.position; if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox;
      if (bb.max.x < x0 || bb.min.x > x1 || bb.max.z < y0 || bb.min.z > y1) continue;
      const a = p.array; let ch = false;
      for (let i = 0; i < a.length; i += 3) { const x = a[i], z = a[i + 2]; if (x < x0 || x > x1 || z < y0 || z > y1) continue;
        const y0v = a[i + 1];
        if (test(x, z)) { a[i + 1] = Math.min(a[i + 1], fl(x, z)); ch = true; n++; }
        else if (bank) { const d = bank(x, z); if (d < 5) { const y = fl(x, z) + 0.9 + d * 0.55; if (y < a[i + 1]) { a[i + 1] = y; ch = true; n++; } } }
        if (y0v - a[i + 1] > 0.2) ditchMark(x, z); }
      if (ch) { p.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); g.computeBoundingBox(); }
    }
    return n;
  }

  // ---------- the painted ground (minimap, far ground; and no tufts in the ditch) ----------
  function paint(g, plan) {
    const path = (P) => { g.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) g.lineTo(P[i][0], P[i][1]); g.closePath(); };
    g.save();
    if (plan.kind === 'vauban') {
      if (plan.K) { g.beginPath(); path(plan.K); path(plan.C); g.fillStyle = '#ad9e7e'; g.fill('evenodd'); }
      g.beginPath(); path(plan.C); path(plan.Mout); g.fillStyle = plan.spec.ditch === 'wet' ? '#5f8e99' : '#71804a'; g.fill('evenodd');   // (17 December 2026) a dry ditch is a damp sward, not bare earth (ditchTufts)
      if (plan.spec.ditch !== 'wet') { g.save(); g.beginPath(); path(plan.Mout); g.lineJoin = 'round'; g.strokeStyle = '#8c7f60'; g.globalAlpha = 0.85; g.lineWidth = 3.4; g.stroke(); g.restore(); }   // (third round) the trodden strip at the escarp's foot
      g.beginPath(); path(plan.Mout); path(plan.inToe); g.fillStyle = '#6f9447'; g.fill('evenodd');
      for (const r of plan.Rout) { g.beginPath(); path(r); g.fillStyle = '#6f9447'; g.fill(); }
      g.beginPath(); path(plan.M); g.strokeStyle = plan.spec.stone === 'brick' ? '#8d5a48' : '#a99e86'; g.lineWidth = 0.9; g.stroke();
    } else {
      if (plan.Dout) { g.beginPath(); path(plan.Dout); path(plan.Dn); g.fillStyle = plan.spec.ditch === 'wet' ? '#5f8e99' : '#8a7c5e'; g.fill('evenodd'); }
      for (const L of plan.lunettes) { g.beginPath(); path(L); g.fillStyle = '#6f9447'; g.fill(); }
      const n = plan.Wp.length; g.strokeStyle = '#9d9585'; g.lineWidth = plan.P.tw; g.lineCap = 'round';
      for (let i = 0; i < n; i++) if (plan.dry[i]) { g.beginPath(); g.moveTo(...plan.Wp[i]); g.lineTo(...plan.Wp[(i + 1) % n]); g.stroke(); }
      g.fillStyle = '#9d9585'; for (const t of plan.towers) { g.beginPath(); g.arc(t.p[0], t.p[1], t.r, 0, TAU); g.fill(); }
    }
    if (plan.spec.town !== false) {                                               // the town's floor: trodden earth between the houses (round 2)
      // (v4) darker and denser: the lanes and yards between the packed roofs read as lines of shadow from the game
      // camera, as in the concept art (9e_concept-fortress); the rue du rempart keeps a lighter band along the rampart
      const IN = plan.inToe || plan.Wi; g.beginPath(); path(IN); g.globalAlpha = 0.9; g.fillStyle = '#6e6352'; g.fill();
      g.beginPath(); path(IN); path(offsetPoly(IN, -4.2)); g.globalAlpha = 0.7; g.fillStyle = '#a3936f'; g.fill('evenodd'); g.globalAlpha = 1; }
    for (const gt of plan.gates) {                                                // the roads through the gates stay drawn
      const L = plan.roads[gt.road]; g.strokeStyle = '#a8977a'; g.lineWidth = 4.5; g.lineCap = 'butt';
      g.beginPath(); let on = false; for (const p of L) { const z = zone(plan, p[0], p[1]); if (z && z !== 5) { if (!on) { g.moveTo(p[0], p[1]); on = true; } else g.lineTo(p[0], p[1]); } } if (on) g.stroke();
    }
    g.restore();
  }

  // ---------- the town inside (round 2, 9 December 2026) ----------
  // A fortified town is packed (reference: 9e_ref-fort-bastioned-town): blocks of terraced houses along the streets
  // that run from gate to gate, the rue du rempart left free all round inside the rampart with a row of houses facing
  // it, the square kept open, and the blocks' insides filled with back houses where there is room. Deterministic (the
  // plan's seed). Returns footprints [{ x, y, w, h, rot, kind }] (w along the street, h the depth) for the caller to
  // build (the open world: genOpen's houses, drawn by houses3d.js). Pure: runs in node.
  //   opts: { axis (the high street's bearing), roads: [[x,y]...][] (as the column walks them), houses: [{x,y,w,h,rot}]
  //   (already there), squares: [{x,y,r}], keep: [[x,y,r]] (posts, guards, signs, props), rampart (4.5 m: the rue du rempart), front (5.3 m:
  //   a house's front from a road's middle), seed, why (an object: counts of the reasons a house did not fit) }
  function town(plan, o = {}) {
    const IN = plan.inToe || plan.Wi; if (!IN) return [];
    plan._townArgs = o;                                                          // (kept for the checks: V3D_FORT.townMap)
    const RS = o.rampart != null ? o.rampart : 4.5, FR = o.front != null ? o.front : 5.3, ax = o.axis || 0;
    let a = ((o.seed != null ? o.seed : plan.spec.seed || 7) * 2654435761) >>> 0;
    const rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const inner = offsetPoly(IN, -RS), c = plan.c, eA = [Math.cos(ax), Math.sin(ax)], nA = perp(eA);
    let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9; for (const p of IN) { bx0 = Math.min(bx0, p[0]); by0 = Math.min(by0, p[1]); bx1 = Math.max(bx1, p[0]); by1 = Math.max(by1, p[1]); }
    const segs = []; for (const L of o.roads || []) for (let i = 1; i < L.length; i++) { const p = L[i - 1], q = L[i]; if (Math.max(p[0], q[0]) < bx0 - 20 || Math.min(p[0], q[0]) > bx1 + 20 || Math.max(p[1], q[1]) < by0 - 20 || Math.min(p[1], q[1]) > by1 + 20) continue; segs.push([p, q]); }
    const roadG = segGrid(segs, 8), roadD = (x, y) => roadG(x, y).d;   // (exact up to 8 m; fits asks only under FR)
    // (only the houses near the town can touch a plot in it; the new plots are kept in a grid of 16 m cells, which a plot
    // (at most about 15 m across with its neighbour's half) never reaches beyond: the same answers, far fewer tests)
    const rects = (o.houses || []).filter(h => h.x > bx0 - 60 && h.x < bx1 + 60 && h.y > by0 - 60 && h.y < by1 + 60).map(h => ({ x: h.x, y: h.y, w: h.w, h: h.h, rot: h.rot || 0 }));
    const out = [], OG = new Map(), OC = 16, ok_ = (x, y) => Math.floor(x / OC) * 65536 + Math.floor(y / OC);
    const outPush = R => { out.push(R); const k = ok_(R.x, R.y); let L = OG.get(k); if (!L) OG.set(k, L = []); L.push(R); };
    // (the squares and the kept points of the whole map, the props among them, only those that reach the town's box: a
    // plot's points all lie inside it)
    const SQ = (o.squares || []).filter(q => q.x > bx0 - q.r - 1 && q.x < bx1 + q.r + 1 && q.y > by0 - q.r - 1 && q.y < by1 + q.r + 1);
    const KP = (o.keep || []).filter(([kx, ky, kr]) => kx > bx0 - kr && kx < bx1 + kr && ky > by0 - kr && ky < by1 + kr);
    // the houses already there by 16 m cells, each listed in every cell within its half-diagonal and 9 m (a plot's
    // half-diagonal, 7.3 m at most, and the gap), so that a plot meets them all from its own cell; in their order
    const RGd = new Map();
    rects.forEach((q, qi) => { q.qi = qi; const e = Math.hypot(q.w, q.h) / 2 + 9;
      for (let j = Math.floor((q.y - e) / OC); j <= Math.floor((q.y + e) / OC); j++) for (let i = Math.floor((q.x - e) / OC); i <= Math.floor((q.x + e) / OC); i++) { const k = i * 65536 + j; let L = RGd.get(k); if (!L) RGd.set(k, L = []); L.push(q); } });
    const rectNear = R => RGd.get(ok_(R.x, R.y)) || [];
    const outNear = R => { const cx = Math.floor(R.x / OC), cy = Math.floor(R.y / OC), L = []; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const M = OG.get((cx + i) * 65536 + cy + j); if (M) L.push(...M); } return L; };
    const corners = (R, m = 0) => { const e = [Math.cos(R.rot), Math.sin(R.rot)], q = perp(e), W = R.w / 2 + m, H = R.h / 2 + m; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [R.x + e[0] * u * W + q[0] * v * H, R.y + e[1] * u * W + q[1] * v * H]); };
    const sat = (A, B) => { const pa = corners(A), pb = corners(B); for (const P of [pa, pb]) for (let i = 0; i < 4; i++) { const e = nrm(sub(P[(i + 1) % 4], P[i])), ax2 = perp(e);
      let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const p of pa) { const v = dot(p, ax2); a0 = Math.min(a0, v); a1 = Math.max(a1, v); } for (const p of pb) { const v = dot(p, ax2); b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
      if (a1 <= b0 || b1 <= a0) return false; } return true; };
    function fits(R, gapOld = 0.6) {
      const P = corners(R), S = P.concat([[R.x, R.y]], P.map((p, i) => lerp(p, P[(i + 1) % 4], 0.5)));
      const why = o.why || {}, no = k => { why[k] = (why[k] || 0) + 1; return false; };
      for (const p of S) { if (!inPoly(p[0], p[1], inner)) return no('out'); if (roadD(p[0], p[1]) < FR - 0.35) return no('road');
        for (const q of SQ) if (Math.hypot(p[0] - q.x, p[1] - q.y) < q.r + 1) return no('square');
        for (const [kx, ky, kr] of KP) if (Math.hypot(p[0] - kx, p[1] - ky) < kr) return no('keep'); }
      const big = Object.assign({}, R, { w: R.w + 0.02, h: R.h + 0.02 });   // (round 3) neighbours may share a party wall
      for (const q of rectNear(R)) if (Math.hypot(q.x - R.x, q.y - R.y) < (Math.hypot(q.w, q.h) + Math.hypot(R.w, R.h)) / 2 + gapOld && sat(Object.assign({}, q, { w: q.w + gapOld, h: q.h + gapOld }), R)) return no('old');
      for (const q of outNear(R)) if (Math.hypot(q.x - R.x, q.y - R.y) < (Math.hypot(q.w, q.h) + Math.hypot(R.w, R.h)) / 2 + 0.2 && sat(q, big)) return no('new');
      return true;
    }
    const size = () => { const r = rnd(); return r < 0.55 ? [4.5 + rnd() * 1.5, 8 + rnd() * 2.5] : r < 0.85 ? [7.5 + rnd() * 2.5, 6 + rnd() * 1.2] : [4.4 + rnd() * 0.8, 8 + rnd() * 2]; };   // gable to the street, eaves to the street, a narrow one
    // a row along a polyline, its fronts `front` metres to the `side` of it
    // (round 3) a candidate that does not fit is tried four times smaller, down to a narrow house of 4.2 x 5.2 m, and
    // the row moves on by 0.5 m first: the rows run on unbroken where a smaller house fits; maxH bounds the depth
    const VAR = [[99, 99], [6, 8.8], [5, 7.6], [4.4, 6.4], [4.2, 5.2]];
    function row(L, side, front, maxH = 99) {
      const cum = [0]; for (let i = 1; i < L.length; i++) cum.push(cum[i - 1] + len(sub(L[i], L[i - 1]))); const T = cum[cum.length - 1];
      const at = s => { let i = 1; while (i < L.length - 1 && cum[i] < s) i++; const t = (s - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1); return { p: lerp(L[i - 1], L[i], Math.max(0, Math.min(1, t))), e: nrm(sub(L[i], L[i - 1])) }; };
      let s = rnd() * 1.5, miss = 0;
      while (s < T - 3) {
        let done = false;
        for (let k = 0; k < VAR.length && !done; k++) {                            // the house drawn, else a smaller one
          const [w0, h0] = size(), w = Math.min(w0, VAR[k][0]), h = Math.min(h0, VAR[k][1], maxH), m = at(s + w / 2), q = perp(m.e), d = front + h / 2;
          const R = { x: m.p[0] + q[0] * d * side, y: m.p[1] + q[1] * d * side, w, h, rot: Math.atan2(m.e[1], m.e[0]), kind: 'house' };
          if (fits(R)) { outPush(R); s += w + 0.02; miss = 0; done = true; }   // (round 3) terraced: the next plot shares this edge
        }
        if (!done) s += miss++ < 3 ? 0.5 : miss < 6 ? 1.0 : 2.0;
      }
    }
    const runs = [];
    // 1. the streets from gate to gate (the roads through the town, resampled and cut to the town), both sides
    for (const L of o.roads || []) { let run = [];
      const flush = () => { if (run.length > 4) { runs.push(run); for (const sd of [-1, 1]) row(run, sd, FR); } run = []; };
      for (let i = 1; i < L.length; i++) { const a2 = L[i - 1], b2 = L[i], n2 = Math.max(1, Math.ceil(len(sub(b2, a2)))); for (let k = 0; k < n2; k++) { const p = lerp(a2, b2, k / n2); if (inPoly(p[0], p[1], IN)) run.push(p); else flush(); } }
      flush(); }
    if (o.why) o.why.s1 = out.length;
    // 2. the rue du rempart: a row all round with its fronts on it, facing out
    const nI = inner.length, ccw = area(inner) > 0;
    for (let i = 0; i < nI; i++) row([inner[i], inner[(i + 1) % nI]], ccw ? 1 : -1, 0.05);
    // 2b. (round 3) the blocks behind those rows: rows parallel to the streets and to the rue du rempart, a back yard
    // or lane (about 1 m) behind the front rows, so that the blocks are made of rows as in the reference
    // (9e_ref-town-street) and not of houses strewn about
    for (const d of [10.6, 20]) {
      for (const run of runs) for (const sd of [-1, 1]) row(run, sd, FR + d - 0.3, 8.6);
      for (let i = 0; i < nI; i++) row([inner[i], inner[(i + 1) % nI]], ccw ? 1 : -1, d - 0.6, 8.6);
    }
    const R0 = Math.max(bx1 - bx0, by1 - by0) / 2 + 4;
    if (o.why) { o.why.s2 = out.length; o.why.inner = area(inner); }
    const edges = segs.concat(inner.map((p, i) => [p, inner[(i + 1) % inner.length]]));
    // (the nearest edge: through a grid of 24 m cells, else every edge as before, the same answer)
    const edgeG = segGrid(edges, 24);
    const align = p => { let { d: best, sg } = edgeG(p[0], p[1]), e = eA; if (!sg) for (const g of edges) { const d = segD(p[0], p[1], g[0], g[1]); if (d < best) { best = d; sg = g; } } if (sg) e = nrm(sub(sg[1], sg[0])); return Math.atan2(e[1], e[0]); };
    // 3. the blocks' insides: back houses where a whole house fits (now and then a courtyard is left)
    for (let v = -R0; v < R0; v += 1.5) for (let u = -R0; u < R0; u += 1.5) {
      const p = add(add(c, mul(eA, u + (rnd() - 0.5))), mul(nA, v + (rnd() - 0.5))); if (!inPoly(p[0], p[1], inner) || rnd() < 0.1) continue;
      const rot = align(p) + (rnd() < 0.5 ? 0 : Math.PI / 2);                    // square to the nearest street or the rampart
      for (let k = 0; k < 4; k++) { const [w0, h0] = size(), w = Math.min(w0, 7.5 - k * 1.1), h = Math.min(h0, 8.5 - k * 1.2), R = { x: p[0], y: p[1], w, h, rot, kind: 'house' };
        if (fits(R)) { outPush(R); break; } }
    }
    return out;
  }

  // the houses already in a fortress town (the world's data: its church, its street rows) that stand on a road through
  // the town are pushed off it, square to the road, until `clear` metres of it are free each side of the road's middle
  // (the column's corridor); a house that cannot move without meeting another one stays and is reported. Mutates
  // `houses` ({x, y, w, h, rot}); returns the moves made ([index, dx, dy]) and the houses left in the way.
  function unblock(plan, houses, roads, clear = 4.5) {
    const IN = plan.inToe || plan.Wi; if (!IN) return { moved: [], left: [] };
    const segs = []; for (const L of roads || []) for (let i = 1; i < L.length; i++) segs.push([L[i - 1], L[i]]);
    const box = R => { const e = [Math.cos(R.rot || 0), Math.sin(R.rot || 0)], q = perp(e), W = R.w / 2, H = R.h / 2, P = [];
      for (let u = -1; u <= 1.001; u += 0.25) { P.push([R.x + e[0] * u * W - q[0] * H, R.y + e[1] * u * W - q[1] * H], [R.x + e[0] * u * W + q[0] * H, R.y + e[1] * u * W + q[1] * H]); }
      for (let v = -1; v <= 1.001; v += 0.25) { P.push([R.x - e[0] * W + q[0] * v * H, R.y - e[1] * W + q[1] * v * H], [R.x + e[0] * W + q[0] * v * H, R.y + e[1] * W + q[1] * v * H]); }
      return P; };
    const segG = segGrid(segs, 8);                                               // (exact up to 8 m: only d < clear matters)
    const worst = R => { let d = 1e9, sg = null; for (const p of box(R)) { const r = segG(p[0], p[1]); if (r.d < d) { d = r.d; sg = r.sg; } } return { d, sg }; };
    const overlap = (A, B) => { const r = (Math.hypot(A.w, A.h) + Math.hypot(B.w, B.h)) / 2; if (Math.hypot(A.x - B.x, A.y - B.y) > r) return false;
      return box(A).some(p => { const e = [Math.cos(B.rot || 0), Math.sin(B.rot || 0)], d = sub(p, [B.x, B.y]); return Math.abs(dot(d, e)) < B.w / 2 + 0.3 && Math.abs(dot(d, perp(e))) < B.h / 2 + 0.3; }); };
    const moved = [], left = [];
    houses.forEach((R, i) => {
      if (!inPoly(R.x, R.y, IN)) return;
      if (worst(R).d >= clear) return;
      const x0 = R.x, y0 = R.y, r0 = R.rot || 0;
      // pushed square to the road; (v4) if that fails, turned a quarter (its long side along the road) and pushed again
      // (Philippeville's church stood across the south road, wedged between the houses, until it was turned)
      const attempt = rot => { R.x = x0; R.y = y0; R.rot = rot; let { d, sg } = worst(R), k = 0;
        while (d < clear && k++ < 12) { const t = sub(sg[1], sg[0]), n0 = nrm(perp(t)), side = Math.sign(dot(sub([R.x, R.y], sg[0]), n0)) || 1, n = mul(n0, side);
          R.x += n[0] * (clear - d + 0.1); R.y += n[1] * (clear - d + 0.1); ({ d, sg } = worst(R)); }
        return !(d < clear || Math.hypot(R.x - x0, R.y - y0) > 7 || !inPoly(R.x, R.y, IN) || houses.some((B, j) => j !== i && overlap(R, B))); };
      if (attempt(r0)) moved.push([i, +(R.x - x0).toFixed(2), +(R.y - y0).toFixed(2)]);
      else if (attempt(r0 + Math.PI / 2)) moved.push([i, +(R.x - x0).toFixed(2), +(R.y - y0).toFixed(2), 'turned']);
      else { R.x = x0; R.y = y0; R.rot = r0; left.push(i); }
    });
    return { moved, left };
  }

  // ---------- the open world ----------
  // the plans of the walk being drawn (WALK_OPEN[L.walk], the open world's 'mon1' by default; the depot draws its own fortress)
  let curWalk = 'mon1';
  const worldPlans = L => { const D = window.WALK_OPEN && WALK_OPEN[(L && L.walk) || curWalk]; return (D && D._fortPlans) || []; };
  function covers(x, y, L) { for (const p of worldPlans(L)) { const z = zone(p, x, y); if (z && z !== 5) return true; } return false; }
  // the spec of a fort of the open world (WALK_OPEN.mon1.forts), from the world's own roads, waters and stops
  function specOfWorld(F, D, roads, waters, seas) {
    const keep = []; for (const p of D.posts || []) { keep.push([p.x, p.y, 2]); if (p.guard) keep.push([p.guard[0], p.guard[1], 2.5]); }
    for (const p of D.pois || []) keep.push([p.x, p.y, 2]); for (const s of D.signs || []) keep.push([s.x, s.y, 1.2]);
    const st = F.style || {};
    return { x: F.x, y: F.y, r: F.r, rot: F.rot, sides: st.sides, style: st.style || 'vauban', ditch: st.ditch || 'wet', stone: st.stone || 'stone', ravelins: st.ravelins !== false, coveredWay: st.coveredWay !== false,
      castle: !!st.castle, crag: st.crag, town: st.castle || st.town === false ? false : undefined,   // (v4) a ruined castle on its crag; (the depot) a town of its own
      seed: Math.round(F.x * 7 + F.y * 13) % 997, roads: roads.map(r => r.pts), water: { lines: waters.filter(w => !w.sea).map(w => ({ pts: w.P || w.pts, width: w.width })), polys: seas.map(w => w.pts || w).concat(waters.filter(w => w.sea).map(w => w.pts)) }, keep };
  }
  // (v4) the castles that stand by a fortress town without being its enceinte (Namur's citadel, on its rock south-west
  // of the town between the Charleroi road and the Givet track): added to a world's forts by genOpen when that town's
  // fort is in it (matched by its centre)
  const CITADELS = [{ near: [2050, 960], x: 1978, y: 1056, r: 17, sides: 7, rot: 0.3, style: { style: 'medieval', ditch: 'none', castle: true, crag: 8 } }];
  function extras(D) { const out = []; for (const C of CITADELS) if ((D.forts || []).some(F => Math.hypot(F.x - C.near[0], F.y - C.near[1]) < 5)) out.push(Object.assign({}, C, { style: Object.assign({ sides: C.sides }, C.style) })); return out; }
  let stats = null;
  if (window.V3D_KIT) {
    const KIT = window.V3D_KIT, prevB = KIT.build, prevP = KIT.paint;
    KIT.build = function (L, items, root) {
      const r = prevB ? prevB.apply(this, arguments) : undefined;
      if (L && L.world) curWalk = L.walk || 'mon1';
      // (owner, 16 December 2026: floating bushes over the ditches) the works take their ground from every builder's
      // scenery at once (web3d.js KIT.clear): forest3d's undergrowth, the hedges and the ground's plants stood at hgt()
      // over the lowered ditch; only the trees and rocks asked covers() before
      if (L && L.world && KIT.clear && worldPlans(L).length) { const LL = L; DITCH.clear(); KIT.clear.add('forts', (x, y) => inDitch(x, y) || covers(x, y, LL)); }
      if (L && L.world) try {
        const t0 = performance.now(), m0 = root.children.find(o => o.isMesh && o.material && o.material.map), tiles = m0 ? root.children.filter(o => o.isMesh && o.material === m0.material) : [];
        const grp = new KIT.T3.Group(); grp.name = 'forts'; let tris = 0, low = 0;
        // V3D_PERF (perf3d.js, 9 December 2026): a fort built before is kept on its plan and used again when the world is
        // rebuilt (a change of quality, a return to the open world); a new one is built in a later frame, one fort a frame,
        // so that the load (265-400 ms here, seconds on a slow computer) does not stall the page in one piece. The ditches
        // are dug in the ground at once, as before.
        const PF = window.V3D_PERF;
        for (const p of worldPlans(L)) {
          low += lowerGround(p, tiles);
          if (p.view3d) { grp.add(p.view3d); tris += p.built.tris; }
          else if (PF) PF.stream.job('fort', () => { const g = p.view3d || (p.view3d = build(p)); if (g) { grp.add(g); if (stats && stats.group === grp) stats.tris += p.built.tris; } }, 1);
          else { const g = build(p); if (g) { grp.add(g); tris += p.built.tris; } }
        }
        root.add(grp);
        stats = { group: grp, forts: worldPlans(L).length, ms: Math.round(performance.now() - t0), tris, lowered: low, plans: worldPlans(L).map(p => ({ x: Math.round(p.c[0]), y: Math.round(p.c[1]), kind: p.kind, gates: p.gates.length, ravelins: (p.ravelins || []).length, msPlan: p.ms, msBuild: p.built && p.built.ms, tris: p.built && p.built.tris, masonry: p.masonry })) };
        console.info('fortify3d: ' + stats.forts + ' forts, ' + tris + ' triangles, ' + stats.ms + ' ms');
      } catch (e) { console.warn('fortify3d:', e); }
      return r;
    };
    KIT.paint = function (g, L, items, pass) {
      const r = prevP ? prevP.apply(this, arguments) : undefined;
      if (pass === 'over' && L && L.world) for (const p of worldPlans(L)) try { paint(g, p); } catch (e) { console.warn('fortify3d paint:', e); }
      return r;
    };
  }
  window.V3D_FORT = { plan, build, extras, solid, zone, covers, lowerGround, paint, specOfWorld, offsetPoly, tick, town, unblock, VB, MD, MAS, PAL, stats: () => stats && Object.assign({}, stats, { group: undefined }, { masonry: Object.assign({}, MSTATS) }), group: () => stats && stats.group,
    set near(v) { MAS_NEAR = v; }, set budget(v) { masBudget = v; }, set tuftNear(v) { TUFT_NEAR = v; } };
})();
