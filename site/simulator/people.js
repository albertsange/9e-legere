// 9e Simulator · web3d prototype: the people of the open world's towns and roads (Phase 3 of
// docs/OPEN_WORLD_IMMERSION.md, December 2026).
//
// - The towns near the column come alive by the hour of the day (WORLD.state().hour): the keepers at their shop doors,
//   the washerwomen at the washing place, the priest, people in the street, children who run after the column for a
//   while, the farmers who go out to the fields in the morning and come back at dusk. At night the streets are empty.
// - On the roads: a carter, a messenger on horseback, families of refugees going away from the front.
// - Nobody walks through anybody: the people turn before they walk, keep apart from one another, keep off the houses,
//   the water and the woods, and step aside off the road and wait, facing the column, while the company passes. The
//   cart and the rider pull over to the verge and stop.
// - Halte near a person and E opens a short talk (shops.js does the same for the shops): the rumours of the country
//   (Flanders, Hainaut and the Sambre, the Ardennes and the Meuse, Brabant, 1792-94), the way to the order's
//   destination and where the shops are. The errands are quests.js's (its first four, the lost cow, the letter for Namur,
//   the sick child and the harvest, were written here until 14 December 2026); a villager of a town where an errand
//   asks for "any neighbour" (the letter for Namur) offers it in his talk through QUESTS.townTalk.
// The figures are web3d.js's civilians (level.civils, level.wagon, level.riders); nothing here touches the web game's
// rules. The texts are in Catalan; the English is in i18n/en.json.
(() => {
  'use strict';
  const tr = s => (typeof i18nTr === 'function' ? i18nTr(s) : s);
  const WD = () => window.WORLD, IL = () => window.INTERLUDE, SH = () => window.SHOPS;
  const D = () => window.WALK_OPEN && window.WALK_OPEN.mon1;
  const TAU = Math.PI * 2;
  const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
  const hashS = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 1000003; return h; };
  const rng = seed => { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };
  const hour = () => { const h = WD().state().hour % 24; return h < 0 ? h + 24 : h; };
  const pick = (L, i) => L[((i % L.length) + L.length) % L.length];

  // ---------- who they are ----------
  const NAMES = {
    m: ['Baudouin', 'Hilaire', 'Ferdinand', 'Norbert', 'Sébastien', 'Florent', 'Gaspard', 'Médard', 'Constant', 'Félix', 'Godefroid', 'Corneille'],
    f: ['Gudule', 'Scholastique', 'Pétronille', 'Reine', 'Victoire', 'Isabelle', 'Rosalie', 'Adèle', 'Brigitte', 'Philippine'],
    sn: ['Bastin', 'Closset', 'Defosse', 'Dessart', 'Fraikin', 'Hardy', 'Jacob', 'Lecocq', 'Mottard', 'Nizet', 'Pirotte', 'Rasquin']
  };
  const ROLE = {
    washer: 'la bugadera', priest: 'el rector', walker: 'un veí', walkerF: 'una veïna', child: 'una criatura',
    farmer: 'el pagès', farmerF: 'la pagesa', refugee: 'un refugiat', refugeeF: 'una refugiada'
  };
  const HI = {
    washer: ['«Vigileu, soldats, que acabem d\'esbandir els llençols!»', '«Teniu camises per rentar? Dos sous la dotzena, i us les cosim i tot.»', '«Uf, l\'aigua és gelada. Però la roba bruta no s\'espera.»'],
    priest: ['«Déu us guardi, fills. Encara que a París ja no el vulguin, aquí sí.»', '«Vaig jurar la constitució, i ara la meitat del poble no ve a missa.»'],
    walker: ['«Bon dia, ciutadans. Només passeu, o us quedeu al poble?»', '«Una altra companyia! Ahir en van passar dues de casaques blanques, i abans-d\'ahir una de blaves.»', '«Ai, que la meva dona no em deixa parlar amb soldats. Però ella és al mercat.»'],
    child: ['«És veritat que dormiu a terra? I que mengeu pa negre? Jo vull ser tambor!»', '«Em deixes tocar el fusell? Només una mica!»', '«Diu la mare que els francesos es mengen els nens. Tu no en tens cara.»'],
    farmer: ['«Aquest any el blat és bo, si els comissaris i els hússars ens en deixen.»', '«Compte amb els sembrats, soldats! Per on passa una companyia no hi queda res dret.»', '«Ja m\'han pres dos cavalls, un per a cada exèrcit. Només em queda l\'ase, i aquest no el vol ningú.»'],
    refugee: ['«Fugim de la vora del Sambre: allà no hi queda una casa sencera.»', '«Portem el que hem pogut carregar. La resta, que s\'ho quedi qui guanyi.»', '«No us aturem, soldats. Només digueu-nos si el camí d\'aquí endavant és tranquil.»']
  };
  const RUM = {
    fl: ['Diuen que els anglesos del duc de York són prop de Tournai i que es barallen amb els hannoverians per les mantes.', 'A Ypres els austríacs han tancat les portes: els pagesos no hi poden dur el mercat.', 'Un contrabandista de tabac diu que a Menin hi ha emigrats amb casaques verdes que paguen en lluïsos d\'or.', 'Els pescadors de Dunkerque diuen que la flota anglesa ja no s\'atreveix a acostar-se des de l\'estiu passat.'],
    ha: ['És la tercera vegada que els francesos passen el Sambre. Diuen que aquesta és la bona.', 'Els kaiserlicks del príncep de Coburg encara tenen gent a Charleroi. De nit se\'ls sent cantar.', 'A Maubeuge el pa val tres vegades el que valia abans del bloqueig.', 'A les carboneres de Mons els miners han amagat els cavalls a sota terra perquè no se\'ls emportin.'],
    ar: ['Pels boscos de les Ardenes hi ha desertors dels dos exèrcits que roben els carreters.', 'A Givet els barquers diuen que el Mosa baixa ple de troncs de Namur, i que a sota hi amaguen altres coses.', 'A Bouillon el duc ha marxat, i ara hi mana un comitè que rep ordres de París.', 'Diuen que a les pissarreres de Fumay hi amaguen un capellà que no ha volgut jurar.'],
    br: ['A Bruxelles tanquen les portes a les vuit, i els austríacs fan lleves als pobles.', 'Els pagesos de Tirlemont amaguen el blat als pallers: els comissaris de tots dos bàndols el volen.', 'Diuen que l\'arxiduc Carles ha tornat a Viena, i que l\'emperador mateix ha vist les tropes a Tournai.'],
    all: ['Amb el maximum, al mercat ja no hi ha mantega. Qui en té, la ven d\'amagat.', 'Els assignats ja no valen res. La plata, tothom la guarda sota el matalàs.', 'El manescal diu que aquest estiu es decidirà tot, prop de Charleroi.']
  };
  const REGION = { fl: ['dunkerque', 'ypres', 'lille', 'tournai', 'w4:', 'w5:', 'w6:'], ar: ['givet', 'namur', 'w8:'], br: ['bruxelles', 'w2:', 'w3:'] };
  const regionOf = id => { for (const r in REGION) if (REGION[r].some(k => id === k || id.startsWith(k))) return r; return 'ha'; };
  const placeAt = (x, y) => { let best = null; for (const p of D().places) if (p.k === 'town') { const d = Math.hypot(p.x - x, p.y - y); if (!best || d < best.d) best = { p, d }; } return best && best.p; };
  const rumours = (x, y) => { const p = placeAt(x, y); return RUM[p ? regionOf(p.id) : 'ha'].concat(RUM.all); };

  // ---------- the people of a town ----------
  // a person: { x, y, h, uni, sc?, role, town, name, f (a woman), home: [x, y], hours: [from, to], job(p), on (in level.civils) }
  let towns = {}, live = [];
  const streetPt = (St, s, lat) => [St.a[0] + St.ux * s - St.uy * lat, St.a[1] + St.uy * s + St.ux * lat];
  function makeTown(p) {
    const St = D().townStreets[p.id]; if (!St) return null;
    const R = rng(hashS(p.id)), L = [], half = St.road ? 3.5 : 2.2;
    const person = (role, f, uni, hours, o) => {
      const n = L.length, name = pick(NAMES[f ? 'f' : 'm'], hashS(p.id) + n * 7) + ' ' + pick(NAMES.sn, hashS(p.id) + n * 13);
      const s = St.L * (0.1 + 0.8 * R()), sd = R() < 0.5 ? -1 : 1;
      let home = streetPt(St, s, sd * (half + 0.6));
      for (let lat = half + 0.6; lat >= 0 && !free(home[0], home[1]); lat -= 0.4) home = streetPt(St, s, sd * lat);   // a door, not a wall
      L.push(Object.assign({ role, f, uni, hours, town: p.id, tname: p.name, name, home, x: home[0], y: home[1], h: R() * TAU, on: false, wait: R() * 4, R: rng(hashS(p.id) + n * 31) }, o));
    };
    for (const S of D().shops || []) if (S.town === p.id) {
      const K = SH() && SH().KINDS[S.kind], who = K ? pick(K.who, hashS(S.id)) : '', f = /^(Mestressa|La )/.test(who);
      person('keeper', f, S.kind === 'armourer' ? 'cvs' : f ? 'cvw' : 'cvl', null, { shop: S, name: who, home: S.keeper.slice(), x: S.keeper[0], y: S.keeper[1] });
    }
    const lav = D().lavoirs[p.id];
    if (lav) for (let i = 0; i < 2; i++) person('washer', true, i ? 'cvx' : 'cvw', [[7, 12], [13, 17]], { lav, k: i });
    if (!St.road) person('priest', false, 'cvp', [[7, 19]]);
    // (owner, 16 December 2026: «sembla una ciutat morta, a totes les ciutats») people in the street by the town's size:
    // one walker for every 8 m of street, more in a walled town, some about from dawn and some only in the busy hours
    const fortified = (D()._fortPlans || []).some(q => Math.hypot(q.c[0] - p.x, q.c[1] - p.y) < 60);
    const nW = Math.max(St.road ? 2 : 3, Math.min(fortified ? 14 : 9, Math.round(St.L / 8) + (fortified ? 4 : 0)));
    for (let i = 0; i < nW; i++) { const f = R() < 0.5; person('walker', f, f ? (R() < 0.5 ? 'cvx' : 'cvw') : (R() < 0.6 ? 'cvl' : 'cvb'), i % 3 === 2 ? [[8, 12], [14, 19]] : [[6, 21]]); }
    for (let i = 0; i < (fortified ? 3 : 2); i++) person('child', i === 1, i ? 'cvx' : 'cvb', [[8, 19]], { sc: 0.62 });
    for (let i = 0; i < 2; i++) person('farmer', i === 1, i ? 'cvw' : 'cvb', [[7, 18]]);
    return { p, St, L, half };
  }
  const present = P => {
    if (P.role === 'keeper') return SH() ? SH().openNow(P.shop) : true;
    const h = hour(); return P.hours.some(([a, b]) => h >= a && h < b);
  };

  // ---------- walking: turn first, keep apart, keep off what blocks, give way to the column ----------
  const BLOCK = { 2: 1, 3: 1, 4: 1, 5: 1, 7: 1 };
  const free = (x, y, beast) => { const g = IL() && IL().g; if (!g || !g.grid) return true; if (x < 1 || y < 1 || x > g.W - 1 || y > g.H - 1) return false; const v = g.grid[Math.floor(y) * g.W + Math.floor(x)]; return !BLOCK[v] || (beast && v === 7); };
  let MEN = [], box = null;
  function men() {
    MEN = (co && co.members || []).filter(m => m.alive !== false); box = null;
    for (const m of MEN) { if (!box) box = [m.x, m.y, m.x, m.y]; else { box[0] = Math.min(box[0], m.x); box[1] = Math.min(box[1], m.y); box[2] = Math.max(box[2], m.x); box[3] = Math.max(box[3], m.y); } }
  }
  function nearMan(x, y, r) {
    if (!box || x < box[0] - r || y < box[1] - r || x > box[2] + r || y > box[3] + r) return null;
    let best = null; for (const m of MEN) { const d = Math.hypot(m.x - x, m.y - y); if (d < r && (!best || d < best.d)) best = { m, d }; }
    return best;
  }
  // one step towards (tx, ty); returns the distance left
  function walk(P, dt, sp) {
    const dx = P.tx - P.x, dy = P.ty - P.y, d = Math.hypot(dx, dy); if (d < 0.25) return d;
    let ax = 0, ay = 0;
    for (const Q of live) if (Q !== P && Q.on) { const ex = P.x - Q.x, ey = P.y - Q.y, l = Math.hypot(ex, ey); if (l < 1.0 && l > 1e-3) { ax += ex / l * (1.0 - l); ay += ey / l * (1.0 - l); } }
    { const n = nearMan(P.x, P.y, 2.4); if (n) { const ex = P.x - n.m.x, ey = P.y - n.m.y, l = Math.hypot(ex, ey) || 1; ax += ex / l * (2.4 - l); ay += ey / l * (2.4 - l); } }   // and round the soldiers
    const want = Math.atan2(dy / d + ay * 2.5, dx / d + ax * 2.5), turn = wrapA(want - P.h);
    P.h += Math.max(-dt * 4, Math.min(dt * 4, turn));                     // they turn before they walk: nobody slides sideways
    if (Math.abs(turn) > 0.5) return d;
    const st = Math.min(d, sp * dt), nx = P.x + Math.cos(P.h) * st, ny = P.y + Math.sin(P.h) * st;
    if (!free(nx, ny)) {                                                // a wall, a hedge, the water: round it, or give up
      P.blk = (P.blk || 0) + dt;
      if (P.blk > 1.0) { P.blk = 0; const sd = P.R ? (P.R() < 0.5 ? 1 : -1) : 1; let ok = false;
        for (const a of [1.1 * sd, -1.1 * sd, 2.2 * sd]) { const x = P.x + Math.cos(P.h + a) * 3, y = P.y + Math.sin(P.h + a) * 3; if (free(x, y)) { P.tx = x; P.ty = y; ok = true; break; } }
        if (!ok) P.tx = null; }
      return d;
    }
    if (nearMan(nx, ny, 0.9)) return d;                                  // never into a soldier
    P.blk = 0; P.x = nx; P.y = ny; return d;
  }
  // the column passes: step off its way, to the side away from the nearest man, and wait facing it
  function giveWay(P, dt) {
    const c = IL().state.col, moving = c && c.v > 0.05;                  // a halted company is walked round, not waited for
    const n = nearMan(P.x, P.y, moving ? (P.yield ? 7.5 : 6) : 1.6);
    if (!n) { if (P.yield) { P.yield -= dt; if (P.yield <= 0) { P.yield = 0; P.tx = null; } } return !!P.yield; }
    if (!P.yield || P.yield < 2) {
      const m = n.m, mh = m.h || 0, ux = Math.cos(mh), uy = Math.sin(mh), side = ((P.x - m.x) * -uy + (P.y - m.y) * ux) >= 0 ? 1 : -1;
      let tx = null, ty = null;
      for (const k of [3.5, 2.5, 5]) { const x = P.x - uy * side * k, y = P.y + ux * side * k; if (free(x, y) && !nearMan(x, y, 2.4)) { tx = x; ty = y; break; } }
      P.tx = tx; P.ty = ty;
    }
    P.yield = 2.5;
    if (P.tx !== null && walk(P, dt, 1.6) > 0.3) return true;
    P.h += Math.max(-dt * 3, Math.min(dt * 3, wrapA(Math.atan2(n.m.y - P.y, n.m.x - P.x) - P.h)));   // stands and watches the column
    return true;
  }

  // ---------- what each one does ----------
  function target(P, T) {
    const R = P.R, St = T.St;
    if (P.role === 'keeper') return P.shop.keeper;
    if (P.role === 'washer') { const l = P.lav, c = Math.cos(l.h), s = Math.sin(l.h); return [l.x + c * 0.4 - s * (P.k ? 1.6 : -0.9), l.y + s * 0.4 + c * (P.k ? 1.6 : -0.9)]; }
    if (P.role === 'priest') return streetPt(St, R() < 0.5 ? St.L * 0.1 : St.L * 0.9, 0);
    if (P.role === 'farmer') {
      if (!P.field) for (let k = 0; k < 20; k++) { const a = R() * TAU, r = T.p.r + 25 + R() * 40, x = T.p.x + Math.cos(a) * r, y = T.p.y + Math.sin(a) * r; if (free(x, y)) { P.field = [x, y]; break; } }
      return P.field ? [P.field[0] + (R() - 0.5) * 6, P.field[1] + (R() - 0.5) * 6] : P.home;
    }
    if (P.role === 'child') return streetPt(St, St.L * R(), (R() - 0.5) * T.half * 2.5);
    return streetPt(St, St.L * R(), (R() - 0.5) * T.half * 1.6);
  }
  function busy(P, T, dt) {
    if (P.wait > 0) {
      P.wait -= dt;
      if (P.role === 'keeper') P.h += Math.max(-dt * 2, Math.min(dt * 2, wrapA(P.shop.door - P.h)));
      if (P.role === 'washer') P.h += Math.max(-dt * 2, Math.min(dt * 2, wrapA(P.lav.h - P.h)));
      return;
    }
    if (P.tx == null) { const q = target(P, T); P.tx = q[0]; P.ty = q[1]; }
    if (walk(P, dt, P.role === 'child' ? 1.9 : 1.15) < 0.3) {
      P.tx = null;
      P.wait = P.role === 'keeper' || P.role === 'washer' ? 25 + P.R() * 30 : P.role === 'farmer' ? 12 + P.R() * 25 : 4 + P.R() * 12;
      if (P.role === 'washer') P.wait = 6 + P.R() * 8;
    }
  }
  // the children run along beside the column for a minute, then go home
  function chase(P, dt, head) {
    if (P.chased) return false;
    const n = nearMan(P.x, P.y, P.run ? 40 : 22);
    if (!P.run) { if (!n) return false; P.run = 50; }
    P.run -= dt;
    if (P.run <= 0 || !n || Math.hypot(P.x - head[0], P.y - head[1]) > 90) { P.run = 0; P.chased = true; P.tx = null; return false; }
    const m = n.m, mh = m.h || 0, ux = Math.cos(mh), uy = Math.sin(mh), side = ((P.x - m.x) * -uy + (P.y - m.y) * ux) >= 0 ? 1 : -1;
    P.tx = m.x + ux * 1.5 - uy * side * 3.4; P.ty = m.y + uy * 1.5 + ux * side * 3.4;
    if (n.d < 2.5) { P.tx = P.x - (m.x - P.x); P.ty = P.y - (m.y - P.y); }
    if (!free(P.tx, P.ty)) { P.run = 0; P.chased = true; P.tx = null; return false; }
    walk(P, dt, n.d < 2.5 ? 1.5 : 2.6);
    return true;
  }

  // ---------- the roads: a cart, a messenger, refugees ----------
  let RD = [], TR = null, trT = 40;
  const roadAt = (r, s) => { const C = r.cum, i0 = Math.max(1, C.findIndex(c => c >= s)); const i = i0 < 1 ? r.pts.length - 1 : i0, a = r.pts[i - 1], b = r.pts[i], L = C[i] - C[i - 1] || 1, k = (s - C[i - 1]) / L;
    return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, ux: (b[0] - a[0]) / L, uy: (b[1] - a[1]) / L }; };
  function roadsBuild() {
    RD = D().roads.filter(r => r.kind === 'main').map(r => { const cum = [0]; for (let i = 1; i < r.pts.length; i++) cum.push(cum[i - 1] + Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1])); return { pts: r.pts, cum, L: cum[cum.length - 1] }; });
  }
  function nearRoad(h) {
    let best = null;
    for (const r of RD) for (let i = 1; i < r.pts.length; i++) {
      const a = r.pts[i - 1], b = r.pts[i], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((h[0] - a[0]) * dx + (h[1] - a[1]) * dy) / L2));
      const d = Math.hypot(h[0] - a[0] - dx * k, h[1] - a[1] - dy * k); if (!best || d < best.d) best = { r, s: r.cum[i - 1] + Math.sqrt(L2) * k, d };
    }
    return best;
  }
  function trafficStart(head) {
    const n = nearRoad(head); if (!n || n.d > 120 || n.r.L < 260) return;
    const dir = Math.random() < 0.5 ? 1 : -1, s0 = n.s - dir * 170;
    if (s0 < 5 || s0 > n.r.L - 5) return;
    const kind = Math.random(), T = { r: n.r, s: s0, dir, sp: 0, stopT: 0, off: 3.2, end: n.s + dir * 200 }, at = roadAt(n.r, s0);
    if (kind < 0.45) { T.k = 'cart'; T.v = 1.15; T.ref = { driver: 'cvb' }; }
    else if (kind < 0.7) { T.k = 'rider'; T.v = 3.6; T.rider = { on: false, uni: 'of', x: at.x, y: at.y, h: 0 }; if (level.riders) level.riders.push(T.rider); }
    else {
      T.k = 'refugees'; T.v = 0.95; T.off = 4.2; T.group = [];
      const R = rng((Math.random() * 1e9) | 0);
      [['cvl', 0, 0, 0], ['cvw', 1, -1.6, 0.9], ['cvb', 0, -3.0, -0.4, 0.62], ['cvx', 1, -3.2, 0.7, 0.62]].forEach(([uni, f, lag, lat, sc], i) => {
        const P = { role: 'refugee', f: !!f, uni, sc, lag, lat, x: at.x - at.uy * dir * (4.2 + lat) + at.ux * dir * lag, y: at.y + at.ux * dir * (4.2 + lat) + at.uy * dir * lag, h: Math.atan2(at.uy * dir, at.ux * dir), on: true, name: pick(NAMES[f ? 'f' : 'm'], (R() * 100) | 0) + ' ' + pick(NAMES.sn, (R() * 100) | 0), tname: '' };
        T.group.push(P); live.push(P); level.civils.push(P);
      });
    }
    TR = T;
  }
  function trafficEnd() {
    if (!TR) return;
    if (TR.rider && level.riders) { const i = level.riders.indexOf(TR.rider); if (i >= 0) level.riders.splice(i, 1); }
    if (TR.group) for (const P of TR.group) dropCivil(P);
    TR = null; trT = 60 + Math.random() * 90;
  }
  function trafficTick(dt, head) {
    if (!TR) { trT -= dt; if (trT <= 0) { trT = 25; trafficStart(head); } return; }
    const T = TR, at = roadAt(T.r, T.s), fx = at.ux * T.dir, fy = at.uy * T.dir;
    // the column ahead (within 45 m) makes it pull over to the verge, and stop when it is close
    // (a man in its own lane within a few metres ahead stops it; it passes a halted company on the verge)
    let ahead = false, close = false;
    const cx = at.x - fy * T.off, cy = at.y + fx * T.off, reach = T.k === 'cart' ? 13 : T.k === 'rider' ? 9 : 4;
    for (const m of MEN) {
      const ex = m.x - cx, ey = m.y - cy, along = ex * fx + ey * fy, lat = -ex * fy + ey * fx;
      if (along > -6 && along < 45 && Math.abs(lat) < 14) ahead = true;
      if (along > -2.5 && along < reach && Math.abs(lat) < (T.k === 'refugees' ? 1.6 : 2.3)) close = true;
    }
    if (close) T.stopT = 2.0; else T.stopT -= dt;
    const want = T.stopT > 0 ? 0 : ahead ? Math.min(T.v, 1.1) : T.v;
    T.sp += Math.max(-dt * 1.5, Math.min(dt * 0.8, want - T.sp));
    const ds = T.sp * dt; T.s += ds * T.dir;
    const offW = ahead ? (T.k === 'refugees' ? 6.5 : 5.2) : (T.k === 'refugees' ? 4.2 : 3.2);
    { const nx = at.x - fy * offW, ny = at.y + fx * offW; if (offW > T.off && !free(nx, ny)) {} else T.off += Math.max(-ds * 0.35, Math.min(ds * 0.35, offW - T.off)); }   // sideways only while it moves
    const q = roadAt(T.r, T.s), gx = q.ux * T.dir, gy = q.uy * T.dir, X = q.x - gy * T.off, Y = q.y + gx * T.off;
    if (T.k === 'cart') { T.ref.x = X; T.ref.y = Y; }
    else if (T.k === 'rider') { T.rider.x = X; T.rider.y = Y; T.rider.h = Math.atan2(gy, gx); T.rider.on = true; }
    else for (const P of T.group) {                                                   // the family walks in a little knot
      const tx = X + gx * P.lag - gy * P.lat, ty = Y + gy * P.lag + gx * P.lat;
      P.tx = tx; P.ty = ty; if (walk(P, dt, 1.6) < 0.3 && T.sp < 0.05) P.h += Math.max(-dt * 2, Math.min(dt * 2, wrapA(Math.atan2(head[1] - P.y, head[0] - P.x) - P.h)));
    }
    if ((T.s - T.end) * T.dir > 0 || T.s < 1 || T.s > T.r.L - 1 || Math.hypot(X - head[0], Y - head[1]) > 330) trafficEnd();
  }

  // ---------- the life tick ----------
  function dropCivil(P) { const C = level && level.civils; if (C) { const i = C.indexOf(P); if (i >= 0) C.splice(i, 1); } P.on = false; const j = live.indexOf(P); if (j >= 0 && P.role === 'refugee') live.splice(j, 1); }
  function show(P) { if (!P.on) { P.on = true; level.civils.push(P); } }
  // ---------- the sentries at the gates of the French fortresses ----------
  // (owner, 16 December 2026: «haurien d'haver-hi guàrdies a la porta») two soldiers of the garrison, white-coated line
  // infantry at Portez armes, stand on the bridge before each gate, either side of the way (2.3 m from its middle, the
  // column passes between them with its files closed), facing out. Only the towns of France: the fortresses of the
  // Austrian Netherlands (Mons, Charleroi, Namur) change hands during the campaign and are left as they were.
  const FRENCH = ['dunkerque', 'lille', 'maubeuge', 'philippeville', 'givet', 'avesnes', 'longwy'];
  let SENT = null;
  function sentriesAll() {
    const L = []; const d = D(); if (!d) return L;
    for (const q of d._fortPlans || []) {
      const t = placeAt(q.c[0], q.c[1]); if (!t || !FRENCH.some(k => t.id === k || t.id.startsWith(k + ':')) || Math.hypot(t.x - q.c[0], t.y - q.c[1]) > 80) continue;
      for (const g of q.gates || []) {
        const ux = g.d[0], uy = g.d[1], h = Math.atan2(uy, ux);
        for (const sd of [-1, 1]) L.push({ x: g.p[0] + ux * 2.4 - uy * sd * 2.3, y: g.p[1] + uy * 2.4 + ux * sd * 2.3, h, uni: 'ln', sentry: true });
      }
    }
    return L;
  }
  function sentriesTick(head) {
    if (!SENT) SENT = sentriesAll();
    const near = SENT.filter(c => Math.abs(c.x - head[0]) < 320 && Math.abs(c.y - head[1]) < 320);
    if (!level.sentries || level.sentries.length !== near.length || near.some((c, i) => level.sentries[i] !== c)) level.sentries = near;
  }

  function tick(dt, head) {
    if (!level || !level.civils) return;
    dt = Math.min(dt, 0.1); men(); sentriesTick(head);
    // the towns within reach come alive; those left behind go quiet
    for (const p of D().places) {
      if (p.k !== 'town') continue;
      const d = Math.hypot(p.x - head[0], p.y - head[1]);
      if (d < 260 && !towns[p.id]) { const T = makeTown(p); if (T) { towns[p.id] = T; for (const P of T.L) live.push(P); } }
      else if (d > 360 && towns[p.id]) { for (const P of towns[p.id].L) { dropCivil(P); const j = live.indexOf(P); if (j >= 0) live.splice(j, 1); } delete towns[p.id]; }
    }
    for (const id in towns) {
      const T = towns[id];
      for (const P of T.L) {
        const want = present(P);
        if (!P.on) { if (want && !(P.role === 'child' && P.chased && hour() > 17)) { P.x = P.home[0]; P.y = P.home[1]; P.tx = null; P.wait = 0; show(P); } continue; }
        if (giveWay(P, dt)) continue;
        if (!want) {                                                     // home, indoors (out of sight, the long way home is not waited for)
          P.tx = P.home[0]; P.ty = P.home[1]; P.goneT = (P.goneT || 0) + dt;
          if (walk(P, dt, 1.2) < 0.4 || (P.goneT > 30 && Math.hypot(P.x - head[0], P.y - head[1]) > 60)) { P.goneT = 0; dropCivil(P); }
          continue;
        }
        if (P.role === 'child' && chase(P, dt, head)) continue;
        busy(P, T, dt);
      }
    }
    trafficTick(dt, head);
  }

  // ---------- talking (owner, 3 December 2026: the talks as in other games) ----------
  // Every talk goes through journal.js's talk box (window.DLG): the person's portrait and name, the words line by line,
  // then the answers, numbered. The errands are quests.js's: its named givers stand in the towns as figures of their own;
  // an errand whose receiver is any neighbour of a town (the letter for Namur) is handed over here, through
  // QUESTS.townTalk, which gives the answers and the words that go with them.
  let cur = null;
  const roleName = P => tr(ROLE[P.role + (P.f && ROLE[P.role + 'F'] ? 'F' : '')] || ROLE[P.role] || '');
  const unq = s => tr(s).replace(/^[«“]|[»”]$/g, '');
  const QS = () => window.QUESTS;
  const townWants = P => !!(QS() && QS().townWants && QS().townWants(P));
  function talkCard(P) {
    cur = P; const W = WD().state(), i = hashS(P.name || 'x') + W.day, d = WD().dest();
    const who = { p: { name: P.name, role: roleName(P) + (P.tname ? ' · ' + tr(P.tname) : ''), svg: JOURNAL.portrait(P.role, P.f, hashS(P.name || 'x')) }, b: DLG.BIBERON };
    const QT = (QS() && QS().townTalk) ? QS().townTalk(P, 'got') : { ch: [], nodes: {} };
    const menu = () => QT.ch.concat([{ t: '«Què es diu per aquí?»', go: 'rum' }, d ? { t: () => tr('«Com s\'arriba a {D}?»').replace('{D}', tr(d.name)), go: 'way' } : null, { t: '«On hi ha botigues per aquí?»', go: 'shop' }, { t: '«Adéu.»', go: 'bye', cls: 'dim' }].filter(Boolean));
    const nodes = Object.assign({
      hi: { who: 'p', t: unq(pick(HI[P.role] || HI.walker, i)), get ch() { return menu(); } },
      menu: { who: 'p', t: 'Alguna cosa més, soldats?', get ch() { return menu(); } },
      got: { who: 'p', t: () => 'Que Déu us guardi.', get ch() { return menu(); } },
      rum: { who: 'p', t: () => tr(pick(rumours(P.x, P.y), hashS(P.name || 'x') + W.day * 3 + Math.floor(W.hour))), go: 'menu' },
      way: { who: 'p', t: () => d ? tr('Cap a {D}? És {W}. No té pèrdua.').replace('{D}', tr(d.name)).replace('{W}', SH().way([P.x, P.y], d.x, d.y)) : 'No sé on aneu, soldats. Pregunteu-ho als vostres oficials.', go: 'menu' },
      shop: { who: 'p', t: () => { const L = []; for (const k of ['baker', 'cobbler', 'armourer', 'surgeon']) { const S = SH().nearestShop(k, [P.x, P.y]); if (S) L.push(tr(/^[aeiouàèéíòóúh]/i.test(tr(S.name)) ? '{K} d\'{S}, {W}' : '{K} de {S}, {W}').replace('{K}', tr(SH().kindName(k)).toLowerCase()).replace('{S}', tr(S.name)).replace('{W}', SH().way([P.x, P.y], S.x, S.y))); } return L.length ? tr('Teniu {L}.').replace('{L}', L.join('; ')) : 'Per aquí no hi ha botigues, soldats.'; }, go: 'menu' },
      bye: { who: 'p', t: pick(['Aneu amb Déu.', 'Bon camí, soldats.', 'Que no plogui pel camí.'], i), go: 'end' }
    }, QT.nodes);
    DLG.run({ who, start: 'hi', nodes });
  }

  // ---------- the spot provider for world.js ----------
  const TALK_R = 10;
  WD() && WD().spot({
    near(t) {
      if (window.FIRST && FIRST.on()) return null;                          // the guided first day (journal.js): one person at a time
      let best = null;
      for (const P of live) if (P.on && P.role !== 'keeper') { const d = Math.hypot(P.x - t[0], P.y - t[1]); if (d < TALK_R && (!best || d < best.d)) best = { k: 'talk', x: P.x, y: P.y, d: d + 0.5, who: P }; }
      return best;
    },
    act(o) { talkCard(o.who); },
    hint: o => tr(o.who.name) + ', ' + roleName(o.who) + ': ' + tr('fes <b>Halte</b> i prem <b>E</b> per parlar.') + (townWants(o.who) ? ' ❗' : ''),
    // a neighbour who may take an errand's delivery carries its mark, as quests.js's people do
    icons(t) {
      const out = [];
      for (const P of live) if (P.on && Math.hypot(P.x - t[0], P.y - t[1]) < 45 && townWants(P)) out.push([P.x, P.y, 2.4, 'errand', tr(P.name)]);
      return out;
    }
  });

  // ---------- hooks ----------
  const H = window.WORLD_HOOKS;
  if (H) {
    const r0 = H.reset; H.reset = function () {
      r0.apply(this, arguments);
      towns = {}; live = []; TR = null; trT = 30; SENT = null; if (level) level.sentries = [];
      roadsBuild();
      if (level && !Array.isArray(level.riders)) level.riders = [];
      if (level) level.wagon = () => (TR && TR.k === 'cart' ? TR.ref : null);
    };
    const t0 = H.tick; H.tick = function (dt, h) { t0.apply(this, arguments); if (WD().inWorld() && !WD().cardOn()) tick(dt, h); };
  }

  // the shops' hooks (shops.js asks here): an errand's ware at a shop (the sick child's remedy at the surgeon's) is
  // quests.js's
  window.PEOPLE = {
    wares: S => (QS() && QS().wares) ? QS().wares(S) : [],
    bought: (w, S) => { if (QS() && QS().bought) QS().bought(w, S); },
    rumours,
    live: () => live, traffic: () => TR, talk: P => talkCard(P), talking: () => cur
  };
})();
