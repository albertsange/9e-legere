// 9e Simulator · web3d prototype: the tutorial's lessons drawn at their places in the depot of Longwy (owner,
// 15 December 2026). View only.
//
// The owner: a lesson must look like the place where it is played (the place d'armes, the clearing, the mill...) and
// like the rest of the game, not like a map of its own. So the ten lessons of the web game (LEVELS[0..9], their rules,
// obstacles, steps and objectives unchanged) are drawn inside the depot's own world (campaign/c0-depot.js, built by
// genOpen as the depot is: its ground and relief, its houses, the fortress, the roads, the river, the woods), with the
// lesson's map laid at its post. The web's simulation keeps its own coordinates; web3d.js draws the depot's world in a
// group shifted so that the lesson's origin falls on its place (level.at = { walk, ox, oy }: the depot's coordinates of
// the lesson's (0, 0)), and flattens the ground under the lesson.
//
// What of the lesson's own map is drawn: everything its author placed (tents, walls, fences, buildings, the drill
// squares, its tracks, its woods, trees and hedges, which may be the cover a lesson teaches); on the place d'armes
// (paved) its woods and hedges are left out, as no wood grows inside the fortress. What is left out everywhere: the
// map's dressing (the meadow under it, its names, letters and benchmarks, and the hamlets, trees and hedges that decorSc
// adds round it), since the depot's own place stands there instead. The depot's houses, trees, props and beasts that would stand on the
// lesson's map are left out of the lesson's view.
//
// window.LESSONS3D = { at(i), place(L), info(i) }.
(() => {
  'use strict';
  if (typeof LEVELS === 'undefined' || typeof MapKit === 'undefined') return;

  // ---------- where each lesson lies in the depot (depot coordinates of the lesson's (0, 0)) ----------
  // Chosen so that the lesson's map lies on the open ground of its place, clear of the fortress's works and of the
  // river, with the place's own buildings round it.
  const PLACES = [
    { ox: 398, oy: 326, paved: true, yard: true },     // 1  the place d'armes: the closed square is the barracks' yard, the corridor of tents the recruits' camp before it
    { ox: 585, oy: 150 },     // 2  the close on the plateau east of the fortress: the gate and the corner
    { ox: 575, oy: 250 },     // 3  the east meadows, on the plateau (lesson 10 has the camp de maniobres)
    { ox: 53, oy: 239 },      // 4  the clearing in the wood on the slope
    { ox: 400, oy: 119 },     // 5  the meadows by the mill road, in the valley of the Chiers
    { ox: 173, oy: 442 },     // 6  the shooting range under the fortress
    { ox: 558, oy: 457 },     // 7  the orchards
    { ox: 146, oy: 382 },     // 8  the closes
    { ox: 40, oy: 44 },       // 9  the meadow over the ford of the Chiers, on its north bank
    { ox: 6, oy: 346 }        // 10 the camp de maniobres
  ];
  const at = i => (PLACES[i] ? Object.assign({ walk: 'dep0' }, PLACES[i]) : null);

  // ---------- the lesson's own map, before decorSc dressed it ----------
  // decorSc (the web's dressing of a level's map) pushes into the list it is given: the list is copied as it came.
  let CAP = null;
  if (typeof window.decorSc === 'function') {
    const dec = window.decorSc;
    window.decorSc = function (sc) { if (CAP && !CAP.raw) CAP.raw = sc.slice(); return dec.apply(this, arguments); };
  }
  LEVELS.forEach((L, i) => {
    if (i > 9 || !PLACES[i] || L._at) return;
    const build = L.build;
    L._at = true;
    L.build = function () {
      CAP = { raw: null };
      let o;
      try { o = build.apply(this, arguments); } finally { var raw = CAP.raw; CAP = null; }
      if (o && typeof o === 'object') { o.at = at(i); o.atRaw = raw || (o.scene && o.scene.items) || []; o.atIndex = i;
        // the light of the depot's hour (web3d.js todTick), by day only: the drill is done by day (depot.js begin)
        if (!o.tod) o.tod = () => { const S = window.DEPOT && DEPOT.state && DEPOT.state(), h = S ? ((S.hour % 24) + 24) % 24 : 10; return h >= 7.5 && h < 18 ? h : 10; }; }
      return o;
    };
  });

  // ---------- shifting a map item by (dx, dy), by its kind ----------
  const sp = (p, dx, dy) => Array.isArray(p) ? [p[0] + dx, p[1] + dy] : { x: p.x + dx, y: p.y + dy };
  const sl = (P, dx, dy) => P.map(p => sp(p, dx, dy));
  const so = (o, dx, dy, keys) => { if (!o || typeof o !== 'object') return o; const c = Object.assign({}, o); for (const k of keys) if (Array.isArray(c[k])) c[k] = sl(c[k], dx, dy); return c; };
  const SHIFT = {
    road: (a, dx, dy) => [sl(a[0], dx, dy), a[1]],
    plaza: (a, dx, dy) => [a[0] + dx, a[1] + dy, a[2], a[3], so(a[4], dx, dy, ['poly'])],
    railway: (a, dx, dy) => [sl(a[0], dx, dy), a[1]],
    boundary: (a, dx, dy) => [sl(a[0], dx, dy), a[1]],
    hedge: (a, dx, dy) => [sl(a[0], dx, dy), a[1]],
    wall: (a, dx, dy) => [sl(a[0], dx, dy)],
    fence: (a, dx, dy) => [sl(a[0], dx, dy)],
    field: (a, dx, dy) => [sl(a[0], dx, dy), a[1]],
    wood: (a, dx, dy) => [sl(a[0], dx, dy), a[1] && Array.isArray(a[1].gaps) ? Object.assign({}, a[1], { gaps: a[1].gaps.map(g => Array.isArray(g) && Array.isArray(g[0]) ? sl(g, dx, dy) : Array.isArray(g) ? sp(g, dx, dy) : g) }) : a[1]],
    tree: (a, dx, dy) => [a[0] + dx, a[1] + dy, a[2]],
    river: (a, dx, dy) => [sl(a[0], dx, dy), a[1]],
    ford: (a, dx, dy) => [a[0] + dx, a[1] + dy, a[2], a[3]],
    pond: (a, dx, dy) => [sl(a[0], dx, dy)],
    bridge: (a, dx, dy) => [a[0] + dx, a[1] + dy, a[2], a[3]],
    building: (a, dx, dy) => [Object.assign(so(a[0], dx, dy, ['poly']), { x: a[0].x + dx, y: a[0].y + dy })],
    tent: (a, dx, dy) => [a[0] + dx, a[1] + dy, a[2]],
    farm: (a, dx, dy) => [a[0] + dx, a[1] + dy, a[2]]
  };
  // the map's dressing, left out of the lesson's view
  const DRESS = new Set(['field', 'label', 'mark', 'benchmark', 'contour', 'village', 'town']);

  const boxOf = (it) => {                                                     // the box of an item's points
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    const add = p => { const x = Array.isArray(p) ? p[0] : p.x, y = Array.isArray(p) ? p[1] : p.y; if (typeof x !== 'number') return; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); };
    const a = it._a; if (!a) return null;
    if (Array.isArray(a[0]) && a[0].length && (Array.isArray(a[0][0]) || typeof a[0][0] === 'object')) a[0].forEach(add);
    else if (typeof a[0] === 'number') add([a[0], a[1]]);
    else if (a[0] && typeof a[0] === 'object' && 'x' in a[0]) { const b = a[0]; add([b.x - (b.w || 6) / 2, b.y - (b.h || 6) / 2]); add([b.x + (b.w || 6) / 2, b.y + (b.h || 6) / 2]); }
    return x0 <= x1 ? [x0, y0, x1, y1] : null;
  };
  const hitObs = (B, obs) => obs.some(o => o.x0 < B[2] && o.x1 > B[0] && o.y0 < B[3] && o.y1 > B[1]);

  // The lesson's items for the view: the dressing left out (and the green on a paved place, but where the lesson's
  // obstacles stand in it); the rest shifted into the depot's coordinates.
  function lessonItems(L) {
    const A = MapKit.A, at = L.at, out = [], obs = L.obstacles || [];
    for (const it of L.atRaw || []) {
      const k = it && it._k; if (!k || DRESS.has(k) || !SHIFT[k] || !A[k]) continue;
      if (at.yard && k === 'wall') continue;                                   // lesson 1: the barracks' wings and the yard's wall stand there (DECOR)
      if (at.paved && (k === 'wood' || k === 'hedge' || k === 'tree')) { const B = boxOf(it); if (!B || !hitObs(B, obs)) continue; }
      try { out.push(A[k](...SHIFT[k](it._a, at.ox, at.oy))); } catch (e) { console.warn('lessons3d: item', k, e); }
    }
    return out;
  }

  // ---------- the lessons' places, built into the depot's own world ----------
  // One world for the depot and its ten lessons (owner, 16 December 2026: the company walks from one lesson to the
  // next, and a lesson is played where the company stands, in the same world): the depot's data (genOpen, interlude.js)
  // is dressed last with every lesson's place (DEPOT_DRESS, called through WALK_OPEN.dep0.after): what of the depot
  // stood on a lesson's map is left out (its crops, trees, hedges, fences, tents, houses, props, beasts and folk), the
  // lesson's own items are added in their place, the column's grid takes the lesson's obstacles, and each lesson's map
  // is a plateau of the relief (a place of the depot's data). The depot's view and every lesson's view are the same
  // world, so that a lesson begins and ends without building the world again (web3d.js, buildWorld).
  // What stands round each lesson's map, just outside it (lesson coordinates; the men never leave the map, so nothing
  // here is in their way): the things of the place that a company drilling there would find, so that the lesson's
  // ground is part of the depot's life and not a bare slab (owner, 16 December 2026). Each lesson's company comes from
  // the west (its start is on that side): that side is kept clear.
  //   p: props [kind, x, y, heading, block radius]; t: trees [x, y]; h: hedges [[x, y]...]; f: fences [[x, y]...];
  //   tents: [x, y, heading]; a: beasts [kind, x, y, roam]
  const DECOR = [
    // lesson 1: the web's closed square (its fences, x 4–15, y 6–20, the opening at x 8.1–11.6 on the south) is the yard
    // of the infantry barracks, whose three wings stand on its west, north and east fences, outside them; the south fence
    // is the yard's wall with its gateway; the corridor of tents is the camp of the recruits come in before the barracks
    // had room for them, with more of their tents along the south of the place (owner, 16 December 2026: «Pati de la
    // caserna»). b: buildings [prop, x, y, heading, footprint x0, y0, x1, y1]; w: walls [[x, y]...]
    { b: [['casW', 0.4, 9.5, 0, -3.1, -1.1, 3.9, 20.1], ['casN', 9.5, 2.65, Math.PI / 2, 3.9, -0.6, 15.1, 5.9], ['casE', 18.6, 13, Math.PI, 15.1, 5.9, 22.1, 20.1], ['casGate', 9.85, 20, Math.PI / 2]],
      w: [[[3.9, 20], [8.1, 20]], [[11.6, 20], [15.1, 20]]],
      p: [['armsStack', 47.5, 10, Math.PI / 2, 0.8], ['armsStack', 47.5, 16, Math.PI / 2, 0.8], ['barrels', 47.5, 40, 0.3, 1.2], ['crates', -3.4, 45.5, 0.2, 1],
        ['campfire', 24, 51.6, 0, 1.4], ['flame', 24, 51.6, 0, 0], ['cauldron', 24, 51.6, 0, 0], ['armsStack', 21, 50.6, 0, 0.8]],
      tents: [[3, 51.8, Math.PI / 2], [8, 51.8, Math.PI / 2], [13, 51.8, Math.PI / 2], [18, 51.8, Math.PI / 2], [30, 51.8, Math.PI / 2], [35, 51.8, Math.PI / 2]] },
    { p: [['hay', 62, 8, 0.4, 1.6], ['hay', 63.5, 15, 1.1, 1.6], ['cart', 63, 30, 1.6, 2], ['woodpile', 40, -5, 0, 1.4]], t: [[8, 55], [22, 56], [36, 55], [50, 56]], h: [[[66, -6], [67, 22], [66, 54]]] },
    { p: [['cart', 40, 78, 0, 2], ['hay', 58, 78, 0.6, 1.6], ['sack', 42, 80.5, 0, 0]], t: [[90, 2], [91, 20], [89, 38], [90, 56], [91, 70]], h: [[[12, -5], [48, -6], [86, -5]]], a: [['sheep', 97, 30, 4], ['sheep', 98, 44, 4]] },
    { p: [['woodpile', 70, 40, 0.3, 1.4], ['sack', 70.5, 43, 0, 0]] },
    { p: [['hay', 20, 52, 0.3, 1.6], ['hay', 34, 53, 1.2, 1.6], ['cart', 55, 52, 0.2, 2]], t: [[86, 10], [87, 30]] },
    { p: [['bellTent', 62, -9, 0, 2.4], ['armsStack', 30, -4.5, 0, 0.8], ['armsStack', 38, -4.5, 0, 0.8], ['sack', 50, -5.5, 0, 0], ['barrels', 72, -5.5, 0.4, 1.2], ['crates', 76, -5.5, 0.1, 1], ['flagpole', 90, -6, 0, 0.6]], t: [[116, 10], [117, 35]] },
    { p: [['hay', 90, 10, 0.5, 1.6], ['cart', 90, 30, 1.5, 2], ['woodpile', 40, 62, 0.2, 1.4]] },
    { p: [['laundry', 115, 20, 1.5, 2], ['tub', 115, 24.5, 0, 1], ['woodpile', 60, -5, 0, 1.4], ['cart', 100, 66, 0.2, 2]] },
    { p: [['cart', 60, -6, 0, 2], ['barrels', 66, -5, 0.3, 1.2], ['hay', 85, -6, 0.9, 1.6]] },
    { p: [['bellTent', 130, -12, 0, 2.4], ['armsStack', 64, -4, 0, 0.8], ['armsStack', 76, -4, 0, 0.8], ['armsStack', 88, -4, 0, 0.8], ['armsStack', 100, -4, 0, 0.8],
      ['campfire', 120, -7, 0, 1.4], ['flame', 120, -7, 0, 0], ['cauldron', 120, -7, 0, 0]],
      tents: [60, 66, 72, 78, 84, 90, 96, 102, 108].map(x => [x, -10, Math.PI / 2]) }
  ];
  const BUILT = new Map();                                                   // a lesson's map, built once (its items and obstacles)
  const built = i => { if (!BUILT.has(i)) { let o = null; try { o = LEVELS[i].build(); } catch (e) { console.warn('lessons3d: lesson', i + 1, e); } BUILT.set(i, o); } return BUILT.get(i); };
  const rectOf = (i, M = 4) => { const o = built(i), p = PLACES[i]; return o ? [p.ox - M, p.oy - M, p.ox + o.w + M, p.oy + o.h + M] : null; };
  function dress(api) {
    const D = window.WALK_OPEN && WALK_OPEN.dep0; if (!D) return;
    const R = PLACES.map((p, i) => rectOf(i)).filter(Boolean);
    const inR = (x, y, m = 0) => R.some(r => x > r[0] - m && x < r[2] + m && y > r[1] - m && y < r[3] + m);
    const boxIn = B => B && R.some(r => B[0] < r[2] && B[2] > r[0] && B[1] < r[3] && B[3] > r[1]);
    // a building of the place may stand at the very edge of the lesson's map (the church at the place d'armes): only one
    // that reaches 3 m into the map is left out
    const bldIn = B => B && R.some(r => B[0] < r[2] - 7 && B[2] > r[0] + 7 && B[1] < r[3] - 7 && B[3] > r[1] + 7);
    const keep = [];
    for (const it of api.sc) {
      const k = it._k;
      if (k === 'wood' && it.trees) { const c = Object.create(it); c.trees = it.trees.filter(t => !inR(t.x, t.y, 2)); keep.push(c); continue; }
      if ((k === 'building' || k === 'farm') && bldIn(boxOf(it))) continue;
      if ((k === 'tree' || k === 'tent' || k === 'hedge' || k === 'fence' || k === 'wall') && boxIn(boxOf(it))) continue;
      if (k === 'field' && it._a[1] && it._a[1].kind !== 'marsh') { const B = boxOf(it); if (B && B[2] - B[0] < 200 && boxIn(B)) continue; }   // a crop or a hedged meadow: the lessons are drilled on grass
      keep.push(it);
    }
    api.sc.length = 0; api.sc.push(...keep);
    const cut = (A, f) => { if (!A) return; const k = A.filter(a => !f(a)); A.length = 0; A.push(...k); };
    cut(api.props, p => inR(p[1], p[2], 3)); cut(api.mills, m => inR(m.x, m.y, 8)); cut(D.rocks, r => inR(r[0], r[1], 2));
    cut(api.animals, a => inR(a.x != null ? a.x : a[1], a.y != null ? a.y : a[2], 12));
    cut(api.civils, c => inR(c[0], c[1], 2)); cut(api.walkers, w => w && w.pts && w.pts.some(q => inR(q[0], q[1], 2)));
    // the column's grid: each lesson's map free, then its obstacles (the lesson's own rectangles, the web's simulation's)
    for (let i = 0; i < PLACES.length; i++) {
      const o = built(i), r = rectOf(i, 0); if (!o || !r) continue;
      api.mark(r[0], r[1], r[2], r[3], () => true, 0);
      for (const b of o.obstacles || []) api.mark(PLACES[i].ox + b.x0, PLACES[i].oy + b.y0, PLACES[i].ox + b.x1, PLACES[i].oy + b.y1, () => true, 5);
      const L = Object.assign({}, o, { at: at(i) });
      for (const it of lessonItems(L)) api.sc.push(it);
      const X = PLACES[i].ox, Y = PLACES[i].oy, E = DECOR[i] || {}, A = MapKit.A, sh = P => P.map(q => [q[0] + X, q[1] + Y]);
      for (const [k, x, y, r, b] of E.p || []) { api.props.push([k, x + X, y + Y, r]); if (b) api.disk(x + X, y + Y, b, 6); }
      (E.t || []).forEach(([x, y], n) => { api.sc.push(A.tree(x + X, y + Y, { kind: 'broad', r: 1.2 + (n % 3) * 0.15, seed: 300 + i * 17 + n })); api.disk(x + X, y + Y, 1.2, 4); });
      (E.h || []).forEach((P, n) => { api.sc.push(A.hedge(sh(P), { seed: 60 + i * 5 + n })); api.line(sh(P), 1.0, 5); });
      (E.f || []).forEach(P => { api.sc.push(A.fence(sh(P))); api.line(sh(P), 0.6, 5); });
      for (const [k, x, y, r, x0, y0, x1, y1] of E.b || []) { api.props.push([k, x + X, y + Y, r]); if (x1 != null) api.mark(x0 + X, y0 + Y, x1 + X, y1 + Y, () => true, 5); }
      (E.w || []).forEach(P => { api.sc.push(A.wall(sh(P))); api.line(sh(P), 0.6, 5); });
      for (const [x, y, r] of E.tents || []) { api.sc.push(A.tent(x + X, y + Y, { w: 2.3, rot: r })); api.disk(x + X, y + Y, 2.4, 6); }
      for (const [k, x, y, r] of E.a || []) api.animals.push({ k, x: x + X, y: y + Y, h: (x * 7 + y) % 6.28, r });
      if (!D.places.some(q => q.lesson === i + 1))                            // the plateau under the lesson's map (terrain.js)
        D.places.push({ id: 'les' + (i + 1), x: PLACES[i].ox + o.w / 2, y: PLACES[i].oy + o.h / 2, r: Math.hypot(o.w, o.h) / 2 + 3, blend: 48, k: 'place', quiet: true, lesson: i + 1 });   // a gentle rim: the plants on it stay on the ground
    }
  }
  window.DEPOT_DRESS = dress;

  // ---------- a lesson's level for the view: the depot's world, at the lesson's place ----------
  const CACHE = new Map();
  function place(L) {
    if (!L || !L.at || !window.INTERLUDE || !INTERLUDE.walkView) return null;
    const V = INTERLUDE.walkView(L.at.walk); if (!V) return null;
    const c = CACHE.get(L); if (c && c.scene === V.scene) return c;
    const ox = L.at.ox, oy = L.at.oy, M = 4;
    const R = { ...V, at: L.at, lesson: L, civils: [], walkers: [],
      start: L.start ? { x: L.start.x + ox, y: L.start.y + oy } : null, rect: [ox - M, oy - M, ox + L.w + M, oy + L.h + M],
      flat: { x: ox + L.w / 2, y: oy + L.h / 2, r: Math.hypot(L.w, L.h) / 2 + 3 } };
    CACHE.set(L, R);
    return R;
  }

  // a lesson waits for the depot's data (the walk pack) before it starts, as a walk does
  if (typeof startLevel === 'function') {
    const _start = startLevel;
    startLevel = function (i) {
      if (typeof i === 'number' && i >= 0 && i <= 9 && PLACES[i] && !(window.WALK_OPEN && WALK_OPEN.dep0) && window.V3D_LOAD && V3D_LOAD.walkPack) {
        const args = arguments, self = this;
        return V3D_LOAD.walkPack().then(() => _start.apply(self, args));
      }
      return _start.apply(this, arguments);
    };
  }

  window.LESSONS3D = { at, place, PLACES, built, rectOf, dress,
    info: i => { const L = LEVELS[i]; return L ? { n: L.n, title: L.title } : null; } };
})();
