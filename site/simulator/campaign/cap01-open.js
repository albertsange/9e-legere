// 9e Simulator · web3d prototype: the open walks of campaign chapter I after the first (owner, 2 December 2026: "Sí,
// fes-los"). Each walk between two levels is a piece of open country like the walk to Philippeville
// (campaign/cap01-int1.js): the player steers the column (W, A, S, D) and chooses the way; the village street is passed
// with closed files; Biberon tells the history in chapters with a map or a list, one at the start and three at
// places of the country (◆ on the compass and the minimap). The keys are those of cap01-int1.js; interlude.js
// (genOpen) builds the houses of every street, the camps, the bridges and fords where a road meets a water, and the
// fields.
//
// The history follows docs/campanya-9e/cap01.md (Crowdy, Incomparable, essays III and IV) and general history:
// Valmy, Jemappes, the death of the king, Aldenhoven and Neerwinden (1792–1793); the defection of Dumouriez, the levée
// en masse, Hondschoote, the Lys, Wattignies (1793); the amalgame and the Sambre (1794). Biberon tells only what was
// known on the day of the walk. The texts are Catalan; the English is in i18n/en.json.
(() => {
  const P = Math.PI, O = window.WALK_OPEN = window.WALK_OPEN || {};
  const say = v => 'El carrer de ' + v + ' és estret. Per un poble es passa amb les files serrades: Serrez vos rangs – Marche!';

  // ---- w2 · Tirlemont to the camp of Le Veneur's division, 17 March 1793 ----
  O.w2 = {
    w: 380, h: 240, hours: [13, 32], date: '17 de març de 1793', region: 'Brabant',
    start: [[2, 120], [38, 120]], dest: 'camp',
    roads: [
      { kind: 'main', pts: [[-20, 120], [30, 120], [60, 118], [95, 110], [130, 104], [176, 104], [200, 108], [230, 118], [262, 124], [300, 121], [330, 115], [350, 112], [400, 108]] },
      { kind: 'path', pts: [[95, 110], [104, 88], [114, 70]] },                                                    // to the windmill
      { kind: 'path', pts: [[60, 118], [66, 150], [80, 178], [110, 186], [160, 184], [219, 176], [250, 160], [262, 124]] }   // by Bost and the ford
    ],
    waters: [{ pts: [[206, -20], [212, 40], [207, 80], [216, 114], [221, 150], [217, 200], [221, 270]], width: 5 }],
    streets: [{ pts: [[8, 120], [44, 120]] }, { pts: [[130, 104], [176, 104]] }, { pts: [[96, 182.3], [130, 185.2]] }],
    street: { pts: [[130, 104], [176, 104]], hw: 6.5, say: say('Wommersom') },
    houses: [[153, 86, 4, 9, 'church', P / 2], [44, 133, 8, 5, 'barn', 0.1], [229, 152, 6, 5, 'house', 1.5], [112, 200, 8, 5, 'barn', 0.05]],
    hills: [[118, 58, 20, 4.2]],
    mills: [{ k: 'wind', x: 121, y: 54, h: 0.4 }, { k: 'water', x: 222.5, y: 150, h: P / 2 }],
    woods: [[60, 36, 32, 16], [175, 218, 40, 16], [300, 36, 44, 18], [318, 204, 34, 22], [20, 212, 26, 18], [250, 60, 18, 14]],
    hedges: [[[62, 100], [80, 97], [92, 93]], [[240, 132], [252, 136]]],
    camps: [{ x: 342, y: 128, cols: 6, rows: 4 }, { x: 296, y: 78, cols: 7, rows: 2 }],
    props: [['armsStack', 368, 124, 0, 1.2], ['cart', 285, 132, 0.2, 2.4], ['hay', 48, 140, 0.3, 1.6], ['woodpile', 168, 116, 0, 1.4]],
    pastures: [['cow', 88, 150, 4], ['sheep', 175, 60, 8], ['cow', 285, 172, 3]],
    places: [
      { id: 'tirlemont', name: 'Tirlemont', x: 22, y: 120, r: 26, k: 'town', lx: 22, ly: 108 },
      { id: 'wommersom', name: 'Wommersom', x: 153, y: 104, r: 28, k: 'town', lx: 153, ly: 84 },
      { id: 'moli', name: 'El molí de Wommersom', x: 118, y: 58, r: 13, k: 'place' },
      { id: 'bost', name: 'Bost', x: 110, y: 186, r: 22, k: 'town' },
      { id: 'creu', name: 'La creu del camí', x: 262, y: 124, r: 9, k: 'place' },
      { id: 'camp', name: 'Camp de la divisió Le Veneur', x: 345, y: 118, r: 40, k: 'place', lx: 352, ly: 138 }
    ],
    pois: [
      { id: 'valmy', x: 116, y: 62, r: 11, lure: 45, at: 'moli', lure_t: 'Aquell molí dalt del turó em recorda un altre molí, el de Valmy. Si hi pugem, t\'ho explico.' },
      { id: 'rei', x: 153, y: 98, r: 8, lure: 30, at: 'wommersom', lure_t: 'L\'església de Wommersom. Passant-hi per davant t\'explicaré què li ha passat al rei.' },
      { id: 'coburg', x: 262, y: 128, r: 8, lure: 34, at: 'creu', prop: ['calvary', 2, 3], lure_t: 'A la creu del camí t\'explico per què l\'exèrcit torna a recular.' }
    ],
    signs: [{ x: 92, y: 114, to: ['moli', 'wommersom', 'camp', 'tirlemont'] }, { x: 57, y: 123, to: ['bost', 'wommersom', 'tirlemont'] }, { x: 266, y: 119, to: ['camp', 'bost', 'wommersom'] }],
    post: [328, 115.5], guard: [333, 124.5, -P / 2 - 0.1],
    chapters: {
      any: { title: 'Un any de guerra', when: 'de maig de 1792 a març de 1793', pose: 'biberon',
        paras: ['Ha passat gairebé un any des de Philippeville. Aquell dia de maig els austríacs ens van sorprendre al bosc, i el 9e va cobrir dues hores la retirada del general Gouvion. Hi van morir el lieutenant-colonel Saint-Sauveur i el capità Dupin.',
          'A l\'estiu els prussians i els austríacs van entrar a França. Al setembre els vam aturar a Valmy, i al novembre Dumouriez va guanyar a Jemappes i vam entrar a Bèlgica: Brussel·les, Lieja, Anvers.',
          'Aquest hivern tot ha canviat. Els austríacs han tornat, i ara som a Tirlemont, a punt per a una gran batalla.'],
        map: { towns: ['Philippeville', 'Valmy', 'Valenciennes', 'Jemappes', 'Brussel·les', 'Lieja', 'Anvers', 'Tirlemont', 'Namur'], here: 'Tirlemont', ext: [2.6, 6.2, 48.9, 51.35],
          arrows: [['Valenciennes', 'Jemappes', '#1f3a78'], ['Jemappes', 'Brussel·les', '#1f3a78', 'novembre de 1792'], ['Brussel·les', 'Lieja', '#1f3a78'], ['Brussel·les', 'Anvers', '#1f3a78']],
          notes: [[3.3, 49.35, 'FRANÇA', 15]] } },
      valmy: { title: 'Valmy i la República', when: 'setembre de 1792', pose: 'biberon_assenyala',
        paras: ['Al setembre els prussians del duc de Brunswick van entrar a França per l\'est. Van prendre Longwy i Verdun, i el camí de París semblava obert.',
          'El 20 de setembre, al turó del molí de Valmy, els van esperar els exèrcits de Dumouriez i de Kellermann. Hi va haver un gran canoneig, i els prussians no van gosar atacar.',
          'L\'endemà, a París, la Convenció va abolir la monarquia. Pocs dies després els prussians se\'n tornaven, i la República tenia la seva primera victòria.'],
        map: { towns: ['Longwy', 'Verdun', 'Valmy', 'Reims', 'Sedan', 'Mézières'], here: 'Valmy', ext: [3.7, 6.1, 48.75, 49.95],
          arrows: [['Longwy', 'Verdun', '#b3261e', 'Brunswick'], ['Verdun', 'Valmy', '#b3261e']], crosses: [], notes: [[4.3, 49.85, 'FRANÇA', 13]] } },
      rei: { title: 'La mort del rei', when: '21 de gener de 1793', pose: 'biberon',
        paras: ['El rei Lluís XVI va ser jutjat per la Convenció per traïció a la nació. El 21 de gener el van guillotinar a París, a la plaça de la Revolució.',
          'Els reis d\'Europa s\'hi han girat en contra. L\'1 de febrer la Convenció va declarar la guerra a Anglaterra i a Holanda, i al març també a Espanya.',
          'Ara la República lluita contra mitja Europa. Per això calen tants homes: al febrer la Convenció en va demanar 300.000 més.'],
        list: { title: 'En guerra amb la República (març de 1793)', mark: -1, items: ['Àustria (abril de 1792)', 'Prússia (juliol de 1792)', 'Sardenya (setembre de 1792)', 'Gran Bretanya (febrer de 1793)', 'Holanda (febrer de 1793)', 'Espanya (març de 1793)'] } },
      coburg: { title: 'Coburg torna', when: 'març de 1793', pose: 'biberon_assenyala',
        paras: ['Al febrer Dumouriez va entrar a Holanda, i mentrestant els nostres assetjaven Maastricht. Però l\'1 de març els austríacs del príncep de Coburg van passar el Roer i ens van sorprendre a Aldenhoven.',
          'Vam haver d\'aixecar el setge de Maastricht i deixar Lieja. Dumouriez va tornar d\'Holanda per refer l\'exèrcit.',
          'Ahir vam recuperar Tirlemont. Ara Coburg és darrere la Petite Gette, a Neerwinden, i Dumouriez vol la gran batalla. Demà.'],
        map: { towns: ['Breda', 'Anvers', 'Maastricht', 'Aldenhoven', 'Lieja', 'Tirlemont', 'Neerwinden', 'Brussel·les', 'Lovaina'], here: 'Tirlemont', ext: [3.9, 6.6, 50.5, 51.75],
          arrows: [['Anvers', 'Breda', '#1f3a78', 'Dumouriez'], ['Aldenhoven', 'Maastricht', '#b3261e', 'Coburg'], ['Lieja', 'Tirlemont', '#1f3a78', '', true]], crosses: ['Aldenhoven'] } }
    }
  };

  // ---- w3 · the retreat from Neerwinden, the rearguard before Louvain, 22 March 1793 ----
  O.w3 = {
    w: 380, h: 240, hours: [19, 20.5], date: '22 de març de 1793', region: 'Brabant',
    start: [[378, 128], [342, 128]], dest: 'rere',
    roads: [
      { kind: 'main', pts: [[400, 128], [350, 128], [310, 124], [280, 116], [252, 114], [206, 114], [180, 120], [150, 126], [120, 130], [100, 128], [70, 121], [40, 116], [-20, 112]] },
      { kind: 'path', pts: [[310, 124], [318, 150], [300, 184], [270, 196], [200, 198], [150, 196], [110, 176], [100, 128]] },   // by Roosbeek and the ford
      { kind: 'path', pts: [[280, 116], [288, 90], [298, 66]] }                                                              // to the windmills
    ],
    waters: [{ pts: [[146, -20], [150, 40], [143, 90], [152, 126], [146, 170], [152, 200], [148, 270]], width: 5 }],
    streets: [{ pts: [[252, 114], [206, 114]] }, { pts: [[300, 184], [270, 196]] }],
    street: { pts: [[252, 114], [206, 114]], hw: 6.5, say: say('Boutersem') },
    houses: [[229, 96, 4, 9, 'church', P / 2], [196, 136, 8, 5, 'barn', 0.3], [130, 150, 6, 5, 'house', 1.6], [330, 140, 8, 5, 'barn', 0.1]],
    hills: [[300, 60, 20, 4.5]],
    mills: [{ k: 'wind', x: 304, y: 56, h: 2.2 }, { k: 'wind', x: 120, y: 202, h: 1.2 }],
    woods: [[70, 40, 40, 18], [210, 40, 30, 14], [40, 196, 32, 22], [350, 200, 28, 20], [370, 50, 20, 22]],
    hedges: [[[330, 118], [342, 120]], [[160, 108], [176, 112]]],
    fires: [[30, 98], [48, 96], [22, 134], [44, 136]],
    props: [['armsStack', 38, 99, 0.4, 1.2], ['armsStack', 34, 136, 0, 1.2], ['cart', 88, 140, 0.4, 2.4], ['cart', 360, 140, 3.0, 2.4], ['barrels', 340, 117, 0, 1.0], ['hay', 196, 146, 0.3, 1.6]],
    pastures: [['cow', 260, 150, 3], ['sheep', 70, 160, 7]],
    places: [
      { id: 'neer', name: 'El camí de Neerwinden', x: 362, y: 128, r: 22, k: 'place' },
      { id: 'boutersem', name: 'Boutersem', x: 229, y: 114, r: 28, k: 'town', lx: 229, ly: 94 },
      { id: 'molins', name: 'Els molins', x: 300, y: 60, r: 13, k: 'place' },
      { id: 'roosbeek', name: 'Roosbeek', x: 282, y: 192, r: 22, k: 'town' },
      { id: 'creu', name: 'La creu de Lovaina', x: 100, y: 128, r: 9, k: 'place' },
      { id: 'rere', name: 'La rereguarda', x: 40, y: 116, r: 34, k: 'place', lx: 36, ly: 100 }
    ],
    pois: [
      { id: 'voluntaris', x: 229, y: 108, r: 8, lure: 30, at: 'boutersem', lure_t: 'L\'església de Boutersem. Al davant t\'explicaré per què l\'exèrcit es buida.' },
      { id: 'cavalleria', x: 298, y: 64, r: 11, lure: 40, at: 'molins', lure_t: 'Des del turó dels molins es veu tota la plana que deixem enrere. Hi pugem?' },
      { id: 'lovaina', x: 104, y: 133, r: 8, lure: 34, at: 'creu', prop: ['calvary', 1.5, 3], lure_t: 'A la creu del camí t\'explico on anem i què passa a l\'exèrcit.' }
    ],
    signs: [{ x: 314, y: 119, to: ['roosbeek', 'boutersem', 'molins'] }, { x: 104, y: 123, to: ['rere', 'roosbeek', 'boutersem'] }],
    post: [66, 120.5], guard: [60, 129.5, -P / 2 + 0.1],
    chapters: {
      neerwinden: { title: 'Neerwinden', when: '18 de març de 1793', pose: 'biberon',
        paras: ['A Neerwinden el 9e va prendre el túmul de Middelwinden pel flanc. Hi van caure 250 austríacs, i ens vam quedar molts cavalls.',
          'Però a l\'altra ala, la del general Miranda, els nostres van recular. Al vespre els austríacs van recuperar Overwinden, i Dumouriez va perdre la batalla.',
          'Des d\'aleshores l\'exèrcit recula. Ahir va fer cara davant de Lovaina i avui continua la retirada; nosaltres en guardem la cua.'],
        map: { towns: ['Neerwinden', 'Tirlemont', 'Boutersem', 'Lovaina', 'Brussel·les', 'Lieja', 'Namur'], here: 'Boutersem', ext: [4.2, 5.75, 50.4, 51.05],
          arrows: [['Neerwinden', 'Tirlemont', '#b3261e', '', true], ['Tirlemont', 'Lovaina', '#b3261e', '', true], ['Lieja', 'Neerwinden', '#5b5b5b', 'Coburg']], crosses: ['Neerwinden'] } },
      voluntaris: { title: 'Els voluntaris se\'n van', when: 'març de 1793', pose: 'biberon',
        paras: ['L\'exèrcit té dues meitats: els batallons vells, com el nostre, i els batallons de voluntaris nacionals que es van allistar el 1791 i el 1792.',
          'Molts voluntaris es van allistar per una sola campanya. Ara diuen que el seu temps s\'ha acabat i se\'n tornen a casa, i després d\'una derrota encara en marxen més.',
          'Un batalló que es buida no aguanta la línia. Per això la rereguarda la fan els batallons vells: nosaltres no ens movem si no ens ho manen.'],
        list: { title: 'L\'exèrcit de 1793', mark: 1, items: ['Infanteria de línia: soldats de carrera, casaca blanca', 'Infanteria lleugera: els chasseurs, casaca verda', 'Voluntaris nacionals: casaca blava', 'Cavalleria i artilleria'] } },
      cavalleria: { title: 'La cavalleria que ens segueix', when: 'des del turó dels molins', pose: 'biberon_assenyala',
        paras: ['Mira la plana que deixem enrere. Per allà vénen els hússars i els chevau-légers austríacs: cavalleria lleugera, ràpida, que cau sobre qui es queda enrere.',
          'Una columna pel camí no pot fer foc: només les primeres files veuen l\'enemic. Si la cavalleria ens hi agafa, ens trinxa.',
          'Per això la rereguarda marxa sempre en ordre i a punt. A una veu formem en línia, i rebem els cavalls amb foc i baioneta.'],
        list: { title: 'Com es fa una rereguarda', mark: -1, items: ['Marxar en ordre, sense deixar ningú enrere', 'Els tiradors vigilen els flancs', 'Si ve la cavalleria: alto, i en línia', 'Foc a pocs passos, baionetes calades', 'Tornar a marxar quan s\'aturen'] } },
      lovaina: { title: 'Cap a Lovaina', when: '22 de març de 1793', pose: 'biberon',
        paras: ['Lovaina és a prop. És una vila d\'estudiants, amb una universitat molt antiga, i l\'exèrcit hi ha de passar el riu Dijle.',
          'Corre la veu que Dumouriez parla amb els austríacs. Diuen que vol una treva per sortir de Bèlgica sense més batalles.',
          'Mentrestant la rereguarda ha d\'aguantar. Aquesta nit acamparem aquí, i si la cavalleria austríaca ve, la rebrem.'],
        map: { towns: ['Lovaina', 'Brussel·les', 'Boutersem', 'Tirlemont', 'Anvers', 'Malines'], here: 'Boutersem', ext: [4.05, 5.15, 50.6, 51.25],
          arrows: [['Boutersem', 'Lovaina', '#1f3a78'], ['Lovaina', 'Brussel·les', '#1f3a78', 'l\'exèrcit', true]] } }
    }
  };

  // ---- w4 · Cassel to the camp of Houchard's army, the night of 7 to 8 September 1793 ----
  O.w4 = {
    w: 400, h: 250, hours: [21, 29.5], date: '7 de setembre de 1793', region: 'Flandes marítim',
    start: [[2, 190], [38, 186]], dest: 'camp', crops: ['flax', 'plain', 'green', 'rye'],
    roads: [
      { kind: 'main', pts: [[-20, 192], [40, 186], [80, 176], [120, 160], [150, 150], [190, 146], [236, 146], [262, 140], [300, 124], [330, 112], [360, 106], [420, 100]] },
      { kind: 'path', pts: [[80, 176], [84, 130], [98, 90], [112, 68], [160, 58], [220, 58], [268, 62], [300, 82], [330, 112]] },   // by Oost-Cappel
      { kind: 'path', pts: [[236, 146], [240, 180], [232, 206]] }                                                                // to the windmill
    ],
    waters: [{ pts: [[272, -20], [272, 270]], width: 6, canal: true }],
    streets: [{ pts: [[190, 146], [236, 146]] }, { pts: [[112, 68], [150, 60.1]] }, { pts: [[6, 189.4], [36, 186.4]] }],
    street: { pts: [[190, 146], [236, 146]], hw: 6.5, say: say('Rexpoëde') },
    houses: [[213, 128, 4, 9, 'church', P / 2], [176, 168, 8, 5, 'barn', 0.1], [60, 210, 8, 5, 'house', 0.2]],
    hills: [[22, 196, 34, 5], [120, 118, 8, 1.6], [232, 214, 9, 1.8], [340, 176, 8, 1.6]],
    mills: [{ k: 'wind', x: 120, y: 117, h: 0.5 }, { k: 'wind', x: 233, y: 214, h: 2.1 }, { k: 'wind', x: 340, y: 175, h: 1.0 }],
    woods: [[160, 24, 30, 12], [370, 214, 26, 18], [180, 226, 30, 12]],
    hedges: [[[290, 140], [306, 134]], [[150, 166], [168, 162]]],
    camps: [{ x: 362, y: 120, cols: 5, rows: 4 }, { x: 300, y: 50, cols: 6, rows: 2 }],
    props: [['armsStack', 370, 116, 0.3, 1.2], ['cart', 252, 158, 1.2, 2.4], ['barrels', 200, 160, 0, 1.0]],
    pastures: [['cow', 60, 140, 4], ['sheep', 190, 92, 8], ['cow', 330, 210, 3]],
    places: [
      { id: 'cassel', name: 'Cassel', x: 20, y: 190, r: 26, k: 'town', lx: 20, ly: 176 },
      { id: 'rexpoede', name: 'Rexpoëde', x: 213, y: 146, r: 28, k: 'town', lx: 213, ly: 126 },
      { id: 'oost', name: 'Oost-Cappel', x: 118, y: 66, r: 22, k: 'town' },
      { id: 'moli', name: 'El molí de Rexpoëde', x: 232, y: 214, r: 12, k: 'place' },
      { id: 'canal', name: 'El canal', x: 272, y: 138, r: 8, k: 'place', quiet: true },
      { id: 'camp', name: 'Camp de l\'exèrcit de Houchard', x: 368, y: 112, r: 38, k: 'place', lx: 372, ly: 132 }
    ],
    pois: [
      { id: 'llevada', x: 213, y: 140, r: 8, lure: 30, at: 'rexpoede', lure_t: 'L\'església de Rexpoëde. Al davant t\'explicaré per què ara som tants.' },
      { id: 'dunkerque', x: 120, y: 74, r: 10, lure: 40, at: 'oost', lure_t: 'Pel camí del nord, a Oost-Cappel, et puc explicar què passa a Dunkerque.' },
      { id: 'houchard', x: 232, y: 206, r: 9, lure: 34, at: 'moli', lure_t: 'Aquell molí… Si hi passem, t\'explico què hem fet aquests dos últims dies.' }
    ],
    signs: [{ x: 76, y: 180, to: ['oost', 'rexpoede', 'cassel'] }, { x: 240, y: 152, to: ['moli', 'camp', 'rexpoede'] }, { x: 324, y: 118, to: ['camp', 'oost', 'rexpoede'] }],
    post: [346, 109], guard: [350, 117.5, -P / 2 - 0.15],
    chapters: {
      segond: { title: 'La traïció de Dumouriez', when: 'abril de 1793', pose: 'biberon',
        paras: ['Aquell 22 de març, prop de Lovaina, el 9e va tenir 55 baixes. L\'exèrcit va sortir de Bèlgica, i Dumouriez es va girar contra la República.',
          'El 5 d\'abril Dumouriez es va passar als austríacs, i el nostre cap, Segond, se\'n va anar amb ell. Abans va intentar endur-se el tresor de l\'exèrcit, dos milions en monedes, que el batalló guardava a Fresnes.',
          'Els granaders del 47e van arribar primer i el van posar a recer. El batalló es va quedar amb la República, i aquest estiu hem marxat fins a Flandes.'],
        map: { towns: ['Lovaina', 'Mons', 'Fresnes', 'Valenciennes', 'Lille', 'Cassel', 'Dunkerque'], here: 'Cassel', ext: [2.1, 4.95, 50.2, 51.15],
          arrows: [['Lovaina', 'Fresnes', '#1f3a78', 'retirada', true], ['Fresnes', 'Mons', '#b3261e'], ['Valenciennes', 'Cassel', '#1f3a78', 'cap a Flandes']] } },
      llevada: { title: 'La llevada en massa', when: '23 d\'agost de 1793', pose: 'biberon_assenyala',
        paras: ['La República té enemics a totes les fronteres, i a dins hi ha revoltes, com la de la Vendée. Els soldats no arriben.',
          'El 23 d\'agost la Convenció va decretar la llevada en massa: fins que els enemics siguin fora de la República, tots els francesos queden al servei dels exèrcits.',
          'Els joves solters van al front, i la resta treballa per a ells. Aviat tindrem més homes que mai, però caldrà ensenyar-los l\'ofici.'],
        list: { title: 'El decret de la llevada en massa', mark: -1, items: ['Els joves: al combat', 'Els casats: forjar armes i portar queviures', 'Les dones: tendes, roba i hospitals', 'Els infants: fer benes de la roba vella', 'Els vells: a les places, encoratjar els soldats'] } },
      dunkerque: { title: 'El setge de Dunkerque', when: 'setembre de 1793', pose: 'biberon_assenyala',
        paras: ['Al nord hi ha el mar i Dunkerque. El duc de York, fill del rei d\'Anglaterra, l\'assetja des de finals d\'agost amb els anglesos i els hannoverians.',
          'Si la pren, els anglesos tindran un port a aquest costat del mar. Per cobrir el setge, el mariscal Freytag guarda el sud amb els hannoverians, al voltant d\'Hondschoote.',
          'Entre York i Freytag hi ha els Moëres, un pantà que s\'ha inundat. Cada exèrcit queda sol a la seva banda.'],
        map: { towns: ['Dunkerque', 'Bergues', 'Hondschoote', 'Furnes', 'Rexpoëde', 'Cassel', 'Poperinghe'], here: 'Rexpoëde', ext: [2.15, 2.95, 50.75, 51.15],
          arrows: [['Furnes', 'Dunkerque', '#b3261e', 'York']], notes: [[2.53, 51.035, 'els Moëres', 11, '#5b7a6a'], [2.3, 51.1, 'MAR DEL NORD', 11, '#4b6a70']] } },
      houchard: { title: 'Houchard ve a Dunkerque', when: '6 i 7 de setembre de 1793', pose: 'biberon',
        paras: ['El general Houchard comanda ara l\'Exèrcit del Nord, i ha reunit tot el que ha pogut per salvar Dunkerque.',
          'El 6 de setembre vam lluitar a Poperinghe i vam passar l\'Yser per Oost-Cappel. Aquella nit, a Rexpoëde, el mariscal Freytag va caure ferit i pres, encara que els seus el van recuperar.',
          'Ahir vam atacar Hondschoote i no la vam poder prendre. Demà hi tornem, però per on no ens esperen.'],
        map: { towns: ['Cassel', 'Poperinghe', 'Oost-Cappel', 'Rexpoëde', 'Hondschoote', 'Bergues', 'Dunkerque'], here: 'Rexpoëde', ext: [2.25, 2.95, 50.75, 51.1],
          arrows: [['Cassel', 'Poperinghe', '#1f3a78', '6 de setembre'], ['Poperinghe', 'Oost-Cappel', '#1f3a78'], ['Oost-Cappel', 'Hondschoote', '#1f3a78']] } }
    }
  };

  // ---- w5 · from the marsh to the attack on Hondschoote, 8 September 1793 ----
  O.w5 = {
    w: 390, h: 250, hours: [6.5, 16], date: '8 de setembre de 1793', region: 'Flandes marítim',
    start: [[2, 205], [38, 193]], dest: 'hondschoote', crops: ['flax', 'plain', 'green', 'rye'],
    roads: [
      { kind: 'main', pts: [[-20, 211], [40, 192], [90, 176], [130, 160], [166, 150], [212, 150], [240, 146], [275, 132], [310, 118], [345, 110], [372, 106], [420, 102]] },
      { kind: 'path', pts: [[166, 150], [150, 110], [132, 80], [128, 66]] },                                       // to the windmill by the canal
      { kind: 'path', pts: [[90, 176], [130, 210], [190, 220], [250, 214], [290, 196], [300, 160], [310, 118]] }      // by the farms of the south
    ],
    waters: [{ pts: [[330, -20], [300, 80], [262, 170], [240, 270]], width: 6, canal: true }, { pts: [[-20, 50], [120, 50], [250, 42], [420, 30]], width: 6, canal: true }],
    marsh: [[[0, 120], [60, 128], [84, 150], [72, 172], [40, 182], [0, 190]], [[0, 222], [50, 206], [90, 214], [96, 250], [0, 250]]],
    streets: [{ pts: [[166, 150], [212, 150]] }, { pts: [[364, 107.2], [392, 104.3]] }],
    street: { pts: [[166, 150], [212, 150]], hw: 6.5, say: say('Killem') },
    houses: [[189, 132, 4, 9, 'church', P / 2], [168, 178, 8, 5, 'barn', 0.05], [214, 232, 8, 5, 'house', 0.1], [356, 82, 5, 10, 'church', P / 2], [370, 86, 7, 5, 'house', 0.1]],
    hills: [[130, 64, 9, 1.8], [250, 100, 8, 1.6]],
    mills: [{ k: 'wind', x: 131, y: 63, h: 0.3 }, { k: 'wind', x: 250, y: 99, h: 2.0 }],
    woods: [[340, 210, 28, 16], [180, 20, 30, 10]],
    hedges: [[[230, 160], [246, 156]], [[100, 186], [116, 192]]],
    props: [['armsStack', 330, 100, 0, 1.2], ['armsStack', 336, 99, 0.4, 1.2], ['armsStack', 342, 98, -0.2, 1.2], ['cart', 300, 100, 0.3, 2.4], ['barrels', 225, 136, 0, 1.0], ['hay', 168, 190, 0.3, 1.6]],
    pastures: [['cow', 200, 90, 4], ['sheep', 260, 230, 7]],
    places: [
      { id: 'panta', name: 'El pantà', x: 30, y: 190, r: 28, k: 'place' },
      { id: 'killem', name: 'Killem', x: 189, y: 150, r: 28, k: 'town', lx: 189, ly: 130 },
      { id: 'moli', name: 'El molí del canal', x: 130, y: 64, r: 12, k: 'place' },
      { id: 'masos', name: 'Els masos del sud', x: 200, y: 222, r: 24, k: 'place' },
      { id: 'creu', name: 'La creu d\'Hondschoote', x: 300, y: 122, r: 9, k: 'place' },
      { id: 'hondschoote', name: 'Hondschoote', x: 372, y: 96, r: 34, k: 'town', lx: 360, ly: 80 }
    ],
    pois: [
      { id: 'hannover', x: 130, y: 72, r: 10, lure: 40, at: 'moli', lure_t: 'Des del molí del canal es veuen les seves línies. Hi anem i t\'explico qui són?' },
      { id: 'estacada', x: 189, y: 144, r: 8, lure: 30, at: 'killem', lure_t: 'L\'església de Killem. Al davant t\'explicaré què ens espera a la vila.' },
      { id: 'mar', x: 296, y: 127, r: 8, lure: 34, at: 'creu', prop: ['calvary', -1.5, 3], lure_t: 'A la creu del camí t\'explico per què tot depèn d\'Hondschoote.' }
    ],
    signs: [{ x: 162, y: 144, to: ['moli', 'hondschoote', 'killem'] }, { x: 94, y: 182, to: ['masos', 'killem', 'panta'] }],
    post: [338, 111.5], guard: [341, 120, -P / 2 - 0.15],
    chapters: {
      panta: { title: 'A través del pantà', when: '8 de setembre de 1793, matí', pose: 'biberon_somriu',
        paras: ['Ho hem fet, chasseur. Mentre la divisió atacava Hondschoote de front, el 9e ha passat pel pantà i ha caigut sobre el flanc esquerre dels hannoverians.',
          'Ningú no ens esperava per allà. Hem netejat els piquets amb la baioneta, sense disparar, i ara els seus canons han de mirar a dues bandes.',
          'Ara anem a reunir-nos amb la divisió davant de la vila. Aquesta tarda serà la de veritat.'],
        map: { towns: ['Hondschoote', 'Killem', 'Rexpoëde', 'Oost-Cappel'], here: 'Killem', ext: [2.44, 2.68, 50.915, 51.0],
          arrows: [['Rexpoëde', 'Hondschoote', '#1f3a78', 'la divisió'], [[2.5, 50.935], [2.565, 50.968], '#2f7a3a', 'el 9e pel pantà']] } },
      hannover: { title: 'Qui són els hannoverians', when: 'Flandes, 1793', pose: 'biberon',
        paras: ['Hannover és un electorat d\'Alemanya. El seu elector és Jordi III, que també és rei d\'Anglaterra, i per això els seus soldats lluiten amb els anglesos.',
          'Són soldats de professió, ben ensinistrats, i van de vermell com els anglesos. Des que Freytag va caure ferit, els comanda el general Wallmoden.',
          'Són bons, però pocs per a tanta línia. Han hagut d\'escampar-se pels pobles i els pantans, i això els fa febles a les puntes.'],
        list: { title: 'L\'exèrcit del duc de York', mark: 1, items: ['Anglesos', 'Hannoverians', 'Hessians', 'Austríacs'] } },
      estacada: { title: 'L\'estacada d\'Hondschoote', when: 'aquesta tarda', pose: 'biberon_assenyala',
        paras: ['Hondschoote és una vila rica de teixidors, amb un ajuntament i un campanar alt. Els hannoverians l\'han tancada amb una estacada i trinxeres.',
          'Tenen canons als dos flancs. Qui ataca de front rep foc de tres bandes, i per això les columnes hi han de córrer sense aturar-se.',
          'Nosaltres, els chasseurs, anirem davant, escampats, tirant als artillers. Quan els canons callin, la columna entrarà.'],
        list: { title: 'Com s\'ataca una estacada', mark: -1, items: ['Els tiradors s\'acosten a cobert i fan callar els canons', 'La columna corre sense aturar-se a carregar', 'Les destrals obren pas entre els troncs', 'La línia entra i neteja la trinxera'] } },
      mar: { title: 'Tallar el camí del mar', when: 'setembre de 1793', pose: 'biberon_assenyala',
        paras: ['York és davant de Dunkerque, amb el mar a l\'esquena. El camí que l\'uneix amb Bèlgica passa per Furnes, al nord d\'Hondschoote.',
          'Si Hondschoote cau, podem arribar a Furnes i tancar-lo entre el mar, els pantans i nosaltres. Hauria de deixar els canons del setge i fugir.',
          'Per això Houchard ens ha fet venir aquí. Una victòria a Hondschoote salva Dunkerque.'],
        map: { towns: ['Dunkerque', 'Bergues', 'Hondschoote', 'Furnes', 'Nieuport'], here: 'Hondschoote', ext: [2.15, 2.95, 50.88, 51.2],
          arrows: [['Hondschoote', 'Furnes', '#1f3a78', 'tallar el pas', true]], notes: [[2.47, 51.06, 'York', 12, '#b3261e'], [2.35, 51.14, 'MAR DEL NORD', 11, '#4b6a70']] } }
    }
  };

  // ---- w6 · Hondschoote to the Lys, before Wervicq, 12 to 13 September 1793 ----
  O.w6 = {
    w: 380, h: 260, hours: [17, 33], date: '12 de setembre de 1793', region: 'La vall del Lys',
    start: [[2, 229], [38, 220]], dest: 'avant', crops: ['flax', 'flax', 'plain', 'rye'],
    roads: [
      { kind: 'main', pts: [[-20, 234], [30, 222], [70, 206], [110, 190], [150, 182], [196, 182], [230, 176], [260, 160], [285, 135], [296, 112], [300, 96], [312, 76], [334, 60], [360, 54], [400, 50]] },
      { kind: 'path', pts: [[70, 206], [80, 160], [110, 120], [140, 100], [190, 96], [240, 104], [285, 135]] },   // by Bousbecque
      { kind: 'path', pts: [[196, 182], [206, 206], [218, 224]] }                                              // to the windmill
    ],
    waters: [{ pts: [[180, -20], [270, 6], [330, 26], [420, 30]], width: 10 }, { pts: [[100, -20], [104, 80], [98, 150], [106, 200], [100, 280]], width: 4 }],
    streets: [{ pts: [[150, 182], [196, 182]] }, { pts: [[140, 100], [180, 96.8]] }, { pts: [[334, 60], [360, 54]] }],
    street: { pts: [[150, 182], [196, 182]], hw: 6.5, say: say('Linselles') },
    houses: [[173, 164, 4, 9, 'church', P / 2], [130, 214, 8, 5, 'barn', 0.2], [240, 196, 6, 5, 'house', 1.2]],
    hills: [[220, 228, 16, 3.5], [56, 120, 12, 2.6]],
    mills: [{ k: 'wind', x: 222, y: 226, h: 1.4 }, { k: 'wind', x: 56, y: 118, h: 0.6 }, { k: 'water', x: 102.3, y: 166, h: P / 2 }],
    woods: [[40, 40, 30, 16], [230, 60, 22, 12], [350, 200, 26, 30], [10, 150, 18, 20], [280, 240, 30, 12]],
    hedges: [[[250, 140], [262, 128]], [[120, 172], [136, 176]]],
    camps: [{ x: 318, y: 112, cols: 5, rows: 2 }],
    fires: [[270, 90], [262, 76]],
    props: [['armsStack', 276, 88, 0.3, 1.2], ['cart', 290, 160, 2.0, 2.4], ['hay', 130, 226, 0.3, 1.6], ['woodpile', 248, 204, 0, 1.4]],
    pastures: [['cow', 160, 140, 4], ['sheep', 60, 160, 7], ['cow', 320, 170, 3]],
    places: [
      { id: 'hond', name: 'El camí d\'Hondschoote', x: 20, y: 224, r: 22, k: 'place' },
      { id: 'linselles', name: 'Linselles', x: 173, y: 182, r: 28, k: 'town', lx: 173, ly: 162 },
      { id: 'bousbecque', name: 'Bousbecque', x: 160, y: 98, r: 24, k: 'town' },
      { id: 'moli', name: 'El molí de Linselles', x: 220, y: 228, r: 12, k: 'place' },
      { id: 'lys', name: 'El Lys', x: 300, y: 18, r: 14, k: 'place', quiet: true },
      { id: 'wervicq', name: 'Wervicq', x: 350, y: 48, r: 26, k: 'town', lx: 348, ly: 40 },
      { id: 'avant', name: 'L\'avantguarda', x: 300, y: 104, r: 30, k: 'place', lx: 328, ly: 124 }
    ],
    pois: [
      { id: 'houchard', x: 173, y: 176, r: 8, lure: 30, at: 'linselles', lure_t: 'L\'església de Linselles. Al davant t\'explicaré per què a París no estan contents.' },
      { id: 'holandesos', x: 160, y: 104, r: 10, lure: 40, at: 'bousbecque', lure_t: 'A Bousbecque, pel camí del nord, t\'explico qui són els que tenim davant.' },
      { id: 'lys', x: 218, y: 222, r: 10, lure: 36, at: 'moli', lure_t: 'Des del turó del molí es veu la vall del Lys. Hi pugem?' }
    ],
    signs: [{ x: 66, y: 199, to: ['bousbecque', 'linselles', 'hond'] }, { x: 200, y: 188, to: ['moli', 'linselles', 'wervicq'] }, { x: 292, y: 139, to: ['avant', 'bousbecque', 'linselles'] }],
    post: [298, 104], guard: [307, 99, P - 0.2],
    chapters: {
      victoria: { title: 'La victòria d\'Hondschoote', when: '8 de setembre de 1793', pose: 'biberon_somriu',
        paras: ['Hondschoote ha caigut, chasseur. Les columnes van entrar per l\'estacada, i els hannoverians es van retirar cap a Furnes.',
          'Aquella mateixa nit el duc de York va aixecar el setge de Dunkerque. Va marxar tan de pressa que hi va deixar els canons grossos del setge.',
          'És la primera gran victòria d\'aquest any. Però la guerra continua cap a l\'est, al riu Lys.'],
        map: { towns: ['Dunkerque', 'Hondschoote', 'Furnes', 'Bergues', 'Ypres', 'Menin', 'Wervicq', 'Lille'], here: 'Wervicq', ext: [2.2, 3.4, 50.55, 51.15],
          arrows: [['Dunkerque', 'Furnes', '#b3261e', 'York se\'n va', true], ['Hondschoote', 'Wervicq', '#1f3a78', 'nosaltres']] } },
      houchard: { title: 'El general que no va perseguir', when: 'setembre de 1793', pose: 'biberon',
        paras: ['Després de la victòria, el general Houchard no va perseguir els anglesos. Va pensar que l\'exèrcit estava massa cansat i desordenat.',
          'A París no ho entenen. El Comitè de Salvació Pública vol victòries completes, i té representants a cada exèrcit que vigilen els generals.',
          'Aquest estiu ja han guillotinat el general Custine. Un general que dubta s\'hi juga el cap.'],
        list: { title: 'Qui mana a l\'exèrcit (1793)', mark: -1, items: ['La Convenció: fa les lleis', 'El Comitè de Salvació Pública: dirigeix la guerra', 'Els representants en missió: vigilen els generals', 'El general en cap: Houchard', 'El general de divisió: Hédouville'] } },
      lys: { title: 'El Lys', when: '12 de setembre de 1793', pose: 'biberon_assenyala',
        paras: ['Des d\'aquí es veu la vall del Lys. Al llarg del riu hi ha Comines, Wervicq i Menin, i més avall Courtrai.',
          'Els holandesos guarden aquesta línia per tapar el camí de Bèlgica. Les divisions d\'Hédouville i de Dumesny els han d\'empènyer a l\'altra banda.',
          'Si prenem els passos del Lys, els holandesos quedaran separats dels austríacs, i Menin caurà.'],
        map: { towns: ['Ypres', 'Messines', 'Comines', 'Wervicq', 'Menin', 'Courtrai', 'Linselles', 'Lille'], here: 'Linselles', ext: [2.75, 3.45, 50.6, 50.92],
          arrows: [['Linselles', 'Wervicq', '#1f3a78']], notes: [[3.2, 50.875, 'holandesos', 12, '#b3261e']] } },
      holandesos: { title: 'Els holandesos del príncep d\'Orange', when: 'setembre de 1793', pose: 'biberon',
        paras: ['Holanda és una república de comerciants. La governa l\'estatúder Guillem V d\'Orange, i el seu fill, el príncep hereu, comanda l\'exèrcit que tenim davant.',
          'Porten casaca blava fosca i solapes blanques. Compte de no confondre\'ls amb els nostres voluntaris, que també van de blau.',
          'A Wervicq s\'han fet forts a les cases. Dos batallons austríacs vénen a ajudar-los: cal prendre la vila abans que arribin.'],
        list: { title: 'La coalició a Flandes', mark: 2, items: ['Austríacs (Coburg)', 'Anglesos i hannoverians (York)', 'Holandesos (el príncep d\'Orange)', 'Hessians'] } }
    }
  };

  // ---- w7 · Avesnes to the camp of Balland's division, 14 October 1793 ----
  O.w7 = {
    w: 360, h: 260, hours: [10, 28.5], date: '14 d\'octubre de 1793', region: 'Avesnois', bocage: true,
    start: [[200, 258], [199, 222]], dest: 'camp',
    roads: [
      { kind: 'main', pts: [[200, 290], [200, 230], [196, 200], [186, 170], [180, 150], [180, 104], [186, 80], [200, 60], [222, 42], [260, 32], [300, 27], [380, 22]] },
      { kind: 'path', pts: [[186, 170], [150, 160], [116, 142], [96, 118], [98, 92], [130, 70], [170, 62], [200, 60]] },   // by Maroilles
      { kind: 'path', pts: [[180, 128], [230, 124], [266, 110]] }                                                     // to the windmill
    ],
    waters: [{ pts: [[-20, 200], [60, 192], [140, 198], [220, 188], [300, 196], [380, 188]], width: 5 }],
    streets: [{ pts: [[180, 150], [180, 104]] }, { pts: [[112, 137.2], [98, 120.4]] }, { pts: [[200, 254], [200, 232]] }],
    street: { pts: [[180, 150], [180, 104]], hw: 6.5, say: say('Saint-Aubin') },
    houses: [[162, 127, 4, 9, 'church', 0], [84, 104, 10, 6, 'barn', 0.3], [232, 210, 6, 5, 'house', 0.1], [120, 214, 8, 5, 'barn', 0.1]],
    hills: [[276, 106, 18, 4]],
    mills: [{ k: 'wind', x: 279, y: 103, h: 0.8 }, { k: 'water', x: 160, y: 197.3, h: -0.12 }],
    woods: [[40, 40, 34, 22], [320, 150, 26, 22], [40, 236, 30, 16], [110, 20, 30, 12]],
    camps: [{ x: 290, y: 46, cols: 6, rows: 4 }],
    props: [['armsStack', 300, 40, 0.2, 1.2], ['cart', 150, 178, 0.8, 2.4], ['barrels', 202, 112, 0, 1.0], ['hay', 90, 132, 0.3, 1.6]],
    places: [
      { id: 'avesnes', name: 'Avesnes', x: 200, y: 240, r: 24, k: 'town' },
      { id: 'helpe', name: 'La Helpe', x: 197, y: 192, r: 8, k: 'place', quiet: true },
      { id: 'aubin', name: 'Saint-Aubin', x: 180, y: 127, r: 28, k: 'town', lx: 160, ly: 127 },
      { id: 'maroilles', name: 'Maroilles', x: 104, y: 124, r: 24, k: 'town' },
      { id: 'moli', name: 'El molí de Saint-Aubin', x: 276, y: 106, r: 12, k: 'place' },
      { id: 'camp', name: 'Camp de la divisió Balland', x: 312, y: 50, r: 38, k: 'place', lx: 316, ly: 70 }
    ],
    pois: [
      { id: 'jourdan', x: 174, y: 127, r: 8, lure: 30, at: 'aubin', lure_t: 'L\'església de Saint-Aubin. Al davant t\'explicaré qui mana ara l\'exèrcit.' },
      { id: 'carnot', x: 100, y: 112, r: 10, lure: 40, at: 'maroilles', lure_t: 'Pel camí de l\'oest hi ha Maroilles. Si hi passem, t\'explico qui ha vingut de París.' },
      { id: 'maubeuge', x: 270, y: 110, r: 10, lure: 36, at: 'moli', lure_t: 'Des del turó del molí s\'endevina Maubeuge. Hi pugem?' }
    ],
    signs: [{ x: 192, y: 174, to: ['maroilles', 'aubin', 'avesnes'] }, { x: 186, y: 130, to: ['moli', 'camp', 'aubin'] }, { x: 205, y: 64, to: ['camp', 'maroilles', 'aubin'] }],
    post: [270, 31], guard: [276, 39.5, -P / 2 - 0.1],
    chapters: {
      wervicq: { title: 'Després de Wervicq', when: 'setembre de 1793', pose: 'biberon',
        paras: ['Wervicq va caure després d\'una lluita sagnant, carrer per carrer, i els holandesos van haver de deixar la línia del Lys.',
          'Però dos dies més tard una brigada d\'Hédouville va ser derrotada prop de Courtrai, i el general va perdre el comandament.',
          'Després ens van fer baixar cap al sud, fins a l\'Avesnois. Ara la guerra es juga a Maubeuge.'],
        map: { towns: ['Wervicq', 'Menin', 'Courtrai', 'Lille', 'Valenciennes', 'Maubeuge', 'Avesnes'], here: 'Avesnes', ext: [2.7, 4.4, 50.0, 50.95],
          arrows: [['Lille', 'Avesnes', '#1f3a78', 'cap al sud']], crosses: ['Courtrai'] } },
      jourdan: { title: 'Jourdan, el nou general', when: 'setembre i octubre de 1793', pose: 'biberon_assenyala',
        paras: ['El general Houchard ha caigut. Després d\'Hondschoote l\'acusaven de no perseguir els anglesos, i després de la derrota de Menin l\'han arrestat.',
          'Ara l\'Exèrcit del Nord el comanda Jean-Baptiste Jourdan. Abans de la Revolució tenia una botiga de teles a Llemotges.',
          'Jourdan és prudent, però sap què li ha passat a Houchard. Per alliberar Maubeuge ha reunit 45.000 homes en cinc divisions.'],
        list: { title: 'Els generals de l\'Exèrcit del Nord', mark: 3, items: ['Dampierre: mort a Raismes (maig de 1793)', 'Custine: guillotinat (agost de 1793)', 'Houchard: arrestat (setembre de 1793)', 'Jourdan: ara'] } },
      carnot: { title: 'Carnot', when: 'octubre de 1793', pose: 'biberon',
        paras: ['Maroilles! D\'aquí ve un formatge de crosta taronja que fa una pudor que tomba, però és boníssim.',
          'Amb l\'exèrcit marxa Lazare Carnot, del Comitè de Salvació Pública. És un oficial d\'enginyers que organitza tots els exèrcits de la República.',
          'Carnot no s\'ha quedat a París: ha vingut a veure la batalla en persona, i vigila cada pas que fa Jourdan.'],
        list: { title: 'El Comitè de Salvació Pública', mark: 2, items: ['Robespierre', 'Saint-Just', 'Carnot: la guerra', 'Couthon', 'Barère', 'i set membres més'] } },
      maubeuge: { title: 'Maubeuge, assetjada', when: 'octubre de 1793', pose: 'biberon_assenyala',
        paras: ['Al nord, darrere d\'aquells turons, hi ha Maubeuge, al Sambre. Des de finals de setembre els austríacs del príncep de Coburg la tenen encerclada.',
          'A dins hi ha uns 20.000 francesos tancats. Si Maubeuge cau, el camí de París queda obert.',
          'El general Clerfayt cobreix el setge des dels turons de Dourlers i Wattignies. Demà la nostra divisió, la de Balland, atacarà Dourlers.'],
        map: { towns: ['Maubeuge', 'Mons', 'Avesnes', 'Saint-Aubin', 'Dourlers', 'Wattignies', 'Berlaimont', 'Beaumont'], here: 'Saint-Aubin', ext: [3.7, 4.3, 50.05, 50.42],
          arrows: [['Saint-Aubin', 'Dourlers', '#1f3a78', 'demà']], notes: [[4.0, 50.31, 'el setge', 12, '#b3261e']] } }
    }
  };

  // ---- w8 · from the winter quarters to Bouillon, 5 March 1794 ----
  O.w8 = {
    w: 380, h: 260, hours: [5.5, 9], date: '5 de març de 1794', region: 'Ardenes',
    start: [[2, 129.7], [38, 128.3]], dest: 'bouillon',
    roads: [
      { kind: 'main', pts: [[-20, 131], [44, 128], [76, 139], [110, 150], [150, 144], [180, 124], [226, 124], [256, 118], [290, 104], [320, 96], [350, 94], [400, 92]] },
      { kind: 'path', pts: [[110, 150], [100, 100], [120, 76], [140, 40], [200, 34], [260, 40], [300, 60], [320, 96]] }   // by Poupehan and the ford
    ],
    waters: [{ pts: [[-20, 70], [60, 76], [120, 58], [200, 72], [250, 90], [276, 120], [290, 170], [330, 200], [400, 190]], width: 8 }],
    streets: [{ pts: [[180, 124], [226, 124]] }, { pts: [[150, 39], [190, 35]] }],
    street: { pts: [[180, 124], [226, 124]], hw: 6.5, say: say('Corbion') },
    houses: [[203, 106, 4, 9, 'church', P / 2], [240, 146, 8, 5, 'barn', 0.3], [356, 110, 7, 5, 'house', 0.1], [368, 102, 6, 4, 'house', 0.2], [345, 112, 6, 4, 'house', -0.1]],
    fort: { x: 352, y: 58, r: 15, gate: 6, works: { style: 'medieval', ditch: 'none', castle: true, crag: 7 } },   // (forts v4) Bouillon's castle, a ruin on its crag
    hills: [[352, 58, 22, 6]],
    camps: [{ x: 14, y: 146, cols: 6, rows: 2 }, { x: 300, y: 112, cols: 4, rows: 2 }],
    mills: [{ k: 'water', x: 297, y: 177.5, h: 0.64 }],
    woods: [[60, 196, 50, 34], [160, 210, 40, 28], [250, 220, 30, 24], [40, 30, 36, 18], [190, 90, 18, 10], [240, 172, 20, 18], [110, 105, 12, 18], [340, 230, 30, 20], [300, 30, 22, 12]],
    props: [['armsStack', 40, 150, 0, 1.2], ['woodpile', 60, 154, 0.2, 1.4], ['cart', 260, 108, 0.4, 2.4], ['woodpile', 214, 140, 0, 1.4]],
    pastures: [['sheep', 150, 170, 6]],
    places: [
      { id: 'quarters', name: 'Els quarters d\'hivern', x: 26, y: 136, r: 26, k: 'place' },
      { id: 'corbion', name: 'Corbion', x: 203, y: 124, r: 28, k: 'town', lx: 203, ly: 104 },
      { id: 'poupehan', name: 'Poupehan', x: 170, y: 36, r: 24, k: 'town' },
      { id: 'semois', name: 'La Semois', x: 268, y: 110, r: 8, k: 'place', quiet: true },
      { id: 'bouillon', name: 'Bouillon', x: 345, y: 80, r: 36, k: 'town', lx: 352, ly: 52 }
    ],
    pois: [
      { id: 'barrois', x: 203, y: 118, r: 8, lure: 30, at: 'corbion', lure_t: 'L\'església de Corbion. Al davant t\'explicaré com es fa un oficial, ara.' },
      { id: 'amalgama', x: 170, y: 42, r: 10, lure: 40, at: 'poupehan', lure_t: 'Pel camí del gual hi ha Poupehan. Si hi passem, t\'explico què ens passarà demà.' },
      { id: 'bouillon', x: 316, y: 98, r: 9, lure: 40, at: 'bouillon', lure_t: 'Mira el castell dalt de la roca. Acosta\'t i t\'explico de qui era.' }
    ],
    signs: [{ x: 116, y: 156, to: ['poupehan', 'corbion', 'quarters'] }, { x: 324, y: 102, to: ['bouillon', 'poupehan', 'corbion'] }],
    post: [330, 95], guard: [336, 103.5, -P / 2 - 0.05],
    chapters: {
      dourlers: { title: 'Wattignies', when: '15 i 16 d\'octubre de 1793', pose: 'biberon',
        paras: ['Deixa\'m explicar com va acabar Dourlers. La divisió Balland no va poder prendre el turó: els austríacs l\'aguantaven darrere les bardisses.',
          'L\'endemà Jourdan i Carnot van canviar el pla. Van atacar Wattignies, per l\'altre flanc, i el van prendre. Coburg va aixecar el setge de Maubeuge.',
          'Després l\'exèrcit va anar als quarters d\'hivern. Hem passat l\'hivern aquí, a les Ardenes, entre boscos i neu.'],
        map: { towns: ['Maubeuge', 'Dourlers', 'Wattignies', 'Avesnes', 'Berlaimont'], here: 'Wattignies', ext: [3.7, 4.3, 50.05, 50.38],
          arrows: [['Avesnes', 'Dourlers', '#1f3a78', '15 d\'octubre'], ['Avesnes', 'Wattignies', '#1f3a78', '16 d\'octubre']], crosses: ['Dourlers'] } },
      barrois: { title: 'Els oficials que escollim', when: '1793', pose: 'biberon_somriu',
        paras: ['A Wattignies un dels que va lluitar millor va ser Pierre Barrois. Té 19 anys, i els seus homes l\'havien escollit tinent.',
          'Als batallons de voluntaris els soldats voten els seus oficials. Abans, per ser oficial calia ser noble; ara n\'hi ha prou de ser valent i saber manar.',
          'Molts dels millors oficials d\'aquest exèrcit eren sergents fa quatre anys.'],
        list: { title: 'Com s\'arriba a oficial', mark: -1, items: ['1789: cal ser noble', '1790: les graduacions s\'obren a tothom', '1791: els voluntaris voten els seus oficials', '1793: hi compten l\'antiguitat i el vot dels companys'] } },
      amalgama: { title: 'L\'amalgama', when: 'hivern de 1794', pose: 'biberon_assenyala',
        paras: ['La República vol un sol exèrcit. Fins ara hi havia els batallons vells, del rei, i els de voluntaris, cadascun amb el seu uniforme i la seva paga.',
          'Ara un batalló vell i dos de voluntaris es fonen en una mitja brigada. Els vells hi posen l\'ofici i els nous, l\'empenta.',
          'Nosaltres som infanteria lleugera, així que serem una mitja brigada lleugera: la 9e demi-brigade légère. Prop de Bouillon ens trobarem amb els altres dos batallons.'],
        list: { title: 'Una mitja brigada', mark: 0, items: ['1 batalló de l\'antic exèrcit (el nostre)', '2 batallons de voluntaris', 'Uns 2.500 homes, sobre el paper', 'Una sola bandera'] } },
      bouillon: { title: 'El castell de Bouillon', when: 'les croades', pose: 'biberon_somriu',
        paras: ['Allà dalt, sobre la roca, hi ha el castell de Bouillon. Fa set-cents anys era de Godofreu de Bouillon.',
          'El 1096 Godofreu va empenyorar les seves terres per anar a la croada, i el 1099 va ser dels que van prendre Jerusalem.',
          'Ara Bouillon és un ducat petit sota la protecció de França. Aquí, entre els seus boscos, el 9e deixarà de ser un batalló sol.'],
        map: { towns: ['Bouillon', 'Sedan', 'Mézières', 'Givet', 'Dinant', 'Philippeville'], here: 'Bouillon', ext: [4.3, 5.5, 49.6, 50.3] } }
    }
  };

  // ---- w9 · from Bouillon back to Philippeville, 9 May 1794 ----
  O.w9 = {
    w: 380, h: 260, hours: [10, 27], date: '9 de maig de 1794', region: 'Entre-Sambre-et-Meuse',
    start: [[120, 256], [120, 226]], dest: 'philippeville',
    roads: [
      { kind: 'main', pts: [[120, 290], [120, 226], [127, 207], [140, 190], [150, 170], [150, 124], [160, 100], [190, 86], [230, 82], [270, 80], [300, 80], [318, 80], [340, 80]] },
      { kind: 'path', pts: [[160, 100], [210, 126], [250, 150], [290, 140], [306, 108], [300, 80]] },   // by Villers-le-Gambon
      { kind: 'path', pts: [[140, 190], [100, 150], [76, 116]] }                                     // to the windmill
    ],
    waters: [{ pts: [[-20, 200], [80, 206], [160, 196], [240, 204], [300, 196], [400, 206]], width: 5 }],
    streets: [{ pts: [[150, 170], [150, 124]] }, { pts: [[214, 128.4], [248, 148.8]] }],
    street: { pts: [[150, 170], [150, 124]], hw: 6.5, say: say('Mariembourg') },
    fort: { x: 345, y: 80, r: 25, gate: 7 },
    houses: [[132, 147, 4, 9, 'church', 0], [190, 214, 8, 5, 'barn', 0.1],
      [338, 70, 7, 4.5, 'house'], [351, 71, 6, 4, 'house'], [337.5, 90.5, 6, 4.2, 'house'], [351, 90, 7, 4.5, 'house'], [360, 80, 5, 6.5, 'house'], [346, 63.5, 4, 9, 'church', P / 2], [329, 72, 5, 4, 'house'], [329, 88.5, 5, 4, 'house']],
    hills: [[72, 108, 18, 4.2]],
    mills: [{ k: 'wind', x: 74, y: 104, h: 0.5 }, { k: 'water', x: 100, y: 205.3, h: -0.12 }],
    woods: [[40, 40, 40, 24], [230, 230, 46, 20], [40, 240, 30, 16], [220, 30, 30, 16], [320, 238, 34, 14], [100, 60, 20, 14]],
    camps: [{ x: 258, y: 46, cols: 5, rows: 2 }],
    props: [['armsStack', 280, 60, 0, 1.2], ['cart', 176, 112, 0.5, 2.4], ['hay', 120, 168, 0.3, 1.6]],
    pastures: [['cow', 200, 170, 4], ['sheep', 60, 160, 7]],
    places: [
      { id: 'cami', name: 'El camí de Bouillon', x: 120, y: 240, r: 22, k: 'place' },
      { id: 'mariembourg', name: 'Mariembourg', x: 150, y: 147, r: 28, k: 'town', lx: 132, ly: 147 },
      { id: 'moli', name: 'El molí de Mariembourg', x: 72, y: 108, r: 12, k: 'place' },
      { id: 'villers', name: 'Villers-le-Gambon', x: 248, y: 146, r: 24, k: 'town' },
      { id: 'philippeville', name: 'Philippeville', x: 345, y: 80, r: 48, k: 'town', lx: 346, ly: 64 }
    ],
    pois: [
      { id: 'marceau', x: 144, y: 147, r: 8, lure: 30, at: 'mariembourg', lure_t: 'L\'església de Mariembourg. Al davant t\'explicaré qui ens comanda.' },
      { id: 'sambre', x: 78, y: 114, r: 10, lure: 40, at: 'moli', lure_t: 'Des del turó del molí es veu cap al Sambre. Hi pugem?' },
      { id: 'saintjust', x: 248, y: 140, r: 10, lure: 40, at: 'villers', lure_t: 'Pel camí de Villers et puc explicar qui ha vingut de París a manar-nos.' }
    ],
    signs: [{ x: 146, y: 193, to: ['moli', 'mariembourg', 'cami'] }, { x: 166, y: 106, to: ['villers', 'philippeville', 'mariembourg'] }],
    post: [296, 80.5], guard: [301, 89, -P / 2 - 0.1],
    chapters: {
      jurament: { title: 'La 9e demi-brigade légère', when: 'març i abril de 1794', pose: 'biberon_somriu',
        paras: ['Ja som una mitja brigada, chasseur. El representant Gillet ens va reunir, ens va fer deixar les armes a terra i abraçar els nous companys.',
          'Després vam jurar tots plegats: llibertat, igualtat o la mort. Ara som tres batallons, i tres vegades més homes que abans.',
          'Amb la primavera torna la guerra. Tornem cap al Sambre, cap a Philippeville, on va començar tot.'],
        map: { towns: ['Bouillon', 'Sedan', 'Givet', 'Dinant', 'Mariembourg', 'Philippeville', 'Namur', 'Charleroi'], here: 'Mariembourg', ext: [4.0, 5.4, 49.65, 50.5],
          arrows: [['Bouillon', 'Mariembourg', '#1f3a78', 'nosaltres']] } },
      marceau: { title: 'Marceau', when: '1794', pose: 'biberon_somriu',
        paras: ['A la nostra ala mana François Marceau. Té 25 anys, i va entrar a l\'exèrcit del rei als setze com a soldat ras.',
          'L\'any passat va lluitar contra els revoltats de la Vendée, i allà es va guanyar els galons de general.',
          'No té por de res, i els soldats l\'estimen perquè és el primer que va al foc.'],
        list: { title: 'L\'exèrcit de 1794', mark: 2, items: ['Exèrcit del Nord: Pichegru', 'Exèrcit de les Ardenes: Charbonnié', 'La nostra ala: Marceau', 'Els representants: Saint-Just i Le Bas'] } },
      sambre: { title: 'La línia del Sambre', when: 'maig de 1794', pose: 'biberon_assenyala',
        paras: ['Al nord hi ha el Sambre. Els austríacs en tenen la línia, de Charleroi fins a Thuin, i guarden tots els ponts.',
          'Si l\'exèrcit el passa, pot arribar a Charleroi i, més enllà, a Brussel·les. Per això l\'exèrcit de les Ardenes i una ala de l\'exèrcit del Nord s\'hi han reunit.',
          'Aquesta nit, a les tres, la divisió de Marceau intentarà passar-lo a Thuin.'],
        map: { towns: ['Philippeville', 'Thuin', 'Charleroi', 'Namur', 'Maubeuge', 'Mons'], here: 'Philippeville', ext: [3.85, 4.95, 50.1, 50.6],
          arrows: [['Philippeville', 'Thuin', '#1f3a78', 'aquesta nit']], notes: [[4.6, 50.52, 'austríacs', 12, '#b3261e']] } },
      saintjust: { title: 'Saint-Just i Le Bas', when: 'maig de 1794', pose: 'biberon',
        paras: ['Amb l\'exèrcit hi ha dos representants del Comitè de Salvació Pública: Saint-Just, que té 26 anys, i Le Bas.',
          'Porten la llei de la República als exèrcits. Fan arrestar els generals que dubten i afusellar els soldats que roben o fugen.',
          'Saint-Just vol el Sambre passat, costi el que costi. Amb ell no hi ha excuses.'],
        list: { title: 'Els representants en missió', mark: -1, items: ['Són diputats de la Convenció', 'Poden destituir i arrestar generals', 'Signen ordres en nom de la República', 'Escriuen cada dia al Comitè'] } }
    }
  };

  // ---- w10 · from Thuin to Châtelet in the rain, 22 May 1794 ----
  O.w10 = {
    w: 400, h: 250, hours: [4, 14], date: '22 de maig de 1794', region: 'Entre-Sambre-et-Meuse',
    start: [[2, 150], [38, 147]], dest: 'chatelet',
    roads: [
      { kind: 'main', pts: [[-20, 151], [30, 148], [70, 140], [110, 130], [156, 130], [200, 130], [236, 124], [270, 118], [310, 110], [340, 100], [356, 80], [362, 56], [364, 20], [366, -20]] },
      { kind: 'path', pts: [[30, 148], [50, 190], [90, 210], [150, 206], [226, 198], [260, 170], [270, 118]] },   // by Gozée and the ford
      { kind: 'path', pts: [[156, 130], [150, 100], [140, 72]] }                                               // to the bank of the Sambre
    ],
    waters: [{ pts: [[-20, 40], [80, 50], [160, 40], [240, 48], [320, 38], [420, 44]], width: 12 }, { pts: [[230, 270], [226, 200], [216, 150], [222, 100], [218, 46]], width: 5 }],
    streets: [{ pts: [[110, 130], [156, 130]] }, { pts: [[90, 210], [130, 207.3]] }, { pts: [[8, 149.3], [38, 146.4]] }],
    street: { pts: [[110, 130], [156, 130]], hw: 6.5, say: say('Montigny-le-Tilleul') },
    houses: [[133, 148, 4, 9, 'church', P / 2], [176, 160, 8, 5, 'barn', 0.2], [336, 20, 7, 5, 'house', 0], [346, 14, 6, 4, 'house', 0.1], [380, 20, 7, 5, 'house', 0], [386, 12, 5, 4, 'house', 0]],
    hills: [[20, 160, 26, 5]],
    mills: [{ k: 'wind', x: 300, y: 200, h: 1.0 }, { k: 'water', x: 222, y: 172, h: -1.77 }],
    woods: [[60, 90, 30, 14], [300, 220, 40, 20], [150, 236, 40, 12], [380, 150, 20, 40]],
    camps: [{ x: 300, y: 126, cols: 5, rows: 2 }],
    props: [['cart', 190, 116, 0.2, 2.4], ['cart', 250, 132, 2.8, 2.4], ['sack', 192, 118, 0, 0], ['armsStack', 330, 88, 0.2, 1.2], ['barrels', 346, 64, 0, 1.0]],
    pastures: [['cow', 180, 90, 4], ['sheep', 300, 180, 6]],
    places: [
      { id: 'thuin', name: 'Thuin', x: 20, y: 150, r: 26, k: 'town', lx: 20, ly: 136 },
      { id: 'montigny', name: 'Montigny-le-Tilleul', x: 133, y: 130, r: 28, k: 'town', lx: 133, ly: 150 },
      { id: 'gozee', name: 'Gozée', x: 90, y: 208, r: 24, k: 'town' },
      { id: 'riba', name: 'La riba del Sambre', x: 140, y: 70, r: 14, k: 'place' },
      { id: 'creu', name: 'La creu de Châtelet', x: 310, y: 110, r: 9, k: 'place' },
      { id: 'chatelet', name: 'Châtelet', x: 360, y: 40, r: 52, k: 'town', lx: 360, ly: 22 }
    ],
    pois: [
      { id: 'pluja', x: 133, y: 136, r: 8, lure: 30, at: 'montigny', lure_t: 'L\'església de Montigny. Al davant, a recer, et dic quatre coses de la pluja.' },
      { id: 'fontaine', x: 142, y: 76, r: 10, lure: 40, at: 'riba', lure_t: 'Des de la riba del Sambre es veu Fontaine-l\'Évêque. Hi anem i t\'explico què hi va passar?' },
      { id: 'pont', x: 306, y: 115, r: 8, lure: 34, at: 'creu', prop: ['calvary', 1, 3.5], lure_t: 'A la creu del camí t\'explico per què anem a Châtelet.' }
    ],
    signs: [{ x: 34, y: 155, to: ['gozee', 'montigny', 'thuin'] }, { x: 160, y: 136, to: ['riba', 'chatelet', 'montigny'] }, { x: 266, y: 124, to: ['chatelet', 'gozee', 'montigny'] }],
    post: [350, 88], guard: [361, 93, P - 0.3],
    chapters: {
      thuin: { title: 'Thuin', when: '10 de maig de 1794', pose: 'biberon_somriu',
        paras: ['Thuin és nostre, chasseur. La vila és dalt d\'un turó sobre el Sambre, i els austríacs l\'havien fortificada.',
          'El cap de batalló Kuhmann, que acabava de tornar d\'una suspensió, va ser el primer d\'entrar a les defenses. Aquell dia l\'exèrcit va passar el Sambre.',
          'Però a l\'altra banda els austríacs ens esperaven, i des d\'aleshores fem i desfem el camí.'],
        map: { towns: ['Thuin', 'Fontaine-l\'Évêque', 'Châtelet', 'Philippeville'], here: 'Thuin', ext: [4.05, 4.7, 50.15, 50.5],
          arrows: [['Philippeville', 'Thuin', '#1f3a78', '10 de maig'], ['Thuin', 'Fontaine-l\'Évêque', '#1f3a78']] } },
      pluja: { title: 'Pluja i fang', when: 'maig de 1794', pose: 'biberon',
        paras: ['Fa dies que plou. Els camins s\'han tornat fang, i els carros dels queviures i els canons s\'hi encallen fins als boixos.',
          'Quan els carros no arriben, no hi ha pa. Molts dies només tenim el que porta cadascú al sarró.',
          'Mantingues l\'arma eixuta, chasseur: amb la pólvora mullada el fusell no dispara.'],
        list: { title: 'Contra la pluja', mark: -1, items: ['Un tap al canó del fusell', 'La cassoleta tapada', 'Els cartutxos a la cartutxera, ben tancada', 'Mirar sovint la pedra'] } },
      fontaine: { title: 'Les companyies perdudes', when: '12 de maig de 1794', pose: 'biberon',
        paras: ['A l\'altra banda del riu hi ha Fontaine-l\'Évêque. Dos dies després de Thuin, en la retirada, dues companyies del 9e s\'hi van perdre.',
          'Ningú no sabia on eren. Les donàvem per mortes o presoneres.',
          'Al cap de tres dies van tornar pel seu compte, sense que ningú les hagués capturat. Per això cal conèixer el terreny i no perdre mai la calma.'] },
      pont: { title: 'El pont de Châtelet', when: '22 de maig de 1794', pose: 'biberon_assenyala',
        paras: ['Saint-Just exigeix passar el Sambre a qualsevol preu, i l\'exèrcit ho torna a provar. Però si ha de tornar enrere, ho farà per un pont: el de Châtelet.',
          'Un pont és un coll d\'ampolla. Mentre l\'exèrcit hi passa, algú ha d\'aguantar a l\'altra banda perquè l\'enemic no hi arribi.',
          'Aquesta tarda, sota la pluja, aquest algú serem nosaltres.'],
        map: { towns: ['Thuin', 'Fontaine-l\'Évêque', 'Châtelet', 'Namur'], here: 'Châtelet', ext: [4.1, 4.95, 50.25, 50.55],
          arrows: [['Thuin', 'Châtelet', '#1f3a78', 'nosaltres']] } }
    }
  };
})();
