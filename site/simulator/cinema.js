// 9e Simulator · web3d prototype: the title screen over a looping cinematic of level 8 (a port of the 3D port's
// MenuCinema, scripts/view/menu_cinema.gd) and the title column of the glass menu (scripts/ui/main_menu.gd) in the web
// game's paper look. The level runs on the web simulation with its tutorial off and the sounds muted; the orders go
// through the web's own runOrder: at attention, forward, halt 40 m from the Austrians, skirmish order on the centre,
// then fire advancing. The loop restarts after 80 s or when fewer than 8 men are left.
(() => {
  'use strict';
  const LVL = 7, LOOP_MAX = 80, SHOT_LEN = 8.5, FADE_IN = 1.6, FADE_OUT = 1.4, HALT_X = 38, ADV_TO = 56;
  const C = { on: false, t: 0, pt: 0, phase: 0, st: 0, shot: 0, c: null, ending: 0, last: 0, cam: null };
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
    #cineFade{position:fixed;inset:0;z-index:99;background:var(--paper,#f5f3ee);pointer-events:none;opacity:0;}
    @media (max-width:640px){ body.cine #screenTitle{padding-left:16px;} body.cine #titleCard{padding:22px 22px 18px;} }`;
  document.head.appendChild(css);
  const title = document.getElementById('screenTitle'), card = document.createElement('div');
  card.id = 'titleCard';
  for (const n of [...title.childNodes]) card.appendChild(n);
  title.appendChild(card);
  // The entries (owner, 4 December 2026, docs/STORY_MODE.md): Jugar (the story) with the card of where the story
  // stands just under it (story.js fills both), then Nivells, Mode lliure and Rànquing; config.js adds Configuració.
  const SUB = { btnPlay: 'La història del 9e Léger', btnLevels: 'La instrucció i el capítol I, nivell a nivell', btnFree: 'Un camp buit amb la unitat: prova-ho tot',
    btnRank: 'Les millors puntuacions de cada nivell' };
  for (const id of ['btnPlay', 'storyCard', 'btnLevels', 'btnFree', 'btnRank']) {
    const b = document.getElementById(id); if (!b) continue;
    if (SUB[id]) { const s = document.createElement('small'); s.textContent = SUB[id]; b.appendChild(s); }
    card.insertBefore(b, document.getElementById('verTitle'));
  }
  const fade = document.createElement('div'); fade.id = 'cineFade'; document.body.appendChild(fade);

  // ---- the level ----
  function begin() {
    curLevel = LVL; if (!C.level) C.level = LEVELS[LVL].build(); level = C.level;   // one build, so the 3D world is built once MAP_W = level.w; MAP_H = level.h;
    paused = false; TUT.step = 0; TUT.soon = 0; resizeCanvas();
    reset(); statReset();
    co.atencio = true; co.loaded = true; for (const m of co.members) { m.ld = 1; m.sh = true; }
    Object.assign(C, { on: true, t: 0, pt: 0, phase: 0, st: 0, shot: 0, ending: 0, c: unitCentre(), last: performance.now() });
    document.body.classList.add('cine');
    fade.style.opacity = 1;
    aim(0);
  }
  function stop() { C.on = false; C.cam = null; document.body.classList.remove('cine'); fade.style.opacity = 0; }
  const order = (id, arg) => { const o = id ? ORDER_BY_ID[id] : HALTE; if (o.avail && o.avail(arg) !== true) return false; runOrder(o, arg, null); return true; };
  const next = () => { C.phase++; C.pt = 0; };
  function orders(dt) {
    C.t += dt; C.pt += dt;
    const c = unitCentre();
    if (C.phase === 0) { if (C.pt > 1.5 && order('MA-01')) next(); }
    else if (C.phase === 1) { if (c.x >= HALT_X && order(null)) next(); }
    else if (C.phase === 2) { if (C.pt > 2.5 && co.state === 'parat' && order('SK-02')) next(); }
    else if (C.phase === 3) { if (C.pt > 3 && co.state === 'parat' && order('SK-07')) next(); }
    else if (co.sk && !co.sk.end && c.x < ADV_TO) co.sk.go = true;                  // Avancez! each time a rank is ready
    if (!C.ending && (C.t > LOOP_MAX || co.members.length < 8)) C.ending = 1e-6;
  }
  // One step of the web loop, with the screen seen as the game's so the level and the AI tick; the sounds muted.
  function step(dt) {
    const sS = screen, sOn = SFX.S.on;
    screen = 'game'; SFX.S.on = false;
    try { STAT.t += dt; updateCo(dt); sqTick(dt); serrezTick(dt); orders(dt); }
    finally { screen = sS; SFX.S.on = sOn; }
  }

  // ---- the camera: five shots of 8.5 s ----
  function enemy() { const e = ENEMY[0]; return e && !e.routed ? { x: e.cx, y: e.cy } : { x: C.c.x + 40, y: C.c.y }; }
  const lerp = (a, b, k) => a + (b - a) * k, mix = (p, q, k) => ({ x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k) });
  function aim(dt) {
    const u = unitCentre();
    C.c = mix(C.c, u, 1 - Math.exp(-dt * 1.5));
    C.st += dt; if (C.st > SHOT_LEN) { C.st = 0; C.shot = (C.shot + 1) % 5; }
    const c = C.c, e = enemy(), dl = Math.hypot(e.x - c.x, e.y - c.y), dir = dl > 1 ? { x: (e.x - c.x) / dl, y: (e.y - c.y) / dl } : { x: 1, y: 0 };
    const side = { x: -dir.y, y: dir.x }, k = C.st / SHOT_LEN, P = (o, a, b) => ({ x: o.x + dir.x * a + side.x * b, y: o.y + dir.y * a + side.y * b });
    let pos, h, at, ah, fov;
    switch (C.shot) {
      case 0: pos = P(c, lerp(10, 8, k), lerp(10, 6.5, k)); h = 1.6; at = c; ah = 1.2; fov = 40; break;            // three-quarter front, drifting in
      case 1: pos = P(c, -9, lerp(-4, 3, k)); h = 2.1; at = mix(c, e, 0.55); ah = 1.3; fov = 42; break;              // behind the men, towards the Austrians
      case 2: pos = P(e, -6, lerp(13, 9, k)); h = 1.7; at = e; ah = 1.4; fov = 38; break;              // the Austrian line from its flank
      case 3: { const a = Math.atan2(side.y, side.x) + lerp(-0.35, 0.05, k), mid = mix(c, e, 0.4);                   // a slow crane over the field (closer than the 3D port's 40 m: the low-poly men are small)
        pos = { x: mid.x + Math.cos(a) * 30, y: mid.y + Math.sin(a) * 30 }; h = lerp(6, 10, k); at = mid; ah = 0.5; fov = 44; break; }
      default: pos = P(c, 8, -lerp(7, 4, k)); h = 0.6; at = c; ah = 1.4; fov = 34;                                  // low, in front and to the side
    }
    C.cam = { px: pos.x, pz: pos.y, ph: h, ax: at.x, az: at.y, ah, fov };
  }

  // ---- driven from the web loop while the title screen shows ----
  function frame(now) {
    const dt = Math.max(0, Math.min(0.05, (now - C.last) / 1000)); C.last = now;
    if (!co || !co.members.length) { begin(); return; }
    if (canvas.width !== innerWidth || canvas.height !== viewH()) resizeCanvas();
    step(dt); aim(dt);
    if (C.ending) {
      C.ending += dt; fade.style.opacity = Math.min(1, C.ending / FADE_OUT);
      if (C.ending >= FADE_OUT) { begin(); return; }
    } else fade.style.opacity = Math.max(0, 1 - C.t / FADE_IN);
    msgEl.style.display = 'none'; document.getElementById('tut').classList.remove('show'); document.getElementById('tmini').classList.remove('show');
    draw();
  }
  C.frame = frame;   // for checks from the console
  const _loop = loop;
  loop = function (now) { if (screen === 'title' && C.on) { try { frame(now); } catch (e) { console.error(e); stop(); } } return _loop.apply(this, arguments); };
  const _show = showScreen;
  showScreen = function (name) {
    if (name !== 'title' && C.on) stop();
    const r = _show.apply(this, arguments);
    if (name === 'title' && !C.on && !(window.DEV_HOST && /nivell10/.test(location.hash))) { begin(); const g = document.getElementById('c3d'); if (g) g.style.display = 'block'; }
    return r;
  };
  // The page opens on the title screen without calling showScreen: start once the web game has booted.
  const boot = setInterval(() => {
    if (typeof LEVELS === 'undefined' || !LEVELS[LVL]) return;
    clearInterval(boot);
    if (screen === 'title' && !C.on && !(window.DEV_HOST && /nivell10/.test(location.hash))) { try { begin(); document.getElementById('c3d').style.display = 'block'; } catch (e) { console.error(e); stop(); } }
  }, 300);
})();
