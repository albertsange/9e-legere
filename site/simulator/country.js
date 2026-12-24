// 9e Simulator · web3d prototype: the map items the level-10 prototype did not draw, and the country round the map.
// - Water: rivers (a faceted ribbon on sand banks, with reeds), fords (flat stepping stones), the bridge, ponds.
// - The drill square (plaza) and fields (arable furrows, marsh) painted on the ground; benchmarks and letters.
// - Dry-stone walls along the web's wall lines.
// - Tents (A.tent) as troop tents, entrance towards the corridor.
// - Level 1, "Camp du 9e Légère" (owner 2026-11-23, scripts/levels/camp_layout.gd): an earth square bounded by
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
  const leafy = (B, seed, pal, o) => window.LPK.geometry([window.V3D_TREES.clump(B, seed, pal, o)], { seed });   // a clump of leaves (trees3d.js, loaded after this file)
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
  // The Charleville of musket3d.js (18 December 2026; the stacks and racks had muskets of three rods): its butt at
  // point a, pointing at point b (its own length: the muzzle 1.52 m from the butt), the top of its barrel
  // turned towards `up` (any direction off the musket's axis). opts: { bayonet, lod } as V3D_MUSKET.charleville.
  const _mA = new T3.Vector3(), _mU = new T3.Vector3(), _mR = new T3.Vector3(), _mM = new T3.Matrix4(), MUSKET_MEMO = {};
  function musket(a, b, up, opts = {}) {
    const M = window.V3D_MUSKET, key = (opts.bayonet === false ? 'n' : 'b') + (opts.lod === undefined ? 1 : opts.lod);
    if (!M) return [rod(0.03, '#5b3b22', a, [a[0] + (b[0] - a[0]) * 0.4, a[1] + (b[1] - a[1]) * 0.4, a[2] + (b[2] - a[2]) * 0.4], 4),
      rod(0.014, '#8d9095', [a[0] + (b[0] - a[0]) * 0.4, a[1] + (b[1] - a[1]) * 0.4, a[2] + (b[2] - a[2]) * 0.4], b, 4)];
    const g = (MUSKET_MEMO[key] || (MUSKET_MEMO[key] = M.charleville(T3, { lod: opts.lod === undefined ? 1 : opts.lod, bayonet: opts.bayonet, top: [0, 0, 1] }))).clone();
    _mA.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    _mU.set(up[0], up[1], up[2]); _mU.addScaledVector(_mA, -_mU.dot(_mA)).normalize();
    _mR.crossVectors(_mA, _mU);
    g.applyMatrix4(_mM.makeBasis(_mR, _mA, _mU).setPosition(a[0], a[1], a[2]));
    return [g];
  }
  function tri(p0, p1, p2) { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute([...p0, ...p1, ...p2], 3)); g.computeVertexNormals(); return g; }
  // Places local parts (local +x = the prop's front/door) at web point (x, y), the front facing web angle `door`.
  function at(parts, out, x, y, door = 0, dy = 0) {
    const g0 = hgt(x, y) + dy;
    for (const g of parts) { g.rotateY(-door); g.translate(x, g0, y); out.push(g); }
  }
  // The props placed by K.build, for the checks (tools/float-audit.js PROP_AUDIT; owner, 17 December 2026: «si
  // afegeixes elements, llavors hauràs de passar el control als nous elements»): each prop's kind, place, the box of
  // what a man could walk into (its parts below 1.8 m over its foot) and its lowest points, in the scene's coordinates.
  K.PLACED = [];
  function placed(k, parts, x, y, foot) {
    const base = hgt(x, y); let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9, mY = 1e9; const low = [];
    for (const g of parts) { const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 3) { const vy = p[i + 1]; if (vy < mY) mY = vy; if (vy < base + 1.8) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 2]); z1 = Math.max(z1, p[i + 2]); } } }
    for (const g of parts) { const p = g.attributes.position.array; for (let i = 0; i < p.length && low.length < 24; i += 3) if (p[i + 1] < mY + 0.04) low.push([p[i], p[i + 1], p[i + 2]]); }
    K.PLACED.push({ k, x, z: y, base, box: x0 <= x1 ? [x0, z0, x1, z1] : null, foot: foot || null, low });   // foot: a building's walls (its grid marks), when given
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
    armsStack() {                                                            // three muskets leaning together, bayonets up (the Charleville; the bayonets cross above the muzzles)
      const out = [];
      for (let k = 0; k < 3; k++) { const a = k * TAU / 3, bx = Math.cos(a) * 0.42, bz = Math.sin(a) * 0.42;
        out.push(...musket([bx, 0, bz], [-bx * 0.02, 1.48, -bz * 0.02], [-bx, 0, -bz])); }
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
  const isCamp = (items) => items.some(it => it._k === 'label' && it._a[0] === 'Camp du 9e Légère');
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
  // Trodden earth: a rectangle worn unevenly into the grass (Opus 5.6 review, 23 December 2026; before, nested hard
  // rectangles that read as paper strips). Nested wobbly outlines with rounded corners share one noise, so the edge fades
  // over about 1 m; scuffs, straw and tufts that survived break up the middle.
  function softRect(g, x, y, w, h, colour, a, edge) {
    const R = seeded(1 + Math.abs(Math.round(x * 31 + y * 57 + w * 7 + 900))), pts = [], rc = Math.min(w, h) * 0.38, per = 2 * (w + h), N = Math.max(16, Math.round(per / 0.8));
    const p1 = R() * 6.3, p2 = R() * 6.3, p3 = R() * 6.3;
    for (let i = 0; i < N; i++) {
      let d = i / N * per, px, py; if (d < w) { px = d; py = 0; } else if ((d -= w) < h) { px = w; py = d; } else if ((d -= h) < w) { px = w - d; py = h; } else { px = 0; py = h - (d - w); }
      const cx = Math.max(rc, Math.min(w - rc, px)), cy = Math.max(rc, Math.min(h - rc, py)), dx = px - cx, dy = py - cy, l = Math.hypot(dx, dy) || 1, t = i / N * 6.283;
      const k = Math.sin(t * Math.round(per / 9) + p1) * 0.45 + Math.sin(t * Math.round(per / 4.3) + p2) * 0.35 + Math.sin(t * Math.round(per / 2.1) + p3) * 0.2 + (R() - 0.5) * 0.3;
      pts.push([x + cx + dx / l * rc, y + cy + dy / l * rc, dx / l, dy / l, k]);
    }
    const n = 7; for (let i = 0; i < n; i++) {
      const e = edge * (1 - 2 * i / (n - 1)) * 0.75; g.fillStyle = colour.replace('A', (a / n * 1.35).toFixed(3));
      poly(g, pts.map(([X, Y, nx, ny, k]) => { const o = e + k * edge * 0.7; return [X + nx * o, Y + ny * o]; })); g.fill();
    }
    for (let i = Math.round(w * h * 1.6 * a); i > 0; i--) {
      const px = x + R() * w, py = y + R() * h, q = R(); g.save(); g.translate(px, py); g.rotate(R() * 6.3);
      g.fillStyle = q < 0.4 ? 'rgba(126,102,64,.22)' : q < 0.75 ? 'rgba(222,202,150,.24)' : 'rgba(112,140,66,.34)';
      const s = 0.12 + R() * (q < 0.75 ? 0.42 : 0.24); poly(g, [[-s, -s * 0.3], [0, -s * 0.5], [s, 0], [s * 0.2, s * 0.45], [-s * 0.7, s * 0.3]]); g.fill(); g.restore();
    }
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
      const gy = hgt(x, y), h = 2.2 + s * 1.2, out = [], shoots = [];
      out.push(piece(cyl(0.2, 0.32, h, 6), '#5f5446', 0, h / 2, 0), piece(new T3.IcosahedronGeometry(0.36, 0), '#564b3e', 0, h, 0));
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + s * 3, l = 1.2 + R() * 1.4, el = 0.6 + R() * 0.5, tip = [Math.cos(a) * Math.cos(el) * l, h + Math.sin(el) * l, Math.sin(a) * Math.cos(el) * l];
        out.push(rod(0.06, '#665a4a', [0, h + 0.1, 0], tip, 4));
        out.push(rod(0.03, '#6d6151', tip, [tip[0] + Math.cos(a + 0.8) * 0.6, tip[1] + 0.4, tip[2] + Math.sin(a + 0.8) * 0.6], 3));
        if (live) { shoots.push({ c: [tip[0] * 0.85, tip[1] + 0.15, tip[2] * 0.85], r: 0.6 + R() * 0.3, sy: 0.85 }); R(); } }
      if (live) { shoots.push({ c: [0, h + 0.9, 0], r: 0.95, sy: 0.85 }); out.push(leafy(shoots, Math.round(s * 1e4), ['#59683a', '#7f8f4b', '#a3b066'], { cell: 0.5, amp: 0.2, k: 0.12, freq: 1.7 })); }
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
    // (Opus 5.6 review, 23 December 2026: the parcels share their corners, each within its grassy baulk, and none is cut by
    // the map's edge: the ones beside it stop at a headland a few metres out. Before, squares that lay over each other.)
    const COLS = ['#93b85a', '#a7bd62', '#b9b56a', '#8fae55', '#c2ae6e', '#9db45c', '#a9a35f'];
    const cell = 22, N0 = -3, NI = Math.ceil((L.w + 60) / cell) + 1, NJ = Math.ceil((L.h + 60) / cell) + 1, V = {};
    for (let j = N0; j <= NJ; j++) for (let i = N0; i <= NI; i++) V[i + ',' + j] = [i * cell + (R() - 0.5) * 11, j * cell + (R() - 0.5) * 11];
    const HL = 2.5, out = (x, y) => Math.max(-x, x - L.w, -y, y - L.h) - HL;   // metres outside the headland (negative: on the map)
    g.save(); g.beginPath(); g.rect(-60, -60, L.w + 120, L.h + 120); g.rect(L.w, 0, -L.w, L.h); g.clip('evenodd');   // only outside the map
    for (let j = N0; j < NJ; j++) for (let i = N0; i < NI; i++) {
      const C = [V[i + ',' + j], V[(i + 1) + ',' + j], V[(i + 1) + ',' + (j + 1)], V[i + ',' + (j + 1)]], c = COLS[Math.floor(R() * COLS.length)], a = R() * Math.PI, sd = R() * 9;
      const mx = (C[0][0] + C[1][0] + C[2][0] + C[3][0]) / 4, my = (C[0][1] + C[1][1] + C[2][1] + C[3][1]) / 4;
      if (out(mx, my) < 0) continue;                                          // mostly on the map: left as grass
      const q = []; for (let e = 0; e < 4; e++) { const A0 = C[e], B0 = C[(e + 1) % 4]; for (let k = 0; k < 6; k++) {   // the outline, wandering a little, drawn in from its baulk and off the map
        const t = k / 6, w = Math.sin(t * 9 + sd + e) * 0.5; let x = A0[0] + (B0[0] - A0[0]) * t, y = A0[1] + (B0[1] - A0[1]) * t; const dx = mx - x, dy = my - y, l = Math.hypot(dx, dy) || 1; x += dx / l * (1.1 + w); y += dy / l * (1.1 + w);
        for (let s = 0; s < 14 && out(x, y) < w; s++) { x += (mx - x) * 0.14; y += (my - y) * 0.14; } q.push([x, y]); } }
      g.save(); g.lineJoin = 'round'; g.fillStyle = g.strokeStyle = c; for (const [w, al] of [[1.8, 0.14], [0.8, 0.2]]) { g.globalAlpha = al; g.lineWidth = w; poly(g, q); g.stroke(); }
      g.globalAlpha = 0.5; poly(g, q); g.fill(); g.clip(); g.globalAlpha = 0.1; g.strokeStyle = '#6b6a3a'; g.lineWidth = 0.22;
      const ca = Math.cos(a), sa = Math.sin(a); for (let k = -cell; k < cell; k += 1.2) { g.beginPath(); for (let t = -cell; t <= cell; t += 4) { const o = k + Math.sin(t * 0.16 + sd) * 0.7, X = mx + t * ca - o * sa, Y = my + t * sa + o * ca; t === -cell ? g.moveTo(X, Y) : g.lineTo(X, Y); } g.stroke(); }
      g.restore();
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
  const WCOL = { deep: new T3.Color('#37545e'), mid: new T3.Color('#54737a'), shallow: new T3.Color('#7d8c74'), edge: new T3.Color('#948f6c') };   // slate blue-grey (23 December 2026; the teal of before read as a swimming pool)
  K.WCOL = WCOL;
  function waterMat(opaque) {
    const m = new T3.MeshPhongNodeMaterial({ color: '#5d8c8a', specular: '#3a3934', shininess: 34, flatShading: true, transparent: !opaque, opacity: 0.94, side: T3.DoubleSide });
    if (!K.ANIM) return m;
    const { Fn, vec2, vec3, vec4, float, floor, fract, step, sin, smoothstep, normalize, positionWorld, normalFlat, cameraViewMatrix,
      cameraPosition, reflect, dot, max, min, abs, pow, mix, attribute, uniform, clamp, mod, If } = T3.TSL;
    const { uTime, uWater, uRefl } = K.ANIM;
    const wCell = Fn(() => {                                                // triangles of a grid turned 30 degrees, about 1.6 m a side
      // the grid is bent by two slow waves, so the facets differ in size and slant and no chequer shows from above (23 December 2026)
      const q0 = positionWorld.xz.div(1.6), q = q0.add(vec2(sin(q0.y.mul(0.83).add(sin(q0.x.mul(0.31)).mul(1.9))), sin(q0.x.mul(0.71).add(sin(q0.y.mul(0.37)).mul(2.3)))).mul(0.62)), p = vec2(q.x.mul(0.866).add(q.y.mul(0.5)), q.x.mul(-0.5).add(q.y.mul(0.866))), f = fract(p);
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
      // facets quieter from afar, and broad patches of wind and depth some 9 to 25 m across that drift slowly
      const w = positionWorld.xz, calm = smoothstep(190, 45, positionWorld.sub(cameraPosition).length()).mul(0.75).add(0.25);
      const broad = sin(w.x.mul(0.31).add(sin(w.y.mul(0.17)).mul(2.2)).add(uTime.mul(0.12))).mul(sin(w.y.mul(0.26).sub(sin(w.x.mul(0.13)).mul(1.8)))).add(sin(w.x.mul(0.11).add(w.y.mul(0.14))).mul(0.6));
      const c = body().mul(uWater.mul(0.04).mul(wv).add(hc.mul(0.07)).mul(calm).add(broad.mul(0.06)).add(1)).add(vec3(0.035, 0.04, 0.035).mul(current()));   // facets a shade lighter or darker, and the current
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
  // ---------- the barracks of lesson 1 (17 December 2026, second round; target 9e_tut-barracks-yard) ----------
  // The reviewer: three cottages and a cardboard arch. Now each wing is one long block of two storeys under one slate
  // roof, its bays regular (a window on each floor, doors on the yard), dormers over every other bay, chimney stacks on
  // the ridge, a floor band, a cornice, a plinth and quoins, and walls of dressed stone in small courses (half the size
  // of the houses' rubble). The north wing runs into the west wing up to its ridge, so that their roofs meet in a valley
  // as one roof; the east wing shows the place its centre under a pediment. houses3d.js builds the body (walls, recessed
  // windows and doors, the slate roof and its dormers) from a plan of its own; this file adds the stone skin and the
  // dressings. Local frame of a block (houses3d's): x along the wing, z across it, the front (the yard) at +z.
  const CAS = { top: 5.6, fl: 3.0, Z: 3.5, pitch: 46 };
  const CAS_STONE = ['#d9cfb6', '#d1c6ab', '#ddd2b8', '#cbbfa3', '#d5cab0', '#c6ba9e', '#e0d6be', '#cfc5ae'];
  const _cc = new T3.Color();
  const linC = (hex, m = 1) => { _cc.set(hex); return [_cc.r * m, _cc.g * m, _cc.b * m]; };
  // a flat accumulator of quads (position, normal, colour), one geometry at the end
  function Skin() { this.p = []; this.n = []; this.c = []; }
  Skin.prototype.quad = function (a, b, c, d, n, col) {                       // the winding is turned to face n
    const cr = (p, q, r) => { const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]]; return (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2]; };
    let w = cr(a, b, c); if (Math.abs(w) < 1e-9) w = cr(a, c, d);
    if (w < 0) [b, d] = [d, b];
    for (const q of [a, b, c, a, c, d]) { this.p.push(q[0], q[1], q[2]); this.n.push(n[0], n[1], n[2]); this.c.push(col[0], col[1], col[2]); }
  };
  Skin.prototype.geo = function () {
    const g = new T3.BufferGeometry();
    g.setAttribute('position', new T3.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(this.c, 3));
    return g;
  };
  // a face of a block: f 0 front (+z), 1 back, 2 the +x end, 3 the -x end; u runs so that u × up is the outward normal
  function casFace(f, X, Z) {
    return [{ p: (u, v, d) => [u, v, Z + d], n: [0, 0, 1], w: 2 * X }, { p: (u, v, d) => [-u, v, -Z - d], n: [0, 0, -1], w: 2 * X },
      { p: (u, v, d) => [X + d, v, -u], n: [1, 0, 0], w: 2 * Z }, { p: (u, v, d) => [-X - d, v, u], n: [-1, 0, 0], w: 2 * Z }][f];
  }
  // dressed stone in courses on a face, from v0 to v1 (cut by `top(u)` where given, the gable's rake), round the holes
  // [u0, u1, v0, v1], with joints of the mortar below (the wall's own wash); skip: bands of v left bare
  function ashlar(S, F, u0, u1, v0, v1, holes, rnd, o = {}) {
    const ch = o.ch || 0.27, gap = 0.024, d = o.d || 0.008, skip = o.skip || [], pal = (o.pal || CAS_STONE).map(h => linC(h));
    const spans = []; let a = v0;                                             // the courses, in runs between the bare bands
    for (const [s0, s1] of skip.concat([[v1, v1 + 1]]).sort((p, q) => p[0] - q[0])) { if (s0 > a + 0.05) spans.push([a, Math.min(s0, v1)]); a = Math.max(a, s1); if (a >= v1) break; }
    for (const [c0, c1] of spans) {
      const n = Math.max(1, Math.round((c1 - c0) / ch)), h = (c1 - c0) / n;
      for (let i = 0; i < n; i++) {
        const t0 = c0 + i * h, t1 = t0 + h;
        let runs = [[u0, u1]];
        for (const H of holes) { if (H[3] <= t0 || H[2] >= t1) continue; const out = []; for (const [p, q] of runs) { if (H[1] <= p || H[0] >= q) { out.push([p, q]); continue; } if (H[0] > p) out.push([p, H[0]]); if (H[1] < q) out.push([H[1], q]); } runs = out; }
        for (let [p, q] of runs) {
          if (o.top) { const lim = o.top(t1 + 0.03); p = Math.max(p, -lim); q = Math.min(q, lim); }
          if (q - p < 0.12) continue;
          let s = p, first = true;
          while (s < q - 0.05) {
            let len = first ? 0.18 + rnd() * 0.45 : 0.36 + rnd() * 0.42; first = false;
            if (q - (s + len) < 0.26) len = q - s;
            const col = pal[Math.floor(rnd() * pal.length)], m = (0.95 + rnd() * 0.1) * (o.wx ? o.wx(s + len / 2, (t0 + t1) / 2) : 1) * (rnd() < 0.04 ? 0.9 : 1);
            const a0 = s + gap / 2, a1 = s + len - gap / 2, b0 = t0 + gap / 2, b1 = t1 - gap / 2;
            S.quad(F.p(a0, b0, d), F.p(a1, b0, d), F.p(a1, b1, d), F.p(a0, b1, d), F.n, [col[0] * m, col[1] * m, col[2] * m]);
            s += len;
          }
        }
      }
    }
  }
  // a box on a face: u0..u1 along it, v0..v1 up, standing d0..d1 out of it
  function fBox(out, F, u0, u1, v0, v1, d0, d1, hex) {
    const c = F.p((u0 + u1) / 2, (v0 + v1) / 2, (d0 + d1) / 2), along = Math.abs(F.n[0]) > 0.5;
    out.push(piece(box(along ? d1 - d0 : u1 - u0, v1 - v0, along ? u1 - u0 : d1 - d0), hex, c[0], c[1], c[2]));
  }
  // a quad prism: four points (z, y) of a section, extruded along x from x0 to x1 (voussoirs, spandrels, pediments)
  function prism4(S, Q, x0, x1, col) {
    const P0 = Q.map(([z, y]) => [x0, y, z]), P1 = Q.map(([z, y]) => [x1, y, z]);
    const nrm = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; return n.map(x => x / l); };
    const cen = [(x0 + x1) / 2, Q.reduce((s, q) => s + q[1], 0) / 4, Q.reduce((s, q) => s + q[0], 0) / 4];
    const put = (a, b, c, d) => { let n = nrm(a, b, c); const m = [(a[0] + c[0]) / 2 - cen[0], (a[1] + c[1]) / 2 - cen[1], (a[2] + c[2]) / 2 - cen[2]];
      if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) { [b, d] = [d, b]; n = n.map(x => -x); } S.quad(a, b, c, d, n, col); };
    put(P0[0], P0[1], P0[2], P0[3]); put(P1[0], P1[1], P1[2], P1[3]);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; put(P0[i], P0[j], P1[j], P1[i]); }
  }
  // the palettes of the barracks: one plan of houses3d (its slate, the region's stone), the same for the three wings
  function casBase() {
    if (casBase.Q !== undefined) return casBase.Q;
    const H = window.V3D_HOUSES; casBase.Q = null; if (!H || !H.plan || !H.buildGeometry) return null;
    for (let k = 0; k < 400; k++) { const Q = H.plan({ x: 4100 + k * 1.37, y: 3100 - k * 0.91, w: 14, h: 7 }, 'house', 'valley', 14, 7); if (Q.cover === 'slate' && Q.coverPal) { casBase.Q = Q; break; } }
    return casBase.Q;
  }
  // o: L (length), seed, bays (x of each bay), hide [[x0, x1]] per long face (inside another wing: no opening, no
  // stone), doors [bay indices] per long face, ends ['free' | 'blind' | 'party'] for the +x and the -x end, dorm (x of
  // the dormers, on both slopes), chim (x of the stacks on the ridge), ped (a pediment over the back's centre, its
  // width), ovg (the verge), nf (the storeys, 2 by default; the main barracks on the place have 3), Z (the half depth)
  function casBlock(o) {
    const H = window.V3D_HOUSES, Q = casBase(); if (!Q) return null;
    const nf = o.nf || 2, fl = CAS.fl, Z = o.Z || CAS.Z, top = nf === 2 ? CAS.top : fl * nf - 0.4;
    const L = o.L, X = L / 2, k = Math.tan(CAS.pitch * Math.PI / 180), rh = Z * k, ovg = o.ovg != null ? o.ovg : 0.3;
    const FLS = [...Array(nf)].map((_, i) => i * fl);                            // the floors' levels
    const rnd = seeded(o.seed), O = [[], [], [], []], ends = o.ends;
    const hid = (f, x) => ((o.hide || [])[f] || []).some(([a, b]) => x > a && x < b);
    o.bays.forEach((x, i) => { for (const f of [0, 1]) {
      if (hid(f, x)) continue; const uc = f ? -x : x;
      if (((o.doors || [])[f] || []).includes(i)) O[f].push(o.ped && f === 1 && Math.abs(x) < 0.01 ? { t: 'door', st: 'panel', uc, vb: 0.3, w: 1.5, h: 2.2, fan: true, steps: true } : { t: 'door', st: 'panel', uc, vb: 0.3, w: 1.25, h: 2.15, fan: true, steps: true });
      else O[f].push({ t: 'win', uc, vb: 0.95, w: 0.95, h: 1.55 });
      for (let i = 1; i < nf; i++) O[f].push({ t: 'win', uc, vb: FLS[i] + 0.68, w: 0.95, h: i === nf - 1 && nf > 2 ? 1.2 : 1.38 });
    } });
    ends.forEach((e, j) => { if (e !== 'free') return; const f = 2 + j;
      for (const s of [-1, 1]) { O[f].push({ t: 'win', uc: s * 1.35, vb: 0.95, w: 0.9, h: 1.5 }); for (let i = 1; i < nf; i++) O[f].push({ t: 'win', uc: s * 1.35, vb: FLS[i] + 0.68, w: 0.9, h: 1.3 }); }
      if (Z > 4.2) for (let i = 0; i < nf; i++) O[f].push({ t: 'win', uc: 0, vb: FLS[i] + (i ? 0.68 : 0.95), w: 0.9, h: i ? 1.3 : 1.5 });
      O[f].push({ t: 'oculus', uc: 0, vb: top + 1.0, w: 0.7, h: 0.7 }); });
    const P = Object.assign({}, Q, { kind: 'house', Lx: L, Lz: 2 * Z, openings: O, body: { cx: 0, cz: 0, X, Z }, wall: 'white', upper: 'white', storeys: nf, cover: 'slate', shape: 'gable',
      pitch: CAS.pitch, top, rh, k, ov: 0.44, ovg, ys: top + rh, k2: k, parapet: false, lean: null, stair: null, barn: false, big: false, split: top, white: '#ada18a', tar: false,
      terrace: true, party: [false, false, ends[0] === 'party', ends[1] === 'party'], street: 0, cornice: false, bands: FLS.slice(1).map(v => v - 0.04), dress: 'stone', quoin: '#ddd3bb', frame: '#ebe5d5',
      shutter: null, door: '#4f4434', dormers: (o.dorm || []).map(x => ({ x, w: 0.95 })), dormersBack: true, dormerSz: 1, chimney: null, ridge: top + rh, xr: X + ovg, civic: null,
      church: null, yard: null, town: true, floors: FLS, seed: o.seed, ovS: null, partyH: null });
    const out = [H.buildGeometry(P, 0)], S = new Skin();
    // the stone skin, round the openings (the surrounds stand over its edge), the floor band and the cornice left bare
    const env = (vv) => Z * (1 - (vv - top) / rh);                               // the gable's half width at height vv
    for (let f = 0; f < 4; f++) {
      if (f >= 2 && ends[f - 2] === 'party') continue;
      const F = casFace(f, X, Z), hw = F.w / 2;
      const holes = O[f].map(q => q.t === 'oculus' ? [q.uc - 0.5, q.uc + 0.5, q.vb - 0.16, q.vb + q.h + 0.16] : [q.uc - q.w / 2 - 0.1, q.uc + q.w / 2 + 0.1, q.t === 'door' ? -1 : q.vb - 0.1, q.vb + q.h + (q.fan ? 0.5 : 0) + 0.12]);
      if (f < 2) for (const [a, b] of (o.hide || [])[f] || []) holes.push(f ? [-b, -a, -1, 99] : [a, b, -1, 99]);
      if (f === 1 && o.ped) holes.push([-o.ped / 2 + 0.05, -o.ped / 2 + 0.55, -1, 99], [o.ped / 2 - 0.55, o.ped / 2 - 0.05, -1, 99]);   // the pilasters
      // the weathering (18 December 2026, the town round the place): damp darkening the foot of the wall, streaks under
      // the sills and from the cornice, a few stones stained or newer than the rest
      const sills = O[f].filter(q => q.t === 'win').map(q => [q.uc - q.w / 2, q.uc + q.w / 2, q.vb]), streak = [];
      for (let u = -hw + 0.6; u < hw - 0.6; u += 1.1 + rnd() * 2.4) if (rnd() < 0.45) streak.push([u, u + 0.25 + rnd() * 0.4, top - 0.42 - (0.6 + rnd() * 1.8)]);
      const wx = (u, v) => { let m = v < 1.5 ? 0.8 + 0.2 * (v - 0.56) / 0.94 : 1;
        for (const [a, b, vs] of sills) if (u > a + 0.05 && u < b - 0.05 && v < vs && v > vs - 1.3) m *= 0.9 + 0.1 * (vs - v) / 1.3;
        for (const [a, b, vs] of streak) if (u > a && u < b && v > vs) m *= 0.93;
        return Math.min(1, m); };
      ashlar(S, F, -hw, hw, 0.56, f < 2 ? top - 0.42 : top + rh, holes, rnd, { skip: FLS.slice(1).map(v => [v - 0.12, v + 0.1]), top: f >= 2 ? (vv) => (vv <= top ? hw : env(vv)) : null, wx });
    }
    const pc = [];                                                               // plinth, cornice, quoins, stacks, pediment
    for (let f = 0; f < 4; f++) {
      if (f >= 2 && ends[f - 2] === 'party') continue;
      const F = casFace(f, X, Z), hw = F.w / 2;
      // the plinth in big blocks of a greyer stone, darker at the foot (the splash of the rain), and its chamfered top
      for (let u = -hw - 0.07, i = 0; u < hw + 0.06; i++) { const l = Math.min(hw + 0.07 - u, 0.7 + rnd() * 0.5), c = linC(['#a99f89', '#b0a690', '#a39a85'][i % 3], 0.95 + rnd() * 0.08);
        const a = F.p(u + 0.015, -0.3, 0.075), b = F.p(u + l - 0.015, -0.3, 0.075), cc = F.p(u + l - 0.015, 0.53, 0.075), d = F.p(u + 0.015, 0.53, 0.075);
        S.quad(a, b, cc, d, F.n, c); S.quad(F.p(u + 0.015, -0.3, 0.078), F.p(u + l - 0.015, -0.3, 0.078), F.p(u + l - 0.015, 0.16, 0.078), F.p(u + 0.015, 0.16, 0.078), F.n, c.map(x => x * 0.8)); u += l; }
      fBox(pc, F, -hw - 0.07, hw + 0.07, -0.3, 0.56, 0, 0.07, '#7d7566');
      fBox(pc, F, -hw - 0.09, hw + 0.09, 0.5, 0.6, 0, 0.1, '#c9bfa6');
      if (f < 2) { fBox(pc, F, -hw - 0.1, hw + 0.1, top - 0.42, top - 0.28, 0, 0.1, '#d6ccb3'); fBox(pc, F, -hw - 0.16, hw + 0.16, top - 0.28, top - 0.14, 0, 0.2, '#cfc5ab'); fBox(pc, F, -hw - 0.22, hw + 0.22, top - 0.14, top + 0.02, 0, 0.3, '#dad0b8'); }
    }
    const qc = ['#e3dac4', '#dcd2ba', '#e6ddc8'];                                 // quoins, long and short in turn on the two faces of each free corner
    for (const sx of [-1, 1]) { const e = ends[sx > 0 ? 0 : 1]; if (e === 'party') continue;
      for (const sz of [-1, 1]) for (let i = 0, v = 0.6; v < top - 0.5; i++, v += 0.54) {
        const lg = (i + (sx * sz > 0 ? 0 : 1)) % 2 ? 0.62 : 0.34, c = qc[i % 3], v1 = Math.min(v + 0.5, top - 0.44);
        const Fl = casFace(sz > 0 ? 0 : 1, X, Z), ul = sz > 0 ? sx * X : -sx * X;
        fBox(pc, Fl, Math.min(ul, ul - Math.sign(ul) * lg), Math.max(ul, ul - Math.sign(ul) * lg), v, v1, 0, 0.045, c);
        const Fg = casFace(sx > 0 ? 2 : 3, X, Z), ug = sx > 0 ? -sz * Z : sz * Z, lg2 = lg > 0.5 ? 0.34 : 0.62;
        fBox(pc, Fg, Math.min(ug, ug - Math.sign(ug) * lg2), Math.max(ug, ug - Math.sign(ug) * lg2), v, v1, 0, 0.045, c);
      } }
    for (const x of o.chim || []) {                                               // the stacks: dressed stone, a band and a cap, two pots
      const y0 = top + rh - 1.1, y1 = top + rh + 1.35;
      pc.push(piece(box(1.5, y1 - y0, 0.8), '#cfc4aa', x, (y0 + y1) / 2, 0), piece(box(1.62, 0.12, 0.92), '#bdb299', x, y1 - 0.32, 0), piece(box(1.68, 0.16, 0.98), '#d8cfb7', x, y1 + 0.08, 0),
        piece(box(1.3, 0.04, 0.6), '#2a2622', x, y1 + 0.17, 0));
      for (const s of [-1, 1]) pc.push(piece(cyl(0.1, 0.12, 0.38, 6), '#9a5a3e', x + s * 0.38, y1 + 0.35, 0));
    }
    if (o.ped) {                                                                  // the centre of the back: pilasters, an entablature, a pediment
      const F = casFace(1, X, Z), pw = o.ped / 2;
      for (const s of [-1, 1]) for (let i = 0, v = 0.6; v < top - 0.5; i++, v += 0.45) fBox(pc, F, s > 0 ? pw - 0.55 : -pw + 0.05, s > 0 ? pw - 0.05 : -pw + 0.55, v + 0.02, Math.min(v + 0.43, top - 0.44), 0, i % 2 ? 0.1 : 0.14, i % 2 ? '#d9cfb7' : '#e2d9c3');
      fBox(pc, F, -pw - 0.15, pw + 0.15, top - 0.45, top + 0.12, 0, 0.56, '#d8ceb5');
      fBox(pc, F, -pw - 0.25, pw + 0.25, top + 0.02, top + 0.18, 0, 0.66, '#e0d7c0');
      const hp = 1.75, yb = top + 0.18, ya = yb + hp, zf = -Z - 0.62, hwp = pw + 0.25, zB = (ya + 0.15 - top) / k - Z, zb = -Z + 0.3 / k;
      const sl = linC(P.coverPal ? P.coverPal[0] : '#5f6872', 0.95), st = linC('#e0d7c0'), ty = linC('#d6ccb2');
      for (const s of [-1, 1]) { const n = [s * hp, hwp, 0], l = Math.hypot(...n);   // the two slopes of its roof, running back into the main roof
        S.quad([s * hwp, yb, zf], [s * hwp, yb, zb], [0, ya, zB], [0, ya, zf], n.map(x => x / l), sl); }
      S.quad([-hwp + 0.25, yb, zf + 0.06], [0, ya - 0.18, zf + 0.06], [0, ya - 0.18, zf + 0.06], [hwp - 0.25, yb, zf + 0.06], [0, 0, -1], ty);   // the tympanum
      S.quad([-hwp, yb, zf], [0, ya, zf], [0, ya, zf], [hwp, yb, zf], [0, 0, -1], st);
      const ang = Math.atan2(hp, hwp), rl = Math.hypot(hp, hwp);
      for (const s of [-1, 1]) pc.push(piece(box(rl + 0.2, 0.2, 0.3), '#e4dbc6', s * hwp / 2, yb + hp / 2 + 0.04, zf - 0.08, 0, 0, s * -ang));   // the raking cornices
      pc.push(piece(new T3.CylinderGeometry(0.42, 0.42, 0.1, 12), '#e6ddc8', 0, yb + 0.72, zf - 0.02, Math.PI / 2, 0, 0), piece(new T3.CylinderGeometry(0.32, 0.32, 0.1, 12), '#2f3c58', 0, yb + 0.72, zf - 0.05, Math.PI / 2, 0, 0),
        piece(box(0.09, 0.3, 0.06), '#c9a44a', 0, yb + 0.72, zf - 0.11));
    }
    // (18 December 2026) the glazing: each pane its own reflection of the sky (lighter above, darker below, a few catching
    // the light), linen curtains behind some windows; a stone hood on consoles and a keystone over each door; downpipes
    // from the gutter at the ends and between the bays, with their swan necks, brackets and shoes
    const PANE = ['#6f8290', '#7c8e9a', '#8b9ca6', '#5d6f7c', '#9aabb4'].map(h => linC(h)), SHINE = linC('#d6e0e4'), LOW = linC('#34404a'), CURT = linC('#d8cfba');
    for (let f = 0; f < 4; f++) {
      if (f >= 2 && ends[f - 2] === 'party') continue;
      const F = casFace(f, X, Z);
      for (const q of O[f]) {
        if (q.t === 'win') {
          const z = -(q.rec || 0) + 0.012, u0 = q.uc - q.w / 2 + 0.055, u1 = q.uc + q.w / 2 - 0.055, v0 = q.vb + 0.055, v1 = q.vb + q.h - 0.055, nh = q.h > 1.05 ? 3 : 2, curt = rnd() < 0.3;
          for (let c = 0; c < 2; c++) for (let r = 0; r < nh; r++) {
            const a = c ? q.uc + 0.02 : u0, b = c ? u1 : q.uc - 0.02, p0 = v0 + (v1 - v0) * r / nh + (r ? 0.018 : 0), p1 = v0 + (v1 - v0) * (r + 1) / nh - (r < nh - 1 ? 0.018 : 0);
            const up = r / (nh - 1), sh = rnd() < 0.1;
            let col = sh ? SHINE : PANE[Math.floor(rnd() * PANE.length)].map((x, j) => x * (0.62 + 0.45 * up) + LOW[j] * 0.0);
            if (curt && r < nh - 1) col = col.map((x, j) => x * 0.35 + CURT[j] * 0.65);
            S.quad(F.p(a, p0, z), F.p(b, p0, z), F.p(b, p1, z), F.p(a, p1, z), F.n, col);
            if (!sh && !curt && r === nh - 1) S.quad(F.p(a + 0.02, p1 - 0.12, z + 0.001), F.p(a + 0.11, p1 - 0.02, z + 0.001), F.p(a + 0.17, p1 - 0.02, z + 0.001), F.p(a + 0.02, p1 - 0.2, z + 0.001), F.n, col.map(x => Math.min(1, x * 1.35)));   // a glint
          }
        } else if (q.t === 'door') {
          const v1 = q.vb + q.h + (q.fan ? 0.44 : 0), u0 = q.uc - q.w / 2, u1 = q.uc + q.w / 2;
          fBox(pc, F, q.uc - 0.14, q.uc + 0.14, v1 - 0.06, v1 + 0.3, 0, 0.12, '#e4dbc5');                       // the keystone
          for (const s2 of [-1, 1]) { const uc = s2 < 0 ? u0 - 0.2 : u1 + 0.2; fBox(pc, F, uc - 0.08, uc + 0.08, v1 + 0.02, v1 + 0.42, 0, 0.26, '#d9cfb7'); fBox(pc, F, uc - 0.07, uc + 0.07, v1 - 0.12, v1 + 0.04, 0, 0.16, '#d2c8ae'); }   // the consoles
          fBox(pc, F, u0 - 0.36, u1 + 0.36, v1 + 0.42, v1 + 0.54, 0, 0.36, '#e2d9c3'); fBox(pc, F, u0 - 0.42, u1 + 0.42, v1 + 0.54, v1 + 0.62, 0, 0.42, '#d6ccb2');   // the hood
        }
      }
      if (f < 2) {                                                                // the downpipes on the long faces
        const hw = F.w / 2, us = [], wins = O[f].map(q => [q.uc - q.w / 2 - 0.3, q.uc + q.w / 2 + 0.3]);
        if (ends[f === 0 ? 0 : 1] !== 'party') us.push(hw - 0.32); if (ends[f === 0 ? 1 : 0] !== 'party') us.push(-hw + 0.32);
        const bays = o.bays.map(x => (f ? -x : x)).sort((p, q) => p - q);
        for (let i = 3; i < bays.length - 2; i += 4) us.push((bays[i] + bays[i + 1]) / 2);
        for (const u of us) {
          if (hid(f, f ? -u : u) || wins.some(([a, b]) => u > a && u < b)) continue;
          const top0 = top - 0.12, PG = '#3e4246';
          out.push(rod(0.055, PG, F.p(u, top0, 0.42), F.p(u, top0 - 0.42, 0.13), 5), rod(0.05, PG, F.p(u, top0 - 0.42, 0.13), F.p(u, 0.32, 0.13), 5),
            rod(0.05, PG, F.p(u, 0.32, 0.13), F.p(u, 0.14, 0.3), 5), piece(cyl(0.085, 0.07, 0.2, 5), PG, ...F.p(u, top0 - 0.04, 0.44)));
          for (let v = 1.2; v < top0 - 0.6; v += 1.8) fBox(pc, F, u - 0.09, u + 0.09, v, v + 0.05, 0, 0.15, '#2f3236');
        }
      }
    }
    out.push(S.geo(), ...pc);
    for (const g of out) g.rotateY(Math.PI / 2);                                  // houses3d's front is +z, a prop's +x
    return out;
  }
  function casWing(L, doors) {                                              // a barracks wing: 7 m deep, two storeys (low enough for the view to see into the yard), slate roof
    const o = [piece(box(7, 6.6, L), WALL, 0, 3.3, 0)], rf = prism(L + 0.3, 7.6, 2.8); rf.rotateY(Math.PI / 2); o.push(piece(rf, SLATE, 0, 6.6, 0));
    const n = Math.max(2, Math.round(L / 3)); windows(o, 3.54, -L / 2, L / 2, [2.2, 5.0], n); windows(o, -3.54, -L / 2, L / 2, [5.0], n);
    if (doors) for (const z of L > 16 ? [-L / 4, L / 4] : [0]) o.push(piece(box(0.2, 2.6, 1.6), DOORC, 3.58, 1.3, z), piece(box(0.4, 0.35, 2.1), '#cfc2a4', 3.6, 2.8, z));
    for (const z of L > 16 ? [-L / 3, 0, L / 3] : [-L / 4, L / 4]) o.push(piece(box(0.8, 1.8, 1.1), '#b8aa8c', 0, 8.6, z));
    o.push(piece(box(7.2, 0.3, L + 0.2), '#cfc2a4', 0, 0.15, 0));
    return o;
  }
  // a tent's geometry less its guy lines: the triangles reaching 0.3 m beyond the canvas's side (or, given hx, its
  // gable ends) above the ground (the lines, their runners and pegs); the trodden ring on the ground stays. Lesson 1's
  // tents stand 0.7 m apart and face the lane from the gateway with their gables (third round: the lane kept clear).
  function noSideGuys(g, hz, hx = 1e9) {
    const src = g.index ? g.toNonIndexed() : g, P = src.attributes.position.array, keep = [];
    for (let i = 0; i < P.length / 9; i++) { let far = false, hi = false; for (let j = 0; j < 3; j++) { if (Math.abs(P[i * 9 + j * 3 + 2]) > hz + 0.3 || Math.abs(P[i * 9 + j * 3]) > hx + 0.3) far = true; if (P[i * 9 + j * 3 + 1] > 0.03) hi = true; } if (!(far && hi)) keep.push(i); }
    const out = new T3.BufferGeometry();
    for (const [k, A] of Object.entries(src.attributes)) { const n = A.itemSize, a = new A.array.constructor(keep.length * 3 * n); keep.forEach((t, m) => a.set(A.array.subarray(t * 3 * n, t * 3 * n + 3 * n), m * 3 * n)); out.setAttribute(k, new T3.BufferAttribute(a, n)); }
    return out;
  }
  // ---------- the place d'armes round lesson 1 (17 December 2026) ----------
  // A border of setts with a kerb round the sand where the company drills (the lesson's map: depot x 398..442,
  // y 326..374; the setts lie on its last metre and a half and outside it), stone bollards every 4 m outside the map,
  // and the darker tracks worn in the sand by the drill (flat, a few centimetres above the ground). The prop stands at
  // the map's centre (depot 420, 350; lessons3d.js DECOR of lesson 1), heading 0, so its local x, z are the depot's x,
  // y less the centre; each piece follows the ground there.
  const YARD_O = [420, 350];
  // the bornes' places round the place (local x, z; every third one a lantern post): shared with the walk's grid
  // (lessons3d.js blocks each) and the checks (each is listed in V3D_KIT.PLACED as 'borne' or 'lantern')
  function casBornes() {
    const bol = [];
    for (let z = -22; z <= 25; z += 4) { if (Math.abs(z) > 4) bol.push([24.9, z]); if (z > 11 && z !== 18) bol.push([-24.9, z]); }   // the west: not by lesson 1's post (depot 395, 352), nor on the depot's crates (394, 367.5)
    for (let x = -22; x <= 22; x += 4) if (Math.abs(x) > 3) bol.push([x, 24.9]);
    for (let x = 11; x <= 22; x += 4) bol.push([x, -26.5]);
    return bol;
  }
  K.casBornes = () => casBornes().map(([x, z], i) => [YARD_O[0] + x, YARD_O[1] + z, i % 3 === 1 ? 'lantern' : 'borne']);
  function casPlace() {
    const S = new Skin(), o = [], rnd = seeded(4421), g0 = hgt(YARD_O[0], YARD_O[1]), gh = (x, z) => hgt(YARD_O[0] + x, YARD_O[1] + z) - g0;
    const SET = ['#a9a499', '#9f9a8f', '#b2ada2', '#96918a', '#aca698', '#a29c90'].map(h => linC(h)), JOINT = linC('#7c776d'), up = [0, 1, 0];
    // bands [x0, z0, x1, z1, along x?, kerb side (the drill's side): 'x0' | 'x1' | 'z0' | 'z1']
    const bands = [[22.4, -26.2, 24.6, 26.8, false, 'x0'], [-24.6, 22.4, 22.4, 24.6, true, 'z0'], [-24.6, -3.6, -22.4, 22.4, false, 'x1'], [9.5, -26.2, 22.4, -24, true, 'z1']];
    for (const [x0, z0, x1, z1, ax, kb] of bands) {
      const La = ax ? x1 - x0 : z1 - z0, Wd = ax ? z1 - z0 : x1 - x0, P = (a, b) => ax ? [x0 + a, z0 + b] : [x0 + b, z0 + a];
      for (let a = 0; a < La - 0.01; a += 2) {                                   // the bed of the joints, in 2 m pieces that follow the ground
        const a1 = Math.min(La, a + 2), q = [P(a, 0), P(a1, 0), P(a1, Wd), P(a, Wd)].map(([x, z]) => [x, gh(x, z) + 0.03, z]);
        S.quad(q[0], q[1], q[2], q[3], up, JOINT);
      }
      const nr = Math.round(Wd / 0.23), rw = Wd / nr;
      for (let r = 0; r < nr; r++) {                                              // the setts in rows along the band
        let a = -rnd() * 0.3;
        while (a < La) {
          const l = 0.24 + rnd() * 0.14, b0 = Math.max(0, a) + 0.025, b1 = Math.min(La, a + l) - 0.025; a += l;
          if (b1 - b0 < 0.08) continue;
          const c = SET[Math.floor(rnd() * SET.length)], m = 0.93 + rnd() * 0.14, [cx, cz] = P((b0 + b1) / 2, (r + 0.5) * rw), y = gh(cx, cz) + 0.05 + rnd() * 0.012;
          const q = [P(b0, r * rw + 0.022), P(b1, r * rw + 0.022), P(b1, (r + 1) * rw - 0.022), P(b0, (r + 1) * rw - 0.022)].map(([x, z]) => [x, y, z]);
          S.quad(q[0], q[1], q[2], q[3], up, [c[0] * m, c[1] * m, c[2] * m]);
        }
      }
      for (let a = 0; a < La - 0.05; a += 0.9) {                                  // the kerb on the drill's side
        const l = Math.min(0.88, La - a), [kx, kz] = kb === 'x0' ? [x0 + 0.12, z0 + a + l / 2] : kb === 'x1' ? [x1 - 0.12, z0 + a + l / 2] : kb === 'z0' ? [x0 + a + l / 2, z0 + 0.12] : [x0 + a + l / 2, z1 - 0.12];
        o.push(piece(box(ax ? l : 0.24, 0.16, ax ? 0.24 : l), rnd() < 0.5 ? '#b8b3a8' : '#aea99e', kx, gh(kx, kz) + 0.06, kz));
      }
    }
    // the bornes, outside the map, but at the streets' and the lane's mouths (third round, 17 December 2026: squat
    // dressed stones, octagonal with a domed head and a darker footing, in a few shades of the barracks' stone)
    const bol = casBornes();
    const BS = ['#c4b89c', '#bcb093', '#cabfa4', '#b6aa8d'];
    bol.forEach(([x, z], i) => {
      const y = gh(x, z);
      if (i % 3 === 1) {                                                          // every third one a lantern post (fifth round): an octagonal moulded stone foot, an iron post with a collar and a ladder bar, a glazed lantern
        const L1 = '#b6ab90', L2 = '#c9bfa5', L3 = '#d6ccb2', IR = '#2e2d2c', F = FY(x, 0, z);
        lathe(S, [[0.3, y - 0.05], [0.3, y + 0.14, L1], [0.24, y + 0.2, L2], [0.2, y + 0.26, L1], [0.18, y + 0.62, L1], [0.24, y + 0.68, L2], [0.24, y + 0.74, L3], [0.1, y + 0.78, L3], [0, y + 0.79, IR]], 8, F, Math.PI / 8);
        o.push(rod(0.045, IR, [x, y + 0.76, z], [x, y + 3.02, z], 6), piece(cyl(0.075, 0.075, 0.1, 6), IR, x, y + 2.3, z), piece(box(0.56, 0.03, 0.03), IR, x, y + 2.78, z));
        lathe(S, [[0.12, y + 3.04], [0.17, y + 3.42, '#efe2a6']], 4, F, Math.PI / 4);   // the panes
        for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a); o.push(rod(0.014, IR, [x + ca * 0.125, y + 3.04, z + sa * 0.125], [x + ca * 0.175, y + 3.42, z + sa * 0.175], 3)); }
        o.push(piece(box(0.22, 0.05, 0.22), IR, x, y + 3.02, z), piece(new T3.ConeGeometry(0.27, 0.2, 4), IR, x, y + 3.52, z, 0, Math.PI / 4, 0), piece(new T3.SphereGeometry(0.035, 5, 3), IR, x, y + 3.66, z));
        return;
      }
      const c = BS[Math.floor(rnd() * BS.length)], head = new T3.SphereGeometry(0.2, 8, 3, 0, TAU, 0, Math.PI / 2); head.scale(1, 0.7, 1);
      o.push(piece(cyl(0.29, 0.31, 0.12, 8), '#9c937f', x, y + 0.04, z), piece(cyl(0.19, 0.24, 0.6, 8), c, x, y + 0.4, z, 0, rnd() * 0.4, 0),
        piece(cyl(0.215, 0.215, 0.06, 8), '#d6ccb2', x, y + 0.67, z), piece(head, c, x, y + 0.7, z));
    });
    // the worn tracks (fifth round): arcs of trodden sand with bare gaps between them, their line wobbling by up to
    // 0.3 m and their width changing (0.8 to 1.6 m), fading and narrowing into the sand at their ends; along the two
    // platoons' rounds (campaign/c0-depot.js drills) and the lane from the gateway
    const TR = linC('#d0bd97'), SAND = linC('#dcc8a0');
    const track = (pts, seed) => {
      const rk = seeded(seed), L = [];
      for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(d / 0.9)); for (let k = 0; k < n; k++) L.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
      L.push(pts[pts.length - 1]);
      let len = 0; const S1 = L.map((p, i) => (len += i ? Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) : 0));
      const ph = [rk() * TAU, rk() * TAU, rk() * TAU], arcs = [];
      for (let a = rk() * 2; a < len;) { const l = 5 + rk() * 6; arcs.push([a, Math.min(len, a + l)]); a += l + 1.5 + rk() * 2.5; }
      const fade = t => { const A = arcs.find(([a, b]) => t >= a && t <= b); return A ? Math.min(1, (t - A[0]) / 2, (A[1] - t) / 2) : -1; };
      const E = L.map((p, i) => {
        const q = L[Math.min(L.length - 1, i + 1)], r = L[Math.max(0, i - 1)], dx = q[0] - r[0], dz = q[1] - r[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, t = S1[i];
        const off = 0.3 * Math.sin(t / 4.3 + ph[0]) * Math.cos(t / 9.1 + ph[2]), hw = (1.2 + 0.4 * Math.sin(t / 6.1 + ph[1])) / 2 * (0.35 + 0.65 * Math.max(0, fade(t)));
        const cx = p[0] + nx * off, cz = p[1] + nz * off; return [[cx + nx * hw, cz + nz * hw], [cx - nx * hw, cz - nz * hw]];
      });
      for (let i = 1; i < L.length; i++) {
        const f = fade((S1[i - 1] + S1[i]) / 2); if (f < 0) continue;
        const m = 0.985 + rnd() * 0.03, c = [0, 1, 2].map(j => (SAND[j] + (TR[j] - SAND[j]) * Math.min(1, f + 0.15)) * m);
        const q = [E[i - 1][0], E[i][0], E[i][1], E[i - 1][1]].map(([x, z]) => [x, gh(x, z) + 0.02, z]); S.quad(q[0], q[1], q[2], q[3], up, c);
      }
    };
    const round = (x0, z0, x1, z1, r) => {                                       // a rectangle with rounded corners, closed
      const P = [], C = [[x1 - r, z0 + r, -Math.PI / 2], [x1 - r, z1 - r, 0], [x0 + r, z1 - r, Math.PI / 2], [x0 + r, z0 + r, Math.PI]];
      for (const [cx, cz, a0] of C) for (let k = 0; k <= 3; k++) { const a = a0 + k * Math.PI / 6; P.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]); }
      P.push(P[0]); return P;
    };
    const T = [
      [[-12.15, -3.2], [-12.15, 6.2], [-11.3, 7.6], [-9.9, 8.1], [-2.5, 8.1]],                 // from the gateway through the tents' lane, then east
      round(9, -13, 20, -3, 1.8), round(10, 5, 20, 15, 1.8),                                   // the two platoons' rounds
      [[20, 0], [28, 0]]                                                                        // to the Porte de Bourgogne
    ];
    T.forEach((p, n) => track(p, 61 + n * 17));
    // (fourth round, 17 December 2026) the ground's life: a stone gutter along each kerb on the sand's side with a grate
    // every 12 m, broad patches of sand a shade lighter or darker, and a few shallow puddles by the kerbs (flat paint, a
    // centimetre or two above the ground)
    const GU = [linC('#9d978b'), linC('#a8a296')], GR = linC('#1f1e1c'), GB = linC('#4a4844');
    for (const [x0, z0, x1, z1, ax, kb] of bands) {
      const La = ax ? x1 - x0 : z1 - z0, s0 = ax ? x0 : z0, c = kb === 'x0' ? [x0 - 0.34, x0] : kb === 'x1' ? [x1, x1 + 0.34] : kb === 'z0' ? [z0 - 0.34, z0] : [z1, z1 + 0.34];
      for (let a = 0, i = 0; a < La - 0.05; a += 1, i++) {
        const a1 = Math.min(La, a + 1), Q = (u, v) => ax ? [s0 + u, v] : [v, s0 + u];
        const q = [Q(a + 0.02, c[0]), Q(a1 - 0.02, c[0]), Q(a1 - 0.02, c[1]), Q(a + 0.02, c[1])].map(([x, z]) => [x, gh(x, z) + 0.03, z]);
        S.quad(q[0], q[1], q[2], q[3], up, GU[i % 2]);
        if (i % 12 === 6) {                                                       // (fifth round) a drain grate, 0.5 x 0.3: five iron bars over a dark recess
          const cu = (a + a1) / 2, cv = (c[0] + c[1]) / 2, Pt = (u, v, h) => { const [x, z] = Q(cu + u, cv + v); return [x, gh(x, z) + h, z]; };
          S.quad(Pt(-0.25, -0.15, 0.033), Pt(0.25, -0.15, 0.033), Pt(0.25, 0.15, 0.033), Pt(-0.25, 0.15, 0.033), up, GR);
          for (let b = 0; b < 5; b++) { const u = -0.2 + b * 0.1; S.quad(Pt(u - 0.018, -0.16, 0.04), Pt(u + 0.018, -0.16, 0.04), Pt(u + 0.018, 0.16, 0.04), Pt(u - 0.018, 0.16, 0.04), up, GB); }
        }
      }
    }
    const blob = (cx, cz, R, col, lift, n = 12) => {                             // a ragged flat disc, a little longer than wide
      const f = []; for (let k = 0; k < n; k++) f.push(0.72 + rnd() * 0.4);
      const pts = f.map((r, k) => [cx + Math.cos(TAU * k / n) * R * r, cz + Math.sin(TAU * k / n) * R * r * 0.8]); pts.push(pts[0]);
      const C = [cx, gh(cx, cz) + lift, cz], P3 = ([x, z]) => [x, gh(x, z) + lift, z];
      for (let k = 0; k < n; k += 2) S.quad(C, P3(pts[k]), P3(pts[k + 1]), P3(pts[k + 2]), up, col);
    };
    const PT = [linC('#dcc59b'), linC('#e5d1a9'), linC('#d9c297')], rp = seeded(5179);
    for (let k = 0, m = 0; k < 40 && m < 16; k++) {
      const x = -21 + rp() * 42, z = -22 + rp() * 44; if (x < 1 && z < -3.5) continue;   // not in the barracks' block
      m++; blob(x, z, 1.8 + rp() * 2.6, PT[m % 3], 0.012, 18);
    }
    // (fifth round) a few small puddles, only by the gutters: a ring of wet sand round a dark centre
    for (const [x, z, r] of [[2.5, 21.7, 0.5], [21.7, 9.0, 0.52], [21.7, -14.0, 0.45]]) {
      blob(x, z, r * 1.35, linC('#b8a07a'), 0.016, 14); blob(x, z, r * 0.7, linC('#5d6a6c'), 0.02, 14);
    }
    o.push(S.geo());
    return o;
  }
  // ---------- the place's props, fifth round (17 December 2026; targets 9e_tut-wagons-guns-closeup and
  // 9e_tut-fountain-sentry-closeup) ----------
  // Shared pieces drawn as single-sided faces into a Skin (no hidden caps, no hidden faces): a solid of revolution, a
  // spoked wheel, a raised strip and a flat plate on a face.
  Skin.prototype.tri = function (a, b, c, n, col) {                         // one triangle, its winding turned to face n
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    if ((u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2] < 0) [b, c] = [c, b];
    for (const q of [a, b, c]) { this.p.push(q[0], q[1], q[2]); this.n.push(n[0], n[1], n[2]); this.c.push(col[0], col[1], col[2]); }
  };
  const PIRON = '#2b2a28', POLIVE = '#4f5a3e';
  // the frames of lathe(): its axis upright at (cx, cy, cz), along +x, or along z (sg: the way the profile runs)
  const FY = (cx, cy, cz) => ({ p: (h, u, v) => [cx + u, cy + h, cz + v], n: (c, s, rad, ax) => [c * rad, ax, s * rad] });
  const FX = (cx, cy, cz) => ({ p: (h, u, v) => [cx + h, cy + u, cz + v], n: (c, s, rad, ax) => [ax, c * rad, s * rad] });
  const FZ = (cx, cy, cz, sg = 1) => ({ p: (h, u, v) => [cx + u, cy + v, cz + sg * h], n: (c, s, rad, ax) => [c * rad, s * rad, sg * ax] });
  // a solid of revolution: prof [[r, h, hex]...] runs from its foot (or the axis) round the outside to its top (or the
  // axis); each segment takes the colour given with its end; n sides, the first at angle a0
  function lathe(S, prof, n, F, a0 = 0) {
    for (let i = 1; i < prof.length; i++) {
      const [r0, h0] = prof[i - 1], [r1, h1, hex] = prof[i], dr = r1 - r0, dh = h1 - h0, col = linC(hex);
      if (r0 < 1e-4 && r1 < 1e-4) continue;
      const q = (r, h, t) => F.p(h, r * Math.cos(t), r * Math.sin(t));
      for (let k = 0; k < n; k++) {
        const t0 = a0 + TAU * k / n, t1 = a0 + TAU * (k + 1) / n, tm = (t0 + t1) / 2, nn = F.n(Math.cos(tm), Math.sin(tm), dh, -dr);
        if (r0 < 1e-4) S.tri(q(0, h0, 0), q(r1, h1, t0), q(r1, h1, t1), nn, col);
        else if (r1 < 1e-4) S.tri(q(r0, h0, t0), q(r0, h0, t1), q(0, h1, 0), nn, col);
        else S.quad(q(r0, h0, t0), q(r0, h0, t1), q(r1, h1, t1), q(r1, h1, t0), nn, col);
      }
    }
  }
  // a spoked wheel standing in the x-y plane at (cx, cy, cz), its outer face towards sg (±z): a felloe of ten segments
  // (0.09 deep and thick) whose outer face is the iron tyre, ns spokes of three faces (a flat one outwards), and the
  // nave with an iron band and cap. both: the felloe's face on the body's side too (a gun's open carriage shows it).
  function wheel(S, cx, cy, cz, R, ns, sg, wood = POLIVE, both = false) {
    const N = 10, d = 0.045, ri = R - 0.09, W = linC(wood), W2 = linC(wood, 0.78), I = linC(PIRON);
    const P3 = (r, t, z) => [cx + r * Math.cos(t), cy + r * Math.sin(t), cz + z];
    for (let k = 0; k < N; k++) {
      const t0 = TAU * k / N, t1 = TAU * (k + 1) / N, c = Math.cos((t0 + t1) / 2), s = Math.sin((t0 + t1) / 2);
      S.quad(P3(R, t0, -d), P3(R, t1, -d), P3(R, t1, d), P3(R, t0, d), [c, s, 0], I);
      S.quad(P3(ri, t0, -d), P3(ri, t1, -d), P3(ri, t1, d), P3(ri, t0, d), [-c, -s, 0], W2);
      for (const z of both ? [-1, 1] : [sg]) S.quad(P3(ri, t0, z * d), P3(ri, t1, z * d), P3(R, t1, z * d), P3(R, t0, z * d), [0, 0, z], z === sg ? W : W2);
    }
    for (let k = 0; k < ns; k++) {
      const t = TAU * (k + 0.5) / ns, c = Math.cos(t), s = Math.sin(t), e = [];
      for (let j = 0; j < 3; j++) { const a = -sg * Math.PI / 2 + j * TAU / 3, ca = Math.cos(a) * 0.026, sa = Math.sin(a) * 0.026; e.push([-s * ca, c * ca, sa]); }
      const A = [cx + c * 0.1, cy + s * 0.1, cz], B = [cx + c * (ri + 0.02), cy + s * (ri + 0.02), cz], add = (p, o) => [p[0] + o[0], p[1] + o[1], p[2] + o[2]];
      for (let j = 0; j < 3; j++) { const a = e[j], b = e[(j + 1) % 3]; S.quad(add(A, a), add(A, b), add(B, b), add(B, a), [a[0] + b[0], a[1] + b[1], a[2] + b[2]], W); }
    }
    lathe(S, [[0.11, -0.12], [0.11, 0.07, wood], [0.125, 0.15, PIRON], [0, 0.18, PIRON]], 6, FZ(cx, cy, cz, sg));
  }
  // a strip of width w from a to b on a face whose outward normal is n (a unit axis), standing d proud: its face and
  // its two long edges
  function strip(S, a, b, w, d, n, hex) {
    const t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...t) || 1, q = [(n[1] * t[2] - n[2] * t[1]) / l * w / 2, (n[2] * t[0] - n[0] * t[2]) / l * w / 2, (n[0] * t[1] - n[1] * t[0]) / l * w / 2];
    const P3 = (p, s, h) => [p[0] + s * q[0] + h * n[0], p[1] + s * q[1] + h * n[1], p[2] + s * q[2] + h * n[2]], col = linC(hex), ql = Math.hypot(...q) || 1;
    S.quad(P3(a, -1, d), P3(b, -1, d), P3(b, 1, d), P3(a, 1, d), n, col);
    for (const s of [-1, 1]) S.quad(P3(a, s, 0), P3(b, s, 0), P3(b, s, d), P3(a, s, d), q.map(x => s * x / ql), col);
  }
  // a flat plate: its centre c, half-sides u and v, facing n
  function plate(S, c, u, v, n, hex) {
    const P3 = (s, t) => [c[0] + s * u[0] + t * v[0], c[1] + s * u[1] + t * v[1], c[2] + s * u[2] + t * v[2]];
    S.quad(P3(-1, -1), P3(1, -1), P3(1, 1), P3(-1, 1), n, linC(hex));
  }
  // a small barrel standing at (x, y, z): staves bellied, iron hoops at its ends, its heads
  function keg(S, x, y, z, s = 1) {
    lathe(S, [[0, 0], [0.27 * s, 0, '#6e4b2d'], [0.29 * s, 0.1 * s, IRON], [0.31 * s, 0.4 * s, WOOD], [0.29 * s, 0.7 * s, WOOD], [0.27 * s, 0.8 * s, IRON], [0, 0.8 * s, '#6e4b2d']], 7, FY(x, y, z));
  }
  let casLimeN = 0;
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
    // yard, and the yard's gateway in its south wall (lessons3d.js, DECOR of lesson 1). Second round (17 December
    // 2026): long blocks (casBlock); the north wing runs from the west wing's ridge (lesson x 0.4) to x 15.1.
    casW() { const B = 21.2 / 9; return casBlock({ L: 21.2, seed: 9101, bays: [...Array(9)].map((_, i) => -10.6 + B * (i + 0.5)), hide: [[[3.0, 11]]], doors: [[1, 4]],
      ends: ['free', 'free'], dorm: [-7.07, -2.36, 1.9], chim: [-5.9, 0.9, 6.85] }) || casWing(21.2, true); },
    casN() { return casBlock({ L: 14.7, seed: 9203, bays: [0, 1, 2, 3, 4].map(i => -3.85 + 2.24 * (i + 0.5)), hide: [[[-8, -3.6]], [[-8, -3.6]]], doors: [[2]],
      ends: ['blind', 'party'], dorm: [-0.49, 3.99], chim: [1.75, 5.9], ovg: 0.05 }) || casWing(11.2, false); },
    casE() { const B = 14.2 / 7; return casBlock({ L: 14.2, seed: 9307, bays: [...Array(7)].map((_, i) => -7.1 + B * (i + 0.5)), doors: [[1, 5], [3]],
      ends: ['free', 'blind'], dorm: [-4.06, 4.06], chim: [-5.6, 5.6], ped: 6.6 }) || casWing(14.2, true); },
    // (18 December 2026) the infantry barracks along the south of the place d'armes (campaign/c0-depot.js, its old
    // footprint of 42 x 10 m): the same caserne as lesson 1's wings, three storeys, seventeen bays, its centre under a
    // pediment towards the place (the prop's back: it is set down facing south), three doors on the place, one behind
    casMain() { const B = 42 / 17; return casBlock({ L: 42, Z: 5, nf: 3, seed: 9411, bays: [...Array(17)].map((_, i) => -21 + B * (i + 0.5)), doors: [[8], [4, 8, 12]],
      ends: ['free', 'free'], dorm: [-17.3, -12.35, -7.4, 7.4, 12.35, 17.3], chim: [-18.5, -11.1, -3.7, 3.7, 11.1, 18.5], ped: 7.4 }) || casWing(42, true); },
    casGate() {
      // (17 December 2026, third round) the yard's gateway set in the yard's wall, which runs from the west wing to the
      // east wing (local z 5.95 .. -5.25; front +x, the place): a gate block 1.3 m deep (1.5 m with its pilasters and
      // plinth) between the web's fence line and its tents, rusticated piers with smooth pilasters on both faces, an
      // elliptical arch of thin voussoirs vaulted through the block, an entablature with a carved stone tablet, a full
      // cornice, a low pediment with a cartouche, a stone ball on each pier, and the two leaves of the gate standing
      // open against the yard's side. The clear opening (3.4 m) keeps the web's gap in the fence (3.2 m).
      const o = [], S = new Skin(), rnd = seeded(733), ST = '#c8bc9e', ST2 = '#c2b393', ST3 = '#d6cbb2';   // (fifth round) ST and ST3 5% darker
      const hw = 1.7, pw = 0.7, wt = 0.5, wh = 2.6, imp = 3.0, ys = imp + 0.16, rise = 0.72, ent = 4.2, t = 0.34;
      const XB = -0.75, XF = 0.55, XC = (XB + XF) / 2, D = XF - XB, zp0 = hw + pw / 2;
      for (const [z0, z1] of [[hw + pw - 0.05, 5.95], [-5.25, -hw - pw + 0.05]]) {        // the wall, both faces in small courses, a coping
        const zc = (z0 + z1) / 2, len = z1 - z0;
        o.push(piece(box(wt, wh + 0.3, len), '#ada18a', 0, wh / 2 - 0.15, zc));
        for (const sx of [-1, 1]) {
          const F = sx > 0 ? { p: (u, v, d) => [wt / 2 + d, v, -u], n: [1, 0, 0] } : { p: (u, v, d) => [-wt / 2 - d, v, u], n: [-1, 0, 0] };
          const ua = sx > 0 ? -z1 : z0, ub = sx > 0 ? -z0 : z1;
          ashlar(S, F, ua, ub, 0.42, wh - 0.02, [], rnd);
          fBox(o, F, ua, ub, -0.3, 0.42, 0, 0.06, '#b8ad95');
        }
        o.push(piece(box(wt + 0.18, 0.12, len), '#c9bfa6', 0, wh + 0.04, zc), piece(box(wt + 0.06, 0.12, len), '#d9d0b8', 0, wh + 0.16, zc));
      }
      for (const s of [-1, 1]) {                                                   // the piers: rusticated courses through the block's depth
        const zp = s * zp0;
        o.push(piece(box(D + 0.16, 0.45, pw + 0.12), ST2, XC, 0.2, zp));
        for (let k = 0; k < 5; k++) { const y0 = 0.43 + k * 0.514; o.push(piece(box(k % 2 ? D - 0.04 : D + 0.03, 0.47, k % 2 ? pw - 0.06 : pw), k % 2 ? ST : ST3, XC, y0 + 0.235, zp)); }
        o.push(piece(box(D + 0.12, 0.16, pw + 0.1), ST3, XC, imp + 0.08, zp));   // the impost
        o.push(piece(box(D, ent - ys, pw), ST, XC, (ys + ent) / 2, zp));
        for (const [xf, sg] of [[XF, 1], [XB, -1]]) {                                // a smooth pilaster on each face, its base and capital
          o.push(piece(box(0.1, ent - 0.72, 0.44), ST3, xf + sg * 0.05, 0.45 + (ent - 0.72) / 2, zp));
          o.push(piece(box(0.18, 0.32, 0.56), ST2, xf + sg * 0.09, 0.58, zp), piece(box(0.06, 0.06, 0.6), ST3, xf + sg * 0.1, 0.77, zp));
          o.push(piece(box(0.18, 0.2, 0.56), ST2, xf + sg * 0.09, ent - 0.1, zp), piece(box(0.12, 0.06, 0.5), ST3, xf + sg * 0.07, ent - 0.23, zp));
        }
      }
      const n = 11, pt = (a, r) => { const z = hw * Math.cos(a), y = ys + rise * Math.sin(a), nz = Math.cos(a) / hw, ny = Math.sin(a) / rise, l = Math.hypot(nz, ny); return [z + nz / l * r, y + ny / l * r]; };
      for (let i = 0; i < n; i++) {                                               // the arch, vaulted through the block: voussoirs from impost to impost, the keystone proud
        const a0 = Math.PI * i / n, a1 = Math.PI * (i + 1) / n, key = i === (n - 1) / 2, e = 0.012 / hw;
        prism4(S, [pt(a0, 0), pt(a1, 0), pt(a1, t), pt(a0, t)], XB + 0.02, XF - 0.02, linC('#a39880'));   // the mortar behind the joints
        const tk = key ? t + 0.14 : t;
        prism4(S, [pt(a0 + e, 0), pt(a1 - e, 0), pt(a1 - e, tk), pt(a0 + e, tk)], key ? XB - 0.06 : XB, key ? XF + 0.06 : XF, linC(key ? ST3 : CAS_STONE[i % CAS_STONE.length], 0.97 + rnd() * 0.06));
        const p0 = pt(a0, t), p1 = pt(a1, t);                                     // the spandrel above it, set back a little
        prism4(S, [p0, p1, [p1[0], ent], [p0[0], ent]], XB + 0.03, XF - 0.03, linC(CAS_STONE[(i * 3) % CAS_STONE.length], 0.98));
      }
      const W = 2 * (hw + pw);
      // the entablature: architrave, frieze, and a cornice of bed mould, corona and cyma, each projecting further
      o.push(piece(box(D + 0.22, 0.28, W + 0.1), ST, XC, ent + 0.14, 0), piece(box(D + 0.14, 0.42, W), ST2, XC, ent + 0.49, 0));
      o.push(piece(box(D + 0.34, 0.08, W + 0.16), ST3, XC, ent + 0.74, 0), piece(box(D + 0.54, 0.14, W + 0.36), ST, XC, ent + 0.85, 0), piece(box(D + 0.64, 0.07, W + 0.46), ST3, XC, ent + 0.955, 0));
      // the tablet on the frieze over the arch: a stone panel in a moulded frame, its inscription cut in two lines
      const xt = XF + 0.07, yt = ent + 0.49;
      o.push(piece(box(0.04, 0.3, 1.36), '#e6ddc6', xt + 0.02, yt, 0));
      for (const dy of [-0.17, 0.17]) o.push(piece(box(0.07, 0.05, 1.5), '#c6b996', xt + 0.035, yt + dy, 0));
      for (const dz of [-0.73, 0.73]) o.push(piece(box(0.07, 0.39, 0.05), '#c6b996', xt + 0.035, yt, dz));
      o.push(piece(box(0.01, 0.2, 1.2), '#d2c7ab', xt + 0.042, yt, 0));        // (fifth round) a plain sunk field in the frame, no letters
      const top = ent + 0.99, hp = 0.6, hwp = W / 2 + 0.05;                     // the pediment, low, a cartouche in its tympanum
      prism4(S, [[-hwp, top], [hwp, top], [0, top + hp], [0, top + hp]], XC - D / 2 - 0.08, XC + D / 2 + 0.08, linC(ST3));
      prism4(S, [[-hwp - 0.14, top - 0.01], [hwp + 0.14, top - 0.01], [0, top + hp + 0.09], [0, top + hp + 0.09]], XC + D / 2 + 0.08, XC + D / 2 + 0.16, linC(ST2));
      prism4(S, [[-hwp + 0.22, top + 0.06], [hwp - 0.22, top + 0.06], [0, top + hp - 0.1], [0, top + hp - 0.1]], XC + D / 2 + 0.08, XC + D / 2 + 0.17, linC(ST));
      const cart = cyl(0.19, 0.19, 0.06, 12); cart.scale(1, 1, 0.8);
      o.push(piece(cart, '#e6ddc6', XC + D / 2 + 0.2, top + 0.24, 0, 0, 0, Math.PI / 2), piece(cyl(0.22, 0.22, 0.03, 12), '#c6b996', XC + D / 2 + 0.17, top + 0.24, 0, 0, 0, Math.PI / 2));
      for (const s of [-1, 1]) o.push(piece(box(0.44, 0.26, 0.44), ST2, XC, top + 0.13, s * zp0), piece(new T3.SphereGeometry(0.2, 8, 6), ST3, XC, top + 0.46, s * zp0));
      // the two leaves of the gate, boarded, ledged and braced, hinged at the yard's side of the opening and folded back
      // against the yard (within the web's fence line; the lesson's company passes through the opening between them)
      const lh = imp - 0.08, lw = hw - 0.02, PL = ['#5d4630', '#584229', '#634b33', '#563f2a', '#5f4830'];
      for (const s of [-1, 1]) {
        const th = 176 * Math.PI / 180, dx = -Math.sin(th), dz = -s * Math.cos(th), ry = Math.atan2(-dz, dx), nx = -dz, nz = dx, hx = XB - 0.2, hz = s * (hw - 0.02);   // behind the pilasters' bases
        const at = (u, y, nn, g, col) => o.push(piece(g, col, hx + dx * u + nx * nn, y, hz + dz * u + nz * nn, 0, ry, 0));
        for (let k = 0; k < 5; k++) at(lw * (k + 0.5) / 5, 0.06 + lh / 2, 0, box(lw / 5 - 0.012, lh, 0.07), PL[k]);
        for (const nn of [-0.05, 0.05]) for (const y of [0.45, 1.5, 2.55]) at(lw / 2, y, nn, box(lw - 0.1, 0.14, 0.04), '#4b3825');
        for (const y of [0.45, 2.55]) at(lw * 0.36, y, 0.08, box(lw * 0.66, 0.05, 0.012), '#2e2d2c');
        const P = (u, y, nn) => [hx + dx * u + nx * nn, y, hz + dz * u + nz * nn];
        o.push(rod(0.045, '#4b3825', P(0.12, 0.55, 0.06), P(lw - 0.12, 1.42, 0.06), 4), rod(0.045, '#4b3825', P(0.12, 1.62, 0.06), P(lw - 0.12, 2.45, 0.06), 4));
        o.push(rod(0.035, '#2e2d2c', P(-0.02, 0.15, 0), P(-0.02, lh - 0.05, 0), 5));   // the hinge post's pintles
      }
      o.push(S.geo());
      return o;
    },
    casPlace() { return casPlace(); },
    // the place's furniture (17 December 2026; target 9e_tut-barracks-yard): a lime tree clipped to a round crown, an
    // arms rack, a stone trough, a bench, a cooking tripod over the fire
    lime() {
      const k = casLimeN % 3, B = [{ c: [0, 4.0, 0], r: 1.45, sy: 0.9 }]; for (let i = 0; i < 11; i++) { const a = i * 2.4 + k, y = -0.75 + 1.6 * i / 10, d = 1.05 * Math.sqrt(1 - y * y * 0.55); B.push({ c: [Math.cos(a) * d, 4.0 + y, Math.sin(a) * d], r: 0.55, sy: 0.9 }); }   // clipped round, but of leaves
      const crown = leafy(B, 610 + k, ['#5d7a3c', '#8fa95c', '#b4c47e'], { cell: 0.42, amp: 0.12, k: 0.2, freq: 1.9, leaves: 90, size: 0.24 });
      casLimeN++;
      return [crown, piece(cyl(0.13, 0.19, 2.6, 7), '#6a5844', 0, 1.3, 0), piece(cyl(0.07, 0.09, 0.9, 5), '#6a5844', 0.25, 2.8, 0.1, 0, 0, -0.45)];
    },
    armsRack() {                                                             // two trestles, a rail and a sill; (fifth round) eight muskets on the front, all at one angle
      const out = [];
      for (const z of [-1.05, 1.05]) out.push(rod(0.04, WOOD2, [-0.45, 0, z], [0, 1.25, z], 4), rod(0.04, WOOD2, [0.45, 0, z], [0, 1.25, z], 4));
      out.push(rod(0.035, WOOD, [0, 1.2, -1.12], [0, 1.2, 1.12], 5), rod(0.03, WOOD, [0.47, 0.05, -1.1], [0.47, 0.05, 1.1], 4));
      const at = f => [0.4 - 0.47 * f, 0.06 + 1.54 * f];                     // a musket from its butt on the ground (f 0) to its muzzle (f 1)
      for (let k = 0; k < 8; k++) {
        const z = -0.88 + k * 0.25, p = f => [...at(f), z];
        out.push(...musket(p(0), p(1), [-1.54, -0.47, 0], { bayonet: false }));   // the Charleville (18 December 2026), its barrel against the rail, the bayonet off
      }
      return out;
    },
    stoneTrough() {                                                          // (fifth round; roads3d.js has its own 'trough' with a pump) a stone trough: a base, four walls 0.1 thick, a coping on the walls only, the water 0.08 below it (sixth round); a post with its spout
      const T = '#b3aa98', C = '#c4bcaa';
      return [piece(box(0.7, 0.06, 2.2), '#a49b89', 0, 0.03, 0),
        ...[-0.3, 0.3].map(x => piece(box(0.1, 0.5, 2.2), T, x, 0.31, 0)), ...[-1.05, 1.05].map(z => piece(box(0.5, 0.5, 0.1), T, 0, 0.31, z)),
        ...[-0.3, 0.3].map(x => piece(box(0.14, 0.05, 2.24), C, x, 0.585, 0)), ...[-1.05, 1.05].map(z => piece(box(0.46, 0.05, 0.14), C, 0, 0.585, z)),
        piece(box(0.49, 0.02, 1.99), '#4e6870', 0, 0.52, 0), piece(box(0.24, 0.9, 0.24), '#a49b89', 0, 0.45, 1.25), piece(box(0.05, 0.05, 0.2), PIRON, 0, 0.72, 1.06)];
    },
    bench() { return [piece(box(0.36, 0.06, 1.9), '#8d6b47', 0, 0.45, 0), ...[-0.72, 0.72].map(z => piece(box(0.3, 0.42, 0.07), WOOD2, 0, 0.21, z)), piece(box(0.06, 0.07, 1.37), WOOD2, 0, 0.14, 0)]; },   // (fifth round) a stretcher between the legs
    tripod() {                                                               // three poles tied at the top, a chain and a pot over the fire
      const out = [], H = 1.65;
      for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + 0.3; out.push(rod(0.03, WOOD2, [Math.cos(a) * 0.85, 0, Math.sin(a) * 0.85], [0, H, 0])); }
      const pot = new T3.SphereGeometry(0.26, 8, 5, 0, TAU, Math.PI * 0.25, Math.PI * 0.75); pot.scale(1, 0.85, 1);
      out.push(rod(0.008, IRON, [0, H, 0], [0, 0.78, 0], 3), piece(pot, '#2b2b2e', 0, 0.62, 0), piece(cyl(0.2, 0.2, 0.03, 8), '#3a3a3a', 0, 0.82, 0));
      return out;
    },
    // (17 December 2026, fourth round; owner: «no m'agrada que hi hagin tendes al mig de la plaça, no té sentit») the
    // intendance's wagons that stand in the web's tents' places in lesson 1 (each inside its tent's obstacle box,
    // 4.55 x 2.5 m: everything within x ±2.2, z ±1.2), and the place's furniture: a field gun and its limber, a fountain.
    // A wagon's pole is its -x (the box's outer side), its tail +x (the corridor's side). kind 0: a covered wagon, a
    // canvas tilt over the bed; 1: a closed box wagon of the army; 2: an open wagon with barrels, sacks and a crate.
    // (Fifth round, target 9e_tut-wagons-guns-closeup) spoked wheels, the front ones smaller; a single pole on a forked
    // prop and a splinter bar; iron straps; the tilt over five hoops, sagging between them, drawn in at its ends and open
    // at the tail; the box wagon framed, with iron corners, two rear doors on hinges and the service's plate.
    fourgon(kind = 0) {
      const out = [], S = new Skin(), OL3 = '#3d4530', WW = kind === 1 ? POLIVE : '#6b5236', OL = kind === 1 ? POLIVE : '#6b5236', OL2 = kind === 1 ? '#454f36' : '#57422b', SEAM = kind === 1 ? OL3 : '#4a3825';
      // (sixth round) kinds 0 and 2 in weathered wood, the box wagon in the army's olive; both faces of every felloe, the far wheel's inner face being seen under the bed
      out.push(piece(box(2.9, 0.14, 1.36), OL2, 0.55, 0.98, 0));                             // the bed
      for (const z of [-0.42, 0.42]) out.push(piece(box(3.0, 0.1, 0.1), PIRON, 0.5, 0.86, z)); // the frame's rails
      for (const [wx, r, ns] of [[1.45, 0.62, 10], [-0.45, 0.5, 8]]) {                       // the wheels and their axles
        for (const sz of [-1, 1]) wheel(S, wx, r, sz * 0.8, r, ns, sz, WW, true);
        out.push(piece(box(0.12, 0.12, 1.5), PIRON, wx, r, 0));
      }
      out.push(rod(0.05, WOOD2, [-0.55, 0.6, 0], [-2.15, 0.36, 0], 5), piece(box(0.08, 0.08, 1.1), WOOD2, -1.05, 0.56, 0));   // the pole, the splinter bar
      for (const s of [-1, 1]) out.push(rod(0.025, WOOD2, [-1.95, 0, s * 0.14], [-1.95, 0.35, 0], 3));                      // the pole's forked prop
      if (kind === 1) {                                                                     // the closed box wagon
        const x0 = -0.75, x1 = 1.95, yb = 1.05, yt = 2.17, zs = 0.68;
        out.push(piece(box(x1 - x0, yt - yb, 2 * zs), OL, (x0 + x1) / 2, (yb + yt) / 2, 0));
        const rf = new T3.CylinderGeometry(0.74, 0.74, x1 - x0 + 0.12, 6, 1, false, 0, Math.PI); rf.rotateZ(Math.PI / 2); rf.scale(1, 0.34, 1);
        out.push(piece(rf, OL3, (x0 + x1) / 2, yt, 0));                                     // the roof, overhanging 0.06
        for (const sg of [-1, 1]) {
          const z = sg * zs, n = [0, 0, sg], F = (x, y) => [x, y, z];
          for (const y of [yb + 0.05, yt - 0.05]) strip(S, F(x0, y), F(x1, y), 0.07, 0.04, n, OL3);
          for (const x of [x0 + 0.04, 0.6, x1 - 0.04]) strip(S, F(x, yb + 0.085), F(x, yt - 0.085), 0.07, 0.04, n, OL3);
          strip(S, F(0.66, yb + 0.1), F(x1 - 0.1, yt - 0.1), 0.06, 0.04, n, OL3);           // the brace of the back panel
          for (const [x, y] of [[x0 + 0.04, yb + 0.14], [x0 + 0.04, yt - 0.14], [x1 - 0.04, yb + 0.14], [x1 - 0.04, yt - 0.14]]) plate(S, [x, y, z + sg * 0.043], [0.05, 0, 0], [0, 0.12, 0], n, PIRON);
          plate(S, [-0.06, 1.72, z + sg * 0.003], [0.36, 0, 0], [0, 0.13, 0], n, PIRON);    // the service's plate, its lettering as one long stroke over a short one
          for (const [dx, dy, w] of [[0, 0.04, 0.46], [-0.11, -0.04, 0.22]]) plate(S, [-0.06 + dx, 1.72 + dy, z + sg * 0.005], [w / 2, 0, 0], [0, 0.017, 0], n, '#cfc6ab');
        }
        const nx = [1, 0, 0], R = (y, z) => [x1, y, z];                                     // the two rear doors
        for (const y of [yb + 0.05, yt - 0.05]) strip(S, R(y, -zs), R(y, zs), 0.07, 0.04, nx, OL3);
        for (const z of [-zs + 0.04, 0, zs - 0.04]) strip(S, R(yb + 0.085, z), R(yt - 0.085, z), z ? 0.07 : 0.03, 0.04, nx, OL3);
        for (const s of [-1, 1]) for (const y of [1.32, 1.9]) plate(S, [x1 + 0.004, y, s * 0.48], [0, 0, 0.16], [0, 0.026, 0], nx, PIRON);   // the hinges
        for (const s of [-1, 1]) plate(S, [x1 + 0.005, 1.62, s * 0.07], [0, 0, 0.018], [0, 0.07, 0], nx, PIRON);                         // the handles
        out.push(piece(box(0.4, 0.1, 1.2), WOOD2, -0.95, 1.45, 0), piece(box(0.06, 0.35, 1.2), OL2, -1.12, 1.27, 0), piece(box(0.36, 0.04, 1.1), WOOD2, -1.36, 1.0, 0, 0, 0, 0.35));   // the driver's seat, its footboard
      } else {
        for (const sz of [-0.66, 0.66]) out.push(piece(box(2.9, 0.38, 0.06), OL, 0.55, 1.24, sz));
        out.push(piece(box(0.06, 0.38, 1.36), OL, 1.98, 1.24, 0), piece(box(0.06, 0.38, 1.36), OL, -0.88, 1.24, 0));
        for (const sg of [-1, 1]) {
          const zf = sg * 0.693;
          plate(S, [0.55, 1.24, zf], [1.45, 0, 0], [0, 0.007, 0], [0, 0, sg], SEAM);         // the seam between the planks
          for (const x of [-0.25, 0.55, 1.35]) plate(S, [x, 1.24, zf + sg * 0.003], [0.025, 0, 0], [0, 0.19, 0], [0, 0, sg], PIRON);   // the iron straps
        }
        if (kind === 0) {                                                                   // the tilt
          const C = linC('#cfc6ab'), HP = linC('#a89f86'), DK = linC('#2a2420'), y0 = 1.36, hz = 0.74, hy = 1.05, M = 6;
          const hoops = [-0.85, -0.15, 0.55, 1.25, 1.95], st = [[-1.1, 0.8]];               // stations along the tilt [x, size, a hoop]
          hoops.forEach((h, i) => { if (i) st.push([(hoops[i - 1] + h) / 2, 0.97]); st.push([h - 0.035, 1.03], [h + 0.035, 1.03, 1]); });
          st.push([2.2, 0.8]);
          const pt = (x, s, m) => { const t = Math.PI * m / M, e = s > 0.9 ? 1 + (s - 1) * Math.sin(t) : s; return [x, y0 + hy * s * Math.sin(t), hz * e * Math.cos(t)]; };   // (sixth round) the hoops and the sag above the hem only: the hem runs straight outside the planks
          for (let i = 1; i < st.length; i++) for (let m = 0; m < M; m++) {
            const tm = Math.PI * (m + 0.5) / M, [xa, sa] = st[i - 1], [xb, sb, hp] = st[i];
            S.quad(pt(xa, sa, m), pt(xb, sb, m), pt(xb, sb, m + 1), pt(xa, sa, m + 1), [0, Math.sin(tm) / hy, Math.cos(tm) / hz], hp ? HP : C);
          }
          const cf = [-1.13, y0 + 0.35, 0];                                                 // the front, closed
          for (let m = 0; m < M; m++) S.tri(cf, pt(-1.1, 0.8, m), pt(-1.1, 0.8, m + 1), [-1, 0, 0], C);
          S.tri(cf, pt(-1.1, 0.8, M), pt(-1.1, 0.8, 0), [-1, 0, 0], C);
          const yc = y0 + 0.3, inr = m => { const p = pt(2.2, 0.8, m); return [2.2, yc + (p[1] - yc) * 0.6, p[2] * 0.6]; };   // the tail, a dark oval opening
          for (let m = 0; m < M; m++) { S.quad(pt(2.2, 0.8, m), pt(2.2, 0.8, m + 1), inr(m + 1), inr(m), [1, 0, 0], C); S.tri([2.2, yc, 0], inr(m), inr(m + 1), [1, 0, 0], DK); }
          S.quad(pt(2.2, 0.8, M), pt(2.2, 0.8, 0), inr(0), inr(M), [1, 0, 0], C); S.tri([2.2, yc, 0], inr(M), inr(0), [1, 0, 0], DK);
        } else {                                                                            // the open wagon's load: two barrels, sacks tied at the neck, a crate
          keg(S, 1.4, 1.05, -0.3); keg(S, 1.4, 1.05, 0.32);
          for (const [x, y, z, ry, rz, c] of [[0.6, 1.17, 0.3, 0.2, 0, '#c4b08a'], [-0.08, 1.17, 0.32, -0.15, 0, '#bba680'], [0.95, 1.36, -0.02, 0.1, 0.6, '#c9b690']]) {   // (sixth round) soft sacks: two in the bed, one leaning on the barrels
            const g = new T3.IcosahedronGeometry(0.3, 1); g.scale(1.1, 0.5, 0.7); out.push(piece(g, c, x, y, z, 0, ry, rz));
          }
          out.push(piece(box(0.6, 0.45, 0.55), '#b08a58', -0.35, 1.28, -0.3), piece(box(0.62, 0.04, 0.57), '#9a7648', -0.35, 1.5, -0.3));
        }
      }
      out.push(S.geo());
      return out;
    },
    fourgonBox() { return P.fourgon(1); },
    fieldGun() {                                                             // (fifth round) a field gun, its muzzle +x: olive carriage with black straps, a bronze barrel
      const out = [], S = new Skin(), OL = '#55603f', BK = '#1d1c1a', a = 0.27, k = 0.062;
      for (const sz of [-1, 1]) wheel(S, 0, 0.68, sz * 0.72, 0.68, 12, sz, OL, true);
      out.push(piece(box(0.14, 0.13, 1.5), PIRON, 0, 0.68, 0));                              // the axle tree
      for (const sz of [-1, 1]) {                                                           // the cheeks, flat planks from the axle (top 1.0) to the trail on the ground, closing in
        out.push(piece(box(2.6, 0.32, 0.09), OL, -0.86, 0.5, sz * 0.185, 0, -sz * k, a));     // (sixth round) closing to 0.12 apart at the trail
        for (const t of [1.05, 0.05, -0.95]) out.push(piece(box(0.05, 0.34, 0.11), BK, -0.86 + t * Math.cos(a), 0.5 + t * Math.sin(a), sz * (0.185 + t * k), 0, -sz * k, a));
        const yT = x => 0.5 + (x + 0.86) * Math.tan(a) + 0.16 / Math.cos(a), zc = x => sz * (0.185 + (x + 0.86) / Math.cos(a) * k);
        out.push(piece(box(0.3, 0.08, 0.09), OL, -0.42, yT(-0.27) + 0.03, zc(-0.42), 0, -sz * k, 0), piece(box(0.22, 0.08, 0.09), OL, -0.38, yT(-0.27) + 0.11, zc(-0.38), 0, -sz * k, 0));   // the stepped top behind the trunnions
        out.push(rod(0.012, PIRON, [-1.78, 0.36, sz * 0.15], [-1.78, 0.36, sz * 0.24], 3), rod(0.012, PIRON, [-1.78, 0.36, sz * 0.24], [-1.98, 0.36, sz * 0.24], 3), rod(0.012, PIRON, [-1.98, 0.36, sz * 0.24], [-1.98, 0.36, sz * 0.15], 3));   // a lifting handle at the trail
      }
      for (const [x, w] of [[-0.45, 0.4], [-1.5, 0.28]]) out.push(piece(box(0.12, 0.1, w), OL, x, 0.5 + (x + 0.86) * Math.tan(a), 0));   // the transoms
      const lun = new T3.TorusGeometry(0.07, 0.018, 4, 8); lun.rotateX(Math.PI / 2);
      out.push(piece(box(0.35, 0.28, 0.36), OL, -1.9, 0.18, 0), piece(box(0.3, 0.04, 0.34), PIRON, -2.02, 0.02, 0), piece(lun, PIRON, -2.14, 0.06, 0));   // the trail block, its plate and the iron lunette
      out.push(rod(0.022, PIRON, [-0.45, 0.6, 0], [-0.45, 0.86, 0], 5), rod(0.012, PIRON, [-0.45, 0.68, -0.14], [-0.45, 0.68, 0.14], 3)); // the elevating screw
      const BR = '#9c8550', BR2 = '#75633a', DK = '#2a241a';                                // (sixth round: gun bronze, 12 sides) the barrel: cascabel, base ring, reinforce, chase, muzzle swell
      lathe(S, [[0, -0.2], [0.065, -0.17, BR], [0.035, -0.1, BR], [0.15, -0.04, BR], [0.185, 0, BR2], [0.185, 0.08, BR2], [0.16, 0.1, BR], [0.15, 0.76, BR], [0.16, 0.8, BR2],
        [0.14, 0.84, BR2], [0.11, 1.6, BR], [0.115, 1.72, BR], [0.15, 1.78, BR2], [0.15, 1.9, BR2], [0.06, 1.9, DK], [0.045, 1.86, DK], [0, 1.86, DK]], 12, FX(-0.6, 1.02, 0), Math.PI / 12);
      for (const sz of [-1, 1]) out.push(piece(cyl(0.06, 0.06, 0.12, 8), BR2, 0.1, 1.0, sz * 0.24, Math.PI / 2, 0, 0), piece(box(0.15, 0.03, 0.1), PIRON, 0.1, 1.07, sz * 0.25));   // the trunnions on the cheeks, their capsquares
      out.push(S.geo());
      return out;
    },
    limber() {                                                               // (fifth round) its limber: the ammunition chest on two wheels, its lid with iron corners, the pole +x and a splinter bar
      const out = [], S = new Skin(), OL = '#55603f', OL2 = '#454f36';
      for (const sz of [-1, 1]) wheel(S, 0, 0.62, sz * 0.72, 0.62, 10, sz, OL, true);
      out.push(piece(box(0.14, 0.13, 1.5), PIRON, 0, 0.62, 0), piece(box(1.5, 0.1, 0.9), OL2, 0.3, 0.73, 0));
      out.push(piece(box(0.7, 0.5, 1.1), OL, 0, 1.03, 0), piece(box(0.8, 0.07, 1.2), OL2, 0, 1.315, 0));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) out.push(piece(box(0.12, 0.08, 0.12), PIRON, sx * 0.36, 1.32, sz * 0.56));
      for (const sz of [-1, 1]) plate(S, [0, 1.0, sz * 0.553], [0.1, 0, 0], [0, 0.02, 0], [0, 0, sz], PIRON);   // the handles
      out.push(rod(0.05, WOOD2, [0.9, 0.7, 0], [2.45, 0.62, 0], 5), piece(box(0.08, 0.08, 1.1), WOOD2, 1.15, 0.77, 0));   // (sixth round) the pole straight out of the frame, the splinter bar on it
      for (const s of [-1, 1]) out.push(rod(0.025, WOOD2, [2.25, 0, s * 0.14], [2.25, 0.6, 0], 3));                         // the pole's forked prop
      out.push(S.geo());
      return out;
    },
    fountain() {                                                             // (fifth round) an octagonal basin as a ring with its water inside, a moulded pillar with four bronze spouts, a bowl, a finial
      const S = new Skin(), ST = '#c9bea2', ST2 = '#b5aa8e', ST3 = '#ddd3ba', WA = '#4e6870', BZ = '#7a5f34', a8 = Math.PI / 8, F = FY(0, 0, 0);
      lathe(S, [[2.12, 0], [2.12, 0.12, ST2], [2.0, 0.12, ST2], [2.0, 0.56, ST], [2.06, 0.58, ST3], [2.06, 0.66, ST3], [1.74, 0.66, ST3], [1.78, 0.6, ST2], [1.78, 0.5, ST2], [0, 0.5, WA]], 8, F, a8);
      lathe(S, [[0.44, 0.5], [0.44, 0.66, ST2], [0.36, 0.72, ST3], [0.31, 0.8, ST], [0.29, 1.62, ST], [0.36, 1.7, ST3], [0.36, 1.8, ST3], [0.3, 1.84, ST2], [0.62, 2.05, ST], [0.66, 2.15, ST3],
        [0.58, 2.15, ST3], [0.58, 2.09, ST2], [0, 2.09, WA]], 8, F, a8);
      lathe(S, [[0.1, 2.09], [0.12, 2.2, ST2], [0.07, 2.35, ST], [0.13, 2.45, ST3], [0, 2.6, ST3]], 6, F);
      const out = [];
      for (const a of [0, -Math.PI / 2]) {                                                  // (sixth round) two spouts at 1.1 m on the faces towards the drill ground (+x, -z), each jet falling short and steep, a splash ring on the water
        const c = Math.cos(a), s = Math.sin(a), P3 = (r, y) => [c * r, y, s * r];
        out.push(piece(box(0.06, 0.14, 0.14), BZ, c * 0.3, 1.12, s * 0.3, 0, -a, 0), rod(0.035, BZ, P3(0.3, 1.12), P3(0.5, 1.08), 5));
        const J = [[0.5, 1.08], [0.62, 1.01], [0.71, 0.82], [0.75, 0.55]];
        for (let j = 1; j < J.length; j++) out.push(rod(0.018, '#e6f0f2', P3(...J[j - 1]), P3(...J[j]), 4));
        out.push(piece(cyl(0.13, 0.15, 0.03, 8), '#eef3f3', c * 0.75, 0.51, s * 0.75));
      }
      out.push(S.geo());
      return out;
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
    well() {                                                                 // (fifth round) a stone well with a windlass, its crank, the rope and its bucket, a slate roof with eaves
      const o = [piece(cyl(1.0, 1.05, 0.9, 12), '#b3a78c', 0, 0.45, 0), piece(cyl(1.04, 1.04, 0.08, 12), '#c6bb9f', 0, 0.94, 0), piece(cyl(0.8, 0.8, 0.05, 12), '#2f3a3e', 0, 0.99, 0)];
      o.push(rod(0.07, WOOD2, [0, 0.5, -0.95], [0, 2.35, -0.95], 5), rod(0.07, WOOD2, [0, 0.5, 0.95], [0, 2.35, 0.95], 5));
      o.push(piece(cyl(0.11, 0.11, 1.8, 8), WOOD, 0, 1.6, 0, Math.PI / 2, 0, 0), ...[-0.6, 0.6].map(z => piece(cyl(0.12, 0.12, 0.05, 8), PIRON, 0, 1.6, z, Math.PI / 2, 0, 0)));
      o.push(rod(0.02, PIRON, [0, 1.6, 0.98], [0, 1.6, 1.12], 4), rod(0.02, PIRON, [0, 1.6, 1.12], [0, 1.32, 1.12], 4), rod(0.025, WOOD2, [0, 1.32, 1.12], [0, 1.32, 1.3], 4));
      o.push(rod(0.012, '#9b8a68', [0.11, 1.6, 0.15], [0.11, 1.22, 0.15], 3), piece(cyl(0.15, 0.12, 0.24, 8), WOOD, 0.11, 1.1, 0.15), piece(cyl(0.155, 0.155, 0.03, 8), PIRON, 0.11, 1.19, 0.15));
      const rf = prism(2.6, 1.6, 0.7); rf.rotateY(Math.PI / 2);
      o.push(piece(rf, SLATE, 0, 2.35, 0), piece(box(1.5, 0.04, 2.45), WOOD2, 0, 2.33, 0), piece(box(0.08, 0.08, 2.65), '#4f565e', 0, 3.06, 0));
      return o;
    },
    flagpole() {                                                             // (fifth round) a stepped plinth, a tapered staff, a gilt finial, the halyard to its cleat, one tricolour
      const S = new Skin(), top = 10.5, o = [piece(box(1.4, 0.2, 1.4), '#b3a78c', 0, 0.1, 0), piece(box(1.0, 0.25, 1.0), '#c2b69a', 0, 0.325, 0), piece(cyl(0.2, 0.22, 0.3, 8), '#cfc4a8', 0, 0.6, 0)];
      o.push(piece(cyl(0.05, 0.09, top - 0.75, 8), '#efe8d8', 0, (top + 0.75) / 2, 0), piece(cyl(0.075, 0.075, 0.07, 8), '#c9a44a', 0, top + 0.03, 0),
        piece(new T3.SphereGeometry(0.11, 8, 5), '#c9a44a', 0, top + 0.17, 0), piece(new T3.ConeGeometry(0.035, 0.2, 5), '#c9a44a', 0, top + 0.36, 0));
      o.push(rod(0.008, '#d8d2c2', [0, top - 0.05, 0.09], [0, 1.2, 0.11], 3), piece(box(0.04, 0.16, 0.05), PIRON, 0, 1.2, 0.1));
      // the flag, 2.25 x 1.5 m, in three upright bands, blue at the hoist, in one plane but for a slight wave, the fly
      // turned 0.1 rad and drooping a little; both faces
      const W = 2.25, Hf = 1.5, y1 = top - 0.12, cols = ['#2a3f6e', '#2a3f6e', '#e6e0cf', '#e6e0cf', '#9a3a2e', '#9a3a2e'].map(h => linC(h));
      const col = j => { const z = 0.1 + W * j / 6; return [0.06 * Math.sin(j * Math.PI / 2) - Math.sin(0.1) * (z - 0.1), z, 0.05 * (j / 6) ** 2]; };
      for (let j = 0; j < 6; j++) {
        const [xa, za, da] = col(j), [xb, zb, db] = col(j + 1), l = Math.hypot(xb - xa, zb - za);
        const q = [[xa, y1 - da, za], [xb, y1 - db, zb], [xb, y1 - Hf - db, zb], [xa, y1 - Hf - da, za]];
        for (const s of [-1, 1]) S.quad(q[0], q[1], q[2], q[3], [s * (zb - za) / l, 0, -s * (xb - xa) / l], cols[j]);
      }
      o.push(S.geo());
      return o;
    },
    sentry() {                                                               // (fifth round) a sentry box open on its front, dark inside with a seat; a plinth; a pyramid roof with eaves and a ball; the tricolour upright on its sides
      const WL = '#d9d2bf', DK = '#2a2420', o = [piece(box(1.2, 0.1, 1.2), '#b3a78c', 0, 0.05, 0)];
      o.push(piece(box(0.08, 2.1, 1.0), WL, -0.46, 1.15, 0), ...[-1, 1].map(s => piece(box(1.0, 2.1, 0.08), WL, 0, 1.15, s * 0.46)), piece(box(0.1, 0.26, 1.0), WL, 0.46, 2.07, 0));
      o.push(piece(box(0.02, 1.9, 0.84), DK, -0.41, 1.1, 0), ...[-1, 1].map(s => piece(box(0.86, 1.9, 0.02), DK, -0.02, 1.1, s * 0.41)), piece(box(0.84, 0.02, 0.84), DK, 0, 0.11, 0));
      o.push(piece(box(0.3, 0.05, 0.82), WOOD, -0.25, 0.55, 0), ...[-1, 1].map(s => piece(box(0.26, 0.04, 0.04), WOOD2, -0.25, 0.51, s * 0.38)));   // the seat on two cleats
      for (const s of [-1, 1]) o.push(piece(box(0.3, 1.94, 0.012), '#2f4a6e', 0.33, 1.15, s * 0.506), piece(box(0.3, 1.94, 0.012), '#8e3a2e', -0.33, 1.15, s * 0.506));
      o.push(piece(box(0.012, 0.18, 1.0), '#2f4a6e', 0.516, 2.07, 0), piece(box(0.012, 1.94, 0.08), '#2f4a6e', 0.506, 1.15, 0.46), piece(box(0.012, 1.94, 0.08), '#8e3a2e', 0.506, 1.15, -0.46));   // (sixth round) the front: a blue band over the opening, the posts blue on the left and red on the right
      o.push(piece(box(1.42, 0.07, 1.42), '#4f565e', 0, 2.235, 0), piece(new T3.ConeGeometry(1.0, 0.52, 4), SLATE, 0, 2.53, 0, 0, Math.PI / 4, 0),
        piece(cyl(0.03, 0.03, 0.14, 5), '#4f565e', 0, 2.84, 0), piece(new T3.SphereGeometry(0.07, 6, 4), '#c9a44a', 0, 2.95, 0));
      return o;
    },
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

  // ---------- Longwy-Haut's town life (18 December 2026; campaign/c0-depot.js townLife lays it out) ----------
  // The owner: «es veu molt buit … només hi ha cases com a mig … molta esplanada de terra». Terraced town houses (built
  // from houses3d.js's plans, with party walls, shops and an inn's sign), the stables behind the barracks, sheds and
  // privies, the low walls of the kitchen gardens with their crops, the market's stalls and the yards' clutter, a horse,
  // dogs and hens. Everything is merged into ONE part centred on the place, so that it joins the depot's existing cell of
  // country-props instead of making cells (and draw calls) of its own; each piece is listed in K.PLACED for the checks
  // and its ground is claimed (V3D_KIT.clear) so that no tree or bush of the scenery stands in it.
  const TL_CROP = [['#5d8a3f', '#6f9a48'], ['#6a8f80', '#79a090'], ['#7a8f4a', '#8da455'], ['#557a36', '#68904a'], ['#86613f', '#93714d']];
  function townBeast(k, rnd) {                                                // (beasts3d.js; the hen draws its coat as before)
    const B = window.V3D_BEASTS; if (k === 'horse') return B.horse(K); if (k === 'dog') return B.dog(K, '#8a6a48');
    const h = B.farm.hen(K, rnd() < 0.5 ? '#efe6d2' : '#9a5a32'); for (const g of h.head) g.translate(0.17, 0.42, 0);
    return [...h.body, ...h.head];
  }
  // a shed (local +x its door): plank walls on a stone footing, a lean-to roof of tiles falling to the back; or the
  // stables (kind 'stable'): a long low building of rubble, stable doors and small windows, a tiled roof, hay hatches
  function townShed(sh, rnd) {
    const o = [], S = new Skin(), st = sh.kind === 'stable';
    const Lx = sh.w, Lz = sh.d, X = Lx / 2, Z = Lz / 2, top = st ? 3.1 : 2.0, back = st ? 3.1 : 1.6, F = f => casFace(f, X, Z);
    if (st) {
      const holes = [], ops = [];
      for (let u = -X + 2.2, i = 0; u < X - 1.5; u += 3.4, i++) ops.push(i % 2 ? { t: 'win', u, w: 0.7, v0: 1.4, v1: 2.1 } : { t: 'door', u, w: 1.3, v0: 0, v1: 2.15 });
      for (const q of ops) holes.push([q.u - q.w / 2 - 0.05, q.u + q.w / 2 + 0.05, q.v0 - 0.05, q.v1 + 0.08]);
      for (let f = 0; f < 4; f++) ashlar(S, F(f), -F(f).w / 2, F(f).w / 2, 0, f < 2 ? top : top + Z * 0.62, f === 0 ? holes : [], rnd, { ch: 0.34, pal: ['#c9bea4', '#bdb196', '#d2c8b0', '#b5a98e', '#c4b89c'], top: f >= 2 ? (v) => (v <= top ? Z : Z * (1 - (v - top) / (Z * 0.62))) : null, wx: (u, v) => v < 0.8 ? 0.84 + 0.2 * v : 1 });
      for (const f of [0, 1, 2, 3]) fBox(o, F(f), -F(f).w / 2 - 0.02, F(f).w / 2 + 0.02, -0.25, 0.02, -0.02, 0.0, '#8c8574');
      const core = new T3.BoxGeometry(Lx - 0.02, top, Lz - 0.02); o.push(piece(core, '#9f957f', 0, top / 2, 0));
      for (const q of ops) {
        const Ff = F(0);
        if (q.t === 'door') { fBox(o, Ff, q.u - q.w / 2, q.u + q.w / 2, 0, q.v1, -0.05, 0.03, '#5a4330'); fBox(o, Ff, q.u - q.w / 2, q.u + q.w / 2, 1.05, 1.12, 0, 0.06, '#47352a');
          for (let k = 1; k < 5; k++) fBox(o, Ff, q.u - q.w / 2 + k * q.w / 5 - 0.01, q.u - q.w / 2 + k * q.w / 5 + 0.01, 0, q.v1, 0, 0.045, '#4a3828'); }
        else { fBox(o, Ff, q.u - q.w / 2, q.u + q.w / 2, q.v0, q.v1, -0.05, 0.005, '#2b2a28'); fBox(o, Ff, q.u - 0.02, q.u + 0.02, q.v0, q.v1, 0, 0.03, '#6a5a48'); }
        fBox(o, Ff, q.u - q.w / 2 - 0.12, q.u + q.w / 2 + 0.12, q.v1, q.v1 + 0.18, 0, 0.1, '#d3c8ae');    // the lintel
      }
      // the roof: a gable of tiles in courses, a ridge of capping tiles, two hay hatches over the doors
      const k = 0.62, rh = Z * k, ov = 0.35, TL = ['#a35d3e', '#9a563a', '#ab6646', '#94533a'];
      for (const s2 of [-1, 1]) for (let i = 0; i < 9; i++) {
        const a = i / 9, b = (i + 1) / 9, z0 = s2 * (Z + ov) * (1 - a), z1 = s2 * (Z + ov) * (1 - b), y0 = top - ov * k + (Z + ov) * k * a, y1 = top - ov * k + (Z + ov) * k * b;
        for (let x = -X - 0.3; x < X + 0.3; ) { const l = Math.min(X + 0.3 - x, 1.4 + rnd() * 2.2), c = linC(TL[Math.floor(rnd() * 4)], 0.92 + rnd() * 0.12), n = [0, 1, s2 * k], m = Math.hypot(...n);
          S.quad([x, y0 + 0.03, z0], [x + l, y0 + 0.03, z0], [x + l, y1 + 0.06, z1], [x, y1 + 0.06, z1], n.map(v => v / m), c); x += l; }
        const n = [0, -1, 0]; S.quad([-X - 0.3, top - ov * k, s2 * (Z + ov)], [X + 0.3, top - ov * k, s2 * (Z + ov)], [X + 0.3, top + rh, 0], [-X - 0.3, top + rh, 0], n, linC('#5a4a3c'));
      }
      o.push(piece(box(Lx + 0.6, 0.14, 0.3), '#8e4f36', 0, top + rh + 0.06, 0));
      for (const q of ops) if (q.t === 'door') { const zb = Z * 0.35; o.push(piece(box(0.9, 0.85, 0.1), '#5a4330', q.u, top + rh * 0.62, zb + 0.05, -Math.atan(k), 0, 0)); }
    } else {
      const PL = ['#7a5a3c', '#6e5236', '#836244', '#715438'];
      o.push(piece(box(Lx + 0.1, 0.3, Lz + 0.1), '#a39a85', 0, 0.05, 0));
      for (const f of [0, 1, 2, 3]) { const Ff = F(f), hw = Ff.w / 2;
        for (let u = -hw; u < hw - 0.01; u += 0.22) { const v1 = f < 2 ? (f === 0 ? top : back) : back + (top - back) * (f === 2 ? 0.5 : 0.5); fBox(o, Ff, u + 0.005, Math.min(hw, u + 0.215), 0.2, f >= 2 ? Math.min(top, back + (top - back) * (u + hw) / (2 * hw)) : v1, 0, 0.04, PL[Math.floor(rnd() * 4)]); } }
      o.push(piece(box(Lx - 0.06, top - 0.1, Lz - 0.06), '#5f4733', 0, top / 2, 0));
      const Ff = F(0); fBox(o, Ff, -0.4, 0.4, 0.2, 1.75, 0, 0.06, '#4e3b2a'); fBox(o, Ff, 0.25, 0.3, 0.9, 1.0, 0.06, 0.1, '#2e2a26');
      const k = (top - back) / Lz, ang = Math.atan(k);
      for (let i = 0; i < 5; i++) { const zz = -Z - 0.25 + (Lz + 0.5) * (i + 0.5) / 5, yy = back + (zz + Z) * k + 0.12; o.push(piece(box(Lx + 0.4, 0.06, (Lz + 0.5) / 5 + 0.04), ['#a35d3e', '#9a563a', '#ab6646'][i % 3], 0, yy, zz, ang, 0, 0)); }
    }
    o.push(S.geo());
    for (const g of o) g.rotateY(Math.PI / 2);
    return o;
  }
  // a low wall of dry stone from a to b (world x, y): two courses of stones and a coping, each stone on the ground
  function townWall(a, b, rnd, out) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.3) return;
    const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, ang = Math.atan2(uz, ux), PAL = ['#b9ae97', '#a89e88', '#c4baa3', '#9d9583', '#b1a58c'];
    const stone = (t, l, y, h, d, c) => { const x = a[0] + ux * t, z = a[1] + uz * t, g = piece(box(l, h, d), c, 0, 0, 0, 0, -ang, 0); g.translate(x, hgt(x, z) + y, z); out.push(g); };
    stone(L / 2, L, 0.25, 0.9, 0.32, '#5b554b');                               // the core (the dark joints)
    for (const [y, h] of [[0.0, 0.42], [0.42, 0.36]]) for (let t = rnd() * 0.3; t < L - 0.05; ) { const l = Math.min(L - t, 0.35 + rnd() * 0.45); stone(t + l / 2, l - 0.04, y + h / 2 - 0.1, h - 0.04, 0.46 - y * 0.12, PAL[Math.floor(rnd() * PAL.length)]); t += l; }
    for (let t = 0; t < L - 0.05; ) { const l = Math.min(L - t, 0.22 + rnd() * 0.12); stone(t + l / 2, l - 0.03, 0.82, 0.2, 0.4, ['#9c9786', '#8f8b7c', '#a8a291'][Math.floor(rnd() * 3)]); t += l; }
  }
  function townLife(T, parts) {
    const H = window.V3D_HOUSES, rnd = seeded(7717), all = [], claims = [];
    const put = (k, geos, x, y, foot, clr) => { for (const g of geos) all.push(g); placed(k, geos, x, y, foot); if (clr) claims.push(clr); };
    // the houses
    if (H && H.plan && H.buildGeometry) for (const h of T.houses) {
      const P = H.plan({ x: h.x, y: h.y, w: h.w, h: h.d }, 'house', 'valley', h.w, h.d, { party: h.party, gap: h.party.map(p => (p ? 0.05 : 0)), street: 0 });
      const g = H.buildGeometry(P, 0); g.rotateY(Math.PI / 2); const geos = [g];
      if (h.sign) {                                                           // an inn's sign: an iron bracket, a painted board, a bunch of greenery
        const z = (h.w / 2 - 0.9), sg = [rod(0.025, '#2a2826', [h.d / 2, 3.35, z], [h.d / 2 + 1.05, 3.35, z], 4), rod(0.018, '#2a2826', [h.d / 2, 2.95, z], [h.d / 2 + 0.7, 3.35, z], 3),
          piece(box(0.05, 0.62, 0.72), '#6b2a22', h.d / 2 + 0.72, 2.92, z), piece(box(0.06, 0.46, 0.56), '#c9a44a', h.d / 2 + 0.72, 2.92, z), piece(box(0.07, 0.32, 0.4), '#6b2a22', h.d / 2 + 0.72, 2.92, z),
          piece(new T3.IcosahedronGeometry(0.2, 0), '#4f7034', h.d / 2 + 1.0, 3.1, z)];
        for (const q of sg) geos.push(q);
      }
      for (const q of geos) { q.rotateY(-h.door); q.translate(h.x, hgt(h.x, h.y), h.y); }
      const c = Math.abs(Math.cos(h.door)) > 0.5, hu = (c ? h.d : h.w) / 2, hv = (c ? h.w : h.d) / 2;
      put('townHouse', geos, h.x, h.y, [h.x - hu, h.y - hv, h.x + hu, h.y + hv], [h.x - hu - 0.4, h.y - hv - 0.4, h.x + hu + 0.4, h.y + hv + 0.4]);
    }
    // the sheds and the stables
    for (const sh of T.sheds) {
      const geos = townShed(sh, rnd), c = Math.abs(Math.cos(sh.door)) > 0.5, hu = (c ? sh.d : sh.w) / 2, hv = (c ? sh.w : sh.d) / 2, y0 = hgt(sh.x, sh.y);
      for (const q of geos) { q.rotateY(-sh.door); q.translate(sh.x, y0, sh.y); }
      put(sh.kind === 'stable' ? 'townStable' : 'townShed', geos, sh.x, sh.y, [sh.x - hu, sh.y - hv, sh.x + hu, sh.y + hv], [sh.x - hu - 0.3, sh.y - hv - 0.3, sh.x + hu + 0.3, sh.y + hv + 0.3]);
    }
    // the garden walls
    for (const [a, b] of T.walls) { const w = []; townWall(a, b, rnd, w); const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      put('townWall', w, mx, my, null, [Math.min(a[0], b[0]) - 0.35, Math.min(a[1], b[1]) - 0.35, Math.max(a[0], b[0]) + 0.35, Math.max(a[1], b[1]) + 0.35]); }
    // the beds' crops: cabbages, leeks, beans on poles, a bed dug over (none drawn: its soil is painted)
    for (const B of T.gardens) {
      const [p0, p1, , p3] = B.bed, along = Math.abs(p1[0] - p0[0]) > Math.abs(p3[1] - p0[1]), L = along ? p1[0] - p0[0] : p3[1] - p0[1], Wd = along ? p3[1] - p0[1] : p1[0] - p0[0], C = TL_CROP[B.crop];
      if (B.crop === 4) continue;
      for (let r = 0; r < 2; r++) for (let t = 0.3; t < L - 0.2; t += B.crop === 2 ? 0.9 : 0.5) {
        const x = along ? p0[0] + t : p0[0] + Wd * (0.27 + r * 0.46), z = along ? p0[1] + Wd * (0.27 + r * 0.46) : p0[1] + t, y = hgt(x, z), col = C[Math.floor(rnd() * 2)];
        if (B.crop === 1) { const g = new T3.ConeGeometry(0.05, 0.5, 3); all.push(piece(g, col, x, y + 0.25, z)); continue; }
        if (B.crop === 2) { all.push(rod(0.016, '#8a6c48', [x, y, z], [x, y + 1.6, z], 3)); const g = new T3.OctahedronGeometry(0.2, 0); g.scale(1, 2.6, 1); all.push(piece(g, col, x, y + 0.9, z)); continue; }
        const g = new T3.OctahedronGeometry(0.19 + rnd() * 0.06, 0); g.scale(1, 0.62, 1); all.push(piece(g, col, x, y + 0.1, z, 0, rnd() * 3, 0));
      }
    }
    // the props of the yards and the market (country.js's own), and the beasts
    for (const [k, x, y, h] of T.props) if (P[k]) { const g = P[k](), y0 = hgt(x, y); for (const q of g) { q.rotateY(-h); q.translate(x, y0, y); } put(k, g, x, y, null, [x - 1.2, y - 1.2, x + 1.2, y + 1.2]); }
    for (const b of T.beasts) { const g = townBeast(b.k, rnd), y0 = hgt(b.x, b.y); for (const q of g) { q.rotateY(-b.h); q.translate(b.x, y0, b.y); } if (b.k === 'hen') { for (const q of g) all.push(q); } else put(b.k, g, b.x, b.y, null, null); }
    // the market's square: setts and a kerb on its two open sides
    if (T.market) { const [mx, my] = T.market, S = new Skin(), up = [0, 1, 0], SET = ['#a9a499', '#9f9a8f', '#b2ada2', '#96918a', '#aca698'].map(c => linC(c));
      for (let z = my - 5.4; z < my + 5.4; z += 0.26) for (let x = mx - 8.8 + rnd() * 0.2; x < mx + 8.8; ) { const l = Math.min(mx + 8.8 - x, 0.24 + rnd() * 0.14), c = SET[Math.floor(rnd() * SET.length)], y = hgt(x, z) + 0.045;
        if (l > 0.08) S.quad([x + 0.02, y, z + 0.02], [x + l - 0.02, y, z + 0.02], [x + l - 0.02, y, z + 0.24], [x + 0.02, y, z + 0.24], up, c); x += l; }
      all.push(S.geo()); }
    if (!all.length) return;
    const g = merge(all); parts.push(g);
    if (window.V3D_KIT && V3D_KIT.clear) V3D_KIT.clear.add('depot-town', (x, z) => claims.some(c => x > c[0] && x < c[2] && z > c[1] && z < c[3]));
  }

  K.build = function (L, items, root) {
    WIDE = !!(L && L.world);
    items = K.mergeBridges(items);
    const R = seeded(97), RS = seeded(211), parts = [], glow = [];   // RS: the bank stones, apart so the rest keeps its layout
    K.PLACED = [];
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
    const FW = [];                                                          // the depot's field walls (lessons3d.js country): fieldWalls below
    for (const it of items) if (it._k === 'wall') {
      const pts = it._a[0];
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i]; if (camp && !(a[1] === 20 && b[1] === 20)) continue;
        const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(d / 0.7)), ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
        if (it._a[1] && it._a[1].field) { for (let k = 0; k < n * 5; k++) R(); FW.push([a, b]); continue; }   // (the old blocks' random numbers still drawn)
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
    // (o.tight: tents pitched in rows too close for their side guy lines, lesson 1's yard: those lines and their pegs
    // are left out, so that the lines of two rows do not cross; the lines ahead and behind stay)
    // (o.wagon: lesson 1's tents are drawn as the intendance's wagons, fourth round; the web's obstacle is unchanged)
    for (const it of items) if (it._k === 'tent') { const [x, y, o = {}] = it._a, w = o.w || 2.5, HS = window.V3D_HOUSES;
      if (o.wagon != null) { const wg = P.fourgon(o.wagon); at(wg, parts, x, y, (o.rot || 0) + Math.PI); placed('wagon', wg, x, y); continue; }
      const tg = HS && HS.tentGeo ? [HS.tentGeo(1.82 * w, w, 1.75, Math.round(x * 13 + y * 7))] : P.troopTent(1.82 * w, w, 1.75);
      at(o.tight ? tg.map(g => noSideGuys(g, w / 2, 0.91 * w)) : tg, parts, x, y, (o.rot || 0) + Math.PI); }
    // (23 December 2026: the hedge of a field ran through the tents of the first camp) the open world's tents claim their
    // ground; the lessons' own trees are the web game's obstacles and are left where they stand
    if (window.V3D_KIT && V3D_KIT.clear) {
      const TG = new Map(), key = (x, y) => Math.floor(x / 6) * 65536 + Math.floor(y / 6);
      if (L.world) for (const it of items) if (it._k === 'tent') { const [x, y, o = {}] = it._a, w = o.w || 2.5, r = o.rot || 0, t = [x, y, Math.cos(r), Math.sin(r), 0.91 * w + 0.35, w / 2 + 0.35]; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = key(x + i * 6, y + j * 6); if (!TG.has(k)) TG.set(k, []); TG.get(k).push(t); } }
      V3D_KIT.clear.remove('tents');
      if (TG.size) V3D_KIT.clear.add('tents', (x, z) => (TG.get(key(x, z)) || []).some(([a, b, c, s, u, v]) => { const dx = x - a, dz = z - b; return Math.abs(dx * c + dz * s) < u && Math.abs(-dx * s + dz * c) < v; }));
    }
    // level 1: the camp
    if (camp) for (const [k, x, y, door] of campProps()) at(P[k](), k === 'flame' ? glow : parts, x, y, door);
    // any level may list props of its own (level.props: [kind, x, y, heading]), e.g. the first interlude's camp and cart
    for (const [k, x, y, door, foot] of L.props || []) if (P[k]) { const g = P[k](); at(g, k === 'flame' ? glow : parts, x, y, door || 0); placed(k, g, x, y, foot); }
    // Longwy-Haut's town life (the depot only; campaign/c0-depot.js lays it out after the lessons' dressing)
    if (L && L.walk === 'dep0' && window.WALK_OPEN && WALK_OPEN.dep0 && WALK_OPEN.dep0._town) townLife(WALK_OPEN.dep0._town, parts);
    // the place's bornes and lantern posts (inside casPlace's mesh), each listed for the checks with its foot on the ground
    if ((L.props || []).some(p => p[0] === 'casPlace')) for (const [x, z, k] of K.casBornes()) { const r = k === 'lantern' ? 0.31 : 0.3, y0 = hgt(x, z); K.PLACED.push({ k, x, z, base: y0, box: [x - r, z - r, x + r, z + r], foot: null, low: [[x, y0, z]] }); }
    // the open world's boulders (campaign/c1-world.js): on the Ardennes heights, by the walls, in the fields
    { const RK = L && (L.rocks || (L.world && window.WALK_OPEN && WALK_OPEN.mon1 && WALK_OPEN.mon1.rocks)); if (RK) { const RR = seeded(401); for (const [x, y, sz] of RK) if (!(window.V3D_FORT && V3D_FORT.covers(x, y, L))) parts.push(bankRock(RR, x, y, sz)); } }   // the walk's own (the depot's escarpment)
    if (L && L.vauban) fortress(L.vauban, parts);                           // the depot's fortress of Longwy-Haut
    if (L && L.world && !window.V3D_ROADS) causeways(items, parts);       // (roads3d.js lays them on its drawn line when it is there)
    buildMarsh(items, root, parts);
    // a large map: one mesh per 96 m cell (V3D_PERF, perf3d.js), so that each is culled on its own; it was one mesh of
    // the whole open world (about 2.6 million triangles, drawn in every pass of every frame)
    if (FW.length) root.add(fieldWalls(FW));
    // the depot: every part whose centre lies in Longwy-Haut's town (the barracks, the place, the houses, gardens and
    // sheds of townLife) is merged into one, so that the town is one mesh and not up to nine cells, each with its passes
    { const B = L && L.walk === 'dep0' && WALK_OPEN.dep0 && WALK_OPEN.dep0._town && WALK_OPEN.dep0._town.box;
      if (B && parts.length > 1) { const inT = [], rest = [];
        for (const p of parts) { if (!p.boundingBox) p.computeBoundingBox(); const bb = p.boundingBox, x = (bb.min.x + bb.max.x) / 2, z = (bb.min.z + bb.max.z) / 2;
          (x > B[0] && x < B[2] && z > B[1] && z < B[3] && bb.max.x - bb.min.x < 200 ? inT : rest).push(p); }
        if (inT.length > 1) { parts.length = 0; parts.push(...rest, merge(inT)); } } }
    if (parts.length && L && L.world && window.V3D_PERF) root.add(V3D_PERF.chunk.parts(parts, merge, MAT, { name: 'country-props', cell: 96 }));
    else if (parts.length) { const m = new T3.Mesh(merge(parts), MAT); m.castShadow = m.receiveShadow = true; root.add(m); }
    if (glow.length) root.add(new T3.Mesh(merge(glow), GLOW));
  };

  // ---------- the depot's field walls (reviewer, 17 December 2026: «dry-stone walls, not ranch fences») ----------
  // The patchwork of lessons3d.js country() closes most of its parcels with low dry-stone walls of the Lorraine limestone.
  // The houses' wall (V3D_HOUSES.drystoneGeo) costs some 300 triangles a metre, so these are built more simply, some 50
  // triangles a metre: three courses of stones, each stone a face on either side standing a little proud of or back
  // from its neighbours (the dark core behind shows as the joints), the wall battered (0.62 m thick at the foot, 0.46 at
  // the top), and a coping of rough stones on edge. Every stone stands on the ground under its own middle, so a wall
  // follows the relief instead of floating over a hollow; its foot goes 0.25 m into the ground. Merged into one mesh per
  // 96 m cell, in two: the stones within some 90 m of the camera (they cast their shadows), and beyond it a plain wall of
  // the same shape and tones (no shadow), drawn up to the drawing distance (V3D_PERF), by its own stream under the
  // world's culling.
  const FW_PAL = ['#b9ae97', '#a89e88', '#c4baa3', '#9d9583', '#b1a58c', '#a7a08f', '#bdb39b'].map(h => new T3.Color(h));
  const FW_CORE = new T3.Color('#4f4a42'), FW_MOSS = new T3.Color('#7d8456'), FW_COP = ['#9c9786', '#8f8b7c', '#a8a291'].map(h => new T3.Color(h));
  function fieldWalls(runs) {
    const R = seeded(1777), CELL = 96, NEARW = 90, cells = new Map(), _c = new T3.Color();
    const cellOf = (x, z) => { const k = Math.floor(x / CELL) + ',' + Math.floor(z / CELL); let q = cells.get(k); if (!q) cells.set(k, q = { x: (Math.floor(x / CELL) + 0.5) * CELL, z: (Math.floor(z / CELL) + 0.5) * CELL, P: [], C: [], FP: [], FC: [] }); return q; };
    for (const [a0, b0] of runs) {
      const dx0 = b0[0] - a0[0], dz0 = b0[1] - a0[1], L0 = Math.hypot(dx0, dz0); if (L0 < 0.5) continue;
      const ux = dx0 / L0, uz = dz0 / L0, nx = -uz, nz = ux, ext = 0.2, L = L0 + 2 * ext, ox = a0[0] - ux * ext, oz = a0[1] - uz * ext;
      const Q = cellOf(ox + ux * L / 2, oz + uz * L / 2), P = Q.P, C = Q.C;
      const tri = (p, q, r, c) => { P.push(...p, ...q, ...r); for (let k = 0; k < 3; k++) C.push(c.r, c.g, c.b); };
      const quad = (p, q, r, t, c) => { tri(p, q, r, c); tri(p, r, t, c); };
      const W = (u, side, off, y) => [ox + ux * u + nx * side * off, y, oz + uz * u + nz * side * off];   // a point u along, off out on a side
      const g = u => hgt(ox + ux * u, oz + uz * u);
      const ROWS = [[0, 0.27], [0.27, 0.52], [0.52, 0.72]], th = y => 0.31 - y * 0.11, HT = 0.72;
      // the core (the mortar-dark joints between the stones), along the wall in steps of 2 m, both faces and the top
      const ns = Math.max(1, Math.ceil(L / 2));
      for (let i = 0; i < ns; i++) {
        const u0 = i / ns * L, u1 = (i + 1) / ns * L, g0 = g(u0), g1 = g(u1);
        for (const s of [1, -1]) { const p = W(u0, s, th(0) - 0.035, g0 - 0.25), q = W(u1, s, th(0) - 0.035, g1 - 0.25), r = W(u1, s, th(HT) - 0.035, g1 + HT), t = W(u0, s, th(HT) - 0.035, g0 + HT); s > 0 ? quad(p, q, r, t, FW_CORE) : quad(q, p, t, r, FW_CORE); }
        // the far wall (beyond some 90 m): the same battered wall as plain faces of 2 m in the stones' tones, with its coping
        // as a ridge (eight triangles in 2 m, against some hundred)
        const c = _c.copy(FW_PAL[Math.floor(R() * FW_PAL.length)]).multiplyScalar(0.92 + R() * 0.12), cc = FW_COP[i % 3], H2 = HT + 0.14;
        const fq = (p, q, r, t, k) => { Q.FP.push(...p, ...q, ...r, ...p, ...r, ...t); for (let j = 0; j < 6; j++) Q.FC.push(k.r, k.g, k.b); };
        for (const s of [1, -1]) { const p = W(u0, s, th(0), g0 - 0.25), q = W(u1, s, th(0), g1 - 0.25), r = W(u1, s, th(HT), g1 + HT), t = W(u0, s, th(HT), g0 + HT); s > 0 ? fq(p, q, r, t, c) : fq(q, p, t, r, c.clone().multiplyScalar(0.94));
          const a = W(u0, s, th(HT), g0 + HT), b = W(u1, s, th(HT), g1 + HT), b2 = W(u1, 0, 0, g1 + H2), a2 = W(u0, 0, 0, g0 + H2); s > 0 ? fq(a, b, b2, a2, cc) : fq(b, a, a2, b2, cc); }
      }
      // the courses: stones of 0.35 to 0.8 m, each course starting at another place
      for (const [y0, y1] of ROWS) {
        let u = y0 > 0 ? R() * 0.35 : 0;
        while (u < L - 0.05) {
          const len = Math.min(L - u, 0.35 + R() * 0.45), um = u + len / 2, gm = g(um), base = y0 === 0 ? Math.min(g(u), g(u + len)) - gm - 0.25 : y0;
          const c = _c.copy(FW_PAL[Math.floor(R() * FW_PAL.length)]).multiplyScalar(0.9 + R() * 0.18);
          if (y0 === 0 && R() < 0.3) c.lerp(FW_MOSS, 0.35);
          for (const s of [1, -1]) {
            const pr = (R() - 0.35) * 0.05, ob = th(y0) + pr, ot = th(y1) + pr * 0.6, yb = gm + base + 0.01, yt = gm + y1 - 0.012, ua = u + 0.012, ub = u + len - 0.012;
            const cc = c.clone().multiplyScalar(0.94 + R() * 0.1);
            const p = W(ua, s, ob, yb), q = W(ub, s, ob, yb), r = W(ub, s, ot, yt), t = W(ua, s, ot, yt);
            s > 0 ? quad(p, q, r, t, cc) : quad(q, p, t, r, cc);
          }
          u += len;
        }
      }
      // the ends of the run, and the coping: rough stones on edge, 0.14 to 0.26 m long, leaning a little
      for (const [ue, sgn] of [[0, -1], [L, 1]]) { const ge = g(ue), p = W(ue, 1, th(0), ge - 0.25), q = W(ue, -1, th(0), ge - 0.25), r = W(ue, -1, th(HT), ge + HT), t = W(ue, 1, th(HT), ge + HT); sgn > 0 ? quad(p, q, r, t, FW_PAL[3]) : quad(q, p, t, r, FW_PAL[3]); }
      let u = 0.02;
      while (u < L - 0.06) {
        const w = Math.min(L - 0.02 - u, 0.14 + R() * 0.12), gm = g(u + w / 2), h = 0.13 + R() * 0.09, lean = (R() - 0.5) * 0.06, t0 = th(HT) + 0.02, t1 = t0 - 0.05;
        const c = _c.copy(FW_COP[Math.floor(R() * 3)]).multiplyScalar(0.9 + R() * 0.2), y0 = gm + HT - 0.03, y1 = gm + HT + h;
        const a = W(u, 1, t0, y0), b = W(u + w, 1, t0, y0), bt = W(u + w + lean, 1, t1, y1), at2 = W(u + lean, 1, t1, y1);
        const a2 = W(u, -1, t0, y0), b2 = W(u + w, -1, t0, y0), bt2 = W(u + w + lean, -1, t1, y1), at3 = W(u + lean, -1, t1, y1);
        quad(a, b, bt, at2, c.clone().multiplyScalar(1.0)); quad(b2, a2, at3, bt2, c.clone().multiplyScalar(0.95));
        quad(at2, bt, bt2, at3, c.clone().multiplyScalar(1.08));                                     // the top
        quad(a2, a, at2, at3, c.clone().multiplyScalar(0.84)); quad(b, b2, bt2, bt, c.clone().multiplyScalar(0.84));   // the two ends
        u += w + 0.012 + R() * 0.02;
      }
    }
    const top = new T3.Group(), inner = new T3.Group(); top.name = 'field-walls'; top.add(inner);
    let tris = 0;
    const mk = (P, C, nm) => { const geo = new T3.BufferGeometry(); geo.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new T3.Float32BufferAttribute(C, 3)); geo.computeVertexNormals(); geo.computeBoundingSphere();
      const m = new T3.Mesh(geo, MAT); m.name = nm; m.receiveShadow = true; return m; };
    let ftris = 0;   // a cell's walls are merged in one mesh, named as V3D_PERF's merged chunks ('chunk-cell'): its box is no solid object
    for (const q of cells.values()) {
      const n = mk(q.P, q.C, 'field-walls-chunk-cell'), f = mk(q.FP, q.FC, 'field-walls-far'); n.castShadow = true; f.castShadow = false; f.visible = false;
      n.userData.at = f.userData.at = [q.x, q.z]; n.userData.far = f; inner.add(n, f); tris += q.P.length / 9; ftris += q.FP.length / 9;
    }
    K.fieldWallStats = { runs: runs.length, cells: cells.size, triangles: tris, far: ftris };
    if (window.V3D_PERF) { const name = 'field-walls'; V3D_PERF.stream.add(name, (x, z) => {
      const Wd = top.parent; if (!Wd || !Wd.parent) { V3D_PERF.stream.remove(name); return; }
      const cam = window.V3D_VIEW && V3D_VIEW.cam3, cx = cam ? cam.position.x - Wd.position.x : x, cz = cam ? cam.position.z - Wd.position.z : z, far = V3D_PERF.budget().far + 40;
      for (const m of inner.children) { const f = m.userData.far; if (!f) continue; const d = Math.hypot(m.userData.at[0] - cx, m.userData.at[1] - cz) - CELL * 0.71; m.visible = d < NEARW; f.visible = d >= NEARW && d < far; }
    }, 0); }
    return top;
  }

  // ---------- things that move (the walking interludes): mills and animals ----------
  // level.mills: [{ k: 'wind' | 'water', x, y, h }] (h: the way the sails or the wheel face); level.animals: [{ k: 'cow' |
  // 'sheep' | 'hen', x, y, h, r }] grazing round where they stand (r: how far they wander). Built with the level, turned
  // by K.tick every frame; they never come near the road (the level places them in the fields).
  const LIVE = { mills: [], beasts: [], coats: [] };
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
  // the shapes are beasts3d.js's (body and head apart: the head turns about the neck); the draws keep their order
  const BEAST = {
    cow(R) { const c = R() < 0.5 ? '#6b4426' : R() < 0.5 ? '#d9d2c3' : '#3c2a1e', p = R() < 0.5 ? '#efe9dc' : '#5a3a22';
      return { make: () => window.V3D_BEASTS.farm.cow(K, c, p), neck: [0.72, 1.2, 0], speed: 0.35, key: c + p }; },
    sheep(R) { const c = R() < 0.85 ? '#ece6d6' : '#3b3430'; return { make: () => window.V3D_BEASTS.farm.sheep(K, c), neck: [0.55, 0.78, 0], speed: 0.4, key: c }; },
    hen(R) { const c = R() < 0.5 ? '#f1ece0' : R() < 0.5 ? '#a8602c' : '#3a2a22'; return { make: () => window.V3D_BEASTS.farm.hen(K, c), neck: [0.17, 0.42, 0], speed: 0.5, key: c }; }
  };
  K.live = function (L, root) {
    LIVE.mills = []; LIVE.beasts = []; LIVE.coats = [];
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
    // the beasts (third round of the depot's country, 17 December 2026): one instanced mesh for the bodies and one for the
    // heads of each kind and coat, so that a hundred and fifty beasts cost a few draw calls (each was two meshes of its
    // own, with their shadows); K.tick sets their matrices. The random numbers are drawn as before.
    const R = seeded(71), coats = new Map();
    for (const a of L.animals || []) {
      const b = BEAST[a.k] ? BEAST[a.k](R) : null; if (!b) continue;
      const key = a.k + b.key; let V = coats.get(key); if (!V) coats.set(key, V = { b, n: 0 });
      Object.assign(a, { x0: a.x0 ?? a.x, y0: a.y0 ?? a.y, tx: null, wait: R() * 6, gr: R() * 3 });
      LIVE.beasts.push({ a, V, i: V.n++, neck: b.neck, sp: b.speed, R });
    }
    // no beast stands in another (23 December 2026): those of a herd are set apart once, and K.tick stops a beast short of
    // its neighbours (B.nb: the beasts whose grounds meet)
    const ROOM = { cow: 1.25, sheep: 0.72, hen: 0.2 }, LB = LIVE.beasts; for (const B of LB) { B.rm = ROOM[B.a.k]; B.nb = []; }
    for (let i = 0; i < LB.length; i++) for (let j = i + 1; j < LB.length; j++) { const p = LB[i], q = LB[j]; if (Math.hypot(p.a.x0 - q.a.x0, p.a.y0 - q.a.y0) < p.rm + q.rm + (p.a.r || 3) + (q.a.r || 3)) { p.nb.push(q); q.nb.push(p); } }
    for (let k = 0; k < 12; k++) for (const p of LB) for (const q of p.nb) { const dx = p.a.x - q.a.x, dy = p.a.y - q.a.y, d = Math.hypot(dx, dy) || 0.01, o = p.rm + q.rm - d; if (o > 0) { p.a.x += dx / d * o * 0.5; p.a.y += dy / d * o * 0.5; q.a.x -= dx / d * o * 0.5; q.a.y -= dy / d * o * 0.5; } }
    for (const V of coats.values()) {
      // the head turns about the neck, so its instances stand at the neck and not on the ground ('beasts-head')
      const mk = (parts, nm) => { const m = new T3.InstancedMesh(merge(parts), MAT, V.n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(T3.DynamicDrawUsage); m.name = nm; root.add(m); return m; };
      const g = V.b.make(); V.body = mk(g.body, 'beasts'); V.head = mk(g.head, 'beasts-head'); V.b = null;
    }
    LIVE.coats = [...coats.values()];
  };
  const _bm = new T3.Matrix4(), _hm = new T3.Matrix4(), _bq = new T3.Quaternion(), _be = new T3.Euler(), _bv = new T3.Vector3(), _bs = new T3.Vector3(1, 1, 1);
  // Only the beasts in sight are drawn (the open world has some 900 of them): within BEAST_FAR of the camera, and inside
  // its view with 14 m to spare, so that a long shadow does not appear from nowhere.
  const BEAST_FAR = 420, _fr = new T3.Frustum(), _pm = new T3.Matrix4(), _sp = new T3.Sphere(new T3.Vector3(), 14);
  K.tick = function (dt, t) {
    const cam = window.V3D_VIEW && V3D_VIEW.cam3; for (const V of LIVE.coats || []) V.k = 0;
    if (cam) { cam.updateMatrixWorld(); _fr.setFromProjectionMatrix(_pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), cam.coordinateSystem, cam.reversedDepth); }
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
        let shut = false;
        if (Math.abs(turn) < 0.4) { const st = Math.min(d, B.sp * dt), x = a.x + Math.cos(a.h) * st, y = a.y + Math.sin(a.h) * st;
          for (const q of B.nb) { const e = Math.hypot(q.a.x - x, q.a.y - y); if (e < B.rm + q.rm && e < Math.hypot(q.a.x - a.x, q.a.y - a.y)) { shut = true; break; } }
          if (!shut) { a.x = x; a.y = y; } }
        if (d < 0.05 || shut) { a.tx = null; a.wait = 3 + R() * 9; }
      }
      const seen = !cam || (Math.hypot(cam.position.x - a.x, cam.position.z - a.y) < (a.k === 'hen' ? 0.4 : 1) * BEAST_FAR && _fr.intersectsSphere((_sp.center.set(a.x, hgt(a.x, a.y), a.y), _sp)));
      if (!seen) { B.lk = 0; continue; }
      const bi = B.V.k++; _bm.compose(_bv.set(a.x, hgt(a.x, a.y), a.y), _bq.setFromAxisAngle(_up, -a.h), _bs); B.V.body.setMatrixAt(bi, _bm);
      // phase 2 (3 December 2026): when the column passes within 26 m, a cow or a sheep standing still raises its head
      // and turns it towards the men (as far as the neck allows), and goes back to grazing once they have gone by
      const dw = W ? Math.hypot(W.x - a.x, W.y - a.y) : 1e9, look = a.k !== 'hen' && a.wait > 0 && dw < 26;
      B.lk = Math.max(0, Math.min(1, (B.lk || 0) + (look ? dt * 1.5 : -dt))); if (look) a.wait = Math.max(a.wait, 1.5);
      const want = look ? Math.max(-1.1, Math.min(1.1, Math.atan2(Math.sin(Math.atan2(W.y - a.y, W.x - a.x) - a.h), Math.cos(Math.atan2(W.y - a.y, W.x - a.x) - a.h)))) : 0;
      B.yaw = (B.yaw || 0) + (want - (B.yaw || 0)) * Math.min(1, dt * 2.5);
      const graze = (a.wait > 0 ? 0.5 + 0.5 * Math.sin(a.gr * (a.k === 'hen' ? 5 : 0.7)) : 0) * (1 - B.lk);   // grazing (pecking): the head goes down while it stands
      _hm.compose(_bv.set(B.neck[0], B.neck[1], B.neck[2]), _bq.setFromEuler(_be.set(0, -B.yaw, -graze * (a.k === 'hen' ? 1.0 : 0.95) + B.lk * 0.15)), _bs);
      B.V.head.setMatrixAt(bi, _hm.premultiply(_bm));
    }
    for (const V of LIVE.coats || []) { V.body.count = V.head.count = V.k; V.body.instanceMatrix.needsUpdate = V.head.instanceMatrix.needsUpdate = true; }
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
