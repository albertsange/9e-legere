/* Gaiter pattern generator for the guetres page (9e pattern tab).
   Mounts into any element with [data-pgen]; builds a full-size PDF in the browser
   (no external library) and downloads it. UI and PDF texts in ca, en, fr, it, de. */
(function () {
  'use strict';
  var T = {
    title: { en: 'Pattern generator', ca: 'Generador de patrons', fr: 'Générateur de patron', it: 'Generatore di cartamodelli', de: 'Schnittmustergenerator' },
    intro: {
      en: 'Enter your own measurements and download a full-size pattern of the 9e gaiters as a PDF, ready to print.',
      ca: 'Introdueix les teves mesures i descarrega en PDF un patró a mida real de les polaines del 9e, a punt per imprimir.',
      fr: 'Saisissez vos mesures et téléchargez en PDF un patron grandeur nature des guêtres du 9e, prêt à imprimer.',
      it: 'Inserisci le tue misure e scarica in PDF un cartamodello a grandezza naturale delle ghette del 9e, pronto da stampare.',
      de: 'Geben Sie Ihre Maße ein und laden Sie ein Schnittmuster der Gamaschen des 9e in Originalgröße als PDF herunter, bereit zum Drucken.' },
    howto: {
      en: 'Measure over stockings and trousers, with shoes on. All measurements in centimetres.',
      ca: 'Pren les mesures sobre les mitges i el pantaló, amb les sabates posades. Totes les mesures en centímetres.',
      fr: 'Mesurez par-dessus les bas et le pantalon, chaussures aux pieds. Toutes les mesures en centimètres.',
      it: 'Prendi le misure sopra le calze e i pantaloni, con le scarpe ai piedi. Tutte le misure in centimetri.',
      de: 'Messen Sie über Strümpfen und Hose, mit Schuhen. Alle Maße in Zentimetern.' },
    m_h: { en: 'Your measurements', ca: 'Les teves mesures', fr: 'Vos mesures', it: 'Le tue misure', de: 'Ihre Maße' },
    hgt: { en: 'Height from the floor', ca: 'Alçada des de terra', fr: 'Hauteur depuis le sol', it: 'Altezza da terra', de: 'Höhe über dem Boden' },
    circ: { en: 'Circumference', ca: 'Contorn', fr: 'Tour', it: 'Circonferenza', de: 'Umfang' },
    l1: { en: 'Below the knee', ca: 'Sota el genoll', fr: 'Sous le genou', it: 'Sotto il ginocchio', de: 'Unter dem Knie' },
    h1: { en: 'The hollow just below the knee, where garters are tied', ca: 'El buit just sota el genoll, on es lliguen les lligacames', fr: 'Le creux juste sous le genou, où l\u2019on noue les jarretières', it: 'L\u2019incavo appena sotto il ginocchio, dove si legano le giarrettiere', de: 'Die Mulde direkt unter dem Knie, wo die Strumpfbänder gebunden werden' },
    l2: { en: 'Widest point of the calf', ca: 'Punt més ample del bessó', fr: 'Point le plus large du mollet', it: 'Punto più largo del polpaccio', de: 'Breiteste Stelle der Wade' },
    h2: { en: 'Round the fullest part of the calf', ca: 'Contorn per la part més gruixuda del bessó', fr: 'Tour à l\u2019endroit le plus fort du mollet', it: 'Circonferenza nel punto più grosso del polpaccio', de: 'Umfang an der stärksten Stelle der Wade' },
    l3: { en: 'Ankle', ca: 'Turmell', fr: 'Cheville', it: 'Caviglia', de: 'Knöchel' },
    h3: { en: 'Narrowest point above the ankle bone', ca: 'Punt més estret per sobre de l’os del turmell', fr: 'Point le plus étroit au-dessus de la malléole', it: 'Punto più stretto sopra il malleolo', de: 'Schmalste Stelle über dem Knöchel' },
    l4: { en: 'Bottom of the gaiter', ca: 'Part de baix de la polaina', fr: 'Bas de la guêtre', it: 'Bordo inferiore della ghetta', de: 'Unterkante der Gamasche' },
    h4: { en: 'Where the gaiter ends at the side, on the shoe (about 3–4 cm from the floor); circumference round the heel and across the front of the ankle', ca: 'On acaba la polaina al lateral, sobre la sabata (uns 3–4 cm de terra); contorn pel taló i per davant del turmell', fr: 'Où la guêtre s\u2019arrête sur le côté, sur le soulier (environ 3–4 cm du sol)\u00a0; tour par le talon et devant la cheville', it: 'Dove finisce la ghetta sul lato, sopra la scarpa (circa 3–4 cm da terra); circonferenza per il tallone e davanti alla caviglia', de: 'Wo die Gamasche seitlich auf dem Schuh endet (etwa 3–4 cm über dem Boden); Umfang um die Ferse und vorn über den Knöchel' },
    topnote: { en: 'You do not choose the height of the gaiter: its top is placed automatically a quarter of the way from the widest point of the calf to the knee, so that every gaiter of the 9e ends at the same place on the leg.', ca: 'L\u2019alçada de la polaina no l\u2019has de triar: la part de dalt es col·loca automàticament a una quarta part del camí entre el punt més ample del bessó i el genoll, perquè totes les polaines del 9e acabin al mateix lloc de la cama.', fr: 'Vous ne choisissez pas la hauteur de la guêtre\u00a0: le haut est placé automatiquement au quart de la distance entre le point le plus large du mollet et le genou, pour que toutes les guêtres du 9e s\u2019arrêtent au même endroit de la jambe.', it: 'Non scegli l\u2019altezza della ghetta: il bordo superiore viene posto automaticamente a un quarto della distanza tra il punto più largo del polpaccio e il ginocchio, così tutte le ghette del 9e finiscono nello stesso punto della gamba.', de: 'Die Höhe der Gamasche wählen Sie nicht: die Oberkante wird automatisch auf ein Viertel des Weges von der breitesten Wadenstelle zum Knie gesetzt, damit alle Gamaschen des 9e an derselben Stelle des Beins enden.' },
    set_h: { en: 'Construction', ca: 'Confecció', fr: 'Confection', it: 'Confezione', de: 'Ausführung' },
    style: { en: 'Gaiter style', ca: 'Model de polaina', fr: 'Modèle de guêtre', it: 'Modello di ghetta', de: 'Gamaschenform' },
    hun: { en: 'Guêtres à la hongroise', ca: 'Guêtres à la hongroise', fr: 'Guêtres à la hongroise', it: 'Guêtres à la hongroise', de: 'Guêtres à la hongroise' },
    plain: { en: 'Guêtres de toile', ca: 'Guêtres de toile', fr: 'Guêtres de toile', it: 'Guêtres de toile', de: 'Guêtres de toile' },
    sa: { en: 'Include seam allowance (1 cm)', ca: 'Inclou el marge de costura (1 cm)', fr: 'Inclure la valeur de couture (1 cm)', it: 'Includi il margine di cucitura (1 cm)', de: 'Nahtzugabe einschließen (1 cm)' },
    fmt: { en: 'Print format', ca: 'Format d’impressió', fr: 'Format d’impression', it: 'Formato di stampa', de: 'Druckformat' },
    a4: { en: 'A4 sheets (home printer)', ca: 'Fulls A4 (impressora de casa)', fr: 'Feuilles A4 (imprimante domestique)', it: 'Fogli A4 (stampante di casa)', de: 'A4-Blätter (Heimdrucker)' },
    big: { en: 'One large sheet (print shop)', ca: 'Un sol full gran (copisteria)', fr: 'Une grande feuille (reprographie)', it: 'Un unico foglio grande (copisteria)', de: 'Ein großes Blatt (Copyshop)' },
    gen: { en: 'Generate pattern', ca: 'Genera el patró', fr: 'Générer le patron', it: 'Genera il cartamodello', de: 'Schnittmuster erstellen' },
    dl: { en: 'Download PDF', ca: 'Descarrega el PDF', fr: 'Télécharger le PDF', it: 'Scarica il PDF', de: 'PDF herunterladen' },
    prev: { en: 'Preview', ca: 'Previsualització', fr: 'Aperçu', it: 'Anteprima', de: 'Vorschau' },
    prevA4: { en: 'The blue frames are the A4 sheets.', ca: 'Els requadres blaus són els fulls A4.', fr: 'Les cadres bleus sont les feuilles A4.', it: 'I riquadri blu sono i fogli A4.', de: 'Die blauen Rahmen sind die A4-Blätter.' },
    working: { en: 'Generating…', ca: 'Generant…', fr: 'Génération…', it: 'Generazione…', de: 'Wird erstellt…' },
    note: {
      en: 'Print at 100 % (actual size) and check the 5 cm square before cutting. Make a trial in cheap cloth first.',
      ca: 'Imprimeix al 100 % (mida real) i comprova el quadrat de 5 cm abans de tallar. Fes primer una prova amb roba barata.',
      fr: 'Imprimez à 100 % (taille réelle) et vérifiez le carré de 5 cm avant de couper. Faites d’abord un essai dans une toile bon marché.',
      it: 'Stampa al 100 % (dimensione reale) e controlla il quadrato di 5 cm prima di tagliare. Fai prima una prova con una stoffa economica.',
      de: 'Drucken Sie mit 100 % (Originalgröße) und prüfen Sie das 5-cm-Quadrat vor dem Zuschneiden. Nähen Sie zuerst ein Probestück aus billigem Stoff.' },
    pieces: {
      en: 'The pattern contains: A and B, gaiter (outer fabric: estamette or linen canvas); C, spat (outer fabric and lining); D and E, top facings; G and H, closure facings; I and J, bottom linings (linen); F, under-strap (leather).',
      ca: 'El patró conté: A i B, polaina (roba de fora: estamette o lona de lli); C, peça de l\u2019empenya (roba de fora i folre); D i E, folres de dalt; G i H, tires del tancament; I i J, folres de baix (lli); F, sotapeu (cuir).',
      fr: 'Le patron contient\u00a0: A et B, guêtre (tissu extérieur\u00a0: estamette ou toile de lin)\u00a0; C, pointe avant (tissu extérieur et doublure)\u00a0; D et E, parementures du haut\u00a0; G et H, parementures de la fermeture\u00a0; I et J, doublures du bas (lin)\u00a0; F, sous-pied (cuir).',
      it: 'Il cartamodello contiene: A e B, ghetta (tessuto esterno: estamette o tela di lino); C, punta anteriore (tessuto esterno e fodera); D ed E, paramonture superiori; G e H, paramonture della chiusura; I e J, fodere inferiori (lino); F, sottopiede (cuoio).',
      de: 'Das Schnittmuster enthält: A und B, Gamasche (Oberstoff: Estamette oder Leinen); C, Vorderspitze (Oberstoff und Futter); D und E, obere Besätze; G und H, Verschlussbesätze; I und J, untere Futter (Leinen); F, Steg (Leder).' },
    ready_a4: { en: 'Pattern ready: {n} A4 sheets.', ca: 'Patró a punt: {n} fulls A4.', fr: 'Patron prêt\u00a0: {n} feuilles A4.', it: 'Cartamodello pronto: {n} fogli A4.', de: 'Schnittmuster fertig: {n} A4-Blätter.' },
    ready_big: { en: 'Pattern ready: one sheet of {w} × {h} cm.', ca: 'Patró a punt: un full de {w} × {h} cm.', fr: 'Patron prêt\u00a0: une feuille de {w} × {h} cm.', it: 'Cartamodello pronto: un foglio di {w} × {h} cm.', de: 'Schnittmuster fertig: ein Blatt von {w} × {h} cm.' },
    err_fill: { en: 'Fill in every measurement.', ca: 'Omple totes les mesures.', fr: 'Remplissez toutes les mesures.', it: 'Compila tutte le misure.', de: 'Bitte alle Maße ausfüllen.' },
    err_order: { en: 'Heights must increase: bottom, ankle, calf, knee.', ca: 'Les alçades han d\u2019anar creixent: baix, turmell, bessó, genoll.', fr: 'Les hauteurs doivent croître\u00a0: bas, cheville, mollet, genou.', it: 'Le altezze devono crescere: fondo, caviglia, polpaccio, ginocchio.', de: 'Die Höhen müssen zunehmen: unten, Knöchel, Wade, Knie.' },
    err_pack: { en: 'The pieces could not be arranged. Check the measurements.', ca: 'No s’han pogut col·locar les peces. Revisa les mesures.', fr: 'Les pièces n’ont pas pu être disposées. Vérifiez les mesures.', it: 'Non è stato possibile disporre i pezzi. Controlla le misure.', de: 'Die Teile konnten nicht angeordnet werden. Bitte Maße prüfen.' },
    fig: { en: 'Where to measure', ca: 'On cal mesurar', fr: 'Où mesurer', it: 'Dove misurare', de: 'Wo messen' },
    // PDF texts
    pA: { en: 'Front and inner side', ca: 'Davant i costat de dins', fr: 'Devant et côté intérieur', it: 'Davanti e lato interno', de: 'Vorderteil und Innenseite' },
    pB: { en: 'Back and outer side', ca: 'Darrere i costat de fora', fr: 'Arrière et côté extérieur', it: 'Dietro e lato esterno', de: 'Hinterteil und Außenseite' },
    pC: { en: 'Spat', ca: 'Peça de l’empenya', fr: 'Pointe avant', it: 'Punta anteriore', de: 'Vorderspitze' },
    pD: { en: 'Top facing, front', ca: 'Folre de dalt, davant', fr: 'Parementure du haut, devant', it: 'Paramontura superiore, davanti', de: 'Oberer Besatz, vorn' },
    pE: { en: 'Top facing, back', ca: 'Folre de dalt, darrere', fr: 'Parementure du haut, arrière', it: 'Paramontura superiore, dietro', de: 'Oberer Besatz, hinten' },
    pI: { en: 'Bottom lining, front', ca: 'Folre de baix, davant', fr: 'Doublure du bas, devant', it: 'Fodera inferiore, davanti', de: 'Unteres Futter, vorn' },
    pJ: { en: 'Bottom lining, back', ca: 'Folre de baix, darrere', fr: 'Doublure du bas, arrière', it: 'Fodera inferiore, dietro', de: 'Unteres Futter, hinten' },
    pG: { en: 'Buttonhole facing', ca: 'Tira dels traus', fr: 'Parementure des boutonnières', it: 'Paramontura delle asole', de: 'Knopflochbesatz' },
    pH: { en: 'Button facing', ca: 'Tira dels botons', fr: 'Parementure des boutons', it: 'Paramontura dei bottoni', de: 'Knopfbesatz' },
    pFl: { en: 'Under-strap · linen tape ×2 · trim to fit', ca: 'Sotapeu · cinta de lli ×2 · retalla-la a mida', fr: 'Sous-pied · ruban de lin ×2 · recouper à la longueur', it: 'Sottopiede · nastro di lino ×2 · rifilare a misura', de: 'Steg · Leinenband ×2 · auf Länge kürzen' },
    pF: { en: 'Under-strap · leather ×2 · trim to fit', ca: 'Sotapeu · cuir ×2 · retalla-la a mida', fr: 'Sous-pied · cuir ×2 · recouper à la longueur', it: 'Sottopiede · cuoio ×2 · rifilare a misura', de: 'Steg · Leder ×2 · auf Länge kürzen' },
    cCloth: { en: '{o} ×2 (mirrored pair)', ca: '{o} ×2 (parell simètric)', fr: '{o} ×2 (paire symétrique)', it: '{o} ×2 (coppia speculare)', de: '{o} ×2 (spiegelgleiches Paar)' },
    mEst: { en: 'Estamette', ca: 'Estamette', fr: 'Estamette', it: 'Estamette', de: 'Estamette' },
    mToile: { en: 'Linen canvas', ca: 'Lona de lli', fr: 'Toile de lin', it: 'Tela di lino', de: 'Leinenleinwand' },
    mLin: { en: 'Linen (lining)', ca: 'Lli (lining)', fr: 'Lin (doublure)', it: 'Lino (fodera)', de: 'Leinen (Futter)' },
    ver: { en: 'Version {v}', ca: 'Versió {v}', fr: 'Version {v}', it: 'Versione {v}', de: 'Version {v}' },
    verNote: { en: 'Created November 2026 · reviewed by Caporal Toilette on 27 November 2026', ca: 'Creada el novembre de 2026 · revisada per Caporal Toilette el 27 de novembre de 2026', fr: 'Créée en novembre 2026 · revue par le caporal Toilette le 27 novembre 2026', it: 'Creata a novembre 2026 · rivista dal caporale Toilette il 27 novembre 2026', de: 'Erstellt im November 2026 · geprüft von Caporal Toilette am 27. November 2026' },
    cSpat: { en: '{o} ×2, {l} ×2', ca: '{o} ×2, {l} ×2', fr: '{o} ×2, {l} ×2', it: '{o} ×2, {l} ×2', de: '{o} ×2, {l} ×2' },
    cLinen: { en: '{l} ×2 (mirrored)', ca: '{l} ×2 (simètric)', fr: '{l} ×2 (symétrique)', it: '{l} ×2 (speculare)', de: '{l} ×2 (spiegelgleich)' },
    cPip: { en: '{l} ×2 (mirrored), white piping on top', ca: '{l} ×2 (simètric), ribet blanc a dalt', fr: '{l} ×2 (symétrique), passepoil blanc en haut', it: '{l} ×2 (speculare), filetto bianco in alto', de: '{l} ×2 (spiegelgleich), weiße Paspel oben' },
    cLen: { en: '{l} ×2, grain lengthwise', ca: '{l} ×2, fil al llarg', fr: '{l} ×2, droit fil en long', it: '{l} ×2, drittofilo in lunghezza', de: '{l} ×2, Fadenlauf längs' },
    kBtn: { en: 'button line', ca: 'línia de botons', fr: 'ligne des boutons', it: 'linea dei bottoni', de: 'Knopflinie' },
    k11: { en: '11th buttonhole: fastens to the trousers', ca: '11è trau: es corda al pantaló', fr: '11e boutonnière : s’attache au pantalon', it: '11a asola: si abbottona ai pantaloni', de: '11. Knopfloch: wird an der Hose befestigt' },
    kTas: { en: 'tassel', ca: 'borla', fr: 'gland', it: 'nappina', de: 'Quaste' },
    kStrIn: { en: 'strap (inside)', ca: 'sotapeu (per dins)', fr: 'sous-pied (dedans)', it: 'sottopiede (interno)', de: 'Steg (innen)' },
    kStrB: { en: 'strap button', ca: 'botó de la sotapeu', fr: 'bouton du sous-pied', it: 'bottone del sottopiede', de: 'Stegknopf' },
    kToA: { en: 'this edge to A', ca: 'aquesta vora a A', fr: 'ce bord sur A', it: 'questo bordo su A', de: 'diese Kante an A' },
    kToB: { en: 'this edge to B', ca: 'aquesta vora a B', fr: 'ce bord sur B', it: 'questo bordo su B', de: 'diese Kante an B' },
    kGrain: { en: 'grain', ca: 'fil', fr: 'droit fil', it: 'drittofilo', de: 'Fadenlauf' },
    iHun: { en: 'Hungarian gaiters', ca: 'Polaines hongareses', fr: 'Guêtres à la hongroise', it: 'Ghette all’ungherese', de: 'Ungarische Gamaschen' },
    iPlain: { en: 'Plain gaiters', ca: 'Polaines normals', fr: 'Guêtres simples', it: 'Ghette semplici', de: 'Einfache Gamaschen' },
    i1: { en: 'Print at 100 % (actual size): the square must measure exactly 5 cm.', ca: 'Imprimeix al 100 % (mida real): el quadrat ha de fer exactament 5 cm.', fr: 'Imprimer à 100 % (taille réelle) : le carré doit mesurer exactement 5 cm.', it: 'Stampa al 100 % (dimensione reale): il quadrato deve misurare esattamente 5 cm.', de: 'Mit 100 % (Originalgröße) drucken: das Quadrat muss genau 5 cm messen.' },
    i2: { en: 'Solid line: cutting line, 1 cm seam allowance included. Dashed line: stitching line.', ca: 'Línia contínua: línia de tall, marge de costura d’1 cm inclòs. Línia discontínua: línia de costura.', fr: 'Trait plein : ligne de coupe, valeur de couture de 1 cm comprise. Tirets : ligne de couture.', it: 'Linea continua: linea di taglio, margine di cucitura di 1 cm incluso. Tratteggio: linea di cucitura.', de: 'Durchgezogene Linie: Schnittlinie, 1 cm Nahtzugabe enthalten. Gestrichelt: Nählinie.' },
    i2n: { en: 'No seam allowance: the line drawn is the stitching line; add the allowance when cutting.', ca: 'Sense marge de costura: la línia és la de costura; afegeix el marge en tallar.', fr: 'Sans valeur de couture : le trait est la ligne de couture ; ajouter la valeur en coupant.', it: 'Senza margine di cucitura: la linea è quella di cucitura; aggiungi il margine al taglio.', de: 'Ohne Nahtzugabe: die Linie ist die Nählinie; Zugabe beim Zuschneiden hinzufügen.' },
    i3: { en: 'Cut cloth and linen folded double: each piece gives a pair, left and right leg.', ca: 'Talla el drap i el lli doblegats: cada peça dona un parell, cama esquerra i dreta.', fr: 'Couper drap et toile pliés en double : chaque pièce donne une paire, jambe gauche et droite.', it: 'Taglia panno e lino piegati in doppio: ogni pezzo dà una coppia, gamba sinistra e destra.', de: 'Tuch und Leinen doppelt gelegt zuschneiden: jedes Teil ergibt ein Paar, linkes und rechtes Bein.' },
    iSheets: { en: 'Sheets: {n} (dotted = not printed)', ca: 'Fulls: {n} (puntejat = no s’imprimeix)', fr: 'Feuilles : {n} (pointillé = non imprimée)', it: 'Fogli: {n} (tratteggio = non stampato)', de: 'Blätter: {n} (gepunktet = nicht gedruckt)' },
    lTest: { en: 'Test square', ca: 'Quadrat de prova', fr: 'Carré de contrôle', it: 'Quadrato di prova', de: 'Prüfquadrat' },
    fFor: { en: 'Pattern made for', ca: 'Patró fet per a', fr: 'Patron établi pour', it: 'Cartamodello fatto per', de: 'Schnittmuster für' },
    fMeas: { en: 'Measurements: height / circumference', ca: 'Mesures: alçada / contorn', fr: 'Mesures\u00a0: hauteur / tour', it: 'Misure: altezza / circonferenza', de: 'Maße: Höhe / Umfang' },
    kneeS: { en: 'Knee', ca: 'Genoll', fr: 'Genou', it: 'Ginocchio', de: 'Knie' },
    calfS: { en: 'Calf', ca: 'Bessó', fr: 'Mollet', it: 'Polpaccio', de: 'Wade' },
    ankS: { en: 'Ankle', ca: 'Turmell', fr: 'Cheville', it: 'Caviglia', de: 'Knöchel' },
    botS: { en: 'Bottom', ca: 'Baix', fr: 'Bas', it: 'Fondo', de: 'Unten' },
    fHeight: { en: 'Height of the gaiter', ca: 'Alçada de la polaina', fr: 'Hauteur de la guêtre', it: 'Altezza della ghetta', de: 'Höhe der Gamasche' },
    fSide: { en: 'at the side', ca: 'al lateral', fr: 'sur le côté', it: 'sul lato', de: 'seitlich' },
    fSa: { en: 'Seam allowance', ca: 'Marge de costura', fr: 'Valeur de couture', it: 'Margine di cucitura', de: 'Nahtzugabe' },
    saYes: { en: '1 cm, included', ca: '1 cm, inclòs', fr: '1 cm, comprise', it: '1 cm, incluso', de: '1 cm, enthalten' },
    saNo: { en: 'not included', ca: 'no inclòs', fr: 'non comprise', it: 'non incluso', de: 'nicht enthalten' },
    fDate: { en: 'Date', ca: 'Data', fr: 'Date', it: 'Data', de: 'Datum' },
    fSheets: { en: 'A4 sheets: {n}', ca: 'Fulls A4: {n}', fr: 'Feuilles A4\u00a0: {n}', it: 'Fogli A4: {n}', de: 'A4-Blätter: {n}' },
    fSheet: { en: 'Format', ca: 'Format', fr: 'Format', it: 'Formato', de: 'Format' },
    fOneSheet: { en: 'One large sheet', ca: 'Un sol full gran', fr: 'Une grande feuille', it: 'Un foglio grande', de: 'Ein großes Blatt' },
    lCut: { en: 'Cutting line', ca: 'Línia de tall', fr: 'Ligne de coupe', it: 'Linea di taglio', de: 'Schnittlinie' },
    lSew: { en: 'Stitching line', ca: 'Línia de costura', fr: 'Ligne de couture', it: 'Linea di cucitura', de: 'Nählinie' },
    lGrain: { en: 'Grain of the cloth', ca: 'Fil de la roba', fr: 'Droit fil', it: 'Drittofilo', de: 'Fadenlauf' },
    lNotch: { en: 'Notch: match the pieces', ca: 'Aplom: fes coincidir les peces', fr: 'Cran\u00a0: faire coïncider les pièces', it: 'Tacca: far coincidere i pezzi', de: 'Passzeichen: Teile anlegen' },
    whoL: { en: 'Pattern made for', ca: 'Patró fet per a', fr: 'Patron établi pour', it: 'Cartamodello fatto per', de: 'Schnittmuster für' },
    iTile: { en: 'row {r} of {R} · column {c} of {C}', ca: 'fila {r} de {R} · columna {c} de {C}', fr: 'rangée {r} sur {R} · colonne {c} sur {C}', it: 'riga {r} di {R} · colonna {c} di {C}', de: 'Reihe {r} von {R} · Spalte {c} von {C}' }
  };
  var LG = 'en';
  function tr(k, v) { var d = T[k] || {}, s = d[LG] || d.en || k; if (v) Object.keys(v).forEach(function (x) { s = s.split('{' + x + '}').join(v[x]); }); return s; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---------- geometry ---------- */
  function pchip(xs, ys) {
    var n = xs.length, h = [], d = [], m = new Array(n), i;
    for (i = 0; i < n - 1; i++) { h[i] = xs[i + 1] - xs[i]; d[i] = (ys[i + 1] - ys[i]) / h[i]; }
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 3 * (h[i - 1] + h[i]) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i]);
    return function (x) {
      if (x <= xs[0]) return ys[0];
      if (x >= xs[n - 1]) return ys[n - 1] + Math.min(0, d[n - 2]) * 0.5 * (x - xs[n - 1]);
      var k = 0; while (x > xs[k + 1]) k++;
      var t = (x - xs[k]) / h[k], t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * ys[k] + (t3 - 2 * t2 + t) * h[k] * m[k] + (-2 * t3 + 3 * t2) * ys[k + 1] + (t3 - t2) * h[k] * m[k + 1];
    };
  }
  var IDS = ['hGar', 'cGar', 'hCalf', 'cCalf', 'hAnk', 'cAnk', 'hBot', 'cBot'];
  var TOPF = 0.25, DEF = { hGar: 46, cGar: 36, hCalf: 34, cCalf: 39, hAnk: 12, cAnk: 24, hBot: 4, cBot: 33 };

  function build(m) {
    if (IDS.some(function (k) { return !isFinite(m[k]) || m[k] <= 0; })) return { warn: tr('err_fill') };
    if (!(m.hBot < m.hAnk && m.hAnk < m.hCalf && m.hCalf < m.hGar)) return { warn: tr('err_order') };
    // the leg profile goes up to the knee; the top of the gaiter ("à la moitié du mollet") is placed
    // a quarter of the way from the widest point of the calf to the hollow below the knee
    var C0 = pchip([m.hBot, m.hAnk, m.hCalf, m.hGar], [m.cBot, m.cAnk, m.cCalf, m.cGar]), hCf = m.hCalf;
    m.hTop = m.hCalf + TOPF * (m.hGar - m.hCalf);
    // no ease: gaiters are worn tight against the leg (the unit's current model)
    var ez = function () { return 0; };
    var C = function (h) { return C0(h) + ez(h); }, hMid = (m.hAnk + hCf) / 2;
    // below the ankle the body flares only a little; the rest of the bottom circumference
    // is taken by the instep slit and the spat that fills it
    var CB = function (h) { return h >= m.hAnk ? C(h) : C(m.hAnk) + (C(h) - C(m.hAnk)) * 0.3; };
    // the body keeps its full width: only a slit (a 1 cm wedge) is cut at the front. When worn the slit
    // spreads over the instep and the spat fills the opening, adding the extra circumference E at the bottom
    var E = Math.max(0, C(m.hBot) - CB(m.hBot)), vW = 10, vLen = Math.max(60, Math.min(m.hAnk - m.hBot + 20, 110));
    vLen = Math.max(vLen, (E + vW) / (2 * 0.95));
    var SB = 0.75, Cref = Infinity, h;
    for (h = m.hBot; h <= m.hTop + m.rise; h += 2) Cref = Math.min(Cref, CB(h));
    var WL = function (h) { return SB * Cref + (CB(h) - Cref) / 2; }, WS = function (h) { return (1 - SB) * Cref + (CB(h) - Cref) / 2; };
    var XL = function (s, h) { return s / SB * WL(h); }, XS = function (s, h) { return (1 - s) / (1 - SB) * WS(h); };
    var Tp = function (s, noNotch) {
      var phi = s - 0.25, c = Math.cos(2 * Math.PI * phi), t = m.hTop + (c > 0 ? m.rise * c : m.drop * c), dx = Math.abs(phi) * C(m.hTop);
      // rounded heart: a smooth dip (cos²) instead of a V, so the lobes and the bottom of the notch are round
      if (m.nw && dx < m.nw / 2 && !noNotch) t -= m.nd * Math.pow(Math.cos(Math.PI / 2 * dx / (m.nw / 2)), 2);
      return t;
    };
    var MAT = { o: tr(m.hun ? 'mEst' : 'mToile'), l: tr('mLin') }, lc = function (x) { return x.charAt(0).toLowerCase() + x.slice(1); };
    var N = 100, pcs = [], yTop = Tp(0), hLin = Math.max(m.hAnk, m.hBot + vLen) + 20, xf = Math.max(XL(0.25, m.hBot), vW / 2 + 15);
    var nH = m.nBtn + 1, by = function (i) { return m.hBot + 15 + (yTop - 15 - (m.hBot + 15)) * i / (nH - 1); }, bh = m.btnD + 3, i, P, mk, s, t, hB;
    // A — front and inner side (buttonholes)
    P = [[-m.lap, m.hBot], [xf - vW / 2, m.hBot], [xf, m.hBot + vLen], [xf + vW / 2, m.hBot]]; hB = Tp(SB);
    for (i = 0; i <= N; i++) { h = m.hBot + (hB - m.hBot) * i / N; P.push([WL(h), h]); }
    for (i = N; i >= 0; i--) { s = SB * i / N; t = Tp(s); P.push([XL(s, t), t]); }
    P.push([-m.lap, yTop]);
    mk = [{ t: 'cl', a: [0, m.hBot], b: [0, yTop] }];
    for (i = 0; i < nH; i++) mk.push({ t: 'bh', a: [-2.5, by(i)], b: [bh - 2.5, by(i)] });
    mk.push({ t: 'txt', p: [bh + 3, by(nH - 1) - 1], s: tr('k11'), z: 3 });
    if (m.hun) { var xt = XL(0.25, m.hTop); mk.push({ t: 'dot', p: [xt, Tp(0.25) - 6] }, { t: 'txt', p: [xt + 4, Tp(0.25) - 7], s: tr('kTas'), z: 3 }); }
    var xi = XL(0.5, m.hBot);
    mk.push({ t: 'dot', p: [xi, m.hBot + 8] }, { t: 'txt', p: [xi + 3, m.hBot + 12], s: tr('kStrIn'), z: 3 }, { t: 'notch', p: [xf, m.hBot + vLen] });
    pcs.push({ name: 'A · ' + tr('pA'), cut: tr('cCloth', MAT), P: P, mk: mk, grain: [0.78 * WL(hMid), hMid - 50, hMid + 50], lab: [30, hMid + 20] });
    // B — back and outer side (buttons)
    P = [[-m.ul, m.hBot], [WS(m.hBot), m.hBot]];
    for (i = 0; i <= N; i++) { h = m.hBot + (hB - m.hBot) * i / N; P.push([WS(h), h]); }
    for (i = 0; i <= N; i++) { s = SB + (1 - SB) * i / N; t = Tp(s); P.push([XS(s, t), t]); }
    P.push([-m.ul, yTop]);
    mk = [{ t: 'cl', a: [0, m.hBot], b: [0, yTop] }];
    for (i = 0; i < nH - 1; i++) mk.push({ t: 'btn', p: [0, by(i)], r: m.btnD / 2 });
    var sx = 0.5 * WS(m.hBot);
    mk.push({ t: 'btn', p: [sx, m.hBot + 14], r: m.btnD / 2 }, { t: 'txt', p: [sx + 9, m.hBot + 13], s: tr('kStrB'), z: 3 });
    pcs.push({ name: 'B · ' + tr('pB'), cut: tr('cCloth', MAT), P: P, mk: mk, grain: [0.78 * WS(hMid), hMid - 50, hMid + 50], lab: [11, hMid + 20] });
    // C — spat
    var Lv = Math.hypot(vLen, vW / 2), R = Lv + m.spDrop, half = Math.max(0.3, Math.asin(Math.min(0.95, (E + vW) / (2 * Lv))));
    P = [[0, 0]];
    for (i = 0; i <= 40; i++) { var a = -half + 2 * half * i / 40; P.push([R * Math.sin(a), -R * Math.cos(a)]); }
    mk = [-half, half].map(function (a) { return { t: 'notch', p: [Lv * Math.sin(a), -Lv * Math.cos(a)] }; });
    pcs.push({ name: 'C · ' + tr('pC'), cut: tr('cSpat', { o: MAT.o, l: lc(MAT.l) }), P: P, mk: mk, lab: [0, -0.55 * R], mid: true });
    // D, E — top facings
    var fac = function (s0, s1, X) {
      var Q = [], j, ss;
      for (j = 0; j <= N; j++) { ss = s0 + (s1 - s0) * j / N; Q.push([X(ss, Tp(ss)), Tp(ss)]); }
      for (j = N; j >= 0; j--) { ss = s0 + (s1 - s0) * j / N; Q.push([X(ss, Tp(ss, true) - m.facD), Tp(ss, true) - m.facD]); } // lower edge: no point
      return Q;
    };
    t = Tp(0.55) - m.facD / 2;
    pcs.push({ name: 'D · ' + tr('pD'), cut: tr(m.hun ? 'cPip' : 'cLinen', MAT), P: fac(0, SB, XL), mk: [], lab: [XL(0.55, t), t + 1], mid: true });
    t = Tp(0.875) - m.facD / 2;
    pcs.push({ name: 'E · ' + tr('pE'), cut: tr('cLinen', MAT), P: fac(SB, 1, XS), mk: [], lab: [XS(0.875, t), t + 1], mid: true });
    // I, J — bottom linings
    var xs = Math.min(-m.lap + m.fh - 10, xf - vW / 2 - 10);
    P = [[xs, m.hBot], [xf - vW / 2, m.hBot], [xf, m.hBot + vLen], [xf + vW / 2, m.hBot]];
    for (i = 0; i <= 40; i++) { h = m.hBot + (hLin - m.hBot) * i / 40; P.push([WL(h), h]); }
    P.push([xs, hLin]);
    pcs.push({ name: 'I · ' + tr('pI'), cut: tr('cLinen', MAT), P: P, mk: [{ t: 'notch', p: [xf, m.hBot + vLen] }], lab: [(xf + vW + WL(hLin)) / 2, hLin - 22], mid: true });
    xs = -m.ul + m.fu - 10;
    P = [[xs, m.hBot], [WS(m.hBot), m.hBot]];
    for (i = 0; i <= 40; i++) { h = m.hBot + (hLin - m.hBot) * i / 40; P.push([WS(h), h]); }
    P.push([xs, hLin]);
    pcs.push({ name: 'J · ' + tr('pJ'), cut: tr('cLinen', MAT), P: P, mk: [], lab: [(xs + WS(hLin)) / 2, hLin - 22], mid: true, small: true });
    // G, H — closure facings
    var H = yTop - m.hBot;
    mk = []; for (i = 0; i < nH; i++) mk.push({ t: 'bh', a: [m.lap - 2.5, by(i) - m.hBot], b: [m.lap - 2.5 + bh, by(i) - m.hBot] });
    mk.push({ t: 'vtxt', p: [5, H * 0.12], s: tr('kToA'), z: 3 });
    pcs.push({ name: 'G · ' + tr('pG'), cut: tr('cLen', MAT), P: [[0, 0], [m.fh, 0], [m.fh, H], [0, H]], mk: mk, vlab: [m.fh - 9, m.fh - 4], lab: [0, H / 2] });
    mk = []; for (i = 0; i < nH - 1; i++) mk.push({ t: 'btn', p: [m.ul, by(i) - m.hBot], r: m.btnD / 2 });
    mk.push({ t: 'vtxt', p: [5, H * 0.12], s: tr('kToB'), z: 3 });
    pcs.push({ name: 'H · ' + tr('pH'), cut: tr('cLen', MAT), P: [[0, 0], [m.fu, 0], [m.fu, H], [0, H]], mk: mk, vlab: [m.fu - 7, m.fu - 2.5], lab: [0, H / 2] });
    // F — strap
    var L = 2 * m.hBot + 150, w = m.strapW;
    pcs.push({ name: 'F · ' + tr(m.hun ? 'pF' : 'pFl'), cut: '', P: [[0, 0], [L, 0], [L, w], [0, w]], noSA: true, tiny: true, mk: [{ t: 'bh', a: [L - 8, w / 2], b: [L - 8 - bh, w / 2] }], lab: [6, w / 2 - 1.1] });
    return { pcs: pcs };
  }

  /* ---------- drawing: one description, drawn both to the PDF and to the on-screen SVG ---------- */
  function f2(v) { return (Math.round(v * 100) / 100).toString(); }
  var NAVY = [0.12, 0.23, 0.47], BLACK = [0, 0, 0], WHITE = [1, 1, 1], GREY = [0.5, 0.5, 0.5], LGREY = [0.72, 0.72, 0.72];
  var FONTS = { body: 'F1', lab: 'F2', fell: 'F3', labm: 'F4' }, FKEY = { F1: 'Body', F2: 'Lab', F3: 'Fell', F4: 'LabM' };
  var SVGF = { body: "Alegreya, Georgia, serif", lab: "'Alegreya Sans SC', 'Gill Sans', sans-serif", fell: "'IM Fell French Canon SC', Georgia, serif", labm: "'Alegreya Sans SC', 'Gill Sans', sans-serif" };
  var SVGW = { body: 400, lab: 700, fell: 400, labm: 500 }, APPROX = { body: 0.48, lab: 0.52, fell: 0.52, labm: 0.5 };
  var WIN = { 0x20AC: 128, 0x201A: 130, 0x192: 131, 0x201E: 132, 0x2026: 133, 0x2020: 134, 0x2021: 135, 0x2C6: 136, 0x2030: 137, 0x160: 138, 0x2039: 139, 0x152: 140, 0x17D: 142, 0x2018: 145, 0x2019: 146, 0x201C: 147, 0x201D: 148, 0x2022: 149, 0x2013: 150, 0x2014: 151, 0x2DC: 152, 0x2122: 153, 0x161: 154, 0x203A: 155, 0x153: 156, 0x17E: 158, 0x178: 159 };
  function assets() { return (typeof window !== 'undefined' && window.GaiterAssets) || null; }
  function winCodes(s) { var out = []; s = String(s); for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); if (c === 0xa0) c = 32; else if (c > 255) c = WIN[c] || 63; else if (c >= 128 && c < 160) c = 63; out.push(c); } return out; }
  function tw(font, size, s) {
    var A = assets(), f = A && A[FKEY[FONTS[font]]];
    if (!f) return String(s).length * size * APPROX[font];
    var w = 0; winCodes(s).forEach(function (c) { w += c >= 32 ? (f.w[c - 32] || 500) : 500; });
    return w / 1000 * size;
  }
  function hex(c) { return '#' + c.map(function (v) { return ('0' + Math.round(v * 255).toString(16)).slice(-2); }).join(''); }

  function PdfPen() { this.o = ''; }
  PdfPen.prototype = {
    seg: function (pts, close) { return pts.map(function (p, i) { return f2(p[0]) + ' ' + f2(p[1]) + (i ? ' l' : ' m'); }).join(' ') + (close ? ' h' : ''); },
    path: function (pts, close, st) {
      var o = 'q ' + (st.square ? '0 j 0 J ' : '1 j 1 J ') + (st.dash ? '[' + st.dash.join(' ') + '] 0 d ' : '');
      if (st.stroke) o += st.stroke.join(' ') + ' RG ' + f2(st.lw || 0.3) + ' w ';
      if (st.fill) o += st.fill.join(' ') + ' rg ';
      this.o += o + this.seg(pts, close) + (st.fill && st.stroke ? ' B' : st.fill ? ' f' : ' S') + ' Q ';
    },
    circle: function (cx, cy, r, st) { var p = []; for (var i = 0; i < 36; i++) { var a = i / 36 * 2 * Math.PI; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } this.path(p, true, st); },
    text: function (x, y, size, s, o) {
      o = o || {}; var font = o.font || 'body', th = (o.rot || 0) * Math.PI / 180, c = Math.cos(th), sn = Math.sin(th), w = tw(font, size, s);
      var dx = o.anchor === 'mid' ? -w / 2 : o.anchor === 'end' ? -w : 0; x += dx * c; y += dx * sn;
      var str = winCodes(s).map(function (k) { return k === 40 || k === 41 || k === 92 ? '\\' + String.fromCharCode(k) : String.fromCharCode(k); }).join('');
      this.o += (o.color || BLACK).join(' ') + ' rg BT /' + FONTS[font] + ' 1 Tf ' + f2(size * c) + ' ' + f2(size * sn) + ' ' + f2(size * sn) + ' ' + f2(-size * c) + ' ' + f2(x) + ' ' + f2(y) + ' Tm (' + str + ') Tj ET ';
    },
    image: function (key, x, y, w, h) { this.o += 'q ' + f2(w) + ' 0 0 ' + f2(-h) + ' ' + f2(x) + ' ' + f2(y + h) + ' cm /' + (key === 'depot' ? 'Im2' : 'Im1') + ' Do Q '; },
    group: function (mat, e, f, fn) { this.o += 'q ' + mat.join(' ') + ' ' + f2(e) + ' ' + f2(f) + ' cm '; fn(this); this.o += 'Q\n'; }
  };
  function SvgPen() { this.o = ''; }
  SvgPen.prototype = {
    path: function (pts, close, st) {
      this.o += '<path d="M' + pts.map(function (p) { return f2(p[0]) + ',' + f2(p[1]); }).join('L') + (close ? 'Z' : '') + '" fill="' + (st.fill ? hex(st.fill) : 'none') + '"' +
        (st.stroke ? ' stroke="' + hex(st.stroke) + '" stroke-width="' + f2(st.lw || 0.3) + '"' + (st.square ? '' : ' stroke-linejoin="round" stroke-linecap="round"') + (st.dash ? ' stroke-dasharray="' + st.dash.join(' ') + '"' : '') : '') + '/>';
    },
    circle: function (cx, cy, r, st) {
      this.o += '<circle cx="' + f2(cx) + '" cy="' + f2(cy) + '" r="' + f2(r) + '" fill="' + (st.fill ? hex(st.fill) : 'none') + '"' + (st.stroke ? ' stroke="' + hex(st.stroke) + '" stroke-width="' + f2(st.lw || 0.3) + '"' : '') + '/>';
    },
    text: function (x, y, size, s, o) {
      o = o || {}; var font = o.font || 'body', th = (o.rot || 0) * Math.PI / 180, w = tw(font, size, s);
      var dx = o.anchor === 'mid' ? -w / 2 : o.anchor === 'end' ? -w : 0; x += dx * Math.cos(th); y += dx * Math.sin(th);
      this.o += '<text x="' + f2(x) + '" y="' + f2(y) + '" font-size="' + f2(size) + '" font-family="' + esc(SVGF[font]) + '" font-weight="' + SVGW[font] + '" fill="' + hex(o.color || BLACK) + '"' +
        (o.rot ? ' transform="rotate(' + o.rot + ' ' + f2(x) + ' ' + f2(y) + ')"' : '') + '>' + esc(s) + '</text>';
    },
    image: function (key, x, y, w, h) { var A = assets(), src = A && (key === 'depot' ? A.depotPng : A.logoPng); if (src) this.o += '<image href="' + src + '" x="' + f2(x) + '" y="' + f2(y) + '" width="' + f2(w) + '" height="' + f2(h) + '" preserveAspectRatio="xMidYMid meet"/>'; },
    group: function (mat, e, f, fn) { this.o += '<g transform="matrix(' + mat.join(' ') + ' ' + f2(e) + ' ' + f2(f) + ')">'; fn(this); this.o += '</g>'; }
  };

  function normalise(pc) {
    var mx = Infinity, my = Infinity;
    pc.P.forEach(function (p) { mx = Math.min(mx, p[0]); my = Math.min(my, -p[1]); });
    var Nf = function (p) { return [p[0] - mx, -p[1] - my]; };
    return { pts: pc.P.map(Nf), Nf: Nf };
  }
  function pieceDraw(d, pc, sa) {
    var nn = normalise(pc), Nf = nn.Nf, P = nn.pts;
    if (!pc.noSA && sa > 0) {
      d.path(P, true, { stroke: BLACK, lw: 2 * sa + 0.35 });
      d.path(P, true, { stroke: WHITE, lw: 2 * sa - 0.35 });
      d.path(P, true, { fill: WHITE });
      d.path(P, true, { stroke: GREY, lw: 0.3, dash: [2.5, 1.5] });
    } else { d.path(P, true, { fill: WHITE }); d.path(P, true, { stroke: BLACK, lw: 0.4 }); }
    pc.mk.forEach(function (k) {
      var a, b, c;
      if (k.t === 'cl') { a = Nf(k.a); b = Nf(k.b); d.path([a, b], false, { stroke: LGREY, lw: 0.3, dash: [0.6, 1.4] }); d.text(a[0] + 1.3, a[1] - 4, 2.6, tr('kBtn'), { rot: -90, font: 'labm', color: GREY }); }
      if (k.t === 'bh') { a = Nf(k.a); b = Nf(k.b); d.path([a, b], false, { stroke: BLACK, lw: 0.6 }); d.path([[a[0], a[1] - 1.5], [a[0], a[1] + 1.5]], false, { stroke: BLACK, lw: 0.4 }); d.path([[b[0], b[1] - 1.5], [b[0], b[1] + 1.5]], false, { stroke: BLACK, lw: 0.4 }); }
      if (k.t === 'btn') { c = Nf(k.p); d.circle(c[0], c[1], k.r, { stroke: BLACK, lw: 0.35 }); d.path([[c[0] - 1.5, c[1]], [c[0] + 1.5, c[1]]], false, { stroke: BLACK, lw: 0.3 }); d.path([[c[0], c[1] - 1.5], [c[0], c[1] + 1.5]], false, { stroke: BLACK, lw: 0.3 }); }
      if (k.t === 'dot') { c = Nf(k.p); d.circle(c[0], c[1], 1.2, { fill: BLACK }); }
      if (k.t === 'notch') { c = Nf(k.p); d.path([[c[0] - 2, c[1]], [c[0], c[1] - 2], [c[0] + 2, c[1]], [c[0], c[1] + 2]], true, { fill: BLACK }); }
      if (k.t === 'txt') { c = Nf(k.p); d.text(c[0], c[1], k.z + 0.3, k.s, { font: 'labm' }); }
      if (k.t === 'vtxt') { c = Nf(k.p); d.text(c[0], c[1], k.z + 0.3, k.s, { font: 'labm', rot: -90, anchor: 'end' }); }
    });
    if (pc.grain) {
      var g = pc.grain, ga = Nf([g[0], g[1]]), gb = Nf([g[0], g[2]]);
      d.path([ga, gb], false, { stroke: BLACK, lw: 0.4 });
      d.path([[ga[0], ga[1]], [ga[0] - 1.6, ga[1] - 4.5], [ga[0] + 1.6, ga[1] - 4.5]], true, { fill: BLACK });
      d.path([[gb[0], gb[1]], [gb[0] - 1.6, gb[1] + 4.5], [gb[0] + 1.6, gb[1] + 4.5]], true, { fill: BLACK });
      d.text(ga[0] + 3.6, (ga[1] + gb[1]) / 2, 3, tr('kGrain'), { rot: -90, anchor: 'mid', font: 'labm' });
    }
    var Lb = Nf(pc.lab);
    if (pc.vlab) {
      var n1 = Nf([pc.vlab[0], pc.lab[1]]), n2 = Nf([pc.vlab[1], pc.lab[1]]);
      d.text(n1[0], n1[1], 4.4, pc.name, { font: 'lab', rot: -90, anchor: 'mid', color: NAVY });
      d.text(n2[0], n2[1], 3.2, pc.cut, { rot: -90, anchor: 'mid' });
    } else if (pc.tiny) d.text(Lb[0], Lb[1] + 0.3, 3.4, pc.name, { font: 'lab', color: NAVY });
    else {
      var an = pc.mid ? 'mid' : undefined, zs = pc.small ? 3.8 : 5;
      d.text(Lb[0], Lb[1], zs, pc.name, { font: 'lab', anchor: an, color: NAVY });
      d.text(Lb[0], Lb[1] + zs + 0.8, pc.small ? 3 : 3.5, pc.cut, { anchor: an });
    }
  }

  /* ---------- title block (cartouche), fixed in a corner of the pattern ---------- */
  var CW = 170, CH = 130, VERSION = '3.2';
  function fmtCm(v) { return (Math.round(v) / 10).toLocaleString(LG); }
  function cartouche(d, m, grid, nSheets) {
    var rect = function (x, y, w, h, st) { d.path([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], true, st); };
    rect(0, 0, CW, CH, { fill: WHITE });
    rect(0, 0, CW, CH, { stroke: NAVY, lw: 0.9, square: true });
    rect(2.2, 2.2, CW - 4.4, CH - 4.4, { stroke: NAVY, lw: 0.3, square: true });
    [[2.2, 2.2], [CW - 2.2, 2.2], [2.2, CH - 2.2], [CW - 2.2, CH - 2.2]].forEach(function (p) { d.path([[p[0] - 1.8, p[1]], [p[0], p[1] - 1.8], [p[0] + 1.8, p[1]], [p[0], p[1] + 1.8]], true, { fill: NAVY }); });
    // left panel: emblem, regiment name, test square
    // the regiment is the main mark; the Dépôt de la Catalogne is smaller, below it
    d.image('horn', 11, 5, 36, 36);
    var s1 = 4.4, a = tw('fell', s1, '9'), b = tw('fell', s1 * 0.55, 'me'), c = tw('fell', s1, ' Demie Brigade Légère'), sc1 = Math.min(1, 50 / (a + b + c));
    s1 *= sc1; a *= sc1; b *= sc1; c *= sc1; var x0 = 29 - (a + b + c) / 2;
    d.text(x0, 48.5, s1, '9', { font: 'fell', color: NAVY }); d.text(x0 + a, 46.8, s1 * 0.55, 'me', { font: 'fell', color: NAVY }); d.text(x0 + a + b, 48.5, s1, ' Demie Brigade Légère', { font: 'fell', color: NAVY });
    var DA = (assets() && assets().depotAspect) || 0.93, dw = 11, dtx = tw('fell', 2.9, 'Dépôt de la Catalogne'), dx0 = 29 - (dw + 1.8 + dtx) / 2;
    d.image('depot', dx0, 52.5, dw, dw * DA);
    d.text(dx0 + dw + 1.8, 59.5, 2.9, 'Dépôt de la Catalogne', { font: 'fell', color: NAVY });
    d.path([[58, 7], [58, CH - 7]], false, { stroke: NAVY, lw: 0.3 });
    rect(4, 67, 50, 50, { stroke: BLACK, lw: 0.35, square: true });
    d.text(29, 91, 4.2, '5 × 5 cm', { font: 'fell', anchor: 'mid' });
    d.text(29, 96, 2.8, tr('lTest'), { font: 'labm', anchor: 'mid', color: GREY });
    // right panel: title
    var X = 63, R = CW - 6, W = R - X, title = m.hun ? 'Guêtres à la hongroise' : 'Guêtres de toile', ts = Math.min(9.5, 9.5 * W / tw('fell', 9.5, title));
    d.text(X, 15, ts, title, { font: 'fell', color: NAVY });
    d.text(X, 22.5, 5.2, 'Modèle 1800', { font: 'fell' });
    d.text(R, 22.5, 3.2, 'Fet a Catalunya', { anchor: 'end', color: GREY });
    d.path([[X, 26], [R, 26]], false, { stroke: NAVY, lw: 0.5, square: true });
    var lab = function (x, y, s) { d.text(x, y, 2.7, s, { font: 'labm', color: GREY }); };
    var rule = function (y) { d.path([[X, y], [R, y]], false, { stroke: LGREY, lw: 0.25, square: true }); };
    var Xm = X + W / 2;
    lab(X, 31.5, tr('fFor'));
    var who = m.who || '—', wsz = Math.min(6.5, 6.5 * W / Math.max(1, tw('fell', 6.5, who)));
    d.text(X, 38.5, wsz, who, { font: 'fell' });
    rule(41.5);
    lab(X, 46, tr('fMeas'));
    var ms = tr('kneeS') + ' ' + fmtCm(m.hGar) + ' / ' + fmtCm(m.cGar) + ' · ' + tr('calfS') + ' ' + fmtCm(m.hCalf) + ' / ' + fmtCm(m.cCalf) + ' · ' + tr('ankS') + ' ' + fmtCm(m.hAnk) + ' / ' + fmtCm(m.cAnk) + ' · ' + tr('botS') + ' ' + fmtCm(m.hBot) + ' / ' + fmtCm(m.cBot) + ' cm';
    d.text(X, 51, Math.min(3.4, 3.4 * W / tw('body', 3.4, ms)), ms);
    rule(54);
    lab(X, 58.5, tr('fHeight')); lab(Xm, 58.5, tr('fSa'));
    d.text(X, 63.5, 3.6, fmtCm(m.hTop - m.hBot) + ' cm · ' + tr('fSide')); d.text(Xm, 63.5, 3.6, m.sa ? tr('saYes') : tr('saNo'));
    rule(66.5);
    lab(X, 71, tr('fDate')); d.text(X, 76, 3.6, new Date().toLocaleDateString(LG, { day: 'numeric', month: 'long', year: 'numeric' }));
    if (grid) {
      lab(Xm, 71, tr('fSheets', { n: nSheets }));
      var sc = Math.min((R - Xm) / (grid.c * TW), 9 / (grid.r * TH)), w = TW * sc, h = TH * sc;
      for (var j = 0; j < grid.r; j++) for (var i = 0; i < grid.c; i++) {
        var on = grid.used.has(j * 10 + i), px = Xm + i * w, py = 72.5 + j * h;
        rect(px, py, w, h, on ? { stroke: NAVY, lw: 0.25, fill: [0.86, 0.89, 0.95], square: true } : { stroke: LGREY, lw: 0.2, dash: [0.6, 0.6], square: true });
      }
    } else { lab(Xm, 71, tr('fSheet')); d.text(Xm, 76, 3.6, tr('fOneSheet')); }
    rule(84);
    // legend
    var ly = 90;
    d.path([[X, ly - 1], [X + 9, ly - 1]], false, { stroke: BLACK, lw: 0.5 }); d.text(X + 11, ly, 2.9, tr('lCut'));
    d.path([[Xm, ly - 1], [Xm + 9, ly - 1]], false, { stroke: GREY, lw: 0.35, dash: [2.5, 1.5] }); d.text(Xm + 11, ly, 2.9, tr('lSew'));
    ly = 96;
    d.path([[X, ly - 1], [X + 9, ly - 1]], false, { stroke: BLACK, lw: 0.4 }); d.path([[X + 9, ly - 1], [X + 6, ly - 2.2], [X + 6, ly + 0.2]], true, { fill: BLACK }); d.text(X + 11, ly, 2.9, tr('lGrain'));
    d.path([[Xm + 2.5, ly - 1], [Xm + 4.5, ly - 3], [Xm + 6.5, ly - 1], [Xm + 4.5, ly + 1]], true, { fill: BLACK }); d.text(Xm + 11, ly, 2.9, tr('lNotch'));
    rule(100);
    d.text(X, 105.5, 3.4, tr('ver', { v: VERSION }), { font: 'lab', color: NAVY });
    d.text(X, 110, 2.7, tr('verNote'), { color: GREY });
    rule(113);
    var lines = wrap(tr('i1') + ' ' + tr('i3'), Math.floor(W / (2.8 * 0.47)));
    lines.slice(0, 3).forEach(function (s, i) { d.text(X, 117.5 + i * 3.5, 2.8, s, { color: GREY }); });
  }

  /* ---------- nesting on a 5 mm grid ---------- */
  var RES = 5, ROT = [[1, 0, 0, 1], [0, 1, -1, 0], [-1, 0, 0, -1], [0, -1, 1, 0]];
  function inPoly(Q, x, y) { var c = false; for (var i = 0, j = Q.length - 1; i < Q.length; j = i++) { var a = Q[i], b = Q[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  function d2seg(px, py, a, b) { var vx = b[0] - a[0], vy = b[1] - a[1], l = vx * vx + vy * vy, t = l ? ((px - a[0]) * vx + (py - a[1]) * vy) / l : 0; t = Math.max(0, Math.min(1, t)); var dx = a[0] + t * vx - px, dy = a[1] + t * vy - py; return dx * dx + dy * dy; }
  function raster(pts, q, D) {
    var M = ROT[q], Rp = pts.map(function (p) { return [M[0] * p[0] + M[2] * p[1], M[1] * p[0] + M[3] * p[1]]; });
    var mx = Infinity, my = Infinity, Mx = -Infinity, My = -Infinity;
    Rp.forEach(function (p) { mx = Math.min(mx, p[0]); my = Math.min(my, p[1]); Mx = Math.max(Mx, p[0]); My = Math.max(My, p[1]); });
    var sh = [D - mx, D - my], Q = Rp.map(function (p) { return [p[0] + sh[0], p[1] + sh[1]]; });
    var cw = Math.ceil((Mx - mx + 2 * D) / RES), ch = Math.ceil((My - my + 2 * D) / RES), lim = Math.pow(D + RES * 0.71, 2), spans = [], cells = 0;
    for (var j = 0; j < ch; j++) {
      var lo = -1, hi = -1, cy = (j + 0.5) * RES;
      for (var i = 0; i < cw; i++) {
        var cx = (i + 0.5) * RES, hit = inPoly(Q, cx, cy);
        if (!hit) for (var k = 0, l = Q.length - 1; k < Q.length; l = k++) { if (d2seg(cx, cy, Q[k], Q[l]) <= lim) { hit = true; break; } }
        if (hit) { if (lo < 0) lo = i; hi = i; }
      }
      spans.push(lo < 0 ? null : [lo, hi]); if (lo >= 0) cells += hi - lo + 1;
    }
    return { cw: cw, ch: ch, spans: spans, cells: cells, mat: M, sh: sh };
  }
  // fixed: [item, corner] — the title block is placed first in its corner; the pieces are packed around it
  function pack(items, Wc, Hc, mode, fixed) {
    var pre = [], occ = [], out = [], y, x, j;
    for (j = 0; j < Hc; j++) { pre.push(new Int32Array(Wc + 1)); occ.push(new Uint8Array(Wc)); }
    function fits(r, x, y) { for (var j = 0; j < r.ch; j++) { var s = r.spans[j]; if (!s) continue; var row = pre[y + j]; if (row[x + s[1] + 1] - row[x + s[0]]) return false; } return true; }
    function put(it, x, y, r) {
      for (var j = 0; j < r.ch; j++) {
        var s = r.spans[j]; if (!s) continue;
        var o = occ[y + j], p = pre[y + j];
        for (var i = s[0]; i <= s[1]; i++) o[x + i] = 1;
        for (i = 0; i < Wc; i++) p[i + 1] = p[i] + o[i];
      }
      out.push({ it: it, x: x, y: y, r: r });
    }
    if (fixed) { var fr = fixed[0].rs[0]; if (fr.cw > Wc || fr.ch > Hc) return null; put(fixed[0], Wc - fr.cw, fixed[1] === 'br' ? Hc - fr.ch - 4 : 0, fr); }
    for (var n = 0; n < items.length; n++) {
      var it = items[n], best = null;
      for (var q = 0; q < it.rs.length; q++) {
        var r = it.rs[q], found = null;
        if (r.cw > Wc || r.ch > Hc) continue;
        if (mode === 2) {
          for (x = 0; x <= Wc - r.cw && !found; x++) { if (best && x > best.x) break; for (y = 0; y <= Hc - r.ch; y++) if (fits(r, x, y)) { found = { x: x, y: y, r: r }; break; } }
          if (found && (!best || found.x < best.x || (found.x === best.x && found.y < best.y))) best = found;
          continue;
        }
        for (y = 0; y <= Hc - r.ch && !found; y++) { if (best && !mode && y > best.y) break; for (x = 0; x <= Wc - r.cw; x++) if (fits(r, x, y)) { found = { x: x, y: y, r: r }; break; } }
        if (found) { found.k = mode ? found.y + found.r.ch : found.y; if (!best || found.k < best.k || (found.k === best.k && found.x < best.x)) best = found; }
      }
      if (!best) return null;
      put(it, best.x, best.y, best.r);
    }
    return out;
  }

  var TW = 190, TH = 275;
  function wrap(s, n) { var out = [], line = ''; String(s).split(' ').forEach(function (w) { if ((line + ' ' + w).trim().length > n && line) { out.push(line); line = w; } else line = (line + ' ' + w).trim(); }); if (line) out.push(line); return out; }
  function b64bin(s) { return typeof atob === 'function' ? atob(s) : Buffer.from(s, 'base64').toString('latin1'); }
  function makePDF(pages) {
    var k = 72 / 25.4, objs = [], kids = [], A = assets(), id = 3, fontRefs = [];
    objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
    ['F1', 'F2', 'F3', 'F4'].forEach(function (F, i) {
      var f = A && A[FKEY[F]];
      if (!f) { objs[id] = '<< /Type /Font /Subtype /Type1 /BaseFont /' + (i === 1 ? 'Helvetica-Bold' : 'Helvetica') + ' /Encoding /WinAnsiEncoding >>'; fontRefs.push('/' + F + ' ' + id + ' 0 R'); id++; return; }
      var bin = b64bin(f.b64), ff = id++, fd = id++, fo = id++;
      objs[ff] = '<< /Length ' + bin.length + ' /Length1 ' + bin.length + ' >>\nstream\n' + bin + '\nendstream';
      objs[fd] = '<< /Type /FontDescriptor /FontName /' + f.name + ' /Flags 32 /FontBBox [' + f.bbox.join(' ') + '] /ItalicAngle 0 /Ascent ' + f.asc + ' /Descent ' + f.desc + ' /CapHeight ' + f.cap + ' /StemV 80 /FontFile2 ' + ff + ' 0 R >>';
      objs[fo] = '<< /Type /Font /Subtype /TrueType /BaseFont /' + f.name + ' /FirstChar 32 /LastChar 255 /Widths [' + f.w.join(' ') + '] /FontDescriptor ' + fd + ' 0 R /Encoding /WinAnsiEncoding >>';
      fontRefs.push('/' + F + ' ' + fo + ' 0 R');
    });
    var xo = [];
    [['Im1', 'logo'], ['Im2', 'depot']].forEach(function (k) {
      var im = A && A[k[1]]; if (!im) return;
      var lb = b64bin(im.b64), r = id++;
      objs[r] = '<< /Type /XObject /Subtype /Image /Width ' + im.w + ' /Height ' + im.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode /Length ' + lb.length + ' >>\nstream\n' + lb + '\nendstream';
      xo.push('/' + k[0] + ' ' + r + ' 0 R');
    });
    var res = '<< /Font << ' + fontRefs.join(' ') + ' >>' + (xo.length ? ' /XObject << ' + xo.join(' ') + ' >>' : '') + ' >>';
    pages.forEach(function (p) {
      var pid = id++, cid = id++; kids.push(pid + ' 0 R');
      objs[pid] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + f2(p.w * k) + ' ' + f2(p.h * k) + '] /Resources ' + res + ' /Contents ' + cid + ' 0 R >>';
      objs[cid] = '<< /Length ' + p.c.length + ' >>\nstream\n' + p.c + '\nendstream';
    });
    objs[2] = '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + kids.length + ' >>';
    var s = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n', off = [], i;
    for (i = 1; i < objs.length; i++) { off[i] = s.length; s += i + ' 0 obj\n' + objs[i] + '\nendobj\n'; }
    var x = s.length;
    s += 'xref\n0 ' + objs.length + '\n0000000000 65535 f \n';
    for (i = 1; i < objs.length; i++) s += String(off[i]).padStart(10, '0') + ' 00000 n \n';
    s += 'trailer\n<< /Size ' + objs.length + ' /Root 1 0 R /Info << /Title (9e Leger - gaiter pattern) /Producer (9e-legere.com) >> >>\nstartxref\n' + x + '\n%%EOF';
    var b = new Uint8Array(s.length); for (i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255;
    return b;
  }

  function generate(m) {
    var R = build(m); if (R.warn) return { warn: R.warn };
    var k = 72 / 25.4, gap = 2, items = [];
    R.pcs.forEach(function (pc) { var D = (pc.noSA ? 0 : m.sa) + gap, pts = normalise(pc).pts; items.push({ pc: pc, rs: [0, 1, 2, 3].map(function (q) { return raster(pts, q, D); }) }); });
    var cart = { info: true, rs: [raster([[0, 0], [CW, 0], [CW, CH], [0, CH]], 0, gap)] };
    var dim = function (i) { return Math.max(i.rs[0].cw, i.rs[0].ch); };
    var orders = [items.slice().sort(function (a, b) { return b.rs[0].cells - a.rs[0].cells; }), items.slice().sort(function (a, b) { return dim(b) - dim(a); }),
      items.slice().sort(function (a, b) { return Math.min(b.rs[0].cw, b.rs[0].ch) - Math.min(a.rs[0].cw, a.rs[0].ch); })];
    var area = (items.reduce(function (s, i) { return s + i.rs[0].cells; }, 0) + cart.rs[0].cells) * RES * RES, placed = null, grid = null, pages = [];
    var tc = [TW / RES, TH / RES];
    if (m.fmt === 'a4') {
      var lb = Math.max(1, Math.ceil(area / (TW * TH))), bestN = Infinity, grids = [], c, r;
      var usedOf = function (res) { var u = new Set(); res.forEach(function (p) { p.r.spans.forEach(function (sp, j) { if (!sp) return; var ty = Math.floor((p.y + j) / tc[1]); for (var i = sp[0]; i <= sp[1]; i += 4) u.add(ty * 10 + Math.floor((p.x + i) / tc[0])); u.add(ty * 10 + Math.floor((p.x + sp[1]) / tc[0])); }); }); return u; };
      var consider = function (res, c, r) { if (!res) return; var u = usedOf(res); if (u.size < bestN || (u.size === bestN && c * r < grid.c * grid.r)) { bestN = u.size; placed = res; grid = { c: c, r: r, used: u }; } };
      for (c = 1; c <= 5; c++) for (r = 1; r <= 5; r++) if (c * r >= lb && c * r <= lb + 4) grids.push([c, r]);
      grids.forEach(function (g) { orders.forEach(function (o) { [0, 1, 2].forEach(function (md) { consider(pack(o, g[0] * tc[0], g[1] * tc[1], md, [cart, 'br']), g[0], g[1]); }); }); });
      var seed = 12345, rnd = function () { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }, t0 = Date.now();
      while (bestN > lb && Date.now() - t0 < 1500) grids.forEach(function (g) {
        var o = items.slice().sort(function (p, q) { return q.rs[0].cells * (0.6 + 0.8 * rnd()) - p.rs[0].cells * (0.6 + 0.8 * rnd()); });
        consider(pack(o, g[0] * tc[0], g[1] * tc[1], Math.floor(rnd() * 3), [cart, 'br']), g[0], g[1]);
      });
    } else {
      var bh = Infinity;
      orders.forEach(function (o) { [0, 1, 2].forEach(function (md) { var res = pack(o, 900 / RES, 2500 / RES, md, [cart, 'tr']); if (res) { var h = Math.max.apply(null, res.map(function (p) { return p.y + p.r.ch; })); if (h < bh) { bh = h; placed = res; } } }); });
    }
    if (!placed) return { warn: tr('err_pack') };
    var nSheets = grid ? grid.used.size : 1;
    var drawAll = function (d, box) {
      placed.forEach(function (p) {
        var b = [p.x * RES, p.y * RES, (p.x + p.r.cw) * RES, (p.y + p.r.ch) * RES];
        if (box && !(b[0] < box[2] && b[2] > box[0] && b[1] < box[3] && b[3] > box[1])) return;
        d.group(p.r.mat, p.x * RES + p.r.sh[0], p.y * RES + p.r.sh[1], function (dd) { if (p.it.info) cartouche(dd, m, grid, nSheets); else pieceDraw(dd, p.it.pc, m.sa); });
      });
    };
    var tileMarks = function (d, i, j) {
      var x0 = i * TW, y0 = j * TH;
      d.path([[x0 + 0.25, y0 + 0.25], [x0 + TW - 0.25, y0 + 0.25], [x0 + TW - 0.25, y0 + TH - 0.25], [x0 + 0.25, y0 + TH - 0.25]], true, { stroke: NAVY, lw: 0.4, square: true });
      d.text(x0 + TW - 5, y0 + TH - 6, 9, String.fromCharCode(65 + j) + (i + 1), { font: 'fell', anchor: 'end', color: NAVY });
      d.text(x0 + TW - 5, y0 + TH - 16, 2.8, tr('iTile', { r: j + 1, R: grid.r, c: i + 1, C: grid.c }), { anchor: 'end', color: NAVY, font: 'labm' });
    };
    var LW, LH;
    if (grid) {
      LW = grid.c * TW; LH = grid.r * TH;
      for (var j = 0; j < grid.r; j++) for (var i = 0; i < grid.c; i++) {
        if (!grid.used.has(j * 10 + i)) continue;
        var x0 = i * TW, y0 = j * TH, pen = new PdfPen();
        drawAll(pen, [x0, y0, x0 + TW, y0 + TH]); tileMarks(pen, i, j);
        pages.push({ w: 210, h: 297, c: 'q ' + f2(k) + ' 0 0 ' + f2(-k) + ' ' + f2(k * (10 - x0)) + ' ' + f2(k * (287 + y0)) + ' cm ' + x0 + ' ' + y0 + ' ' + TW + ' ' + TH + ' re W n\n' + pen.o + 'Q' });
      }
    } else {
      LW = Math.max.apply(null, placed.map(function (p) { return (p.x + p.r.cw) * RES; })); LH = Math.max.apply(null, placed.map(function (p) { return (p.y + p.r.ch) * RES; }));
      var pb = new PdfPen(); drawAll(pb, null);
      pages.push({ w: LW + 10, h: LH + 10, c: 'q ' + f2(k) + ' 0 0 ' + f2(-k) + ' ' + f2(5 * k) + ' ' + f2((LH + 5) * k) + ' cm\n' + pb.o + 'Q' });
    }
    // on-screen preview drawn from the same description
    var sv = new SvgPen(); drawAll(sv, null);
    if (grid) for (var jj = 0; jj < grid.r; jj++) for (var ii = 0; ii < grid.c; ii++) if (grid.used.has(jj * 10 + ii)) tileMarks(sv, ii, jj);
    var svg = '<svg class="pgen-svg" viewBox="-4 -4 ' + f2(LW + 8) + ' ' + f2(LH + 8) + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + esc(tr('prev')) + '"><rect x="-4" y="-4" width="' + f2(LW + 8) + '" height="' + f2(LH + 8) + '" fill="#fff"/>' + sv.o + '</svg>';
    return { bytes: makePDF(pages), grid: grid, pages: pages, svg: svg, nSheets: nSheets };
  }

  /* ---------- user interface ---------- */
  function legSvg(style) {
    // side view of the lower leg (toe to the left) with the gaiter; numbered lines match the measurement rows
    var hun = style !== 'plain', lines = [[1, 34], [2, 100], [3, 236], [4, 320]];
    var top = hun ? 'M69 78 L79 75 L85 84 L92 76 C110 79 136 83 158 88' : 'M69 82 C100 83 130 85 158 88';
    var body = top + ' C163 124 152 172 134 214 C125 236 122 258 124 278 C126 296 134 310 143 321 L13 321 C24 305 46 295 64 287 C71 276 72 258 72 236 C72 180 70 130 69 ' + (hun ? 78 : 82) + ' Z';
    var gFill = hun ? '#1b2233' : '#ece4cf', gLine = hun ? '#5a6275' : '#9a8d6c', bFill = hun ? '#d9d2bd' : '#7a6c4e';
    var btns = ''; for (var i = 0; i < 10; i++) { var y = 98 + i * 22.6, x = 99 - i * 0.6; btns += '<circle cx="' + x + '" cy="' + y.toFixed(1) + '" r="2.1" fill="' + bFill + '"/>'; }
    var deco = hun ?
      // white band along the heart-shaped top, and the tassel of Otto's plate hanging from the notch
      '<path d="M69 81 L79 78 L85 87 L92 79 C110 82 136 86 158 91" fill="none" stroke="#fff" stroke-width="5.5" stroke-linejoin="round" stroke-linecap="round"/>' +
      '<path d="M85 88 L85 95" stroke="#b3261e" stroke-width="1.4"/>' +
      '<circle cx="85" cy="97.5" r="3.4" fill="#b3261e"/>' +
      '<path d="M81.6 100 L88.4 100 L91.5 114 C88 116 82 116 78.5 114 Z" fill="#2f6b46"/>' +
      '<path d="M82 103 L80.8 114 M84 103 L83.6 115 M86 103 L86.4 115 M88 103 L89.2 114" stroke="#1d4a2e" stroke-width=".7"/>' +
      '<path d="M81.6 100.6 L88.4 100.6" stroke="#fff" stroke-width="1.2"/>'
      : '<path d="' + top + '" fill="none" stroke="' + gLine + '" stroke-width="1.6"/>';
    return '<svg class="pgen-leg" viewBox="0 0 200 340" role="img" aria-label="' + esc(tr('fig')) + '">' +
      '<path class="pg-skin" d="M68 0 C70 80 72 180 72 250 C72 262 74 272 78 282 L128 300 C122 284 118 270 120 250 C124 220 148 180 155 130 C160 90 156 40 146 0 Z"/>' +
      '<path d="M138 330 L16 330 C9 330 8 321 15 316 C28 307 48 301 66 298 L126 304 C131 310 136 318 138 330 Z" fill="#2a2a2e"/>' +
      '<path d="M12 326 L140 326 L140 331 L12 331 Z" fill="#111"/>' +
      '<path d="M' + body.slice(1) + '" fill="' + gFill + '" stroke="' + gLine + '" stroke-width=".9" stroke-linejoin="round"/>' +
      '<path d="M100 92 L94 320" stroke="' + gLine + '" stroke-width=".6" opacity=".7"/>' + btns + deco +
      '<line class="pg-floor" x1="4" y1="331" x2="196" y2="331"/>' +
      lines.map(function (l) {
        return '<line class="pg-h" x1="12" y1="' + l[1] + '" x2="12" y2="330"/><path class="pg-ar" d="M8.5 ' + (l[1] + 6) + ' L12 ' + l[1] + ' L15.5 ' + (l[1] + 6) + '"/>' +
          '<line class="pg-m" x1="12" y1="' + l[1] + '" x2="172" y2="' + l[1] + '"/>' +
          '<circle class="pg-n" cx="184" cy="' + l[1] + '" r="10"/><text class="pg-nt" x="184" y="' + (l[1] + 4.5) + '" text-anchor="middle">' + l[0] + '</text>';
      }).join('') + '</svg>';
  }
  // fonts and emblem for the PDF (about 300 KB), loaded the first time a pattern is generated
  var SELF = (typeof document !== 'undefined' && document.currentScript && document.currentScript.src) || '';
  function loadAssets(cb) {
    var go = function () { setTimeout(cb, 30); };
    if (assets() || !SELF) return go();
    var sc = document.createElement('script');
    sc.src = SELF.replace(/gaiters\.js(\?.*)?$/, 'gaiters-assets.js$1');
    sc.onload = go; sc.onerror = go;
    document.head.appendChild(sc);
  }
  function mount(el) {
    LG = document.documentElement.lang || 'en';
    var saved = {}, opt = {};
    try { saved = JSON.parse(localStorage.getItem('9e-gaiterM') || '{}'); opt = JSON.parse(localStorage.getItem('9e-gaiterOpt') || '{}'); } catch (e) { /* ignore */ }
    var val = function (k) { var v = saved[k]; return v != null && isFinite(v) ? v : DEF[k]; };
    var num = function (id) { return '<input type="number" inputmode="decimal" step="0.5" min="0" id="pg-' + id + '" value="' + esc(val(id)) + '" aria-label="' + esc(id) + '">'; };
    var row = function (n, l, hlp, a, b) {
      return '<div class="pg-row"><span class="pg-num" aria-hidden="true">' + n + '</span><div class="pg-lab"><strong>' + esc(tr(l)) + '</strong><small>' + esc(tr(hlp)) + '</small></div>' +
        '<label class="pg-in"><span>' + esc(tr('hgt')) + '</span>' + num(a) + '</label>' + (b ? '<label class="pg-in"><span>' + esc(tr('circ')) + '</span>' + num(b) + '</label>' : '<span></span>') + '</div>';
    };
    el.innerHTML = '<h3 class="sum-h pgen-h">' + esc(tr('title')) + '</h3>' +
      '<p class="pgen-intro">' + esc(tr('intro')) + '</p>' +
      '<label class="pg-sel pg-model"><span>' + esc(tr('style')) + '</span><select id="pg-style"><option value="hun">' + esc(tr('hun')) + '</option><option value="plain">' + esc(tr('plain')) + '</option></select></label>' +
      '<div class="pgen-grid"><figure class="pgen-fig"><div id="pg-fig">' + legSvg(opt.style) + '</div><figcaption>' + esc(tr('fig')) + '</figcaption></figure>' +
      '<div class="pgen-form"><p class="pgen-how">' + esc(tr('howto')) + '</p>' +
      '<div class="pg-head"><span></span><span></span><span>' + esc(tr('hgt')) + '</span><span>' + esc(tr('circ')) + '</span></div>' +
      row(1, 'l1', 'h1', 'hGar', 'cGar') + row(2, 'l2', 'h2', 'hCalf', 'cCalf') + row(3, 'l3', 'h3', 'hAnk', 'cAnk') + row(4, 'l4', 'h4', 'hBot', 'cBot') +
      '<p class="pgen-topnote">' + esc(tr('topnote')) + '</p>' +
      '</div></div>' +
      '<div class="pgen-opts"><label class="pg-sel"><span>' + esc(tr('fmt')) + '</span><select id="pg-fmt"><option value="a4">' + esc(tr('a4')) + '</option><option value="big">' + esc(tr('big')) + '</option></select></label>' +
      '<label class="pg-sel"><span>' + esc(tr('whoL')) + '</span><input type="text" id="pg-who" maxlength="60" autocomplete="off"></label>' +
      '<label class="pg-chk"><input type="checkbox" id="pg-sa"> <span>' + esc(tr('sa')) + '</span></label></div>' +
      '<p class="pgen-pieces">' + esc(tr('pieces')) + '</p>' +
      '<div class="pgen-go"><button type="button" class="btn pgen-btn" id="pg-gen">' + esc(tr('gen')) + '</button><p class="pgen-status" id="pg-status" aria-live="polite"></p></div>' +
      '<div class="pgen-prev" id="pg-prev" hidden><div class="pgen-prev-bar"><h4>' + esc(tr('prev')) + '</h4><button type="button" class="btn pgen-btn pgen-dl" id="pg-dl">' + esc(tr('dl')) + '</button></div>' +
      '<p class="pgen-prev-hint" id="pg-hint"></p><div class="pgen-prev-box" id="pg-box"></div></div>' +
      '<p class="pgen-note">' + esc(tr('note')) + '</p>';
    var q = function (id) { return el.querySelector('#pg-' + id); };
    if (opt.style) q('style').value = opt.style;
    if (opt.fmt) q('fmt').value = opt.fmt;
    q('sa').checked = opt.sa !== false;
    q('style').addEventListener('change', function () { q('fig').innerHTML = legSvg(q('style').value); });
    q('who').value = el.getAttribute('data-pgen-name') || opt.who || '';
    var btn = q('gen'), st = q('status'), pv = q('prev'), last = null;
    q('dl').addEventListener('click', function () {
      if (!last) return;
      var url = URL.createObjectURL(new Blob([last.bytes], { type: 'application/pdf' })), a = document.createElement('a');
      a.href = url; a.download = last.name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    });
    // any change to the form makes the preview out of date
    var stale = function (e) { if (pv.hidden || pv.contains(e.target)) return; pv.hidden = true; last = null; st.textContent = ''; };
    el.addEventListener('input', stale); el.addEventListener('change', stale);
    btn.addEventListener('click', function () {
      var v = {}, m = {};
      IDS.forEach(function (k) { v[k] = parseFloat(String(q(k).value).replace(',', '.')); m[k] = v[k] * 10; });
      var hun = q('style').value === 'hun', sa = q('sa').checked, fmt = q('fmt').value;
      try { localStorage.setItem('9e-gaiterM', JSON.stringify(v)); localStorage.setItem('9e-gaiterOpt', JSON.stringify({ style: q('style').value, fmt: fmt, sa: sa, who: q('who').value })); } catch (e) { /* ignore */ }
      m.hun = hun; m.fmt = fmt; m.who = q('who').value.trim(); m.sa = sa ? 10 : 0; m.nBtn = 10; m.btnD = 13.5; m.lap = 10; m.fh = 40; m.ul = 12; m.fu = 34;
      m.rise = hun ? 30 : 0; m.drop = hun ? 20 : 0; m.nd = hun ? 22 : 0; m.nw = hun ? 50 : 0; m.vLen = 70; m.vW = 40; m.spDrop = 30; m.facD = 60; m.strapW = 20;
      btn.disabled = true; btn.textContent = tr('working'); st.textContent = ''; st.classList.remove('err');
      loadAssets(function () {
        try {
          var r = generate(m);
          if (r.warn) { st.textContent = r.warn; st.classList.add('err'); pv.hidden = true; last = null; }
          else {
            last = { bytes: r.bytes, name: 'gaiter-pattern-' + (hun ? 'hungarian' : 'plain') + '-' + (r.grid ? 'A4' : 'large-sheet') + '.pdf' };
            var p = r.pages[0];
            st.textContent = r.grid ? tr('ready_a4', { n: r.nSheets }) : tr('ready_big', { w: (p.w / 10).toFixed(0), h: (p.h / 10).toFixed(0) });
            q('box').innerHTML = r.svg;
            q('hint').textContent = r.grid ? tr('prevA4') : '';
            pv.hidden = false;
            if (pv.scrollIntoView) pv.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        } catch (e) { st.textContent = e.message; st.classList.add('err'); }
        btn.disabled = false; btn.textContent = tr('gen');
      });
    });
    el.setAttribute('data-ready', '1');
  }
  function scan() { var els = document.querySelectorAll('[data-pgen]:not([data-ready])'); for (var i = 0; i < els.length; i++) mount(els[i]); }
  window.GaiterPattern = { generate: generate, build: build, _leg: function (s) { return legSvg(s); }, setLang: function (l) { LG = l; } };
  if (typeof document !== 'undefined' && document.addEventListener) {
    var start = function () { scan(); new MutationObserver(scan).observe(document.body, { childList: true, subtree: true }); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  }
})();
