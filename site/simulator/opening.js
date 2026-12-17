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
        try { const r = await fetch('audio/vox/' + (f.includes('/') ? f : 'opening/' + f) + e); if (!r.ok) continue; return BUF[f] = await ac.decodeAudioData(await r.arrayBuffer()); } catch (err) { /* the other one */ }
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
    if (C.mode === 'int') {                                // the interval: the depot opens the order card (on black after a skip)
      const v = C.iv, sk = !!C.skipped; C.iv = null; C.mode = null; C.skipped = false;
      document.body.classList.remove('opening'); subEl.classList.remove('on'); titleEl.classList.remove('on');
      setTimeout(() => { if (!C.on) fadeEl.style.opacity = 0; }, 80);
      if (typeof MUSIC === 'object' && MUSIC.sync) MUSIC.sync();
      if (v) { if (!v.seated) { try { v.hooks.seat(); } catch (e) { console.error(e); } } try { v.hooks.done(sk); } catch (e) { console.error(e); } }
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
    if (C.mode === 'int') return intTick(dt);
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

  // ---------- between two lessons: the interval (owner, 17 December 2026) ----------
  // Weeks pass between two lessons. Three shots, about 18 s, once per lesson (depot.js, interval):
  //   A. the column marches off from where the lesson ended, the camera low beside its head;
  //   B. (through black: the company is set down at the next post, the season's weather and a new morning come) a
  //      flight high over Longwy from the old place to the next one, with the time gone by and the date as a title, while
  //      Biberon remembers;
  //   C. a crane down onto the company formed at the post, and Le Jay gives the order of the day.
  // A skip (the button, Space, Escape or Enter) fades to black and lands in the same place. The texts: [the time gone
  // by en, ca], Biberon [en, ca] (audio/vox/interval/int-N, when recorded), Le Jay [en, ca]. N = the lesson's index.
  const IV = {
    1: [['A few days later', 'Uns dies després'],
      ['Those first days we got lost even on the square. But the captain was in no hurry… and little by little, we learned to march together.',
        'Els primers dies ens perdíem fins i tot a la plaça. Però el capità no tenia pressa… i nosaltres, a poc a poc, vam aprendre a marxar junts.'],
      ['Chasseurs! Today, the close on the plateau: a gate on the diagonal, and a corner. Without breaking the line.',
        'Chasseurs! Avui, al clos de l\'altiplà: una porta en diagonal i una cantonada. Sense trencar la línia.']],
    2: [['Three weeks later', 'Tres setmanes després'],
      ['November came, and every morning the mist rose from the Chiers. Le Jay said a good soldier marches the same in fog as in sunshine.',
        'Va arribar el novembre, i cada matí la boira pujava de la Chiers. Le Jay deia que un bon soldat marxa igual amb boira que amb sol.'],
      ['The eastern meadows. Today, no help: everything you have learned. I want the last line dressed straight.',
        'Els prats de l\'est. Avui, sense ajuda: tot el que heu après. Vull la línia final ben alineada.']],
    3: [['A week later', 'Una setmana després'],
      ['One day the captain told us: you are no longer a flock. He didn\'t smile when he said it… but to us it was like a medal.',
        'Un dia el capità ens va dir: ja no sou un ramat. No ho va dir somrient… però per a nosaltres va ser com una medalla.'],
      ['Down the forest track to the clearing. There: the line on the march, and the countermarch.',
        'Pel camí del bosc fins a la clariana. Allà: la línia en marxa i la contramarxa.']],
    4: [['The cold sets in', 'Arriba el fred'],
      ['December came in cold and grey. At the mill, Sergeant-Major Louis was waiting for us… and Lefon, already grumbling before we had begun.',
        'El desembre va arribar fred i gris. Al molí ens esperava el sergent-major Louis… i en Lefon, que ja rondinava abans de començar.'],
      ['The mill road. Three bases, and when you halt, dress the unit. A tired soldier must still form up well.',
        'La carretera del molí. Tres bases, i quan pareu, alineeu la unitat. Un soldat cansat també ha de formar bé.']],
    5: [['A new year', 'Un any nou'],
      ['With the new year they gave us real muskets, and powder. Lefon didn\'t know which end to load… and to be honest, neither did I.',
        'Amb l\'any nou ens van donar mosquets de debò, i pólvora. En Lefon no sabia per quina punta es carregava… i jo tampoc, la veritat.'],
      ['The firing ground. You will load, and fire at a regiment of wood and straw. Imagine it is real.',
        'El camp de tir. Carregareu i fareu foc contra un regiment de fusta i palla. Imagineu-vos que és de debò.']],
    6: [['A month later', 'Un mes després'],
      ['The first time we fired all together, half the company\'s ears rang all day. After that, no more. You get used to anything.',
        'El primer cop que vam disparar tots junts, a mitja companyia li van xiular les orelles tot el dia. Després, ja no. Un s\'acostuma a tot.'],
      ['The southern gardens: direct fire and oblique fire. Two regiments will turn towards you. Fire first.',
        'Els horts del sud: foc recte i foc oblic. Dos regiments es giraran cap a vosaltres. Dispareu primer.']],
    7: [['A few days later', 'Pocs dies després'],
      ['In February they taught us the true trade of the chasseurs: spread out, take aim, cover your comrades. That was what we had come for.',
        'Al febrer ens van ensenyar l\'ofici de debò dels chasseurs: escampar-se, apuntar, cobrir els companys. Per a això havíem vingut.'],
      ['The western closes. Open the files and advance firing: the skirmishers cover the column.',
        'Els closos de l\'oest. Obriu les files i avanceu disparant: els tiradors cobreixen la columna.']],
    8: [['The rains come', 'Arriben les pluges'],
      ['In March came the rains, and the Chiers rose. And with the rain, the rumours: they said Vienna and Berlin were already getting ready for war.',
        'Al març van arribar les pluges, i la Chiers va créixer. I amb la pluja, els rumors: deien que a Viena i a Berlín ja es preparaven per a la guerra.'],
      ['The ford of the Chiers. Today, orders by voice. Four simple orders, and fire when the Austrians come back.',
        'El gual de la Chiers. Avui, ordres amb veu. Quatre ordres senzilles, i foc quan tornin els austríacs.']],
    9: [['Spring', 'La primavera'],
      ['By April we were no longer recruits. We marched, wheeled and fired as one man. Only the last test was left.',
        'A l\'abril ja no érem reclutes. Marxàvem, giràvem i fèiem foc com un sol home. Només faltava l\'última prova.'],
      ['The manoeuvre ground. You will march beside another company of the 9e, against two regiments.',
        'El camp de maniobres. Marxareu al costat d\'una altra companyia del 9e, contra dos regiments.']]
  };
  const IV_A = 4.6, IV_B = 12.4, IV_T = 19.5, IV_DIP = 0.55, IV_BIB = 1.0;
  const ivHead = () => { const I = window.INTERLUDE, T = I && I.state && I.state.trail ? I.state.trail.pts : null; return T ? T[T.length - 1] : null; };
  const ivHd = () => { const I = window.INTERLUDE; return I && I.state ? I.state.hd || 0 : 0; };
  function interval(i, hooks) {
    const D = window.DEPOT, p = D && D.postOf && D.postOf(i), h = ivHead();
    if (!p || !h || !IV[i] || C.on || C.armed) return false;
    C.mode = 'int'; C.on = true; C.t = 0; C.ending = 0; C.last = performance.now(); C.said = new Set();
    C.iv = { i, hooks, seated: false, jT: IV_B + 0.4, T: IV_T, h0: { x: h[0], y: h[1] }, hd0: ivHd(), p: { x: p.x, y: p.y }, sm: { x: h[0], y: h[1] } };
    { const a = ivHd(); C.iv.sA = ivSide(C.iv.h0, V(Math.cos(a), Math.sin(a)), 3, 9); }
    document.body.classList.add('opening'); el.classList.remove('open'); fadeEl.style.transition = ''; fadeEl.style.opacity = 0;
    $('.skip').textContent = tr('Saltar') + ' ▸'; titleEl.classList.remove('on'); titleEl._k = ''; subEl.classList.remove('on'); subEl._k = '';
    setTimeout(() => { if (C.mode === 'int' && !C.iv.seated && D.waypoint) D.waypoint.set(p.x, p.y, D.placeName(p), null); }, 300);   // the column marches off
    if (typeof MUSIC === 'object' && MUSIC.sync) MUSIC.sync();
    return true;
  }
  function ivSeat() {
    const v = C.iv; if (v.seated) return; v.seated = true;
    try { v.hooks.seat(); } catch (e) { console.error(e); }
    const h = ivHead(); v.c = h ? { x: h[0], y: h[1] } : { x: v.p.x, y: v.p.y }; v.hd = ivHd();
    v.sC = ivSide(v.c, V(Math.cos(v.hd), Math.sin(v.hd)), 7, 6.5);
  }
  function ivSub(who, text) {
    const k = who + text;
    if (subEl._k === k) return; subEl._k = k;
    if (!text) { subEl.classList.remove('on'); return; }
    subEl.innerHTML = '<em>' + who + '</em>'; subEl.appendChild(document.createTextNode(text)); subEl.classList.add('on');
  }
  const ivDur = s => 1.4 + s.split(/\s+/).length / 2.7;
  // the side of a shot that no wall or house hides: the free cells of the depot's grid along the line of sight
  function ivSide(c, d, fwd, dist) {
    const g = window.INTERLUDE && INTERLUDE.g, ok = (x, y) => { if (!g || !g.grid) return true; const xi = Math.floor(x), yi = Math.floor(y); if (xi < 0 || yi < 0 || xi >= g.W || yi >= g.H) return false; const q = g.grid[yi * g.W + xi]; return !q || q === 7; };
    const sd = V(-d.y, d.x);
    for (const m of [1, 1.35, 0.75]) for (const s of [1, -1]) {
      const ex = c.x + d.x * fwd + sd.x * s * dist * m, ey = c.y + d.y * fwd + sd.y * s * dist * m; let clear = true;
      for (let k = 0.25; k <= 1.001 && clear; k += 0.08) clear = ok(c.x + (ex - c.x) * k, c.y + (ey - c.y) * k) && ok(c.x + (ex - c.x) * k + d.x * 2, c.y + (ey - c.y) * k + d.y * 2);
      if (clear) return s * m;
    }
    return 1.6;                                            // no side is clear: farther and higher
  }
  function intTick(dt) {
    C.t += dt;
    const v = C.iv, t = C.t, L = IV[v.i], ca = lang() === 'ca' ? 1 : 0, K = window.V3D_KIT;
    const gh = (x, y) => (K && K.hgt ? K.hgt(x, y) : 0);
    // the fades: at the cut A → B (the company set down at the next post under the black), and at a skip
    if (C.ending) {
      C.ending += dt; fadeEl.style.opacity = Math.min(1, C.ending / 0.6); subEl.classList.remove('on'); titleEl.classList.remove('on');
      if (C.ending >= 0.6) { if (!v.seated) ivSeat(); C.skipped = true; finish(); }
      return;
    }
    if (t < IV_A) fadeEl.style.opacity = Math.max(0, (t - (IV_A - IV_DIP)) / IV_DIP);
    else { if (!v.seated) ivSeat(); fadeEl.style.opacity = Math.max(0, 1 - (t - IV_A) / 0.9); }
    if (t < IV_A) {                                        // A: low beside the head of the marching column
      const h = ivHead() || [v.h0.x, v.h0.y];
      v.sm.x += (h[0] - v.sm.x) * Math.min(1, dt * 2); v.sm.y += (h[1] - v.sm.y) * Math.min(1, dt * 2);
      const H = v.sm, a = v.hd0, d = V(Math.cos(a), Math.sin(a)), sd = V(-d.y, d.x), k = ease(t / IV_A), m = v.sA;
      if (Math.abs(m) > 1.5) {                             // walls on both sides (lesson 1's yard): from behind and above the column
        const at = V(H.x + d.x * 6, H.y + d.y * 6);
        C.cam = { px: H.x - d.x * lerp(16, 13, k), pz: H.y - d.y * lerp(16, 13, k), ph: lerp(11, 9, k), ax: at.x, az: at.y, ah: 0.5, fov: 46, fogN: 60, fogF: 380 };
      } else {
        const at = V(H.x - d.x * lerp(3, 1, k), H.y - d.y * lerp(3, 1, k));    // the head and the first files
        C.cam = { px: H.x + d.x * lerp(5, 3, k) + sd.x * 9 * m, pz: H.y + d.y * lerp(5, 3, k) + sd.y * 9 * m, ph: 2.1, ax: at.x, az: at.y, ah: 1.3, fov: 44, fogN: 60, fogF: 380 };
      }
    } else if (t < IV_B) {                                 // B: high over Longwy, from the old place to the next one
      const k = ease((t - IV_A) / (IV_B - IV_A)), A = v.h0, P = v.c || v.p, dx = P.x - A.x, dy = P.y - A.y, L0 = Math.hypot(dx, dy) || 1, u = V(dx / L0, dy / L0), sd = V(-u.y, u.x);
      const back = lerp(40, 70, k), from = V(lerp(A.x, P.x, k * 0.8) - u.x * back + sd.x * 22, lerp(A.y, P.y, k * 0.8) - u.y * back + sd.y * 22);
      const at = V(lerp(lerp(A.x, P.x, 0.45), P.x, k), lerp(lerp(A.y, P.y, 0.45), P.y, k));
      const ph = Math.max(46, gh(at.x, at.y) - gh(from.x, from.y) + 40);
      C.cam = { px: from.x, pz: from.y, ph, ax: at.x, az: at.y, ah: 0, fov: 46, fogN: 120, fogF: 700 };
    } else {                                               // C: a crane down onto the company at the post
      // high over the post, down in five seconds to a front three-quarter on the head of the company, then a slow push
      const k = ease(Math.min(1, (t - IV_B) / 5)), u = Math.max(0, t - IV_B - 5) / 12, c = v.c || v.p, a = v.hd || 0, d = V(Math.cos(a), Math.sin(a)), sd = V(-d.y, d.x), m = v.sC || 1, hi = Math.abs(m) > 1.5 ? 5 : 0;
      const fwd = lerp(20, 7, k) - u * 1.5, side = lerp(16, 6.5, k) * m - u * Math.sign(m), at = V(c.x - d.x * lerp(0, 3.5, k), c.y - d.y * lerp(0, 3.5, k));
      C.cam = { px: c.x + d.x * fwd + sd.x * side, pz: c.y + d.y * fwd + sd.y * side, ph: lerp(28, 2.3 + hi, k), ax: at.x, az: at.y, ah: lerp(0, 1.25, k), fov: lerp(46, 38, k), fogN: 60, fogF: 420 };
    }
    // the title of the time gone by and the date (B), Biberon (B and C), Le Jay (C)
    const tt = t > IV_A + 0.6 && t < IV_B - 0.4 ? ['Longwy', L[0][ca], window.DEPOT && DEPOT.dateOf ? DEPOT.dateOf(v.i) : ''] : null, key = tt ? tt.join('|') : '';
    if (titleEl._k !== key) {
      titleEl._k = key;
      if (tt) { $('.title small').textContent = tt[0]; $('.title b').textContent = tt[1]; $('.title i').textContent = tt[2]; titleEl.classList.add('on'); }
      else titleEl.classList.remove('on');
    }
    // Biberon from the march off (A) through the flight (B); Le Jay over the crane (C), once Biberon is done
    if (t >= IV_BIB && !C.said.has('b')) { C.said.add('b'); say('interval/int-' + v.i); }
    const bib = t >= IV_BIB && (t < IV_BIB + ivDur(L[1][ca]) || performance.now() < voiceUntil);
    if (bib) { ivSub('Biberon', L[1][ca]); v.jT = Math.max(IV_B + 0.4, t + 0.3); v.T = Math.max(IV_T, v.jT + ivDur(L[2][ca]) + 0.9); }
    else if (t >= v.jT && t < v.T - 0.6) ivSub('Le Jay', L[2][ca]);
    else ivSub('', '');
    if (t > v.T - 1.4) el.classList.add('open');
    if (t >= v.T) finish();
  }

  // ---------- the depot's tools, one at a time ----------
  // The walk's panel (interlude.js) in the depot shows what the lessons have taught: the march and the orders of the
  // day after lesson 1; the fast march after lesson 2; singing and asking after lesson 3; the arms after lesson 5; the
  // voice button for lesson 9 («Ordres amb veu»). A hint with no speaker names each tool when it first comes.
  const STAGES = [
    { n: 2, sel: ['#intl3 [data-o="fast"]'], say: 'Per als trams llargs ja tens la marxa ràpida: tecla <b>T</b>.' },
    { n: 3, sel: ['#intl3 [data-o="sing"]'], say: 'Ara la companyia ja pot cantar en marxa: tecla <b>C</b>.' },
    { n: 5, sel: ['#intl3 .grp:has([data-o="portez"])'], say: 'Ara també pots donar les ordres de l\'arma en marxa: tecles <b>4</b> a <b>7</b>.' },
    { n: 8, sel: ['#micBtn3'], say: 'La lliçó següent es fa de viva veu: amb el botó Veu, a sobre del minimapa, cridaràs les ordres.' }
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
        said = st.n; if (won === st.n) { if (window.NOTE) NOTE(tr(st.say), { ms: 9000 }); else INTERLUDE.sayNow('assenyala', tr(st.say), 9000); }   // an interface hint, not Le Jay's words
      }
    }
  }
  setInterval(() => { try { depotReveal(); } catch (e) { /* not built yet */ } }, 400);

  window.OPENING = {
    interval,
    due: () => !seen() && !(window.STORY && STORY.mode === 'levels'),
    arm, skip, seen,
    get on() { return C.on || C.armed; },
    speaking: () => performance.now() < voiceUntil,
    dbg: () => ({ err: reveal.err || null, op1: document.body.classList.contains('op1') })
  };
})();
