// 9e Simulator · web3d prototype: the performance meter (owner, 19 December 2026: «el joc és injugable, se'm penja a mi
// amb un MacBook Pro i en qualitat mitja»).
//
// A small glass panel at the bottom left that the player turns on in Configuració → Gràfics → Mesurador (or with «?perf»
// in the address). It shows the frames a second, the longest frame of the last ten seconds and how many hitches (frames
// over 100 ms) and freezes (over 1 s) there have been. Each hitch is noted with what the game was doing at that moment
// (the screen, the walk or level, the quality, the streamed builders' time, whether a card, a dialogue or Biberon was
// on), and «Copiar l'informe» copies the whole log as text, for the owner to send. View only: it changes nothing in the
// game, and while it is off it records nothing.
// window.PERFMETER = { on(), set(bool), report() }.
(() => {
  'use strict';
  const KEY = 'web3d.perfmeter';
  const tr = s => (typeof i18nTr === 'function' ? i18nTr(s) : s);
  let on = /[?&]perf\b/.test(location.search) || localStorage.getItem(KEY) === '1';
  const LOG = [], MAX = 60;
  const W = { n: 0, t0: 0, worst: [], hitch: 0, freeze: 0, last: 0, since: performance.now() };
  let el = null, raf = 0;

  function context() {
    const L = typeof level !== 'undefined' ? level : null, G = window.V3D_GFX, P = window.V3D_PERF;
    const pre = G && G.PRESETS ? (G.PRESETS.find(([, o]) => Object.keys(o).every(k => k === 'dynres' || k === 'autoq' || G.get(k) === o[k])) || ['custom'])[0] : '';
    let st = null; try { const s = P && P.stream.stats(); if (s) st = Object.entries(s.per || {}).filter(([, v]) => v.peak > 8).map(([k, v]) => k + ' ' + v.peak.toFixed(0) + 'ms').join(', '); } catch (e) { /* none */ }
    const busy = [];
    if (window.DLG && DLG.on && DLG.on()) busy.push('dialogue');
    if (window.PODCAST && PODCAST.speaking && PODCAST.speaking()) busy.push('biberon');
    if (document.querySelector('#wCard.show, #dCard.show, #chap3.show')) busy.push('card');
    if (document.getElementById('wLoad') && getComputedStyle(document.getElementById('wLoad')).display !== 'none') busy.push('loading');
    return { screen: typeof screen === 'string' ? screen : '', walk: L && (L.walk || L.id || L.title) || '', preset: pre, pr: window.V3D_VIEW && V3D_VIEW.R3 ? +V3D_VIEW.R3.getPixelRatio().toFixed(2) : null, stream: st || '', busy: busy.join(',') };
  }

  function tick(now) {
    raf = requestAnimationFrame(tick);
    const dt = W.last ? now - W.last : 16.7; W.last = now;
    if (document.hidden) return;
    W.n++; W.worst.push([now, dt]); while (W.worst.length && now - W.worst[0][0] > 10000) W.worst.shift();
    if (dt > 100) {
      if (dt > 1000) W.freeze++; else W.hitch++;
      LOG.push(Object.assign({ at: Math.round((now - W.since) / 1000) + ' s', ms: Math.round(dt) }, context()));
      if (LOG.length > MAX) LOG.shift();
    }
    if (!W.t0) W.t0 = now;
    if (now - W.t0 >= 500) { draw(W.n * 1000 / (now - W.t0)); W.t0 = now; W.n = 0; }
  }

  function draw(fps) {
    if (!el) return;
    const worst = W.worst.reduce((m, [, d]) => Math.max(m, d), 0);
    el.querySelector('.f').textContent = fps.toFixed(0) + ' fps';
    el.querySelector('.w').textContent = tr('pitjor') + ' ' + worst.toFixed(0) + ' ms';
    el.querySelector('.h').textContent = W.hitch + ' ' + tr('estrebades') + ' · ' + W.freeze + ' ' + tr('aturades');
    el.classList.toggle('bad', fps < 30 || worst > 100);
  }

  function report() {
    const G = window.V3D_GFX, c = context();
    const head = ['9e Simulator ' + (typeof GAME_VERSION !== 'undefined' ? GAME_VERSION : ''), navigator.userAgent, 'backend ' + (window.V3D_BACKEND || '?') + ' · ' + (G && G.auto && G.auto() && G.auto().gpu || ''),
      'screen ' + window.screen.width + 'x' + window.screen.height + ' @' + (window.devicePixelRatio || 1) + ' · window ' + innerWidth + 'x' + innerHeight + ' · pixel ratio ' + c.pr,
      'quality ' + c.preset + ' · ' + JSON.stringify(G ? G.all() : {}),
      'hitches ' + W.hitch + ' · freezes ' + W.freeze + ' · over ' + Math.round((performance.now() - W.since) / 1000) + ' s'];
    return head.join('\n') + '\n\n' + LOG.map(e => [e.at, e.ms + ' ms', e.screen, e.walk, e.busy, e.stream].filter(Boolean).join(' · ')).join('\n');
  }

  function show() {
    if (!el) {
      el = document.createElement('div'); el.id = 'perf3';
      el.innerHTML = '<b class="f">–</b><span class="w"></span><span class="h"></span><button type="button"></button>';
      el.querySelector('button').textContent = tr('Copiar l\'informe');
      el.querySelector('button').onclick = () => {
        const t = report(), b = el.querySelector('button');
        const done = () => { b.textContent = tr('Copiat'); setTimeout(() => { b.textContent = tr('Copiar l\'informe'); }, 2000); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, () => window.prompt('', t)); else window.prompt('', t);
      };
      const css = document.createElement('style');
      css.textContent = '#perf3{position:fixed;right:12px;bottom:4px;z-index:70;display:flex;gap:12px;align-items:center;padding:5px 10px;font:600 12px/1.3 var(--glab,system-ui);color:var(--gt,#eee);pointer-events:auto}' +
        '#perf3 .f{min-width:46px}#perf3.bad .f{color:#e0705f}#perf3 span{opacity:.85}#perf3 button{font:inherit;cursor:pointer;padding:2px 9px;border-radius:7px;background:var(--gc,rgba(255,255,255,.1));border:1px solid var(--gce,rgba(255,255,255,.25));color:inherit}';
      document.head.appendChild(css);
    }
    document.body.appendChild(el);
  }

  function set(v) {
    on = !!v; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) { /* private window */ }
    if (on) { show(); W.last = 0; W.t0 = 0; if (!raf) raf = requestAnimationFrame(tick); }
    else { if (raf) cancelAnimationFrame(raf); raf = 0; if (el) el.remove(); }
  }
  window.PERFMETER = { on: () => on, set, report };
  if (on) set(true);
})();
