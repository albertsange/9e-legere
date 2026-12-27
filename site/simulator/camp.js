// 9e Simulator · web3d prototype: the camp as the centre of the company's life (owner, 26 December 2026: «vull que
// incorporis el campament com a centre neuràlgic de tot: allà es pot practicar instrucció, per ser més eficient al
// combat, practicar costura per cosir els hàbits, sabateria…, has de crear receptes, la cuina també s'ha de poder fer
// només al campament i poder-la levejar»). docs/CAMP_AND_MISSIONS.md.
//
// The work is done by men, in the camp's own time (owner, 27 December 2026: «que es destinessin x homes per x tasques
// durant x hores… i el jugador ho pot veure mentre ho fan»). No hour is ever jumped:
// - A task (W.work.jobs) takes its materials, its men, chosen by name, and as many hours as those men need. It goes on
//   while the clock runs and the camp is awake; at night and on the march it waits, half done, with the same men.
// - Each man has his own skill at each trade (company.js: m.of). A good hand does in an hour what a new one does in three;
//   everybody learns by working, and sooner beside a better man. A hard piece needs one man who knows it.
// - The men go to their places and are seen at work (bivouac.js walks them, crowd.js/workclips.js move them): the tailors, the
//   cobblers, the armourers, the infirmary, the kitchens; the fatigue parties walk out of the camp and come back loaded.
// - The drill: three exercises played in front of the camp by eight chosen men, who then practise for the rest of the
//   hour. What each man learns is his; the company's mean goes into the missions (CAMP3D.toMission).
// - The clock at the camp runs at ×1, ×4 or ×16, at the player's choice (T).
// The cooking is done only here. The texts are in Catalan; the English is in i18n/en.json.
(() => {
  'use strict';
  const tr = s => (typeof i18nTr === 'function' ? i18nTr(s) : s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
  const WD = () => window.WORLD, IL = () => window.INTERLUDE, CO = () => window.COMPANY, BV = () => window.BIVOUAC, IT = () => window.ITEMS;
  const W = () => WD().state();
  const say = (t, ms = 5000) => IL() && IL().sayNow('biberon_assenyala', t, ms);

  // ---------- the trades ----------
  const EFF = [0.5, 0.75, 1, 1.35, 1.75];                                   // what a man of each level does in an hour of work
  const DAWN = 5, DUSK = 21, SPEEDS = [1, 4, 16];                           // the hours of light for the work (the kitchen has its fires); the camp's clock
  const TIRE = 7;                                                           // the fatigue of an hour's work (the rest at the halt gives 4.5 back, world.js)
  const SK = {
    cus: { n: 'Costura', ico: 'tailor', d: 'Els sastres de la companyia: apedaçar, filar, tenyir i cosir peces noves.' },
    sab: { n: 'Sabateria', ico: 'cobbler', d: 'Greix, soles i tatxes. Sense sabates no hi ha marxa.' },
    arm: { n: 'Armeria', ico: 'armourer', d: 'Els fusells nets, les pedres a lloc i les cartutxeres plenes.' },
    cuina: { n: 'Cuina', ico: 'kitchen', d: 'L\'olla de cada esquadra. Un plat calent aixeca els homes i els fa rendir més a la missió de l\'endemà.' },
    cur: { n: 'Infermeria', ico: 'surgeon', d: 'Un banc net, aigua tèbia i unes mans que en sàpiguen.' },
    par: { n: 'Partides', ico: 'pickup', d: 'Uns quants homes surten a buscar el que falta i tornen carregats. Cada partida, un cop per dia.' },
    car: { n: 'Càrrega en dotze temps', ico: 'drill' }, tir: { n: 'Tir al blanc', ico: 'drill' }, esc: { n: 'Escola de peloton', ico: 'drill' }
  };
  const DRL = { car: 1, tir: 1, esc: 1 }, TRADES = ['cus', 'sab', 'arm', 'cuina', 'cur', 'par'];
  const RANK = ['Novell', 'Aprenent', 'D\'ofici', 'Hàbil', 'Mestre'];
  const day = () => { const w = W(); if (!w.campD) w.campD = {}; return w.campD; };   // since the last night: { hot, par: {}, cure: [] }
  const work = () => { const w = W(); if (!w.work) w.work = { n: 0, jobs: [] }; return w.work; };
  const jobs = () => work().jobs;
  const men = () => CO().men();
  // the drill of the company: the mean of what its men have learnt
  const xp = k => { const M = men(); return M.reduce((t, m) => t + ((m.of && m.of[k]) || 0), 0) / Math.max(1, M.length); };
  const lvl = k => DRL[k] ? CO().steps(k).filter(v => xp(k) >= v).length : Math.max(1, ...men().filter(CO().present).map(m => CO().skill(m, k)));
  const eff = (m, k) => EFF[CO().skill(m, k) - 1] * (m.fa > 70 ? 0.7 : 1) * (m.cd || m.hp < 45 ? 0.75 : 1);
  const now = () => W().day * 24 + W().hour, tod = () => ((W().hour % 24) + 24) % 24;
  const hhmm = h => String(Math.floor(((h % 24) + 24) % 24)).padStart(2, '0') + ':' + String(Math.floor(((h % 1) + 1) % 1 * 60)).padStart(2, '0');
  // the morning after (bivouac.js, or a night in a town): what was left to tan is ready
  function slept() {
    const w = W(), d = day(), c = d.cure || []; w.campD = {};
    for (const [id, n] of c) IT().add(id, n);
    if (c.length) setTimeout(() => WD().toast(c.map(([id, n]) => '<b>' + n + ' × ' + tr(IT().I[id].n) + '</b>').join(' · ') + ' ' + tr('ja és a punt.'), 5000), 3000);
  }

  // ---------- the recipes ----------
  // k: the trade · l: the level one of its men must have · h: hours of a trained man for each piece · c: how many hands fit on
  // a piece · t: hours it cannot be hurried under (the fire, the dye) · one: a single piece of work for the whole company ·
  // in: [[id, n]…] («a|b»: either) · out: [id, n] · go: what the work does (→ text) · ok/no: when there is use for it ·
  // hot: a meal { pa, mor, fat, hp, ill, fed } · a: how the men work (st: at the table, si: on the stools)
  const mend = (keys, base) => l => { CO().mendAll(keys, base + 5 * (l - 1)); return tr('Tota la companyia, una mica més ben equipada.'); };
  const R = [
    { id: 'pedacos', k: 'cus', l: 1, h: 12, c: 6, one: 1, n: 'Apedaçar la roba', d: 'Pedaços i costures a casaques, armilles, calces i polaines de tothom.', in: [['bluecloth|greycloth|linen|pelts', 1], ['thread', 1]], go: mend(['sk', 'hb', 'ar', 'ca', 'po', 'ct'], 18) },
    { id: 'desfer', k: 'cus', l: 1, h: 2, c: 1, n: 'Desfer una casaca vella', d: 'Del drap gastat encara se\'n treuen un bon tros i el fil de les costures.', in: [['oldcoat', 1]], out: ['greycloth', 1], out2: ['thread', 1] },
    { id: 'filar', k: 'cus', l: 1, h: 3, c: 1, n: 'Filar la llana', d: 'Amb el fus, com a casa: de la llana de les cledes en surt fil per cosir.', in: [['wool', 1]], out: ['thread', 2] },
    { id: 'benes', k: 'cus', l: 1, h: 1.5, c: 1, n: 'Fer benes i draps de fil', d: 'Tela neta, tallada en tires i enrotllada.', in: [['linen', 1]], out: ['bandage', 2] },
    { id: 'mitjons', k: 'cus', l: 1, h: 5, c: 1, n: 'Mitjons de punt', d: 'Quatre agulles i paciència vora el foc.', in: [['wool', 1]], out: ['socks', 2] },
    { id: 'camisa', k: 'cus', l: 2, h: 6, c: 1, n: 'Camisa de lli', d: 'La peça que toca la pell: neta, evita la febre.', in: [['linen', 1], ['thread', 1]], out: ['shirt', 1] },
    { id: 'polaines', k: 'cus', l: 2, h: 5, c: 1, n: 'Polaines', d: 'De drap gruixut, amb botonada al costat: guarden la sabata del fang.', in: [['greycloth', 1], ['thread', 1]], out: ['gaiters', 2] },
    { id: 'tenyir', k: 'cus', l: 2, h: 2, c: 2, t: 4, n: 'Tenyir drap de blau', d: 'Un banc de pastell i el drap gris surt blau de casaca.', in: [['greycloth', 1], ['woad', 1]], out: ['bluecloth', 1] },
    { id: 'teixir', k: 'cus', l: 3, h: 14, c: 2, n: 'Teixir i abatanar drap', d: 'Un teler de cintura i un cossi: tres velles de llana fan un tall de drap de capot.', in: [['wool', 3]], out: ['greycloth', 1] },
    { id: 'capot', k: 'cus', l: 3, h: 12, c: 2, n: 'Capot', d: 'Dos talls de drap gris, gruixut i ample, per a les nits de guàrdia.', in: [['greycloth', 2], ['thread', 1]], out: ['greatcoat', 1] },
    { id: 'casaca', k: 'cus', l: 3, h: 16, c: 2, n: 'Casaca de chasseur', d: 'La feina més difícil: drap blau, folre de lli, vius blancs i quatre dotzenes de botons.', in: [['bluecloth', 2], ['linen', 1], ['thread', 1]], out: ['habit', 1] },

    { id: 'greix', k: 'sab', l: 1, h: 4, c: 4, one: 1, n: 'Engreixar les sabates', d: 'Sèu calent al cuir: no hi entra l\'aigua i no s\'esquerda.', in: [['tallow', 1]], go: mend(['sh'], 18) },
    { id: 'soles', k: 'sab', l: 1, h: 12, c: 4, one: 1, n: 'Posar soles i cosir corretges', d: 'Mitges soles amb tatxes, i les corretges de les motxilles.', in: [['leather', 1], ['nails', 1]], go: mend(['sh', 'mx'], 25) },
    { id: 'adobar', k: 'sab', l: 1, h: 5, c: 2, t: 2, n: 'Adobar una pell', d: 'Rascar-la, greixar-la i fumar-la. Serà cuir demà al matí.', in: [['deerhide|pelts', 1], ['tallow', 1]], cure: ['leather', 2] },
    { id: 'sabates', k: 'sab', l: 2, h: 8, c: 1, n: 'Un parell de sabates', d: 'Dretes, iguals per als dos peus, com les de l\'ordenança.', in: [['leather', 1], ['nails', 1], ['thread', 1]], out: ['shoes', 1] },
    { id: 'ferrades', k: 'sab', l: 4, h: 18, c: 3, n: 'Tres parells de sabates ferrades', d: 'Un bon taller les fa de tres en tres, sense malgastar cuir.', in: [['leather', 2], ['nails', 2], ['thread', 1]], out: ['shoes', 3] },

    { id: 'netejar', k: 'arm', l: 1, h: 8, c: 6, one: 1, n: 'Netejar els fusells', d: 'Desmuntar el pany, bufar l\'oïda i treure el rovell del canó.', in: [], go: mend(['mu'], 10) },
    { id: 'greixar', k: 'arm', l: 2, h: 10, c: 6, one: 1, n: 'Revisar i greixar els panys', d: 'Amb l\'estoig de neteja es fa la feina ben feta.', in: [['oilkit', 1]], go: mend(['mu'], 25) },
    { id: 'pedres', k: 'arm', l: 1, h: 1, c: 2, one: 1, n: 'Repartir les pedres de foguer', d: 'Una pedra nova a qui no en té.', in: [], ok: () => CO().stock.get('flints') > 0 && men().some(m => m.fl < 1), no: 'Tothom en té, o el magatzem és buit.', go: () => { CO().act.allFlints(); CO().sync(); return tr('Cap fusell sense pedra.'); } },
    { id: 'cartutxos', k: 'arm', l: 2, h: 4, c: 3, n: 'Fer cartutxos', d: 'Fondre plom, embolicar i doblegar. Serveixen per a l\'exercici de tir i per a les partides.', in: [['powder', 1], ['lead', 1]], out: ['cartridges', 2] },

    { id: 'peus', k: 'cur', l: 1, h: 3, c: 3, one: 1, n: 'Curar els peus nafrats', d: 'Aigua tèbia, sèu i draps nets.', in: [['tallow|bandage', 1]], sick: m => m.cd === 'peus', ok: () => CO().ill(['peus']) > 0, no: 'Ningú no té els peus nafrats.', go: () => { CO().treat(['peus']); return tr('Els peus, curats.'); } },
    { id: 'ferides', k: 'cur', l: 1, h: 3, c: 3, one: 1, n: 'Canviar els embenats', d: 'Els homes més febles recuperen forces.', in: [['bandage', 1]], sick: m => m.hp < 70, ok: () => men().some(m => CO().present(m) && m.hp < 70), no: 'Tothom està prou fort.', go: () => { for (const m of men()) if (CO().present(m) && m.hp < 70) m.hp = Math.min(100, m.hp + 20); CO().sync(); return tr('Els més febles tenen millor cara.'); } },
    { id: 'febre', k: 'cur', l: 1, h: 2, c: 2, t: 2, one: 1, n: 'Tisana per a la febre i els refredats', d: 'Camamilla, saüc i mel si n\'hi ha. I flassades.', in: [['herbs', 1]], sick: m => m.cd === 'febre' || m.cd === 'refredat', ok: () => CO().ill(['febre', 'refredat']) > 0, no: 'Ningú no té febre.', go: () => { CO().treat(['febre', 'refredat']); return tr('La febre ha baixat.'); } },

    { id: 'sopa', k: 'cuina', l: 1, h: 2.5, c: 3, t: 1.5, one: 1, pic: 'd_soup', n: 'Sopa de pa i cols', d: 'La sopa de cada dia: aigua, cols, naps i una ració de pa.', in: [['bread', 1], ['cabbage', 1]], hot: { mor: 5, fat: 5, hp: 4, fed: 1 } },
    { id: 'truita', k: 'cuina', l: 1, h: 2, c: 3, t: 1, one: 1, pic: 'd_omelette', n: 'Truita de bolets', d: 'Els ous de les granges i els bolets del bosc.', in: [['eggs', 1], ['mushrooms', 1]], hot: { pa: 1, mor: 6, fat: 4, hp: 4, fed: 1 } },
    { id: 'rostit', k: 'cuina', l: 1, h: 4, c: 3, t: 3, one: 1, pic: 'd_roast', n: 'Rostit de caça', d: 'A l\'ast sobre les brases, amb un pessic de sal.', in: [['venison|hare', 1], ['salt', 1]], hot: { pa: 1, mor: 9, fat: 5, hp: 7, fed: 1 } },
    { id: 'pa', k: 'cuina', l: 2, h: 3, c: 2, t: 1.5, pic: 'd_flatbread', n: 'Pa a les brases', d: 'Coques de farina i sal sobre una pedra calenta. Es guarden.', in: [['flour', 1], ['salt', 1]], out: ['bread', 4] },
    { id: 'brou', k: 'cuina', l: 2, h: 3, c: 3, t: 2.5, one: 1, pic: 'd_broth', n: 'Brou per als malalts', d: 'Fluix i calent, amb herbes: refà els homes febles.', in: [['cabbage', 1], ['herbs', 1], ['hare|ham|venison', 1]], hot: { mor: 4, fat: 4, hp: 18, ill: ['refredat', 'febre'], fed: 1 } },
    { id: 'estofat', k: 'cuina', l: 2, h: 5, c: 3, t: 4, one: 1, pic: 'stew', n: 'Estofat de cérvol', d: 'Quatre hores de foc lent. La millor olla del regiment.', in: [['venison', 1], ['cabbage', 1], ['salt', 1]], hot: { pa: 2, mor: 12, fat: 8, hp: 8, fed: 2 } },
    { id: 'civet', k: 'cuina', l: 3, h: 5, c: 3, t: 3.5, one: 1, pic: 'd_civet', n: 'Civet de llebre', d: 'La llebre amb la seva salsa i un raig d\'aiguardent.', in: [['hare', 1], ['cabbage', 1], ['brandy', 1]], hot: { pa: 1, mor: 15, fat: 8, hp: 8, fed: 2 } },
    { id: 'galetes', k: 'cuina', l: 3, h: 3, c: 2, t: 1, pic: 'biscuits', n: 'Galetes de mel', d: 'Duren setmanes a la motxilla: es reparteixen quan la marxa es fa llarga.', in: [['flour', 1], ['honey', 1], ['eggs', 1]], out: ['biscuits', 3] },
    { id: 'olla', k: 'cuina', l: 4, h: 6, c: 3, t: 4, one: 1, pic: 'd_ardennes', n: 'Olla de les Ardenes', d: 'Pernil fumat, cols, naps i bolets. Se n\'olora des de l\'altra riba.', in: [['ham', 1], ['cabbage', 1], ['mushrooms', 1]], hot: { pa: 2, mor: 18, fat: 12, hp: 12, fed: 2 } }
  ];
  const RR = Object.fromEntries(R.map(r => [r.id, r]));
  const pick = id => id.split('|').find(q => IT().count(q) > 0) || id.split('|')[0];
  // the materials of q pieces: [[[id, n]…]…] by the piece, or null when the store does not reach
  function bill(r, q) {
    const c = {}, have = id => (c[id] === undefined ? (c[id] = IT().count(id)) : c[id]), L = [];
    for (let i = 0; i < q; i++) { const U = []; for (const [ids, n] of r.in) { const id = ids.split('|').find(x => have(x) >= n); if (!id) return null; c[id] -= n; U.push([id, n]); } L.push(U); }
    return L;
  }
  const maxQ = r => { if (r.one) return 1; let q = 1; while (q < 10 && bill(r, q + 1)) q++; return q; };
  const hotNow = () => (day().hot || 0) + jobs().filter(J => J.r && RR[J.r].hot).length;
  // why a recipe cannot be ordered now ('' when it can)
  function why(r) {
    if (r.hot && hotNow() >= 2) return tr('Avui ja han menjat calent dos cops, o ja és al foc.');
    if (r.one && jobs().some(J => J.r === r.id)) return tr('Ja s\'hi està treballant.');
    if (r.k === 'cuina' && !(BV().state && BV().state.fires.some(F => F.lit))) return tr('Cap foc encès.');
    if (!bill(r, 1)) return tr('Falta material.');
    if (r.ok && !r.ok()) return tr(r.no);
    if (!men().some((m, i) => CO().skill(m, r.k) >= r.l && status(i) !== 'hosp')) return tr('Cal un home de nivell {N}.').replace('{N}', r.l);
    return '';
  }
  function eat(m, l) {
    const S = W().stats, k = 1 + 0.12 * (l - 1), w = W();
    for (const q of men()) if (CO().present(q)) { q.mo = clamp(q.mo + m.mor * k, 0, 100); q.fa = clamp(q.fa - m.fat * k, 0, 100); q.hp = clamp(q.hp + m.hp * k, 0, 100); } if (m.ill) CO().treat(m.ill); w._agg = null; CO().sync();
    if (m.pa) S.pa = clamp(S.pa + m.pa, 0, 12);
    w.fed = { d: w.day, n: m.fed };
    return '+' + Math.round(m.mor * k) + ' ' + tr('de moral') + ' · −' + Math.round(m.fat * k) + ' ' + tr('de fatiga') + (m.pa ? ' · +' + m.pa + ' ' + tr('racions') : '');
  }
  // one piece of a recipe is finished by hands whose best has the level l: what it gives
  function piece1(r, l) {
    let t = '';
    if (r.hot) { day().hot = (day().hot || 0) + 1; t = eat(r.hot, l); }
    if (r.go) t = r.go(l);
    for (const o of [r.out, r.out2]) if (o) { IT().add(o[0], o[1]); t += (t ? ' · ' : '') + '+' + o[1] + ' ' + tr(IT().I[o[0]].n); }
    if (r.cure) { (day().cure = day().cure || []).push(r.cure); t = tr('Demà al matí') + ': +' + r.cure[1] + ' ' + tr(IT().I[r.cure[0]].n); }
    if (H.made) for (const f of H.made) f(r.id);
    return t;
  }
  function make(id) {                                                       // a piece at once, with no men nor hours (the probes' own)
    const r = RR[id], L = r && bill(r, 1); if (!L) return ''; for (const [i, n] of L[0]) IT().take(i, n); const t = piece1(r, lvl(r.k)); WD().save(); return t;
  }
  const H = { made: [] };                                                   // for the errands that ask for something made at the camp

  // ---------- the fatigue parties ----------
  const reg = () => { const h = WD().head(), B = window.V3D_BIOMES; return B && B.active() ? B.name(h[0], h[1]) : 'bocage'; };
  const field = () => { const d = window.WALK_OPEN && WALK_OPEN.mon1, h = WD().head(); return d && d.posts.find(p => typeof CAMP_PROG !== 'undefined' && CAMP_PROG[p.mission] && Math.hypot(p.x - h[0], p.y - h[1]) < 700); };
  const PART = [
    { id: 'bosc', n: 'Al bosc, per llenya', s: 'Al bosc', d: 'Amb destrals i cistells. Porten llenya i el que el bosc dona.', h: 6,
      get: u => [['firewood', 2], [u(['mushrooms', 'mushrooms', 'herbs', 'berries', 'honey']), 1], [u(['tallow', 'herbs', 'mushrooms']), 1]] },
    { id: 'granges', n: 'A les granges del voltant', s: 'A les granges', d: 'Un cop de mà a l\'era i una ració de pa, a canvi del que tinguin.', h: 8, need: [['bread', 1]],
      get: u => [['cabbage', 1], [u(['wool', 'wool', 'linen', 'flour']), u([1, 2])], [u(['eggs', 'flour', 'linen', 'salt', 'tallow']), 1]] },
    { id: 'camp', n: 'Al camp de batalla més proper', s: 'Al camp de batalla', d: 'Casaques, plom i corretges que ningú no ha recollit. Primer es dona sepultura als morts.', h: 8, ok: () => !!field(), no: 'No hem guanyat cap batalla prop d\'aquí.',
      get: u => [['oldcoat', u([1, 2])], ['lead', 1], [u(['leather', 'buttons', 'powder', 'thread']), 1]] }
  ];
  const PP = Object.fromEntries(PART.map(p => [p.id, p]));
  const lateP = h => { const t = tod(); return t < DAWN || t + h > DUSK; };  // they must be back by daylight
  const whyP = p => (day().par || {})[p.id] ? tr('Avui ja hi han anat.') : p.ok && !p.ok() ? tr(p.no) : (p.need || []).some(([i, n]) => IT().count(i) < n) ? tr('Falta material.') : lateP(2) ? tr('Ja és tard: no tornarien amb llum.') : '';
  const lootOf = (p, L) => {                                                // three things; good hands, or many, find some more
    const u = a => a[Math.floor(Math.random() * a.length)], G = p.get(u), x = Math.floor(L.reduce((t, m) => t + CO().skill(m, 'par') - 1, 0) / 3) + (L.length > 4 ? 1 : 0);
    for (let i = 0; i < Math.min(3, x); i++) { const g = p.get(u); G.push(g[1 + i % 2]); }
    const O = {}; for (const [i, n] of G) O[i] = (O[i] || 0) + n; return Object.entries(O);
  };

  // ---------- the men and their tasks ----------
  // free · busy (a task) · guard · ill (fever, or too weak: they rest) · hosp
  const jobOf = i => jobs().find(J => J.men.includes(i));
  const guardOf = i => { const B = BV().state; return !!B && B.guards.some(q => q.i === i); };
  function status(i) { const m = men()[i]; return !CO().present(m) ? 'hosp' : m.cd === 'febre' || m.hp < 25 ? 'ill' : jobOf(i) ? 'busy' : guardOf(i) ? 'guard' : 'free'; }
  const kOf = J => J.r ? RR[J.r].k : J.p ? 'par' : J.d;                     // the skill a task asks for
  const nameOf = J => J.r ? RR[J.r].n : J.p ? PP[J.p].s : SK[J.d].n;
  const level1 = J => J.r ? RR[J.r].l : 1;
  const crew = J => J.men.map(i => men()[i]).filter(Boolean);
  const able = (J, L) => L.some(m => CO().skill(m, kOf(J)) >= level1(J));
  // the pieces an hour of these men gives
  function rate(J, L) {
    if (!L.length || !able(J, L)) return 0;
    const s = L.reduce((t, m) => t + eff(m, kOf(J)), 0); if (J.p) return s / PP[J.p].h; if (J.d) return 1;
    const r = RR[J.r], left = Math.max(1, Math.ceil(J.q - (J.u || 0))), one = s / r.h; return r.t ? Math.min(one, Math.min(left, Math.max(1, Math.floor(L.length / r.c))) / r.t) : one;
  }
  // the hours of work left (h) as the moment it will be done: the nights are slept
  const leftH = J => { const v = rate(J, crew(J)); return v ? (J.q - J.u) / v : Infinity; };
  function until(h, fire) {
    if (!isFinite(h)) return '';
    let t = now(), d0 = W().day; if (!fire) for (let i = 0; i < 40; i++) { const c = ((t % 24) + 24) % 24; if (c < DAWN) t += DAWN - c; else if (c >= DUSK) t += 24 - c + DAWN; const f = DUSK - ((t % 24) + 24) % 24; if (h <= f) break; h -= f; t += f; }
    t += h; const n = Math.floor(t / 24) - d0; return n < 1 ? tr('cap a les') + ' ' + hhmm(t) : n === 1 ? tr('demà cap a les') + ' ' + hhmm(t) : tr('d\'aquí a {N} dies').replace('{N}', n);
  }
  const hrs = h => !isFinite(h) ? '—' : h < 1 ? Math.max(5, Math.round(h * 12) * 5) + ' min' : (h < 10 ? (Math.round(h * 2) / 2).toString().replace('.', typeof I18N !== 'undefined' && I18N.lang && I18N.lang !== 'ca' ? '.' : ',') : Math.round(h)) + ' h';
  const capOf = o => o.k === 'p' ? 6 : o.k === 'd' ? 8 : Math.min(8, RR[o.id].c * (o.q || 1));
  const minOf = o => o.k === 'p' ? 3 : o.k === 'd' ? 4 : 1;

  // a new task: { k: 'r' | 'p' | 'd', id, q, men: [the roll's places] }. '' when it starts, or why not
  function order(o) {
    const L = o.men.filter(i => status(i) === 'free' && !(o.k === 'd' && drilled(men()[i], o.id))), r = o.k === 'r' && RR[o.id], p = o.k === 'p' && PP[o.id];
    if (L.length < minOf(o)) return tr('Falten homes.');
    const J = { id: ++work().n, q: 1, u: 0, men: L.slice(0, capOf(o)), t0: now() };
    if (r) {
      const no = why(r); if (no) return no; J.r = r.id; J.q = r.one ? 1 : clamp(o.q || 1, 1, 10);
      if (!able(J, crew(J))) return tr('Cal un home de nivell {N}.').replace('{N}', r.l);
      const b = bill(r, J.q); if (!b) return tr('Falta material.'); J.in = b; for (const U of b) for (const [i, n] of U) IT().take(i, n);
    } else if (p) {
      const no = whyP(p); if (no) return no; J.p = p.id; const h = 1 / rate(J, crew(J)); if (lateP(h + 0.4)) return tr('Ja és tard: no tornarien amb llum.');
      J.in = [p.need || []]; for (const [i, n] of J.in[0]) IT().take(i, n); (day().par = day().par || {})[p.id] = 1; J.ph = 'go';
    } else {
      const D1 = DR.find(d => d.id === o.id), no = whyD(D1); if (no) return no; J.d = o.id; J.in = [D1.in]; for (const [i, n] of D1.in) IT().take(i, n);
    }
    jobs().push(J); if (J.d) startDrill(J); else for (const i of J.men) send(i, J);
    WD().save(); window.SFX && SFX.click && SFX.click(); return '';
  }
  // the men of a running task are changed (not a party's, once it is out)
  function recrew(J, L) {
    L = L.filter(i => J.men.includes(i) || status(i) === 'free').slice(0, capOf({ k: 'r', id: J.r, q: J.q })); if (!L.length) return tr('Falten homes.');
    if (!L.some(i => CO().skill(men()[i], kOf(J)) >= level1(J))) return tr('Cal un home de nivell {N}.').replace('{N}', level1(J));
    const old = J.men; J.men = L; for (const i of old) if (!L.includes(i)) free(i); for (const i of L) if (!old.includes(i)) send(i, J); WD().save(); return '';
  }
  // the task is left: the materials of the pieces that are not finished go back to the store
  function cancel(J) {
    const k = jobs().indexOf(J); if (k < 0) return;
    if (J.d) { closeDrill(J); return; }
    if (J.p) { if (J.ph === 'go' && !J.men.some(i => { const q = man(i); return q && q.out; })) delete (day().par || {})[J.p]; recall(J); return; }
    giveBack(J); jobs().splice(k, 1); for (const i of J.men) free(i); WD().save();
  }
  const giveBack = J => { for (const U of (J.in || []).slice(J.r ? Math.floor(J.u) : 0)) for (const [i, n] of U) IT().add(i, n); };
  function close(J, text) {
    const k = jobs().indexOf(J); if (k >= 0) jobs().splice(k, 1); for (const i of J.men) free(i);
    if (text) WD().toast('✓ <b>' + tr(nameOf(J)) + '</b>' + (J.q > 1 ? ' ×' + J.q : '') + '<br>' + text, 5500);
    window.SFX && SFX.ding && SFX.ding(); WD().save();
  }

  // ---------- the men at their places (bivouac.js walks them there) ----------
  // The workshop's own places, along its door (x) and across it (z): behind the table, standing, and on the stools before it.
  const SEAT = [[2.0, -0.62, 1], [-0.82, 0, 0], [2.0, 0.62, 1], [-0.82, -0.78, 0], [2.25, 1.75, 1], [-0.82, 0.78, 0], [2.25, -1.75, 1], [3.2, 0, 1]];
  const SEAT_BACK = 0.29;                                                      // the stool stands behind the feet of the man who sits on it (workclips.js)
  const ACTS = { cus: ['table', 'sew'], sab: ['table', 'cobble'], arm: ['table', 'clean'], cur: ['table', 'tend'] };
  const SITS = { pedacos: 1, camisa: 1, polaines: 1, capot: 1, casaca: 1, mitjons: 1, filar: 1, greix: 1, soles: 1, sabates: 1, ferrades: 1, netejar: 1, greixar: 1, peus: 1, ferides: 1, febre: 1 };
  const man = i => { const B = BV().state; return B && B.men[i]; };
  const fireOf = J => { const B = BV().state, L = jobs().filter(j => j.r && RR[j.r].k === 'cuina'); return B.fires[Math.max(0, L.indexOf(J)) % B.fires.length]; };
  function place(q, J) {                                                     // a free place for the man at his task: { x, y, h, act }
    const B = BV().state, taken = B.men.filter(o => o !== q && o.seat).map(o => o.seat.key), k = kOf(J), key = n => k + ':' + n;
    if (k === 'cuina') {
      const F = fireOf(J), id = B.fires.indexOf(F), n = Math.max(1, F.n || 6);
      for (let i = 0; i < 9; i++) { const kk = 'f' + id + ':' + i; if (taken.includes(kk)) continue; const cook = i % 9 === 0, a = F.a0 + (i + 0.5) * TAU / n + (i >= n ? 0.3 : 0), r = cook ? 0.92 : F.r0 + (i >= n ? 2.1 : 1.15);
        const x = F.x + Math.cos(a) * r, y = F.y + Math.sin(a) * r; return { key: kk, x, y, h: Math.atan2(F.y - y, F.x - x), act: cook ? 'stir' : 'peel' }; }
    }
    const S = B.shops.find(o => o.k === k); if (!S) return null;
    const sit = SITS[J.r], L = SEAT.map((s, n) => [s, n]).sort((a, b) => sit ? b[0][2] - a[0][2] : a[0][2] - b[0][2]);
    for (const [s, n] of L) { if (taken.includes(key(n))) continue; const p = BV().lp(S, s[0], s[1]), o = { key: key(n), x: p.x, y: p.y, act: ACTS[k][s[2]] };
      if (k === 'cur' && s[2]) { const c = BV().lp(S, s[0] + SEAT_BACK + 0.62, s[1]); o.x = c.x; o.y = c.y; o.h = Math.atan2(p.y - c.y, p.x - c.x); const f = BV().lp(S, s[0] + SEAT_BACK, s[1]); o.pat = { x: f.x, y: f.y, h: S.door, n }; if (s[2]) o.stool = p; return o; }   // he kneels before the sick man on the stool
      else o.h = s[2] ? S.door - s[1] * 0.28 : S.door;
      if (s[2]) o.stool = { x: p.x - Math.cos(o.h) * SEAT_BACK, y: p.y - Math.sin(o.h) * SEAT_BACK }; return o; }
    return null;
  }
  // the man to his task, from wherever he is; or back to the fire
  function send(i, J) {
    const q = man(i); if (!q || !BV().open()) return; q.task = J.id;
    if (J.p) { const B = BV().state, X = B.exit, n = J.men.indexOf(i), c = Math.cos(X.h), s = Math.sin(X.h), off = (n % 2 ? 0.45 : -0.45), lag = Math.floor(n / 2) * 1.3; q.seat = null; q.act = '';
      BV().go(q, [{ x: X.x0 - c * lag - s * off, y: X.y0 - s * lag + c * off }, { x: X.x1 - s * off, y: X.y1 + c * off }]); return; }
    if (J.d) return;
    const s = q.seat = place(q, J); if (!s) { q.act = ''; return; } q.act = s.act; if (s.stool) BV().stool(s.stool); BV().go(q, [{ x: s.x, y: s.y, h: s.h }]);
    const r = RR[J.r]; if (s.pat && r.sick) { const c = BV().state.men.find(o => !o.task && !o.pat && !BV().state.guards.includes(o) && r.sick(men()[o.i])); if (c) { c.pat = J.id; c.act = 'patient'; BV().go(c, [s.pat]); } }
  }
  function free(i) {
    const q = man(i); if (!q) return; q.task = 0; q.seat = null; q.load = false; q.drill = false; delete q.m.armed; q.m.ld = 1; home(q);
  }
  function home(q) { q.pat = 0; q.act = ''; if (BV().open() && q.ring && !BV().state.guards.includes(q) && !q.out) { q.act = 'rest'; BV().go(q, [q.ring]); } }
  // where bivouac.js sends a man when the camp wakes or has just been made: to his task, or null (the fire)
  function placeAll() { const B = BV().state; if (!B) return; for (const q of B.men) { q.seat = null; q.pat = 0; q.task = 0; } for (const J of jobs()) if (J.r) for (const i of J.men) send(i, J); }

  // ---------- the parties out and back ----------
  function back(J) {                                                         // they come into sight again and walk to the fires with what they found
    J.ph = 'back'; const B = BV().state, X = B.exit; J.men.forEach((i, n) => { const q = man(i); if (!q) return; const s = Math.sin(X.h), c = Math.cos(X.h), off = n % 2 ? 0.45 : -0.45, lag = Math.floor(n / 2) * 1.4;
      if (q.out) { q.out = false; q.x = X.x1 + c * lag - s * off; q.y = X.y1 + s * lag + c * off; q.h = X.h + Math.PI; q.m.x = q.x; q.m.y = q.y; } q.load = J.loot ? J.p === 'bosc' ? 'wood' : 'sack' : false;
      const t = J.p === 'bosc' ? B.fires[0].pile : B.store; BV().go(q, [{ x: X.x0 - s * off, y: X.y0 + c * off }, { x: t.x + Math.cos(n * TAU / J.men.length) * 1.5, y: t.y + Math.sin(n * TAU / J.men.length) * 1.5 }]); });
  }
  function recall(J) { if (J.ph === 'back') return; J.loot = null; if (J.in) for (const [i, n] of J.in[0]) IT().add(i, n); J.in = [[]]; back(J); }
  const away = () => jobs().filter(J => J.p);
  function partyTick(J, dh) {
    const L = J.men.map(man).filter(Boolean); if (!L.length) return;
    if (J.ph === 'go') { for (const q of L) if (!q.out && BV().there(q)) q.out = true; if (L.every(q => q.out)) { J.ph = 'out'; J.t1 = now(); } }
    if (J.ph === 'out') { J.u = Math.min(1, J.u + dh * rate(J, crew(J))); toil(J, J.men, dh); if (J.u >= 1) { J.loot = lootOf(PP[J.p], crew(J)); back(J); } }
    else if (J.ph === 'back' && L.every(BV().there)) {
      const G = J.loot; if (G) for (const [i, n] of G) IT().add(i, n);
      close(J, G ? tr('La partida torna amb') + ': ' + G.map(([i, n]) => n + ' × ' + tr(IT().I[i].n)).join(', ') + '.' : ''); render();
    }
  }

  // ---------- the hours of work ----------
  let last = null, seen = 0, up = [], hudT = 0, darkSaid = -1, duskD = -1;
  let spd = 1;
  const speed = () => (BV() && BV().open() && !D ? spd : 1);
  const body = () => ({ 1: 1, 4: 2, 16: 3 })[speed()] || 1;                 // the men's own movements: they hurry, but never like flies
  function setSpeed(v) { spd = SPEEDS.includes(v) ? v : 1; window.SFX && SFX.click && SFX.click(); hud(true); live(); }
  const cycle = () => setSpeed(SPEEDS[(SPEEDS.indexOf(spd) + 1) % SPEEDS.length]);
  const lit = J => (J.r && RR[J.r].k === 'cuina') || (tod() >= DAWN && tod() < DUSK);
  // the men who worked dh hours: tired, and the wiser for it
  function toil(J, L, dh) {
    const k = kOf(J), M = men(), best = Math.max(...L.map(i => CO().skill(M[i], k)));
    for (const i of L) { const m = M[i]; m.fa = clamp(m.fa + TIRE * dh, 0, 100); if (CO().teach(m, k, dh * (CO().skill(m, k) < best ? 1.5 : 1))) up.push([m, k]); }
  }
  function tell() {
    if (!up.length) return; const L = up; up = [];
    WD().toast(L.map(([m, k]) => '★ <b>' + CO().short(m) + '</b>: ' + tr(SK[k].n) + ', ' + tr(RANK[CO().skill(m, k) - 1]).toLowerCase()).join('<br>'), 5000);
  }
  function tickWork(dt) {
    const B = BV() && BV().state, t = now(), dh = last === null ? 0 : t - last; last = t;
    if (!B) { if (seen) { seen = 0; spd = 1; hud(true); } const P = jobs().filter(J => !J.r); if (P.length) { for (const J of P) { if (J.p) giveBack(J); jobs().splice(jobs().indexOf(J), 1); } } return; }   // the camp was left (a level, a reload): what cannot wait is over
    seen = 1;
    if (BV().open() && dh > 0 && dh < 1) {
      for (const J of jobs().slice()) {
        const bad = J.r && J.men.filter(i => { const s = status(i); return s === 'hosp' || s === 'ill'; }); if (bad && bad.length) { J.men = J.men.filter(i => !bad.includes(i)); for (const i of bad) free(i); if (!J.men.length) { cancel(J); continue; } }
        if (J.p) { partyTick(J, dh); continue; }
        if (J.d) { if (!D && now() - J.t0 >= 1) endPractice(J); continue; }
        if (!lit(J)) continue;
        const L = J.men.filter(i => { const q = man(i); return q && q.task === J.id && BV().there(q); }), v = rate(J, L.map(i => men()[i])); if (!L.length) continue;
        J.idle = !v; if (!v) continue;
        toil(J, L, dh); const a = Math.floor(J.u + 1e-6); J.u = Math.min(J.q, J.u + v * dh); const b = Math.floor(J.u + 1e-6);
        if (b > a) { const l = Math.max(...J.men.map(i => CO().skill(men()[i], kOf(J)))); let tx = ''; for (let n = a; n < b; n++) { if (J.in) J.in[n] = []; tx = piece1(RR[J.r], l); }
          if (b >= J.q) { const r = RR[J.r]; if (J.q > 1 && r.out) tx = [r.out, r.out2].filter(Boolean).map(o => '+' + o[1] * J.q + ' ' + tr(IT().I[o[0]].n)).join(' · '); close(J, tx); render(); }
          else { WD().toast('<b>' + tr(nameOf(J)) + '</b>: ' + b + ' / ' + J.q, 2500); WD().save(); } }
      }
      W()._agg = null; CO().sync(); tell();
      if (tod() >= DUSK && spd > 1 && duskD !== W().day) { duskD = W().day; setSpeed(1); }   // the evening comes at its own pace, whether they work or not
      if (tod() >= DUSK && darkSaid !== W().day && jobs().some(J => J.r && !lit(J))) { darkSaid = W().day; if (spd > 1) setSpeed(1); say('Ja no s\'hi veu per treballar. La feina continuarà demà.', 5000); WD().toast('<b>K</b>: ' + tr('a dormir'), 5000); }
    }
    for (const q of B.men) if (q.pat && !jobs().some(J => J.id === q.pat)) home(q);
    hudT -= dt; if (hudT <= 0) { hudT = 0.25; hud(); live(); }
  }
  // the order to sleep or to march with a party out (bivouac.js asks): true when it must wait
  let recallT = -99;
  function hold(k) {
    const P = away(); if (!P.length) return false;
    if (P.every(J => J.ph === 'back')) { if (k === 'sleep') say('La partida ja torna. De seguida hi som tots.', 3500); return true; }
    const J = P.find(j => j.ph !== 'back'), t = IL().state.t;
    if (k !== 'sleep' && t - recallT < 20) { for (const j of P) recall(j); recallT = -99; say('Toqueu a reunió! Que torni la partida.', 4000); return true; }
    if (k !== 'sleep') recallT = t; say(tr('Encara hi ha una partida fora. Tornarà {T}.').replace('{T}', until(leftH(J), true)), 5000); if (k !== 'sleep') WD().toast(tr('<b>W</b> una altra vegada: fer-los tornar ara, amb les mans buides.'), 5000);
    return true;
  }

  // ---------- the window ----------
  const css = document.createElement('style');
  css.textContent = `
    #wCard>.card.campw{width:min(1180px,calc(100vw - 40px))!important;max-width:none!important;height:min(760px,calc(100vh - 40px));max-height:none!important;padding:0!important;display:flex;overflow:hidden}
    .campw .cn{width:264px;flex:none;border-right:1px solid var(--grule);padding:20px 12px 14px;display:flex;flex-direction:column;gap:4px;overflow:auto}
    .campw .cn h3{margin:0 8px 10px!important;font-size:30px!important}
    #wCard .campw .cn button.t{display:grid;grid-template-columns:36px 1fr auto;gap:2px 10px;align-items:center;text-align:left;width:100%;padding:8px 10px!important;margin:0;border:1px solid transparent!important;border-radius:10px!important;background:none!important;color:var(--gt)!important;font:600 15.5px var(--glab)!important;letter-spacing:0!important;text-transform:none!important;cursor:pointer;box-shadow:none!important}
    #wCard .campw .cn button.t:hover{background:var(--gc)!important} #wCard .campw .cn button.t.on{background:var(--gch)!important;border-color:var(--ga)!important}
    .campw .cn .t svg{grid-row:1/3;width:34px;height:34px} .campw .cn .t em{font:700 12px var(--glab);font-style:normal;color:var(--gtm)}
    .campw .bar{height:5px;border-radius:3px;background:var(--gtrack,rgba(128,128,128,.3));overflow:hidden;grid-column:2/4} .campw .bar i{display:block;height:100%;background:var(--ga)}
    .campw .cn .ft{margin-top:auto;padding:12px 8px 0;display:flex;flex-direction:column;gap:8px}
    .campw .cm{flex:1;min-width:0;display:flex;flex-direction:column}
    .campw .ch{padding:18px 24px 12px;border-bottom:1px solid var(--grule);display:flex;gap:18px;align-items:flex-start}
    .campw .ch>div:first-child{flex:1} .campw .ch h3{margin:0 0 4px!important} .campw .ch p{margin:0!important;font:500 15px/1.4 var(--glab)!important;color:var(--gtm)!important}
    .campw .hr{flex:none;text-align:right;font:600 13px var(--glab);color:var(--gtm)} .campw .hr b{display:block;font:600 24px/1.1 var(--ghead);color:var(--ga)}
    .campw .hs{display:flex;gap:3px;justify-content:flex-end;margin-top:6px} .campw .hs i{width:14px;height:8px;border-radius:2px;background:var(--ga)} .campw .hs i.u{background:var(--gtrack,rgba(128,128,128,.3))}
    .campw .cl{flex:1;overflow:auto;padding:16px 24px 22px;display:grid;grid-template-columns:repeat(auto-fill,minmax(370px,1fr));gap:12px;align-content:start}
    .campw .rc{display:grid;grid-template-columns:76px 1fr;gap:4px 14px;background:var(--gc);border:1px solid var(--gce);border-radius:12px;padding:12px 14px;align-content:start}
    .campw .rc.no{opacity:.72} .campw .rc .pc{grid-row:1/3;width:76px;height:76px;display:flex;align-items:center;justify-content:center} .campw .rc .pc img{max-width:100%;max-height:100%;filter:drop-shadow(0 3px 4px rgba(0,0,0,.35))} .campw .rc .pc svg{width:58px;height:58px}
    .campw .rc h4{margin:0!important;font-size:20px!important;line-height:1.1} .campw .rc p{margin:0!important;font:500 14px/1.38 var(--glab)!important;color:var(--gtm)!important}
    .campw .rc .in{grid-column:1/3;display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;min-height:30px;align-items:center;font:600 13px var(--glab);color:var(--gt)}
    .campw .rc .g{display:inline-flex;align-items:center;gap:5px;border:1px solid var(--gce);border-radius:8px;padding:2px 8px 2px 4px} .campw .rc .g img{width:26px;height:26px;object-fit:contain} .campw .rc .g.ko{border-color:var(--gred);color:var(--gredt)}
    .campw .rc .ft{grid-column:1/3;display:flex;align-items:center;gap:10px;margin-top:6px;font:600 13px var(--glab);color:var(--gtm)} .campw .rc .ft span{flex:1} .campw .rc .ft button{width:auto!important;margin:0!important;padding:7px 18px!important;font-size:14px!important}
    .campw .ms{margin:12px 24px 0;padding:9px 14px;border-radius:10px;border:1px solid var(--ga);background:var(--gch);font:600 15px/1.4 var(--glab);color:var(--gt)}
    @media (max-width:900px){.campw .cn{width:200px}.campw .cl{grid-template-columns:1fr;padding:12px}}
    #drill3{position:fixed;left:50%;bottom:34px;transform:translateX(-50%);width:min(760px,calc(100vw - 32px));z-index:60;padding:16px 22px 14px;text-align:center;font:500 16px/1.4 var(--glab);box-sizing:border-box}
    #drill3 small{display:block;font:700 12px var(--glab);letter-spacing:.1em;text-transform:uppercase;color:var(--gtm)} #drill3 .cmd{font:italic 600 30px/1.15 var(--ghead);color:var(--ga);margin:4px 0 8px;min-height:35px}
    #drill3 .beat{position:relative;height:26px;border-radius:13px;background:var(--gtrack,rgba(128,128,128,.3));overflow:hidden;margin:4px 0 8px} #drill3 .beat u{position:absolute;top:0;bottom:0;background:var(--gload);opacity:.75} #drill3 .beat b{position:absolute;top:-2px;bottom:-2px;width:5px;margin-left:-2.5px;border-radius:3px;background:var(--gt)}
    #drill3 .pips{display:flex;gap:6px;justify-content:center;margin:6px 0} #drill3 .pips i{width:13px;height:13px;border-radius:50%;border:1px solid var(--gce);background:var(--gtrack,transparent)} #drill3 .pips i.y{background:var(--gload)} #drill3 .pips i.n{background:var(--gred)}
    #drill3 .op{display:grid;grid-template-columns:1fr 1fr;gap:8px} #drill3 .op button,#drill3 .go button{margin:0;width:auto;padding:10px 14px;border-radius:10px;border:1px solid var(--gce);background:var(--gc);color:var(--gt);font:600 15.5px var(--glab);cursor:pointer;text-transform:none;letter-spacing:0}
    #drill3 .op button:hover{background:var(--gch);border-color:var(--ga)} #drill3 .op button b{color:var(--ga);margin-right:8px} #drill3 .op button.y{background:var(--gload);color:#10150c} #drill3 .op button.n{background:var(--gred);color:#fff}
    #drill3 .go{display:flex;gap:10px;justify-content:center;margin-top:8px} #drill3 .go button.m{background:var(--ga);color:var(--gai);border-color:var(--ga)}
    #aim3{position:fixed;left:0;top:0;width:74px;height:74px;margin:-37px 0 0 -37px;z-index:59;pointer-events:none}
    #wCard .campw .cn button.t{grid-template-columns:34px 1fr auto;padding:9px 10px!important} .campw .cn .t svg{grid-row:auto!important}
    .campw .cn .t em.on{color:var(--gai);background:var(--ga);border-radius:9px;padding:1px 8px}
    .campw .hr .sp,#campHud .sp{display:inline-flex;gap:4px;margin-top:6px} #wCard .campw .hr .sp button,#campHud .sp button{width:auto!important;margin:0!important;padding:3px 10px!important;border-radius:8px!important;border:1px solid var(--gce)!important;background:var(--gc)!important;color:var(--gt)!important;font:700 13px var(--glab)!important;letter-spacing:0!important;text-transform:none!important;box-shadow:none!important;cursor:pointer}
    #wCard .campw .hr .sp button.on,#campHud .sp button.on{background:var(--ga)!important;color:var(--gai)!important;border-color:var(--ga)!important}
    .campw .cnt{display:flex;flex-wrap:wrap;gap:6px 16px;padding:9px 24px;border-bottom:1px solid var(--grule);font:600 14.5px var(--glab);color:var(--gtm)} .campw .cnt b{color:var(--gt);font-size:17px}
    .campw .jbs{padding:12px 24px 0;display:grid;grid-template-columns:repeat(auto-fill,minmax(370px,1fr));gap:10px;flex:none;max-height:42%;overflow:auto}
    .campw .jb{display:grid;grid-template-columns:38px 1fr auto;gap:3px 12px;align-items:center;border:1px solid var(--ga);background:var(--gch);border-radius:12px;padding:10px 14px;font:600 13.5px var(--glab);color:var(--gtm)} .campw .jb svg{width:36px;height:36px;grid-row:1/3}
    .campw .jb em{font-style:normal;justify-self:end;text-align:right} .campw .jb b{font:600 17px/1.15 var(--ghead);color:var(--gt)} .campw .jb .bar{grid-column:1/4;margin-top:4px} .campw .jb .who{grid-column:1/3;display:flex;gap:4px;margin-top:4px} .campw .jb .bt{display:flex;gap:6px;margin-top:4px;justify-content:flex-end}
    .campw .fc{width:34px;height:34px;border-radius:50%;overflow:hidden;background:#9aa3a8;border:1px solid var(--gce);flex:none;display:block} .campw .fc img,.campw .fc svg{width:100%!important;height:100%!important;object-fit:cover;object-position:50% 20%;display:block}
    #wCard .campw button.s{width:auto!important;margin:0!important;padding:5px 12px!important;border-radius:8px!important;border:1px solid var(--gce)!important;background:var(--gc)!important;color:var(--gt)!important;font:600 13.5px var(--glab)!important;letter-spacing:0!important;text-transform:none!important;box-shadow:none!important;cursor:pointer} #wCard .campw button.s:hover{background:var(--gch)!important;border-color:var(--ga)!important} #wCard .campw button.s:disabled{opacity:.4;cursor:default}
    .campw .hm{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:8px;align-content:start}
    #wCard .campw .hmn{box-sizing:border-box;min-width:0;display:grid;grid-template-columns:48px 1fr auto;gap:1px 10px;align-items:center;text-align:left;width:100%;margin:0;padding:7px 10px!important;border:1px solid var(--gce)!important;border-radius:11px!important;background:var(--gc)!important;color:var(--gt)!important;font:600 13px var(--glab)!important;letter-spacing:0!important;text-transform:none!important;box-shadow:none!important}
    .campw .hmn .fc{width:48px;height:48px;grid-row:1/4} .campw .hmn b{font:600 16.5px/1.1 var(--ghead);color:var(--gt)} .campw .hmn small{font:600 12.5px var(--glab);color:var(--gtm);grid-column:2/4} .campw .hmn small.bad{color:var(--gredt)}
    #wCard .campw button.hmn{cursor:pointer} #wCard .campw button.hmn:hover{border-color:var(--ga)!important} #wCard .campw button.hmn.on{background:var(--gch)!important;border-color:var(--ga)!important;box-shadow:inset 0 0 0 1px var(--ga)!important} #wCard .campw button.hmn:disabled{opacity:.5;cursor:default}
    .lvp{display:inline-flex;gap:2px;vertical-align:middle} .lvp i{width:9px;height:9px;border-radius:2px;background:var(--gtrack,rgba(128,128,128,.35));display:block} .lvp i.y{background:var(--ga)}
    .ofb{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--gce);border-radius:8px;padding:2px 8px;background:var(--gc);white-space:nowrap} .campw .obs{grid-column:2/4;display:flex;flex-wrap:wrap;gap:4px;margin-top:3px} .campw .obs .ofb{padding:1px 6px;font-size:12px}
    .campw .as{flex:1;min-height:0;display:flex;flex-direction:column} .campw .as .hm{flex:1;overflow:auto;padding:12px 24px} .campw .as .tl{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;padding:12px 24px 0;font:600 14.5px var(--glab);color:var(--gt)} .campw .as .tl .in{display:flex;flex-wrap:wrap;gap:6px} .campw .as .g{display:inline-flex;align-items:center;gap:5px;border:1px solid var(--gce);border-radius:8px;padding:2px 8px 2px 4px} .campw .as .g img{width:26px;height:26px;object-fit:contain} .campw .as .g.ko{border-color:var(--gred);color:var(--gredt)}
    .campw .as .qn{display:inline-flex;align-items:center;gap:8px} .campw .as .qn b{font:600 24px var(--ghead);color:var(--ga);min-width:26px;text-align:center}
    .campw .as .fo{border-top:1px solid var(--grule);padding:12px 24px 16px;display:flex;gap:16px;align-items:center;font:600 15px/1.35 var(--glab);color:var(--gt)} .campw .as .fo>div{flex:1} .campw .as .fo b{color:var(--ga)} .campw .as .fo small{display:block;font:600 13px var(--glab);color:var(--gtm)} .campw .as .fo .btn-main{width:auto!important;margin:0!important;padding:10px 26px!important}
    #campHud{position:fixed;right:20px;top:90px;width:290px;z-index:6;display:none;padding:11px 14px 12px;border-radius:14px;box-sizing:border-box;font:600 12.5px var(--glab);color:var(--gtm);pointer-events:auto} #campHud.on{display:block} body.hud3off #campHud{display:none}
    #campHud .h{display:flex;align-items:center;justify-content:space-between;gap:8px} #campHud .h b{font:italic 600 19px/1.1 var(--ghead);color:var(--ga)} #campHud .sp{margin:0} #campHud .c{margin:6px 0 2px;line-height:1.5} #campHud .c b{color:var(--gt);font-size:14px}
    #campHud .j{display:grid;grid-template-columns:22px 1fr auto;gap:1px 8px;align-items:center;padding:6px 0 3px;border-top:1px solid var(--grule);margin-top:5px;cursor:pointer;color:var(--gt)} #campHud .j svg{width:22px;height:22px} #campHud .j em{font-style:normal;color:var(--gtm)} #campHud .j .bar{grid-column:2/4;height:5px;border-radius:3px;background:var(--gtrack,rgba(128,128,128,.3));overflow:hidden} #campHud .j .bar i{display:block;height:100%;background:var(--ga)}
    @media (max-width:900px){#campHud{width:220px;top:70px;right:10px}}
    body.party3 #campHud,body.party3 #goal,body.party3 #wIcons,body.party3 #open3 .cmp,body.party3 #open3 .lab,body.party3 #intl3,body.party3 #wHud,body.party3 #wMenu,body.party3 #mapctl,body.party3 #tmini,body.party3 #ctrBtn3,body.party3 #micBtn3,body.party3 #controls{visibility:hidden!important}`;
  document.head.appendChild(css);
  let tab = '', msg = '', asg = null;                                       // asg: the order being given { k, id, q, men, job }
  const TABS = ['homes', 'cuina', 'cus', 'sab', 'arm', 'cur', 'ins', 'par'];
  const TAB = Object.assign({}, SK, { homes: { n: 'Els homes', ico: 'pack', d: 'Qui hi ha, què sap fer cadascú i què està fent ara mateix.' }, ins: { n: 'Instrucció militar', ico: 'drill', d: 'Vuit homes davant del camp, una hora. El que cada home hi aprèn, la companyia ho té al combat.' } });
  const btn = (a, v, ko, t) => '<button class="btn-main" data-a="' + a + '" data-v="' + v + '"' + (ko ? ' disabled' : '') + '>' + tr(t) + '</button>';
  const sbtn = (a, v, t, ko) => '<button class="s" data-a="' + a + '" data-v="' + v + '"' + (ko ? ' disabled' : '') + '>' + tr(t) + '</button>';
  const need = (L, q = 1) => L.map(([ids, n]) => { const id = pick(ids), c = ids.split('|').reduce((t, x) => t + IT().count(x), 0); return '<span class="g' + (c < n * q ? ' ko' : '') + '" title="' + ids.split('|').map(x => tr(IT().I[x].n)).join(' / ') + '"><img src="' + IT().thumb(id) + '" alt="">' + n * q + ' ' + tr(IT().I[id].n) + (ids.includes('|') && c < n * q ? '…' : '') + ' · ' + c + '</span>'; }).join('');
  const DR = [
    { id: 'car', d: 'Dotze ordres, dotze moviments. Marca cada temps quan toca.', b: l => '−' + (l - 1) * 3 + ' % ' + tr('de temps de càrrega'), in: [] },
    { id: 'tir', d: 'Cinc trets contra una post a vint-i-cinc metres. Poques companyies en feien: la pólvora és cara.', b: l => '+' + (l - 1) * 3 + ' % ' + tr('d\'encert a les descàrregues'), in: [['cartridges', 1]] },
    { id: 'esc', d: 'Entendre l\'ordre en francès i fer el moviment abans que el veí.', b: l => '−' + (l - 1) * 5 + ' % ' + tr('de desordre a la línia'), in: [] }
  ];
  const drilled = (m, id) => !!m.dr && m.dr.d === W().day && !!m.dr[id];    // each man, each exercise once a day
  const whyD = q => jobs().some(J => J.d) ? tr('Ja hi ha una instrucció en marxa.') : !lit({}) ? tr('És fosc: demà al matí.') : men().filter((m, i) => status(i) === 'free' && !drilled(m, q.id)).length < 4 ? tr('Avui ja l\'han fet, o no queden homes lliures.') : q.in.some(([i, n]) => IT().count(i) < n) ? tr('Falta material.') : '';
  const pipsL = l => '<span class="lvp">' + Array.from({ length: 5 }, (_, i) => '<i' + (i < l ? ' class="y"' : '') + '></i>').join('') + '</span>';
  const lvT = l => tr('Nivell {N}').replace('{N}', l) + ' · ' + tr(RANK[l - 1]);
  // what a man knows, the best first (the company screen shows it too)
  const skills = m => [...TRADES, 'car', 'tir', 'esc'].map(k => [k, CO().skill(m, k)]).filter(q => q[1] > 1).sort((a, b) => b[1] - a[1]);
  const badges = (m, n = 9) => skills(m).slice(0, n).map(([k, l]) => '<span class="ofb" title="' + lvT(l) + '">' + tr(SK[k].n) + pipsL(l) + '</span>').join('') || '<span>' + tr('Encara no sap cap ofici.') + '</span>';
  const face = i => '<span class="fc"><img src="' + CO().photo(men()[i], i) + '" alt="" title="' + CO().short(men()[i]) + '" onerror="this.remove()"></span>';
  const stT = i => { const s = status(i), J = s === 'busy' && jobOf(i); return s === 'busy' ? tr(nameOf(J)) : tr({ free: 'Lliure', guard: 'De guàrdia', ill: 'Malalt: ha de reposar', hosp: 'A l\'hospital' }[s]); };
  const counts = () => { const c = { free: 0, busy: 0, guard: 0, ill: 0, hosp: 0 }; men().forEach((m, i) => { c[status(i)]++; }); return c; };
  const cntH = () => { const c = counts(); return [['free', c.free === 1 ? 'disponible' : 'disponibles'], ['busy', 'feinejant'], ['guard', 'de guàrdia'], ['ill', c.ill === 1 ? 'malalt' : 'malalts'], ['hosp', 'a l\'hospital']].filter(q => c[q[0]] || q[0] === 'free' || q[0] === 'busy').map(([k, t]) => '<span><b>' + c[k] + '</b> ' + tr(t) + '</span>').join(''); };
  const spH = () => '<span class="sp" title="' + tr('La velocitat del rellotge al campament') + ' (T)">' + SPEEDS.map(v => '<button data-a="cspd" data-v="' + v + '"' + (v === spd ? ' class="on"' : '') + '>×' + v + '</button>').join('') + '</span>';
  const etaOf = J => { if (J.d) return D ? tr('en curs') : until(Math.max(0, 1 - (now() - J.t0)), true); if (J.p && J.ph !== 'out') return tr(J.ph === 'back' ? 'tornen' : 'hi van'); if (J.r && !able(J, crew(J))) return tr('cal qui en sàpiga'); if (!lit(J)) return tr('demà, amb llum'); const h = leftH(J); return hrs(h) + ' · ' + until(h, RR[J.r] && RR[J.r].k === 'cuina'); };
  const frac = J => J.d ? clamp(now() - J.t0, 0, 1) : J.p && J.ph === 'back' ? 1 : J.u / J.q;
  const jIco = J => PICTO.svg(TAB[kOf(J)].ico, 36), jNum = J => J.q > 1 ? Math.floor(J.u + 1e-6) + '/' + J.q : '';
  const jobH = J => '<div class="jb" data-j="' + J.id + '">' + jIco(J) + '<b>' + tr(nameOf(J)) + ' <span data-f="n">' + jNum(J) + '</span></b><span data-f="e">' + etaOf(J) + '</span>' +
    '<div class="who">' + J.men.map(face).join('') + '</div><div class="bt">' + (J.r ? sbtn('cedit', J.id, 'Canviar homes') : '') + sbtn('cstop', J.id, J.p && J.ph !== 'go' ? 'Fer-los tornar' : 'Aturar', J.p && J.ph === 'back') + '</div><div class="bar"><i data-f="b" style="width:' + (frac(J) * 100).toFixed(1) + '%"></i></div></div>';
  function rec(ko, pc, n, d, mid, ft) { return '<div class="rc' + (ko ? ' no' : '') + '"><div class="pc">' + pc + '</div><h4>' + n + '</h4><p>' + d + '</p><div class="in">' + mid + '</div><div class="ft">' + ft + '</div></div>'; }
  function list() {
    if (tab === 'homes') return '<div class="hm" style="grid-column:1/-1">' + men().map((m, i) => { const s = status(i); return '<div class="hmn">' + face(i) + '<b>' + CO().short(m) + '</b><span></span><small data-s="' + i + '"' + (s === 'ill' || s === 'hosp' ? ' class="bad"' : '') + '>' + stT(i) + ' · ' + tr('fatiga') + ' ' + Math.round(m.fa) + '</small><div class="obs">' + badges(m, 3) + '</div></div>'; }).join('') + '</div>';
    if (tab === 'ins') return DR.map(q => { const ko = whyD(q), l = lvl(q.id); return rec(ko, PICTO.svg(q.id === 'tir' ? 'armourer' : 'drill', 58), tr(SK[q.id].n), tr(q.d), tr('La companyia') + ': ' + tr('Nivell {N}').replace('{N}', l) + ' ' + pipsL(l) + need(q.in), '<span>' + (l > 1 ? q.b(l) : tr('Pujant de nivell, la companyia millora al combat.')) + (ko ? '<br>' + ko : '') + '</span>1 h' + btn('cnew', 'd:' + q.id, ko, 'Triar els homes')); }).join('');
    if (tab === 'par') return PART.map(p => { const ko = whyP(p); return rec(ko, PICTO.svg('pickup', 58), tr(p.n), tr(p.d), need(p.need || []), '<span>' + (ko || tr('De 3 a 6 homes')) + '</span>' + p.h + ' ' + tr('h de feina') + btn('cnew', 'p:' + p.id, ko, 'Triar els homes')); }).join('');
    return R.filter(r => r.k === tab).map(r => { const ko = why(r), o = r.out || r.cure, pc = r.pic || (o && o[0]);
      return rec(ko, pc ? '<img src="' + (r.pic ? 'img/items/' + r.pic + '.webp' : IT().thumb(pc)) + '" alt="">' : PICTO.svg(TAB[r.k].ico, 58), tr(r.n) + (o && o[1] > 1 ? ' ×' + o[1] : ''), tr(r.d) + (o ? ' <b>' + tr('Al magatzem') + ': ' + IT().count(o[0]) + '</b>' : ''),
        r.in.length ? need(r.in) : tr('No gasta material.'), '<span>' + (ko || (r.l > 1 ? tr('Cal un home de nivell {N}.').replace('{N}', r.l) : tr('Ho pot fer tothom.'))) + '</span>' + hrs(r.h) + ' ' + tr('d\'un home') + btn('cnew', 'r:' + r.id, ko, 'Triar els homes')); }).join('');
  }
  // ---- the order: how many, and who
  const kA = () => asg.k === 'r' ? RR[asg.id].k : asg.k === 'p' ? 'par' : asg.id;
  const jA = () => ({ r: asg.k === 'r' ? asg.id : 0, p: asg.k === 'p' ? asg.id : 0, d: asg.k === 'd' ? asg.id : 0, q: asg.job ? asg.job.q : asg.q || 1, u: asg.job ? asg.job.u : 0, men: asg.men });
  const canGo = i => { const s = status(i); return s === 'free' && !(asg.k === 'd' && drilled(men()[i], asg.id)) || (asg.job && asg.job.men.includes(i)); };
  // the best for it (for the drill, those who know the least of it); or one who knows, with those who have it to learn
  function choose(learn) {
    const k = kA(), cap = capOf(asg.job ? { k: 'r', id: asg.id, q: asg.job.q } : asg), M = men(), L = M.map((m, i) => i).filter(canGo).sort((a, b) => eff(M[b], k) - eff(M[a], k) || M[a].fa - M[b].fa);
    if (asg.k === 'd') { asg.men = L.reverse().slice(0, cap); return; }
    if (!learn) { asg.men = L.slice(0, asg.k === 'p' ? 4 : Math.min(cap, 6)); return; }
    const top = L[0], T = L.slice(1).sort((a, b) => ((M[a].of[k] || 0) - (M[b].of[k] || 0)) || M[a].fa - M[b].fa); asg.men = [top].concat(T).filter(i => i !== undefined).slice(0, asg.k === 'p' ? 4 : Math.max(2, Math.min(cap, 6))).slice(0, cap);
  }
  function footA() {
    const J = jA(), L = crew(J), k = kA(), v = rate(J, L), h = v ? (J.q - J.u) / v : Infinity, r = asg.k === 'r' && RR[asg.id], cap = capOf(asg.job ? { k: 'r', id: asg.id, q: J.q } : asg);
    let bad = L.length < minOf(asg) ? tr('Tria com a mínim {N} homes.').replace('{N}', minOf(asg)).replace(' 1 homes', ' 1 home') : !able(J, L) ? tr('Cal un home de nivell {N}.').replace('{N}', level1(J)) : asg.k === 'p' && lateP(h + 0.4) ? tr('Ja és tard: no tornarien amb llum.') : '';
    if (!bad && !asg.job && r && !bill(r, J.q)) bad = tr('Falta material.');
    const T = L.filter(m => L.some(o => CO().skill(o, k) > CO().skill(m, k))).length;
    return { bad, h: '<div>' + (bad ? '<b>' + bad + '</b>' : asg.k === 'd' ? tr('Una hora de pràctica, fins cap a les') + ' <b>' + hhmm(now() + 1) + '</b>' : '<b>' + hrs(h) + '</b> · ' + tr(asg.k === 'p' ? 'tornaran' : 'ho acabaran') + ' ' + until(h + (asg.k === 'p' ? 0.4 : 0), asg.k === 'p' || (r && r.k === 'cuina'))) +
      '<small>' + L.length + ' / ' + cap + ' ' + tr('homes') + (T ? ' · ' + (T === 1 ? tr('1 home n\'aprendrà més de pressa al costat dels que en saben.') : tr('{N} homes n\'aprendran més de pressa al costat dels que en saben.').replace('{N}', T)) : '') + '</small></div>' };
  }
  function askH() {
    const k = kA(), r = asg.k === 'r' && RR[asg.id], M = men(), F = footA(), q = asg.job ? asg.job.q : asg.q || 1;
    const L = M.map((m, i) => i).sort((a, b) => (canGo(b) - canGo(a)) || CO().skill(M[b], k) - CO().skill(M[a], k) || M[a].fa - M[b].fa);
    return '<div class="as"><div class="tl">' + (r && !r.one && !asg.job ? '<span class="qn">' + tr('Quantes?') + ' ' + sbtn('cq', -1, '−', q <= 1) + '<b>' + q + '</b>' + sbtn('cq', 1, '+', q >= maxQ(r)) + '</span>' : '') +
      (asg.job ? '' : '<span class="in">' + need(r ? r.in : asg.k === 'p' ? PP[asg.id].need || [] : DR.find(d => d.id === asg.id).in, q) + '</span>') + '<span style="flex:1"></span>' + sbtn('cbest', 0, asg.k === 'd' ? 'Els que en saben menys' : 'Tria els millors') + (asg.k === 'd' ? '' : sbtn('cbest', 1, 'Que n\'aprenguin')) + sbtn('cbest', 2, 'Cap') + '</div>' +
      '<div class="hm">' + L.map(i => { const m = M[i], l = CO().skill(m, k), on = asg.men.includes(i), ok = canGo(i); return '<button class="hmn' + (on ? ' on' : '') + '" data-a="cman" data-v="' + i + '"' + (ok ? '' : ' disabled') + '>' + face(i) + '<b>' + CO().short(m) + '</b>' + pipsL(l) + '<small>' + tr(RANK[l - 1]) + ' · ' + tr('fatiga') + ' ' + Math.round(m.fa) + '</small><small' + (ok ? '' : ' class="bad"') + '>' + (asg.k === 'd' && status(i) === 'free' && !ok ? tr('Avui ja l\'ha fet.') : stT(i)) + '</small></button>'; }).join('') + '</div>' +
      '<div class="fo">' + F.h + sbtn('cback', 0, 'Enrere') + btn('cgo', 0, !!F.bad, asg.job ? 'Fet' : asg.k === 'p' ? 'Enviar-los' : 'Començar') + '</div></div>';
  }
  const shown = () => { const c = document.querySelector('#wCard.show>.card.campw'); return c; };
  function render() {
    if (render.on !== 1 && !shown()) return; render.on = 0;
    const T = asg ? { n: asg.k === 'r' ? RR[asg.id].n : asg.k === 'p' ? PP[asg.id].n : SK[asg.id].n, d: 'Tria els homes que hi aniran. Cadascú rendeix segons el que sap, i treballant n\'aprèn.' } : TAB[tab], J = jobs();
    const nW = k => J.filter(j => k === 'ins' ? j.d : kOf(j) === k).reduce((t, j) => t + j.men.length, 0);
    const nav = TABS.map(k => '<button class="t' + (k === tab ? ' on' : '') + '" data-a="ctab" data-v="' + k + '">' + PICTO.svg(TAB[k].ico, 34) + '<span>' + tr(TAB[k].n) + '</span>' + (nW(k) ? '<em class="on" title="' + tr('feinejant') + '">' + nW(k) + '</em>' : '<em></em>') + '</button>').join('');
    const JL = asg ? [] : J.filter(j => tab === 'homes' || (tab === 'ins' ? j.d : kOf(j) === tab));
    const html = '<div class="cn"><h3>' + tr('El campament') + '</h3>' + nav + '<div class="ft"><button class="btn-main" data-a="csleep">' + tr('A dormir') + ' (K)</button><button class="btn-sec" data-a="close">' + tr('Tancar') + '</button></div></div>' +
      '<div class="cm"><div class="ch"><div><h3>' + tr(T.n) + '</h3><p>' + tr(T.d) + '</p></div><div class="hr"><b data-l="t">' + hhmm(tod()) + '</b>' + spH() + '</div></div><div class="cnt" data-l="c">' + cntH() + '</div>' +
      (msg ? '<div class="ms">' + msg + '</div>' : '') + (JL.length ? '<div class="jbs">' + JL.map(jobH).join('') + '</div>' : '') + (asg ? askH() : '<div class="cl">' + list() + '</div>') + '</div>';
    const key = tab + (asg ? asg.k + asg.id : ''), sel = '#wCard .cl,#wCard .as .hm', sc = document.querySelector(sel), top = sc && render.key === key ? sc.scrollTop : 0; render.key = key;
    WD().card(html); document.querySelector('#wCard>.card').classList.add('campw'); const s2 = document.querySelector(sel); if (s2) s2.scrollTop = top;
    paused = false;                                                         // the camp goes on behind its window (menus do not pause, owner 21 December 2026)
    live.sig = sig();
  }
  const sig = () => jobs().map(J => J.id + ':' + J.men + ':' + (J.ph || '')).join('|') + '#' + men().map((m, i) => status(i)[0]).join('');
  // the numbers of the open window and of the panel follow the clock; what the pointer may be pressing is not made again
  const setT = (e, t) => { if (e && e.textContent !== t) e.textContent = t; };
  function jobNums(root) { for (const e of root.querySelectorAll('[data-j]')) { const J = jobs().find(j => j.id === +e.dataset.j); if (!J) continue; setT(e.querySelector('[data-f=n]'), jNum(J)); setT(e.querySelector('[data-f=e]'), e.closest('#campHud') ? etaOf(J).split(' · ')[0] : etaOf(J)); const b = e.querySelector('[data-f=b]'); if (b) b.style.width = (frac(J) * 100).toFixed(1) + '%'; } }
  function live() {
    const c = shown(); if (!c) return;
    if (live.sig !== sig() && !live.down) { render(); return; }
    setT(c.querySelector('[data-l=t]'), hhmm(tod())); for (const b of c.querySelectorAll('.sp button')) b.classList.toggle('on', +b.dataset.v === spd); jobNums(c);
    if (asg && !live.down) { const F = footA(), f = c.querySelector('.fo>div'), b = c.querySelector('.fo .btn-main'); if (f && live.f !== F.h) { live.f = F.h; f.outerHTML = F.h; } if (b) b.disabled = !!F.bad; }
  }
  addEventListener('pointerdown', () => { live.down = true; }, true); addEventListener('pointerup', () => setTimeout(() => { live.down = false; }, 0), true); addEventListener('pointercancel', () => { live.down = false; }, true);
  function open(k) {
    if (!window.COMPANY || !IT() || !BV().state) return;
    if (!BV().open()) { say(BV().state.ph === 'night' ? 'Els homes dormen, chasseur. Marxarem a l\'alba.' : 'Encara estem muntant el camp. De seguida hi som.', 3500); return; }
    if (D) return;
    tab = k || tab || 'cuina'; msg = ''; asg = null; render.on = 1; render();
  }
  const A = WD().act;
  A.ctab = k => { tab = k; msg = ''; asg = null; render(); };
  A.cnew = v => { const [k, id] = v.split(':'); asg = { k, id, q: 1, men: [] }; msg = ''; choose(); render(); };
  A.cedit = id => { const J = jobs().find(j => j.id === +id); if (!J || !J.r) return; tab = kOf(J); asg = { k: 'r', id: J.r, q: J.q, men: J.men.slice(), job: J }; msg = ''; render(); };
  A.cstop = id => { const J = jobs().find(j => j.id === +id); if (J) { cancel(J); msg = J.r ? tr('Feina aturada. El material que quedava torna al magatzem.') : ''; } render(); };
  A.cq = v => { const n = asg.men.length, full = n >= Math.min(6, capOf(asg)); asg.q = clamp(asg.q + +v, 1, maxQ(RR[asg.id])); if (full && +v > 0) choose(); asg.men = asg.men.slice(0, capOf(asg)); render(); };
  A.cbest = v => { if (+v === 2) asg.men = []; else choose(+v === 1); render(); };
  A.cman = v => { const i = +v, k = asg.men.indexOf(i), cap = capOf(asg.job ? { k: 'r', id: asg.id, q: asg.job.q } : asg); if (k >= 0) asg.men.splice(k, 1); else if (canGo(i)) { if (asg.men.length >= cap) asg.men.shift(); asg.men.push(i); } window.SFX && SFX.click && SFX.click(); render(); };
  A.cback = () => { asg = null; render(); };
  A.cgo = () => { const o = asg; if (!o) return; const no = o.job ? recrew(o.job, o.men) : order(o); if (no) { msg = no; render(); return; } asg = null; if (o.k === 'd') return; msg = ''; render(); };
  A.cspd = v => setSpeed(+v);
  A.csleep = () => { WD().closeCard(); BV().sleep(); };

  // ---------- the panel of the camp, on the screen while it stands: the clock's speed, who is free and what is being done ----------
  const HUD = document.createElement('div'); HUD.id = 'campHud'; HUD.className = 'g3p'; document.body.appendChild(HUD);
  HUD.addEventListener('click', e => { const b = e.target.closest('[data-a=cspd]'); if (b) { setSpeed(+b.dataset.v); return; } const j = e.target.closest('[data-j]'); open(j ? 'homes' : undefined); });
  function hud(force) {
    const on = BV() && BV().active() && BV().open() && !D && document.body.classList.contains('wrld') && !(window.STAGE && STAGE.on());
    HUD.classList.toggle('on', !!on); if (!on) { hud.sig = ''; return; }
    const g = document.getElementById('goal'), r = g && g.offsetParent !== undefined && g.getBoundingClientRect(), top = (r && r.height ? Math.round(r.bottom + 10) : 20) + 'px'; if (HUD.style.top !== top) HUD.style.top = top;
    const ic = document.getElementById('wMenu'), q = ic && ic.getBoundingClientRect(), rt = (q && q.width ? Math.round(innerWidth - q.left + 10) : 20) + 'px'; if (HUD.style.right !== rt) HUD.style.right = rt;   // beside the column of icons
    const s = sig() + spd + (typeof I18N !== 'undefined' ? I18N.lang : '');
    if (force || (hud.sig !== s && !live.down)) { hud.sig = s; HUD.innerHTML = '<div class="h"><b>' + tr('El campament') + '</b>' + spH() + '</div><div class="c">' + cntH().replace(/<\/span><span>/g, ' · ').replace(/<\/?span>/g, '') + '</div>' +
      (jobs().map(J => '<div class="j" data-j="' + J.id + '">' + jIco(J) + '<span>' + tr(nameOf(J)) + ' <span data-f="n">' + jNum(J) + '</span></span><em data-f="e"></em><span class="bar"><i data-f="b"></i></span></div>').join('') || '<div class="j"><span></span><span>' + tr('Ningú no té feina. Prem <b>E</b> per repartir-ne.') + '</span></div>'); }
    jobNums(HUD);
  }

  // ---------- the workshops in the camp ----------
  const at = (x, y) => { const B = BV().state; if (!B || !BV().open()) return null; for (const [k, p] of spots(B)) if (Math.hypot(p.x - x, p.y - y) < 3) return k; return null; };
  const spots = B => (B.shops || []).map(S => [S.k, S]).concat(B.fires.slice(0, 1).map(F => ['cuina', F]), B.drill ? [['ins', B.drill]] : []);
  const HGT = { cuina: 2.2, ins: 2 };
  WD().spot({ feat: 'camp', near: () => null, icons: () => BV().active() && BV().open() && !D && !(window.STAGE && STAGE.on()) ? spots(BV().state).map(([k, p]) => [p.x, p.y, HGT[k] || 2.1, TAB[k].ico, tr(TAB[k].n) + (n => n ? ' · ' + n : '')(jobs().filter(j => k === 'ins' ? j.d : kOf(j) === k).reduce((t, j) => t + j.men.length, 0))]) : [] });
  const GEO = {};
  // the table of each trade with its things (merged once): the canvas of the drum for the drill
  function bench(k) {
    if (GEO[k]) return GEO[k];
    const { T3, piece, merge, box, cyl } = window.V3D_KIT, WO = '#7a5432', WO2 = '#8f6a40', L = [];
    const p = (g, c, x, y, z, rx, ry, rz) => L.push(piece(g, c, x, y, z, rx, ry, rz));
    if (k === 'ins') {                                                      // the drum: blue shell, red hoops, white cords, its sticks on the skin
      p(cyl(0.21, 0.21, 0.36, 14), '#27407c', 0, 0.24, 0); for (const y of [0.05, 0.43]) p(cyl(0.225, 0.225, 0.05, 14), '#a8322c', 0, y, 0); p(cyl(0.205, 0.205, 0.02, 14), '#efe6cf', 0, 0.46, 0);
      for (let i = 0; i < 12; i++) { const a = i * TAU / 12, t = i % 2 ? 0.27 : -0.27; const g = box(0.012, 0.37, 0.012); g.rotateX(t); g.translate(0, 0, 0.222); g.rotateY(a); p(g, '#ece4cd', 0, 0.24, 0); }
      p(cyl(0.011, 0.007, 0.36, 6), WO, -0.02, 0.482, 0.03, Math.PI / 2, 0.5, 0); p(cyl(0.011, 0.007, 0.36, 6), WO, 0.05, 0.482, -0.01, Math.PI / 2, -0.35, 0);
      return GEO[k] = merge(L);
    }
    // the trestle table: three planks on two crossed trestles, long across the door (z)
    for (let i = 0; i < 3; i++) p(box(0.235, 0.045, 2.0), i % 2 ? WO : WO2, (i - 1) * 0.245, 0.78, 0);
    for (const z of [-0.72, 0.72]) { for (const s of [-1, 1]) p(box(0.055, 0.86, 0.055), WO, 0, 0.38, z, 0, 0, s * 0.62); p(box(0.62, 0.05, 0.06), WO, 0, 0.735, z); }
    p(box(0.05, 0.05, 1.44), WO, 0, 0.37, 0);
    const fold = (c, x, z, w, d, n, ry = 0) => { for (let i = 0; i < n; i++) p(box(w * (1 - i * 0.03), 0.045, d * (1 - i * 0.02)), c, x + (i % 2) * 0.012, 0.827 + i * 0.047, z, 0, ry + (i % 2 ? 0.03 : -0.02), 0); };
    const jar = (c, x, z, r, h, cork) => { p(cyl(r * 0.92, r, h, 9), c, x, 0.803 + h / 2, z); p(cyl(r * 0.55, r * 0.8, h * 0.25, 9), c, x, 0.803 + h * 1.12, z); if (cork) p(cyl(r * 0.45, r * 0.4, 0.04, 7), '#a5794a', x, 0.803 + h * 1.3, z); };
    if (k === 'cus') {                                                      // folded cloth, a habit cut on the table, reels, shears, a basket of wool
      fold('#27407c', -0.1, -0.72, 0.42, 0.34, 4, 0.08); fold('#9a968a', 0.02, 0.76, 0.44, 0.32, 3, -0.1); fold('#efe9da', -0.12, 0.38, 0.32, 0.26, 2, 0.2);
      p(box(0.5, 0.02, 0.62), '#2d4886', 0.02, 0.814, -0.12, 0, 0.12, 0); p(box(0.18, 0.024, 0.3), '#efe9da', 0.12, 0.822, -0.1, 0, 0.12, 0); p(box(0.05, 0.026, 0.5), '#a8322c', -0.2, 0.822, -0.12, 0, 0.12, 0);
      for (const [x, z, c] of [[0.24, 0.3, '#efe9da'], [0.28, 0.4, '#27407c'], [0.2, 0.46, '#5a5a5e']]) { p(cyl(0.026, 0.026, 0.07, 8), c, x, 0.84, z); p(cyl(0.034, 0.034, 0.012, 8), WO2, x, 0.88, z); p(cyl(0.034, 0.034, 0.012, 8), WO2, x, 0.808, z); }
      for (const s of [-1, 1]) p(box(0.022, 0.012, 0.24), '#b9bcc2', 0.2, 0.812, -0.5, 0, s * 0.16, 0);
      p(cyl(0.26, 0.2, 0.26, 12), '#a98350', 0.55, 0.13, 0.78); for (let i = 0; i < 6; i++) p(new T3.IcosahedronGeometry(0.1, 1), i % 2 ? '#e9e2d0' : '#dcd3bd', 0.55 + Math.cos(i) * 0.11, 0.3, 0.78 + Math.sin(i) * 0.11);
    } else if (k === 'sab') {                                               // shoes, soles, a hide on its frame, a last, the hammer, the tallow pot
      const shoe = (x, z, ry) => { const g = [[box(0.27, 0.025, 0.09), '#4a3420', 0, 0.015, 0], [box(0.13, 0.055, 0.088), '#2a211a', 0.06, 0.052, 0], [box(0.12, 0.1, 0.086), '#2f251d', -0.07, 0.075, 0], [box(0.05, 0.045, 0.084), '#2a211a', 0.13, 0.043, 0], [box(0.028, 0.03, 0.06), '#c3b27a', 0.045, 0.092, 0]];
        for (const [b, c, a, y, d] of g) { b.translate(a, y, d); b.rotateY(ry); p(b, c, x, 0.803, z); } };
      shoe(0.1, -0.76, 0.2); shoe(0.12, -0.62, 0.05); shoe(-0.18, -0.7, -0.3); shoe(0.16, 0.05, 1.2);
      for (let i = 0; i < 4; i++) p(cyl(0.05, 0.05, 0.012, 10), '#8a5a30', -0.15 + i * 0.012, 0.81 + i * 0.013, 0.34); p(box(0.34, 0.014, 0.42), '#9a683a', -0.06, 0.81, 0.66, 0, 0.2, 0); p(box(0.24, 0.014, 0.3), '#7d5230', 0.0, 0.824, 0.68, 0, -0.15, 0);
      p(box(0.03, 0.03, 0.28), WO2, 0.24, 0.82, 0.34, 0, 0.6, 0); p(box(0.1, 0.045, 0.045), '#55585e', 0.32, 0.825, 0.46, 0, 0.6, 0); jar('#8c7a5c', -0.24, 0.0, 0.07, 0.13);
      for (const s of [-1, 1]) p(cyl(0.028, 0.034, 1.75, 6), WO, 0.95, 0.85, 1.15 + s * 0.52, 0, 0, 0.1); for (const y of [0.5, 1.55]) p(cyl(0.024, 0.024, 1.14, 6), WO, 0.95 - (y - 0.85) * 0.1, y, 1.15, Math.PI / 2, 0, 0);
      p(box(0.016, 0.86, 0.8), '#a87846', 0.93, 1.03, 1.15, 0, 0, 0.1); for (const s of [-1, 1]) for (const y of [0.68, 1.38]) p(box(0.014, 0.16, 0.2), '#a87846', 0.93 - (y - 1.03) * 0.1, y, 1.15 + s * 0.42, s * 0.6, 0, 0.1);
    } else if (k === 'arm') {                                               // a musket on the table, locks, the flint box, moulds, the powder keg and the cartridges
      p(box(0.05, 0.05, 1.05), '#7a4e2c', 0.1, 0.835, -0.1); p(box(0.05, 0.11, 0.3), '#7a4e2c', 0.1, 0.815, 0.52, -0.16, 0, 0); p(cyl(0.013, 0.015, 1.12, 8), '#c4c8ce', 0.1, 0.872, -0.24, Math.PI / 2, 0, 0); for (const z of [-0.62, -0.3]) p(box(0.06, 0.06, 0.03), '#c9b46a', 0.1, 0.845, z); p(box(0.02, 0.06, 0.13), '#a9adb4', 0.135, 0.85, 0.3);
      for (let i = 0; i < 3; i++) p(box(0.03, 0.02, 0.11), '#a9adb4', -0.24, 0.815, -0.62 + i * 0.15, 0, 0.4 * i, 0); p(box(0.2, 0.07, 0.26), WO, -0.2, 0.838, 0.05); for (let i = 0; i < 6; i++) p(box(0.03, 0.014, 0.026), '#4b4640', -0.25 + (i % 3) * 0.05, 0.878, -0.01 + Math.floor(i / 3) * 0.08, 0, i, 0);
      for (let i = 0; i < 9; i++) p(cyl(0.013, 0.013, 0.09, 6), '#e6dcc0', -0.26 + (i % 3) * 0.032 + Math.floor(i / 6) * 0.016, 0.818 + Math.floor(i / 3) * 0.024, 0.5, Math.PI / 2, 0, 0);
      p(cyl(0.18, 0.18, 0.42, 12), '#8a6238', 0.6, 0.21, 0.72); p(cyl(0.2, 0.2, 0.12, 12), '#96703f', 0.6, 0.21, 0.72); for (const y of [0.05, 0.37]) p(cyl(0.193, 0.193, 0.035, 12), '#4a4a50', 0.6, y, 0.72);
      p(box(0.3, 0.14, 0.42), '#6b4a2b', 0.62, 0.07, -0.7); for (let i = 0; i < 7; i++) p(new T3.IcosahedronGeometry(0.035, 0), '#7d8087', 0.55 + (i % 3) * 0.06, 0.16, -0.82 + i * 0.04);
    } else {                                                                // the infirmary: a basin, jars, rolled linen, a folded blanket, a bucket
      p(cyl(0.2, 0.14, 0.09, 14), '#d9d4c6', 0.05, 0.848, -0.35); p(cyl(0.175, 0.175, 0.012, 14), '#8fb0bd', 0.05, 0.886, -0.35);
      jar('#5f7a5a', -0.22, 0.0, 0.055, 0.15, 1); jar('#7a4a30', -0.24, 0.14, 0.05, 0.12, 1); jar('#c9c2ae', -0.2, 0.28, 0.06, 0.13, 1); jar('#46617a', -0.25, 0.42, 0.045, 0.17, 1);
      for (const [x, z, y] of [[0.14, 0.1, 0], [0.14, 0.2, 0], [0.14, 0.3, 0], [0.14, 0.15, 1], [0.14, 0.25, 1]]) p(cyl(0.045, 0.045, 0.13, 10), '#f0ebdf', x, 0.848 + y * 0.078, z, 0, 0, Math.PI / 2);
      fold('#efe9da', 0.0, 0.76, 0.4, 0.3, 3, 0.1); fold('#8f6a4a', -0.05, -0.8, 0.42, 0.28, 2, -0.08);
      p(cyl(0.17, 0.13, 0.28, 12), WO2, 0.6, 0.14, -0.6); for (const y of [0.06, 0.22]) p(cyl(0.175 - (0.28 - y) * 0.1, 0.17 - (0.28 - y) * 0.1, 0.03, 12), '#55585e', 0.6, y, -0.6); p(cyl(0.155, 0.155, 0.01, 12), '#8fb0bd', 0.6, 0.26, -0.6);
      p(box(0.4, 0.4, 0.9), '#8a6a44', 0.68, 0.2, 0.62); p(box(0.42, 0.05, 0.92), '#b9a988', 0.68, 0.42, 0.62);
    }
    return GEO[k] = merge(L);
  }
  // ---------- the drill ----------
  // Eight men of the squads that are not on guard form in one rank on the road before the stacks, take their arms and
  // work; the camera stands before them (or behind them, at the target). While it lasts the keys are the drill's.
  let D = null, el = null, aimEl = null;
  const P = (a, b) => { const B = BV().state, C = B.men[0] && centre(B); return { x: C.x + B.f[0] * a + B.s[0] * b, y: C.y + B.f[1] * a + B.s[1] * b }; };
  function centre(B) { if (!B.c0) { let x = 0, y = 0; for (const q of B.men) { x += q.x0; y += q.y0; } B.c0 = { x: x / B.men.length, y: y / B.men.length }; } return B.c0; }
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const ORD = [['Chargez vos armes!', 'Càrrega'], ['Ouvrez le bassinet!', 'Obrir la cassoleta'], ['Prenez la cartouche!', 'Agafar el cartutx'], ['Déchirez la cartouche!', 'Esquinçar-lo amb les dents'], ['Amorcez!', 'Encebar'], ['Fermez le bassinet!', 'Tancar la cassoleta'],
    ['L\'arme à gauche!', 'L\'arma a l\'esquerra'], ['Cartouche dans le canon!', 'El cartutx al canó'], ['Tirez la baguette!', 'Treure la baqueta'], ['Bourrez!', 'Atacar'], ['Remettez la baguette!', 'Tornar la baqueta a lloc'], ['Portez vos armes!', 'L\'arma a l\'espatlla']];
  // the school's commands: [the French, what is right, how the men carry it out]
  const ESC = [['Par le flanc droit — à droite!', 'Un quart de volta a la dreta', { r: 1 }], ['Par le flanc gauche — à gauche!', 'Un quart de volta a l\'esquerra', { r: -1 }], ['Peloton — demi-tour à droite!', 'Mitja volta', { r: 2 }], ['Front!', 'Tornar de cara al front', { r: 0 }],
    ['Portez vos armes!', 'L\'arma a l\'espatlla', { p: 'portez' }], ['L\'arme au bras!', 'L\'arma recolzada al braç', { p: 'bras' }], ['Reposez-vous sur vos armes!', 'La culata a terra', { p: 'repose' }], ['Croisez la baïonnette!', 'La baioneta cap endavant', { p: 'croise' }], ['Apprêtez vos armes!', 'Preparar l\'arma per fer foc', { p: 'apprete' }], ['En joue!', 'Apuntar', { p: 'joue' }]];
  function startDrill(J) {
    const B = BV().state, id = J.d; if (!B || D) return;
    if (shown()) WD().closeCard(); centre(B); spd = 1;
    const men = J.men.map(man).filter(Boolean);
    D = { id, J, men, t: 0, ph: 'form', i: 0, hit: [], B, p: 'portez', r: 0, h0: Math.atan2(-B.s[1], -B.s[0]), px: 0 }; for (const q of men) { q.task = J.id; q.act = ''; q.seat = null; }
    const L = id === 'tir';
    D.front = L ? Math.atan2(B.f[1], B.f[0]) : D.h0; D.h = D.front;
    men.forEach((q, i) => { const k = i - (men.length - 1) / 2, p = L ? P(9, -1.2 - k * 0.75 - 1.5) : P(k * 0.75, -4); BV().go(q, [Object.assign(p, { h: D.front })]); q.drill = true; });
    V3D_KIT.clear.add('campdrill', (x, y) => { const c = P(L ? 24 : 0, L ? -2.5 : -7); return Math.abs((x - c.x) * B.f[0] + (y - c.y) * B.f[1]) < (L ? 18 : 6) && Math.abs((x - c.x) * B.s[0] + (y - c.y) * B.s[1]) < (L ? 3.2 : 6.5); });
    if (L) { const { T3, piece, merge, box, cyl, MAT, hgt } = V3D_KIT, c = P(34, -2.7), G = GEO.target || (GEO.target = merge([box(0.06, 1.8, 0.75), box(0.07, 0.09, 0.8), box(0.07, 0.09, 0.8)].map((g, i) => piece(g, i ? '#5b3f26' : '#d9cfae', 0, i ? (i === 1 ? 0.35 : 1.65) : 1.05, 0)).concat([-0.3, 0.3].map(z => piece(cyl(0.035, 0.04, 1.2, 6), '#5b3f26', 0.06, 0.4, z)),
        [[0.3, '#27407c'], [0.21, '#efe9da'], [0.1, '#a8322c']].map(([r, h], i) => piece(cyl(r, r, 0.012, 18), h, -0.034 - i * 0.006, 1.15, 0, 0, 0, Math.PI / 2)))));
      const m = D.board = new T3.Mesh(G, MAT); m.position.set(c.x, hgt(c.x, c.y), c.y); m.rotation.y = -D.front; m.castShadow = true; V3D_VIEW.scene.add(m); D.tg = { x: c.x, y: c.y, h: hgt(c.x, c.y) + 1.15 }; }
    el = document.createElement('div'); el.id = 'drill3'; document.body.appendChild(el); el.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) press(b.dataset.k); });
    document.body.classList.add('party3');
    window.V3D_PARTY = { on: true, cam: null }; camera();
    show('<small>' + tr(SK[id].n) + '</small><div class="cmd">' + tr('A formar!') + '</div>');
  }
  function show(h) { if (el && el._h !== h) { el._h = h; el.innerHTML = h; } }
  function camera() {
    const L = D.id === 'tir', a = L ? P(4.6, -1.2) : P(-2.2, -10.4), b = L ? P(34, -2.7) : P(0, -3.4), n = L ? 0.14 : 0;
    if (L && D.ph !== 'form') { const q = D.men[D.i % D.men.length], r = Math.cos(D.front), s = Math.sin(D.front); a.x = q.x - r * 0.4 - s * 0.38; a.y = q.y - s * 0.4 + r * 0.38; }
    const C = V3D_PARTY.cam, c = { px: a.x, pz: a.y, ph: L ? 1.72 : 2.5, ax: b.x, az: b.y, ah: L ? 1.2 : 1.0, fov: L ? 26 : 43, fogN: 60, fogF: 320 };
    if (C && n) for (const k of ['px', 'pz']) c[k] = C[k] + (c[k] - C[k]) * n;
    V3D_PARTY.cam = c;
  }
  const pip = n => '<div class="pips">' + Array.from({ length: n }, (_, i) => '<i class="' + (D.hit[i] === undefined ? '' : D.hit[i] ? 'y' : 'n') + '"></i>').join('') + '</div>';
  function arm(p) { for (const q of D.men) { q.m.armed = p; if (p === 'charge') q.m.ld = D.ld || 0; } }
  function begin() { D.ph = 'play'; D.t = 0; D.i = 0; arm('portez'); window.SFX && SFX.stomp && SFX.stomp(); next(); }
  function next() {
    D.t = 0; D.done = false;
    if (D.id === 'car') { if (D.i >= 12) return end(); D.span = 1.75 - 0.05 * lvl('car') - D.i * 0.035; D.lo = 0.52 + Math.random() * 0.22; D.w = 0.17 - D.i * 0.003; }
    else if (D.id === 'tir') { if (D.i >= 5) return end(); D.men.forEach((q, i) => { q.m.armed = i === D.i % D.men.length ? 'joue' : 'portez'; }); D.sd = Math.random() * 100; }
    else { if (D.i >= 8) return end(); D.span = 7 - D.i * 0.35;
      const L = ESC.filter(e => e !== D.q && !(e[2].r === D.r && e[2].r !== undefined) && !(e[2].r === 0 && !D.r) && e[2].p !== D.p); D.q = L[Math.floor(Math.random() * L.length)];
      D.op = [D.q].concat(ESC.filter(e => e !== D.q).sort(() => Math.random() - 0.5).slice(0, 3)).sort(() => Math.random() - 0.5); D.ans = null;
      let h = ''; D.op.forEach((o, i) => { h += '<button data-k="' + (i + 1) + '"><b>' + (i + 1) + '</b>' + tr(o[1]) + '</button>'; }); D.oph = h; }
    if (window.SFX && SFX.click) SFX.click();
  }
  function press(k) {
    if (!D) return;
    if (k === 'escape') { stopDrill(); return; }
    if (D.ph === 'end') { if (k === ' ' || k === 'enter' || k === 'ok') practise(); return; }
    if (D.ph !== 'play' || D.done) return;
    if (D.id === 'car' && (k === ' ' || k === 'enter')) { const u = D.t / D.span; beat(u >= D.lo - 0.02 && u <= D.lo + D.w + 0.02); }
    if (D.id === 'tir' && (k === ' ' || k === 'enter') && D.t > 0.7) fire();
    if (D.id === 'esc' && k >= '1' && k <= '4') answer(+k - 1);
  }
  function beat(ok) {
    D.hit[D.i] = ok; D.done = true; D.dt = 0.38; D.ld = (D.i + 1) / 12;
    if (D.i < 11) arm('charge'); else arm('portez');
    if (!ok) D.late = D.men[D.i % D.men.length]; if (D.late && !ok) D.late.m.armed = 'portez';
    if (window.SFX) ok ? SFX.stomp && SFX.stomp() : SFX.click && SFX.click();
  }
  function aim() {                                                          // the sight's wander about the target, in metres on the board
    const t = D.t + D.sd, k = 0.62 * (1 - 0.08 * (lvl('tir') - 1)) * (1 + Math.max(0, D.t - 6) * 0.12);
    return [k * (0.62 * Math.sin(t * 1.3) + 0.38 * Math.sin(t * 2.9 + 1)), k * (0.6 * Math.sin(t * 1.7 + 2) + 0.4 * Math.sin(t * 3.7))];
  }
  function fire() {
    const [a, b] = aim(), r = Math.hypot(a, b), q = D.men[D.i % D.men.length], h = D.front;
    D.pt = r < 0.1 ? 3 : r < 0.21 ? 2 : r < 0.33 ? 1 : 0; D.px += D.pt; D.hit[D.i] = D.pt > 0; D.done = true; D.dt = 1.5;
    if (typeof FX !== 'undefined') { FX.push({ k: 'shot', x: q.x + Math.cos(h) * 1.25, y: q.y + Math.sin(h) * 1.25, a: h, t: 0 }); }
    if (window.SFX) SFX.shot(0);
  }
  function answer(i) {
    const o = i >= 0 ? D.op[i] : null, ok = o === D.q; D.hit[D.i] = ok; D.done = true; D.dt = ok ? 1.5 : 2.4; D.ans = i;
    const e = D.q[2]; if (e.p) { D.p = e.p; D.men.forEach(q => { q.m.armed = e.p; }); }
    if (e.r !== undefined) { D.r = e.r === 0 ? 0 : e.r; D.h = e.r === 0 ? D.front : wrap(D.h + e.r * Math.PI / 2); if (Math.abs(wrap(D.h - D.front)) < 0.1) D.r = 0; for (const q of D.men) BV().go(q, [{ x: q.x, y: q.y, h: D.h }]); }
    if (window.SFX) ok ? SFX.stomp && SFX.stomp() : SFX.click && SFX.click();
  }
  function end() {
    const n = D.hit.filter(Boolean).length, id = D.id, top = id === 'car' ? 12 : id === 'tir' ? 5 : 8, f = id === 'tir' ? D.px / 15 : n / top;
    const g = f >= 0.85 ? 4 : f >= 0.6 ? 3 : f >= 0.35 ? 2 : 1;
    D.ph = 'end'; arm('portez'); D.J.g = g;
    if (g >= 3) W().stats.mor = clamp(W().stats.mor + 2, 0, 100); CO().sync();
    const word = g === 4 ? 'Molt ben fet. Així s\'ha de fer davant l\'enemic.' : g === 3 ? 'Bé. Encara hi ha qui mira el veí.' : g === 2 ? 'Va sortint. Demà hi tornarem.' : 'Cal més pràctica. Demà, una altra vegada.';
    D.gain = '✓ ' + tr(SK[id].n) + ': ' + (id === 'tir' ? D.px + '/15 ' + tr('punts') : n + '/' + top) + '. ' + tr('Ara hi treballaran fins que es compleixi l\'hora.');
    show('<small>' + tr(SK[id].n) + '</small><div class="cmd">' + (id === 'tir' ? D.px + ' / 15' : n + ' / ' + top) + '</div>' + pip(top) + '<div>' + D.gain.slice(2) + '</div><div class="go"><button class="m" data-k="ok">' + tr('D\'acord') + ' (' + tr('Espai') + ')</button></div>');
    say(word, 4500);
  }
  // The game is over: the men go on practising in their rank until the hour is done (PR), the player is free again.
  let PR = null;
  function clearGame() { if (el) el.remove(); el = null; if (aimEl) aimEl.remove(); aimEl = null; document.body.classList.remove('party3'); window.V3D_PARTY = null; }
  function practise() { const d = D; if (!d) return; D = null; clearGame(); PR = d; d.t = 0; for (const q of d.men) if (d.r) BV().go(q, [{ x: q.x, y: q.y, h: d.front }]); hud(true); }
  function endPractice(J) {                                                 // the hour is done (or cut short by the march or the night): each man keeps what he has learnt
    const g = J.g || 0, L = crew(J); closeDrill(J, true); if (!g) return;
    for (const m of L) { if (!m.dr || m.dr.d !== W().day) m.dr = { d: W().day }; m.dr[J.d] = 1; m.fa = clamp(m.fa + 6, 0, 100); if (CO().teach(m, J.d, g * 2)) up.push([m, J.d]); }
    WD().toast('✓ <b>' + tr(SK[J.d].n) + '</b><br>' + tr('{N} homes').replace('{N}', L.length) + ' · +' + g * 2 + ' ' + tr('d\'experiència'), 5000); tell(); WD().save(); render();
  }
  function closeDrill(J, done) {
    const d = D && D.J === J ? D : PR && PR.J === J ? PR : null; if (!done && !J.g && !J.back) { J.back = 1; for (const [i, n] of J.in[0] || []) IT().add(i, n); }
    if (d) { if (D === d) { D = null; clearGame(); } PR = null; V3D_KIT.clear.remove('campdrill'); if (d.board && d.board.parent) d.board.parent.remove(d.board); }
    const k = jobs().indexOf(J); if (k >= 0) jobs().splice(k, 1); for (const i of J.men) free(i);
  }
  function stopDrill() { const J = D ? D.J : PR ? PR.J : null; if (!J) return; if (J.g) endPractice(J); else closeDrill(J); }
  // what the rank does while it practises: the load by its times, a shot one after the other, the carriages of the arms
  function practiceTick(dt) {
    const d = PR, F = body(); if (BV().state !== d.B) { PR = null; return; } d.t += dt * F; if (!d.men.every(BV().there)) return;
    if (d.id === 'car') { const u = d.t % 26; for (const q of d.men) { q.m.armed = u < 20 ? 'charge' : u < 23 ? 'joue' : 'portez'; q.m.ld = clamp(Math.floor(u / 20 * 12 + 1) / 12, 0, 1); } }
    else if (d.id === 'tir') { const n = d.men.length, u = d.t % (n * 5), k = Math.floor(u / 5); d.men.forEach((q, i) => { const a = (k - i + n) % n; q.m.armed = a === 0 ? 'joue' : a <= 3 ? 'charge' : 'portez'; if (a && a <= 3) q.m.ld = clamp((a - 1 + (u % 5) / 5) / 3, 0, 1); }); }
    else { const P1 = ['portez', 'bras', 'portez', 'croise', 'portez', 'apprete', 'joue', 'apprete', 'portez', 'repose'], u = Math.floor(d.t / 3.2); for (const q of d.men) q.m.armed = P1[u % P1.length]; }
  }
  function tick(dt) {
    if (!D) return;
    if (BV().state !== D.B || !WD().inWorld()) return stopDrill();
    D.t += dt;
    if (D.ph === 'form') { if (D.men.every(BV().there) || D.t > 25) begin(); else if (D.t > 12 && !D.men.slice(0, 5).every(BV().there)) { /* the far ones still come */ } }
    if (!D) return;
    camera();
    if (D.ph !== 'play') return;
    if (D.done) { D.dt -= dt; if (D.dt <= 0) { D.i++; next(); if (!D || D.ph !== 'play') return; } }
    if (D.id === 'car') {
      const u = Math.min(1, D.t / D.span); if (!D.done && u >= 1) beat(false);
      show('<small>' + tr(SK.car.n) + ' · ' + (D.i + 1) + '/12</small><div class="cmd">' + ORD[D.i][0] + '</div><div>' + tr(ORD[D.i][1]) + '</div><div class="beat"><u style="left:' + D.lo * 100 + '%;width:' + D.w * 100 + '%"></u><b></b></div>' + pip(12) + '<div class="go"><button data-k=" ">' + tr('Ara!') + ' (' + tr('Espai') + ')</button></div>');
      const b = el.querySelector('.beat b'); if (b && !D.done) b.style.left = u * 100 + '%';
    } else if (D.id === 'tir') {
      if (!aimEl) { aimEl = document.createElement('div'); aimEl.id = 'aim3'; aimEl.innerHTML = '<svg viewBox="-37 -37 74 74" width="74" height="74"><circle r="24" fill="none" stroke="#fff" stroke-width="2.4"/><circle r="24" fill="none" stroke="#1b2233" stroke-width=".8"/><path d="M-35 0H-9M9 0H35M0-35V-9M0 9V35" stroke="#fff" stroke-width="2.4"/><circle r="2.6" fill="#c9473a"/></svg>'; document.body.appendChild(aimEl); }
      const [a, b] = D.done ? D.last : (D.last = aim()), v = new V3D_KIT.T3.Vector3(D.tg.x - Math.sin(D.front) * a, D.tg.h + b, D.tg.y + Math.cos(D.front) * a).project(V3D_VIEW.cam3), r = V3D_KIT.viewRect();
      aimEl.style.transform = 'translate(' + ((v.x + 1) / 2 * r.width).toFixed(1) + 'px,' + ((1 - v.y) / 2 * r.height).toFixed(1) + 'px)'; aimEl.style.display = v.z < 1 ? '' : 'none';
      show('<small>' + tr(SK.tir.n) + ' · ' + Math.min(5, D.i + 1) + '/5</small><div class="cmd">' + (D.done ? tr(['Fora!', 'A la vora: 1 punt', 'Bon tret: 2 punts', 'Al mig: 3 punts'][D.pt]) : 'En joue… Feu!') + '</div><div>' + tr('Dispara quan la mira passi pel centre. Si esperes massa, el pols tremola.') + '</div>' + pip(5) + '<div class="go"><button data-k=" ">' + tr('Foc!') + ' (' + tr('Espai') + ')</button></div>');
    } else {
      if (!D.done && D.t > D.span) answer(-1);
      show('<small>' + tr(SK.esc.n) + ' · ' + (D.i + 1) + '/8</small><div class="cmd">' + D.q[0] + '</div><div class="beat" style="height:8px"><u style="left:0;width:100%"></u></div><div class="op">' + D.oph + '</div>' + pip(8));
      const b = el.querySelector('.beat u'); if (b && !D.done) b.style.width = Math.max(0, 1 - D.t / D.span) * 100 + '%';
      if (D.done) el.querySelectorAll('.op button').forEach((x, i) => { x.className = D.op[i] === D.q ? 'y' : i === D.ans ? 'n' : ''; });
    }
  }
  window.KEYGATE && KEYGATE.push((e, down) => {
    if (!D || (window.DLG && DLG.on()) || e.metaKey || e.ctrlKey || e.altKey || /^F\d+$/.test(e.key)) return false;
    if (down && !e.repeat) press((e.key || '').toLowerCase()); return true;
  });
  const _uc = updateCo; updateCo = function (dt) { const r = _uc.apply(this, arguments); if (window.COMPANY && WD().inWorld()) { if (D) tick(dt); if (PR) practiceTick(dt); tickWork(dt); } return r; };  // ---------- what the camp gives to a mission ----------
  function toMission(level, co) {
    level.ownLoad = 1 - 0.03 * (lvl('car') - 1); level.ownAim = 1 + 0.03 * (lvl('tir') - 1);
    level.driftScale = (level.driftScale || 1) * (1 - 0.05 * (lvl('esc') - 1));
    const f = W().fed; if (f && W().day - f.d <= 1) co.cansament = clamp(co.cansament + 5 * f.n, 0, 100);   // a hot meal within the last day
  }
  // the camp has just been made: the men of the tasks left half done go back to them; the first time, where everything is
  function ready() {
    placeAll(); const n = jobs().filter(J => J.r).length;
    if (window.FIRSTCAMP && FIRSTCAMP.due()) { W().campTold = 1; return; }    // its lesson tells it all (firstcamp.js)
    WD().toast('<b>E</b>: ' + tr('el campament') + ' · <b>T</b>: ' + tr('la velocitat') + ' · <b>K</b>: ' + tr('a dormir') + (n ? '<br>' + tr('Els homes reprenen la feina que havien deixat a mitges.') : W().campTold ? '' : '<br>' + tr('O clica un taller: cuina, costura, sabateria, armeria, infermeria i instrucció.')), W().campTold && !n ? 4000 : 9000); W().campTold = 1;
  }

  window.CAMP3D = { open, at, slept, toMission, ready, bench, stopDrill, make, press, lvl, xp, R, PART, SK, hooks: H, why: id => why(RR[id]), drilling: () => D, practising: () => PR,
    order, cancel, recrew, jobs, status, jobOf, placeAll, hold, speed, body, cycle, setSpeed, badges, rate, eff, counts, SEAT };
})();
