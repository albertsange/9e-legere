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
    body.opening > *:not(#c3d):not(#opening):not(#wLoad):not(script):not(style){visibility:hidden !important;}   /* the loading screen stays (owner, 18 December 2026: «se m'ha quedat negre veient el vídeo inicial»: Longwy was built behind a black screen) */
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
    #opening .go{position:absolute;left:50%;top:calc(50% + clamp(92px,15vh,150px));transform:translate(-50%,12px);background:rgba(201,71,58,.92);color:#fff;border:1px solid rgba(255,222,190,.6);border-radius:12px;
      padding:.75rem 1.7rem;font:700 1.1rem var(--glab,inherit);letter-spacing:.04em;cursor:pointer;opacity:0;pointer-events:none;transition:opacity .8s,transform .8s;box-shadow:0 10px 34px rgba(0,0,0,.4);}
    #opening .go.on{opacity:1;pointer-events:auto;transform:translate(-50%,0);} #opening .go:hover{background:#d8584a;}
    #opening .fade{position:absolute;inset:0;background:#07080b;opacity:1;pointer-events:none;}
    #opening .film{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity 1.2s;}
    #opening .film.on{opacity:1;}
    #opening .film i{position:absolute;inset:0;display:block;}
    #opening .film .vig{background:radial-gradient(ellipse 78% 72% at 50% 48%,rgba(0,0,0,0) 55%,rgba(18,12,6,.38) 85%,rgba(12,8,4,.62) 100%);}
    #opening .film .leak{background:linear-gradient(105deg,rgba(255,196,128,0) 35%,rgba(255,190,120,.06) 70%,rgba(255,206,150,.15) 100%);mix-blend-mode:screen;}
    #opening .film .grain{inset:-64px;opacity:.07;mix-blend-mode:overlay;animation:opGrain .5s steps(5) infinite;}
    @keyframes opGrain{0%{transform:translate(0,0)}20%{transform:translate(-31px,17px)}40%{transform:translate(23px,-41px)}60%{transform:translate(-47px,-9px)}80%{transform:translate(11px,37px)}100%{transform:translate(0,0)}}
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
    '<div class="sub"><span></span></div><button class="skip" type="button"></button><button class="go" type="button"></button><div class="fade"></div>';
  document.body.appendChild(el);
  const $ = s => el.querySelector(s), fadeEl = $('.fade'), subEl = $('.sub span'), titleEl = $('.title');
  $('.skip').onclick = () => skip(); $('.go').onclick = () => finGo();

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
  const vol = () => (typeof SFX !== 'undefined' && SFX.S ? (SFX.S.on ? 0.95 * (SFX.S.sfxVol != null ? SFX.S.sfxVol : 1) : 0) : 0.95);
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
    { from: 0, to: 8.4, fogN: 90, fogF: 720, f: (k, S) => ({ pos: S.D(lerp(262, 290, k), lerp(394, 377, k)), h: lerp(22, 14.5, k), at: S.D(lerp(414, 408, k), 348), ah: lerp(9, 7, k), fov: 36 }) },          // the fortress from the west, low over the misty fields, the sun coming up behind it
    { from: 8.4, to: 17.6, f: (k, S) => ({ pos: S.D(lerp(236, 268, k), lerp(430, 414, k)), h: lerp(5.5, 7, k), at: S.D(lerp(318, 338, k), lerp(372, 360, k)), ah: 4, fov: 38 }) },   // over the meadows south-west of the fortress, towards the Porte de France (the glacis shot went through the bigger works: owner, 18 December 2026)
    { from: 17.6, to: 29.4, f: (k, S) => ({ pos: S.D(lerp(304, 350, k), lerp(392, 378, k)), h: lerp(16, 34, ease(k)), at: S.D(lerp(372, 409, k), lerp(366, 341, k)), ah: 0, fov: 44 }) },   // a crane over the south-west bastion: the ditch, the town, the place d'armes
    { from: 29.4, to: 36.4, f: (k, S) => ({ pos: S.P(S.c, 3.7, lerp(-5.5, 1.5, k)), h: 1.7, at: S.P(S.c, 0, lerp(-3.2, 2.2, k)), ah: 1.45, fov: 36 }) },               // along the recruits' front rank
    { from: 36.4, to: 42.4, f: (k, S) => ({ pos: S.P(S.cp, lerp(3.4, 2.9, k), lerp(1.6, 1.1, k)), h: 1.62, at: S.cp, ah: 1.72, fov: 28 }) },                           // Captain Le Jay, the ranks behind him
    { from: 42.4, to: 49.0, f: (k, S) => ({ pos: S.P(S.c, lerp(-4.6, -4, k), lerp(-5.2, -4.2, k)), h: 1.6, at: S.P(S.c, 0, lerp(1.5, 3, k)), ah: 1.3, fov: 40 }) },         // behind the line, three-quarters from the left: the recruits' backs
    { from: 49.0, to: END, f: (k, S) => ({ pos: S.P(S.c, lerp(-4.2, -6, k), lerp(-3.6, 1, k)), h: lerp(2.2, 30, ease(k)), at: S.P(S.c, lerp(1.5, 6, k), 0), ah: 0.5, fov: 40 }) }          // the camera rises over the company, inside the yard (it started in the barracks' wing)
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
    C.cam = { px: q.pos.x, pz: q.pos.y, ph: q.h, ax: q.at.x, az: q.at.y, ah: q.ah, fov: q.fov, fogN: s.fogN || 50, fogF: s.fogF || 380 };
    C.shot = i;
  }

  // ---------- the titles and the subtitles on the timeline ----------
  function texts() {
    const t = C.t;
    // the opening title, and the lesson's at the end
    let tt = null;
    if (t > 0.6 && t < 7.4) tt = ['9e Légère', 'Longwy', tr('Octubre de 1791')];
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


  // ---------- the cinematic's atmosphere (owner, 18 December 2026: «fes-lo més professional, amb llum més xula i més
  // partícules i més coses al fons, perquè es veu molt generat per IA») ----------
  // Drawn only while the opening plays, and removed after it (view only):
  //   - the light of the dawn: a warm low sun and cool shade, mixed into the hour's light (web3d.js, level.look) and
  //     let go towards the lesson's own light as the sun climbs;
  //   - low mist over the ditch, the glacis and the fields round the fortress, thinning as the sun comes up;
  //   - smoke from the town's chimneys (houses3d's chimneys, userData.chimL), drifting with a light wind;
  //   - the sun's glare behind the fortress, dust in the sunlight near the camera and a few falling leaves in the
  //     close shots;
  //   - a film finish over the picture: a vignette, a faint grain and a warm light from the sun's side.
  // Each layer is one instanced mesh (four draw calls in all) with its own opacity per instance (TSL).
  // a clear dawn: a warm low sun against cool blue-grey shade and a blue sky (round 2 was sepia all over: warm haze, beige sky)
  const DAWN = { sky: '#dfe3ea', ground: '#4f5544', hemi: 1.2, sun: '#ffc68a', power: 3.9, exp: 1.0, haze: '#d6d6d8', far: '#a3b0c6',
    stops: ['#6f8bbd', '#b9c3d3', '#efd2b2'], zen: '#5f7fb3', cover: 0.3, cloud: ['#fff1e2', '#8e98ab'], shade: 0.8 };
  const FXS = { on: false, layers: [], smoke: [], chim: [], mist: [], motes: [], leaves: [], emit: 0, t: 0 };
  function softTex(stops, n = 64) {
    const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    for (const [k, v] of stops) r.addColorStop(k, v); g.fillStyle = r; g.fillRect(0, 0, n, n);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function puffTex() {                                                       // a lumpy puff: a few soft blobs, so the smoke is not a disc
    const n = 96, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d');
    for (const [x, y, r, a] of [[0.5, 0.52, 0.36, 0.55], [0.36, 0.44, 0.22, 0.5], [0.64, 0.42, 0.24, 0.5], [0.45, 0.64, 0.22, 0.45], [0.62, 0.62, 0.2, 0.45]]) {
      const q = g.createRadialGradient(x * n, y * n, 0, x * n, y * n, r * n); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = q; g.fillRect(0, 0, n, n);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function bankTex() {                                                       // a bank of mist: wide, soft all round, thickest low down
    const w = 128, h = 64, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    for (let i = 0; i < 7; i++) {
      const x = w * (0.18 + 0.64 * i / 6), y = h * (0.56 + 0.06 * Math.sin(i * 2.1)), r = w * (0.22 + 0.06 * Math.cos(i * 1.7));
      g.save(); g.translate(x, y); g.scale(1, 0.55); const q = g.createRadialGradient(0, 0, 0, 0, 0, r);
      q.addColorStop(0, 'rgba(255,255,255,.42)'); q.addColorStop(0.5, 'rgba(255,255,255,.2)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore();
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  // one layer: n quads, a colour and an opacity of their own (instance attributes read by the node material)
  function layer(name, n, tex, { add = false, fog = true, flat = false, order = 8 } = {}) {
    const T = THREE, S = T.TSL, g = new T.PlaneGeometry(1, 1);
    if (flat) g.rotateX(-Math.PI / 2);
    const aA = new T.InstancedBufferAttribute(new Float32Array(n), 1), cA = new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
    aA.setUsage(T.DynamicDrawUsage); cA.setUsage(T.DynamicDrawUsage);
    const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog, side: T.DoubleSide, blending: add ? T.AdditiveBlending : T.NormalBlending });
    const tx = S.texture(tex);
    m.colorNode = S.instancedDynamicBufferAttribute(cA).mul(tx.rgb);
    m.opacityNode = tx.a.mul(S.instancedDynamicBufferAttribute(aA));
    const mesh = new T.InstancedMesh(g, m, n); mesh.name = 'cine-' + name; mesh.frustumCulled = false; mesh.renderOrder = order; mesh.castShadow = mesh.receiveShadow = false; mesh.count = 0;
    const L = { mesh, aA, cA, n, i: 0, tex };
    FXS.layers.push(L); return L;
  }
  const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _c = new THREE.Color();
  function put(L, x, y, z, sx, sy, a, col, q) {
    if (L.i >= L.n) return;
    _m.compose(_p.set(x, y, z), q || _q, _s.set(sx, sy, 1)); L.mesh.setMatrixAt(L.i, _m);
    L.aA.array[L.i] = a; _c.set(col); L.cA.array[L.i * 3] = _c.r; L.cA.array[L.i * 3 + 1] = _c.g; L.cA.array[L.i * 3 + 2] = _c.b; L.i++;
  }
  function done(L) { L.mesh.count = L.i; L.mesh.instanceMatrix.needsUpdate = true; L.aA.needsUpdate = true; L.cA.needsUpdate = true; L.i = 0; }
  let LY = null;
  function fxBegin() {
    const V = window.V3D_VIEW; if (!V || !V.scene || !THREE.TSL || !THREE.MeshBasicNodeMaterial) return;
    try {
      if (!LY) {
        const soft = softTex([[0, 'rgba(255,255,255,1)'], [0.45, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']]);
        LY = { mist: layer('mist', 48, bankTex(), { order: 7 }), smoke: layer('smoke', 160, puffTex()), glare: layer('glare', 3, softTex([[0, 'rgba(255,255,255,1)'], [0.12, 'rgba(255,255,255,.55)'], [0.4, 'rgba(255,255,255,.12)'], [1, 'rgba(255,255,255,0)']], 128), { add: true, fog: false, order: 9 }),
          motes: layer('motes', 140, softTex([[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,.6)'], [1, 'rgba(255,255,255,0)']], 32), { add: true, fog: false, order: 9 }),
          leaves: layer('leaves', 40, softTex([[0, 'rgba(255,255,255,1)'], [0.7, 'rgba(255,255,255,1)'], [0.75, 'rgba(255,255,255,0)']], 16), { order: 8 }) };
      }
      for (const L of FXS.layers) if (!L.mesh.parent) V.scene.add(L.mesh);
      const F = frame(), R = mulberry(4711), hg = (x, z) => V.hgt(x, z);
      const cen = F.D(420, 350);
      // the mist: round the fortress, out of the town, low on the ground
      FXS.mist = [];
      for (let k = 0; FXS.mist.length < 44 && k < 400; k++) {
        const a = R() * Math.PI * 2, d = 58 + R() * 190, x = cen.x + Math.cos(a) * d, z = cen.y + Math.sin(a) * d;
        const sz = 30 + R() * 34; FXS.mist.push({ x, z, y: hg(x, z) - 1.2, s: sz, hh: 8 + R() * 5, a0: 0.16 + R() * 0.12, ph: R() * 6.28 });   // tall and faint: a bank, never a streak
      }
      if (C.mode === 'fin') { FXS.mist.length = 22; for (let k = 0; k < 22; k++) { const q = finAt(60 + k * 14 + R() * 8), o = (R() < 0.5 ? -1 : 1) * (26 + R() * 40); const x = q.x - Math.sin(q.h) * o, z = q.y + Math.cos(q.h) * o; FXS.mist.push({ x, z, y: hg(x, z) - 1.2, s: 34 + R() * 30, hh: 6 + R() * 4, a0: 0.12 + R() * 0.1, ph: R() * 6.28 }); } }   // and along the road by the Chiers
      // the chimneys: every house3d with one, near the fortress
      FXS.chim = [];
      V.scene.traverse(o => { const c = o.userData && o.userData.chimL; if (!c) return; o.updateMatrixWorld(); const w = o.localToWorld(new THREE.Vector3(c[0], c[2], c[1]));
        if (Math.hypot(w.x - cen.x, w.z - cen.y) < 260) FXS.chim.push({ x: w.x, y: w.y, z: w.z, next: R() * 2, rate: 0.55 + R() * 0.9 }); });
      FXS.smoke = []; FXS.motes = []; FXS.leaves = []; FXS.R = R; FXS.on = true;
      film(true);
    } catch (e) { console.error(e); fxEnd(); }
  }
  function fxEnd() {
    FXS.on = false; film(false);
    for (const L of FXS.layers) { L.mesh.count = 0; if (L.mesh.parent) L.mesh.parent.remove(L.mesh); }
    if (level && level.look) delete level.look;
  }
  function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const smooth = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  function fxTick(dt) {
    if (!FXS.on || !LY) return;
    const V = window.V3D_VIEW, cam = V.cam3, t = C.t, R = FXS.R, sun = V.sunDir;
    const FN = C.mode === 'fin';
    if (level) level.look = { key: DAWN, k: FN ? 0.85 - 0.25 * smooth(20, 46, t) : 1 - 0.7 * smooth(18, END, t) };
    const wind = { x: 0.55, z: -0.18 };                                        // a light breeze from the west
    const cq = cam.quaternion, cp = cam.position;
    // mist: thins as the sun climbs, gone by the place d'armes
    const mk = FN ? (t < FT[1] ? 1 : t < FT[3] ? 0 : 0.8) : 1 - smooth(14, 30, t);
    if (mk > 0) for (const m of FXS.mist) {
      const dx = Math.sin(t * 0.07 + m.ph) * 3 + t * wind.x * 0.4;
      const mx = m.x + dx; _q.setFromEuler(_e.set(0, Math.atan2(cp.x - mx, cp.z - m.z), 0));   // upright, turned to the camera
      const near = smooth(8, 30, Math.hypot(cp.x - mx, cp.z - m.z));             // never in the camera's face
      put(LY.mist, mx, m.y + m.hh * 0.5, m.z, m.s, m.hh, m.a0 * mk * near, '#eef0f2', _q);
    }
    done(LY.mist);
    // chimney smoke
    for (const c of FXS.chim) {
      c.next -= dt; if (c.next > 0) continue; c.next = c.rate * (0.7 + R() * 0.6);
      if (FXS.smoke.length < LY.smoke.n && Math.hypot(c.x - cp.x, c.z - cp.z) < 320) FXS.smoke.push({ x: c.x, y: c.y, z: c.z, t: 0, life: 6 + R() * 3, s0: 0.45 + R() * 0.2, rot: R() * 6.28 });
    }
    FXS.smoke = FXS.smoke.filter(p => (p.t += dt) < p.life);
    for (const p of FXS.smoke) {
      const k = p.t / p.life, up = 0.75 * p.t - 0.02 * p.t * p.t;
      _q.copy(cq).multiply(new THREE.Quaternion().setFromAxisAngle(_p.set(0, 0, 1), p.rot + p.t * 0.15));
      const sz = p.s0 + k * 3.2;
      put(LY.smoke, p.x + wind.x * p.t * (0.4 + k), p.y + up, p.z + wind.z * p.t * (0.4 + k), sz, sz, 0.42 * smooth(0, 0.08, k) * (1 - smooth(0.35, 1, k)), k < 0.3 ? '#e2d8cc' : '#d7d3d0', _q);
    }
    if (FN) finFx(dt);
    done(LY.smoke);
    // the sun's glare: far along the sun's direction, seen while the camera looks towards it
    const gk = FN ? (t < FT[1] || t > FT[4] ? 0.8 : 0) : 1 - smooth(16, 22, t);
    if (gk > 0) {
      _p.set(sun.x, Math.max(0.08, sun.y), sun.z).normalize();
      const gx = cp.x + _p.x * 300, gy = cp.y + _p.y * 300, gz = cp.z + _p.z * 300;
      put(LY.glare, gx, gy, gz, 260, 260, 0.45 * gk, '#ffc98e', cq);
      put(LY.glare, gx, gy, gz, 46, 46, 0.85 * gk, '#fff1d6', cq);
    }
    done(LY.glare);
    // dust in the light and falling leaves, in the close shots
    const ck = FN ? smooth(FT[1], FT[1] + 1, t) * (1 - smooth(FT[5] - 1, FT[5], t)) : smooth(28.6, 30, t) * (1 - smooth(48.5, 50, t));
    if (ck > 0) {
      const fw = new THREE.Vector3(0, 0, -1).applyQuaternion(cq);
      while (FXS.motes.length < 70) { const d = 2 + R() * 9, sx = (R() - 0.5) * d * 1.3, sy = (R() - 0.4) * d * 0.7;
        const rt = new THREE.Vector3(1, 0, 0).applyQuaternion(cq), u = new THREE.Vector3(0, 1, 0).applyQuaternion(cq);
        FXS.motes.push({ x: cp.x + fw.x * d + rt.x * sx + u.x * sy, y: cp.y + fw.y * d + rt.y * sx + u.y * sy, z: cp.z + fw.z * d + rt.z * sx + u.z * sy, s: 0.012 + R() * 0.018, ph: R() * 6.28, v: 0.05 + R() * 0.1 }); }
      FXS.motes = FXS.motes.filter(m => { const dx = m.x - cp.x, dy = m.y - cp.y, dz = m.z - cp.z, d = Math.hypot(dx, dy, dz); return d < 12 && dx * fw.x + dy * fw.y + dz * fw.z > 0.8; });
      for (const m of FXS.motes) {
        m.x += (wind.x * 0.15 + Math.sin(t * 0.7 + m.ph) * 0.05) * dt; m.y += (Math.sin(t * 0.5 + m.ph * 2) * 0.06 + 0.01) * dt; m.z += (wind.z * 0.15 + Math.cos(t * 0.6 + m.ph) * 0.05) * dt;
        put(LY.motes, m.x, m.y, m.z, m.s, m.s, ck * Math.max(0, 0.12 + 0.3 * Math.sin(t * 1.3 + m.ph * 3)), '#ffd49a', cq);
      }
      while (!FN && FXS.leaves.length < 22) { const d = 3 + R() * 14, sx = (R() - 0.5) * d * 1.4;
        const rt = new THREE.Vector3(1, 0, 0).applyQuaternion(cq);
        FXS.leaves.push({ x: cp.x + fw.x * d + rt.x * sx - wind.x * 3, y: cp.y + 3 + R() * 5, z: cp.z + fw.z * d + rt.z * sx - wind.z * 3, s: 0.07 + R() * 0.05, ph: R() * 6.28, col: ['#b8742f', '#c99a3c', '#8f5a2a', '#a8803a'][Math.floor(R() * 4)] }); }
      FXS.leaves = FXS.leaves.filter(l => l.y > V.hgt(l.x, l.z) + 0.05 && Math.hypot(l.x - cp.x, l.z - cp.z) < 22);
      for (const l of FXS.leaves) {
        l.y -= (0.55 + 0.25 * Math.sin(t * 3 + l.ph)) * dt; l.x += (wind.x * 0.9 + Math.sin(t * 1.7 + l.ph) * 0.5) * dt; l.z += (wind.z * 0.9 + Math.cos(t * 1.3 + l.ph) * 0.4) * dt;
        _q.setFromEuler(_e.set(t * 2.3 + l.ph, t * 1.1 + l.ph * 2, t * 1.7));
        put(LY.leaves, l.x, l.y, l.z, l.s, l.s * 0.7, ck, l.col, _q);
      }
    } else { FXS.motes.length = 0; FXS.leaves.length = 0; }
    done(LY.motes); done(LY.leaves);
    filmTick();
  }
  // the film finish (CSS, over the canvas and under the bars and the subtitles)
  const filmEl = document.createElement('div'); filmEl.className = 'film';
  filmEl.innerHTML = '<i class="vig"></i><i class="leak"></i><i class="grain"></i>';
  el.insertBefore(filmEl, el.firstChild);
  (() => {                                                                    // the grain: a small tile of noise
    const n = 128, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), d = g.createImageData(n, n);
    for (let i = 0; i < n * n; i++) { const v = 96 + Math.random() * 64; d.data.set([v, v, v, 255], i * 4); }
    g.putImageData(d, 0, 0); filmEl.querySelector('.grain').style.backgroundImage = 'url(' + c.toDataURL() + ')';
  })();
  function film(on) { filmEl.classList.toggle('on', on); }
  function filmTick() { const k = C.mode === 'fin' ? 0.7 : 1 - smooth(18, 32, C.t); filmEl.querySelector('.leak').style.opacity = (0.55 * k + 0.15).toFixed(3); }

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
    aim(); fxBegin();
  }
  function finish() {
    if (!C.on && !C.armed) return;
    const wasOn = C.on;
    if (C.mode === 'open' || C.mode === 'fin') fxEnd();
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
    if (C.mode === 'fin') {                                // the end of the tutorial: the loading screen is up
      const F = C.fin; C.fin = null; C.mode = null; if (level && level.walk === 'dep0') { if (C.tod) level.tod = C.tod; for (const u of F.units) { const k = ALLY.indexOf(u); if (k >= 0) ALLY.splice(k, 1); } }
      $('.go').classList.remove('on'); $('.skip').style.display = '';
    }
    document.body.classList.remove('opening');
    fadeEl.style.opacity = 0; titleEl.classList.remove('on'); subEl.classList.remove('on');
    if (typeof centreCam === 'function') centreCam();
    reveal.t0 = performance.now();                                            // the lesson's card comes in on a clear view
    if (typeof MUSIC === 'object' && MUSIC.sync) MUSIC.sync();
  }
  function skip() { if (C.on && C.mode === 'fin') return finGo(); if (C.on && !C.ending) C.ending = 1e-6; else if (C.armed) finish(); }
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
    if (C.mode === 'fin') return finTick(dt);
    if (typeof screen === 'undefined' || screen !== 'game' || curLevel !== 0) { finish(); return; }
    C.t += dt;
    aim(); texts(); try { fxTick(dt); } catch (e) { console.error(e); fxEnd(); }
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
  const inLesson1 = () => typeof screen !== 'undefined' && screen === 'game' && curLevel === 0 && level && level.tutorial && !level.free;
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
    // the voice button: in the story's lessons only in the last one, which teaches it
    const mic = document.getElementById('micBtn3');
    if (mic) mic.classList.toggle('opGone2', typeof screen !== 'undefined' && screen === 'game' && typeof curLevel === 'number' && curLevel < LEVELS.length - 1 && !!(level && level.tutorial));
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
  // by en, ca], Biberon [en, ca] (audio/vox/interval/int-N, when recorded), Le Jay [en, ca] (audio/vox/lejay/iv-N, when recorded). N = the lesson's index.
  const IV = {                                             // n: the lesson's index; vox: Biberon's recording (made when the lessons were ten)
    1: Object.assign([['A few days later', 'Uns dies després'],
      ['Those first days we got lost even on the square. But the captain was in no hurry… and little by little, we learned to march together.',
        'Els primers dies ens perdíem fins i tot a la plaça. Però el capità no tenia pressa… i nosaltres, a poc a poc, vam aprendre a marxar junts.'],
      ['Chasseurs! Today, the close on the plateau: a gate on the diagonal, and a corner. Without breaking the line. Louis and Lefon will be watching you.',
        'Chasseurs! Avui, al clos de l\'altiplà: una porta en diagonal i una cantonada. Sense trencar la línia. En Louis i en Lefon us vigilaran.']], { vox: 1 }),
    2: Object.assign([['A month later', 'Un mes després'],
      ['One day the captain told us: you are no longer a flock. He didn\'t smile when he said it… but to us it was like a medal.',
        'Un dia el capità ens va dir: ja no sou un ramat. No ho va dir somrient… però per a nosaltres va ser com una medalla.'],
      ['Down the forest track to the clearing. There: the line on the march, the front, and the countermarch.',
        'Pel camí del bosc fins a la clariana. Allà: la línia en marxa, el front i la contramarxa.']], { vox: 3 }),
    3: Object.assign([['A new year', 'Un any nou'],
      ['With the new year they gave us real muskets, and powder. Lefon didn\'t know which end to load… and to be honest, neither did I.',
        'Amb l\'any nou ens van donar mosquets de debò, i pólvora. En Lefon no sabia per quina punta es carregava… i jo tampoc, la veritat.'],
      ['The southern gardens. A sham battle: powder, no ball, and our own men in Austrian white. Judge your distance, and fire first.',
        'Els horts del sud. Una batalla fingida: pólvora sense bala, i companys nostres vestits de blanc austríac. Calculeu bé la distància, i dispareu primer.']], { vox: 5 }),
    4: Object.assign([['A month later', 'Un mes després'],
      ['In February they taught us the true trade of the chasseurs: spread out, take aim, cover your comrades. That was what we had come for.',
        'Al febrer ens van ensenyar l\'ofici de debò dels chasseurs: escampar-se, apuntar, cobrir els companys. Per a això havíem vingut.'],
      ['The western closes. Open the files and advance firing: the skirmishers cover the line.',
        'Els closos de l\'oest. Obriu les files i avanceu disparant: els tiradors cobreixen la línia.']], { vox: 7 }),
    5: Object.assign([['Spring', 'La primavera'],
      ['By April we were no longer recruits. We marched, wheeled and fired as one man. Only the last test was left.',
        'A l\'abril ja no érem reclutes. Marxàvem, giràvem i fèiem foc com un sol home. Només faltava l\'última prova.'],
      ['The manoeuvre ground: the great sham battle. You will march beside another company of the 9e, against two enemy units.',
        'El camp de maniobres: la gran batalla fingida. Marxareu al costat d\'una altra companyia del 9e, contra dues unitats enemigues.']], { vox: 9 })
  };
  const IV_A = 4.6, IV_B = 12.4, IV_T = 19.5, IV_DIP = 0.55, IV_BIB = 1.0;
  const ivHead = () => { const I = window.INTERLUDE, T = I && I.state && I.state.trail ? I.state.trail.pts : null; return T ? T[T.length - 1] : null; };
  const ivHd = () => { const I = window.INTERLUDE; return I && I.state ? I.state.hd || 0 : 0; };
  function interval(i, hooks) {
    const D = window.DEPOT, p = D && D.postOf && D.postOf(i), h = ivHead();
    if (!p || !h || !IV[i] || C.on || C.armed) return false;
    C.mode = 'int'; C.on = true; C.t = 0; C.ending = 0; C.last = performance.now(); C.said = new Set();
    const off = ivSetOff(p);                                // the company on its way already, in the open and facing it
    if (off) { h[0] = off[0]; h[1] = off[1]; }
    C.iv = { i, hooks, seated: false, off: !!off, jT: IV_B + 0.4, T: IV_T, h0: { x: h[0], y: h[1] }, hd0: ivHd(), p: { x: p.x, y: p.y }, sm: { x: h[0], y: h[1] } };
    { const a = ivHd(); C.iv.sA = ivSide(C.iv.h0, V(Math.cos(a), Math.sin(a)), 3, 9); }
    document.body.classList.add('opening'); el.classList.remove('open'); fadeEl.style.transition = ''; fadeEl.style.opacity = 0;
    $('.skip').textContent = tr('Saltar') + ' ▸'; titleEl.classList.remove('on'); titleEl._k = ''; subEl.classList.remove('on'); subEl._k = ''; fadeEl.style.opacity = 1;
    setTimeout(() => { if (C.mode === 'int' && C.iv && C.iv.off && !C.iv.seated && D.waypoint) D.waypoint.set(p.x, p.y, D.placeName(p), null); }, 300);   // the column marches off
    if (typeof MUSIC === 'object' && MUSIC.sync) MUSIC.sync();
    return true;
  }
  // Shot A begins with the company already on the road to the next post (owner, 23 December 2026: the videos began with
  // the whole unit facing about, and the men went through a dry-stone wall on the slant): the way there is looked for
  // (depot.js, route) and the column is set down on the first stretch of it with room for all its files, no wall, hedge
  // or house within two metres on either side, the head facing along it. Returns its head, or null when there is none
  // (then the company stands where the lesson left it).
  function trailOf(P) {                                      // a column's trail (interlude.js) through several points, one every half metre
    const T = { pts: [], cum: [], len: 0 }, push = q => { const e = T.pts[T.pts.length - 1]; if (e) T.len += Math.hypot(q[0] - e[0], q[1] - e[1]); T.pts.push(q); T.cum.push(T.len); };
    push([P[0][0], P[0][1]]);
    for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5)); for (let k = 1; k <= n; k++) push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
    return T;
  }
  function ivSetOff(p) {
    const I = window.INTERLUDE, D = window.DEPOT, h = ivHead(); if (!I || !I.g || !I.g.grid || !D.route) return null;
    const R = D.route([h[0], h[1]], [p.x, p.y]); if (!R || R.blind || R.length < 2) return null;
    const Q = [R[0].slice()]; for (let i = 1; i < R.length; i++) { const a = R[i - 1], b = R[i], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]))); for (let k = 1; k <= n; k++) Q.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
    const c = I.state.col, need = Math.ceil((c.s.length - 1) * c.gap) + 3, AHEAD = 9;
    const clear = i => ivFree(Q[i][0], Q[i][1], 2.2);
    let run = 0;
    for (let i = 0; i < Q.length; i++) {
      run = clear(i) ? run + 1 : 0; if (run < need + AHEAD) continue;
      const e = i - AHEAD, b = Math.max(0, e - need), T = Q.slice(b, e + 1); let turn = 0;
      const an = (j, w) => Math.atan2(Q[Math.min(Q.length - 1, j + w)][1] - Q[Math.max(0, j - w)][1], Q[Math.min(Q.length - 1, j + w)][0] - Q[Math.max(0, j - w)][0]);
      for (let j = b; j < i; j += 3) turn = Math.max(turn, Math.abs(wrapA(an(j + 3, 2) - an(j, 2)))); if (turn > 0.7) continue;   // no sharp corner under the column
      I.seat([T[T.length - 2], T[T.length - 1]]);
      const TR = trailOf(T); I.state.trail = TR; I.state.hd = an(e, 2); for (let k = 0; k < c.s.length; k++) c.s[k] = TR.len - k * c.gap;
      return [Q[e][0], Q[e][1]];
    }
    return null;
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
  const ljHas = f => !!(window.LEJAY && LEJAY.has(f.slice(6)));   // a line of Captain Le Jay's that has been recorded (lejay.js)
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
    if (t < IV_A) fadeEl.style.opacity = Math.max(0, 1 - t / 0.8, (t - (IV_A - IV_DIP)) / IV_DIP);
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
    if (t >= IV_BIB && !C.said.has('b')) { C.said.add('b'); say('interval/int-' + L.vox); }
    const bib = t >= IV_BIB && !C.said.has('j') && (t < IV_BIB + ivDur(L[1][ca]) || performance.now() < voiceUntil);
    if (bib) { ivSub('Biberon', L[1][ca]); v.jT = Math.max(IV_B + 0.4, t + 0.3); v.T = Math.max(IV_T, v.jT + ivDur(L[2][ca]) + 0.9); }
    else if (t >= v.jT && t < v.T - 0.6) {
      const f = 'lejay/iv-' + v.i; if (!C.said.has('j')) { C.said.add('j'); if (ljHas(f)) say(f); }
      v.T = Math.max(v.T, t + (voiceUntil - performance.now()) / 1000 + 0.9);   // the shot lasts as long as his words
      ivSub('Le Jay', L[2][ca]);
    }
    else ivSub('', '');
    if (t > v.T - 1.4) el.classList.add('open');
    if (t >= v.T) finish();
  }

  // ---------- the end of the tutorial: the march out of Longwy (owner, 23 December 2026: «podem fer el video del final
  // una mica més èpic?») ----------
  // About 50 s, in the depot's world, one spring morning: the fortress in the mist; the company on the place d'armes and
  // Captain Le Jay's words; then, on the road to Luxembourg, the whole battalion on the march, the company at its head
  // (the platoons march by drill.js as every unit does): from the ditch as the men go by, from ahead of the captain, and
  // a crane over the column towards the frontier, where the first guns are heard. The title stays with the button «Cap a
  // la frontera»; the button, or a skip, opens the loading screen of the open world at once (never the walk under it).
  // Biberon's lines: audio/vox/finale/fin-1..4. Le Jay's: audio/vox/lejay/fin-1..2 (tools/audio/lejay.mjs).
  const FT = [0, 8.2, 15.6, 23.0, 30.4, 38.0, 50.0];          // the start of each shot, and the end card
  const FINL = [
    ['fin-1', 1.0, 'Biberon', 'April, 1792. France was at war… and we were not farm boys any more.', 'Abril del 1792. França era en guerra… i nosaltres ja no érem uns pagesos.'],
    ['lejay/fin-1', 7.7, 'Le Jay', 'Chasseurs! For months I have taught you to march, to turn, to load and to fire, here in Longwy.', 'Chasseurs! Fa mesos que us ensenyo a marxar, a girar, a carregar i a fer foc, aquí a Longwy.'],
    ['lejay/fin-2', 16.7, 'Le Jay', 'You are recruits no longer. You are chasseurs of the 9e, and the war is waiting on the frontier. Vive le 9e!', 'Ja no sou reclutes. Ara sou chasseurs del 9e, i a la frontera ens espera la guerra. Vive le 9e!'],
    ['fin-2', 25.5, 'Biberon', 'So one morning the gates of Longwy opened… and the whole battalion marched out.', 'I així, un matí, es van obrir les portes de Longwy… i tot el batalló va marxar.'],
    ['fin-3', 30.9, 'Biberon', 'The drum, the dust, the road ahead of us… I have never walked so tall in all my life.', 'El tambor, la pols, tot el camí al davant… No he caminat mai tan dret en tota la vida.'],
    ['fin-4', 40.2, 'Biberon', 'And then, far away, behind the hills… we heard the guns for the first time.', 'I llavors, lluny, darrere dels turons… vam sentir els canons per primera vegada.']
  ];
  const FROAD = [[90, 146], [140, 142], [175, 137], [220, 131], [235, 126], [240, 112], [244, 92], [256, 70], [290, 45], [340, 28], [400, 14], [470, -6]];   // campaign/c0-depot.js: the valley road and the road to Luxembourg
  function finale(hooks) {
    const D = window.DEPOT, I = window.INTERLUDE; if (!D || !I || !I.seat || C.on || C.armed || !window.DRILL || typeof buildEnemy !== 'function') return false;
    const F = { hooks, onRoad: false, units: [], guns: [], gunT: 40.6, dust: [], path: DRILL.roadPath(FROAD), carded: false, gone: false };
    F.L = F.path.len;
    C.mode = 'fin'; C.on = true; C.t = 0; C.ending = 0; C.last = performance.now(); C.said = new Set(); C.fin = F;
    C.tod = level.tod || null; level.tod = () => lerp(6.7, 7.9, Math.min(1, C.t / FT[6]));
    F.wx = level.wx; level.wx = null;
    document.body.classList.add('opening'); el.classList.remove('open'); fadeEl.style.transition = ''; fadeEl.style.opacity = 1;
    $('.skip').textContent = tr('Saltar') + ' ▸'; $('.skip').style.display = ''; $('.go').classList.remove('on');
    titleEl.classList.remove('on'); titleEl._k = ''; subEl.classList.remove('on'); subEl._k = '';
    for (const L of FINL) if (L[0] && vol() && audio()) load('finale/' + L[0]);
    if (typeof MUSIC === 'object' && MUSIC.sync) MUSIC.sync();
    const h = ivHead(); F.h = V(h[0], h[1]); F.hd = ivHd();
    // the battalion formed behind the company on the place
    for (const [a, s] of [[-2, 7], [-2, 13.5]]) { const p = V(F.h.x + a, F.h.y - s); if (ivFree(p.x, p.y, 2.5)) finUnit(p.x, p.y, 0, 6); }
    finCam(); fxBegin();
    return true;
  }
  const ivFree = (x, y, r) => { const g = window.INTERLUDE && INTERLUDE.g; if (!g || !g.grid) return true;
    for (let j = Math.floor(y - r); j <= Math.floor(y + r); j++) for (let i = Math.floor(x - r); i <= Math.floor(x + r); i++) { if (i < 0 || j < 0 || i >= g.W || j >= g.H) return false; const q = g.grid[j * g.W + i]; if (q && q !== 7) return false; } return true; };
  function finUnit(x, y, h, n) {
    const u = Object.assign(buildEnemy({ name: '9e Légère', flag: '9e', cx: x, cy: y, h, nFiles: n }), { script: true, shoots: false, picket: true, rest: false });
    ALLY.push(u); C.fin.units.push(u); return u;
  }
  function finAt(s) {                                        // the road at s metres: point and heading
    const P = C.fin.path.pts; let L = 0; s = Math.max(0.01, s);
    for (let i = 1; i < P.length; i++) { const dx = P[i][0] - P[i - 1][0], dy = P[i][1] - P[i - 1][1], l = Math.hypot(dx, dy); if (s <= L + l || i === P.length - 1) { const k = (s - L) / (l || 1); return { x: P[i - 1][0] + dx * k, y: P[i - 1][1] + dy * k, h: Math.atan2(dy, dx) }; } L += l; }
  }
  function finS(x, y) {                                       // the road's metre nearest to a point
    const P = C.fin.path.pts; let L = 0, b = 0, bd = 1e9;
    for (let i = 1; i < P.length; i++) { const dx = P[i][0] - P[i - 1][0], dy = P[i][1] - P[i - 1][1], l = Math.hypot(dx, dy) || 1, k = Math.max(0, Math.min(1, ((x - P[i - 1][0]) * dx + (y - P[i - 1][1]) * dy) / (l * l))), d = Math.hypot(x - P[i - 1][0] - dx * k, y - P[i - 1][1] - dy * k); if (d < bd) { bd = d; b = L + l * k; } L += l; }
    return b;
  }
  function finRoad() {                                        // under the black: the battalion on the road, the company at its head
    const F = C.fin; F.onRoad = true;
    for (const u of F.units) { const k = ALLY.indexOf(u); if (k >= 0) ALLY.splice(k, 1); } F.units = [];
    const s0 = F.s0 = finS(290, 45), a = finAt(s0 - 24), b = finAt(s0); F.sm = s0;
    INTERLUDE.seat([[a.x, a.y], [b.x, b.y]]);
    const trail = []; for (let s = s0 - 24; s <= s0; s += 2) { const p = finAt(s); trail.push([p.x, p.y]); }
    INTERLUDE.seat(trail.slice(-2)); { const T = trailOf(trail), c = INTERLUDE.state.col; INTERLUDE.state.trail = T; INTERLUDE.state.hd = b.h; for (let i = 0; i < c.s.length; i++) c.s[i] = T.len - i * c.gap; }
    const g = finAt(finS(400, 14)); DEPOT.waypoint.set(g.x, g.y, '', null);
    for (let i = 0; i < 6; i++) { const p = finAt(s0 - 30 - i * 11), u = finUnit(p.x, p.y, p.h, 5); u.s = s0 - 30 - i * 11; }
  }
  function finMarch(dt) {
    const F = C.fin; if (!F.onRoad) return;
    const h = ivHead(); F.sm += (finS(h[0], h[1]) - F.sm) * Math.min(1, dt * 3);
    F.units.forEach((u, i) => {
      const s = finS(u.cx, u.cy), t = finAt(s + 5), lead = i ? finS(F.units[i - 1].cx, F.units[i - 1].cy) - 11 : F.sm - 30;
      DRILL.march(u, t.x, t.y, s < lead - 1.5 ? 'reinforce' : 'advance', dt, 0.25);
    });
  }
  function finCam() {
    const F = C.fin, t = C.t; let i = 0; while (i < 5 && t >= FT[i + 1]) i++;
    const k0 = Math.max(0, Math.min(1, (t - FT[i]) / (FT[i + 1] - FT[i]))), k = ease(k0), K = window.V3D_KIT, gh = (x, y) => (K && K.hgt ? K.hgt(x, y) : 0);
    const P = (o, h, a, b) => V(o.x + Math.cos(h) * a - Math.sin(h) * b, o.y + Math.sin(h) * a + Math.cos(h) * b);
    let pos, h, at, ah, fov, fn = 70, ff = 520;
    if (i === 0) { pos = V(lerp(250, 292, k), lerp(404, 384, k)); h = lerp(9, 30, k); at = V(lerp(412, 408, k), 348); ah = lerp(9, 3, k); fov = 38; fn = 90; ff = 760; }
    else if (i === 1) { pos = P(F.h, F.hd, lerp(-9, 2.5, k), -3.6); h = 1.62; at = P(F.h, F.hd, lerp(-7, -1.5, k), 1.2); ah = 1.35; fov = 40; }
    else if (i === 2) { const c = window.V3D_CADRE && V3D_CADRE.list ? V3D_CADRE.list().find(e => e.role === 'cp') : null, o = c ? V(c.x, c.y) : F.h, hh = c && c.h != null ? c.h : F.hd; pos = P(o, hh, lerp(3.6, 2.7, k), lerp(1.5, 1.0, k)); h = 1.55; at = o; ah = lerp(1.6, 1.72, k); fov = 30; }
    else {
      const s = F.sm || 0;
      if (i === 3) { const o = finAt((F.s0 || 0) + 5), a = finAt(s - 4); pos = P(o, o.h, 0, 2.9); h = lerp(0.55, 0.9, k); at = V(lerp(a.x, finAt(s - 9).x, k), lerp(a.y, finAt(s - 9).y, k)); ah = 1.15; fov = 50; }
      else if (i === 4) { const o = finAt(s + lerp(13, 9.5, k)), a = finAt(s - 3); pos = P(o, o.h, 0, lerp(-2.2, -0.9, k)); h = lerp(2.3, 1.7, k); at = V(a.x, a.y); ah = 1.35; fov = 30; }
      else { const u = Math.max(0, t - FT[6]), o = finAt(s - lerp(74, 104, k) - u * 0.25), a = finAt(s + lerp(-20, 46, k)); pos = P(o, a.h, -lerp(2, 16, k), lerp(4, 9, k)); h = lerp(3, 40, k) + u * 0.12; at = V(a.x, a.y); ah = 0; fov = lerp(40, 46, k); fn = 160; ff = 1100; h = Math.max(h, gh(at.x, at.y) - gh(pos.x, pos.y) + 3); }
    }
    C.shot = i; C.cam = { px: pos.x, pz: pos.y, ph: h, ax: at.x, az: at.y, ah, fov, fogN: fn, fogF: ff };
  }
  function finFx(dt) {                                        // the dust of the march, and the guns behind the hills
    const F = C.fin, VW = window.V3D_VIEW, cam = VW.cam3, cp = cam.position, cq = cam.quaternion, R = FXS.R || Math.random, t = C.t;
    if (F.onRoad) {
      F.dT = (F.dT || 0) - dt;
      if (F.dT <= 0) { F.dT = 0.07; const s = F.sm - R() * 95, p = finAt(s); if (F.dust.length < 90) F.dust.push({ x: p.x + (R() - 0.5) * 2.4, y: VW.hgt(p.x, p.y) + 0.15, z: p.y + (R() - 0.5) * 2.4, t: 0, life: 2.4 + R() * 1.6, r: R() * 6.28 }); }
      F.dust = F.dust.filter(p => (p.t += dt) < p.life);
      for (const p of F.dust) { const k = p.t / p.life, near = smooth(1.5, 6, Math.hypot(p.x - cp.x, p.z - cp.z)); _q.copy(cq); const sz = 0.7 + k * 2.2;
        put(LY.smoke, p.x + p.t * 0.35, p.y + 0.25 + p.t * 0.16, p.z - p.t * 0.1, sz, sz * 0.7, 0.2 * near * smooth(0, 0.15, k) * (1 - smooth(0.4, 1, k)), '#d9c7a4', _q); }
    }
    if (t >= F.gunT) {                                       // a gun: a flash low on the horizon ahead, its smoke, and the sound after it
      F.gunT = t + 0.7 + R() * 1.9; const s = finAt(F.L - 2), a = Math.atan2(s.y - cp.z, s.x - cp.x) + (R() - 0.5) * 0.5, d = 420 + R() * 60;
      const x = cp.x + Math.cos(a) * d, z = cp.z + Math.sin(a) * d; F.guns.push({ x, y: Math.max(cp.y - 34, VW.hgt(Math.max(4, Math.min(700, x)), 6)) + 6, z, t: 0 });
      if (F.guns.length > 14) F.guns.shift();
      if (typeof SFX === 'object' && SFX.rumble) { SFX.rumble(0.9, 2.2); }
    }
    for (const g of F.guns) { g.t += dt; const fl = Math.max(0, 1 - g.t / 0.28);
      if (fl > 0) { put(LY.glare, g.x, g.y, g.z, 60, 34, 0.9 * fl, '#ffcf8a', cq); }
      const k = Math.min(1, g.t / 12); put(LY.smoke, g.x + g.t * 1.2, g.y + 4 + g.t * 0.9, g.z, 16 + 26 * k, 12 + 18 * k, 0.5 * smooth(0, 0.05, k) * (1 - 0.7 * k), '#b9b4ae', cq); }
  }
  function finGo() {                                          // the loading screen first, on top of everything, then the world
    const F = C.fin; if (!F || F.gone) return; F.gone = true; hush();
    if (window.V3D_LOADSCR) V3D_LOADSCR.show('mon1');
    setTimeout(() => { try { F.hooks.go(); } catch (e) { console.error(e); } finish(); }, 60);   // the loading screen drawn before the page is busy
  }
  function finTick(dt) {
    const F = C.fin, t = C.t += dt, ca = lang() === 'ca' ? 4 : 3;
    if (typeof screen === 'undefined' || screen !== 'game' || !level || level.walk !== 'dep0') { if (!F.gone) finish(); return; }
    if (F.gone) return;
    if (t >= FT[3] && !F.onRoad) finRoad();
    finMarch(dt); finCam();
    try { fxTick(dt); } catch (e) { console.error(e); fxEnd(); }
    // the cuts: a short dip to black between the three places
    let f = Math.max(0, 1 - t / 2.2); for (const c of [FT[1], FT[3]]) f = Math.max(f, 1 - Math.abs(t - c) / 0.55); fadeEl.style.opacity = Math.max(0, f).toFixed(3);
    let L = null; for (const q of FINL) { const dur = q[0] && q[0].includes('/') ? 8.3 : q[0] ? 6.4 : 1.4 + q[ca].split(/\s+/).length / 2.7; if (t >= q[1] && t < q[1] + dur) L = q; }
    ivSub(L ? L[2] : '', L ? L[ca] : '');
    for (const q of FINL) if (q[0] && t >= q[1] && !C.said.has(q[0])) { C.said.add(q[0]); if (!q[0].includes('/')) say('finale/' + q[0]); else if (ljHas(q[0])) say(q[0]); }
    if (t > 24.7 && !C.said.has('vive')) { C.said.add('vive'); if (typeof SFX === 'object' && SFX.cry) SFX.cry(22, 0.05); }   // the company answers
    if (F.onRoad && t > FT[3] + 0.4) { F.bT = (F.bT || 0) - dt; if (F.bT <= 0) { F.bT = 60 / 90; F.b = (F.b || 0) + 1; if (typeof SFX === 'object' && SFX.step) SFX.step(20, F.b % 4 === 1); } }   // the drum and the step
    const tt = t > 1.2 && t < 7.4 ? ['9e Légère', 'Longwy', tr('Abril de 1792')] : t > 47.2 ? [tr('La instrucció s\'ha acabat'), tr('Cap a la frontera'), '9e Légère · 1792'] : null, key = tt ? tt.join('|') : '';
    if (titleEl._k !== key) { titleEl._k = key; if (tt) { $('.title small').textContent = tt[0]; $('.title b').textContent = tt[1]; $('.title i').textContent = tt[2]; titleEl.classList.add('on'); if (t > 40 && typeof MUSIC === 'object') MUSIC.sting('victory'); } else titleEl.classList.remove('on'); }
    if (t > 48.8 && !F.carded) { F.carded = true; const b = $('.go'); b.textContent = tr('Marxar cap a la frontera') + ' ▸'; b.classList.add('on'); $('.skip').style.display = 'none'; }
  }

  // ---------- the depot's tools, one at a time ----------
  // The walk's panel (interlude.js) in the depot shows what the lessons have taught: the march and the orders of the
  // day after lesson 1; the fast march after lesson 2; singing and asking after lesson 3; the arms after lesson 4; the
  // voice button for the last lesson. A hint with no speaker names each tool when it first comes.
  const STAGES = [
    { n: 2, sel: ['#intl3 [data-o="fast"]'], say: 'Per als trams llargs ja tens la marxa ràpida: tecla <b>T</b>.' },
    { n: 3, sel: ['#intl3 [data-o="sing"]'], say: 'Ara la companyia ja pot cantar en marxa: tecla <b>C</b>.' },
    { n: 4, sel: ['#intl3 .grp:has([data-o="portez"])'], say: 'Ara també pots donar les ordres de l\'arma en marxa: tecles <b>4</b> a <b>7</b>.' },
    { n: 5, sel: ['#micBtn3'], say: 'A la lliçó següent, si vols, podràs donar les ordres de viva veu: amb el botó Veu, a sobre del minimapa.' }
  ];
  const RKEY = '9e_reveal_v1';
  function depotReveal() {
    const on = typeof screen !== 'undefined' && screen === 'game' && document.body.classList.contains('dpt');
    const won = on ? LEVELS.filter(L => PROG.levels[L.k]).length : 99;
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
    interval, finale,
    due: () => !seen(),
    arm, skip, seen,
    get on() { return C.on || C.armed; },
    speaking: () => performance.now() < voiceUntil,
    dbg: () => ({ err: reveal.err || null, op1: document.body.classList.contains('op1') })
  };
})();
