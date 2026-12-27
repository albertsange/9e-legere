// 9e Simulator · web3d prototype: the open world's roads in 3D (docs/OPEN_WORLD_NEXT_LEVEL.md §7; the method is kept
// as a project skill in .claude/skills/lowpoly-roads/SKILL.md). View only: the line of every way is the data's
// (WALK_OPEN.mon1.roads, made to wind in campaign/c1-world.js), the column walks DRILL.roadPath through the same points,
// and the web game's kinds ('main' carries a bridge where it crosses a water) are not changed.
//
// Each way has a look (the data's `look`, else one from its kind), with its own width and cross-section:
// - high: a chaussée, 5.2 m of gravelled earth with a crown, two pairs of ruts, a grass verge, a ditch on each side, and
//   rows of trees on stretches of it (drawn with the world's trees: see farTrees below), a milestone every kilometre;
// - road: a plain country road, 4 m of earth, two ruts, now and then grass along its middle;
// - lane: 3 m, two ruts with a grass strip between them in places; in the bocage and the Ardennes it runs sunken between
//   earth banks with a hedge on top, with gaps for the field gates;
// - track: 2.4 m, two wheel ruts with grass between them all along, fading into the field where it ends;
// - path: a trodden footpath about a metre wide.
// The drawing (owner, 4 December 2026: "the roads are still very wide, very straight, they don't feel like roads"):
// - the line: the road items that meet end to end are chained, the points run through a centripetal Catmull-Rom
//   spline, resampled every 3 m and relaxed so that no bend is tighter than the look's minimum radius (the shift is
//   capped, so the road stays where the column walks), then splined again and resampled every metre;
// - the ribbon: one row a metre, its cross-section from outside in: grass (transparent), a frayed band of worn grass and
//   earth, the edge, the ruts (darker, a little lower), the crown or the middle strip. Each edge moves on its own with
//   noise at three lengths, the grass bites into it here and there and the wheels spill over it elsewhere, so that no
//   edge runs straight and the width is never constant; the bends widen a little on their inside;
// - the ground's height is read from the ground mesh's own triangles, so that no facet pokes through;
// - the ends: a free end fades into the grass; an end that meets another road opens into a flared mouth with a
//   wheel-worn patch; the ribbon stops at the water (the bridges and fords of country.js carry the road over);
// - finishes: setts in the towns; pebbles and edge stones; puddles in the ruts in the hollows (more after rain); banks
//   and hedges beside the sunken lanes; milestones on the high roads.
// The ribbons are transparent, write no depth and are drawn after the ground (renderOrder 2, before the overlay of
// map marks), so the outline and fog pass, which read the distance target, see only the ground under them. Everything
// is merged into one ribbon mesh and one opaque mesh (stones, banks, bushes) per 256 m chunk.
(() => {
  const KIT = window.V3D_KIT; if (!KIT) return;
  const T3 = KIT.T3;
  const PAD = 40, CHUNK = 256;
  // the looks: carriageway width (m), minimum bend radius, frayed band, crown height, the ruts' band [inner, outer] from
  // the middle, the share of grass in the middle strip, ditch, edge noise, the line's maximum shift when its bends are
  // eased, the flare of a junction's mouth, square metres of carriageway per pebble, the width of the painted underlayer
  const SPEC = {
    high: { look: 'high', w: 5.2, rmin: 28, fray: 0.3, crown: 0.08, ruts: [[0.6, 0.95], [1.55, 1.85]], mid: 0, ditch: true, gravel: 1, edge: 1, shift: 1.6, flare: 2.4, peb: 6, under: 3.4 },
    road: { look: 'road', w: 4.0, rmin: 15, fray: 0.28, crown: 0.05, ruts: [[0.5, 0.85]], mid: 0.3, gravel: 0.3, edge: 1, shift: 1.3, flare: 1.8, peb: 10, under: 2.4 },
    lane: { look: 'lane', w: 3.0, rmin: 9, fray: 0.25, crown: 0.03, ruts: [[0.42, 0.78]], mid: 0.75, banks: true, edge: 0.9, shift: 1.0, flare: 1.4, peb: 14, under: 1.7 },
    track: { look: 'track', w: 2.4, rmin: 6, fray: 0.22, crown: 0, ruts: [[0.38, 0.72]], mid: 1, edge: 0.8, shift: 0.9, flare: 1.1, peb: 24, under: 0 },
    path: { look: 'path', w: 1.0, rmin: 3.5, fray: 0.16, crown: 0, ruts: null, mid: 0, edge: 0.55, shift: 0.7, flare: 0.8, peb: 0, under: 0.45 },
  };
  const KIND_LOOK = { main: 'road', lane: 'lane', track: 'track', path: 'path' };
  // the road's earth by region (sRGB): Flanders pale sandy loam, the marsh dark wet loam, the bocage brown loam, Brabant
  // a warm loam, the valleys a grey-brown, the Ardennes grey stony earth. Kept desaturated: the post pass warms and
  // saturates, and anything near '#bcab8e' already reads orange (the first version)
  const EARTH = { flanders: '#9a917f', marsh: '#6f6758', bocage: '#877a68', brabant: '#948876', valley: '#8e877a', ardennes: '#83817c', country: '#918877' };
  const SETT = ['#a39c92', '#918b84', '#aca396', '#968c7f', '#8a8580', '#b0a99c'], MORTAR = '#6f6a63', GRAVEL = '#aaa79f';
  const WET_MUD = '#5f5546', GRASS_WORN = '#87955a', GRASS = '#86a552', DITCH = '#4f6a37', WET = '#46524a', BANK = '#6d6248';
  const HEDGE = ['#4d7633', '#58843a', '#44692e', '#628c3f', '#507a36'];
  const LIFT = 0.07;

  const col = h => new T3.Color(h);
  const EC = {}; for (const k in EARTH) EC[k] = col(EARTH[k]);
  const WMUD = col(WET_MUD), SC = SETT.map(col), MC = col(MORTAR), GV = col(GRAVEL), GW = col(GRASS_WORN), GG = col(GRASS), BANKG = col('#a39f55'), DC = col(DITCH), WC = col(WET), BC = col(BANK), HC = HEDGE.map(col);
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const vn = s => { const i = Math.floor(s), f = s - i, u = f * f * (3 - 2 * f); return hash(i) * (1 - u) + hash(i + 1) * u; };
  const sn = s => vn(s) * 2 - 1;                                                // value noise in -1..1
  const vn2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), h = (a, b) => hash(a * 57.3 + b * 131.9);
    return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
  const smooth01 = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const segD = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy, k = q ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / q)) : 0; return Math.hypot(x - a[0] - k * dx, y - a[1] - k * dy); };
  const segP = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy, k = q ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / q)) : 0; return [a[0] + k * dx, a[1] + k * dy]; };

  // ---------- the line ----------
  // centripetal Catmull-Rom (alpha 0.5: no cusps or loops where the points are uneven), sampled every `step` metres
  function spline(P, step) {
    if (P.length < 3) return P.map(p => p.slice());
    const out = [], n = P.length, ex = (a, b) => [2 * a[0] - b[0], 2 * a[1] - b[1]];
    const td = (a, b) => Math.max(1e-4, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])));
    for (let i = 0; i < n - 1; i++) {
      const p0 = i ? P[i - 1] : ex(P[0], P[1]), p1 = P[i], p2 = P[i + 1], p3 = i + 2 < n ? P[i + 2] : ex(P[n - 1], P[n - 2]);
      const t0 = 0, t1 = td(p0, p1), t2 = t1 + td(p1, p2), t3 = t2 + td(p2, p3), m = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
      for (let k = 0; k < m; k++) {
        const t = t1 + (t2 - t1) * k / m, L = (a, b, ta, tb) => [a[0] * (tb - t) / (tb - ta) + b[0] * (t - ta) / (tb - ta), a[1] * (tb - t) / (tb - ta) + b[1] * (t - ta) / (tb - ta)];
        const A1 = L(p0, p1, t0, t1), A2 = L(p1, p2, t1, t2), A3 = L(p2, p3, t2, t3), B1 = L(A1, A2, t0, t2), B2 = L(A2, A3, t1, t3);
        out.push(L(B1, B2, t1, t2));
      }
    }
    out.push(P[n - 1].slice()); return out;
  }
  function resample(P, step) {                                                  // even steps along the line
    const out = [P[0].slice()]; let carry = 0;
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1], b = P[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]); let s = step - carry;
      while (s <= d) { out.push([a[0] + (b[0] - a[0]) * s / d, a[1] + (b[1] - a[1]) * s / d]); s += step; }
      carry = d - (s - step);
    }
    const l = P[P.length - 1], q = out[out.length - 1]; if (Math.hypot(l[0] - q[0], l[1] - q[1]) > step * 0.3) out.push(l.slice()); else out[out.length - 1] = l.slice();
    return out;
  }
  const circR = (a, b, c) => { const ab = Math.hypot(b[0] - a[0], b[1] - a[1]), bc = Math.hypot(c[0] - b[0], c[1] - b[1]), ca = Math.hypot(a[0] - c[0], a[1] - c[1]), cr = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])); return cr < 1e-9 ? 1e9 : ab * bc * ca / (2 * cr); };
  // eases the bends tighter than rmin: the points of a 3 m resample are pulled towards their neighbours' midpoint
  // where the circle through the points 6 m either side is too small, each kept within `shift` of where it was
  function relax(P, rmin, shift) {
    const O = P.map(p => p.slice()), n = P.length, K = 2;
    for (let it = 0; it < 160; it++) {
      let moved = 0;
      for (let i = K; i < n - K; i++) {
        if (circR(P[i - K], P[i], P[i + K]) >= rmin) continue;
        for (let j = Math.max(1, i - 1); j <= Math.min(n - 2, i + 1); j++) {
          const mx = (P[j - 1][0] + P[j + 1][0]) / 2, my = (P[j - 1][1] + P[j + 1][1]) / 2;
          let x = P[j][0] + (mx - P[j][0]) * 0.5, y = P[j][1] + (my - P[j][1]) * 0.5;
          const dx = x - O[j][0], dy = y - O[j][1], d = Math.hypot(dx, dy); if (d > shift) { x = O[j][0] + dx / d * shift; y = O[j][1] + dy / d * shift; }
          P[j][0] = x; P[j][1] = y;
        }
        moved++;
      }
      if (!moved) break;
    }
    return P;
  }
  // the road items that meet end to end are chained into one line, so that the spline runs on through the joint: only
  // where exactly two ends of the same look meet (within 2 m) and the road goes on there (a turn under 70 degrees); a
  // node of three or more ends is a junction
  function chain(list) {
    const L = list.map(r => ({ look: r.look, pts: r.pts.map(p => p.slice()) })), near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 2;
    const ends = () => { const E = []; L.forEach((r, i) => { E.push([i, 0, r.pts[0]], [i, 1, r.pts[r.pts.length - 1]]); }); return E; };
    const dirAt = (P, e) => { const a = e ? P[P.length - 1] : P[0], b = e ? P[P.length - 2] : P[1]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; return [(a[0] - b[0]) / d, (a[1] - b[1]) / d]; };   // outwards
    for (let again = true; again;) {
      again = false; const E = ends();
      for (const [i, ei, p] of E) {
        const at = E.filter(q => near(q[2], p)); if (at.length !== 2) continue;
        const [j, ej] = at.find(q => q[0] !== i || q[1] !== ei); if (j === i || L[j].look !== L[i].look) continue;
        const u = dirAt(L[i].pts, ei), v = dirAt(L[j].pts, ej); if (-(u[0] * v[0] + u[1] * v[1]) < Math.cos(70 * Math.PI / 180)) continue;   // the two go on through the joint
        const A = ei ? L[i].pts : L[i].pts.slice().reverse(), B = ej ? L[j].pts.slice().reverse() : L[j].pts;
        L[i].pts = A.concat(B.slice(1)); L.splice(j, 1); again = true; break;
      }
    }
    return L;
  }
  // the web data has a few hooks where two roads were joined: a control point where the line turns back by more than
  // 110 degrees. Next to an end it is an overshoot ([855,562] [872,559] [850,564]) and the point is dropped; inside
  // the line it is a fork at a node, and the line is cut there into two roads that meet (a junction)
  function unhook(P) {
    const Q = P.map(p => p.slice()), out = [];
    const back = (a, b, c) => { const ux = b[0] - a[0], uy = b[1] - a[1], vx = c[0] - b[0], vy = c[1] - b[1], lu = Math.hypot(ux, uy) || 1, lv = Math.hypot(vx, vy) || 1; return (ux * vx + uy * vy) / (lu * lv) < Math.cos(110 * Math.PI / 180); };
    for (let again = true; again && Q.length > 2;) {
      again = false;
      for (const i of [1, Q.length - 2]) if (Q.length > 2 && back(Q[i - 1], Q[i], Q[i + 1])) { Q.splice(i, 1); again = true; break; }
    }
    let st = 0;
    for (let i = 2; i < Q.length - 2; i++) if (back(Q[i - 1], Q[i], Q[i + 1])) { out.push(Q.slice(st, i + 1)); st = i; }
    out.push(Q.slice(st));
    return out;
  }

  // ---------- the ground's height, from its own triangles ----------
  // The ground is a jittered faceted mesh (web3d.js buildWorld); its facets are flat between vertices at hgt(), so a
  // ribbon at hgt() would sink under them where the ground bulges. Its triangles near the roads go into a grid of
  // 4 m cells; a point takes the height of the facet under it (hgt() where none is found).
  function groundOf(root, need) {
    const m0 = root.children.find(o => o.isMesh && o.material && o.material.map), C = 4, cells = new Map();
    const tiles = m0 ? root.children.filter(o => o.isMesh && o.material === m0.material) : [];
    const T = []; let nt = 0;
    const near = new Set(); for (const k of need) { const i = Math.round(k / 8192), j = k - i * 8192; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) near.add((i + a) * 8192 + j + b); }   // the cells needed, widened by two (a facet spans at most two)
    for (const t of tiles) {
      const p = t.geometry.attributes.position.array;
      for (let k = 0; k < p.length; k += 9) {
        const x0 = Math.min(p[k], p[k + 3], p[k + 6]), x1 = Math.max(p[k], p[k + 3], p[k + 6]), z0 = Math.min(p[k + 2], p[k + 5], p[k + 8]), z1 = Math.max(p[k + 2], p[k + 5], p[k + 8]);
        if (!near.has(Math.floor((x0 + x1) / 2 / C) * 8192 + Math.floor((z0 + z1) / 2 / C))) continue;   // (one look-up rejects most triangles)
        const i0 = Math.floor(x0 / C), i1 = Math.floor(x1 / C), j0 = Math.floor(z0 / C), j1 = Math.floor(z1 / C);
        let use = false; for (let i = i0; i <= i1 && !use; i++) for (let j = j0; j <= j1; j++) if (need.has(i * 8192 + j)) { use = true; break; }
        if (!use) continue;
        const id = nt++; for (let q = 0; q < 9; q++) T.push(p[k + q]);
        for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const key = i * 8192 + j; if (!need.has(key)) continue; let l = cells.get(key); if (!l) cells.set(key, l = []); l.push(id); }
      }
    }
    const F = new Float32Array(T);
    return (x, z) => {
      const l = cells.get(Math.floor(x / C) * 8192 + Math.floor(z / C));
      if (l) for (const id of l) {
        const o = id * 9, ax = F[o], az = F[o + 2], bx = F[o + 3], bz = F[o + 5], cx = F[o + 6], cz = F[o + 8];
        const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-9) continue;
        const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d, w = 1 - u - v;
        if (u >= -1e-4 && v >= -1e-4 && w >= -1e-4) return u * F[o + 1] + v * F[o + 4] + w * F[o + 7];
      }
      return KIT.hgt(x, z);
    };
  }

  // ---------- building ----------
  let last = null, base = null;
  function roadsOf(items) { return items.filter(it => it._k === 'road').map(it => { const [pts, o = {}] = it._a; return { look: SPEC[o.look] ? o.look : KIND_LOOK[o.kind] || 'lane', kind: o.kind, pts }; }); }
  // the smoothed lines of a level, kept (the painted underlayer and the rows of trees follow them too)
  function baseLines(L, items) {
    if (base && base.L === L) return base.lines;
    const lines = [];
    // (v4) in a fortress's works the drawn line is the walked one (DRILL.roadPath of the data): the gates, their bridges
    // and the passage through the rampart follow the walked line, and the drawn line, splined and eased, lay 1-1.5 m off
    // the gate's deck. FPL: the fortress plans (fortify3d.js, made by interlude.js before the view is built)
    const DW = window.WALK_OPEN && WALK_OPEN[L.walk || 'mon1'], FPL = (window.V3D_FORT && DW && DW._fortPlans || []).filter(p => p.R);
    let WK = null;
    const walked = () => { if (WK) return WK; WK = [];
      for (const r of roadsOf(items)) { if (!FPL.some(p => r.pts.some(q => q[0] > p.R.x0 - 40 && q[1] > p.R.y0 - 40 && q[0] < p.R.x0 + p.R.w + 40 && q[1] < p.R.y0 + p.R.h + 40))) continue;
        const G = window.DRILL ? DRILL.roadPath(r.pts).pts : r.pts; for (let i = 1; i < G.length; i++) WK.push([G[i - 1], G[i]]); }
      return WK; };
    const snapForts = (Q, segs) => {
      for (const p of Q) {
        let w = 0;
        for (const F of FPL) { const R0 = F.R, ex = Math.max(R0.x0 - p[0], p[0] - R0.x0 - R0.w, 0), ey = Math.max(R0.y0 - p[1], p[1] - R0.y0 - R0.h, 0), e = Math.hypot(ex, ey);
          if (e > 14) continue; w = Math.max(w, 1 - smooth01(e / 14)); }
        if (w <= 0) continue;
        let best = null; for (const [a, b] of segs) { if (Math.abs(a[0] - p[0]) > 30 || Math.abs(a[1] - p[1]) > 30) continue; const d = segD(p[0], p[1], a, b); if (d < 4 && (!best || d < best.d)) best = { d, q: segP(p[0], p[1], a, b) }; }
        if (best) { p[0] += (best.q[0] - p[0]) * w; p[1] += (best.q[1] - p[1]) * w; }
      }
    };
    for (const r of chain(roadsOf(items))) for (const P of unhook(r.pts)) {
      const S = SPEC[r.look];
      for (const [a, b] of [[0, 1], [P.length - 1, P.length - 2]]) {           // a road that leaves the map runs on into the country
        const p = P[a], q = P[b]; if (!q) continue; const dx = p[0] - q[0], dy = p[1] - q[1], d = Math.hypot(dx, dy) || 1;
        if (p[0] <= 0.5 || p[1] <= 0.5 || p[0] >= L.w - 0.5 || p[1] >= L.h - 0.5) { const e = [p[0] + dx / d * PAD, p[1] + dy / d * PAD]; if (a === 0) P.unshift(e); else P.push(e); }
      }
      let Q = resample(spline(P, 1), 3); Q = relax(Q, S.rmin, S.shift); Q = resample(spline(Q, 0.5), 1);
      if (FPL.length) snapForts(Q, walked());
      lines.push({ look: r.look, S, P: Q, seed: Math.floor(hash(Q[0][0] * 0.37 + Q[0][1] * 0.11) * 997) });
    }
    lines.sort((a, b) => b.S.w - a.S.w);                                        // (for the junctions: the wider road first)
    // the junctions: an end within reach of another road's line opens into it (the line is carried to that road's
    // centre); otherwise it is a free end and fades
    const junctions = [];
    for (const ln of lines) {
      ln.ends = [null, null];
      for (const e of [0, 1]) {
        const P = ln.P, p = e ? P[P.length - 1] : P[0]; let best = null;
        for (const o of lines) {
          if (o === ln) continue; const reach = o.S.w / 2 + 4;
          for (let i = 1; i < o.P.length; i++) { const a = o.P[i - 1], b = o.P[i]; if (Math.abs(a[0] - p[0]) > reach + 2 || Math.abs(a[1] - p[1]) > reach + 2) continue;
            const d = segD(p[0], p[1], a, b); if (d < reach && (!best || d < best.d)) best = { d, q: segP(p[0], p[1], a, b), o }; }
        }
        if (!best) continue;
        // two ways that run on top of each other and end at the same point (a trunk road linked back onto a block road)
        // meet nothing there: both ends are free (else each would open a mouth into the other, a stub in the field)
        { const o = best.o, oe = [0, o.P.length - 1].find(k => Math.hypot(o.P[k][0] - best.q[0], o.P[k][1] - best.q[1]) < 2.5);
          if (oe !== undefined) { const pi = e ? P[Math.max(0, P.length - 6)] : P[Math.min(P.length - 1, 5)], oi = o.P[oe ? Math.max(0, oe - 5) : Math.min(o.P.length - 1, 5)];
            const ux = p[0] - pi[0], uy = p[1] - pi[1], vx = o.P[oe][0] - oi[0], vy = o.P[oe][1] - oi[1];
            if ((ux * vx + uy * vy) / ((Math.hypot(ux, uy) * Math.hypot(vx, vy)) || 1) > 0.82) continue; } }
        ln.ends[e] = best;
        if (best.d > 0.3) { const ext = resample([p, best.q], 1).slice(1); if (e) P.push(...ext); else P.unshift(...ext.reverse()); }
        if (!junctions.some(j => Math.hypot(j.x - best.q[0], j.y - best.q[1]) < 6)) junctions.push({ x: best.q[0], y: best.q[1], r: Math.max(best.o.S.w, ln.S.w) / 2 + ln.S.flare });
      }
    }
    // the segments of every line in a grid of 8 m cells (for the crossings, and for the meeting of the ways in build)
    const grid = new Map(), GC = 8, gk = (gx, gy) => (gx + 64) * 8192 + gy + 64;
    lines.forEach((ln, li) => { const P = ln.P; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i];
      for (let gx = Math.floor(Math.min(a[0], b[0]) / GC); gx <= Math.floor(Math.max(a[0], b[0]) / GC); gx++) for (let gy = Math.floor(Math.min(a[1], b[1]) / GC); gy <= Math.floor(Math.max(a[1], b[1]) / GC); gy++) {
        const k = gk(gx, gy); let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(li, i); } } });
    // the crossings: two lines that cross away from their ends (an X, or two ways that meet at a sharp angle and run
    // on side by side) are junctions too, so that their verges, ditches, banks and hedges give way there
    const segX = (a, b, c, d) => { const r1x = b[0] - a[0], r1y = b[1] - a[1], r2x = d[0] - c[0], r2y = d[1] - c[1], den = r1x * r2y - r1y * r2x; if (Math.abs(den) < 1e-9) return null;
      const t = ((c[0] - a[0]) * r2y - (c[1] - a[1]) * r2x) / den, u = ((c[0] - a[0]) * r1y - (c[1] - a[1]) * r1x) / den; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + t * r1x, a[1] + t * r1y] : null; };
    lines.forEach((ln, li) => { const P = ln.P; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], ka = gk(Math.floor(a[0] / GC), Math.floor(a[1] / GC)), kb = gk(Math.floor(b[0] / GC), Math.floor(b[1] / GC));
      const l = ka === kb ? grid.get(ka) || [] : (grid.get(ka) || []).concat(grid.get(kb) || []);
      for (let q = 0; q < l.length; q += 2) { const lj = l[q], j = l[q + 1]; if (lj <= li) continue; const o = lines[lj], X = segX(a, b, o.P[j - 1], o.P[j]); if (!X) continue;
        if (!junctions.some(J => Math.hypot(J.x - X[0], J.y - X[1]) < 6)) junctions.push({ x: X[0], y: X[1], r: Math.max(o.S.w, ln.S.w) / 2 + 1.5, cross: true }); } } });
    base = { L, lines, junctions, grid, gk, GC }; return lines;
  }
  // the regions' weights (biome.js), or none
  const bio = () => (window.V3D_BIOMES && V3D_BIOMES.active() ? V3D_BIOMES : null);

  function build(L, items, root) {
    const t0 = performance.now();
    const BIO = bio(), NAMES = BIO ? BIO.NAMES : [];
    const D = window.WALK_OPEN && WALK_OPEN[L.walk || 'mon1'], towns = D ? D.places.filter(p => p.k === 'town') : [];
    const rain = !!(L.rain || (window.WORLD && WORLD.state && (WORLD.state() || {}).rain));
    // the waters, as segments in a grid of 16 m cells (a road is cut where it crosses one)
    const WG = new Map(), WCELL = 16;
    for (const it of items) if (it._k === 'river' && it.line) {
      const l = it.line.map(p => Array.isArray(p) ? p : [p.x, p.y]), hw = (it.width || 4) / 2 + 0.7, half = (it.width || 4) / 2;
      for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i];
        for (let gx = Math.floor((Math.min(a[0], b[0]) - hw) / WCELL); gx <= Math.floor((Math.max(a[0], b[0]) + hw) / WCELL); gx++) for (let gy = Math.floor((Math.min(a[1], b[1]) - hw) / WCELL); gy <= Math.floor((Math.max(a[1], b[1]) + hw) / WCELL); gy++) {
          const k = gx * 4096 + gy; let Lw = WG.get(k); if (!Lw) WG.set(k, Lw = []); Lw.push([a, b, hw, half]); } }
    }
    const wet = (x, y, edge) => { const Lw = WG.get(Math.floor(x / WCELL) * 4096 + Math.floor(y / WCELL)); return !!Lw && Lw.some(([a, b, hw, half]) => segD(x, y, a, b) < (edge ? half + edge : hw)); };
    // the bridges and the fords (country.js draws them; interlude.js puts a bridge where a main road crosses a water and
    // a ford where any other way does). A way runs on over a bridge's deck, narrowed between its parapets, and down into
    // the water at a ford. The deck's top is the one country.js lays: a stone bridge one metre at a time on the ground
    // (each metre flat at hgt + 0.12, so the ribbon takes the higher of the two metres it lies between), a timber one level
    const BR = [], FO = [];
    for (const it of KIT.mergeBridges ? KIT.mergeBridges(items) : items) {
      if (it._k === 'bridge') {
        const [x, y, ang, o = {}] = it._a, span = o.span || 10, w = o.width || (o.stone ? 4 : 3.5), c = Math.cos(ang), sn_ = Math.sin(ang);
        let top, Ld;
        if (o.stone) { Ld = span + 3; const T = []; for (let u = -Ld / 2; u < Ld / 2 - 0.01; u += 1) T.push(KIT.hgt(x + c * (u + 0.5), y + sn_ * (u + 0.5)) + 0.12);
          top = u => { const f = u + Ld / 2, i = Math.max(0, Math.min(T.length - 1, Math.floor(f))), j = Math.max(0, Math.min(T.length - 1, f - i > 0.5 ? i + 1 : i - 1)); return Math.max(T[i], T[j]); }; }
        else { Ld = span + 1; const t = Math.max(KIT.hgt(x + c * span / 2, y + sn_ * span / 2), KIT.hgt(x - c * span / 2, y - sn_ * span / 2)) + 0.35 + 0.11; top = () => t; }
        BR.push({ x, y, c, s: sn_, hw: w / 2, Ld, top });
      }
      if (it._k === 'ford') { const [x, y, ang, o = {}] = it._a; FO.push({ x, y, c: Math.cos(ang), s: Math.sin(ang), half: (o.n || 6) * (o.step || 0.85) / 2 }); }
    }
    // the bridge a point of a way is on or near: its deck's frame (u along, v across), if the way runs along it
    // (v4: the bridges, fords, fortresses and junctions are looked up in a grid of 32 m cells, each item listed in every
    // cell its reach touches; the loops over all of them, once per row, cost about 40 ms of the build)
    const PG = new Map(), PGC = 32, pgk = (x, y) => Math.floor(x / PGC) * 4096 + Math.floor(y / PGC), NONE = [];
    const pput = (kind, o, x0, y0, x1, y1) => { for (let i = Math.floor(x0 / PGC); i <= Math.floor(x1 / PGC); i++) for (let j = Math.floor(y0 / PGC); j <= Math.floor(y1 / PGC); j++) { const k = i * 4096 + j; let e = PG.get(k); if (!e) PG.set(k, e = { b: [], f: [], p: [], j: [] }); e[kind].push(o); } };
    for (const b of BR) { const r = b.Ld / 2 + 8 + b.hw; pput('b', b, b.x - r, b.y - r, b.x + r, b.y + r); }
    for (const f of FO) { const r = f.half + 8; pput('f', f, f.x - r, f.y - r, f.x + r, f.y + r); }
    const near4 = (x, y) => PG.get(pgk(x, y)) || null;
    const bridgeAt = (x, y, tx, ty) => { const e = near4(x, y); if (!e) return null; for (const b of e.b) { const dx = x - b.x, dy = y - b.y, u = dx * b.c + dy * b.s, v = -dx * b.s + dy * b.c;
      if (Math.abs(v) < b.hw + 2.5 && Math.abs(u) < b.Ld / 2 + 7 && Math.abs(tx * b.c + ty * b.s) > 0.7) return { b, u, v }; } return null; };
    // the fortresses (fortify3d.js): their ditches are dug after the roads are laid, so nothing of a way may hang over a
    // ditch (zone 3); the gate's road (zone 6) crosses it on the fortress's own bridge
    const FP = (window.V3D_FORT && D && D._fortPlans) || [];
    for (const p of FP) if (p.R) pput('p', p, p.R.x0 - 8, p.R.y0 - 8, p.R.x0 + p.R.w + 8, p.R.y0 + p.R.h + 8);
    const fortNear = (x, y) => { const e = near4(x, y); if (!e) return null; for (const p of e.p) { const Rr = p.R; if (Rr && x > Rr.x0 - 8 && y > Rr.y0 - 8 && x < Rr.x0 + Rr.w + 8 && y < Rr.y0 + Rr.h + 8) return p; } return null; };
    // (27 December 2026) what a fortress's own deck or paved passage carries over: its ditch (3) or its rampart (4) before
    // the roads' corridors were cut. A row's alpha is 0 there, but the triangles from the last drawn row to it faded out
    // over the deck, 8 cm above them, and the depth offset drew them on the planks (a green streak, patches, stones and
    // puddles): every piece of a way that reaches over the works is left out whole (step 4)
    const overWorks = (x, y) => { const p = FP.length ? fortNear(x, y) : null; if (!p || !p.R.base) return false; const R = p.R, i = Math.floor(x - R.x0), j = Math.floor(y - R.y0); if (i < 1 || j < 1 || i >= R.w - 1 || j >= R.h - 1) return false; if (R.base[j * R.w + i] === 4) return true; const m = p.kind === 'medieval' ? 1 : 0;
      for (let dj = -m; dj <= m; dj++) for (let di = -m; di <= m; di++) if (R.base[(j + dj) * R.w + i + di] === 3) return true; return false; };   // a metre more round a medieval moat: its deck runs on over the bank as a paved apron (a Vauban deck ends at the ditch, where the way must meet it)
    const BARY = []; for (let i = 0; i <= 6; i++) for (let j = 0; i + j <= 6; j++) BARY.push([i / 6, j / 6, (6 - i - j) / 6]);   // points over a triangle, some 0.3 m apart
    const clearWorks = (P, I) => { if (!FP.length) return I; const out = [];
      for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3; let hit = false;
        if (fortNear(P[a], P[a + 2])) for (const [u, v, w] of BARY) if (overWorks(P[a] * u + P[b] * v + P[c] * w, P[a + 2] * u + P[b + 2] * v + P[c + 2] * w)) { hit = true; break; }
        if (!hit) out.push(I[t], I[t + 1], I[t + 2]); }
      return out; };
    const onDeck = (x, y, tx, ty) => { const q = bridgeAt(x, y, tx, ty); return !!q && Math.abs(q.u) <= q.b.Ld / 2 + 0.3; };
    // the marsh (14 December 2026): across a swamp a way is a raised causeway of planks, laid here on the drawn line
    // (country.js laid them on the data's line, over the ribbon, which showed in slanting strips beside and under the
    // planks); no ribbon is drawn under the deck. The swamps are the marsh fields of 600 m² and more (country.js marsh)
    const SW = [];
    for (const it of items) if (it._k === 'field' && (it._a[1] || {}).kind === 'marsh') { const p = it._a[0]; let ar = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) { ar += (p[j][0] + p[i][0]) * (p[j][1] - p[i][1]); x0 = Math.min(x0, p[i][0]); y0 = Math.min(y0, p[i][1]); x1 = Math.max(x1, p[i][0]); y1 = Math.max(y1, p[i][1]); }
      if (Math.abs(ar) / 2 >= 600) SW.push({ p, x0, y0, x1, y1 }); }
    const inSwamp = (x, y) => { for (const w of SW) { if (x < w.x0 || x > w.x1 || y < w.y0 || y > w.y1) continue; let c = false; const p = w.p;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; if (c) return true; } return false; };
    const fordAt = (x, y) => { const e = near4(x, y); if (!e) return null; for (const f of e.f) { const dx = x - f.x, dy = y - f.y, u = dx * f.c + dy * f.s, v = -dx * f.s + dy * f.c; if (Math.abs(v) < 4 && Math.abs(u) < f.half + 7) return f; } return null; };

    // 1. the lines
    const raw = roadsOf(items), lines = baseLines(L, items).map(l => ({ look: l.look, S: l.S, P: l.P.map(p => p.slice()), ends: l.ends, seed: l.seed })), junctions = base.junctions;
    lines.forEach((l, i) => { l.li = i; });
    for (const j of junctions) { const r = j.r + 9; pput('j', j, j.x - r, j.y - r, j.x + r, j.y + r); }
    // the other ways near a point of line li (within the reach rA of its cross-section): each with its segments there,
    // whether it is the primary one (wider, or as wide and listed first: the lines are sorted by width), its half
    // width, the outer edge of its frayed band, and the clearance a ditch of the secondary keeps from it
    const GRID = base.grid, gk = base.gk, GC = base.GC, OREACH = 7;
    function others(li, x, y, rA) {
      const out = [], R = rA + OREACH;
      for (let gx = Math.floor((x - R) / GC); gx <= Math.floor((x + R) / GC); gx++) for (let gy = Math.floor((y - R) / GC); gy <= Math.floor((y + R) / GC); gy++) {
        const l = GRID.get(gk(gx, gy)); if (!l) continue;
        for (let q = 0; q < l.length; q += 2) {
          const lj = l[q]; if (lj === li) continue; const o = lines[lj], j = l[q + 1], A = o.P[j - 1], B = o.P[j], reach = rA + o.S.w / 2 + o.S.fray + (o.S.ditch ? 3.0 : 0.6) + 1;
          if (Math.abs(A[0] - x) > reach + 1.5 || Math.abs(A[1] - y) > reach + 1.5) continue;
          const d = segD(x, y, A, B); if (d > reach) continue;
          let c = null; for (const e of out) if (e.lj === lj) { c = e; break; }
          if (!c) out.push(c = { lj, P: o.P, prim: lj < li, segs: [], dC: 1e9, hwo: o.S.w / 2, woe: o.S.w / 2 + o.S.fray, clr: o.S.ditch ? o.S.w / 2 + 3.0 : o.S.w / 2 + o.S.fray + 0.5, t: null });
          if (c.segs.indexOf(j) < 0) c.segs.push(j); if (d < c.dC) { c.dC = d; const L2 = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; c.t = [(B[0] - A[0]) / L2, (B[1] - A[1]) / L2]; }
        }
      }
      return out;
    }
    // the distance from (x, y) to the other way: its nearest point first (the points are a metre apart), then the
    // segments either side of it
    const minD = (cd, x, y) => {
      const P = cd.P, sg = cd.segs; let bj = -1, bq = 1e18;
      for (let k = 0; k < sg.length; k++) { const p = P[sg[k]], dx = p[0] - x, dy = p[1] - y, q = dx * dx + dy * dy; if (q < bq) { bq = q; bj = sg[k]; } }
      let d = segD(x, y, P[bj - 1], P[bj]); if (bj + 1 < P.length) d = Math.min(d, segD(x, y, P[bj], P[bj + 1])); return d;
    };
    const need = new Set();                                                     // the cells the roads cover (for the ground's triangles)
    for (const ln of lines) { const S = ln.S, e = S.w / 2 + S.fray + 0.6 + (S.ditch ? 3 : 0) + (S.banks || S.look === 'road' ? 3.2 : 0) + 4.5; for (const [x, y] of ln.P) for (let i = Math.floor((x - e) / 4); i <= Math.floor((x + e) / 4); i++) for (let j = Math.floor((y - e) / 4); j <= Math.floor((y + e) / 4); j++) need.add(i * 8192 + j); }
    const tLine0 = performance.now(), H = groundOf(root, need);
    const tLine = performance.now();

    // 2. the meshes, per chunk
    const chunks = new Map();
    const chunk = (x, y) => { const k = Math.floor(x / CHUNK) * 4096 + Math.floor(y / CHUNK); let c = chunks.get(k); if (!c) chunks.set(k, c = { P: [], C: [], A: [], G: [], I: [], sP: [], sC: [], sI: [] }); return c; };
    const earth = (x, y) => {                                                    // the region's earth, blended
      if (!BIO) return (EC[(window.V3D_BIOME && V3D_BIOME(x, y)) || 'country'] || EC.country).clone();
      const c = new T3.Color(0, 0, 0); for (const n of NAMES) { const w = BIO.weight(x, y, n); if (w > 0.01) c.r += EC[n].r * w, c.g += EC[n].g * w, c.b += EC[n].b * w; } return c;
    };
    const GRC = BIO ? BIO.GROUND.map(([r, g, b]) => new T3.Color().setStyle(`rgb(${r},${g},${b})`)) : [];
    const ground = (x, y) => {                                                   // the region's grass, blended (for the banks)
      if (!BIO) return GG.clone();
      const c = new T3.Color(0, 0, 0); NAMES.forEach((n, i) => { const w = BIO.weight(x, y, n); if (w > 0.01) c.r += GRC[i].r * w, c.g += GRC[i].g * w, c.b += GRC[i].b * w; }); return c;
    };
    const sunkRegion = (x, y) => (BIO ? BIO.weight(x, y, 'bocage') + BIO.weight(x, y, 'ardennes') : 0);
    const townK = (x, y) => { let k = 0; for (const t of towns) { const d = Math.hypot(x - t.x, y - t.y); k = Math.max(k, smooth01((t.r - 4 - d) / 10)); } return k; };
    const R = KIT.seeded(911);
    const sunkAt = [];
    let nTri = 0, nPeb = 0, nStone = 0, nPud = 0, nMile = 0, nSett = 0, nBush = 0, nBank = 0, nGate = 0, nFence = 0;
    // the small finishes (pebbles, edge stones, fences, gates) follow Detall: Pedres (off in the Baixa preset)
    const RICH = !window.V3D_GFX || V3D_GFX.get('stones') !== false;

    // the cross-section of a look, one half from outside in: [offset, lift, kind, alpha, how it moves]; 'ditch' and
    // 'out' move with the edge (the ditch a little less), 'edge' too and loses alpha where the grass bites, 'sh' half as
    // much, 'rut' with the ruts' own wobble, 'in' not at all. The other half is its mirror; the middle vertex is last.
    const HALF = {};
    for (const k in SPEC) {
      const S = SPEC[k], h = S.w / 2, out = [];
      if (S.ditch) out.push([h + 2.9, 0.008, 'grass', 0, 'ditch'], [h + 2.45, 0.012, 'ditch', 0.75, 'ditch'], [h + 2.15, 0.006, 'wet', 0.92, 'ditch'], [h + 1.85, 0.012, 'ditch', 0.75, 'ditch'], [h + 1.45, 0.014, 'grass', 0, 'ditch']);
      if (k === 'path') { out.push([h + S.fray + 0.3, 0.015, 'grass', 0, 'out'], [h + S.fray, 0.028, 'fray', 0.5, 'out'], [h, LIFT, 'edge', 1, 'edge']); HALF[k] = { out, mid: [0, LIFT - 0.004, 'pathmid', 1, 'in'] }; continue; }
      out.push([h + S.fray + 0.38, 0.015, 'grass', 0, 'out'], [h + S.fray, 0.03, 'fray', 0.58, 'out'], [h, LIFT, 'edge', k === 'track' ? 0.85 : 1, 'edge']);
      if (k !== 'track') out.push([h - (k === 'high' ? 0.5 : 0.4), LIFT + S.crown * 0.25, k === 'high' ? 'shoulder' : 'road', 1, 'sh']);
      S.ruts.forEach(([i, o], n) => { out.push([o, LIFT - 0.04 + S.crown * 0.4, 'road', 1, 'rut'], [i, LIFT - 0.04 + S.crown * 0.6, 'rut', 1, 'rut']); if (n) out.push([(S.ruts[n - 1][1] + i) / 2, LIFT + S.crown * 0.5, 'road', 1, 'in']); });
      out.sort((a, b) => b[0] - a[0]);                                          // from outside in
      if (S.mid) out.push([0.2, LIFT + S.crown * 0.8, 'midedge', 1, 'in']);
      HALF[k] = { out, mid: [0, LIFT + S.crown, S.mid ? 'mid' : 'crown', 1, 'in'] };
    }
    const tmp = new T3.Color(), tmp2 = new T3.Color();
    function shade(kind, base, x, y, s, side, g, S, gr) {
      const n = (0.86 + 0.26 * vn2(x / 7, y / 7)) * (0.95 + 0.1 * hash(x * 3.1 + y * 7.7)), c = tmp.copy(base);
      switch (kind) {
        case 'ditch': return c.copy(DC).lerp(tmp2.copy(gr).multiplyScalar(0.82), 0.6).multiplyScalar(0.9 + 0.2 * vn(s / 6 + side * 9));   // the ground's own grass, a little darker: not a green ribbon
        case 'wet': return c.copy(WC).multiplyScalar(0.9 + 0.2 * vn(s / 4));
        case 'grass': return c.copy(gr);
        case 'fray': return c.multiplyScalar(0.86).lerp(tmp2.copy(gr).multiplyScalar(0.8), 0.5 + 0.3 * vn(s / 5 + side * 7));
        case 'edge': return c.multiplyScalar(0.88 * n).lerp(GW, 0.16);
        case 'shoulder': return c.multiplyScalar(0.97 * n).lerp(GW, 0.1 * vn(s / 9 + side));
        case 'rut': return c.multiplyScalar((S.gravel ? 0.72 : 0.6) * n);
        case 'midedge': return c.multiplyScalar(0.95 * n).lerp(GW, g * 0.55);
        case 'mid': return c.multiplyScalar(0.96 * n).lerp(tmp2.copy(GW).multiplyScalar(0.9 + 0.18 * vn(s / 3)), g);
        case 'crown': return c.multiplyScalar(1.07 * n);
        case 'pathmid': return c.multiplyScalar(0.93 * n);
        default: return c.multiplyScalar(n);
      }
    }
    // a beam between two points (a box of square section w), into the opaque mesh of a chunk: the posts and rails of the
    // fences and gates (v4)
    const GATE = col('#9a8a72'), GATE2 = col('#6f5a43'), FENCE = col('#8a7458'), FENCE2 = col('#6b5640');
    function beam(c, a, b, w, colr) {
      const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 1, d = [dx / L, dy / L, dz / L];
      const up = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      let u = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]]; const ul = Math.hypot(...u); u = u.map(v => v / ul * w / 2);
      const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
      const o = c.sP.length / 3, k = 0.92 + 0.16 * R();
      for (const p of [a, b]) for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.sP.push(p[0] + u[0] * su + v[0] * sv, p[1] + u[1] * su + v[1] * sv, p[2] + u[2] * su + v[2] * sv); c.sC.push(colr.r * k, colr.g * k, colr.b * k); }
      for (let q = 0; q < 4; q++) { const q1 = (q + 1) % 4; c.sI.push(o + q, o + q1, o + 4 + q1, o + q, o + 4 + q1, o + 4 + q); }
      c.sI.push(o + 4, o + 5, o + 6, o + 4, o + 6, o + 7);
    }
    // a bush of the lanes' hedges, into the opaque mesh of a chunk: one of five uneven clumps of leaves (trees3d.js, no
    // more balls: 23 December 2026), turned and stretched; its vertices' light and dark multiply the bush's green
    const ICO = (() => { const g = new T3.IcosahedronGeometry(1, 0), p = g.attributes.position.array, V = [], I = [];
      for (let i = 0; i < p.length; i += 3) { let k = V.findIndex(v => Math.hypot(v[0] - p[i], v[1] - p[i + 1], v[2] - p[i + 2]) < 1e-4); if (k < 0) { k = V.length; V.push([p[i], p[i + 1], p[i + 2]]); } I.push(k); }
      g.dispose(); return { V, I }; })();
    const CLUMPS = window.V3D_TREES && V3D_TREES.clump ? [1, 2, 3, 4, 5].map(q => { const r = window.LPK.rng(q * 77), B = Array.from({ length: 5 }, (_, i) => ({ c: [(i - 2) * 0.36 + r.range(-0.1, 0.1), r.range(-0.15, 0.35), r.range(-0.22, 0.22)], r: r.range(0.42, 0.62), sy: 0.95 }));
      return V3D_TREES.clump(B, 700 + q, ['#8f8f8f', '#d8d8d8', '#ffffff'], { cell: 0.56, amp: 0.12, k: 0.14, freq: 2.2 }); }) : null;
    function bush(c, x, y, g0, r, colr) {
      const o = c.sP.length / 3, rot = R() * 6.28, cs = Math.cos(rot), snr = Math.sin(rot);
      if (CLUMPS) { let u = 0; for (let i = 0; i < 12; i++) u = R();               // (the ball's twelve draws, kept: what follows keeps its layout)
        const G = CLUMPS[Math.floor(u * 5) % 5], rx = r * 1.12, ry = r * 0.95;
        for (let i = 0; i < G.p.length; i += 3) { const px = G.p[i] * rx, pz = G.p[i + 2] * rx; c.sP.push(x + px * cs - pz * snr, g0 + r * 0.55 + G.p[i + 1] * ry, y + px * snr + pz * cs); c.sC.push(colr.r * G.c[i] * 1.12, colr.g * G.c[i] * 1.12, colr.b * G.c[i] * 1.12); }
        for (const i of G.t) c.sI.push(o + i); nBush++; return; }
      for (const [a, b, d] of ICO.V) { const j = 0.82 + R() * 0.36, px = a * r * j, pz = d * r * j, py = b * r * 0.78 * j, k = b > 0.3 ? 1.1 : b < -0.3 ? 0.75 : 0.95;
        c.sP.push(x + px * cs - pz * snr, g0 + r * 0.55 + py, y + px * snr + pz * cs); c.sC.push(colr.r * k, colr.g * k, colr.b * k); }
      for (let i = 0; i < ICO.I.length; i += 3) c.sI.push(o + ICO.I[i], o + ICO.I[i + 1], o + ICO.I[i + 2]);
      nBush++;
    }
    // the two triangles between rows p and q at cross-section index j, counter-clockwise seen from above; `flip`
    // takes the other diagonal (both ways in turn would draw a herringbone of facets along the road)
    // takes the other diagonal (both ways in turn would draw a herringbone of facets along the road). The colours are
    // flat (each triangle takes its first vertex's), so each triangle is rotated to start at the band's inner vertex
    // (`inB`: the inner vertex is the next one, j + 1, on the left half): every band of the cross-section is then one
    // colour, its inner vertex's, and its edges stay straight instead of a sawtooth
    const quad4 = (I, p0, p1, flip, inB) => {
      const T = flip ? [[p0, p0 + 1, p1 + 1], [p0, p1 + 1, p1]] : [[p0, p0 + 1, p1], [p0 + 1, p1 + 1, p1]];
      for (const t of T) { let r = 0; while (r < 3 && !(inB ? (t[r] === p0 + 1 || t[r] === p1 + 1) : (t[r] === p0 || t[r] === p1))) r++; r %= 3; I.push(t[r], t[(r + 1) % 3], t[(r + 2) % 3]); }
    };
    function strip(ln, a, b, fadeA, fadeB) {                                     // rows a..b of a line
      const S = ln.S, P = ln.P, h = S.w / 2, n = b - a + 1, sd = ln.seed + a * 0.013; if (n < 2) return;
      const HS = HALF[S.look];
      // heading, curvature (over 3 m either side) and the cumulated length
      const T = [], K = [], Sx = [0];
      for (let i = a; i <= b; i++) { const q = P[Math.min(P.length - 1, i + 1)], r = P[Math.max(0, i - 1)], dx = q[0] - r[0], dy = q[1] - r[1], d = Math.hypot(dx, dy) || 1; T.push([dx / d, dy / d]); }
      for (let i = a; i <= b; i++) { const i0 = Math.max(0, i - 3), i1 = Math.min(P.length - 1, i + 3); if (i1 - i0 < 2) { K.push(0); continue; }
        const h0 = Math.atan2(P[i0 + 1][1] - P[i0][1], P[i0 + 1][0] - P[i0][0]), h1 = Math.atan2(P[i1][1] - P[i1 - 1][1], P[i1][0] - P[i1 - 1][0]); let dh = h1 - h0; while (dh > Math.PI) dh -= 2 * Math.PI; while (dh < -Math.PI) dh += 2 * Math.PI; K.push(dh / (i1 - i0)); }
      for (let i = a + 1; i <= b; i++) Sx.push(Sx[Sx.length - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
      const len = Sx[n - 1], fadeL = S.look === 'track' || S.look === 'path' ? 14 : 8;
      let prev = null; const bankPrev = [null, null], nextBush = [R() * 2, R() * 2], gatePrev = [1, 1], lastGate = [-99, -99], fenceLast = [null, null], fenceNext = [0, 0];
      // a row every 2 m on the straights of every look (v4: the lanes, tracks and paths too, one row in two), every metre
      // in the bends, at the ends and wherever another way comes in
      const coarse = true; let accK = 0, lastK = -9, pRow = null;
      const rA = h + S.fray + 0.4 + (S.ditch ? 2.9 : 0);                        // the reach of this look's cross-section
      for (let k = 0; k < n; k++) {
        const i = a + k, [x, y] = P[i], [tx, ty] = T[k], nx = -ty, ny = tx, s = Sx[k] + a;
        // the other ways here (at a junction, a crossing, or where two run side by side), the bridge and the ford
        const cands = others(ln.li, x, y, rA), BRr = bridgeAt(x, y, tx, ty), FOr = fordAt(x, y), FTr = FP.length ? fortNear(x, y) : null;
        let jk = 0; for (const j of (near4(x, y) || { j: NONE }).j) { const d = Math.hypot(j.x - x, j.y - y); if (d < j.r + 9) jk = Math.max(jk, smooth01((j.r + 9 - d) / 7)); }
        let busy = !!BRr; for (const cd of cands) if (cd.dC < rA + cd.woe + 1.5 && Math.abs(cd.t[0] * tx + cd.t[1] * ty) < 0.94) busy = true;   // every row where a way comes in across (no coarse rows)
        if (coarse) { accK += Math.abs(K[k]); if (!(busy || k === 0 || k === n - 1 || k - lastK >= 2 || accK > 0.03 || k < 8 || k > n - 9)) continue; lastK = k; accK = 0; }
        const town = S.look === 'path' ? 0 : townK(x, y);
        // the ends: a free end fades (and narrows); an end at a junction flares open over 8 m; at a water the way stops
        // at the bank, and at a ford it runs down to the water's edge, wet and churned for its last metres
        const dA = Sx[k], dB = len - Sx[k];
        let alpha = 1, flare = 0, wetk = 0;
        if (fadeA === 'fade') alpha *= smooth01(dA / fadeL); if (fadeB === 'fade') alpha *= smooth01(dB / fadeL);
        if (fadeA === 'water') alpha *= smooth01(dA / 2.2); if (fadeB === 'water') alpha *= smooth01(dB / 2.2);
        if (fadeA === 'ford') { alpha *= smooth01(dA / 0.8); wetk = Math.max(wetk, 1 - smooth01(dA / 4)); flare = Math.max(flare, 0.4 * S.flare * (1 - Math.min(1, dA / 6))); }
        if (fadeB === 'ford') { alpha *= smooth01(dB / 0.8); wetk = Math.max(wetk, 1 - smooth01(dB / 4)); flare = Math.max(flare, 0.4 * S.flare * (1 - Math.min(1, dB / 6))); }
        if (fadeA === 'mouth') flare = Math.max(flare, S.flare * Math.pow(1 - Math.min(1, dA / 8), 2)); if (fadeB === 'mouth') flare = Math.max(flare, S.flare * Math.pow(1 - Math.min(1, dB / 8), 2));
        const narrow = 0.55 + 0.45 * alpha;
        // a bridge: on its deck (bk 1) and over the 6 m before it (easing) the way narrows to the deck between the
        // parapets, its edges stop wandering and its verges and banks go; its ditch ends at the wing walls (bD)
        let bk = 0, bD = 1, nb = 1;
        if (BRr) { const au = Math.abs(BRr.u) - BRr.b.Ld / 2; bk = 1 - smooth01(au / 6); bD = smooth01((au - 0.8) / 1.5); nb = 1 + ((BRr.b.hw - 0.32) / (h + 0.12) - 1) * bk; flare *= 1 - bk; }   // (v4: a narrow way widens to the deck, a wide one narrows)
        // the inside of a bend is widened (w² / 2R, eased)
        // inside a fortress's works (zones 1-6: glacis to the gate road) the way keeps to the walked line (see baseLines),
        // its edges do not wander and it has no verge, ditch or frayed band (the green verge showed over the moat)
        const fz = FTr && V3D_FORT.zone(FTr, x, y) > 0 ? 1 : 0;
        const cw = SW.length && !BRr && !fz && !FOr && town < 0.5 && inSwamp(x, y) ? 1 : 0;   // on the marsh causeway: no ribbon, planks (below)
        const kap = K[k], inner = Math.min(0.9, (S.w * S.w / 2) * Math.abs(kap) * 0.6) * (1 - bk) * (1 - fz), sideIn = Math.sign(kap);
        // each edge on its own: noise at three lengths, the grass biting in, the wheels spilling over
        const ED = [-1, 1].map(side => {
          const q = side < 0 ? 0 : 50, e = S.edge * (0.2 * sn(sd + q + s / 11) + 0.09 * sn(sd + q + 7 + s / 3.1) + 0.04 * sn(sd + q + 13 + s / 1.3));
          const bite = smooth01((vn(sd + q + 21 + s / 4.7) - 0.7) * 5) * (1 - town) * (1 - bk), spill = S.w >= 3 ? smooth01((vn(sd + q + 31 + s / 9.5) - 0.76) * 5) * (1 - town) : 0;
          return { eo: (e - 0.45 * S.edge * bite + 0.65 * spill) * (1 - bk) * (1 - fz), ea: 1 - 0.55 * bite * (1 - fz), dw: 0.25 * sn(sd + q + 41 + s / 14) };
        });
        const rw = 0.05 * sn(sd + 51 + s / 5);
        // grass along the middle: always on a track, in patches on the lanes and the roads, none in the towns or the mouths
        let g = S.mid >= 1 ? 1 : S.mid ? S.mid * smooth01((vn(sd + 61 + s / 23) - 0.35) * 3) : 0; g *= (1 - jk) * (1 - town) * (1 - bk) * (1 - wetk);
        const wear = vn(sd * 0.7 + s / 13), base = (town > 0.42 ? earth(x, y).lerp(MC, smooth01((town - 0.42) * 8)) : S.gravel ? earth(x, y).lerp(GV, 0.35 * S.gravel) : earth(x, y)).multiplyScalar(wear < 0.3 ? 0.84 + wear * 0.5 : wear > 0.75 ? 1 + (wear - 0.75) * 0.3 : 1);
        // grass over the footpaths, in patches
        const grassy = S.look === 'path' ? 0.35 * smooth01((vn(sd + s / 11) - 0.45) * 3) : 0;
        const c = chunk(x, y), row = c.P.length / 3, gr = ground(x, y);
        const list = []; for (const v of HS.out) list.push([-1, v]); list.push([0, HS.mid]); for (let j = HS.out.length - 1; j >= 0; j--) list.push([1, HS.out[j]]);
        if (town > 0.5 && S.ditch) for (let j = list.length - 1; j >= 0; j--) if (list[j][1][4] === 'ditch') list.splice(j, 1);   // no ditch in a town
        const OFF = [];
        for (const [side, [o0, lift, kind0, al0, how]] of list) {
          let kind = kind0, al = al0;
          const outer = kind0 === 'ditch' || kind0 === 'wet' || kind0 === 'grass';
          if (how === 'ditch' && kind0 !== 'grass') al *= (0.72 + 0.42 * vn(s / 11 + side * 5)) * (1 - smooth01((town - 0.02) / 0.42));   // uneven along its length, and gone before the town's cross-section begins (it ended in a straight cut)
          if (bk > 0) { if (outer || kind0 === 'fray') al *= 1 - bk; if (how === 'ditch') al *= bD; }
          const E = side ? ED[side < 0 ? 0 : 1] : null;
          let o = o0 * narrow * nb;
          if (E) {
            if (how === 'out' || how === 'edge') o += E.eo + flare;
            else if (how === 'ditch') o += E.eo * 0.5 + E.dw + flare;
            else if (how === 'sh') o += E.eo * 0.5 + flare * 0.6;
            else if (how === 'rut') o += rw * side;
            if (how === 'edge') al *= E.ea;
            o = Math.max(0.05, o);
          }
          o *= side || 0;
          if (side === sideIn && side) o += side * inner * Math.min(1, Math.abs(o0) / h);
          if (!side && how === 'in') o += rw * 0.5;
          OFF.push(o);
          const vx = x + nx * o, vy = y + ny * o;
          // where the ways meet: a narrower (or later) way fades out inside the carriageway of the one it meets, and its
          // ditch stops short of that one's verge; the wider way's ditch stops either side of the narrower one (it
          // passes in a culvert) and its frayed edge turns to worn earth across the narrower one's mouth
          let keep = 1, toEdge = 0;
          for (const cd of cands) {
            const d = minD(cd, vx, vy);
            if (cd.prim) keep *= outer ? smooth01((d - cd.clr) / 1.2) : smooth01((d - cd.hwo * 0.45) / (cd.hwo * 0.55 + 0.5));
            else if (kind0 === 'ditch' || kind0 === 'wet') keep *= smooth01((d - cd.woe - 0.7) / 1.0);
            else if (kind0 === 'fray') toEdge = Math.max(toEdge, 1 - smooth01((d - cd.hwo - 0.3) / 1.0));
          }
          al *= keep; if (toEdge > 0) { kind = 'edge'; al += (1 - al) * toEdge * keep; }
          if (FTr) { const z = V3D_FORT.zone(FTr, vx, vy), zb = z === 6 && FTr.R.base ? V3D_FORT.zone({ R: { x0: FTr.R.x0, y0: FTr.R.y0, w: FTr.R.w, h: FTr.R.h, a: FTr.R.base } }, vx, vy) : z;
            // (owner, 10 December 2026: «el camí entra raro») over the ditch and through the rampart the fortress lays its own
            // bridge deck and paved passage: the ribbon, draped on the ground below them, is not drawn there
            if (z === 3 || zb === 3 || zb === 4) { al = 0; keep = 0; } else if ((z || fz) && (outer || kind0 === 'fray')) al = 0; }
          if (cw) { al = 0; keep = 0; }
          let vy3 = H(vx, vy) + lift + (al0 === 1 && kind0 !== 'wet' ? (hash(vx * 7.3 + vy * 3.7) - 0.5) * 0.035 : 0);
          if (BRr) {                                                             // on the deck, just above its stones; off its ends, a short ramp
            const b = BRr.b, dx = vx - b.x, dy = vy - b.y, u = dx * b.c + dy * b.s, v = -dx * b.s + dy * b.c, au = Math.abs(u) - b.Ld / 2;
            if (Math.abs(v) <= b.hw + 0.4 && au < 1.8) { const yd = b.top(Math.max(-b.Ld / 2, Math.min(b.Ld / 2, u))) + 0.035 + Math.max(-0.012, lift - LIFT) * 0.3;
              vy3 = au <= 0 ? yd : Math.max(vy3, yd + (vy3 - yd) * smooth01(au / 1.8)); }
          }
          c.P.push(vx, vy3, vy);
          if (KIT.surf && keep > 0.3 && (outer ? al > 0.3 : true)) KIT.surf(vx, vy, vy3);   // the men's feet stand on the ribbon (web3d.js, hgtFoot)
          const cc = shade(kind, base, vx, vy, s, side, g, S, gr); if (grassy && kind !== 'grass') cc.lerp(GW, grassy);
          if (wetk > 0 && !outer) cc.lerp(tmp2.copy(WMUD).multiplyScalar(kind === 'rut' ? 0.8 : 1), wetk * 0.7);
          if (kind === 'mid' && !S.under) al = (1 - 0.88 * g) * keep;            // the track's middle: the field's own grass (and its tufts)
          else if (kind === 'midedge' && !S.under) al = (1 - 0.5 * g) * keep;
          c.C.push(cc.r, cc.g, cc.b); c.A.push(al * alpha * (grassy && al === 1 ? 1 - grassy * 0.4 : 1)); c.G[c.A.length - 1] = (kind === 'ditch' || kind === 'wet' || kind === 'grass' ? 0 : kind === 'rut' ? 0.45 : kind === 'fray' ? 0.3 : 1) * (S.gravel || (S.look === 'path' ? 0.05 : 0.14)) * (1 - town);
        }
        const m = list.length;
        if (prev && prev.c === c && prev.m === m) { for (let j = 0; j < m - 1; j++) { const p0 = prev.row + j, p1 = row + j; quad4(c.I, p0, p1, (k * 31 + j * 17 + ln.seed) % 7 < 3, j < (m - 1) / 2); } nTri += 2 * (m - 1); }
        else if (prev) {                                                         // a new chunk (or a new cross-section): the previous row again here
          const pc = prev.c, r0 = c.P.length / 3;
          for (let j = 0; j < prev.m; j++) { c.P.push(pc.P[(prev.row + j) * 3], pc.P[(prev.row + j) * 3 + 1], pc.P[(prev.row + j) * 3 + 2]); c.C.push(pc.C[(prev.row + j) * 3], pc.C[(prev.row + j) * 3 + 1], pc.C[(prev.row + j) * 3 + 2]); c.A.push(pc.A[prev.row + j]); c.G[c.A.length - 1] = pc.G[prev.row + j] || 0; }
          if (prev.m === m) for (let j = 0; j < m - 1; j++) { const p0 = r0 + j, p1 = row + j; quad4(c.I, p0, p1, false, j < (m - 1) / 2); }
          else {                                                                 // another cross-section (a town's edge): zipped by the offsets across, so no seam
            const po = prev.off; let i = 0, j = 0;
            while (i < prev.m - 1 || j < m - 1) { if (j >= m - 1 || (i < prev.m - 1 && po[i + 1] <= OFF[j + 1])) { c.I.push(r0 + i, r0 + i + 1, row + j); i++; } else { c.I.push(r0 + i, row + j + 1, row + j); j++; } }
          }
        }
        prev = { c, row, m, off: OFF };
        // the banks, hedges and stones give way to the other ways (sup) and to a bridge
        let sup = 1 - bk; for (const cd of cands) sup *= smooth01((cd.dC - cd.woe - h - 2.0) / 3);
        ln.rows.push({ x, y, nx, ny, s, town, hw: h * nb, i, alpha, jk, eL: ED[0].eo, eR: ED[1].eo, sup, bk, cw, ford: !!FOr || wetk > 0, prim: cands.filter(cd => cd.prim) });

        // the sunken lanes of the bocage and the Ardennes: an earth bank each side with a hedge on top, a gap for each
        // field gate; elsewhere in the bocage a hedge along the lane now and then
        if (S.banks || S.look === 'road') {
          // a hollow way: sunken on stretches in the bocage and the Ardennes, and wherever it climbs (grade over 3.5 % over
          // 12 m: the wheels and the rain wore it down into the hill; v4)
          const ia = Math.max(0, i - 6), ib = Math.min(P.length - 1, i + 6), climb = ib - ia > 6 ? smooth01((Math.abs(H(P[ib][0], P[ib][1]) - H(P[ia][0], P[ia][1])) / (ib - ia) - 0.035) * 30) : 0;
          const reg = sunkRegion(x, y), here = (S.banks ? 1 : 0.7) * Math.max(smooth01((reg - 0.35) * 3), 0.85 * climb) * (1 - jk) * alpha * (1 - town) * sup * (1 - fz);
          const sunk = here * Math.max(smooth01((vn(sd + 71 + s / 55) - 0.42) * 4), climb);
          if (sunk > 0.8 && sunkAt.length < 400 && !(k % 25)) sunkAt.push([Math.round(x), Math.round(y)]);
          const hedge = here * (1 - smooth01(sunk * 8)) * smooth01((vn(sd + 81 + s / 40) - 0.5) * 5);
          [-1, 1].forEach((side, si) => {
            const q = si * 50, gate = smooth01((0.2 - vn(sd + q + 91 + s / 13)) * 8), Hk = 0.95 * sunk * (1 - gate), E = ED[si];
            if (Hk > 0.01 || bankPrev[si]) {
              const OF = [[h + 0.08 + E.eo * 0.5, 0, 'foot'], [h + 0.42 + E.eo * 0.4, 0.55 * Hk, 'face'], [h + 0.8 + E.eo * 0.3, 0.86 * Hk, 'top'], [h + 1.6 + E.eo * 0.2, 0.93 * Hk, 'top'], [h + 2.9, 0.02, 'back']];
              const ord = side < 0 ? OF.slice().reverse() : OF, rise = smooth01(Hk / 0.42), gc = ground(x, y).lerp(BANKG, 0.4 - 0.15 * sunkRegion(x, y)), vP = [], vC = [];
              for (const [o, hh, part] of ord) {
                const vx = x + nx * o * side, vy = y + ny * o * side, cc = part === 'foot' || part === 'face' ? tmp.copy(BC).lerp(gc, part === 'face' ? 0.25 + 0.25 * vn(s / 3 + si) : 0.1) : tmp.copy(gc).multiplyScalar((part === 'top' ? 0.86 : 0.97) * (0.86 + 0.28 * vn2(vx / 1.7, vy / 1.7)));
                // the bank rises out of the ground along its length (below it where it is lowest: no straight start), its top uneven
                vP.push(vx, H(vx, vy) + hh * (part === 'top' ? 0.8 + 0.4 * vn2(vx / 2.3 + 9, vy / 2.3) : 1) + (part === 'back' ? -0.04 : 0.03) - 0.16 * (1 - rise) * (part === 'foot' ? 1.4 : 1), vy); vC.push(cc.r, cc.g, cc.b);
              }
              const bp = bankPrev[si];
              let p0r = bp ? bp.row : -1;
              if (bp && bp.c !== c) { p0r = c.sP.length / 3; c.sP.push(...bp.vP); c.sC.push(...bp.vC); }   // a new chunk: the previous row again here
              const r0 = c.sP.length / 3; c.sP.push(...vP); c.sC.push(...vC);
              if (bp) for (let j = 0; j < 4; j++) { const p0 = p0r + j, p1 = r0 + j; c.sI.push(p0, p0 + 1, p1, p0 + 1, p1 + 1, p1); nBank += 2; }
              bankPrev[si] = Hk > 0.01 ? { c, row: r0, vP, vC } : null;
            }
            // the bushes of the hedge: on the bank's top, or on the ground beside the lane
            const hb = Math.max(Hk > 0.3 ? 1 : 0, hedge * (1 - gate));
            while (s >= nextBush[si]) {                                         // (between this row and the one before: the rows may be 2 m apart)
              const f = pRow && s > pRow.s ? Math.max(0, Math.min(1, (nextBush[si] - pRow.s) / (s - pRow.s))) : 1, X = pRow ? pRow.x + (x - pRow.x) * f : x, Y = pRow ? pRow.y + (y - pRow.y) * f : y;
              if (hb > 0.5) for (const dz of Hk > 0.3 ? [0, 0.55] : [0]) {
                const o = (Hk > 0.3 ? h + 1.0 : h + 0.95 + S.fray) + dz + E.eo * 0.3 + (R() - 0.5) * 0.3, bx = X + nx * o * side + tx * dz * 0.8, by = Y + ny * o * side + ty * dz * 0.8;
                bush(c, bx, by, H(bx, by) + (Hk > 0.3 ? 0.88 * Hk : -0.08), (0.38 + R() * 0.3) * (dz ? 0.85 : 1), tmp.copy(HC[Math.floor(R() * HC.length)]).multiplyScalar(0.9 + R() * 0.18));
              }
              nextBush[si] = Math.max(nextBush[si], (pRow ? pRow.s : s) - 0.01) + 0.95 + R() * 0.85;
            }
            // a field gate in the gap of a bank or a hedge (v4; the country-lane reference): five bars and a brace between
            // two posts, along the lane at the hedge's line
            const hedged = sunk > 0.5 || hedge > 0.5;
            if (RICH && gate > 0.7 && gatePrev[si] <= 0.7 && hedged && s - lastGate[si] > 25 && hash(sd + s * 0.37 + si) < 0.75) {
              const o = (sunk > 0.5 ? h + 0.9 : h + 0.95 + S.fray) + E.eo * 0.3, cx = x + nx * o * side, cy = y + ny * o * side, g0 = H(cx, cy), Lg = 2.6;
              const A = [cx - tx * Lg / 2, cy - ty * Lg / 2], Bq = [cx + tx * Lg / 2, cy + ty * Lg / 2], gA = H(A[0], A[1]), gB = H(Bq[0], Bq[1]);
              beam(c, [A[0], gA - 0.1, A[1]], [A[0], gA + 1.3, A[1]], 0.15, GATE2); beam(c, [Bq[0], gB - 0.1, Bq[1]], [Bq[0], gB + 1.3, Bq[1]], 0.15, GATE2);
              for (const yb of [0.3, 0.5, 0.7, 0.9, 1.1]) beam(c, [A[0], gA + yb, A[1]], [Bq[0], gB + yb, Bq[1]], 0.07, GATE);
              beam(c, [A[0], gA + 0.3, A[1]], [Bq[0], gB + 1.1, Bq[1]], 0.07, GATE);
              lastGate[si] = s; nGate++;
            }
            gatePrev[si] = gate;
          });
        }
        // a post-and-rail fence along the lesser ways of the open country (Flanders, Brabant, the valleys), where they have
        // no bank or hedge: stretches of a few dozen metres on one side, now and then on both (v4, the concept's lane)
        if (RICH && S.look !== 'path' && S.look !== 'high' && !bk && !fz && alpha > 0.8 && jk < 0.3 && town < 0.2 && sup > 0.9) {
          const open = BIO ? BIO.weight(x, y, 'flanders') + BIO.weight(x, y, 'brabant') + BIO.weight(x, y, 'valley') : 0, sunkHere = S.banks || S.look === 'road' ? sunkRegion(x, y) : 0;
          const on = open > 0.5 && sunkHere < 0.4 && vn(sd + 111 + s / 45) > 0.62;
          [-1, 1].forEach((side, si) => {
            if (!on || (si === 1) !== (vn(sd + 121 + s / 90) > 0.5) && vn(sd + 131 + s / 70) < 0.75) { fenceLast[si] = null; return; }
            if (s < fenceNext[si]) return;
            const E = ED[si], o = h + S.fray + 1.05 + E.eo * 0.3, px = x + nx * o * side, py = y + ny * o * side, g0 = H(px, py);
            beam(c, [px, g0 - 0.1, py], [px, g0 + 1.05, py], 0.11, FENCE2);
            const q = fenceLast[si]; if (q && Math.hypot(q[0] - px, q[2] - py) < 3.6) for (const yb of [0.45, 0.9]) beam(c, [q[0], q[1] + yb, q[2]], [px, g0 + yb, py], 0.07, FENCE);
            fenceLast[si] = [px, g0, py]; fenceNext[si] = s + 2.3 + R() * 0.4; nFence++;
          });
        } else fenceLast[0] = fenceLast[1] = null;
        pRow = { s, x, y };
      }
    }
    // the trodden triangles: where two ways part at a sharp angle (a Y, or the acute side of a crossing) the grass of the
    // wedge between them is worn by the carts that cut the corner. Drawn before the ways, which cover its sides.
    let nWedge = 0;
    const upTri = (c, i0, i1, i2) => { const P = c.P, ax = P[i0 * 3], az = P[i0 * 3 + 2], ny = (P[i1 * 3 + 2] - az) * (P[i2 * 3] - ax) - (P[i1 * 3] - ax) * (P[i2 * 3 + 2] - az); if (ny >= 0) c.I.push(i0, i1, i2); else c.I.push(i0, i2, i1); };   // facing up
    for (const j of junctions) {
      if (wet(j.x, j.y)) continue;
      const br = [];                                                           // the branches leaving the node
      for (const ln of lines) {
        const P = ln.P; let bi = -1, bd = 2.5;
        for (let i = 0; i < P.length; i++) { const dx = P[i][0] - j.x, dy = P[i][1] - j.y; if (Math.abs(dx) > bd || Math.abs(dy) > bd) continue; const d = Math.hypot(dx, dy); if (d < bd) { bd = d; bi = i; } }
        if (bi < 0) continue;
        for (const dir of [-1, 1]) { const m = dir < 0 ? bi : P.length - 1 - bi; if (m < 8) continue; const q = P[bi + dir * 8]; br.push({ ln, bi, dir, m: Math.min(m, 18), a: Math.atan2(q[1] - j.y, q[0] - j.x) }); }
      }
      br.sort((p, q) => p.a - q.a);
      for (let q = 0; q < br.length && br.length > 1; q++) {
        const A = br[q], B = br[(q + 1) % br.length]; let gap = B.a - A.a; if (gap <= 0) gap += Math.PI * 2;
        if (gap > 55 * Math.PI / 180 || gap < 4 * Math.PI / 180) continue;
        const Lw = Math.min(A.m, B.m, 16), c0 = chunk(j.x, j.y);
        let prow = -1;
        for (let t = 0; t <= Lw; t++) {
          const pa = A.ln.P[A.bi + A.dir * t], pb = B.ln.P[B.bi + B.dir * t], mx = (pa[0] + pb[0]) / 2, my = (pa[1] + pb[1]) / 2, row = c0.P.length / 3;
          const fall = 1 - smooth01((t - 4) / (Lw - 4)), gc = tmp.copy(ground(mx, my)).lerp(earth(mx, my), 0.35).multiplyScalar(0.9 + 0.1 * vn2(mx / 3, my / 3));
          for (const [px, py, al] of [[pa[0], pa[1], 0.55], [mx, my, 0.62], [pb[0], pb[1], 0.55]]) { c0.P.push(px, H(px, py) + 0.03, py); c0.C.push(gc.r, gc.g, gc.b); c0.A.push(al * fall); }
          if (prow >= 0) for (let e = 0; e < 2; e++) { const p0 = prow + e, p1 = row + e; upTri(c0, p0, p1, p0 + 1); upTri(c0, p0 + 1, p1, p1 + 1); }
          prow = row;
        }
        nWedge++;
      }
    }
    for (const ln of lines.slice().reverse()) {                               // the narrow roads first: the wider is drawn over their mouths
      ln.rows = [];
      const P = ln.P, runs = []; let st = -1;                                   // runs between the waters (a bridge's deck is no cut; a ford's is the water's edge)
      const wetAt = i => { const p = P[i], q = P[Math.min(P.length - 1, i + 1)], r = P[Math.max(0, i - 1)], dx = q[0] - r[0], dy = q[1] - r[1], d = Math.hypot(dx, dy) || 1;
        if (onDeck(p[0], p[1], dx / d, dy / d)) return false; return fordAt(p[0], p[1]) ? wet(p[0], p[1], 0.05) : wet(p[0], p[1]); };
      for (let i = 0; i < P.length; i++) { const w = wetAt(i); if (!w && st < 0) st = i; if ((w || i === P.length - 1) && st >= 0) { runs.push([st, w ? i - 1 : i, st > 0, w]); st = -1; } }
      for (const [a, b, wa, wb] of runs) {
        const wf = i => (fordAt(P[i][0], P[i][1]) ? 'ford' : 'water');
        const fa = a === 0 ? (ln.ends[0] ? 'mouth' : 'fade') : wf(a), fb = b === P.length - 1 ? (ln.ends[1] ? 'mouth' : 'fade') : wf(b);
        strip(ln, a, b, fa, fb);
      }
    }
    // the wheel-worn patches at the junctions: a darker disc fading out, its rim uneven
    for (const j of junctions) {
      if (wet(j.x, j.y)) continue;
      const c = chunk(j.x, j.y), base = earth(j.x, j.y), r0 = c.P.length / 3, N = 16;
      c.P.push(j.x, H(j.x, j.y) + LIFT + 0.02, j.y); const cc = tmp.copy(base).multiplyScalar(0.88); c.C.push(cc.r, cc.g, cc.b); c.A.push(0.5); c.G[c.A.length - 1] = 0.4;
      for (let k = 0; k < N; k++) { const a = k / N * Math.PI * 2, r = j.r * (0.7 + 0.45 * hash(j.x + k * 1.7)), x = j.x + Math.cos(a) * r, y = j.y + Math.sin(a) * r; c.P.push(x, H(x, y) + LIFT, y); c.C.push(cc.r, cc.g, cc.b); c.A.push(0); }
      for (let k = 0; k < N; k++) c.I.push(r0, r0 + 1 + (k + 1) % N, r0 + 1 + k);
    }

    const tStrip = performance.now();
    // 3. the finishes: setts in the towns, pebbles, edge stones, puddles, milestones
    const OCT = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], OF = [[0, 2, 4], [4, 2, 1], [1, 2, 5], [5, 2, 0], [4, 3, 0], [1, 3, 4], [5, 3, 1], [0, 3, 5]];
    function stone(c, x, y, sx, sy, sz, rot, colr, sink) {                     // a squashed octahedron (flat shaded), its corners jittered
      const g = H(x, y), cs = Math.cos(rot), snr = Math.sin(rot), o = c.sP.length / 3;
      for (const [a, b, d] of OCT) { const px = a * sx * (0.8 + R() * 0.4), pz = d * sz * (0.8 + R() * 0.4), py = b * sy * (b < 0 ? 0.3 : 1), k = b > 0 ? 1.08 : b < 0 ? 0.7 : 0.92;
        c.sP.push(x + px * cs - pz * snr, g + py - sink, y + px * snr + pz * cs); c.sC.push(colr.r * k, colr.g * k, colr.b * k); }
      for (const f of OF) c.sI.push(o + f[0], o + f[2], o + f[1]);
      nStone++;
    }
    function quad(c, pts, colr) {                                               // a flat quad, two triangles
      const o = c.sP.length / 3; for (const p of pts) { c.sP.push(p[0], p[1], p[2]); c.sC.push(colr.r, colr.g, colr.b); }
      c.sI.push(o, o + 2, o + 1, o, o + 3, o + 2);
    }
    const grey = [col('#a7a39b'), col('#b9b2a4'), col('#8f8b85'), col('#c4bba9')];
    const pudC = col('#5d625c'), pudRim = col('#665a47');   // muddy water (a pale blue sheet read as a stone slab)
    const puddles = [];
    // the marsh causeways (14 December 2026, from country.js, now on the drawn line): planks across the way every
    // 0.42 m, 0.32 m above the mud, a beam under each side every third plank and a post every ninth; a footpath gets a
    // narrow boardwalk. The ribbon is not drawn under them (cw, above)
    const PLK = [col('#7d6c55'), col('#6f5f4a'), col('#86775e')], BEAM = col('#5e4f3d'), POST = col('#5d4430');
    const putPiece = (c, g, colr, px, py, rot) => { g.rotateY(-rot); g.translate(px, 0, py); const at = g.attributes, o2 = c.sP.length / 3, P_ = at.position.array;
      for (let q = 0; q < at.position.count; q++) { c.sP.push(P_[q * 3], P_[q * 3 + 1] + H(px, py), P_[q * 3 + 2]); c.sC.push(colr.r, colr.g, colr.b); }
      if (g.index) for (const q of g.index.array) c.sI.push(o2 + q); else for (let q = 0; q < at.position.count; q++) c.sI.push(o2 + q); };
    let nPlank = 0;
    for (const ln of lines) {
      const S = ln.S, rows = ln.rows, dw = S.look === 'path' ? 1.6 : Math.max(4.4, S.w + 0.6); let next = 0, kk = 0;
      for (let k = 1; k < rows.length; k++) {
        const a = rows[k - 1], b = rows[k]; if (!a.cw || !b.cw) { next = b.s; continue; }
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, rot = Math.atan2(dy, dx);
        while (next <= b.s) {
          const f = (next - a.s) / ((b.s - a.s) || 1), x = a.x + dx * f, y = a.y + dy * f, sh = R(), nx = -dy / d, ny = dx / d;
          const g = new T3.BoxGeometry(0.36, 0.08, dw + (sh - 0.5) * 0.3); g.rotateX((R() - 0.5) * 0.06); g.translate(0, 0.32, (sh - 0.5) * 0.12);
          putPiece(chunk(x, y), g, PLK[sh < 0.4 ? 0 : sh < 0.8 ? 1 : 2], x, y, rot); nPlank++;
          if (kk % 3 === 0) for (const sz of [-1, 1]) { const gb = new T3.BoxGeometry(1.3, 0.12, 0.16); gb.translate(0, 0.22, sz * (dw / 2 + 0.05)); putPiece(chunk(x, y), gb, BEAM, x, y, rot); }
          if (kk % 9 === 0) for (const sz of [-1, 1]) { const gp = new T3.BoxGeometry(0.14, 0.7, 0.14); gp.translate(0, 0.02, sz * (dw / 2 + 0.1)); putPiece(chunk(x, y), gp, POST, x, y, rot); }
          kk++; next += 0.42;
        }
      }
    }
    for (const ln of lines) {
      const S = ln.S, rows = ln.rows; if (S.look === 'path') continue;
      let nextStone = 3 + R() * 6, nextSett = 0, nextPud = 15 + R() * 30;
      const mStep = S.look === 'high' ? 500 : S.look === 'road' ? 1000 : 1e9, mph = hash(ln.P[0][0] + ln.P[0][1]) * Math.min(mStep, 1000); let nextMile = mph;   // (v4: every 500 m on the chaussées, 1 km on the roads)
      const rut = S.ruts ? (S.ruts[0][0] + S.ruts[0][1]) / 2 : S.w * 0.3;
      for (let k = 0; k < rows.length; k++) {
        const r = rows[k], c = chunk(r.x, r.y), tx = r.ny, ty = -r.nx;   // (tx, ty): along the road
        const inPrim = (px, py, m) => { for (const cd of r.prim) if (minD(cd, px, py) < cd.hwo + m) return true; return false; };   // inside the carriageway of the way this one meets
        if (r.cw) { nextSett = r.s; continue; }                                   // on the causeway: planks only (above)
        if (r.town > 0.5) {
          // setts: rows 0.55 m long of stones 0.6 m wide, staggered, a little proud of the mortar, between this row
          // and the one before (no kerbs: the village streets of the 1790s had none)
          const q = k ? rows[k - 1] : r, span = r.s - q.s;
          while (nextSett <= r.s) {
            const f = span > 1e-6 ? (nextSett - q.s) / span : 1, bx = q.x + (r.x - q.x) * f, by = q.y + (r.y - q.y) * f;
            const ri = Math.round(nextSett / 0.55), off = (ri % 2) * 0.3, hl = 0.24, lw = r.hw - 0.12;
            for (let v = -lw + off; v < lw - 0.3; v += 0.6) {
              const cx = bx + r.nx * (v + 0.3), cy = by + r.ny * (v + 0.3), hw = 0.26 + (R() - 0.5) * 0.04;
              if (r.bk > 0.3 || (r.prim.length && inPrim(cx, cy, 0.15))) continue;
              const y0 = LIFT + 0.014 + S.crown * Math.max(0, 1 - Math.pow((v + 0.3) / r.hw, 2)) + R() * 0.012, sc = SC[Math.floor(R() * SC.length)];
              const pts = [[-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw]].map(([a, b]) => { const px = cx + tx * a + r.nx * b, py = cy + ty * a + r.ny * b; return [px, H(px, py) + y0, py]; });
              quad(c, pts, tmp.copy(sc).multiplyScalar(0.9 + R() * 0.18)); nSett++; if (KIT.surf) KIT.surf(cx, cy, H(cx, cy) + y0 + 0.02);
            }
            nextSett += 0.55;
          }
          continue;
        }
        nextSett = r.s;
        if (RICH && k > 0 && S.peb && r.alpha > 0.5 && r.bk < 0.3) {                                 // a few pebbles on the carriageway, more on the high roads' gravel
          const q = rows[k - 1], area = (r.s - q.s) * r.hw * 2;
          for (let n = Math.floor(area / S.peb + R()); n > 0; n--) { const f = R(), v = (R() * 2 - 1) * r.hw * 0.9, px = q.x + (r.x - q.x) * f + r.nx * v, py = q.y + (r.y - q.y) * f + r.ny * v, sz = 0.035 + R() * 0.06;
            if (r.prim.length && inPrim(px, py, 0)) continue; stone(c, px, py, sz * 1.2, sz * 0.6, sz, R() * 6.28, grey[Math.floor(R() * grey.length)], -LIFT + 0.01); nPeb++; }
        }
        if (RICH && r.s >= nextStone && r.alpha > 0.5 && r.jk < 0.5 && r.sup > 0.8 && !r.ford && !r.bk) {                  // stones at the edge, in twos and threes
          const sd = R() < 0.5 ? -1 : 1, o = sd * (r.hw + (sd < 0 ? r.eL : r.eR) + 0.1 + R() * 0.4);
          for (let q = 1 + Math.floor(R() * 3); q > 0; q--) { const u = (R() - 0.5) * 1.2, px = r.x + r.nx * (o + (R() - 0.5) * 0.3) + tx * u, py = r.y + r.ny * (o + (R() - 0.5) * 0.3) + ty * u, sz = 0.08 + R() * (S.look === 'track' ? 0.1 : 0.16);
            stone(c, px, py, sz * 1.3, sz * 0.7, sz, R() * 6.28, grey[Math.floor(R() * grey.length)], 0.03); }
          nextStone = r.s + (S.look === 'track' ? 10 : 4) + R() * 9;
        }
        if (r.s >= nextMile && k > 3 && k < rows.length - 3 && r.sup > 0.9 && !r.bk) {                     // a milestone on the verge, facing the road
          const o = r.hw + 0.75, px = r.x + r.nx * o, py = r.y + r.ny * o, g = H(px, py), rot = Math.atan2(r.ny, r.nx);
          const parts = [KIT.piece(KIT.box(0.34, 0.62, 0.22), '#d2c9b4', 0, 0.28, 0), KIT.piece(new T3.CylinderGeometry(0.17, 0.17, 0.22, 8, 1, false, 0, Math.PI), '#c2b8a2', 0, 0.59, 0, Math.PI / 2, 0, 0),
            KIT.piece(KIT.box(0.46, 0.1, 0.32), '#a79f8f', 0, 0.02, 0)];
          for (const p of parts) { p.rotateY(-rot + Math.PI / 2); p.translate(px, g, py); const at = p.attributes, o2 = c.sP.length / 3; c.sP.push(...at.position.array); c.sC.push(...at.color.array); for (let q = 0; q < at.position.count; q += 3) c.sI.push(o2 + q, o2 + q + 1, o2 + q + 2); }
          nMile++; nextMile += mStep;
        }
        // puddles: in the ruts where the road dips (the ground lower than 6 m either way), and now and then elsewhere
        if (r.s >= nextPud && k > 6 && k < rows.length - 6 && r.alpha > 0.8 && !r.bk && !r.ford && r.jk < 0.3 && r.sup > 0.9) {
          const a = rows[k - 6], b = rows[k + 6], hc = H(r.x, r.y), dip = hc - (H(a.x, a.y) + H(b.x, b.y)) / 2;
          if (dip < -0.02 || R() < (rain ? 0.5 : S.look === 'lane' || S.look === 'track' ? 0.22 : 0.12)) { puddles.push({ r, sd: R() < 0.5 ? -1 : 1, big: dip < -0.05 || rain, rut }); nextPud = r.s + 10 + R() * (rain ? 25 : 55); }
          else nextPud = r.s + 6;
        }
      }
    }
    // the fords: gravel washed up on both banks where the carts come down, and a shoal of stones across the bed (the
    // stepping stones are country.js's); interlude.js lays a ford over the water's width + 2 m
    for (const f of FO) {
      const c = chunk(f.x, f.y), rh = Math.max(1, f.half - 1);
      for (let n = 0; n < 80; n++) {
        const bank = n < 52, sd = R() < 0.5 ? -1 : 1, du = bank ? -0.5 + R() * 2.8 : 0, u = bank ? sd * (rh + du) : (R() * 2 - 1) * rh, v = (R() * 2 - 1) * (bank ? 1.5 + 0.45 * Math.max(0, du) : 1.2);
        const px = f.x + f.c * u - f.s * v, py = f.y + f.s * u + f.c * v, sz = bank ? 0.05 + R() * 0.1 : 0.07 + R() * 0.11, colr = tmp.copy(grey[Math.floor(R() * grey.length)]).multiplyScalar(bank ? 0.92 + R() * 0.12 : 0.72 + R() * 0.12);
        stone(c, px, py, sz * 1.4, sz * 0.6, sz, R() * 6.28, colr, bank ? 0.01 : -(0.17 + R() * 0.05));
      }
    }
    const pud = new Map();                                                       // the puddles: a mesh of their own (a wet, glossy material)
    for (const p of puddles) {
      const { r, sd } = p, o = sd * p.rut, cx = r.x + r.nx * o, cy = r.y + r.ny * o, tx = r.ny, ty = -r.nx; if (overWorks(cx, cy)) continue; const Lh = (p.big ? 0.8 : 0.45) + R() * 0.6, Wh = (p.big ? 0.34 : 0.22) + R() * 0.14, N = 9;
      const key = Math.floor(cx / CHUNK) * 4096 + Math.floor(cy / CHUNK); let q = pud.get(key); if (!q) pud.set(key, q = { P: [], C: [] });
      const ring = []; for (let k = 0; k < N; k++) { const a = k / N * Math.PI * 2, f = 0.75 + 0.35 * R(), u = Math.cos(a) * Lh * f, v = Math.sin(a) * Wh * f, x = cx + tx * u + r.nx * v, y = cy + ty * u + r.ny * v; ring.push([x, y]); }
      const hs = ring.map(([x, y]) => H(x, y)), lo = Math.min(...hs), hi = Math.max(...hs); if (hi - lo > 0.07) continue;   // only where the ground is nearly level
      const hc = (lo + hi) / 2 + LIFT - 0.022;                                   // a level sheet of water
      const out = ring.map(([x, y]) => [cx + (x - cx) * 1.25, cy + (y - cy) * 1.25]);   // a rim of wet mud round the water
      for (let k = 0; k < N; k++) { const A = ring[k], B = ring[(k + 1) % N], A2 = out[k], B2 = out[(k + 1) % N];
        for (const pt of [[cx, cy], B, A]) { q.P.push(pt[0], hc, pt[1]); const e = pt === A || pt === B ? tmp.copy(pudC).lerp(pudRim, 0.25) : pudC; q.C.push(e.r, e.g, e.b); }
        for (const pt of [A, B, B2, A, B2, A2]) { q.P.push(pt[0], pt === A || pt === B ? hc : hc - 0.012, pt[1]); q.C.push(pudRim.r, pudRim.g, pudRim.b); } }
      nPud++;
    }

    // 4. the meshes
    const tFin = performance.now();
    const group = new T3.Group(); group.name = 'roads3d';
    // flat shaded, and each triangle in one colour (that of its first vertex: the low-poly facets of the references)
    // where the build of three.js has flat interpolation; the alpha stays smooth, so that the edges still fade
    // The metalling (Opus 5.6 review, 23 December 2026; the concept picture of the roads): broken stone of the country set in
    // the earth, each an irregular facet with a lit and a shaded side, thick on the high roads, thinner in the ruts, scarce
    // on the lanes. Drawn in the material by the place in the world (no geometry); it melts into its mean colour from 45 m to
    // 130 m, where stones so small would shimmer. Off with Pedres (Baixa).
    const metalled = (base) => { const { Fn, vec2, vec3, float, floor, fract, sin, dot, smoothstep, mix, positionWorld, cameraPosition, attribute, select, max } = T3.TSL;
      const h2 = (c) => fract(sin(vec2(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)))).mul(43758.5));
      return Fn(() => {
        const g = attribute('grav', 'float'), w = positionWorld.xz.mod(512), q = w.div(0.36), ip = floor(q), f = fract(q), d1 = float(9).toVar(), d2 = float(9).toVar(), id = vec2(0).toVar(), off = vec2(0).toVar();
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const o = vec2(i, j), hh = h2(ip.add(o)), r = o.add(hh.mul(0.8).add(0.1)).sub(f), d = dot(r, r).toVar(), near = d.lessThan(d1).toVar();
          d2.assign(select(near, d1, select(d.lessThan(d2), d, d2))); off.assign(select(near, r, off)); id.assign(select(near, hh, id)); d1.assign(select(near, d, d1)); }
        const patch = sin(w.x.mul(0.9).add(sin(w.y.mul(0.7)).mul(1.4))).mul(sin(w.y.mul(1.1).add(sin(w.x.mul(0.5)).mul(1.7)))).mul(0.22);
        const cover = g.mul(0.82).add(patch.mul(smoothstep(0.05, 0.4, g))), there = smoothstep(cover.add(0.03), cover.sub(0.03), id.x.mul(0.93).add(0.07));
        const body = smoothstep(0.05, 0.16, d2.sqrt().sub(d1.sqrt())).mul(smoothstep(0.62, 0.5, d1.sqrt())).mul(there);
        const lit = smoothstep(-0.12, 0.12, off.x.mul(0.6).add(off.y.mul(0.8))).mul(0.34).add(0.8).add(id.y.mul(0.22));   // two facets a stone
        const stone = mix(vec3(0.21, 0.18, 0.14), vec3(0.33, 0.32, 0.285), id.y).mul(lit), far = smoothstep(45, 130, positionWorld.sub(cameraPosition).length());
        const rim = there.mul(float(1).sub(body)).mul(smoothstep(0.75, 0.45, d1.sqrt())).mul(0.2), near = mix(base.mul(float(1).sub(rim)), stone, body.mul(0.85)), mean = mix(base, vec3(0.27, 0.25, 0.215), max(cover, 0).mul(0.45));
        return mix(near, mean, far);
      })(); };
    const RMAT = new T3.MeshLambertMaterial({ vertexColors: true, flatShading: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    RMAT.opacityNode = THREE.TSL.attribute('ralpha', 'float');
    try { const TSL = THREE.TSL, v = TSL.varying(TSL.attribute('color', 'vec3')); if (v.setInterpolation) { v.setInterpolation('flat', 'first'); RMAT.vertexColors = false; RMAT.colorNode = RICH ? metalled(v) : v; } } catch (e) { console.warn('roads3d: no flat colours', e); }
    const SMAT = KIT.MAT.clone(); SMAT.side = T3.DoubleSide;
    const PMAT = new T3.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    let nVert = 0;
    for (const c of chunks.values()) {
      c.I = clearWorks(c.P, c.I); c.sI = clearWorks(c.sP, c.sI);
      if (c.I.length) {
        const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(c.P, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(c.C, 3)); g.setAttribute('ralpha', new T3.Float32BufferAttribute(c.A, 1)); g.setAttribute('grav', new T3.Float32BufferAttribute(Float32Array.from(c.A, (_, i) => c.G[i] || 0), 1));
        g.setIndex(c.P.length / 3 > 65535 ? new T3.Uint32BufferAttribute(c.I, 1) : new T3.Uint16BufferAttribute(c.I, 1)); g.computeVertexNormals(); g.computeBoundingSphere();
        const m = new T3.Mesh(g, RMAT); m.receiveShadow = true; m.renderOrder = 2; group.add(m); nVert += c.P.length / 3;
      }
      if (c.sP.length) {
        const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(c.sP, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(c.sC, 3));
        g.setIndex(c.sP.length / 3 > 65535 ? new T3.Uint32BufferAttribute(c.sI, 1) : new T3.Uint16BufferAttribute(c.sI, 1)); g.computeVertexNormals(); g.computeBoundingSphere(); const m = new T3.Mesh(g, SMAT); m.receiveShadow = true; m.castShadow = true; group.add(m); nVert += c.sP.length / 3;
      }
    }
    for (const q of pud.values()) {
      const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(q.P, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(q.C, 3)); g.computeVertexNormals(); g.computeBoundingSphere();
      const m = new T3.Mesh(g, PMAT); m.receiveShadow = true; m.renderOrder = 2; group.add(m);
    }
    root.add(group);
    const looks = {}, rowsN = {}; for (const ln of lines) { looks[ln.look] = (looks[ln.look] || 0) + ln.P.length; rowsN[ln.look] = (rowsN[ln.look] || 0) + ln.rows.length; }
    last = { ms: Math.round(performance.now() - t0), msLine: Math.round(tLine0 - t0), msGround: Math.round(tLine - tLine0), msStrip: Math.round(tStrip - tLine), msFinish: Math.round(tFin - tStrip), lines: lines.length, metres: looks, rows: rowsN, chunks: group.children.length, verts: nVert, tris: nTri, banks: nBank, bushes: nBush, trees: rowTreesN, stones: nStone, pebbles: nPeb, setts: nSett, puddles: nPud, planks: nPlank, milestones: nMile, gates: nGate, fencePosts: nFence, junctions: junctions.length, crossings: junctions.filter(j => j.cross).length, wedges: nWedge, bridges: BR.length, fords: FO.length, sunkAt, junctions_: junctions, treesAt: rowTreesAt, group, lines_: lines, raw };
    console.info('roads3d: ' + lines.length + ' lines, ' + group.children.length + ' meshes, ' + nVert + ' vertices, ' + last.ms + ' ms');
  }

  // the rows of trees along the high roads (the chaussées of the Austrian Netherlands and the north of France were planted
  // with elms, limes and, in the wet country, pollarded willows): stretches of a few hundred metres, a tree every 9 m
  // on each verge between the carriageway and the ditch; none in a town, at a junction, by a water, or where a fence or a
  // wall stands beside the road. They are the world's own trees (web3d.js draws them with the woods, and the men step
  // round their trunks): roads3d.js adds them through KIT.farTrees.
  let rowTreesN = 0, rowTreesAt = [];
  function rowTrees(L, items) {
    const out = [], lines = baseLines(L, items), BIO = bio(), D = window.WALK_OPEN && WALK_OPEN.mon1;
    const towns = D ? D.places.filter(p => p.k === 'town') : [], J = base.junctions;
    const FG = new Map(), FC = 16;                                              // the fences and walls beside the roads, in a grid
    for (const Ln of [].concat((D && D.roadFences) || [], (D && D.roadWalls) || [])) for (const p of Ln) { const k = Math.floor(p[0] / FC) * 4096 + Math.floor(p[1] / FC); let l = FG.get(k); if (!l) FG.set(k, l = []); l.push(p); }
    const fenced = (x, y) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of FG.get((Math.floor(x / FC) + i) * 4096 + Math.floor(y / FC) + j) || []) if (Math.hypot(p[0] - x, p[1] - y) < 4) return true; return false; };
    // the waters and the other ways, as segments in a grid of 16 m cells, each with the clearance a tree keeps from it
    const SG = new Map(), put = (a, b, m) => { for (let gx = Math.floor((Math.min(a[0], b[0]) - m) / FC); gx <= Math.floor((Math.max(a[0], b[0]) + m) / FC); gx++) for (let gy = Math.floor((Math.min(a[1], b[1]) - m) / FC); gy <= Math.floor((Math.max(a[1], b[1]) + m) / FC); gy++) { const k = gx * 4096 + gy; let l = SG.get(k); if (!l) SG.set(k, l = []); l.push([a, b, m]); } };
    for (const it of items) if (it._k === 'river' && it.line) { const l = it.line.map(p => Array.isArray(p) ? p : [p.x, p.y]), m = (it.width || 4) / 2 + 9; for (let i = 1; i < l.length; i++) put(l[i - 1], l[i], m); }
    for (const l of lines) if (l.look !== 'high') for (let i = 3; i < l.P.length; i += 3) put(l.P[i - 3], l.P[i], l.S.w / 2 + 3);
    const blocked = (x, y) => (SG.get(Math.floor(x / FC) * 4096 + Math.floor(y / FC)) || []).some(([a, b, m]) => segD(x, y, a, b) < m);
    for (const ln of lines) {
      if (ln.look !== 'high') continue;
      const P = ln.P, h = ln.S.w / 2, sd = ln.seed;
      let next = [hash(sd) * 9, hash(sd + 1) * 9];
      for (let i = 2; i < P.length - 2; i++) {
        const [x, y] = P[i], s = i;
        if (vn(sd + 141 + s / 150) < 0.42) continue;                            // the planted stretches
        if (towns.some(t => Math.hypot(t.x - x, t.y - y) < t.r + 12) || J.some(j => Math.hypot(j.x - x, j.y - y) < j.r + 12)) continue;
        const dx = P[i + 1][0] - P[i - 1][0], dy = P[i + 1][1] - P[i - 1][1], d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
        [-1, 1].forEach((side, si) => {
          if (s < next[si]) return; next[si] = s + 8.4 + hash(sd + s * 0.71 + si) * 1.2;
          if (hash(sd + s * 1.3 + si * 7) < 0.06) return;                        // a tree missing here and there
          const o = h + 1.0 + (hash(sd + s + si) - 0.5) * 0.25, tx = x + nx * o * side, ty = y + ny * o * side;
          if (fenced(tx, ty) || blocked(tx, ty)) return;
          const reg = BIO ? BIO.NAMES[BIO.at(tx, ty)] : 'flanders';
          const sp = reg === 'bocage' || reg === 'ardennes' ? 'beech' : 'poplar';   // Lombardy poplars in the open country (flora.js), beeches in the hills
          out.push({ x: tx, y: ty, r: 1.0, k: 'broad', sp, row: true });
        });
      }
    }
    rowTreesN = out.length; rowTreesAt = out.filter((t, i) => i % 40 === 20).map(t => [Math.round(t.x), Math.round(t.y)]); return out;
  }
  const prevFar = KIT.farTrees;
  KIT.farTrees = function (L, items, rich) {
    const out = prevFar ? prevFar.apply(this, arguments) : [];
    if (L && L.world) { try { for (const t of rowTrees(L, items)) out.push(t); } catch (e) { console.warn('roads3d trees:', e); } }
    return out;
  };

  // the painted underlayer (web3d.js paintGround, open world only): narrower than the carriageway, in a dull olive earth
  // that is not grass to the tufts' test (web3d.js buildClutter), so that no tuft grows on a road and the blur of the
  // ground's texture stays under the ribbon; a track gets only its two wheel ruts, so that its middle stays grass (and
  // grows tufts); the 3D ribbon covers it
  function paint(g, L, items) {
    g.save(); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#8b8467';
    for (const ln of baseLines(L, items)) {                                    // (a free end stops short: the ribbon fades out there)
      const cut = ln.S.look === 'track' || ln.S.look === 'path' ? 14 : 8;
      const P = ln.P.slice(ln.ends[0] ? 0 : cut, ln.ends[1] ? ln.P.length : -cut); if (P.length < 2) continue;
      const S = ln.S, line = (Q) => { g.beginPath(); Q.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); };
      if (S.under) { g.lineWidth = S.under; line(P); continue; }
      const r = (S.ruts[0][0] + S.ruts[0][1]) / 2; g.lineWidth = 0.5;           // the track: its two ruts
      for (const side of [-1, 1]) line(P.map((p, i) => { const q = P[Math.min(P.length - 1, i + 1)], o = P[Math.max(0, i - 1)], dx = q[0] - o[0], dy = q[1] - o[1], d = Math.hypot(dx, dy) || 1; return [p[0] - dy / d * r * side, p[1] + dx / d * r * side]; }));
    }
    g.restore(); return true;
  }

  // ---------- the roadside furniture (roads v4): props of the data (campaign/c1-world.js roadsV4), drawn by country.js ----------
  // local +x is the front, turned toward the way. A small chapel of the lanes (the concept art's: rubble walls, a slate
  // roof, a bell-cote over the door), a stone wayside cross on its plinth, a trough with its pump, and the toll barrier
  // (a striped pole raised beside its post) with the toll-keeper's hut. A few boxes each, merged by country.js.
  if (KIT.PROPS) {
    const pc = (g, hex, x, y, z, rx = 0, ry = 0, rz = 0) => KIT.piece(g, hex, x, y, z, rx, ry, rz), bx = KIT.box;
    const gable = (L, W, Hh) => {                                                // a roof: ridge along x, eaves at y 0
      const a = [-L / 2, 0, -W / 2], b = [L / 2, 0, -W / 2], c = [L / 2, Hh, 0], d = [-L / 2, Hh, 0], e = [-L / 2, 0, W / 2], f = [L / 2, 0, W / 2], t = (p, q, r) => [...p, ...q, ...r];
      const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute([...t(a, d, c), ...t(a, c, b), ...t(e, f, c), ...t(e, c, d), ...t(a, e, d), ...t(b, c, f)], 3)); g.computeVertexNormals(); return g; };
    Object.assign(KIT.PROPS, {
      wayChapel() {
        const ST = '#b3a993', ST2 = '#c7bea9', SL = '#626a70', o = [pc(bx(3.6, 2.7, 3.0), ST, 0, 1.35, 0), pc(bx(3.8, 0.25, 3.2), '#9c937f', 0, 0.12, 0)];
        o.push(pc(gable(4.0, 3.5, 1.55), SL, 0, 2.7, 0), pc(bx(0.12, 1.05, 3.0), ST, 1.75, 3.05, 0, 0, 0, 0));   // the roof, the front gable's wall
        for (const [x, z] of [[1.8, 1.5], [1.8, -1.5], [-1.8, 1.5], [-1.8, -1.5]]) o.push(pc(bx(0.34, 2.72, 0.34), ST2, x, 1.36, z));   // quoins
        o.push(pc(bx(0.45, 1.1, 0.8), ST2, 1.68, 4.55, 0), pc(gable(0.6, 1.0, 0.45), SL, 1.68, 5.1, 0, 0, Math.PI / 2, 0), pc(bx(0.5, 0.45, 0.4), '#3a3833', 1.69, 4.5, 0));   // the bell-cote
        o.push(pc(bx(0.1, 1.55, 0.95), '#4b3a2a', 1.81, 0.95, 0), pc(new T3.CylinderGeometry(0.475, 0.475, 0.1, 10, 1, false, 0, Math.PI), '#4b3a2a', 1.81, 1.72, 0, 0, 0, Math.PI / 2));   // the arched door
        o.push(pc(bx(0.9, 0.16, 1.5), '#a39a86', 2.2, 0.08, 0), pc(bx(0.1, 0.5, 0.28), '#3d4247', 0.3, 1.75, 1.51), pc(bx(0.1, 0.5, 0.28), '#3d4247', 0.3, 1.75, -1.51));
        return o;
      },
      wayCross() {
        const S1 = '#bdb5a5', S2 = '#a59d8e';
        return [pc(bx(1.15, 0.35, 1.15), S2, 0, 0.17, 0), pc(bx(0.75, 0.55, 0.75), S1, 0, 0.62, 0), pc(bx(0.2, 2.1, 0.2), S1, 0, 1.95, 0), pc(bx(0.18, 0.18, 0.95), S1, 0, 2.55, 0), pc(bx(0.06, 0.3, 0.3), '#8e8676', 0.39, 0.66, 0)];
      },
      trough() {
        const S = '#9e988c', o = [pc(bx(0.75, 0.55, 2.0), S, 0, 0.27, 0), pc(bx(0.55, 0.03, 1.8), '#56676a', 0, 0.5, 0), pc(bx(0.2, 1.35, 0.22), '#6b4a2b', -0.25, 0.67, -1.2), pc(bx(0.28, 0.07, 0.07), '#4a4f55', 0, 1.15, -1.2)];
        o.push(pc(bx(0.14, 0.5, 0.14), '#6b4a2b', -0.25, 1.4, -1.05, 0.6, 0, 0)); return o;
      },
      tollBar() {                                                                   // the post at the road's edge, the pole raised (it points along the way when lowered)
        const o = [pc(bx(0.3, 1.15, 0.3), '#d9d1c1', 0, 0.57, 0), pc(bx(0.36, 0.08, 0.36), '#b0392e', 0, 1.17, 0)];
        const a = 1.25, n = 6, Lp = 5.6;                                              // the pole, 5.6 m, raised to 72 degrees over the verge, in stripes
        for (let k = 0; k < n; k++) { const t = (k + 0.5) / n * Lp - 0.6; o.push(pc(bx(Lp / n, 0.12, 0.12), k % 2 ? '#f1ece0' : '#b0392e', Math.cos(a) * t, 1.25 + Math.sin(a) * t, 0, 0, 0, a)); }
        o.push(pc(bx(0.45, 0.3, 0.3), '#4a4f55', -Math.cos(a) * 0.75, 1.25 - Math.sin(a) * 0.75, 0)); return o;
      },
      tollHut() {
        const o = [pc(bx(2.2, 2.3, 2.4), '#d8cbb0', 0, 1.15, 0), pc(gable(2.6, 2.9, 1.1), '#8f5a40', 0, 2.3, 0, 0, Math.PI / 2, 0), pc(bx(2.3, 0.2, 2.5), '#a79a80', 0, 0.1, 0)];
        o.push(pc(bx(0.1, 1.8, 0.8), '#4b3a2a', 1.11, 0.9, -0.5), pc(bx(0.1, 0.6, 0.6), '#3a3f47', 1.11, 1.5, 0.6), pc(bx(0.14, 0.08, 0.74), '#cbbd9c', 1.13, 1.17, 0.6), pc(bx(0.4, 0.9, 0.4), '#a89a7c', -0.6, 3.1, 0.5));
        return o;
      }
    });
  }

  const prev = KIT.build;
  KIT.build = function (L, items, root) {
    // V3D_PERF (perf3d.js, 9 December 2026): the roads of a world are built once and used again when the world is rebuilt
    // (a change of quality, a return to the open world): 330-450 ms here, 1.4-2.1 s on a slow computer
    if (L && L.world) { try {
      const PF = window.V3D_PERF, D = window.WALK_OPEN && WALK_OPEN[L.walk || 'mon1'], rain = !!(L.rain || (window.WORLD && WORLD.state && (WORLD.state() || {}).rain));
      const key = 'roads:' + (L.walk || 'mon1') + (rain ? ':rain' : ''), hit = PF && PF.cache.get(key);
      if (hit && hit.D === D) { root.add(hit.last.group); last = hit.last; }
      else { build(L, items, root); if (PF && last) PF.cache.put(key, { D, last }); }
    } catch (e) { console.warn('roads3d:', e); } }
    if (prev) return prev.apply(this, arguments);
  };
  // the check: how far the drawn line strays from the line the column walks (DRILL.roadPath), worst first
  function deviation(n = 8) {
    const out = []; if (!last || !window.DRILL) return out;
    for (const r of last.raw) {
      const G = DRILL.roadPath(r.pts).pts;
      for (let i = 0; i < G.length; i += 3) { let d = 1e9; for (const ln of last.lines_) for (let j = 1; j < ln.P.length; j++) { const a = ln.P[j - 1]; if (Math.abs(a[0] - G[i][0]) > 12 || Math.abs(a[1] - G[i][1]) > 12) continue; d = Math.min(d, segD(G[i][0], G[i][1], a, ln.P[j])); }
        if (d < 1e9) out.push({ d: +d.toFixed(2), x: Math.round(G[i][0]), y: Math.round(G[i][1]), look: r.look }); }
    }
    out.sort((a, b) => b.d - a.d); const top = []; for (const o of out) { if (top.length >= n) break; if (!top.some(t => Math.hypot(t.x - o.x, t.y - o.y) < 30)) top.push(o); }
    const all = out.map(o => o.d).sort((a, b) => a - b); return { p50: all[all.length >> 1], p95: all[Math.floor(all.length * 0.95)], top };
  }
  window.V3D_ROADS = { SPEC, paint, build, spline, relax, resample, deviation, rowTrees, get stats() { return last; } };
})();
