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
    no3dTxt: 'El joc necessita WebGPU o WebGL 2. Prova-ho amb la versió més recent de Chrome, Edge, Firefox o Safari en un ordinador, comprova que l’acceleració per maquinari estigui activada a la configuració del navegador i actualitza els controladors de la targeta gràfica.',
    load: 'No s’ha pogut carregar el joc',
    loadTxt: 'No s’ha pogut baixar la biblioteca gràfica. Comprova la connexió a Internet i torna-ho a provar; si fas servir un bloquejador de contingut, deixa passar cdn.jsdelivr.net.',
    crash: 'Alguna cosa ha fallat. Si el joc no respon, torna’l a carregar: el progrés desat es manté.',
    reload: 'Recarregar', copy: 'Copiar detalls', copied: 'Copiat', close: 'Tancar'
  } : {
    no3d: 'Your browser cannot show the game in 3D',
    no3dTxt: 'The game needs WebGPU or WebGL 2. Try the latest Chrome, Edge, Firefox or Safari on a computer, check that hardware acceleration is turned on in the browser’s settings, and update your graphics card’s drivers.',
    load: 'The game could not load',
    loadTxt: 'The graphics library could not be downloaded. Check your Internet connection and try again; if you use a content blocker, allow cdn.jsdelivr.net.',
    crash: 'Something went wrong. If the game stops responding, reload it: your saved progress is kept.',
    reload: 'Reload', copy: 'Copy details', copied: 'Copied', close: 'Close'
  };
  const css = `
  #gfail{position:fixed;inset:0;z-index:400;display:flex;align-items:center;justify-content:center;background:var(--paper,#f5f3ee);color:var(--ink,#1d2433)}
  #gfail .w{width:min(520px,90vw);font:17px/1.5 var(--body,Georgia,serif)}
  #gfail h2{font:400 1.9rem var(--display,Georgia,serif);color:var(--bleu,#24356b);margin:0 0 .6rem}
  #gfail p{margin:0 0 1.1rem}
  #gcrash{position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:400;width:min(560px,calc(100vw - 24px));box-sizing:border-box;display:flex;align-items:center;gap:10px;
    padding:10px 14px;background:var(--sheet,#fff);color:var(--ink,#1d2433);border:1px solid var(--line,#ccc);border-left:4px solid #b03a2e;border-radius:6px;
    box-shadow:0 10px 30px -10px rgba(20,30,60,.5);font:15px/1.4 var(--body,Georgia,serif)}
  #gcrash p{margin:0;flex:1}
  #gfail button,#gcrash button{flex:none;border:1px solid var(--bleu,#24356b);border-radius:3px;padding:5px 12px;font:600 13px var(--label,sans-serif);cursor:pointer;background:var(--sheet,#fff);color:var(--bleu,#24356b);margin-right:6px}
  #gfail button.main,#gcrash button.main{background:var(--bleu,#24356b);color:var(--on-bleu,#fff)}
  #gcrash .x{border:0;padding:2px 6px;font-size:16px;color:var(--muted,#777);margin:0}`;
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
