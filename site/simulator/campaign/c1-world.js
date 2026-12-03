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
    { id: 'dunkerque', name: 'Dunkerque', x: 300, y: 165, len: 46, h: 0.15, fort: 34, port: true },
    { id: 'ypres', name: 'Ieper', x: 640, y: 560, len: 40, h: -0.2 },
    { id: 'lille', name: 'Lille', x: 760, y: 760, len: 52, h: 0.1, fort: 38 },
    { id: 'tournai', name: 'Tournai', x: 1120, y: 600, len: 38, h: 0.3 },
    { id: 'mons', name: 'Mons', x: 1320, y: 620, len: 42, h: -0.1, fort: 30 },
    { id: 'maubeuge', name: 'Maubeuge', x: 1080, y: 1010, len: 40, h: 0.4, fort: 32 },
    { id: 'charleroi', name: 'Charleroi', x: 1640, y: 840, len: 40, h: 0.0, fort: 28 },
    { id: 'namur', name: 'Namur', x: 2050, y: 960, len: 44, h: -0.4, fort: 34 },
    { id: 'bruxelles', name: 'Brussel·les', x: 1480, y: 330, len: 56, h: 0.2 },
    { id: 'givet', name: 'Givet', x: 1960, y: 1240, len: 30, h: 2.25 }   // along the high road through it (visual audit, 3 December 2026)
  ];
  const SEA = [[-80, -80], [1000, -80], [930, 10], [780, 60], [600, 92], [420, 112], [300, 128], [200, 160], [100, 230], [-80, 320]];
  const RIVERS = [
    { name: 'El Meuse', pts: [[2150, 1830], [2130, 1560], [2160, 1380], [2120, 1180], [2070, 1010], [2100, 880], [2180, 760], [2280, 700]], width: 9 },
    { name: 'L\'Escaut', pts: [[1000, 1830], [1010, 1400], [1025, 1200], [1035, 950], [1045, 800], [1070, 700], [1180, 660], [1270, 590], [1300, 420], [1320, 200], [1330, -60]], width: 7 }
  ];
  const WOODS = [   // [cx, cy, rx, ry, 'con' for conifers]
    [540, 870, 80, 44], [470, 940, 50, 30],                                  // the forest of Mormal
    [1520, 1640, 130, 60, 'con'], [1880, 1300, 70, 40, 'con'], [2140, 1460, 60, 70, 'con'], [1330, 1560, 70, 40, 'con'], [1640, 1290, 40, 26, 'con'],   // the Ardennes
    [1560, 250, 60, 30], [1420, 180, 40, 24],                                // the forest of Soignes
    [900, 1300, 70, 34], [1260, 1450, 60, 34], [300, 760, 60, 30], [180, 1100, 90, 50], [620, 1400, 120, 60], [1000, 1560, 90, 50],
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
    [[1250, 560], [1250, 420], [1120, 600]],                                   // Wervicq to Tournai
    [[1320, 620], [1380, 480], [1480, 330], [1620, 330], [1702, 460]],          // Mons, Brussel·les, Tirlemont
    [[1480, 330], [1560, 200], [1700, 196]],                                   // Brussel·les to Louvain
    [[1000, 1090], [1080, 1010], [1300, 980], [1480, 880], [1640, 840]],        // Dourlers, Maubeuge, the Sambre
    [[1640, 840], [1800, 900], [2050, 960]],                                   // Charleroi to Namur
    [[2050, 960], [2080, 1100], [1960, 1240], [1900, 1340], [1702, 1550]],      // Namur, Givet, the Ardennes
    [[2080, 1550], [2150, 1420], [2120, 1180], [2050, 960]],                    // Bouillon to the Meuse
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
  function bend(pts, amp, waves, keep) {
    const out = []; let s0 = 0; const Ltot = pts.slice(1).reduce((t, b, i) => t + Math.hypot(b[0] - pts[i][0], b[1] - pts[i][1]), 0);
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L, n = Math.max(1, Math.round(L / 16));
      for (let k = i === 1 ? 0 : 1; k <= n; k++) {
        const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n, sl = s0 + L * k / n;
        const f = keep(x, y) * Math.min(1, sl / 50, (Ltot - sl) / 50);
        let o = 0; for (const [len, w, ph] of waves) o += w * Math.sin(sl / len + ph);
        out.push([x + nx * o * amp * f, y + ny * o * amp * f]);
      }
      s0 += L;
    }
    return out;
  }
  const townKeep = (r0, r1) => (x, y) => Math.min(1, ...TOWNS.map(t => Math.max(0, Math.hypot(t.x - x, t.y - y) - r0) / r1));
  const meander = (pts, width) => bend(pts, 1.5 * width + 9, [[83, 1, 0.4], [37, 0.55, 1.3], [19, 0.22, 2.6]], townKeep(40, 90));
  // the high roads wander a little too: a few metres, never in a town
  const wander = (pts, seed) => bend(pts, 6, [[61, 1, seed], [27, 0.5, seed * 1.7 + 1], [13, 0.18, seed * 2.3]], townKeep(35, 60));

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
      if (D.fort && !B.noFort) { const [X, Y] = T(D.fort.x, D.fort.y); out.forts.push({ x: X, y: Y, r: D.fort.r, gate: D.fort.gate, rot: m.a }); }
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
      out.streets.push({ pts: [a, b] }); out.narrows.push({ pts: [a, b], hw: 6.5, say: 'El carrer de ' + t.name + ' és estret. Per una vila es passa amb les files serrades: Serrez vos rangs – Marche!' });
      out.roads.push({ kind: 'main', pts: [[a[0] - c * 20, a[1] - s * 20], a, b, [b[0] + c * 20, b[1] + s * 20]] });
      for (const side of [-1, 1]) { const L1 = t.len * (side < 0 ? 0.9 : 1.1), o = 19 * side, mx = t.x - s * o, my = t.y + c * o;
        out.streets.push({ pts: [[mx - c * L1 / 2, my - s * L1 / 2], [mx + c * L1 / 2, my + s * L1 / 2]], back: true }); }
      out.houses.push([t.x - s * 13, t.y + c * 13, 4, 9, 'church', t.h + P / 2]);
      const qx = t.x + s * 12, qy = t.y - c * 12; out.squares.push({ x: qx, y: qy, r: 9.5 });
      const SQ = [['stall', 0, -5, 0], ['stall', 4.5, -2, 0.9], ['stall', -4.6, -1.5, -0.9], ['cart', 5.5, 4, 0.4], ['barrels', -5.5, 3.5, 0.2], ['crates', -2.5, 5.5, 0.6], ['hay', 2, 6, 1.2], ['sack', 0.8, -3.2, 0]];
      for (const [k, u, v, r] of SQ) out.props.push([k, qx + c * u - s * v, qy + s * u + c * v, t.h + r, 1.2]);
      if (t.fort) out.forts.push({ x: t.x, y: t.y, r: t.fort, gate: 8, rot: t.h, gates2: true });
      out.places.push({ id: t.id, name: t.name, x: t.x, y: t.y, r: (t.fort || 26) + 8, k: 'town', ly: t.y - 18, lx: t.x });
    }
    out.waters.push({ pts: SEA.slice(), sea: true, width: 0 });
    for (const R of RIVERS) out.waters.push({ pts: meander(R.pts, R.width), width: R.width, name: R.name });
    for (const [cx, cy, rx, ry, k] of WOODS) if (free(cx, cy, 10)) out.woods.push([cx, cy, rx, ry, k || '']);
    const riverD = (x, y) => { let d = 1e9; for (const w of out.waters) if (!w.sea) for (let i = 1; i < w.pts.length; i++) { const a = w.pts[i - 1], b = w.pts[i], dx = b[0] - a[0], dy = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); d = Math.min(d, Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k)); } return d; };
    for (const h of HILLS) if (free(h[0], h[1]) && riverD(h[0], h[1]) > h[2] + 25 && !TOWNS.some(t => Math.hypot(t.x - h[0], t.y - h[1]) < h[2] + 40)) out.hills.push(h);
    for (const Pm of MARSH) out.marsh.push(Pm);
    ROADS.forEach((r, i) => out.roads.push({ kind: 'main', pts: wander(r.map(p => p.slice()), 0.7 + i * 1.37) }));
    // each high road's end goes on to the nearest end of a block's road within 60 m (so the ways meet)
    const ends = []; for (const r of out.roads) if (r.block) { ends.push(r.pts[0], r.pts[r.pts.length - 1]); }
    for (const r of out.roads) if (!r.block) for (const k of [0, r.pts.length - 1]) {
      const p = r.pts[k]; let best = null, bd = 60;
      for (const e of ends) { const d = Math.hypot(e[0] - p[0], e[1] - p[1]); if (d < bd) { bd = d; best = e; } }
      if (best && bd > 1) { if (k === 0) r.pts.unshift(best.slice()); else r.pts.push(best.slice()); }
    }
    continueRivers(out, taken);
    countryside(out, taken, riverD);
    // the start: the first block's start (world.js moves the company to its own place)
    out.start = out.blocks[0].start;
    out.post = [out.posts[0].x, out.posts[0].y]; out.guard = out.posts[0].guard; out.dest = out.posts[0].dest;
    return out;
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
    out.roadWalls = []; out.roadFences = []; out.rocks = [];
    let sd = 0;
    for (const r of out.roads) {
      if (r.block || r.pts.length < 3) continue;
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
            const ok = !inBlock(px, py) && townD(px, py) > 6 && riverD(px, py) > 9 && roadD(px, py, r) > 6.5;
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

  O.mon1 = build();
  window.WALK_OPEN = O;
  // its entry in WALK_ROUTES is in campaign/cap01-walks.js, which loads at the start (this file loads with the walks)
  window.WORLD_LAYOUT = { BLOCKS, TOWNS, W, H };
})();
