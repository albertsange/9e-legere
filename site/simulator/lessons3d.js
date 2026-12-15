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
    { ox: 398, oy: 326, paved: true },     // 1  the place d'armes: the closed square and the corridor of tents on the place
    { ox: 391, oy: 325, paved: true },     // 2  the place d'armes: the gate and the corner
    { ox: 34, oy: 352 },      // 3  the camp de maniobres, on the plain in the west (too large for the place d'armes)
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
      if (o && typeof o === 'object') { o.at = at(i); o.atRaw = raw || (o.scene && o.scene.items) || []; o.atIndex = i; }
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
      if (at.paved && (k === 'wood' || k === 'hedge' || k === 'tree')) { const B = boxOf(it); if (!B || !hitObs(B, obs)) continue; }
      try { out.push(A[k](...SHIFT[k](it._a, at.ox, at.oy))); } catch (e) { console.warn('lessons3d: item', k, e); }
    }
    return out;
  }

  // ---------- the composite level for the view ----------
  // The depot's view (INTERLUDE.walkView), with what stands on the lesson's map left out and the lesson's own items
  // added; and the plateau under the lesson (a place of the depot's data for terrain.js while it bakes).
  const CACHE = new Map();
  function place(L) {
    if (!L || !L.at || !window.INTERLUDE || !INTERLUDE.walkView) return null;
    if (CACHE.has(L)) return CACHE.get(L);
    const V = INTERLUDE.walkView(L.at.walk); if (!V) return null;
    const ox = L.at.ox, oy = L.at.oy, M = 4, x0 = ox - M, y0 = oy - M, x1 = ox + L.w + M, y1 = oy + L.h + M;
    const inR = (x, y, m = 0) => x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m;
    const boxIn = B => B && B[0] < x1 && B[2] > x0 && B[1] < y1 && B[3] > y0;
    // a building of the place may stand at the very edge of the lesson's map (the church at the place d'armes): only
    // one that reaches 3 m into the map is left out
    const bldIn = B => B && B[0] < x1 - M - 3 && B[2] > x0 + M + 3 && B[1] < y1 - M - 3 && B[3] > y0 + M + 3;
    const items = [];
    for (const it of V.scene.items) {
      const k = it._k;
      if (k === 'wood' && it.trees) { const c = Object.create(it); c.trees = it.trees.filter(t => !inR(t.x, t.y, 2)); items.push(c); continue; }
      if ((k === 'building' || k === 'farm') && bldIn(boxOf(it))) continue;
      if ((k === 'tree' || k === 'tent' || k === 'hedge' || k === 'fence' || k === 'wall') && boxIn(boxOf(it))) continue;
      if (k === 'field' && it._a[1] && it._a[1].kind !== 'marsh') { const B = boxOf(it); if (B && B[2] - B[0] < 200 && boxIn(B)) continue; }   // a crop or a hedged meadow: the lesson is drilled on grass
      items.push(it);
    }
    const own = lessonItems(L);
    const R = { ...V, scene: MapKit.scene(items.concat(own)), at: L.at, lesson: L,
      props: (V.props || []).filter(p => !inR(p[1], p[2], 3)), mills: (V.mills || []).filter(m => !inR(m.x, m.y, 8)),
      animals: (V.animals || []).filter(a => !inR(a.x || (a[1]), a.y || (a[2]), 12)), rocks: (V.rocks || []).filter(r => !inR(r[0], r[1], 2)),
      civils: [], walkers: [], start: L.start ? { x: L.start.x + ox, y: L.start.y + oy } : null, rect: [x0, y0, x1, y1], flat: { x: ox + L.w / 2, y: oy + L.h / 2, r: Math.hypot(L.w, L.h) / 2 + 3 } };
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

  window.LESSONS3D = { at, place, PLACES,
    info: i => { const L = LEVELS[i]; return L ? { n: L.n, title: L.title } : null; } };
})();
