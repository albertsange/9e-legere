// 9e Simulator · web3d prototype: the open world of campaign chapter I (owner, 3 December 2026).
//
// One continuous map of the theatre of 1792-1794 (Flanders, Brabant, Hainaut, the Sambre and the Ardennes), the real
// geography compressed. The ten walks of chapter I (campaign/cap01-int1.js, campaign/cap01-open.js) are its blocks:
// each is set down at its own place, turned a quarter or a half where its way must come from another side, and the
// country between them is joined by the high roads, the coast, the Meuse, the forests and the towns of this file.
// Where a walk ended (its post and guard) is the entry of its mission: the level opens there (world.js).
//
// This file only builds the data: WALK_OPEN.mon1 in the keys of genOpen (interlude.js), with WALK_ROUTES' entry for
// it. world.js adds the missions, the collectables, the company's state and the map.
(() => {
  const O = window.WALK_OPEN || {}, P = Math.PI;
  const W = 2200, H = 1750;
  // Philippeville, where the first walk and the walk from Bouillon meet
  const PH = [1500, 1150];

  // The blocks: walk id, its anchor (a point of the walk) set at a world point, and the turn (degrees, clockwise on the
  // map: 90 turns the walk's east to the south). Later blocks place no houses, woods, camps or props inside the box of
  // an earlier one (the roads go on and meet). drop: place ids of the walk not to repeat (the town is already there).
  const BLOCKS = [
    { id: 'int1', anchor: [356, 98], at: PH, turn: 180, mission: 'c1n1' },
    { id: 'w9', anchor: [345, 80], at: PH, turn: -90, mission: 'c1n9', drop: ['philippeville'], noFort: true },
    { id: 'w10', anchor: [0, 0], at: [1080, 730], turn: 0, mission: 'c1n10' },
    { id: 'w8', anchor: [0, 0], at: [1700, 1420], turn: 0, mission: 'c1n8' },
    { id: 'w7', anchor: [0, 0], at: [640, 960], turn: 0, mission: 'c1n7' },
    { id: 'w4', anchor: [0, 0], at: [40, 430], turn: 0, mission: 'c1n4' },
    { id: 'w5', anchor: [0, 0], at: [450, 170], turn: 0, mission: 'c1n5' },
    { id: 'w6', anchor: [0, 0], at: [870, 330], turn: 0, mission: 'c1n6' },
    { id: 'w3', anchor: [0, 0], at: [1700, 80], turn: 0, mission: 'c1n3' },
    { id: 'w2', anchor: [0, 0], at: [1700, 340], turn: 0, mission: 'c1n2' }
  ];

  // The country between the blocks. Towns with no mission are streets of houses with a church (and walls where the
  // town was a fortress); the high roads join the blocks' roads at their ends (found below, see `link`).
  const TOWNS = [
    { id: 'dunkerque', name: 'Dunkerque', x: 300, y: 165, len: 46, h: 0.15, fort: 34, port: true, works: { style: 'vauban', ditch: 'wet', stone: 'brick' } },
    { id: 'ypres', name: 'Ypres', x: 640, y: 560, len: 40, h: -0.2 },
    { id: 'lille', name: 'Lille', x: 760, y: 760, len: 52, h: 0.1, fort: 38, works: { style: 'vauban', ditch: 'wet', stone: 'brick' } },
    { id: 'tournai', name: 'Tournai', x: 1120, y: 600, len: 38, h: 0.3 },
    { id: 'mons', name: 'Mons', x: 1320, y: 620, len: 42, h: -0.1, fort: 30, works: { style: 'vauban', ditch: 'wet', stone: 'stone' } },
    { id: 'maubeuge', name: 'Maubeuge', x: 1080, y: 1010, len: 40, h: 0.4, fort: 32, works: { style: 'vauban', ditch: 'wet', stone: 'brick', sides: 5 } },
    { id: 'charleroi', name: 'Charleroi', x: 1640, y: 840, len: 40, h: 0.0, fort: 28, works: { style: 'vauban', ditch: 'dry', stone: 'stone', sides: 5 } },
    { id: 'namur', name: 'Namur', x: 2050, y: 960, len: 44, h: -0.4, fort: 34, works: { style: 'mixed', ditch: 'dry', stone: 'stone' } },
    { id: 'bruxelles', name: 'Bruxelles', x: 1480, y: 330, len: 56, h: 0.2 },
    { id: 'givet', name: 'Givet', x: 1960, y: 1240, len: 30, h: 2.25 }   // along the high road through it (visual audit, 3 December 2026)
  ];
  const SEA = [[-80, -80], [1000, -80], [930, 10], [780, 60], [600, 92], [420, 112], [300, 128], [200, 160], [100, 230], [-80, 320]];
  const RIVERS = [
    { name: 'El Mosa', pts: [[2150, 1830], [2130, 1560], [2160, 1380], [2120, 1180], [2135, 1000], [2100, 880], [2180, 760], [2280, 700]], width: 9 },   // (forts v4) east of Namur, not through it
    { name: 'L\'Escalda', pts: [[1000, 1830], [1010, 1400], [1025, 1200], [1035, 950], [1045, 800], [1070, 700], [1180, 660], [1270, 590], [1300, 420], [1320, 200], [1330, -60]], width: 7 }
  ];
  // The great forests (owner, 23 December 2026: "al mon obert posis boscos mes grans i amb camins que els creuin"): each is
  // several ellipses run into one another, so that its edge has bays and headlands, and each is crossed by the forest
  // roads of FOREST_ROADS below. They stand where the real ones do, on ground that no walk, town or stop uses:
  //   - Mormal, between Lille and Avesnes; Nieppe, on the plain west of it; the forest of Le Nouvion in the Thierache,
  //     south of Avesnes; the forest of Rocroi, the western Ardennes from the Escaut to Bouillon's road; the
  //     Croix-Scaille, between Philippeville's walks, Givet and Bouillon; Marlagne, between the camp of the 9e and Namur;
  //     Soignes, from Louvain's road to the south-east of Brussels.
  const WOODS = [   // [cx, cy, rx, ry, 'con' for conifers]
    [545, 868, 98, 62], [452, 912, 82, 56], [592, 922, 44, 34], [385, 868, 58, 42], [482, 818, 66, 34],                 // Mormal
    [178, 1092, 98, 60], [122, 1150, 74, 48], [250, 1142, 66, 46], [196, 1030, 58, 32],                                  // Nieppe
    [598, 1398, 122, 66], [478, 1376, 84, 56], [722, 1424, 88, 56], [560, 1478, 88, 40], [694, 1336, 66, 36], [398, 1418, 56, 40],   // Le Nouvion
    // (Rocroi, the Croix-Scaille and Marlagne are of lobes 60 m wide: terrain.js raises an escarpment of 7 to 13 m in every
    // wood of the Ardennes 70 by 55 m or larger, on which no tree stands well; the wood by the Meuse keeps its own)
    [1074, 1584, 28, 37], [1120, 1587, 28, 40], [1155, 1591, 30, 45], [1200, 1597, 30, 51], [1241, 1594, 30, 56], [1281, 1605, 30, 62], [1325, 1598, 30, 67], [1370, 1599, 30, 71],   // Rocroi, from the west
    [1413, 1619, 29, 61], [1452, 1624, 30, 54], [1499, 1626, 28, 59, 'con'], [1542, 1630, 29, 65, 'con'], [1581, 1622, 31, 58, 'con'], [1619, 1602, 30, 47, 'con'], [1659, 1583, 28, 40, 'con'],   // Rocroi, the east
    [1262, 1676, 30, 34], [1304, 1686, 30, 36, 'con'], [1346, 1694, 30, 30, 'con'], [1500, 1690, 30, 32, 'con'], [1542, 1698, 30, 28, 'con'], [1584, 1690, 30, 26, 'con'], [1444, 1548, 30, 28], [1240, 1540, 30, 26],   // Rocroi, its southern and northern headlands
    [1719, 1317, 31, 32, 'con'], [1754, 1333, 28, 45, 'con'], [1798, 1349, 30, 47], [1843, 1346, 30, 59], [1889, 1337, 30, 52, 'con'], [1924, 1340, 30, 54, 'con'], [1976, 1342, 28, 48], [2012, 1346, 31, 39, 'con'], [2053, 1354, 28, 35, 'con'],   // the Croix-Scaille
    [1926, 1106, 30, 50], [1964, 1112, 30, 48], [2000, 1128, 30, 36], [2026, 1134, 24, 24], [1938, 1056, 30, 26], [1888, 1176, 26, 20],   // Marlagne (south of the citadel's works)
    [1582, 256, 74, 40], [1602, 408, 76, 54], [1566, 492, 70, 46], [1640, 492, 44, 42], [1622, 332, 40, 40],              // Soignes
    // the lesser woods between them
    [2140, 1460, 60, 70, 'con'], [1420, 180, 40, 24], [900, 1300, 70, 34], [1260, 1450, 60, 34], [300, 760, 60, 30], [1000, 1560, 90, 50],
    [1280, 520, 30, 20], [1900, 700, 50, 30], [2050, 600, 40, 26], [1820, 980, 40, 24], [400, 1300, 60, 30], [800, 1560, 50, 30]
  ];
  const HILLS = [[1500, 1580, 60, 6], [1950, 1550, 50, 6.5], [700, 1450, 40, 4], [2000, 1150, 40, 5],
    // the heights of the Ardennes (visual audit, 3 December 2026): kept clear of the rivers (see build)
    [1620, 1700, 90, 9], [1790, 1560, 70, 8], [1980, 1700, 75, 9], [1250, 1660, 70, 7], [1420, 1470, 55, 6], [1860, 1660, 60, 7], [1120, 1700, 60, 6]];
  const MARSH = [[[190, 230], [380, 205], [440, 260], [430, 360], [300, 390], [200, 330]]];
  // the high roads between towns and blocks (world points; the ends near a block's road are joined to it)
  const ROADS = [
    [[300, 165], [420, 240], [470, 300]],                                     // Dunkerque to the marsh and Hondschoote
    [[300, 165], [220, 300], [120, 450], [60, 560]],                          // Dunkerque to Cassel
    [[440, 555], [560, 560], [640, 560], [760, 600], [872, 559]],             // Houchard's camp, Ieper, the Lys
    [[640, 560], [700, 680], [760, 760], [840, 900], [900, 960], [840, 1218]],   // Ieper, Lille, Avesnes
    [[760, 760], [940, 690], [1120, 600], [1320, 620], [1480, 700], [1640, 840]],   // Lille, Tournai, Mons, Charleroi
    [[1155, 465], [1166, 482], [1177, 503], [1182, 530], [1180, 556], [1174, 582], [1168, 606]],   // Wervicq to Tournai (v4: off Wervicq's road south of the Lys, between the woods, to the Tournai road; it hooked and crossed the Lys twice)
    [[1320, 620], [1380, 480], [1480, 330], [1620, 330], [1702, 460]],          // Mons, Brussel·les, Tirlemont
    [[1480, 330], [1560, 200], [1700, 196]],                                   // Brussel·les to Louvain
    [[1000, 1090], [1080, 1010], [1300, 980], [1480, 880], [1640, 840]],        // Dourlers, Maubeuge, the Sambre
    [[1640, 840], [1800, 900], [2050, 960]],                                   // Charleroi to Namur
    [[2050, 960], [2065, 1100], [1960, 1240], [1900, 1340], [1702, 1550]],      // Namur, Givet, the Ardennes
    [[2080, 1550], [2110, 1420], [2085, 1185], [2050, 960]],                    // Bouillon to the Meuse (forts v4: on the west bank, no longer in the river)
    [[1460, 880], [1500, 960], [1500, 1000]],                                  // Châtelet to Philippeville
    [[2045, 460], [2060, 620], [2050, 960]],                                   // Neerwinden to Namur
    [[1080, 880], [1080, 1010]]                                                // Thuin to Maubeuge
  ];

  // The regions of the country (biomes; docs/OPEN_WORLD_IMMERSION.md, phase 2): view only. Each region has centres
  // [x, y, reach in metres]; the valleys of the Sambre and the Meuse are bands along their course [x, y] with their
  // half width; the marsh is the polygon above (and the walks' own marsh fields). biome.js blends them softly.
  const BIOMES = {
    anchors: {
      marsh: [[300, 290, 170], [150, 400, 150], [470, 200, 120]],
      flanders: [[640, 560, 260], [760, 760, 240], [360, 700, 260], [180, 1050, 260], [900, 420, 240], [520, 1150, 220]],
      bocage: [[1120, 640, 240], [1320, 640, 220], [1080, 1010, 260], [880, 1260, 260], [600, 1450, 280], [1200, 1300, 220], [300, 1450, 260]],
      brabant: [[1480, 330, 280], [1720, 220, 260], [1720, 470, 240], [1960, 520, 260], [2100, 300, 240], [1300, 200, 200]],
      valley: [],
      ardennes: [[1520, 1600, 300], [1880, 1400, 260], [2130, 1560, 260], [1330, 1540, 220], [1700, 1300, 220], [1980, 1700, 260], [1200, 1700, 220]]
    },
    valleys: [
      { hw: 80, pts: [[1080, 1010], [1300, 980], [1480, 880], [1640, 840], [1800, 900], [2050, 960]] },   // the Sambre
      { hw: 70, pts: RIVERS[0].pts.slice() }                                                               // the Meuse
    ]
  };

  // ---- the turn of a point of a block ----
  function mover(B, D) {
    const a = B.turn * P / 180, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a)), [ax, ay] = B.anchor, [wx, wy] = B.at;
    const pt = (x, y) => [wx + c * (x - ax) - s * (y - ay), wy + s * (x - ax) + c * (y - ay)];
    const corners = [[0, 0], [D.w, 0], [D.w, D.h], [0, D.h]].map(([x, y]) => pt(x, y));
    const box = [Math.min(...corners.map(q => q[0])), Math.min(...corners.map(q => q[1])), Math.max(...corners.map(q => q[0])), Math.max(...corners.map(q => q[1]))];
    return { pt, a, swap: Math.abs(s) === 1, box };
  }
  const inBox = (b, x, y, m = 0) => x > b[0] - m && x < b[2] + m && y > b[1] - m && y < b[3] + m;
  // A river's line made to wind (visual audit, 3 December 2026; owner, the same night: "rius i camins han de ser més
  // irregulars, no poden semblar canals"): points every 16 m, pushed sideways by three waves of different lengths along
  // its course, so that the bends are uneven, the swing fading near a town so that its houses and bridges stay where they
  // were, and near the ends.
  const hash = (i, k = 0) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  // step: the spacing of the points (m); ends: the length over which the swing fades in at each end (m)
  // the drawing's smallest radius per look of way (roads3d.js SPEC.rmin)
  const RMIN = { high: 28, road: 15, lane: 9, track: 6, path: 3.5 };
  // the nearest point of a block's main road within `max` m of p: { d, q } or null
  function nearMainLine(roads, p, max) {
    let best = null;
    for (const r of roads) if (r.block && r.kind === 'main') for (let i = 1; i < r.pts.length; i++) {
      const a = r.pts[i - 1], b = r.pts[i], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)), q = [a[0] + dx * t, a[1] + dy * t], d = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (d < max && (!best || d < best.d)) best = { d, q };
    }
    return best;
  }
  // rounds the corner at P[i] to a bend of radius about R: the line is cut at the tangent length either side (across
  // shorter segments if need be, never past the two ends) and joined by a quadratic curve through the corner, a point
  // every 2 m; a corner of under 25 degrees is left as it is
  function fillet(P, i, R) {
    if (i < 1 || i > P.length - 2) return P;
    const c = P[i], a = P[i - 1], b = P[i + 1], ux = c[0] - a[0], uy = c[1] - a[1], vx = b[0] - c[0], vy = b[1] - c[1];
    const lu = Math.hypot(ux, uy) || 1, lv = Math.hypot(vx, vy) || 1, th = Math.acos(Math.max(-1, Math.min(1, (ux * vx + uy * vy) / (lu * lv))));
    if (th < 25 * Math.PI / 180) return P;
    const len = (from, dir) => { let s = 0; for (let j = from; j + dir >= 0 && j + dir < P.length; j += dir) s += Math.hypot(P[j + dir][0] - P[j][0], P[j + dir][1] - P[j][1]); return s; };
    const t = Math.min(R * Math.tan(th / 2), 0.8 * len(i, -1), 0.8 * len(i, 1));
    const walk = (dir) => { let s = 0, j = i; for (;;) { const n = P[j + dir], d = Math.hypot(n[0] - P[j][0], n[1] - P[j][1]); if (s + d >= t) { const f = (t - s) / (d || 1); return { j, q: [P[j][0] + (n[0] - P[j][0]) * f, P[j][1] + (n[1] - P[j][1]) * f] }; } s += d; j += dir; } };
    const A = walk(-1), B = walk(1), n = Math.max(2, Math.ceil(2 * t / 2)), arc = [];
    for (let k = 0; k <= n; k++) { const s = k / n, w0 = (1 - s) * (1 - s), w1 = 2 * s * (1 - s), w2 = s * s; arc.push([w0 * A.q[0] + w1 * c[0] + w2 * B.q[0], w0 * A.q[1] + w1 * c[1] + w2 * B.q[1]]); }
    return P.slice(0, A.j).concat(arc, P.slice(B.j + 1));
  }
  function bend(pts, amp, waves, keep, step = 16, ends = 50) {
    const out = []; let s0 = 0; const Ltot = pts.slice(1).reduce((t, b, i) => t + Math.hypot(b[0] - pts[i][0], b[1] - pts[i][1]), 0);
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L, n = Math.max(1, Math.round(L / step));
      for (let k = i === 1 ? 0 : 1; k <= n; k++) {
        const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n, sl = s0 + L * k / n;
        const e = Math.min(1, sl / ends, (Ltot - sl) / ends), f = keep(x, y) * e;
        let o = 0; for (const [len, w, ph] of waves) o += w * Math.sin(sl / len + ph);
        out.push([x + nx * o * amp * f, y + ny * o * amp * f]);
      }
      s0 += L;
    }
    return out;
  }
  const townKeep = (r0, r1) => (x, y) => Math.min(1, ...TOWNS.map(t => Math.max(0, Math.hypot(t.x - x, t.y - y) - r0) / r1));
  const meander = (pts, width) => bend(pts, 1.5 * width + 9, [[83, 1, 0.4], [37, 0.55, 1.3], [19, 0.22, 2.6]], townKeep(40, 90));
  // The ways wind at several scales (owner, 4 December 2026: "the roads are still very wide, very straight, they don't
  // feel like roads"; docs/OPEN_WORLD_NEXT_LEVEL.md §7 and .claude/skills/lowpoly-roads/SKILL.md): long bends of a few
  // hundred metres, bends of 50 to 200 m that read at the game's camera, and small wobbles, each wave given here as
  // [length / 2π in m, swing in m, phase]. A high road (chaussée) swings least, a lane and a footpath most. The swing
  // fades near the towns, the waters (so that a bridge or a ford stays where it was) and at the ends (so that the ways
  // still meet). `look` is the drawing's kind of way (roads3d.js); `kind` stays the web game's (bridges on 'main').
  const WINDS = {
    high: { waves: [[70, 8], [30, 3.6], [12, 1.2]], step: 9 },
    road: { waves: [[52, 9], [22, 4], [9, 1.4]], step: 7 },
    lane: { waves: [[40, 10], [16, 4.4], [6.5, 1.3]], step: 6 },
    track: { waves: [[24, 5], [10, 2], [4, 0.5]], step: 4 },
    path: { waves: [[14, 3.2], [6, 1.3], [2.6, 0.3]], step: 3 }
  };
  const wander = (pts, seed, look, keep, ends = 50, k = 1) => { const Wd = WINDS[look] || WINDS.road; return bend(pts, k, Wd.waves.map(([l, a], i) => [l, a, seed * (1 + i * 0.7) + i]), keep, Wd.step, ends); };
  // the look of each high road of ROADS (same order): the chaussées between the great towns, and the lesser roads and
  // lanes that join the small places
  const LOOKS = ['lane', 'high', 'high', 'high', 'high', 'lane', 'high', 'high', 'road', 'high', 'road', 'lane', 'lane', 'lane', 'lane'];

  function build() {
    const out = {
      w: W, h: H, world: true, biomes: BIOMES, hours: [9, 9], date: '1792 – 1794', region: 'Flandes i les Ardenes',
      start: null, roads: [], waters: [], marsh: [], squares: [], streets: [], narrows: [], houses: [], forts: [], camps: [], fires: [], props: [], civils: [], hills: [], mills: [],
      woods: [], hedges: [], pastures: [], places: [], pois: [], signs: [], chapters: {}, posts: [], regions: [], blocks: [], tentList: [], yard: null
    };
    const taken = [];                                                         // the boxes of the blocks already set down
    for (const B of BLOCKS) {
      const D = O[B.id]; if (!D) continue;
      const m = mover(B, D), T = m.pt, free = (x, y) => !taken.some(b => inBox(b, x, y, 2)), pre = B.id + ':';
      const ln = pts => pts.map(([x, y]) => T(x, y));
      for (const r of D.roads) out.roads.push({ kind: r.kind, pts: ln(r.pts), block: B.id });
      for (const w of D.waters || []) {
        let pts = w.pts;
        if (w.sine) { const S = w.sine; pts = []; for (let y = -20; y <= D.h + 20; y += 3) pts.push([S.x + S.amp * Math.sin(y / S.per + S.ph), y]); }
        // the walk's river winds too, except at its crossings, its houses and the block's edges (owner, 3 December 2026)
        let P2 = ln(pts);
        if (!w.canal) {
          const keepAt = [].concat(w.bridges || [], w.fords || []).map(([x, y]) => T(x, y)), segs = [];
          for (const r of D.roads) { const Q = ln(r.pts); for (let i = 1; i < Q.length; i++) segs.push([Q[i - 1], Q[i]]); }
          for (const [x, y] of D.houses || []) keepAt.push(T(x, y));
          const sd = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k); };
          const keep = (x, y) => { let d = 1e9; for (const [px, py] of keepAt) d = Math.min(d, Math.hypot(px - x, py - y)); for (const [a, b] of segs) d = Math.min(d, sd(x, y, a, b)); return Math.max(0, Math.min(1, (d - 14) / 30)); };
          P2 = bend(P2, 0.8 * (w.width || 4) + 5, [[41, 1, B.turn * 0.01 + 0.3], [17, 0.45, 1.1]], keep);
        }
        out.waters.push({ pts: P2, width: w.width, canal: w.canal, bridges: w.bridges && ln(w.bridges), fords: w.fords && ln(w.fords), block: B.id });
      }
      for (const Pm of D.marsh || []) out.marsh.push(ln(Pm));
      for (const S of D.streets || []) out.streets.push(Object.assign({}, S, { pts: ln(S.pts) }));
      if (D.street) out.narrows.push({ pts: ln(D.street.pts), hw: D.street.hw, say: D.street.say });
      const dropAt = (B.drop || []).map(id => D.places.find(p => p.id === id)).filter(Boolean).map(p => T(p.x, p.y).concat(p.r));
      const dropped = (x, y) => dropAt.some(([px, py, r]) => Math.hypot(x - px, y - py) < r);
      for (const [x, y, w, h, kind, r = 0] of D.houses || []) { const [X, Y] = T(x, y); if (free(X, Y) && !dropped(X, Y)) out.houses.push([X, Y, w, h, kind, r + m.a]); }
      if (D.fort && !B.noFort) { const [X, Y] = T(D.fort.x, D.fort.y); out.forts.push({ x: X, y: Y, r: D.fort.r, gate: D.fort.gate, rot: m.a, style: D.fort.works || { style: 'medieval', ditch: D.fort.r < 20 ? 'none' : 'dry' } }); }
      for (const C of D.camps || []) { const [X, Y] = T(C.x, C.y); if (free(X, Y)) out.camps.push(Object.assign({}, C, { x: X, y: Y, h: (C.h || 0) + m.a })); }
      if (D.tents) { const T0 = D.tents; for (const y of T0.rows) for (let x = T0.x0; x <= T0.x1; x += 4.4) { const [X, Y] = T(x, y); out.tentList.push([X, Y, P / 2 + m.a]); } }
      for (const [x, y] of D.fires || []) { const [X, Y] = T(x, y); if (free(X, Y)) out.fires.push([X, Y]); }
      for (const [k, x, y, r = 0, b] of D.props || []) { const [X, Y] = T(x, y); if (free(X, Y)) out.props.push([k, X, Y, r + m.a, b]); }
      for (const [x, y, h, u] of D.civils || []) { const [X, Y] = T(x, y); if (free(X, Y)) out.civils.push([X, Y, h + m.a, u]); }
      if (D.yard) { const Y0 = T(D.yard.hx, D.yard.hy); out.yard = Object.assign({}, D.yard, { pts: ln(D.yard.pts), hx: Y0[0], hy: Y0[1] }); }
      for (const [x, y, r, h] of D.hills || []) { const [X, Y] = T(x, y); if (free(X, Y)) out.hills.push([X, Y, r, h]); }
      for (const q of D.mills || []) { const [X, Y] = T(q.x, q.y); if (free(X, Y)) out.mills.push(Object.assign({}, q, { x: X, y: Y, h: (q.h || 0) + m.a, block: B.id })); }
      const con = (window.WALK_ROUTES || []).some(R => R.id === B.id && R.conifer);
      for (const [cx, cy, rx, ry] of D.woods || []) { const [X, Y] = T(cx, cy); if (free(X, Y)) out.woods.push([X, Y, m.swap ? ry : rx, m.swap ? rx : ry, con ? 'con' : '']); }
      for (const Hd of D.hedges || []) out.hedges.push(ln(Hd));
      for (const [k, x, y, n] of D.pastures || []) { const [X, Y] = T(x, y); if (free(X, Y)) out.pastures.push([k, X, Y, n]); }
      for (const p of D.places) {
        if ((B.drop || []).includes(p.id)) continue;
        const [X, Y] = T(p.x, p.y), L = p.lx != null ? T(p.lx, p.ly) : null;
        out.places.push(Object.assign({}, p, { id: pre + p.id, x: X, y: Y, lx: L ? L[0] : undefined, ly: L ? L[1] : undefined, block: B.id }));
      }
      for (const q of D.pois) { const [X, Y] = T(q.x, q.y); out.pois.push(Object.assign({}, q, { id: pre + q.id, at: pre + q.at, x: X, y: Y, block: B.id, prop: q.prop ? (pp => [q.prop[0], pp[0] - X, pp[1] - Y, (q.prop[3] || 0) + m.a])(T(q.x + q.prop[1], q.y + q.prop[2])) : undefined })); }
      for (const [id, C] of Object.entries(D.chapters || {})) out.chapters[pre + id] = Object.assign({ block: B.id }, C);
      for (const s of D.signs || []) { const [X, Y] = T(s.x, s.y); out.signs.push({ x: X, y: Y, to: s.to.filter(id => !(B.drop || []).includes(id)).map(id => pre + id) }); }
      const post = T(D.post[0], D.post[1]), guard = T(D.guard[0], D.guard[1]);
      out.posts.push({ block: B.id, mission: B.mission, x: post[0], y: post[1], guard: [guard[0], guard[1], D.guard[2] + m.a], dest: pre + D.dest });
      const st = ln(D.start);
      out.blocks.push({ id: B.id, mission: B.mission, box: m.box, start: st, date: D.date, region: D.region, hours: D.hours, first: pre + Object.keys(D.chapters || {})[0] });
      out.regions.push({ box: m.box, bocage: !!D.bocage, crops: D.crops, region: D.region });
      taken.push(m.box);
    }
    // the country between: towns (a street, a church, walls for a fortress), the coast, rivers, woods, hills
    const free = (x, y, m = 6) => !taken.some(b => inBox(b, x, y, m));
    for (const t of TOWNS) {
      // a town (visual audit, 3 December 2026): the high street, longer than before, two back streets of houses behind
      // its rows, the church on one side and the market square on the other, with its stalls, carts and barrels
      const c = Math.cos(t.h), s = Math.sin(t.h), L0 = t.len * 1.5, a = [t.x - c * L0 / 2, t.y - s * L0 / 2], b = [t.x + c * L0 / 2, t.y + s * L0 / 2];
      out.streets.push({ pts: [a, b] }); out.narrows.push({ pts: [a, b], hw: 6.5, say: (/^[aeiouhyàèéíòóú]/i.test(t.name) ? 'El carrer d\'' : 'El carrer de ') + t.name + ' és estret. El capità manarà «Serrez vos rangs», i hi passarem amb les files serrades.' });
      // in a fortress the high street stops short of the rampart (fortify3d.js puts the gates where the high roads cross it)
      if (t.fort) { const e = Math.min(L0 / 2, t.fort - 5); out.roads.push({ kind: 'main', look: 'high', town: t.id, pts: [[t.x - c * e, t.y - s * e], [t.x + c * e, t.y + s * e]] }); }
      else out.roads.push({ kind: 'main', look: 'high', town: t.id, pts: [[a[0] - c * 20, a[1] - s * 20], a, b, [b[0] + c * 20, b[1] + s * 20]] });
      for (const side of [-1, 1]) { const L1 = t.len * (side < 0 ? 0.9 : 1.1), o = 19 * side, mx = t.x - s * o, my = t.y + c * o;
        out.streets.push({ pts: [[mx - c * L1 / 2, my - s * L1 / 2], [mx + c * L1 / 2, my + s * L1 / 2]], back: true }); }
      out.houses.push([t.x - s * 13, t.y + c * 13, 4, 9, 'church', t.h + P / 2]);
      const qx = t.x + s * 12, qy = t.y - c * 12; out.squares.push({ x: qx, y: qy, r: 9.5 });
      const SQ = [['stall', 0, -5, 0], ['stall', 4.5, -2, 0.9], ['stall', -4.6, -1.5, -0.9], ['cart', 5.5, 4, 0.4], ['barrels', -5.5, 3.5, 0.2], ['crates', -2.5, 5.5, 0.6], ['hay', 2, 6, 1.2], ['sack', 0.8, -3.2, 0]];
      for (const [k, u, v, r] of SQ) out.props.push([k, qx + c * u - s * v, qy + s * u + c * v, t.h + r, 1.2]);
      if (t.fort) out.forts.push({ x: t.x, y: t.y, r: t.fort, gate: 8, rot: t.h, gates2: true, style: t.works });
      out.places.push({ id: t.id, name: t.name, x: t.x, y: t.y, r: (t.fort || 26) + 8, k: 'town', ly: t.y - 18, lx: t.x });
    }
    out.waters.push({ pts: SEA.slice(), sea: true, width: 0 });
    for (const R of RIVERS) out.waters.push({ pts: meander(R.pts, R.width), width: R.width, name: R.name });
    for (const [cx, cy, rx, ry, k] of WOODS) if (free(cx, cy, 10)) out.woods.push([cx, cy, rx, ry, k || '']);
    const riverD = (x, y) => { let d = 1e9; for (const w of out.waters) if (!w.sea) for (let i = 1; i < w.pts.length; i++) { const a = w.pts[i - 1], b = w.pts[i], dx = b[0] - a[0], dy = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); d = Math.min(d, Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k)); } return d; };
    for (const h of HILLS) if (free(h[0], h[1]) && riverD(h[0], h[1]) > h[2] + 25 && !TOWNS.some(t => Math.hypot(t.x - h[0], t.y - h[1]) < h[2] + 40)) out.hills.push(h);
    for (const Pm of MARSH) out.marsh.push(Pm);
    const wetKeep = (x, y) => Math.max(0, Math.min(1, (riverD(x, y) - 14) / 22));
    ROADS.forEach((r, i) => { const tk = townKeep(35, 60); out.roads.push({ kind: 'main', look: LOOKS[i] || 'road', pts: wander(r.map(p => p.slice()), 0.7 + i * 1.37, LOOKS[i], (x, y) => tk(x, y) * wetKeep(x, y)) }); });
    // each high road's end goes on to the nearest end of a block's road within 60 m (so the ways meet)
    // (v4: only to the blocks' main roads: Tournai's street and a lane were pulled onto the end of Wervicq's footpath to
    // its windmill, and made a T junction under the mill)
    const ends = []; for (const r of out.roads) if (r.block && r.kind === 'main') { ends.push(r.pts[0], r.pts[r.pts.length - 1]); }
    for (const r of out.roads) if (!r.block) for (const end of [0, 1]) {
      const k = end ? r.pts.length - 1 : 0, p = r.pts[k]; let best = null, bd = 60;   // (the last index is read after the first end has grown)
      for (const e of ends) { const d = Math.hypot(e[0] - p[0], e[1] - p[1]); if (d < bd) { bd = d; best = e; } }
      // (14 December 2026) an end that already lies within 15 m of a block's main road meets it there, at the nearest
      // point of its line, and is not carried along beside it to that road's far end: the lane east of the Wervicq block
      // ran 55 m parallel to the block's road, 8 m from it, to reach its end at (2100, 448)
      const side = nearMainLine(out.roads, p, 15); if (best && side && side.d + 1 < bd) { best = side.q; bd = side.d; }
      if (best && bd > 1) {
        if (k === 0) r.pts.unshift(best.slice()); else r.pts.push(best.slice());
        // no hook: the points next to the new end that the way would turn back through (more than 100 degrees), or that lie within 15 m of it, go
        const back = (a, b, c) => { const ux = b[0] - a[0], uy = b[1] - a[1], vx = c[0] - b[0], vy = c[1] - b[1]; return (ux * vx + uy * vy) / ((Math.hypot(ux, uy) * Math.hypot(vx, vy)) || 1) < -0.17; };
        for (let n = 0; n < 6 && r.pts.length > 3; n++) { const Q = r.pts, i = k === 0 ? 1 : Q.length - 2; if (!back(Q[i - 1], Q[i], Q[i + 1]) && !(Math.hypot(Q[i][0] - Q[k === 0 ? 0 : Q.length - 1][0], Q[i][1] - Q[k === 0 ? 0 : Q.length - 1][1]) < 15)) break; Q.splice(i, 1); }
        // (14 December 2026) the corner where the way turns onto its new end is rounded in the data, to the drawing's own
        // smallest radius for its look: the drawing (roads3d.js relax) eased it while the column walked the sharp corner,
        // 2 to 4 m off the drawn road (Louvain east, west of Wervicq, east of the Wervicq block)
        r.pts = fillet(r.pts, k === 0 ? 1 : r.pts.length - 2, 1.3 * (RMIN[r.look] || 15));
      }
    }
    forestRoads(out, riverD);                                                  // the roads through the great forests (before the byways, which keep off them and branch from them)
    naturalWays(out, taken, riverD);
    byways(out, taken, riverD);
    continueRivers(out, taken);
    forestTracks(out, taken, riverD);                                        // vegetation v4: the tracks through the forests (after the rivers, which they must not run along)
    countryside(out, taken, riverD);
    roadsV4(out, taken);                                                       // (roads v4: the ways fitted to the land, the roadside)
    // the start: the first block's start (world.js moves the company to its own place)
    out.start = out.blocks[0].start;
    out.post = [out.posts[0].x, out.posts[0].y]; out.guard = out.posts[0].guard; out.dest = out.posts[0].dest;
    return out;
  }

  // ---- the ways made natural (owner, 4 December 2026: "more kinds of roads, roads that look more like roads") ----
  // The walks' own roads become 'road' (their main road: a plain country road) and 'path' (footpaths) in the drawing,
  // and wind a little more, except near what stands by them (houses, mills, posts, camps, props, crossings, the ends of
  // other ways) and near the waters, so that nothing of the walks moves off its way and the fords stay where they were.
  const segDist = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k); };
  const sstep = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  function naturalWays(out, taken, riverD) {
    const A = [];
    for (const h of out.houses) A.push([h[0], h[1]]);
    for (const q of [].concat(out.mills, out.pois, out.posts, out.camps, out.signs)) if (q && q.x != null) A.push([q.x, q.y]);
    for (const q of [].concat(out.fires, out.civils, out.tentList)) A.push([q[0], q[1]]);
    for (const q of out.props) A.push([q[1], q[2]]);
    for (const r of out.roads) A.push(r.pts[0], r.pts[r.pts.length - 1]);
    const G = new Map(), C = 32, gk = (i, j) => i * 4096 + j;
    for (const a of A) { const k = gk(Math.floor(a[0] / C), Math.floor(a[1] / C)); let l = G.get(k); if (!l) G.set(k, l = []); l.push(a); }
    const near = (x, y) => { let d = 1e9; const i0 = Math.floor(x / C), j0 = Math.floor(y / C); for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) for (const a of G.get(gk(i, j)) || []) { const e = Math.hypot(a[0] - x, a[1] - y); if (e > 0.01) d = Math.min(d, e); } return d; };
    let n = 0;
    for (const r of out.roads) {
      if (!r.block) continue;
      r.look = r.kind === 'main' ? 'road' : r.kind;
      const keep = (x, y) => sstep((near(x, y) - 6) / 18) * sstep((riverD(x, y) - 12) / 20);
      r.pts = r.look === 'path' ? wander(r.pts, 3.1 + n * 0.77, 'path', keep, 12, 0.8) : wander(r.pts, 1.9 + n * 0.53, 'road', keep, 25, 0.3);
      n++;
    }
  }

  // ---- the byways: tracks into the woods and out to the fields, footpaths from the towns (owner, 4 December 2026) ----
  // Made here, deterministically, as data (kind 'track' or 'path'): the column may walk them and the road assistance
  // follows them. None crosses a water (no new ford or bridge), enters a walk's block or a town, or runs near another
  // way; each leaves its road at an angle and winds (a walker that turns a little at each step).
  function byways(out, taken, riverD) {
    const inBlock = (x, y, m) => taken.some(b => inBox(b, x, y, m));
    const townD = (x, y) => Math.min(...TOWNS.map(t => Math.hypot(t.x - x, t.y - y) - (t.fort || t.len * 0.6)));
    const inSea = (x, y) => { let c = false; for (let i = 0, j = SEA.length - 1; i < SEA.length; j = i++) { const a = SEA[i], b = SEA[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
    const roadD = (x, y, skip) => { let d = 1e9; for (const r of out.roads) { if (r === skip) continue; const Q = r.pts; for (let i = 1; i < Q.length; i++) { const a = Q[i - 1], b = Q[i]; if (Math.max(a[0], b[0]) < x - 20 || Math.min(a[0], b[0]) > x + 20 || Math.max(a[1], b[1]) < y - 20 || Math.min(a[1], b[1]) > y + 20) continue; d = Math.min(d, segDist(x, y, a, b)); } } return d; };
    const houseD = (x, y) => { let d = 1e9; for (const h of out.houses) d = Math.min(d, Math.hypot(h[0] - x, h[1] - y)); return d; };
    const woodAt = (x, y, m = 0) => out.woods.find(([cx, cy, rx, ry]) => ((x - cx) / (rx + m)) ** 2 + ((y - cy) / (ry + m)) ** 2 < 1);
    const wrap = a => { while (a > P) a -= 2 * P; while (a < -P) a += 2 * P; return a; };
    let seed = 0;
    // a walker from p0 heading h0, `len` metres at most, turning towards goal (if any) and wandering a little
    function walk(p0, h0, len, goal, turn, sd) {
      const pts = [p0.slice()]; let h = h0, x = p0[0], y = p0[1];
      for (let s = 4; s <= len; s += 4) {
        if (goal) h += Math.max(-turn, Math.min(turn, wrap(Math.atan2(goal[1] - y, goal[0] - x) - h) * 0.35));
        h += (hash(sd, s) - 0.5) * turn * 1.2;
        x += Math.cos(h) * 4; y += Math.sin(h) * 4; pts.push([x, y]);
        if (goal && Math.hypot(goal[0] - x, goal[1] - y) < 4) break;
      }
      return pts.length < 3 ? pts : wander(pts, (sd % 97) * 0.13 + 0.3, turn > 0.12 ? 'path' : 'track', () => 1, 10, 0.7);   // and the small wobbles
    }
    // a way is kept if it stays clear of everything; `from` is the road it leaves (its first metres may be near it)
    function fits(pts, from, toWood) {
      if (pts.length < 6) return false;
      for (let i = 1; i < pts.length; i++) {
        const [x, y] = pts[i];
        if (x < 12 || y < 12 || x > W - 12 || y > H - 12 || inSea(x, y) || inBlock(x, y, -20) || riverD(x, y) < 10 || townD(x, y) < 14 || houseD(x, y) < 9) return false;
        const d = roadD(x, y, from); if (d < 10) return false;
        if (i * 4 > 16 && roadD(x, y, null) < 9) return false;              // it does not run along its own road
        if (!toWood && woodAt(x, y, 4)) return false;
      }
      return true;
    }
    const add = (pts, kind, from) => { out.roads.push({ kind, look: kind, pts: pts.map(p => [+p[0].toFixed(2), +p[1].toFixed(2)]), byway: true }); };
    // the roads the byways leave: the country's own (not the towns' streets, not the walks' roads)
    const base = out.roads.filter(r => !r.block && !r.town && !r.byway);
    const along = (r, step, f) => { let s = 0, next = step * (0.3 + hash(++seed, 1) * 0.7); for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); while (next <= s + L) { const k = (next - s) / L; f([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], Math.atan2(b[1] - a[1], b[0] - a[0])); next += step * (0.7 + hash(seed, next) * 0.6); } s += L; } };
    // 1. a track to each wood near a road
    out.woods.forEach(([cx, cy, rx, ry], wi) => {
      if (inBlock(cx, cy, 0) || hash(wi, 41) > 0.8) return;
      let best = null;
      for (const r of base) for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], dx = b[0] - a[0], dy = b[1] - a[1], k = Math.max(0, Math.min(1, ((cx - a[0]) * dx + (cy - a[1]) * dy) / (dx * dx + dy * dy || 1))), q = [a[0] + dx * k, a[1] + dy * k], d = Math.hypot(q[0] - cx, q[1] - cy); if (!best || d < best.d) best = { d, q, r }; }
      if (!best) return; const edge = best.d - (rx + ry) / 2; if (edge < 14 || edge > 190) return;
      const ux = (cx - best.q[0]) / best.d, uy = (cy - best.q[1]) / best.d, goal = [cx - ux * (rx + ry) * 0.3, cy - uy * (rx + ry) * 0.3];
      for (const dv of [0, 0.5, -0.5]) {
        const pts = walk(best.q, Math.atan2(uy, ux) + (hash(wi, 42) - 0.5) * 0.9 + dv, edge + (rx + ry) * 0.3 + 40, goal, 0.11, wi * 13 + 5);
        if (fits(pts, best.r, true)) { add(pts, 'track', best.r); break; }
      }
    });
    // 2. field tracks off the roads, at an angle, now and then to a wood
    for (const r of base) along(r, 240, (p, h) => {
      if (hash(seed, p[0]) > 0.7 || townD(p[0], p[1]) < 60) return;
      const s0 = hash(seed, p[1]) < 0.5 ? -1 : 1;
      for (const [side, kl] of [[s0, 1], [-s0, 1], [s0, 0.6], [-s0, 0.6]]) {
        const a = h + side * (0.95 + hash(seed, 7) * 0.5), len = (70 + hash(seed, 8) * 100) * kl;
        const far = [p[0] + Math.cos(a + side * (hash(seed, 9) - 0.3) * 0.8) * len, p[1] + Math.sin(a + side * (hash(seed, 9) - 0.3) * 0.8) * len];
        const pts = walk(p, a, len, far, 0.09, Math.round(p[0] * 3 + p[1]));
        if (fits(pts, r, false)) { add(pts, 'track', r); break; }
      }
    });
    // 3. footpaths from the edge of each town across the fields, to a wood or down to the water
    TOWNS.forEach((t, ti) => {
      for (let k = 0; k < 3; k++) {
        if (hash(ti, 60 + k) > 0.75) continue;
        const a0 = hash(ti, 70 + k) * 2 * P, R0 = (t.fort || t.len * 0.6) + 30;
        let best = null;
        for (const r of base) for (const q of r.pts) { const d = Math.abs(Math.hypot(q[0] - t.x, q[1] - t.y) - R0); const ang = Math.abs(wrap(Math.atan2(q[1] - t.y, q[0] - t.x) - a0)); if (ang < 1.2 && (!best || d + ang * 20 < best.e)) best = { e: d + ang * 20, q, r }; }
        if (!best) continue;
        const ox = best.q[0] - t.x, oy = best.q[1] - t.y, h = Math.atan2(oy, ox) + (hash(ti, 80 + k) < 0.5 ? -1 : 1) * 0.6, len = 110 + hash(ti, 90 + k) * 120;
        let goal = [best.q[0] + Math.cos(h) * len, best.q[1] + Math.sin(h) * len];
        for (const [cx, cy, rx, ry] of out.woods) { const d = Math.hypot(cx - best.q[0], cy - best.q[1]) - (rx + ry) / 2; if (d > 30 && d < 240 && Math.cos(Math.atan2(cy - best.q[1], cx - best.q[0]) - h) > 0.5) { goal = [cx - (cx - best.q[0]) / Math.hypot(cx - best.q[0], cy - best.q[1]) * (rx + ry) * 0.45, cy - (cy - best.q[1]) / Math.hypot(cx - best.q[0], cy - best.q[1]) * (rx + ry) * 0.45]; break; } }
        const pts = walk(best.q, h, len + 60, goal, 0.16, ti * 31 + k * 7);
        if (fits(pts, best.r, true)) add(pts, 'path', best.r);
      }
    });
  }

  // ---- the forest tracks (vegetation v4, 9 December 2026; owner: "the company must be able to march through forests") ----
  // This block belongs to the vegetation work (docs/ART_DIRECTION_V4.md; .claude/skills/lowpoly-vegetation/SKILL.md);
  // the byways above are the roads' own. A track crosses each of the large woods of FOREST_WAYS from edge to edge along
  // its length, and goes on at each end to the nearest way within reach (or fades out in the field). It is data like any
  // other way (kind and look 'track', so the column walks it with DRILL.roadPath, the road assistance follows it, and
  // genOpen keeps the wood clear 4.2 m each side of it and gives it a ford at a water); `forest: true` lets forest3d.js
  // dress it (a sunken way between earth banks, roots, ferns, fallen logs). Two woods also get a brook across their
  // track, from a spring to a pond, crossed by a log footbridge (`footbridge: true`: forest3d.js draws it; genOpen
  // keeps the crossing free and lays no ford stones there).
  const FOREST_WAYS = [   // [wood centre x, y] as in WOODS, the turn of the way off the wood's long axis (rad), its offset across (share of the short radius), a brook?
    [900, 1300, -0.12, 0.2, true]
  ];
  // The forest roads (owner, 23 December 2026): the ways of the great forests, each between two places a column would
  // march between, so that the forests lie on its way and not beside it. [points, brooks as shares of the length]; an
  // end within 70 m of another way is set on it. In the drawing they are tracks (forest3d.js's sunken way where they run
  // under the trees); their kind is 'main', so that they cross a river by a bridge.
  const FOREST_ROADS = [
    { name: 'mormal', pts: [[806, 838], [730, 858], [640, 872], [560, 858], [480, 880], [400, 896], [318, 962], [262, 1044], [205, 1098]], brook: 0.36 },   // the Lille road, Mormal, Nieppe
    { name: 'nieppe', pts: [[205, 1098], [172, 1160], [196, 1240], [280, 1318], [370, 1372], [470, 1384], [560, 1402], [636, 1408], [716, 1386], [782, 1322], [838, 1252]] },   // Nieppe, Le Nouvion, Avesnes
    { name: 'rides', pts: [[480, 880], [462, 960], [478, 1060], [508, 1170], [560, 1270], [604, 1336], [600, 1405]] },                                       // Mormal to Le Nouvion
    { name: 'rocroi', pts: [[636, 1408], [700, 1478], [790, 1556], [900, 1560], [1010, 1556], [1120, 1590], [1240, 1572], [1340, 1604], [1440, 1590], [1540, 1622], [1620, 1586], [1680, 1551]], brook: 0.72 },   // Le Nouvion, over the Escaut, Rocroi, Bouillon's road
    { name: 'chimay', pts: [[1340, 1604], [1322, 1530], [1268, 1452], [1230, 1370], [1216, 1290], [1206, 1190], [1214, 1090], [1236, 992]] },                           // Rocroi north to the Sambre
    { name: 'croix-scaille', pts: [[1704, 1376], [1762, 1352], [1828, 1346], [1884, 1318], [1930, 1304]] },                                                  // the end of Marceau's road to the road from Givet to Bouillon
    { name: 'marlagne', pts: [[1868, 1108], [1914, 1098], [1960, 1116], [2010, 1108], [2062, 1114]] },                                                       // the camp of the 9e to the Namur road
    { name: 'soignes', pts: [[1648, 352], [1616, 404], [1584, 452], [1548, 500], [1470, 540], [1376, 520]] }                                                 // Tirlemont's road to the road from Mons to Brussels
  ];
  function forestRoads(out, riverD) {
    const snap = (p, reach = 70) => { let b = null; for (const r of out.roads) { if (r.town) continue; const Q = r.pts; for (let i = 1; i < Q.length; i++) { const a = Q[i - 1], c = Q[i], dx = c[0] - a[0], dy = c[1] - a[1], k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))), q = [a[0] + dx * k, a[1] + dy * k], d = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (d < reach && (!b || d < b.d)) b = { d, q }; } } return b ? b.q : p; };
    FOREST_ROADS.forEach((F, n) => {
      const P0 = F.pts.map(p => p.slice()); P0[0] = snap(P0[0]); P0[P0.length - 1] = snap(P0[P0.length - 1]);
      // the corners cut twice (Chaikin), then the bends and wobbles of a track; held near the rivers, so that a bridge crosses straight
      let Q = P0; for (let k = 0; k < 2; k++) { const N = [Q[0]]; for (let i = 0; i < Q.length - 1; i++) { const a = Q[i], b = Q[i + 1]; N.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } N.push(Q[Q.length - 1]); Q = N; }
      const pts = wander(Q, 2.7 + n * 1.63, 'track', (x, y) => sstep((riverD(x, y) - 10) / 20), 24, 0.95).map(p => [+p[0].toFixed(2), +p[1].toFixed(2)]);
      out.roads.push({ kind: 'main', look: 'track', pts, forest: true, wood: F.name });
      if (F.brook == null) return;
      // the brook: from a spring in the forest, across the road, to a pond on the other side
      const j = Math.round(pts.length * F.brook), m = pts[j], dx = pts[j + 1][0] - pts[j - 1][0], dy = pts[j + 1][1] - pts[j - 1][1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, bp = [];
      for (let s = -44; s <= 50; s += 6) bp.push([m[0] - uy * s + ux * Math.sin(s / 9) * 2.5, m[1] + ux * s + uy * Math.sin(s / 9) * 2.5]);
      const B = bend(bp, 1.6, [[7, 1, n], [3, 0.4, n * 2]], () => 1, 3, 8).map(p => [+p[0].toFixed(2), +p[1].toFixed(2)]);
      out.waters.push({ pts: B, width: 1.6, forest: true });
      for (const [e, r0] of [[0, 2.6], [B.length - 1, 4.2]]) { const c = B[e], pond = []; for (let i = 0; i < 12; i++) { const t = i / 12 * 2 * P, k = 0.82 + hash(n * 13 + i + e) * 0.3; pond.push([+(c[0] + Math.cos(t) * r0 * k).toFixed(2), +(c[1] + Math.sin(t) * r0 * k).toFixed(2)]); }
        out.waters.push({ pts: pond, sea: true, width: 0, spring: true }); }
    });
  }
  function forestTracks(out, taken, riverD) {
    const inBlock = (x, y, m) => taken.some(b => inBox(b, x, y, m));
    const townD = (x, y) => Math.min(...TOWNS.map(t => Math.hypot(t.x - x, t.y - y) - (t.fort || t.len * 0.6)));
    const houseD = (x, y) => { let d = 1e9; for (const h of out.houses) d = Math.min(d, Math.hypot(h[0] - x, h[1] - y)); return d; };
    const wetD = (x, y) => { let d = 1e9; for (const w of out.waters) { if (w.sea) continue; for (let i = 1; i < w.pts.length; i++) d = Math.min(d, segDist(x, y, w.pts[i - 1], w.pts[i]) - w.width / 2); } return d; };
    const roadNear = (x, y, reach) => { let best = null; for (const r of out.roads) { if (r.town) continue; const Q = r.pts; for (let i = 1; i < Q.length; i++) { const a = Q[i - 1], b = Q[i];
      if (Math.max(a[0], b[0]) < x - reach || Math.min(a[0], b[0]) > x + reach || Math.max(a[1], b[1]) < y - reach || Math.min(a[1], b[1]) > y + reach) continue;
      const dx = b[0] - a[0], dy = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))), q = [a[0] + dx * k, a[1] + dy * k], d = Math.hypot(q[0] - x, q[1] - y);
      if (d < reach && (!best || d < best.d)) best = { d, q, r }; } } return best; };
    const bad = (x, y) => x < 12 || y < 12 || x > W - 12 || y > H - 12 || inBlock(x, y, -10) || townD(x, y) < 16 || houseD(x, y) < 10 || riverD(x, y) < 9;
    FOREST_WAYS.forEach(([wx, wy, turn, off, brook], n) => {
      const wd = out.woods.find(w => Math.hypot(w[0] - wx, w[1] - wy) < 1); if (!wd) return;
      const [cx, cy, rx, ry] = wd, long = rx >= ry, A = (long ? 0 : P / 2) + turn, ux = Math.cos(A), uy = Math.sin(A), R1 = long ? rx : ry, R2 = long ? ry : rx;
      const ox = cx - uy * off * R2, oy = cy + ux * off * R2;
      // through the wood and 30 m beyond each edge, then on to a way within 150 m of each end
      let pts = []; for (let s = -R1 * 1.12 - 30; s <= R1 * 1.12 + 30; s += 8) pts.push([ox + ux * s, oy + uy * s]);
      const ends = [];
      for (const e of [0, 1]) {
        const p = e ? pts[pts.length - 1] : pts[0], dir = e ? 1 : -1, hit = roadNear(p[0] + ux * dir * 40, p[1] + uy * dir * 40, 150);
        if (!hit || hit.d > 150) continue;
        const lnk = []; const q = hit.q, L = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.max(1, Math.round(L / 8));
        for (let i = 1; i <= k; i++) lnk.push([p[0] + (q[0] - p[0]) * i / k, p[1] + (q[1] - p[1]) * i / k]);
        ends[e] = lnk;
      }
      if (ends[0]) pts = ends[0].reverse().concat(pts); if (ends[1]) pts = pts.concat(ends[1]);
      const keep = (x, y) => sstep((Math.hypot(x - pts[0][0], y - pts[0][1]) - 6) / 20) * sstep((Math.hypot(x - pts[pts.length - 1][0], y - pts[pts.length - 1][1]) - 6) / 20);
      pts = wander(pts, 5.3 + n * 1.91, 'track', keep, 20, 0.9).map(p => [+p[0].toFixed(2), +p[1].toFixed(2)]);
      // clear of everything but its own ends (where it joins a way); a way the track runs along is not crossed: it ends short
      const own = (x, y) => Math.min(Math.hypot(x - pts[0][0], y - pts[0][1]), Math.hypot(x - pts[pts.length - 1][0], y - pts[pts.length - 1][1])) < 18;
      // kept from the wood's middle outwards up to the first point that is not clear: the track then ends there in the field
      const ok = (x, y) => !bad(x, y) && (own(x, y) || (!roadNear(x, y, 7) && wetD(x, y) >= 6));
      let m = 0; for (let i = 1; i < pts.length; i++) if (Math.hypot(pts[i][0] - ox, pts[i][1] - oy) < Math.hypot(pts[m][0] - ox, pts[m][1] - oy)) m = i;
      let a = m, b = m;
      if (ok(pts[m][0], pts[m][1])) { while (a > 0 && ok(pts[a - 1][0], pts[a - 1][1])) a--; while (b < pts.length - 1 && ok(pts[b + 1][0], pts[b + 1][1])) b++; }
      pts = pts.slice(a, b + 1);
      let span = 0; for (let i = 1; i < pts.length; i++) span += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      if (pts.length < 8 || span < R1 * 1.5) { (out.forestSkipped || (out.forestSkipped = [])).push(n); return; }
      out.roads.push({ kind: 'track', look: 'track', pts, byway: true, forest: true });
      if (!brook) return;
      // the brook: from a spring in the wood on one side of the track, across it, to a pond on the other side, 40 to 70 m
      const mid = pts[Math.floor(pts.length * (n % 2 ? 0.38 : 0.6))], j = pts.indexOf(mid), nx = -(pts[j + 1][1] - pts[j - 1][1]), ny = pts[j + 1][0] - pts[j - 1][0], nl = Math.hypot(nx, ny);
      const vx = nx / nl, vy = ny / nl, bp = [];
      for (let s = -R2 * 0.7; s <= R2 * 0.7 + 26; s += 6) bp.push([mid[0] + vx * s + ux * Math.sin(s / 9) * 2.5, mid[1] + vy * s + uy * Math.sin(s / 9) * 2.5]);
      if (bp.some(([x, y]) => bad(x, y) || (Math.hypot(x - mid[0], y - mid[1]) > 8 && roadNear(x, y, 8)))) return;
      const pts2 = bend(bp, 1.6, [[7, 1, n], [3, 0.4, n * 2]], () => 1, 3, 8).map(p => [+p[0].toFixed(2), +p[1].toFixed(2)]);
      out.waters.push({ pts: pts2, width: 1.6, footbridge: true, forest: true });
      for (const [e, r0] of [[0, 2.6], [pts2.length - 1, 4.2]]) { const c = pts2[e], pond = []; for (let i = 0; i < 12; i++) { const t = i / 12 * 2 * P, k = 0.82 + hash(n * 13 + i + e) * 0.3; pond.push([+(c[0] + Math.cos(t) * r0 * k).toFixed(2), +(c[1] + Math.sin(t) * r0 * k).toFixed(2)]); }
        out.waters.push({ pts: pond, sea: true, width: 0, spring: true }); }
    });
  }

  // ---- the walks' own rivers go on beyond their blocks (owner, 3 December 2026: "no pot ser que comencin i acabin") ----
  // A walk's river ran from one edge of its block to the other. Each end now goes on across the country: to the nearest
  // world river within 520 m, in a curve, or else, narrowing to a brook, to the spring pond it rises from.
  function continueRivers(out, taken) {
    const big = out.waters.filter(w => w.name), boxOf = id => (out.blocks.find(b => b.id === id) || {}).box;
    const nearBig = (x, y) => { let best = null; for (const w of big) for (const p of w.pts) { const d = Math.hypot(p[0] - x, p[1] - y); if (!best || d < best.d) best = { d, p }; } return best; };
    const bad = (x, y, own) => x < -40 || y < -40 || x > W + 40 || y > H + 40 || taken.some(b => b !== own && inBox(b, x, y, 6)) || TOWNS.some(t => Math.hypot(t.x - x, t.y - y) < (t.fort || 26) + 14);
    let seed = 0;
    for (const w of out.waters.slice()) {
      if (!w.block || w.canal || !w.pts || w.pts.length < 2) continue;
      const own = boxOf(w.block);
      for (const end of [0, 1]) {
        const Q = w.pts, p = end ? Q[Q.length - 1] : Q[0], q = end ? Q[Q.length - 2] : Q[1];
        if (p[0] < 0 || p[1] < 0 || p[0] > W || p[1] > H) continue;            // it leaves the world there
        if (out.waters.some(o => o !== w && !o.sea && o.pts.some(z => Math.hypot(z[0] - p[0], z[1] - p[1]) < 12))) continue;   // it meets another water
        let dx = p[0] - q[0], dy = p[1] - q[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; seed++;
        const R = nearBig(p[0], p[1]);
        if (R && R.d < 520) {                                                  // a curve down to the river
          const c = [p[0] + dx * R.d * 0.5, p[1] + dy * R.d * 0.5], n = Math.max(8, Math.round(R.d / 16)), path = [];
          for (let k = 0; k <= n; k++) { const t = k / n, u = 1 - t; path.push([u * u * p[0] + 2 * u * t * c[0] + t * t * R.p[0], u * u * p[1] + 2 * u * t * c[1] + t * t * R.p[1]]); }
          const pts = bend(path, 0.9 * w.width + 5, [[47, 1, seed], [21, 0.5, seed * 1.9]], () => 1);
          if (!pts.slice(2).some(([x, y]) => bad(x, y, own))) { out.waters.push({ pts, width: w.width, flows: w.block }); continue; }
        }
        // a brook up to its spring: three stretches, each narrower, wandering a little, and a pond
        let a = p, ang = Math.atan2(dy, dx), wd = w.width;
        for (let st = 0; st < 3; st++) {
          const pts = [a.slice()]; wd = Math.max(1.3, wd * 0.62);
          let stop = false;
          for (let k = 1; k <= 4; k++) {
            ang += (hash(seed * 7 + st * 3 + k) - 0.5) * 0.7; const b = [a[0] + Math.cos(ang) * 16, a[1] + Math.sin(ang) * 16];
            if (bad(b[0], b[1], own)) { stop = true; break; }
            pts.push(b); a = b;
          }
          if (pts.length > 1) out.waters.push({ pts: bend(pts, 2, [[11, 1, seed + st]], () => 1), width: wd, flows: w.block });
          if (stop) break;
        }
        const r = 4.5 + hash(seed, 3) * 3, pond = []; for (let i = 0; i < 12; i++) { const t = i / 12 * 2 * P, k = 0.8 + hash(seed * 13 + i) * 0.35; pond.push([a[0] + Math.cos(ang) * r * 0.7 + Math.cos(t) * r * k, a[1] + Math.sin(ang) * r * 0.7 + Math.sin(t) * r * k]); }
        out.waters.push({ pts: pond, sea: true, width: 0, spring: true });
      }
    }
  }

  // ---- the country between the walks (owner, 3 December 2026: "afegeix valles i murs als camins, pedres i relleu") ----
  // - Fences and dry-stone walls along stretches of the high roads, by region: stone walls in the Ardennes and round the
  //   towns' gardens, post-and-rail fences in Flanders and Brabant, the bocage keeps its hedges. They stand 5.5 m from
  //   the road's middle, with gaps, never across a river, another road, a block or a town.
  // - Rolling hills: low and long in Brabant, rounder in the bocage, high in the Ardennes, kept off the rivers and towns.
  // - Rocks: grey boulders on the Ardennes heights, a few at the foot of the walls and in the fields.
  // - The relief (WORLD relief grid, read by web3d.js's ground height): a long swell of the country, the river valleys
  //   sunk two to three metres below the land round them, and the Ardennes a plateau above the plain.
  function countryside(out, taken, riverD) {
    const RG = (x, y) => window.V3D_BIOMES ? V3D_BIOMES.regionOf(BIOMES, out.marsh, x, y) : 'bocage';
    const roadD = (x, y, skip) => { let d = 1e9; for (const r of out.roads) { if (r === skip) continue; const Q = r.pts; for (let i = 1; i < Q.length; i++) { const a = Q[i - 1], b = Q[i]; if (Math.max(a[0], b[0]) < x - 30 || Math.min(a[0], b[0]) > x + 30 || Math.max(a[1], b[1]) < y - 30 || Math.min(a[1], b[1]) > y + 30) continue; const dx = b[0] - a[0], dy = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); d = Math.min(d, Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k)); } } return d; };
    const townD = (x, y) => Math.min(...TOWNS.map(t => Math.hypot(t.x - x, t.y - y) - (t.fort || t.len * 0.6)));
    const inBlock = (x, y, m = 4) => taken.some(b => inBox(b, x, y, m));
    const inWoods = (x, y) => out.woods.some(([cx, cy, rx, ry]) => ((x - cx) / (rx * 1.12 + 2)) ** 2 + ((y - cy) / (ry * 1.12 + 2)) ** 2 < 1);   // (no fence or wall among the trees)
    out.roadWalls = []; out.roadFences = []; out.rocks = [];
    let sd = 0;
    for (const r of out.roads) {
      if (r.block || r.byway || r.pts.length < 3) continue;                   // (no fence or wall along the byways)
      // sample the road every 2 m with its normal
      const S = []; for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = Math.max(1, Math.round(L / 2)); for (let k = 0; k < n; k++) S.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, -(b[1] - a[1]) / L, (b[0] - a[0]) / L]); }
      let i = Math.floor(hash(++sd) * 20);
      while (i < S.length - 6) {
        const [x, y] = S[i], reg = RG(x, y), td = townD(x, y);
        const kind = reg === 'marsh' ? null : td < 120 ? 'wall' : reg === 'ardennes' ? 'wall' : reg === 'flanders' || reg === 'brabant' ? 'fence' : reg === 'bocage' || reg === 'valley' ? (hash(sd, i) < 0.3 ? 'wall' : hash(sd, i) < 0.8 ? 'fence' : null) : null;
        const run = 10 + Math.floor(hash(sd, i + 1) * 22), gap = 12 + Math.floor(hash(sd, i + 2) * (td < 120 ? 12 : 45));
        if (!kind || hash(sd, i + 3) < 0.25) { i += run + gap; continue; }
        const sides = td < 120 || hash(sd, i + 4) < 0.35 ? [-1, 1] : [hash(sd, i + 5) < 0.5 ? -1 : 1];
        for (const sg of sides) {
          let line = [];
          const flush = () => { if (line.length > 4) (kind === 'wall' ? out.roadWalls : out.roadFences).push(line); line = []; };
          for (let k = i; k < Math.min(S.length, i + run); k++) {
            const [sx, sy, nx, ny] = S[k], px = sx + nx * 5.5 * sg, py = sy + ny * 5.5 * sg;
            const ok = !inWoods(px, py) && !inBlock(px, py) && townD(px, py) > 6 && riverD(px, py) > 9 && roadD(px, py, r) > 6.5;
            if (ok) line.push([+px.toFixed(2), +py.toFixed(2)]); else flush();
          }
          flush();
        }
        i += run + gap;
      }
    }
    // rolling hills
    for (let gx = 60; gx < W - 60; gx += 150) for (let gy = 60; gy < H - 60; gy += 150) {
      const x = gx + (hash(gx, gy) - 0.5) * 110, y = gy + (hash(gy, gx) - 0.5) * 110, reg = RG(x, y);
      if (reg === 'marsh' || reg === 'flanders' && hash(x, 2) < 0.6) continue;
      const big = reg === 'ardennes', r = big ? 70 + hash(x, 3) * 50 : reg === 'brabant' ? 110 + hash(x, 3) * 60 : 70 + hash(x, 3) * 50;
      const h = big ? 7 + hash(y, 4) * 7 : reg === 'brabant' ? 2 + hash(y, 4) * 1.6 : 3 + hash(y, 4) * 2.5;
      if (inBlock(x, y, r * 0.5) || riverD(x, y) < r * 0.75 + 20 || townD(x, y) < r + 30 || roadD(x, y) < 18) continue;
      if (out.hills.some(([hx, hy, hr]) => Math.hypot(hx - x, hy - y) < (hr + r) * 0.7)) continue;
      out.hills.push([Math.round(x), Math.round(y), Math.round(r), +h.toFixed(1)]);
    }
    // rocks: on the Ardennes heights, at the foot of the walls, a few in the fields
    let rk = 0;
    for (const [hx, hy, hr, hh] of out.hills) {
      if (RG(hx, hy) !== 'ardennes' || hh < 5) continue;
      // a crag on the top, as in the concept pictures: a cluster of large grey boulders, smaller ones round it
      const n = 7 + Math.floor(hash(hx, hy) * 8), ca = hash(hx, 5) * 2 * P, cx = hx + Math.cos(ca) * hr * 0.12, cy = hy + Math.sin(ca) * hr * 0.12;
      for (let k = 0; k < n; k++) { const a = hash(hx + k, 7) * 2 * P, d = (k < 4 ? 3 : 6) + hash(hy + k, 8) * hr * (k < 4 ? 0.06 : 0.22), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
        if (roadD(x, y) > 6) out.rocks.push([+x.toFixed(1), +y.toFixed(1), +((k < 4 ? 2.2 : 0.8) + hash(k, rk++) * (k < 4 ? 1.8 : 1.2)).toFixed(2)]); }
    }
    for (const L of out.roadWalls) for (let k = 2; k < L.length; k += 7) if (hash(L[k][0], L[k][1]) < 0.3) out.rocks.push([L[k][0] + (hash(k, 1) - 0.5) * 2, L[k][1] + (hash(k, 2) - 0.5) * 2, +(0.35 + hash(k, 3) * 0.4).toFixed(2)]);
    for (let n = 0; n < 220; n++) {
      const x = hash(n, 11) * W, y = hash(n, 12) * H, reg = RG(x, y);
      if (reg === 'marsh' || inBlock(x, y) || townD(x, y) < 20 || roadD(x, y) < 5 || riverD(x, y) < 6) continue;
      if (reg === 'ardennes' || hash(n, 13) < 0.35) out.rocks.push([+x.toFixed(1), +y.toFixed(1), +(0.5 + hash(n, 14) * (reg === 'ardennes' ? 1.4 : 0.6)).toFixed(2)]);
    }
    // the relief grid, 20 m a cell
    const C = 20, nx = Math.ceil(W / C) + 1, ny = Math.ceil(H / C) + 1, g = new Float32Array(nx * ny), ard = new Float32Array(nx * ny);
    const vD = (x, y) => { let d = 1e9; for (const V of BIOMES.valleys) for (let i = 1; i < V.pts.length; i++) { const a = V.pts[i - 1], b = V.pts[i], dx = b[0] - a[0], dy = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); d = Math.min(d, Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k) / V.hw); } return d; };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) ard[j * nx + i] = RG(i * C, j * C) === 'ardennes' ? 1 : 0;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {               // the plateau, blurred over 120 m
      let t = 0, n = 0; for (let v = -6; v <= 6; v++) for (let u = -6; u <= 6; u++) { const I = i + u, J = j + v; if (I < 0 || J < 0 || I >= nx || J >= ny) continue; t += ard[J * nx + I]; n++; }
      const x = i * C, y = j * C, k = t / n, sm = k * k * (3 - 2 * k);
      const swell = 1.6 * Math.sin(x / 190 + 0.6) * Math.sin(y / 230 + 1.9) + 1.0 * Math.sin((x + 0.6 * y) / 410 + 2.2);
      const vk = Math.max(0, 1 - vD(x, y)), valley = -3 * vk * vk * (3 - 2 * vk);
      const r0 = riverD(x, y), riv = r0 < 90 ? -1.4 * (1 - r0 / 90) : 0;
      let h = swell + 3.5 * sm + valley + riv;
      if (inBlock(x, y, 30)) h *= 0.35;                                       // the walks' ground stays nearly as it was
      g[j * nx + i] = +h.toFixed(2);
    }
    out.relief = { c: C, nx, ny, g };
  }

  // ---- roads v4 (owner, 9 December 2026; .claude/skills/lowpoly-roads/SKILL.md) ----
  // 1. The country's lesser ways (roads, lanes, tracks and footpaths; not the chaussées, which ran straight up the hills,
  //    nor the walks' own roads or the towns' streets) are fitted to the land: each point may move sideways (up to 12-18
  //    m), and the line that costs least is kept (Viterbi over the sideways offsets): a grade above 3.5 % costs much, a
  //    turn and the distance from the old line a little. A way therefore climbs a hill in bends along its flank instead
  //    of straight up it, and stays where it was on the flat. Nothing moves near its ends, a town, a water, a block or
  //    another way (so junctions, bridges and fords stay), nor onto a house, a water or another way. The heights are the
  //    ones web3d.js draws (the hills and the relief grid, without the small swell); the fences and walls along a moved
  //    way move with it, and the rocks it now runs over go.
  //    (On the relief of 9 December 2026 no way is moved: the grades stay under 9.2 % and the hills are too broad for
  //    12-18 m to help. It is kept for steeper relief; `out.roadFit` reports what it did.)
  // 2. The roadside: at the junctions a fingerpost, a wayside cross, now and then a chapel or a trough; along the lanes
  //    and roads a wayside cross or a chapel at long intervals; a toll barrier with its hut on each high road at the
  //    edge of a town. They are props of the data (country.js draws them, roads3d.js adds the new kinds), so the walking
  //    grid marks them and the men step round them.
  // 3. A windmill is kept clear of the ways (one stood on a junction near Wervicq).
  function roadsV4(out, taken) {
    const HW = { high: 2.6, road: 2.0, lane: 1.5, track: 1.2, path: 0.5 }, lookOf = r => r.look || (r.kind === 'main' ? 'road' : r.kind);
    const inBlock = (x, y, m) => taken.some(b => inBox(b, x, y, m));
    const sst = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
    // grids of segments (16 m cells): the waters, the ways
    const segGrid = (lists, C = 16) => { const G = new Map(); lists.forEach(([P, w, tag]) => { for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], m = w + 1;
        for (let gx = Math.floor((Math.min(a[0], b[0]) - m) / C); gx <= Math.floor((Math.max(a[0], b[0]) + m) / C); gx++) for (let gy = Math.floor((Math.min(a[1], b[1]) - m) / C); gy <= Math.floor((Math.max(a[1], b[1]) + m) / C); gy++) {
          const k = gx * 4096 + gy; let l = G.get(k); if (!l) G.set(k, l = []); l.push([a, b, w, tag]); } } });
      return (x, y, R, skip) => { let d = 1e9; const i0 = Math.floor((x - R) / C), i1 = Math.floor((x + R) / C), j0 = Math.floor((y - R) / C), j1 = Math.floor((y + R) / C);
        for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const [a, b, w, tag] of G.get(i * 4096 + j) || []) if (tag !== skip) d = Math.min(d, segDist(x, y, a, b) - w); return d; }; };
    const waterD = segGrid(out.waters.filter(w => !w.sea).map(w => [w.pts, (w.width || 4) / 2, w]));
    const inSea = (x, y) => out.waters.some(w => w.sea && !w.spring && (() => { const S = w.pts; let c = false; for (let i = 0, j = S.length - 1; i < S.length; j = i++) { const a = S[i], b = S[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; })());
    const townD = (x, y) => Math.min(...TOWNS.map(t => Math.hypot(t.x - x, t.y - y) - (t.fort || t.len * 0.6)));
    const HG = new Map(); for (const h of out.houses) { const k = Math.floor(h[0] / 32) * 4096 + Math.floor(h[1] / 32); let l = HG.get(k); if (!l) HG.set(k, l = []); l.push(h); }
    const houseD = (x, y) => { let d = 1e9; const i0 = Math.floor(x / 32), j0 = Math.floor(y / 32); for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) for (const h of HG.get(i * 4096 + j) || []) d = Math.min(d, Math.hypot(h[0] - x, h[1] - y) - Math.max(h[2], h[3]) / 2); return d; };
    // the ground's height as web3d.js draws it (hills smoothstepped; the relief grid read bilinearly)
    const MG = new Map(); for (const [x, y, r, h] of out.hills) for (let i = Math.floor((x - r) / 100); i <= Math.floor((x + r) / 100); i++) for (let j = Math.floor((y - r) / 100); j <= Math.floor((y + r) / 100); j++) { const k = i * 4096 + j; let l = MG.get(k); if (!l) MG.set(k, l = []); l.push([x, y, r, h]); }
    const RL = out.relief;
    const hgt = (x, y) => {
      let h = 0; for (const [mx, my, mr, mh] of MG.get(Math.floor(x / 100) * 4096 + Math.floor(y / 100)) || []) { const d = Math.hypot(x - mx, y - my); if (d < mr) { const k = 1 - d / mr; h += mh * k * k * (3 - 2 * k); } }
      if (RL) { const u = Math.max(0, Math.min(RL.nx - 1.001, x / RL.c)), v = Math.max(0, Math.min(RL.ny - 1.001, y / RL.c)), i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, g = RL.g, n = RL.nx;
        h += (g[j * n + i] * (1 - fu) + g[j * n + i + 1] * fu) * (1 - fv) + (g[(j + 1) * n + i] * (1 - fu) + g[(j + 1) * n + i + 1] * fu) * fv; }
      return h;
    };
    const resample = (P, step) => { const o = [P[0].slice()]; let carry = 0; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]); let s = step - carry; while (s <= d) { o.push([a[0] + (b[0] - a[0]) * s / d, a[1] + (b[1] - a[1]) * s / d]); s += step; } carry = d - (s - step); }
      const l = P[P.length - 1], q = o[o.length - 1]; if (Math.hypot(l[0] - q[0], l[1] - q[1]) > step * 0.4) o.push(l.slice()); else o[o.length - 1] = l.slice(); return o; };
    const grade = P => { let g = 0; for (let i = 2; i < P.length; i += 2) { const a = P[i - 2], b = P[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; g = Math.max(g, Math.abs(hgt(b[0], b[1]) - hgt(a[0], a[1])) / d); } return g; };
    // the climbing a way does above 3.5 % (the sum over its length of the excess grade squared, per 10 m)
    const steep = P => { let e = 0; for (let i = 2; i < P.length; i += 2) { const a = P[i - 2], b = P[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = Math.max(0, Math.abs(hgt(b[0], b[1]) - hgt(a[0], a[1])) / d - 0.035); e += x * x * d / 10; } return e; };

    // 1. the fit
    const BAND = { road: 14, lane: 18, track: 16, path: 12 }, fitLog = { ways: 0, moved: 0, gradeBefore: 0, gradeAfter: 0, worst: [] };
    const moves = [];                                                         // [old points, new points] of each moved way (for its fences and walls)
    for (const r of out.roads) {
      const look = lookOf(r), A = BAND[look]; if (r.block || r.town || !A || r.pts.length < 4) continue;
      const roadD = segGrid(out.roads.filter(o => o !== r).map(o => [o.pts, HW[lookOf(o)] || 1.5, o]));
      const P = resample(r.pts, 5), n = P.length; if (n < 6) continue;
      let L = 0; const S = [0]; for (let i = 1; i < n; i++) { L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); S.push(L); }
      const N = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d]; });
      // how far each point may move: nothing at the ends, by a town, a water, a block or another way
      // (held: within 30 m of where it crosses a water or meets another way, so that its bridges, fords and junctions stay)
      const hold = []; for (let i = 0; i < n; i++) { const [x, y] = P[i]; if (waterD(x, y, 6) < 1.5 || roadD(x, y, 6) < 1.5) hold.push(P[i]); }
      const holdD = (x, y) => { let d = 1e9; for (const q of hold) d = Math.min(d, Math.abs(q[0] - x) + Math.abs(q[1] - y)); return d; };
      const K = P.map(([x, y], i) => Math.min(sst(S[i] / 45) * sst((L - S[i]) / 45), sst((townD(x, y) - 30) / 50), sst((holdD(x, y) - 25) / 25), sst((waterD(x, y, 30) - 4) / 14), sst((roadD(x, y, 30) - 6) / 14), inBlock(x, y, 25) ? 0 : 1));
      const g0 = grade(P); fitLog.ways++; fitLog.gradeBefore = Math.max(fitLog.gradeBefore, g0);
      if (g0 < 0.045 || Math.max(...K) < 0.2) continue;                       // flat, or held all along: as it was
      const O = []; for (let o = -A; o <= A + 1e-6; o += 2) O.push(o);
      const M = O.length, pos = (i, k) => [P[i][0] + N[i][0] * O[k], P[i][1] + N[i][1] * O[k]];
      const HH = new Float64Array(n * M), OK = new Uint8Array(n * M);
      for (let i = 0; i < n; i++) for (let k = 0; k < M; k++) {
        const lim = A * K[i] + 0.01; if (Math.abs(O[k]) > lim) continue;
        const [x, y] = pos(i, k);
        if (O[k] !== 0 && (waterD(x, y, 12) < 8 || roadD(x, y, 12) < 8 || houseD(x, y) < 6 || inSea(x, y) || inBlock(x, y, 4) || x < 10 || y < 10 || x > W - 10 || y > H - 10)) continue;
        OK[i * M + k] = 1; HH[i * M + k] = hgt(x, y);
      }
      // Viterbi: cost of a metre = 450 (grade over 3.5 %)² + 2.5 (sideways slope)² + 0.04 (offset / band)²
      const C = new Float64Array(n * M).fill(Infinity), B = new Int32Array(n * M).fill(-1), k0 = O.indexOf(0);
      C[k0] = 0;
      for (let i = 1; i < n; i++) for (let k = 0; k < M; k++) {
        if (!OK[i * M + k]) continue; const q = pos(i, k);
        for (let j = 0; j < M; j++) {
          const cp = C[(i - 1) * M + j]; if (!isFinite(cp)) continue;
          const p = pos(i - 1, j), ds = Math.hypot(q[0] - p[0], q[1] - p[1]) || 0.1, lat = (O[k] - O[j]) / (S[i] - S[i - 1] || 1); if (Math.abs(lat) > 0.45) continue;
          const g = Math.abs(HH[i * M + k] - HH[(i - 1) * M + j]) / ds, ex = Math.max(0, g - 0.035);
          const c = cp + ds * (450 * ex * ex + 2.5 * lat * lat + 0.04 * (O[k] / A) * (O[k] / A));
          if (c < C[i * M + k]) { C[i * M + k] = c; B[i * M + k] = j; }
        }
      }
      if (!isFinite(C[(n - 1) * M + k0])) continue;
      const off = new Float64Array(n); for (let i = n - 1, k = k0; i >= 0; i--) { off[i] = O[k]; k = B[i * M + k]; if (k < 0 && i > 0) break; }
      for (let it = 0; it < 3; it++) { const c = Float64Array.from(off); for (let i = 1; i < n - 1; i++) off[i] = (c[i - 1] + 2 * c[i] + c[i + 1]) / 4 * Math.min(1, K[i] * 4); }
      if (Math.max(...off.map(Math.abs)) < 0.8) continue;                       // no gentler line within the band
      const Q = P.map((p, i) => [+(p[0] + N[i][0] * off[i]).toFixed(2), +(p[1] + N[i][1] * off[i]).toFixed(2)]);
      const e0 = steep(P), e1 = steep(Q), g1 = grade(Q);
      if (e1 > e0 * 0.8) continue;                                            // not clearly gentler: as it was
      moves.push([P, Q]); r.pts = Q; r.fitted = true; fitLog.moved++; fitLog.gradeAfter = Math.max(fitLog.gradeAfter, g1);
      fitLog.worst.push([look, Math.round(P[n >> 1][0]), Math.round(P[n >> 1][1]), +g0.toFixed(3), +g1.toFixed(3), +(e0 * 1e3).toFixed(2), +(e1 * 1e3).toFixed(2), +Math.max(...off.map(Math.abs)).toFixed(1)]);
    }
    for (const r of out.roads) if (!r.fitted && !r.block && !r.town && BAND[lookOf(r)]) fitLog.gradeAfter = Math.max(fitLog.gradeAfter, grade(resample(r.pts, 5)));
    // the fences and walls of a moved way move with it; the rocks now on a way go
    if (moves.length) {
      const disp = (x, y) => { for (const [P, Q] of moves) for (let i = 0; i < P.length; i++) if (Math.abs(P[i][0] - x) < 8 && Math.abs(P[i][1] - y) < 8 && Math.hypot(P[i][0] - x, P[i][1] - y) < 7.5) return [Q[i][0] - P[i][0], Q[i][1] - P[i][1]]; return null; };
      for (const Ls of [out.roadFences, out.roadWalls]) for (const Ln of Ls) for (const p of Ln) { const d = disp(p[0], p[1]); if (d) { p[0] = +(p[0] + d[0]).toFixed(2); p[1] = +(p[1] + d[1]).toFixed(2); } }
      const allD = segGrid(out.roads.map(o => [o.pts, HW[lookOf(o)] || 1.5, o]));
      out.rocks = out.rocks.filter(([x, y, s]) => allD(x, y, 8) > s + 1);
    }
    out.roadFit = fitLog;

    // 3. the windmills off the ways (a footpath may end at its mill)
    const wayD = segGrid(out.roads.map(o => [o.pts, HW[lookOf(o)] || 1.5, o]));
    for (const m of out.mills) {
      if (m.k !== 'wind') continue;
      let best = null; for (const r of out.roads) { const own = lookOf(r) === 'path' && [r.pts[0], r.pts[r.pts.length - 1]].some(e => Math.hypot(e[0] - m.x, e[1] - m.y) < 9);
        for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i]; if (Math.abs(a[0] - m.x) > 30 || Math.abs(a[1] - m.y) > 30) continue; const d = segDist(m.x, m.y, a, b) - (HW[lookOf(r)] || 1.5); if (!own && (!best || d < best.d)) best = { d, a, b }; } }
      if (!best || best.d >= 4.5) continue;
      const dx = best.b[0] - best.a[0], dy = best.b[1] - best.a[1], l = Math.hypot(dx, dy) || 1, k = Math.max(0, Math.min(1, ((m.x - best.a[0]) * dx + (m.y - best.a[1]) * dy) / (l * l))), qx = best.a[0] + dx * k, qy = best.a[1] + dy * k;
      let ux = m.x - qx, uy = m.y - qy, ul = Math.hypot(ux, uy); if (ul < 0.01) { ux = -dy / l; uy = dx / l; ul = 1; }
      for (let t = 4.5 - best.d; t < 14; t += 0.5) { const x = m.x + ux / ul * t, y = m.y + uy / ul * t; if (wayD(x, y, 12) >= 4.5 && houseD(x, y) > 5) { m.x = +x.toFixed(1); m.y = +y.toFixed(1); m.moved = true; break; } }
    }

    // 2. the roadside
    const PX = []; for (const q of out.props) PX.push([q[1], q[2]]); for (const q of [].concat(out.mills, out.pois, out.posts, out.camps, out.signs)) if (q && q.x != null) PX.push([q.x, q.y]);
    for (const q of [].concat(out.fires, out.civils, out.tentList)) PX.push([q[0], q[1]]);
    const fenceD = segGrid([].concat(out.roadFences, out.roadWalls).map(Ln => [Ln, 0.3, null]));
    const woodIn = (x, y, m) => out.woods.some(([cx, cy, rx, ry]) => ((x - cx) / (rx + m)) ** 2 + ((y - cy) / (ry + m)) ** 2 < 1);
    const clear = (x, y, rad) => !(x < 10 || y < 10 || x > W - 10 || y > H - 10 || inBlock(x, y, 4) || inSea(x, y) || waterD(x, y, 12) < rad + 3 || wayD(x, y, 14) < rad + 1.3 || houseD(x, y) < rad + 4
      || fenceD(x, y, 8) < rad + 0.8 || woodIn(x, y, rad + 1) || PX.some(p => Math.abs(p[0] - x) < rad + 4 && Math.abs(p[1] - y) < rad + 4 && Math.hypot(p[0] - x, p[1] - y) < rad + 3));
    const RAD = { signpost: 0.5, calvary: 1.0, wayCross: 0.8, wayChapel: 2.6, trough: 1.2, tollBar: 0.45, tollHut: 1.5 };
    // (the sixth field, 1, marks a roadside piece: interlude.js drops it inside a fortress's works)
    const put = (k, x, y, face) => { out.props.push([k, +x.toFixed(2), +y.toFixed(2), +face.toFixed(3), RAD[k] + 0.3, 1]); PX.push([x, y]); furn[k] = (furn[k] || 0) + 1; };
    const furn = {};
    // the junctions of the data: a way's end on another way, and two ways crossing
    const ways = out.roads.filter(r => !r.block || r.kind === 'main'), J = [];
    const nearOn = (r, x, y) => { let best = null; for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i]; if (Math.abs(a[0] - x) > 40 || Math.abs(a[1] - y) > 40) continue; const d = segDist(x, y, a, b); if (!best || d < best.d) best = { d, i }; } return best; };
    for (const r of ways) for (const e of [r.pts[0], r.pts[r.pts.length - 1]]) for (const o of ways) { if (o === r) continue; const q = nearOn(o, e[0], e[1]); if (q && q.d < 4 && !J.some(j => Math.hypot(j[0] - e[0], j[1] - e[1]) < 25)) J.push([e[0], e[1]]); }
    const XG = new Map(); ways.forEach((r, ri) => { for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i];
      for (let gx = Math.floor(Math.min(a[0], b[0]) / 16); gx <= Math.floor(Math.max(a[0], b[0]) / 16); gx++) for (let gy = Math.floor(Math.min(a[1], b[1]) / 16); gy <= Math.floor(Math.max(a[1], b[1]) / 16); gy++) { const k = gx * 4096 + gy; let l = XG.get(k); if (!l) XG.set(k, l = []); l.push([ri, a, b]); } } });
    for (const l of XG.values()) for (let u = 0; u < l.length; u++) for (let v = u + 1; v < l.length; v++) {
      const [ra, p0, p1] = l[u], [rb, q0, q1] = l[v]; if (ra === rb) continue;
      const r1x = p1[0] - p0[0], r1y = p1[1] - p0[1], r2x = q1[0] - q0[0], r2y = q1[1] - q0[1], den = r1x * r2y - r1y * r2x; if (Math.abs(den) < 1e-9) continue;
      const t = ((q0[0] - p0[0]) * r2y - (q0[1] - p0[1]) * r2x) / den, w = ((q0[0] - p0[0]) * r1y - (q0[1] - p0[1]) * r1x) / den; if (t < 0 || t > 1 || w < 0 || w > 1) continue;
      const X = [p0[0] + t * r1x, p0[1] + t * r1y]; if (!J.some(j => Math.hypot(j[0] - X[0], j[1] - X[1]) < 25)) J.push(X); }
    // at each junction: the branches leaving it, and the corners between them, the widest first
    J.forEach(([jx, jy], ji) => {
      if (townD(jx, jy) < 12 || inBlock(jx, jy, 2)) return;
      const br = []; let hwM = 0;
      for (const r of ways) { const q = nearOn(r, jx, jy); if (!q || q.d > 4.5) continue; hwM = Math.max(hwM, HW[lookOf(r)] || 1.5);
        const P = r.pts, along = (dir) => { let s = 0, k = dir > 0 ? q.i : q.i - 1, p = [jx, jy]; while (k >= 0 && k < P.length) { const d = Math.hypot(P[k][0] - p[0], P[k][1] - p[1]); s += d; p = P[k]; if (s > 10) return Math.atan2(p[1] - jy, p[0] - jx); k += dir; } return s > 4 ? Math.atan2(p[1] - jy, p[0] - jx) : null; };
        for (const d of [-1, 1]) { const a = along(d); if (a != null && !br.some(b => Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))) < 0.35)) br.push(a); } }
      if (br.length < 2) return;
      br.sort((a, b) => a - b);
      const gaps = br.map((a, i) => { const b = i + 1 < br.length ? br[i + 1] : br[0] + 2 * P; return { mid: (a + b) / 2, w: b - a }; }).sort((p, q) => q.w - p.w);
      const h = hash(ji, 501), town = townD(jx, jy), want = [];
      want.push(h < 0.8 ? 'signpost' : null);
      want.push(hash(ji, 502) < 0.5 ? (hash(ji, 503) < 0.55 ? 'wayCross' : 'calvary') : null);
      if (town > 70 && hash(ji, 504) < 0.16) want.push('wayChapel');
      if ((town < 160 || houseD(jx, jy) < 90) && hash(ji, 505) < 0.3) want.push('trough');
      let gi = 0;
      for (const k of want) {
        if (!k) continue;
        for (let tries = 0; tries < gaps.length; tries++, gi++) {
          const g = gaps[gi % gaps.length], half = Math.min(g.w / 2, 1.35), rad = RAD[k], d0 = (hwM + rad + 1.4) / Math.sin(half);
          let done = false;
          for (const d of [d0, d0 + 1.5, d0 + 3.5]) { const x = jx + Math.cos(g.mid) * d, y = jy + Math.sin(g.mid) * d; if (clear(x, y, rad)) { put(k, x, y, Math.atan2(jy - y, jx - x)); done = true; break; } }
          if (done) { gi++; break; }
        }
      }
    });
    // along the lesser ways: a wayside cross now and then, a chapel more rarely; set back from the verge, facing the way
    let sd = 0;
    for (const r of out.roads) {
      const look = lookOf(r); if (r.block || r.town || !['road', 'lane', 'track'].includes(look)) continue;
      let s = 0, next = 160 + hash(++sd, 7) * 300;
      for (let i = 1; i < r.pts.length; i++) {
        const a = r.pts[i - 1], b = r.pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); s += L;
        if (s < next) continue; next = s + 380 + hash(sd, s) * 520;
        const k = hash(sd, s + 1) < 0.3 ? 'wayChapel' : 'wayCross', rad = RAD[k], side = hash(sd, s + 2) < 0.5 ? -1 : 1, nx = -(b[1] - a[1]) / L * side, ny = (b[0] - a[0]) / L * side;
        for (const o of [HW[look] + rad + 1.6, HW[look] + rad + 3]) { const x = b[0] + nx * o, y = b[1] + ny * o; if (townD(x, y) > 40 && clear(x, y, rad)) { put(k, x, y, Math.atan2(-ny, -nx)); break; } }
      }
    }
    // a toll barrier where a high road reaches a town (the barrière of the octroi, or a turnpike of the Austrian Netherlands)
    for (const t of TOWNS) for (const r of out.roads) {
      if (r.block || r.town || lookOf(r) !== 'high') continue;
      const R0 = (t.fort || t.len * 0.6) + (t.fort ? 62 : 22);
      for (let i = 1; i < r.pts.length; i++) {
        const a = r.pts[i - 1], b = r.pts[i], da = Math.hypot(a[0] - t.x, a[1] - t.y), db = Math.hypot(b[0] - t.x, b[1] - t.y);
        if ((da - R0) * (db - R0) > 0) continue;
        const f = (R0 - da) / (db - da), x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const side = hash(t.x + i, t.y) < 0.5 ? -1 : 1, nx = -(b[1] - a[1]) / L * side, ny = (b[0] - a[0]) / L * side, face = Math.atan2(-ny, -nx);
        const bx = x + nx * (HW.high + 0.9), by = y + ny * (HW.high + 0.9), hx = x + nx * (HW.high + 3.4) + (b[0] - a[0]) / L * 2.2, hy = y + ny * (HW.high + 3.4) + (b[1] - a[1]) / L * 2.2;
        if (clear(hx, hy, RAD.tollHut) && !(waterD(bx, by, 8) < 3) && houseD(bx, by) > 3) { put('tollBar', bx, by, face); put('tollHut', hx, hy, face); }
        break;
      }
    }
    out.roadFurniture = furn;
  }

  O.mon1 = build();
  window.WALK_OPEN = O;
  // its entry in WALK_ROUTES is in campaign/cap01-walks.js, which loads at the start (this file loads with the walks)
  window.WORLD_LAYOUT = { BLOCKS, TOWNS, W, H };
})();
