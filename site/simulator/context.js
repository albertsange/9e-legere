// 9e Simulator · web3d prototype: the context cinematic of a campaign level (owner, 2 December 2026: the context is
// shown while playing, not only in the captain's words). When a campaign level opens, before the captain speaks,
// the camera flies over the level's own map in three shots, between letterbox bars, with one caption each
// (window.CAMP_STORY[id].cine, from campaign/capNN.js). The simulation stays frozen, because the captain's intro
// dialog is already open underneath; the dialog appears when the cinematic ends. It plays once each time a level is
// opened from the campaign map or from "Next", not on a restart. Space, Escape, Enter or the button skip it.
// Biberon says each caption aloud (owner, 22 December 2026): his voice in English, the caption in the game's language
// (audio/vox/cine/cine-<level>-<1..3>, made by tools/audio/take.mjs and voice.mjs). A shot lasts as long as its line
// needs; the picture stays dark for a moment at the start until the three lines are there (HOLD at the most). With the
// sound off, or without the files, the shots keep their own time.
(() => {
  'use strict';
  const SHOT = 5.6, FADE = 0.7, LEAD = 0.5, TAIL = 0.9, HOLD = 2.5;   // s: a shot's least time, the fades, the silence before and after a line, the longest wait for the voice
  const C = { on: false, cam: null, t: 0, last: 0, id: null, lastId: null, foe: null, raf: 0, run: 0, voice: [], ready: true, hold: 0, shot: 0, len: SHOT, said: false };   // t: the time in the shot; len: how long it lasts
  window.V3D_CTX = C;

  const css = document.createElement('style');
  css.textContent = `
    body.ctx > *:not(#c3d):not(#ctx):not(script):not(style){visibility:hidden !important;}
    #ctx{position:fixed;inset:0;z-index:120;display:none;pointer-events:auto;cursor:default;}
    body.ctx #ctx{display:block;}
    #ctx .bar{position:absolute;left:0;right:0;height:13vh;background:#0d0f14;}
    #ctx .bar.t{top:0;} #ctx .bar.b{bottom:0;}
    #ctx .head{position:absolute;top:0;left:0;right:0;height:13vh;display:flex;flex-direction:column;justify-content:center;
      padding:0 max(16px,4vw);color:#e9e2cf;font-family:var(--label,inherit);}
    #ctx .head small{font-size:.78rem;letter-spacing:.14em;text-transform:uppercase;opacity:.7;}
    #ctx .head b{font-family:var(--display,Georgia,serif);font-weight:400;font-size:clamp(1.2rem,2.6vw,1.8rem);}
    #ctx .cap{position:absolute;bottom:0;left:0;right:0;height:13vh;display:flex;align-items:center;justify-content:center;
      padding:0 max(16px,8vw);text-align:center;color:#f5efe0;font-family:var(--display,Georgia,serif);
      font-size:clamp(1rem,2.3vw,1.55rem);line-height:1.3;transition:opacity .6s;}
    #ctx .fade{position:absolute;inset:0;background:#0d0f14;opacity:1;pointer-events:none;}
    #ctx .skip{position:absolute;right:max(16px,3vw);top:calc(13vh + 14px);background:rgba(13,15,20,.55);color:#e9e2cf;
      border:1px solid rgba(233,226,207,.45);border-radius:4px;padding:.35rem .8rem;font:inherit;font-size:.85rem;cursor:pointer;}
    #ctx .skip:hover{background:rgba(13,15,20,.8);}
    #ctx .dots{position:absolute;right:max(16px,3vw);bottom:calc(13vh + 14px);display:flex;gap:6px;}
    #ctx .dots i{width:7px;height:7px;border-radius:50%;background:rgba(245,239,224,.35);}
    #ctx .dots i.on{background:#f5efe0;}`;
  document.head.appendChild(css);
  const el = document.createElement('div'); el.id = 'ctx';
  el.innerHTML = '<div class="bar t"></div><div class="bar b"></div><div class="head"><small></small><b></b></div>' +
    '<div class="cap"></div><button class="skip" type="button">Saltar ▸</button><div class="dots"><i></i><i></i><i></i></div><div class="fade"></div>';
  document.body.appendChild(el);
  const capEl = el.querySelector('.cap'), fadeEl = el.querySelector('.fade'), dots = [...el.querySelectorAll('.dots i')];
  const tr = s => (typeof i18nTr === 'function' ? i18nTr(s) : s);
  el.querySelector('.skip').onclick = () => finish();

  // ---------- Biberon's voice ----------
  let ac = null, master = null, src = null;
  const vol = () => (typeof SFX !== 'undefined' && SFX.S ? (SFX.S.on ? 0.95 * (SFX.S.sfxVol != null ? SFX.S.sfxVol : 1) : 0) : 0.95);   // SFX is a global of the page's script, not of window
  function audio() {
    if (ac) return true;
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return false;
    ac = new A(); master = ac.createGain(); master.connect(ac.destination);
    return true;
  }
  async function load(f) {
    let ogg = true; try { ogg = !!new Audio().canPlayType('audio/ogg; codecs=opus'); } catch (e) { /* mp3 then */ }
    for (const e of ogg ? ['.ogg', '.mp3'] : ['.mp3', '.ogg']) {
      try { const r = await fetch('audio/vox/cine/' + f + e); if (r.ok) return await ac.decodeAudioData(await r.arrayBuffer()); } catch (err) { /* the other one */ }
    }
    return null;
  }
  function voices(id) {                              // the level's three lines, fetched together
    const run = ++C.run; C.voice = [null, null, null]; C.ready = true;
    if (!vol() || !audio()) return;
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    C.ready = false;
    Promise.all([1, 2, 3].map(n => load('cine-' + id + '-' + n))).then(v => { if (run === C.run && !C.ready) { C.voice = v; C.ready = true; } });
  }
  function say(b) {
    hush(); if (!b || !vol() || ac.state !== 'running') return;   // a browser that keeps the sound asleep: the caption alone
    master.gain.value = vol();
    src = ac.createBufferSource(); src.buffer = b; src.connect(master); src.start();
  }
  function hush() { try { if (src) src.stop(); } catch (e) { /* ended */ } src = null; }

  const lerp = (a, b, k) => a + (b - a) * k, mix = (p, q, k) => ({ x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k) });
  const ease = k => k * k * (3 - 2 * k);
  function foe() {                                   // what the level is about: the first enemy, else a gun, else the goal zone
    const e = (typeof ENEMY !== 'undefined' ? ENEMY : []).find(u => u.men && u.men.some(m => m.alive));
    if (e) return { x: e.cx, y: e.cy };
    const g = typeof GUNS !== 'undefined' && GUNS[0]; if (g) return { x: g.x, y: g.y };
    const z = level && level.zone; if (z) return { x: (z.x0 + z.x1) / 2, y: (z.y0 + z.y1) / 2 };
    return { x: level.w / 2, y: level.h / 2 };
  }
  // The low pass must not go through a house (owner, 22 December 2026: at Wervicq one hid the whole picture). Before
  // the cinematic starts, the pass is tried as drawn, then turned about the enemy, mirrored and drawn closer, and the
  // one least changed whose camera stays out of the walls and sees the enemy all the way is kept.
  const PASS = { r0: Math.hypot(18, 12), a0: Math.atan2(12, 18), r1: Math.hypot(13, 6), a1: Math.atan2(6, 13) };
  const passAt = (f, base, p, k) => {
    const r = lerp(PASS.r0, PASS.r1, k) * p.s, a = base + p.d + p.m * lerp(PASS.a0, PASS.a1, k);
    return { x: f.x + Math.cos(a) * r, y: f.y + Math.sin(a) * r };
  };
  function cuts(p, q, b, m) {                        // the segment p-q crosses the box b widened by m
    let t0 = 0, t1 = 1;
    for (const [o, d, lo, hi] of [[p.x, q.x - p.x, b.x0 - m, b.x1 + m], [p.y, q.y - p.y, b.y0 - m, b.y1 + m]]) {
      if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return false; continue; }
      const a = (lo - o) / d, c = (hi - o) / d;
      t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c));
      if (t0 > t1) return false;
    }
    return true;
  }
  function houses() {                                // the map's buildings: a level need not declare its walls (level 3)
    const out = [];
    for (const it of (level.scene && level.scene.items) || []) {
      const b = it._k === 'building' && it._a && it._a[0]; if (!b || b.kind === 'tent') continue;
      if (b.poly) { const xs = b.poly.map(p => p[0]), ys = b.poly.map(p => p[1]); out.push({ x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }); continue; }
      const w = (b.w || 8) / 2, h = (b.h || 5) / 2, c = Math.abs(Math.cos(b.rot || 0)), n = Math.abs(Math.sin(b.rot || 0)), X = w * c + h * n, Y = w * n + h * c;
      out.push({ x0: b.x - X, x1: b.x + X, y0: b.y - Y, y1: b.y + Y });
    }
    return out;
  }
  function choosePass(f, base) {
    const W = (level.walls || []).concat(houses()), T = (level.cover || []).filter(t => !t.hedge).concat(((level.scene && level.scene.items) || []).filter(i => i._k === 'tree' && i._a).map(i => ({ x: i._a[0], y: i._a[1] }))), e = (typeof ENEMY !== 'undefined' ? ENEMY : []).find(u => u.men && u.men.some(m => m.alive));
    const men = e ? e.men.filter(m => m.alive) : [], see = men.length ? [f, men[0], men[men.length - 1]] : [f];
    let best = null, bc = Infinity;
    for (const s of [1, 0.8, 0.62]) for (const m of [1, -1]) for (let i = -11; i <= 12; i++) {
      const p = { s, m, d: i * Math.PI / 12 };
      let c = Math.abs(p.d) + (m < 0 ? 0.1 : 0) + (1 - s) * 1.5;
      for (let j = 0; j <= 6 && c < bc; j++) {
        const o = passAt(f, base, p, j / 6);
        if (W.some(b => cuts(o, o, b, 2))) c += 40;                                   // in a house, or under its eaves
        for (const q of see) {
          if (W.some(b => cuts(o, q, b, 0.4))) c += 10;                               // a house between
          if (T.some(t => cuts(o, q, { x0: t.x, x1: t.x, y0: t.y, y1: t.y }, 1.5))) c += 3;   // a tree
        }
        if (T.some(t => Math.hypot(t.x - o.x, t.y - o.y) < 4)) c += 3;                 // in a tree's crown
      }
      if (c < bc) { bc = c; best = p; }
    }
    return best;
  }
  function aim() {
    const u = unitCentre(), f = C.foe, W = level.w, H = level.h, mc = { x: W / 2, y: H / 2 };
    const dl = Math.hypot(f.x - u.x, f.y - u.y), dir = dl > 1 ? { x: (f.x - u.x) / dl, y: (f.y - u.y) / dl } : { x: 1, y: 0 };
    const s = C.shot, k = ease(Math.min(1, C.t / C.len));
    let pos, h, at, ah, fov;
    if (s === 0) {                                   // the whole field from high up, turning slowly
      const R = Math.max(40, 0.55 * Math.max(W, H)), a = Math.atan2(-dir.y, -dir.x) + lerp(-0.5, -0.1, k);
      pos = { x: mc.x + Math.cos(a) * R, y: mc.y + Math.sin(a) * R }; h = R * lerp(0.62, 0.5, k); at = mix(mc, u, 0.25); ah = 0; fov = 46;
    } else if (s === 1) {                            // a low pass towards the enemy
      const base = Math.atan2(dir.y, dir.x);
      C.pass = C.pass || choosePass(f, base);
      pos = passAt(f, base, C.pass, k); h = lerp(6, 3.5, k); at = f; ah = 1.2; fov = 40;
    } else {                                         // behind our men, over their shoulders, looking the way they face
      const m0 = co.members[0], hd = m0 ? m0.h : Math.atan2(dir.y, dir.x), fx = Math.cos(hd), fy = Math.sin(hd), d = lerp(15, 9, k), o = lerp(4, 2, k);
      pos = { x: u.x - fx * d - fy * o, y: u.y - fy * d + fx * o }; h = lerp(5, 2.6, k); at = { x: u.x + fx * 18, y: u.y + fy * 18 }; ah = 1.2; fov = 42;
    }
    C.cam = { px: pos.x, pz: pos.y, ph: h, ax: at.x, az: at.y, ah, fov };
  }
  function setShot(i) {
    const S = window.CAMP_STORY[C.id], b = C.voice[i];
    C.shot = i; C.t = 0; C.said = false; C.len = b ? Math.max(SHOT, LEAD + b.duration + TAIL) : SHOT;
    capEl.textContent = tr(S.cine[i] || ''); dots.forEach((d, j) => d.classList.toggle('on', j === i));
  }
  function frame(now) {
    if (!C.on) return;
    const real = Math.max(0, (now - C.last) / 1000), dt = Math.min(0.05, real); C.last = now;   // the first frame's time can be earlier than play()'s
    if (C.hold >= 0) {                               // dark until the voice is there
      C.hold += Math.min(0.25, real);                // a long frame while the level is built is not the voice's fault
      if (C.ready || C.hold > HOLD) { C.ready = true; C.hold = -1; setShot(0); }
    } else {
      C.t += dt;
      if (C.t >= C.len) { if (C.shot >= 2) { finish(); return; } setShot(C.shot + 1); }
      if (!C.said && C.t >= LEAD) { C.said = true; say(C.voice[C.shot]); }
    }
    // fade in at the start of each shot, out at the end of the last
    const s = C.shot, fin = Math.max(0, 1 - C.t / FADE), fout = s === 2 ? Math.max(0, (C.t - (C.len - FADE)) / FADE) : 0;
    fadeEl.style.opacity = Math.max(fin * (s === 0 ? 1 : 0.85), fout);
    capEl.style.opacity = C.t < 0.35 || C.t > C.len - 0.35 ? 0 : 1;
    aim();
    C.raf = requestAnimationFrame(frame);
  }
  function play(id) {
    const S = window.CAMP_STORY && window.CAMP_STORY[id];
    if (!S || !S.cine || !level || typeof unitCentre !== 'function') return;
    const st0 = level.tutorial && level.tutorial.steps && level.tutorial.steps[0];
    el.querySelector('.head small').textContent = tr(st0 && st0.tag ? st0.tag : '');
    el.querySelector('.head b').textContent = tr(st0 && st0.title ? st0.title : '');
    Object.assign(C, { on: true, id, lastId: id, t: 0, shot: 0, len: SHOT, hold: 0, said: false, last: performance.now(), foe: foe(), pass: null });
    capEl.textContent = ''; capEl.style.opacity = 0; fadeEl.style.opacity = 1; dots.forEach(d => d.classList.remove('on'));
    voices(id);
    aim(); document.body.classList.add('ctx');
    cancelAnimationFrame(C.raf); C.raf = requestAnimationFrame(frame);
  }
  function finish() {
    if (!C.on) return;
    C.on = false; C.cam = null; C.run++; hush(); cancelAnimationFrame(C.raf);
    document.body.classList.remove('ctx');
  }
  C.play = play; C.finish = finish;
  addEventListener('keydown', e => {
    if (!C.on) return;
    if (e.key === ' ' || e.key === 'Escape' || e.key === 'Enter') finish();
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);

  // Played when a campaign level is opened, not when the same level is restarted.
  const _start = startLevel;
  startLevel = function (i) {
    finish();
    const again = i === C.lastId && screen === 'game';
    const r = _start.apply(this, arguments);
    if (typeof i === 'string' && !again) { C.lastId = null; play(i); }
    return r;
  };
  const _show = showScreen;
  showScreen = function (name) { if (name !== 'game') { finish(); C.lastId = null; } return _show.apply(this, arguments); };
})();
