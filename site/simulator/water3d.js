// 9e Simulator · web3d prototype: the rivers and their works in 3D (art direction v4, 9 December 2026; the river
// concept ~/Personal/9e/generations/9e_concept-river_1796822957.jpg; skill .claude/skills/lowpoly-water/SKILL.md).
//
// The view only: the rivers, fords and bridges stay the web game's and the walks' data (interlude.js genOpen,
// campaign/c1-world.js); nothing here changes where a man may walk or how high he stands (KIT.hgt).
//
// - A sunken channel (window.V3D_WATER): each river of the open world and of the walking interludes runs in a bed of
//   its own below the banks. The ground is not dug (its facets, 4.6 m, are larger than a brook): the channel is drawn
//   first (renderOrder ORDER), then a mask over the river's corridor writes only depth a few centimetres above the
//   ground (renderOrder ORDER + 1), so that the ground, drawn after it, is hidden there and the channel shows through.
//   The corridor is the river's half width plus one metre: the strip the walks already keep the men out of (interlude.js
//   marks it as water), so no man ever stands on the masked ground, except at a ford (no mask there: the water rises to
//   the ground and runs over it) and on a bridge (its deck is above the mask, at the ground's height, as before).
// - Banks of four kinds, blended along the river: gentle grass slopes; gravel beaches on the inside of the bends (the
//   water's edge drawn in from the data's width); steep earth faces on the outside; stone quays in the towns and by the
//   bridges, where the water lies deeper (so the arches stand clear of it). Islets and gravel bars on the wide rivers,
//   clumps of reeds in the shallows (placeholders: their spots are exported for the vegetation, V3D_WATER.spots).
// - Bridges: stone bridges of one to three arches (segmental, with piers, cutwaters, a voussoir ring, a string course and
//   parapets) on the rivers, timber bridges on trestles over the brooks. Each deck keeps the top country.js laid and
//   roads3d.js reads (one metre at a time, hgt + 0.12), so the men walk at the same height as before.
// - Water mills: an undershot wheel turning in a stone-lined race against the bank, a weir across the river upstream
//   (the water falls a little over it, with foam), and a slot on the bank for the mill house (spots.mills, for the
//   villages; see the skill). Barges moored at the town quays, rowing boats drawn up on the beaches.
// - Everything is cut into tiles of 384 m (a few meshes each), hidden beyond the view's distance with the rest of the
//   scenery (web3d.js streamTick). Configuració → Gràfics → Rius: «Detallats» (this file) or «Simples» (the flat
//   ribbon of before, country.js; the Baixa preset), see web3d.js (gfx.river).
(() => {
  'use strict';
  const K = window.V3D_KIT; if (!K) return;
  const { T3, hgt, seeded, piece, merge, box, cyl } = K;
  const TAU = Math.PI * 2, ORDER = -10, MASK_LIFT = 0.06, TILE = 384, STEP = 1.5;
  const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vn = (x, k = 0) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i, k), hash(i + 1, k), u); };   // 1D value noise, 0..1
  const segD = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy, k = q ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / q)) : 0; return Math.hypot(x - a[0] - k * dx, y - a[1] - k * dy); };

  // the bank colours (sRGB): the grass on top matches the painted meadow; earth, gravel, stone and the wet line below
  const COL = { grass: '#8fab58', slope: '#7f9a4c', mud: '#77714f', earth: '#7c6549', earthD: '#5f4d3a', gravel: '#b5aa8d', gravelD: '#9c937a',
    stone: '#a29c8e', stoneD: '#857f72', coping: '#b3ad9f', wet: '#5a5a4a', reed: '#7f9049', reed2: '#94a056', head: '#6b4e32' };
  const C3 = {}; for (const k in COL) C3[k] = new T3.Color(COL[k]);

  const W = window.V3D_WATER = {
    ORDER, MASK_LIFT,
    spots: { reeds: [], islets: [], beaches: [], mills: [], boats: [] },
    stats: null,
    wants(L) { return !!(L && (L.world || L.open) && (!window.V3D_GFX || V3D_GFX.get('river') !== 'simple')); },
    // the water's level where (x, y) lies on a sunken river (null elsewhere), and whether it lies in a river's corridor
    // (where the ground is masked: anything standing there must be drawn before the mask, renderOrder ORDER)
    level(x, y) { const q = near(x, y); return q && Math.abs(q.o) < q.we ? q.Lw : null; },
    inChannel(x, y) { const q = near(x, y); return !!q && Math.abs(q.o) < q.C && q.flat < 0.8; },
    surface(x, y) { const q = near(x, y); return q ? (Math.abs(q.o) < q.we ? q.Lw : null) : null; },
    build: null, mill: null
  };
  let GRID = null;                                                          // stations in 16 m cells, for level()/inChannel()
  function near(x, y) {
    if (!GRID) return null; const L = GRID.get(Math.floor(x / 16) * 65536 + Math.floor(y / 16)); if (!L) return null;
    let best = null, bd = 1e9;
    for (const s of L) { const dx = x - s.x, dy = y - s.y, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = s; } }
    if (!best) return null; const o = (x - best.x) * best.nx + (y - best.y) * best.ny, side = o < 0 ? 0 : 1;
    return { o, C: best.C, we: best.we[side], Lw: best.Lw, flat: best.flat };
  }

  // ---------- the tiles: each a list of parts (geometries with position, normal and colour) and the water and mask ----------
  let TILES = null;
  const tileOf = (x, y) => { const k = Math.floor(x / TILE) * 4096 + Math.floor(y / TILE); let t = TILES.get(k); if (!t) TILES.set(k, t = { parts: [], bV: [], bC: [], wV: [], wD: [], wF: [], wO: [], mV: [] }); return t; };
  // a list of triangles [x, y, z] with one colour each (the low-poly facets): a part
  function triPart(V, Cl, both) {
    if (both) { const n = V.length / 9; for (let t = 0; t < n; t++) for (const k of [0, 2, 1]) { V.push(V[t * 9 + k * 3], V[t * 9 + k * 3 + 1], V[t * 9 + k * 3 + 2]); Cl.push(Cl[t * 9 + k * 3], Cl[t * 9 + k * 3 + 1], Cl[t * 9 + k * 3 + 2]); } }   // seen from both sides
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(V, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(Cl, 3)); g.computeVertexNormals(); return g;
  }
  const _c = new T3.Color();
  function shade(c, k) { return [c.r * k, c.g * k, c.b * k]; }

  // ---------- the rivers ----------
  function stationsOf(line, w) {                                           // the river resampled every STEP metres, with its frame and its bend
    const P = [];
    for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / STEP)); for (let k = 0; k < n; k++) P.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
    P.push(line[line.length - 1]);
    const Q = [P[0]]; let acc = 0;                                           // evenly spaced (the line's own points are uneven)
    for (let i = 1; i < P.length; i++) { acc += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (acc >= STEP * 0.98 || i === P.length - 1) { Q.push(P[i]); acc = 0; } }
    const S = Q.map((p, i) => { const q = Q[Math.min(Q.length - 1, i + 1)], r = Q[Math.max(0, i - 1)], dx = q[0] - r[0], dy = q[1] - r[1], l = Math.hypot(dx, dy) || 1;
      return { x: p[0], y: p[1], tx: dx / l, ty: dy / l, nx: -dy / l, ny: dx / l, h: Math.atan2(dy, dx), s: i * STEP }; });
    for (let i = 0; i < S.length; i++) {                                     // the bend: the turn of the heading over +-9 m, per metre (left positive)
      const a = S[Math.max(0, i - 6)], b = S[Math.min(S.length - 1, i + 6)], dh = Math.atan2(Math.sin(b.h - a.h), Math.cos(b.h - a.h));
      S[i].k = dh / Math.max(1, b.s - a.s);
    }
    return S;
  }

  function build(L, items, root) {
    const t0 = performance.now();
    TILES = new Map(); GRID = new Map();
    for (const k in W.spots) W.spots[k] = [];
    const D = window.WALK_OPEN && WALK_OPEN[L.walk || 'mon1'], towns = L.world && D ? D.places.filter(p => p.k === 'town') : [];
    const forts = L.world && D ? D.forts || [] : [];
    // a fortress's works (covered way, ditch, rampart: fortify3d.js lowers the ground there and draws its own water) keep the flat river
    const FORT = window.V3D_FORT, FP = (D && D._fortPlans) || [], fortAt = (x, y) => FORT && forts.some(f => Math.hypot(f.x - x, f.y - y) < f.r + 90) && FP.some(p => { const z = FORT.zone(p, x, y); return z >= 2 && z <= 4; });
    const bridges = (K.mergeBridges ? K.mergeBridges(items) : items).filter(it => it._k === 'bridge').map(it => { const [x, y, ang, o = {}] = it._a; return { x, y, ang, o, span: o.span || 10, w: o.width || 4 }; });
    const fords = items.filter(it => it._k === 'ford').map(it => { const [x, y, ang, o = {}] = it._a; return { x, y, ang, half: (o.n || 6) * (o.step || 0.85) / 2 }; });
    const mills = (L.mills || []).filter(m => m.k === 'water');
    const rivers = items.filter(it => it._k === 'river' && it.line && (it.width || 0) > 0.5);
    let nSt = 0, nIs = 0, nReed = 0, nBoat = 0, nStone = 0;
    W.rivers = [];
    for (const it of rivers) {
      const line = it.line.map(p => Array.isArray(p) ? p : [p.x, p.y]), w = it.width || 4, hw = w / 2, C = hw + 1;
      const S = stationsOf(line, w); if (S.length < 3) continue; nSt += S.length;
      const R = { S, w, hw, C, line }; W.rivers.push(R);
      // what stands on this river: its bridges, fords and mills, by their place along it (s) and their side
      const atS = (x, y, reach) => { let bi = -1, bd = reach; for (let i = 0; i < S.length; i += 2) { const d = Math.hypot(S[i].x - x, S[i].y - y); if (d < bd) { bd = d; bi = i; } } return bi; };
      const Br = bridges.map(b => ({ b, i: atS(b.x, b.y, hw + 4) })).filter(q => q.i >= 0);
      const Fo = fords.map(f => ({ f, i: atS(f.x, f.y, hw + 4) })).filter(q => q.i >= 0);
      const Mi = mills.map(m => ({ m, i: atS(m.x, m.y, hw + 14) })).filter(q => q.i >= 0);
      R.bridges = Br; R.mills = Mi;
      // 1. per station: the factors (town, bridge, ford, fortress, mill), the beach and cut sides, the water's edge and level
      for (const st of S) {
        let tf = 0; for (const t of towns) tf = Math.max(tf, 1 - sstep((t.r || 30) + 10, (t.r || 30) + 40, Math.hypot(t.x - st.x, t.y - st.y)));
        let bf = 0; for (const q of Br) bf = Math.max(bf, 1 - sstep(q.b.span / 2 + 4, q.b.span / 2 + 26, Math.abs(st.s - S[q.i].s)));
        let ff = 0; for (const q of Fo) ff = Math.max(ff, 1 - sstep(3.2, 8, Math.abs(st.s - S[q.i].s)));
        let mf = 0, step = 0, wf = 0; for (const q of Mi) { const ds = st.s - S[q.i].s; mf = Math.max(mf, 1 - sstep(12, 22, Math.abs(ds))); step += (ds < -10 ? 1 : 0) * (1 - sstep(30, 60, Math.abs(ds)));
          if (ds >= -10.5 && ds < -7.5) wf = Math.max(wf, 0.8 * (1 - (ds + 10.5) / 3)); if (Math.abs(ds) < 1.6) wf = Math.max(wf, 0.3); }   // the weir 10.5 m above the wheel: the water above it stands higher, and falls white over it
        const fo = fortAt(st.x, st.y) ? 1 : 0;
        st.tf = tf; st.bf = bf; st.flat = Math.max(ff, fo); st.mf = mf; st.wstep = step; st.wfoam = wf; st.ff = ff;
        st.q = sstep(0.25, 0.7, Math.max(tf * (w >= 4 ? 1 : 0.4), bf));      // the quays: in the towns, by the bridges
      }
      // the bends' sides (smoothed) and the gravel bars on the straights
      for (let i = 0; i < S.length; i++) {
        const st = S[i], k = st.k, b = sstep(0.01, 0.04, Math.abs(k)) * (0.6 + 0.4 * vn(st.s / 37, 3)), bar = Math.max(0, vn(st.s / 53, 5) - 0.48) * 2.4;
        const inner = k > 0 ? 0 : 1, barSide = vn(st.s / 140, 7) < 0.5 ? 0 : 1;
        st.bch = [0, 0]; st.cut = [0, 0];
        for (const side of [0, 1]) {
          const free = 1 - st.q;
          st.bch[side] = free * Math.min(1, (side === inner ? b : 0) + (side === barSide ? bar * (1 - b) : 0)) * (w >= 2.5 ? 1 : 0.5);
          st.cut[side] = free * (side !== inner ? b * 0.9 : 0) * (w >= 2.5 ? 1 : 0.6);
        }
      }
      // the water's level: a little below the lower bank, deeper in the towns and by the bridges, with a step at each mill's weir
      const baseDb = w >= 5 ? 0.62 : w >= 2.5 ? 0.5 : 0.36, deepDb = w >= 5 ? 1.55 : w >= 2.5 ? 1.2 : 0.8;
      const raw = S.map(st => {
        const gL = hgt(st.x - st.nx * C, st.y - st.ny * C), gR = hgt(st.x + st.nx * C, st.y + st.ny * C), g0 = Math.min(gL, gR, hgt(st.x, st.y));
        st.g0 = g0; return g0 - lerp(baseDb + 0.08 * (vn(st.s / 50, 9) - 0.5), deepDb, Math.max(st.tf * 0.8, st.bf));
      });
      for (let i = 0; i < S.length; i++) {                                    // smoothed along (+-6 m), never above the banks; the weir's step stays sharp
        let a = 0, n = 0; for (let j = Math.max(0, i - 4); j <= Math.min(S.length - 1, i + 4); j++) { a += raw[j]; n++; }
        const st = S[i]; st.Lw = Math.min(a / n + 0.28 * st.wstep, st.g0 - 0.22 * baseDb);
      }
      // the water's edge on each side
      for (const st of S) {
        st.we = [0, 1].map(side => hw * (1 - 0.48 * st.bch[side]) + st.q * 0.78 + (1 - st.q) * (0.3 * (vn(st.s / 7 + side * 31, 11) - 0.5) + 0.25 * (vn(st.s / 23 + side * 17, 12) - 0.5)) * Math.min(1, hw / 2));
        st.C = C;
        const gk = Math.floor(st.x / 16) * 65536 + Math.floor(st.y / 16); let gl = GRID.get(gk); if (!gl) GRID.set(gk, gl = []); gl.push(st);
      }
      // 2. the banks, the water and the mask, station by station
      laySections(R);
      // 3. islets and gravel bars on the wide rivers; reeds in the shallows; stones at the foot of the cut banks
      nIs += islets(R, towns);
      nReed += reeds(R); nStone += stones(R);
    }
    // 4. the bridges, the mills' races and weirs, the boats
    const RB = seeded(523);
    for (const b of bridges) bridge(b, RB);
    for (const R of W.rivers) for (const q of R.mills) millWorks(R, q);
    nBoat = boats(towns);
    // 5. the meshes, tile by tile
    const MASK = maskMat(), BANK = K.MAT;
    let nTri = 0, nMesh = 0;
    for (const t of TILES.values()) {
      if (t.bV.length) t.parts.push(triPart(t.bV, t.bC));
      if (t.parts.length) { const g = merge(t.parts); for (const p of t.parts) p.dispose(); const m = new T3.Mesh(g, BANK); m.renderOrder = ORDER; m.castShadow = m.receiveShadow = true; m.name = 'water3d'; root.add(m); nTri += g.attributes.position.count / 3; nMesh++; }
      if (t.wV.length) { const g = K.waterGeo(t.wV, new Float32Array(t.wV.length / 3).fill(1), t.wD, t.wF, t.wO); const m = new T3.Mesh(g, K.WATER_O); m.renderOrder = ORDER; m.receiveShadow = true; m.name = 'water3d'; root.add(m); nTri += t.wV.length / 9; nMesh++; }
      if (t.mV.length) { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(t.mV, 3)); g.computeBoundingSphere(); const m = new T3.Mesh(g, MASK); m.renderOrder = ORDER + 1; m.name = 'water3d-mask'; root.add(m); nTri += t.mV.length / 9; nMesh++; }
    }
    TILES = null;
    W.stats = { ms: Math.round(performance.now() - t0), rivers: W.rivers.length, km: +(nSt * STEP / 1000).toFixed(1), stations: nSt, tris: nTri, meshes: nMesh, bridges: bridges.length, fords: fords.length, mills: mills.length, islets: nIs, reeds: nReed, stones: nStone, boats: nBoat };
    return true;
  }
  W.build = build;

  // the mask: depth only, a few centimetres above the ground, over the corridor
  let MASKM = null;
  function maskMat() { if (!MASKM) MASKM = new T3.MeshBasicMaterial({ colorWrite: false, depthWrite: true, side: T3.DoubleSide, fog: false }); return MASKM; }

  // The cross-section of a side, outside in: [offset from the centre, height]. v0 a lip under the ground beyond the
  // corridor (so no crack shows at its edge), v1 the bank's top at the corridor's edge (the ground's height), v2 the
  // shoulder, v3 the slope, v4 the water's edge, v5 under the water. The four kinds are blended by their weights.
  function section(st, side, sg) {
    const C = st.C, q = st.q, bch = st.bch[side], cut = st.cut[side], g = Math.max(0, 1 - q - bch - cut), we = st.we[side], Lw = st.Lw;
    const at = (o) => [st.x + st.nx * o * sg, st.y + st.ny * o * sg];
    const p0 = at(C + 0.9), p1 = at(C);
    const y1 = hgt(p1[0], p1[1]);
    const o2 = C - (0.42 * g + 0.1 * cut + 0.05 * q + 0.55 * bch), y2 = y1 - (0.07 * g + 0.02 * cut + 0.0 * q + 0.1 * bch);
    const f3 = 0.55 * g + 0.78 * cut + 0.97 * q + 0.22 * bch, h3 = (0.42 * g + 0.16 * cut + 0.1 * q + 0.2 * bch) * Math.max(0.1, y2 - Lw);
    const o3 = lerp(o2, we, f3), y3 = Lw + h3;
    const o5 = we - (0.45 + 0.6 * bch) * (1 - q) - 0.04 * q;
    let P = [[C + 0.9, hgt(p0[0], p0[1]) - 0.45], [C, y1], [o2, y2], [o3, y3], [we, Lw + 0.015], [o5, Lw - 0.35]];
    if (st.flat > 0) { const f = sstep(0, 0.8, st.flat); P = P.map(([o, y], k) => { const [x, z] = at(o); return [o, lerp(y, hgt(x, z) - (k ? 0.08 : 0.45), f)]; }); }
    return P.map(([o, y]) => { const [x, z] = at(o); return [x, y, z]; });
  }
  // the bands' colours, outside in (band k lies between v_k and v_k+1)
  function bandColour(st, side, k, j) {
    const q = st.q, bch = st.bch[side], cut = st.cut[side], g = Math.max(0, 1 - q - bch - cut);
    const mix4 = (a, b, c, d) => _c.setRGB(a.r * g + b.r * bch + c.r * cut + d.r * q, a.g * g + b.g * bch + c.g * cut + d.g * q, a.b * g + b.b * bch + c.b * cut + d.b * q);
    if (k === 0) return _c.copy(C3.grass);
    if (k === 1) return mix4(C3.grass, C3.grass, C3.grass, C3.coping);
    if (k === 2) return mix4(C3.slope, C3.slope, C3.earth, C3.stone);
    if (k === 3) return mix4(C3.mud, j < 0.5 ? C3.gravel : C3.gravelD, C3.earthD, C3.stoneD);
    return _c.copy(C3.wet);
  }
  function laySections(R) {
    const S = R.S;
    let prev = null;
    for (let i = 0; i < S.length; i++) {
      const st = S[i];
      const sec = [section(st, 0, -1), section(st, 1, 1)];
      // the water: five points across, from under the left bank to under the right one
      const Lw = st.Lw, wl = st.we[0], wr = st.we[1], fl = sstep(0.2, 0.75, st.flat);
      const dk = Math.min(1, 0.35 + 0.65 * R.w / 8), oW = [-(wl + 0.7), -wl * 0.5, 0, wr * 0.5, wr + 0.7];
      const dW = [0, dk * 0.55 * (1 - 0.6 * st.bch[0]), dk * (1 - 0.3 * Math.max(st.bch[0], st.bch[1])), dk * 0.55 * (1 - 0.6 * st.bch[1]), 0].map(d => Math.max(0.3 * dk * fl, d * (1 - 0.6 * fl)));
      const water = oW.map(o => { const x = st.x + st.nx * o, z = st.y + st.ny * o; return [x, fl > 0 ? lerp(Lw, Math.max(hgt(x, z), hgt(st.x, st.y)) + 0.08, fl) : Lw, z]; });
      const foam = Math.min(1, st.wfoam + st.ff * 0.06);
      const mask = st.flat < 0.97 ? [-st.C, 0, st.C].map(o => { const x = st.x + st.nx * o, z = st.y + st.ny * o; return [x, hgt(x, z) + MASK_LIFT, z]; }) : null;
      const cur = { st, sec, water, dW, foam, mask };
      if (prev) {
        const T = tileOf(prev.st.x, prev.st.y), V = T.bV, Cl = T.bC;
        for (const side of [0, 1]) {
          const A = prev.sec[side], B = cur.sec[side];
          for (let k = 0; k < 5; k++) {
            const j = hash(prev.st.s * 0.37 + k * 1.7, side * 5.1), c = bandColour(prev.st, side, k, j), kk = 0.94 + j * 0.1, col = shade(c, kk);
            const a = A[k], b = A[k + 1], c2 = B[k], d = B[k + 1];
            // both triangles of the band take the band's colour; the diagonal flips now and then (no herringbone)
            const tris = hash(prev.st.s, k + side * 7) < 0.5 ? [[a, c2, b], [b, c2, d]] : [[a, c2, d], [a, d, b]];
            for (const t of tris) { const tt = side ? t : [t[0], t[2], t[1]]; for (const p of tt) { V.push(p[0], p[1], p[2]); Cl.push(col[0], col[1], col[2]); } }
          }
        }
        for (let k = 0; k < 4; k++) {                                       // the water
          const a = prev.water[k], b = prev.water[k + 1], c = cur.water[k], d = cur.water[k + 1];
          const dd = [prev.dW[k], prev.dW[k + 1], cur.dW[k], cur.dW[k + 1]], pts = [a, b, c, d];
          for (const tri of hash(prev.st.s * 0.71, k) < 0.5 ? [[0, 1, 2], [1, 3, 2]] : [[0, 1, 3], [0, 3, 2]]) for (const ix of tri) { const p = pts[ix]; T.wV.push(p[0], p[1], p[2]); T.wD.push(dd[ix]); T.wF.push(ix < 2 ? prev.st.s : st.s); T.wO.push(ix < 2 ? prev.foam : foam); }
        }
        if (prev.mask && cur.mask) for (let k = 0; k < 2; k++) { const a = prev.mask[k], b = prev.mask[k + 1], c = cur.mask[k], d = cur.mask[k + 1]; T.mV.push(...a, ...c, ...b, ...b, ...c, ...d); }
      }
      prev = cur;
    }
  }

  // ---------- islets, gravel bars, reeds ----------
  function blob(cx, cy, h, a, len, wid, top, base, colTop, colSide, R) {  // a faceted mound: a ring at the base, a ring on top, a cap
    const n = 10, ring = (k, z) => { const out = []; for (let i = 0; i < n; i++) { const t = i / n * TAU, j = 0.82 + R() * 0.3; const u = Math.cos(t) * len / 2 * k * j, v = Math.sin(t) * wid / 2 * k * j; out.push([cx + Math.cos(a) * u - Math.sin(a) * v, z + (R() - 0.5) * 0.06, cy + Math.sin(a) * u + Math.cos(a) * v]); } return out; };
    const B = ring(1, base), T = ring(0.62, top), V = [], Cl = [], put = (p, c) => { V.push(p[0], p[1], p[2]); Cl.push(c[0], c[1], c[2]); };
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, cs = shade(colSide, 0.92 + R() * 0.14); put(B[i], cs); put(T[i], cs); put(B[j], cs); put(B[j], cs); put(T[i], cs); put(T[j], cs); }
    const ctr = [cx, top + 0.08, cy]; for (let i = 0; i < n; i++) { const j = (i + 1) % n, ct = shade(colTop, 0.92 + R() * 0.14); put(T[i], ct); put(ctr, ct); put(T[j], ct); }
    void h; return triPart(V, Cl, true);
  }
  function islets(R, towns) {
    const S = R.S, RI = seeded(Math.round(S[0].x * 3 + S[0].y * 7) % 100000 + 7); let n = 0, last = -1e9;
    if (R.w < 4.5) return 0;
    for (let i = 20; i < S.length - 20; i += 4) {
      const st = S[i]; if (st.s - last < 170) continue;
      if (st.q > 0.05 || st.flat > 0 || st.mf > 0 || Math.abs(st.k) > 0.008) continue;
      let ok = true; for (let j = i - 10; j <= i + 10; j += 5) if (S[j].q > 0.05 || S[j].flat > 0 || Math.abs(S[j].k) > 0.01) ok = false;
      if (!ok || hash(st.s * 0.013, 41) < 0.45) continue;
      const big = R.w >= 7 && RI() < 0.6, len = big ? 9 + RI() * 12 : 4 + RI() * 5, wid = big ? Math.min(R.w * 0.32, 2.2 + RI() * 1.2) : Math.min(R.w * 0.22, 1.0 + RI() * 0.7);
      const off = (RI() - 0.5) * R.w * 0.18, cx = st.x + st.nx * off, cy = st.y + st.ny * off;
      const T = tileOf(cx, cy);
      if (big) {                                                            // an islet: gravel round it, grass on top
        T.parts.push(blob(cx, cy, 0, st.h, len, wid, st.Lw + 0.38, st.Lw - 0.3, C3.slope, C3.gravelD, RI));
        T.parts.push(blob(cx, cy, 0, st.h, len * 1.12, wid * 1.25, st.Lw + 0.1, st.Lw - 0.3, C3.gravel, C3.gravelD, RI));
        W.spots.islets.push({ x: cx, y: cy, h: st.h, len, wid, top: st.Lw + 0.38 });
      } else {                                                              // a gravel bar, just above the water
        T.parts.push(blob(cx, cy, 0, st.h, len, wid, st.Lw + 0.09, st.Lw - 0.3, C3.gravel, C3.gravelD, RI));
        W.spots.beaches.push({ x: cx, y: cy, h: st.h, len, wid, top: st.Lw + 0.09 });
      }
      n++; last = st.s;
    }
    void towns; return n;
  }
  // a reed: a thin three-sided blade leaning a little, written straight into the tile's bank triangles
  function reed(T, x, y, base, h, lean, ang, c) {
    const r = 0.035, tx = x + Math.cos(ang) * lean, ty = y + Math.sin(ang) * lean, top = [tx, base + h, ty], V = T.bV, Cl = T.bC;
    const B = [0, 1, 2].map(k => { const a = ang + k * TAU / 3; return [x + Math.cos(a) * r, base, y + Math.sin(a) * r]; });
    for (let k = 0; k < 3; k++) { const p = B[k], q = B[(k + 1) % 3], kk = 0.9 + k * 0.07; for (const v of [p, top, q]) { V.push(v[0], v[1], v[2]); Cl.push(c.r * kk, c.g * kk, c.b * kk); } }
  }
  // a stone at the water's edge: a squashed icosahedron, each facet its own shade, written into the tile's bank triangles
  const ICO = (() => { const g = new T3.IcosahedronGeometry(1, 0).toNonIndexed(); return Array.from(g.attributes.position.array); })();
  function rock(T, x, y, base, size, R) {
    const sx = size * (0.8 + R() * 0.5), sy = size * (0.45 + R() * 0.3), sz = size * (0.7 + R() * 0.4), a = R() * TAU, c = Math.cos(a), sn = Math.sin(a), V = T.bV, Cl = T.bC;
    for (let t = 0; t < ICO.length; t += 9) {
      const k = 0.85 + R() * 0.25, top = (ICO[t + 1] + ICO[t + 4] + ICO[t + 7]) / 3, col = top > 0.2 && R() < 0.3 ? C3.slope : C3.stone;
      for (let v = 0; v < 9; v += 3) { const px = ICO[t + v] * sx, py = ICO[t + v + 1] * sy, pz = ICO[t + v + 2] * sz; V.push(x + px * c - pz * sn, base + py, y + px * sn + pz * c); Cl.push(col.r * k, col.g * k, col.b * k); }
    }
  }
  function stones(R) {
    const S = R.S, RS = seeded(Math.round(S[0].x * 7 + S[0].y * 5) % 100000 + 23); let n = 0;
    for (let i = 3; i < S.length - 3; i += 3) {
      const st = S[i]; if (st.flat > 0.2 || st.bf > 0.3) continue;
      for (const side of [0, 1]) {
        const want = 0.12 + 0.45 * st.cut[side] + 0.25 * st.q; if (RS() > want) continue;
        const sg = side ? 1 : -1, o = st.we[side] + (RS() - 0.3) * 0.5, x = st.x + st.nx * o * sg, y = st.y + st.ny * o * sg;
        const T = tileOf(x, y), k = RS() < 0.35 ? 2 : 1;
        for (let j = 0; j < k; j++) rock(T, x + (RS() - 0.5) * 0.9 * j, y + (RS() - 0.5) * 0.9 * j, st.Lw - 0.02, (0.2 + RS() * 0.32) * (j ? 0.65 : 1), RS);
        n++;
      }
    }
    return n;
  }
  function reeds(R) {
    const S = R.S, RR = seeded(Math.round(S[0].x * 5 + S[0].y * 3) % 100000 + 11); let n = 0;
    for (let i = 2; i < S.length - 2; i += 2) {
      const st = S[i]; if (st.q > 0.2 || st.flat > 0.2 || st.mf > 0) continue;
      for (const side of [0, 1]) {
        const v = vn(st.s / 17 + side * 13, 21), want = 0.5 - 0.25 * st.bch[side] - 0.2 * (R.w < 3 ? 1 : 0);
        if (v < want + 0.1 || RR() < 0.35) continue;
        const sg = side ? 1 : -1, o = st.we[side] - 0.15 - RR() * 0.6, x = st.x + st.nx * o * sg + (RR() - 0.5) * 0.8, y = st.y + st.ny * o * sg + (RR() - 0.5) * 0.8;
        const T = tileOf(x, y), k = 4 + Math.floor(RR() * 6);
        for (let j = 0; j < k; j++) { const hr = 0.75 + RR() * 0.7, rx = x + (RR() - 0.5) * 0.7, ry = y + (RR() - 0.5) * 0.7;
          reed(T, rx, ry, st.Lw - 0.15, hr, 0.08 + RR() * 0.12, RR() * TAU, RR() < 0.5 ? C3.reed : C3.reed2);
          if (RR() < 0.25) reed(T, rx, ry, st.Lw - 0.15 + hr * 0.72, 0.24, 0.02, RR() * TAU, C3.head); }
        W.spots.reeds.push([x, y, st.Lw, 0.6]); n++;
      }
    }
    return n;
  }

  // ---------- bridges ----------
  // The river a bridge stands on, and its level there (null: no sunken river under it; country.js draws it as before)
  function riverAt(x, y) {
    let best = null, bd = 1e9;
    for (const R of W.rivers) for (let i = 0; i < R.S.length; i += 2) { const st = R.S[i], d = Math.hypot(st.x - x, st.y - y); if (d < R.hw + 4 && d < bd) { bd = d; best = { R, st }; } }
    return best;
  }
  function bridge(b, RB) {
    const q = riverAt(b.x, b.y); if (!q) return;
    const { x, y, ang, span, w } = b, c = Math.cos(ang), sn = Math.sin(ang), Ld = span + 3, Lw = q.st.Lw;
    const pt = (u, v) => [x + c * u - sn * v, y + sn * u + c * v];
    const T = tileOf(x, y), parts = T.parts, put = (g, hex, u, yy, v, ry = 0) => { const p = piece(g, hex); p.rotateY(ry); p.translate(u, yy, v); p.rotateY(-ang); p.translate(x, 0, y); parts.push(p); g.dispose(); };
    // the deck, one metre at a time on the ground (its top at hgt + 0.12, as roads3d.js reads it), and the parapets
    let topMin = 1e9;
    const timber = span < 6 || q.R.w < 3.2;
    for (let u = -Ld / 2; u < Ld / 2 - 0.01; u += 1) {
      const [px, py] = pt(u + 0.5, 0), g0 = hgt(px, py); topMin = Math.min(topMin, g0 + 0.12);
      const um = u + 0.5;
      if (timber) {
        put(box(1.02, 0.1, w), RB() < 0.5 ? '#8b6a46' : '#7f603f', um, g0 + 0.07, 0);
        for (const sz of [-1, 1]) { put(box(1.02, 0.08, 0.1), '#6f5236', um, g0 + 0.95, sz * (w / 2 - 0.05)); if (Math.abs(um - Math.round(um / 2) * 2) < 0.6) put(box(0.12, 0.85, 0.12), '#5e4630', um, g0 + 0.55, sz * (w / 2 - 0.05)); }
      } else {
        put(box(1.02, 0.5, w), RB() < 0.5 ? '#8e9196' : '#82858b', um, g0 - 0.13, 0);
        for (const sz of [-1, 1]) { put(box(1.02, 0.62, 0.34), RB() < 0.5 ? '#a8a296' : '#9c968a', um, g0 + 0.35 + 0.12 - 0.12, sz * (w / 2 + 0.12)); put(box(1.06, 0.08, 0.42), '#857f74', um, g0 + 0.69, sz * (w / 2 + 0.12)); }
      }
    }
    const half = span / 2;                                                 // the opening between the abutments (the quays)
    if (timber) {                                                          // stringers, a trestle in mid-stream, stone abutments
      for (const sz of [-0.32, 0.32]) put(box(span + 2, 0.22, 0.2), '#5e4630', 0, topMin - 0.2, sz * w);
      if (span > 3.5) for (const sz of [-1, 1]) { const hh = topMin - 0.2 - (Lw - 0.4); put(box(0.18, hh, 0.18), '#4f3b28', 0, Lw - 0.4 + hh / 2, sz * (w / 2 - 0.3)); }
      if (span > 3.5) put(box(0.16, 0.16, w), '#4f3b28', 0, topMin - 0.35, 0);
      for (const su of [-1, 1]) { const hh = topMin - 0.15 - (Lw - 0.5); put(box(1.1, hh, w + 0.5), '#8f8a7e', su * (half + 0.3), Lw - 0.5 + hh / 2, 0); }
      return;
    }
    // the faces: a wall from the parapet's foot down into the water, with the arches cut out of it
    const n = span >= 11 ? 3 : span >= 7.5 ? 2 : 1, pw = n > 1 ? Math.min(1.1, span * 0.09) : 0, a = (span - (n - 1) * pw) / n;
    const ys = Lw + 0.25, yc = topMin - 0.55, rise = Math.max(0.35, yc - ys), bot = Lw - 0.45;
    const arcs = [];
    for (let k = 0; k < n; k++) {
      const uL = -half + k * (a + pw), uR = uL + a, um = (uL + uR) / 2, P = [];
      const R = rise >= a / 2 ? a / 2 : (a * a / 4 + rise * rise) / (2 * rise), yC = rise >= a / 2 ? yc - a / 2 : yc - R, t0 = Math.asin(Math.min(1, a / 2 / R));
      for (let i = 0; i <= 10; i++) { const t = -t0 + 2 * t0 * i / 10; P.push([um + Math.sin(t) * R, Math.max(ys, yC + Math.cos(t) * R)]); }
      arcs.push({ uL, uR, um, P, R, yC });
    }
    const top = topMin - 0.02, Lh = half + 1.5, vf = w / 2 + 0.28;
    const outline = [[-Lh, bot], [-Lh, top], [Lh, top], [Lh, bot]];
    for (let k = n - 1; k >= 0; k--) { const A = arcs[k]; outline.push([A.uR, bot], [A.uR, ys]); for (let i = A.P.length - 1; i >= 0; i--) outline.push(A.P[i]); outline.push([A.uL, ys], [A.uL, bot]); }
    const tri = T3.ShapeUtils.triangulateShape(outline.map(p => new T3.Vector2(p[0], p[1])), []);
    const V = [], Cl = [], cs = new T3.Color('#9d978a'), push = (u, yy, v, col) => { const [px, py] = pt(u, v); V.push(px, yy, py); Cl.push(col[0], col[1], col[2]); };
    for (const sz of [-1, 1]) for (const t of tri) { const col = shade(cs, 0.92 + RB() * 0.12); for (const k of [0, 1, 2]) push(outline[t[k]][0], outline[t[k]][1], sz * vf, col); }
    // the vaults (dark under the arch), the piers' inner faces, the voussoir rings, the cutwaters
    const dark = new T3.Color('#5f5c55'), ring = new T3.Color('#b7b1a3');
    for (const A of arcs) {
      const Q = [[A.uL, bot], [A.uL, ys], ...A.P, [A.uR, ys], [A.uR, bot]];
      for (let i = 1; i < Q.length; i++) { const p = Q[i - 1], r = Q[i], col = shade(dark, 0.85 + 0.3 * Math.min(1, Math.max(0, (Math.min(p[1], r[1]) - ys) / Math.max(0.3, yc - ys))));
        push(p[0], p[1], -vf, col); push(r[0], r[1], -vf, col); push(p[0], p[1], vf, col); push(p[0], p[1], vf, col); push(r[0], r[1], -vf, col); push(r[0], r[1], vf, col); }
      for (const sz of [-1, 1]) for (let i = 1; i < A.P.length; i++) {   // the ring of voussoirs, 0.3 m wide, proud of the face
        const p = A.P[i - 1], r = A.P[i], d = (pp) => { const du = pp[0] - A.um, dy = pp[1] - A.yC, l = Math.hypot(du, dy) || 1; return [pp[0] + du / l * 0.3, pp[1] + dy / l * 0.3]; };
        const po = d(p), ro = d(r), v = sz * (vf + 0.03), col = shade(ring, 0.93 + (i % 2) * 0.08), ord = [[p, po, r], [r, po, ro]];
        for (const t of ord) for (const pp of t) push(pp[0], pp[1], v, col);
      }
    }
    parts.push(triPart(V, Cl, true));
    for (let k = 1; k < n; k++) {                                          // the piers' cutwaters, pointed against the stream both ways
      const um = (arcs[k - 1].uR + arcs[k].uL) / 2, hh = ys + 0.35 - bot;
      for (const sz of [-1, 1]) { const g = new T3.CylinderGeometry(0.02, pw * 0.72, hh, 3); g.rotateY(sz > 0 ? Math.PI / 2 : -Math.PI / 2); put(g, '#8f897d', um, bot + hh / 2, sz * (vf + 0.3));
        const cap = new T3.ConeGeometry(pw * 0.72, 0.6, 3); cap.rotateY(sz > 0 ? Math.PI / 2 : -Math.PI / 2); put(cap, '#a39d90', um, ys + 0.65, sz * (vf + 0.3)); }
    }
    for (const sz of [-1, 1]) put(box(Ld, 0.14, 0.14), '#b0aa9c', 0, topMin - 0.1, sz * (vf + 0.04));   // the string course under the parapet
    // the wing walls: at each end the parapets turn outwards and step down to the bank, ending in a pier
    for (const su of [-1, 1]) for (const sz of [-1, 1]) {
      const al = 0.62, len = 2.4, dx = su * Math.cos(al), dz = sz * Math.sin(al), u0 = su * (Ld / 2 - 0.05), v0 = sz * (w / 2 + 0.12), phi = Math.atan2(-dz, dx);
      const cu = u0 + dx * len / 2, cv = v0 + dz * len / 2, eu = u0 + dx * len, ev = v0 + dz * len, [wx, wy] = pt(cu, cv), [qx, qy] = pt(eu, ev), gw = hgt(wx, wy), gq = hgt(qx, qy);
      put(box(len + 0.2, 1.05, 0.34), RB() < 0.5 ? '#a8a296' : '#9c968a', cu, gw + 0.02, cv, phi); put(box(len + 0.24, 0.08, 0.42), '#857f74', cu, gw + 0.58, cv, phi);
      put(box(0.5, 0.95, 0.5), '#8f8a7e', eu + dx * 0.1, gq + 0.3, ev + dz * 0.1); put(box(0.58, 0.1, 0.58), '#857f74', eu + dx * 0.1, gq + 0.82, ev + dz * 0.1);
    }
  }

  // ---------- the mills: the race, the weir, the wheel (moving: built by country.js K.live through W.mill) ----------
  function millFrame(R, q) {
    const st = R.S[q.i], m = q.m, side = ((m.x - st.x) * st.nx + (m.y - st.y) * st.ny) >= 0 ? 1 : 0, sg = side ? 1 : -1;
    return { st, side, sg, we: st.we[side] };
  }
  function millWorks(R, q) {
    const { st, side, sg, we } = millFrame(R, q), S = R.S, RM = seeded(q.i + 5), Lw = st.Lw;
    const at = (i, o) => { const s = S[Math.max(0, Math.min(S.length - 1, i))]; return [s.x + s.nx * o * sg, s.y + s.ny * o * sg, s]; };
    const T = tileOf(st.x, st.y);
    // the race: two low stone walls along the bank, the wheel between them
    for (const o of [we - 0.2, we - 2.9]) for (let i = q.i - 4; i < q.i + 3; i++) {   // stone by stone, just above the water
      const [x0, y0, s0] = at(i, o), [x1, y1] = at(i + 1, o), L = Math.hypot(x1 - x0, y1 - y0), hh = 0.75 + 0.06 * RM();
      const g = box(L + 0.04, hh, 0.42), p = piece(g, RM() < 0.5 ? '#76726a' : '#6a665f'); g.dispose(); p.rotateY(-Math.atan2(y1 - y0, x1 - x0)); p.translate((x0 + x1) / 2, s0.Lw - 0.5 + hh / 2, (y0 + y1) / 2); T.parts.push(p);
    }
    // the weir: a band of stones across the river from the race's outer wall to the far bank, where the water falls
    const iw = q.i - 7, sw = S[Math.max(0, iw)];
    for (let o = -(sw.we[1 - side]) - 0.3; o < we - 2.9; o += 0.55) {
      const x = sw.x + sw.nx * o * sg, y = sw.y + sw.ny * o * sg, g = new T3.IcosahedronGeometry(0.42, 0); g.scale(1, 0.5, 1.4); g.rotateY(RM() * TAU);
      const p = piece(g, RM() < 0.5 ? '#9b968b' : '#878276'); g.dispose(); p.rotateY(-sw.h); p.translate(x, sw.Lw - 0.05, y); T.parts.push(p);
    }
    // the mill house's place on the bank (spots.mills): the villages draw it there
    const ho = st.C + 4.2, hx = st.x + st.nx * ho * sg, hy = st.y + st.ny * ho * sg;
    W.spots.mills.push({ x: hx, y: hy, rot: st.h, w: 8, d: 6.5, side: sg, wheel: { x: st.x + st.nx * (we - 1.55) * sg, y: st.y + st.ny * (we - 1.55) * sg, h: st.h, level: Lw }, weir: { x: sw.x, y: sw.y }, m: q.m });
  }
  const FOAM_M = new T3.MeshLambertMaterial({ color: '#e8ece6', flatShading: true });
  W.mill = function (m, root) {
    for (const R of W.rivers || []) for (const q of R.mills) if (q.m === m) {
      const { st, sg, we } = millFrame(R, q), RW = 1.9, G = new T3.Group(), wheel = [];
      for (const sz of [-0.5, 0.5]) { const t = new T3.TorusGeometry(RW, 0.08, 4, 18); t.translate(0, 0, sz); wheel.push(piece(t, '#6b4a2b')); t.dispose(); }
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, g = box(0.5, 0.06, 1.1); wheel.push(piece(g, '#7a5734', Math.cos(a) * (RW - 0.12), Math.sin(a) * (RW - 0.12), 0, 0, 0, a)); g.dispose(); }
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, g = cyl(0.05, 0.05, RW, 4); g.translate(0, RW / 2, 0); g.rotateZ(a - Math.PI / 2); wheel.push(piece(g, '#5e4630')); g.dispose(); }
      { const g = cyl(0.13, 0.13, 3.2, 8); g.rotateX(Math.PI / 2); wheel.push(piece(g, '#3d3a36')); g.dispose(); }
      const mesh = (parts) => { const mm = new T3.Mesh(merge(parts), K.MAT); mm.castShadow = mm.receiveShadow = true; mm.renderOrder = ORDER; for (const p of parts) p.dispose(); return mm; };
      const S2 = new T3.Group(); S2.position.set(0, 0, 0); S2.add(mesh(wheel)); G.add(S2);
      const wx = st.x + st.nx * (we - 1.55) * sg, wy = st.y + st.ny * (we - 1.55) * sg;
      G.position.set(wx, st.Lw + RW - 0.55, wy); G.rotation.y = -st.h; root.add(G);
      const F = new T3.Group(); G.add(F); const foam = [], RF = seeded(83);
      for (let i = 0; i < 7; i++) { const g = new T3.IcosahedronGeometry(0.3 + RF() * 0.22, 0); g.scale(1.3, 0.35, 1); const f = new T3.Mesh(g, FOAM_M); f.renderOrder = ORDER;
        f.position.set((RF() - 0.5) * 2.6, -RW + 0.55 + 0.05, (RF() - 0.5) * 1.3); F.add(f); foam.push({ f, ph: RF() * TAU, sp: 1.5 + RF() * 1.5 }); }
      F.position.y = 1.12 - RW;                                              // K.tick (country.js) keeps each puff near -0.55 in this group: on the water
      return { G, spin: S2, rate: -0.9 * sg, axis: 'z', foam };
    }
    return null;
  };

  // ---------- boats: a barge at each town's quay, rowing boats drawn up here and there ----------
  function hull(len, beam, dep, hex, deckHex) {                           // a faceted hull: pointed bow, square stern, a deck
    const H = [[-len / 2, 0.7], [-len * 0.3, 1], [len * 0.25, 1], [len * 0.42, 0.62], [len / 2, 0]], V = [], Cl = [], c1 = new T3.Color(hex), c2 = new T3.Color(deckHex);
    const top = H.map(([u, k]) => [[u, dep, beam / 2 * k], [u, dep, -beam / 2 * k]]), bot = H.map(([u, k]) => [[u * 0.94, 0, beam / 2 * k * 0.62], [u * 0.94, 0, -beam / 2 * k * 0.62]]);
    const put = (p, c) => { V.push(p[0], p[1], p[2]); Cl.push(c.r, c.g, c.b); };
    for (let i = 1; i < H.length; i++) for (const s of [0, 1]) { const a = top[i - 1][s], b = top[i][s], c = bot[i - 1][s], d = bot[i][s], f = s ? [[a, c, b], [b, c, d]] : [[a, b, c], [b, d, c]]; const col = c1.clone().multiplyScalar(0.9 + 0.1 * s); for (const t of f) for (const p of t) put(p, col); }
    for (let i = 1; i < H.length; i++) { const a = top[i - 1][0], b = top[i][0], c = top[i - 1][1], d = top[i][1]; for (const t of [[a, c, b], [b, c, d]]) for (const p of t) put(p, c2); }
    { const a = top[0][0], b = top[0][1], c = bot[0][0], d = bot[0][1]; for (const t of [[a, b, c], [b, d, c]]) for (const p of t) put(p, c1); }   // the transom
    for (let i = 1; i < H.length; i++) { const a = bot[i - 1][0], b = bot[i][0], c = bot[i - 1][1], d = bot[i][1]; for (const t of [[a, b, c], [b, d, c]]) for (const p of t) put(p, c1); }
    return triPart(V, Cl, true);
  }
  function placeBoat(g, x, y, yy, h) { g.rotateY(-h); g.translate(x, yy, y); tileOf(x, y).parts.push(g); }
  function boats(towns) {
    let n = 0; const RB = seeded(919);
    for (const R of W.rivers) {
      if (R.w < 4.5) continue;
      // a barge where the river runs through a town, along a quay, away from the bridges
      for (const t of towns) {
        let best = -1, bd = 1e9;
        for (let i = 10; i < R.S.length - 10; i += 3) { const st = R.S[i]; if (st.q < 0.8 || st.bf > 0.05 || st.mf > 0) continue; const d = Math.hypot(st.x - t.x, st.y - t.y); if (d < (t.r || 30) + 30 && d < bd) { bd = d; best = i; } }
        if (best < 0) continue;
        const st = R.S[best], side = RB() < 0.5 ? 0 : 1, sg = side ? 1 : -1, o = st.we[side] - 1.5, x = st.x + st.nx * o * sg, y = st.y + st.ny * o * sg;
        const L = Math.min(13, 6 + R.w), parts = [hull(L, 2.5, 0.9, '#5d4a37', '#8a7456')];
        const cab = box(2.2, 1.1, 1.8), p = piece(cab, '#7d6a52', -L * 0.32, 1.4, 0); cab.dispose(); parts.push(p);
        const rf = box(2.5, 0.12, 2.1), pr = piece(rf, '#5a4c3e', -L * 0.32, 2.0, 0); rf.dispose(); parts.push(pr);
        for (let k = 0; k < 3; k++) { const cr = box(0.9, 0.6, 0.9), pc = piece(cr, k % 2 ? '#8f7650' : '#a08860', L * 0.05 + k * 1.1, 1.2, (RB() - 0.5) * 0.6); cr.dispose(); parts.push(pc); }
        const g = merge(parts); for (const q of parts) q.dispose();
        placeBoat(g, x, y, st.Lw - 0.35, st.h); W.spots.boats.push({ k: 'barge', x, y, h: st.h }); n++;
      }
      // rowing boats drawn up on a beach, or moored by a bank, every few hundred metres
      let last = -1e9;
      for (let i = 10; i < R.S.length - 10; i += 5) {
        const st = R.S[i]; if (st.s - last < 380 || st.q > 0.3 || st.flat > 0 || st.bf > 0 || hash(st.s * 0.021, 77) < 0.55) continue;
        const side = st.bch[0] > st.bch[1] ? 0 : 1, sg = side ? 1 : -1, o = st.we[side] - 0.9, x = st.x + st.nx * o * sg, y = st.y + st.ny * o * sg;
        const parts = [hull(4.2, 1.35, 0.5, '#6a503a', '#8d7559')]; const oar = box(2.6, 0.05, 0.1); parts.push(piece(oar, '#7a5c3c', 0.2, 0.55, 0.3, 0, 0.3, 0)); oar.dispose();
        const g = merge(parts); for (const q of parts) q.dispose();
        placeBoat(g, x, y, st.Lw - 0.18, st.h + (RB() - 0.5) * 0.5); W.spots.boats.push({ k: 'boat', x, y, h: st.h }); n++; last = st.s;
      }
    }
    return n;
  }
})();
