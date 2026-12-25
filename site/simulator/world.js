// 9e Simulator · web3d prototype: the open world of campaign chapter I (owner, 3 December 2026).
//
// The map is built by campaign/c1-world.js from the ten walks; the column is steered as on every walk (interlude.js,
// W A S D). This file adds what makes it a world:
// - Orders: a courier brings the order of the day (the next mission of chapter I that is not yet won); the compass,
//   the minimap and the map point to its place. At the place, Halte before the guard and the mission opens (the level,
//   with its context cinematic). A place whose mission is not yet due tells you so; a won mission may be played again.
//   After a level, «Tornar al món obert» brings the company back: always to the place it left; after
//   a victory weeks have passed in camp there, and the next order gives the road (owner, 22 December 2026: no teleport).
// - Time: a clock (an hour every 90 s, three times faster at the quick march), the light of the hour, and camp at night.
// - The company's state: fatigue, morale, bread, shoes, flints and pay (sous). They tell a little in the missions
//   (owner): fatigue and worn shoes lower the men's energy at the start, high or low morale steadies or loosens the ranks.
// - The cantinière at every camp sells bread, brandy, shoes, flints and tobacco, and buys the enemy's buttons.
// - Things to find: Biberon's histories (the walks' stops, ◆), the men's letters home, assignats on the roads, a trophy at
//   every field we won, and the viewpoints (windmills and church towers): halt below one to climb it and the map of the
//   country round it is drawn; from then on the company may travel to it.
// - The map (M): the Ferraris map of the Austrian Netherlands, drawn from the world's own ground, with the fog where the
//   company has not been. The company (P): its men with their names, stripes and wounds, and the honours of the fanion.
// The texts are in Catalan; the English is in i18n/en.json.
(() => {
  'use strict';
  const tr = s => (typeof i18nTr === 'function' ? i18nTr(s) : s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const KEY = '9e_world_v1', ID = 'mon1';
  const D = () => window.WALK_OPEN && window.WALK_OPEN[ID];
  // Captain Le Jay's one-off lines in the world (the men tired or hungry, the night, «nothing to do here») are quiet lines
  // under the compass (notify.js) and leave the road to his podcast (owner, 15 December 2026): IL() gives the
  // interlude with its sayNow turned into one.
  let QIL = null;
  const IL = () => {
    const I = window.INTERLUDE; if (!I || !window.NOTE) return I;
    if (!QIL || QIL.__i !== I) { QIL = Object.create(I); QIL.__i = I; QIL.sayNow = (pose, text, ms, hint) => NOTE('<span class="who">' + tr('Capità Le Jay') + '</span>' + tr(text) + (hint ? '<small>' + tr(hint) + '</small>' : ''), { ms: Math.min(ms || 4000, 6000) }); }
    return QIL;
  };
  // his line, with what the player can press as an interface hint under it (never in his mouth)
  const bsay = (pose, text, ms, hint) => { const I = IL(); if (!I) return; if (I === QIL) I.sayNow(pose, text, ms, hint); else I.sayNow(pose, text, ms); };
  const ST = () => IL().state;
  const inWorld = () => !!(level && level.walk === ID && screen === 'game');
  const FOG_C = 50;                                                         // the fog's cells (m)

  // ---------- the saved state ----------
  const def = () => ({ hour: 11, day: 0, hungerT: 0, found: {}, views: {}, items: {}, fog: [], stats: { fat: 10, mor: 65, pa: 6, sab: 90, ped: 24, sous: 20 },
    men: null, pos: null, seenOrder: null, honours: [], from: null, spawn: null, chapter: null, trophies: {}, buttons: 0 });
  let W = def();
  try { W = Object.assign(def(), JSON.parse(localStorage.getItem(KEY) || '{}')); W.stats = Object.assign(def().stats, W.stats); } catch (e) { W = def(); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(W)); } catch (e) { /* storage may be blocked */ } };

  // ---------- the missions of chapter I ----------
  const ORDERS = {
    c1n1: ['Saint-Sauveur, lieutenant-colonel', 'La companyia del capità Le Jay es presentarà a la guàrdia de Philippeville. Demà a trenc d\'alba el general Gouvion surt a buscar farratge cap a Florennes, i el 9e cobrirà la columna.'],
    c1n2: ['Per ordre del general Dumouriez', 'El 9e es presentarà al camp de la divisió Le Veneur, a l\'altra banda de Wommersom. Demà l\'exèrcit passa la Petite Gette: el batalló ha de prendre Overwinden.'],
    c1n3: ['Le Veneur, general de divisió', 'Neerwinden s\'ha perdut. L\'exèrcit es retira cap a Louvain, i el 9e en farà la rereguarda. Presenteu-vos als piquets, a la creu del camí.'],
    c1n4: ['Houchard, general en cap de l\'exèrcit del Nord', 'El 9e deixarà Cassel i s\'unirà al camp de l\'exèrcit davant de Rexpoëde. Abans de l\'alba travessareu el pantà per caure sobre el flanc dels hannoverians.'],
    c1n5: ['Jourdan, general de divisió', 'El 9e es presentarà a la reserva de la divisió, davant d\'Hondschoote. A la tarda les columnes ataquen l\'estacada.'],
    c1n6: ['Hédouville, general de brigada', 'Marxeu cap al Lys. Els piquets de l\'avantguarda us esperen davant de Wervicq: els holandesos tenen la vila.'],
    c1n7: ['Balland, general de divisió', 'Maubeuge és assetjada. El 9e es presentarà al camp de la divisió, davant de Mont Dourlers.'],
    c1n8: ['Gillet, representant del poble', 'El batalló es reunirà prop de Bouillon amb els voluntaris del Bas-Rhin i de l\'Ain. Presenteu-vos a la guàrdia del camp per a l\'amalgama.'],
    c1n9: ['Marceau, general de brigada', 'La 9e demi-brigade marxa al Sambre. Presenteu-vos a la guàrdia de Philippeville: d\'allà, de nit, cap als reductes de Thuin.'],
    c1n10: ['Per ordre del representant Saint-Just', 'L\'exèrcit torna a passar el Sambre. El 9e guardarà el pont de Châtelet fins que hagi passat tothom.']
  };
  // the portraits of those who sign the orders (img/people, owner 14 December 2026)
  const CH1 = ['c1n1', 'c1n2', 'c1n3', 'c1n4', 'c1n5', 'c1n6', 'c1n7', 'c1n8', 'c1n9', 'c1n10'];
  const done = id => !!(typeof CAMP_PROG !== 'undefined' && CAMP_PROG[id]);
  const active = () => CH1.find(id => !done(id) && typeof CAMP_BY_ID !== 'undefined' && CAMP_BY_ID[id]) || null;
  const meta = id => { const L = window.CAMP_LEVELS || {}; for (const k in L) if (L[k].id === id) return Object.assign({ n: +k }, L[k]); return { n: 0, t: id, d: '', p: '' }; };
  const postOf = id => D().posts.find(p => p.mission === id);
  const blockOf = id => D().blocks.find(b => b.mission === id);
  // What belongs to a later moment of the campaign is not there yet (owner, 23 December 2026: «si la campanya torna a
  // passar per Neuville encara que estigui al costat de Sautour, no pots aconseguir la història»): a story, a chapter or a
  // remark of a walk («w9:marceau», «w9») exists only once the campaign has reached that walk's mission.
  function reached(id) {
    const a = active(), b = String(id || '').split(':')[0], B = D() && D().blocks.find(q => q.id === b);
    return !a || !B || CH1.indexOf(B.mission) <= CH1.indexOf(a);
  }
  const poisNow = () => D().pois.filter(q => reached(q.id));
  // the guided first day (journal.js, FIRST): while it lasts, everything it has not come to yet stays silent
  const firstOn = () => !!(window.FIRST && FIRST.on());

  // ---------- the awakening of the world (owner, 4 December 2026; docs/STORY_MODE.md, piece C) ----------
  // The extras of the world awaken one by one, each introduced once, instead of all being there at the first step:
  // WORLD.feat(name) says whether one is awake. The orders, the map, the compass, the minimap, the diary, Biberon's
  // chapters and the walking are awake from the start. W.awake keeps the awake names ('road' is the opening on the road
  // from Longwy). A save from before this change with real progress (a mission of chapter I won, a story heard, a letter,
  // a viewpoint, a thing carried or a day gone by) wakes everything at once, silently. «?awake=all» (or a list,
  // «?awake=shops,camp») wakes them for the checks without touching the save.
  const FEATS = ['cantiniere', 'shops', 'errands', 'items', 'hunting', 'stats', 'camp', 'letters', 'views', 'travel', 'company', 'stores'];
  const WQS = (() => { try { const q = window.DEV_HOST && new URLSearchParams(location.search).get('awake'); return q ? (q === 'all' ? FEATS.concat('road') : q.split(',')) : []; } catch (e) { return []; } })();
  function awakeInit() {
    if (W.awake && typeof W.awake === 'object') return;
    const n = o => (o && typeof o === 'object' ? Object.keys(o).length : 0);
    const old = CH1.some(done) || n(W.found) > 0 || n(W.items) > 0 || n(W.views) > 0 || n(W.inv) > 0 || (W.day || 0) > 0;
    W.awake = {};
    if (old) for (const f of FEATS.concat('road')) W.awake[f] = true;
    save();
  }
  function feat(name) { if (WQS.includes(name)) return true; awakeInit(); return !!W.awake[name]; }

  // ---------- the things to find ----------
  // the letters home: the men of the company (their names: see MEN), each on a road of the world
  const MEN = ['Louis Barrière (sergent-major)', 'Terry, dit Biberon', 'Lefon', 'Pierre Mathieu', 'Jacques Fournier', 'Antoine Girard', 'Étienne Roux', 'François Lambert', 'Nicolas Bonnet',
    'Joseph Mercier', 'Claude Fontaine', 'Michel Chevalier', 'Jean-Baptiste Gauthier', 'Denis Perrin', 'Hubert Masson', 'Gilles Marchand', 'Augustin Dufour', 'Simon Blanc', 'Théodore Garnier', 'Benoît Faure'];
  const LETTERS = [
    [3, 'A la meva mare, a Sedan', 'Mare: no plori. Aquí mengem cada dia, que és més que a casa aquest hivern. El capità és un home just i el sergent-major Louis no ens deixa mai sols. Quan torni li portaré un mocador de Bruxelles.'],
    [4, 'Al meu germà Jean, a Mézières', 'Germà: ja he vist el foc. No és com ens deien a la taverna. Es fa molt de soroll i després molt de silenci. Cuida el pare i no t\'apuntis encara.'],
    [5, 'A la Marianne, a Givet', 'Marianne: guardo la teva cinta dins del shako, a sota de la cocarda. Els companys se\'n riuen, però quan plou és l\'únic que tinc sec. Espera\'m fins a la verema.'],
    [6, 'Al senyor rector de Couvin', 'Senyor rector: em demanava si encara reso. Reso quan carreguem, que és quan més ho necessito. Digui a la meva tia que el seu nebot és viu i té sabates.'],
    [7, 'A la meva dona, a Charleville', 'Estimada: t\'envio tres sous en assignats, que aquí no valen gaire i allà potser una mica més. El nen ja deu caminar. Explica-li que el seu pare és chasseur.'],
    [8, 'Al meu pare, a Rocroi', 'Pare: m\'han fet caporal. No és gran cosa, però envio la paga a casa quan puc. Els austríacs tiren bé, però de moment no m\'han tocat.'],
    [9, 'A la Jeanne, a Avesnes', 'Jeanne: hem passat per davant de casa teva sense poder aturar-nos. He vist la teva finestra i el gerani. Quan pugui, tornaré a peu des d\'on sigui.'],
    [10, 'Al meu cosí, a Dinant', 'Cosí: fes-me un favor, ven el meu vedell abans que se\'l mengin els requisadors. Aquí diuen que la guerra acabarà per Nadal. Ja ho deien l\'any passat.'],
    [11, 'A la mare, a Namur', 'Mare: aquí em diuen el Belga. Els francesos diuen que ens porten la llibertat. De moment, aquí només plou. Resi per mi a Saint-Aubain.'],
    [12, 'Al mestre d\'escola de Bouillon', 'Mestre: vostè em va ensenyar a escriure i ara escric les cartes de mitja companyia. Ja no faig faltes, o gairebé. Gràcies.'],
    [13, 'A la meva germana petita', 'Petita: el teu germà ha vist el mar a Dunkerque. És gris i no s\'acaba. Quan tornis a l\'escola, digues a la mestra que existeix.'],
    [14, 'A la vídua Perrin, a Philippeville', 'Senyora: el seu fill Denis és viu i sa. Li escric jo perquè ell té la mà embenada; no és res, una esgarrapada de baioneta. Diu que vol coca de pomes.']
  ];
  // two of the letters tell of a place the army comes to later: they lie on the road only from then on
  const LETTER_FROM = { 6: 'w7', 10: 'w5' };
  const letterThere = L => !W.items[L.id] && (!LETTER_FROM[L.i] || reached(LETTER_FROM[L.i]));
  const TROPHIES = {
    c1n1: 'Botó d\'un jäger austríac', c1n2: 'Placa d\'un casc austríac', c1n3: 'Esperó d\'un hússar', c1n4: 'Botó d\'un hannoverià', c1n5: 'Botó del 33rd Foot',
    c1n6: 'Cocarda taronja holandesa', c1n7: 'Placa de cartutxera austríaca', c1n8: 'Cinta tricolor del jurament', c1n9: 'Fragment de gabió de Thuin', c1n10: 'Botó mullat del pont de Châtelet'
  };
  let THINGS = null;                                                         // built once from the world: letters, assignats, viewpoints, shops
  function things() {
    if (THINGS) return THINGS;
    const d = D(), R = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(4242), roads = d.roads.filter(r => r.kind === 'main' || r.kind === 'path');
    const along = (k, side) => { const r = roads[Math.floor(R() * roads.length)], P = r.pts, i = 1 + Math.floor(R() * (P.length - 1)), a = P[i - 1], b = P[i], f = 0.2 + R() * 0.6;
      const x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x - (b[1] - a[1]) / L * side, y + (b[0] - a[0]) / L * side]; };
    const ok = (x, y) => x > 20 && y > 20 && x < d.w - 20 && y < d.h - 20;
    const out = { letters: [], money: [], views: [], shops: [] };
    for (let i = 0; i < LETTERS.length; i++) { let p; for (let k = 0; k < 30; k++) { p = along(0, 4); if (ok(...p) && out.letters.every(q => Math.hypot(q.x - p[0], q.y - p[1]) > 150)) break; } out.letters.push({ id: 'L' + i, x: p[0], y: p[1], k: 'letter', i }); }
    for (let i = 0; i < 26; i++) { let p; for (let k = 0; k < 30; k++) { p = along(0, 3); if (ok(...p) && out.money.concat(out.letters).every(q => Math.hypot(q.x - p[0], q.y - p[1]) > 70)) break; } out.money.push({ id: 'A' + i, x: p[0], y: p[1], k: 'money', v: 2 + Math.floor(R() * 4) }); }
    d.mills.forEach((m, i) => { if (m.k === 'wind') out.views.push({ id: 'V' + i, x: m.x, y: m.y, k: 'view', name: 'El molí', what: 'mill' }); });
    d.houses.forEach((h, i) => { if (h[4] === 'church') { const pl = d.places.filter(p => p.k === 'town').sort((a, b) => Math.hypot(a.x - h[0], a.y - h[1]) - Math.hypot(b.x - h[0], b.y - h[1]))[0];
      if (pl && Math.hypot(pl.x - h[0], pl.y - h[1]) < 70) out.views.push({ id: 'C' + i, x: h[0], y: h[1], k: 'view', name: tr(/^[aeiouàèéíòóúh]/i.test(tr(pl.name)) ? 'El campanar d\'{town}' : 'El campanar de {town}').replace('{town}', tr(pl.name)), what: 'church' }); } });
    d.camps.forEach((c, i) => out.shops.push({ id: 'S' + i, x: c.x, y: c.y, k: 'shop' }));
    return THINGS = out;
  }
  const trophyPos = id => { const p = postOf(id); return p ? { x: p.x + 18, y: p.y - 14 } : null; };

  // ---------- the company's men ----------
  function men() {
    if (!W.men) W.men = MEN.map((n, i) => ({ n, v: i < 3 ? 3 : 0, w: 0 }));
    return W.men;
  }

  // ---------- the fog ----------
  const FW = () => Math.ceil(D().w / FOG_C), FH = () => Math.ceil(D().h / FOG_C);
  function reveal(x, y, r) {
    const fw = FW(), fh = FH(); let ch = false;
    for (let j = Math.max(0, Math.floor((y - r) / FOG_C)); j <= Math.min(fh - 1, Math.floor((y + r) / FOG_C)); j++)
      for (let i = Math.max(0, Math.floor((x - r) / FOG_C)); i <= Math.min(fw - 1, Math.floor((x + r) / FOG_C)); i++) {
        const cx = (i + 0.5) * FOG_C, cy = (j + 0.5) * FOG_C, k = j * fw + i;
        if (!W.fog[k] && Math.hypot(cx - x, cy - y) < r + FOG_C * 0.5) { W.fog[k] = 1; ch = true; }
      }
    return ch;
  }
  const seenAt = (x, y) => !!W.fog[Math.floor(y / FOG_C) * FW() + Math.floor(x / FOG_C)];

  // ---------- the interface ----------
  const css = document.createElement('style');
  css.textContent = `
    #wHud{position:fixed;left:20px;top:calc(max(14px,env(safe-area-inset-top,0px)) + 64px);z-index:5;display:none;padding:10px 14px 12px;border-radius:14px;width:236px;box-sizing:border-box}
    body.wrld #wHud{display:block} body.hud3off #wHud{display:none}
    /* the bottom panel keeps the drill and the company's voice; the map and Biberon's stories are on the side menu
       (journal.js), each a button of its own (owner, 15 December 2026; docs/CONTROLS_AUDIT.md C2) */
    body.wrld #intl3 [data-o="journal"],body.wrld #intl3 [data-o="skip"]{display:none}
    body.wrld #intl3 .row:has(> [data-o="skip"]:only-child){display:none}
    #wHud .dt{font:italic 600 17px/1.15 var(--ghead);color:var(--ga)} #wHud .hr{font:700 11px var(--glab);letter-spacing:.08em;text-transform:uppercase;color:var(--gtm);margin:2px 0 8px}
    #wHud .ord{font:600 12.5px/1.3 var(--glab);color:var(--ga);margin:0 0 9px;padding:6px 8px;border-radius:8px;background:rgba(201,71,58,.16);border:1px solid rgba(226,104,90,.35)}
    #wHud .ord b{color:#e2685a}
    #wHud .st{display:grid;grid-template-columns:62px 1fr 30px;gap:3px 6px;align-items:center;font:600 11px var(--glab);color:var(--gtm)}
    #wHud .bar{height:6px;border-radius:3px;background:rgba(127,127,127,.25);overflow:hidden} #wHud .bar i{display:block;height:100%;border-radius:3px}
    #wHud .st em{font-style:normal;text-align:right;color:var(--ga)}
    #wHud .kk{margin-top:8px;font:600 10.5px/1.5 var(--glab);color:var(--gtm)} #wHud kbd{font:700 10px var(--glab);padding:0 4px;border:1px solid var(--grule);border-radius:4px;color:var(--ga)}
    #wIcons{position:fixed;inset:0;pointer-events:none;z-index:4;overflow:hidden;display:none} body.wrld #wIcons{display:block}
    #wIcons i{position:absolute;left:0;top:0;font-style:normal;line-height:0;display:flex;flex-direction:column;align-items:center;pointer-events:auto;cursor:pointer;filter:drop-shadow(0 2px 4px rgba(0,0,0,.55)) drop-shadow(0 0 6px rgba(255,220,140,.55));animation:wglow 2.2s ease-in-out infinite}
    #wIcons i:hover{filter:drop-shadow(0 2px 4px rgba(0,0,0,.55)) drop-shadow(0 0 10px rgba(255,230,160,.95))}
    #wIcons i:hover,#wIcons i.hov{animation:none;transform:var(--t) scale(1.25);filter:drop-shadow(0 2px 4px rgba(0,0,0,.6)) drop-shadow(0 0 12px rgba(255,236,170,1)) drop-shadow(0 0 4px #fff);z-index:2}
    #wIcons i:hover small,#wIcons i.hov small{background:rgba(30,22,10,.82);border-radius:6px;padding:3px 7px;margin-top:5px}
    #wHov{position:fixed;left:0;top:0;z-index:6;pointer-events:none;display:none;font:700 12.5px var(--glab,sans-serif);color:#fff;background:rgba(30,22,10,.86);border:1px solid rgba(255,220,140,.7);border-radius:7px;padding:4px 9px;white-space:nowrap;box-shadow:0 3px 8px rgba(0,0,0,.4)}
    #wHov small{display:block;font:600 10.5px var(--glab,sans-serif);color:#f1d79a;letter-spacing:.03em}
    #wIcons i.mis{filter:drop-shadow(0 2px 4px rgba(0,0,0,.6)) drop-shadow(0 0 9px rgba(255,90,70,.85))}
    #wIcons i .th{width:38px;height:38px;border-radius:50%;background:rgba(251,244,226,.92);border:2px solid #c9962a;display:flex;align-items:center;justify-content:center} #wIcons i .th img{width:32px;height:32px;object-fit:contain}
    #wIcons i small{display:block;font:700 11px var(--glab,sans-serif);color:#fff;text-shadow:0 1px 3px #000;text-align:center;margin-top:3px;white-space:nowrap}
    @keyframes wglow{0%,100%{transform:var(--t) scale(1)}50%{transform:var(--t) scale(1.08)}}
    #wToast{position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:40;pointer-events:none;opacity:0;transition:opacity .45s;padding:9px 18px;border-radius:12px;font:600 15px var(--glab);color:var(--ga);white-space:nowrap}
    #wToast.on{opacity:1} #wToast b{color:var(--ggold,#e3c172)}
    #wCard{position:fixed;inset:0;z-index:97;display:none;align-items:center;justify-content:center;background:rgba(14,20,40,.45)}
    #wCard.show{display:flex}
    #wCard .card{background:#fbf7ec;color:#2a2620;border:1px solid var(--line,#999);border-top:4px solid var(--chasseur,#2f6b3a);border-radius:4px;padding:20px 24px;width:min(560px,calc(100vw - 32px));box-sizing:border-box;box-shadow:0 18px 50px rgba(0,0,0,.35);max-height:calc(100vh - 40px);overflow:auto}
    #wCard .card.paper{background:#f3e7c8;border-top-color:#7b5a2a;font-family:var(--display,Georgia,serif)}
    #wCard small.k{font:700 11px var(--glab,sans-serif);letter-spacing:.1em;text-transform:uppercase;color:var(--muted,#776)}
    #wCard h3{font-family:var(--display,Georgia,serif);font-weight:400;font-size:1.9rem;line-height:1.05;color:var(--bleu,#1f3a78);margin:.2rem 0 .6rem}
    #wCard .paper h3{color:#5b3a14}
    #wCard p{margin:0 0 .7rem;font-size:1.03rem;line-height:1.5;color:#2a2620}
    #wCard .sig{text-align:right;font-style:italic;color:#6b5a3a}
    #wCard .row{display:flex;gap:.7rem;justify-content:flex-end;flex-wrap:wrap;margin-top:.6rem}
    #wCard .row button{width:auto;padding:.5rem 1.2rem;font-size:.95rem}
    #wCard .eff{font:600 13px/1.5 var(--glab,sans-serif);color:#5b4a2a;background:#efe6cc;border:1px solid #cdbb8d;border-radius:4px;padding:8px 10px;margin:.2rem 0 .7rem}
    #wCard .shop{display:grid;grid-template-columns:1fr auto auto;gap:6px 12px;align-items:center;margin:.4rem 0 .8rem}
    #wCard .shop span{font-size:1rem} #wCard .shop em{font-style:normal;color:var(--muted,#776);font-size:.9rem} #wCard .shop button{width:auto;padding:.3rem .8rem;font-size:.88rem}
    #wCard table{width:100%;border-collapse:collapse;font-size:.95rem} #wCard td{padding:4px 6px;border-bottom:1px solid rgba(0,0,0,.08)} #wCard td.r{text-align:right;color:#776}
    #wCard .hon{display:flex;flex-wrap:wrap;gap:6px;margin:.2rem 0 .8rem} #wCard .hon span{background:#2f6b3a;color:#f3e7c8;font:700 11px var(--glab,sans-serif);letter-spacing:.06em;text-transform:uppercase;padding:4px 8px;border-radius:3px}
    #wMap{position:fixed;inset:0;z-index:98;display:none;background:#1d1a14}
    #wMap.show{display:block} #wMap canvas{position:absolute;inset:0;width:100%;height:100%;cursor:grab;touch-action:none}
    #wMap .hd{position:absolute;left:20px;top:16px;color:#5b3a14;font-family:var(--display,Georgia,serif);pointer-events:none;background:rgba(243,231,200,.92);border:1px solid #7b5a2a;outline:1px solid rgba(123,90,42,.55);outline-offset:-5px;padding:10px 18px 11px}
    #wMap .hd b{display:block;font-weight:400;font-size:1.6rem;line-height:1.1;letter-spacing:.05em} #wMap .hd small{font-style:italic}
    #wMap .lg{position:absolute;right:20px;top:16px;width:272px;box-sizing:border-box;max-height:calc(100% - 100px);overflow:auto;padding:8px 10px 10px;font:600 14px/1.3 var(--glab,sans-serif);color:var(--gt);scrollbar-width:thin}
    #wMap .lg.shut{width:auto} #wMap .lg.shut .bd{display:none}
    #wMap .lg button{width:auto;margin:0;box-shadow:none;text-transform:none;letter-spacing:0;background:none;border:0;color:inherit;font:inherit;cursor:pointer;text-align:left;border-radius:8px}
    #wMap .lg button:focus-visible,#wMap .nav button:focus-visible{outline:2px solid var(--ga);outline-offset:-1px}
    #wMap .lg .top{display:flex;align-items:center;gap:8px;width:100%;padding:6px} #wMap .lg .top b{flex:1;font:italic 600 21px/1.1 var(--ghead);color:var(--ga)} #wMap .lg .top small{font:600 12px var(--glab,sans-serif);color:var(--gtm)}
    #wMap .lg .top i{width:8px;height:8px;border:solid var(--ga);border-width:0 2px 2px 0;transform:translateY(2px) rotate(-135deg)} #wMap .lg.shut .top i{transform:translateY(-2px) rotate(45deg)}
    #wMap .lg .all{display:flex;gap:6px;margin:2px 0 4px} #wMap .lg .all button{flex:1;text-align:center;padding:6px 8px;border:1px solid var(--gce);background:var(--gc);font-weight:700;font-size:13px}
    #wMap .lg button:hover{background:var(--gch)}
    #wMap .lg .qh{display:block;width:100%;padding:5px 6px 3px;margin-top:5px;font:700 11.5px var(--glab,sans-serif);letter-spacing:.09em;text-transform:uppercase;color:var(--gtm)}
    #wMap .lg .fr{display:flex;align-items:center;border-radius:8px} #wMap .lg .fr .sw{flex:1;min-width:0;display:flex;align-items:center;gap:9px;padding:4px 6px} #wMap .lg .fr .sw span{flex:1} #wMap .lg svg{flex:none}
    #wMap .lg .fr em{font-style:normal;color:var(--gtm);font-variant-numeric:tabular-nums}
    #wMap .lg .fr .ck{flex:none;width:15px;height:15px;box-sizing:border-box;border:1.5px solid var(--gtm);border-radius:4px;display:grid;place-items:center} #wMap .lg .fr:not(.off) .ck{background:var(--ga);border-color:var(--ga)}
    #wMap .lg .fr:not(.off) .ck::after{content:'';width:4px;height:8px;margin-top:-2px;border:solid var(--gai);border-width:0 2px 2px 0;transform:rotate(45deg)}
    #wMap .lg .fr.off .sw svg,#wMap .lg .fr.off .sw span{opacity:.5}
    #wMap .lg .fr .solo{display:none;padding:4px 7px;font-size:12px;color:var(--ga)} #wMap .lg .fr:hover .solo,#wMap .lg .fr:focus-within .solo{display:block}
    #wMap .lg .key{margin-top:8px;padding:8px 6px 0;border-top:1px solid var(--grule);font:500 12.5px/1.35 var(--glab,sans-serif);color:var(--gtm)} #wMap .lg .key div{display:flex;align-items:center;gap:9px;margin-top:4px}
    #wMap .lg .key .n{flex:none;width:18px;height:18px;border-radius:50%;background:#2a2010;color:#fbf4e2;border:1px solid #f3e7c8;box-sizing:border-box;font:700 11px/16px var(--glab,sans-serif);text-align:center}
    #wMap .nav{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);display:flex;gap:4px;padding:5px;color:var(--gt)}
    #wMap .nav button{display:flex;align-items:center;gap:7px;width:auto;min-width:38px;min-height:38px;justify-content:center;margin:0;padding:4px 11px;border:0;border-radius:9px;background:none;box-shadow:none;color:var(--gt);font:700 14px var(--glab,sans-serif);letter-spacing:0;text-transform:none;white-space:nowrap;cursor:pointer}
    #wMap .nav button:hover{background:var(--gch)} #wMap .nav .z{font-size:22px;line-height:1} #wMap .nav small{font:600 12px var(--glab,sans-serif);color:var(--gtm)} #wMap .nav s{width:1px;background:var(--grule);margin:6px 2px}
    #wMap .x{position:absolute;right:24px;bottom:20px;width:auto;padding:.5rem 1.2rem}
    #wMap .mtip{position:fixed;z-index:3;display:none;gap:12px;align-items:flex-start;max-width:320px;padding:12px 14px;border-radius:14px;pointer-events:none;color:var(--gt)}
    #wMap .mtip.on{display:flex} #wMap .mtip b{display:block;font:italic 600 21px/1.15 var(--ghead);color:var(--ga)} #wMap .mtip small{display:block;font:700 10.5px var(--glab,sans-serif);letter-spacing:.1em;text-transform:uppercase;color:var(--gtm);margin:2px 0 4px}
    #wMap .mtip p{margin:0 0 6px;font:500 13.5px/1.4 var(--glab,sans-serif)} #wMap .mtip em{display:block;font:700 13px var(--glab,sans-serif);color:var(--gt);font-style:normal} #wMap .mtip .kk{display:block;font:600 11.5px var(--glab,sans-serif);color:var(--gtm);margin-top:3px}
    #wMap .mtip svg{flex:none} #wMap .mtip p.ln{margin:0 0 2px;font:600 12.5px/1.35 var(--glab,sans-serif);color:var(--gt)}
    #wMap .mmenu{position:fixed;z-index:4;display:none;flex-direction:column;gap:6px;width:280px;padding:12px;border-radius:14px;color:var(--gt)}
    #wMap .mmenu.on{display:flex} #wMap .mmenu .mh{display:flex;align-items:center;gap:10px;font:italic 600 21px/1.15 var(--ghead);color:var(--ga);margin-bottom:4px}
    #wMap .mmenu button{text-align:left;padding:8px 12px;border-radius:10px;border:1px solid var(--gce);background:var(--gc);color:var(--gt);font:700 14.5px var(--glab,sans-serif);cursor:pointer;width:100%;margin:0;box-shadow:none;text-transform:none;letter-spacing:0}
    #wMap .mmenu button:hover:not([disabled]){background:var(--gch);border-color:var(--ga)} #wMap .mmenu button small{display:block;font:500 12px var(--glab,sans-serif);opacity:.8;margin-top:2px}
    #wMap .mmenu button[disabled]{opacity:.45;cursor:default} #wMap .mmenu button.lite{background:none;border-style:dashed}
    #wMap .mmenu p{margin:0;font:500 13.5px/1.4 var(--glab,sans-serif)} #wMap .mmenu p.ln{font-size:12.5px;color:var(--gtm)} #wMap .mmenu .al{max-height:190px;overflow:auto;display:flex;flex-direction:column;gap:2px} #wMap .mmenu .al>small{font:700 11px var(--glab,sans-serif);letter-spacing:.09em;text-transform:uppercase;color:var(--gtm);margin:4px 0 2px}
    #wMap .mmenu .al button{flex:none;display:flex;align-items:center;gap:8px;padding:4px 6px;border:0;background:none;font-weight:600;font-size:13.5px}
    #wMap .tip{position:absolute;left:20px;bottom:18px;max-width:250px;padding:8px 12px;font:500 12.5px/1.4 var(--glab,sans-serif);color:var(--gt);pointer-events:none}
    @media (max-width:1240px){#wMap .tip{display:none} #wMap .nav{left:20px;transform:none}}
    @media (max-width:820px){#wMap .nav button span,#wMap .nav small{display:none} #wMap .nav button{padding:4px 8px} #wMap .hd small{display:none} #wMap .hd b{font-size:1.15rem} #wMap .hd{padding:8px 13px} #wMap .x{right:12px} #wMap .nav{left:12px} #wMap .lg{right:12px}}
    #wFade{position:fixed;inset:0;z-index:99;background:#0d0f14;opacity:0;pointer-events:none;transition:opacity .8s;display:flex;align-items:center;justify-content:center;color:#f3e7c8;font:italic 400 1.8rem var(--display,Georgia,serif)}
    #wFade.on{opacity:1}
    #endmsg #btnWorld{font-size:1rem;padding:.5rem 1.2rem}`;
  document.head.appendChild(css);
  const hud = document.createElement('div'); hud.id = 'wHud'; hud.className = 'g3';
  const icons = document.createElement('div'); icons.id = 'wIcons';
  const toast = document.createElement('div'); toast.id = 'wToast'; toast.className = 'g3';
  const card = document.createElement('div'); card.id = 'wCard'; card.innerHTML = '<div class="card"></div>';
  const map = document.createElement('div'); map.id = 'wMap';
  map.innerHTML = '<canvas></canvas><div class="hd"><b>Carte des Pays-Bas</b><small>d\'après Ferraris, 1777 · el que ha vist el 9e</small></div><div class="lg"></div>' +
    '<div class="nav"></div><div class="tip">Arrossega per moure, roda per apropar. Clica un lloc per caminar-hi o anar-hi directament; clic dret treu la fita.</div><button class="btn-main x" type="button">Tancar (M)</button>';
  const fade = document.createElement('div'); fade.id = 'wFade';
  const tipEl = document.createElement('div'); tipEl.className = 'mtip g3'; map.appendChild(tipEl);
  const menuEl = document.createElement('div'); menuEl.className = 'mmenu g3'; map.appendChild(menuEl);
  (document.getElementById('g3') || document.body).appendChild(hud);
  document.body.append(icons, toast, card, map, fade);
  let toastT = 0;
  function say(html, ms = 3600) { if (window.NOTE) return NOTE(html, { ms }); toast.innerHTML = html; toast.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove('on'), ms); }
  const cardOn = () => card.classList.contains('show') || map.classList.contains('show');
  function openCard(html, paper, onClose) {
    const c = card.querySelector('.card'); c.className = 'card' + (paper ? ' paper' : ''); c.innerHTML = html; card.classList.add('show'); card._close = onClose || null;
    paused = true;
  }
  function closeCard() { if (!card.classList.contains('show')) return; card.classList.remove('show'); paused = false; const f = card._close; card._close = null; if (f) f(); }
  card.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) { if (e.target === card) closeCard(); return; }
    const a = b.dataset.a; if (ACT[a]) ACT[a](b.dataset.v); });
  const ACT = {};

  // ---------- the order of the day ----------
  function orderCard(then) {
    const id = active();
    if (!id) { openCard('<small class="k">' + tr('Fi del capítol I') + '</small><h3>' + tr('La campanya del 1794 continua') + '</h3><p>' + tr('El 9e ha passat el Sambre. El capítol II encara no és a punt. Mentrestant, pots recórrer el país com vulguis.') + '</p><div class="row"><button class="btn-main" data-a="close">' + tr('Continuar') + '</button></div>', false, then); return; }
    const m = meta(id), [sig, txt] = ORDERS[id] || ['', ''];
    W.seenOrder = id; const stay = W.stay; W.stay = 0; save();
    // (owner, 19 December 2026: «acceptes una missió d'una altra persona que et parla i no entens què passa») The order
    // comes to the company through Captain Le Jay, the one voice of the orders since the depot: his portrait, his words
    // round the order (the signer's own text quoted, signed below), and a plain box of what to do now.
    const sp = '<img src="' + ((typeof AV === 'object' && AV.lejay) || 'img/av/lp/lejay.webp') + '" alt="" style="float:right;width:96px;height:96px;border-radius:50%;object-fit:cover;object-position:50% 25%;margin:0 0 8px 14px;border:2px solid var(--ge,#c9a45a)">';
    openCard('<small class="k">' + tr('Ordre del dia') + ' · ' + tr(m.d) + '</small><h3>' + tr(m.t) + '</h3>' + sp +
      '<p><b>' + tr('Capità Le Jay') + ':</b> ' + tr(stay ? '«Hem acampat aquí mateix, chasseur, fins que ha arribat l\'ordre nova. Escolteu bé:»' : '«Ha arribat l\'ordre del batalló. Escolteu bé:»') + '</p>' +
      '<blockquote style="margin:6px 0 4px;padding:2px 0 2px 12px;border-left:2px solid var(--ge,#c9a45a);font-style:italic">' + tr(txt) + '</blockquote><p class="sig">' + tr(sig) + '</p>' +
      '<div class="eff"><b>' + tr('Què hem de fer') + '</b><br>' + tr('1. Marxar (W) fins a la guàrdia de {P}: l\'estrella vermella (★) de la brúixola i del mapa (M).').replace('{P}', tr(m.p)) +
      '<br>' + tr('2. Davant de la guàrdia, fer Halte (Espai) i prémer E per començar la missió.') +
      (stay ? '<br>' + tr('Si el camí és llarg: al mapa (M), clica l\'ordre i tria «Anar-hi directament».') : '') + '</div>' +
      '<div class="row"><button class="btn-main" data-a="close">' + tr('A les ordres') + '</button></div>', true, then);
    SFX.chime && SFX.chime();
  }
  ACT.close = () => closeCard();

  // ---------- a mission place ----------
  function missionCard(id) {
    const m = meta(id), S = W.stats, again = done(id);
    const eff = [];
    if (!feat('stats')) { /* the company's state is still asleep: it does not tell in the mission yet */ }
    else if (S.fat > 60) eff.push(tr('La companyia arriba cansada: marxarà i carregarà més a poc a poc.'));
    else if (S.fat < 20) eff.push(tr('Els homes arriben descansats.'));
    if (feat('stats') && S.sab < 25) eff.push(tr('Les sabates estan rebentades: els homes es cansen abans.'));
    if (feat('stats') && S.mor >= 75) eff.push(tr('La moral és alta: les files aguanten millor.'));
    else if (feat('stats') && S.mor < 35) eff.push(tr('La moral és baixa: les files es desordenen més.'));
    if (feat('stats') && S.ped < 6) eff.push(tr('Queden poques pedres de foguer: la cantinera en ven.'));
    openCard('<small class="k">' + tr('Missió') + ' ' + m.n + ' · ' + tr(m.d) + ' · ' + tr(m.h || '') + '</small><h3>' + tr(m.t) + '</h3>' +
      '<p>' + tr((CAMP_BY_ID[id] && CAMP_BY_ID[id].desc) || '') + '</p>' + (eff.length ? '<div class="eff">' + eff.join('<br>') + '</div>' : '') +
      '<div class="row"><button class="btn-sec" data-a="close">' + tr('Encara no') + '</button><button class="btn-main" data-a="go" data-v="' + id + '">' + tr(again ? 'Tornar a jugar' : 'Començar la missió') + ' ▸</button></div>');
  }
  ACT.go = id => {
    closeCard(); savePos();
    W.from = { mission: id, prev: done(id) ? CAMP_PROG[id].at : null }; save();
    startLevel(id);
  };

  // ---------- the cantinière ----------
  const WARES = [
    ['pa', 'Pa de munició (2 racions)', 3, S => { S.pa = Math.min(12, S.pa + 2); }],
    ['ai', 'Aiguardent per a la companyia', 4, S => { S.mor = Math.min(100, S.mor + 8); }],
    ['ta', 'Tabac', 2, S => { S.mor = Math.min(100, S.mor + 3); }],
    ['sa', 'Sabates noves per a tothom', 12, S => { S.sab = 100; }],
    ['pe', 'Pedres de foguer (10)', 2, S => { S.ped += 10; }]
  ];
  function shopCard() {
    const S = W.stats;
    openCard('<small class="k">' + tr('La cantinera') + '</small><h3>' + tr('La Mère Rigaud') + '</h3><p>' + tr('«Pa tou, aiguardent de Lille, sabates de Namur! Pagueu en sous, chasseurs. Assignats també, però al doble.»') + '</p>' +
      '<div class="shop">' + WARES.map(([k, n, p]) => '<span>' + tr(n) + '</span><em>' + p + (p === 1 ? ' sou</em>' : ' sous</em>') + '<button class="btn-sec" data-a="buy" data-v="' + k + '"' + (S.sous < p ? ' disabled' : '') + '>' + tr('Comprar') + '</button>').join('') +
      (W.buttons ? '<span>' + tr('Vendre els botons de l\'enemic') + ' (' + W.buttons + ')</span><em>+' + W.buttons * 2 + ' sous</em><button class="btn-sec" data-a="sell">' + tr('Vendre') + '</button>' : '') + '</div>' +
      '<div class="eff">' + tr('A la bossa') + ': <b>' + S.sous + (S.sous === 1 ? ' sou</b>' : ' sous</b>') + ' · ' + tr('pa') + ' ' + S.pa + ' · ' + tr('pedres') + ' ' + S.ped + '</div><div class="row"><button class="btn-main" data-a="close">' + tr('Adéu, Mère Rigaud') + '</button></div>');
  }
  ACT.buy = k => { const w = WARES.find(q => q[0] === k); if (!w || !buy({ id: w[0], name: w[1], price: w[2], fx: w[3], shop: 'cantiniere' })) return; SFX.click && SFX.click(); shopCard(); };

  // ---------- every purchase (the cantinière, the shops of the towns: shops.js) ----------
  // One door for the company's money, so that the per-man inventory can later send each thing to the men who need it.
  // item: { id, name, price, fx, shop, town }; fx is either a function of the stats (the cantinière's wares) or the
  // amounts to add to them ({ sab: 35, mor: 2 }), kept within their bounds. Returns false when the purse is too light.
  const CAPS = { fat: [0, 100], mor: [0, 100], pa: [0, 12], sab: [0, 100], ped: [0, 60] };
  function buy(item) {
    const S = W.stats, p = Math.max(0, Math.round(item.price || 0));
    if (S.sous < p) return false;
    S.sous -= p;
    if (typeof item.fx === 'function') item.fx(S);
    else for (const k in item.fx || {}) { const c = CAPS[k]; S[k] = c ? clamp(S[k] + item.fx[k], c[0], c[1]) : S[k] + item.fx[k]; }
    save(); return true;
  }

  // ---------- other things at hand (people.js: the country people; shops.js: the shops of the towns) ----------
  // A spot provider: { near(t) -> { x, y, d, ... } | null, act(o), hint(o), icons(t) -> [[x, y, height, char, label, cls]],
  // marks() -> minimap marks, compass(t) -> compass marks, map(ico, seenAt) draws on the map (M): info.cat is the filter of the mark, MCAT }.
  const SPOTS = [];
  // the providers whose feature is awake (a provider may name its feature: P.feat; it may also name the moment its
  // feature awakens: P.wake(head) -> { names, ... } | null, asked while it sleeps)
  const live = () => SPOTS.filter(P => !P.feat || feat(P.feat));
  ACT.sell = () => { W.stats.sous += W.buttons * 2; W.buttons = 0; save(); shopCard(); };

  // ---------- the awakenings: who introduces each feature, in the talk box (journal.js), and the notice after ----------
  // A request (WORLD.wake(names, ctx)) waits until nothing else is on the screen (no card, talk, chapter, book or
  // viewpoint) and at least GAP seconds after the last one, so that the features come one at a time. The names are
  // marked awake when the talk opens; the notice names the new keys and buttons when it closes.
  const WHO = {
    b: () => window.DLG ? DLG.BIBERON : { name: 'Biberon', role: 'chasseur del 9e', img: 'img/av/lp/biberon.webp' },
    l: () => ({ name: 'Lefon', role: 'chasseur del 9e', img: 'img/av/lp/lefon.webp' }),
    s: () => ({ name: 'Louis Barrière', role: 'sergent-major', img: 'img/av/lp/louis.webp' }),
    c: () => ({ name: 'La Mère Rigaud', role: 'cantinera del batalló', svg: window.JOURNAL ? JOURNAL.portrait('keeper', true, 2) : '' })
  };
  // the notice: [drawn kind (icons.js) or journal.js icon, label, where]
  const FEAT_UI = {
    camp: [['camp', 'Acampar', 'K']], cantiniere: [['cantiniere', 'La cantinera', 'als camps: Halte i E']],
    shops: [['cobbler', 'Botigues', 'a les viles: Halte i E']], stores: [['stores', 'Magatzem', 'I']],
    errands: [['errand', 'Encàrrecs', 'qui porta ❗: Halte i E · al diari (L)']], items: [['pickup', 'Coses pel camí', 'al magatzem (I)']],
    views: [['mill', 'Miradors', 'Halte i E']], travel: [['waypoint', 'Anar-hi directament', 'al mapa (M)']],
    hunting: [['hunt', 'Caça', 'Halte i E']], company: [['company', 'Companyia', 'P']], stats: [['order', 'Estat de la companyia', 'a dalt, a l\'esquerra']],
    letters: [['finds', 'Troballes', 'O'], ['letter', 'Cartes dels homes', 'pel camí']]
  };
  // the words: a list of [speaker, text, what to point at (selectors, ringed in red while the line is read: journal.js)];
  // a key is written [K] and shown in gold; ctx gives what was met (a town, a shop, a giver, a beast)
  const INTRO = {
    camp: (x, names) => {
      const h = ((W.hour % 24) + 24) % 24, late = h >= 17 || h < 5, L = [];
      L.push(['b', late ? 'Es fa tard, i els homes porten moltes hores caminant. Podríem aturar-nos aquí i acampar.' : 'Els homes estan cansats. Podríem aturar-nos aquí i acampar.']);
      L.push(['bs', 'Fes Halte i prem [K]: plantarem les tendes, farem foc i dormirem fins a l\'alba. Si som dins d\'una vila, dormim sota teulada.', ['#wMenu [data-m="camp"]']]);
      if (names.includes('cantiniere')) L.push(['c', 'On va el batalló, hi vaig jo, chasseurs! Tinc parada a cada camp de l\'exèrcit: pa, aiguardent, tabac, sabates i pedres de foguer. I si recolliu botons de l\'enemic, us els compro.']);
      return L;
    },
    cantiniere: () => [['c', 'Chasseurs del 9e! Sóc la Mère Rigaud, la cantinera. Em trobareu a cada camp de l\'exèrcit, amb pa, aiguardent, tabac, sabates i pedres de foguer.'],
      ['b', 'Li paguem en sous. Els assignats només ens els compta a la meitat.']],
    shops: x => [['ba', () => (x.town ? tr(x.town) + '! ' : '') + tr('Les viles de mercat tenen botigues: sabater, forner, sastre, armer, taverna i cirurgià. Les coneixeràs pel rètol.')],
      ...(x.keeper ? [['k', x.hi || 'Passeu, soldats, passeu! Aquí trobareu el que us cal, i a bon preu, amb la guerra com va.']] : []),
      ['b', 'El que comprem a les botigues va al magatzem de la companyia, [I].', ['#wMenu [data-m="stores"]']]],
    errands: x => [['p', x.mil ? 'Chasseurs, un moment! Tinc una feina del servei per a vosaltres.' : 'Soldats! Soldats, un moment, per l\'amor de Déu…'],
      ['b', 'Ens volen demanar un favor. Pel camí sempre hi ha algú que necessita un cop de mà.'],
      ['ba', 'No són ordres: només els fem si volem. La gent ens ho paga amb pa o amb sous, i als homes els puja la moral. Els que acceptem queden al diari, [L].', ['#wMenu [data-m="diary"]']]],
    items: () => [['l', 'Ei, mira allà, a la vora del camí! Algú hi ha perdut alguna cosa.'],
      ['b', 'Si hi passem a tocar, els homes ho recullen sense aturar-se: bolets, ous, llenya o el que algú hagi perdut.'],
      ['bs', 'Tot va a les motxilles i al magatzem de la companyia, [I]. El que no ens calgui, ho podem vendre a les botigues.', ['#wMenu [data-m="stores"]']]],
    views: x => [['ba', x.what === 'church' ? 'Veus aquell campanar? Des de dalt es veu tot el voltant. Fes Halte al peu i prem [E] per pujar-hi.' : 'Veus aquell molí? Des de dalt es veu tot el voltant. Fes Halte al peu i prem [E] per pujar-hi.', ['#wMenu [data-m="act"]']],
      ['b', 'Tot el que veiem des de dalt queda al mapa, [M]. I als llocs que ja hem vist, hi podem anar directament: les hores passen igual, però no cal fer tot el camí a peu.', ['#wMenu [data-m="map"]']]],
    hunting: x => [['l', () => tr('Mira, caça!') + (x.beast ? ' ' + tr(x.beast) + '.' : '') + ' ' + tr('Hi vaig amb un company? Aquesta nit tindríem carn a l\'olla.')],
      ['b', 'En Lefon ha caçat tota la vida. Fes Halte i prem [E]: s\'hi acosta amb un company i l\'abat d\'un sol tret.', ['#wMenu [data-m="act"]']],
      ['b', 'La carn, les pells i les plomes van al magatzem, i amb les pells el sastre i el sabater fan roba i sabates. Però prop dels pobles, compte: a la gent no li agraden els trets.']],
    company: () => [['s', 'Després d\'un combat, passo revista. Som vint homes, i de cadascun vull saber com té les sabates, la pedra i les ferides.'],
      ['s', 'Qui està cansat, qui va mal calçat, qui ha d\'anar al cirurgià: tot ho apunto a la llista de la companyia, [P].', ['#wMenu [data-m="company"]']],
      ['bs', 'Els homes escriuen a casa, i de vegades perden les cartes pel camí. Als camps de batalla també hi queden coses de l\'enemic. Tot el que trobem, ho guardem a les Troballes, [O].', ['#wMenu [data-m="finds"]']],
      ['b', 'I compte, que l\'estat de la companyia es nota a les missions. Uns homes descansats i ben calçats aguanten més.', ['#wHud']]]
  };
  const INTRO_OF = n => n.includes('company') ? 'company' : n.includes('camp') ? 'camp' : n[0];
  const WAKEQ = [], GAP = 60;
  let wakeT = GAP, waking = null;
  function wake(names, ctx) {
    names = [].concat(names).filter(n => !feat(n) && !WAKEQ.some(q => q.names.includes(n)) && !(waking && waking.names.includes(n)));
    if (!names.length) return false;
    WAKEQ.push({ names, ctx: ctx || {}, at: D() && ST() && ST().trail ? head().slice() : null });
    return true;
  }
  // what is announced for something seen on the road, not for the hour or the campaign: said only while it is still near
  const NEARBY = ['views', 'cantiniere', 'shops', 'errands', 'items', 'hunting'];
  const wakeDue = () => WAKEQ.length > 0 && !waking && feat('road') && !firstOn() && wakeT >= (WAKEQ[0].ctx.soon ? 3 : GAP);
  function wakeStale(q) { const t = head(); return !!q.at && NEARBY.includes(q.names[0]) && Math.hypot(q.at[0] - t[0], q.at[1] - t[1]) > 60; }
  // (owner, 23 December 2026: «el Biberon està parlant i de cop para perquè en Lefon ha trobat alguna cosa a terra») one
  // voice at a time: an announcement waits for Biberon, who ends his sentence first (podcast.js asks WORLD.waiting())
  const wakeFree = () => inWorld() && !firstOn() && !(window.PODCAST && PODCAST.speaking()) && !paused && !cardOn() && !VISTA.on && !(window.DLG && DLG.on()) && !(window.JOURNAL && JOURNAL.isOpen && JOURNAL.isOpen()) &&
    !(IL().chapOn && IL().chapOn()) && !(window.BIVOUAC && BIVOUAC.active());
  function runWake(q, then) {
    waking = q; wakeT = 0;
    for (const n of q.names) W.awake[n] = true;
    save(); hud._h = ''; if (window.JOURNAL && JOURNAL.menuSync) JOURNAL.menuSync(true);
    const L = (INTRO[INTRO_OF(q.names)] || (() => []))(q.ctx, q.names), x = q.ctx;
    const end = () => { waking = null; wakeT = 0; if (window.JOURNAL && JOURNAL.wakeNote) JOURNAL.wakeNote(q.names.flatMap(n => FEAT_UI[n] || [])); if (then) then(); };
    if (!L.length || !window.DLG || q.ctx.silent) { end(); return; }
    // (owner, 19 December 2026) Biberon tells the history, on the road and in his own voice (podcast.js); what the
    // player must know to play, Captain Le Jay says it: the lines written for Biberon here are spoken by Le Jay
    const POSE = { b: 'serios', bs: 'aprova', ba: 'assenyala' };
    const who = { b: WHO.b(), l: WHO.l(), s: WHO.s(), c: WHO.c() };
    if (x.who) who.p = x.who;
    if (x.keeper) who.k = x.keeper;
    const bimg = p => ({ name: 'Le Jay', role: tr('capità de la companyia'), img: (typeof AV === 'object' && AV[p]) || 'img/av/lp/lejay.webp' });
    const nodes = {};
    L.splice(0, L.length, ...L.filter(([k]) => POSE[k] || who[k]));
    L.forEach(([k, t, hl], i) => { const kk = POSE[k] ? 'b' + i : k; if (POSE[k]) who[kk] = bimg(POSE[k]); nodes['w' + i] = { who: kk, t, hl, go: i < L.length - 1 ? 'w' + (i + 1) : 'end' }; });
    DLG.run({ who, start: 'w0', nodes, done: end });
  }
  function wakeTick(dt) {
    if (firstOn()) { wakeT = 0; return; }                                  // after the first day the road is quiet for a while
    wakeT += dt;
    while (WAKEQ.length && wakeStale(WAKEQ[0])) WAKEQ.shift();                 // passed by meanwhile: it will be told at the next one
    if (!wakeDue() || !wakeFree()) return;
    const q = WAKEQ[0];
    WAKEQ.shift();
    q.names = q.names.filter(n => !feat(n)); if (!q.names.length) return;
    runWake(q);
  }
  // the moments: the evening or the first weariness (the camp and the cantinière), a camp of the army (the cantinière),
  // a viewpoint near (the viewpoints and the quick journey), and what the providers ask for (a shop, an errand, a thing
  // by the road, game); after the first victory, the company, its state and the finds (back()).
  let trigT = 0;
  function triggers(dt, h) {
    trigT += dt; if (trigT < 0.5) return; trigT = 0;
    if (!feat('road') || firstOn()) return;
    const hr = ((W.hour % 24) + 24) % 24, S = W.stats;
    if (!feat('camp') && (hr >= 18 || hr < 5 || S.fat > 55)) wake(['camp', 'cantiniere']);
    if (!feat('cantiniere') && things().shops.some(s => Math.hypot(s.x - h[0], s.y - h[1]) < 70)) wake(['cantiniere']);
    if (!feat('views')) { const v = things().views.find(v => Math.hypot(v.x - h[0], v.y - h[1]) < 60); if (v) wake(['views', 'travel'], { what: v.what }); }
    for (const P of SPOTS) if (P.feat && P.wake && !feat(P.feat)) { const r = P.wake(h); if (r) wake(r.names || [P.feat], r); }
  }

  // ---------- the company ----------
  function companyCard() {
    const M = men(), S = W.stats;
    if (window.COMPANY) {                                                     // phase 4: the company screen of the men (company.js), with the honours and the finds
      const nh = Object.keys(W.found).filter(k => W.found[k]).length, nl = Object.keys(W.items).filter(k => k[0] === 'L').length, nv = Object.keys(W.views).length;
      COMPANY.open('<div class="eff">' + tr('Honors del fanió') + ':</div><div class="hon">' + (W.honours.length ? W.honours.map(h => '<span>' + tr(h) + '</span>').join('') : '<em>' + tr('Cap encara. Cada victòria s\'hi brodarà.') + '</em>') + '</div>' +
        '<div class="eff">' + tr('Històries d\'en Biberon') + ': ' + nh + ' · ' + tr('cartes') + ': ' + nl + ' / ' + LETTERS.length + ' · ' + tr('miradors') + ': ' + nv + ' / ' + things().views.length +
        ' · ' + tr('trofeus') + ': ' + Object.keys(W.trophies).length + ' / 10</div>');
      return;
    }
    const rows = M.map(m => '<tr><td>' + m.n + (m.v >= 6 ? ' <b title="' + tr('dos galons') + '">❮❮</b>' : m.v >= 3 ? ' <b title="' + tr('un galó') + '">❮</b>' : '') + '</td><td class="r">' +
      (m.w > W.day ? tr('ferit, a l\'hospital') + ' (' + (m.w - W.day) + ' ' + tr('dies') + ')' : m.v + ' ' + tr('accions')) + '</td></tr>').join('');
    const nh = Object.keys(W.found).filter(k => W.found[k]).length, nl = Object.keys(W.items).filter(k => k[0] === 'L').length, nv = Object.keys(W.views).length;
    openCard('<small class="k">' + tr('La companyia') + ' · ' + tr('dia') + ' ' + (W.day + 1) + '</small><h3>' + tr('La companyia del capità Le Jay') + '</h3>' +
      '<div class="eff">' + tr('Honors del fanió') + ':</div><div class="hon">' + (W.honours.length ? W.honours.map(h => '<span>' + tr(h) + '</span>').join('') : '<em>' + tr('Cap encara. Cada victòria s\'hi brodarà.') + '</em>') + '</div>' +
      '<table>' + rows + '</table>' +
      '<div class="eff" style="margin-top:.8rem">' + tr('Històries d\'en Biberon') + ': ' + nh + ' · ' + tr('cartes') + ': ' + nl + ' / ' + LETTERS.length + ' · ' + tr('miradors') + ': ' + nv + ' / ' + things().views.length +
      ' · ' + tr('trofeus') + ': ' + Object.keys(W.trophies).length + ' / 10 · ' + S.sous + (S.sous === 1 ? ' sou</div>' : ' sous</div>') +
      '<div class="row"><button class="btn-main" data-a="close">' + tr('Tancar') + ' (P)</button></div>');
  }

  // ---------- the HUD ----------
  const BARS = [['fat', 'Fatiga', '#d0743c', 100], ['mor', 'Moral', '#5c9a4b', 100], ['pa', 'Pa', '#c9a227', 12], ['sab', 'Sabates', '#8a6a48', 100], ['ped', 'Pedres', '#8b8f96', 40]];
  function hudSync() {
    const S = W.stats, h = ((W.hour % 24) + 24) % 24, id = active(), m = id ? meta(id) : null, b = id ? blockOf(id) : null;
    const t = ST().trail ? ST().trail.pts[ST().trail.pts.length - 1] : [0, 0], p = id ? postOf(id) : null;
    const html = '<div class="dt">' + tr(b ? b.date : '1794') + '</div><div class="hr">' + String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor((h % 1) * 60)).padStart(2, '0') + ' · ' + tr(D().blocks.find(q => q.box[0] <= t[0] && q.box[2] >= t[0] && q.box[1] <= t[1] && q.box[3] >= t[1])?.region || 'Flandes i les Ardenes') + '</div>' +
      (m ? '<div class="ord">★ <b>' + tr(m.p) + '</b> · ' + tr(m.t) + (p ? ' · ' + Math.round(Math.hypot(p.x - t[0], p.y - t[1]) / 10) * 10 + ' m' : '') + '</div>' : '') +
      (!feat('stats') ? '' : '<div class="st">' + BARS.map(([k, l, c, mx]) => '<span>' + tr(l) + '</span><span class="bar"><i style="width:' + clamp(S[k] / mx * 100, 0, 100).toFixed(0) + '%;background:' + c + '"></i></span><em>' + Math.round(S[k]) + '</em>').join('') +
      '<span>' + tr('Sous') + '</span><span></span><em>' + S.sous + '</em></div>');   // the keys: journal.js's menu on the right
    if (hud._h !== html) { hud._h = html; hud.innerHTML = html; }
    goalSync(id, m, p, t);
  }
  // the objective (owner, 19 December 2026: «sempre una línia que digui què he de fer ara»): the Objectives panel says
  // what to do next, in plain words, instead of the general line of the walk
  function goalSync(id, m, p, t) {
    const el = document.getElementById('goalText'); if (!el) return;
    let g;
    const fg = firstOn() && FIRST.goal();
    if (fg) g = tr(fg);
    else if (window.BIVOUAC && BIVOUAC.active()) g = tr('Acampats. E: feines del camp. W: aixecar el camp i marxar.');
    else if (!id || !m) g = tr('Recorre el país com vulguis.');
    else if (p && Math.hypot(p.x - t[0], p.y - t[1]) < 30) g = tr('Ja hi som: fes Halte (Espai) davant de la guàrdia i prem E per començar la missió.');
    else g = tr('Marxa (W) fins a la guàrdia de {P} (★ a la brúixola), a {D} m.').replace('{P}', tr(m.p)).replace('{D}', p ? Math.round(Math.hypot(p.x - t[0], p.y - t[1]) / 10) * 10 : '?');
    if (el.textContent !== g) el.textContent = g;
  }
  function hudPlace() {                                                     // just below the unit's card, as wide
    const u = document.getElementById('ucard'), ur = u && getComputedStyle(u).display !== 'none' ? u.getBoundingClientRect() : null;   // fixed: no offsetParent
    if (ur && ur.height) { const t = Math.round(ur.bottom + 10) + 'px'; if (hud.style.top !== t) { hud.style.top = t; hud.style.left = Math.round(ur.left) + 'px'; hud.style.width = Math.round(ur.width) + 'px'; } }
  }

  // ---------- the world's tick ----------
  let saveT = 0, sayT = -99, near = null, lockSaid = {}, tiredSaid = false, hungrySaid = false;
  function head() { const T = ST().trail; return T ? T.pts[T.pts.length - 1] : [0, 0]; }
  function savePos() { const T = ST().trail; if (!T || T.pts.length < 2) return; const n = T.pts.length, a = T.pts[Math.max(0, n - 12)], b = T.pts[n - 1]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 1) W.pos = [a.slice(), b.slice()]; save(); }
  function nearest(t) {
    // what is near the head: the mission places, the viewpoints and the cantinières
    let best = null;
    const consider = (o, r) => { const d = Math.hypot(o.x - t[0], o.y - t[1]); if (d < r && (!best || d < best.d)) best = Object.assign({ d }, o); };
    for (const p of D().posts) consider({ k: 'post', x: p.x, y: p.y, id: p.mission }, 22);
    if (feat('views')) for (const v of things().views) consider(v, 16);
    if (feat('cantiniere')) for (const s of things().shops) consider(s, 24);
    for (const P of live()) { const o = P.near && P.near(t); if (o && (!best || o.d < best.d)) best = Object.assign({ prov: P }, o); }
    return best;
  }
  function tick(dt, h) {
    const S = W.stats, c = ST().col, moving = c && c.mode !== 'halt' && c.v > 0, n = ST().fast && moving ? 3 : 1, rest = ST().rest;
    // the clock and the state
    const dh = dt * n / 90; W.hour += dh; W.hungerT += dh;
    if (W.hour >= 24) { W.hour -= 24; W.day++; }
    if (W.hungerT >= 10) { W.hungerT = 0; if (S.pa > 0) S.pa--; }
    if (moving) { S.fat += dt * n * (c.mode === 'closed' ? 0.05 : 0.035) * ({ accelerat: 1.6, carrega: 2.5 }[c.pace] || 1) * (S.sab < 15 ? 1.5 : 1); S.sab -= dt * n * 0.012; }   // the faster paces tire the men more
    else S.fat -= dt * (rest ? 0.3 : 0.05);
    if (IL().songOn()) S.mor += dt * 0.03;
    if (S.pa <= 0) S.mor -= dt * 0.02;
    if (S.fat > 80) S.mor -= dt * 0.01;
    S.fat = clamp(S.fat, 0, 100); S.sab = clamp(S.sab, 0, 100); S.mor = clamp(S.mor, 0, 100);
    if (window.COMPANY) COMPANY.tick(dt);                                      // phase 4: the men share out these changes (company.js)
    if (S.fat > 85 && ST().fast) { ST().fast = false; }
    if (S.fat > 85 && !tiredSaid) { tiredSaid = true; bsay('biberon', 'Els homes no poden més. Hem de descansar.', 7000, 'Fes <b>Halte</b> (Espai) i <b>Repos</b> (R), o acampa (K).'); }
    if (S.fat < 60) tiredSaid = false;
    if (S.pa <= 0 && !hungrySaid) { hungrySaid = true; IL().sayNow('biberon', feat('cantiniere') || feat('shops') ? 'S\'ha acabat el pa. La cantinera i els forners en venen. Si no en comprem, la moral baixarà.' : 'S\'ha acabat el pa. Els homes aguantaran, però la moral baixarà.', 7000); }
    if (S.pa > 0) hungrySaid = false;
    // the fog, the found histories
    reveal(h[0], h[1], 70);
    // the things picked up on the way (letters, assignats, trophies)
    const T = things();
    if (feat('letters')) for (const L of T.letters) if (letterThere(L) && Math.hypot(L.x - h[0], L.y - h[1]) < 6) { W.items[L.id] = 1; letterCard(L); save(); return; }
    if (feat('items')) for (const A of T.money) if (!W.items[A.id] && Math.hypot(A.x - h[0], A.y - h[1]) < 6) { W.items[A.id] = 1; S.sous += A.v; SFX.ding && SFX.ding(); say('✦ ' + tr('Assignats trobats al camí') + ': <b>+' + A.v + (A.v === 1 ? ' sou</b>' : ' sous</b>')); save(); }
    if (feat('letters')) for (const id of CH1) if (done(id) && !W.trophies[id]) { const q = trophyPos(id); if (q && Math.hypot(q.x - h[0], q.y - h[1]) < 7) { W.trophies[id] = 1; W.buttons++; SFX.ding && SFX.ding(); say('✦ ' + tr('Trofeu') + ': <b>' + tr(TROPHIES[id]) + '</b>', 5000); save(); } }
    // the places near the head
    near = nearest(h);
    const halted = c && c.mode === 'halt' && c.v === 0;
    if (near && near.k === 'post') {
      const id = near.id, act = id === active();
      if (!act && !done(id) && !lockSaid[id]) {
        lockSaid[id] = true; const m = meta(id), a = active(), am = a ? meta(a) : null;
        bsay('biberon_assenyala', tr('Aquí encara no hi tenim res a fer.') + (am ? ' ' + tr('Les ordres ens porten a') + ' ' + tr(am.p) + '.' : ''), 7000, tr(m.p) + ': ' + tr('missió') + ' ' + m.n + ' ' + tr('del capítol I') + '.');
      }
      if (act && halted && near.d < 14 && !W._asked) { W._asked = true; missionCard(id); }
    }
    if (!near || near.k !== 'post') { W._asked = false; for (const k in lockSaid) if (!(near && near.id === k)) delete lockSaid[k]; }
    // night
    const hr = W.hour % 24;
    // (phase 4: not while the bivouac stands, bivouac.js)
    if (feat('camp') && !firstOn() && (hr > 21.5 || hr < 5) && ST().t - sayT > 120 && !(window.BIVOUAC && BIVOUAC.active()) && !(window.PODCAST && PODCAST.speaking())) { sayT = ST().t; bsay('biberon', 'Ja és fosc. Si acampem, els homes descansaran fins a l\'alba.', 7000, 'Per acampar: <b>Halte</b> (Espai) i K.'); }
    triggers(dt, h); wakeTick(dt);
    saveT += dt; if (saveT > 5) { saveT = 0; savePos(); }
    hudSync();
  }
  function letterCard(L) {
    const [man, to, txt] = LETTERS[L.i];
    SFX.chime && SFX.chime();
    openCard('<small class="k">' + tr('Una carta trobada al camí') + ' · ' + (Object.keys(W.items).filter(k => k[0] === 'L').length) + ' / ' + LETTERS.length + '</small><h3>' + tr(to) + '</h3><p>' + tr(txt) + '</p><p class="sig">' + MEN[man] + '</p>' +
      '<div class="eff">' + tr('La tornaràs a qui l\'ha escrita. La moral de la companyia puja.') + '</div><div class="row"><button class="btn-main" data-a="close">' + tr('Desar-la') + '</button></div>', true);
    W.stats.mor = Math.min(100, W.stats.mor + 4);
  }

  // ---------- E: the thing at hand; K: camp ----------
  // the thing that was clicked: on arrival, the action is that thing's, not that of whatever is nearest the head (owner,
  // 4 December 2026: a click on a villager by the tavern opened the tavern, a click on the baker opened a villager's talk).
  // Valid for a few seconds, while the column halts.
  let ACT_AT = null;
  function act() {
    if (ACT_AT && performance.now() - ACT_AT.t < 12000) { const o = nearest([ACT_AT.x, ACT_AT.y]); if (o) near = o; } else ACT_AT = null;
    const c = ST().col, halted = c && c.mode === 'halt' && c.v === 0;
    if (window.BIVOUAC && BIVOUAC.active() && (!near || near.k !== 'shop')) { ACT_AT = null; campCard(); return; }   // at the bivouac, E is the camp's work
    if (!near && ACT_AT) { ACT_AT = null; return; }                           // walked to a thing by the road: the men picked it up on the way
    if (!near) { bsay('biberon', 'Aquí no hi ha res a fer.', 5000, 'Prem E davant d\'una guàrdia, un molí, un campanar, la cantinera, una botiga o algú amb qui parlar.'); return; }
    if (!halted) { haltThen(act); return; }                                   // the column halts by itself (owner, 4 December 2026)
    ACT_AT = null;
    if (near.k === 'post') { const id = near.id; if (id === active() || done(id)) missionCard(id); else IL().sayNow('biberon', 'Aquí encara no hi tenim res a fer.', 4000); }
    else if (near.k === 'shop') (window.SHOPS && SHOPS.cantiniere ? SHOPS.cantiniere(near) : shopCard());   // the shop window (shops.js)
    else if (near.k === 'view') climb(near);
    else if (near.prov) near.prov.act(near);
  }
  // ---------- the viewpoints: up the mill or the bell tower, and look out (owner, 4 December 2026) ----------
  // «els miradors ara mateix fan un 360 però cap a baix, no dona la sensació d'explorar»: the camera climbs to the top
  // and looks out at the horizon, in the haze of distance; it turns slowly round the country, and as each place within
  // reach comes into the view, its drawn mark and its name rise on the horizon with the distance. The map fills in
  // (twice as far with a spyglass, items.js). Any key or a click comes back down.
  const vistaEl = document.createElement('div'); vistaEl.id = 'wVista'; document.body.appendChild(vistaEl);
  const vcss = document.createElement('style');
  vcss.textContent = `
    #wVista{position:fixed;inset:0;z-index:30;pointer-events:none;display:none;overflow:hidden}
    #wVista.on{display:block}
    #wVista .vt{position:absolute;left:50%;top:max(14%,122px);transform:translateX(-50%);text-align:center;color:#fbf4e2;text-shadow:0 2px 10px rgba(0,0,0,.7);opacity:0;transition:opacity 1.2s}
    #wVista.on .vt{opacity:1} #wVista .vt b{display:block;font:italic 600 44px/1.05 var(--ghead,Georgia,serif)} #wVista .vt small{font:700 12px var(--glab,sans-serif);letter-spacing:.2em;text-transform:uppercase;opacity:.85}
    #wVista .lb{position:absolute;left:0;top:0;display:flex;flex-direction:column;align-items:center;gap:4px;transition:opacity .6s;white-space:nowrap}
    #wVista .lb .st{width:1px;height:var(--h,40px);background:linear-gradient(rgba(251,244,226,.85),rgba(251,244,226,0))}
    #wVista .lb b{font:italic 600 19px var(--ghead,Georgia,serif);color:#fbf4e2;text-shadow:0 1px 6px rgba(0,0,0,.85)} #wVista .lb small{font:700 11px var(--glab,sans-serif);color:#f3e7c8;letter-spacing:.06em;text-shadow:0 1px 4px #000}
    #wVista .lb.new b{color:#ffd77a}
    #wVista .vb{position:absolute;left:50%;bottom:34px;transform:translateX(-50%);padding:9px 18px;border-radius:12px;font:600 14px var(--glab,sans-serif);color:var(--ga,#fbf4e2)}
    #wVista::before{content:'';position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 55%,rgba(0,0,0,.45))}`;
  document.head.appendChild(vcss);
  const VISTA = window.V3D_VISTA = { on: false, cam: null };
  let vistaEnd = null;
  function climb(v) {
    if (VISTA.on) return;
    const first = !W.views[v.id], far = window.ITEMS && ITEMS.count('spyglass') ? 2 : 1;
    W.views[v.id] = 1; W.stats.mor = Math.min(100, W.stats.mor + (first ? 2 : 0)); save();
    SFX.chime && SFX.chime();
    const d = D(), K = window.V3D_KIT, R = 280 * far, ph = v.what === 'mill' ? 13 : 21;
    // what can be seen from the top: the towns, the viewpoints, the posts, the shops' towns, the stories already known
    const seen0 = {}; const L = [];
    const addL = (x, y, name, kind, o) => { const dd = Math.hypot(x - v.x, y - v.y); if (dd > 35 && dd < R * 1.9) L.push({ x, y, name, kind, o, d: dd, a: Math.atan2(y - v.y, x - v.x), was: seenAt(x, y) }); };
    for (const p of d.places) if (p.k === 'town') addL(p.x, p.y, tr(p.name), 'town');
    for (const w of things().views) if (w.id !== v.id && w.what === 'mill') addL(w.x, w.y, tr(w.name), 'mill', W.views[w.id] ? undefined : { q: true });
    for (const p of d.posts) { const m = meta(p.mission); addL(p.x, p.y, tr(m.p), ...postMark(p.mission, active())); }
    for (const P of live()) if (P.vista) for (const q of P.vista(v)) addL(q.x, q.y, q.name, q.kind, q.o);
    const DUR = 16000, t0 = performance.now(), a0 = L.length ? L.reduce((b, q) => q.d < b.d ? q : b).a - 0.6 : 0;
    VISTA.on = true; paused = true; vistaEl.classList.add('on');
    vistaEl.innerHTML = '<div class="vt"><small>' + tr(v.what === 'mill' ? 'Dalt del molí' : 'Dalt del campanar') + '</small><b>' + esc(tr(v.name)) + '</b></div><div class="lbs"></div><div class="vb g3">' + tr('Prem qualsevol tecla o clica per baixar') + '</div>';
    const lbs = vistaEl.querySelector('.lbs'), shown = {};
    L.forEach((q, i) => { const e = document.createElement('div'); e.className = 'lb' + (q.was ? '' : ' new'); e.style.opacity = 0; e.innerHTML = PICTO.svg(q.kind, 30, q.o) + (q.kind === 'town' ? '' : '<b>' + esc(q.name) + '</b>') + '<small>' + fmtD(q.d) + (q.was ? '' : ' · ' + tr('nou')) + '</small><span class="st"></span>'; lbs.appendChild(e); q.el = e; });
    const V = window.V3D_VIEW, vproj = new K.T3.Vector3();
    let rf = 0, newN = 0;
    const step = now => {
      if (!VISTA.on) return;
      const k = (now - t0) / DUR, a = a0 + k * Math.PI * 2, ex = v.x + Math.cos(a) * 0.5, ez = v.y + Math.sin(a) * 0.5;
      VISTA.cam = { px: ex, pz: ez, ph, ax: v.x + Math.cos(a) * 150, az: v.y + Math.sin(a) * 150, ah: ph * 0.55, fov: 55, fogN: 60, fogF: 520 };
      // the marks: a place rises on the horizon as the turning view reaches it, and the map is drawn there
      const rc = document.getElementById('c3d').getBoundingClientRect();
      for (const q of L) {
        const off = Math.atan2(Math.sin(q.a - a), Math.cos(q.a - a));
        if (Math.abs(off) > 0.62) { q.el.style.opacity = 0; continue; }
        if (!shown[q.name + q.x]) { shown[q.name + q.x] = 1; if (!q.was) newN++; reveal(q.x, q.y, 40); }
        const dd = Math.min(q.d, 140), gx = v.x + Math.cos(q.a) * dd, gz = v.y + Math.sin(q.a) * dd;
        vproj.set(gx, K.hgt(gx, gz) + ph * 0.55, gz).project(V.cam3);
        const sx = rc.left + (vproj.x + 1) / 2 * rc.width, sy = rc.top + (1 - vproj.y) / 2 * rc.height, hh = (q.kind === 'town' ? 64 : 28) + (1 - Math.min(1, q.d / (R * 1.9))) * 70;
        q.el.style.setProperty('--h', hh.toFixed(0) + 'px');
        q.el.style.transform = 'translate(' + sx.toFixed(0) + 'px,' + (sy - hh - 56).toFixed(0) + 'px) translateX(-50%)';
        q.el.style.opacity = (1 - Math.abs(off) / 0.62) * 1.6;
      }
      if (k >= 1) { vistaEnd(); return; }
      rf = requestAnimationFrame(step);
    };
    reveal(v.x, v.y, R);
    rf = requestAnimationFrame(step);
    vistaEnd = () => {
      if (!VISTA.on) return; VISTA.on = false; VISTA.cam = null; cancelAnimationFrame(rf); paused = false; vistaEl.classList.remove('on'); save();
      say(PICTO.svg('mill', 18) + ' <b>' + tr(v.name) + '</b> · ' + (first ? tr('el voltant ja és al mapa (M), i ara hi pots anar directament') : tr('ja hi havíem pujat')) + (newN ? ' · ' + newN + ' ' + tr('llocs nous') : ''), 5500);
    };
  }
  addEventListener('keydown', e => { if (VISTA.on) { e.preventDefault(); e.stopImmediatePropagation(); vistaEnd(); } }, true);
  addEventListener('pointerdown', e => { if (VISTA.on) { e.preventDefault(); e.stopImmediatePropagation(); vistaEnd(); } }, true);
  // ---------- the camp as the company's workshop (owner, 21 December 2026) ----------
  // «m'agradaria que el campament actués com a centre neuràlgic des de on es poguessin fer coses que altrament necessites
  // llocs específics per fer, tipus arreglar sabates»: at the bivouac (E), the men do with their own hands, from the
  // company's store and at no cost in sous, what the town's trades do better: each work once a camp, and a mend by the
  // men is smaller than the tradesman's (COMPANY.mendAll keeps every piece under its MENDTO, as the shops' mends do).
  const CAMP_WORK = [
    { k: 'sab', n: 'Adobar les sabates i les motxilles', d: 'Els homes posen soles i cusen les corretges amb el cuir del magatzem.', need: [['leather', 1]], go: () => COMPANY.mendAll(['sh', 'mx'], 25) },
    { k: 'cus', n: 'Apedaçar la roba', d: 'Cada home cus el que pot de l\'habit, l\'armilla i les calces amb el drap del magatzem.', need: [['bluecloth', 1], ['pelts', 1]], any: true, go: () => COMPANY.mendAll(['sk', 'hb', 'ar', 'ca', 'po', 'ct'], 15) },
    { k: 'mu', n: 'Netejar i revisar els fusells', d: 'Desmuntar el pany, greixar-lo i treure el rovell del canó. Sense armer, però millor que res.', go: () => COMPANY.mendAll(['mu'], 10) },
    { k: 'fl', n: 'Repartir pedres de foguer', d: 'Una pedra nova a qui no en té, de les del magatzem.', ok: () => COMPANY.stock.get('flints') > 0, go: () => COMPANY.act.allFlints() },
    { k: 'sh', n: 'Repartir les sabates de recanvi', d: 'Les sabates noves del magatzem, als qui les porten rebentades.', ok: () => COMPANY.stock.get('shoes') > 0, go: () => COMPANY.act.allShoes() },
    { k: 'pe', n: 'Curar els peus nafrats', d: 'Aigua tèbia, sèu i draps nets: les nafres dels peus es curen a la vora del foc.', ok: () => COMPANY.ill(['peus']) > 0, go: () => COMPANY.treat(['peus']) }
  ];
  const haveOf = w => !w.need ? true : w.any ? w.need.some(([id, n]) => ITEMS.count(id) >= n) : w.need.every(([id, n]) => ITEMS.count(id) >= n);
  function campCard(msg) {
    const B = BIVOUAC.state, done = (B && (B.work = B.work || {})) || {};
    const rows = CAMP_WORK.map(w => { const can = window.COMPANY && window.ITEMS && !done[w.k] && haveOf(w) && (!w.ok || w.ok());
      const need = w.need ? ' <small>(' + w.need.map(([id, n]) => n + ' ' + tr((ITEMS.I[id] || {}).n || id) + ' · ' + ITEMS.count(id)).join(w.any ? ' / ' : ', ') + ')</small>' : '';
      return '<span title="' + esc(tr(w.d)) + '">' + tr(w.n) + need + '</span><em>' + tr(done[w.k] ? 'fet' : '') + '</em><button class="btn-sec" data-a="campdo" data-v="' + w.k + '"' + (can ? '' : ' disabled') + '>' + tr('Fer-ho') + '</button>'; }).join('');
    openCard('<small class="k">' + tr('El campament') + '</small><h3>' + tr('Feines del camp') + '</h3><p>' + tr('Al bivac, els homes fan amb les seves mans el que a les viles fan els oficis: amb el que porta el magatzem i sense pagar res. Cada feina, un cop per camp.') + '</p>' +
      '<div class="shop">' + rows + '</div>' + (msg ? '<div class="eff">' + msg + '</div>' : '') + '<div class="row"><button class="btn-main" data-a="close">' + tr('Tancar') + '</button></div>');
  }
  ACT.campdo = k => {
    const B = BIVOUAC.state, w = CAMP_WORK.find(q => q.k === k); if (!B || !w || !window.COMPANY || !window.ITEMS) return;
    B.work = B.work || {}; if (B.work[k] || !haveOf(w) || (w.ok && !w.ok())) return;
    if (w.need) { const it = w.any ? w.need.find(([id, n]) => ITEMS.count(id) >= n) : null; for (const [id, n] of it ? [it] : w.need) ITEMS.take(id, n); }
    w.go(); B.work[k] = true; COMPANY.sync(); save(); SFX.click && SFX.click(); campCard('✓ ' + tr(w.n));
  };
  function camp() {
    if (!feat('camp')) { IL().sayNow('biberon', 'Encara és d\'hora per acampar. Aprofitem la llum i caminem una mica més.', 4000); return; }
    if (window.BIVOUAC && BIVOUAC.active()) { IL().sayNow('biberon', 'Ja som acampats, chasseur.', 3000); return; }
    const c = ST().col; if (!(c && c.mode === 'halt' && c.v === 0)) { bsay('biberon', 'Per acampar, primer ens hem d\'aturar.', 3500, 'Fes <b>Halte</b> (Espai) i després K.'); return; }
    const t = head(), S = W.stats;
    const town = D().places.some(p => p.k === 'town' && Math.hypot(p.x - t[0], p.y - t[1]) < p.r + 40) || things().shops.some(s => Math.hypot(s.x - t[0], s.y - t[1]) < 60);
    // a bundle of firewood from the knapsacks (items.js): a good fire, the men rest better
    if (!town && window.ITEMS && ITEMS.take('firewood', 1)) { S.mor = clamp(S.mor + 3, 0, 100); S.fat = clamp(S.fat - 8, 0, 100); setTimeout(() => IL().sayNow('biberon_somriu', 'Amb la llenya que vam recollir farem un bon foc. Els homes dormiran calents.', 5000), 2500); }
    if (!town && window.BIVOUAC && BIVOUAC.start()) return;                   // phase 4: the bivouac built in front of the player (bivouac.js)
    fade.textContent = tr(town ? 'La companyia s\'allotja i dorm sota teulada…' : 'La companyia acampa al ras…'); fade.classList.add('on');
    setTimeout(() => {
      const hr = W.hour % 24, add = hr < 6 ? 6 - hr : 30 - hr; W.hour += add; if (W.hour >= 24) { W.hour -= 24; W.day++; }
      if (window.COMPANY) COMPANY.rest({ town }); else { S.fat = town ? 0 : 15; S.mor = clamp(S.mor + (town ? 6 : 2), 0, 100); }   // phase 4: each man rests (company.js)
      if (S.pa > 0) S.pa--; else S.mor = clamp(S.mor - 6, 0, 100);
      save(); fade.classList.remove('on');
      IL().sayNow('biberon_somriu', town ? 'Bon dia, chasseur! Amb un sostre i palla per dormir, els homes estan com nous.' : 'Bon dia. Hem passat fred, però hem descansat.', 6000);
    }, 1600);
  }

  // ---------- one mark, one drawing (owner, 22 December 2026: «al minimapa les icones no es corresponen amb les del món
  // real») ----------
  // The badge of a mission place, a viewpoint or a story is chosen here and nowhere else: the 3D marks, the minimap, the
  // map and its legend all draw the same kind of icons.js with the same options.
  // (owner, 25 December 2026: the missions' symbols unified) A mission of the campaign is always the star: red for the
  // order of the day, ticked once won, greyed while it is to come. An errand is always the ❗ (quests.js MARK).
  const postMark = (id, a) => id === a ? ['order'] : done(id) ? ['order', { ok: true }] : ['order', { dim: true }];
  const viewMark = v => [v.what === 'church' ? 'tower' : 'mill', W.views[v.id] ? undefined : { q: true }];

  // ---------- the map (M) ----------
  const MV = { x: 0, y: 0, s: 0.5, drag: null, hov: null }, HITS = []; let mapLive = 0;
  // The filters (owner, 25 December 2026: «millorar els filtres del mapa»): every mark has a kind (info.cat), and the panel
  // shows or hides each kind; it is the legend at the same time. The order of the day, the waypoint, the company and the
  // towns' names are always there. Only the kinds the company has met are listed. Kept in the save (W.mapOff, W.mapShut).
  const MCAT = [
    ['Missions', [['mnext', 'Per venir', 'order', { dim: true }], ['mwon', 'Guanyades', 'order', { ok: true }]]],
    ['Encàrrecs', [['qon', 'En curs', 'errand'], ['qknown', 'Per acceptar', 'errand'], ['qdone', 'Fets', 'errand', { ok: true }]]],
    ['Llocs', [['view', 'Miradors', 'mill'], ['shop', 'Botigues', 'shop'], ['cant', 'Cantineres', 'cantiniere'], ['hunt', 'Caça', 'hunt']]],
    ['Històries i troballes', [['story', 'Històries', 'story'], ['letter', 'Cartes', 'letter'], ['find', 'Objectes', 'pickup']]]
  ];
  const MIDS = MCAT.flatMap(G => G[1].map(c => c[0])), KCAT = { story: 'story', letter: 'letter', mill: 'view', tower: 'view', hunt: 'hunt', cantiniere: 'cant' };
  const MCNT = {}; let lgSig = '', glide = 0;
  function mOff() { if (!W.mapOff) { W.mapOff = {}; if (W.qoff && W.qoff.all) W.mapOff.qon = W.mapOff.qknown = true; } return W.mapOff; }
  const catOff = c => { if (firstOn()) return false; const o = mOff(); return c in o ? !!o[c] : c === 'qdone'; };   // (the errands done start hidden)
  const shut = () => W.mapShut != null ? !!W.mapShut : innerWidth < 820;
  function lgDraw(force) {
    const el = map.querySelector('.lg'), sh = shut(), here = MIDS.filter(c => MCNT[c]), hid = here.filter(catOff).length;
    const sig = JSON.stringify([firstOn(), sh, here.map(c => [c, MCNT[c], catOff(c)]), WP.on]);
    if (!force && sig === lgSig) return; lgSig = sig;
    const f = document.activeElement && el.contains(document.activeElement) ? document.activeElement.dataset : null, fk = f && Object.keys(f)[0], fv = fk && f[fk], top = el.scrollTop;
    el.classList.toggle('shut', sh);
    el.style.display = firstOn() ? 'none' : '';                  // (the guided first day has nothing to filter, and its own panel)
    el.innerHTML = '<button type="button" class="top" data-mshut="1" aria-expanded="' + !sh + '"><b>' + tr('Filtres') + '</b>' + (hid ? '<small>' + hid + ' ' + tr(hid > 1 ? 'amagats' : 'amagat') + '</small>' : '') + '<i></i></button><div class="bd">' +
      '<div class="all"><button type="button" data-mall="1">' + tr('Mostrar-ho tot') + '</button><button type="button" data-mall="0">' + tr('Amagar-ho tot') + '</button></div>' +
      MCAT.map(([g, L], i) => { const R = L.filter(c => MCNT[c[0]]); return !R.length ? '' : '<button type="button" class="qh" data-mgrp="' + i + '" title="' + tr('Mostrar o amagar tot el grup') + '">' + tr(g) + '</button>' +
        R.map(([id, t, k, o]) => { const n = MCNT[id], off = catOff(id); return '<div class="fr' + (off ? ' off' : '') + '"><button type="button" class="sw" data-mf="' + id + '" role="checkbox" aria-checked="' + !off + '"><i class="ck"></i>' + PICTO.svg(k, 22, o) + '<span>' + tr(t) + '</span><em>' + (n.done != null ? n.done + '/' : '') + n.n + '</em></button>' +
          '<button type="button" class="solo" data-msolo="' + id + '">' + tr('només') + '</button></div>'; }).join(''); }).join('') +
      '<div class="key"><div>' + PICTO.svg('order', 18) + tr('l\'ordre del dia, sempre visible') + '</div>' + (MCNT.view ? '<div>' + PICTO.svg('mill', 18, { q: true }) + tr('per descobrir') + '</div>' : '') +
      '<div><span class="n">+3</span>' + tr('més coses al mateix lloc') + '</div>' + (WP.on ? '<div>' + PICTO.svg('waypoint', 18) + tr('la fita (clic dret: treure-la)') + '</div>' : '') + '</div></div>';
    el.scrollTop = top; if (fk) { const b = el.querySelector('[data-' + fk + '="' + fv + '"]'); if (b) b.focus(); }
  }
  map.querySelector('.lg').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const q = b.dataset, o = mOff();
    if (q.mshut) W.mapShut = !shut();
    else if (q.mall) for (const c of MIDS) o[c] = q.mall === '0';
    else if (q.mgrp) { const L = MCAT[+q.mgrp][1].map(c => c[0]).filter(c => MCNT[c]), on = L.some(c => !catOff(c)); for (const c of L) o[c] = on; }
    else if (q.msolo) for (const c of MIDS) o[c] = c !== q.msolo;
    else if (q.mf) o[q.mf] = !catOff(q.mf);
    menuEl.classList.remove('on'); save(); mapDraw(); window.SFX && SFX.click && SFX.click();
  });
  // the ways round the sheet: the panel's side is kept free
  const lgW = () => map.querySelector('.lg').offsetWidth + 30;
  function glideTo(x, y, s) {
    cancelAnimationFrame(glide); menuEl.classList.remove('on'); tipEl.classList.remove('on');
    const a = { x: MV.x, y: MV.y, s: MV.s }, t0 = performance.now();
    (function st() { const k = Math.min(1, (performance.now() - t0) / 260), e = 1 - (1 - k) ** 3; MV.s = a.s * (s / a.s) ** e; MV.x = a.x + (x - a.x) * e; MV.y = a.y + (y - a.y) * e; mapDraw(); if (k < 1 && map.classList.contains('show')) glide = requestAnimationFrame(st); })();
  }
  const goSee = (x, y) => { const s = Math.max(MV.s, 1.3); glideTo(x + (shut() ? 0 : lgW() / 2 / s), y, s); };
  function fitAll() {                                              // the whole campaign: the company and every mission place
    const t = head(), P = D().posts.map(p => [p.x, p.y]).concat([[t[0], t[1]]]), X = P.map(p => p[0]), Y = P.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y);
    const pw = shut() ? 0 : lgW(), s = clamp(Math.min((mcv.clientWidth - pw - 100) / (x1 - x0 + 60), (mcv.clientHeight - 190) / (y1 - y0 + 60)), 0.2, Math.min(mcv.clientWidth / D().w, mcv.clientHeight / D().h) * 1.6);
    return [(x0 + x1) / 2 + pw / 2 / s, (y0 + y1) / 2, s];
  }
  function zoomBy(k, px, py) {
    const r = mcv.getBoundingClientRect(); if (px == null) { px = r.left + (r.width - (shut() ? 0 : lgW())) / 2; py = r.top + r.height / 2; }
    const [x, y] = m2w(px, py); MV.s = clamp(MV.s * k, 0.2, 4); const [x2, y2] = m2w(px, py); MV.x += x - x2; MV.y += y - y2; menuEl.classList.remove('on'); mapDraw();
  }
  function mapGo(k) {
    const t = head(), p = postOf(active());
    if (k === 'in') zoomBy(1.4); else if (k === 'out') zoomBy(1 / 1.4); else if (k === 'all') glideTo(...fitAll()); else if (k === 'us') goSee(t[0], t[1]); else if (k === 'order' && p) goSee(p.x, p.y);
  }
  map.querySelector('.nav').addEventListener('click', e => { const b = e.target.closest('[data-mgo]'); if (b) mapGo(b.dataset.mgo); });
  function navDraw() {
    const p = postOf(active()), b = (k, key, h, t, c) => '<button type="button" data-mgo="' + k + '" class="' + (c || '') + '" title="' + tr(t) + ' (' + key + ')" aria-label="' + tr(t) + '">' + h + '</button>';
    map.querySelector('.nav').innerHTML = (p ? b('order', 'O', PICTO.svg('order', 22) + '<span>' + tr('L\'ordre del dia') + '</span><small>O</small>', 'Veure l\'ordre del dia') : '') +
      b('us', 'C', PICTO.svg('company', 22) + '<span>' + tr('La companyia') + '</span><small>C</small>', 'Veure la companyia') + b('all', 'T', '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 7V2h5M13 2h5v5M18 13v5h-5M7 18H2v-5"/></svg><span>' + tr('Tot el mapa') + '</span><small>T</small>', 'Veure tot el mapa') +
      '<s></s>' + b('out', '−', '−', 'Allunyar', 'z') + b('in', '+', '+', 'Apropar', 'z');
  }
  // the keys of the map; true when the key is left to the browser (the buttons of the panel)
  function mapKey(e, k) {
    if (k === 'm') { mapClose(); return false; }
    if (k === 'escape') { if (menuEl.classList.contains('on')) menuEl.classList.remove('on'); else mapClose(); return false; }
    if (k === 'tab' || ((k === 'enter' || k === ' ') && map.contains(document.activeElement))) return true;
    if (e.metaKey || e.ctrlKey || e.altKey) return true;
    const st = 90 / MV.s, mv = { arrowleft: [-st, 0], arrowright: [st, 0], arrowup: [0, -st], arrowdown: [0, st] }[k];
    if (mv) { cancelAnimationFrame(glide); MV.x = clamp(MV.x + mv[0], 0, D().w); MV.y = clamp(MV.y + mv[1], 0, D().h); menuEl.classList.remove('on'); mapDraw(); }
    else if (k === 'f') { if (!e.repeat) { W.mapShut = !shut(); save(); lgDraw(); } }
    else { const go = { '+': 'in', '=': 'in', '-': 'out', '−': 'out', o: 'order', c: 'us', t: 'all' }[k]; if (go) mapGo(go); }
    return false;
  }
  function mapOpen() {
    map.classList.add('show');                                   // owner, 21 Dec 2026: menus do not pause; the column keeps marching
    clearInterval(mapLive); mapLive = setInterval(() => { if (map.classList.contains('show')) { if (!MV.drag) mapDraw(); } else clearInterval(mapLive); }, 400);
    navDraw(); mapDraw(); lgDraw(true);                          // (the panel's width is known before the sheet is placed)
    [MV.x, MV.y, MV.s] = fitAll(); mapDraw();
  }
  function mapClose() { map.classList.remove('show'); clearInterval(mapLive); cancelAnimationFrame(glide); PTR.clear(); MV.drag = null; tipEl.classList.remove('on'); menuEl.classList.remove('on'); }
  map.querySelector('.x').onclick = mapClose;
  let paperCv = null, paperN = '';
  function mapDraw() {
    const cv = map.querySelector('canvas'), dpr = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, hh = cv.clientHeight;
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(hh * dpr); }
    const g = cv.getContext('2d'), d = D(), B = window.V3D_MINI;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#d9c89e'; g.fillRect(0, 0, w, hh);
    g.save(); g.translate(w / 2, hh / 2); g.scale(MV.s, MV.s); g.translate(-MV.x, -MV.y);
    g.fillStyle = '#e9dcb8'; g.fillRect(0, 0, d.w, d.h);
    g.save(); g.beginPath(); g.rect(0, 0, d.w, d.h); g.clip();                 // the sheet ends at the world's edge
    if (B && B.L && B.L.walk === ID) { g.filter = 'sepia(.55) saturate(.8) contrast(1.05)'; g.drawImage(B.cv, -B.pad, -B.pad, B.cv.width / B.ppm, B.cv.height / B.ppm); g.filter = 'none'; }
    // the fog: the paper where the 9e has not been, with a soft edge
    const fw = FW(), fh = FH();
    if (!paperCv) paperCv = document.createElement('canvas');
    let fogN = 0; for (let i = 0; i < W.fog.length; i++) if (W.fog[i]) fogN++;
    const fogK = ID + ':' + fw + ':' + fh + ':' + fogN;
    if (fogK !== paperN) {                                                    // (the fog only ever lifts: drawn again when more of it has gone)
    paperN = fogK; paperCv.width = fw * 8; paperCv.height = fh * 8;
    const pg = paperCv.getContext('2d'); pg.fillStyle = '#e9dcb8'; pg.fillRect(0, 0, paperCv.width, paperCv.height);
    pg.globalCompositeOperation = 'destination-out';
    for (let j = 0; j < fh; j++) for (let i = 0; i < fw; i++) if (W.fog[j * fw + i]) { const gr = pg.createRadialGradient(i * 8 + 4, j * 8 + 4, 0, i * 8 + 4, j * 8 + 4, 9); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.6, 'rgba(0,0,0,.9)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); pg.fillStyle = gr; pg.fillRect(i * 8 - 6, j * 8 - 6, 20, 20); }
    pg.globalCompositeOperation = 'source-over';
    }
    g.imageSmoothingEnabled = true; g.drawImage(paperCv, 0, 0, fw * FOG_C, fh * FOG_C);
    g.restore();
    // the border and the grid of a printed map
    g.strokeStyle = '#5b3a14'; g.lineWidth = 3 / MV.s; g.strokeRect(0, 0, d.w, d.h);
    g.strokeStyle = 'rgba(91,58,20,.18)'; g.lineWidth = 1 / MV.s; for (let x = 0; x <= d.w; x += 200) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, d.h); g.stroke(); } for (let y = 0; y <= d.h; y += 200) { g.beginPath(); g.moveTo(0, y); g.lineTo(d.w, y); g.stroke(); }
    // the marks: drawn badges (icons.js), at a fixed size on the screen whatever the zoom; each is remembered for the
    // pointer (hover card, click menu)
    HITS.length = 0;
    const MK = [], LB = [], cnt = {};
    const ico = (x, y, ch, col, sz = 18, txt, info) => {
      const kd = (window.PICTO && (PICTO.kindOf(ch) || (ch === '✓' ? 'won' : ch === '🔒' ? 'mission' : null))) || 'item', o = {}; info = info || {};
      if (ch === '?') o.q = true; if (ch === '✓') o.ok = false; if (info.dim) o.dim = true; if (info.ok) o.ok = true; if (info.q) o.q = true;
      const cat = info.cat || (info.wp || kd === 'order' ? '' : KCAT[kd] || 'find');
      if (cat) { const c = cnt[cat] = cnt[cat] || { n: 0 }; c.n += info.n || 1; if (cat === 'view' || cat === 'story') c.done = (c.done || 0) + (cat === 'view' ? !o.q : !!o.dim); if (catOff(cat)) return; }
      MK.push({ x, y, kind: kd, o, txt, info, px: Math.max(26, sz * 1.65), pr: info.wp ? 9 : kd === 'order' ? (cat ? 7 : 8) : { qon: 6, qknown: 5, view: 4, story: 3 }[cat] || (cat === 'shop' ? 0 : 1), more: [] });
    };
    // the towns (named where seen)
    const nShop = {}; for (const S of d.shops || []) nShop[S.town] = (nShop[S.town] || 0) + 1;
    for (const p of d.places) if (p.k === 'town' && seenAt(p.x, p.y)) { HITS.push({ x: p.x, y: p.y - 4, kind: 'town', o: {}, txt: tr(p.name), info: { d: tr('Una vila: botigues, una taverna, gent amb qui parlar.') }, r: 24, more: [] }); LB.push({ x: p.x, y: p.y, t: tr(p.name).toUpperCase(), font: '700 15px Georgia,serif', pr: nShop[p.id] || 0, at: [[0, -21], [0, -36], [0, 42]] }); }
    for (const q of poisNow()) if (seenAt(q.x, q.y)) ico(q.x, q.y, '◆', '', 14, '', { name: W.found[q.id] ? tr('Una història escoltada') : tr('Una història d\'en Biberon'), d: W.found[q.id] ? tr('Ja la vas escoltar. És a les Troballes (O).') : tr('Passa-hi a prop i en Biberon l\'explicarà.'), dim: !!W.found[q.id] });
    const T = things();
    if (feat('views')) for (const v of T.views) ico(v.x, v.y, viewMark(v)[0], '', W.views[v.id] ? 17 : 15, '', { q: !W.views[v.id], name: tr(v.name), d: W.views[v.id] ? tr('Mirador: ja hi has pujat. Des de dalt es veu tot el voltant.') : tr('Mirador per descobrir: puja-hi (E) i el mapa del voltant es dibuixarà.') });
    if (feat('cantiniere')) for (const s of T.shops) if (seenAt(s.x, s.y)) ico(s.x, s.y, '⛺', '', 15, '', { name: tr('La cantinera'), d: tr('Ven pa, aiguardent, tabac, sabates i pedres. Compra els botons de l\'enemic.') });
    if (feat('letters')) for (const L of T.letters) if (W.items[L.id]) ico(L.x, L.y, '✉', '', 13, '', { name: tr('Una carta trobada'), d: tr('És a les Troballes (O).') });
    for (const P of live()) if (P.map) P.map(ico, seenAt);
    const a = active();
    for (const p of d.posts.slice().sort((p, q) => (p.mission === a) - (q.mission === a))) { const m = meta(p.mission); ico(p.x, p.y, postMark(p.mission, a)[0], '', p.mission === a ? 26 : 20, m.n + ' · ' + tr(m.p),
      { cat: p.mission === a ? '' : done(p.mission) ? 'mwon' : 'mnext', dim: !!(postMark(p.mission, a)[1] || {}).dim, ok: !!(postMark(p.mission, a)[1] || {}).ok, name: tr(m.p), d: (p.mission === a ? tr('L\'ordre del dia: cal anar-hi ara.') : done(p.mission) ? tr('Missió guanyada.') : tr('Missió per venir: encara no.')) + ' ' + tr('Missió') + ' ' + m.n + (p.mission === a || done(p.mission) ? ' · ' + tr(m.t) : '') }); }
    // the waypoint and the route to it, a dotted line along the roads
    if (WP.on && WP.R) {
      g.save(); g.setLineDash([7 / MV.s, 6 / MV.s]); g.lineCap = 'round'; g.lineJoin = 'round';
      g.strokeStyle = 'rgba(243,231,200,.9)'; g.lineWidth = 6 / MV.s; g.beginPath(); WP.R.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke();
      g.strokeStyle = '#b3261e'; g.lineWidth = 3 / MV.s; g.stroke(); g.restore();
      ico(WP.x, WP.y, 'waypoint', '', 20, tr(WP.name), { name: tr(WP.name), d: tr('La fita: la companyia hi va. Clic dret per treure-la.'), wp: true });
    }
    // marks that would lie on each other are gathered under the first of them (the order, the missions, the errands under
    // way, ...), with the count of the others; its card and its menu name them all, and a closer look sets them apart
    MK.sort((p, q) => q.pr - p.pr); const TOP = [];
    for (const m of MK) {
      const u = m.pr < 7 && TOP.find(q => q.pr < 9 && Math.hypot(q.x - m.x, q.y - m.y) * MV.s < (q.px + m.px) / 2 - (q.info.shops ? 8 : 3) && !(m.info.shops && q.info.shops));
      if (u) u.more.push(m); else TOP.push(m);
    }
    for (const m of TOP.slice().reverse()) {
      const hov = MV.hov && MV.hov.x === m.x && MV.hov.y === m.y, px = m.px * (hov ? 1.25 : 1);
      g.save(); g.translate(m.x, m.y); g.scale(1 / MV.s, 1 / MV.s);
      g.fillStyle = 'rgba(40,28,10,.28)'; g.beginPath(); g.ellipse(0, px * 0.46, px * 0.36, px * 0.12, 0, 0, 7); g.fill();
      if (window.PICTO) PICTO.draw(g, m.kind, 0, 0, px, m.o);
      if (m.more.length) { const n = '+' + m.more.length, bx = px * 0.42, by = px * 0.4; g.beginPath(); g.arc(bx, by, 8.5, 0, 7); g.fillStyle = '#2a2010'; g.strokeStyle = '#f3e7c8'; g.lineWidth = 1.2; g.fill(); g.stroke(); g.fillStyle = '#fbf4e2'; g.font = '700 10.5px "Barlow Semi Condensed",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, bx, by + 0.5); }
      g.restore();
      HITS.push({ x: m.x, y: m.y, kind: m.kind, o: m.o, txt: m.txt, info: m.info, r: m.px * 0.55, more: m.more });
      if (m.txt) { const r = m.px / 2; LB.push({ x: m.x, y: m.y, t: m.txt, font: 'italic 700 14px Georgia,serif', pr: 20 + m.pr, at: [[0, r + 11], [0, -r - 10], [r + 6, 0, 'left'], [-r - 6, 0, 'right']] }); }
    }
    // the names, last: each takes the first place free of the badges and of the names already written; a town's name with
    // no place left waits for a closer look
    const BX = TOP.map(m => { const r = m.px / 2, x = (m.x - MV.x) * MV.s, y = (m.y - MV.y) * MV.s; return [x - r, y - r, x + r, y + r]; }), hb = map.querySelector('.hd').getBoundingClientRect(), NX = [[hb.left - w / 2, hb.top - hh / 2, hb.right - w / 2, hb.bottom - hh / 2]];   // (from the middle of the sheet; the title's cartouche is taken)
    const clash = (b, L) => L.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]);
    for (const l of LB.sort((p, q) => q.pr - p.pr)) {
      g.font = l.font; const w2 = g.measureText(l.t).width, sx = (l.x - MV.x) * MV.s, sy = (l.y - MV.y) * MV.s;
      const C = l.at.map(([dx, dy, al]) => { const x0 = sx + dx - (al === 'left' ? 0 : al === 'right' ? w2 : w2 / 2); return { x: x0, y: sy + dy, b: [x0 - 2, sy + dy - 8, x0 + w2 + 2, sy + dy + 8] }; });
      const c = C.find(q => !clash(q.b, NX) && !clash(q.b, BX)) || C.find(q => !clash(q.b, NX)) || (l.pr >= 20 ? C[0] : null); if (!c) continue; NX.push(c.b);
      g.save(); g.translate(MV.x, MV.y); g.scale(1 / MV.s, 1 / MV.s); g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = 'rgba(243,231,200,.95)'; g.strokeText(l.t, c.x, c.y); g.fillStyle = '#3a2a10'; g.fillText(l.t, c.x, c.y); g.restore();
    }
    const t = head(); g.save(); g.translate(t[0], t[1]); g.rotate(ST().hd + Math.PI / 2); g.scale(1.35 / MV.s, 1.35 / MV.s); g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 9); g.lineTo(0, 4); g.lineTo(-8, 9); g.closePath(); g.fillStyle = '#1f3a78'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.fill(); g.stroke(); g.restore();
    g.restore();
    // the compass rose of the sheet
    g.save(); g.translate(62, hh - 150); g.fillStyle = 'rgba(243,231,200,.85)'; g.beginPath(); g.arc(0, -4, 48, 0, 7); g.fill(); g.strokeStyle = '#5b3a14'; g.fillStyle = '#5b3a14'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, 26, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(0, -34); g.lineTo(6, 0); g.lineTo(0, 34); g.lineTo(-6, 0); g.closePath(); g.fill(); g.font = '700 14px Georgia,serif'; g.textAlign = 'center'; g.fillText('N', 0, -36); g.restore();
    for (const k in MCNT) delete MCNT[k]; Object.assign(MCNT, cnt); lgDraw();
  }
  const mcv = map.querySelector('canvas');
  const m2w = (px, py) => { const r = mcv.getBoundingClientRect(); return [MV.x + (px - r.left - r.width / 2) / MV.s, MV.y + (py - r.top - r.height / 2) / MV.s]; };
  const PTR = new Map(); let pinch = 0;                               // two fingers: closer and farther
  const span = () => { const [a, b] = [...PTR.values()]; return [Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  mcv.addEventListener('pointerdown', e => { cancelAnimationFrame(glide); PTR.set(e.pointerId, [e.clientX, e.clientY]); mcv.setPointerCapture(e.pointerId); menuEl.classList.remove('on'); MV.drag = { x: e.clientX, y: e.clientY, mx: MV.x, my: MV.y, moved: PTR.size > 1 }; if (PTR.size === 2) pinch = span()[0]; });
  mcv.addEventListener('pointermove', e => {
    const q = MV.drag; if (!q) return; if (PTR.has(e.pointerId)) PTR.set(e.pointerId, [e.clientX, e.clientY]);
    if (PTR.size > 1) { const [d, x, y] = span(); zoomBy(d / pinch, x, y); pinch = d; return; }
    const dx = e.clientX - q.x, dy = e.clientY - q.y; if (Math.hypot(dx, dy) > 4) q.moved = true; if (!q.moved) return;
    MV.x = clamp(q.mx - dx / MV.s, 0, D().w); MV.y = clamp(q.my - dy / MV.s, 0, D().h); mapDraw();
  });
  mcv.addEventListener('pointercancel', e => { PTR.delete(e.pointerId); if (!PTR.size) MV.drag = null; });
  mcv.addEventListener('pointerup', e => {
    PTR.delete(e.pointerId); if (PTR.size) { const [x, y] = [...PTR.values()][0]; MV.drag = { x, y, mx: MV.x, my: MV.y, moved: true }; return; }   // one finger left: it drags on
    const q = MV.drag; MV.drag = null; if (!q || q.moved || e.button !== 0) return;
    const [x, y] = m2w(e.clientX, e.clientY), h = hitAt(e.clientX, e.clientY);
    mapMenu(e.clientX, e.clientY, h ? h.x : x, h ? h.y : y, h);
  });
  mcv.addEventListener('contextmenu', e => { e.preventDefault(); if (WP.on) { clearWaypoint(); say(tr('Fita treta.'), 1800); } menuEl.classList.remove('on'); });
  mcv.addEventListener('pointermove', e => {
    if (MV.drag) { tipEl.classList.remove('on'); return; }
    const h = hitAt(e.clientX, e.clientY), was = MV.hov;
    MV.hov = h ? { x: h.x, y: h.y } : null;
    if ((was && !h) || (h && (!was || was.x !== h.x || was.y !== h.y))) mapDraw();
    if (!h) { tipEl.classList.remove('on'); mcv.style.cursor = ''; return; }
    mcv.style.cursor = 'pointer';
    const t = head(), dd = Math.hypot(h.x - t[0], h.y - t[1]), hrs = dd / 1100 * 1.5;
    tipEl.innerHTML = (window.PICTO ? PICTO.svg(h.kind, 44, h.o) : '') + '<div><b>' + esc(h.info.name || h.txt || tr(PICTO.NAME[h.kind] || '')) + '</b>' +
      (PICTO.NAME[h.kind] && tr(PICTO.NAME[h.kind]) !== (h.info.name || h.txt) ? '<small>' + esc(tr(PICTO.NAME[h.kind])) + '</small>' : '') + (h.info.d ? '<p>' + esc(h.info.d) + '</p>' : '') + (h.info.lines ? h.info.lines.map(l => '<p class="ln">' + esc(l) + '</p>').join('') : '') + moreTxt(h) +
      '<em>' + (dd < 30 ? tr('Hi ets') : fmtD(dd) + ' · ' + fmtH(hrs) + ' ' + tr('a peu')) + '</em><span class="kk">' + tr('Clica per anar-hi') + '</span></div>';
    const r = map.getBoundingClientRect(); tipEl.classList.add('on'); tipEl.style.left = Math.min(e.clientX + 18, r.right - 330) + 'px'; tipEl.style.top = Math.max(8, Math.min(e.clientY + 14, r.bottom - tipEl.offsetHeight - 10)) + 'px';
  });
  mcv.addEventListener('pointerleave', () => { tipEl.classList.remove('on'); if (MV.hov) { MV.hov = null; mapDraw(); } });
  const nameOf = h => h.info.name || h.txt || tr(PICTO.NAME[h.kind] || '');
  const moreTxt = h => h.more && h.more.length ? '<p class="ln">' + tr('També aquí') + ': ' + esc(h.more.slice(0, 4).map(nameOf).join(', ')) + (h.more.length > 4 ? '… (+' + (h.more.length - 4) + ')' : '') + '</p>' : '';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmtD = m => m >= 1000 ? (m / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(m / 10) * 10 + ' m';
  const fmtH = h => h < 1 ? Math.max(5, Math.round(h * 60 / 5) * 5) + ' min' : (Math.round(h * 2) / 2).toString().replace('.', ',') + ' h';
  function hitAt(cx, cy) {
    const r = mcv.getBoundingClientRect(); let best = null;
    for (const h of HITS) { const sx = r.left + r.width / 2 + (h.x - MV.x) * MV.s, sy = r.top + r.height / 2 + (h.y - MV.y) * MV.s, dd = Math.hypot(sx - cx, sy - cy); if (dd < Math.max(14, h.r) && (!best || dd < best.d)) best = Object.assign({ d: dd }, h); }
    return best;
  }
  // the click menu: walk there (the waypoint, the column marches by the roads), or go there at once (the quick journey,
  // to any place the 9e has seen), or take the waypoint away
  function mapMenu(cx, cy, x, y, h) {
    tipEl.classList.remove('on');
    const t = head(), dd = Math.hypot(x - t[0], y - t[1]), seen = seenAt(x, y), name = h ? (h.info.name || h.txt || tr(PICTO.NAME[h.kind])) : seen ? tr('Aquest lloc') : tr('Terra per descobrir');
    const R = route(t, [x, y]), L = routeLen(R), hrs = L / 1100 * 1.5, ord = !!(h && h.kind === 'order' && !h.o.dim && !h.o.ok);   // (the order's place: the courier shows the way, seen or not)
    menuEl.innerHTML = '<div class="mh">' + (window.PICTO ? PICTO.svg(h ? h.kind : 'waypoint', 30, h ? h.o : undefined) : '') + '<b>' + esc(name) + '</b></div>' + (h && h.info.d ? '<p>' + esc(h.info.d) + '</p>' : '') + (h && h.info.lines ? h.info.lines.map(l => '<p class="ln">' + esc(l) + '</p>').join('') : '') +
      '<button type="button" data-mm="walk"' + (dd < 15 ? ' disabled' : '') + '>' + tr('Caminar-hi') + '<small>' + fmtD(L) + ' · ' + fmtH(hrs) + ' ' + tr('per la carretera') + '</small></button>' +
      (!feat('travel') && !ord ? '' : '<button type="button" data-mm="go"' + ((seen || ord) && dd > 120 ? '' : ' disabled') + '>' + tr('Anar-hi directament') + '<small>' + (seen || ord ? (dd > 120 ? tr('passen') + ' ' + fmtH(hrs) + ', ' + tr('els homes es cansen') : tr('és massa a prop')) : tr('només als llocs que el 9e ja ha vist')) + '</small></button>') +
      (WP.on ? '<button type="button" data-mm="clear" class="lite">' + tr('Treure la fita') + '</button>' : '') +
      (h && h.more && h.more.length ? '<div class="al"><small>' + tr('També aquí') + '</small>' + h.more.map((m, i) => '<button type="button" data-mo="' + i + '">' + PICTO.svg(m.kind, 20, m.o) + '<span>' + esc(nameOf(m)) + '</span></button>').join('') + '</div>' : '');
    menuEl.classList.add('on'); const r = map.getBoundingClientRect(); menuEl.style.left = Math.max(8, Math.min(cx + 8, r.right - 300)) + 'px'; menuEl.style.top = Math.max(8, Math.min(cy + 8, r.bottom - menuEl.offsetHeight - 10)) + 'px';
    menuEl.onclick = ev => {
      const o = ev.target.closest('[data-mo]'); if (o) { const m = h.more[+o.dataset.mo]; mapMenu(cx, cy, m.x, m.y, Object.assign({}, m, { more: [Object.assign({}, h, { more: [] })].concat(h.more.filter(q => q !== m)) })); return; }
      const b = ev.target.closest('[data-mm]'); if (!b || b.disabled) return; menuEl.classList.remove('on');
      if (b.dataset.mm === 'walk') { setWaypoint(x, y, name, { then: !!(h && !h.info.wp && h.kind !== 'town' && h.kind !== 'story' && dd > 15) }); mapClose(); say(PICTO.svg('waypoint', 18) + ' ' + tr('De marxa cap a') + ' <b>' + esc(name) + '</b>', 3000); }
      else if (b.dataset.mm === 'go') { clearWaypoint(true); travel({ x, y, name }); }
      else { clearWaypoint(); }
      window.SFX && SFX.click && SFX.click();
    };
  }
  mcv.addEventListener('wheel', e => { e.preventDefault(); cancelAnimationFrame(glide); zoomBy(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), e.clientX, e.clientY); }, { passive: false });   // (ctrlKey: the pinch of a trackpad)
  addEventListener('resize', () => { if (map.classList.contains('show')) mapDraw(); });

  // the quick journey: to a viewpoint already climbed (the nearest road there), hours on the road
  function travel(v) {
    const d = D(); let best = null;
    for (const r of d.roads) for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 14) continue;
      for (let f = 0.25; f <= 0.75; f += 0.25) { const x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f, dd = Math.hypot(x - v.x, y - v.y); if (!best || dd < best.d) best = { d: dd, a, b, x, y, L }; } }
    if (!best) return;
    const ux = (best.b[0] - best.a[0]) / best.L, uy = (best.b[1] - best.a[1]) / best.L, t = head(), dist = Math.hypot(v.x - t[0], v.y - t[1]);
    mapClose(); fade.textContent = tr('De marxa cap a') + ' ' + tr(v.name) + '…'; fade.classList.add('on');
    setTimeout(() => {
      IL().seat([[best.x - ux * 12, best.y - uy * 12], [best.x, best.y]]);
      W.hour += dist / 1100 * 1.5; W.stats.fat = clamp(W.stats.fat + dist / 120, 0, 100); W.stats.sab = clamp(W.stats.sab - dist / 300, 0, 100);
      if (W.hour >= 24) { W.day += Math.floor(W.hour / 24); W.hour %= 24; }
      savePos(); if (typeof centreCam === 'function') centreCam();
      fade.classList.remove('on');
    }, 1300);
  }

  // ---------- the hooks the open walk calls (interlude.js) ----------
  const VOICE = { biberon: 'serios', biberon_assenyala: 'assenyala', biberon_somriu: 'aprova' };
  window.WORLD_HOOKS = {
    steer,
    // (owner, 19 December 2026) the instructions and remarks of the world are Captain Le Jay's, as in the depot; Biberon
    // only tells his histories (podcast.js)
    voice: pose => [VOICE[pose] || (typeof AV === 'object' && AV[pose] ? pose : 'serios'), 'Capità Le Jay'],
    reset(g) {
      const S = ST(); S.found = W.found;
      ALLY.length = 0;
      const a = active(), p = a && postOf(a);
      if (p) ALLY.push(Object.assign(buildEnemy({ name: tr('La guàrdia'), flag: 'fl', cx: p.guard[0], cy: p.guard[1], h: p.guard[2], nFiles: 8 }), { picket: true, shoots: false }));
      // where the company stands: back from a level, its saved place, or the start of the order's walk
      let pts = null;
      if (W.spawn) { pts = W.spawn; W.spawn = null; }
      else if (W.pos) pts = W.pos;
      else { const b = blockOf(a || 'c1n1'); pts = b.start; W.chapter = b.first; if (!feat('road')) W.hour = ((b.hours || [11])[0]) % 24; }   // the first entry: the hour of the order's walk
      IL().seat(pts); savePos();
      if (W.wp) { WP.on = true; WP.x = W.wp.x; WP.y = W.wp.y; WP.name = W.wp.name; WP.kind = W.wp.kind || 'waypoint'; WP.R = route(pts[pts.length - 1], [WP.x, WP.y]); WP.i = 0; WP.walk = false; }
      document.body.classList.add('wrld');
      hud._h = ''; hudSync();
      // (the bottom panel's «Històries» and «Saltar el camí» are hidden in the world by the style above: the map (M) and
      // Biberon's stories (J) are on the side menu, journal.js; N skips Biberon's paragraph, podcast.js)
      // the order of the day, then the walk's opening history
      setTimeout(() => {
        if (!inWorld()) return;
        // (owner, 19 December 2026: the written chapter said one thing while Biberon's voice said another) the first
        // chapter goes to the journal (L) without a card; Biberon tells it aloud once the column marches (podcast.js)
        const chap = () => { if (W.chapter && D().chapters[W.chapter]) { const c = W.chapter; W.chapter = null; W.found[c] = true; save(); } };
        const go = () => { if (W.seenOrder !== active()) orderCard(chap); else chap(); };
        // the first entry after the tutorial: Biberon on the road from Longwy, then the order of the day (piece C)
        // (owner, 23 December 2026) the first entry is the guided first day, given by Captain Le Jay step by step
        // (journal.js, FIRST); it brings the order of the day itself, and it goes on where it was after a reload
        const fresh = !feat('road') && active() === 'c1n1'; awakeInit(); W.awake.road = true;
        if (window.FIRST && FIRST.enter(fresh, go)) chap(); else go();
        // after the first victory: the company, its state and the finds; from the second, whatever still sleeps
        if (W.wakeWin) { W.wakeWin = false; save(); wake(['company', 'stats', 'letters', 'stores'], { soon: true }); }
        if (CH1.filter(done).length >= 2) { const rest = FEATS.filter(f => !feat(f)); if (rest.length) wake(rest, { soon: true, silent: true }); }
      }, 1200);
      if (typeof centreCam === 'function') setTimeout(() => { if (inWorld()) centreCam(); }, 50);
    },
    tick,
    tod: () => ((W.hour % 24) + 24) % 24,
    hint() {
      const a = active(), p = a && postOf(a), t = head(), c = ST().col;
      if (firstOn()) return '';                                              // the guided first day's own panel says what to do (journal.js)
      if (window.BIVOUAC && BIVOUAC.active()) return BIVOUAC.state && BIVOUAC.state.ph === 'night' ? tr('Els homes dormen fins a l\'alba.') : tr('<b>E</b>: feines del camp · <b>W</b>: aixecar el camp i marxar.');
      if (near && near.k === 'post' && near.id === a) return tr('Fes <b>Halte</b> (Espai) davant de la guàrdia per començar la missió.');
      if (near && near.k === 'view') return tr('Un mirador: fes <b>Halte</b> i prem <b>E</b> per pujar-hi.');
      if (near && near.k === 'shop') return tr('La cantinera: fes <b>Halte</b> i prem <b>E</b>.');
      if (near && near.prov && near.prov.hint) return near.prov.hint(near);
      if (WP.on && WP.walk) return tr('De marxa cap a') + ' <b>' + tr(WP.name) + '</b>: ' + Math.round(Math.hypot(WP.x - t[0], WP.y - t[1]) / 10) * 10 + ' m · ' + tr('A, D o Espai per triar el camí');
      if (c && c.mode === 'halt') return tr('Marxa amb <b>W</b> · gira amb <b>A</b> i <b>D</b> · Halte amb <b>Espai</b> · mapa <b>M</b> · clica on vulguis per anar-hi.');
      return p ? '★ ' + tr(meta(a).p) + ': <b>' + Math.round(Math.hypot(p.x - t[0], p.y - t[1])) + ' m</b>' + (ST().fast ? ' · ' + tr('marxa ràpida ×3') : '') : tr('Cap ordre de moment: pots anar on vulguis.');
    },
    marks() {
      const out = [], d = D(), a = active(), T = things();
      for (const p of d.places) if (!p.quiet && p.k === 'town') out.push({ x: p.x, y: p.y, t: tr(p.name), k: 'town' });
      for (const q of poisNow()) if (!W.found[q.id]) out.push({ x: q.x, y: q.y, t: '', k: 'poi', ico: 'story', px: 14 });
      for (const p of d.posts) { const [ico, o] = postMark(p.mission, a); out.push({ x: p.x, y: p.y, t: p.mission === a ? tr(meta(p.mission).p) : '', k: p.mission === a ? 'dest' : 'post', ico, o, px: p.mission === a ? 22 : 17 }); }
      if (feat('views')) for (const v of T.views) { const [ico, o] = viewMark(v); out.push({ x: v.x, y: v.y, t: '', k: 'view', ico, o, px: 16 }); }
      if (feat('cantiniere')) for (const s of T.shops) out.push({ x: s.x, y: s.y, t: '', k: 'shop', ico: 'cantiniere', px: 16 });
      // the things to pick up near the column, as they stand in the 3D view
      const t = head(), by = (q, r) => Math.hypot(q.x - t[0], q.y - t[1]) < r;
      if (feat('letters')) for (const L of T.letters) if (letterThere(L) && by(L, 70)) out.push({ x: L.x, y: L.y, t: '', k: 'thing', ico: 'letter', px: 13 });
      if (feat('items')) for (const A of T.money) if (!W.items[A.id] && by(A, 50)) out.push({ x: A.x, y: A.y, t: '', k: 'thing', ico: 'assignat', px: 13 });
      if (feat('letters')) for (const id of CH1) if (done(id) && !W.trophies[id]) { const q = trophyPos(id); if (q && by(q, 70)) out.push({ x: q.x, y: q.y, t: '', k: 'thing', ico: 'trophy', px: 13 }); }
      for (const P of live()) if (P.marks) for (const q of P.marks()) out.push(q);
      if (WP.on) out.push({ x: WP.x, y: WP.y, t: tr(WP.name), k: 'wp', ico: 'waypoint', px: 17, rim: true });
      return out;
    },
    compass(t) {
      const out = [], a = active(), p = a && postOf(a), d = D();
      if (p) out.push(['x', '★ ' + tr(meta(a).p), Math.atan2(p.y - t[1], p.x - t[0]), Math.hypot(p.x - t[0], p.y - t[1])]);
      for (const q of poisNow()) { const dd = Math.hypot(q.x - t[0], q.y - t[1]); if (!W.found[q.id] && dd < 260) out.push(['p', '◆', Math.atan2(q.y - t[1], q.x - t[0]), dd]); }
      if (feat('views')) for (const v of things().views) { const dd = Math.hypot(v.x - t[0], v.y - t[1]); if (!W.views[v.id] && dd < 220) out.push(['p', '?', Math.atan2(v.y - t[1], v.x - t[0]), dd]); }
      for (const P of live()) if (P.compass) for (const q of P.compass(t)) out.push(q);
      if (WP.on && !poisNow().some(q => Math.hypot(q.x - WP.x, q.y - WP.y) < 6)) out.push(['x', tr(WP.name), Math.atan2(WP.y - t[1], WP.x - t[0]), Math.hypot(WP.x - t[0], WP.y - t[1])]);
      return out;
    },
    order(k) {
      if (window.BIVOUAC && BIVOUAC.active() && BIVOUAC.order(k)) return true;   // phase 4: the camp holds the column; the march strikes it (bivouac.js)
      if (k === 'skip' && window.PODCAST && PODCAST.skip()) return true;     // N while Biberon's podcast speaks: the next paragraph
      if (k === 'journal' || k === 'skip') { mapOpen(); return true; }
      if (k === 'jour') { const j = document.getElementById('jour3'); if (j && j.classList.contains('show')) IL().jourClose(); else IL().jourOpen(); IL().panelSync(); return true; }
      if (k === 'act') { act(); return true; }
      if (k === 'camp') { camp(); return true; }
      if (k === 'company') { if (feat('company')) companyCard(); return true; }
      if ((k === 'diary' || k === 'stores' || k === 'finds') && window.JOURNAL) { if (k === 'diary' || feat(k === 'stores' ? 'stores' : 'letters')) JOURNAL.open(k); return true; }
      return false;
    },
    // A, D or Space (interlude.js asks on every press) take the column back from a walk to the waypoint at once, as in
    // the depot; the waypoint stays on the map
    over(ctx, M) { if (WP.on && window.MARK3D) MARK3D.ring(ctx, M, WP.x, WP.y, 3, 'go', { on: WP.walk }); },   // the waypoint on the ground
    takeBack() { if (!WP.walk) return; WP.walk = false; WP.about = false; WP.mine = false; IL().sayNow('biberon', 'D\'acord, anem pel nostre compte.', 2200); },
    village() { W.stats.mor = Math.min(100, W.stats.mor + 1); }   // out of the village (the column takes the ordered pace again: interlude.js, paceFiles)
  };

  // the keys of the world: M map, J journal, E the thing at hand, K camp, P the company (and Esc closes the cards)
  addEventListener('keydown', e => {
    if (!inWorld()) return;
    if (VISTA.on) { e.preventDefault(); e.stopImmediatePropagation(); vistaEnd(); return; }   // any key comes down from the viewpoint
    const k = (e.key || '').toLowerCase();
    if (window.JOURNAL && JOURNAL.key(e, k)) return;                        // the talk box and the book (journal.js)
    if (window.COMPANY && COMPANY.isOpen()) { if (k === 'p' || k === 'escape') COMPANY.close(); e.preventDefault(); e.stopImmediatePropagation(); return; }   // phase 4 (company.js)
    if (map.classList.contains('show')) { if (!mapKey(e, k)) e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (card.classList.contains('show')) { if (k === 'escape' || k === 'p' || ((k === ' ' || k === 'enter') && card.querySelectorAll('button').length === 1)) closeCard(); e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    if (IL().chapOn && IL().chapOn()) return;
    const map_ = { m: 'skip', j: 'jour', e: 'act', k: 'camp', p: 'company' }[k];
    if (map_) { e.preventDefault(); e.stopImmediatePropagation(); IL().order(map_); }
  }, true);

  // the floating marks over the 3D view: the things near the company and the mission
  function iconsTick() {
    requestAnimationFrame(iconsTick);
    document.body.classList.toggle('vista', VISTA.on);                      // up a tower the compass leaves its place to the name of the view
    // (four times a second: the card's box is a layout read, and the card seldom moves)
    if (document.body.classList.contains('wrld') && !(iconsTick.n = ((iconsTick.n || 0) + 1) % 15)) hudPlace();
    const on = inWorld() && !paused && document.body.classList.contains('wrld');
    if (!on) { if (icons.childElementCount) icons.innerHTML = ''; return; }
    const V = window.V3D_VIEW, K = window.V3D_KIT, cv = document.getElementById('c3d'); if (!V || !K || !cv) return;
    if (!D()) return;                                                       // the world's data is still being fetched
    const t = head(), r = K.viewRect ? K.viewRect() : cv.getBoundingClientRect(), v = new K.T3.Vector3(), list = [], T = things(), a = active();
    if (feat('letters')) for (const L of T.letters) if (letterThere(L) && Math.hypot(L.x - t[0], L.y - t[1]) < 70) list.push([L.x, L.y, 1.2, '✉', '']);
    if (feat('items')) for (const A of T.money) if (!W.items[A.id] && Math.hypot(A.x - t[0], A.y - t[1]) < 50) list.push([A.x, A.y, 0.8, '✦', '']);
    if (feat('letters')) for (const id of CH1) if (done(id) && !W.trophies[id]) { const q = trophyPos(id); if (q && Math.hypot(q.x - t[0], q.y - t[1]) < 70) list.push([q.x, q.y, 1, '✪', '']); }
    if (feat('views')) for (const w of T.views) if (Math.hypot(w.x - t[0], w.y - t[1]) < 90) list.push([w.x, w.y, w.what === 'mill' ? 14 : 12, viewMark(w)[0], W.views[w.id] ? '' : tr('mirador'), '', viewMark(w)[1]]);
    for (const q of poisNow()) if (!W.found[q.id] && Math.hypot(q.x - t[0], q.y - t[1]) < 90) list.push([q.x, q.y, 2.6, 'story', '']);
    if (feat('cantiniere')) for (const s of T.shops) if (Math.hypot(s.x - t[0], s.y - t[1]) < 90) list.push([s.x, s.y, 4, '⛺', tr('cantinera')]);
    for (const p of D().posts) if (Math.hypot(p.x - t[0], p.y - t[1]) < (p.mission === a ? 160 : 110)) { const [k, o] = postMark(p.mission, a); list.push([p.x, p.y, 5, k, p.mission === a ? tr('ordres') : tr(meta(p.mission).p), p.mission === a ? 'mis' : '', o]); }
    for (const P of live()) if (P.icons) for (const q of P.icons(t)) list.push(q);
    let html = '';
    for (const [x, y, hgt, ch, lab, cls, io] of list) {
      v.set(x, K.hgt(x, y) + hgt, y).project(V.cam3); if (v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05) continue;
      const px = r.left + (v.x + 1) / 2 * r.width, py = r.top + (1 - v.y) / 2 * r.height, tt = 'translate(' + px.toFixed(0) + 'px,' + py.toFixed(0) + 'px) translate(-50%,-100%)';
      // a drawn badge (icons.js) or, for a thing to pick up, its thumbnail (items.js); a click walks there and acts (owner, 4 December 2026)
      const it = typeof ch === 'string' && ch.startsWith('item:') && window.ITEMS ? ch.slice(5) : null, kd = !it && window.PICTO ? PICTO.kindOf(ch) || (ch === '✓' ? 'won' : null) : null;
      const g = it ? '<span class="th"><img src="' + ITEMS.thumb(it) + '" alt=""></span>' : kd ? PICTO.svg(kd, cls === 'mis' ? 40 : 34, io || (ch === '?' ? { q: true } : undefined)) : ch;
      const hv = HOV && Math.abs(HOV.x - x) < 2 && Math.abs(HOV.y - y) < 2 ? ' hov' : '';
      html += '<i class="' + (cls || '') + hv + '" data-gx="' + x.toFixed(1) + '" data-gy="' + y.toFixed(1) + '" style="--t:' + tt + ';transform:' + tt + '">' + g + (lab ? '<small>' + lab + '</small>' : '') + '</i>';
    }
    if (icons._h !== html) { icons._h = html; icons.innerHTML = html; }
  }
  requestAnimationFrame(iconsTick);

  // ---------- the waypoint: walk there by the roads, and click to act (owner, 4 December 2026) ----------
  // «s'hauria de poder clicar a un lloc del mapa i caminar-hi o anar-hi directament»; «s'hauria de poder clicar sobre del
  // personatge o edifici o el que sigui i poder donar-li a la acció». The roads make a graph (their points, joined where
  // two roads meet); the route is the shortest way on it, from the road nearest the company to the road nearest the goal.
  // With a waypoint set, the column marches by itself along the route (interlude.js asks WORLD_HOOKS.steer), as the
  // head of a column does: turning only as it walks (TURN_R), stopping where the way is blocked. A or D, or Halte, give
  // the column back to the player. A click on a mark over the view, or on a thing in the view, walks there and, on
  // arrival, halts and does what E would do.
  let GRAPH = null;
  function graph() {
    if (GRAPH) return GRAPH;
    const d = D(), N = [], E = [], key = new Map();
    const node = (x, y) => { const k = Math.round(x * 2) + ',' + Math.round(y * 2); let i = key.get(k); if (i == null) { i = N.length; N.push([x, y]); E.push([]); key.set(k, i); } return i; };
    const link = (i, j) => { if (i === j || E[i].some(e => e[0] === j)) return; const L = Math.hypot(N[j][0] - N[i][0], N[j][1] - N[i][1]); E[i].push([j, L]); E[j].push([i, L]); };
    const ends = [];
    d.roads.forEach((r, ri) => { let prev = -1; r.pts.forEach((p, k) => { const i = node(p[0], p[1]); N[i].r = ri; if (prev >= 0) link(prev, i); prev = i; if (k === 0 || k === r.pts.length - 1) ends.push(i); }); });
    // the junctions: a road's end joins the nearest point of another road within 14 m; points of two roads closer than 5 m join
    const cell = new Map(), C = 16, ck = (x, y) => Math.floor(x / C) + ',' + Math.floor(y / C);
    N.forEach((p, i) => { const k = ck(p[0], p[1]); if (!cell.has(k)) cell.set(k, []); cell.get(k).push(i); });
    const around = (x, y, f) => { const cx = Math.floor(x / C), cy = Math.floor(y / C); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const j of cell.get((cx + a) + ',' + (cy + b)) || []) f(j); };
    for (const i of ends) { let best = -1, bd = 14; around(N[i][0], N[i][1], j => { if (N[j].r === N[i].r) return; const dd = Math.hypot(N[j][0] - N[i][0], N[j][1] - N[i][1]); if (dd < bd) { bd = dd; best = j; } }); if (best >= 0) link(i, best); }
    N.forEach((p, i) => around(p[0], p[1], j => { if (j > i && N[j].r !== p.r && Math.hypot(N[j][0] - p[0], N[j][1] - p[1]) < 5) link(i, j); }));
    return GRAPH = { N, E, around };
  }
  function nodeNear(x, y) { const { N } = graph(); let b = -1, bd = 1e9; for (let i = 0; i < N.length; i++) { const dd = Math.abs(N[i][0] - x) + Math.abs(N[i][1] - y); if (dd < bd) { bd = dd; b = i; } } return b; }
  // The way round what stands in the column's way (owner, 15 December 2026): the legs that would cross water, a house, a
  // thick wood, a hedge, people or beasts go round them on the walk's grid (pathfind.js); the road graph stays the way
  // for the long marches, and only its legs that cross something are mended.
  // across the fields; when there is no way across them (a river with its bridge far off), by the roads however long
  const across = (from, to) => { const P = window.PATHF && IL() && PATHF.find(IL().g, from, to); if (P) return P;
    const L = roadRoute(from, to, true); if (L) return window.PATHF && IL() ? PATHF.repair(IL().g, L) : L;
    const R = [from.slice(), to.slice()]; if (window.PATHF && IL() && !PATHF.open(IL().g, from, to, 0.6)) R.blind = true; return R; };   // no way there
  function route(from, to) {
    const R = roadRoute(from, to);
    return R && window.PATHF && IL() ? PATHF.repair(IL().g, R) : R || across(from, to);
  }
  function roadRoute(from, to, any) {
    const { N, E } = graph(), direct = Math.hypot(to[0] - from[0], to[1] - from[1]);
    if ((direct < 90 && !any) || !N.length) return null;
    const a = nodeNear(from[0], from[1]), b = nodeNear(to[0], to[1]);
    if (a < 0 || b < 0) return [from.slice(), to.slice()];                       // (forts v4) a point off the map (NaN): no road search
    const dist = new Float64Array(N.length).fill(Infinity), prev = new Int32Array(N.length).fill(-1), H = [[0, a]]; dist[a] = 0;
    const push = v => { H.push(v); let i = H.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } };
    const pop = () => { const top = H[0], last = H.pop(); if (H.length) { H[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < H.length && H[l][0] < H[m][0]) m = l; if (r < H.length && H[r][0] < H[m][0]) m = r; if (m === i) break; [H[m], H[i]] = [H[i], H[m]]; i = m; } } return top; };
    while (H.length) { const [dd, u] = pop(); if (u === b) break; if (dd > dist[u]) continue; for (const [v, L] of E[u]) if (dd + L < dist[v]) { dist[v] = dd + L; prev[v] = u; push([dist[v], v]); } }
    const off = Math.hypot(N[a][0] - from[0], N[a][1] - from[1]) + Math.hypot(N[b][0] - to[0], N[b][1] - to[1]);
    if (!isFinite(dist[b]) || (dist[b] + off > direct * 2.6 && !any)) return null;                               // no road there: across the fields
    const P = []; for (let u = b; u >= 0; u = prev[u]) P.push(N[u]); P.reverse();
    // the first road point ahead of the company (not one behind it), the last before the goal
    const sd = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, u = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2, 0, 1); return Math.hypot(p[0] - a[0] - dx * u, p[1] - a[1] - dy * u); };
    let k0 = 0, kd = Math.hypot(P[0][0] - from[0], P[0][1] - from[1]);                 // join the road on the segment the company stands by
    for (let k = 0; k < Math.min(10, P.length - 1); k++) { const dd = sd(from, P[k], P[k + 1]); if (dd < kd - 0.5) { kd = dd; k0 = k + 1; } }
    let k1 = P.length - 1, ke = Math.hypot(P[k1][0] - to[0], P[k1][1] - to[1]);       // and leave it on the segment by the goal
    for (let k = P.length - 1; k > Math.max(k0, P.length - 11); k--) { const dd = sd(to, P[k - 1], P[k]); if (dd < ke - 0.5) { ke = dd; k1 = k - 1; } }
    return [from.slice(), ...P.slice(k0, Math.max(k0, k1) + 1).map(p => [p[0], p[1]]), to.slice()];
  }
  const WP = { on: false, x: 0, y: 0, name: '', kind: 'waypoint', R: null, i: 0, walk: false, then: false, stuck: 0, mine: false };
  function setWaypoint(x, y, name, o = {}) {
    WP.on = true; WP.x = x; WP.y = y; WP.name = name || tr('La fita'); WP.kind = o.kind || 'waypoint'; WP.then = !!o.then;
    WP.R = route(head(), [x, y]); WP.i = 0; WP.stuck = 0; WP.tries = 0; WP.about = false; WP.abouts = 0; WP.aboutAt = null; WP.walk = o.walk !== false; WP.t0 = performance.now();
    if (WP.R.blind && WP.walk) { WP.walk = false; bsay('biberon_assenyala', 'No veig com arribar-hi: hi ha aigua, tanques o cases pel mig.', 6000, 'Tria un altre lloc al mapa (M), o gira amb A i D.'); }
    W.wp = { x, y, name: WP.name, kind: WP.kind }; save();
    if (WP.walk) setTimeout(() => { const c = ST().col; if (c && c.mode === 'halt' && WP.walk) { WP.t0 = performance.now(); IL().order('march'); } }, 60);   // after the map closes
    if (map.classList.contains('show')) mapDraw();
  }
  function clearWaypoint(quiet) { WP.on = false; WP.walk = false; WP.then = false; WP.R = null; W.wp = null; save(); if (!quiet && map.classList.contains('show')) mapDraw(); }
  const routeLen = R => { let L = 0; for (let i = 1; i < R.length; i++) L += Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]); return L; };
  // the turn the head wants (−1…1), or null when the player steers: called by interlude.js's openStep
  function steer(hd, h) {
    if (!WP.on || !WP.walk || !WP.R) return null;
    const c = ST().col; if (!c) return null;
    // the route is followed in pathfind.js (PATHF.follow): the turns, a demi-tour when the way lies behind, another way
    // when the head is stuck (the files close before a narrow street and open after it by themselves: interlude.js)
    return PATHF.follow(WP, hd, h, { col: c, code: ST().code, noWay: ST().noWay, order: k => IL().order(k), openAbout: () => IL().openAbout(), head,
      route: from => route(from, [WP.x, WP.y]), arriveR: WP.then ? 12 : 7, arrive,
      stuckSay: () => bsay('biberon_assenyala', 'Per aquí no podem passar, chasseur.', 6000, 'Gira amb A o D, o tria un altre camí al mapa (M).') });
  }
  const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
  function arrive() {
    const then = WP.then; WP.walk = false; WP.mine = true;
    IL().order('halt');
    if (then) { ACT_AT = { x: WP.x, y: WP.y, t: performance.now() }; haltThen(() => { WP.mine = false; clearWaypoint(true); act(); }); }
    else { IL().sayNow('biberon_somriu', tr('Ja hi som') + ': ' + tr(WP.name) + '.', 3500); WP.mine = false; clearWaypoint(true); }
  }
  // halt, wait until the column stands, then do fn (no more «Primer, Halte»)
  function haltThen(fn) {
    const c = ST().col; if (!c) return;
    if (c.mode !== 'halt') { WP.mine = true; IL().order('halt'); }
    const t0 = performance.now(), wait = () => { const k = ST().col; if (k && k.v < 0.02) { WP.mine = false; fn(); } else if (performance.now() - t0 < 8000) setTimeout(wait, 120); else WP.mine = false; };
    setTimeout(wait, 120);
  }
  // a thing to act on at (x, y): walk there, or act at once if the company is already there
  function goAct(x, y, name) {
    const t = head(), dd = Math.hypot(x - t[0], y - t[1]);
    if (dd < 24) { const o = nearest([x, y]); if (o) { near = o; ACT_AT = { x, y, t: performance.now() }; haltThen(act); return; } }
    setWaypoint(x, y, name, { then: true, kind: 'waypoint' });
    say((window.PICTO ? PICTO.svg('waypoint', 18) + ' ' : '') + tr('De marxa cap a') + ' <b>' + tr(name || 'la fita') + '</b> · ' + Math.round(routeLen(WP.R) / 10) * 10 + ' m', 3200);
  }
  // the things in the view that can be clicked: their ground points, the nearest to the click on the screen
  function clickables() {
    const t = head(), out = [], T = things(), a = active(), r = 160;
    const add = (x, y, name, h = 3) => { if (Math.abs(x - t[0]) < r && Math.abs(y - t[1]) < r) out.push({ x, y, name, h }); };
    for (const p of D().posts) add(p.x, p.y, meta(p.mission).p, 5);
    if (feat('views')) for (const v of T.views) add(v.x, v.y, v.name, v.what === 'mill' ? 8 : 10);
    if (feat('cantiniere')) for (const s of T.shops) add(s.x, s.y, 'La cantinera', 2.5);
    for (const P of live()) { if (P.icons) for (const q of P.icons(t)) add(q[0], q[1], q[4] || '', q[2] || 2); if (P.clicks) for (const q of P.clicks(t)) add(q.x, q.y, q.name, q.h || 2); }
    return out;
  }
  // the thing under the pointer in the view (the same reach as a click), for the hover marker (owner, 4 December 2026:
  // «un indicador visual al hover de les botigues i demés per saber on estic clicant»)
  function pickAt(cx, cy) {
    const cv = document.getElementById('c3d'), V = window.V3D_VIEW, K = window.V3D_KIT; if (!cv || !V || !K || !D()) return null;
    const rc = cv.getBoundingClientRect(), v = new K.T3.Vector3(); let best = null;
    for (const o of clickables()) for (const hh of [0, o.h * 0.5, o.h]) {
      v.set(o.x, K.hgt(o.x, o.y) + hh, o.y).project(V.cam3); if (v.z > 1) continue;
      const sx = rc.left + (v.x + 1) / 2 * rc.width, sy = rc.top + (1 - v.y) / 2 * rc.height, dd = Math.hypot(sx - cx, sy - cy);
      if (dd < 46 && (!best || dd < best.d)) best = { d: dd, o };
    }
    return best && best.o;
  }
  let HOV = null, hovQ = null;
  const hovEl = document.createElement('div'); hovEl.id = 'wHov'; document.body.appendChild(hovEl);
  function hovOff() { if (HOV) { HOV = null; icons._h = ''; } hovEl.style.display = 'none'; const cv = document.getElementById('c3d'); if (cv && cv.style.cursor === 'pointer') cv.style.cursor = ''; }
  addEventListener('pointermove', e => {
    if (hovQ) { hovQ = e; return; } hovQ = e;
    requestAnimationFrame(() => {
      const q = hovQ; hovQ = null;
      if (!q || !inWorld() || paused || !document.body.classList.contains('wrld') || card.classList.contains('show') || map.classList.contains('show') || (window.DLG && DLG.on && DLG.on())) return hovOff();
      const mk = q.target && q.target.closest && q.target.closest('i[data-gx]');   // the marks are redrawn as the view moves: the target may be detached
      let o = null;
      if (mk) { const x = +mk.dataset.gx, y = +mk.dataset.gy; o = clickables().sort((u, v) => Math.hypot(u.x - x, u.y - y) - Math.hypot(v.x - x, v.y - y))[0]; if (!o || Math.hypot(o.x - x, o.y - y) > 2) o = { x, y, name: '' }; }
      else if (q.target && q.target.tagName === 'CANVAS' && !q.buttons) o = pickAt(q.clientX, q.clientY);
      if (!o) return hovOff();
      if (!HOV || HOV.x !== o.x || HOV.y !== o.y) { HOV = { x: o.x, y: o.y }; icons._h = ''; }
      const cv = document.getElementById('c3d'); if (cv) cv.style.cursor = 'pointer';
      const near = Math.hypot(o.x - head()[0], o.y - head()[1]) < 24;
      hovEl.innerHTML = (o.name ? esc(tr(o.name)) : '') + '<small>' + tr(near ? 'Clic: fer-ho ara' : 'Clic: anar-hi') + '</small>';
      hovEl.style.transform = 'translate(' + (q.clientX + 16) + 'px,' + (q.clientY + 18) + 'px)'; hovEl.style.display = 'block';
    });
  }, true);
  let pdn = null;
  addEventListener('pointerdown', e => { if (e.button === 0 && inWorld() && document.body.classList.contains('wrld')) pdn = { x: e.clientX, y: e.clientY, t: performance.now(), tg: e.target }; }, true);
  addEventListener('pointerup', e => {
    const q = pdn; pdn = null;
    if (!q || e.button !== 0 || Math.hypot(e.clientX - q.x, e.clientY - q.y) > 6 || performance.now() - q.t > 600) return;
    if (paused || card.classList.contains('show') || map.classList.contains('show') || (window.DLG && DLG.on && DLG.on())) return;
    const mark = q.tg.closest && q.tg.closest('i[data-gx]');
    if (mark) { const x = +mark.dataset.gx, y = +mark.dataset.gy, o = clickables().sort((u, v) => Math.hypot(u.x - x, u.y - y) - Math.hypot(v.x - x, v.y - y))[0]; goAct(x, y, o && Math.hypot(o.x - x, o.y - y) < 2 ? o.name : ''); return; }
    if (q.tg.tagName !== 'CANVAS') return;
    const o = pickAt(e.clientX, e.clientY); if (o) { hovOff(); goAct(o.x, o.y, o.name); }
  }, true);

  // a click on the ground in the view: the column marches there by the way round what stands on it (pathfind.js); a
  // right click (without a drag) takes the waypoint away (owner, 15 December 2026; docs/CONTROLS_AUDIT.md D1)
  PATHF.groundClicks(
    () => inWorld() && !paused && document.body.classList.contains('wrld') && !card.classList.contains('show') && !map.classList.contains('show') && !(window.DLG && DLG.on && DLG.on()) && !(IL().chapOn && IL().chapOn()),
    (cx, cy) => !!pickAt(cx, cy),
    (x, y) => {
      const d = D(), t = head(); if (!d || x < 2 || y < 2 || x > d.w - 2 || y > d.h - 2 || Math.hypot(x - t[0], y - t[1]) < 6) return;
      setWaypoint(x, y, tr('La fita'), { kind: 'waypoint' });
      if (WP.walk) say((window.PICTO ? PICTO.svg('waypoint', 18) + ' ' : '') + tr('De marxa cap a la fita') + ' · ' + Math.round(routeLen(WP.R) / 10) * 10 + ' m', 2600);
    },
    () => { if (WP.on) { clearWaypoint(); say(tr('Fita treta.'), 1800); } });

  // ---------- into a mission and back ----------
  const _start = startLevel;
  startLevel = function (i) {
    const r = _start.apply(this, arguments);
    document.body.classList.toggle('wrld', inWorld());
    if (!inWorld()) { map.classList.remove('show'); card.classList.remove('show'); }
    if (level) level.ownMisfire = 0;
    if (typeof i === 'string' && W.from && W.from.mission === i && level && co && feat('stats')) {   // the company's state tells a little in the mission (owner)
      const S = W.stats, A = window.COMPANY ? COMPANY.agg() : null;          // phase 4: the aggregates of the men present (company.js)
      const fat = A ? A.fat : S.fat, worn = A ? A.badShoes > 0.25 : S.sab < 25, mor = A ? A.mor : S.mor, sick = A ? A.sick > 0.2 : false;
      co.cansament = clamp(100 - fat * 0.5 - (worn ? 10 : 0) - (sick ? 5 : 0), 35, 100);
      level.driftScale = (level.driftScale || 1) * (mor >= 75 ? 0.85 : mor < 35 ? 1.2 : 1);
      level.ownMisfire = A ? A.mis : 0;                                       // worn muskets and missing flints: the company's own volleys misfire (company.js, owner 14 December 2026)
    }
    return r;
  };
  const _show = showScreen;
  showScreen = function (name) { if (name !== 'game') { document.body.classList.remove('wrld'); map.classList.remove('show'); card.classList.remove('show'); } return _show.apply(this, arguments); };
  // the end card of a mission entered from the world: «Tornar al món obert»
  const bw = document.createElement('button'); bw.id = 'btnWorld'; bw.className = 'btn-main'; bw.type = 'button'; bw.style.display = 'none';
  const nextBtn = document.getElementById('btnNext'); if (nextBtn) nextBtn.parentNode.insertBefore(bw, nextBtn);
  const _check = checkLevel;
  checkLevel = function () {
    const was = document.getElementById('endmsg').classList.contains('show'), r = _check.apply(this, arguments);
    if (!was && document.getElementById('endmsg').classList.contains('show')) {
      const on = !!(W.from && curLevel === W.from.mission);
      bw.style.display = on ? '' : 'none';
      // (story.js hides «Continuar la història ▸», whose place it takes)
      if (on) { bw.textContent = tr('Tornar al món obert') + ' ▸'; const wk = document.getElementById('btnWalk'); if (wk) wk.style.display = 'none' }
    }
    return r;
  };
  bw.onclick = () => back();
  // a tester resets the last lesson: the first entry and its guided first day (journal.js, FIRST) come again. Only while no
  // mission is won; what the company carries stays.
  function firstAgain() {
    if (active() !== 'c1n1') return;
    W.from = W.spawn = W.pos = W.wp = W.first = W.seenOrder = null; W.day = 0; if (W.awake) W.awake.road = false;
    for (const k in W.found) if (/^int1:/.test(k)) delete W.found[k];       // the stories of the first stretch and the views from the towers are found again
    W.views = {};
    if (window.PODCAST) PODCAST.again();                                    // and Biberon starts his stories from the beginning
    save();
  }
  function back() {
    const F = W.from; if (!F) return startLevel(ID);
    const id = F.mission, won = done(id) && CAMP_PROG[id].at !== F.prev, S = W.stats;
    W.from = null;
    if (won) {
      const lost = co && co.members ? co.members.filter(m => m.alive === false).length / Math.max(1, co.members.length) : 0.2;
      S.sous += 15; S.mor = clamp(S.mor + 10, 0, 100); S.fat = 30; S.ped = Math.max(0, S.ped - 4); S.pa = Math.max(0, S.pa - 1);
      const m = meta(id); if (!W.honours.includes(m.p)) W.honours.push(m.p);
      const M = men(), nW = Math.round(lost * 10);                             // the wounded go to the hospital and come back (owner); the others gain a campaign
      for (const q of M) if (q.w <= W.day) q.v++;
      for (let k = 0; k < nW; k++) { const q = M[3 + Math.floor(Math.random() * (M.length - 3))]; q.w = W.day + 2 + Math.floor(Math.random() * 4); }
      if (!feat('company')) W.wakeWin = true;                                 // the company, its state and the finds awaken on the way back
      // (owner, 22 December 2026: «quan acabes una missió et teletransportes a una altra banda del món») The 9e stays where
      // it was, at the post it entered the action from: only the weeks pass (the dates of the orders), in camp on the spot.
      // The road to the next post is the player's: on foot, or by the map's quick journey.
      const nx = active(), b = nx && blockOf(nx); if (b) { W.hour = 8; W.day += 30; W.chapter = b.first; W.stay = 1; }
    } else { S.mor = clamp(S.mor - 5, 0, 100); S.fat = clamp(S.fat + 10, 0, 100); }
    save(); startLevel(ID);
  }
  window.WORLD = { state: () => W, firstAgain, savePos: () => { if (inWorld()) { savePos(); save(); } }, waking: () => !!waking, climb, waypoint: { set: setWaypoint, clear: clearWaypoint, state: WP, route, goAct, hits: HITS, mv: MV }, save, back, active, reveal, things, travel, mapOpen, mapDraw: () => { if (map.classList.contains('show')) mapDraw(); }, men, enter: () => startLevel(ID),
    // for people.js and shops.js (the life of the towns and roads)
    windowOn: () => VISTA.on || !!(window.DLG && DLG.on()) || !!(window.JOURNAL && JOURNAL.isOpen()) || map.classList.contains('show') || card.classList.contains('show'),
    reached, poisNow, letterThere, waiting: () => inWorld() && wakeDue() && !paused && !cardOn() && !wakeStale(WAKEQ[0]),
    orderCard, climbing: () => VISTA.on, mapOn: () => map.classList.contains('show'), mapClose: () => mapClose(), mapCentre: (x, y, s) => { MV.x = x; MV.y = y; MV.s = s; mapDraw(); },
    awaken: (...n) => { awakeInit(); for (const f of n) W.awake[f] = true; save(); hud._h = ''; if (window.JOURNAL) JOURNAL.menuSync(true); },
    buy, spot: P => { SPOTS.push(P); }, card: openCard, closeCard, act: ACT, toast: say, head, inWorld, cardOn,
    dest: () => { const a = active(), p = a && postOf(a); return p ? { x: p.x, y: p.y, name: meta(a).p } : null; },
    // for journal.js (the diary and the menu): the order of the day and the thing at hand
    orderInfo: () => { const id = active(); if (!id) return null; const m = meta(id), o = ORDERS[id] || ['', '']; return { id, n: m.n, t: m.t, d: m.d, p: m.p, txt: o[1], sig: o[0] }; },
    near: () => near, tod: () => ((W.hour % 24) + 24) % 24,
    // the awakening (piece C): feat(name), wake(names, ctx) (a request, run when the screen is free), the names, and
    // wakeAll() (every feature at once, silently: for the checks)
    feat, wake, FEATS, awake: () => FEATS.filter(feat), wakeAll: () => { awakeInit(); for (const f of FEATS.concat('road')) W.awake[f] = true; save(); hud._h = ''; if (window.JOURNAL) JOURNAL.menuSync(true); } };

  // The campaign screen's «Món obert» button is gone (docs/STORY_MODE.md): the world is reached by Jugar (STORY.play).
  // «#mon» in the address opens the world at once (for the checks; «?awake=all» wakes every feature)
  // (after boot3d.js has wrapped startLevel, which waits for the walk pack: a fixed delay lost that race on a slow load)
  if (window.DEV_HOST && /#mon\b/.test(location.hash)) addEventListener('v3d-ready', () => setTimeout(() => startLevel(ID), 300), { once: true });
})();
