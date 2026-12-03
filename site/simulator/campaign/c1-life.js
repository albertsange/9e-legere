// 9e Simulator · web3d prototype: life in the towns and on the roads of the open world (Phase 3 of
// docs/OPEN_WORLD_IMMERSION.md, December 2026).
//
// This file only adds data to the open world built by campaign/c1-world.js (WALK_OPEN.mon1), before the walk is built:
// - the shops of the market towns (cobbler, baker, tailor, armourer, tavern, surgeon), each a shopfront (a prop with a
//   hanging sign) on the town's street, with the town's own prices;
// - the washing places: the bank of the water nearest a town, with a line of washing and a tub.
// The people who live there, their days, their talk and the errands are in people.js; the shops' wares and the
// purchases in shops.js. Like the rest of the world layer, nothing here touches the web game's rules.
(() => {
  const O = window.WALK_OPEN || {}, D = O.mon1;
  if (!D) return;
  const P = Math.PI;

  // The shops of each town (place ids of campaign/c1-world.js; the blocks' towns with their block's prefix). The big
  // towns have most trades; a fortress town of the walks has what its garrison needs; a village has its tavern.
  const MARKET = {
    dunkerque: ['baker', 'tavern', 'tailor', 'armourer', 'cobbler'],
    ypres: ['baker', 'tavern', 'tailor', 'cobbler'],
    lille: ['baker', 'cobbler', 'tailor', 'armourer', 'tavern', 'surgeon'],
    tournai: ['baker', 'cobbler', 'tavern', 'tailor'],
    mons: ['baker', 'cobbler', 'armourer', 'tavern', 'surgeon'],
    maubeuge: ['baker', 'armourer', 'tavern', 'surgeon', 'tailor'],
    charleroi: ['baker', 'cobbler', 'armourer', 'tavern'],
    namur: ['baker', 'cobbler', 'tailor', 'tavern', 'surgeon', 'armourer'],
    bruxelles: ['baker', 'cobbler', 'tailor', 'armourer', 'tavern', 'surgeon'],
    givet: ['baker', 'cobbler', 'tavern', 'surgeon'],
    'int1:philippeville': ['baker', 'cobbler', 'armourer', 'tavern', 'surgeon'],
    'w8:bouillon': ['baker', 'tavern', 'cobbler'],
    'w10:chatelet': ['baker', 'tavern', 'cobbler'],
    'w7:avesnes': ['baker', 'cobbler', 'tavern'],
    'w5:hondschoote': ['baker', 'tavern'],
    'w4:cassel': ['tavern', 'baker'],
    'w2:tirlemont': ['baker', 'tavern', 'tailor'],
    'w6:wervicq': ['tavern'],
    'w9:mariembourg': ['tavern'],
    'w7:maroilles': ['tavern'],
    'w3:boutersem': ['tavern']
  };
  // Prices by town: what is made or comes in there is cheaper (Namur's shoes, Charleroi's forges, Lille's cloth, the
  // bread of the grain country of Brabant), what is scarce is dearer (a besieged or a frontier fortress). Other towns
  // get a steady factor between 0.9 and 1.2 from their name.
  const PRICE = {
    namur: { cobbler: 0.7 }, charleroi: { armourer: 0.7 }, lille: { tailor: 0.75 }, tournai: { tailor: 0.85 }, bruxelles: { baker: 0.8, tavern: 0.85 },
    'w2:tirlemont': { baker: 0.7 }, maubeuge: { baker: 1.5, tavern: 1.4 }, dunkerque: { tavern: 0.8 }, givet: { cobbler: 0.85 }, 'int1:philippeville': { baker: 1.2 }
  };
  const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 1000003; return h; };
  const factor = (town, kind) => (PRICE[town] && PRICE[town][kind]) || 0.9 + (hash(town + kind) % 31) / 100;

  const segD = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L2)); return Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k); };
  const near = (x, y, pts) => { let best = null; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L2)), px = a[0] + dx * k, py = a[1] + dy * k, d = Math.hypot(x - px, y - py); if (!best || d < best.d) best = { d, x: px, y: py }; } return best; };
  const roadD = (x, y) => { let b = 1e9; for (const r of D.roads) for (let i = 1; i < r.pts.length; i++) b = Math.min(b, segD(x, y, r.pts[i - 1], r.pts[i])); return b; };

  // the street of a town: the street whose line passes nearest its centre
  // (a town of the walks built from single houses has none: then a stretch of 34 m of the road through it)
  const streetOf = p => {
    let best = null; for (const S of D.streets) { const d = segD(p.x, p.y, S.pts[0], S.pts[1]); if (d < Math.max(14, p.r * 0.6) && (!best || d < best.d)) best = { d, S }; }
    if (best) return best.S;
    for (const r of D.roads) for (let i = 1; i < r.pts.length; i++) {
      const a = r.pts[i - 1], b = r.pts[i], d = segD(p.x, p.y, a, b), L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (d < p.r * 0.7 && L > 20 && (!best || d < best.d)) { const q = near(p.x, p.y, [a, b]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L; best = { d, S: { pts: [[q.x - ux * 17, q.y - uy * 17], [q.x + ux * 17, q.y + uy * 17]], road: true } }; }
    }
    return best && best.S;
  };

  const shops = [], streets = {}, lavoirs = {};
  for (const p of D.places) {
    if (p.k !== 'town') continue;
    const S = streetOf(p); if (!S) continue;
    const [a, b] = S.pts, L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
    streets[p.id] = { a, b, L, ux, uy, road: !!S.road };
    const kinds = MARKET[p.id] || [];
    kinds.forEach((kind, i) => {
      const s = L * (i + 0.5) / kinds.length, side = i % 2 ? 1 : -1, off = S.road ? 6.2 : 4.4;
      const x = a[0] + ux * s - uy * off * side, y = a[1] + uy * s + ux * off * side;
      const kx = a[0] + ux * (s + 1.3) - uy * (off - 0.9) * side, ky = a[1] + uy * (s + 1.3) + ux * (off - 0.9) * side;
      shops.push({ id: p.id + '/' + kind, town: p.id, name: p.name, kind, x, y, door: Math.atan2(-ux * side, uy * side),   // the front faces the street
         keeper: [kx, ky], f: factor(p.id, kind) });
    });
    // the washing place: the nearest bank within 150 m of the town, away from the roads and bridges
    let best = null;
    for (const w of D.waters) {
      if (w.sea || !w.width) continue;
      const q = near(p.x, p.y, w.pts); if (!q || q.d > 150) continue;
      const k = (q.d - w.width / 2 - 2) / q.d, bx = q.x + (p.x - q.x) * (1 - k), by = q.y + (p.y - q.y) * (1 - k);
      if (roadD(bx, by) < 10) continue;
      if (!best || q.d < best.d) best = { d: q.d, x: bx, y: by, h: Math.atan2(q.y - by, q.x - bx) };
    }
    if (best) lavoirs[p.id] = best;
  }
  // the shopfronts and the washing places are props of the walk (genOpen draws them and keeps the column off them)
  for (const s of shops) D.props.push(['shop_' + s.kind, s.x, s.y, s.door, 0.7]);
  for (const id in lavoirs) { const L = lavoirs[id], c = Math.cos(L.h), s = Math.sin(L.h);
    D.props.push(['laundry', L.x - c * 3.2, L.y - s * 3.2, L.h + P / 2, 0.5], ['tub', L.x - c * 0.6 + s * 1.2, L.y - s * 0.6 - c * 1.2, 0, 0.6]); }
  // the lost cow of Maroilles (an errand of people.js): alone in a field some 230 m out of the village, away from the
  // roads, the houses, the water and the woods
  const mar = D.places.find(p => p.id === 'w7:maroilles');
  if (mar) for (let k = 0; k < 48 && !D.lostCow; k++) {
    const a = k * 2.4, r = 210 + (k % 4) * 15, x = mar.x + Math.cos(a) * r, y = mar.y + Math.sin(a) * r;
    if (x < 40 || y < 40 || x > D.w - 40 || y > D.h - 40 || roadD(x, y) < 25) continue;
    if (D.houses.some(h => Math.hypot(h[0] - x, h[1] - y) < 30) || D.places.some(p => Math.hypot(p.x - x, p.y - y) < p.r + 40)) continue;
    if (D.waters.some(w => { const q = near(x, y, w.pts); return q && q.d < (w.width || 0) / 2 + 15; })) continue;
    if (D.woods.some(w => Math.abs(w[0] - x) < w[2] * 0.6 + 12 && Math.abs(w[1] - y) < w[3] * 0.6 + 12)) continue;
    if (D.pastures.some(q => Math.hypot(q[1] - x, q[2] - y) < 30)) continue;
    D.lostCow = [x, y]; D.pastures.push(['cow', x, y, 1]);
  }
  D.shops = shops; D.lavoirs = lavoirs; D.townStreets = streets;
})();
