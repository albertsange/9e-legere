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
//   destination, where the shops are, and a few errands (a lost cow, a letter, a sick child, the harvest), kept in the
//   world's state (W.errands, added when first used) and rewarded through WORLD.buy.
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
    m: ['Jean-Baptiste', 'Pieter', 'Joseph', 'Lambert', 'Hubert', 'Jan', 'Gilles', 'Nicolas', 'Servais', 'Toussaint', 'Remacle', 'Wouter'],
    f: ['Marie-Josèphe', 'Catherine', 'Anneke', 'Thérèse', 'Marguerite', 'Lisbeth', 'Barbe', 'Jeanne', 'Gertrude', 'Agnès'],
    sn: ['Dubois', 'Lambert', 'Wauters', 'Mertens', 'Lejeune', 'Peeters', 'Collignon', 'Hennebert', 'Martin', 'Gilson', 'Vandamme', 'Renard']
  };
  const ROLE = {
    washer: 'la bugadera', priest: 'el rector', walker: 'un veí', walkerF: 'una veïna', child: 'una criatura',
    farmer: 'el pagès', farmerF: 'la pagesa', refugee: 'un refugiat', refugeeF: 'una refugiada'
  };
  const HI = {
    washer: ['«Vigileu, soldats, que acabem d\'esbandir els llençols!»', '«Teniu camises per rentar? Dos sous la dotzena, i us les cosim i tot.»', '«Uf, l\'aigua és gelada. Però la bugada no espera ni guerres ni processons.»'],
    priest: ['«Déu us guardi, fills. Encara que a París ja no el vulguin, aquí sí.»', '«He jurat la constitució i m\'han dit traïdor; si no l\'hagués jurada, també. Què hi vols fer.»'],
    walker: ['«Bon dia, ciutadà. Vosaltres sou dels que passen o dels que es queden?»', '«Una altra companyia! Ahir en van passar dues de blancs, i abans-d\'ahir vosaltres els blaus.»', '«Ai, que la meva dona no em deixa parlar amb soldats. Però ella és al mercat.»'],
    child: ['«És veritat que dormiu a terra? I que mengeu pa negre? Jo vull ser tambor!»', '«Ensenya\'m el fusell! Ja en sé contar fins a deu, de trets.»', '«Diu la mare que els francesos es mengen els nens. Tu no en tens cara.»'],
    farmer: ['«Aquest any el blat és bo, si els comissaris i els hússars ens en deixen.»', '«Cuideu-me els sembrats, soldats: per on passa una companyia no hi neix ni un rave.»', '«Ja m\'han pres dos cavalls, un per a cada exèrcit. Només em queda l\'ase, i és d\'idees pròpies.»'],
    refugee: ['«Fugim de la vora del Sambre: allà no hi queda una casa sencera.»', '«Portem el que hem pogut carregar. La resta, que s\'ho quedi qui guanyi.»', '«No us aturem, soldats. Només digueu-nos si el camí d\'aquí endavant és tranquil.»']
  };
  const RUM = {
    fl: ['Diuen que els anglesos del duc de York són prop de Tournai i que es barallen amb els hannoverians per les mantes.', 'A Ypres els holandesos han tancat les portes: els pagesos no hi poden dur el mercat.', 'Un contrabandista de tabac diu que a Menen hi ha emigrats amb casaques verdes que paguen en lluïsos d\'or.', 'Els pescadors de Dunkerque diuen que la flota anglesa ja no s\'atreveix a acostar-se des de l\'estiu passat.'],
    ha: ['És la tercera vegada que els nostres passen el Sambre. Diuen que aquesta és la bona.', 'Els kaiserlicks del príncep de Coburg encara tenen gent a Charleroi; de nit se\'ls sent cantar.', 'A Maubeuge el pa val tres vegades el que valia abans del bloqueig.', 'A les carboneres de Mons els miners han amagat els cavalls a sota terra perquè no se\'ls emportin.'],
    ar: ['Pels boscos de l\'Ardenna hi ha desertors dels dos exèrcits que roben els carreters.', 'A Givet els barquers diuen que la Meuse baixa plena de troncs de Namur, i que a sota hi van coses que no són troncs.', 'A Bouillon el duc ha marxat i ara hi mana un comitè que s\'escriu amb París.', 'Diuen que a les pissarreres de Fumay amaguen un capellà refractari.'],
    br: ['A Brussel·les tanquen les portes a les vuit, i els austríacs fan lleves als pobles.', 'Els pagesos de Tirlemont amaguen el blat als pallers: els comissaris de tots dos bàndols el volen.', 'Diuen que l\'arxiduc Carles ha tornat a Viena, i que l\'emperador mateix ha vist les tropes a Tournai.'],
    all: ['El maximum ha fet fugir la mantega del mercat: qui en té, la ven d\'amagat.', 'Els assignats ja no valen ni la tinta. La plata, sota el matalàs.', 'Un mariscal de llogaret diu que aquest estiu es decidirà tot, a la vora d\'un poble que ningú no sap dir.']
  };
  const REGION = { fl: ['dunkerque', 'ypres', 'lille', 'tournai', 'w4:', 'w5:', 'w6:'], ar: ['givet', 'namur', 'w8:'], br: ['bruxelles', 'w2:', 'w3:'] };
  const regionOf = id => { for (const r in REGION) if (REGION[r].some(k => id === k || id.startsWith(k))) return r; return 'ha'; };
  const placeAt = (x, y) => { let best = null; for (const p of D().places) if (p.k === 'town') { const d = Math.hypot(p.x - x, p.y - y); if (!best || d < best.d) best = { p, d }; } return best && best.p; };
  const rumours = (x, y) => { const p = placeAt(x, y); return RUM[p ? regionOf(p.id) : 'ha'].concat(RUM.all); };

  // ---------- the errands ----------
  // s: '' (not given), 'on' (given), 'got' (the thing to bring is had), 'done'
  const ERR = {
    vaca: { town: 'w7:maroilles', role: ['farmer', 'walker'], t: 'La vaca perduda',
      ask: '«Soldats! La Blanqueta s\'ha escapat del prat aquesta matinada i no la trobo. Si la veieu pels camps, porteu-me-la i us donaré formatge, del bo.»',
      doing: 'La vaca de Maroilles pastura tota sola en un camp, fora del poble (la brúixola la marca amb ❗). Fes Halte prop d\'ella i prem E.',
      back: '«La Blanqueta! Que Déu us ho pagui… i jo també: aquí teniu formatge de Maroilles. Fa pudor, però alimenta.»', fx: { pa: 2, mor: 4 } },
    carta: { town: 'givet', role: ['washer', 'walker', 'priest'], to: 'namur', t: 'Una carta per a Namur',
      ask: '«Aneu cap a Namur? El meu fill és vicari a Sant Joan Baptista. Doneu-li aquesta carta, que el correu ja no passa: és tot el que li puc dir que som vius.»',
      doing: 'La carta de Givet és per al vicari de Namur: qualsevol veí de Namur l\'hi farà arribar.',
      back: '«Una carta de Givet? És de la mare del vicari! L\'hi duré de seguida. Teniu, per al camí: no és gaire, però és de cor.»', fx: { mor: 5, sous: 3 } },
    nen: { town: 'int1:sautour', role: ['washer', 'walker'], t: 'La nena malalta',
      ask: '«La meva petita crema de febre des de fa tres dies. A Philippeville hi ha un cirurgià que té escorça de quina… jo no puc deixar-la sola. Si me\'n portéssiu…»',
      doing: 'Comprar el remei per a la nena de Sautour al cirurgià més a prop (Philippeville) i tornar-lo a Sautour.',
      buy: 'Escorça de quina per a la nena de Sautour', price: 2,
      back: '«Escorça de quina! Ara sí que s\'adormirà tranquil·la. No us oblidaré mai, a vosaltres els blaus.»', fx: { mor: 8 } },
    collita: { town: 'w2:tirlemont', role: ['farmer', 'walker'], t: 'La collita', hours: [7, 18],
      ask: '«Si teniu dues hores i braços, el blat està a punt i els meus fills són a l\'exèrcit… de l\'emperador. Us donaré pa per a tres dies.»',
      back: 'La companyia lliga garbes dues hores al sol. Els homes tornen cansats, amb pa per a tres dies i rient.', fx: { fat: 15, pa: 4, mor: 5 } }
  };
  const E = () => { const W = WD().state(); if (!W.errands) W.errands = {}; return W.errands; };
  const errOf = id => E()[id] || '';
  const setErr = (id, s) => { E()[id] = s; WD().save(); };
  const placeOf = id => D().places.find(p => p.id === id);

  // ---------- the people of a town ----------
  // a person: { x, y, h, uni, sc?, role, town, name, f (a woman), home: [x, y], hours: [from, to], job(p), on (in level.civils) }
  let towns = {}, live = [], cow = null, cowJump = false, cowS = null;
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
    for (let i = 0; i < (St.road ? 1 : 2); i++) { const f = R() < 0.5; person('walker', f, f ? 'cvx' : 'cvl', [[6, 21]]); }
    for (let i = 0; i < 2; i++) person('child', i === 1, i ? 'cvx' : 'cvb', [[8, 19]], { sc: 0.62 });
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
  function tick(dt, head) {
    if (!level || !level.civils) return;
    dt = Math.min(dt, 0.1); men();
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
    cowTick(dt, head);
    if (!errAwake() && WD().wake) {                                          // a villager with a favour, near the column: the errands awaken
      for (const P of live) if (P.on && Math.hypot(P.x - head[0], P.y - head[1]) < 28) { const q = errandRaw(P); if (q && q.give) {
        WD().wake(['errands'], { who: { name: P.name, role: roleName(P) + (P.tname ? ' · ' + tr(P.tname) : ''), svg: JOURNAL.portrait(P.role, P.f, hashS(P.name || 'x')) } }); break; } }
    }
  }

  // ---------- the lost cow ----------
  // a point of the column's trail (interlude.js: a point every half metre, cum = the length along it)
  function trailAt(sv) {
    const T = IL().state.trail; if (!T || !T.pts.length) return null;
    let lo = 0, hi = T.cum.length - 1; sv = Math.max(T.cum[0], Math.min(T.len, sv));
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (T.cum[mid] < sv) lo = mid; else hi = mid; }
    const a = T.pts[lo], b = T.pts[hi], L = T.cum[hi] - T.cum[lo] || 1, k = (sv - T.cum[lo]) / L;
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  }
  // led on a rope behind the last file, along the way the column went (so it never meets a hedge or a wall)
  function cowTick(dt, head) {
    const st = errOf('vaca'); if (!cow || st !== 'got') return;
    const a = cow, home = placeOf(ERR.vaca.town), c = IL().state.col; if (!c || !c.s.length) return;
    const tailS = Math.min(...c.s) - 4;
    if (cowJump) { cowJump = false; const q = trailAt(tailS); if (q) { a.x = q[0]; a.y = q[1]; cowS = tailS; } }   // a reload: the cow is with the column
    if (cowS !== null && (cowS > tailS + 5 || cowS < IL().state.trail.cum[0])) { const p0 = trailAt(tailS); if (p0) { a.x = p0[0]; a.y = p0[1]; } cowS = tailS; }   // the column was moved (a new trail)
    let q;
    if (cowS === null) { q = trailAt(tailS); if (q && Math.hypot(q[0] - a.x, q[1] - a.y) < 1.5) cowS = tailS; }   // first to the column, across the field
    else { cowS += Math.max(0, Math.min(tailS - cowS, 1.6 * dt)); if (tailS - cowS > 60) cowS = tailS - 60; q = trailAt(cowS + 1.2); }
    if (!q) return;
    const d = Math.hypot(q[0] - a.x, q[1] - a.y);
    a.wait = 0; a.tx = q[0]; a.ty = q[1]; a.x0 = q[0]; a.y0 = q[1]; a.r = 0.3;
    const turn = wrapA(Math.atan2(q[1] - a.y, q[0] - a.x) - a.h);
    if (d > 0.4) a.h += Math.max(-dt * 1.5, Math.min(dt * 1.5, turn));         // it turns before it walks, as in country.js
    if (d > 0.4 && Math.abs(turn) < 0.5) { const s2 = Math.min(d - 0.3, 1.7 * dt); a.x += Math.cos(a.h) * s2; a.y += Math.sin(a.h) * s2; }
    const tail = Math.hypot(a.x - head[0], a.y - head[1]);
    if (home && Math.hypot(a.x - home.x, a.y - home.y) < home.r + 30 && tail < 120) {
      a.x0 = a.x; a.y0 = a.y; a.r = 4; a.tx = null; cow = null; setErr('vaca', 'home');
      IL().sayNow('biberon_somriu', tr('Ja som a Maroilles amb la Blanqueta. Ara busquem el pagès i hi parlem (E): ens deu un formatge.'), 7000);
    }
  }

  // ---------- talking (owner, 3 December 2026: the talks as in other games, the errands explained step by step) ----------
  // Every talk goes through journal.js's talk box (window.DLG): the person's portrait and name, the words line by line,
  // then the answers, numbered. An errand is offered in the words of the one who asks, with its steps put plainly; when it
  // is accepted Biberon says what it is (a favour, not an order) and that it is in the diary (L) with ❗ on the compass.
  let cur = null;
  const roleName = P => tr(ROLE[P.role + (P.f && ROLE[P.role + 'F'] ? 'F' : '')] || ROLE[P.role] || '');
  const unq = s => tr(s).replace(/^«|»$/g, '');
  const giver = id => (WD().state().errGiver || {})[id];
  // the errands sleep until the world wakes them (world.js, piece C): first the villager with a favour calls the column
  const errAwake = () => !WD().feat || WD().feat('errands');
  function errandHere(P) { return errAwake() ? errandRaw(P) : null; }
  function errandRaw(P) {
    for (const id in ERR) {
      const e = ERR[id], s = errOf(id), g = giver(id);
      if (s === 'done' || P.role === 'child' || P.role === 'refugee') continue;
      if (P.town === e.town && !s && e.role.includes(P.role)) return { id, give: true };
      if (P.town === e.town && s === (id === 'vaca' ? 'home' : 'got') && id !== 'carta') return { id, give: false };
      if (id === 'carta' && s === 'on' && P.town === e.to) return { id, give: false };
      if (s && g && g.name === P.name) return { id, remind: true };
    }
    return null;
  }
  function accept(id, P) {
    const W = WD().state(); W.errGiver = W.errGiver || {}; W.errGiver[id] = { name: P.name, role: roleName(P), town: P.tname };
    if (!W.track || W.track === 'order' || errOf(W.track) === 'done') W.track = id;
    setErr(id, 'on');
    window.JOURNAL && JOURNAL.notify(tr('Nou encàrrec'), tr(ERR[id].t), tr('Al diari (L) · ❗ a la brúixola'));
  }
  function reward(id) {
    const e = ERR[id]; WD().buy({ id: 'err_' + id, name: e.t, price: 0, fx: e.fx }); setErr(id, 'done'); SFX.ding && SFX.ding();
    const fx = Object.entries(e.fx).map(([k, v]) => (v > 0 ? '+' : '') + v + ' ' + tr({ pa: 'racions de pa', mor: 'de moral', sous: 'sous', fat: 'de fatiga' }[k] || k)).join(', ');
    window.JOURNAL && JOURNAL.notify(tr('Encàrrec complert'), tr(e.t), fx);
    return fx;
  }
  const dirTo = (P, q) => SH().dirName(q[0] - P.x, q[1] - P.y);
  const cap = d => d.startsWith('el ') ? 'al ' + d.slice(3) : 'a ' + d;   // «cap al nord», «cap a l'est»
  const mTo = (P, q) => SH().metres(Math.hypot(q[0] - P.x, q[1] - P.y));
  // the words of each errand: offered (give), brought back (back) and asked about again (remind)
  function errNodes(id, P) {
    const e = ERR[id], N = {};
    const no = { t: '«Ara no podem: tenim ordres.»', go: 'no', cls: 'dim' };
    N.no = { who: 'p', t: 'Ho entenc, soldats. Si canvieu d\'idea, ja sabeu on trobar-me.', go: 'menu' };
    if (id === 'vaca') {
      N.e0 = { who: 'p', t: 'Ai, soldats, que Déu us envia! Aquesta matinada la meva vaca, la Blanqueta, ha trencat la tanca i ha fugit pels prats.', go: 'e1' };
      N.e1 = { who: 'p', t: 'És blanca, amb una esquella al coll. Jo no puc deixar la masia sola, amb tanta tropa pels camins… Me la tornaríeu? Us pagaria amb formatge de Maroilles, del bo.',
        ch: [{ t: '«La buscarem. Cap on ha tirat?»', go: 'e2', cls: 'em' }, no] };
      N.e2 = { who: 'p', on: () => { accept('vaca', P); }, t: () => { const q = cow ? [cow.x, cow.y] : [P.x, P.y]; return 'Cap ' + cap(dirTo(P, q)) + ', a uns ' + mTo(P, q) + ' metres, pels prats de fora del poble. Quan la trobeu, lligueu-la amb una corda: us seguirà darrere l\'última fila.'; }, go: 'e3' };
      N.e3 = { who: 'b', t: 'Capità, això no és una ordre: és un favor, i és nostre si el volem fer. L\'he apuntat al diari (tecla L). La brúixola marca la vaca amb ❗: hi anem, fem Halte al seu costat i premem E per lligar-la.', go: 'end' };
      N.back = { who: 'p', t: 'La Blanqueta! Que Déu us ho pagui… i jo també: aquí teniu formatge de Maroilles. Fa pudor, però alimenta.', on: () => { N.back.fx = reward('vaca'); }, go: 'got' };
      N.rem = { who: 'p', t: () => cow && errOf('vaca') === 'on' ? 'Encara no l\'heu trobada? Mireu cap ' + cap(dirTo(P, [cow.x, cow.y])) + ', a uns ' + mTo(P, [cow.x, cow.y]) + ' metres. És blanca i porta esquella.' : 'Ja la porteu? Que no s\'escapi, que és més tossuda que un sergent.', go: 'menu' };
    }
    if (id === 'carta') {
      const to = placeOf(e.to);
      N.e0 = { who: 'p', t: 'Soldats, aneu cap al nord, cap a Namur? El meu fill és vicari a l\'església de Sant Joan Baptista, allà.', go: 'e1' };
      N.e1 = { who: 'p', t: 'El correu ja no passa per la Meuse i ell no sap si som vius. Li portaríeu aquesta carta? A Namur, qualsevol veí sabrà on trobar-lo.',
        ch: [{ t: '«Li portarem. Doneu-me-la.»', go: 'e2', cls: 'em' }, no] };
      N.e2 = { who: 'p', on: () => { accept('carta', P); }, t: 'Déu us ho pagui. Guardeu-la dins la casaca, que no es mulli.', go: 'e3' };
      N.e3 = { who: 'b', t: 'Una carta per a Namur, capità. És un encàrrec, no una ordre: quan hi passem, la donem a qualsevol veí. Ho tens al diari (L), i la brúixola marca Namur amb ❗' + (to ? ', a uns ' + mTo(P, [to.x, to.y]) + ' metres' : '') + '.', go: 'end' };
      N.back = { who: 'p', t: 'Una carta de Givet? És de la mare del vicari! L\'hi duré de seguida. Teniu, per al camí: no és gaire, però és de cor.', on: () => { N.back.fx = reward('carta'); }, go: 'got' };
      N.rem = { who: 'p', t: 'Encara la porteu? A Namur, a qualsevol veí. Que Déu us guiï.', go: 'menu' };
    }
    if (id === 'nen') {
      N.e0 = { who: 'p', t: 'Soldats… perdoneu que us aturi. La meva petita crema de febre des de fa tres dies, i no menja.', go: 'e1' };
      N.e1 = { who: 'p', t: 'A Philippeville hi ha un cirurgià de l\'exèrcit que té escorça de quina, el remei per a les febres. Jo no la puc deixar sola. Si me\'n portéssiu una mica…',
        ch: [{ t: '«Hi anirem. Quant costa?»', go: 'e2', cls: 'em' }, no] };
      N.e2 = { who: 'p', on: () => { accept('nen', P); }, t: 'Dos sous, com a molt. No us els puc tornar ara… però Déu sí, que ho veu tot.', go: 'e3' };
      N.e3 = { who: 'b', t: 'Capità, és un encàrrec, no una ordre. Tres passos: al cirurgià de Philippeville, comprar l\'escorça de quina (2 sous), i tornar-la aquí, a Sautour. Ho tens al diari (L), amb ❗ a la brúixola.', go: 'end' };
      N.back = { who: 'p', t: 'Escorça de quina! Ara sí que s\'adormirà tranquil·la. No us oblidaré mai, a vosaltres els blaus.', on: () => { N.back.fx = reward('nen'); }, go: 'got' };
      N.rem = { who: 'p', t: () => errOf('nen') === 'got' ? 'Ja la teniu? Doneu-me-la, si us plau!' : 'El cirurgià és a Philippeville. Correu, que la nena no millora.', go: errOf('nen') === 'got' ? 'back' : 'menu' };
    }
    if (id === 'collita') {
      N.e0 = { who: 'p', t: 'El blat ja és a punt i els meus fills són a l\'exèrcit… de l\'emperador, per desgràcia. Sol no el segaré mai a temps.', go: 'e1' };
      N.e1 = { who: 'p', t: 'Si teniu dues hores i braços, us donaré pa per a tres dies. És feina de seguida: lligar garbes al camp del costat.',
        ch: [{ t: '«Som-hi: dues hores de garbes.»', go: () => { const h = hour(); return h < e.hours[0] || h > e.hours[1] - 2 ? 'late' : 'e2'; }, cls: 'em' }, no] };
      N.late = { who: 'p', t: 'Ara no, que no s\'hi veu. Torneu entre les set del matí i les quatre de la tarda.', go: 'menu' };
      N.e2 = { who: 'b', on: () => { WD().state().hour += 2; const W = WD().state(); W.errGiver = W.errGiver || {}; W.errGiver.collita = { name: P.name, role: roleName(P), town: P.tname }; N.e2.fx = reward('collita'); },
        t: () => 'La companyia lliga garbes dues hores al sol. Els homes tornen cansats, amb pa per a tres dies i rient: ' + N.e2.fx + '.', go: 'menu' };
    }
    return N;
  }
  function talkCard(P) {
    cur = P; const W = WD().state(), i = hashS(P.name || 'x') + W.day, d = WD().dest();
    const who = { p: { name: P.name, role: roleName(P) + (P.tname ? ' · ' + tr(P.tname) : ''), svg: JOURNAL.portrait(P.role, P.f, hashS(P.name || 'x')) }, b: DLG.BIBERON };
    const er = errandHere(P), N = er ? errNodes(er.id, P) : {};
    const errCh = () => { const q = errandHere(P); if (!q) return null; return { t: q.give ? '«Us veig preocupat. Què us passa?»' : q.remind ? '«Sobre el vostre encàrrec…»' : '❗ ' + ({ vaca: '«Us portem la Blanqueta.»', carta: '«Portem una carta de Givet per al vicari.»', nen: '«Us portem l\'escorça de quina.»' }[q.id] || tr(ERR[q.id].t)), go: q.give ? 'e0' : q.remind ? 'rem' : 'back', cls: 'em' }; };
    const menu = () => [errCh(), { t: '«Què es diu per aquí?»', go: 'rum' }, d ? { t: '«Com s\'arriba a ' + tr(d.name) + '?»', go: 'way' } : null, { t: '«On es pot comprar pa, sabates o pedres?»', go: 'shop' }, { t: '«Adéu.»', go: 'bye', cls: 'dim' }].filter(Boolean);
    const nodes = Object.assign({
      hi: { who: 'p', t: unq(pick(HI[P.role] || HI.walker, i)), get ch() { return menu(); } },
      menu: { who: 'p', t: 'Alguna cosa més, soldats?', get ch() { return menu(); } },
      got: { who: 'p', t: () => 'Que Déu us guardi.', get ch() { return menu(); } },
      rum: { who: 'p', t: () => tr(pick(rumours(P.x, P.y), hashS(P.name || 'x') + W.day * 3 + Math.floor(W.hour))), go: 'menu' },
      way: { who: 'p', t: () => d ? 'Cap a ' + tr(d.name) + '? És ' + SH().way([P.x, P.y], d.x, d.y) + '. No té pèrdua, si no plou.' : 'Aquí tothom va i ningú no arriba.', go: 'menu' },
      shop: { who: 'p', t: () => { const L = []; for (const k of ['baker', 'cobbler', 'armourer', 'surgeon']) { const S = SH().nearestShop(k, [P.x, P.y]); if (S) L.push(tr(SH().kindName(k)).toLowerCase() + ' de ' + tr(S.name) + ', ' + SH().way([P.x, P.y], S.x, S.y)); } return L.length ? 'Teniu ' + L.join('; ') + '.' : 'Aquí no hi ha res a comprar, soldats.'; }, go: 'menu' },
      bye: { who: 'p', t: pick(['Anéu amb Déu.', 'Bon camí, soldats.', 'Que no plogui pel camí.'], i), go: 'end' }
    }, N);
    DLG.run({ who, start: 'hi', nodes });
  }

  // ---------- the spot provider for world.js ----------
  const TALK_R = 10;
  WD() && WD().spot({
    near(t) {
      let best = null;
      for (const P of live) if (P.on && P.role !== 'keeper') { const d = Math.hypot(P.x - t[0], P.y - t[1]); if (d < TALK_R && (!best || d < best.d)) best = { k: 'talk', x: P.x, y: P.y, d: d + 0.5, who: P }; }
      if (cow && errOf('vaca') === 'on') { const d = Math.hypot(cow.x - t[0], cow.y - t[1]); if (d < 12 && (!best || d < best.d)) best = { k: 'cow', x: cow.x, y: cow.y, d }; }
      return best;
    },
    act(o) {
      if (o.k === 'cow') {
        setErr('vaca', 'got'); SFX.ding && SFX.ding();
        DLG.run({ who: { b: DLG.BIBERON }, start: 'a', nodes: { a: { who: 'b', t: 'Aquí la tenim: la Blanqueta! En Lefon li lliga una corda a les banyes i la vaca segueix l\'última fila.', go: 'b' },
          b: { who: 'b', t: 'Ara, cap a Maroilles: la brúixola hi marca ❗. Quan hi siguem, parlem amb el pagès (E).', go: 'end' } } });
        window.JOURNAL && JOURNAL.notify(tr('Pas complert'), tr(ERR.vaca.t), tr('Ara porta-la a Maroilles'));
        return;
      }
      talkCard(o.who);
    },
    hint: o => o.k === 'cow' ? tr('La Blanqueta, la vaca perduda: fes <b>Halte</b> i prem <b>E</b> per lligar-la.') : tr(o.who.name) + ', ' + roleName(o.who) + ': ' + tr('fes <b>Halte</b> i prem <b>E</b> per parlar.') + (errandHere(o.who) ? ' ❗' : ''),
    icons(t) {
      const out = [];
      for (const P of live) if (P.on && Math.hypot(P.x - t[0], P.y - t[1]) < 45 && errandHere(P)) out.push([P.x, P.y, 2.4, '❗', tr(P.name)]);
      if (cow && errOf('vaca') === 'on' && Math.hypot(cow.x - t[0], cow.y - t[1]) < 70) out.push([cow.x, cow.y, 2.2, '❗', tr('La vaca')]);
      return out;
    },
    compass(t) {
      const out = [], q = errTarget(); if (q) out.push(['p', '❗', Math.atan2(q[1] - t[1], q[0] - t[0]), Math.hypot(q[0] - t[0], q[1] - t[1])]);
      return out;
    },
    map(ico) { const q = errTarget(); if (q) ico(q[0], q[1], '❗', '#8a1c1c', 13); },
    legend: () => '❗ ' + tr('encàrrecs de la gent')
  });
  // where an errand leads: the one followed in the diary first (journal.js), else the first under way
  function errTargetOf(id) {
    const s = errOf(id), pl = q => { const p = placeOf(q); return p && [p.x, p.y]; };
    if (id === 'vaca') { if (s === 'on' && cow) return [cow.x, cow.y]; if (s === 'got' || s === 'home') return pl(ERR.vaca.town); }
    if (id === 'carta' && s === 'on') return pl(ERR.carta.to);
    if (id === 'nen') { if (s === 'on') { const S = SH().nearestShop('surgeon', pl(ERR.nen.town) || [0, 0]); return S && [S.x, S.y]; } if (s === 'got') return pl(ERR.nen.town); }
    return null;
  }
  function errTarget() {
    const tk = window.JOURNAL && JOURNAL.tracked();
    if (tk && ERR[tk]) { const q = errTargetOf(tk); if (q) return q; }
    if (tk === 'order') return null;                                       // the order is followed: its star is already there
    for (const id of ['vaca', 'carta', 'nen']) { const q = errTargetOf(id); if (q) return q; }
    return null;
  }

  // ---------- the errands in the diary (journal.js) ----------
  const near = (q, r) => { const t = WD().head(); return q && Math.hypot(q[0] - t[0], q[1] - t[1]) < r; };
  const town = id => { const p = placeOf(id); return p ? tr(p.name) : id; };
  const giverLine = id => { const g = giver(id); return g ? g.name + ', ' + g.role + (g.town ? ' de ' + tr(g.town) : '') : ''; };
  if (window.JOURNAL) {
    JOURNAL.quest({ id: 'vaca', title: ERR.vaca.t, place: () => town(ERR.vaca.town), giver: () => giverLine('vaca'),
      quote: 'La Blanqueta s\'ha escapat del prat aquesta matinada. És blanca, amb una esquella al coll.',
      text: 'Un pagès de Maroilles ha perdut la vaca. Pastura tota sola en un prat de fora del poble. Cal lligar-la i tornar-la a casa: un chasseur la porta amb una corda i segueix l\'última fila.',
      steps: ['Trobar la Blanqueta als prats de fora de Maroilles (❗ a la brúixola).', 'Fer Halte al seu costat i prémer E per lligar-la.', 'Tornar a Maroilles amb la vaca: segueix l\'última fila.', 'Parlar amb el pagès (E) per tornar-li.'],
      step: () => { const s = errOf('vaca'); return !s ? -1 : s === 'on' ? (cow && near([cow.x, cow.y], 14) ? 1 : 0) : s === 'got' ? 2 : s === 'home' ? 3 : 4; },
      target: () => errTargetOf('vaca'), reward: 'Formatge de Maroilles: 2 racions de pa i +4 de moral.' });
    JOURNAL.quest({ id: 'carta', title: ERR.carta.t, place: () => town(ERR.carta.town) + ' → ' + town(ERR.carta.to), giver: () => giverLine('carta'),
      quote: 'El meu fill és vicari a Sant Joan Baptista, a Namur. Doneu-li aquesta carta: és tot el que li puc dir, que som vius.',
      text: 'Una dona de Givet no pot escriure al seu fill perquè el correu ja no passa. La carta l\'ha de rebre qualsevol veí de Namur, que la farà arribar al vicari.',
      steps: ['Marxar fins a Namur (❗ a la brúixola).', 'Fer Halte prop d\'un veí de Namur i donar-li la carta (E).'],
      step: () => { const s = errOf('carta'); return !s ? -1 : s === 'done' ? 2 : near(errTargetOf('carta'), 200) ? 1 : 0; },
      target: () => errTargetOf('carta'), reward: '+5 de moral i 3 sous.' });
    JOURNAL.quest({ id: 'nen', title: ERR.nen.t, place: () => town(ERR.nen.town), giver: () => giverLine('nen'),
      quote: 'La meva petita crema de febre des de fa tres dies. A Philippeville hi ha un cirurgià que té escorça de quina.',
      text: 'Una mare de Sautour no pot deixar la filla malalta. L\'escorça de quina, el remei per a les febres, la ven el cirurgià de l\'exèrcit de Philippeville.',
      steps: ['Anar al cirurgià de Philippeville (❗ a la brúixola).', 'Fer Halte davant del cirurgià, prémer E i comprar l\'escorça de quina (2 sous).', 'Tornar a Sautour i donar-la a la mare (E).'],
      step: () => { const s = errOf('nen'); return !s ? -1 : s === 'on' ? (near(errTargetOf('nen'), 40) ? 1 : 0) : s === 'got' ? 2 : 3; },
      target: () => errTargetOf('nen'), reward: '+8 de moral.' });
    JOURNAL.quest({ id: 'collita', title: ERR.collita.t, place: () => town(ERR.collita.town), giver: () => giverLine('collita'),
      quote: 'El blat està a punt i els meus fills són a l\'exèrcit. Si teniu dues hores i braços…',
      text: 'Un pagès de Tirlemont necessita mans per lligar garbes. Es fa de seguida, de dia: la companyia hi passa dues hores.',
      steps: ['Lligar garbes dues hores al camp del pagès (de 7 a 16 h).'],
      step: () => { const s = errOf('collita'); return s === 'done' ? 1 : -1; },
      target: () => null, reward: '3 dies de pa (4 racions) i +5 de moral; +15 de fatiga.' });
  }

  // ---------- hooks ----------
  const H = window.WORLD_HOOKS;
  if (H) {
    const r0 = H.reset; H.reset = function () {
      r0.apply(this, arguments);
      towns = {}; live = []; TR = null; trT = 30; cow = null; cowS = null;
      roadsBuild();
      if (level && !Array.isArray(level.riders)) level.riders = [];
      if (level) level.wagon = () => (TR && TR.k === 'cart' ? TR.ref : null);
      const L = D().lostCow, s = errOf('vaca');
      if (L && level && level.animals) {
        let best = null; for (const a of level.animals) if (a.k === 'cow') { const d = Math.hypot(a.x - L[0], a.y - L[1]); if (!best || d < best.d) best = { a, d }; }
        if (best && best.d < 12) {
          cow = best.a;
          if (s === 'got') cowJump = true;
          else if (s === 'home' || s === 'done') { const p = placeOf(ERR.vaca.town); if (p) { cow.x = cow.x0 = p.x + p.r + 12; cow.y = cow.y0 = p.y; } cow = null; }
        }
      }
    };
    const t0 = H.tick; H.tick = function (dt, h) { t0.apply(this, arguments); if (WD().inWorld() && !WD().cardOn()) tick(dt, h); };
  }

  // the shops' hooks: the sick child's remedy at the surgeon's
  window.PEOPLE = {
    wares: S => (S.kind === 'surgeon' && errOf('nen') === 'on') ? [['remei', ERR.nen.buy, ERR.nen.price, {}, 1]] : [],
    bought: (w) => { if (w[0] === 'remei') setErr('nen', 'got'); },
    rumours,
    live: () => live, traffic: () => TR, cow: () => cow, talk: P => talkCard(P), errands: ERR
  };
})();
