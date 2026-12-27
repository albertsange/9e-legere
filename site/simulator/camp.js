// 9e Simulator · web3d prototype: the camp as the centre of the company's life (owner, 26 December 2026: «vull que
// incorporis el campament com a centre neuràlgic de tot: allà es pot practicar instrucció, per ser més eficient al
// combat, practicar costura per cosir els hàbits, sabateria…, has de crear receptes, la cuina també s'ha de poder fer
// només al campament i poder-la levejar»). docs/CAMP_AND_MISSIONS.md.
//
// The bivouac (bivouac.js) stands and its men sit at the workshops; E, or a click on a workshop, opens this window:
// - Sewing, cobbling, the armoury and the kitchen: recipes made with the store's things (items.js) and hours of the
//   day. Each trade has five levels, learnt by working at it; a better hand opens new recipes and does better work.
// - The infirmary: feet, wounds and fevers, with the store's remedies.
// - The drill: three exercises played in front of the camp by eight men. The charge in twelve times (the player beats
//   the time), the target (he takes aim), the school of the platoon (he understands the French commands). What is learnt
//   goes with the company into the missions: it loads sooner, aims better and keeps its line better (CAMP3D.toMission).
// - The fatigue parties: wood and the woods' things, the farms, the last battlefield near by.
// - The night: the order to sleep (K). A camp's day has eight hours of work; the night gives them back.
// The cooking is done only here. The texts are in Catalan; the English is in i18n/en.json.
(() => {
  'use strict';
  const tr = s => (typeof i18nTr === 'function' ? i18nTr(s) : s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
  const WD = () => window.WORLD, IL = () => window.INTERLUDE, CO = () => window.COMPANY, BV = () => window.BIVOUAC, IT = () => window.ITEMS;
  const W = () => WD().state();
  const say = (t, ms = 5000) => IL() && IL().sayNow('biberon_assenyala', t, ms);

  // ---------- the trades and their levels ----------
  const LV = [0, 3, 8, 16, 28], HOURS = 8;                                  // the work (points) each level asks for; the hours of work in a camp's day
  const SK = {
    cus: { n: 'Costura', ico: 'tailor', d: 'Els sastres de la companyia: apedaçar, filar, tenyir i cosir peces noves.', up: 'Els pedaços duren més.' },
    sab: { n: 'Sabateria', ico: 'cobbler', d: 'Greix, soles i tatxes. Sense sabates no hi ha marxa.', up: 'Les soles aguanten més.' },
    arm: { n: 'Armeria', ico: 'armourer', d: 'Els fusells nets, les pedres a lloc i les cartutxeres plenes.', up: 'Els fusells queden més ben revisats.' },
    cuina: { n: 'Cuina', ico: 'kitchen', d: 'L\'olla de cada esquadra. Un plat calent aixeca els homes i els fa rendir més a la missió de l\'endemà.', up: 'Els plats animen i refan més.' },
    car: { n: 'Càrrega en dotze temps', ico: 'drill' }, tir: { n: 'Tir al blanc', ico: 'drill' }, esc: { n: 'Escola de peloton', ico: 'drill' }
  };
  const st = () => { const w = W(); if (!w.craft) w.craft = {}; if (!w.campD) w.campD = {}; return w.craft; };
  const xp = k => st()[k] || 0, lvl = k => LV.filter(v => xp(k) >= v).length;
  const day = () => { st(); return W().campD; };                            // what has been done since the last night: { h, hot, dr: {}, par: {} }
  const left = () => HOURS - (day().h || 0);
  function learn(k, n) { const a = lvl(k); st()[k] = xp(k) + n; return lvl(k) > a ? ' ' + tr('{K}: nivell {N}!').replace('{K}', tr(SK[k].n)).replace('{N}', lvl(k)) : ''; }
  function pass(h) { const w = W(); day().h = (day().h || 0) + h; w.hour += h; if (w.hour >= 24) { w.hour -= 24; w.day++; } }
  // the morning after (bivouac.js, or a night in a town): the hours again, and what was left to tan or to dry
  function slept() {
    const w = W(), d = day(), c = d.cure || []; w.campD = {};
    for (const [id, n] of c) IT().add(id, n);
    if (c.length) setTimeout(() => WD().toast(c.map(([id, n]) => '<b>' + n + ' × ' + tr(IT().I[id].n) + '</b>').join(' · ') + ' ' + tr('ja és a punt.'), 5000), 3000);
  }

  // ---------- the recipes ----------
  // k: the trade · l: the level it asks for · h: hours · in: [[id, n]…] («a|b»: either) · out: [id, n] · go: what the
  // work does (→ text) · ok/no: when there is use for it · hot: a meal { pa, mor, fat, hp, ill, fed }
  const mend = (keys, base) => l => { CO().mendAll(keys, base + 5 * (l - 1)); return tr('Tota la companyia, una mica més ben equipada.'); };
  const R = [
    { id: 'pedacos', k: 'cus', l: 1, h: 2, n: 'Apedaçar la roba', d: 'Pedaços i costures a casaques, armilles, calces i polaines de tothom.', in: [['bluecloth|greycloth|linen|pelts', 1], ['thread', 1]], go: mend(['sk', 'hb', 'ar', 'ca', 'po', 'ct'], 18) },
    { id: 'desfer', k: 'cus', l: 1, h: 1, n: 'Desfer una casaca vella', d: 'Del drap gastat encara se\'n treuen un bon tros i el fil de les costures.', in: [['oldcoat', 1]], out: ['greycloth', 1], out2: ['thread', 1] },
    { id: 'filar', k: 'cus', l: 1, h: 2, n: 'Filar la llana', d: 'Amb el fus, com a casa: de la llana de les cledes en surt fil per cosir.', in: [['wool', 1]], out: ['thread', 2] },
    { id: 'benes', k: 'cus', l: 1, h: 1, n: 'Fer benes i draps de fil', d: 'Tela neta, tallada en tires i enrotllada.', in: [['linen', 1]], out: ['bandage', 2] },
    { id: 'mitjons', k: 'cus', l: 2, h: 2, n: 'Mitjons de punt', d: 'Quatre agulles i paciència vora el foc.', in: [['wool', 1]], out: ['socks', 2] },
    { id: 'camisa', k: 'cus', l: 2, h: 2, n: 'Camisa de lli', d: 'La peça que toca la pell: neta, evita la febre.', in: [['linen', 1], ['thread', 1]], out: ['shirt', 1] },
    { id: 'polaines', k: 'cus', l: 2, h: 2, n: 'Polaines', d: 'De drap gruixut, amb botonada al costat: guarden la sabata del fang.', in: [['greycloth', 1], ['thread', 1]], out: ['gaiters', 2] },
    { id: 'tenyir', k: 'cus', l: 2, h: 2, n: 'Tenyir drap de blau', d: 'Un banc de pastell i el drap gris surt blau de casaca.', in: [['greycloth', 1], ['woad', 1]], out: ['bluecloth', 1] },
    { id: 'teixir', k: 'cus', l: 3, h: 3, n: 'Teixir i abatanar drap', d: 'Un teler de cintura i un cossi: tres velles de llana fan un tall de drap de capot.', in: [['wool', 3]], out: ['greycloth', 1] },
    { id: 'capot', k: 'cus', l: 3, h: 4, n: 'Capot', d: 'Dos talls de drap gris, gruixut i ample, per a les nits de guàrdia.', in: [['greycloth', 2], ['thread', 1]], out: ['greatcoat', 1] },
    { id: 'casaca', k: 'cus', l: 4, h: 5, n: 'Casaca de chasseur', d: 'La feina més difícil: drap blau, folre de lli, vius blancs i quatre dotzenes de botons.', in: [['bluecloth', 2], ['linen', 1], ['thread', 1]], out: ['habit', 1] },

    { id: 'greix', k: 'sab', l: 1, h: 1, n: 'Engreixar les sabates', d: 'Sèu calent al cuir: no hi entra l\'aigua i no s\'esquerda.', in: [['tallow', 1]], go: mend(['sh'], 18) },
    { id: 'soles', k: 'sab', l: 1, h: 2, n: 'Posar soles i cosir corretges', d: 'Mitges soles amb tatxes, i les corretges de les motxilles.', in: [['leather', 1], ['nails', 1]], go: mend(['sh', 'mx'], 25) },
    { id: 'adobar', k: 'sab', l: 1, h: 2, n: 'Adobar una pell', d: 'Rascar-la, greixar-la i fumar-la. Serà cuir demà al matí.', in: [['deerhide|pelts', 1], ['tallow', 1]], cure: ['leather', 2] },
    { id: 'sabates', k: 'sab', l: 2, h: 3, n: 'Un parell de sabates', d: 'Dretes, iguals per als dos peus, com les de l\'ordenança.', in: [['leather', 1], ['nails', 1], ['thread', 1]], out: ['shoes', 1] },
    { id: 'ferrades', k: 'sab', l: 4, h: 5, n: 'Tres parells de sabates ferrades', d: 'Un bon taller les fa de tres en tres, sense malgastar cuir.', in: [['leather', 2], ['nails', 2], ['thread', 1]], out: ['shoes', 3] },

    { id: 'netejar', k: 'arm', l: 1, h: 2, n: 'Netejar els fusells', d: 'Desmuntar el pany, bufar l\'oïda i treure el rovell del canó.', in: [], go: mend(['mu'], 10) },
    { id: 'greixar', k: 'arm', l: 1, h: 2, n: 'Revisar i greixar els panys', d: 'Amb l\'estoig de neteja es fa la feina ben feta.', in: [['oilkit', 1]], go: mend(['mu'], 25) },
    { id: 'pedres', k: 'arm', l: 1, h: 1, n: 'Repartir les pedres de foguer', d: 'Una pedra nova a qui no en té.', in: [], ok: () => CO().stock.get('flints') > 0 && CO().men().some(m => m.fl < 1), no: 'Tothom en té, o el magatzem és buit.', go: () => { CO().act.allFlints(); CO().sync(); return tr('Cap fusell sense pedra.'); } },
    { id: 'cartutxos', k: 'arm', l: 2, h: 2, n: 'Fer cartutxos', d: 'Fondre plom, embolicar i doblegar. Serveixen per a l\'exercici de tir i per a les partides.', in: [['powder', 1], ['lead', 1]], out: ['cartridges', 2] },

    { id: 'peus', k: 'cur', l: 1, h: 1, n: 'Curar els peus nafrats', d: 'Aigua tèbia, sèu i draps nets.', in: [['tallow|bandage', 1]], ok: () => CO().ill(['peus']) > 0, no: 'Ningú no té els peus nafrats.', go: () => { CO().treat(['peus']); return tr('Els peus, curats.'); } },
    { id: 'ferides', k: 'cur', l: 1, h: 1, n: 'Canviar els embenats', d: 'Els homes més febles recuperen forces.', in: [['bandage', 1]], ok: () => CO().men().some(m => CO().present(m) && m.hp < 70), no: 'Tothom està prou fort.', go: () => { for (const m of CO().men()) if (CO().present(m) && m.hp < 70) m.hp = Math.min(100, m.hp + 20); CO().sync(); return tr('Els més febles tenen millor cara.'); } },
    { id: 'febre', k: 'cur', l: 1, h: 1, n: 'Tisana per a la febre i els refredats', d: 'Camamilla, saüc i mel si n\'hi ha. I flassades.', in: [['herbs', 1]], ok: () => CO().ill(['febre', 'refredat']) > 0, no: 'Ningú no té febre.', go: () => { CO().treat(['febre', 'refredat']); return tr('La febre ha baixat.'); } },

    { id: 'sopa', k: 'cuina', l: 1, h: 1, pic: 'd_soup', n: 'Sopa de pa i cols', d: 'La sopa de cada dia: aigua, cols, naps i una ració de pa.', in: [['bread', 1], ['cabbage', 1]], hot: { mor: 5, fat: 5, hp: 4, fed: 1 } },
    { id: 'truita', k: 'cuina', l: 1, h: 1, pic: 'd_omelette', n: 'Truita de bolets', d: 'Els ous de les granges i els bolets del bosc.', in: [['eggs', 1], ['mushrooms', 1]], hot: { pa: 1, mor: 6, fat: 4, hp: 4, fed: 1 } },
    { id: 'rostit', k: 'cuina', l: 1, h: 2, pic: 'd_roast', n: 'Rostit de caça', d: 'A l\'ast sobre les brases, amb un pessic de sal.', in: [['venison|hare', 1], ['salt', 1]], hot: { pa: 1, mor: 9, fat: 5, hp: 7, fed: 1 } },
    { id: 'pa', k: 'cuina', l: 2, h: 2, pic: 'd_flatbread', n: 'Pa a les brases', d: 'Coques de farina i sal sobre una pedra calenta. Es guarden.', in: [['flour', 1], ['salt', 1]], out: ['bread', 4] },
    { id: 'brou', k: 'cuina', l: 2, h: 2, pic: 'd_broth', n: 'Brou per als malalts', d: 'Fluix i calent, amb herbes: refà els homes febles.', in: [['cabbage', 1], ['herbs', 1], ['hare|ham|venison', 1]], hot: { mor: 4, fat: 4, hp: 18, ill: ['refredat', 'febre'], fed: 1 } },
    { id: 'estofat', k: 'cuina', l: 2, h: 3, pic: 'stew', n: 'Estofat de cérvol', d: 'Tres hores de foc lent. La millor olla del regiment.', in: [['venison', 1], ['cabbage', 1], ['salt', 1]], hot: { pa: 2, mor: 12, fat: 8, hp: 8, fed: 2 } },
    { id: 'civet', k: 'cuina', l: 3, h: 3, pic: 'd_civet', n: 'Civet de llebre', d: 'La llebre amb la seva salsa i un raig d\'aiguardent.', in: [['hare', 1], ['cabbage', 1], ['brandy', 1]], hot: { pa: 1, mor: 15, fat: 8, hp: 8, fed: 2 } },
    { id: 'galetes', k: 'cuina', l: 3, h: 2, pic: 'biscuits', n: 'Galetes de mel', d: 'Duren setmanes a la motxilla: es reparteixen quan la marxa es fa llarga.', in: [['flour', 1], ['honey', 1], ['eggs', 1]], out: ['biscuits', 3] },
    { id: 'olla', k: 'cuina', l: 4, h: 3, pic: 'd_ardennes', n: 'Olla de les Ardenes', d: 'Pernil fumat, cols, naps i bolets. Se n\'olora des de l\'altra riba.', in: [['ham', 1], ['cabbage', 1], ['mushrooms', 1]], hot: { pa: 2, mor: 18, fat: 12, hp: 12, fed: 2 } }
  ];
  const pick = id => id.split('|').find(q => IT().count(q) > 0) || id.split('|')[0];
  const has = r => r.in.every(([id, n]) => IT().count(pick(id)) >= n);
  // why a recipe cannot be made now ('' when it can)
  function why(r) {
    if (SK[r.k] && lvl(r.k) < r.l) return tr('Nivell {N}').replace('{N}', r.l);
    if (r.hot && (day().hot || 0) >= 2) return tr('Avui ja han menjat calent dos cops.');
    if (r.k === 'cuina' && !(BV().state && BV().state.fires.some(F => F.lit))) return tr('Cap foc encès.');
    if (left() < r.h) return tr('Avui ja no queden hores.');
    if (!has(r)) return tr('Falta material.');
    if (r.ok && !r.ok()) return tr(r.no);
    return '';
  }
  function eat(m, l) {
    const S = W().stats, k = 1 + 0.12 * (l - 1), w = W();
    if (CO()) { for (const q of CO().men()) if (CO().present(q)) { q.mo = clamp(q.mo + m.mor * k, 0, 100); q.fa = clamp(q.fa - m.fat * k, 0, 100); q.hp = clamp(q.hp + m.hp * k, 0, 100); } if (m.ill) CO().treat(m.ill); w._agg = null; CO().sync(); }
    if (m.pa) S.pa = clamp(S.pa + m.pa, 0, 12);
    w.fed = { d: w.day, n: m.fed };
    return '+' + Math.round(m.mor * k) + ' ' + tr('de moral') + ' · −' + Math.round(m.fat * k) + ' ' + tr('de fatiga') + (m.pa ? ' · +' + m.pa + ' ' + tr('racions') : '');
  }
  function make(id) {
    const r = R.find(q => q.id === id); if (!r || why(r)) return '';
    const l = SK[r.k] ? lvl(r.k) : 1;
    for (const [i, n] of r.in) IT().take(pick(i), n);
    pass(r.h);
    let t = '';
    if (r.hot) { day().hot = (day().hot || 0) + 1; t = eat(r.hot, l); }
    if (r.go) t = r.go(l);
    for (const o of [r.out, r.out2]) if (o) { IT().add(o[0], o[1]); t += (t ? ' · ' : '') + '+' + o[1] + ' ' + tr(IT().I[o[0]].n); }
    if (r.cure) { (day().cure = day().cure || []).push(r.cure); t = tr('Demà al matí') + ': +' + r.cure[1] + ' ' + tr(IT().I[r.cure[0]].n); }
    if (SK[r.k]) t += learn(r.k, r.h);
    WD().save(); window.SFX && SFX.ding && SFX.ding();
    if (H.made) for (const f of H.made) f(r.id);
    return t;
  }
  const H = { made: [] };                                                   // for the errands that ask for something made at the camp

  // ---------- the fatigue parties ----------
  const reg = () => { const h = WD().head(), B = window.V3D_BIOMES; return B && B.active() ? B.name(h[0], h[1]) : 'bocage'; };
  const field = () => { const d = window.WALK_OPEN && WALK_OPEN.mon1, h = WD().head(); return d && d.posts.find(p => typeof CAMP_PROG !== 'undefined' && CAMP_PROG[p.mission] && Math.hypot(p.x - h[0], p.y - h[1]) < 700); };
  const PART = [
    { id: 'bosc', n: 'Al bosc, per llenya', d: 'Quatre homes amb destrals i cistells. Porten llenya i el que el bosc dona.', h: 2,
      get: u => [['firewood', 2], [u(['mushrooms', 'mushrooms', 'herbs', 'berries', 'honey']), 1], [u(['tallow', 'herbs', 'mushrooms']), 1]] },
    { id: 'granges', n: 'A les granges del voltant', d: 'Un cop de mà a l\'era i una ració de pa, a canvi del que tinguin.', h: 3, need: [['bread', 1]],
      get: u => [['cabbage', 1], [u(['wool', 'wool', 'linen', 'flour']), u([1, 2])], [u(['eggs', 'flour', 'linen', 'salt', 'tallow']), 1]] },
    { id: 'camp', n: 'Al camp de batalla més proper', d: 'Casaques, plom i corretges que ningú no ha recollit. Primer es dona sepultura als morts.', h: 3, ok: () => !!field(), no: 'No hem guanyat cap batalla prop d\'aquí.',
      get: u => [['oldcoat', u([1, 2])], ['lead', 1], [u(['leather', 'buttons', 'powder', 'thread']), 1]] }
  ];
  function party(id) {
    const p = PART.find(q => q.id === id); if (!p || whyP(p)) return '';
    for (const [i, n] of p.need || []) IT().take(i, n);
    const L = p.get(a => a[Math.floor(Math.random() * a.length)]); pass(p.h); (day().par = day().par || {})[id] = 1;
    for (const [i, n] of L) IT().add(i, n);
    if (CO()) { W().stats.fat = clamp(W().stats.fat + 1, 0, 100); CO().sync(); } WD().save(); window.SFX && SFX.ding && SFX.ding();
    return tr('La partida torna amb') + ': ' + L.map(([i, n]) => n + ' × ' + tr(IT().I[i].n)).join(', ') + '.';
  }
  const whyP = p => (day().par || {})[p.id] ? tr('Avui ja hi han anat.') : p.ok && !p.ok() ? tr(p.no) : left() < p.h ? tr('Avui ja no queden hores.') : (p.need || []).some(([i, n]) => IT().count(i) < n) ? tr('Falta material.') : '';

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
    body.party3 #goal,body.party3 #wIcons,body.party3 #open3 .cmp,body.party3 #open3 .lab,body.party3 #intl3,body.party3 #wHud,body.party3 #wMenu,body.party3 #mapctl,body.party3 #tmini,body.party3 #ctrBtn3,body.party3 #micBtn3,body.party3 #controls{visibility:hidden!important}`;
  document.head.appendChild(css);
  let tab = 'cuina', msg = '';
  const TABS = ['cuina', 'cus', 'sab', 'arm', 'cur', 'ins', 'par'];
  const TAB = Object.assign({ cur: { n: 'Infermeria', ico: 'surgeon', d: 'Un banc net, aigua tèbia i les mans d\'en Lefon.' }, ins: { n: 'Instrucció militar', ico: 'drill', d: 'Vuit homes davant del camp. El que s\'aprèn aquí es nota al combat: només cal un exercici de cada per dia.' },
    par: { n: 'Partides', ico: 'pickup', d: 'Quatre homes surten a buscar el que falta. Cada partida, un cop per dia.' } }, SK);
  const pips = k => { const l = lvl(k), a = LV[l - 1], b = LV[l]; return '<span class="bar"><i style="width:' + (b ? Math.round((xp(k) - a) / (b - a) * 100) : 100) + '%"></i></span>'; };
  const btn = (a, v, ko, t) => '<button class="btn-main" data-a="' + a + '" data-v="' + v + '"' + (ko ? ' disabled' : '') + '>' + tr(t) + '</button>';
  const need = L => L.map(([ids, n]) => { const id = pick(ids), c = IT().count(id); return '<span class="g' + (c < n ? ' ko' : '') + '" title="' + ids.split('|').map(q => tr(IT().I[q].n)).join(' / ') + '"><img src="' + IT().thumb(id) + '" alt="">' + n + ' ' + tr(IT().I[id].n) + (ids.includes('|') && c < n ? '…' : '') + ' · ' + c + '</span>'; }).join('');
  const DR = [
    { id: 'car', d: 'Dotze ordres, dotze moviments. Marca cada temps quan toca.', b: l => '−' + (l - 1) * 3 + ' % ' + tr('de temps de càrrega'), in: [] },
    { id: 'tir', d: 'Cinc trets contra una post a vint-i-cinc metres. Poques companyies en feien: la pólvora és cara.', b: l => '+' + (l - 1) * 3 + ' % ' + tr('d\'encert a les descàrregues'), in: [['cartridges', 1]] },
    { id: 'esc', d: 'Entendre l\'ordre en francès i fer el moviment abans que el veí.', b: l => '−' + (l - 1) * 5 + ' % ' + tr('de desordre a la línia'), in: [] }
  ];
  const whyD = q => (day().dr || {})[q.id] ? tr('Avui ja l\'han fet.') : left() < 1 ? tr('Avui ja no queden hores.') : q.in.some(([i, n]) => IT().count(i) < n) ? tr('Falta material.') : '';
  function list() {
    if (tab === 'ins') return DR.map(q => { const ko = whyD(q), l = lvl(q.id); return '<div class="rc' + (ko ? ' no' : '') + '"><div class="pc">' + PICTO.svg(q.id === 'tir' ? 'armourer' : 'drill', 58) + '</div><h4>' + tr(SK[q.id].n) + '</h4><p>' + tr(q.d) + '</p><div class="in">' + tr('Nivell {N}').replace('{N}', l) + pips(q.id).replace('class="bar"', 'class="bar" style="flex:1"') + need(q.in) + '</div><div class="ft"><span>' + (l > 1 ? q.b(l) : tr('Pujant de nivell, la companyia millora al combat.')) + (ko ? '<br>' + ko : '') + '</span>1 h' + btn('cdrill', q.id, ko, 'Començar') + '</div></div>'; }).join('');
    if (tab === 'par') return PART.map(p => { const ko = whyP(p); return '<div class="rc' + (ko ? ' no' : '') + '"><div class="pc">' + PICTO.svg('pickup', 58) + '</div><h4>' + tr(p.n) + '</h4><p>' + tr(p.d) + '</p><div class="in">' + need(p.need || []) + '</div><div class="ft"><span>' + ko + '</span>' + p.h + ' h' + btn('cparty', p.id, ko, 'Enviar-los') + '</div></div>'; }).join('');
    return R.filter(r => r.k === tab).map(r => { const ko = why(r), o = r.out || r.cure, pc = r.pic || (o && o[0]);
      return '<div class="rc' + (ko ? ' no' : '') + '"><div class="pc">' + (pc ? '<img src="' + (r.pic ? 'img/items/' + r.pic + '.webp' : IT().thumb(pc)) + '" alt="">' : PICTO.svg(TAB[r.k].ico, 58)) + '</div><h4>' + tr(r.n) + (o && o[1] > 1 ? ' ×' + o[1] : '') + '</h4><p>' + tr(r.d) + (o ? ' <b>' + tr('Al magatzem') + ': ' + IT().count(o[0]) + '</b>' : '') + '</p><div class="in">' + (r.in.length ? need(r.in) : tr('No gasta material.')) + '</div><div class="ft"><span>' + ko + '</span>' + r.h + ' h' + btn('cmake', r.id, ko, r.k === 'cuina' ? 'Cuinar' : 'Fer-ho') + '</div></div>'; }).join('');
  }
  function render() {
    const T = TAB[tab], h = WD().tod(), hh = String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor(h % 1 * 60)).padStart(2, '0'), u = day().h || 0;
    const nav = TABS.map(k => '<button class="t' + (k === tab ? ' on' : '') + '" data-a="ctab" data-v="' + k + '">' + PICTO.svg(TAB[k].ico, 34) + '<span>' + tr(TAB[k].n) + '</span>' + (SK[k] ? '<em>' + tr('Nv.') + ' ' + lvl(k) + '</em>' + pips(k) : '<em></em>') + '</button>').join('');
    const html = '<div class="cn"><h3>' + tr('El campament') + '</h3>' + nav + '<div class="ft"><button class="btn-main" data-a="csleep">' + tr('A dormir') + ' (K)</button><button class="btn-sec" data-a="close">' + tr('Tancar') + '</button></div></div>' +
      '<div class="cm"><div class="ch"><div><h3>' + tr(T.n) + '</h3><p>' + tr(T.d) + (T.up && lvl(tab) < 5 ? ' ' + tr('Cada feina ensenya l\'ofici.') + ' ' + tr(T.up) : '') + '</p></div><div class="hr"><b>' + hh + '</b>' + tr('Queden {N} h de feina').replace('{N}', left()) + '<div class="hs">' + Array.from({ length: HOURS }, (_, i) => '<i' + (i < u ? ' class="u"' : '') + '></i>').join('') + '</div></div></div>' +
      (msg ? '<div class="ms">' + msg + '</div>' : '') + '<div class="cl">' + list() + '</div></div>';
    const sc = document.querySelector('#wCard .cl'), top = sc && render.tab === tab ? sc.scrollTop : 0; render.tab = tab;
    WD().card(html); document.querySelector('#wCard>.card').classList.add('campw'); document.querySelector('#wCard .cl').scrollTop = top;
  }
  function open(k) {
    if (!window.COMPANY || !IT() || !BV().state) return;
    if (!BV().open()) { say(BV().state.ph === 'night' ? 'Els homes dormen, chasseur. Marxarem a l\'alba.' : 'Encara estem muntant el camp. De seguida hi som.', 3500); return; }
    if (D) return;
    if (k) tab = k; msg = ''; render();
  }
  const A = WD().act;
  A.ctab = k => { tab = k; msg = ''; render(); };
  A.cmake = id => { const t = make(id); if (t) { msg = '✓ ' + t; render(); } };
  A.cparty = id => { const t = party(id); if (t) { msg = '✓ ' + t; render(); } };
  A.csleep = () => { WD().closeCard(); BV().sleep(); };
  A.cdrill = id => { WD().closeCard(); drill(id); };

  // ---------- the workshops in the camp ----------
  const at = (x, y) => { const B = BV().state; if (!B || !BV().open()) return null; for (const [k, p] of spots(B)) if (Math.hypot(p.x - x, p.y - y) < 3) return k; return null; };
  const spots = B => (B.shops || []).map(S => [S.k, S]).concat(B.fires.slice(0, 1).map(F => ['cuina', F]), B.drill ? [['ins', B.drill]] : []);
  const HGT = { cuina: 2.2, ins: 2 };
  WD().spot({ feat: 'camp', near: () => null, icons: () => BV().active() && BV().open() && !D && !(window.STAGE && STAGE.on()) ? spots(BV().state).map(([k, p]) => [p.x, p.y, HGT[k] || 2.1, TAB[k].ico, tr(TAB[k].n)]) : [] });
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
  function drill(id) {
    const B = BV().state, q0 = DR.find(q => q.id === id); if (!B || D || !q0 || whyD(q0)) return;
    centre(B);
    const free = B.men.filter(q => !B.guards.includes(q)).sort((a, b) => !!a.shop - !!b.shop), men = free.slice(0, 8);
    D = { id, men, t: 0, ph: 'form', i: 0, hit: [], B, p: 'portez', r: 0, h0: Math.atan2(-B.s[1], -B.s[0]), px: 0 };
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
    show('<small>' + tr(SK[id].n) + '</small><div class="cmd">' + tr('Vuit homes, a formar!') + '</div>');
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
    if (D.ph === 'end') { if (k === ' ' || k === 'enter' || k === 'ok') { const n = D.gain; stopDrill(true); tab = 'ins'; msg = n; render(); } return; }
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
    D.ph = 'end'; arm('portez'); pass(1); (day().dr = day().dr || {})[id] = 1; if (id === 'tir') IT().take('cartridges', 1);
    W().stats.fat = clamp(W().stats.fat + 3, 0, 100); if (g >= 3) W().stats.mor = clamp(W().stats.mor + 2, 0, 100); if (CO()) CO().sync();
    const up = learn(id, g); WD().save();
    const word = g === 4 ? 'Molt ben fet. Així s\'ha de fer davant l\'enemic.' : g === 3 ? 'Bé. Encara hi ha qui mira el veí.' : g === 2 ? 'Va sortint. Demà hi tornarem.' : 'Cal més pràctica. Demà, una altra vegada.';
    D.gain = '✓ ' + tr(SK[id].n) + ': ' + (id === 'tir' ? D.px + '/15 ' + tr('punts') : n + '/' + top) + ' · +' + g + ' ' + tr('d\'experiència') + '.' + up;
    show('<small>' + tr(SK[id].n) + '</small><div class="cmd">' + (id === 'tir' ? D.px + ' / 15' : n + ' / ' + top) + '</div>' + pip(top) + '<div>' + D.gain.slice(2) + '</div><div class="go"><button class="m" data-k="ok">' + tr('D\'acord') + ' (' + tr('Espai') + ')</button></div>');
    say(word, 4500);
  }
  function stopDrill(back) {
    if (!D) return; const d = D; D = null;
    if (el) el.remove(); el = null; if (aimEl) aimEl.remove(); aimEl = null;
    document.body.classList.remove('party3'); window.V3D_PARTY = null; V3D_KIT.clear.remove('campdrill');
    if (d.board && d.board.parent) d.board.parent.remove(d.board);
    for (const q of d.men) { delete q.m.armed; q.m.ld = 1; q.drill = false; if (BV().state === d.B && q.ring) BV().go(q, [q.ring]); }
  }
  function tick(dt) {
    if (!D) return;
    if (BV().state !== D.B || !WD().inWorld()) { D.B = null; return stopDrill(); }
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
  const _uc = updateCo; updateCo = function (dt) { const r = _uc.apply(this, arguments); if (D) tick(dt); return r; };

  // ---------- what the camp gives to a mission ----------
  function toMission(level, co) {
    level.ownLoad = 1 - 0.03 * (lvl('car') - 1); level.ownAim = 1 + 0.03 * (lvl('tir') - 1);
    level.driftScale = (level.driftScale || 1) * (1 - 0.05 * (lvl('esc') - 1));
    const f = W().fed; if (f && W().day - f.d <= 1) co.cansament = clamp(co.cansament + 5 * f.n, 0, 100);   // a hot meal within the last day
  }
  // the camp has just been made: the first time, where everything is
  function ready() { WD().toast('<b>E</b>: ' + tr('el campament') + ' · <b>K</b>: ' + tr('a dormir') + (W().campTold ? '' : '<br>' + tr('O clica un taller: cuina, costura, sabateria, armeria, infermeria i instrucció.')), W().campTold ? 4000 : 9000); W().campTold = 1; }

  window.CAMP3D = { open, at, slept, toMission, ready, bench, stopDrill, make, party, drill, press, lvl, xp, left, R, PART, SK, hooks: H, why: id => why(R.find(q => q.id === id)), drilling: () => D };
})();
