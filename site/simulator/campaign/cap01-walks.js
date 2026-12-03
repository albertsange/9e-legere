// 9e Simulator · web3d prototype: the walking interludes of campaign chapter I (owner, 2 December 2026: "I want to be able
// to walk there" between every two levels). Each walk leads to the level `next`; interlude.js builds its country from
// the seed and the flags below (a village with a narrow street, a river with a stone bridge, farms, mills, beasts and
// traffic) and plays Biberon's lines along the road. Biberon tells what happened after the previous level and what
// waits at the next one, after campaign/cap01.js and docs/campanya-9e/cap01.md (Crowdy, Incomparable), with a few
// facts of general history. The texts are in Catalan, the game's source language; the English is in i18n/en.json.
//
// A route: { id, next, title, tag, desc, from, village, dest: { kind: 'town' | 'camp', name }, guard, seed,
//   river: true | 'canal' | false, wind: number of windmills, water: a water mill by the river, conifer, rain,
//   lines: [[fraction of the road, Biberon's pose, text]], arrive: [Biberon's last line, the end card's text],
//   qs: [[question, answer]] (added to the questions every walk has), hours: [hour at the start, hour at the end] (the
//   previous level's hour and the next one's, carried forward through the night if need be: the light of the walk
//   moves from one to the other along the road) }
// The first walk (int1) is an open map of its own: campaign/cap01-int1.js.
window.WALK_ROUTES = [
  { id: 'int1', next: 'c1n1', hours: [11, 13], title: 'Cap a Philippeville', tag: 'De camí a Philippeville · maig de 1792', seed: 11,
    desc: 'De camí a Philippeville, maig de 1792. Marxa per files a pas de route, sense combat, mentre en Biberon t\'explica la campanya.',
    from: 'El camp del 9e', village: 'Sautour', dest: { kind: 'town', name: 'Philippeville' }, guard: 'La guàrdia del camp', river: true, wind: 1, water: true,
    lines: [
      [0.02, 'biberon_somriu', 'Chasseur, sóc en Biberon. El capità us ha ensenyat a lluitar. Jo us explicaré per què lluitem i on.'],
      [0.09, 'biberon_assenyala', 'El 20 d\'abril França ha declarat la guerra a Àustria. L\'exèrcit s\'aplega a la frontera, i nosaltres anem a Philippeville.'],
      [0.17, 'biberon', 'Pel camí la companyia marxa per files, de dos en dos. La columna segueix el camí sola: tu només dones les ordres.'],
      [0.26, 'biberon_somriu', 'Abans ens dèiem els Chasseurs des Cévennes. Ara som el 9e bataillon de chasseurs. Només ens falta entrar en foc.'],
      [0.36, 'biberon', 'A finals d\'abril, prop de Lille, els homes del general Dillon van fugir abans de lluitar, i després el van matar ells mateixos.'],
      [0.48, 'biberon_assenyala', 'A Philippeville hi ha l\'avantguarda de Lafayette, al comandament del general Gouvion.'],
      [0.6, 'biberon', 'Fa poc, set oficials nobles del batalló s\'han passat als austríacs. Ara manen els que s\'han quedat.'],
      [0.72, 'biberon_assenyala', 'Allà hi ha la guàrdia del camp: infanteria de línia, amb solapes blanques.'],
      [0.84, 'biberon_somriu', 'Philippeville! La va fer fortificar l\'emperador Carles V i li va posar el nom del seu fill, Felip.']
    ],
    arrive: ['Hem arribat. Demà sortim a buscar farratge… i els austríacs ens esperen al bosc.',
      'Hem arribat a Philippeville. L\'avantguarda de Lafayette hi és acampada, i demà surt a buscar farratge cap als boscos de la frontera.'],
    qs: [['Qui és Lafayette?', 'El marquès de La Fayette, l\'heroi de la guerra d\'Amèrica. Ara comanda l\'exèrcit del Centre, i Philippeville és de la seva avantguarda.'],
      ['Quina cançó cantem?', 'El Chant de guerre pour l\'armée du Rhin. L\'han escrita a Strasbourg fa unes setmanes, i ja la canta tothom.']] },

  { id: 'w2', next: 'c1n2', hours: [13, 32], title: 'Cap a la Petite Gette', tag: 'De camí a Overwinden · març de 1793', seed: 23,
    desc: 'Març de 1793: de Tirlemont al camp de la divisió Le Veneur. En Biberon t\'explica què ha passat en un any de guerra.',
    from: 'Tirlemont', village: 'Wommersom', dest: { kind: 'camp', name: 'Camp de la divisió Le Veneur' }, guard: 'La guàrdia de la divisió', river: true, wind: 1, water: true,
    lines: [
      [0.03, 'biberon_somriu', 'Ha passat gairebé un any des de Philippeville, chasseur. T\'explico què ha passat.'],
      [0.12, 'biberon', 'Aquell dia de maig vam cobrir dues hores la retirada de Gouvion. Hi van morir el lieutenant-colonel Saint-Sauveur i el capità Dupin.'],
      [0.22, 'biberon_assenyala', 'Al setembre, a Valmy, els prussians es van aturar davant dels nostres canons. L\'endemà es va proclamar la República.'],
      [0.34, 'biberon_somriu', 'Al novembre Dumouriez va guanyar a Jemappes i vam entrar a Bèlgica. Brussel·les, Lieja, Anvers: tot era nostre.'],
      [0.46, 'biberon', 'El 21 de gener van guillotinar el rei. Ara també som en guerra amb Anglaterra i amb Holanda.'],
      [0.58, 'biberon_assenyala', 'Al març els austríacs de Coburg han tornat. Ens han fet recular d\'Aldenhoven i de Lieja.'],
      [0.7, 'biberon', 'Dumouriez vol una gran batalla per recuperar-ho tot. Demà la divisió Le Veneur ha de prendre Overwinden.'],
      [0.83, 'biberon_somriu', 'Fa fred, però dormirem a prop del foc. Allà hi ha el camp de la divisió.']
    ],
    arrive: ['Som al camp. Menja i dorm, chasseur: demà a trenc d\'alba passem la Petite Gette.',
      'Hem arribat al camp de la divisió Le Veneur. Demà a trenc d\'alba l\'exèrcit travessa la Petite Gette.'],
    qs: [['Qui és Dumouriez?', 'El general que va guanyar a Jemappes. Ara comanda l\'exèrcit de Bèlgica, i és tan ambiciós com valent.']] },

  { id: 'w3', next: 'c1n3', hours: [19, 20.5], title: 'La retirada', tag: 'Cap a Lovaina · març de 1793', seed: 37,
    desc: 'Març de 1793, després de Neerwinden: l\'exèrcit es retira cap a Lovaina, i el 9e en fa la rereguarda.',
    from: 'Neerwinden', village: 'Boutersem', dest: { kind: 'camp', name: 'La rereguarda, prop de Lovaina' }, guard: 'Els piquets de la rereguarda', river: true, wind: 2, water: false,
    lines: [
      [0.03, 'biberon', 'Marxem cap enrere, chasseur. No és una fugida: és una retirada, i nosaltres en som la rereguarda.'],
      [0.13, 'biberon_somriu', 'A Middelwinden vam prendre el túmul pel flanc: hi van caure 250 austríacs, i ens vam quedar molts cavalls.'],
      [0.25, 'biberon', 'Però al vespre els austríacs van recuperar Overwinden, i Dumouriez va perdre la batalla de Neerwinden.'],
      [0.38, 'biberon', 'Molts voluntaris se\'n tornen a casa. Diuen que el seu temps de servei s\'ha acabat.'],
      [0.52, 'biberon_assenyala', 'Darrere nostre ve la cavalleria austríaca. Si ens agafa en columna pel camí, estem perduts.'],
      [0.66, 'biberon', 'Per això la rereguarda va sempre en ordre: si cal, formem en línia en un moment.'],
      [0.8, 'biberon_assenyala', 'Lovaina és a prop. Allà farem cara.']
    ],
    arrive: ['Aquí ens aturem. Si la cavalleria austríaca ve, la rebrem.',
      'Som a prop de Lovaina. La cavalleria austríaca ens segueix: demà caldrà aturar-la.'],
    qs: [['Qui és Coburg?', 'El príncep de Saxònia-Coburg, el mariscal que comanda l\'exèrcit austríac als Països Baixos.']] },

  { id: 'w4', next: 'c1n4', hours: [21, 29.5], title: 'Cap a Flandes', tag: 'De camí a Hondschoote · setembre de 1793', seed: 41,
    desc: 'Setembre de 1793: de Cassel a les terres baixes de Flandes, on el duc de York assetja Dunkerque.',
    from: 'Cassel', village: 'Rexpoëde', dest: { kind: 'camp', name: 'Camp de l\'exèrcit de Houchard' }, guard: 'La guàrdia del camp', river: 'canal', wind: 3, water: false,
    lines: [
      [0.03, 'biberon', 'Han passat cinc mesos des de Lovaina. Hem marxat de Bèlgica fins a Flandes, a prop del mar.'],
      [0.13, 'biberon_assenyala', 'Aquell dia vam tenir 55 baixes. I dues setmanes després el nostre cap, Segond, es va passar als austríacs amb Dumouriez.'],
      [0.25, 'biberon', 'Va intentar endur-se el tresor de l\'exèrcit, dos milions en monedes, que guardàvem a Fresnes. Els granaders del 47e se\'l van emportar abans.'],
      [0.38, 'biberon', 'A l\'agost la Convenció ha decretat la llevada en massa: tots els francesos són al servei de la República.'],
      [0.52, 'biberon_assenyala', 'El duc de York assetja Dunkerque amb els anglesos i els hannoverians. Si la pren, tindrà un port a França.'],
      [0.65, 'biberon', 'El general Houchard ve a alliberar-la. Fa dos dies que topem amb els hannoverians prop d\'Hondschoote.'],
      [0.8, 'biberon_assenyala', 'Al sud d\'Hondschoote hi ha un pantà. Diuen que l\'hem de travessar.']
    ],
    arrive: ['Som al camp. Descansa: demà serà llarg.',
      'Som al camp de l\'exèrcit de Houchard. Demà al matí la divisió ataca els hannoverians d\'Hondschoote.'],
    qs: [['Qui és el duc de York?', 'El fill del rei d\'Anglaterra. Comanda els anglesos i els hannoverians que assetgen Dunkerque.']] },

  { id: 'w5', next: 'c1n5', hours: [6.5, 16], title: 'Després del pantà', tag: 'Davant d\'Hondschoote · 8 de setembre de 1793', seed: 53,
    desc: '8 de setembre de 1793, migdia: del pantà fins davant d\'Hondschoote, on les columnes ataquen la vila.',
    from: 'El pantà', village: 'Killem', dest: { kind: 'camp', name: 'Davant d\'Hondschoote' }, guard: 'La reserva de la divisió', river: 'canal', wind: 2, water: false,
    lines: [
      [0.03, 'biberon_somriu', 'Hem passat el pantà! Els hannoverians no s\'ho esperaven.'],
      [0.15, 'biberon', 'Ahir el comandant Labassée va rebre un tret de metralla a l\'espatlla dreta. Diu que és una cicatriu més per a la seva col·lecció.'],
      [0.3, 'biberon_assenyala', 'Ara la divisió ataca Hondschoote de front. Els hannoverians són darrere d\'una estacada.'],
      [0.45, 'biberon', 'Tenen canons als dos flancs. Haurem de fer foc a pocs passos.'],
      [0.6, 'biberon_assenyala', 'Si Hondschoote cau, el duc de York pot quedar tallat del mar.'],
      [0.76, 'biberon_somriu', 'Ja se senten els canons. Endavant, chasseur.']
    ],
    arrive: ['Aquí formem. La vila és allà davant.', 'Som davant d\'Hondschoote. Les columnes ja ataquen l\'estacada.'],
    qs: [['Qui són els hannoverians?', 'Soldats de l\'electorat de Hannover, a Alemanya. El seu elector és el rei d\'Anglaterra, i per això lluiten amb els anglesos.']] },

  { id: 'w6', next: 'c1n6', hours: [17, 33], title: 'Cap al Lys', tag: 'De camí a Wervicq · setembre de 1793', seed: 61,
    desc: 'Setembre de 1793: després d\'Hondschoote, l\'exèrcit gira cap al Lys, on els holandesos tenen Wervicq.',
    from: 'Hondschoote', village: 'Linselles', dest: { kind: 'camp', name: 'L\'avantguarda, davant de Wervicq' }, guard: 'Els piquets de l\'avantguarda', river: true, wind: 2, water: true,
    lines: [
      [0.03, 'biberon_somriu', 'Hondschoote ha estat una victòria, chasseur! El duc de York ha aixecat el setge de Dunkerque.'],
      [0.15, 'biberon', 'Però el general Houchard no ha perseguit els anglesos. Al govern no li agrada gens.'],
      [0.28, 'biberon_assenyala', 'Ara girem cap al Lys. Els holandesos del príncep d\'Orange tenen Wervicq.'],
      [0.42, 'biberon_assenyala', 'Dos batallons austríacs vénen a ajudar-los. Caldrà prendre la vila abans no arribin.'],
      [0.56, 'biberon', 'Als carrers es lluita casa per casa. Compte amb les finestres.'],
      [0.7, 'biberon', 'Els holandesos porten casaca blava fosca i solapes blanques. No els confonguis amb els nostres voluntaris.'],
      [0.83, 'biberon_somriu', 'L\'avantguarda ja forma. Atacarem al crit de Vive la République!']
    ],
    arrive: ['Ja hi som. Demà, Wervicq.', 'Som davant de Wervicq. Demà l\'avantguarda ataca la vila.'],
    qs: [['Qui és el príncep d\'Orange?', 'El fill del estatúder d\'Holanda. Comanda l\'exèrcit holandès que lluita al costat dels austríacs.']] },

  { id: 'w7', next: 'c1n7', hours: [10, 28.5], title: 'Cap a Maubeuge', tag: 'De camí a Dourlers · octubre de 1793', seed: 71,
    desc: 'Octubre de 1793: Jourdan marxa a alliberar Maubeuge. El 9e va amb la divisió Balland cap a Dourlers.',
    from: 'Avesnes', village: 'Saint-Aubin', dest: { kind: 'camp', name: 'Camp de la divisió Balland' }, guard: 'La guàrdia de la divisió', river: true, wind: 1, water: true,
    lines: [
      [0.03, 'biberon', 'Wervicq va caure després d\'una lluita sagnant, carrer per carrer.'],
      [0.14, 'biberon_assenyala', 'Dos dies després, una brigada d\'Hédouville va ser derrotada prop de Courtrai, i el general va perdre el comandament.'],
      [0.26, 'biberon', 'Houchard també ha caigut: l\'han arrestat. Ara l\'exèrcit del Nord el comanda el general Jourdan.'],
      [0.4, 'biberon_assenyala', '65.000 austríacs assetgen Maubeuge. Jourdan ve a alliberar la vila amb 45.000 homes.'],
      [0.54, 'biberon', 'Carnot, del Comitè de Salvació Pública, marxa amb l\'exèrcit. Vigila cada pas que fa Jourdan.'],
      [0.68, 'biberon', 'Demà, abans de l\'alba, ens amagarem a les bardisses de Dourlers.'],
      [0.82, 'biberon_somriu', 'Mira quines vaques. Aquí fan el formatge de Maroilles: el poble és a tocar.']
    ],
    arrive: ['Som al camp. Dorm poc i bé: ens llevem abans de l\'alba.', 'Som al camp de la divisió Balland. Demà ataquem Mont Dourlers.'],
    qs: [['Qui és Carnot?', 'Un oficial d\'enginyers que ara és al Comitè de Salvació Pública. Organitza tots els exèrcits de la República, i ha vingut en persona.']] },

  { id: 'w8', next: 'c1n8', hours: [5.5, 9], title: 'Cap a Bouillon', tag: 'De camí a Bouillon · març de 1794', seed: 83,
    desc: 'Març de 1794, a les Ardenes: el 9e surt dels quarters d\'hivern cap a Bouillon, on es farà l\'amalgama.',
    from: 'Els quarters d\'hivern', village: 'Corbion', dest: { kind: 'camp', name: 'Prop de Bouillon' }, guard: 'La guàrdia del camp', river: true, wind: 0, water: true, conifer: true,
    lines: [
      [0.03, 'biberon', 'Ha passat l\'hivern, chasseur. Deixa\'m que t\'expliqui com va acabar Dourlers.'],
      [0.14, 'biberon_assenyala', 'La divisió Balland no va poder prendre Dourlers. L\'endemà Jourdan va atacar Wattignies per l\'altre flanc i va guanyar.'],
      [0.27, 'biberon_somriu', 'Coburg va aixecar el setge de Maubeuge. Un dels que hi va lluitar bé va ser Pierre Barrois, un noi de 19 anys que els seus homes havien escollit tinent.'],
      [0.41, 'biberon', 'Ara la República vol fondre els vells batallons del rei amb els voluntaris. En diuen l\'amalgama.'],
      [0.55, 'biberon_assenyala', 'Un batalló vell i dos de voluntaris faran una mitja brigada. La nostra serà la 9e demi-brigade légère.'],
      [0.69, 'biberon', 'Els voluntaris no tenen el nostre ofici, però tenen empenta. Haurem d\'aprendre a marxar plegats.'],
      [0.83, 'biberon_somriu', 'Bouillon té un castell molt antic: el de Godofreu de Bouillon, el de les croades.']
    ],
    arrive: ['Ja hi som. Demà serem molts més.', 'Som a prop de Bouillon. Demà tres batallons es faran un de sol.'],
    qs: [['Què és l\'amalgama?', 'Un batalló de l\'antic exèrcit i dos de voluntaris es fonen en una sola mitja brigada. Els vells ensenyen l\'ofici, i els nous hi posen el cor.']] },

  { id: 'w9', next: 'c1n9', hours: [10, 27], title: 'Cap al Sambre', tag: 'De Bouillon a Philippeville · maig de 1794', seed: 97,
    desc: 'Maig de 1794: la nova mitja brigada torna cap al Sambre, de Bouillon a Philippeville, on tot va començar.',
    from: 'Bouillon', village: 'Mariembourg', dest: { kind: 'town', name: 'Philippeville' }, guard: 'La guàrdia de la plaça', river: true, wind: 1, water: true, conifer: true,
    lines: [
      [0.03, 'biberon_somriu', 'Ja som una mitja brigada, chasseur. El representant Gillet ens va fer jurar llibertat, igualtat o la mort.'],
      [0.14, 'biberon', 'Després ens va fer deixar les armes i abraçar els nous companys. Ara som tres vegades més que abans.'],
      [0.27, 'biberon_assenyala', 'Tornem cap al Sambre. Tornem a Philippeville, on va començar tot.'],
      [0.4, 'biberon', 'Els austríacs tenen la línia del Sambre. L\'exèrcit l\'ha de travessar, costi el que costi.'],
      [0.54, 'biberon_assenyala', 'Saint-Just i Le Bas, els representants del Comitè, són amb l\'exèrcit. No perdonen cap retirada.'],
      [0.68, 'biberon', 'A la nostra ala mana Marceau. Té 25 anys i no té por de res.'],
      [0.82, 'biberon_somriu', 'Philippeville! La mateixa muralla de fa dos anys.']
    ],
    arrive: ['Hem arribat. Aquesta nit no dormirem gaire.', 'Hem arribat a Philippeville. Aquesta nit, a les tres, Marceau intenta passar el Sambre a Thuin.'],
    qs: [['Qui és Marceau?', 'François Marceau, un general de 25 anys. Va començar de soldat ras, i ara comanda una divisió.']] },

  { id: 'w10', next: 'c1n10', hours: [4, 14], title: 'Sota la pluja', tag: 'De camí a Châtelet · maig de 1794', seed: 103,
    desc: 'Maig de 1794, sota la pluja: de Thuin cap a Châtelet, on l\'exèrcit ha de tornar a passar el Sambre.',
    from: 'Thuin', village: 'Montigny-le-Tilleul', dest: { kind: 'camp', name: 'Davant de Châtelet' }, guard: 'La guàrdia del pont', river: true, wind: 1, water: true, rain: true,
    lines: [
      [0.03, 'biberon', 'Thuin és nostre, chasseur. El cap de batalló Kuhmann, tot just tornat d\'una suspensió, va ser el primer d\'entrar-hi.'],
      [0.15, 'biberon_assenyala', 'Dos dies després, a Fontaine-l\'Évêque, dues companyies del 9e es van perdre en la retirada.'],
      [0.27, 'biberon_somriu', 'Van tornar al cap de tres dies, sense que ningú les hagués capturat.'],
      [0.4, 'biberon', 'Saint-Just exigeix passar el Sambre a qualsevol preu. Ja ho hem intentat, i encara ho intentarem.'],
      [0.54, 'biberon_assenyala', 'Plou des de fa dies. El camí és fang i els carros s\'hi encallen.'],
      [0.68, 'biberon', 'Si l\'exèrcit torna enrere, algú haurà de guardar el pont de Châtelet fins que hagi passat tothom.'],
      [0.82, 'biberon_somriu', 'Endevina qui, chasseur.']
    ],
    arrive: ['Ja hi som. Eixuga\'t com puguis.', 'Som a Châtelet. Plou a bots i barrals, i l\'exèrcit comença a passar el pont.'],
    qs: [['Qui és Saint-Just?', 'Un representant del Comitè de Salvació Pública. Té 26 anys, i amb ell no hi ha excuses: cal passar el Sambre.']] }
];

// The open world of chapter I (campaign/c1-world.js builds its map, world.js its missions). Its entry is here, with the
// other walks, so that interlude.js registers it at the start; the map itself is loaded with the walk pack (boot3d.js).
window.WALK_ROUTES.push({
  id: 'mon1', next: null, hours: [9, 9], title: 'Flandes i les Ardenes', tag: 'Món obert · 1792 – 1794', seed: 131,
  desc: 'El món obert de la campanya: marxa lliurement pel país, ves on t\'envien les ordres, i recull pel camí les històries d\'en Biberon.',
  from: 'El camp del 9e', village: 'Sautour', dest: { kind: 'town', name: 'Philippeville' }, guard: 'La guàrdia', river: true, wind: 1, water: true, world: true,
  arrive: ['', '']
});
