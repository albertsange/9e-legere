// 9e Simulator · web3d prototype: the story mode and the levels mode (owner, 4 December 2026, docs/STORY_MODE.md).
// The game is one story: «Jugar» on the title screen starts it (the first time the tutorial in the depot of Longwy,
// later the place where the company was: the depot or the open world of chapter I), and a card under the button says
// where the story stands. «Nivells» plays the levels alone, without the open world. This file keeps the mode, the
// bookkeeping of the last place (localStorage «9e_story_v1»), the card, the in-game menu's way back and the end card's
// buttons for each mode. The depot (depot.js, window.DEPOT) and the world (world.js, window.WORLD) may be absent:
// every call to them is guarded, with a sensible fallback (the tutorial grid of the Nivells screen).
(() => {
  'use strict';
  const KEY = '9e_story_v1';
  const tr = s => (typeof i18nTr === 'function' ? i18nTr(s) : s);
  const $ = id => document.getElementById(id);
  const WALKS = { dep0: 'depot', mon1: 'world' };
  let S = {};
  try { S = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { S = {}; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage may be blocked */ } };
  const call = (o, f) => { try { return o && typeof o[f] === 'function' ? o[f]() : undefined; } catch (e) { console.error(e); return undefined; } };

  // ---- the tutorial and chapter I ----
  // The web game opens every level (UNLOCK_ALL), so its tutDone() is always true; the story needs the real test: every
  // tutorial level won (or the depot says so). «?campok» in the address still opens everything, for the checks.
  const tutLevels = () => LEVELS.filter(L => !L.locked);
  const realTut = () => (window.DEV_HOST && /[?&]campok\b/.test(location.search)) || tutLevels().every(L => !!PROG.levels[L.k]);
  const tutDoneS = () => realTut() || !!call(window.DEPOT, 'done');
  // Chapter I in Nivells: open once the tutorial is done; a player who has already won campaign levels keeps them.
  const campOpenS = () => tutDoneS() || Object.keys(typeof CAMP_PROG === 'object' && CAMP_PROG || {}).length > 0;

  // ---- Jugar ----
  function play() {
    STORY.mode = 'story';
    const D = window.DEPOT, W = window.WORLD;
    if (!tutDoneS()) {
      // the first lesson teaches the controls, so it is the first thing a new player sees (owner, 15 December 2026):
      // Jugar starts it at once; its end card brings the company into the depot
      if (D && D.begin && D.won && !D.won(0)) { if (window.OPENING && OPENING.due()) OPENING.arm(); STORY.fromPlay = true; try { return D.begin(0); } finally { STORY.fromPlay = false; } }   // a new player: the opening cinematic first (opening.js)
      if (D && D.enter) return D.enter();
      STORY.mode = 'levels'; return showScreen('levels');                          // no depot yet: the tutorial grid
    }
    if (S.last === 'dep0' && D && D.enter) return D.enter();
    if (W && W.enter) return W.enter();
    if (D && D.enter) return D.enter();
    STORY.mode = 'levels'; return showScreen('levels');
  }

  // ---- where the story stands: { at, fresh, place, date, hour, order } ----
  const firstOpenTut = () => tutLevels().find(L => !PROG.levels[L.k]);
  function where() {
    const tut = tutDoneS(), anyTut = tutLevels().some(L => !!PROG.levels[L.k]);
    if (!tut || (S.last === 'dep0' && window.DEPOT)) {
      const fresh = !tut && !S.last && !anyTut, I = call(window.DEPOT, 'info');
      if (I) return Object.assign({ at: 'depot', fresh }, I);
      const L = firstOpenTut();
      return { at: 'depot', fresh, place: 'Dipòsit de Longwy', date: '1791', hour: null, order: L ? L.n + '. ' + L.title : null };
    }
    const W = window.WORLD, o = call(W, 'orderInfo'), h = call(W, 'tod');
    return { at: 'world', fresh: false, place: 'Flandes i les Ardenes', date: o && o.d ? o.d : '1793', hour: typeof h === 'number' ? h : null,
      order: o ? o.t : 'Capítol I acabat', orderPlace: o && o.p, sig: o && o.sig };
  }
  const hhmm = h => String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor((h % 1) * 60)).padStart(2, '0');

  // ---- the card under Jugar ----
  const css = document.createElement('style');
  css.textContent = `
    #btnPlay{font-size:1.45rem;}
    #storyCard{box-sizing:border-box;width:min(340px,82vw);margin:0 auto;text-align:left;cursor:pointer;background:color-mix(in srgb,var(--sheet) 65%,var(--paper));
      border:1px solid var(--line);border-top:0;border-left:3px solid var(--ecarlate);border-radius:0 0 4px 4px;padding:.6rem .95rem .7rem;color:var(--ink);
      transition:background .15s;}
    #storyCard:empty{display:none;}
    #storyCard:hover{background:var(--quote-bg);}
    #storyCard:focus-visible{outline:2px solid var(--ecarlate);outline-offset:3px;}
    #storyCard .k{display:flex;align-items:center;gap:.4rem;font-family:var(--label);letter-spacing:.1em;text-transform:uppercase;font-size:.72rem;color:var(--ecarlate);}
    #storyCard .k::after{content:"";flex:1;height:1px;background:var(--line);}
    #storyCard .p{font-family:var(--display);font-size:1.35rem;line-height:1.1;color:var(--bleu);margin:.2rem 0 .05rem;}
    #storyCard .p.f{font-size:1.12rem;line-height:1.25;margin:.3rem 0 .1rem;}
    #storyCard .d{font-family:var(--label);letter-spacing:.04em;font-size:.86rem;color:var(--muted);}
    #storyCard .o{display:flex;gap:.4rem;align-items:flex-start;margin-top:.4rem;padding-top:.4rem;border-top:1px dashed var(--line);font-size:.9rem;line-height:1.3;}
    #storyCard .o svg,#storyCard .o img{flex:none;margin-top:.1rem;}
    #storyCard .o b{font-family:var(--label);font-weight:400;letter-spacing:.04em;color:var(--muted);margin-right:.25rem;}
    #storyCard .o i{font-style:italic;color:var(--ink);}
    #btnPlay + #storyCard{margin-top:0;}
    #screenTitle #btnPlay{border-radius:3px 3px 0 0;}
    body.cine #titleCard #storyCard{width:100%;}
    #screenTitle #storyCard + .btn-main{margin-top:1rem;}`;
  document.head.appendChild(css);

  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  function renderCard() {
    const box = $('storyCard'); if (!box) return;
    const w = where(), sub = $('btnPlay') && $('btnPlay').querySelector('small');
    if (sub) sub.textContent = tr(w.fresh ? 'Comença la història del 9e Léger' : 'Continua la història del 9e Léger');
    box.textContent = '';
    box.title = tr('Jugar');
    box.appendChild(el('div', 'k', tr(w.fresh ? 'Una història nova' : 'On és la companyia')));
    if (w.fresh) { box.appendChild(el('div', 'p f', tr('La història comença al dipòsit de Longwy (1791).'))); return; }
    box.appendChild(el('div', 'p', tr(w.place || '')));
    const d = [w.date ? tr(w.date) : '', w.hour != null ? hhmm(w.hour) : ''].filter(Boolean).join(' · ');
    if (d) box.appendChild(el('div', 'd', d));
    const o = el('div', 'o');
    if (window.PICTO && PICTO.svg) { const sp = document.createElement('span'); sp.innerHTML = PICTO.svg('order', 15); if (sp.firstChild) o.appendChild(sp.firstChild); }
    const t = el('span');
    if (w.order) { t.appendChild(el('b', null, tr('Ordre del dia'))); t.appendChild(el('i', null, (w.orderPlace ? tr(w.orderPlace) + ' · ' : '') + tr(w.order))); }
    if (t.firstChild) { o.appendChild(t); box.appendChild(o); }
  }
  { const box = $('storyCard'); if (box) { box.onclick = () => play(); box.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play(); } }; } }

  // ---- the mode and where a level was entered from ----
  // A walk «dep0» or «mon1» is the story (and its start is recorded as the last place); a level started from inside
  // one of them comes back to it; a level started from a menu screen (Nivells, the campaign screen, the title by a
  // hash shortcut) is the levels mode; a restart or «Nivell següent ›» keeps the mode and the origin.
  const _start = startLevel;
  startLevel = function (i) {
    const prev = screen === 'game' && level ? level.walk : null, fromMenu = screen !== 'game';
    if (WALKS[i]) { STORY.mode = 'story'; STORY.origin = null; if (S.last !== i) { S.last = i; save(); } }
    else if (i === 'free') { /* the free mode is neither */ }
    else if (WALKS[prev]) { STORY.mode = 'story'; STORY.origin = WALKS[prev]; }
    else if (fromMenu && STORY.fromPlay) { STORY.mode = 'story'; STORY.origin = 'depot'; }      // lesson 1 started by «Jugar»: the story (its end leads into the depot)
    else if (fromMenu) { STORY.mode = 'levels'; STORY.origin = null; }
    const r = _start.apply(this, arguments);
    sideSync();
    return r;
  };
  const _show = showScreen;
  showScreen = function (name) {
    if (name === 'levels' || name === 'camp') STORY.mode = 'levels';
    const r = _show.apply(this, arguments);
    if (name === 'title') renderCard();
    return r;
  };

  // ---- the in-game menu: the way back ----
  function sideSync() {
    const t = $('sideLevelsT'); if (!t || !level || level.free) return;
    const w = level.walk;
    t.textContent = WALKS[w] ? 'Tornar al títol'
      : STORY.mode === 'levels' ? 'Tornar als nivells'
      : STORY.origin === 'depot' ? 'Tornar al dipòsit'
      : STORY.origin === 'world' ? 'Tornar al món'
      : t.textContent;
  }
  { const b = $('sideLevels'); if (b) b.onclick = () => {
    const f = level && level.free, w = level && level.walk; closeSide();
    if (f || WALKS[w]) return showScreen('title');
    if (STORY.mode !== 'levels' && STORY.origin === 'depot' && window.DEPOT && DEPOT.back) return DEPOT.back();
    if (STORY.mode !== 'levels' && STORY.origin === 'world' && window.WORLD && WORLD.back) return WORLD.back();
    showScreen(typeof curLevel === 'string' && typeof CAMP_BY_ID !== 'undefined' && CAMP_BY_ID[curLevel] ? 'camp' : 'levels');
  }; }

  // ---- the end card ----
  // Levels mode: «Nivell següent ›» chains the tutorial, from its last level to chapter I, then along CAMP; never a
  // walk, the open world or the tutorial's closing scene. Story mode, a tutorial level: no «Nivell següent ›» and no
  // «Tutorial» (the depot's «Tornar al dipòsit ▸» takes their place).
  const shown = () => $('endmsg').classList.contains('show');
  const hide = id => { const b = $(id); if (b) b.style.display = 'none'; };
  function endSync() {
    const nx = $('btnNext'), tb = $('btnToLevels'), tut = typeof curLevel === 'number', camp = typeof curLevel === 'string' && typeof CAMP_BY_ID !== 'undefined' && !!CAMP_BY_ID[curLevel];
    if (!nx || !tb) return;
    if (STORY.mode === 'levels') {
      for (const id of ['btnStory', 'btnWalk', 'btnWorld', 'btnDepot']) hide(id);
      tb.style.display = ''; tb.textContent = 'Nivells';
      const more = tut ? levelUnlocked(curLevel + 1) || (!!CAMP[0] && campOpenS()) : camp ? !!campNextId() : false;
      nx.style.display = more ? '' : 'none'; nx.className = 'btn-main';
    } else if (tut) { nx.style.display = 'none'; tb.style.display = 'none'; }
    else tb.style.display = '';
  }
  const _check = checkLevel;
  checkLevel = function () {
    const was = shown(), r = _check.apply(this, arguments);
    if (!was && shown()) endSync();
    return r;
  };

  window.STORY = { mode: 'story', origin: null, play, where, tutDone: tutDoneS, campOpen: campOpenS, renderCard, endSync, state: () => S };

  // the card: now, once the account's progress has arrived, and when the language changes
  renderCard();
  try { if (typeof progP !== 'undefined' && progP && progP.then) progP.then(renderCard, () => {}); } catch (e) { /* not yet defined */ }
  if (typeof updVer === 'function') { const _uv = updVer; updVer = function () { const r = _uv.apply(this, arguments); renderCard(); return r; }; }
})();
