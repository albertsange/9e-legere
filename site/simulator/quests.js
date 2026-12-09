// 9e Simulator · web3d prototype: the errands of the open world (docs/OPEN_WORLD_NEXT_LEVEL.md §6; owner, 4 December
// 2026: "no veig masses missions, m'agradaria que n'hi hagues mes").
//
// A data-driven errand engine, beside people.js's four hand-made errands (the lost cow, the letter for Namur, the sick
// child and the harvest), which keep their own words and code.
// - Each errand (QDEF below) has a giver (a country person in a town or at a farm, or an officer at a post of the army),
//   the giver's words, its steps, its reward (sous, morale, bread, things for the inventory) and its rumour (the line
//   the taverns tell). Some lead to a second one (next), some wait for another (need) or for the campaign (after,
//   post: the mission of the post must be the order of the day or already won).
// - Kinds: deliver (a thing or a word from a town to another), fetch (buy or find a thing and bring it back), find (a
//   person or an object in the country, marked roughly), hunt (game, pelts, a tusk: the hunt of wildlife.js), gather
//   (mushrooms, herbs, firewood: the pick-ups of items.js), scout (climb viewpoints and report) and help (hours of work).
// - Steps: talk (to the giver g or the receiver r), find (the target x: Halte and E beside it), have (ITEMS.count),
//   view (a viewpoint climbed: W.views) and time (hours of work, done in the giver's talk, by day).
// - The people of the errands are figures of web3d.js's civilians (level.civils), as people.js's are: they stand at
//   their door, at the farm or by the officers' post, and turn to face the column when it comes near. They are drawn
//   only within reach of the company. Talks go through journal.js's talk box (window.DLG); the diary lists the errands
//   through JOURNAL.quest; the marks over the view, on the compass, the minimap and the map come from the spot provider.
// - window.QUESTS: list(), active(), rumour(town) (reveals one errand), board(town) (two or three errands posted at the
//   tavern), accept(id) (taken from the notice board), reveal(id), defs.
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
  const hour = () => { const h = WD().state().hour % 24; return h < 0 ? h + 24 : h; };
  const ico = (k, px) => (window.PICTO ? PICTO.svg(k, px) : '');

  // ---------- the errands ----------
  // g: the giver, r: the receiver (deliver), x: what is to be found ({ obj: true } for a thing, else a person).
  // at: a place id (a town: a door of its street), 'barn@<place>' (the farm nearest the place), 'post@<mission>' (by the
  // post's guard), 'wood@<place>', 'water@<place>', 'marsh@<place>', 'road@<place>,<place>' (on the road halfway).
  // rw: { sous, mor, pa, fat, it: { item: n } }; give: items handed to the company when the errand is taken.
  const MIL = 'Això és servei, capità, encara que no sigui l\'ordre del dia. Al diari (L) hi tens els passos, i la brúixola ho marca.';
  const FAV = 'Capità, això no és una ordre: és un favor, i és nostre si el volem fer. Ho tens al diari (L), amb els passos, i la brúixola ho marca.';
  const QDEF = [
    // ----- Entre-Sambre-et-Meuse -----
    { id: 'q_bolets', kind: 'gather', reg: 'Entre-Sambre-et-Meuse', t: 'Bolets per a l\'hostal',
      g: { at: 'w9:mariembourg', role: 'keeper', f: 1, uni: 'cvw', n: 'La vídua Hennebert', r: 'hostalera' },
      ask: ['Soldats! Teniu cara de saber on creixen els bolets. Jo no: jo només sé cuinar-los.', 'Diumenge tinc a dinar el traginer de Couvin i no tinc res per a la cassola. Si em porteu tres paquets de bolets del bosc, us en pagaré quatre sous, i un formatge.'],
      acc: '«Els buscarem pels boscos.»',
      steps: [{ k: 'have', it: 'mushrooms', n: 3, d: 'Collir tres paquets de bolets: es troben vora els boscos, pel camí (la columna els recull en passar).' },
        { k: 'talk', a: 'g', d: 'Portar-los a la vídua Hennebert, a l\'hostal de Mariembourg.' }],
      rem: 'Tres paquets de bolets, soldats. Dels que no maten, si pot ser.',
      back: ['Ceps! I dels bons, no dels que fan riure. El traginer no sabrà mai que els ha collit l\'exèrcit de la República.'],
      rw: { sous: 4, it: { cheese: 1 } }, rum: 'A Mariembourg, la vídua de l\'hostal paga bé qui li porti bolets del bosc.' },
    { id: 'q_carta', kind: 'deliver', reg: 'Entre-Sambre-et-Meuse', t: 'La carta del barquer',
      g: { at: 'w10:thuin', role: 'walker', uni: 'cvb', n: 'Gilles Wauters', r: 'barquer del Sambre' },
      r: { at: 'charleroi', role: 'walker', uni: 'cvl', n: 'Hubert Wauters', r: 'adober' },
      ask: ['Sóc barquer. Abans baixava el Sambre fins a Charleroi cada setmana; ara, amb els canons a les ribes, no hi baixa ni un ànec.', 'El meu germà Hubert és adober a Charleroi. Porteu-li aquesta carta: li dic que la mare és morta i que la casa encara és dempeus.'],
      acc: '«Li portarem la carta.»', give: { letter: 1 },
      steps: [{ k: 'talk', a: 'r', d: 'Portar la carta a Hubert Wauters, adober, a Charleroi.' }],
      rem: 'A Charleroi, a l\'adober Hubert Wauters. Que no es mulli, la carta.',
      rcv: ['Una carta del meu germà?… La mare. Ja m\'ho temia.', 'Gràcies, soldats. Teniu, per al camí. I espereu-vos un moment, que li escric la resposta.'],
      take: { letter: 1 }, rw: { sous: 3, mor: 2 }, next: 'q_resposta', rum: 'Un barquer de Thuin busca qui porti una carta al seu germà de Charleroi.' },
    { id: 'q_resposta', kind: 'deliver', reg: 'Entre-Sambre-et-Meuse', t: 'La resposta d\'en Hubert', need: 'q_carta', chain: true,
      g: { same: 'q_carta.r' }, r: { same: 'q_carta.g' },
      ask: ['Digueu-li que vingui quan pugui, que la casa és tan seva com meva. I que porti la barca, si encara la té.'],
      acc: '«La portarem a Thuin.»', give: { letter: 1 },
      steps: [{ k: 'talk', a: 'r', d: 'Tornar la resposta a Gilles Wauters, el barquer de Thuin.' }],
      rem: 'A Thuin, al meu germà Gilles. Té la barca vora el pont.',
      rcv: ['La lletra d\'en Hubert! Encara escriu com un porc… Gràcies, soldats. Quan baixeu pel Sambre, la barca és vostra.'],
      take: { letter: 1 }, rw: { sous: 2, mor: 6 }, rum: '' },
    { id: 'q_agrimensor', kind: 'scout', reg: 'Entre-Sambre-et-Meuse', t: 'Els ulls de l\'enginyer',
      g: { at: 'int1:philippeville', role: 'walker', uni: 'cvl', n: 'Nicolas Lambert', r: 'enginyer geògraf' },
      ask: ['Sóc enginyer geògraf. El mapa de Ferraris té vint anys i els camins han canviat: jo n\'he de corregir aquest tros.', 'Però amb aquest genoll no pujo ni a una cadira. Si pugeu al molí de Neuville i al de Mariembourg i em dieu què es veu, us regalo la meva brúixola.'],
      acc: '«Hi pujarem, ciutadà.»',
      steps: [{ k: 'view', near: 'int1:mill', d: 'Pujar al molí de Neuville i mirar el país (Halte i E al peu del molí).' },
        { k: 'view', near: 'w9:moli', d: 'Pujar al molí de Mariembourg.' },
        { k: 'talk', a: 'g', d: 'Explicar-ho a l\'enginyer, a Philippeville.' }],
      rem: 'El molí de Neuville i el de Mariembourg. Mireu sobretot els camins nous.',
      back: ['Un camí nou cap a Florennes, un bosc tallat a Villers… Perfecte. Teniu la brúixola: a mi ja no em fa falta, que no em moc d\'aquí.'],
      rw: { mor: 2, it: { compass: 1 } }, rum: 'A Philippeville, un enginyer geògraf busca algú que pugi als molins per ell.' },
    { id: 'q_pastor', kind: 'find', reg: 'Entre-Sambre-et-Meuse', t: 'L\'avi Toussaint',
      g: { at: 'w9:villers', role: 'farmer', f: 1, uni: 'cvw', n: 'Marguerite Renard', r: 'pagesa' },
      x: { at: 'wood@w9:villers', role: 'farmer', uni: 'cvl', n: 'L\'avi Toussaint' },
      ask: ['El meu pare, en Toussaint, va sortir ahir amb les ovelles cap al bosc, i les ovelles han tornat soles.', 'Té setanta anys i el cap més dur que un roc. Si el veieu pel bosc, porteu-me\'l, que jo no puc deixar els petits.'],
      acc: '«El trobarem.»',
      steps: [{ k: 'find', a: 'x', d: 'Buscar l\'avi Toussaint al bosc de prop de Villers-le-Gambon (la brúixola marca la zona).' },
        { k: 'talk', a: 'g', d: 'Tornar-lo a la seva filla, a Villers-le-Gambon.' }],
      found: ['Allà, assegut sota un roure: l\'avi Toussaint, amb el turmell inflat. Diu que només descansava. Dos homes el porten a collibè fins a la columna.'],
      rem: 'Al bosc, soldats. Porta una gorra vermella, si no l\'ha perduda.',
      back: ['Pare!… Sí, sí, només descansaves. Gràcies, soldats: aquí teniu pa i un formatge de la casa.'],
      rw: { pa: 2, mor: 5, it: { cheese: 1 } }, rum: 'A Villers-le-Gambon una pagesa busca el seu pare, que s\'ha perdut al bosc.' },
    { id: 'q_tanca', kind: 'help', reg: 'Entre-Sambre-et-Meuse', t: 'La tanca cremada', hours: [7, 18],
      g: { at: 'w10:montigny', role: 'farmer', uni: 'cvb', n: 'Joseph Hennebert', r: 'pagès' },
      ask: ['La setmana passada uns soldats, no us diré de quin color, em van cremar la tanca per fer foc. Ara les vaques es passegen per tot el poble.', 'Si m\'ajudeu dues hores a clavar estaques, us donaré pa per a dos dies i la meva benedicció, que no val res però és sincera.'],
      acc: '«Som-hi: dues hores d\'estaques.»',
      steps: [{ k: 'time', h: 2, fat: 12, d: 'Clavar estaques dues hores al prat del pagès (de dia, de 7 a 16 h).' }],
      work: 'La companyia clava estaques dues hores. En Lefon jura que ara la tanca és més dreta que la nostra línia de foc.',
      rw: { pa: 3, mor: 4 }, rum: 'A Montigny-le-Tilleul un pagès necessita braços per refer una tanca.' },
    { id: 'q_carro', kind: 'help', reg: 'Entre-Sambre-et-Meuse', t: 'L\'eix trencat', hours: [6, 20],
      g: { at: 'w10:gozee', role: 'refugee', f: 1, uni: 'cvw', n: 'Catherine Gilson', r: 'refugiada' },
      ask: ['Fugim de les ribes del Sambre amb el que hem pogut carregar, i a la sortida del poble se\'ns ha trencat l\'eix del carro.', 'Sola no l\'aixeco, i el meu home… el meu home no hi és. Una hora de braços, soldats, si us plau.'],
      acc: '«Una hora: som-hi.»',
      steps: [{ k: 'time', h: 1, fat: 8, d: 'Ajudar una hora a aixecar el carro de la família (de dia).' }],
      work: 'Sis homes aixequen el carro, el ferrer del poble hi posa un eix nou i la família torna al camí. La petita saluda la companyia fins que la perd de vista.',
      rw: { mor: 7 }, rum: 'A Gozée hi ha una família de refugiats amb el carro trencat.' },

    // ----- the Ardennes and the Meuse -----
    { id: 'q_herbes', kind: 'gather', reg: 'Ardenes', t: 'Herbes per a l\'hospici',
      g: { at: 'w8:bouillon', role: 'washer', f: 1, uni: 'cvx', n: 'Agnès Collignon', r: 'infermera de l\'hospici' },
      ask: ['A l\'hospici hi tenim sis soldats amb febres, i ni una fulla de sàlvia.', 'Abans em deien germana; ara em diuen ciutadana. A les febres tant els fa. Si trobeu herbes remeieres pels marges, porteu-me\'n dos poms.'],
      acc: '«Mirarem pels marges.»',
      steps: [{ k: 'have', it: 'herbs', n: 2, d: 'Trobar dos poms d\'herbes remeieres, pels marges dels camins i a la vora dels boscos.' },
        { k: 'talk', a: 'g', d: 'Portar-los a la infermera de l\'hospici de Bouillon.' }],
      rem: 'Dos poms d\'herbes, soldats: sàlvia, farigola, milfulles… el que trobeu.',
      back: ['Sàlvia, farigola, milfulles… Déu, o la Nació, us ho pagui. Teniu una olla de mel: per a la gola, i per a l\'ànim.'],
      rw: { mor: 5, it: { honey: 1 } }, rum: 'A Bouillon, la infermera de l\'hospici busca herbes remeieres per als malalts.' },
    { id: 'q_cervol', kind: 'hunt', reg: 'Ardenes', t: 'Un cérvol per al casament',
      g: { at: 'w8:bouillon', role: 'keeper', uni: 'cvl', n: 'Remacle Lejeune', r: 'hostaler' },
      ask: ['Dissabte la meva filla es casa amb un noi de Corbion, i al castell ja no hi ha senyor que regali un cérvol per al banquet.', 'Si els vostres caçadors em porten carn de caça, us pagaré amb un pernil de les Ardenes, fumat amb ginebró.'],
      acc: '«Els caçadors s\'hi posen.»',
      steps: [{ k: 'have', it: 'venison', n: 1, d: 'Caçar un cabirol o un cérvol als boscos (Halte prop de la caça i E: «Enviar caçadors»).' },
        { k: 'talk', a: 'g', d: 'Portar la carn a l\'hostaler de Bouillon.' }],
      rem: 'Carn de caça, soldats, abans de dissabte.',
      back: ['Una cuixa de cérvol! Serà el millor casament de la vall de la Semois. Teniu el pernil. I escolteu: a Corbion els faran falta braços per parar les taules.'],
      rw: { mor: 3, it: { ham: 1 } }, next: 'q_noces', rum: 'L\'hostaler de Bouillon casa la filla i busca carn de caça per al banquet.' },
    { id: 'q_noces', kind: 'help', reg: 'Ardenes', t: 'El casament de Corbion', need: 'q_cervol', hours: [8, 19],
      g: { at: 'w8:corbion', role: 'walker', f: 1, uni: 'cvx', n: 'Thérèse Lejeune', r: 'la núvia' },
      ask: ['Sou els soldats que han portat el cérvol? El pare diu que sou gent de bé.', 'Els homes del poble són a l\'exèrcit, o amagats perquè no se\'ls hi emportin. Ens ajudaríeu a parar les taules i a portar els bancs? Una hora, i després hi ha ball.'],
      acc: '«Una hora de feina, i després el ball.»',
      steps: [{ k: 'time', h: 1, fat: 5, d: 'Parar les taules del casament de Corbion (una hora, de dia).' }],
      work: 'La companyia porta bancs i taules una hora. Després hi ha violí i contradansa, i els homes tornen a la columna cantant.',
      rw: { mor: 8, pa: 2 }, rum: 'A Corbion fan un casament i necessiten braços per parar les taules.' },
    { id: 'q_senglar', kind: 'hunt', reg: 'Ardenes', t: 'El senglar de Poupehan',
      g: { at: 'w8:poupehan', role: 'farmer', uni: 'cvb', n: 'Servais Collignon', r: 'pagès' },
      ask: ['Un senglar em llaura el camp de patates cada nit. Jo li paro trampes i ell se\'n riu.', 'Si els vostres caçadors el maten, porteu-me\'n l\'ullal: el penjaré a la porta. Us donaré ous i cinc sous, que he amagat de la requisa.'],
      acc: '«El caçarem.»',
      steps: [{ k: 'have', it: 'tusk', n: 1, d: 'Caçar un senglar als boscos de les Ardenes i portar-ne l\'ullal.' },
        { k: 'talk', a: 'g', d: 'Portar l\'ullal al pagès de Poupehan.' }],
      rem: 'L\'ullal del senglar, soldats. El reconeixereu: és el més lleig del bosc.',
      back: ['És ell, el lladre! Ara la porta de casa tindrà guardià. Teniu els ous, i els sous.'],
      rw: { sous: 5, it: { eggs: 1 } }, rum: 'A Poupehan un pagès pagaria bé l\'ullal del senglar que li destrossa el camp.' },
    { id: 'q_pells', kind: 'hunt', reg: 'Ardenes', t: 'Pells per al pelleter',
      g: { at: 'givet', role: 'keeper', uni: 'cvl', n: 'Lambert Gilson', r: 'pelleter' },
      ask: ['Sóc pelleter, i aquest hivern els barquers de la Meuse em compren tot el que faig.', 'Si els vostres caçadors em porten dues pells de conill o de llebre, us donaré un bon tros de cuir per a les sabates.'],
      acc: '«Els caçadors tenen bona punteria.»',
      steps: [{ k: 'have', it: 'pelts', n: 2, d: 'Caçar conills o llebres fins a tenir dues pells.' },
        { k: 'talk', a: 'g', d: 'Portar-les al pelleter de Givet.' }],
      rem: 'Dues pells, soldats, i sense forats de bala, si pot ser.',
      back: ['Ben arrencades, sense forats. Teniu el cuir: el sabater us en farà dues soles.'],
      rw: { sous: 2, it: { leather: 1 } }, rum: 'A Givet el pelleter compra pells de conill i paga en cuir.' },

    // ----- the Avesnois -----
    { id: 'q_ferrer', kind: 'fetch', reg: 'Avesnois', t: 'La manxa del ferrer',
      g: { at: 'w7:avesnes', role: 'keeper', uni: 'cvs', n: 'Mestre Lambert', r: 'ferrer' },
      ask: ['La manxa de la farga té un forat com un puny. Sense manxa no hi ha foc, i sense foc no hi ha ferradures per als vostres oficials.', 'Porteu-me un tros de cuir, que el sabater en ven, i us pagaré amb pedres de foguer de les bones.'],
      acc: '«Us portarem el cuir.»',
      steps: [{ k: 'have', it: 'leather', n: 1, shop: 'cobbler', d: 'Aconseguir un tros de cuir (el sabater en ven).' },
        { k: 'talk', a: 'g', d: 'Portar-lo al ferrer d\'Avesnes.' }],
      rem: 'Un tros de cuir, soldats. No cal que sigui bonic: ha de bufar, no ballar.',
      back: ['Bon cuir. Demà la manxa bufarà com un regiment. Teniu les pedres: rosses, de Meusnes.'],
      rw: { sous: 2, it: { flints: 10 } }, rum: 'A Avesnes el ferrer necessita cuir per a la manxa i paga en pedres de foguer.' },

    // ----- maritime Flanders -----
    { id: 'q_nen', kind: 'find', reg: 'Flandes marítim', t: 'El nen del pantà',
      g: { at: 'w5:killem', role: 'farmer', f: 1, uni: 'cvw', n: 'Anneke Vandamme', r: 'pagesa' },
      x: { at: 'marsh@w5:panta', role: 'child', uni: 'cvb', sc: 0.62, n: 'En Pieter' },
      ask: ['El meu Pieter, de nou anys, ha anat al pantà a buscar ous d\'ànec aquest matí, i no ha tornat.', 'Allà hi ha forats d\'aigua que no es veuen sota l\'herba. Jo no hi puc anar amb la petita al braç… Me\'l trobaríeu?'],
      acc: '«El trobarem.»',
      steps: [{ k: 'find', a: 'x', d: 'Buscar en Pieter al pantà de prop de Killem (la brúixola marca la zona).' },
        { k: 'talk', a: 'g', d: 'Tornar-lo a la seva mare, a Killem.' }],
      found: ['Aquí és! En Pieter, enfangat fins a les orelles i amb el barret ple d\'ous. En Lefon el porta a collibè fins a la columna.'],
      rem: 'Al pantà, soldats. Porta una camisa blava i és més tossut que el seu pare.',
      back: ['Pieter! Mira com vas… Gràcies, soldats, gràcies. Teniu els ous: se\'ls ha guanyat ell, però us els heu guanyat vosaltres.'],
      rw: { mor: 6, it: { eggs: 1 } }, rum: 'A Killem una mare busca el seu fill, que s\'ha perdut al pantà.' },
    { id: 'q_vetera', kind: 'fetch', reg: 'Flandes marítim', t: 'Tabac per al veterà',
      g: { at: 'w4:rexpoede', role: 'walker', uni: 'cvl', n: 'Jacques Vandamme', r: 'veterà de Fontenoy' },
      ask: ['Jo vaig ser a Fontenoy, noi, el quaranta-cinc, amb les Gardes françaises. «Senyors anglesos, dispareu primer», van dir els oficials. I els anglesos van disparar primer, i bé.', 'Des de Sant Miquel que no tinc res per fumar. Si em porteu una bossa de tabac, us donaré una cosa que a mi ja no em serveix.'],
      acc: '«Us portarem tabac, avi.»',
      steps: [{ k: 'have', it: 'tobacco', n: 1, d: 'Aconseguir una bossa de tabac (la taverna i la cantinera en venen).' },
        { k: 'talk', a: 'g', d: 'Portar-la al veterà de Rexpoëde.' }],
      rem: 'Tabac, noi. De Flandes, si pot ser: el de Virgínia em fa tossir.',
      back: ['Tabac de Flandes… Aah. Teniu, noi: el meu medalló de veterà, per vint-i-quatre anys de servei. El rei ja no hi és, però els anys sí. Que el porti algú que encara camina.'],
      rw: { mor: 3, it: { medal: 1 } }, rum: 'A Rexpoëde un vell soldat de Fontenoy demana tabac, i diu que el pagarà bé.' },

    // ----- the valley of the Lys -----
    { id: 'q_anell', kind: 'find', reg: 'La vall del Lys', t: 'L\'anell del Lys',
      g: { at: 'w6:linselles', role: 'washer', f: 1, uni: 'cvx', n: 'Lisbeth Mertens', r: 'bugadera' },
      x: { at: 'water@w6:lys', obj: true, n: 'L\'anell' },
      ask: ['Ahir rentava la roba al Lys, i l\'anell de la meva mare em va relliscar del dit. Era tot el que em quedava d\'ella.', 'Va caure prop de la riba, entre els joncs on amaren el lli. Vosaltres sou molts ulls…'],
      acc: '«El buscarem a la riba.»',
      steps: [{ k: 'find', a: 'x', d: 'Buscar l\'anell a la riba del Lys, entre els joncs (la brúixola marca la zona).' },
        { k: 'talk', a: 'g', d: 'Tornar-lo a la bugadera de Linselles.' }],
      found: ['En Fournier s\'ha mullat fins als genolls, però aquí el té: un anell prim de plata, amb una inicial gravada.'],
      rem: 'Prop de la riba, entre els joncs. És petit, de plata.',
      back: ['L\'anell!… Perdoneu, que ploro. Teniu, és poc: dos sous i la pipa del meu home, que ja no la fuma.'],
      rw: { sous: 2, mor: 5, it: { pipe: 1 } }, rum: 'A Linselles una bugadera ha perdut l\'anell de la seva mare al Lys.' },

    // ----- Brabant -----
    { id: 'q_cervesa', kind: 'fetch', reg: 'Brabant', t: 'Llenya per al cerveser',
      g: { at: 'w3:boutersem', role: 'keeper', uni: 'cvl', n: 'Wouter Peeters', r: 'cerveser' },
      ask: ['La cervesa no es fa sola: ordi, aigua i foc. L\'ordi el tinc; la llenya se l\'han emportada els soldats per als seus bivacs.', 'Porteu-me tres feixos de llenya i us donaré un barril petit. La companyia en beurà a la meva salut.'],
      acc: '«Us portarem la llenya.»',
      steps: [{ k: 'have', it: 'firewood', n: 3, d: 'Recollir tres feixos de llenya (es troben vora els boscos).' },
        { k: 'talk', a: 'g', d: 'Portar-la al cerveser de Boutersem.' }],
      rem: 'Tres feixos de llenya seca, soldats. La molla no crema.',
      back: ['Llenya seca, de la bona. La cervesa d\'aquesta llenya serà a punt d\'aquí a quinze dies… i no hi sereu. Doncs teniu la d\'ara: no és tan bona, però és més a prop.'],
      rw: { mor: 8, sous: 1 }, rum: 'A Boutersem el cerveser paga en cervesa qui li porti llenya.' },
    { id: 'q_moli', kind: 'help', reg: 'Brabant', t: 'Les aspes del molí', hours: [7, 18],
      g: { at: 'w2:wommersom', role: 'walker', uni: 'cvb', n: 'Jan Mertens', r: 'moliner' },
      ask: ['La ventada de dimarts em va esquinçar les teles de dues aspes del molí. Sense aspes no hi ha farina, i sense farina no hi ha pa per a ningú: ni per a vosaltres.', 'Si em doneu dues hores per pujar i lligar les teles noves, us pagaré en pa.'],
      acc: '«Dues hores: som-hi.»',
      steps: [{ k: 'time', h: 2, fat: 10, d: 'Ajudar el moliner dues hores a pujar les teles de les aspes (de dia).' }],
      work: 'Els més lleugers pugen a les aspes i els altres estiren les cordes. Al cap de dues hores el molí torna a girar, i el moliner riu com un nen.',
      rw: { pa: 4, mor: 3 }, rum: 'A Wommersom el moliner necessita ajuda per refer les aspes.' },

    // ----- the officers at the posts -----
    { id: 'q_desertor', kind: 'find', mil: true, reg: 'Avesnois', t: 'El desertor', post: 'c1n7',
      g: { at: 'post@c1n7', role: 'soldier', uni: 'of', n: 'Capità Fromentin', r: 'oficial de la divisió Balland' },
      x: { at: 'wood@w7:aubin', role: 'soldier', uni: 'vb', n: 'Mathieu Huet' },
      ask: ['Chasseur, un minut. Ahir a la nit va desertar un voluntari del meu batalló, un tal Mathieu Huet, de divuit anys. Els de la seva escamota diuen que és de Saint-Aubin i que enyora la mare.', 'Si el porten els gendarmes, el jutjarà el consell de guerra. Si torna amb vosaltres, de grat, ho deixarem en una falta de llista. Busqueu-lo al bosc de prop de Saint-Aubin.'],
      acc: '«El portarem, capità.»',
      steps: [{ k: 'find', a: 'x', d: 'Buscar el desertor al bosc de prop de Saint-Aubin (la brúixola marca la zona).' },
        { k: 'talk', a: 'g', d: 'Tornar-lo al capità Fromentin, al camp de la divisió Balland.' }],
      found: ['És ell: un noi prim, assegut sota un faig amb el fusell entre els genolls. No fuig. Li he parlat de Marsella i de la meva mare, i de la seva. Ve amb nosaltres, de grat.'],
      rem: 'Al bosc de Saint-Aubin, chasseur. Que torni de grat: és l\'única manera de salvar-lo.',
      back: ['Huet. Tornes de grat, oi? Bé. Una falta de llista, i tres nits de guàrdia. Gràcies, chasseurs: m\'heu estalviat un consell de guerra, i a ell una bala.'],
      rw: { sous: 4, mor: 5 }, rum: 'Al camp de la divisió Balland un capità busca un desertor que s\'amaga als boscos de Saint-Aubin.' },
    { id: 'q_despatx', kind: 'find', mil: true, reg: 'Entre-Sambre-et-Meuse', t: 'El despatx perdut', post: 'c1n9',
      g: { at: 'post@c1n9', role: 'soldier', uni: 'of', n: 'Tinent Rouvier', r: 'oficial de guàrdia' },
      x: { at: 'road@int1:philippeville,w9:mariembourg', obj: true, n: 'El despatx' },
      ask: ['El correu de Mariembourg ha arribat a peu i amb el cap obert: el cavall se li va espantar al bosc i el va llençar.', 'Portava un despatx per al general. Ha de ser al camí, entre aquí i Mariembourg. Que no el trobi cap pagès que el vulgui vendre als austríacs.'],
      acc: '«El trobarem, tinent.»',
      steps: [{ k: 'find', a: 'x', d: 'Trobar el despatx al camí de Philippeville a Mariembourg (la brúixola marca la zona).' },
        { k: 'talk', a: 'g', d: 'Tornar-lo al tinent Rouvier, a la guàrdia de Philippeville.' }],
      found: ['Aquí, a la cuneta: una cartera de cuir amb el segell intacte. Ningú no l\'ha obert.'],
      rem: 'Al camí de Mariembourg, chasseur. Una cartera de cuir amb el segell del general.',
      back: ['El segell és sencer. Bona feina, chasseurs: el general ho sabrà.'],
      rw: { sous: 5, mor: 4, it: { cartridges: 1 } }, rum: 'A la guàrdia de Philippeville busquen un despatx que un correu va perdre pel camí.' },
    { id: 'q_farratge', kind: 'deliver', mil: true, reg: 'Entre-Sambre-et-Meuse', t: 'Fenc per a l\'artilleria', post: 'c1n10',
      g: { at: 'post@c1n10', role: 'soldier', uni: 'of', n: 'Tinent Morel', r: 'oficial de l\'artilleria' },
      r: { at: 'barn@w10:chatelet', role: 'farmer', uni: 'cvb', n: 'Lambert Gilson', r: 'pagès' },
      ask: ['Els cavalls de l\'artilleria no mengen des d\'ahir. A la masia de vora Châtelet hi ha fenc: aneu-hi amb aquest bo de requisició.', 'Pagueu amb el paper, no amb la baioneta. El pagès protestarà: deixeu-lo protestar, i que us carregui el carro.'],
      acc: '«Hi anem, tinent.»',
      steps: [{ k: 'talk', a: 'r', d: 'Anar a la masia de vora Châtelet i requisar el fenc amb el bo.' },
        { k: 'talk', a: 'g', d: 'Tornar amb el fenc al tinent Morel.' }],
      rcv: ['Un altre bo de requisició? Ja en tinc una capsa plena. Amb paper no alimento les vaques.', 'Bé… Carregueu, carregueu. Però deixeu-me\'n per a l\'hivern, que els austríacs també tenen cavalls.'],
      rcvB: 'Li hem deixat la meitat del paller, capità. No ho diu el bo, però ho diu el sentit comú.',
      rem: 'A la masia de vora Châtelet, chasseur. El fenc, no les gallines.',
      back: ['Fenc per a tres dies. Els artillers us ho agrairan, i els cavalls encara més.'],
      rw: { sous: 4, pa: 2 }, rum: 'Els artillers de prop de Châtelet busquen qui els porti fenc d\'una masia.' },
    { id: 'q_reconeixement', kind: 'scout', mil: true, reg: 'Brabant', t: 'Ulls alts sobre la Gette', post: 'c1n2',
      g: { at: 'post@c1n2', role: 'soldier', uni: 'of', n: 'Capità Lebrun', r: 'ajudant de camp de Le Veneur' },
      ask: ['Chasseur, necessito ulls alts. Des del molí de Wommersom es veu tota la plana de la Gette.', 'Pugeu-hi, compteu els focs i les tendes que vegeu cap a l\'est, i torneu a dir-m\'ho. I que no us vegin.'],
      acc: '«Hi pugem, capità.»',
      steps: [{ k: 'view', near: 'w2:moli', d: 'Pujar al molí de Wommersom i observar la plana cap a l\'est.' },
        { k: 'talk', a: 'g', d: 'Fer l\'informe al capità Lebrun, al camp de la divisió.' }],
      rem: 'El molí de Wommersom, chasseur. Focs, tendes, cavalls: tot el que vegeu.',
      back: ['Focs a la vora del riu, cavalleria cap a Landen… Ho sospitava. El general ho sabrà abans de sopar. Teniu, aquesta ullera us farà més servei a vosaltres que a mi.'],
      rw: { sous: 4, mor: 4, it: { spyglass: 1 } }, rum: 'Al camp de la divisió Le Veneur un capità busca qui pugi al molí de Wommersom a mirar.' },
    { id: 'q_ferit', kind: 'find', mil: true, reg: 'Flandes marítim', t: 'El company dels masos', post: 'c1n5', after: 'c1n4',
      g: { at: 'post@c1n5', role: 'soldier', uni: 'of', n: 'Comandant Labassée', r: 'cap del 9e' },
      x: { at: 'barn@w5:masos', role: 'soldier', uni: 'fr', n: 'Jean Pochet' },
      ask: ['Chasseur. Al pantà ens vam deixar en Jean Pochet, amb una bala a la cuixa. Una pagesa dels masos del sud se\'l va endur a casa seva.', 'Aneu-lo a buscar. Aquí el cirurgià el curarà; allà, si tornen els hannoverians, el faran presoner. Ho faria jo, però amb aquesta espatlla no aixeco ni la ploma.'],
      acc: '«L\'anem a buscar, comandant.»',
      steps: [{ k: 'find', a: 'x', d: 'Anar als masos del sud i recollir en Jean Pochet.' },
        { k: 'talk', a: 'g', d: 'Tornar-lo al comandant Labassée.' }],
      found: ['Aquí el tenim: en Pochet, pàl·lid però viu, amb la cuixa embenada amb un llençol. La pagesa ens dona pa per al camí i no vol res. Dos homes el porten a collibè.'],
      rem: 'Als masos del sud, chasseur. En Pochet, de la tercera escamota.',
      back: ['Pochet! Viu i amb les dues cames. Al cirurgià, i d\'aquí a un mes, a la línia. Gràcies, chasseurs.'],
      rw: { mor: 8 }, rum: 'El comandant del 9e busca qui vagi a buscar un ferit que es va quedar als masos del sud d\'Hondschoote.' }
  ];
  const Q = {}; for (const q of QDEF) Q[q.id] = q;

  // ---------- the state ----------
  const ST_ = () => { const W = WD().state(); if (!W.quests) W.quests = {}; return W.quests; };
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
  const viewNear = id => { const p = placeOf(id), V = WD().things().views; if (!p) return null; let best = null; for (const v of V) { const d = Math.hypot(v.x - p.x, v.y - p.y); if (!best || d < best.d) best = { v, d }; } return best && best.v; };

  // ---------- the figures ----------
  // an actor: { q, key ('g' | 'r' | 'x'), def, x, y, h, h0, uni, f, sc, role, name, rl, on, vis, obj }. A person who
  // stands for two errands (the brothers of Thuin and Charleroi: { same: 'q_carta.r' }) is one figure; parts(A) lists
  // every errand and role he has.
  let ACT = [];
  const refOf = (q, key) => (q[key] && q[key].same) || q.id + '.' + key;
  function actorDef(q, key) { const a = q[key]; if (a && a.same) { const [qi, k] = a.same.split('.'); return Q[qi][k]; } return a; }
  function build() {
    ACT = []; USED = [];
    for (const q of QDEF) for (const key of ['g', 'r', 'x']) {
      const a = q[key]; if (!a || a.same) continue;
      const pos = locate(a.at, hashS(q.id + '.' + key) % 997); if (!pos) continue;
      USED.push(pos);
      ACT.push({ q, key, rid: q.id + '.' + key, def: a, x: pos[0], y: pos[1], h: pos[2] || 0, h0: pos[2] || 0, uni: a.uni || 'cvl', f: !!a.f, sc: a.sc, role: a.role || 'walker', name: a.n, rl: a.r || '', obj: !!a.obj, on: false, vis: false });
    }
  }
  const actor = (q, key) => { const r = refOf(q, key); return ACT.find(A => A.rid === r) || null; };
  function parts(A) { const L = []; for (const q of QDEF) for (const key of ['g', 'r', 'x']) if (q[key] && refOf(q, key) === A.rid) L.push({ q, key }); return L; }
  // the step an errand is at (the have and view steps count as done while their condition holds)
  function stepAt(q) {
    const r = rec(q.id); if (!r || !r.s) return -1; if (r.s === 'done') return q.steps.length;
    let i = r.i || 0;
    while (i < q.steps.length) { const s = q.steps[i]; if (s.k === 'have' && IT() && IT().count(s.it) >= s.n) i++; else if (s.k === 'view' && viewDone(s)) i++; else break; }
    return i;
  }
  const viewDone = s => { const v = viewNear(s.near); return !!(v && WD().state().views[v.id]); };
  const curStep = q => q.steps[stepAt(q)] || null;
  const hourOk = A => { const h = hour(); return A.role === 'soldier' || (h >= 6 && h < 21.5); };
  // who is out in the world: a giver while his errand may be offered, is under way or is done (he stays a person of his
  // town), by day (the officers at all hours); a receiver once his errand is taken; the thing or person to find at its step
  function wanted(A) {
    for (const P of parts(A)) {
      if (P.key === 'x') { const s = curStep(P.q); if (s && s.k === 'find') return true; continue; }
      if (!hourOk(A)) continue;
      if (P.key === 'g' && (taken(P.q.id) || avail(P.q))) return true;
      if (P.key === 'r' && taken(P.q.id)) return true;
    }
    return false;
  }
  // has he something for the company right now (the mark over his head)?
  function wantsTalk(A) {
    for (const P of parts(A)) {
      if (P.key === 'x') return true;
      if (P.key === 'g' && !taken(P.q.id) && avail(P.q)) return true;
      const s = curStep(P.q); if (s && ((s.k === 'talk' && s.a === P.key) || (s.k === 'time' && P.key === 'g'))) return true;
    }
    return false;
  }
  function show(A) { if (A.on || A.obj) return; A.on = true; if (level && level.civils) level.civils.push(A); }
  function hide(A) { if (!A.on) return; A.on = false; const C = level && level.civils; if (C) { const i = C.indexOf(A); if (i >= 0) C.splice(i, 1); } }
  function tick(dt, head) {
    for (const A of ACT) {
      const d = Math.hypot(A.x - head[0], A.y - head[1]), want = d < 250 && wanted(A);
      if (want && !A.on) { A.h = A.h0; show(A); } else if (!want && A.on) hide(A);
      A.vis = want;
      if (A.on) { const to = d < 25 ? Math.atan2(head[1] - A.y, head[0] - A.x) : A.h0; A.h += Math.max(-dt * 2, Math.min(dt * 2, wrapA(to - A.h))); }   // he turns to watch the column
    }
    // the steps done by themselves: a thing in hand, a viewpoint climbed
    for (const q of QDEF) {
      const r = rec(q.id); if (!r || r.s !== 'on') continue;
      const i = stepAt(q), was = r.seen || 0;
      if (i > was) { r.seen = i; save(); if (window.JOURNAL && q.steps[i]) JOURNAL.notify(tr('Pas complert'), tr(q.t), tr(q.steps[i].d)); }
      else if (i < was) { r.seen = i; save(); }
    }
  }

  // ---------- talking ----------
  const who = A => ({ name: A.name, role: A.rl, svg: window.JOURNAL ? JOURNAL.portrait(A.role, A.f, hashS(A.name || 'x')) : '' });
  function rwText(rw) {
    const L = [];
    if (rw.sous) L.push(rw.sous + ' sous');
    if (rw.pa) L.push(rw.pa + ' ' + tr('racions de pa'));
    if (rw.mor) L.push('+' + rw.mor + ' ' + tr('de moral'));
    for (const id in rw.it || {}) { const I = IT() && IT().I[id]; L.push((I ? tr(I.n) : id) + (rw.it[id] > 1 && id !== 'flints' ? ' ×' + rw.it[id] : id === 'flints' ? ' (' + rw.it[id] + ')' : '')); }
    return L.join(', ');
  }
  function accept(id) {
    const q = Q[id]; if (!q || taken(id)) return false;
    const R = ST_(); R[id] = Object.assign(R[id] || {}, { s: 'on', i: 0, seen: 0, known: 1 });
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
    for (const it in (s.a === 'r' || i === q.steps.length - 1) ? q.take || {} : {}) IT() && IT().take(it, q.take[it]);
    rec(q.id).i = i + 1; rec(q.id).seen = i + 1; save();
    if (i + 1 >= q.steps.length) finish(q);
    else window.JOURNAL && JOURNAL.notify(tr('Pas complert'), tr(q.t), tr(q.steps[i + 1].d));
  }
  // one talk with an actor: every errand he has a part in, in order (a giver who is also a receiver: the brothers)
  function talk(A) {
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
            t: () => q.work + ' ' + rwText(q.rw) + '.', go: 'end' };
          nodes['late_' + q.id] = { who: 'p', t: () => { const H = q.hours || [7, 18]; return 'Ara no, que no s\'hi veu. Torneu de dia, entre les ' + H[0] + ' i les ' + (H[1] - first.h) + '.'; }, on: () => { accept(q.id); return null; }, go: 'end' };
        } else nodes[yes] = { who: 'b', on: () => { accept(q.id); return null; }, t: q.mil ? MIL : FAV, go: 'end' };
        ch.push({ t: q.mil ? '«A les vostres ordres. Què passa?»' : '«Us veig preocupat. Què us passa?»', go: start, cls: 'em' });
      } else if (B.key === 'g' && taken(q.id) && !done(q.id) && s && s.k === 'time') {
        const id = 'w_' + q.id;
        nodes[id] = { who: 'b', on: () => { const h = hour(), H = q.hours || [7, 18]; if (h < H[0] || h + s.h > H[1]) return 'late_' + q.id; WD().state().hour += s.h; const S = WD().state().stats; S.fat = Math.min(100, S.fat + (s.fat || 0)); rec(q.id).i = 1; finish(q); return null; }, t: () => q.work + ' ' + rwText(q.rw) + '.', go: 'end' };
        nodes['late_' + q.id] = { who: 'p', t: () => { const H = q.hours || [7, 18]; return 'Ara no, que no s\'hi veu. Torneu de dia, entre les ' + H[0] + ' i les ' + (H[1] - s.h) + '.'; }, go: 'end' };
        ch.push({ t: q.acc, go: id, cls: 'em' });
      } else if (s && s.k === 'talk' && s.a === B.key) {
        const lines = B.key === 'r' ? q.rcv : q.back, idx = i;
        let tail = 'end';
        if (q.next && Q[q.next] && Q[q.next].chain && idx === q.steps.length - 1) {          // the chained errand, asked at once
          const q2 = Q[q.next], s2 = seq(q2.ask, null), last = 'n' + (n - 1);
          nodes[last].ch = [{ t: q2.acc, go: 'y2_' + q2.id, cls: 'em' }, { t: '«Ara no podem: tenim ordres.»', go: 'no', cls: 'dim' }]; delete nodes[last].go;
          nodes['y2_' + q2.id] = { who: 'b', on: () => { accept(q2.id); return null; }, t: FAV, go: 'end' };
          tail = s2;
        }
        if (B.key === 'r' && q.rcvB) tail = seq([q.rcvB], tail, 'b');
        const st = seq(lines, tail);
        nodes[st].on = () => { advance(q, idx); return null; };
        const label = B.key === 'r' ? (q.mil ? '«Portem un bo de requisició.»' : q.give && q.give.letter ? '«Us portem una carta.»' : '«Venim de part vostra.»') : q.kind === 'find' ? '«Ja l\'hem trobat.»' : q.kind === 'scout' ? '«Ja hi hem pujat.»' : q.kind === 'deliver' ? '«Ja està fet.»' : '«Us portem el que demanàveu.»';
        ch.push({ t: label, go: st, cls: 'em' });
      } else if (B.key === 'g' && taken(q.id) && !done(q.id)) {
        nodes['rem_' + q.id] = { who: 'p', t: q.rem, go: 'menu' };
        ch.push({ t: '«Sobre el vostre encàrrec…»', go: 'rem_' + q.id });
      }
    }
    const i0 = hashS(A.name) + W.day;
    const greet = A.role === 'soldier' ? ['Chasseur.', 'Endavant, chasseur.', 'Salut i fraternitat, chasseur.'] : ['Bon dia, soldats.', 'Déu us guardi, soldats.', 'Que no plogui pel camí, soldats.'];
    const thanks = roles.some(B => done(B.q.id)) ? ['Gràcies un altre cop, soldats.', 'Que Déu us ho pagui, soldats. Ja ho ha fet un cop, però que repeteixi.'] : null;
    nodes.hi = { who: 'p', t: thanks ? thanks[i0 % thanks.length] : greet[i0 % greet.length], ch: ch.concat([{ t: '«Adéu.»', go: 'bye', cls: 'dim' }]) };
    nodes.menu = { who: 'p', t: A.role === 'soldier' ? 'Alguna cosa més, chasseur?' : 'Alguna cosa més, soldats?', ch: [{ t: '«Adéu.»', go: 'bye', cls: 'dim' }] };
    nodes.no = { who: 'p', t: A.role === 'soldier' ? 'Entesos. Si canvieu d\'idea, sabeu on trobar-me.' : 'Ho entenc, soldats. Si canvieu d\'idea, ja sabeu on trobar-me.', go: 'end' };
    nodes.bye = { who: 'p', t: A.role === 'soldier' ? 'Endavant.' : 'Anéu amb Déu.', go: 'end' };
    // nothing pending: the greeting closes the talk
    if (!ch.length) { nodes.hi.go = 'end'; delete nodes.hi.ch; }
    DLG.run({ who: { p: who(A), b: DLG.BIBERON }, start: ch.length === 1 && ch[0].go.startsWith('n') ? ch[0].go : 'hi', nodes });
  }
  function found(A) {
    const q = A.q, i = stepAt(q);
    advance(q, i); hide(A); A.vis = false;
    const L = q.found || ['Aquí és.'], nodes = {};
    L.forEach((t, k) => { nodes['f' + k] = { who: 'b', t, go: k === L.length - 1 ? 'f9' : 'f' + (k + 1) }; });
    nodes.f9 = { who: 'b', t: 'Ara, cap a ' + giverPlace(q) + ': la brúixola hi porta.', go: 'end' };
    DLG.run({ who: { b: DLG.BIBERON }, start: 'f0', nodes });
  }

  // ---------- where an errand leads ----------
  const placeName = at => { if (!at) return ''; const [k, a] = at.includes('@') ? at.split('@') : ['town', at]; if (k === 'post') { const m = (window.CAMP_LEVELS && Object.values(CAMP_LEVELS).find(L => L.id === a)) || null; return m ? tr(m.p) : ''; } const p = placeOf(a.split(',')[0]); return p ? tr(p.name) : ''; };
  const giverPlace = q => placeName(actorDef(q, 'g').at);
  function roughOf(A) { const R = rng(hashS(A.q.id) + 5), a = R() * TAU, r = 10 + R() * 12; return [A.x + Math.cos(a) * r, A.y + Math.sin(a) * r]; }
  function targetOf(q) {
    const i = stepAt(q), s = q.steps[i]; if (!s) return null;
    if (s.k === 'talk') { const A = actor(q, s.a); return A ? [A.x, A.y] : null; }
    if (s.k === 'find') { const A = actor(q, 'x'); if (!A) return null; const t = WD().head(); return Math.hypot(A.x - t[0], A.y - t[1]) < 35 ? [A.x, A.y] : roughOf(A); }
    if (s.k === 'view') { const v = viewNear(s.near); return v ? [v.x, v.y] : null; }
    if (s.k === 'have' && s.shop && SH()) { const S = SH().nearestShop(s.shop, WD().head()); return S ? [S.x, S.y] : null; }
    if (s.k === 'time') { const A = actor(q, 'g'); return A ? [A.x, A.y] : null; }
    return null;
  }
  const activeList = () => QDEF.filter(q => rec(q.id) && rec(q.id).s === 'on');
  function trackTarget() {
    const tk = window.JOURNAL ? JOURNAL.tracked() : null;
    if (tk && Q[tk] && !done(tk)) return targetOf(Q[tk]);
    if (tk && tk !== 'order' && !Q[tk]) return null;                       // one of people.js's errands: its own mark
    if (tk === 'order') return null;                                      // the order is followed: its star is already there
    for (const q of activeList()) { const t = targetOf(q); if (t) return t; }
    return null;
  }


  // ---------- the spot provider (world.js): E, the hint, the marks ----------
  const TALK_R = 10;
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
      for (const A of ACT) {
        if (!A.vis) continue;
        const d = Math.hypot(A.x - t[0], A.y - t[1]), r = A.key === 'x' ? (A.obj ? 9 : 11) : TALK_R;
        if (d < r && (!best || d < best.d)) best = { k: A.key === 'x' ? 'qfind' : 'qtalk', x: A.x, y: A.y, d: d + 0.4, a: A };
      }
      return best;
    },
    act(o) { if (o.k === 'qfind') found(o.a); else talk(o.a); },
    hint: o => o.k === 'qfind' ? tr(o.a.obj ? o.a.name : o.a.name) + ': ' + tr('fes <b>Halte</b> i prem <b>E</b>.') : tr(o.a.name) + ', ' + tr(o.a.rl) + ': ' + tr('fes <b>Halte</b> i prem <b>E</b> per parlar.'),
    icons(t) {
      const out = [];
      for (const A of ACT) {
        if (!A.vis) continue; const d = Math.hypot(A.x - t[0], A.y - t[1]);
        if (A.key === 'x') { if (d < 30) out.push([A.x, A.y, A.obj ? 1 : 2.4, A.obj ? 'pickup' : 'errand', tr(A.name)]); }
        else if (d < 45 && wantsTalk(A)) out.push([A.x, A.y, 2.4, 'errand', tr(A.name)]);
      }
      return out;
    },
    clicks(t) { const out = []; for (const A of ACT) if (A.vis && !A.obj && Math.hypot(A.x - t[0], A.y - t[1]) < 60) out.push({ x: A.x, y: A.y, name: tr(A.name), h: 2 }); return out; },
    compass(t) { const q = trackTarget(); return q ? [['p', ico('errand', 16), Math.atan2(q[1] - t[1], q[0] - t[0]), Math.hypot(q[0] - t[0], q[1] - t[1])]] : []; },
    marks() { const q = trackTarget(); return q ? [{ x: q[0], y: q[1], t: '', k: 'q', ico: 'errand', px: 15, rim: true }] : []; },
    map(ic, seenAt) {
      for (const q of activeList()) { const p = targetOf(q); if (p) ic(p[0], p[1], 'errand', '#8a1c1c', 13, '', { name: tr(q.t), d: tr((curStep(q) || {}).d || '') }); }
      for (const q of QDEF) { const r = rec(q.id); if (!r || !r.known || r.s || !avail(q)) continue; const A = actor(q, 'g'); if (A) ic(A.x, A.y, 'errand', '#b07a1a', 11, '', { dim: true, name: tr(q.t), d: tr(q.rum || '') }); }
    },
    legend: () => ico('errand', 16) + ' ' + tr('encàrrecs i serveis')
  });

  // ---------- the diary (journal.js) ----------
  if (window.JOURNAL) for (const q of QDEF) {
    JOURNAL.quest({ id: q.id, title: q.t, region: q.reg, mil: !!q.mil,
      place: () => { const g = giverPlace(q), r = q.r ? placeName(actorDef(q, 'r').at) : ''; return r && r !== g ? g + ' → ' + r : g; },
      giver: () => { const a = actorDef(q, 'g'); return a.n + ', ' + a.r; },
      quote: q.ask[q.ask.length - 1], text: q.rum || q.ask[0],
      steps: q.steps.map(s => s.d), step: () => stepAt(q),
      target: () => targetOf(q), reward: rwText(q.rw || {}) });
  }

  // ---------- for the taverns (shops.js) ----------
  const nearTown = (town, S) => { const p = placeOf(town) || D().places.find(o => o.k === 'town' && (o.name === town || tr(o.name) === town)); return p ? [p.x, p.y] : S ? [S.x, S.y] : WD().head(); };
  const offerable = q => !taken(q.id) && avail(q) && !q.chain && !!actor(q, 'g');
  function rumour(town, S) {
    const c = nearTown(town, S), L = QDEF.filter(q => offerable(q) && !(rec(q.id) || {}).known && q.rum);
    if (!L.length) return null;
    const A = q => actor(q, 'g'), q = L.sort((a, b) => Math.hypot(A(a).x - c[0], A(a).y - c[1]) - Math.hypot(A(b).x - c[0], A(b).y - c[1]))[0], g = A(q);
    reveal(q.id);
    return { id: q.id, t: q.rum, text: q.rum, who: g.name + ', ' + g.rl, town: giverPlace(q), x: g.x, y: g.y, q: q.ask[q.ask.length - 1], title: q.t };
  }
  function board(town, S) {
    const c = nearTown(town, S), A = q => actor(q, 'g');
    const L = QDEF.filter(q => !q.chain && avail(q) && !done(q.id) && A(q)).map(q => ({ q, d: Math.hypot(A(q).x - c[0], A(q).y - c[1]) })).sort((a, b) => a.d - b.d);
    const near = L.filter(o => o.d < 700), pick = (near.length >= 2 ? near : L).slice(0, 3);
    return pick.map(({ q }) => { const g = A(q); if (!taken(q.id)) reveal(q.id); return { id: q.id, t: q.t, d: q.rum, where: g.name + ', ' + g.rl + ' · ' + giverPlace(q), reward: rwText(q.rw || {}), x: g.x, y: g.y, taken: taken(q.id), done: done(q.id) }; });
  }
  function reveal(id) { const R = ST_(); R[id] = Object.assign(R[id] || {}, { known: 1 }); save(); }

  // ---------- hooks ----------
  const H = window.WORLD_HOOKS;
  if (H) {
    const r0 = H.reset; H.reset = function () { r0.apply(this, arguments); ACT.forEach(A => { A.on = false; }); try { build(); } catch (e) { console.warn('quests: ', e); ACT = []; } };
    const t0 = H.tick; H.tick = function (dt, h) { t0.apply(this, arguments); if (WD().inWorld() && !WD().cardOn()) tick(Math.min(dt, 0.1), h); };
  }
  window.QUESTS = {
    defs: Q,
    list: () => QDEF.map(q => ({ id: q.id, title: q.t, kind: q.kind, region: q.reg, mil: !!q.mil, state: done(q.id) ? 'done' : taken(q.id) ? 'on' : avail(q) ? 'open' : 'locked', known: !!(rec(q.id) || {}).known })),
    active: () => activeList().map(q => ({ id: q.id, title: q.t, region: q.reg, step: (curStep(q) || {}).d || '', target: targetOf(q) })),
    rumour, board, reveal,
    accept: id => { const q = Q[id]; if (!q || !offerable(q)) return false; return accept(id); },
    target: id => Q[id] ? targetOf(Q[id]) : null,
    actors: () => ACT, talk: A => talk(A), found: A => found(A)
  };
})();
