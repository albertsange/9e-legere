// 9e Simulator · web3d prototype: the title screen over a looping cinematic of level 8 (a port of the 3D port's
// MenuCinema, scripts/view/menu_cinema.gd) and the title column of the glass menu (scripts/ui/main_menu.gd) in the web
// game's paper look. The level runs on the web simulation with the sounds muted and its story driven through the
// web's own runOrder and the tutorial's step (see «the level» below), filmed by a director that cuts on the story's
// beats, in a low evening light. The loop restarts 15 s after the Austrian battery opens, after 110 s, or when fewer
// than 8 men are left.
// Since 24 December 2026 (owner: the 9e on the march over meadows, woods and towns) the title screen shows a film
// instead, video/menu.mp4: the open world filmed offline from this game's own drawing (tools/film/README.md), in a loop
// without a seam. It costs the computer next to nothing while the player reads the menu. The live cinematic below
// stays as the fallback, when the film cannot be read; V3D_CINE.live() starts it from the console.
(() => {
  'use strict';
  const LVL = 4, LOOP_MAX = 110, FADE_IN = 1.8, FADE_OUT = 1.6, CUT = 0.6, HOUR = 18.8;   // the cinematic's hour: a low, warm evening sun
  const C = { on: false, t: 0, pt: 0, phase: 0, st: 0, shot: null, c: null, ending: 0, last: 0, cam: null };
  window.V3D_CINE = C;

  // ---- the title column (paper card on the left, the menu entries with a line under each) ----
  const css = document.createElement('style');
  css.textContent = `
    body.cine #screenTitle{background:linear-gradient(90deg,rgba(245,243,238,.55),rgba(245,243,238,0) 48%);align-items:flex-start;
      justify-content:center;text-align:left;padding:2rem 0 2rem 48px;pointer-events:none;}
    body.cine #screenTitle .avtrio{display:none;}
    #titleCard{pointer-events:auto;width:min(400px,calc(100vw - 32px));box-sizing:border-box;display:flex;flex-direction:column;}
    body.cine #titleCard{background:var(--sheet);border:1px solid var(--line);border-top:4px solid var(--bleu);border-radius:6px;
      padding:30px 36px 22px;box-shadow:0 22px 50px -24px rgba(20,30,60,.55);}
    body.cine #titleCard img{width:96px;margin:0 0 .5rem;}
    body.cine #titleCard .eyebrow{font-size:.86rem;}
    body.cine #titleCard .big-title{font-size:clamp(2.2rem,4.2vw,2.9rem);white-space:nowrap;margin:.15rem 0 .3rem;}
    body.cine #titleCard .tagline{margin:0 0 .9rem;padding-bottom:.9rem;border-bottom:1px solid var(--line);}
    body.cine #titleCard .btn-main{width:100%;margin-top:.6rem;text-align:left;padding:.55rem 1.1rem .6rem;display:flex;flex-direction:column;gap:.1rem;}
    body.cine #titleCard .btn-main:first-of-type{margin-top:0;}
    body.cine #titleCard .btn-main small{font-family:var(--body,inherit);text-transform:none;letter-spacing:0;font-size:.82rem;opacity:.82;font-style:italic;}
    body.cine #titleCard .btn-main.alt{background:var(--sheet);color:var(--bleu);}
    body.cine #titleCard .btn-main:disabled{opacity:.45;cursor:default;}
    body.cine #titleCard .gver{margin-top:1rem;}
    body.cine #reac, body.cine #msg, body.cine #detBar, body.cine #ucard, body.cine #mapctl, body.cine #controls, body.cine #goal, body.cine #keys3, body.cine #tut, body.cine #tmini{display:none !important;}
    #cineFilm{position:fixed;inset:0;width:100%;height:100%;object-fit:cover;object-position:58% 50%;z-index:98;background:#0d0f14;pointer-events:none;display:none;}
    #cineFade{position:fixed;inset:0;z-index:99;background:#0d0f14;pointer-events:none;opacity:0;}
    @media (max-width:640px){ body.cine #screenTitle{padding-left:16px;} body.cine #titleCard{padding:22px 22px 18px;} }`;
  document.head.appendChild(css);
  const title = document.getElementById('screenTitle'), card = document.createElement('div');
  card.id = 'titleCard';
  for (const n of [...title.childNodes]) card.appendChild(n);
  title.appendChild(card);
  // The entries (owner, 4 December 2026, docs/STORY_MODE.md): Jugar (the story) with the card of where the story
  // stands just under it (story.js fills both), then Mode lliure and Rànquing; config.js adds Configuració.
  const SUB = { btnPlay: 'La història del 9e Légère', btnFree: 'Un camp buit amb la companyia, per provar-ho tot',
    btnRank: 'Les millors puntuacions de cada nivell' };
  for (const id of ['btnPlay', 'storyCard', 'btnFree', 'btnRank']) {
    const b = document.getElementById(id); if (!b) continue;
    if (SUB[id]) { const s = document.createElement('small'); s.textContent = SUB[id]; b.appendChild(s); }
    card.insertBefore(b, document.getElementById('verTitle'));
  }
  const fade = document.createElement('div'); fade.id = 'cineFade'; document.body.appendChild(fade);

  // ---- the film ----
  const FILM = 'video/menu.mp4?f=2', POSTER = 'video/menu.jpg?f=2';                        // a new film takes a new number (the browsers keep the old one)
  let film = null, noFilm = false;
  const wanted = () => screen === 'title' && !(window.DEV_HOST && /nivell(10|6)/.test(location.hash));
  function startFilm() {
    if (!film) {
      film = document.createElement('video'); film.id = 'cineFilm'; film.muted = film.defaultMuted = film.loop = film.playsInline = film.autoplay = true;
      for (const a of ['muted', 'playsinline', 'disablepictureinpicture']) film.setAttribute(a, ''); film.setAttribute('aria-hidden', 'true'); film.preload = 'auto'; film.poster = POSTER;
      film.addEventListener('error', () => { if (noFilm) return; noFilm = true; console.warn('cinema: the film cannot be read, the live cinematic instead'); stopFilm(); if (wanted()) live(); });
      film.src = FILM; document.body.appendChild(film);
      const again = () => { if (C.film && film.paused && !document.hidden) film.play().catch(() => {}); };   // a browser that held it back (low power mode): at the first touch
      addEventListener('pointerdown', again); addEventListener('keydown', again); document.addEventListener('visibilitychange', again);
    }
    company();
    C.film = true; film.style.display = 'block'; document.body.classList.add('cine'); fade.style.opacity = 0; film.play().catch(() => {});
  }
  // The web game expects a company from its first moment (a level's tutorial takes a snapshot of it before the level's own
  // reset): the cinematic used to leave one behind, so the film sets the same level up, undrawn.
  function company() {
    if (co) return;
    curLevel = LVL; level = C.level = LEVELS[LVL].build(); C.level.tod = () => HOUR; MAP_W = level.w; MAP_H = level.h; reset(); statReset();
  }
  function stopFilm() { C.film = false; document.body.classList.remove('cine'); if (film) { film.pause(); film.style.display = 'none'; } }
  function live() { if (C.film) stopFilm(); begin(); const g = document.getElementById('c3d'); if (g) g.style.display = 'block'; }
  C.live = () => { noFilm = true; live(); };
  function open() { if (noFilm) live(); else startFilm(); }

  // ---- the level ----
  // The cinematic plays level 8's own story through its own tick (owner, 16 December 2026: the old loop only showed
  // the company walking up a track): the company deploys in skirmish order and advances firing with the column behind
  // it (the tutorial's steps 5 to 8), closes its files to a flank to clear the column's front, the column gives its
  // volley (step 9), the Austrians face about and fall back, and their battery comes into action. The orders go
  // through the web's runOrder only; the deployment and most of the advance are played unseen before the first frame.
  function begin() {
    curLevel = LVL; if (!C.level) { C.level = LEVELS[LVL].build(); C.level.tod = () => HOUR; }   // one build, so the 3D world is built once
    level = C.level; MAP_W = level.w; MAP_H = level.h;
    paused = false; TUT.step = 0; TUT.soon = 0; resizeCanvas();
    reset(); statReset();
    co.atencio = true; co.loaded = true; for (const m of co.members) { m.ld = 1; m.sh = true; }
    Object.assign(C, { on: true, t: 0, pt: 0, phase: 0, st: 0, shot: -1, ending: 0, skip: 0, open: 0, beat: 'adv', used: new Set(), gunAt: 0, volAt: 0, c: unitCentre(), last: performance.now(), sub: null });
    document.body.classList.add('cine');
    fade.style.opacity = 1;
    C.warm = true; for (let i = 0; i < 3000 && (C.phase < 3 || level.line.cx < 31.5); i++) step(1 / 30); C.warm = false;   // the deployment and most of the advance, unseen (at most 100 s)
    C.t = 0; C.c = unitCentre(); cut('estab');
  }
  function stop() { C.on = false; C.cam = null; document.body.classList.remove('cine'); fade.style.opacity = 0; }
  const order = (id, arg) => { const o = id ? ORDER_BY_ID[id] : HALTE; if (o.avail && o.avail(arg) !== true) return false; runOrder(o, arg, null); return true; };
  const next = () => { C.phase++; C.pt = 0; };
  const col = () => level.line;   // the volunteers' line (23 December 2026; until then a drawn column)
  const clearOf = () => co.members.every(m => Math.abs(m.y - col().cy) >= 3.2);
  function orders(dt) {
    C.t += dt; C.pt += dt;
    const k = col();
    if (C.phase === 0) { if (C.pt > 0.3 && order('SK-02')) next(); }                                   // Déployez en tirailleurs, sur le centre
    else if (C.phase === 1) { if (co.open && co.state === 'parat' && !busy()) { TUT.step = 6; next(); } }   // the column follows the line
    else if (C.phase === 2) { if (C.pt > 0.6 && order('SK-07')) next(); }                               // Feu en avançant
    else if (C.phase === 3) {
      if (co.sk && !co.sk.end) co.sk.go = true;                                                        // Avancez! each time a rank is ready
      if (k.cx >= k.goal - 0.5 && order('SK-RL')) { next(); if (!C.warm) C.skip = 1e-6; }                      // the column is within range: Roulement (and a cut in time)
    } else if (C.phase === 4) { if (!co.sk && co.state === 'parat' && !busy() && order('SK-04', 1)) next(); }   // close the files to the right flank
    else if (C.phase === 5) { if (clearOf() && co.state === 'parat' && !busy()) { cut('volley'); next(); } }
    else if (C.phase === 6) { if (C.pt > 1.1) { TUT.step = 9; C.volAt = C.t; C.beat = 'volley'; next(); } }   // the column's volley
    else if (C.phase === 7) { if (GUNS.length) { C.gunAt = C.t; C.beat = 'gun'; cut('gun'); next(); } }
    if (!C.ending && (C.t > LOOP_MAX || co.members.length < 8 || (C.gunAt && C.t - C.gunAt > 15))) C.ending = 1e-6;
  }
  // One step of the web loop, with the screen seen as the game's so the level and the AI tick; the sounds muted.
  function step(dt) {
    const sS = screen, sOn = SFX.S.on;
    screen = 'game'; SFX.S.on = false; document.getElementById('tut').classList.remove('show');   // the level ticks only with the tutorial's card shut
    try { STAT.t += dt; updateCo(dt); sqTick(dt); serrezTick(dt); orders(dt); }
    finally { screen = sS; SFX.S.on = sOn; }
  }

  // ---- the camera: a director that cuts on the story's beats ----
  // Each shot is a function of its progress k (0..1, eased) and the places of the moment; while the company advances
  // the shots follow one another every 5 to 6.5 s, the column's volley, the Austrians' retreat and the battery cut
  // in when they happen. The subject is framed right of the centre, clear of the menu's column on the left.
  const lerp = (a, b, k) => a + (b - a) * k, mix = (p, q, k) => ({ x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k) });
  const ease = k => k * k * (3 - 2 * k);
  function enemy() { const e = ENEMY[0], v = e && e.men.filter(m => m.alive); return v && v.length ? { x: v.reduce((s, m) => s + m.x, 0) / v.length, y: v.reduce((s, m) => s + m.y, 0) / v.length } : { x: C.c.x + 40, y: C.c.y }; }
  function front() { let b = null; for (const m of co.members) if (!b || m.x > b.x) b = m; return b || C.c; }
  function flank(side) { let b = null, bv = 0; for (const m of co.members) { const v = m.x * side.x + m.y * side.y; if (!b || v < bv) { b = m; bv = v; } } return b || C.c; }   // the man at the line's end on the camera's side
  const SHOTS = {
    estab: { d: 7, f: (k, S) => ({ pos: S.P(S.c, lerp(-15, -10, k), lerp(-9, -6, k)), h: lerp(11, 4.5, k), at: mix(S.c, S.e, 0.5), ah: 1, fov: 44 }) },   // the field from behind our men, coming down
    track: { d: 6.5, f: (k, S) => ({ pos: S.P(S.fl, lerp(-4, 2, k), -5), h: 1.5, at: S.P(S.fl, lerp(-1, 4, k), 8), ah: 1.2, fov: 32 }) },             // along the skirmish line from its flank
    low: { d: 5.5, f: (k, S) => ({ pos: S.P(S.f, lerp(9, 6.5, k), 2.5), h: 0.4, at: S.f, ah: 1.3, fov: 32 }) },                                     // on the ground, the men coming on
    over: { d: 5.5, f: (k, S) => ({ pos: S.P(S.f, -2.4, lerp(1.2, 0.6, k)), h: 1.75, at: S.e, ah: 1.2, fov: 24 }) },                                  // over a man's shoulder, on the Austrians
    aus: { d: 5.5, f: (k, S) => ({ pos: S.P(S.e, -7, lerp(10, 6.5, k)), h: 1.6, at: S.e, ah: 1.4, fov: 32 }) },                                       // the Austrian line from its flank
    column: { d: 6, f: (k, S) => ({ pos: S.P(S.k, lerp(10, 7.5, k), lerp(3.5, 2.5, k)), h: 0.7, at: S.P(S.k, -1, 0), ah: 1.5, fov: 34 }) },          // the column marching up, from low in front
    volley: { d: 4.5, x: 0.2, f: (k, S) => ({ pos: S.P(S.k, lerp(-1, 0.5, k), -11), h: 1.1, at: S.P(S.k, 2.5, 0), ah: 1.3, fov: 40 }) },             // the column's front rank in profile
    fall: { d: 5, f: (k, S) => ({ pos: S.P(S.k, lerp(-2, 0, k), -2.6), h: 2.4, at: S.e, ah: 1.2, fov: lerp(20, 16, k) }) },                       // behind the column, the Austrians going
    retreat: { d: 9, f: (k, S) => ({ pos: S.P(S.e, lerp(17, 13, k), lerp(7, 5, k)), h: 1.3, at: S.e, ah: 1.3, fov: 30 }) },                           // the Austrians falling back towards us
    gun: { d: 6, f: (k, S) => { const g = GUNS[0] || S.e; return { pos: S.P(g, lerp(-8, -6.5, k), lerp(5, 4, k)), h: 0.9, at: S.P(g, 1, 0), ah: 0.8, fov: 34 }; } },   // the battery, from in front of its guns
    last: { d: 9, f: (k, S) => ({ pos: S.P(S.k, lerp(13, 17, k), lerp(-6, -9, k)), h: lerp(1.2, 4, k), at: S.P(S.k, 1, -1.5), ah: 1.4, fov: 36 }) }   // the column and the smoke, the camera rising
  };
  const ADV = ['track', 'column', 'low', 'over', 'aus'];
  function cut(id) { C.shot = id; C.st = 0; C.used.add(id); C.sub = null; }
  function pickNext() {
    if (C.beat === 'adv') { const free = ADV.filter(s => !C.used.has(s)); if (!free.length) C.used.clear(); cut((free.length ? free : ADV.filter(s => s !== C.shot))[0]); }
    else if (C.beat === 'volley') cut(C.shot === 'volley' ? 'fall' : C.shot === 'fall' ? 'aus' : 'retreat');
    else if (C.beat === 'gun') cut('last');
  }
  function aim(dt) {
    const u = unitCentre();
    C.c = mix(C.c, u, 1 - Math.exp(-dt * 1.5));
    C.st += dt; const sh = SHOTS[C.shot] || SHOTS.track;
    if (C.st > sh.d && C.shot !== 'retreat' && C.shot !== 'last') pickNext();
    const S0 = SHOTS[C.shot] || SHOTS.track, k = ease(Math.min(1, C.st / S0.d));
    const e = enemy(), c = C.c, K = col(), dl = Math.hypot(e.x - K.cx, e.y - K.cy), dir = dl > 1 ? { x: (e.x - K.cx) / dl, y: (e.y - K.cy) / dl } : { x: 1, y: 0 };   // the axis of the field: column to Austrians
    const side = { x: -dir.y, y: dir.x }, P = (o, a, b) => ({ x: o.x + dir.x * a + side.x * b, y: o.y + dir.y * a + side.y * b });
    const S = { c, e, dir, side, P, f: front(), fl: flank(side), k: { x: K.cx, y: K.cy } };
    let { pos, h, at, ah, fov } = S0.f(k, S);
    // frame the subject right of the centre: turn the view to the left by the angle that puts it at 28 % right (a shot's x)
    if (innerWidth > 900) {
      const dx = at.x - pos.x, dz = at.y - pos.y, d = Math.hypot(dx, dz) || 1, hf = Math.tan(fov * Math.PI / 360) * innerWidth / Math.max(1, viewH());
      const o = d * (S0.x ?? 0.28) * hf;
      at = { x: at.x - (-dz / d) * o, y: at.y - (dx / d) * o };
    }
    C.cam = { px: pos.x, pz: pos.y, ph: h, ax: at.x, az: at.y, ah, fov };
  }

  // ---- driven from the web loop while the title screen shows ----
  function frame(now) {
    const dt = Math.max(0, Math.min(0.05, (now - C.last) / 1000)); C.last = now;
    if (!co || !co.members.length) { begin(); return; }
    if (canvas.width !== innerWidth || canvas.height !== viewH()) resizeCanvas();
    if (C.skip) {                                         // a cut in time: dip to black, play the files closing unseen, open on the volley
      C.skip += dt; fade.style.opacity = Math.min(1, C.skip / CUT);
      if (C.skip >= CUT) { C.skip = 0; for (let i = 0; i < 1800 && C.phase < 6; i++) step(1 / 30); C.open = C.t; }
      else step(dt);
      aim(dt); draw(); return;
    }
    step(dt); aim(dt);
    if (C.ending) {
      C.ending += dt; fade.style.opacity = Math.min(1, C.ending / FADE_OUT);
      if (C.ending >= FADE_OUT) { begin(); return; }
    } else fade.style.opacity = C.open ? Math.max(0, 1 - (C.t - C.open) / CUT) : Math.max(0, 1 - C.t / FADE_IN);
    msgEl.style.display = 'none'; document.getElementById('tut').classList.remove('show'); document.getElementById('tmini').classList.remove('show');
    draw();
  }
  C.frame = frame;   // for checks from the console
  const _loop = loop;
  loop = function (now) { if (screen === 'title' && C.on) { try { frame(now); } catch (e) { console.error(e); stop(); } } return _loop.apply(this, arguments); };
  const _show = showScreen;
  showScreen = function (name) {
    if (name !== 'title') { if (C.on) stop(); if (C.film) stopFilm(); }
    const r = _show.apply(this, arguments);
    if (name === 'title' && !C.on && !C.film && !(window.DEV_HOST && /nivell(10|6)/.test(location.hash))) open();
    return r;
  };
  // The page opens on the title screen without calling showScreen: start once the web game has booted.
  const boot = setInterval(() => {
    if (typeof LEVELS === 'undefined' || !LEVELS[LVL]) return;
    clearInterval(boot);
    if (wanted() && !C.on && !C.film) { try { open(); } catch (e) { console.error(e); stop(); } }
  }, 300);
})();
