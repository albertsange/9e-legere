// 9e Simulator · web3d prototype: the company's things (owner, 4 December 2026: "vull mes objectes que es puguin
// aconseguir pel cami", "miniatures dels objectes", "informació sobre els objectes i descripcio", "que hi fa cansament
// al inventari? fora").
//
// - The catalogue: forty things, each with its thumbnail (img/items/, two low-poly sheets made with Nano Banana 2 and
//   cut into icons), its name, a description, a line of history, what it is good for and its price in sous.
// - The store: W.inv in the world's save, except the bread (W.stats.pa), the spare shoes, flints and greatcoats (the
//   magasin of company.js) and the enemy's buttons (W.buttons), which keep their places.
// - Things to pick up: by the roads, in the woods, at the farms, in the marsh, chosen by the region and renewed every
//   few days; the column picks one up when its head passes within a few metres (no halt needed).
// - The inventory (journal.js's «Magatzem» tab, I): a grid of slots with the thumbnails and the counts, by kind, and
//   the panel of the thing chosen, with what can be done with it. Fatigue and morale are no longer there (they are the
//   company's state, in its card).
// - ITEMS.add(id, n), ITEMS.count(id), ITEMS.take(id, n): for the shops, the errands, the hunt and the crafts.
// The texts are in Catalan; the English is in i18n/en.json.
(() => {
  'use strict';
  const tr = s => (typeof i18nTr === 'function' ? i18nTr(s) : s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const WD = () => window.WORLD, IL = () => window.INTERLUDE, CO = () => window.COMPANY;
  const D = () => window.WALK_OPEN && window.WALK_OPEN.mon1;
  const W = () => WD().state();
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- the catalogue ----------
  // cat: food, kit (clothing and arms), mat (materials), cur (curiosities), quest
  // use: what the button does (see USE); eat: [rations, morale]; v: base price in sous
  const CATS = [['food', 'Menjar'], ['kit', 'Roba i armes'], ['mat', 'Materials'], ['cur', 'Curiositats'], ['quest', 'Encàrrecs']];
  const I = {
    bread: { n: 'Pa de munició', cat: 'food', v: 1, d: 'Pa de sègol i segó, cuit per als exèrcits. Una ració dona pa a tota la companyia per un dia.', h: 'El pa de munició es coïa per a quatre dies; el quart dia es partia amb la baioneta.', use: 'ration' },
    cheese: { n: 'Formatge', cat: 'food', v: 3, eat: [1, 2], d: 'Un formatge del país, de pasta tova i escorça rentada.', h: 'El de Maroilles el fan els monjos des de fa segles. Fa molta pudor.', use: 'eat' },
    eggs: { n: 'Ous', cat: 'food', v: 1, d: 'Una dotzena d\'ous de masia, embolicats amb palla.', h: 'Els pagesos els amagaven a la palla quan passava la tropa, fos de l\'exèrcit que fos.', use: 'cook' },
    mushrooms: { n: 'Bolets', cat: 'food', v: 1, d: 'Ceps del bosc, collits a la vora del camí.', h: 'En Lefon diu que els coneix tots. Els bons tenen el barret bru i el peu gruixut.', use: 'cook' },
    berries: { n: 'Mores', cat: 'food', v: 1, eat: [0, 3], d: 'Mores de les bardisses dels marges. No treuen la gana, però agraden.', h: 'Els soldats tornaven de la farratjada amb les mans i la boca morades.', use: 'eat' },
    honey: { n: 'Mel', cat: 'food', v: 3, eat: [0, 3], d: 'Una olla de mel de bruc, espessa i fosca.', h: 'El cirurgià en posa a les ferides perquè no s\'infectin.', use: 'eat' },
    venison: { n: 'Carn de caça', cat: 'food', v: 4, d: 'Una cuixa de cabirol o de cérvol, per a l\'olla de la companyia.', h: 'Caçar als boscos d\'un senyor era un delicte. Ara els boscos són de la nació.', use: 'cook' },
    hare: { n: 'Llebre', cat: 'food', v: 2, d: 'Una llebre dels camps, per fer un civet.', h: 'Amb una llebre, ceba i una mica de vi, el civet dona per a deu homes.', use: 'cook' },
    ham: { n: 'Pernil fumat', cat: 'food', v: 6, d: 'Un pernil de les Ardenes, fumat amb ginebró.', h: 'A les Ardenes, els pernils es fumen a la xemeneia tot l\'hivern. Per això fan olor de bosc.', use: 'cook' },
    brandy: { n: 'Aiguardent', cat: 'food', v: 4, d: 'Una cantimplora d\'aiguardent de gra. Un glop per home abans de l\'acció.', h: 'La ració d\'aiguardent es repartia abans de l\'atac i després de les marxes amb pluja.', use: 'brandy' },
    tobacco: { n: 'Tabac', cat: 'food', v: 2, d: 'Una bossa de tabac de pipa i unes fulles seques.', h: 'El tabac de Flandes es cultiva a la vall del Lys. Els soldats el fumen, el masteguen i l\'esnifen.', use: 'tobacco' },
    herbs: { n: 'Herbes remeieres', cat: 'food', v: 2, d: 'Un pom de sàlvia, farigola i milfulles. En tisana, per als malalts.', h: 'Les monges dels hospitals les cultivaven al claustre, i els soldats en coneixien les més comunes.', use: 'cook' },
    flour: { n: 'Farina', cat: 'food', v: 2, d: 'Un sac de farina de sègol. Al campament se\'n fa pa a les brases.', h: 'Els comissaris paguen la farina en assignats. Els moliners prefereixen no trobar-los.', use: 'cook' },
    cabbage: { n: 'Cols i naps', cat: 'food', v: 1, d: 'Una col, uns naps i una ceba: el que hi ha a tots els horts del país.', h: 'La sopa del soldat: aigua, pa, una col i el que es trobi.', use: 'cook' },
    salt: { n: 'Sal', cat: 'food', v: 1, d: 'Un saquet de sal grossa. Sense sal, la carn no té gust i no es conserva.', h: 'L\'impost de la sal, la gabella, es va abolir el 1790. Des de llavors és barata.', use: 'cook' },
    biscuits: { n: 'Galetes de mel', cat: 'food', v: 4, d: 'Galetes de farina i mel fetes al campament. Aguanten dies a la motxilla.', h: 'Abans d\'una marxa llarga, en Terry en guarda una a cada butxaca.', use: 'biscuits' },
    shoes: { n: 'Sabates de recanvi', cat: 'kit', v: 6, d: 'Un parell de sabates de soldat, de vaqueta, amb sivella. Iguals per a tots dos peus.', h: 'Les sabates no tenien dreta ni esquerra: es canviaven de peu cada dia perquè es gastessin igual.', use: 'shoes' },
    socks: { n: 'Mitjons de llana', cat: 'kit', v: 2, d: 'Mitjons gruixuts de llana crua, teixits a mà.', h: 'Amb els peus mullats surten nafres, i un home amb nafres no pot marxar.', use: 'socks' },
    gaiters: { n: 'Polaines', cat: 'kit', v: 3, d: 'Polaines negres de drap, botonades al costat, fins al genoll.', h: 'Protegeixen les calces i les sabates del fang. Botonar-les cada matí costa un quart d\'hora.', use: 'gaiters' },
    greatcoat: { n: 'Capot', cat: 'kit', v: 10, d: 'Un capot de llana grisa, llarg fins als genolls. Abriga de nit i a la pluja.', h: 'L\'exèrcit no en tenia per a tothom: molts homes es tapaven amb una manta.', use: 'coat' },
    habit: { n: 'Casaca de chasseur', cat: 'kit', v: 14, d: 'Una casaca nova d\'infanteria lleugera, blava, amb el coll i els punys escarlata.', h: 'Una casaca havia de durar dos anys. En campanya, amb sort, durava una tardor.', use: 'habit' },
    bandage: { n: 'Embenats', cat: 'kit', v: 1, d: 'Benes de lli net, enrotllades. Per a les ferides i els peus nafrats.', h: 'Les ciutadanes de les viles desfeien llençols per fer-ne benes i fils de curar.', use: 'bandage' },
    shirt: { n: 'Camisa de lli', cat: 'kit', v: 3, d: 'Una camisa blanca de lli, neta. Un luxe.', h: 'Cada soldat n\'havia de tenir dues. La majoria en tenia una, i bruta.', use: 'shirt' },
    flints: { n: 'Pedres de foguer', cat: 'kit', v: 1, d: 'Pedres rosses de Meusnes, tallades per al pany del fusell. Una dura una cinquantena de trets.', h: 'Els talladors de pedra de Meusnes, al Berry, en feien milions l\'any per als exèrcits.', use: 'flints' },
    cartridges: { n: 'Cartutxos', cat: 'kit', v: 2, d: 'Un paquet de cartutxos de paper: pólvora i bala, lligats amb fil.', h: 'Es mossega el paper, una mica de pólvora a la cassoleta, la resta al canó, i la bala a dins.', use: 'cartridges' },
    bayonet: { n: 'Baioneta', cat: 'kit', v: 3, d: 'Una baioneta de dolla, model 1777, perduda per algú.', h: 'En Biberon diu que la baioneta serveix més per torrar pa que per lluitar.', use: 'sell' },
    oilkit: { n: 'Estris de neteja', cat: 'kit', v: 3, d: 'Un flascó d\'oli i un tornavís per desmuntar i greixar els panys dels fusells.', h: 'Un pany ben greixat falla menys a la pluja.', use: 'oil' },
    // (26 December 2026) the company's materials: two cloths that are not the same (the habit's blue, the greatcoat's grey), the
    // linen, the wool and what the camp's workshops need (camp.js RECIPES); each has more than one way to be got: the
    // shops, the roads, the farms, the fields won, the camp's own fatigue parties and the camp's own hands
    bluecloth: { n: 'Drap blau', cat: 'mat', v: 5, d: 'Una peça de drap fi de llana blau, el de les casaques. No serveix per a capots: és massa prim.', h: 'El blau dels uniformes ve de l\'anyil, que ja no arriba: ara es tenyeix amb pastell i surt més clar.', use: 'camp' },
    greycloth: { n: 'Drap de capot', cat: 'mat', v: 3, d: 'Una peça de drap gruixut de llana, gris cru, sense tenyir. Se\'n fan capots i polaines; amb pastell, es pot tenyir de blau.', h: 'Els pagesos de les Ardenes el teixeixen a casa, a l\'hivern, amb la llana de les seves ovelles.', use: 'camp' },
    linen: { n: 'Tela de lli', cat: 'mat', v: 2, d: 'Una peça de tela de lli, blanca i forta. Per fer camises, folres i embenats.', h: 'El lli de la vall del Lys s\'amara al riu i es blanqueja estès als prats.', use: 'camp' },
    wool: { n: 'Llana crua', cat: 'mat', v: 1, d: 'Un velló d\'ovella, encara amb el greix. Al campament es fila i se\'n fan mitjons.', h: 'Un velló sencer pesa quatre lliures. Un cop rentat, la meitat.', use: 'camp' },
    thread: { n: 'Fil i agulles', cat: 'mat', v: 1, d: 'Un cabdell de fil encerat i un parell d\'agulles. Sense fil no es cus res.', h: 'Cada home havia de dur a la motxilla fil, agulles i un tros de drap per apedaçar-se la roba.', use: 'camp' },
    woad: { n: 'Pastell', cat: 'mat', v: 2, d: 'Fulles de pastell, la planta que tenyeix de blau. Amb un drap gris, se\'n fa drap blau.', h: 'El pastell es feia servir abans de l\'anyil. Amb els ports bloquejats, ha tornat als camps.', use: 'camp' },
    nails: { n: 'Tatxes', cat: 'mat', v: 1, d: 'Un grapat de tatxes de ferro de cap gros, per ferrar les soles.', h: 'Una sola ferrada porta una quarantena de tatxes i dura el doble.', use: 'camp' },
    tallow: { n: 'Sèu', cat: 'mat', v: 1, d: 'Un bloc de sèu embolicat amb un drap. Engreixa el cuir i el fa aguantar la pluja.', h: 'Del sèu se\'n fan espelmes, sabó i greix per a les sabates.', use: 'camp' },
    lead: { n: 'Plom', cat: 'mat', v: 1, d: 'Uns lingots de plom i bales velles, per fondre-les i fer-ne de noves.', h: 'D\'una lliura de plom surten vint bales de fusell francès.', use: 'camp' },
    powder: { n: 'Pólvora', cat: 'mat', v: 3, d: 'Un barrilet de pólvora negra, ben sec. Amb plom i paper, se\'n fan cartutxos.', h: 'El salnitre es rascava de les parets dels cellers: tota la República en buscava.', use: 'camp' },
    oldcoat: { n: 'Casaca vella', cat: 'mat', v: 1, d: 'Una casaca blanca esparracada, d\'un soldat de l\'emperador. Descosida, encara dona drap i fil.', h: 'Els regiments es vestien amb el que trobaven: les casaques de l\'enemic es descosien i es tenyien.', use: 'camp' },
    leather: { n: 'Cuir', cat: 'mat', v: 3, d: 'Un tros de cuir adobat, enrotllat. El sabater en fa sabates i soles.', h: 'Les adoberies de Namur i de Liège cobrien mig exèrcit, quan no eren cremades.', use: 'camp' },
    deerhide: { n: 'Pell de cérvol', cat: 'mat', v: 5, d: 'Una pell de cérvol sencera, crua. L\'adober la converteix en cuir.', h: 'Una pell de cérvol fa dos parells de sabates o un sarró, diu el sabater.', use: 'camp' },
    pelts: { n: 'Pells de conill', cat: 'mat', v: 2, d: 'Unes quantes pells de conill i de llebre, assecades.', h: 'Folrades dins de les sabates o del shako, escalfen tot l\'hivern.', use: 'camp' },
    feathers: { n: 'Plomes', cat: 'mat', v: 1, d: 'Plomes d\'oca i de garsa, recollides vora l\'aigua.', h: 'Amb una ploma d\'oca ben tallada es poden escriure moltes cartes.', use: 'sell' },
    firewood: { n: 'Llenya', cat: 'mat', v: 1, d: 'Un feix de llenya seca. Al bivac, un bon foc fa descansar més.', h: 'Les ordres prohibien tallar arbres fruiters, així que els soldats cremaven les tanques.', use: 'wood' },
    rope: { n: 'Corda', cat: 'mat', v: 1, d: 'Una corda de cànem, enrotllada. Serveix per a tot: lligar, estirar, penjar la caça.', h: 'Al bivac sempre cal corda: per a les tendes, per lligar la llenya, per estendre la roba.', use: 'keep' },
    compass: { n: 'Brúixola', cat: 'cur', v: 8, d: 'Una brúixola de butxaca, de llautó. Mentre la portes, el mapa marca les coses per recollir que hi ha a prop.', h: 'Els oficials del gènie en portaven per fer els mapes. Aquesta en té el nom gravat, esborrat.', use: 'passive' },
    spyglass: { n: 'Ullera de llarga vista', cat: 'cur', v: 12, d: 'Una ullera de llautó i cuir. Des dels miradors, es veu el doble de lluny.', h: 'Les ulleres de Dollond, de Londres, eren les millors.', use: 'passive' },
    pipe: { n: 'Pipa de terrissa', cat: 'cur', v: 1, d: 'Una pipa llarga de terra blanca, de les de Gouda.', h: 'Es trenquen tant que a les tavernes es venien per dotzenes, com les espelmes.', use: 'gift' },
    rosary: { n: 'Rosari', cat: 'cur', v: 2, d: 'Un rosari de fusta d\'olivera amb una creu.', h: 'Molts soldats en duien un dins de la casaca, ben amagat.', use: 'gift' },
    cards: { n: 'Baralla de cartes', cat: 'cur', v: 1, d: 'Una baralla gastada, amb una punta doblegada al rei de piques. En Lefon jura que no ha estat ell.', h: 'Les cartes eren el passatemps de cada campament. La República en va canviar els reis per «genis» i les reines per «llibertats».', use: 'gift' },
    buttons: { n: 'Botons de l\'enemic', cat: 'cur', v: 2, d: 'Botons de llautó d\'uniformes de l\'enemic. La cantinera els compra.', h: 'Recollits als camps de batalla guanyats. Fondre\'ls dona llautó per a les sivelles.', use: 'sell' },
    medal: { n: 'Medalla', cat: 'cur', v: 10, d: 'Una medalla de bronze amb una cinta vermella, d\'algun regiment del rei.', h: 'Les condecoracions del rei es van abolir el 1791.', use: 'gift' },
    tusk: { n: 'Ullal de senglar', cat: 'cur', v: 3, d: 'Un ullal llarg i corbat d\'un senglar de les Ardenes.', h: 'Els caçadors de les Ardenes els penjaven a la porta per guardar la casa.', use: 'sell' },
    assignat: { n: 'Assignat', cat: 'cur', v: 2, d: 'Un bitllet de l\'Assemblea, garantit pels béns nacionals. Val el que se\'n vulgui donar.', h: 'El 1792 un assignat de cent lliures en valia unes seixanta en plata, i cada mes en valia menys.', use: 'cash' },
    letter: { n: 'Carta', cat: 'quest', v: 0, d: 'Una carta tancada amb lacre, per lliurar.', h: '', use: 'keep' },
    quinine: { n: 'Escorça de quina', cat: 'quest', v: 2, d: 'Un paquet d\'escorça de quina en pols, el remei per a les febres.', h: 'Ve del Perú i val el seu pes en plata. Els jesuïtes la van portar a Europa.', use: 'keep' },
    cowbell: { n: 'Esquella', cat: 'quest', v: 2, d: 'Una esquella de llautó amb el collar de cuir.', h: '', use: 'sell' }
  };
  for (const k in I) I[k].id = k;
  const thumb = id => 'img/items/' + id + '.webp';

  // ---------- the store ----------
  const inv = () => { const w = W(); if (!w.inv) w.inv = {}; return w.inv; };
  const MAG = { shoes: 'shoes', flints: 'flints', greatcoat: 'coats' };
  function count(id) {
    const w = W();
    if (id === 'bread') return w.stats.pa;
    if (id === 'buttons') return w.buttons || 0;
    if (MAG[id]) return CO() ? CO().stock.get(MAG[id]) : (w.mag && w.mag[MAG[id]]) || 0;
    return inv()[id] || 0;
  }
  function add(id, n = 1) {
    const w = W();
    if (id === 'bread') w.stats.pa = clamp(w.stats.pa + n, 0, 12);
    else if (id === 'buttons') w.buttons = Math.max(0, (w.buttons || 0) + n);
    else if (MAG[id] && CO()) CO().stock.add(MAG[id], n);
    else { const v = inv(); v[id] = Math.max(0, (v[id] || 0) + n); if (!v[id]) delete v[id]; }
    if (n > 0 && I[id]) { w.seenItems = w.seenItems || {}; if (!w.seenItems[id]) { w.seenItems[id] = 1; w.invNew = true; w.newIt = w.newIt || {}; w.newIt[id] = 1; } }
    WD().save(); return count(id);
  }
  const take = (id, n = 1) => { if (count(id) < n) return false; add(id, -n); return true; };

  // ---------- what each thing is good for ----------
  const men = () => CO() ? CO().men().filter(CO().present) : [];
  const S = () => W().stats;
  const say = (t, ms = 5000) => IL() && IL().sayNow('biberon_somriu', t, ms);
  const USE = {
    eat: { b: 'Repartir-ho fred', go(it) { const [r, m] = it.eat; S().pa = clamp(S().pa + r, 0, 12); S().mor = clamp(S().mor + m, 0, 100); return (r ? '+' + r + ' ' + tr('racions') + ', ' : '') + '+' + m + ' ' + tr('de moral'); } },
    ration: { b: null },
    brandy: { b: 'Repartir un glop', go() { S().mor = clamp(S().mor + 7, 0, 100); S().fat = clamp(S().fat - 4, 0, 100); return '+7 ' + tr('de moral') + ', −4 ' + tr('de fatiga'); } },
    tobacco: { b: 'Repartir el tabac', go() { S().mor = clamp(S().mor + 5, 0, 100); return '+5 ' + tr('de moral'); } },
    // (26 December 2026) the kitchen and the crafts are the camp's (camp.js): from the knapsacks only what is eaten cold is shared out
    biscuits: { b: 'Repartir les galetes', go() { for (const m of men()) m.fa = Math.max(0, m.fa - 6); S().mor = clamp(S().mor + 5, 0, 100); return '+5 ' + tr('de moral') + ', −6 ' + tr('de fatiga'); } },
    habit: { b: 'Donar-la al que la té més gastada', ok: () => men().some(m => m.hb < 80), go() { const m = men().sort((a, b) => a.hb - b.hb)[0]; if (!m) return ''; m.hb = 100; m.mo = clamp(m.mo + 8, 0, 100); return m.n.split(' (')[0] + ' ' + tr('estrena casaca'); } },
    bandage: { b: 'Embenar els peus i les ferides', ok: () => men().some(m => m.cd === 'peus' || m.hp < 60), go() { const m = men().filter(q => q.cd === 'peus').concat(men().filter(q => q.hp < 60).sort((a, b) => a.hp - b.hp))[0]; if (!m) return ''; if (m.cd === 'peus') { m.cd = ''; m.cdd = 0; } m.hp = Math.min(100, m.hp + 20); return m.n.split(' (')[0] + ' ' + tr('ja camina millor'); } },
    shoes: { b: 'Donar-les a qui les porta rebentades', ok: () => men().some(m => m.sh < 35), go() { const m = men().sort((a, b) => a.sh - b.sh)[0]; if (!m) return ''; m.sh = 100; m.mo = clamp(m.mo + 4, 0, 100); add('shoes', 0); return m.n.split(' (')[0] + ' ' + tr('estrena sabates'); }, keepCount: true },
    socks: { b: 'Repartir els mitjons', go() { for (const m of men()) { m.sh = Math.min(100, m.sh + 6); m.fa = Math.max(0, m.fa - 4); } return tr('Peus calents: menys fatiga'); } },
    gaiters: { b: 'Donar-les a qui les necessita', ok: () => men().some(m => (m.po == null ? 100 : m.po) < 70), go() { const m = men().sort((a, b) => a.po - b.po)[0]; if (m) { m.po = 100; m.mo = clamp(m.mo + 3, 0, 100); } return m ? m.n.split(' (')[0] + ' ' + tr('té polaines noves') : ''; } },
    coat: { b: 'Donar-lo al que el té més gastat', ok: () => men().some(m => m.ct < 70), go() { const m = men().sort((a, b) => a.ct - b.ct)[0]; if (!m) return ''; m.ct = 100; m.mo = clamp(m.mo + 3, 0, 100); return m.n.split(' (')[0] + ' ' + tr('té capot nou'); } },
    shirt: { b: 'Donar-la a qui la necessita', go() { const m = men().sort((a, b) => a.mo - b.mo)[0]; if (m) { m.mo = clamp(m.mo + 6, 0, 100); m.hp = Math.min(100, m.hp + 5); } return m ? m.n.split(' (')[0] + ' ' + tr('es posa una camisa neta') : ''; } },
    flints: { b: 'Una pedra a qui no en té', ok: () => men().some(m => m.fl < 1), go() { CO().act.allFlints(); return tr('Tothom té pedra'); }, keepCount: true },
    cartridges: { b: 'Repartir-los', go() { S().mor = clamp(S().mor + 2, 0, 100); return tr('Cartutxeres plenes: els homes van més tranquils'); } },
    oil: { b: 'Netejar els fusells', go() { for (const m of men()) m.mu = Math.min(100, m.mu + 18); return tr('Panys greixats: els fusells fallaran menys'); } },
    gift: { b: 'Donar-ho a un home', go(it) { const m = men().sort((a, b) => a.mo - b.mo)[0]; if (m) m.mo = clamp(m.mo + 8, 0, 100); S().mor = clamp(S().mor + 1, 0, 100); return m ? m.n.split(' (')[0] + ' ' + tr('ho guarda com un tresor') : ''; } },
    cash: { b: 'Canviar-lo (3 sous)', go() { S().sous += 3; return '+3 sous'; } },
    wood: { b: null }, camp: { b: null }, cook: { b: null }, sell: { b: null }, keep: { b: null }, passive: { b: null }
  };
  const HOWTO = {
    ration: 'La companyia en menja una ració cada dia. El forner i la cantinera en venen.',
    wood: 'No cal fer res: quan acampis (K), es cremarà i els homes descansaran millor.',
    camp: 'Al campament (K), els homes en fan roba, calçat i cartutxos als tallers. També ho treballen el sastre i el sabater d\'una vila.',
    cook: 'Es cuina al campament (K): la cuina té les receptes.',
    sell: 'Es pot vendre a les botigues i a la cantinera (pestanya Vendre).',
    keep: 'Es guarda per a un encàrrec.',
    passive: 'N\'hi ha prou de portar-la.'
  };
  function useIt(id) {
    const it = I[id], U = it && USE[it.use]; if (!U || !U.go || count(id) < 1) return '';
    if (U.ok && !U.ok()) return tr('Ara mateix ningú no ho necessita.');
    const r = U.go(it); if (!U.keepCount) add(id, -1); else if (id === 'shoes') CO().stock.take('shoes');
    if (CO()) CO().sync(); WD().save(); window.SFX && SFX.click && SFX.click();
    return r;
  }

  // ---------- things to pick up on the way ----------
  // Seeded along the roads (a few metres off the way, so that the column passes over them), by the region and the place:
  // the woods give mushrooms, firewood, herbs and now and then a tusk; the hedged country berries and eggs; the marsh
  // feathers and eggs; every road its lost things. A spot is renewed after four days.
  const TABLE = {
    ardennes: [['mushrooms', 5], ['firewood', 4], ['herbs', 2], ['berries', 1], ['wool', 1.5], ['tusk', 0.6], ['honey', 0.6]],
    bocage: [['berries', 4], ['eggs', 3], ['herbs', 2], ['firewood', 1.5], ['wool', 1.5], ['cabbage', 1.5], ['honey', 1]],
    brabant: [['eggs', 2], ['berries', 2], ['herbs', 1], ['feathers', 1.5], ['cabbage', 2], ['woad', 1.5], ['tobacco', 0.8]],
    marsh: [['feathers', 4], ['eggs', 2], ['herbs', 1.5], ['linen', 0.6]],
    flanders: [['eggs', 2], ['feathers', 2], ['tobacco', 1], ['berries', 1], ['woad', 2], ['linen', 1], ['cabbage', 1.5]],
    valley: [['mushrooms', 2], ['berries', 2], ['herbs', 2], ['firewood', 2], ['eggs', 1], ['wool', 1], ['cabbage', 1]]
  };
  const ROADSIDE = [['pipe', 3], ['cards', 2], ['rosary', 1.5], ['rope', 2.5], ['socks', 1.5], ['bayonet', 1.2], ['cartridges', 2], ['flints', 2.5], ['buttons', 1.2],
    ['shirt', 0.8], ['oilkit', 1], ['oldcoat', 2.2], ['thread', 2], ['nails', 1.6], ['lead', 1.6], ['salt', 0.8], ['medal', 0.35], ['compass', 0.25], ['spyglass', 0.2], ['brandy', 0.8]];
  const pickW = (L, u) => { const t = L.reduce((a, b) => a + b[1], 0); let s = 0; for (const [k, w] of L) { s += w / t; if (u < s) return k; } return L[L.length - 1][0]; };
  let SPOTS = null;
  function spots() {
    if (SPOTS) return SPOTS;
    const d = D(); if (!d) return [];
    let s = 90127; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const out = [], BIO = window.V3D_BIOMES;
    const ok = (x, y) => x > 20 && y > 20 && x < d.w - 20 && y < d.h - 20 && !d.places.some(p => p.k === 'town' && Math.hypot(p.x - x, p.y - y) < p.r);
    for (const r of d.roads) {
      const P = r.pts; let carry = R() * 60;
      for (let i = 1; i < P.length; i++) {
        const a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1) continue;
        let t = carry;
        while (t < L) {
          const f = t / L, x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f, side = R() < 0.5 ? -1 : 1, off = 3.2 + R() * 2;
          const px = x - (b[1] - a[1]) / L * off * side, py = y + (b[0] - a[0]) / L * off * side;
          if (ok(px, py) && R() < 0.55) {
            const reg = BIO && BIO.active() ? BIO.name(px, py) : 'bocage';
            const id = R() < 0.3 ? pickW(ROADSIDE, R()) : pickW(TABLE[reg] || TABLE.bocage, R());
            out.push({ k: 'P' + out.length, x: px, y: py, id, n: id === 'eggs' || id === 'mushrooms' || id === 'berries' ? 1 + (R() < 0.4 ? 1 : 0) : 1 });
          }
          t += 95 + R() * 110;
        }
        carry = t - L;
      }
    }
    return SPOTS = out;
  }
  const PICK_R = 6.5, RENEW = 4;
  const free = p => { const g = W().picked || {}; return !(p.k in g) || W().day - g[p.k] >= RENEW && !I[p.id].once; };
  // the one thing laid for the guided first day (journal.js, FIRST): while it lasts it is the only one there is
  let laid = null;
  const firstOn = () => !!(window.FIRST && FIRST.on());
  const awake = () => !WD().feat || WD().feat('items');                    // the awakening of the world (world.js, piece C)
  function tick(dt, h) {
    if (laid && Math.hypot(laid.x - h[0], laid.y - h[1]) < PICK_R + 1) { const p = laid; laid = null; add(p.id, p.n); window.SFX && SFX.ding && SFX.ding(); toastItem(p.id, p.n); W().pickTold = 1; p.got(); }
    if (firstOn()) return;
    if (!awake()) return;                                                   // the things by the road still sleep: nobody picks them up
    for (const p of spots()) {
      if (Math.abs(p.x - h[0]) > PICK_R || Math.abs(p.y - h[1]) > PICK_R || !free(p) || Math.hypot(p.x - h[0], p.y - h[1]) > PICK_R) continue;
      if (['compass', 'spyglass', 'medal'].includes(p.id) && count(p.id) > 0) { W().picked = W().picked || {}; W().picked[p.k] = W().day; continue; }
      W().picked = W().picked || {}; W().picked[p.k] = W().day; add(p.id, p.n);
      window.SFX && SFX.ding && SFX.ding();
      toastItem(p.id, p.n);
      if (!W().pickTold) { W().pickTold = 1; setTimeout(() => say('Mira, ja han recollit alguna cosa.', 7500), 2500); }
    }
  }
  function toastItem(id, n, head) {
    WD().toast('<span class="itT"><img src="' + thumb(id) + '" alt=""><span><small>' + tr(head || 'Recollit pel camí') + '</small>' + tr(I[id].n) + (n > 1 ? ' ×' + n : '') + '</span></span>', 3600);
  }
  // the spot provider for world.js: the marks over the view, the map and the minimap (with the compass, every spot near)
  WD() && WD().spot({
    feat: 'items',
    // asleep: the first thing by the road near the column (Lefon sees it) awakens them, with the company's store
    wake(t) { for (const p of spots()) if (free(p) && Math.abs(p.x - t[0]) < 24 && Math.abs(p.y - t[1]) < 24 && Math.hypot(p.x - t[0], p.y - t[1]) < 24) { W().pickTold = 1; return { names: ['items', 'stores'], item: p.id }; } return null; },
    near: () => null,
    icons(t) {
      if (firstOn()) return laid ? [[laid.x, laid.y, 0.9, 'item:' + laid.id, '']] : [];
      const out = [], r = count('compass') ? 60 : 35;
      for (const p of spots()) if (free(p) && Math.abs(p.x - t[0]) < r && Math.abs(p.y - t[1]) < r) out.push([p.x, p.y, 0.9, 'item:' + p.id, '']);
      return out;
    },
    map(ico, seenAt) { if (firstOn()) return; if (!count('compass')) return; const t = WD().head(); for (const p of spots()) if (free(p) && seenAt(p.x, p.y) && Math.hypot(p.x - t[0], p.y - t[1]) < 400) ico(p.x, p.y, 'pickup', null, 16); }
  });

  // ---------- the inventory (journal.js, tab «Magatzem») ----------
  const css = document.createElement('style');
  css.textContent = `
    .itT{display:flex;align-items:center;gap:10px} .itT img{width:44px;height:44px;object-fit:contain;filter:drop-shadow(0 2px 3px rgba(0,0,0,.4))} .itT small{display:block;font:700 10.5px var(--glab);letter-spacing:.1em;text-transform:uppercase;color:var(--gtm)}
    #jPanel .inv{flex:1;min-height:0;display:flex;gap:18px}
    #jPanel .inv .il{flex:1;overflow:auto;padding-right:6px}
    #jPanel .inv .purse{display:flex;gap:18px;align-items:center;font:600 14px var(--glab);color:var(--gtm);margin:0 0 6px}
    #jPanel .inv .purse b{font:600 24px var(--ghead);color:var(--ga);margin-right:4px}
    #jPanel .inv .slots{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:10px}
    #jPanel .inv .sl{position:relative;aspect-ratio:1;border-radius:14px;background:var(--gc);border:1px solid var(--gce);cursor:pointer;padding:6px!important;display:flex;align-items:center;justify-content:center;transition:transform .1s,border-color .15s}
    #jPanel .inv .sl:hover{border-color:var(--ga);transform:translateY(-2px)} #jPanel .inv .sl.on{border-color:var(--ga);background:var(--gch);box-shadow:0 0 0 2px var(--ga) inset}
    #jPanel .inv .sl img{width:86%;height:86%;object-fit:contain;filter:drop-shadow(0 3px 3px rgba(0,0,0,.35))}
    #jPanel .inv .sl b{position:absolute;right:7px;bottom:5px;font:700 14px var(--glab);color:var(--gt);text-shadow:0 1px 2px rgba(0,0,0,.6)}
    #jPanel .inv .sl.new::after{content:'';position:absolute;left:7px;top:7px;width:9px;height:9px;border-radius:50%;background:var(--gred)}
    #jPanel .inv .sl.zero{opacity:.32;cursor:default} #jPanel .inv .sl.zero:hover{transform:none;border-color:var(--gce)}
    #jPanel .inv .ir{width:360px;flex:none;overflow:auto;padding:4px 6px 4px 18px;border-left:1px solid var(--grule)}
    #jPanel .inv .big{display:block;width:200px;height:200px;margin:0 auto 6px;object-fit:contain;filter:drop-shadow(0 8px 10px rgba(0,0,0,.35))}
    #jPanel .inv h3{font:italic 600 28px/1.1 var(--ghead);color:var(--ga);margin:4px 0 4px} #jPanel .inv .cn{font:700 11.5px var(--glab);letter-spacing:.1em;text-transform:uppercase;color:var(--gtm)}
    #jPanel .inv .ds{font:500 16px/1.5 var(--glab);color:var(--gt);margin:10px 0} #jPanel .inv .hs{font:italic 600 16px/1.45 var(--ghead);color:var(--gtm);border-left:3px solid var(--ge);padding:2px 0 2px 12px;margin:0 0 12px}
    #jPanel .inv .us{font:600 14px/1.45 var(--glab);color:var(--gt);padding:10px 12px;border-radius:10px;background:var(--gc);border:1px solid var(--gce);margin:0 0 10px}
    #jPanel .inv .res{font:600 14px var(--glab);color:var(--ga);margin:8px 0}`;
  document.head.appendChild(css);
  let sel = null, res = '';
  function html() {
    const w = W(), all = Object.values(I);
    const have = all.filter(it => count(it.id) > 0);
    if (!sel || !I[sel] || count(sel) < 1) sel = (have[0] || all[0]).id;
    const seen = w.seenItems || {};
    let L = '<div class="purse"><span><b>' + w.stats.sous + '</b>sous</span><span><b>' + have.length + '</b>' + tr('coses diferents') + '</span><span style="margin-left:auto">' + tr('Clica una cosa per veure què és i per a què serveix.') + '</span></div>';
    for (const [c, cn] of CATS) {
      const list = all.filter(it => it.cat === c && (count(it.id) > 0 || (c !== 'quest' && seen[it.id])));
      if (!list.length) continue;
      L += '<div class="sec">' + tr(cn) + '</div><div class="slots">' + list.map(it => {
        const n = count(it.id);
        return '<button type="button" class="sl' + (it.id === sel ? ' on' : '') + (n ? '' : ' zero') + (w.newIt && w.newIt[it.id] ? ' new' : '') + '" data-it="' + it.id + '" title="' + esc(tr(it.n)) + '"><img src="' + thumb(it.id) + '" alt=""><b>' + (n > 1 ? n : '') + '</b></button>';
      }).join('') + '</div>';
    }
    if (!have.length) L += '<div class="empty">' + tr('Les motxilles són buides. Els homes aniran recollint coses pel camí.') + '</div>';
    const it = I[sel], n = count(sel), U = USE[it.use];
    let R = '<img class="big" src="' + thumb(sel) + '" alt=""><div class="cn">' + tr(CATS.find(c => c[0] === it.cat)[1]) + ' · ' + tr('en tens') + ' ' + n + (it.v ? ' · ' + tr('val uns') + ' ' + it.v + ' sous' : '') + '</div><h3>' + esc(tr(it.n)) + '</h3>' +
      '<p class="ds">' + esc(tr(it.d)) + '</p>' + (it.h ? '<p class="hs">' + esc(tr(it.h)) + '</p>' : '');
    if (U && U.b) R += '<button type="button" class="btn-main" data-use="' + sel + '"' + (n < 1 || (U.ok && !U.ok()) ? ' disabled' : '') + '>' + tr(U.b) + '</button>' + (U.ok && !U.ok() ? '<div class="us">' + tr('Ara mateix ningú no ho necessita.') + '</div>' : '');
    else if (HOWTO[it.use]) R += '<div class="us">' + tr(HOWTO[it.use]) + '</div>';
    if (it.use !== 'ration' && it.use !== 'keep' && it.cat !== 'quest' && it.use !== 'sell') R += '<div class="us" style="opacity:.8">' + tr('També es pot vendre a les botigues.') + '</div>';
    if (res) R += '<div class="res">✓ ' + esc(res) + '</div>';
    return '<div class="inv"><div class="il">' + L + '</div><div class="ir">' + R + '</div></div>';
  }
  function click(e) {
    const a = e.target.closest('[data-it]'); if (a) { sel = a.dataset.it; res = ''; const w = W(); if (w.newIt) delete w.newIt[sel]; return true; }
    const u = e.target.closest('[data-use]'); if (u) { res = useIt(u.dataset.use); return true; }
    return false;
  }
  const H = window.WORLD_HOOKS;
  if (H) { const t0 = H.tick; H.tick = function (dt, h) { t0.apply(this, arguments); if (WD().inWorld() && !WD().cardOn()) tick(dt, h); }; }
  window.ITEMS = { I, CATS, thumb, count, add, take, use: useIt, html, click, spots, lay: p => { laid = p; }, toast: toastItem, select: id => { sel = id; res = ''; } };
})();
