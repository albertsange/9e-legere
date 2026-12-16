// 9e Simulator · web3d prototype: the map items the level-10 prototype did not draw, and the country round the map.
// - Water: rivers (a faceted ribbon on sand banks, with reeds), fords (flat stepping stones), the bridge, ponds.
// - The drill square (plaza) and fields (arable furrows, marsh) painted on the ground; benchmarks and letters.
// - Dry-stone walls along the web's wall lines.
// - Tents (A.tent) as troop tents, entrance towards the corridor.
// - Level 1, "Camp du 9e Léger" (owner 2026-11-23, scripts/levels/camp_layout.gd): an earth square bounded by
//   troop tents with the officer's tent at the back, the camp's kitchen, sutler, laundry, arms and logistics, and
//   more company streets of tents outside the map. Visual only: the web obstacles are unchanged.
// - Out of the map: a patchwork of fields and copses on the hills (owner: a wider country).
// Every prop is built from a few vertex-coloured boxes, cylinders and cones and merged into one mesh per level.
(() => {
  'use strict';
  const K = window.V3D_KIT; if (!K) return;
  const { T3, piece, merge, box, cyl, MAT, hgt, seeded } = K;
  const TAU = Math.PI * 2;

  // ---------- geometry helpers ----------
  const _up = new T3.Vector3(0, 1, 0), _d = new T3.Vector3(), _qq = new T3.Quaternion();
  function rod(r, hex, a, b, seg = 5) {                                     // a cylinder from point a to point b (local [x, y, z])
    _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = _d.length() || 1e-3;
    const g = cyl(r, r, len, seg); _qq.setFromUnitVectors(_up, _d.normalize()); g.applyQuaternion(_qq);
    g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    return piece(g, hex);
  }
  function prism(L, W, H) {                                                 // a ridge tent / gable: ridge along x
    const a = [-L / 2, 0, -W / 2], b = [L / 2, 0, -W / 2], c = [L / 2, H, 0], d = [-L / 2, H, 0], e = [-L / 2, 0, W / 2], f = [L / 2, 0, W / 2];
    const t = (p, q, r) => [...p, ...q, ...r], g = new T3.BufferGeometry();
    g.setAttribute('position', new T3.Float32BufferAttribute([...t(a, d, c), ...t(a, c, b), ...t(e, f, c), ...t(e, c, d), ...t(a, e, d), ...t(b, c, f)], 3));
    g.computeVertexNormals(); return g;
  }
  function tri(p0, p1, p2) { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute([...p0, ...p1, ...p2], 3)); g.computeVertexNormals(); return g; }
  // Places local parts (local +x = the prop's front/door) at web point (x, y), the front facing web angle `door`.
  function at(parts, out, x, y, door = 0, dy = 0) {
    const g0 = hgt(x, y) + dy;
    for (const g of parts) { g.rotateY(-door); g.translate(x, g0, y); out.push(g); }
  }

  // ---------- props (local +x = front) ----------
  const CANVAS = '#ece4cd', CANVAS2 = '#dcd2b8', WOOD = '#8a5e38', WOOD2 = '#6b4a2b', STONE = '#a7a196', IRON = '#3b3b40';
  const P = {
    // a troop tent of the 1790s (owner, 15 December 2026: the old one was a bare prism): a ridge tent of canvas on two
    // uprights and a ridge pole, low side walls, a roof that sags a little between the poles, a rounded apse at the back
    // (the web's tent: 1.39 W long and an apse of 0.43 W), the door's two flaps tied back, the canvas soiled at its foot,
    // guy lines to pegs. L is the whole length (the apse included), front (the door) at +x.
    troopTent(L = 3.34, W = 2.5, H = 1.75) {
      const La = L * 0.236, xa = -L / 2 + La, xf = L / 2, hw = 0.32, hz = W / 2, sag = 0.05, out = [];
      const C1 = '#e9e1c8', C2 = '#ddd3b7', SOIL = '#b3a585', DOOR = '#3d3326', ROPE = '#8b806a';
      const tw = (a, b, c, hex) => { out.push(piece(tri(a, b, c), hex), piece(tri(a, c, b), hex)); };   // both windings: seen from either side
      const quad = (a, b, c, d, hex) => { tw(a, b, c, hex); tw(a, c, d, hex); };
      const roofY = t => hw + (H - hw) * t;                                   // t: 0 at the eave, 1 at the ridge
      // the body: the walls, the soiled foot, and each side of the roof in two strips with a crease that sags
      for (const s of [-1, 1]) {
        const z = s * hz, zm = s * hz * 0.5, ym = roofY(0.5) - sag;
        quad([xa, 0.1, z], [xf, 0.1, z], [xf, hw, z], [xa, hw, z], C2);
        quad([xa, 0, z * 1.01], [xf, 0, z * 1.01], [xf, 0.1, z * 1.01], [xa, 0.1, z * 1.01], SOIL);
        quad([xa, hw, z], [xf, hw, z], [xf, ym, zm], [xa, ym, zm], s < 0 ? C1 : C2);
        quad([xa, ym, zm], [xf, ym, zm], [xf, H, 0], [xa, H, 0], s < 0 ? C1 : C2);
      }
      // the front: the gable round the door, the door dark, its two flaps folded back against the walls
      const yd = H * 0.86, zd = hz * 0.42;
      tw([xf, hw, hz], [xf, 0, hz], [xf, 0, zd], C2); tw([xf, hw, -hz], [xf, 0, -zd], [xf, 0, -hz], C2);
      tw([xf, hw, hz], [xf, 0, zd], [xf, yd, 0], C2); tw([xf, hw, -hz], [xf, yd, 0], [xf, 0, -zd], C2);
      tw([xf, hw, hz], [xf, yd, 0], [xf, H, 0], C2); tw([xf, hw, -hz], [xf, H, 0], [xf, yd, 0], C2);
      tw([xf - 0.02, 0, zd], [xf - 0.02, 0, -zd], [xf - 0.02, yd, 0], DOOR);
      for (const s of [-1, 1]) tw([xf, yd, 0], [xf, 0, s * zd], [xf + 0.32, 0.05, s * (zd + 0.5)], C1);
      // the apse: a half cone from the ridge's end and the back eaves round to the back of the tent
      const N = 6, ring = [], foot = [];
      for (let k = 0; k <= N; k++) { const a = -Math.PI / 2 + Math.PI * k / N, x = xa - Math.cos(a) * La, z = Math.sin(a) * hz;
        ring.push([x, hw, z]); foot.push([x, 0, z]); }
      for (let k = 0; k < N; k++) {
        tw(ring[k], [xa, H, 0], ring[k + 1], k < N / 2 ? C2 : C1);
        quad(foot[k], foot[k + 1], ring[k + 1], ring[k], C2);
      }
      // the poles, the ridge pole standing a little proud, a finial on the front upright
      out.push(rod(0.03, WOOD2, [xf + 0.03, 0, 0], [xf + 0.03, H + 0.22, 0]), rod(0.03, WOOD2, [xa, 0, 0], [xa, H + 0.12, 0]),
        rod(0.025, WOOD2, [xa - 0.1, H + 0.02, 0], [xf + 0.1, H + 0.02, 0]), piece(box(0.07, 0.07, 0.07), WOOD, xf + 0.03, H + 0.25, 0));
      // the guy lines: from the front upright, and from the eaves at each corner and mid-side, to their pegs
      const peg = (x, z) => out.push(piece(box(0.05, 0.16, 0.05), WOOD2, x, 0.05, z));
      out.push(rod(0.008, ROPE, [xf + 0.03, H + 0.15, 0], [xf + 1.15, 0.04, 0], 3)); peg(xf + 1.15, 0);
      for (const s of [-1, 1]) for (const x of [xa + 0.05, (xa + xf) / 2, xf - 0.05]) { const zp = s * (hz + 0.75); out.push(rod(0.007, ROPE, [x, hw + 0.02, s * hz], [x, 0.04, zp], 3)); peg(x, zp); }
      return out;
    },
    officerTent() {                                                          // a marquee: walls, hipped roof, red valance
      const roof = new T3.ConeGeometry(1, 1.5, 4, 1); roof.rotateY(Math.PI / 4); roof.scale(5.0 / 2 / 0.7071, 1, 3.9 / 2 / 0.7071);
      return [piece(box(4.7, 1.6, 3.6), '#f3ecda', 0, 0.8, 0), piece(roof, CANVAS, 0, 1.6 + 0.75, 0),
        piece(box(4.85, 0.22, 3.75), '#b0392e', 0, 1.52, 0), piece(box(0.06, 1.45, 1.1), '#5a4632', 2.36, 0.73, 0),
        rod(0.04, WOOD2, [0, 2.9, 0], [0, 3.6, 0]), piece(box(0.02, 0.32, 0.5), '#1f3a78', 0, 3.42, 0.27)];
    },
    bellTent() { return [piece(new T3.ConeGeometry(1.7, 2.7, 10), CANVAS, 0, 1.35, 0), piece(tri([1.55, 0, 0.45], [1.55, 0, -0.45], [1.2, 1.3, 0]), '#4a3c2c'), rod(0.035, WOOD2, [0, 2.5, 0], [0, 3.0, 0])]; },
    armsStack() {                                                            // three muskets leaning together, bayonets up
      const out = [];
      for (let k = 0; k < 3; k++) { const a = k * TAU / 3, bx = Math.cos(a) * 0.42, bz = Math.sin(a) * 0.42;
        out.push(rod(0.028, WOOD2, [bx, 0, bz], [bx * 0.12, 1.45, bz * 0.12]), rod(0.012, '#c9ccd2', [bx * 0.12, 1.45, bz * 0.12], [-bx * 0.1, 1.85, -bz * 0.1])); }
      return out;
    },
    campfire() {
      const out = [];
      for (let k = 0; k < 8; k++) { const a = k * TAU / 8; out.push(piece(new T3.IcosahedronGeometry(0.15, 0), '#8f8a80', Math.cos(a) * 0.55, 0.08, Math.sin(a) * 0.55)); }
      out.push(rod(0.07, '#5b3b22', [-0.4, 0.1, -0.15], [0.4, 0.18, 0.15]), rod(0.07, '#5b3b22', [-0.3, 0.12, 0.35], [0.3, 0.2, -0.35]), piece(cyl(0.38, 0.42, 0.05, 8), '#3d3530', 0, 0.03, 0));
      return out;
    },
    flame() { return [piece(new T3.ConeGeometry(0.28, 0.75, 6), '#ff8a2a', 0, 0.45, 0), piece(new T3.ConeGeometry(0.16, 0.5, 6), '#ffd25a', 0.05, 0.42, 0.04)]; },
    cauldron() { return [rod(0.035, WOOD2, [0, 0, -0.75], [0, 1.25, -0.75]), rod(0.035, WOOD2, [0, 0, 0.75], [0, 1.25, 0.75]), rod(0.025, IRON, [0, 1.2, -0.8], [0, 1.2, 0.8]),
      rod(0.01, IRON, [0, 1.2, 0], [0, 0.7, 0]), (() => { const g = new T3.IcosahedronGeometry(0.3, 1); g.scale(1, 0.8, 1); return piece(g, '#2b2b2e', 0, 0.55, 0); })()]; },
    table(w = 1.8, d = 0.8) {
      const out = [piece(box(w, 0.07, d), '#9a7650', 0, 0.76, 0)];
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) out.push(rod(0.035, WOOD2, [sx * (w / 2 - 0.1), 0, sz * (d / 2 - 0.1)], [sx * (w / 2 - 0.1), 0.74, sz * (d / 2 - 0.1)]));
      return out;
    },
    benches(w = 1.8) { const out = []; for (const sz of [-0.75, 0.75]) { out.push(piece(box(w, 0.06, 0.3), '#8d6b47', 0, 0.45, sz)); for (const sx of [-1, 1]) out.push(piece(box(0.06, 0.43, 0.25), WOOD2, sx * (w / 2 - 0.15), 0.21, sz)); } return out; },
    barrel(x = 0, z = 0, y = 0) { return [piece(cyl(0.3, 0.3, 0.86, 9), WOOD, x, y + 0.43, z), piece(cyl(0.315, 0.315, 0.06, 9), IRON, x, y + 0.2, z), piece(cyl(0.315, 0.315, 0.06, 9), IRON, x, y + 0.66, z), piece(cyl(0.27, 0.27, 0.02, 9), '#6e4b2d', x, y + 0.87, z)]; },
    barrels() { return [...P.barrel(0, 0), ...P.barrel(0.66, 0.1), ...P.barrel(0.3, 0.6), ...P.barrel(0.33, 0.3, 0.86)]; },
    crates() { return [piece(box(0.7, 0.6, 0.7), '#b08a58', 0, 0.3, 0), piece(box(0.7, 0.6, 0.7), '#a27e4f', 0.78, 0.3, 0.05, 0, 0.2, 0), piece(box(0.6, 0.5, 0.6), '#b8955f', 0.35, 0.86, 0.05, 0, 0.5, 0)]; },
    hay() { const out = []; for (const [x, y, z] of [[0, 0.24, 0], [0, 0.24, 0.6], [0, 0.72, 0.3], [1.15, 0.24, 0.3]]) out.push(piece(box(1.1, 0.46, 0.56), '#d6bd6b', x, y, z)); return out; },
    calvary() {                                                              // a wayside cross on a stepped stone base, at a crossroads
      return [piece(box(1.3, 0.3, 1.3), STONE, 0, 0.15, 0), piece(box(0.9, 0.3, 0.9), '#b3ada2', 0, 0.45, 0), piece(box(0.16, 3.0, 0.16), WOOD2, 0, 2.0, 0),
        piece(box(0.14, 0.14, 1.25), WOOD2, 0, 2.85, 0), piece(box(0.05, 0.5, 0.3), '#d9d2c2', 0.1, 2.55, 0)];
    },
    signpost() {                                                             // a fingerpost: two arms, one to each road
      return [rod(0.06, WOOD2, [0, 0, 0], [0, 2.3, 0]), piece(box(1.1, 0.24, 0.05), '#e8dfc6', 0.5, 2.05, 0), piece(box(0.05, 0.24, 1.0), '#e8dfc6', 0, 1.72, -0.45)];
    },
    sack() { const g = new T3.IcosahedronGeometry(0.32, 0); g.scale(1, 1.25, 0.9); return [piece(g, '#cbb995', 0, 0.36, 0), piece(g.clone(), '#c2ae86', 0.5, 0.32, 0.2)]; },
    woodpile() { const out = []; for (let r = 0; r < 3; r++) for (let k = 0; k < 4 - r; k++) out.push(rod(0.11, k % 2 ? '#8b6040' : '#7a5232', [-0.7, 0.12 + r * 0.2, -0.33 + k * 0.22 + r * 0.11], [0.7, 0.12 + r * 0.2, -0.33 + k * 0.22 + r * 0.11], 6)); return out; },
    block() { return [piece(cyl(0.26, 0.3, 0.45, 8), '#8a6440', 0, 0.22, 0), rod(0.02, WOOD2, [0, 0.45, 0], [0.18, 0.95, 0.1]), piece(box(0.06, 0.16, 0.2), '#7d8088', 0.12, 0.62, 0.06, 0, 0, 0.4)]; },
    stall() {                                                                // the sutler's stall: counter, poles, striped awning
      const out = [piece(box(2.4, 0.95, 0.7), '#9a7349', 0, 0.48, 0), piece(box(2.5, 0.06, 0.8), '#b48a5a', 0, 0.98, 0)];
      for (const sx of [-1.15, 1.15]) for (const sz of [-0.3, 0.9]) out.push(rod(0.04, WOOD2, [sx, 0, sz], [sx, sz > 0 ? 2.0 : 2.3, sz]));
      for (let k = 0; k < 6; k++) out.push(piece(box(0.42, 0.04, 1.45), k % 2 ? '#f2ece0' : '#b0392e', -1.05 + k * 0.42, 2.17, 0.3, Math.atan2(0.3, 1.2), 0, 0));
      out.push(...P.barrel(-0.6, -0.75), piece(box(0.4, 0.3, 0.3), '#c9b37e', 0.5, 1.15, 0));
      return out;
    },
    laundry() {
      const out = [rod(0.04, WOOD2, [-2, 0, 0], [-2, 1.9, 0]), rod(0.04, WOOD2, [2, 0, 0], [2, 1.9, 0]), rod(0.008, '#d8d2c2', [-2, 1.85, 0], [2, 1.8, 0], 3)];
      [['#f4f1e8', -1.4, 0.7], ['#c8d4e4', -0.6, 0.5], ['#f4f1e8', 0.2, 0.8], ['#e7d9bd', 1.1, 0.6]].forEach(([c, x, h]) => out.push(piece(box(0.55, h, 0.02), c, x, 1.82 - h / 2, 0)));
      return out;
    },
    tub() { return [piece(cyl(0.5, 0.42, 0.36, 10), '#8a6440', 0, 0.18, 0), piece(cyl(0.44, 0.44, 0.02, 10), '#9dbdc8', 0, 0.33, 0)]; },
    cart() {                                                                 // a two-wheeled cart, shafts forward (+x)
      const out = [piece(box(2.5, 0.12, 1.4), '#8d6a45', 0, 0.85, 0)];
      for (const sz of [-0.68, 0.68]) out.push(piece(box(2.5, 0.4, 0.06), '#7a5a3a', 0, 1.1, sz));
      out.push(piece(box(0.06, 0.4, 1.4), '#7a5a3a', -1.22, 1.1, 0));
      for (const sz of [-0.8, 0.8]) { out.push(piece(cyl(0.55, 0.55, 0.08, 12), '#5d4430', -0.2, 0.55, sz, Math.PI / 2, 0, 0), piece(cyl(0.12, 0.12, 0.12, 6), IRON, -0.2, 0.55, sz, Math.PI / 2, 0, 0));
        out.push(rod(0.04, WOOD2, [1.2, 0.85, sz * 0.6], [3.0, 0.5, sz * 0.55])); }
      out.push(...P.barrel(-0.5, 0.2, 0.91), piece(box(0.6, 0.45, 0.6), '#b08a58', 0.5, 1.15, -0.2));
      return out;
    }
  };

  K.PROPS = P;                                                              // other scripts may add props of their own (shops.js: the shopfronts)

  // ---------- level 1: the camp (port of camp_layout.gd) ----------
  const TROOP_HALF = 1.67, STREET = 3.4;
  const isCamp = (items) => items.some(it => it._k === 'label' && it._a[0] === 'Camp du 9e Léger');
  function campProps() {
    const props = [], add = (k, x, y, door = 0) => props.push([k, x, y, door]);
    for (const y of [7.65, 11.2, 14.75, 18.3]) { add('troopTent', 4.0 - TROOP_HALF, y, 0); add('troopTent', 15.0 + TROOP_HALF, y, Math.PI); }
    add('officerTent', 9.5, 6.0 - 4.73 / 2, Math.PI / 2);
    add('troopTent', 5.0, 6.0 - TROOP_HALF, Math.PI / 2); add('troopTent', 14.0, 6.0 - TROOP_HALF, Math.PI / 2);
    add('troopTent', 6.2, 31.4, 0); add('troopTent', 6.2, 34.9, 0);
    add('bellTent', 19.4, 23.0, Math.PI / 2); add('armsStack', 17.6, 25.2, 0.3); add('armsStack', 21.4, 24.9, -0.6);
    add('campfire', 5.0, 39.6); add('flame', 5.0, 39.6); add('cauldron', 5.0, 39.6); add('table', 7.6, 38.4, 2.9); add('barrel', 7.0, 41.6, 1.0);
    add('woodpile', 2.0, 40.6, 0.3); add('block', 2.9, 38.0, 0.5); add('stall', 11.4, 39.4, Math.PI / 2); add('table', 14.2, 39.2, 1.8); add('benches', 14.2, 39.2, 1.8);
    add('barrels', 15.6, 41.8, -0.5); add('laundry', 9.6, 42.6, 0.1); add('tub', 11.2, 42.4);
    add('cart', 42.2, 30.0, Math.PI / 2); add('barrels', 42.6, 33.6, 0.2); add('crates', 42.4, 36.1, 0.4); add('hay', 42.6, 38.6, 0.5); add('sack', 41.6, 40.4);
    for (const sx of [-22, -10, 2, 14, 26, 38]) {                            // company streets outside the map, north
      for (let k = 1; k < 7; k++) { const y = -7 - 4 * k; add('troopTent', sx - STREET / 2 - TROOP_HALF, y, 0); add('troopTent', sx + STREET / 2 + TROOP_HALF, y, Math.PI); }
      add('campfire', sx, -7.5); add('flame', sx, -7.5); add('armsStack', sx + 3.6, -4.6, 0.4);
    }
    for (const sy of [6, 18, 30, 42]) {                                       // and west
      for (let k = 1; k < 7; k++) { const x = -7 - 4 * k; add('troopTent', x, sy - STREET / 2 - TROOP_HALF, Math.PI / 2); add('troopTent', x, sy + STREET / 2 + TROOP_HALF, -Math.PI / 2); }
      add('campfire', -7.5, sy); add('flame', -7.5, sy);
    }
    return props;
  }
  const CAMP_GROUND = [[4, 6, 11, 14, 1, 1.1], [7.9, 19, 3.9, 12, 1, 0.7], [0.5, 36.6, 16, 6.6, 0.55, 1.5], [16.8, 21.4, 5.4, 4.4, 0.5, 1.2], [40.8, 28.4, 3, 13.4, 0.5, 1]];
  for (const sx of [-22, -10, 2, 14, 26, 38]) CAMP_GROUND.push([sx - STREET / 2, -35, STREET, 31, 0.75, 0.8]);
  for (const sy of [6, 18, 30, 42]) CAMP_GROUND.push([-35, sy - STREET / 2, 31, STREET, 0.75, 0.8]);
  const CAMP_OUT = [[-36, -36, 86, 32], [-36, -4, 32, 56]];                  // no country trees there

  // ---------- painting on the ground texture ----------
  const poly = (g, pts, close = true) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); if (close) g.closePath(); };
  function softRect(g, x, y, w, h, colour, a, edge) {                        // earth with a soft edge into the grass
    const n = 6; for (let i = 0; i < n; i++) { const e = edge * (1 - i / n); g.fillStyle = colour.replace('A', (a / n * 1.4).toFixed(3)); g.fillRect(x - e + edge * 0.3, y - e + edge * 0.3, w + 2 * e - edge * 0.6, h + 2 * e - edge * 0.6); }
  }
  function offsetLine(line, d) { return line.map((p, i) => { const q = line[Math.min(line.length - 1, i + 1)], r = line[Math.max(0, i - 1)], dx = q[0] - r[0], dy = q[1] - r[1], l = Math.hypot(dx, dy) || 1; return [p[0] - dy / l * d, p[1] + dx / l * d]; }); }
  function band(g, line, w) { const L = offsetLine(line, -w / 2), R = offsetLine(line, w / 2); poly(g, L.concat(R.reverse())); }
  // ---------- the marsh (owner 2026-12-02, campaign 1 level 4) ----------
  // After the reference ~/Personal/9e/generations/9e_marsh-lowpoly-reference_1796205084.jpg: dark olive mud and wet peat, many
  // shallow grey-blue pools, clumps of reeds and cattails, grassy tussocks and a few dead pollard willows. A large
  // marsh field is the swamp; a small one (under 600 m2) is the web's deep mud, painted darker and wetter. The pools
  // are only for the eye: the web's mud rules are unchanged.
  const MARSH = new WeakMap();
  const area = pts => { let a = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a) / 2; };
  const inside = (pts, x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  // Each swamp's pools and plants are drawn once, from its own seed, and kept with its polygon (SWAMP): the open world
  // paints and builds its tiles from different lists of items, and the pools must lie in the same place in each.
  const SWAMP = new WeakMap();
  function marsh(items) {
    if (MARSH.has(items)) return MARSH.get(items);
    const swamps = [], deep = [], pools = [], reeds = [], tufts = [], willows = [];
    for (const it of items) if (it._k === 'field' && (it._a[1] || {}).kind === 'marsh') (area(it._a[0]) < 600 ? deep : swamps).push(it._a[0]);
    const inDeep = (x, y) => deep.some(p => inside(p, x, y));
    // nothing of the marsh on a road (owner, 3 December 2026: pools lay across the high road): the roads' segments, binned
    const RS = []; for (const it of items) if (it._k === 'road') { const P = it._a[0]; for (let i = 1; i < P.length; i++) RS.push([P[i - 1], P[i]]); }
    const onRoad = (x, y, m) => RS.some(([a, b]) => { if (Math.min(a[0], b[0]) > x + m + 4 || Math.max(a[0], b[0]) < x - m - 4 || Math.min(a[1], b[1]) > y + m + 4 || Math.max(a[1], b[1]) < y - m - 4) return false;
      const dx = b[0] - a[0], dy = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k) < 3.4 + m; });
    for (const sw of swamps) {
      if (SWAMP.has(sw)) { const q = SWAMP.get(sw); pools.push(...q.pools); reeds.push(...q.reeds); tufts.push(...q.tufts); willows.push(...q.willows); continue; }
      const R = seeded(311 + Math.abs(Math.round(sw[0][0] * 7 + sw[0][1] * 13)) % 100000), p0 = pools.length, r0 = reeds.length, t0 = tufts.length, w0 = willows.length;
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of sw) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      const n = Math.round(area(sw) / 110);
      for (let k = 0, tries = 0; k < n && tries < n * 6; tries++) {
        const x = x0 + R() * (x1 - x0), y = y0 + R() * (y1 - y0), r = WIDE ? 0.8 + R() * R() * 5.5 : 1.1 + R() * 2.6;
        if (!inside(sw, x, y) || inDeep(x, y) || onRoad(x, y, r * 1.6 + 1) || pools.some(p => Math.hypot(p.x - x, p.y - y) < p.r + r + 1.2)) continue;
        const pts = [];
        if (WIDE) { const nv = 9 + Math.floor(R() * 6), el = 1 + R() * 1.4, rot = R() * TAU, ca = Math.cos(rot), sa = Math.sin(rot);   // the open world: pools of every size and shape (visual audit, 3 December 2026)
          for (let i = 0; i < nv; i++) { const a = i / nv * TAU, kk = 0.55 + R() * 0.6, u = Math.cos(a) * r * kk * el, v = Math.sin(a) * r * kk / Math.sqrt(el); pts.push([x + u * ca - v * sa, y + u * sa + v * ca]); } }
        else for (let i = 0; i < 11; i++) { const a = i / 11 * TAU, kk = 0.7 + R() * 0.45; pts.push([x + Math.cos(a) * r * kk * 1.25, y + Math.sin(a) * r * kk * 0.85]); }
        pools.push({ x, y, r, pts }); k++;
        for (let i = 0; i < 2 + Math.floor(R() * 3); i++) { const a = R() * TAU, d = r * (0.95 + R() * 0.4); const rx = x + Math.cos(a) * d * 1.2, ry = y + Math.sin(a) * d * 0.85; if (!onRoad(rx, ry, 0.8)) reeds.push([rx, ry, R() < 0.55]); }
      }
      for (let i = 0; i < area(sw) / 32; i++) { const x = x0 + R() * (x1 - x0), y = y0 + R() * (y1 - y0); if (!inside(sw, x, y) || onRoad(x, y, 0.8) || pools.some(p => Math.hypot(p.x - x, p.y - y) < p.r)) continue; (R() < 0.55 ? reeds : tufts).push([x, y, R() < 0.3]); }
      for (let i = 0; i < area(sw) / 650; i++) { const x = x0 + R() * (x1 - x0), y = y0 + R() * (y1 - y0); if (inside(sw, x, y) && !onRoad(x, y, 2) && !pools.some(p => Math.hypot(p.x - x, p.y - y) < p.r + 1)) willows.push([x, y, R()]); }
      SWAMP.set(sw, { pools: pools.slice(p0), reeds: reeds.slice(r0), tufts: tufts.slice(t0), willows: willows.slice(w0) });
    }
    // the open world: the marsh does not stop at a line (the transitions of the concept pictures, 3 December 2026): in a
    // band of 45 m round each swamp, ever fewer small pools, reed clumps, tussocks and willows, so that the meadow turns
    // wet patch by patch
    if (WIDE) for (const sw of swamps) {
      const R = seeded(911 + Math.abs(Math.round(sw[0][0] * 3 + sw[0][1] * 5)) % 100000), B = 45;
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of sw) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      const edgeD = (x, y) => { let d = 1e9; for (let i = 0; i < sw.length; i++) { const a = sw[i], b = sw[(i + 1) % sw.length], dx = b[0] - a[0], dy = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); d = Math.min(d, Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k)); } return d; };
      const n = ((x1 - x0 + 2 * B) * (y1 - y0 + 2 * B)) / 18;
      for (let i = 0; i < n; i++) {
        const x = x0 - B + R() * (x1 - x0 + 2 * B), y = y0 - B + R() * (y1 - y0 + 2 * B); if (inside(sw, x, y) || swamps.some(o => o !== sw && inside(o, x, y))) continue;
        const d = edgeD(x, y); if (d > B) continue; const k = 1 - d / B, u = R();
        if (u > k * k * 0.9 || onRoad(x, y, 1)) continue;
        const v = R();
        if (v < 0.12 && !pools.some(p => Math.hypot(p.x - x, p.y - y) < p.r + 2.5)) { const r = 0.6 + R() * 1.6 * k, pts = []; for (let j = 0; j < 9; j++) { const a = j / 9 * TAU, kk = 0.6 + R() * 0.5; pts.push([x + Math.cos(a) * r * kk * 1.2, y + Math.sin(a) * r * kk * 0.8]); } pools.push({ x, y, r, pts, fringe: true }); }
        else if (v < 0.55) reeds.push([x, y, R() < 0.25]);
        else if (v < 0.96) tufts.push([x, y]);
        else willows.push([x, y, R(), true]);
      }
    }
    const out = { swamps, deep, pools, reeds, tufts, willows }; MARSH.set(items, out); return out;
  }
  function paintMarsh(g, items, L) {
    const M = marsh(items), R = seeded(312);
    for (const sw of M.swamps) {
      if (L && L.world) {                                                     // a wandering outline, feathered over some 30 m
        const W = []; for (let i = 0; i < sw.length; i++) { const a = sw[i], b = sw[(i + 1) % sw.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(d / 5));
          for (let k = 0; k < n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n, o = 7 * Math.sin(x * 0.083 + y * 0.051) + 4 * Math.sin(x * 0.19 - y * 0.23 + 1.7);
            W.push([x + o * (b[1] - a[1]) / (d || 1), y - o * (b[0] - a[0]) / (d || 1)]); } }
        g.save(); g.lineJoin = 'round'; poly(g, W);
        for (const [lw, al] of [[34, 0.1], [22, 0.14], [12, 0.2], [5, 0.3]]) { g.lineWidth = lw; g.strokeStyle = 'rgba(106,116,68,' + al + ')'; g.stroke(); }
        g.fillStyle = 'rgba(106,116,68,.72)'; g.fill(); g.restore();
        g.save(); poly(g, W); g.clip();
      } else { g.save(); poly(g, sw); g.fillStyle = '#76703f'; g.fill(); g.clip(); }
      const bx = Math.min(...sw.map(q => q[0])), by = Math.min(...sw.map(q => q[1])), bw = Math.max(...sw.map(q => q[0])) - bx, bh = Math.max(...sw.map(q => q[1])) - by;
      for (let i = 0; i < area(sw) / 14; i++) {                               // mottled mud, peat and wet grass
        const x = bx + R() * bw, y = by + R() * bh, r = 1 + R() * 3, gr = g.createRadialGradient(x, y, 0, x, y, r);
        const c = (L && L.world) ? (R() < 0.45 ? '78,92,48' : R() < 0.5 ? '112,130,72' : '56,64,40') : R() < 0.5 ? '88,80,46' : R() < 0.5 ? '120,128,70' : '64,58,36'; gr.addColorStop(0, 'rgba(' + c + ',.45)'); gr.addColorStop(1, 'rgba(' + c + ',0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
      g.restore();
    }
    for (const d of M.deep) { g.save(); poly(g, d); g.fillStyle = 'rgba(58,46,30,.82)'; g.fill(); g.clip(); const cx = d.reduce((a, q) => a + q[0], 0) / d.length, cy = d.reduce((a, q) => a + q[1], 0) / d.length; for (let i = 0; i < 30; i++) { const x = cx + (R() - 0.5) * 14, y = cy + (R() - 0.5) * 11; g.fillStyle = R() < 0.5 ? 'rgba(40,32,22,.5)' : 'rgba(96,86,70,.35)'; g.beginPath(); g.ellipse(x, y, 0.6 + R() * 1.6, 0.4 + R(), R() * 3, 0, TAU); g.fill(); } g.restore(); }
    for (const p of M.pools) { g.fillStyle = 'rgba(60,54,32,.75)'; g.lineWidth = 0.9; g.strokeStyle = 'rgba(60,54,32,.6)'; poly(g, p.pts); g.stroke(); g.fill(); }
  }
  // the road across the marsh becomes a raised causeway of planks (the meadow-marsh concept picture, 3 December 2026):
  // planks across the way, a beam on each side, posts now and then
  function causeways(items, parts) {
    const M = marsh(items); if (!M.swamps.length) return; const R = seeded(517);
    for (const it of items) if (it._k === 'road') {
      const P = it._a[0];
      for (let i = 1; i < P.length; i++) {
        const a = P[i - 1], b = P[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]), n = Math.round(d / 0.42);
        for (let k = 0; k < n; k++) {
          const t = (k + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
          if (!M.swamps.some(sw => inside(sw, x, y))) continue;
          const y0 = 0.32, sh = R();                                           // at() sets the piece on the ground
          at([piece(box(0.36, 0.08, 4.4 + (sh - 0.5) * 0.3), sh < 0.4 ? '#7d6c55' : sh < 0.8 ? '#6f5f4a' : '#86775e', 0, y0, (sh - 0.5) * 0.12, 0, (R() - 0.5) * 0.06, (R() - 0.5) * 0.04)], parts, x, y, ang);
          if (k % 3 === 0) for (const sz of [-1, 1]) at([piece(box(1.3, 0.12, 0.16), '#5e4f3d', 0, y0 - 0.1, sz * 2.25)], parts, x, y, ang);
          if (k % 9 === 0) for (const sz of [-1, 1]) at([piece(box(0.14, 0.7, 0.14), '#5d4430', 0, y0 - 0.3, sz * 2.3)], parts, x, y, ang);
        }
      }
    }
  }
  function buildMarsh(items, root, parts) {
    const M = marsh(items); if (!M.swamps.length) return;
    const R = seeded(313);
    for (const p of M.pools) {                                                  // the water: a flat faceted sheet a little above the mud
      const sh = new T3.Shape(p.pts.map(q => new T3.Vector2(q[0], q[1]))), g = new T3.ShapeGeometry(sh); g.rotateX(Math.PI / 2);
      const pos = g.attributes.position; let lo = 1e9; for (const q of p.pts) lo = Math.min(lo, hgt(q[0], q[1]));
      for (let i = 0; i < pos.count; i++) pos.setY(i, Math.max(lo, hgt(pos.getX(i), pos.getZ(i)) - 0.05) + 0.07);
      g.computeVertexNormals(); const m = new T3.Mesh(g, MARSH_WATER); m.receiveShadow = true; root.add(m);
    }
    const reed = (x, y, cat) => {                                               // a clump of reeds, some with a cattail head
      const n = 5 + Math.floor(R() * 5), gy = hgt(x, y);
      for (let i = 0; i < n; i++) { const dx = (R() - 0.5) * 0.7, dz = (R() - 0.5) * 0.7, h = 0.9 + R() * 0.9, lean = (R() - 0.5) * 0.35, ry = R() * TAU;
        parts.push(piece(new T3.ConeGeometry(0.035, h, 3), R() < 0.5 ? '#6d7a3e' : '#8a8a4a', x + dx, gy + h / 2, y + dz, lean, ry, lean * 0.5));
        if (cat && R() < 0.6) parts.push(piece(cyl(0.045, 0.045, 0.2, 5), '#5a3a22', x + dx + Math.sin(lean * 0.5) * -h * 0.5, gy + h * 0.92, y + dz + Math.sin(lean) * h * 0.45)); }
      for (let i = 0; i < 3; i++) parts.push(piece(new T3.ConeGeometry(0.12, 0.55 + R() * 0.3, 3), '#7f8a48', x + (R() - 0.5) * 0.6, gy + 0.28, y + (R() - 0.5) * 0.6, (R() - 0.5) * 0.9, R() * TAU, (R() - 0.5) * 0.9));
    };
    for (const [x, y, cat] of M.reeds) reed(x, y, cat);
    for (const [x, y] of M.tufts) { const gg = new T3.IcosahedronGeometry(0.45 + R() * 0.3, 0); gg.scale(1, 0.45, 1); parts.push(piece(gg, R() < 0.5 ? '#7c8a46' : '#6b7a3c', x, hgt(x, y) + 0.08, y));
      for (let i = 0; i < 4; i++) parts.push(piece(new T3.ConeGeometry(0.06, 0.5, 3), '#94985a', x + (R() - 0.5) * 0.5, hgt(x, y) + 0.3, y + (R() - 0.5) * 0.5, (R() - 0.5) * 0.7, 0, (R() - 0.5) * 0.7)); }
    for (const [x, y, s, fringe] of M.willows) {                                // a pollard willow: a thick trunk, a knuckle and limbs; in the open world most are alive, with a crown of shoots
      const live = WIDE && (fringe || s < 0.7);
      const gy = hgt(x, y), h = 2.2 + s * 1.2, out = [];
      out.push(piece(cyl(0.2, 0.32, h, 6), '#5f5446', 0, h / 2, 0), piece(new T3.IcosahedronGeometry(0.36, 0), '#564b3e', 0, h, 0));
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + s * 3, l = 1.2 + R() * 1.4, el = 0.6 + R() * 0.5, tip = [Math.cos(a) * Math.cos(el) * l, h + Math.sin(el) * l, Math.sin(a) * Math.cos(el) * l];
        out.push(rod(0.06, '#665a4a', [0, h + 0.1, 0], tip, 4));
        out.push(rod(0.03, '#6d6151', tip, [tip[0] + Math.cos(a + 0.8) * 0.6, tip[1] + 0.4, tip[2] + Math.sin(a + 0.8) * 0.6], 3));
        if (live) { const cg = new T3.IcosahedronGeometry(0.75 + R() * 0.35, 0); cg.scale(1, 0.75, 1); out.push(piece(cg, R() < 0.5 ? '#8a9a52' : '#7a8c4a', tip[0] * 0.85, tip[1] + 0.15, tip[2] * 0.85)); } }
      if (live) { const cg = new T3.IcosahedronGeometry(1.05, 0); cg.scale(1.2, 0.8, 1.2); out.push(piece(cg, '#8d9d56', 0, h + 0.9, 0)); }
      at(out, parts, x, y, s * TAU);
    }
  }
  // the marsh's still pools (phase 2, 3 December 2026): dark peaty water that mirrors the sky in a glint (softened in v4,
  // 9 December 2026: it flashed white)
  // (before: a pale grey sheet that read as flat paint)
  const MARSH_WATER = new T3.MeshPhongMaterial({ color: '#45534f', specular: '#8c9391', shininess: 70, flatShading: true, side: T3.DoubleSide });

  let WIDE = false;                                                         // the open world is being drawn (its own marsh pools)
  K.paint = function (g, L, items, pass) {
    WIDE = !!(L && L.world);
    const R = seeded(311);
    if (pass === 'over') {
      for (const it of items) if (it._k === 'benchmark' || it._k === 'mark') {
        const [x, y, t] = it._a, s = it._k === 'mark' ? 2.4 : 1.6;
        g.save(); g.font = '600 ' + s + 'px "Alegreya Sans SC", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = 'rgba(40,52,24,.55)'; g.fillText(it._k === 'benchmark' ? '△ ' + t : t, x, y); g.restore();
      }
      return;
    }
    // the country round the map: a patchwork of fields in the margin (the texture's 40 m)
    const COLS = ['#93b85a', '#a7bd62', '#b9b56a', '#8fae55', '#c2ae6e', '#9db45c', '#a9a35f'];
    const cell = 22;
    g.save(); g.beginPath(); g.rect(-60, -60, L.w + 120, L.h + 120); g.rect(L.w, 0, -L.w, L.h); g.clip('evenodd');   // only outside the map
    for (let y = -40; y < L.h + 40; y += cell) for (let x = -40; x < L.w + 40; x += cell) {
      const cx = x + cell / 2, cy = y + cell / 2; if (cx > -2 && cx < L.w + 2 && cy > -2 && cy < L.h + 2) { R(); R(); continue; }
      const c = COLS[Math.floor(R() * COLS.length)], j = () => (R() - 0.5) * 6, q = [[x + j(), y + j()], [x + cell + j(), y + j()], [x + cell + j(), y + cell + j()], [x + j(), y + cell + j()]];
      g.save(); poly(g, q); g.globalAlpha = 0.55; g.fillStyle = c; g.fill(); g.clip(); g.globalAlpha = 0.12; g.strokeStyle = '#6b6a3a'; g.lineWidth = 0.18;
      const a = R() * Math.PI; for (let k = -cell; k < cell * 2; k += 1.2) { g.beginPath(); g.moveTo(x + k * Math.cos(a) - cell * Math.sin(a), y + k * Math.sin(a) + cell * Math.cos(a)); g.lineTo(x + k * Math.cos(a) + cell * 2 * Math.sin(a), y + k * Math.sin(a) - cell * 2 * Math.cos(a)); g.stroke(); }
      g.restore();
      g.globalAlpha = 0.35; g.strokeStyle = '#5f7f3c'; g.lineWidth = 0.35; poly(g, q); g.stroke(); g.globalAlpha = 1;
    }
    g.restore();
    // fields of the map
    for (const it of items) if (it._k === 'field') {
      const [pts, o = {}] = it._a;
      if (window.V3D_FIELDS && V3D_FIELDS.paint(g, it, L, g.getTransform().a)) continue;   // v4 ground: each field by its look (terrain.js)
      if (o.kind === 'arable') { g.save(); poly(g, pts); g.fillStyle = o.crop === 'wheat' ? 'rgba(214,178,80,.55)' : o.crop === 'rye' ? 'rgba(196,170,92,.5)' : o.crop === 'flax' ? 'rgba(112,140,150,.42)' : o.crop === 'green' ? 'rgba(120,150,70,.4)' : 'rgba(176,160,96,.38)'; g.fill();
        if (L && L.world) { g.lineJoin = 'round'; for (const w of [2.2, 1.2]) { g.lineWidth = w; g.globalAlpha = 0.35; g.strokeStyle = g.fillStyle; g.stroke(); } g.globalAlpha = 1; }   // the open world: soft field edges (visual audit, 3 December 2026)
        g.clip(); g.strokeStyle = 'rgba(120,96,56,.3)'; g.lineWidth = 0.25;
        for (let k = -200; k < 400; k += 1.8) { g.beginPath(); g.moveTo(k, -50); g.lineTo(k + 0.15 * 400, 350); g.stroke(); } g.restore(); }
    }
    paintMarsh(g, items, L);
    for (const it of items) if (it._k === 'boundary') { const [pts, o = {}] = it._a; g.strokeStyle = 'rgba(80,110,50,.35)'; g.lineWidth = 0.3; poly(g, pts, !!o.close); g.stroke(); }
    // the drill square: trodden earth, octagonal as on the web map
    for (const it of items) if (it._k === 'plaza') {
      const [x, y, w, h, o = {}] = it._a, c = o.chamfer ?? 2.5, x0 = x - w / 2, x1 = x + w / 2, y0 = y - h / 2, y1 = y + h / 2;
      const pts = o.poly || [[x0 + c, y0], [x1 - c, y0], [x1, y0 + c], [x1, y1 - c], [x1 - c, y1], [x0 + c, y1], [x0, y1 - c], [x0, y0 + c]];   // o.poly: an irregular square (level 6)
      g.save(); poly(g, pts); g.fillStyle = 'rgba(190,165,112,.25)'; g.lineWidth = 1.6; g.strokeStyle = 'rgba(190,165,112,.25)'; g.stroke(); g.fillStyle = '#cdb689'; g.fill(); g.clip();
      for (let i = 0; i < w * h / 3; i++) { g.fillStyle = R() < 0.5 ? 'rgba(150,125,80,.18)' : 'rgba(235,220,180,.2)'; g.fillRect(x0 + R() * w, y0 + R() * h, 0.5 + R(), 0.3 + R() * 0.5); }
      g.restore();
    }
    // the depot (campaign/c0-depot.js): the dry ditch of the fortress, the trodden ground inside it, the exercise ground
    // and the range (level.grounds: [polygon, colour, alpha])
    if (L && L.vauban) {
      const V = L.vauban;
      g.save(); poly(g, V.star); poly(g, V.mag); g.fillStyle = 'rgba(104,118,64,.5)'; g.fill('evenodd'); g.restore();
      g.save(); poly(g, V.inner); g.fillStyle = 'rgba(178,160,118,.32)'; g.fill(); g.restore();
    }
    for (const [pts, c, a = 0.5] of (L && L.grounds) || []) {
      g.save(); poly(g, pts); g.globalAlpha = a; g.fillStyle = c; g.lineJoin = 'round'; g.lineWidth = 2.4; g.strokeStyle = c; g.globalAlpha = a * 0.5; g.stroke(); g.globalAlpha = a; g.fill(); g.clip();
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      g.globalAlpha = 1; for (let i = 0; i < (x1 - x0) * (y1 - y0) / 4; i++) { g.fillStyle = R() < 0.5 ? 'rgba(120,100,64,.16)' : 'rgba(236,222,186,.18)'; g.fillRect(x0 + R() * (x1 - x0), y0 + R() * (y1 - y0), 0.5 + R(), 0.3 + R() * 0.5); }
      g.restore();
    }
    // level 1: the camp's trampled earth
    if (isCamp(items)) for (const [x, y, w, h, a, e] of CAMP_GROUND) softRect(g, x, y, w, h, 'rgba(176,150,104,A)', a, e);
    // water: sand banks and a dark bed under the ribbon
    for (const it of items) if (it._k === 'river' && it.line) {
      const line = it.line.map(p => Array.isArray(p) ? p : [p.x, p.y]);
      g.fillStyle = '#d8c798'; band(g, line, it.width + 1.8); g.fill(); g.fillStyle = '#5f8e99'; band(g, line, it.width); g.fill();
    }
    for (const it of items) if (it._k === 'pond') { const s = MapKit.smooth(it._a[0].concat([it._a[0][0]]), 6); g.fillStyle = '#d8c798'; g.lineWidth = 1.6; g.strokeStyle = '#d8c798'; poly(g, s); g.stroke(); g.fillStyle = '#5f8e99'; g.fill(); }
  };

  // ---------- 3D ----------
  // ---------- the water (art direction v4, 9 December 2026: the river concept; .claude/skills/lowpoly-water) ----------
  // One shader for the rivers, the brooks, the ponds and the sea, made twice: K.WATER (see-through, laid over the ground:
  // the sea, the ponds, the simple rivers of the Baixa preset and of the web game's levels) and K.WATER_O (opaque: the
  // sunken rivers of water3d.js, drawn before the ground in the channel the ground leaves open there). Each surface is
  // cut into small triangles (about 1.6 m) whose shade and normal rock to and fro (gfx.water), so the water reads as
  // facets. Its colour comes from its depth (the geometry's 'depth': 0 at the water's edge, 1 in deep water): sandy
  // green shallows by the banks, sage green-blue further in, a deeper blue-teal in mid-stream. The painted sky is
  // mirrored (K.skyColor, along the reflected view) more at a grazing look than from above, and the banks' green
  // near the edge (gfx.reflect). The white glint is held down: the sun's highlight is a faint warm sheen on the facets
  // turned to it, and the mirrored sun glow is kept below the horizon's brightness, so no triangle flashes white.
  // On a river ('flow', metres downstream; -1 on still water) pale streaks of current drift downstream, broken by the
  // triangles, and where the water falls (a weir, a ford: 'foam' > 0) it turns white with foam.
  // Off (uWater 0) the water is still; off (uRefl 0) it is the plain depth colour.
  const WCOL = { deep: new T3.Color('#2c5e6c'), mid: new T3.Color('#467c7d'), shallow: new T3.Color('#6f9274'), edge: new T3.Color('#8a9a74') };
  K.WCOL = WCOL;
  function waterMat(opaque) {
    const m = new T3.MeshPhongNodeMaterial({ color: '#5d8c8a', specular: '#3a3934', shininess: 34, flatShading: true, transparent: !opaque, opacity: 0.94, side: T3.DoubleSide });
    if (!K.ANIM) return m;
    const { Fn, vec2, vec3, vec4, float, floor, fract, step, sin, smoothstep, normalize, positionWorld, normalFlat, cameraViewMatrix,
      cameraPosition, reflect, dot, max, min, abs, pow, mix, attribute, uniform, clamp, mod, If } = T3.TSL;
    const { uTime, uWater, uRefl } = K.ANIM;
    const wCell = Fn(() => {                                                // triangles of a grid turned 30 degrees, about 1.6 m a side
      const q = positionWorld.xz.div(1.6), p = vec2(q.x.mul(0.866).add(q.y.mul(0.5)), q.x.mul(-0.5).add(q.y.mul(0.866))), f = fract(p);
      return floor(p).add(step(f.x, f.y).mul(vec2(0.5, 0.37)));
    });
    const wWave = (c, k) => sin(c.x.mul(2.1).add(c.y.mul(1.3)).add(uTime.mul(1.1)).add(k)).add(sin(c.x.mul(-1.4).add(c.y.mul(2.3)).add(uTime.mul(0.7)).add(2 + k)));
    m.normalNode = Fn(() => { const wc = wCell(); return normalize(normalFlat.add(cameraViewMatrix.mul(vec4(wWave(wc, 0), 0, wWave(wc, 1.7), 0)).xyz.mul(uWater.mul(0.05)))); })();
    const shore = attribute('shore', 'float'), depth = attribute('depth', 'float'), flow = attribute('flow', 'float'), foam = attribute('foam', 'float');
    const bankC = uniform(K.hemi ? K.hemi.groundColor : new T3.Color('#6d7c3b'));
    const cDeep = uniform(WCOL.deep), cMid = uniform(WCOL.mid), cShal = uniform(WCOL.shallow), cEdge = uniform(WCOL.edge);
    const look = () => {                                                    // the reflection's weight, the mirrored sky and banks
      const wc = wCell(), w1 = wWave(wc, 0), w2 = wWave(wc, 1.7), n = normalize(vec3(w1.mul(uWater.mul(0.05)), 1, w2.mul(uWater.mul(0.05))));
      const v = normalize(positionWorld.sub(cameraPosition)), r = reflect(v, n), ct = max(dot(v.negate(), n), 0), g = float(1).sub(ct);
      const fres = mix(0.06, 0.32, pow(g, 4));
      const sky = min(K.skyColor(normalize(vec3(r.x, abs(r.y), r.z))), K.SKY.hor.mul(1.02));   // the sun's glow mirrored no brighter than the horizon
      const bank = smoothstep(0.55, 0.05, depth).mul(pow(g, 1.5).mul(0.4).add(0.2)).add(pow(g, 2).mul(0.3)).min(0.65);   // the near bank, and the far one at a grazing look
      return { w1, fres, refl: mix(sky.mul(vec3(0.82, 0.93, 1.0)), bankC.mul(0.55), bank) };   // the warm haze mirrored a little cooler, as water shows it
    };
    const current = () => { const wc = wCell(), run = step(0, flow), ph = flow.mul(0.55).sub(uTime.mul(1.5)).add(wc.x.mul(0.37)).add(wc.y.mul(0.23));
      const streak = smoothstep(0.9, 0.995, sin(ph)).mul(smoothstep(0.35, 0.95, sin(ph.mul(0.37).add(wc.y.mul(0.9)).add(1.3)).mul(0.5).add(0.5)));
      return streak.mul(smoothstep(0.15, 0.6, depth)).mul(run).mul(uWater); };
    const froth = () => { const wc = wCell(); return clamp(foam.mul(sin(wc.x.mul(3.1).add(wc.y.mul(1.7)).add(uTime.mul(4))).mul(0.25).add(0.85)), 0, 1); };
    const body = () => { const d = clamp(depth, 0, 1); return mix(mix(cEdge, cShal, smoothstep(0, 0.18, d)), mix(cMid, cDeep, smoothstep(0.55, 1, d)), smoothstep(0.15, 0.55, d)); };
    // The glints (open-world immersion, 14 December 2026: the canals' «light glints»; one shader, so the rivers, the
    // canals, the moats, the ponds and the sea all have them). A second, finer grid of triangles (about 0.36 m, turned
    // 17 degrees against the facets) gives each small triangle a ripple normal that sways on its own (two slow
    // oscillations of random speed and phase, up to about 45 degrees). A triangle flashes while its normal crosses the
    // half-vector between the view and the sun (K.SKY.dir, which follows the hour and turns to the moon at night), so
    // a few triangles at a time light up and go out again, more of them towards the sun's mirror path. Their colour is
    // the sun's (K.SKY.sun: pale gold by day, orange at dusk); at night a faint cool moonlight; none under an overcast
    // sky (K.SKY.cover, rain). Held down near the banks, in foam and with distance (where so small a triangle would
    // shimmer). Only with the water's movement and its reflection on (gfx.water and gfx.reflect): a real branch on the
    // uniforms, so the Baixa preset (both off) does not compute them.
    const SK = K.SKY, uCover = uniform(0.45).onRenderUpdate(() => (K.SKY && K.SKY.cover != null ? K.SKY.cover : 0.45));
    const glint = () => {
      const q = positionWorld.xz.div(0.36), p = vec2(q.x.mul(0.956).add(q.y.mul(0.292)), q.x.mul(-0.292).add(q.y.mul(0.956))), f = fract(p);
      const c = mod(floor(p).add(step(f.x, f.y).mul(vec2(0.5, 0.37))), 289);   // (kept small: sin of a large argument loses its precision)
      const h1 = fract(sin(dot(c, vec2(127.1, 311.7))).mul(43758.5)), h2 = fract(sin(dot(c, vec2(269.5, 183.3))).mul(43758.5)), h3 = fract(sin(dot(c, vec2(419.2, 371.9))).mul(43758.5));
      const jx = sin(uTime.mul(h1.mul(0.9).add(0.5)).add(h2.mul(6.283))), jz = sin(uTime.mul(h2.mul(0.8).add(0.45)).add(h3.mul(6.283)).add(1.7));
      const n = normalize(vec3(jx, 1, jz)), v = normalize(cameraPosition.sub(positionWorld)), hv = normalize(v.add(SK.dir));
      const spark = smoothstep(0.9965, 0.9993, dot(n, hv)).mul(step(0.55, h1)).mul(pow(hv.y, 2).mul(0.6).add(0.4));   // nearly half the triangles can flash; more towards the sun's mirror path
      const dist = positionWorld.sub(cameraPosition).length();
      const keep = smoothstep(0.08, 0.35, depth).mul(float(1).sub(froth())).mul(smoothstep(170, 70, dist)).mul(float(1).sub(smoothstep(0.62, 0.95, uCover)));
      const light = SK.sun.mul(float(1).sub(SK.night).mul(0.6)).add(vec3(0.62, 0.68, 0.8).mul(SK.night.mul(0.12))).mul(smoothstep(0.02, 0.14, SK.dir.y));
      return light.mul(spark.mul(keep));
    };
    m.colorNode = Fn(() => {
      const L = look(), wv = L.w1;
      const hc = fract(sin(dot(wCell(), vec2(12.9898, 78.233))).mul(43758.5)).sub(0.5);   // each facet its own shade: no regular lattice on the sea
      const c = body().mul(uWater.mul(0.045).mul(wv).add(hc.mul(0.05)).add(1)).add(vec3(0.035, 0.04, 0.035).mul(current()));   // facets a shade lighter or darker, and the current
      return mix(c, vec3(0.86, 0.89, 0.86), froth()).mul(float(1).sub(L.fres.mul(0.55).mul(uRefl)));
    })();
    m.emissiveNode = Fn(() => {
      const L = look(), e = L.refl.mul(L.fres.mul(0.7)).mul(uRefl).mul(float(1).sub(froth().mul(0.6))).add(vec3(0.06, 0.065, 0.06).mul(current())).toVar();
      if (SK) If(uWater.mul(uRefl).greaterThan(0.5), () => { e.addAssign(glint()); });   // the glints (above): off on Baixa
      return e;
    })();
    if (!opaque) m.opacityNode = float(0.94).mul(mix(1, smoothstep(0, 0.45, shore), uRefl));
    return m;
  }
  const WATER = waterMat(false), WATER_O = waterMat(true);
  K.WATER = WATER; K.WATER_O = WATER_O;                                     // shared with fortify3d.js (a wet ditch's water) and water3d.js
  const GLOW = new T3.MeshBasicMaterial({ vertexColors: true });
  const FOAM = new T3.MeshLambertMaterial({ color: '#f4f6f2', transparent: true, opacity: 0.85, flatShading: true, depthWrite: false });
  function ribbon(line, w, lift) {                                          // a faceted strip following the ground (the simple river)
    const pts = [];
    for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.6)); for (let k = 0; k < n; k++) pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
    pts.push(line[line.length - 1]);
    const lean = window.V3D_GFX && V3D_GFX.get('river') === 'simple';     // Baixa: four points across, as before v4 (no extra triangles)
    const across = lean ? [-0.5, -0.17, 0.17, 0.5] : [-0.5, -0.36, -0.13, 0.13, 0.36, 0.5], V = [], wob = seeded(5), dk = Math.min(1, w / 8);
    const rows = pts.map((p, i) => { const q = pts[Math.min(pts.length - 1, i + 1)], r = pts[Math.max(0, i - 1)], dx = q[0] - r[0], dy = q[1] - r[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
      return across.map(k => { const x = p[0] + nx * w * k, y = p[1] + ny * w * k; return [x, Math.max(hgt(x, y), hgt(p[0], p[1])) + lift * (Math.abs(k) > 0.4 ? 0.6 : 1) + (wob() - 0.5) * 0.04, y]; }); });
    const S = [], D = [], sh = across.map(k => Math.abs(k) > 0.4 ? 0 : 1), dp = across.map(k => Math.abs(k) > 0.4 ? 0 : Math.abs(k) > 0.3 ? 0.3 * dk + 0.1 : 0.85 * dk + 0.1);   // the shore: 0 on the edges; the depth: deeper in mid-stream
    const F = [], along = [0]; for (let i = 1; i < pts.length; i++) along.push(along[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));   // the flow: metres downstream
    for (let i = 1; i < rows.length; i++) for (let j = 1; j < across.length; j++) { const a = rows[i - 1][j - 1], b = rows[i - 1][j], c = rows[i][j - 1], d = rows[i][j]; V.push(...a, ...c, ...b, ...b, ...c, ...d); S.push(sh[j - 1], sh[j - 1], sh[j], sh[j], sh[j - 1], sh[j]); D.push(dp[j - 1], dp[j - 1], dp[j], dp[j], dp[j - 1], dp[j]);
      const u = along[i - 1], v = along[i]; F.push(u, v, u, u, v, v); }
    return waterGeo(V, S, D, F);
  }
  // the attributes the water's shader reads (see waterMat): shore, depth, flow (-1 still) and foam (0 none)
  function waterGeo(V, S, D, F, FO) {
    const g = new T3.BufferGeometry(), n = V.length / 3;
    g.setAttribute('position', new T3.Float32BufferAttribute(V, 3)); g.setAttribute('shore', new T3.Float32BufferAttribute(S, 1)); g.setAttribute('depth', new T3.Float32BufferAttribute(D, 1));
    g.setAttribute('flow', new T3.Float32BufferAttribute(F || new Float32Array(n).fill(-1), 1)); g.setAttribute('foam', new T3.Float32BufferAttribute(FO || new Float32Array(n), 1));
    g.computeVertexNormals(); return g;
  }
  K.waterGeo = waterGeo;
  // Bank stones (3 December 2026, after the low-poly kit's LPK.rock, docs/LOWPOLY_KIT.md): a squashed icosphere moved
  // by a smooth field, with two or three planar cuts so it reads as broken stone and a flattened, buried base; per
  // facet the kit's colours: grey at the foot to light stone at the top, sometimes moss on top, darker at the ground
  // (contact occlusion) and each facet a few per cent lighter or darker. About 80 triangles.
  const C_LO = new T3.Color('#8d8a82'), C_HI = new T3.Color('#b9b4a6'), C_MOSS = new T3.Color('#6f8a45'), _rc = new T3.Color();
  function bankRock(R, x, y, size) {
    const g = new T3.IcosahedronGeometry(1, 1), pos = g.attributes.position, sx = 0.8 + R() * 0.55, sy = 0.5 + R() * 0.35, sz = 0.75 + R() * 0.45;
    const ph = [R() * 9, R() * 9, R() * 9], cuts = [];
    for (let k = 0; k < 2 + (R() < 0.5 ? 1 : 0); k++) { const n = new T3.Vector3(R() * 2 - 1, R() * 1.3 - 0.3, R() * 2 - 1).normalize(); cuts.push([n, 0.45 + R() * 0.3]); }
    let lo = 1e9, hi = -1e9;
    for (let i = 0; i < pos.count; i++) {
      let vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
      vx += Math.sin(vy * 2.1 + vz * 1.3 + ph[0]) * 0.18; vy += Math.sin(vx * 1.7 + vz * 2.3 + ph[1]) * 0.18; vz += Math.sin(vx * 2.4 + vy * 1.1 + ph[2]) * 0.18;
      vx *= sx; vy *= sy; vz *= sz;
      for (const [n, d] of cuts) { const e = vx * n.x + vy * n.y + vz * n.z - d * Math.max(sx, sz) * 0.9; if (e > 0) { vx -= n.x * e; vy -= n.y * e; vz -= n.z * e; } }
      pos.setXYZ(i, vx, vy, vz); lo = Math.min(lo, vy); hi = Math.max(hi, vy);
    }
    for (let i = 0; i < pos.count; i++) { let vy = pos.getY(i) - lo - 0.12; if (vy < 0) vy *= 0.3; pos.setY(i, vy); }
    const top = hi - lo - 0.12, moss = R() < 0.35 ? 0.3 + R() * 0.4 : 0, col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i += 3) {
      const h = Math.max(0, (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3) / top, t = h * h * (3 - 2 * h);
      _rc.copy(C_LO).lerp(C_HI, t); if (moss) _rc.lerp(C_MOSS, Math.max(0, (h - 0.55) * 2) * moss);
      _rc.multiplyScalar((1 - 0.45 * Math.max(0, 1 - h * 2.2)) * (1 + (R() * 2 - 1) * 0.04));
      for (let j = 0; j < 3; j++) col.set([_rc.r, _rc.g, _rc.b], (i + j) * 3);
    }
    g.deleteAttribute('uv'); g.setAttribute('color', new T3.BufferAttribute(col, 3));
    g.scale(size, size, size); g.rotateY(R() * TAU); g.translate(x, hgt(x, y) - 0.05, y); g.computeVertexNormals();
    return g;
  }
  function stonesAlong(pts, d, R, n, out, ok) {                             // a few stones along a line, offset by d (both ways if d is an array)
    for (const dd of Array.isArray(d) ? d : [d]) {
      const L = offsetLine(pts, dd);
      for (let i = 1; i < L.length; i++) {
        const a = L[i - 1], b = L[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (let u = 0; u < len; u += 1.5) if (R() < n) {
          const x = a[0] + (b[0] - a[0]) * u / len + (R() - 0.5) * 0.6, y = a[1] + (b[1] - a[1]) * u / len + (R() - 0.5) * 0.6; if (!ok(x, y)) continue;
          const k = R() < 0.3 ? 2 + Math.floor(R() * 2) : 1;
          for (let j = 0; j < k; j++) out.push(bankRock(R, x + (R() - 0.5) * 0.9 * j, y + (R() - 0.5) * 0.9 * j, (0.22 + R() * 0.35) * (j ? 0.6 : 1)));
        }
      }
    }
  }
  function pondGeo(s) {                                                     // the pond's outline, a ring 2.2 m in (the shore) and the inner sheet
    if (Math.hypot(s[0][0] - s[s.length - 1][0], s[0][1] - s[s.length - 1][1]) < 0.01) s = s.slice(0, -1);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of s) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    if (Math.max(x1 - x0, y1 - y0) > 90) return seaGeo(s, x0, y0, x1, y1);
    const cx = s.reduce((a, p) => a + p[0], 0) / s.length, cy = s.reduce((a, p) => a + p[1], 0) / s.length;
    const inner = s.map(([x, y]) => { const d = Math.hypot(x - cx, y - cy) || 1, k = Math.max(0.25, 1 - 2.2 / d); return [cx + (x - cx) * k, cy + (y - cy) * k]; });
    const V = [], S = [], D = [], put = (p, sh) => { V.push(p[0], hgt(p[0], p[1]) + 0.08, p[1]); S.push(sh); D.push(sh * 0.55); };
    for (let i = 0; i < s.length; i++) { const j = (i + 1) % s.length; put(s[i], 0); put(s[j], 0); put(inner[i], 1); put(inner[i], 1); put(s[j], 0); put(inner[j], 1); }
    const tri = T3.ShapeUtils.triangulateShape(inner.map(p => new T3.Vector2(p[0], p[1])), []);
    for (const t of tri) for (const k of t) put(inner[k], 1);
    return waterGeo(V, S, D);
  }
  // the sea (the open world's coast): a sheet of triangles about 6 m a side inside the coast, each corner as deep as it
  // lies far from the shore (shallow and green by the beach, deep blue-teal 30 m out)
  function seaGeo(s, x0, y0, x1, y1) {
    const C = window.V3D_GFX && V3D_GFX.get('river') === 'simple' ? 12 : 6, segD =   // Baixa: a coarser grid
       (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy, k = q ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / q)) : 0; return Math.hypot(x - a[0] - k * dx, y - a[1] - k * dy); };
    const inP = (x, y) => { let c = false; for (let i = 0, j = s.length - 1; i < s.length; j = i++) { const a = s[i], b = s[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
    const edgeD = (x, y) => { let d = 1e9; for (let i = 0; i < s.length; i++) d = Math.min(d, segD(x, y, s[i], s[(i + 1) % s.length])); return d; };
    const nx = Math.ceil((x1 - x0) / C) + 1, ny = Math.ceil((y1 - y0) / C) + 1, P = [], R = seeded(17);
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const e = i === 0 || j === 0 || i === nx || j === ny; P.push([x0 + i * C + (e ? 0 : (R() - 0.5) * C * 0.85), y0 + j * C + (e ? 0 : (R() - 0.5) * C * 0.85)]); }
    const IN = P.map(([x, y]) => inP(x, y)), DD = P.map(([x, y], k) => IN[k] ? edgeD(x, y) : 0);
    const V = [], S = [], D = [], put = k => { const [x, y] = P[k], d = DD[k]; V.push(x, hgt(x, y) + 0.08, y); S.push(Math.min(1, d / 3)); D.push(Math.min(1, Math.pow(d / 30, 0.6))); };
    const id = (i, j) => j * (nx + 1) + i;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = id(i, j), b = id(i + 1, j), c = id(i, j + 1), d = id(i + 1, j + 1);
      for (const t of R() < 0.5 ? [[a, c, b], [b, c, d]] : [[a, c, d], [a, d, b]]) if (t.some(k => IN[k])) t.forEach(put); }
    return waterGeo(V, S, D);
  }
  // ---------- the depot of Longwy (campaign/c0-depot.js, depot.js, 4 December 2026): the fortress and its buildings ----------
  // Longwy-Haut after Vauban's first system on a hexagon (level.vauban, traced in campaign/c0-depot.js): the scarp in
  // the yellow stone of Lorraine with its cordon, the earth parapet with its banquette, full bastions and the terreplein,
  // the inner talus; the dry ditch (painted), the counterscarp, the covered way and the glacis down to the country. The
  // two gates are vaulted passages through the rampart, the Porte de France with its pediment. View only: genOpen keeps
  // the column off the works (interlude.js).
  const FC_ = { stone: '#bfb08f', stone2: '#b0a181', cordon: '#d6caab', grass: '#7c934d', grass2: '#86995a', banq: '#a39470', talus: '#74894a',
    dark: '#4d463a', vault: '#6c6352', glacis: '#8aa456', cw: '#a59a74', cwall: '#a89a7c' };
  function fbuf() {                                                          // triangles gathered by colour, each turned to face `want`
    const B = new Map();
    return {
      add(hex, pts, want) {
        const [a, b, c] = pts, n0 = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), n1 = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), n2 = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
        const P = n0 * want[0] + n1 * want[1] + n2 * want[2] < 0 ? pts.slice().reverse() : pts;
        let v = B.get(hex); if (!v) B.set(hex, v = []);
        if (P.length === 4) v.push(...P[0], ...P[1], ...P[2], ...P[0], ...P[2], ...P[3]); else v.push(...P[0], ...P[1], ...P[2]);
      },
      flush(out) { for (const [hex, v] of B) { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); out.push(piece(g, hex)); } }
    };
  }
  const UPV = [0, 1, 0], DNV = [0, -1, 0];
  const v3 = (p, z) => [p[0], z, p[1]];
  const polyArea = P => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
  function inset(P, d) {                                                     // the polygon d metres inside (mitred corners)
    const s = polyArea(P) > 0 ? 1 : -1, n = P.length, N = [];
    for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; N.push([-(b[1] - a[1]) / L * s, (b[0] - a[0]) / L * s]); }
    return P.map((p, i) => { const n1 = N[(i + n - 1) % n], n2 = N[i], k = d / (1 + n1[0] * n2[0] + n1[1] * n2[1]); return [p[0] + (n1[0] + n2[0]) * k, p[1] + (n1[1] + n2[1]) * k]; });
  }
  const segDist = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L2)); return Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k); };
  function fortress(V, out) {
    const F = fbuf(), C = V.c, B = hgt(C[0], C[1]), H = V.H, GW = 2.5, GH = 4.0;
    const mag = V.mag, roots = V.roots, inw = polyArea(mag) > 0 ? 1 : -1;
    const edgeN = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / L * inw, -(b[0] - a[0]) / L * inw]; };   // outward
    // the gates: their curtain in the magistral (FA→FB of side k: points 5k+2, 5k+3) and in the roots (2k, 2k+1)
    const gate = {}; for (const g of V.gates) gate[g.k] = g;
    const split = (a, b, g) => { const t = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(t[0], t[1]); t[0] /= L; t[1] /= L;
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return [[m[0] - t[0] * GW, m[1] - t[1] * GW], [m[0] + t[0] * GW, m[1] + t[1] * GW]]; };
    // the scarp (battered 0.35 m), its cordon, and the parapet: a profile [inset, height above the scarp's top] mitred round the magistral
    const PROF = [[0, 0.15, FC_.grass2], [1.0, 1.35, FC_.grass2], [2.4, 1.35, FC_.grass], [2.7, 0.5, FC_.banq], [3.2, 0.5, FC_.grass], [3.3, 0, null]];
    const rings = PROF.map(([d]) => inset(mag, d)), foot = inset(mag, -0.35), cord = inset(mag, -0.22);
    for (let i = 0; i < mag.length; i++) {
      const j = (i + 1) % mag.length, o = edgeN(mag[i], mag[j]), k = Math.floor(i / 5), g = i % 5 === 2 && gate[k];
      const wall = (p, q, fp, fq, z0, z1) => F.add(FC_.stone, [v3(fp, z0), v3(fq, z0), v3(q, z1), v3(p, z1)], [o[0], 0, o[1]]);
      if (g) {
        const [l, r] = split(mag[i], mag[j], g), [fl, fr] = split(foot[i], foot[j], g);
        wall(mag[i], l, foot[i], fl, B - 0.3, B + H + 0.15); wall(r, mag[j], fr, foot[j], B - 0.3, B + H + 0.15);
        F.add(FC_.stone, [v3(l, B + GH), v3(r, B + GH), v3(r, B + H + 0.15), v3(l, B + H + 0.15)], [o[0], 0, o[1]]);
      } else wall(mag[i], mag[j], foot[i], foot[j], B - 0.3, B + H + 0.15);
      // the cordon: a rounded moulding a little below the top
      F.add(FC_.cordon, [v3(cord[i], B + H - 0.55), v3(cord[j], B + H - 0.55), v3(cord[j], B + H - 0.3), v3(cord[i], B + H - 0.3)], [o[0], 0, o[1]]);
      F.add(FC_.cordon, [v3(cord[i], B + H - 0.3), v3(cord[j], B + H - 0.3), v3(mag[j], B + H - 0.3), v3(mag[i], B + H - 0.3)], UPV);
      for (let s = 0; s + 1 < PROF.length; s++) {
        const A = rings[s], Bq = rings[s + 1], za = B + H + PROF[s][1], zb = B + H + PROF[s + 1][1];
        F.add(PROF[s][2], [v3(A[i], za), v3(A[j], za), v3(Bq[j], zb), v3(Bq[i], zb)], UPV);
      }
    }
    // the terreplein: inside the parapet, round the hole of the town (the roots' polygon 8 m in)
    const T0 = rings[rings.length - 1], hole = inset(roots, 8), base = inset(roots, 16);
    { const tris = T3.ShapeUtils.triangulateShape(T0.map(p => new T3.Vector2(p[0], p[1])), [hole.map(p => new T3.Vector2(p[0], p[1]))]), all = T0.concat(hole);
      for (const t of tris) F.add(FC_.grass, t.map(k => v3(all[k], B + H)), UPV); }
    // the inner talus, down to the town; over a gate only its top, above the vault, and the wing walls of the passage
    for (let i = 0; i < roots.length; i++) {
      const j = (i + 1) % roots.length, k = i >> 1, g = i % 2 === 0 && gate[k];
      const q = (p1, p2, p3, p4) => F.add(FC_.talus, [v3(p1, B + H), v3(p2, B + H), v3(p3, B), v3(p4, B)], UPV);
      if (!g) { q(hole[i], hole[j], base[j], base[i]); continue; }
      const [h1, h2] = split(hole[i], hole[j], g), [b1, b2] = split(base[i], base[j], g), mid = inset(roots, 10.4), [m1, m2] = split(mid[i], mid[j], g), zm = B + H * (16 - 10.4) / 8;
      q(hole[i], h1, b1, base[i]); q(h2, hole[j], base[j], b2);
      F.add(FC_.talus, [v3(h1, B + H), v3(h2, B + H), v3(m2, zm), v3(m1, zm)], UPV);
      const inV = [-g.n[0], 0, -g.n[1]], ax = [g.n[1], 0, -g.n[0]];
      F.add(FC_.stone, [v3(m1, B + GH), v3(m2, B + GH), v3(m2, zm), v3(m1, zm)], inV);   // the headwall over the inner mouth
      // the wing walls, each facing the passage
      const side = (m, b, p) => { const dx = p[0] - (m[0] + b[0]) / 2, dy = p[1] - (m[1] + b[1]) / 2; return [dx, 0, dy]; };
      F.add(FC_.stone2, [v3(m1, B), v3(m1, zm), v3(b1, B)], side(m1, b1, g.p)); F.add(FC_.stone2, [v3(m2, B), v3(m2, zm), v3(b2, B)], side(m2, b2, g.p));
      // the vault: its walls and ceiling from the façade to the inner mouth
      const [l, r] = split(mag[5 * k + 2], mag[5 * k + 3], g);
      F.add(FC_.vault, [v3(l, B), v3(m1, B), v3(m1, B + GH), v3(l, B + GH)], side(l, m1, g.p)); F.add(FC_.vault, [v3(r, B), v3(m2, B), v3(m2, B + GH), v3(r, B + GH)], side(r, m2, g.p));
      F.add(FC_.dark, [v3(l, B + GH), v3(r, B + GH), v3(m2, B + GH), v3(m1, B + GH)], DNV);
    }
    // the ditch's far side: the counterscarp, the covered way and its crest, the glacis down to the country; swept
    // ray by ray from the centre, with the true distance to the counterscarp (rounded before the bastions' points)
    const S = V.star, dS = (x, y) => { let d = 1e9; for (let i = 0; i < S.length; i++) d = Math.min(d, segDist(x, y, S[i], S[(i + 1) % S.length])); return d; };
    const rayHit = a => { const d = [Math.cos(a), Math.sin(a)]; let best = 0;
      for (let i = 0; i < S.length; i++) { const p = S[i], q = S[(i + 1) % S.length], s = [q[0] - p[0], q[1] - p[1]], den = d[0] * s[1] - d[1] * s[0]; if (Math.abs(den) < 1e-9) continue;
        const ap = [p[0] - C[0], p[1] - C[1]], t = (ap[0] * s[1] - ap[1] * s[0]) / den, u = (ap[0] * d[1] - ap[1] * d[0]) / den; if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6 && t > best) best = t; }
      return best; };
    const at_ = (a, dist, r0) => { let lo = r0, hi = r0 + dist * 3 + 6; for (let n = 0; n < 26; n++) { const m = (lo + hi) / 2; if (dS(C[0] + Math.cos(a) * m, C[1] + Math.sin(a) * m) < dist) lo = m; else hi = m; } return lo; };
    const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
    const GAPS = V.gates.map(g => { const a = Math.atan2(g.n[1], g.n[0]); return { a, d: Math.asin(3.6 / rayHit(a)), g }; });
    const ang = []; for (let k = 0; k < 360; k++) ang.push(k * Math.PI / 180);
    for (const p of S) ang.push(Math.atan2(p[1] - C[1], p[0] - C[0]));
    for (const q of GAPS) ang.push(q.a - q.d, q.a + q.d);
    const A = [...new Set(ang.map(a => +(((a % TAU) + TAU) % TAU).toFixed(6)))].sort((a, b) => a - b);
    const prof = A.map(a => { const r0 = rayHit(a), P = r => [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r], g = P(at_(a, 38, r0));
      return { a, s: P(r0), w: P(at_(a, 7, r0)), c: P(at_(a, 8, r0)), g, zg: hgt(g[0], g[1]) + 0.03 }; });
    const CWZ = B + 1.2, CRZ = B + 2.6;
    for (let i = 0; i < prof.length; i++) {
      const p = prof[i], q = prof[(i + 1) % prof.length], am = p.a + wrap(q.a - p.a) / 2;
      if (GAPS.some(G => Math.abs(wrap(am - G.a)) < G.d)) continue;
      const toC = [-Math.cos(am), 0, -Math.sin(am)];
      F.add(FC_.cwall, [v3(p.s, B - 0.2), v3(q.s, B - 0.2), v3(q.s, CWZ), v3(p.s, CWZ)], toC);
      F.add(FC_.cw, [v3(p.s, CWZ), v3(q.s, CWZ), v3(q.w, CWZ), v3(p.w, CWZ)], UPV);
      F.add(FC_.grass2, [v3(p.w, CWZ), v3(q.w, CWZ), v3(q.c, CRZ), v3(p.c, CRZ)], UPV);
      F.add(FC_.glacis, [v3(p.c, CRZ), v3(q.c, CRZ), v3(q.g, q.zg), v3(p.g, p.zg)], UPV);
    }
    for (const G of GAPS) for (const sg of [-1, 1]) {                       // the sides of the cut through the covered way and the glacis
      const a = G.a + sg * G.d, p = prof.reduce((b, x) => Math.abs(wrap(x.a - a)) < Math.abs(wrap(b.a - a)) ? x : b), want = [-Math.cos(G.a + sg * Math.PI / 2), 0, -Math.sin(G.a + sg * Math.PI / 2)];
      F.add(FC_.cwall, [v3(p.s, B - 0.2), v3(p.w, B - 0.2), v3(p.w, CWZ), v3(p.s, CWZ)], want);
      F.add(FC_.cwall, [v3(p.w, B - 0.2), v3(p.c, B - 0.2), v3(p.c, CRZ), v3(p.w, CWZ)], want);
      F.add(FC_.cwall, [v3(p.c, B - 0.2), v3(p.g, p.zg - 0.2), v3(p.c, CRZ)], want);
    }
    F.flush(out);
    // the gates' stonework: the Porte de France (pilasters, entablature, pediment, the sun) and the Porte de Bourgogne
    for (const g of V.gates) {
      const door = Math.atan2(g.n[1], g.n[0]), o = [], rich = /France/.test(g.name);
      for (const sz of [-1, 1]) o.push(piece(box(0.45, GH + 0.9, 0.75), FC_.cordon, 0.2, (GH + 0.9) / 2, sz * (GW + 0.38)));
      o.push(piece(box(0.55, 0.85, 2 * GW + 1.9), FC_.cordon, 0.25, GH + 0.42, 0), piece(box(0.5, 0.5, 0.7), '#e2d8bd', 0.22, GH - 0.15, 0));   // entablature and keystone
      if (rich) {
        const pd = prism(2 * GW + 2.1, 0.6, 1.35); pd.rotateY(Math.PI / 2); o.push(piece(pd, FC_.cordon, 0.25, GH + 0.85, 0));
        o.push(piece(cyl(0.42, 0.42, 0.08, 12), '#c9a44a', 0.56, GH + 1.35, 0, 0, 0, Math.PI / 2));
        for (const sz of [-1, 1]) o.push(piece(box(0.5, 0.5, 0.5), FC_.cordon, 0.25, GH + 1.1, sz * (GW + 1.15)), piece(new T3.SphereGeometry(0.28, 6, 4), '#d9cdae', 0.25, GH + 1.55, sz * (GW + 1.15)));
      }
      at(o, out, g.p[0], g.p[1], door, B - hgt(g.p[0], g.p[1]));
      // the inner mouth: a plain frame
      const m = [g.p[0] - g.n[0] * 10.4, g.p[1] - g.n[1] * 10.4], f = [];
      for (const sz of [-1, 1]) f.push(piece(box(0.4, GH + 0.5, 0.6), FC_.stone2, -0.2, (GH + 0.5) / 2, sz * (GW + 0.3)));
      f.push(piece(box(0.45, 0.55, 2 * GW + 1.2), FC_.stone2, -0.22, GH + 0.27, 0));
      at(f, out, m[0], m[1], door, B - hgt(m[0], m[1]));
    }
    // the échauguettes at the bastions' points: a corbelled turret with a stone dome
    for (let k = 0; k < 6; k++) {
      const p = mag[5 * k], dx = p[0] - C[0], dy = p[1] - C[1], L = Math.hypot(dx, dy);
      const x = p[0] - dx / L * 0.4, y = p[1] - dy / L * 0.4, o = [];
      o.push(piece(new T3.ConeGeometry(0.85, 1.2, 8), FC_.stone2, 0, -0.6, 0, Math.PI, 0, 0), piece(cyl(0.85, 0.85, 1.9, 8), FC_.stone, 0, 0.95, 0),
        piece(new T3.SphereGeometry(0.95, 8, 4, 0, TAU, 0, Math.PI / 2), FC_.stone2, 0, 1.9, 0), piece(box(0.12, 0.6, 0.25), FC_.dark, 0.82, 1.1, 0), piece(cyl(0.06, 0.06, 0.5, 5), FC_.stone2, 0, 2.95, 0));
      at(o, out, x, y, Math.atan2(dy, dx), B + H - 0.4 - hgt(x, y));
    }
  }

  // The depot's buildings (props, local +x = the front): Saint-Dagobert with its porch tower, the barracks, the
  // governor's house, the powder magazine, the well, the flagpole, a sentry box, the chapel of Longwy-Bas, and the
  // range's butts and targets.
  const WALL = '#e4d9bf', WALL2 = '#d8ccb0', SLATE = '#5f6872', TILE = '#9b5b3f', WIN = '#3a3f47', DOORC = '#4b3524';
  const windows = (o, x, z0, z1, ys, n, w = 0.9, h = 1.4) => { for (const y of ys) for (let k = 0; k < n; k++) { const z = z0 + (z1 - z0) * (k + 0.5) / n; o.push(piece(box(0.12, h, w), WIN, x, y, z), piece(box(0.16, 0.12, w + 0.25), '#cbbd9c', x, y - h / 2 - 0.06, z)); } };
  function casWing(L, doors) {                                              // a barracks wing: 7 m deep, two storeys (low enough for the view to see into the yard), slate roof
    const o = [piece(box(7, 6.6, L), WALL, 0, 3.3, 0)], rf = prism(L + 0.3, 7.6, 2.8); rf.rotateY(Math.PI / 2); o.push(piece(rf, SLATE, 0, 6.6, 0));
    const n = Math.max(2, Math.round(L / 3)); windows(o, 3.54, -L / 2, L / 2, [2.2, 5.0], n); windows(o, -3.54, -L / 2, L / 2, [5.0], n);
    if (doors) for (const z of L > 16 ? [-L / 4, L / 4] : [0]) o.push(piece(box(0.2, 2.6, 1.6), DOORC, 3.58, 1.3, z), piece(box(0.4, 0.35, 2.1), '#cfc2a4', 3.6, 2.8, z));
    for (const z of L > 16 ? [-L / 3, 0, L / 3] : [-L / 4, L / 4]) o.push(piece(box(0.8, 1.8, 1.1), '#b8aa8c', 0, 8.6, z));
    o.push(piece(box(7.2, 0.3, L + 0.2), '#cfc2a4', 0, 0.15, 0));
    return o;
  }
  Object.assign(P, {
    church() {
      const o = [piece(box(17, 9, 10), WALL, -3.5, 4.5, 0), piece(prism(17.4, 10.8, 4.6), SLATE, -3.5, 9, 0)];
      o.push(piece(new T3.CylinderGeometry(4.6, 4.6, 8, 10, 1, false, Math.PI, Math.PI), WALL2, -12, 4, 0), piece(new T3.ConeGeometry(4.9, 3.6, 10, 1, false, Math.PI, Math.PI), SLATE, -12, 9.8, 0));   // the apse
      for (const z of [-5.06, 5.06]) for (let k = 0; k < 4; k++) o.push(piece(box(1.4, 3.2, 0.12), WIN, -10 + k * 4, 5.2, z), piece(box(0.6, 7, 0.6), WALL2, -11.8 + k * 4, 3.5, z * 1.06));
      o.push(piece(box(7, 19, 7), WALL2, 8.5, 9.5, 0), piece(box(7.3, 0.5, 7.3), '#cfc2a4', 8.5, 12.2, 0), piece(box(7.3, 0.5, 7.3), '#cfc2a4', 8.5, 19.1, 0));
      const sp = new T3.ConeGeometry(4.6, 8.5, 4); sp.rotateY(Math.PI / 4); o.push(piece(sp, SLATE, 8.5, 23.6, 0), piece(cyl(0.06, 0.06, 1.6, 4), IRON, 8.5, 28.4, 0), piece(box(0.06, 0.06, 0.8), IRON, 8.5, 28.6, 0));
      for (const [x, z, ry] of [[12.06, 0, 0], [8.5, 3.56, Math.PI / 2], [8.5, -3.56, Math.PI / 2], [4.94, 0, 0]]) o.push(piece(box(0.12, 2.6, 1.2), WIN, x, 16.4, z, 0, ry, 0));   // the belfry
      o.push(piece(cyl(1.05, 1.05, 0.12, 14), '#f1ead6', 12.08, 13.6, 0, 0, 0, Math.PI / 2), piece(box(0.06, 0.8, 0.08), '#222', 12.16, 13.85, 0), piece(box(0.06, 0.08, 0.6), '#222', 12.16, 13.6, 0.2));   // the clock
      o.push(piece(box(0.2, 3.6, 2.2), DOORC, 12.06, 1.8, 0), piece(box(0.3, 0.5, 3.0), '#cfc2a4', 12.1, 3.9, 0), piece(box(0.6, 0.3, 4), '#a59a84', 12.6, 0.15, 0));
      return o;
    },
    barracks() {
      const L = 42, o = [piece(box(10, 10, L), WALL, 0, 5, 0)], rf = prism(L + 0.4, 10.6, 3.8); rf.rotateY(Math.PI / 2); o.push(piece(rf, SLATE, 0, 10, 0));
      windows(o, 5.04, -L / 2, L / 2, [2.2, 5.3, 8.3], 14); windows(o, -5.04, -L / 2, L / 2, [5.3, 8.3], 14);
      for (const z of [-8, 8]) o.push(piece(box(0.2, 2.8, 1.8), DOORC, 5.08, 1.4, z), piece(box(0.4, 0.4, 2.4), '#cfc2a4', 5.1, 3.0, z));
      for (const z of [-15, -5, 5, 15]) o.push(piece(box(0.9, 2.2, 1.2), '#b8aa8c', 0, 12.6, z));
      o.push(piece(box(10.2, 0.3, L + 0.2), '#cfc2a4', 0, 0.15, 0));
      return o;
    },
    // The barracks of lesson 1 round its walled yard (owner, 16 December 2026: «perquè al mig d'una plaça hi ha un
    // campament muntat i un mur de pedra?» → «Pati de la caserna»): three wings 7 m deep, their fronts (+x) on the
    // yard, and the yard's gateway in its south wall (lessons3d.js, DECOR of lesson 1).
    casW() { return casWing(21.2, true); }, casN() { return casWing(11.2, false); }, casE() { return casWing(14.2, true); },
    casGate() {
      const o = [];
      for (const z of [-2.06, 2.06]) o.push(piece(box(0.7, 4.0, 0.62), WALL2, 0, 2.0, z), piece(box(0.85, 0.35, 0.78), '#cfc2a4', 0, 4.17, z));
      o.push(piece(box(0.7, 0.7, 4.8), WALL2, 0, 4.7, 0), piece(box(0.85, 0.22, 5.0), '#cfc2a4', 0, 5.16, 0), piece(box(0.12, 0.42, 1.6), '#3a4a6a', 0.38, 4.7, 0));
      return o;
    },
    govHouse() {
      const o = [piece(box(9, 8, 14), WALL2, 0, 4, 0), piece((() => { const g = prism(14.4, 9.6, 3.6); g.rotateY(Math.PI / 2); return g; })(), TILE, 0, 8, 0)];
      windows(o, 4.54, -7, 7, [2.4, 5.6], 5); o.push(piece(box(0.2, 2.6, 1.6), DOORC, 4.58, 1.3, 0), piece(box(1.2, 0.3, 3), '#b5aa92', 5.0, 0.15, 0), piece(box(0.8, 1.8, 0.9), '#a89a7c', 0, 9.6, 4.5));
      return o;
    },
    magazine() {
      const o = [piece(box(7, 4.2, 10), '#b9aa8a', 0, 2.1, 0)], rf = prism(10.4, 8.2, 3.2); rf.rotateY(Math.PI / 2); o.push(piece(rf, '#a79878', 0, 4.2, 0));
      for (const z of [-3.4, 0, 3.4]) for (const sx of [-1, 1]) o.push(piece(box(1.2, 3.2, 0.9), '#a99b7c', sx * 4.0, 1.6, z));
      o.push(piece(box(0.2, 2.2, 1.3), '#3d2f22', 3.56, 1.1, 0), piece(box(0.12, 0.25, 0.5), WIN, 3.56, 3.3, -2.5), piece(box(0.12, 0.25, 0.5), WIN, 3.56, 3.3, 2.5));
      return o;
    },
    well() {
      return [piece(cyl(1.0, 1.05, 0.9, 12), '#b3a78c', 0, 0.45, 0), piece(cyl(0.78, 0.78, 0.05, 12), '#2f3a3e', 0, 0.88, 0),
        rod(0.07, WOOD2, [0, 0, -0.95], [0, 2.3, -0.95]), rod(0.07, WOOD2, [0, 0, 0.95], [0, 2.3, 0.95]), rod(0.05, WOOD2, [0, 1.9, -1.0], [0, 1.9, 1.0]),
        piece(prism(0.9, 2.6, 0.7), TILE, 0, 2.3, 0, 0, Math.PI / 2, 0), piece(cyl(0.18, 0.15, 0.3, 8), WOOD, 0.1, 1.45, 0)];
    },
    flagpole() {
      const o = [piece(box(1.2, 0.4, 1.2), '#b3a78c', 0, 0.2, 0), rod(0.08, '#efe8d8', [0, 0.4, 0], [0, 12, 0], 6), piece(new T3.SphereGeometry(0.14, 6, 4), '#c9a44a', 0, 12.1, 0)];
      [['#1f3a78', 0.5], ['#f4f1e8', 1.5], ['#b0392e', 2.5]].forEach(([c, x]) => o.push(piece(box(1.0, 2.1, 0.03), c, 0, 10.85, x)));
      return o;
    },
    sentry() { return [piece(box(1.1, 2.3, 1.1), '#d6c8a2', 0, 1.15, 0), piece(prism(1.3, 1.3, 0.55), '#5f6872', 0, 2.3, 0), piece(box(0.06, 1.8, 0.7), '#3a2e22', 0.56, 1.0, 0),
      piece(box(1.12, 0.3, 1.12), '#2f5a8a', 0, 1.9, 0), piece(box(1.12, 0.3, 1.12), '#b0392e', 0, 1.4, 0)]; },
    chapel() {
      const o = [piece(box(8, 5.2, 5), WALL, 0, 2.6, 0), piece(prism(8.3, 5.6, 2.8), SLATE, 0, 5.2, 0), piece(box(0.5, 2.4, 1.6), WALL2, 4.1, 7.0, 0), piece(box(0.14, 1.0, 0.7), WIN, 4.36, 7.1, 0)];
      o.push(piece(box(0.16, 2.4, 1.4), DOORC, 4.04, 1.2, 0), piece(box(0.05, 0.9, 0.08), IRON, 4.3, 8.8, 0), piece(box(0.05, 0.08, 0.5), IRON, 4.3, 9.0, 0));
      windows(o, 0, -3, 3, [3], 2, 0.7, 1.4); return o;
    },
    butts() {                                                                // the range's earth bank, its timber face toward the firing line
      const g = prism(22, 7, 3.4); return [piece(g, '#8e7a55'), piece(box(22, 0.4, 7), '#7f6e4c', 0, 0.2, 0)];
    },
    target() {
      const o = [rod(0.06, WOOD2, [0, 0, -0.5], [0, 2.1, -0.5]), rod(0.06, WOOD2, [0, 0, 0.5], [0, 2.1, 0.5]), piece(box(0.06, 1.7, 1.2), '#efe6cf', 0, 1.25, 0)];
      o.push(piece(box(0.07, 0.6, 0.6), '#2c2a28', 0, 1.35, 0), piece(box(0.08, 0.2, 0.2), '#efe6cf', 0, 1.35, 0));
      return o;
    }
  });

  // two ways that run together over a water get one bridge each from interlude.js (a high road and a block road on the
  // same line near Avesnes): bridges whose centres lie within 7 m and that run the same way become one bridge, wide and
  // long enough for both (roads3d.js reads the same list, so its ways run over the merged deck)
  K.mergeBridges = function (items) {
    const B = items.filter(it => it._k === 'bridge'); if (B.length < 2) return items;
    const used = new Set(), out = items.filter(it => it._k !== 'bridge');
    for (const a of B) {
      if (used.has(a)) continue; used.add(a);
      const [x, y, ang, o = {}] = a._a, c = Math.cos(ang), sn = Math.sin(ang), grp = [[0, 0, o]];
      for (const b of B) { if (used.has(b)) continue; const [bx, by, bang, bo = {}] = b._a, dx = bx - x, dy = by - y;
        if (Math.hypot(dx, dy) < 7 && Math.abs(Math.sin(bang - ang)) < 0.4 && !!bo.stone === !!o.stone) { used.add(b); grp.push([dx * c + dy * sn, -dx * sn + dy * c, bo]); } }
      if (grp.length === 1) { out.push(a); continue; }
      const u0 = Math.min(...grp.map(g => g[0])), u1 = Math.max(...grp.map(g => g[0])), v0 = Math.min(...grp.map(g => g[1])), v1 = Math.max(...grp.map(g => g[1])), um = (u0 + u1) / 2, vm = (v0 + v1) / 2;
      const w = Math.max(...grp.map(g => g[2].width || 3.5)) + (v1 - v0), span = Math.max(...grp.map(g => g[2].span || 10)) + (u1 - u0);
      out.push({ _k: 'bridge', _a: [x + c * um - sn * vm, y + sn * um + c * vm, ang, Object.assign({}, o, { width: w, span })] });
    }
    return out;
  };

  K.build = function (L, items, root) {
    WIDE = !!(L && L.world);
    items = K.mergeBridges(items);
    const R = seeded(97), RS = seeded(211), parts = [], glow = [];   // RS: the bank stones, apart so the rest keeps its layout
    // the crossings as rectangles along the way (a bridge with its wing walls, a ford with its approaches): no reeds or
    // bank stones on them (roads3d.js runs the way over the deck and down to the water there)
    const crossings = items.filter(it => it._k === 'bridge' || it._k === 'ford').map(it => { const [x, y, ang, o = {}] = it._a;
      return it._k === 'bridge' ? [x, y, ang, ((o.span || 10) + (o.stone ? 3 : 1)) / 2 + 3, (o.width || 3.5) / 2 + 2.6] : [x, y, ang, (o.n || 6) * (o.step || 0.85) / 2 + 1.5, 2.6]; });
    const FB = window.V3D_FOREST ? V3D_FOREST.footbridges(L) : [];   // the log footbridges of the forest brooks (forest3d.js, vegetation v4)
    for (const [x, y, h, w] of FB) crossings.push([x, y, h, (w + 3.4) / 2 + 1.2, 2.4]);
    const clearBank = (x, y) => !crossings.some(([cx, cy, ang, hu, hv]) => { const dx = x - cx, dy = y - cy, c = Math.cos(ang), sn = Math.sin(ang); return Math.abs(dx * c + dy * sn) < hu && Math.abs(-dx * sn + dy * c) < hv; });
    // the sunken rivers of water3d.js (art direction v4; gfx.river 'rich', the open world and the walks): their banks,
    // bridges, islets, reeds and boats are drawn there, and the flat ribbon, bank stones, reeds and bridges below are not
    const WR = window.V3D_WATER && V3D_WATER.wants(L) ? V3D_WATER : null;
    if (WR) WR.build(L, items, root); else if (window.V3D_WATER) V3D_WATER.rivers = [];
    // water
    for (const it of items) if (it._k === 'river' && it.line && !WR) {
      const line = it.line.map(p => Array.isArray(p) ? p : [p.x, p.y]);
      const rg = ribbon(line, it.width + 0.3, 0.22);
      for (const br of items) if (br._k === 'bridge' && (br._a[3] || {}).stone) {             // under a stone bridge the water sinks below its deck
        const [bx, by, ang, o] = br._a, c = Math.cos(ang), sn = Math.sin(ang), pos = rg.attributes.position;
        for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), u = (x - bx) * c + (z - by) * sn, v = -(x - bx) * sn + (z - by) * c;
          if (Math.abs(u) < (o.span || 10) / 2 + 0.6 && Math.abs(v) < (o.width || 3.5) / 2 + 0.25) pos.setY(i, hgt(x, z) - 0.12); }
        rg.computeVertexNormals();
      }
      for (const [bx, by, h, w] of FB) {                                       // and under a log footbridge (forest3d.js)
        const c = Math.cos(h), sn = Math.sin(h), pos = rg.attributes.position;
        for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), u = (x - bx) * c + (z - by) * sn, v = -(x - bx) * sn + (z - by) * c;
          if (Math.abs(u) < (w + 3.4) / 2 + 0.5 && Math.abs(v) < 1.4) pos.setY(i, Math.min(pos.getY(i), hgt(x, z) - 0.06)); }
        rg.computeVertexNormals();
      }
      const m = new T3.Mesh(rg, WATER); m.receiveShadow = true; root.add(m);
      stonesAlong(line, [-(it.width / 2 + 0.35), it.width / 2 + 0.35], RS, 0.12, parts, clearBank);   // grey stones on the banks
      for (const side of [-1, 1]) for (const p of offsetLine(line, side * (it.width / 2 + 0.5))) if (R() < 0.55) {   // reeds on the banks
        const x = p[0] + (R() - 0.5), y = p[1] + (R() - 0.5); if (!clearBank(x, y)) continue; for (let k = 0; k < 3; k++) parts.push(...(() => { const g = new T3.ConeGeometry(0.05, 0.7 + R() * 0.5, 3); return [piece(g, R() < 0.5 ? '#6f8a45' : '#86a052', x + (R() - 0.5) * 0.4, hgt(x, y) + 0.35, y + (R() - 0.5) * 0.4)]; })());
      }
    }
    for (const it of items) if (it._k === 'pond') {
      const sp = MapKit.smooth(it._a[0].concat([it._a[0][0]]), 6), g = pondGeo(sp);
      const m = new T3.Mesh(g, WATER); m.receiveShadow = true; root.add(m);
      { const cx = sp.reduce((a, p) => a + p[0], 0) / sp.length, cy = sp.reduce((a, p) => a + p[1], 0) / sp.length, ring = sp.map(([x, y]) => { const dd = Math.hypot(x - cx, y - cy) || 1; return [x + (x - cx) / dd * 0.4, y + (y - cy) / dd * 0.4]; });
        stonesAlong(ring, 0, RS, 0.12, parts, () => true); }
    }
    for (const it of items) if (it._k === 'ford') {
      const [x, y, ang, o = {}] = it._a, n = o.n || 6, st = o.step || 0.85, Rf = seeded(o.seed || 3);
      for (let k = 0; k < n; k++) { const px = x + Math.cos(ang) * (k - (n - 1) / 2) * st + (Rf() - 0.5) * 0.25, py = y + Math.sin(ang) * (k - (n - 1) / 2) * st + (Rf() - 0.5) * 0.25;
        const g = new T3.IcosahedronGeometry(1, 0); g.scale(0.32 + Rf() * 0.15, 0.12, 0.24 + Rf() * 0.1); g.rotateY(Rf() * TAU); parts.push(piece(g, Rf() < 0.5 ? '#c9bfa6' : '#b4ab94', px, hgt(px, py) + 0.14, py)); }
    }
    for (const it of items) if (it._k === 'bridge' && (it._a[3] || {}).stone && !WR) {   // a stone bridge (the walking interludes): a paved deck on the ground, parapets, cutwaters
      const [x, y, ang, o] = it._a, span = o.span || 10, w = o.width || 4, c = Math.cos(ang), sn = Math.sin(ang), L = span + 3;
      const pt = (u, v) => [x + c * u - sn * v, y + sn * u + c * v];
      for (let u = -L / 2; u < L / 2 - 0.01; u += 1) {                         // one metre at a time, following the ground
        const [px, py] = pt(u + 0.5, 0), g0 = hgt(px, py), out = [];
        out.push(piece(box(1.02, 0.5, w), R() < 0.5 ? '#8e9196' : '#82858b', 0, -0.13, 0));
        for (const sz of [-1, 1]) { out.push(piece(box(1.02, 0.62, 0.34), R() < 0.5 ? '#a3a6aa' : '#979a9f', 0, 0.35, sz * (w / 2 + 0.12)), piece(box(1.06, 0.08, 0.42), '#7c7f84', 0, 0.69, sz * (w / 2 + 0.12)));
          out.push(piece(box(1.02, 1.1, 0.3), '#8a8d92', 0, -0.5, sz * (w / 2 + 0.2))); }
        for (const g of out) { g.rotateY(-ang); g.translate(px, g0, py); parts.push(g); }
      }
      // the wing walls: at each end the parapets turn outwards and step down to the bank, ending in a pier (the ditches of
      // the road stop against them)
      for (const su of [-1, 1]) for (const sz of [-1, 1]) {
        const a = 0.62, len = 2.4, dx = su * Math.cos(a), dz = sz * Math.sin(a), u0 = su * (L / 2 - 0.05), v0 = sz * (w / 2 + 0.12), phi = Math.atan2(-dz, dx);
        const cu = u0 + dx * len / 2, cv = v0 + dz * len / 2, eu = u0 + dx * len, ev = v0 + dz * len, [wx, wy] = pt(cu, cv), [qx, qy] = pt(eu, ev), gw = hgt(wx, wy), gq = hgt(qx, qy);
        const wall = [piece(box(len + 0.2, 1.05, 0.34), R() < 0.5 ? '#a3a6aa' : '#979a9f', 0, 0.02, 0), piece(box(len + 0.24, 0.08, 0.42), '#7c7f84', 0, 0.58, 0)];
        for (const g of wall) { g.rotateY(phi); g.translate(cu, 0, cv); g.rotateY(-ang); g.translate(x, gw, y); parts.push(g); }
        const pier = [piece(box(0.5, 0.95, 0.5), '#8f9297', 0, 0.3, 0), piece(box(0.58, 0.1, 0.58), '#7c7f84', 0, 0.82, 0)];
        for (const g of pier) { g.translate(eu + dx * 0.1, 0, ev + dz * 0.1); g.rotateY(-ang); g.translate(x, gq, y); parts.push(g); }
      }
      for (const sz of [-1, 1]) for (const u of [-span / 4, span / 4]) {       // the cutwaters on both faces, against the stream
        const [px, py] = pt(u, sz * (w / 2 + 0.6)), g = new T3.CylinderGeometry(0.01, 0.6, 1.0, 3); g.rotateY(sz > 0 ? -Math.PI / 2 : Math.PI / 2);
        const p = piece(g, '#8a8d92', 0, 0.1, 0); p.rotateY(-ang); p.translate(px, hgt(px, py) - 0.2, py); parts.push(p);
      }
      continue;
    }
    for (const it of items) if (it._k === 'bridge' && !WR) {                // a timber bridge on stone abutments
      const [x, y, ang, o = {}] = it._a, span = o.span || 10, w = o.width || 3.5, out = [];
      if (o.stone) continue;
      const ends = [-1, 1].map(k => hgt(x + Math.cos(ang) * k * span / 2, y + Math.sin(ang) * k * span / 2)), y0 = Math.max(...ends) - hgt(x, y) + 0.35;
      out.push(piece(box(span + 1, 0.22, w), '#8b6540', 0, y0, 0));
      for (let k = -span / 2; k <= span / 2 + 0.01; k += 0.5) out.push(piece(box(0.06, 0.02, w), '#6f5034', k, y0 + 0.12, 0));
      for (const sz of [-1, 1]) { out.push(piece(box(span + 1, 0.1, 0.12), '#7a5734', 0, y0 + 0.95, sz * (w / 2 - 0.06)));
        for (let k = -span / 2; k <= span / 2 + 0.01; k += span / 5) out.push(piece(box(0.12, 0.85, 0.12), '#6b4a2b', k, y0 + 0.52, sz * (w / 2 - 0.06))); }
      for (const sx of [-1, 1]) out.push(piece(box(1.4, y0 + 0.8, w + 0.6), STONE, sx * (span / 2 + 0.2), (y0 - 0.8) / 2 + 0.1, 0));
      for (const k of [-span / 4, span / 4]) for (const sz of [-1, 1]) out.push(piece(cyl(0.12, 0.14, y0 + 0.8, 6), '#5d4430', k, (y0 - 0.8) / 2, sz * (w / 2 - 0.4)));
      at(out, parts, x, y, ang);
    }
    // walls: dry stone along the web lines (level 1 keeps only its two short south walls, the rest are its tents)
    const camp = isCamp(items);
    for (const it of items) if (it._k === 'wall') {
      const pts = it._a[0];
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i]; if (camp && !(a[1] === 20 && b[1] === 20)) continue;
        const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(d / 0.7)), ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
        // with houses3d.js, a dry-stone wall built as the houses' walls are (V3D_HOUSES.drystoneGeo); the random numbers
        // of the old blocks are still drawn, so that every later item keeps its place
        const HS = window.V3D_HOUSES;
        if (HS && HS.drystoneGeo) { for (let k = 0; k < n * 5; k++) R();                    // (0.26 longer: the runs overlap at the corners)
          at([HS.drystoneGeo(d + 0.26, { seed: Math.round(a[0] * 31 + a[1] * 17 + b[0] * 7), h: 0.92 })], parts, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, ang); continue; }
        for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, hh = 0.85 + R() * 0.2;
          at([piece(box(d / n + 0.05, hh, 0.5 + R() * 0.08), R() < 0.5 ? '#aaa395' : '#9b9488', 0, hh / 2 - 0.05, 0), piece(box(d / n * 0.9, 0.14, 0.58), '#8f897e', 0, hh, 0, 0, (R() - 0.5) * 0.2, (R() - 0.5) * 0.1)], parts, x, y, ang); }
      }
    }
    // tents of the web map: troop tents, entrance towards the corridor (away from the web's apse)
    // (with houses3d.js, the tent is built as the houses are: V3D_HOUSES.tentGeo, about 2 000 triangles)
    for (const it of items) if (it._k === 'tent') { const [x, y, o = {}] = it._a, w = o.w || 2.5, HS = window.V3D_HOUSES;
      at(HS && HS.tentGeo ? [HS.tentGeo(1.82 * w, w, 1.75, Math.round(x * 13 + y * 7))] : P.troopTent(1.82 * w, w, 1.75), parts, x, y, (o.rot || 0) + Math.PI); }
    // level 1: the camp
    if (camp) for (const [k, x, y, door] of campProps()) at(P[k](), k === 'flame' ? glow : parts, x, y, door);
    // any level may list props of its own (level.props: [kind, x, y, heading]), e.g. the first interlude's camp and cart
    for (const [k, x, y, door] of L.props || []) if (P[k]) at(P[k](), k === 'flame' ? glow : parts, x, y, door || 0);
    // the open world's boulders (campaign/c1-world.js): on the Ardennes heights, by the walls, in the fields
    { const RK = L && (L.rocks || (L.world && window.WALK_OPEN && WALK_OPEN.mon1 && WALK_OPEN.mon1.rocks)); if (RK) { const RR = seeded(401); for (const [x, y, sz] of RK) if (!(window.V3D_FORT && V3D_FORT.covers(x, y, L))) parts.push(bankRock(RR, x, y, sz)); } }   // the walk's own (the depot's escarpment)
    if (L && L.vauban) fortress(L.vauban, parts);                           // the depot's fortress of Longwy-Haut
    if (L && L.world && !window.V3D_ROADS) causeways(items, parts);       // (roads3d.js lays them on its drawn line when it is there)
    buildMarsh(items, root, parts);
    // a large map: one mesh per 96 m cell (V3D_PERF, perf3d.js), so that each is culled on its own; it was one mesh of
    // the whole open world (about 2.6 million triangles, drawn in every pass of every frame)
    if (parts.length && L && L.world && window.V3D_PERF) root.add(V3D_PERF.chunk.parts(parts, merge, MAT, { name: 'country-props', cell: 96 }));
    else if (parts.length) { const m = new T3.Mesh(merge(parts), MAT); m.castShadow = m.receiveShadow = true; root.add(m); }
    if (glow.length) root.add(new T3.Mesh(merge(glow), GLOW));
  };

  // ---------- things that move (the walking interludes): mills and animals ----------
  // level.mills: [{ k: 'wind' | 'water', x, y, h }] (h: the way the sails or the wheel face); level.animals: [{ k: 'cow' |
  // 'sheep' | 'hen', x, y, h, r }] grazing round where they stand (r: how far they wander). Built with the level, turned
  // by K.tick every frame; they never come near the road (the level places them in the fields).
  const LIVE = { mills: [], beasts: [] };
  const mesh = (parts) => { const m = new T3.Mesh(merge(parts), MAT); m.castShadow = m.receiveShadow = true; return m; };
  function windmill() {                                                    // a post mill: trestle, the wooden body on its post, four sails
    const G = new T3.Group(), body = [], sail = [];
    for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) body.push(rod(0.12, WOOD2, [sx * 1.6, 0, sz * 1.6], [0, 2.4, 0], 5));
    body.push(piece(box(1.3, 0.5, 1.3), STONE, 0, 0.25, 0), rod(0.22, WOOD2, [0, 0, 0], [0, 3.4, 0], 6));
    body.push(piece(box(2.6, 3.2, 2.2), '#9a7448', 0, 4.9, 0), piece(prism(2.8, 2.5, 1.2), '#5e4630', 0, 6.5, 0));
    for (let k = -2; k <= 2; k++) body.push(piece(box(2.62, 0.04, 2.22), '#87643c', 0, 3.6 + (k + 2) * 0.62, 0));   // the boarding
    body.push(piece(box(0.06, 1.1, 0.8), '#3a2a1c', -1.32, 4.6, 0), rod(0.07, WOOD2, [-1.3, 3.4, 0], [-3.6, 0.2, 0], 5));   // the door and the ladder at the back
    body.push(rod(0.1, WOOD2, [-1.3, 3.8, 0], [-4.4, 0.6, 0], 5));                                                         // the tail pole
    for (let i = 0; i < 4; i++) {                                                                                         // the sails: a stock and a lattice frame
      const a = i * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
      sail.push(rod(0.08, '#6b4a2b', [0, 0, 0], [0, ca * 5.6, sa * 5.6], 4));
      for (let k = 1; k <= 7; k++) { const r = 0.7 + k * 0.68; sail.push(rod(0.025, '#7a5734', [0, ca * r - sa * 0.05, sa * r + ca * 0.05], [0, ca * r - sa * 1.15, sa * r + ca * 1.15], 3)); }
      const cl = box(0.03, 4.8, 1.0); cl.translate(0, 3.2, 0.62); cl.rotateX(a);
      sail.push(piece(cl, '#e6dcc4'));
    }
    sail.push(piece(cyl(0.22, 0.22, 0.5, 8), WOOD2, 0, 0, 0, 0, 0, Math.PI / 2));
    const S = new T3.Group(); S.position.set(1.45, 5.6, 0); G.add(S);
    // villages v4: houses3d.js draws the mill in its own manner when it is loaded (the same frame and the same sails' hub)
    const MP = window.V3D_HOUSES && V3D_HOUSES.millParts && V3D_HOUSES.millParts();
    if (MP) { for (const [g, to] of [[MP.body, G], [MP.sails, S]]) { const m = new T3.Mesh(g, MAT); m.castShadow = m.receiveShadow = true; to.add(m); } }
    else { G.add(mesh(body)); S.add(mesh(sail)); }
    return { G, spin: S, rate: 0.55 };
  }
  function watermill() {                                                   // an undershot wheel on its axle, by the mill house
    const G = new T3.Group(), wheel = [], R = 1.9;
    for (const sz of [-0.45, 0.45]) { const t = new T3.TorusGeometry(R, 0.08, 4, 18); t.translate(0, 0, sz); wheel.push(piece(t, WOOD2)); }
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; const p = piece(box(0.5, 0.06, 1.0), '#7a5734', Math.cos(a) * (R - 0.1), Math.sin(a) * (R - 0.1), 0, 0, 0, a); wheel.push(p); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; wheel.push(rod(0.05, WOOD2, [0, 0, 0], [Math.cos(a) * R, Math.sin(a) * R, 0], 4)); }
    wheel.push(piece(cyl(0.12, 0.12, 1.6, 8), IRON, 0, 0, 0, Math.PI / 2, 0, 0));
    G.add(mesh([piece(box(0.4, 1.4, 0.4), STONE, 0, 0.5, 1.0), piece(box(0.4, 1.4, 0.4), STONE, 0, 0.5, -1.0)]));
    const S = new T3.Group(); S.position.set(0, 1.25, 0); S.add(mesh(wheel)); G.add(S);
    return { G, spin: S, rate: -0.9, axis: 'z' };
  }
  const BEAST = {
    cow(R) {
      const c = R() < 0.5 ? '#6b4426' : R() < 0.5 ? '#d9d2c3' : '#3c2a1e', p = R() < 0.5 ? '#efe9dc' : '#5a3a22', body = [];
      body.push(piece(box(1.55, 0.72, 0.72), c, 0, 1.0, 0), piece(box(0.7, 0.5, 0.74), p, -0.2, 1.08, 0), piece(box(0.4, 0.2, 0.3), '#e8b8a8', -0.25, 0.58, 0));
      for (const [lx, lz] of [[0.6, 0.24], [0.6, -0.24], [-0.6, 0.24], [-0.6, -0.24]]) body.push(piece(box(0.16, 0.7, 0.16), c, lx, 0.35, lz), piece(box(0.17, 0.1, 0.17), '#2a2420', lx, 0.05, lz));
      body.push(rod(0.03, c, [-0.78, 1.25, 0], [-0.86, 0.55, 0], 4));
      const head = [piece(box(0.5, 0.4, 0.36), c, 0.28, 0, 0), piece(box(0.16, 0.24, 0.3), '#d8b0a0', 0.55, -0.08, 0), rod(0.025, '#e9e2cf', [0.18, 0.18, 0.16], [0.24, 0.32, 0.3], 3), rod(0.025, '#e9e2cf', [0.18, 0.18, -0.16], [0.24, 0.32, -0.3], 3)];
      return { body, head, neck: [0.72, 1.2, 0], speed: 0.35 };
    },
    sheep(R) {
      const wool = R() < 0.85 ? '#ece6d6' : '#3b3430', body = [], g = new T3.IcosahedronGeometry(0.5, 0); g.scale(1.25, 0.8, 0.85);
      body.push(piece(g, wool, 0, 0.66, 0));
      for (const [lx, lz] of [[0.32, 0.17], [0.32, -0.17], [-0.32, 0.17], [-0.32, -0.17]]) body.push(piece(box(0.09, 0.45, 0.09), '#2e2a28', lx, 0.22, lz));
      const head = [piece(box(0.3, 0.24, 0.2), '#2e2a28', 0.14, 0, 0), piece(box(0.06, 0.1, 0.16), '#2e2a28', 0.02, 0.08, 0.13), piece(box(0.06, 0.1, 0.16), '#2e2a28', 0.02, 0.08, -0.13)];
      return { body, head, neck: [0.55, 0.78, 0], speed: 0.4 };
    },
    hen(R) {
      const c = R() < 0.5 ? '#f1ece0' : R() < 0.5 ? '#a8602c' : '#3a2a22', body = [], g = new T3.IcosahedronGeometry(0.17, 0); g.scale(1.25, 1, 0.9);
      body.push(piece(g, c, 0, 0.3, 0), piece(box(0.1, 0.14, 0.12), c, -0.2, 0.4, 0, 0, 0, 0.6));
      for (const lz of [0.06, -0.06]) body.push(rod(0.012, '#d9a032', [0, 0.18, lz], [0, 0, lz], 3));
      const head = [piece(box(0.12, 0.13, 0.1), c, 0.05, 0, 0), piece(box(0.07, 0.07, 0.03), '#c8282a', 0.04, 0.09, 0), piece(box(0.06, 0.03, 0.04), '#d9a032', 0.13, -0.01, 0)];
      return { body, head, neck: [0.17, 0.42, 0], speed: 0.5 };
    }
  };
  K.live = function (L, root) {
    LIVE.mills = []; LIVE.beasts = [];
    for (const m of L.mills || []) {
      const wm = m.k === 'water' && window.V3D_WATER && V3D_WATER.wants(L) && V3D_WATER.mill ? V3D_WATER.mill(m, root) : null;   // by its race on a sunken river (water3d.js)
      if (wm) { LIVE.mills.push(wm); continue; }
      const o = m.k === 'water' ? watermill() : windmill();
      o.G.position.set(m.x, hgt(m.x, m.y), m.y); o.G.rotation.y = -(m.h || 0); root.add(o.G); LIVE.mills.push(o);
      if (m.k === 'water') {                                                 // white water where the paddles strike (phase 2): puffs that swell and fade in turn
        const RF = seeded(83), F = new T3.Group(); F.position.set(0, 0, 0); o.G.add(F); o.foam = [];
        for (let i = 0; i < 9; i++) { const g = new T3.IcosahedronGeometry(0.3 + RF() * 0.25, 0); g.scale(1.3, 0.35, 1); const f = new T3.Mesh(g, FOAM);
          f.position.set((RF() - 0.5) * 2.4, -0.55, (RF() - 0.5) * 1.6); F.add(f); o.foam.push({ f, ph: RF() * TAU, sp: 1.5 + RF() * 1.5 }); }
      }
    }
    const R = seeded(71);
    for (const a of L.animals || []) {
      const b = BEAST[a.k] ? BEAST[a.k](R) : null; if (!b) continue;
      const G = new T3.Group(), Hd = new T3.Group(); G.add(mesh(b.body)); Hd.position.set(...b.neck); Hd.add(mesh(b.head)); G.add(Hd); root.add(G);
      Object.assign(a, { x0: a.x0 ?? a.x, y0: a.y0 ?? a.y, tx: null, wait: R() * 6, gr: R() * 3 });
      LIVE.beasts.push({ a, G, Hd, sp: b.speed, R });
    }
  };
  K.tick = function (dt, t) {
    for (const o of LIVE.mills) { if (o.axis === 'z') o.spin.rotation.z += o.rate * dt; else o.spin.rotation.x += o.rate * dt;
      if (o.foam) for (const q of o.foam) { const k = (t * q.sp * 0.25 + q.ph) % 1; q.f.scale.setScalar(0.5 + k * 0.9); q.f.position.y = -0.55 + 0.08 * Math.sin(t * q.sp + q.ph); q.f.material.opacity = 0.85; } }
    const W = K.watch;                                                       // the column's centre (web3d.js): a beast near it stops grazing and looks
    for (const B of LIVE.beasts) {
      const a = B.a, R = B.R;
      if (a.wait > 0) { a.wait -= dt; a.gr += dt; }
      else {
        if (a.tx === null) { const ang = R() * TAU, d = R() * (a.r || 3); a.tx = a.x0 + Math.cos(ang) * d; a.ty = a.y0 + Math.sin(ang) * d; }
        const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy), want = Math.atan2(dy, dx), turn = Math.atan2(Math.sin(want - a.h), Math.cos(want - a.h));
        a.h += Math.max(-dt * 1.5, Math.min(dt * 1.5, turn));                 // it turns before it walks: no beast walks sideways
        if (Math.abs(turn) < 0.4) { const st = Math.min(d, B.sp * dt); a.x += Math.cos(a.h) * st; a.y += Math.sin(a.h) * st; }
        if (d < 0.05) { a.tx = null; a.wait = 3 + R() * 9; }
      }
      B.G.position.set(a.x, hgt(a.x, a.y), a.y); B.G.rotation.y = -a.h;
      // phase 2 (3 December 2026): when the column passes within 26 m, a cow or a sheep standing still raises its head
      // and turns it towards the men (as far as the neck allows), and goes back to grazing once they have gone by
      const dw = W ? Math.hypot(W.x - a.x, W.y - a.y) : 1e9, look = a.k !== 'hen' && a.wait > 0 && dw < 26;
      B.lk = Math.max(0, Math.min(1, (B.lk || 0) + (look ? dt * 1.5 : -dt))); if (look) a.wait = Math.max(a.wait, 1.5);
      const want = look ? Math.max(-1.1, Math.min(1.1, Math.atan2(Math.sin(Math.atan2(W.y - a.y, W.x - a.x) - a.h), Math.cos(Math.atan2(W.y - a.y, W.x - a.x) - a.h)))) : 0;
      B.yaw = (B.yaw || 0) + (want - (B.yaw || 0)) * Math.min(1, dt * 2.5);
      const graze = (a.wait > 0 ? 0.5 + 0.5 * Math.sin(a.gr * (a.k === 'hen' ? 5 : 0.7)) : 0) * (1 - B.lk);   // grazing (pecking): the head goes down while it stands
      B.Hd.rotation.z = -graze * (a.k === 'hen' ? 1.0 : 0.95) + B.lk * 0.15; B.Hd.rotation.y = -B.yaw;
    }
  };

  // ---------- copses and woods out in the country ----------
  K.farTrees = function (L, items, rich) {
    const R = seeded(53), out = [], camp = isCamp(items);
    const roads = items.filter(it => it._k === 'road').map(it => MapKit.smooth(it._a[0]));
    const nearRoad = (x, y) => roads.some(line => { for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i], dx = b[0] - a[0], dy = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k) < 6) return true; }
      const p = line[0], q = line[line.length - 1]; for (const [e, f] of [[p, line[1]], [q, line[line.length - 2]]]) { if (!f) continue; const dx = e[0] - f[0], dy = e[1] - f[1], l = Math.hypot(dx, dy) || 1; for (let s = 0; s < 120; s += 3) if (Math.hypot(x - e[0] - dx / l * s, y - e[1] - dy / l * s) < 6) return true; }
      return false; });
    const free = (x, y) => (x < -6 || y < -6 || x > L.w + 6 || y > L.h + 6) && !nearRoad(x, y) && !(camp && CAMP_OUT.some(([rx, ry, rw, rh]) => x > rx - 3 && x < rx + rw + 3 && y > ry - 3 && y < ry + rh + 3));
    for (let n = 0; n < 34; n++) {                                           // copses: a few trees each
      const side = R(), d = 10 + R() * 70; let x, y;
      if (side < 0.25) { x = -d; y = R() * (L.h + 80) - 40; } else if (side < 0.5) { x = L.w + d; y = R() * (L.h + 80) - 40; } else if (side < 0.75) { y = -d; x = R() * (L.w + 80) - 40; } else { y = L.h + d; x = R() * (L.w + 80) - 40; }
      const k = 3 + Math.floor(R() * 9), con = R() < 0.3;
      for (let i = 0; i < k; i++) { const tx = x + (R() - 0.5) * 14, ty = y + (R() - 0.5) * 10; if (free(tx, ty)) out.push({ x: tx, y: ty, r: 1 + R() * 0.5, k: con && R() < 0.7 ? 'con' : 'broad' }); }
    }
    // large woods (3 December 2026, with Arbres «Detallats»: rich): a dozen woods of 40 to 200 trees on the hills
    // round the map, 3 m apart with some jitter and a ragged edge; nearly all of them drawn as far trees (web3d.js)
    if (rich) {
      const RW = seeded(59);
      for (let n = 0; n < 12; n++) {
        const side = RW(), d = 30 + RW() * 70, rad = 10 + RW() * 14, mix = RW() < 0.35; let x, y;
        if (side < 0.25) { x = -d; y = RW() * (L.h + 100) - 50; } else if (side < 0.5) { x = L.w + d; y = RW() * (L.h + 100) - 50; } else if (side < 0.75) { y = -d; x = RW() * (L.w + 100) - 50; } else { y = L.h + d; x = RW() * (L.w + 100) - 50; }
        for (let gy = -rad; gy <= rad; gy += 3) for (let gx = -rad; gx <= rad; gx += 3) {
          const tx = x + gx + (RW() - 0.5) * 2.2, ty = y + gy + (RW() - 0.5) * 2.2, e = Math.hypot(gx, gy) / rad;
          if (e > 1 || (e > 0.7 && RW() < (e - 0.7) * 2.5) || !free(tx, ty)) continue;
          out.push({ x: tx, y: ty, r: 1 + RW() * 0.6, k: mix && RW() < 0.45 ? 'con' : 'broad', w: 1 });
        }
      }
    }
    return out;
  };
})();
