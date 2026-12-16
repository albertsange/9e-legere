// 9e Simulator · web3d prototype: the opening of the story (owner, 16 December 2026: «n'm'agrada gens aquest inici. es
// molt abrupte, masses coses per aprendre … vull que sigui espectacular, amb cinematiques i tot super be … tot lligat»).
//
// 1. The opening cinematic. The first «Jugar» of a new player starts lesson 1 in the depot's world (story.js) and this
//    file films that world first: Longwy at dawn, about 55 s between letterbox bars, the sun coming up over the
//    fortress, while Biberon, years later, remembers the morning the recruits were brought in (his voice in English,
//    the subtitles in the game's language; audio/vox/opening, made by tools/audio/take.mjs and voice.mjs). Six shots:
//    the fortress from the west, the glacis and the Porte de France, a crane over the rampart to the place d'armes, the
//    recruits' ranks, Captain Le Jay, the tents' lane seen from the south, and a rise over the company. The lesson's
//    simulation stands still underneath (its welcome card is open, hidden by the cinematic) and the camera, the hour
//    and the music are the cinematic's. Space, Escape, Enter or «Saltar» skip it. It plays once (localStorage
//    «9e_opening_v1»); «?opening» in the address plays it again on the next «Jugar».
// 2. Lesson 1, step by step. While lesson 1 is played in the story, the interface shows only what the lesson has taught
//    so far: nothing but Le Jay's card at first; Centrar and the minimap with its compass ring when the camera guide
//    comes to them; the rose and the board with «El tauler d'ordres»; the unit's card with «La unitat és en repòs»;
//    the objectives from the first march, one at a time. The voice button waits for the depot. The camera guide's
//    line stands large in the middle, under the view.
(() => {
  'use strict';
  const KEY = '9e_opening_v1', HOUR0 = 6.6, HOUR1 = 7.9, FADE = 1.2;
  const C = window.V3D_OPEN = { on: false, cam: null, t: 0, armed: false, last: 0, shot: -1, tod: null, ending: 0 };
  const tr = s => (typeof i18nTr === 'function' ? i18nTr(s) : s);
  const lang = () => (typeof I18N !== 'undefined' && I18N.lang === 'ca' ? 'ca' : 'en');   // I18N is a global of the page's script, not of window
  const seen = () => { try { return !!localStorage.getItem(KEY); } catch (e) { return true; } };
  const setSeen = () => { try { localStorage.setItem(KEY, '1'); } catch (e) { /* private window */ } };
  if (/[?&]opening\b/.test(location.search)) { try { localStorage.removeItem(KEY); } catch (e) { /* private window */ } }

  // ---------- the look: letterbox bars, the titles, the subtitles ----------
  const css = document.createElement('style');
  css.textContent = `
    body.opening > *:not(#c3d):not(#opening):not(script):not(style){visibility:hidden !important;}
    #opening{position:fixed;inset:0;z-index:130;display:none;pointer-events:auto;cursor:default;font-family:var(--glab,inherit);}
    body.opening #opening{display:block;}
    #opening .bar{position:absolute;left:0;right:0;height:11vh;background:#07080b;transition:height 1.4s ease;}
    #opening .bar.t{top:0;} #opening .bar.b{bottom:0;}
    #opening.open .bar{height:0;}
    #opening .title{position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);text-align:center;color:#f4eedf;
      text-shadow:0 2px 18px rgba(0,0,0,.55);opacity:0;transition:opacity 1.6s ease;pointer-events:none;}
    #opening .title.on{opacity:1;}
    #opening .title small{display:block;font:700 clamp(.8rem,1.3vw,1rem) var(--glab,inherit);letter-spacing:.32em;text-transform:uppercase;color:#e3c172;margin-bottom:.6rem;}
    #opening .title b{display:block;font:italic 600 clamp(2.4rem,6vw,4.6rem)/1.05 var(--ghead,Georgia,serif);}
    #opening .title i{display:block;margin-top:.7rem;font:italic 600 clamp(1rem,1.8vw,1.35rem) var(--ghead,Georgia,serif);color:#d9d2bf;}
    #opening .sub{position:absolute;left:0;right:0;bottom:calc(11vh + 3.2vh);display:flex;justify-content:center;pointer-events:none;padding:0 6vw;}
    #opening .sub span{max-width:min(900px,86vw);text-align:center;color:#fbf7ec;font:600 clamp(1.05rem,1.75vw,1.45rem)/1.35 var(--glab,inherit);
      letter-spacing:.01em;background:rgba(7,8,11,.52);border-radius:10px;padding:.45rem 1.1rem .5rem;opacity:0;transition:opacity .45s;
      -webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);}
    #opening .sub span.on{opacity:1;}
    #opening .sub span em{font-style:normal;color:#e3c172;margin-right:.45rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;font-size:.78em;}
    #opening .skip{position:absolute;right:max(16px,2.5vw);top:calc(11vh + 14px);background:rgba(7,8,11,.5);color:#efe8d6;
      border:1px solid rgba(227,193,114,.55);border-radius:8px;padding:.38rem .9rem;font:700 .82rem var(--glab,inherit);letter-spacing:.08em;
      text-transform:uppercase;cursor:pointer;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);}
    #opening .skip:hover{background:rgba(7,8,11,.78);}
    #opening .fade{position:absolute;inset:0;background:#07080b;opacity:1;pointer-events:none;}
    /* lesson 1, step by step: the parts not taught yet */
    .opGone,.opGone2{display:none !important;}
    .opHide{visibility:hidden !important;opacity:0 !important;pointer-events:none !important;}
    .opShow{animation:opIn .9s ease both;}
    @keyframes opIn{from{opacity:0;transform:translateY(10px);}to{opacity:1;transform:none;}}
    #mapctl.opShow,#rose3.opShow{animation-name:opInS;}
    @keyframes opInS{from{opacity:0;transform:scale(.92);}to{opacity:1;transform:none;}}
    body.op1 #objList li.opLater{display:none !important;}
    body.opNoGoal #goal>:not(.gh),body.opNoGoal #goal .gh>:not(.mbtn){display:none !important;}
    body.opNoGoal #goal{min-width:0 !important;padding:8px 10px !important;}
    body.op1 #reac.guide{left:0 !important;right:0;justify-content:center;bottom:96px !important;}
    body.op1 #reac.guide img{width:120px;}
    body.op1 #reac.guide .t{font-size:1.45rem !important;line-height:1.35;max-width:560px;padding:14px 22px !important;border-width:2px !important;}`;
  document.head.appendChild(css);
  const el = document.createElement('div'); el.id = 'opening';
  el.innerHTML = '<div class="bar t"></div><div class="bar b"></div><div class="title"><small></small><b></b><i></i></div>' +
    '<div class="sub"><span></span></div><button class="skip" type="button"></button><div class="fade"></div>';
  document.body.appendChild(el);
  const $ = s => el.querySelector(s), fadeEl = $('.fade'), subEl = $('.sub span'), titleEl = $('.title');
  $('.skip').onclick = () => skip();

  // ---------- Biberon's words: [file, start (s), English, Catalan] ----------
  const LINES = [
    ['open-01', 2.2, 'Longwy… Autumn, 1791.', 'Longwy… Tardor del 1791.'],
    ['open-02', 8.6, 'They brought us in before dawn. Farm boys, weavers, a baker\'s lad from Metz… And me, all the way from Marseille.',
      'Ens hi van portar abans de l\'alba. Pagesos, teixidors, un aprenent de forner de Metz… I jo, vingut de Marsella.'],
    ['open-03', 18.4, 'Longwy was a fortress on the frontier. Walls, bastions, a ditch you could drown a horse in… And in the middle of it all, the place d\'armes.',
      'Longwy era una plaça forta a la frontera. Muralles, bastions, un fossat on s\'hi podia ofegar un cavall… I al mig de tot, la plaça d\'armes.'],
    ['open-04', 30.2, 'That\'s where Captain Le Jay was waiting for us. He had one book, the École du soldat… and he meant to put every page of it into our heads.',
      'Allà ens esperava el capità Le Jay. Tenia un sol llibre, l\'École du soldat… i volia ficar-nos-en cada pàgina al cap.'],
    ['open-05', 42.6, 'None of us could march in step. None of us could turn without walking into the next man.',
      'Cap de nosaltres no sabia portar el pas. Cap no sabia girar sense topar amb el del costat.'],
    ['open-06', 49.4, 'Well… everyone starts somewhere.', 'Bé… tothom comença per algun lloc.']
  ];
  const END = 56.5;

  // ---------- the sound: Biberon's voice (the music is MUSIC's «cinema») ----------
  let ac = null, master = null, voiceUntil = 0;
  const BUF = {};
  function audio() {
    if (ac) return true;
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return false;
    ac = new A(); master = ac.createGain(); master.connect(ac.destination);
    return true;
  }
  const vol = () => (window.SFX && SFX.S ? (SFX.S.on ? 0.95 * (SFX.S.sfxVol != null ? SFX.S.sfxVol : 1) : 0) : 0.95);
  function load(f) {
    if (BUF[f] !== undefined) return BUF[f];
    let ogg = true; try { ogg = !!new Audio().canPlayType('audio/ogg; codecs=opus'); } catch (e) { /* mp3 then */ }
    return BUF[f] = (async () => {
      for (const e of ogg ? ['.ogg', '.mp3'] : ['.mp3', '.ogg']) {
        try { const r = await fetch('audio/vox/opening/' + f + e); if (!r.ok) continue; return BUF[f] = await ac.decodeAudioData(await r.arrayBuffer()); } catch (err) { /* the other one */ }
      }
      return BUF[f] = null;
    })();
  }
  let src = null;
  async function say(f) {
    if (!vol() || !audio()) return;
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    const b = await load(f); if (!b || !C.on || C.ending) return;
    master.gain.value = vol();
    src = ac.createBufferSource(); src.buffer = b; src.connect(master); src.start();
    voiceUntil = performance.now() + b.duration * 1000;
  }
  function hush() { try { if (src) src.stop(); } catch (e) { /* ended */ } src = null; voiceUntil = 0; }

  // ---------- the shots ----------
  // In the depot's coordinates (campaign/c0-depot.js: the fortress' centre at 420, 350, the Porte de France at 343.5,
  // 350), turned into the lesson's by its place (lessons3d.js); the company's shots are framed on the company and its
  // captain. A shot: { from, to, f(k, S) → { pos, h, at, ah, fov } } with k its eased progress.
  const lerp = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k), V = (x, y) => ({ x, y });
  const SHOTS = [
    { from: 0, to: 8.4, fogF: 250, f: (k, S) => ({ pos: S.D(lerp(300, 318, k), lerp(424, 410, k)), h: lerp(100, 84, k), at: S.D(lerp(408, 402, k), 352), ah: 0, fov: 38 }) },          // the fortress from the west, the sun coming up behind it
    { from: 8.4, to: 17.6, f: (k, S) => ({ pos: S.D(lerp(256, 304, k), lerp(366, 357, k)), h: lerp(6.5, 4.2, k), at: S.D(343.5, 350), ah: 5, fov: 40 }) },               // along the glacis to the Porte de France
    { from: 17.6, to: 29.4, f: (k, S) => ({ pos: S.D(lerp(304, 350, k), lerp(392, 378, k)), h: lerp(16, 34, ease(k)), at: S.D(lerp(372, 409, k), lerp(366, 341, k)), ah: 0, fov: 44 }) },   // a crane over the south-west bastion: the ditch, the town, the place d'armes
    { from: 29.4, to: 36.4, f: (k, S) => ({ pos: S.P(S.c, 3.7, lerp(-5.5, 1.5, k)), h: 1.7, at: S.P(S.c, 0, lerp(-3.2, 2.2, k)), ah: 1.45, fov: 36 }) },               // along the recruits' front rank
    { from: 36.4, to: 42.4, f: (k, S) => ({ pos: S.P(S.cp, lerp(3.4, 2.9, k), lerp(1.6, 1.1, k)), h: 1.62, at: S.cp, ah: 1.72, fov: 28 }) },                           // Captain Le Jay, the ranks behind him
    { from: 42.4, to: 49.0, f: (k, S) => ({ pos: S.P(S.c, lerp(-4.6, -4, k), lerp(-5.2, -4.2, k)), h: 1.6, at: S.P(S.c, 0, lerp(1.5, 3, k)), ah: 1.3, fov: 40 }) },         // behind the line, three-quarters from the left: the recruits' backs
    { from: 49.0, to: END, f: (k, S) => ({ pos: S.P(S.c, lerp(-9, -15, k), lerp(3, 5, k)), h: lerp(2.2, 30, ease(k)), at: S.P(S.c, lerp(3, 7, k), 0), ah: 0.5, fov: 40 }) }          // the camera rises over the company
  ];
  function frame() {
    const P = (window.LESSONS3D && LESSONS3D.PLACES && LESSONS3D.PLACES[0]) || { ox: 398, oy: 326 };
    const D = (x, y) => V(x - P.ox, y - P.oy);
    const c = typeof unitCentre === 'function' ? unitCentre() : V(10, 12);
    const h = co && co.members.length ? co.members[0].h : 0, dir = V(Math.cos(h), Math.sin(h)), side = V(-dir.y, dir.x);
    const Pf = (o, a, b) => V(o.x + dir.x * a + side.x * b, o.y + dir.y * a + side.y * b);
    const cpe = window.V3D_CADRE ? V3D_CADRE.list().find(e => e.role === 'cp') : null;
    return { D, c, P: Pf, cp: cpe ? V(cpe.x, cpe.y) : Pf(c, 0, -6) };
  }
  function aim() {
    let i = SHOTS.findIndex(s => C.t < s.to); if (i < 0) i = SHOTS.length - 1;
    const s = SHOTS[i], k = ease(Math.max(0, Math.min(1, (C.t - s.from) / (s.to - s.from))));
    const q = s.f(k, frame());
    C.cam = { px: q.pos.x, pz: q.pos.y, ph: q.h, ax: q.at.x, az: q.at.y, ah: q.ah, fov: q.fov, fogN: 50, fogF: s.fogF || 380 };
    C.shot = i;
  }

  // ---------- the titles and the subtitles on the timeline ----------
  function texts() {
    const t = C.t;
    // the opening title, and the lesson's at the end
    let tt = null;
    if (t > 0.6 && t < 7.4) tt = ['9e Léger', 'Longwy', tr('Octubre de 1791')];
    else if (t > 50.5 && t < END - 0.6) tt = [tr('Lliçó') + ' 1', tr(LEVELS[0].title), tr('La plaça d\'armes de Longwy')];
    const key = tt ? tt.join('|') : '';
    if (titleEl._k !== key) {
      titleEl._k = key;
      if (tt) { $('.title small').textContent = tt[0]; $('.title b').textContent = tt[1]; $('.title i').textContent = tt[2]; titleEl.classList.add('on'); }
      else titleEl.classList.remove('on');
    }
    // the subtitles: each line from its start for as long as its words take (or its sound)
    let line = null;
    for (const L of LINES) { const words = L[2].split(/\s+/).length, dur = 1.2 + words / 2.6; if (t >= L[1] && t < L[1] + dur) line = L; }
    const sk = line ? line[0] + lang() : '';
    if (subEl._k !== sk) {
      subEl._k = sk;
      if (line) { subEl.innerHTML = '<em>Biberon</em>'; subEl.appendChild(document.createTextNode(lang() === 'ca' ? line[3] : line[2])); subEl.classList.add('on'); }
      else subEl.classList.remove('on');
    }
    for (const L of LINES) if (!C.said.has(L[0]) && t >= L[1]) { C.said.add(L[0]); say(L[0]); }
  }

  // ---------- start, run, end ----------
  // armed by story.js before it starts lesson 1; it begins once the lesson's world stands and has been drawn
  function arm() {
    C.armed = true; C.wait = 0;
    document.body.classList.add('opening'); el.classList.remove('open'); fadeEl.style.opacity = 1; fadeEl.style.transition = '';
    $('.skip').textContent = tr('Saltar') + ' ▸';
    titleEl.classList.remove('on'); subEl.classList.remove('on'); titleEl._k = subEl._k = '';
  }
  function begin() {
    C.mode = 'open'; C.armed = false; C.on = true; C.t = 0; C.ending = 0; C.said = new Set(); C.last = performance.now();
    C.tod = level.tod || null; const h1 = C.tod ? C.tod() : HOUR1; level.tod = () => lerp(HOUR0, h1 > HOUR0 && h1 < 12 ? h1 : HOUR1, Math.min(1, C.t / END));   // the sun comes up to the lesson's own hour
    if (typeof MUSIC === 'object' && MUSIC.sync) MUSIC.sync();
    aim();
  }
  function finish() {
    if (!C.on && !C.armed) return;
    const wasOn = C.on;
    C.on = false; C.armed = false; C.cam = null; hush(); setSeen();
    if (wasOn && level && C.mode === 'open') { if (C.tod) level.tod = C.tod; else delete level.tod; }
    if (C.mode === 'dep') {
      const f = C.then; C.then = null; C.mode = null; if (f) f();
      if (window.INTERLUDE && INTERLUDE.sayNow) INTERLUDE.sayNow('assenyala', tr('La companyia va tota sola cap a l\'estrella. Amb W, A, D o Espai la comandeu vosaltres.'), 10000);
      return;
    }
    document.body.classList.remove('opening');
    fadeEl.style.opacity = 0; titleEl.classList.remove('on'); subEl.classList.remove('on');
    if (typeof centreCam === 'function') centreCam();
    reveal.t0 = performance.now();                                            // the lesson's card comes in on a clear view
    if (typeof MUSIC === 'object' && MUSIC.sync) MUSIC.sync();
  }
  function skip() { if (C.on && !C.ending) C.ending = 1e-6; else if (C.armed) finish(); }
  function tick(now) {
    const dt = Math.max(0, Math.min(0.05, (now - C.last) / 1000)); C.last = now;
    if (C.armed) {                                         // the lesson's world first: its loading screen gone and a few frames drawn
      const ready = typeof screen !== 'undefined' && screen === 'game' && curLevel === 0 && level && co && co.members.length && !(window.V3D_LOADSCR && V3D_LOADSCR.on && V3D_LOADSCR.on());
      C.wait = ready ? C.wait + dt : 0;
      if (C.wait > 0.6) begin();
      else if (typeof screen !== 'undefined' && screen !== 'game' && C.wait === 0 && (C.armT = (C.armT || 0) + dt) > 30) finish();   // something went wrong: never hold a player behind a black screen
      return;
    }
    if (!C.on) return;
    if (C.mode === 'dep') return depTick(dt);
    if (typeof screen === 'undefined' || screen !== 'game' || curLevel !== 0) { finish(); return; }
    C.t += dt;
    aim(); texts();
    if (C.ending) {
      C.ending += dt; fadeEl.style.opacity = Math.min(1, C.ending / FADE);
      if (C.ending >= FADE) { finish(); return; }
    } else if (C.t >= END - FADE) C.ending = 1e-6;
    else fadeEl.style.opacity = Math.max(0, 1 - C.t / 2.4);
    if (C.t > 0.2 && el.classList.contains('open')) el.classList.remove('open');
  }
  const _loop = loop;
  loop = function (now) { try { if (C.on || C.armed) tick(now); } catch (e) { console.error(e); finish(); } return _loop.apply(this, arguments); };
  // the keys skip it; none reaches the game below (the lesson's card is open under the cinematic)
  addEventListener('keydown', e => {
    if (!C.on && !C.armed) return;
    const k = (e.key || '').toLowerCase();
    if (k === 'escape' || k === ' ' || k === 'enter') skip();
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);

  // ---------- lesson 1, step by step ----------
  // What each part needs: the step of lesson 1's tutorial (index.html, buildLevel1) from which it shows, and for the
  // camera guide (step 1) the guide's line.
  const reveal = { t0: 0, shown: new Set() };
  const PARTS = [
    ['#ctrBtn3', (s, g) => s > 1 || (s === 1 && g >= 4)],
    ['#mapctl', (s, g) => s > 1 || (s === 1 && g >= 5)],
    ['#rose3', s => s >= 2], ['#board3', s => s >= 2], ['#reason3', s => s >= 2], ['#keys3', s => s >= 2],
    ['#ucard', s => s >= 3],
    ['#micBtn3', () => false]
  ];
  const inLesson1 = () => typeof screen !== 'undefined' && screen === 'game' && curLevel === 0 && level && level.tutorial && !level.free &&
    window.STORY && STORY.mode === 'story';
  function revealTick() {
    const on = inLesson1();
    document.body.classList.toggle('op1', on);
    const s = TUT.step, g = TUT.gStep === TUT.step ? TUT.g : 0;
    document.body.classList.toggle('opNoGoal', on && s < 4);                 // the objectives from the first turn (the menu's button stays)
    for (const [sel, ok] of PARTS) {
      const e = document.querySelector(sel); if (!e) continue;
      const show = !on || ok(s, g);
      e.classList.toggle('opHide', !show);
      if (on && show && !reveal.shown.has(sel)) { reveal.shown.add(sel); e.classList.remove('opShow'); void e.offsetWidth; e.classList.add('opShow'); }
      if (!on && reveal.shown.has(sel)) { reveal.shown.delete(sel); e.classList.remove('opShow'); }
    }
    // the voice button: in the story's lessons only from lesson 9 («Ordres amb veu») on
    const mic = document.getElementById('micBtn3');
    if (mic) mic.classList.toggle('opGone2', typeof screen !== 'undefined' && screen === 'game' && typeof curLevel === 'number' && curLevel < 8 && !!(level && level.tutorial) && !!window.STORY && STORY.mode === 'story');
    // the objectives: those done and the one under way, never those still to come
    const li = document.querySelectorAll('#objList li');
    let cur = false;
    for (const x of li) { const later = on && cur; x.classList.toggle('opLater', later); if (!x.classList.contains('ok')) cur = true; }
  }
  setInterval(() => { try { revealTick(); } catch (e) { reveal.err = String(e); } }, 150);

  // ---------- after lesson 1: the company sets off towards the next post, filmed ----------
  // In place of the depot's welcome card and order card (depot.js, reset): the company, where lesson 1 left it, marches
  // off by itself towards the next lesson's post (the depot's walk to a mark), the camera low beside it rising over
  // the place d'armes, and Le Jay gives the order in one line. Then the column is the player's: it goes on walking to
  // the star until W, A, D or Space takes it back.
  const DEP_T = 9.5, DEP_CUT = 3.4;
  function depotIntro(nx, then) {
    const D = window.DEPOT, I = window.INTERLUDE, p = D && D.postOf && D.postOf(nx);
    if (!p || !I || !I.state || !I.state.trail || C.on || C.armed) return false;
    const T = I.state.trail.pts, h = T[T.length - 1];
    C.mode = 'dep'; C.on = true; C.t = 0; C.ending = 0; C.last = performance.now(); C.then = then;
    C.dep = { h: { x: h[0], y: h[1] }, p: { x: p.x, y: p.y } };
    document.body.classList.add('opening'); el.classList.remove('open'); fadeEl.style.opacity = 0;
    $('.skip').textContent = tr('Saltar') + ' ▸'; titleEl.classList.remove('on');
    subEl.innerHTML = '<em>Le Jay</em>'; subEl.appendChild(document.createTextNode(tr('Molt bé, chasseurs. La lliçó següent:') + ' ' + D.placeName(p) + '. ' + tr('Seguiu l\'estrella vermella.')));
    subEl._k = 'dep'; setTimeout(() => { if (C.mode === 'dep') subEl.classList.add('on'); }, 900);
    setTimeout(() => { if (C.mode === 'dep' && D.waypoint) D.waypoint.set(p.x, p.y, D.placeName(p), null); }, 700);   // the column marches off by itself
    if (typeof MUSIC === 'object' && MUSIC.sync) MUSIC.sync();
    return true;
  }
  function depTick(dt) {
    C.t += dt;
    const I = window.INTERLUDE, T = I && I.state && I.state.trail ? I.state.trail.pts : null, h = T ? T[T.length - 1] : [C.dep.h.x, C.dep.h.y];
    C.dep.h.x += (h[0] - C.dep.h.x) * Math.min(1, dt * 2); C.dep.h.y += (h[1] - C.dep.h.y) * Math.min(1, dt * 2);
    const H = C.dep.h, P = C.dep.p, L = Math.hypot(P.x - H.x, P.y - H.y) || 1, d = V((P.x - H.x) / L, (P.y - H.y) / L), sd = V(-d.y, d.x);
    // two shots: low beside the marching files, then a cut to a crane high over the roofs that follows the column
    const low = C.t < DEP_CUT, k = low ? ease(C.t / DEP_CUT) : ease(Math.min(1, (C.t - DEP_CUT) / (DEP_T - DEP_CUT)));
    const ahead = low ? lerp(3, 5, k) : lerp(-2, 6, k), back = low ? lerp(7, 6, k) : lerp(16, 22, k), off = low ? lerp(5, 4.5, k) : lerp(9, 6, k);
    const at = V(H.x + d.x * ahead, H.y + d.y * ahead);
    C.cam = { px: H.x - d.x * back + sd.x * off, pz: H.y - d.y * back + sd.y * off, ph: low ? 1.7 : lerp(28, 38, k), ax: at.x, az: at.y, ah: low ? 1.3 : 0, fov: low ? 40 : 44, fogN: 60, fogF: 420 };
    if (C.t > DEP_T - 1.6) { el.classList.add('open'); subEl.classList.remove('on'); }
    if (C.t >= DEP_T || C.ending) finish();
  }

  // ---------- the depot's tools, one at a time ----------
  // The walk's panel (interlude.js) in the depot shows what the lessons have taught: the march and the orders of the
  // day after lesson 1; the fast march after lesson 2; singing and asking after lesson 3; the arms after lesson 5; the
  // voice button for lesson 9 («Ordres amb veu»). Le Jay says a word when a tool first comes.
  const STAGES = [
    { n: 2, sel: ['#intl3 [data-o="fast"]'], say: 'Per a les distàncies llargues, ara teniu la marxa ràpida: tecla T.' },
    { n: 3, sel: ['#intl3 [data-o="sing"]'], say: 'Quan la columna marxa, els homes poden cantar: tecla C.' },
    { n: 5, sel: ['#intl3 .grp:has([data-o="portez"])'], say: 'Ja sabeu portar l\'arma: les ordres de l\'arma (4 a 7) també serveixen de camí.' },
    { n: 8, sel: ['#micBtn3'], say: 'La lliçó següent es fa de viva veu: el botó Veu, a sobre del minimapa, us deixa cridar les ordres.' }
  ];
  const RKEY = '9e_reveal_v1';
  function depotReveal() {
    const on = typeof screen !== 'undefined' && screen === 'game' && document.body.classList.contains('dpt') && !(window.STORY && STORY.mode === 'levels');
    const won = on ? LEVELS.filter(L => PROG.levels[L.n]).length : 99;
    let said = 0; try { said = +localStorage.getItem(RKEY) || 0; } catch (e) { /* private window */ }
    for (const st of STAGES) {
      const show = !on || won >= st.n;
      for (const q of st.sel) for (const e of document.querySelectorAll(q)) e.classList.toggle('opGone', !show);
      if (on && show && said < st.n && !C.on && window.INTERLUDE && INTERLUDE.sayNow && !document.querySelector('#dCard.show')) {
        try { localStorage.setItem(RKEY, String(st.n)); } catch (e) { /* private window */ }
        said = st.n; if (won === st.n) INTERLUDE.sayNow('assenyala', tr(st.say), 9000);
      }
    }
  }
  setInterval(() => { try { depotReveal(); } catch (e) { /* not built yet */ } }, 400);

  window.OPENING = {
    depotIntro,
    due: () => !seen() && !(window.STORY && STORY.mode === 'levels'),
    arm, skip, seen,
    get on() { return C.on || C.armed; },
    speaking: () => performance.now() < voiceUntil,
    dbg: () => ({ err: reveal.err || null, op1: document.body.classList.contains('op1') })
  };
})();
