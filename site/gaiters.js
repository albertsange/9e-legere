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
    l1: { en: 'Top of the gaiter', ca: 'Part de dalt de la polaina', fr: 'Haut de la guêtre', it: 'Bordo superiore della ghetta', de: 'Oberkante der Gamasche' },
    h1: { en: 'Side of the leg, middle of the calf', ca: 'Costat de la cama, a mig bessó', fr: 'Côté de la jambe, à mi-mollet', it: 'Lato della gamba, a metà polpaccio', de: 'Seite des Beins, Wadenmitte' },
    l2: { en: 'Lower calf', ca: 'Bessó baix', fr: 'Bas du mollet', it: 'Polpaccio basso', de: 'Untere Wade' },
    h2: { en: 'About halfway between ankle and top', ca: 'Més o menys a mig camí entre el turmell i dalt', fr: 'À peu près à mi-chemin entre la cheville et le haut', it: 'Circa a metà tra caviglia e bordo superiore', de: 'Etwa in der Mitte zwischen Knöchel und Oberkante' },
    l3: { en: 'Ankle', ca: 'Turmell', fr: 'Cheville', it: 'Caviglia', de: 'Knöchel' },
    h3: { en: 'Narrowest point above the ankle bone', ca: 'Punt més estret per sobre de l’os del turmell', fr: 'Point le plus étroit au-dessus de la malléole', it: 'Punto più stretto sopra il malleolo', de: 'Schmalste Stelle über dem Knöchel' },
    l4: { en: 'Bottom of the gaiter', ca: 'Part de baix de la polaina', fr: 'Bas de la guêtre', it: 'Bordo inferiore della ghetta', de: 'Unterkante der Gamasche' },
    h4: { en: 'Heel counter of the shoe; measure round the heel and across the front of the ankle', ca: 'Contrafort de la sabata; el contorn passa pel taló i per davant del turmell', fr: 'Contrefort du soulier ; le tour passe par le talon et devant la cheville', it: 'Contrafforte della scarpa; la circonferenza passa per il tallone e davanti alla caviglia', de: 'Fersenkappe des Schuhs; Umfang um die Ferse und vorn über den Knöchel' },
    l5: { en: 'Sole width under the instep', ca: 'Amplada de la sola sota l’arc del peu', fr: 'Largeur de la semelle sous la cambrure', it: 'Larghezza della suola sotto l’arco', de: 'Sohlenbreite unter dem Spann' },
    h5: { en: 'For the under-strap', ca: 'Per a la sotapeu', fr: 'Pour le sous-pied', it: 'Per il sottopiede', de: 'Für den Steg' },
    set_h: { en: 'Construction', ca: 'Confecció', fr: 'Confection', it: 'Confezione', de: 'Ausführung' },
    style: { en: 'Gaiter style', ca: 'Model de polaina', fr: 'Modèle de guêtre', it: 'Modello di ghetta', de: 'Gamaschenform' },
    hun: { en: 'Hungarian (Otto plate)', ca: 'Hongaresa (làmina d’Otto)', fr: 'À la hongroise (planche d’Otto)', it: 'All’ungherese (tavola di Otto)', de: 'Ungarisch (Tafel von Otto)' },
    plain: { en: 'Plain (straight top)', ca: 'Normal (vora de dalt recta)', fr: 'Simple (haut droit)', it: 'Semplice (bordo dritto)', de: 'Einfach (gerade Oberkante)' },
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
      en: 'The pattern contains: A and B, gaiter (cloth); C, spat (cloth and linen); D and E, top facings; G and H, closure facings; I and J, bottom linings (linen); F, under-strap (leather).',
      ca: 'El patró conté: A i B, polaina (drap); C, peça de l’empenya (drap i lli); D i E, folres de dalt; G i H, tires del tancament; I i J, folres de baix (lli); F, sotapeu (cuir).',
      fr: 'Le patron contient : A et B, guêtre (drap) ; C, pointe avant (drap et toile) ; D et E, parementures du haut ; G et H, parementures de la fermeture ; I et J, doublures du bas (toile) ; F, sous-pied (cuir).',
      it: 'Il cartamodello contiene: A e B, ghetta (panno); C, punta anteriore (panno e lino); D ed E, paramonture superiori; G e H, paramonture della chiusura; I e J, fodere inferiori (lino); F, sottopiede (cuoio).',
      de: 'Das Schnittmuster enthält: A und B, Gamasche (Tuch); C, Vorderspitze (Tuch und Leinen); D und E, obere Besätze; G und H, Verschlussbesätze; I und J, untere Futter (Leinen); F, Steg (Leder).' },
    ready_a4: { en: 'Pattern ready: {n} A4 sheets.', ca: 'Patró a punt: {n} fulls A4.', fr: 'Patron prêt\u00a0: {n} feuilles A4.', it: 'Cartamodello pronto: {n} fogli A4.', de: 'Schnittmuster fertig: {n} A4-Blätter.' },
    ready_big: { en: 'Pattern ready: one sheet of {w} × {h} cm.', ca: 'Patró a punt: un full de {w} × {h} cm.', fr: 'Patron prêt\u00a0: une feuille de {w} × {h} cm.', it: 'Cartamodello pronto: un foglio di {w} × {h} cm.', de: 'Schnittmuster fertig: ein Blatt von {w} × {h} cm.' },
    err_fill: { en: 'Fill in every measurement.', ca: 'Omple totes les mesures.', fr: 'Remplissez toutes les mesures.', it: 'Compila tutte le misure.', de: 'Bitte alle Maße ausfüllen.' },
    err_order: { en: 'Heights must increase from the bottom to the top of the gaiter.', ca: 'Les alçades han d’anar creixent de baix a dalt de la polaina.', fr: 'Les hauteurs doivent croître du bas vers le haut de la guêtre.', it: 'Le altezze devono crescere dal basso verso l’alto della ghetta.', de: 'Die Höhen müssen von der Unter- zur Oberkante der Gamasche zunehmen.' },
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
    pF: { en: 'Under-strap · leather ×2 · no allowance', ca: 'Sotapeu · cuir ×2 · sense marge', fr: 'Sous-pied · cuir ×2 · sans valeur de couture', it: 'Sottopiede · cuoio ×2 · senza margine', de: 'Steg · Leder ×2 · ohne Zugabe' },
    cCloth: { en: 'Cloth ×2 (mirrored pair)', ca: 'Drap ×2 (parell simètric)', fr: 'Drap ×2 (paire symétrique)', it: 'Panno ×2 (coppia speculare)', de: 'Tuch ×2 (spiegelgleiches Paar)' },
    cSpat: { en: 'Cloth ×2, linen ×2', ca: 'Drap ×2, lli ×2', fr: 'Drap ×2, toile ×2', it: 'Panno ×2, lino ×2', de: 'Tuch ×2, Leinen ×2' },
    cLinen: { en: 'Linen ×2 (mirrored)', ca: 'Lli ×2 (simètric)', fr: 'Toile ×2 (symétrique)', it: 'Lino ×2 (speculare)', de: 'Leinen ×2 (spiegelgleich)' },
    cPip: { en: 'Linen ×2 (mirrored), white piping on top', ca: 'Lli ×2 (simètric), ribet blanc a dalt', fr: 'Toile ×2 (symétrique), passepoil blanc en haut', it: 'Lino ×2 (speculare), filetto bianco in alto', de: 'Leinen ×2 (spiegelgleich), weiße Paspel oben' },
    cLen: { en: 'Linen ×2, grain lengthwise', ca: 'Lli ×2, fil al llarg', fr: 'Toile ×2, droit fil en long', it: 'Lino ×2, drittofilo in lunghezza', de: 'Leinen ×2, Fadenlauf längs' },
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
      if (x >= xs[n - 1]) return ys[n - 1] + Math.max(0, d[n - 2]) * 0.5 * (x - xs[n - 1]);
      var k = 0; while (x > xs[k + 1]) k++;
      var t = (x - xs[k]) / h[k], t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * ys[k] + (t3 - 2 * t2 + t) * h[k] * m[k] + (-2 * t3 + 3 * t2) * ys[k + 1] + (t3 - t2) * h[k] * m[k + 1];
    };
  }
  var IDS = ['hTop', 'cTop', 'hLow', 'cLow', 'hAnk', 'cAnk', 'hBot', 'cBot', 'sole'];
  var DEF = { hTop: 34, cTop: 39, hLow: 22, cLow: 33, hAnk: 11, cAnk: 25, hBot: 5, cBot: 32, sole: 9 };

  function build(m) {
    if (IDS.some(function (k) { return !isFinite(m[k]) || m[k] <= 0; })) return { warn: tr('err_fill') };
    if (!(m.hBot < m.hAnk && m.hAnk < m.hLow && m.hLow < m.hTop)) return { warn: tr('err_order') };
    var C0 = pchip([m.hBot, m.hAnk, m.hLow, m.hTop], [m.cBot, m.cAnk, m.cLow, m.cTop]), C = function (h) { return C0(h) + m.ease; };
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
    var Tp = function (s) {
      var phi = s - 0.25, c = Math.cos(2 * Math.PI * phi), t = m.hTop + (c > 0 ? m.rise * c : m.drop * c), dx = Math.abs(phi) * C(m.hTop);
      if (m.nw && dx < m.nw / 2) t -= m.nd * (1 - dx / (m.nw / 2));
      return t;
    };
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
    pcs.push({ name: 'A · ' + tr('pA'), cut: tr('cCloth'), P: P, mk: mk, grain: [0.78 * WL(m.hLow), m.hLow - 50, m.hLow + 50], lab: [30, m.hLow + 20] });
    // B — back and outer side (buttons)
    P = [[-m.ul, m.hBot], [WS(m.hBot), m.hBot]];
    for (i = 0; i <= N; i++) { h = m.hBot + (hB - m.hBot) * i / N; P.push([WS(h), h]); }
    for (i = 0; i <= N; i++) { s = SB + (1 - SB) * i / N; t = Tp(s); P.push([XS(s, t), t]); }
    P.push([-m.ul, yTop]);
    mk = [{ t: 'cl', a: [0, m.hBot], b: [0, yTop] }];
    for (i = 0; i < nH - 1; i++) mk.push({ t: 'btn', p: [0, by(i)], r: m.btnD / 2 });
    var sx = 0.5 * WS(m.hBot);
    mk.push({ t: 'btn', p: [sx, m.hBot + 14], r: m.btnD / 2 }, { t: 'txt', p: [sx + 9, m.hBot + 13], s: tr('kStrB'), z: 3 });
    pcs.push({ name: 'B · ' + tr('pB'), cut: tr('cCloth'), P: P, mk: mk, grain: [0.78 * WS(m.hLow), m.hLow - 50, m.hLow + 50], lab: [11, m.hLow + 20] });
    // C — spat
    var Lv = Math.hypot(vLen, vW / 2), R = Lv + m.spDrop, half = Math.max(0.3, Math.asin(Math.min(0.95, (E + vW) / (2 * Lv))));
    P = [[0, 0]];
    for (i = 0; i <= 40; i++) { var a = -half + 2 * half * i / 40; P.push([R * Math.sin(a), -R * Math.cos(a)]); }
    mk = [-half, half].map(function (a) { return { t: 'notch', p: [Lv * Math.sin(a), -Lv * Math.cos(a)] }; });
    pcs.push({ name: 'C · ' + tr('pC'), cut: tr('cSpat'), P: P, mk: mk, lab: [0, -0.55 * R], mid: true });
    // D, E — top facings
    var fac = function (s0, s1, X) {
      var Q = [], j, ss;
      for (j = 0; j <= N; j++) { ss = s0 + (s1 - s0) * j / N; Q.push([X(ss, Tp(ss)), Tp(ss)]); }
      for (j = N; j >= 0; j--) { ss = s0 + (s1 - s0) * j / N; Q.push([X(ss, Tp(ss) - m.facD), Tp(ss) - m.facD]); }
      return Q;
    };
    t = Tp(0.55) - m.facD / 2;
    pcs.push({ name: 'D · ' + tr('pD'), cut: tr(m.hun ? 'cPip' : 'cLinen'), P: fac(0, SB, XL), mk: [], lab: [XL(0.55, t), t + 1], mid: true });
    t = Tp(0.875) - m.facD / 2;
    pcs.push({ name: 'E · ' + tr('pE'), cut: tr('cLinen'), P: fac(SB, 1, XS), mk: [], lab: [XS(0.875, t), t + 1], mid: true });
    // I, J — bottom linings
    var xs = Math.min(-m.lap + m.fh - 10, xf - vW / 2 - 10);
    P = [[xs, m.hBot], [xf - vW / 2, m.hBot], [xf, m.hBot + vLen], [xf + vW / 2, m.hBot]];
    for (i = 0; i <= 40; i++) { h = m.hBot + (hLin - m.hBot) * i / 40; P.push([WL(h), h]); }
    P.push([xs, hLin]);
    pcs.push({ name: 'I · ' + tr('pI'), cut: tr('cLinen'), P: P, mk: [{ t: 'notch', p: [xf, m.hBot + vLen] }], lab: [(xf + vW + WL(hLin)) / 2, hLin - 22], mid: true });
    xs = -m.ul + m.fu - 10;
    P = [[xs, m.hBot], [WS(m.hBot), m.hBot]];
    for (i = 0; i <= 40; i++) { h = m.hBot + (hLin - m.hBot) * i / 40; P.push([WS(h), h]); }
    P.push([xs, hLin]);
    pcs.push({ name: 'J · ' + tr('pJ'), cut: tr('cLinen'), P: P, mk: [], lab: [(xs + WS(hLin)) / 2, hLin - 22], mid: true, small: true });
    // G, H — closure facings
    var H = yTop - m.hBot;
    mk = []; for (i = 0; i < nH; i++) mk.push({ t: 'bh', a: [m.lap - 2.5, by(i) - m.hBot], b: [m.lap - 2.5 + bh, by(i) - m.hBot] });
    mk.push({ t: 'vtxt', p: [5, H * 0.12], s: tr('kToA'), z: 3 });
    pcs.push({ name: 'G · ' + tr('pG'), cut: tr('cLen'), P: [[0, 0], [m.fh, 0], [m.fh, H], [0, H]], mk: mk, vlab: [40, 45], lab: [0, H / 2] });
    mk = []; for (i = 0; i < nH - 1; i++) mk.push({ t: 'btn', p: [m.ul, by(i) - m.hBot], r: m.btnD / 2 });
    mk.push({ t: 'vtxt', p: [5, H * 0.12], s: tr('kToB'), z: 3 });
    pcs.push({ name: 'H · ' + tr('pH'), cut: tr('cLen'), P: [[0, 0], [m.fu, 0], [m.fu, H], [0, H]], mk: mk, vlab: [43, 48], lab: [0, H / 2] });
    // F — strap
    var L = 2 * m.hBot + m.sole + 40, w = m.strapW;
    pcs.push({ name: 'F · ' + tr('pF'), cut: '', P: [[0, 0], [L, 0], [L, w], [0, w]], noSA: true, tiny: true, mk: [{ t: 'bh', a: [L - 8, w / 2], b: [L - 8 - bh, w / 2] }], lab: [6, w / 2 - 1.1] });
    return { pcs: pcs };
  }

  /* ---------- PDF drawing (mm, y down) ---------- */
  function f2(v) { return (Math.round(v * 100) / 100).toString(); }
  function latin(s) { return String(s).replace(/[‘’]/g, "'").replace(/ /g, ' ').replace(/[^\x20-\xff]/g, '?').replace(/([()\\])/g, '\\$1'); }
  function pathS(pts, close) { return pts.map(function (p, i) { return f2(p[0]) + ' ' + f2(p[1]) + (i ? ' l' : ' m'); }).join(' ') + (close ? ' h' : ''); }
  function circ(cx, cy, r) { var p = []; for (var i = 0; i < 24; i++) { var a = i / 24 * 2 * Math.PI; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return pathS(p, true); }
  function txt(x, y, size, s, o) {
    o = o || {}; var th = (o.rot || 0) * Math.PI / 180, c = Math.cos(th), sn = Math.sin(th);
    var w = String(s).length * size * (o.bold ? 0.56 : 0.5), dx = o.anchor === 'mid' ? -w / 2 : o.anchor === 'end' ? -w : 0;
    x += dx * c; y += dx * sn;
    return (o.col || '0 g') + ' BT /' + (o.bold ? 'F2' : 'F1') + ' 1 Tf ' + f2(size * c) + ' ' + f2(size * sn) + ' ' + f2(size * sn) + ' ' + f2(-size * c) + ' ' + f2(x) + ' ' + f2(y) + ' Tm (' + latin(s) + ') Tj ET ';
  }
  var BLUE = '0.12 0.23 0.47';
  function normalise(pc) {
    var mx = Infinity, my = Infinity;
    pc.P.forEach(function (p) { mx = Math.min(mx, p[0]); my = Math.min(my, -p[1]); });
    var Nf = function (p) { return [p[0] - mx, -p[1] - my]; };
    return { pts: pc.P.map(Nf), Nf: Nf };
  }
  function pieceOps(pc, sa) {
    var nn = normalise(pc), Nf = nn.Nf, path = pathS(nn.pts, true), o = '1 j 1 J [] 0 d ';
    if (!pc.noSA && sa > 0) o += '0 G ' + f2(2 * sa + 0.35) + ' w ' + path + ' S 1 G ' + f2(2 * sa - 0.35) + ' w ' + path + ' S 1 g ' + path + ' f 0.35 G 0.3 w [3 2] 0 d ' + path + ' S [] 0 d ';
    else o += '1 g ' + path + ' f 0 G 0.4 w ' + path + ' S ';
    pc.mk.forEach(function (k) {
      var a, b, c;
      if (k.t === 'cl') { a = Nf(k.a); b = Nf(k.b); o += '0.55 G 0.3 w [1 1.5] 0 d ' + pathS([a, b]) + ' S [] 0 d ' + txt(a[0] + 1.2, a[1] - 4, 2.6, tr('kBtn'), { rot: -90, col: '0.45 g' }); }
      if (k.t === 'bh') { a = Nf(k.a); b = Nf(k.b); o += '0 G 0.6 w ' + pathS([a, b]) + ' S 0.4 w ' + pathS([[a[0], a[1] - 1.5], [a[0], a[1] + 1.5]]) + ' S ' + pathS([[b[0], b[1] - 1.5], [b[0], b[1] + 1.5]]) + ' S '; }
      if (k.t === 'btn') { c = Nf(k.p); o += '0 G 0.35 w ' + circ(c[0], c[1], k.r) + ' S 0.3 w ' + pathS([[c[0] - 1.5, c[1]], [c[0] + 1.5, c[1]]]) + ' S ' + pathS([[c[0], c[1] - 1.5], [c[0], c[1] + 1.5]]) + ' S '; }
      if (k.t === 'dot') { c = Nf(k.p); o += '0 g ' + circ(c[0], c[1], 1.2) + ' f '; }
      if (k.t === 'notch') { c = Nf(k.p); o += '0 g ' + pathS([[c[0] - 2, c[1]], [c[0], c[1] - 2], [c[0] + 2, c[1]], [c[0], c[1] + 2]], true) + ' f '; }
      if (k.t === 'txt') { c = Nf(k.p); o += txt(c[0], c[1], k.z, k.s); }
      if (k.t === 'vtxt') { c = Nf(k.p); o += txt(c[0], c[1], k.z, k.s, { rot: -90, anchor: 'end' }); }
    });
    if (pc.grain) {
      var g = pc.grain, ga = Nf([g[0], g[1]]), gb = Nf([g[0], g[2]]);
      o += '0 G 0.4 w ' + pathS([ga, gb]) + ' S 0 g ' + pathS([[ga[0], ga[1]], [ga[0] - 1.5, ga[1] - 4], [ga[0] + 1.5, ga[1] - 4]], true) + ' f ' +
        pathS([[gb[0], gb[1]], [gb[0] - 1.5, gb[1] + 4], [gb[0] + 1.5, gb[1] + 4]], true) + ' f ' + txt(ga[0] + 3.5, (ga[1] + gb[1]) / 2, 3, tr('kGrain'), { rot: -90, anchor: 'mid' });
    }
    var Lb = Nf(pc.lab);
    if (pc.vlab) {
      var n1 = Nf([pc.vlab[0], pc.lab[1]]), n2 = Nf([pc.vlab[1], pc.lab[1]]);
      o += txt(n1[0], n1[1], 4, pc.name, { bold: true, rot: -90, anchor: 'mid' }) + txt(n2[0], n2[1], 3, pc.cut, { rot: -90, anchor: 'mid' });
    } else if (pc.tiny) o += txt(Lb[0], Lb[1], 3, pc.name, { bold: true });
    else {
      var an = pc.mid ? 'mid' : undefined, zs = pc.small ? 3.4 : 4.2;
      o += txt(Lb[0], Lb[1], zs, pc.name, { bold: true, anchor: an }) + txt(Lb[0], Lb[1] + zs + 1, pc.small ? 2.8 : 3.2, pc.cut, { anchor: an });
    }
    return o;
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
  function pack(items, Wc, Hc, mode, tile) {
    var pre = [], occ = [], out = [], y, x, j;
    for (j = 0; j < Hc; j++) { pre.push(new Int32Array(Wc + 1)); occ.push(new Uint8Array(Wc)); }
    function fits(r, x, y, info) {
      if (info && tile) { var tx = x % tile[0], ty = y % tile[1]; if (tx + r.cw > tile[0] || ty + r.ch > tile[1]) return false; }
      for (var j = 0; j < r.ch; j++) { var s = r.spans[j]; if (!s) continue; var row = pre[y + j]; if (row[x + s[1] + 1] - row[x + s[0]]) return false; }
      return true;
    }
    for (var n = 0; n < items.length; n++) {
      var it = items[n], best = null;
      for (var q = 0; q < it.rs.length; q++) {
        var r = it.rs[q], found = null;
        if (r.cw > Wc || r.ch > Hc) continue;
        if (mode === 2) {
          for (x = 0; x <= Wc - r.cw && !found; x++) { if (best && x > best.x) break; for (y = 0; y <= Hc - r.ch; y++) if (fits(r, x, y, it.info)) { found = { x: x, y: y, r: r }; break; } }
          if (found && (!best || found.x < best.x || (found.x === best.x && found.y < best.y))) best = found;
          continue;
        }
        for (y = 0; y <= Hc - r.ch && !found; y++) { if (best && !mode && y > best.y) break; for (x = 0; x <= Wc - r.cw; x++) if (fits(r, x, y, it.info)) { found = { x: x, y: y, r: r }; break; } }
        if (found) { found.k = mode ? found.y + found.r.ch : found.y; if (!best || found.k < best.k || (found.k === best.k && found.x < best.x)) best = found; }
      }
      if (!best) return null;
      for (j = 0; j < best.r.ch; j++) {
        var s = best.r.spans[j]; if (!s) continue;
        var o = occ[best.y + j], p = pre[best.y + j];
        for (var i = s[0]; i <= s[1]; i++) o[best.x + i] = 1;
        for (i = 0; i < Wc; i++) p[i + 1] = p[i] + o[i];
      }
      out.push({ it: it, x: best.x, y: best.y, r: best.r });
    }
    return out;
  }

  var TW = 190, TH = 277, INFO_W = 120, INFO_H = 84;
  function wrap(s, n) { var out = [], line = ''; String(s).split(' ').forEach(function (w) { if ((line + ' ' + w).trim().length > n && line) { out.push(line); line = w; } else line = (line + ' ' + w).trim(); }); if (line) out.push(line); return out; }
  function infoOps(m, grid) {
    var o = '0 G 0.3 w [2 1.5] 0 d ' + pathS([[0, 0], [INFO_W, 0], [INFO_W, INFO_H], [0, INFO_H]], true) + ' S [] 0 d ';
    o += txt(4, 8, 4.4, tr(m.hun ? 'iHun' : 'iPlain') + ' · 9e Léger 1807', { bold: true });
    o += '0 G 0.4 w ' + pathS([[4, 14], [54, 14], [54, 64], [4, 64]], true) + ' S ' + txt(29, 40.5, 3.6, '5 × 5 cm', { anchor: 'mid' });
    var lines = [];
    [tr('i1'), tr(m.sa ? 'i2' : 'i2n'), tr('i3')].forEach(function (p) { lines = lines.concat(wrap(p, 42), ['']); });
    var y = 17;
    lines.forEach(function (s) { if (s) o += txt(59, y, 2.7, s); y += s ? 3.6 : 1.6; });
    if (grid) {
      var oy = y + 4, s = Math.min(56 / (grid.c * TW), (INFO_H - 3 - oy) / (grid.r * TH)), w = TW * s, h = TH * s, ox = 59;
      o += txt(ox, oy - 1.5, 2.7, tr('iSheets', { n: grid.used.size }), { bold: true });
      for (var jj = 0; jj < grid.r; jj++) for (var ii = 0; ii < grid.c; ii++) {
        var box = pathS([[ox + ii * w, oy + jj * h], [ox + (ii + 1) * w, oy + jj * h], [ox + (ii + 1) * w, oy + (jj + 1) * h], [ox + ii * w, oy + (jj + 1) * h]], true);
        if (!grid.used.has(jj * 10 + ii)) { o += '0.7 G 0.2 w [1 1] 0 d ' + box + ' S [] 0 d '; continue; }
        o += BLUE + ' RG 0.3 w ' + box + ' S ' + txt(ox + ii * w + w / 2, oy + jj * h + h / 2 + 1, 2.6, String.fromCharCode(65 + jj) + (ii + 1), { anchor: 'mid', col: BLUE + ' rg' });
      }
    }
    return o;
  }
  function makePDF(pages) {
    var k = 72 / 25.4, objs = [], kids = [], id = 5;
    objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
    objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
    objs[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
    pages.forEach(function (p) {
      var pid = id++, cid = id++; kids.push(pid + ' 0 R');
      objs[pid] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + f2(p.w * k) + ' ' + f2(p.h * k) + '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + cid + ' 0 R >>';
      objs[cid] = '<< /Length ' + p.c.length + ' >>\nstream\n' + p.c + '\nendstream';
    });
    objs[2] = '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + kids.length + ' >>';
    var s = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n', off = [], i;
    for (i = 1; i < objs.length; i++) { off[i] = s.length; s += i + ' 0 obj\n' + objs[i] + '\nendobj\n'; }
    var x = s.length;
    s += 'xref\n0 ' + objs.length + '\n0000000000 65535 f \n';
    for (i = 1; i < objs.length; i++) s += String(off[i]).padStart(10, '0') + ' 00000 n \n';
    s += 'trailer\n<< /Size ' + objs.length + ' /Root 1 0 R >>\nstartxref\n' + x + '\n%%EOF';
    var b = new Uint8Array(s.length); for (i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255;
    return b;
  }

  function generate(m) {
    var R = build(m); if (R.warn) return { warn: R.warn };
    var k = 72 / 25.4, gap = 2, items = [];
    R.pcs.forEach(function (pc) { var D = (pc.noSA ? 0 : m.sa) + gap, pts = normalise(pc).pts; items.push({ pc: pc, ops: pieceOps(pc, m.sa), rs: [0, 1, 2, 3].map(function (q) { return raster(pts, q, D); }) }); });
    items.push({ info: true, rs: [raster([[0, 0], [INFO_W, 0], [INFO_W, INFO_H], [0, INFO_H]], 0, gap)] });
    var dim = function (i) { return Math.max(i.rs[0].cw, i.rs[0].ch); };
    var orders = [items.slice().sort(function (a, b) { return b.rs[0].cells - a.rs[0].cells; }), items.slice().sort(function (a, b) { return dim(b) - dim(a); }),
      items.slice().sort(function (a, b) { return Math.min(b.rs[0].cw, b.rs[0].ch) - Math.min(a.rs[0].cw, a.rs[0].ch); })];
    var area = items.reduce(function (s, i) { return s + i.rs[0].cells; }, 0) * RES * RES, placed = null, grid = null, pages = [];
    if (m.fmt === 'a4') {
      var lb = Math.max(1, Math.ceil(area / (TW * TH))), tc = [Math.floor(TW / RES), Math.floor(TH / RES)], bestN = Infinity, grids = [], c, r;
      var usedOf = function (res) { var u = new Set(); res.forEach(function (p) { p.r.spans.forEach(function (sp, j) { if (!sp) return; var ty = Math.floor((p.y + j) / tc[1]); for (var i = sp[0]; i <= sp[1]; i += 4) u.add(ty * 10 + Math.floor((p.x + i) / tc[0])); u.add(ty * 10 + Math.floor((p.x + sp[1]) / tc[0])); }); }); return u; };
      var consider = function (res, c, r) { if (!res) return; var u = usedOf(res); if (u.size < bestN || (u.size === bestN && c * r < grid.c * grid.r)) { bestN = u.size; placed = res; grid = { c: c, r: r, used: u }; } };
      for (c = 1; c <= 5; c++) for (r = 1; r <= 5; r++) if (c * r >= lb && c * r <= lb + 4) grids.push([c, r]);
      grids.forEach(function (g) { orders.forEach(function (o) { [0, 1, 2].forEach(function (md) { consider(pack(o, Math.floor(g[0] * TW / RES), Math.floor(g[1] * TH / RES), md, tc), g[0], g[1]); }); }); });
      var seed = 12345, rnd = function () { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }, t0 = Date.now();
      while (bestN > lb && Date.now() - t0 < 1500) grids.forEach(function (g) {
        var o = items.slice().sort(function (p, q) { return q.rs[0].cells * (0.6 + 0.8 * rnd()) - p.rs[0].cells * (0.6 + 0.8 * rnd()); });
        consider(pack(o, Math.floor(g[0] * TW / RES), Math.floor(g[1] * TH / RES), Math.floor(rnd() * 3), tc), g[0], g[1]);
      });
    } else {
      var bh = Infinity;
      orders.forEach(function (o) { [0, 1, 2].forEach(function (md) { var res = pack(o, Math.floor(900 / RES), Math.floor(2500 / RES), md, null); if (res) { var h = Math.max.apply(null, res.map(function (p) { return p.y + p.r.ch; })); if (h < bh) { bh = h; placed = res; } } }); });
    }
    if (!placed) return { warn: tr('err_pack') };
    var draw = function (p) { var M = p.r.mat; return 'q ' + M.join(' ') + ' ' + f2(p.x * RES + p.r.sh[0]) + ' ' + f2(p.y * RES + p.r.sh[1]) + ' cm ' + (p.it.info ? infoOps(m, grid) : p.it.ops) + ' Q\n'; };
    var boxes = placed.map(function (p) { return [p.x * RES, p.y * RES, (p.x + p.r.cw) * RES, (p.y + p.r.ch) * RES]; });
    if (grid) {
      for (var j = 0; j < grid.r; j++) for (var i = 0; i < grid.c; i++) {
        if (!grid.used.has(j * 10 + i)) continue;
        var x0 = i * TW, y0 = j * TH, lbl = String.fromCharCode(65 + j) + (i + 1), body = '';
        placed.forEach(function (p, n) { var b = boxes[n]; if (b[0] < x0 + TW && b[2] > x0 && b[1] < y0 + TH && b[3] > y0) body += draw(p); });
        pages.push({ w: 210, h: 297, c: 'q ' + f2(k) + ' 0 0 ' + f2(-k) + ' ' + f2(k * (10 - x0)) + ' ' + f2(k * (287 + y0)) + ' cm ' + x0 + ' ' + y0 + ' ' + TW + ' ' + TH + ' re W n\n' + body +
          BLUE + ' RG 0.4 w [] 0 d ' + pathS([[x0 + 0.2, y0 + 0.2], [x0 + TW - 0.2, y0 + 0.2], [x0 + TW - 0.2, y0 + TH - 0.2], [x0 + 0.2, y0 + TH - 0.2]], true) + ' S ' +
          txt(x0 + TW - 4, y0 + TH - 5, 6, lbl, { bold: true, anchor: 'end', col: BLUE + ' rg' }) +
          txt(x0 + TW - 4, y0 + TH - 12, 2.8, tr('iTile', { r: j + 1, R: grid.r, c: i + 1, C: grid.c }), { anchor: 'end', col: BLUE + ' rg' }) + 'Q' });
      }
    } else {
      var W = Math.max.apply(null, boxes.map(function (b) { return b[2]; })) + 10, Hh = Math.max.apply(null, boxes.map(function (b) { return b[3]; })) + 10;
      pages.push({ w: W, h: Hh, c: 'q ' + f2(k) + ' 0 0 ' + f2(-k) + ' ' + f2(5 * k) + ' ' + f2((Hh - 5) * k) + ' cm\n' + placed.map(draw).join('') + 'Q' });
    }
    var LW = grid ? grid.c * TW : Math.max.apply(null, boxes.map(function (b) { return b[2]; })), LH = grid ? grid.r * TH : Math.max.apply(null, boxes.map(function (b) { return b[3]; }));
    return { bytes: makePDF(pages), grid: grid, pages: pages, placed: placed, W: LW, H: LH, m: m };
  }


  /* ---------- on-screen preview (SVG, same layout as the PDF) ---------- */
  function sTxt(x, y, size, str, o) {
    o = o || {};
    return '<text x="' + f2(x) + '" y="' + f2(y) + '" font-size="' + size + '"' + (o.bold ? ' font-weight="700"' : '') + (o.anchor === 'mid' ? ' text-anchor="middle"' : o.anchor === 'end' ? ' text-anchor="end"' : '') +
      (o.rot ? ' transform="rotate(' + o.rot + ' ' + f2(x) + ' ' + f2(y) + ')"' : '') + (o.fill ? ' fill="' + o.fill + '"' : '') + '>' + esc(str) + '</text>';
  }
  function dPath(pts) { return 'M' + pts.map(function (p) { return f2(p[0]) + ',' + f2(p[1]); }).join('L') + 'Z'; }
  function ln(a, b, st) { return '<line x1="' + f2(a[0]) + '" y1="' + f2(a[1]) + '" x2="' + f2(b[0]) + '" y2="' + f2(b[1]) + '" ' + st + '/>'; }
  function pieceSvg(pc, sa) {
    var nn = normalise(pc), Nf = nn.Nf, d = dPath(nn.pts), o = '';
    if (!pc.noSA && sa > 0) o += '<path d="' + d + '" fill="none" stroke="#000" stroke-width="' + f2(2 * sa + 0.8) + '" stroke-linejoin="round"/><path d="' + d + '" fill="none" stroke="#fff" stroke-width="' + f2(2 * sa - 0.8) + '" stroke-linejoin="round"/><path d="' + d + '" fill="#fff" stroke="#888" stroke-width="0.6" stroke-dasharray="3 2"/>';
    else o += '<path d="' + d + '" fill="#fff" stroke="#000" stroke-width="0.8"/>';
    pc.mk.forEach(function (k) {
      var c;
      if (k.t === 'cl') o += ln(Nf(k.a), Nf(k.b), 'stroke="#999" stroke-width="0.6" stroke-dasharray="1 1.5"');
      if (k.t === 'bh') o += ln(Nf(k.a), Nf(k.b), 'stroke="#000" stroke-width="1.2"');
      if (k.t === 'btn') { c = Nf(k.p); o += '<circle cx="' + f2(c[0]) + '" cy="' + f2(c[1]) + '" r="' + k.r + '" fill="none" stroke="#000" stroke-width="0.8"/>'; }
      if (k.t === 'dot') { c = Nf(k.p); o += '<circle cx="' + f2(c[0]) + '" cy="' + f2(c[1]) + '" r="1.8"/>'; }
      if (k.t === 'notch') { c = Nf(k.p); o += '<path d="M' + f2(c[0] - 2.5) + ',' + f2(c[1]) + 'l2.5,-2.5l2.5,2.5l-2.5,2.5z"/>'; }
    });
    if (pc.grain) { var g = pc.grain; o += ln(Nf([g[0], g[1]]), Nf([g[0], g[2]]), 'stroke="#000" stroke-width="0.7"'); }
    var Lb = Nf(pc.lab);
    if (pc.vlab) { var n1 = Nf([pc.vlab[0], pc.lab[1]]); o += sTxt(n1[0], n1[1], 6, pc.name, { bold: true, rot: -90, anchor: 'mid' }); }
    else if (pc.tiny) o += sTxt(Lb[0], Lb[1] + 1.5, 6, pc.name, { bold: true });
    else o += sTxt(Lb[0], Lb[1], pc.small ? 6 : 8, pc.name, { bold: true, anchor: pc.mid ? 'mid' : undefined });
    return o;
  }
  function previewSvg(r) {
    var m = r.m, g = r.grid, o = '<svg class="pgen-svg" viewBox="-4 -4 ' + f2(r.W + 8) + ' ' + f2(r.H + 8) + '" xmlns="http://www.w3.org/2000/svg" font-family="Helvetica, Arial, sans-serif" role="img" aria-label="' + esc(tr('prev')) + '">' +
      '<rect x="-4" y="-4" width="' + f2(r.W + 8) + '" height="' + f2(r.H + 8) + '" fill="#fff"/>';
    r.placed.forEach(function (p) {
      o += '<g transform="matrix(' + p.r.mat.join(' ') + ' ' + f2(p.x * RES + p.r.sh[0]) + ' ' + f2(p.y * RES + p.r.sh[1]) + ')">';
      if (p.it.info) o += '<rect width="' + INFO_W + '" height="' + INFO_H + '" fill="#fff" stroke="#000" stroke-width="0.6" stroke-dasharray="2 1.5"/>' + sTxt(4, 9, 6, tr(m.hun ? 'iHun' : 'iPlain'), { bold: true }) +
        '<rect x="4" y="14" width="50" height="50" fill="none" stroke="#000" stroke-width="0.7"/>' + sTxt(29, 41, 5, '5 × 5 cm', { anchor: 'mid' });
      else o += pieceSvg(p.it.pc, m.sa);
      o += '</g>';
    });
    if (g) for (var j = 0; j < g.r; j++) for (var i = 0; i < g.c; i++) {
      if (!g.used.has(j * 10 + i)) continue;
      o += '<rect x="' + (i * TW + 1) + '" y="' + (j * TH + 1) + '" width="' + (TW - 2) + '" height="' + (TH - 2) + '" fill="none" stroke="#2c4fb0" stroke-width="1.8" opacity=".7"/>' +
        sTxt(i * TW + TW - 6, j * TH + TH - 8, 22, String.fromCharCode(65 + j) + (i + 1), { bold: true, anchor: 'end', fill: '#2c4fb0' });
    }
    return o + '</svg>';
  }
  /* ---------- user interface ---------- */
  function legSvg() {
    // side view of the lower leg (toe to the left) with the gaiter; numbered lines match the measurement rows
    var lines = [[1, 112], [2, 185], [3, 252], [4, 298]];
    return '<svg class="pgen-leg" viewBox="0 0 200 340" role="img" aria-label="' + esc(tr('fig')) + '">' +
      '<path class="pg-skin" d="M68 0 C70 80 72 180 72 250 C72 262 74 272 78 282 L128 300 C122 284 118 270 120 250 C124 220 148 180 155 130 C160 90 156 40 146 0 Z"/>' +
      '<path class="pg-shoe" d="M128 298 C110 294 92 290 80 284 C64 292 40 304 26 312 C18 317 18 324 20 330 L134 330 L134 306 Z"/>' +
      '<path class="pg-gaiter" d="M70 100 L80 97 L86 106 L93 98 C110 101 135 108 156 117 C155 160 133 205 123 240 C118 258 120 280 129 301 L100 297 C92 296 84 292 78 288 L56 304 L66 282 C71 270 72 250 72 220 C72 180 71 140 70 100 Z"/>' +
      '<path class="pg-pip" d="M70 100 L80 97 L86 106 L93 98 C110 101 135 108 156 117"/>' +
      '<circle class="pg-tas" cx="86" cy="111" r="3.2"/>' +
      '<line class="pg-floor" x1="4" y1="330" x2="196" y2="330"/>' +
      lines.map(function (l) {
        return '<line class="pg-h" x1="12" y1="' + l[1] + '" x2="12" y2="330"/><path class="pg-ar" d="M8.5 ' + (l[1] + 6) + ' L12 ' + l[1] + ' L15.5 ' + (l[1] + 6) + '"/>' +
          '<line class="pg-m" x1="12" y1="' + l[1] + '" x2="172" y2="' + l[1] + '"/>' +
          '<circle class="pg-n" cx="184" cy="' + l[1] + '" r="10"/><text class="pg-nt" x="184" y="' + (l[1] + 4.5) + '" text-anchor="middle">' + l[0] + '</text>';
      }).join('') + '</svg>';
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
      '<div class="pgen-grid"><figure class="pgen-fig">' + legSvg() + '<figcaption>' + esc(tr('fig')) + '</figcaption></figure>' +
      '<div class="pgen-form"><p class="pgen-how">' + esc(tr('howto')) + '</p>' +
      '<div class="pg-head"><span></span><span></span><span>' + esc(tr('hgt')) + '</span><span>' + esc(tr('circ')) + '</span></div>' +
      row(1, 'l1', 'h1', 'hTop', 'cTop') + row(2, 'l2', 'h2', 'hLow', 'cLow') + row(3, 'l3', 'h3', 'hAnk', 'cAnk') + row(4, 'l4', 'h4', 'hBot', 'cBot') +
      '<div class="pg-row pg-row-sole"><span class="pg-num" aria-hidden="true">5</span><div class="pg-lab"><strong>' + esc(tr('l5')) + '</strong><small>' + esc(tr('h5')) + '</small></div><label class="pg-in"><span>cm</span>' + num('sole') + '</label><span></span></div>' +
      '</div></div>' +
      '<div class="pgen-opts"><label class="pg-sel"><span>' + esc(tr('style')) + '</span><select id="pg-style"><option value="hun">' + esc(tr('hun')) + '</option><option value="plain">' + esc(tr('plain')) + '</option></select></label>' +
      '<label class="pg-sel"><span>' + esc(tr('fmt')) + '</span><select id="pg-fmt"><option value="a4">' + esc(tr('a4')) + '</option><option value="big">' + esc(tr('big')) + '</option></select></label>' +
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
      try { localStorage.setItem('9e-gaiterM', JSON.stringify(v)); localStorage.setItem('9e-gaiterOpt', JSON.stringify({ style: q('style').value, fmt: fmt, sa: sa })); } catch (e) { /* ignore */ }
      m.hun = hun; m.fmt = fmt; m.ease = 15; m.sa = sa ? 10 : 0; m.nBtn = 10; m.btnD = 13.5; m.lap = 15; m.fh = 45; m.ul = 30; m.fu = 50;
      m.rise = hun ? 30 : 0; m.drop = hun ? 20 : 0; m.nd = hun ? 25 : 0; m.nw = hun ? 30 : 0; m.vLen = 70; m.vW = 40; m.spDrop = 30; m.facD = 60; m.strapW = 20;
      btn.disabled = true; btn.textContent = tr('working'); st.textContent = ''; st.classList.remove('err');
      setTimeout(function () {
        try {
          var r = generate(m);
          if (r.warn) { st.textContent = r.warn; st.classList.add('err'); pv.hidden = true; last = null; }
          else {
            last = { bytes: r.bytes, name: 'gaiter-pattern-' + (hun ? 'hungarian' : 'plain') + '-' + (r.grid ? 'A4' : 'large-sheet') + '.pdf' };
            var p = r.pages[0];
            st.textContent = r.grid ? tr('ready_a4', { n: r.pages.length }) : tr('ready_big', { w: (p.w / 10).toFixed(0), h: (p.h / 10).toFixed(0) });
            q('box').innerHTML = previewSvg(r);
            q('hint').textContent = r.grid ? tr('prevA4') : '';
            pv.hidden = false;
            if (pv.scrollIntoView) pv.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        } catch (e) { st.textContent = e.message; st.classList.add('err'); }
        btn.disabled = false; btn.textContent = tr('gen');
      }, 30);
    });
    el.setAttribute('data-ready', '1');
  }
  function scan() { var els = document.querySelectorAll('[data-pgen]:not([data-ready])'); for (var i = 0; i < els.length; i++) mount(els[i]); }
  window.GaiterPattern = { generate: generate, build: build, _prev: function (r) { return previewSvg(r); }, setLang: function (l) { LG = l; } };
  if (typeof document !== 'undefined' && document.addEventListener) {
    var start = function () { scan(); new MutationObserver(scan).observe(document.body, { childList: true, subtree: true }); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  }
})();
