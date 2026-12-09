// 9e Simulator · web3d prototype: Biberon's walking stories (docs/OPEN_WORLD_NEXT_LEVEL.md §11; owner, 4 December 2026:
// "vull mes histories del biberon mentre camines, però que tinguin sentit").
//
// A bank of short stories that Biberon tells on the road when nothing else is being said: one every few minutes of
// marching (never at a halt, never over another line, a talk, a card, the bivouac or a song). Each is tied to what is
// round the company at that moment, and the bank prefers the stories that fit best:
// - the region (Entre-Sambre-et-Meuse, the Ardennes and the Meuse, the Avesnois, maritime Flanders, the Lys, Brabant);
// - a kind of place near the head of the column: a river, a wood, a church, a mill, the marsh, a town, a field the 9e
//   has already won (by the mission's post);
// - the hour (dawn, dusk, night), the rain;
// - the company's state: hungry, tired, new or worn-out shoes, a man in hospital (named), morale high or low;
// - the campaign's progress (CAMP_PROG): Biberon only remembers what has happened (after: a mission won) and never what
//   is still to come.
// Biberon is Terry (the campaign bible): born in Marseille, a cook's boy at an inn of the port, a volunteer of 1791 in
// the old Chasseurs des Cévennes, now the 9e. Many stories are two or three lines answered by Lefon or the sergeant
// Louis; some end with a question to the captain. None repeats until the whole bank has been told (W.stories.used).
// Lines: Biberon through INTERLUDE.sayNow; Lefon and Louis through the page's reac() with their portraits, keeping
// INTERLUDE's busy time so that nothing else speaks over them. The texts are in Catalan; the English goes to i18n/en.json.
(() => {
  'use strict';
  const tr = s => (typeof i18nTr === 'function' ? i18nTr(s) : s);
  const WD = () => window.WORLD, IL = () => window.INTERLUDE;
  const D = () => window.WALK_OPEN && window.WALK_OPEN.mon1;

  // ---------- the bank ----------
  // c: the conditions (all must hold): reg [keys], near ('river' | 'wood' | 'church' | 'mill' | 'marsh' | 'town'),
  //   field (a mission whose field is near and won), hr ('dawn' | 'day' | 'dusk' | 'night'), rain, st ('hungry' |
  //   'tired' | 'newshoes' | 'worn' | 'hosp' | 'lowmor' | 'highmor'), after (a mission won), before (a mission not won).
  // L: the lines, [who, text]: b Biberon (bs smiling, ba pointing), l Lefon, s the sergeant Louis. {man}: the man in
  //   hospital; {town}: the town near.
  const BANK = [
    // ----- Terry's own life -----
    { id: 'marsella', c: {}, L: [['bs', 'Saps d\'on vinc, chasseur? De Marsella. El meu pare tenia una barca de pesca, i jo, de petit, pelava cebes a la cuina d\'una fonda del port.'],
      ['l', 'Per això cuina tan bé, en Biberon. Quan hi ha alguna cosa per cuinar.']] },
    { id: 'nom', c: {}, L: [['bs', 'Em diuen Biberon des del primer dia. Em vaig presentar al batalló amb una carabassa plena de llet de cabra, que m\'havia posat la meva mare.'],
      ['s', 'I encara no ha après a beure vi com un home.'], ['b', 'Ni ho aprendré, sergent: el vi el poso a la cassola.']] },
    { id: 'varennes', c: {}, L: [['b', 'Em vaig allistar l\'estiu del noranta-u, quan el rei va fugir i el van atrapar a Varennes. A Marsella tothom deia que la pàtria era en perill, i jo m\'ho vaig creure.'],
      ['b', 'Capità, i vós? Per què us vau fer soldat?']] },
    { id: 'cevennes', c: {}, L: [['b', 'Quan vaig arribar, el batalló encara es deia Chasseurs des Cévennes. Els vells parlaven occità, com a casa meva: em pensava que m\'havia equivocat d\'exèrcit.'],
      ['l', 'I ara parles francès com un notari de París.'], ['bs', 'Com un notari de Marsella, Lefon. Que és millor.']] },
    { id: 'forts', c: {}, L: [['b', 'L\'abril del noranta, a Marsella, la guàrdia nacional va prendre els forts del port, que tenien els canons girats cap a la ciutat. Jo era a la cuina i vaig sentir les campanes.'],
      ['bs', 'Al meu amo li va saber greu: aquell dia ningú no va venir a dinar.']] },
    { id: 'pesta', c: { near: 'town' }, L: [['b', 'La meva àvia explicava la pesta del vint, a Marsella: un vaixell de Llevant, una quarantena mal feta, i mitja ciutat morta en un estiu.'],
      ['s', 'Per això el cirurgià vol que bullim l\'aigua?'], ['b', 'Per això, sergent. I per això jo la bullo amb farigola.']] },
    { id: 'mare', c: {}, L: [['b', 'Cada mes escric a la meva mare. Ella no sap llegir, i el rector li llegeix les cartes.'],
      ['bs', 'Per això no hi poso mai res que no pugui sentir un capellà.']] },
    { id: 'molins', c: { near: 'mill' }, L: [['ba', 'A Marsella, al barri de dalt, hi havia molins de vent com aquest. Ara només en queda el nom: el barri dels Molins.'],
      ['l', 'I tu hi vas pujar mai?'], ['bs', 'Un cop, a robar farina per a la fonda. Me\'n vaig endur una plantofada i un sac. Encara no sé quina de les dues coses pesava més.']] },
    { id: 'mar', c: { reg: ['fl'] }, L: [['b', 'El mar d\'aquí és gris i fa fred. El nostre és blau i fa olor de pi. Si mai véns a Marsella, chasseur, et convido a sopar a cal meu pare.'],
      ['b', 'Capità, vós també hi vindríeu?']] },

    // ----- the weather and the hour -----
    { id: 'pluja', c: { rain: true }, L: [['b', 'A Marsella plou quatre dies l\'any, i quan plou, la gent es queda a casa. Aquí plou quatre dies la setmana i la gent va al mercat.'],
      ['l', 'Aquí, si esperes que pari de ploure, et mors de gana.']] },
    { id: 'pedra', c: { rain: true }, L: [['ba', 'Amb aquesta pluja, embolica la pedra del fusell amb un drap. Un fusell mullat és un bastó molt car.'],
      ['s', 'I la cartutxera ben tancada. Qui mulli la pólvora, la paga.']] },
    { id: 'polar', c: { hr: 'night' }, L: [['ba', 'De nit, a Marsella, els pescadors es guien per l\'estrella polar. Mira-la: aquella, a la cua de l\'Óssa Petita. Si un dia et perds, el nord és allà.'],
      ['l', 'Jo, si em perdo, segueixo l\'olor de la cuina d\'en Biberon.']] },
    { id: 'quivive', c: { hr: 'night' }, L: [['s', 'De nit, si el sentinella crida «Qui viu?», es contesta «França», i després el mot d\'ordre. Qui no el sap, s\'arrisca a una bala.'],
      ['b', 'Un cop un tambor va contestar «Biberon». Encara riuen.'], ['l', 'I encara no sabem per què no li van disparar.']] },
    { id: 'alba', c: { hr: 'dawn' }, L: [['b', 'L\'alba és l\'hora dels atacs. Els austríacs ho saben, i nosaltres sabem que ho saben. Per això, a l\'alba, no dorm ningú.']] },
    { id: 'sopa', c: { hr: 'dusk' }, L: [['b', 'A aquesta hora, a la fonda del port, començàvem la sopa de peix: peixos de roca, safrà, all, oli… i pa torrat a sota.'],
      ['l', 'Calla, Biberon, que tinc gana.'], ['bs', 'Per això ho dic: la gana fa caminar.']] },

    // ----- the places on the way -----
    { id: 'gual', c: { near: 'river' }, L: [['ba', 'Vigila que en Lefon no et faci de guia pel gual. L\'últim cop va dir que l\'aigua era poc fonda.'],
      ['l', 'I era poc fonda! El que era fondo era el fang.']] },
    { id: 'meuse', c: { near: 'river', reg: ['ar'] }, L: [['b', 'La Meuse baixa fins a Holanda i acaba al mar del Nord. Els barquers de Givet hi baixen pissarra de Fumay i pugen tabac i cafè.'],
      ['b', 'Capità, vós heu vist mai el mar?']] },
    { id: 'sambre', c: { near: 'river', reg: ['sm'] }, L: [['b', 'El Sambre és un riu petit i mandrós, però té molts ponts. I a cada pont, tard o d\'hora, algú hi ha de fer guàrdia.'],
      ['l', 'Doncs que la facin els de l\'altra companyia.']] },
    { id: 'lli', c: { near: 'river', reg: ['ly'] }, L: [['ba', 'Aquelles basses de vora el Lys són per amarar el lli. Per això fa aquesta pudor: el lli es podreix una mica abans de fer-se tela.'],
      ['l', 'I d\'aquesta pudor en surten les camises bones?'], ['bs', 'Les de Courtrai, les millors d\'Europa. Les nostres, no: les nostres surten del magatzem.']] },
    { id: 'bosc', c: { near: 'wood' }, L: [['s', 'Silenci a les files! Al bosc, una columna fa més soroll que un mercat.'],
      ['b', 'Té raó el sergent, chasseur. Un hússar a cavall ens sentiria a mitja llegua, i nosaltres a ell no.']] },
    { id: 'llops', c: { near: 'wood', reg: ['ar'] }, L: [['b', 'A les Ardenes encara hi ha llops. A l\'hivern baixen als pobles, i els pagesos tenen una forca darrere la porta.'],
      ['l', 'Llops! Si en ve un, me\'l menjo jo.'], ['bs', 'Amb quina cassola, Lefon?']] },
    { id: 'carboners', c: { near: 'wood', reg: ['ar', 'sm', 'av'] }, L: [['ba', 'Aquelles fumeres del bosc són de carboners. Fan carbó per a les fargues de la vall: sense carbó no hi ha ferro, i sense ferro no hi ha canons.']] },
    { id: 'bolets', c: { near: 'wood' }, L: [['b', 'Si veus bolets vora el camí, digues-m\'ho. Però no els toquis fins que no els vegi jo: en Lefon diu que els coneix tots.'],
      ['l', 'I els conec!'], ['bs', 'Per això ho dic.']] },
    { id: 'jurament', c: { near: 'church' }, L: [['b', 'A França els capellans van haver de jurar la Constitució: els uns van jurar, i els altres s\'han hagut d\'amagar.'],
      ['b', 'La meva mare només va a missa dels que no han jurat. Diu que Déu no és cap funcionari.']] },
    { id: 'campanes', c: { near: 'church', after: 'c1n3' }, L: [['b', 'A França baixen les campanes dels campanars per fondre-les i fer-ne canons. Només en deixen una per parròquia.'],
      ['s', 'Millor un canó que toca que una campana que només avisa.'], ['b', 'Sergent, a vós us sentirà Déu i a mi la meva mare. No sé què és pitjor.']] },
    { id: 'aspes', c: { near: 'mill', reg: ['fl', 'ly', 'br'] }, L: [['ba', 'Fixa\'t en les aspes del molí. Quan el moliner descansa, les deixa en creu; quan hi ha un dol a la casa, les deixa inclinades. A Flandes es parlen així, de molí a molí.'],
      ['l', 'I quan s\'acosten els anglesos, com les posen?'], ['bs', 'De pressa, Lefon.']] },
    { id: 'llumetes', c: { near: 'marsh' }, L: [['b', 'De nit, al pantà, s\'hi veuen llumetes que van i vénen. Els pagesos diuen que són ànimes; el cirurgià diu que és gas dels joncs podrits.'],
      ['l', 'I tu què dius?'], ['b', 'Jo dic que no hi passem de nit.']] },

    // ----- the regions -----
    { id: 'cervesa', c: { reg: ['br'] }, L: [['bs', 'Al Brabant fan cervesa a cada poble, i cada poble diu que la seva és la millor. Les he tastades totes, per comprovar-ho.'],
      ['l', 'I quina és la millor?'], ['bs', 'La que paga un altre.']] },
    { id: 'maroilles', c: { reg: ['av'] }, L: [['b', 'El formatge de Maroilles el feien els monjos de l\'abadia. Ara l\'abadia és bé nacional i el formatge el fan els pagesos.'],
      ['bs', 'Fa la mateixa pudor. Fins aquí la Revolució no hi ha arribat.']] },
    { id: 'dillon', c: { reg: ['fl', 'ly'] }, L: [['b', 'A Lille, l\'abril del noranta-dos, els soldats del general Dillon van fugir davant dels austríacs abans de lluitar, i en tornar a la vila el van matar ells mateixos.'],
      ['s', 'Per això un batalló es fa amb disciplina, i no amb crits.']] },

    // ----- the company -----
    { id: 'pedra_sopa', c: { st: 'hungry' }, L: [['b', 'Quan no hi ha res a l\'olla, a Marsella fèiem la sopa de pedra: una pedra ben rentada, i tot el que els veïns hi volguessin posar.'],
      ['s', 'Aquí els veïns hi posaran els austríacs.'], ['bs', 'Doncs que els rentin bé.']] },
    { id: 'maximum', c: { st: 'hungry', after: 'c1n6' }, L: [['b', 'Des que hi ha el maximum, el pa té un preu fix i els forners no en volen fer. La llei diu que n\'hi ha. Els forns diuen que no.']] },
    { id: 'cuneta', c: { st: 'tired' }, L: [['s', 'Ningú no s\'asseu fins que no ho digui jo!'],
      ['b', 'Té raó, chasseur: si et deixes caure a la cuneta, les cames et diran que ja n\'hi ha prou i no voldran tornar a aixecar-se. Quan trobem un lloc sec, fem Halte – Repos.']] },
    { id: 'sabates', c: { st: 'newshoes' }, L: [['bs', 'Sabates noves! Ara fan mal, i d\'aquí a una setmana seran les millors. Recorda: avui al peu dret, demà a l\'esquerre, que són iguals.'],
      ['l', 'I jo que em pensava que en Biberon tenia els peus torts.']] },
    { id: 'soles', c: { st: 'worn' }, L: [['b', 'Mitja companyia camina amb les soles foradades. Hi posem palla, cartró, paper d\'assignat…'],
      ['l', 'Al final, l\'assignat serveix per a alguna cosa.']] },
    { id: 'hospital', c: { st: 'hosp' }, L: [['b', 'Pobre {man}. Els hospitals de l\'exèrcit fan més por que les bales: de cada deu que hi entren amb febre, no tots en surten.'],
      ['s', 'En {man} en sortirà. Té el cap massa dur per morir-se d\'una febre.'], ['b', 'Que Déu us escolti, sergent.']] },
    { id: 'viena', c: { st: 'highmor' }, L: [['bs', 'Avui les files van bé, chasseur. Quan la companyia camina així, sembla que podríem arribar a Viena.'],
      ['l', 'A Viena hi fan bons pastissos, diuen.'], ['b', 'I bona cavalleria. Anem a poc a poc.']] },
    { id: 'baixos', c: { st: 'lowmor' }, L: [['b', 'Els homes estan baixos, capità. Una cançó, un glop d\'aiguardent o un sostre de palla, i tornaran a ser els d\'abans.'],
      ['b', 'O potser els diríeu vós unes paraules, capità?']] },
    { id: 'assignat', c: {}, L: [['b', 'Amb un assignat de cinc lliures, a Marsella, la meva mare comprava pa per a una setmana. Ara aquí no me\'n donen ni una barra.'],
      ['l', 'Doncs fes-ne paper de fumar.']] },

    // ----- the campaign so far (only what has happened) -----
    { id: 'marsellesa', c: { after: 'c1n1' }, L: [['bs', 'Saps per què ara en diuen la Marsellesa, del Chant de guerre? Perquè els federats de Marsella la cantaven pel camí de París, l\'estiu del noranta-dos.'],
      ['l', 'Tot ho has de portar cap a casa teva, eh?'], ['bs', 'No és culpa meva que a Marsella hi passin coses, Lefon.']] },
    { id: 'valmy', c: { after: 'c1n1' }, L: [['b', 'A Valmy, el setembre del noranta-dos, els prussians no van trencar la línia: es van aturar davant dels canons de Kellermann, sota la pluja. L\'endemà es va proclamar la República.'],
      ['l', 'I nosaltres, on érem?'], ['b', 'Lluny, Lefon. A la història no hi surt tothom.']] },
    { id: 'rei', c: { after: 'c1n1' }, L: [['b', 'Quan van dir que havien guillotinat el rei, a la companyia ningú no va parlar en tot el dia. Ni els que cridaven més.'],
      ['b', 'Capità, vós què vau pensar aquell dia?']] },
    { id: 'dumouriez', c: { after: 'c1n3' }, L: [['b', 'Encara no m\'ho crec: Dumouriez, el de Jemappes, es va passar als austríacs. I el nostre cap, Segond, amb ell.'],
      ['s', 'Els generals van i vénen. El batalló es queda.']] },
    { id: 'llevada', c: { after: 'c1n3' }, L: [['b', 'Amb la llevada en massa arribaran nois de totes les viles: fills de forners, d\'escrivents, de pagesos. Com jo fa dos anys.'],
      ['l', 'Com tu? Que Déu ens agafi confessats.']] },
    { id: 'york', c: { after: 'c1n5', reg: ['fl'] }, L: [['b', 'Quan el duc de York va aixecar el setge de Dunkerque, va deixar els canons grossos a la platja.'],
      ['l', 'Els anglesos són bons mariners, però marxen de pressa.']] },
    { id: 'calendari', c: { after: 'c1n7' }, L: [['b', 'Ara ja no hi ha octubre ni novembre: hi ha vendemiari, brumari i frimari. I la setmana té deu dies, i el dia de descans és el desè.'],
      ['l', 'Deu dies per descansar-ne un? Això ho ha pensat algú que no marxa.']] },
    { id: 'carnot', c: { after: 'c1n7' }, L: [['b', 'Diuen que a Wattignies, Carnot, el del Comitè, va agafar un fusell i va marxar al cap d\'una columna. Un membre del govern amb fusell!'],
      ['s', 'Que ho provi a la pluja, amb la pedra mullada.']] },
    { id: 'amalgama', c: { after: 'c1n8' }, L: [['b', 'Ara a la mitja brigada hi ha de tot: els vells del batalló i els voluntaris de Bas-Rhin i de l\'Ain. Els vells diuen que els voluntaris no saben marxar; els voluntaris, que els vells no saben cantar.'],
      ['l', 'I tu què ets, Biberon?'], ['bs', 'Jo sé marxar i cantar. Sóc de Marsella.']] },
    { id: 'saintjust', c: { after: 'c1n8' }, L: [['b', 'Saint-Just, el representant, té vint-i-sis anys i fa afusellar els oficials que reculen. Diuen que no dorm mai.'],
      ['s', 'Doncs no reculem, i dormirem nosaltres.']] },

    // ----- the fields already won -----
    { id: 'f_florennes', c: { field: 'c1n1' }, L: [['b', 'Per aquí vam cobrir dues hores la retirada de Gouvion. Hi van caure el lieutenant-colonel Saint-Sauveur i el capità Dupin.'],
      ['b', 'Cada vegada que hi passo em trec el barret. Fes-ho tu també, chasseur.']] },
    { id: 'f_middelwinden', c: { field: 'c1n2' }, L: [['ba', 'Aquell túmul de Middelwinden el vam prendre pel flanc. Els austríacs miraven endavant i nosaltres vam arribar pel costat.'],
      ['l', 'I ens vam quedar els cavalls!'], ['bs', 'Que no te\'n vas vendre un a un marxant de Tirlemont, Lefon?'], ['l', 'Això no es pot provar.']] },
    { id: 'f_panta', c: { field: 'c1n4' }, L: [['b', 'Te\'n recordes, del pantà? Aigua fins a la cintura, la cartutxera al cap i ni un soroll. Els hannoverians encara es pregunten d\'on vam sortir.']] },
    { id: 'f_hondschoote', c: { field: 'c1n5' }, L: [['ba', 'Aquí, darrere l\'estacada, hi havia els hannoverians. Vam fer foc a pocs passos, i quan van començar a recular, ningú no s\'ho creia.'],
      ['s', 'Jo sí. Ho vaig veure a les seves cares.']] },
    { id: 'f_wervicq', c: { field: 'c1n6' }, L: [['b', 'Wervicq. Carrer per carrer, casa per casa, i els holandesos tirant des de les finestres.'],
      ['s', 'Aquí vaig aprendre que una porta tancada és més perillosa que un canó.']] },
    { id: 'f_thuin', c: { field: 'c1n9' }, L: [['ba', 'Thuin. El cap de batalló Kuhmann va ser el primer d\'entrar a les redoutes. Tot just tornava d\'una suspensió, i va voler ser el primer.'],
      ['l', 'Hi ha qui torna de vacances i es posa a treballar de seguida.']] }
  ];

  // ---------- what is round the company ----------
  const REG = { 'Entre-Sambre-et-Meuse': 'sm', 'Ardenes': 'ar', 'Avesnois': 'av', 'Flandes marítim': 'fl', 'La vall del Lys': 'ly', 'Brabant': 'br' };
  const TOWNREG = { dunkerque: 'fl', ypres: 'fl', lille: 'ly', tournai: 'ly', mons: 'sm', charleroi: 'sm', maubeuge: 'av', namur: 'ar', givet: 'ar', bruxelles: 'br' };
  const won = id => !!(typeof CAMP_PROG !== 'undefined' && CAMP_PROG[id]);
  const segD = (P, x, y) => { let best = 1e9; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L2)); best = Math.min(best, Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k)); } return best; };
  function ctx() {
    const d = D(), t = WD().head(), W = WD().state(), S = W.stats, [x, y] = t, near = {};
    let reg = null;
    for (const r of d.regions || []) { const b = r.box; if (x >= b[0] && y >= b[1] && x <= b[2] && y <= b[3]) { reg = REG[r.region] || null; break; } }
    let town = null, td = 1e9;
    for (const p of d.places) if (p.k === 'town') { const dd = Math.hypot(p.x - x, p.y - y); if (dd < td) { td = dd; town = p; } }
    if (!reg && town) reg = TOWNREG[town.id] || 'sm';
    if (town && td < town.r + 40) near.town = true;
    for (const w of d.waters) if (w.pts && segD(w.pts, x, y) < 45) { near.river = true; break; }
    for (const w of d.woods) { const ex = (x - w[0]) / (w[2] + 30), ey = (y - w[1]) / (w[3] + 30); if (ex * ex + ey * ey < 1) { near.wood = true; break; } }
    for (const h of d.houses) if (h[4] === 'church' && Math.hypot(h[0] - x, h[1] - y) < 70) { near.church = true; break; }
    for (const m of d.mills) if (Math.hypot(m.x - x, m.y - y) < 60) { near.mill = true; break; }
    for (const m of d.marsh) { const cx = m.reduce((s, v) => s + v[0], 0) / m.length, cy = m.reduce((s, v) => s + v[1], 0) / m.length; if (Math.hypot(cx - x, cy - y) < 90) { near.marsh = true; break; } }
    const fields = d.posts.filter(p => won(p.mission) && Math.hypot(p.x - x, p.y - y) < 160).map(p => p.mission);
    const h = WD().tod ? WD().tod() : ((W.hour % 24) + 24) % 24, hr = h >= 5 && h < 8 ? 'dawn' : h >= 18 && h < 21.5 ? 'dusk' : h >= 21.5 || h < 5 ? 'night' : 'day';
    const C = window.COMPANY, A = C ? C.agg() : null, st = {};
    const fat = A ? A.fat : S.fat, mor = A ? A.mor : S.mor, sab = A ? A.sab : S.sab;
    if (S.pa <= 1) st.hungry = true;
    if (fat > 65) st.tired = true;
    if (sab > 92) st.newshoes = true;
    if (sab < 25 || (A && A.badShoes > 0.3)) st.worn = true;
    if (mor < 35) st.lowmor = true; else if (mor > 75) st.highmor = true;
    let man = null, lefon = true, louis = true;
    if (C && C.men) for (const m of C.men()) {
      const here = C.present(m), nm = m.n.split(' (')[0];
      if (/Lefon/.test(m.n)) lefon = here; else if (/Barrière/.test(m.n)) louis = here; else if (!here && !man && !/Biberon/.test(m.n)) man = nm;
    }
    if (man) st.hosp = true;
    return { reg, near, fields, hr, rain: !!(level && level.rain), st, man, lefon, louis, town: town ? tr(town.name) : '' };
  }
  // the awakening of the world (world.js, piece C): the stories about the company's state wait for the state, and
  // those about a man in hospital for the company screen
  const awake = n => !WD().feat || WD().feat(n);
  function fits(s, c) {
    const k = s.c;
    if (k.st && !awake(k.st === 'hosp' ? 'company' : 'stats')) return false;
    if (k.after && !won(k.after)) return false;
    if (k.before && won(k.before)) return false;
    if (k.reg && !k.reg.includes(c.reg)) return false;
    if (k.near && !c.near[k.near]) return false;
    if (k.field && !c.fields.includes(k.field)) return false;
    if (k.hr && k.hr !== c.hr) return false;
    if (k.rain && !c.rain) return false;
    if (k.st && !c.st[k.st]) return false;
    if (!c.lefon && s.L.some(l => l[0] === 'l')) return false;              // nobody answers from the hospital
    if (!c.louis && s.L.some(l => l[0] === 's')) return false;
    return true;
  }
  const score = s => ['reg', 'near', 'field', 'hr', 'rain', 'st'].filter(k => s.c[k]).length;

  // ---------- telling ----------
  const SS = () => { const W = WD().state(); if (!W.stories) W.stories = { used: [] }; return W.stories; };
  let mt = 0, next = 100, play = null, lastBusy = 0, quietT = 0;
  const POSE = { b: 'biberon', bs: 'biberon_somriu', ba: 'biberon_assenyala' };
  function choose() {
    const c = ctx(), S = SS();
    if (S.used.length >= BANK.length) S.used = [];
    const L = BANK.filter(s => !S.used.includes(s.id) && fits(s, c));
    if (!L.length) return null;
    const top = Math.max(...L.map(score)), best = L.filter(s => score(s) === top);
    return { s: best[Math.floor(Math.random() * best.length)], c };
  }
  function line(who, text, c) {
    const ST = IL().state, t = tr(text).replace(/\{man\}/g, c.man || '').replace(/\{town\}/g, c.town), ms = Math.max(5500, t.length * 62);
    if (POSE[who]) IL().sayNow(POSE[who], t, ms);
    else if (typeof reac === 'function') { reac(who === 'l' ? 'lefon' : 'louis', '<b>' + (who === 'l' ? 'Lefon' : 'Louis') + ':</b> ' + t, ms); ST.busy = ST.t + ms / 1000 + 0.8; ST.quiet = 0; }
    lastBusy = ST.busy;
  }
  function calm() {
    const ST = IL().state;
    if (typeof paused !== 'undefined' && paused) return false;
    if (WD().cardOn() || (window.DLG && DLG.on()) || (window.JOURNAL && JOURNAL.isOpen && JOURNAL.isOpen())) return false;
    if (IL().chapOn && IL().chapOn()) return false;
    if (window.BIVOUAC && BIVOUAC.active()) return false;
    if (IL().songOn && IL().songOn()) return false;
    return ST.t >= ST.busy && !ST.q.length;
  }
  function tick(dt) {
    const ST = IL().state, c = ST.col, moving = c && c.mode !== 'halt' && c.v > 0.05;
    if (ST.busy !== lastBusy) { lastBusy = ST.busy; quietT = 0; } else quietT += dt;
    if (play) {
      if (play.busy !== ST.busy) { play = null; return; }                    // somebody else spoke: the story is left there
      if (ST.t < ST.busy) return;
      if (play.i >= play.s.L.length || !calm()) { play = null; return; }
      const [who, text] = play.s.L[play.i++]; line(who, text, play.c); play.busy = ST.busy;
      return;
    }
    if (moving) mt += dt;
    if (mt < next || quietT < 20 || !moving || !calm()) return;
    const pick = choose();
    mt = 0; next = 150 + Math.random() * 90;
    if (!pick) { next = 30; return; }
    SS().used.push(pick.s.id); WD().save();
    play = { s: pick.s, c: pick.c, i: 0, busy: -1 };
    const [who, text] = play.s.L[play.i++]; line(who, text, play.c); play.busy = ST.busy;
  }

  const H = window.WORLD_HOOKS;
  if (H) {
    const r0 = H.reset; H.reset = function () { r0.apply(this, arguments); play = null; mt = 0; next = 100; };
    const t0 = H.tick; H.tick = function (dt) { t0.apply(this, arguments); if (WD().inWorld() && !WD().cardOn()) tick(Math.min(dt, 0.1)); };
  }
  window.STORIES = { bank: BANK, ctx, choose, tell: () => { mt = next; quietT = 99; }, state: () => ({ mt, next, play: play && play.s.id }) };
})();
