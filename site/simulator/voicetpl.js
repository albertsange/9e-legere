// voicetpl.js: the player's own acoustic templates for the voice mode (3D port, owner 2026-12-03).
//
// The web game recognises an order by turning the voice into French words (Vosk or Google) and comparing the words
// with the text of every order. A strong accent breaks the first step: the recogniser never writes the right words.
// This module adds a second, accent-proof path: the player records each preventive once or twice (the Sala
// d'instrucció, offered in level 9 and in Configuració → Veu), and every phrase heard in play is compared with the
// player's own recordings, not with a native speaker. The comparison is the classic one for a small, speaker-dependent
// vocabulary: MFCC features (12 cepstra, mean-normalised, with deltas) and dynamic time warping.
//
// Nothing here changes an order or a rule: index.html fuses the template score with the web's text score (vRank)
// and keeps every decision (preventive, executive by volume, corrections) on the web's own path.
// No model and no network: about 10 kB of code, a few hundred kB of templates in localStorage, and well under a
// millisecond of work per audio block. The templates stay on this device (they are derived from the player's voice).
(function () {
  'use strict';
  const SR = 16000, WIN = 400, HOP = 160, NFFT = 512, NMEL = 26, NCEP = 12, LO = 80, HI = 7600;

  // ---- feature extraction (pure; also used by tools/voicetpl-test.js in node) ----
  const hz2mel = f => 2595 * Math.log10(1 + f / 700), mel2hz = m => 700 * (Math.pow(10, m / 2595) - 1);
  const FB = (() => {                                    // triangular mel filters over the NFFT/2+1 power bins
    const bins = NFFT / 2 + 1, m0 = hz2mel(LO), m1 = hz2mel(HI), pts = [];
    for (let i = 0; i < NMEL + 2; i++) pts.push(Math.floor((NFFT + 1) * mel2hz(m0 + (m1 - m0) * i / (NMEL + 1)) / SR));
    const out = [];
    for (let m = 1; m <= NMEL; m++) {
      const f = new Float32Array(bins), a = pts[m - 1], b = pts[m], c = pts[m + 1];
      for (let k = a; k < b; k++) f[k] = (k - a) / Math.max(1, b - a);
      for (let k = b; k < c; k++) f[k] = (c - k) / Math.max(1, c - b);
      out.push(f);
    }
    return out;
  })();
  const HAMM = Float32Array.from({ length: WIN }, (_, i) => 0.54 - 0.46 * Math.cos(2 * Math.PI * i / (WIN - 1)));
  const DCT = Array.from({ length: NCEP }, (_, k) => Float32Array.from({ length: NMEL }, (_, n) => Math.cos(Math.PI * (k + 1) * (n + 0.5) / NMEL)));
  function fft(re, im) {                                 // in place, radix 2
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let len = 2; len <= n; len <<= 1) {
      const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a);
      for (let i = 0; i < n; i += len) {
        let cr = 1, ci = 0;
        for (let j = 0; j < len / 2; j++) {
          const p = i + j, q = p + len / 2, tr = re[q] * cr - im[q] * ci, ti = re[q] * ci + im[q] * cr;
          re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti;
          const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
        }
      }
    }
  }
  function resample(x, sr) {                             // linear, with a box pre-filter when going down
    if (sr === SR) return Float32Array.from(x);
    const r = sr / SR, n = Math.floor(x.length / r), y = new Float32Array(n), w = Math.max(1, Math.round(r));
    for (let i = 0; i < n; i++) {
      const p = i * r, k = Math.floor(p); let s = 0, c = 0;
      for (let j = Math.max(0, k - (w >> 1)); j <= Math.min(x.length - 1, k + (w >> 1)); j++) { s += x[j]; c++; }
      y[i] = c ? s / c : 0;
    }
    return y;
  }
  // MFCC frames of a 16 kHz signal, trimmed of the quiet frames at both ends. Returns { mf: Float32Array(n*NCEP), n }.
  function mfcc(x) {
    const nf = Math.max(0, Math.floor((x.length - WIN) / HOP) + 1), mf = new Float32Array(nf * NCEP), en = new Float32Array(nf);
    const re = new Float32Array(NFFT), im = new Float32Array(NFFT), mel = new Float32Array(NMEL);
    for (let f = 0; f < nf; f++) {
      re.fill(0); im.fill(0); let e = 0;
      for (let i = 0; i < WIN; i++) { const p = f * HOP + i, v = (x[p] - 0.97 * (p ? x[p - 1] : 0)) * HAMM[i]; re[i] = v; e += v * v; }
      en[f] = 10 * Math.log10(e + 1e-10);
      fft(re, im);
      for (let m = 0; m < NMEL; m++) { const fb = FB[m]; let s = 0; for (let k = 0; k < fb.length; k++) if (fb[k]) s += fb[k] * (re[k] * re[k] + im[k] * im[k]); mel[m] = Math.log(s + 1e-8); }
      for (let k = 0; k < NCEP; k++) { let s = 0; const d = DCT[k]; for (let m = 0; m < NMEL; m++) s += d[m] * mel[m]; mf[f * NCEP + k] = s; }
    }
    let a = 0, b = nf - 1, top = -1e9; for (let f = 0; f < nf; f++) top = Math.max(top, en[f]);
    while (a < b && en[a] < top - 32) a++;
    while (b > a && en[b] < top - 32) b--;
    const n = Math.max(0, b - a + 1);
    return { mf: mf.slice(a * NCEP, (b + 1) * NCEP), n };
  }
  // Distance features: cepstral mean normalisation, then deltas. Returns Float32Array(n*D).
  const D = NCEP * 2, DW = 0.7;
  function feats(t) {
    const n = t.n, mf = t.mf, out = new Float32Array(n * D), mean = new Float32Array(NCEP);
    for (let f = 0; f < n; f++) for (let k = 0; k < NCEP; k++) mean[k] += mf[f * NCEP + k] / n;
    for (let f = 0; f < n; f++) for (let k = 0; k < NCEP; k++) out[f * D + k] = mf[f * NCEP + k] - mean[k];
    for (let f = 0; f < n; f++) {
      const a = Math.max(0, f - 2), b = Math.min(n - 1, f + 2);
      for (let k = 0; k < NCEP; k++) out[f * D + NCEP + k] = DW * (out[b * D + k] - out[a * D + k]) / Math.max(1, b - a);
    }
    return out;
  }
  // DTW between two feature sequences with a band. The cost mixes the mean frame distance along the path with the
  // worst stretch of about a word (WSEG frames): two orders that differ in one short word ("à droite" and "à gauche")
  // would otherwise look alike, the shared part drowning the difference. MIXW is the share of the worst stretch.
  const WSEG = 18, MIXW = 0.5;
  function dtw(A, n, B, m) {
    if (!n || !m || n > 2.6 * m || m > 2.6 * n) return Infinity;
    const band = Math.max(10, Math.ceil(0.35 * Math.max(n, m))), W = m + 1;
    const C = new Float64Array((n + 1) * W).fill(Infinity), L = new Float32Array((n + 1) * W);
    C[0] = 0;
    for (let i = 1; i <= n; i++) {
      const c = Math.round(i * m / n), j0 = Math.max(1, c - band), j1 = Math.min(m, c + band);
      for (let j = j0; j <= j1; j++) {
        let s = 0; const ao = (i - 1) * D, bo = (j - 1) * D;
        for (let k = 0; k < D; k++) { const d = A[ao + k] - B[bo + k]; s += d * d; }
        L[i * W + j] = s = Math.sqrt(s);
        C[i * W + j] = s + Math.min(C[(i - 1) * W + j - 1], C[(i - 1) * W + j], C[i * W + j - 1]);
      }
    }
    if (!isFinite(C[n * W + m])) return Infinity;
    const path = []; let i = n, j = m;                    // back along the cheapest path
    while (i > 0 && j > 0) {
      path.push(L[i * W + j]);
      const d = C[(i - 1) * W + j - 1], u = C[(i - 1) * W + j], l = C[i * W + j - 1];
      if (d <= u && d <= l) { i--; j--; } else if (u <= l) i--; else j--;
    }
    let sum = 0; for (const v of path) sum += v;
    const mean = sum / path.length, w = Math.min(WSEG, path.length);
    let win = 0, worst = 0; for (let k = 0; k < path.length; k++) { win += path[k]; if (k >= w) win -= path[k - w]; if (k >= w - 1) worst = Math.max(worst, win / w); }
    return (1 - MIXW) * mean + MIXW * worst;
  }
  const core = { SR, NCEP, resample, mfcc, feats, dtw };
  if (typeof module !== 'undefined' && module.exports) { module.exports = core; return; }

  // ---- templates: { phrase → [ { mf, n, src, t } ] } in localStorage ----
  const KEY = '9eVeuTpl', MAXT = 6, DEF_SCALE = 9;          // DEF_SCALE: a typical distance between two takes of one phrase
  const T = window.VTPL = { core, data: { v: 1, scale: 0, items: {} }, active: false, level: 0, speaking: false, onUtt: null, last: null };
  const q8 = a => { let mx = 1e-6; for (const v of a) mx = Math.max(mx, Math.abs(v)); const s = mx / 127, o = new Int8Array(a.length); for (let i = 0; i < a.length; i++) o[i] = Math.round(a[i] / s); return { s, b: btoa(String.fromCharCode.apply(null, new Uint8Array(o.buffer))) }; };
  const d8 = (b, s) => { const r = atob(b), o = new Float32Array(r.length); for (let i = 0; i < r.length; i++) o[i] = ((r.charCodeAt(i) << 24) >> 24) * s; return o; };
  function load() {
    try {
      const j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!j || !j.items) return;
      T.data.scale = j.scale || 0;
      for (const [p, list] of Object.entries(j.items)) T.data.items[p] = list.map(x => ({ mf: d8(x.b, x.s), n: x.n, src: x.src, t: x.t }));
    } catch (e) {}
  }
  function save() {
    const items = {};
    for (const [p, list] of Object.entries(T.data.items)) items[p] = list.map(x => { const z = q8(x.mf); return { b: z.b, s: z.s, n: x.n, src: x.src, t: x.t }; });
    try { localStorage.setItem(KEY, JSON.stringify({ v: 1, scale: T.data.scale, items })); } catch (e) {}
  }
  const fcache = new WeakMap(), F = t => { let f = fcache.get(t); if (!f) { f = feats(t); fcache.set(t, f); } return f; };
  T.has = p => !!(T.data.items[p] && T.data.items[p].length);
  T.count = () => Object.values(T.data.items).reduce((n, l) => n + l.length, 0);
  T.phrases = () => Object.keys(T.data.items).filter(T.has);
  T.scale = () => T.data.scale || DEF_SCALE;
  // Adds a take. src: 'cal' (Sala d'instrucció), 'fix' (a correction after a miss), 'auto' (an order understood and
  // carried out). The Sala's takes are kept; past MAXT, the oldest take from play goes first.
  T.add = function (p, u, src) {
    if (!p || !u || u.n < 12 || u.n > 450) return false;
    const list = T.data.items[p] || (T.data.items[p] = []);
    list.push({ mf: u.mf, n: u.n, src, t: Date.now() });
    while (list.length > MAXT) { const i = list.findIndex(x => x.src !== 'cal'); list.splice(i < 0 ? 0 : i, 1); }
    if (src === 'cal') T.recalc(); save(); return true;
  };
  T.recalc = function () {                               // the player's own scale: the median distance between two takes of a phrase
    const ds = [];
    for (const list of Object.values(T.data.items)) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const d = dtw(F(list[i]), list[i].n, F(list[j]), list[j].n); if (isFinite(d)) ds.push(d);
    }
    if (ds.length >= 3) { ds.sort((a, b) => a - b); T.data.scale = Math.max(4, Math.min(16, ds[ds.length >> 1])); }
  };
  T.clear = () => { T.data = { v: 1, scale: 0, items: {} }; save(); };
  T.exportData = () => JSON.parse(localStorage.getItem(KEY) || 'null');
  T.importData = j => { if (!j || !j.items) return 0; try { localStorage.setItem(KEY, JSON.stringify(j)); } catch (e) { return 0; } T.data = { v: 1, scale: 0, items: {} }; load(); return T.count(); };
  // Ranks the given phrases against an utterance: [{ p, d, s }] best first, only phrases with takes.
  // s: 1 at the player's usual distance between two takes, falling to 0 at about 2.7 times that.
  T.rank = function (u, phrases) {
    if (!u || u.n < 8) return [];
    const fu = feats(u), sc = T.scale(), out = [];
    for (const p of phrases) {
      const list = T.data.items[p]; if (!list || !list.length) continue;
      let d = Infinity; for (const t of list) d = Math.min(d, dtw(fu, u.n, F(t), t.n));
      if (isFinite(d)) out.push({ p, d, s: Math.max(0, Math.min(1, 1.6 - 0.6 * d / sc)) });
    }
    return out.sort((a, b) => a.d - b.d);
  };

  // ---- capture: its own microphone stream; cuts the speech into utterances by energy ----
  let ac = null, stream = null, src = null, node = null, waiters = [];
  const S = { floor: 0.006, on: false, buf: [], pre: [], quiet: 0, loud: 0, t0: 0 };
  T.next = function (cb, ms) {                           // the next utterance goes to cb (the Sala d'instrucció) instead of onUtt
    const w = { cb, timer: setTimeout(() => { waiters = waiters.filter(x => x !== w); cb(null); }, ms || 9000) };
    waiters.push(w);
  };
  T.cancelNext = () => { for (const w of waiters) clearTimeout(w.timer); waiters = []; };
  function emit(chunks, sr) {
    let len = 0; for (const c of chunks) len += c.length;
    const x = new Float32Array(len); let o = 0; for (const c of chunks) { x.set(c, o); o += c.length; }
    const dur = len / sr; if (dur < 0.18) return;
    const f = mfcc(resample(x, sr)), u = { mf: f.mf, n: f.n, dur, t: performance.now() };
    if (u.n < 8) return;
    T.last = u;
    const w = waiters.shift(); if (w) { clearTimeout(w.timer); w.cb(u); return; }
    if (T.onUtt) try { T.onUtt(u); } catch (e) { console.error(e); }
  }
  function onAudio(e) {
    const x = e.inputBuffer.getChannelData(0), sr = ac.sampleRate, blk = Math.round(sr * 0.01);
    for (let p = 0; p < x.length; p += blk) {
      const c = x.slice(p, Math.min(x.length, p + blk)); let s = 0; for (const v of c) s += v * v;
      const rms = Math.sqrt(s / c.length); T.level = rms;
      const on = Math.max(S.floor * 4, 0.012), off = Math.max(S.floor * 2, 0.008);
      if (!S.on) {
        S.pre.push(c); if (S.pre.length > 25) S.pre.shift();
        if (rms < S.floor * 2) S.floor = S.floor * 0.97 + rms * 0.03; else S.floor = S.floor * 0.999 + rms * 0.001;
        if (rms > on) { if (++S.loud >= 3) { S.on = true; S.buf = S.pre.slice(); S.pre = []; S.quiet = 0; S.t0 = performance.now(); } } else S.loud = 0;
      } else {
        S.buf.push(c);
        S.quiet = rms < off ? S.quiet + 1 : 0;
        if (S.quiet >= 28 || S.buf.length > 400) { S.on = false; S.loud = 0; const b = S.buf.slice(0, S.buf.length - Math.max(0, S.quiet - 6)); S.buf = []; emit(b, sr); }
      }
      T.speaking = S.on;
    }
  }
  T.start = async function () {
    if (T.active || T.starting) return T.active;
    T.starting = true;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
      ac = new (window.AudioContext || window.webkitAudioContext)();
      src = ac.createMediaStreamSource(stream); node = ac.createScriptProcessor(2048, 1, 1); node.onaudioprocess = onAudio;
      const mute = ac.createGain(); mute.gain.value = 0;
      src.connect(node); node.connect(mute); mute.connect(ac.destination);
      T.active = true;
    } catch (e) { T.stop(); }
    T.starting = false; return T.active;
  };
  T.stop = function () {
    try { if (src) src.disconnect(); if (node) node.disconnect(); } catch (e) {}
    if (stream) stream.getTracks().forEach(t => t.stop());
    if (ac) try { ac.close(); } catch (e) {}
    ac = stream = src = node = null; T.active = false; T.speaking = false; S.on = false; S.buf = []; S.pre = [];
  };
  load();
})();
