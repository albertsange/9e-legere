// 9e Simulator · web3d prototype: Biberon's podcast (owner, 15 December 2026; the texts and the plan are in
// docs/podcast/pilot-philippeville.md).
//
// Biberon (Terry) tells his stories aloud in English, in a calm voice, while the company marches in the open world:
// - Every march of the campaign has an episode of its own (kind 'march', played while the order of the day is that
//   block's mission), so that a long compulsory march always has something to listen to.
// - A history found at a stop (◆) adds its episode (kind 'found') to the list: it cuts in at the end of the paragraph
//   that is playing, and the episode it interrupted goes on afterwards with a way back ("Right. Where were we…").
// - A short remark about a place the column passes (a bridge, a mill, the guard) cuts in at the end of the sentence
//   being said, with a lead-in ("Oh, by the way…"); the episode then goes on from the next sentence.
// - At a halt, or when somebody else speaks, Biberon ends his sentence and stops; a dialogue, a chapter card, a song,
//   the bivouac or the sound turned off stop him at once. The map, the journal, the pause and the mission cards do
//   not (owner, 15 December 2026). He goes on from the start of the sentence he stopped in (marks.json, the sentence
//   starts found by tools/audio/voice.mjs). N skips the paragraph that is playing.
// - While Biberon speaks, a panel beside his portrait shows the episode, a moving sound line and the subtitle (in
//   English, or in Catalan when the game is in Catalan).
// - The sound files are audio/vox/biberon/<file>.ogg (Opus) with an .mp3 for a browser that cannot decode Opus, made
//   by tools/audio/voice.mjs. A file that is not there yet is "played" silently for the time its text takes, with the
//   subtitle and a drawn sound line, so the whole system can be seen before the voice exists.
// - While an episode is playing, the walking stories of stories.js wait (the podcast keeps INTERLUDE's busy time).
// The volume is that of the sounds (Configuració → Àudio), and nothing plays while the sound is off.
(() => {
  'use strict';
  const WD = () => window.WORLD, IL = () => window.INTERLUDE;
  const D = () => window.WALK_OPEN && window.WALK_OPEN.mon1;
  const DIR = 'audio/vox/biberon/';
  const lang = () => (window.I18N && I18N.lang === 'ca' ? 'ca' : 'en');

  // ---------- the pilot's episodes, remarks and joins ----------
  // An episode: { kind: 'march' (block: the block whose mission is the order of the day) | 'found' (poi: the ◆ that
  //   unlocks it), title: { en, ca }, segs: [[file, en, ca]] }. A remark: { at: a place id, or post: a block id; r: the
  //   distance (m) from the head of the column; seg: [file, en, ca] }.
  const EP = {
    'int1-march': { kind: 'march', block: 'int1', title: { en: 'The road to Philippeville', ca: 'El camí de Philippeville' }, segs: [
      ['int1-march-01', 'Good morning, chasseur. Walk with me a while. The road to Philippeville is long enough for a story, and I have plenty of those.',
        'Bon dia, chasseur. Camina una estona amb mi. El camí de Philippeville és prou llarg per a una història, i jo en tinc moltes.'],
      ['int1-march-02', 'You\'ll have heard by now. On the twentieth of April, France declared war on the King of Bohemia and Hungary. That\'s young Francis of Austria; they haven\'t even crowned him Emperor yet. Most of the gentlemen in Paris think it will all be over by the summer.',
        'Ja ho deus haver sentit. El vint d\'abril França va declarar la guerra al rei de Bohèmia i d\'Hongria. És el jove Francesc d\'Àustria: encara no l\'han coronat emperador. La majoria dels senyors de París creuen que a l\'estiu tot s\'haurà acabat.'],
      ['int1-march-03', 'I\'m not so sure.', 'Jo no n\'estic tan segur.'],
      ['int1-march-04', 'The plan was General Dumouriez\'s. Three columns would march into the Austrian Netherlands at once: from Lille, from Valenciennes, and from Givet, up the Meuse towards Namur. The Belgians rose against Austria only a few years ago, and the idea was that they would welcome us with open arms. Well. It didn\'t quite go like that. If we pass the old cross at Sautour, remind me, and I\'ll tell you how badly it began.',
        'El pla era del general Dumouriez. Tres columnes entrarien alhora als Països Baixos austríacs: des de Lille, des de Valenciennes i des de Givet, Mosa amunt cap a Namur. Els belgues es van revoltar contra Àustria fa pocs anys, i la idea era que ens rebrien amb els braços oberts. Bé. No va anar ben bé així. Si passem per la vella creu de Sautour, recorda-m\'ho, i t\'explicaré que malament va començar.'],
      ['int1-march-05', 'So here we are, marching to the frontier. The column from Givet belongs to General Lafayette, and his advanced guard is at Philippeville, under General Gouvion. That\'s where we\'re going.',
        'I aquí ens tens, marxant cap a la frontera. La columna de Givet és del general Lafayette, i la seva avantguarda és a Philippeville, sota el general Gouvion. Cap allà anem.'],
      ['int1-march-06', 'Look at this country. Fields of rye, a few cows, a mill on the hill. It doesn\'t look like a frontier, does it? But Philippeville is a little point of France pushed into Austrian land. Walk an hour north or east of here, and you\'re in the Emperor\'s country.',
        'Mira aquest país. Camps de sègol, quatre vaques, un molí dalt del turó. No sembla una frontera, oi? Però Philippeville és una punta de França ficada en terra austríaca. Camina una hora cap al nord o cap a l\'est i ja ets al país de l\'Emperador.'],
      ['int1-march-07', 'Where I come from, in Marseille, the frontier is the sea. You know where it starts and where it stops. Here it\'s a line on a map, a hedge, and a boundary stone if you\'re lucky.',
        'D\'on jo vinc, a Marsella, la frontera és el mar. Saps on comença i on s\'acaba. Aquí és una ratlla en un mapa, una bardissa i, amb sort, una fita.'],
      ['int1-march-08', 'Not so long ago we were the Chasseurs des Cévennes. Now we\'re the ninth battalion of chasseurs. New name, same green coats. And a good many new faces among the officers. Some of the old ones didn\'t like the way things were going, and they left us. I\'ll tell you about that too, when we\'re by the church at Sautour.',
        'No fa gaire érem els Chasseurs des Cévennes. Ara som el novè batalló de chasseurs. Nom nou, les mateixes casaques verdes. I força cares noves entre els oficials. A alguns dels vells no els agradava com anaven les coses, i ens van deixar. També t\'ho explicaré, quan siguem a l\'església de Sautour.'],
      ['int1-march-09', 'What matters is this. Soon, very soon, we\'ll see the enemy. None of us has been under fire yet. Not properly. The old soldiers say it\'s like a summer storm: you hear it long before you feel it.',
        'El que compta és això: aviat, molt aviat, veurem l\'enemic. Cap de nosaltres no ha estat encara sota el foc. No de debò. Els soldats vells diuen que és com una tempesta d\'estiu: la sents molt abans de notar-la.'],
      ['int1-march-10', 'So, chasseur: keep the men in step, keep your powder dry, and stay close to the sergeant. Louis has a loud voice, but a good heart.',
        'Així que, chasseur: que els homes portin el pas, mantingues la pólvora seca i no t\'allunyis del sergent. En Louis té la veu forta, però bon cor.'],
      ['int1-march-11', 'And if anyone asks you why we\'re marching, tell them it\'s for the nation. That\'s what we say now. And most days, I even believe it.',
        'I si algú et pregunta per què marxem, digues-li que és per la nació. Això és el que diem ara. I la majoria de dies, fins i tot m\'ho crec.']
    ] },
    'int1-oficials': { kind: 'found', poi: 'int1:oficials', title: { en: 'The officers who left', ca: 'Els oficials que se\'n van' }, segs: [
      ['int1-oficials-01', 'This is the church at Sautour. Let\'s slow down a little. I promised you the story of our officers.',
        'Aquesta és l\'església de Sautour. Anem una mica més a poc a poc. Et vaig prometre la història dels nostres oficials.'],
      ['int1-oficials-02', 'Before the Revolution, nearly every officer in the army was a nobleman. A sergeant could serve twenty years and never wear an epaulette. Then came eighty-nine, and everything changed. And a good many of the nobles didn\'t like the change.',
        'Abans de la Revolució, gairebé tots els oficials de l\'exèrcit eren nobles. Un sergent podia servir vint anys sense portar mai una xarretera. Llavors va arribar el vuitanta-nou, i tot va canviar. I a força nobles no els va agradar el canvi.'],
      ['int1-oficials-03', 'Last summer, when the King tried to flee and was stopped at Varennes, it began in earnest. In July our first officer left us: Lieutenant de Châteauville, gone to join the émigrés.',
        'L\'estiu passat, quan el rei va intentar fugir i el van aturar a Varennes, va començar de debò. Al juliol ens va deixar el primer oficial: el tinent de Châteauville, que se\'n va anar amb els emigrats.'],
      ['int1-oficials-04', 'Others left more politely. Some of our best captains were given battalions of their own, and de Villionne went off to be colonel of the fifty-fifth.',
        'D\'altres se\'n van anar amb més educació. A alguns dels nostres millors capitans els van donar un batalló propi, i de Villionne se\'n va anar a ser coronel del cinquanta-cinquè.'],
      ['int1-oficials-05', 'But this month was the worst. On the fourth of May, six of our officers went over to the Austrians. Less than two weeks later, a captain followed them.',
        'Però aquest mes ha estat el pitjor. El quatre de maig, sis dels nostres oficials es van passar als austríacs. No van passar ni dues setmanes que un capità els va seguir.'],
      ['int1-oficials-06', 'Think about that. The men who drilled us, who signed our papers, who were meant to lead us under fire. Gone to the other side, a few days before our first battle.',
        'Pensa-hi. Els homes que ens feien fer instrucció, que signaven els nostres papers, que ens havien de portar sota el foc. Passats a l\'altre bàndol, pocs dies abans de la nostra primera batalla.'],
      ['int1-oficials-07', 'So now the ones who stayed are in command, and sergeants with long service are becoming officers. Good men, most of them. Labassée is one. Mark my words, he\'ll be a captain before long.',
        'Ara manen els que es van quedar, i els sergents amb molts anys de servei passen a oficials. Bons homes, la majoria. En Labassée n\'és un. Recorda el que et dic: d\'aquí a no gaire serà capità.'],
      ['int1-oficials-08', 'That\'s why the men watch their officers so closely now. A battalion that trusts its officers doesn\'t run, the way they ran at Lille. Remember that, captain.',
        'Per això els homes s\'ho miren tant, ara, els seus oficials. Un batalló que confia en els seus oficials no fuig, com van fugir a Lille. Recorda-ho, capità.']
    ] },
    'int1-abril': { kind: 'found', poi: 'int1:abril', title: { en: 'How badly it began', ca: 'Com va començar malament' }, segs: [
      ['int1-abril-01', 'Here\'s the old cross at Sautour. I promised you I\'d tell you how badly this war began.',
        'Aquí tens la vella creu de Sautour. Et vaig prometre que t\'explicaria com va començar de malament aquesta guerra.'],
      ['int1-abril-02', 'The twenty-ninth of April. General Dillon\'s column marches out of Lille towards Tournai. Near Baisieux they catch sight of the Austrians. Not a battle, mind you. Just the sight of them.',
        'El vint-i-nou d\'abril. La columna del general Dillon surt de Lille cap a Tournai. Prop de Baisieux veuen els austríacs. No una batalla, eh. Només veure\'ls.'],
      ['int1-abril-03', 'And somebody in the ranks shouts: "We\'re betrayed!" That\'s all it takes. The whole column turns and runs back to Lille, without firing a shot.',
        'I algú a les files crida: «Ens han traït!». No cal res més. Tota la columna fa mitja volta i fuig cap a Lille sense disparar ni un tret.'],
      ['int1-abril-04', 'In Lille it gets worse. Dillon\'s own soldiers turn on him and kill him. Their own general.',
        'A Lille, encara pitjor. Els seus propis soldats es giren contra el general Dillon i el maten. El seu propi general.'],
      ['int1-abril-05', 'The same day, in front of Mons, General Biron\'s men break up as well, and flee back to Valenciennes.',
        'El mateix dia, davant de Mons, els homes del general Biron també es desbanden i fugen cap a Valenciennes.'],
      ['int1-abril-06', 'Lafayette was coming up from Givet with our column. When the news reached him, he stopped. The offensive was over before it had begun.',
        'Lafayette pujava des de Givet amb la nostra columna. Quan li va arribar la notícia, es va aturar. L\'ofensiva s\'havia acabat abans de començar.'],
      ['int1-abril-07', 'So now the Austrians prowl along the frontier, and they know we can panic. That\'s why the sergeants drill us so hard. A company that keeps its ranks doesn\'t run when somebody shouts.',
        'Així que ara els austríacs ronden per la frontera, i saben que ens podem espantar. Per això els sergents ens fan fer tanta instrucció. Una companyia que manté les files no fuig quan algú crida.']
    ] },
    'int1-philippeville': { kind: 'found', poi: 'int1:philippeville', title: { en: 'Philippeville from the mill', ca: 'Philippeville des del molí' }, segs: [
      ['int1-philippeville-01', 'From up here you can see it. Look east: those low grey walls. That\'s Philippeville.',
        'Des d\'aquí dalt es veu. Mira cap a l\'est: aquelles muralles baixes i grises. Això és Philippeville.'],
      ['int1-philippeville-02', 'It isn\'t French by birth, you know. The Emperor Charles the Fifth built it in fifteen fifty-five, after the French took Mariembourg from him. He named it after his son, Philip.',
        'No és francesa de naixement, saps? L\'emperador Carles V la va fer construir el mil cinc-cents cinquanta-cinc, quan els francesos li van prendre Mariembourg. Li va posar el nom del seu fill, Felip.'],
      ['int1-philippeville-03', 'A hundred years later, in sixteen fifty-nine, the Peace of the Pyrenees gave it to France. Then Vauban came and rebuilt the walls, as he did along half the frontier.',
        'Cent anys després, el mil sis-cents cinquanta-nou, la Pau dels Pirineus la va donar a França. Llavors hi va venir Vauban i en va refer les muralles, com a mitja frontera.'],
      ['int1-philippeville-04', 'So now it\'s a little point of France pushed in among Austrian land. Florennes, Walcourt, Namur: all of that is the Emperor\'s.',
        'Així que ara és una punta de França ficada entre terres austríaques. Florennes, Walcourt, Namur: tot això és de l\'emperador.'],
      ['int1-philippeville-05', 'General Gouvion is in there, with Lafayette\'s advanced guard. And tomorrow, the twenty-third of May, four thousand men go out foraging towards Florennes and Hemptinne.',
        'Allà dins hi ha el general Gouvion, amb l\'avantguarda de Lafayette. I demà, vint-i-tres de maig, quatre mil homes sortiran a buscar farratge cap a Florennes i Hemptinne.'],
      ['int1-philippeville-06', 'And we\'re going with them. So take a good look at the country from up here, chasseur. Tomorrow we\'ll be walking in it.',
        'I nosaltres hi anirem. Així que mira\'t bé el país des d\'aquí dalt, chasseur. Demà hi caminarem.']
    ] },
    'int1-chasseurs': { kind: 'found', poi: 'int1:chasseurs', title: { en: 'Who we are', ca: 'Qui som' }, segs: [
      ['int1-chasseurs-01', 'A chapel in the woods. A quiet place. A good place to tell you who we are, since half the line regiments don\'t seem to know.',
        'Una capella al bosc. Un lloc tranquil. Un bon lloc per explicar-te qui som, ja que mitja infanteria de línia sembla que no ho sap.'],
      ['int1-chasseurs-02', 'In seventeen eighty-eight the King raised twelve battalions of chasseurs on foot, each with the name of a province: Provence, the Dauphiné, the Vosges, the Ardennes... We were the Chasseurs des Cévennes.',
        'El mil set-cents vuitanta-vuit el rei va crear dotze batallons de chasseurs a peu, cadascun amb el nom d\'una província: Provença, el Delfinat, els Vosges, les Ardenes... Nosaltres érem els Chasseurs des Cévennes.'],
      ['int1-chasseurs-03', 'Then in ninety-one they took the names away and gave us numbers instead. So now we\'re the ninth battalion of chasseurs. Less poetry, same men.',
        'Després, el noranta-u, ens van treure els noms i ens van posar números. Així que ara som el novè batalló de chasseurs. Menys poesia, els mateixos homes.'],
      ['int1-chasseurs-04', 'You\'ve seen the difference. The line wears white; we wear green, and a leather helmet instead of a hat.',
        'Ja has vist la diferència. La línia va de blanc; nosaltres, de verd, i amb un casc de cuir en lloc de barret.'],
      ['int1-chasseurs-05', 'We\'re light infantry. We go ahead of the army, we spread out in skirmish order, and we fire from cover: behind a hedge, a wall, a tree.',
        'Som infanteria lleugera. Anem per davant de l\'exèrcit, ens escampem en guerrilla i tirem a cobert: darrere una bardissa, un mur, un arbre.'],
      ['int1-chasseurs-06', 'But don\'t let anyone tell you we can\'t stand in line. When the drum says so, we form up shoulder to shoulder like everyone else. We just don\'t enjoy it as much.',
        'Però que no et diguin que no sabem formar en línia. Quan el tambor ho mana, ens posem colze a colze com tothom. Només que no ens agrada tant.']
    ] }
  };
  const HOOKS = {
    'int1-bridge': { at: 'int1:rierol', r: 16, seg: ['hook-int1-bridge', 'That bridge. See how narrow it is? Two men abreast, no more. That\'s why we march by files on the road: a column of files goes over a bridge like a thread through a needle. A line would have to break apart.',
      'Aquell pont. Veus que n\'és d\'estret? Dos homes de costat, no més. Per això pel camí marxem per files: una columna per files passa un pont com un fil per una agulla. Una línia s\'hauria de desfer.'] },
    'int1-mill': { at: 'int1:mill', r: 34, seg: ['hook-int1-mill', 'That mill up on the hill. The miller\'s watching us right now, I\'d wager, counting our men. Millers always know everything first. From up there you can see Philippeville.',
      'Aquell molí dalt del turó. M\'hi jugo que el moliner ens està mirant ara mateix, comptant els nostres homes. Els moliners sempre ho saben tot els primers. D\'allà dalt es veu Philippeville.'] },
    'int1-guard': { post: 'int1', r: 45, seg: ['hook-int1-guard', 'Those are line infantry at the guard. See the white coats and the white lapels? The old regiments. They call us the greens. Let them. We\'re quicker on our feet.',
      'Aquells de la guàrdia són infanteria de línia. Veus les casaques blanques i les solapes blanques? Els regiments vells. Ens diuen els verds. Que ens ho diguin. Nosaltres som més lleugers de peus.'] }
  };
  const LEADS = [['lead-01', 'Oh, by the way…', 'Ah, per cert…'], ['lead-02', 'Ah, look there…', 'Ah, mira allà…'], ['lead-03', 'Hold on a moment, chasseur…', 'Espera un moment, chasseur…']];
  const BACKS = [['back-01', 'Anyway… where was I? Ah, yes.', 'En fi… on era? Ah, sí.'], ['back-02', 'But I was telling you…', 'Però t\'estava explicant…'], ['back-03', 'Right. Where were we…', 'Bé. On érem…']];
  const pickOf = (A, n) => A[n % A.length];

  // ---------- the saved state ----------
  const PS = () => { const W = WD().state(); if (!W.podcast) W.podcast = { heard: {}, queue: [], stack: [], hooks: {}, n: 0 }; return W.podcast; };

  // ---------- the sound ----------
  let ac = null, master = null, an = null, ext = null;
  const BUF = new Map();                                                    // file -> AudioBuffer | null (not there) | Promise
  let MARK = {};                                                            // file -> the times its sentences start (marks.json, made by voice.mjs)
  function ensure() {
    if (ac) return true;
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return false;
    ac = new C(); master = ac.createGain(); an = ac.createAnalyser(); an.fftSize = 1024;
    master.connect(an); an.connect(ac.destination); vol();
    try { ext = new Audio().canPlayType('audio/ogg; codecs=opus') ? ['.ogg', '.mp3'] : ['.mp3', '.ogg']; } catch (e) { ext = ['.ogg', '.mp3']; }
    // a browser keeps the sound asleep until the player clicks or presses a key: wake it then
    const wake = () => { if (ac.state === 'suspended') ac.resume().catch(() => {}); };
    addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true);
    fetch(DIR + 'marks.json').then(r => r.ok ? r.json() : {}).then(m => { MARK = m || {}; }).catch(() => {});
    return true;
  }
  function vol() { if (master) master.gain.value = window.SFX && SFX.S ? (SFX.S.on ? 0.95 * (SFX.S.sfxVol != null ? SFX.S.sfxVol : 1) : 0) : 0.95; }
  function load(f) {
    if (BUF.has(f)) return BUF.get(f);
    const p = (async () => {
      for (const e of ext) {
        try { const r = await fetch(DIR + f + e); if (!r.ok) continue; const b = await ac.decodeAudioData(await r.arrayBuffer()); BUF.set(f, b); return b; } catch (err) { /* the other format */ }
      }
      BUF.set(f, null); return null;
    })();
    BUF.set(f, p); return p;
    // (the buffers are kept: a pilot's episodes are small; a full campaign will drop the old ones here)
  }

  // ---------- what is playing ----------
  // V: the voice now: { seg, kind: 'main' | 'extra', pos, dur, src, gain, t0, text }. X: the extras still to play
  // before the main episode goes on (a lead-in, a remark, a way back).
  let V = null, X = [], loading = false, hold = 0, myBusy = -1, n = 0;
  const words = t => t.split(/\s+/).length;
  const textDur = t => 0.6 + words(t) / 2.5;
  // the sentences: a stop keeps the start of the sentence being said, and a soft stop waits for its end
  const marks = f => MARK[f] || [0];
  function sentStart(f, pos) { let a = 0; for (const m of marks(f)) if (m <= pos + 0.05) a = m; return a; }
  function sentEnd(f, pos, dur) { for (const m of marks(f)) if (m > pos + 0.05) return m; return dur; }
  function top() { const S = PS(); return S.stack[S.stack.length - 1] || null; }
  function epOf(fr) { return fr && EP[fr.id]; }

  async function start(seg, kind, off = 0) {
    if (!ensure()) return;
    loading = true;
    const b = await load(seg[0]);
    loading = false;
    if (V) return;                                                          // something else started meanwhile
    const text = lang() === 'ca' ? seg[2] : seg[1];
    V = { seg, kind, text, pos: off, dur: b ? b.duration : textDur(seg[1]), src: null, t0: 0 };
    if (b) {
      const g = ac.createGain(); g.gain.value = 0; g.connect(master);
      const s = ac.createBufferSource(); s.buffer = b; s.connect(g);
      const o = Math.max(0, Math.min(off, b.duration - 0.05));
      s.start(0, o); g.gain.setTargetAtTime(1, ac.currentTime, 0.05);
      V.src = s; V.gain = g; V.t0 = ac.currentTime - o; V.pos = o;
      if (ac.state === 'suspended') ac.resume().catch(() => {});
    }
    ui(true);
  }
  function park(fade) {                                                     // stop the voice and keep its place
    if (!V) return;
    const k = V.kind, seg = V.seg, pos = stopVoice(fade), fr = top();
    if (k === 'main') { if (fr) fr.off = sentStart(seg[0], pos); }
    else X.unshift([seg, k]);
  }
  function stopVoice(fade = 0.25) {
    if (!V) return 0;
    const pos = V.pos;
    if (V.src) { const s = V.src, g = V.gain; g.gain.setTargetAtTime(0, ac.currentTime, fade / 3); setTimeout(() => { try { s.stop(); } catch (e) {} g.disconnect(); }, fade * 1000 + 60); }
    V = null; return pos;
  }

  // the next thing to say, once the voice is free
  function next() {
    if (X.length) { const [seg, kind] = X.shift(); start(seg, kind); return true; }
    const S = PS(), fr = top(), E = epOf(fr);
    if (E && fr.seg < E.segs.length) { const off = fr.off || 0; fr.off = 0; start(E.segs[fr.seg], 'main', off); return true; }
    if (fr) {                                                               // an episode ended
      S.heard[fr.id] = true; S.stack.pop(); WD().save();
      if (S.stack.length) { X.push([pickOf(BACKS, S.n++), 'extra']); return next(); }
    }
    const id = choose();
    if (!id) return false;
    S.stack.push({ id, seg: 0, off: 0 }); WD().save();
    return next();
  }
  function choose() {
    const S = PS(), mis = WD().active && WD().active(), d = D();
    for (const id in EP) {                                                  // the march of the order of the day comes first
      const E = EP[id]; if (E.kind !== 'march' || S.heard[id]) continue;
      const B = d && d.blocks.find(b => b.id === E.block);
      if (B && B.mission === mis) return id;
    }
    while (S.queue.length) { const id = S.queue.shift(); if (EP[id] && !S.heard[id]) return id; }
    return null;
  }

  // ---------- when it may speak ----------
  function calm() { return hard() && soft(); }
  function hard() {                                                         // these stop the voice at once (owner, 15 December 2026:
    // a podcast goes on through the map, the journal, the pause and the cards; only a conversation, a chapter of the
    // story on the screen, a song, the bivouac or the sound turned off silence him)
    if (window.DLG && DLG.on()) return false;
    if (IL().chapOn && IL().chapOn()) return false;
    if (window.BIVOUAC && BIVOUAC.active()) return false;
    if (IL().songOn && IL().songOn()) return false;
    if (window.SFX && SFX.S && !SFX.S.on) return false;
    return true;
  }
  function soft() {                                                         // these let the sentence being said end first
    const ST = IL().state;
    if (ST.q.length) return false;                                          // somebody else has a line waiting
    if (ST.busy > myBusy + 0.05 && ST.t < ST.busy) return false;            // somebody else is speaking
    return true;
  }
  let still = 0;                                                            // how long the column has not been moving
  const moving = () => { const c = IL().state.col; return !!(c && c.mode !== 'halt' && c.v > 0.05); };
  const marching = () => still < 1.2;                                       // a slowing at a turn or a gap is no halt

  // the remarks on the way, and the histories just found
  function near(H) {
    const d = D(), t = WD().head(); if (!d) return false;
    let p = null;
    if (H.at) p = d.places.find(q => q.id === H.at);
    else if (H.post) { const P = d.posts.find(q => q.block === H.post); p = P && { x: P.guard[0], y: P.guard[1] }; }
    return !!p && Math.hypot(p.x - t[0], p.y - t[1]) < H.r;
  }
  function watch() {
    const S = PS(), W = WD().state();
    for (const id in EP) {
      const E = EP[id];
      if (E.kind !== 'found' || S.heard[id] || !W.found[E.poi] || S.queue.includes(id) || S.stack.some(f => f.id === id)) continue;
      S.queue.unshift(id); WD().save();                                     // taken in at the end of the paragraph playing (tick)
    }
    if (!marching() || !calm() || (V && V.cut != null)) return;
    for (const id in HOOKS) {
      const H = HOOKS[id]; if (S.hooks[id] || !near(H)) continue;
      S.hooks[id] = true; WD().save();
      if (V && V.kind === 'main') {                                          // cut in at the end of the sentence being said
        V.cut = sentEnd(V.seg[0], V.pos, V.dur);
        V.after = [[pickOf(LEADS, S.n), 'extra'], [H.seg, 'extra'], [pickOf(BACKS, S.n + 1), 'extra']]; S.n += 2;
      } else if (!V) X.unshift([H.seg, 'extra']);
      else X.push([H.seg, 'extra']);
      return;
    }
  }

  // ---------- the clock ----------
  let lastTick = 0;
  let lastReal = performance.now();
  setInterval(() => {                                                       // the world's clock stopped (a pause, the map): the voice goes on by its own
    const now = performance.now(), dt = Math.min((now - lastReal) / 1000, 0.3); lastReal = now;
    if (now - lastTick > 300 && WD() && WD().inWorld()) tick(dt, false);
  }, 100);
  function tick(dt, live = true) {
    if (live) lastTick = performance.now();
    vol();
    if (live) still = moving() ? 0 : still + dt;                            // while the world stands still the march is as it was
    const ST = IL().state, hd = hard(), ok = hd && (!live || soft()) && (marching() || (V && V.kind === 'extra'));
    if (live) watch();
    if (V) {
      if (!hd) {                                                             // a dialogue, a chapter, a song: stop now, keep the sentence
        park(0.25); hold = 0; ui(false); return;
      }
      V.pos = V.src ? ac.currentTime - V.t0 : V.pos + dt;
      myBusy = ST.busy = Math.max(ST.busy, ST.t + 0.6);
      if (V.kind === 'main' && V.cut == null && !ok) V.cut = sentEnd(V.seg[0], V.pos, V.dur);   // a halt, another speaker: end the sentence first
      if (V.cut != null && V.cut < V.dur - 0.05 && V.pos >= V.cut) {         // the sentence is said: stop here, go on from the next
        const fr = top(), at = V.cut, after = V.after || [];
        stopVoice(0.12); if (fr) fr.off = at; X.unshift(...after); hold = after.length ? 0.35 : 0;
        if (!after.length) ui(false);
        WD().save(); return;
      }
      if (V.cut != null && ok && !V.after) V.cut = null;                     // the reason went away before the sentence ended
      if (V.pos >= V.dur) {
        const k = V.kind, after = V.after || []; V = null; X.unshift(...after);
        if (k === 'main') {
          const S = PS(), fr = top();
          if (fr) { fr.seg++; fr.off = 0; }
          const f = fr && EP[fr.id].kind === 'march' && fr.seg < EP[fr.id].segs.length && S.queue.find(id => EP[id] && EP[id].kind === 'found' && !S.heard[id]);
          if (f) { S.queue.splice(S.queue.indexOf(f), 1); S.stack.push({ id: f, seg: 0, off: 0 }); }   // a history just found cuts in here
          WD().save();
        }
        hold = k === 'main' ? 0.7 : 0.35;                                    // a breath between paragraphs
      }
      return;
    }
    if (loading) return;
    if (!ok) { ui(false); return; }
    if (hold > 0) { hold -= dt; myBusy = ST.busy = Math.max(ST.busy, ST.t + 0.6); return; }
    if (!next()) ui(false);
  }
  function skip() {
    if (!V) return false;
    const k = V.kind; stopVoice(0.15);
    if (k === 'main') { const fr = top(); if (fr) { fr.seg++; fr.off = 0; WD().save(); } }
    hold = 0.2; return true;
  }
  // N reaches skip() through the walk's keys: interlude.js maps N to 'skip', and world.js's order hook asks the podcast first.

  // ---------- the panel: the portrait, the episode, the sound line, the subtitle ----------
  const css = document.createElement('style');
  css.textContent = `
    #pod3{position:fixed;left:20px;bottom:276px;z-index:79;display:flex;align-items:flex-end;gap:8px;pointer-events:none;opacity:0;transform:translateY(8px);transition:opacity .35s,transform .35s}
    body.hasSq #pod3{bottom:336px}
    @media (max-height:800px){#pod3{bottom:196px} body.hasSq #pod3{bottom:256px}}   /* a short screen: down beside the orders, clear of the date */
    #pod3.show{opacity:1;transform:none}
    #pod3 img{width:92px;filter:drop-shadow(0 3px 4px rgba(10,15,40,.4))}
    #pod3 .b{background:var(--gf,var(--sheet));-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border:1px solid var(--ge,var(--line));border-radius:12px;box-shadow:var(--gsh);
      color:var(--gt,var(--bleu));padding:8px 12px 9px;width:min(400px,calc(100vw - 150px));margin-bottom:26px;box-sizing:border-box}
    #pod3 .h{display:flex;align-items:center;gap:8px;font:700 10.5px var(--glab,sans-serif);letter-spacing:.08em;text-transform:uppercase;color:var(--gtm,#667)}
    #pod3 .h b{color:var(--ga,var(--bleu));letter-spacing:.06em}
    #pod3 .h .ti{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-transform:none;letter-spacing:.01em;font:italic 600 12px var(--display,Georgia,serif)}
    #pod3 canvas{position:static!important;display:block;width:100%;height:26px;margin:5px 0 4px;cursor:default}
    #pod3 .cap{margin:0;font:500 15px/1.42 var(--glab,sans-serif)}
    #pod3 .k{margin-left:auto;font:700 9.5px var(--glab,sans-serif);opacity:.75;white-space:nowrap}`;
  document.head.appendChild(css);
  const el = document.createElement('div'); el.id = 'pod3';
  el.innerHTML = '<img alt=""><div class="b"><div class="h"><b>Biberon</b><span class="ti"></span><span class="k"></span></div><canvas width="380" height="26"></canvas><p class="cap"></p></div>';
  document.body.appendChild(el);
  const cv = el.querySelector('canvas'), cx = cv.getContext('2d');
  let shown = false, lastSeg = null, wave = null;
  function ui(on) {
    if (on && V) {
      const fr = top(), E = V.kind === 'main' ? epOf(fr) : null;
      if (lastSeg !== V.seg) {
        lastSeg = V.seg;
        const A = typeof AV !== 'undefined' ? AV : {}; el.querySelector('img').src = (V.kind === 'extra' ? A.biberon_somriu : A.biberon) || '';   // AV: the page's portraits (a global const, not on window)
        el.querySelector('.cap').textContent = V.text;
        if (E) el.querySelector('.ti').textContent = '· ' + E.title[lang()];
        el.querySelector('.k').textContent = (lang() === 'ca' ? 'N: saltar' : 'N: skip');
      }
      if (!shown) { el.classList.add('show'); shown = true; draw(); }
    } else if (shown && !on) { el.classList.remove('show'); shown = false; lastSeg = null; }
  }
  function draw() {
    if (!shown) return;
    const w = cv.width, h = cv.height, col = getComputedStyle(el.querySelector('.h b')).color;
    cx.clearRect(0, 0, w, h); cx.lineWidth = 2; cx.strokeStyle = col; cx.lineJoin = 'round'; cx.beginPath();
    if (V && V.src) {                                                       // the real sound
      if (!wave || wave.length !== an.fftSize) wave = new Uint8Array(an.fftSize);
      an.getByteTimeDomainData(wave);
      const step = wave.length / w;
      for (let x = 0; x < w; x++) { const v = (wave[Math.floor(x * step)] - 128) / 128; const y = Math.max(1, Math.min(h - 1, h / 2 + v * h * 0.9)); x ? cx.lineTo(x, y) : cx.moveTo(x, y); }
    } else {                                                                // no file yet: a drawn voice, syllable by syllable
      const t = performance.now() / 1000, env = V ? 0.35 + 0.65 * Math.abs(Math.sin(t * 5.3) * Math.sin(t * 2.1 + 1)) : 0;
      for (let x = 0; x < w; x++) { const u = x / w, y = h / 2 + env * h * 0.42 * Math.sin(u * 46 + t * 19) * Math.sin(u * Math.PI) * (0.6 + 0.4 * Math.sin(u * 7 - t * 3)); x ? cx.lineTo(x, y) : cx.moveTo(x, y); }
    }
    cx.stroke();
    requestAnimationFrame(draw);
  }

  // ---------- into the world's clock ----------
  const H = window.WORLD_HOOKS;
  if (H) {
    const r0 = H.reset; H.reset = function () { r0.apply(this, arguments); if (V && V.kind === 'main') park(0.1); else stopVoice(0.1); X = []; hold = 0; ui(false); };
    const t0 = H.tick; H.tick = function (dt) { t0.apply(this, arguments); if (WD() && WD().inWorld()) tick(Math.min(dt, 0.1)); else if (V) { if (V.kind === 'main') park(0.1); else stopVoice(0.1); X = []; ui(false); } };
  }
  window.PODCAST = { EP, HOOKS, LEADS, BACKS, skip, state: () => ({ v: V && { f: V.seg[0], kind: V.kind, pos: +V.pos.toFixed(1), dur: +V.dur.toFixed(1), audio: !!V.src }, x: X.length, ps: PS() }),
    speaking: () => !!V,
    files: () => [].concat(...Object.values(EP).map(E => E.segs), Object.values(HOOKS).map(h => h.seg), LEADS, BACKS) };
})();
