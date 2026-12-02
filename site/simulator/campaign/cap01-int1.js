// 9e Simulator · web3d prototype: the open walk to Philippeville (owner, 2 December 2026). The first walk of the
// campaign is not a road to follow but a piece of open country between the camp of the 9e and Philippeville: the
// player steers the column (W, A, S, D) along the roads or across the fields, and chooses the way. Four places hold a
// chapter of the history, told by Biberon on a card with a map: the calvary at the crossroads (the disasters of
// April), the church of Sautour (the officers who left), the windmill hill (Philippeville, seen from above) and the
// chapel in the south (who the chasseurs are). The first chapter (the war) opens at the start.
//
// The history follows docs/campanya-9e/cap01.md (Crowdy, Incomparable, essay III) and general history: the
// declaration of war of 20 April 1792, the plan of Dumouriez, the routs of Dillon and Biron on 29 April, the
// emigration of the noble officers, Philippeville (1555, 1659), the twelve battalions of chasseurs of 1788. The texts
// are Catalan, the game's source language; the English is in i18n/en.json.
//
// Coordinates are metres on the map (x east, y south). The world: { w, h, hours: [hour at the start, hour at the
// end], date, region, start: trail of the column (the head at the last point), roads, waters, houses, woods, places
// (names: banners, minimap and labels in the view), pois (chapter stops; prop: a mark beside one), signs
// (fingerposts), post (where the company halts before the guard), guard, dest (the place we go to), street (the
// village street to pass with closed files, and Biberon's word there), chapters (in order: the first opens at the
// start) }; the rest of the keys are listed at genOpen in interlude.js. A place may set lx, ly: where its name stands in the
// view (above the church, say), when that is not the middle of the place.
window.WALK_OPEN = window.WALK_OPEN || {};
window.WALK_OPEN.int1 = {
  w: 390, h: 250, hours: [11, 13], date: '22 de maig de 1792', region: 'Entre-Sambre-et-Meuse',
  start: [[2, 140.6], [38, 139.6]],
  roads: [
    { kind: 'main', pts: [[-20, 141], [30, 140], [70, 135], [110, 126], [150, 123], [168, 122], [186, 121], [213, 118.2], [245, 115], [285, 108], [318, 102], [336, 98], [352, 98]] },
    { kind: 'main', pts: [[110, 126], [112, 104], [118, 82], [124, 62], [127, 50]] },                                   // to Neuville
    { kind: 'path', pts: [[127, 50], [150, 56], [175, 61], [198, 60], [212, 59], [230, 63], [255, 74], [278, 90], [296, 106]] },   // Neuville to the Philippeville road, by the ford
    { kind: 'path', pts: [[245, 115], [250, 140], [246, 165], [239, 186], [234, 198]] },                              // to the chapel
    { kind: 'path', pts: [[64, 136.5], [63, 150], [60, 158]] }                                                         // to the farm
  ],
  waters: [{ sine: { x: 214, amp: 5, per: 23, ph: 1 }, width: 5, bridges: [[213.2, 118.2]], fords: [[212, 59]] }],   // the brook: x = x + amp·sin(y / per + ph)
  dest: 'philippeville',
  street: { pts: [[147, 122], [191, 122]], hw: 6.5, say: 'El carrer de Sautour és estret. Per un poble es passa amb les files serrades: Serrez vos rangs – Marche!' },
  houses: [
    // Sautour, along the street
    [152, 114.5, 7, 4.5, 'house'], [160, 115, 6, 4, 'house'], [178, 113.5, 7, 4.2, 'house'], [186.5, 113, 5.5, 4, 'house'],
    [151, 131, 6, 4, 'house'], [159.5, 131, 8, 4.5, 'house'], [170, 130.5, 6.5, 4, 'house'], [180.5, 130, 5, 4, 'house'],
    [168, 103, 4, 9, 'church', Math.PI / 2], [166, 143, 8, 5, 'barn', 0.15],
    // Neuville
    [118, 42, 7, 4.5, 'house', 0.1], [136, 41, 6, 4, 'house', -0.1], [124, 31, 8, 5, 'barn', 0.2], [142, 64, 6, 4, 'house', 0.25], [113, 54, 6, 4, 'house', -0.3],
    // the farm by the camp, the miller's house, the chapel
    [55, 160, 8, 5, 'house', 0.05], [71, 166, 9, 5.5, 'barn', 1.62], [226.5, 150, 6, 5, 'house', 1.5], [233, 207, 4, 7, 'church', Math.PI / 2],
    // Philippeville, within its walls
    [349, 88, 7, 4.5, 'house'], [362, 89, 6, 4, 'house'], [348.5, 108.5, 6, 4.2, 'house'], [362, 108, 7, 4.5, 'house'], [371, 98, 5, 6.5, 'house'], [357, 81.5, 4, 9, 'church', Math.PI / 2], [340, 90, 5, 4, 'house'], [340, 106.5, 5, 4, 'house']
  ],
  fort: { x: 356, y: 98, r: 25, gate: 7 },
  woods: [[55, 55, 40, 26], [95, 214, 58, 26], [172, 208, 26, 20], [298, 178, 30, 32], [300, 26, 46, 18], [205, -14, 54, 18], [-8, 214, 30, 30], [388, 200, 22, 40], [40, -12, 40, 14]],
  hills: [[168, 82, 21, 4.2]],
  mills: [{ k: 'wind', x: 170.5, y: 79, h: 0.6 }, { k: 'water', x: 220.5, y: 150, h: Math.PI / 2 }],
  hedges: [[[74, 128.5], [86, 126.2], [100, 122.5]], [[258, 120.5], [270, 118.6], [281, 114.5]], [[118, 96], [121, 84]], [[30, 147], [44, 146]]],
  places: [
    { id: 'camp', name: 'El camp del 9e', x: 22, y: 140, r: 26, k: 'place' },
    { id: 'sautour', name: 'Sautour', x: 169, y: 122, r: 28, k: 'town', lx: 168, ly: 101 },
    { id: 'neuville', name: 'Neuville', x: 127, y: 44, r: 22, k: 'town', lx: 126, ly: 32 },
    { id: 'mill', name: 'El molí de Neuville', x: 168, y: 82, r: 13, k: 'place' },
    { id: 'creu', name: 'La creu de Sautour', x: 110, y: 126, r: 9, k: 'place' },
    { id: 'capella', name: 'La capella del bosc', x: 233, y: 203, r: 15, k: 'place' },
    { id: 'rierol', name: 'El rierol', x: 213, y: 118, r: 7, k: 'place', quiet: true },
    { id: 'philippeville', name: 'Philippeville', x: 356, y: 98, r: 48, k: 'town', lx: 357, ly: 82 }
  ],
  pois: [
    { id: 'abril', x: 113.5, y: 130.5, r: 8, lure: 32, at: 'creu', prop: ['calvary', 1.5, 2.5],
      lure_t: 'Aquella creu a la cruïlla… Porta-hi la columna i t\'explico com va començar malament aquesta guerra.' },
    { id: 'oficials', x: 168, y: 115.5, r: 8, lure: 30, at: 'sautour',
      lure_t: 'L\'església de Sautour. Passant-hi per davant t\'explicaré què ha passat amb els nostres oficials.' },
    { id: 'philippeville', x: 168, y: 82, r: 12, lure: 45, at: 'mill',
      lure_t: 'Des del turó del molí es veu Philippeville. Si hi fem un tomb, t\'explico què és aquella vila.' },
    { id: 'chasseurs', x: 236, y: 196, r: 9, lure: 45, at: 'capella',
      lure_t: 'Pel camí del sud hi ha una capella. Si hi passem, t\'explico qui són els chasseurs.' }
  ],
  signs: [
    { x: 105, y: 131, to: ['neuville', 'sautour', 'philippeville', 'camp'] },
    { x: 250, y: 121, to: ['capella', 'philippeville', 'sautour'] },
    { x: 121, y: 57, to: ['neuville', 'mill', 'philippeville', 'creu'] }
  ],
  post: [316, 102.5], guard: [321, 111, -Math.PI / 2 - 0.15],
  tents: { x0: 6, x1: 42, rows: [124, 119.4, 156, 160.6] },
  fires: [[12, 131], [31, 131.5], [17, 149.5], [35, 150]],
  props: [['officerTent', 46, 125, Math.PI / 2, 3.6], ['armsStack', 24, 131, 0, 1.2], ['armsStack', 26, 149.5, 0, 1.2], ['woodpile', 41, 152, 0.3, 1.4],
    ['cart', 191, 126, 0.1, 2.6], ['sack', 192.5, 127.8, 0, 0], ['hay', 173, 145, 0.3, 1.6], ['hay', 66, 176, 0.2, 1.6], ['cart', 73, 158, 1.4, 2.4], ['woodpile', 50, 166, 0, 1.4]],
  civils: [[156, 118.6, Math.PI / 2, 'cvl'], [174.5, 126.4, -Math.PI / 2, 'cvb'], [163.5, 127.6, -Math.PI / 2, 'cvl'], [183, 117.2, Math.PI / 2, 'cvb'],
    [120.5, 47, 0.4, 'cvb'], [132, 35, 2.2, 'cvl'], [60, 165, 3.0, 'cvl'], [230, 203, -0.3, 'cvb']],
  yard: { pts: [[49, 169], [49, 181], [69, 181], [69, 172]], hens: 6, hx: 55, hy: 173 },
  pastures: [['cow', 88, 100, 4], ['sheep', 197, 90, 9], ['cow', 276, 132, 3], ['sheep', 70, 185, 7]],
  chapters: {
    guerra: {
      title: 'La guerra', when: '20 d\'abril de 1792', pose: 'biberon_assenyala',
      paras: [
        'El 20 d\'abril de 1792 França declara la guerra al «rei de Bohèmia i d\'Hongria», Francesc II d\'Àustria. A París molts creuen que serà una guerra curta.',
        'El pla és del general Dumouriez, el ministre d\'Afers Estrangers: entrar als Països Baixos austríacs, l\'actual Bèlgica, per tres llocs alhora. De Lille cap a Tournai, de Valenciennes cap a Mons i de Givet cap a Namur.',
        'Esperen que els belgues, que fa poc es van revoltar contra Àustria, s\'aixequin amb nosaltres. La columna de Givet és de l\'exèrcit de Lafayette, i la seva avantguarda és a Philippeville, una punta de França ficada en terra austríaca. Cap allà anem.'
      ],
      map: { towns: ['Lille', 'Tournai', 'Valenciennes', 'Mons', 'Givet', 'Namur', 'Brussel·les', 'Lieja', 'Philippeville', 'Maubeuge', 'Dunkerque'], here: 'Philippeville',
        arrows: [['Lille', 'Tournai', '#1f3a78', 'Dillon'], ['Valenciennes', 'Mons', '#1f3a78', 'Biron'], ['Givet', 'Namur', '#1f3a78', 'Lafayette']],
        notes: [[3.0, 50.05, 'FRANÇA', 15], [4.9, 50.95, 'PAÏSOS BAIXOS AUSTRÍACS', 13]] }
    },
    abril: {
      title: 'Els desastres d\'abril', when: '29 d\'abril de 1792', pose: 'biberon',
      paras: [
        'El 29 d\'abril la columna del general Dillon surt de Lille. Prop de Baisieux veu els austríacs, algú crida «Ens han traït!» i tothom fuig cap a Lille sense lluitar.',
        'A Lille, els seus propis soldats maten el general Dillon. El mateix dia, davant de Mons, els homes del general Biron també es desbanden i fugen cap a Valenciennes.',
        'Lafayette, que avançava des de Givet, s\'atura quan ho sap. L\'ofensiva s\'ha acabat abans de començar, i ara els austríacs ronden per la frontera.'
      ],
      map: { towns: ['Lille', 'Baisieux', 'Tournai', 'Valenciennes', 'Quiévrain', 'Mons', 'Givet', 'Namur', 'Philippeville'], here: 'Philippeville',
        arrows: [['Lille', 'Baisieux', '#1f3a78', 'Dillon'], ['Baisieux', 'Lille', '#b3261e', '', true], ['Valenciennes', 'Mons', '#1f3a78', 'Biron'], ['Mons', 'Valenciennes', '#b3261e', '', true],
          ['Givet', [4.92, 50.3], '#1f3a78', 'Lafayette s\'atura']],
        crosses: ['Baisieux', [3.86, 50.43]], ext: [2.85, 5.15, 49.95, 50.78] }
    },
    oficials: {
      title: 'Els oficials que se\'n van', when: 'maig de 1792', pose: 'biberon',
      paras: [
        'Molts oficials de l\'exèrcit eren nobles. Des de 1789 n\'han emigrat milers: no volen servir la Revolució, i molts s\'apleguen a Coblença, a l\'altra banda del Rin, a l\'exèrcit dels prínceps.',
        'Fa tres setmanes, set oficials nobles del 9e se\'n van anar cap als austríacs. Ara manen els que s\'han quedat, i a tot l\'exèrcit hi ha sergents que passen a oficials.',
        'Per això tothom s\'ho mira tot: qui mana i si s\'hi pot confiar. Un batalló que confia en els seus oficials no fuig com a Lille.'
      ],
      map: { towns: ['Philippeville', 'Namur', 'Lieja', 'Brussel·les', 'Lille', 'Maastricht'], here: 'Philippeville',
        arrows: [['Philippeville', [6.0, 50.42], '#7b4a8a', 'cap a Coblença', true]],
        notes: [[5.75, 50.15, 'COBLENÇA →', 12, '#7b4a8a']], ext: [2.6, 6.1, 49.7, 51.1] }
    },
    philippeville: {
      title: 'Philippeville', when: 'des del turó del molí', pose: 'biberon_assenyala',
      paras: [
        'Allà, a l\'est, les muralles de Philippeville. L\'emperador Carles V la va fer construir el 1555, quan els francesos li van prendre Mariembourg, i li va posar el nom del seu fill, Felip.',
        'El 1659, amb la Pau dels Pirineus, va passar a França, i Vauban en va refer les muralles. És una punta de França ficada entre terres austríaques.',
        'Ara hi acampa l\'avantguarda de Lafayette, al comandament del general Gouvion. Demà, 23 de maig, 4.000 homes sortiran a buscar farratge cap a Florennes i Hemptinne, i nosaltres hi anirem.'
      ],
      map: { towns: ['Philippeville', 'Mariembourg', 'Givet', 'Dinant', 'Namur', 'Charleroi', 'Florennes', 'Walcourt', 'Maubeuge'], here: 'Philippeville',
        arrows: [['Philippeville', 'Florennes', '#1f3a78', 'demà: farratge']], ext: [4.12, 5.02, 50.0, 50.44],
        notes: [[4.18, 50.03, 'FRANÇA', 13], [4.75, 50.4, 'terra austríaca', 12]] }
    },
    chasseurs: {
      title: 'Qui som: els chasseurs', when: '1788–1792', pose: 'biberon_somriu',
      paras: [
        'El 1788 el rei va crear dotze batallons de chasseurs a peu, cadascun amb el nom d\'una província. Nosaltres érem els Chasseurs des Cévennes.',
        'El 1791 els van posar número: ara som el 9e bataillon de chasseurs. Portem casaca verda i casc de cuir, i no la casaca blanca de la infanteria de línia.',
        'Som infanteria lleugera: anem per davant de l\'exèrcit, ens escampem en guerrilla i tirem a cobert. Però també sabem formar en línia, com la resta.'
      ],
      list: { title: 'Els dotze batallons de 1788', mark: 8, items: ['Chasseurs royaux de Provence', 'Chasseurs royaux du Dauphiné', 'Chasseurs royaux corses', 'Chasseurs corses',
        'Chasseurs cantabres', 'Chasseurs bretons', 'Chasseurs d\'Auvergne', 'Chasseurs des Vosges', 'Chasseurs des Cévennes', 'Chasseurs du Gévaudan', 'Chasseurs des Ardennes', 'Chasseurs du Roussillon'] }
    }
  }
};
