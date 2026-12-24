// 9e Simulator · web3d prototype: the story (owner, 4 December 2026, docs/STORY_MODE.md; since 24 December 2026 the only
// way to play the levels: «Nivells» and the campaign screen are gone). «Jugar» on the title screen starts it (the first
// time the tutorial in the depot of Longwy, later the place where the company was: the depot or the open world of
// chapter I), and a card under the button says where the story stands. This file keeps the bookkeeping of the last place
// (localStorage «9e_story_v1»), the card, the in-game menu (what each way out does) and the end card's buttons. The depot
// (depot.js, window.DEPOT) and the world (world.js, window.WORLD) may be absent: every call to them is guarded.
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

  // ---- Jugar ----
  function play() {
    const D = window.DEPOT, W = window.WORLD;
    if (!tutDoneS()) {
      // the first lesson teaches the controls, so it is the first thing a new player sees (owner, 15 December 2026):
      // Jugar starts it at once; its end card brings the company into the depot
      if (D && D.begin && D.won && !D.won(0)) { if (window.OPENING && OPENING.due()) OPENING.arm(); return D.begin(0); }   // a new player: the opening cinematic first (opening.js)
      if (D && D.enter) return D.enter();
      return showScreen('title');
    }
    if (S.last === 'dep0' && D && D.enter) return D.enter();
    if (W && W.back) return W.back();                                              // a mission left half-way, or won and not yet returned from, is settled first
    if (D && D.enter) return D.enter();
    return showScreen('title');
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
    if (sub) sub.textContent = tr(w.fresh ? 'Comença la història del 9e Légère' : 'Continua la història del 9e Légère');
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

  // ---- where a level was entered from ----
  // A walk «dep0» or «mon1» is recorded as the last place. A lesson belongs to the depot and a mission to the world,
  // wherever they were started from (a tester's «Jugar», a shortcut in the address): the way back leads there.
  const isLesson = () => typeof curLevel === 'number', isMission = () => typeof curLevel === 'string' && typeof CAMP_BY_ID !== 'undefined' && !!CAMP_BY_ID[curLevel] && !WALKS[level && level.walk];
  const _start = startLevel;
  startLevel = function (i) {
    if (WALKS[i]) { STORY.origin = null; if (S.last !== i) { S.last = i; save(); } }
    else if (i !== 'free') STORY.origin = typeof i === 'number' ? 'depot' : 'world';
    return _start.apply(this, arguments);
  };
  const _show = showScreen;
  showScreen = function (name) {
    const r = _show.apply(this, arguments);
    if (name === 'title') renderCard();
    return r;
  };

  // ---- the in-game menu: every way out says what it does (owner, 24 December 2026) ----
  // Continuar · Tornar a començar (a lesson, a mission, the free mode) · Configuració · back to the depot or the world
  // (from a lesson or a mission) · Sortir a l'inici. The title's «Jugar» goes on from the place saved here.
  function label(id, text, sub) {
    const b = $(id); if (!b) return; b.style.display = text ? '' : 'none'; if (!text) return;
    const q = b.querySelector('b'); q.textContent = tr(text); if (sub) q.appendChild(el('small', null, tr(sub)));
  }
  function menuSync() {
    if (!level) return;
    const walk = level.walk, les = isLesson(), mis = isMission(), D = window.DEPOT;
    const first = les && curLevel === 0 && !(D && D.won && D.won(0));                  // the very first lesson: nothing to go back to yet
    label('sideRestart', WALKS[walk] ? '' : les ? 'Tornar a començar la lliçó' : mis ? 'Tornar a començar la missió' : 'Tornar a començar');
    label('sideLeave', les && !first ? 'Deixar la lliçó' : mis ? 'Deixar la missió' : '',
      les ? 'Tornes al dipòsit de Longwy. La lliçó no compta com a feta.' : 'Tornes al món obert. La missió et continuarà esperant.');
    label('sideExit', "Sortir a l'inici", WALKS[walk] ? 'La partida queda desada: amb Jugar continuaràs des d\'aquí mateix.'
      : first ? 'La lliçó no queda desada: amb Jugar la començaràs de nou.'
      : les ? 'La lliçó no queda desada: amb Jugar tornaràs al dipòsit de Longwy.'
      : mis ? 'La missió no queda desada: amb Jugar tornaràs al món obert.' : null);
  }
  const _open = openSide;
  openSide = function () { menuSync(); return _open.apply(this, arguments); };
  $('btnMenu').onclick = () => openSide();
  $('sideLeave').onclick = () => { const les = isLesson(); closeSide(); const o = les ? window.DEPOT : window.WORLD; if (o && o.back) return o.back(); showScreen('title'); };
  $('sideExit').onclick = () => {
    const w = level && level.walk; closeSide();
    if (WALKS[w]) call(w === 'dep0' ? window.DEPOT : window.WORLD, 'savePos');         // the place where the company stands now
    showScreen('title');
  };

  // ---- the end card ----
  // A level never opens another one: a lesson ends in the depot («Lliçó següent ▸», «Cap a la frontera ▸», depot.js) and a
  // mission in the world («Tornar al món obert ▸», world.js). «Continuar la història ▸» stands only where neither gives its
  // button (a level not entered from them).
  const shown = () => $('endmsg').classList.contains('show');
  const hide = id => { const b = $(id); if (b) b.style.display = 'none'; };
  function endSync() {
    const nx = $('btnNext'); if (!nx) return;
    const at = (o, k) => { const s = call(o, 'state'); return !!(s && s.from && s.from[k] === curLevel); };
    hide('btnStory'); hide('btnWalk');
    nx.className = 'btn-main'; nx.style.display = at(window.DEPOT, 'i') || at(window.WORLD, 'mission') ? 'none' : '';
  }
  const _check = checkLevel;
  checkLevel = function () {
    const was = shown(), r = _check.apply(this, arguments);
    if (!was && shown()) endSync();
    return r;
  };

  window.STORY = { origin: null, play, where, tutDone: tutDoneS, renderCard, endSync, state: () => S };

  // the card: now, once the account's progress has arrived, and when the language changes
  renderCard();
  try { if (typeof progP !== 'undefined' && progP && progP.then) progP.then(renderCard, () => {}); } catch (e) { /* not yet defined */ }
  if (typeof updVer === 'function') { const _uv = updVer; updVer = function () { const r = _uv.apply(this, arguments); renderCard(); return r; }; }
})();
