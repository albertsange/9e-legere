// 9e Simulator · web3d prototype: the loading screen of the open world (owner, 3 December 2026: "tarda molt en carregar
// el món obert, hauries de fer una pantalla de càrrega guapa amb alguna de les fotos que has generat com a fons i algun
// consell i explicació del mapa que vagi rotant").
//
// While the open world is built (the walk pack, the country, the ground and the trees of the first view), a picture of the
// country fills the screen (img/loading/, concept pictures of the world, December 2026), with the title, a bar and a
// card of advice that changes every few seconds: how the map, the orders, the errands, the company and the camp work.
// It closes once the world draws smoothly (a few short frames in a row), and never before two and a half seconds.
// The building itself blocks the page for a while: the card shown then stays until it is done.
(() => {
  'use strict';
  const tr = s => (typeof i18nTr === 'function' ? i18nTr(s) : s);
  const PICS = ['river-village', 'forest', 'marsh', 'bivouac', 'overview', 'bocage', 'valley'];
  const CAPTION = {
    'river-village': 'Una vila a la vora de la Meuse', forest: 'El bosc de les Ardenes', marsh: 'Els pòlders de Flandes',
    bivouac: 'El bivac de la companyia', overview: 'On es troben les regions', bocage: 'Del bocage al bosc', valley: 'Dels camps del Brabant a la vall del Sambre'
  };
  const TIPS = [
    ['El mapa', 'El país va de Dunkerque, al nord-oest, fins a les Ardenes i la Meuse, al sud-est. Al nord, els pòlders de Flandes i els camps del Brabant; al centre, el bocage de l\'Hainaut i el Sambre; al sud, el bosc. El mapa (M) només mostra el que la companyia ja ha vist.'],
    ['L\'ordre del dia', 'L\'estrella vermella ★ de la brúixola, del minimapa i del mapa porta a la propera missió de la campanya. Quan hi arribis, fes Halte (Espai) davant de la guàrdia.'],
    ['Els encàrrecs', 'La gent dels pobles que té un problema porta ❗ sobre el cap. Fes Halte al seu costat i prem E per parlar-hi. Els encàrrecs són favors opcionals: es paguen en pa, moral o sous.'],
    ['El diari', 'El Diari (L) apunta les ordres i els encàrrecs amb els seus passos. El botó «Seguir» posa l\'objectiu a la brúixola i al minimapa.'],
    ['El menú', 'A la dreta de la pantalla hi ha el menú: mapa (M), diari (L), companyia (P), magatzem (I), troballes (O), acampar (K) i acció (E). Un punt vermell vol dir que hi ha alguna cosa per mirar.'],
    ['Les sabates', 'Les sabates es gasten marxant, i amb les sabates rebentades els homes es cansen abans. El Magatzem (I) diu on és el sabater més a prop.'],
    ['El bivac', 'Al vespre, acampa (K): els homes munten les tendes, encenen els focs, mengen i dormen. Cada nit es menja una ració de pa; sense pa, la moral cau.'],
    ['Els miradors', 'Els molins i els campanars són miradors: fes Halte al peu i prem E per pujar-hi. Es dibuixa el mapa del voltant, i després hi pots tornar de pressa des del mapa.'],
    ['Les històries', 'Els rombes daurats ◆ són històries d\'en Biberon: passa-hi a prop i t\'explicarà què hi va passar l\'any 1792, el 1793 o el 1794.'],
    ['Pels pobles', 'Els carrers dels pobles són estrets: la companyia hi passa amb les files serrades, i fora del poble les torna a obrir al pas de route. Ho fa sola: tu només dones el pas (W, 2, 3).'],
    ['De pressa', 'A marxa ràpida (T) el temps passa tres vegades més de pressa, i la companyia es cansa molt més.'],
    ['El minimapa', 'La roda del ratolí sobre el minimapa l\'apropa o l\'allunya; si l\'arrossegues, la càmera va a mirar més lluny. Doble clic la torna a la companyia.'],
    ['La companyia', 'A la Companyia (P) hi ha els vint homes, un per un: les sabates, el capot, el fusell, la salut, la fatiga i la moral. Des d\'allà els dones sabates noves o els envies al cirurgià.']
  ];

  // The depot of Longwy (depot.js, 4 December 2026) has its own title, picture and advice.
  const DEPOT = {
    small: 'Tutorial · Longwy', title: 'El dipòsit del 9e', years: '1791 – 1792', pic: 'river-village', caption: 'Longwy-Bas i la Chiers',
    tips: [
      ['El dipòsit', 'Longwy-Haut és una plaça forta de Vauban sobre la roca; a sota hi ha Longwy-Bas, la Chiers, el pont, el gual i el molí. Aquí la companyia aprèn l\'ofici abans d\'anar a la frontera.'],
      ['Les ordres del capità', 'El capità Le Jay dona l\'ordre del dia: l\'estrella vermella ★ de la brúixola i del minimapa porta al lloc de la lliçó. Quan hi arribis, fes Halte (Espai).'],
      ['Caminar', 'W marxa, A i D giren la columna, Espai fa alto. També pots clicar un lloc o una estrella per anar-hi tot sol.'],
      ['Les portes', 'Les portes de la plaça són estretes: la companyia hi passa amb les files serrades, i fora les torna a obrir al pas de route. Ho fa sola.'],
      ['Les lliçons', 'Hi ha deu lliçons. Les dues primeres es fan a la plaça d\'armes; les altres, al camp de maniobres, a la clariana del bosc, a la vall, al camp de tir, als horts, als closos i al gual. Una lliçó guanyada es pot tornar a fer.']
    ]
  };
  let kind = 'mon1';
  const css = document.createElement('style');
  css.textContent = `
    #wLoad{position:fixed;inset:0;z-index:200;display:none;background:#0c0f16 center/cover no-repeat;font-family:var(--glab,"Barlow Semi Condensed",sans-serif);color:#f4f1e8;overflow:hidden}
    #wLoad.lon{display:block}
    #wLoad .bg{position:absolute;inset:-3%;background:center/cover no-repeat;animation:wlz 26s ease-out forwards;filter:saturate(1.05)}
    @keyframes wlz{from{transform:scale(1.0)}to{transform:scale(1.07)}}
    #wLoad::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,10,18,.55) 0%,rgba(8,10,18,0) 30%,rgba(8,10,18,0) 50%,rgba(8,10,18,.78) 100%);pointer-events:none}
    #wLoad .ttl{position:absolute;left:56px;top:44px;z-index:2;text-shadow:0 2px 16px rgba(0,0,0,.6)}
    #wLoad .ttl small{display:block;font:700 13px var(--glab,sans-serif);letter-spacing:.16em;text-transform:uppercase;color:#e3c172}
    #wLoad .ttl b{display:block;font:italic 600 52px/1.05 var(--ghead,"Cormorant Garamond",Georgia,serif);margin-top:4px}
    #wLoad .ttl i{display:block;font:italic 600 19px var(--ghead,Georgia,serif);color:rgba(244,241,232,.8);margin-top:6px}
    #wLoad .tip{position:absolute;left:56px;bottom:92px;z-index:2;width:min(620px,calc(100vw - 112px));box-sizing:border-box;padding:18px 22px;border-radius:18px;
      background:rgba(14,19,32,.62);-webkit-backdrop-filter:blur(14px) saturate(1.15);backdrop-filter:blur(14px) saturate(1.15);border:1px solid rgba(227,193,114,.5);box-shadow:0 12px 40px rgba(0,0,0,.35);transition:opacity .5s}
    #wLoad .tip.fade{opacity:0}
    #wLoad .tip small{font:700 11.5px var(--glab,sans-serif);letter-spacing:.12em;text-transform:uppercase;color:#a9b0bf}
    #wLoad .tip h4{margin:4px 0 6px;font:italic 600 26px/1.1 var(--ghead,Georgia,serif);color:#e3c172}
    #wLoad .tip p{margin:0;font:500 17px/1.5 var(--glab,sans-serif);color:#f4f1e8}
    #wLoad .dots{display:flex;gap:6px;margin-top:12px} #wLoad .dots i{width:7px;height:7px;border-radius:50%;background:rgba(244,241,232,.25)} #wLoad .dots i.on{background:#e3c172}
    #wLoad .bar{position:absolute;left:56px;right:56px;bottom:46px;z-index:2;height:6px;border-radius:3px;background:rgba(255,255,255,.16);overflow:hidden}
    #wLoad .bar i{display:block;height:100%;width:0;border-radius:3px;background:linear-gradient(90deg,#c9a24a,#e3c172);transition:width .6s ease}
    #wLoad .st{position:absolute;left:56px;bottom:60px;z-index:2;font:700 12px var(--glab,sans-serif);letter-spacing:.12em;text-transform:uppercase;color:rgba(244,241,232,.75)}
    #wLoad .cap{position:absolute;right:56px;bottom:60px;z-index:2;font:italic 600 15px var(--ghead,Georgia,serif);color:rgba(244,241,232,.7)}
    #wLoad.out{opacity:0;transition:opacity .7s}`;
  document.head.appendChild(css);
  const LOG = [];
  const el = document.createElement('div'); el.id = 'wLoad';
  el.innerHTML = '<div class="bg"></div><div class="ttl"><small>' + tr('Campanya I · el món obert') + '</small><b>' + tr('Flandes i les Ardenes') + '</b><i>1792 – 1794</i></div>' +
    '<div class="tip"><small>' + tr('Consell') + '</small><h4></h4><p></p><div class="dots"></div></div><div class="st"></div><div class="cap"></div><div class="bar"><i></i></div>';
  document.body.appendChild(el);

  let on = false, t0 = 0, tipI = 0, tipT = 0, good = 0, last = 0, prog = 0, picI = -1;
  const $ = s => el.querySelector(s);
  const tipsNow = () => kind === 'dep0' ? DEPOT.tips : TIPS;
  function tip(i) {
    const TIPS = tipsNow(), [h, p] = TIPS[i % TIPS.length], box = $('.tip');
    box.classList.add('fade');
    setTimeout(() => { $('.tip h4').textContent = tr(h); $('.tip p').textContent = tr(p); $('.dots').innerHTML = TIPS.map((_, k) => '<i class="' + (k === i % TIPS.length ? 'on' : '') + '"></i>').join(''); box.classList.remove('fade'); }, on ? 350 : 0);
  }
  function stage(txt, k) { $('.st').textContent = tr(txt); prog = Math.max(prog, k); $('.bar i').style.width = (prog * 100).toFixed(0) + '%'; }
  function show(which) {
    if (on) return; on = true; t0 = performance.now(); LOG.push(['show', Math.round(t0)]); good = 0; last = 0; prog = 0;
    kind = which === 'dep0' ? 'dep0' : 'mon1';
    const dep = kind === 'dep0', T = el.querySelector('.ttl');
    T.querySelector('small').textContent = tr(dep ? DEPOT.small : 'Campanya I · el món obert'); T.querySelector('b').textContent = tr(dep ? DEPOT.title : 'Flandes i les Ardenes');
    T.querySelector('i').textContent = dep ? DEPOT.years : '1792 – 1794';
    if (!dep) picI = (picI + 1 + Math.floor(Math.random() * (PICS.length - 1))) % PICS.length;
    const k = dep ? DEPOT.pic : PICS[picI]; $('.bg').style.backgroundImage = 'url("img/loading/' + k + '.jpg")'; $('.cap').textContent = tr(dep ? DEPOT.caption : CAPTION[k] || '');
    tipI = dep ? 0 : Math.floor(Math.random() * TIPS.length); tip(tipI); clearInterval(tipT); tipT = setInterval(() => tip(++tipI), 6500);
    el.classList.remove('out'); el.classList.add('lon'); stage(dep ? 'Carregant el dipòsit…' : 'Carregant el país…', 0.08);
    requestAnimationFrame(watch);
    if (typeof MUSIC !== 'undefined') MUSIC.sync();              // the menu's music plays while the world loads
  }
  function hide() {
    if (!on) return; on = false; clearInterval(tipT); LOG.push(['hide', Math.round(performance.now())]); stage('A punt', 1);
    el.classList.add('out'); setTimeout(() => { if (!on) el.classList.remove('lon', 'out'); }, 750);
    if (typeof MUSIC !== 'undefined') MUSIC.sync();
  }
  // ready: the world's level is on, its ground is painted, and the view draws a few short frames in a row
  function watch(ts) {
    if (!on) return;
    requestAnimationFrame(watch);
    const dt = last ? ts - last : 0; last = ts;
    const lv = typeof level !== 'undefined' && level, inW = lv && lv.walk === kind && typeof screen !== 'undefined' && screen === 'game';
    const built = inW && window.V3D_MINI && V3D_MINI.L === lv;
    const el_ = performance.now() - t0;
    if (!inW) stage(kind === 'dep0' ? 'Carregant el dipòsit…' : 'Carregant el país…', Math.min(0.35, 0.08 + el_ / 20000));
    else if (!built) stage(kind === 'dep0' ? 'Aixecant la plaça forta…' : 'Aixecant els pobles i plantant els boscos…', 0.5);
    else { stage('Pintant el terreny…', Math.min(0.95, 0.7 + good * 0.08)); good++; }
    // owner, 4 December 2026 ("es queda molt penjada"): it closes once the world has drawn a few frames, whatever their
    // speed (counting only smooth frames kept it up to the 30 s limit on slower machines)
    // the one-time jobs of the view (the forts' masonry, perf3d.js) run behind the screen, several a frame, not in play
    const jobs = window.V3D_PERF && V3D_PERF.stream.pending ? V3D_PERF.stream.pending() : 0;
    if ((built && good >= 4 && el_ > 1200 && !jobs) || el_ > 20000) hide();
  }

  // the open world is entered through startLevel('mon1') (the campaign screen, the end of a mission, «#mon»)
  window.V3D_LOADSCR = { show, hide, on: () => on, log: LOG };
  if (typeof startLevel === 'function') {
    const _s = startLevel;
    startLevel = function (i) {                                            // and the depot, but from one of its lessons (one world, lessons3d.js)
      const back = i === 'dep0' && typeof level !== 'undefined' && level && level.at && level.at.walk === 'dep0';
      if ((i === 'mon1' || i === 'dep0') && !back) show(i); return _s.apply(this, arguments); };
  }
})();
