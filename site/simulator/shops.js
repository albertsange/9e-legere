// 9e Simulator · web3d prototype: the shops of the open world's towns (Phase 3 of docs/OPEN_WORLD_IMMERSION.md,
// December 2026).
//
// The market towns have a cobbler, a baker, a tailor, an armourer, a tavern and a surgeon, as each town's trades allow
// (campaign/c1-life.js places them on the town's street, with the town's prices). Each is a shopfront with a hanging
// sign (a prop of country.js, built here); its keeper stands at the door by day (people.js). Halte before it and E
// opens it. Every purchase goes through WORLD.buy (world.js), which alone changes the company's state, so that a later
// per-man inventory can send each thing to the men who need it. The cantinière stays at the camps (world.js).
// When the shoes are worn out, or the bread or the flints run short, Biberon says where the nearest shop for them is.
// The texts are in Catalan; the English is in i18n/en.json.
(() => {
  'use strict';
  const tr = s => (typeof i18nTr === 'function' ? i18nTr(s) : s);
  const WD = () => window.WORLD, IL = () => window.INTERLUDE;
  const D = () => window.WALK_OPEN && window.WALK_OPEN.mon1;
  const hour = () => { const h = WD().state().hour % 24; return h < 0 ? h + 24 : h; };

  // ---------- the shopfronts (props of country.js; local +x faces the street) ----------
  const K = window.V3D_KIT;
  if (K && K.PROPS) {
    const { T3, piece, box, cyl } = K, WOOD = '#6b4a2b', P = K.PROPS;
    const ball = (r, hex, x, y, z, sx = 1, sy = 1, sz = 1) => { const g = new T3.IcosahedronGeometry(r, 0); g.scale(sx, sy, sz); return piece(g, hex, x, y, z); };
    // the bracket: a post at the house front, an arm out over the street and a board hanging from it, both faces painted
    const bracket = (board, emblem) => [piece(box(0.12, 2.9, 0.12), WOOD, 0, 1.45, 0), piece(box(1.1, 0.07, 0.07), WOOD, 0.5, 2.75, 0),
      piece(box(0.05, 0.3, 0.05), WOOD, 0.12, 2.6, 0, 0, 0, -0.8),
      piece(box(0.015, 0.25, 0.015), '#2b2b2e', 0.88, 2.6, -0.2), piece(box(0.015, 0.25, 0.015), '#2b2b2e', 0.88, 2.6, 0.2),
      piece(box(0.06, 0.48, 0.62), board, 0.88, 2.25, 0), ...emblem];
    const both = (f) => [...f(0.92), ...f(0.84)];                            // an emblem on each face of the board
    const SIGNS = {
      cobbler: { board: '#2e4a6b', em: x => [piece(box(0.02, 0.2, 0.08), '#2a1d16', x, 2.3, -0.05), piece(box(0.02, 0.07, 0.22), '#2a1d16', x, 2.17, 0.03)],
        goods: () => [piece(box(0.9, 0.45, 0.45), '#8d6b47', 0.6, 0.22, 0.7), piece(box(0.12, 0.1, 0.28), '#2a1d16', 0.6, 0.5, 0.55), piece(box(0.12, 0.1, 0.28), '#3a2418', 0.6, 0.5, 0.88)] },
      baker: { board: '#9a6a2a', em: x => [ball(0.12, '#d9a95a', x, 2.25, 0, 0.4, 0.8, 1.4)],
        goods: () => [piece(box(1.3, 0.06, 0.6), '#9a7650', 0.7, 0.8, 0.6), piece(box(0.06, 0.78, 0.5), '#6b4a2b', 0.7, 0.39, 0.6),
          ball(0.13, '#c8914a', 0.55, 0.9, 0.45, 1, 0.6, 1.5), ball(0.13, '#d9a95a', 0.85, 0.9, 0.75, 1, 0.6, 1.5), ball(0.11, '#b9803e', 0.7, 0.88, 0.9, 1, 0.7, 1),
          ball(0.32, '#cbb995', 0.5, 0.34, -0.5, 1, 1.25, 0.9)] },
      tailor: { board: '#6b2e3a', em: x => [piece(box(0.02, 0.26, 0.2), '#e8e2d2', x, 2.27, 0), piece(box(0.02, 0.06, 0.3), '#e8e2d2', x, 2.38, 0)],
        goods: () => [piece(box(1.2, 0.06, 0.55), '#9a7650', 0.7, 0.8, 0.6), piece(box(0.06, 0.78, 0.45), '#6b4a2b', 0.7, 0.39, 0.6),
          piece(cyl(0.09, 0.09, 0.5, 7), '#1f3a78', 0.6, 0.92, 0.5, Math.PI / 2, 0, 0), piece(cyl(0.09, 0.09, 0.5, 7), '#efeee6', 0.82, 0.92, 0.62, Math.PI / 2, 0, 0),
          piece(cyl(0.08, 0.08, 0.5, 7), '#2f6b3a', 0.7, 1.06, 0.56, Math.PI / 2, 0, 0)] },
      armourer: { board: '#3b3b40', em: x => [piece(box(0.02, 0.04, 0.5), '#c9ccd2', x, 2.3, 0, 0.6, 0, 0), piece(box(0.02, 0.04, 0.5), '#8a5e38', x, 2.3, 0, -0.6, 0, 0)],
        goods: () => [piece(box(0.5, 0.18, 0.22), '#2b2b2e', 0.7, 0.66, 0.6), piece(box(0.2, 0.08, 0.12), '#2b2b2e', 0.98, 0.7, 0.6), piece(cyl(0.18, 0.24, 0.55, 8), '#6e4a2a', 0.7, 0.28, 0.6),
          piece(cyl(0.3, 0.3, 0.86, 9), '#8a5e38', 0.6, 0.43, -0.6)] },
      tavern: { board: '#2f5a2e', em: x => [ball(0.16, '#3f6b2a', x + 0.02, 2.0, 0, 1, 1.2, 1), piece(cyl(0.06, 0.07, 0.14, 7), '#c9a23a', x, 2.33, 0)],
        goods: () => [piece(cyl(0.3, 0.3, 0.86, 9), '#8a5e38', 0.6, 0.43, -0.7), piece(cyl(0.3, 0.3, 0.86, 9), '#7a5232', 0.65, 0.43, -1.35),
          piece(box(1.5, 0.07, 0.7), '#9a7650', 1.0, 0.76, 0.9), piece(box(1.5, 0.06, 0.28), '#8d6b47', 1.0, 0.45, 1.5), piece(box(1.5, 0.06, 0.28), '#8d6b47', 1.0, 0.45, 0.3),
          piece(box(0.07, 0.72, 0.6), '#6b4a2b', 0.4, 0.36, 0.9), piece(box(0.07, 0.72, 0.6), '#6b4a2b', 1.6, 0.36, 0.9), piece(cyl(0.05, 0.05, 0.14, 7), '#c9a23a', 0.9, 0.86, 0.9)] },
      surgeon: { board: '#e9e4d4', em: x => [piece(cyl(0.16, 0.12, 0.03, 10), '#c9a23a', x, 2.25, 0, 0, 0, Math.PI / 2)],
        goods: () => [piece(box(0.06, 0.06, 2.0), '#8a6440', 0.7, 0.5, 0.4), piece(box(0.06, 0.06, 2.0), '#8a6440', 1.25, 0.5, 0.4), piece(box(0.5, 0.02, 1.7), '#e8e2d2', 0.97, 0.52, 0.4),
          piece(box(0.06, 2.4, 0.06), WOOD, 0.4, 1.2, -0.9), piece(box(0.02, 0.4, 0.6), '#efeee6', 0.4, 2.15, -0.6)] }
    };
    for (const [k, S] of Object.entries(SIGNS)) P['shop_' + k] = () => [...bracket(S.board, both(S.em)), ...S.goods()];
  }

  // ---------- the trades ----------
  // wares: [id, name, base price in sous, fx (amounts added to the company's state: world.js CAPS)]; special ones are
  // done here after the purchase (the tavern's rumours, the surgeon's care of the wounded).
  const KINDS = {
    cobbler: { n: 'El sabater', ic: '👞', who: ['Mestre Delvaux', 'Mestre Wauters', 'Mestre Lambotte', 'Mestre Desmet', 'Mestre Gilson'],
      hi: ['«Sabates de vaqueta cosides a dues mans, ciutadà. Aguanten cent llegües si no les eixugueu al foc.»', '«Ensenyeu-me aquestes soles… Mare de Déu. Han caminat des de París, aquestes?»', '«Per a soldats, claus a la sola. Fan soroll al carrer però duren el doble.»'],
      wares: [['adob', 'Adobar les sabates de la companyia', 5, { sab: 35 }], ['nova', 'Sabates noves per a tothom', 12, { sab: 100 }], ['greix', 'Greix per a les sabates', 1, { sab: 8 }]] },
    baker: { n: 'El forner', ic: '🍞', who: ['Mestressa Hennebert', 'Mestre Dubois', 'Mestressa Claes', 'Mestre Collard'],
      hi: ['«Pa de sègol, que el blat se l\'emporten els comissaris. Però és de la fornada d\'avui.»', '«Si veniu de matinada, el pa encara crema. Ara, el que queda.»', '«Els assignats, al doble. La plata, al preu. Així va el món.»'],
      wares: [['pa2', 'Pa de munició (2 racions)', 2, { pa: 2 }], ['pa6', 'Pa per a tres dies (6 racions)', 5, { pa: 6 }], ['coca', 'Coques per als homes', 3, { pa: 1, mor: 3 }]] },
    tailor: { n: 'El sastre', ic: '🧵', who: ['Mestre Vandenberghe', 'Mestre Piérard', 'Mestre Leroy'],
      hi: ['«Drap blau de Lille, fil fort i paciència. Una casaca de chasseur no és una bata.»', '«Aquests colzes foradats… ho farem en una tarda, si els homes s\'esperen en camisa.»'],
      wares: [['peda', 'Pedaços per a les casaques', 4, { mor: 4 }], ['mitj', 'Mitjons de llana per a tothom', 5, { sab: 10, fat: -5 }], ['bot', 'Cosir els botons i els galons', 2, { mor: 2 }]] },
    armourer: { n: 'L\'armer', ic: '⚒', who: ['Mestre Fraipont', 'Mestre Dethier', 'Mestre Masuy'],
      hi: ['«Pedres rosses de Meusnes, les millors. Les grises de la frontera fallen un tret de cada tres.»', '«Un fusell de Charleville ben cuidat dura més que el soldat que el porta. Perdoneu.»'],
      wares: [['p10', 'Pedres de foguer (10)', 2, { ped: 10 }], ['p30', 'Pedres de foguer (30)', 5, { ped: 30 }], ['pany', 'Revisar els panys dels fusells', 5, { ped: 3, mor: 3 }]] },
    tavern: { n: 'La taverna', ic: '🍺', who: ['La vídua Gérard', 'Mestre Verhaegen', 'La Grosse Marie', 'Mestre Bodart'],
      hi: ['«Entreu, entreu, que fora plou! Cervesa del país i un racó prop del foc.»', '«Aquí s\'hi asseuen els d\'un exèrcit i els de l\'altre. Paguen igual i parlen massa.»', '«Sopa de cols i cansalada. No és la cuina del rei, però el rei ja no menja.»'],
      wares: [['cerv', 'Una gerra de cervesa per a la companyia', 3, { mor: 5, fat: -4 }], ['vi', 'Vi per a tothom', 6, { mor: 9 }], ['sopa', 'Sopa calenta', 3, { pa: 1, fat: -6 }], ['rum', 'Escoltar els rumors', 1, {}]] },
    surgeon: { n: 'El cirurgià', ic: '⚕', who: ['El cirurgià major Percy', 'El cirurgià Gilles', 'La germana Agnès'],
      hi: ['«Peus, chasseur: la meitat dels meus malalts són peus. Rentar-los, embenar-los i no tornar a marxar mullats.»', '«Aquí curem qui arriba, porti la cocarda que porti.»'],
      wares: [['peus', 'Embenar els peus de la companyia', 3, { fat: -10 }], ['fer', 'Curar els ferits', 2, {}]] }
  };
  const hashS = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 1000003; return h; };
  const priceOf = (S, w) => Math.max(1, Math.round(w[2] * S.f));
  const openNow = S => { const h = hour(); return S.kind === 'tavern' ? h >= 8 || h < 0.5 : S.kind === 'surgeon' ? true : h >= 6 && h < 20; };

  // ---------- directions (also for people.js) ----------
  const DIRS = ['l\'est', 'el sud-est', 'el sud', 'el sud-oest', 'l\'oest', 'el nord-oest', 'el nord', 'el nord-est'];
  const dirName = (dx, dy) => DIRS[((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) % 8) + 8) % 8];
  const metres = d => d < 120 ? Math.round(d / 10) * 10 : d < 1000 ? Math.round(d / 50) * 50 : Math.round(d / 100) * 100;
  const way = (t, x, y) => (tr('a uns') + ' ' + metres(Math.hypot(x - t[0], y - t[1])) + ' m ' + tr('cap a') + ' ' + tr(dirName(x - t[0], y - t[1]))).replace(/\bcap a el /, 'cap al ');
  function nearestShop(kind, t) {
    let best = null; for (const S of D().shops || []) if (S.kind === kind) { const d = Math.hypot(S.x - t[0], S.y - t[1]); if (!best || d < best.d) best = { S, d }; }
    return best && best.S;
  }
  const kindName = k => KINDS[k] ? KINDS[k].n : k;

  // ---------- the shop's card ----------
  let cur = null, note = '';
  function shopCard(S) {
    cur = S; const Kd = KINDS[S.kind], W = WD().state(), St = W.stats, i = hashS(S.id);
    const who = Kd.who[i % Kd.who.length], hi = Kd.hi[(i + W.day) % Kd.hi.length];
    const extra = (window.PEOPLE && PEOPLE.wares) ? PEOPLE.wares(S) : [];
    const rows = Kd.wares.concat(extra).map((w, n) => {
      let dis = St.sous < priceOf(S, w), lab = tr(w[1]), pr = priceOf(S, w) + ' sous';
      if (w[0] === 'fer') { const nw = wounded().length; dis = dis || !nw; pr = nw ? priceOf(S, w) * nw + ' sous' : '—'; lab += ' (' + nw + ')'; if (nw && St.sous < priceOf(S, w) * nw) dis = true; }
      return '<span>' + lab + '</span><em>' + pr + '</em><button class="btn-sec" data-a="v_buy" data-v="' + n + '"' + (dis ? ' disabled' : '') + '>' + tr('Comprar') + '</button>';
    }).join('');
    const f = S.f < 0.88 ? tr('Aquí és barat.') : S.f > 1.25 ? tr('Aquí tot és car.') : '';
    WD().card('<small class="k">' + tr(Kd.n) + ' · ' + tr(S.name) + '</small><h3>' + tr(who) + '</h3><p>' + tr(hi) + '</p>' + (note ? '<div class="eff">' + note + '</div>' : '') +
      '<div class="shop">' + rows + '</div>' +
      '<div class="eff">' + tr('A la bossa') + ': <b>' + St.sous + ' sous</b> · ' + tr('pa') + ' ' + St.pa + ' · ' + tr('sabates') + ' ' + Math.round(St.sab) + ' · ' + tr('pedres') + ' ' + St.ped + (f ? ' · ' + f : '') + '</div>' +
      '<div class="row"><button class="btn-main" data-a="close">' + tr('Adéu') + '</button></div>');
    note = '';
  }
  const wounded = () => { const W = WD().state(); return (W.men || []).filter(m => m.w > W.day); };
  function buyAt(n) {
    const S = cur; if (!S) return;
    const Kd = KINDS[S.kind], extra = (window.PEOPLE && PEOPLE.wares) ? PEOPLE.wares(S) : [], w = Kd.wares.concat(extra)[+n]; if (!w) return;
    const W = WD().state();
    let price = priceOf(S, w);
    if (w[0] === 'fer') { const L = wounded(); if (!L.length) return; price *= L.length; }
    if (!WD().buy({ id: w[0], name: w[1], price, fx: w[3], shop: S.kind, town: S.town })) return;
    SFX.click && SFX.click();
    if (w[0] === 'rum') note = rumour(S);
    else if (w[0] === 'fer') { const L = wounded(); for (const m of L) m.w = W.day; WD().save(); note = tr('Els ferits tornen a la companyia') + ': ' + L.length + '.'; }
    else note = '✓ ' + tr(w[1]);
    if (w[4] && window.PEOPLE && PEOPLE.bought) PEOPLE.bought(w, S);
    shopCard(S);
  }
  // the tavern's rumours: what the country says, and where one of Biberon's stops is (the fog lifts there on the map)
  function rumour(S) {
    const t = [S.x, S.y], d = D(), W = WD().state();
    const RUM = (window.PEOPLE && PEOPLE.rumours) ? PEOPLE.rumours(S.x, S.y) : [];
    let out = RUM.length ? tr(RUM[(hashS(S.id) + W.day + Math.floor(W.hour)) % RUM.length]) : '';
    let best = null;
    for (const q of d.pois) if (!W.found[q.id]) { const dd = Math.hypot(q.x - t[0], q.y - t[1]); if (!best || dd < best.d) best = { q, d: dd }; }
    if (best && best.d < 900) {
      const pl = d.places.find(p => p.id === best.q.at);
      WD().reveal(best.q.x, best.q.y, 60); WD().save();
      out += (out ? '<br>' : '') + tr('Un traginer parla d\'un lloc que paga la pena de veure') + (pl ? ': <b>' + tr(pl.name) + '</b>' : '') + ', ' + way(t, best.q.x, best.q.y) + '. ' + tr('S\'ha marcat al mapa (M).');
    }
    return out || tr('Avui la taverna és quieta: ningú no sap res de nou.');
  }
  WD() && Object.assign(WD().act, { v_buy: buyAt });

  // ---------- the spot provider for world.js ----------
  const SHOP_R = 9;
  WD() && WD().spot({
    near(t) {
      let best = null;
      for (const S of D().shops || []) { const d = Math.hypot(S.x - t[0], S.y - t[1]); if (d < SHOP_R && (!best || d < best.d)) best = { k: 'mkt', x: S.x, y: S.y, d, shop: S }; }
      return best;
    },
    act(o) {
      const S = o.shop;
      if (!openNow(S)) { IL().sayNow('biberon', tr(kindName(S.kind)) + ' ' + tr('ja ha tancat. Tornarà a obrir a l\'alba: podem acampar (K) a la vila.'), 6000); return; }
      // the keeper greets in the talk box (journal.js), as the country people do; the wares open in the trade window
      if (!window.DLG) { shopCard(S); return; }
      const Kd = KINDS[S.kind], i = hashS(S.id), W = WD().state(), who = Kd.who[i % Kd.who.length], f = /^(Mestressa|La )/.test(who);
      const price = S.f < 0.88 ? 'Aquí trobareu bon preu, soldats.' : S.f > 1.25 ? 'Ho sento: amb tanta tropa pel país, aquí tot s\'ha encarit.' : '';
      DLG.run({ who: { p: { name: who, role: tr(Kd.n) + ' · ' + tr(S.name), svg: JOURNAL.portrait('keeper', f, i) } }, start: 'hi', nodes: {
        hi: { who: 'p', t: Kd.hi[(i + W.day) % Kd.hi.length].replace(/^«|»$/g, '') + (price ? ' ' + price : ''),
          ch: [{ t: '«Ensenyeu-nos el que teniu.»', go: () => { setTimeout(() => shopCard(S), 0); return 'end'; }, cls: 'em' }, { t: '«Només miràvem. Adéu.»', go: 'bye', cls: 'dim' }] },
        bye: { who: 'p', t: 'Torneu quan vulgueu: obrim de l\'alba al vespre.', go: 'end' } } });
    },
    hint: o => tr(kindName(o.shop.kind)) + ' ' + tr('de') + ' ' + tr(o.shop.name) + ': ' + tr('fes <b>Halte</b> i prem <b>E</b>.'),
    icons(t) {
      const out = [];
      for (const S of D().shops || []) if (Math.hypot(S.x - t[0], S.y - t[1]) < 55) out.push([S.x, S.y, 3.3, KINDS[S.kind].ic, tr(kindName(S.kind))]);
      return out;
    },
    marks() { return (D().shops || []).map(S => ({ x: S.x, y: S.y, t: '', k: 'shop' })); },
    compass(t) {
      const out = [], St = WD().state().stats;
      const need = (k, ch) => { const S = nearestShop(k, t); if (S) { const d = Math.hypot(S.x - t[0], S.y - t[1]); if (d < 1500) out.push(['p', ch, Math.atan2(S.y - t[1], S.x - t[0]), d]); } };
      if (St.sab < 35) need('cobbler', '👞');
      if (St.pa <= 2) need('baker', '🍞');
      if (St.ped < 6) need('armourer', '⚒');
      return out;
    },
    map(ico, seenAt) {                                                  // under each town seen, the signs of its trades
      const by = {};
      for (const S of D().shops || []) (by[S.town] = by[S.town] || []).push(S);
      for (const id in by) { const L = by[id], p = D().places.find(q => q.id === id); if (!p || !seenAt(p.x, p.y)) continue; ico(p.x, p.y + 12, L.map(S => KINDS[S.kind].ic).join(''), '#5b3a14', 11); }
    },
    legend: () => '👞 🍞 🧵 ⚒ 🍺 ⚕ ' + tr('botigues de les viles')
  });

  // ---------- Biberon knows where to go, and the market towns announce their trades ----------
  let said = {}, inTown = null;
  function tick(dt, h) {
    const St = WD().state().stats;
    const warn = (key, cond, reset, kind, text) => {
      if (cond && !said[key]) {
        const S = nearestShop(kind, h); if (!S) return;
        said[key] = true; IL().say('biberon_assenyala', tr(text) + ' ' + tr(kindName(S.kind)) + ' ' + tr('més a prop és a') + ' ' + tr(S.name) + ', ' + way(h, S.x, S.y) + '.', 9000);
      }
      if (reset) said[key] = false;
    };
    warn('sab', St.sab < 35, St.sab > 55, 'cobbler', 'Chasseur, les sabates dels homes estan per llençar: soles foradades i talons fora.');
    warn('sab2', St.sab < 12, St.sab > 30, 'cobbler', 'Els homes marxen gairebé descalços. Això ens cansarà el doble.');
    warn('pa', St.pa <= 1, St.pa >= 4, 'baker', 'Ens queda poc pa.');
    warn('ped', St.ped < 5, St.ped >= 10, 'armourer', 'Gairebé no queden pedres de foguer.');
    // entering a market town: its trades, once a visit
    const p = D().places.find(q => q.k === 'town' && Math.hypot(q.x - h[0], q.y - h[1]) < q.r);
    if (p && p.id !== inTown) {
      inTown = p.id; const L = (D().shops || []).filter(S => S.town === p.id);
      if (L.length > 1) WD().toast('<b>' + tr(p.name) + '</b> · ' + L.map(S => KINDS[S.kind].ic + ' ' + tr(kindName(S.kind)).toLowerCase()).join(' · '), 5200);
    } else if (!p) inTown = null;
  }
  const H = window.WORLD_HOOKS;
  if (H) { const t0 = H.tick; H.tick = function (dt, h) { t0.apply(this, arguments); if (WD().inWorld() && !WD().cardOn()) tick(dt, h); }; }

  window.SHOPS = { KINDS, nearestShop, way, dirName, metres, kindName, open: shopCard, openNow };
})();
