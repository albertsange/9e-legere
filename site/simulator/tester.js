// 9e Simulator · web3d prototype: the testers' tools (owner, 17 December 2026: "I do not want to touch SQL; I made a test
// account, prova@prova.com; there should be the option to report bugs and to reset any level").
//
// Who is a tester: a player signed in with an account whose e-mail starts with «prova» (prova@prova.com), and a local
// copy of the game (DEV_HOST). Other players see none of this.
// - Configuració → Compte → «Proves»: start the whole game from zero (the progress of every level, the campaign, the open
//   world, the story and the depot; the voice learnt, the voice templates, the skirmishers' setup and the bug reports are
//   kept), and, for each tutorial level and each mission of chapter I, its state, «Jugar» (opens it even if it is still
//   locked) and «Reiniciar» (forgets that it was won). The save goes to the account at once, so no table needs touching.
// - «Reportar un error»: in the game's side menu and in the Compte tab. The tester writes what happened; the report keeps
//   the context by itself (the version, the level, the screen, the company's place, the browser, the 3D backend and the
//   last errors of the page). Reports are kept in the save key «9eBugs» (account.js sends it to the account with the rest
//   of the save) and listed in the Compte tab, with «Copiar-los tots» to paste them to the developer.
// The rules of the game are untouched; «Jugar» only skips the lock of a level not yet due.
(() => {
  'use strict';
  const BUG_KEY = '9eBugs', BUG_MAX = 200;
  const KEEP = ['9eVeu', '9eVeuTpl', '9eSkCfg', BUG_KEY];                  // kept by «Començar de zero»
  const tr = s => (typeof i18nTr === 'function' ? i18nTr(s) : s);
  const A = () => window.ACCOUNT;
  const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = tr(txt); return e; };
  const g = name => { try { return (0, eval)(name); } catch (e) { return undefined; } };   // the web game's globals (top-level const/let)

  function on() {
    const a = A(), u = a && a.user;
    if (u && /^prova/i.test(u.email || '')) return true;
    return !!window.DEV_HOST;
  }

  // ---------- the last errors of the page (for the reports) ----------
  const ERRS = [];
  const note = s => { ERRS.push(new Date().toISOString().slice(11, 19) + ' ' + String(s).slice(0, 400)); if (ERRS.length > 12) ERRS.shift(); };
  addEventListener('error', e => { if (e && e.message) note(e.message + (e.filename ? ' @ ' + e.filename.split('/').pop() + ':' + e.lineno : '')); });
  addEventListener('unhandledrejection', e => { const r = e && e.reason; note('promise: ' + (r && (r.stack || r.message) || r)); });
  { const ce = console.error; console.error = function (...x) { try { note(x.map(v => v && v.stack ? v.stack : String(v)).join(' ')); } catch (e) {} return ce.apply(this, x); }; }

  // ---------- the reports ----------
  const bugs = () => { try { const v = JSON.parse(localStorage.getItem(BUG_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  const saveBugs = l => { try { localStorage.setItem(BUG_KEY, JSON.stringify(l.slice(-BUG_MAX))); } catch (e) {} };
  function context() {
    const cur = g('curLevel'), lv = g('level'), co = g('co'), LEVELS = g('LEVELS') || [], CB = g('CAMP_BY_ID') || {};
    const L = cur === 'free' ? { n: 'lliure', title: 'Mode lliure' } : typeof cur === 'string' ? CB[cur] : LEVELS[cur];
    const c = {
      version: window.GAME_VERSION || g('GAME_VERSION') || '', at: new Date().toISOString(), screen: g('screen') || '',
      level: L ? (L.n != null ? L.n + '. ' : (L.id ? L.id + ' ' : '')) + (L.title || '') : '', walk: (lv && lv.walk) || '',
      company: (() => { const m = co && co.members ? co.members.filter(x => x && x.alive !== false && isFinite(x.x)) : []; if (!m.length) return '';
        const x = m.reduce((a, v) => a + v.x, 0) / m.length, y = m.reduce((a, v) => a + v.y, 0) / m.length;
        return Math.round(x) + ', ' + Math.round(y) + ' m' + (co.state ? ' (' + co.state + ')' : ''); })(),
      user: (A() && A().user && A().user.email) || '', url: location.href, browser: navigator.userAgent,
      view: innerWidth + '×' + innerHeight + ' @' + (devicePixelRatio || 1), backend: (window.V3D && V3D.backend) || (window.V3D_BACKEND) || '',
      theme: document.documentElement.dataset.theme || '', errors: ERRS.slice()
    };
    return c;
  }
  function asText(b, i) {
    const c = b.ctx || {};
    return '#' + (i + 1) + ' · ' + (b.at || '').replace('T', ' ').slice(0, 16) + '\n' + b.text + '\n' +
      ['version', 'level', 'walk', 'screen', 'company', 'user', 'view', 'backend', 'theme', 'url', 'browser'].filter(k => c[k]).map(k => '  ' + k + ': ' + c[k]).join('\n') +
      (c.errors && c.errors.length ? '\n  errors:\n' + c.errors.map(e => '    ' + e).join('\n') : '');
  }

  // ---------- the report dialog (in the glass: glass.js lists «#bug3 .card») ----------
  const css = `
  #bug3{position:fixed;inset:0;z-index:330;display:none;align-items:center;justify-content:center;font-family:var(--body);color:var(--ink)}
  #bug3.open{display:flex}
  #bug3 .bk{position:absolute;inset:0;background:rgba(6,10,20,.45)}
  #bug3 .card{position:relative;width:min(520px,calc(100vw - 28px));box-sizing:border-box;padding:20px 22px 16px}
  #bug3 h3{font:italic 600 1.7rem var(--display);color:var(--bleu);margin:0 0 6px}
  #bug3 p{margin:0 0 10px;font-size:15px;color:var(--muted)}
  #bug3 textarea{width:100%;box-sizing:border-box;min-height:130px;resize:vertical;border:1px solid var(--line);border-radius:6px;background:var(--paper);color:var(--ink);font:15px/1.4 var(--body);padding:8px 10px}
  #bug3 .ctx{font:12px/1.35 ui-monospace,Menlo,monospace;color:var(--muted);white-space:pre-wrap;max-height:110px;overflow:auto;margin:8px 0 0}
  #bug3 .row{display:flex;justify-content:flex-end;gap:8px;margin-top:12px}
  #bug3 .ok{font-size:15px;color:var(--chasseur);margin:8px 0 0;min-height:1em}
  #side .sb.tst{display:none}
  body.tester3 #side .sb.tst{display:flex}`;
  let root = null, ta = null, ctxEl = null, okEl = null, ctxNow = null;
  function build() {
    if (root) return;
    const st = h('style'); st.textContent = css; document.head.appendChild(st);
    root = h('div'); root.id = 'bug3'; root.setAttribute('role', 'dialog');
    const card = h('div', 'card');
    ta = h('textarea'); ta.placeholder = tr('Què ha passat? Què esperaves que passés? (on eres, què havies fet just abans)');
    ctxEl = h('div', 'ctx'); okEl = h('div', 'ok');
    const cancel = h('button', 'btn-sec', 'Cancel·lar'); cancel.type = 'button'; cancel.onclick = close;
    const send = h('button', 'btn-main', 'Desar l\'informe'); send.type = 'button'; send.onclick = submit;
    const row = h('div', 'row'); row.append(cancel, send);
    card.append(h('h3', '', 'Informar d\'un error'), h('p', '', 'Es desa al teu compte amb el context del joc (versió, nivell, lloc, navegador i errors recents).'), ta, ctxEl, okEl, row);
    const bk = h('div', 'bk'); bk.onclick = close;
    root.append(bk, card); document.body.appendChild(root);
    root.addEventListener('keydown', e => { if (e.key === 'Escape') close(); e.stopPropagation(); });
    root.addEventListener('keyup', e => e.stopPropagation());
  }
  function open() {
    build(); ctxNow = context(); ta.value = ''; okEl.textContent = '';
    ctxEl.textContent = ['version', 'level', 'company', 'screen'].filter(k => ctxNow[k]).map(k => k + ': ' + ctxNow[k]).join(' · ') + (ctxNow.errors.length ? '\n' + ctxNow.errors.length + ' ' + tr('errors recents') : '');
    root.classList.add('open'); setTimeout(() => ta.focus(), 30);
  }
  function close() { if (root) root.classList.remove('open'); }
  function submit() {
    const text = ta.value.trim(); if (!text) { ta.focus(); return; }
    const l = bugs(); l.push({ at: new Date().toISOString(), text, ctx: ctxNow || context() }); saveBugs(l);
    const a = A(); if (a && a.user) a.push().catch(() => {});
    okEl.textContent = tr('Desat ✓'); setTimeout(close, 700); refreshTab();
  }

  // ---------- the side menu's button ----------
  function sideButton() {
    const pn = document.querySelector('#side .pn'); if (!pn || document.getElementById('sideBug')) return;
    const b = h('button', 'sb tst'); b.id = 'sideBug'; b.type = 'button';
    b.append(h('span', '', '✎'), document.createTextNode(tr('Informar d\'un error')));
    b.onclick = open;
    pn.insertBefore(b, pn.querySelector('.sec'));
  }
  function mark() { document.body.classList.toggle('tester3', on()); }

  // ---------- progress ----------
  function fromZero() {
    if (!confirm(tr('Començar de zero? S\'esborra el progrés de tots els nivells, de la campanya, del món i del dipòsit (la veu apresa i els informes d\'error es mantenen).'))) return;
    const a = A(), keys = (a && a.save.keys) || [];
    const ks = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && (keys.includes(k) || k.startsWith('9eWalk_')) && !KEEP.includes(k)) ks.push(k); }
    for (const k of ks) localStorage.removeItem(k);                          // account.js marks the save as changed
    // the first-time marks go too, so the opening film and its reveal play again (owner, 18 December 2026: «li he donat a
    // començar des de 0 i no he vist el vídeo inicial»): they are not save keys, so the loop above left them
    for (const k of ['9e_opening_v1', '9e_reveal_v1']) { try { localStorage.removeItem(k); } catch (e) { /* private window */ } }
    const done = () => location.reload();
    if (a && a.user) a.push().then(done, done); else done();
  }
  function resetLevel(i) {
    const PROG = g('PROG'), L = (g('LEVELS') || [])[i]; if (!PROG || !L) return;
    delete PROG.levels[L.k]; g('progSaveLocal')();
    // the last lesson with its ending: the film of the march out and the guided first day of the open world
    if (i === g('LEVELS').length - 1) { if (window.DEPOT && DEPOT.closingAgain) DEPOT.closingAgain(); if (window.WORLD && WORLD.firstAgain) WORLD.firstAgain(); }
    const a = A(); if (a && a.user) a.push().catch(() => {});
    refreshTab();
  }
  function resetMission(id) {
    const CP = g('CAMP_PROG'); if (!CP) return;
    delete CP[id]; g('campSave')();
    const a = A(); if (a && a.user) a.push().catch(() => {});
    refreshTab();
  }
  function play(i) { if (window.CFG3) CFG3.close(); if (typeof i === 'number' && window.DEPOT && DEPOT.begin) DEPOT.begin(i, true); else g('startLevel')(i, true); }   // a lesson belongs to the depot: its end card goes on with the story

  // ---------- Configuració → Compte → Proves (login.js calls tab() at the end of its tab; config.js refreshes it on open) ----------
  let lastTab = null;
  function refreshTab() { if (lastTab && lastTab.isConnected) { const old = lastTab.querySelector(':scope > .tst3'); if (old) { old.remove(); tab(lastTab); } } }
  function tab(t) {
    lastTab = t; mark();
    if (!on()) return;
    const box = h('div', 'tst3'); t.insertBefore(box, t.querySelector(':scope > .danger'));   // the deletion of the account stays last
    const sec = x => box.append(h('div', 'sec3', x)), p = x => { const e = h('p', '', x); box.append(e); return e; };
    const btn = (x, f, small) => { const b = h('button', 'sec' + (small ? ' sm' : ''), x); b.type = 'button'; b.onclick = f; return b; };   // the glass's keys (login.js: #cfg3 .acc3)
    const row = (...b) => { const d = h('div', 'row'); d.append(...b); box.append(d); return d; };
    sec('Proves');
    p('Eines del compte de prova: començar de zero, jugar o reiniciar qualsevol nivell i informar d\'errors. Els canvis es desen al compte de seguida.');
    row(btn('Començar de zero', fromZero), btn('Informar d\'un error', open));
    const PROG = g('PROG') || { levels: {} }, LEVELS = g('LEVELS') || [], CAMP = g('CAMP') || [], CP = g('CAMP_PROG') || {};
    const list = (items) => {
      const tb = h('div'); tb.style.cssText = 'display:grid;grid-template-columns:1fr auto auto auto;gap:2px 8px;align-items:center;margin:0 0 8px;font-size:14px';
      for (const it of items) {
        const st = h('span', '', it.won ? 'Superat ✓' : 'Pendent'); st.style.color = it.won ? 'var(--chasseur)' : 'var(--muted)';
        const rs = btn('Reiniciar', it.reset, true); if (!it.won) { rs.disabled = true; rs.style.opacity = '.4'; rs.style.cursor = 'default'; }
        tb.append(h('span', '', it.t), st, btn('Jugar', it.play, true), rs);
      }
      box.append(tb);
    };
    sec('Tutorial');
    list(LEVELS.map((L, i) => ({ L, i })).filter(x => !x.L.locked).map(({ L, i }) => ({ t: L.n + '. ' + tr(L.title), won: !!PROG.levels[L.k], play: () => play(i), reset: () => resetLevel(i) })));
    const miss = CAMP.filter(L => /^c1n/.test(L.id));
    if (miss.length) { sec('Capítol I'); list(miss.map(L => ({ t: tr(L.title || L.id), won: !!CP[L.id], play: () => play(L.id), reset: () => resetMission(L.id) }))); }
    sec('Informes d\'error');
    const l = bugs();
    if (!l.length) p('Encara no n\'has enviat cap.');
    else {
      p(l.length + ' ' + tr(l.length === 1 ? 'informe desat.' : 'informes desats.'));
      const ul = h('ul'); ul.style.cssText = 'margin:0 0 6px 18px;padding:0;font-size:14px';
      l.slice(-5).reverse().forEach(b => { const li = h('li'); li.textContent = (b.at || '').replace('T', ' ').slice(0, 16) + ' · ' + ((b.ctx && b.ctx.level) || '') + ' — ' + b.text.slice(0, 90); ul.append(li); });
      box.append(ul);
      const cp = btn('Copiar-los tots', async () => { try { await navigator.clipboard.writeText(l.map(asText).join('\n\n')); cp.textContent = tr('Copiat ✓'); } catch (e) { cp.textContent = tr('No s\'ha pogut copiar'); } });
      row(cp, btn('Esborrar-los', () => { if (confirm(tr('Esborrar tots els informes d\'error?'))) { saveBugs([]); const a = A(); if (a && a.user) a.push().catch(() => {}); refreshTab(); } }));
    }
  }

  function init() {
    sideButton(); mark();
    const a = A(); if (a) a.onChange(mark);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.TESTER = { on, open, tab, refresh: refreshTab, bugs, context, text: () => bugs().map(asText).join('\n\n') };
})();
