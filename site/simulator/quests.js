// 9e Simulator · web3d prototype: the errands of the open world (docs/OPEN_WORLD_NEXT_LEVEL.md §6; owner, 4 December
// 2026: "no veig masses missions, m'agradaria que n'hi hagues mes").
//
// A data-driven errand engine for every errand of the open world, the first four too (the lost cow, the letter for Namur,
// the sick child and the harvest, written in people.js until 14 December 2026 and moved here with their own words).
// - Each errand (QDEF below) has a giver (a country person in a town or at a farm, or an officer at a post of the army),
//   the giver's words, its steps, its reward (sous, morale, bread, things for the inventory) and its rumour (the line
//   the taverns tell). Some lead to a second one (next), some wait for another (need) or for the campaign (after,
//   post: the mission of the post must be the order of the day or already won).
// - Kinds: deliver (a thing or a word from a town to another), fetch (buy or find a thing and bring it back), find (a
//   person or an object in the country, marked roughly), hunt (game, pelts, a tusk: the hunt of wildlife.js), gather
//   (mushrooms, herbs, firewood: the pick-ups of items.js), scout (climb viewpoints and report) and help (hours of work).
// - Steps: talk (to the giver g or the receiver r), find (the target x: Halte and E beside it), have (ITEMS.count),
//   view (a viewpoint climbed: W.views) and time (hours of work, done in the giver's talk, by day); and, for the first
//   four errands, near, lead and buy (see OLD below).
// - The people of the errands are figures of web3d.js's civilians (level.civils), as people.js's are: they stand at
//   their door, at the farm or by the officers' post, and turn to face the column when it comes near. They are drawn
//   only within reach of the company. Talks go through journal.js's talk box (window.DLG); the diary lists the errands
//   through JOURNAL.quest; the marks over the view, on the compass, the minimap and the map come from the spot provider.
// - window.QUESTS: list(), active(), rumour(town) (reveals one errand), board(town) (two or three errands posted at the
//   tavern), accept(id) (taken from the notice board), reveal(id), defs; for people.js, townTalk(P, back) and
//   townWants(P) (an errand taken by any neighbour of a town) and wares(S), bought(w) (an errand's ware at a shop).
// The state is kept in the world's save (W.quests[id] = { s: 'on' | 'done', i: the step, known }). The texts are in
// Catalan; the English goes to i18n/en.json. Nothing here touches the web game's rules.
(() => {
  'use strict';
  const tr = s => (typeof i18nTr === 'function' ? i18nTr(s) : s);
  const WD = () => window.WORLD, IL = () => window.INTERLUDE, SH = () => window.SHOPS, IT = () => window.ITEMS;
  const D = () => window.WALK_OPEN && window.WALK_OPEN.mon1;
  const TAU = Math.PI * 2;
  const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
  const hashS = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 1000003; return h; };
  const rng = seed => { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };
  // the people of an errand: the giver, the receiver, the one to find, and two more (errands.js)
  const KEYS = ['g', 'r', 'x', 'a', 'b'];
  const LEJAY = { name: 'Capità Le Jay', role: 'cap de la companyia', img: 'img/av/lp/lejay.webp' };
  const hour = () => { const h = WD().state().hour % 24; return h < 0 ? h + 24 : h; };
  const ico = (k, px) => (window.PICTO ? PICTO.svg(k, px) : '');
  // the way from a person to a point, in words (shops.js): «cap al nord», «a uns 300 metres»
  const dirTo = (A, q) => SH().dirName(q[0] - A.x, q[1] - A.y);
  const cap = d => d.startsWith('el ') ? 'al ' + d.slice(3) : 'a ' + d;
  // a direction inside a translated sentence: the Catalan contracted ("al nord"), the other languages through the dictionary
  const capT = d => (typeof I18N !== 'undefined' && I18N.lang !== 'ca') ? tr(d) : cap(d);
  const mTo = (A, q) => SH().metres(Math.hypot(q[0] - A.x, q[1] - A.y));

  // ---------- the errands ----------
  // g: the giver, r: the receiver (deliver), x: what is to be found ({ obj: true } for a thing, else a person).
  // at: a place id (a town: a door of its street), 'barn@<place>' (the farm nearest the place), 'post@<mission>' (by the
  // post's guard), 'wood@<place>', 'water@<place>', 'marsh@<place>', 'road@<place>,<place>' (on the road halfway).
  // rw: { sous, mor, pa, fat, it: { item: n } }; give: items handed to the company when the errand is taken.
  // Biberon's words once an errand is taken (one of three, by the errand's id, so that forty errands do not close alike)
  const MIL = ['Ho apunto al diari. El capità ho voldrà saber.', 'És servei, encara que no sigui l\'ordre del dia. Hi anem quan toqui.', 'Una feina més per al 9e. L\'apunto al diari.'];
  // ... and once someone lost is to be found: no favour for later
  const RES = ['Això no pot esperar. Hi anem ara mateix.', 'Anem-hi abans que es faci fosc.', 'Ho apunto al diari. Si està ferit, cada hora compta.'];
  const FAV = ['No és cap ordre, és un favor. Ho farem quan ens vingui de pas.', 'Un favor, doncs. L\'apunto al diari perquè no se\'ns oblidi.', 'Ho farem, no costa res. Ho apunto al diari.'];
  const pickBy = (L, id) => { let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) | 0; return L[Math.abs(h) % L.length]; };
  const QDEF = [
    // ----- Entre-Sambre-et-Meuse -----
    { id: 'q_bolets', kind: 'gather', reg: 'Entre-Sambre-et-Meuse', t: 'Bolets per a l\'hostal',
      g: { at: 'w9:mariembourg', role: 'keeper', f: 1, uni: 'cvw', n: 'La vídua Hennebert', r: 'hostalera' },
      ask: ['Soldats! Vosaltres que passeu pels boscos, sabeu on surten bolets? Jo només els sé cuinar.', 'Diumenge ve a dinar el traginer de Couvin i no tinc res per a la cassola. Porteu-me tres paquets de bolets i us donaré quatre sous i un formatge.'],
      acc: '«Els buscarem pels boscos.»',
      steps: [{ k: 'have', it: 'mushrooms', n: 3, d: 'Collir tres paquets de bolets a la vora dels boscos (la companyia els recull en passar).' },
        { k: 'talk', a: 'g', d: 'Portar-los a la vídua Hennebert, a l\'hostal de Mariembourg.' }],
      rem: 'Tres paquets de bolets, soldats. I que no siguin verinosos.',
      back: ['Ceps, i dels bons! El traginer no sabrà mai que els ha collit l\'exèrcit.'],
      rw: { sous: 4, it: { cheese: 1 } }, rum: 'A Mariembourg, la vídua de l\'hostal paga bé qui li porti bolets del bosc.' },
    { id: 'q_carta', kind: 'deliver', reg: 'Entre-Sambre-et-Meuse', t: 'La carta del barquer',
      g: { at: 'w10:thuin', role: 'walker', uni: 'cvb', n: 'Gilles Wauters', r: 'barquer del Sambre' },
      r: { at: 'charleroi', role: 'walker', uni: 'cvl', n: 'Hubert Wauters', r: 'adober' },
      ask: ['Sóc barquer. Abans baixava fins a Charleroi cada setmana, però ara hi ha canons a les ribes i ningú no s\'hi arrisca.', 'El meu germà Hubert és adober a Charleroi. Li portaríeu aquesta carta? Li dic que la mare s\'ha mort i que la casa encara és dempeus.'],
      acc: '«Li portarem la carta.»', give: { letter: 1 },
      steps: [{ k: 'talk', a: 'r', d: 'Portar la carta a Hubert Wauters, adober, a Charleroi.' }],
      rem: 'A Charleroi, a l\'adober Hubert Wauters. Pregunteu per ell a qualsevol: el coneixen tots.',
      rcv: ['Una carta del meu germà?… La mare. Ja m\'ho temia.', 'Gràcies, soldats. Teniu, per al camí. I espereu-vos un moment, que li escric la resposta.'],
      take: { letter: 1 }, rw: { sous: 3, mor: 2 }, next: 'q_resposta', rum: 'Un barquer de Thuin busca qui porti una carta al seu germà de Charleroi.' },
    { id: 'q_resposta', kind: 'deliver', reg: 'Entre-Sambre-et-Meuse', t: 'La resposta d\'en Hubert', need: 'q_carta', chain: true,
      g: { same: 'q_carta.r' }, r: { same: 'q_carta.g' },
      ask: ['Digueu-li que vindré a Thuin per la mare així que el riu torni a ser segur. I que no toqui res de la casa fins que hi sigui.'],
      acc: '«La portarem a Thuin.»', give: { letter: 1 },
      steps: [{ k: 'talk', a: 'r', d: 'Tornar la resposta a Gilles Wauters, el barquer de Thuin.' }],
      rem: 'A Thuin, al meu germà Gilles. Té la barca vora el pont.',
      rcv: ['La lletra d\'en Hubert! Encara escriu com un nen. Gràcies, soldats. Si mai heu de baixar pel Sambre, la barca és vostra.'],
      take: { letter: 1 }, rw: { sous: 2, mor: 6 }, rum: '' },
    { id: 'q_agrimensor', kind: 'scout', reg: 'Entre-Sambre-et-Meuse', t: 'Els molins de l\'enginyer',
      g: { at: 'int1:philippeville', role: 'walker', uni: 'cvl', n: 'Nicolas Lambert', r: 'enginyer geògraf' },
      ask: ['Sóc enginyer geògraf. El mapa de Ferraris té vint anys i els camins han canviat, i me n\'han fet corregir aquest tros.', 'Però amb aquest genoll no pujo ni a una cadira. Si pugeu al molí de Neuville i al de Mariembourg i em dieu què es veu, us dono la meva brúixola.'],
      acc: '«Hi pujarem, ciutadà.»',
      steps: [{ k: 'view', near: 'int1:mill', d: 'Pujar al molí de Neuville i mirar el país (fes Halte i prem E al peu del molí).' },
        { k: 'view', near: 'w9:moli', d: 'Pujar al molí de Mariembourg.' },
        { k: 'talk', a: 'g', d: 'Explicar a l\'enginyer, a Philippeville, què s\'hi veu.' }],
      rem: 'El molí de Neuville i el de Mariembourg. Mireu sobretot els camins nous.',
      back: ['Un camí nou cap a Florennes, un bosc tallat a Villers… Molt bé. Teniu la brúixola: a mi ja no em cal, que no em moc d\'aquí.'],
      rw: { mor: 2, it: { compass: 1 } }, rum: 'A Philippeville, un enginyer geògraf busca algú que pugi als molins per ell.' },
    { id: 'q_pastor', kind: 'find', reg: 'Entre-Sambre-et-Meuse', t: 'L\'avi Toussaint',
      g: { at: 'w9:villers', role: 'farmer', f: 1, uni: 'cvw', n: 'Marguerite Renard', r: 'pagesa' },
      x: { at: 'wood@w9:villers', role: 'farmer', uni: 'cvl', n: 'L\'avi Toussaint' },
      ask: ['El meu pare, en Toussaint, va sortir ahir amb les ovelles cap al bosc, i les ovelles han tornat soles.', 'Té setanta anys i és tossut com una mula. Si el trobeu pel bosc, porteu-me\'l, que jo no puc deixar els petits sols.'],
      acc: '«El trobarem.»',
      steps: [{ k: 'find', a: 'x', d: 'Buscar l\'avi Toussaint al bosc de prop de Villers-le-Gambon (la brúixola marca la zona).' },
        { k: 'talk', a: 'g', d: 'Tornar-lo a la seva filla, a Villers-le-Gambon.' }],
      found: ['Aquí és, assegut sota un roure, amb el turmell inflat. Diu que només descansava. Dos homes el porten a collibè fins a la companyia.'],
      rem: 'Al bosc, soldats. Porta una gorra vermella, si no l\'ha perduda.',
      back: ['Pare!… Sí, sí, només descansaves. Gràcies, soldats: aquí teniu pa i un formatge de la casa.'],
      rw: { pa: 2, mor: 5, it: { cheese: 1 } }, rum: 'A Villers-le-Gambon una pagesa busca el seu pare, que s\'ha perdut al bosc.' },
    { id: 'q_tanca', kind: 'help', reg: 'Entre-Sambre-et-Meuse', t: 'La tanca cremada', hours: [7, 18],
      g: { at: 'w10:montigny', role: 'farmer', uni: 'cvb', n: 'Joseph Marchal', r: 'pagès' },
      ask: ['La setmana passada uns soldats, no us diré de quin exèrcit, em van cremar la tanca per fer foc. Ara les vaques es passegen per tot el poble.', 'Si m\'ajudeu dues hores a clavar estaques, us donaré pa per a dos dies.'],
      acc: '«Som-hi: dues hores d\'estaques.»',
      steps: [{ k: 'time', h: 2, fat: 12, d: 'Clavar estaques dues hores al prat del pagès (de dia, de 7 a 16 h).' }],
      work: 'La companyia clava estaques dues hores. Les vaques ja no sortiran del prat.',
      rw: { pa: 3, mor: 4 }, rum: 'A Montigny-le-Tilleul un pagès necessita braços per refer una tanca.' },
    { id: 'q_carro', kind: 'help', reg: 'Entre-Sambre-et-Meuse', t: 'L\'eix trencat', hours: [6, 20],
      g: { at: 'w10:gozee', role: 'refugee', f: 1, uni: 'cvw', n: 'Catherine Jacquet', r: 'refugiada' },
      ask: ['Fugim de les ribes del Sambre amb el que hem pogut carregar, i a la sortida del poble se\'ns ha trencat l\'eix del carro.', 'Sola no l\'aixeco, i el meu home… el meu home no hi és. Només una hora, soldats, si us plau.'],
      acc: '«Una hora: som-hi.»',
      steps: [{ k: 'time', h: 1, fat: 8, d: 'Ajudar una hora a aixecar el carro de la família (de dia).' }],
      work: 'Sis homes aixequen el carro, el ferrer del poble hi posa un eix nou i la família torna al camí. La petita saluda la companyia fins que la perd de vista.',
      rw: { mor: 7 }, rum: 'A Gozée hi ha una família de refugiats amb el carro trencat.' },

    // ----- the Ardennes and the Meuse -----
    { id: 'q_herbes', kind: 'gather', reg: 'Ardenes', t: 'Herbes per a l\'hospici',
      g: { at: 'w8:bouillon', role: 'washer', f: 1, uni: 'cvx', n: 'Agnès Collignon', r: 'infermera de l\'hospici' },
      ask: ['A l\'hospici tenim sis soldats amb febres, i ni una fulla de sàlvia.', 'Abans em deien germana; ara, ciutadana. Si trobeu herbes remeieres pels marges, porteu-me\'n dos poms.'],
      acc: '«Mirarem pels marges.»',
      steps: [{ k: 'have', it: 'herbs', n: 2, d: 'Trobar dos poms d\'herbes remeieres, pels marges dels camins i a la vora dels boscos.' },
        { k: 'talk', a: 'g', d: 'Portar-los a la infermera de l\'hospici de Bouillon.' }],
      rem: 'Dos poms d\'herbes, soldats: sàlvia, farigola, milfulles… el que trobeu.',
      back: ['Sàlvia, farigola, milfulles… Els malalts dormiran millor aquesta nit. Teniu, una olla de mel per a la gola.'],
      rw: { mor: 5, it: { honey: 1 } }, rum: 'A Bouillon, la infermera de l\'hospici busca herbes remeieres per als malalts.' },
    { id: 'q_cervol', kind: 'hunt', reg: 'Ardenes', t: 'Un cérvol per al casament',
      g: { at: 'w8:bouillon', role: 'keeper', uni: 'cvl', n: 'Remacle Lejeune', r: 'hostaler' },
      ask: ['Dissabte la meva filla es casa amb un noi de Corbion, i al castell ja no hi ha senyor que regali un cérvol per al banquet.', 'Si els vostres caçadors em porten carn de caça, us pagaré amb un pernil de les Ardenes, fumat amb ginebró.'],
      acc: '«Els caçadors s\'hi posen.»',
      steps: [{ k: 'have', it: 'venison', n: 1, d: 'Caçar un cabirol o un cérvol als boscos (fes Halte prop de la caça i prem E per enviar-hi dos caçadors).' },
        { k: 'talk', a: 'g', d: 'Portar la carn a l\'hostaler de Bouillon.' }],
      rem: 'Carn de caça, soldats, abans de dissabte.',
      back: ['Una cuixa de cérvol! Ara sí que tindrem banquet. Teniu el pernil. I escolteu: a Corbion els faran falta braços per parar les taules.'],
      rw: { mor: 3, it: { ham: 1 } }, next: 'q_noces', rum: 'L\'hostaler de Bouillon casa la filla i busca carn de caça per al banquet.' },
    { id: 'q_noces', kind: 'help', reg: 'Ardenes', t: 'El casament de Corbion', need: 'q_cervol', hours: [8, 19],
      g: { at: 'w8:corbion', role: 'walker', f: 1, uni: 'cvx', n: 'Thérèse Lejeune', r: 'la núvia' },
      ask: ['Sou els soldats que han portat el cérvol? El pare diu que sou gent de bé.', 'Els homes del poble són a l\'exèrcit, o amagats perquè no se\'ls enduguin. Ens ajudaríeu a parar les taules i a portar els bancs? Una hora, i després hi ha ball.'],
      acc: '«Una hora de feina, i després el ball.»',
      steps: [{ k: 'time', h: 1, fat: 5, d: 'Parar les taules del casament de Corbion (una hora, de dia).' }],
      work: 'La companyia porta bancs i taules una hora. Després toca un violí, es balla, i els homes tornen a la companyia cantant.',
      rw: { mor: 8, pa: 2 }, rum: 'A Corbion fan un casament i necessiten braços per parar les taules.' },
    { id: 'q_senglar', kind: 'hunt', reg: 'Ardenes', t: 'El senglar de Poupehan',
      g: { at: 'w8:poupehan', role: 'farmer', uni: 'cvb', n: 'Servais Lhoest', r: 'pagès' },
      ask: ['Un senglar em remena el camp de patates cada nit. Li paro trampes i no hi cau mai.', 'Si els vostres caçadors el maten, porteu-me\'n l\'ullal, que el clavaré a la porta. Us donaré ous i cinc sous que vaig amagar de la requisa.'],
      acc: '«El caçarem.»',
      steps: [{ k: 'have', it: 'tusk', n: 1, d: 'Caçar un senglar als boscos de les Ardenes i portar-ne l\'ullal.' },
        { k: 'talk', a: 'g', d: 'Portar l\'ullal al pagès de Poupehan.' }],
      rem: 'L\'ullal del senglar, soldats. El reconeixereu: és el més lleig del bosc.',
      back: ['És ell, el lladre! Teniu els ous i els sous, com vam quedar.'],
      rw: { sous: 5, it: { eggs: 1 } }, rum: 'A Poupehan un pagès pagaria bé l\'ullal del senglar que li destrossa el camp.' },
    { id: 'q_pells', kind: 'hunt', reg: 'Ardenes', t: 'Pells per al pelleter',
      g: { at: 'givet', role: 'keeper', uni: 'cvl', n: 'Lambert Gilson', r: 'pelleter' },
      ask: ['Sóc pelleter. Aquest hivern els barquers del Mosa em compren tot el que faig, i ja no em queden pells.', 'Si els vostres caçadors em porten dues pells de conill o de llebre, us donaré un bon tros de cuir per a les sabates.'],
      acc: '«Els caçadors us les aconseguiran.»',
      steps: [{ k: 'have', it: 'pelts', n: 2, d: 'Caçar conills o llebres fins a tenir dues pells.' },
        { k: 'talk', a: 'g', d: 'Portar-les al pelleter de Givet.' }],
      rem: 'Dues pells, soldats. I sense forats de bala, si pot ser.',
      back: ['Ben arrencades i sense forats. Teniu el cuir: el sabater us en farà dues soles.'],
      rw: { sous: 2, it: { leather: 1 } }, rum: 'A Givet el pelleter compra pells de conill i paga en cuir.' },

    // ----- the Avesnois -----
    { id: 'q_ferrer', kind: 'fetch', reg: 'Avesnois', t: 'La manxa del ferrer',
      g: { at: 'w7:avesnes', role: 'keeper', uni: 'cvs', n: 'Mestre Fauconnier', r: 'ferrer' },
      ask: ['La manxa de la farga té un forat com un puny, i sense manxa no puc ferrar ni els cavalls dels vostres oficials.', 'Porteu-me un tros de cuir, que el sabater en ven, i us pagaré amb pedres de foguer de les bones.'],
      acc: '«Us portarem el cuir.»',
      steps: [{ k: 'have', it: 'leather', n: 1, shop: 'cobbler', d: 'Aconseguir un tros de cuir (el sabater en ven).' },
        { k: 'talk', a: 'g', d: 'Portar-lo al ferrer d\'Avesnes.' }],
      rem: 'Un tros de cuir, soldats. No cal que sigui bonic, només que aguanti.',
      back: ['Bon cuir. Demà tornaré a tenir foc. Teniu les pedres: rosses, de Meusnes.'],
      rw: { sous: 2, it: { flints: 10 } }, rum: 'A Avesnes el ferrer necessita cuir per a la manxa i paga en pedres de foguer.' },

    // ----- maritime Flanders -----
    { id: 'q_nen', kind: 'find', reg: 'Flandes marítim', t: 'El nen del pantà',
      g: { at: 'w5:killem', role: 'farmer', f: 1, uni: 'cvw', n: 'Anneke Vandamme', r: 'pagesa' },
      x: { at: 'marsh@w5:panta', role: 'child', uni: 'cvb', sc: 0.62, n: 'En Pieter' },
      ask: ['El meu Pieter, que té nou anys, ha anat al pantà a buscar ous d\'ànec aquest matí, i no ha tornat.', 'Allà hi ha forats d\'aigua que no es veuen sota l\'herba. Jo no hi puc anar amb la petita al braç… Me\'l trobaríeu?'],
      acc: '«El trobarem.»',
      steps: [{ k: 'find', a: 'x', d: 'Buscar en Pieter al pantà de prop de Killem (la brúixola marca la zona).' },
        { k: 'talk', a: 'g', d: 'Tornar-lo a la seva mare, a Killem.' }],
      found: ['Aquí és! En Pieter, enfangat fins a les orelles i amb el barret ple d\'ous. En Fournier se\'l carrega a l\'esquena fins a la companyia.'],
      rem: 'Al pantà, soldats. Porta una camisa blava.',
      back: ['Pieter! Mira com vas… Gràcies, soldats, gràcies. Teniu, quedeu-vos els ous que ha trobat.'],
      rw: { mor: 6, it: { eggs: 1 } }, rum: 'A Killem una mare busca el seu fill, que s\'ha perdut al pantà.' },
    { id: 'q_vetera', kind: 'fetch', reg: 'Flandes marítim', t: 'Tabac per al veterà',
      g: { at: 'w4:rexpoede', role: 'walker', uni: 'cvl', n: 'Jacques Verbeke', r: 'veterà de Fontenoy' },
      ask: ['Jo vaig ser a Fontenoy, nois, el quaranta-cinc, amb les Gardes françaises. «Senyors anglesos, dispareu primer», van dir els nostres oficials. I els anglesos van disparar primer, i ens van fer mal.', 'Des de Sant Miquel que no tinc res per fumar. Si em porteu una bossa de tabac, us donaré una cosa que a mi ja no em fa servei.'],
      acc: '«Us portarem tabac, avi.»',
      steps: [{ k: 'have', it: 'tobacco', n: 1, d: 'Aconseguir una bossa de tabac (la taverna i la cantinera en venen).' },
        { k: 'talk', a: 'g', d: 'Portar-la al veterà de Rexpoëde.' }],
      rem: 'Tabac, nois. De Flandes, si pot ser: el de Virgínia em fa tossir.',
      back: ['Tabac de Flandes… Aah. Teniu, nois: el meu medalló de veterà, de vint-i-quatre anys de servei. Porteu-lo vosaltres, que encara marxeu.'],
      rw: { mor: 3, it: { medal: 1 } }, rum: 'A Rexpoëde un vell soldat de Fontenoy demana tabac, i diu que el pagarà bé.' },

    // ----- the valley of the Lys -----
    { id: 'q_anell', kind: 'find', reg: 'La vall del Lys', t: 'L\'anell del Lys',
      g: { at: 'w6:linselles', role: 'washer', f: 1, uni: 'cvx', n: 'Lisbeth Mertens', r: 'bugadera' },
      x: { at: 'water@w6:lys', obj: true, n: 'L\'anell' },
      ask: ['Ahir rentava la roba al Lys, i l\'anell de la meva mare em va relliscar del dit. Era tot el que em quedava d\'ella.', 'Va caure prop de la riba, entre els joncs on amaren el lli. Entre tots, potser el trobaríeu…'],
      acc: '«El buscarem a la riba.»',
      steps: [{ k: 'find', a: 'x', d: 'Buscar l\'anell a la riba del Lys, entre els joncs (la brúixola marca la zona).' },
        { k: 'talk', a: 'g', d: 'Tornar-lo a la bugadera de Linselles.' }],
      found: ['En Fournier s\'ha mullat fins als genolls, però aquí el té: un anell prim de plata, amb una inicial gravada.'],
      rem: 'Prop de la riba, entre els joncs. És petit, de plata.',
      back: ['L\'anell!… No em feu cas, que ploro. Teniu, és poc: dos sous i la pipa del meu home. Ell ja no la fuma.'],
      rw: { sous: 2, mor: 5, it: { pipe: 1 } }, rum: 'A Linselles una bugadera ha perdut l\'anell de la seva mare al Lys.' },

    // ----- Brabant -----
    { id: 'q_cervesa', kind: 'fetch', reg: 'Brabant', t: 'Llenya per al cerveser',
      g: { at: 'w3:boutersem', role: 'keeper', uni: 'cvl', n: 'Wouter Peeters', r: 'cerveser' },
      ask: ['Per fer cervesa cal foc, i la llenya se l\'han emportada els soldats per als bivacs.', 'Porteu-me tres feixos de llenya i us donaré un barrilet per a la companyia.'],
      acc: '«Us portarem la llenya.»',
      steps: [{ k: 'have', it: 'firewood', n: 3, d: 'Recollir tres feixos de llenya (es troben a la vora dels boscos).' },
        { k: 'talk', a: 'g', d: 'Portar-la al cerveser de Boutersem.' }],
      rem: 'Tres feixos de llenya seca, soldats. La molla no crema.',
      back: ['Llenya seca, de la bona. La cervesa que en faré no serà a punt fins d\'aquí a quinze dies, i ja no hi sereu. Teniu, us dono la que tinc ara.'],
      rw: { mor: 8, sous: 1 }, rum: 'A Boutersem el cerveser paga en cervesa qui li porti llenya.' },
    { id: 'q_moli', kind: 'help', reg: 'Brabant', t: 'Les aspes del molí', hours: [7, 18],
      g: { at: 'w2:wommersom', role: 'walker', uni: 'cvb', n: 'Jan Goethals', r: 'moliner' },
      ask: ['La ventada de dimarts em va esquinçar les teles de dues aspes del molí. Sense aspes no puc moldre, i sense farina no hi ha pa, tampoc per a vosaltres.', 'Si em doneu dues hores per pujar i lligar les teles noves, us pagaré en pa.'],
      acc: '«Dues hores: som-hi.»',
      steps: [{ k: 'time', h: 2, fat: 10, d: 'Ajudar el moliner dues hores a pujar les teles de les aspes (de dia).' }],
      work: 'Els més lleugers pugen a les aspes i els altres estiren les cordes. Al cap de dues hores el molí torna a girar, i el moliner no para de donar-nos les gràcies.',
      rw: { pa: 4, mor: 3 }, rum: 'A Wommersom el moliner necessita ajuda per refer les aspes.' },

    // ----- the officers at the posts -----
    { id: 'q_desertor', kind: 'find', mil: true, reg: 'Avesnois', t: 'El desertor', post: 'c1n7',
      g: { at: 'post@c1n7', role: 'soldier', uni: 'of', n: 'Capità Fromentin', r: 'oficial de la divisió Balland' },
      x: { at: 'wood@w7:aubin', role: 'soldier', uni: 'vb', n: 'Mathieu Huet' },
      ask: ['Chasseurs, un moment. Ahir a la nit va desertar un voluntari del meu batalló, un tal Mathieu Huet, de divuit anys. Els de la seva escamota diuen que és de Saint-Aubin i que enyora la mare.', 'Si el porten els gendarmes, anirà a consell de guerra. Si torna amb vosaltres, de grat, ho deixarem en una falta de llista. Busqueu-lo al bosc de prop de Saint-Aubin.'],
      acc: '«El portarem, capità.»',
      steps: [{ k: 'find', a: 'x', d: 'Buscar el desertor al bosc de prop de Saint-Aubin (la brúixola marca la zona).' },
        { k: 'talk', a: 'g', d: 'Tornar-lo al capità Fromentin, al camp de la divisió Balland.' }],
      found: ['És ell: un noi prim, assegut sota un faig amb el fusell entre els genolls. No fuig. Li he parlat de Marsella i de la meva mare, i ell m\'ha parlat de la seva. Ve amb nosaltres, de grat.'],
      rem: 'Al bosc de Saint-Aubin, chasseurs. Que torni de grat: és l\'única manera de salvar-lo.',
      back: ['Huet. Tornes de grat, oi? Bé. Una falta de llista i tres nits de guàrdia. Gràcies, chasseurs. Ara ningú no l\'haurà d\'afusellar.'],
      rw: { sous: 4, mor: 5 }, rum: 'Al camp de la divisió Balland un capità busca un desertor que s\'amaga als boscos de Saint-Aubin.' },
    { id: 'q_despatx', kind: 'find', mil: true, reg: 'Entre-Sambre-et-Meuse', t: 'El despatx perdut', post: 'c1n9',
      g: { at: 'post@c1n9', role: 'soldier', uni: 'of', n: 'Tinent Rouvier', r: 'oficial de guàrdia' },
      x: { at: 'road@int1:philippeville,w9:mariembourg', obj: true, n: 'El despatx' },
      ask: ['El correu de Mariembourg ha arribat a peu i amb el cap obert: el cavall es va espantar al bosc i el va llençar.', 'Portava un despatx per al general, i l\'ha perdut. Ha de ser al camí, entre aquí i Mariembourg. No vull que el trobi un pagès i el vengui als austríacs.'],
      acc: '«El trobarem, tinent.»',
      steps: [{ k: 'find', a: 'x', d: 'Trobar el despatx al camí de Philippeville a Mariembourg (la brúixola marca la zona).' },
        { k: 'talk', a: 'g', d: 'Tornar-lo al tinent Rouvier, a la guàrdia de Philippeville.' }],
      found: ['Aquí és, a la cuneta: una cartera de cuir amb el segell sencer. Ningú no l\'ha obert.'],
      rem: 'Al camí de Mariembourg, chasseurs. Una cartera de cuir amb el segell del general.',
      back: ['El segell és sencer. Bona feina, chasseurs: el general ho sabrà.'],
      rw: { sous: 5, mor: 4, it: { cartridges: 1 } }, rum: 'A la guàrdia de Philippeville busquen un despatx que un correu va perdre pel camí.' },
    { id: 'q_farratge', kind: 'deliver', mil: true, reg: 'Entre-Sambre-et-Meuse', t: 'Fenc per a l\'artilleria', post: 'c1n10',
      g: { at: 'post@c1n10', role: 'soldier', uni: 'of', n: 'Tinent Morel', r: 'oficial de l\'artilleria' },
      r: { at: 'barn@w10:chatelet', role: 'farmer', uni: 'cvb', n: 'Englebert Lhomme', r: 'pagès' },
      ask: ['Els cavalls de l\'artilleria no mengen des d\'ahir. A la masia de vora Châtelet hi ha fenc: aneu-hi amb aquest bo de requisa.', 'Pagueu amb el bo, i res de baionetes. El pagès protestarà; vosaltres carregueu.'],
      acc: '«Hi anem, tinent.»',
      steps: [{ k: 'talk', a: 'r', d: 'Anar a la masia de vora Châtelet i requisar el fenc amb el bo.' },
        { k: 'talk', a: 'g', d: 'Tornar amb el fenc al tinent Morel.' }],
      rcv: ['Un altre bo de requisa? Ja en tinc una capsa plena. Amb paper no alimento les vaques.', 'Bé… Carregueu, carregueu. Però deixeu-me\'n una mica per a l\'hivern.'],
      rcvB: 'Li hem deixat la meitat del paller. El bo no ho diu, però no el podíem deixar sense res.',
      rem: 'A la masia de vora Châtelet, chasseurs. El fenc, no les gallines.',
      back: ['Fenc per a tres dies. Ara els cavalls podran tirar dels canons.'],
      rw: { sous: 4, pa: 2 }, rum: 'Els artillers de prop de Châtelet busquen qui els porti fenc d\'una masia.' },
    { id: 'q_reconeixement', kind: 'scout', mil: true, reg: 'Brabant', t: 'Mirant la plana de la Gette', post: 'c1n2',
      g: { at: 'post@c1n2', role: 'soldier', uni: 'of', n: 'Capità Lebrun', r: 'ajudant de camp del general Le Veneur' },
      ask: ['Chasseurs, necessito que algú miri des d\'alt. Des del molí de Wommersom es veu tota la plana de la Gette.', 'Pugeu-hi, compteu els focs i les tendes que vegeu cap a l\'est, i torneu a dir-m\'ho. I que no us vegin.'],
      acc: '«Hi pugem, capità.»',
      steps: [{ k: 'view', near: 'w2:moli', d: 'Pujar al molí de Wommersom i observar la plana cap a l\'est.' },
        { k: 'talk', a: 'g', d: 'Fer l\'informe al capità Lebrun, al camp de la divisió.' }],
      rem: 'El molí de Wommersom, chasseurs. Focs, tendes, cavalls: tot el que vegeu.',
      back: ['Focs a la vora del riu, cavalleria cap a Landen… Ja m\'ho pensava. El general ho sabrà abans de sopar. Teniu, aquesta ullera us farà més servei a vosaltres que a mi.'],
      rw: { sous: 4, mor: 4, it: { spyglass: 1 } }, rum: 'Al camp de la divisió Le Veneur un capità busca qui pugi al molí de Wommersom a mirar.' },
    { id: 'q_ferit', kind: 'find', mil: true, reg: 'Flandes marítim', t: 'El company dels masos', post: 'c1n5', after: 'c1n4',
      g: { at: 'post@c1n5', role: 'soldier', uni: 'of', n: 'Comandant Labassée', r: 'cap del batalló' },
      x: { at: 'barn@w5:masos', role: 'soldier', uni: 'fr', n: 'Jean Pochet' },
      ask: ['Chasseurs. Al pantà ens vam deixar en Jean Pochet, amb una bala a la cuixa. Una pagesa dels masos del sud se\'l va endur a casa seva.', 'Aneu-lo a buscar. Aquí el cirurgià el curarà; allà, si tornen els hannoverians, el faran presoner. Hi aniria jo, però amb aquesta espatlla no puc ni muntar a cavall.'],
      acc: '«L\'anem a buscar, comandant.»',
      steps: [{ k: 'find', a: 'x', d: 'Anar als masos del sud i recollir en Jean Pochet.' },
        { k: 'talk', a: 'g', d: 'Tornar-lo al comandant Labassée.' }],
      found: ['Aquí el tenim: en Pochet, pàl·lid però viu, amb la cuixa embenada amb un llençol. La pagesa ens dona pa per al camí i no vol res. Dos homes el porten en una llitera feta amb dos fusells.'],
      rem: 'Als masos del sud, chasseurs. En Pochet, de la tercera escamota.',
      back: ['Pochet! Viu i amb les dues cames. Al cirurgià, i d\'aquí a un mes, a la línia. Gràcies, chasseurs.'],
      rw: { mor: 8 }, rum: 'El comandant Labassée busca qui vagi a buscar un ferit que es va quedar als masos del sud d\'Hondschoote.' }
  ];
  // ----- the first four errands (written in people.js until 14 December 2026; their words, steps and rewards unchanged) -----
  // Their givers were any farmer, washerwoman or neighbour of the town; they are now named people standing at a door of
  // that town, as every other giver. The letter for Namur is still taken by any neighbour of Namur (r: { any }), in
  // people.js's talk (QUESTS.townTalk). Old saves (W.errands) are mapped onto W.quests by migrate() below. The extra
  // fields they use: acc2 (the giver's words once accepted), fav (Biberon's words then), late (the words out of hours),
  // lblB (the answer that brings the thing back), quote, text and rwT (the diary's), foundEnd (found has its own last
  // line), and the steps near (done while the company is within r of an actor, a place or a shop), lead (a beast led
  // on a rope behind the last file to a place) and buy (a ware bought at a shop, offered there while the step is due).
  // old: true keeps them out of genLocal's count, so that the errands made for those towns stay the same.
  const OLD = [
    { id: 'vaca', old: true, kind: 'find', cat: 'encarrec', reg: 'Avesnois', t: 'La vaca perduda',
      g: { at: 'w7:maroilles', role: 'farmer', uni: 'cvb', n: 'Jean-Baptiste Dubois', r: 'pagès' },
      x: { beast: 'lostCow', kind: 'cow', n: 'La vaca', r: 12, ir: 70, exact: true, hint: 'La Blanqueta, la vaca perduda: fes <b>Halte</b> i prem <b>E</b> per lligar-la.' },
      ask: ['Ai, soldats, que Déu us envia! Aquesta matinada la meva vaca, la Blanqueta, ha trencat la tanca i ha fugit pels prats.', 'És blanca, amb una esquella al coll. Jo no puc deixar la masia sola, amb tanta tropa pels camins… Me la tornaríeu? Us pagaria amb formatge de Maroilles, del bo.'],
      acc: '«La buscarem. Cap on ha tirat?»',
      acc2: [A => { const q = beastAt('vaca') || [A.x, A.y]; return tr('Cap {D}, a uns {M} metres, pels prats de fora del poble. Quan la trobeu, lligueu-la amb una corda i us seguirà darrere la companyia.').replace('{D}', capT(dirTo(A, q))).replace('{M}', mTo(A, q)); }],
      fav: 'Una vaca perduda… Ho apunto al diari. Quan la trobem, la lliguem i que ens segueixi.',
      quote: 'La Blanqueta s\'ha escapat del prat aquesta matinada. És blanca, amb una esquella al coll.',
      text: 'Un pagès de Maroilles ha perdut la vaca. Pastura tota sola en un prat de fora del poble. Cal lligar-la i tornar-la a casa: un chasseur la porta amb una corda darrere la companyia.',
      steps: [{ k: 'near', a: 'x', r: 14, d: 'Trobar la Blanqueta als prats de fora de Maroilles (❗ a la brúixola).' },
        { k: 'find', a: 'x', d: 'Fer Halte al seu costat i prémer E per lligar-la.' },
        { k: 'lead', to: 'w7:maroilles', say: 'Ja som a Maroilles amb la Blanqueta. Ara busquem el pagès, que ens deu un formatge.', d: 'Tornar a Maroilles amb la vaca, que segueix la companyia.' },
        { k: 'talk', a: 'g', d: 'Parlar amb el pagès (E) i tornar-li la vaca.' }],
      found: ['Aquí la tenim: la Blanqueta! En Lefon li lliga una corda a les banyes i la vaca ens segueix darrere la companyia.', 'Ara, cap a Maroilles, a buscar el pagès.'], foundEnd: true,
      rem: A => { const c = beastAt('vaca'); return c && stepAt(Q.vaca) < 2 ? tr('Encara no l\'heu trobada? Mireu cap {D}, a uns {M} metres. És blanca i porta esquella.').replace('{D}', capT(dirTo(A, c))).replace('{M}', mTo(A, c)) : 'Ja la porteu? Que no s\'escapi, que és més tossuda que un sergent.'; },
      lblB: '«Us portem la Blanqueta.»',
      back: ['La Blanqueta! Que Déu us ho pagui… i jo també: aquí teniu formatge de Maroilles. Fa pudor, però alimenta.'],
      rw: { pa: 2, mor: 4 }, rwT: 'Formatge de Maroilles: 2 racions de pa i +4 de moral.' },
    { id: 'carta', old: true, kind: 'deliver', reg: 'Ardenes', t: 'Una carta per a Namur',
      g: { at: 'givet', role: 'washer', f: 1, uni: 'cvw', n: 'Barbe Delhaye', r: 'bugadera' },
      r: { at: 'namur', any: true },
      ask: ['Soldats, aneu cap al nord, cap a Namur? El meu fill és vicari a l\'església de Sant Joan Baptista, allà.', 'El correu ja no passa pel Mosa i ell no sap si som vius. Li portaríeu aquesta carta? A Namur, qualsevol veí us dirà on trobar-lo.'],
      acc: '«L\'hi portarem. Doneu-nos-la.»',
      acc2: ['Déu us ho pagui. Guardeu-la dins la casaca, que no es mulli.'],
      fav: A => { const to = placeOf('namur'); return to ? tr('Una carta per a Namur. Quan hi passem, la donem a qualsevol veí. Namur queda a uns {M} metres.').replace('{M}', mTo(A, [to.x, to.y]))
        : 'Una carta per a Namur. Quan hi passem, la donem a qualsevol veí.'; },
      quote: 'El meu fill és vicari a Sant Joan Baptista, a Namur. Doneu-li aquesta carta: és tot el que li puc dir, que som vius.',
      text: 'Una dona de Givet no pot escriure al seu fill perquè el correu ja no passa. La carta la pot recollir qualsevol veí de Namur, que la farà arribar al vicari.',
      steps: [{ k: 'near', place: 'namur', r: 200, d: 'Marxar fins a Namur (❗ a la brúixola).' },
        { k: 'talk', a: 'r', d: 'Fer Halte prop d\'un veí de Namur i donar-li la carta (E).' }],
      rem: 'Encara la porteu? A Namur, a qualsevol veí. Que Déu us guiï.',
      lbl: '«Portem una carta de Givet per al vicari.»',
      rcv: ['Una carta de Givet? És de la mare del vicari! L\'hi duré de seguida. Teniu, per al camí: no és gaire, però és de cor.'],
      rw: { mor: 5, sous: 3 }, rwT: '+5 de moral i 3 sous.' },
    { id: 'nen', old: true, kind: 'fetch', reg: 'Entre-Sambre-et-Meuse', t: 'La nena malalta',
      g: { at: 'int1:sautour', role: 'washer', f: 1, uni: 'cvx', n: 'Jeanne Martin', r: 'bugadera' },
      ask: ['Soldats… perdoneu que us aturi. La meva petita crema de febre des de fa tres dies, i no menja.', 'A Philippeville hi ha un cirurgià de l\'exèrcit que té escorça de quina, el remei per a les febres. Jo no la puc deixar sola. Si me\'n portéssiu una mica…'],
      acc: '«Hi anirem. Quant costa?»',
      acc2: ['Dos sous, com a molt. Ara no els tinc, però quan pugui us els tornaré.'],
      fav: 'Philippeville, doncs. Dos sous d\'escorça, i tornem corrent.',
      quote: 'La meva petita crema de febre des de fa tres dies. A Philippeville hi ha un cirurgià que té escorça de quina.',
      text: 'Una mare de Sautour no pot deixar la filla malalta. L\'escorça de quina, el remei per a les febres, la ven el cirurgià de l\'exèrcit de Philippeville.',
      steps: [{ k: 'near', shop: 'surgeon', from: 'int1:sautour', r: 40, d: 'Anar al cirurgià de Philippeville (❗ a la brúixola).' },
        { k: 'buy', shop: 'surgeon', from: 'int1:sautour', ware: 'remei', buy: 'Escorça de quina per a la nena de Sautour', price: 2, d: 'Fer Halte davant del cirurgià, prémer E i comprar l\'escorça de quina (2 sous).' },
        { k: 'talk', a: 'g', d: 'Tornar a Sautour i donar-la a la mare (E).' }],
      rem: 'El cirurgià és a Philippeville. Correu, que la nena no millora.',
      lblB: '«Us portem l\'escorça de quina.»',
      back: ['Escorça de quina! Ara sí que podrà dormir. No us oblidaré mai.'],
      rw: { mor: 8 }, rwT: '+8 de moral.' },
    { id: 'collita', old: true, kind: 'help', reg: 'Brabant', t: 'La collita', hours: [7, 18],
      g: { at: 'w2:tirlemont', role: 'farmer', uni: 'cvb', n: 'Joos Dewulf', r: 'pagès' },
      ask: ['El blat ja és a punt i els meus fills són a l\'exèrcit… de l\'emperador, per desgràcia. Sol no el segaré mai a temps.', 'Si em doneu dues hores, us donaré pa per a tres dies. Només és lligar garbes, aquí al camp del costat.'],
      acc: '«Som-hi: dues hores de garbes.»',
      late: 'Ara no és hora. Torneu entre les set del matí i les quatre de la tarda.',
      quote: 'El blat està a punt i els meus fills són a l\'exèrcit. Si em podeu donar dues hores…',
      text: 'Un pagès de Tirlemont necessita mans per lligar garbes. És feina de dia: la companyia hi passa dues hores.',
      steps: [{ k: 'time', h: 2, d: 'Lligar garbes dues hores al camp del pagès (de 7 a 16 h).' }],
      work: 'La companyia lliga garbes dues hores al sol. Els homes tornen cansats però contents.',
      rw: { pa: 4, mor: 5, fat: 15 }, rwT: '3 dies de pa (4 racions) i +5 de moral; +15 de fatiga.' }
  ];
  for (const q of OLD) QDEF.push(q);
  // the errands' stages (owner, 26 December 2026: more depth; errands.js): the steps, words and people of errands.js take
  // the place of the hours of work and the plain finds written above, and its own new errands are added
  if (window.ERRANDS) ERRANDS.edit(QDEF);
  const Q = {}; for (const q of QDEF) Q[q.id] = q;

  // ---------- the local errands (owner, 9 December 2026) ----------
  // Every errand has a kind of its own, in words: Rescat (a person to find), Recol·lecta
  // (gathering and hunting), Encàrrec (to carry, to fetch, a thing lost), Feina (a hand at work), Exploració (to look
  // from a height) and Militar (the army's service); the campaign's orders are the Principal ones. Beside the errands
  // written by hand above, each town has two or three of its own, each city four or five, and each road between two
  // neighbouring towns one: they are made from the templates below when the world is first built, the same every time
  // (their ids come from the town and the template), in Catalan and in English (the English is added to the dictionary).
  // One badge for all (owner, 25 December 2026: the symbols changed with whoever asked, and are to be one): every errand,
  // of any kind and giver, carries the same one, the ❗ the game's texts speak of (icons.js 'errand'), over the head, on
  // the compass, the minimap, the map and in the legend. The kind is only a word on the map's card.
  const MARK = 'errand';
  const CAT = { rescat: 'Rescat', recol: 'Recol·lecta', encarrec: 'Encàrrec', feina: 'Feina', explora: 'Exploració', militar: 'Militar' };
  const catOf = q => q.cat || (q.mil ? 'militar' : q.kind === 'gather' || q.kind === 'hunt' ? 'recol' : q.kind === 'help' ? 'feina' : q.kind === 'scout' ? 'explora'
    : q.kind === 'find' ? (q.x && q.x.obj ? 'encarrec' : 'rescat') : 'encarrec');
  // the English of the generated texts: pairs kept here and put into the dictionary whenever it is (re)loaded
  const ENP = [];
  const enName = s => (typeof I18N !== 'undefined' && I18N.map.get(s)) || s;
  function addEN() {
    if (typeof I18N === 'undefined' || !ENP.length || I18N.lang === 'ca') return;
    for (const [ca, en] of ENP) if (!I18N.map.has(ca)) I18N.map.set(ca, en());
    I18N.ready = I18N.map.size > 0; I18N.memo.clear();
  }
  if (typeof window.i18nSetDict === 'function') { const sd = window.i18nSetDict; window.i18nSetDict = function () { const r = sd.apply(this, arguments); addEN(); return r; }; }
  // a text in both languages: {K} is filled from v (a string, the same in both, or { ca, en })
  // Catalan elision once the names are in: «d'Ypres», «l'Hendrik» (as world.js's «El campanar d'»)
  const elide = s => s.replace(/\bde ([AEIOUÀÈÉÍÒÓÚHaeiouàèéíòóúh])/g, 'd\'$1').replace(/\ben ([AEIOUÀÈÉÍÒÓÚH])/g, 'l\'$1');
  const fill = (s, v, en) => { const o = s.replace(/\{(\w+)\}/g, (m, k) => { const x = v[k]; if (x === undefined) return m; if (typeof x === 'string') return en ? enName(x) : x; return en ? (typeof x.en === 'function' ? x.en() : x.en) : x.ca; }); return en ? o : elide(o); };
  const BI = (v) => (ca, en) => { const c = fill(ca, v, false); ENP.push([c, () => fill(en, v, true)]); return c; };

  const REG = { int1: 'Entre-Sambre-et-Meuse', w9: 'Entre-Sambre-et-Meuse', w10: 'Entre-Sambre-et-Meuse', w8: 'Ardenes', w7: 'Avesnois', w4: 'Flandes marítim', w5: 'Flandes marítim', w6: 'La vall del Lys', w3: 'Brabant', w2: 'Brabant' };
  const FLEM = { 'Flandes marítim': 1, 'La vall del Lys': 1, 'Brabant': 1 };                    // where the people have Flemish names
  const NM = {
    fl: { m: ['Hendrik', 'Bavo', 'Lodewijk', 'Gerrit', 'Karel', 'Frans', 'Cornelis', 'Lieven', 'Maarten', 'Jozef', 'Adriaan', 'Gillis'],
      f: ['Neeltje', 'Leentje', 'Mieke', 'Katelijne', 'Grietje', 'Barbara', 'Johanna', 'Trees', 'Margriet', 'Clara'],
      s: ['Bauwens', 'Wouters', 'Dhondt', 'Janssens', 'De Smet', 'Verhaeghe', 'Claeys', 'Maes', 'Willems', 'Goossens', 'Van Acker', 'De Vos', 'Coppens', 'Lauwers'] },
    wa: { m: ['Jean-Pierre', 'Hippolyte', 'Léonard', 'Arnould', 'Michel', 'Victor', 'Dieudonné', 'Ghislain', 'Walthère', 'Henri', 'Gérard', 'Mathias', 'Quirin', 'Pierre'],
      f: ['Marie-Josèphe', 'Élisabeth', 'Marie-Claire', 'Odile', 'Ursule', 'Monique', 'Colette', 'Françoise', 'Marie-Anne', 'Gertrude'],
      s: ['Fontaine', 'Wéry', 'Thiry', 'Gobert', 'Grégoire', 'Gérardy', 'Leclercq', 'Lambotte', 'Delvaux', 'Piérard', 'Hanquet', 'Goffin', 'Bodart', 'Laloux'] }
  };
  // the people: [Catalan, English, role, uniform, woman]
  const PPL = {
    farmer: ['pagès', 'farmer', 'farmer', 'cvb', 0], farmerF: ['pagesa', 'farmer', 'farmer', 'cvw', 1], weaver: ['teixidor', 'weaver', 'walker', 'cvl', 0],
    inn: ['hostaler', 'innkeeper', 'keeper', 'cvl', 0], innF: ['hostalera', 'innkeeper', 'keeper', 'cvw', 1], miller: ['moliner', 'miller', 'walker', 'cvb', 0],
    washer: ['bugadera', 'washerwoman', 'washer', 'cvx', 1], carter: ['traginer', 'carter', 'walker', 'cvb', 0], widow: ['vídua', 'widow', 'walker', 'cvx', 1],
    shepherd: ['pastor', 'shepherd', 'farmer', 'cvb', 0], master: ['mestre d\'escola', 'schoolmaster', 'walker', 'cvl', 0], brewer: ['cerveser', 'brewer', 'keeper', 'cvs', 0],
    bakerF: ['fornera', 'baker', 'keeper', 'cvw', 1], apoth: ['apotecari', 'apothecary', 'keeper', 'cvl', 0], fisher: ['pescador', 'fisherman', 'walker', 'cvb', 0],
    lace: ['puntaire', 'lacemaker', 'walker', 'cvx', 1], smith: ['ferrer', 'blacksmith', 'keeper', 'cvs', 0], peddler: ['quincallaire', 'pedlar', 'walker', 'cvb', 0],
    major: ['comandant de la plaça', 'town major', 'soldier', 'of', 0], commis: ['comissari de guerres', 'war commissary', 'soldier', 'of', 0], sergeant: ['sergent de la guarnició', 'garrison sergeant', 'soldier', 'fr', 0]
  };
  // the things: [Catalan one, Catalan many, woman, English one, English many]
  const THG = {
    mushrooms: ['paquet de bolets', 'paquets de bolets', 0, 'bundle of mushrooms', 'bundles of mushrooms'], firewood: ['feix de llenya', 'feixos de llenya', 0, 'bundle of firewood', 'bundles of firewood'],
    herbs: ['pom d\'herbes remeieres', 'poms d\'herbes remeieres', 0, 'bunch of herbs', 'bunches of herbs'], berries: ['cistella de mores', 'cistelles de mores', 1, 'basket of blackberries', 'baskets of blackberries'],
    honey: ['olla de mel', 'olles de mel', 1, 'pot of honey', 'pots of honey'], eggs: ['dotzena d\'ous', 'dotzenes d\'ous', 1, 'dozen eggs', 'dozen eggs'],
    feathers: ['feix de plomes', 'feixos de plomes', 0, 'bundle of feathers', 'bundles of feathers'], tobacco: ['bossa de tabac', 'bosses de tabac', 1, 'pouch of tobacco', 'pouches of tobacco'],
    venison: ['cuixa de carn de caça', 'cuixes de carn de caça', 1, 'haunch of venison', 'haunches of venison'], hare: ['llebre', 'llebres', 1, 'hare', 'hares'],
    deerhide: ['pell de cérvol', 'pells de cérvol', 1, 'deer hide', 'deer hides'], pelts: ['feix de pells de conill', 'feixos de pells de conill', 0, 'bundle of rabbit skins', 'bundles of rabbit skins'],
    tusk: ['ullal de senglar', 'ullals de senglar', 0, 'boar\'s tusk', 'boar\'s tusks'], leather: ['tros de cuir', 'trossos de cuir', 0, 'piece of leather', 'pieces of leather'],
    bread: ['pa de munició', 'pans de munició', 0, 'ration loaf', 'ration loaves'], cheese: ['formatge', 'formatges', 0, 'cheese', 'cheeses'],
    socks: ['parell de mitjons', 'parells de mitjons', 0, 'pair of stockings', 'pairs of stockings'], shirt: ['camisa de lli', 'camises de lli', 1, 'linen shirt', 'linen shirts']
  };
  const NUMC = { 0: ['', 'un', 'dos', 'tres', 'quatre', 'cinc'], 1: ['', 'una', 'dues', 'tres', 'quatre', 'cinc'] }, NUME = ['', 'one', 'two', 'three', 'four', 'five'];
  const thing = (it, n) => { const T = THG[it]; return { ca: NUMC[T[2]][n] + ' ' + T[n === 1 ? 0 : 1], en: (n === 1 ? (/^[aeiou]/.test(T[3]) ? 'an' : 'a') : NUME[n]) + ' ' + T[n === 1 ? 3 : 4] }; };
  const SHOP = { leather: 'cobbler', bread: 'baker', cheese: 'baker', honey: 'baker', socks: 'tailor', shirt: 'tailor' };
  const SHOPN = { cobbler: { ca: 'el sabater', en: 'the cobbler' }, baker: { ca: 'el forner', en: 'the baker' }, tailor: { ca: 'el sastre', en: 'the tailor' } };
  const GATHER = { ardennes: ['mushrooms', 'firewood', 'herbs', 'honey'], bocage: ['berries', 'eggs', 'herbs', 'honey'], brabant: ['eggs', 'berries', 'feathers'],
    marsh: ['feathers', 'eggs', 'herbs'], flanders: ['eggs', 'feathers', 'berries'], valley: ['mushrooms', 'herbs', 'firewood', 'berries'] };
  const HUNT = { ardennes: ['tusk', 'venison', 'deerhide'], brabant: ['hare', 'pelts', 'venison'], flanders: ['hare', 'pelts'], marsh: ['venison', 'deerhide'], bocage: ['venison', 'deerhide'], valley: ['venison', 'deerhide'] };
  const GIFTS = ['cheese', 'eggs', 'tobacco', 'socks', 'honey', 'brandy', 'herbs', 'bread'];
  // where the thing or person to find lies, said in both languages
  const WHERE = {
    wood: { ca: 'al bosc de prop de {T}', en: 'in the woods near {T}' }, water: { ca: 'a la vora de l\'aigua, prop de {T}', en: 'by the water near {T}' },
    marsh: { ca: 'al pantà de prop de {T}', en: 'in the marsh near {T}' }, barn: { ca: 'a la masia de prop de {T}', en: 'at the farm near {T}' }
  };

  // the templates: (c) → a def without its id; c: { B (the bilingual maker), R (rng), town, t2 (a neighbour), bio, who(kind) }
  const TPL = {
    rescat: [
      c => { const L = c.loc(['wood', 'water', 'marsh']), k = c.kid(); return { kind: 'find', g: c.who(c.pick(['farmerF', 'widow', 'washer', 'lace'])), x: { at: L.at, role: 'child', uni: 'cvb', sc: 0.62, n: k },
        t: c.B('Un nen perdut a {T}', 'A lost boy in {T}'),
        ask: [c.B('El meu fill, en {X}, va sortir de casa aquest matí i encara no ha tornat. L\'han vist anar cap a l\'aigua i els arbres.', 'My son {X} went out this morning and he hasn\'t come back. Someone saw him heading for the water and the trees.'),
          c.B('Té vuit anys i no té por de res. Sou molts: me\'l podríeu buscar?', 'He\'s eight and he isn\'t afraid of anything. There are lots of you. Could you look for him?')],
        acc: '«El trobarem.»',
        steps: [{ k: 'find', a: 'x', d: c.B('Buscar en {X} {L} (la brúixola marca la zona).', 'Look for {X} {L} (the compass marks the area).') }, { k: 'talk', a: 'g', d: c.B('Tornar-lo a casa, a {T}.', 'Bring him home to {T}.') }],
        found: [c.B('Aquí és: en {X}, xop i enfangat, amb una granota a la butxaca. En Lefon se\'l posa a les espatlles.', 'There he is: {X}, soaked and muddy, with a frog in his pocket. Lefon hoists him onto his shoulders.')],
        rem: c.B('És petit, amb una jaqueta de llana marró. I no fa mai cas de ningú.', 'He\'s small, in a brown wool jacket. And he never listens to anyone.'),
        back: [c.B('{X}! On t\'havies ficat?… Gràcies, soldats. No tinc gaire, però teniu.', '{X}! Where have you been?… Thank you, soldiers. I haven\'t much, but take this.')],
        rw: c.rw({ mor: 6 }), rum: c.B('A {T} una mare busca el seu fill, que no ha tornat a casa.', 'In {T} a mother is looking for her boy, who hasn\'t come home.') }; },
      c => { const L = c.loc(['wood', 'barn']), o = c.nm(0); return { kind: 'find', g: c.who(c.pick(['farmer', 'farmerF', 'weaver'])), x: { at: L.at, role: 'walker', uni: 'cvl', n: o },
        t: c.B('L\'avi que no torna', 'The old man who wandered off'),
        ask: [c.B('El meu pare, en {X}, ja no té el cap per a res: surt a passejar i no sap tornar. Ahir a la tarda va sortir i ha passat la nit fora.', 'My father, {X}, gets muddled these days. He goes out walking and can\'t find his way home. He went out yesterday afternoon and he\'s been out all night.'),
          c.B('Amb aquest fred, a la seva edat… Si el trobeu, porteu-me\'l, que us ho pagaré com pugui.', 'In this cold, at his age… If you find him, bring him back to me. I\'ll pay you what I can.')],
        acc: '«El buscarem.»',
        steps: [{ k: 'find', a: 'x', d: c.B('Buscar en {X} {L} (la brúixola marca la zona).', 'Look for {X} {L} (the compass marks the area).') }, { k: 'talk', a: 'g', d: c.B('Tornar-lo a {T}.', 'Bring him back to {T}.') }],
        found: [c.B('És ell: assegut en una soca, xiulant, tan tranquil. Diu que esperava la diligència de l\'any setanta.', 'It\'s him, sitting on a stump and whistling, not a care in the world. He says he\'s waiting for the 1770 stagecoach.')],
        rem: c.B('És alt i prim, amb un barret de feltre. Si li pregunteu en quin any som, us en dirà un altre.', 'He\'s tall and thin, with a felt hat. Ask him what year it is and he\'ll get it wrong.'),
        back: [c.B('Pare! Ai, Déu meu… Gràcies, soldats. Agafeu això, si us plau.', 'Father! Oh, thank God… Thank you, soldiers. Please, take this.')],
        rw: c.rw({ mor: 5, pa: 2 }), rum: c.B('A {T} busquen un vell que ha passat la nit fora de casa.', 'In {T} they\'re looking for an old man who stayed out all night.') }; },
      c => { const L = c.loc(['wood', 'marsh', 'water']), o = c.nm(0); return { kind: 'find', g: c.who(c.pick(['shepherd', 'farmer', 'carter'])), x: { at: L.at, role: 'walker', uni: 'cvb', n: o },
        t: c.B('El mosso ferit', 'The injured farmhand'),
        ask: [c.B('El meu mosso, en {X}, va anar a tallar vímets i no ha tornat. El gos ha tornat sol, coixejant.', 'My farmhand, {X}, went to cut willow and hasn\'t come back. The dog came home alone, limping.'),
          c.B('Potser ha caigut, potser s\'ha trencat una cama. Jo no hi puc anar: m\'he de quedar amb el bestiar. Hi aniríeu?', 'Maybe he\'s had a fall, maybe he\'s broken a leg. I can\'t go, I have to stay with the animals. Would you go?')],
        acc: '«Hi anirem.»',
        steps: [{ k: 'find', a: 'x', d: c.B('Buscar en {X} {L} (la brúixola marca la zona).', 'Look for {X} {L} (the compass marks the area).') }, { k: 'talk', a: 'g', d: c.B('Tornar-lo al seu amo, a {T}.', 'Bring him back to his master in {T}.') }],
        found: [c.B('El trobem estirat a terra, amb el turmell molt inflat. En Lefon l\'hi embena i dos homes el porten a collibè.', 'We find him lying on the ground with a badly swollen ankle. Lefon binds it up and two men carry him piggyback.')],
        rem: c.B('Té els cabells rossos i una navalla al cinturó. Crideu-lo pel nom: respondrà.', 'He\'s fair-haired, with a knife on his belt. Call his name and he\'ll answer.'),
        back: [c.B('Viu, i gairebé sencer! No sé com pagar-vos-ho, soldats. De moment, teniu això.', 'Alive, and nearly in one piece! I don\'t know how to repay you, soldiers. Take this for now.')],
        rw: c.rw({ mor: 4, sous: 3 }), rum: c.B('A {T} un mosso no ha tornat de tallar vímets.', 'In {T} a farmhand hasn\'t come back from cutting willow.') }; }
    ],
    recol: [
      c => { const it = c.pick(GATHER[c.bio] || GATHER.valley), n = 2 + Math.floor(c.R() * 2), I = thing(it, n); c.set({ I }); return { kind: 'gather', g: c.who(c.pick(['innF', 'inn', 'bakerF', 'widow', 'apoth'])),
        t: c.B('Un encàrrec per a {G}', 'An errand for {G}'),
        ask: [c.B('Soldats! Amb tanta tropa pel país, al mercat ja no hi queda res.', 'Soldiers! With so many troops about, there\'s nothing left at the market.'),
          c.B('Si em porteu {I}, us ho pagaré bé. N\'hi ha per tot arreu, si sabeu buscar.', 'Bring me {I} and I\'ll pay you well. There\'s plenty about, if you know where to look.')],
        acc: '«Us ho portarem.»',
        steps: [{ k: 'have', it, n, d: c.B('Recollir {I} (la companyia ho recull en passar).', 'Gather {I} (the company picks them up as it passes).') }, { k: 'talk', a: 'g', d: c.B('Portar-ho tot a {G}, a {T}.', 'Take them all to {G} in {T}.') }],
        rem: c.B('Recordeu: {I}. Us ho pagaré quan m\'ho porteu.', 'Remember: {I}. I\'ll pay you when you bring them.'),
        back: [c.B('Tot el que us vaig demanar, i bo! Teniu, el que us havia promès.', 'Everything I asked for, and good ones too! Here\'s what I promised you.')],
        rw: c.rw({ sous: 2 + n }, it), rum: c.B('A {T}, {G} paga qui li porti {I}.', 'In {T}, {G} will pay for {I}.') }; },
      c => { const it = c.pick(HUNT[c.bio] || HUNT.valley), I = thing(it, 1); c.set({ I }); return { kind: 'hunt', g: c.who(c.pick(['farmer', 'inn', 'smith', 'brewer', 'innF'])),
        t: c.B('Caça per a {T}', 'Game for {T}'),
        ask: [c.B('Els guardes del senyor ja no hi són, i el bosc és ple de caça. Però jo no tinc fusell, i vosaltres sí.', 'The lord\'s gamekeepers are gone and the woods are full of game. But I\'ve no gun, and you have.'),
          c.B('Porteu-me {I} i us pagaré amb sous i amb una cosa per al camí.', 'Bring me {I} and I\'ll pay you in sous, with something extra for the road.')],
        acc: '«Hi enviarem els caçadors.»',
        steps: [{ k: 'have', it, n: 1, d: c.B('Aconseguir {I} caçant (fes Halte prop de la caça i prem E per enviar-hi dos caçadors).', 'Get {I} by hunting (call Halte near the game and press E to send two hunters).') }, { k: 'talk', a: 'g', d: c.B('Portar-ho a {G}, a {T}.', 'Take it to {G} in {T}.') }],
        rem: c.B('Recordeu: {I}. Ho necessito aviat.', 'Remember: {I}. I need it soon.'),
        back: [c.B('Això mateix! Teniu, el que us havia promès.', 'That\'s just what I wanted. Here\'s what I promised you.')],
        rw: c.rw({ sous: 5, it: { [c.gift(it)]: 1 } }), rum: c.B('A {T}, {G} compraria caça del bosc.', 'In {T}, {G} would buy game from the woods.') }; },
      c => { const it = c.pick(['herbs', 'honey'].filter(k => (GATHER[c.bio] || []).includes(k)).concat(['herbs'])), n = 2, I = thing(it, n); c.set({ I }); return { kind: 'gather', g: c.who('apoth'),
        t: c.B('Els remeis de l\'apotecari', 'The apothecary\'s remedies'),
        ask: [c.B('Tinc mitja vila amb febres, i els soldats de l\'hospital també. I ja no em queda res al rebost.', 'Half the town has a fever, and so have the soldiers in the hospital. And my shelves are empty.'),
          c.B('Porteu-me {I} i us ho pagaré com cal.', 'Bring me {I} and I\'ll pay you properly for them.')],
        acc: '«Ho anirem a buscar.»',
        steps: [{ k: 'have', it, n, d: c.B('Recollir {I} pel camí.', 'Gather {I} along the road.') }, { k: 'talk', a: 'g', d: c.B('Portar-ho a l\'apotecari de {T}.', 'Take them to the apothecary in {T}.') }],
        rem: c.B('Recordeu: {I}. Els malalts no poden esperar.', 'Remember: {I}. The sick can\'t wait.'),
        back: [c.B('Bé, bé. Aquesta nit els malalts tindran el seu remei. Teniu, el que us devia.', 'Good, good. Tonight the sick will have their remedy. Here\'s what I owe you.')],
        rw: c.rw({ mor: 3, sous: 4 }, it), rum: c.B('L\'apotecari de {T} necessita {I}.', 'The apothecary in {T} needs {I}.') }; }
    ],
    encarrec: [
      c => { if (!c.t2) return null; const r = c.who2(c.pick(['farmer', 'weaver', 'inn', 'washer', 'smith', 'farmerF'])); return { kind: 'deliver', g: c.who(c.pick(['widow', 'farmerF', 'weaver', 'master', 'lace'])), r,
        t: c.B('Una carta per a {T2}', 'A letter for {T2}'),
        ask: [c.B('Fa tres mesos que no sé res de la meva família de {T2}. El correu ja no passa, i els traginers tenen por dels camins.', 'I haven\'t heard from my family in {T2} for three months. The post doesn\'t run any more, and the carters are afraid of the roads.'),
          c.B('Vosaltres hi passareu, oi? Porteu aquesta carta a {R}, i doneu-la en mà, que no es perdi.', 'You\'ll be going that way, won\'t you? Take this letter to {R}, and put it in their own hands. I don\'t want it lost.')],
        acc: '«Li portarem la carta.»', give: { letter: 1 },
        steps: [{ k: 'talk', a: 'r', d: c.B('Portar la carta a {R}, a {T2}.', 'Take the letter to {R} in {T2}.') }],
        rem: c.B('A {T2}, a {R}. No la llegiu, que hi ha coses de família.', 'To {R}, in {T2}. And don\'t read it: it\'s family business.'),
        rcv: [c.B('Una carta de {T}? De la família!… Gràcies, soldats. Feia mesos que no en sabíem res.', 'A letter from {T}? From my family!… Thank you, soldiers. We hadn\'t heard a word in months.')],
        take: { letter: 1 }, rw: c.rw({ sous: 3, mor: 3 }), rum: c.B('A {T} algú busca qui porti una carta a {T2}.', 'In {T} someone wants a letter taken to {T2}.') }; },
      c => { const it = c.pick(['leather', 'bread', 'cheese', 'socks', 'shirt']), sh = SHOP[it], I = thing(it, 1); c.set({ I, S: SHOPN[sh] }); return { kind: 'fetch', g: c.who(c.pick(['smith', 'farmer', 'weaver', 'widow', 'shepherd'])),
        t: c.B('Un encàrrec de {G}', 'An errand for {G}'),
        ask: [c.B('No puc deixar la feina ni una hora, i quan plego la botiga ja és tancada.', 'I can\'t leave my work for an hour, and the shop\'s shut by the time I finish.'),
          c.B('Si em porteu {I}, que {S} en ven, us ho tornaré amb escreix.', 'If you bring me {I} ({S} sells them), I\'ll pay you back and a bit more.')],
        acc: '«Ho aconseguirem.»',
        steps: [{ k: 'have', it, n: 1, shop: sh, d: c.B('Aconseguir {I} ({S} en ven).', 'Get {I} ({S} sells them).') }, { k: 'talk', a: 'g', d: c.B('Portar-ho a {G}, a {T}.', 'Take it to {G} in {T}.') }],
        rem: c.B('Recordeu: {I}, que en ven {S}.', 'Remember: {I}. You can get it from {S}.'),
        back: [c.B('Això mateix! Teniu els diners, i una mica més pel camí.', 'That\'s the one! Here\'s your money, and a bit extra for the road.')],
        take: { [it]: 1 }, rw: c.rw({ sous: it === 'shirt' ? 6 : 5, mor: 2 }, it), rum: c.B('A {T}, {G} busca qui li porti {I}.', 'In {T}, {G} wants someone to bring {I}.') }; },
      c => { const L = c.loc(['water', 'wood']), O = c.pick([['L\'escapulari', 'The scapular', 'un escapulari de drap amb una medalla', 'a cloth scapular with a medal'], ['La bossa dels diners', 'The purse', 'una bossa de cuir amb monedes', 'a leather purse with coins'],
        ['El rellotge de butxaca', 'The pocket watch', 'un rellotge de butxaca de llautó', 'a brass pocket watch'], ['Les claus del molí', 'The mill keys', 'un anell de ferro amb tres claus', 'an iron ring with three keys']]); c.set({ O: { ca: O[2], en: O[3] } });
        return { kind: 'find', cat: 'encarrec', g: c.who(c.pick(['washer', 'miller', 'fisher', 'farmerF', 'brewer'])), x: { at: L.at, obj: true, n: c.B(O[0], O[1]) },
        t: c.B(O[0], O[1]),
        ask: [c.B('Ahir vaig perdre {O} {L}. Hi he tornat tres vegades i no ho trobo.', 'Yesterday I lost {O} {L}. I\'ve been back three times and I can\'t find it.'),
          c.B('Sou molts, potser tindreu més sort. Si ho trobeu, us ho agrairé de debò.', 'There are lots of you, you might have better luck. If you find it, I\'ll be very grateful.')],
        acc: '«Ho buscarem.»',
        steps: [{ k: 'find', a: 'x', d: c.B('Buscar {O} {L} (la brúixola marca la zona).', 'Look for {O} {L} (the compass marks the area).') }, { k: 'talk', a: 'g', d: c.B('Tornar-ho a {G}, a {T}.', 'Return it to {G} in {T}.') }],
        found: [c.B('En Fournier ho veu entre l\'herba: és {O}, i no s\'ha fet malbé.', 'Fournier spots it in the grass: {O}, none the worse.')],
        rem: c.B('Recordeu: {O}, {L}.', 'Remember: {O}, {L}.'),
        back: [c.B('Això és! Gràcies, gràcies. Teniu, per a un got a la taverna.', 'That\'s it! Thank you, thank you. Here, have a drink on me at the tavern.')],
        rw: c.rw({ sous: 3, mor: 3 }), rum: c.B('{G} ha perdut una cosa {L}.', '{G} has lost something {L}.') }; }
    ],
    feina: [
      c => ({ kind: 'help', g: c.who(c.pick(['farmer', 'farmerF', 'shepherd'])), hours: [7, 18], t: c.B('El fenc de {G}', '{G}\'s hay'),
        ask: [c.B('Tinc el fenc tallat al prat, i el cel es tanca. Si plou, ho perdo tot, i l\'hivern les vaques no menjaran.', 'My hay\'s cut and lying in the meadow, and the sky\'s clouding over. If it rains I lose the lot, and the cows go hungry this winter.'),
          c.B('Amb tots vosaltres, en dues hores és a la pallissa. Us pagaré en pa i formatge.', 'With all of you it\'d be in the loft in two hours. I\'ll pay you in bread and cheese.')],
        acc: '«Dues hores: som-hi.»',
        steps: [{ k: 'time', h: 2, fat: 10, d: c.B('Ajudar dues hores a entrar el fenc (de dia).', 'Help bring in the hay for two hours (by day).') }],
        work: c.B('La companyia carrega el fenc a les forques i el puja a la pallissa. Quan cauen les primeres gotes, ja és tot a cobert.', 'The company forks up the hay and carries it into the loft. By the time the first drops fall, it\'s all under cover.'),
        rw: c.rw({ pa: 3, mor: 3, it: { cheese: 1 } }), rum: c.B('A {T} necessiten braços per entrar el fenc.', 'In {T} they need hands to bring in the hay.') }),
      c => ({ kind: 'help', g: c.who(c.pick(['widow', 'weaver', 'lace', 'master'])), hours: [7, 17], t: c.B('La teulada de {G}', '{G}\'s roof'),
        ask: [c.B('La tempesta de la setmana passada em va endur mitja teulada. Ara plou a la cuina com al carrer.', 'Last week\'s storm took off half my roof. Now it rains in the kitchen as much as in the street.'),
          c.B('Les teules les tinc, el que em falten són mans. Si m\'ajudeu una hora, us faré una olla de sopa.', 'I\'ve got the tiles, I just need hands. Help me for an hour and I\'ll make you a pot of soup.')],
        acc: '«Una hora: som-hi.»',
        steps: [{ k: 'time', h: 1, fat: 6, d: c.B('Ajudar una hora a refer la teulada (de dia).', 'Help mend the roof for an hour (by day).') }],
        work: c.B('Els més lleugers pugen a la teulada i els altres passen les teules de mà en mà. En una hora la casa torna a ser seca.', 'The lightest men climb onto the roof and the rest pass the tiles up hand to hand. In an hour the house is dry again.'),
        rw: c.rw({ pa: 2, mor: 4 }), rum: c.B('A {T}, {G} necessita ajuda per refer la teulada.', 'In {T}, {G} needs help mending a roof.') }),
      c => ({ kind: 'help', g: c.who(c.pick(['miller', 'brewer', 'smith', 'carter'])), hours: [7, 18], t: c.B('Braços per a {G}', 'A hand for {G}'),
        ask: [c.B('M\'han requisat els cavalls, i tinc les bótes i els sacs per carregar. Sol, no hi arribo ni en una setmana.', 'They\'ve requisitioned my horses, and I\'ve all these barrels and sacks to load. On my own it\'d take me a week.'),
          c.B('Ajudeu-me dues hores i us pagaré bé.', 'Help me for two hours and I\'ll pay you well.')],
        acc: '«Dues hores: som-hi.»',
        steps: [{ k: 'time', h: 2, fat: 12, d: c.B('Ajudar {G} a carregar dues hores (de dia).', 'Help {G} load for two hours (by day).') }],
        work: c.B('La companyia carrega sacs i bótes fins que li fan mal les espatlles. En Lefon diu que la motxilla, ara, li sembla de plomes.', 'The company loads sacks and barrels until their shoulders ache. Lefon says his knapsack feels as light as a feather now.'),
        rw: c.rw({ sous: 5, pa: 2 }), rum: c.B('A {T}, {G} paga qui l\'ajudi a carregar.', 'In {T}, {G} will pay for help with the loading.') })
    ],
    explora: [
      c => { if (!c.view) return null; return { kind: 'scout', g: c.who(c.pick(['farmer', 'carter', 'master', 'inn'])), t: c.B('Des del campanar de {T}', 'Up the church tower in {T}'),
        ask: [c.B('Diuen que hi ha hússars enemics pels voltants, que roben el bestiar. Tinc les vaques tancades i no sé si treure-les a pasturar.', 'They say there are enemy hussars about, stealing cattle. My cows are shut in and I don\'t know whether to let them out to graze.'),
          c.B('Des del campanar es veu tot el país. Pugeu-hi i després em dieu què heu vist.', 'You can see the whole country from the church tower. Go up, have a look, and come back and tell me what you saw.')],
        acc: '«Hi pujarem.»',
        steps: [{ k: 'view', near: c.town.id, what: 'church', d: c.B('Pujar al campanar de {T} i mirar el país (fes Halte i prem E al peu).', 'Climb the church tower in {T} and look over the country (call Halte and press E at its foot).') }, { k: 'talk', a: 'g', d: c.B('Explicar a {G} què heu vist.', 'Tell {G} what you saw.') }],
        rem: c.B('El campanar, soldats. Cap a l\'est, sobretot.', 'The church tower, soldiers. Look east, above all.'),
        back: [c.B('Ni un hússar? Doncs demà trec les vaques. Gràcies, soldats. Teniu.', 'Not a single hussar? Then I\'ll let the cows out tomorrow. Thank you, soldiers. Here.')],
        rw: c.rw({ sous: 3, mor: 2 }), rum: c.B('A {T} algú vol saber què es veu des del campanar.', 'In {T} someone wants to know what can be seen from the church tower.') }; },
      c => { if (!c.view) return null; return { kind: 'scout', g: c.who(c.pick(['master', 'apoth', 'weaver'])), t: c.B('Un mapa per als nens', 'A map for the children'),
        ask: [c.B('Faig un mapa del país per als nens del poble, que no saben ni on és el riu. Però a mi les altures em maregen.', 'I\'m drawing a map of the country for the village children. They don\'t even know where the river is. But heights make me dizzy.'),
          c.B('Pugeu al campanar i compteu els pobles i els molins que vegeu. Us pagaré la molèstia.', 'Go up the church tower and count the villages and mills you can see. I\'ll pay you for your trouble.')],
        acc: '«Hi pujarem.»',
        steps: [{ k: 'view', near: c.town.id, what: 'church', d: c.B('Pujar al campanar de {T} (fes Halte i prem E al peu).', 'Climb the church tower in {T} (call Halte and press E at its foot).') }, { k: 'talk', a: 'g', d: c.B('Explicar-ho a {G}.', 'Tell {G}.') }],
        rem: c.B('Pobles, molins, rius: tot el que vegeu.', 'Villages, mills, rivers: everything you can see.'),
        back: [c.B('Set campanars i quatre molins! Ara els nens sabran on viuen. Teniu, per a la vostra feina.', 'Seven church towers and four mills! Now the children will know where they live. Here, for your trouble.')],
        rw: c.rw({ sous: 2, mor: 4 }), rum: c.B('A {T}, {G} necessita algú que pugi al campanar.', 'In {T}, {G} needs someone to climb the church tower.') }; }
    ],
    militar: [
      c => { if (!c.t2) return null; const r = c.who2(c.pick(['major', 'commis'])); return { kind: 'deliver', mil: true, g: c.who('major'), r,
        t: c.B('El despatx de {T}', 'The dispatch from {T}'),
        ask: [c.B('Chasseurs, ahir els hússars van agafar el correu de la plaça. Tinc un despatx per al comandament de {T2} que no pot esperar.', 'Chasseurs, the garrison\'s courier was taken by hussars yesterday. I\'ve a dispatch for the command at {T2} that can\'t wait.'),
          c.B('Doneu-lo a {R} en mà. I si us agafen, mengeu-vos-el.', 'Give it to {R}, in person. And if you\'re caught, eat it.')],
        acc: '«El portarem, ciutadà.»', give: { letter: 1 }, lbl: c.B('«Us portem un despatx.»', '“We\'ve brought you a dispatch.”'),
        steps: [{ k: 'talk', a: 'r', d: c.B('Portar el despatx a {R}, a {T2}.', 'Take the dispatch to {R} in {T2}.') }],
        rem: c.B('A {T2}, en mà de {R}. A ningú més.', 'To {R} in {T2}, in person. Nobody else.'),
        rcv: [c.B('El despatx de {T}! L\'esperàvem des d\'ahir. Bona feina, chasseurs.', 'The dispatch from {T}! We\'ve been expecting it since yesterday. Good work, chasseurs.')],
        take: { letter: 1 }, rw: c.rw({ sous: 4, mor: 4 }), rum: c.B('El comandant de la plaça de {T} busca qui porti un despatx a {T2}.', 'The town major of {T} wants someone to carry a dispatch to {T2}.') }; },
      c => ({ kind: 'fetch', mil: true, g: c.who('commis'), t: c.B('Pa per a l\'hospital de {T}', 'Bread for the hospital in {T}'),
        ask: [c.B('Chasseurs, l\'hospital militar de {T} és ple, i el proveïdor ha fugit amb la caixa. Els ferits no han menjat des d\'ahir.', 'Chasseurs, the military hospital in {T} is full, and the contractor has run off with the cash box. The wounded haven\'t eaten since yesterday.'),
          c.B('Porteu-me tres pans de munició: el forner en ven. Us en tornaré el preu, i una mica més.', 'Bring me three ration loaves, the baker sells them. I\'ll pay you back, and a bit over.')],
        acc: '«De seguida.»',
        steps: [{ k: 'have', it: 'bread', n: 3, shop: 'baker', d: c.B('Aconseguir tres pans de munició (el forner en ven).', 'Get three ration loaves (the baker sells them).') }, { k: 'talk', a: 'g', d: c.B('Portar-los al comissari, a {T}.', 'Take them to the commissary in {T}.') }],
        rem: c.B('Tres pans, chasseurs. Els ferits compten les hores.', 'Three loaves, chasseurs. The wounded are counting the hours.'),
        back: [c.B('Bé. Aquesta nit els ferits menjaran. Teniu, el que us devia.', 'Good. The wounded will eat tonight. Here\'s what I owe you.')],
        take: { bread: 3 }, rw: c.rw({ sous: 6, mor: 4, it: { assignat: 1 } }), rum: c.B('El comissari de guerres de {T} necessita pa per a l\'hospital.', 'The war commissary in {T} needs bread for the hospital.') }),
      c => { if (!c.view) return null; return { kind: 'scout', mil: true, g: c.who('sergeant'), t: c.B('La guaita de {T}', 'Lookout in {T}'),
        ask: [c.B('Chasseurs, el guaita del campanar té febres i no tinc ningú per rellevar-lo.', 'Chasseurs, the lookout in the church tower has a fever and I\'ve nobody to relieve him.'),
          c.B('Pugeu-hi, mireu si es mou res pels camins, i torneu a informar-me.', 'Go up, see if anything\'s moving on the roads, and come back and report.')],
        acc: '«Hi pugem, sergent.»',
        steps: [{ k: 'view', near: c.town.id, what: 'church', d: c.B('Pujar al campanar de {T} i vigilar els camins.', 'Climb the church tower in {T} and watch the roads.') }, { k: 'talk', a: 'g', d: c.B('Informar el sergent, a {T}.', 'Report to the sergeant in {T}.') }],
        rem: c.B('El campanar, chasseurs. Els camins de l\'est.', 'The church tower, chasseurs. Watch the roads to the east.'),
        back: [c.B('Res als camins? Millor. Teniu, per la feina.', 'Nothing on the roads? Good. Here, for your trouble.')],
        rw: c.rw({ sous: 3, mor: 3, it: { cartridges: 1 } }), rum: c.B('El sergent de la guarnició de {T} busca qui faci la guaita.', 'The garrison sergeant in {T} needs someone to keep a lookout.') }; }
    ],
    // the roads between two towns: someone met on the way
    road: [
      c => ({ kind: 'help', cat: 'feina', g: c.who('carter'), hours: [7, 19], t: c.B('El carro encallat', 'The stuck cart'),
        ask: [c.B('Mireu-me, soldats: la roda al fang fins a l\'eix, i el cavall que ja no estira. Vaig de {T} a {T2} i no arribaré ni demà.', 'Look at this, soldiers: the wheel\'s sunk to the axle and the horse won\'t pull any more. I\'m going from {T} to {T2} and at this rate I won\'t get there tomorrow.'),
          c.B('Amb una hora d\'empènyer en sortim. Us pagaré amb el que porto.', 'An hour\'s pushing and we\'re out. I\'ll pay you with what I\'m carrying.')],
        acc: '«Una hora: som-hi.»',
        steps: [{ k: 'time', h: 1, fat: 8, d: c.B('Treure el carro del fang (una hora, de dia).', 'Get the cart out of the mud (an hour, by day).') }],
        work: c.B('Vint homes a les rodes i deu a les cordes: el carro surt del fang amb un xuclet, i el traginer riu.', 'Twenty men on the wheels and ten on the ropes: the cart comes free of the mud with a squelch, and the carter laughs.'),
        rw: c.rw({ sous: 3, it: { [c.pick(['cheese', 'tobacco', 'brandy', 'eggs'])]: 1 } }), rum: c.B('Al camí de {T} a {T2} hi ha un carro encallat.', 'On the road from {T} to {T2} there\'s a cart stuck in the mud.') }),
      c => { const r = c.who2(c.pick(['inn', 'innF', 'smith', 'farmer'])); return { kind: 'deliver', cat: 'encarrec', g: c.who('peddler'), r,
        t: c.B('La carta del quincallaire', 'The pedlar\'s letter'),
        ask: [c.B('Soldats, porto una carta per a {R}, de {T2}, però jo me\'n torno cap a {T}: m\'han dit que més enllà hi ha bandolers.', 'Soldiers, I\'ve a letter for {R} in {T2}, but I\'m turning back to {T}. They say there are brigands further on.'),
          c.B('Vosaltres no teniu por de bandolers. Porteu-l\'hi, i {R} us pagarà el port.', 'You\'re not afraid of brigands. Take it there and {R} will pay you the postage.')],
        acc: '«L\'hi portarem.»', give: { letter: 1 }, lbl: c.B('«Us portem una carta.»', '“We\'ve brought you a letter.”'),
        steps: [{ k: 'talk', a: 'r', d: c.B('Portar la carta a {R}, a {T2}.', 'Take the letter to {R} in {T2}.') }],
        rem: c.B('Recordeu: {R}, a {T2}. I no la perdeu, que no és meva.', 'Remember: {R}, in {T2}. And don\'t lose it, it\'s not mine.'),
        rcv: [c.B('Una carta per a mi? Feia temps que no me n\'arribava cap. Teniu el port, i gràcies.', 'A letter for me? It\'s been months since I had one. Here\'s the postage, and thank you.')],
        take: { letter: 1 }, rw: c.rw({ sous: 4 }), rum: c.B('Al camí de {T} a {T2}, un quincallaire busca qui porti una carta.', 'On the road from {T} to {T2}, a pedlar wants someone to carry a letter.') }; },
      c => { const L = c.loc(['wood', 'water']), o = c.nm(0); return { kind: 'find', cat: 'rescat', g: c.who(c.pick(['carter', 'peddler', 'shepherd'])), x: { at: L.at, role: 'walker', uni: 'cvl', n: o },
        t: c.B('El company del camí', 'The lost travelling companion'),
        ask: [c.B('Anàvem junts cap a {T2}, en {X} i jo. Es va ficar al bosc a fer les seves necessitats i no ha tornat.', '{X} and I were travelling together to {T2}. He went into the trees to relieve himself and never came back.'),
          c.B('Jo no puc deixar les meves coses aquí, que me les robarien. El buscaríeu?', 'I can\'t leave my things here or they\'ll be stolen. Would you look for him?')],
        acc: '«El buscarem.»',
        steps: [{ k: 'find', a: 'x', d: c.B('Buscar en {X} {L} (la brúixola marca la zona).', 'Look for {X} {L} (the compass marks the area).') }, { k: 'talk', a: 'g', d: c.B('Tornar al camí, on espera {G}.', 'Go back to the road, where {G} is waiting.') }],
        found: [c.B('El trobem amb el peu enganxat en un parany de llop, blanc com la cera. El deslliurem i el portem al camí.', 'We find him with his foot caught in a wolf trap, white as a sheet. We free him and carry him to the road.')],
        rem: c.B('Du un gec verd. Crideu fort, que és una mica sord.', 'He\'s got a green waistcoat on. Shout loud, he\'s a bit deaf.'),
        back: [c.B('{X}! Ja et feia mort… Gràcies, soldats. Teniu.', '{X}! I thought you were dead… Thank you, soldiers. Here.')],
        rw: c.rw({ mor: 5, sous: 2 }), rum: c.B('Al camí de {T} a {T2}, un home busca el seu company.', 'On the road from {T} to {T2}, a man is looking for his travelling companion.') }; }
    ]
  };
  let GENNED = false;
  function genLocal() {
    if (GENNED || !D() || !D().places) return; GENNED = true;
    const d = D(), towns = d.places.filter(p => p.k === 'town'), BM = window.V3D_BIOMES;
    const isCity = p => !p.id.includes(':');
    const regOf = p => { const k = p.id.split(':')[0]; if (REG[k]) return REG[k]; let b = null; for (const o of towns) if (REG[o.id.split(':')[0]]) { const dd = Math.hypot(o.x - p.x, o.y - p.y); if (!b || dd < b.d) b = { o, d: dd }; } return b ? REG[b.o.id.split(':')[0]] : ''; };
    const bioOf = p => { try { return (BM && BM.name(p.x, p.y)) || 'valley'; } catch (e) { return 'valley'; } };
    const flem = bio => bio === 'flanders' || bio === 'marsh' || bio === 'brabant';
    const nearest = (p, n) => towns.filter(o => o !== p).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, n);
    const roadNear = (a, b) => { const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; let best = null; for (const r of d.roads) if (r.kind === 'main' || r.kind === 'path') { const s = segNear(r.pts, mx, my); if (s && (!best || s.d < best.d)) best = s; } return best && best.d < 90; };
    const views = WD().things().views;
    const SEEN = new Set(); for (const q of QDEF) for (const k of KEYS) if (q[k] && q[k].n) SEEN.add(q[k].n);
    const viewOf = p => views.some(v => v.what === 'church' && Math.hypot(v.x - p.x, v.y - p.y) < 90);
    // how many each town has already
    const have = {};
    for (const q of QDEF) { const a = q.g && !q.g.same && q.g.at; if (!a || a.startsWith('post@') || q.old) continue; const id = a.includes('@') ? a.split('@')[1].split(',')[0] : a; have[id] = (have[id] || 0) + 1; }
    const ctx = (p, p2, seed, bio) => {
      const R = rng(seed), F = NM[FLEM[regOf(p)] || (!regOf(p) && flem(bio)) ? 'fl' : 'wa'], v = { T: p.name, T2: p2 ? p2.name : '' };
      const pick = L => L[Math.floor(R() * L.length)];
      // no two people share a name (owner's rule): a name already given is drawn again
      const uniq = mk => { let n = mk(); for (let k = 0; k < 40 && SEEN.has(n); k++) n = mk(); SEEN.add(n); return n; };
      const nm = f => uniq(() => pick(F[f ? 'f' : 'm']) + ' ' + pick(F.s));
      const person = (k, at) => { const P = PPL[k], sn = P[2] === 'soldier' ? uniq(() => pick(F.s)) : pick(F.s), n = P[2] === 'soldier' ? (k === 'sergeant' ? BI(v)('Sergent ' + sn, 'Sergeant ' + sn) : BI(v)('Ciutadà ' + sn, 'Citizen ' + sn)) : nm(P[4]); return { at, role: P[2], uni: P[3], f: P[4], n, r: P[0], rEN: P[1] }; };
      const c = { R, pick, town: p, t2: p2, bio, view: viewOf(p),
        B: (ca, en) => BI(v)(ca, en),
        nm: f => { const n = nm(f); v.X = n; return n; },
        kid: () => { const n = uniq(() => pick(F.m)); v.X = n; return n; },
        who: k => { const g = person(k, c.at || p.id); v.G = { ca: g.n, en: g.n }; return g; },
        who2: k => { const r = person(k, p2.id); v.R = { ca: r.n + ', ' + r.r, en: r.n + ', ' + r.rEN }; return r; },
        loc: kinds => { const k = kinds.filter(x => x !== 'marsh' || bio === 'marsh'); const kk = pick(k.length ? k : ['wood']), W = WHERE[kk]; v.L = { ca: fill(W.ca, v, false), en: () => fill(W.en, v, true) }; return { at: kk + '@' + p.id, kind: kk }; },
        set: o => Object.assign(v, o),
        gift: not => pick(GIFTS.filter(k => k !== not)),
        rw: (o, not) => { const r = Object.assign({}, o); if (!r.it && R() < 0.35) r.it = { [c.gift(not)]: 1 }; return r; },
        v };
      return c;
    };
    const tag = (def, k) => { if (def) def.tpl = k; return def; };
    const finishDef = (def, id, reg, c) => {
      if (!def) return null;
      if (window.ERRANDS) ERRANDS.gen(def.tpl, def, c);      // its stages (errands.js)
      def.id = id; def.reg = reg; def.gen = true; def.cat = def.cat || null; def.cat = catOf(def);
      // the role names in English
      for (const k of KEYS) if (def[k] && def[k].rEN) { ENP.push([def[k].r, (e => () => e)(def[k].rEN)]); delete def[k].rEN; }
      return def;
    };
    const add = def => { if (!def || Q[def.id]) return; QDEF.push(def); Q[def.id] = def; NEW.push(def); };
    const NEW = [];
    // the towns and cities
    for (const p of towns) {
      const city = isCity(p), h = hashS(p.id), want = city ? 4 + (h % 2) : 2 + (h % 2), n = Math.max(0, want - (have[p.id] || 0)), bio = bioOf(p), reg = regOf(p);
      const near = nearest(p, 3);
      const order = Object.keys(CAT).filter(k => k !== 'militar'); for (let i = order.length - 1; i > 0; i--) { const j = (h >> i) % (i + 1); [order[i], order[j]] = [order[j], order[i]]; }
      if (city) order.unshift('militar');
      let made = 0;
      for (let i = 0; made < n && i < order.length * 3; i++) {
        const cat = order[i % order.length], L = TPL[cat], ti = (h + i * 7) % L.length;
        const c = ctx(p, near[(h + i) % Math.max(1, near.length)] || null, h * 31 + i * 101, bio);
        const def = finishDef(tag(L[ti](c), cat + ti), 'g_' + p.id.replace(':', '_') + '_' + cat + ti, reg, c);
        if (def && !Q[def.id]) { add(def); made++; }
      }
    }
    // the roads between neighbouring towns: one errand each, met halfway
    const seen = new Set();
    for (const p of towns) for (const o of nearest(p, 2)) {
      const key = [p.id, o.id].sort().join('|'); if (seen.has(key)) continue; seen.add(key);
      if (Math.hypot(o.x - p.x, o.y - p.y) > 1400 || !roadNear(p, o)) continue;
      const h = hashS(key), L = TPL.road, c = ctx(p, o, h, bioOf(p)); c.at = 'road@' + p.id + ',' + o.id;
      add(finishDef(tag(L[h % L.length](c), 'road' + h % L.length), 'g_road_' + key.replace(/[:|]/g, '_'), regOf(p), c));
    }
    // the diary
    if (window.JOURNAL) for (const q of NEW) journalAdd(q);
    addEN();
    window.QUESTS_GEN = { n: NEW.length, towns: towns.length };
  }


  // ---------- the state ----------
  const ST_ = () => { const W = WD().state(); if (!W.quests) W.quests = {}; if (W.errands || W.errGiver) migrate(W); return W.quests; };
  // old saves: people.js kept its four errands in W.errands (id: '' | 'on' | 'got' | 'home' | 'done') and their givers
  // in W.errGiver. They are mapped once onto W.quests, at the step each state stands for, and the old records removed.
  const OLDSTEP = { vaca: { on: 0, got: 2, home: 3 }, carta: { on: 0 }, nen: { on: 0, got: 2 }, collita: { on: 0 } };
  function migrate(W) {
    const R = W.quests, E = W.errands || {};
    for (const id in E) {
      const st = E[id], q = Q[id]; if (!q || !st || (R[id] && R[id].s)) continue;
      if (st === 'done') R[id] = Object.assign(R[id] || {}, { s: 'done', i: q.steps.length, seen: q.steps.length, known: 1 });
      else if (OLDSTEP[id] && OLDSTEP[id][st] != null) { const i = OLDSTEP[id][st]; R[id] = Object.assign(R[id] || {}, { s: 'on', i, seen: i, known: 1 }); }
    }
    delete W.errands; delete W.errGiver; WD().save();
  }
  // an errand under way whose steps have changed since it was taken (q.v) starts again at its first step
  function refit() { const R = ST_(); for (const q of QDEF) { const r = R[q.id]; if (r && r.s === 'on' && q.v && r.v !== q.v) { r.v = q.v; r.i = 0; r.seen = 0; } } }
  const rec = id => ST_()[id] || null;
  const save = () => WD().save();
  const done = id => !!(rec(id) && rec(id).s === 'done');
  const taken = id => !!(rec(id) && rec(id).s);
  const won = id => !!(typeof CAMP_PROG !== 'undefined' && CAMP_PROG[id]);
  function avail(q) {                                          // may it be offered now?
    if (q.need && !done(q.need)) return false;
    if (q.after && !won(q.after)) return false;
    if (q.post && !(won(q.post) || WD().active() === q.post)) return false;
    return true;
  }

  // ---------- where the people stand ----------
  const BLOCK = { 2: 1, 3: 1, 4: 1, 5: 1, 7: 1 };
  const free = (x, y) => { const g = IL() && IL().g; if (!g || !g.grid) return true; if (x < 1 || y < 1 || x > g.W - 1 || y > g.H - 1) return false; return !BLOCK[g.grid[Math.floor(y) * g.W + Math.floor(x)]]; };
  const placeOf = id => D().places.find(p => p.id === id);
  let USED = [];                                                            // the places already taken by the errands' people
  const apart = (x, y) => USED.every(u => Math.hypot(u[0] - x, u[1] - y) > 3);
  const ring = (x, y, r0, r1, R, ok) => { let last = null; for (let k = 0; k < 80; k++) { const a = R() * TAU, r = r0 + (r1 - r0) * R(), px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; last = [px, py]; if (free(px, py) && apart(px, py) && (!ok || ok(px, py))) return last; } return last; };
  const segNear = (P, x, y) => { let best = null; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L2)), qx = a[0] + dx * k, qy = a[1] + dy * k, d = Math.hypot(x - qx, y - qy); if (!best || d < best.d) best = { x: qx, y: qy, d, ux: dx / Math.sqrt(L2), uy: dy / Math.sqrt(L2) }; } return best; };
  function locate(at, seed) {
    const d = D(), R = rng(hashS(at) + seed), [kind, arg] = at.includes('@') ? at.split('@') : ['town', at];
    if (kind === 'town') {
      const p = placeOf(arg); if (!p) return null;
      const St = d.townStreets[p.id];
      if (St) {
        const half = St.road ? 3.5 : 2.2;
        for (let k = 0; k < 30; k++) {
          const s = St.L * (0.15 + 0.7 * R()), sd = R() < 0.5 ? -1 : 1;
          for (let lat = half + 0.4; lat >= 0.6; lat -= 0.4) { const x = St.a[0] + St.ux * s - St.uy * sd * lat, y = St.a[1] + St.uy * s + St.ux * sd * lat; if (free(x, y) && apart(x, y)) return [x, y, Math.atan2(-St.ux * sd, St.uy * sd)]; }
        }
      }
      const q = ring(p.x, p.y, p.r * 0.4, p.r * 0.8, R); return [q[0], q[1], R() * TAU];
    }
    if (kind === 'post') {
      const p = d.posts.find(o => o.mission === arg); if (!p) return null;
      const g = p.guard || [p.x, p.y, 0], q = ring(g[0], g[1], 7, 11, R); return [q[0], q[1], Math.atan2(g[1] - q[1], g[0] - q[0])];
    }
    const p = placeOf(arg.split(',')[0]); if (!p) return null;
    if (kind === 'barn') {
      let best = null; for (const h of d.houses) if (h[4] === 'barn') { const dd = Math.hypot(h[0] - p.x, h[1] - p.y); if (!best || dd < best.d) best = { h, d: dd }; }
      if (best && best.d < 400) { const h = best.h, q = ring(h[0], h[1], Math.max(h[2], h[3]) * 0.6 + 2, Math.max(h[2], h[3]) * 0.6 + 6, R); return [q[0], q[1], Math.atan2(h[1] - q[1], h[0] - q[0]) + Math.PI]; }
      const q = ring(p.x, p.y, 30, 60, R); return [q[0], q[1], R() * TAU];
    }
    if (kind === 'wood') {
      let best = null; for (const w of d.woods) { const dd = Math.hypot(w[0] - p.x, w[1] - p.y); if (dd > 60 && (!best || dd < best.d)) best = { w, d: dd }; }
      if (best) { const w = best.w; for (let k = 0; k < 40; k++) { const a = R() * TAU, f = 0.75 + 0.2 * R(), x = w[0] + Math.cos(a) * w[2] * f, y = w[1] + Math.sin(a) * w[3] * f; if (free(x, y)) return [x, y, R() * TAU]; } }
      const q = ring(p.x, p.y, 80, 140, R); return [q[0], q[1], R() * TAU];
    }
    if (kind === 'water') {
      let best = null; for (const w of d.waters) { const s = w.pts && segNear(w.pts, p.x, p.y); if (s && (!best || s.d < best.d)) best = s; }
      if (best) for (const off of [3, 4.5, 6, 8, -3, -4.5, -6, -8]) { const x = best.x - best.uy * off, y = best.y + best.ux * off; if (free(x, y)) return [x, y, 0]; }
      const q = ring(p.x, p.y, 10, 30, R); return [q[0], q[1], 0];
    }
    if (kind === 'marsh') {
      let best = null; for (const m of d.marsh) { const cx = m.reduce((s, v) => s + v[0], 0) / m.length, cy = m.reduce((s, v) => s + v[1], 0) / m.length, dd = Math.hypot(cx - p.x, cy - p.y); if (!best || dd < best.d) best = { cx, cy, d: dd }; }
      const c = best && best.d < 300 ? [best.cx, best.cy] : [p.x, p.y], q = ring(c[0], c[1], 6, 40, R); return [q[0], q[1], R() * TAU];
    }
    if (kind === 'road') {
      const p2 = placeOf(arg.split(',')[1]) || p, mx = (p.x + p2.x) / 2, my = (p.y + p2.y) / 2;
      let best = null; for (const r of d.roads) if (r.kind === 'main' || r.kind === 'path') { const s = segNear(r.pts, mx, my); if (s && (!best || s.d < best.d)) best = s; }
      if (best) for (const off of [2.6, -2.6, 3.4, -3.4]) { const x = best.x - best.uy * off, y = best.y + best.ux * off; if (free(x, y)) return [x, y, 0]; }
      return [mx, my, 0];
    }
    return null;
  }
  // the viewpoint nearest a place (world.js's things().views)
  const viewNear = (id, what) => { const p = placeOf(id), V = WD().things().views; if (!p) return null; let best = null; for (const v of V) { if (what && v.what !== what) continue; const d = Math.hypot(v.x - p.x, v.y - p.y); if (!best || d < best.d) best = { v, d }; } return best && best.v; };

  // ---------- the stages (stages.js): a step played on the spot by a few men, or by Le Jay alone ----------
  // { k: 'game', at: an actor's key or a place as an actor's, def: the stage, say: Le Jay's words before it, win: after it }
  const SITE = new Map();
  function siteOf(q, s) {
    const id = q.id + '#' + q.steps.indexOf(s); let p = SITE.get(id); if (p) return p;
    if (q[s.at]) { const A = actor(q, s.at); if (!A) return null; p = [A.x, A.y]; } else { const L = locate(s.at, hashS(id) % 997); if (!L) return null; p = [L[0], L[1]]; }
    SITE.set(id, p); return p;
  }
  function stage(q, i) {
    const s = q.steps[i], p = siteOf(q, s), H = s.hours, h = hour(); if (!p) return;
    const go = () => { STAGE.play(s.def, { at: p, t: q.t, id: s.def.g === 'haul' ? q.id : null }, (ok, res) => {
      if (!ok || stepAt(q) !== i) return; advance(q, i);
      if (s.win) DLG.run({ who: { b: LEJAY }, start: 'a', nodes: { a: { who: 'b', t: s.win, go: 'end' } } });
    }); return 'end'; };
    if (H && (h < H[0] || h >= H[1])) { const dark = t => t('A aquesta hora no s\'hi veu prou. Hi tornarem de dia, entre {A} i {B}.').replace('{A}', hourText(H[0], t)).replace('{B}', hourText(H[1], t)); DLG.run({ who: { b: LEJAY }, start: 'a', nodes: { a: { who: 'b', t: dark(tr), vo: dark(s => s), go: 'end' } } }); return; }
    DLG.run({ who: { b: LEJAY }, start: 'a', nodes: { a: { who: 'b', t: s.say || (s.def.who === 'jay' ? 'Hi aniré sol. Vosaltres espereu-me aquí, i sense fer soroll.' : 'Un caporal i uns quants homes. Els altres, descanseu aquí mateix.'), ch: [{ t: s.go || '«Som-hi.»', go, cls: 'em' }, { t: '«Encara no.»', go: 'end', cls: 'dim' }] } } });
  }
  // the scene of a stuck cart stands by its carter before the errand is even taken
  function scenes(head) {
    if (!window.STAGE || STAGE.on()) return; const want = new Set();
    for (const q of QDEF) { const i = q.steps.findIndex(s => s.k === 'game' && s.def.g === 'haul'); if (i < 0 || done(q.id) || !avail(q) || (rec(q.id) && rec(q.id).i > i)) continue; const s = q.steps[i]; if (i > 0 && stepAt(q) !== i) continue; const p = siteOf(q, s); if (p && Math.hypot(p[0] - head[0], p[1] - head[1]) < 220) { want.add(q.id); STAGE.dress(q.id, s.def, p); } }
    for (const id of [...STAGE.scenes.keys()]) if (!want.has(id)) STAGE.undress(id);
  }
  let sceneT = 0;
  // a dish or a piece made at the camp (camp.js) for an errand
  if (window.CAMP3D) CAMP3D.hooks.made.push(id => { for (const q of activeList()) { const i = stepAt(q), s = q.steps[i]; if (s && s.k === 'made' && s.r.includes(id)) { advance(q, i); return; } } });

  // ---------- the figures ----------
  // an actor: { q, key ('g' | 'r' | 'x'), def, x, y, h, h0, uni, f, sc, role, name, rl, on, vis, obj }. A person who
  // stands for two errands (the brothers of Thuin and Charleroi: { same: 'q_carta.r' }) is one figure; parts(A) lists
  // every errand and role he has.
  let ACT = [];
  const refOf = (q, key) => (q[key] && q[key].same) || q.id + '.' + key;
  function actorDef(q, key) { const a = q[key]; if (a && a.same) { const [qi, k] = a.same.split('.'); return Q[qi][k]; } return a; }
  let PARTS = new Map();
  function build() {
    ACT = []; USED = []; PARTS = new Map();
    for (const q of QDEF) for (const key of KEYS) if (q[key]) { const r = refOf(q, key); if (!PARTS.has(r)) PARTS.set(r, []); PARTS.get(r).push({ q, key }); }
    SITE.clear();
    for (const q of QDEF) for (const key of KEYS) {
      const a = q[key]; if (!a || a.same || a.any) continue;
      if (a.beast) {                                                       // an animal of the country (bindBeasts finds it)
        const L = D()[a.beast]; if (!L) continue;
        ACT.push({ q, key, rid: q.id + '.' + key, def: a, x: L[0], y: L[1], h: 0, h0: 0, role: 'beast', name: a.n, rl: '', beast: true, ref: null, on: false, vis: false });
        continue;
      }
      const pos = locate(a.at, hashS(q.id + '.' + key) % 997); if (!pos) continue;
      USED.push(pos);
      ACT.push({ q, key, rid: q.id + '.' + key, def: a, x: pos[0], y: pos[1], h: pos[2] || 0, h0: pos[2] || 0, uni: a.uni || 'cvl', f: !!a.f, sc: a.sc, role: a.role || 'walker', name: a.n, rl: a.r || '', obj: !!a.obj, on: false, vis: false });
    }
  }
  const actor = (q, key) => { const r = refOf(q, key); return ACT.find(A => A.rid === r) || null; };
  const parts = A => PARTS.get(A.rid) || [];
  // the step an errand is at (the have and view steps count as done while their condition holds)
  function stepAt(q) {
    const r = rec(q.id); if (!r || !r.s) return -1; if (r.s === 'done') return q.steps.length;
    let i = r.i || 0;
    while (i < q.steps.length) { const s = q.steps[i]; if (s.k === 'have' && IT() && IT().count(s.it) >= s.n) i++; else if (s.k === 'view' && viewDone(s)) i++; else if (s.k === 'near' && nearDone(q, s)) i++; else break; }
    return i;
  }
  // the first step from the one reached that is not a near step (what may be done now, wherever the company is)
  const dueAt = q => { const r = rec(q.id); if (!r || r.s !== 'on') return -1; let i = r.i || 0; while (q.steps[i] && q.steps[i].k === 'near') i++; return i; };
  const placeXY = id => { const p = placeOf(id); return p ? [p.x, p.y] : null; };
  const shopFrom = s => { const p = placeXY(s.from) || WD().head(), S = SH() && SH().nearestShop(s.shop, p); return S ? [S.x, S.y] : null; };
  // where a near step's place is: an actor (the lost cow), a town or a shop
  function nearTarget(q, s) {
    if (s.a) { const A = actor(q, s.a); return A ? [A.x, A.y] : null; }
    if (s.place) return placeXY(s.place);
    if (s.shop) return shopFrom(s);
    return null;
  }
  function nearDone(q, s) { const p = nearTarget(q, s), t = WD().head(); return !!(p && Math.hypot(p[0] - t[0], p[1] - t[1]) < s.r); }
  // where a beast of an errand is (the lost cow), or null
  function beastAt(id) { const A = Q[id] && actor(Q[id], 'x'); return A && A.ref ? [A.ref.x, A.ref.y] : null; }
  const viewDone = s => { const v = viewNear(s.near, s.what); return !!(v && WD().state().views[v.id]); };
  const curStep = q => q.steps[stepAt(q)] || null;
  const hourOk = A => { const h = hour(); return A.role === 'soldier' || (h >= 6 && h < 21.5); };
  // who is out in the world: a giver while his errand may be offered, is under way or is done (he stays a person of his
  // town), by day (the officers at all hours); a receiver once his errand is taken; the thing or person to find at its step
  function wanted(A) {
    for (const P of parts(A)) {
      if (P.key === 'x') { const s = curStep(P.q); if (s && (s.k === 'find' || (s.k === 'near' && s.a === 'x')) && (!A.beast || A.ref)) return true; continue; }
      if (A.def.only) { const s = curStep(P.q); if (s && s.k === 'talk' && s.a === P.key) return true; continue; }   // met only when the errand comes to him (the deserter)
      if (!hourOk(A)) continue;
      if (P.key === 'g' && (taken(P.q.id) || avail(P.q))) return true;
      if (P.key !== 'g' && taken(P.q.id) && (P.key === 'r' || !done(P.q.id))) return true;
    }
    return false;
  }
  // has he something for the company right now (the mark over his head)?
  function wantsTalk(A) {
    for (const P of parts(A)) {
      if (P.key === 'x') return true;
      if (P.key === 'g' && !taken(P.q.id) && avail(P.q)) return true;
      const s = curStep(P.q); if (s && ((s.k === 'talk' && s.a === P.key) || (s.k === 'time' && P.key === 'g') || (s.k === 'game' && s.at === P.key))) return true;
    }
    return false;
  }
  function show(A) { if (A.on || A.obj || A.beast) return; A.on = true; if (level && level.civils) level.civils.push(A); }
  function hide(A) { if (!A.on) return; A.on = false; const C = level && level.civils; if (C) { const i = C.indexOf(A); if (i >= 0) C.splice(i, 1); } }
  function tick(dt, head) {
    leadTick(dt, head); if ((sceneT -= dt) <= 0) { sceneT = 1; scenes(head); }
    for (const A of ACT) {
      if (A.beast) { if (A.ref) { A.x = A.ref.x; A.y = A.ref.y; } A.vis = Math.hypot(A.x - head[0], A.y - head[1]) < 250 && wanted(A); continue; }
      const d = Math.hypot(A.x - head[0], A.y - head[1]), want = d < 250 && wanted(A);
      if (want && !A.on) { A.h = A.h0; show(A); } else if (!want && A.on) hide(A);
      A.vis = want;
      if (A.on) { const to = d < 25 ? Math.atan2(head[1] - A.y, head[0] - A.x) : A.h0; A.h += Math.max(-dt * 2, Math.min(dt * 2, wrapA(to - A.h))); }   // he turns to watch the column
    }
    // the steps done by themselves: a thing in hand, a viewpoint climbed
    for (const q of QDEF) {
      const r = rec(q.id); if (!r || r.s !== 'on') continue;
      const i = stepAt(q), was = r.seen || 0;
      if (i > was) { r.seen = i; save(); if (window.JOURNAL && q.steps[i] && q.steps[i - 1].k !== 'near') JOURNAL.notify(tr('Pas complert'), tr(q.t), tr(q.steps[i].d)); }
      else if (i < was) { r.seen = i; save(); }
    }
  }

  // ---------- a beast led on a rope (the lost cow: a lead step) ----------
  // the animal of each beast actor: the nearest of its kind to where the world put it (c1-life.js: D.lostCow), found again
  // at every reset. While its errand is at the lead step it walks with the column (a reload: it is with the column at
  // once); once led home, it grazes by its town.
  function bindBeasts() {
    for (const A of ACT) {
      if (!A.beast) continue;
      A.ref = null; A.ls = null; A.jump = false;
      const L = D()[A.def.beast], An = level && level.animals; if (!L || !An) continue;
      let best = null; for (const a of An) if (a.k === (A.def.kind || 'cow')) { const d = Math.hypot(a.x - L[0], a.y - L[1]); if (!best || d < best.d) best = { a, d }; }
      if (!best || best.d >= 12) continue;
      A.ref = best.a; A.x = A.ref.x; A.y = A.ref.y;
      const q = A.q, li = q.steps.findIndex(s => s.k === 'lead'), r = rec(q.id); if (li < 0 || !r || !r.s) continue;
      const i = r.s === 'done' ? q.steps.length : r.i || 0;
      if (i === li) A.jump = true;
      else if (i > li) { const p = placeOf(q.steps[li].to); if (p) { A.ref.x = A.ref.x0 = p.x + p.r + 12; A.ref.y = A.ref.y0 = p.y; A.x = A.ref.x; A.y = A.ref.y; } }
    }
  }
  // a point of the column's trail (interlude.js: a point every half metre, cum = the length along it)
  function trailAt(sv) {
    const T = IL().state.trail; if (!T || !T.pts.length) return null;
    let lo = 0, hi = T.cum.length - 1; sv = Math.max(T.cum[0], Math.min(T.len, sv));
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (T.cum[mid] < sv) lo = mid; else hi = mid; }
    const a = T.pts[lo], b = T.pts[hi], L = T.cum[hi] - T.cum[lo] || 1, k = (sv - T.cum[lo]) / L;
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  }
  // led behind the last file, along the way the column went (so it never meets a hedge or a wall); the step is done when
  // the beast comes within reach of its town with the column near
  function leadTick(dt, head) {
    for (const A of ACT) {
      if (!A.beast || !A.ref) continue;
      const q = A.q, i = stepAt(q), s = q.steps[i]; if (!s || s.k !== 'lead' || rec(q.id).s !== 'on') continue;
      const a = A.ref, home = placeOf(s.to), c = IL().state.col; if (!c || !c.s.length) continue;
      const tailS = Math.min(...c.s) - 4;
      if (A.jump) { A.jump = false; const p0 = trailAt(tailS); if (p0) { a.x = p0[0]; a.y = p0[1]; A.ls = tailS; } }   // a reload: the beast is with the column
      if (A.ls !== null && (A.ls > tailS + 5 || A.ls < IL().state.trail.cum[0])) { const p0 = trailAt(tailS); if (p0) { a.x = p0[0]; a.y = p0[1]; } A.ls = tailS; }   // the column was moved (a new trail)
      let p;
      if (A.ls === null) { p = trailAt(tailS); if (p && Math.hypot(p[0] - a.x, p[1] - a.y) < 1.5) A.ls = tailS; }   // first to the column, across the field
      else { A.ls += Math.max(0, Math.min(tailS - A.ls, 1.6 * dt)); if (tailS - A.ls > 60) A.ls = tailS - 60; p = trailAt(A.ls + 1.2); }
      if (!p) continue;
      const d = Math.hypot(p[0] - a.x, p[1] - a.y);
      a.wait = 0; a.tx = p[0]; a.ty = p[1]; a.x0 = p[0]; a.y0 = p[1]; a.r = 0.3;
      const turn = wrapA(Math.atan2(p[1] - a.y, p[0] - a.x) - a.h);
      if (d > 0.4) a.h += Math.max(-dt * 1.5, Math.min(dt * 1.5, turn));         // it turns before it walks, as in country.js
      if (d > 0.4 && Math.abs(turn) < 0.5) { const s2 = Math.min(d - 0.3, 1.7 * dt); a.x += Math.cos(a.h) * s2; a.y += Math.sin(a.h) * s2; }
      A.x = a.x; A.y = a.y;
      if (home && Math.hypot(a.x - home.x, a.y - home.y) < home.r + 30 && Math.hypot(a.x - head[0], a.y - head[1]) < 120) {
        a.x0 = a.x; a.y0 = a.y; a.r = 4; a.tx = null; A.ls = null;
        advance(q, i);
        if (s.say && IL().sayNow) IL().sayNow('biberon_somriu', s.say, 7000);
      }
    }
  }

  // ---------- talking ----------
  const who = A => ({ name: A.name, role: A.rl, svg: window.JOURNAL ? JOURNAL.portrait(A.role, A.f, hashS(A.name || 'x')) : '' });
  function rwText(rw) {
    const L = [];
    if (rw.sous) L.push(rw.sous + (rw.sous === 1 ? ' sou' : ' sous'));
    if (rw.pa) L.push(rw.pa + ' ' + tr('racions de pa'));
    if (rw.mor) L.push('+' + rw.mor + ' ' + tr('de moral'));
    if (rw.fat) L.push('+' + rw.fat + ' ' + tr('de fatiga'));
    for (const id in rw.it || {}) { const I = IT() && IT().I[id]; L.push((I ? tr(I.n) : id) + (rw.it[id] > 1 && id !== 'flints' ? ' ×' + rw.it[id] : id === 'flints' ? ' (' + rw.it[id] + ')' : '')); }
    return L.join(', ');
  }
  function accept(id) {
    const q = Q[id]; if (!q || taken(id)) return false;
    const R = ST_(); R[id] = Object.assign(R[id] || {}, { s: 'on', i: 0, seen: 0, known: 1 }); if (q.v) R[id].v = q.v;
    for (const it in q.give || {}) IT() && IT().add(it, q.give[it]);
    const W = WD().state(); if (!W.track || W.track === 'order' || (Q[W.track] && done(W.track))) W.track = id;
    save();
    window.JOURNAL && JOURNAL.notify(tr('Nou encàrrec'), tr(q.t), tr('Al diari (L) · marcat a la brúixola'));
    return true;
  }
  function finish(q) {
    const r = rec(q.id); r.s = 'done'; r.i = q.steps.length; save();
    const rw = q.rw || {}, fx = {};
    for (const k of ['sous', 'mor', 'pa', 'fat']) if (rw[k]) fx[k] = rw[k];
    WD().buy({ id: 'q_' + q.id, name: q.t, price: 0, fx });
    for (const it in rw.it || {}) if (IT()) { IT().add(it, rw.it[it]); IT().toast && IT().toast(it, it === 'flints' ? 1 : rw.it[it], 'Recompensa'); }
    window.SFX && SFX.ding && SFX.ding();
    window.JOURNAL && JOURNAL.notify(tr('Encàrrec complert'), tr(q.t), rwText(rw));
    if (q.next && Q[q.next] && !Q[q.next].chain) { const R = ST_(); R[q.next] = Object.assign(R[q.next] || {}, { known: 1 }); save(); }
    const W = WD().state(); if (W.track === q.id) W.track = 'order';
  }
  // the hand-over of a step at an actor: items taken, the step advanced, the errand finished if it was the last
  function advance(q, i) {
    const s = q.steps[i];
    if (i > 0) for (let j = 0; j < i; j++) { const p = q.steps[j]; if (p.k === 'have' && j >= (rec(q.id).i || 0)) IT() && IT().take(p.it, p.n); }
    for (const it in s.give || {}) IT() && IT().add(it, s.give[it]);
    for (const it in s.take || {}) IT() && IT().take(it, s.take[it]);
    for (const it in (s.a === 'r' || i === q.steps.length - 1) ? q.take || {} : {}) IT() && IT().take(it, q.take[it]);
    rec(q.id).i = i + 1; rec(q.id).seen = i + 1; save();
    if (i + 1 >= q.steps.length) finish(q);
    else window.JOURNAL && JOURNAL.notify(tr('Pas complert'), tr(q.t), tr(q.steps[i + 1].d));
  }
  // the words out of hours: «entre les 7 del matí i les 4 de la tarda»
  const hourText = (h, t = tr) => { const n = h > 12 ? h - 12 : h; return t(h < 12 ? 'les {N} del matí' : h < (t === tr && typeof I18N !== 'undefined' && I18N.lang !== 'ca' ? 18 : 20) ? 'les {N} de la tarda' : 'les {N} del vespre').replace('{N}', n); };
  const lateText = (q, s) => { const H = q.hours || [7, 18]; return tr('Ara no és hora, soldats. Torneu de dia, entre {A} i {B}.').replace('{A}', hourText(H[0])).replace('{B}', hourText(H[1] - s.h)); };
  // one talk with an actor: every errand he has a part in, in order (a giver who is also a receiver: the brothers)
  let TALK = null;                                                             // whom the talk is with (web3d.js: his gestures)
  function talk(A) {
    TALK = A;
    if (window.FIRST) FIRST.met(A);                                           // the guided first day waits for this talk (journal.js)
    const nodes = {}, W = WD().state(), roles = parts(A);
    const ch = [];
    let n = 0;
    const seq = (lines, then, whoK = 'p') => { const id0 = 'n' + n; lines.forEach((t, k) => { const id = 'n' + (n++); nodes[id] = { who: whoK, t, go: k === lines.length - 1 ? then : 'n' + n }; }); return id0; };
    for (const B of roles) {
      const q = B.q, i = stepAt(q), s = q.steps[i];
      if (B.key === 'g' && !taken(q.id) && avail(q)) {
        const yes = 'y_' + q.id, start = seq(q.ask, null);
        nodes['n' + (n - 1)].ch = [{ t: q.acc, go: yes, cls: 'em' }, { t: '«Ara no podem: tenim ordres.»', go: 'no', cls: 'dim' }];
        delete nodes['n' + (n - 1)].go;
        const first = q.steps[0];
        if (first.k === 'time') {
          nodes[yes] = { who: 'b', on: () => { const h = hour(), H = q.hours || [7, 18]; if (h < H[0] || h + first.h > H[1]) return 'late_' + q.id; accept(q.id); WD().state().hour += first.h; const S = WD().state().stats; S.fat = Math.min(100, S.fat + (first.fat || 0)); rec(q.id).i = 1; finish(q); return null; },
            t: q.work, go: 'end' };
          nodes['late_' + q.id] = { who: 'p', t: q.late || (() => lateText(q, first)), on: () => { accept(q.id); return null; }, go: 'end' };
        } else {
          // Biberon's words once it is taken; first, the giver's own (acc2), if he has more to say
          const fav = { who: 'b', t: q.fav ? (typeof q.fav === 'function' ? () => q.fav(A) : q.fav) : pickBy(q.mil ? MIL : catOf(q) === 'rescat' ? RES : FAV, q.id), go: 'end' };
          if (q.acc2) {
            q.acc2.forEach((l, k) => { nodes[k ? yes + '_' + k : yes] = { who: 'p', t: typeof l === 'function' ? () => l(A) : l, go: k === q.acc2.length - 1 ? yes + '_b' : yes + '_' + (k + 1) }; });
            nodes[yes].on = () => { accept(q.id); return null; }; nodes[yes + '_b'] = fav;
          } else { fav.on = () => { accept(q.id); return null; }; nodes[yes] = fav; }
        }
        ch.push({ t: q.mil ? '«Ens necessitàveu?»' : '«Què passa? Us podem ajudar?»', go: start, cls: 'em' });
      } else if (B.key === 'g' && taken(q.id) && !done(q.id) && s && s.k === 'time') {
        const id = 'w_' + q.id;
        nodes[id] = { who: 'b', on: () => { const h = hour(), H = q.hours || [7, 18]; if (h < H[0] || h + s.h > H[1]) return 'late_' + q.id; WD().state().hour += s.h; const S = WD().state().stats; S.fat = Math.min(100, S.fat + (s.fat || 0)); rec(q.id).i = 1; finish(q); return null; }, t: q.work, go: 'end' };
        nodes['late_' + q.id] = { who: 'p', t: q.late || (() => lateText(q, s)), go: 'end' };
        ch.push({ t: q.acc, go: id, cls: 'em' });
      } else if (s && s.k === 'talk' && s.a === B.key) {
        const lines = s.say || (B.key === 'r' ? q.rcv : q.back), idx = i;
        let tail = 'end';
        if (q.next && Q[q.next] && Q[q.next].chain && idx === q.steps.length - 1) {          // the chained errand, asked at once
          const q2 = Q[q.next], s2 = seq(q2.ask, null), last = 'n' + (n - 1);
          nodes[last].ch = [{ t: q2.acc, go: 'y2_' + q2.id, cls: 'em' }, { t: '«Ara no podem: tenim ordres.»', go: 'no', cls: 'dim' }]; delete nodes[last].go;
          nodes['y2_' + q2.id] = { who: 'b', on: () => { accept(q2.id); return null; }, t: pickBy(FAV, q2.id), go: 'end' };
          tail = s2;
        }
        if (B.key === 'r' && q.rcvB) tail = seq([q.rcvB], tail, 'b');
        const st = seq(lines, tail);
        nodes[st].on = () => { advance(q, idx); return null; };
        if (s.ask) {                                                         // a question first: what the company has seen or found out
          const A0 = s.ask, no = 'q_no_' + q.id; nodes['q_' + q.id] = { who: 'p', t: A0.q, ch: A0.ops.map((t, k) => ({ t, go: k === (A0.ok || 0) ? st : no, cls: 'em' })).sort((a, b) => (hashS(q.id + a.t) % 7) - (hashS(q.id + b.t) % 7)) }; nodes[no] = { who: 'p', t: A0.bad, go: 'end' };
        }
        const label = s.lbl ? s.lbl : q.lbl && B.key === 'r' ? q.lbl : q.lblB && B.key === 'g' ? q.lblB : B.key === 'r' ? (q.mil ? '«Portem un bo de requisa.»' : q.give && q.give.letter ? '«Us portem una carta.»' : '«Us portem una cosa.»') : q.kind === 'find' ? (q.x && q.x.obj ? '«Ja ho tenim.»' : '«L\'hem trobat.»') : q.kind === 'scout' ? '«Ja hi hem pujat.»' : q.kind === 'deliver' ? '«Ja està fet.»' : '«Us portem el que demanàveu.»';
        ch.push({ t: label, go: s.ask ? 'q_' + q.id : st, cls: 'em' });
      } else if (B.key === 'g' && taken(q.id) && !done(q.id)) {
        nodes['rem_' + q.id] = { who: 'p', t: typeof q.rem === 'function' ? () => q.rem(A) : q.rem, go: 'menu' };
        ch.push({ t: '«Pel que ens vau demanar…»', go: 'rem_' + q.id });
      }
    }
    const i0 = hashS(A.name) + W.day;
    const greet = A.role === 'soldier' ? ['Chasseurs.', 'Digueu, chasseurs.', 'Salut i fraternitat, chasseurs.'] : ['Bon dia, soldats.', 'Déu us guardi, soldats.', 'Ah, soldats. Bon dia.'];
    const thanks = roles.some(B => done(B.q.id)) ? ['Gràcies un altre cop, soldats.', 'No m\'oblido del que vau fer, soldats.'] : null;
    const bye = { t: A.role === 'soldier' ? '«Amb el vostre permís.»' : '«Adéu.»', go: 'bye', cls: 'dim' };
    nodes.hi = { who: 'p', t: thanks ? thanks[i0 % thanks.length] : greet[i0 % greet.length], ch: ch.concat([bye]) };
    nodes.menu = { who: 'p', t: A.role === 'soldier' ? 'Alguna cosa més, chasseurs?' : 'Alguna cosa més, soldats?', ch: [bye] };
    nodes.no = { who: 'p', t: A.role === 'soldier' ? 'Entesos. Si canvieu d\'idea, sabeu on trobar-me.' : 'Ho entenc, soldats. Si canvieu d\'idea, ja sabeu on trobar-me.', go: 'end' };
    nodes.bye = { who: 'p', t: A.role === 'soldier' ? 'Podeu retirar-vos, chasseurs.' : 'Aneu amb Déu.', go: 'end' };
    // nothing pending: the greeting closes the talk
    if (!ch.length) { nodes.hi.go = 'end'; delete nodes.hi.ch; }
    DLG.run({ who: { p: who(A), b: DLG.BIBERON }, start: ch.length === 1 && ch[0].go.startsWith('n') ? ch[0].go : 'hi', nodes });
  }
  function found(A) {
    const q = A.q; let i = stepAt(q);
    if (q.steps[i] && q.steps[i].k !== 'find') { const j = q.steps.findIndex((s, k) => k >= i && s.k === 'find'); if (j >= 0) i = j; }
    advance(q, i); hide(A); A.vis = false;
    if (A.beast) window.SFX && SFX.ding && SFX.ding();
    const L = q.found || ['Aquí és.'], nodes = {};
    L.forEach((t, k) => { nodes['f' + k] = { who: 'b', t, go: k === L.length - 1 ? (q.foundEnd ? 'end' : 'f9') : 'f' + (k + 1) }; });
    const g0 = actorDef(q, 'g');
    nodes.f9 = { who: 'b', t: () => /^road@/.test(g0.at || '') ? tr('Ara, tornem al camí, on ens espera {G}.').replace('{G}', tr(g0.n)) : tr('Ara, tornem a {P}.').replace('{P}', giverPlace(q)), go: 'end' };
    DLG.run({ who: { b: DLG.BIBERON }, start: 'f0', nodes });
  }

  // ---------- where an errand leads ----------
  const placeName = at => { if (!at) return ''; const [k, a] = at.includes('@') ? at.split('@') : ['town', at]; if (k === 'post') { const m = (window.CAMP_LEVELS && Object.values(CAMP_LEVELS).find(L => L.id === a)) || null; return m ? tr(m.p) : ''; } const p = placeOf(a.split(',')[0]); return p ? tr(p.name) : ''; };
  const giverPlace = q => placeName(actorDef(q, 'g').at);
  function roughOf(A) { const R = rng(hashS(A.q.id) + 5), a = R() * TAU, r = 10 + R() * 12; return [A.x + Math.cos(a) * r, A.y + Math.sin(a) * r]; }
  function targetOf(q) {
    const i = stepAt(q), s = q.steps[i]; if (!s) return null;
    if (s.k === 'talk') { const a = actorDef(q, s.a); if (a && a.any) return placeXY(a.at); const A = actor(q, s.a); return A ? [A.x, A.y] : null; }
    if (s.k === 'near') return nearTarget(q, s);
    if (s.k === 'lead') return placeXY(s.to);
    if (s.k === 'buy') return shopFrom(s);
    if (s.k === 'find') { const A = actor(q, 'x'); if (!A) return null; if (A.def.exact) return [A.x, A.y]; const t = WD().head(); return Math.hypot(A.x - t[0], A.y - t[1]) < 35 ? [A.x, A.y] : roughOf(A); }
    if (s.k === 'view') { const v = viewNear(s.near, s.what); return v ? [v.x, v.y] : null; }
    if (s.k === 'have' && s.shop && SH()) { const S = SH().nearestShop(s.shop, WD().head()); return S ? [S.x, S.y] : null; }
    if (s.k === 'time') { const A = actor(q, 'g'); return A ? [A.x, A.y] : null; }
    if (s.k === 'game') return siteOf(q, s);
    return null;
  }
  const activeList = () => QDEF.filter(q => rec(q.id) && rec(q.id).s === 'on');
  function trackTarget() {
    const as = q => { const t = targetOf(q); if (!t) return t; return [t[0], t[1]]; };
    const tk = window.JOURNAL ? JOURNAL.tracked() : null;
    if (tk && Q[tk] && !done(tk)) return as(Q[tk]);
    if (tk === 'order') return null;                                      // the order is followed: its star is already there
    for (const q of activeList()) { const t = as(q); if (t) return t; }
    return null;
  }


  // ---------- the spot provider (world.js): E, the hint, the marks ----------
  const TALK_R = 10;
  // the guided first day (journal.js, FIRST) knows one of them only: Jeanne Martin, whom it sends the company to
  const asked = () => window.FIRST && FIRST.on() ? ACT.filter(A => A.q && A.q.id === 'nen') : ACT;
  WD() && WD().spot({
    feat: 'errands',
    // asleep (world.js, piece C): a giver with a favour to ask, near the column, calls it, and the errands awaken
    wake(t) {
      for (const A of ACT) if (A.vis && A.key === 'g' && !A.obj && Math.hypot(A.x - t[0], A.y - t[1]) < 28 && wantsTalk(A))
        return { names: ['errands'], mil: A.role === 'soldier', who: who(A) };
      return null;
    },
    near(t) {
      let best = null;
      for (const A of asked()) {
        if (!A.vis) continue;
        const d = Math.hypot(A.x - t[0], A.y - t[1]), r = A.key === 'x' ? (A.def.r || (A.obj ? 9 : 11)) : TALK_R;
        if (d < r && (!best || d < best.d)) best = { k: A.key === 'x' ? 'qfind' : 'qtalk', x: A.x, y: A.y, d: d + 0.4, a: A };
      }
      if (asked() === ACT) for (const q of activeList()) {
        const i = stepAt(q), s = q.steps[i]; if (!s || s.k !== 'game') continue; const p = siteOf(q, s); if (!p) continue;
        const d = Math.hypot(p[0] - t[0], p[1] - t[1]); if (d < 13 && (!best || d < best.d + 6)) best = { k: 'qgame', x: p[0], y: p[1], d, q, i };
      }
      return best;
    },
    act(o) { if (o.k === 'qgame') stage(o.q, o.i); else if (o.k === 'qfind') found(o.a); else talk(o.a); },
    hint: o => o.k === 'qgame' ? tr(o.q.t) + ': ' + tr('fes <b>Halte</b> i prem <b>E</b> per començar.') : o.k === 'qfind' && o.a.def.hint ? tr(o.a.def.hint) : o.k === 'qfind' ? tr(o.a.obj ? o.a.name : o.a.name) + ': ' + tr('fes <b>Halte</b> i prem <b>E</b>.') : tr(o.a.name) + ', ' + tr(o.a.rl) + ': ' + tr('fes <b>Halte</b> i prem <b>E</b> per parlar.'),
    icons(t) {
      const out = [];
      for (const A of asked()) {
        if (!A.vis) continue; const d = Math.hypot(A.x - t[0], A.y - t[1]);
        if (A.key === 'x') { if (d < (A.def.ir || 30)) out.push([A.x, A.y, A.obj ? 1 : 2.4, MARK, tr(A.name)]); }
        else if (d < (asked() === ACT ? 45 : 90) && wantsTalk(A)) { out.push([A.x, A.y, 2.4, MARK, tr(A.name)]); if (A.key === 'g' && !(rec(A.q.id) || {}).known) { reveal(A.q.id); save(); } }   // seen on the road: on the map from now on
      }
      if (asked() === ACT) for (const q of activeList()) { const s = curStep(q); if (s && s.k === 'game' && (!q[s.at] || (actor(q, s.at) || {}).vis === false)) { const p = siteOf(q, s); if (p && Math.hypot(p[0] - t[0], p[1] - t[1]) < 60) out.push([p[0], p[1], 2, MARK, tr(q.t)]); } }
      return out;
    },
    clicks(t) { const out = []; for (const A of asked()) if (A.vis && !A.obj && Math.hypot(A.x - t[0], A.y - t[1]) < 60) out.push({ x: A.x, y: A.y, name: tr(A.name), h: 2 }); return out; },
    compass(t) { const J = asked() !== ACT && asked().find(A => A.vis && wantsTalk(A)), q = J ? [J.x, J.y] : trackTarget(); return q ? [['p', ico(MARK, 16), Math.atan2(q[1] - t[1], q[0] - t[0]), Math.hypot(q[0] - t[0], q[1] - t[1])]] : []; },
    marks() {                                                               // the errand followed (kept on the rim), and every giver and find near, with the badge they carry in the 3D view
      const q = trackTarget(), out = [], t = WD().head();
      for (const A of asked()) {
        if (!A.vis || (q && Math.hypot(A.x - q[0], A.y - q[1]) < 3)) continue; const d = Math.hypot(A.x - t[0], A.y - t[1]);
        if (A.key === 'x' ? d < (A.def.ir || 30) : d < 160 && wantsTalk(A)) out.push({ x: A.x, y: A.y, t: '', k: 'q', ico: MARK, px: 15 });
      }
      if (q) out.push({ x: q[0], y: q[1], t: '', k: 'q', ico: MARK, px: 17, rim: true });
      return out;
    },
    // on the map: every errand the company knows of (heard of, taken or done), with the one badge, at its giver (an
    // errand under way: where it leads now); the hover says what, who and where, the kind, the state and the reward
    map(ic) {
      for (const q of QDEF) {
        const r = rec(q.id); if (!r || !(r.known || r.s)) continue;
        const st = r.s === 'done' ? 'done' : r.s === 'on' ? 'on' : 'known';
        if (st === 'known' && !avail(q)) continue;
        const A = actor(q, 'g'), p = (st === 'on' && targetOf(q)) || (A && [A.x, A.y]); if (!p) continue;
        const g = actorDef(q, 'g');
        ic(p[0], p[1], MARK, '', st === 'on' ? 18 : 11, '', { cat: 'q' + st, ok: st === 'done', name: tr(q.t),
          d: st === 'on' ? tr((curStep(q) || {}).d || '') : '',
          lines: [tr(g.n) + ', ' + tr(g.r) + ' · ' + giverPlace(q), tr(CAT[catOf(q)]) + ' · ' + tr(st === 'done' ? 'Fet' : st === 'on' ? 'En curs' : 'Descobert'), tr('Recompensa') + ': ' + rwText(q.rw || {})] });
      }
    }
  });

  // ---------- the diary (journal.js) ----------
  function journalAdd(q) {
    JOURNAL.quest({ id: q.id, title: q.t, region: q.reg, mil: !!q.mil,
      place: () => { const g = giverPlace(q), r = q.r ? placeName(actorDef(q, 'r').at) : ''; return r && r !== g ? g + ' → ' + r : g; },
      giver: () => { const a = actorDef(q, 'g'); return tr(a.n) + ', ' + tr(a.r); },
      quote: q.quote || q.ask[q.ask.length - 1], text: q.text || q.rum || q.ask[0],
      steps: q.steps.map(s => s.d), step: () => stepAt(q),
      target: () => targetOf(q), reward: q.rwT || rwText(q.rw || {}) });
  }
  if (window.JOURNAL) for (const q of QDEF) journalAdd(q);

  // ---------- for the taverns (shops.js) ----------
  // the taverns and the people speak only of their own town and its surroundings (owner, 9 December 2026)
  const LOCAL_R = 700;
  const nearTown = (town, S) => { const p = placeOf(town) || D().places.find(o => o.k === 'town' && (o.name === town || tr(o.name) === town)); return p ? [p.x, p.y] : S ? [S.x, S.y] : WD().head(); };
  const offerable = q => !taken(q.id) && avail(q) && !q.chain && !!actor(q, 'g');
  function rumour(town, S) {
    const c = nearTown(town, S), A = q => actor(q, 'g'), L = QDEF.filter(q => offerable(q) && !(rec(q.id) || {}).known && (q.rum || q.text) && Math.hypot(A(q).x - c[0], A(q).y - c[1]) < LOCAL_R);
    if (!L.length) return null;
    const q = L.sort((a, b) => Math.hypot(A(a).x - c[0], A(a).y - c[1]) - Math.hypot(A(b).x - c[0], A(b).y - c[1]))[0], g = A(q);
    reveal(q.id);
    return { id: q.id, t: q.rum || q.text, text: q.rum || q.text, who: tr(g.name) + ', ' + tr(g.rl), town: giverPlace(q), x: g.x, y: g.y, q: q.ask[q.ask.length - 1], title: q.t };
  }
  function board(town, S) {
    const c = nearTown(town, S), A = q => actor(q, 'g');
    const L = QDEF.filter(q => !q.chain && avail(q) && !done(q.id) && A(q)).map(q => ({ q, d: Math.hypot(A(q).x - c[0], A(q).y - c[1]) })).sort((a, b) => a.d - b.d);
    const pick = L.filter(o => o.d < LOCAL_R).slice(0, 3);
    return pick.map(({ q }) => { const g = A(q); if (!taken(q.id)) reveal(q.id); return { id: q.id, t: q.t, d: q.rum || q.text, where: tr(g.name) + ', ' + tr(g.rl) + ' · ' + giverPlace(q), reward: rwText(q.rw || {}), x: g.x, y: g.y, taken: taken(q.id), done: done(q.id) }; });
  }
  function reveal(id) { const R = ST_(); R[id] = Object.assign(R[id] || {}, { known: 1 }); save(); }

  // ---------- for people.js and shops.js ----------
  // an errand taken by any neighbour of a town (r: { at, any }): who may take it now (not a child, a refugee or a keeper)
  const awake = () => !WD().feat || WD().feat('errands');
  function townDue(P) {
    if (!awake() || !P || P.role === 'child' || P.role === 'refugee' || P.role === 'keeper') return [];
    const out = [];
    for (const q of activeList()) { const i = dueAt(q), s = q.steps[i], a = s && s.k === 'talk' && actorDef(q, s.a); if (a && a.any && a.at === P.town) out.push({ q, i }); }
    return out;
  }
  // the answers and words of a villager's talk (people.js) for those errands; back: the node to go to afterwards
  function townTalk(P, back) {
    const ch = [], nodes = {};
    for (const { q, i } of townDue(P)) {
      const L = q.rcv;
      L.forEach((t, k) => { nodes['qr_' + q.id + '_' + k] = { who: 'p', t, go: k === L.length - 1 ? back : 'qr_' + q.id + '_' + (k + 1) }; });
      nodes['qr_' + q.id + '_0'].on = () => { if (dueAt(q) === i) advance(q, i); return null; };
      ch.push({ t: q.lbl || '«Us portem una cosa.»', go: 'qr_' + q.id + '_0', cls: 'em', if: () => dueAt(q) === i });
    }
    return { ch, nodes };
  }
  // the wares an errand asks for at a shop (a buy step due: the sick child's remedy at any surgeon's), as shops.js takes
  // them: [id, name, price, fx, 1]; bought: the step done
  function wares(S) {
    const out = [];
    if (!awake()) return out;
    for (const q of activeList()) { const s = q.steps[dueAt(q)]; if (s && s.k === 'buy' && S && S.kind === s.shop) out.push([s.ware, s.buy, s.price, {}, 1]); }
    return out;
  }
  function bought(w) {
    for (const q of activeList()) { const i = dueAt(q), s = q.steps[i]; if (s && s.k === 'buy' && s.ware === w[0]) { advance(q, i); return; } }
  }

  // ---------- hooks ----------
  const H = window.WORLD_HOOKS;
  if (H) {
    const r0 = H.reset; H.reset = function () { r0.apply(this, arguments); ACT.forEach(A => { A.on = false; }); try { genLocal(); refit(); build(); bindBeasts(); } catch (e) { console.warn('quests: ', e); ACT = []; } };
    const t0 = H.tick; H.tick = function (dt, h) { t0.apply(this, arguments); if (WD().inWorld() && !WD().cardOn()) tick(Math.min(dt, 0.1), h); };
  }
  window.QUESTS = { talking: () => TALK,
    defs: Q,
    list: () => QDEF.map(q => ({ id: q.id, title: q.t, kind: q.kind, cat: catOf(q), region: q.reg, mil: !!q.mil, state: done(q.id) ? 'done' : taken(q.id) ? 'on' : avail(q) ? 'open' : 'locked', known: !!(rec(q.id) || {}).known })),
    active: () => activeList().map(q => ({ id: q.id, title: q.t, region: q.reg, step: (curStep(q) || {}).d || '', target: targetOf(q) })),
    rumour, board, reveal,
    accept: id => { const q = Q[id]; if (!q || !offerable(q)) return false; return accept(id); },
    target: id => Q[id] ? targetOf(Q[id]) : null,
    actors: () => ACT, talk: A => talk(A), found: A => found(A),
    play: id => { const q = Q[id], i = q ? stepAt(q) : -1; if (i >= 0 && q.steps[i] && q.steps[i].k === 'game') stage(q, i); },   // the stage of an errand now (for the checks)
    townTalk, townWants: P => townDue(P).length > 0, wares, bought
  };
})();
