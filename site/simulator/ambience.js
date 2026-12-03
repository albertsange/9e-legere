// 9e Simulator · web3d prototype: the sound of the walks and of the open world (owner, 3 December 2026;
// docs/OPEN_WORLD_IMMERSION.md §2, phase 1). View layer only: it reads the walk (interlude.js, world.js) and plays
// sound; it changes no rule of the game.
//
// - Footsteps: every pace of every man, on the ground under his file (gravel or earth on the roads, grass, the forest
//   floor, mud in the marsh, planks on a bridge or a causeway, cobbles in a street, water at a ford). In closed order
//   (Serrez vos rangs) the company steps together, one tramp a pace; at the pas de route each man keeps his own step,
//   and a file closing up steps at its own speed. Marking time is a pace as well. The officers and sergeants (cadre.js)
//   step on their own, in boots. The drill levels keep the web game's SFX.step.
// - Ambience by place, mixed by distance from the point the camera looks at (a gain and a stereo pan for every
//   source): forest, meadow, crickets in the afternoon, night, the dawn chorus, marsh, river, mill weir, village or
//   town (voices, a dog, the blacksmith, the church bell for the Angelus, from the church itself, a rooster at dawn), camps
//   (the fire, the men talking, a fiddle in the evening), the beasts at pasture, and the rain. The web game's own
//   wind-and-chirps ambience (SFX.ambientStart) is kept for the drill levels and paused on a walk.
// - Sounds: every sound is a file of audio/amb/ named in MANIFEST (Opus .ogg, with an .mp3 for a browser that cannot
//   decode Opus, as audio/menu.*). A file that is not there is replaced by a synthesised sound of the same kind, so a
//   file dropped in later is used at once (the list of wanted files is in README.md).
// - Everything goes through the sound effects' master gain (SFX.graph(), index.html): the switch and the volume of
//   Configuració → Àudio, and «?mute=1», apply as to every other sound.
(() => {
  'use strict';
  const DIR = 'audio/amb/';
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const R = Math.random;
  const rr = (a, b) => a + R() * (b - a);
  const pick = a => a[Math.floor(R() * a.length)];

  // ---------------------------------------------------------------------------------------------------------------
  // THE MANIFEST: one line per sound. file: the name in audio/amb/ (without .ogg / .mp3); type: 'step' (one footfall,
  // the file holds `slices` footfalls `every` s apart and one is played at random), 'bed' (a loop) or 'shot' (played
  // whole); gain: its level in the mix; dur: the length of the file in seconds; what: the sound to make.
  // ---------------------------------------------------------------------------------------------------------------
  const MANIFEST = {
    step_gravel: { file: 'step_gravel', type: 'step', slices: 8, every: 0.5, gain: 1.0, dur: 4, what: 'One man in hobnailed shoes walking on a gravel road: 8 single footfalls, one every 0.5 s, dry, close' },
    step_earth:  { file: 'step_earth',  type: 'step', slices: 8, every: 0.5, gain: 1.0, dur: 4, what: 'The same on a beaten earth farm track' },
    step_grass:  { file: 'step_grass',  type: 'step', slices: 8, every: 0.5, gain: 1.0, dur: 4, what: 'The same on short meadow grass' },
    step_leaves: { file: 'step_leaves', type: 'step', slices: 8, every: 0.5, gain: 1.0, dur: 4, what: 'The same on a forest floor of dry leaves and twigs' },
    step_mud:    { file: 'step_mud',    type: 'step', slices: 8, every: 0.5, gain: 1.0, dur: 4, what: 'The same in deep wet mud: squelch and suck' },
    step_wood:   { file: 'step_wood',   type: 'step', slices: 8, every: 0.5, gain: 1.0, dur: 4, what: 'The same on the wooden planks of a bridge or a causeway: hollow' },
    step_cobble: { file: 'step_cobble', type: 'step', slices: 8, every: 0.5, gain: 1.0, dur: 4, what: 'The same on the cobbles of a town street' },
    step_water:  { file: 'step_water',  type: 'step', slices: 8, every: 0.5, gain: 1.0, dur: 4, what: 'The same wading through shallow water at a ford: splash' },
    bed_forest:   { file: 'forest_day',   type: 'bed', gain: 0.55, dur: 29.5, what: 'Broadleaf forest by day: wind in the leaves, distant songbirds, no single loud call' },
    bed_meadow:   { file: 'meadow_day',   type: 'bed', gain: 0.40, dur: 29.5, what: 'Open fields by day: a light breeze in the grass, very distant birds' },
    bed_crickets: { file: 'crickets_day', type: 'bed', gain: 0.30, dur: 29.5, what: 'A summer afternoon in a field: grasshoppers and crickets, steady' },
    bed_night:    { file: 'night',        type: 'bed', gain: 0.45, dur: 29.5, what: 'Countryside at night: crickets, a soft breeze, nothing else' },
    bed_dawn:     { file: 'dawn_chorus',  type: 'bed', gain: 0.50, dur: 29.5, what: 'The dawn chorus in a wood: many songbirds at once' },
    bed_marsh:    { file: 'marsh',        type: 'bed', gain: 0.55, dur: 29.5, what: 'A marsh: a chorus of frogs, reeds rustling in the wind' },
    bed_river:    { file: 'river',        type: 'bed', gain: 0.60, dur: 29.5, what: 'A small river running over stones, heard from its bank' },
    bed_weir:     { file: 'weir',         type: 'bed', gain: 0.70, dur: 29.5, what: 'Water rushing over a mill weir, close' },
    bed_village:  { file: 'village',      type: 'bed', gain: 0.45, dur: 29.5, what: 'An 18th-century village street: a murmur of voices (French or Flemish, unintelligible), no modern sound' },
    bed_fire:     { file: 'campfire',     type: 'bed', gain: 0.75, dur: 29.5, what: 'A wood campfire crackling, close' },
    bed_talk:     { file: 'camp_talk',    type: 'bed', gain: 0.40, dur: 29.5, what: 'Soldiers talking quietly round a fire, unintelligible French, an occasional laugh' },
    bed_rain:     { file: 'rain',         type: 'bed', gain: 0.50, dur: 29.5, what: 'Steady light rain on grass and leaves' },
    bed_wind:     { file: 'wind',         type: 'bed', gain: 0.30, dur: 29.5, what: 'Wind over open country, gusty, no trees nearby' },
    lark:       { file: 'lark',       type: 'shot', gain: 0.30, dur: 5.5, what: 'A skylark singing high above a field' },
    blackbird:  { file: 'blackbird',  type: 'shot', gain: 0.40, dur: 2.7, what: 'One blackbird song phrase in a wood' },
    chaffinch:  { file: 'chaffinch',  type: 'shot', gain: 0.40, dur: 2.35, what: 'One chaffinch song' },
    woodpecker: { file: 'woodpecker', type: 'shot', gain: 0.45, dur: 1.05, what: 'A great spotted woodpecker drumming on a trunk' },
    cuckoo:     { file: 'cuckoo',     type: 'shot', gain: 0.35, dur: 1.2, what: 'A cuckoo calling two or three times, in the distance' },
    owl:        { file: 'owl',        type: 'shot', gain: 0.45, dur: 1.8, what: 'A tawny owl hooting at night' },
    duck:       { file: 'duck',       type: 'shot', gain: 0.40, dur: 2, what: 'A mallard quacking a few times' },
    heron:      { file: 'heron',      type: 'shot', gain: 0.40, dur: 1.8, what: 'A grey heron\'s harsh call' },
    warbler:    { file: 'warbler',    type: 'shot', gain: 0.35, dur: 3, what: 'A reed warbler chattering in the reeds' },
    dog:        { file: 'dog',        type: 'shot', gain: 0.45, dur: 1.7, what: 'A farm dog barking two or three times, at some distance' },
    smith:      { file: 'smith',      type: 'shot', gain: 0.45, dur: 3.4, what: 'A blacksmith\'s hammer on an anvil: four to six blows' },
    bell:       { file: 'bell',       type: 'shot', gain: 0.28, dur: 5.35, what: 'One strike of a village church bell with its whole decay (struck once for each hour)' },
    rooster:    { file: 'rooster',    type: 'shot', gain: 0.45, dur: 2.5, what: 'A rooster crowing at dawn' },
    fiddle:     { file: 'fiddle',     type: 'shot', gain: 0.35, dur: 10, what: 'A soldier playing a short folk tune on a fiddle, outdoors' },
    cow:        { file: 'cow',        type: 'shot', gain: 0.40, dur: 2.3, what: 'A cow lowing in a meadow' },
    sheep:      { file: 'sheep',      type: 'shot', gain: 0.35, dur: 1.7, what: 'A sheep bleating' },
    hen:        { file: 'hen',        type: 'shot', gain: 0.35, dur: 2.9, what: 'Hens clucking in a farmyard' }
  };
  const VOL = { bed: 0.55, shot: 0.6, step: 0.5 };   // the mix of the three buses

  // ---------------------------------------------------------------------------------------------------------------
  // The audio graph: our buses on the sound effects' master gain (SFX.graph()).
  // ---------------------------------------------------------------------------------------------------------------
  let A = null;                                    // { ac, master, noise, bus: { bed, shot, step } }
  function graph() {
    if (typeof SFX === 'undefined' || !SFX.graph) return null;
    const g = SFX.graph(); if (!g) return null;
    if (A && A.ac === g.ac) return A;
    A = { ac: g.ac, master: g.master, noise: g.noise, bus: {} };
    for (const k in VOL) { const n = g.ac.createGain(); n.gain.value = VOL[k]; n.connect(g.master); A.bus[k] = n; }
    return A;
  }
  // A gain and a stereo pan on a bus: the way every sound goes out.
  function outlet(bus, gain, pan) {
    const ac = A.ac, g = ac.createGain(); g.gain.value = gain;
    if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = clamp(pan || 0, -1, 1); g.connect(p); p.connect(A.bus[bus]); }
    else g.connect(A.bus[bus]);
    return g;
  }

  // ---------------------------------------------------------------------------------------------------------------
  // The files: fetched once, when a walk first needs them; a missing one is synthesised instead.
  // ---------------------------------------------------------------------------------------------------------------
  const FILE = {};                                 // id → { st: 'loading' | 'ok' | 'none', buf }
  function want(id) {
    const e = MANIFEST[id]; if (!e || FILE[id] || !A) return;
    const F = FILE[id] = { st: 'loading', buf: null }, ac = A.ac;
    (async () => {
      for (const ext of ['.ogg', '.mp3']) {
        let r;
        try { r = await fetch(DIR + e.file + ext); } catch (err) { break; }
        if (!r.ok) break;                          // no .ogg: there is no .mp3 either (the .mp3 is only for a browser that cannot decode Opus)
        try { let b = await ac.decodeAudioData(await r.arrayBuffer()); if (e.type === 'bed') b = seamless(ac, b); F.buf = b; F.st = 'ok'; F.url = DIR + e.file + ext; return; } catch (err) { /* try the .mp3 */ }
      }
      F.st = 'none';
    })();
  }
  // A bed file is a seamless loop as encoded, but a lossy codec can leave a small step where its end meets its start:
  // the last 30 ms are crossfaded into the first 30 ms (and dropped), so the loop never clicks.
  function seamless(ac, b) {
    const X = Math.min(Math.floor(0.03 * b.sampleRate), b.length >> 2), N = b.length - X;
    const o = ac.createBuffer(b.numberOfChannels, N, b.sampleRate);
    for (let c = 0; c < b.numberOfChannels; c++) {
      const s = b.getChannelData(c), d = o.getChannelData(c); d.set(s.subarray(0, N));
      for (let i = 0; i < X; i++) { const k = i / X; d[i] = s[i] * Math.sqrt(k) + s[N + i] * Math.sqrt(1 - k); }
    }
    return o;
  }
  const fileBuf = id => FILE[id] && FILE[id].st === 'ok' ? FILE[id].buf : null;

  // ---------------------------------------------------------------------------------------------------------------
  // Synthesis, real time: small node helpers (every node goes to `out`, an outlet).
  // ---------------------------------------------------------------------------------------------------------------
  function nz(out, t, dur, o = {}) {               // a burst of filtered noise
    const { type = 'bandpass', f = 1000, q = 1, gain = 0.2, attack = 0.002, f1 } = o, ac = A.ac;
    const s = ac.createBufferSource(); s.buffer = A.noise;
    const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
    if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(out); s.start(t, R() * 1.5, dur + 0.05);
  }
  function tn(out, t, f0, f1, dur, gain, o = {}) {  // a tone, with a glide, an attack and (optionally) a vibrato
    const { type = 'sine', attack = 0.005, vib = 0, vibF = 6, filt } = o, ac = A.ac;
    const s = ac.createOscillator(); s.type = type; s.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) s.frequency.exponentialRampToValueAtTime(f1, t + dur);
    if (vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = vibF; lg.gain.value = f0 * vib; l.connect(lg); lg.connect(s.frequency); l.start(t); l.stop(t + dur + 0.05); }
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let last = s;
    for (const [ty, f, q] of filt || []) { const fl = ac.createBiquadFilter(); fl.type = ty; fl.frequency.value = f; fl.Q.value = q; last.connect(fl); last = fl; }
    last.connect(g); g.connect(out); s.start(t); s.stop(t + dur + 0.05);
  }
  const chirp = (out, t, f0, f1, dur, g) => tn(out, t, f0, f1, dur, g, { attack: Math.min(0.01, dur / 4) });

  // one footfall on each ground (boot: an officer's or a sergeant's boot, heavier, with a heel)
  const FALL = {
    gravel(o, t, g, b) { nz(o, t, 0.07, { type: 'lowpass', f: b ? 150 : 180, q: 0.7, gain: 0.5 * g * (b ? 1.4 : 1) }); const n = 5 + (R() * 4 | 0); for (let i = 0; i < n; i++) nz(o, t + R() * 0.07, rr(0.012, 0.026), { f: rr(2400, 5200), q: 2, gain: 0.2 * g }); },
    earth(o, t, g, b) { nz(o, t, 0.08, { type: 'lowpass', f: b ? 180 : 220, q: 0.7, gain: 0.6 * g * (b ? 1.4 : 1) }); nz(o, t + 0.01, 0.06, { f: 700, q: 0.8, gain: 0.18 * g, attack: 0.01 }); },
    grass(o, t, g, b) { nz(o, t, 0.13, { type: 'highpass', f: 2600, q: 0.6, gain: 0.16 * g, attack: 0.03 }); nz(o, t, 0.06, { type: 'lowpass', f: 160, q: 0.7, gain: 0.32 * g * (b ? 1.4 : 1) }); },
    leaves(o, t, g, b) { const n = 6 + (R() * 5 | 0); for (let i = 0; i < n; i++) nz(o, t + R() * 0.12, rr(0.008, 0.02), { f: rr(3500, 7000), q: 3, gain: 0.16 * g }); nz(o, t, 0.12, { type: 'highpass', f: 3000, gain: 0.08 * g, attack: 0.02 }); nz(o, t, 0.06, { type: 'lowpass', f: 170, gain: 0.35 * g * (b ? 1.4 : 1) }); },
    mud(o, t, g, b) { nz(o, t, 0.17, { f: 900, f1: 280, q: 1.2, gain: 0.4 * g, attack: 0.02 }); tn(o, t + 0.05, 160, 70, 0.12, 0.12 * g); nz(o, t, 0.07, { type: 'lowpass', f: 120, gain: 0.35 * g * (b ? 1.3 : 1) }); },
    wood(o, t, g, b) { const f = rr(190, 240) * (b ? 0.9 : 1); tn(o, t, f, f * 0.9, 0.13, 0.4 * g, { type: 'triangle', attack: 0.002 }); tn(o, t, f * 2.1, f * 2, 0.07, 0.1 * g, { attack: 0.002 }); nz(o, t, 0.02, { f: 1500, q: 2, gain: 0.25 * g }); nz(o, t, 0.06, { type: 'lowpass', f: 150, gain: 0.3 * g }); },
    cobble(o, t, g, b) { nz(o, t, 0.02, { type: 'highpass', f: 2500, gain: 0.3 * g, attack: 0.001 }); nz(o, t, 0.04, { f: 1200, q: 3, gain: 0.3 * g }); nz(o, t, 0.05, { type: 'lowpass', f: 200, gain: 0.35 * g * (b ? 1.4 : 1) }); if (b) tn(o, t + 0.005, 3100, 3000, 0.02, 0.05 * g); },
    water(o, t, g) { nz(o, t, 0.25, { f: 1500, q: 0.6, gain: 0.4 * g, attack: 0.02 }); for (let i = 0; i < 3; i++) { const f = rr(500, 1300); tn(o, t + R() * 0.2, f, f * 1.5, 0.03, 0.06 * g); } nz(o, t, 0.08, { type: 'lowpass', f: 150, gain: 0.2 * g }); }
  };

  // the calls, songs and noises (each returns nothing; `o` is its outlet, `t` its start)
  const SHOT = {
    lark(o, t) { let s = t; const end = t + rr(3.5, 5.5); while (s < end) { if (R() < 0.25) { const f = rr(3000, 4500); for (let k = 0; k < 4; k++) chirp(o, s + k * 0.03, f, f * 1.08, 0.025, 0.08); s += 0.15; } else { const f = rr(2500, 4800); chirp(o, s, f, f * rr(0.8, 1.3), rr(0.04, 0.07), rr(0.05, 0.1)); s += rr(0.05, 0.09); } } },
    blackbird(o, t) { let s = t; const n = 4 + (R() * 3 | 0); for (let i = 0; i < n; i++) { const f = rr(1500, 2500), d = rr(0.12, 0.25); tn(o, s, f, f * rr(0.85, 1.2), d, 0.12, { attack: 0.02, vib: 0.02, vibF: 18 }); s += d + rr(0.02, 0.06); } for (let k = 0; k < 6; k++) chirp(o, s + k * 0.04, rr(4000, 6000), rr(3500, 6500), 0.03, 0.05); },
    chaffinch(o, t) { let s = t; for (let i = 0; i < 10; i++) { const f = 4200 - i * 160; chirp(o, s, f, f * 0.9, 0.05, 0.09); s += 0.065; } chirp(o, s + 0.02, 2600, 3600, 0.08, 0.1); chirp(o, s + 0.12, 3800, 2200, 0.18, 0.11); },
    woodpecker(o, t) { const n = 12 + (R() * 7 | 0); let s = t, d = 0.055; for (let i = 0; i < n; i++) { const g = 0.35 * (1 - i / n * 0.6); nz(o, s, 0.02, { f: rr(900, 1200), q: 4, gain: g }); tn(o, s, 620, 560, 0.025, g * 0.3); s += d; d *= 0.985; } },
    cuckoo(o, t) { const n = 2 + (R() * 2 | 0); for (let i = 0; i < n; i++) { const s = t + i * 1.0; tn(o, s, 690, 670, 0.26, 0.2, { attack: 0.03 }); tn(o, s + 0.36, 560, 540, 0.34, 0.18, { attack: 0.03 }); } },
    owl(o, t) { tn(o, t, 500, 420, 0.55, 0.2, { attack: 0.08 }); const s = t + 1.7; for (let i = 0; i < 3; i++) tn(o, s + i * 0.17, 440, 420, 0.12, 0.13, { attack: 0.02 }); tn(o, s + 0.6, 450, 400, 1.1, 0.18, { attack: 0.06, vib: 0.035, vibF: 6.5 }); },
    duck(o, t) { const n = 3 + (R() * 3 | 0), f = rr(260, 320); for (let i = 0; i < n; i++) tn(o, t + i * rr(0.18, 0.26), f, f * 0.78, 0.15, 0.18 * (1 - i * 0.12), { type: 'sawtooth', attack: 0.006, filt: [['bandpass', 1100, 2.5]] }); },
    heron(o, t) { tn(o, t, 400, 250, 0.45, 0.22, { type: 'sawtooth', attack: 0.01, vib: 0.12, vibF: 55, filt: [['bandpass', 900, 1.2]] }); },
    warbler(o, t) { let s = t; const end = t + rr(2, 3.2), notes = [2200, 2700, 3100, 3800, 2500]; while (s < end) { const f = pick(notes) * rr(0.95, 1.05), k = 2 + (R() * 2 | 0); for (let i = 0; i < k; i++) { chirp(o, s, f, f * rr(0.85, 1.15), 0.04, 0.08); s += 0.06; } s += rr(0.02, 0.1); } },
    dog(o, t) { const n = 2 + (R() * 2 | 0), f = rr(320, 480); for (let i = 0; i < n; i++) { const s = t + i * rr(0.28, 0.4); tn(o, s, f, f * 0.7, 0.15, 0.25, { type: 'sawtooth', attack: 0.006, filt: [['bandpass', 750, 1.5]] }); nz(o, s, 0.12, { f: 900, q: 1, gain: 0.12, attack: 0.005 }); } },
    smith(o, t) { const n = 4 + (R() * 3 | 0), f = rr(850, 1000); for (let i = 0; i < n; i++) { const s = t + i * rr(0.42, 0.5); for (const [k, d, g] of [[1, 0.6, 0.14], [2.76, 0.4, 0.09], [5.4, 0.25, 0.06], [8.9, 0.15, 0.04]]) tn(o, s, f * k, f * k, d, g, { attack: 0.001 }); nz(o, s, 0.012, { type: 'highpass', f: 3000, gain: 0.2, attack: 0.001 }); if (R() < 0.5) for (const k of [1, 2.76]) tn(o, s + 0.17, f * k, f * k, 0.2, 0.04, { attack: 0.001 }); } },
    bell(o, t, f0 = 330) { for (const [k, d, g] of [[0.5, 4.5, 0.12], [1, 3.5, 0.16], [1.2, 2.8, 0.1], [1.5, 2.2, 0.07], [2, 2, 0.12], [2.5, 1.2, 0.05], [3, 0.9, 0.04]]) tn(o, t, f0 * k, f0 * k * 0.999, d, g, { attack: 0.002 }); nz(o, t, 0.04, { f: 2000, q: 1, gain: 0.08, attack: 0.001 }); },
    rooster(o, t) { const F = [['bandpass', 1000, 2], ['lowpass', 2500, 0.7]]; tn(o, t, 600, 700, 0.12, 0.18, { type: 'sawtooth', filt: F }); tn(o, t + 0.16, 700, 820, 0.12, 0.2, { type: 'sawtooth', filt: F }); tn(o, t + 0.32, 820, 900, 0.2, 0.22, { type: 'sawtooth', filt: F }); tn(o, t + 0.58, 950, 700, 0.8, 0.22, { type: 'sawtooth', attack: 0.03, vib: 0.03, vibF: 9, filt: F }); },
    fiddle(o, t) { const S = [293.7, 329.6, 370, 392, 440, 493.9, 587.3], tune = [4, 4, 5, 4, 3, 2, 1, 2, 3, 4, 2, 0, 1, 2, 4, 3, 2, 1, 0]; let s = t, i = 0;
      for (const n of tune) { const d = i % 4 === 3 ? 0.5 : 0.26; tn(o, s, S[n], S[n], d * 0.95, 0.07, { type: 'sawtooth', attack: 0.04, vib: 0.006, vibF: 5.5, filt: [['bandpass', 1000, 0.8], ['lowpass', 3500, 0.7]] }); s += d; i++; } },
    cow(o, t) { const f = rr(105, 125); tn(o, t, f, f * 1.15, 1.5, 0.25, { type: 'sawtooth', attack: 0.15, filt: [['bandpass', 500, 1.2], ['lowpass', 1200, 0.7]] }); },
    sheep(o, t) { const f = rr(230, 290); tn(o, t, f, f * 0.95, 0.75, 0.2, { type: 'sawtooth', attack: 0.04, vib: 0.08, vibF: 8, filt: [['bandpass', 900, 1.5], ['lowpass', 2500, 0.7]] }); },
    hen(o, t) { const n = 3 + (R() * 4 | 0); let s = t; for (let i = 0; i < n; i++) { tn(o, s, 420, 350, 0.06, 0.14, { type: 'sawtooth', filt: [['bandpass', 1100, 2]] }); s += rr(0.15, 0.3); } tn(o, s, 500, 450, 0.3, 0.14, { type: 'sawtooth', attack: 0.02, filt: [['bandpass', 1200, 2]] }); }
  };

  // ---------------------------------------------------------------------------------------------------------------
  // Synthesis, offline: each bed is rendered once into a loop of LOOP s (at 22 050 Hz; its end crossfaded into its start).
  // ---------------------------------------------------------------------------------------------------------------
  const SR = 22050, LOOP = 12, XF = 1;
  function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function bq(type, f, q) {                       // a biquad (RBJ), one sample at a time
    let b0, b1, b2, a1, a2, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    const set = (f, q) => { const w = TAU * Math.min(f, SR * 0.45) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al;
      if (type === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; } else if (type === 'hp') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; } else { b0 = al; b1 = 0; b2 = -al; }
      b0 /= a0; b1 /= a0; b2 /= a0; a1 = -2 * c / a0; a2 = (1 - al) / a0; };
    set(f, q);
    const run = x => { const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
    run.set = set; return run;
  }
  function vn(r, rate) {                          // smooth value noise in [0, 1], `rate` new values a second
    const n = Math.ceil((LOOP + XF) * rate) + 3, v = []; for (let i = 0; i < n; i++) v.push(r());
    return t => { const x = t * rate, i = Math.floor(x), k = x - i, s = (1 - Math.cos(k * Math.PI)) / 2; return v[i] * (1 - s) + v[i + 1] * s; };
  }
  // sparse events (chirps, croaks, crackles) added into the buffer: f(t0) puts one in, at about `rate` a second
  function events(r, rate, f) { let t = r() / rate; const end = LOOP + XF - 0.5; while (t < end) { f(t); t += -Math.log(1 - r() * 0.999) / rate; } }
  function addTone(buf, t0, dur, f0, f1, g, r, o = {}) {   // a short tone into the buffer (sine, or a richer wave)
    const i0 = Math.floor(t0 * SR), n = Math.floor(dur * SR), at = Math.max(1, Math.floor((o.attack || 0.004) * SR)); let ph = r ? r() * TAU : 0;
    for (let i = 0; i < n && i0 + i < buf.length; i++) {
      const k = i / n, f = f0 * Math.pow(f1 / f0, k); ph += TAU * f / SR;
      const env = Math.min(1, i / at) * Math.pow(1 - k, o.decay || 1.5);
      const w = o.wave === 'rich' ? Math.sin(ph) + 0.5 * Math.sin(2 * ph) + 0.3 * Math.sin(3 * ph) : Math.sin(ph);
      buf[i0 + i] += w * g * env * (o.am ? 0.5 + 0.5 * Math.sin(TAU * o.am * i / SR) : 1);
    }
  }
  const birdsInto = (buf, r, rate, gain, lo = 2200, hi = 5000) => events(r, rate, t => {
    const n = 1 + Math.floor(r() * 4), f = lo + r() * (hi - lo);
    for (let k = 0; k < n; k++) addTone(buf, t + k * (0.06 + r() * 0.05), 0.04 + r() * 0.05, f * (0.9 + r() * 0.2), f * (0.75 + r() * 0.6), gain * (0.4 + r() * 0.6), r);
  });
  function babble(buf, r, voices, gain, base) {    // unintelligible talk: voices with syllables through two formants each
    for (let v = 0; v < voices; v++) {
      const f0 = base[0] + r() * (base[1] - base[0]), F1 = bq('bp', 600, 3), F2 = bq('bp', 1500, 4), pv = vn(r, 2.5), g = gain * (0.5 + r() * 0.5);
      let t = r() * 2, ph = 0;
      while (t < LOOP + XF) {
        const on = 0.8 + r() * 2.5;
        for (let s = t; s < Math.min(t + on, LOOP + XF); ) {
          const d = 0.12 + r() * 0.16, a = 0.4 + r() * 0.6, i0 = Math.floor(s * SR), n = Math.floor(d * SR);
          F1.set(300 + r() * 600, 3); F2.set(1000 + r() * 1400, 4);
          for (let i = 0; i < n && i0 + i < buf.length; i++) {
            const tt = (i0 + i) / SR, f = f0 * (0.85 + 0.3 * pv(tt)); ph += f / SR; if (ph > 1) ph -= 1;
            const src = 2 * ph - 1, e = Math.sin(Math.PI * i / n);
            buf[i0 + i] += (F1(src) + 0.6 * F2(src)) * e * e * a * g;
          }
          s += d + (r() < 0.2 ? 0.1 + r() * 0.2 : 0.01);
        }
        t += on + 0.3 + r() * 1.8;
      }
    }
  }
  const BED = {
    forest(b, r) { const L = bq('bp', 2200, 0.6), Lo = bq('lp', 250, 0.7), gu = vn(r, 0.25), fl = vn(r, 6);
      for (let i = 0; i < b.length; i++) { const t = i / SR, g = gu(t), x = r() * 2 - 1; b[i] = L(x) * (0.25 + 0.75 * g * g) * (0.7 + 0.3 * fl(t)) * 0.9 + Lo(x) * 0.5 * (0.4 + 0.6 * g); }
      birdsInto(b, r, 1.4, 0.05); },
    meadow(b, r) { const L = bq('lp', 500, 0.7), H = bq('hp', 3000, 0.7), gu = vn(r, 0.2);
      for (let i = 0; i < b.length; i++) { const t = i / SR, g = gu(t), x = r() * 2 - 1; b[i] = L(x) * 0.6 * (0.3 + 0.7 * g) + H(x) * 0.08 * g; }
      birdsInto(b, r, 0.5, 0.03); },
    crickets(b, r) { for (let c = 0; c < 6; c++) { const f = 4000 + r() * 1200, P = 0.35 + r() * 0.35, g = 0.08 + r() * 0.12; for (let t = r() * P; t < LOOP + XF - 0.2; t += P * (0.95 + r() * 0.1)) for (let k = 0; k < 3; k++) addTone(b, t + k * 0.025, 0.013, f, f, g, r, { attack: 0.002, decay: 0.5 }); } },
    night(b, r) { const L = bq('lp', 300, 0.7), gu = vn(r, 0.15);
      for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] = L(r() * 2 - 1) * 0.35 * (0.3 + 0.7 * gu(t)) + Math.sin(TAU * 2650 * t) * (0.5 + 0.5 * Math.sin(TAU * 42 * t)) * 0.025; }
      for (let c = 0; c < 7; c++) { const f = 2900 + r() * 800, P = 0.7 + r() * 0.5, g = 0.05 + r() * 0.1; for (let t = r() * P; t < LOOP + XF - 0.2; t += P * (0.95 + r() * 0.1)) for (let k = 0; k < 2; k++) addTone(b, t + k * 0.03, 0.018, f, f, g, r, { attack: 0.002, decay: 0.5 }); } },
    dawn(b, r) { const L = bq('bp', 2200, 0.6), gu = vn(r, 0.25); for (let i = 0; i < b.length; i++) b[i] = L(r() * 2 - 1) * 0.15 * gu(i / SR); birdsInto(b, r, 9, 0.12, 1800, 6000);
      events(r, 1.2, t => { const f = 1600 + r() * 900; for (let k = 0; k < 4; k++) addTone(b, t + k * 0.2, 0.17, f * (0.9 + r() * 0.3), f * (0.8 + r() * 0.4), 0.1, r, { attack: 0.02 }); }); },
    marsh(b, r) { const H = bq('hp', 3500, 0.7), gu = vn(r, 0.3); for (let i = 0; i < b.length; i++) b[i] = H(r() * 2 - 1) * 0.1 * gu(i / SR);
      for (let fr = 0; fr < 8; fr++) { const f = 280 + r() * 380, g = 0.06 + r() * 0.12, sp = 0.03 + r() * 0.015; events(r, 0.6 + r() * 0.8, t => { const n = 3 + Math.floor(r() * 4); for (let k = 0; k < n; k++) addTone(b, t + k * sp, 0.016, f, f * 0.95, g, r, { wave: 'rich', attack: 0.002, decay: 1 }); }); } },
    river(b, r) { const B = bq('bp', 700, 0.5), L = bq('lp', 200, 0.7), H = bq('hp', 3000, 0.7), m = vn(r, 5), m2 = vn(r, 9);
      for (let i = 0; i < b.length; i++) { const t = i / SR, x = r() * 2 - 1; b[i] = B(x) * 0.6 * (0.6 + 0.4 * m(t)) + L(x) * 0.4 + H(x) * 0.1 * m2(t); }
      events(r, 22, t => { const f = 300 + r() * 1300; addTone(b, t, 0.025, f, f * 1.4, 0.04 + r() * 0.08, r, { attack: 0.002 }); }); },
    weir(b, r) { const L = bq('lp', 3000, 0.7), Lo = bq('lp', 300, 0.7), B = bq('bp', 1200, 0.7), m = vn(r, 3);
      for (let i = 0; i < b.length; i++) { const x = r() * 2 - 1; b[i] = L(x) * 0.5 + Lo(x) * 0.6 + B(x) * 0.35 * (0.8 + 0.2 * m(i / SR)); } },
    village(b, r) { babble(b, r, 7, 0.22, [110, 250]); const L = bq('lp', 1800, 0.7), Lo = bq('lp', 400, 0.7); for (let i = 0; i < b.length; i++) b[i] = L(b[i]) + Lo(r() * 2 - 1) * 0.06; },
    talk(b, r) { babble(b, r, 3, 0.25, [90, 140]); const L = bq('lp', 2000, 0.7); for (let i = 0; i < b.length; i++) b[i] = L(b[i]); },
    fire(b, r) { const L = bq('lp', 180, 0.7), H = bq('hp', 4000, 0.7), m = vn(r, 2);
      for (let i = 0; i < b.length; i++) { const x = r() * 2 - 1; b[i] = L(x) * 0.5 * (0.5 + 0.5 * m(i / SR)) + H(x) * 0.03; }
      const grain = (t, len, f, g) => { const F = bq('bp', f, 1.5), i0 = Math.floor(t * SR), n = Math.max(2, Math.floor(len * SR)); for (let i = 0; i < n && i0 + i < b.length; i++) b[i0 + i] += F(r() * 2 - 1) * g * Math.pow(1 - i / n, 2); };
      events(r, 14, t => grain(t, 0.002 + r() * 0.005, 2000 + r() * 3000, 0.4 + r() * 0.6));
      events(r, 1.5, t => grain(t, 0.01 + r() * 0.012, 700 + r() * 900, 0.8 + r() * 0.6)); },
    rain(b, r) { const H = bq('hp', 1500, 0.7), L = bq('lp', 500, 0.7), m = vn(r, 1);
      for (let i = 0; i < b.length; i++) { const x = r() * 2 - 1; b[i] = H(x) * 0.35 * (0.85 + 0.15 * m(i / SR)) + L(x) * 0.15; }
      events(r, 25, t => { const f = 1500 + r() * 2500; addTone(b, t, 0.015, f, f * 0.9, 0.02 + r() * 0.04, r, { attack: 0.001 }); }); },
    wind(b, r) { const L = bq('lp', 350, 0.7), W = bq('bp', 600, 6), gu = vn(r, 0.2);
      for (let i = 0; i < b.length; i++) { const g = gu(i / SR), x = r() * 2 - 1; b[i] = L(x) * 0.7 * (0.2 + 0.8 * g * g) + W(x) * 0.15 * g; } }
  };
  const SYN = {};                                  // id → AudioBuffer (rendered)
  function synthBed(id) {
    if (SYN[id]) return SYN[id];
    const key = id.slice(4), f = BED[key]; if (!f) return null;
    const N = LOOP * SR, X = XF * SR, b = new Float32Array(N + X), r = rng(7 + key.length * 131 + key.charCodeAt(0));
    f(b, r);
    for (let i = 0; i < X; i++) { const k = i / X; b[i] = b[i] * k + b[N + i] * (1 - k); }   // the end crossfaded into the start: a seamless loop
    let s = 0; for (let i = 0; i < N; i++) s += b[i] * b[i];
    const g = 0.18 / Math.max(1e-6, Math.sqrt(s / N));                                       // every bed at the same loudness (RMS 0.18); the manifest's gain mixes them
    const buf = A.ac.createBuffer(1, N, SR), d = buf.getChannelData(0);
    for (let i = 0; i < N; i++) d[i] = clamp(b[i] * g, -1, 1);
    return (SYN[id] = buf);
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Playing a sound: from its file if there is one, otherwise synthesised.
  // ---------------------------------------------------------------------------------------------------------------
  const LOG = { steps: 0, tramps: 0, boots: 0, shots: {}, surf: {}, file: 0, synth: 0 };
  function playStep(surf, t, gain, pan, boot) {
    const id = 'step_' + surf, e = MANIFEST[id], out = outlet('step', gain * e.gain * (boot ? 1.25 : 1), pan), buf = fileBuf(id);
    LOG.steps++; LOG.surf[surf] = (LOG.surf[surf] || 0) + 1; if (boot) LOG.boots++;
    if (buf) {
      const s = A.ac.createBufferSource(); s.buffer = buf; s.playbackRate.value = (boot ? 0.9 : 1) * rr(0.93, 1.07); s.connect(out);
      const k = Math.floor(R() * e.slices); s.start(t, k * e.every, e.every); LOG.file++;
    } else { FALL[surf](out, t, 1, boot); LOG.synth++; }
  }
  function playShot(id, t, gain, pan, arg) {
    const e = MANIFEST[id], out = outlet('shot', gain * e.gain, pan), buf = fileBuf(id);
    LOG.shots[id] = (LOG.shots[id] || 0) + 1;
    if (buf) { const s = A.ac.createBufferSource(); s.buffer = buf; s.playbackRate.value = rr(0.96, 1.04); s.connect(out); s.start(t); LOG.file++; }
    else { SHOT[id](out, t, arg); LOG.synth++; }
  }
  // the beds: one looping voice per kind, its gain and pan set on every tick
  const BEDS = {};                                 // id → { src, g, p, from: 'file' | 'synth', idle }
  function bedSet(id, level, pan) {
    let b = BEDS[id];
    const buf = fileBuf(id), from = buf ? 'file' : 'synth';
    if (b && b.from !== from && FILE[id] && FILE[id].st === 'ok') { bedStop(id); b = null; }   // a file has arrived: it takes over
    if (!b) {
      if (level < 0.002) return;
      const B = buf || synthBed(id); if (!B) return;
      const ac = A.ac, src = ac.createBufferSource(); src.buffer = B; src.loop = true;
      const g = ac.createGain(); g.gain.value = 0;
      const p = ac.createStereoPanner ? ac.createStereoPanner() : null;
      src.connect(g); if (p) { g.connect(p); p.connect(A.bus.bed); } else g.connect(A.bus.bed);
      src.start(ac.currentTime, R() * B.duration);
      b = BEDS[id] = { src, g, p, from, idle: 0 };
    }
    const t = A.ac.currentTime, e = MANIFEST[id];
    b.g.gain.setTargetAtTime(level * e.gain, t, 0.6);
    if (b.p) b.p.pan.setTargetAtTime(clamp(pan, -1, 1), t, 0.4);
    b.level = level; b.idle = level < 0.002 ? b.idle + 1 : 0;
    if (b.idle > 50) bedStop(id);                  // silent for about ten seconds: let it go
  }
  function bedStop(id) { const b = BEDS[id]; if (!b) return; try { b.src.stop(); } catch (e) {} b.src.disconnect(); delete BEDS[id]; }
  function bedsOff(fade) { for (const id in BEDS) { if (fade && A) { BEDS[id].g.gain.setTargetAtTime(0, A.ac.currentTime, 0.5); const b = BEDS[id]; setTimeout(() => { try { b.src.stop(); } catch (e) {} }, 3000); delete BEDS[id]; } else bedStop(id); } }

  // ---------------------------------------------------------------------------------------------------------------
  // The country round the column: what is where (built once per walk, from the walk's own data).
  // ---------------------------------------------------------------------------------------------------------------
  const CELL = 40;
  function Grid() { const m = new Map(); return {
    add(it, x0, y0, x1, y1) { for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) { const k = i * 100003 + j; let a = m.get(k); if (!a) m.set(k, a = []); a.push(it); } },
    near(x, y, r) { const out = new Set(); for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((y - r) / CELL); j <= Math.floor((y + r) / CELL); j++) { const a = m.get(i * 100003 + j); if (a) for (const it of a) out.add(it); } return out; } }; }
  const segD = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1, k = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / L, 0, 1); return Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k); };
  const inPoly = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const segX = (p, q, r, s) => { const d = (q[0] - p[0]) * (s[1] - r[1]) - (q[1] - p[1]) * (s[0] - r[0]); if (Math.abs(d) < 1e-9) return null;
    const u = ((r[0] - p[0]) * (s[1] - r[1]) - (r[1] - p[1]) * (s[0] - r[0])) / d, v = ((r[0] - p[0]) * (q[1] - p[1]) - (r[1] - p[1]) * (q[0] - p[0])) / d;
    return u >= 0 && u <= 1 && v >= 0 && v <= 1 ? [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u] : null; };
  function addLine(G, pts, o) { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], it = Object.assign({ a, b }, o); G.add(it, Math.min(a[0], b[0]) - 2, Math.min(a[1], b[1]) - 2, Math.max(a[0], b[0]) + 2, Math.max(a[1], b[1]) + 2); } }
  const HALF = { main: 3.0, lane: 2.3, track: 2.0, path: 1.2 };   // m: half the width of each kind of way, and a little

  let C = null;                                    // the country of the walk being played
  function country() {
    const IL = window.INTERLUDE, g = IL && IL.g; if (!g || !level) return null;
    if (C && C.g === g && C.level === level) return C;
    const c = C = { g, level, roads: Grid(), streets: Grid(), waters: Grid(), cross: [], woods: [], marsh: [], towns: [], churches: [], fires: [], weirs: [], beasts: [], farms: [], road: !g.open };
    if (g.open) {
      const D = g.D;
      for (const r of g.roads || D.roads) addLine(c.roads, r.pts, { half: HALF[r.kind] || 2.3, kind: r.kind });
      for (const S of D.streets || []) addLine(c.streets, S.pts, { half: 6 });
      for (const w of D.waters || []) {
        if (w.sea) continue;
        let P = w.pts; if (w.sine) { const S = w.sine; P = []; for (let y = -60; y <= D.h + 60; y += 4) P.push([S.x + S.amp * Math.sin(y / S.per + S.ph), y]); }
        addLine(c.waters, P, { half: (w.width || 4) / 2, w: w.width || 4 });
        let br = w.bridges, fo = w.fords;
        if (!br && !fo) { br = []; fo = []; for (const r of g.roads || D.roads) for (let i = 1; i < r.pts.length; i++) for (let j = 1; j < P.length; j++) { const X = segX(r.pts[i - 1], r.pts[i], P[j - 1], P[j]); if (X) (r.kind === 'main' || w.canal ? br : fo).push(X); } }
        for (const p of br || []) c.cross.push({ x: p[0], y: p[1], r: (w.width || 4) / 2 + 2.5, surf: 'wood' });
        for (const p of fo || []) c.cross.push({ x: p[0], y: p[1], r: (w.width || 4) / 2 + 1.5, surf: 'water' });
      }
      for (const [x, y, rx, ry] of D.woods || []) c.woods.push({ x, y, rx, ry });
      for (const P of D.marsh || []) { let x = 0, y = 0; for (const p of P) { x += p[0]; y += p[1]; } c.marsh.push({ P, x: x / P.length, y: y / P.length }); }
      for (const p of D.places || []) if (p.k === 'town') c.towns.push({ x: p.x, y: p.y, r: Math.min(40, p.r || 30), f0: 280 + (Math.abs(p.x * 7 + p.y * 13) % 120) });
      for (const S of D.streets || []) { const [a, b] = S.pts, x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; if (!c.towns.some(t => Math.hypot(t.x - x, t.y - y) < 40)) c.towns.push({ x, y, r: Math.hypot(b[0] - a[0], b[1] - a[1]) / 2 + 10, f0: 300 + (Math.abs(x * 7 + y * 13) % 100) }); }
      for (const h of D.houses || []) if (!c.towns.some(t => Math.hypot(t.x - h[0], t.y - h[1]) < 60)) c.farms.push({ x: h[0], y: h[1] });
      // the bells ring from the churches themselves (owner, 3 December 2026: they were heard in the open meadows)
      for (const h of D.houses || []) if (h[4] === 'church') c.churches.push({ x: h[0], y: h[1], f0: 290 + (Math.abs(h[0] * 7 + h[1] * 13) % 90) });
    } else {                                       // a walk on one road (buildWalk): the road, its village, its river and bridge
      const P = g.PATH; addLine(c.roads, P.pts, { half: HALF.main, kind: 'main' });
      if (g.sV0 != null) { const a = DRILL.roadAt(P, g.sV0), b = DRILL.roadAt(P, g.sV1), m = DRILL.roadAt(P, (g.sV0 + g.sV1) / 2); addLine(c.streets, [[a.x, a.y], [b.x, b.y]], { half: 6 }); c.towns.push({ x: m.x, y: m.y, r: 25, f0: 310 }); c.churches.push({ x: m.x, y: m.y, f0: 310 }); }
      if (g.RIV) { addLine(c.waters, g.RIV.pts, { half: g.RIV.w / 2, w: g.RIV.w }); c.cross.push({ x: g.RIV.p.x, y: g.RIV.p.y, r: g.RIV.w / 2 + 2.5, surf: 'wood' }); }
      for (const k of ['farm0', 'farm1']) if (g[k] != null) { const p = DRILL.roadAt(P, g[k]); c.farms.push({ x: p.x, y: p.y }); }
      if (g.R && g.R.dest && g.R.dest.kind === 'town') { const p = DRILL.roadAt(P, g.L - 6); c.towns.push({ x: p.x, y: p.y, r: 30, f0: 290 }); }
    }
    for (const p of level.props || []) if (p[0] === 'campfire') c.fires.push({ x: p[1], y: p[2] });
    for (const m of level.mills || []) if (m.k === 'water') c.weirs.push({ x: m.x, y: m.y });
    for (const a of level.animals || []) c.beasts.push(a);
    return c;
  }
  // the ground under a point
  function ground(x, y) {
    const c = C; if (!c) return 'gravel';
    for (const s of c.streets.near(x, y, 7)) if (segD(x, y, s.a, s.b) < s.half) return 'cobble';
    for (const k of c.cross) if (Math.abs(x - k.x) < k.r && Math.abs(y - k.y) < k.r && Math.hypot(x - k.x, y - k.y) < k.r) return k.surf;
    let road = null; for (const s of c.roads.near(x, y, 4)) if (segD(x, y, s.a, s.b) < s.half) { road = s.kind; if (road === 'main' || road === 'lane') break; }
    for (const m of c.marsh) if (inPoly(x, y, m.P)) return road ? 'wood' : 'mud';      // a way across the marsh is a causeway of planks
    if (road) return road === 'main' || road === 'lane' ? 'gravel' : 'earth';
    for (const w of c.woods) { const u = (x - w.x) / w.rx, v = (y - w.y) / w.ry; if (u * u + v * v < 1) return 'leaves'; }
    return 'grass';
  }
  // the nearest of a kind: distance (0 inside an area), and the point to pan to
  function nearWood(x, y) { let best = { d: 1e9, x, y }; for (const w of C.woods) { const dx = x - w.x, dy = y - w.y, q = Math.hypot(dx / w.rx, dy / w.ry); const d = q <= 1 ? 0 : (q - 1) / q * Math.hypot(dx, dy); if (d < best.d) best = { d, x: w.x, y: w.y, w }; } return best; }
  function nearMarsh(x, y) { let best = { d: 1e9, x, y }; for (const m of C.marsh) { if (inPoly(x, y, m.P)) return { d: 0, x: m.x, y: m.y, m }; let d = 1e9; for (let i = 0; i < m.P.length; i++) d = Math.min(d, segD(x, y, m.P[i], m.P[(i + 1) % m.P.length])); if (d < best.d) best = { d, x: m.x, y: m.y, m }; } return best; }
  function nearWater(x, y, r) { let best = { d: 1e9, x, y }; for (const s of C.waters.near(x, y, r)) { const d = Math.max(0, segD(x, y, s.a, s.b) - s.half); if (d < best.d) { const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], L = dx * dx + dy * dy || 1, k = clamp(((x - s.a[0]) * dx + (y - s.a[1]) * dy) / L, 0, 1); best = { d, x: s.a[0] + dx * k, y: s.a[1] + dy * k, w: s.w }; } } return best; }
  function nearPt(list, x, y, r0 = 0) { let best = { d: 1e9, x, y }; for (const p of list) { const d = Math.max(0, Math.hypot(x - p.x, y - p.y) - (p.r != null ? p.r * r0 : 0)); if (d < best.d) best = { d, x: p.x, y: p.y, p }; } return best; }

  // ---------------------------------------------------------------------------------------------------------------
  // The listener: the point the camera looks at, its right on the map, and the camera's distance from it.
  // ---------------------------------------------------------------------------------------------------------------
  const EAR = { x: 0, y: 0, rx: 1, ry: 0, h: 40 };
  function ear() {
    const cv = typeof canvas !== 'undefined' ? canvas : null;
    if (cv && typeof cam !== 'undefined' && typeof M !== 'undefined' && M > 0) { EAR.x = (cam.x + cv.width / 2) / M; EAR.y = (cam.y + cv.height / 2) / M; EAR.h = (cv.height / M / 2) / Math.tan(16 * Math.PI / 180); }
    const ro = typeof rot === 'number' ? rot : 0; EAR.rx = Math.cos(ro); EAR.ry = -Math.sin(ro);   // the screen's right on the map (web3d.js placeCamera)
  }
  const panTo = (x, y, d0 = 6) => { const dx = x - EAR.x, dy = y - EAR.y; return clamp((dx * EAR.rx + dy * EAR.ry) / (Math.hypot(dx, dy) + d0), -0.9, 0.9); };
  // a point sound: heard from the camera (its height counts, so a far view hears the column softly)
  const near3 = (x, y, ref) => { const d = Math.hypot(x - EAR.x, y - EAR.y, EAR.h * 0.5); return ref / (ref + d); };
  // an area or a far source: by the ground distance from the point looked at, `ref` m to half, nothing beyond `max`
  const fall = (d, ref, max) => d >= max ? 0 : (1 / (1 + (d / ref) * (d / ref))) * (1 - d / max);

  // the hour of the walk (the world's clock in the open world)
  const hourNow = () => { let h = level && level.tod ? level.tod() : null; if (h == null || !isFinite(h)) h = 12; return ((h % 24) + 24) % 24; };
  function band(h, a, b, f) {                      // 1 between the hours a and b (round midnight if a > b), fading over f hours
    const len = (b - a + 24) % 24, pos = (h - a + 24) % 24;
    if (pos <= len) return Math.min(1, 0.5 + Math.min(pos, len - pos) / f);
    return Math.max(0, 0.5 - Math.min(pos - len, 24 - pos) / f);
  }

  // ---------------------------------------------------------------------------------------------------------------
  // The footsteps of the column and of its cadre.
  // ---------------------------------------------------------------------------------------------------------------
  const FOOT = { prev: null, clock: 0, men: new Map(), cadre: new Map(), surf: [], surfT: 0, mode: 'halt' };
  function stepsTick(dtReal, now, IL) {
    const ST = IL.state, col = ST.col, files = ST.files; if (!col || !files) return;
    const fast = ST.fast && col.mode !== 'halt' ? 3 : 1, Rd = DRILL.RULES.road;
    const cadCol = col.mode === 'route' ? Rd.cadStart + (Rd.cadRoute - Rd.cadStart) * Math.min(1, (col.t || 0) / Rd.rampS) : PACES.ordinari.cad;
    const S = col.s, prev = FOOT.prev && FOOT.prev.length === S.length ? FOOT.prev : S.slice(); FOOT.prev = S.slice();
    if (dtReal <= 0) return;
    const halt = col.mode === 'halt';                // at the halt only the files still closing up step
    // the ground under each file, every quarter of a second
    FOOT.surfT -= dtReal;
    if (FOOT.surfT <= 0 || FOOT.surf.length !== files.length) {
      FOOT.surfT = 0.25; FOOT.surf = files.map((f, i) => {
        if (C.road && C.g.PATH) { const s = S[i]; if (C.g.sV0 != null && s > C.g.sV0 && s < C.g.sV1) return 'cobble'; if (C.g.RIV && Math.abs(s - C.g.sR) < C.g.RIV.w / 2 + 2) return 'wood'; return 'gravel'; }
        const m = f[0] || f[1]; return m ? ground(m.x, m.y) : 'grass';
      });
    }
    const period = 60 / cadCol / fast, vHead = (S[0] - prev[0]) / dtReal, ahead = now + 0.12;
    const closed = col.mode === 'closed';
    if (FOOT.mode !== col.mode || !FOOT.clock) FOOT.clock = now + 0.06;   // the first pace: «Marche»
    if (halt) FOOT.clock = 0;
    FOOT.mode = col.mode;
    // closed order: the files that step together make one tramp a pace, by ground; the others step on their own
    const tramp = {};
    for (let i = 0; i < files.length; i++) {
      const v = (S[i] - prev[i]) / dtReal, catching = v > vHead * 1.15 + 0.05;
      for (let j = 0; j < 2; j++) {
        const m = files[i][j]; if (!m) continue;
        if (halt && v < 0.05) { FOOT.men.delete(m); continue; }
        if (closed && !catching) { const k = FOOT.surf[i]; (tramp[k] || (tramp[k] = [])).push(m); FOOT.men.delete(m); continue; }
        let st = FOOT.men.get(m); if (!st) FOOT.men.set(m, st = { next: now + R() * period, jit: rr(0.97, 1.03) });
        const cad = v > 0.05 && Math.abs(v - vHead) > 0.05 ? clamp(v / fast / STEP * 60, 60, 110) : cadCol;   // a file closing up steps faster; marking time, at the pace
        const per = 60 / cad / fast * st.jit;
        if (st.next < now - per) st.next = now + R() * per;
        while (st.next < ahead) {
          const g = near3(m.x, m.y, 14) * (v < 0.05 ? 0.6 : 1);
          if (g > 0.01) playStep(FOOT.surf[i], Math.max(now, st.next), g * 0.32, panTo(m.x, m.y), false);
          st.next += per * rr(0.98, 1.02);
        }
      }
    }
    if (closed) {
      if (FOOT.clock < now - period) FOOT.clock = now;
      while (FOOT.clock < ahead) {
        const t = Math.max(now, FOOT.clock);
        for (const k in tramp) {
          const men = tramp[k]; let x = 0, y = 0; for (const m of men) { x += m.x; y += m.y; } x /= men.length; y /= men.length;
          const n = men.length, grains = Math.min(9, 2 + (n / 3 | 0)), g = near3(x, y, 14) * 0.32 * Math.sqrt(n) / Math.sqrt(grains);
          if (g > 0.01) for (let q = 0; q < grains; q++) { const m = men[(R() * n) | 0]; playStep(k, t + rr(0, 0.035), g * rr(0.8, 1.1), panTo(m.x, m.y), false); }
          LOG.tramps++;
        }
        FOOT.clock += period;
      }
    }
    cadreSteps(dtReal, now);
  }
  // the officers and sergeants: a step each time they have walked a stride (0.75 m), in boots
  function cadreSteps(dtReal, now) {
    const list = window.V3D_CADRE ? window.V3D_CADRE.list() : [];
    for (const c of list) {
      const k = c.ref; let st = FOOT.cadre.get(k);
      if (!st) { FOOT.cadre.set(k, { x: c.x, y: c.y, acc: R() * 0.75 }); continue; }
      const d = Math.hypot(c.x - st.x, c.y - st.y); st.x = c.x; st.y = c.y;
      if (d > 3 || dtReal <= 0) continue;          // put in place (a jump), not a walk
      if (d / Math.max(dtReal, 1e-3) < 0.25) { st.acc = Math.min(st.acc, 0.5); continue; }
      st.acc += d;
      if (st.acc >= 0.75) { st.acc -= 0.75; const g = near3(c.x, c.y, 14); if (g > 0.01) playStep(ground(c.x, c.y), now + 0.01, g * 0.4, panTo(c.x, c.y), true); }
    }
  }

  // ---------------------------------------------------------------------------------------------------------------
  // The ambience: the beds by place and hour, and the calls now and then.
  // ---------------------------------------------------------------------------------------------------------------
  const AMBI = { lastHour: null, bellQ: [], shotT: {}, levels: {} };
  // calls: [id, mean seconds between two (at full weight), weight(ctx), where(ctx) → { x, y } or null, ref m, max m]
  const CALLS = [
    ['lark', 25, k => k.meadow * k.day * (1 - k.townK), k => around(40, 90), 60, 260],
    ['blackbird', 30, k => k.forestK * k.day + k.townK * 0.3 * k.day, k => k.wood.d < 200 ? inWood(k.wood) : around(30, 80), 40, 220],
    ['chaffinch', 28, k => k.forestK * k.day, k => inWood(k.wood), 40, 220],
    ['woodpecker', 45, k => k.forestK * k.day, k => inWood(k.wood), 50, 300],
    ['cuckoo', 70, k => k.forestK * band(k.h, 5, 19, 2), k => inWood(k.wood), 120, 600],
    ['owl', 35, k => Math.max(k.forestK, 0.3 * k.townK, 0.15) * k.night, k => k.wood.d < 300 ? inWood(k.wood) : around(60, 150), 80, 450],
    ['duck', 30, k => Math.max(k.marshK, k.waterK * 0.5) * band(k.h, 4.5, 21.5, 1.5), k => k.marshK >= k.waterK ? inMarsh(k.marsh) : jitter(k.water, 15), 40, 250],
    ['heron', 70, k => Math.max(k.marshK, k.waterK * 0.4), k => k.marshK >= k.waterK ? inMarsh(k.marsh) : jitter(k.water, 25), 60, 350],
    ['warbler', 22, k => k.marshK * band(k.h, 4, 22, 1.5), k => inMarsh(k.marsh), 30, 160],
    ['dog', 40, k => Math.max(k.townK, k.farmK) * (0.6 + 0.6 * k.night), k => k.townK >= k.farmK ? jitter(k.town, 20) : jitter(k.farm, 10), 50, 350],
    ['smith', 30, k => k.townK * band(k.h, 7.5, 18.5, 1), k => jitter(k.town, 15), 50, 300],
    ['rooster', 30, k => Math.max(k.townK, k.farmK) * band(k.h, 4.5, 8, 1), k => k.townK >= k.farmK ? jitter(k.town, 25) : jitter(k.farm, 8), 60, 400],
    ['fiddle', 80, k => k.campK * band(k.h, 18.5, 23, 1), k => k.fire.d < 1e8 ? { x: k.fire.x + 3, y: k.fire.y } : null, 20, 120],
    ['cow', 30, k => k.beast.cow, k => k.beast.cowAt, 30, 200],
    ['sheep', 18, k => k.beast.sheep, k => k.beast.sheepAt, 25, 160],
    ['hen', 15, k => k.beast.hen, k => k.beast.henAt, 15, 90]
  ];
  const around = (r0, r1) => { const a = R() * TAU, d = rr(r0, r1); return { x: EAR.x + Math.cos(a) * d, y: EAR.y + Math.sin(a) * d }; };
  const jitter = (p, r) => p && p.d < 1e8 ? { x: p.x + rr(-r, r), y: p.y + rr(-r, r) } : null;
  const inWood = w => w && w.w ? (() => { const a = R() * TAU, k = Math.sqrt(R()); return { x: w.w.x + Math.cos(a) * w.w.rx * k, y: w.w.y + Math.sin(a) * w.w.ry * k }; })() : null;
  const inMarsh = m => { if (!m || !m.m) return null; const P = m.m.P; for (let i = 0; i < 12; i++) { const p = P[(R() * P.length) | 0], x = m.m.x + (p[0] - m.m.x) * R(), y = m.m.y + (p[1] - m.m.y) * R(); if (inPoly(x, y, P)) return { x, y }; } return { x: m.m.x, y: m.m.y }; };

  function ambTick(dtReal, now) {
    const x = EAR.x, y = EAR.y, h = hourNow();
    const day = band(h, 5.5, 20.5, 1.5), night = band(h, 20.5, 5.5, 1.5), dawn = band(h, 4.3, 7.3, 1.2), noon = band(h, 13, 20.5, 2);
    const wood = nearWood(x, y), marsh = nearMarsh(x, y), water = nearWater(x, y, 140), town = nearPt(C.towns, x, y, 0.6), fire = nearPt(C.fires, x, y), weir = nearPt(C.weirs, x, y), farm = nearPt(C.farms, x, y);
    const forestK = fall(wood.d, 30, 180), marshK = fall(marsh.d, 35, 220), waterK = water.d < 1e8 ? fall(water.d, 8 + (water.w || 4) * 1.5, 130) : 0;
    const townK = fall(town.d, 25, 220), campK = fall(fire.d, 10, 90), weirK = fall(weir.d, 12, 110), farmK = fall(farm.d, 20, 140);
    const meadow = clamp(1 - forestK * 0.8 - townK * 0.6 - marshK * 0.5, 0, 1);
    const k = { h, day, night, dawn, wood, marsh, water, town, fire, farm, forestK, marshK, waterK, townK, campK, farmK, meadow, beast: beasts(x, y) };
    const pan = (p, d) => p && p.d > 0 && p.d < 1e8 ? panTo(p.x, p.y, 10) * clamp(p.d / 25, 0, 1) : 0;
    const wind = clamp(0.25 + EAR.h / 400, 0.25, 0.8);
    const lv = {
      bed_forest: [forestK * (0.35 + 0.65 * day), pan(wood, wood.d)],
      bed_meadow: [meadow * day, 0],
      bed_crickets: [meadow * noon * (1 - night), 0],
      bed_night: [night * (1 - 0.5 * townK), 0],
      bed_dawn: [dawn * Math.max(forestK, 0.45 * meadow + 0.3 * townK), pan(wood, wood.d)],
      bed_marsh: [marshK * (0.5 + 0.5 * band(h, 18, 6, 2)), pan(marsh, marsh.d)],
      bed_river: [waterK, pan(water, water.d)],
      bed_weir: [weirK, pan(weir, weir.d)],
      bed_village: [townK * (0.15 + 0.85 * band(h, 6.5, 21.5, 1.5)), pan(town, town.d)],
      bed_fire: [campK, pan(fire, fire.d)],
      bed_talk: [fall(fire.d, 14, 110) * (0.3 + 0.7 * band(h, 6, 23, 1.5)), pan(fire, fire.d)],
      bed_rain: [level && level.rain ? 1 : 0, 0],
      bed_wind: [wind * (1 - forestK * 0.5), 0]
    };
    for (const id in lv) { want(id); bedSet(id, lv[id][0], lv[id][1]); AMBI.levels[id] = +lv[id][0].toFixed(3); }
    // the calls
    for (const [id, mean, wf, where, ref, max] of CALLS) {
      const w = clamp(wf(k) || 0, 0, 1); if (w < 0.02) continue; want(id);
      if (now < (AMBI.shotT[id] || 0)) continue;
      if (R() < dtReal * w / mean) {
        const p = where(k); if (!p) continue;
        const d = Math.hypot(p.x - x, p.y - y), g = fall(d, ref, max); if (g < 0.02) continue;
        playShot(id, now + 0.05, g, panTo(p.x, p.y, 10)); AMBI.shotT[id] = now + MANIFEST[id].dur + 2;
      }
    }
    // the church bell (owner, 3 December 2026: heard in the meadows, too loud and too often): only from a church within
    // 260 m, softly with distance, and only for the Angelus, three strokes at six, noon and six in the evening
    const H0 = Math.floor(h), ch = nearPt(C.churches, x, y);
    if (AMBI.lastHour !== null && H0 !== AMBI.lastHour && ((H0 - AMBI.lastHour + 24) % 24) <= 2 && (H0 === 6 || H0 === 12 || H0 === 18) && ch.d < 260) {
      const g = fall(ch.d, 45, 260); want('bell');
      for (let i = 0; i < 3; i++) AMBI.bellQ.push({ t: now + 0.3 + i * 3.2, g, x: ch.x, y: ch.y, f0: ch.p ? ch.p.f0 : 320 });
    }
    AMBI.lastHour = H0;
    while (AMBI.bellQ.length && AMBI.bellQ[0].t < now + 0.2) { const b = AMBI.bellQ.shift(); if (b.g > 0.01) playShot('bell', Math.max(now, b.t), b.g, panTo(b.x, b.y, 10), b.f0); }
  }
  function beasts(x, y) {
    const o = { cow: 0, sheep: 0, hen: 0, cowAt: null, sheepAt: null, henAt: null };
    for (const a of C.beasts) { if (!(a.k in o)) continue; const d = Math.hypot(a.x - x, a.y - y), w = fall(d, 30, 180); if (w > o[a.k]) { o[a.k] = w; o[a.k + 'At'] = { x: a.x, y: a.y }; } }
    o.cow = Math.min(1, o.cow * 1.5); o.sheep = Math.min(1, o.sheep * 1.5); o.hen = Math.min(1, o.hen * 1.5);
    return o;
  }

  // ---------------------------------------------------------------------------------------------------------------
  // The loop: on a walk or in the open world only.
  // ---------------------------------------------------------------------------------------------------------------
  let last = 0, ambT = 0, onWalk = false;
  const walking = () => typeof screen !== 'undefined' && screen === 'game' && level && level.interlude && window.INTERLUDE && window.INTERLUDE.g;
  // the web game's own ambience (wind and chirps) is for the drill levels; on a walk this file's takes its place
  const _ambStart = SFX.ambientStart;
  SFX.ambientStart = function () { if (walking()) return; return _ambStart.apply(this, arguments); };
  function frame(ts) {
    requestAnimationFrame(frame);
    const dtReal = last ? Math.min(0.1, (ts - last) / 1000) : 0; last = ts;
    const on = !!walking() && SFX.S.on;
    if (!on) {
      if (onWalk) { onWalk = false; if (A) bedsOff(true); FOOT.men.clear(); FOOT.prev = null; if (typeof screen !== 'undefined' && screen === 'game' && SFX.S.on) _ambStart.call(SFX); }
      return;
    }
    if (!graph()) return;
    if (!onWalk) { onWalk = true; SFX.ambientStop(); AMBI.lastHour = null; AMBI.bellQ.length = 0; }
    if (!country()) return;
    ear();
    const IL = window.INTERLUDE, now = A.ac.currentTime;
    const still = paused || (typeof tutOpen === 'function' && tutOpen()) || (IL.chapOn && IL.chapOn());
    if (!still) stepsTick(dtReal, now, IL); else { FOOT.prev = null; FOOT.clock = 0; }
    ambT -= dtReal;
    if (ambT <= 0) { ambT = 0.2; ambTick(0.2, now); }
  }
  requestAnimationFrame(frame);

  // for the checks (and for whoever drops the files in): what is loaded, what plays
  window.AMB = {
    MANIFEST, log: LOG,
    status() { const f = {}; for (const id in MANIFEST) f[id] = FILE[id] ? FILE[id].st : '-'; return { on: onWalk, files: f, beds: Object.fromEntries(Object.entries(BEDS).map(([k, b]) => [k, { from: b.from, level: b.level }])), levels: Object.assign({}, AMBI.levels), hour: hourNow(), ear: Object.assign({}, EAR) }; },
    ground: (x, y) => (country(), ground(x, y)),
    play(id, gain = 1) { if (!graph()) return false; want(id); const t = A.ac.currentTime + 0.05; if (id.startsWith('step_')) playStep(id.slice(5), t, gain, 0, false); else if (MANIFEST[id].type === 'bed') bedSet(id, gain, 0); else playShot(id, t, gain, 0); return true; }
  };
})();
