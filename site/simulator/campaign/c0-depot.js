// 9e Simulator · web3d prototype: the depot of Longwy, 1791 (owner, 4 December 2026, docs/STORY_MODE.md, piece B).
//
// A small open world (the walk «dep0», played as the open world is: interlude.js steers the column, depot.js gives it
// its life) where the ten tutorial levels of the web game are played, each from a post in the valley that fits it.
// This file only builds the data, in the keys of genOpen (interlude.js), with a few keys of the depot's own:
//   vauban   the fortress of Longwy-Haut, traced here after Vauban's first system on a regular hexagon (the exterior
//            side, the perpendicular of a sixth, faces of two sevenths, flanks struck from the opposite shoulder), with
//            its ditch, covered way and glacis; drawn by country.js, kept off the column's way by genOpen;
//   solids   [x, y, w, h, rot]: the footprints of the buildings country.js draws itself (the church, the barracks);
//   plazas   [x, y, w, h, opts]: the place d'armes, painted as the web's drill squares;
//   grounds  [[poly], colour]: trodden earth painted on the ground (the exercise ground, the shooting range);
//   nofield  [poly]: where genOpen sows no field (the fortress and its glacis);
//   posts    the ten tutorial posts: { i (index in LEVELS), x, y, h (the way the company faces there), place, spawn
//            (the trail the company stands on when it comes back to this post), guard [x, y, h] };
//   exit     the post at the Luxembourg road, once the tutorial is done: the way to the frontier.
// Coordinates are metres on the map (x east, y south). Longwy-Haut stands on the plateau, about 14 m above the valley
// of the Chiers; Longwy-Bas, the bridge, the ford and the mill lie below it.
(() => {
  'use strict';
  const W = 700, H = 560, TAU = Math.PI * 2, D2R = Math.PI / 180;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]], sub = (a, b) => [a[0] - b[0], a[1] - b[1]], mul = (a, s) => [a[0] * s, a[1] * s];
  const len = a => Math.hypot(a[0], a[1]), nrm = a => mul(a, 1 / (len(a) || 1)), dot = (a, b) => a[0] * b[0] + a[1] * b[1];
  const lerp = (a, b, k) => a + (b - a) * k, sm = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
  const r2 = p => [+p[0].toFixed(2), +p[1].toFixed(2)];

  // ---------- the fortress: Vauban's first system on a hexagon ----------
  const FC = [420, 350], FR = 110;                                          // the centre and the radius of the bastions' points
  const GATES = { 2: 'Porte de France', 5: 'Porte de Bourgogne' };          // the curtains with a gate: west (180°) and east (0°)
  function vauban() {
    const V = k => [FC[0] + FR * Math.cos((30 + 60 * k) * D2R), FC[1] + FR * Math.sin((30 + 60 * k) * D2R)];
    const circleOnLine = (P0, dir, C, r) => { const f = sub(P0, C), b = 2 * dot(f, dir), c = dot(f, f) - r * r, d = Math.sqrt(Math.max(0, b * b - 4 * c)); return add(P0, mul(dir, (-b + d) / 2)); };
    const sides = [];
    for (let k = 0; k < 6; k++) {
      const A = V(k), B = V((k + 1) % 6), M = mul(add(A, B), 0.5), s = len(sub(B, A)), n = nrm(sub(FC, M)), Q = add(M, mul(n, s / 6));
      const SA = add(A, mul(nrm(sub(Q, A)), 2 / 7 * s)), SB = add(B, mul(nrm(sub(Q, B)), 2 / 7 * s));
      const FA = circleOnLine(B, nrm(sub(Q, B)), SB, len(sub(SB, SA))), FB = circleOnLine(A, nrm(sub(Q, A)), SA, len(sub(SA, SB)));
      sides.push({ k, A, B, Q, SA, SB, FA, FB, out: mul(n, -1), gate: GATES[k] || null });
    }
    // the magistral line (the top of the scarp), the bastions (full) and the curtains
    const mag = [], bastions = [], curtains = [], roots = [];
    for (const S of sides) { mag.push(S.A, S.SA, S.FA, S.FB, S.SB); roots.push(S.FA, S.FB); curtains.push({ a: S.FA, b: S.FB, gate: S.gate, k: S.k }); }
    for (let k = 0; k < 6; k++) { const P = sides[(k + 5) % 6], S = sides[k]; bastions.push([P.FB, P.SB, S.A, S.SA, S.FA]); }
    // the counterscarp: each face's line, 18 m out; across a curtain the two faces' lines meet (the re-entrant angle)
    const DITCH = 18, star = [];
    const offLine = (p, q, d) => { const t = nrm(sub(q, p)), o = [t[1], -t[0]], c = mul(add(p, q), 0.5), ou = dot(o, sub(c, FC)) > 0 ? o : mul(o, -1); return [add(p, mul(ou, d)), add(q, mul(ou, d))]; };
    const meet = (L1, L2) => { const [a, b] = L1, [c, d] = L2, r = sub(b, a), s = sub(d, c), den = r[0] * s[1] - r[1] * s[0]; const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den; return add(a, mul(r, t)); };
    for (let k = 0; k < 6; k++) {
      const P = sides[(k + 5) % 6], S = sides[k];
      const fPrev = offLine(P.SB, P.B, DITCH), fNext = offLine(S.A, S.SA, DITCH);      // the two faces of bastion k
      star.push(meet(fPrev, fNext));                                                   // before its point
      const fA = fNext, fB = offLine(S.SB, S.B, DITCH);
      star.push(meet(fA, fB));                                                         // before the curtain
    }
    // the inner foot of the rampart: the flank roots' polygon (convex) 16 m in
    const inset = (P, d) => { const n = P.length, out = []; for (let i = 0; i < n; i++) { const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n];
      const n1 = nrm([-(b[1] - a[1]), b[0] - a[0]]), n2 = nrm([-(c[1] - b[1]), c[0] - b[0]]), s1 = dot(n1, sub(FC, b)) > 0 ? 1 : -1;
      const m = add(n1, n2), k = d / (1 + dot(n1, n2)); out.push(add(b, mul(m, k * s1))); } return out; };
    const inner = inset(roots, 16);
    // the gates: in the middle of their curtain, the passage straight out through the ditch and the glacis
    const gates = sides.filter(S => S.gate).map(S => { const p = mul(add(S.FA, S.FB), 0.5); return { k: S.k, name: S.gate, p: r2(p), n: r2(S.out), d: len(sub(p, FC)) }; });
    // the glacis' outer foot, ray by ray from the centre: the counterscarp + the covered way (8 m) + the glacis (30 m)
    const rayHit = (P, ang) => { const d = [Math.cos(ang), Math.sin(ang)]; let best = 0;
      for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], s = sub(b, a), den = d[0] * s[1] - d[1] * s[0]; if (Math.abs(den) < 1e-9) continue;
        const ap = sub(a, FC), t = (ap[0] * s[1] - ap[1] * s[0]) / den, u = (ap[0] * d[1] - ap[1] * d[0]) / den; if (t > 0 && u >= 0 && u <= 1 && t > best) best = t; }
      return best; };
    const outer = []; for (let a = 0; a < 360; a += 3) { const t = a * D2R, r = rayHit(star, t) + 38; outer.push(r2([FC[0] + Math.cos(t) * r, FC[1] + Math.sin(t) * r])); }
    return { c: FC, R: FR, H: 6.5, ditch: DITCH, cw: 8, glacis: 30, mag: mag.map(r2), bastions: bastions.map(B => B.map(r2)), curtains: curtains.map(c => ({ a: r2(c.a), b: r2(c.b), gate: c.gate, k: c.k })),
      roots: roots.map(r2), inner: inner.map(r2), star: star.map(r2), outer, gates, sides: sides.map(S => ({ k: S.k, A: r2(S.A), B: r2(S.B), out: r2(S.out) })) };
  }
  const VB = vauban();
  const inPoly = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
  const segD = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L2)); return Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k); };
  const polyD = (x, y, P) => { let d = 1e9; for (let i = 0; i < P.length; i++) d = Math.min(d, segD(x, y, P[i], P[(i + 1) % P.length])); return d; };

  // ---------- Longwy-Haut: the place d'armes and the buildings round it ----------
  const [cx, cy] = FC;
  // the gates of the fortress fortify3d.js builds (r 70: the curtains 0.95 r + 10 m from the centre, the roads along
  // y = cy), and their inner mouths, behind the rampart (10 m) and its inner talus (3.2 m)
  const GX = [cx - 76.5, cx + 76.5], GI = [GX[0] + 14, GX[1] - 14];
  const PLACE = { x: cx, y: cy, w: 56, h: 44 };
  // the buildings country.js draws (props) and their footprints (solids)
  const BUILD = [
    ['church', cx, cy - 36, Math.PI / 2, [cx, cy - 36, 11, 24, 0]],                  // Saint-Dagobert: its tower on the place, the nave behind
    ['casMain', cx, cy + 38, Math.PI / 2, [cx, cy + 38, 42, 10, 0]],                   // the infantry barracks, along the south of the place (country.js, a caserne of three storeys; 18 December 2026)
    ['govHouse', cx - 37, cy - 27, Math.PI / 2, [cx - 37, cy - 27, 15, 10, 0]],       // the governor's house
    ['magazine', cx + 37, cy - 27, Math.PI / 2, [cx + 37, cy - 27, 11, 8, 0]],        // the powder magazine
    ['well', cx + 15, cy - 13, 0, null],                                    // the siege well
    ['flagpole', cx - 6, cy - 16, 0, null],
    ['armsStack', cx + 22, cy + 17, 0.3, null], ['armsStack', cx + 25, cy + 17, -0.4, null],
    ['sentry', GI[0] + 1.4, cy - 4.3, Math.PI, null], ['sentry', GI[1] - 1.4, cy + 4.3, 0, null]   // at the inner mouths of the gates
  ];
  const BIG = { church: 'church', barracks: 'house', govHouse: 'house', magazine: 'house' };
  // the town houses: rows along the street from gate to gate and round the place, inside the rampart
  const houses = [];
  const solidsHaut = BUILD.filter(b => b[4]).map(b => b[4]);
  const clearOf = (x, y, w, h) => {
    if (polyD(x, y, VB.inner) < Math.hypot(w, h) / 2 + 3 || !inPoly(x, y, VB.inner)) return false;
    if (Math.abs(x - cx) < PLACE.w / 2 + 3 + w / 2 && Math.abs(y - cy) < PLACE.h / 2 + 3 + h / 2) return false;
    if (Math.abs(y - cy) < 5.2 + h / 2) return false;                                    // the street from gate to gate
    if (Math.abs(x - cx) < 4.2 + w / 2 && Math.abs(y - cy) > PLACE.h / 2) return false;  // the lane north and south
    for (const [sx, sy, sw, sh] of solidsHaut) if (Math.abs(x - sx) < (sw + w) / 2 + 2.4 && Math.abs(y - sy) < (sh + h) / 2 + 2.4) return false;
    return !houses.some(q => Math.abs(q[0] - x) < (q[2] + w) / 2 + 0.6 && Math.abs(q[1] - y) < (q[3] + h) / 2 + 0.6);
  };
  { let s = 17;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (const row of [-9, 9, -22, 22, -34, 34, -46, 46]) for (let x = cx - 62; x < cx + 62; ) {
      const w = 5.5 + rnd() * 2.5, h = 4.6 + rnd() * 0.8, y = cy + row + (row > 0 ? 1 : -1) * rnd() * 0.6;
      if (clearOf(x + w / 2, y, w, h)) houses.push([+(x + w / 2).toFixed(1), +y.toFixed(1), +w.toFixed(1), +h.toFixed(1), 'house', 0]);
      x += w + 0.8 + rnd() * 1.2;
    }
  }


  // ---------- Longwy-Haut's town life (18 December 2026) ----------
  // The owner on the tutorial's opening: «es veu molt buit en general … només hi ha cases com a mig … hi ha molta
  // esplanada de terra». The rows of houses above leave most of the ground inside the rampart bare. Laid here, after the
  // lessons' dressing (DEPOT_DRESS) so that it keeps clear of every lesson, the march routes, the gates and the street,
  // and drawn by country.js (townLife: merged into the depot's cells, no draw call of its own):
  //   houses   terraced town houses (houses3d.js's plans, built into one mesh): rows on the two streets from the gates,
  //            two rows under the rampart in the north, a row facing a market by the Porte de Bourgogne;
  //   sheds    lean-to sheds and privies in the yards; the stables behind the barracks;
  //   walls    low dry-stone walls round the kitchen gardens and orchards behind the rows;
  //   gardens  the beds of the kitchen gardens (the soil painted, the crops drawn);
  //   props    woodpiles, carts, laundry, barrels, the market's stalls, benches, a well, an inn's sign;
  //   beasts   a horse at a cart, dogs, hens in the yards.
  // The lime trees (D._extraTrees), the townsfolk (civils) and the trodden lanes and paving (grounds) go where the
  // depot's own lists take them. Every piece is tested on the walk's grid (api.grid: nothing on a road, a lesson, a
  // house, a prop or a tree) and inside the town's ground of the fortress (fortify3d.js zone 5, 4 m off its rampart).
  function townLife(api) {
    const D = window.WALK_OPEN.dep0, G = api.grid, W = api.W, Fp = (D._fortPlans || [])[0], ZN = window.V3D_FORT && Fp ? (x, y) => V3D_FORT.zone(Fp, x, y) : () => 5;
    const LR = window.LESSONS3D ? LESSONS3D.PLACES.map((p, i) => LESSONS3D.rectOf(i, 1.5)).filter(Boolean) : [];
    let sd = 9001; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const T = D._town = { houses: [], sheds: [], walls: [], gardens: [], props: [], beasts: [], pave: [], why: {}, box: [GX[0] - 4, cy - 84, GX[1] + 4, cy + 84] };   // box: the town inside the works, drawn as one mesh (country.js)
    if (D._g0 == null) D._g0 = D.grounds.length; D.grounds.length = D._g0;   // (genOpen may run again: the town's grounds once)
    const why = k => { T.why[k] = (T.why[k] || 0) + 1; return false; };
    const inTown = (x, y, e) => { if (ZN(x, y) !== 5) return false; if (!e) return true; for (let a = 0; a < 8; a++) if (ZN(x + Math.cos(a * Math.PI / 4) * e, y + Math.sin(a * Math.PI / 4) * e) !== 5) return false; return true; };
    const code = (x, y) => { const i = Math.floor(x), j = Math.floor(y); return i < 0 || j < 0 || i >= W || j >= api.H ? 1 : G[j * W + i]; };
    const inLes = (x, y) => LR.some(r => x > r[0] && x < r[2] && y > r[1] && y < r[3]);
    // a rotated rectangle (centre, half sizes along its axis u = (c, s) and across it), every half metre of it free
    const rectPts = (x, y, hu, hv, c, s2, m) => { const P = []; for (let u = -hu - m; u <= hu + m + 1e-6; u += 0.5) for (let v = -hv - m; v <= hv + m + 1e-6; v += 0.5) P.push([x + c * u - s2 * v, y + s2 * u + c * v]); return P; };
    const free = (x, y, hu, hv, c, s2, m, e = 4) => {
      for (const [px, py] of rectPts(x, y, hu, hv, c, s2, m)) { if (code(px, py)) return why('grid'); if (inLes(px, py)) return why('lesson'); if (!inTown(px, py, 0)) return why('works'); }
      for (const [px, py] of rectPts(x, y, hu, hv, c, s2, 0).filter((_, i, A) => i % 7 === 0 || i === A.length - 1)) if (!inTown(px, py, e)) return why('rampart');
      return true;
    };
    const claim = (x, y, hu, hv, c, s2, v) => api.poly([[x - c * hu + s2 * hv, y - s2 * hu - c * hv], [x + c * hu + s2 * hv, y + s2 * hu - c * hv], [x + c * hu - s2 * hv, y + s2 * hu + c * hv], [x - c * hu - s2 * hv, y - s2 * hu + c * hv]], v);
    const quad = (x, y, hu, hv, c, s2) => [[x - c * hu + s2 * hv, y - s2 * hu - c * hv], [x + c * hu + s2 * hv, y + s2 * hu - c * hv], [x + c * hu - s2 * hv, y + s2 * hu + c * hv], [x - c * hu - s2 * hv, y - s2 * hu + c * hv]].map(r2);
    // a row of terraced houses along x (the street side `face`: +1 south, -1 north), from x0 to x1, its fronts on y
    // fy; each house as wide as it comes (5.2 to 7.4 m) and 7.5 to 9 m deep; party walls where two touch
    const row = (x0, x1, fy, face, opts = {}) => {
      const R = [];
      for (let x = x0; x < x1 - 4.6; ) {
        const w = Math.min(x1 - x, 5.2 + rnd() * 2.2), d = opts.d || 7.6 + rnd() * 1.2, y = fy - face * d / 2;
        if (w < 4.8) break;
        if (free(x + w / 2, y, w / 2, d / 2, 1, 0, 0.6)) { R.push({ x: +(x + w / 2).toFixed(2), y: +y.toFixed(2), w: +w.toFixed(2), d: +d.toFixed(2), door: face * Math.PI / 2 }); x += w + 0.04; }
        else { if (R.length) R[R.length - 1].end = true; x += 1; }
      }
      // party walls: a neighbour within 0.1 m along the row (the +x end of a house facing south is its east end)
      for (let i = 0; i < R.length; i++) { const h = R[i], e = R[i + 1] && !h.end && Math.abs(R[i + 1].x - R[i + 1].w / 2 - (h.x + h.w / 2)) < 0.1, wst = R[i - 1] && !R[i - 1].end && Math.abs(h.x - h.w / 2 - (R[i - 1].x + R[i - 1].w / 2)) < 0.1;
        h.party = face > 0 ? [false, false, !!e, !!wst] : [false, false, !!wst, !!e]; }
      for (const h of R) { claim(h.x, h.y, h.w / 2 + 0.3, h.d / 2 + 0.3, 1, 0, 3); T.houses.push(h);
        // the paving in front (a band of setts painted on the ground, a kerb drawn), and the front's own pavement
        T.pave.push(quad(h.x, fy + face * 0.9, h.w / 2 + 0.02, 0.9, 1, 0)); }
      return R;
    };
    // a kitchen garden or an orchard closed by a low wall (a gate gap on the side `gate`: 0 north, 1 east, 2 south, 3 west)
    const close = (x0, y0, x1, y1, kind, gate) => {
      const cxx = (x0 + x1) / 2, cyy = (y0 + y1) / 2, hu = (x1 - x0) / 2, hv = (y1 - y0) / 2;
      if (!free(cxx, cyy, hu, hv, 1, 0, 0.3, 3)) return false;
      const C = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
      for (let k = 0; k < 4; k++) { const a = C[k], b = C[(k + 1) % 4];
        if (k === gate) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t0 = 0.5 - 1.3 / L, t1 = 0.5 + 1.3 / L, P = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
          T.walls.push([r2(a), r2(P(t0))], [r2(P(t1)), r2(b)]); api.line([a, P(t0)], 0.5, 5); api.line([P(t1), b], 0.5, 5); }
        else { T.walls.push([r2(a), r2(b)]); api.line([a, b], 0.5, 5); } }
      if (kind === 'garden') {                                                    // beds of 1.2 m with paths between, along the longer side
        const along = hu >= hv, n = Math.floor(((along ? hv : hu) * 2 - 1.2) / 1.6);
        for (let i = 0; i < n; i++) { const o = (along ? y0 : x0) + 1.0 + i * 1.6; const B = along ? [[x0 + 1, o], [x1 - 1, o], [x1 - 1, o + 1.1], [x0 + 1, o + 1.1]] : [[o, y0 + 1], [o + 1.1, y0 + 1], [o + 1.1, y1 - 1], [o, y1 - 1]];
          T.gardens.push({ bed: B.map(r2), crop: Math.floor(rnd() * 5) }); D.grounds.push([B.map(r2), '#6e5236', 0.85]); }
        D.grounds.push([C.map(r2), '#9c8a5e', 0.45]);
      } else if (kind === 'orchard') {
        for (let x = x0 + 2.6; x < x1 - 2; x += 5.2) for (let y = y0 + 2.6; y < y1 - 2; y += 5.2) { const tx = x + (rnd() - 0.5) * 0.8, ty = y + (rnd() - 0.5) * 0.8; D._extraTrees.push({ x: +tx.toFixed(2), y: +ty.toFixed(2), r: 1.05 + rnd() * 0.25, sp: 'apple' }); api.disk(tx, ty, 0.9, 4); }
      }
      return true;
    };
    const prop = (k, x, y, h, r = 1.2) => { if (!free(x, y, r * 0.6, r * 0.6, 1, 0, 0, 2)) return false; T.props.push([k, +x.toFixed(2), +y.toFixed(2), +h.toFixed(3)]); api.disk(x, y, r, 6); return true; };
    const shed = (x, y, w, d, door, kind = 'shed') => { const c = Math.abs(Math.cos(door)) > 0.5; if (!free(x, y, (c ? d : w) / 2, (c ? w : d) / 2, 1, 0, 0.3, 2)) return false;
      T.sheds.push({ x, y, w, d, door, kind }); claim(x, y, (c ? d : w) / 2 + 0.2, (c ? w : d) / 2 + 0.2, 1, 0, 3); return true; };
    const beast = (k, x, y, h) => { if (code(x, y) || !inTown(x, y, 2)) return false; T.beasts.push({ k, x: +x.toFixed(2), y: +y.toFixed(2), h }); api.disk(x, y, k === 'horse' ? 1.3 : 0.4, 6); return true; };
    const tree = (x, y, sp = 'beech', lime = true) => { if (!free(x, y, 0.8, 0.8, 1, 0, 0.4, 2.5)) return false; D._extraTrees.push({ x, y, r: 1.0, sp, lime }); api.disk(x, y, 0.9, 4); return true; };
    const civ = (x, y, h, uni) => { if (code(x, y) || inLes(x, y)) return false; api.civils.push({ x, y, h, uni }); api.disk(x, y, 0.7, 6); return true; };

    // 1. the rows on the two streets from the gates (their fronts 7 m off the street's middle), and their back yards
    const sw = row(GX[0] + 13.5, cx - 49, cy - 7, 1), ss = row(GX[0] + 13.5, cx - 46.5, cy + 7, -1);
    const ew = row(cx + 43, GX[1] - 9, cy - 7, 1), es = row(cx + 46, GX[1] - 9, cy + 19, -1);   // the south row of the east stands back behind the market
    // 2. the rows under the rampart in the north, facing south over their gardens
    const nw = row(cx - 40, cx - 9, cy - 42.5, 1, { d: 8 }), ne = row(cx + 10, cx + 46, cy - 42.5, 1, { d: 8 });
    // 3. a row in the south-west, facing north over the gardens behind the west street
    const swr = row(cx - 56, cx - 34, cy + 47, -1, { d: 7.6 });
    // 4. the stables behind the barracks, a long low shed
    shed(cx, cy + 53.5, 34, 6.4, Math.PI / 2 + Math.PI, 'stable');
    // 5. the gardens and orchards behind the rows and in the corners, each closed by a low wall
    for (const [x0, y0, x1, y1, k, g] of [
      [cx - 60, cy - 27, cx - 47, cy - 16, 'garden', 2], [cx - 46, cy - 27, cx - 38, cy - 16, 'garden', 2], [cx - 40, cy - 33, cx - 22, cy - 25, 'orchard', 2],
      [cx - 20, cy - 33.5, cx - 12, cy - 24, 'garden', 1], [cx + 22, cy - 33.5, cx + 34, cy - 25, 'garden', 3], [cx + 46, cy - 33, cx + 64, cy - 21, 'orchard', 3],
      [cx + 52, cy - 19, cx + 64, cy - 11, 'garden', 0],
      [cx - 60, cy + 16, cx - 46, cy + 26, 'garden', 0], [cx - 60, cy + 28, cx - 46, cy + 36, 'garden', 1], [cx - 44, cy + 28, cx - 36, cy + 37, 'garden', 0],
      [cx + 50, cy + 31, cx + 64, cy + 43, 'orchard', 0], [cx + 38, cy + 33, cx + 48, cy + 43, 'garden', 0], [cx - 32, cy + 46, cx - 22, cy + 56, 'garden', 0], [cx + 24, cy + 46, cx + 36, cy + 55, 'orchard', 3]
    ]) close(x0, y0, x1, y1, k, g) || why('close');
    // 6. the yards: sheds, privies, woodpiles, laundry, a cart with its horse, hens and dogs
    for (const [x, y, w, d, door] of [[cx - 52, cy - 14, 2.6, 2, Math.PI / 2], [cx + 58, cy - 9.5, 2.6, 2, Math.PI / 2], [cx - 52, cy + 14.5, 2.4, 1.8, -Math.PI / 2], [cx + 54, cy + 27, 2.8, 2, -Math.PI / 2],
      [cx - 24, cy - 21.5, 2.4, 1.8, Math.PI / 2], [cx + 38, cy - 22, 2.4, 1.8, Math.PI / 2], [cx - 41, cy + 40, 2.4, 1.8, Math.PI]]) shed(x, y, w, d, door) || why('shed');
    for (const [k, x, y, h] of [['woodpile', cx - 56, cy - 13.5, 0], ['woodpile', cx + 62, cy - 9, 0], ['woodpile', cx - 28, cy - 22, 0.1], ['laundry', cx - 44, cy - 13.6, 0], ['laundry', cx + 50, cy + 28.5, 0.2], ['tub', cx - 46.8, cy - 12.6, 0],
      ['barrels', cx + 34, cy - 23, 0.3], ['crates', cx - 36, cy + 41, 0.2], ['hay', cx + 22, cy + 59, 0], ['woodpile', cx - 12, cy + 59, 0], ['cart', cx - 8, cy + 60, 0.1], ['barrels', cx + 12, cy + 59.6, 0.5]])
      prop(k, x, y, h) || why('prop');
    beast('horse', cx - 4.6, cy + 60.4, 0.1); beast('dog', cx - 51, cy - 11.6, 0.7); beast('dog', cx + 57, cy + 31.5, 2.2);
    for (const [x, y] of [[cx - 50, cy + 13], [cx + 52, cy - 8.5], [cx - 22, cy - 19.8], [cx + 40, cy - 20.5]]) for (let i = 0; i < 4; i++) beast('hen', x + (rnd() - 0.5) * 3, y + (rnd() - 0.5) * 1.6, rnd() * 6.28);
    // 7. the market by the Porte de Bourgogne: stalls, carts, barrels and sacks on a square of setts before the east row
    { const mx = cx + 57, my = cy + 13; T.pave.push(quad(mx, my, 9, 5.6, 1, 0)); T.market = [mx, my];
      for (const [k, x, y, h] of [['stall', mx - 5.5, my - 2.6, Math.PI / 2], ['stall', mx - 0.5, my - 2.6, Math.PI / 2], ['stall', mx + 4.5, my - 2.6, Math.PI / 2], ['stall', mx - 3, my + 2.6, -Math.PI / 2],
        ['cart', mx + 3.2, my + 2.8, 0.3], ['barrels', mx - 7.6, my + 2.2, 0], ['sack', mx + 6.8, my + 3.4, 0], ['crates', mx + 0.6, my + 2.6, 0.4], ['table', mx - 6.8, my - 0.2, Math.PI / 2], ['benches', mx + 7.6, my - 1.4, Math.PI / 2]])
        prop(k, x, y, h, k === 'stall' ? 1.7 : 1.1) || why('market'); }
    // 8. the lime trees: along the south of the place (before the barracks), along the two streets, by the market
    for (let x = cx - 20; x <= cx + 20.1; x += 6.6) tree(x, cy + 29.4) || why('tree');
    for (const x of [cx - 58, cx - 51.5, cx + 49, cx + 55.5]) { tree(x, cy - 4.6) || why('tree'); tree(x, cy + 4.6) || why('tree'); }
    for (const [x, y] of [[cx + 47, cy + 8], [cx + 47, cy + 18]]) tree(x, y) || why('tree');
    // 9. the townsfolk standing at their doors, in the market, in the gardens, at the edges of the place
    const U = ['cvb', 'cvl', 'cvl'];   // the kinds the depot's folk already wear (a new kind would add its own draw calls)
    for (const h of T.houses) if (rnd() < 0.28) civ(h.x + (rnd() - 0.5) * h.w * 0.6, h.y + Math.sin(h.door) * (h.d / 2 + 1.3), h.door + Math.PI, U[Math.floor(rnd() * 3)]);
    for (const [x, y, h] of [[cx + 52.5, cy + 11, 0.4], [cx + 58, cy + 13.2, 3.4], [cx + 61.5, cy + 11.4, 1.5], [cx + 55.5, cy + 15.6, -1.2], [cx - 53, cy - 21.5, 0.2], [cx + 28, cy - 29.2, 2.8],
      [cx - 54, cy + 31.5, 1.2], [cx + 30.6, cy + 27.8, 3.0], [cx + 31.6, cy + 28.4, 0.1], [cx - 3, cy + 30.6, 1.6]]) civ(x, y, h, U[Math.floor(rnd() * 3)]) || why('civ');
    // 10. the inn on the west street (its sign on the house nearest the place), the trodden lanes behind the rows
    if (sw.length) sw[sw.length - 1].sign = true; if (ew.length) ew[0].sign = true;
    for (const L of [[[cx - 62, cy - 15], [cx - 30, cy - 15]], [[cx - 62, cy + 15], [cx - 36, cy + 15]], [[cx + 44, cy - 15], [cx + 66, cy - 15]], [[cx - 30, cy - 15], [cx - 30, cy - 34]]])
      D.grounds.push([L[0][0] === L[1][0] ? [[L[0][0] - 1.1, L[0][1]], [L[0][0] + 1.1, L[0][1]], [L[1][0] + 1.1, L[1][1]], [L[1][0] - 1.1, L[1][1]]] : [[L[0][0], L[0][1] - 1.1], [L[1][0], L[1][1] - 1.1], [L[1][0], L[1][1] + 1.1], [L[0][0], L[0][1] + 1.1]], '#b5a27a', 0.5]);
    for (const P of T.pave) D.grounds.push([P, '#a7a194', 0.75]);
    T.n = { houses: T.houses.length, sheds: T.sheds.length, walls: T.walls.length, beds: T.gardens.length, props: T.props.length, beasts: T.beasts.length };
  }

  // ---------- the relief: the valley, the escarpment, the plateau ----------
  // the foot and the brow of the escarpment: a long gentle slope in the west (the road up, the woods), steep under the
  // fortress; the plateau 14 m above the valley, flat under the fortress
  const foot = x => x < 230 ? 152 : x > 320 ? 166 : lerp(152, 166, (x - 230) / 90);
  const brow = x => x < 230 ? 262 : x > 320 ? 206 : lerp(262, 206, sm((x - 230) / 90));
  const CHIERS = [[-40, 128], [60, 120], [150, 110], [230, 104], [310, 96], [400, 86], [500, 76], [600, 64], [740, 50]];
  const lineD = (x, y, P) => { let d = 1e9; for (let i = 1; i < P.length; i++) d = Math.min(d, segD(x, y, P[i - 1], P[i])); return d; };
  function height(x, y) {
    const up = sm((y - foot(x)) / (brow(x) - foot(x)));
    const fortK = sm((Math.hypot(x - cx, y - cy) - 175) / 60);                            // the fortress stands on level ground
    const swell = up * fortK * (1.3 * Math.sin(x / 140 + 0.4) * Math.sin(y / 160 + 1.1) + 0.8 * Math.sin((x - y) / 230));
    const north = y < 70 ? 3.2 * sm((70 - y) / 70) : 0;                                   // the far bank rises gently
    const r = lineD(x, y, CHIERS), riv = r < 40 ? -0.9 * (1 - r / 40) : 0;
    return 14 * up + swell + north + riv;
  }
  const C = 20, nx = Math.ceil(W / C) + 1, ny = Math.ceil(H / C) + 1, g = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) g[j * nx + i] = +height(i * C, j * C).toFixed(2);

  // ---------- the boulders of the escarpment under the fortress ----------
  const rocks = [];
  { let s = 401; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let n = 0; n < 90; n++) { const x = 270 + rnd() * 380, b = brow(x), f = foot(x), y = lerp(f + 6, b - 4, rnd());
      if (lineD(x, y, [[140, 142], [150, 165], [165, 195], [182, 228]]) < 8) continue;
      rocks.push([+x.toFixed(1), +y.toFixed(1), +(0.6 + rnd() * (rnd() < 0.2 ? 2.2 : 1.1)).toFixed(2)]); } }

  // ---------- the roads ----------
  const ROAD_VALLEY = [[-10, 152], [40, 150], [90, 146], [140, 142], [175, 137], [220, 131], [265, 125], [320, 120], [380, 117], [440, 117], [500, 114], [560, 110], [620, 104], [710, 98]];
  const ROAD_LUX = [[240, 128], [240, 112], [244, 92], [256, 70], [290, 45], [340, 28], [400, 14], [470, -6]];
  const ROAD_COTE = [[140, 142], [150, 165], [165, 195], [182, 228], [200, 262], [222, 300], [248, 330], [275, 346], [305, 351], [340, 350], [366, 350], [392, 350]];
  const ROAD_EAST = [[448, 350], [474, 350], [500, 350], [530, 352], [560, 355], [600, 360], [640, 362]];
  const roads = [
    { kind: 'main', pts: ROAD_VALLEY }, { kind: 'main', pts: ROAD_LUX }, { kind: 'main', pts: ROAD_COTE }, { kind: 'main', pts: ROAD_EAST },
    { kind: 'track', pts: [[200, 262], [170, 266], [140, 268], [110, 266], [88, 263]] },        // the wood track to the clearing
    { kind: 'track', pts: [[96, 145], [94, 128], [92, 108], [90, 85], [90, 62]] },              // to the ford and the meadow over the Chiers
    { kind: 'track', pts: [[248, 330], [242, 368], [236, 410], [229, 448]] },                   // to the shooting range
    { kind: 'track', pts: [[241, 372], [212, 386], [184, 402], [164, 416], [142, 402], [120, 393]] },   // to the closes and the camp de maniobres
    { kind: 'track', pts: [[600, 360], [603, 398], [592, 436], [568, 466]] },                   // to the orchards
    { kind: 'lane', pts: [[420, 372], [420, 380]] }
  ];

  // ---------- the posts of the ten tutorial levels ----------
  // spawn: the trail where the company stands when it is brought back to that post (its head at the last point)
  // Each post stands where its lesson's company stands when the lesson begins (owner, 15 December 2026: the lesson is
  // played at its place, lessons3d.js draws it there): the lesson's start, in the depot's coordinates, given its map's
  // place in lessons3d.js (PLACES). The camp de maniobres moved to the plain in the west, where lessons 3 and 10 fit.
  const posts = [
    { i: 0, x: 395, y: 352, h: 0, place: 'place', spawn: [[366, 350], [380, 350], [390, 351]], guard: [392, 358, 0] },   // where the street from the Porte de France comes onto the place, by the barracks' west wing and the recruits' tents (its lesson starts in the barracks' yard)
    // lessons 2 and 3 on the plateau east of the fortress (owner, 16 December 2026: each lesson's place stays built in
    // the depot's world, so no two lessons may share their ground; lesson 1 keeps the place d'armes, lesson 10 the camp)
    { i: 1, x: 589, y: 160, h: 0, place: 'clos', spawn: [[560, 132], [574, 146], [584, 158]], guard: [580, 150, Math.PI / 2] },
    { i: 2, x: 580, y: 262, h: 0, place: 'prats', spawn: [[544, 264], [558, 265], [574, 263]], guard: [572, 254, Math.PI / 2] },
    { i: 3, x: 59, y: 248, h: Math.PI, place: 'clar', spawn: [[160, 267], [110, 266], [80, 258], [66, 251]], guard: [52, 240, Math.PI / 2] },
    { i: 4, x: 406, y: 153, h: 0, place: 'moulin', spawn: [[380, 120], [392, 132], [400, 146]], guard: [398, 147, -Math.PI / 2] },
    { i: 5, x: 181, y: 482, h: 0, place: 'tir', spawn: [[236, 410], [212, 448], [190, 474]], guard: [176, 474, Math.PI] },
    { i: 6, x: 564, y: 501, h: 0, place: 'verger', spawn: [[592, 436], [578, 470], [568, 492]], guard: [558, 494, Math.PI] },
    { i: 7, x: 164, y: 412, h: 2.6, place: 'closos', spawn: [[212, 386], [192, 397], [172, 408]], guard: [158, 402, Math.PI / 2] },
    { i: 8, x: 56, y: 79, h: -Math.PI / 2, place: 'gue', spawn: [[93, 112], [90, 96], [66, 88]], guard: [46, 76, Math.PI] },
    { i: 9, x: 20, y: 390, h: 0, place: 'manoeuvre', spawn: [[100, 392], [60, 391], [32, 390]], guard: [12, 382, Math.PI / 2] }
  ];

  // ---------- the depot's world ----------
  const P = poly => poly.map(r2);
  const ex = { x: 78, y: 388, w: 140, h: 86 };                          // the camp de maniobres, on the plain in the west
  const EXERCISE = P([[ex.x - ex.w / 2, ex.y - ex.h / 2 + 6], [ex.x + ex.w / 2 - 6, ex.y - ex.h / 2], [ex.x + ex.w / 2, ex.y + ex.h / 2 - 4], [ex.x - ex.w / 2 + 4, ex.y + ex.h / 2]]);
  const RANGE = P([[222, 440], [238, 440], [232, 500], [214, 500]]);
  window.WALK_OPEN = window.WALK_OPEN || {};
  window.WALK_OPEN.dep0 = {
    w: W, h: H, world: true, hooks: 'DEPOT_HOOKS', hours: [9, 9], date: 'octubre de 1791', region: 'Lorena',
    start: [[300, 352], [318, 351]],
    relief: { c: C, nx, ny, g },
    // Longwy-Haut is built by fortify3d.js as the open world's fortress towns are (owner, 15 December 2026: the old
    // trace drawn by country.js was flat and bare beside them): Vauban's hexagon, six bastions, ravelins, a dry ditch,
    // the covered way and the glacis, faced in stone; its curtains about where the old trace's stood (0.95 r + 10 m),
    // its gates where the roads cross it. Its town is the depot's own (the place, the church, the barracks, the rows).
    // VB (the old trace) still gives the gates' narrows, the sentries and the ground kept free of fields.
    forts: [{ x: FC[0], y: FC[1], r: 70, rot: 0, style: { style: 'vauban', ditch: 'dry', stone: 'stone', sides: 6, town: false } }],
    roads,
    waters: [{ pts: CHIERS, width: 10 }],
    dest: 'haut',
    narrows: [
      { pts: [[VB.gates[0].p[0] - 22, VB.gates[0].p[1]], [VB.gates[0].p[0] + 17, VB.gates[0].p[1]]], hw: 3.2, say: 'La porta és estreta: hi passarem amb les files serrades. Serrez vos rangs – Marche!' },
      { pts: [[VB.gates[1].p[0] - 17, VB.gates[1].p[1]], [VB.gates[1].p[0] + 22, VB.gates[1].p[1]]], hw: 3.2, say: 'La porta és estreta: hi passarem amb les files serrades. Serrez vos rangs – Marche!' },
      { pts: [[180, 136], [262, 125]], hw: 5.5, say: 'El carrer de Longwy-Bas és estret: hi passarem amb les files serrades. Serrez vos rangs – Marche!' }
    ],
    streets: [{ pts: [[180, 136.5], [264, 125.5]] }, { pts: [[272, 124.5], [300, 121.5]] }],
    squares: [{ x: 240, y: 129, r: 9 }, { x: 253, y: 121, r: 6.5 }],
    // the church, the barracks, the governor's house and the magazine are built as every house of the game is
    // (houses3d.js: a real church, stone walls, slate; owner, 15 December 2026), on their footprints
    houses: houses.concat(BUILD.filter(b => BIG[b[0]]).map(([k, , , , f]) => [f[0], f[1], f[2], f[3], BIG[k], 0]), [
      // the water mill on the Chiers, the farms of the plateau and of the valley
      [372, 99.5, 7, 5, 'house', -0.11], [536, 252, 8, 5, 'house', 0.1], [548, 238, 9, 5.5, 'barn', 1.67], [118, 470, 8, 5, 'house', -0.2], [104, 484, 9, 5.5, 'barn', 1.4],
      [40, 128, 7, 4.6, 'house', 0.05], [56, 116, 8, 5, 'barn', 0.1], [600, 92, 7, 4.6, 'house', -0.12]
    ]),
    solids: BUILD.filter(b => b[4]).map(b => b[4]).concat([[224, 506, 22, 5, -0.15]]),
    props: BUILD.filter(b => !BIG[b[0]]).map(([k, x, y, r]) => [k, +x.toFixed(2), +y.toFixed(2), r, 0]).concat([
      ['butts', 224.2, 507.4, -0.15, 0], ['target', 219, 501.2, -Math.PI / 2 - 0.15, 0], ['target', 224, 500.4, -Math.PI / 2 - 0.15, 0], ['target', 229, 499.6, -Math.PI / 2 - 0.15, 0],
      ['chapel', 252, 115.5, Math.PI / 2, 4.5],                                               // the chapel of Longwy-Bas, on its little square
      ['cart', 284, 117, 0.1, 2], ['barrels', 262, 135, 0.4, 1.4], ['hay', 552, 250, 0.4, 1.6], ['woodpile', 528, 258, 0.2, 1.4], ['hay', 112, 478, 1.2, 1.6],
      ['woodpile', 50, 134, 0.1, 1.4], ['laundry', 212, 116, 0.2, 2], ['tub', 214, 114, 0, 1], ['crates', 364, 106, 0.3, 1.2], ['sack', 366, 104, 0, 0],
      ['signpost', 143, 147, 0.7, 0.8], ['signpost', 244, 132, 0.4, 0.8], ['signpost', 166, 421, 0.4, 0.8],
      ['calvary', 196, 270, 0.5, 1.4], ['table', 150, 386, 0.2, 1.2], ['armsStack', 155, 384, 0.4, 0]
    ]),
    civils: [[GI[0] + 1.0, cy + 3.7, Math.PI, 'fr'], [GI[1] - 1.0, cy - 3.7, 0, 'fr'],   // the sentries at the gates' inner mouths
      [cx - 6, cy - 13.5, Math.PI / 2, 'fr']],                                                                                   // and the one at the colours
    plazas: [[PLACE.x, PLACE.y, PLACE.w, PLACE.h, { chamfer: 3 }]],
    grounds: [[EXERCISE, '#b9a67c', 0.55], [RANGE, '#b09a72', 0.5]],
    nofield: [VB.outer, EXERCISE, P([[204, 430], [250, 430], [246, 512], [200, 512]])],
    woods: [
      [74, 205, 64, 32], [80, 318, 62, 30], [22, 262, 26, 52], [150, 236, 26, 22], [152, 302, 24, 20],   // the wood on the slope, round the clearing
      [600, 18, 110, 22], [30, 30, 46, 22], [690, 520, 50, 36], [48, 532, 60, 26], [330, 188, 26, 12], [520, 178, 40, 12], [660, 230, 46, 30]
    ],
    hedges: [[[300, 132], [330, 130], [360, 128]], [[470, 128], [500, 126], [530, 123]], [[150, 158], [176, 150], [205, 146]]],
    mills: [{ k: 'water', x: 371, y: 93.4, h: -0.11 }],
    pastures: [['cow', 132, 68, 5], ['cow', 470, 135, 4], ['sheep', 470, 250, 9], ['cow', 54, 92, 3], ['sheep', 300, 520, 8]],
    yard: { pts: [[528, 262], [546, 262], [546, 270], [528, 270]], hx: 530, hy: 263, hens: 6 },
    rocks,
    biomes: {
      anchors: { valley: [[230, 110, 160], [480, 100, 150], [60, 80, 120]], ardennes: [[80, 262, 70], [300, 185, 40]], brabant: [[560, 300, 160], [420, 470, 140], [620, 460, 120]], bocage: [[150, 440, 90]] },
      valleys: [{ pts: CHIERS, hw: 55 }]
    },
    places: [
      { id: 'haut', name: 'Longwy-Haut', x: cx, y: cy, r: 64, k: 'town', lx: cx, ly: cy - 40 },
      { id: 'bas', name: 'Longwy-Bas', x: 222, y: 128, r: 40, k: 'town', lx: 226, ly: 118 },
      { id: 'place', name: 'La plaça d\'armes', x: cx, y: cy, r: 24, k: 'place' },
      { id: 'pfr', name: 'Porte de France', x: VB.gates[0].p[0], y: VB.gates[0].p[1], r: 9, k: 'place', quiet: true },
      { id: 'pbg', name: 'Porte de Bourgogne', x: VB.gates[1].p[0], y: VB.gates[1].p[1], r: 9, k: 'place', quiet: true },
      { id: 'clar', name: 'La clariana', x: 86, y: 262, r: 20, k: 'place' },
      { id: 'moulin', name: 'El molí de la Chiers', x: 400, y: 108, r: 26, k: 'place', lx: 372, ly: 99 },
      { id: 'tir', name: 'El camp de tir', x: 228, y: 470, r: 26, k: 'place' },
      { id: 'verger', name: 'Els horts del sud', x: 560, y: 490, r: 28, k: 'place' },
      { id: 'closos', name: 'Els closos de l\'oest', x: 150, y: 430, r: 30, k: 'place' },
      { id: 'gue', name: 'El gual de la Chiers', x: 92, y: 90, r: 26, k: 'place' },
      { id: 'manoeuvre', name: 'El camp de maniobres', x: ex.x, y: ex.y, r: 40, k: 'place' },
      { id: 'clos', name: 'El clos de l\'altiplà', x: 614, y: 175, r: 28, k: 'place' },
      { id: 'prats', name: 'Els prats de l\'est', x: 617, y: 286, r: 36, k: 'place' },
      { id: 'lux', name: 'El camí de Luxemburg', x: 268, y: 58, r: 18, k: 'place' },
      { id: 'cote', name: 'La costa', x: 196, y: 250, r: 16, k: 'place', quiet: true }
    ],
    posts,
    exit: { x: 262, y: 62, h: -0.7, spawn: [[244, 96], [252, 76]], guard: [272, 70, Math.PI] },
    // where the company stands on the place for the closing scene: on the sand between the recruits' wagons (depot y 346.6
    // to 355.4) and the fountain (from y 360.8), with the wagons and the gateway behind it (owner, 18 December 2026: «al
    // moment més èpic, que és el vídeo final, està entre 2 carros»: at y 352 the line stood among the wagons)
    closingAt: [[388, 358], [408, 358]],
    marchOut: [[241, 116], [243, 96], [252, 76], [266, 61]],
    pois: [], signs: [{ x: 143, y: 147, to: ['haut', 'bas', 'clar'] }, { x: 244, y: 132, to: ['lux', 'haut', 'gue'] }, { x: 166, y: 421, to: ['manoeuvre', 'closos', 'haut'] }],
    // the townsfolk's walks (depot.js): round the place d'armes, along the street from gate to gate, down Longwy-Bas
    folk: [
      { pts: [[cx - 29.5, cy - 22.6], [cx + 29.5, cy - 22.6], [cx + 29.5, cy + 23.4], [cx - 29.5, cy + 23.4]], loop: true, n: 6 },
      { pts: [[VB.gates[0].p[0] + 19, cy + 2.2], [cx - 30, cy + 2.2]], n: 2 }, { pts: [[cx + 30, cy - 2.2], [VB.gates[1].p[0] - 19, cy - 2.2]], n: 2 },
      { pts: [[184, 133.4], [222, 128.6], [262, 123.4]], n: 4 }, { pts: [[262, 127.8], [222, 132.8], [186, 137.8]], n: 3 },
      { pts: [[236, 122], [238, 104], [246, 96]], n: 1 }
    ],
    // the company of the depot that drills on the place (depot.js): its centre goes round these corners, wheeling at each
    // (on the meadow north of the glacis since 16 December 2026: lesson 1's square and tents stand on the place)
    drill: { pts: [[398, 182], [424, 182], [424, 204], [398, 204]], h: 0, nFiles: 8 },
    // (17 December 2026, owner: «altres unitats fent instrucció a la plaça (de 9e, mateix model)») two platoons of the 9e
    // on the east half of the place d'armes, off lesson 1's square (x < 416) and its tents, inside the townsfolk's walk
    // round the place (cx ± 29.5, cy ± 23); one goes round, the other forward and back with a wheel at each end
    drills: [
      { pts: [[cx + 9, cy - 13], [cx + 20, cy - 13], [cx + 20, cy - 3], [cx + 9, cy - 3]], nFiles: 5, halt: 12 },
      { pts: [[cx + 20, cy + 15], [cx + 20, cy + 5], [cx + 10, cy + 5], [cx + 10, cy + 15]], nFiles: 4, halt: 7, halt0: 4 }
    ],
    goal: 'Segueix les ordres del capità Le Jay. L\'estrella vermella (★) de la brúixola i del minimapa marca on és la lliçó.',
    chapters: {},
    // the ten lessons' places, built into this world (lessons3d.js)
    after: api => { if (window.DEPOT_DRESS) window.DEPOT_DRESS(api); townLife(api); },
    post: [cx, cy], guard: [cx, cy, 0]
  };
})();
