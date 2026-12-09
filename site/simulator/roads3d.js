// 9e Simulator · web3d prototype: the open world's roads in 3D (docs/OPEN_WORLD_NEXT_LEVEL.md §7; the method is kept
// as a project skill in .claude/skills/lowpoly-roads/SKILL.md). View only: the web game's roads (WALK_OPEN.mon1.roads,
// the level's 'road' items) are not changed, and the column still walks DRILL.roadPath.
//
// On the open world (level.world) every road is drawn as a ribbon draped on the ground's own facets instead of the
// flat stroke painted on the ground texture (web3d.js paintGround keeps only a plain earth underlayer there, for the
// minimap, the far ground and the tufts, which grow only where the painted ground is grass):
// - the line: the road items that meet end to end are chained, the points run through a centripetal Catmull-Rom
//   spline, resampled every 3 m and relaxed so that no bend is tighter than the kind's minimum radius (the shift is
//   capped, so the road stays where the column walks), then splined again and resampled every metre;
// - the ribbon: a cross-section per kind (crown, two darker ruts a little lower, a grass strip on tracks, worn verges
//   that fade into the grass by their vertex alpha, a shallow green ditch beside the high roads), widened on the
//   inside of the bends, with the edges wobbling a little; its height is read from the ground mesh's own triangles,
//   so that no facet pokes through; vertex colours from the region (V3D_BIOMES) and soft patches of wear;
// - the ends: a free end fades into the grass; an end that meets another road opens into a flared mouth with a
//   wheel-worn patch; the ribbon stops at the water (the bridges and fords of country.js carry the road over);
// - finishes: setts in the towns; edge stones; puddles in the ruts in the hollows (more after rain);
//   a milestone every kilometre on the high roads.
// The ribbons are transparent, write no depth and are drawn after the ground (renderOrder 2, before the overlay of
// map marks), so the outline and fog pass, which read the distance target, see only the ground under them. Everything
// is merged into one ribbon mesh and one mesh of stones per 256 m chunk.
(() => {
  const KIT = window.V3D_KIT; if (!KIT) return;
  const T3 = KIT.T3;
  const PAD = 40, CHUNK = 256;
  // the kinds: carriageway width (m, as the web game), minimum bend radius, verge width, crown height, ruts, grass
  // strip, ditch, maximum shift of the line when its bends are eased
  const SPEC = {
    main: { w: 5, rmin: 18, verge: 1.0, crown: 0.07, ruts: true, mid: false, ditch: true, shift: 1.6 },
    lane: { w: 3.5, rmin: 10, verge: 0.9, crown: 0.05, ruts: true, mid: false, ditch: false, shift: 1.3 },
    track: { w: 3, rmin: 6, verge: 0.8, crown: 0.03, ruts: true, mid: true, ditch: false, shift: 1.0 },
    path: { w: 1.1, rmin: 4, verge: 0.55, crown: 0, ruts: false, mid: false, ditch: false, shift: 0.8 },
  };
  // the road's earth by region (sRGB): Flanders pale sand, the marsh dark wet loam, the bocage brown loam, Brabant a
  // warm loam, the valleys a grey-brown, the Ardennes grey gravel
  const EARTH = { flanders: '#bcab8e', marsh: '#837863', bocage: '#9c8a6d', brabant: '#b09b7a', valley: '#a69a83', ardennes: '#94918a', country: '#b3a386' };
  const SETT = ['#a39c92', '#918b84', '#aca396', '#968c7f', '#8a8580', '#b0a99c'], MORTAR = '#6f6a63';
  const GRASS_WORN = '#8c9a58', GRASS = '#86a552', DITCH = '#55703a';
  const LIFT = 0.045;

  const col = h => new T3.Color(h);
  const EC = {}; for (const k in EARTH) EC[k] = col(EARTH[k]);
  const SC = SETT.map(col), MC = col(MORTAR), GW = col(GRASS_WORN), GG = col(GRASS), DC = col(DITCH);
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const vn = s => { const i = Math.floor(s), f = s - i, u = f * f * (3 - 2 * f); return hash(i) * (1 - u) + hash(i + 1) * u; };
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
  // where exactly two ends of the same kind meet (within 2 m) and the road goes on there (a turn under 70 degrees); a
  // node of three or more ends is a junction
  function chain(list) {
    const L = list.map(r => ({ kind: r.kind, pts: r.pts.map(p => p.slice()) })), near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 2;
    const ends = () => { const E = []; L.forEach((r, i) => { E.push([i, 0, r.pts[0]], [i, 1, r.pts[r.pts.length - 1]]); }); return E; };
    const dirAt = (P, e) => { const a = e ? P[P.length - 1] : P[0], b = e ? P[P.length - 2] : P[1]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; return [(a[0] - b[0]) / d, (a[1] - b[1]) / d]; };   // outwards
    for (let again = true; again;) {
      again = false; const E = ends();
      for (const [i, ei, p] of E) {
        const at = E.filter(q => near(q[2], p)); if (at.length !== 2) continue;
        const [j, ej] = at.find(q => q[0] !== i || q[1] !== ei); if (j === i || L[j].kind !== L[i].kind) continue;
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
    for (const t of tiles) {
      const p = t.geometry.attributes.position.array;
      for (let k = 0; k < p.length; k += 9) {
        const x0 = Math.min(p[k], p[k + 3], p[k + 6]), x1 = Math.max(p[k], p[k + 3], p[k + 6]), z0 = Math.min(p[k + 2], p[k + 5], p[k + 8]), z1 = Math.max(p[k + 2], p[k + 5], p[k + 8]);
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
  // the smoothed lines of a level, kept (the painted underlayer of every ground tile follows them too)
  function baseLines(L, items) {
    if (base && base.L === L) return base.lines;
    const lines = [];
    for (const r of chain(roadsOf(items))) for (const P of unhook(r.pts)) {
      const S = SPEC[r.kind];
      for (const [a, b] of [[0, 1], [P.length - 1, P.length - 2]]) {           // a road that leaves the map runs on into the country
        const p = P[a], q = P[b]; if (!q) continue; const dx = p[0] - q[0], dy = p[1] - q[1], d = Math.hypot(dx, dy) || 1;
        if (p[0] <= 0.5 || p[1] <= 0.5 || p[0] >= L.w - 0.5 || p[1] >= L.h - 0.5) { const e = [p[0] + dx / d * PAD, p[1] + dy / d * PAD]; if (a === 0) P.unshift(e); else P.push(e); }
      }
      let Q = resample(spline(P, 1), 3); Q = relax(Q, S.rmin, S.shift); Q = resample(spline(Q, 0.5), 1);
      lines.push({ kind: r.kind, S, P: Q });
    }
    lines.sort((a, b) => SPEC[b.kind].w - SPEC[a.kind].w);                    // (for the junctions: the wider road first)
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
        ln.ends[e] = best;
        if (best.d > 0.3) { const ext = resample([p, best.q], 1).slice(1); if (e) P.push(...ext); else P.unshift(...ext.reverse()); }
        if (!junctions.some(j => Math.hypot(j.x - best.q[0], j.y - best.q[1]) < 6)) junctions.push({ x: best.q[0], y: best.q[1], r: Math.max(best.o.S.w, ln.S.w) / 2 + 2.2 });
      }
    }
    base = { L, lines, junctions }; return lines;
  }
  function roadsOf(items) { return items.filter(it => it._k === 'road').map(it => { const [pts, o = {}] = it._a; return { kind: SPEC[o.kind] ? o.kind : 'lane', pts }; }); }
  function build(L, items, root) {
    const t0 = performance.now();
    const BIO = window.V3D_BIOMES && V3D_BIOMES.active() ? V3D_BIOMES : null, NAMES = BIO ? BIO.NAMES : [];
    const D = window.WALK_OPEN && WALK_OPEN[L.walk || 'mon1'], towns = D ? D.places.filter(p => p.k === 'town') : [];
    const rain = !!(L.rain || (window.WORLD && WORLD.state && (WORLD.state() || {}).rain));
    // the waters, as segments in a grid of 16 m cells (a road is cut where it crosses one)
    const WG = new Map(), WC = 16;
    for (const it of items) if (it._k === 'river' && it.line) {
      const l = it.line.map(p => Array.isArray(p) ? p : [p.x, p.y]), hw = (it.width || 4) / 2 + 0.7;
      for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i];
        for (let gx = Math.floor((Math.min(a[0], b[0]) - hw) / WC); gx <= Math.floor((Math.max(a[0], b[0]) + hw) / WC); gx++) for (let gy = Math.floor((Math.min(a[1], b[1]) - hw) / WC); gy <= Math.floor((Math.max(a[1], b[1]) + hw) / WC); gy++) {
          const k = gx * 4096 + gy; let L = WG.get(k); if (!L) WG.set(k, L = []); L.push([a, b, hw]); } }
    }
    const wet = (x, y) => { const L = WG.get(Math.floor(x / WC) * 4096 + Math.floor(y / WC)); return !!L && L.some(([a, b, hw]) => segD(x, y, a, b) < hw); };

    // 1. the lines
    const raw = roadsOf(items), lines = baseLines(L, items).map(l => ({ kind: l.kind, S: l.S, P: l.P.map(p => p.slice()), ends: l.ends })), junctions = base.junctions;
    // the cells the roads cover (for the ground's triangles)
    const need = new Set();
    for (const ln of lines) { const e = ln.S.w / 2 + ln.S.verge + (ln.S.ditch ? 2.2 : 0) + 4.5; for (const [x, y] of ln.P) for (let i = Math.floor((x - e) / 4); i <= Math.floor((x + e) / 4); i++) for (let j = Math.floor((y - e) / 4); j <= Math.floor((y + e) / 4); j++) need.add(i * 8192 + j); }
    const tLine0 = performance.now(), H = groundOf(root, need);
    const tLine = performance.now();

    // 2. the meshes, per chunk
    const chunks = new Map();
    const chunk = (x, y) => { const k = Math.floor(x / CHUNK) * 4096 + Math.floor(y / CHUNK); let c = chunks.get(k); if (!c) chunks.set(k, c = { P: [], C: [], A: [], I: [], sP: [], sC: [], sI: [] }); return c; };
    const earth = (x, y) => {                                                    // the region's earth, blended
      if (!BIO) return (EC[(window.V3D_BIOME && V3D_BIOME(x, y)) || 'country'] || EC.country).clone();
      const c = new T3.Color(0, 0, 0); for (const n of NAMES) { const w = BIO.weight(x, y, n); if (w > 0.01) c.r += EC[n].r * w, c.g += EC[n].g * w, c.b += EC[n].b * w; } return c;
    };
    const townK = (x, y) => { let k = 0; for (const t of towns) { const d = Math.hypot(x - t.x, y - t.y); k = Math.max(k, smooth01((t.r - 4 - d) / 10)); } return k; };
    let nTri = 0, nPeb = 0, nStone = 0, nPud = 0, nMile = 0, nSett = 0;

    // a strip of rows: each row is [x, y, tx, ty, flags...]; the cross-section is a list of [offset, lift, kind, alpha]
    function profile(S, town) {
      const h = S.w / 2;
      if (S === SPEC.path) return [[-(h + S.verge), 0.015, 'grass', 0], [-(h + 0.15), 0.03, 'worn', 0.7], [-h * 0.55, LIFT, 'edge', 1], [0, LIFT - 0.005, 'mid', 1], [h * 0.55, LIFT, 'edge', 1], [h + 0.15, 0.03, 'worn', 0.7], [h + S.verge, 0.015, 'grass', 0]];
      const out = [];
      if (S.ditch && !town) out.push([-(h + S.verge + 2.0), 0.012, 'ditch', 0], [-(h + S.verge + 1.1), 0.014, 'ditch', 0.42], [-(h + S.verge + 0.35), 0.018, 'grass', 0.12]);
      else out.push([-(h + S.verge + 0.3), 0.015, 'grass', 0]);
      out.push([-(h + 0.3), 0.03, 'worn', 0.6], [-h, LIFT, 'edge', 1]);
      if (S.ruts) out.push([-h * 0.68, LIFT - 0.012, 'rut', 1], [-h * 0.5, LIFT - 0.01, 'rut', 1], [-h * 0.34, LIFT + S.crown * 0.6, 'road', 1]);
      if (S.mid) out.push([-h * 0.12, LIFT + S.crown, 'midgrass', 1], [h * 0.12, LIFT + S.crown, 'midgrass', 1]); else out.push([0, LIFT + S.crown, 'crown', 1]);
      const half = out.length - (S.mid ? 2 : 1);
      for (let i = half - 1; i >= 0; i--) { const p = out[i]; out.push([-p[0], p[1], p[2], p[3]]); }
      return out;
    }
    const tmp = new T3.Color();
    function shade(kind, base, x, y, s, town) {
      const n = (0.86 + 0.24 * vn2(x / 6, y / 6)) * (0.96 + 0.08 * hash(x * 3.1 + y * 7.7)), c = tmp.copy(base);
      switch (kind) {
        case 'ditch': return c.copy(DC);
        case 'grass': return c.copy(GG);
        case 'worn': return c.copy(base).lerp(GW, 0.7 + 0.25 * vn(s / 5)).multiplyScalar(0.88);
        case 'edge': return c.multiplyScalar(0.88 * n).lerp(GW, 0.12);
        case 'rut': return c.multiplyScalar(0.7 * n);
        case 'mid': return c.multiplyScalar(0.9 * n).lerp(GW, 0.25 * vn(s / 7));
        case 'midgrass': return c.copy(GW).multiplyScalar(0.92 + 0.15 * vn(s / 3));
        case 'crown': return c.multiplyScalar(1.07 * n);
        default: return c.multiplyScalar(n);
      }
    }
    function strip(ln, a, b, fadeA, fadeB) {                                     // rows a..b of a line
      const S = ln.S, P = ln.P, h = S.w / 2, n = b - a + 1; if (n < 2) return;
      // heading, curvature (over 3 m either side) and the cumulated length
      const T = [], K = [], Sx = [0];
      for (let i = a; i <= b; i++) { const q = P[Math.min(P.length - 1, i + 1)], r = P[Math.max(0, i - 1)], dx = q[0] - r[0], dy = q[1] - r[1], d = Math.hypot(dx, dy) || 1; T.push([dx / d, dy / d]); }
      for (let i = a; i <= b; i++) { const i0 = Math.max(0, i - 3), i1 = Math.min(P.length - 1, i + 3); if (i1 - i0 < 2) { K.push(0); continue; }
        const h0 = Math.atan2(P[i0 + 1][1] - P[i0][1], P[i0 + 1][0] - P[i0][0]), h1 = Math.atan2(P[i1][1] - P[i1 - 1][1], P[i1][0] - P[i1 - 1][0]); let dh = h1 - h0; while (dh > Math.PI) dh -= 2 * Math.PI; while (dh < -Math.PI) dh += 2 * Math.PI; K.push(dh / (i1 - i0)); }
      for (let i = a + 1; i <= b; i++) Sx.push(Sx[Sx.length - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
      const len = Sx[n - 1], seed = (P[a][0] * 0.37 + P[a][1] * 0.11);
      // keep a row every metre in the bends, every 2 m on the straights (the ground's facets are 4.6 m)
      const keep = []; let lastK = -9, accH = 0;
      for (let k = 0; k < n; k++) { accH += Math.abs(K[k]); if (k === 0 || k === n - 1 || Sx[k] - Sx[lastK] >= 2 || accH > 0.035 || k < 6 || k > n - 7) { keep.push(k); lastK = k; accH = 0; } }
      let prev = null;
      for (const k of keep) {
        const i = a + k, [x, y] = P[i], [tx, ty] = T[k], nx = -ty, ny = tx, s = Sx[k];
        const town = S === SPEC.path ? 0 : townK(x, y), prof = profile(S, town > 0.5);
        // the ends: a free end fades over 7 m (and narrows); an end at a junction flares open over 7 m
        const dA = s, dB = len - s;
        let alpha = 1, flare = 0;
        if (fadeA === 'fade') alpha *= smooth01(dA / 7); if (fadeB === 'fade') alpha *= smooth01(dB / 7);
        if (fadeA === 'water') alpha *= smooth01(dA / 2.2); if (fadeB === 'water') alpha *= smooth01(dB / 2.2);
        const fl = S === SPEC.path ? 1.1 : 2.2;
        if (fadeA === 'mouth') flare = Math.max(flare, fl * Math.pow(1 - Math.min(1, dA / 8), 2)); if (fadeB === 'mouth') flare = Math.max(flare, fl * Math.pow(1 - Math.min(1, dB / 8), 2));
        const narrow = 0.7 + 0.3 * alpha;
        // the inside of a bend is widened (w² / 2R, eased), the edges wobble a little
        const kap = K[k], inner = Math.min(0.9, (S.w * S.w / 2) * Math.abs(kap) * 0.6), sideIn = Math.sign(kap);
        const wobL = (vn(seed + s / 4.3) - 0.5) * 0.35 * (S === SPEC.path ? 0.6 : 1), wobR = (vn(seed + 50 + s / 3.7) - 0.5) * 0.35 * (S === SPEC.path ? 0.6 : 1);
        const wear = vn(seed * 0.7 + s / 13), base = (town > 0 ? earth(x, y).clone().lerp(MC, town) : earth(x, y)).multiplyScalar(wear < 0.3 ? 0.84 + wear * 0.5 : wear > 0.75 ? 1 + (wear - 0.75) * 0.3 : 1);
        // grass over the less used tracks and paths, in patches
        const grassy = S === SPEC.path ? 0.35 * smooth01((vn(seed + s / 11) - 0.45) * 3) : 0;
        // near a junction the verges and the ditch give way to the road (a side road's mouth is not cut by them)
        let jk = 0; for (const j of junctions) { const d = Math.hypot(j.x - x, j.y - y); if (d < j.r + 9) jk = Math.max(jk, smooth01((j.r + 9 - d) / 7)); }
        const c = chunk(x, y), row = c.P.length / 3;
        for (const [o0, lift, kind0, al0] of prof) {
          let kind = kind0, al = al0;
          if (jk > 0 && (kind === 'ditch' || kind === 'grass')) al *= 1 - jk;
          if (jk > 0.5 && kind === 'worn') { kind = 'edge'; al = 1; }
          const side = Math.sign(o0); let o = o0 * narrow;
          if (Math.abs(o0) > h * 0.9) o += side * (side > 0 ? wobL : wobR) + side * flare;
          if (side === sideIn && o0 !== 0) o += side * inner * Math.min(1, Math.abs(o0) / h);
          const vx = x + nx * o, vy = y + ny * o;
          c.P.push(vx, H(vx, vy) + lift, vy);
          const cc = shade(kind, base, vx, vy, s, town); if (grassy && kind !== 'grass') cc.lerp(GW, grassy);
          c.C.push(cc.r, cc.g, cc.b); c.A.push(al * alpha * (grassy && al === 1 ? 1 - grassy * 0.4 : 1));
        }
        const m = prof.length;
        if (prev && prev.c === c && prev.m === m) { for (let j = 0; j < m - 1; j++) { const p0 = prev.row + j, p1 = row + j; c.I.push(p0, p0 + 1, p1, p0 + 1, p1 + 1, p1); } nTri += 2 * (m - 1); }
        else if (prev) {                                                         // a new chunk (or a new cross-section): the previous row again here
          const pc = prev.c, r0 = c.P.length / 3, mm = Math.min(m, prev.m);
          for (let j = 0; j < prev.m; j++) { c.P.push(pc.P[(prev.row + j) * 3], pc.P[(prev.row + j) * 3 + 1], pc.P[(prev.row + j) * 3 + 2]); c.C.push(pc.C[(prev.row + j) * 3], pc.C[(prev.row + j) * 3 + 1], pc.C[(prev.row + j) * 3 + 2]); c.A.push(pc.A[prev.row + j]); }
          if (prev.m === m) for (let j = 0; j < mm - 1; j++) { const p0 = r0 + j, p1 = row + j; c.I.push(p0, p0 + 1, p1, p0 + 1, p1 + 1, p1); }
          else { const map = j => Math.round(j * (prev.m - 1) / (m - 1)); for (let j = 0; j < m - 1; j++) { const p0 = r0 + map(j), p0b = r0 + map(j + 1), p1 = row + j; c.I.push(p0, p1 + 1, p1); if (p0b !== p0) c.I.push(p0, p0b, p1 + 1); } }
        }
        prev = { c, row, m };
        ln.rows.push({ x, y, nx, ny, s, town, hw: h, i });
      }
    }
    for (const ln of lines.slice().reverse()) {                               // the narrow roads first: the wider is drawn over their mouths
      ln.rows = [];
      // runs between the waters
      const P = ln.P, runs = []; let st = -1;
      for (let i = 0; i < P.length; i++) { const w = wet(P[i][0], P[i][1]); if (!w && st < 0) st = i; if ((w || i === P.length - 1) && st >= 0) { runs.push([st, w ? i - 1 : i, st > 0, w]); st = -1; } }
      for (const [a, b, wa, wb] of runs) {
        const fa = wa ? 'water' : a === 0 ? (ln.ends[0] ? 'mouth' : 'fade') : 'water', fb = wb ? 'water' : b === P.length - 1 ? (ln.ends[1] ? 'mouth' : 'fade') : 'water';
        strip(ln, a, b, fa, fb);
      }
    }
    // the wheel-worn patches at the junctions: a darker disc fading out
    for (const j of junctions) {
      if (wet(j.x, j.y)) continue;
      const c = chunk(j.x, j.y), base = earth(j.x, j.y), r0 = c.P.length / 3, N = 14;
      c.P.push(j.x, H(j.x, j.y) + LIFT + 0.02, j.y); const cc = tmp.copy(base).multiplyScalar(0.86); c.C.push(cc.r, cc.g, cc.b); c.A.push(0.55);
      for (let k = 0; k < N; k++) { const a = k / N * Math.PI * 2, r = j.r * (0.85 + 0.3 * hash(j.x + k)), x = j.x + Math.cos(a) * r, y = j.y + Math.sin(a) * r; c.P.push(x, H(x, y) + LIFT, y); c.C.push(cc.r, cc.g, cc.b); c.A.push(0); }
      for (let k = 0; k < N; k++) c.I.push(r0, r0 + 1 + (k + 1) % N, r0 + 1 + k);
    }

    const tStrip = performance.now();
    // 3. the finishes: setts in the towns, edge stones, puddles, milestones
    const R = KIT.seeded(911);
    const OCT = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], OF = [[0, 2, 4], [4, 2, 1], [1, 2, 5], [5, 2, 0], [4, 3, 0], [1, 3, 4], [5, 3, 1], [0, 3, 5]];
    function stone(c, x, y, sx, sy, sz, rot, colr, sink) {                     // a squashed octahedron (flat shaded), its corners jittered
      const g = H(x, y), cs = Math.cos(rot), sn = Math.sin(rot), o = c.sP.length / 3;
      for (const [a, b, d] of OCT) { const px = a * sx * (0.8 + R() * 0.4), pz = d * sz * (0.8 + R() * 0.4), py = b * sy * (b < 0 ? 0.3 : 1), k = b > 0 ? 1.08 : b < 0 ? 0.7 : 0.92;
        c.sP.push(x + px * cs - pz * sn, g + py - sink, y + px * sn + pz * cs); c.sC.push(colr.r * k, colr.g * k, colr.b * k); }
      for (const f of OF) c.sI.push(o + f[0], o + f[2], o + f[1]);
      nStone++;
    }
    function quad(c, pts, colr) {                                               // a flat quad, two triangles
      const o = c.sP.length / 3; for (const p of pts) { c.sP.push(p[0], p[1], p[2]); c.sC.push(colr.r, colr.g, colr.b); }
      c.sI.push(o, o + 2, o + 1, o, o + 3, o + 2);
    }
    const grey = [col('#a7a39b'), col('#b9b2a4'), col('#8f8b85'), col('#c4bba9')];
    const pudC = col('#6e7d86'), pudRim = col('#4f4636'), mileC = col('#d2c9b4'), mileTop = col('#c2b8a2');
    const puddles = [];
    for (const ln of lines) {
      const S = ln.S, rows = ln.rows; if (S === SPEC.path) continue;
      let nextStone = 3 + R() * 6, nextSett = 0, nextPud = 20 + R() * 40;
      const mph = hash(ln.P[0][0] + ln.P[0][1]) * 1000; let nextMile = S === SPEC.main ? mph : 1e9;
      for (let k = 0; k < rows.length; k++) {
        const r = rows[k], c = chunk(r.x, r.y), tx = r.ny, ty = -r.nx;   // (tx, ty): along the road
        if (r.town > 0.5) {
          // setts: rows 0.55 m long of stones 0.6 m wide, staggered, a little proud of the mortar, between this row
          // and the one before (no kerbs: the village streets of the 1790s had none)
          const q = k ? rows[k - 1] : r, span = r.s - q.s;
          while (nextSett <= r.s) {
            const f = span > 1e-6 ? (nextSett - q.s) / span : 1, bx = q.x + (r.x - q.x) * f, by = q.y + (r.y - q.y) * f;
            const ri = Math.round(nextSett / 0.55), off = (ri % 2) * 0.3, hl = 0.24, lw = r.hw - 0.12;
            for (let v = -lw + off; v < lw - 0.3; v += 0.6) {
              const cx = bx + r.nx * (v + 0.3), cy = by + r.ny * (v + 0.3), hw = 0.26 + (R() - 0.5) * 0.04;
              const y0 = LIFT + 0.014 + SPEC.main.crown * Math.max(0, 1 - Math.pow((v + 0.3) / r.hw, 2)) + R() * 0.012, sc = SC[Math.floor(R() * SC.length)];
              const pts = [[-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw]].map(([a, b]) => { const px = cx + tx * a + r.nx * b, py = cy + ty * a + r.ny * b; return [px, H(px, py) + y0, py]; });
              quad(c, pts, tmp.copy(sc).multiplyScalar(0.9 + R() * 0.18)); nSett++;
            }
            nextSett += 0.55;
          }
          continue;
        }
        nextSett = r.s;
        if (k > 0) {                                                             // gravel: a few pebbles on the carriageway, one to 9 m² or so
          const q = rows[k - 1], area = (r.s - q.s) * r.hw * 2;
          for (let n = Math.floor(area / 9 + R()); n > 0; n--) { const f = R(), v = (R() * 2 - 1) * r.hw * 0.9, px = q.x + (r.x - q.x) * f + r.nx * v, py = q.y + (r.y - q.y) * f + r.ny * v, sz = 0.035 + R() * 0.06;
            stone(c, px, py, sz * 1.2, sz * 0.6, sz, R() * 6.28, grey[Math.floor(R() * grey.length)], -LIFT + 0.01); nPeb++; }
        }
        if (r.s >= nextStone) {                                                  // edge stones, in twos and threes
          const sd = R() < 0.5 ? -1 : 1, o = sd * (r.hw + 0.15 + R() * 0.45);
          for (let q = 1 + Math.floor(R() * 3); q > 0; q--) { const u = (R() - 0.5) * 1.2, px = r.x + r.nx * (o + (R() - 0.5) * 0.3) + tx * u, py = r.y + r.ny * (o + (R() - 0.5) * 0.3) + ty * u, s = 0.1 + R() * 0.16;
            stone(c, px, py, s * 1.3, s * 0.7, s, R() * 6.28, grey[Math.floor(R() * grey.length)], 0.03); }
          nextStone = r.s + 4 + R() * 9;
        }
        if (r.s >= nextMile && k > 3 && k < rows.length - 3) {                     // a milestone on the verge, facing the road
          const o = r.hw + 0.75, px = r.x + r.nx * o, py = r.y + r.ny * o, g = H(px, py), rot = Math.atan2(r.ny, r.nx);
          const parts = [KIT.piece(KIT.box(0.34, 0.62, 0.22), '#d2c9b4', 0, 0.28, 0), KIT.piece(new T3.CylinderGeometry(0.17, 0.17, 0.22, 8, 1, false, 0, Math.PI), '#c2b8a2', 0, 0.59, 0, Math.PI / 2, 0, 0),
            KIT.piece(KIT.box(0.46, 0.1, 0.32), '#a79f8f', 0, 0.02, 0)];
          for (const p of parts) { p.rotateY(-rot + Math.PI / 2); p.translate(px, g, py); const a = p.attributes, o = c.sP.length / 3; c.sP.push(...a.position.array); c.sC.push(...a.color.array); for (let q = 0; q < a.position.count; q += 3) c.sI.push(o + q, o + q + 1, o + q + 2); }
          nMile++; nextMile += 1000;
        }
        // puddles: in the ruts where the road dips (the ground lower than 6 m either way), and now and then elsewhere
        if (r.s >= nextPud && k > 6 && k < rows.length - 6) {
          const a = rows[k - 6], b = rows[k + 6], hc = H(r.x, r.y), dip = hc - (H(a.x, a.y) + H(b.x, b.y)) / 2;
          if (dip < -0.02 || R() < (rain ? 0.5 : 0.15)) { puddles.push({ r, sd: R() < 0.5 ? -1 : 1, big: dip < -0.05 || rain }); nextPud = r.s + 10 + R() * (rain ? 25 : 60); }
          else nextPud = r.s + 6;
        }
      }
    }
    const pud = new Map();                                                       // the puddles: a mesh of their own (a wet, glossy material)
    for (const p of puddles) {
      const { r, sd } = p, o = sd * r.hw * 0.62, cx = r.x + r.nx * o, cy = r.y + r.ny * o, tx = r.ny, ty = -r.nx, Lh = (p.big ? 1.1 : 0.6) + R() * 0.9, Wh = (p.big ? 0.45 : 0.3) + R() * 0.2, N = 9;
      const key = Math.floor(cx / CHUNK) * 4096 + Math.floor(cy / CHUNK); let q = pud.get(key); if (!q) pud.set(key, q = { P: [], C: [] });
      const ring = []; for (let k = 0; k < N; k++) { const a = k / N * Math.PI * 2, f = 0.75 + 0.35 * R(), u = Math.cos(a) * Lh * f, v = Math.sin(a) * Wh * f, x = cx + tx * u + r.nx * v, y = cy + ty * u + r.ny * v; ring.push([x, y]); }
      const hs = ring.map(([x, y]) => H(x, y)), lo = Math.min(...hs), hi = Math.max(...hs); if (hi - lo > 0.07) continue;   // only where the ground is nearly level
      const hc = (lo + hi) / 2 + LIFT + 0.004;                                   // a level sheet of water
      const out = ring.map(([x, y]) => [cx + (x - cx) * 1.25, cy + (y - cy) * 1.25]);   // a rim of wet mud round the water
      for (let k = 0; k < N; k++) { const A = ring[k], B = ring[(k + 1) % N], A2 = out[k], B2 = out[(k + 1) % N];
        for (const pt of [[cx, cy], B, A]) { q.P.push(pt[0], hc, pt[1]); const e = pt === A || pt === B ? tmp.copy(pudC).lerp(pudRim, 0.25) : pudC; q.C.push(e.r, e.g, e.b); }
        for (const pt of [A, B, B2, A, B2, A2]) { q.P.push(pt[0], pt === A || pt === B ? hc : hc - 0.012, pt[1]); q.C.push(pudRim.r, pudRim.g, pudRim.b); } }
      nPud++;
    }

    // 4. the meshes
    const tFin = performance.now();
    const group = new T3.Group(); group.name = 'roads3d';
    const RMAT = new T3.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    RMAT.opacityNode = THREE.TSL.attribute('ralpha', 'float');
    const SMAT = KIT.MAT.clone(); SMAT.side = T3.DoubleSide;
    const PMAT = new T3.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    let nVert = 0;
    for (const c of chunks.values()) {
      if (c.I.length) {
        const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(c.P, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(c.C, 3)); g.setAttribute('ralpha', new T3.Float32BufferAttribute(c.A, 1));
        g.setIndex(c.P.length / 3 > 65535 ? new T3.Uint32BufferAttribute(c.I, 1) : new T3.Uint16BufferAttribute(c.I, 1)); g.computeVertexNormals(); g.computeBoundingSphere();
        const m = new T3.Mesh(g, RMAT); m.receiveShadow = true; m.renderOrder = 2; group.add(m); nVert += c.P.length / 3;
      }
      if (c.sP.length) {
        const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(c.sP, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(c.sC, 3));
        g.setIndex(c.sP.length / 3 > 65535 ? new T3.Uint32BufferAttribute(c.sI, 1) : new T3.Uint16BufferAttribute(c.sI, 1)); g.computeVertexNormals(); g.computeBoundingSphere(); const m = new T3.Mesh(g, SMAT); m.receiveShadow = true; group.add(m); nVert += c.sP.length / 3;
      }
    }
    for (const q of pud.values()) {
      const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(q.P, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(q.C, 3)); g.computeVertexNormals(); g.computeBoundingSphere();
      const m = new T3.Mesh(g, PMAT); m.receiveShadow = true; m.renderOrder = 2; group.add(m);
    }
    root.add(group);
    last = { ms: Math.round(performance.now() - t0), msLine: Math.round(tLine0 - t0), msGround: Math.round(tLine - tLine0), msStrip: Math.round(tStrip - tLine), msFinish: Math.round(tFin - tStrip), lines: lines.length, chunks: group.children.length, verts: nVert, tris: nTri, stones: nStone, pebbles: nPeb, setts: nSett, puddles: nPud, milestones: nMile, junctions: junctions.length, group, lines_: lines, raw };
    console.info('roads3d: ' + lines.length + ' lines, ' + group.children.length + ' meshes, ' + nVert + ' vertices, ' + last.ms + ' ms');
  }

  // the painted underlayer (web3d.js paintGround, open world only): the carriageway in a plain earth colour, so that
  // the minimap and the far ground show the roads and the tufts keep off them; the 3D ribbon covers it
  function paint(g, L, items) {
    g.save(); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#a8977a';
    for (const ln of baseLines(L, items)) {                                    // (a free end stops 8 m short: the ribbon fades out there)
      const P = ln.P.slice(ln.ends[0] ? 0 : 8, ln.ends[1] ? ln.P.length : -8); if (P.length < 2) continue;
      g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
      g.lineWidth = Math.max(0.7, ln.S.w - 0.5); g.stroke();
    }
    g.restore(); return true;
  }

  const prev = KIT.build;
  KIT.build = function (L, items, root) {
    if (L && L.world) { try { build(L, items, root); } catch (e) { console.warn('roads3d:', e); } }
    if (prev) return prev.apply(this, arguments);
  };
  // the check: how far the drawn line strays from the line the column walks (DRILL.roadPath), worst first
  function deviation(n = 8) {
    const out = []; if (!last || !window.DRILL) return out;
    for (const r of last.raw) {
      const G = DRILL.roadPath(r.pts).pts;
      for (let i = 0; i < G.length; i += 3) { let d = 1e9; for (const ln of last.lines_) for (let j = 1; j < ln.P.length; j++) { const a = ln.P[j - 1]; if (Math.abs(a[0] - G[i][0]) > 12 || Math.abs(a[1] - G[i][1]) > 12) continue; d = Math.min(d, segD(G[i][0], G[i][1], a, ln.P[j])); }
        if (d < 1e9) out.push({ d: +d.toFixed(2), x: Math.round(G[i][0]), y: Math.round(G[i][1]), kind: r.kind }); }
    }
    out.sort((a, b) => b.d - a.d); const top = []; for (const o of out) { if (top.length >= n) break; if (!top.some(t => Math.hypot(t.x - o.x, t.y - o.y) < 30)) top.push(o); }
    const all = out.map(o => o.d).sort((a, b) => a - b); return { p50: all[all.length >> 1], p95: all[Math.floor(all.length * 0.95)], top };
  }
  window.V3D_ROADS = { SPEC, paint, build, spline, relax, resample, deviation, get stats() { return last; } };
})();
