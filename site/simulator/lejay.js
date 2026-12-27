// 9e Simulator · web3d prototype: Captain Le Jay's voice (owner, 24 December 2026: «abans de cada un dels nivells m'agradaria
// que digués alguna cosa»; «vull que parli amb la veu calmada… autoritària però calmada»).
// His voice is a clone of a recording he sent for it, in English as Biberon's; the text stays in the game's language.
// - Before each level he says the words of its first card aloud, page by page, as each page is read: in the tutorial, the
//   lesson; in the campaign, the lines between quotation marks (the last page, the game's rules, is only written). The card
//   waits under the campaign level's context cinematic, so he begins when Biberon has finished: one voice at a time.
// - In the open world (27 December 2026) his words before an errand's stage, the camp's lines, the first camp's lesson, the trades and the camp's work are spoken as they are written
//   (line(text): journal.js's talk box, interlude.js's sayNow, world.js's quiet lines); never while Biberon is telling a story.
// - Between the lessons and at the end of the tutorial, opening.js plays his lines itself (iv-N, fin-N).
// The files: audio/vox/lejay/<id>.ogg|mp3, with lines.json (Catalan text without tags -> [id, seconds]), all made by
// tools/audio/lejay.mjs. A line is found by its text: a text that was changed, or is not recorded yet, is silent. Going
// on to the next page, or closing the card, ends the line.
(() => {
  'use strict';
  const DIR = 'audio/vox/lejay/', VER = typeof GAME_VERSION === 'string' ? '?v=' + GAME_VERSION : '';
  const key = s => String(s).replace(/<[^>]+>/g, '').replace(/[«»“”]/g, '').replace(/\s+/g, ' ').trim();   // the same as in tools/audio/lejay.mjs
  let LINES = {}, ids = new Set(), ac = null, master = null, cur = null, page = '', run = 0;
  const BUF = new Map();
  fetch(DIR + 'lines.json' + VER).then(r => (r.ok ? r.json() : {})).then(m => { LINES = m; ids = new Set(Object.values(m).map(v => v[0])); }).catch(() => {});
  const vol = () => (typeof SFX !== 'undefined' && SFX.S ? (SFX.S.on ? 0.95 * (SFX.S.sfxVol != null ? SFX.S.sfxVol : 1) : 0) : 0.95);
  function audio() {
    if (ac) return true;
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return false;
    ac = new A(); master = ac.createGain(); master.connect(ac.destination);
    return true;
  }
  function load(id) {
    if (!BUF.has(id)) BUF.set(id, (async () => {
      let ogg = true; try { ogg = !!new Audio().canPlayType('audio/ogg; codecs=opus'); } catch (e) { /* mp3 then */ }
      for (const e of ogg ? ['.ogg', '.mp3'] : ['.mp3', '.ogg']) {
        try { const r = await fetch(DIR + id + e + VER); if (r.ok) return await ac.decodeAudioData(await r.arrayBuffer()); } catch (err) { /* the other one */ }
      }
      BUF.delete(id); return null;                           // not reached: asked for again the next time
    })());
    return BUF.get(id);
  }
  function hush() {
    run++; const c = cur; cur = null; if (!c) return;
    try { c.g.gain.setTargetAtTime(0, ac.currentTime, 0.05); c.src.stop(ac.currentTime + 0.3); } catch (e) { /* ended */ }
  }
  async function play(id) {
    hush(); if (!vol() || !audio()) return;
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    const n = run, b = await load(id); if (!b || n !== run) return;
    const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = b; src.connect(g); g.connect(master); master.gain.value = vol();
    cur = { id, src, g }; src.onended = () => { if (cur && cur.src === src) cur = null; }; src.start();
  }
  // the card that is being read: its place, its text, and the pages after it
  function card() {
    if (typeof screen === 'undefined' || screen !== 'game' || typeof level === 'undefined' || !level || !level.tutorial || !tutOpen()) return null;
    if (document.hidden || (window.V3D_CTX && V3D_CTX.on) || (window.OPENING && OPENING.on) || (window.V3D_LOADSCR && V3D_LOADSCR.on())) return null;
    const s = level.tutorial.steps[TUT.step]; if (!s || !s.intro) return null;
    const P = [].concat(s.text); return { k: curLevel + ':' + TUT.step + ':' + TUT.page, t: P[TUT.page], next: P[TUT.page + 1] };
  }
  function tick() {
    const c = card(), k = c ? c.k : '';
    if (master && cur) master.gain.value = vol();
    if (k === page) return;
    page = k; const L = c && LINES[key(c.t)];
    if (L) play(L[0]); else hush();
    const N = c && c.next && LINES[key(c.next)]; if (N && vol() && audio()) load(N[0]);
  }
  // a line of his shown outside the lesson's card, by its Catalan text; returns its seconds, 0 when it is not recorded. A line
  // that is only written ends the one still being spoken here, so that the voice never says something else than the text
  let lineOn = null;
  function line(t, now) {                                 // now: a talk or the camp, which stop Biberon at once
    const L = LINES[key(t)];
    if (!L || !vol() || (!now && window.PODCAST && PODCAST.speaking())) { unline(); return 0; }
    lineOn = L[0]; play(L[0]); return L[1];
  }
  function unline() { if (lineOn && (!cur || cur.id === lineOn)) hush(); lineOn = null; }
  setInterval(() => { try { tick(); } catch (e) { console.error(e); } }, 120);
  window.LEJAY = { has: id => ids.has(id), speaking: () => !!cur, hush, line, unline, dbg: () => ({ page, id: cur && cur.id, lines: ids.size, ac: ac && ac.state }) };
})();
