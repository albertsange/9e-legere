// 9e Simulator · web3d prototype: the benchmark (view only, 2 December 2026).
// «#bench» in the address opens the last lesson behind its opening dialog (the simulation waits there, so nothing of the
// game moves or changes), adds twelve copies of its first Austrian regiment and of its allied company round the map
// (about 320 men in all, drawn by the ordinary figure code), fires volleys of smoke (FX 'shot', silent) and flies the
// camera round a fixed path of 24 seconds. An overlay shows the frame rate, the frame time and the draw calls; at the
// end it shows the average and the 1 % low (the frame rate of the slowest 1 % of frames) and keeps them in
// window.V3D_BENCH_RESULT. «#bench=baixa» (mitjana, alta, hd) applies that quality preset first, «,dof» after it
// turns the flight into a cinematic (so the depth of field is drawn) and «?webgl» forces the WebGL2 backend;
// «?terrain=off» (flat, relief) overrides the preset's ground textures. Reload the page to leave it.
// No level is changed.
(() => {
  'use strict';
  const m = /#bench(?:=(\w+))?(,dof)?/.exec(location.hash);
  if (!m || !window.V3D_VIEW) return;
  const PRESETS = {
    baixa: { men: 'model', res: 'normal', dynres: false, shadows: 'off', outline: false, air: true, grass: false, stones: false, birds: false, wind: false, water: false, sky: false, reflect: false, terrain: 'off', trees: 'simple', treeLod: 'near', flora: 'plain', ao: false, bloom: false, grade: false, dof: false },
    mitjana: { men: 'model', res: 'normal', dynres: false, shadows: 'simple', outline: 'soft', air: true, grass: false, stones: true, birds: true, wind: false, water: true, sky: true, reflect: true, terrain: 'flat', trees: 'rich', treeLod: 'near', flora: 'plain', ao: 'low', bloom: true, grade: true, dof: false },
    alta: { men: 'model', res: 'normal', dynres: false, shadows: 'csm', outline: 'soft', air: true, grass: true, stones: true, birds: true, wind: true, water: true, sky: true, reflect: true, terrain: 'relief', trees: 'rich', treeLod: 'far', flora: 'rich', ao: true, bloom: true, grade: true, dof: true },
    hd: { men: 'model', res: 'high', dynres: false, shadows: 'csm', outline: 'soft', air: true, grass: true, stones: true, birds: true, wind: true, water: true, sky: true, reflect: true, terrain: 'relief', trees: 'rich', treeLod: 'far', flora: 'rich', ao: true, bloom: true, grade: true, dof: true } };
  // The presets are measured without dynamic resolution, so that the numbers compare like with like.
  const preset = (m[1] || '').toLowerCase(), V = window.V3D_VIEW, R3 = V.R3, DUR = 24000, WARM = 2500;

  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:12px;top:12px;z-index:99999;font:12px/1.45 ui-monospace,Menlo,monospace;color:#fff;background:rgba(10,14,22,.78);padding:8px 11px;border-radius:6px;white-space:pre;pointer-events:none';
  const css = document.createElement('style');
  css.textContent = 'body.bench > *:not(#c3d):not(.benchbox):not(script):not(style){visibility:hidden !important}';
  box.className = 'benchbox';

  function start() {
    window.V3D_BENCH = true;                                                   // no automatic quality while measuring
    if (preset && PRESETS[preset]) V3D_GFX.setAll(Object.assign({}, V3D_GFX.all(), PRESETS[preset]));
    const tq = /[?&]terrain=(relief|flat|off)\b/.exec(location.search);                 // «?terrain=off» measures a preset without the ground's textures
    if (tq) V3D_GFX.set('terrain', tq[1]);
    startLevel(LEVELS.length - 1);
    setTimeout(populate, 1500);
  }
  function populate() {
    // copies of the first enemy regiment and of the allied company, moved as whole blocks (positions only)
    const shift = (u, dx, dy, n) => Object.assign(Object.create(Object.getPrototypeOf(u)), u, {
      name: u.name + ' (bench ' + n + ')', cx: (u.cx || 0) + dx, cy: (u.cy || 0) + dy,
      men: u.men.map(q => Object.assign({}, q, { x: q.x + dx, y: q.y + dy })) });
    const c0 = co.members.reduce((a, q) => [a[0] + q.x / co.members.length, a[1] + q.y / co.members.length], [0, 0]);
    const src = [ENEMY[0], ALLY[0]].filter(u => u && u.men && u.men.length);
    let n = 0;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
      const u = src[n % src.length], uc = u.men.reduce((a, q) => [a[0] + q.x / u.men.length, a[1] + q.y / u.men.length], [0, 0]);
      const tx = c0[0] - 45 + i * 30, ty = c0[1] - 30 + j * 30;
      (u === ENEMY[0] ? ENEMY : ALLY).push(shift(u, tx - uc[0], ty - uc[1], ++n));
    }
    const men = co.members.length + [...ENEMY, ...ALLY].reduce((a, u) => a + (u.men ? u.men.length : 0), 0);
    document.head.appendChild(css); document.body.classList.add('bench'); document.body.appendChild(box);
    run(c0, men);
  }
  function run(c0, men) {
    const units = [...ENEMY, ...ALLY].filter(u => u.men);
    const cam = { fov: 32, px: 0, pz: 0, ph: 30, ax: c0[0], az: c0[1], ah: 1 };
    window.V3D_BENCH = { on: true, cam, dof: !!m[2] };            // «#bench=alta,dof»: the flight counts as a cinematic (depth of field)
    const t0 = performance.now(), frames = [], calls = [];
    let last = t0, shots = 0; const puffs = new Set();
    R3.info.autoReset = false;
    function tick(now) {
      const t = now - t0, dt = now - last; last = now;
      if (t > WARM) { frames.push(dt); calls.push(R3.info.render.drawCalls); }
      const info = { calls: R3.info.render.drawCalls, tris: R3.info.render.triangles };
      // the path: one turn round the centre, coming down from 60 m to 14 m and closing in from 90 m to 40 m
      const u = Math.min(1, t / DUR), a = 0.6 + u * Math.PI * 2, r = 90 - 50 * u;
      cam.px = c0[0] + Math.cos(a) * r; cam.pz = c0[1] + Math.sin(a) * r; cam.ph = 60 - 46 * u;
      cam.ax = c0[0] + Math.cos(a * 2) * 12; cam.az = c0[1] + Math.sin(a * 2) * 8; cam.ah = 1;
      // a volley every 0.3 s: ten puffs of four, as the web game makes them (updateFX), which the bench itself moves
      // and ages, since the simulation waits behind the dialog
      const T = TUNE.mosquet, ds = Math.min(0.1, dt / 1000);
      if (t / 300 > shots) {
        shots++;
        const g = units[shots % units.length];
        for (let k = 0; k < 10; k++) { const q = g.men[Math.floor(Math.random() * g.men.length)];
          for (let j = 0; j < 4; j++) { const sp = 1.5 + Math.random() * 2.5, da = (Math.random() - 0.5) * 0.5, f = { k: 'smoke', x: q.x + 1.25, y: q.y, vx: Math.cos(da) * sp, vy: Math.sin(da) * sp, r0: 0.25 + Math.random() * 0.2, t: 0, life: T.fum * (0.7 + Math.random() * 0.6) };
            FX.push(f); puffs.add(f); } }
      }
      for (const f of puffs) {
        f.t += ds; const drag = Math.exp(-1.6 * ds); f.vx *= drag; f.vy *= drag; f.x += (f.vx + T.vent[0]) * ds; f.y += (f.vy + T.vent[1]) * ds;
        if (f.t > f.life) { puffs.delete(f); const i = FX.indexOf(f); if (i >= 0) FX.splice(i, 1); }
      }
      R3.info.reset();                                             // the counts below cover every pass of the next frame
      const rec = frames.slice(-30), ms = rec.reduce((a, b) => a + b, 0) / Math.max(1, rec.length);
      box.textContent = 'Benchmark · ' + window.V3D_BACKEND + ' · ' + (preset || 'current settings') + '\n' + men + ' men · pixel ratio ' + R3.getPixelRatio().toFixed(2) + '\n' +
        (t < WARM ? 'warming up…' : (1000 / ms).toFixed(1) + ' fps · ' + ms.toFixed(1) + ' ms') + '\ndraw calls ' + info.calls + ' · triangles ' + info.tris + '\n' +
        Math.min(100, Math.round(u * 100)) + ' %';
      if (t < DUR + WARM) requestAnimationFrame(tick); else finish();
    }
    function finish() {
      window.V3D_BENCH.on = false; R3.info.autoReset = true;
      const n = frames.length, sum = frames.reduce((a, b) => a + b, 0), sorted = frames.slice().sort((a, b) => b - a), low = sorted.slice(0, Math.max(1, Math.round(n / 100)));
      const res = { backend: window.V3D_BACKEND, preset: preset || 'current', settings: V3D_GFX.all(), men, frames: n, avgFps: +(1000 * n / sum).toFixed(1),
        low1Fps: +(1000 * low.length / low.reduce((a, b) => a + b, 0)).toFixed(1), avgMs: +(sum / n).toFixed(2), worstMs: +sorted[0].toFixed(1),
        drawCalls: Math.round(calls.reduce((a, b) => a + b, 0) / calls.length), size: R3.domElement.width + '×' + R3.domElement.height, ua: navigator.userAgent };
      window.V3D_BENCH_RESULT = res;
      console.info('web3d bench', JSON.stringify(res));
      box.textContent = 'Benchmark · ' + res.backend + ' · ' + res.preset + ' · ' + res.size + '\n' + men + ' men, ' + n + ' frames\naverage ' + res.avgFps + ' fps (' + res.avgMs + ' ms)\n1 % low ' + res.low1Fps +
        ' fps · worst frame ' + res.worstMs + ' ms\ndraw calls ' + res.drawCalls + '\nreload the page to leave';
    }
    requestAnimationFrame(tick);
  }
  setTimeout(start, 1200);
})();
