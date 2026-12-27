// 9e Simulator · web3d prototype: the shops of the open world's towns (Phase 3 of docs/OPEN_WORLD_IMMERSION.md,
// December 2026; the shop window of docs/OPEN_WORLD_NEXT_LEVEL.md §4 and the crafts of §10, 4 December 2026).
//
// The market towns have a cobbler, a baker, a tailor, an armourer, a tavern and a surgeon, as each town's trades allow
// (campaign/c1-life.js places them on the town's street, with the town's prices). Each is a shopfront with a hanging
// sign (a prop of country.js, built here); its keeper stands at the door by day (people.js). Halte before it and E
// opens the shop window: the keeper's portrait and greeting at the left, the trade's sign over its counter and shelves
// at the right, in the trade's own wood, and the tabs:
//   - Comprar: the wares as item cards (the thumbnail of items.js, the name, the price on a tag). Things go to the
//     company's store through ITEMS.add; the trade's services (mending, resoling, a jug of beer) change the company's
//     state at once. Every payment goes through WORLD.buy (world.js), which alone takes the company's money.
//   - Vendre: what the company carries that this trade buys, at the trade's price.
//   - Taller (the tailor and the cobbler): things made from the company's materials (cloth, pelts, leather, hides) and
//     the work paid in sous; a hide left to tan is collected the next day.
//   - Rumors and Taulell d'avisos (the tavern): for a sou, one piece of useful news, marked on the map (a hunting
//     ground of wildlife.js, an errand of quests.js, or a find: a story, a letter, a viewpoint); and the errands posted.
// The cantinière of the camps opens the same window (SHOPS.cantiniere, called by world.js).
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
  // wares: { it: an ITEMS id, n: how many, p: base price in sous } or a service { k, s: its name, p, fx: amounts added to
  // the company's state (world.js CAPS), img: the ITEMS id whose thumbnail shows it }; special services are done here
  // after the payment (the surgeon's care of the wounded). buys: the ITEMS ids the trade buys (cats: whole categories).
  // craft: { k, s, need: [[id, n]], p, out, on } or { ..., fx } (a work that changes the company's state); later: ready
  // the next day. wood: the counter and the shelves; board: the sign (as the prop's); ic: the old symbol, which the
  // world's marks and compass still take (PICTO.EMO maps it to the drawing).
  const KINDS = {
    cobbler: { n: 'El sabater', ic: '👞', wood: '#4a3526', board: '#2e4a6b', who: ['Mestre Deprez', 'Mestre Wathelet', 'Mestre Lambrecht', 'Mestre Desmet', 'Mestre Gillard'],
      hi: ['«Sabates de vaqueta cosides a dues mans, ciutadans. Aguanten cent llegües si no les eixugueu al foc.»', '«Ensenyeu-me aquestes soles… Mare de Déu. Han caminat des de París, aquestes?»', '«Per a soldats, claus a la sola. Fan soroll al carrer però duren el doble.»'],
      wares: [{ it: 'shoes', n: 1, p: 6 }, { it: 'leather', n: 1, p: 3 }, { it: 'nails', n: 2, p: 1 }, { it: 'tallow', n: 1, p: 1 }, { k: 'greix', s: 'Greix per a les sabates', p: 1, fx: { sab: 8 }, img: 'oilkit' },
        { k: 'adob', s: 'Adobar les sabates de la companyia', p: 5, fx: { sab: 35 }, img: 'leather' }, { k: 'nova', s: 'Sabates noves per a tothom', p: 12, fx: { sab: 100 }, img: 'shoes' }],
      buys: ['leather', 'deerhide', 'shoes', 'gaiters', 'nails', 'tallow'],
      craft: [{ k: 'sab1', s: 'Un parell de sabates', need: [['leather', 1]], p: 3, out: 'shoes', on: 1 },
        { k: 'sab2', s: 'Un parell de sabates', need: [['deerhide', 1]], p: 3, out: 'shoes', on: 1 },
        { k: 'tan', s: 'Adobar la pell', need: [['deerhide', 1]], p: 1, out: 'leather', on: 2, later: 1 }] },
    baker: { n: 'El forner', ic: '🍞', wood: '#9b7044', board: '#9a6a2a', who: ['Mestressa Collin', 'Mestre Dupont', 'Mestressa Claes', 'Mestre Collard'],
      hi: ['«Pa de sègol, que el blat se l\'emporten els comissaris. Però és de la fornada d\'avui.»', '«Si veniu a primera hora, el pa encara és calent. Ara només queda el que veieu.»', '«En assignats, el doble. En plata, el preu de sempre.»'],
      wares: [{ it: 'bread', n: 2, p: 2 }, { it: 'bread', n: 6, p: 5 }, { it: 'cheese', n: 1, p: 3 }, { it: 'honey', n: 1, p: 3 }, { it: 'flour', n: 1, p: 2 }, { it: 'salt', n: 1, p: 1 }, { k: 'coca', s: 'Coques per als homes', p: 3, fx: { pa: 1, mor: 3 }, img: 'bread' }],
      buys: ['eggs', 'honey', 'berries', 'mushrooms', 'firewood', 'flour', 'biscuits'] },
    tailor: { n: 'El sastre', ic: '🧵', wood: '#6e3328', board: '#6b2e3a', who: ['Mestre Vandenberghe', 'Mestre Pirard', 'Mestre Leroy'],
      hi: ['«Drap blau de Lille i fil fort. Una casaca de chasseur s\'ha de cosir bé.»', '«Aquests colzes foradats… ho farem en una tarda, si els homes s\'esperen en camisa.»'],
      wares: [{ it: 'socks', n: 1, p: 2 }, { it: 'shirt', n: 1, p: 3 }, { it: 'gaiters', n: 1, p: 3 }, { it: 'greatcoat', n: 1, p: 10 }, { it: 'bluecloth', n: 1, p: 5 }, { it: 'greycloth', n: 1, p: 3 }, { it: 'linen', n: 1, p: 2 }, { it: 'thread', n: 2, p: 1 },
        { k: 'peda', s: 'Pedaços per a les casaques', p: 4, fx: { mor: 4 }, img: 'bluecloth' }, { k: 'bot', s: 'Cosir els botons i els galons', p: 2, fx: { mor: 2 }, img: 'buttons' }],
      buys: ['bluecloth', 'greycloth', 'linen', 'wool', 'woad', 'pelts', 'feathers', 'shirt', 'greatcoat', 'habit', 'gaiters', 'socks', 'oldcoat'],
      craft: [{ k: 'cas', s: 'Una casaca', need: [['bluecloth', 2], ['linen', 1]], p: 6, out: 'habit', on: 1 },
        { k: 'cap', s: 'Un capot', need: [['greycloth', 2]], p: 4, out: 'greatcoat', on: 1 },
        { k: 'pol', s: 'Dos parells de polaines', need: [['greycloth', 1]], p: 2, out: 'gaiters', on: 2 },
        { k: 'cam', s: 'Dues camises', need: [['linen', 1]], p: 1, out: 'shirt', on: 2 },
        { k: 'tei', s: 'Teixir la llana', need: [['wool', 3]], p: 1, out: 'greycloth', on: 1, why: 'El sastre porta la llana al teixidor i te\'n torna el drap fet.' },
        { k: 'tin', s: 'Tenyir el drap de blau', need: [['greycloth', 1], ['woad', 1]], p: 1, out: 'bluecloth', on: 1 },
        { k: 'fol', s: 'Folrar els capots amb pells', need: [['pelts', 2]], p: 2, fx: { mor: 6, fat: -3 }, img: 'pelts', why: 'Amb pells dins dels capots, els homes passen menys fred a la nit.' }] },
    armourer: { n: 'L\'armer', ic: '⚒', wood: '#3c3833', board: '#3b3b40', who: ['Mestre Fraipont', 'Mestre Dethier', 'Mestre Masuy'],
      hi: ['«Pedres rosses de Meusnes, les millors. Les grises de la frontera fallen un tret de cada tres.»', '«Un Charleville ben cuidat no us fallarà mai. Oli cada setmana, i la pedra ben collada.»'],
      wares: [{ it: 'flints', n: 10, p: 2 }, { it: 'flints', n: 30, p: 5 }, { it: 'cartridges', n: 1, p: 2 }, { it: 'powder', n: 1, p: 3 }, { it: 'lead', n: 1, p: 1 }, { it: 'oilkit', n: 1, p: 3 }, { it: 'bayonet', n: 1, p: 3 },
        { k: 'pany', s: 'Revisar els panys dels fusells', p: 5, fx: { ped: 3, mor: 3 }, img: 'oilkit' }],
      buys: ['bayonet', 'cartridges', 'lead', 'powder', 'nails', 'oilkit', 'flints', 'compass', 'spyglass', 'medal'] },
    tavern: { n: 'La taverna', ic: '🍺', wood: '#4d3520', board: '#2f5a2e', who: ['La vídua Stassart', 'Mestre Verhaegen', 'La Grosse Marie', 'Mestre Bodson'],
      hi: ['«Entreu, entreu! Hi ha cervesa del país i un racó prop del foc.»', '«Aquí hi beuen soldats de tots dos exèrcits. Mentre paguin, a mi tant me fa.»', '«Sopa de cols i cansalada, i ben calenta.»'],
      wares: [{ k: 'cerv', s: 'Cervesa per a tota la companyia', p: 3, fx: { mor: 5, fat: -4 }, img: 'brandy' }, { k: 'vi', s: 'Vi per a tothom', p: 6, fx: { mor: 9 }, img: 'brandy' },
        { k: 'sopa', s: 'Sopa calenta', p: 3, fx: { pa: 1, fat: -6 }, img: 'ham' }, { it: 'brandy', n: 1, p: 4 }, { it: 'tobacco', n: 1, p: 2 }, { it: 'ham', n: 1, p: 6 },
        { it: 'cabbage', n: 2, p: 1 }, { it: 'salt', n: 1, p: 1 }, { it: 'pipe', n: 1, p: 1 }, { it: 'cards', n: 1, p: 1 }],
      buys: ['cabbage', 'flour', 'biscuits', 'venison', 'hare', 'ham', 'eggs', 'mushrooms', 'tobacco', 'honey', 'cheese', 'tusk'] },
    surgeon: { n: 'El cirurgià', ic: '⚕', wood: '#a8977a', board: '#e9e4d4', who: ['El cirurgià Lemaire', 'El cirurgià Dumont', 'La ciutadana Hélène'],
      hi: ['«La meitat dels que entren per aquesta porta tenen mal de peus, chasseurs. Renteu-los, emboliqueu-los i no marxeu mai amb els mitjons molls.»', '«Aquí curem qui arriba, porti la cocarda que porti.»'],
      wares: [{ k: 'peus', s: 'Embenar els peus de la companyia', p: 3, fx: { fat: -10 }, img: 'socks' }, { k: 'fer', s: 'Curar els ferits', p: 2, fx: {}, img: 'herbs' }, { k: 'mal', s: 'Tractar els refredats i les febres', p: 2, fx: {}, img: 'quinine' },
        { it: 'herbs', n: 1, p: 2 }, { it: 'quinine', n: 1, p: 3 }, { it: 'bandage', n: 2, p: 2 }],
      buys: ['herbs', 'honey', 'quinine', 'linen', 'bandage'] },
    // the cantinière of the camps (world.js opens her through SHOPS.cantiniere); prices as before, f = 1
    cantiniere: { n: 'La cantinera', ic: '⛺', wood: '#6b5a44', board: '#556b2f', who: ['La Mère Rigaud'],
      hi: ['«Pa tou, aiguardent de Lille, sabates de Namur! Pagueu en sous, chasseurs. Assignats també, però al doble.»'],
      wares: [{ it: 'bread', n: 2, p: 3 }, { it: 'brandy', n: 1, p: 4 }, { it: 'tobacco', n: 1, p: 2 }, { it: 'shoes', n: 1, p: 6 }, { it: 'flints', n: 10, p: 2 }, { it: 'thread', n: 2, p: 1 }, { it: 'cabbage', n: 2, p: 1 }, { it: 'salt', n: 1, p: 1 }, { it: 'linen', n: 1, p: 2 },
        { k: 'sa', s: 'Sabates noves per a tothom', p: 12, fx: { sab: 100 }, img: 'shoes' }],
      buys: ['pelts', 'buttons', 'feathers', 'tusk', 'oldcoat', 'wool'], cats: ['cur'] }
  };
  const hashS = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 1000003; return h; };
  const fOf = S => S.f || 1;
  const priceOf = (S, w) => Math.max(1, Math.round(w.p * fOf(S)));
  const sellOf = (S, id) => Math.max(1, Math.round(((window.ITEMS && ITEMS.I[id] && ITEMS.I[id].v) || 1) * 0.8 * fOf(S)));
  const openNow = S => { const h = hour(); return S.kind === 'tavern' ? h >= 8 || h < 0.5 : S.kind === 'surgeon' || S.kind === 'cantiniere' ? true : h >= 6 && h < 20; };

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
  const ico = (k, px) => window.PICTO ? PICTO.svg(k, px) : '';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- the shop window's look ----------
  const css = document.createElement('style');
  css.textContent = `
    #wCard>.card.shopw:not(.paper){width:min(1240px,calc(100vw - 40px))!important;max-height:none;padding:0!important;background:none!important;border:0!important;box-shadow:0 30px 80px rgba(0,0,0,.55)!important;
      border-radius:20px!important;overflow:hidden;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
    #wCard>.card.shopw .shw{--wood:#5a3e28;display:flex;height:min(780px,calc(100vh - 48px));color:#f6ead0;font-family:var(--glab);
      background:linear-gradient(90deg,rgba(0,0,0,.22),rgba(255,255,255,.05) 35%,rgba(0,0,0,.18)),repeating-linear-gradient(90deg,rgba(0,0,0,.09) 0 2px,transparent 2px 9px,rgba(255,255,255,.035) 9px 11px,transparent 11px 53px),var(--wood);
      border:3px solid rgba(0,0,0,.35);border-radius:20px}
    #wCard>.card.shopw .shw .sl{width:300px;flex:none;padding:22px 20px 18px;display:flex;flex-direction:column;gap:12px;background:rgba(0,0,0,.30);border-right:3px solid rgba(0,0,0,.3);box-shadow:inset -8px 0 18px rgba(0,0,0,.18)}
    #wCard>.card.shopw .shw .por{width:156px;height:156px;margin:4px auto 0;border-radius:50%;overflow:hidden;border:5px solid #c9a45a;box-shadow:0 0 0 3px rgba(0,0,0,.35),0 10px 22px rgba(0,0,0,.45);flex:none}
    #wCard>.card.shopw .shw .por svg,#wCard>.card.shopw .shw .por img{width:100%;height:100%;display:block;object-fit:cover}
    #wCard>.card.shopw .shw small.k{color:#e8cf95!important;text-align:center;display:block}
    #wCard>.card.shopw:not(.paper) .shw h3{color:#fff3d4!important;text-align:center;margin:0!important;font:italic 600 30px/1.05 var(--ghead)!important}
    #wCard>.card.shopw .shw .hi{position:relative;background:#f3e7c8;color:#3a2a10;border-radius:12px;padding:12px 14px;font:italic 600 17px/1.4 var(--ghead);box-shadow:0 4px 10px rgba(0,0,0,.3)}
    #wCard>.card.shopw .shw .hi::before{content:'';position:absolute;left:50%;top:-9px;margin-left:-9px;border:9px solid transparent;border-top:0;border-bottom-color:#f3e7c8}
    #wCard>.card.shopw .shw .nt{background:rgba(47,107,58,.92);color:#f6f0dc;border-radius:10px;padding:9px 12px;font:600 14px/1.4 var(--glab);box-shadow:0 3px 8px rgba(0,0,0,.3)}
    #wCard>.card.shopw .shw .nt.bad{background:rgba(150,50,40,.92)}
    #wCard>.card.shopw .shw .pu{margin-top:auto;background:rgba(0,0,0,.28);border:1px solid rgba(232,207,149,.35);border-radius:12px;padding:10px 12px;font:600 13px/1.6 var(--glab);color:#e9dcc0}
    #wCard>.card.shopw .shw .pu b{font:600 26px var(--ghead);color:#f3d27a;margin-right:4px}
    #wCard>.card.shopw .shw .pu .co{display:flex;align-items:baseline;gap:4px;font:700 11px var(--glab);letter-spacing:.1em;text-transform:uppercase;color:#e8cf95}
    #wCard>.card.shopw .shw .sbye{background:#e8d29a!important;color:#3a2a10!important;border:0!important;border-radius:10px!important;padding:10px!important;font:700 15px var(--glab)!important;cursor:pointer!important;box-shadow:0 3px 0 rgba(0,0,0,.35)!important}
    #wCard>.card.shopw .shw .sbye:hover{background:#f3e0ae!important}
    #wCard>.card.shopw .shw .sr{flex:1;min-width:0;display:flex;flex-direction:column}
    #wCard>.card.shopw .shw .sign{position:relative;align-self:center;margin:30px 0 8px;padding:10px 30px 10px 18px;display:flex;align-items:center;gap:14px;border-radius:8px;background:var(--board);
      border:3px solid rgba(0,0,0,.35);box-shadow:inset 0 0 0 2px rgba(255,255,255,.18),0 8px 16px rgba(0,0,0,.4);font:italic 700 30px var(--ghead);color:#fff3d4;text-shadow:0 2px 3px rgba(0,0,0,.5)}
    #wCard>.card.shopw .shw .sign.lt{color:#3a2a10;text-shadow:none}
    #wCard>.card.shopw .shw .sign::before,#wCard>.card.shopw .shw .sign::after{content:'';position:absolute;top:-28px;width:3px;height:28px;background:repeating-linear-gradient(#2b2b2e 0 5px,#55555b 5px 8px)}
    #wCard>.card.shopw .shw .sign::before{left:22%} #wCard>.card.shopw .shw .sign::after{right:22%}
    #wCard>.card.shopw .shw .sign svg{filter:drop-shadow(0 2px 2px rgba(0,0,0,.45))} #wCard>.card.shopw .shw .sign small{display:block;font:700 12px var(--glab);letter-spacing:.14em;text-transform:uppercase;font-style:normal;opacity:.85}
    #wCard>.card.shopw .shw .tabs{display:flex;gap:6px;padding:0 22px;border-bottom:4px solid rgba(0,0,0,.4)}
    #wCard>.card.shopw .shw .tabs button{flex:none!important;width:auto!important;border:0!important;border-radius:10px 10px 0 0!important;padding:9px 18px 8px!important;background:rgba(0,0,0,.28)!important;color:#e9dcc0!important;font:700 15px var(--glab)!important;letter-spacing:.04em!important;cursor:pointer!important;display:flex!important;align-items:center!important;gap:8px!important}
    #wCard>.card.shopw .shw .tabs button.on{background:#f3e7c8!important;color:#3a2a10!important} #wCard>.card.shopw .shw .tabs button:hover:not(.on){background:rgba(0,0,0,.4)!important}
    #wCard>.card.shopw .shw .tabs button svg{width:20px!important;height:20px!important}
    #wCard>.card.shopw .shw .sh{flex:1;overflow:auto;padding:18px 22px 22px;background:rgba(0,0,0,.24);box-shadow:inset 0 10px 18px rgba(0,0,0,.3)}
    #wCard>.card.shopw .shw .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(178px,1fr));grid-auto-rows:268px;row-gap:30px;column-gap:16px;padding-bottom:4px;
      background:repeating-linear-gradient(to bottom,transparent 0 262px,#7a5532 262px 266px,#5a3c22 266px 288px,rgba(0,0,0,.35) 288px 298px)}
    #wCard>.card.shopw .shw .sc{position:relative;display:flex;flex-direction:column;align-items:center;background:#f3e7c8;color:#2a2010;border-radius:10px;padding:12px 12px 10px;box-shadow:0 6px 12px rgba(0,0,0,.4);margin-bottom:8px}
    #wCard>.card.shopw .shw .sc{transition:transform .12s,box-shadow .12s,outline-color .12s;outline:2px solid transparent;outline-offset:-2px}
    #wCard>.card.shopw .shw .sc:hover{transform:translateY(-3px);box-shadow:0 10px 18px rgba(0,0,0,.5);outline-color:#c9962a}
    #wCard>.card.shopw .shw .sc .pic{width:108px;height:108px;display:flex;align-items:center;justify-content:center;flex:none}
    #wCard>.card.shopw .shw .sc .pic img{max-width:100%;max-height:100%;object-fit:contain;filter:drop-shadow(0 5px 5px rgba(0,0,0,.35))}
    #wCard>.card.shopw .shw .sc .svc{position:absolute;left:8px;top:8px;font:700 10px var(--glab);letter-spacing:.1em;text-transform:uppercase;color:#f3e7c8;background:#6b4a2b;border-radius:4px;padding:2px 6px}
    #wCard>.card.shopw .shw .sc .nm{font:600 17px/1.15 var(--ghead);text-align:center;margin:6px 0 2px;color:#2a2010}
    #wCard>.card.shopw .shw .sc .ds{font:500 12.5px/1.3 var(--glab);text-align:center;color:#5b4a2a;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
    #wCard>.card.shopw .shw .sc .hv{font:700 11px var(--glab);letter-spacing:.06em;text-transform:uppercase;color:#8a7650;margin-top:3px}
    #wCard>.card.shopw .shw .tag{position:absolute;right:-7px;top:12px;transform:rotate(7deg);background:#e2c46e;color:#3a2a10;font:700 15px var(--glab);padding:3px 10px 3px 16px;
      clip-path:polygon(9px 0,100% 0,100% 100%,9px 100%,0 50%);box-shadow:0 2px 3px rgba(0,0,0,.3)}
    #wCard>.card.shopw .shw .tag::before{content:'';position:absolute;left:7px;top:50%;width:5px;height:5px;margin-top:-2.5px;border-radius:50%;background:#7a5a2a}
    #wCard>.card.shopw .shw .tag.gain{background:#9fc489}
    #wCard>.card.shopw .shw .sb{margin-top:auto!important;width:100%!important;border:0!important;border-radius:8px!important;padding:7px 0!important;background:#2f6b3a!important;color:#f6f0dc!important;font:700 14px var(--glab)!important;cursor:pointer!important;box-shadow:0 3px 0 #1c4224!important}
    #wCard>.card.shopw .shw .sb:hover{background:#3a7d46!important} #wCard>.card.shopw .shw .sb:disabled{opacity:1!important;background:#a79f8c!important;box-shadow:0 3px 0 #807865!important;cursor:default!important;color:#efe9da!important}
    #wCard>.card.shopw .shw .sb.s2{background:#6b4a2b!important;box-shadow:0 3px 0 #3f2a17!important;margin-top:5px!important} #wCard>.card.shopw .shw .sb.s2:hover{background:#7d5833!important}
    #wCard>.card.shopw .shw .two{display:flex;flex-direction:column;width:100%;margin-top:auto}
    #wCard>.card.shopw .shw .why{font:600 14px/1.45 var(--glab);color:#e9dcc0;margin:0 0 14px;padding:10px 14px;border-radius:10px;background:rgba(0,0,0,.25)}
    #wCard>.card.shopw .shw .why b{color:#f3d27a}
    #wCard>.card.shopw .shw .mlist{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:10px}
    #wCard>.card.shopw .shw .mi{display:grid;grid-template-columns:52px 1fr auto;gap:10px;align-items:center;background:#f3e7c8;color:#2a2010;border-radius:12px;padding:8px 12px;box-shadow:0 4px 10px rgba(0,0,0,.35);font:600 14px var(--glab)}
    #wCard>.card.shopw .shw .mi .mph{width:52px;height:52px;border-radius:50%;overflow:hidden;background:#9aa3a8}
    #wCard>.card.shopw .shw .mi .mph img{width:100%;height:100%;object-fit:cover;object-position:50% 20%}
    #wCard>.card.shopw .shw .mi .mb{display:block;height:6px;border-radius:3px;background:rgba(0,0,0,.15);overflow:hidden;margin-top:4px}
    #wCard>.card.shopw .shw .mi .mb i{display:block;height:100%}
    #wCard>.card.shopw .shw .mi .sb{width:auto!important;padding:6px 12px!important}
    #wCard>.card.shopw .shw .rgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(400px,1fr));gap:16px}
    #wCard>.card.shopw .shw .rc{display:grid;grid-template-columns:1fr auto 1fr;grid-template-rows:auto auto auto;gap:8px 10px;align-items:center;background:#f3e7c8;color:#2a2010;border-radius:12px;padding:14px 16px;box-shadow:0 6px 12px rgba(0,0,0,.4)}
    #wCard>.card.shopw .shw .rc h4{grid-column:1/-1;margin:0;font:600 21px/1.1 var(--ghead);color:#2a2010}
    #wCard>.card.shopw .shw .rc .in,#wCard>.card.shopw .shw .rc .out{padding-bottom:14px;display:flex;align-items:center;gap:8px;justify-content:center;flex-wrap:wrap}
    #wCard>.card.shopw .shw .rc .th{position:relative;width:70px;height:70px;border-radius:10px;background:#e6d6ae;display:flex;align-items:center;justify-content:center}
    #wCard>.card.shopw .shw .rc .th img{width:62px;height:62px;object-fit:contain;filter:drop-shadow(0 3px 3px rgba(0,0,0,.3))}
    #wCard>.card.shopw .shw .rc .th b{position:absolute;right:4px;bottom:1px;font:700 14px var(--glab);color:#2a2010}
    #wCard>.card.shopw .shw .rc .th.miss{box-shadow:0 0 0 2px #b3261e inset} #wCard>.card.shopw .shw .rc .th em{position:absolute;left:0;right:0;bottom:-16px;text-align:center;font:700 10px var(--glab);font-style:normal;color:#8a7650;white-space:nowrap}
    #wCard>.card.shopw .shw .rc .coin{font:700 15px var(--glab);color:#6b4a14;background:#e2c46e;border-radius:20px;padding:4px 10px}
    #wCard>.card.shopw .shw .rc .ar{font:700 30px var(--ghead);color:#8a6a3a}
    #wCard>.card.shopw .shw .rc .nm{font:600 14px/1.2 var(--glab);color:#3a2a10;text-align:center;max-width:120px}
    #wCard>.card.shopw .shw .rc p{grid-column:1/-1;margin:2px 0!important;font:500 13.5px/1.4 var(--glab)!important;color:#5b4a2a!important}
    #wCard>.card.shopw .shw .rc .sb{grid-column:1/-1!important}
    #wCard>.card.shopw .shw .rumh{display:flex;gap:18px;align-items:flex-start;background:#f3e7c8;color:#2a2010;border-radius:12px;padding:16px 18px;box-shadow:0 6px 12px rgba(0,0,0,.4);margin-bottom:16px}
    #wCard>.card.shopw .shw .rumh p{margin:0 0 10px!important;color:#3a2a10!important;font:500 15.5px/1.45 var(--glab)!important} #wCard>.card.shopw .shw .rumh .sb{width:auto!important;padding:9px 22px!important}
    #wCard>.card.shopw .shw .kinds{display:flex;gap:14px;margin:4px 0 12px;flex-wrap:wrap} #wCard>.card.shopw .shw .kinds span{display:flex;align-items:center;gap:6px;font:600 13.5px var(--glab);color:#3a2a10}
    #wCard>.card.shopw .shw .rl{display:flex;flex-direction:column;gap:10px}
    #wCard>.card.shopw .shw .rm{display:flex;gap:12px;align-items:flex-start;background:rgba(243,231,200,.94);color:#2a2010;border-radius:10px;padding:10px 14px;box-shadow:0 4px 8px rgba(0,0,0,.35)}
    #wCard>.card.shopw .shw .rm.old{opacity:.72} #wCard>.card.shopw .shw .rm q{display:block;font:italic 600 15px/1.4 var(--ghead);color:#5b4a2a;margin-bottom:4px}
    #wCard>.card.shopw .shw .rm .mk{font:600 14.5px/1.45 var(--glab);color:#2a2010} #wCard>.card.shopw .shw .rm .mk b{color:#7a2e1e} #wCard>.card.shopw .shw .rm small{display:block;font:700 10.5px var(--glab);letter-spacing:.1em;text-transform:uppercase;color:#8a7650}
    #wCard>.card.shopw .shw .board{min-height:100%;box-sizing:border-box;border-radius:12px;padding:22px;background:radial-gradient(circle at 30% 20%,rgba(255,255,255,.08),transparent 60%),repeating-radial-gradient(circle at 10% 10%,#a8794a 0 2px,#9c6e42 2px 4px);
      border:10px solid #5a3c22;box-shadow:inset 0 0 20px rgba(0,0,0,.45);display:flex;flex-wrap:wrap;gap:22px;align-content:flex-start}
    #wCard>.card.shopw .shw .pn{position:relative;width:250px;background:#f6edd4;color:#2a2010;padding:20px 16px 14px;box-shadow:0 6px 12px rgba(0,0,0,.4);font:500 14px/1.45 var(--glab)}
    #wCard>.card.shopw .shw .pn:nth-child(odd){transform:rotate(-1.6deg)} #wCard>.card.shopw .shw .pn:nth-child(even){transform:rotate(1.4deg)}
    #wCard>.card.shopw .shw .pn::before{content:'';position:absolute;left:50%;top:6px;width:12px;height:12px;margin-left:-6px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#e2685a,#8a2a20);box-shadow:0 2px 2px rgba(0,0,0,.4)}
    #wCard>.card.shopw .shw .pn h5{margin:0 0 6px;font:600 19px/1.15 var(--ghead);color:#2a2010} #wCard>.card.shopw .shw .pn .rw{margin-top:8px;font:700 12px var(--glab);color:#6b4a14}
    #wCard>.card.shopw .shw .pn .sb{margin-top:10px!important} #wCard>.card.shopw .shw .pn.dn{opacity:.6}
    #wCard>.card.shopw .shw .empty{font:italic 600 17px/1.5 var(--ghead);color:#e9dcc0;padding:20px;text-align:center}`;
  document.head.appendChild(css);

  // ---------- the shop's window ----------
  let cur = null, note = '', noteBad = false, tab = 'buy';
  const W_ = () => WD().state();
  const wounded = () => { const W = W_(); return (W.men || []).filter(m => m.w > W.day); };
  const sickN = () => window.COMPANY && COMPANY.ill ? COMPANY.ill(['refredat', 'febre']) : 0;
  const IT = () => window.ITEMS;
  const itName = id => IT() && IT().I[id] ? tr(IT().I[id].n) : id;
  const thumb = id => IT() ? IT().thumb(id) : '';
  const have = id => IT() ? IT().count(id) : 0;
  const firstSentence = s => { const m = String(s).match(/^.*?[.!?](\s|$)/); return m ? m[0].trim() : s; };
  const FXN = { sab: 'a les sabates', mor: 'de moral', fat: 'de fatiga', pa: 'racions', ped: 'pedres' };
  const fxText = fx => Object.keys(fx || {}).map(k => (fx[k] > 0 ? '+' : '−') + Math.abs(fx[k]) + ' ' + tr(FXN[k] || k)).join(', ');
  const wares = S => KINDS[S.kind].wares.concat(((window.PEOPLE && PEOPLE.wares) ? PEOPLE.wares(S) : []).map(w => ({ k: w[0], s: w[1], p: w[2], fx: w[3], img: w[0] === 'remei' ? 'quinine' : 'herbs', ppl: w })));
  const buysIt = (S, id) => { const K = KINDS[S.kind], I = IT() && IT().I[id]; return !!I && (K.buys.includes(id) || (I.cat !== 'quest' && (K.cats || []).includes(I.cat))); };
  const feat = n => !WD().feat || WD().feat(n);                            // the awakening of the world (world.js, piece C)
  const MENDS = ['tailor', 'cobbler', 'armourer'];
  const tabsOf = S => ['buy', 'sell'].concat(KINDS[S.kind].craft ? ['craft'] : []).concat(MENDS.includes(S.kind) && window.COMPANY && COMPANY.needs ? ['mend'] : []).concat(S.kind === 'tavern' ? ['rum'].concat(feat('errands') ? ['board'] : []) : []);
  const TABN = { buy: ['Comprar', 'shop'], sell: ['Vendre', 'assignat'], craft: ['Taller', 'tailor'], mend: ['Adobar', 'tailor'], rum: ['Rumors', 'talk'], board: ['Taulell d\'avisos', 'errand'] };

  function wareCard(S, w, n) {
    const St = W_().stats;
    let price = priceOf(S, w), dis = St.sous < price, name, ds, pic, sub = '';
    if (w.it) {
      const I = IT() && IT().I[w.it]; name = itName(w.it) + (w.n > 1 ? ' ×' + w.n : ''); ds = I ? firstSentence(tr(I.d)) : ''; pic = thumb(w.it);
      sub = tr('en tens') + ' ' + have(w.it);
      if (w.it === 'bread' && St.pa >= 12) { dis = true; sub = tr('el sac és ple'); }
    } else {
      name = tr(w.s); ds = fxText(w.fx); pic = thumb(w.img || 'item');
      if (w.k === 'fer') { const nw = wounded().length; name += ' (' + nw + ')'; ds = nw ? tr('Tornen a la companyia') : tr('No hi ha ferits'); price = price * nw; dis = !nw || St.sous < price; }
      if (w.k === 'mal') { const nw = sickN(); name += ' (' + nw + ')'; ds = nw ? tr('Es curen i recuperen salut') : tr('Ningú no té refredat ni febre'); price = price * nw; dis = !nw || St.sous < price; }
    }
    const t = w.it && IT() && IT().I[w.it] ? ' title="' + esc(tr(IT().I[w.it].d) + (IT().I[w.it].h ? ' ' + tr(IT().I[w.it].h) : '')) + '"' : '';
    return '<div class="sc"' + t + '>' + (w.it ? '' : '<span class="svc">' + tr('Servei') + '</span>') + '<span class="tag">' + ((w.k === 'fer' && !wounded().length) || (w.k === 'mal' && !sickN()) ? '—' : (price + (price === 1 ? ' sou' : ' sous'))) + '</span>' +
      '<div class="pic"><img src="' + pic + '" alt=""></div><div class="nm">' + esc(name) + '</div><div class="ds">' + esc(ds) + '</div>' + (sub ? '<div class="hv">' + esc(sub) + '</div>' : '') +
      '<button class="sb" type="button" data-a="v_buy" data-v="' + n + '"' + (dis ? ' disabled' : '') + '>' + tr('Comprar') + '</button></div>';
  }
  function sellPane(S) {
    if (!IT()) return '<div class="empty">' + tr('Aquí no compren res.') + '</div>';
    const ids = Object.keys(IT().I).filter(id => buysIt(S, id));
    const mine = ids.filter(id => have(id) > 0);
    const wants = '<div class="why">' + tr('Aquí compren') + ': <b>' + ids.map(itName).join(', ') + '</b>. ' + tr('Paguen uns quatre cinquens del que val.') + '</div>';
    if (!mine.length) return wants + '<div class="empty">' + tr('No portes res que aquí comprin.') + '</div>';
    return wants + '<div class="grid">' + mine.map(id => {
      const n = have(id), p = sellOf(S, id), I = IT().I[id];
      return '<div class="sc" title="' + esc(tr(I.d)) + '"><span class="tag gain">+' + p + (p === 1 ? ' sou</span>' : ' sous</span>') + '<div class="pic"><img src="' + thumb(id) + '" alt=""></div><div class="nm">' + esc(itName(id)) + '</div>' +
        '<div class="hv">' + tr('en tens') + ' ' + n + '</div><div class="two"><button class="sb" type="button" data-a="v_sell" data-v="' + id + '">' + tr('Vendre') + '</button>' +
        (n > 1 ? '<button class="sb s2" type="button" data-a="v_sellall" data-v="' + id + '">' + tr('Vendre-ho tot') + ' (+' + p * n + ')</button>' : '') + '</div></div>';
    }).join('') + '</div>';
  }
  function craftPane(S) {
    const K = KINDS[S.kind], St = W_().stats, W = W_(), tan = (W.tan || {})[S.id];
    let h = '<div class="why">' + tr(S.kind === 'tailor' ? 'Porta el drap, la llana o les pells i paga la feina: el sastre t\'ho cus aquí mateix. Al campament ho poden fer els homes, sense pagar.' : 'Porta el cuir o les pells i paga la feina. Una pell de cérvol també es pot deixar a adobar: l\'endemà és cuir.') + '</div>';
    if (tan) h += '<div class="rm" style="margin-bottom:14px"><img src="' + thumb('leather') + '" alt="" style="width:48px;height:48px;object-fit:contain"><div class="mk">' +
      (W.day >= tan.ready ? tr('El cuir de la pell que vas deixar ja és adobat.') + ' <button class="sb" type="button" style="width:auto;padding:5px 14px;margin-left:8px" data-a="v_tanget">' + tr('Recollir') + ' (' + tan.n + ')</button>'
        : tr('A l\'adoberia') + ': <b>' + (tan.h || 1) + ' ' + tr(tan.h > 1 ? 'pells de cérvol' : 'pell de cérvol') + '</b>. ' + tr('Demà serà cuir') + ' (×' + tan.n + ').') + '</div></div>';
    h += '<div class="rgrid">' + K.craft.map((r, n) => {
      const miss = r.need.some(([id, q]) => have(id) < q), poor = St.sous < Math.round(r.p * fOf(S)), busy = r.later && tan && W.day < tan.ready;
      const ins = r.need.map(([id, q]) => '<div class="th' + (have(id) < q ? ' miss' : '') + '" title="' + esc(itName(id)) + '"><em>' + tr('en tens') + ' ' + have(id) + '</em><img src="' + thumb(id) + '" alt=""><b>' + (q > 1 ? '×' + q : '') + '</b></div>').join('');
      const outPic = r.out ? thumb(r.out) : thumb(r.img), outName = r.out ? itName(r.out) + (r.on > 1 ? ' ×' + r.on : '') : fxText(r.fx);
      const txt = (r.why ? tr(r.why) + ' ' : '') + (r.later ? tr('Llest demà, en aquesta botiga.') + ' ' : '') + (miss ? tr('Et falta') + ': ' + r.need.filter(([id, q]) => have(id) < q).map(([id, q]) => itName(id) + (q > 1 ? ' ×' + q : '')).join(', ') + '.' : '');
      return '<div class="rc"><h4>' + esc(tr(r.s)) + '</h4><div class="in">' + ins + '<span class="coin">+ ' + Math.round(r.p * fOf(S)) + ' sous</span></div><div class="ar">→</div>' +
        '<div class="out"><div class="th"><img src="' + outPic + '" alt=""><b>' + (r.on > 1 ? '×' + r.on : '') + '</b></div><div class="nm">' + esc(outName) + '</div></div>' + (txt ? '<p>' + esc(txt) + '</p>' : '') +
        '<button class="sb" type="button" data-a="v_craft" data-v="' + n + '"' + (miss || poor || busy ? ' disabled' : '') + '>' + tr(r.later ? 'Deixar-la a adobar' : 'Encarregar-ho') + '</button></div>';
    }).join('') + '</div>';
    return h;
  }
  // The mends of the men's kit, man by man and piece by piece (company.js COMPANY.needs / COMPANY.mend), owner 14 December 2026.
  const MEND_ALL = { peda: [['hb', 'ar', 'ca'], 20], bot: [['hb', 'sk'], 10], pany: [['mu'], 20], adob: [['mx'], 10], peus: [[], 0] };
  const mendPrice = (S, o) => Math.max(1, Math.round(o.price * fOf(S)));
  function mendPane(S) {
    const L = COMPANY.needs(S.kind), St = W_().stats, tot = L.reduce((t, o) => t + mendPrice(S, o), 0);
    let h = '<div class="why">' + tr(S.kind === 'armourer' ? 'L\'armer revisa i adoba els fusells, home per home. Un fusell gastat falla trets.' : S.kind === 'cobbler' ? 'El sabater posa soles i talons i cus les motxilles, home per home.' : 'El sastre apedaça i cus l\'uniforme dels homes, peça per peça.') + '</div>';
    if (!L.length) return h + '<div class="empty">' + tr('Aquí ningú no té res per adobar.') + '</div>';
    h += '<div style="margin:0 0 12px"><button class="sb" type="button" style="width:auto;padding:6px 16px" data-a="v_mendall"' + (St.sous < tot ? ' disabled' : '') + '>' + tr('Adobar-ho tot') + ' · ' + tot + (tot === 1 ? ' sou</button>' : ' sous</button>') + '</div>';
    return h + '<div class="mlist">' + L.map(o => '<div class="mi"><div class="mph"><img src="' + COMPANY.photo(o.m, o.i) + '" alt="" onerror="this.style.visibility=\'hidden\'"></div>' +
      '<div><b>' + esc(COMPANY.short(o.m)) + '</b><br><span>' + tr(o.n) + ' · ' + Math.round(o.v) + '</span><i class="mb"><i style="width:' + Math.round(o.v) + '%;background:' + (o.v >= 30 ? '#c9a227' : '#b3261e') + '"></i></i></div>' +
      '<button class="sb" type="button" data-a="v_mend" data-v="' + o.i + ':' + o.k + '"' + (St.sous < mendPrice(S, o) ? ' disabled' : '') + '>' + tr('Adobar') + ' · ' + mendPrice(S, o) + (mendPrice(S, o) === 1 ? ' sou</button>' : ' sous</button>') + '</div>').join('') + '</div>';
  }
  function mendIt(v) {
    const S = cur; if (!S || !window.COMPANY) return;
    const [i, k] = String(v).split(':'), o = COMPANY.needs(S.kind).find(q => q.i === +i && q.k === k); if (!o) return;
    if (!WD().buy({ id: 'mend_' + k, name: tr(o.n), price: mendPrice(S, o), fx: {}, shop: S.kind, town: S.town })) { say(tr('No hi ha prou sous a la bossa.'), true); shopCard(S); return; }
    COMPANY.mend(o.i, o.k); window.SFX && SFX.click && SFX.click(); say('✓ ' + COMPANY.short(o.m) + ': ' + tr(o.n) + ' ' + tr('adobat')); shopCard(S);
  }
  function mendAllIt() {
    const S = cur; if (!S || !window.COMPANY) return;
    const L = COMPANY.needs(S.kind), tot = L.reduce((t, o) => t + mendPrice(S, o), 0); if (!L.length) return;
    if (!WD().buy({ id: 'mend_all', name: tr('Adobar-ho tot'), price: tot, fx: {}, shop: S.kind, town: S.town })) { say(tr('No hi ha prou sous a la bossa.'), true); shopCard(S); return; }
    for (const o of L) COMPANY.mend(o.i, o.k); window.SFX && SFX.click && SFX.click(); say('✓ ' + tr('Peces adobades') + ': ' + L.length + '.'); shopCard(S);
  }
  function rumPane(S) {
    const log = (W_().rumLog || []).slice(-5).reverse(), St = W_().stats;
    let h = '<div class="rumh">' + ico('tavern', 64) + '<div><p>' + tr('Per un sou, a la taverna t\'expliquen alguna cosa útil que s\'ha sentit a la sala, i la marques al mapa (M):') + '</p>' +
      '<div class="kinds"><span>' + ico('hunt', 22) + tr('on hi ha caça') + '</span><span>' + ico('errand', 22) + tr('on algú necessita ajuda') + '</span><span>' + ico('story', 22) + tr('on hi ha una cosa per trobar') + '</span></div>' +
      '<button class="sb" type="button" data-a="v_rum"' + (St.sous < 1 ? ' disabled' : '') + '>' + tr('Escoltar els rumors') + ' · 1 sou</button></div></div>';
    if (!log.length) return h + '<div class="empty">' + tr('Encara no has escoltat cap rumor.') + '</div>';
    return h + '<div class="rl">' + log.map((r, i) => '<div class="rm' + (i ? ' old' : '') + '">' + ico(r.k, 40) + '<div>' + (r.q ? '<q>' + esc(r.q) + '</q>' : '') + '<div class="mk">' + r.t + '</div>' +
      '<small>' + tr('Dia') + ' ' + (r.day + 1) + ' · ' + esc(tr(r.at || '')) + '</small></div></div>').join('') + '</div>';
  }
  function boardPane(S) {
    let L = [];
    try { L = (window.QUESTS && QUESTS.board) ? (QUESTS.board(S.town, S) || []) : []; } catch (e) { L = []; }
    if (typeof L === 'string') return '<div class="board">' + L + '</div>';
    const notes = L.map(q => '<div class="pn' + (q.done ? ' dn' : '') + '"><h5>' + esc(tr(q.t || q.title || '')) + '</h5><div>' + esc(tr(q.d || q.text || '')) + '</div>' +
      (q.where || q.at ? '<div class="rw">' + esc(tr(q.where || q.at)) + '</div>' : '') + (q.reward ? '<div class="rw">' + tr('Recompensa') + ': ' + esc(tr(String(q.reward))) + '</div>' : '') +
      (window.QUESTS && QUESTS.accept && q.id && !q.taken && !q.done ? '<button class="sb" type="button" data-a="v_take" data-v="' + esc(q.id) + '">' + tr('Prendre l\'encàrrec') + '</button>' : q.taken ? '<div class="rw">' + tr('Encàrrec pres') + '</div>' : '') + '</div>');
    return '<div class="board">' + (notes.length ? notes.join('') : '<div class="pn"><h5>' + tr('Res de nou') + '</h5><div>' + tr('Avui no hi ha cap avís penjat. Torna un altre dia.') + '</div></div>') + '</div>';
  }
  function shopCard(S) {
    if (S !== cur) tab = 'buy';
    cur = S; const Kd = KINDS[S.kind], W = W_(), St = W.stats, i = hashS(S.id);
    const who = Kd.who[i % Kd.who.length], hi = Kd.hi[(i + W.day) % Kd.hi.length], fem = /^(Mestressa|La )/.test(who);
    if (W.tan && W.tan[S.id] && W.day >= W.tan[S.id].ready && !note) note = tr('El cuir de la pell que vas deixar ja és adobat: el tens al Taller.');
    const f = fOf(S) < 0.88 ? tr('Aquí és barat.') : fOf(S) > 1.25 ? tr('Aquí tot és car.') : '';
    const por = window.JOURNAL && JOURNAL.portrait ? JOURNAL.portrait('shop:' + S.kind, fem, i) : '';
    const tabs = tabsOf(S); if (!tabs.includes(tab)) tab = 'buy';
    let pane = '';
    if (tab === 'buy') pane = '<div class="grid">' + wares(S).map((w, n) => wareCard(S, w, n)).join('') + '</div>';
    else if (tab === 'sell') pane = sellPane(S);
    else if (tab === 'craft') pane = craftPane(S);
    else if (tab === 'mend') pane = mendPane(S);
    else if (tab === 'rum') pane = rumPane(S);
    else if (tab === 'board') pane = boardPane(S);
    const light = ['#e9e4d4'].includes(Kd.board);
    WD().card('<div class="shw" style="--wood:' + Kd.wood + ';--board:' + Kd.board + '">' +
      '<div class="sl"><div class="por">' + por + '</div><div><small class="k">' + tr(Kd.n) + (S.name ? ' · ' + tr(S.name) : '') + '</small><h3>' + tr(who) + '</h3></div>' +
      '<div class="hi">' + tr(hi) + (f ? ' ' + f : '') + '</div>' + (note ? '<div class="nt' + (noteBad ? ' bad' : '') + '">' + note + '</div>' : '') +
      '<div class="pu"><div class="co"><b>' + St.sous + '</b>' + tr('sous a la bossa') + '</div>' + tr('pa') + ' ' + St.pa + ' · ' + tr('sabates') + ' ' + Math.round(St.sab) + ' · ' + tr('pedres') + ' ' + Math.round(St.ped) + '</div>' +
      '<button class="sbye" type="button" data-a="close">' + tr(S.kind === 'cantiniere' ? 'Adéu, Mère Rigaud' : 'Adéu') + '</button></div>' +
      '<div class="sr"><div class="sign' + (light ? ' lt' : '') + '">' + ico(S.kind, 50) + '<span><small>' + (S.name ? tr(S.name) : tr('El camp')) + '</small>' + tr(Kd.n) + '</span></div>' +
      '<div class="tabs">' + tabs.map(t => '<button type="button" class="' + (t === tab ? 'on' : '') + '" data-a="v_tab" data-v="' + t + '">' + ico(TABN[t][1], 20) + tr(TABN[t][0]) + '</button>').join('') + '</div>' +
      '<div class="sh">' + pane + '</div></div></div>');
    const c = document.querySelector('#wCard > .card'); if (c) c.classList.add('shopw');
    note = ''; noteBad = false;
  }
  const say = (t, bad) => { note = t; noteBad = !!bad; };
  function buyAt(n) {
    const S = cur; if (!S) return;
    const w = wares(S)[+n]; if (!w) return;
    const W = W_();
    let price = priceOf(S, w);
    if (w.k === 'fer') { const L = wounded(); if (!L.length) return; price *= L.length; }
    if (w.k === 'mal') { const n = sickN(); if (!n) return; price *= n; }
    if (!WD().buy({ id: w.it || w.k, name: w.it ? itName(w.it) : w.s, price, fx: w.it ? {} : w.fx, shop: S.kind, town: S.town })) { say(tr('No hi ha prou sous a la bossa.'), true); shopCard(S); return; }
    window.SFX && SFX.click && SFX.click();
    if (w.it) { IT().add(w.it, w.n); say('✓ ' + itName(w.it) + (w.n > 1 ? ' ×' + w.n : '') + ' · ' + tr('al Magatzem (I)')); }
    else if (w.k === 'fer') { const L = wounded(); for (const m of L) m.w = W.day; WD().save(); say(tr('Els ferits tornen a la companyia') + ': ' + L.length + '.'); }
    else if (w.k === 'mal' && window.COMPANY) say(tr('Homes curats') + ': ' + COMPANY.treat(['refredat', 'febre']) + '.');
    else if (MEND_ALL[w.k] && window.COMPANY && COMPANY.mendAll) { COMPANY.mendAll(MEND_ALL[w.k][0], MEND_ALL[w.k][1]); if (w.k === 'peus') COMPANY.treat(['peus']); say('✓ ' + tr(w.s)); }
    else say('✓ ' + tr(w.s) + (fxText(w.fx) ? ': ' + fxText(w.fx) : ''));
    if (w.ppl && window.PEOPLE && PEOPLE.bought) PEOPLE.bought(w.ppl, S);
    if (window.COMPANY && COMPANY.sync) COMPANY.sync();
    shopCard(S);
  }
  function sellIt(id, all) {
    const S = cur; if (!S || !IT() || !buysIt(S, id)) return;
    const n = all ? have(id) : Math.min(1, have(id)); if (!n || !IT().take(id, n)) return;
    const p = sellOf(S, id) * n; W_().stats.sous += p; WD().save();
    window.SFX && SFX.click && SFX.click();
    say(tr('Venut') + ': ' + itName(id) + (n > 1 ? ' ×' + n : '') + ' · <b>+' + p + (p === 1 ? ' sou</b>' : ' sous</b>'));
    shopCard(S);
  }
  function craftIt(n) {
    const S = cur; if (!S || !IT()) return;
    const r = (KINDS[S.kind].craft || [])[+n], W = W_(); if (!r) return;
    if (r.need.some(([id, q]) => have(id) < q)) return;
    if (r.later && W.tan && W.tan[S.id] && W.day < W.tan[S.id].ready) return;
    if (!WD().buy({ id: 'craft_' + r.k, name: r.s, price: Math.round(r.p * fOf(S)), fx: r.fx || {}, shop: S.kind, town: S.town })) { say(tr('No hi ha prou sous a la bossa.'), true); shopCard(S); return; }
    for (const [id, q] of r.need) IT().take(id, q);
    window.SFX && SFX.click && SFX.click();
    if (r.later) {
      W.tan = W.tan || {}; const t = W.tan[S.id] || { n: 0, h: 0, ready: 0 }; t.n += r.on; t.h = (t.h || 0) + 1; t.ready = W.day + 1; W.tan[S.id] = t; WD().save();
      say(tr('La pell queda a l\'adoberia. Demà serà cuir') + ' (×' + r.on + '): ' + tr('torna a aquesta botiga.'));
    } else if (r.out) { IT().add(r.out, r.on); say('✓ ' + tr(r.s) + ': ' + itName(r.out) + (r.on > 1 ? ' ×' + r.on : '') + ' · ' + tr('al Magatzem (I)')); }
    else say('✓ ' + tr(r.s) + ': ' + fxText(r.fx));
    if (window.COMPANY && COMPANY.sync) COMPANY.sync();
    shopCard(S);
  }
  function tanGet() {
    const S = cur, W = W_(), t = S && W.tan && W.tan[S.id]; if (!t || W.day < t.ready) return;
    IT().add('leather', t.n); delete W.tan[S.id]; WD().save();
    say('✓ ' + itName('leather') + ' ×' + t.n + ' · ' + tr('al Magatzem (I)')); shopCard(S);
  }

  // ---------- the tavern's rumours: one useful piece of news, marked on the map ----------
  // Three kinds, in turn (a kind with nothing left gives way to the next): a hunting ground (wildlife.js), an errand
  // (quests.js), a find (one of Biberon's stories, a letter on a road, a viewpoint not climbed). The fog lifts there,
  // the place is marked on the map, and the card says plainly what was marked and where.
  const ANIM = { deer: 'cérvols', roe: 'cabirols', boar: 'senglars', hare: 'llebres', rabbit: 'conills', duck: 'ànecs', fowl: 'ocells de caça', partridge: 'perdius', pheasant: 'faisans' };
  const placeNear = (x, y) => { let b = null; for (const p of D().places) { const d = Math.hypot(p.x - x, p.y - y); if (p.name && (!b || d < b.d)) b = { p, d }; } return b && b.d < 700 ? b.p : null; };
  const where = (t, x, y) => { const p = placeNear(x, y); return (p ? tr('prop de') + ' <b>' + tr(p.name) + '</b>, ' : '') + way(t, x, y); };
  function rumHunt(t) {
    if (!feat('hunting')) return null;
    const WL = window.WILDLIFE; if (!WL || !WL.grounds) return null;
    let G = []; try { G = typeof WL.grounds === 'function' ? WL.grounds() : WL.grounds; } catch (e) { G = []; }
    const W = W_(), told = W.rumTold || {};
    let best = null;
    for (const g of G || []) {
      const id = 'G' + (g.id != null ? g.id : Math.round(g.x) + '_' + Math.round(g.y));
      if (told[id] || (WL.known && WL.known(g))) continue;
      const d = Math.hypot(g.x - t[0], g.y - t[1]); if (d < 2500 && (!best || d < best.d)) best = { g, d, id };
    }
    if (!best) return null;
    const g = best.g;
    try { if (WL.reveal) WL.reveal(g); } catch (e) { /* wildlife.js may not take this form */ }
    WD().reveal(g.x, g.y, g.r || 80);
    const an = tr(g.name || ANIM[g.kind || g.animal] || 'caça');
    return { id: best.id, k: 'hunt', x: g.x, y: g.y, t: tr('Marcat al mapa: una zona de caça') + ' (' + an + '), ' + where(t, g.x, g.y) + '. ' + tr('Allà, fes Halte i prem E per enviar-hi dos caçadors.') };
  }
  function rumErrand(t, S) {
    if (!feat('errands')) return null;
    const Q = window.QUESTS; if (!Q || !Q.rumour) return null;
    let r = null; try { r = Q.rumour(S.town, S); } catch (e) { r = null; }
    if (!r) return null;
    if (typeof r === 'string') return { k: 'errand', t: r };
    if (r.x != null && r.y != null) WD().reveal(r.x, r.y, 70);
    const txt = r.t || r.text || '', who = r.who ? tr(r.who) : '', at = r.town || r.place || '';
    return { id: r.id ? 'Q' + r.id : null, k: 'errand', x: r.x, y: r.y, q: r.q ? tr(r.q) : '',
      t: tr('Marcat al mapa: un encàrrec') + (who ? ' (' + who + ')' : '') + (at ? ' · <b>' + tr(at) + '</b>' : '') + (r.x != null ? ', ' + way(t, r.x, r.y) : '') + '. ' + (txt ? tr(txt) : '') };
  }
  function rumFind(t) {
    const d = D(), W = W_(), told = W.rumTold || {}, Th = WD().things ? WD().things() : { letters: [], views: [] };
    const C = [];
    for (const q of d.pois || []) if (!W.found[q.id] && WD().reached(q.id)) C.push({ id: 'P' + q.id, x: q.x, y: q.y, k: 'story', what: 'una història d\'en Biberon', mark: '◆' });
    if (feat('letters')) for (const L of Th.letters || []) if (WD().letterThere(L)) C.push({ id: 'T' + L.id, x: L.x, y: L.y, k: 'letter', what: 'una carta perduda al camí', mark: '✉' });
    if (feat('views')) for (const v of Th.views || []) if (!W.views[v.id]) C.push({ id: 'T' + v.id, x: v.x, y: v.y, k: v.what === 'church' ? 'tower' : 'mill', what: v.what === 'church' ? 'un campanar per mirar el país' : 'un molí per mirar el país', mark: '👁' });
    let best = null;
    for (const c of C) { if (told[c.id]) continue; const dd = Math.hypot(c.x - t[0], c.y - t[1]); if (dd > 80 && dd < 2000 && (!best || dd < best.d)) best = Object.assign({ d: dd }, c); }
    if (!best) return null;
    WD().reveal(best.x, best.y, 60);
    return { id: best.id, k: best.k, x: best.x, y: best.y, mark: best.mark, t: tr('Marcat al mapa') + ': ' + tr(best.what) + ', ' + where(t, best.x, best.y) + '.' };
  }
  function rumour() {
    const S = cur; if (!S) return;
    if (!WD().buy({ id: 'rum', name: 'Escoltar els rumors', price: 1, fx: {}, shop: S.kind, town: S.town })) { say(tr('No hi ha prou sous a la bossa.'), true); shopCard(S); return; }
    const W = W_(), t = [S.x, S.y], order = ['hunt', 'errand', 'find'], F = { hunt: rumHunt, errand: rumErrand, find: rumFind };
    const i0 = (W.rumN || 0) % 3; let r = null;
    for (let k = 0; k < 3 && !r; k++) r = F[order[(i0 + k) % 3]](t, S);
    W.rumN = (W.rumN || 0) + 1;
    const RUM = (window.PEOPLE && PEOPLE.rumours) ? PEOPLE.rumours(S.x, S.y) : [];
    const q = RUM.length ? tr(RUM[(hashS(S.id) + W.day + Math.floor(W.hour) + W.rumN) % RUM.length]).replace(/^[«“]|[»”]$/g, '') : '';
    if (!r) { W.stats.sous += 1; say(tr('Avui la taverna està tranquil·la: ningú no sap res de nou. No et cobren res.')); WD().save(); shopCard(S); return; }
    W.rumTold = W.rumTold || {}; if (r.id) W.rumTold[r.id] = W.day + 1;
    if (r.x != null) { W.rumMarks = (W.rumMarks || []).filter(m => m.id !== r.id).concat([{ id: r.id, x: r.x, y: r.y, k: r.k, mark: r.mark || '' }]).slice(-12); }
    W.rumLog = (W.rumLog || []).concat([{ k: r.k, t: r.t, q: r.q || q, day: W.day, at: S.name }]).slice(-12);
    WD().save(); window.SFX && SFX.chime && SFX.chime();
    say(tr('Rumor escoltat: el tens marcat al mapa (M).'));
    shopCard(S);
  }
  const rumDone = m => { const W = W_(); if (m.id[0] === 'P') return !!W.found[m.id.slice(1)]; if (m.id[0] === 'T') { const id = m.id.slice(1); return !!(W.items[id] || W.views[id]); } return false; };
  function takeQuest(id) { try { if (window.QUESTS && QUESTS.accept) QUESTS.accept(id); } catch (e) { /* quests.js owns its errands */ } say(tr('Encàrrec pres: el tens al diari (L).')); shopCard(cur); }
  WD() && Object.assign(WD().act, { v_buy: buyAt, v_sell: id => sellIt(id, false), v_sellall: id => sellIt(id, true), v_craft: craftIt, v_mend: mendIt, v_mendall: mendAllIt, v_tanget: tanGet, v_rum: rumour, v_take: takeQuest,
    v_tab: t => { tab = t; if (cur) shopCard(cur); } });

  // ---------- the spot provider for world.js ----------
  const SHOP_R = 9;
  WD() && WD().spot({
    feat: 'shops',
    // asleep, the shops awaken at the first one the company comes near (a market town's street): its keeper greets
    wake(t) {
      let best = null;
      for (const S of D().shops || []) { const d = Math.hypot(S.x - t[0], S.y - t[1]); if (d < 32 && (!best || d < best.d)) best = { S, d }; }
      if (!best) return null;
      const S = best.S, Kd = KINDS[S.kind], i = hashS(S.id), who = Kd.who[i % Kd.who.length], p = D().places.find(q => q.id === S.town);
      return { names: ['shops', 'stores'], town: p ? p.name : '', hi: tr(Kd.hi[(i + WD().state().day) % Kd.hi.length]).replace(/^[«“]|[»”]$/g, ''), keeper: { name: who, role: tr(kindName(S.kind)) + (p ? ' · ' + tr(p.name) : ''), svg: window.JOURNAL ? JOURNAL.portrait('shop:' + S.kind, /^(Mestressa|La )/.test(who), i) : '' } };
    },
    near(t) {
      let best = null;
      for (const S of D().shops || []) { const d = Math.hypot(S.x - t[0], S.y - t[1]); if (d < SHOP_R && (!best || d < best.d)) best = { k: 'mkt', x: S.x, y: S.y, d, shop: S }; }
      return best;
    },
    act(o) {
      const S = o.shop;
      if (!openNow(S)) { IL().sayNow('biberon', tr(kindName(S.kind)) + ' ' + tr('ja és tancat. Demà al matí tornarà a obrir: podem acampar a la vila.'), 6000); return; }
      note = ''; shopCard(S);                                             // the keeper greets in the window itself
    },
    hint: o => tr(/^[aeiouàèéíòóúh]/i.test(tr(o.shop.name)) ? '{K} d\'{S}: fes <b>Halte</b> i prem <b>E</b>.' : '{K} de {S}: fes <b>Halte</b> i prem <b>E</b>.').replace('{K}', tr(kindName(o.shop.kind))).replace('{S}', tr(o.shop.name)),
    icons(t) {
      const out = [];
      for (const S of D().shops || []) if (Math.hypot(S.x - t[0], S.y - t[1]) < 55) out.push([S.x, S.y, 3.3, KINDS[S.kind].ic, tr(kindName(S.kind))]);
      return out;
    },
    marks() { return (D().shops || []).map(S => ({ x: S.x, y: S.y, t: '', k: 'shop', ico: S.kind, px: 15 })); },   // the trade's own sign, as over its door
    compass(t) {
      const out = [], St = WD().state().stats;
      const need = (k, ch) => { const S = nearestShop(k, t); if (S) { const d = Math.hypot(S.x - t[0], S.y - t[1]); if (d < 1500) out.push(['p', ch, Math.atan2(S.y - t[1], S.x - t[0]), d]); } };
      if (St.sab < 35) need('cobbler', KINDS.cobbler.ic);
      if (St.pa <= 2) need('baker', KINDS.baker.ic);
      if (St.ped < 6) need('armourer', KINDS.armourer.ic);
      return out;
    },
    map(ico_, seenAt) {                                                 // under each town seen, the signs of its trades; the rumours' marks
      const by = {};
      for (const S of D().shops || []) (by[S.town] = by[S.town] || []).push(S);
      for (const id in by) { const L = by[id], p = D().places.find(q => q.id === id); if (!p || !seenAt(p.x, p.y)) continue; const s = WD().waypoint.mv.s, n = L.length;
        if (s < 1.1) { ico_(p.x, p.y + 24 / s, 'shop', '', 11, '', { cat: 'shop', shops: true, n, name: tr('Botigues') + ' · ' + tr(p.name), d: L.map(S => tr(kindName(S.kind))).join(', ') }); continue; }   // from afar: one sign a town
        L.forEach((S, i) => ico_(p.x + (i - (n - 1) / 2) * 27 / s, p.y + 20 / s, S.kind, '#5b3a14', 11, '', { cat: 'shop', shops: true, name: tr(kindName(S.kind)) + ' · ' + tr(p.name) })); }
      for (const m of W_().rumMarks || []) if (m.mark && !rumDone(m) && m.k !== 'mill' && m.k !== 'tower' && !(m.k === 'story' && seenAt(m.x, m.y))) ico_(m.x, m.y, m.mark, '#7a2e1e', 15);
    }
  });

  // ---------- Biberon knows where to go, and the market towns announce their trades ----------
  let said = {}, inTown = null;
  function tick(dt, h) {
    if (!feat('shops')) return;                                            // the shops still sleep (world.js): nobody points to them yet
    const St = WD().state().stats;
    const warn = (key, cond, reset, kind, text) => {
      if (cond && !said[key]) {
        const S = nearestShop(kind, h); if (!S) return;
        said[key] = true; IL().say('biberon_assenyala', tr(text) + ' ' + tr('{K} més a prop és a {S}, {W}.').replace('{K}', tr(kindName(S.kind))).replace('{k}', tr(kindName(S.kind)).replace(/^(the|el|la|l')\s*/i, '')).replace('{S}', tr(S.name)).replace('{W}', way(h, S.x, S.y)), 9000);
      }
      if (reset) said[key] = false;
    };
    warn('sab', St.sab < 35, St.sab > 55, 'cobbler', 'Les sabates dels homes ja no aguanten més: tenen les soles foradades.');
    warn('sab2', St.sab < 12, St.sab > 30, 'cobbler', 'Els homes marxen gairebé descalços. Això ens cansarà el doble.');
    warn('pa', St.pa <= 1, St.pa >= 4, 'baker', 'Ens queda poc pa.');
    warn('ped', St.ped < 5, St.ped >= 10, 'armourer', 'Gairebé no queden pedres de foguer.');
    // entering a market town: its trades, once a visit
    const p = D().places.find(q => q.k === 'town' && Math.hypot(q.x - h[0], q.y - h[1]) < q.r);
    if (p && p.id !== inTown) {
      inTown = p.id; const L = (D().shops || []).filter(S => S.town === p.id);
      if (L.length > 1) WD().toast('<b>' + tr(p.name) + '</b> · ' + L.map(S => '<span class="icoi">' + ico(S.kind, 18) + '</span>' + tr(kindName(S.kind)).toLowerCase()).join(' · '), 5200);
    } else if (!p) inTown = null;
  }
  const H = window.WORLD_HOOKS;
  if (H) { const t0 = H.tick; H.tick = function (dt, h) { t0.apply(this, arguments); if (WD().inWorld() && !WD().cardOn()) tick(dt, h); }; }

  // the cantinière of a camp (world.js: near.k === 'shop'): the same window, with her wares and what she buys
  function cantiniere(o) {
    const S = { id: 'cant/' + (o && o.id || 'S0'), kind: 'cantiniere', name: '', town: null, x: o ? o.x : 0, y: o ? o.y : 0, f: 1 };
    note = ''; shopCard(S);
  }

  window.SHOPS = { KINDS, nearestShop, way, dirName, metres, kindName, open: S => { note = ''; shopCard(S); }, openNow, cantiniere };
})();
