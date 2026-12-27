// 9e Simulator · web3d prototype: «El primer campament», the second part of the campaign's short tutorial (owner, 27
// December 2026: «hauríem de veure com incloem això al mini tutorial de la campanya»). The first day (journal.js, FIRST)
// teaches the road; this one teaches the camp (camp.js) the first time the company makes one: the men available, a dish of
// Lefon's mushrooms and Jeanne Martin's eggs, who cooks it, the clock, the meal and the night. Same panel, same red rings.
// - It begins by itself when a camp stands and W.camp1 is not done; so a campaign already under way gets it once too.
// - It never stops the game: the camp goes on behind it, any other task may be given meanwhile, and the camp may be struck.
//   Struck before the meal, it begins again at the next camp; after the meal, it is over.
// - The state is in the world's save: W.camp1 = { step, done, said }. «Saltar» ends it at any moment.
// - Afterwards each trade is told with one line of Le Jay's, one a camp, when it is first of use (tip()).
(() => {
  'use strict';
  const tr = s => (typeof i18nTr === 'function' ? i18nTr(s) : s);
  const WD = () => window.WORLD, BV = () => window.BIVOUAC, C3 = () => window.CAMP3D, CO = () => window.COMPANY, IT = () => window.ITEMS;
  const W = () => WD().state(), St = () => (W().camp1 = W().camp1 || {});
  const awake = () => !!(WD() && WD().inWorld() && !(window.FIRST && FIRST.on()));
  const due = () => awake() && !St().done;
  const on = () => due() && BV().active() && !!St().step;
  const hour = () => ((W().hour % 24) + 24) % 24, dark = () => hour() >= 18 || hour() < 5;
  const $ = q => document.querySelector(q), win = () => $('#wCard.show>.card.campw'), pane = () => $('#wCard.show>.card.campw .as');
  const kitchen = () => C3().jobs().find(J => J.r && C3().R.find(r => r.id === J.r).k === 'cuina');
  const fire = () => { const F = BV().state.fires[0]; return { g: [F.x, F.y] }; };
  const tabOf = k => '.campw [data-a="ctab"][data-v="' + k + '"]';
  const fedKey = () => JSON.stringify(W().fed || 0);
  let entered = null, t0 = 0, okT = 0, fed0 = '', chose = false, day0 = 0;
  const age = () => (performance.now() - t0) / 1000;

  // the dish the lesson speaks of; without its things (sold, eaten, or a first day that was skipped) Lefon has found them
  function larder() {
    const L = ['mushrooms', 'eggs'].filter(i => IT().count(i) < 1); for (const i of L) IT().add(i, 1);
    if (L.length) WD().toast('<b>Lefon</b>: ' + tr('Mireu què he trobat pel camí!') + ' ' + L.map(i => '+1 ' + tr(IT().I[i].n)).join(' · '), 6000);
  }

  // a step, as those of the first day: g (its lesson), t, goal, hl(), enter(), ok(), next or quiet() (a «Continuar» button),
  // need() with from: when need() no longer holds, the lesson goes back to `from`
  // a text put together: t in the player's language, vo in Catalan, by which Le Jay's recording is found (lejay.js)
  const EATEN = T => T(fedKey() !== fed0 ? 'Bon profit! Un àpat calent refà els homes, i demà començaran la missió amb més energia.' : 'Aquesta feina no era un àpat. Un sopar calent refà els homes, i l\'endemà comencen la missió amb més energia.');
  const SLEEP = T => T('Sense llum només es cuina: les altres feines s\'aturen i continuen l\'endemà.') + ' ' + T(dark() ? 'Prem [K] i anem a dormir.' : 'Quan vulguem dormir fins a l\'alba, premerem [K].');
  const STEPS = [
    { id: 'men', g: 1, t: 'El camp ja és fet. Aquí hi ha sempre quants homes tenim disponibles, quants treballen i quants fan guàrdia.', hl: () => ['#campHud'], next: true, enter: larder },
    { id: 'kitchen', g: 2, t: 'Comencem pel sopar. Prem [E], o clica el foc de la cuina.', hl: () => [fire(), '#wMenu [data-m="act"]'], ok: () => !!win() || !!kitchen() },
    { id: 'dish', g: 2, from: 'kitchen', need: () => !!win() || !!kitchen(), t: 'Cada feina diu què gasta i quantes hores demana. Amb els bolets i els ous podem fer una truita: clica «Triar els homes».',
      enter() { const b = $('.campw [data-v="r:truita"]'); if (b) b.scrollIntoView({ block: 'center' }); }, hl: () => ($('.campw [data-v="r:truita"]') ? ['.campw [data-v="r:truita"]'] : [tabOf('cuina')]), ok: () => !!pane() || !!kitchen() },
    { id: 'who', g: 3, from: 'kitchen', need: () => !!pane() || !!kitchen(), t: 'Cada home sap uns oficis, i treballant n\'aprèn. «Tria els millors» és el més ràpid; amb «Que n\'aprenguin», un que en sap ensenya els altres.',
      enter() { chose = false; }, hl: () => (chose ? ['.campw [data-a="cgo"]'] : ['.campw [data-a="cbest"][data-v="0"]', '.campw [data-a="cbest"][data-v="1"]']), ok: () => chose || !!kitchen() },
    { id: 'start', g: 3, from: 'kitchen', need: () => !!pane() || !!kitchen(), t: 'Aquí baix veus quant trigaran. Clica «Començar» i s\'hi posaran.', hl: () => ['.campw [data-a="cgo"]'], ok: () => !!kitchen() },
    { id: 'close', g: 4, t: 'Ja hi van. Tanca la finestra i mira com treballen.', hl: () => ['.campw [data-a="close"]'], ok: () => !win(), enter() { fed0 = fedKey(); } },
    { id: 'clock', g: 4, t: 'Al campament el temps passa de debò: la feina es fa hora a hora. Amb [T] el rellotge va més de pressa: ×4 o ×16.', hl: () => ['#campHud .sp'], ok: () => C3().speed() > 1 || !kitchen() },
    { id: 'cook', g: 5, t: 'Mentre cuinen, els altres estan lliures: si vols, dona\'ls feina amb [E]. Si no, esperem el sopar.', hl: () => [], ok: () => !kitchen() },
    { id: 'eaten', g: 5, t: () => EATEN(tr), vo: () => EATEN(String), hl: () => [], next: true },
    { id: 'sleep', g: 6, t: () => SLEEP(tr), vo: () => SLEEP(String),
      quiet: () => !dark(), enter() { day0 = W().day; }, hl: () => (dark() ? ['#wMenu [data-m="camp"]'] : []), ok: () => !BV().open() || W().day > day0 },
    { id: 'march', g: 6, t: 'I per marxar, [W]: aixequem el camp. El que quedi a mitges ho reprendrem al pròxim campament.', hl: () => [], next: true }
  ];
  const LAST = 6, at = id => STEPS.find(s => s.id === id) || STEPS[0], now = () => at(St().step), AFTER = ['eaten', 'sleep', 'march'];
  const LJ = { name: 'Le Jay', role: 'capità de la companyia', img: 'img/av/lp/lejay.webp' }; for (const s of STEPS) s.who = LJ;
  const GUEST = { title: 'El primer campament', last: LAST, go: () => go(), skip: () => finish(), skipT: 'Saltar la lliçó' };

  function go(id) {
    const i = STEPS.indexOf(now()), n = id ? at(id) : STEPS[i + 1]; if (!n) { finish(); return; }
    if (!id && n.g !== now().g && window.SFX && SFX.ding) SFX.ding();
    St().step = n.id; okT = 0; WD().save();
  }
  function finish() { St().done = 1; delete St().step; entered = null; off(); WD().save(); }
  function off() { if (window.FIRST) FIRST.panel.hide(); if (window.LEJAY && off.said) LEJAY.unline(); off.said = 0; }

  function loop() {
    if (!window.FIRST || !BV() || !C3() || !due()) { if (GUEST.on) { GUEST.on = 0; off(); } return; }
    const S = St();
    if (!BV().active()) {
      if (S.step) { if (AFTER.includes(S.step)) { finish(); return; } delete S.step; entered = null; WD().save(); }   // struck: again at the next camp, or over
      if (GUEST.on) { GUEST.on = 0; off(); }
      remind(); return;
    }
    const busy = screen !== 'game' || paused || (window.DLG && DLG.on()) || (window.STAGE && STAGE.on()) || C3().drilling() || C3().practising() || WD().mapOn() || ['#jPanel', '#jour3', '#chap3'].some(q => { const e = $(q); return e && e.classList.contains('show'); }) || ($('#wCard.show') && !win());
    if (!S.step) { if (!BV().open() || busy) return; S.step = 'men'; entered = null; }
    if (S.step === 'sleep' && !BV().open()) { go(); }
    if (busy || !BV().open()) { if (GUEST.on) { GUEST.on = 0; off(); } return; }   // (asleep, or another window: it waits)
    const s = now();
    if (entered !== s.id) { entered = s.id; t0 = performance.now(); okT = 0; if (s.enter) s.enter(); if (window.LEJAY) { off.said = 1; LEJAY.line(s.vo ? s.vo() : s.t, true); } }
    if (s.need && !s.need() && age() > 0.7) { go(s.from); return; }
    if (s.ok && age() > 0.4 && s.ok()) { if (!okT) okT = performance.now(); if (performance.now() - okT > 350) { go(); return; } } else okT = 0;
    GUEST.on = 1; FIRST.panel.show(GUEST, s, !!win());
  }
  // the evening comes and the company has never camped: Le Jay says it once
  function remind() {
    if (St().said || !WD().feat('camp') || WD().waking() || hour() < 19.5 || hour() > 21.5 || paused || screen !== 'game' || (window.DLG && DLG.on()) || (window.PODCAST && PODCAST.speaking()) || $('#wCard.show')) return;
    St().said = 1; WD().save(); INTERLUDE.sayNow('biberon', 'Es fa fosc. Quan trobem un bon lloc, acampem i fem un sopar calent.', 6000); WD().toast(tr('Per acampar: <b>Halte</b> (Espai) i K.'), 6000);
  }
  setInterval(loop, 120);
  document.addEventListener('click', e => { if (on() && e.target.closest && e.target.closest('.campw [data-a="cbest"],.campw [data-a="cman"]')) chose = true; }, true);
  addEventListener('keydown', e => { if (e.key === 'Enter' && GUEST.on && !win()) { const b = $('#wFirst .go'); if (b && b.style.display !== 'none') { b.click(); e.preventDefault(); } } }, true);

  // ---------- the other trades, one line each, when they are first of use ----------
  const M = f => CO().men().filter(m => CO().present(m) && f(m)).length;
  const TIPS = [
    ['cur', () => M(m => m.cd) > 0, 'Tenim homes que no es troben bé. A la infermeria, un que en sàpiga els pot curar.'],
    ['sab', () => M(m => m.sh < 45) > 1, 'Hi ha homes mal calçats. A la sabateria els poden posar soles noves.'],
    ['cus', () => M(m => m.ct < 45) > 1, 'Més d\'un capot està estripat. A la costura els poden apedaçar.'],
    ['arm', () => M(m => m.mu < 60) > 1, 'Hi ha fusells bruts. A l\'armeria els poden netejar.'],
    ['par', () => hour() > 5 && hour() < 15, 'Encara queda llum. Podem enviar uns quants homes a buscar llenya o menjar.'],
    ['ins', () => hour() > 5 && hour() < 19, 'Tenim una estona. Al tambor podem fer instrucció: el que hi aprenguin es notarà a les missions.']
  ];
  // the line for this camp, in the place of the usual one (bivouac.js); '' while the lesson speaks
  function tip() {
    if (due()) return ''; const S = St(); S.tips = S.tips || {};
    const T = TIPS.find(([k, f]) => !S.tips[k] && f()); if (!T) return null; S.tips[T[0]] = 1; WD().save(); return T[2];
  }
  window.FIRSTCAMP = { on, due, tip, steps: STEPS, step: () => (on() ? St().step : null), finish };
})();
