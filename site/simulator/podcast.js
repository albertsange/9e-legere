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
    ] },
    'w2-march': { kind: 'march', block: 'w2', title: { en: 'A year of war', ca: 'Un any de guerra' }, segs: [
      ['w2-march-01', 'Well, chasseur. Almost a year since Philippeville. Walk with me; there\'s a lot to tell.',
        'Bé, chasseur. Gairebé un any des de Philippeville. Camina amb mi: hi ha molt per explicar.'],
      ['w2-march-02', 'You remember that day in May. The Austrians surprised us in the woods, and the 9e covered General Gouvion\'s retreat for two whole hours. We lost Lieutenant-Colonel Saint-Sauveur there, and Captain Dupin.',
        'Ja te\'n recordes, d\'aquell dia de maig. Els austríacs ens van sorprendre al bosc, i el 9e va cobrir dues hores senceres la retirada del general Gouvion. Hi vam perdre el lieutenant-colonel Saint-Sauveur, i el capità Dupin.'],
      ['w2-march-03', 'Then came the summer, and the Prussians and the Austrians walked into France. For a few weeks it looked as if nothing could stop them.',
        'Després va venir l\'estiu, i els prussians i els austríacs van entrar a França. Durant unes setmanes semblava que res no els podria aturar.'],
      ['w2-march-04', 'But in September we stopped them, at Valmy. And in November, General Dumouriez beat the Austrians at Jemappes, and the whole army poured into Belgium. Brussels, Liège, Antwerp… For a while we felt like conquerors.',
        'Però al setembre els vam aturar, a Valmy. I al novembre el general Dumouriez va vèncer els austríacs a Jemappes, i tot l\'exèrcit va entrar a Bèlgica. Brussel·les, Lieja, Anvers... Per un temps ens vam sentir conqueridors.'],
      ['w2-march-05', 'This winter, everything changed. The Austrians came back, and we\'ve been falling back ever since.',
        'Aquest hivern tot ha canviat. Els austríacs han tornat, i des d\'aleshores anem reculant.'],
      ['w2-march-06', 'Yesterday we took Tirlemont again. Now the Prince of Coburg is waiting behind the little river they call the Petite Gette, around a village named Neerwinden.',
        'Ahir vam tornar a prendre Tirlemont. Ara el príncep de Coburg espera darrere el riuet que en diuen la Petite Gette, al voltant d\'un poble que es diu Neerwinden.'],
      ['w2-march-07', 'Dumouriez wants his great battle. Tomorrow. So keep your eyes open on the way to camp. There\'s a mill on the hill, a church at Wommersom and a cross by the road; at each of them I owe you a story.',
        'Dumouriez vol la seva gran batalla. Demà. Així que obre bé els ulls de camí al camp. Hi ha un molí dalt del turó, una església a Wommersom i una creu al camí: a cada lloc et dec una història.']
    ] },
    'w2-valmy': { kind: 'found', poi: 'w2:valmy', title: { en: 'Valmy and the Republic', ca: 'Valmy i la República' }, segs: [
      ['w2-valmy-01', 'A mill on a hill. It always makes me think of another one: the mill at Valmy.',
        'Un molí dalt d\'un turó. Sempre em fa pensar en un altre: el molí de Valmy.'],
      ['w2-valmy-02', 'Last September the Duke of Brunswick\'s Prussians came into France from the east. They took Longwy, then Verdun, and the road to Paris looked wide open.',
        'El setembre passat els prussians del duc de Brunswick van entrar a França per l\'est. Van prendre Longwy, després Verdun, i el camí de París semblava ben obert.'],
      ['w2-valmy-03', 'On the twentieth of September, on the hill of the mill at Valmy, the armies of Dumouriez and Kellermann were waiting for them. There was a great cannonade… and the Prussians didn\'t dare to attack.',
        'El vint de setembre, al turó del molí de Valmy, els esperaven els exèrcits de Dumouriez i de Kellermann. Hi va haver un gran canoneig... i els prussians no van gosar atacar.'],
      ['w2-valmy-04', 'The very next day, in Paris, the Convention abolished the monarchy. A few days later the Prussians were going home.',
        'L\'endemà mateix, a París, la Convenció va abolir la monarquia. Pocs dies després els prussians se\'n tornaven a casa.'],
      ['w2-valmy-05', 'And the Republic had its first victory. Not much of a battle, if you ask the gunners. But it was enough.',
        'I la República tenia la seva primera victòria. No gaire batalla, si ho preguntes als artillers. Però en va tenir prou.']
    ] },
    'w2-rei': { kind: 'found', poi: 'w2:rei', title: { en: 'The death of the King', ca: 'La mort del rei' }, segs: [
      ['w2-rei-01', 'The church at Wommersom. Let\'s lower our voices a little. I have to tell you what happened to the King.',
        'L\'església de Wommersom. Abaixem una mica la veu. T\'he d\'explicar què li va passar al rei.'],
      ['w2-rei-02', 'King Louis the Sixteenth was tried by the Convention, for treason against the nation. On the twenty-first of January they guillotined him in Paris, in the Place de la Révolution.',
        'El rei Lluís XVI va ser jutjat per la Convenció per traïció a la nació. El vint-i-u de gener el van guillotinar a París, a la plaça de la Revolució.'],
      ['w2-rei-03', 'Every king in Europe has turned against us since. On the first of February the Convention declared war on England and Holland, and in March on Spain as well.',
        'Des d\'aleshores tots els reis d\'Europa s\'han girat contra nosaltres. L\'u de febrer la Convenció va declarar la guerra a Anglaterra i a Holanda, i al març també a Espanya.'],
      ['w2-rei-04', 'So now the Republic is fighting half of Europe. That\'s why they need so many men: in February the Convention asked for three hundred thousand more.',
        'Així que ara la República lluita contra mitja Europa. Per això calen tants homes: al febrer la Convenció en va demanar tres-cents mil més.'],
      ['w2-rei-05', 'Three hundred thousand. I hope somebody remembers to send them boots.',
        'Tres-cents mil. Espero que algú es recordi d\'enviar-los sabates.']
    ] },
    'w2-coburg': { kind: 'found', poi: 'w2:coburg', title: { en: 'Coburg comes back', ca: 'Coburg torna' }, segs: [
      ['w2-coburg-01', 'Here\'s the cross by the road. I promised to tell you why the army is falling back again.',
        'Aquí tens la creu del camí. Et vaig prometre que t\'explicaria per què l\'exèrcit torna a recular.'],
      ['w2-coburg-02', 'In February Dumouriez marched into Holland, and meanwhile our people were besieging Maastricht.',
        'Al febrer Dumouriez va entrar a Holanda, i mentrestant els nostres assetjaven Maastricht.'],
      ['w2-coburg-03', 'But on the first of March the Prince of Coburg\'s Austrians crossed the Roer and surprised us at Aldenhoven. We had to lift the siege of Maastricht and give up Liège.',
        'Però l\'u de març els austríacs del príncep de Coburg van passar el Roer i ens van sorprendre a Aldenhoven. Vam haver d\'aixecar el setge de Maastricht i deixar Lieja.'],
      ['w2-coburg-04', 'Dumouriez came back from Holland to put the army together again. Yesterday we retook Tirlemont.',
        'Dumouriez va tornar d\'Holanda per refer l\'exèrcit. Ahir vam recuperar Tirlemont.'],
      ['w2-coburg-05', 'Now Coburg is behind the Petite Gette, at Neerwinden, and Dumouriez wants the great battle. Tomorrow, chasseur. Sleep if you can.',
        'Ara Coburg és darrere la Petite Gette, a Neerwinden, i Dumouriez vol la gran batalla. Demà, chasseur. Dorm, si pots.']
    ] },
    'w3-march': { kind: 'march', block: 'w3', title: { en: 'The rearguard', ca: 'La rereguarda' }, segs: [
      ['w3-march-01', 'Neerwinden, chasseur. We did our part. Let me tell you how it went, while we walk.',
        'Neerwinden, chasseur. Nosaltres vam fer la nostra part. Deixa\'m explicar-te com va anar, mentre caminem.'],
      ['w3-march-02', 'The 9e took the mound at Middelwinden, by the flank. Two hundred and fifty Austrians fell there, and we kept a good many of their horses.',
        'El 9e va prendre el túmul de Middelwinden pel flanc. Hi van caure dos-cents cinquanta austríacs, i ens vam quedar un bon grapat dels seus cavalls.'],
      ['w3-march-03', 'But on the other wing, General Miranda\'s, our people gave way. In the evening the Austrians took back Overwinden… and Dumouriez lost the battle.',
        'Però a l\'altra ala, la del general Miranda, els nostres van cedir. Al vespre els austríacs van recuperar Overwinden... i Dumouriez va perdre la batalla.'],
      ['w3-march-04', 'Since then the army has been falling back. Yesterday it turned to face them before Louvain, and today the retreat goes on.',
        'Des d\'aleshores l\'exèrcit recula. Ahir va fer cara davant de Lovaina, i avui continua la retirada.'],
      ['w3-march-05', 'And we have the tail. The rearguard. The last ones on the road, between the army and the enemy.',
        'I nosaltres en guardem la cua. La rereguarda. Els últims del camí, entre l\'exèrcit i l\'enemic.'],
      ['w3-march-06', 'It\'s not a glorious job. Nobody writes songs about the rearguard. But an army that retreats without one isn\'t retreating any more. It\'s running.',
        'No és una feina gloriosa. Ningú no fa cançons de la rereguarda. Però un exèrcit que recula sense rereguarda ja no recula: fuig.'],
      ['w3-march-07', 'So we march in order, we look behind us, and we don\'t hurry. There\'s a church at Boutersem, the windmills on the hill and a cross on the Louvain road; I\'ll tell you more at each.',
        'Així que marxem en ordre, mirem enrere i no correm. Hi ha l\'església de Boutersem, els molins dalt del turó i una creu al camí de Lovaina: a cada lloc t\'explicaré més coses.']
    ] },
    'w3-voluntaris': { kind: 'found', poi: 'w3:voluntaris', title: { en: 'The volunteers go home', ca: 'Els voluntaris se\'n van' }, segs: [
      ['w3-voluntaris-01', 'The church at Boutersem. Here\'s why the army is emptying.',
        'L\'església de Boutersem. Aquí tens per què l\'exèrcit es buida.'],
      ['w3-voluntaris-02', 'The army has two halves. The old battalions, like ours, and the battalions of national volunteers who signed up in ninety-one and ninety-two.',
        'L\'exèrcit té dues meitats. Els batallons vells, com el nostre, i els batallons de voluntaris nacionals que es van allistar el noranta-u i el noranta-dos.'],
      ['w3-voluntaris-03', 'Many of the volunteers enlisted for a single campaign. Now they say their time is up, and they go home. And after a defeat, even more of them remember they have a farm to look after.',
        'Molts voluntaris es van allistar per una sola campanya. Ara diuen que el seu temps s\'ha acabat, i se\'n tornen a casa. I després d\'una derrota, encara n\'hi ha més que recorden que tenen una masia per cuidar.'],
      ['w3-voluntaris-04', 'A battalion that empties can\'t hold a line. That\'s why the rearguard is made of the old battalions.',
        'Un batalló que es buida no pot aguantar una línia. Per això la rereguarda la fan els batallons vells.'],
      ['w3-voluntaris-05', 'We don\'t move unless we\'re ordered to. Remember that, chasseur. It\'s the whole of our trade.',
        'Nosaltres no ens movem si no ens ho manen. Recorda-ho, chasseur. És tot el nostre ofici.']
    ] },
    'w3-cavalleria': { kind: 'found', poi: 'w3:cavalleria', title: { en: 'The cavalry behind us', ca: 'La cavalleria que ens segueix' }, segs: [
      ['w3-cavalleria-01', 'From the hill of the windmills you can see the whole plain we\'re leaving behind. Look at it.',
        'Des del turó dels molins es veu tota la plana que deixem enrere. Mira-la.'],
      ['w3-cavalleria-02', 'That\'s where they\'ll come from: the Austrian hussars and chevau-légers. Light cavalry. Fast, and they fall on anyone who lags behind.',
        'Per allà vindran: els hússars i els chevau-légers austríacs. Cavalleria lleugera. Ràpida, i cau sobre qui es queda enrere.'],
      ['w3-cavalleria-03', 'A column on the road can\'t fire. Only the first files can even see the enemy. If the cavalry catches us like that, they\'ll cut us to pieces.',
        'Una columna pel camí no pot fer foc. Només les primeres files veuen l\'enemic. Si la cavalleria ens hi agafa, ens trinxa.'],
      ['w3-cavalleria-04', 'That\'s why the rearguard always marches in order, and ready. At a single word we form a line, and we meet the horses with fire and the bayonet.',
        'Per això la rereguarda marxa sempre en ordre i a punt. A una sola veu formem en línia, i rebem els cavalls amb foc i baioneta.'],
      ['w3-cavalleria-05', 'A horse won\'t run onto a wall of bayonets, chasseur. It\'s cleverer than its rider.',
        'Un cavall no es llança contra un mur de baionetes, chasseur. És més llest que el seu genet.']
    ] },
    'w3-lovaina': { kind: 'found', poi: 'w3:lovaina', title: { en: 'Towards Louvain', ca: 'Cap a Lovaina' }, segs: [
      ['w3-lovaina-01', 'Here\'s the cross on the Louvain road. Let me tell you where we\'re going.',
        'Aquí tens la creu del camí de Lovaina. Deixa\'m explicar-te on anem.'],
      ['w3-lovaina-02', 'Louvain is close now. A town of students, with a very old university. The army has to cross the river Dyle there.',
        'Lovaina ja és a prop. Una vila d\'estudiants, amb una universitat molt antiga. L\'exèrcit hi ha de passar el riu Dijle.'],
      ['w3-lovaina-03', 'And there\'s a rumour going round. They say Dumouriez is talking to the Austrians. That he wants a truce, to get out of Belgium without another battle.',
        'I corre un rumor. Diuen que Dumouriez parla amb els austríacs. Que vol una treva, per sortir de Bèlgica sense cap més batalla.'],
      ['w3-lovaina-04', 'Generals talk. Rearguards wait. Meanwhile we hold.',
        'Els generals parlen. Les rereguardes esperen. Mentrestant, aguantem.'],
      ['w3-lovaina-05', 'We\'ll camp here tonight. And if the Austrian cavalry comes, we\'ll be ready for it.',
        'Aquesta nit acamparem aquí. I si la cavalleria austríaca ve, la rebrem.']
    ] },
    'w4-march': { kind: 'march', block: 'w4', title: { en: 'Treason, and the north', ca: 'La traïció, i el nord' }, segs: [
      ['w4-march-01', 'A lot has happened since Louvain, chasseur. Some of it I\'d rather forget. Walk with me.',
        'Han passat moltes coses des de Lovaina, chasseur. Algunes m\'estimaria oblidar-les. Camina amb mi.'],
      ['w4-march-02', 'That twenty-second of March, near Louvain, the 9e had fifty-five men killed or wounded. Then the army left Belgium.',
        'Aquell vint-i-dos de març, prop de Lovaina, el 9e va tenir cinquanta-cinc baixes. Després l\'exèrcit va sortir de Bèlgica.'],
      ['w4-march-03', 'And Dumouriez turned against the Republic. On the fifth of April he went over to the Austrians. And our own commander, Segond, went with him.',
        'I Dumouriez es va girar contra la República. El cinc d\'abril es va passar als austríacs. I el nostre propi cap, Segond, se\'n va anar amb ell.'],
      ['w4-march-04', 'Before he left, Segond tried to take the army\'s treasure with him. Two million in coin, that our battalion was guarding at Fresnes.',
        'Abans de marxar, Segond va intentar endur-se el tresor de l\'exèrcit. Dos milions en monedes, que el nostre batalló guardava a Fresnes.'],
      ['w4-march-05', 'But the grenadiers of the forty-seventh got there first, and put it somewhere safe. I\'d have paid to see his face.',
        'Però els granaders del 47e hi van arribar primer i el van posar a recer. Hauria pagat per veure-li la cara.'],
      ['w4-march-06', 'The battalion stayed with the Republic. Every man of it. And this summer we marched all the way up here, to Flanders by the sea.',
        'El batalló es va quedar amb la República. Fins a l\'últim home. I aquest estiu hem marxat fins aquí dalt, a Flandes, vora el mar.'],
      ['w4-march-07', 'Smell that? Salt and marsh. On the way to camp there\'s the church at Rexpoëde, the road north to Oost-Cappel, and a mill. I\'ll tell you what we\'re doing here at each.',
        'Ho sents? Sal i aiguamoll. De camí al camp hi ha l\'església de Rexpoëde, el camí del nord cap a Oost-Cappel i un molí. A cada lloc t\'explicaré què hi fem, aquí.']
    ] },
    'w4-llevada': { kind: 'found', poi: 'w4:llevada', title: { en: 'The levée en masse', ca: 'La llevada en massa' }, segs: [
      ['w4-llevada-01', 'The church at Rexpoëde. Here\'s why there are suddenly so many of us.',
        'L\'església de Rexpoëde. Aquí tens per què de cop som tants.'],
      ['w4-llevada-02', 'The Republic has enemies on every frontier, and inside it there are revolts, like the one in the Vendée. The soldiers don\'t come fast enough.',
        'La República té enemics a totes les fronteres, i a dins hi ha revoltes, com la de la Vendée. Els soldats no arriben prou de pressa.'],
      ['w4-llevada-03', 'So on the twenty-third of August the Convention decreed the levée en masse. Until the enemies are driven out, every Frenchman is in the service of the armies.',
        'Així que el vint-i-tres d\'agost la Convenció va decretar la llevada en massa. Fins que els enemics siguin fora, tots els francesos queden al servei dels exèrcits.'],
      ['w4-llevada-04', 'The young unmarried men go to the front, and everyone else works for them. Even the old men are to sit in the squares and preach courage, they say.',
        'Els joves solters van al front, i la resta treballa per a ells. Fins i tot els vells, diuen, s\'han d\'asseure a les places a predicar coratge.'],
      ['w4-llevada-05', 'Soon we\'ll have more men than ever. But somebody will have to teach them the trade. And I think that somebody is us.',
        'Aviat tindrem més homes que mai. Però algú els haurà d\'ensenyar l\'ofici. I em sembla que aquest algú som nosaltres.']
    ] },
    'w4-dunkerque': { kind: 'found', poi: 'w4:dunkerque', title: { en: 'The siege of Dunkirk', ca: 'El setge de Dunkerque' }, segs: [
      ['w4-dunkerque-01', 'Oost-Cappel. From here the road goes north, towards the sea, and towards Dunkirk.',
        'Oost-Cappel. D\'aquí el camí va cap al nord, cap al mar, i cap a Dunkerque.'],
      ['w4-dunkerque-02', 'The Duke of York, the King of England\'s son, has been besieging Dunkirk since the end of August, with the English and the Hanoverians.',
        'El duc de York, fill del rei d\'Anglaterra, assetja Dunkerque des de finals d\'agost, amb els anglesos i els hannoverians.'],
      ['w4-dunkerque-03', 'If he takes it, the English will have a port on this side of the sea. That can\'t happen.',
        'Si la pren, els anglesos tindran un port a aquest costat del mar. Això no pot passar.'],
      ['w4-dunkerque-04', 'To cover the siege, Marshal Freytag guards the south with the Hanoverians, around Hondschoote.',
        'Per cobrir el setge, el mariscal Freytag guarda el sud amb els hannoverians, al voltant d\'Hondschoote.'],
      ['w4-dunkerque-05', 'And between York and Freytag lie the Moëres, a marsh that\'s been flooded. So each of their armies is alone on its own side of the water. Remember that. It matters.',
        'I entre York i Freytag hi ha els Moëres, un pantà que s\'ha inundat. Així que cada exèrcit queda sol a la seva banda de l\'aigua. Recorda-ho. És important.']
    ] },
    'w4-houchard': { kind: 'found', poi: 'w4:houchard', title: { en: 'Houchard comes to Dunkirk', ca: 'Houchard ve a Dunkerque' }, segs: [
      ['w4-houchard-01', 'That mill. Let me tell you what we\'ve done these last two days.',
        'Aquell molí. Deixa\'m explicar-te què hem fet aquests dos últims dies.'],
      ['w4-houchard-02', 'General Houchard commands the Army of the North now, and he\'s gathered everything he could to save Dunkirk.',
        'El general Houchard comanda ara l\'Exèrcit del Nord, i ha reunit tot el que ha pogut per salvar Dunkerque.'],
      ['w4-houchard-03', 'On the sixth of September we fought at Poperinghe, and crossed the Yser at Oost-Cappel. That night, at Rexpoëde, Marshal Freytag himself was wounded and taken. Though his men got him back again.',
        'El sis de setembre vam lluitar a Poperinghe, i vam passar l\'Yser per Oost-Cappel. Aquella nit, a Rexpoëde, el mateix mariscal Freytag va caure ferit i pres. Encara que els seus el van recuperar.'],
      ['w4-houchard-04', 'Yesterday we attacked Hondschoote, and we couldn\'t take it.',
        'Ahir vam atacar Hondschoote, i no la vam poder prendre.'],
      ['w4-houchard-05', 'Tomorrow we go again. But this time, chasseur, from where they don\'t expect us.',
        'Demà hi tornem. Però aquesta vegada, chasseur, per on no ens esperen.']
    ] },
    'w5-march': { kind: 'march', block: 'w5', title: { en: 'Through the marsh', ca: 'A través del pantà' }, segs: [
      ['w5-march-01', 'We did it, chasseur. You\'re still wet to the knees, I see. So am I. It was worth it.',
        'Ho hem fet, chasseur. Encara vas mullat fins als genolls, ja ho veig. Jo també. Ha valgut la pena.'],
      ['w5-march-02', 'While the division attacked Hondschoote from the front, the 9e went through the marsh, and fell on the left flank of the Hanoverians.',
        'Mentre la divisió atacava Hondschoote de front, el 9e ha passat pel pantà i ha caigut sobre el flanc esquerre dels hannoverians.'],
      ['w5-march-03', 'Nobody expected us there. Who would? Only a fool or a chasseur walks through a marsh.',
        'Ningú no ens esperava per allà. Qui ens hi hauria esperat? Només un boig o un chasseur travessa un pantà.'],
      ['w5-march-04', 'We cleared their pickets with the bayonet, without firing a shot. And now their guns have to look two ways at once.',
        'Hem netejat els seus piquets amb la baioneta, sense disparar ni un tret. I ara els seus canons han de mirar a dues bandes alhora.'],
      ['w5-march-05', 'Now we join the division in front of the town. This morning was the easy part. This afternoon will be the real thing.',
        'Ara anem a reunir-nos amb la divisió davant de la vila. Aquest matí ha estat la part fàcil. Aquesta tarda serà la de veritat.'],
      ['w5-march-06', 'There\'s a mill by the canal, the church at Killem, and a cross outside Hondschoote. Before we get there, I want you to know what we\'re walking into.',
        'Hi ha un molí vora el canal, l\'església de Killem i una creu a fora d\'Hondschoote. Abans d\'arribar-hi, vull que sàpigues on ens fiquem.']
    ] },
    'w5-hannover': { kind: 'found', poi: 'w5:hannover', title: { en: 'Who the Hanoverians are', ca: 'Qui són els hannoverians' }, segs: [
      ['w5-hannover-01', 'From the mill by the canal you can see their lines. So, who are they?',
        'Des del molí del canal es veuen les seves línies. Doncs bé, qui són?'],
      ['w5-hannover-02', 'Hanover is an electorate in Germany. Its Elector is George the Third, who also happens to be King of England. That\'s why his soldiers fight beside the English.',
        'Hannover és un electorat d\'Alemanya. El seu elector és Jordi III, que resulta que també és rei d\'Anglaterra. Per això els seus soldats lluiten amb els anglesos.'],
      ['w5-hannover-03', 'They\'re professional soldiers, well drilled, and they wear red like the English. Since Freytag was wounded, General Wallmoden commands them.',
        'Són soldats de professió, ben ensinistrats, i van de vermell com els anglesos. Des que Freytag va caure ferit, els comanda el general Wallmoden.'],
      ['w5-hannover-04', 'They\'re good. But they\'re too few for so long a line. They\'ve had to spread themselves out through the villages and the marshes.',
        'Són bons. Però són pocs per a una línia tan llarga. Han hagut d\'escampar-se pels pobles i pels pantans.'],
      ['w5-hannover-05', 'And a line that\'s spread thin is weak at the ends. That\'s where we came in this morning.',
        'I una línia escampada és feble a les puntes. Per allà hem entrat aquest matí.']
    ] },
    'w5-estacada': { kind: 'found', poi: 'w5:estacada', title: { en: 'The stockade at Hondschoote', ca: 'L\'estacada d\'Hondschoote' }, segs: [
      ['w5-estacada-01', 'The church at Killem. Let me tell you what\'s waiting for us in the town.',
        'L\'església de Killem. Deixa\'m explicar-te què ens espera a la vila.'],
      ['w5-estacada-02', 'Hondschoote is a rich town of weavers, with a town hall and a tall bell tower. The Hanoverians have closed it with a stockade and trenches, and they have guns on both flanks.',
        'Hondschoote és una vila rica de teixidors, amb un ajuntament i un campanar alt. Els hannoverians l\'han tancada amb una estacada i trinxeres, i tenen canons als dos flancs.'],
      ['w5-estacada-03', 'Whoever attacks from the front takes fire from three sides. That\'s why the columns have to run at it without stopping. Stop, and you\'re dead.',
        'Qui ataca de front rep foc de tres bandes. Per això les columnes hi han de córrer sense aturar-se. Si t\'atures, ets mort.'],
      ['w5-estacada-04', 'We chasseurs go in front, spread out, firing at the gunners.',
        'Nosaltres, els chasseurs, anirem davant, escampats, tirant als artillers.'],
      ['w5-estacada-05', 'When the guns go quiet, the column goes in. So aim at the gunners, chasseur. Only the gunners.',
        'Quan els canons callin, la columna entrarà. Així que apunta als artillers, chasseur. Només als artillers.']
    ] },
    'w5-mar': { kind: 'found', poi: 'w5:mar', title: { en: 'Cutting the road to the sea', ca: 'Tallar el camí del mar' }, segs: [
      ['w5-mar-01', 'The cross of Hondschoote. Here\'s why everything depends on this one town.',
        'La creu d\'Hondschoote. Aquí tens per què tot depèn d\'aquesta vila.'],
      ['w5-mar-02', 'York is in front of Dunkirk, with the sea at his back. The road that joins him to Belgium runs through Furnes, north of Hondschoote.',
        'York és davant de Dunkerque, amb el mar a l\'esquena. El camí que l\'uneix amb Bèlgica passa per Furnes, al nord d\'Hondschoote.'],
      ['w5-mar-03', 'If Hondschoote falls, we can reach Furnes, and shut him in between the sea, the marshes and us.',
        'Si Hondschoote cau, podem arribar a Furnes i tancar-lo entre el mar, els pantans i nosaltres.'],
      ['w5-mar-04', 'He\'d have to leave his siege guns and run. That\'s why Houchard brought us here.',
        'Hauria de deixar els canons del setge i fugir. Per això Houchard ens ha fet venir aquí.'],
      ['w5-mar-05', 'One victory at Hondschoote saves Dunkirk. So today, chasseur, we win.',
        'Una victòria a Hondschoote salva Dunkerque. Així que avui, chasseur, guanyem.']
    ] },
    'w6-march': { kind: 'march', block: 'w6', title: { en: 'After Hondschoote', ca: 'Després d\'Hondschoote' }, segs: [
      ['w6-march-01', 'Hondschoote has fallen, chasseur. Say it slowly. It\'s a pleasure to say.',
        'Hondschoote ha caigut, chasseur. Digues-ho a poc a poc. Fa goig de dir.'],
      ['w6-march-02', 'The columns went in over the stockade, and the Hanoverians fell back towards Furnes.',
        'Les columnes van entrar per l\'estacada, i els hannoverians es van retirar cap a Furnes.'],
      ['w6-march-03', 'That same night the Duke of York lifted the siege of Dunkirk. He left in such a hurry that he left his big siege guns behind him.',
        'Aquella mateixa nit el duc de York va aixecar el setge de Dunkerque. Va marxar tan de pressa que s\'hi va deixar els canons grossos del setge.'],
      ['w6-march-04', 'It\'s the first great victory of this year. You were there. Remember that, when you\'re old and nobody believes you.',
        'És la primera gran victòria d\'aquest any. Tu hi eres. Recorda-ho, quan siguis vell i ningú no et cregui.'],
      ['w6-march-05', 'But the war doesn\'t stop for one victory. It\'s moved east now, to the river Lys. Comines, Wervicq, Menin…',
        'Però la guerra no s\'atura per una victòria. Ara s\'ha mogut cap a l\'est, al riu Lys. Comines, Wervicq, Menin...'],
      ['w6-march-06', 'On the way there\'s the church at Linselles, the village of Bousbecque, and a mill above the valley. I\'ll tell you who\'s waiting for us.',
        'Pel camí hi ha l\'església de Linselles, el poble de Bousbecque i un molí sobre la vall. T\'explicaré qui ens espera.']
    ] },
    'w6-houchard': { kind: 'found', poi: 'w6:houchard', title: { en: 'The general who did not pursue', ca: 'El general que no va perseguir' }, segs: [
      ['w6-houchard-01', 'The church at Linselles. Here\'s why they\'re not happy in Paris, even after a victory.',
        'L\'església de Linselles. Aquí tens per què a París no estan contents, ni després d\'una victòria.'],
      ['w6-houchard-02', 'After Hondschoote, General Houchard didn\'t pursue the English. He thought the army was too tired, too disordered.',
        'Després d\'Hondschoote, el general Houchard no va perseguir els anglesos. Va pensar que l\'exèrcit estava massa cansat i desordenat.'],
      ['w6-houchard-03', 'In Paris they don\'t understand that. The Committee of Public Safety wants complete victories, and it has representatives in every army, watching the generals.',
        'A París no ho entenen. El Comitè de Salvació Pública vol victòries completes, i té representants a cada exèrcit que vigilen els generals.'],
      ['w6-houchard-04', 'This summer they already guillotined General Custine.',
        'Aquest estiu ja han guillotinat el general Custine.'],
      ['w6-houchard-05', 'A general who hesitates is gambling with his head now, chasseur. I\'m glad I\'m only a chasseur.',
        'Un general que dubta s\'hi juga el cap, ara, chasseur. M\'alegro de ser només un chasseur.']
    ] },
    'w6-holandesos': { kind: 'found', poi: 'w6:holandesos', title: { en: 'The Prince of Orange\'s Dutch', ca: 'Els holandesos del príncep d\'Orange' }, segs: [
      ['w6-holandesos-01', 'Bousbecque. Let me tell you who\'s in front of us now. Not Austrians this time.',
        'Bousbecque. Deixa\'m explicar-te qui tenim davant ara. Aquesta vegada no són austríacs.'],
      ['w6-holandesos-02', 'Holland is a republic of merchants. It\'s governed by the Stadtholder, William the Fifth of Orange, and his son, the hereditary prince, commands the army facing us.',
        'Holanda és una república de comerciants. La governa l\'estatúder Guillem V d\'Orange, i el seu fill, el príncep hereu, comanda l\'exèrcit que tenim davant.'],
      ['w6-holandesos-03', 'They wear dark blue coats with white lapels. Be careful not to mistake them for our own volunteers, who wear blue too. It\'s happened before.',
        'Porten casaca blava fosca amb solapes blanques. Compte de no confondre\'ls amb els nostres voluntaris, que també van de blau. Ja ha passat.'],
      ['w6-holandesos-04', 'At Wervicq they\'ve made themselves strong in the houses.',
        'A Wervicq s\'han fet forts a les cases.'],
      ['w6-holandesos-05', 'And two Austrian battalions are coming to help them. So we have to take the town before they arrive.',
        'I dos batallons austríacs vénen a ajudar-los. Així que hem de prendre la vila abans que arribin.']
    ] },
    'w6-lys': { kind: 'found', poi: 'w6:lys', title: { en: 'The Lys', ca: 'El Lys' }, segs: [
      ['w6-lys-01', 'From the mill you can see the whole valley of the Lys. Look.',
        'Des del molí es veu tota la vall del Lys. Mira.'],
      ['w6-lys-02', 'Along the river there\'s Comines, Wervicq and Menin, and further down, Courtrai.',
        'Al llarg del riu hi ha Comines, Wervicq i Menin, i més avall, Courtrai.'],
      ['w6-lys-03', 'The Dutch hold this line, to block the road into Belgium. The divisions of Hédouville and Dumesny have to push them across.',
        'Els holandesos guarden aquesta línia per tapar el camí de Bèlgica. Les divisions d\'Hédouville i de Dumesny els han d\'empènyer a l\'altra banda.'],
      ['w6-lys-04', 'If we take the crossings of the Lys, the Dutch will be cut off from the Austrians. And then Menin will fall.',
        'Si prenem els passos del Lys, els holandesos quedaran separats dels austríacs. I llavors Menin caurà.'],
      ['w6-lys-05', 'A pretty river, isn\'t it? Shame about what we\'re going to do to it.',
        'Un riu bonic, oi? Llàstima del que hi farem.']
    ] },
    'w7-march': { kind: 'march', block: 'w7', title: { en: 'South, to Maubeuge', ca: 'Al sud, cap a Maubeuge' }, segs: [
      ['w7-march-01', 'Wervicq was a bloody business, chasseur. Street by street, house by house. You were there; I won\'t tell you what you saw.',
        'Wervicq va ser una feina sagnant, chasseur. Carrer per carrer, casa per casa. Tu hi eres: no t\'explicaré el que vas veure.'],
      ['w7-march-02', 'But it fell. And the Dutch had to give up the line of the Lys.',
        'Però va caure. I els holandesos van haver de deixar la línia del Lys.'],
      ['w7-march-03', 'Two days later, though, one of Hédouville\'s brigades was beaten near Courtrai, and the general lost his command.',
        'Però dos dies després, una brigada d\'Hédouville va ser derrotada prop de Courtrai, i el general va perdre el comandament.'],
      ['w7-march-04', 'Then they sent us south, all the way down here, to the Avesnois. Hedges, orchards, little fields. Very green. We match it.',
        'Després ens van fer baixar cap al sud, fins aquí, a l\'Avesnois. Bardisses, vergers, camps petits. Molt verd. Hi fem joc.'],
      ['w7-march-05', 'The war is being played at Maubeuge now.',
        'Ara la guerra es juga a Maubeuge.'],
      ['w7-march-06', 'There\'s the church at Saint-Aubin, the road west to Maroilles, and a mill on the hill. I\'ll tell you who\'s in charge now, and who came from Paris to watch him.',
        'Hi ha l\'església de Saint-Aubin, el camí de l\'oest cap a Maroilles i un molí dalt del turó. T\'explicaré qui mana ara, i qui ha vingut de París a vigilar-lo.']
    ] },
    'w7-jourdan': { kind: 'found', poi: 'w7:jourdan', title: { en: 'Jourdan, the new general', ca: 'Jourdan, el nou general' }, segs: [
      ['w7-jourdan-01', 'The church at Saint-Aubin. Here\'s who commands the army now.',
        'L\'església de Saint-Aubin. Aquí tens qui mana ara l\'exèrcit.'],
      ['w7-jourdan-02', 'General Houchard has fallen. After Hondschoote they blamed him for not chasing the English, and after the defeat at Menin they arrested him.',
        'El general Houchard ha caigut. Després d\'Hondschoote l\'acusaven de no perseguir els anglesos, i després de la derrota de Menin l\'han arrestat.'],
      ['w7-jourdan-03', 'Now the Army of the North is commanded by Jean-Baptiste Jourdan. Before the Revolution he kept a draper\'s shop in Limoges.',
        'Ara l\'Exèrcit del Nord el comanda Jean-Baptiste Jourdan. Abans de la Revolució tenia una botiga de teles a Llemotges.'],
      ['w7-jourdan-04', 'Jourdan is a careful man. And he knows exactly what happened to Houchard.',
        'Jourdan és un home prudent. I sap ben bé què li ha passat a Houchard.'],
      ['w7-jourdan-05', 'To free Maubeuge he\'s gathered forty-five thousand men, in five divisions. Ours is one of them.',
        'Per alliberar Maubeuge ha reunit quaranta-cinc mil homes, en cinc divisions. La nostra n\'és una.']
    ] },
    'w7-carnot': { kind: 'found', poi: 'w7:carnot', title: { en: 'Carnot', ca: 'Carnot' }, segs: [
      ['w7-carnot-01', 'Maroilles! This is where the cheese comes from. An orange crust, and a smell that could knock down a horse. Delicious, though.',
        'Maroilles! D\'aquí ve el formatge. Crosta taronja, i una pudor que tomba un cavall. Però és boníssim.'],
      ['w7-carnot-02', 'Marching with the army is Lazare Carnot, of the Committee of Public Safety.',
        'Amb l\'exèrcit marxa Lazare Carnot, del Comitè de Salvació Pública.'],
      ['w7-carnot-03', 'He\'s an officer of engineers, and he organises all the armies of the Republic. Every one of them.',
        'És un oficial d\'enginyers, i organitza tots els exèrcits de la República. Tots.'],
      ['w7-carnot-04', 'Carnot didn\'t stay in Paris. He\'s come to see the battle with his own eyes.',
        'Carnot no s\'ha quedat a París. Ha vingut a veure la batalla amb els seus propis ulls.'],
      ['w7-carnot-05', 'And he watches every step Jourdan takes. I wouldn\'t want to be Jourdan this week.',
        'I vigila cada pas que fa Jourdan. No voldria ser Jourdan aquesta setmana.']
    ] },
    'w7-maubeuge': { kind: 'found', poi: 'w7:maubeuge', title: { en: 'Maubeuge besieged', ca: 'Maubeuge, assetjada' }, segs: [
      ['w7-maubeuge-01', 'From the hill of the mill you can just make out where Maubeuge lies. Up there, to the north, behind those hills, on the Sambre.',
        'Des del turó del molí s\'endevina on és Maubeuge. Allà, al nord, darrere d\'aquells turons, al Sambre.'],
      ['w7-maubeuge-02', 'Since the end of September the Prince of Coburg\'s Austrians have had it surrounded. About twenty thousand Frenchmen are shut up inside.',
        'Des de finals de setembre els austríacs del príncep de Coburg la tenen encerclada. A dins hi ha uns vint mil francesos tancats.'],
      ['w7-maubeuge-03', 'If Maubeuge falls, the road to Paris is open.',
        'Si Maubeuge cau, el camí de París queda obert.'],
      ['w7-maubeuge-04', 'General Clerfayt covers the siege from the heights of Dourlers and Wattignies.',
        'El general Clerfayt cobreix el setge des dels turons de Dourlers i de Wattignies.'],
      ['w7-maubeuge-05', 'Tomorrow our division, Balland\'s, attacks Dourlers. Look at the hedges round here, chasseur. They\'ll be the same there.',
        'Demà la nostra divisió, la de Balland, atacarà Dourlers. Mira\'t les bardisses d\'aquí, chasseur. Allà seran iguals.']
    ] },
    'w8-march': { kind: 'march', block: 'w8', title: { en: 'Winter in the Ardennes', ca: 'L\'hivern a les Ardenes' }, segs: [
      ['w8-march-01', 'Let me tell you how Dourlers ended. You saw the beginning; not many saw the end.',
        'Deixa\'m explicar com va acabar Dourlers. Tu en vas veure el començament; pocs en van veure el final.'],
      ['w8-march-02', 'Balland\'s division couldn\'t take the hill. The Austrians held it from behind the hedges.',
        'La divisió Balland no va poder prendre el turó. Els austríacs l\'aguantaven darrere les bardisses.'],
      ['w8-march-03', 'The next day Jourdan and Carnot changed the plan. They attacked Wattignies, on the other flank, and took it.',
        'L\'endemà Jourdan i Carnot van canviar el pla. Van atacar Wattignies, per l\'altre flanc, i el van prendre.'],
      ['w8-march-04', 'And Coburg lifted the siege of Maubeuge. So in the end, we won.',
        'I Coburg va aixecar el setge de Maubeuge. Així que, al final, vam guanyar.'],
      ['w8-march-05', 'Then the army went into winter quarters. And we\'ve spent the winter here, in the Ardennes, among the woods and the snow.',
        'Després l\'exèrcit va anar als quarters d\'hivern. I hem passat l\'hivern aquí, a les Ardenes, entre boscos i neu.'],
      ['w8-march-06', 'It\'s March now, and things are about to change for us. There\'s the church at Corbion, the ford at Poupehan, and the castle at Bouillon. At each, I\'ll tell you a little of what\'s coming.',
        'Ara és març, i les coses estan a punt de canviar per a nosaltres. Hi ha l\'església de Corbion, el gual de Poupehan i el castell de Bouillon. A cada lloc t\'explicaré una mica del que ve.']
    ] },
    'w8-barrois': { kind: 'found', poi: 'w8:barrois', title: { en: 'The officers we choose', ca: 'Els oficials que escollim' }, segs: [
      ['w8-barrois-01', 'The church at Corbion. Let me tell you how an officer is made, nowadays.',
        'L\'església de Corbion. Deixa\'m explicar-te com es fa un oficial, ara.'],
      ['w8-barrois-02', 'At Wattignies one of the men who fought best was Pierre Barrois. He\'s nineteen years old, and his men had elected him lieutenant.',
        'A Wattignies un dels que va lluitar millor va ser Pierre Barrois. Té dinou anys, i els seus homes l\'havien escollit tinent.'],
      ['w8-barrois-03', 'In the volunteer battalions, the soldiers vote for their officers. Imagine that, in the old army.',
        'Als batallons de voluntaris, els soldats voten els seus oficials. Imagina\'t això, a l\'exèrcit d\'abans.'],
      ['w8-barrois-04', 'Before, to be an officer you had to be a nobleman. Now it\'s enough to be brave, and to know how to command.',
        'Abans, per ser oficial calia ser noble. Ara n\'hi ha prou de ser valent i saber manar.'],
      ['w8-barrois-05', 'Many of the best officers in this army were sergeants four years ago. Mark that, chasseur. You might be one of them.',
        'Molts dels millors oficials d\'aquest exèrcit eren sergents fa quatre anys. Fixa-t\'hi, chasseur. Podries ser-ne un.']
    ] },
    'w8-amalgama': { kind: 'found', poi: 'w8:amalgama', title: { en: 'The amalgame', ca: 'L\'amalgama' }, segs: [
      ['w8-amalgama-01', 'Poupehan, by the ford. Here\'s what\'s going to happen to us tomorrow.',
        'Poupehan, al costat del gual. Aquí tens què ens passarà demà.'],
      ['w8-amalgama-02', 'The Republic wants a single army. Until now there were the old battalions, the King\'s, and the volunteer battalions, each with its own uniform and its own pay.',
        'La República vol un sol exèrcit. Fins ara hi havia els batallons vells, del rei, i els de voluntaris, cadascun amb el seu uniforme i la seva paga.'],
      ['w8-amalgama-03', 'Now one old battalion and two volunteer battalions are melted together into a half-brigade. The old ones bring the trade; the new ones bring the fire.',
        'Ara un batalló vell i dos de voluntaris es fonen en una mitja brigada. Els vells hi posen l\'ofici; els nous, l\'empenta.'],
      ['w8-amalgama-04', 'We\'re light infantry, so we\'ll be a light half-brigade: the ninth demi-brigade légère.',
        'Nosaltres som infanteria lleugera, així que serem una mitja brigada lleugera: la 9e demi-brigade légère.'],
      ['w8-amalgama-05', 'Near Bouillon we meet the other two battalions. New faces, chasseur. Be kind to them. We were new once too.',
        'Prop de Bouillon ens trobarem amb els altres dos batallons. Cares noves, chasseur. Sigues amable amb ells. Nosaltres també vam ser nous.']
    ] },
    'w8-bouillon': { kind: 'found', poi: 'w8:bouillon', title: { en: 'The castle of Bouillon', ca: 'El castell de Bouillon' }, segs: [
      ['w8-bouillon-01', 'Look up there, on the rock. That\'s the castle of Bouillon.',
        'Mira allà dalt, sobre la roca. És el castell de Bouillon.'],
      ['w8-bouillon-02', 'Seven hundred years ago it belonged to Godfrey of Bouillon.',
        'Fa set-cents anys era de Godofreu de Bouillon.'],
      ['w8-bouillon-03', 'In ten ninety-six Godfrey pawned his lands to go on crusade. And in ten ninety-nine he was one of those who took Jerusalem.',
        'El mil noranta-sis Godofreu va empenyorar les seves terres per anar a la croada. I el mil noranta-nou va ser dels que van prendre Jerusalem.'],
      ['w8-bouillon-04', 'Now Bouillon is a little duchy under the protection of France. Not quite so grand.',
        'Ara Bouillon és un ducat petit sota la protecció de França. No tan gran.'],
      ['w8-bouillon-05', 'And here, among its woods, the 9e will stop being a battalion on its own.',
        'I aquí, entre els seus boscos, el 9e deixarà de ser un batalló sol.']
    ] },
    'w9-march': { kind: 'march', block: 'w9', title: { en: 'Back to Philippeville', ca: 'Tornem a Philippeville' }, segs: [
      ['w9-march-01', 'We\'re a half-brigade now, chasseur. The ninth demi-brigade légère. How does it feel?',
        'Ara som una mitja brigada, chasseur. La 9e demi-brigade légère. Com et sents?'],
      ['w9-march-02', 'The representative Gillet gathered us all together. He made us lay our arms on the ground, and embrace our new comrades.',
        'El representant Gillet ens va reunir a tots. Ens va fer deixar les armes a terra i abraçar els nous companys.'],
      ['w9-march-03', 'Then we all swore together: liberty, equality, or death.',
        'Després vam jurar tots plegats: llibertat, igualtat o la mort.'],
      ['w9-march-04', 'Now we\'re three battalions, and three times as many men as before. Three times as many mouths, too. The cantinière is delighted.',
        'Ara som tres batallons, i tres vegades més homes que abans. I tres vegades més boques, també. La cantinera està encantada.'],
      ['w9-march-05', 'With the spring the war comes back. And we\'re going back towards the Sambre, towards Philippeville, where it all began.',
        'Amb la primavera torna la guerra. I tornem cap al Sambre, cap a Philippeville, on va començar tot.'],
      ['w9-march-06', 'Two years, nearly. It doesn\'t feel like it. There\'s the church at Mariembourg, a mill looking north, and the road through Villers. I\'ll tell you who leads us now.',
        'Gairebé dos anys. No ho sembla. Hi ha l\'església de Mariembourg, un molí que mira al nord i el camí de Villers. T\'explicaré qui ens mana ara.']
    ] },
    'w9-marceau': { kind: 'found', poi: 'w9:marceau', title: { en: 'Marceau', ca: 'Marceau' }, segs: [
      ['w9-marceau-01', 'The church at Mariembourg. Let me tell you about the man who commands our wing.',
        'L\'església de Mariembourg. Deixa\'m explicar-te qui mana la nostra ala.'],
      ['w9-marceau-02', 'His name is François Marceau. He\'s twenty-five.',
        'Es diu François Marceau. Té vint-i-cinc anys.'],
      ['w9-marceau-03', 'He joined the King\'s army at sixteen, as a plain soldier.',
        'Va entrar a l\'exèrcit del rei als setze anys, com a soldat ras.'],
      ['w9-marceau-04', 'Last year he fought the rebels in the Vendée, and there he earned his general\'s stars.',
        'L\'any passat va lluitar contra els revoltats de la Vendée, i allà es va guanyar els galons de general.'],
      ['w9-marceau-05', 'He\'s afraid of nothing, and the soldiers love him, because he\'s always the first one into the fire.',
        'No té por de res, i els soldats l\'estimen perquè sempre és el primer que va al foc.']
    ] },
    'w9-sambre': { kind: 'found', poi: 'w9:sambre', title: { en: 'The line of the Sambre', ca: 'La línia del Sambre' }, segs: [
      ['w9-sambre-01', 'From the hill of the mill you can see towards the Sambre.',
        'Des del turó del molí es veu cap al Sambre.'],
      ['w9-sambre-02', 'The Austrians hold the line of the river, from Charleroi to Thuin, and they guard every bridge.',
        'Els austríacs en tenen la línia, de Charleroi fins a Thuin, i guarden tots els ponts.'],
      ['w9-sambre-03', 'If the army crosses it, it can reach Charleroi, and beyond that, Brussels.',
        'Si l\'exèrcit el passa, pot arribar a Charleroi i, més enllà, a Brussel·les.'],
      ['w9-sambre-04', 'That\'s why the Army of the Ardennes and a wing of the Army of the North have joined up here.',
        'Per això l\'exèrcit de les Ardenes i una ala de l\'exèrcit del Nord s\'hi han reunit.'],
      ['w9-sambre-05', 'Tonight, at three o\'clock, Marceau\'s division will try to cross at Thuin. Get some sleep before then, if you can.',
        'Aquesta nit, a les tres, la divisió de Marceau intentarà passar-lo a Thuin. Dorm una mica abans, si pots.']
    ] },
    'w9-saintjust': { kind: 'found', poi: 'w9:saintjust', title: { en: 'Saint-Just and Le Bas', ca: 'Saint-Just i Le Bas' }, segs: [
      ['w9-saintjust-01', 'Along the road to Villers, let me tell you who\'s come from Paris to give us orders.',
        'Pel camí de Villers, deixa\'m explicar-te qui ha vingut de París a manar-nos.'],
      ['w9-saintjust-02', 'There are two representatives of the Committee of Public Safety with the army: Saint-Just, who is twenty-six, and Le Bas.',
        'Amb l\'exèrcit hi ha dos representants del Comitè de Salvació Pública: Saint-Just, que té vint-i-sis anys, i Le Bas.'],
      ['w9-saintjust-03', 'They bring the law of the Republic to the armies.',
        'Porten la llei de la República als exèrcits.'],
      ['w9-saintjust-04', 'They have generals who hesitate arrested, and soldiers who steal or run away shot.',
        'Fan arrestar els generals que dubten, i afusellar els soldats que roben o fugen.'],
      ['w9-saintjust-05', 'Saint-Just wants the Sambre crossed, whatever it costs. With him, chasseur, there are no excuses.',
        'Saint-Just vol el Sambre passat, costi el que costi. Amb ell, chasseur, no hi ha excuses.']
    ] },
    'w10-march': { kind: 'march', block: 'w10', title: { en: 'Across the Sambre', ca: 'A l\'altra banda del Sambre' }, segs: [
      ['w10-march-01', 'Thuin is ours, chasseur.',
        'Thuin és nostre, chasseur.'],
      ['w10-march-02', 'The town sits on a hill above the Sambre, and the Austrians had fortified it.',
        'La vila és dalt d\'un turó sobre el Sambre, i els austríacs l\'havien fortificada.'],
      ['w10-march-03', 'Chef de bataillon Kuhmann, who had only just come back from a suspension, was the first man into their works. Nothing like a little disgrace to make a man brave.',
        'El cap de batalló Kuhmann, que acabava de tornar d\'una suspensió, va ser el primer d\'entrar a les defenses. No hi ha res com una mica de desgràcia per fer valent un home.'],
      ['w10-march-04', 'That day the army crossed the Sambre.',
        'Aquell dia l\'exèrcit va passar el Sambre.'],
      ['w10-march-05', 'But on the other side the Austrians were waiting for us. And ever since, we\'ve been crossing and recrossing, back and forth.',
        'Però a l\'altra banda els austríacs ens esperaven. I des d\'aleshores fem i desfem el camí.'],
      ['w10-march-06', 'There\'s the church at Montigny, the bank of the river, and a cross on the Châtelet road. I\'ll tell you what\'s happened, and where we\'re going.',
        'Hi ha l\'església de Montigny, la riba del riu i una creu al camí de Châtelet. T\'explicaré què ha passat, i on anem.']
    ] },
    'w10-pluja': { kind: 'found', poi: 'w10:pluja', title: { en: 'Rain and mud', ca: 'Pluja i fang' }, segs: [
      ['w10-pluja-01', 'The church at Montigny. Let\'s stand in its shelter a moment and I\'ll tell you a few things about the rain.',
        'L\'església de Montigny. Posem-nos un moment a recer i et diré quatre coses de la pluja.'],
      ['w10-pluja-02', 'It\'s been raining for days. The roads have turned to mud, and the supply wagons and the guns sink into it up to the axles.',
        'Fa dies que plou. Els camins s\'han tornat fang, i els carros dels queviures i els canons s\'hi encallen fins als boixos.'],
      ['w10-pluja-03', 'When the wagons don\'t arrive, there\'s no bread. Many days, all we have is what each man carries in his pack.',
        'Quan els carros no arriben, no hi ha pa. Molts dies només tenim el que porta cadascú al sarró.'],
      ['w10-pluja-04', 'Keep your musket dry, chasseur. With wet powder, a musket won\'t fire.',
        'Mantingues l\'arma eixuta, chasseur. Amb la pólvora mullada, el fusell no dispara.'],
      ['w10-pluja-05', 'And keep your feet dry too, if you can. Nobody has ever managed it, but you can try.',
        'I els peus eixuts també, si pots. Ningú no ho ha aconseguit mai, però pots provar-ho.']
    ] },
    'w10-fontaine': { kind: 'found', poi: 'w10:fontaine', title: { en: 'The lost companies', ca: 'Les companyies perdudes' }, segs: [
      ['w10-fontaine-01', 'From the bank of the Sambre you can see Fontaine-l\'Évêque, across the river.',
        'Des de la riba del Sambre es veu Fontaine-l\'Évêque, a l\'altra banda del riu.'],
      ['w10-fontaine-02', 'Two days after Thuin, in the retreat, two companies of the 9e got lost there. Nobody knew where they were.',
        'Dos dies després de Thuin, en la retirada, dues companyies del 9e s\'hi van perdre. Ningú no sabia on eren.'],
      ['w10-fontaine-03', 'We counted them dead, or taken.',
        'Les donàvem per mortes o presoneres.'],
      ['w10-fontaine-04', 'Three days later they walked back into camp on their own, without anyone having captured them. Hungry, muddy, and very pleased with themselves.',
        'Al cap de tres dies van tornar al camp pel seu compte, sense que ningú les hagués capturat. Afamats, enfangats, i molt satisfets d\'ells mateixos.'],
      ['w10-fontaine-05', 'That\'s why you learn the ground, chasseur. And you never, ever lose your head.',
        'Per això cal conèixer el terreny, chasseur. I no perdre mai, mai, la calma.']
    ] },
    'w10-pont': { kind: 'found', poi: 'w10:pont', title: { en: 'The bridge at Châtelet', ca: 'El pont de Châtelet' }, segs: [
      ['w10-pont-01', 'The cross on the road. Here\'s why we\'re going to Châtelet.',
        'La creu del camí. Aquí tens per què anem a Châtelet.'],
      ['w10-pont-02', 'Saint-Just demands that the Sambre be crossed at any price, so the army is trying again.',
        'Saint-Just exigeix passar el Sambre a qualsevol preu, i l\'exèrcit ho torna a provar.'],
      ['w10-pont-03', 'But if it has to come back, it will come back over a bridge: the one at Châtelet.',
        'Però si ha de tornar enrere, ho farà per un pont: el de Châtelet.'],
      ['w10-pont-04', 'A bridge is the neck of a bottle. While the army crosses it, someone has to hold on the far side, so the enemy can\'t reach it.',
        'Un pont és un coll d\'ampolla. Mentre l\'exèrcit hi passa, algú ha d\'aguantar a l\'altra banda perquè l\'enemic no hi arribi.'],
      ['w10-pont-05', 'This afternoon, in the rain, that someone will be us.',
        'Aquesta tarda, sota la pluja, aquest algú serem nosaltres.']
    ] }
  };
  const HOOKS = {
    'int1-bridge': { at: 'int1:rierol', r: 16, seg: ['hook-int1-bridge', 'That bridge. See how narrow it is? Two men abreast, no more. That\'s why we march by files on the road: a column of files goes over a bridge like a thread through a needle. A line would have to break apart.',
      'Aquell pont. Veus que n\'és d\'estret? Dos homes de costat, no més. Per això pel camí marxem per files: una columna per files passa un pont com un fil per una agulla. Una línia s\'hauria de desfer.'] },
    'int1-mill': { at: 'int1:mill', r: 34, seg: ['hook-int1-mill', 'That mill up on the hill. The miller\'s watching us right now, I\'d wager, counting our men. Millers always know everything first. From up there you can see Philippeville.',
      'Aquell molí dalt del turó. M\'hi jugo que el moliner ens està mirant ara mateix, comptant els nostres homes. Els moliners sempre ho saben tot els primers. D\'allà dalt es veu Philippeville.'] },
    'int1-guard': { post: 'int1', r: 45, seg: ['hook-int1-guard', 'Those are line infantry at the guard. See the white coats and the white lapels? The old regiments. They call us the greens. Let them. We\'re quicker on our feet.',
      'Aquells de la guàrdia són infanteria de línia. Veus les casaques blanques i les solapes blanques? Els regiments vells. Ens diuen els verds. Que ens ho diguin. Nosaltres som més lleugers de peus.'] },
    'w2-tirlemont': { at: 'w2:tirlemont', r: 20, seg: ['hook-w2-tirlemont', 'Tirlemont. We took it back only yesterday. The people here have seen the French, then the Austrians, then the French again, all in one winter. They must be tired of changing their cockades.',
      'Tirlemont. L\'hem recuperat just ahir. La gent d\'aquí ha vist els francesos, després els austríacs, i després els francesos un altre cop, tot en un sol hivern. Deuen estar cansats de canviar d\'escarapel·la.'] },
    'w3-neer': { at: 'w3:neer', r: 18, seg: ['hook-w3-neer', 'Don\'t look back down that road too long, chasseur. Neerwinden is back there. We did our part; it wasn\'t enough. Eyes front.',
      'No miris gaire estona enrere per aquest camí, chasseur. Neerwinden és allà darrere. Nosaltres vam fer la nostra part; no va ser prou. Mirada endavant.'] },
    'w4-cassel': { at: 'w4:cassel', r: 22, seg: ['hook-w4-cassel', 'Cassel, up on its hill. They say that from the top, on a clear day, you can see five kingdoms: France, Flanders, Holland, England… and the kingdom of heaven.',
      'Cassel, dalt del seu turó. Diuen que des de dalt, un dia clar, es veuen cinc regnes: França, Flandes, Holanda, Anglaterra... i el regne del cel.'] },
    'w4-canal': { at: 'w4:canal', r: 8, seg: ['hook-w4-canal', 'The canal. See how the whole country here is water and ditches? An army can\'t spread out in it. It goes along the dykes in files, one road at a time.',
      'El canal. Veus que aquí tot el país és aigua i rases? Un exèrcit no s\'hi pot desplegar. Va pels dics en files, un camí rere l\'altre.'] },
    'w5-panta': { at: 'w5:panta', r: 22, seg: ['hook-w5-panta', 'Mind your step here. One wrong foot and you\'re in up to the belt. I lost a shoe this morning; I think a Hanoverian is wearing it now.',
      'Compte on poses el peu, aquí. Un mal pas i t\'hi enfonses fins a la cintura. Aquest matí hi he perdut una sabata; em sembla que ara la porta un hannoverià.'] },
    'w6-lys': { at: 'w6:lys', r: 12, seg: ['hook-w6-lys', 'The Lys. They soak flax in it, to make linen; the people call it the golden river. Today it will carry other things.',
      'El Lys. Hi posen el lli en remull per fer-ne tela; la gent en diu el riu d\'or. Avui hi baixaran altres coses.'] },
    'w7-avesnes': { at: 'w7:avesnes', r: 20, seg: ['hook-w7-avesnes', 'Avesnes. Vauban built those walls too, like Philippeville\'s. Half the frontier is his. He\'s been dead ninety years and he\'s still keeping us alive.',
      'Avesnes. Aquestes muralles també les va fer Vauban, com les de Philippeville. Mitja frontera és seva. Fa noranta anys que és mort, i encara ens manté vius.'] },
    'w8-semois': { at: 'w8:semois', r: 8, seg: ['hook-w8-semois', 'The Semois. Look how it winds, round and round these hills, like a snake that can\'t decide where it\'s going. A bit like our generals.',
      'La Semois. Mira com fa voltes entre aquests turons, com una serp que no sap on vol anar. Una mica com els nostres generals.'] },
    'w9-philippeville': { at: 'w9:philippeville', r: 40, seg: ['hook-w9-philippeville', 'Philippeville again. Two years ago we camped right there, under those walls, and none of us had been under fire. Look at us now.',
      'Philippeville un altre cop. Fa dos anys vam acampar allà mateix, sota aquelles muralles, i cap de nosaltres no havia sentit el foc. Mira\'ns ara.'] },
    'w10-thuin': { at: 'w10:thuin', r: 20, seg: ['hook-w10-thuin', 'Thuin, up on its rock above the river. That\'s where Kuhmann went in first. Steep, isn\'t it? Now imagine climbing it with the Austrians firing down at you.',
      'Thuin, dalt de la roca sobre el riu. Per allà va entrar primer en Kuhmann. Costerut, oi? Ara imagina\'t pujar-hi amb els austríacs disparant-te des de dalt.'] }
  };
  const LEADS = [['lead-01', 'Oh, by the way…', 'Ah, per cert…'], ['lead-02', 'Ah, look there…', 'Ah, mira allà…'], ['lead-03', 'Hold on a moment, chasseur…', 'Espera un moment, chasseur…']];
  const BACKS = [['back-01', 'Anyway… where was I? Ah, yes.', 'En fi… on era? Ah, sí.'], ['back-02', 'But I was telling you…', 'Però t\'estava explicant…'], ['back-03', 'Right. Where were we…', 'Bé. On érem…']];
  const pickOf = (A, n) => A[n % A.length];

  // the welcome on entering the world (owner, 16 December 2026): a greeting, where we are and what the orders are, and,
  // if the column is not yet in the stretch of the order of the day, where to go. It names no date: the game's clock
  // and the date on the panel can differ, so the moment of the campaign is told by what has happened.
  const HELLO = [['hello-01', 'Ah, there you are, chasseur. Welcome back.', 'Ah, ja ets aquí, chasseur. Benvingut de nou.'],
    ['hello-02', 'Back with us, chasseur? Good. Let me tell you where we are.', 'Tornes a ser amb nosaltres, chasseur? Bé. Deixa\'m dir-te on som.'],
    ['hello-03', 'There you are at last. Come, walk with me a moment.', 'Per fi ets aquí. Vine, camina amb mi una estona.']];
  // the very first words of the campaign (owner, 23 December 2026: «el Biberon et diu "the orders of the day" al principi de
  // tot, no et diu bon dia ni res»): good morning, who he is and what he does; once a campaign (S.greeted)
  const FIRST_HELLO = [['hello-first-01', 'Good morning, chasseur! Terry is the name, but you won\'t hear it much: to the whole company I\'m Biberon.',
      'Bon dia, chasseur! Em dic Terry, però ho sentiràs poc: per a tota la companyia sóc en Biberon.'],
    ['hello-first-02', 'I\'ve no orders to give you; that\'s the captain\'s trade. I tell stories. It makes the road shorter.',
      'Jo no et donaré ordres: això és feina del capità. Jo explico històries, i el camí es fa més curt.']];
  const ORDERS = {
    c1n1: ['orders-c1n1', 'This is where it all begins: our first campaign. The orders of the day take us to Philippeville, on the frontier.',
      'Aquí comença tot: la nostra primera campanya. Les ordres del dia ens porten a Philippeville, a la frontera.'],
    c1n2: ['orders-c1n2', 'The war is nearly a year old now. Coburg\'s Austrians have come back, and the orders take us to General Le Veneur\'s camp, near Tirlemont, before the great battle.',
      'La guerra ja té gairebé un any. Els austríacs de Coburg han tornat, i les ordres ens porten al camp del general Le Veneur, a prop de Tirlemont, abans de la gran batalla.'],
    c1n3: ['orders-c1n3', 'We lost at Neerwinden. The army is falling back towards Louvain, and the orders make us its rearguard.',
      'Vam perdre a Neerwinden. L\'exèrcit es retira cap a Lovaina, i les ordres ens fan la seva rereguarda.'],
    c1n4: ['orders-c1n4', 'Dumouriez has gone over to the enemy, and the war has moved north, to the sea. The orders take us to General Houchard\'s camp, to save Dunkirk.',
      'Dumouriez s\'ha passat a l\'enemic, i la guerra s\'ha traslladat al nord, al mar. Les ordres ens porten al camp del general Houchard, per salvar Dunkerque.'],
    c1n5: ['orders-c1n5', 'We\'ve just come through the marsh, on the Hanoverians\' flank. The orders are simple: Hondschoote.',
      'Acabem de travessar el pantà, al flanc dels hannoverians. Les ordres són senzilles: Hondschoote.'],
    c1n6: ['orders-c1n6', 'Hondschoote is ours, and Dunkirk is saved. Now the orders take us east, to the Lys, to join the advanced guard.',
      'Hondschoote és nostra, i Dunkerque s\'ha salvat. Ara les ordres ens porten a l\'est, al Lys, a unir-nos a l\'avantguarda.'],
    c1n7: ['orders-c1n7', 'After the Lys they sent us south. Maubeuge is besieged, and the orders take us to General Balland\'s camp.',
      'Després del Lys ens van enviar al sud. Maubeuge està assetjada, i les ordres ens porten al camp del general Balland.'],
    c1n8: ['orders-c1n8', 'Maubeuge is free, and the winter is nearly over. The orders take us through the Ardennes, to Bouillon.',
      'Maubeuge és lliure, i l\'hivern s\'acaba. Les ordres ens porten per les Ardenes, fins a Bouillon.'],
    c1n9: ['orders-c1n9', 'We\'re a half-brigade now, three battalions strong, and the orders take us back to Philippeville, where it all began.',
      'Ara som una mitja brigada, de tres batallons, i les ordres ens tornen a portar a Philippeville, on va començar tot.'],
    c1n10: ['orders-c1n10', 'We\'ve crossed the Sambre at Thuin, and it hasn\'t stopped raining since. The orders take us to the bridge at Châtelet.',
      'Hem travessat el Sambre a Thuin, i des d\'aleshores no ha parat de ploure. Les ordres ens porten al pont de Châtelet.']
  };
  const AWAY = ['away-01', 'We\'re not there yet. Follow the red star on the compass, and I\'ll tell you more on the road.',
    'Encara no hi som. Segueix l\'estrella vermella de la brúixola, i pel camí t\'explicaré més coses.'];

  // ---------- the saved state ----------
  const PS = () => { const W = WD().state(); if (!W.podcast) W.podcast = { heard: {}, queue: [], stack: [], hooks: {}, n: 0 }; return W.podcast; };
  // a history or a remark of a later moment of the campaign is not told yet, even if its place is by the road we march now
  // (owner, 23 December 2026): the place is known by its walk («w9:marceau»), world.js knows which walks are reached
  const told = E => !E || !E.poi || !WD().reached || WD().reached(E.poi);
  const early = id => !!(WD().reached && !WD().reached(id));
  // (owner, 24 December 2026: «vull que et comenci a explicar la història que toca just al moment que toca») A history is
  // told at its place while the column is there. One found earlier and left behind (the cross of the guided first day)
  // waits for the paragraph of the march that leads to it (CUE: the episode and that paragraph's index), and then goes
  // without its first paragraph («Here's the old cross…»). PART leaves out the sentences that would not be true any more:
  // file -> [first sentence, end sentence] or null for the whole of it (a second «good morning», «if we pass the old
  // cross» once it is behind us, «I promised you» before the promise).
  const CUE = { 'int1-abril': ['int1-march', 3], 'int1-oficials': ['int1-march', 7] };
  const known = id => !!(PS().heard[id] || WD().state().found[EP[id].poi]);
  const past = (id, k) => { const S = PS(), f = S.stack.find(x => x.id === id); return !!S.heard[id] || (!!f && f.seg > k); };
  const PART = {
    'int1-march-01': () => [1],
    'int1-march-04': () => known('int1-abril') ? [0, 5] : null,
    'int1-march-08': () => known('int1-oficials') ? [0, 5] : null,
    'int1-abril-01': () => past(...CUE['int1-abril']) ? null : [0, 1],
    'int1-oficials-01': () => past(...CUE['int1-oficials']) ? null : [0, 2]
  };
  const close = id => { const q = D() && D().pois.find(q => q.id === EP[id].poi), t = WD().head(); return !!q && Math.hypot(q.x - t[0], q.y - t[1]) < 45; };
  const waits = id => { const c = CUE[id]; return !!c && !close(id) && !past(...c) && playable({ id: c[0] }) && EP[c[0]].kind === 'march' && isDay(c[0]); };
  const frame = id => ({ id, seg: CUE[id] && !close(id) ? 1 : 0, off: 0 });
  const isDay = id => { const B = D() && D().blocks.find(b => b.id === EP[id].block); return !!B && B.mission === (WD().active && WD().active()); };
  // the guided first day (journal.js, FIRST): silent until Le Jay presents him, and then only his greeting
  const guided = () => !!(window.FIRST && FIRST.on());

  // ---------- the sound ----------
  let ac = null, master = null, an = null, ext = null;
  const BUF = new Map();                                                    // file -> AudioBuffer | null (not there) | Promise
  let marksP = null, MARK = {};                                                            // file -> the times its sentences start (marks.json, made by voice.mjs)
  function ensure() {
    if (ac) return true;
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return false;
    ac = new C(); master = ac.createGain(); an = ac.createAnalyser(); an.fftSize = 1024;
    master.connect(an); an.connect(ac.destination); vol();
    try { ext = new Audio().canPlayType('audio/ogg; codecs=opus') ? ['.ogg', '.mp3'] : ['.mp3', '.ogg']; } catch (e) { ext = ['.ogg', '.mp3']; }
    // a browser keeps the sound asleep until the player clicks or presses a key: wake it then
    const wake = () => { if (ac.state === 'suspended') ac.resume().catch(() => {}); };
    addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true);
    marksP = fetch(DIR + 'marks.json').then(r => r.ok ? r.json() : {}).then(m => { MARK = m || {}; }).catch(() => {});
    return true;
  }
  function vol() { if (master) master.gain.value = typeof SFX !== 'undefined' && SFX.S ? (SFX.S.on ? 0.95 * (SFX.S.sfxVol != null ? SFX.S.sfxVol : 1) : 0) : 0.95; }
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
    const [b] = await Promise.all([load(seg[0]), marksP]);
    loading = false;
    if (V) return;                                                          // something else started meanwhile
    let text = lang() === 'ca' ? seg[2] : seg[1], en = seg[1], end = b ? b.duration : 0;
    const mk = MARK[seg[0]], pt = kind === 'main' && mk && PART[seg[0]] && PART[seg[0]]();
    if (pt) {                                                               // only some of its sentences (PART)
      const cut = t => (t.match(/[^.!?…]+[.!?…]+\s*/g) || [t]).slice(pt[0], pt[1]).join('').trim();
      text = cut(text); en = cut(en); if (b) { off = Math.max(off, mk[pt[0]] || 0); if (pt[1] && mk[pt[1]]) end = mk[pt[1]] - 0.05; }
    }
    V = { seg, kind, text, pos: off, dur: b ? end : textDur(en), src: null, t0: 0 };
    if (b) {
      const g = ac.createGain(); g.gain.value = 0; g.connect(master);
      const s = ac.createBufferSource(); s.buffer = b; s.connect(g);
      const o = Math.max(0, Math.min(off, b.duration - 0.05));
      s.start(0, o, Math.max(0.05, end - o)); g.gain.setTargetAtTime(1, ac.currentTime, 0.05);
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
    if (X.length) {
      const [seg, kind] = X.shift();
      if (BACKS.includes(seg) && !playable(top())) return next();          // no way back to a march left behind on the road
      start(seg, kind); return true;
    }
    if (guided()) return false;                                             // (the guided first day: his greeting only)
    const S = PS(), fr = top(), E = epOf(fr);
    if (E && fr.seg < E.segs.length) {
      if (playable(fr)) { const off = fr.off || 0; fr.off = 0; start(E.segs[fr.seg], 'main', off); return true; }
      const q = S.queue.find(id => EP[id] && !S.heard[id] && !waits(id));                 // out of its stretch: a found history meanwhile
      if (!q) return false;
      S.queue.splice(S.queue.indexOf(q), 1); S.stack.push(frame(q)); WD().save(); return next();
    }
    if (fr) {                                                               // an episode ended
      S.heard[fr.id] = true; S.stack.pop(); WD().save();
      if (S.stack.length && playable(top())) { X.push([pickOf(BACKS, S.n++), 'extra']); return next(); }
      if (S.stack.length) return next();
    }
    const id = choose();
    if (!id) return false;
    S.stack.push(frame(id)); WD().save();
    return next();
  }
  // a march's episode is told only inside its own stretch (owner, 16 December 2026: no talk of Oost-Cappel at Lille)
  function inBlock(id) {
    const d = D(), B = d && d.blocks.find(b => b.id === id), t = WD().head();
    return !!B && B.box[0] <= t[0] && B.box[2] >= t[0] && B.box[1] <= t[1] && B.box[3] >= t[1];
  }
  const playable = fr => { const E = epOf(fr); return !!E && told(E) && (E.kind !== 'march' || inBlock(E.block)); };
  function choose() {
    const S = PS(), mis = WD().active && WD().active(), d = D();
    const here = S.queue.find(id => EP[id] && !S.heard[id] && told(EP[id]) && close(id));   // the history of the place we are at
    if (here) { S.queue.splice(S.queue.indexOf(here), 1); return here; }
    for (const id in EP) {                                                  // then the march of the order of the day
      const E = EP[id]; if (E.kind !== 'march' || S.heard[id]) continue;
      const B = d && d.blocks.find(b => b.id === E.block);
      if (B && B.mission === mis && inBlock(B.id)) return id;
    }
    while (S.queue.length) { const id = S.queue.shift(); if (EP[id] && !S.heard[id] && told(EP[id])) return id; }
    return null;
  }

  // ---------- when it may speak ----------
  function calm() { return hard() && soft(); }
  function hard() {                                                         // these stop the voice at once (owner, 15 December 2026:
    // a podcast goes on through the map, the journal, the pause and the cards; only a conversation, a chapter of the
    // story on the screen, a song, the bivouac or the sound turned off silence him)
    if (window.DLG && DLG.on()) return false;
    if (window.V3D_PARTY && V3D_PARTY.on) return false;                     // a piece of work of an errand or an exercise of the camp (stages.js, camp.js)
    if (IL().chapOn && IL().chapOn()) return false;
    if (window.BIVOUAC && BIVOUAC.active()) return false;
    if (IL().songOn && IL().songOn()) return false;
    if (typeof SFX !== 'undefined' && SFX.S && !SFX.S.on) return false;
    return true;
  }
  function soft() {                                                         // these let the sentence being said end first
    const ST = IL().state;
    if (ST.q.length) return false;                                          // somebody else has a line waiting
    if (window.LEJAY && LEJAY.speaking()) return false;                     // the captain is speaking (lejay.js)
    if (ST.busy > myBusy + 0.05 && ST.t < ST.busy) return false;            // somebody else is speaking
    return true;
  }
  let still = 9;                                                            // how long the column has not been moving (none at the start: Biberon waits for the first steps)
  // (owner, 19 December 2026: one voice at a time, in order) nothing is told before Captain Le Jay has given the order
  // of the day (the first entry's talk, then the order's card): Biberon begins once the company has its orders
  const ready = () => { const W = WD(); if (!W || !W.active) return false; const mis = W.active(); if (W.waking && W.waking()) return false;
    if (guided() && !(FIRST.voice() || (V && V.kind === 'hello') || X.some(x => x[1] === 'hello'))) return false;
    if (!V && W.waiting && W.waiting()) return false;                        // an announcement of the captain's or of Lefon's is due: he waits for it
    if (mis && W.state().seenOrder !== mis) return false; const c = document.getElementById('wCard'); return !(c && c.classList.contains('show') && !V); };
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
    if (guided()) return;
    // a new order of the day: the march before it is over, told to its end or not (left on the stack it kept every later
    // march silent), and its histories still waiting are not told out of their time; they are in the journal
    const mis = WD().active && WD().active();
    if (mis && S.mis !== mis && !V) {
      const gone = id => EP[id] && (EP[id].kind === 'march' ? !isDay(id) : S.mis && !close(id));
      for (const id of S.queue.concat(S.stack.map(f => f.id))) if (gone(id)) S.heard[id] = true;
      S.queue = S.queue.filter(id => !gone(id)); S.stack = S.stack.filter(f => !gone(f.id)); S.mis = mis; WD().save();
    }
    if (S.queue.some(id => !told(EP[id]))) S.queue = S.queue.filter(id => told(EP[id]));     // (an older save: found before its time)
    if (S.stack.some(f => !told(EP[f.id]))) S.stack = S.stack.filter(f => told(EP[f.id]));
    for (const id in EP) {
      const E = EP[id];
      if (E.kind !== 'found' || S.heard[id] || !W.found[E.poi] || !told(E) || S.queue.includes(id) || S.stack.some(f => f.id === id)) continue;
      S.queue.unshift(id); WD().save();                                     // taken in at the end of the paragraph playing (tick)
    }
    if (!marching() || !calm() || (V && V.cut != null)) return;
    if ((V && V.kind === 'hello') || X.some(x => x[1] === 'hello')) return;     // the welcome first; a remark passed meanwhile waits
    for (const id in HOOKS) {
      const H = HOOKS[id]; if (S.hooks[id] || early(H.at || H.post) || !near(H)) continue;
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
    if (live && !welcomed) welcome();
    const ST = IL().state, hd = hard(), greet = (V && V.kind === 'hello') || (!V && X.length && X[0][1] === 'hello');
    const ok = hd && ready() && (!live || soft()) && (marching() || (V && V.kind === 'extra') || greet) && (!V || V.kind !== 'main' || playable(top()));
    if (live) watch();
    if (V) {
      if (!hd) {                                                             // a dialogue, a chapter, a song: stop now, keep the sentence
        park(0.25); hold = 0; ui(false); return;
      }
      V.pos = V.src ? ac.currentTime - V.t0 : V.pos + dt;
      myBusy = ST.busy = Math.max(ST.busy, ST.t + 0.6);
      if (V.kind === 'main' && V.cut == null && (!ok || (live && WD().waiting && WD().waiting()))) V.cut = sentEnd(V.seg[0], V.pos, V.dur);   // a halt, another speaker: end the sentence first
      if (V.cut != null && V.cut < V.dur - 0.05 && V.pos >= V.cut) {         // the sentence is said: stop here, go on from the next
        const fr = top(), at = V.cut, after = V.after || [];
        stopVoice(0.12); if (fr) fr.off = at; X.unshift(...after); hold = after.length ? 0.35 : 0;
        if (!after.length) ui(false);
        WD().save(); return;
      }
      if (V.cut != null && ok && !V.after && !(WD().waiting && WD().waiting())) V.cut = null;                     // the reason went away before the sentence ended
      if (V.pos >= V.dur) {
        const k = V.kind, after = V.after || []; V = null; X.unshift(...after);
        if (k === 'main') {
          const S = PS(), fr = top();
          if (fr) { fr.seg++; fr.off = 0; }
          const f = fr && EP[fr.id].kind === 'march' && fr.seg < EP[fr.id].segs.length && (S.queue.find(id => CUE[id] && CUE[id][0] === fr.id && CUE[id][1] === fr.seg - 1 && !S.heard[id]) ||
            S.queue.find(id => EP[id] && EP[id].kind === 'found' && !S.heard[id] && !waits(id)));
          if (f) { S.queue.splice(S.queue.indexOf(f), 1); S.stack.push(frame(f)); }   // a history just found cuts in here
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
  // the welcome, once a session, when the world first runs: a greeting (not on a new campaign), the orders of the day,
  // and the way there if the column is not yet in that stretch
  let welcomed = false;
  function welcome() {
    const W = WD(), mis = W.active && W.active(), d = D();
    if (!mis || !d || !hard()) return;
    // (owner, 19 December 2026: one voice at a time) the welcome waits until Captain Le Jay's order card is closed
    const card = document.getElementById('wCard'); if (card && (card.classList.contains('show') || card.classList.contains('on'))) return;
    if (window.WORLD && WORLD.waking && WORLD.waking()) return;
    if (guided() && !FIRST.voice()) return;                                 // (the guided first day: when Le Jay presents him)
    if (W.state().seenOrder !== mis) return;                               // (and until the order of the day has been read)
    welcomed = true;
    const S = PS(), B = d.blocks.find(b => b.mission === mis), o = ORDERS[mis];
    if (!o) return;
    const old = S.greeted || Object.keys(S.heard).length || S.stack.length || mis !== 'c1n1';
    const say = [];
    if (old) say.push([HELLO[Math.floor(Math.random() * HELLO.length)], 'hello']);
    else { for (const h of FIRST_HELLO) say.push([h, 'hello']); S.greeted = true; WD().save(); }
    say.push([o, 'hello']);
    if (B && !inBlock(B.id)) say.push([AWAY, 'hello']);
    // an episode left half told in another sitting: a way back to it, and its paragraph again from the start
    const fr = top(); if (fr && (fr.seg || fr.off) && playable(fr) && !guided()) { fr.off = 0; say.push([BACKS[2], 'extra']); }
    X.unshift(...say);
  }
  function skip() {
    if (!V) return false;
    const k = V.kind; stopVoice(0.15);
    if (k === 'hello') X = X.filter(x => x[1] !== 'hello');                 // his greeting is skipped whole
    if (k === 'main') { const fr = top(); if (fr) { fr.seg++; fr.off = 0; WD().save(); } }
    hold = 0.2; return true;
  }
  // a tester's reset of the last lesson (world.js, firstAgain): nothing has been told yet
  function again() { stopVoice(0.1); X = []; hold = 0; welcomed = false; ui(false); delete WD().state().podcast; }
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
    #pod3 .k{margin-left:auto;font:700 10.5px var(--glab,sans-serif);white-space:nowrap;border-radius:6px} #pod3 .k .ky{font-size:11px;padding:0 6px}`;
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
        const A = typeof AV !== 'undefined' ? AV : {}; el.querySelector('img').src = (V.kind !== 'main' ? A.biberon_somriu : A.biberon) || '';   // AV: the page's portraits (a global const, not on window)
        el.querySelector('.cap').textContent = V.text;
        if (E) el.querySelector('.ti').textContent = '· ' + E.title[lang()];
        else if (V.kind === 'hello') el.querySelector('.ti').textContent = lang() === 'ca' ? '· Benvinguda' : '· Welcome';
        el.querySelector('.k').innerHTML = '<span class="ky">N</span> ' + (lang() === 'ca' ? 'saltar' : 'skip');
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
    const r0 = H.reset; H.reset = function () { r0.apply(this, arguments); if ((V && V.kind === 'hello') || X.some(x => x[1] === 'hello')) welcomed = false; if (V && V.kind === 'main') park(0.1); else stopVoice(0.1); X = []; hold = 0; ui(false); };
    const t0 = H.tick; H.tick = function (dt) { t0.apply(this, arguments); if (WD() && WD().inWorld()) tick(Math.min(dt, 0.1)); else if (V) { if (V.kind === 'main') park(0.1); else stopVoice(0.1); X = []; ui(false); } };
  }
  window.PODCAST = { EP, HOOKS, LEADS, BACKS, skip, again, state: () => ({ v: V && { f: V.seg[0], kind: V.kind, pos: +V.pos.toFixed(1), dur: +V.dur.toFixed(1), audio: !!V.src }, x: X.length, ac: ac && ac.state, hard: hard(), welcomed, ps: PS() }),
    speaking: () => !!V,
    files: () => [].concat(...Object.values(EP).map(E => E.segs), Object.values(HOOKS).map(h => h.seg), LEADS, BACKS, HELLO, FIRST_HELLO, Object.values(ORDERS), [AWAY]) };
})();
