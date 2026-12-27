/* errands.js: what is done in each errand (owner, 26 December 2026: "missions with several stages, some of investigation,
   some of search, some of combat, of hunting, of manufacture"). quests.js keeps the people, the places, the words of the
   askings and the diary; this file gives the errands their stages (stages.js: haul, carry, build, herd, track, stalk,
   sneak, search, fight) and the things to be made at the camp (camp.js), and adds errands of its own.
   edit(QDEF): the errands written by hand; gen(tpl, def, c): those made from quests.js's templates. An errand changed here
   carries v: 2, so a save that had it under way starts it again at its first step.
   The English of the texts written by hand is in i18n/en.json; that of the templates goes with them (c.B). */
(() => {
  'use strict';
  const DAY = [7, 19];
  const game = (at, def, d, o) => Object.assign({ k: 'game', at, def, d }, o);
  const talk = (a, d, o) => Object.assign({ k: 'talk', a, d }, o);
  const have = (it, n, d, o) => Object.assign({ k: 'have', it, n, d }, o);
  const made = (r, d) => ({ k: 'made', r, d });
  const view = (near, d, o) => Object.assign({ k: 'view', near, d }, o);

  // ---------- the errands of quests.js, with their stages ----------
  const EDIT = {
    // ----- Entre-Sambre-et-Meuse -----
    q_bolets: {
      ask: ["Soldats! Vosaltres que passeu pels boscos, hi enteneu, de bolets? Jo només els sé cuinar.", "Diumenge ve a dinar el traginer de Couvin i vull ceps per a la cassola. Mireu-los bé per sota: el cep hi té una esponja groguenca, mai làmines. Si n'hi colgués un de dolent, m'enterrarien amb el traginer!"],
      steps: [game("wood@w9:mariembourg", { g: "search", who: "squad", obj: "Ompliu el cistell de ceps. Mireu cada bolet per sota abans de collir-lo.",
        pick: { n: 5, badn: 6, tree: "log", good: [["cep", "Barret bru i peu gruixut. A sota, una esponja groguenca."], ["cep", "Fa olor d'avellana, i a sota és tot esponja, sense cap làmina."]],
          bad: [["fly", "Vermell amb pics blancs, bonic com una casaca nova. A sota, làmines blanques."], ["pale", "Verdós i pàl·lid, amb un anell al peu i làmines blanques."], ["cep", "Barret bru com un cep. Però a sota hi té làmines, fines i atapeïdes."]],
          no: "Alto! Aquest té làmines: no és cap cep. Una altra badada i haurem de llençar el cistell." },
        win: "El cistell és ple de ceps, i ni un de dolent." },
        "Collir ceps al bosc de prop de Mariembourg, i només ceps.", { hours: DAY, give: { mushrooms: 3 } }),
      talk("g", "Portar-los a la vídua Hennebert, a l'hostal de Mariembourg.", { take: { mushrooms: 2 } })],
      rem: "Ceps, soldats: amb esponja a sota. Si hi veieu làmines, no els toqueu.",
      back: ["Ceps, i dels bons! El traginer no sabrà mai que els ha collit l'exèrcit. Quedeu-vos-en un paquet, que us l'heu guanyat."] },
    q_carta: {
      ask: ["Sóc barquer. Abans baixava fins a Charleroi cada setmana, però ara hi ha canons a les ribes i ningú no s'hi arrisca.", "El meu germà Hubert és adober a Charleroi. Li portaríeu aquesta carta? La mare s'ha mort, i val més que ho llegeixi ell que no pas un altre. Al taller són una colla: ell és el que va perdre dos dits amb la fulla de raspar."],
      steps: [game("r", { g: "search", who: "jay", room: "farm", need: 1, give: "Donar-li la carta", obj: "La carta és per a Hubert Wauters, i per a ningú més. Parleu amb els homes del taller.",
        people: [{ n: "L'home de la llibreta", uni: "cvl", f: -2.2, v: 0.9, t: "En Hubert? Sóc jo, sóc jo. Doneu, que porto els comptes de la casa i tinc les mans netes, totes deu ungles." },
          { n: "L'home del davantal", uni: "cvb", f: 1.1, v: 1.6, ok: 1, t: "Una carta de Thuin? Espereu, que m'eixugo la mà bona. Amb l'altra, des d'allò de la fulla, ja no hi agafo ni la cullera." },
          { n: "El de la porta", uni: "cvs", f: -0.3, v: -1.4, t: "Hubert, sí, senyor. Hubert Lacroix. De germans no en tinc, però una carta sempre fa companyia." }],
        win: "La carta és a les mans que havia de ser. En Hubert surt a llegir-la al carrer, sol.", lose: "No era ell. Per sort us ha tornat la carta sense obrir-la." },
        "Trobar Hubert Wauters a l'adoberia de Charleroi i donar-li la carta a ell."),
      talk("r", "Parlar amb en Hubert, que ha sortit al carrer.", { lbl: "«Ens sap greu, Hubert.»" })],
      rem: "A Charleroi, a l'adoberia. En Hubert és el que té tres dits en una mà.",
      rcv: ["La mare… Ja m'ho temia, quan us he vist entrar.", "Gràcies per esperar-vos, soldats. Teniu, per al camí. I si passeu per Thuin, us donaré la resposta."] },
    q_resposta: {
      steps: [talk("r", "Tornar la resposta a Gilles Wauters, el barquer de Thuin.", { take: { letter: 1 } }),
        game("r", { g: "carry", who: "squad", what: "sack", to: "open", clock: "El Sambre creix. L'aigua arriba al moll d'aquí a {T}", win: "Tots els sacs són a dalt, i eixuts. En Gilles lliga la barca amb doble corda.", lose: "L'aigua ha arribat als sacs abans que vosaltres." },
          "Ajudar en Gilles a pujar els sacs de la barca abans que creixi el riu.", { hours: DAY })],
      rcv: ["La lletra d'en Hubert! Encara escriu com un nen. Així que vindrà… Gràcies, soldats.", "Una cosa més, si teniu un moment. El riu creix, i la farina de mig poble és a la meva barca. Sol no la pujaré pas a temps."],
      rw: { sous: 2, mor: 6, it: { flour: 1 } } },
    q_agrimensor: {
      ask: ["Sóc enginyer geògraf. El mapa de Ferraris té vint anys i els camins han canviat, i me n'han fet corregir aquest tros.", "Però amb aquest genoll no pujo ni a una cadira. Pugeu al molí de Neuville i al de Mariembourg. I al camí de Neuville mireu-me les fites: em sembla que algun viu n'ha mogut una per menjar-se el camp del veí. Us dono la meva brúixola."],
      steps: [view("int1:mill", "Pujar al molí de Neuville i mirar el país (fes Halte i prem E al peu del molí)."),
        view("w9:moli", "Pujar al molí de Mariembourg."),
        game("road@int1:neuville,int1:philippeville", { g: "search", who: "squad", need: 5, obj: "Quatre fites, i una que no és on era. Mireu-les totes.",
          clues: [{ k: "boundary", f: 3, v: -4, t: "Fita I. La molsa creix a la cara del nord, com als arbres." }, { k: "boundary", f: 8, v: 4, t: "Fita II. Inclinada, però amb la molsa al nord i l'herba ben arrelada tot al voltant." }, { k: "boundary", f: 13, v: -5, t: "Fita III. La molsa mira a migdia. I al peu, la terra és fosca i tova." }, { k: "boundary", f: 18, v: 3, t: "Fita IIII. Mig colgada per l'esbarzer, amb la molsa al nord." }, { k: "hole", f: 16, v: -2, t: "Un clot quadrat tapat amb brossa. Aquí hi havia una pedra fins fa poc." }],
          ask: { q: "Quina fita han mogut?", ops: ["La III", "La I", "La II, la inclinada", "La IIII, la de l'esbarzer"], ok: 0 }, win: "La tercera. La tornem al seu clot, i la molsa torna a mirar al nord." },
          "Mirar les fites del camí de Neuville i descobrir quina han mogut.", { hours: DAY }),
        talk("g", "Explicar-ho tot a l'enginyer, a Philippeville.", { lbl: "«Ja està tot mirat.»" })],
      rem: "Els dos molins i les fites del camí de Neuville. La molsa, soldats: mireu cap on mira la molsa.",
      back: ["Un camí nou cap a Florennes, un bosc tallat a Villers, i la tercera fita… Ja sé qui ha estat! Molt bé. Teniu la brúixola: a mi ja no em cal, que no em moc d'aquí."] },
    q_pastor: {
      x: undefined,
      ask: ["El meu pare, en Toussaint, va sortir ahir amb les ovelles cap al bosc, i les ovelles han tornat soles.", "Té setanta anys i és tossut com una mula. Camina amb un bastó de boix i calça unes sabates ben gastades. Seguiu-li les petjades, que jo no puc deixar els petits sols."],
      steps: [game("wood@w9:villers", { g: "track", who: "squad", quarry: "old", other: ["peasant", "deer", "boar", "dog", "hurt"], steps: 4, find: { uni: "cvl", pose: null }, near: "Allà, sota el roure! Hi ha un home assegut.", found: "Parlar amb l'avi Toussaint", win: "«Només descansava», diu l'avi Toussaint, amb el turmell com un meló. Dos homes el porten a collibè." },
        "Seguir les petjades de l'avi Toussaint al bosc de prop de Villers-le-Gambon.", { hours: [6, 20] }),
      talk("g", "Tornar-lo a la seva filla, a Villers-le-Gambon.", { lbl: "«L'hem trobat.»" })],
      rem: "Al bosc, soldats. Mireu a terra: el bastó hi deixa un foradet rodó.",
      rw: { pa: 2, mor: 5, it: { cheese: 1, wool: 2 } } },
    q_tanca: {
      ask: ["La setmana passada uns soldats, no us diré de quin exèrcit, em van cremar la tanca per fer foc. Ara els porcs es passegen per tot el poble.", "Tinc fusta i claus, però sol no puc aguantar la post i picar alhora. I primer s'han d'arreplegar els porcs, que ja es mengen les cols del rector."],
      acc: "«Som-hi: primer els porcs, després la tanca.»", work: undefined,
      steps: [game("g", { g: "herd", who: "squad", beast: "pig", beasts: 5, obj: "Feu entrar els porcs a la cort.", win: "Cinc porcs a dins, i cap més col mossegada." }, "Arreplegar els porcs del pagès, a Montigny-le-Tilleul (de dia).", { hours: DAY }),
        game("g", { g: "build", who: "squad", kind: "fence", gaps: 4, win: "La tanca aguanta fins i tot quan s'hi repenja en Lefon." }, "Refer la tanca: triar la fusta de la mida justa i clavar-la.", { hours: DAY }),
        talk("g", "Dir al pagès que ja està.", { lbl: "«Ja teniu la tanca feta.»" })],
      rem: "Primer els porcs, soldats. Després la tanca.", back: ["Més ferma que la que em vau cremar! Vull dir… que em van cremar. Teniu, pa per a dos dies."],
      rw: { pa: 3, mor: 4, it: { nails: 2 } } },
    q_carro: {
      ask: ["Fugim de les ribes del Sambre amb el que hem pogut carregar, i a la sortida del poble se'ns ha trencat l'eix del carro. I mig carro s'ha enfonsat al fang.", "El ferrer diu que ell hi posa els ferros si li porten la fusta: freixe, dret, sense nusos i gruixut com una cuixa. Jo no sé ni què és un freixe… El meu home sí que ho sabia."],
      acc: "«Portarem l'eix i traurem el carro.»", work: undefined,
      steps: [game("wood@w10:gozee", { g: "search", who: "squad", need: 5, obj: "Cal un freixe dret, sense nusos i gruixut com una cuixa.",
        clues: [{ k: "oak", f: 3, v: -5, t: "Un roure. Fusta forta, però el tronc és tort com un sergent borratxo.", l: "Mirar el roure" }, { k: "birch", f: 7, v: 4, t: "Un bedoll, d'escorça blanca. Dret, però es podreix en un any.", l: "Mirar l'arbre blanc" }, { k: "beech", f: 12, v: -3, t: "Fulles de set en set, en branquetes oposades, i l'escorça grisa. Dret i net com una llança: és un freixe.", l: "Mirar l'arbre gris" }, { k: "dead", f: 15, v: 5, t: "Va ser un freixe. El corc hi ha fet galeries: es trencaria al primer sot.", l: "Mirar l'arbre mort" }, { k: "shrub", f: 19, v: -5, t: "Freixes joves, drets i sans. Però no són més gruixuts que un canell.", l: "Mirar els plançons" }],
        ask: { q: "Quin arbre fem caure?", ops: ["L'arbre gris", "El roure", "L'arbre blanc", "L'arbre mort, que ja és sec", "Un dels plançons"], ok: 0 }, win: "Quatre cops de destral, i el freixe és a terra. Ja tenim eix." },
        "Trobar un bon freixe per a l'eix, al bosc de prop de Gozée.", { hours: DAY }),
      game("g", { g: "haul", who: "squad", win: "El carro surt del fang amb un xuclet. El ferrer ja hi clava els ferros." }, "Treure el carro del fang amb cordes lligades als arbres.", { hours: DAY }),
      talk("g", "Acomiadar-se de la família.", { lbl: "«Ja podeu seguir, ciutadana.»" })],
      rem: "Un freixe, ha dit el ferrer. Dret i sense nusos.", back: ["Ja roda! No tinc res per pagar-vos, soldats, però la petita us vol donar això: és la corda de saltar, i diu que us farà més servei a vosaltres."],
      rw: { mor: 8, it: { rope: 1 } } },

    // ----- the Ardennes and the Meuse -----
    q_herbes: {
      ask: ["A l'hospici tenim sis soldats amb febres, i ni una fulla de sàlvia ni una bena neta.", "Abans em deien germana; ara, ciutadana. Porteu-me herbes remeieres i dues benes. I olореu-les abans de collir-les: la bona fa olor de cuina, i la cicuta, de rata."],
      steps: [game("wood@w8:bouillon", { g: "search", who: "squad", obj: "Colliu herbes bones. Oloreu-les abans.",
        pick: { n: 5, badn: 5, tree: "rock", good: [["herb", "Fulles grises i peludes. Fa olor de cuina i de rostit."], ["herb", "Mateta baixa i llenyosa. Els dits fan olor de farigola."]], bad: [["herb2", "Tija llisa amb taques vermelles. Fa pudor de rata."], ["herb2", "Flors blanques en para-sol, ben boniques. La tija és tacada de vermell."]],
          no: "Alto, que això és cicuta! Una altra badada i ho haurem de llençar tot." }, win: "Sàlvia, farigola i milfulles, i ni una fulla de cicuta." },
        "Collir herbes remeieres al bosc de prop de Bouillon, sense confondre-les amb la cicuta.", { hours: DAY, give: { herbs: 2 } }),
      have("bandage", 2, "Tenir dues benes (es fan al campament amb tela de lli, o les ven el cirurgià)."),
      talk("g", "Portar-ho a la infermera de l'hospici de Bouillon.", { take: { herbs: 1 } })],
      rem: "Herbes i dues benes, soldats. I res que tingui la tija tacada de vermell.",
      back: ["Sàlvia, farigola, milfulles… I benes netes! Els malalts dormiran millor aquesta nit. Teniu, una olla de mel per a la gola."], rw: { mor: 6, it: { honey: 1, linen: 1 } } },
    q_cervol: {
      ask: ["Dissabte la meva filla es casa amb un noi de Corbion, i al castell ja no hi ha senyor que regali un cérvol per al banquet.", "N'hi ha un de vell que baixa cada dia a pasturar a la vora del bosc. El tinc vist, però sent l'olor d'un home a cent passes. Si me'n porteu la carn, us dono un pernil fumat amb ginebró."],
      acc: "«Hi anirem de cara al vent.»",
      steps: [game("wood@w8:bouillon", { g: "stalk", who: "squad", beast: "deer", win: "Un sol tret. La carn per al banquet, i la pell per a nosaltres." }, "Caçar el cérvol del bosc de Bouillon, de cara al vent i sense que us vegi.", { hours: [5, 20], give: { venison: 1, deerhide: 1 } }),
        talk("g", "Portar la carn a l'hostaler de Bouillon.", { take: { venison: 1 } })],
      rem: "El cérvol, soldats, abans de dissabte. De cara al vent, sempre.",
      back: ["Una cuixa de cérvol! Ara sí que tindrem banquet. Teniu el pernil. I escolteu: a Corbion la meva filla necessita ajuda, que les noces no van gens rodones."] },
    q_noces: {
      ask: ["Sou els soldats que han portat el cérvol? El pare diu que sou gent de bé. Doncs mireu quines noces: ni música, ni cuinera, ni taules.", "El violinista s'amaga a la fonda, que es pensa que el veniu a allistar. Es fa passar per un altre. Tragueu-lo d'allà, feu-nos un bon plat de caça i ajudeu-nos a parar les taules. I després, ball per a tothom!"],
      acc: "«Tindreu les noces que mereixeu.»", work: undefined, hours: undefined,
      steps: [game("w8:corbion", { g: "search", who: "jay", room: "inn", need: 2, obj: "Un d'aquests homes és el violinista. Mireu i pregunteu.",
        clues: [{ k: "crate", f: -3.5, v: 1.7, l: "Mirar l'estoig", t: "Un estoig llarg, amagat sota una manta. A la tapa hi ha dues lletres: C. H." }, { f: -2.4, v: -0.1, l: "Mirar la taula", t: "Un tros de reïna groga, amb una osca fina. Els violinistes se'n serveixen per a l'arquet. Qui el tenia ha arrencat a córrer amb els dits plens de pols groga." }],
        people: [{ n: "Constant Hubin", uni: "cvb", f: -0.9, v: -1.5, t: "Constant Hubin, esquilador. Aquesta pols groga? És… de les ovelles. Unes ovelles molt grogues." }, { n: "Célestin Henrard", uni: "cvs", f: 1.2, v: 0.6, t: "Célestin Henrard, boter. Miri quines mans, ciutadà: negres de quitrà i amb durícies pertot. No em cap ni una agulla entre els dits." }, { n: "Albert Colin", uni: "cvl", f: 2.4, v: 1.6, t: "Albert Colin, adroguer. Venc safrà, senyor. D'aquí els dits grocs, i que ningú no em digui el contrari." }],
        ask: { q: "Qui és el violinista?", ops: ["Constant Hubin, l'esquilador", "Célestin Henrard, el boter", "Albert Colin, l'adroguer"], ok: 0, bad: "Aquest no pot ser. Mireu les lletres de l'estoig i els dits de cadascú." }, win: "«No m'allisteu?», pregunta en Constant. Només per a un vals, li dius. I agafa l'estoig rient." },
        "Trobar el violinista amagat a la fonda de Corbion. Le Jay hi entra sol."),
      made(["rostit", "estofat", "civet", "olla"], "Cuinar un bon plat al campament: rostit, estofat, civet o olla."),
      game("g", { g: "carry", who: "squad", what: "table", to: "open", clock: "Els convidats arriben d'aquí a {T}", win: "Taules parades, el violí afinat i l'olla fumejant. Ja poden venir!", lose: "Els convidats ja són aquí, i mengen drets." }, "Portar taules i bancs abans que arribin els convidats (de dia).", { hours: [8, 20] }),
      talk("g", "Felicitar la núvia.", { lbl: "«Que sigueu molt feliços!»" })],
      rem: "El violinista, el plat i les taules. Ai, i el nuvi, que tremola com una fulla!", back: ["Mireu-los com ballen! Els vostres també, que en teniu un que ha tret tres cops la meva tia. Teniu, pa de noces per a tothom!"],
      rw: { mor: 10, pa: 3, it: { linen: 1 } } },
    q_senglar: {
      ask: ["Un senglar em remena el camp de patates cada nit. Li paro trampes i no hi cau mai.", "Seguiu-li el rastre des del camp i sabreu on dorm. Té les ungles amples, amb dues marques petites al darrere: no el confongueu amb un cérvol. Porteu-me'n l'ullal, que el clavaré a la porta."],
      steps: [game("g", { g: "track", who: "squad", quarry: "boar", other: ["deer", "dog", "peasant", "horse", "wolf"], steps: 4, near: "Un jaç d'herba aixafada, encara calent. Dorm aquí!", found: "Mirar el jaç", win: "Ja sabem on dorm. Ara cal esperar-lo a la sortida del bosc." }, "Seguir el rastre del senglar des del camp de patates de Poupehan.", { hours: DAY }),
        game("wood@w8:poupehan", { g: "stalk", who: "squad", beast: "boar", win: "El lladre de patates ja no en robarà cap més." }, "Caçar el senglar al bosc de prop de Poupehan.", { hours: [5, 20], give: { tusk: 1, venison: 1 } }),
        talk("g", "Portar l'ullal al pagès de Poupehan.", { take: { tusk: 1 } })],
      rem: "Comenceu pel rastre, aquí mateix, al camp. Ungles amples, soldats." },
    q_pells: {
      kind: "fetch", t: "Cuir per al pelleter",
      ask: ["Sóc pelleter. Els barquers del Mosa m'han encarregat vint corretges, i una bala perduda m'ha foradat la bota d'adobar.", "Al vostre campament hi ha sabater, oi? Rasqueu una pell, engreixeu-la amb sèu i fumeu-la una nit. Porteu-me dos trossos de cuir i us els pagaré més bé que ningú."],
      acc: "«El nostre sabater s'hi posarà.»",
      steps: [made(["adobar"], "Adobar una pell al campament, al taller del sabater (cal una pell i sèu; el cuir és a punt l'endemà)."), have("leather", 2, "Tenir dos trossos de cuir."), talk("g", "Portar-los al pelleter de Givet.")],
      rem: "Dos trossos de cuir, soldats, adobats per vosaltres. El de les botigues sembla cartró.", back: ["Flexible, i ben fumat! Digueu al vostre sabater que, quan s'acabi la guerra, aquí té feina."],
      rw: { sous: 9, it: { tallow: 2, wool: 1 } }, rum: "A Givet el pelleter s'ha quedat sense bota d'adobar i paga bé el cuir." },

    // ----- the Avesnois -----
    q_ferrer: {
      ask: ["La manxa de la farga té un forat com un puny, i sense manxa no puc ferrar ni els cavalls dels vostres oficials.", "Porteu-me un tros de cuir i, mentre la cuso, passeu-me el carbó cap a dins, que ve pluja. Us pagaré amb pedres de foguer de les bones."],
      steps: [have("leather", 1, "Aconseguir un tros de cuir (se'n fa al campament amb una pell, o el ven el sabater).", { shop: "cobbler" }),
        game("g", { g: "carry", who: "squad", what: "sack", win: "El carbó és eixut. I a dins, la manxa torna a bufar.", lose: "El carbó s'ha mullat i ara fa més fum que foc." }, "Donar el cuir al ferrer d'Avesnes i entrar-li el carbó abans que plogui.", { hours: DAY }),
        talk("g", "Parlar amb el ferrer.", { lbl: "«El carbó ja és a dins.»" })],
      rem: "El cuir i el carbó, soldats. No cal que sigui bonic, només que aguanti.", back: ["Bon cuir, i el carbó sec. Avui mateix torno a tenir foc. Teniu les pedres: rosses, de Meusnes. I unes tatxes per a les sabates."],
      rw: { sous: 2, it: { flints: 10, nails: 2 } } },

    // ----- maritime Flanders -----
    q_nen: {
      x: undefined,
      ask: ["El meu Pieter, que té nou anys, ha anat al pantà a buscar ous d'ànec aquest matí, i no ha tornat.", "Va descalç, com sempre. Seguiu-li les petjades, però mireu on poseu els peus: hi ha forats d'aigua que no es veuen sota l'herba. Jo no hi puc anar amb la petita al braç…"],
      steps: [game("marsh@w5:panta", { g: "track", who: "squad", quarry: "kid", other: ["dog", "peasant", "soldier", "deer", "old"], steps: 5, find: { uni: "cvb", sc: 0.62 }, near: "Allà! Una camisa blava, enmig dels joncs.", found: "Treure en Pieter del fang", win: "En Pieter, enfangat fins a les orelles i amb el barret ple d'ous. No n'ha trencat ni un." }, "Seguir les petjades d'en Pieter al pantà de prop de Killem.", { hours: [6, 20] }),
        talk("g", "Tornar-lo a la seva mare, a Killem.", { lbl: "«L'hem trobat.»" })],
      rem: "Al pantà, soldats. Peus petits i descalços: són els seus." },
    q_vetera: {
      t: "Tabac i sopa per al veterà",
      ask: ["Jo vaig ser a Fontenoy, nois, el quaranta-cinc, amb les Gardes françaises. «Senyors anglesos, dispareu primer», van dir els nostres oficials. I els anglesos van disparar primer, i ens van fer mal.", "Saps què enyoro? L'olla de la companyia. Porteu-me una bossa de tabac i una carmanyola del que cuineu al campament, i us donaré una cosa que a mi ja no em fa servei."],
      acc: "«Tindreu olla i tabac, avi.»",
      steps: [made(["sopa", "truita", "rostit", "brou", "estofat", "civet", "olla"], "Cuinar un plat calent al campament i guardar-ne una carmanyola."), have("tobacco", 1, "Aconseguir una bossa de tabac (la taverna i la cantinera en venen)."), talk("g", "Portar-ho tot al veterà de Rexpoëde.")],
      rem: "L'olla ben calenta, nois. I el tabac, de Flandes: el de Virgínia em fa tossir.", back: ["Fa olor de bivac… Aah. Tanco els ulls i torno a tenir vint anys. Teniu, nois: el meu medalló, de vint-i-quatre anys de servei. Porteu-lo vosaltres, que encara marxeu."] },

    // ----- the valley of the Lys -----
    q_anell: {
      x: undefined, cat: "encarrec",
      ask: ["Ahir rentava la roba al Lys, i l'anell de la meva mare em va relliscar del dit. Era tot el que em quedava d'ella.", "Quan me'n vaig adonar ja plegava la roba, i no sé en quin moment em va caure. És de plata, petit i pesant. Potser mirant-ho bé, on vaig estar, vosaltres ho sabríeu treure…"],
      steps: [game("water@w6:lys", { g: "search", who: "squad", need: 5, obj: "Penseu cap on ha anat a parar un anell petit i pesant.",
        clues: [{ k: "table", f: 3, v: -4, l: "Mirar la post de rentar", t: "La post de rentar, amb restes de sabó. Els genolls de la Lisbeth encara es veuen a la sorra. Aquí es va ensabonar les mans." }, { k: "rock", f: 5, v: -6, l: "Mirar les pedres", t: "Just sota la post, el fons fa un graó de pedres. El que és pesant s'hi queda encallat." }, { k: "rag", f: 11, v: -5, l: "Mirar el drap", t: "Un mocador enganxat als joncs, vint passes avall. El corrent porta lluny el que és lleuger." }, { k: "stake", f: 14, v: 3, l: "Mirar les estaques", t: "Les estaques d'estendre. La Lisbeth diu que, en arribar aquí, el dit ja li ballava, sense anell." }, { k: "hole", f: 17, v: -1, l: "Mirar el forat", t: "El cau d'una rata d'aigua. Hi ha closques i un botó, però les teranyines de l'entrada són velles." }],
        ask: { q: "On ha de ser l'anell?", ops: ["Al graó de pedres, sota la post", "Als joncs, on hi ha el mocador", "Sota les estaques d'estendre", "Al cau de la rata"], ok: 0, bad: "Hi hem furgat una bona estona, i res. Penseu què pesa i què no." }, win: "En Fournier fica el braç fins a l'espatlla entre les pedres i treu un anell prim, amb una inicial gravada." },
        "Descobrir on va caure l'anell, a la riba del Lys.", { hours: DAY }),
      talk("g", "Tornar-lo a la bugadera de Linselles.", { lbl: "«Aquí el teniu.»" })],
      rem: "A la riba, soldats, on hi ha la meva post de rentar." },

    // ----- Brabant -----
    q_cervesa: {
      ask: ["Per fer cervesa cal foc, i la llenya se l'han emportada els soldats per als bivacs.", "Porteu-me tres feixos de llenya. I si em baixeu les bótes al celler abans que el sol me les escalfi, us en donaré un barrilet per a la companyia."],
      steps: [have("firewood", 3, "Recollir tres feixos de llenya (a la vora dels boscos, o enviant-hi una partida des del campament)."),
        game("g", { g: "carry", who: "squad", what: "barrel", to: "open", clock: "La cervesa s'escalfa: {T}", win: "Totes les bótes són al fresc. En Lefon ha comptat les gotes que en regalimaven.", lose: "La cervesa s'ha escalfat, i en Wouter plora com una criatura." }, "Donar la llenya al cerveser de Boutersem i baixar-li les bótes al celler.", { hours: DAY }),
        talk("g", "Tastar la cervesa amb en Wouter.", { lbl: "«Les bótes ja són al celler.»" })],
      rem: "Llenya seca, soldats, que la molla no crema. I després, les bótes.", back: ["La cervesa d'aquesta llenya no serà a punt fins d'aquí a quinze dies, i ja no hi sereu. Teniu, us dono la que tinc ara. Salut, i que torneu sencers!"] },
    q_moli: {
      ask: ["La ventada de dimarts em va esquinçar les teles de les aspes i es va endur mitja coberta del molí. Sense aspes no puc moldre, i sense farina no hi ha pa, tampoc per a vosaltres.", "Em calen dues peces de tela de lli i gent que sàpiga clavar una post al seu lloc. Us pagaré en farina i pa."],
      acc: "«El farem tornar a girar.»", work: undefined, hours: undefined,
      steps: [have("linen", 2, "Aconseguir dues peces de tela de lli per a les aspes."), game("g", { g: "build", who: "squad", kind: "roof", gaps: 4, win: "L'última post, clavada. Amunt, les teles agafen vent i el molí grinyola de content." }, "Donar la tela al moliner de Wommersom i refer-li la coberta (de dia).", { hours: DAY }), talk("g", "Parlar amb el moliner.", { lbl: "«Ja gira!»" })],
      rem: "Tela de lli, dues peces, i després la coberta.", back: ["Gira! Gira com el dia que em vaig casar. Teniu, farina de la primera mòlta, i el pa que em quedava."], rw: { pa: 4, mor: 3, it: { flour: 2 } } },

    // ----- the officers at the posts -----
    q_desertor: {
      x: undefined, a: { at: "wood@w7:aubin", role: "soldier", uni: "vb", n: "Mathieu Huet", r: "voluntari", only: true },
      steps: [game("a", { g: "track", who: "squad", quarry: "soldier", other: ["peasant", "deer", "horse", "old", "laden"], steps: 4, near: "Allà, sota el faig, hi ha un noi amb un fusell.", found: "Acostar-s'hi a poc a poc", find: { uni: "vb" }, win: "No fuig, però tampoc no s'aixeca. Caldrà parlar-hi." }, "Seguir les petjades de sabata de regiment al bosc de prop de Saint-Aubin.", { hours: [6, 20] }),
        talk("a", "Convèncer en Mathieu Huet que torni de grat.", { lbl: "«Mathieu Huet? No et volem cap mal.»", ask: { q: "No hi torno. La meva mare és sola a Saint-Aubin, i el sergent em diu gallina davant de tothom. Digueu-me per què hi hauria de tornar.", ops: ["«Perquè, si et troben els gendarmes, la teva mare es quedarà sola per sempre.»", "«Perquè és una ordre, i les ordres no es discuteixen.»", "«Perquè, si no véns de grat, et lligarem.»"], ok: 0, bad: "Parleu igual que el sergent. Deixeu-me estar." }, say: ["La mare… No hi havia pensat, en això.", "D'acord. Però hi vinc caminant al vostre costat, no pas al davant d'una baioneta."] }),
        talk("g", "Tornar-lo al capità Fromentin, al camp de la divisió Balland.", { lbl: "«En Huet torna de grat, capità.»" })] },
    q_despatx: {
      x: undefined, cat: "militar",
      steps: [game("road@int1:philippeville,w9:mariembourg", { g: "search", who: "squad", need: 5, obj: "El correu va caure per aquí. Busqueu la cartera, o qui la té.",
        clues: [{ k: "log", f: 3, v: 2, l: "Mirar el tronc", t: "El cavall va saltar aquest tronc a galop. A l'altra banda, la terra és aixafada: aquí va caure el correu." }, { k: "rag", f: 7, v: -4, l: "Mirar la corretja", t: "La corretja de la cartera, tallada neta amb un ganivet. No es va trencar en la caiguda." }, { k: "ash", f: 12, v: 4, l: "Mirar la cendra", t: "Un foc petit, d'aquesta nit. A la cendra, pells de patata i un botó blanc amb un número." }, { f: 15, v: -2, l: "Mirar les petjades", k: "stump", t: "Sis o set homes amb sabates de claus, tots junts. Van cap al bosc, i cap no torna." }, { k: "papers", f: 18, v: 5, l: "Mirar el paper", t: "Un sobre obert, però és una carta de família. Algú que no llegeix francès l'ha tornat a doblegar amb cura." }],
        ask: { q: "Qui té el despatx?", ops: ["Una patrulla austríaca, i és al bosc", "Un pagès del camí, que se l'ha venut", "Ningú: és a sota del tronc", "El mateix correu, que menteix"], ok: 0 }, win: "Sis homes, sabates de claus i botons de l'emperador. Encara són al bosc." }, "Descobrir què se n'ha fet del despatx, al camí de Philippeville a Mariembourg.", { hours: DAY }),
      game("wood@w9:mariembourg", { g: "fight", who: "squad", uni: "au", foes: 6, win: "La patrulla fuig i deixa la cartera. El segell és sencer: no han tingut temps d'obrir-la.", lose: "Massa foc per a tan pocs homes. Ens retirem a carregar." }, "Prendre la cartera a la patrulla austríaca, al bosc.", { say: "Un escamot i jo. Els altres, a la vora del bosc, i que no surti ningú. Trets junts, i després la baioneta." }),
      talk("g", "Tornar el despatx al tinent Rouvier, a la guàrdia de Philippeville.", { lbl: "«Aquí teniu el despatx.»" })],
      rem: "Comenceu pel camí de Mariembourg, chasseurs. Una cartera de cuir amb el segell del general.", rw: { sous: 6, mor: 5, it: { cartridges: 1, oldcoat: 2 } } },
    q_farratge: {
      steps: [talk("r", "Anar a la masia de vora Châtelet amb el bo de requisa."),
        game("r", { g: "carry", who: "squad", what: "hay", to: "open", win: "El fenc és carregat. Li hem deixat la meitat del paller, que el bo no en deia res.", lose: "La pluja ha mullat el fenc, i els cavalls no el voldran." }, "Carregar el fenc abans que plogui.", { hours: DAY }),
        talk("g", "Tornar amb el fenc al tinent Morel.", { lbl: "«Us portem el fenc.»" })],
      rcvB: undefined },
    q_reconeixement: {
      ask: ["Chasseurs, necessito que algú miri des d'alt. Des del molí de Wommersom es veu tota la plana de la Gette.", "Pugeu-hi, i quan sapigueu on són, acosteu-vos-hi amb quatre homes i compteu-me els cavalls i les tendes, un per un. Un número equivocat em pot costar un batalló."],
      steps: [view("w2:moli", "Pujar al molí de Wommersom i observar la plana cap a l'est."),
        game("wood@w2:wommersom", { g: "sneak", who: "squad", n: 4, goal: "count", uni: "au", sentries: 3 }, "Acostar-se al campament austríac i comptar-hi els cavalls i les tendes.", { say: "Quatre homes, i ningú no obre la boca. Hem vingut a comptar, no pas a disparar." }),
        talk("g", "Fer l'informe al capità Lebrun, al camp de la divisió.", { lbl: "«Ja els hem comptat, capità.»" })] },
    q_ferit: {
      x: undefined, cat: "militar",
      ask: ["Chasseurs. Al pantà ens vam deixar en Jean Pochet, amb una bala a la cuixa. Una pagesa dels masos del sud se'l va endur a casa seva.", "Ara els hannoverians hi tenen sentinelles. Un home sol encara hi pot arribar. La pagesa té por i no us dirà res: haureu de fer servir els ulls. Hi aniria jo, però amb aquesta espatlla…"],
      steps: [game("barn@w5:masos", { g: "sneak", who: "jay", goal: "reach", uni: "b33", sentries: 3, act: "Entrar a la masia", win: "Sóc a la porta, i ells encara miren cap al canal." }, "Passar entre els sentinelles hannoverians fins als masos del sud. Le Jay hi va sol.", { say: "Hi aniré sol: un home fa menys soroll que una companyia. Si sentiu trets, veniu-me a buscar." }),
        game("barn@w5:masos", { g: "search", who: "jay", room: "farm", need: 4, obj: "La pagesa diu que és sola. Mireu bé la casa.",
          clues: [{ f: 0.6, v: 0.6, l: "Mirar la taula", t: "Dos plats a taula, i dues culleres. Ella diu que viu sola." }, { k: "rag", f: -1.6, v: -1.7, l: "Mirar el drap de la llar", t: "Una tira de llençol amb sang, encara humida." }, { f: 2.6, v: -1.2, l: "Mirar el llit", t: "El llit és fet i és fred. A sota, només pols." }, { f: 0.8, v: -1.9, l: "Mirar els sacs", t: "Han arrossegat els sacs fa poc: hi ha marques al terra. I al darrere la paret sona a buit." }],
          people: [{ n: "La pagesa", uni: "cvw", f: -2.4, v: 1, no: 1, t: "Aquí no hi ha ningú, senyor. Sóc sola, amb les gallines. No em mireu els sacs, que… que hi ha rates." }],
          ask: { q: "On és en Pochet?", ops: ["Darrere els sacs", "Sota el llit", "Al cofre", "Ja se l'han endut"], ok: 0, bad: "Aquí no hi és. I la pagesa cada cop està més blanca.", bad2: "Passa la ronda i has de sortir per la finestra. Hi tornaràs més tard." }, win: "«Capità?», diu una veu darrere els sacs. En Pochet, pàl·lid però viu. La pagesa plora i ens dona pa per al camí." }, "Trobar en Pochet, amagat en algun lloc de la casa.", { say: "Ja sóc a dins. Ara, els ulls ben oberts." }),
        talk("g", "Tornar-lo al comandant Labassée.", { lbl: "«En Pochet és viu, comandant.»" })] },

    // ----- the first four -----
    carta: {
      r: undefined,
      ask: ["Soldats, aneu cap al nord, cap a Namur? El meu fill és vicari a l'església de Sant Joan Baptista, allà.", "El correu ja no passa pel Mosa i ell no sap si som vius. I diuen que a la rectoria hi ha qui obre les cartes per vendre'n les notícies. Doneu-la-hi a ell: de petit va caure del noguer de casa, i encara coixeja."],
      give: { letter: 1 }, take: undefined,
      text: "Una dona de Givet no pot escriure al seu fill, vicari a Namur, perquè el correu ja no passa. Cal donar-li la carta a ell i a ningú més.",
      fav: undefined,
      steps: [{ k: "near", place: "namur", r: 200, d: "Marxar fins a Namur (❗ a la brúixola)." },
        game("namur", { g: "search", who: "jay", room: "priest", need: 1, give: "Donar-li la carta", obj: "La carta és per al vicari, el fill de la Barbe, de Givet.",
          people: [{ n: "L'home del gec negre", uni: "cvl", f: -0.4, v: -1.4, t: "El vicari? Sóc jo, per servir-vos. De Givet, sí. Quina ciutat més bonica, vora el mar! Doneu, doneu." }, { n: "El sagristà", uni: "cvb", f: 0.9, v: 1.7, t: "Jo només toco les campanes, senyor. Però les cartes les hi puc guardar jo, que sóc molt discret. Tothom m'ho explica tot." }, { n: "L'home assegut", uni: "cvl", f: -2.1, v: 0.3, ok: 1, t: "De casa? Perdoneu que no corri a rebre-us: aquesta cama i jo no ens entenem, d'ençà d'un noguer." }],
          win: "El vicari llegeix la carta dues vegades i la besa. «Són vius», diu, i us omple les mans amb el que troba.", lose: "Aquest no era. Li heu pogut prendre la carta abans que n'obrís el segell." }, "Trobar el vicari a la rectoria de Namur i donar-li la carta. Le Jay hi entra sol.", { take: { letter: 1 } })],
      rem: "Encara la porteu? A la rectoria de Namur, al meu fill. El que coixeja." },
    collita: {
      ask: ["El blat ja és a punt i els meus fills són a l'exèrcit… de l'emperador, per desgràcia. Sol no l'entraré mai a temps.", "Les garbes ja són lligades, però ve tempesta. Agafeu-les sense carregar massa ningú i porteu-les a cobert, i us donaré pa per a tres dies."],
      acc: "«Som-hi, abans que plogui.»", work: undefined, late: undefined, hours: undefined,
      text: "Un pagès de Tirlemont té les garbes al camp i ve tempesta. Cal entrar-les abans que plogui, de dia.",
      steps: [game("g", { g: "carry", who: "squad", what: "hay", slack: 1.2, win: "L'última garba entra amb la primera gota.", lose: "La tempesta ha arribat abans, i mitja collita és xopa." }, "Entrar les garbes del pagès de Tirlemont abans que plogui (de dia).", { hours: DAY }), talk("g", "Parlar amb el pagès.", { lbl: "«Ja és tot a cobert.»" })],
      rem: "Les garbes, soldats, que el cel es posa negre!", back: ["Déu vos ho pagui! Aquest hivern menjarem. I vosaltres també: teniu, pa per a tres dies."],
      rw: { pa: 4, mor: 5, it: { flour: 1 } }, rwT: undefined }
  };


  // ---------- errands of its own ----------
  // old: true keeps them out of quests.js's count of each town's errands, so the errands made for the towns stay the same
  const NEW = [
    { id: "q_farina", kind: "find", cat: "encarrec", reg: "Entre-Sambre-et-Meuse", t: "La farina que minva",
      g: { at: "int1:neuville", role: "farmer", f: 1, uni: "cvw", n: "Rosalie Dumont", r: "pagesa" },
      ask: ["Porto cent lliures de blat al molí i me'n tornen vuitanta de farina. La veïna, igual. I el moliner diu que són les rates.", "Rates de vint lliures! A nosaltres no ens deixa entrar. A un capità, sí que li obrirà la porta. Descobriu-me com ho fa, i en tindreu una part."],
      acc: "«El capità hi anirà a fer una visita.»",
      steps: [game("int1:mill", { g: "search", who: "jay", room: "mill", need: 3, obj: "On se'n va la farina? Mireu-ho tot, i feu parlar la gent.",
        clues: [{ f: 1.4, v: -1.6, l: "Mirar la balança", t: "Els dos plats són buits, i un baixa més que l'altre. A sota hi ha una bola de plom enganxada amb cera." }, { f: -3.1, v: 1.9, l: "Mirar el llibre", t: "El llibre del moliner: a cada pagès li apunta vint lliures de menys. Sempre vint. Les rates no compten tan bé." }, { f: -3.4, v: -1.8, l: "Mirar el sac del racó", t: "Sacs plens sota una lona, sense la marca de cap pagès. I ni un forat de rata." }],
        people: [{ n: "El moliner", uni: "cvb", f: 0.6, v: 0.2, t: "Les rates, capità! Unes bèsties així de grosses. I la mola, que és vella i en crema la meitat." }, { n: "El mosso", uni: "cvs", f: -0.6, v: 1.8, t: "Jo escombro i prou. Els pesos no me'ls deixa tocar mai, l'amo. La mola? La vam picar pel maig, i va com la seda." }],
        ask: { q: "Com desapareix la farina?", ops: ["El plom sota la balança", "Se la mengen les rates", "La mola la crema", "La roba el mosso"], ok: 0 }, win: "Li poses la bola de plom a la mà. El moliner es torna del color de la farina, i obre la porta de bat a bat." }, "Descobrir com desapareix la farina, al molí de Neuville. Le Jay hi entra sol.", { say: "Hi entraré sol i amb bones maneres. Davant de trenta fusells tothom és innocent." }),
        game("int1:mill", { g: "carry", who: "squad", what: "sack", to: "open", clock: "Plourà d'aquí a {T}", win: "Tots els sacs són al carro, cadascun amb el nom del seu amo.", lose: "La farina mullada és engrut. En salvem la meitat i hi tornem." }, "Carregar els sacs dels pagesos, davant del molí.", { hours: DAY }),
        talk("g", "Explicar-ho a la Rosalie, a Neuville.", { lbl: "«Hem trobat la rata.»" })],
      rem: "Al molí, soldats. I no us cregueu això de les rates.", back: ["Plom i cera! Quin pocavergonya… Teniu, la vostra part, i ben pesada."],
      rw: { mor: 4, sous: 2, it: { flour: 2 } }, rum: "A Neuville diuen que al molí hi entra més blat que no en surt farina." },
    { id: "q_espia", kind: "find", cat: "militar", mil: true, reg: "Avesnois", t: "L'home de la fonda",
      g: { at: "maubeuge", role: "soldier", uni: "of", n: "Comandant Vautrin", r: "comandant de la plaça" },
      ask: ["Chasseurs, algú compta els meus canons. Ahir vam agafar un noi amb un paper cosit al barret: totes les peces de la muralla, una per una.", "Li va donar un viatger de la fonda. No sap com es diu, només que feia olor de tinta. Si hi envio la guàrdia, fugirà per darrere. Un capità que entra a fer un got no espanta ningú."],
      acc: "«Hi entrarà el capità, tot sol.»",
      steps: [game("maubeuge", { g: "search", who: "jay", room: "inn", need: 3, obj: "Un d'aquests viatgers treballa per als austríacs.",
        clues: [{ k: "ash", f: 0, v: -2.1, l: "Mirar la llar", t: "Un paper mig cremat, de lletra fina: «…dues peces de vuit al baluard…»." }, { f: 2.2, v: -0.3, l: "Mirar la taula del fons", t: "Un got de vi ple fins a dalt, sense tocar. I al costat, una taca de tinta fresca." }, { f: 3.1, v: 0.9, l: "Mirar la capa", t: "Una capa bona, amb fang vermell a la vora. La terra d'aquí és negra; la vermella és cap a Mons, on hi ha els austríacs." }],
        people: [{ n: "El marxant de vins", uni: "cvl", f: 1.2, v: 0.8, t: "Vinc de Reims, capità, amb quatre bótes. Aquest got? No, jo no en bec mai: em fa mal al ventre. El d'aquí és molt bo, diuen." }, { n: "El notari", uni: "cvl", f: -1.1, v: -1.6, t: "Tinta als dits? És clar que en tinc: sóc notari. Vinc cada dia d'aquí al costat a beure, i ja vaig pel tercer got." }, { n: "L'hostalera", uni: "cvw", f: -3.2, v: -1.5, t: "El notari és de casa. L'altre va arribar ahir, i ja m'ha preguntat tres cops a quina hora canvien la guàrdia." }],
        ask: { q: "Qui és l'espia?", ops: ["El marxant de vins", "El notari", "L'hostalera"], ok: 0, bad: "Aquest no. Us disculpeu i li pagueu un got. Torneu-hi a pensar.", bad2: "L'espia s'ha adonat de tot i ha fugit. Tard o d'hora tornarà per la capa." }, win: "Un marxant de vins que no en beu… Es posa blanc i confessa: al vespre l'espera una patrulla al bosc." }, "Descobrir l'espia a la fonda de Maubeuge. Le Jay hi entra sol."),
        game("wood@maubeuge", { g: "fight", who: "squad", uni: "au", foes: 7, win: "La patrulla no sabrà mai quants canons hi ha a Maubeuge." }, "Sorprendre la patrulla que espera l'espia al bosc de Maubeuge.", { say: "Esperen un home sol. Hi trobaran un escamot." }),
        talk("g", "Informar el comandant Vautrin.", { lbl: "«Ja no us compten els canons, comandant.»" })],
      rem: "A la fonda, chasseurs. Discreció.", back: ["Un marxant que no beu! M'ho hauria d'haver pensat. Bona feina. Teniu, i això ho mana la República, no pas jo."],
      rw: { sous: 8, mor: 5, it: { bluecloth: 1 } }, rum: "A Maubeuge el comandant de la plaça diu que algú li compta els canons." },
    { id: "q_bandolers", kind: "find", cat: "encarrec", reg: "Hainaut", t: "Els bandolers del bosc",
      g: { at: "mons", role: "walker", uni: "cvb", n: "Arnold Bricoult", r: "traginer" },
      ask: ["M'han pres el carro, el cavall i trenta alnes de drap! Set o vuit homes, ahir al vespre, amb la cara emmascarada de sutge.", "No poden ser lluny: anaven carregats com ases. Si me'n torneu el drap, la meitat és vostre. I que Déu els perdoni, que jo no penso fer-ho."],
      acc: "«Els seguirem el rastre.»",
      steps: [game("wood@mons", { g: "track", who: "squad", quarry: "laden", other: ["peasant", "soldier", "horse", "old", "deer"], steps: 5, near: "Fum entre els arbres. Hi ha gent!", found: "Mirar el campament dels bandolers", win: "Són vuit, i han posat un sentinella que dorm." }, "Seguir el rastre dels lladres al bosc de prop de Mons.", { hours: [6, 20] }),
        game("wood@mons", { g: "fight", who: "squad", uni: "cvb", foes: 8, win: "Els bandolers fugen sense el drap ni les sabates." }, "Prendre el botí als bandolers.", { say: "Són lladres, no soldats: a la segona descàrrega s'ho pensaran. No perseguiu ningú." }),
        talk("g", "Tornar el drap a l'Arnold Bricoult, a Mons.", { lbl: "«Aquí teniu el vostre drap.»" })],
      rem: "Al bosc, soldats. Petges fondes: anaven molt carregats.", back: ["El drap, i sec! Un tracte és un tracte: la meitat, per a les vostres casaques."],
      rw: { mor: 5, it: { bluecloth: 1, greycloth: 2 } }, rum: "A prop de Mons uns bandolers roben els carros que van sols." },
    { id: "q_capots", kind: "deliver", cat: "militar", mil: true, reg: "Entre-Sambre-et-Meuse", t: "Un capot per a l'avançada",
      g: { at: "charleroi", role: "soldier", uni: "fr", n: "Sergent Carpentier", r: "sergent de la guarnició" },
      ask: ["Tinc cinc homes en una avançada, a l'altra banda del bosc. Fa quatre nits que dormen al ras amb la casaca i prou.", "Demano capots i m'envien papers. Vosaltres teniu sastre al campament, oi? Un sol capot, i se'l passaran d'una guàrdia a l'altra. Però compte, que el camí és ple de sentinelles austríacs."],
      acc: "«El cosirem nosaltres.»",
      steps: [made(["capot"], "Cosir un capot al campament (dos talls de drap de capot i fil; cal un sastre de nivell 3)."), have("greatcoat", 1, "Tenir el capot."),
        game("wood@charleroi", { g: "sneak", who: "squad", n: 3, goal: "reach", uni: "au", sentries: 3, act: "Arribar a l'avançada", win: "«Qui viu?» «Capots!» No s'havia sentit mai un sant i senya tan ben rebut." }, "Portar el capot a l'avançada, al bosc de prop de Charleroi, sense que us vegin els austríacs."),
        talk("g", "Dir-ho al sergent Carpentier.", { lbl: "«Ja no passaran fred.»" })],
      rem: "Un capot, chasseurs. Les nits no s'escurcen.", back: ["Us dec una, i de les grosses. Teniu, drap de casaca del magatzem: aquí no hi ha ningú que el sàpiga cosir."],
      rw: { mor: 8, sous: 4, it: { bluecloth: 2 } }, rum: "A Charleroi un sergent demana capots i li envien papers." },
    { id: "q_llops", kind: "hunt", reg: "Ardenes", t: "La nit dels llops",
      g: { at: "w8:poupehan", role: "farmer", uni: "cvb", n: "Colin Rasquin", r: "pastor" },
      ask: ["Tres ovelles en una setmana. Ve de matinada, sol, i salta la cleda per on és trencada. És un llop vell, i coneix les meves trampes millor que jo.", "Ajudeu-me a tancar la cleda, i després seguiu-lo. Un llop camina amb totes les potes en una sola ratlla; els gossos, no. Us pagaré en llana."],
      acc: "«Aquesta nit no en menjarà cap.»",
      steps: [game("g", { g: "build", who: "squad", kind: "fence", gaps: 5, spare: 2, win: "La cleda és tancada. Les ovelles us miren com si sempre hi haguéssiu treballat." }, "Refer la cleda del pastor, a Poupehan.", { hours: DAY }),
        game("wood@w8:poupehan", { g: "track", who: "squad", quarry: "wolf", other: ["dog", "deer", "boar", "fox"], steps: 4, near: "Ossos i un pas estret entre les roques. És el cau.", found: "Mirar el cau del llop", win: "El cau és calent. El llop no pot ser gaire lluny." }, "Seguir el rastre del llop al bosc.", { hours: [5, 21] }),
        game("wood@w8:poupehan", { g: "stalk", who: "squad", beast: "wolf", win: "Un tret. Aquesta nit les ovelles dormiran, i en Colin també." }, "Abatre el llop.", { hours: [4, 22], give: { pelts: 1 } }),
        talk("g", "Tornar amb en Colin Rasquin.", { lbl: "«Ja no vindrà més.»" })],
      rem: "Una sola ratlla, soldats. Si les petges fan ziga-zaga, és el gos del rector.", back: ["Era vell com jo, pobre. Però les ovelles són ovelles. Teniu, la llana de tres velles: us en fareu mitjons i drap."],
      rw: { mor: 4, it: { wool: 4 } }, rum: "A Poupehan un pastor perd una ovella cada dues nits." },
    { id: "q_campana", kind: "find", cat: "encarrec", reg: "La vall del Lys", t: "La campana amagada",
      g: { at: "w6:bousbecque", role: "walker", uni: "cvl", n: "Séraphin Lepoutre", r: "campaner" },
      ask: ["Quan van venir els austríacs, el rector va amagar la campana perquè no en fessin canons. Una nit, amb vuit homes i quatre bous. Els vuit són a la guerra i el rector es va morir pel febrer.", "No ho va dir a ningú, el molt savi! Però ho apuntava tot. Mireu-vos la rectoria, capità, que jo no sé llegir. Sense campana, ni els morts no saben quina hora és."],
      acc: "«La farem tornar a sonar.»",
      steps: [game("w6:bousbecque", { g: "search", who: "jay", room: "priest", need: 4, obj: "On va amagar la campana, el rector?",
        clues: [{ f: -2, v: -1, l: "Mirar l'escriptori", t: "L'última pàgina del llibre: «Dorm on el Baptista es mulla els peus i Maria fa la bugada»." }, { f: 0.3, v: -2, l: "Mirar el prestatge", t: "Un plànol de la parròquia, amb noms escrits: la creu de Sant Pere, al bosc; el gual de Sant Joan; el rentador de la Verge; el cementiri vell." }, { f: -2.8, v: 0.8, l: "Mirar el cofre", t: "Les botes del rector, amb fang sec i trossos de jonc enganxats a la sola." }, { f: 1.9, v: 0.9, l: "Mirar els comptes", t: "«A vuit homes, per una nit de feina, i pel silenci: dotze lliures. A un barquer, per la corda: dues.»" }],
        ask: { q: "On és la campana?", ops: ["Al riu, entre el gual i el rentador", "Al bosc, al peu de la creu", "Al cementiri vell", "A la torre de Sant Pere"], ok: 0 }, win: "Sant Joan Baptista i la Verge: el gual i el rentador. La campana és al fang de la riba." }, "Descobrir on és la campana, a la rectoria de Bousbecque. Le Jay hi entra sol."),
        game("water@w6:bousbecque", { g: "haul", who: "squad", what: "bell", win: "La campana surt del fang regalimant. En Lefon hi pica amb els nusos, i tota la riba calla per escoltar-la." }, "Treure la campana del fang de la riba amb cordes i arbres.", { hours: DAY }),
        talk("g", "Donar la notícia al campaner de Bousbecque.", { lbl: "«Ja teniu campana.»" })],
      rem: "A la rectoria, soldats. El rector parlava sempre amb endevinalles.", back: ["La sento des d'aquí! Encara no l'han penjada i ja la sento. Teniu, soldats, la corda vella i el que hi ha a la caixeta de les ànimes, que també us la mereixeu."],
      rw: { mor: 9, sous: 5, it: { rope: 1, tallow: 1 } }, rum: "A Bousbecque fa mesos que no se sent la campana, i ningú no sap on és." },
    { id: "q_pont", kind: "help", reg: "Entre-Sambre-et-Meuse", t: "El pont trencat",
      g: { at: "w10:chatelet", role: "walker", uni: "cvb", n: "Zénobe Carlier", r: "fuster" },
      ask: ["Els dragons van passar el pont al galop amb un canó a remolc, i ara hi falten la meitat de les posts. Tinc el carro a l'altra banda, enfonsat.", "Els meus dos aprenents són a l'exèrcit. Porteu-me tatxes i una corda, i entre tots el refem en un matí."],
      acc: "«Portarem tatxes i braços.»",
      steps: [have("nails", 1, "Aconseguir un grapat de tatxes (en ven el ferrer)."), have("rope", 1, "Aconseguir una corda."),
        game("water@w10:chatelet", { g: "build", who: "squad", kind: "bridge", gaps: 4, win: "Hi passa en Lefon, hi passa un cavall, i el pont ni es queixa." }, "Refer el pont de prop de Châtelet, post per post.", { hours: DAY }),
        game("water@w10:chatelet", { g: "haul", who: "squad", win: "El carro surt del fang i passa pel pont nou." }, "Treure el carro del fuster del fang.", { hours: DAY }),
        talk("g", "Parlar amb el fuster, a Châtelet.", { lbl: "«Ja es pot passar.»" })],
      rem: "Tatxes i corda, soldats. La fusta la poso jo.", back: ["Bons fusters perduts sota aquestes casaques! Teniu. I si passeu pel pont, al pas, eh? Al pas!"],
      rw: { sous: 7, mor: 4, it: { leather: 1 } }, rum: "A prop de Châtelet els dragons han enfonsat un pont." },
    { id: "q_sala", kind: "help", cat: "militar", mil: true, reg: "Flandes", t: "La sala dels malalts",
      g: { at: "lille", role: "soldier", uni: "of", n: "Cirurgià Aubry", r: "cirurgià de l'hospital" },
      ask: ["Chasseurs, tinc quatre ferits que no milloren amb res. I m'han dit que un d'ells amaga unes febres que s'encomanen. Si no el separo, demà en tindré vint.", "A mi em diuen tots que estan bé, perquè no els talli res. A un capità potser li diran la veritat. I si porteu brou calent, encara més."],
      acc: "«Portarem brou i els farem parlar.»",
      steps: [made(["brou", "sopa"], "Fer brou o sopa al campament per als malalts."),
        game("lille", { g: "search", who: "jay", room: "ward", need: 2, obj: "Qui amaga les febres? Escolteu-los, i mireu el que no diuen.",
          clues: [{ k: "rag", f: -0.5, v: -0.9, l: "Mirar la camisa", t: "Una camisa xopa de suor, amagada entre el segon llit i el tercer." }, { f: 3.2, v: 1.2, l: "Mirar la taula", t: "Tres bols nets. El quart és ple: algú no ha tastat la sopa." }],
          people: [{ n: "El del primer llit", uni: "vb", f: -3.2, v: -0.6, t: "La cuixa em crema, capità, però de gana en tinc per dos. Que n'hi ha més, de sopa?" }, { n: "El del segon llit", uni: "fr", f: -1.4, v: -0.6, t: "Perfectament, capità. La camisa? La tinc a rentar. No us acosteu… vull dir, no cal. Fa molta llum, avui, oi?" }, { n: "El del tercer llit", uni: "vb", f: 0.4, v: -0.6, t: "Dos dits menys, i ja està. La sopa, bona. El del costat no para de tremolar i no em deixa dormir." }, { n: "El del quart llit", uni: "fr", f: 2.2, v: -0.6, t: "Em pica la ferida, i diuen que és bon senyal. M'he acabat el bol i el pa. Febre? Jo? Toqueu, toqueu." }],
          ask: { q: "Qui s'ha de separar dels altres?", ops: ["El del segon llit", "El del primer llit", "El del tercer llit", "El del quart llit"], ok: 0 }, win: "Suor, gana perduda i mal als ulls. «No em talleu res», demana. Una habitació per a ell sol, brou i son: es curarà." }, "Donar el brou als malalts de Lille i descobrir qui amaga les febres. Le Jay hi entra sol."),
        talk("g", "Dir-ho al cirurgià Aubry.", { lbl: "«És el del segon llit.»" })],
      rem: "Brou, chasseurs. I els ulls oberts.", back: ["El segon! El que deia que estava millor que ningú. Heu estalviat vint llits, i potser vint fosses. Teniu."],
      rw: { mor: 7, sous: 4, it: { bandage: 2, linen: 1 } }, rum: "A l'hospital de Lille els ferits no milloren, i el cirurgià no sap per què." },
    { id: "q_impremta", kind: "deliver", cat: "encarrec", reg: "Brabant", t: "Els fulls de la llibertat",
      g: { at: "w3:roosbeek", role: "walker", uni: "cvl", n: "Thomas Vonckel", r: "llibreter" },
      ask: ["Sóc llibreter, o ho era: els austríacs em van tancar la botiga. A Brussel·les un impressor encara treballa de nit, i espera aquest escrit.", "A la impremta hi ha un home que els informa, i no sé quin és. El bo sap com acaba la nostra frase: «La tinta s'asseca…». Ha de respondre «…però la paraula no». Ni més ni menys."],
      acc: "«Li portarem l'escrit.»", give: { letter: 1 },
      steps: [game("bruxelles", { g: "sneak", who: "jay", goal: "reach", uni: "au", sentries: 3, act: "Entrar per la porta del darrere", win: "Sóc al carreró de la impremta. A dins hi ha llum." }, "Passar entre els sentinelles, a Brussel·les. Le Jay hi va sol."),
        game("bruxelles", { g: "search", who: "jay", room: "print", need: 1, give: "Donar-li l'escrit", obj: "«La tinta s'asseca…» Qui sap com acaba la frase?",
          people: [{ n: "L'home de les ulleres", uni: "cvl", f: 1.4, v: 0.4, t: "La tinta s'asseca… i el paper també! Ha, ha. L'escrit, sí, sí. Fa dies que l'esperava. Doneu-me'l de pressa." }, { n: "El de la premsa", uni: "cvs", f: -1.1, v: -0.5, ok: 1, t: "Porteu mala cara, senyor. Seieu. La tinta s'asseca, dieu? Sí… però la paraula no." }, { n: "L'aprenent", uni: "cvb", f: -2.6, v: 0.8, t: "La tinta s'asseca, però la paraula vola! Ho diu sempre el mestre. O potser no era ben bé així." }],
          win: "L'impressor amaga el full sota la premsa. Demà en trobaran un a cada porta de la ciutat.", lose: "Aquest no era. Has fet veure que era un encàrrec de targetes i has sortit xiulant." }, "Donar l'escrit a l'impressor de debò.", { take: { letter: 1 }, say: "La frase, paraula per paraula. No n'accepto cap altra." }),
        talk("g", "Tornar amb el llibreter, a Roosbeek.", { lbl: "«La paraula no s'asseca.»" })],
      rem: "«La tinta s'asseca…» «…però la paraula no.» Ni més ni menys, soldats.", back: ["Ho heu fet! Aquesta nit hi haurà gent llegint a la llum d'una espelma. Teniu, i un llibre no us el dono perquè pesa."],
      rw: { sous: 7, mor: 6, it: { linen: 2 } }, rum: "Un llibreter de Roosbeek busca gent que no tingui por dels sentinelles." }
  ];

  function edit(QDEF) {
    for (const q of QDEF) { const e = EDIT[q.id]; if (e) Object.assign(q, e, { v: 2 }); }
    for (const q of NEW) { q.old = true; QDEF.push(q); }
  }


  // ---------- the errands made from the templates ----------
  const T = {
    // Rescat
    rescat0(d, c) { const at = d.x.at; delete d.x;
      d.ask[1] = c.B("Té vuit anys, va descalç i no té por de res. Vosaltres sabeu llegir un rastre: me'l podríeu buscar?", "He's eight, he goes barefoot and he isn't afraid of anything. You know how to read a trail. Could you look for him?");
      d.steps = [game(at, { g: "track", who: "squad", quarry: "kid", steps: 4, find: { uni: "cvb", sc: 0.62 }, near: "Allà! Hi ha un nen.", found: c.B("Cridar en {X}", "Call to {X}"), win: d.found[0] }, c.B("Seguir les petjades d'en {X} {L}.", "Follow {X}'s footprints {L}."), { hours: [6, 20] }), talk("g", d.steps[1].d, { lbl: "«L'hem trobat.»" })];
      d.rem = c.B("És petit i va descalç. I no fa mai cas de ningú.", "He's small and barefoot. And he never listens to anyone."); },
    rescat1(d, c) { const at = d.x.at, barn = at.startsWith("barn"); delete d.x;
      d.ask[1] = c.B("Amb aquest fred, a la seva edat… Algú l'ha d'haver vist passar amb el bastó. Pregunteu al poble, si us plau.", "In this cold, at his age… Someone must have seen him go by with his stick. Ask around the village, please.");
      const P = barn ? ["Em va dir que se n'anava a munyir. Fa vint anys que no té vaques, pobre home!", "Al bosc? No hi posa mai els peus: li fan por els llops, des de petit.", "Per davant de l'església no ha passat, que jo no me n'he mogut en tot el dia."]
        : ["Duia un cistell buit i em va preguntar si ja queien les castanyes.", "A les masies no ha anat pas: els gossos l'haurien bordat tota la nit, i no els he sentit.", "Per davant de l'església no ha passat, que jo no me n'he mogut en tot el dia."];
      d.steps = [game(c.town.id, { g: "search", who: "squad", n: 2, need: 0, obj: "Pregunteu als veïns cap on ha anat el vell.", people: [{ n: "La veïna", uni: "cvw", f: 4, v: -4, t: P[0] }, { n: "El carreter", uni: "cvb", f: 9, v: 4, t: P[1] }, { n: "La vella del banc", uni: "cvx", f: 14, v: -3, t: P[2] }],
        ask: { q: "Cap on ha anat?", ops: barn ? ["Cap a una masia", "Al bosc", "A l'església"] : ["Al bosc", "Cap a una masia", "A l'església"], ok: 0, bad: "Allà no l'ha vist ningú. Torneu a escoltar què us han dit." }, win: "Ara ja sabem cap on tirar. Busquem el rastre d'un bastó." }, c.B("Preguntar als veïns de {T} per en {X}.", "Ask the people of {T} about {X}."), { hours: [7, 21] }),
      game(at, { g: "track", who: "squad", quarry: "old", steps: 3, find: { uni: "cvl" }, near: "Algú xiula. És ell!", found: c.B("Parlar amb en {X}", "Talk to {X}"), win: d.found[0] }, c.B("Seguir el rastre del bastó d'en {X} {L}.", "Follow the marks of {X}'s stick {L}."), { hours: [6, 20] }), talk("g", d.steps[1].d, { lbl: "«L'hem trobat.»" })]; },
    rescat2(d, c) { const at = d.x.at; delete d.x;
      d.steps = [have("bandage", 1, "Portar una bena (es fan al campament amb tela de lli, o les ven el cirurgià)."), game(at, { g: "track", who: "squad", quarry: "hurt", steps: 4, find: { uni: "cvb" }, near: "Algú gemega, aquí a la vora.", found: c.B("Embenar la cama d'en {X}", "Bandage {X}'s leg"), win: d.found[0] }, c.B("Seguir el rastre d'en {X} {L}. Si és ferit, deu coixejar.", "Follow {X}'s trail {L}. If he's hurt, he'll be limping."), { hours: [6, 20] }), talk("g", d.steps[1].d, { lbl: "«L'hem trobat.»" })];
      d.rem = c.B("Té els cabells rossos i una navalla al cinturó. Porteu alguna bena, per si de cas.", "He's fair-haired, with a knife on his belt. Take a bandage, just in case."); },

    // Recol·lecta
    recol0(d, c) { const s = d.steps[0], it = s.it, n = s.n, back = d.steps[1].d;
      if (it === "mushrooms" || it === "herbs") { const m = it === "mushrooms", E = EDIT[m ? "q_bolets" : "q_herbes"].steps[0].def;
        d.ask[1] = m ? c.B("Porteu-me {I} i us ho pagaré bé. Però compte: el cep té una esponja a sota, i mai làmines.", "Bring me {I} and I'll pay you well. But careful: a cep has a sponge underneath, and never gills.") : c.B("Porteu-me {I} i us ho pagaré bé. Però compte amb la cicuta: té la tija tacada de vermell.", "Bring me {I} and I'll pay you well. But beware of hemlock: its stem is blotched with red.");
        d.steps = [game("wood@" + c.town.id, E, c.B("Collir {I} al bosc de prop de {T}, i només dels bons.", "Pick {I} in the wood near {T}, and only good ones."), { hours: DAY, give: { [it]: n } }), talk("g", back, { take: { [it]: n } })]; return; }
      if (it === "firewood") { d.ask[1] = c.B("Porteu-me {I} i entreu-me la que tinc a fora, que ve pluja. Us ho pagaré bé.", "Bring me {I}, and get in what I have outside, there's rain coming. I'll pay you well.");
        d.steps = [s, game("g", { g: "carry", who: "squad", what: "wood", win: "La llenya és eixuta i apilada fins al sostre.", lose: "S'ha posat a ploure i la llenya és xopa." }, "Entrar la llenya abans que plogui (de dia).", { hours: DAY }), talk("g", back)]; return; }
      d.ask[1] = c.B("Porteu-me {I} i us ho pagaré bé. I si em torneu les cabres a la cleda, que han saltat la tanca, encara més.", "Bring me {I} and I'll pay you well. And if you get my goats back in the pen, they've jumped the fence, I'll add something.");
      d.steps = [s, game("g", { g: "herd", who: "squad", beast: "goat", beasts: 4 + Math.floor(c.R() * 3), win: "Totes a dins. L'última hi ha entrat amb un botó d'en Lefon a la boca." }, c.B("Fer entrar les cabres de {G} a la cleda (de dia).", "Get {G}'s goats into the pen (by day)."), { hours: DAY }), talk("g", back)]; },
    recol1(d, c) { const it = d.steps[0].it, back = d.steps[1].d, w = "wood@" + c.town.id;
      if (it === "hare") { d.ask[1] = c.B("I si us digués que fa mesos que somio amb una llebre rostida? No tinc ni llenya per coure-la. Cuineu-la al vostre campament i porteu-me'n una cuixa: us pagaré amb sous i amb una cosa per al camí.", "What if I told you I've been dreaming of roast hare for months? I haven't even the wood to cook it. Cook it at your camp and bring me a leg: I'll pay you in sous, with something extra for the road.");
        d.steps = [made(["rostit", "civet", "estofat"], "Caçar i cuinar al campament un rostit, un civet o un estofat."), talk("g", back)]; d.rem = "Ben rosteta, soldats. I amb un pessic de sal."; return; }
      const K = { tusk: ["boar", "Tres nits que en sento els grunys. Té les ungles amples, amb dues marques petites al darrere: seguiu-li el rastre i sabreu on dorm.", ["deer", "dog", "peasant", "horse"]], pelts: ["fox", "No busqueu gaire: una guineu em buida el galliner cada nit. Les seves petges fan una ratlla fina com un fil. Porteu-me'n la pell.", ["dog", "deer", "peasant", "kid"]] }[it] || [it === "venison" && c.R() < 0.5 ? "roe" : "deer", null, null];
      const st = (b) => game(w, { g: "stalk", who: "squad", beast: b }, c.B("Caçar la peça al bosc de prop de {T}, de cara al vent.", "Hunt it in the wood near {T}, upwind."), { hours: [5, 21], give: { [it]: 1 } });
      if (K[1]) { d.ask[1] = K[1]; d.steps = [game("g", { g: "track", who: "squad", quarry: K[0], other: K[2], steps: 3, near: "Un jaç, encara calent.", found: "Mirar el jaç", win: "Ja sabem on dorm. Ara, silenci i de cara al vent." }, c.B("Seguir el rastre des de casa de {G}.", "Follow the trail from {G}'s house."), { hours: DAY }), st(K[0]), talk("g", back, { take: { [it]: 1 } })]; }
      else { d.ask[1] = c.B("Porteu-me {I}. Però no hi aneu com a la guerra: us sentiran a mitja llegua. De cara al vent, i quiets quan aixequi el cap.", "Bring me {I}. But don't go in as if you were at war: they'll hear you half a league off. Upwind, and stand still when it lifts its head."); d.steps = [st(K[0]), talk("g", back, { take: { [it]: 1 } })]; } },
    recol2(d, c) { const s = d.steps[0], it = s.it, n = s.n, back = d.steps[1].d, b = have("bandage", 1, "Tenir una bena neta (es fan al campament amb tela de lli).");
      if (it === "herbs") { d.ask[1] = c.B("Porteu-me {I} i una bena neta. I no em porteu cicuta, que té la tija tacada de vermell i fa pudor de rata.", "Bring me {I} and a clean bandage. And don't bring me hemlock: its stem is blotched with red and it stinks of mice."); d.steps = [game("wood@" + c.town.id, EDIT.q_herbes.steps[0].def, c.B("Collir {I} al bosc de prop de {T}, sense confondre'ls amb la cicuta.", "Pick {I} in the wood near {T}, without mistaking hemlock for them."), { hours: DAY, give: { herbs: n } }), b, talk("g", back, { take: { herbs: n } })]; }
      else { d.ask[1] = c.B("Porteu-me {I} i una bena neta, i us ho pagaré com cal.", "Bring me {I} and a clean bandage, and I'll pay you properly."); d.steps = [s, b, talk("g", back)]; } },

    // Encàrrec
    encarrec0(d, c) { const r = d.r, u = r.uni, room = r.role === "keeper" ? "inn" : "farm", f = !!r.f; delete d.r; d.take = undefined;
      d.ask[1] = c.B("Porteu aquesta carta a {R}. En mà, eh! Que n'hi ha que cobren les cartes dels altres. Feu-li dir com està la gossa: la nostra Mirza només té tres potes.", "Take this letter to {R}. Into the right hands, mind! Some people pass themselves off as others to get at their letters. Ask after the dog: our Mirza has only three legs.");
      const P = [{ ok: 1, t: "De la família? I la Mirza, encara corre més amb tres potes que els gossos sencers?" }, { t: "Sóc jo, sí, qui busqueu. La família, molt bé, tots molt bé. Doneu, que tinc pressa." }, { t: "Una carta de casa! I en Mirza, aquell gos tan ferotge, encara mossega els carters?" }], S = room === "inn" ? [[-1, 0.9], [1.1, 1.4], [-3.4, 0.8]] : [[-2.2, 0.9], [1.1, 1.6], [-0.3, -1.4]], o = Math.floor(c.R() * 3);
      const N = f ? ["La dona del davantal", "La dona del mocador", "La dona de la finestra"] : ["L'home del barret", "L'home de la pipa", "L'home de la finestra"];
      d.steps = [game(r.at, { g: "search", who: "jay", room, need: 1, give: "Donar la carta", obj: c.B("La carta és per a {R}. Feu parlar tothom abans de donar-la.", "The letter is for {R}. Get everyone talking before you hand it over."), people: P.map((p, i) => Object.assign({ n: N[i], uni: f ? ["cvw", "cvx", "cvw"][i] : [u === "cvs" ? "cvs" : "cvl", "cvb", "cvs"][i], f: S[(i + o) % 3][0], v: S[(i + o) % 3][1] }, p)), win: d.rcv[0], lose: "No era qui deia. Li heu pogut prendre la carta de les mans abans que l'obrís." }, c.B("Donar la carta a {R}, a {T2}. Le Jay hi entra sol.", "Give the letter to {R} in {T2}. Le Jay goes in alone."), { take: { letter: 1 } })];
      d.rem = c.B("A {T2}, a {R}. I recordeu: la Mirza, tres potes.", "To {R}, in {T2}. And remember: Mirza, three legs."); },
    encarrec1(d, c) { const it = d.steps[0].it, back = d.steps[1].d, M = { leather: ["adobar", "Adobar una pell al campament (el cuir és a punt l'endemà)."], bread: ["pa", "Coure pa a les brases, al campament."], socks: ["mitjons", "Fer mitjons al campament, amb llana."], shirt: ["camisa", "Cosir una camisa al campament, amb tela de lli i fil."] }[it];
      if (M) { d.ask[1] = c.B("El que venen a les botigues no val res, i és caríssim. Diuen que al vostre campament ho feu tot vosaltres. Feu-me {I} i us ho pagaré millor que ningú.", "What they sell in the shops is rubbish, and it costs a fortune. They say you make everything yourselves at your camp. Make me {I} and I'll pay you better than anyone.");
        d.rem = c.B("Recordeu: {I}, fet al vostre campament.", "Remember: {I}, made at your camp."); d.steps = [made([M[0]], M[1]), have(it, 1, c.B("Tenir {I}.", "Have {I}.")), talk("g", back)]; d.rw = Object.assign({}, d.rw, { sous: (d.rw.sous || 0) + 3 }); }
      else { d.ask[1] = c.B("Porteu-me {I}, que {S} en ven. I si em feu entrar les cabres, que fan el que volen, us ho tornaré amb escreix.", "Bring me {I} ({S} sells them). And if you get my goats in, they do as they please, I'll pay you back and a good bit more."); d.steps = [d.steps[0], game("g", { g: "herd", who: "squad", beast: "goat", beasts: 5 }, c.B("Fer entrar les cabres de {G} a la cleda (de dia).", "Get {G}'s goats into the pen (by day)."), { hours: DAY }), talk("g", back)]; }
      d.take = undefined; },
    encarrec2(d, c) { const at = d.x.at, V = c.R() < 0.5; delete d.x;
      const A = { clues: [{ k: "stump", f: 3, v: -4, l: "Mirar la soca", t: "Aquí va seure a esmorzar: molles i un tap de suro. L'herba és aixafada, però no hi ha res més." }, { k: "log", f: 9, v: 3, l: "Mirar el tronc", t: "Va saltar el tronc i va caure de morros: a l'altra banda hi ha la marca dels genolls i de les mans, entre les fulles." }, { k: "hole", f: 14, v: -5, l: "Mirar el cau", t: "Un cau de teixó. Les teranyines de l'entrada són senceres: fa dies que no hi entra res." }, { k: "rock", f: 18, v: 2, l: "Mirar la roca", t: "Petjades tranquil·les que ja se'n tornen cap a casa. No es van aturar enlloc més." }], ops: ["Sota les fulles, on va caure", "Al costat de la soca", "Al cau del teixó", "Vora la roca"] };
      const B = { clues: [{ k: "rag", f: 3, v: 3, l: "Mirar el mocador", t: "El mocador on ho duia embolicat, esquinçat i ple de baves." }, { k: "stump", f: 8, v: -4, l: "Mirar les petjades", t: "Petges de gos, un de jove: van en ziga-zaga i de tant en tant s'aturen a jugar." }, { k: "hole", f: 13, v: 4, l: "Mirar el clot", t: "Un clot fet de fresc i tapat a mitges amb les potes. Hi sobresurt la punta d'un os." }, { k: "ash", f: 18, v: -3, l: "Mirar la cendra", t: "Un foc de caçadors. La cendra és freda i plana: fa una setmana que ningú no la toca." }], ops: ["Enterrat al clot, amb l'os", "Se'l van endur els caçadors", "Sota la soca", "Al bosc, i no hi ha res a fer"] };
      const K = V ? A : B; d.ask[1] = V ? c.B("Vaig esmorzar, vaig fer un tomb i vaig tornar a casa. Sé on vaig ser, però no on em va caure. Vosaltres que sabeu llegir la terra, hi aniríeu?", "I had a bite to eat, went for a walk and came home. I know where I was, but not where I dropped it. You know how to read the ground. Would you go?") : c.B("Ho vaig deixar a terra un moment, embolicat en un mocador, i quan em vaig girar ja no hi era. No hi havia ningú! Hi aniríeu a donar un cop d'ull?", "I put it down for a moment, wrapped in a handkerchief, and when I turned round it was gone. There was nobody there! Would you go and take a look?");
      d.steps = [game(at, { g: "search", who: "squad", need: 4, obj: c.B("Busqueu {O}. Mireu-ho tot abans de furgar.", "Look for {O}. Look at everything before you start digging."), clues: K.clues, ask: { q: "On cal furgar?", ops: K.ops, ok: 0, bad: "Aquí no hi és. Torneu a mirar-ho." }, win: V ? d.found[0] : c.B("Un os, una sabata vella i, al fons de tot, {O}. El lladre tenia quatre potes.", "A bone, an old shoe and, right at the bottom, {O}. The thief had four legs.") }, c.B("Descobrir on ha anat a parar {O}, {L}.", "Work out what became of {O}, {L}."), { hours: DAY }), talk("g", d.steps[1].d, { lbl: "«Aquí ho teniu.»" })]; },

    // Feina
    feina0(d, c) { d.acc = "«Som-hi, abans que plogui.»"; delete d.work; delete d.hours;
      d.ask[1] = c.B("I per postres, les cabres se m'hi han ficat i se'l mengen. Traieu-me-les del prat i ajudeu-me a entrar el fenc: us pagaré en pa i formatge.", "And to top it all, my goats have got in and they're eating it. Get them out of the meadow and help me bring in the hay: I'll pay you in bread and cheese.");
      d.steps = [game("g", { g: "herd", who: "squad", beast: "goat", beasts: 4 + Math.floor(c.R() * 3) }, c.B("Treure les cabres del prat i fer-les entrar a la cleda (de dia).", "Get the goats out of the meadow and into the pen (by day)."), { hours: DAY }), game("g", { g: "carry", who: "squad", what: "hay" }, c.B("Entrar el fenc abans que plogui (de dia).", "Bring in the hay before it rains (by day)."), { hours: DAY }), talk("g", c.B("Parlar amb {G}.", "Talk to {G}."), { lbl: "«Ja és tot a cobert.»" })];
      d.rem = "El prat, soldats! Que el cel no espera."; d.back = [c.B("Ni una gota ha tocat el fenc! Aquest hivern les vaques brindaran per vosaltres. Teniu.", "Not a drop has touched the hay! The cows will drink your health this winter. Here.")]; },
    feina1(d, c) { d.acc = "«Us farem de teuladers.»"; delete d.work; delete d.hours;
      d.ask[1] = c.B("La fusta la tinc, però ni una tatxa. Porteu-me'n un grapat i ajudeu-me a clavar les posts: us faré una olla de sopa.", "I've got the wood, but not a single nail. Bring me a handful and help me nail up the boards, and I'll make you a pot of soup.");
      d.steps = [have("nails", 1, "Aconseguir un grapat de tatxes (en ven el ferrer)."), game("g", { g: "build", who: "squad", kind: "roof", gaps: 3 + Math.floor(c.R() * 3), win: "Ni una escletxa. Ara, a la cuina, ja no hi plou." }, c.B("Refer la teulada de {G}: triar les posts i clavar-les (de dia).", "Mend {G}'s roof: choose the boards and nail them down (by day)."), { hours: DAY }), talk("g", c.B("Parlar amb {G}.", "Talk to {G}."), { lbl: "«Ja no hi plourà.»" })];
      d.rem = "Tatxes, soldats, i algú que no tingui por de les altures."; d.back = [c.B("Quin silenci! Feia una setmana que sentia les gotes al cubell. Seieu, que la sopa ja bull.", "Listen to that silence! I'd had a week of drips in the bucket. Sit down, the soup's on the boil.")]; },
    feina2(d, c) { const V = c.R() < 0.5; d.acc = "«Els nostres braços fan per dos cavalls.»"; delete d.work; delete d.hours;
      d.ask[1] = V ? c.B("I el carro, per acabar-ho d'adobar, és enfonsat al fang fins a l'eix. Traieu-lo i carregueu-lo abans que es faci fosc, i us pagaré bé.", "And to make things worse, the cart's stuck in the mud up to the axle. Get it out and load it before dark, and I'll pay you well.") : c.B("El comprador passa avui mateix. Si m'ajudeu a treure-ho tot a temps, us pagaré bé. I si us queden forces, la tanca del pati també va per terra.", "The buyer's coming this very day. If you help me get everything out in time I'll pay you well. And if you've any strength left, the yard fence is down too.");
      const load = game("g", { g: "carry", who: "squad", what: V ? "sack" : "barrel", to: "open", clock: V ? "Es farà fosc d'aquí a {T}" : "El comprador arriba d'aquí a {T}", win: "Tot carregat, i sense que ningú s'hagi aixafat cap peu.", lose: "No hi hem estat a temps. Tornem-hi, i més ben repartits." }, c.B("Ajudar {G} a carregar (de dia).", "Help {G} load up (by day)."), { hours: DAY });
      d.steps = V ? [game("g", { g: "haul", who: "squad" }, c.B("Treure el carro de {G} del fang (de dia).", "Get {G}'s cart out of the mud (by day)."), { hours: DAY }), load] : [load, game("g", { g: "build", who: "squad", kind: "fence", gaps: 3 }, c.B("Refer la tanca del pati de {G} (de dia).", "Mend {G}'s yard fence (by day)."), { hours: DAY })];
      d.steps.push(talk("g", c.B("Parlar amb {G}.", "Talk to {G}."), { lbl: "«Ja està fet.»" })); d.rem = "Quan vulgueu, soldats. Jo ja no puc ni amb la meva ànima."; d.back = [c.B("Una setmana de feina, i ja és fora! Si mai deixeu l'exèrcit, veniu-me a veure. Teniu.", "A week's work, and it's all done! If you ever leave the army, come and see me. Here.")]; },

    // Exploració
    explora0(d, c) { d.ask[1] = c.B("Des del campanar es veu tot el país. Pugeu-hi, i si hi ha un campament, acosteu-vos-hi i compteu quants cavalls tenen. Que no us vegin!", "You can see the whole country from the church tower. Go up, and if there's a camp, get close and count how many horses they have. Don't let them see you!");
      d.steps = [d.steps[0], game("wood@" + c.town.id, { g: "sneak", who: "squad", n: 3, goal: "count", uni: "au", sentries: 2 + Math.floor(c.R() * 2) }, c.B("Comptar els cavalls i les tendes del campament enemic, prop de {T}, sense que us vegin.", "Count the horses and tents at the enemy camp near {T} without being seen.")), d.steps[1]];
      d.back = [c.B("Tan a prop i tants cavalls? Doncs les vaques es queden a l'estable. Gràcies, soldats: m'heu salvat el bestiar. Teniu.", "So close, and so many horses? Then the cows stay in the barn. Thank you, soldiers: you've saved my herd. Here.")]; },
    explora1(d, c) { const k = Math.floor(c.R() * 4), R = ["I", "II", "III", "IIII"], N = ["Fita {N}. La molsa creix a la cara del nord.", "Fita {N}. Inclinada, però l'herba hi ha arrelat tot al voltant.", "Fita {N}. Mig colgada per l'esbarzer, amb molsa a la cara del nord.", "Fita {N}. Un caragol hi dorm a sobre i la molsa la cobreix pel nord."], EN = ["Stone {N}. The moss grows on its north face.", "Stone {N}. Leaning, but the grass has taken root all round it.", "Stone {N}. Half buried in brambles, with moss on its north face.", "Stone {N}. A snail is asleep on top, and moss covers it on the north side."];
      const t = (i) => i === k ? c.B("Fita " + R[i] + ". La molsa mira a migdia, i al peu la terra és tova.", "Stone " + R[i] + ". The moss faces south, and the earth at its foot is soft.") : c.B(N[i].replace("{N}", R[i]), EN[i].replace("{N}", R[i])), op = (i) => c.B("La fita " + R[i], "Stone " + R[i]), O = [k, 0, 1, 2, 3].filter((x, i) => !i || x !== k);
      d.ask[1] = c.B("Pugeu al campanar i digueu-me quins pobles es veuen. I passeu per les fites del terme: el batlle diu que algú n'ha mogut una, i al mapa hi ha d'anar allà on toca. La molsa sempre creix a la banda del nord.", "Go up the church tower and tell me which villages you can see. And go by the parish boundary stones: the mayor says somebody has moved one, and on the map it has to be where it belongs. Moss always grows on the north side.");
      d.steps = [d.steps[0], game("wood@" + c.town.id, { g: "search", who: "squad", need: 4, obj: "Quatre fites, i una que no és on era. Mireu cap on creix la molsa.", clues: [[3, -4], [8, 4], [13, -5], [18, 3]].map((p, i) => ({ k: "boundary", f: p[0], v: p[1], t: t(i), l: "Mirar la fita" })), ask: { q: "Quina fita han mogut?", ops: O.map(op), ok: 0 }, win: "Era aquesta. La tornem al seu lloc, amb la molsa cap al nord." }, c.B("Mirar les fites del terme de {T} i trobar la que han mogut.", "Check the boundary stones of {T} and find the one that's been moved."), { hours: DAY }), d.steps[1]];
      d.back = [c.B("Set campanars, quatre molins i una fita que caminava sola! Ara els nens sabran on viuen. Teniu, per la feina.", "Seven church towers, four mills and a stone that went for a walk! Now the children will know where they live. Here, for your trouble.")]; },

    // Militar
    militar0(d, c) { d.steps = [game("road@" + c.town.id + "," + c.t2.id, { g: "sneak", who: "squad", n: 4, goal: "reach", uni: "au", sentries: 3, house: false, act: "Sortir a l'altra banda", win: "Hem passat, i el despatx també." }, c.B("Passar el despatx entre els sentinelles enemics, al camí de {T2}.", "Get the dispatch past the enemy sentries on the road to {T2}."), { say: "Hi ha una avançada austríaca al camí. Quatre homes i jo, d'ombra en ombra. Els altres, quiets fins que us faci senyal." }), d.steps[0]]; },
    militar1(d, c) { d.ask[1] = c.B("Porteu-me dos pans de munició i una olla de brou de la vostra cuina. I que algú amb galons passi per la sala: hi ha un malalt que amaga les febres, i ho encomanarà a tothom.", "Bring me two ration loaves and a pot of broth from your kitchen. And have someone with braid on his coat look in on the ward: there's a sick man hiding a fever, and he'll give it to everyone.");
      const E = NEW.find(q => q.id === "q_sala").steps[1].def; d.steps = [have("bread", 2, "Aconseguir dos pans de munició (se'n fan al campament amb farina, o els ven el forner).", { shop: "baker" }), made(["brou", "sopa"], "Fer brou o sopa al campament per als malalts."), game(c.town.id, E, c.B("Visitar la sala de l'hospital de {T} i descobrir qui amaga les febres. Le Jay hi entra sol.", "Visit the ward of the hospital in {T} and find out who is hiding the fever. Le Jay goes in alone.")), talk("g", c.B("Parlar amb el comissari, a {T}.", "Talk to the commissary in {T}."), { lbl: "«Els malalts ja han menjat.»" })]; d.take = undefined;
      d.rem = c.B("Pa i brou, chasseurs. Els ferits compten les hores.", "Bread and broth, chasseurs. The wounded are counting the hours."); },
    militar2(d, c) { d.steps = [d.steps[0], game("wood@" + c.town.id, { g: "fight", who: "squad", uni: "au", foes: 5 + Math.floor(c.R() * 4), win: "La patrulla torna cap a les seves línies, i més lleugera." }, c.B("Fer fora la patrulla austríaca que heu vist des del campanar, prop de {T}.", "Drive off the Austrian patrol you saw from the church tower, near {T}."), { say: "Els hem vist nosaltres primer. Un escamot, de roca en roca, i foc quan jo ho digui." }), d.steps[1]];
      d.ask[1] = c.B("Pugeu-hi, mireu si es mou res pels camins, i si és una patrulla enemiga, feu-la fora. Després, torneu a informar-me.", "Go up, see if anything's moving on the roads, and if it's an enemy patrol, drive it off. Then come back and report.");
      d.back = [c.B("Una patrulla a les portes de {T}, i el meu guaita al llit! Bona feina, chasseurs. Teniu.", "A patrol at the gates of {T}, and my lookout in bed! Good work, chasseurs. Here.")]; },

    // the roads: three troubles instead of twenty-three carts in the mud
    road0(d, c) { const V = Math.floor(c.R() * 3), by = talk("g", c.B("Parlar amb {G}, al camí.", "Talk to {G}, on the road."), { lbl: "«Ja podeu seguir.»" }); delete d.work; delete d.hours;
      if (V === 0) { d.acc = "«Busquem un bon arbre i una corda.»";
        d.ask[1] = c.B("Empènyer no serveix de res, que ja ho he provat. Si hi hagués prou cordes i algú amb cap… Els arbres sí que aguantarien, no pas com el meu cavall.", "Pushing's no use, I've tried. If I had enough rope and someone with a good head… The trees would hold, unlike my horse.");
        d.steps = [game("g", { g: "haul", who: "squad" }, "Treure el carro del fang amb cordes lligades als arbres (de dia).", { hours: DAY }), game("g", { g: "carry", who: "squad", what: c.pick(["sack", "barrel"]), to: "open", clock: "Es farà fosc d'aquí a {T}", win: "Tot torna a ser al carro.", lose: "S'ha fet massa tard. Tornem-hi." }, "Tornar a carregar el carro (de dia).", { hours: DAY }), by];
        d.rem = "El carro encara és al fang, soldats. I jo també."; d.back = [c.B("Mai no hauria pensat que un arbre sabés estirar! Teniu, i que no us plogui.", "I'd never have thought a tree could pull! Here, and may it stay dry for you.")]; }
      else if (V === 1) { d.t = c.B("La passera trencada", "The broken footbridge"); d.acc = "«La refarem.»";
        d.ask = [c.B("No es pot passar, soldats: la passera del camí de {T} a {T2} és trencada. Algú se n'ha endut les posts per fer foc.", "You can't get through, soldiers: the footbridge on the road from {T} to {T2} is broken. Somebody's taken the planks for firewood."), c.B("Al carro hi porto fusta per vendre. Jo la hi poso, però sol no la puc aguantar i clavar. I si no hi passo avui, perdo el mercat.", "I've got timber to sell on the cart. I'll supply it, but I can't hold it and nail it on my own. And if I don't get across today, I'll miss the market.")];
        d.steps = [game("g", { g: "build", who: "squad", kind: "bridge", gaps: 3 + Math.floor(c.R() * 3) }, "Refer la passera: triar les posts i clavar-les (de dia).", { hours: DAY }), by]; d.rem = "La fusta és aquí mateix, soldats. La passera també, el que en queda."; d.back = [c.B("Ara hi passaria un regiment! Bé, vosaltres ho sabreu millor que jo. Teniu, i gràcies.", "A regiment could cross it now! Well, you'd know better than me. Here, and thank you.")]; d.rum = c.B("Al camí de {T} a {T2} hi ha una passera trencada.", "On the road from {T} to {T2} there's a broken footbridge."); }
      else { d.t = c.B("Porcs a la carretera", "Pigs on the road"); d.acc = "«Que no se n'escapi cap!»";
        d.ask = [c.B("Atureu-los! Portava els porcs al mercat de {T2} i un tret els ha espantat. Ara en tinc un a cada banda del camí.", "Stop them! I was taking the pigs to market in {T2} and a gunshot frightened them. Now they're all over both sides of the road."), c.B("He fet una cleda amb quatre estaques, però no hi volen entrar. I aquell que ha disparat encara deu rondar pel bosc… Ajudeu-me, soldats!", "I've made a pen out of a few stakes, but they won't go in. And whoever fired must still be about in the woods… Help me, soldiers!")];
        d.steps = [game("g", { g: "herd", who: "squad", beast: "pig", beasts: 4 + Math.floor(c.R() * 3) }, "Fer entrar els porcs a la cleda (de dia).", { hours: DAY }), game("wood@" + c.town.id, { g: "fight", who: "squad", uni: "cvb", foes: 5 + Math.floor(c.R() * 2), win: "Volien els porcs, i s'han endut un ensurt." }, c.B("Fer fora els lladres de bestiar, al bosc de prop de {T}.", "Drive the rustlers out of the wood near {T}.")), by]; d.rem = "Els porcs, soldats! Són gent independent."; d.back = [c.B("Tots, i sencers! No havia vist mai uns soldats tornar un porc. Teniu, us ho heu guanyat.", "All of them, and in one piece! I've never seen soldiers give a pig back before. Here, you've earned it.")]; d.rum = c.B("Al camí de {T} a {T2}, un traginer ha perdut els porcs.", "On the road from {T} to {T2}, a carter has lost his pigs."); } },
    road1(d, c) { const V = c.R() < 0.5;
      if (V) d.steps = [game("wood@" + c.t2.id, { g: "fight", who: "squad", uni: "cvb", foes: 5 + Math.floor(c.R() * 3), win: "Els bandolers se'n van corrents. La carta, ni una taca." }, c.B("Netejar de bandolers el bosc de prop de {T2}.", "Clear the brigands from the wood near {T2}."), { say: "Bandolers. Ens han vist passar i esperen la nit: no els donarem el gust. Un escamot, amb mi." }), d.steps[0]];
      else { d.steps = [game("wood@" + c.t2.id, { g: "sneak", who: "squad", n: 3, goal: "count", uni: "cvb", sentries: 2, obj: "Acosteu-vos al cau dels bandolers i compteu-hi cavalls i tendes." }, c.B("Descobrir quants bandolers hi ha al bosc de prop de {T2}, sense que us vegin.", "Find out how many brigands there are in the wood near {T2}, without being seen.")), d.steps[0]]; d.ask[1] = c.B("Vosaltres no teniu por. Porteu-l'hi, i de passada mireu quants són, que a {R} li anirà bé de saber-ho. Us pagarà el port i la notícia.", "You're not afraid. Take it there, and on the way see how many there are: {R} will be glad to know. You'll be paid for the letter and for the news."); } },
    road2(d, c) { const at = d.x.at; delete d.x;
      d.ask[1] = c.B("Porta esclops, d'aquells amples de pagès. Jo no puc deixar les meves coses aquí, que me les robarien. En buscaríeu el rastre?", "He wears clogs, those broad farmer's ones. I can't leave my things here or they'll be stolen. Would you look for his trail?");
      d.steps = [game(at, { g: "track", who: "squad", quarry: "peasant", steps: 4, trap: true, find: { uni: "cvl" }, near: "Algú crida! Té el peu en un parany.", found: "Obrir el parany", win: c.B("El parany s'obre amb un cruixit. En {X}, blanc com la cera, encara té tots els dits del peu.", "The trap opens with a creak. {X}, white as a sheet, still has all his toes.") }, c.B("Seguir les petjades d'esclops d'en {X} {L}.", "Follow {X}'s clog prints {L}."), { hours: [6, 20] }), talk("g", d.steps[1].d, { lbl: "«L'hem trobat.»" })]; }
  };
  function gen(tpl, def, c) { const f = tpl && T[tpl]; if (!f) return; f(def, c); def.v = 2; }

  window.ERRANDS = { edit, gen };
})();
