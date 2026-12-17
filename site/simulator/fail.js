// 9e Simulator · web3d prototype: what the player sees when something goes wrong (owner, 16 December 2026, before the
// public beta). Loaded as the first script of the page, so that it catches errors from the start.
// - GAME_FAIL.show('no3d' | 'load', error): a full-screen message when the 3D view cannot start (boot3d.js): the browser
//   has neither WebGPU nor WebGL2, or three.js could not be downloaded. The game needs the 3D view, so the message stays.
// - An error while playing (an uncaught exception or a rejected promise from the game's own scripts): a small notice at
//   the top, once per page, with Recarregar and Copiar detalls (the version, the browser, the 3D backend, the message and
//   the stack, for the player to send us). Nothing is sent anywhere. Errors from browser extensions, other sites and
//   the browser's own «Script error.» are ignored.
// The texts are here in Catalan and English: they must work before the translations (i18n/en.json) have loaded, and
// «data-noi18n» keeps the page's translator from rewriting them.
(function () {
  'use strict';
  const ca = (() => { try { return /[?&]lang=ca\b/.test(location.search) || /ca/.test(localStorage.getItem('9eLang') || ''); } catch (e) { return false; } })();
  const T = ca ? {
    no3d: 'El teu navegador no pot mostrar el joc en 3D',
    no3dTxt: 'El joc necessita WebGPU o WebGL 2. Prova-ho amb la versió més recent de Chrome, Edge, Firefox o Safari en un ordinador, comprova que l\'acceleració per maquinari estigui activada a la configuració del navegador i actualitza els controladors de la targeta gràfica.',
    load: 'No s\'ha pogut carregar el joc',
    loadTxt: 'No s\'ha pogut baixar la biblioteca gràfica. Comprova la connexió a Internet i torna-ho a provar; si fas servir un bloquejador de contingut, deixa passar cdn.jsdelivr.net.',
    crash: 'Alguna cosa ha fallat. Si el joc no respon, torna\'l a carregar. No perdràs el progrés desat.',
    reload: 'Recarregar', copy: 'Copiar detalls', copied: 'Copiat', close: 'Tancar'
  } : {
    no3d: 'Your browser can\'t show the game in 3D',
    no3dTxt: 'The game needs WebGPU or WebGL 2. Try the latest Chrome, Edge, Firefox or Safari on a computer, check that hardware acceleration is turned on in the browser\'s settings, and update your graphics card\'s drivers.',
    load: 'The game couldn\'t load',
    loadTxt: 'The graphics library couldn\'t be downloaded. Check your Internet connection and try again; if you use a content blocker, allow cdn.jsdelivr.net.',
    crash: 'Something went wrong. If the game stops responding, reload the page. Your saved progress won\'t be lost.',
    reload: 'Reload', copy: 'Copy details', copied: 'Copied', close: 'Close'
  };
  // in the glass of the order bar, as every other window (owner, 16 December 2026); the glass's tokens come from ui.js, which
  // may never load here, so both themes' colours are written in (the theme is set in the page's head)
  const css = `
  #gfail,#gcrash{--bf:rgba(14,19,32,.78);--be:rgba(227,193,114,.55);--bt:#f4f1e8;--btm:#a9b0bf;--ba:#e3c172;--bi:#1b2030;--bc:rgba(255,255,255,.07);--bce:rgba(255,255,255,.15);--bch:rgba(227,193,114,.20);
    font-family:"Barlow Semi Condensed","Avenir Next Condensed","Arial Narrow",sans-serif;color:var(--bt)}
  :root[data-theme="light"] #gfail,:root[data-theme="light"] #gcrash{--bf:rgba(251,250,246,.86);--be:rgba(31,58,120,.38);--bt:#1b2233;--btm:#5a6275;--ba:#1f3a78;--bi:#fff;--bc:rgba(255,255,255,.72);--bce:rgba(27,34,51,.16);--bch:rgba(31,58,120,.12)}
  #gfail{position:fixed;inset:0;z-index:400;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 35%,#1c2333,#0c0f16 70%)}
  :root[data-theme="light"] #gfail{background:radial-gradient(ellipse at 50% 35%,#f4f2ea,#dcd8cb 75%)}
  #gfail .w{width:min(520px,90vw);box-sizing:border-box;padding:24px 28px 20px;font-size:17px;font-weight:500;line-height:1.5;background:var(--bf);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);
    border:1px solid var(--be);border-radius:14px;box-shadow:0 8px 28px rgba(0,0,0,.32)}
  #gfail h2{font:italic 600 2rem "Cormorant Garamond","Hoefler Text",Georgia,serif;color:var(--ba);margin:0 0 .6rem}
  #gfail p{margin:0 0 1.1rem}
  #gcrash{position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:400;width:min(560px,calc(100vw - 24px));box-sizing:border-box;display:flex;align-items:center;gap:10px;
    padding:10px 14px;background:var(--bf);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border:1px solid var(--be);border-radius:12px;
    box-shadow:0 8px 28px rgba(0,0,0,.32);font-size:15px;font-weight:500;line-height:1.4}
  #gcrash p{margin:0;flex:1}
  #gfail button,#gcrash button{flex:none;border:1px solid var(--bce);border-radius:8px;padding:5px 12px;font-family:inherit;font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;cursor:pointer;background:var(--bc);color:var(--bt);margin-right:6px}
  #gfail button:hover,#gcrash button:hover{background:var(--bch);border-color:var(--ba)}
  #gfail button.main,#gcrash button.main{background:var(--ba);color:var(--bi);border-color:var(--ba)}
  #gcrash .x{border:0;background:none;padding:2px 6px;font-size:16px;color:var(--btm);margin:0}`;
  let styled = false;
  const style = () => { if (styled) return; styled = true; const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); };
  const el = (tag, txt, cls) => { const n = document.createElement(tag); if (txt) n.textContent = txt; if (cls) n.className = cls; return n; };
  const btn = (txt, cls, fn) => { const b = el('button', txt, cls); b.type = 'button'; b.onclick = fn; return b; };
  const when = f => document.body ? f() : addEventListener('DOMContentLoaded', f, { once: true });

  const details = err => ['9e Simulator ' + (window.GAME_VERSION || (typeof GAME_VERSION === 'string' ? GAME_VERSION : '?')),
    'Backend: ' + (window.V3D_BACKEND || 'none'), 'Page: ' + location.pathname + location.hash, 'Browser: ' + navigator.userAgent,
    'Error: ' + (err && (err.stack || err.message) || String(err))].join('\n');
  const copyBtn = err => { const b = btn(T.copy, '', () => { const t = details(err); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { b.textContent = T.copied; }, () => { console.info(t); }); }); return b; };

  function show(kind, err) {
    console.error('web3d: ' + kind, err);
    when(() => {
      style();
      const old = document.getElementById('gfail'); if (old) old.remove();
      const box = el('div'); box.id = 'gfail'; box.setAttribute('role', 'alertdialog'); box.dataset.noi18n = '1';
      const w = el('div', '', 'w');
      w.append(el('h2', kind === 'load' ? T.load : T.no3d), el('p', kind === 'load' ? T.loadTxt : T.no3dTxt), btn(T.reload, 'main', () => location.reload()), copyBtn(err));
      box.appendChild(w); document.body.appendChild(box);
    });
  }

  // Errors while playing: only the game's own scripts (this origin), once per page.
  let shown = false;
  const ours = (file, err) => {
    const f = file || (err && err.stack) || '';
    return f.indexOf(location.origin) >= 0 && !/extension:\/\//.test(f);
  };
  function crash(err) {
    if (shown || document.getElementById('gfail')) return; shown = true;
    when(() => {
      style();
      const n = el('div'); n.id = 'gcrash'; n.setAttribute('role', 'alert'); n.dataset.noi18n = '1';
      n.append(el('p', T.crash), btn(T.reload, 'main', () => location.reload()), copyBtn(err), btn('✕', 'x', () => n.remove()));
      n.lastChild.title = T.close; n.lastChild.setAttribute('aria-label', T.close);
      document.body.appendChild(n);
    });
  }
  addEventListener('error', e => {
    if (!e || !e.message || e.message === 'Script error.' || /ResizeObserver loop/.test(e.message)) return;
    if (e.target && e.target !== window) return;                       // a failed <img>/<script> load, not an exception
    if (!ours(e.filename, e.error)) return;
    crash(e.error || e.message);
  });
  addEventListener('unhandledrejection', e => {
    const r = e && e.reason;
    if (!(r instanceof Error) || !ours('', r) || r.name === 'AbortError') return;
    crash(r);
  });
  window.GAME_FAIL = { show, crash, details };
})();
