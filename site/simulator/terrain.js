// 9e Simulator · web3d prototype: the ground and its relief (art direction v4, 9 December 2026), view only.
//
// The brief (docs/ART_DIRECTION_V4.md, «Ground and relief»): a faceted ground of smaller, varied facets with gentle
// colour variation; real fields (furrows, stubble, parcels of different crops, kitchen gardens, vineyards, pastures);
// grass, bracken and flowers in groups; real relief in the Ardennes that keeps every road, town and stop walkable; far
// hills on the horizon. The recipes are in .claude/skills/lowpoly-terrain/SKILL.md. Nothing here touches the web game:
// the 2D simulation stays on its flat plane and the men are drawn at the height hgt() gives.
//
// window.V3D_RELIEF
//   bake(L, items, base)   the open world's height field, baked once per level on a 4 m grid: the relief of before
//                          (base, web3d.js hgt without the bake) plus the Ardennes' ridges, valleys and escarpments,
//                          then flattened under the towns, stops, houses and fortresses (plateaus) and along the roads
//                          and rivers (a profile smoothed along the way, its grade held under ROAD_GRADE, blended into
//                          the land beside it as cuttings and embankments). Returns { at(x, z), flat(x, z), rock(x, z),
//                          slope(x, z), stats }; web3d.js's hgt() reads at() first.
//   paint(g, rc, ppm)      paints bare rock and scree on the steep ground (paintGround, after the fields)
//   fine(geo, hgt, o)      a near ground tile cut into four facets each (2.3 m), its new points following hgt() and a
//                          few centimetres of jitter, except on the tile's border and under the roads (o.flat)
//   tint(x, z, r)          a facet's colour (a gentle warm/cool and light/dark variation by patch and by facet)
//   farHills(T3)           the layered silhouettes on the horizon: { group, update(camera, fog, groundY) }
//   outcrops(...)          rock faces and boulders on the steepest ground (instanced, one draw call)
// window.V3D_FIELDS
//   look(it)               the look of a field (plough, stubble, wheat, rye, green, flax, fallow, garden, vineyard,
//                          pasture), chosen once from its crop, its region, its place and its slope
//   paint(g, it, L, ppm)   paints a field by its look (furrows along its long side, rows, stubble, cabbages...)
//   dress(c)               the 3D dressing of the fields near the camera: vines on stakes, garden rows, stooks
//   patch(x, y, s)         a patchiness field (0..1) that gathers the tufts, bracken and flowers into groups
(() => {
  // ---------- noise ----------
  const hs = (i, j, s) => { let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s | 0, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  function vn(x, y, s) {
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = hs(i, j, s), b = hs(i + 1, j, s), c = hs(i, j + 1, s), d = hs(i + 1, j + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, s, o = 4) { let t = 0, a = 0.5, f = 1, n = 0; for (let k = 0; k < o; k++) { t += a * vn(x * f, y * f, s + k * 17); n += a; a *= 0.5; f *= 2.03; } return t / n; }
  function ridged(x, y, s, o = 4) { let t = 0, a = 0.5, f = 1, n = 0; for (let k = 0; k < o; k++) { const r = 1 - Math.abs(2 * vn(x * f, y * f, s + k * 31) - 1); t += a * r * r; n += a; a *= 0.5; f *= 2.1; } return t / n; }
  const sst = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const segD = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy, k = q ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / q)) : 0; return Math.hypot(x - a[0] - k * dx, y - a[1] - k * dy); };
  const inPoly = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const ptsOf = l => l.map(p => Array.isArray(p) ? p : [p.x, p.y]);

  // ---------- 1. the baked relief of the open world ----------
  const CELL = 4, PADB = 130;                          // 4 m cells over the map and its margin
  const ROAD_GRADE = 0.07;                             // the steepest a road may climb (7 %)
  const ROAD_FALL = 22, RIVER_FALL = 18;               // metres over which a road's or a river's bed blends into the land
  let BK = null;                                       // the current bake

  // the distance (in metres) to the nearest seed, by a two-pass chamfer transform over the grid
  function chamfer(nx, ny, D) {
    const a = CELL, b = CELL * Math.SQRT2;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; let d = D[k];
      if (i > 0) d = Math.min(d, D[k - 1] + a); if (j > 0) { d = Math.min(d, D[k - nx] + a); if (i > 0) d = Math.min(d, D[k - nx - 1] + b); if (i < nx - 1) d = Math.min(d, D[k - nx + 1] + b); } D[k] = d; }
    for (let j = ny - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) { const k = j * nx + i; let d = D[k];
      if (i < nx - 1) d = Math.min(d, D[k + 1] + a); if (j < ny - 1) { d = Math.min(d, D[k + nx] + a); if (i < nx - 1) d = Math.min(d, D[k + nx + 1] + b); if (i > 0) d = Math.min(d, D[k + nx - 1] + b); } D[k] = d; }
  }
  // a line resampled every step metres (with the smoothing of the map's roads when asked)
  function resample(pts, step) {
    const out = [];
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / step));
      for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
    if (pts.length) out.push(pts[pts.length - 1].slice(0, 2));
    return out;
  }
  // a profile along a line: smoothed (three box passes of r samples) and its grade held under g per sample
  // pin (optional): the samples that must keep their height (inside a town or at a stop); the rest keep within the
  // grade of them where they can
  function profile(h, r, g, pin) {
    const n = h.length; let a = Float64Array.from(h), b = new Float64Array(n);
    for (let pass = 0; pass < 3; pass++) {
      let s = 0, c = 0; for (let i = 0; i < Math.min(n, r); i++) { s += a[i]; c++; }
      for (let i = 0; i < n; i++) { if (i + r < n) { s += a[i + r]; c++; } if (i - r - 1 >= 0) { s -= a[i - r - 1]; c--; } b[i] = s / c; }
      [a, b] = [b, a];
    }
    if (pin) {                                                   // the band the pinned samples allow, then the pins themselves
      const lo = new Float64Array(n).fill(-1e9), up = new Float64Array(n).fill(1e9);
      for (let i = 0; i < n; i++) { if (pin[i]) lo[i] = up[i] = h[i]; else if (i) { lo[i] = lo[i - 1] - g; up[i] = up[i - 1] + g; } }
      for (let i = n - 2; i >= 0; i--) if (!pin[i]) { lo[i] = Math.max(lo[i], lo[i + 1] - g); up[i] = Math.min(up[i], up[i + 1] + g); }
      for (let i = 0; i < n; i++) a[i] = lo[i] > up[i] ? (lo[i] + up[i]) / 2 : Math.max(lo[i], Math.min(up[i], a[i]));
    }
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 1; i < n; i++) if (!(pin && pin[i])) a[i] = Math.max(a[i - 1] - g, Math.min(a[i - 1] + g, a[i]));
      for (let i = n - 2; i >= 0; i--) if (!(pin && pin[i])) a[i] = Math.max(a[i + 1] - g, Math.min(a[i + 1] + g, a[i]));
    }
    return a;
  }

  function bake(L, items, base) {
    const t0 = performance.now(), W = L.w, H = L.h, x0 = -PADB, z0 = -PADB, nx = Math.ceil((W + 2 * PADB) / CELL) + 1, nz = Math.ceil((H + 2 * PADB) / CELL) + 1, N = nx * nz;
    const D = window.WALK_OPEN && WALK_OPEN[L.walk || 'mon1'] || {}, BIO = window.V3D_BIOMES && V3D_BIOMES.active() ? V3D_BIOMES : null;
    const X = i => x0 + i * CELL, Z = j => z0 + j * CELL;
    const roads = [], rivers = [];
    for (const it of items) {
      if (it._k === 'road') { const [pts, o = {}] = it._a, w = o.width || { main: 5, lane: 3.5, track: 3, path: 1 }[o.kind || 'lane'] || 3;
        roads.push({ pts: resample(o.smooth === false || !window.MapKit ? pts : MapKit.smooth(pts), 2), w }); }
      else if (it._k === 'river' && it.line) rivers.push({ pts: resample(ptsOf(it.line), 2), w: it.width || 4 });
    }
    // the plateaus: towns and stops of the walks, houses, fortresses, ponds ([x, y, core radius, blend])
    const flats = [];
    for (const p of D.places || []) flats.push([p.x, p.y, (p.r || 20) + 6, p.blend || (p.k === 'town' ? 34 : 24)]);   // p.blend: a wider rim (the depot's lessons)
    for (const p of D.pois || []) flats.push([p.x, p.y, 7, 14]);
    const houses = [];
    for (const it of items) {
      if (it._k === 'building' && it._a[0]) { const b = it._a[0]; houses.push([b.x, b.y, Math.max(b.w || 6, b.h || 6) * 0.6 + 3, 10]); }
      else if (it._k === 'pond' && it._a && it._a[0]) { const P = it._a[0]; let cx = 0, cy = 0; for (const [x, y] of P) { cx += x; cy += y; } cx /= P.length; cy /= P.length; let r = 0; for (const [x, y] of P) r = Math.max(r, Math.hypot(x - cx, y - cy)); flats.push([cx, cy, r + 3, 14]); }
    }
    for (const t of (window.WORLD_LAYOUT && WORLD_LAYOUT.TOWNS) || []) if (t.fort) flats.push([t.x, t.y, t.fort + 52, 30]);
    const pins = flats.slice(0, (D.places || []).length + (D.pois || []).length);   // a road keeps the level of the towns and stops it passes
    const nHouse = houses.length; flats.push(...houses);
    const BLK = (D.blocks || []).map(b => ({ box: b.box, k: b.id === 'w8' ? 0.85 : 0.3 }));
    // distances (in metres) to the roads and to the plateaus, for the amplitude of the new relief
    const dR = new Float32Array(N).fill(1e9), dT = new Float32Array(N).fill(1e9);
    const seedLine = (P, A) => { for (const [x, y] of P) { const i = Math.round((x - x0) / CELL), j = Math.round((y - z0) / CELL); if (i >= 0 && j >= 0 && i < nx && j < nz) A[j * nx + i] = 0; } };
    for (const r of roads) seedLine(r.pts, dR);
    for (const r of rivers) seedLine(r.pts, dR);
    for (const [x, y, r] of flats) { const R = Math.ceil(r / CELL); const ci = Math.round((x - x0) / CELL), cj = Math.round((y - z0) / CELL);
      for (let j = cj - R; j <= cj + R; j++) for (let i = ci - R; i <= ci + R; i++) if (i >= 0 && j >= 0 && i < nx && j < nz && Math.hypot(X(i) - x, Z(j) - y) <= r) dT[j * nx + i] = 0; }
    chamfer(nx, nz, dR); chamfer(nx, nz, dT);
    // the escarpments: in the larger woods of the Ardennes, a wandering step across the wood (the woods are closed to
    // the column, so no one walks over a cliff); faded out within 8 to 22 m of the wood's edge
    const cliffs = [];
    if (BIO) for (const it of items) {
      if (it._k !== 'wood' || !Array.isArray(it._a[0])) continue;
      const P = it._a[0]; let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9, cx = 0, cy = 0;
      for (const [x, y] of P) { bx0 = Math.min(bx0, x); by0 = Math.min(by0, y); bx1 = Math.max(bx1, x); by1 = Math.max(by1, y); cx += x; cy += y; } cx /= P.length; cy /= P.length;
      if (bx1 - bx0 < 70 || by1 - by0 < 55 || BIO.weight(cx, cy, 'ardennes') < 0.45) continue;
      const a = hs(Math.round(cx), Math.round(cy), 5) * Math.PI, hc = 7 + hs(Math.round(cx), 3, Math.round(cy)) * 6;
      cliffs.push({ P, bb: [bx0, by0, bx1, by1], cx, cy, nxv: Math.cos(a), nyv: Math.sin(a), hc, s: Math.round(cx * 3 + cy) });
    }
    const cliffAt = (x, y) => {
      let h = 0;
      for (const c of cliffs) {
        if (x < c.bb[0] || y < c.bb[1] || x > c.bb[2] || y > c.bb[3] || !inPoly(x, y, c.P)) continue;
        let e = 1e9; for (let i = 0, j = c.P.length - 1; i < c.P.length; j = i++) e = Math.min(e, segD(x, y, c.P[j], c.P[i]));
        const s = (x - c.cx) * c.nxv + (y - c.cy) * c.nyv + (vn(((x - c.cx) * -c.nyv + (y - c.cy) * c.nxv) / 26, 0.5, c.s) - 0.5) * 22;
        h += c.hc * (sst(-3.2, 3.2, s) - 0.5) * sst(8, 24, e);
      }
      return h;
    };
    // the land: the relief of before, and the new relief by region and by its distance from the ways and the towns
    const H0 = new Float32Array(N);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = X(i), z = Z(j), k = j * nx + i, hb = base(x, z);
      const ar = BIO ? BIO.weight(Math.max(0, Math.min(W, x)), Math.max(0, Math.min(H, z)), 'ardennes') : 0, a = ar * ar * (3 - 2 * ar);
      let blk = 1; for (const b of BLK) if (x > b.box[0] - 30 && z > b.box[1] - 30 && x < b.box[2] + 30 && z < b.box[3] + 30) blk = Math.min(blk, b.k);
      const amp = (0.55 + 0.45 * sst(12, 110, dR[k])) * sst(4, 60, dT[k]) * blk;
      // the Ardennes: long wooded ridges (ridged noise) over rounded hills and deep valleys; elsewhere a gentle swell
      const ard = a ? a * (26 * ridged(x / 280, z / 280, 11) + 9 * fbm(x / 95, z / 95, 23, 3) - 13) : 0;
      const soft = (1 - a) * 2.4 * (fbm(x / 150, z / 150, 37, 3) - 0.5);
      H0[k] = hb + (ard + soft) * amp + (BIO && cliffs.length && a > 0.3 ? cliffAt(x, z) * a : 0);
    }
    const at0 = (A, x, z) => { const u = Math.max(0, Math.min(nx - 1.001, (x - x0) / CELL)), v = Math.max(0, Math.min(nz - 1.001, (z - z0) / CELL)), i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, k = j * nx + i;
      return (A[k] * (1 - fu) + A[k + 1] * fu) * (1 - fv) + (A[k + nx] * (1 - fu) + A[k + nx + 1] * fu) * fv; };
    // the plateaus: the mean height of each, weighted in, the strongest wins where two meet
    // in two rounds: the towns, stops, fortresses and ponds; then the houses, on the towns' level
    let H1 = Float32Array.from(H0); const wT = new Float32Array(N), sT = new Float32Array(N), hT = new Float32Array(N);
    const nPrim = flats.length - nHouse;
    const plateau = (list, HS) => { sT.fill(0); hT.fill(0); const wr = new Float32Array(N);
    for (const [x, y, r, b] of list) {
      let m = 0, c = 0; for (let q = 0; q < 9; q++) { const a = q * 0.785, d = q ? r * 0.6 : 0; m += at0(HS, x + Math.cos(a) * d, y + Math.sin(a) * d); c++; } m /= c;
      const R = Math.ceil((r + b) / CELL), ci = Math.round((x - x0) / CELL), cj = Math.round((y - z0) / CELL);
      for (let j = cj - R; j <= cj + R; j++) for (let i = ci - R; i <= ci + R; i++) {
        if (i < 0 || j < 0 || i >= nx || j >= nz) continue;
        const d = Math.hypot(X(i) - x, Z(j) - y), w = d <= r ? 1 : 1 - sst(0, b, d - r); if (w <= 0) continue;
        const k = j * nx + i; sT[k] += w * w; hT[k] += w * w * m; wr[k] = Math.max(wr[k], w); wT[k] = Math.max(wT[k], w);
      }
    }
    const out = Float32Array.from(HS); for (let k = 0; k < N; k++) if (wr[k] > 0) out[k] = HS[k] + (hT[k] / sT[k] - HS[k]) * wr[k];
    return out; };
    H1 = plateau(flats.slice(0, nPrim), H0); H1 = plateau(flats.slice(nPrim), H1);
    // the ways: a profile along each road and river, stamped as a flat bed blended into the land beside it
    const wR = new Float32Array(N), sR = new Float32Array(N), hR = new Float32Array(N);
    let worst = 0;
    const stamp = (P, prof, core, fall) => {
      const R = Math.ceil((core + fall) / CELL);
      for (let n = 0; n < P.length; n += 2) {
        const [x, y] = P[n], ci = Math.round((x - x0) / CELL), cj = Math.round((y - z0) / CELL), p = prof[n];
        for (let j = cj - R; j <= cj + R; j++) for (let i = ci - R; i <= ci + R; i++) {
          if (i < 0 || j < 0 || i >= nx || j >= nz) continue;
          const d = Math.hypot(X(i) - x, Z(j) - y), w = d <= core ? 1 : 1 - sst(0, fall, d - core); if (w <= 0) continue;
          const k = j * nx + i, q = w * w * w; sR[k] += q; hR[k] += q * p; wR[k] = Math.max(wR[k], w);
        }
      }
    };
    // the rivers first (their beds into the land), then the roads over that (a road beside a river keeps level across)
    const core = (x, y) => { for (const [fx, fy, r] of pins) if (Math.abs(fx - x) < r && Math.abs(fy - y) < r && Math.hypot(fx - x, fy - y) < r) return true; return false; };
    for (const r of rivers) { const h = r.pts.map(([x, y]) => at0(H1, x, y)); stamp(r.pts, profile(h, 25, 0.025 * 2, r.pts.map(([x, y]) => core(x, y))), r.w / 2 + 4, RIVER_FALL); }
    const H2 = Float32Array.from(H1), wV = Float32Array.from(wR);
    for (let k = 0; k < N; k++) if (wR[k] > 0) H2[k] = H1[k] + (hR[k] / sR[k] - H1[k]) * wR[k];
    wR.fill(0); sR.fill(0); hR.fill(0);
    // the wider ways first; a narrower one that meets them takes their level where it runs on their bed (a junction
    // has one height), and keeps the level of the towns and stops it passes
    roads.sort((a, b) => b.w - a.w);
    const cell = (x, y) => { const i = Math.round((x - x0) / CELL), j = Math.round((y - z0) / CELL); return i >= 0 && j >= 0 && i < nx && j < nz ? j * nx + i : -1; };
    for (const r of roads) {
      const h = r.pts.map(([x, y]) => { const k = cell(x, y); return k >= 0 && wR[k] > 0.98 ? hR[k] / sR[k] : at0(H2, x, y); });
      const pin = r.pts.map(([x, y]) => { const k = cell(x, y); return (k >= 0 && wR[k] > 0.98) || core(x, y); });
      const p = profile(h, 10, ROAD_GRADE * 2, pin);
      for (let i = 0; i < h.length; i++) worst = Math.max(worst, Math.abs(p[i] - h[i]));
      stamp(r.pts, p, r.w / 2 + 3, ROAD_FALL);
    }
    const G = new Float32Array(N), FL = new Uint8Array(N);
    for (let k = 0; k < N; k++) { const w = wR[k]; G[k] = w > 0 ? H2[k] + (hR[k] / sR[k] - H2[k]) * w : H2[k]; FL[k] = Math.round(255 * Math.max(w, wT[k], wV[k])); }
    // the steep ground (bare rock on the faces and scree below them): the slope of each cell
    const SL = new Float32Array(N), RK = new Uint8Array(N); let rocks = 0, top = -1e9, low = 1e9;
    for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const k = j * nx + i, gx = (G[k + 1] - G[k - 1]) / (2 * CELL), gz = (G[k + nx] - G[k - nx]) / (2 * CELL), s = Math.hypot(gx, gz);
      SL[k] = s; const r = FL[k] > 40 ? 0 : sst(0.62, 1.05, s); RK[k] = Math.round(255 * r); if (r > 0.5) rocks++;
      const x = X(i), z = Z(j); if (x > 0 && z > 0 && x < W && z < H) { top = Math.max(top, G[k]); low = Math.min(low, G[k]); }
    }
    const look = (A, x, z) => at0(A, x, z);
    const inside = (x, z) => x >= x0 && z >= z0 && x <= x0 + (nx - 1) * CELL && z <= z0 + (nz - 1) * CELL;
    BK = {
      L, x0, z0, nx, nz, G, FL, RK, SL, cliffs,
      at: (x, z) => inside(x, z) ? look(G, x, z) : null,
      flat: (x, z) => inside(x, z) ? look(FL, x, z) / 255 : 0,
      rock: (x, z) => inside(x, z) ? look(RK, x, z) / 255 : 0,
      slope: (x, z) => inside(x, z) ? look(SL, x, z) : 0,
      stats: { ms: Math.round(performance.now() - t0), cells: N, roads: roads.length, rivers: rivers.length, flats: flats.length, cliffs: cliffs.length, rockCells: rocks, top: +top.toFixed(1), low: +low.toFixed(1), roadCut: +worst.toFixed(1) }
    };
    return BK;
  }

  // ---------- 2. painting the rock and scree ----------
  const ROCK_COL = ['#8d8a7c', '#9a968a', '#7f7c70', '#a7a293', '#857f6f'];
  const MUTE = 0.22, OLIVE = 0.1;
  function paint(g, rc, ppm) {
    const B = BK; if (!B || !B.L || !B.L.world) return;
    // the grass a little less saturated (art direction v4: a muted sage, not the bright lime of before): a grey laid
    // in the 'saturation' mode takes about a fifth of the colour out of every pixel painted so far, fields included
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'saturation'; g.fillStyle = 'rgba(128,128,128,' + MUTE + ')'; g.fillRect(0, 0, g.canvas.width, g.canvas.height);
    g.globalCompositeOperation = 'color'; g.fillStyle = 'rgba(158,163,90,' + OLIVE + ')'; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.restore();   // and a touch toward olive
    const i0 = Math.max(1, Math.floor((rc.x0 - B.x0) / CELL)), i1 = Math.min(B.nx - 2, Math.ceil((rc.x0 + rc.w - B.x0) / CELL)), j0 = Math.max(1, Math.floor((rc.y0 - B.z0) / CELL)), j1 = Math.min(B.nz - 2, Math.ceil((rc.y0 + rc.h - B.z0) / CELL));
    g.save();
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const r = B.RK[j * B.nx + i] / 255; if (r < 0.08) continue;
      const x = B.x0 + i * CELL, z = B.z0 + j * CELL, h = hs(i, j, 71);
      g.globalAlpha = Math.min(0.92, r * 1.1); g.fillStyle = ROCK_COL[Math.floor(h * ROCK_COL.length)];
      if (ppm < 3) { g.fillRect(x - CELL / 2, z - CELL / 2, CELL, CELL); continue; }
      // a few faceted slabs per cell, so the face reads as broken stone and not as a grey square
      for (let n = 0; n < 4; n++) {
        const cx = x + (hs(i, j, 80 + n) - 0.5) * CELL, cz = z + (hs(i, j, 90 + n) - 0.5) * CELL, s = 1.2 + hs(i, j, 100 + n) * 1.8, a = hs(i, j, 110 + n) * 6.28;
        g.fillStyle = ROCK_COL[Math.floor(hs(i, j, 120 + n) * ROCK_COL.length)]; g.beginPath();
        for (let q = 0; q < 5; q++) { const t = a + q * 1.2566, rr = s * (0.6 + 0.4 * hs(i * 7 + q, j, 130 + n)); q ? g.lineTo(cx + Math.cos(t) * rr, cz + Math.sin(t) * rr) : g.moveTo(cx + Math.cos(t) * rr, cz + Math.sin(t) * rr); }
        g.closePath(); g.fill();
      }
      if (r > 0.6) { g.globalAlpha = 0.5; g.fillStyle = 'rgba(70,66,58,1)'; g.fillRect(x + (h - 0.5) * 2, z, 0.25, CELL * 0.8); }   // a crack
    }
    g.restore();
  }

  // ---------- 3. the facets ----------
  // a facet's colour: a broad warm or cool patch (some 20 m across), a light or dark facet, a little hue of its own; and
  // (reviewer of the depot, 17 December 2026: «the meadows are one flat yellow-green») larger, soft patches some 60 m
  // across of lusher, darker and cooler grass and of drier, lighter and warmer grass
  function tint(x, z, r) {
    // (third round: «the meadows still read flat at eye level»: the patches stronger, a damp hollow darker and cooler, a dry
    // rise paler and warmer, with a second, smaller patch of some 30 m inside the large ones)
    const d = sst(0.25, 0.75, vn(x / 62, z / 62, 23)) - 0.5 + (sst(0.3, 0.7, vn(x / 31, z / 31, 29)) - 0.5) * 0.45;
    const p = vn(x / 21, z / 21, 3) - 0.5, q = vn(x / 7, z / 7, 9) - 0.5, l = 0.9 + 0.1 * r + q * 0.05 + d * 0.3, w = p * 0.13 + d * 0.34 + (r - 0.5) * 0.025;
    return [l * (1 + w), l * (1 + w * 0.25), l * (1 - w * 1.3)];
  }
  // A near tile of the open world, its facets cut in four: each edge's midpoint is shared by the two facets on it (a
  // map by its ends), so the tile stays closed; it is lifted to the relief between the ends (hgt at the midpoint less
  // the mean of hgt at the ends, so a ditch the fortresses lowered stays lowered) with a few centimetres of jitter and
  // moved a little sideways. On the tile's own border (an edge used once) and under the roads, the towns and the
  // fortresses' works (o.flat), the midpoint stays on the coarse facet, so that no seam opens against the coarse tile
  // beside it and the roads draped on the coarse facets (roads3d.js) are not pierced.
  function fine(geo, hgt, o) {
    const P = geo.attributes.position.array, C = geo.attributes.color.array, n = P.length / 9;
    const vk = (x, z) => Math.round(x * 64) + ':' + Math.round(z * 64), ek = (a, b) => a < b ? a + '|' + b : b + '|' + a;
    const cnt = new Map();
    for (let t = 0; t < n; t++) { const k = [0, 1, 2].map(q => vk(P[t * 9 + q * 3], P[t * 9 + q * 3 + 2])); for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const e = ek(k[a], k[b]); cnt.set(e, (cnt.get(e) || 0) + 1); } }
    const mids = new Map();
    const mid = (t, a, b, ka, kb) => {
      const e = ek(ka, kb); let m = mids.get(e); if (m) return m;
      const A = t * 9 + a * 3, Bq = t * 9 + b * 3, ax = P[A], ay = P[A + 1], az = P[A + 2], bx = P[Bq], by = P[Bq + 1], bz = P[Bq + 2];
      let x = (ax + bx) / 2, z = (az + bz) / 2, y = (ay + by) / 2;
      if (cnt.get(e) > 1) {
        const f = 1 - Math.min(1, o.flat(x, z) * 1.6);
        if (f > 0) {
          const L = Math.hypot(bx - ax, bz - az), h = hs(Math.round(x * 16), Math.round(z * 16), 7), h2 = hs(Math.round(z * 16), Math.round(x * 16), 13);
          x += (-(bz - az) / L) * (h - 0.5) * 0.22 * L * f; z += ((bx - ax) / L) * (h - 0.5) * 0.22 * L * f;
          y += (hgt(x, z) - (hgt(ax, az) + hgt(bx, bz)) / 2) * f + (h2 - 0.5) * 0.14 * f;
        }
      }
      m = [x, y, z]; mids.set(e, m); return m;
    };
    const NP = new Float32Array(n * 36), NU = new Float32Array(n * 24), NC = new Float32Array(n * 36); let p = 0;
    const put = (v, c) => { NP[p * 3] = v[0]; NP[p * 3 + 1] = v[1]; NP[p * 3 + 2] = v[2]; NU[p * 2] = (v[0] - o.x0) / o.w; NU[p * 2 + 1] = 1 - (v[2] - o.z0) / o.h; NC[p * 3] = c[0]; NC[p * 3 + 1] = c[1]; NC[p * 3 + 2] = c[2]; p++; };
    for (let t = 0; t < n; t++) {
      const V = [0, 1, 2].map(q => [P[t * 9 + q * 3], P[t * 9 + q * 3 + 1], P[t * 9 + q * 3 + 2]]), K = V.map(v => vk(v[0], v[2]));
      const ab = mid(t, 0, 1, K[0], K[1]), bc = mid(t, 1, 2, K[1], K[2]), ca = mid(t, 2, 0, K[2], K[0]);
      const c0 = [C[t * 9], C[t * 9 + 1], C[t * 9 + 2]];
      [[V[0], ab, ca], [ab, V[1], bc], [ca, bc, V[2]], [ab, bc, ca]].forEach((tri, q) => {
        const cx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, cz = (tri[0][2] + tri[1][2] + tri[2][2]) / 3, r = hs(Math.round(cx * 8), Math.round(cz * 8), 41 + q);
        const k = 0.95 + r * 0.08, w = (hs(Math.round(cz * 8), Math.round(cx * 8), 43) - 0.5) * 0.03, c = [c0[0] * k * (1 + w), c0[1] * k, c0[2] * k * (1 - w)];
        for (const v of tri) put(v, c);
      });
    }
    const g = new o.T3.BufferGeometry();
    g.setAttribute('position', new o.T3.Float32BufferAttribute(NP, 3)); g.setAttribute('uv', new o.T3.Float32BufferAttribute(NU, 2)); g.setAttribute('color', new o.T3.Float32BufferAttribute(NC, 3));
    g.computeVertexNormals(); g.computeBoundingSphere();
    return g;
  }

  // ---------- 4. the far hills ----------
  // Three rings of hills round the camera (520, 700 and 900 m), each a faceted silhouette, drawn without the fog and
  // tinted towards the haze's own colour by their distance (aerial perspective): the farthest is the palest. They
  // follow the camera (like a painted backdrop), lie behind everything that is drawn, and fade into a thick haze
  // (mist, rain) as the fog closes in. Three draw calls, about 2 000 triangles.
  function farHills(T3) {
    const group = new T3.Group(); group.name = 'farHills';
    const LAY = [[520, 30, 0.34, 51], [700, 50, 0.5, 52], [900, 78, 0.64, 53]], meshes = [];
    for (const [R, amp, haze, s] of LAY) {
      const N = 150, P = [], Cc = [], Mi = [];
      const top = q => { const t = q / N * Math.PI * 2, c = Math.cos(t), sn = Math.sin(t); return -12 + amp * (0.35 + 0.65 * ridged(c * 3.1 + 7, sn * 3.1 + 3, s, 3)) * (0.75 + 0.25 * vn(c * 9, sn * 9, s + 5)); };
      for (let q = 0; q < N; q++) {
        const t0 = q / N * Math.PI * 2, t1 = (q + 1) / N * Math.PI * 2, h0 = top(q), h1 = top(q + 1), m0 = h0 * 0.55 - 20, m1 = h1 * 0.55 - 20;
        const p = (t, r, y) => [Math.cos(t) * r, y, Math.sin(t) * r];
        const A = p(t0, R, h0), B = p(t1, R, h1), A1 = p(t0, R + 30, m0), B1 = p(t1, R + 30, m1), A2 = p(t0, R + 60, -90), B2 = p(t1, R + 60, -90);
        const lit = 0.93 + 0.1 * hs(q, s, 1), dark = 0.84 + 0.06 * hs(q, s, 2);
        for (const [tri, k] of [[[A, A1, B], lit], [[B, A1, B1], lit * 0.97], [[A1, A2, B1], dark], [[B1, A2, B2], dark]]) for (const v of tri) { P.push(...v); Cc.push(k, k, k); Mi.push(v === A || v === B ? 0 : v === A2 || v === B2 ? 1 : 0.96); }
      }
      const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(Cc, 3)); g.setAttribute('mist', new T3.Float32BufferAttribute(Mi, 1)); g.computeVertexNormals();
      g.computeBoundingSphere(); g.boundingSphere.radius = 1e6;            // never culled (it moves with the camera)
      const mat = T3.TSL && T3.MeshBasicNodeMaterial ? new T3.MeshBasicNodeMaterial({ fog: false, side: T3.DoubleSide }) : new T3.MeshBasicMaterial({ vertexColors: true, fog: false, side: T3.DoubleSide });
      if (mat.isNodeMaterial) {                                            // the foot of each ridge lies in the haze the ground ends in (23 December 2026: a white band stood before the hills)
        const { attribute, uniform, mix, smoothstep } = T3.TSL; mat.userData.hill = uniform(new T3.Color()); mat.userData.air = uniform(new T3.Color());
        mat.colorNode = mix(mat.userData.hill.mul(attribute('color', 'vec3')), mat.userData.air, smoothstep(0.12, 1, attribute('mist', 'float')));
      }
      const m = new T3.Mesh(g, mat);
      m.renderOrder = -5; m.frustumCulled = false; m.userData.haze = haze; meshes.push(m); group.add(m);
    }
    const HILL = new T3.Color('#4d5f3c'), c = new T3.Color();
    function update(cam, fog, gy, far, air) {
      air = air || (fog && fog.color);
      group.position.set(cam.position.x, gy, cam.position.z);
      const thick = fog ? Math.max(0, Math.min(1, 1 - (fog.far - 120) / 300)) : 0;   // a haze that closes before 420 m hides them
      for (const m of meshes) {
        const k = Math.min(1, m.userData.haze + thick * 0.35);
        m.visible = k < 0.985 && far;
        if (fog) c.copy(HILL).lerp(air, k); else c.copy(HILL);
        const U = m.material.userData; if (U.hill) { U.hill.value.copy(c); U.air.value.copy(air || c); } else m.material.color.copy(c);
      }
    }
    return { group, update };
  }

  // ---------- 5. the outcrops ----------
  // Rock faces on the steepest ground: grey faceted slabs, tilted with the slope and half buried, where the bake marked
  // bare rock. One instanced mesh for the whole map (it is a few hundred stones).
  function outcrops(K, root) {
    const B = BK; if (!B || !B.L || !B.L.world) return null;
    const { T3, piece, merge } = K, R = K.seeded(907), list = [];
    for (let j = 1; j < B.nz - 1; j++) for (let i = 1; i < B.nx - 1; i++) {
      const k = j * B.nx + i, r = B.RK[k] / 255; if (r < 0.55 || R() > 0.55) continue;
      const x = B.x0 + (i + R() - 0.5) * CELL, z = B.z0 + (j + R() - 0.5) * CELL; if (x < 0 || z < 0 || x > B.L.w || z > B.L.h) continue;
      list.push([x, z, (1.1 + R() * 1.6) * (0.7 + r * 0.6), R() * 6.28, R()]);
    }
    if (!list.length) return null;
    const geo = (() => { const g = new T3.DodecahedronGeometry(1, 0), p = g.attributes.position, RR = K.seeded(911);
      for (let q = 0; q < p.count; q++) p.setXYZ(q, p.getX(q) * (1.15 + RR() * 0.25), p.getY(q) * (0.55 + RR() * 0.2), p.getZ(q) * (0.85 + RR() * 0.2));
      return merge([piece(g, '#9a9688')]); })();
    const m = new T3.InstancedMesh(geo, K.MAT_TINT || K.MAT, list.length), M4 = new T3.Matrix4(), Q = new T3.Quaternion(), E = new T3.Euler(), S = new T3.Vector3(), V = new T3.Vector3(), C = new T3.Color();
    list.forEach(([x, z, s, ry, u], n) => {
      const e = 0.8, gx = (K.hgt(x + e, z) - K.hgt(x - e, z)) / (2 * e), gz = (K.hgt(x, z + e) - K.hgt(x, z - e)) / (2 * e);
      M4.compose(V.set(x, K.hgt(x, z) - s * 0.2, z), Q.setFromEuler(E.set(Math.atan(gz) * 0.8, ry, -Math.atan(gx) * 0.8)), S.set(s, s * (0.8 + u * 0.5), s));
      m.setMatrixAt(n, M4); const g = 0.78 + u * 0.22; m.setColorAt(n, C.setRGB(g, g * 0.98, g * 0.93));
    });
    m.castShadow = true; m.receiveShadow = true; m.computeBoundingSphere(); root.add(m);
    return m;
  }

  window.V3D_RELIEF = { bake, paint, fine, tint, farHills, outcrops, get current() { return BK; }, clear() { BK = null; }, noise: { vn, fbm, ridged, hs } };

  // ---------- 6. the fields ----------
  // The looks: base colour, the rows (spacing, colour, width), the stalks drawn in 3D (tint and height; none for bare
  // ground) and the 3D dressing.
  const LOOK = {
    plough:   { base: '#7e6043', rows: [0.9, 'rgba(62,44,28,.55)', 0.38, 'rgba(160,128,92,.38)'], far: '#7a5e42' },
    stubble:  { base: '#c9b47a', rows: [0.45, 'rgba(150,124,70,.42)', 0.12], far: '#c3ae76', dress: 'stooks' },
    wheat:    { base: '#cfae58', rows: [0.7, 'rgba(160,118,40,.3)', 0.18], far: '#c9a957', stalks: [1.08, 0.92, 0.55, 1] },
    rye:      { base: '#b9ad6a', rows: [0.7, 'rgba(120,112,52,.3)', 0.18], far: '#b4a866', stalks: [1.02, 0.9, 0.62, 1] },
    green:    { base: '#8a6d48', rows: [0.75, 'rgba(112,152,62,.95)', 0.42], far: '#82904f', stalks: [0.62, 0.86, 0.45, 0.6] },
    flax:     { base: '#8fa496', rows: [0.6, 'rgba(96,128,110,.4)', 0.16], far: '#8ea295', stalks: [0.6, 0.72, 0.85, 0.6], dots: ['rgba(122,146,214,.8)', 0.9] },
    fallow:   { base: '#98a05e', mottle: ['rgba(140,112,72,.45)', 'rgba(120,150,70,.4)'], far: '#97985c' },
    garden:   { base: '#6c5236', rows: [0.8, 'rgba(84,62,40,.6)', 0.3], far: '#6e6a40', dress: 'garden' },
    vineyard: { base: '#a58c62', rows: [1.6, 'rgba(110,138,70,.75)', 0.55], far: '#97945e', dress: 'vines' },
    pasture:  { base: '#7da04c', mottle: ['rgba(90,126,52,.45)', 'rgba(150,170,90,.35)'], far: '#7d9c4c' },
  };
  const FIELD_TABLE = {
    brabant: [['wheat', 3], ['rye', 2], ['stubble', 2], ['plough', 1.6], ['flax', 0.8], ['fallow', 0.6]],
    flanders: [['flax', 2.2], ['green', 2], ['plough', 2], ['rye', 1.4], ['stubble', 1], ['wheat', 1]],
    bocage: [['green', 2], ['plough', 1.5], ['rye', 1.5], ['stubble', 1], ['fallow', 1]],
    valley: [['green', 2], ['plough', 1.5], ['rye', 1.4], ['stubble', 1], ['wheat', 1]],
    ardennes: [['rye', 2], ['plough', 2], ['stubble', 1.2], ['fallow', 1.6]],
    marsh: [['green', 2], ['flax', 1], ['fallow', 1]]
  };
  const CROP_OF = { wheat: 'wheat', rye: 'rye', green: 'green', flax: 'flax', plain: 'plough' };
  const pickW = (tab, u) => { let s = 0; for (const [, w] of tab) s += w; u *= s; for (const [k, w] of tab) { if (u < w) return k; u -= w; } return tab[0][0]; };
  function look(it) {
    if (it._look !== undefined) return it._look;
    const [P, o = {}] = it._a; let cx = 0, cy = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [x, y] of P) { cx += x; cy += y; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } cx /= P.length; cy /= P.length;
    const u = hs(Math.round(cx * 10), Math.round(cy * 10), 77), u2 = hs(Math.round(cy * 10), Math.round(cx * 10), 78);
    let k = null;
    if (o.look && LOOK[o.look]) k = o.look;                                   // a field whose data names its look (the depot's patchwork, lessons3d.js)
    else if (o.kind === 'meadow') k = (x1 - x0) < 120 && (y1 - y0) < 120 ? 'pasture' : null;   // not the meadow under the whole map
    else if (o.kind === 'arable') {
      const BIO = window.V3D_BIOMES, world = BIO && BIO.active(), D = world && window.WALK_OPEN && WALK_OPEN.mon1;
      if (!world) k = CROP_OF[o.crop] || (u < 0.5 ? 'plough' : 'stubble');            // the web game's levels: their own crops
      else {
        const reg = BIO.name(cx, cy), area = (x1 - x0) * (y1 - y0);
        const town = D && (D.places || []).some(p => p.k === 'town' && Math.hypot(p.x - cx, p.y - cy) < (p.r || 25) + 55);
        const B = BK, sl = B ? B.slope(cx, cy) : 0, south = B ? (B.at(cx, cy + 6) || 0) - (B.at(cx, cy - 6) || 0) : 0;   // the map's north is -y: a slope that rises northwards faces south
        if (town && area < 700 && u2 < 0.5) k = 'garden';
        else if ((reg === 'valley' || reg === 'ardennes') && sl > 0.06 && south < -0.4 && u2 < 0.75) k = 'vineyard';
        else k = u < 0.35 && CROP_OF[o.crop] && o.crop !== 'plain' ? CROP_OF[o.crop] : pickW(FIELD_TABLE[reg] || FIELD_TABLE.flanders, u2);
      }
    }
    return it._look = k;
  }
  // the long side of a field gives the direction of its furrows
  function axis(P) { let best = 0, a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d > best) { best = d; a = Math.atan2(q[1] - p[1], q[0] - p[0]); } } return a; }
  const polyPath = (g, P) => { g.beginPath(); P.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); };
  // a patch of colour that fades to nothing at its rim: a stamp per colour, drawn as an image (a gradient per patch is slow)
  const STAMPS = {};
  function softSpot(g, x, y, rx, ry, rot, col) {
    let s = STAMPS[col]; if (!s) { s = STAMPS[col] = document.createElement('canvas'); s.width = s.height = 32; const h = s.getContext('2d'), G = h.createRadialGradient(16, 16, 0, 16, 16, 16); G.addColorStop(0, col); G.addColorStop(0.45, col.replace(/([\d.]+)\)$/, (m, a) => (a * 0.72).toFixed(3) + ')')); G.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); h.fillStyle = G; h.fillRect(0, 0, 32, 32); }
    const k = g.globalAlpha, c = Math.cos(rot), n = Math.sin(rot); g.save(); g.transform(c * rx, n * rx, -n * ry, c * ry, x, y); g.drawImage(s, -1.15, -1.15, 2.3, 2.3); g.restore(); g.globalAlpha = k;
  }
  function paintField(g, it, L, ppm) {
    { const o = it._a[1] || {}, Q = it._a[0]; if (it._look === undefined && o.kind === 'meadow' && !o.look && L) { let a = 0; for (let i = 0; i < Q.length; i++) { const p = Q[i], q = Q[(i + 1) % Q.length]; a += p[0] * q[1] - q[0] * p[1]; }
      if (Math.abs(a) / 2 > L.w * L.h * 0.7) it._look = null; } }             // the meadow under a whole map is its grass, not a small pasture (23 December 2026)
    const k = look(it); if (!k) return false;
    const S = LOOK[k], P = it._a[0];
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of P) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rr = Math.hypot(x1 - x0, y1 - y0) / 2 + 1, a = axis(P), ca = Math.cos(a), sa = Math.sin(a);
    const R = (() => { let s = Math.abs(Math.round(cx * 13 + cy * 7)) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    g.save(); polyPath(g, P);
    g.lineJoin = 'round'; g.globalAlpha = k === 'pasture' ? 0.55 : 0.5; g.strokeStyle = S.far; g.lineWidth = 1.4; g.stroke();   // a soft headland into the grass
    g.globalAlpha = k === 'pasture' ? 0.6 : 0.94; g.fillStyle = ppm < 4 ? S.far : S.base; g.fill(); g.clip(); g.globalAlpha = 1;
    if (ppm >= 4) {
      const row = (v, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(cx - rr * ca - v * sa, cy - rr * sa + v * ca); g.lineTo(cx + rr * ca - v * sa, cy + rr * sa + v * ca); g.stroke(); };
      if (S.rows) { const [sp, c1, w1, c2] = S.rows; for (let v = -rr; v < rr; v += sp) { row(v, c1, w1); if (c2) row(v + sp / 2, c2, w1 * 0.7); } }
      if (S.mottle) for (let n = Math.round(rr * rr * 0.22); n > 0; n--) { const x = cx + (R() - 0.5) * 2 * rr, y = cy + (R() - 0.5) * 2 * rr, r = 1.4 + R() * 3.2; softSpot(g, x, y, r, r * (0.45 + R() * 0.5), R() * 3, S.mottle[n % 2]); }   // soft patches, no outlines (23 December 2026)
      if (S.dots) for (let n = Math.round(rr * rr * S.dots[1]); n > 0; n--) { g.fillStyle = S.dots[0]; g.fillRect(cx + (R() - 0.5) * 2 * rr, cy + (R() - 0.5) * 2 * rr, 0.18, 0.18); }
      if (k === 'stubble') for (let n = Math.round(rr * rr * 1.2); n > 0; n--) { g.fillStyle = R() < 0.5 ? 'rgba(226,208,150,.6)' : 'rgba(140,116,66,.35)'; g.fillRect(cx + (R() - 0.5) * 2 * rr, cy + (R() - 0.5) * 2 * rr, 0.3, 0.12); }
      if (k === 'plough') for (let n = Math.round(rr * rr * 0.8); n > 0; n--) { g.fillStyle = R() < 0.5 ? 'rgba(54,38,24,.4)' : 'rgba(176,142,104,.35)'; const s = 0.15 + R() * 0.3; g.fillRect(cx + (R() - 0.5) * 2 * rr, cy + (R() - 0.5) * 2 * rr, s, s * 0.7); }
      if (k === 'garden') {                                                     // beds of cabbages, leeks and beets, a path down the middle
        const sp = 0.8, CB = ['#5d8a3f', '#6f9a48', '#6a8f80', '#5d8a3f', '#7a8f4a', '#76604a'];   // cabbages, leeks, beans, a bed dug over
        for (let v = -rr, b = 0; v < rr; v += sp, b++) { const c = CB[Math.floor(hs(Math.floor(b / 3), Math.round(cx), 5) * CB.length)]; g.fillStyle = c; g.globalAlpha = 0.85;   // beds of three rows of one crop
          for (let u = -rr; u < rr; u += 0.55) { if (Math.abs(v) < 0.6) continue; const x = cx + u * ca - v * sa, y = cy + u * sa + v * ca; g.beginPath(); g.arc(x, y, 0.17 + R() * 0.06, 0, 6.29); g.fill(); } }
        g.globalAlpha = 1;
        g.strokeStyle = 'rgba(196,170,120,.9)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(cx - rr * ca, cy - rr * sa); g.lineTo(cx + rr * ca, cy + rr * sa); g.stroke();
      }
      if (k === 'pasture') for (let n = Math.round(rr * rr * 0.35); n > 0; n--) { const r = 0.35 + R() * 0.6; softSpot(g, cx + (R() - 0.5) * 2 * rr, cy + (R() - 0.5) * 2 * rr, r, r * (0.6 + R() * 0.4), R() * 3, R() < 0.6 ? 'rgba(70,104,42,.42)' : 'rgba(170,186,110,.36)'); }
    }
    g.restore();
    return true;
  }
  // a patchiness of 0..1 (some 7 m across): the tufts, bracken and flowers gather where it is high
  const patch = (x, y, s = 0) => sst(0.38, 0.72, fbm(x / 7.5, y / 7.5, 61 + s * 13, 2));

  // the 3D dressing of the fields of a near tile (buildClutter, Plantes «Rica»): c = { make, put, items, X0, Y0, W, H, RZ, C, K }
  let GEO = null;
  function geos(K) {
    if (GEO) return GEO;
    const { T3, piece, merge, cyl } = K;
    const blob = (r, c, y, sx = 1, sy = 0.8) => { const g = new T3.IcosahedronGeometry(r, 0); g.scale(sx, sy, sx); return piece(g, c, 0, y, 0); };
    const T = window.V3D_TREES, leafy = (B, seed, pal) => window.LPK.geometry([T.clump(B, seed, pal, { cell: 0.24, amp: 0.07, k: 0.07, freq: 3.4 })], { seed });
    GEO = {
      stake: merge([piece(cyl(0.03, 0.035, 1.25, 4), '#7b6145', 0, 0.62, 0)]),
      vine: merge([T && T.clump ? leafy([[0, 0.95, 0.05, 0.26], [0.2, 0.8, -0.08, 0.22], [-0.2, 0.75, 0.06, 0.22], [0.05, 0.55, 0.12, 0.2]].map(([x, y, z, r]) => ({ c: [x, y, z], r })), 31, ['#38522a', '#5b7d3c', '#8aa552']) : blob(0.36, '#55773a', 0.85, 1.1, 0.75), piece(cyl(0.04, 0.05, 0.5, 4), '#6a4e34', 0, 0.25, 0)]),
      cabbage: merge([blob(0.2, '#ffffff', 0.12, 1, 0.75), blob(0.14, '#ffffff', 0.2, 1.3, 0.4)]),
      stook: merge([piece(new T3.ConeGeometry(0.42, 1.05, 6), '#d9c27e', 0, 0.52, 0), piece(new T3.ConeGeometry(0.2, 0.35, 5), '#c4aa63', 0, 1.1, 0)]),
      pole: merge([-1, 0, 1].map(q => piece(cyl(0.02, 0.025, 1.8, 3), '#8a6c48', Math.cos(q * 2.1) * 0.18, 0.88, Math.sin(q * 2.1) * 0.18, Math.sin(q * 2.1) * 0.12, 0, -Math.cos(q * 2.1) * 0.12)).concat([T && T.clump ? leafy([[0, 0.5, 0.05, 0.2], [0.08, 0.8, -0.05, 0.2], [-0.06, 1.1, 0.04, 0.19], [0.02, 1.4, 0, 0.16]].map(([x, y, z, r]) => ({ c: [x, y, z], r, sy: 1.1 })), 32, ['#3c5c28', '#638f3f', '#93b55c']) : blob(0.26, '#5f8d3c', 1.0, 1, 2.2)]))
    };
    return GEO;
  }
  function dress(c) {
    const { make, put, items, X0, Y0, W, H, RZ, C, K, tint: TI, solid } = c, G = geos(K);
    const fs = items.filter(it => it._k === 'field' && ['vineyard', 'garden', 'stubble'].includes(look(it)));
    if (!fs.length) return;
    const st = make(G.stake, solid, 400, c.grp), vi = make(G.vine, solid, 400, c.grp), cb = make(G.cabbage, solid, 800, c.grp), sk = make(G.stook, solid, 80, c.grp), po = make(G.pole, solid, 40, c.grp);
    const CB = [[0.55, 0.8, 0.42], [0.62, 0.84, 0.5], [0.56, 0.76, 0.66], [0.55, 0.8, 0.42], [0.66, 0.78, 0.45], [0.62, 0.5, 0.4]];
    for (const it of fs) {
      const P = it._a[0], k = look(it); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of P) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      if (x1 < X0 || y1 < Y0 || x0 > X0 + W || y0 > Y0 + H) continue;
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rr = Math.hypot(x1 - x0, y1 - y0) / 2, a = axis(P), ca = Math.cos(a), sa = Math.sin(a);
      const at = (u, v) => [cx + u * ca - v * sa, cy + u * sa + v * ca], ok = (x, y) => x >= X0 && y >= Y0 && x < X0 + W && y < Y0 + H && inPoly(x, y, P) && !(c.verge && c.verge(x, y));
      // inset by a metre from the field's edge (the headland)
      const deep = (x, y) => { let e = 1e9; for (let i = 0, j = P.length - 1; i < P.length; j = i++) e = Math.min(e, segD(x, y, P[j], P[i])); return e > 1; };
      if (k === 'vineyard') for (let v = -rr + 0.8; v < rr; v += 1.6) for (let u = -rr; u < rr; u += 1.15) {
        const [x, y] = at(u, v); if (!ok(x, y) || !deep(x, y)) continue;
        put(st, x, y, 1, 0.9 + RZ() * 0.2, 1, RZ() * 6.28); st.setColorAt(st.count - 1, C.setRGB(1, 1, 1));
        const s = 0.8 + RZ() * 0.35; put(vi, x, y, s, s * (0.9 + RZ() * 0.2), s, a + (RZ() - 0.5) * 0.6); const g = 0.85 + RZ() * 0.25; vi.setColorAt(vi.count - 1, C.setRGB(g, g, g * 0.95));
      }
      else if (k === 'garden') {
        let b = 0;
        for (let v = -rr; v < rr; v += 0.8, b++) { if (Math.abs(v) < 0.6) continue; const T = CB[Math.floor(hs(Math.floor(b / 3), Math.round(cx), 5) * CB.length)]; if (T === CB[5]) continue;
          for (let u = -rr; u < rr; u += 0.55) { const [x, y] = at(u, v); if (!ok(x, y) || !deep(x, y)) continue;
            if (b % 5 === 2 && RZ() < 0.12) { put(po, x, y, 1, 0.9 + RZ() * 0.2, 1, RZ() * 6.28); po.setColorAt(po.count - 1, C.setRGB(1, 1, 1)); continue; }
            const s = 0.8 + RZ() * 0.45; put(cb, x, y, s, s, s, RZ() * 6.28); const g = 0.9 + RZ() * 0.2; cb.setColorAt(cb.count - 1, C.setRGB(T[0] * g, T[1] * g, T[2] * g)); } }
      }
      else if (k === 'stubble') for (let v = -rr + 2; v < rr; v += 4.5) for (let u = -rr + 2; u < rr; u += 4.5) {
        if (RZ() < 0.35) continue; const [x, y] = at(u + (RZ() - 0.5) * 1.5, v + (RZ() - 0.5) * 1.5); if (!ok(x, y) || !deep(x, y)) continue;
        const s = 0.85 + RZ() * 0.3; put(sk, x, y, s, s * (0.9 + RZ() * 0.25), s, RZ() * 6.28, (RZ() - 0.5) * 0.12); const g = 0.9 + RZ() * 0.15; sk.setColorAt(sk.count - 1, C.setRGB(g, g, g));
      }
    }
  }
  window.V3D_FIELDS = { softSpot, look, paint: paintField, patch, dress, LOOK };
})();
