// 9e Simulator · web3d prototype: the story of chapter I of the campaign (levels 1 to 10, 1792-1794).
// For each level: the three captions of its context cinematic (context.js) and Biberon's note on what happened
// afterwards (shown on the end card). The texts are in Catalan, the game's source language; the English is in
// i18n/en.json. Sources and the full level sheets: docs/campanya-9e/cap01.md (from T.E. Crowdy, Incomparable).
window.CAMP_STORY = Object.assign(window.CAMP_STORY || {}, {
  c1n1: {
    cine: ['23 de maig de 1792. França fa un mes que és en guerra amb Àustria.',
      '4.000 francesos surten de Philippeville a buscar farratge. Els austríacs ronden pel bosc.',
      'El 9e bataillon de chasseurs no ha entrat mai en combat.'],
    after: 'Aquell dia el 9e va cobrir dues hores la retirada de Gouvion. Hi van morir el tinent coronel Saint-Sauveur i el capità Dupin. Tres setmanes abans, set oficials nobles del batalló havien desertat cap als austríacs.'
  },
  c1n2: {
    cine: ['18 de març de 1793. El rei ha estat guillotinat. Mitja Europa és en guerra amb França.',
      'Dumouriez ataca els austríacs de Coburg a la riba de la Petite Gette.',
      'La divisió Le Veneur ha de prendre Overwinden.'],
    after: 'El 9e va atacar el túmul de Middelwinden pel flanc: hi van caure 250 austríacs, i els chasseurs van prendre molts cavalls. Al vespre els austríacs van recuperar Overwinden, i el batalló va dormir al camp de batalla.'
  },
  c1n3: {
    cine: ['22 de març de 1793. Dumouriez ha perdut Neerwinden i l\'exèrcit es retira.',
      'La cavalleria austríaca persegueix la rereguarda prop de Louvain.',
      'El 9e fa de rereguarda.'],
    after: 'Aquell dia el 9e va tenir 55 baixes. Dues setmanes després, el seu cap, Segond, es va passar als austríacs amb el general Dumouriez. Abans va intentar endur-se el tresor de l\'exèrcit, dos milions en monedes, que el batalló guardava a Fresnes. Els granaders del 47e hi van arribar abans i el van salvar.'
  },
  c1n4: {
    cine: ['8 de setembre de 1793. El duc de York assetja Dunkerque.',
      'Fa dos dies que els francesos topen amb els hannoverians a Hondschoote.',
      'Mentre la divisió ataca de front, el 9e els envolta pel pantà.'],
    after: 'El 7 de setembre, el dia abans de passar el pantà, el comandant Labassée, cap del batalló, havia rebut un tret de metralla a l\'espatlla dreta. No era la primera vegada que el ferien.'
  },
  c1n5: {
    cine: ['8 de setembre, a la tarda. Les columnes franceses ataquen Hondschoote de front.',
      'Els hannoverians aguanten darrere d\'una estacada, amb canons als flancs.',
      'Si Hondschoote cau, el duc de York pot quedar tallat del mar.'],
    after: 'Hondschoote va ser una victòria, i el duc de York va aixecar el setge de Dunkerque. Però el general Houchard no va perseguir els anglesos. El govern el va acusar de covardia, i el 17 de novembre el van guillotinar.'
  },
  c1n6: {
    cine: ['13 de setembre de 1793. Després d\'Hondschoote, els francesos giren cap al Lys.',
      'Els holandesos del príncep d\'Orange tenen Wervicq, i dos batallons austríacs vénen a ajudar-los.',
      'L\'avantguarda ataca la vila al crit de «Vive la République!».'],
    after: 'Wervicq va caure després d\'una lluita sagnant carrer per carrer. Dos dies més tard, una brigada d\'Hédouville va ser derrotada prop de Courtrai, i el general va perdre el comandament.'
  },
  c1n7: {
    cine: ['15 d\'octubre de 1793. 65.000 austríacs assetgen Maubeuge.',
      'Jourdan ve a alliberar la vila amb 45.000 homes. Carnot, del Comitè de Salvació Pública, el segueix pas a pas.',
      'La divisió Balland ha d\'atacar Mont Dourlers de front.'],
    after: 'Aquell dia la divisió Balland no va poder prendre Dourlers. L\'endemà, Jourdan va atacar Wattignies per l\'altre flanc i va guanyar, i Coburg va aixecar el setge de Maubeuge. Un dels que hi va lluitar bé va ser Pierre Barrois, un noi de 19 anys que els seus homes havien escollit tinent.'
  },
  c1n8: {
    cine: ['5 de març de 1794. La República fon els vells batallons del rei amb els voluntaris.',
      'Prop de Bouillon, tres batallons esdevenen la 9e demi-brigade légère.',
      'Avui els chasseurs de casaca verda formaran en la mateixa línia que els voluntaris de casaca blava.'],
    after: 'El representant Gillet els va fer jurar «Llibertat, igualtat o la mort». Després els va fer deixar les armes i abraçar els nous companys. La mitja brigada era tres vegades més gran que el vell batalló, i durant anys hi va haver casaques verdes i blaves barrejades a les files.'
  },
  c1n9: {
    cine: ['10 de maig de 1794, 3 de la matinada. Marceau, de 25 anys, intenta passar el Sambre.',
      'Els austríacs han envoltat Thuin de reductes. Els nostres canons són massa petits per esbotzar-los.',
      'Caldrà prendre\'ls a la baioneta.'],
    after: 'El cap de batalló Kuhmann, a qui acabaven de tornar el comandament després de suspendre\'l, va ser el primer d\'entrar a Thuin. Aquell dia l\'exèrcit va passar el Sambre per primera vegada.'
  },
  c1n10: {
    cine: ['22 de maig de 1794. Saint-Just exigeix passar el Sambre a qualsevol preu.',
      'Després de dos dies d\'escaramusses, l\'exèrcit torna enrere sota la pluja.',
      'El 9e ha de guardar el pont de Châtelet fins que hagi passat tothom.'],
    after: 'Els carabiniers del capità Poix i del tinent Barrois van perdre un terç de la companyia defensant el pont. Barrois, fill d\'un forner, acabaria general i comte de l\'Imperi, i el seu nom és gravat a l\'Arc de Triomf. L\'exèrcit encara va fallar cinc vegades més abans de passar el Sambre.'
  }
});

// The levels of the first theatre map (Flanders and the Ardennes, 1792-1794): the campaign screen (gone since 24 December 2026) drew
// them on the map in this order, with the date ribbon below. lon/lat place the stop; id is the playable level.
window.CAMP_LEVELS = Object.assign(window.CAMP_LEVELS || {}, {
  1: { id: 'c1n1', t: 'El bateig de foc', d: '23 de maig de 1792', h: 'ple dia', p: 'Philippeville', men: 20, lon: 4.54, lat: 50.2 },
  2: { id: 'c1n2', t: 'La línia de Neerwinden', d: '18 de març de 1793', h: 'del matí al vespre', p: 'Neerwinden', men: 20, lon: 5.04, lat: 50.76 },
  3: { id: 'c1n3', t: 'Esgotar el perseguidor', d: '22 de març de 1793', h: 'capvespre', p: 'Prop de Louvain', men: 20, lon: 4.7, lat: 50.88 },
  4: { id: 'c1n4', t: 'Avançada cap a Hondschoote', d: '8 de setembre de 1793', h: 'matinada', p: 'Hondschoote', men: 20, lon: 2.58, lat: 50.98 },
  5: { id: 'c1n5', t: 'La càrrega a Hondschoote', d: '8 de setembre de 1793', h: 'tarda', p: 'Hondschoote', men: 40, lon: 2.58, lat: 50.98 },
  6: { id: 'c1n6', t: 'Els carrers de Wervicq', d: '13 de setembre de 1793', h: 'matí', p: 'Wervicq', men: 20, lon: 3.04, lat: 50.77 },
  7: { id: 'c1n7', t: 'Les bardisses de Dourlers', d: '15 d\'octubre de 1793', h: 'abans de l\'alba', p: 'Dourlers', men: 20, lon: 3.93, lat: 50.18 },
  8: { id: 'c1n8', t: 'L\'amalgama', d: '5 de març de 1794', h: 'matí', p: 'Bouillon', men: 20, lon: 5.07, lat: 49.79 },
  9: { id: 'c1n9', t: 'Els reductes de Thuin', d: '10 de maig de 1794', h: '3 de la matinada', p: 'Thuin', men: 20, lon: 4.29, lat: 50.34 },
  10: { id: 'c1n10', t: 'El pont de Châtelet', d: '22 de maig de 1794', h: 'pluja', p: 'Châtelet', men: 20, lon: 4.52, lat: 50.4 }
});
