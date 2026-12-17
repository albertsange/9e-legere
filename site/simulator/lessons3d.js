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
        if (i === 0 && Array.isArray(o.obstacles)) propObstacles(o);
        if (!o.tod) o.tod = () => { const S = window.DEPOT && DEPOT.state && DEPOT.state(), h = S ? ((S.hour % 24) + 24) % 24 : 10; return h >= 7.5 && h < 18 ? h : 10; }; }
      return o;
    };
  });

  // ---------- lesson 1: the place's furniture inside the map is an obstacle (owner, 17 December 2026) ----------
  // The props of DECOR[0] that stand inside lesson 1's map (the well, the sentry boxes, the flagstaff, the fountain, the
  // gun park, the racks and benches by the barracks) have no obstacle in the web's lesson; the owner: «fes-los
  // obstacles». Each solid one (a block radius) adds a rectangle round its block, with its own message, as the web's
  // tents (now wagons) do. The web's own obstacles are kept as they are.
  const OBS_MSG = { well: 'Has tocat el pou', sentry: 'Has tocat una garita', flagpole: 'Has tocat el pal de la bandera', fountain: 'Has tocat la font',
    fieldGun: 'Has tocat un canó', limber: 'Has tocat un avantrè', fourgon: 'Has tocat un carro', fourgonBox: 'Has tocat un carro', stoneTrough: 'Has tocat l\'abeurador',
    bench: 'Has tocat un banc', armsRack: 'Has tocat un armer', barrels: 'Has tocat les bótes', crates: 'Has tocat les caixes', woodpile: 'Has tocat la llenya' };
  function propObstacles(o) {
    const W = o.w || 44, H = o.h || 48;
    for (const [k, x, y, r, b] of (DECOR[0] && DECOR[0].p) || []) {
      if (!b) continue;
      let x0, y0, x1, y1;
      if (Array.isArray(b)) { const rr = b[0] * 0.85, [, f, t] = b, c = Math.cos(r), s = Math.sin(r), ax = x + c * f, ay = y + s * f, bx = x + c * t, by = y + s * t;   // discs of radius rr along its heading
        x0 = Math.min(ax, bx) - rr; x1 = Math.max(ax, bx) + rr; y0 = Math.min(ay, by) - rr; y1 = Math.max(ay, by) + rr; }
      else { const rr = Math.min(b, 2.2) * 0.8; x0 = x - rr; x1 = x + rr; y0 = y - rr; y1 = y + rr; }   // the block radius keeps a man's margin: the obstacle hugs the prop
      if (x1 <= 0 || y1 <= 0 || x0 >= W || y0 >= H) continue;
      o.obstacles.push({ x0, y0, x1, y1, msg: (OBS_MSG[k] || 'Has tocat un obstacle') + ': torna-ho a provar', prop: k });
    }
  }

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
    const A = MapKit.A, at = L.at, out = [], obs = L.obstacles || []; let nWag = 0;
    for (const it of L.atRaw || []) {
      const k = it && it._k; if (!k || DRESS.has(k) || !SHIFT[k] || !A[k]) continue;
      if (at.yard && k === 'wall') continue;                                   // lesson 1: the barracks' wings and the yard's wall stand there (DECOR)
      if (at.yard && k === 'road') continue;                                   // lesson 1: the web's track to its drill square lay as a smear of setts on the sand; the place's own tracks are drawn (country.js, casPlace)
      if (at.paved && (k === 'wood' || k === 'hedge' || k === 'tree')) { const B = boxOf(it); if (!B || !hitObs(B, obs)) continue; }
      const args = SHIFT[k](it._a, at.ox, at.oy);
      // lesson 1: the web's six tents are drawn as the intendance's wagons, three covered, two closed, one open (owner,
      // 17 December 2026: «no m'agrada que hi hagin tendes al mig de la plaça, no té sentit»; country.js fourgon); the
      // obstacles are the web's
      if (at.yard && k === 'tent') args[2] = Object.assign({}, args[2], { wagon: [0, 2, 1, 0, 0, 1][nWag++ % 6] });
      try { out.push(A[k](...args)); } catch (e) { console.warn('lessons3d: item', k, e); }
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
    // (17 December 2026, second round) the north wing runs from the west wing's ridge, so that their roofs meet; the yard's
    // wall is the gate's (casGate draws it, w only marks the grid: wOwn); the place's setts, bollards and tracks
    // (casPlace, at the map's centre); clipped lime trees in lines on the east and the west of the place, the furniture
    // in clusters at its edges, and the recruits' tents on the south spaced 6.5 m apart with a lane at the street.
    { b: [['casW', 0.4, 9.5, 0, -3.1, -1.1, 3.9, 20.1], ['casN', 7.75, 2.65, Math.PI / 2, 3.9, -0.6, 15.1, 5.9], ['casE', 18.6, 13, Math.PI, 15.1, 5.9, 22.1, 20.1], ['casGate', 9.85, 20, Math.PI / 2], ['casPlace', 22, 24, 0]],
      w: [[[3.9, 20], [8.1, 20]], [[11.6, 20], [15.1, 20]]], wOwn: true,
      // (third round, 17 December 2026) the east lines stand off the townsfolk's walk (depot x 449.5) and every prop of the
      // east half off the two platoons drilling there (campaign/c0-depot.js drills, their rectangles and 4 m: depot
      // x 425..444, y 333..369); the furniture also against the east wing's back on the place, by the tents' east side
      // and along the yard's north wall and west wall (where the lesson's company, starting at lesson (10, 12) and
      // leaving by the gateway, never goes), so that it is seen from the place and through the gateway
      p: [['lime', 53.5, 4, 0, 0.6], ['lime', 53.5, 10, 0.7, 0.6], ['lime', 53.5, 16, 1.4, 0.6], ['lime', 53.5, 32, 2.1, 0.6], ['lime', 53.5, 38, 2.8, 0.6], ['lime', 53.5, 44, 3.5, 0.6],
        ['lime', -5.7, 40, 1.9, 0.6], ['lime', -5.7, 45.5, 2.7, 0.6], ['lime', -5.7, 51, 0.3, 0.6],   // the west line south of the post (depot 395, 352), which stays clear
        ['armsRack', 48.2, 7.2, 0, 1.2], ['barrels', 48.0, 12.0, 0.3, 1.1], ['woodpile', 48.4, 21.5, Math.PI / 2, 1.0], ['woodpile', 47.6, 21.5, Math.PI / 2, 1.0],
        ['armsRack', 48.2, 36.6, 0, 1.2], ['bench', 48.3, 39.0, Math.PI, 0.6], ['crates', 47.8, 44.6, 0.4, 1],
        ['stoneTrough', 44.2, 51.4, Math.PI / 2, 1.2], ['bench', 39.6, 50.4, Math.PI / 2, 0.6], ['armsStack', 30.2, 50.3, 0, 0.6], ['armsStack', 31.6, 50.3, 0.5, 0.6],
        ['campfire', 26.5, 52.6, 0, 1.4], ['flame', 26.5, 52.6, 0, 0], ['tripod', 26.5, 52.6, 0, 0], ['bench', 26.5, 50.2, Math.PI / 2, 0.7], ['woodpile', 29.2, 54.6, 0, 1.2],
        ['armsStack', 11.2, 50.3, 0, 0.6], ['barrels', 4.6, 50.4, 0.2, 1.1],
        ['barrels', -3.9, 47.4, 0.2, 1.1], ['crates', -3.4, 49.8, 0.2, 1],
        // against the east wing's back (lesson x 22.1) and in the open corner north of it, by the churchyard
        ['armsRack', 23.0, 8.4, 0, 1.2], ['armsRack', 23.0, 11.0, 0, 1.2], ['barrels', 22.7, 15.0, 0, 1.0], ['bench', 22.6, 17.4, 0, 0.7], ['woodpile', 23.0, 19.0, 0, 1.0],
        ['stoneTrough', 18.6, 2.6, 0, 1.2], ['bench', 16.4, 2.8, 0, 0.7], ['crates', 20.9, 4.6, 0.3, 0.9],
        // the well east of the wagons, away from the sentry box (fifth round)
        ['well', 24.2, 22.7, 0.4, 1.3],
        // (the yard stays empty, as in the web: the company starts there, and the furniture is an obstacle since the owner's
        // decision of 17 December 2026)
        // (fourth round, 17 December 2026; owner: «a la plaça, podem posar-hi coses, perquè sembli una plaça i no un
        // descampat?») no more tents on the place; a sentry box on each side of the wagons before the gateway.
        // (Fifth round) the park on the sand inside the south kerb, west of the lesson's place (x 17.5..40.5) and off its
        // route: two field guns with their limbers and two of the intendance's wagons in one line 3 m apart, muzzles and
        // poles north; the fountain north of the park; the tricolour on the axis of the east wing's pediment; a horse
        // trough by the south-east corner's kerbs (sixth round: on the sand, 0.6 m in from the setts); benches under the limes. A long prop's block is [r, from, to]: discs of
        // radius r along its heading, from and to in its own metres.
        ['fieldGun', 1.4, 43.6, -Math.PI / 2, [1.25, -1.8, 1.0]], ['limber', 4.4, 45.2, -Math.PI / 2, [1.15, -0.4, 2.45]], ['fieldGun', 7.4, 43.6, -Math.PI / 2, [1.25, -1.8, 1.0]],
        ['limber', 10.4, 45.2, -Math.PI / 2, [1.15, -0.4, 2.45]], ['fourgon', 13.4, 43.7, Math.PI / 2, [1.3, -1.7, 1.8]], ['fourgonBox', 16.3, 43.7, Math.PI / 2, [1.3, -1.7, 1.8]],
        ['fountain', 6.0, 36.6, 0, 2.2], ['flagpole', 25.6, 13.0, 0, 0.8], ['stoneTrough', 43.2, 44.4, 0, 1.2],
        ['bench', 54.6, 7, Math.PI, 0.6], ['bench', 54.6, 13, Math.PI, 0.6], ['bench', 54.6, 35, Math.PI, 0.6], ['bench', 54.6, 41, Math.PI, 0.6], ['bench', -4.4, 43.7, 0, 0.6], ['bench', -4.4, 48.25, 0, 0.6],
        ['sentry', 17.3, 21.3, Math.PI / 2, 0.7], ['sentry', 2.9, 21.3, Math.PI / 2, 0.7]] },
    { p: [['hay', 62, 8, 0.4, 1.6], ['hay', 63.5, 15, 1.1, 1.6], ['cart', 63, 30, 1.6, 2], ['woodpile', 40, -5, 0, 1.4]], t: [[8, 55], [22, 56], [36, 55], [50, 56]], h: [[[66, -6], [67, 22], [66, 54]]] },
    { p: [['cart', 40, 78, 0, 2], ['hay', 58, 78, 0.6, 1.6], ['sack', 42, 80.5, 0, 0]], t: [[90, 2], [91, 20], [89, 38], [90, 56], [91, 70]], h: [[[12, -5], [48, -6], [86, -5]]], a: [['sheep', 97, 30, 4], ['sheep', 98, 44, 4]] },
    { p: [['woodpile', 70, 40, 0.3, 1.4], ['sack', 70.5, 43, 0, 0]] },
    { p: [['hay', 20, 52, 0.3, 1.6], ['hay', 34, 53, 1.2, 1.6], ['cart', 55, 52, 0.2, 2]], t: [[86, 10], [87, 30]] },
    { p: [['bellTent', 62, -9, 0, 2.4], ['armsStack', 30, -4.5, 0, 0.8], ['armsStack', 38, -4.5, 0, 0.8], ['sack', 50, -5.5, 0, 0], ['barrels', 72, -5.5, 0.4, 1.2], ['crates', 76, -5.5, 0.1, 1], ['flagpole', 90, -6, 0, 0.6]], t: [[116, 10], [117, 35]] },
    { p: [['hay', 90, 10, 0.5, 1.6], ['cart', 90, 30, 1.5, 2], ['woodpile', 40, 62, 0.2, 1.4]] },
    { p: [['laundry', 115, 20, 1.5, 2], ['tub', 115, 24.5, 0, 1], ['woodpile', 60, -5, 0, 1.4], ['cart', 100, 66, 0.2, 2]] },
    { p: [['cart', 60, -6, 0, 2], ['barrels', 66, -5, 0.3, 1.2], ['hay', 85, -6, 0.9, 1.6]] },
    { p: [['bellTent', 131, -17.5, 0, 2.4], ['armsStack', 64, -4, 0, 0.8], ['armsStack', 76, -4, 0, 0.8], ['armsStack', 88, -4, 0, 0.8], ['armsStack', 100, -4, 0, 0.8],
      ['campfire', 115, -7, 0, 1.4], ['flame', 115, -7, 0, 0], ['cauldron', 115, -7, 0, 0]],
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
      for (const [k, x, y, r, b] of E.p || []) {
        api.props.push([k, x + X, y + Y, r]);
        if (Array.isArray(b)) for (let t = b[1]; t < b[2] + b[0] * 0.3; t += b[0] * 0.6) { const u = Math.min(t, b[2]); api.disk(x + X + Math.cos(r) * u, y + Y + Math.sin(r) * u, b[0], 6); }   // a long prop (lesson 1's park): discs along its heading
        else if (b) api.disk(x + X, y + Y, b, 6);
      }
      if ((E.b || []).some(b => b[0] === 'casPlace') && window.V3D_KIT && V3D_KIT.casBornes) for (const [x, y] of V3D_KIT.casBornes()) api.disk(x, y, 0.75, 6);   // lesson 1: the place's bornes and lantern posts (country.js); 0.75, so that the grid's 1 m cell under each is marked
      (E.t || []).forEach(([x, y], n) => { api.sc.push(A.tree(x + X, y + Y, { kind: 'broad', r: 1.2 + (n % 3) * 0.15, seed: 300 + i * 17 + n })); api.disk(x + X, y + Y, 1.2, 4); });
      (E.h || []).forEach((P, n) => { api.sc.push(A.hedge(sh(P), { seed: 60 + i * 5 + n })); api.line(sh(P), 1.0, 5); });
      (E.f || []).forEach(P => { api.sc.push(A.fence(sh(P))); api.line(sh(P), 0.6, 5); });
      for (const [k, x, y, r, x0, y0, x1, y1] of E.b || []) { api.props.push([k, x + X, y + Y, r, x1 != null ? [x0 + X, y0 + Y, x1 + X, y1 + Y] : null]); if (x1 != null) api.mark(x0 + X, y0 + Y, x1 + X, y1 + Y, () => true, 5); }   // with the footprint, for the checks (PROP_AUDIT)
      (E.w || []).forEach(P => { if (!E.wOwn) api.sc.push(A.wall(sh(P))); api.line(sh(P), 0.6, 5); });   // wOwn: a prop draws the wall (lesson 1)
      for (const [x, y, r] of E.tents || []) { api.sc.push(A.tent(x + X, y + Y, { w: 2.3, rot: r })); api.disk(x + X, y + Y, 2.4, 6); }
      for (const [k, x, y, r] of E.a || []) api.animals.push({ k, x: x + X, y: y + Y, h: (x * 7 + y) % 6.28, r });
      if (!D.places.some(q => q.lesson === i + 1))                            // the plateau under the lesson's map (terrain.js)
        D.places.push({ id: 'les' + (i + 1), x: PLACES[i].ox + o.w / 2, y: PLACES[i].oy + o.h / 2, r: Math.hypot(o.w, o.h) / 2 + 3, blend: 48, k: 'place', quiet: true, lesson: i + 1 });   // a gentle rim: the plants on it stay on the ground
    }
    try { country(api, D); } catch (e) { console.warn('lessons3d: country', e); }
  }

  // ---------- the country round the lessons (owner, 17 December 2026) ----------
  // The owner: «el tutorial es veu molt malament visualment: falten plantetes i arbres, més camps, murs, vida en
  // general». Round each lesson's map (and over the open country of the depot) a patchwork of small parcels of varied
  // crops is laid on a lattice: stubble with stooks, ploughed land, wheat, rye, green crops, flax, kitchen gardens by the
  // farms, pastures with their beasts and a few apple orchards; between the parcels dry-stone walls, hedges (with their
  // hedgerow trees, forest3d.js) and post-and-rail fences, with gaps and gates; haystacks, carts and farmers at work.
  // On the place d'armes (lesson 1): lime trees round the place, a well and its trough, arms racks, barrels and firewood.
  // Nothing on a lesson's map (and its 4 m margin), on the side its company comes from (the west), on a road, by the
  // water, on the glacis, on the camp de maniobres or the range, nor on the posts' approaches. The parcels are data of
  // the world like genOpen's fields (the same at every quality); the small plants along their edges are forest3d.js's
  // (Mitjana and Alta). The trees are handed to forest3d.js through D._extraTrees, the grid through D._grid.
  function country(api, D) {
    const A = MapKit.A, W = D.w, H = D.h, G = api.grid, TAU = Math.PI * 2;
    // Baixa (trees 'simple'): the same parcels and the same claimed ground, but a rail fence for a dry-stone wall (its
    // stones cost some 300 triangles a metre) and none of the parcels' beasts and workers (each is drawn on its own)
    const LEAN = !!(window.V3D_GFX && V3D_GFX.get('trees') === 'simple');
    let seed = 9157; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const hs = (a, b, s) => { let h = (Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663) ^ Math.imul(s, 83492791)) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    const segD = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / q)); return Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k); };
    const lineD = (x, y, P) => { let d = 1e9; for (let i = 1; i < P.length; i++) d = Math.min(d, segD(x, y, P[i - 1], P[i])); return d; };
    const inPoly = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
    const g = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y); return xi < 0 || yi < 0 || xi >= W || yi >= H ? 1 : G[yi * W + xi]; };
    D._grid = { g: G, w: W, h: H };
    const trees = D._extraTrees = [];
    // what must stay clear: the lessons' maps (and the west side, where each company comes in), the posts' approaches,
    // the roads, the river, the glacis, the camp de maniobres, the range, the depot's drill ground, Longwy-Bas
    const RR = PLACES.map((p, i) => rectOf(i, 0)).filter(Boolean);
    const inLes = (x, y, m) => RR.some(r => x > r[0] - m && x < r[2] + m && y > r[1] - m && y < r[3] + m);
    const west = (x, y) => RR.some(r => x > r[0] - 36 && x < r[0] + 2 && y > r[1] - 8 && y < r[3] + 8);
    const ways = [];
    for (const p of D.posts || []) ways.push(p.spawn.concat([[p.x, p.y]]));
    if (D.exit) ways.push(D.exit.spawn.concat([[D.exit.x, D.exit.y]]));
    if (D.marchOut) ways.push(D.marchOut);
    const roads = (D.roads || []).map(r => window.DRILL ? DRILL.roadPath(r.pts).pts : r.pts);
    const wet = (D.waters || []).map(w => [w.pts, w.width / 2]);
    const dr = D.drill && D.drill.pts;
    const town = (D.places || []).filter(p => p.k === 'town');
    const farms = (D.houses || []).filter(h => (h[4] === 'house' || h[4] === 'barn') && !town.some(p => Math.hypot(p.x - h[0], p.y - h[1]) < p.r + 70));
    const WHY = {};
    // the fortress' works and its glacis stay clear, 10 m beyond them (reviewer, third round: rail fences stood below the
    // covered way): fortify3d.js's zones of the depot's plans (V3D_FORT.covers), probed round the point
    const FL = { walk: 'dep0' }, glacis = (x, y, r) => { const F = window.V3D_FORT; if (!F || !F.covers) return false;
      if (F.covers(x, y, FL)) return true; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; if (F.covers(x + Math.cos(a) * r, y + Math.sin(a) * r, FL)) return true; } return false; };
    function free(x, y, m = 0) { const w = why(x, y, m); if (w) WHY[w] = (WHY[w] || 0) + 1; return !w; }
    function why(x, y, m) {
      if (x < 10 || y < 10 || x > W - 10 || y > H - 10) return 'edge';
      const c = g(x, y); if (c && c !== 7) return 'grid' + c;
      if (inLes(x, y, 3 + m) || west(x, y)) return 'lesson';
      for (const P of roads) if (lineD(x, y, P) < 5.5 + m) return 'road';
      for (const P of ways) if (lineD(x, y, P) < 8 + m) return 'way';
      for (const [P, hw] of wet) if (lineD(x, y, P) < hw + 5.5 + m) return 'water';
      if ((D.nofield || []).some(P => inPoly(x, y, P))) return 'nofield';
      if (dr && x > dr[0][0] - 14 && x < dr[1][0] + 14 && y > dr[0][1] - 14 && y < dr[2][1] + 14) return 'drill';
      if (town.some(p => Math.hypot(p.x - x, p.y - y) < p.r + 6)) return 'town';
      if (glacis(x, y, 10 + m)) return 'glacis';
      return null;
    }
    // the scattered fields genOpen sowed over the depot (each alone on the grass, a hedge round some) give way to the
    // patchwork: they, their hedges and fences and their grid marks are taken out
    const small = it => it._k === 'field' && it._a[0].length < 9 && (it._a[1] || {}).kind !== 'marsh' && !(it._a[1] || {}).look;
    const bb = P => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of P) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return [x0, y0, x1, y1]; };
    const gone = api.sc.filter(small).map(it => bb(it._a[0])).filter(b => (b[2] - b[0]) * (b[3] - b[1]) < 4000);
    const within = P => gone.some(b => P.every(([x, y]) => x > b[0] - 3 && x < b[2] + 3 && y > b[1] - 3 && y < b[3] + 3));
    const drop = [];
    for (const it of api.sc) if ((small(it) && within(it._a[0])) || ((it._k === 'hedge' || it._k === 'fence') && within(it._a[0]))) drop.push(it);
    for (const it of drop) { api.sc.splice(api.sc.indexOf(it), 1);
      if (it._k !== 'field') { const P = it._k === 'hedge' && MapKit.smooth ? MapKit.smooth(it._a[0]) : it._a[0], b = bb(P);
        for (let y = Math.max(0, Math.floor(b[1] - 2)); y < Math.min(H, b[3] + 2); y++) for (let x = Math.max(0, Math.floor(b[0] - 2)); x < Math.min(W, b[2] + 2); x++) if (G[y * W + x] === 5 && lineD(x + 0.5, y + 0.5, P) < 1.6) G[y * W + x] = 0; } }
    for (let k = api.animals.length - 1; k >= 0; k--) { const a = api.animals[k]; if (a.k === 'cow' && gone.some(b => a.x > b[0] - 2 && a.x < b[2] + 2 && a.y > b[1] - 2 && a.y < b[3] + 2)) api.animals.splice(k, 1); }
    const old = api.sc.filter(it => it._k === 'field' && it._a[0].length < 9 && bb(it._a[0])[2] - bb(it._a[0])[0] < 200).map(it => it._a[0]);
    const woods = api.sc.filter(it => it._k === 'wood').map(it => it._a[0]);
    const taken = new Uint8Array(Math.ceil(W / 2) * Math.ceil(H / 2)), TW = Math.ceil(W / 2);
    const isTaken = (x, y) => taken[Math.floor(y / 2) * TW + Math.floor(x / 2)];
    const take = P => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of P) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      for (let y = Math.floor(y0 / 2); y <= Math.floor(y1 / 2); y++) for (let x = Math.floor(x0 / 2); x <= Math.floor(x1 / 2); x++) if (x >= 0 && y >= 0 && x < TW && inPoly(x * 2 + 1, y * 2 + 1, P)) taken[y * TW + x] = 1; };
    // a cell of a lattice is a parcel when its corners, its middle and its sides' middles are free
    const LOOKS = [['pasture', 3.2], ['stubble', 2], ['plough', 1.6], ['wheat', 1.4], ['rye', 1.1], ['green', 1.1], ['fallow', 0.7], ['flax', 0.4], ['orchard', 0.55]];
    const pickW = (u) => { let s = 0; for (const [, w] of LOOKS) s += w; u *= s; for (const [k, w] of LOOKS) { if (u < w) return k; u -= w; } return 'pasture'; };
    const CROP = { wheat: 'wheat', rye: 'rye', green: 'green', flax: 'flax' };
    let nP = 0, nS = 0, nA = 0, nF = 0, nH = 0;
    const sides = new Map();
    // the sides drawn so far (1 m cells), so that a finer lattice does not draw a side again on a coarser one's
    // (the kind of each: 1 a hedge, 2 a wall, 3 a fence; kept as D._lines for the trees and stones placed after)
    const LM = new Uint8Array(W * H), onLine = (x, y) => LM[Math.floor(y) * W + Math.floor(x)] > 0;
    const mark = (R, v = 1) => { const [p, q] = R, n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) * 2); for (let k = 0; k <= n; k++) { const x = Math.floor(p[0] + (q[0] - p[0]) * k / n), y = Math.floor(p[1] + (q[1] - p[1]) * k / n); if (x >= 0 && y >= 0 && x < W && y < H) LM[y * W + x] = v; } };
    const nearLine = (x, y, r, solid) => { for (let j = Math.floor(y - r); j <= Math.floor(y + r); j++) for (let i = Math.floor(x - r); i <= Math.floor(x + r); i++) { if (i < 0 || j < 0 || i >= W || j >= H) continue; const v = LM[j * W + i]; if (v && (!solid || v > 1) && Math.hypot(i + 0.5 - x, j + 0.5 - y) < r + 0.5) return true; } return false; };
    D._lines = { m: LM, w: W, h: H, near: nearLine };
    // a side is cut where its line meets what must stay clear (a road, a way, the water, a lesson...), not dropped whole:
    // the free stretches of 4 m or more are kept, so that a wall or a hedge runs on up to the road and stops there (it
    // stood as a stub, or not at all, when one end of it was not free). Another side's line (grid 5) does not cut it.
    function clip(R) {
      const [p, q] = R, L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(2, Math.ceil(L)), out = []; let s0 = -1;
      const ok = k => { const t = k / n, w = why(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, 0); return !w || w === 'grid5'; };
      for (let k = 0; k <= n + 1; k++) { const f = k <= n && ok(k);
        if (f && s0 < 0) s0 = k; else if (!f && s0 >= 0) { const a = s0 / n, b = (k - 1) / n; if ((b - a) * L >= 4) out.push([[p[0] + (q[0] - p[0]) * a, p[1] + (q[1] - p[1]) * a], [p[0] + (q[0] - p[0]) * b, p[1] + (q[1] - p[1]) * b]]); s0 = -1; } }
      return out;
    }
    function lattice(o) {                                                    // o: { x0, y0, cw, ch, ni, nj, a, keep, id }
      const c = Math.cos(o.a), s = Math.sin(o.a), at = (u, v) => [o.x0 + u * c - v * s, o.y0 + u * s + v * c];
      const cells = new Map();
      for (let j = o.j0 != null ? o.j0 : -o.nj; j < (o.j1 != null ? o.j1 : o.nj); j++) for (let i = o.i0 != null ? o.i0 : -o.ni; i < (o.i1 != null ? o.i1 : o.ni); i++) {
        const u0 = i * o.cw, v0 = j * o.ch, P = [at(u0, v0), at(u0 + o.cw, v0), at(u0 + o.cw, v0 + o.ch), at(u0, v0 + o.ch)], e = 1.6;   // probed 1.6 m in from its sides (a neighbour's side line is not its ground)
        const probe = [at(u0 + e, v0 + e), at(u0 + o.cw - e, v0 + e), at(u0 + o.cw - e, v0 + o.ch - e), at(u0 + e, v0 + o.ch - e), at(u0 + o.cw / 2, v0 + o.ch / 2), at(u0 + o.cw / 2, v0 + e), at(u0 + o.cw / 2, v0 + o.ch - e), at(u0 + e, v0 + o.ch / 2), at(u0 + o.cw - e, v0 + o.ch / 2)];
        if (hs(i, j, o.id) > o.keep) continue;
        if (!probe.every(([x, y]) => free(x, y, 1.5) && !isTaken(x, y) && !old.some(Q => inPoly(x, y, Q)) && !woods.some(Q => inPoly(x, y, Q)))) continue;
        cells.set(i + ',' + j, { i, j, P, u0, v0 });
      }
      for (const C of cells.values()) {
        const { i, j, P, u0, v0 } = C, m = 1.1;                              // the parcel, a metre in from its boundaries
        const Q = [at(u0 + m, v0 + m), at(u0 + o.cw - m, v0 + m), at(u0 + o.cw - m, v0 + o.ch - m), at(u0 + m, v0 + o.ch - m)];
        const [cx, cy] = at(u0 + o.cw / 2, v0 + o.ch / 2);
        const nearFarm = farms.some(h => Math.hypot(h[0] - cx, h[1] - cy) < 60);
        let k = nearFarm && hs(i, j, o.id + 5) < 0.45 ? 'garden' : pickW(hs(i, j, o.id + 1));
        take(P); nP++;
        if (k === 'orchard') {                                               // apple trees in rows under the pasture
          api.sc.push(A.field(Q, { kind: 'meadow', look: 'pasture', seed: 700 + nP }));
          for (let u = u0 + 3.2; u < u0 + o.cw - 2.5; u += 6) for (let v = v0 + 3.2; v < v0 + o.ch - 2.5; v += 6) {
            const [x, y] = at(u + (rnd() - 0.5) * 0.8, v + (rnd() - 0.5) * 0.8); trees.push({ x, y, r: 1.1 + rnd() * 0.2, sp: 'apple' }); api.disk(x, y, 1.0, 4); }
        } else if (k === 'pasture' || k === 'fallow') {
          api.sc.push(A.field(Q, { kind: 'meadow', look: k, seed: 700 + nP }));
          // its herd: a flock of sheep or a few cows (third round: the beasts are instanced by country.js, a few draw calls for
          // all of them, so the herds are back, in Baixa too); never on a lesson's ground (the parcels stand outside them)
          if (k === 'pasture' && hs(i, j, o.id + 2) < (o.fine ? 0.3 : 0.6) && nA < 150) {
            const sheep = hs(i, j, o.id + 3) < 0.55, n = sheep ? 4 + Math.floor(rnd() * 5) : 2 + Math.floor(rnd() * 3);
            for (let q = 0; q < n && nA < 150; q++) { const [x, y] = at(u0 + 3 + rnd() * (o.cw - 6), v0 + 3 + rnd() * (o.ch - 6)), h = rnd() * TAU; api.animals.push({ k: sheep ? 'sheep' : 'cow', x, y, h, r: 2.5 }); nA++; }
          }
        } else {
          api.sc.push(A.field(Q, { kind: 'arable', look: k, crop: CROP[k] || 'plain', seed: 700 + nP }));
          if (k === 'garden' && hs(i, j, o.id + 4) < 0.6 && nF++ < 24) { const [x, y] = at(u0 + o.cw * 0.5, v0 + 1.8), uni = rnd() < 0.5 ? 'cvw' : 'cvb'; if (!LEAN) api.civils.push({ x, y, h: o.a + Math.PI / 2, uni }); }
          if (k === 'plough' && hs(i, j, o.id + 4) < 0.3 && !LEAN && nF++ < 24) { const [x, y] = at(u0 + o.cw * 0.3, v0 + o.ch * 0.5); api.civils.push({ x, y, h: o.a, uni: 'cvb' }); }
        }
        // a haystack or a cart at the edge of a stubble or a meadow, now and then (each prop is drawn on its own, with its
        // shadows: a draw call in each pass, so a few dozen in all and none in the finer parcels)
        if (o.fine || nH > 44) { /* none */ }
        else if ((k === 'stubble' || k === 'pasture') && hs(i, j, o.id + 6) < 0.3 && ++nH) { const [x, y] = at(u0 + o.cw - 3, v0 + o.ch - 3); api.props.push(['hay', x, y, rnd() * TAU]); api.disk(x, y, 1.6, 6); }
        else if (k === 'stubble' && hs(i, j, o.id + 6) < 0.42 && ++nH) { const [x, y] = at(u0 + o.cw - 3.5, v0 + 3); api.props.push(['cart', x, y, o.a + 0.3]); api.disk(x, y, 2, 6); }
        // its four sides, each once: a wall, a hedge, a fence or open (two crops meet at a headland); at the patchwork's
        // edge more often closed; a gap (and a gate in some) in a long closed side
        const S = [[0, 0, 1, 0, 'h', i, j, i, j - 1], [0, 1, 1, 1, 'h', i, j + 1, i, j + 1], [0, 0, 0, 1, 'v', i, j, i - 1, j], [1, 0, 1, 1, 'v', i + 1, j, i + 1, j]];
        for (const [a0, b0, a1, b1, d, si, sj, ni, nj] of S) {
          const key = o.id + d + si + ',' + sj; if (sides.has(key)) continue; sides.set(key, 1);
          { const [mx, my] = at(u0 + (a0 + a1) / 2 * o.cw, v0 + (b0 + b1) / 2 * o.ch); if (onLine(mx, my)) continue; }   // a side already drawn there (the coarser lattice's)
          const nb = cells.has(ni + ',' + nj) || (d === 'h' ? cells.has(i + ',' + (sj === j ? j - 1 : j + 1)) : cells.has((si === i ? i - 1 : i + 1) + ',' + j));
          const u = hs(si * 3 + (d === 'h' ? 1 : 2), sj, o.id + 9);
          // (reviewer, 17 December 2026: the borders continuous, few open headlands; walls the dearest, so fewer of them)
          // the finer parcels' sides are hedges and fences (a dry-stone wall costs some 300 triangles a metre, in every pass)
          // (reviewer, third round: «ranch fences are wrong for Lorraine») the sides are low dry-stone walls (country.js
          // fieldWalls, some 50 triangles a metre) and hedges on their banks; rail fences only round the paddocks by the farms
          let kind = o.fine ? (u < 0.5 ? 'wall' : u < 0.9 ? 'hedge' : null)
            : nb ? (u < 0.45 ? 'wall' : u < 0.86 ? 'hedge' : null) : (u < 0.5 ? 'wall' : u < 0.97 ? 'hedge' : null);
          if (nearFarm && k === 'pasture' && hs(si, sj, o.id + 14) < 0.6) kind = 'fence';   // a paddock
          if (!kind) continue;
          if (kind === 'hedge' && o.fine && LEAN) kind = 'wall';                  // Baixa: the finer parcels' hedges as walls (the same line on the grid)
          const p = at(u0 + a0 * o.cw, v0 + b0 * o.ch), q = at(u0 + a1 * o.cw, v0 + b1 * o.ch), L = Math.hypot(q[0] - p[0], q[1] - p[1]);
          const lerp = t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
          const runs = [];
          if (kind !== 'fence' && L > 9 && hs(si, sj * 7 + 1, o.id + 11) < 0.6) { const t = 0.2 + 0.6 * hs(si, sj, o.id + 12), gw = 3 / L; runs.push([p, lerp(t - gw / 2)], [lerp(t + gw / 2), q]);
            if (hs(si, sj, o.id + 13) < 0.5) { const gate = [lerp(t - gw / 2 + 0.03), lerp(t + gw / 2 - 0.03)]; api.sc.push(A.fence(gate)); api.line(gate, 0.6, 5); } }
          else runs.push([p, q]);
          for (const R0 of runs) for (const R of clip(R0)) {
            if (kind === 'wall') api.sc.push(A.wall(R, { field: 1 })); else if (kind === 'hedge') api.sc.push(A.hedge(R, { seed: 900 + nS })); else api.sc.push(A.fence(R));
            api.line(R, kind === 'fence' ? 0.6 : 1.0, 5); mark(R, kind === 'wall' ? 2 : kind === 'fence' ? 3 : 1); nS++;
          }
        }
      }
    }
    // round each lesson's map (but lesson 1's, inside the fortress, and lesson 4's, in its clearing): its own lattice,
    // square with the map, 3 m off its edges
    // three lattices, one along each side but the west, their first row 3.5 m off the map: a hedge, a wall or a fence
    // closes the drill ground there
    // Each lattice is laid twice (reviewer, 17 December 2026: «too few fields»): in its parcels, then in parcels of half
    // the size on the same lines where a whole parcel would not fit (by a road, a lesson, a wood), so that the patchwork
    // reaches up to them instead of stopping a parcel short
    const both = o => { lattice(o); const h = v => v != null ? v * 2 : v;
      lattice(Object.assign({}, o, { cw: o.cw / 2, ch: o.ch / 2, i0: h(o.i0), i1: h(o.i1), j0: h(o.j0), j1: h(o.j1), ni: h(o.ni), nj: h(o.nj), keep: 0.8, id: o.id + 500, fine: true })); };
    RR.forEach((r, i) => { if (i === 0 || i === 3) return;
      const cw = 17 + (i % 3) * 1.5, ch = 14 + (i % 2) * 1.5, e = 3.5, id = 40 + i * 20;
      both({ x0: r[0] - e, y0: r[1] - e, cw, ch, i0: 0, i1: 9, j0: -4, j1: 0, a: 0, keep: 0.93, id });             // north
      both({ x0: r[0] - e, y0: r[3] + e, cw, ch, i0: 0, i1: 9, j0: 0, j1: 4, a: 0, keep: 0.93, id: id + 7 });       // south
      both({ x0: r[2] + e, y0: r[1] - e - ch, cw, ch, i0: 0, i1: 4, j0: 0, j1: Math.ceil((r[3] - r[1] + 2 * e) / ch) + 2, a: 0, keep: 0.93, id: id + 13 });   // east
    });
    // and over the open country, a lattice turned a little, in larger parcels
    both({ x0: 350, y0: 280, cw: 21, ch: 17, ni: 18, nj: 18, a: 0.21, keep: 0.85, id: 17, farWalls: false });
    // ---- lesson 1: the place d'armes ----
    const r1 = RR[0]; if (r1) {
      const ok = (x, y, m) => { for (let dy = -m; dy <= m; dy += m || 1) for (let dx = -m; dx <= m; dx += m || 1) { const c = g(x + dx, y + dy); if (c && c !== 7 && c !== 6) return false; } return !inLes(x, y, 2.5); };
      // lime trees in rows along the east and the north of the place (the street from gate to gate kept free)
      for (let y = 330; y <= 372; y += 6.2) if (Math.abs(y - 350) > 7 && ok(446.2, y, 1.4)) { trees.push({ x: 446.2, y, r: 1.0, sp: 'beech', lime: true }); api.disk(446.2, y, 0.9, 4); }
      for (let x = 398; x <= 442; x += 6.4) if (ok(x, 321.8, 1.4)) { trees.push({ x, y: 321.8, r: 1.0, sp: 'beech', lime: true }); api.disk(x, 321.8, 0.9, 4); }
      const P1 = [['well', 445.6, 377.5, 0, 1.4], ['tub', 443.4, 379.6, 0.1, 0.9], ['armsStack', 394.2, 332, Math.PI / 2, 0.8], ['armsStack', 394.2, 336.4, Math.PI / 2, 0.8], ['barrels', 394, 341, 0.3, 1.1],
        ['woodpile', 394, 362.5, Math.PI / 2, 1.3], ['crates', 394, 367.5, 0.2, 1], ['block', 395.6, 365, 0.4, 0], ['barrel', 446.4, 341, 0.6, 0.6], ['sack', 446.8, 343.2, 0, 0]];
      for (const [k, x, y, h, b] of P1) if (ok(x, y, 0)) { api.props.push([k, x, y, h]); if (b) api.disk(x, y, b, 6); }
    }
    // nothing stands in a wall or a fence (reviewer, third round: trunks through the new walls, boulders through the rails):
    // the map's own trees within 1.4 m of a wall's or a fence's line and the depot's boulders touching one are taken out
    let nT = 0, nR = 0;
    for (let k = api.sc.length - 1; k >= 0; k--) { const it = api.sc[k]; if (it._k === 'tree' && nearLine(it._a[0], it._a[1], 1.4, true)) { api.sc.splice(k, 1); nT++; } }
    for (let k = trees.length - 1; k >= 0; k--) if (nearLine(trees[k].x, trees[k].y, 1.4, true)) { trees.splice(k, 1); nT++; }
    if (D.rocks) for (let k = D.rocks.length - 1; k >= 0; k--) { const [x, y, sz] = D.rocks[k]; if (nearLine(x, y, sz * 0.8 + 1.2, false)) { D.rocks.splice(k, 1); nR++; } }
    D._country = { parcels: nP, sides: nS, trees: trees.length, why: WHY, old: old.length, gone: drop.length, treesOut: nT, rocksOut: nR };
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
