// 9e Simulator · web3d prototype: the depot of Longwy, 1791 (owner, 4 December 2026, docs/STORY_MODE.md, piece B).
//
// The players' home before the war: a small open world (the walk «dep0», campaign/c0-depot.js) where the ten tutorial
// levels of the web game are played, each from a post that fits it. interlude.js walks the column through it, as through
// the open world of chapter I; this file is its life, served to interlude.js as window.DEPOT_HOOKS (the interface of
// world.js's WORLD_HOOKS: tod, marks, reset, steer, village, tick, compass, hint, order, and voice):
//   - Captain Le Jay gives the order of the day on a glass card: the next tutorial level, at its post. The compass, the
//     minimap and a mark over the view point to it; Halte at the post (or a click on its mark) opens the card again,
//     with «Començar». A level not yet due says so; a level won may be played again.
//   - The levels' own rules are untouched (LEVELS[0..9]): a level started here is the web's level, and its end card
//     offers «Tornar al dipòsit ▸» (#btnDepot), which brings the company back next to the post of the next order.
//   - The first entry: the company arrives at the Porte de France, Le Jay welcomes it, gives the first order, and the
//     hint teaches W A S D and the click on a mark.
//   - A living depot, without shops, errands, items, hunting or stats: townsfolk walking (and stepping aside from the
//     soldiers), the beasts at pasture, another company of the 9e drilling on the place d'armes by the École du peloton
//     (drill.js only: DRILL.march, DRILL.turnTo), the clock (an hour every ninety seconds), the light, the Angelus.
//   - After tutorial level 10, in the story mode: the closing (interlude.js §1) is played here, on the place d'armes,
//     and the company marches out by the road to Luxembourg into the open world (WORLD.enter). In the levels mode there
//     is no closing.
// The state is kept in localStorage «9e_depot_v1». «#depot» in the address opens the depot. window.DEPOT = { enter,
// back, info, done }.
(() => {
  'use strict';
  const ID = 'dep0', KEY = '9e_depot_v1';
  const tr = s => (typeof i18nTr === 'function' ? i18nTr(s) : s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const D = () => window.WALK_OPEN && window.WALK_OPEN[ID];
  const IL = () => window.INTERLUDE;
  const ST = () => IL().state;
  const inDepot = () => !!(typeof level !== 'undefined' && level && level.walk === ID && screen === 'game');
  const lc1 = s => s.charAt(0).toLowerCase() + s.slice(1);   // a place name inside a sentence: «els prats de l'est», “the eastern meadows”
  const pic = k => (window.PICTO && PICTO.svg ? PICTO.svg(k, 18) + ' ' : '');
  // an interface hint with no speaker (the keys the player must press are never put in Captain Le Jay's mouth)
  const hintNote = (html, ms) => { if (window.NOTE) NOTE(html, { ms }); else if (IL() && IL().sayNow) IL().sayNow('assenyala', html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(), ms); };

  // ---------- the state ----------
  const def = () => ({ hour: 9, pos: null, spawn: null, arrived: false, seenOrder: null, closing: false, closingDue: false, from: null, wp: null, calm: false });
  let S = def();
  try { S = Object.assign(def(), JSON.parse(localStorage.getItem(KEY) || '{}') || {}); } catch (e) { S = def(); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage may be blocked */ } };

  // ---------- the tutorial: which level is due ----------
  const won = i => !!(typeof PROG === 'object' && PROG.levels && LEVELS[i] && PROG.levels[LEVELS[i].n]);
  const TUT = () => { const n = []; for (let i = 0; i < 10 && i < LEVELS.length; i++) n.push(i); return n; };
  const due = () => { for (const i of TUT()) if (!won(i)) return i; return null; };
  const done = () => due() === null || !!S.closing;
  const postOf = i => { const d = D(); return d ? d.posts.find(p => p.i === i) : null; };
  // the places of the ten lessons (also when the depot's data is not loaded yet: the title screen's card asks)
  const PLACES = ['La plaça d\'armes', 'El clos de l\'altiplà', 'Els prats de l\'est', 'La clariana', 'El molí de la Chiers', 'El camp de tir', 'Els horts del sud', 'Els closos de l\'oest', 'El gual de la Chiers', 'El camp de maniobres'];
  const placeName = p => (p ? PLACES[p.i] || '' : '');
  // the date of the depot follows the lessons: October 1791 to April 1792
  const DATES = ['Octubre de 1791', 'Octubre de 1791', 'Novembre de 1791', 'Novembre de 1791', 'Desembre de 1791', 'Gener de 1792', 'Febrer de 1792', 'Febrer de 1792', 'Març de 1792', 'Abril de 1792'];
  const dateNow = () => { const d = due(); return d === null ? 'Abril de 1792' : DATES[d] || DATES[0]; };
  // Captain Le Jay's orders, one for each lesson (the lesson itself is the web's level, unchanged)
  const ORDERS = [
    'Primera lliçó, a la plaça d\'armes. Sortireu del pati tancat, passareu entre els carros i tornareu a formar.',
    'Segona lliçó, al clos de l\'altiplà, a llevant de la fortalesa: els oblics, el Tournez i el Par peloton. Passareu una porta en diagonal i girareu una cantonada sense trencar la línia.',
    'Tercera lliçó, als prats de l\'est: tot el que heu après, i aquest cop sense ajuda. Una porta en oblic, un camí estret en filera, i al final la línia ben alineada.',
    'Baixeu pel camí del bosc fins a la clariana. Allà fareu el Par peloton en ligne i la contremarche: el camí estret en filera, la línia en marxa i la companyia girada del tot.',
    'A la vall, a la carretera del molí, us esperen el sergent-major Louis i el chasseur Lefon. Hi ha tres bases. A cada una fareu alto i alineareu la companyia, i a la segona i la tercera, descansareu.',
    'Al camp de tir, sota la plaça. Carregareu el fusell de veritat i fareu foc contra un regiment austríac de fusta i palla. Feu com si fos de debò.',
    'Als horts del sud: foc recte i foc oblic. Dos regiments es giraran cap a vosaltres. Dispareu primer.',
    'Als closos de l\'oest: els tiradors. Obriu les files i avanceu disparant per cobrir la columna.',
    'Al gual de la Chiers, avui les ordres les doneu de viva veu. Quatre ordres senzilles, i foc quan tornin els austríacs.',
    'Al camp de maniobres, a la plana de l\'oest. Marxareu al costat d\'una altra companyia del 9e contra dos regiments, i us faré recarregar més de pressa.'
  ];
  const SIG = 'Capità Le Jay';

  // ---------- the interface: the order card, the HUD, the marks over the view ----------
  const css = document.createElement('style');
  css.textContent = `
    #dHud{position:fixed;left:20px;top:170px;z-index:5;display:none;width:300px;box-sizing:border-box;padding:10px 16px 12px;border-radius:14px}
    body.dpt #dHud{display:block} body.hud3off #dHud{display:none}
    #dHud .dt{font:italic 600 17px/1.15 var(--ghead);color:var(--ga)} #dHud .hr{font:700 11px var(--glab);letter-spacing:.08em;text-transform:uppercase;color:var(--gtm);margin:2px 0 8px}
    #dHud .ord{font:600 12.5px/1.3 var(--glab);color:var(--ga);padding:6px 8px;border-radius:8px;background:rgba(201,71,58,.16);border:1px solid rgba(226,104,90,.35)}
    #dHud .ord b{color:#e2685a} #dHud .ord.ok{background:rgba(47,107,58,.18);border-color:rgba(120,180,120,.4)} #dHud .ord.ok b{color:#7fbf7f}
    #dHud .kk{margin-top:8px;font:600 10.5px/1.5 var(--glab);color:var(--gtm)} #dHud kbd{font:700 10px var(--glab);padding:0 4px;border:1px solid var(--grule);border-radius:4px;color:var(--ga)}
    #dCard{position:fixed;inset:0;z-index:97;display:none;align-items:center;justify-content:center;background:rgba(14,20,40,.32)}
    #dCard.show{display:flex}
    #dCard .card{display:flex;gap:16px;align-items:flex-start;width:min(580px,calc(100vw - 32px));box-sizing:border-box;padding:18px 22px;border-radius:18px;max-height:calc(100vh - 40px);overflow:auto}
    #dCard .card img{width:96px;height:auto;flex:none;filter:drop-shadow(0 4px 8px rgba(0,0,0,.45))}
    #dCard .card .tx{flex:1;min-width:0}
    #dCard small.k{display:block;font:700 11px var(--glab);letter-spacing:.12em;text-transform:uppercase;color:var(--gtm)}
    #dCard h3{margin:.2rem 0 .55rem;font:italic 600 27px/1.08 var(--ghead);color:var(--ga)}
    #dCard p{margin:0 0 .65rem;font:500 15.5px/1.5 var(--glab);color:var(--gt)}
    #dCard .sig{text-align:right;font:italic 600 15px var(--ghead);color:var(--gtm)}
    #dCard .eff{font:600 13px/1.45 var(--glab);color:var(--gt);border:1px solid var(--grule);border-radius:10px;padding:7px 10px;margin:.1rem 0 .7rem;display:flex;gap:6px;align-items:flex-start}
    #dCard .eff svg{flex:none}
    #dCard .row{display:flex;gap:.6rem;justify-content:flex-end;flex-wrap:wrap;margin-top:.4rem}
    #dCard .row button{width:auto;padding:.5rem 1.2rem;font-size:.95rem}
    #dIcons{position:fixed;inset:0;pointer-events:none;z-index:4;overflow:hidden;display:none} body.dpt #dIcons{display:block}
    #dIcons i{position:absolute;left:0;top:0;font-style:normal;line-height:0;display:flex;flex-direction:column;align-items:center;pointer-events:auto;cursor:pointer;
      filter:drop-shadow(0 2px 4px rgba(0,0,0,.55)) drop-shadow(0 0 6px rgba(255,220,140,.55))}
    #dIcons i:hover{filter:drop-shadow(0 2px 4px rgba(0,0,0,.6)) drop-shadow(0 0 12px rgba(255,236,170,1))}
    #dIcons i.mis{filter:drop-shadow(0 2px 4px rgba(0,0,0,.6)) drop-shadow(0 0 9px rgba(255,90,70,.85))}
    #dIcons i small{display:block;font:700 11px var(--glab,sans-serif);color:#fff;text-shadow:0 1px 3px #000;text-align:center;margin-top:3px;white-space:nowrap}
    #dFade{position:fixed;inset:0;z-index:130;background:#0d0f14;opacity:0;pointer-events:none;transition:opacity .9s}
    #dFade.on{opacity:1}
    #endmsg #btnDepot{font-size:1rem;padding:.5rem 1.2rem}`;
  document.head.appendChild(css);
  const hud = document.createElement('div'); hud.id = 'dHud'; hud.className = 'g3';
  const card = document.createElement('div'); card.id = 'dCard'; card.innerHTML = '<div class="card g3p"></div>';
  const icons = document.createElement('div'); icons.id = 'dIcons';
  const fade = document.createElement('div'); fade.id = 'dFade';
  (document.getElementById('g3') || document.body).appendChild(hud);
  document.body.append(card, icons, fade);
  const cardOn = () => card.classList.contains('show');
  let cardClose = null;
  function openCard(pose, kicker, title, body, buttons, onClose) {
    const c = card.querySelector('.card');
    c.innerHTML = '<img alt="" src="' + (typeof AV === 'object' ? AV[pose] || AV.serios : '') + '"><div class="tx"><small class="k">' + kicker + '</small><h3>' + title + '</h3>' + body +
      '<div class="row">' + buttons.map(([t, a, main]) => '<button class="' + (main ? 'btn-main' : 'btn-sec') + '" type="button" data-a="' + a + '">' + t + '</button>').join('') + '</div></div>';
    card.classList.add('show'); cardClose = onClose || null; paused = true;
    SFX.chime && SFX.chime();
  }
  function closeCard(run = true) {
    if (!cardOn()) return; card.classList.remove('show'); paused = false; const f = cardClose; cardClose = null; if (run && f) f();
  }
  const ACT = {};
  card.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) { if (e.target === card) closeCard(); return; } const f = ACT[b.dataset.a]; if (f) f(); });
  ACT.close = () => closeCard();

  // the order of the day for lesson i (the one due, or one to play again)
  function orderCard(i, then, here) {
    const L = LEVELS[i], p = postOf(i), again = won(i);
    if (!again) { S.seenOrder = i; save(); }
    const body = '<p>' + tr(ORDERS[i] || '') + '</p><p class="sig">' + tr(SIG) + '</p>' +
      '<div class="eff">' + pic('order') + '<span>' + tr('Lliçó') + ' ' + L.n + ' · <b>' + tr(L.title) + '</b>' + (placeName(p) !== L.title ? ' · ' + tr(placeName(p)) : '') + '. ' +
      (here ? tr('Ja ets al lloc. Comença quan vulguis.') : tr('«Anar-hi» t\'hi porta ara mateix. Per anar-hi a peu, segueix l\'estrella vermella de la brúixola i del minimapa.')) + '</span></div>';
    const btns = here ? [[tr('Encara no'), 'close', false], [tr(again ? 'Tornar a fer la lliçó' : 'Començar') + ' ▸', 'go', true]] : [[tr('Hi anem a peu'), 'close', false], [tr('Anar-hi') + ' ▸', 'travel', true]];
    ACT.go = () => { closeCard(false); begin(i); };
    ACT.travel = () => { closeCard(false); if (!(!won(i) && i === due() && S.wx !== i && STORY_ON() && interval(i))) travel(i); };
    openCard(again ? 'aprova' : 'serios', tr('Ordre del dia') + ' · ' + tr(dateNow()), tr(L.title), body, btns, then);
  }
  function welcomeCard(then) {
    openCard('saluda', tr('Longwy') + ' · ' + tr('Octubre de 1791'), tr('Benvinguts al dipòsit del 9e'),
      '<p>' + tr('Chasseurs, som a la plaça forta de Longwy-Haut. Aquí dalt hi ha la plaça d\'armes, l\'església i les casernes, i a baix, Longwy-Bas, la Chiers i el camí de Luxemburg.') + '</p>' +
      '<p>' + tr(won(0) ? 'La primera lliçó ja l\'heu feta a la plaça d\'armes. Les altres nou les fareu pel dipòsit, cadascuna al seu lloc. Cada dia us donaré l\'ordre del dia, i quan sapigueu marxar, girar, carregar i fer foc, anirem a la frontera.' : 'Aquí aprendreu l\'ofici en deu lliçons, cadascuna al seu lloc. Cada dia us donaré l\'ordre del dia, i quan sapigueu marxar, girar, carregar i fer foc, anirem a la frontera.') + '</p><p class="sig">' + tr(SIG) + '</p>',
      [[tr('A les vostres ordres, capità') + ' ▸', 'close', true]], then);
  }
  function calmCard(then) {
    openCard('saluda', tr('Longwy') + ' · ' + tr('Abril de 1792'), tr('Benvinguts de nou a Longwy'),
      '<p>' + tr('Aquest és el dipòsit del 9e, on vau aprendre l\'ofici. La instrucció ja l\'heu acabada, però podeu tornar a fer qualsevol de les deu lliçons quan vulgueu.') + '</p><p class="sig">' + tr(SIG) + '</p>',
      [[tr('A les vostres ordres, capità'), 'close', true]], then);
  }
  function doneCard(then) {
    openCard('saluda', tr('Longwy') + ' · ' + tr('Abril de 1792'), tr('La instrucció s\'ha acabat'),
      '<p>' + tr('Ja sabeu tot el que us podia ensenyar. Podeu tornar a fer qualsevol de les deu lliçons quan vulgueu.') + '</p>' +
      '<p>' + tr('Quan estigueu a punt, agafarem el camí de Luxemburg cap a la frontera.') + '</p><p class="sig">' + tr(SIG) + '</p>', [[tr('A les vostres ordres, capità'), 'close', true]], then);
  }

  // ---------- the column: where it stands, and the walk to a mark ----------
  function head() { const T = ST().trail; return T ? T.pts[T.pts.length - 1] : [0, 0]; }
  function savePos() { const T = ST().trail; if (!T || T.pts.length < 2) return; const n = T.pts.length, a = T.pts[Math.max(0, n - 12)], b = T.pts[n - 1]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 1) S.pos = [a.slice(), b.slice()]; save(); }
  let GRAPH = null;
  function graph() {                                     // the roads as a graph (as world.js): their points, joined where two roads meet
    if (GRAPH && GRAPH.D === D()) return GRAPH;
    const d = D(), N = [], E = [], key = new Map();
    const node = (x, y) => { const k = Math.round(x * 2) + ',' + Math.round(y * 2); let i = key.get(k); if (i == null) { i = N.length; N.push([x, y]); E.push([]); key.set(k, i); } return i; };
    const link = (i, j) => { if (i === j || E[i].some(e => e[0] === j)) return; const L = Math.hypot(N[j][0] - N[i][0], N[j][1] - N[i][1]); E[i].push([j, L]); E[j].push([i, L]); };
    const ends = [];
    d.roads.forEach((r, ri) => { let prev = -1; r.pts.forEach((p, k) => { const i = node(p[0], p[1]); N[i].r = ri; if (prev >= 0) link(prev, i); prev = i; if (k === 0 || k === r.pts.length - 1) ends.push(i); }); });
    for (const i of ends) { let best = -1, bd = 14; N.forEach((q, j) => { if (q.r === N[i].r) return; const dd = Math.hypot(q[0] - N[i][0], q[1] - N[i][1]); if (dd < bd) { bd = dd; best = j; } }); if (best >= 0) link(i, best); }
    N.forEach((p, i) => N.forEach((q, j) => { if (j > i && q.r !== p.r && Math.hypot(q[0] - p[0], q[1] - p[1]) < 5) link(i, j); }));
    return GRAPH = { D: d, N, E };
  }
  // the legs that would cross something go round it on the walk's grid (pathfind.js; owner, 15 December 2026)
  const across = (from, to) => { const P = window.PATHF && IL() && PATHF.find(IL().g, from, to); if (P) return P;
    const L = roadRoute(from, to, true); if (L) return window.PATHF && IL() ? PATHF.repair(IL().g, L) : L;          // by the roads, however long
    const R = [from.slice(), to.slice()]; if (window.PATHF && IL() && !PATHF.open(IL().g, from, to, 0.6)) R.blind = true; return R; };   // no way there
  function route(from, to) {
    const R = roadRoute(from, to);
    return R && window.PATHF && IL() ? PATHF.repair(IL().g, R) : R || across(from, to);
  }
  function roadRoute(from, to, any) {
    const { N, E } = graph(), direct = Math.hypot(to[0] - from[0], to[1] - from[1]);
    if ((direct < 40 && !any) || !N.length) return null;
    const near = (x, y) => { let b = 0, bd = 1e9; N.forEach((q, i) => { const dd = Math.hypot(q[0] - x, q[1] - y); if (dd < bd) { bd = dd; b = i; } }); return b; };
    const a = near(from[0], from[1]), b = near(to[0], to[1]), dist = new Float64Array(N.length).fill(Infinity), prev = new Int32Array(N.length).fill(-1), seen = new Uint8Array(N.length);
    dist[a] = 0;
    for (;;) { let u = -1; for (let i = 0; i < N.length; i++) if (!seen[i] && (u < 0 || dist[i] < dist[u])) u = i; if (u < 0 || !isFinite(dist[u]) || u === b) break; seen[u] = 1;
      for (const [v, L] of E[u]) if (dist[u] + L < dist[v]) { dist[v] = dist[u] + L; prev[v] = u; } }
    if (!isFinite(dist[b])) return null;
    const P = []; for (let u = b; u >= 0; u = prev[u]) P.push(N[u]); P.reverse();
    // join the road on the segment the company stands by, and leave it on the segment by the goal
    const sd = (p, q, r) => { const dx = r[0] - q[0], dy = r[1] - q[1], L2 = dx * dx + dy * dy || 1, u = clamp(((p[0] - q[0]) * dx + (p[1] - q[1]) * dy) / L2, 0, 1); return Math.hypot(p[0] - q[0] - dx * u, p[1] - q[1] - dy * u); };
    let k0 = 0, kd = Math.hypot(P[0][0] - from[0], P[0][1] - from[1]);
    for (let k = 0; k < Math.min(10, P.length - 1); k++) { const dd = sd(from, P[k], P[k + 1]); if (dd < kd - 0.5) { kd = dd; k0 = k + 1; } }
    let k1 = P.length - 1, ke = Math.hypot(P[k1][0] - to[0], P[k1][1] - to[1]);
    for (let k = P.length - 1; k > Math.max(k0, P.length - 11); k--) { const dd = sd(to, P[k - 1], P[k]); if (dd < ke - 0.5) { ke = dd; k1 = k - 1; } }
    return [from.slice(), ...P.slice(k0, Math.max(k0, k1) + 1).map(p => [p[0], p[1]]), to.slice()];
  }
  const WP = { on: false, x: 0, y: 0, name: '', R: null, i: 0, walk: false, then: null, stuck: 0, mine: false, t0: 0 };
  function setWaypoint(x, y, name, then) {
    Object.assign(WP, { on: true, x, y, name: name || '', R: route(head(), [x, y]), i: 0, walk: true, then: then || null, stuck: 0, tries: 0, abouts: 0, about: false, aboutAt: null, mine: false, t0: performance.now() });
    if (WP.R.blind) { WP.walk = false; hintNote(tr('No hi ha camí fins allà: hi ha aigua, muralles o cases pel mig. Tria una altra marca.'), 6000); return; }
    setTimeout(() => { const c = ST().col; if (c && c.mode === 'halt' && WP.walk) { WP.t0 = performance.now(); IL().order('march'); } }, 60);
  }
  function clearWaypoint() { WP.on = false; WP.walk = false; WP.then = null; WP.R = null; }
  function steer(hd, h) {                               // the turn the head wants (−1…1), or null when the player steers
    if (!WP.on || !WP.walk || !WP.R) return null;
    const c = ST().col; if (!c) return null;
    return PATHF.follow(WP, hd, h, { col: c, code: ST().code, noWay: ST().noWay, order: k => IL().order(k), openAbout: () => IL().openAbout(), head,
      route: from => route(from, [WP.x, WP.y]), arriveR: 7, arrive,
      stuckSay: () => hintNote(tr('La companyia no pot passar per aquí. Gira amb <b>A</b> o <b>D</b>, o tria una altra marca.'), 6000) });
  }
  function arrive() {
    const then = WP.then; WP.walk = false; WP.mine = true; IL().order('halt');
    haltThen(() => { WP.mine = false; clearWaypoint(); if (then) then(); });
  }
  function haltThen(fn) {                               // halt, wait until the column stands, then do fn
    const c = ST().col; if (!c) return;
    if (c.mode !== 'halt') { WP.mine = true; IL().order('halt'); }
    const t0 = performance.now(), wait = () => { const k = ST().col; if (k && k.v < 0.02) { WP.mine = false; fn(); } else if (performance.now() - t0 < 8000) setTimeout(wait, 120); else WP.mine = false; };
    setTimeout(wait, 120);
  }

  // ---------- a lesson: begin it, and come back ----------
  function begin(i) {
    if (!LEVELS[i]) return;
    S.from = { i, prev: won(i) ? PROG.levels[LEVELS[i].n].at || 1 : null }; savePos();
    const hr = ((S.hour % 24) + 24) % 24; if (hr < 7.5 || hr >= 18) S.hour = 8;            // the drill is done by day: a lesson begun at dusk or at night is held the next morning at eight
    save();
    startLevel(i);
  }
  // what the last lesson started here left. The company stands where the lesson left it (owner, 16 December 2026: it
  // walks from one lesson to the next, it is never carried there): S.end, the lesson's end in the depot's coordinates,
  // becomes its trail in reset(); without it (a lesson left from the menu), the trail by the lesson's post.
  function settle() {
    const F = S.from; if (!F) return;
    const P = postOf(F.i); if (!P) return;                                   // the depot's data not loaded yet: settled on the next entry
    S.from = null;
    const L = LEVELS[F.i], cur = L && PROG.levels[L.n], win = !!cur && (cur.at || 1) !== F.prev, E = S.end;
    S.end = null;
    const here = E ? { end: E, or: P.spawn } : P.spawn;
    if (win) {
      const nx = due();
      if (F.i === 9 && window.STORY && STORY.mode !== 'levels' && !S.closing) { S.closingDue = true; S.spawn = D().closingAt || postOf(0).spawn; }
      else { S.spawn = here; if (nx !== null) S.after = nx; }
      S.hour = (S.hour + 3) % 24;                                             // a lesson takes some hours of the day
    } else S.spawn = here;
    S.justDone = F.i;                                                         // the company stands on that lesson's post: no replay offered till it has left it
    save();
  }
  // the trail of a company that ended a lesson at E = [x, y, heading]: its head where the lesson's centre was, its files
  // behind it, the way it faced (or the free way nearest to it: a lesson may end against a wall)
  function trailFrom(E, ok) {
    const g = IL().g; if (!g || !g.grid) return null;
    const free = ok || ((x, y) => x > 2 && y > 2 && x < g.W - 2 && y < g.H - 2 && !g.grid[Math.floor(y) * g.W + Math.floor(x)]);
    for (const dh of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI]) {
      const h = E[2] + dh, cx = Math.cos(h), cy = Math.sin(h); let ok = free(E[0], E[1]);
      for (let s = 1; ok && s <= 18; s++) ok = free(E[0] - cx * s, E[1] - cy * s);
      if (ok) return [[E[0] - cx * 18, E[1] - cy * 18], [E[0], E[1]]];
    }
    return null;
  }
  // A lesson may end inside its own enclosure (lesson 1: the small walled square, left by a lane a file wide), from
  // which the column has no way out: the ground it can reach is flooded from the road out of the depot (cells with a
  // metre free round them), and the column stands on the reached ground nearest to where the lesson ended.
  function outOf(E) {
    const g = IL().g, X = D().exit; if (!g || !g.grid || !X) return trailFrom(E);
    const W = g.W, H = g.H, G = g.grid, ok = (x, y) => x > 1 && y > 1 && x < W - 2 && y < H - 2 && !G[y * W + x] && !G[y * W + x - 1] && !G[y * W + x + 1] && !G[(y - 1) * W + x] && !G[(y + 1) * W + x];
    const F = new Uint8Array(W * H), Q = new Int32Array(W * H); let qh = 0, qt = 0;
    const sx = Math.floor(X.x), sy = Math.floor(X.y); if (!ok(sx, sy)) return trailFrom(E);
    F[sy * W + sx] = 1; Q[qt++] = sy * W + sx;
    while (qh < qt) { const u = Q[qh++], x = u % W, y = (u / W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, v = ny * W + nx; if (!F[v] && ok(nx, ny)) { F[v] = 1; Q[qt++] = v; } } }
    const reach = (x, y) => x >= 0 && y >= 0 && x < W && y < H && F[Math.floor(y) * W + Math.floor(x)] === 1;
    if (reach(E[0], E[1])) return trailFrom(E, reach) || trailFrom(E);
    let best = null, bd = 1e9; const ex = Math.floor(E[0]), ey = Math.floor(E[1]);
    for (let y = Math.max(0, ey - 60); y < Math.min(H, ey + 60); y++) for (let x = Math.max(0, ex - 60); x < Math.min(W, ex + 60); x++) {
      if (F[y * W + x] !== 1) continue; const d = (x - ex) * (x - ex) + (y - ey) * (y - ey); if (d < bd) { bd = d; best = [x + 0.5, y + 0.5]; } }
    if (!best) return trailFrom(E);
    const E2 = [best[0], best[1], E[2]];
    return trailFrom(E2, reach) || trailFrom(E2);
  }
  function enter() {
    // from a lesson of the depot the world stands built (lessons3d.js, web3d.js): no loading screen
    const fromLesson = typeof level !== 'undefined' && level && level.at && level.at.walk === ID;
    if (window.V3D_LOADSCR && !fromLesson && !(typeof level !== 'undefined' && level && level.walk === ID)) V3D_LOADSCR.show(ID);   // before the walk pack is fetched
    // settle() reads the depot's posts: after a first lesson played before the depot was ever opened, its data may not
    // be loaded yet
    const go = () => { settle(); startLevel(ID); };
    if (!D() && window.V3D_LOAD && V3D_LOAD.walkPack) V3D_LOAD.walkPack().then(go); else go();
  }
  function back() { enter(); }

  // ---------- the life of the depot ----------
  // the townsfolk walk their ways, turning before they walk; they step aside (facing the way they go) from the soldiers
  const FOLK = [];
  function folkBuild(civils) {
    for (const f of FOLK) { const k = civils.indexOf(f.c); if (k >= 0) civils.splice(k, 1); }   // a restart builds them anew
    FOLK.length = 0;
    const d = D(); let s = 31;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (const w of d.folk || []) {
      const P = w.pts, segs = []; let L = 0;
      for (let i = 0; i < P.length - (w.loop ? 0 : 1); i++) { const a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); segs.push([a, b, L, l]); L += l; }
      for (let k = 0; k < w.n; k++) {
        const c = { x: 0, y: 0, h: 0, uni: rnd() < 0.5 ? 'cvl' : 'cvb', sc: rnd() < 0.15 ? 0.72 : undefined };
        const f = { c, w, segs, L, s: rnd() * L, dir: w.loop ? 1 : rnd() < 0.5 ? 1 : -1, v: 1.05 + rnd() * 0.35, wait: rnd() * 4, aside: null, side: rnd() < 0.5 ? 1 : -1 };
        const p = at(f, f.s); c.x = p[0]; c.y = p[1]; c.h = p[2]; FOLK.push(f); civils.push(c);
      }
    }
  }
  function at(f, s) {
    if (f.w.loop) s = ((s % f.L) + f.L) % f.L; else s = clamp(s, 0, f.L);
    for (const [a, b, L0, l] of f.segs) if (s <= L0 + l + 1e-6) { const k = (s - L0) / l; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[1] - a[1], b[0] - a[0])]; }
    const [a, b] = f.segs[f.segs.length - 1]; return [b[0], b[1], Math.atan2(b[1] - a[1], b[0] - a[0])];
  }
  const free = (x, y) => { const g = IL().g; if (!g || !g.grid) return true; const xi = Math.floor(x), yi = Math.floor(y); if (xi < 0 || yi < 0 || xi >= g.W || yi >= g.H) return false; const v = g.grid[yi * g.W + xi]; return !v || v === 7; };
  function soldiersNear(x, y, r) {
    let best = null, bd = r;
    for (const m of co.members) { const d = Math.hypot(m.x - x, m.y - y); if (d < bd) { bd = d; best = m; } }
    for (const a of ALLY) for (const m of a.men || []) if (m.alive !== false) { const d = Math.hypot(m.x - x, m.y - y); if (d < bd) { bd = d; best = m; } }
    return best;
  }
  function walkTo(c, tx, ty, v, dt) {                   // turn first, then walk, facing the way he walks
    const want = Math.atan2(ty - c.y, tx - c.x), df = wrapA(want - c.h), d = Math.hypot(tx - c.x, ty - c.y);
    c.h = wrapA(c.h + clamp(df, -3.2 * dt, 3.2 * dt));
    if (Math.abs(wrapA(want - c.h)) < 0.35 && d > 0.05) { const st = Math.min(d, v * dt); c.x += Math.cos(c.h) * st; c.y += Math.sin(c.h) * st; }
    return d;
  }
  function folkTick(dt) {
    const hd = ST().hd || 0;
    for (const f of FOLK) {
      const c = f.c, m = soldiersNear(c.x, c.y, 4.2);
      if (m && !f.aside) {                              // step aside, off the soldiers' way, to the side away from the column
        const nx = -Math.sin(hd), ny = Math.cos(hd), sd = ((c.x - m.x) * nx + (c.y - m.y) * ny) >= 0 ? 1 : -1;
        for (const k of [sd, -sd]) for (const r of [3.2, 2.4]) { const x = c.x + nx * k * r, y = c.y + ny * k * r; if (free(x, y) && !soldiersNear(x, y, 1.6)) { f.aside = { x, y, t: 0 }; break; } if (f.aside) break; }
        if (!f.aside) f.aside = { x: c.x, y: c.y, t: 0 };
      }
      if (f.aside) {
        const d = Math.hypot(f.aside.x - c.x, f.aside.y - c.y);
        if (d > 0.1) walkTo(c, f.aside.x, f.aside.y, 1.5, dt);
        else if (m) { const want = Math.atan2(m.y - c.y, m.x - c.x); c.h = wrapA(c.h + clamp(wrapA(want - c.h), -2 * dt, 2 * dt)); }   // he watches the soldiers go by
        if (!soldiersNear(c.x, c.y, 5.5)) { f.aside.t += dt; if (f.aside.t > 1.2) { f.aside = null; f.back = true; } }
        continue;
      }
      if (f.wait > 0) { f.wait -= dt; continue; }
      const p = at(f, f.s);
      if (f.back) { if (walkTo(c, p[0], p[1], f.v, dt) > 0.3) continue; f.back = false; }
      const q = at(f, f.s + f.dir * 1.2);
      if (walkTo(c, q[0], q[1], f.v, dt) < 1.25) f.s += f.dir * f.v * dt;
      if (!f.w.loop && (f.s >= f.L || f.s <= 0)) { f.s = clamp(f.s, 0, f.L); f.dir = -f.dir; f.wait = 2 + Math.random() * 6; }
      else if (Math.random() < dt / 40) f.wait = 2 + Math.random() * 5;    // a word with a neighbour
    }
  }
  // the companies of the depot that drill: a line going round the corners, wheeling at each (drill.js). D().drill is
  // the company on the meadow north of the glacis; D().drills (17 December 2026, owner: «altres unitats fent instrucció a
  // la plaça») are the platoons of the 9e on the east half of the place d'armes, off lesson 1's square
  let DRS = [];
  function drillBuild() {
    DRS = [];
    if (typeof buildEnemy !== 'function') return;
    const all = [D().drill].concat(D().drills || []).filter(Boolean);
    all.forEach((d, j) => {
      const P = d.pts, k0 = d.k0 || 0, k1 = (k0 + 1) % P.length;
      const u = buildEnemy({ name: tr(j ? 'Una secció del 9e' : 'La companyia del dipòsit'), flag: '9e', cx: P[k0][0], cy: P[k0][1], h: Math.atan2(P[k1][1] - P[k0][1], P[k1][0] - P[k0][0]), nFiles: d.nFiles || 8 });
      Object.assign(u, { script: true, shoots: false, picket: true, rest: false });
      ALLY.push(u); DRS.push({ u, d, k: k1, k0, halt: d.halt0 || 0, laps: 0 });
    });
  }
  function drillTick(dt) {
    const hr = ((S.hour % 24) + 24) % 24;
    for (const DR of DRS) {
      if (!ALLY.includes(DR.u)) continue;
      const u = DR.u, P = DR.d.pts;
      if (hr < 7 || hr >= 19) { u.rest = true; continue; }   // no drill by night: it stands at rest
      if (DR.halt > 0) { DR.halt -= dt; u.rest = DR.halt > 1.5; continue; }
      u.rest = false;
      // it waits while our company stands before its front
      const c = Math.cos(u.h), s = Math.sin(u.h);
      const block = co.members.some(m => { const a = (m.x - u.cx) * c + (m.y - u.cy) * s, l = -(m.x - u.cx) * s + (m.y - u.cy) * c; return a > -0.5 && a < 4.5 && Math.abs(l) < 4.2; });
      if (block) continue;
      const t = P[DR.k], dl = DRILL.march(u, t[0], t[1], 'advance', dt, 0.25);
      if (dl <= 0.25) { DR.k = (DR.k + 1) % P.length; if (DR.k === (DR.k0 + 1) % P.length) { DR.laps++; DR.halt = DR.d.halt || 9; } }   // Halte at the end of each round, then En avant
    }
  }
  // the guard at the post of the order of the day
  function pickets() {
    const i = due(), p = i !== null ? postOf(i) : done() && !S.closing && STORY_ON() ? D().exit : null;
    if (!p || !p.guard || typeof buildEnemy !== 'function') return;
    ALLY.push(Object.assign(buildEnemy({ name: tr('La guàrdia'), flag: '9e', cx: p.guard[0], cy: p.guard[1], h: p.guard[2], nFiles: 4 }), { picket: true, shoots: false }));
  }
  const STORY_ON = () => !(window.STORY && STORY.mode === 'levels');
  // the Angelus from the tower of Saint-Dagobert: three strokes at six, at noon and at six in the evening
  let lastH = null, bellQ = [];
  function bellTick() {
    const h = Math.floor(S.hour), now = performance.now();
    if (lastH !== null && h !== lastH && (h === 6 || h === 12 || h === 18) && window.AMB && AMB.play) {
      const F = (D().forts || [])[0] || { x: 420, y: 350 }, t = head(), d = Math.hypot(F.x - t[0], F.y - 36 - t[1]), g = clamp(1 - (d - 40) / 360, 0.12, 1);   // the church's bell
      for (let k = 0; k < 3; k++) bellQ.push([now + k * 3200, g]);
    }
    lastH = h;
    while (bellQ.length && bellQ[0][0] <= now) { const [, g] = bellQ.shift(); try { AMB.play('bell', g); } catch (e) { /* no sound */ } }
  }

  // ---------- the posts near the head ----------
  let near = null, saidLock = {}, asked = false, saveT = 0, hudT = 0;
  function nearest(t) {
    let best = null;
    const all = D().posts.slice(); if (done() && STORY_ON() && !S.closing) all.push(Object.assign({ exit: true }, D().exit));
    const dp = postOf(due()); if (dp && Math.hypot(dp.x - t[0], dp.y - t[1]) < 22) return Object.assign({ d: Math.hypot(dp.x - t[0], dp.y - t[1]) }, dp);   // the post of the order first
    for (const p of all) { const d = Math.hypot(p.x - t[0], p.y - t[1]); if (!p.exit && p.i === S.justDone) { if (d > 30) S.justDone = null; else continue; }
      if (d < 22 && (!best || d < best.d)) best = Object.assign({ d }, p); }
    return best;
  }
  function act() {                                     // E, a click on a mark, or Halte at a post
    const t = head(), p = near || nearest(t);
    if (!p || p.d > 22) { hintNote(tr('Aquí no hi ha cap lliçó. L\'estrella vermella de la brúixola porta a la de l\'ordre del dia.'), 5000); return; }
    if (p.exit) return marchOutCard();
    const i = p.i, d = due();
    if (won(i) || i === d) return orderCard(i, null, true);
    const L = LEVELS[i];
    IL().sayNow('assenyala', tr('Aquí farem la lliçó') + ' ' + L.n + tr(', però encara no toca.') + (d !== null ? ' ' + tr('Avui l\'ordre és en un altre lloc:') + ' ' + lc1(tr(placeName(postOf(d)))) + '.' : ''), 6500);
  }
  function tick(dt, h) {
    const c = ST().col, moving = c && c.mode !== 'halt' && c.v > 0, n = ST().fast && moving ? 3 : 1;
    S.hour = (S.hour + dt * n / 90) % 24;
    folkTick(dt); drillTick(dt); bellTick();
    near = nearest(h);
    const halted = c && c.mode === 'halt' && c.v === 0;
    if (near && !near.exit) {
      const i = near.i, d = due();
      if (i !== d && !won(i) && !saidLock[i] && near.d < 16) {
        saidLock[i] = true; const L = LEVELS[i];
        IL().sayNow('assenyala', tr('Aquí farem la lliçó') + ' ' + L.n + tr(', però encara no toca.') + (d !== null ? ' ' + tr('Avui l\'ordre és en un altre lloc:') + ' ' + lc1(tr(placeName(postOf(d)))) + '.' : ''), 6500);
      }
      if ((i === d || won(i)) && halted && near.d < 12 && !asked && !WP.on && !cardOn()) { asked = true; orderCard(i, null, true); }
    } else if (near && near.exit && halted && near.d < 14 && !asked && !WP.on && !cardOn()) { asked = true; marchOutCard(); }
    if (!near || near.d > 14) asked = false;
    if (!near) saidLock = {};
    saveT += dt; if (saveT > 5) { saveT = 0; savePos(); }
    hudT -= dt; if (hudT <= 0) { hudT = 0.25; hudSync(); }
  }
  function hudSync() {
    const h = S.hour, t = head(), d = due(), p = d !== null ? postOf(d) : null, pl = D().places.filter(q => q.k === 'town').find(q => Math.hypot(q.x - t[0], q.y - t[1]) < q.r);
    const hh = String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor((h % 1) * 60)).padStart(2, '0');
    const ord = p ? '<div class="ord">★ <b>' + tr('Lliçó') + ' ' + LEVELS[d].n + '</b> · ' + esc(tr(LEVELS[d].title)) + (placeName(p) !== LEVELS[d].title ? ' · ' + esc(tr(placeName(p))) : '') + ' · ' + Math.round(Math.hypot(p.x - t[0], p.y - t[1]) / 10) * 10 + ' m</div>'
      : '<div class="ord ok">✓ <b>' + tr('Instrucció acabada') + '</b> · ' + tr(STORY_ON() && !S.closing ? 'el camí de Luxemburg porta a la frontera' : 'les deu lliçons es poden tornar a fer') + '</div>';
    const html = '<div class="dt">' + tr(dateNow()) + '</div><div class="hr">' + hh + ' · ' + esc(tr(pl ? pl.name : 'Longwy')) + '</div>' + ord +
      '<div class="kk"><kbd>W</kbd> ' + tr('marxar') + ' · <kbd>A</kbd><kbd>D</kbd> ' + tr('girar') + ' · <kbd>' + tr('Espai') + '</kbd> ' + tr('fer alto') + ' · <kbd>M</kbd> ' + tr('ordres') + ' · ' + tr('clic a una marca: anar-hi') + '</div>';
    if (hud._h !== html) { hud._h = html; hud.innerHTML = html; }
    const u = document.getElementById('ucard'), ur = u && getComputedStyle(u).display !== 'none' ? u.getBoundingClientRect() : null;
    if (ur && ur.height) { const tp = Math.round(ur.bottom + 10) + 'px'; if (hud.style.top !== tp) { hud.style.top = tp; hud.style.left = Math.round(ur.left) + 'px'; hud.style.width = Math.round(ur.width) + 'px'; } }
  }

  // ---------- the marks: over the view, on the minimap and on the compass ----------
  function markList(t, r) {
    const out = [], d = due();
    for (const p of D().posts) {
      if (Math.hypot(p.x - t[0], p.y - t[1]) > r) continue;
      if (p.i === d) out.push([p.x, p.y, 5, 'order', tr('Lliçó') + ' ' + LEVELS[p.i].n, 'mis', p]);
      else if (won(p.i)) out.push([p.x, p.y, 3.5, 'won', tr('Lliçó') + ' ' + LEVELS[p.i].n, '', p]);
    }
    if (done() && STORY_ON() && !S.closing) { const e = D().exit; if (Math.hypot(e.x - t[0], e.y - t[1]) < r) out.push([e.x, e.y, 5, 'order', tr('Cap a la frontera'), 'mis', Object.assign({ exit: true }, e)]); }
    return out;
  }
  function iconsTick() {
    requestAnimationFrame(iconsTick);
    const on = inDepot() && !paused && document.body.classList.contains('dpt') && !(window.V3D_STORY && V3D_STORY.on);
    if (!on) { if (icons.childElementCount) { icons.innerHTML = ''; icons._h = ''; } return; }
    const V = window.V3D_VIEW, K = window.V3D_KIT, cv = document.getElementById('c3d'); if (!V || !K || !cv || !D() || !ST().trail) return;
    const t = head(), r = K.viewRect ? K.viewRect() : cv.getBoundingClientRect(), v = new K.T3.Vector3();
    let html = '';
    for (const [x, y, hh, kd, lab, cls] of markList(t, 180)) {
      v.set(x, K.hgt(x, y) + hh, y).project(V.cam3); if (v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05) continue;
      const tt = 'translate(' + (r.left + (v.x + 1) / 2 * r.width).toFixed(0) + 'px,' + (r.top + (1 - v.y) / 2 * r.height).toFixed(0) + 'px) translate(-50%,-100%)';
      html += '<i class="' + cls + '" data-gx="' + x.toFixed(1) + '" data-gy="' + y.toFixed(1) + '" style="transform:' + tt + '">' + (window.PICTO ? PICTO.svg(kd, cls === 'mis' ? 40 : 32) : '★') + '<small>' + esc(lab) + '</small></i>';
    }
    if (icons._h !== html) { icons._h = html; icons.innerHTML = html; }
  }
  requestAnimationFrame(iconsTick);
  icons.addEventListener('click', e => {
    const m = e.target.closest('i[data-gx]'); if (!m || paused) return;
    const x = +m.dataset.gx, y = +m.dataset.gy, t = head(), o = markList(t, 400).find(q => Math.abs(q[0] - x) < 0.2 && Math.abs(q[1] - y) < 0.2); if (!o) return;
    const p = o[6];
    if (Math.hypot(x - t[0], y - t[1]) < 16) { near = Object.assign({ d: Math.hypot(x - t[0], y - t[1]) }, p); haltThen(act); return; }
    setWaypoint(x, y, p.exit ? 'El camí de Luxemburg' : placeName(p), () => { near = nearest(head()); act(); });
    hintNote(tr('De camí cap a:') + ' <b>' + esc(tr(p.exit ? 'El camí de Luxemburg' : placeName(p))) + '</b><small>' + tr('A, D o Espai: tornes a portar tu la companyia') + '</small>', 4200);
  });

  // ---------- the closing, and the march out to the frontier ----------
  const CLOSING = [
    ['serios', 'Capità Le Jay', 'Chasseurs! Fa mesos que us ensenyo a marxar, a girar, a carregar i a fer foc, aquí a Longwy.'],
    ['saluda', 'Capità Le Jay', 'Ja no sou reclutes. Ara sou chasseurs del 9e, i a la frontera ens espera la guerra. Vive le 9e!'],
    ['biberon_somriu', 'Biberon', 'Som-hi, chasseur! Pel camí de Luxemburg t\'explico el que se sap de la frontera.']
  ];
  function closingPlay() {
    if (typeof storyPlay !== 'function') return marchOut();
    S.closingDue = false; save();
    storyPlay({ lines: CLOSING, head: 'Longwy · abril de 1792', title: 'Cap a la frontera', btn: 'Marxar cap a la frontera ▸', onGo: marchOut });
  }
  function marchOutCard() {
    openCard('serios', tr('Longwy') + ' · ' + tr(dateNow()), tr('Cap a la frontera'), '<p>' + tr('Agafarem el camí de Luxemburg cap a la frontera. Allà comença la campanya.') + '</p><p class="sig">' + tr(SIG) + '</p>' +
      '<div class="eff">' + pic('order') + '<span>' + tr('Les lliçons es poden tornar a fer des del menú Nivells.') + '</span></div>',
      [[tr('Encara no'), 'close', false], [tr('Marxar cap a la frontera') + ' ▸', 'out', true]]);
    ACT.out = () => { closeCard(false); marchOut(); };
  }
  // ---------- from one lesson's post to the next: a fade to black (owner, 17 December 2026) ----------
  // «entre capitol i capitol del tutorial he de caminar un porron … quan surti de la porta, fosa a negre i et mogui a la
  // seguent zona»: the company sets off towards the next post for a few seconds, the view fades to black, and it
  // stands at that post, where Le Jay's order card is open. now: the screen is black already (the filmed start after
  // lesson 1, opening.js), so no fade in.
  let travelling = null;
  function travel(i, now) {
    const p = postOf(i); if (!p || !p.spawn || !inDepot()) return false;
    if (cardOn()) closeCard(false);
    const tk = travelling = {};
    if (now) { fade.style.transition = 'none'; fade.classList.add('on'); void fade.offsetWidth; fade.style.transition = ''; }
    else fade.classList.add('on');
    setTimeout(() => {
      if (travelling !== tk) return;
      if (!inDepot()) { travelling = null; fade.classList.remove('on'); return; }
      seatAt(i);
      if (typeof centreCam === 'function') centreCam();
      setTimeout(() => {
        if (travelling !== tk) return; travelling = null;
        fade.classList.remove('on');
        if (inDepot()) setTimeout(() => { if (inDepot() && !cardOn()) { near = nearest(head()); orderCard(i, null, true); } }, 700);
      }, 350);
    }, now ? 60 : 950);
    return true;
  }
  // ---------- the interval between two lessons (owner, 17 December 2026) ----------
  // «vull que et pensis MOLT BE com fer el joc millor en aquest ambit»: between two lessons weeks pass (October 1791 to
  // April 1792). A filmed interval (opening.js, OPENING.interval) shows it: the column marching off, a flight over
  // Longwy to the next place with the time gone by and the season's weather while Biberon remembers, and a crane down
  // onto the company formed at the next post, where Le Jay gives the order. It plays once per lesson (S.wx: the season
  // reached); a skip lands in the same place. Revisits and lessons already seen go by the fade (travel).
  // The season's weather while each lesson is due (view only: level.wx, web3d.js; never level.rain, which the open
  // world's company feels): grey (overcast), mist, rain.
  const WX = [null, null, { mist: 0.6 }, { grey: 0.5 }, { grey: 0.6, mist: 0.25 }, { grey: 0.15 }, { grey: 0.4 }, { mist: 0.45 }, { rain: 1 }, null];
  function applyWx() { if (inDepot() || (typeof level !== 'undefined' && level && level.walk === ID)) level.wx = S.wx != null ? WX[S.wx] || null : null; }
  function seatAt(i) {                                  // the company formed at lesson i's post, facing it
    const p = postOf(i); if (!p || !p.spawn) return false;
    clearWaypoint(); IL().seat(p.spawn.slice(-2)); S.justDone = null; savePos();
    near = null; saidLock = {}; asked = true;
    return true;
  }
  function interval(i) {
    if (!window.OPENING || !OPENING.interval || !postOf(i) || !inDepot() || S.wx === i) return false;   // once per lesson
    return OPENING.interval(i, {
      seat() { seatAt(i); S.wx = i; S.seenOrder = i; S.hour = 8.4; save(); applyWx(); },
      done(skipped) {
        if (!inDepot()) return;
        if (skipped) { fade.style.transition = 'none'; fade.classList.add('on'); void fade.offsetWidth; fade.style.transition = ''; setTimeout(() => fade.classList.remove('on'), 60); }
        if (typeof centreCam === 'function') centreCam();
        setTimeout(() => { if (inDepot() && !cardOn()) { near = nearest(head()); orderCard(i, null, true); } }, skipped ? 900 : 350);
      }
    });
  }

  let marching = null;
  function marchOut() {
    fade.classList.add('on');
    setTimeout(() => {
      const d = D(), P = d.marchOut;
      if (!inDepot()) { fade.classList.remove('on'); return; }
      IL().seat(P.slice(0, 2)); clearWaypoint();
      setWaypoint(P[P.length - 1][0], P[P.length - 1][1], 'El camí de Luxemburg', null);
      marching = performance.now();
      fade.classList.remove('on');
      if (typeof centreCam === 'function') centreCam();
      setTimeout(() => {
        fade.classList.add('on');
        setTimeout(() => {
          S.closing = true; S.pos = null; S.spawn = null; save(); marching = null; fade.classList.remove('on');
          if (window.WORLD && WORLD.enter) WORLD.enter(); else showScreen('title');
        }, 1000);
      }, 6500);
    }, 950);
  }

  // ---------- the hooks interlude.js calls ----------
  const LABELS = {};
  function panelLabels(on) {
    const pn = document.getElementById('intl3'); if (!pn) return;
    for (const k of ['journal', 'skip', 'ask']) {
      const b = pn.querySelector('[data-o="' + k + '"]'); if (!b) continue;
      if (!LABELS[k]) LABELS[k] = { l: b.querySelector('.l') && b.querySelector('.l').textContent, kb: b.querySelector('kbd') && b.querySelector('kbd').textContent, disp: b.style.display };
      if (on) {
        if (k === 'journal') { b.querySelector('.l').textContent = tr('Ordres'); b.querySelector('kbd').textContent = 'M'; }
        else b.style.display = 'none';
      } else { if (b.querySelector('.l')) b.querySelector('.l').textContent = LABELS[k].l; if (b.querySelector('kbd')) b.querySelector('kbd').textContent = LABELS[k].kb; b.style.display = LABELS[k].disp || ''; }
    }
  }
  const VOICE = { biberon: 'serios', biberon_assenyala: 'assenyala', biberon_somriu: 'aprova' };
  window.DEPOT_HOOKS = {
    steer,
    voice: pose => [VOICE[pose] || (typeof AV === 'object' && AV[pose] ? pose : 'serios'), 'Capità Le Jay'],
    reset(g) {
      const d = D(); d.date = dateNow();
      // a player who finished the tutorial before the depot existed enters a calm depot: no closing scene, no guard
      // on the road out, every lesson to be played again
      if (!S.arrived && due() === null) { S.closing = true; S.calm = true; }
      ALLY.length = 0; pickets(); drillBuild();
      if (level && level.civils) folkBuild(level.civils);
      clearWaypoint(); near = null; saidLock = {}; asked = true; lastH = Math.floor(S.hour);   // no card at once: reset's own, below
      // where the company stands: back from a lesson, its saved place, or the gate on the first entry
      let pts = null; const first = !S.arrived;
      if (S.closingDue) pts = D().closingAt || postOf(0).spawn;
      else if (S.spawn && S.spawn.end) pts = outOf(S.spawn.end) || S.spawn.or;
      else if (S.spawn) pts = S.spawn;
      else if (S.pos) pts = S.pos;
      else pts = d.start;
      S.spawn = null;
      IL().seat(pts); savePos();
      if (S.wx == null) S.wx = S.arrived ? due() : 0;  // a depot saved before the seasons: the season of the lesson due
      applyWx();
      document.body.classList.add('dpt');
      panelLabels(true);
      hud._h = ''; hudSync();
      setTimeout(() => {
        if (!inDepot()) return;
        if (S.closingDue) return closingPlay();
        const nx = due(), go = () => { if (nx !== null && S.seenOrder !== nx) orderCard(nx, hint1, false); };
        const hint1 = () => { if (first) hintNote(tr('Marxa amb <b>W</b>, gira amb <b>A</b> i <b>D</b> i fes alto amb <b>Espai</b>. També pots clicar l\'estrella vermella, i la companyia hi anirà tota sola.'), 11000); };
        if (first && S.calm) { S.arrived = true; S.seenDone = true; save(); return calmCard(); }
        if (first) {
          S.arrived = true; save();
          // after lesson 1 in the story: no welcome card and no order card, but a filmed start towards the next post (opening.js)
          const free = S.go === 'free'; S.go = null; S.after = null; save();
          if (won(0) && nx !== null && STORY_ON() && !free && interval(nx)) return;
          welcomeCard(free ? null : go); return;
        }
        if (S.after != null) {                         // just back from a victory: the next order, at once if its post is near
          const a = S.after, free = S.go === 'free'; S.after = null; S.go = null; save();
          if (free) return IL().sayNow('assenyala', 'Teniu el dipòsit per a vosaltres. Quan vulgueu, passeu a buscar l\'ordre del dia.', 8000);
          if (STORY_ON() && interval(a)) return;
          const p = postOf(a), t = head();
          if (p && Math.hypot(p.x - t[0], p.y - t[1]) < 40) return orderCard(a, null, true);
          return travel(a);
        }
        if (nx === null && !S.seenDone) { S.seenDone = true; save(); return doneCard(); }
        go();
      }, 1100);
      if (typeof centreCam === 'function') setTimeout(() => { if (inDepot()) centreCam(); }, 50);
    },
    tick,
    tod: () => ((S.hour % 24) + 24) % 24,
    hint() {
      const c = ST().col, t = head(), d = due(), p = d !== null ? postOf(d) : null;
      if (marching) return tr('El 9e marxa cap a la frontera.');
      if (near && !near.exit && (near.i === d || won(near.i)) && near.d < 14) return tr('Ordena <b>Halte</b> (Espai) aquí per començar la lliçó') + ' ' + LEVELS[near.i].n + '.';
      if (near && near.exit && near.d < 16) return tr('Ordena <b>Halte</b> (Espai) per marxar cap a la frontera.');
      if (WP.on && WP.walk) return tr('De camí cap a:') + ' <b>' + esc(tr(WP.name)) + '</b> · ' + Math.round(Math.hypot(WP.x - t[0], WP.y - t[1]) / 10) * 10 + ' m · ' + tr('A, D o Espai: tornes a portar tu la companyia');
      if (c && c.mode === 'halt') return tr('Marxa amb <b>W</b> · gira amb <b>A</b> i <b>D</b> · alto amb <b>Espai</b> · ordres <b>M</b> · clica l\'estrella per anar-hi.');
      if (p) return '★ ' + esc(tr(placeName(p))) + ': <b>' + Math.round(Math.hypot(p.x - t[0], p.y - t[1])) + ' m</b>' + (ST().fast ? ' · ' + tr('marxa ràpida ×3') : '');
      return tr('La instrucció s\'ha acabat: cada lliçó es pot tornar a fer.');
    },
    marks() {
      const out = [], d = D(), x = due();
      for (const p of d.places) if (!p.quiet && p.k === 'town') out.push({ x: p.x, y: p.y, t: tr(p.name), k: 'town' });
      for (const p of d.posts) out.push({ x: p.x, y: p.y, t: p.i === x ? tr(placeName(p)) : '', k: p.i === x ? 'dest' : won(p.i) ? 'done' : 'lock' });
      if (done() && STORY_ON() && !S.closing) out.push({ x: d.exit.x, y: d.exit.y, t: tr('Cap a la frontera'), k: 'dest' });
      if (WP.on) out.push({ x: WP.x, y: WP.y, t: tr(WP.name), k: 'wp', ico: 'waypoint', px: 17, rim: true });
      return out;
    },
    compass(t) {
      const out = [], x = due(), p = x !== null ? postOf(x) : null;
      if (p) out.push(['x', '★ ' + tr(placeName(p)), Math.atan2(p.y - t[1], p.x - t[0]), Math.hypot(p.x - t[0], p.y - t[1])]);
      else if (STORY_ON() && !S.closing) { const e = D().exit; out.push(['x', '★ ' + tr('Cap a la frontera'), Math.atan2(e.y - t[1], e.x - t[0]), Math.hypot(e.x - t[0], e.y - t[1])]); }
      return out;
    },
    order(k) {
      if (k === 'journal' || k === 'skip') { const x = due(); if (x !== null) orderCard(x, null, !!(near && near.i === x && near.d < 14)); else doneCard(); return true; }
      if (k === 'act') { act(); return true; }
      if (k === 'ask' || k === 'jour' || k === 'camp' || k === 'company' || k === 'diary' || k === 'stores' || k === 'finds') return true;   // none of these in the depot
      return false;
    },
    village() { },   // out of a narrow street the column takes the ordered pace again (interlude.js, paceFiles)
    // A, D or Space (interlude.js asks on every press) take the column back from a walk to a mark at once (the same in
    // the open world: world.js)
    over(ctx, M) { if (WP.on && window.MARK3D) MARK3D.ring(ctx, M, WP.x, WP.y, 3, 'go', { on: WP.walk }); },   // the mark walked to, on the ground
    takeBack() { if (!WP.walk) return; WP.walk = false; WP.about = false; WP.mine = false; hintNote(tr('Tornes a portar tu la companyia.'), 2200); }
  };

  // a click on the ground in the view: the column marches there (pathfind.js); a right click stops the walk to it
  PATHF.groundClicks(
    () => inDepot() && !paused && !cardOn() && !(IL().chapOn && IL().chapOn()),
    () => false,
    (x, y) => { const g = IL().g, t = head(); if (!g || x < 2 || y < 2 || x > g.W - 2 || y > g.H - 2 || Math.hypot(x - t[0], y - t[1]) < 6) return; setWaypoint(x, y, '', null); },
    () => { if (WP.on) { clearWaypoint(); hintNote(tr('Tornes a portar tu la companyia.'), 2000); } });

  // the keys of the depot's cards (the game is paused while one is open)
  addEventListener('keydown', e => {
    if (!inDepot() || !cardOn()) return;
    const k = (e.key || '').toLowerCase();
    if (k === 'escape') closeCard();
    else if (k === 'enter' || k === ' ') { const b = card.querySelector('.btn-main'); if (b) b.click(); }
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);

  // ---------- into a lesson and back ----------
  const _start = startLevel;
  startLevel = function (i) {
    if (i !== ID) panelLabels(false);
    if (i !== ID && cardOn()) closeCard(false);
    const r = _start.apply(this, arguments);
    document.body.classList.toggle('dpt', inDepot());
    if (S.from && i === S.from.i && level && !(window.STORY && STORY.mode === 'levels')) level.wx = WX[i] || null;   // the lesson in the season's weather (view only)
    return r;
  };
  const _show = showScreen;
  showScreen = function (name) { if (name !== 'game') { document.body.classList.remove('dpt'); panelLabels(false); if (cardOn()) closeCard(false); } return _show.apply(this, arguments); };
  // the end card of a lesson started here: «Tornar al dipòsit ▸» (story.js hides it in the levels mode)
  const bd = document.createElement('button'); bd.id = 'btnDepot'; bd.className = 'btn-main'; bd.type = 'button'; bd.style.display = 'none';
  { const nb = document.getElementById('btnNext'); if (nb) nb.parentNode.insertBefore(bd, nb); else document.querySelector('#endmsg .row').appendChild(bd); }
  // and, after a first win with a lesson still to come, «Explorar el dipòsit»: back in the depot where the lesson ended,
  // with no interval and no order card (owner, 17 December 2026: the names must not be confused: one goes on to the
  // next lesson, the other stays free in the depot)
  const bx = document.createElement('button'); bx.id = 'btnDepotFree'; bx.className = 'btn-sec'; bx.type = 'button'; bx.style.display = 'none';
  bd.parentNode.insertBefore(bx, bd);
  bd.onclick = () => { S.go = 'next'; save(); back(); };
  bx.onclick = () => { S.go = 'free'; save(); back(); };
  // (watched on the card itself: a lesson's end may come from its steps as well as from checkLevel)
  const em = document.getElementById('endmsg');
  let emOn = em.classList.contains('show');
  new MutationObserver(() => {
    const now = em.classList.contains('show'); if (now === emOn) return; emOn = now; if (!now) return;
    const on = !!(S.from && curLevel === S.from.i) && !(window.STORY && STORY.mode === 'levels');
    if (on && window.LESSONS3D && co && co.members.length) {             // where the lesson left the company, in the depot
      const P = LESSONS3D.PLACES[S.from.i], c = unitCentre(); let sx = 0, sy = 0;
      for (const m of co.members) { sx += Math.cos(m.h || 0); sy += Math.sin(m.h || 0); }
      if (P) { S.end = [c.x + P.ox, c.y + P.oy, Math.atan2(sy, sx)]; save(); }
    }
    bd.style.display = on ? '' : 'none';
    // the labels: a first win with a lesson to come → «Lliçó següent ▸» and «Explorar el dipòsit»; the last lesson →
    // «Cap a la frontera ▸» (the closing); a lesson lost or played again → «Tornar al dipòsit ▸»
    const L = LEVELS[S.from ? S.from.i : -1], cur = L && PROG.levels[L.n], win = !!(on && cur && (cur.at || 1) !== S.from.prev);
    const last = on && S.from.i === 9, more = win && S.from.prev == null && !last;
    bx.style.display = more ? '' : 'none';
    if (on) {
      bd.textContent = tr(more ? 'Lliçó següent' : win && last ? 'Cap a la frontera' : 'Tornar al dipòsit') + ' ▸';
      bx.textContent = tr('Explorar el dipòsit');
      const st = document.getElementById('btnStory'); if (st) st.style.display = 'none';
    }
  }).observe(em, { attributes: true, attributeFilter: ['class'] });

  // «#depot» in the address opens the depot
  const hashGo = () => { if (/^#depot\b/.test(location.hash)) setTimeout(() => { if (typeof screen === 'undefined' || screen !== 'game' || !inDepot()) enter(); }, 300); };
  addEventListener('v3d-ready', hashGo, { once: true });
  addEventListener('hashchange', hashGo);

  window.DEPOT = {
    enter, back, done, begin, won,
    info: () => { const d = due(), p = d !== null ? postOf(d) : null; return { place: 'Dipòsit de Longwy', date: dateNow(), hour: S.hour, order: d !== null ? LEVELS[d].n + '. ' + LEVELS[d].title : 'Instrucció acabada', orderPlace: p ? placeName(p) : null, sig: SIG }; },
    state: () => S, due, save, orderCard, marchOut, travel, interval, dateOf: i => tr(DATES[i] || DATES[0]), WX, closingPlay, waypoint: { set: setWaypoint, state: WP }, postOf, placeName: p => tr(placeName(p))
  };
})();
