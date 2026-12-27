// 9e Simulator · web3d prototype: the end of the tutorial and the walking interludes (owner, 2 December 2026).
//
// 1. The tutorial's closing. When the last lesson is won, the end card offers "Continuar": a short scene round the
//    company (letterbox, slow orbit), where Captain Le Jay says the troop is formed and Biberon introduces himself. It
//    ends with a choice: walk to Philippeville or go straight to the campaign map. The history is told on the road.
// 2. The walks between the levels of the campaign (campaign/cap01-walks.js: one route before each level), with no
//    fighting. The company marches by files on the road, two men abreast, and follows the road by itself (drill.js,
//    DRILL.road*: each file turns where the file ahead turned, nobody walks backwards). The player gives the orders of
//    the march (EdP 62: Pas de route – Marche, Serrez vos rangs – Marche, Halte, Halte – Repos), the arm orders
//    (Portez armes, L'arme au bras, L'arme sur l'épaule droite, L'arme à volonté), and may have the company sing or ask
//    Biberon questions. Marquez le pas is never an order: at the narrow street of the village the head marks time until
//    the files are closed. Biberon tells the campaign along the road. Each route's country is built from its seed: a
//    village, a river with a stone bridge (or a canal), farms, mills, beasts, a wagon and a messenger on the road, and a
//    town or a camp at the end, with its guard.
// The texts are in Catalan, the game's source language; the English is in i18n/en.json.
(() => {
  'use strict';
  const tr = s => (typeof i18nTr === 'function' ? i18nTr(s) : s);
  const lc1 = s => s.charAt(0).toLowerCase() + s.slice(1);   // a name inside a sentence
  const lerp = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k);

  // ======================================================================================================
  // 1. The closing scene of the tutorial
  // ======================================================================================================
  const STORY = [
    ['serios', 'Capità Le Jay', 'Chasseurs! Fa mesos que us ensenyo a marxar, a girar, a carregar i a fer foc.'],
    ['saluda', 'Capità Le Jay', 'Ja no sou reclutes. Ara sou chasseurs del 9e. Vive le 9e!'],
    ['biberon_somriu', 'Biberon', 'Jo sóc en Biberon. Fins a Philippeville hi ha un bon tros a peu. Si vols, pel camí t\'explico d\'on venim.']
  ];
  const LINE_T = 7.5;
  const S = { on: false, cam: null, t: 0, i: -1, last: 0, raf: 0, a0: 0, c: null, choice: false };
  window.V3D_STORY = S;

  const css = document.createElement('style');
  css.textContent = `
    body.story > *:not(#c3d):not(#story):not(script):not(style){visibility:hidden !important;}
    #story{position:fixed;inset:0;z-index:121;display:none;cursor:pointer;}
    body.story #story{display:block;}
    #story .bar{position:absolute;left:0;right:0;background:#0d0f14;}
    #story .bar.t{top:0;height:11vh;} #story .bar.b{bottom:0;height:21vh;}
    #story .head{position:absolute;top:0;left:0;right:0;height:11vh;display:flex;flex-direction:column;justify-content:center;
      padding:0 max(16px,4vw);color:#e9e2cf;font-family:var(--label,inherit);}
    #story .head small{font-size:.78rem;letter-spacing:.14em;text-transform:uppercase;opacity:.7;}
    #story .head b{font-family:var(--display,Georgia,serif);font-weight:400;font-size:clamp(1.2rem,2.6vw,1.8rem);}
    #story .line{position:absolute;bottom:0;left:0;right:0;height:21vh;display:flex;align-items:flex-end;gap:clamp(10px,2vw,24px);
      padding:0 max(16px,6vw) 2.2vh;box-sizing:border-box;transition:opacity .45s;}
    #story .line img{height:min(30vh,240px);width:auto;flex:0 0 auto;filter:drop-shadow(0 4px 8px rgba(0,0,0,.5));}
    #story .line div{flex:1;min-width:0;align-self:center;color:#f5efe0;padding-top:1vh;}
    #story .line b{display:block;font-family:var(--label,inherit);font-size:.8rem;letter-spacing:.12em;text-transform:uppercase;color:#d9b24a;margin-bottom:.3rem;}
    #story .line p{margin:0;font-family:var(--display,Georgia,serif);font-size:clamp(1rem,2.2vw,1.5rem);line-height:1.32;}
    #story .fade{position:absolute;inset:0;background:#0d0f14;pointer-events:none;opacity:1;transition:opacity 1s;}
    #story .skip{position:absolute;right:max(16px,3vw);top:calc(11vh + 14px);background:rgba(13,15,20,.55);color:#e9e2cf;
      border:1px solid rgba(233,226,207,.45);border-radius:4px;padding:.35rem .8rem;font:inherit;font-size:.85rem;cursor:pointer;}
    #story .pick{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);display:none;flex-direction:column;align-items:center;gap:.7rem;
      background:rgba(13,15,20,.78);border:1px solid rgba(233,226,207,.35);border-radius:8px;padding:1.3rem 1.6rem;color:#f5efe0;cursor:default;
      width:min(440px,calc(100vw - 32px));box-sizing:border-box;text-align:center;}
    #story.choice .pick{display:flex;} #story.choice .skip{display:none;}
    #story .pick h4{margin:0 0 .2rem;font-family:var(--display,Georgia,serif);font-weight:400;font-size:1.45rem;}
    #story .pick button{width:100%;}
    #story .pick small{opacity:.7;font-size:.82rem;}
    #endmsg #btnStory{font-size:1rem;padding:.5rem 1.4rem;}`;
  document.head.appendChild(css);
  const el = document.createElement('div'); el.id = 'story';
  el.innerHTML = '<div class="bar t"></div><div class="bar b"></div><div class="head"><small>Abril de 1792</small><b>El 9e bataillon de chasseurs</b></div>' +
    '<div class="line"><img alt=""><div><b></b><p></p></div></div><button class="skip" type="button">Saltar ▸</button>' +
    '<div class="pick"><h4>Cap a Philippeville</h4><button class="btn-main" type="button" data-go="walk">Caminar fins a Philippeville</button>' +
    '<small>Uns minuts de camí, amb en Biberon</small><button class="btn-sec" type="button" data-go="map">Sortir a l\'inici</button></div><div class="fade"></div>';
  document.body.appendChild(el);
  const lineEl = el.querySelector('.line'), fadeEl = el.querySelector('.fade');

  function storyLine(i) {
    S.i = i; S.lineT = S.t;
    const [pose, who, text] = LN[i];
    lineEl.style.opacity = 0;
    setTimeout(() => {
      if (S.i !== i) return;
      lineEl.querySelector('img').src = AV[pose]; lineEl.querySelector('b').textContent = tr(who); lineEl.querySelector('p').textContent = tr(text);
      lineEl.style.opacity = 1;
    }, 260);
  }
  function storyChoice() { if (S.i !== LN.length - 1) storyLine(LN.length - 1); S.choice = true; el.classList.add('choice'); }   // Biberon's question stays below the choice
  function storyNext() { if (S.choice) return; if (S.i + 1 < LN.length) storyLine(S.i + 1); else storyChoice(); }
  function storyAim() {                      // a slow orbit round the company, closing in for the captain, wider for Biberon
    const c = S.c, bib = S.i >= 2, a = S.a0 + S.t * 0.06, k = ease(Math.min(1, S.t / 12));
    const R = bib ? lerp(14, 21, ease(Math.min(1, (S.t - 2 * LINE_T) / 6))) : lerp(22, 13, k), h = bib ? 6.5 : lerp(9, 3.4, k);
    S.cam = { px: c.x + Math.cos(a) * R, pz: c.y + Math.sin(a) * R, ph: h, ax: c.x, az: c.y, ah: 1.25, fov: 42 };
  }
  function storyFrame(now) {
    if (!S.on) return;
    const dt = Math.min(0.05, (now - S.last) / 1000); S.last = now; S.t += dt;
    if (!S.choice && S.t - S.lineT > LINE_T) storyNext();
    storyAim();
    S.raf = requestAnimationFrame(storyFrame);
  }
  // The depot (depot.js) plays the closing in Longwy with its own lines, head and one button: opts = { lines, head,
  // title, btn, onGo }. Without opts, the scene is the one above, with its choice of the walk or the campaign map.
  let LN = STORY, GO = null;
  const pickEl = el.querySelector('.pick'), PICK0 = pickEl.innerHTML, HEAD0 = el.querySelector('.head small').textContent;
  function storyPlay(opts) {
    if (!level || typeof unitCentre !== 'function') return;
    const o = opts && opts.lines ? opts : null;
    LN = o ? o.lines : STORY; GO = o ? o.onGo || null : null;
    el.querySelector('.head small').textContent = tr(o && o.head ? o.head : HEAD0);
    pickEl.innerHTML = PICK0;
    if (o) { pickEl.querySelector('h4').textContent = tr(o.title || ''); pickEl.querySelector('[data-go="walk"]').textContent = tr(o.btn || 'Continuar ▸');
      for (const q of pickEl.querySelectorAll('small, [data-go="map"]')) q.remove(); }
    pickBind();
    document.getElementById('endmsg').classList.remove('show');
    document.getElementById('reac').classList.remove('show');
    const c = unitCentre(), h = co.members.length ? co.members[0].h : 0;
    Object.assign(S, { on: true, t: 0, i: -1, c, a0: h + 0.6, last: performance.now(), choice: false });
    el.classList.remove('choice'); storyAim(); document.body.classList.add('story');
    fadeEl.style.transition = 'none'; fadeEl.style.opacity = 1;
    requestAnimationFrame(() => { fadeEl.style.transition = 'opacity 1.4s'; fadeEl.style.opacity = 0; });
    storyLine(0);
    cancelAnimationFrame(S.raf); S.raf = requestAnimationFrame(storyFrame);
  }
  function storyEnd() {
    if (!S.on) return;
    S.on = false; S.cam = null; cancelAnimationFrame(S.raf);
    document.body.classList.remove('story'); el.classList.remove('choice');
  }
  window.storyPlay = storyPlay;
  el.onclick = e => { if (e.target.closest('.pick') || e.target.closest('.skip')) return; storyNext(); };
  el.querySelector('.skip').onclick = e => { e.stopPropagation(); storyChoice(); };
  function pickBind() {
    const w = pickEl.querySelector('[data-go="walk"]'), m = pickEl.querySelector('[data-go="map"]');
    w.onclick = () => { const f = GO; storyEnd(); if (f) f(); else startLevel('int1'); };
    if (m) m.onclick = () => { storyEnd(); showScreen('title'); };
  }
  pickBind();
  addEventListener('keydown', e => {
    if (!S.on) return;
    if (e.key === ' ' || e.key === 'Enter') storyNext(); else if (e.key === 'Escape') storyChoice();
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);

  // "Continuar ▸" on the end card of the last lesson
  const btn = document.createElement('button'); btn.id = 'btnStory'; btn.className = 'btn-main'; btn.type = 'button'; btn.textContent = 'Continuar ▸'; btn.style.display = 'none';
  document.querySelector('#endmsg .row').appendChild(btn);
  btn.onclick = () => storyPlay();
  window.storyEnd = storyEnd;

  // ======================================================================================================
  // 2. The walks: the country of a route
  // ======================================================================================================
  const W = 200, H = 100, TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rng = seed => { let s = (seed % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  // The depot of Longwy (campaign/c0-depot.js, depot.js): the tutorial's own small open world, a route as the walks are,
  // so that it is built, loaded and entered as they are (piece B, 4 December 2026).
  if (window.WALK_ROUTES && !WALK_ROUTES.some(R => R.id === 'dep0')) WALK_ROUTES.push({ id: 'dep0', next: null, hours: [9, 9], title: 'El dipòsit de Longwy',
    tag: 'Tutorial · Longwy · 1791 – 1792', seed: 1791, desc: 'El dipòsit del 9e a Longwy: la plaça d\'armes, la vall de la Chiers i els sis llocs de la instrucció.',
    from: 'Longwy', village: 'Longwy-Bas', dest: { kind: 'town', name: 'Longwy-Haut' }, guard: 'La guàrdia del dipòsit', world: true, arrive: ['', ''] });
  const ROUTES = {}; for (const R of window.WALK_ROUTES || []) ROUTES[R.id] = R;
  const ST = {};
  let G = null;                              // the route being walked: { R, PATH, L, S0, sV0, sV1, sR, sPost, sW0, sW1, ... }
  const side = (s, off) => { const p = DRILL.roadAt(G.PATH, s); return { x: p.x - Math.sin(p.h) * off, y: p.y + Math.cos(p.h) * off, h: p.h }; };   // off > 0: right of the road
  const nearPts = (pts, x, y) => { let b = 1e9; for (const p of pts) { const d = (p[0] - x) * (p[0] - x) + (p[1] - y) * (p[1] - y); if (d < b) b = d; } return Math.sqrt(b); };
  const arcNear = (x, y) => { let best = 1e9, s = 0; for (let i = 0; i < G.PATH.pts.length; i++) { const d = Math.hypot(G.PATH.pts[i][0] - x, G.PATH.pts[i][1] - y); if (d < best) { best = d; s = G.PATH.cum[i]; } } return s; };

  // Shared by every walk: the questions the player may ask Biberon. (The chatter on the march is gone: owner, 2 December
  // 2026, Biberon speaks of the history, of what the player must do, and when asked.)
  const QS = [
    ['Què és un chasseur?', 'Infanteria lleugera. Anem per davant de l\'exèrcit, escampats, i disparem des de darrere d\'un arbre o d\'una tanca. Però també sabem formar en línia, com els altres.'],
    ['Per què portem casc?', 'És el casc de cuir dels chasseurs, amb la cresta de pèl. Para els cops de sabre, i de lluny ens distingeix de la infanteria de línia, que porta barret.'],
    ['Què és el pas de route?', 'És el pas per a la carretera. Les files s\'obren uns tres passos, cadascú camina al seu aire i porta el fusell com vol. Això sí: ningú no surt de la fila ni passa el guia.'],
    ['Què portes a la motxilla?', 'Dues camises, unes sabates de recanvi, mitjons, els estris per netejar el fusell i, si tinc sort, un tros de pa. I a sobre, la manta enrotllada.'],
    ['D\'on ve el 9e?', 'El batalló es va crear el 1788, quan el rei va formar dotze batallons de chasseurs a peu. Ens dèiem Chasseurs des Cévennes. El 1791 ens van donar un número: el 9e.']
  ];

  function genRoute(R) {
    const rnd = rng(R.seed * 7919 + 13), sc = [], props = [], civils = [], walkers = [], mills = [], animals = [], mounds = [], keep = [];
    const pick = a => a[Math.floor(rnd() * a.length)];
    // the road: from the west edge to the town or camp at the east, winding gently (never steeper than about 1 in 1.6)
    const ph1 = rnd() * TAU, ph2 = rnd() * TAU, cy = 42 + rnd() * 16, ROAD = [];
    for (let x = 2; x <= W - 12; x += 8) {
      const k = Math.min(1, (W - 12 - x) / 34);
      ROAD.push([x, clamp(cy + k * (10 * Math.sin(x / 28 + ph1) + 3 * Math.sin(x / 11 + ph2)), 20, 80)]);
    }
    const PATH = DRILL.roadPath(ROAD), L = PATH.len;
    G = { R, PATH, L };
    const roadD = (x, y) => nearPts(PATH.pts, x, y);
    // the village (a street of 31 m), the river (or canal) and its bridge, the guard post
    const S0 = L * (0.4 + rnd() * 0.06), sV0 = S0 - 3, sV1 = S0 + 34;
    const sR = R.river ? (rnd() < 0.5 ? L * 0.21 : L * 0.69) : null;
    const sPost = L - 21;
    Object.assign(G, { S0, sV0, sV1, sR, sPost });
    const far = (x, y, r) => keep.every(([a, b, q]) => Math.hypot(a - x, b - y) > q + r);
    const inMap = (x, y, m = 6) => x > m && x < W - m && y > m && y < H - m;

    // the river: nearly across the road, crossing it once, under a stone bridge
    let RIV = null;
    if (sR !== null) {
      const p = side(sR, 0), d = Math.PI / 2 + 0.5 * Math.atan2(Math.sin(p.h), Math.cos(p.h)), canal = R.river === 'canal';
      const ps = rnd() * TAU, amp = canal ? 0 : 3, w = canal ? 5 : 6, pts = [];
      for (let t = -130; t <= 130; t += 2) {
        const m = amp * (Math.sin(t / 14 + ps) - Math.sin(ps));
        const x = p.x + Math.cos(d) * t - Math.sin(d) * m, y = p.y + Math.sin(d) * t + Math.cos(d) * m;
        if (x > -24 && x < W + 24 && y > -24 && y < H + 24) pts.push([x, y]);
      }
      RIV = { pts, w, d, p }; G.RIV = RIV;          // (also for the walks' ambience, ambience.js)
      sc.push(A().river(pts, { width: w, arrow: false, water: true, seed: R.seed }));
      sc.push(A().bridge(p.x, p.y, p.h, { span: w + 2, width: 4.4, stone: true }));
      for (const q of pts) keep.push([q[0], q[1], w / 2 + 2]);
    }
    const rivD = (x, y) => RIV ? nearPts(RIV.pts, x, y) : 1e9;
    for (let s = 0; s <= L; s += 3) { const q = side(s, 0); keep.push([q.x, q.y, 4]); }

    // the village: houses on both sides of the street, a church and a barn behind
    const church = rnd() < 0.5 ? -1 : 1;
    [[0, -1, 7, 4.5], [1.5, 1, 6, 4], [8, -1, 5.5, 4], [9, 1, 8, 4.5], [15.5, -1, 6.5, 4], [17.5, 1, 5, 4], [23.5, 1, 6, 4.5], [24, -1, 7, 4.2], [31, 1, 5.5, 4]].forEach(([ds, sd, w, h]) => {
      const q = side(S0 + ds, sd * (3.4 + h / 2)); sc.push(A().building({ x: q.x, y: q.y, w, h, rot: q.h, kind: 'house' })); keep.push([q.x, q.y, w / 2 + 2]);
    });
    { const q = side(S0 + 14, church * 14); sc.push(A().building({ x: q.x, y: q.y, w: 4, h: 9, rot: q.h + Math.PI / 2, kind: 'church' })); keep.push([q.x, q.y, 8]); }
    { const q = side(S0 + 6, -church * 16); sc.push(A().building({ x: q.x, y: q.y, w: 8, h: 5, rot: q.h + 0.2, kind: 'barn' })); keep.push([q.x, q.y, 7]); props.push(['hay', q.x + 3, q.y + 3, 0.3]); }
    { const q = side(S0 + 16, -church * 22); sc.push(A().label(R.village, q.x, clamp(q.y, 8, H - 8), { kind: 'town' })); }
    const civ = (s, off, uni) => { const q = side(s, off); return { x: q.x, y: q.y, h: q.h + (off > 0 ? -Math.PI / 2 : Math.PI / 2), uni }; };
    civils.push(civ(S0 + 1, -3.1, 'cvl'), civ(S0 + 9.5, 3.1, 'cvb'), civ(S0 + 10.4, 3.2, 'cvl'), civ(S0 + 22.4, 3.3, 'cvb'), civ(S0 + 16, -3.1, 'cvl'), civ(S0 + 24.6, -3.2, 'cvb'));
    { const q = side(S0 + 20.5, 3.6); props.push(['cart', q.x, q.y, q.h], ['sack', q.x + 1.4, q.y + 1.6, 0]); }
    for (let s = sV0 - 6; s < sV1 + 6; s += 3) for (const o of [-9, 9]) { const q = side(s, o); keep.push([q.x, q.y, 6]); }

    // the end: a town behind its walls, or a camp; the guard of the camp or of the town stands by the road
    const dest = R.dest || { kind: 'camp', name: '' };
    for (let s = L - 46; s <= L + 2; s += 3) for (const o of [-26, -14, 0, 14, 26]) { const q = side(Math.min(L, s), o); keep.push([q.x, q.y, 9]); }
    const fires = [];
    if (dest.kind === 'town') {
      const e = side(L - 12, 0), n = [-Math.sin(e.h), Math.cos(e.h)];
      const wl = (a, b) => [[e.x + n[0] * a, e.y + n[1] * a], [e.x + n[0] * b, e.y + n[1] * b]];
      sc.push(A().wall(wl(4, 46)), A().wall(wl(-4, -46)));
      for (const [ds, o, w, h] of [[6, 9, 6, 4], [7, -10, 7, 4.5], [14, 8, 5, 4], [15, -9, 6, 4], [5, 20, 7, 5], [6, -22, 6, 4.5], [14, 22, 6, 4]]) {
        const q = side(L - 12, 0), x = q.x + Math.cos(q.h) * ds - Math.sin(q.h) * o, y = q.y + Math.sin(q.h) * ds + Math.cos(q.h) * o;
        if (inMap(x, y, -10)) sc.push(A().building({ x, y, w, h, rot: q.h + 0.05, kind: 'house' }));
      }
      const q = side(L - 6, -16); sc.push(A().label(tr(dest.name), q.x, clamp(q.y, 8, H - 8), { kind: 'town' }));
      for (let r = 0; r < 2; r++) for (let k = 0; k < 5; k++) { const t = side(L - 44 + k * 4.4, -13 - r * 4.6); sc.push(A().tent(t.x, t.y, { w: 2.3, rot: t.h + Math.PI / 2 })); }
      fires.push(side(L - 36, -21.5), side(L - 27, -9.6));
    } else {
      for (let r = 0; r < 3; r++) for (let k = 0; k < 7; k++) { const t = side(L - 42 + k * 4.4, -13 - r * 4.6); sc.push(A().tent(t.x, t.y, { w: 2.3, rot: t.h + Math.PI / 2 })); }
      const q = side(L - 22, -30); sc.push(A().label(tr(dest.name), q.x, clamp(q.y, 8, H - 8), { kind: 'place' }));
      fires.push(side(L - 38, -9.4), side(L - 26, -9.4), side(L - 14, -9.6));
      { const b = side(L - 6, -12); props.push(['bellTent', b.x, b.y, 0]); }
      { const a = side(L - 31, -10.2); props.push(['armsStack', a.x, a.y, a.h]); const b = side(L - 19, -10.2); props.push(['armsStack', b.x, b.y, b.h]); }
    }
    for (const f of fires) {
      props.push(['campfire', f.x, f.y, 0], ['flame', f.x, f.y, 0], ['cauldron', f.x, f.y, 0]);
      for (let k = 0; k < 3; k++) { const a = rnd() * TAU, r = 1.4 + rnd() * 0.3; civils.push({ x: f.x + Math.cos(a) * r, y: f.y + Math.sin(a) * r, h: a + Math.PI, uni: 'ln' }); }
    }
    { const w = side(L - 40, -24); props.push(['woodpile', w.x, w.y, 0.4]); }
    { const g = side(sPost + 1, 9); G.guard = { x: g.x, y: g.y, h: g.h - Math.PI / 2 }; }
    { const q = side(4, -20); sc.push(A().label(tr(R.from), q.x + 6, clamp(q.y, 8, H - 8), { kind: 'place' })); }

    // the farms: a farmhouse, a barn, a fenced yard with hens and hay, a track to the road
    const farmS = [], okS = s => s > 22 && s < L - 50 && !(s > sV0 - 20 && s < sV1 + 14) && (sR === null || Math.abs(s - sR) > 24) && farmS.every(f => Math.abs(f - s) > 38);
    for (let i = 0; i < 40 && farmS.length < 2; i++) { const s = 22 + rnd() * (L - 72); if (okS(s)) farmS.push(s); }
    farmS.forEach((s, i) => {
      const sd = (i % 2 ? -1 : 1) * (rnd() < 0.5 ? 1 : -1), c = side(s, sd * 22);
      if (rivD(c.x, c.y) < 16) return;
      const h = c.h, cx = Math.cos(h), sx = Math.sin(h), at = (u, v) => [c.x + cx * u - sx * v * sd, c.y + sx * u + cx * v * sd];   // u along the road, v away from it
      const [hx, hy] = at(-3, 2), [bx, by] = at(7, 5);
      sc.push(A().building({ x: hx, y: hy, w: 8, h: 5, rot: h, kind: 'house' }), A().building({ x: bx, y: by, w: 9, h: 5.5, rot: h + Math.PI / 2, kind: 'barn' }));
      const yard = [at(-8, -4), at(8, -4), at(8, -11), at(-8, -11)];
      sc.push(A().fence([yard[0], yard[3], yard[2], yard[1]]));
      const t0 = side(s, sd * 5), t1 = side(s, sd * 15);
      sc.push(A().road([[t0.x, t0.y], [t1.x, t1.y], at(0, -3)], { kind: 'path' }));
      for (const [u, v] of [[-5, -7], [5, -8]]) { const [x, y] = at(u, v); props.push(['hay', x, y, rnd() * TAU]); }
      { const [x, y] = at(4, 0.5); props.push(['cart', x, y, h + 0.4]); const [wx, wy] = at(-8, 4); props.push(['woodpile', wx, wy, h]); }
      for (let k = 0; k < 6; k++) { const [x, y] = at(-4 + rnd() * 8, -6 - rnd() * 3.5); animals.push({ k: 'hen', x, y, h: rnd() * TAU, r: 2.5 }); }
      { const [x, y] = at(-1, -1.2); civils.push({ x, y, h: Math.atan2(t0.y - y, t0.x - x), uni: i ? 'cvb' : 'cvl' }); }
      { const a = at(0, -2.5), b = side(s, sd * 7.5); walkers.push({ uni: i ? 'cvl' : 'cvb', a, b: [b.x, b.y], t: rnd() * 20 }); }
      keep.push([c.x, c.y, 18]);
      G['farm' + i] = s;
    });

    // windmills on low mounds away from the road, a water mill by the river
    for (let n = 0, tries = 0; n < (R.wind || 0) && tries < 80; tries++) {
      const s = 14 + rnd() * (L - 60), o = (rnd() < 0.5 ? -1 : 1) * (26 + rnd() * 8), q = side(s, o);
      if (!inMap(q.x, q.y, 10) || !far(q.x, q.y, 9) || rivD(q.x, q.y) < 14) continue;
      mounds.push({ x: q.x, y: q.y, r: 8, h: 1.6 });
      mills.push({ k: 'wind', x: q.x, y: q.y, h: rnd() * TAU }); keep.push([q.x, q.y, 10]);
      if (!G.millS) G.millS = s;
      n++;
    }
    if (RIV && R.water && R.river !== 'canal') {
      const i0 = RIV.pts.findIndex(q => Math.hypot(q[0] - RIV.p.x, q[1] - RIV.p.y) < 1.5), dir = rnd() < 0.5 ? 1 : -1;
      for (let step = 9; step < 20; step++) {
        const i = i0 + dir * step; if (i < 1 || i >= RIV.pts.length - 1) break;
        const a = RIV.pts[i - 1], b = RIV.pts[i + 1], q = RIV.pts[i], h = Math.atan2(b[1] - a[1], b[0] - a[0]), sd = rnd() < 0.5 ? 1 : -1;
        const px = q[0] - Math.sin(h) * sd, py = q[1] + Math.cos(h) * sd;
        const wx = q[0] - Math.sin(h) * sd * (RIV.w / 2 - 0.7), wy = q[1] + Math.cos(h) * sd * (RIV.w / 2 - 0.7);
        const hx = q[0] - Math.sin(h) * sd * (RIV.w / 2 + 3.6), hy = q[1] + Math.cos(h) * sd * (RIV.w / 2 + 3.6);
        if (!inMap(px, py, 8) || roadD(hx, hy) < 12) continue;
        mills.push({ k: 'water', x: wx, y: wy, h }); sc.push(A().building({ x: hx, y: hy, w: 6, h: 5, rot: h, kind: 'house' })); keep.push([hx, hy, 8]);
        break;
      }
    }

    // fields, kept off the road, the river and the buildings; woods at the edges; hedges along stretches of the road
    let nf = 0; const free = [];
    for (let gx = 4; gx < W - 4; gx += 27) for (let gy = 4; gy < H - 4; gy += 23) {
      const cx = gx + 13 + (rnd() - 0.5) * 6, cyy = gy + 11 + (rnd() - 0.5) * 5, hw = 9 + rnd() * 4, hh = 7 + rnd() * 3, a = (rnd() - 0.5) * 0.5;
      const corner = (u, v) => [cx + Math.cos(a) * u - Math.sin(a) * v + (rnd() - 0.5) * 2, cyy + Math.sin(a) * u + Math.cos(a) * v + (rnd() - 0.5) * 2];
      const poly = [corner(-hw, -hh), corner(hw, -hh), corner(hw, hh), corner(-hw, hh)];
      const ok = poly.concat([[cx, cyy]]).every(([x, y]) => roadD(x, y) > 8 && rivD(x, y) > 7 && far(x, y, 1));
      if (!ok) { if (roadD(cx, cyy) > 10 && rivD(cx, cyy) > 9 && far(cx, cyy, 4) && inMap(cx, cyy, 8)) free.push([cx, cyy]); continue; }
      const r = rnd();
      if (r < 0.62) { sc.push(A().field(poly, { kind: 'arable', seed: 3 + nf, crop: pick(['rye', 'flax', 'green', 'plain']) })); nf++; }
      else if (r < 0.74) { sc.push(A().field(poly, { kind: 'orchard', seed: 5 + nf })); nf++; }
      else free.push([cx, cyy]);
      if (rnd() < 0.35) sc.push(A().hedge([poly[0], poly[1]], { seed: 7 + nf }));
    }
    // beasts on the free pasture: a few cows, a flock of sheep with its shepherd
    free.sort(() => rnd() - 0.5);
    if (free[0]) { const [x, y] = free[0]; for (let k = 0; k < 4; k++) animals.push({ k: 'cow', x: x + (rnd() - 0.5) * 7, y: y + (rnd() - 0.5) * 6, h: rnd() * TAU, r: 4 }); }
    if (free[1]) { const [x, y] = free[1]; for (let k = 0; k < 9; k++) animals.push({ k: 'sheep', x: x + (rnd() - 0.5) * 8, y: y + (rnd() - 0.5) * 6, h: rnd() * TAU, r: 3.5 }); civils.push({ x: x + 5, y: y + 3, h: Math.PI + 0.4, uni: 'cvb' }); }
    if (free[2] && R.wind !== 3) { const [x, y] = free[2]; for (let k = 0; k < 3; k++) animals.push({ k: 'cow', x: x + (rnd() - 0.5) * 6, y: y + (rnd() - 0.5) * 5, h: rnd() * TAU, r: 3 }); }
    for (const [cx, cyy, rr] of [[18 + rnd() * 30, -4, 16], [80 + rnd() * 40, H + 4, 18], [130 + rnd() * 30, -6, 15], [40 + rnd() * 30, H + 6, 14]]) {
      const pts = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, k = 0.75 + rnd() * 0.4; pts.push([cx + Math.cos(a) * rr * k * 1.4, cyy + Math.sin(a) * rr * k]); }
      if (pts.some(([x, y]) => roadD(x, y) < 10 || rivD(x, y) < 6 || !far(x, y, 0))) continue;
      sc.push(A().wood(pts, R.conifer ? { seed: 21 + (cx | 0), kind: 'con' } : { seed: 21 + (cx | 0) }));
    }
    for (let s = 10; s < L - 48; s += 16) {
      if (rnd() < 0.45 || (s + 14 > sV0 - 6 && s < sV1 + 6) || (sR !== null && Math.abs(s + 7 - sR) < 16)) continue;
      const o = (rnd() < 0.5 ? -1 : 1) * 5.6, pts = [];
      for (let k = 0; k <= 12; k += 3) { const q = side(s + k, o); pts.push([q.x, q.y]); }
      if (farmS.some(f => Math.abs(f - (s + 6)) < 10)) continue;
      sc.push(A().hedge(pts, { seed: 30 + (s | 0) }));
    }
    sc.unshift(A().field([[-16, -16], [W + 16, -16], [W + 16, H + 16], [-16, H + 16]], { kind: 'meadow' }));
    sc.push(A().road(ROAD, { kind: 'main' }));
    // the wagon comes back down the road on its right verge and stops short of the village and the bridge
    G.sW0 = L - 28; G.sW1 = Math.max(sV1 + 8, sR !== null && sR < L - 30 ? sR + 12 : 0);
    if (G.sW1 > G.sW0 - 10) G.sW1 = null;
    return { ROAD, sc, props, civils, walkers, mills, animals, mounds };
  }
  const A = () => MapKit.A;

  function buildWalk(id) {
    const R = ROUTES[id], gen = genRoute(R), g = G;
    const steps = [{ title: R.title, pose: 'biberon_assenyala', hl: [], unlock: [], mini: () => hint(), done: () => false }];
    const st = side(10, 0);
    return {
      w: W, h: H, pad: 16, files: 10, start: { x: st.x, y: st.y }, obstacles: [], scene: MapKit.scene(gen.sc), zone: null, musket: true, goalHeading: 0,
      driftScale: 0, interlude: true, walk: id, props: gen.props, civils: gen.civils, walkers: gen.walkers, mills: gen.mills, animals: gen.animals, mounds: gen.mounds,
      tod: () => R.hours ? R.hours[0] + (R.hours[1] - R.hours[0]) * clamp(ST.col && G === g ? ST.col.s[0] / g.L : 0, 0, 1) : null,
      rain: !!R.rain, riders: [ST.rider = { on: false, uni: 'of', x: 0, y: 0, h: 0 }],
      wagon: () => wagonAt(),
      tutorial: { steps, figs: [], startAtencio: true, resetStep: () => 0 },
      goalText: tr('Destinació:') + ' ' + tr(R.dest.name),
      endText: R.arrive[1],
      objectives: [
        { t: tr('Passar per') + ' ' + R.village + ' ' + tr('amb les files serrades'), ok: () => ST.village },
        { t: tr('Fer alto davant de:') + ' ' + lc1(tr(R.guard)), ok: () => ST.done }
      ],
      win: () => false,
      over(ctx, M, mini) {
        if (mini || ST.done || G !== g) return;
        const p = side(g.sPost, 0), MK = window.MARK3D;
        if (MK) { MK.ring(ctx, M, p.x, p.y, 4.5, 'goal'); if (ST.blocked) { const q = side(g.sV0, 0); MK.ring(ctx, M, q.x, q.y, 3.2, 'go'); } return; }   // the plain ground marks (owner, 4 December 2026)
        ctx.save(); ctx.setLineDash([8, 6]); ctx.strokeStyle = 'rgba(179,38,30,.85)'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(p.x * M, p.y * M, 4.5 * M, 0, TAU); ctx.stroke();
        if (ST.blocked) { const q = side(g.sV0, 0); ctx.strokeStyle = 'rgba(212,176,48,.9)'; ctx.beginPath(); ctx.arc(q.x * M, q.y * M, 3.2 * M, 0, TAU); ctx.stroke(); }
        ctx.restore();
      },
      onReset() {
        G = g; end.classList.remove('show'); document.body.classList.remove('intlE'); songStop(); askClose();
        Object.assign(ST, { col: null, said: 0, village: false, warned: false, blocked: false, closing: false, inVillage: false, done: false, stepT: 0, atEnd: false,
          t: 0, busy: 0, q: [], quiet: 0, rest: false, restK: 0, fast: false,
          env: {}, wagonS: g.sW0, wagonOn: g.sW1 !== null, asked: {} });
        ST.rider.on = false; ST.rider.gone = false; ST.rider.s = 0;
        const n = FILES, col = { s: [], v: 0, gap: DRILL.RULES.road.closedGap, wide: DRILL.RULES.road.closedWide, mode: 'halt', t: 0 };
        for (let i = 0; i < n; i++) col.s.push(20 - i * col.gap);
        ST.col = col;
        ST.files = []; for (let f = 0; f < n; f++) ST.files.push([co.members.find(m => m.file === f && m.rank === 1), co.members.find(m => m.file === f && m.rank === 0)]);
        DRILL.roadPlace(col, g.PATH, ST.files);
        for (const m of co.members) { m.dx = 0; m.dy = 0; m._j = (Math.random() - 0.5) * 0.7; }
        co.atencio = true; co.arm = 'portez';
        ALLY.push(Object.assign(buildEnemy({ name: R.guard, flag: 'fl', cx: g.guard.x, cy: g.guard.y, h: g.guard.h, nFiles: 8 }), { picket: true, shoots: false }));
        panelSync();
      },
      tick(dt) { roadTick(dt); }
    };
  }

  // ======================================================================================================
  // 2b. The open walks (owner, 2 December 2026): a piece of open country, the column steered by the player
  // ======================================================================================================
  // The world of an open walk is authored (campaign/cap01-int1.js). The player steers the head of the column: W marches
  // (Pas de route), Space halts, A and D turn it. The head walks on a trail that grows from where it stands, and every file
  // walks that same trail (drill.js, DRILL.roadStep and roadPlace): each file turns where the file ahead turned, nobody
  // walks backwards or sideways. The head turns only as it walks, never tighter than TURN_R, so the column wheels as a
  // column of files does; on a road with no key held it keeps to the road by itself. Water (but at the bridge or the
  // ford), houses, walls, woods, hedges, people, beasts and the column's own files stop it: the head marks time
  // (never an order) until the player turns it. Biberon's chapters wait at four places; the names of the places show
  // in the view, on the minimap, on the compass at the top and in a banner when the company enters them.
  const OPEN = window.WALK_OPEN || {};
  const TURN_R = 4, LOOK = 4.2;
  const KEY = { a: false, d: false };
  let O = null;                              // the open walk: { R, D, W, H, grid, roads, places, pois, post, d0, ... }
  const wrapA_ = a => Math.atan2(Math.sin(a), Math.cos(a));
  const segD = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, k = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / L2, 0, 1); return Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k); };
  const lineD = (x, y, pts) => { let b = 1e9; for (let i = 1; i < pts.length; i++) b = Math.min(b, segD(x, y, pts[i - 1], pts[i])); return b; };
  const segX = (a, b, c, d) => { const r = [b[0] - a[0], b[1] - a[1]], q = [d[0] - c[0], d[1] - c[1]], den = r[0] * q[1] - r[1] * q[0]; if (Math.abs(den) < 1e-9) return null;
    const t = ((c[0] - a[0]) * q[1] - (c[1] - a[1]) * q[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + r[0] * t, a[1] + r[1] * t] : null; };
  const inPoly = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
  // what stops the column (the grid's codes), and what Biberon says of it
  const BLOCK = { 1: 'Per aquí no hi ha pas. Haurem de girar, o aturar-nos i fer mitja volta.', 2: 'Aigua! Per aquí no passem. Busquem el pont o el gual.',
    3: 'Hi ha cases, o la muralla, al davant. Per aquí no passem.', 4: 'El bosc és massa espès per a la companyia. Girem i busquem el camí.',
    5: 'Hi ha una tanca o una bardissa. Girem i busquem un pas.', 6: 'Hi ha gent al davant. Per aquí no passem.', 7: 'Hi ha bestiar al davant. Per aquí no passem.', 8: 'Així ens trobaríem amb la cua de la companyia. Girem cap a l\'altra banda.' };

  // Builds the open country from its data (campaign/cap01-int1.js, campaign/cap01-open.js). Everything is optional but
  // the size, the start, the roads, the places, the stops and the post: waters (rivers and canals as lines, with their
  // bridges and fords; a brook may be a sine), marsh, streets (a row of houses each side, made here), houses, a fort,
  // camps (rows of tents with their fires, made here) or tents, fires, props, civilians, hedges, bocage (a hedge round
  // every field), woods, hills, mills, pastures. The grid (1 m) keeps what stops the column.
  function genOpen(R, D) {
    const rnd = rng(R.seed * 7919 + 13), W = D.w, H = D.h, sc = [], props = [], civils = [], walkers = [], mills = [], animals = [], mounds = [], a_ = A();
    const pick = a => a[Math.floor(rnd() * a.length)];
    const grid = new Uint8Array(W * H), near = new Uint8Array(W * H);
    const mark = (x0, y0, x1, y1, test, v, g = grid) => {
      for (let y = Math.max(0, Math.floor(y0)); y < Math.min(H, Math.ceil(y1)); y++) for (let x = Math.max(0, Math.floor(x0)); x < Math.min(W, Math.ceil(x1)); x++) {
        const i = y * W + x; if (!g[i] && test(x + 0.5, y + 0.5)) g[i] = v;
      }
    };
    const box = P => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of P) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return [x0, y0, x1, y1]; };
    const disk = (cx, cy, r, v) => mark(cx - r, cy - r, cx + r, cy + r, (x, y) => Math.hypot(x - cx, y - cy) < r, v);
    // a line is marked segment by segment, each over its own box (owner, 4 December 2026: the open world's loading
    // spent most of its time testing every cell of a winding road's whole box against every segment)
    const line = (pts, w, v, g) => { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; mark(Math.min(a[0], b[0]) - w, Math.min(a[1], b[1]) - w, Math.max(a[0], b[0]) + w, Math.max(a[1], b[1]) + w, (x, y) => segD(x, y, a, b) < w, v, g); } };
    // the nearest of many lines, through a grid of 16 m cells (exact up to REACH metres beyond a line's half-width)
    const REACH = 24, CELL = 16;
    const segIndex = (lines) => { const m = new Map(); for (const [pts, off] of lines) for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], e = off + REACH;
      for (let cy = Math.floor((Math.min(a[1], b[1]) - e) / CELL); cy <= Math.floor((Math.max(a[1], b[1]) + e) / CELL); cy++) for (let cx = Math.floor((Math.min(a[0], b[0]) - e) / CELL); cx <= Math.floor((Math.max(a[0], b[0]) + e) / CELL); cx++) {
        const k = cx * 65536 + cy; let L = m.get(k); if (!L) m.set(k, L = []); L.push([a, b, off]); } }
      return (x, y) => { const L = m.get(Math.floor(x / CELL) * 65536 + Math.floor(y / CELL)); let d = 1e9; if (L) for (const [a, b, off] of L) d = Math.min(d, segD(x, y, a, b) - off); return d; }; };
    const rect = (cx, cy, w, h, r, m, v) => { const c = Math.cos(r), s = Math.sin(r), e = Math.hypot(w, h) / 2 + m;
      mark(cx - e, cy - e, cx + e, cy + e, (x, y) => { const u = (x - cx) * c + (y - cy) * s, q = -(x - cx) * s + (y - cy) * c; return Math.abs(u) < w / 2 + m && Math.abs(q) < h / 2 + m; }, v); };
    const poly = (P, v) => { const [x0, y0, x1, y1] = box(P); mark(x0, y0, x1, y1, (x, y) => inPoly(x, y, P), v); };
    const smooth = (P, n = 3) => { let Q = P; for (let k = 0; k < n; k++) { const N = [Q[0]]; for (let i = 0; i < Q.length - 1; i++) { const [a, b] = [Q[i], Q[i + 1]]; N.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } N.push(Q[Q.length - 1]); Q = N; } return Q; };
    // the edge of the country we may walk (the ground goes on beyond it)
    mark(0, 0, W, H, (x, y) => x < 8 || y < 8 || x > W - 8 || y > H - 8, 1);
    // the roads (smoothed as drawn), kept for the road assistance and to keep the fields off them
    const roads = D.roads.map(r => ({ kind: r.kind, look: r.look, pts: DRILL.roadPath(r.pts).pts }));
    for (const r of roads) line(r.pts, 6.5, 1, near);
    let lookAt = null;                                                        // (the look of the way roadDir found: the open world's narrow ways get a narrow bridge)
    const roadDir = (x, y) => { let best = 9, h = 0; lookAt = null; for (const r of roads) for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], d = segD(x, y, a, b); if (d < best) { best = d; h = Math.atan2(b[1] - a[1], b[0] - a[0]); lookAt = r.look; } } return h; };
    const roadNear = segIndex(roads.map(r => [r.pts, 0]));
    // the waters: each a line (or a sine across the map), crossed only at its bridges and fords
    const seas = (D.waters || []).filter(w => w.sea);                        // the open world's coast: a polygon of water
    for (const w of seas) poly(w.pts, 2);
    const waters = (D.waters || []).filter(w => !w.sea).map(w => {
      let pts; if (w.sine) { const S = w.sine; pts = []; for (let y = -60; y <= H + 60; y += 2) pts.push([S.x + S.amp * Math.sin(y / S.per + S.ph), y]); } else pts = smooth(w.pts);
      if (!w.bridges && !w.fords) {            // where a road crosses the water: a bridge on a main road, a ford on a path
        w = Object.assign({}, w, { bridges: [], fords: [] });
        // (the water's segments by 32 m cells, so that each road segment meets only the water near it: the same
        // crossings in the same order as the test of every pair, about 1.5 s of the open world's load before)
        const WC = 32, wg = new Map();
        for (let j = 1; j < pts.length; j++) { const a = pts[j - 1], b = pts[j];
          for (let cy = Math.floor(Math.min(a[1], b[1]) / WC); cy <= Math.floor(Math.max(a[1], b[1]) / WC); cy++) for (let cx = Math.floor(Math.min(a[0], b[0]) / WC); cx <= Math.floor(Math.max(a[0], b[0]) / WC); cx++) {
            const k = cx * 65536 + cy; let L = wg.get(k); if (!L) wg.set(k, L = []); L.push(j); } }
        for (const r of roads) for (let i = 1; i < r.pts.length; i++) {
          const a = r.pts[i - 1], b = r.pts[i], js = new Set();
          for (let cy = Math.floor(Math.min(a[1], b[1]) / WC); cy <= Math.floor(Math.max(a[1], b[1]) / WC); cy++) for (let cx = Math.floor(Math.min(a[0], b[0]) / WC); cx <= Math.floor(Math.max(a[0], b[0]) / WC); cx++) { const L = wg.get(cx * 65536 + cy); if (L) for (const j of L) js.add(j); }
          for (const j of [...js].sort((x, y) => x - y)) { const X = segX(a, b, pts[j - 1], pts[j]); if (X) (r.kind === 'main' || w.canal ? w.bridges : w.fords).push(X); }
        }
      }
      const cross = [...(w.bridges || []).map(p => [p, 2.4]), ...(w.fords || []).map(p => [p, 2.6])].map(([p, hw]) => ({ x: p[0], y: p[1], hw, h: roadDir(p[0], p[1]), look: lookAt }));
      const free = (x, y) => cross.some(c => { const u = (x - c.x) * Math.cos(c.h) + (y - c.y) * Math.sin(c.h), q = -(x - c.x) * Math.sin(c.h) + (y - c.y) * Math.cos(c.h); return Math.abs(q) < (c.hw === 2.4 && (c.look === 'path' || c.look === 'track') ? 1.9 : c.hw) && Math.abs(u) < w.width / 2 + 3; });   // (a footbridge: 2.8 m)
      const e = w.width / 2 + 1;
      // (only the crossings near the segment are asked: a long river has dozens)
      const reach = e + 6;
      for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], x0 = Math.min(a[0], b[0]) - e, y0 = Math.min(a[1], b[1]) - e, x1 = Math.max(a[0], b[0]) + e, y1 = Math.max(a[1], b[1]) + e;
        const cl = cross.filter(c => c.x > x0 - reach && c.x < x1 + reach && c.y > y0 - reach && c.y < y1 + reach);
        const freeL = cl.length ? (x, y) => cl.some(c => { const u = (x - c.x) * Math.cos(c.h) + (y - c.y) * Math.sin(c.h), q = -(x - c.x) * Math.sin(c.h) + (y - c.y) * Math.cos(c.h); return Math.abs(q) < (c.hw === 2.4 && (c.look === 'path' || c.look === 'track') ? 1.9 : c.hw) && Math.abs(u) < w.width / 2 + 3; }) : () => false;
        mark(x0, y0, x1, y1, (x, y) => segD(x, y, a, b) < e && !freeL(x, y), 2); }
      return Object.assign({}, w, { P: pts, cross });
    });
    const wetNear = segIndex(waters.map(w => [w.P, w.width / 2]));
    // the marsh is water, but a road that crosses it runs on a causeway (forts v4, 9 December 2026: both of Dunkerque's
    // roads cross the open world's marsh, which blocked every way into the town); 3.6 m each side of the road's middle
    for (const P of D.marsh || []) { const [x0, y0, x1, y1] = box(P); mark(x0, y0, x1, y1, (x, y) => inPoly(x, y, P) && roadNear(x, y) > 3.6, 2); }
    // houses: those of the data, and a row each side of every street (none where another road or a water comes near)
    const houses = (D.houses || []).map(([x, y, w, h, kind, r = 0]) => ({ x, y, w, h, kind, rot: r }));
    for (const S of D.streets || []) {
      const [a, b] = S.pts, L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, rot = Math.atan2(uy, ux);
      for (const side of [-1, 1]) {
        let s = 2 + rnd() * 2;
        while (s < L - 3) {
          const w = 5 + rnd() * 3, h = 4 + rnd() * 0.8, off = 5.3 + h / 2 + rnd() * 0.8, sm = s + w / 2;
          if (sm + w / 2 > L) break;
          const x = a[0] + ux * sm - uy * off * side, y = a[1] + uy * sm + ux * off * side;
          const ok = roadNear(x, y) > off - 0.6 && wetNear(x, y) > h + 3 && x > 4 && y > 4 && x < W - 4 && y < H - 4 && !(D.squares || []).some(q => Math.hypot(q.x - x, q.y - y) < q.r) && !houses.some(q => Math.hypot(q.x - x, q.y - y) < (q.w + w) / 2 + 0.5);
          if (ok) { houses.push({ x, y, w, h, kind: S.kind || 'house', rot, street: true }); if (rnd() < 0.35) { const d = off - h / 2 - 1.2; civils.push({ x: a[0] + ux * sm - uy * d * side, y: a[1] + uy * sm + ux * d * side, h: rot + side * Math.PI / 2 + Math.PI, uni: pick(['cvl', 'cvb']) }); } }
          s += w + 1 + rnd() * 2.2;
        }
      }
    }
    if (D.fort) {
      const F = D.fort, deg = a => a * Math.PI / 180, V = a => [F.x + F.r * Math.cos(deg(a)), F.y + F.r * Math.sin(deg(a))], wx = F.x + F.r * Math.cos(deg(144));
      D._wall = [[wx, F.y - F.gate / 2], V(216), V(288), V(0), V(72), V(144), [wx, F.y + F.gate / 2]];
      line(D._wall, 1.8, 3);
    }
    const walls = [];                                                          // the open world: walls turned with the block, a gate west (and east)
    // the open world's fortresses (fortify3d.js, 4 December 2026): a bastioned or a medieval enceinte from each fort's
    // trace, its gates where the smoothed roads cross it; the grid takes its codes from the plan (rampart, wall,
    // covered way: 3; a wet ditch: 2; the gates' roads and the town free); the plain hexagonal walls stay the fallback
    const fortPlans = [];
    if (window.V3D_FORT && D.world) for (const F of (D.forts || []).concat(V3D_FORT.extras ? V3D_FORT.extras(D) : [])) {   // (forts v4) and the citadels (Namur)
      try { fortPlans.push(V3D_FORT.plan(V3D_FORT.specOfWorld(F, D, roads, waters, seas))); } catch (e) { console.warn('fortify3d plan:', e); }
    }
    D._fortPlans = fortPlans;
    const fortZone = (x, y) => { for (const p of fortPlans) { const z = V3D_FORT.zone(p, x, y); if (z) return z; } return 0; };
    const inWorks = (x, y) => { const z = fortZone(x, y); return z && z !== 5; };
    for (const p of fortPlans) {
      const [x0, y0, x1, y1] = p.box;
      for (let y = Math.max(0, y0); y < Math.min(H, y1); y++) for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) {
        const i = y * W + x, z = V3D_FORT.zone(p, x + 0.5, y + 0.5); if (!z || z === 5) continue;
        near[i] = 1; const v = V3D_FORT.solid(p, x + 0.5, y + 0.5); if (v && !grid[i]) grid[i] = v;
      }
    }
    for (let k = houses.length - 1; k >= 0; k--) if (inWorks(houses[k].x, houses[k].y)) houses.splice(k, 1);
    for (let k = civils.length - 1; k >= 0; k--) if (inWorks(civils[k].x, civils[k].y)) civils.splice(k, 1);
    // a fortress town is packed (round 2, 9 December 2026; V3D_FORT.town): blocks of houses along its streets from gate
    // to gate, lanes across them, the rue du rempart free inside the rampart; never on a road, the square, a post, a
    // guard, a sign or a prop
    if (fortPlans.length) {
      // a prop of a fortress town (a shopfront, a stall) that the roads through the town now cross (the high roads come
      // in by the gates, not along the old high street) steps off the road, square to it, to 3 m from its middle; its
      // shop (D.shops) moves with it
      for (const p of fortPlans) { const IN = p.inToe || p.Wi; if (!IN) continue;
        for (const pr of D.props || []) { if (!inPoly(pr[1], pr[2], IN)) continue;
          let best = null; for (const r of roads) for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], d = segD(pr[1], pr[2], a, b); if (!best || d < best.d) best = { d, a, b }; }
          if (!best || best.d >= 3) continue;
          const dx = best.b[0] - best.a[0], dy = best.b[1] - best.a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, sd = Math.sign((pr[1] - best.a[0]) * nx + (pr[2] - best.a[1]) * ny) || 1, k = (3.1 - best.d) * sd;
          const sh = (D.shops || []).find(q => Math.abs(q.x - pr[1]) < 1e-6 && Math.abs(q.y - pr[2]) < 1e-6);
          pr[1] += nx * k; pr[2] += ny * k; if (sh) { sh.x = pr[1]; sh.y = pr[2]; sh.keeper = [sh.keeper[0] + nx * k, sh.keeper[1] + ny * k]; } } }
      const keepT = []; for (const p of D.posts || []) { keepT.push([p.x, p.y, 6]); if (p.guard) keepT.push([p.guard[0], p.guard[1], 3.5]); }
      for (const p of D.pois || []) keepT.push([p.x, p.y, 4]); for (const g of D.signs || []) keepT.push([g.x, g.y, 2.5]); for (const p of D.props || []) keepT.push([p[1], p[2], 2]);
      for (const p of fortPlans) {
        if (p.spec.town === false) continue;
        // (round 3) the plain houses of the old high street's rows (made above from D.streets) give way inside the
        // walls: the packed town lays its own rows along the same streets, unbroken; the data's own houses (the
        // church, Philippeville's houses) stay
        { const IN = p.inToe || p.Wi; for (let k = houses.length - 1; k >= 0; k--) if (houses[k].street && houses[k].kind === 'house' && inPoly(houses[k].x, houses[k].y, IN)) houses.splice(k, 1); }
        p.unblocked = V3D_FORT.unblock(p, houses, roads.map(r => r.pts));   // the town's own church or rows off the roads through it
        const add = V3D_FORT.town(p, { axis: p.spec.rot || 0, roads: roads.map(r => r.pts), houses, squares: D.squares || [], keep: keepT, seed: p.spec.seed, why: (p.townWhy = {}) });
        for (const h of add) houses.push(h);
        for (let k = civils.length - 1; k >= 0; k--) if (add.some(h => { const dx = civils[k].x - h.x, dy = civils[k].y - h.y, c = Math.cos(h.rot), sn = Math.sin(h.rot); return Math.abs(dx * c + dy * sn) < h.w / 2 + 0.8 && Math.abs(-dx * sn + dy * c) < h.h / 2 + 0.8; })) civils.splice(k, 1);
      }
    }
    if (!fortPlans.length) for (const F of D.forts || []) {
      const c = Math.cos(F.rot || 0), sn = Math.sin(F.rot || 0), T = (u, v) => [F.x + c * u - sn * v, F.y + sn * u + c * v];
      const V = a => T(F.r * Math.cos(a * Math.PI / 180), F.r * Math.sin(a * Math.PI / 180)), rc = F.r * Math.cos(Math.PI / 6), g = F.gate / 2;
      const L = F.gates2 ? [[T(rc, -g), V(330), V(270), V(210), T(-rc, -g)], [T(rc, g), V(30), V(90), V(150), T(-rc, g)]]
        : [[T(-rc, -g), V(210), V(270), V(330), V(30), V(90), V(150), T(-rc, g)]];
      for (const Wl of L) { walls.push(Wl); line(Wl, 1.8, 3); }
    }
    // the depot's fortress (campaign/c0-depot.js, D.vauban, drawn by country.js): its rampart, ditch, covered way and glacis
    // stand between the glacis' foot and the inner foot of the rampart, crossed only by the passages of its gates; and the
    // footprints of the buildings country.js draws itself (D.solids: [x, y, w, h, rot])
    if (D.vauban) {
      const V = D.vauban, [x0, y0, x1, y1] = box(V.outer);
      const gate = (x, y) => V.gates.some(q => { const dx = x - V.c[0], dy = y - V.c[1], u = dx * q.n[0] + dy * q.n[1], v = Math.abs(-dx * q.n[1] + dy * q.n[0]); return u > 0 && v < (u < q.d + 2 ? 2.2 : 3.2); });
      mark(x0, y0, x1, y1, (x, y) => inPoly(x, y, V.outer) && !inPoly(x, y, V.inner) && !gate(x, y), 3);
    }
    for (const [x, y, w, h, r = 0] of D.solids || []) rect(x, y, w, h, r, 0.8, 3);
    for (const b of houses) rect(b.x, b.y, b.w, b.h, b.rot, 1.2, 3);
    // the camps: rows of tents by the road, a fire with its kettle and three men between every two rows
    const camp = (x, y, h, cols, rows) => {
      const c = Math.cos(h), s = Math.sin(h), P = (u, v) => [x + c * u - s * v, y + s * u + c * v];
      for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { const [tx, ty] = P(k * 4.4, r * 4.8 + Math.floor(r / 2) * 5); sc.push(a_.tent(tx, ty, { w: 2.3, rot: h + Math.PI / 2 })); disk(tx, ty, 2.4, 6); }
      for (let r = 0; r + 1 < rows; r += 2) for (let k = 1; k < cols; k += 3) { const [fx, fy] = P(k * 4.4 + 2.2, r * 4.8 + Math.floor(r / 2) * 5 + 7.1); fire(fx, fy); }
      const [ox, oy] = P(cols * 4.4 + 3, (rows - 1) * 2.4 + Math.floor((rows - 1) / 2) * 2.5); props.push(['officerTent', ox, oy, h + Math.PI / 2]); disk(ox, oy, 3.6, 6);
    };
    const fire = (x, y) => { props.push(['campfire', x, y, 0], ['flame', x, y, 0], ['cauldron', x, y, 0]); disk(x, y, 2.2, 6);
      for (let k = 0; k < 3; k++) { const a = rnd() * TAU, r = 1.4 + rnd() * 0.3; civils.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, h: a + Math.PI, uni: 'fr' }); } };
    for (const C of D.camps || []) camp(C.x, C.y, C.h || 0, C.cols, C.rows);
    if (D.tents) { const T0 = D.tents; for (const y of T0.rows) for (let x = T0.x0; x <= T0.x1; x += 4.4) { sc.push(a_.tent(x, y, { w: 2.3, rot: Math.PI / 2 })); disk(x, y, 2.4, 6); } }
    for (const [x, y, r] of D.tentList || []) { sc.push(a_.tent(x, y, { w: 2.3, rot: r })); disk(x, y, 2.4, 6); }
    for (const [x, y] of D.fires || []) fire(x, y);
    for (const [k, x, y, r = 0, b = 1.4, side] of D.props || []) { if (side && fortZone(x, y) && fortZone(x, y) !== 5) continue; props.push([k, x, y, r]); if (b) disk(x, y, b, 6); }
    // the stops' own marks (a calvary at a crossroads...) and the fingerposts
    for (const p of D.pois) if (p.prop) { const [k, dx, dy, r = 0] = p.prop; props.push([k, p.x + dx, p.y + dy, r]); disk(p.x + dx, p.y + dy, 1.3, 6); }
    for (const s of D.signs || []) { props.push(['signpost', s.x, s.y, rnd() * TAU]); disk(s.x, s.y, 0.8, 6); }
    for (const [x, y, h, u] of D.civils || []) { civils.push({ x, y, h, uni: u }); disk(x, y, 1, 6); }
    if (D.yard) { sc.push(a_.fence(D.yard.pts)); line(D.yard.pts, 1.0, 5); for (let k = 0; k < (D.yard.hens || 0); k++) animals.push({ k: 'hen', x: D.yard.hx + rnd() * 10, y: D.yard.hy + rnd() * 6, h: rnd() * TAU, r: 2.5 }); }
    // hills (with a windmill when asked) and the mills
    for (const [hx, hy, hr, hh] of D.hills || []) mounds.push({ x: hx, y: hy, r: hr, h: hh });
    for (const m of D.mills || []) { mills.push(m); if (m.k === 'wind') disk(m.x, m.y, 3.2, 3); }
    const onHill = (x, y, m = 2) => (D.hills || []).some(([hx, hy, hr]) => Math.hypot(x - hx, y - hy) < hr + m);
    // woods (ellipses, a little ragged); hedges
    const gaps = []; for (const r of roads) for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2); for (let k = 0; k < n; k++) gaps.push({ x: a[0] + (b[0] - a[0]) * k / n, y: a[1] + (b[1] - a[1]) * k / n, r: 4.6 }); }
    const woodCon = [];
    const woods = (D.woods || []).map(([cx, cy, rx, ry, k]) => { const P = [], n = Math.max(11, Math.round((rx + ry) / 9)); for (let i = 0; i < n; i++) { const a = i / n * TAU, kk = 0.82 + rnd() * 0.3; P.push([cx + Math.cos(a) * rx * kk, cy + Math.sin(a) * ry * kk]); } woodCon.push(k === 'con'); return P; });
    woods.forEach((P, n) => {                // a road through a wood keeps its way clear
      const [x0, y0, x1, y1] = box(P), gp = gaps.filter(g => g.x > x0 - 6 && g.x < x1 + 6 && g.y > y0 - 6 && g.y < y1 + 6);
      sc.push(a_.wood(P, Object.assign({ seed: 21 + n * 7, gaps: gp }, R.conifer || woodCon[n] ? { kind: 'con' } : {})));
      mark(x0, y0, x1, y1, (x, y) => inPoly(x, y, P) && (!gp.length || !near[Math.floor(y) * W + Math.floor(x)] || roadNear(x, y) > 4.2), 4);   // (near: within 6.5 m of a road; the exact distance is measured only there)
    });
    for (const P of D.hedges || []) { sc.push(a_.hedge(P, { seed: 30 + (P[0][0] | 0) })); line(P, 1.0, 5); }
    // the open world's walls and fences along the high roads (campaign/c1-world.js, owner 3 December 2026)
    const clear = P => !fortPlans.length || !P.some(([x, y]) => fortZone(x, y));      // none in or by a fortress' works
    for (const P of D.roadWalls || []) if (clear(P)) { sc.push(a_.wall(P)); line(P, 0.8, 5); }
    for (const P of D.roadFences || []) if (clear(P)) { sc.push(a_.fence(P)); line(P, 0.6, 5); }
    // the beasts at pasture
    for (const [k, x, y, n] of D.pastures || []) {
      for (let i = 0; i < n; i++) animals.push({ k, x: x + (rnd() - 0.5) * (k === 'sheep' ? 9 : 7), y: y + (rnd() - 0.5) * 6, h: rnd() * TAU, r: k === 'sheep' ? 3.5 : 4 });
      disk(x, y, k === 'sheep' ? 10 : 8, 7);
      if (k === 'sheep') civils.push({ x: x + 6, y: y + 3, h: Math.PI + 0.4, uni: 'cvb' });
    }
    // fields wherever the ground is free and off the roads; in a bocage each has a hedge round it, with a gap
    let nf = 0;
    for (let gx = 0; gx < W; gx += 26) for (let gy = 0; gy < H; gy += 22) {
      const cx = gx + 13 + (rnd() - 0.5) * 6, cyy = gy + 11 + (rnd() - 0.5) * 5, hw = 9 + rnd() * 3.5, hh2 = 7 + rnd() * 2.5, a = (rnd() - 0.5) * 0.5;
      const corner = (u, v) => [cx + Math.cos(a) * u - Math.sin(a) * v, cyy + Math.sin(a) * u + Math.cos(a) * v];
      const P = [corner(-hw, -hh2), corner(hw, -hh2), corner(hw, hh2), corner(-hw, hh2)];
      const ok = P.concat([[cx, cyy], corner(0, -hh2), corner(0, hh2)]).every(([x, y]) => { const i = Math.floor(y) * W + Math.floor(x); return x > 2 && y > 2 && x < W - 2 && y < H - 2 && (!grid[i] || grid[i] === 1) && !near[i] && wetNear(x, y) > 6 && !onHill(x, y); });
      if (!ok || rnd() < 0.22 || (D.nofield || []).some(Q => inPoly(cx, cyy, Q))) continue;
      const reg = D.regions ? D.regions.find(q => cx > q.box[0] && cx < q.box[2] && cyy > q.box[1] && cyy < q.box[3]) : null;
      // the open world's country between the walks (visual audit, 3 December 2026): its fields follow the region
      // (biome.js): hedged meadows in the bocage, open crops in Brabant, wet meadows by the marsh, few in the forest
      const zone = !reg && D.biomes && window.V3D_BIOMES ? V3D_BIOMES.mixOf(D.biomes, D.marsh, cx, cyy, rnd()) : null;   // drawn by the weights: the borders mix
      if (zone === 'marsh' || (zone === 'ardennes' && rnd() < 0.6)) { nf++; continue; }
      const crops = (reg && reg.crops) || (zone === 'brabant' ? ['rye', 'rye', 'wheat', 'green', 'flax'] : null) || D.crops;
      if (reg ? reg.bocage : zone ? zone === 'bocage' || (zone === 'flanders' && rnd() < 0.3) || (zone === 'ardennes' && rnd() < 0.7) : D.bocage) {
        sc.push(a_.field(P, { kind: 'meadow', seed: 3 + nf }));
        const g0 = Math.floor(rnd() * 4), Pk = i => P[(g0 + i) % 4], lerp = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
        // each corner held by two points close to it, so that the hedge's smoothing keeps the field square (owner, 3
        // December 2026: the bocage's hedges looped like snakes)
        const cnr = (i) => [lerp(Pk(i), Pk(i - 1 < 0 ? 3 : i - 1), 0.07), Pk(i), lerp(Pk(i), Pk((i + 1) % 4), 0.07)];
        const Hd = [lerp(Pk(0), Pk(1), 0.6), ...cnr(1), ...cnr(2), ...cnr(3), ...cnr(0), lerp(Pk(0), Pk(1), 0.25)];
        sc.push(a_.hedge(Hd, { seed: 40 + nf })); line(Hd, 1.0, 5);
        if (rnd() < 0.5) for (let i = 0; i < 3; i++) animals.push({ k: 'cow', x: cx + (rnd() - 0.5) * hw, y: cyy + (rnd() - 0.5) * hh2, h: rnd() * TAU, r: 3 });
      }
      else if (rnd() < 0.8) sc.push(a_.field(P, { kind: 'arable', seed: 3 + nf, crop: pick(crops || ['rye', 'flax', 'green', 'plain', 'rye']) })); else sc.push(a_.field(P, { kind: 'orchard', seed: 5 + nf }));
      // the open world: a post-and-rail fence along one or two sides of some fields of Flanders and Brabant (owner, 3
      // December 2026: "afegeix valles"), a metre outside the field
      if (zone === 'flanders' || zone === 'brabant') { const u = rnd(); if (u < 0.4) {
        const out1 = (p, q) => [p[0] + (p[0] - cx) * 0.08, p[1] + (p[1] - cyy) * 0.08], i0 = Math.floor(rnd() * 4), sides = u < 0.15 ? 2 : 1, F = [];
        for (let k = 0; k <= sides; k++) F.push(out1(P[(i0 + k) % 4]));
        sc.push(a_.fence(F)); line(F, 0.6, 5); } }
      nf++;
    }
    sc.unshift(a_.field([[-70, -70], [W + 70, -70], [W + 70, H + 70], [-70, H + 70]], { kind: 'meadow' }));
    for (const w of seas) sc.push(a_.pond(smooth(w.pts, 2)));
    for (const Wl of walls) sc.push(a_.wall(Wl));
    for (const P of D.marsh || []) sc.push(a_.field(P, { kind: 'marsh', seed: 9 }));
    for (const w of waters) {
      sc.push(a_.river(w.P, { width: w.width, arrow: false, water: true, seed: R.seed }));
      // (a footpath or a track over a canal of the open world: a narrow stone footbridge, 2.8 m, not the 4.4 m road bridge; roads v4)
      for (const c of w.cross) if (c.hw === 2.4) sc.push(a_.bridge(c.x, c.y, c.h, { span: w.width + 2, width: c.look === 'path' || c.look === 'track' ? 2.8 : 4.4, stone: true }));
        else if (!w.footbridge) sc.push(a_.ford(c.x, c.y, c.h, { n: Math.ceil((w.width + 2) / 0.85), step: 0.85, seed: 5 }));   // a forest brook's log footbridge: forest3d.js
    }
    for (const [x, y, w, h, o] of D.plazas || []) sc.push(a_.plaza(x, y, w, h, o || {}));   // the depot's place d'armes
    // the open world's ways carry their look (roads3d.js) and its width: a chaussée, a country road, a lane, a track, a footpath
    const LOOK_W = { high: 5.2, road: 4, lane: 3, track: 2.4, path: 1 };
    for (const r of D.roads) sc.push(a_.road(r.pts, r.look ? { kind: r.kind, look: r.look, width: LOOK_W[r.look] } : { kind: r.kind }));
    for (const b of houses) sc.push(a_.building({ x: b.x, y: b.y, w: b.w, h: b.h, rot: b.rot, kind: b.kind }));
    if (D._wall) sc.push(a_.wall(D._wall));
    // a walk may dress its own data last (the depot: the lessons' places, lessons3d.js), in place
    if (typeof D.after === 'function') D.after({ sc, grid, W, H, mark, line, disk, poly, props, civils, walkers, mills, animals });
    return { sc, props, civils, walkers, mills, animals, mounds, grid, roads, wall: D._wall };
  }

  // The trail of the column: { pts, cum, len } like a road (drill.js), growing at the head.
  function trailNew(pts) {
    const T = { pts: [], cum: [], len: 0 }, [a, b] = pts, L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 0.5);
    for (let i = 0; i <= n; i++) trailPush(T, [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);
    return T;
  }
  function trailPush(T, p) { const q = T.pts[T.pts.length - 1]; T.cum.push(q ? T.cum[T.cum.length - 1] + Math.hypot(p[0] - q[0], p[1] - q[1]) : 0); T.pts.push(p); T.len = T.cum[T.cum.length - 1]; }
  function trailGrow(T, h, ds) {                // the head walks ds further along heading h: the tip moves, a new point every half metre
    const n = T.pts.length, tip = T.pts[n - 1], base = T.pts[n - 2], nx = tip[0] + Math.cos(h) * ds, ny = tip[1] + Math.sin(h) * ds;
    if (Math.hypot(tip[0] - base[0], tip[1] - base[1]) < 0.5) { T.pts[n - 1] = [nx, ny]; T.cum[n - 1] = T.cum[n - 2] + Math.hypot(nx - base[0], ny - base[1]); T.len = T.cum[n - 1]; }
    else trailPush(T, [nx, ny]);
  }
  function trailTrim(T, sMin) {                 // drops what the tail has passed (the arc lengths stay as they were)
    let k = 0; while (k < T.pts.length - 3 && T.cum[k + 1] < sMin) k++;
    if (k > 40) { T.pts.splice(0, k); T.cum.splice(0, k); }
  }

  // The men on the trail. The head file takes its facing from a point a little ahead along the heading, not from the
  // last half-metre of the trail (whose direction steps at every new point when the column turns).
  function placeOpen(c) {
    const T = ST.trail, t = T.pts[T.pts.length - 1];
    T.pts.push([t[0] + Math.cos(ST.hd) * 0.6, t[1] + Math.sin(ST.hd) * 0.6]); T.cum.push(T.len + 0.6); T.len += 0.6;
    DRILL.roadPlace(c, T, ST.files);
    T.pts.pop(); T.cum.pop(); T.len -= 0.6;
  }

  // Demi-tour (at the halt): each man faces about where he stands, so the last file is now the head and the right man of
  // each file the left one; the trail is cut to the column and turned round.
  function openAbout() {
    const c = ST.col, T = ST.trail, n = c.s.length, sH = c.s[0], sT = c.s[n - 1], pts = [];
    // a tail behind the trail's start (a column just seated on a short trail) stands on the trail's line drawn back
    const at = sv => { if (sv >= T.cum[0] || T.pts.length < 2) return DRILL.roadAt(T, sv); const A = T.pts[0], B = T.pts[1], L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, k = T.cum[0] - sv; return { x: A[0] - (B[0] - A[0]) / L * k, y: A[1] - (B[1] - A[1]) / L * k }; };
    pts.push(at(sT)); for (let i = 0; i < T.pts.length; i++) if (T.cum[i] > sT && T.cum[i] < sH) pts.push({ x: T.pts[i][0], y: T.pts[i][1] }); pts.push(DRILL.roadAt(T, sH));
    const N = { pts: [], cum: [], len: 0 }; for (let i = pts.length - 1; i >= 0; i--) trailPush(N, [pts[i].x, pts[i].y]);
    const s = c.s.slice(); for (let i = 0; i < n; i++) c.s[i] = sH - s[n - 1 - i];
    ST.files = ST.files.reverse().map(([r, l]) => [l, r]);
    ST.trail = N; const a = N.pts[N.pts.length - 2], b = N.pts[N.pts.length - 1]; ST.hd = Math.atan2(b[1] - a[1], b[0] - a[0]);
    placeOpen(c);
  }
  // world.js: the open world's missions, collectables and state (campaign/c1-world.js); a walk that names its own hooks
  // (the depot: D.hooks = 'DEPOT_HOOKS', depot.js) is served by those
  const WH = () => { const D = O && O.D; return (D && D.hooks ? window[D.hooks] : window.WORLD_HOOKS) || null; };
  // The view of a walk without walking it (lessons3d.js, owner 15 December 2026): the same level object buildOpen
  // makes for the eye (its scene, props, mills, beasts and region), built once and kept, with no column, no hooks and
  // no change to the walk being played. The tutorial's lessons are drawn inside the depot with it.
  const VIEWS = {};
  function walkView(id) {
    if (VIEWS[id]) return VIEWS[id];
    const R = ROUTES[id], D = OPEN[id]; if (!R || !D) return null;
    const gen = genOpen(R, D);
    return (VIEWS[id] = { w: D.w, h: D.h, pad: 16, open: true, scene: MapKit.scene(gen.sc), vauban: D.vauban, grounds: D.grounds, rocks: D.rocks,
      walk: id, world: !!D.world, region: D.region, biomes: D.biomes, props: gen.props, mills: gen.mills, animals: gen.animals, mounds: gen.mounds, D });
  }
  function buildOpen(id) {
    const R = ROUTES[id], D = OPEN[id], gen = genOpen(R, D);
    const g = { R, D, open: true, PATH: null, L: 0, grid: gen.grid, roads: gen.roads, W: D.w, H: D.h };
    G = g; O = g;
    const steps = [{ title: R.title, pose: 'biberon_assenyala', hl: [], unlock: [], mini: () => hint(), done: () => false }];
    const st = D.start[1];
    g.d0 = Math.hypot(D.post[0] - st[0], D.post[1] - st[1]);
    const poiN = D.pois.length;
    return {
      // the scene is the walk view's own, so that a lesson drawn in this world (lessons3d.js) finds the world it stands in built
      w: D.w, h: D.h, pad: 16, open: true, files: 10, start: { x: st[0] - 3, y: st[1] }, obstacles: [], scene: (walkView(id) || {}).scene || MapKit.scene(gen.sc), zone: null, musket: true, goalHeading: 0,
      vauban: D.vauban, grounds: D.grounds, rocks: D.rocks,                  // the depot's fortress, trodden grounds and boulders (country.js)
      driftScale: 0, interlude: true, walk: id, world: !!D.world, region: D.region, biomes: D.biomes, props: gen.props, civils: gen.civils, walkers: gen.walkers, mills: gen.mills, animals: gen.animals, mounds: gen.mounds,
      rain: !!R.rain, riders: [], wagon: () => null,
      tod: () => { if (D.world && WH()) return WH().tod(); const c = ST.col; if (!c || !ST.trail) return D.hours[0]; const t = ST.trail.pts[ST.trail.pts.length - 1], k = clamp(1 - Math.hypot(D.post[0] - t[0], D.post[1] - t[1]) / g.d0, 0, 1);
        return D.hours[0] + (D.hours[1] - D.hours[0]) * k; },
      miniMarks: () => {
        if (D.world && WH()) return WH().marks();
        const out = D.places.filter(p => !p.quiet).map(p => ({ x: p.x, y: p.y, t: tr(p.name), k: p.id === D.dest ? 'dest' : p.k }));
        for (const p of D.pois) out.push({ x: p.x, y: p.y, t: '', k: ST.found && ST.found[p.id] ? 'seen' : 'poi' });
        return out;
      },
      tutorial: { steps, figs: [], startAtencio: true, resetStep: () => 0 },
      goalText: D.world ? tr(D.goal || 'Seguir l\'ordre del dia: l\'estrella vermella (★) de la brúixola i del mapa (M).') : tr('Destinació:') + ' ' + tr(R.dest.name),
      endText: R.arrive[1],
      objectives: D.world ? null : [                          // the world has no checklist: the order of the day leads (world.js)
        { t: tr('Passar per') + ' ' + R.village + ' ' + tr('amb les files serrades'), ok: () => ST.village },
        { t: tr(poiN === 3 ? 'Escoltar les tres històries d\'en Biberon (◆ al mapa)' : 'Escoltar les quatre històries d\'en Biberon (◆ al mapa)'), ok: () => ST.found && D.pois.every(p => ST.found[p.id]) },
        { t: tr('Fer alto davant de:') + ' ' + lc1(tr(R.guard)), ok: () => ST.done }
      ],
      win: () => false,
      over(ctx, M, mini) {
        if (mini || G !== g) return;
        if (D.world) { if (WH() && WH().over) WH().over(ctx, M); return; }   // the open world and the depot: their own marks (the waypoint)
        const MK = window.MARK3D;
        if (MK) { if (!ST.done) MK.ring(ctx, M, D.post[0], D.post[1], 5, 'goal'); for (const p of D.pois) if (!(ST.found && ST.found[p.id])) MK.ring(ctx, M, p.x, p.y, p.r, 'go', { on: false }); return; }   // the plain ground marks (owner, 4 December 2026)
        ctx.save(); ctx.setLineDash([8, 6]); ctx.lineWidth = 2.2;
        if (!ST.done) { ctx.strokeStyle = 'rgba(179,38,30,.85)'; ctx.beginPath(); ctx.arc(D.post[0] * M, D.post[1] * M, 5 * M, 0, TAU); ctx.stroke(); }
        ctx.strokeStyle = 'rgba(227,176,60,.95)';
        for (const p of D.pois) if (!(ST.found && ST.found[p.id])) { ctx.beginPath(); ctx.arc(p.x * M, p.y * M, p.r * M, 0, TAU); ctx.stroke(); }
        ctx.restore();
      },
      onReset() {
        G = g; O = g; end.classList.remove('show'); document.body.classList.remove('intlE'); songStop(); askClose(); chapClose(true); jourClose();
        Object.assign(ST, { col: null, village: false, warned: false, blocked: false, closing: false, inVillage: false, done: false, stepT: 0, atEnd: false,
          t: 0, busy: 0, q: [], quiet: 0, rest: false, restK: 0, asked: {}, found: {}, seen: {}, lured: {}, signs: {}, blockT: 0, blockSaid: 0, fast: false, userRotT: 0, myRot: null, chapter0: false });
        const n = FILES, col = { s: [], v: 0, gap: DRILL.RULES.road.closedGap, wide: DRILL.RULES.road.closedWide, mode: 'halt', t: 0 };
        ST.trail = trailNew(D.start); ST.hd = Math.atan2(D.start[1][1] - D.start[0][1], D.start[1][0] - D.start[0][0]);
        for (let i = 0; i < n; i++) col.s.push(ST.trail.len - i * col.gap);
        ST.col = col;
        ST.files = []; for (let f = 0; f < n; f++) ST.files.push([co.members.find(m => m.file === f && m.rank === 1), co.members.find(m => m.file === f && m.rank === 0)]);
        placeOpen(col);
        for (const m of co.members) { m.dx = 0; m.dy = 0; m._j = (Math.random() - 0.5) * 0.7; }
        co.atencio = true; co.arm = 'portez';
        if (!D.world) ALLY.push(Object.assign(buildEnemy({ name: R.guard, flag: 'fl', cx: D.guard[0], cy: D.guard[1], h: D.guard[2], nFiles: 8 }), { picket: true, shoots: false }));
        if (D.world && WH()) WH().reset(g);
        labelsBuild(); panelSync();
      },
      tick(dt) { openTick(dt); }
    };
  }

  // what stands at a point: the grid's code, a man of the guard, or one of our own files behind the head
  function blockedAt(x, y) {
    const g = O, xi = Math.floor(x), yi = Math.floor(y);
    if (xi < 0 || yi < 0 || xi >= g.W || yi >= g.H) return 1;
    const v = g.grid[yi * g.W + xi]; if (v) return v;
    for (const a of ALLY) for (const m of a.men || []) if (m.alive !== false && Math.abs(m.x - x) < 1.3 && Math.abs(m.y - y) < 1.3 && Math.hypot(m.x - x, m.y - y) < 1.2) return 6;
    for (let f = 3; f < ST.files.length; f++) for (const m of ST.files[f]) if (m && Math.hypot(m.x - x, m.y - y) < 1.1) return 8;
    return 0;
  }
  function ahead(h, turn, look = LOOK) {        // the first thing on the head's way for look metres, turning as asked
    const t = ST.trail.pts[ST.trail.pts.length - 1]; let x = t[0], y = t[1];
    for (let s = 0.7; s <= look + 0.01; s += 0.7) { h += turn * 0.7 / TURN_R; x += Math.cos(h) * 0.7; y += Math.sin(h) * 0.7; const v = blockedAt(x, y); if (v) return v; }
    return 0;
  }
  // Nobody walks into a thing he can go round (owner, 15 December 2026): with no key held, the head takes the free turn
  // nearest the one it wanted, looking AVOID metres on, so that it begins to turn in time (a man of the guard, a peasant,
  // a cow, the corner of a hedge or of a house); null when every turn is blocked.
  const AVOID = 8;
  function freeTurn(h, turn, look) {
    for (let d = 0; d <= 2.001; d += 0.25) for (const t of d ? [turn + d, turn - d] : [turn]) if (t >= -1.001 && t <= 1.001 && !ahead(h, clamp(t, -1, 1), look)) return clamp(t, -1, 1);
    return null;
  }
  // The files and the pace are the player's, and apart (owner, 17 December 2026, replacing the automatic pas de route
  // of 15 December): the files open (Pas de route – Marche) or closed (Serrez vos rangs – Marche), Q turning from one to
  // the other, and at either the pace ordered (ordinaire 1, accéléré 2, charge 3). Neither is ever taken by itself, and
  // both are kept halted (W marches off at them). Only a narrow street or a gate closes open files (an open column does
  // not fit), and out of it they open again. ST.narrow says the files are closed for the street.
  const PACE_KEYS_ = ['ordinari', 'accelerat', 'carrega'];
  function paceFiles(c, narrow) {
    if (ST.pace === 'route') { ST.pace = 'ordinari'; ST.open = true; }   // (the order of the first try)
    ST.nearN = !!narrow; ST.narrow = !!ST.open && !!narrow;
    c.pace = ST.pace || 'ordinari';
    if (c.mode === 'halt') return;
    const want = ST.open && !narrow ? 'route' : 'closed';
    if (c.mode !== want) { c.mode = want; c.t = 0; if (want === 'closed' && co.arm === 'volonte') co.arm = 'portez'; }
  }
  function assist(h) {                          // on a road, with no key held: keep to the road (the branch the head is facing)
    const t = ST.trail.pts[ST.trail.pts.length - 1]; let best = null;
    for (const r of O.roads) {
      const P = r.pts; let bi = -1, bd = 3.6;
      for (let i = 1; i < P.length; i++) { const d = segD(t[0], t[1], P[i - 1], P[i]); if (d < bd) { bd = d; bi = i; } }
      if (bi < 0) continue;
      let dir = Math.atan2(P[bi][1] - P[bi - 1][1], P[bi][0] - P[bi - 1][0]), fw = 1;
      if (Math.cos(dir - h) < 0) { dir += Math.PI; fw = -1; }
      const off = Math.abs(wrapA_(dir - h)); if (off > 0.9) continue;
      if (!best || off < best.off) best = { off, P, i: bi, fw };
    }
    if (!best) return 0;
    // aim at the point of the road 5 m on
    let i = best.i, left = 5, x = t[0], y = t[1];
    const P = best.P; let k = best.fw > 0 ? i : i - 1;
    while (left > 0 && k >= 0 && k < P.length) { const d = Math.hypot(P[k][0] - x, P[k][1] - y); if (d >= left) { x += (P[k][0] - x) * left / d; y += (P[k][1] - y) * left / d; left = 0; } else { left -= d; x = P[k][0]; y = P[k][1]; k += best.fw; } }
    return clamp(wrapA_(Math.atan2(y - t[1], x - t[0]) - h) * 2.2, -1, 1);
  }

  // the narrow street of the village (D.street: { pts: [a, b], hw, say }): a band hw metres each side of the line a–b
  function inStreet(x, y) {                     // the open world has many (D.narrows): the street the point is in, or false
    const N = O && (O.D.narrows || (O.D.street ? [O.D.street] : null)); if (!N) return false;
    for (const S of N) {
      const [a, b] = S.pts, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), u = ((x - a[0]) * dx + (y - a[1]) * dy) / L, v = Math.abs((x - a[0]) * dy - (y - a[1]) * dx) / L;
      if (u >= 0 && u <= L && v < S.hw) return S;
    }
    return false;
  }
  function openStep(dt) {
    const c = ST.col, D = O.D, T = ST.trail;
    const want = (KEY.d ? 1 : 0) - (KEY.a ? 1 : 0);
    if (want) ST.byHand = (ST.byHand || 0) + dt;                            // (the guided first day waits for a turn by hand)
    // the waypoint of the open world (world.js): the column marches there by itself while no key is held
    const auto = !want && D.world && WH() && WH().steer ? WH().steer(ST.hd, T.pts[T.pts.length - 1]) : null;
    let turn = want || (auto != null ? auto : assist(ST.hd)), code = 0;
    ST.noWay = false;
    if (c.mode !== 'halt') {
      if (!want && ahead(ST.hd, turn, AVOID)) { const t2 = freeTurn(ST.hd, turn, AVOID) ?? freeTurn(ST.hd, turn, LOOK); if (t2 != null) turn = t2; }
      code = ahead(ST.hd, turn);
      if (code && !want) ST.noWay = true;
    }
    // the narrow street of a village or a gate: the files close before it (paceFiles), and the head marks
    // time (never an order) until they are closed
    const head = T.pts[T.pts.length - 1], vz = inStreet(head[0], head[1]);
    const tl = ST.files[ST.files.length - 1], tm = tl && (tl[0] || tl[1]);
    const near = vz || inStreet(head[0] + Math.cos(ST.hd) * 10, head[1] + Math.sin(ST.hd) * 10) || (tm && inStreet(tm.x, tm.y));
    paceFiles(c, !!near);
    ST.blocked = c.mode === 'route' && vz;
    const vz2 = vz || inStreet(head[0] + Math.cos(ST.hd) * 10, head[1] + Math.sin(ST.hd) * 10);
    if (vz2 && !ST.warned && (quietNow() && c.mode === 'closed' || guided() && c.mode !== 'route')) ST.warned = true;   // closed already, or halted: nothing to say, nobody is cut short
    if (vz2 && !ST.warned) { ST.warned = true; SFX.chime(); sayNow('biberon_assenyala', D.world ? streetSay(vz2.say || D.street.say) : vz2.say || D.street.say, 6000); }
    if (D.world && !near) ST.warned = false;
    let tight = true; for (let i = 1; i < c.s.length; i++) if (c.s[i - 1] - c.s[i] > DRILL.RULES.road.closedGap + 0.15) { tight = false; break; }
    ST.closing = c.mode === 'closed' && !tight && vz;
    if (vz && c.mode === 'closed' && tight) ST.inVillage = true;
    if (ST.inVillage && !ST.village && !vz && co.members.every(m => !inStreet(m.x, m.y))) { ST.village = true;
      if (D.world) { ST.village = false; ST.inVillage = false; if (WH()) WH().village && WH().village(); }
      else if (ST.open) say('biberon_somriu', 'Ja som fora del poble. Les files tornen a obrir-se, al pas de route.', 6000); }
    ST.code = code;
    c.hold = !!code || ST.blocked || ST.closing;
    const s0 = c.s[0];
    DRILL.roadStep(c, { len: T.len + 50 }, dt);
    const ds = Math.max(0, c.s[0] - T.len);
    if (ds > 0) { ST.hd = wrapA_(ST.hd + turn * ds / TURN_R); trailGrow(T, ST.hd, ds); c.s[0] = T.len; }
    else c.s[0] = Math.min(c.s[0], T.len);
    if (c.s[0] < s0) c.s[0] = s0;
    placeOpen(c);
    trailTrim(T, c.s[c.s.length - 1] - 6);
  }

  const D0w = () => !!(O && O.D.world);
  // in the open world Captain Le Jay himself gives the order (the line of the map names the street's town)
  function streetSay(t) {
    const m = /^El carrer (de |d')(.+?) és estret/.exec(t); if (!m) return t;
    return tr('El carrer {DP} és estret: Serrez vos rangs! Hi passarem amb les files serrades.').replace('{DP}', m[1] + tr(m[2])).replace('{P}', tr(m[2]));
  }
  // the guided first day (journal.js, FIRST): one thing at a time; only the place it speaks of can be found meanwhile
  const guided = () => D0w() && !!(window.FIRST && FIRST.on());
  function openTick(dt) {
    DRILL.time(1);
    // (no trail yet: a column left by another kind of level, before this one's reset seats it; owner, 18 December 2026:
    // «després de l'últim nivell se m'ha quedat la pantalla en negre … no puc apretar cap tecla»: the frame threw here)
    const c = ST.col, g = O; if (!c || !g || !ST.trail || G !== g || screen !== 'game' || paused || tutOpen() || chapOn()) return;
    ST.t += dt;
    co.state = 'parat'; co.cansament = 100;
    if (!ST.chapter0 && ST.t > 1.2 && !D0w()) { ST.chapter0 = true; chapOpen(chOrder()[0], true); return; }
    const n = ST.fast && c.mode !== 'halt' ? 3 : 1;
    DRILL.time(n);                                            // the cadre lives in the walk's time as well (drill.js)
    for (let k = 0; k < n; k++) openStep(dt);
    const D = g.D, head = ST.trail.pts[ST.trail.pts.length - 1];
    // a blocked head: Biberon says why, once in a while
    if (c.mode !== 'halt' && ST.code) { ST.blockT += dt; if (ST.blockT > 0.6 && ST.t - ST.blockSaid > 9) { ST.blockSaid = ST.t; sayNow('biberon_assenyala', BLOCK[ST.code] || BLOCK[1], 5000); } } else ST.blockT = 0;
    ST.restK = clamp(ST.restK + (ST.rest ? dt / 2 : -dt), 0, 1);
    if (ST.restK > 0) for (const m of co.members) m.h += (m._j || 0) * ST.restK;
    // the footsteps of every pace, on the ground under each file, are ambience.js's (the web's SFX.step without it)
    if (!window.AMB && c.mode === 'closed' && c.v > 0 && !c.hold) { ST.stepT += dt; if (ST.stepT >= 60 / DRILL.roadCad(c)) { ST.stepT = 0; SFX.step(co.members.length, false); } } else ST.stepT = 0;
    // the places: a banner the first time the head enters one
    // (a place with no name, a lesson's plateau of lessons3d.js, is not announced)
    if (!guided()) for (const p of D.places) if (p.name && !ST.seen[p.id] && Math.hypot(head[0] - p.x, head[1] - p.y) < p.r) { ST.seen[p.id] = true; if (D.world && window.NOTE) NOTE('<b>' + tr(p.name) + '</b><small>' + tr(D.region) + ' · ' + tr(D.date) + '</small>', { ms: 4200 }); else banner(p); }
    // the fingerposts
    if (!guided()) for (let i = 0; i < D.signs.length; i++) { const s = D.signs[i]; if (!ST.signs[i] && Math.hypot(head[0] - s.x, head[1] - s.y) < 7) { ST.signs[i] = true; signToast(s); } }
    // the chapters: Biberon draws the player to each place once, and tells the chapter there
    for (const p of D.pois) {
      if (ST.found[p.id] || !thereYet(p.id) || (guided() && !FIRST.poi(p.id))) continue;
      const d = Math.hypot(head[0] - p.x, head[1] - p.y);
      if (d < p.r) { ST.found[p.id] = true; if (guided()) { SFX.chime && SFX.chime(); } else if (D.world && window.NOTE) noteFound(p.id); else chapOpen(p.id, true); panelSync(); return; }
      if (!ST.lured[p.id] && d < p.lure && ST.t >= ST.busy && !guided() && !(window.PODCAST && PODCAST.speaking())) { ST.lured[p.id] = true; if (D.world && window.NOTE) NOTE('◆ <b>' + tr('Biberon') + ':</b> ' + tr(p.lure_t), { ms: 6000 }); else sayNow('biberon_assenyala', p.lure_t, 8000); }
    }
    speechTick(dt);
    // the camera turns slowly behind the column, unless the player turns it (← →)
    if (keysDown.has('ArrowLeft') || keysDown.has('ArrowRight')) ST.userRotT = 8; else ST.userRotT = Math.max(0, ST.userRotT - dt);
    if (follow && !ST.userRotT && c.v > 0) { const want = Math.atan2(-Math.cos(ST.hd), -Math.sin(ST.hd)); rot = wrapA_(rot + wrapA_(want - rot) * Math.min(1, dt * 0.6)); }
    if (D.world) { if (WH()) WH().tick(dt, head); panelSync(); return; }
    // the end: the company halts before the guard
    if (!ST.done && c.mode === 'halt' && c.v === 0 && Math.hypot(head[0] - D.post[0], head[1] - D.post[1]) < 10) {
      ST.done = true; songStop(); SFX.ding(); sayNow('biberon_somriu', g.R.arrive[0], 5000);
      const lv = level; setTimeout(() => { if (level === lv && screen === 'game') arrive(); }, 2400);
    }
    panelSync();
  }

  // ---- the names of the places: in the view above them, a banner on entering, the fingerposts, the compass ----
  const ui = document.createElement('div'); ui.id = 'open3';
  ui.innerHTML = '<div class="labs"></div><div class="cmp g3p"><div class="rail"></div><i class="mid"></i></div><div class="ban"><b></b><small></small></div><div class="toast g3p"></div>';
  document.body.appendChild(ui);
  const labs = ui.querySelector('.labs'), cmp = ui.querySelector('.rail'), ban = ui.querySelector('.ban'), toast = ui.querySelector('.toast');
  let labEls = [];
  function labelsBuild() {
    labs.innerHTML = ''; labEls = [];
    if (!O) return;
    for (const p of O.D.places) { if (p.quiet) continue; const e = document.createElement('div'); e.className = 'lab ' + p.k; e.textContent = tr(p.name); labs.appendChild(e); labEls.push([p, e]); }
  }
  function banner(p) {
    const D = O.D;
    ban.querySelector('b').textContent = tr(p.name);
    ban.querySelector('small').textContent = tr(D.region) + ' · ' + tr(D.date);
    ban.classList.remove('on'); void ban.offsetWidth; ban.classList.add('on');
  }
  let toastT = 0;
  function signToast(s) {
    const D = O.D, rows = s.to.map(id => { const p = D.places.find(q => q.id === id); const d = Math.hypot(p.x - s.x, p.y - s.y), a = Math.atan2(p.y - s.y, p.x - s.x);
      const rel = wrapA_(a - Math.atan2(-Math.cos(rot), -Math.sin(rot))), arr = '↑↗→↘↓↙←↖'[((Math.round(rel / (Math.PI / 4)) % 8) + 8) % 8];
      return '<div><span class="ar">' + arr + '</span>' + tr(p.name) + '<em>' + Math.round(d / 10) * 10 + ' m</em></div>'; });
    if (D.world && window.NOTE) { NOTE('<small>' + tr('Pal indicador') + '</small><span class="rows">' + rows.join('') + '</span>', { ms: 6000 }); return; }
    toast.innerHTML = '<small>' + tr('Pal indicador') + '</small>' + rows.join('');
    toast.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove('on'), 7000);
  }
  function openUi() {                           // once a frame (requestAnimationFrame): labels and compass follow the camera
    requestAnimationFrame(openUi);
    const on = !!(O && G === O && level && level.walk === O.R.id && screen === 'game' && document.body.classList.contains('intl'));
    ui.classList.toggle('on', on);
    if (!on) return;
    const V = window.V3D_VIEW, K = window.V3D_KIT, cv = document.getElementById('c3d');
    if (V && K && cv) {
      const r = K.viewRect ? K.viewRect() : cv.getBoundingClientRect(), v = new K.T3.Vector3(), cam = V.cam3;
      for (const [p, e] of labEls) {
        const lx = p.lx ?? p.x, ly = p.ly ?? p.y; v.set(lx, K.hgt(lx, ly) + (p.k === 'town' ? 13 : 6), ly).project(cam);
        const vis = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
        e.style.display = vis ? '' : 'none';
        if (vis) e.style.transform = 'translate(' + (r.left + (v.x + 1) / 2 * r.width).toFixed(0) + 'px,' + (r.top + (1 - v.y) / 2 * r.height).toFixed(0) + 'px) translate(-50%,-100%)';
      }
    }
    // the compass: 200° of the horizon about the way the view looks, with the stops and Philippeville
    const D = O.D, fwd = Math.atan2(-Math.cos(rot), -Math.sin(rot)), c0 = { x: (cam.x + canvas.width / 2) / M, y: (cam.y + canvas.height / 2) / M }, span = Math.PI * 1.1;
    const t = ST.trail ? ST.trail.pts[ST.trail.pts.length - 1] : [c0.x, c0.y];
    const marks = [['N', -Math.PI / 2], ['E', 0], ['S', Math.PI / 2], ['O', Math.PI], ['NE', -Math.PI / 4], ['SE', Math.PI / 4], ['SO', Math.PI * 3 / 4], ['NO', -Math.PI * 3 / 4]].map(([l, a]) => ['d', (typeof I18N !== 'undefined' && I18N.lang === 'en') ? l.replace('O', 'W') : l, a]);
    if (D.world && WH()) for (const q of WH().compass(t)) marks.push(q);
    else {
      for (const p of D.pois) if (!(ST.found && ST.found[p.id])) marks.push(['p', '◆', Math.atan2(p.y - t[1], p.x - t[0]), Math.hypot(p.x - t[0], p.y - t[1])]);
      const p = D.places.find(q => q.id === D.dest); marks.push(['x', '★ ' + tr(p.name), Math.atan2(D.post[1] - t[1], D.post[0] - t[0]), Math.hypot(D.post[0] - t[0], D.post[1] - t[1])]);
    }
    // no two marks on top of each other: the place of the orders first, then the nearest, then the points of the compass
    let html = ''; const W_ = cmp.clientWidth || 560, laid = [];
    const rank = q => q[0] === 'x' ? (String(q[1]).startsWith('★') ? 0 : 1) : q[0] === 'd' ? 4 : 2;
    marks.sort((a, b) => rank(a) - rank(b) || (a[3] || 0) - (b[3] || 0));
    for (const [k, l, a, d] of marks) {
      const rel = wrapA_(a - fwd); if (Math.abs(rel) > span / 2) continue;
      let x = 50 + rel / span * 100, px = x / 100 * W_; const hw = k === 'x' ? Math.max(20, l.length * 3.6 + 4) : k === 'p' ? 16 : l.length === 1 ? 8 : 10;
      px = Math.max(hw + 4, Math.min(W_ - hw - 4, px)); x = px / W_ * 100;            // whole at the edges, never cut
      const hit = p_ => laid.some(q => Math.abs(q[0] - p_) < q[1] + hw);
      if (hit(px)) {                                         // a story beside the name of the orders' place: moved to its edge, on its own side; the rest gives way
        if (k !== 'p') continue;
        const q = laid.find(q => Math.abs(q[0] - px) < q[1] + hw), s = px < q[0] ? -1 : 1, to = [s, -s].map(z => q[0] + z * (q[1] + hw + 1)).find(p_ => Math.abs(p_ - px) < 80 && p_ > hw && p_ < W_ - hw && !hit(p_));
        if (to == null) continue; px = to; x = px / W_ * 100;
      }
      laid.push([px, hw]);
      html += '<span class="' + k + (l.length === 1 && k === 'd' ? ' card' : '') + '" style="left:' + x.toFixed(1) + '%">' + l + (d != null ? '<em>' + Math.round(d) + ' m</em>' : '') + '</span>';
    }
    if (cmp._h !== html) { cmp._h = html; cmp.innerHTML = html; }
  }
  requestAnimationFrame(openUi);

  // ---- Biberon's chapters: a card with the history and its map; the journal keeps them ----
  const chap = document.createElement('div'); chap.id = 'chap3';
  chap.innerHTML = '<div class="card g3p"><div class="tx"><div class="hd"><img alt="Biberon"><div><small></small><h3></h3></div></div><div class="ps"></div>' +
    '<div class="ft"><span class="n"></span><button class="btn-main" type="button"></button></div></div><div class="mp"></div></div>';
  document.body.appendChild(chap);
  const jour = document.createElement('div'); jour.id = 'jour3';
  jour.innerHTML = '<div class="card g3p"><div class="hd"><b></b><span class="n"></span><button type="button" class="jx" aria-label="Tancar">×</button></div><p class="in"></p><div class="ls"></div></div>';
  document.body.appendChild(jour);
  const chapOn = () => chap.classList.contains('show') || jour.classList.contains('show');
  const chOrder = () => Object.keys(O.D.chapters);          // the chapters in their order: the first opens at the start
  let fromJour = false;                                     // the chapter was opened from the list: closing it goes back there
  function chapOpen(id, fresh) {
    const D = O && O.D, C = D && D.chapters[id]; if (!C) return;
    fromJour = !fresh && jour.classList.contains('show'); jourClose();
    chap.querySelector('img').src = AV[C.pose] || AV.biberon;
    chap.querySelector('h3').textContent = tr(C.title);
    chap.querySelector('small').textContent = tr(C.when);
    chap.querySelector('.ps').innerHTML = C.paras.map(p => '<p>' + tr(p) + '</p>').join('');
    const mp = chap.querySelector('.mp');
    if (C.map && window.HISTMAP) mp.innerHTML = HISTMAP.svg(C.map);
    else if (C.list) mp.innerHTML = '<div class="lst"><b>' + tr(C.list.title) + '</b><ol>' + C.list.items.map((t, i) => '<li' + (i === C.list.mark ? ' class="me"' : '') + '>' + tr(t) + '</li>').join('') + '</ol></div>';
    else mp.innerHTML = '';
    const k = chOrder().indexOf(id) + 1, all = chOrder().filter(thereYet), nf = all.filter(q => !D.pois.some(p => p.id === q) || ST.found[q]).length;
    chap.querySelector('.n').textContent = fromJour || !fresh ? tr('Del diari de la companyia') : (D.world ? '' : tr('Capítol') + ' ' + k + ' · ') + tr('històries trobades') + ': ' + nf + ' / ' + all.length;
    chap.querySelector('button').textContent = tr('Continuar') + ' (' + tr('Espai') + ')';
    chap.classList.add('show'); SFX.chime && SFX.chime();
  }
  // in the open world a history found is a quiet line, not a card: the journal keeps it (L), and Biberon tells it on
  // the road when his podcast has its episode (owner, 15 December 2026)
  function noteFound(id) {
    const C = O.D.chapters[id], told = window.PODCAST && Object.values(PODCAST.EP).some(E => E.poi === id);
    NOTE('◆ ' + tr('Nova història d\'en Biberon') + (C ? ': <b>' + tr(C.title) + '</b>' : '') + '<small>' + (told ? tr('Te l\'explicarà pel camí') + ' · ' : '') + tr('Al diari (L)') + '</small>', { ms: 5500 });
  }
  function chapClose(silent) {
    if (!chap.classList.contains('show')) return;
    chap.classList.remove('show');
    if (!silent && fromJour) { fromJour = false; jourOpen(); return; }
    fromJour = false;
    if (!silent && O && ST.col) { const c = ST.col; if (c.mode === 'halt' && !ST.done && ST.t < 3) hintSay(); }
  }
  function hintSay() { if (window.NOTE) NOTE(tr('Segueix l\'estrella vermella de la brúixola. Els llibres daurats ◆ són les històries d\'en Biberon.'), { ms: 9000 }); sayNow('biberon_somriu', 'Som-hi, chasseur!', 4000); }
  chap.querySelector('button').onclick = () => chapClose();
  // the stories so far, mission by mission: only those the campaign has reached (world.js, reached); the ones still to
  // be found are named by the place they wait at. A story opened from here comes back here when it is closed.
  const thereYet = id => !(O && O.D.world && window.WORLD && WORLD.reached) || WORLD.reached(id);
  function jourOpen() {
    if (!O) return;
    const D = O.D, L = chOrder().filter(thereYet), got = id => !D.pois.some(q => q.id === id) || !!ST.found[id];
    const blk = [...new Set(L.map(id => D.chapters[id].block || ''))], ML = window.CAMP_LEVELS || {};
    const nOf = b => { const B = (D.blocks || []).find(q => q.id === b); return B ? +(Object.keys(ML).find(k => ML[k].id === B.mission) || 0) : 0; };
    const card = id => {
      const C = D.chapters[id], p = D.pois.find(q => q.id === id), place = p ? D.places.find(q => q.id === p.at) : null;
      return got(id) ? '<button type="button" class="c3" data-c="' + id + '"><span class="r">◆</span><span class="l"><b>' + tr(C.title) + '</b><small>' + tr(C.when || '') + '</small></span></button>'
        : '<div class="c3 off"><span class="r">◇</span><span class="l"><b>' + tr('Encara no l\'has trobada') + '</b><small>' + (place ? tr('A prop de:') + ' ' + tr(place.name).replace(/^The /, 'the ') : '') + '</small></span></div>';
    };
    const nf = L.filter(got).length;
    jour.querySelector('.hd b').textContent = tr('Les històries d\'en Biberon');
    jour.querySelector('.hd .n').textContent = nf + ' / ' + L.length;
    jour.querySelector('.in').textContent = tr('Cada història s\'aprèn passant pel lloc on va passar (◆ al mapa i a la brúixola). Clica\'n una per llegir-la.');
    jour.querySelector('.ls').innerHTML = blk.sort((a, b) => nOf(b) - nOf(a)).map(b => {                       // the mission of now first, then back to the first
      const B = (D.blocks || []).find(q => q.id === b), n = B ? Object.keys(ML).find(k => ML[k].id === B.mission) : null;
      return (B ? '<h4>' + (n ? '<b>' + n + ' · ' + tr(ML[n].t || '') + '</b>' : '') + '<small>' + tr(B.region) + ' · ' + tr(B.date) + '</small></h4>' : '') + '<div class="gr">' + L.filter(id => (D.chapters[id].block || '') === b).map(card).join('') + '</div>';
    }).join('');
    jour.classList.add('show');
  }
  function jourClose() { jour.classList.remove('show'); }
  jour.onclick = e => { if (e.target.closest('.jx')) { jourClose(); if (ST.col) panelSync(); return; } const b = e.target.closest('[data-c]'); if (b && b.dataset.c) chapOpen(b.dataset.c, false); else if (e.target === jour) jourClose(); };

  const css3 = document.createElement('style');
  css3.textContent = `
    #open3{display:none} #open3.on{display:block}
    body.hud3off #open3 .cmp, body.hud3off #open3 .labs{display:none}
    #open3 .labs{position:fixed;inset:0;pointer-events:none;z-index:4;overflow:hidden}
    #open3 .lab{position:absolute;left:0;top:0;white-space:nowrap;font:italic 600 15px/1 "Alegreya",Georgia,serif;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.85),0 0 8px rgba(0,0,0,.45);letter-spacing:.02em}
    #open3 .lab.town{font:700 20px/1 "Alegreya",Georgia,serif;letter-spacing:.08em;text-transform:uppercase}
    #open3 .lab::after{content:"";display:block;width:1px;height:14px;margin:4px auto 0;background:rgba(255,255,255,.75)}
    #open3 .cmp{position:fixed;left:50%;top:calc(max(14px,env(safe-area-inset-top,0px)) + 64px);pointer-events:none!important;transform:translateX(-50%);width:min(560px,calc(100vw - 860px));min-width:300px;height:36px;border-radius:12px;overflow:hidden;z-index:30;pointer-events:none}
    #open3 .rail{position:absolute;inset:0} body.vista #open3 .cmp{display:none}
    #open3 .rail>span{position:absolute;top:50%;transform:translate(-50%,-50%);font:700 11px var(--glab);color:var(--gtm);white-space:nowrap;text-align:center;line-height:1}
    #open3 .rail span.card{font-size:14px;color:var(--ga)}
    #open3 .rail span.p{color:#e3b03c;font-size:15px}
    #open3 .rail span.x{color:#e2685a;font-size:12px;letter-spacing:.04em}
    #open3 .rail .icoi{vertical-align:-4px;margin:0} #open3 .rail .icoi svg{width:15px;height:15px} #open3 .rail span.p .icoi svg{width:17px;height:17px}
    #open3 .rail span.x .icoi{margin-right:4px} #open3 .rail span.p .icoi{display:block;height:17px;vertical-align:0} #open3 .rail em{display:block;font:600 9.5px var(--glab);font-style:normal;color:var(--gtm);margin-top:2px}
    #open3 .mid{position:absolute;left:50%;top:0;bottom:0;border-left:1px solid var(--grule)}
    #open3 .ban{position:fixed;left:50%;top:21%;transform:translateX(-50%);text-align:center;pointer-events:none;opacity:0;z-index:30;white-space:nowrap}
    #open3 .ban b{display:block;font:400 clamp(2rem,5vw,3.4rem)/1 var(--display,Georgia,serif);letter-spacing:.18em;text-transform:uppercase;color:#fff;text-shadow:0 2px 10px rgba(0,0,0,.6)}
    #open3 .ban small{display:block;margin-top:.5rem;font:italic 500 1.05rem var(--display,Georgia,serif);color:#f1e6c8;text-shadow:0 1px 6px rgba(0,0,0,.7);letter-spacing:.06em}
    #open3 .ban.on{animation:ban3 4.6s ease forwards}
    @keyframes ban3{0%{opacity:0;transform:translate(-50%,8px)}12%{opacity:1;transform:translate(-50%,0)}78%{opacity:1}100%{opacity:0}}
    #open3 .toast{pointer-events:none!important;position:fixed;right:20px;top:calc(max(14px,env(safe-area-inset-top,0px)) + 250px);padding:10px 14px;border-radius:12px;min-width:200px;opacity:0;transition:opacity .4s;pointer-events:none;z-index:30}
    #open3 .toast.on{opacity:1}
    #open3 .toast small{display:block;font:700 10px var(--glab);letter-spacing:.08em;text-transform:uppercase;color:var(--gtm);margin-bottom:6px}
    #open3 .toast div{display:flex;gap:8px;align-items:baseline;font:600 14px var(--glab);color:var(--ga);padding:2px 0}
    #open3 .toast .ar{width:18px;text-align:center;color:var(--ggold,#e3c172)} #open3 .toast em{margin-left:auto;font-style:normal;font-size:11px;color:var(--gtm)}
    #chap3,#jour3{position:fixed;inset:0;z-index:96;display:none;align-items:center;justify-content:center;background:rgba(10,14,28,.45);padding:16px;box-sizing:border-box}
    #chap3.show,#jour3.show{display:flex}
    #chap3 .card{display:flex;gap:26px;align-items:stretch;border-radius:18px;padding:24px 26px;color:var(--gt);width:min(1080px,100%);max-height:calc(100vh - 32px);box-sizing:border-box;overflow:auto}
    #chap3 .tx{flex:1 1 400px;display:flex;flex-direction:column;min-width:0}
    #chap3 .hd{display:flex;gap:14px;align-items:center;margin-bottom:14px}
    #chap3 .hd img{width:72px;height:72px;object-fit:cover;object-position:50% 15%;border-radius:50%;background:var(--gc);border:2px solid var(--ge);flex:none}
    #chap3 .hd small{font:700 11.5px var(--glab);letter-spacing:.09em;text-transform:uppercase;color:var(--gtm)}
    #chap3 h3{font:italic 600 30px/1.08 var(--ghead);color:var(--ga);margin:3px 0 0}
    #chap3 .ps p{margin:0 0 12px;font:500 16.5px/1.52 var(--glab);color:var(--gt)}
    #chap3 .ft{margin-top:auto;display:flex;align-items:center;justify-content:space-between;gap:12px;padding-top:10px;border-top:1px solid var(--grule)}
    #chap3 .ft .btn-main{flex:none;width:auto;margin:0;padding:9px 18px;font:700 13px var(--glab);letter-spacing:.05em;text-transform:uppercase;border-radius:11px;background:var(--ga);border:1px solid var(--ga);color:var(--gai);box-shadow:none;cursor:pointer}
    #chap3 .ft .n{font:600 12.5px var(--glab);color:var(--gtm)}
    #chap3 .mp{flex:1 1 440px;display:flex;align-items:center;justify-content:center;min-width:0}
    #chap3 .mp:empty{display:none}
    #chap3 .hmap{width:100%;height:auto;max-height:calc(100vh - 100px);border-radius:12px;border:1px solid var(--ge)}
    #chap3 .lst{background:var(--gc);border:1px solid var(--gce);border-radius:14px;padding:16px 20px;width:100%;box-sizing:border-box}
    #chap3 .lst b{font:italic 600 21px/1.2 var(--ghead);color:var(--ga)}
    #chap3 .lst ol{margin:9px 0 0;padding-left:1.6rem;font:500 15.5px/1.6 var(--glab);color:var(--gt)}
    #chap3 .lst li.me{font-weight:800;color:var(--ga)}
    #jour3 .card{display:flex;flex-direction:column;border-radius:18px;padding:20px 22px 0;width:min(940px,100%);max-height:calc(100vh - 32px);box-sizing:border-box;color:var(--gt);overflow:hidden}
    #jour3 .hd{display:flex;align-items:center;gap:12px;flex:none}
    #jour3 .hd b{font:italic 600 28px/1.1 var(--ghead);color:var(--ga)} #jour3 .hd .n{font:700 14px var(--glab);color:var(--gtm);padding:3px 10px;border-radius:9px;background:var(--gc);border:1px solid var(--gce)}
    #jour3 .jx{margin:0 0 0 auto;width:38px;height:38px;flex:none;border-radius:11px;background:var(--gc);border:1px solid var(--gce);color:var(--gt);font:600 22px/1 var(--glab);cursor:pointer;padding:0;box-shadow:none} #jour3 .jx:hover{background:var(--gch);border-color:var(--ga)}
    #jour3 .in{flex:none;margin:6px 0 12px;padding-bottom:12px;border-bottom:1px solid var(--grule);font:500 14.5px/1.45 var(--glab);color:var(--gtm)}
    #jour3 .ls{flex:1;min-height:0;overflow:auto;padding:0 6px 20px 0}
    #jour3 h4{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 12px;margin:14px 0 9px} #jour3 h4:first-child{margin-top:2px} #jour3 h4 b{font:italic 600 19px/1.2 var(--ghead);color:var(--gt)} #jour3 h4 small{font:600 12.5px var(--glab);color:var(--gtm)}
    #jour3 .gr{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:10px}
    #jour3 .c3{display:flex;gap:11px;align-items:flex-start;text-align:left;width:100%;margin:0;box-sizing:border-box;padding:12px 14px;border-radius:14px;background:var(--gc);border:1px solid var(--gce);color:var(--gt);box-shadow:none;text-transform:none;letter-spacing:0;height:auto;min-height:62px;white-space:normal;justify-content:flex-start;line-height:1.3}
    #jour3 button.c3{cursor:pointer} #jour3 button.c3:hover{background:var(--gch);border-color:var(--ga)}
    #jour3 .c3 .r{flex:none;font:400 16px/1.3 var(--glab);color:var(--ggold,#e3b03c)} #jour3 .c3 .l{min-width:0;flex:1;white-space:normal;text-transform:none;letter-spacing:0} #jour3 .c3 b{display:block;font:700 15.5px/1.3 var(--glab)} #jour3 .c3 small{display:block;margin-top:3px;font:500 13px/1.35 var(--glab);color:var(--gtm)}
    #jour3 .c3.off{background:transparent;border-style:dashed} #jour3 .c3.off b{font-weight:600;color:var(--gtm)} #jour3 .c3.off .r{color:var(--gtm)}
    @media (max-width:760px){#chap3 .card{flex-direction:column}}`;
  document.head.appendChild(css3);

  // ---- the traffic: a countryman's wagon coming down the road, a messenger on horseback overtaking the column ----
  function wagonAt() {
    if (!G || G.sW1 === null || !ST.col) return null;
    const p = side(ST.wagonS, 3.3); return { x: p.x, y: p.y, driver: 'cvl' };
  }
  function riderTick(dt) {
    const r = ST.rider, g = G;
    if (!r.on && !r.gone && ST.t > 2) { r.on = true; r.s = 0; r.x = side(0, -3.6).x; r.y = side(0, -3.6).y; }
    if (!r.on) return;
    // through the village and over the bridge he rides on the crown of the road, so he waits on the verge until the
    // column has cleared them (he never rides through the files)
    let ns = r.s + 3.8 * dt;
    const zones = [[g.sV0, g.sV1]]; if (g.sR !== null) zones.push([g.sR - 6, g.sR + 6]);
    for (const [a, b] of zones) {
      const stop = a - 8, busy = ST.col.s.some(x => x > a - 13 && x < b + 4) && ST.col.s[0] > r.s - 1;
      if (r.s <= stop + 0.01 && ns > stop && busy) ns = Math.max(r.s, stop);
    }
    r.s = ns;
    if (r.s >= g.L - 1) { r.on = false; r.gone = true; return; }
    const sm = (a, b, s) => clamp(Math.min((s - (a - 7)) / 6, ((b + 7) - s) / 6), 0, 1);   // on the crown of the road through the village and over the bridge
    let k = sm(g.sV0, g.sV1, r.s); if (g.sR !== null) k = Math.max(k, sm(g.sR - 6, g.sR + 6, r.s));
    const p = side(r.s, -3.6 * (1 - k)), q = side(r.s + 0.8, -3.6 * (1 - sm(g.sV0, g.sV1, r.s + 0.8)));
    r.h = Math.atan2(q.y - p.y, q.x - p.x); r.x = p.x; r.y = p.y;
  }

  // ---- Biberon's voice: one line at a time ----
  const camping = () => !!(window.BIVOUAC && BIVOUAC.active());   // the camp stops Biberon's story at once (podcast.js)
  const quietNow = () => (window.PODCAST && PODCAST.speaking() && !camping()) || guided();
  function say(pose, text, ms = 9000) { ST.q.push([pose, text, ms]); }
  function sayNow(pose, text, ms) {                // a world's hooks may lend the line another voice (the depot: Captain Le Jay)
    const v = O && O.D.world && WH() && WH().voice ? WH().voice(pose) : null;
    // one voice at a time (owner, 23 December 2026): in the open world, while Biberon tells a story aloud or the guided
    // first day goes on, a line of somebody else is a quiet notice; it never cuts him short
    if (D0w() && window.NOTE && (quietNow())) { NOTE('<b>' + tr(v ? v[1] : 'Biberon') + ':</b> ' + tr(text), { ms: Math.min(ms || 5000, 7000) }); return; }
    if (v && window.LEJAY && /Le Jay$/.test(v[1])) ms = Math.max(ms, LEJAY.line(text, camping()) * 1000 + 600);   // spoken, when it is recorded (lejay.js)
    reac(v ? v[0] : pose, '<b>' + tr(v ? v[1] : 'Biberon') + ':</b> ' + tr(text), ms); ST.busy = ST.t + ms / 1000 + 0.8; ST.quiet = 0; }
  function speechTick(dt) {
    ST.quiet += dt;
    if (ST.q.length && (ST.t >= ST.busy || (D0w() && quietNow())) && !tutOpen()) { const [pose, text, ms] = ST.q.shift(); sayNow(pose, text, ms); }
  }

  function hint() {
    const c = ST.col; if (!c || !G) return '';
    const R = G.R;
    if (G.open && !ST.trail) return '';                    // not seated yet (openTick)
    if (G.open) {
      const D = G.D, t = ST.trail.pts[ST.trail.pts.length - 1], nf = D.pois.filter(p => ST.found[p.id]).length;
      if (D.world && WH() && !ST.blocked && !ST.closing && !ST.code) return WH().hint();
      if (ST.done) return tr('Destinació assolida:') + ' ' + tr(R.dest.name) + '.';
      if (ST.blocked || ST.closing) return tr('La companyia marca el pas mentre les files de darrere serren.');
      if (Math.hypot(t[0] - D.post[0], t[1] - D.post[1]) < 16) return tr('Ordena <b>Halte</b> (Espai) davant de la guàrdia.');
      if (ST.rest) return tr('Halte – Repos. Per continuar, marxa amb <b>W</b>.');
      if (c.mode === 'halt') return tr('Marxa amb <b>W</b> · files obertes o serrades amb <b>Q</b> · el pas: <b>1</b> ordinaire, <b>2</b> accéléré, <b>3</b> charge · gira amb <b>A</b> i <b>D</b> · alto amb <b>Espai</b>.');
      if (ST.code) return tr('La companyia no pot passar: gira amb <b>A</b> o <b>D</b>, o fes <b>Halte</b> (Espai) i <b>Demi-tour</b> (X).');
      return tr(R.dest.name) + ': <b>' + Math.round(Math.hypot(t[0] - D.post[0], t[1] - D.post[1])) + ' m</b> · ' + tr('històries') + ' ' + nf + ' / ' + D.pois.length + (ST.fast ? ' · ' + tr('marxa ràpida ×3') : '');
    }
    if (ST.done) return tr('Destinació assolida:') + ' ' + tr(R.dest.name) + '.';
    if (ST.blocked || ST.closing) return tr('La companyia marca el pas mentre les files de darrere serren.');
    if (ST.atEnd || c.s[0] > G.sPost - 9) return tr('Ordena <b>Halte</b> davant de la guàrdia.');
    if (ST.rest) return tr('Halte – Repos. Per continuar, marxa amb <b>W</b>.');
    if (c.mode === 'halt') return tr('Ordena <b>En avant – Marche</b> (W).');
    return tr(R.dest.name) + ': <b>' + Math.max(0, Math.round(G.sPost - c.s[0])) + ' m</b>';
  }

  function roadTick(dt) {
    DRILL.time(1);
    const c = ST.col, g = G; if (!c || !g || screen !== 'game' || paused || tutOpen()) return;
    ST.t += dt;
    co.state = 'parat'; co.cansament = 100;                   // the web's own march is not used here: the column moves on the road
    const head = c.s[0], tail = c.s[c.s.length - 1], R = g.R;
    // Marquez le pas (never an order): at the village the head marks time while the files are open
    paceFiles(c, head >= g.sV0 - 12 && tail <= g.sV1);   // the files close before the village (and open again after it at the pas de route)
    ST.blocked = c.mode === 'route' && head >= g.sV0 - 4 && head < g.sV1;
    if (head >= g.sV0 - 12 && head < g.sV1 && !ST.warned) { ST.warned = true; SFX.chime(); sayNow('biberon_assenyala', 'Ve un poble i el carrer és estret. Haurem de serrar les files.', 6000); }
    if (head >= g.sV0 - 4 && tail <= g.sV1 && c.mode === 'closed') ST.inVillage = true;
    if (ST.inVillage && tail > g.sV1 && !ST.village) { ST.village = true; if (ST.open) say('biberon_somriu', 'Ja som fora del poble. Les files tornen a obrir-se, al pas de route.', 6000); }
    let tight = true; for (let i = 1; i < c.s.length; i++) if (c.s[i - 1] - c.s[i] > DRILL.RULES.road.closedGap + 0.15) { tight = false; break; }
    ST.closing = c.mode === 'closed' && !tight && head >= g.sV0 - 4 && head < g.sV0 + 1;
    c.hold = ST.blocked || ST.closing;
    DRILL.time(ST.fast && c.mode !== 'halt' ? 3 : 1);          // the cadre lives in the walk's time as well (drill.js)
    for (let k = DRILL.time(); k > 0; k--) DRILL.roadStep(c, g.PATH, dt);
    DRILL.roadPlace(c, g.PATH, ST.files);
    // at a halt with Repos the men ground arms and turn a little where they stand
    ST.restK = clamp(ST.restK + (ST.rest ? dt / 2 : -dt), 0, 1);
    if (ST.restK > 0) for (const m of co.members) m.h += (m._j || 0) * ST.restK;
    ST.atEnd = c.s[0] >= g.L - 0.01;
    if (!window.AMB && c.mode === 'closed' && c.v > 0 && !ST.blocked && !ST.closing) { ST.stepT += dt; if (ST.stepT >= 60 / DRILL.roadCad(c)) { ST.stepT = 0; SFX.step(co.members.length, false); } } else ST.stepT = 0;
    // Biberon along the road, by the country and in the quiet stretches
    while (R.lines && ST.said < R.lines.length && head / g.L >= R.lines[ST.said][0]) { const [, pose, text] = R.lines[ST.said++]; say(pose, text, 9000); }
    speechTick(dt);
    // the traffic
    if (ST.wagonOn && ST.t > 0.5 && ST.wagonS > g.sW1) ST.wagonS = Math.max(g.sW1, ST.wagonS - 1.0 * dt);
    riderTick(dt);
    // the countrymen on the farm tracks walk to and fro (they turn where they stand: they are not soldiers)
    for (const w of level.walkers || []) {
      w.t += dt; const per = 22, k = (w.t % (2 * per)) / per, f = k < 1 ? k : 2 - k, gg = clamp((f - 0.08) / 0.84, 0, 1);
      const nx = lerp(w.a[0], w.b[0], gg), ny = lerp(w.a[1], w.b[1], gg);
      if (Math.hypot(nx - w.x, ny - w.y) > 1e-4) w.h = Math.atan2(ny - w.y, nx - w.x);
      w.x = nx; w.y = ny;
    }
    // the end: the company halts before the guard
    if (!ST.done && c.mode === 'halt' && c.s[0] > g.sPost - 9) {
      ST.done = true; songStop(); SFX.ding(); sayNow('biberon_somriu', R.arrive[0], 5000);
      const lv = level; setTimeout(() => { if (level === lv && screen === 'game') arrive(); }, 2400);
    }
    panelSync();
  }

  // ======================================================================================================
  // 3. The song: the Chant de guerre pour l'armée du Rhin (Strasbourg, April 1792), sung by the company
  // ======================================================================================================
  // A male unison choir synthesised with Web Audio (detuned sawtooths, a slow vibrato, three vowel formants), scaled by
  // the music volume of Configuració → Àudio. The first couplet: its two melodic lines, each sung twice.
  const MEL = [
    [[62, .75], [62, .25], [67, 1], [67, 1], [69, 1], [69, 1], [74, 1.5], [71, .75], [67, .25], [0, .5]],
    [[67, .75], [71, .25], [67, 1], [64, 1], [72, 2], [69, .75], [66, .25], [67, 2], [0, 1]]
  ];
  const LYR = ['Allons enfants de la Patrie,', 'Le jour de gloire est arrivé!', 'Contre nous de la tyrannie', 'L\'étendard sanglant est levé.'];
  const BEAT = 0.46;
  const SONG = { ac: null, on: false, oscs: [], tm: [], bus: null };
  function songVoices(ac) {
    const bus = ac.createGain(); bus.gain.value = 0; bus.connect(ac.destination);
    const inp = ac.createGain();
    for (const [f, q, g] of [[700, 5, 1], [1150, 7, 0.55], [2500, 9, 0.25]]) { const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; const gg = ac.createGain(); gg.gain.value = g; inp.connect(b); b.connect(gg); gg.connect(bus); }
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; const lg = ac.createGain(); lg.gain.value = 0.18; inp.connect(lp); lp.connect(lg); lg.connect(bus);
    const lfo = ac.createOscillator(); lfo.frequency.value = 5.2; const lfoG = ac.createGain(); lfoG.gain.value = 9; lfo.connect(lfoG); lfo.start();
    return { bus, inp, lfo, lfoG };
  }
  function songNote(V, t, midi, dur) {
    const ac = SONG.ac, f = 440 * Math.pow(2, (midi - 69) / 12) / 2, env = ac.createGain();
    env.gain.setValueAtTime(0.0001, t); env.gain.linearRampToValueAtTime(1, t + 0.06); env.gain.setValueAtTime(1, t + Math.max(0.07, dur - 0.08)); env.gain.linearRampToValueAtTime(0.0001, t + dur);
    env.connect(V.inp);
    for (const [cents, mul, g] of [[-11, 1, 0.3], [0, 1, 0.34], [9, 1, 0.3], [4, 2, 0.12]]) {
      const o = ac.createOscillator(), og = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = f * mul; o.detune.value = cents + (Math.random() - 0.5) * 4;
      V.lfoG.connect(o.detune); og.gain.value = g; o.connect(og); og.connect(env); o.start(t); o.stop(t + dur + 0.05); SONG.oscs.push(o);
    }
  }
  function songPass() {
    if (!SONG.on) return;
    const ac = SONG.ac, V = SONG.V; let t = ac.currentTime + 0.15;
    SONG.oscs = [];
    const lines = [0, 1, 0, 1];
    lines.forEach((li, k) => {
      const t0 = t; SONG.tm.push(setTimeout(() => { if (SONG.on) singCap(LYR[k]); }, (t0 - ac.currentTime) * 1000));
      for (const [m, b] of MEL[li]) { if (m) songNote(V, t, m, b * BEAT); t += b * BEAT; }
    });
    SONG.tm.push(setTimeout(() => singCap(''), (t - ac.currentTime) * 1000));
    SONG.tm.push(setTimeout(songPass, (t - ac.currentTime + 4) * 1000));
  }
  function songStart() {
    if (SONG.on) return;
    const C = window.AudioContext || window.webkitAudioContext;
    SONG.on = true; ST.sing = true;
    if (C && SFX.S.on && SFX.S.music !== false) {
      if (!SONG.ac) SONG.ac = new C();
      if (SONG.ac.state === 'suspended') SONG.ac.resume();
      SONG.V = songVoices(SONG.ac);
      SONG.V.bus.gain.setTargetAtTime(0.22 * (SFX.S.musicVol ?? 1), SONG.ac.currentTime, 0.3);
      songPass();
    } else {                                 // with the music off, only the words are shown
      let k = 0; const cap = () => { if (!SONG.on) return; singCap(LYR[k % 4]); k++; SONG.tm.push(setTimeout(cap, 4200)); }; cap();
    }
    panelSync();
  }
  function songStop() {
    if (!SONG.on && !ST.sing) return;
    SONG.on = false; ST.sing = false; for (const t of SONG.tm) clearTimeout(t); SONG.tm = [];
    if (SONG.ac && SONG.V) {
      const V = SONG.V, ac = SONG.ac, now = ac.currentTime; V.bus.gain.setTargetAtTime(0, now, 0.15);
      for (const o of SONG.oscs) { try { o.stop(now + 0.6); } catch (e) { /* already stopped */ } }
      SONG.oscs = []; setTimeout(() => { try { V.bus.disconnect(); V.lfo.stop(); } catch (e) { /* gone */ } }, 900); SONG.V = null;
    }
    singCap(''); panelSync();
  }
  const singEl = document.createElement('div'); singEl.id = 'sing3';
  function singCap(t) { singEl.innerHTML = t ? '<span>♪</span> ' + t : ''; singEl.classList.toggle('on', !!t); }

  // ======================================================================================================
  // 4. The board of the march, in the glass of the 3D interface
  // ======================================================================================================
  const css2 = document.createElement('style');
  css2.textContent = `
    body.intl #rose3, body.intl #board3, body.intl #reason3, body.intl #ucEnRow, body.intlE #intl3, body.intlE #ask3{display:none !important;}
    body.hud3off #intl3, body.hud3off #ask3{display:none !important;}
    #intl3{position:absolute;left:20px;bottom:20px;display:none;padding:12px 16px;border-radius:14px;box-sizing:border-box;width:max-content;max-width:calc(100vw - 32px)}
    body.intl #intl3{display:flex;}
    #intl3 .grp{position:relative;display:flex;flex-direction:column;gap:6px;flex:none}
    #intl3 .grp+.grp{margin-left:18px}
    #intl3 .grp+.grp::before{content:"";position:absolute;left:-9px;top:2px;bottom:-2px;border-left:1px solid var(--grule)}
    #intl3 .gh{display:flex;align-items:baseline;justify-content:space-between;gap:12px;height:26px;margin-bottom:2px}
    #intl3 .gh b{font:italic 600 18px/1 var(--ghead);color:var(--ga)}
    #intl3 .gh small{font:700 10px var(--glab);letter-spacing:.08em;text-transform:uppercase;color:var(--gtm);white-space:nowrap}
    #intl3 .row{display:flex;gap:6px;height:30px}
    #intl3 .c3{width:142px;padding-right:28px}
    #intl3 .c3 .l{flex:1}
    #intl3 .c3.wide{width:290px}
    #intl3 .c3.halte{background:rgba(201,71,58,.85);border-color:rgba(255,191,179,.45);color:#fff} #intl3 .c3.halte kbd{color:rgba(255,255,255,.75)}
    #intl3 .c3.halte.sel{background:rgba(160,48,38,.95)}
    #intl3 .row.pace,#intl3 .row.files{gap:4px;align-items:center}
    #intl3 .row .rl{width:34px;flex:none;font:700 9.5px var(--glab);letter-spacing:.08em;text-transform:uppercase;color:var(--gtm)}
    #intl3 .row.files .c3.pc{width:124px}
    #intl3 .c3.pc{width:81.3px;padding:0;justify-content:center}
    #intl3 .c3.pc .l{flex:none;font-size:10.5px;letter-spacing:.02em;margin-right:6px}
    #intl3 .c3.pc kbd{right:3px;top:1px;font-size:8.5px}
    #intl3 .c3.pc.pick{border-color:var(--ga);box-shadow:inset 0 0 0 1px var(--ga);color:var(--ga)}
    #intl3 .c3.pc.nar{opacity:.75;background-image:repeating-linear-gradient(135deg,transparent 0 5px,rgba(255,255,255,.14) 5px 9px)}
    #ask3{position:absolute;left:20px;bottom:150px;display:none;flex-direction:column;gap:6px;padding:12px 14px;border-radius:14px;width:min(380px,calc(100vw - 32px));box-sizing:border-box}
    #ask3.show{display:flex;}
    #ask3 .gh{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:2px}
    #ask3 .gh b{font:italic 600 18px/1 var(--ghead);color:var(--ga)}
    #ask3 .gh small{font:700 10px var(--glab);letter-spacing:.08em;text-transform:uppercase;color:var(--gtm)}
    #ask3 .c3{width:100%;height:auto;min-height:30px;padding:6px 10px;justify-content:flex-start;text-align:left;line-height:1.25}
    #ask3 .c3 .l{white-space:normal;font-size:13px;letter-spacing:0;text-transform:none;font-weight:600}
    #ask3 .c3.done{opacity:.6}
    #sing3{position:fixed;left:50%;top:calc(max(18px,env(safe-area-inset-top,0px)) + 52px);transform:translateX(-50%);z-index:31;pointer-events:none;opacity:0;transition:opacity .5s;
      font-family:var(--display,Georgia,serif);font-style:italic;font-size:clamp(1rem,2vw,1.35rem);color:#fff;text-shadow:0 1px 4px rgba(0,0,0,.7);white-space:nowrap}
    #sing3.on{opacity:1;} #sing3 span{color:var(--ggold,#e3c172);font-style:normal;}
    #intlEnd{position:fixed;inset:0;z-index:95;display:none;align-items:center;justify-content:center;background:rgba(20,30,60,.35);}
    #intlEnd.show{display:flex;}
    #intlEnd .card{background:var(--sheet,#fff);border:1px solid var(--line,#999);border-top:4px solid var(--chasseur,#2f6b3a);border-radius:4px;padding:1.4rem 1.8rem;
      text-align:center;width:min(460px,calc(100vw - 32px));box-sizing:border-box;}
    #intlEnd img{width:120px;display:block;margin:-4px auto 6px;filter:drop-shadow(0 3px 4px rgba(10,15,40,.35));}
    #intlEnd h3{font-family:var(--display,Georgia,serif);font-weight:400;font-size:1.8rem;color:var(--bleu,#1f3a78);margin:0 0 .4rem;}
    #intlEnd p{margin:0 0 1.1rem;color:var(--muted,#555);}
    #intlEnd .row{display:flex;gap:.7rem;justify-content:center;flex-wrap:wrap;}
    #endmsg #btnWalk{font-size:1rem;padding:.5rem 1.2rem;}`;
  document.head.appendChild(css2);
  document.body.appendChild(singEl);
  const ic = n => (window.UI3 && UI3.icon ? UI3.icon(n) : '');
  const GROUPS = [
    ['Marxa', 'mx', [[['march', 'fwd', 'En avant', 'W'], ['halt', 'halt', 'Halte', 'Espai']], [['rest', 'rest', 'Repos', 'R'], ['about', 'uturn', 'Demi-tour', 'X']]]],
    ['Arma', 'ar', [[['portez', 'portez', 'Portez', '4'], ['bras', 'bras', 'Au bras', '5']], [['epaule', 'epaule', 'Épaule dr.', '6'], ['volonte', 'volonte', 'À volonté', '7']]]],
    ['Companyia', 'cp', [[['sing', 'sing', 'Cantar', 'C'], ['ask', 'ask', 'Preguntar', 'B']], [['fast', 'fwd', 'Ràpid ×3', 'T'], ['journal', 'ask', 'Històries', 'M']], [['skip', 'skip', 'Saltar el camí', 'N']]]]
  ];
  const panel = document.createElement('div'); panel.id = 'intl3'; panel.className = 'g3';
  // the files and the pace (owner, 17 December 2026), two rows at the head of the march: the files open (pas de route)
  // or closed, and the pace, slowest first; what is ordered stays marked, halted too, since En avant (W) marches off at it
  const FILES_ = [['open', 'Obertes', 'Q', 'Pas de route: files obertes, cadascú al seu pas'], ['shut', 'Serrades', 'Q', 'Serrez vos rangs: files serrades, al pas']];
  const PACES_ = [['ordinari', 'Ordinaire', '1', 'pas ordinaire: 76/min'], ['accelerat', 'Accéléré', '2', 'pas accéléré: 100/min'], ['carrega', 'Charge', '3', 'pas de charge: 120/min']];
  const segRow = (cls, L, lab) => '<div class="row ' + cls + '"><span class="rl">' + lab + '</span>' + L.map(([o, l, key, t]) => '<div class="c3 pc" data-o="' + o + '" title="' + t + '"><span class="l cap3">' + l + '</span><kbd>' + key + '</kbd></div>').join('') + '</div>';
  const paceRow = segRow('files', FILES_, 'Files') + segRow('pace', PACES_, 'Pas');
  panel.innerHTML = GROUPS.map(([t, k, rows]) => '<div class="grp"><div class="gh"><b>' + t + '</b><small data-s="' + k + '"></small></div>' + (k === 'mx' ? paceRow : '') +
    rows.map(r => '<div class="row">' + r.map(([o, i, l, key]) => '<div class="c3' + (o === 'halt' ? ' halte' : '') + (r.length === 1 ? ' wide' : '') + '" data-o="' + o + '">' + ic(i) + '<span class="l cap3">' + l + '</span><kbd>' + key + '</kbd></div>').join('') + '</div>').join('') + '</div>').join('');
  const ask = document.createElement('div'); ask.id = 'ask3'; ask.className = 'g3';
  (document.getElementById('g3') || document.body).append(panel, ask);
  // W, A and D steer the column (the arrow keys keep the camera); A and D are held, the others are orders. W is En
  // avant with the files and at the pace ordered last (closed, the ordinaire at first); Q opens the files (Pas de route)
  // or closes them (Serrez vos rangs), 1 the pas ordinaire, 2 the pas accéléré, 3 the pas de charge (owner, 17 December
  // 2026: the files and the pace are apart, and neither is taken by itself);
  // Space Halte, X Demi-tour, R Repos, as in the battles (ui.js). One keymap for both (owner, 15 December 2026;
  // docs/CONTROLS_AUDIT.md): S, which is En arrière in the battles, does nothing on the march, and the quick march is
  // T, since F is the fire chain in the battles.
  const KEYS = { w: 'march', q: 'files', '1': 'ordinari', '2': 'accelerat', '3': 'carrega', ' ': 'halt', r: 'rest', '4': 'portez', '5': 'bras', '6': 'epaule', '7': 'volonte', c: 'sing', b: 'ask', t: 'fast', m: 'journal', n: 'skip', x: 'about', j: 'jour', e: 'act', k: 'camp', p: 'company', l: 'diary', i: 'stores', o: 'finds' };   // j e k p l i o: the open world only (world.js, journal.js)

  const end = document.createElement('div'); end.id = 'intlEnd';
  end.innerHTML = '<div class="card"><img alt="Biberon"><h3></h3><p></p><div class="row"><button class="btn-sec" type="button" data-go="map">Sortir a l\'inici</button><button class="btn-main" type="button" data-go="next"></button></div></div>';
  document.body.appendChild(end);
  end.querySelector('[data-go="map"]').onclick = () => { end.classList.remove('show'); showScreen('title'); };
  end.querySelector('[data-go="next"]').onclick = () => { const R = G && G.R; end.classList.remove('show'); if (R) startLevel(R.next); };

  const levelN = id => { const c = CAMP_BY_ID[id]; return (c && c.n) || (typeof CAMP !== 'undefined' ? CAMP.findIndex(x => x.id === id) + 1 : ''); };
  function order(k) {
    const c = ST.col; if (!c || !G || paused || tutOpen() || ST.done) return;
    if (G.D && G.D.world && WH() && WH().order(k)) return;
    if (k === 'jour') k = 'journal';                      // a walk out of the world: the journal of chapters is on M
    const moving = c.mode !== 'halt';
    const no = t => { sayNow('biberon', t, 4000); };
    if (ST.pace === 'route') { ST.pace = 'ordinari'; ST.open = true; }
    if (k === 'files' || k === 'open' || k === 'shut') {           // Q, or a click on the files: open or close them, no step taken
      const op = k === 'files' ? !ST.open : k === 'open';
      if (op === !!ST.open) return;
      ST.open = op; paceFiles(c, !!ST.nearN); SFX.click && SFX.click(); panelSync(); return;
    }
    if (k === 'route' || k === 'closed') {                          // Pas de route – Marche, Serrez vos rangs – Marche (the voice, the camp)
      ST.open = k === 'route'; k = moving ? null : (ST.pace || 'ordinari');
      if (!k) { paceFiles(c, !!ST.nearN); SFX.click && SFX.click(); panelSync(); return; }
    }
    if (k === 'march') k = ST.pace || 'ordinari';                       // En avant – Marche: with the files and at the pace ordered last
    if (VOICE_O[k] && !VOICE_RUN_ && typeof voiceLearnClick === 'function') voiceLearnClick(VOICE_O[k]);   // a phrase not understood, then this order by key or click: the voice learns it
    if (PACE_KEYS_.includes(k) && moving && !ST.rest && (ST.pace || 'ordinari') === k) return;
    if (k === 'fast') { ST.fast = !ST.fast; SFX.click && SFX.click(); panelSync(); return; }
    if (k === 'journal') { if (!G.open) return; if (jour.classList.contains('show')) jourClose(); else jourOpen(); return; }
    if (k === 'about') {                                  // Demi-tour: every man faces about where he stands; the last file leads
      if (!G.open) return no('Aquí no cal: només hem de seguir la carretera.');
      if (moving || c.v > 0) return no('Primer ens hem d\'aturar. No podem fer mitja volta caminant.');
      openAbout(); SFX.click && SFX.click(); panelSync(); return;
    }
    if (PACE_KEYS_.includes(k)) {             // En avant (Pas ordinaire), Pas accéléré, Pas de charge – Marche
      if (ST.rest || co.arm === 'repose') { ST.rest = false; co.arm = 'portez'; }
      ST.pace = k;
      if (c.mode === 'halt') { c.mode = ST.open ? 'route' : 'closed'; c.t = 0; }
      paceFiles(c, !!ST.nearN);
    } else if (k === 'halt') { c.mode = 'halt'; songStop(); if (co.arm === 'volonte') co.arm = 'portez'; }
    else if (k === 'rest') {
      if (moving || c.v > 0) return no('Primer ens hem d\'aturar. No podem descansar caminant.');
      if (ST.rest) return;
      ST.rest = true; co.arm = 'repose';
    } else if (k === 'portez' || k === 'bras' || k === 'epaule') { co.arm = k; ST.rest = false; }
    else if (k === 'volonte') {
      if (c.mode !== 'route') return no(ST.narrow ? 'Al carrer estret anem amb les files serrades. Quan en sortim, ja portarem l\'arma com vulguem.' : 'Per portar l\'arma com vulguem, primer hem d\'obrir les files.');
      co.arm = 'volonte'; ST.rest = false;
    } else if (k === 'sing') {
      if (ST.sing) { songStop(); SFX.click && SFX.click(); return; }
      if (!moving) return no('Cantem quan marxem. Aturats, val més descansar.');
      songStart();
    } else if (k === 'ask') { askToggle(); }
    else if (k === 'skip') { arrive(); return; }
    SFX.click && SFX.click(); panelSync();
  }
  panel.onclick = e => { const b = e.target.closest('[data-o]'); if (b && !b.classList.contains('off')) order(b.dataset.o); };
  function panelSync() {
    const c = ST.col; if (!c) return;
    const moving = c.mode !== 'halt', pace = ST.pace || 'ordinari', sel = { march: moving, halt: c.mode === 'halt' && !ST.rest, rest: ST.rest,
      portez: co.arm === 'portez', bras: co.arm === 'bras', epaule: co.arm === 'epaule', volonte: co.arm === 'volonte', sing: !!ST.sing, ask: ask.classList.contains('show'),
      fast: !!ST.fast, journal: jour.classList.contains('show'), jour: jour.classList.contains('show') };
    const off = { volonte: c.mode !== 'route', rest: moving || c.v > 0, sing: !moving && !ST.sing, journal: !G.open, about: !G.open || moving || c.v > 0 };
    for (const b of panel.querySelectorAll('[data-o]')) { const k = b.dataset.o;
      if (b.classList.contains('pc')) { const on = k === 'open' ? !!ST.open : k === 'shut' ? !ST.open : k === pace;
        b.classList.toggle('sel', moving && on); b.classList.toggle('pick', !moving && on); b.classList.toggle('nar', moving && k === 'open' && !!ST.narrow); continue; }
      b.classList.toggle('sel', !!sel[k]); b.classList.toggle('off', !!off[k]); }
    // the state of the march: moving, the pace and its cadence (the files closed for a street at the pas de route);
    // halted, the pace W will march off at
    const PN = { ordinari: 'ordinaire', accelerat: 'accéléré', carrega: 'charge' };
    const fl = ST.narrow ? tr('serrades: carrer estret') : tr(ST.open ? 'obertes' : 'serrades');
    const mx = moving ? (c.hold ? tr('marquez le pas') : fl + ' · ' + tr(PN[pace]) + ' · ' + Math.round(DRILL.roadCad(c)) + '/min')
      : (ST.rest ? tr('repos') : tr('alto')) + ' · W: ' + fl + ', ' + tr(PN[pace]);
    const AR = { portez: 'portez armes', bras: 'au bras', epaule: 'épaule droite', volonte: 'à volonté', repose: 'reposez' };
    const sm = (k, t) => { const e = panel.querySelector('[data-s="' + k + '"]'); if (e && e.textContent !== t) e.textContent = t; };
    sm('mx', mx); sm('ar', AR[co.arm] || ''); sm('cp', ST.sing ? tr('cantant') : '');
  }
  function askToggle() { if (ask.classList.contains('show')) askClose(); else askOpen(); }
  function askOpen() {
    if (!G) return;
    const list = QS.concat(G.R.qs || []);
    ask.innerHTML = '<div class="gh"><b>' + tr('Preguntar a Biberon') + '</b><small>B · Esc</small></div>' + list.map(([q], i) => '<div class="c3' + (ST.asked[i] ? ' done' : '') + '" data-q="' + i + '"><span class="l">' + tr(q) + '</span></div>').join('');
    ask.classList.add('show'); ask._list = list; panelSync();
  }
  function askClose() { ask.classList.remove('show'); if (ST.col) panelSync(); }
  ask.onclick = e => {
    const b = e.target.closest('[data-q]'); if (!b) return;
    const [, a] = ask._list[+b.dataset.q]; ST.asked[+b.dataset.q] = true; askClose();
    sayNow('biberon_somriu', a, Math.max(7000, a.length * 70));
  };
  addEventListener('keydown', e => {
    if (screen !== 'game' || !level || !level.interlude || paused || S.on || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (tutOpen() || end.classList.contains('show')) return;
    const k = e.key.toLowerCase();
    if (D0w() && window.WORLD && WORLD.windowOn && WORLD.windowOn()) return;   // a window of the open world is open: its keys are world.js's (L closes the diary; W does not march under it)
    if (chap.classList.contains('show')) {                  // a chapter is open: Space, Enter or Esc closes it
      if (k === ' ' || k === 'enter' || k === 'escape') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) chapClose(); }
      return;
    }
    if (jour.classList.contains('show') && (k === 'escape' || k === 'm' || k === 'j')) { jourClose(); panelSync(); e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (k === 'escape' && ask.classList.contains('show')) { askClose(); e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (k === 'v' || k === 'h' || k === 'escape' || k === '?' || /^f\d+$/.test(k) || k.startsWith('arrow')) return;   // Centrar, the interface, the menu and the camera keep their keys
    if (k === ' ' && typeof VOICE !== 'undefined' && VOICE.on && VOICE.opt.mode === 'ptt') return;   // the voice's push to talk keeps the space bar (index.html), as in the battles
    e.preventDefault(); e.stopImmediatePropagation();
    if ((k === 'a' || k === 'd' || k === ' ') && !e.repeat && WH() && WH().takeBack) WH().takeBack();   // the column is the player's again (world.js, depot.js)
    if (k === 'a' || k === 'd') { KEY[k] = true; return; }  // held: the head turns while the key is down
    if (!e.repeat && KEYS[k]) order(KEYS[k]);
  }, true);
  addEventListener('keyup', e => { const k = (e.key || '').toLowerCase(); if (k === 'a' || k === 'd') KEY[k] = false; }, true);
  addEventListener('blur', () => { KEY.a = KEY.d = false; });

  function arrive() {
    if (!level || !level.interlude || !G) return;
    const R = G.R; paused = true; ST.done = true; songStop(); askClose();
    document.getElementById('tmini').classList.remove('show'); document.getElementById('reac').classList.remove('show');
    end.querySelector('img').src = AV.biberon_somriu; end.querySelector('h3').textContent = tr(R.dest.name); end.querySelector('p').textContent = tr(R.arrive[1]);
    if (G.open) { const D = G.D, nf = 1 + D.pois.filter(p => ST.found[p.id]).length; end.querySelector('p').textContent += ' ' + tr('Històries d\'en Biberon') + ': ' + nf + ' / ' + (D.pois.length + 1) + '.'; }
    chapClose(true); jourClose(); KEY.a = KEY.d = false;
    end.querySelector('[data-go="next"]').textContent = tr('Començar el nivell') + ' ' + levelN(R.next) + ' ▸';
    try { localStorage.setItem('9eWalk_' + R.id, '1'); } catch (e) { /* storage may be blocked */ }
    end.classList.add('show'); document.body.classList.add('intlE');
  }

  // Each walk is a campaign stop of its own (not a level of the score table), opened from the end card of the level
  // before it, from the next level's card on the campaign map, and (the first) from the tutorial's closing scene.
  window.CAMP_WALK = {};
  for (const R of window.WALK_ROUTES || []) {
    CAMP_BY_ID[R.id] = { id: R.id, n: 0, title: R.title, desc: R.desc, walk: true, build: () => (OPEN[R.id] ? buildOpen : buildWalk)(R.id) };
    CAMP_WALK[R.next] = R.id;
  }
  // ---- the march's orders by voice (owner, 15 December 2026; docs/CONTROLS_AUDIT.md D2) ----
  // The voice mode of the battles (index.html: the recogniser, vRank, the preventive and the executive by the word or
  // by volume, the player's templates of voicetpl.js) is used as it is; on a walk its list of orders (voiceCands) is
  // the march's: each is said in the École's words, preventive – executive, and carried out by order() as its key.
  // The Sala d'instrucció (Configuració → Veu) opened on a walk records these. The battles' list is unchanged.
  const VOICE_WALK = [
    ['march', 'En avant – marche!'], ['route', 'Pas de route – marche!'], ['closed', 'Serrez vos rangs – marche!'], ['ordinari', 'Pas ordinaire – marche!'], ['accelerat', 'Pas accéléré – marche!'], ['carrega', 'Pas de charge – marche!'],
    ['halt', 'Halte!'], ['about', 'Demi-tour – à droite!'], ['rest', 'En place – repos!'],
    ['portez', 'Portez – vos armes!'], ['bras', 'Arme – au bras!'], ['epaule', 'Arme sur l\'épaule – droite!'], ['volonte', 'L\'arme – à volonté!']
  ];
  let VOICE_RUN_ = false;
  function voiceAvail(k) {
    const c = ST.col; if (!c || !G) return tr('no hi ha columna');
    const still = c.mode === 'halt' && c.v <= 0;
    if (k === 'about') return !G.open ? tr('aquí no cal') : still ? true : tr('primer, Halte');
    if (k === 'rest') return still ? true : tr('primer, Halte');
    if (k === 'volonte') return c.mode === 'route' ? true : tr('només a pas de route');
    if (PACE_KEYS_.includes(k) && c.mode !== 'halt' && (ST.pace || 'ordinari') === k) return tr('és el pas actual');
    if ((k === 'route' && ST.open) || (k === 'closed' && !ST.open)) return tr('les files ja estan així');
    return true;
  }
  const VOICE_O = {}, VOICE_C = VOICE_WALK.map(([k, full], n) => {
    const o = { id: 'WK-' + k + (VOICE_O[k] ? n : ''), fr: full, full, avail: () => voiceAvail(k), run: () => { VOICE_RUN_ = true; try { order(k); } finally { VOICE_RUN_ = false; } } };
    if (!VOICE_O[k]) VOICE_O[k] = o;
    const i = full.indexOf(' – '), prev = i < 0 ? null : full.slice(0, i), exec = i < 0 ? full : full.slice(i + 3);
    return { o, prev, exec };
  });
  if (typeof voiceCands === 'function') {
    const battleCands = voiceCands;
    voiceCands = function () {
      if (!(level && level.interlude && ST.col)) return battleCands.apply(this, arguments);
      return VOICE_C.map(({ o, prev, exec }) => ({ o, arg: undefined, key: o.id, prev, exec, P: vToks(prev || exec), E: vToks(exec) }));
    };
  }

  window.INTERLUDE = { state: ST, get g() { return G; }, order, walkView, songStart, songStop, key: KEY, chapClose,   // for the checks, and for world.js
    chapOpen, chapOn, sayNow, say, trailNew, blocked: (x, y) => blockedAt(x, y), placeOpen, panelSync, banner, inStreet, jourOpen, jourClose, openAbout, songOn: () => !!ST.sing, FILES,
    seat(pts) {                                  // the open world: the column stands anew on a trail (its head at the last point)
      const c = ST.col, need = (c.s.length - 1) * Math.max(c.gap, DRILL.RULES.road.closedGap) + 2, L = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]) || 1;
      if (L < need) pts = [[pts[1][0] - (pts[1][0] - pts[0][0]) / L * need, pts[1][1] - (pts[1][1] - pts[0][1]) / L * need], pts[1]];   // the trail reaches behind the tail: no file is heaped on its start
      ST.trail = trailNew(pts); ST.hd = Math.atan2(pts[1][1] - pts[0][1], pts[1][0] - pts[0][0]);
      for (let i = 0; i < c.s.length; i++) c.s[i] = ST.trail.len - i * c.gap; c.mode = 'halt'; c.v = 0; placeOpen(c);
    } };

  // "Caminar fins a …" on the end card of a campaign level, when a walk leads to the next one
  const walkBtn = document.createElement('button'); walkBtn.id = 'btnWalk'; walkBtn.className = 'btn-main'; walkBtn.type = 'button'; walkBtn.style.display = 'none';
  const nextBtn = document.getElementById('btnNext'); nextBtn.parentNode.insertBefore(walkBtn, nextBtn);
  walkBtn.onclick = () => { const id = walkBtn.dataset.w; if (id) startLevel(id); };
  const lastTut = () => typeof curLevel === 'number' && typeof LEVELS !== 'undefined' && curLevel === LEVELS.length - 1;
  const _check = checkLevel;
  checkLevel = function () {
    const was = document.getElementById('endmsg').classList.contains('show'), r = _check.apply(this, arguments);
    if (!was && document.getElementById('endmsg').classList.contains('show')) {
      // not in the levels mode, nor from the depot, which plays the closing in Longwy itself (depot.js)
      const on = lastTut() && !(window.STORY && STORY.origin === 'depot'); btn.style.display = on ? '' : 'none';
      if (on) nextBtn.style.display = 'none';
      const nx = typeof curLevel === 'string' && typeof campNextId === 'function' ? campNextId() : null, w = nx && CAMP_WALK[nx];
      walkBtn.style.display = w ? '' : 'none';
      if (w) { walkBtn.dataset.w = w; walkBtn.textContent = tr('Següent marxa:') + ' ' + tr(ROUTES[w].dest.name); nextBtn.className = 'btn-sec'; }
      else nextBtn.className = 'btn-main';
    }
    return r;
  };
  const _start = startLevel;
  startLevel = function (i) {
    end.classList.remove('show'); document.body.classList.remove('intlE'); songStop(); askClose(); chapClose(true); jourClose(); O = null;
    const r = _start.apply(this, arguments);
    document.body.classList.toggle('intl', !!(level && level.interlude && screen === 'game'));
    return r;
  };
  const _show = showScreen;
  showScreen = function (name) {
    if (name !== 'game') { document.body.classList.remove('intl', 'intlE'); end.classList.remove('show'); storyEnd(); songStop(); askClose(); chapClose(true); jourClose(); }
    return _show.apply(this, arguments);
  };
})();
