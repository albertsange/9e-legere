/* 9e Léger uniform guide — single-page app on Supabase.
   Read mode by default; members see regulations, evidence and downloads; administrators edit everything. */
(function () {
  'use strict';

  var CFG = window.APP_CONFIG || {};
  var I = window.I18N;
  var LANGS = ['ca', 'en', 'it', 'fr', 'de'];
  var FLAGS = {
    ca: '<svg class="flag" viewBox="0 0 18 12" aria-hidden="true"><rect width="18" height="12" fill="#fcdd09"/><path d="M0 1.33h18v1.34H0zM0 4h18v1.33H0zM0 6.67h18V8H0zM0 9.33h18v1.34H0z" fill="#da121a"/></svg>',
    en: '<svg class="flag" viewBox="0 0 60 30" aria-hidden="true"><clipPath id="fl-uk"><path d="M0 0v30h60V0z"/></clipPath><g clip-path="url(#fl-uk)"><path d="M0 0v30h60V0z" fill="#012169"/><path d="M0 0l60 30m0-30L0 30" stroke="#fff" stroke-width="6"/><path d="M0 0l60 30m0-30L0 30" stroke="#c8102e" stroke-width="2.4"/><path d="M30 0v30M0 15h60" stroke="#fff" stroke-width="10"/><path d="M30 0v30M0 15h60" stroke="#c8102e" stroke-width="6"/></g></svg>',
    it: '<svg class="flag" viewBox="0 0 3 2" aria-hidden="true"><rect width="1" height="2" fill="#009246"/><rect x="1" width="1" height="2" fill="#fff"/><rect x="2" width="1" height="2" fill="#ce2b37"/></svg>',
    fr: '<svg class="flag" viewBox="0 0 3 2" aria-hidden="true"><rect width="1" height="2" fill="#002395"/><rect x="1" width="1" height="2" fill="#fff"/><rect x="2" width="1" height="2" fill="#ed2939"/></svg>',
    de: '<svg class="flag" viewBox="0 0 5 3" aria-hidden="true"><rect width="5" height="1" fill="#000"/><rect y="1" width="5" height="1" fill="#dd0000"/><rect y="2" width="5" height="1" fill="#ffce00"/></svg>'
  };
  var LANG_NAMES = { ca: 'Català', en: 'English', it: 'Italiano', fr: 'Français', de: 'Deutsch' };
  var LOCKED = { reg: 1, evid: 1, model9: 1, dl: 1 };
  // items members can make themselves: pattern generator (gaiters.js) and assembly guide (site/docs, built by tools/manuals)
  // period images of the 9e and surviving pieces, stored in site/img/refs and shown in the photos tab of the items they show
  var REFIMG = {
    c1803: ['9e-chasseur-1803', U5('Chasseur de la 9e demi-brigade légère mort el 1803: aquarel·la pòstuma amb dedicatòria manuscrita (c. 1803–1804).', 'Chasseur of the 9e demi-brigade légère who died in 1803: posthumous watercolour with a handwritten dedication (c. 1803–1804).', 'Chasseur della 9e demi-brigade légère morto nel 1803: acquerello postumo con dedica manoscritta (c. 1803–1804).', 'Chasseur de la 9e demi-brigade légère mort en 1803 : aquarelle posthume avec dédicace manuscrite (v. 1803–1804).', '1803 gestorbener Chasseur der 9e demi-brigade légère: posthumes Aquarell mit handschriftlicher Widmung (um 1803–1804).')],
    v1805: ['9e-voltigeur-boulogne-1805', U5('Voltigeur del 9e al camp de Boulogne (c. 1805).', 'Voltigeur of the 9e at the camp of Boulogne (c. 1805).', 'Voltigeur del 9e al campo di Boulogne (c. 1805).', 'Voltigeur du 9e au camp de Boulogne (v. 1805).', 'Voltigeur des 9e im Lager von Boulogne (um 1805).')],
    otto: ['9e-otto-1808', U5('Granader i fuseller del 9e, làmina del manuscrit d\u2019Otto (1808).', 'Grenadier and fusilier of the 9e, plate of Otto\u2019s manuscript (1808).', 'Granatiere e fuciliere del 9e, tavola del manoscritto di Otto (1808).', 'Grenadier et fusilier du 9e, planche du manuscrit d\u2019Otto (1808).', 'Grenadier und Füsilier des 9e, Tafel der Otto-Handschrift (1808).')],
    gblack: ['gaiter-black-surviving', U5('Polaina d\u2019època conservada (no del 9e), amb els botons i la sotapeu.', 'Surviving period gaiter (not of the 9e), with its buttons and under-strap.', 'Ghetta d\u2019epoca conservata (non del 9e), con i bottoni e il sottopiede.', 'Guêtre d\u2019époque conservée (pas du 9e), avec ses boutons et son sous-pied.', 'Erhaltene Gamasche der Zeit (nicht vom 9e) mit Knöpfen und Steg.')],
    g1807: ['gaiter-1807-inside', U5('Interior d\u2019una polaina d\u2019època marcada 1807 (no del 9e): folre de lli al peu i al tancament.', 'Inside of a period gaiter marked 1807 (not of the 9e): linen lining at the foot and along the closure.', 'Interno di una ghetta d\u2019epoca segnata 1807 (non del 9e): fodera di lino al piede e lungo la chiusura.', 'Intérieur d\u2019une guêtre d\u2019époque marquée 1807 (pas du 9e) : doublure de lin au pied et le long de la fermeture.', 'Innenseite einer mit 1807 gezeichneten Gamasche der Zeit (nicht vom 9e): Leinenfutter am Fuß und am Verschluss.')]
  };
  var REFS = { guetres: ['c1803', 'v1805', 'otto', 'gblack', 'g1807'], shako: ['c1803', 'v1805', 'otto'], plumet: ['c1803', 'v1805', 'otto'], pompon: ['c1803', 'otto'], habit: ['c1803', 'v1805', 'otto'], pantalon: ['c1803', 'v1805', 'otto'], epaulettes: ['v1805', 'otto'], cordon: ['c1803', 'v1805', 'otto'], plaque: ['v1805', 'otto'], buffleterie: ['c1803', 'otto'], giberne: ['c1803', 'otto'], havresac: ['c1803', 'otto'], dragonne: ['v1805', 'otto'] };
  function U5(ca, en, it, fr, de) { return { ca: ca, en: en, it: it, fr: fr, de: de }; }
  function refsHtml(id) {
    var r = REFS[id]; if (!r) return '';
    return '<h3 class="sum-h">' + esc(t('refs_h')) + '</h3><div class="refs-grid">' + r.map(function (k) {
      var im = REFIMG[k], src = 'img/refs/' + im[0] + '.jpg';
      return '<figure class="ref-fig"><a href="' + src + '" target="_blank" rel="noopener"><img src="' + src + '" alt="" loading="lazy"></a><figcaption>' + esc(L(im[1])) + '</figcaption></figure>';
    }).join('') + '</div>';
  }
  var MAKE = { guetres: { pattern: true, guide: { file: 'docs/guetres-guide-', langs: ['ca', 'en', 'fr', 'it', 'de'], pages: 11, v: '3.3' } } };
  var PUBLIC_BUCKET = 'public-media', PRIVATE_BUCKET = 'private-media';

  var sb = window.__SB || (window.supabase && CFG.SUPABASE_URL && CFG.SUPABASE_URL.indexOf('YOUR-') < 0
    ? window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY) : null);

  var S = {
    lang: 'en', session: null, profile: null,
    pages: [], byId: {}, priv: {}, site: {}, squads: [],
    num: {}, order: [], children: {}, tab: {},
    edit: false, draft: null, draftKey: null, prefilled: [], dirty: false,
    urls: {}, ready: false
  };

  var main = document.getElementById('main');

  /* ------------------------------------------------------------------ small helpers */
  function t(k) { var d = I[k]; return d ? (d[S.lang] || d.en || d.ca) : k; }
  function has(v) { return v != null && v !== '' && !(Array.isArray(v) && !v.length); }
  function L(d) { if (d == null) return ''; if (typeof d !== 'object') return d; if (has(d[S.lang])) return d[S.lang]; if (has(d.en)) return d.en; if (has(d.ca)) return d.ca; for (var k in d) if (has(d[k])) return d[k]; return ''; }
  function LA(d) { var v = L(d); return Array.isArray(v) ? v : []; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function clean(html) {
    html = html == null ? '' : String(html);
    if (window.DOMPurify) return window.DOMPurify.sanitize(html, { ADD_TAGS: ['use'], FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form', 'input'] });
    return esc(html);
  }
  function plain(html) { var d = document.createElement('div'); d.innerHTML = clean(html); return (d.textContent || '').replace(/\s+/g, ' ').trim(); }
  function clone(x) { return x == null ? x : JSON.parse(JSON.stringify(x)); }
  function isLangDict(o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return false;
    var n = 0;
    for (var k in o) { if (LANGS.indexOf(k) < 0) return false; n++; }
    return n > 0;
  }
  function getPath(obj, path) { var p = path.split('.'); for (var i = 0; i < p.length; i++) { if (obj == null) return undefined; obj = obj[p[i]]; } return obj; }
  function setPath(obj, path, val) {
    var p = path.split('.');
    for (var i = 0; i < p.length - 1; i++) {
      if (obj[p[i]] == null) obj[p[i]] = /^\d+$/.test(p[i + 1]) ? [] : {};
      obj = obj[p[i]];
    }
    obj[p[p.length - 1]] = val;
  }
  function isMember() { return !!(S.profile && S.profile.status === 'approved'); }
  function isAdmin() { return isMember() && (S.profile.role === 'admin' || S.profile.role === 'colonel'); }
  function isColonel() { return isMember() && S.profile.role === 'colonel'; }
  function roleLabel(r) { return t(r === 'colonel' ? 'r_colonel' : r === 'admin' ? 'r_admin' : 'r_member'); }
  function toast(msg, bad) {
    var el = document.getElementById('toast');
    el.textContent = msg; el.className = 'toast show' + (bad ? ' bad' : '');
    clearTimeout(toast.tm); toast.tm = setTimeout(function () { el.className = 'toast'; }, bad ? 7000 : 3500);
  }
  /* progress banner (top right): one row per running job; stays until the job ends */
  var BUSY = [];
  function busy(label, total) {
    var job = { label: label, total: total || 0, done: 0, state: 'run' };
    job.set = function (l) { job.label = l; drawBusy(); return job; };
    job.tick = function () { job.done++; drawBusy(); return job; };
    job.end = function (ok, fin) {
      if (job.state !== 'run') return;
      if (fin) job.final = fin;
      job.state = ok === false ? 'bad' : 'ok'; drawBusy();
      setTimeout(function () { var i = BUSY.indexOf(job); if (i > -1) BUSY.splice(i, 1); drawBusy(); }, ok === false ? 5000 : 1800);
    };
    BUSY.push(job); drawBusy();
    return job;
  }
  function track(label, p) {
    var b = busy(label);
    return Promise.resolve(p).then(function (v) { b.end(true); return v; }, function (e) { b.end(false); throw e; });
  }
  function isBusy() { return BUSY.some(function (j) { return j.state === 'run'; }); }
  function drawBusy() {
    var el = document.getElementById('busy'); if (!el) return;
    el.hidden = !BUSY.length;
    el.innerHTML = BUSY.map(function (j) {
      var pct = j.total ? Math.round(100 * j.done / j.total) : 0;
      var ico = j.state === 'run' ? '<span class="busy-spin" aria-hidden="true"></span>' : '<span class="busy-ico" aria-hidden="true">' + (j.state === 'ok' ? '✓' : '✕') + '</span>';
      var lbl = j.state === 'run' ? j.label : (j.final || j.label + ' · ' + t(j.state === 'ok' ? 'busy_done' : 'busy_failed'));
      return '<div class="busy-row ' + j.state + '">' + ico + '<span class="busy-lbl">' + esc(lbl) + '</span>' +
        (j.total ? '<span class="busy-n">' + j.done + ' / ' + j.total + '</span>' : '') +
        '<span class="busy-bar' + (j.total || j.state !== 'run' ? '' : ' ind') + '"><i style="width:' + (j.state === 'ok' ? 100 : (j.total ? pct : 35)) + '%"></i></span></div>';
    }).join('');
  }
  function fail(err) { console.error(err); toast(t('error') + ' ' + ((err && (err.message || err.error_description)) || err), true); }
  function q(res) { if (res && res.error) throw res.error; return res ? res.data : null; }
  function slug(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  }
  function chip(status) { return '<span class="sq-chip ' + (status === 'pending' ? 'pending' : 'proposed') + '">' + t(status === 'pending' ? 'pending' : 'proposed') + '</span>'; }
  function imgSrc(v) { return v ? esc(v) : ''; }

  /* ------------------------------------------------------------------ automatic links between item pages */
  var TERMS = {
    ca: { shako: ['shakos', 'shako'], cordon: ['cordons', 'cordon', 'cordó'], plaque: ['plaque de shako', 'placa 1807', 'plaque', 'plaques', 'placa'], plumet: ['plomalls', 'plomall', 'plumet'], cocarde: ['escarapel·la', 'cocarde'], pompon: ['pompoms', 'pompom', 'pompon'], col: ['cols', 'col'], veste: ['veste', 'gilet'], pantalon: ['pantaló', 'pantalon', 'calçons'], guetres: ['polaines', 'polaina', 'guêtres'], habit: ['habit-veste', 'habit'], boutons: ['botons', 'boutons'], epaulettes: ['epaulettes', 'epaulette', 'épaulettes'], giberne: ['giberna', 'giberne'], briquet: ['sabre-briquet', 'briquet'], dragonne: ['dragonne', 'dragona'], buffleterie: ['buffleteria', 'buffleterie', 'porte-giberne', 'baudrier'], 'havresac': ["motxilles", "motxilla", "havresac"], 'sac-distribution': ["sac de distribució", "sac à distribution"], 'bonnet-police': ["bonnet de police"], 'capote': ["capots", "capot", "capote"], 'fiole': ["flascó d'oli", "fiole"], 'chemise': ["camises", "camisa"], 'souliers': ["sabates", "sabata", "souliers"], 'bas': ["mitges", "bas de laine", "bas de fil"], 'mouchoirs': ["mocadors", "mocador"], 'bonnet-nuit': ["bonnet de nuit", "gorro de dormir"], 'culotte-toile': ["calçons de tela"], 'sac-poudre': ["sac de pólvores", "sac à poudre"], 'peignes': ["pintes", "pinta"], 'brosses': ["raspalls", "raspall"], 'pinceau': ["pinzell"], 'trousse': ["trousse", "necesser"], 'ruban-queue': ["cinta de la cua", "ruban de queue"], 'tire-bouton': ["tire-bouton"], 'alene': ["alena", "alêne"], 'tire-bourre': ["tire-bourre"], 'livret': ["llibreta de comptes", "livret"], 'monte-ressort': ["monte-ressort"], 'tourne-vis': ["tornavís", "tourne-vis"], 'epinglette': ["épinglette", "agulla de neteja"] },
    en: { shako: ['shakos', 'shako'], cordon: ['cordon', 'shako cords'], plaque: ['shako plate', '1807 plate', 'plaque'], plumet: ['plumes', 'plume', 'plumet'], cocarde: ['cockade', 'cocarde'], pompon: ['pompons', 'pompon'], col: ['stocks', 'stock'], veste: ['waistcoat', 'veste', 'gilet'], pantalon: ['trousers', 'pantalon'], guetres: ['gaiters', 'guêtres'], habit: ['habit-veste', 'coat', 'habit'], boutons: ['buttons', 'boutons'], epaulettes: ['epaulettes', 'epaulette', 'épaulettes'], giberne: ['cartridge box', 'giberne'], briquet: ['sabre-briquet', 'briquet'], dragonne: ['sword knot', 'dragonne'], buffleterie: ['buff equipment', 'buffleterie', 'porte-giberne', 'baudrier'], 'havresac': ["knapsacks", "knapsack", "havresac"], 'sac-distribution': ["distribution bag"], 'bonnet-police': ["forage cap", "bonnet de police"], 'capote': ["greatcoats", "greatcoat"], 'fiole': ["oil flask"], 'chemise': ["shirts", "shirt"], 'souliers': ["shoes"], 'bas': ["stockings"], 'mouchoirs': ["handkerchiefs", "handkerchief"], 'bonnet-nuit': ["nightcap"], 'culotte-toile': ["linen breeches"], 'sac-poudre': ["powder bag"], 'peignes': ["combs", "comb"], 'brosses': ["brushes"], 'pinceau': ["pinceau"], 'trousse': ["housewife", "trousse"], 'ruban-queue': ["queue ribbon"], 'tire-bouton': ["button hook"], 'alene': ["awl"], 'tire-bourre': ["tire-bourre"], 'livret': ["account book"], 'monte-ressort': ["mainspring vice", "monte-ressort"], 'tourne-vis': ["turnscrew"], 'epinglette': ["vent pick"] },
    it: { shako: ['shako'], cordon: ['cordoni', 'cordone', 'cordon'], plaque: ['placca 1807', 'placca dello shako', 'plaque', 'placca'], plumet: ['pennacchi', 'pennacchio', 'plumet'], cocarde: ['coccarda', 'cocarde'], pompon: ['pompon'], col: ['colletti', 'colletto'], veste: ['panciotto', 'veste', 'gilet'], pantalon: ['pantaloni', 'pantalone', 'pantalon'], guetres: ['ghette', 'guêtres'], habit: ['habit-veste', 'abito', 'habit'], boutons: ['bottoni', 'boutons'], epaulettes: ['spalline', 'spallina', 'épaulettes'], giberne: ['giberna', 'giberne'], briquet: ['sabre-briquet', 'briquet'], dragonne: ['dragona', 'dragonne'], buffleterie: ['cuoiame', 'buffleterie', 'porte-giberne', 'baudrier'], 'havresac': ["zaini", "zaino"], 'sac-distribution': ["sacco da distribuzione"], 'bonnet-police': ["bonnet de police"], 'capote': ["cappotti", "cappotto"], 'fiole': ["fiaschetta d'olio"], 'chemise': ["camicie", "camicia"], 'souliers': ["scarpe"], 'bas': ["calze"], 'mouchoirs': ["fazzoletti", "fazzoletto"], 'bonnet-nuit': ["berretto da notte"], 'culotte-toile': ["calzoni di tela"], 'sac-poudre': ["sacchetto della cipria"], 'peignes': ["pettini", "pettine"], 'brosses': ["spazzole", "spazzola"], 'pinceau': ["pennello"], 'trousse': ["trousse"], 'ruban-queue': ["nastro del codino"], 'tire-bouton': ["tire-bouton"], 'alene': ["lesina"], 'tire-bourre': ["tire-bourre"], 'livret': ["libretto dei conti"], 'monte-ressort': ["monte-ressort"], 'tourne-vis': ["cacciavite"], 'epinglette': ["épinglette"] },
    fr: { shako: ['shakos', 'shako'], cordon: ['cordons', 'cordon'], plaque: ['plaque de shako', 'plaque 1807', 'plaque losangée', 'plaque'], plumet: ['plumets', 'plumet'], cocarde: ['cocarde'], pompon: ['pompons', 'pompon', 'houppe'], col: ['cols', 'col'], veste: ['veste', 'gilet'], pantalon: ['pantalon'], guetres: ['guêtres', 'guêtre'], habit: ['habit-veste', 'habit'], boutons: ['boutons'], epaulettes: ['épaulettes', 'épaulette'], giberne: ['giberne'], briquet: ['sabre-briquet', 'briquet'], dragonne: ['dragonne'], buffleterie: ['buffleterie', 'porte-giberne', 'baudrier'], 'havresac': ["havresac", "havre-sac", "sac de peau"], 'sac-distribution': ["sacs à distribution", "sac à distribution"], 'bonnet-police': ["bonnets de police", "bonnet de police"], 'capote': ["capotes", "capote"], 'fiole': ["fiole à l'huile"], 'chemise': ["chemises", "chemise"], 'souliers': ["souliers"], 'bas': ["bas de laine", "bas de fil"], 'mouchoirs': ["mouchoirs"], 'bonnet-nuit': ["bonnet de nuit"], 'culotte-toile': ["culottes de toile", "culotte de toile"], 'sac-poudre': ["sac à poudre"], 'peignes': ["peignes", "peigne à retaper", "peigne à décrasser"], 'brosses': ["brosses"], 'pinceau': ["pinceau"], 'trousse': ["trousse"], 'ruban-queue': ["ruban de queue"], 'tire-bouton': ["tire-bouton"], 'alene': ["alêne"], 'tire-bourre': ["tire-bourre"], 'livret': ["livret de compte"], 'monte-ressort': ["monte-ressorts", "monte-ressort"], 'tourne-vis': ["tourne-vis"], 'epinglette': ["épinglettes", "épinglette"] },
    de: { shako: ['Tschakos', 'Tschako'], cordon: ['Tschakoschnur', 'Schnüre', 'Schnur'], plaque: ['Tschakoschild', 'Rautenschild', 'Schild 1807', 'Schild'], plumet: ['Federbüsche', 'Federbusch'], cocarde: ['Kokarde'], pompon: ['Pompons', 'Pompon'], col: ['Halsbinden', 'Halsbinde'], veste: ['Weste'], pantalon: ['Hose'], guetres: ['Gamaschen', 'Gamasche'], habit: ['Habit-veste', 'Rock'], boutons: ['Knöpfe'], epaulettes: ['Epauletten', 'Epaulette'], giberne: ['Patronentasche'], briquet: ['Sabre-briquet', 'Briquet'], dragonne: ['Troddel'], buffleterie: ['Lederzeug', 'Porte-giberne', 'Baudrier'], 'havresac': ["Tornister"], 'sac-distribution': ["Verpflegungssack"], 'bonnet-police': ["Lagermütze"], 'capote': ["Kapotte", "Mantel"], 'fiole': ["Ölfläschchen"], 'chemise': ["Hemden", "Hemd"], 'souliers': ["Schuhe"], 'bas': ["Strümpfe"], 'mouchoirs': ["Taschentücher"], 'bonnet-nuit': ["Nachtmütze"], 'culotte-toile': ["Leinenhose"], 'sac-poudre': ["Puderbeutel"], 'peignes': ["Kämme", "Kamm"], 'brosses': ["Bürsten"], 'pinceau': ["Pinsel"], 'trousse': ["Nähzeug"], 'ruban-queue': ["Zopfband"], 'tire-bouton': ["Knopfzieher"], 'alene': ["Ahle"], 'tire-bourre': ["Kugelzieher"], 'livret': ["Rechnungsbuch"], 'monte-ressort': ["Federspanner"], 'tourne-vis': ["Schraubenzieher"], 'epinglette': ["Räumnadel"] }
  };
  var linkRx = {};
  function buildLinkRx() {
    linkRx = {};
    LANGS.forEach(function (k) {
      var pairs = [];
      var m = TERMS[k];
      S.pages.forEach(function (p) {
        if (p.content && p.content.kind === 'section') return;
        var terms = m[p.id] ? m[p.id].slice() : [];
        if (!m[p.id] && p.name && p.name.length > 3) terms.push(p.name);
        terms.forEach(function (term) { pairs.push([term, p.id]); });
      });
      pairs.sort(function (a, b) { return b[0].length - a[0].length; });
      if (!pairs.length) return;
      var lut = {};
      pairs.forEach(function (x) { lut[x[0].toLowerCase()] = x[1]; });
      var src = pairs.map(function (x) { return x[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|');
      linkRx[k] = { rx: new RegExp("(^|[^\\p{L}\\p{N}_·-])(" + src + ")(?![\\p{L}\\p{N}_·-])", 'giu'), lut: lut };
    });
  }
  function autolink(html, self, done) {
    var R = linkRx[S.lang]; if (!R) return html;
    done = done || {};
    var depth = 0;
    return html.split(/(<[^>]+>)/).map(function (part) {
      if (part.charAt(0) === '<') {
        var m = part.match(/^<\/?\s*(\w+)/);
        if (m && /^(a|button|b)$/i.test(m[1]) && !/\/>$/.test(part)) depth += part.charAt(1) === '/' ? -1 : 1;
        return part;
      }
      if (depth > 0 || !part) return part;
      return part.replace(R.rx, function (all, pre, word) {
        var pid = R.lut[word.toLowerCase()];
        if (!pid || pid === self || done[pid]) return all;
        done[pid] = 1;
        return pre + '<a class="wl" href="#' + pid + '">' + word + '</a>';
      });
    }).join('');
  }
  function refs(html, pid) {
    return html.replace(/\[\[(\d+)\]\]/g, function (_, n) { return '<button type="button" class="ref" data-ref="' + pid + '-reg-r' + n + '">[' + n + ']</button>'; });
  }
  function rich(html, pid, done) { return refs(autolink(clean(html), pid, done), pid); }

  /* ------------------------------------------------------------------ editable fields */
  // In edit mode returns a contenteditable element bound to a path in S.draft; in read mode, the rendered value.
  function F(path, value, tag, cls, opt) {
    opt = opt || {};
    tag = tag || 'div';
    if (S.edit) {
      return '<' + tag + ' class="ed' + (cls ? ' ' + cls : '') + '" contenteditable="true" data-path="' + path + '"' +
        (opt.single ? ' data-single="1"' : '') + ' data-ph="' + esc(opt.ph || t('empty_hint')) + '">' + clean(value || '') + '</' + tag + '>';
    }
    var html = opt.raw ? clean(value) : rich(value || '', opt.pid, opt.done);
    return '<' + tag + (cls ? ' class="' + cls + '"' : '') + (opt.attr || '') + '>' + html + '</' + tag + '>';
  }
  var BIN = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var PEN = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19l-5 1zM14 6l4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  // right-hand tool of an editable list row: delete
  function listBtns(listPath, i) {
    if (!S.edit) return '';
    return '<span class="row-tools"><button type="button" class="mini del" data-act="del" data-list="' + listPath + '" data-i="' + i + '" aria-label="' + esc(t('remove')) + '" title="' + esc(t('remove')) + '">' + BIN + '</button></span>';
  }
  // left-hand tool of an editable list row: drag to reorder
  function dragH(listPath, i) {
    if (!S.edit) return '';
    return '<span class="drag-h" draggable="true" data-dnd="' + listPath + '" data-i="' + i + '" title="' + esc(t('drag')) + '" aria-hidden="true">⠿</span>';
  }
  function rowAttr(listPath, i) { return S.edit ? ' data-row="' + listPath + '" data-ri="' + i + '"' : ''; }
  // pencil next to page titles: enters or leaves edit mode
  function penBtn(ok) {
    if (!isAdmin() && !ok) return '';
    return '<button type="button" class="pen' + (S.edit ? ' on' : '') + '" data-act="toggle-edit" aria-pressed="' + S.edit + '" aria-label="' + esc(t('edit')) + '" title="' + esc(t('edit')) + '">' + PEN + '</button>';
  }
  function addBtn(listPath, tpl, label) {
    if (!S.edit) return '';
    return '<button type="button" class="add-btn" data-act="add" data-list="' + listPath + '" data-tpl="' + tpl + '">+ ' + esc(t(label)) + '</button>';
  }
  var TPL = {
    str: function () { return ''; },
    pair: function () { return ['', '']; },
    reg: function () { return { _new: true, year: '', name: '', parts: [{ label: '', fr: '', tr: { ca: '' } }] }; },
    depot: function () { var x = { id: 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: '', place: {}, keepers: [] }; x.place[S.lang] = ''; return x; },
    dpstock: function () { return { depot: '', qty: '' }; },
    regpart: function () { return { label: '', fr: '', tr: { ca: '' } }; },
    group: function () { return { title: { ca: '' }, desc: { ca: '' }, figs: [] }; },
    version: function () { var v = { year: '', title: {}, text: {}, specs: {}, image: '', nine: false }; v.title[S.lang] = ''; v.text[S.lang] = ''; v.specs[S.lang] = []; return v; }
  };

  /* ------------------------------------------------------------------ data */
  function computeTree() {
    S.byId = {}; S.pages.forEach(function (p) { S.byId[p.id] = p; });
    S.pages.sort(function (a, b) { return (a.sort - b.sort) || a.id.localeCompare(b.id); });
    S.children = { '': [] };
    S.pages.forEach(function (p) { S.children[p.id] = []; });
    S.pages.forEach(function (p) {
      var par = p.parent_id && S.byId[p.parent_id] && p.parent_id !== p.id ? p.parent_id : '';
      S.children[par].push(p.id);
    });
    S.num = {}; S.order = [];
    (function walk(par, prefix) {
      S.children[par].forEach(function (id, i) {
        var n = prefix ? prefix + '.' + (i + 1) : String(i + 1);
        if (S.num[id]) return;
        S.num[id] = n; S.order.push(id);
        walk(id, n);
      });
    })('', '');
    S.allOrder = S.order;
    S.order = S.allOrder.filter(function (id) { return !isSection(id); });
    buildLinkRx();
  }
  function isSection(id) { var p = S.byId[id]; return !!(p && p.content && p.content.kind === 'section'); }
  function parentOf(id) { var p = S.byId[id]; return p && p.parent_id && S.byId[p.parent_id] ? p.parent_id : null; }

  function loadPublic() {
    if (!sb) return Promise.reject(new Error('Supabase is not configured (config.js).'));
    return Promise.all([
      sb.from('pages').select('*').order('sort'),
      sb.from('site').select('*'),
      sb.from('squads').select('*').order('name'),
      sb.from('depots').select('*').order('sort'),
      sb.from('depot_items').select('*').order('sort'),
      sb.from('depot_stock').select('*')
    ]).then(function (r) {
      try { dpBuild([r[3].data, r[4].data, r[5].data]); } catch (e) { console.warn(e); }
      S.pages = q(r[0]) || [];
      S.site = {}; (q(r[1]) || []).forEach(function (row) { S.site[row.key] = row.value; });
      S.squads = q(r[2]) || [];
      computeTree();
    });
  }
  function loadProfile() {
    if (!S.session) { S.profile = null; return Promise.resolve(); }
    return sb.from('profiles').select('*').eq('id', S.session.user.id).maybeSingle().then(function (r) { S.profile = q(r); });
  }
  function loadPrivate() { return dpLoadKeepers().then(loadPrivate0); }
  function loadPrivate0() {
    S.priv = {}; S.insp = []; S.findings = {}; S.privReady = false;
    if (!isMember()) { S.privReady = true; return Promise.resolve(); }
    return Promise.all([sb.from('page_private').select('*'), sb.from('inspections').select('*').order('sort'), sb.from('inspection_findings').select('*').order('sort')]).then(function (r) {
      S.privReady = true;
      (q(r[0]) || []).forEach(function (row) { S.priv[row.page_id] = row.content || {}; });
      S.insp = (r[1] && !r[1].error && r[1].data) || [];
      ((r[2] && !r[2].error && r[2].data) || []).forEach(function (f) { (S.findings[f.page_id] = S.findings[f.page_id] || []).push(f); });
    });
  }
  function signedUrls(paths) {
    var now = Date.now(), need = paths.filter(function (p) { return p && !(S.urls[p] && S.urls[p].exp > now); });
    if (!need.length) return Promise.resolve();
    return sb.storage.from(PRIVATE_BUCKET).createSignedUrls(need, 3600).then(function (r) {
      (q(r) || []).forEach(function (x) { if (x.signedUrl) S.urls[x.path] = { url: x.signedUrl, exp: now + 3300 * 1000 }; });
    });
  }
  function fillPrivateImages(root) {
    var imgs = Array.prototype.slice.call((root || main).querySelectorAll('img[data-priv]'));
    if (!imgs.length) return;
    signedUrls(imgs.map(function (i) { return i.getAttribute('data-priv'); })).then(function () {
      imgs.forEach(function (i) { var u = S.urls[i.getAttribute('data-priv')]; if (u) i.src = u.url; else i.classList.add('missing'); });
    }).catch(fail);
  }
  function upload(bucket, file, folder, maxEdge) {
    var base = baseName(file, folder);
    var ext = (file.name.match(/\.[a-z0-9]+$/i) || [''])[0].toLowerCase();
    return (maxEdge ? shrink(file, maxEdge, IMG.q) : Promise.resolve(null)).then(function (r) {
      return r ? putBlob(bucket, r.blob, base + '.jpg', 'image/jpeg') : putBlob(bucket, file, base + ext, file.type);
    });
  }
  function pickFile(accept, multiple) {
    return new Promise(function (res) {
      var inp = document.createElement('input');
      inp.type = 'file'; if (accept) inp.accept = accept; inp.multiple = !!multiple;
      inp.addEventListener('change', function () { res(Array.prototype.slice.call(inp.files || [])); });
      inp.click();
    });
  }

  /* ------------------------------------------------------------------ chrome: menu, account, language */
  function isDark() {
    var th = document.documentElement.dataset.theme;
    if (th === 'dark' || th === 'light') return th === 'dark';
    return !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  }
  function renderChrome() {
    document.documentElement.lang = S.lang;
    document.documentElement.dataset.lang = S.lang;
    document.getElementById('lang-pick').innerHTML =
      '<button type="button" class="lang-btn" data-act="lang-open" aria-haspopup="true" aria-expanded="false" aria-label="' + esc(t('lang') + ': ' + LANG_NAMES[S.lang]) + '">' + FLAGS[S.lang] + '<span>' + S.lang.toUpperCase() + '</span></button>' +
      '<div class="lang-pop" id="lang-pop" hidden>' + LANGS.filter(function (k) { return k !== S.lang; }).map(function (k) {
        return '<button type="button" data-act="lang-set" data-lang="' + k + '" lang="' + k + '">' + FLAGS[k] + '<span>' + LANG_NAMES[k] + '</span></button>';
      }).join('') + '</div>';
    document.getElementById('q').placeholder = t('search');
    document.getElementById('menu-sr').textContent = t('menu');

    function nav(id) {
      var p = S.byId[id], kids = S.children[id] || [];
      if (isSection(id)) return '<li class="has-kids"><a href="#' + id + '" data-sec="' + id + '"><span>' + esc(plain(L((p.content || {}).h2)) || p.name || id) + '</span></a>' +
        (kids.length ? '<ol class="sub">' + kids.map(nav).join('') + '</ol>' : '') + '</li>';
      // an item and its sub-pages are separate entries, the sub-pages right after their parent
      return '<li><a href="#' + id + '" data-sec="' + id + '"><span lang="fr">' + esc(p.name || id) + '</span></a></li>' + kids.map(nav).join('');
    }
    var mi = function (href, sec, n, label) { return '<li><a href="#' + href + '" data-sec="' + sec + '"><span class="n">' + n + '</span><span>' + esc(label) + '</span></a></li>'; };
    document.getElementById('menu-body').innerHTML =
      '<ol class="extra top-link">' + mi('', 'home', '⌂', t('home')) + mi('enciclopedia', 'enciclopedia', '▤', t('enc')) +
      (isMember() ? '<li class="has-kids sq-menu"><a href="#esquadra" data-sec="esquadra-top"><span class="n">⚑</span><span>' + esc(t('sq_my')) + '</span></a><ol class="sub">' +
        [['esquadra', 'members'], ['esquadra-assistencia', 'sq_attend'], ['esquadra-esdeveniments', 'sq_events']].map(function (x) {
          return '<li><a href="#' + x[0] + '" data-sec="' + x[0] + '"><span>' + esc(t(x[1])) + '</span></a></li>';
        }).join('') + '</ol></li>' : '') +
      mi('depot', 'depot', '▦', L((S.site.depot || {}).title) || t('depot')) +
      (dpCanEdit() ? mi('depot-tauler', 'depot-tauler', '·', t('dp_mine') + (dpPendingN() ? ' (' + dpPendingN() + ')' : '')) : '') +
      (isMember() ? mi('depot-comandes', 'depot-comandes', '·', t('dp_my_orders')) : '') +
      (isMember() ? mi('simulator', 'simulator', '▶', L((S.site.simulator || {}).title) || t('sim_title')) : '') + '</ol>' +
      '<p>' + esc(t('enc')) + ' · ' + esc(t('index')) + '</p><ol class="menu-items">' + S.children[''].map(nav).join('') + '</ol>' +
      '<ol class="extra">' + mi('regulacions', 'regulacions', '§', L((S.site.regs || {}).title) || t('regs_page')) +
      mi('decisions', 'decisions', '·', L((S.site.decisions || {}).title) || t('decisions')) +
      mi('fonts', 'fonts', '·', L((S.site.fonts || {}).title) || t('sources')) +
      (isAdmin() ? mi('nova', 'nova', '+', t('new_page')) : '') + '</ol>';

    var acct = document.getElementById('acct'), dark = isDark();
    if (!S.session) {
      acct.innerHTML = '<button type="button" class="btn-ghost theme-ico" data-act="theme" role="switch" aria-checked="' + dark + '" aria-label="' + esc(t('dark_mode')) + '" title="' + esc(t('dark_mode')) + '">' + (dark ? '☀' : '☾') + '</button>' +
        '<button type="button" class="btn-ghost" data-act="login">' + esc(t('login')) + '</button>';
    } else {
      var who = S.profile ? (S.profile.nom_guerre || S.profile.first_name || S.session.user.email) : S.session.user.email;
      acct.innerHTML = '<span id="bell-wrap" class="bell-wrap"></span><details class="acct-menu"><summary class="btn-ghost"><span class="acct-ico" aria-hidden="true"></span>' + esc(who) + '</summary><div class="acct-pop">' +
        '<a href="#compte">' + esc(t('account')) + '</a>' +
        (isAdmin() ? '<a href="#gestio">' + esc(t('admin')) + '</a>' : '') +
        '<button type="button" class="theme-tog" data-act="theme" role="switch" aria-checked="' + dark + '"><span>' + esc(t('dark_mode')) + '</span><span class="sw" aria-hidden="true"></span></button>' +
        '<button type="button" data-act="logout">' + esc(t('logout')) + '</button></div></details>';
      drawBell();
    }
    var bar = document.getElementById('editbar');
    bar.hidden = !S.edit || !S.draft;
    if (!bar.hidden) {
      bar.querySelector('.eb-title').textContent = t('editing');
      bar.querySelector('.eb-lang').textContent = t('editing_lang');
      bar.querySelector('[data-act="save"]').textContent = t('save');
      bar.querySelector('[data-act="discard"]').textContent = t('discard');
      Array.prototype.forEach.call(bar.querySelectorAll('[data-cmd]'), function (b) { b.title = t(b.getAttribute('data-tip')); b.setAttribute('aria-label', b.title); });
    }
    document.body.classList.toggle('editing', !!(S.edit && S.draft));
  }

  /* ------------------------------------------------------------------ routing */
  function routeId() { return (decodeURIComponent((location.hash || '').replace(/^#/, '')) || 'home').split('~')[0]; }
  function routeAnchor() { var h = decodeURIComponent((location.hash || '').replace(/^#/, '')); return h.indexOf('~') > -1 ? h.slice(h.indexOf('~') + 1) : ''; }
  var SPECIAL = { home: 1, enciclopedia: 1, decisions: 1, fonts: 1, regulacions: 1, simulator: 1, depot: 1, 'depot-tauler': 1, registre: 1, compte: 1, gestio: 1, nova: 1, contrasenya: 1 };

  function draftKeyFor(id) { if (isDpCat(id)) return 'depot'; if (isDepotRoute(id)) return null; var blk = { home: 1, enciclopedia: 1, decisions: 1, fonts: 1, simulator: 1, regulacions: 1 }; if (SPECIAL[id] && !blk[id]) return null; return S.byId[id] || blk[id] ? id : null; }
  function makeDraft(id) {
    S.draftKey = id; S.dirty = false; S.prefilled = [];
    if (S.byId[id]) {
      var pg = clone(S.byId[id]);
      var pr = clone(S.priv[id] || {});
      pr.narr = pr.narr || { ca: '' }; pr.evid = pr.evid || { ca: '' }; pr.regs = pr.regs || []; pr.groups = groupsOf(pr); delete pr.figs; delete pr.wide; pr.downloads = pr.downloads || [];
      var c = pg.content = pg.content || {};
      ['h2', 'lead'].forEach(function (k) { c[k] = c[k] || { ca: '' }; });
      ['std', 'just'].forEach(function (k) { pr[k] = pr[k] || { ca: '' }; });
      ['desc', 'parts', 'info', 'gaps'].forEach(function (k) { c[k] = c[k] || { ca: [] }; });
      S.draft = { page: pg, priv: pr };
    } else {
      S.draft = { site: clone(S.site) };
      var s = S.draft.site;
      s.home = s.home || {}; ['eyebrow', 'h1', 'lead1', 'lead2', 'lead3', 'crit', 'platecap'].forEach(function (k) { s.home[k] = s.home[k] || { ca: '' }; });
      ['decisions', 'fonts', 'simulator'].forEach(function (k) { s[k] = s[k] || {}; s[k].title = s[k].title || { ca: '' }; s[k].html = s[k].html || { ca: '' }; });
      s.regs = s.regs || {}; ['title', 'intro_r', 'intro_i'].forEach(function (k) { s.regs[k] = s.regs[k] || { ca: '' }; });
      s.depot = s.depot || {}; ['title', 'intro'].forEach(function (k) { s.depot[k] = s.depot[k] || { ca: '' }; });
      delete s.depot.depots; delete s.depot.items;
      if (id === 'depot') S.draft.dep = clone(S.depot);
    }
    prefillLang();
  }
  // a language with no text yet is pre-filled from English (or Catalan) so it can be edited in place
  function prefillLang() {
    if (!S.draft) return;
    (function walk(o, path) {
      if (!o || typeof o !== 'object') return;
      if (isLangDict(o)) {
        if (!has(o[S.lang])) {
          var src = has(o.en) ? 'en' : has(o.ca) ? 'ca' : null;
          if (src && src !== S.lang) { o[S.lang] = clone(o[src]); S.prefilled.push(path + '.' + S.lang); }
        }
        return;
      }
      for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k) && k !== 'diagram') walk(o[k], path ? path + '.' + k : k);
    })(S.draft, '');
  }
  function pruneFallbacks() {
    S.prefilled.forEach(function (path) {
      var p = path.split('.'), lang = p.pop(), dict = getPath(S.draft, p.join('.'));
      if (!dict) return;
      var v = JSON.stringify(dict[lang]);
      if (v === JSON.stringify(dict.en) && lang !== 'en' || v === JSON.stringify(dict.ca) && lang !== 'ca') delete dict[lang];
    });
    S.prefilled = [];
  }
  function syncDraft() {
    if (!S.draft) return;
    Array.prototype.forEach.call(main.querySelectorAll('[data-path]'), function (el) {
      var path = el.getAttribute('data-path'), v;
      if (el.isContentEditable && el.hasAttribute('data-paras')) {
        // one box for the whole description, stored as a list of paragraphs
        var box = el.cloneNode(true);
        Array.prototype.forEach.call(box.querySelectorAll('figure[data-fig]'), function (f) { var m = document.createElement('p'); m.textContent = '[[fig:' + f.getAttribute('data-fig') + ']]'; f.parentNode.replaceChild(m, f); });
        v = clean(box.innerHTML).replace(/<\/(p|div)>/gi, '\u0001').replace(/<(p|div)(\s[^>]*)?>/gi, '').replace(/(<br\s*\/?>\s*){2,}/gi, '\u0001')
          .split('\u0001').map(function (x) { return x.replace(/^(\s|&nbsp;|<br\s*\/?>)+|(\s|&nbsp;|<br\s*\/?>)+$/gi, ''); }).filter(function (x) { return plain(x); });
      } else if (el.isContentEditable) {
        v = clean(el.innerHTML).replace(/(<br\s*\/?>|\s|&nbsp;)+$/i, '');
        if (el.hasAttribute('data-single')) v = v.replace(/<br\s*\/?>/gi, ' ');
        if (!plain(v) && !/<img/i.test(v)) v = '';
      } else if (el.type === 'checkbox') v = el.checked;
      else if (el.type === 'number') v = parseInt(el.value, 10) || 0;
      else v = el.value;
      if (el.hasAttribute('data-csv')) v = String(v).split(',').map(function (x) { return x.trim(); }).filter(Boolean);
      setPath(S.draft, path, v);
    });
  }
  function leaveEditOk() {
    if (isBusy()) return window.confirm(t('busy_leave'));
    if (S.edit && S.dirty) return window.confirm(t('unsaved'));
    return true;
  }

  var lastRoute = null;
  function route() {
    var id = routeId(), anc = routeAnchor();
    var keepDraft = !!(lastRoute && ((isDpCat(lastRoute) && isDpCat(id)) || (S.dpCarry && isDpCat(id))));
    S.dpCarry = false;
    if (lastRoute && id !== lastRoute && !keepDraft && S.edit && S.dirty && !window.confirm(t('unsaved'))) {
      history.replaceState(null, '', '#' + (lastRoute === 'home' ? '' : lastRoute));
      return;
    }
    if (lastRoute !== id && !keepDraft) { S.draft = null; S.dirty = false; }
    if (isDepotRoute(id) && !isDpCat(id)) S.edit = false; // the work pages save as you go
    var changed = lastRoute !== id;
    lastRoute = id;
    render();
    if (changed) {
      window.scrollTo(0, 0);
      var h = main.querySelector('h1,h2'); if (h) h.focus({ preventScroll: true });
    }
    var target = anc && document.getElementById(anc);
    if (target) { if (target.tagName === 'DETAILS') target.open = true; window.scrollTo(0, target.getBoundingClientRect().top + window.scrollY - 90); }
  }

  // labelled diagrams kept as SVG files (content.dg) are fetched once and inlined so their language labels follow the page
  var DG = {};
  function loadDiagrams() {
    Array.prototype.forEach.call(main.querySelectorAll('figure[data-dg]'), function (fig) {
      var src = fig.getAttribute('data-dg');
      var put = function (t) { if (fig.isConnected) fig.innerHTML = clean(t); };
      if (DG[src]) { put(DG[src]); return; }
      fetch(src + '?v=' + (window.ASSET_V || '')).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) { if (t) { DG[src] = t; put(t); } }).catch(function () {});
    });
  }
  // the gaiter pattern generator (gaiters.js) is only fetched when a page actually contains it
  var gaitersAsked = false;
  function loadGaiters() {
    if (gaitersAsked || window.GaiterPattern || !main.querySelector('[data-pgen]')) return;
    gaitersAsked = true;
    var sc = document.createElement('script');
    sc.src = 'gaiters.js?v=' + encodeURIComponent(window.ASSET_V || '');
    sc.onerror = function () { gaitersAsked = false; };
    document.body.appendChild(sc);
  }
  function setBarH() { var b = document.querySelector('.bar'); if (b) document.documentElement.style.setProperty('--barh', b.offsetHeight + 'px'); }
  window.addEventListener('resize', setBarH);
  function render() {
    if (!S.ready) return;
    var id = routeId();
    if (S.edit && (isAdmin() || (isDepotRoute(id) && dpCanEdit()))) {
      var key = draftKeyFor(id);
      if (key && (!S.draft || S.draftKey !== key)) makeDraft(key);
      if (!key) S.draft = null;
    } else { S.draft = null; }
    document.body.classList.remove('sim-fit');
    renderChrome();
    var html;
    if (id === 'home') html = homeView();
    else if (id === 'enciclopedia') html = encView();
    else if (id === 'decisions' || id === 'fonts') html = blockView(id);
    else if (id === 'regulacions') html = regsAllView();
    else if (isDepotRoute(id)) html = depotView(id);
    else if (id === 'simulator' && isMember()) html = simulatorView();
    else if (id === 'registre') { html = homeView(); setTimeout(function () { history.replaceState(null, '', location.pathname); openRegister(); }, 0); }
    else if (id === 'compte') html = accountView();
    else if (id === 'gestio') html = adminView();
    else if (SQ_ROUTES[id]) html = squadView(id);
    else if (id === 'nova') html = newPageView();
    else if (id === 'contrasenya') html = newPasswordView();
    else if (S.byId[id]) html = isSection(id) ? sectionView(id) : pageView(id);
    else html = '<section class="view"><h2 class="page-title" tabindex="-1">' + esc(t('not_found')) + '</h2><p><a href="#">' + esc(t('home')) + '</a></p></section>';
    main.innerHTML = html;
    setBarH();
    loadDiagrams();
    loadGaiters();
    hubCarousel();
    Array.prototype.forEach.call(document.querySelectorAll('#menu-body a[data-sec]'), function (a) {
      var on = a.getAttribute('data-sec') === (isDpCat(id) ? 'depot' : id === 'depot-comandes' || id === 'depot-cistella' ? 'depot-comandes' : isDepotRoute(id) ? 'depot-tauler' : id);
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    fillPrivateImages();
    fillEditMeta();
    cmMount(id);
    if (id === 'gestio' && isAdmin()) loadMembers();
    if (SQ_ROUTES[id] && isMember()) loadSquad();
    if (id === 'depot') dpFilter();
    document.title = (S.byId[id] ? (S.byId[id].name + ' · ') : '') + '9e Légère';
  }

  /* ------------------------------------------------------------------ views: home and text blocks */
  var HOME_THUMB = { equipement: 'img/home_uniforme.jpg', 'petit-equipement': 'img/home_petit.jpg', entretien: 'img/home_entretien.jpg', regs: 'img/home_regles.jpg' };
  function encView() {
    var site = S.edit && S.draft && S.draft.site ? S.draft.site : S.site;
    var h = site.home || {};
    var P = function (k) { return 'site.home.' + k + '.' + S.lang; };
    var V = function (k) { return S.edit ? (h[k] || {})[S.lang] : L(h[k]); };
    var row = homeRow;
    function secCard(id) {
      var p = S.byId[id], c = p.content || {}, kids = (S.children[id] || []), items = sectionItems(id);
      var th = HOME_THUMB[id];
      return '<li class="hsec-card"><a class="hsec-main" href="#' + id + '">' + (th ? '<img class="hsec-img" src="' + th + '" alt="" loading="lazy">' : '') + '<span class="hsec-title">' + clean(L(c.h2) || p.name) + '</span>' +
        '<span class="hsec-lead">' + esc(plain(L(c.lead))) + '</span><span class="hsec-n">' + esc(t('n_items').replace('{n}', items.length)) + '</span></a>' +
        (kids.length ? '<p class="hsec-kids">' + kids.map(tlink).join('') + '</p>' : '') + '</li>';
    }
    function regsCard() {
      var rt = L((S.site.regs || {}).title) || t('regs_page');
      return '<li class="hsec-card"><a class="hsec-main" href="#regulacions"><img class="hsec-img" src="' + HOME_THUMB.regs + '" alt="" loading="lazy"><span class="hsec-title">' + esc(plain(rt)) + '</span>' +
        '<span class="hsec-lead">' + esc(t('regs_card_lead')) + '</span></a></li>';
    }
    var tops = S.children[''], secs = tops.filter(isSection), loose = tops.filter(function (x) { return !isSection(x); });
    var plate = h.plate || 'img/lamina_9e_1809.webp';
    if (plate === 'img/lamina_9e_1809.png') plate = 'img/lamina_9e_1809.webp';
    function ab(n, extra) {
      return '<article class="about-card"><span class="about-n" aria-hidden="true">' + ('0' + n) + '</span>' +
        F(P('ab' + n + '_t'), V('ab' + n + '_t'), 'h3', '', { raw: 1, single: 1 }) + F(P('ab' + n + '_p'), V('ab' + n + '_p'), 'p', '', { raw: 1 }) + (extra || '') + '</article>';
    }
    var lock = '<span class="lock" aria-hidden="true">🔒</span>';
    var tabsStrip = '<p class="about-tabs">' + ['sum', 'parts', 'reg', 'evid', 'model9', 'dl'].map(function (k) {
      return '<span class="about-tab' + (LOCKED[k] ? ' priv' : '') + '">' + esc(t('t_' + k)) + (LOCKED[k] ? lock : '') + '</span>';
    }).join('') + '</p>';
    var decLink = '<p class="about-link"><a class="tlink" href="#decisions">' + esc(L((S.site.decisions || {}).title) || t('decisions')) + '</a></p>';
    var srcLink = '<p class="about-link"><a class="tlink" href="#fonts">' + esc(L((S.site.fonts || {}).title) || t('sources')) + '</a> <a class="tlink" href="#regulacions">' + esc(L((S.site.regs || {}).title) || t('regs_page')) + '</a></p>';
    var chips = '<p class="about-tabs">' + chip('proposed') + chip('pending') + '<span class="sq-chip gaps">' + esc(t('t_gaps')) + '</span></p>';
    return '<section class="view home enc" data-view="enciclopedia"><p class="crumb"><a href="#">' + esc(t('home')) + '</a> <span aria-hidden="true">/</span> ' + esc(t('enc')) + '</p>' +
      '<header class="home-hero">' + '<span class="mark mark-lg" aria-hidden="true"></span>' +
      F(P('eyebrow'), V('eyebrow'), 'div', 'eyebrow', { raw: 1, single: 1 }) +
      '<div class="piece-head">' + F(P('h1'), V('h1'), 'h1', '', { raw: 1, single: 1, attr: ' tabindex="-1"' }) + penBtn() + '</div>' +
      F(P('lead1'), V('lead1'), 'p', 'lead', { raw: 1 }) + '</header>' +
      (isAdmin() && !S.pages.length ? '<div class="locked empty-db"><div><strong>' + esc(t('empty_db_t')) + '</strong><p>' + esc(t('empty_db_p')) + '</p><p class="locked-actions"><a class="btn" href="#gestio">' + esc(t('admin')) + '</a></p></div></div>' :
      (secs.length ? '<div class="grid-head first"><h2>' + esc(t('sections_h')) + '</h2><p class="muted">' + esc(t('sections_hint')) + '</p></div>' +
        '<ul class="hsec">' + secs.map(secCard).join('') + regsCard() + '</ul>' : '') +
      (loose.length ? '<div class="grid-head"><h2>' + esc(t('pieces')) + '</h2><p class="muted">' + esc(t('pieces_hint')) + '</p></div>' +
        '<ul class="hlist">' + loose.map(row).join('') + '</ul>' : '')) +
      '<section class="about" aria-labelledby="about-h">' +
      F(P('about_h'), V('about_h'), 'h2', 'about-h', { raw: 1, single: 1, attr: ' id="about-h"' }) +
      '<div class="about-grid"><div class="about-list">' +
      ab(1, tabsStrip) + ab(2, srcLink) + ab(3) + ab(4, chips + decLink) + ab(5) + '</div>' +
      '<figure class="about-plate"><img src="' + imgSrc(plate) + '" alt="9e Léger soldier, 1807" loading="lazy">' +
      F(P('platecap'), V('platecap'), 'figcaption', '', { raw: 1 }) +
      (S.edit ? '<button type="button" class="btn-small" data-act="img" data-target="site.home.plate">' + esc(t('change_img')) + '</button>' : '') + '</figure>' +
      '</div></section>' +
      (isAdmin() ? '<p class="home-more"><a class="tlink" href="#nova">+ ' + esc(t('new_page')) + '</a></p>' : '') + '</section>';
  }
  /* ------------------------------------------------------------------ home: the group's hub (encyclopedia, squad, depot, simulator) */
  // home hub: hero carousel of the group's own photos, then intro, originals strip, modules, quote
  var HUB_IMG = { enc: 'img/home_uniforme.jpg', sq: 'img/home_entretien.jpg', dp: 'img/home_petit.jpg', sim: 'img/home_regles.jpg' };
  var HUB_SLIDES = ['img/hero/h1.webp', 'img/hero/h2.webp', 'img/hero/h3.webp', 'img/hero/h4.webp', 'img/hero/h5.webp', 'img/hero/h6.webp'];
  var hubTimer = null;
  function hubCarousel() {
    clearInterval(hubTimer);
    var box = document.querySelector('.hx-slides'); if (!box) return;
    var sl = box.querySelectorAll('.hx-slide'), dots = document.querySelectorAll('.hx-dots button'), i = 0;
    function go(n) {
      i = (n + sl.length) % sl.length;
      Array.prototype.forEach.call(sl, function (el, k) { el.classList.toggle('on', k === i); });
      Array.prototype.forEach.call(dots, function (el, k) { el.setAttribute('aria-current', k === i ? 'true' : 'false'); });
    }
    Array.prototype.forEach.call(dots, function (d, k) { d.onclick = function () { go(k); start(); }; });
    function start() {
      clearInterval(hubTimer);
      if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      hubTimer = setInterval(function () { if (!document.body.contains(box)) { clearInterval(hubTimer); return; } if (!document.hidden) go(i + 1); }, 6500);
    }
    start();
  }
  function homeView() {
    var site = S.edit && S.draft && S.draft.site ? S.draft.site : S.site;
    var h = site.home || {};
    var P = function (k) { return 'site.home.' + k + '.' + S.lang; };
    var V = function (k, d) { var v = S.edit ? ((h[k] || {})[S.lang] || L(h[k])) : L(h[k]); return plain(v || '') ? v : esc(t(d)); };
    var tops = S.children[''] || [], secs = tops.filter(isSection);
    var nItems = S.pages.filter(function (p) { return !isSection(p.id); }).length;
    var dp = site.depot || {}, nProd = S.depot.items.length, nDep = S.depot.depots.length;
    var mine = (S.profile && S.profile.esquadra) || '';
    var who = S.profile ? (S.profile.nom_guerre || S.profile.first_name || '') : '';
    var mods = [
      { k: 'enc', href: '#enciclopedia', title: t('enc_full'), desc: t('hub_enc_d'), open: t('hub_enc_go'), stat: t('hub_enc_stat').replace('{n}', nItems).replace('{s}', secs.length) },
      { k: 'sq', href: '#esquadra', members: 1, title: t('sq_my'), desc: t('hub_sq_d'), open: t('hub_sq_go'), stat: mine ? t('hub_sq_stat').replace('{s}', mine) : '' },
      { k: 'dp', href: '#depot', title: plain(L(dp.title)) || t('depot'), desc: t('hub_dp_d'), open: t('hub_dp_go'), stat: nProd ? t('hub_dp_stat').replace('{n}', nProd).replace('{d}', nDep) : '' },
      { k: 'sim', href: '#simulator', members: 1, title: plain(L((S.site.simulator || {}).title)) || t('sim_title'), desc: t('hub_sim_d'), open: t('hub_sim_go') }
    ];
    function mod(o) {
      var locked = o.members && !isMember();
      var pic = '<span class="hm-pic"><img src="' + HUB_IMG[o.k] + '" alt="" width="480" height="320" loading="lazy"></span>';
      return '<li class="hm' + (locked ? ' hm-locked' : '') + '">' +
        (locked ? '<button type="button" class="hm-link" data-act="login">' : '<a class="hm-link" href="' + o.href + '">') + pic +
        '<span class="hm-title">' + esc(o.title) + '</span>' + (locked ? '</button>' : '</a>') +
        '<p class="hm-desc">' + esc(o.desc) + '</p>' +
        (locked ? '<p class="hm-stat">🔒 ' + esc(t('hub_locked')) + '</p><p class="hm-act"><button type="button" class="btn" data-act="login">' + esc(t('hub_login')) + '</button></p>'
          : (o.stat ? '<p class="hm-stat">' + esc(o.stat) + '</p>' : '') + '<p class="hm-act"><a class="tlink" href="' + o.href + '">' + esc(o.open) + ' →</a></p>') + '</li>';
    }
    return '<section class="view hub" data-view="home">' +
      '<header class="hx"><div class="hx-slides" aria-hidden="true">' + HUB_SLIDES.map(function (src, k) {
        return '<div class="hx-slide' + (k ? '' : ' on') + '" style="background-image:url(' + src + ')"></div>'; }).join('') + '</div>' +
      '<div class="hx-in"><span class="hx-badge"><span class="mark" aria-hidden="true"></span></span>' +
      '<div class="piece-head">' + F(P('hub_h1'), V('hub_h1', 'hub_h1'), 'h1', '', { raw: 1, single: 1, attr: ' tabindex="-1"' }) + penBtn() + '</div>' +
      F(P('hub_eyebrow'), V('hub_eyebrow', 'hub_eyebrow'), 'p', 'hx-tag', { raw: 1, single: 1 }) +
      '<nav class="hx-nav" aria-label="' + esc(t('home')) + '">' + mods.map(function (o) {
        return (o.members && !isMember()) ? '' : '<a href="' + o.href + '">' + esc(o.title) + '</a>'; }).join('') + '</nav>' +
      (who && !S.edit ? '<p class="hx-hello">' + esc(t('hub_hello').replace('{n}', who)) + '</p>' : '') + '</div>' +
      '<div class="hx-dots">' + HUB_SLIDES.map(function (x, k) { return '<button type="button" aria-label="' + (k + 1) + '" aria-current="' + (k ? 'false' : 'true') + '"></button>'; }).join('') + '</div></header>' +
      '<div class="hb-mods"><h2>' + esc(t('hub_mods_h')) + '</h2><p class="hb-small">' + esc(t('hub_lead')) + '</p><ul>' + mods.map(mod).join('') + '</ul></div>' +
      '<blockquote class="hb-quote"><p lang="fr">« L’Incomparable »</p><footer>' + esc(t('hub_quote_by')) + '</footer></blockquote>' +
      '<footer class="hb-foot"><span class="mark" aria-hidden="true"></span><span class="hb-foot-n">9<sup>e</sup> Léger</span><span class="hb-foot-s">Demie Brigade Légère · 1976</span></footer></section>';
  }
  function flatItems(ids) { var out = []; ids.forEach(function (x) { out.push(x); out = out.concat(flatItems(S.children[x] || [])); }); return out; }
  /* ------------------------------------------------------------------ edit history: last editor under the title, full list in a dialog */
  S.edits = {};
  function editMeta(id) { return '<div class="edit-meta" id="edit-meta" data-pid="' + esc(id) + '" hidden></div>'; }
  function fmtDate(iso, withTime) {
    try { return new Intl.DateTimeFormat(S.lang, withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' }).format(new Date(iso)); } catch (e) { return String(iso).slice(0, 10); }
  }
  function loadEdits(pid) {
    if (S.edits[pid]) return Promise.resolve(S.edits[pid]);
    try {
      var qb = sb.from('page_edits').select('editor_name,edited_at,fields').eq('page_id', pid).order('edited_at', { ascending: false });
      return (qb.limit ? qb.limit(200) : qb).then(function (r) { S.edits[pid] = q(r) || []; return S.edits[pid]; });
    } catch (e) { return Promise.resolve([]); }
    return sb.from('page_edits').select('editor_name,edited_at,fields').eq('page_id', pid).order('edited_at', { ascending: false }).limit(200)
      .then(function (r) { S.edits[pid] = q(r) || []; return S.edits[pid]; });
  }
  function fillEditMeta() {
    var box = document.getElementById('edit-meta'); if (!box || !sb) return;
    var pid = box.getAttribute('data-pid');
    loadEdits(pid).then(function (rows) {
      if (!rows.length || !document.body.contains(box)) return;
      var last = rows[0], names = [];
      rows.forEach(function (r) { if (names.indexOf(r.editor_name) < 0) names.push(r.editor_name); });
      box.innerHTML = '<span>' + esc(t('edited_by').replace('{who}', last.editor_name).replace('{date}', fmtDate(last.edited_at))) +
        (names.length > 1 ? ' · ' + esc(t('n_editors').replace('{n}', names.length)) : '') + '</span>' +
        '<button type="button" class="link" data-act="edit-history" data-pid="' + esc(pid) + '">' + esc(t('edit_history')) + '</button>';
      box.hidden = false;
    }).catch(function (e) { console.warn(e); });
  }
  function fieldLabel(f) { var k = 'fld_' + f; return I[k] ? t(k) : f; }
  function showEditHistory(pid) {
    var rows = S.edits[pid] || [];
    var dlg = document.getElementById('hist-dlg');
    if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'hist-dlg'; dlg.className = 'dlg hist-dlg'; document.body.appendChild(dlg);
      dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.closest('[data-hist-close]')) dlg.close(); }); }
    var names = {}; rows.forEach(function (r) { names[r.editor_name] = (names[r.editor_name] || 0) + 1; });
    dlg.innerHTML = '<div class="hist-head"><h2>' + esc(t('edit_history')) + '</h2><button type="button" class="lb-close" data-hist-close="1" aria-label="' + esc(t('close')) + '">×</button></div>' +
      '<p class="hist-who">' + Object.keys(names).map(function (n) { return '<span class="hist-chip">' + esc(n) + ' <b>' + names[n] + '</b></span>'; }).join('') + '</p>' +
      '<ol class="hist-list">' + rows.map(function (r) {
        return '<li><time datetime="' + esc(r.edited_at) + '">' + esc(fmtDate(r.edited_at, true)) + '</time><strong>' + esc(r.editor_name) + '</strong>' +
          '<span class="hist-fields">' + (r.fields || []).map(function (f) { return esc(fieldLabel(f)); }).join(', ') + '</span></li>';
      }).join('') + '</ol>';
    dlg.showModal();
  }
  function homeRow(id) {
    var p = S.byId[id], c = p.content || {}, kids = [];
    return '<li class="hrow"><a class="hrow-main" href="#' + id + '">' + (p.card || p.image ? '<img src="' + imgSrc(p.card || p.image) + '" alt="" loading="lazy" width="96" height="72">' : '<span class="img-ph small" aria-hidden="true"></span>') +
      '<span class="hrow-t"><span class="hrow-title">' + clean(L(c.h2) || p.name) + '</span>' +
      '<span class="hrow-fr" lang="fr">' + esc(p.ib || '') + '</span></span></a>' +
      (kids.length ? '<p class="hrow-kids">' + kids.map(tlink).join('') + '</p>' : '') + '</li>';
  }
  // all item pages under a section, sub-sections included
  function sectionItems(id) {
    var out = [];
    (S.children[id] || []).forEach(function (x) { if (isSection(x)) out = out.concat(sectionItems(x)); else { out.push(x); out = out.concat(S.children[x] || []); } });
    return out;
  }
  function crumbHtml(id) {
    var chain = [], par = parentOf(id);
    while (par) { chain.unshift(par); par = parentOf(par); }
    return '<p class="crumb"><a href="#">' + esc(t('home')) + '</a> <span aria-hidden="true">/</span> <a href="#enciclopedia">' + esc(t('enc')) + '</a>' + chain.map(function (x) {
      return ' <span aria-hidden="true">/</span> <a href="#' + x + '">' + esc(plain(L((S.byId[x].content || {}).h2)) || S.byId[x].name) + '</a>';
    }).join('') + ' <span aria-hidden="true">/</span> <span>' + esc(isSection(id) ? (plain(L((S.byId[id].content || {}).h2)) || S.byId[id].name) : S.byId[id].name) + '</span></p>';
  }
  function sectionView(id) {
    var E = S.edit && S.draft && S.draft.page;
    var p = E ? S.draft.page : S.byId[id], c = p.content || {}, lg = S.lang, cp = 'page.content.';
    var V = function (k) { return E ? (c[k] || {})[lg] : L(c[k]); };
    var kids = S.children[id] || [], items = kids.filter(function (x) { return !isSection(x); }), subs = kids.filter(isSection);
    return (E ? settingsHtml(p) : '') + '<section class="view section-view" data-view="' + id + '">' + crumbHtml(id) +
      '<div class="piece-head">' + F(cp + 'h2.' + lg, V('h2'), 'h2', 'page-title', { raw: 1, single: 1, attr: ' tabindex="-1"' }) + penBtn() + '</div>' + editMeta(id) +
      F(cp + 'lead.' + lg, V('lead'), 'p', 'lead', { raw: 1 }) +
      (items.length ? '<ul class="hlist">' + flatItems(items).map(homeRow).join('') + '</ul>' : '') +
      subs.map(function (sid) {
        var sc = S.byId[sid].content || {};
        return '<div class="grid-head sub-sec"><h3><a href="#' + sid + '">' + clean(L(sc.h2) || S.byId[sid].name) + '</a></h3>' +
          (L(sc.lead) ? '<p class="muted">' + esc(plain(L(sc.lead))) + '</p>' : '') + '</div>' +
          '<ul class="hlist">' + flatItems((S.children[sid] || []).filter(function (x) { return !isSection(x); })).map(homeRow).join('') + '</ul>';
      }).join('') + '</section>';
  }
  function blockView(key) {
    var site = S.edit && S.draft && S.draft.site ? S.draft.site : S.site;
    var b = site[key] || {};
    var title = S.edit ? (b.title || {})[S.lang] : (L(b.title) || t(key === 'fonts' ? 'sources' : 'decisions'));
    var body = S.edit ? (b.html || {})[S.lang] : L(b.html);
    return '<section class="view" data-view="' + key + '"><p class="crumb"><a href="#">' + esc(t('home')) + '</a> <span aria-hidden="true">/</span> <a href="#enciclopedia">' + esc(t('enc')) + '</a> <span aria-hidden="true">/</span> ' + esc(plain(L(b.title)) || t(key === 'fonts' ? 'sources' : 'decisions')) + '</p>' +
      '<div class="piece-head">' + F('site.' + key + '.title.' + S.lang, title, 'h2', 'page-title', { raw: 1, single: 1, attr: ' tabindex="-1"' }) + penBtn() + '</div>' +
      '<div class="table-wrap block-' + key + '">' + F('site.' + key + '.html.' + S.lang, body, 'div', 'block-html', { raw: 1 }) + '</div>' +
      (S.edit && key === 'decisions' ? '<button type="button" class="add-btn" data-act="addrow">+ ' + esc(t('add_row')) + '</button>' : '') +
      '</section>';
  }

  /* ------------------------------------------------------------------ Depot: public catalogue of what the 9e depots hold (purchase not built yet)
     Tables (migration 20261204_depot_phase1): depots, depot_keepers, depot_items, depot_stock. Title and intro stay in site.depot.
     In memory: S.depot = { depots:[{id, name, place{}, keepers:[profile ids]}],
       items:[{id, name{}, price (text), desc{}, photos:[url], page, ver, created_by, stock:[{depot, qty (text)}]}] }.
     Editing works on S.draft.dep (a copy) and dpStore() writes the differences back.
     Keepers (depot managers) edit the products and stock of their depots; administrators edit everything.
     "Add to cart" and "Order" are placeholders: they do nothing on purpose. */
  S.depot = { depots: [], items: [] }; S.dpKeep = [];
  function isDepotRoute(id) { return id === 'depot' || String(id).indexOf('depot/') === 0 || String(id).indexOf('depot-') === 0; }
  function dpBuild(rows) {
    var deps = (rows[0] || []).map(function (d) { return { id: d.id, name: d.name || '', place: d.place || {}, keepers: [] }; });
    var stock = rows[2] || [];
    var items = (rows[1] || []).map(function (r) {
      return { id: r.id, name: r.name || {}, price: r.price == null ? '' : String(r.price), desc: r.descr || {}, photos: r.photos || [], page: r.page || '', ver: r.ver || '', created_by: r.created_by || null,
        stock: stock.filter(function (s) { return s.item_id === r.id; }).map(function (s) { return { depot: s.depot_id, qty: s.qty == null ? '' : String(s.qty) }; }) };
    });
    S.depot = { depots: deps, items: items };
    dpAttachKeepers();
  }
  function dpAttachKeepers() {
    S.depot.depots.forEach(function (d) { d.keepers = S.dpKeep.filter(function (k) { return k.depot_id === d.id; }).map(function (k) { return k.profile_id; }); });
  }
  function dpLoadKeepers() {
    if (S.dpUser !== dpMe()) { S.dpUser = dpMe(); S.dpSeller = undefined; S.dpDocs = null; S.sale = null; S.dpOrders = null; S.dec = null; S.cartForm = null; }
    if (!S.session) { S.dpKeep = []; dpAttachKeepers(); return Promise.resolve(); }
    return sb.from('depot_keepers').select('depot_id,profile_id').then(function (r) { S.dpKeep = r.error ? [] : (r.data || []); dpAttachKeepers();
      if (dpIsKeeper() || isAdmin()) return dpLoadOrders(true).catch(function () { S.dpOrders = null; });
    }).catch(function () { S.dpKeep = []; });
  }
  function dpMe() { return S.session ? S.session.user.id : null; }
  // depots the viewer manages (administrators: all of them)
  function dpMine(dd) {
    var deps = (dd || S.depot).depots || [], me = dpMe();
    if (isAdmin()) return deps.map(function (d) { return d.id; });
    if (!me || !isMember()) return [];
    return deps.filter(function (d) { return (d.keepers || []).indexOf(me) > -1; }).map(function (d) { return d.id; });
  }
  function dpIsKeeper() { return isMember() && S.dpKeep.some(function (k) { return k.profile_id === dpMe(); }); }
  function dpCanEdit() { return isAdmin() || dpIsKeeper(); }
  function dpCanItem(it, mine) {
    if (isAdmin()) return true;
    if (!dpIsKeeper()) return false;
    if (it._new || it.created_by === dpMe()) return true;
    return (it.stock || []).some(function (s) { return mine.indexOf(s.depot) > -1; });
  }
  // renders fn() with editing switched off when the viewer may not edit that part
  function dpEd(on, fn) { var e = S.edit; S.edit = !!(e && on); try { return fn(); } finally { S.edit = e; } }
  function dpData() {
    var site = S.edit && S.draft && S.draft.site ? S.draft.site : S.site, base = site.depot || {};
    var dep = S.edit && S.draft && S.draft.dep ? S.draft.dep : S.depot;
    return { title: base.title, intro: base.intro, depots: dep.depots || [], items: dep.items || [] };
  }
  function dpNum(v) { var n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isNaN(n) ? null : n; }
  function dpInt(v) { var n = parseInt(String(v == null ? '' : v), 10); return isNaN(n) ? null : Math.max(0, n); }
  function dpPrice(v) {
    var n = dpNum(v); if (n == null) return '';
    try { return new Intl.NumberFormat(S.lang, { style: 'currency', currency: 'EUR' }).format(n); } catch (e) { return n.toFixed(2) + ' €'; }
  }
  function dpLs(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function dpTop(pid) { var id = pid, n = 0; while (id && parentOf(id) && n++ < 9) id = parentOf(id); return id && S.byId[id] ? id : ''; }
  function dpCatName(top) { var p = S.byId[top]; return p ? (plain(L((p.content || {}).h2)) || p.name || top) : ''; }
  function dpName(it) { return plain(L(it.name)) || ((S.byId[it.page] || {}).name) || t('dp_untitled'); }
  function dpDepot(d, id) { return (d.depots || []).filter(function (x) { return x.id === id; })[0] || null; }
  function dpDepName(dep) { return dep ? (plain(dep.name) || '—') : '—'; }
  function dpNewId(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
  // availability: rows without a quantity count as "available, number not given"
  function dpAvail(d, it) {
    var rows = (it.stock || []).filter(function (s) { return s.depot && dpDepot(d, s.depot); });
    if (!rows.length) return { cls: 'tbc', txt: t('dp_tbc'), deps: [] };
    var on = rows.filter(function (s) { var n = dpNum(s.qty); return n == null || n > 0; });
    if (!on.length) return { cls: 'out', txt: t('dp_out'), deps: [] };
    var ids = on.map(function (s) { return s.depot; });
    return { cls: 'in', deps: ids, txt: ids.length === 1 ? t('dp_instock_1').replace('{d}', dpDepName(dpDepot(d, ids[0]))) : t('dp_instock_n').replace('{n}', ids.length) };
  }
  function dpVersions(pid) {
    var p = S.byId[pid]; if (!p) return [];
    var pr = S.priv && S.priv[pid];
    if (pr && pr.versions && pr.versions.length) return pr.versions;
    var c = p.content || {};
    return (c.versions && c.versions.length) ? c.versions : (c.pats || []);
  }
  function dpVer(it) {
    var vs = dpVersions(it.page); if (!vs.length) return null;
    var pick = null;
    if (it.ver) vs.forEach(function (v) { if (!pick && String(v.year) === String(it.ver)) pick = v; });
    if (!pick) vs.forEach(function (v) { if (!pick && v.nine) pick = v; });
    return pick || vs[vs.length - 1];
  }
  function dpThumb(src, cls) {
    return src ? '<img class="' + cls + '" src="' + imgSrc(src) + '" alt="" loading="lazy">' : '<span class="img-ph ' + cls + '" aria-hidden="true"></span>';
  }
  function dpItemImg(it) { var p = S.byId[it.page]; return (it.photos || [])[0] || (p ? (p.card || p.image) : ''); }
  function dpPen() { return dpCanEdit() ? penBtn(true) : ''; }
  function dpCrumb(d, tail) {
    return '<p class="crumb"><a href="#">' + esc(t('home')) + '</a> <span aria-hidden="true">/</span> ' +
      (tail ? '<a href="#depot">' + esc(plain(L(d.title)) || t('depot')) + '</a> <span aria-hidden="true">/</span> ' + esc(tail) : esc(plain(L(d.title)) || t('depot'))) + '</p>';
  }
  function dpMineLink() { return dpCanEdit() ? '<a class="btn-ghost dp-mine-l" href="#depot-tauler">' + esc(t('dp_mine')) + '</a>' : ''; }

  function depotView(id) {
    var d = dpData();
    if (!isDpCat(id)) return depotWorkView(id);
    if (id !== 'depot') return depotItemView(d, id.slice(6));
    var E = S.edit, lg = S.lang, items = d.items, deps = d.depots, admin = isAdmin();
    var st = S.dp = S.dp || { q: '', cat: '', dep: '', sort: 'name', view: dpLs('9e-depot-view') === 'list' ? 'list' : 'grid' };
    var title = E && admin ? (d.title || {})[lg] : (L(d.title) || t('depot'));
    var intro = E && admin ? (d.intro || {})[lg] : (L(d.intro) || t('dp_intro_def'));
    var cats = {};
    items.forEach(function (it) { var c = dpTop(it.page); if (c) cats[c] = dpCatName(c); });
    var list = items.map(function (it, i) { return { it: it, i: i, name: dpName(it), price: dpNum(it.price) }; });
    list.sort(function (a, b) {
      if (st.sort === 'pa' || st.sort === 'pd') {
        var x = a.price == null ? Infinity : a.price, y = b.price == null ? Infinity : b.price;
        if (x !== y) return st.sort === 'pa' ? x - y : (y === Infinity ? -1 : x === Infinity ? 1 : y - x);
      }
      return a.name.localeCompare(b.name, lg);
    });
    var opt = function (v, label, cur) { return '<option value="' + esc(v) + '"' + (v === cur ? ' selected' : '') + '>' + esc(label) + '</option>'; };
    var tools = '<div class="dp-tools"><form class="dp-search" role="search" onsubmit="return false"><input type="search" class="dp-q" value="' + esc(st.q) + '" autocomplete="off" placeholder="' + esc(t('dp_search')) + '" aria-label="' + esc(t('dp_search')) + '"></form>' +
      '<select class="dp-f" data-k="cat" aria-label="' + esc(t('dp_cat')) + '">' + opt('', t('dp_all_cats'), st.cat) + Object.keys(cats).map(function (k) { return opt(k, cats[k], st.cat); }).join('') + '</select>' +
      (deps.length ? '<select class="dp-f" data-k="dep" aria-label="' + esc(t('dp_depot')) + '">' + opt('', t('dp_all_deps'), st.dep) + deps.map(function (x) { return opt(x.id, dpDepName(x), st.dep); }).join('') + '</select>' : '') +
      '<select class="dp-f" data-k="sort" aria-label="' + esc(t('dp_sort')) + '">' + opt('name', t('dp_sort_name'), st.sort) + opt('pa', t('dp_sort_pa'), st.sort) + opt('pd', t('dp_sort_pd'), st.sort) + '</select>' +
      '<span class="dp-views" role="group" aria-label="' + esc(t('dp_view')) + '">' +
        '<button type="button" class="dp-vbtn" data-act="dp-view" data-v="grid" aria-pressed="' + (st.view === 'grid') + '" title="' + esc(t('dp_grid')) + '"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg><span>' + esc(t('dp_grid')) + '</span></button>' +
        '<button type="button" class="dp-vbtn" data-act="dp-view" data-v="list" aria-pressed="' + (st.view === 'list') + '" title="' + esc(t('dp_list')) + '"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 6h3M10 6h10M4 12h3M10 12h10M4 18h3M10 18h10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><span>' + esc(t('dp_list')) + '</span></button>' +
      '</span><span class="dp-count muted" aria-live="polite"></span></div>';
    var cards = list.map(function (x) {
      var it = x.it, av = dpAvail(d, it), top = dpTop(it.page), href = '#depot/' + encodeURIComponent(it.id);
      var txt = foldText([x.name, plain(L(it.desc)), cats[top] || '', (S.byId[it.page] || {}).name || ''].join(' '));
      return '<li class="dp-card" data-txt="' + esc(txt) + '" data-cat="' + esc(top) + '" data-deps="' + esc(av.deps.join(' ')) + '">' +
        '<a class="dp-link" href="' + href + '">' + dpThumb(dpItemImg(it), 'dp-img') + '</a>' +
        '<div class="dp-body"><a class="dp-name" href="' + href + '">' + esc(x.name) + '</a>' +
        (top ? '<span class="dp-cat">' + esc(cats[top]) + '</span>' : '') +
        '<span class="dp-av ' + av.cls + '">' + esc(av.txt) + '</span></div>' +
        '<div class="dp-buy"><span class="dp-price">' + esc(dpPrice(it.price) || t('dp_noprice')) + '</span>' +
        '<button type="button" class="btn dp-cart" data-act="dp-cart" data-item="' + esc(it.id) + '"' + (av.deps.length ? '' : ' disabled') + '>' + esc(t('dp_cart')) + '</button></div></li>';
    }).join('');
    var depEd = E && admin ? depotsEditor(deps) : '';
    return '<section class="view depot" data-view="depot">' + dpCrumb(d) +
      '<div class="piece-head">' + dpEd(admin, function () { return F('site.depot.title.' + lg, title, 'h2', 'page-title', { raw: 1, single: 1, attr: ' tabindex="-1"' }); }) + dpPen() + dpMineLink() + dpBuyerLinks() + '</div>' +
      dpEd(admin, function () { return F('site.depot.intro.' + lg, intro, 'div', 'dp-intro', { raw: 1, ph: t('dp_intro_def') }); }) +
      depEd +
      (E && dpCanEdit() ? '<p><button type="button" class="btn" data-act="dp-new">+ ' + esc(t('dp_new')) + '</button></p>' : '') +
      (items.length ? tools + '<ul class="dp-items dp-' + st.view + '">' + cards + '</ul><p class="dp-none muted" hidden>' + esc(t('dp_none')) + '</p>'
        : '<p class="muted">' + esc(t('dp_empty')) + '</p>') +
      '</section>';
  }
  // administrators: depots with their name, location and keepers
  function depotsEditor(deps) {
    var lg = S.lang, dir = S.dir || [];
    if (!S.dir) loadDir().then(function () { if (S.edit && routeId() === 'depot') { syncDraft(); keepScroll(render); } }).catch(function () {});
    var nm = function (pid) { var m = dir.filter(function (x) { return x.id === pid; })[0]; return m ? dirName(m) : '…'; };
    return '<section class="dp-deps-ed"><h3 class="sum-h">' + esc(t('dp_depots_h')) + '</h3><p class="muted">' + esc(t('dp_keepers_hint')) + '</p><table class="dp-stock"><thead><tr><th>' + esc(t('dp_depot_name')) + '</th><th>' + esc(t('dp_place')) + '</th><th>' + esc(t('dp_keepers')) + '</th><th></th></tr></thead><tbody>' +
      deps.map(function (x, j) {
        var p = 'dep.depots.' + j, ks = x.keepers || [];
        var sorted = dir.slice().sort(function (a, b) { return dirName(a).localeCompare(dirName(b), lg); });
        return '<tr><td><input type="text" data-path="' + p + '.name" value="' + esc(x.name || '') + '" placeholder="' + esc(t('dp_depot_name')) + '"></td><td>' +
          F(p + '.place.' + lg, (x.place || {})[lg], 'span', 'dp-place-ed', { raw: 1, single: 1, ph: t('dp_place') }) + '</td><td>' +
          '<details class="dp-kpick"><summary class="btn-small">' + esc(ks.length ? ks.map(nm).join(', ') : t('dp_keepers_none')) + '</summary><div class="acct-pop dp-kpop">' +
            (sorted.length ? sorted.map(function (m) {
              return '<label><input type="checkbox" class="dp-kp" data-j="' + j + '" data-pid="' + esc(m.id) + '"' + (ks.indexOf(m.id) > -1 ? ' checked' : '') + '> ' + esc(dirName(m)) + '</label>';
            }).join('') : '<p class="muted">' + esc(t('loading')) + '</p>') + '</div></details></td><td>' + listBtns('dep.depots', j) + '</td></tr>';
      }).join('') + '</tbody></table>' + addBtn('dep.depots', 'depot', 'dp_add_depot') + '</section>';
  }
  function dpFilter() {
    var box = main.querySelector('.dp-items'); if (!box) return;
    var st = S.dp || {}, words = foldText(st.q).trim().split(/\s+/).filter(Boolean), n = 0;
    Array.prototype.forEach.call(box.children, function (li) {
      var ok = words.every(function (w) { return li.getAttribute('data-txt').indexOf(w) > -1; }) &&
        (!st.cat || li.getAttribute('data-cat') === st.cat) &&
        (!st.dep || (' ' + li.getAttribute('data-deps') + ' ').indexOf(' ' + st.dep + ' ') > -1);
      li.hidden = !ok; if (ok) n++;
    });
    var c = main.querySelector('.dp-count'); if (c) c.textContent = t('dp_n').replace('{n}', n);
    var e = main.querySelector('.dp-none'); if (e) e.hidden = n > 0;
  }

  function depotItemView(d, iid) {
    var items = d.items, i = -1;
    items.forEach(function (x, k) { if (x.id === iid) i = k; });
    if (i < 0) return '<section class="view">' + dpCrumb(d, t('not_found')) + '<h2 class="page-title" tabindex="-1">' + esc(t('not_found')) + '</h2><p><a href="#depot">' + esc(t('dp_back')) + '</a></p></section>';
    var it = items[i], mine = dpMine(d), can = dpCanItem(it, mine);
    return dpEd(can, function () { return depotItemInner(d, it, i, mine); });
  }
  function depotItemInner(d, it, i, mine) {
    var E = S.edit, lg = S.lang, P = 'dep.items.' + i, pg = S.byId[it.page], deps = d.depots;
    var name = dpName(it), av = dpAvail(d, it), top = dpTop(it.page), photos = it.photos || [];
    // gallery: the product photos, or the guide picture when there are none
    var pics = photos.length ? photos : (pg && (pg.image || pg.card) ? [pg.image || pg.card] : []);
    var gal = '<div class="dp-gal">' + (pics.length ? '<figure class="dp-main"><img id="dp-main" src="' + imgSrc(pics[0]) + '" alt="' + esc(name) + '"></figure>' : '<span class="img-ph dp-main" aria-hidden="true"></span>') +
      (pics.length > 1 && !E ? '<div class="dp-thumbs">' + pics.map(function (src, k) {
        return '<button type="button" class="dp-th" data-act="dp-pic" data-src="' + esc(src) + '"' + (k === 0 ? ' aria-current="true"' : '') + ' aria-label="' + esc(t('dp_photo_n').replace('{n}', k + 1)) + '"><img src="' + imgSrc(src) + '" alt="" loading="lazy"></button>';
      }).join('') + '</div>' : '');
    if (E) {
      gal += '<div class="dp-ph-ed"><p class="dp-lbl">' + esc(t('dp_photos')) + '</p><ol class="dp-ph-list">' + photos.map(function (src, k) {
        return '<li><img src="' + imgSrc(src) + '" alt="">' +
          '<span class="dp-ph-tools"><button type="button" class="mini" data-act="up" data-list="' + P + '.photos" data-i="' + k + '" aria-label="' + esc(t('dp_left')) + '" title="' + esc(t('dp_left')) + '">←</button>' +
          '<button type="button" class="mini" data-act="down" data-list="' + P + '.photos" data-i="' + k + '" aria-label="' + esc(t('dp_right')) + '" title="' + esc(t('dp_right')) + '">→</button>' +
          '<button type="button" class="mini del" data-act="del" data-list="' + P + '.photos" data-i="' + k + '" aria-label="' + esc(t('remove')) + '" title="' + esc(t('remove')) + '">' + BIN + '</button></span></li>';
      }).join('') + '</ol><button type="button" class="add-btn" data-act="dp-photos" data-list="' + P + '.photos">+ ' + esc(t('dp_add_photos')) + '</button></div>';
    }
    gal += '</div>';
    // where it is: one row per depot; keepers edit only the rows of their own depots
    var stock = it.stock || [];
    var known = stock.filter(function (s) { return dpDepot(d, s.depot); });
    var roRow = function (s) {
      var dep = dpDepot(d, s.depot), n = dpNum(s.qty);
      return '<tr class="' + (n === 0 ? 'out' : '') + '"><td>' + esc(dpDepName(dep)) + '</td><td>' + esc(plain(L(dep.place))) + '</td><td>' + (n == null ? '—' : esc(n === 0 ? t('dp_out') : n)) + '</td>' + (E ? '<td></td>' : '') + '</tr>';
    };
    var where = E
      ? '<table class="dp-stock"><thead><tr><th>' + esc(t('dp_depot')) + '</th><th>' + esc(t('dp_place')) + '</th><th>' + esc(t('dp_units')) + '</th><th></th></tr></thead><tbody>' + stock.map(function (s, j) {
          if (s.depot && dpDepot(d, s.depot) && mine.indexOf(s.depot) < 0) return roRow(s);
          var sp = P + '.stock.' + j, dep = dpDepot(d, s.depot);
          return '<tr><td><select data-path="' + sp + '.depot"><option value="">—</option>' + deps.filter(function (x) { return mine.indexOf(x.id) > -1; }).map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === s.depot ? ' selected' : '') + '>' + esc(dpDepName(x)) + '</option>'; }).join('') + '</select></td>' +
            '<td>' + esc(dep ? plain(L(dep.place)) : '') + '</td><td><input type="text" inputmode="numeric" size="5" data-path="' + sp + '.qty" value="' + esc(s.qty == null ? '' : s.qty) + '" placeholder="?"></td><td>' + listBtns(P + '.stock', j) + '</td></tr>';
        }).join('') + '</tbody></table>' + (mine.length ? addBtn(P + '.stock', 'dpstock', 'dp_add_stock') : '') + (deps.length ? '' : '<p class="muted">' + esc(t('dp_no_deps')) + '</p>')
      : (known.length ? '<table class="dp-stock"><thead><tr><th>' + esc(t('dp_depot')) + '</th><th>' + esc(t('dp_place')) + '</th><th>' + esc(t('dp_units')) + '</th></tr></thead><tbody>' + known.map(roRow).join('') + '</tbody></table>'
        : '<p class="muted">' + esc(t('dp_tbc')) + '</p>');
    var pageOpts = S.order.filter(function (x) { return !isSection(x); }).map(function (x) { return S.byId[x]; })
      .sort(function (a, b) { return String(a.name).localeCompare(String(b.name), lg); });
    var vs = dpVersions(it.page);
    var info = '<div class="dp-info"><div class="piece-head">' + F(P + '.name.' + lg, E ? (it.name || {})[lg] : name, 'h2', 'page-title dp-title', { raw: 1, single: 1, ph: t('dp_name_ph'), attr: ' tabindex="-1"' }) + dpPen() + '</div>' +
      (top ? '<p class="dp-cat">' + esc(dpCatName(top)) + '</p>' : '') +
      (E ? '<label class="dp-fld"><span>' + esc(t('dp_price')) + ' (€)</span><input type="text" inputmode="decimal" data-path="' + P + '.price" value="' + esc(it.price == null ? '' : it.price) + '"></label>' +
           '<label class="dp-fld"><span>' + esc(t('dp_guide_item')) + '</span><select class="dp-resel" data-path="' + P + '.page"><option value="">' + esc(t('dp_guide_none')) + '</option>' +
             pageOpts.map(function (p) { return '<option value="' + esc(p.id) + '"' + (p.id === it.page ? ' selected' : '') + '>' + esc(p.name || p.id) + '</option>'; }).join('') + '</select></label>' +
           (vs.length ? '<label class="dp-fld"><span>' + esc(t('dp_ver')) + '</span><select class="dp-resel" data-path="' + P + '.ver"><option value="">' + esc(t('dp_ver_def')) + '</option>' +
             vs.map(function (v) { return '<option value="' + esc(v.year) + '"' + (String(v.year) === String(it.ver || '') ? ' selected' : '') + '>' + esc((v.year || '—') + ' · ' + plain(L(v.title))) + (v.nine ? ' (9e)' : '') + '</option>'; }).join('') + '</select></label>' : '')
         : '<p class="dp-price big">' + esc(dpPrice(it.price) || t('dp_noprice')) + '</p>') +
      '<p class="dp-av ' + av.cls + '">' + esc(av.txt) + '</p>' +
      (av.deps.length ? '<div class="dp-buy-box">' + (av.deps.length > 1 ? '<label class="dp-qty-l"><span>' + esc(t('dp_depot')) + '</span><select class="dp-pdep">' + av.deps.map(function (x) { return '<option value="' + esc(x) + '">' + esc(dpDepName(dpDepot(d, x))) + '</option>'; }).join('') + '</select></label>' : '') +
        '<label class="dp-qty-l"><span>' + esc(t('dp_qty')) + '</span><input type="number" class="dp-qty" min="1" value="1"></label>' +
        '<button type="button" class="btn dp-cart" data-act="dp-cart" data-item="' + esc(it.id) + '">' + esc(t('dp_cart')) + '</button>' +
        '<button type="button" class="btn-ghost dp-order" data-act="dp-order" data-item="' + esc(it.id) + '">' + esc(t('dp_order')) + '</button></div>' : '') +
      '<h3 class="sum-h">' + esc(t('dp_where')) + '</h3>' + where +
      (E ? '<p><button type="button" class="btn-danger" data-act="dp-del" data-i="' + i + '">' + esc(t('dp_del')) + '</button></p>' : '') + '</div>';
    var desc = E || plain(L(it.desc)) ? '<section class="dp-sec"><h3 class="sum-h">' + esc(t('dp_desc')) + '</h3>' + F(P + '.desc.' + lg, E ? (it.desc || {})[lg] : L(it.desc), 'div', 'dp-desc', { pid: it.page }) + '</section>' : '';
    return '<section class="view depot-item" data-view="depot">' + dpCrumb(d, name) + (E ? '' : '<p class="dp-toplinks">' + dpBuyerLinks() + '</p>') +
      '<div class="dp-detail">' + gal + info + '</div>' + desc + dpRefHtml(it) + '</section>';
  }
  // what the uniform guide says about the item: the page lead and the pattern the product corresponds to (years, text, measures)
  function dpRefHtml(it) {
    var pg = S.byId[it.page]; if (!pg) return '';
    var c = pg.content || {}, v = dpVer(it), body = '';
    if (L(c.lead)) body += '<p class="dp-ref-lead">' + rich(L(c.lead), pg.id) + '</p>';
    if (v) {
      var sp = LA(v.specs);
      body += '<div class="dp-pat"><p class="dp-pat-h"><span class="dp-lbl">' + esc(t('dp_pattern')) + '</span> <b class="vtl-y">' + esc(v.year || '—') + '</b> ' + esc(plain(L(v.title))) + (v.nine ? ' <span class="nine-b">9e</span>' : '') + '</p>' +
        (L(v.text) ? '<div class="dp-pat-t">' + rich(L(v.text), pg.id) + '</div>' : '') +
        (sp.length ? '<table class="ver-specs">' + sp.map(function (r) { return '<tr><th scope="row">' + clean(r[0]) + '</th><td>' + clean(r[1]) + '</td></tr>'; }).join('') + '</table>' : '') + '</div>';
    }
    if (!v || !L(v.text)) {
      var p0 = LA(c.desc).filter(function (x) { return !/^\[\[fig:/.test(plain(x)); })[0];
      if (p0) body += '<p>' + rich(p0, pg.id) + '</p>';
    }
    return '<section class="dp-sec dp-ref"><h3 class="sum-h">' + esc(t('dp_ref_h')) + '</h3><div class="dp-ref-in">' +
      '<a class="dp-ref-img" href="#' + esc(pg.id) + '">' + dpThumb(pg.card || pg.image, 'dp-ref-pic') + '</a><div>' +
      '<h4 class="dp-ref-t"><a href="#' + esc(pg.id) + '" lang="fr">' + esc(pg.name || pg.id) + '</a></h4>' + body +
      '<p><a class="tlink" href="#' + esc(pg.id) + '">' + esc(t('dp_ref_more')) + '</a></p></div></div></section>';
  }

  // writes the edited copy (S.draft.dep) back to the tables: only what changed, in an order the foreign keys accept
  function dpStore(nd, od) {
    var admin = isAdmin(), jobs = [];
    var run = function (p) { return p.then(q); };
    var same = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };
    var oDep = {}, nDep = {}, oIt = {}, nIt = {};
    od.depots.forEach(function (x) { oDep[x.id] = x; }); nd.depots.forEach(function (x) { nDep[x.id] = x; });
    od.items.forEach(function (x) { oIt[x.id] = x; }); nd.items.forEach(function (x) { nIt[x.id] = x; });
    var chain = Promise.resolve();
    var then = function (fn) { chain = chain.then(fn); };
    if (admin) {
      var depRows = nd.depots.map(function (x, k) { return { id: x.id, name: plain(x.name) || '', place: x.place || {}, sort: k }; })
        .filter(function (r, k) { var o = oDep[r.id]; return !o || o.name !== r.name || !same(o.place || {}, r.place) || od.depots.indexOf(o) !== k; });
      if (depRows.length) then(function () { return run(sb.from('depots').upsert(depRows)); });
      then(function () {
        var ps = [];
        nd.depots.forEach(function (x) {
          var was = (oDep[x.id] || {}).keepers || [], now = x.keepers || [];
          var add = now.filter(function (p) { return was.indexOf(p) < 0; }).map(function (p) { return { depot_id: x.id, profile_id: p }; });
          if (add.length) ps.push(run(sb.from('depot_keepers').insert(add)));
          was.filter(function (p) { return now.indexOf(p) < 0; }).forEach(function (p) { ps.push(run(sb.from('depot_keepers').delete().eq('depot_id', x.id).eq('profile_id', p))); });
        });
        return Promise.all(ps);
      });
    }
    var itRow = function (x, k) { return { id: x.id, name: x.name || {}, price: dpNum(x.price), descr: x.desc || {}, photos: x.photos || [], page: x.page || null, ver: x.ver || '', sort: k }; };
    var itemRows = nd.items.map(itRow).filter(function (r, k) { var o = oIt[r.id]; return !o || !same(itRow(o, od.items.indexOf(o)), r); });
    if (itemRows.length) then(function () { return run(sb.from('depot_items').upsert(itemRows)); });
    then(function () {
      var ps = [];
      nd.items.forEach(function (x) {
        var was = {}, now = {};
        ((oIt[x.id] || {}).stock || []).forEach(function (s) { if (s.depot) was[s.depot] = dpInt(s.qty); });
        (x.stock || []).forEach(function (s) { if (s.depot && nDep[s.depot]) now[s.depot] = dpInt(s.qty); });
        var up = Object.keys(now).filter(function (k) { return !(k in was) || was[k] !== now[k]; }).map(function (k) { return { item_id: x.id, depot_id: k, qty: now[k] }; });
        if (up.length) ps.push(run(sb.from('depot_stock').upsert(up)));
        Object.keys(was).filter(function (k) { return !(k in now); }).forEach(function (k) { ps.push(run(sb.from('depot_stock').delete().eq('item_id', x.id).eq('depot_id', k))); });
      });
      return Promise.all(ps);
    });
    var gone = od.items.filter(function (x) { return !nIt[x.id]; }).map(function (x) { return x.id; });
    if (gone.length) then(function () { return run(sb.from('depot_items').delete().in('id', gone)); });
    var goneD = od.depots.filter(function (x) { return !nDep[x.id]; }).map(function (x) { return x.id; });
    if (admin && goneD.length) then(function () { return run(sb.from('depots').delete().in('id', goneD)); });
    return chain.then(function () { return dpLoadKeepers(); });
  }

  document.addEventListener('input', function (e) {
    if (!e.target.classList || !e.target.classList.contains('dp-q')) return;
    S.dp.q = e.target.value; dpFilter();
  });
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (!el.classList) return;
    if (el.classList.contains('dp-f')) {
      var k = el.getAttribute('data-k'); S.dp[k] = el.value;
      if (k === 'sort') { if (S.draft) syncDraft(); keepScroll(render); } else dpFilter();
      return;
    }
    if (!S.draft || !S.draft.dep) return;
    if (el.classList.contains('dp-resel')) { syncDraft(); S.dirty = true; keepScroll(render); return; }
    if (el.classList.contains('dp-kp')) {
      var dep = S.draft.dep.depots[parseInt(el.getAttribute('data-j'), 10)], pid = el.getAttribute('data-pid');
      dep.keepers = (dep.keepers || []).filter(function (x) { return x !== pid; }); if (el.checked) dep.keepers.push(pid);
      S.dirty = true; return;
    }
    if (el.classList.contains('dp-addex') && el.value) {
      syncDraft();
      var it = S.draft.dep.items.filter(function (x) { return x.id === el.value; })[0];
      if (it) { (it.stock = it.stock || []).push({ depot: el.getAttribute('data-depot'), qty: '' }); S.dirty = true; }
      keepScroll(render);
    }
  });
  function dpClick(act, el) {
    if (act === 'dp-view') { S.dp.view = el.getAttribute('data-v'); dpLs('9e-depot-view', S.dp.view); if (S.draft) syncDraft(); keepScroll(render); return true; }
    if (act === 'dp-pic') {
      var m = document.getElementById('dp-main'); if (m) m.src = el.getAttribute('data-src');
      Array.prototype.forEach.call(main.querySelectorAll('.dp-th'), function (b) { if (b === el) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
      return true;
    }
    if (!S.draft || !S.draft.dep) return false;
    if (act === 'dp-new') {
      syncDraft();
      var mine = dpMine(S.draft.dep), did = el.getAttribute('data-depot') || (isAdmin() ? '' : mine[0] || '');
      var it = { id: dpNewId('p'), _new: true, name: {}, price: '', desc: {}, photos: [], page: '', ver: '', created_by: dpMe(), stock: did ? [{ depot: did, qty: '' }] : [] };
      it.name[S.lang] = ''; it.desc[S.lang] = '';
      S.draft.dep.items.push(it); S.dirty = true;
      location.hash = '#depot/' + it.id; return true;
    }
    if (act === 'dp-del') {
      if (!window.confirm(t('dp_del_q'))) return true;
      syncDraft(); S.draft.dep.items.splice(parseInt(el.getAttribute('data-i'), 10), 1); S.dirty = true;
      location.hash = '#depot'; return true;
    }
    if (act === 'dp-unstock') {
      if (!window.confirm(t('dp_unstock_q'))) return true;
      syncDraft(); S.draft.dep.items[parseInt(el.getAttribute('data-i'), 10)].stock.splice(parseInt(el.getAttribute('data-j'), 10), 1); S.dirty = true;
      keepScroll(render); return true;
    }
    if (act === 'dp-photos') {
      var lp = el.getAttribute('data-list');
      pickFile('image/*', true).then(function (files) {
        if (!files.length) return;
        syncDraft();
        var job = busy(t('up_image'), files.length), urls = [];
        return files.reduce(function (pr, f) {
          return pr.then(function () { return upload(PUBLIC_BUCKET, f, 'depot', IMG.page).then(function (u) { urls.push(u); job.tick(); }); });
        }, Promise.resolve()).then(function () {
          var arr = getPath(S.draft, lp); if (!Array.isArray(arr)) { arr = []; setPath(S.draft, lp, arr); }
          urls.forEach(function (u) { arr.push(u); }); S.dirty = true; job.end(true); keepScroll(render);
        }, function (er) { job.end(false); throw er; });
      }).catch(fail);
      return true;
    }
    return false;
  }

  /* ------------------------------------------------------------------ Depot work pages (managers): stock, sales, new sale, seller details
     Always editable: every change is saved at once (no pencil). Documents are issued by the SQL function depot_issue. */
  function isDpCat(id) { return id === 'depot' || String(id).indexOf('depot/') === 0; }
  var DP_WORK = [['depot-tauler', 'dp_w_stock'], ['depot-ordres', 'dp_w_orders'], ['depot-vendes', 'dp_w_sales'], ['depot-venda', 'dp_w_new'], ['depot-dades', 'dp_w_details']];
  function dpWorkNav(cur) {
    return '<nav class="dp-wnav" aria-label="' + esc(t('dp_mine')) + '">' + DP_WORK.map(function (x) {
      var n = x[0] === 'depot-ordres' ? dpPendingN() : 0;
      return '<a href="#' + x[0] + '"' + (x[0] === cur ? ' aria-current="page" class="on"' : '') + '>' + esc(t(x[1])) + (n ? ' <b class="dp-badge">' + n + '</b>' : '') + '</a>';
    }).join('') + '</nav>';
  }
  function dpWorkHead(d, cur, title) {
    return '<section class="view depot-work" data-view="depot">' + dpCrumb(d, t('dp_mine')) +
      '<div class="piece-head"><h2 class="page-title" tabindex="-1">' + esc(title) + '</h2></div>' + dpWorkNav(cur);
  }
  function depotWorkView(id) {
    var d = dpData();
    if (id === 'depot-cistella' || id === 'depot-comandes') {
      if (!isMember()) return '<section class="view">' + dpCrumb(d, t(id === 'depot-cistella' ? 'dp_cart_h' : 'dp_my_orders')) + '<h2 class="page-title" tabindex="-1">' + esc(t(id === 'depot-cistella' ? 'dp_cart_h' : 'dp_my_orders')) + '</h2><p class="muted">' + esc(t('dp_members_only')) + '</p>' +
        (S.session ? '' : '<p><button type="button" class="btn" data-act="login">' + esc(t('login')) + '</button></p>') + '</section>';
      return id === 'depot-cistella' ? depotCartView(d) : depotMyOrdersView(d);
    }
    if (!dpCanEdit()) return '<section class="view">' + dpCrumb(d, t('dp_mine')) + '<h2 class="page-title" tabindex="-1">' + esc(t('dp_mine')) + '</h2><p class="muted">' + esc(t('dp_not_keeper')) + '</p></section>';
    if (id === 'depot-dades') return depotSellerView(d);
    if (id === 'depot-vendes') return depotSalesView(d);
    if (id === 'depot-venda') return depotSaleView(d);
    if (id === 'depot-ordres') return depotOrdersView(d);
    return depotDashView(d);
  }

  // stock: one block per managed depot; prices and units save on change
  function depotDashView(d) {
    var mine = dpMine(d), lg = S.lang;
    var blocks = mine.map(function (did) {
      var dep = dpDepot(d, did), rows = [];
      d.items.forEach(function (it) { (it.stock || []).forEach(function (s) { if (s.depot === did) rows.push({ it: it, s: s }); }); });
      rows.sort(function (a, b) { return dpName(a.it).localeCompare(dpName(b.it), lg); });
      var others = d.items.filter(function (it) { return !(it.stock || []).some(function (s) { return s.depot === did; }); });
      return '<section class="dp-dash" data-depot="' + esc(did) + '"><h3 class="dp-dash-h">' + esc(dpDepName(dep)) + (plain(L(dep.place)) ? ' <span class="muted">· ' + esc(plain(L(dep.place))) + '</span>' : '') + '</h3>' +
        '<p class="dp-kpis">' + dpKpis(rows) + '</p>' +
        (rows.length ? '<table class="dp-stock dp-dash-t"><thead><tr><th></th><th>' + esc(t('dp_product')) + '</th><th>' + esc(t('dp_price')) + ' (€)</th><th>' + esc(t('dp_units')) + '</th><th></th></tr></thead><tbody>' +
          rows.map(function (r) {
            var n = dpInt(r.s.qty), canIt = dpCanItem(r.it, mine);
            return '<tr class="' + (n === 0 ? 'out' : '') + '"><td>' + dpThumb(dpItemImg(r.it), 'dp-dash-img') + '</td>' +
              '<td><a href="#depot/' + encodeURIComponent(r.it.id) + '">' + esc(dpName(r.it)) + '</a></td>' +
              '<td>' + (canIt ? '<input type="text" inputmode="decimal" class="dp-live" data-k="price" data-item="' + esc(r.it.id) + '" value="' + esc(r.it.price) + '" aria-label="' + esc(t('dp_price')) + '">' : esc(dpPrice(r.it.price) || '—')) + '</td>' +
              '<td><input type="text" inputmode="numeric" class="dp-live" data-k="qty" data-item="' + esc(r.it.id) + '" data-depot="' + esc(did) + '" value="' + esc(r.s.qty) + '" placeholder="?" aria-label="' + esc(t('dp_units')) + '"></td>' +
              '<td class="dp-rowtools">' + (canIt ? '<button type="button" class="btn-small" data-act="dp-editp" data-id="' + esc(r.it.id) + '">' + esc(t('dp_edit_p')) + '</button>' : '') +
                '<button type="button" class="mini del" data-act="dp-unstock" data-item="' + esc(r.it.id) + '" data-depot="' + esc(did) + '" title="' + esc(t('dp_unstock')) + '" aria-label="' + esc(t('dp_unstock')) + '">' + BIN + '</button></td></tr>';
          }).join('') + '</tbody></table>' : '<p class="muted">' + esc(t('dp_dash_empty')) + '</p>') +
        '<p class="dp-dash-add"><button type="button" class="btn-small" data-act="dp-new" data-depot="' + esc(did) + '">+ ' + esc(t('dp_new')) + '</button>' +
          (others.length ? ' <select class="dp-addex" data-depot="' + esc(did) + '"><option value="">' + esc(t('dp_add_existing')) + '</option>' +
            others.map(function (it) { return '<option value="' + esc(it.id) + '">' + esc(dpName(it)) + '</option>'; }).join('') + '</select>' : '') + '</p>' +
        '</section>';
    }).join('');
    return dpWorkHead(d, 'depot-tauler', t('dp_mine')) + '<p class="muted">' + esc(t('dp_dash_hint')) + '</p>' +
      (mine.length ? blocks : '<p class="muted">' + esc(t('dp_no_deps')) + '</p>') + '</section>';
  }
  function dpKpis(rows) {
    var units = 0, unknown = 0;
    rows.forEach(function (r) { var n = dpInt(r.s.qty); if (n == null) unknown++; else units += n; });
    return '<span><b>' + rows.length + '</b> ' + esc(t('dp_k_products')) + '</span><span><b>' + units + '</b> ' + esc(t('dp_k_units')) + '</span>' +
      (unknown ? '<span><b>' + unknown + '</b> ' + esc(t('dp_k_unknown')) + '</span>' : '');
  }
  function dpItem(id) { return S.depot.items.filter(function (x) { return x.id === id; })[0]; }
  function dpFlash(el, ok) { el.classList.remove('dp-ok', 'dp-bad'); void el.offsetWidth; el.classList.add(ok ? 'dp-ok' : 'dp-bad'); }
  function dpLiveSave(el) {
    var k = el.getAttribute('data-k'), it = dpItem(el.getAttribute('data-item')); if (!it) return;
    var v = el.value.trim(), job;
    if (k === 'price') {
      var n = v === '' ? null : dpNum(v);
      if (v !== '' && n == null) { dpFlash(el, false); return; }
      job = sb.from('depot_items').update({ price: n }).eq('id', it.id).then(q).then(function () { it.price = n == null ? '' : String(n); el.value = it.price; });
    } else {
      var did = el.getAttribute('data-depot'), m = v === '' ? null : dpInt(v);
      if (v !== '' && m == null) { dpFlash(el, false); return; }
      job = sb.from('depot_stock').upsert({ item_id: it.id, depot_id: did, qty: m }).then(q).then(function () {
        (it.stock || []).forEach(function (s) { if (s.depot === did) s.qty = m == null ? '' : String(m); });
        el.value = m == null ? '' : String(m);
        var sec = el.closest('.dp-dash'), rows = [];
        S.depot.items.forEach(function (x) { (x.stock || []).forEach(function (s) { if (s.depot === did) rows.push({ it: x, s: s }); }); });
        var kp = sec && sec.querySelector('.dp-kpis'); if (kp) kp.innerHTML = dpKpis(rows);
        var tr = el.closest('tr'); if (tr) tr.classList.toggle('out', m === 0);
      });
    }
    track(t('saving'), job).then(function () { dpFlash(el, true); }).catch(function (e) { dpFlash(el, false); fail(e); });
  }

  // seller details: private; copied into each document when it is issued
  var DP_SELLER = [['legal_name', 'text'], ['tax_id', 'text'], ['address', 'area'], ['email', 'email'], ['phone', 'text'], ['iban', 'text'], ['pay_methods', 'area'], ['footer', 'area']];
  function dpLoadSeller() {
    if (S.dpSeller !== undefined) return Promise.resolve(S.dpSeller);
    return sb.from('depot_sellers').select('*').eq('profile_id', dpMe()).maybeSingle().then(function (r) { S.dpSeller = r.error ? null : (r.data || null); return S.dpSeller; });
  }
  function depotSellerView(d) {
    var head = dpWorkHead(d, 'depot-dades', t('dp_w_details'));
    if (S.dpSeller === undefined) { dpLoadSeller().then(function () { if (routeId() === 'depot-dades') render(); }).catch(fail); return head + '<p class="muted">' + esc(t('loading')) + '</p></section>'; }
    var s = S.dpSeller || {};
    var fld = function (k, type) {
      var v = s[k] == null ? '' : s[k], lab = '<span>' + esc(t('dps_' + k)) + '</span>';
      return '<label class="dp-fld wide">' + lab + (type === 'area' ? '<textarea name="' + k + '" rows="3">' + esc(v) + '</textarea>' : '<input type="' + type + '" name="' + k + '" value="' + esc(v) + '">') +
        (I['dps_' + k + '_h'] ? '<small class="muted">' + esc(t('dps_' + k + '_h')) + '</small>' : '') + '</label>';
    };
    return head + '<p class="dp-note">' + esc(t('dps_private')) + '</p>' +
      '<form class="dp-seller" id="f-seller" onsubmit="return false">' +
        '<fieldset><legend>' + esc(t('dps_who')) + '</legend>' + DP_SELLER.slice(0, 5).map(function (x) { return fld(x[0], x[1]); }).join('') + '</fieldset>' +
        '<fieldset><legend>' + esc(t('dps_pay')) + '</legend>' + fld('iban', 'text') + fld('pay_methods', 'area') + '</fieldset>' +
        '<fieldset><legend>' + esc(t('dps_docs')) + '</legend>' +
          '<label class="dp-check"><input type="checkbox" name="invoices"' + (s.invoices ? ' checked' : '') + '> ' + esc(t('dps_invoices')) + '</label><small class="muted">' + esc(t('dps_invoices_h')) + '</small>' +
          '<div class="dp-inv"' + (s.invoices ? '' : ' hidden') + '>' + fld('series', 'text') + '<label class="dp-fld"><span>' + esc(t('dps_vat_rate')) + '</span><input type="text" inputmode="decimal" name="vat_rate" value="' + esc(s.vat_rate == null ? '0' : s.vat_rate) + '"></label></div>' +
          fld('footer', 'area') + '</fieldset>' +
        '<p><button type="button" class="btn" data-act="dp-seller-save">' + esc(t('save')) + '</button></p></form></section>';
  }
  function dpSellerSave() {
    var f = document.getElementById('f-seller'); if (!f) return;
    var row = { profile_id: dpMe() };
    DP_SELLER.concat([['series', 'text']]).forEach(function (x) { row[x[0]] = (f.elements[x[0]] ? f.elements[x[0]].value : '').trim(); });
    row.invoices = f.elements.invoices.checked;
    var vr = dpNum(f.elements.vat_rate.value); row.vat_rate = vr == null ? 0 : Math.min(100, Math.max(0, vr));
    row.iban = row.iban.replace(/\s+/g, ' ').toUpperCase();
    if (!row.legal_name) { toast(t('dps_need_name'), true); f.elements.legal_name.focus(); return; }
    track(t('saving'), sb.from('depot_sellers').upsert(row).then(q)).then(function () { S.dpSeller = row; toast(t('saved')); keepScroll(render); }).catch(fail);
  }

  // sales: the documents issued by the viewer (administrators: all), newest first
  function dpLoadDocs(force) {
    if (S.dpDocs && !force) return Promise.resolve(S.dpDocs);
    return sb.from('depot_docs').select('*').order('created_at', { ascending: false }).then(function (r) { S.dpDocs = q(r) || []; return S.dpDocs; });
  }
  function dpDate(x, lang) { try { return new Date(x).toLocaleDateString(lang || S.lang, { year: 'numeric', month: '2-digit', day: '2-digit' }); } catch (e) { return String(x).slice(0, 10); } }
  function depotSalesView(d) {
    var head = dpWorkHead(d, 'depot-vendes', t('dp_w_sales'));
    if (!S.dpDocs) { dpLoadDocs().then(function () { if (routeId() === 'depot-vendes') render(); }).catch(fail); return head + '<p class="muted">' + esc(t('loading')) + '</p></section>'; }
    var docs = S.dpDocs;
    var tot = 0; docs.forEach(function (x) { if (x.status !== 'cancelled') tot += Number(x.total) || 0; });
    return head + '<p class="dp-dash-add"><a class="btn" href="#depot-venda">+ ' + esc(t('dp_w_new')) + '</a></p>' +
      (docs.length ? '<p class="dp-kpis"><span><b>' + docs.length + '</b> ' + esc(t('dp_k_docs')) + '</span><span><b>' + esc(dpPrice(tot)) + '</b> ' + esc(t('dp_k_total')) + '</span></p>' +
        '<div class="table-scroll"><table class="dp-stock dp-docs"><thead><tr><th>' + esc(t('dp_doc_no')) + '</th><th>' + esc(t('dp_doc_date')) + '</th><th>' + esc(t('dp_buyer')) + '</th><th>' + esc(t('dp_depot')) + '</th><th>' + esc(t('dp_total')) + '</th><th>' + esc(t('dp_status')) + '</th><th></th></tr></thead><tbody>' +
        docs.map(function (x) {
          return '<tr class="st-' + esc(x.status) + '"><td><b>' + esc(x.number) + '</b><br><small class="muted">' + esc(t(x.kind === 'invoice' ? 'dp_kind_inv' : 'dp_kind_sum')) + '</small></td><td>' + esc(dpDate(x.created_at)) + '</td>' +
            '<td>' + esc((x.buyer || {}).name || '—') + '</td><td>' + esc(x.depot_name || '') + '</td><td class="dp-num">' + esc(dpPrice(x.total)) + '</td>' +
            '<td><select class="dp-docst" data-id="' + esc(x.id) + '">' + ['issued', 'paid', 'delivered', 'cancelled'].map(function (s) { return '<option value="' + s + '"' + (s === x.status ? ' selected' : '') + '>' + esc(t('dp_st_' + s)) + '</option>'; }).join('') + '</select></td>' +
            '<td><button type="button" class="btn-small" data-act="dp-pdf" data-id="' + esc(x.id) + '">PDF</button></td></tr>';
        }).join('') + '</tbody></table></div>' : '<p class="muted">' + esc(t('dp_no_docs')) + '</p>') + '</section>';
  }

  // new manual sale (e.g. at an event): buyer, lines, delivery, totals, then issue and download the PDF
  function dpSaleState(d) {
    var mine = dpMine(d);
    if (!S.sale || mine.indexOf(S.sale.depot) < 0) S.sale = { depot: mine[0] || '', mode: 'member', buyer_id: '', buyer: { name: '', email: '', address: '', tax_id: '' }, lines: [], delivery: 'hand', event: '', shipping: '', discount: '', note: '', take: true };
    return S.sale;
  }
  function dpSaleTotals(sa) {
    var sub = 0; sa.lines.forEach(function (l) { sub += Math.round((dpNum(l.qty) || 0) * (dpNum(l.price) || 0) * 100) / 100; });
    var disc = Math.min(Math.max(dpNum(sa.discount) || 0, 0), sub), ship = sa.delivery === 'ship' ? Math.max(dpNum(sa.shipping) || 0, 0) : 0;
    var s = S.dpSeller || {}, rate = s.invoices ? (Number(s.vat_rate) || 0) : 0, base = sub - disc + ship, vat = Math.round(base * rate) / 100;
    return { sub: sub, disc: disc, ship: ship, rate: rate, vat: vat, total: Math.round((base + vat) * 100) / 100 };
  }
  function dpTotalsHtml(sa) {
    var x = dpSaleTotals(sa);
    return '<tr><th>' + esc(t('dp_subtotal')) + '</th><td>' + esc(dpPrice(x.sub)) + '</td></tr>' +
      (x.disc ? '<tr><th>' + esc(t('dp_discount')) + '</th><td>−' + esc(dpPrice(x.disc)) + '</td></tr>' : '') +
      (sa.delivery === 'ship' ? '<tr><th>' + esc(t('dp_shipping')) + '</th><td>' + esc(dpPrice(x.ship)) + '</td></tr>' : '') +
      (x.rate ? '<tr><th>' + esc(t('dp_vat')) + ' ' + esc(x.rate) + '%</th><td>' + esc(dpPrice(x.vat)) + '</td></tr>' : '') +
      '<tr class="dp-grand"><th>' + esc(t('dp_total')) + '</th><td>' + esc(dpPrice(x.total)) + '</td></tr>';
  }
  function depotSaleView(d) {
    var head = dpWorkHead(d, 'depot-venda', t('dp_w_new'));
    if (S.dpSeller === undefined || !S.dir) {
      Promise.all([dpLoadSeller(), loadDir()]).then(function () { if (routeId() === 'depot-venda') render(); }).catch(fail);
      return head + '<p class="muted">' + esc(t('loading')) + '</p></section>';
    }
    if (!S.dpSeller || !S.dpSeller.legal_name) return head + '<div class="dp-note"><p>' + esc(t('dp_need_details')) + '</p><p><a class="btn" href="#depot-dades">' + esc(t('dp_w_details')) + '</a></p></div></section>';
    var sa = dpSaleState(d), mine = dpMine(d), lg = S.lang;
    var inDep = d.items.filter(function (it) { return (it.stock || []).some(function (s) { return s.depot === sa.depot; }); }).sort(function (a, b) { return dpName(a).localeCompare(dpName(b), lg); });
    var stockOf = function (iid) { var it = dpItem(iid); var s = it && (it.stock || []).filter(function (x) { return x.depot === sa.depot; })[0]; return s ? dpInt(s.qty) : null; };
    var dir = (S.dir || []).slice().sort(function (a, b) { return dirName(a).localeCompare(dirName(b), lg); });
    var inp = function (k, v, attrs) { return '<input type="text" class="dp-sf" data-k="' + k + '" value="' + esc(v) + '"' + (attrs || '') + '>'; };
    var lines = sa.lines.map(function (l, i) {
      var st = l.item_id ? stockOf(l.item_id) : null, warn = st != null && (dpNum(l.qty) || 0) > st;
      return '<tr><td><input type="text" class="dp-sf" data-k="lines.' + i + '.desc" value="' + esc(l.desc) + '" aria-label="' + esc(t('dp_desc_l')) + '">' + (warn ? '<small class="dp-warn">' + esc(t('dp_more_than_stock').replace('{n}', st)) + '</small>' : '') + '</td>' +
        '<td><input type="text" inputmode="numeric" class="dp-sf dp-n" data-k="lines.' + i + '.qty" value="' + esc(l.qty) + '" aria-label="' + esc(t('dp_qty')) + '"></td>' +
        '<td><input type="text" inputmode="decimal" class="dp-sf dp-n" data-k="lines.' + i + '.price" value="' + esc(l.price) + '" aria-label="' + esc(t('dp_price')) + '"></td>' +
        '<td class="dp-num dp-lamt">' + esc(dpPrice((dpNum(l.qty) || 0) * (dpNum(l.price) || 0))) + '</td>' +
        '<td><button type="button" class="mini del" data-act="dp-sl-del" data-i="' + i + '" aria-label="' + esc(t('remove')) + '">' + BIN + '</button></td></tr>';
    }).join('');
    return head +
      '<div class="dp-sale">' +
      '<fieldset><legend>' + esc(t('dp_depot')) + '</legend><select class="dp-sf dp-sre" data-k="depot">' + mine.map(function (id) { return '<option value="' + esc(id) + '"' + (id === sa.depot ? ' selected' : '') + '>' + esc(dpDepName(dpDepot(d, id))) + '</option>'; }).join('') + '</select></fieldset>' +
      '<fieldset><legend>' + esc(t('dp_buyer')) + '</legend>' +
        '<div class="dp-seg" role="radiogroup"><label><input type="radio" name="dp-mode" class="dp-sf dp-sre" data-k="mode" value="member"' + (sa.mode === 'member' ? ' checked' : '') + '> ' + esc(t('dp_b_member')) + '</label>' +
        '<label><input type="radio" name="dp-mode" class="dp-sf dp-sre" data-k="mode" value="other"' + (sa.mode === 'other' ? ' checked' : '') + '> ' + esc(t('dp_b_other')) + '</label></div>' +
        (sa.mode === 'member' ? '<label class="dp-fld wide"><span>' + esc(t('dp_b_member')) + '</span><select class="dp-sf dp-sre" data-k="buyer_id"><option value="">' + esc(t('choose')) + '</option>' +
            dir.map(function (m) { return '<option value="' + esc(m.id) + '"' + (m.id === sa.buyer_id ? ' selected' : '') + '>' + esc(dirName(m) + (m.first_name || m.last_name ? ' (' + ((m.first_name || '') + ' ' + (m.last_name || '')).trim() + ')' : '')) + '</option>'; }).join('') + '</select></label>'
          : '<label class="dp-fld wide"><span>' + esc(t('dp_b_name')) + '</span>' + inp('buyer.name', sa.buyer.name) + '</label><label class="dp-fld wide"><span>' + esc(t('dps_email')) + '</span>' + inp('buyer.email', sa.buyer.email, ' type="email"') + '</label>') +
        '<label class="dp-fld wide"><span>' + esc(t('dp_b_address')) + '</span>' + inp('buyer.address', sa.buyer.address) + '</label>' +
        '<label class="dp-fld wide"><span>' + esc(t('dps_tax_id')) + ' ' + esc(t('dp_optional')) + '</span>' + inp('buyer.tax_id', sa.buyer.tax_id) + '</label></fieldset>' +
      '<fieldset><legend>' + esc(t('dp_lines')) + '</legend>' +
        '<table class="dp-stock dp-lines"><thead><tr><th>' + esc(t('dp_desc_l')) + '</th><th>' + esc(t('dp_qty')) + '</th><th>' + esc(t('dp_price')) + ' (€)</th><th>' + esc(t('dp_amount')) + '</th><th></th></tr></thead><tbody>' + lines + '</tbody></table>' +
        '<p class="dp-dash-add"><select class="dp-sl-add"><option value="">+ ' + esc(t('dp_add_item')) + '</option>' + inDep.map(function (it) { var n = stockOf(it.id); return '<option value="' + esc(it.id) + '">' + esc(dpName(it) + (n != null ? ' · ' + n : '')) + '</option>'; }).join('') + '</select>' +
          ' <button type="button" class="btn-small" data-act="dp-sl-free">+ ' + esc(t('dp_free_line')) + '</button></p></fieldset>' +
      '<fieldset><legend>' + esc(t('dp_delivery')) + '</legend>' +
        '<div class="dp-seg" role="radiogroup"><label><input type="radio" name="dp-del" class="dp-sf dp-sre" data-k="delivery" value="hand"' + (sa.delivery === 'hand' ? ' checked' : '') + '> ' + esc(t('dp_hand')) + '</label>' +
        '<label><input type="radio" name="dp-del" class="dp-sf dp-sre" data-k="delivery" value="ship"' + (sa.delivery === 'ship' ? ' checked' : '') + '> ' + esc(t('dp_ship')) + '</label></div>' +
        (sa.delivery === 'ship' ? '<label class="dp-fld"><span>' + esc(t('dp_shipping')) + ' (€)</span>' + inp('shipping', sa.shipping, ' inputmode="decimal"') + '</label>' : '<label class="dp-fld wide"><span>' + esc(t('dp_event')) + '</span>' + inp('event', sa.event) + '</label>') +
        '<label class="dp-fld"><span>' + esc(t('dp_discount')) + ' (€)</span>' + inp('discount', sa.discount, ' inputmode="decimal"') + '</label>' +
        '<label class="dp-fld wide"><span>' + esc(t('dp_note')) + '</span>' + inp('note', sa.note) + '</label>' +
        '<label class="dp-check"><input type="checkbox" class="dp-sf" data-k="take"' + (sa.take ? ' checked' : '') + '> ' + esc(t('dp_take_stock')) + '</label>' +
        '<label class="dp-check"><input type="checkbox" class="dp-sf" data-k="mail"' + (sa.mail !== false ? ' checked' : '') + '> ' + esc(t('dp_mail_buyer')) + '</label></fieldset>' +
      '<div class="dp-sale-sum"><table class="dp-tot">' + dpTotalsHtml(sa) + '</table>' +
        '<p class="muted">' + esc(t((S.dpSeller || {}).invoices ? 'dp_will_inv' : 'dp_will_sum')) + '</p>' +
        '<p class="dp-sale-btns"><button type="button" class="btn-ghost" data-act="dp-sale-preview">' + esc(t('dp_preview')) + '</button>' +
        '<button type="button" class="btn" data-act="dp-sale-issue">' + esc(t('dp_issue')) + '</button></p></div>' +
      '</div></section>';
  }
  function dpSaleSet(el) {
    var sa = S.sale; if (!sa) return;
    var k = el.getAttribute('data-k'), v = el.type === 'checkbox' ? el.checked : el.value;
    if (el.type === 'radio' && !el.checked) return;
    setPath(sa, k, v);
    if (el.classList.contains('dp-sre')) { if (k === 'depot') sa.lines = sa.lines.filter(function (l) { return !l.item_id; }); keepScroll(render); return; }
    var tot = main.querySelector('.dp-tot'); if (tot) tot.innerHTML = dpTotalsHtml(sa);
    var m = /^lines\.(\d+)\./.exec(k);
    if (m) { var l = sa.lines[+m[1]], cell = el.closest('tr') && el.closest('tr').querySelector('.dp-lamt'); if (cell) cell.textContent = dpPrice((dpNum(l.qty) || 0) * (dpNum(l.price) || 0)); }
  }
  function dpSaleDoc(sa, d) {
    var x = dpSaleTotals(sa), s = S.dpSeller || {}, dep = dpDepot(d, sa.depot);
    var buyer = sa.mode === 'member' ? dpMemberBuyer(sa) : clone(sa.buyer);
    return { number: t('dp_draft'), kind: s.invoices ? 'invoice' : 'summary', created_at: new Date().toISOString(), depot_name: dep ? dep.name : '',
      seller: s, buyer: buyer, lines: sa.lines.filter(function (l) { return (dpNum(l.qty) || 0) > 0; }).map(function (l) { return { desc: l.desc, qty: dpNum(l.qty), price: dpNum(l.price) || 0 }; }),
      delivery: sa.delivery, event: sa.event, shipping: x.ship, discount: x.disc, vat_rate: x.rate, subtotal: x.sub, vat: x.vat, total: x.total, note: sa.note, lang: S.lang };
  }
  function dpMemberBuyer(sa) {
    var m = (S.dir || []).filter(function (x) { return x.id === sa.buyer_id; })[0] || {};
    var full = ((m.first_name || '') + ' ' + (m.last_name || '')).trim();
    return { name: full || dirName(m), nom_guerre: m.nom_guerre || '', email: m.email || '', address: sa.buyer.address, tax_id: sa.buyer.tax_id };
  }
  function dpSaleIssue() {
    var d = dpData(), sa = S.sale; if (!sa) return;
    var lines = sa.lines.filter(function (l) { return (dpNum(l.qty) || 0) > 0 && (l.desc || '').trim(); });
    if (!lines.length) { toast(t('dp_need_lines'), true); return; }
    if (sa.mode === 'member' && !sa.buyer_id) { toast(t('dp_need_buyer'), true); return; }
    if (sa.mode === 'other' && !sa.buyer.name.trim()) { toast(t('dp_need_buyer'), true); return; }
    if (!window.confirm(t('dp_issue_q'))) return;
    var p = { depot_id: sa.depot, buyer_id: sa.mode === 'member' ? sa.buyer_id : null, buyer: sa.mode === 'member' ? dpMemberBuyer(sa) : sa.buyer,
      lines: lines.map(function (l) { return { item_id: l.item_id || null, desc: l.desc.trim(), qty: dpNum(l.qty), price: dpNum(l.price) || 0 }; }),
      delivery: sa.delivery, event: sa.event, shipping: dpNum(sa.shipping) || 0, discount: dpNum(sa.discount) || 0, note: sa.note, take_stock: !!sa.take, lang: S.lang };
    track(t('dp_issuing'), sb.rpc('depot_issue', { p: p }).then(q)).then(function (doc) {
      doc = Array.isArray(doc) ? doc[0] : doc;
      var mail = sa.mail !== false && (p.buyer || {}).email;
      S.sale = null; S.dpDocs = null;
      dpDownload(doc);
      if (mail) dpMail({ event: 'manual_sale', doc_id: doc.id }, doc);
      return loadPublic().then(function () { location.hash = '#depot-vendes'; render(); });
    }).catch(function (e) {
      var m = String(e && e.message || e);
      if (/SELLER_DETAILS_MISSING/.test(m)) toast(t('dp_need_details'), true); else fail(e);
    });
  }
  // e-mails go through the Edge Function depot-mail (Resend); a failure never undoes the sale, it only warns
  function dpB64(blob) { return blob.arrayBuffer().then(function (b) { var u = new Uint8Array(b), s = ''; for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }); }
  function dpMail(body, doc) {
    return (doc ? dpB64(dpPdf(doc)) : Promise.resolve(null)).then(function (b64) {
      if (b64) body.pdf = b64;
      return sb.functions.invoke('depot-mail', { body: body });
    }).then(function (r) { if (r && r.error) throw r.error; if (r && r.data && r.data.sent) toast(t('dp_mailed')); }).catch(function (e) { console.warn(e); toast(t('dp_mail_fail'), true); });
  }
  function dpDownload(doc) {
    var blob = dpPdf(doc), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = String(doc.number || 'document').replace(/[^\w.-]+/g, '_') + '.pdf';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }

  /* ------------------------------------------------------------------ minimal PDF writer (A4, Helvetica, Windows-1252 text): no external library */
  var PDFW = { r: [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,761,556,556,222,556,333,1000,556,556,333,1000,667,333,1000,556,611,556,556,222,222,333,333,350,556,1000,333,1000,500,333,944,556,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500],
    b: [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,761,556,611,278,556,500,1000,556,556,333,1000,667,333,1000,611,611,611,611,278,278,500,500,350,556,1000,333,1000,556,333,944,611,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556] };
  var PDF_CP = { 8364: 128, 8218: 130, 402: 131, 8222: 132, 8230: 133, 8224: 134, 8225: 135, 710: 136, 8240: 137, 352: 138, 8249: 139, 338: 140, 381: 142, 8216: 145, 8217: 146, 8220: 147, 8221: 148, 8226: 149, 8211: 150, 8212: 151, 732: 152, 8482: 153, 353: 154, 8250: 155, 339: 156, 382: 158, 376: 159, 8239: 32, 8722: 45 };
  function pdfCodes(s) {
    var out = [];
    Array.from(String(s == null ? '' : s)).forEach(function (ch) {
      var c = ch.codePointAt(0);
      if ((c >= 32 && c < 127) || (c >= 160 && c < 256)) out.push(c === 160 ? 32 : c);
      else if (PDF_CP[c]) out.push(PDF_CP[c]);
      else if (c === 9) out.push(32);
      else out.push(63);
    });
    return out;
  }
  function pdfW(s, size, bold) { var w = PDFW[bold ? 'b' : 'r'], n = 0; pdfCodes(s).forEach(function (c) { n += w[c - 32] || 556; }); return n * size / 1000; }
  function PDF() { this.pages = []; this.add(); }
  PDF.prototype.add = function () { this.cur = []; this.pages.push(this.cur); };
  // y is measured from the top of the page
  PDF.prototype.text = function (x, y, s, size, bold, align, rgb) {
    size = size || 10; var w = pdfW(s, size, bold);
    if (align === 'r') x -= w; else if (align === 'c') x -= w / 2;
    var str = pdfCodes(s).map(function (c) { return c === 40 || c === 41 || c === 92 ? '\\' + String.fromCharCode(c) : c < 128 ? String.fromCharCode(c) : '\\' + ('00' + c.toString(8)).slice(-3); }).join('');
    this.cur.push((rgb || '0 0 0') + ' rg BT /' + (bold ? 'F2' : 'F1') + ' ' + size + ' Tf ' + x.toFixed(2) + ' ' + (842 - y).toFixed(2) + ' Td (' + str + ') Tj ET');
    return w;
  };
  PDF.prototype.line = function (x1, y1, x2, y2, w, rgb) { this.cur.push((rgb || '0 0 0') + ' RG ' + (w || 0.5) + ' w ' + x1 + ' ' + (842 - y1) + ' m ' + x2 + ' ' + (842 - y2) + ' l S'); };
  PDF.prototype.rect = function (x, y, w, h, rgb) { this.cur.push(rgb + ' rg ' + x + ' ' + (842 - y - h) + ' ' + w + ' ' + h + ' re f'); };
  PDF.prototype.wrap = function (s, size, bold, maxW) {
    var out = [];
    String(s == null ? '' : s).split(/\n/).forEach(function (para) {
      var line = '';
      para.split(/\s+/).forEach(function (word) {
        var tryL = line ? line + ' ' + word : word;
        if (pdfW(tryL, size, bold) <= maxW || !line) line = tryL; else { out.push(line); line = word; }
      });
      out.push(line);
    });
    return out;
  };
  PDF.prototype.blob = function () {
    var objs = [], pageIds = [], self = this;
    var add = function (s) { objs.push(s); return objs.length; };
    add('<< /Type /Catalog /Pages 2 0 R >>');
    add('');
    add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    self.pages.forEach(function (ops) {
      var body = ops.join('\n');
      var cid = add('<< /Length ' + body.length + ' >>\nstream\n' + body + '\nendstream');
      pageIds.push(add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + cid + ' 0 R >>'));
    });
    objs[1] = '<< /Type /Pages /Kids [' + pageIds.map(function (i) { return i + ' 0 R'; }).join(' ') + '] /Count ' + pageIds.length + ' >>';
    var out = '%PDF-1.4\n', offs = [];
    objs.forEach(function (o, i) { offs.push(out.length); out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
    var xref = out.length;
    out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + offs.map(function (o) { return ('000000000' + o).slice(-10) + ' 00000 n \n'; }).join('');
    out += 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF';
    var bytes = new Uint8Array(out.length); for (var i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 255;
    return new Blob([bytes], { type: 'application/pdf' });
  };
  // the document: seller and buyer, lines, totals, payment details; labels in the document's language
  function dpPdf(doc) {
    var lg = doc.lang || S.lang, T = function (k) { var x = I[k]; return x ? (x[lg] || x.en) : k; };
    var money = function (v) { var n = Number(v) || 0; try { return new Intl.NumberFormat(lg, { style: 'currency', currency: 'EUR' }).format(n); } catch (e) { return n.toFixed(2) + ' €'; } };
    var pdf = new PDF(), s = doc.seller || {}, b = doc.buyer || {}, y = 60, L0 = 50, R0 = 545, BLUE = '0.12 0.23 0.47', GREY = '0.4 0.42 0.47';
    var ensure = function (h) { if (y + h > 790) { pdf.add(); y = 60; } };
    pdf.rect(0, 0, 595, 6, BLUE);
    pdf.text(L0, y, '9e Léger', 11, true, null, BLUE); pdf.text(R0, y, T(doc.kind === 'invoice' ? 'dp_kind_inv' : 'dp_kind_sum').toUpperCase(), 18, true, 'r', BLUE);
    y += 20; pdf.text(L0, y, T('depot') + (doc.depot_name ? ' · ' + doc.depot_name : ''), 9, false, null, GREY);
    pdf.text(R0, y, T('dp_doc_no') + ': ' + (doc.number || ''), 10, true, 'r'); y += 14;
    pdf.text(R0, y, T('dp_doc_date') + ': ' + dpDate(doc.created_at, lg), 10, false, 'r'); y += 30;
    var block = function (x, title, rows) {
      var yy = y; pdf.text(x, yy, title.toUpperCase(), 8, true, null, GREY); yy += 14;
      rows.filter(Boolean).forEach(function (r, i) { pdf.wrap(r, 10, i === 0, 230).forEach(function (l) { pdf.text(x, yy, l, 10, i === 0); yy += 13; }); });
      return yy;
    };
    var y1 = block(L0, T('dp_seller'), [s.legal_name, s.tax_id ? T('dps_tax_id') + ': ' + s.tax_id : '', s.address, s.email, s.phone]);
    var y2 = block(315, T('dp_buyer'), [b.name, b.nom_guerre && b.nom_guerre !== b.name ? '« ' + b.nom_guerre + ' »' : '', b.tax_id ? T('dps_tax_id') + ': ' + b.tax_id : '', b.address, b.email]);
    y = Math.max(y1, y2) + 18;
    // lines
    var cQ = 360, cP = 450;
    pdf.rect(L0, y - 11, R0 - L0, 16, '0.93 0.94 0.96');
    pdf.text(L0 + 6, y, T('dp_desc_l'), 9, true); pdf.text(cQ, y, T('dp_qty'), 9, true, 'r'); pdf.text(cP, y, T('dp_price'), 9, true, 'r'); pdf.text(R0 - 6, y, T('dp_amount'), 9, true, 'r');
    y += 18;
    (doc.lines || []).forEach(function (l) {
      var ws = pdf.wrap(l.desc, 10, false, cQ - L0 - 50);
      ensure(ws.length * 13 + 6);
      ws.forEach(function (w, i) { pdf.text(L0 + 6, y + i * 13, w, 10); });
      pdf.text(cQ, y, String(l.qty), 10, false, 'r'); pdf.text(cP, y, money(l.price), 10, false, 'r'); pdf.text(R0 - 6, y, money((Number(l.qty) || 0) * (Number(l.price) || 0)), 10, false, 'r');
      y += ws.length * 13 + 8; pdf.line(L0, y - 11, R0, y - 11, 0.3, '0.85 0.85 0.85');
    });
    y += 8; ensure(110);
    var tot = function (label, v, bold) { pdf.text(cP, y, label, bold ? 11 : 10, bold, 'r'); pdf.text(R0 - 6, y, v, bold ? 11 : 10, bold, 'r'); y += bold ? 18 : 14; };
    tot(T('dp_subtotal'), money(doc.subtotal));
    if (Number(doc.discount)) tot(T('dp_discount'), '−' + money(doc.discount));
    if (doc.delivery === 'ship') tot(T('dp_shipping'), money(doc.shipping));
    if (Number(doc.vat_rate)) tot(T('dp_vat') + ' ' + Number(doc.vat_rate) + '%', money(doc.vat));
    pdf.line(330, y - 10, R0, y - 10, 0.8, BLUE); y += 2;
    tot(T('dp_total'), money(doc.total), true);
    y += 10;
    var section = function (title, text) {
      if (!String(text || '').trim()) return;
      var ws = pdf.wrap(text, 10, false, R0 - L0); ensure(ws.length * 13 + 22);
      pdf.text(L0, y, title.toUpperCase(), 8, true, null, GREY); y += 14;
      ws.forEach(function (w) { pdf.text(L0, y, w, 10); y += 13; }); y += 8;
    };
    section(T('dp_delivery'), doc.delivery === 'ship' ? T('dp_ship') : T('dp_hand') + (doc.event ? ': ' + doc.event : ''));
    section(T('dps_pay'), [s.iban ? 'IBAN: ' + s.iban : '', s.pay_methods || ''].filter(Boolean).join('\n'));
    section(T('dp_note'), doc.note);
    if (s.footer) { var fw = pdf.wrap(s.footer, 8, false, R0 - L0); ensure(fw.length * 11 + 10); fw.forEach(function (w) { pdf.text(L0, y, w, 8, false, null, GREY); y += 11; }); }
    pdf.pages.forEach(function (pg, i) { pdf.cur = pg; pdf.line(L0, 805, R0, 805, 0.3, '0.8 0.8 0.8'); pdf.text(L0, 818, '9e-legere.com · ' + T('depot'), 8, false, null, GREY); pdf.text(R0, 818, (i + 1) + ' / ' + pdf.pages.length, 8, false, 'r', GREY); });
    return pdf.blob();
  }

  // live controls of the work pages
  document.addEventListener('change', function (e) {
    var el = e.target; if (!el.classList) return;
    if (el.classList.contains('dp-live')) { dpLiveSave(el); return; }
    if (el.classList.contains('dp-docst')) {
      var id = el.getAttribute('data-id'), v = el.value;
      track(t('saving'), sb.from('depot_docs').update({ status: v }).eq('id', id).then(q)).then(function () {
        (S.dpDocs || []).forEach(function (x) { if (x.id === id) x.status = v; }); var tr = el.closest('tr'); if (tr) tr.className = 'st-' + v; dpFlash(el, true);
      }).catch(fail);
      return;
    }
    if (el.classList.contains('dp-sf')) { dpSaleSet(el); return; }
    if (el.classList.contains('dp-sl-add') && el.value && S.sale) {
      var it = dpItem(el.value);
      if (it) S.sale.lines.push({ item_id: it.id, desc: dpName(it), qty: '1', price: it.price || '' });
      keepScroll(render); return;
    }
    if (el.name === 'invoices' && el.closest('#f-seller')) { var inv = el.closest('form').querySelector('.dp-inv'); if (inv) inv.hidden = !el.checked; }
    if (el.classList.contains('dp-addex') && el.value && !S.draft) {
      var did = el.getAttribute('data-depot'), it2 = dpItem(el.value);
      track(t('saving'), sb.from('depot_stock').upsert({ item_id: it2.id, depot_id: did, qty: null }).then(q)).then(function () {
        (it2.stock = it2.stock || []).push({ depot: did, qty: '' }); keepScroll(render);
      }).catch(fail);
    }
  });
  document.addEventListener('input', function (e) {
    var el = e.target; if (el.classList && el.classList.contains('dp-sf') && el.type === 'text') dpSaleSet(el);
  });
  function dpWorkClick(act, el) {
    if (act === 'dp-seller-save') { dpSellerSave(); return true; }
    if (act === 'dp-pdf') { var doc = (S.dpDocs || []).filter(function (x) { return x.id === el.getAttribute('data-id'); })[0]; if (doc) dpDownload(doc); return true; }
    if (act === 'dp-sl-del' && S.sale) { S.sale.lines.splice(+el.getAttribute('data-i'), 1); keepScroll(render); return true; }
    if (act === 'dp-sl-free' && S.sale) { S.sale.lines.push({ item_id: null, desc: '', qty: '1', price: '' }); keepScroll(render); var ins = main.querySelectorAll('.dp-lines tbody tr:last-child input'); if (ins[0]) ins[0].focus(); return true; }
    if (act === 'dp-sale-preview' && S.sale) { var w = window.open(URL.createObjectURL(dpPdf(dpSaleDoc(S.sale, dpData()))), '_blank'); if (!w) toast(t('dp_popup'), true); return true; }
    if (act === 'dp-sale-issue') { dpSaleIssue(); return true; }
    if (act === 'dp-editp') { S.edit = true; location.hash = '#depot/' + encodeURIComponent(el.getAttribute('data-id')); return true; }
    if (act === 'dp-unstock' && !S.draft) {
      if (!window.confirm(t('dp_unstock_q'))) return true;
      var iid = el.getAttribute('data-item'), did = el.getAttribute('data-depot'), it = dpItem(iid);
      track(t('saving'), sb.from('depot_stock').delete().eq('item_id', iid).eq('depot_id', did).then(q)).then(function () {
        it.stock = (it.stock || []).filter(function (s) { return s.depot !== did; }); keepScroll(render);
      }).catch(fail);
      return true;
    }
    if (act === 'dp-new' && !S.draft) {
      // opens the new product's page in edit mode; it is written to the database only when saved there
      var did2 = el.getAttribute('data-depot');
      S.edit = true; makeDraft('depot');
      var np = { id: dpNewId('p'), _new: true, name: {}, price: '', desc: {}, photos: [], page: '', ver: '', created_by: dpMe(), stock: did2 ? [{ depot: did2, qty: '' }] : [] };
      np.name[S.lang] = ''; np.desc[S.lang] = '';
      S.draft.dep.items.push(np); S.dirty = true; S.dpCarry = true;
      location.hash = '#depot/' + np.id; return true;
    }
    return false;
  }

  /* ------------------------------------------------------------------ Depot phase 4: cart (per browser and user), requests to depots, managers' decisions */
  function dpCartKey() { return 'dp-cart-' + (dpMe() || 'anon'); }
  function dpCart() { try { var c = JSON.parse(localStorage.getItem(dpCartKey()) || '[]'); return Array.isArray(c) ? c : []; } catch (e) { return []; } }
  function dpCartPut(c) { try { localStorage.setItem(dpCartKey(), JSON.stringify(c)); } catch (e) {} }
  function dpCartN() { var n = 0; dpCart().forEach(function (x) { n += x.qty || 0; }); return n; }
  function dpCartAdd(iid, did, qty) {
    var c = dpCart(), ex = c.filter(function (x) { return x.item === iid && x.depot === did; })[0];
    if (ex) ex.qty += qty; else c.push({ item: iid, depot: did, qty: qty });
    dpCartPut(c);
  }
  function dpBuyerLinks() {
    if (!isMember()) return '';
    var n = dpCartN();
    return '<a class="btn-ghost dp-cart-l" href="#depot-cistella">🛒 ' + esc(t('dp_cart_h')) + (n ? ' <b class="dp-badge">' + n + '</b>' : '') + '</a>' +
      '<a class="btn-ghost dp-cart-l" href="#depot-comandes">' + esc(t('dp_my_orders')) + '</a>';
  }
  // which depot an item is bought from: the one chosen on the product page, or the only one that has it
  function dpBuy(el, go) {
    if (!S.session) { openLogin(); return; }
    if (!isMember()) { toast(t('dp_members_only'), true); return; }
    var iid = el.getAttribute('data-item'), it = dpItem(iid); if (!it) return;
    var av = dpAvail(S.depot, it).deps;
    var sel = main.querySelector('.dp-pdep'), did = sel ? sel.value : (av.length === 1 ? av[0] : '');
    if (!did) { if (av.length > 1) { location.hash = '#depot/' + encodeURIComponent(iid); return; } toast(t('dp_not_avail'), true); return; }
    var qi = main.querySelector('.dp-qty'), qty = qi ? Math.max(1, dpInt(qi.value) || 1) : 1;
    dpCartAdd(iid, did, qty);
    if (go) { location.hash = '#depot-cistella'; return; }
    toast(t('dp_added').replace('{p}', dpName(it)));
    var l = main.querySelector('a.dp-cart-l[href="#depot-cistella"]'); if (l) l.innerHTML = '🛒 ' + esc(t('dp_cart_h')) + ' <b class="dp-badge">' + dpCartN() + '</b>';
  }

  function depotCartView(d) {
    var head = '<section class="view depot-work" data-view="depot">' + dpCrumb(d, t('dp_cart_h')) + '<div class="piece-head"><h2 class="page-title" tabindex="-1">' + esc(t('dp_cart_h')) + '</h2>' + dpBuyerLinks() + '</div>';
    var c = dpCart().filter(function (x) { return dpItem(x.item) && dpDepot(d, x.depot); });
    if (!c.length) return head + '<p class="muted">' + esc(t('dp_cart_empty')) + '</p><p><a class="btn" href="#depot">' + esc(t('dp_back')) + '</a></p></section>';
    S.cartForm = S.cartForm || {};
    var groups = {}; c.forEach(function (x) { (groups[x.depot] = groups[x.depot] || []).push(x); });
    return head + '<p class="dp-note">' + esc(t('dp_cart_hint')) + '</p>' + Object.keys(groups).map(function (did) {
      var dep = dpDepot(d, did), f = S.cartForm[did] = S.cartForm[did] || { pref: 'hand', address: '', note: '' }, sub = 0;
      var rows = groups[did].map(function (x) {
        var it = dpItem(x.item), pr = dpNum(it.price) || 0; sub += pr * x.qty;
        var st = (it.stock || []).filter(function (s) { return s.depot === did; })[0], n = st ? dpInt(st.qty) : null;
        return '<tr><td>' + dpThumb(dpItemImg(it), 'dp-dash-img') + '</td><td><a href="#depot/' + encodeURIComponent(it.id) + '">' + esc(dpName(it)) + '</a>' + (n != null && x.qty > n ? '<small class="dp-warn">' + esc(t('dp_more_than_stock').replace('{n}', n)) + '</small>' : '') + '</td>' +
          '<td class="dp-num">' + esc(dpPrice(it.price) || '—') + '</td><td><input type="number" min="1" class="dp-cq" data-item="' + esc(it.id) + '" data-depot="' + esc(did) + '" value="' + x.qty + '" aria-label="' + esc(t('dp_qty')) + '"></td>' +
          '<td class="dp-num">' + esc(dpPrice(pr * x.qty)) + '</td><td><button type="button" class="mini del" data-act="dp-cdel" data-item="' + esc(it.id) + '" data-depot="' + esc(did) + '" aria-label="' + esc(t('remove')) + '">' + BIN + '</button></td></tr>';
      }).join('');
      return '<section class="dp-dash"><h3 class="dp-dash-h">' + esc(t('dp_depot')) + ': ' + esc(dpDepName(dep)) + (plain(L(dep.place)) ? ' <span class="muted">· ' + esc(plain(L(dep.place))) + '</span>' : '') + '</h3>' +
        '<table class="dp-stock dp-dash-t"><thead><tr><th></th><th>' + esc(t('dp_product')) + '</th><th>' + esc(t('dp_price')) + '</th><th>' + esc(t('dp_qty')) + '</th><th>' + esc(t('dp_amount')) + '</th><th></th></tr></thead><tbody>' + rows + '</tbody></table>' +
        '<p class="dp-sub">' + esc(t('dp_subtotal')) + ': <b>' + esc(dpPrice(sub)) + '</b> <small class="muted">' + esc(t('dp_sub_hint')) + '</small></p>' +
        '<div class="dp-seg" role="radiogroup"><span class="dp-lbl">' + esc(t('dp_pref')) + '</span><label><input type="radio" name="pref-' + esc(did) + '" class="dp-cg" data-depot="' + esc(did) + '" data-k="pref" value="hand"' + (f.pref === 'hand' ? ' checked' : '') + '> ' + esc(t('dp_hand')) + '</label>' +
          '<label><input type="radio" name="pref-' + esc(did) + '" class="dp-cg" data-depot="' + esc(did) + '" data-k="pref" value="ship"' + (f.pref === 'ship' ? ' checked' : '') + '> ' + esc(t('dp_ship')) + '</label></div>' +
        (f.pref === 'ship' ? '<label class="dp-fld wide"><span>' + esc(t('dp_ship_addr')) + '</span><input type="text" class="dp-cg dp-sf0" data-depot="' + esc(did) + '" data-k="address" value="' + esc(f.address) + '"></label>' : '') +
        '<label class="dp-fld wide"><span>' + esc(t('dp_note_seller')) + '</span><input type="text" class="dp-cg dp-sf0" data-depot="' + esc(did) + '" data-k="note" value="' + esc(f.note) + '"></label>' +
        '<p class="dp-sale-btns"><button type="button" class="btn" data-act="dp-send" data-depot="' + esc(did) + '">' + esc(t('dp_send').replace('{d}', dpDepName(dep))) + '</button></p></section>';
    }).join('') + '</section>';
  }
  function dpSend(did) {
    var f = (S.cartForm || {})[did] || { pref: 'hand', address: '', note: '' };
    if (f.pref === 'ship' && !f.address.trim()) { toast(t('dp_need_addr'), true); return; }
    var mine = dpCart().filter(function (x) { return x.depot === did; }), names = {};
    mine.forEach(function (x) { var it = dpItem(x.item); if (it) names[it.id] = dpName(it); });
    var p = { depot_id: did, lines: mine.map(function (x) { return { item_id: x.item, qty: x.qty }; }), pref_delivery: f.pref, address: f.address, note: f.note, lang: S.lang, names: names };
    track(t('dp_sending'), sb.rpc('depot_order_create', { p: p }).then(q)).then(function (o) {
      o = Array.isArray(o) ? o[0] : o; if (o && o.id) dpMail({ event: 'order_created', order_id: o.id });
      dpCartPut(dpCart().filter(function (x) { return x.depot !== did; })); delete S.cartForm[did]; S.dpOrders = null;
      toast(t('dp_sent')); location.hash = '#depot-comandes';
    }).catch(fail);
  }

  function dpLoadOrders(force) {
    if (S.dpOrders && !force) return Promise.resolve(S.dpOrders);
    return sb.rpc('depot_orders_expire').then(function () {
      return sb.from('depot_orders').select('*').order('created_at', { ascending: false });
    }).then(function (r) { S.dpOrders = q(r) || []; return S.dpOrders; });
  }
  function dpOrderLines(o) {
    return '<table class="dp-stock dp-olines"><tbody>' + (o.lines || []).map(function (l) {
      return '<tr><td>' + esc(l.desc) + '</td><td class="dp-num">× ' + esc(l.qty) + '</td><td class="dp-num">' + esc(dpPrice(l.price)) + '</td><td class="dp-num">' + esc(dpPrice((Number(l.qty) || 0) * (Number(l.price) || 0))) + '</td></tr>';
    }).join('') + '</tbody></table>';
  }
  function dpStChip(st) { return '<span class="dp-st dp-st-' + esc(st) + '">' + esc(t('dp_o_' + st)) + '</span>'; }
  function depotMyOrdersView(d) {
    var head = '<section class="view depot-work" data-view="depot">' + dpCrumb(d, t('dp_my_orders')) + '<div class="piece-head"><h2 class="page-title" tabindex="-1">' + esc(t('dp_my_orders')) + '</h2>' + dpBuyerLinks() + '</div>';
    if (!S.dpOrders) { dpLoadOrders().then(function () { if (routeId() === 'depot-comandes') render(); }).catch(fail); return head + '<p class="muted">' + esc(t('loading')) + '</p></section>'; }
    var mine = S.dpOrders.filter(function (o) { return o.buyer_id === dpMe(); });
    if (!mine.length) return head + '<p class="muted">' + esc(t('dp_no_orders')) + '</p></section>';
    return head + mine.map(function (o) {
      return '<article class="dp-dash dp-order"><h3 class="dp-dash-h">' + esc(o.number) + ' ' + dpStChip(o.status) + '</h3>' +
        '<p class="muted">' + esc(dpDate(o.created_at)) + ' · ' + esc(t('dp_depot')) + ': ' + esc(o.depot_name) + ' · ' + esc(t('dp_pref')) + ': ' + esc(t(o.pref_delivery === 'ship' ? 'dp_ship' : 'dp_hand')) + '</p>' +
        dpOrderLines(o) + (o.note ? '<p><b>' + esc(t('dp_note')) + ':</b> ' + esc(o.note) + '</p>' : '') +
        (o.reply ? '<p class="dp-note"><b>' + esc(t('dp_reply')) + ':</b> ' + esc(o.reply) + '</p>' : '') +
        (o.status === 'pending' ? '<p class="muted">' + esc(t('dp_expires').replace('{d}', dpDate(o.expires_at))) + '</p><p><button type="button" class="btn-ghost" data-act="dp-ocancel" data-id="' + esc(o.id) + '">' + esc(t('dp_ocancel')) + '</button></p>' : '') +
        (o.status === 'accepted' && o.doc_id ? '<p class="dp-note">' + esc(t('dp_accepted_hint')) + '</p><p><button type="button" class="btn" data-act="dp-odoc" data-id="' + esc(o.doc_id) + '">' + esc(t('dp_odoc')) + '</button></p>' : '') +
        '</article>';
    }).join('') + '</section>';
  }

  // managers: incoming requests of their depots, pending first; accepting issues the document
  function depotOrdersView(d) {
    var head = dpWorkHead(d, 'depot-ordres', t('dp_w_orders'));
    if (!S.dpOrders || S.dpSeller === undefined) { Promise.all([dpLoadOrders(), dpLoadSeller()]).then(function () { if (routeId() === 'depot-ordres') render(); }).catch(fail); return head + '<p class="muted">' + esc(t('loading')) + '</p></section>'; }
    var mine = dpMine(d), list = S.dpOrders.filter(function (o) { return mine.indexOf(o.depot_id) > -1; });
    var pend = list.filter(function (o) { return o.status === 'pending'; }), rest = list.filter(function (o) { return o.status !== 'pending'; });
    var ok = S.dpSeller && S.dpSeller.legal_name;
    S.dec = S.dec || {};
    var pendHtml = pend.map(function (o) {
      var st = S.dec[o.id] = S.dec[o.id] || { lines: clone(o.lines).map(function (l) { l.qty = String(l.qty); l.price = String(l.price); return l; }), delivery: o.pref_delivery, shipping: '', discount: '', event: '', note: '', reply: '', take: true };
      var b = o.buyer || {}, P = 'dec.' + o.id;
      return '<article class="dp-dash dp-order"><h3 class="dp-dash-h">' + esc(o.number) + ' ' + dpStChip(o.status) + '</h3>' +
        '<p><b>' + esc(b.name || '—') + '</b>' + (b.nom_guerre ? ' « ' + esc(b.nom_guerre) + ' »' : '') + (b.email ? ' · <a href="mailto:' + esc(b.email) + '">' + esc(b.email) + '</a>' : '') + '</p>' +
        '<p class="muted">' + esc(dpDate(o.created_at)) + ' · ' + esc(t('dp_depot')) + ': ' + esc(o.depot_name) + ' · ' + esc(t('dp_expires').replace('{d}', dpDate(o.expires_at))) + '</p>' +
        '<p>' + esc(t('dp_pref')) + ': <b>' + esc(t(o.pref_delivery === 'ship' ? 'dp_ship' : 'dp_hand')) + '</b>' + (o.address ? ' · ' + esc(o.address) : '') + '</p>' +
        (o.note ? '<p class="dp-note"><b>' + esc(t('dp_note')) + ':</b> ' + esc(o.note) + '</p>' : '') +
        '<table class="dp-stock dp-lines"><thead><tr><th>' + esc(t('dp_desc_l')) + '</th><th>' + esc(t('dp_qty')) + '</th><th>' + esc(t('dp_price')) + ' (€)</th></tr></thead><tbody>' + st.lines.map(function (l, i) {
          return '<tr><td>' + esc(l.desc) + '</td><td><input type="text" inputmode="numeric" class="dp-dc dp-n" data-o="' + esc(o.id) + '" data-k="lines.' + i + '.qty" value="' + esc(l.qty) + '"></td>' +
            '<td><input type="text" inputmode="decimal" class="dp-dc dp-n" data-o="' + esc(o.id) + '" data-k="lines.' + i + '.price" value="' + esc(l.price) + '"></td></tr>';
        }).join('') + '</tbody></table>' +
        '<div class="dp-seg" role="radiogroup"><span class="dp-lbl">' + esc(t('dp_delivery')) + '</span><label><input type="radio" name="dl-' + esc(o.id) + '" class="dp-dc dp-dre" data-o="' + esc(o.id) + '" data-k="delivery" value="hand"' + (st.delivery === 'hand' ? ' checked' : '') + '> ' + esc(t('dp_hand')) + '</label>' +
          '<label><input type="radio" name="dl-' + esc(o.id) + '" class="dp-dc dp-dre" data-o="' + esc(o.id) + '" data-k="delivery" value="ship"' + (st.delivery === 'ship' ? ' checked' : '') + '> ' + esc(t('dp_ship')) + '</label></div>' +
        '<div class="dp-row3">' + (st.delivery === 'ship' ? '<label class="dp-fld"><span>' + esc(t('dp_shipping')) + ' (€)</span><input type="text" inputmode="decimal" class="dp-dc" data-o="' + esc(o.id) + '" data-k="shipping" value="' + esc(st.shipping) + '"></label>'
            : '<label class="dp-fld"><span>' + esc(t('dp_event')) + '</span><input type="text" class="dp-dc" data-o="' + esc(o.id) + '" data-k="event" value="' + esc(st.event) + '"></label>') +
          '<label class="dp-fld"><span>' + esc(t('dp_discount')) + ' (€)</span><input type="text" inputmode="decimal" class="dp-dc" data-o="' + esc(o.id) + '" data-k="discount" value="' + esc(st.discount) + '"></label></div>' +
        '<label class="dp-fld wide"><span>' + esc(t('dp_note')) + ' (PDF)</span><input type="text" class="dp-dc" data-o="' + esc(o.id) + '" data-k="note" value="' + esc(st.note) + '"></label>' +
        '<label class="dp-fld wide"><span>' + esc(t('dp_reply_l')) + '</span><input type="text" class="dp-dc" data-o="' + esc(o.id) + '" data-k="reply" value="' + esc(st.reply) + '"></label>' +
        '<label class="dp-check"><input type="checkbox" class="dp-dc" data-o="' + esc(o.id) + '" data-k="take"' + (st.take ? ' checked' : '') + '> ' + esc(t('dp_take_stock')) + '</label>' +
        '<table class="dp-tot" data-o="' + esc(o.id) + '">' + dpTotalsHtml(st) + '</table>' +
        '<p class="dp-sale-btns"><button type="button" class="btn-ghost" data-act="dp-oreject" data-id="' + esc(o.id) + '">' + esc(t('dp_oreject')) + '</button>' +
          (ok ? '<button type="button" class="btn" data-act="dp-oaccept" data-id="' + esc(o.id) + '">' + esc(t('dp_oaccept')) + '</button>' : '<a class="btn" href="#depot-dades">' + esc(t('dp_w_details')) + '</a>') + '</p></article>';
    }).join('');
    var restHtml = rest.length ? '<h3 class="sum-h">' + esc(t('dp_o_done')) + '</h3><div class="table-scroll"><table class="dp-stock dp-docs"><thead><tr><th>' + esc(t('dp_doc_no')) + '</th><th>' + esc(t('dp_doc_date')) + '</th><th>' + esc(t('dp_buyer')) + '</th><th>' + esc(t('dp_depot')) + '</th><th>' + esc(t('dp_status')) + '</th><th></th></tr></thead><tbody>' +
      rest.map(function (o) {
        return '<tr><td>' + esc(o.number) + '</td><td>' + esc(dpDate(o.created_at)) + '</td><td>' + esc((o.buyer || {}).name || '') + '</td><td>' + esc(o.depot_name) + '</td><td>' + dpStChip(o.status) + '</td>' +
          '<td>' + (o.doc_id ? '<button type="button" class="btn-small" data-act="dp-odoc" data-id="' + esc(o.doc_id) + '">PDF</button>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>' : '';
    return head + (ok ? '' : '<p class="dp-note">' + esc(t('dp_need_details')) + '</p>') +
      (pend.length ? pendHtml : '<p class="muted">' + esc(t('dp_no_pending')) + '</p>') + restHtml + '</section>';
  }
  function dpDecSet(el) {
    var oid = el.getAttribute('data-o'), st = (S.dec || {})[oid]; if (!st) return;
    if (el.type === 'radio' && !el.checked) return;
    setPath(st, el.getAttribute('data-k'), el.type === 'checkbox' ? el.checked : el.value);
    if (el.classList.contains('dp-dre')) { keepScroll(render); return; }
    var tb = main.querySelector('.dp-tot[data-o="' + oid + '"]'); if (tb) tb.innerHTML = dpTotalsHtml(st);
  }
  function dpDecide(oid, accept) {
    var st = (S.dec || {})[oid]; if (!st) return;
    if (!accept && !window.confirm(t('dp_oreject_q'))) return;
    if (accept && !window.confirm(t('dp_oaccept_q'))) return;
    var p = { accept: accept, reply: st.reply, delivery: st.delivery, event: st.event, shipping: dpNum(st.shipping) || 0, discount: dpNum(st.discount) || 0, note: st.note, take_stock: !!st.take,
      lines: st.lines.map(function (l) { return { item_id: l.item_id, desc: l.desc, qty: dpNum(l.qty) || 0, price: dpNum(l.price) || 0 }; }) };
    track(t('saving'), sb.rpc('depot_order_decide', { oid: oid, p: p }).then(q)).then(function (o) {
      o = Array.isArray(o) ? o[0] : o; delete S.dec[oid]; S.dpOrders = null; S.dpDocs = null;
      if (accept && o && o.doc_id) return dpDocById(o.doc_id).then(function (doc) { dpDownload(doc); dpMail({ event: 'order_decided', order_id: oid }, doc); }).then(function () { return loadPublic(); });
      dpMail({ event: 'order_decided', order_id: oid });
    }).then(function () { render(); }).catch(function (e) {
      var m = String(e && e.message || e);
      if (/SELLER_DETAILS_MISSING/.test(m)) toast(t('dp_need_details'), true); else if (/EXPIRED/.test(m)) { toast(t('dp_o_expired'), true); S.dpOrders = null; render(); } else fail(e);
    });
  }
  function dpDocById(id) { return sb.from('depot_docs').select('*').eq('id', id).maybeSingle().then(q); }
  function dpPendingN() {
    if (!dpCanEdit() || !S.dpOrders) return 0;
    var mine = dpMine(); return S.dpOrders.filter(function (o) { return o.status === 'pending' && mine.indexOf(o.depot_id) > -1; }).length;
  }

  document.addEventListener('change', function (e) {
    var el = e.target; if (!el.classList) return;
    if (el.classList.contains('dp-cq')) {
      var c = dpCart(), v = Math.max(1, dpInt(el.value) || 1);
      c.forEach(function (x) { if (x.item === el.getAttribute('data-item') && x.depot === el.getAttribute('data-depot')) x.qty = v; });
      dpCartPut(c); keepScroll(render); return;
    }
    if (el.classList.contains('dp-cg')) {
      var did = el.getAttribute('data-depot'), f = S.cartForm[did];
      if (el.type === 'radio' && !el.checked) return;
      f[el.getAttribute('data-k')] = el.value; if (el.type === 'radio') keepScroll(render); return;
    }
    if (el.classList.contains('dp-dc')) { dpDecSet(el); return; }
  });
  document.addEventListener('input', function (e) {
    var el = e.target; if (!el.classList) return;
    if (el.classList.contains('dp-cg') && el.type === 'text') { S.cartForm[el.getAttribute('data-depot')][el.getAttribute('data-k')] = el.value; return; }
    if (el.classList.contains('dp-dc') && el.type === 'text') dpDecSet(el);
  });
  function dpOrderClick(act, el) {
    if (act === 'dp-cart' || act === 'dp-order') { dpBuy(el, act === 'dp-order'); return true; }
    if (act === 'dp-cdel') { dpCartPut(dpCart().filter(function (x) { return !(x.item === el.getAttribute('data-item') && x.depot === el.getAttribute('data-depot')); })); keepScroll(render); return true; }
    if (act === 'dp-send') { dpSend(el.getAttribute('data-depot')); return true; }
    if (act === 'dp-ocancel') {
      if (!window.confirm(t('dp_ocancel_q'))) return true;
      var coid = el.getAttribute('data-id');
      track(t('saving'), sb.rpc('depot_order_cancel', { oid: coid }).then(q)).then(function () { dpMail({ event: 'order_cancelled', order_id: coid }); S.dpOrders = null; render(); }).catch(fail);
      return true;
    }
    if (act === 'dp-odoc') { track(t('loading'), dpDocById(el.getAttribute('data-id'))).then(function (doc) { if (doc) dpDownload(doc); }).catch(fail); return true; }
    if (act === 'dp-oaccept' || act === 'dp-oreject') { dpDecide(el.getAttribute('data-id'), act === 'dp-oaccept'); return true; }
    return false;
  }

  /* ------------------------------------------------------------------ 9e Simulator (game hosted in site/simulator/, notes editable like the other blocks) */
function campaignBlock() {
  const sp = ['camp_prep', 'camp_pending'];
  const body = CAMPAIGNS.map(c => '<section class="camp-block" aria-labelledby="camp-' + c.n + '"><h3 id="camp-' + c.n + '" class="camp-h">' + esc(t('camp_n').replace('{n}', c.n)) + ' · ' + esc(L(c.title)) + '</h3><ol class="camp-list">' +
    c.levels.map(l => '<li class="camp-lvl' + (l.n === 1 ? ' cur' : '') + '"><span class="camp-num">' + l.n + '</span><div><strong>' + esc(L(l.name)) + '</strong>' + (l.desc ? '<p class="muted">' + esc(L(l.desc)) + '</p>' : '') + '</div><span class="camp-tag">' + esc(t(l.n === 1 ? sp[0] : sp[1])) + '</span></li>').join('') +
    '</ol></section>').join('');
  return '<section class="camp-wrap" aria-labelledby="camp-main"><h3 id="camp-main" class="camp-main">' + esc(t('camp_title')) + '</h3><p class="muted">' + esc(t('camp_intro')) + '</p>' + body + '</section>';
}

  function simulatorView() {
    var site = S.edit && S.draft && S.draft.site ? S.draft.site : S.site;
    var b = site.simulator || {};
    var title = S.edit ? (b.title || {})[S.lang] : (L(b.title) || t('sim_title'));
    var body = S.edit ? (b.html || {})[S.lang] : L(b.html);
    return '<section class="view" data-view="simulator"><p class="crumb"><a href="#">' + esc(t('home')) + '</a> <span aria-hidden="true">/</span> ' + esc(plain(L(b.title)) || t('sim_title')) + '</p>' +
      '<div class="piece-head">' + F('site.simulator.title.' + S.lang, title, 'h2', 'page-title', { raw: 1, single: 1, attr: ' tabindex="-1"' }) + penBtn() + '</div>' +
      '<p class="muted">' + esc(t('sim_intro')) + '</p>' +
      '<div class="sim-box" id="sim-box"><div class="sim-tools"><button type="button" class="btn-ghost sim-fs" data-act="sim-fit" aria-label="' + esc(t('sim_fit')) + '" data-tip="' + esc(t('sim_fit')) + '"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M8 10V8h2M16 10V8h-2M8 14v2h2M16 14v2h-2"/></svg></button><button type="button" class="btn-ghost sim-fs" data-act="sim-fs" aria-label="' + esc(t('sim_fs')) + '" data-tip="' + esc(t('sim_fs')) + '"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg></button></div>' +
      '<iframe id="sim-frame" src="simulator/index.html?v=' + encodeURIComponent(window.ASSET_V || '') + '&lang=' + encodeURIComponent(S.lang || 'ca') + '" title="' + esc(t('sim_title')) + '" allow="microphone; fullscreen" style="display:block;width:100%;height:78vh;min-height:520px;border:1px solid var(--line,#ccc);border-radius:6px;background:#fff"></iframe></div>' +
      '<div class="table-wrap block-simulator">' + F('site.simulator.html.' + S.lang, body, 'div', 'block-html', { raw: 1 }) + '</div>' + campaignBlock() + '</section>';
  }

  /* ------------------------------------------------------------------ search inside the regulations and the inspections */
  function searchBar(kind) {
    return '<form class="ra-search" role="search" data-kind="' + kind + '" onsubmit="return false"><input type="search" class="ra-q" id="ra-q-' + kind + '" autocomplete="off" placeholder="' + esc(t('search_' + kind)) + '" aria-label="' + esc(t('search_' + kind)) + '">' +
      '<span class="ra-count muted" aria-live="polite"></span></form>';
  }
  function foldText(x) { return String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function raSearch(form) {
    var kind = form.getAttribute('data-kind'), q = foldText(form.querySelector('input').value).trim(), cnt = form.querySelector('.ra-count');
    var box = document.getElementById(kind === 'insp' ? 'ra-insp' : 'ra-regs'); if (!box) return;
    var blocks = Array.prototype.slice.call(box.querySelectorAll('details.reg, details.insp'));
    Array.prototype.forEach.call(box.querySelectorAll('.hit'), function (x) { x.classList.remove('hit'); });
    if (!q) { blocks.forEach(function (d) { d.open = false; }); cnt.textContent = ''; return; }
    var words = q.split(/\s+/).filter(Boolean), first = null, n = 0;
    blocks.forEach(function (d) {
      // regulations: match each regulation entry inside a year block; inspections: the whole block
      var units = kind === 'regs' ? Array.prototype.slice.call(d.querySelectorAll('.ra-reg')) : [d];
      var any = false;
      units.forEach(function (u) {
        var txt = foldText((kind === 'regs' ? d.querySelector('summary').textContent + ' ' : '') + u.textContent);
        if (words.every(function (w) { return txt.indexOf(w) > -1; })) { any = true; n++; u.classList.add('hit'); }
      });
      d.open = any;
      if (any && !first) first = d;
    });
    cnt.textContent = n ? t('n_results').replace('{n}', n) : t('no_results');
    if (first) {
      var tgt = first.querySelector('.hit') || first;
      window.scrollTo({ top: (first.getBoundingClientRect().top + window.scrollY) - 90, behavior: reduced() ? 'auto' : 'smooth' });
    }
  }
  var raTimer = null;
  document.addEventListener('input', function (e) {
    var inp = e.target.closest && e.target.closest('.ra-search input'); if (!inp) return;
    clearTimeout(raTimer); var f = inp.closest('form'); raTimer = setTimeout(function () { raSearch(f); }, 250);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.closest && e.target.closest('.ra-search')) { e.preventDefault(); clearTimeout(raTimer); raSearch(e.target.closest('form')); }
  });

  /* ------------------------------------------------------------------ view: all regulations and the inspections */
  function regsAllView() {
    var site = S.edit && S.draft && S.draft.site ? S.draft.site : S.site;
    var b = site.regs || {}, lg = S.lang;
    var V = function (k) { return S.edit ? (b[k] || {})[lg] : L(b[k]); };
    var title = V('title') || (S.edit ? '' : t('regs_page'));
    var out = '<section class="view regs-all" data-view="regulacions"><p class="crumb"><a href="#">' + esc(t('home')) + '</a> <span aria-hidden="true">/</span> <a href="#enciclopedia">' + esc(t('enc')) + '</a> <span aria-hidden="true">/</span> ' + esc(plain(L(b.title)) || t('regs_page')) + '</p>' +
      '<div class="piece-head">' + F('site.regs.title.' + lg, title, 'h2', 'page-title', { raw: 1, single: 1, attr: ' tabindex="-1"' }) + penBtn() + '</div>';
    var member = isMember();
    // 1. regulations: every text quoted on the item pages, merged by year and regulation
    out += '<section class="ra-part" aria-labelledby="ra-r"><h3 id="ra-r">' + esc(t('regs_h')) + '</h3>' + F('site.regs.intro_r.' + lg, V('intro_r'), 'p', 'ra-intro', { raw: 1 });
    if (!member) out += lockedHtml();
    else {
      // one block per year; inside it, one entry per regulation (names compared without accents, case or plural s)
      var norm = function (x) { return plain(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\b(\w+?)s\b/g, '$1').replace(/[^a-z0-9]+/g, ' ').trim(); };
      var years = {}, ylist = [];
      S.allOrder.forEach(function (pid) {
        ((S.priv[pid] || {}).regs || []).forEach(function (r) {
          if (r.insp) return;
          var y = r.year || '?';
          if (!years[y]) { years[y] = { regs: {}, order: [] }; ylist.push(y); }
          var Y = years[y], key = norm(r.name);
          if (!Y.regs[key]) { Y.regs[key] = { name: r.name || '', parts: [], byText: {} }; Y.order.push(key); }
          var g = Y.regs[key];
          (r.parts || []).forEach(function (x) {
            if (!plain(x.fr || '') && !L(x.tr)) return;
            var tk = norm(x.label) + '|' + norm(x.fr);
            if (!g.byText[tk]) { g.byText[tk] = { label: x.label, fr: x.fr, tr: x.tr, pages: [] }; g.parts.push(g.byText[tk]); }
            if (g.byText[tk].pages.indexOf(pid) < 0) g.byText[tk].pages.push(pid);
          });
        });
      });
      ylist.sort();
      var ntexts = 0;
      ylist.forEach(function (y) { years[y].order.forEach(function (k) { ntexts += years[y].regs[k].parts.length; }); });
      out += searchBar('regs') + '<div class="regs" id="ra-regs"><div class="regs-head"><span>' + esc(t('n_regs').replace('{n}', ntexts)) + '</span><span></span>' +
        '<button type="button" class="regs-toggle" data-target="ra-regs" aria-expanded="false"><span class="when-closed">' + esc(t('open_all')) + '</span><span class="when-open">' + esc(t('close_all')) + '</span></button></div>';
      ylist.forEach(function (y) {
        var Y = years[y];
        Y.order.sort(function (a, b) { return plain(Y.regs[a].name).localeCompare(plain(Y.regs[b].name), 'fr'); });
        var names = Y.order.map(function (k) { return plain(Y.regs[k].name); });
        var body = Y.order.map(function (k) {
          var g = Y.regs[k];
          return '<div class="ra-reg"><h4 lang="fr">' + clean(g.name) + '</h4>' + g.parts.map(function (x) {
            var lb = x.label ? '<b>' + clean(x.label) + '.</b> ' : '';
            return '<div class="reg-body"><div class="orig"><p lang="fr">' + lb + clean(x.fr) + '</p></div><div class="tr"><p>' + lb + clean(lg === 'fr' ? '' : L(x.tr)) + '</p></div></div>' +
              '<p class="reg-pages">' + esc(t('regs_in')) + ' ' + x.pages.map(tlink).join(' ') + '</p>';
          }).join('') + '</div>';
        }).join('');
        out += '<details class="reg yr" id="ra-' + esc(y) + '"><summary><span class="reg-date"><b class="yr-y">' + esc(y) + '</b> — <span lang="fr">' + esc(names.join(' · ')) + '</span></span>' +
          '<span class="yr-count">' + Y.order.length + '</span><span class="chev" aria-hidden="true"></span></summary>' + body + '</details>';
      });
      out += '</div>';
    }
    out += '</section>';
    // 2. inspections: readable transcriptions
    out += '<section class="ra-part" aria-labelledby="ra-i"><h3 id="ra-i">' + esc(t('insp_h')) + '</h3>' + F('site.regs.intro_i.' + lg, V('intro_i'), 'p', 'ra-intro', { raw: 1 });
    if (!member) out += lockedHtml();
    else if (!(S.insp || []).length) out += '<p class="muted">' + esc(t('insp_none')) + '</p>';
    else out += searchBar('insp') + '<div class="insp-list" id="ra-insp"><div class="regs-head"><span>' + esc(t('n_insp').replace('{n}', S.insp.length)) + '</span><span></span>' +
      '<button type="button" class="regs-toggle" data-target="ra-insp" aria-expanded="false"><span class="when-closed">' + esc(t('open_all')) + '</span><span class="when-open">' + esc(t('close_all')) + '</span></button></div>' +
      S.insp.map(function (row) { return inspHtml(row.id, row.content || {}); }).join('') + '</div>';
    out += '</section></section>';
    return out;
  }
  function inspHtml(id, c) {
    var lg = S.lang;
    var sheets = (c.sheets || []).map(function (sh) {
      var head = L(sh.head) || [], ncol = head.length || 7;
      var rows = (sh.rows || []).map(function (r) {
        if (r[0] === '§') return '<tr class="insp-grp"><th colspan="' + ncol + '" scope="rowgroup">' + esc(L((c.groups || {})[r[1]]) || r[1]) + '</th></tr>';
        return '<tr><th scope="row" lang="fr">' + esc(r[0]) + '</th>' + r.slice(1).map(function (v) { return '<td>' + (v ? esc(v) : '<span class="muted" aria-label="—">″</span>') + '</td>'; }).join('') + '</tr>';
      }).join('');
      return '<section class="insp-sheet"><h5 lang="fr">' + esc(sh.title) + '</h5><p class="insp-unit" lang="fr">' + esc(sh.unit || '') + '</p>' +
        '<div class="cmp-wrap"><table class="cmp insp-table"><thead><tr>' + head.map(function (h) { return '<th scope="col">' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
        (sh.obs ? '<div class="reg-body insp-obs"><div class="orig"><span class="lbl">' + esc(t('insp_obs')) + '</span><p lang="fr">' + esc(sh.obs) + '</p></div><div class="tr"><span class="lbl">' + esc(t('tr_text')) + '</span><p>' + esc(lg === 'fr' ? '' : L(c.obs_tr)) + '</p></div></div>' : '') +
        (sh.sig ? '<p class="insp-sig" lang="fr">' + esc(sh.sig) + '</p>' : '') + '</section>';
    }).join('');
    var notes = LA(c.notes);
    return '<details class="insp" id="insp-' + esc(id) + '"><summary><span class="insp-sum"><span class="insp-t"><span class="yr-y">' + esc(c.year || '') + '</span> — <span lang="fr">' + esc(c.title || '') + '</span></span>' +
      '<span class="insp-meta" lang="fr">' + esc([c.date, c.place].filter(Boolean).join(', ')) + '</span></span><span class="chev" aria-hidden="true"></span></summary><div class="insp-body">' +
      (L(c.summary) ? '<p>' + esc(L(c.summary)) + '</p>' : '') +
      (notes.length ? '<div class="insp-notes"><h5>' + esc(t('insp_notes')) + '</h5><ul>' + notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul></div>' : '') +
      '<h5 class="insp-tr-h">' + esc(t('insp_tr')) + '</h5>' + sheets +
      ((c.pages || []).length ? '<p class="reg-pages">' + esc(t('regs_in')) + ' ' + c.pages.map(tlink).join(' ') + '</p>' : '') + '</div></details>';
  }
  function tlink(id) {
    var p = S.byId[id]; if (!p) return '';
    return '<a class="tlink" href="#' + id + '"><span lang="fr">' + esc(p.name || id) + '</span></a>';
  }
  function relHtml(id) {
    var rows = [], par = parentOf(id);
    if (par && isSection(par)) par = null;
    if (par) {
      rows.push(['part_of', [par]]);
      var sib = (S.children[par] || []).filter(function (x) { return x !== id; });
      if (sib.length) rows.push(['siblings', sib]);
    }
    if ((S.children[id] || []).length) rows.push(['subparts', S.children[id]]);
    var rel = (S.byId[id].related || []).filter(function (x) { return S.byId[x]; });
    if (rel.length) rows.push(['see_also', rel]);
    if (!rows.length) return '';
    return '<div class="rel">' + rows.map(function (r) { return '<p class="rel-row"><span class="rel-k">' + esc(t(r[0])) + '</span>' + r[1].map(tlink).join('') + '</p>'; }).join('') + '</div>';
  }

  /* ------------------------------------------------------------------ images inside the description and model versions */
  var FIGRE = /^\[\[fig:([a-z0-9]+)\]\]$/;
  function figHtml(c, fid, E) {
    var f = (c.figs || {})[fid]; if (!f || !f.src) return '';
    if (E) {
      return '<figure class="fig-r fig-ed" contenteditable="false" data-fig="' + esc(fid) + '"><button type="button" class="fig-x" data-act="fig-del" data-fig="' + esc(fid) + '" aria-label="' + esc(t('remove_img')) + '" title="' + esc(t('remove_img')) + '">✕</button>' +
        '<img src="' + imgSrc(f.src) + '" alt=""><figcaption class="ed" contenteditable="true" data-single="1" data-path="page.content.figs.' + fid + '.cap.' + S.lang + '" data-ph="' + esc(t('fig_cap_ph')) + '">' + clean((f.cap || {})[S.lang] || '') + '</figcaption></figure>';
    }
    var cap = L(f.cap);
    return '<figure class="fig-r"><a href="' + imgSrc(f.src) + '" target="_blank" rel="noopener"><img src="' + imgSrc(f.src) + '" alt="' + esc(plain(cap)) + '" loading="lazy"></a>' + (cap ? '<figcaption>' + clean(cap) + '</figcaption>' : '') + '</figure>';
  }
  // after translation, every language gets the image markers at the same paragraph positions as the edited one
  function syncFigs(c, lang) {
    var d = c && c.desc; if (!d || !Array.isArray(d[lang])) return;
    var pos = [], used = {};
    d[lang].forEach(function (x, i) { var m = String(x).trim().match(FIGRE); if (m) { pos.push([i, '[[fig:' + m[1] + ']]']); used[m[1]] = 1; } });
    LANGS.forEach(function (k) {
      if (k === lang || !Array.isArray(d[k])) return;
      var a = d[k].filter(function (x) { return String(x).indexOf('[[fig:') < 0; });
      pos.forEach(function (q2) { a.splice(Math.min(q2[0], a.length), 0, q2[1]); });
      d[k] = a;
    });
    if (c.figs) Object.keys(c.figs).forEach(function (id) { if (!used[id]) delete c.figs[id]; });
  }
  function stChip(st) { return '<span class="st-chip st-' + st + '">' + esc(t('sst_' + st)) + '</span>'; }
  function versionsHtml(id, c, E, src) {
    var vs = src ? src.vs : (c.versions || []), lg = S.lang, cp = src ? src.cp : 'page.content.versions';
    if (!vs.length && !E) return '';
    var VS = function (v) { return E ? ((v.specs || {})[lg] || []) : LA(v.specs); };
    var html = '<h3 class="sum-h">' + esc(t('evol_h')) + '</h3>';
    // reading mode: a clickable timeline that shows one model at a time (the 9e one first); edit mode keeps every model open
    var sel = -1;
    if (!E && vs.length) {
      var ds = vs.length - 1;
      for (var q = 0; q < vs.length; q++) if (vs[q].nine) { ds = q; break; }
      sel = (S.verSel && S.verSel[id] != null && S.verSel[id] < vs.length) ? S.verSel[id] : ds;
    }
    if (vs.length) html += '<ol class="vtl' + (E ? '' : ' sel-mode') + '">' + vs.map(function (v, i) {
      return '<li class="' + (v.nine ? 'nine' : '') + (i === sel ? ' sel' : '') + '"><a href="#' + id + '-ver-' + i + '" data-act="' + (E ? 'ver-open' : 'ver-sel') + '" data-i="' + i + '"' + (i === sel ? ' aria-current="true"' : '') + '><span class="vtl-dot" aria-hidden="true"></span><span class="vtl-y">' + esc(v.year || '—') + '</span>' +
        (v.nine ? '<span class="nine-b">9e</span>' : '') + '</a></li>';
    }).join('') + '</ol>';
    html += vs.map(function (v, i) {
      var sp = VS(v), sPath = cp + '.' + i + '.specs.' + lg;
      var specs = (sp.length || E) ? '<table class="ver-specs">' + sp.map(function (r, j) {
        return '<tr' + rowAttr(sPath, j) + '><th scope="row">' + dragH(sPath, j) + F(sPath + '.' + j + '.0', r[0], 'span', '', { raw: 1, single: 1 }) + '</th><td>' + F(sPath + '.' + j + '.1', r[1], 'span', '', { raw: 1 }) + listBtns(sPath, j) + '</td></tr>';
      }).join('') + '</table>' + addBtn(sPath, 'pair', 'add_row') : '';
      var img = v.image ? '<figure class="fig-r"><img src="' + imgSrc(v.image) + '" alt="" loading="lazy"></figure>' : '';
      var body = E
        ? '<div class="ver-ed"><label>' + esc(t('year')) + ' ' + F(cp + '.' + i + '.year', v.year, 'span', 'ver-year', { raw: 1, single: 1 }) + '</label>' +
          F(cp + '.' + i + '.title.' + lg, (v.title || {})[lg], 'p', 'ver-title', { raw: 1, single: 1, ph: t('ver_title_ph') }) +
          '<label class="ver-nine"><input type="checkbox" data-path="' + cp + '.' + i + '.nine"' + (v.nine ? ' checked' : '') + '> ' + esc(t('nine_label')) + '</label>' +
          '<p><button type="button" class="btn-small" data-act="img" data-target="' + cp + '.' + i + '.image">' + esc(t('change_img')) + '</button>' + listBtns(cp, i) + '</p></div>' +
          img + F(cp + '.' + i + '.text.' + lg, (v.text || {})[lg], 'div', 'ver-text', { pid: id }) + specs
        : img + F('', L(v.text), 'div', 'ver-text', { pid: id }) + specs;
      var head = '<span class="ver-y">' + esc(v.year || '—') + '</span><span class="ver-t">' + esc(plain(L(v.title))) + '</span>' + (v.nine ? '<span class="nine-b">9e</span>' : '');
      if (!E) return '<div class="ver ver-panel' + (v.nine ? ' nine' : '') + '" id="' + id + '-ver-' + i + '"' + (i === sel ? '' : ' hidden') + '><div class="ver-head">' + head + '</div><div class="ver-body">' + body + '</div></div>';
      return '<details class="ver' + (v.nine ? ' nine' : '') + '" id="' + id + '-ver-' + i + '" open><summary>' + head + '</summary><div class="ver-body">' + body + '</div></details>';
    }).join('');
    if (E) html += addBtn(cp, 'version', 'add_version');
    // comparison of the measurements of every model that has them
    var withSpecs = vs.filter(function (v) { return LA(v.specs).length; });
    if (!E && withSpecs.length > 1) {
      var labels = [];
      withSpecs.forEach(function (v) { LA(v.specs).forEach(function (r) { if (labels.indexOf(plain(r[0])) < 0) labels.push(plain(r[0])); }); });
      html += '<h4 class="cmp-h">' + esc(t('compare_h')) + '</h4><div class="cmp-wrap"><table class="cmp"><thead><tr><th></th>' + withSpecs.map(function (v) { return '<th' + (v.nine ? ' class="nine"' : '') + '>' + esc(v.year) + (v.nine ? ' <span class="nine-b">9e</span>' : '') + '</th>'; }).join('') + '</tr></thead><tbody>' +
        labels.map(function (lb) {
          return '<tr><th scope="row">' + esc(lb) + '</th>' + withSpecs.map(function (v) {
            var r = LA(v.specs).filter(function (x) { return plain(x[0]) === lb; })[0];
            return '<td' + (v.nine ? ' class="nine"' : '') + '>' + (r ? clean(r[1]) : '—') + '</td>';
          }).join('') + '</tr>';
        }).join('') + '</tbody></table></div>';
    }
    return '<section class="evol">' + html + '</section>';
  }

  /* ------------------------------------------------------------------ view: item page */
  function pageView(id) {
    var E = S.edit && S.draft && S.draft.page;
    var p = E ? S.draft.page : S.byId[id];
    var c = p.content || {};
    var pr = E ? S.draft.priv : S.priv[id];
    var member = isMember();
    var lg = S.lang;
    var cp = 'page.content.';
    var V = function (k) { return E ? (c[k] || {})[lg] : L(c[k]); };
    var VA = function (k) { return E ? ((c[k] || {})[lg] || []) : LA(c[k]); };
    var done = {};

    // infobox
    var info = VA('info');
    var infoRows = info.map(function (r, i) {
      return '<tr' + rowAttr(cp + 'info.' + lg, i) + '><th scope="row">' + dragH(cp + 'info.' + lg, i) + F(cp + 'info.' + lg + '.' + i + '.0', r[0], 'span', '', { raw: 1, single: 1 }) + '</th><td>' +
        F(cp + 'info.' + lg + '.' + i + '.1', r[1], 'span', '', { raw: 1 }) + listBtns(cp + 'info.' + lg, i) + '</td></tr>';
    }).join('');
    var infobox = '<aside class="infobox" aria-label="' + esc(p.name) + '">' +
      (E ? '<p class="ib-title ed" contenteditable="true" data-single="1" data-path="page.ib" data-ph="' + esc(t('f_ib')) + '">' + clean(p.ib) + '</p>' : '<p class="ib-title" lang="fr">' + esc(p.ib) + '</p>') +
      '<figure>' + (p.image ? '<img src="' + imgSrc(p.image) + '" alt="" width="480" height="600">' : '<span class="img-ph" aria-hidden="true"></span>') +
      '<figcaption>' + esc(t('cap')) + '</figcaption>' +
      (E ? '<span class="img-tools"><button type="button" class="btn-small" data-act="img" data-target="page.image" data-also="page.card">' + esc(t('change_img')) + '</button></span>' : '') + '</figure>' +
      '<table>' + infoRows + '</table>' + addBtn(cp + 'info.' + lg, 'pair', 'add_row') + '</aside>';

    // body
    var desc = VA('desc');
    var descHtml = E
      ? '<div class="ed ed-desc" contenteditable="true" data-path="' + cp + 'desc.' + lg + '" data-paras="1" data-ph="' + esc(t('empty_hint')) + '">' +
        desc.map(function (x) { var m = String(x).trim().match(FIGRE); return m ? figHtml(c, m[1], true) : '<p>' + clean(x) + '</p>'; }).join('') + '</div>'
      : (function () {
        var items = desc.map(function (x) { var m = String(x).trim().match(FIGRE); return m ? figHtml(c, m[1], false) : F('', x, 'p', '', { pid: id, done: done }); });
        var pics = pr ? picFigs(id, pr) : [];
        if (!pics.length) return items.join('');
        // photos chosen from the evidence are spread over the paragraphs, alternating right and left (members only)
        var at = pics.map(function (h, k) { return Math.floor(k * items.length / pics.length); }), out = '';
        items.forEach(function (h, i) { at.forEach(function (a, k) { if (a === i) out += pics[k]; }); out += h; });
        return out;
      })();
    var V2 = true;

    // tabs
    var panels = [];
    var parts = VA('parts');
    // infographic: numbered points on the item image, one per part shown in it
    var hot = c.hot || [];
    var hasHot = hot.some(function (h) { return h; });
    var hasDg = !!(c.diagram || c.dg);
    var dgHtml = c.diagram ? '<figure class="diagram">' + clean(c.diagram) + '</figure>' : (c.dg ? '<figure class="diagram" data-dg="' + esc(c.dg) + '"></figure>' : '');
    var infog = (!hasDg && p.image && (hasHot || E)) ? '<figure class="infog' + (E && S.hotPick != null ? ' picking' : '') + '"><div class="infog-img"><img src="' + imgSrc(p.image) + '" alt="" data-act="' + (E ? 'hot-set' : '') + '">' +
      hot.map(function (h, i) { return h && parts[i] ? '<span class="hot" style="left:' + h[0] + '%;top:' + h[1] + '%">' + (i + 1) + '</span>' : ''; }).join('') + '</div>' +
      (E ? '<figcaption class="muted">' + esc(S.hotPick != null ? t('hot_click') : t('hot_hint')) + '</figcaption>' : '') + '</figure>' : '';
    var partsHtml = (E ? '' : dgHtml) + '<div class="parts-wrap' + (infog ? ' with-infog' : '') + '">' + infog + '<dl class="parts">' + parts.map(function (r, i) {
      var num = infog && (hot[i] || E) ? '<span class="hot-n' + (hot[i] ? '' : ' off') + '">' + (i + 1) + '</span>' : '';
      var pick = E && p.image && !hasDg ? '<button type="button" class="mini hot-btn' + (S.hotPick === i ? ' on' : '') + '" data-act="hot-pick" data-i="' + i + '" title="' + esc(t('hot_pick')) + '" aria-label="' + esc(t('hot_pick')) + '">📍</button>' +
        (hot[i] ? '<button type="button" class="mini" data-act="hot-del" data-i="' + i + '" title="' + esc(t('hot_del')) + '" aria-label="' + esc(t('hot_del')) + '">✕</button>' : '') : '';
      return '<div' + rowAttr(cp + 'parts.' + lg, i) + '><dt>' + dragH(cp + 'parts.' + lg, i) + num + F(cp + 'parts.' + lg + '.' + i + '.0', r[0], 'span', '', { raw: 1, single: 1 }) + '</dt><dd>' +
        F(cp + 'parts.' + lg + '.' + i + '.1', r[1], 'span', '', { pid: id }) + pick + listBtns(cp + 'parts.' + lg, i) + '</dd></div>';
    }).join('') + '</dl></div>' + addBtn(cp + 'parts.' + lg, 'pair', 'add_row');
    if (E) partsHtml += '<details class="ed-svg"><summary>' + esc(t('diagram_src')) + '</summary><textarea data-path="page.content.diagram" rows="8">' + esc(c.diagram || '') + '</textarea></details>';
    panels.push(['parts', null, partsHtml]);

    var nregs = pr && pr.regs ? pr.regs.length : null;
    panels.push(['reg', nregs || null, pr ? regsHtml(id, pr, E) : '']);
    var nphotos = pr ? groupsOf(pr).reduce(function (n, g) { return n + (g.figs || []).length; }, 0) : 0;
    panels.push(['evid', nphotos || null, pr ? evidHtml(id, pr, E) : '']);

    var stdHero = (V('std') || E) ? '<section class="std-hero" aria-label="' + esc(t('t_std')) + '"><h3 class="std-title"><span class="star" aria-hidden="true">★</span>' + esc(t('t_std')) + '</h3>' +
      F(cp + 'std.' + lg, V('std'), 'p', 'std-text', { pid: id }) +
      ((V('just') || E) ? '<details class="std-just"' + (E ? ' open' : '') + '><summary>' + esc(t('just')) + '</summary>' + F(cp + 'just.' + lg, V('just'), 'p', '', { pid: id }) + '</details>' : '') +
      '</section>' : '';

    panels.push(['dl', pr && pr.downloads && pr.downloads.length || null, pr ? dlHtml(id, pr, E) : '']);
    // the summary tab (lead, description and 9e standard) is the one open by default
    if (V2) {
      // the 9e standard is its own members-only tab, just before Downloads
      var pv = pr || {}, PV = function (k) { return E ? (pv[k] || {})[lg] : L(pv[k]); };
      var st = pv.std_status || (p.status === 'pending' ? 'pending' : 'proposed');
      // items that the members can make themselves: the tab becomes a hub (standard, then pattern and assembly guide)
      var mk = !E && MAKE[id], gl = mk && mk.guide ? (mk.guide.langs.indexOf(lg) >= 0 ? lg : 'en') : null;
      var stdInner = '<p class="m9-state"><strong>' + esc(t('std_state')) + ':</strong> ' +
        (E ? '<select data-path="priv.std_status" aria-label="' + esc(t('std_state')) + '">' + ['decided', 'proposed', 'pending'].map(function (k) { return '<option value="' + k + '"' + (k === st ? ' selected' : '') + '>' + esc(t('sst_' + k)) + '</option>'; }).join('') + '</select>' : '<span class="m9-chip st-' + st + '">' + esc(t('sst_' + st)) + '</span>') + '</p>' +
        F('priv.std.' + lg, PV('std'), 'div', 'std-body', { pid: id }) +
        ((PV('just') || E) ? (mk ? '<details class="m9-why"><summary>' + esc(t('just')) + '</summary>' + F('priv.just.' + lg, PV('just'), 'p', '', { pid: id }) + '</details>' : '<h3 class="sum-h">' + esc(t('just')) + '</h3>' + F('priv.just.' + lg, PV('just'), 'p', '', { pid: id })) : '') +
        ((PV('build') || E && pv.build) ? '<h3 class="sum-h">' + esc(t('build_h')) + '</h3>' + F('priv.build.' + lg, PV('build'), 'div', 'build-list', { pid: id }) : '') +
        (st === 'pending' && !E ? '<p><a class="tlink" href="#decisions">' + esc(L((S.site.decisions || {}).title) || t('decisions')) + '</a></p>' : '');
      var m9;
      if (!mk) m9 = '<div class="model9">' + stdInner + '</div>';
      else {
        var sid = function (k) { return 'm9-' + k + '-' + id; };
        var ico = {
          std: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-2.9-5.4 2.9 1.1-6-4.5-4.2 6.1-.8z"/></svg>',
          pat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h9l5 5v13H5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8 17l3-8 3 5 2-3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2 2"/></svg>',
          guide: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4.5C6.5 3.5 9.5 3.5 12 5c2.5-1.5 5.5-1.5 8-.5V19c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 5v14.5" stroke="currentColor" stroke-width="1.6"/></svg>',
          sew: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19L19 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="18.5" cy="5.5" r="1.6" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M3 12c3 0 3 4 6 4s3-4 6-4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-dasharray="2 2"/></svg>'
        };
        var nav = [['std', t('m9_std')]].concat(mk.pattern ? [['pat', t('m9_pat')]] : [], mk.guide ? [['guide', t('m9_guide')]] : []);
        var steps = [];
        if (mk.pattern) steps.push(['pat', t('m9_s1_t'), t('m9_s1_p'), ico.pat]);
        if (mk.guide) steps.push(['guide', t('m9_s2_t'), t('m9_s2_p'), ico.guide]);
        steps.push([null, t('m9_s3_t'), t('m9_s3_p'), ico.sew]);
        var gfile = mk.guide ? mk.guide.file + gl : '';
        m9 = '<div class="model9 m9-hub">' +
          '<div class="sq-bar m9-bar"><div class="sq-switch m9-switch" role="group" aria-label="' + esc(t('t_model9')) + '">' + nav.map(function (n, i) { return '<button type="button" class="seg' + (i ? '' : ' on') + '" aria-pressed="' + (!i) + '" data-m9v="' + n[0] + '">' + ico[n[0]] + '<span>' + esc(n[1]) + '</span></button>'; }).join('') + '</div></div>' +
          '<div class="m9-view" data-m9p="std"><section class="m9-sec m9-std" id="' + sid('std') + '"><h3 class="m9-h">' + ico.std + esc(t('m9_std')) + '</h3>' + stdInner + '</section>' +
          '<section class="m9-sec m9-make"><h3 class="m9-h">' + esc(t('m9_make')) + '</h3><p class="m9-lead">' + esc(t('m9_make_p')) + '</p><ol class="m9-steps">' +
          steps.map(function (s, i) {
            var inner = '<span class="m9-n">' + (i + 1) + '</span><span class="m9-si">' + s[3] + '</span><strong>' + esc(s[1]) + '</strong><span class="m9-sp">' + esc(s[2]) + '</span>';
            return '<li>' + (s[0] ? '<button type="button" class="m9-step" data-m9v="' + s[0] + '">' + inner + '</button>' : '<div class="m9-step">' + inner + '</div>') + '</li>';
          }).join('') + '</ol></section></div>' +
          (mk.pattern ? '<section class="m9-sec m9-view" data-m9p="pat" hidden id="' + sid('pat') + '"><section class="pgen" data-pgen="' + esc(id) + '" data-pgen-name="' + esc(S.profile ? (S.profile.nom_guerre || S.profile.first_name || '') : '') + '"></section></section>' : '') +
          (mk.guide ? '<section class="m9-sec m9-guide m9-view" data-m9p="guide" hidden id="' + sid('guide') + '"><h3 class="m9-h">' + ico.guide + esc(t('m9_guide')) + '</h3><div class="guide-card">' +
            '<a class="guide-cover" href="' + gfile + '.pdf" target="_blank" rel="noopener"><img src="' + gfile + '.jpg" alt="" loading="lazy" width="210" height="297"></a>' +
            '<div class="guide-body"><p>' + esc(t('guide_p')) + '</p><p class="guide-meta">' + esc(t('guide_meta').replace('{n}', mk.guide.pages).replace('{v}', mk.guide.v)) + '</p>' +
            '<a class="btn guide-dl" href="' + gfile + '.pdf" download>' + esc(t('guide_dl')) + ' (' + gl.toUpperCase() + ')</a>' +
            '<p class="guide-langs"><span>' + esc(t('guide_other')) + ':</span> ' + mk.guide.langs.filter(function (x) { return x !== gl; }).map(function (x) { return '<a href="' + mk.guide.file + x + '.pdf" download hreflang="' + x + '">' + x.toUpperCase() + '</a>'; }).join(' · ') + '</p></div></div></section>' : '') +
          '</div>';
      }
      var dlIdx = panels.map(function (x) { return x[0]; }).indexOf('dl');
      panels.splice(dlIdx < 0 ? panels.length : dlIdx, 0, ['model9', null, m9]);
      var addImg = E ? '<div class="fig-add"><button type="button" class="btn fig-add-btn" data-act="fig-add">📷 ' + esc(t('add_img_here')) + '</button><span class="muted">' + esc(t('add_img_hint')) + '</span></div>' : '';
      panels.unshift(['sum', null, (E ? picsSection(id, pr) : '') + F(cp + 'lead.' + lg, V('lead'), 'p', 'lead-p', { pid: id, done: done }) +
        '<h3 class="sum-h">' + esc(t('desc_h')) + '</h3>' + addImg + '<div class="desc-flow">' + descHtml + '</div>' ]);
    } else panels.unshift(['sum', null, F(cp + 'lead.' + lg, V('lead'), 'p', 'lead-p', { pid: id, done: done }) + descHtml + stdHero]);

    var v3 = true;
    if (v3) {
      // v3: description (public) / rules and reality / documents / photos and pieces / 9e standard; the product sheet is not shown
      var byK = {}; panels.forEach(function (x) { byK[x[0]] = x; });
      var vocab = E ? ((c.vocab || {})[lg] || []) : LA(c.vocab), pats = c.pats || [];
      var sumV3 = byK.sum[2] +
        (vocab.length ? '<h3 class="sum-h">' + esc(t('vocab_h')) + '</h3><dl class="vocab">' + vocab.map(function (r) { return '<div><dt lang="fr">' + clean(r[0]) + '</dt><dd>' + clean(r[1]) + '</dd></div>'; }).join('') + '</dl>' : '') +
        (pats.length ? '<h3 class="sum-h">' + esc(t('evol_h')) + '</h3><ol class="vtl">' + pats.map(function (v) {
          return '<li' + (v.nine ? ' class="nine"' : '') + '><span class="vtl-dot" aria-hidden="true"></span><span class="vtl-y">' + esc(v.year || '—') + '</span>' + (v.nine ? '<span class="nine-b">9e</span>' : '') + '<span class="vtl-t">' + esc(plain(L(v.title))) + '</span></li>';
        }).join('') + '</ol>' : '');
      panels = [['sum', null, sumV3]];
      if (member && pr) {
        panels.push(['rr', null, rrHtml(id, pr, E, pr.versions ? { vs: pr.versions, cp: 'priv.versions' } : (E ? { vs: [], cp: 'priv.versions' } : null))]);
        panels.push(['docs', byK.reg[1], byK.reg[2]]);
        panels.push(['pics', (byK.evid[1] || 0) + (byK.dl[1] || 0) + (REFS[id] ? REFS[id].length : 0) || null, refsHtml(id) + byK.evid[2] + '<h3 class="sum-h">' + esc(t('t_dl')) + '</h3>' + byK.dl[2]]);
        panels.push(byK.model9);
      }
    }
    var sel = S.tab[id] && panels.some(function (x) { return x[0] === S.tab[id]; }) ? S.tab[id] : 'sum';
    var tl = panels.map(function (x) {
      var k = x[0], lock = LOCKED[k] && !member;
      return '<button type="button" role="tab" id="' + id + '-tab-' + k + '" aria-controls="' + id + '-panel-' + k + '" aria-selected="' + (k === sel) + '" tabindex="' + (k === sel ? 0 : -1) + '" data-tab="' + k + '"' +
        (lock ? ' class="tab-locked"' : '') + '>' + (lock ? '<span class="lock-ico" aria-hidden="true"></span>' : '') +
        esc(t('t_' + k)) + (x[1] && !lock ? '<span class="count">' + x[1] + '</span>' : '') + '</button>';
    }).join('');
    var tp = panels.map(function (x) {
      var k = x[0], lock = LOCKED[k] && !member;
      return '<div role="tabpanel" class="panel" id="' + id + '-panel-' + k + '" aria-labelledby="' + id + '-tab-' + k + '"' + (k === sel ? '' : ' hidden') + '>' + (lock ? lockedHtml() : x[2]) + '</div>';
    }).join('');

    return (E ? settingsHtml(p) : '') +
      '<section class="view item wiki" data-view="' + id + '">' +
      crumbHtml(id) +
      '<header class="wiki-head"><div class="piece-head">' + F(cp + 'h2.' + lg, V('h2'), 'h2', '', { raw: 1, single: 1, attr: ' tabindex="-1"' }) + penBtn() + '</div>' + editMeta(id) + relHtml(id) + '</header>' +
      infobox +
      '<div class="wiki-body">' +
      (v3 && panels.length < 2 ? '' : '<div class="tabs wiki-tabs' + (v3 ? ' sticky-tabs' : '') + '" role="tablist">' + tl + '</div>') + tp + '</div></section>';
  }

  // short description of a regulation entry: the beginning of its first text part in the reader's language
  function regExcerpt(r) {
    var lg = S.lang, out = '';
    (r.parts || []).some(function (x) {
      var txt = lg === 'fr' ? plain(x.fr || '') : plain(L(x.tr) || '');
      txt = txt.replace(/^[\s\[\]…\.:;—-]+/, '').trim();
      if (txt.length < 25) return false;
      var lb = x.label ? plain(x.label) : '';
      if (txt.length > 210) { var cut = txt.slice(0, 210), p = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('; ')); cut = p > 90 ? cut.slice(0, p + 1) : cut.replace(/\s+\S*$/, '') + '…'; txt = cut; }
      out = (lb ? lb + ': ' : '') + txt; return true;
    });
    return out;
  }
  // "Rules and reality": per attribute, what the regulations say next to what the inspections found, and the 9e choice
  function rrHtml(id, pr, E, src) {
    var rows = pr.rr || [], fs = (S.findings || {})[id] || [], used = {};
    var byInsp = {}; (S.insp || []).forEach(function (x) { byInsp[x.id] = x; });
    var out = '<p class="rr-intro">' + esc(t('rr_intro')) + '</p>';
    if (!rows.length) {
      // no hand-made comparison yet: automatic overview of the regulations and the inspection findings of this item
      var ns = (pr.regs || []).map(function (r, n) {
        if (r.insp) return '';
        var ex = regExcerpt(r);
        return '<li><b class="yr-y">' + esc(r.year) + '</b> <span lang="fr">' + clean(r.name) + '</span> ' + rich('[[' + (n + 1) + ']]', id) +
          (ex ? '<span class="rr-ex">' + esc(ex) + '</span>' : '') + '</li>';
      }).join('');
      var rl = fs.map(function (f) {
        var ib2 = byInsp[f.inspection_id] || {}, i2 = ib2.content || ib2;
        return '<li class="' + esc(f.certainty) + (ib2.own_unit === false ? ' other' : '') + '"><a class="tlink" href="#regulacions~insp-' + esc(f.inspection_id) + '"><b class="yr-y">' + esc(i2.year || '') + '</b> ' + esc(plain(i2.place || '')) + '</a> ' + esc(plain(L(f.value))) +
          ' <span class="rr-tag">' + esc(t('obs_' + f.observation)) + '</span>' + (f.certainty !== 'certain' ? ' <span class="rr-tag unsure">' + esc(t('cert_' + f.certainty)) + '</span>' : '') +
          (f.verdict && f.verdict !== 'unreviewed' ? ' <span class="rr-tag v-' + esc(f.verdict) + '">' + esc(t('verd_' + f.verdict)) + '</span>' : '') + '</li>';
      }).join('');
      return out + '<section class="rr-row"><h4>' + esc(t('rr_overview')) + '</h4><div class="rr-cols">' +
        '<div class="rr-norm"><span class="lbl">' + esc(t('rr_norm')) + '</span>' + (ns ? '<ul>' + ns + '</ul>' : '<p class="muted">' + esc(t('rr_none')) + '</p>') + '</div>' +
        '<div class="rr-real"><span class="lbl">' + esc(t('rr_real')) + '</span>' + (rl ? '<ul>' + rl + '</ul>' : '<p class="muted">' + esc(t('rr_none_i')) + '</p>') + '</div></div></section>' + (src ? versionsHtml(id, {}, E, src) : '');
    }
    out += rows.map(function (r) {
      var norms = (r.norms || []).map(function (n) {
        return '<li><b class="yr-y">' + esc(n.year) + '</b> ' + rich(L(n.value), id) + '</li>';
      }).join('');
      var mine = fs.filter(function (f) { return f.attribute === r.key; });
      mine.forEach(function (f) { used[f.id] = 1; });
      var objs = (r.objs || []).map(function (o) {
        return '<li class="obj"><b class="yr-y">' + esc(plain(L(o.src) || t('rr_museum'))) + '</b> ' + rich(L(o.value), id) + ' <span class="rr-tag">' + esc(t('obs_object')) + '</span></li>';
      }).join('');
      var real = objs + mine.map(function (f) {
        var ib = byInsp[f.inspection_id] || {}, i = ib.content || ib;
        var own = ib.own_unit === false ? ' other' : '';
        return '<li class="' + esc(f.certainty) + own + '"><a class="tlink" href="#regulacions~insp-' + esc(f.inspection_id) + '"><b class="yr-y">' + esc(i.year || '') + '</b> ' + esc(plain(i.place || '')) + '</a> ' +
          esc(plain(L(f.value))) + ' <span class="rr-tag">' + esc(t('obs_' + f.observation)) + '</span>' +
          (f.certainty !== 'certain' ? ' <span class="rr-tag unsure">' + esc(t('cert_' + f.certainty)) + '</span>' : '') +
          (f.verdict && f.verdict !== 'unreviewed' ? ' <span class="rr-tag v-' + esc(f.verdict) + '">' + esc(t('verd_' + f.verdict)) + '</span>' : '') + '</li>';
      }).join('');
      return '<section class="rr-row"><h4>' + esc(plain(L(r.label))) + '</h4><div class="rr-cols">' +
        '<div class="rr-norm"><span class="lbl">' + esc(t('rr_norm')) + '</span>' + (norms ? '<ul>' + norms + '</ul>' : '<p class="muted">' + esc(t('rr_none')) + '</p>') + '</div>' +
        '<div class="rr-real"><span class="lbl">' + esc(t('rr_real')) + '</span>' + (real ? '<ul>' + real + '</ul>' : '<p class="muted">' + esc(t('rr_none_i')) + '</p>') + '</div></div>' +
        (L(r.std) ? '<p class="rr-std"><span class="star" aria-hidden="true">★</span> <b>' + esc(t('t_std')) + ':</b> ' + esc(plain(L(r.std))) + '</p>' : '') + '</section>';
    }).join('');
    return out + (src ? versionsHtml(id, {}, E, src) : '');
  }

  function lockedHtml() {
    var msg = !S.session ? t('locked_p') : (S.profile && S.profile.status === 'blocked' ? t('locked_blocked') : t('locked_pending'));
    return '<div class="locked"><span class="lock-big" aria-hidden="true"></span><div><strong>' + esc(t('locked_t')) + '</strong><p>' + esc(msg) + '</p>' +
      (!S.session ? '<p class="locked-actions"><button type="button" class="btn" data-act="login">' + esc(t('login')) + '</button> <button type="button" class="link" data-act="register">' + esc(t('register')) + '</button></p>' : '') + '</div></div>';
  }

  function regsHtml(id, pr, E) {
    var lg = S.lang, pp = 'priv.';
    var narr = F(pp + 'narr.' + lg, E ? (pr.narr || {})[lg] : L(pr.narr), 'p', 'narr', { pid: id });
    var regs = pr.regs || [];
    var out = '<div class="regs" id="' + id + '-reg"><div class="regs-head"><span>' + esc(t('regs_head')) + '</span><span></span>' +
      (E ? '' : '<button type="button" class="regs-toggle" data-target="' + id + '-reg" aria-expanded="false"><span class="when-closed">' + esc(t('open_all')) + '</span><span class="when-open">' + esc(t('close_all')) + '</span></button>') + '</div>';
    var EE = E, inspOut = '';
    regs.forEach(function (r, n) {
      var E = EE && !!r._new;
      var parts = r.parts || [];
      var base = pp + 'regs.' + n;
      var fr = parts.map(function (x, j) {
        if (E) return '<div class="ed-regpart">' + F(base + '.parts.' + j + '.label', x.label, 'span', 'ed-label', { raw: 1, single: 1, ph: t('label') }) +
          F(base + '.parts.' + j + '.fr', x.fr, 'p', '', { raw: 1, ph: 'Texte original' }) + '</div>';
        return '<p lang="fr">' + (x.label ? '<b>' + clean(x.label) + '.</b> ' : '') + clean(x.fr) + '</p>';
      }).join('');
      var tr = parts.map(function (x, j) {
        var trv = E ? ((x.tr || {})[lg]) : (lg === 'fr' ? '' : L(x.tr));
        if (E) return '<div class="ed-regpart">' + F(base + '.parts.' + j + '.tr.' + lg, trv, 'p', '', { raw: 1 }) + listBtns(base + '.parts', j) + '</div>';
        return '<p>' + (x.label ? '<b>' + clean(x.label) + '.</b> ' : '') + clean(trv) + '</p>';
      }).join('');
      var head = E
        ? '<div class="ed-reghead"><span class="reg-n">[' + (n + 1) + ']</span>' + F(base + '.year', r.year, 'b', 'yr-y', { raw: 1, single: 1, ph: t('year') }) + ' — ' +
          F(base + '.name', r.name, 'span', '', { raw: 1, single: 1, ph: t('reg_name') }) + listBtns(pp + 'regs', n) + '</div>'
        : '<summary><span class="reg-date"><span class="reg-n">[' + (n + 1) + ']</span> <b class="yr-y">' + esc(r.year) + '</b> — <span lang="fr">' + clean(r.name) + '</span></span>' +
          '<span class="yr-count">' + (parts.length > 1 ? parts.length : '') + '</span>' + (EE ? listBtns(pp + 'regs', n) : '') + '<span class="chev" aria-hidden="true"></span></summary>';
      var body = '<div class="reg-body"><div class="orig"><span class="lbl">' + esc(t('fr_text')) + '</span>' + fr + '</div>' +
        '<div class="tr"><span class="lbl">' + esc(t('tr_text')) + '</span>' + tr + '</div></div>' + (E ? addBtn(base + '.parts', 'regpart', 'add_text') : '');
      var link = r.insp && !EE ? '<p class="insp-link"><a class="tlink" href="#regulacions~insp-' + esc(r.insp) + '">' + esc(t('insp_open')) + '</a></p>' : '';
      var html1 = E ? '<div class="reg yr ed-reg" id="' + id + '-reg-r' + (n + 1) + '">' + head + body + '</div>'
        : '<details id="' + id + '-reg-r' + (n + 1) + '" class="reg yr' + (r.insp ? ' insp-reg' : '') + '">' + head + body + link + '</details>';
      if (r.insp && !EE) inspOut += html1; else out += html1;
    });
    // inspections with findings about this item that are not yet linked as a regulation entry: listed automatically
    if (!EE) {
      var auto = '', linked = {}; regs.forEach(function (r) { if (r.insp) linked[r.insp] = 1; });
      (S.insp || []).forEach(function (row) {
        if (linked[row.id]) return;
        var fs = ((S.findings || {})[id] || []).filter(function (f) { return f.inspection_id === row.id && f.quote_fr; });
        if (!fs.length) return;
        var c = row.content || {};
        var trs = fs.map(function (f) { return '<p>' + clean(lg === 'fr' ? '' : L(f.value)) + '</p>'; }).join('');
        var frs = fs.map(function (f) { return '<p lang="fr">« ' + clean(f.quote_fr) + ' »</p>'; }).join('');
        auto += '<details id="' + id + '-insp-' + esc(row.id) + '" class="reg yr insp-reg"><summary><span class="reg-date"><b class="yr-y">' + esc(c.year || '') + '</b> — <span lang="fr">' + esc(plain(c.title || row.id)) + '</span></span>' +
          '<span class="yr-count">' + (fs.length > 1 ? fs.length : '') + '</span><span class="chev" aria-hidden="true"></span></summary>' +
          '<div class="reg-body"><div class="orig"><span class="lbl">' + esc(t('fr_text')) + '</span>' + frs + '</div><div class="tr"><span class="lbl">' + esc(t('tr_text')) + '</span>' + trs + '</div></div>' +
          '<p class="insp-link"><a class="tlink" href="#regulacions~insp-' + esc(row.id) + '">' + esc(t('insp_open')) + '</a></p></details>';
      });
      inspOut = auto + inspOut;
    }
    if (inspOut) out += '<div class="regs-sub">' + esc(t('insp_h')) + '</div>' + inspOut;
    out += '</div>' + (EE ? addBtn(pp + 'regs', 'reg', 'add_reg') : '');
    var note = E ? ((pr.note || {})[lg]) : L(pr.note);
    if (note || E) out += F(pp + 'note.' + lg, note, 'p', 'regs-note', { raw: 1, ph: t('note') });
    return narr + out;
  }

  // evidence photos are organised in groups; older content kept a flat "figs" list
  function groupsOf(pr) {
    if (pr && Array.isArray(pr.groups)) return pr.groups;
    if (pr && pr.figs && pr.figs.length) return [{ title: { ca: '' }, desc: { ca: '' }, figs: pr.figs }];
    return [];
  }
  // photos for the description: references (paths) to evidence photos, kept in priv.pics
  function evidFig(pr, path) {
    var gs = groupsOf(pr);
    for (var g = 0; g < gs.length; g++) { var fs = gs[g].figs || []; for (var i = 0; i < fs.length; i++) if (fs[i].path === path) return { f: fs[i], g: g, i: i }; }
    return null;
  }
  function picFigs(id, pr) {
    var out = [];
    (pr.pics || []).forEach(function (path) {
      var r = evidFig(pr, path); if (!r) return;
      var cap = L(r.f.cap), side = out.length % 2 ? 'fig-l' : 'fig-r';
      out.push('<figure class="' + side + ' pic-fig"><button type="button" class="gal-open" data-act="lightbox" data-pid="' + id + '" data-g="' + r.g + '" data-i="' + r.i + '" aria-label="' + esc(plain(cap) || t('open_photo')) + '"><img data-priv="' + esc(r.f.thumb || r.f.path) + '" alt="' + esc(r.f.alt || plain(cap) || '') + '" loading="lazy"></button>' + (cap ? '<figcaption>' + clean(cap) + '</figcaption>' : '') + '</figure>');
    });
    return out;
  }
  // rotates a stored evidence photo (large version and thumbnail) by 90 degrees and stores the result under new names
  function rotBlob(path, deg, quality) {
    return signedUrls([path]).then(function () {
      var u = S.urls[path]; if (!u) throw new Error('no url');
      return fetch(u.url).then(function (r) { if (!r.ok) throw new Error('fetch ' + r.status); return r.blob(); });
    }).then(function (b) { return createImageBitmap(b); }).then(function (bmp) {
      var cv = document.createElement('canvas'), w = bmp.width, h = bmp.height;
      cv.width = h; cv.height = w;
      var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, h, w);
      cx.translate(h / 2, w / 2); cx.rotate(deg * Math.PI / 180); cx.drawImage(bmp, -w / 2, -h / 2);
      if (bmp.close) bmp.close();
      return new Promise(function (res, rej) { cv.toBlob(function (o) { o ? res({ blob: o, w: h, h: w }) : rej(new Error('blob')); }, 'image/jpeg', quality); });
    });
  }
  function rotateFig(gi, i, deg) {
    syncDraft();
    var f = (((S.draft.priv.groups || [])[gi] || {}).figs || [])[i]; if (!f || !f.path) return;
    var job = busy(t('rotating')), old = f.path, base = old.replace(/[^\/]+$/, '') + Date.now().toString(36) + Math.random().toString(36).slice(2, 5) + '-rot';
    return rotBlob(f.path, deg, IMG.q).then(function (big) {
      return putBlob(PRIVATE_BUCKET, big.blob, base + '.jpg', 'image/jpeg').then(function (p) {
        var res = { path: p, w: big.w, h: big.h };
        if (!f.thumb) return res;
        return rotBlob(f.thumb, deg, IMG.qThumb).then(function (sm) { return putBlob(PRIVATE_BUCKET, sm.blob, base + '.thumb.jpg', 'image/jpeg'); }).then(function (tp) { res.thumb = tp; return res; });
      });
    }).then(function (res) {
      f.path = res.path; f.w = res.w; f.h = res.h; if (res.thumb) f.thumb = res.thumb;
      var pp = S.draft.priv.pics || []; pp.forEach(function (x, k) { if (x === old) pp[k] = res.path; });
      S.dirty = true; job.end(true); keepScroll(render);
    }).catch(function (e) { job.end(false); fail(e); });
  }
  function picsSection(id, pr) {
    var pics = ((S.draft && S.draft.priv && S.draft.priv.pics) || []), lg = S.lang;
    var slots = pics.map(function (path, i) {
      var r = evidFig(S.draft.priv, path); if (!r) return '';
      var cap = (r.f.cap || {})[lg] || L(r.f.cap);
      return '<figure class="pic-slot filled"><img data-priv="' + esc(r.f.thumb || r.f.path) + '" alt=""><span class="pic-rot"><button type="button" data-act="rot" data-g="' + r.g + '" data-i="' + r.i + '" data-d="-90" aria-label="' + esc(t('rot_l')) + '" title="' + esc(t('rot_l')) + '">↺</button><button type="button" data-act="rot" data-g="' + r.g + '" data-i="' + r.i + '" data-d="90" aria-label="' + esc(t('rot_r')) + '" title="' + esc(t('rot_r')) + '">↻</button></span><button type="button" class="pic-del" data-act="pic-del" data-i="' + i + '" aria-label="' + esc(t('remove')) + '" title="' + esc(t('remove')) + '">' + BIN + '</button>' +
        (cap ? '<figcaption>' + clean(cap) + '</figcaption>' : '') + '</figure>';
    }).join('');
    return '<section class="pics-sec"><h3 class="sum-h">' + esc(t('pics_h')) + '</h3><div class="pic-grid">' + slots +
      '<button type="button" class="pic-slot empty" data-act="pic-add" aria-label="' + esc(t('pics_add')) + '" title="' + esc(t('pics_add')) + '"><span aria-hidden="true">+</span></button></div>' +
      '<p class="muted">' + esc(t('pics_hint')) + '</p></section>';
  }
  function picsDialog() {
    syncDraft();
    var pr = S.draft.priv, have = pr.pics || [], dlg = document.getElementById('pics-dlg'), lg = S.lang;
    if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'pics-dlg'; dlg.className = 'dlg pics-dlg'; document.body.appendChild(dlg);
      dlg.addEventListener('click', function (e) {
        if (e.target === dlg || e.target.closest('[data-pics-close]')) { dlg.close(); return; }
        if (e.target.closest('[data-pics-ok]')) {
          var add = Array.prototype.map.call(dlg.querySelectorAll('input[type=checkbox]:checked'), function (x) { return x.value; });
          dlg.close();
          if (add.length && S.draft) { S.draft.priv.pics = (S.draft.priv.pics || []).concat(add); S.dirty = true; keepScroll(render); }
        }
      }); }
    var items = '';
    groupsOf(pr).forEach(function (g) {
      (g.figs || []).forEach(function (f) {
        if (!f.path || have.indexOf(f.path) >= 0) return;
        var cap = (f.cap || {})[lg] || L(f.cap);
        items += '<label class="pd-item"><input type="checkbox" value="' + esc(f.path) + '"><img data-priv="' + esc(f.thumb || f.path) + '" alt="" loading="lazy"><span>' + (cap ? clean(cap) : '<em class="muted">' + esc(t('no_caption')) + '</em>') + '</span></label>';
      });
    });
    dlg.innerHTML = '<div class="hist-head"><h2>' + esc(t('pics_dlg_h')) + '</h2><button type="button" class="lb-close" data-pics-close="1" aria-label="' + esc(t('close')) + '">×</button></div>' +
      '<p class="pd-from">' + esc(t('pics_from')) + '</p>' +
      (items ? '<div class="pd-list">' + items + '</div><p class="pd-actions"><button type="button" class="btn" data-pics-ok="1">' + esc(t('pics_ok')) + '</button></p>' : '<p class="muted">' + esc(t('pics_none')) + '</p>');
    dlg.showModal();
    fillPrivateImages(dlg);
  }

  function evidHtml(id, pr, E) {
    var lg = S.lang, groups = groupsOf(pr);
    var out = '';
    if (!groups.length && !E) return '<p class="muted">' + esc(t('no_evid')) + '</p>';
    groups.forEach(function (g, gi) {
      var base = 'priv.groups.' + gi, figs = g.figs || [];
      var title = E ? (g.title || {})[lg] : L(g.title), desc = E ? (g.desc || {})[lg] : L(g.desc);
      var notes = E ? (g.notes || {})[lg] : L(g.notes);
      out += '<section class="gal-group' + (E ? ' ed-group' : '') + '">' +
        (E ? '<div class="gal-head"' + rowAttr('priv.groups', gi) + '>' + dragH('priv.groups', gi) + F(base + '.title.' + lg, title, 'h3', 'gal-title', { raw: 1, single: 1, ph: t('group_title') }) + listBtns('priv.groups', gi) + '</div>'
          : (title ? '<h3 class="gal-title">' + clean(title) + '</h3>' : '')) +
        ((desc || E) ? F(base + '.desc.' + lg, desc, 'p', 'gal-desc', { raw: 1, ph: t('group_desc') }) : '') +
        ((notes || E) ? (E ? '<div class="gal-notes-ed"><span class="lbl">' + esc(t('group_notes')) + '</span>' + F(base + '.notes.' + lg, notes, 'div', 'gal-notes-body', { raw: 1, ph: t('group_notes_ph') }) + '</div>'
          : '<details class="gal-notes"><summary>' + esc(t('group_notes')) + '<span class="chev" aria-hidden="true"></span></summary><div class="gal-notes-body">' + clean(notes) + '</div></details>') : '') +
        '<div class="gallery">' + figs.map(function (f, i) {
          var thumb = f.thumb || f.path;
          var cap = E ? (f.cap || {})[lg] : L(f.cap);
          var img = thumb ? '<img data-priv="' + esc(thumb) + '" alt="' + esc(f.alt || plain(cap) || '') + '" loading="lazy">' : '<span class="img-ph" aria-hidden="true"></span>';
          if (!E) return '<figure class="gal-item"><button type="button" class="gal-open" data-act="lightbox" data-pid="' + id + '" data-g="' + gi + '" data-i="' + i + '" aria-label="' + esc(plain(cap) || f.alt || t('open_photo')) + '">' + img + '</button>' +
            (cap ? '<figcaption>' + clean(cap) + '</figcaption>' : '') + '</figure>';
          var moveOpts = groups.length > 1 ? '<select class="gal-move" data-g="' + gi + '" data-i="' + i + '" aria-label="' + esc(t('move_to')) + '"><option value="">' + esc(t('move_to')) + '…</option>' +
            groups.map(function (o, oi) { return oi === gi ? '' : '<option value="' + oi + '">' + esc(plain(L(o.title)) || (t('group') + ' ' + (oi + 1))) + '</option>'; }).join('') + '</select>' : '';
          return '<figure class="gal-item"' + rowAttr(base + '.figs', i) + '>' + dragH(base + '.figs', i) + img + F(base + '.figs.' + i + '.cap.' + lg, cap, 'figcaption', '', { raw: 1, ph: t('caption') }) +
            '<span class="fig-tools"><input type="text" data-path="' + base + '.figs.' + i + '.alt" value="' + esc(f.alt || '') + '" placeholder="' + esc(t('alt')) + '" aria-label="' + esc(t('alt')) + '">' +
            '<span class="pic-rot inline"><button type="button" data-act="rot" data-g="' + gi + '" data-i="' + i + '" data-d="-90" aria-label="' + esc(t('rot_l')) + '" title="' + esc(t('rot_l')) + '">↺</button><button type="button" data-act="rot" data-g="' + gi + '" data-i="' + i + '" data-d="90" aria-label="' + esc(t('rot_r')) + '" title="' + esc(t('rot_r')) + '">↻</button></span>' +
            moveOpts + listBtns(base + '.figs', i) + '</span></figure>';
        }).join('') + '</div>' +
        (E ? '<button type="button" class="add-btn" data-act="add-photos" data-g="' + gi + '">+ ' + esc(t('add_photos')) + '</button>' : '') + '</section>';
    });
    if (E) out += addBtn('priv.groups', 'group', 'add_group');
    return out;
  }

  /* ------------------------------------------------------------------ photo viewer */
  var LB = null;
  function lightbox(pid, gi, i) {
    var g = groupsOf(S.priv[pid] || {})[gi]; if (!g) return;
    var figs = (g.figs || []).filter(function (f) { return f.path; });
    if (!figs.length) return;
    if (!LB) {
      LB = document.createElement('dialog'); LB.className = 'lightbox';
      LB.innerHTML = '<button type="button" class="lb-close" data-lb="close">×</button><button type="button" class="lb-nav lb-prev" data-lb="prev">‹</button>' +
        '<figure><img alt=""><figcaption></figcaption></figure><button type="button" class="lb-nav lb-next" data-lb="next">›</button><p class="lb-count"></p>';
      document.body.appendChild(LB);
      LB.addEventListener('click', function (e) {
        var b = e.target.closest('[data-lb]');
        if (b) { var a = b.getAttribute('data-lb'); if (a === 'close') LB.close(); else LB.go(a === 'next' ? 1 : -1); }
        else if (e.target === LB) LB.close();
      });
      LB.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') LB.go(1); else if (e.key === 'ArrowLeft') LB.go(-1); });
    }
    var cur = Math.max(0, figs.indexOf((g.figs || [])[i]));
    function show() {
      var f = figs[cur], img = LB.querySelector('img');
      img.removeAttribute('src'); img.alt = f.alt || plain(L(f.cap)) || '';
      LB.querySelector('figcaption').innerHTML = clean(L(f.cap));
      LB.querySelector('.lb-count').textContent = (cur + 1) + ' / ' + figs.length;
      LB.querySelector('.lb-close').setAttribute('aria-label', t('close'));
      LB.querySelector('.lb-prev').setAttribute('aria-label', t('prev'));
      LB.querySelector('.lb-next').setAttribute('aria-label', t('next'));
      Array.prototype.forEach.call(LB.querySelectorAll('.lb-nav'), function (b) { b.hidden = figs.length < 2; });
      signedUrls([f.path]).then(function () { if (figs[cur] === f && S.urls[f.path]) img.src = S.urls[f.path].url; }).catch(fail);
    }
    LB.go = function (d) { cur = (cur + d + figs.length) % figs.length; show(); };
    show();
    if (!LB.open) LB.showModal();
  }

  /* ------------------------------------------------------------------ images are shrunk in the browser before upload (saves storage and traffic) */
  // every photo is reduced in the browser before upload: longest side and JPEG quality
  var IMG = { evid: 1600, thumb: 480, page: 1400, q: 0.8, qThumb: 0.75 };
  function shrink(file, maxEdge, quality) {
    if (!/^image\/(jpeg|png|webp|bmp|heic|heif|avif|gif|tiff)$/i.test(file.type || '') || !window.createImageBitmap) return Promise.resolve(null);
    return createImageBitmap(file, { imageOrientation: 'from-image' }).then(function (bmp) {
      var k = Math.min(1, maxEdge / Math.max(bmp.width, bmp.height));
      var w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
      var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h); cx.drawImage(bmp, 0, 0, w, h);
      if (bmp.close) bmp.close();
      return new Promise(function (res) { cv.toBlob(function (b) { res(b ? { blob: b, w: w, h: h } : null); }, 'image/jpeg', quality); });
    }).catch(function () { return null; });
  }
  function putBlob(bucket, blob, path, type) {
    return sb.storage.from(bucket).upload(path, blob, { contentType: type || blob.type || undefined, upsert: false }).then(function (r) {
      q(r);
      return bucket === PUBLIC_BUCKET ? sb.storage.from(bucket).getPublicUrl(path).data.publicUrl : path;
    });
  }
  function baseName(file, folder) {
    return folder + '/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5) + '-' + (slug(file.name.replace(/\.[^.]+$/, '')) || 'file');
  }
  // one photo for the evidence gallery: a large version (1600 px) and a thumbnail (480 px)
  function uploadPhoto(file, folder) {
    var base = baseName(file, folder);
    return Promise.all([shrink(file, IMG.evid, IMG.q), shrink(file, IMG.thumb, IMG.qThumb)]).then(function (r) {
      var big = r[0], small = r[1];
      if (!big || !small) {
        var ext = (file.name.match(/\.[a-z0-9]+$/i) || [''])[0].toLowerCase();
        return putBlob(PRIVATE_BUCKET, file, base + ext, file.type).then(function (p) { return { path: p }; });
      }
      return putBlob(PRIVATE_BUCKET, big.blob, base + '.jpg', 'image/jpeg').then(function (p) {
        return putBlob(PRIVATE_BUCKET, small.blob, base + '.thumb.jpg', 'image/jpeg').then(function (tp) { return { path: p, thumb: tp, w: big.w, h: big.h }; });
      });
    });
  }
  // files no longer referenced by any page are removed from storage when saving
  function privPaths(pr) {
    var out = [];
    if (!pr) return out;
    groupsOf(pr).forEach(function (g) { (g.figs || []).forEach(function (f) { if (f.path) out.push(f.path); if (f.thumb) out.push(f.thumb); }); });
    (pr.downloads || []).forEach(function (d) { if (d.path) out.push(d.path); });
    return out;
  }
  function orphansAfterSave(pid, newPriv) {
    var keep = {};
    privPaths(newPriv).forEach(function (p) { keep[p] = 1; });
    Object.keys(S.priv).forEach(function (k) { if (k !== pid) privPaths(S.priv[k]).forEach(function (p) { keep[p] = 1; }); });
    return privPaths(S.priv[pid]).filter(function (p) { return !keep[p]; });
  }

  function dlHtml(id, pr, E) {
    var lg = S.lang, dls = pr.downloads || [];
    if (!dls.length && !E) return '<p class="muted">' + esc(t('no_dl')) + '</p>';
    return '<div class="dl-grid">' + dls.map(function (d, i) {
      var ext = ((d.filename || '').match(/\.([a-z0-9]+)$/i) || ['', 'file'])[1].toUpperCase().slice(0, 4);
      return '<div class="dl-card live"' + rowAttr('priv.downloads', i) + '>' + dragH('priv.downloads', i) + '<span class="dl-ico" aria-hidden="true">' + esc(ext) + '</span><div>' +
        F('priv.downloads.' + i + '.title.' + lg, E ? (d.title || {})[lg] : (L(d.title) || d.filename), 'strong', '', { raw: 1, single: 1 }) +
        F('priv.downloads.' + i + '.desc.' + lg, E ? (d.desc || {})[lg] : L(d.desc), 'p', '', { raw: 1 }) + '</div>' +
        (E ? listBtns('priv.downloads', i)
          : '<button type="button" class="btn-small dl-go" data-act="download" data-path="' + esc(d.path) + '" data-name="' + esc(d.filename || 'file') + '">' + esc(t('download')) + '</button>') + '</div>';
    }).join('') + '</div>' + (E ? '<button type="button" class="add-btn" data-act="add-file">+ ' + esc(t('add_file')) + '</button>' : '');
  }

  function settingsHtml(p) {
    var opts = '<option value="">' + esc(t('f_top')) + '</option>' + S.allOrder.filter(function (x) { return x !== p.id; }).map(function (x) {
      return '<option value="' + x + '"' + (p.parent_id === x ? ' selected' : '') + '>' + esc(S.byId[x].name) + '</option>';
    }).join('');
    return '<section class="settings" aria-label="' + esc(t('page_settings')) + '"><h3>' + esc(t('page_settings')) + '</h3><div class="set-grid">' +
      '<label>' + esc(t('f_id')) + '<input type="text" value="' + esc(p.id) + '" disabled></label>' +
      '<label>' + esc(t('f_name')) + '<input type="text" data-path="page.name" value="' + esc(p.name) + '"></label>' +
      '<label>' + esc(t('f_parent')) + '<select data-path="page.parent_id">' + opts + '</select></label>' +
      '<label>' + esc(t('f_sort')) + '<input type="number" data-path="page.sort" value="' + (p.sort || 0) + '"></label>' +
      '<label class="wide">' + esc(t('f_keywords')) + '<input type="text" data-csv="1" data-path="page.content.keywords" value="' + esc(((p.content || {}).keywords || []).join(', ')) + '"></label>' +
      '<label class="wide">' + esc(t('f_related')) + '<input type="text" data-csv="1" data-path="page.related" value="' + esc((p.related || []).join(', ')) + '"></label>' +
      '</div>' + subcatHtml(p) + '<button type="button" class="btn-danger" data-act="delete-page">' + esc(t('delete_page')) + '</button></section>';
  }
  // sub-categories of the page being edited: detach one, attach an existing page or create a new one
  function subcatHtml(p) {
    var kids = S.children[p.id] || [];
    var banned = {}; banned[p.id] = 1;
    (function up(x) { var par = S.byId[x] && S.byId[x].parent_id; if (par && !banned[par]) { banned[par] = 1; up(par); } })(p.id);
    var cand = S.allOrder.filter(function (x) { return !banned[x] && kids.indexOf(x) < 0; });
    return '<div class="subcats"><h4>' + esc(t('subcats')) + '</h4>' +
      (kids.length ? '<ul class="subcat-list">' + kids.map(function (x) {
        return '<li><a href="#' + x + '">' + esc(S.byId[x].name) + '</a><button type="button" class="mini del" data-act="sub-detach" data-id="' + x + '" aria-label="' + esc(t('remove')) + '" title="' + esc(t('remove')) + '">' + BIN + '</button></li>';
      }).join('') + '</ul>' : '<p class="muted">' + esc(t('no_subcats')) + '</p>') +
      '<div class="subcat-add"><select id="subcat-pick" aria-label="' + esc(t('add_subcat')) + '"><option value="">' + esc(t('add_subcat')) + '…</option>' +
      cand.map(function (x) { return '<option value="' + x + '">' + esc(S.byId[x].name) + '</option>'; }).join('') + '</select>' +
      '<button type="button" class="btn-small" data-act="sub-attach" data-id="' + p.id + '">' + esc(t('add')) + '</button>' +
      '<button type="button" class="btn-small" data-act="sub-new" data-id="' + p.id + '">+ ' + esc(t('new_subcat')) + '</button></div></div>';
  }

  /* ------------------------------------------------------------------ views: account, sign-up, admin, new page */
  function field(name, label, type, val, extra) {
    return '<label class="fld"><span>' + esc(label) + '</span><input name="' + name + '" type="' + (type || 'text') + '" value="' + esc(val || '') + '"' + (extra || '') + '></label>';
  }
  function squadField(val) {
    if (!S.squads.length) return field('esquadra', t('esquadra'), 'text', val, ' required maxlength="80"');
    return '<label class="fld"><span>' + esc(t('esquadra')) + '</span><select name="esquadra" required><option value="">' + esc(t('choose')) + '</option>' +
      S.squads.map(function (s) { return '<option' + (s.name === val ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') +
      (val && !S.squads.some(function (s) { return s.name === val; }) ? '<option selected>' + esc(val) + '</option>' : '') + '</select></label>';
  }
  var RANKS = ['Velite', 'Chasseur', 'Tambour', 'Caporal', 'Caporal Fourrier', 'Sargeant', 'Sargeant Major', 'Adjudant Sous-Officier', 'Sous Luitenant', 'Luitenant', 'Capitain', 'Vivandière', 'Civil'];
  function rankField(val, req) {
    return '<label class="fld"><span>' + esc(t('rank')) + '</span><select name="rank"' + (req ? ' required' : '') + '><option value="">' + esc(t('choose')) + '</option>' +
      RANKS.map(function (r) { return '<option' + (r === val ? ' selected' : '') + '>' + esc(r) + '</option>'; }).join('') + '</select></label>';
  }
  function accountView() {
    if (!S.session) return '<section class="view narrow"><h2 class="page-title" tabindex="-1">' + esc(t('account')) + '</h2>' + lockedHtml() + '</section>';
    var p = S.profile || {};
    return '<section class="view narrow"><h2 class="page-title" tabindex="-1">' + esc(t('account')) + '</h2>' +
      '<dl class="kv"><div><dt>' + esc(t('email')) + '</dt><dd>' + esc(S.session.user.email) + '</dd></div>' +
      '<div><dt>' + esc(t('status')) + '</dt><dd>' + esc(t('st_' + (p.status || 'pending'))) + '</dd></div>' +
      '<div><dt>' + esc(t('role')) + '</dt><dd>' + esc(roleLabel(p.role)) + '</dd></div></dl>' +
      '<form class="form" id="f-profile"><h3>' + esc(t('my_data')) + '</h3>' +
      '<div class="two">' + field('first_name', t('first_name'), 'text', p.first_name, ' required maxlength="80"') + field('last_name', t('last_name'), 'text', p.last_name, ' required maxlength="120"') + '</div>' +
      '<div class="two">' + field('nom_guerre', t('nom_guerre'), 'text', p.nom_guerre, ' required maxlength="80"') + squadField(p.esquadra) + '</div>' +
      '<div class="two">' + rankField(p.rank, false) + field('birth_date', t('birth_date'), 'date', p.birth_date, ' max="' + new Date().toISOString().slice(0, 10) + '" min="1900-01-01"') + '</div>' +
      joinedFields((p.joined_9e || '').slice(0, 4), (p.joined_9e || '').slice(5, 7)) +
      '<p class="form-msg" role="status"></p><p class="form-actions"><button class="btn" type="submit">' + esc(t('save')) + '</button></p></form>' +
      '<form class="form" id="f-password"><h3>' + esc(t('set_pw_t')) + '</h3><div class="two">' +
      field('password', t('new_password'), 'password', '', ' required minlength="8" autocomplete="new-password"') + field('password2', t('password2'), 'password', '', ' required minlength="8" autocomplete="new-password"') + '</div>' +
      '<p class="form-msg" role="status"></p><p class="form-actions"><button class="btn" type="submit">' + esc(t('save')) + '</button></p></form>' +
      '<p><button type="button" class="btn-ghost" data-act="logout">' + esc(t('logout')) + '</button></p></section>';
  }
  function newPasswordView() {
    return '<section class="view narrow"><h2 class="page-title" tabindex="-1">' + esc(t('set_pw_t')) + '</h2>' +
      (S.session ? '<form class="form" id="f-password"><div class="two">' + field('password', t('new_password'), 'password', '', ' required minlength="8" autocomplete="new-password"') +
        field('password2', t('password2'), 'password', '', ' required minlength="8" autocomplete="new-password"') + '</div><p class="form-msg" role="status"></p>' +
        '<p class="form-actions"><button class="btn" type="submit">' + esc(t('save')) + '</button></p></form>' : lockedHtml()) + '</section>';
  }
  function adminView() {
    if (!isAdmin()) return '<section class="view narrow"><h2 class="page-title" tabindex="-1">' + esc(t('admin')) + '</h2>' + lockedHtml() + '</section>';
    return '<section class="view"><h2 class="page-title" tabindex="-1">' + esc(t('admin')) + '</h2>' +
      '<h3>' + esc(t('members')) + '</h3>' + (isColonel() ? '' : '<p class="muted">' + esc(t('colonel_only')) + '</p>') + '<div id="members" class="members-wide"><p class="muted">' + esc(t('loading')) + '</p></div>' +
      '<h3>' + esc(t('squads')) + '</h3><ul class="squads">' + S.squads.map(function (s) {
        return '<li>' + esc(s.name) + ' <button type="button" class="mini del" data-act="del-squad" data-id="' + s.id + '" aria-label="' + esc(t('remove')) + '">×</button></li>';
      }).join('') + '</ul><form class="form inline" id="f-squad"><input name="name" maxlength="80" required aria-label="' + esc(t('esquadra')) + '"><button class="btn" type="submit">' + esc(t('add')) + '</button></form>' +
      '<h3>' + esc(t('storage_t')) + '</h3><p id="storage-usage" class="muted">' + esc(t('loading')) + '</p>' +
      '<h3>' + esc(t('import_t')) + '</h3><p class="muted">' + esc(t('import_p')) + '</p>' +
      '<form class="form" id="f-import"><label class="fld"><span>seed.json</span><input type="file" name="seed" accept=".json,application/json" required></label>' +
      '<label class="fld"><span>private-images</span><input type="file" name="imgs" accept="image/*" multiple></label>' +
      '<p class="form-msg" role="status"></p><p class="form-actions"><button class="btn" type="submit">' + esc(t('import_go')) + '</button>' +
      ' <button type="button" class="btn-ghost" data-act="backup">' + esc(t('backup')) + '</button></p></form></section>';
  }
  function loadUsage() {
    sb.rpc('storage_usage').then(function (r) {
      var d = q(r), el = document.getElementById('storage-usage'); if (!el || !d) return;
      var mb = function (b) { return (b / 1048576).toFixed(b < 10485760 ? 1 : 0).replace('.', ','); };
      el.innerHTML = esc(t('storage_p').replace('{used}', mb(d.bytes) + ' MB').replace('{files}', d.files)) +
        '<span class="meter"><span style="width:' + Math.min(100, d.bytes / 10737418.24).toFixed(1) + '%"></span></span>';
    }).catch(function () {});
  }
  /* members table: editable by the manager only, with sorting and filters */
  var MEM_COLS = [
    ['first_name', 'first_name'], ['last_name', 'last_name'], ['nom_guerre', 'nom_guerre'], ['esquadra', 'esquadra'], ['rank', 'rank'],
    ['birth_date', 'birth_date'], ['joined_9e', 'joined'], ['email', 'email'], ['status', 'status'], ['role', 'role'], ['created_at', 'mem_created']
  ];
  function memVal(m, k) { return (m._e && k in m._e) ? m._e[k] : m[k]; }
  function memLabel(m, k) {
    var v = memVal(m, k);
    if (k === 'status') return t('st_' + (v || 'pending'));
    if (k === 'role') return v ? roleLabel(v) : '';
    if (k === 'joined_9e') return v ? new Date(String(v).slice(0, 7) + '-01T12:00:00').toLocaleDateString(S.lang, { month: 'short', year: 'numeric' }) : '';
    if (k === 'birth_date' || k === 'created_at') return v ? fmtDate(v) : '';
    return v || '';
  }
  function memRows() {
    var M = S.mem, f = M.f, q = norm(f.q || '');
    var rows = M.rows.filter(function (m) {
      if (f.status && memVal(m, 'status') !== f.status) return false;
      if (f.role && memVal(m, 'role') !== f.role) return false;
      if (f.esquadra && memVal(m, 'esquadra') !== f.esquadra) return false;
      if (f.rank && memVal(m, 'rank') !== f.rank) return false;
      if (q && ![m.first_name, m.last_name, m.nom_guerre, m.email].some(function (x) { return norm(x || '').indexOf(q) > -1; })) return false;
      return true;
    });
    var k = M.sort.k, dir = M.sort.dir;
    rows.sort(function (a, b) {
      if (!k) { var pa = a.status === 'pending' ? 0 : 1, pb = b.status === 'pending' ? 0 : 1; return pa - pb || String(b.created_at).localeCompare(String(a.created_at)); }
      var x = memVal(a, k) || '', y = memVal(b, k) || '';
      if (!x && y) return 1; if (x && !y) return -1;
      var r = String(x).localeCompare(String(y), S.lang, { numeric: true, sensitivity: 'base' });
      return dir * r;
    });
    return rows;
  }
  function memInput(m, k, canEdit, me) {
    var v = memVal(m, k);
    if (m._sq && k === 'status') return '<span class="sq-badge unconf">' + esc(memLabel(m, k)) + '</span>';
    if (m._sq && (!canEdit || k === 'role' || k === 'created_at')) return esc(memLabel(m, k));
    if (!m._sq && (!canEdit || k === 'email' || k === 'created_at' || ((k === 'status' || k === 'role') && me))) return esc(memLabel(m, k));
    var ar = ' data-k="' + k + '" aria-label="' + esc(t(k === 'joined_9e' ? 'joined' : k === 'created_at' ? 'mem_created' : k)) + '"';
    if (k === 'esquadra') {
      var sq = S.squads.map(function (x) { return x.name; }); if (v && sq.indexOf(v) < 0) sq.push(v);
      return '<select' + ar + '><option value=""></option>' + sq.map(function (n) { return '<option' + (n === v ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select>';
    }
    if (k === 'rank') return '<select' + ar + '><option value=""></option>' + RANKS.map(function (r) { return '<option' + (r === v ? ' selected' : '') + '>' + esc(r) + '</option>'; }).join('') + '</select>';
    if (k === 'status') return '<select' + ar + '>' + ['pending', 'approved', 'blocked'].map(function (s) { return '<option value="' + s + '"' + (v === s ? ' selected' : '') + '>' + esc(t('st_' + s)) + '</option>'; }).join('') + '</select>';
    if (k === 'role') return '<select' + ar + '>' + ['member', 'admin', 'colonel'].map(function (s) { return '<option value="' + s + '"' + (v === s ? ' selected' : '') + '>' + esc(roleLabel(s)) + '</option>'; }).join('') + '</select>';
    if (k === 'birth_date') return '<input type="date"' + ar + ' value="' + esc(v || '') + '" min="1900-01-01" max="' + new Date().toISOString().slice(0, 10) + '">';
    if (k === 'joined_9e') {
      var y0 = new Date().getFullYear(), cy = (v || '').slice(0, 4), cm = (v || '').slice(5, 7), ys = '', ms = '', i;
      for (i = y0; i >= 1970; i--) ys += '<option' + (String(i) === cy ? ' selected' : '') + '>' + i + '</option>';
      for (i = 1; i <= 12; i++) { var mm = (i < 10 ? '0' : '') + i; ms += '<option value="' + mm + '"' + (mm === cm ? ' selected' : '') + '>' + esc(new Date(2000, i - 1, 1).toLocaleDateString(S.lang, { month: 'short' })) + '</option>'; }
      return '<span class="mem-joined"><select data-k="jm" aria-label="' + esc(t('month')) + '"><option value=""></option>' + ms + '</select><select data-k="jy" aria-label="' + esc(t('year')) + '"><option value=""></option>' + ys + '</select></span>';
    }
    return '<input type="text"' + ar + ' value="' + esc(v || '') + '" maxlength="' + (k === 'last_name' ? 120 : 80) + '">';
  }
  function drawMembers() {
    var M = S.mem, box = document.getElementById('members'); if (!box) return;
    var canEdit = isColonel() && !!M.edit, rows = memRows(), pendEd = isColonel() && rows.some(function (m) { return m.status === 'pending'; }), hasSq = rows.some(function (m) { return m._sq; }), showAct = hasSq || (!canEdit && pendEd);
    var cellEd = function (m, k) { return canEdit || (!m._sq && isColonel() && m.status === 'pending' && (k === 'status' || k === 'role')); };
    var opt = function (arr, cur, lab) { return arr.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (x[0] === cur ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join(''); };
    var sqs = S.squads.map(function (s) { return [s.name, s.name]; });
    var filters = '<div class="mem-filters"><input id="mem-q" type="search" value="' + esc(M.f.q || '') + '" placeholder="' + esc(t('mem_search')) + '" aria-label="' + esc(t('mem_search')) + '">' +
      '<select data-f="status" aria-label="' + esc(t('status')) + '"><option value="">' + esc(t('status')) + ': ' + esc(t('mem_all')) + '</option>' + opt(['pending', 'unconfirmed', 'approved', 'blocked'].map(function (s) { return [s, t('st_' + s)]; }), M.f.status) + '</select>' +
      '<select data-f="role" aria-label="' + esc(t('role')) + '"><option value="">' + esc(t('role')) + ': ' + esc(t('mem_all')) + '</option>' + opt(['member', 'admin', 'colonel'].map(function (s) { return [s, roleLabel(s)]; }), M.f.role) + '</select>' +
      '<select data-f="esquadra" aria-label="' + esc(t('esquadra')) + '"><option value="">' + esc(t('esquadra')) + ': ' + esc(t('mem_all')) + '</option>' + opt(sqs, M.f.esquadra) + '</select>' +
      '<select data-f="rank" aria-label="' + esc(t('rank')) + '"><option value="">' + esc(t('rank')) + ': ' + esc(t('mem_all')) + '</option>' + opt(RANKS.map(function (r) { return [r, r]; }), M.f.rank) + '</select>' +
      '<button type="button" class="btn-ghost" data-act="mem-clear">' + esc(t('mem_clear')) + '</button><span class="mem-count muted" id="mem-count"></span>' +
      (isColonel() ? (M.edit ? '<button type="button" class="btn-ghost" data-act="mem-cancel">' + esc(t('cancel')) + '</button><button type="button" class="btn" data-act="mem-save">' + esc(t('save')) + '</button>' : '<button type="button" class="btn-ghost" data-act="mem-edit">' + esc(t('mem_edit')) + '</button>') : '') + '</div>';
    var head = '<thead><tr>' + MEM_COLS.map(function (c) {
      var on = M.sort.k === c[0];
      return '<th scope="col" aria-sort="' + (on ? (M.sort.dir > 0 ? 'ascending' : 'descending') : 'none') + '"><button type="button" class="th-sort' + (on ? ' on' : '') + '" data-act="mem-sort" data-k="' + c[0] + '">' + esc(t(c[1])) + '<span class="arr" aria-hidden="true">' + (on ? (M.sort.dir > 0 ? '▲' : '▼') : '↕') + '</span></button></th>';
    }).join('') + (showAct ? '<th></th>' : '') + '</tr></thead>';
    var body = '<tbody>' + (rows.length ? rows.map(function (m) {
      var me = S.session && m.id === S.session.user.id;
      return '<tr data-id="' + m.id + '"' + (me ? ' data-me="1"' : '') + ' class="' + (m.status === 'pending' ? 'new ' : '') + (m._sq ? 'sq-unconf ' : '') + (m._e ? 'dirty' : '') + '">' + MEM_COLS.map(function (c) {
        return '<td>' + memInput(m, c[0], cellEd(m, c[0]), me) + (c[0] === 'first_name' && me ? ' <span class="muted">(' + esc(t('you')) + ')</span>' : '') + '</td>';
      }).join('') + (showAct ? '<td class="sq-act">' + (m._sq ? '<button type="button" class="btn-small" data-act="mem-link" title="' + esc(t('sq_link_t')) + '">' + esc(t('sq_link')) + '</button>'
        : (!canEdit && m.status === 'pending' && !me ? '<button type="button" class="btn-small" data-act="save-member">' + esc(t('save')) + '</button>' : '')) + '</td>' : '') + '</tr>';
    }).join('') : '<tr><td colspan="12" class="muted">' + esc(t('no_members')) + '</td></tr>') + '</tbody>';
    var kf = document.activeElement && document.activeElement.id === 'mem-q';
    box.innerHTML = filters + '<div class="table-wrap"><table class="members">' + head + body + '</table></div>';
    document.getElementById('mem-count').textContent = rows.length + ' / ' + M.rows.length;
    if (kf) { var qi = document.getElementById('mem-q'); qi.focus(); qi.setSelectionRange(qi.value.length, qi.value.length); }
    // restore pending month/year selects (they are two controls for one value)
    rows.forEach(function (m) {
      var tr = box.querySelector('tr[data-id="' + m.id + '"]'); if (!tr || !canEdit) return;
      var v = memVal(m, 'joined_9e') || '', jm = tr.querySelector('[data-k=jm]'), jy = tr.querySelector('[data-k=jy]');
      if (jm) jm.value = v.slice(5, 7); if (jy) jy.value = v.slice(0, 4);
    });
  }
  function loadMembers() {
    loadUsage();
    Promise.all([sb.from('profiles').select('*').order('created_at', { ascending: false }), sb.from('squad_members').select('*').is('profile_id', null)]).then(function (rr) {
      var rows = q(rr[0]) || [], box = document.getElementById('members');
      // people added by hand to a squad list, with no web account yet: read-only rows, status "awaiting confirmation"
      (q(rr[1]) || []).forEach(function (m) {
        if (!(m.first_name || m.last_name || m.nom_guerre)) return;
        rows.push({ id: 'sq-' + m.id, _sq: true, first_name: m.first_name || '', last_name: m.last_name || '', nom_guerre: m.nom_guerre || '', esquadra: m.squad, rank: m.rank,
          birth_date: m.birth_date, joined_9e: m.joined_9e, email: m.email || '', status: 'unconfirmed', role: '', created_at: m.created_at });
      });
      if (!box) return;
      var keep = S.mem && S.mem.f, ks = S.mem && S.mem.sort;
      S.mem = { edit: S.mem && S.mem.edit, rows: rows, f: keep || { q: '', status: '', role: '', esquadra: '', rank: '' }, sort: ks || { k: '', dir: 1 } };
      drawMembers();
    }).catch(fail);
  }
  // validates and normalises the pending edits of one member row
  function memPrepare(m) {
    var upd = {}; Object.keys(m._e).forEach(function (k) { upd[k] = m._e[k]; });
    if (upd.joined_9e === '?') return { err: t('rg_joined_both') };
    if (m._sq) {
      // hand-made member of a squad list: any text field may be left empty, but not all the names
      ['first_name', 'last_name', 'nom_guerre', 'email', 'rank', 'birth_date', 'joined_9e'].forEach(function (k) { if (k in upd && !String(upd[k] || '').trim()) upd[k] = null; });
      var nm = function (k) { return k in upd ? upd[k] : m[k]; };
      if (!nm('first_name') && !nm('last_name') && !nm('nom_guerre')) return { err: t('required') };
      if (upd.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(upd.email)) return { err: t('sq_email_bad') };
      return { m: m, upd: upd };
    }
    var bad = ['first_name', 'last_name', 'nom_guerre'].some(function (k) { return k in upd && !String(upd[k]).trim(); });
    if (bad) return { err: t('required') };
    if ('rank' in upd && upd.rank === '') upd.rank = null;
    if (upd.birth_date === '') upd.birth_date = null;
    if (S.session && m.id === S.session.user.id) { delete upd.status; delete upd.role; }
    return { m: m, upd: upd };
  }
  // writes one prepared row: profiles for web accounts, squad_members for people added by hand
  function memStore(jb) {
    if (S.sq) S.sq.loaded = ''; // the squad lists must be read again after any change here
    if (!jb.m._sq) return sb.from('profiles').update(jb.upd).eq('id', jb.m.id).then(q);
    var u = {}; Object.keys(jb.upd).forEach(function (k) { u[k === 'esquadra' ? 'squad' : k] = jb.upd[k]; });
    delete u.status; delete u.role; delete u.created_at;
    return sb.from('squad_members').update(u).eq('id', jb.m.id.slice(3)).then(q);
  }
  function memLink(sid) {
    var m = memRowById('sq-' + sid); if (!m) return;
    var Q = sqState(); if (Q.squads.indexOf(m.esquadra) < 0) sqSetSquads(Q.squads.concat(m.esquadra), false); Q.loaded = '';
    sqFetch(Q.squads).then(function () { sqOpenPick(sid); }).catch(fail);
  }
  function memRowById(id) { return S.mem && S.mem.rows.filter(function (m) { return m.id === id; })[0]; }
  document.addEventListener('input', function (e) {
    if (e.target.id === 'mem-q' && S.mem) { S.mem.f.q = e.target.value; drawMembers(); }
  });
  document.addEventListener('change', function (e) {
    var el = e.target; if (!S.mem) return;
    if (el.hasAttribute('data-f')) { S.mem.f[el.getAttribute('data-f')] = el.value; drawMembers(); return; }
    var tr = el.closest && el.closest('table.members tr[data-id]'), k = el.getAttribute && el.getAttribute('data-k');
    if (!tr || !k) return;
    var m = memRowById(tr.getAttribute('data-id')); if (!m) return;
    m._e = m._e || {};
    if (k === 'jm' || k === 'jy') {
      var jm = tr.querySelector('[data-k=jm]').value, jy = tr.querySelector('[data-k=jy]').value;
      m._e.joined_9e = (jm && jy) ? jy + '-' + jm + '-01' : (jm || jy ? '?' : null);
    } else m._e[k] = el.value;
    tr.classList.add('dirty');
  });
  function newPageView() {
    if (!isAdmin()) return '<section class="view narrow"><h2 class="page-title" tabindex="-1">' + esc(t('new_page')) + '</h2>' + lockedHtml() + '</section>';
    var opts = '<option value="">' + esc(t('f_top')) + '</option>' + S.allOrder.map(function (x) { return '<option value="' + x + '"' + (S.newParent === x ? ' selected' : '') + '>' + esc(S.byId[x].name) + '</option>'; }).join('');
    return '<section class="view narrow"><h2 class="page-title" tabindex="-1">' + esc(t('new_page')) + '</h2><form class="form" id="f-newpage">' +
      field('pname', t('f_name'), 'text', '', ' required maxlength="80"') +
      field('h2', t('f_title') + ' (' + LANG_NAMES[S.lang] + ')', 'text', '', ' maxlength="120"') +
      field('pid', t('f_id'), 'text', '', ' required pattern="[a-z0-9][a-z0-9\\-]{0,59}"') +
      '<div class="two"><label class="fld"><span>' + esc(t('f_parent')) + '</span><select name="parent">' + opts + '</select></label>' +
      field('sort', t('f_sort'), 'number', String((S.pages.reduce(function (m, p) { return Math.max(m, p.sort || 0); }, 0)) + 1)) + '</div>' +
      '<p class="form-msg" role="status"></p><p class="form-actions"><button class="btn" type="submit">' + esc(t('create')) + '</button></p></form></section>';
  }

  /* ------------------------------------------------------------------ login dialog */
  function dlgTabs(on) {
    var other = on === 'login' ? 'register' : 'login';
    return '<div class="dlg-tabs"><span class="dlg-cur" aria-current="page">' + esc(t(on === 'login' ? 'login' : 'rg_tab')) + '</span>' +
      '<button type="button" class="btn" data-act="' + other + '">' + esc(t(other === 'login' ? 'login' : 'rg_tab')) + '</button></div>';
  }
  function showDlg(dlg) { if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); } }
  function openLogin() {
    var dlg = document.getElementById('login-dlg');
    dlg.className = 'dlg';
    dlg.innerHTML = dlgTabs('login') + '<form method="dialog" class="form" id="f-login" aria-label="' + esc(t('login')) + '">' +
      field('email', t('email'), 'email', '', ' required autocomplete="email"') +
      field('password', t('password'), 'password', '', ' required autocomplete="current-password"') +
      '<p class="form-msg" role="status"></p>' +
      '<p class="form-actions"><button class="btn" type="submit" value="go">' + esc(t('login')) + '</button> <button type="button" class="btn-ghost" data-act="close-dlg">' + esc(t('cancel')) + '</button></p>' +
      '<p class="dlg-links"><button type="button" class="link" data-act="forgot">' + esc(t('forgot')) + '</button></p></form>';
    showDlg(dlg);
    var inp = dlg.querySelector('input'); if (inp) inp.focus();
  }
  /* sign-up wizard in the same dialog: account, personal and 9e details */
  function joinedFields(cy, cm) {
    var y0 = new Date().getFullYear(), ys = '', ms = '', i;
    cy = cy || ''; cm = cm || '';
    for (i = y0; i >= 1970; i--) ys += '<option' + (String(i) === cy ? ' selected' : '') + '>' + i + '</option>';
    for (i = 1; i <= 12; i++) { var mm = (i < 10 ? '0' : '') + i; ms += '<option value="' + mm + '"' + (mm === cm ? ' selected' : '') + '>' + esc(new Date(2000, i - 1, 1).toLocaleDateString(S.lang, { month: 'long' })) + '</option>'; }
    return '<div class="fld"><span>' + esc(t('joined')) + ' <em>(' + esc(t('optional')) + ')</em></span><div class="two">' +
      '<select name="jm" aria-label="' + esc(t('month')) + '"><option value="">' + esc(t('month')) + '</option>' + ms + '</select>' +
      '<select name="jy" aria-label="' + esc(t('year')) + '"><option value="">' + esc(t('year')) + '</option>' + ys + '</select></div></div>';
  }
  function openRegister() {
    var dlg = document.getElementById('login-dlg');
    if (!S.rg) S.rg = { step: 0, d: {} };
    drawReg(); showDlg(dlg);
  }
  function drawReg() {
    var dlg = document.getElementById('login-dlg'), st = S.rg.step, d = S.rg.d, names = ['rg_s1', 'rg_s2', 'rg_s3'];
    dlg.className = 'dlg dlg-wide';
    var stepper = '<ol class="stepper">' + names.map(function (k, i) {
      return '<li class="' + (i < st ? 'done' : i === st ? 'on' : '') + '"' + (i === st ? ' aria-current="step"' : '') + '><span class="sp-n">' + (i < st ? '✓' : i + 1) + '</span><span class="sp-l">' + esc(t(k)) + '</span></li>';
    }).join('') + '</ol>';
    var body = st === 0
      ? field('email', t('email'), 'email', d.email, ' required autocomplete="email"') +
        '<div class="two">' + field('password', t('password'), 'password', d.password, ' required minlength="8" autocomplete="new-password"') +
        field('password2', t('password2'), 'password', d.password2, ' required minlength="8" autocomplete="new-password"') + '</div>'
      : st === 1
        ? '<div class="two">' + field('first_name', t('first_name'), 'text', d.first_name, ' required maxlength="80" autocomplete="given-name"') +
          field('last_name', t('last_name'), 'text', d.last_name, ' required maxlength="120" autocomplete="family-name"') + '</div>' +
          field('birth_date', t('birth_date'), 'date', d.birth_date, ' required max="' + new Date().toISOString().slice(0, 10) + '" min="1900-01-01" autocomplete="bday"')
        : '<div class="two">' + field('nom_guerre', t('nom_guerre'), 'text', d.nom_guerre, ' required maxlength="80"') + squadField(d.esquadra) + '</div>' +
          '<div class="two">' + rankField(d.rank, true) + '</div>' + joinedFields(d.jy, d.jm);
    dlg.innerHTML = dlgTabs('register') + stepper + '<form class="form" id="f-register" novalidate>' + body + '<p class="form-msg" role="status"></p>' +
      '<p class="form-actions">' + (st > 0 ? '<button type="button" class="btn-ghost" data-act="rg-back">' + esc(t('rg_back')) + '</button>' : '<button type="button" class="btn-ghost" data-act="close-dlg">' + esc(t('cancel')) + '</button>') +
      '<button class="btn" type="submit">' + esc(st === 2 ? t('rg_go') : t('next')) + '</button></p></form>';
    var inp = dlg.querySelector('form input, form select'); if (inp) inp.focus();
  }
  function regCollect(f) {
    var d = S.rg.d;
    Array.prototype.forEach.call(f.elements, function (el) {
      if (!el.name) return;
      if (el.name === 'jm' || el.name === 'jy') return;
      d[el.name] = el.type === 'password' ? el.value : (el.value || '').trim();
    });
    if (f.jm) { d.jm = f.jm.value; d.jy = f.jy.value; d.joined = (d.jy && d.jm) ? d.jy + '-' + d.jm : ''; }
  }
  function regCheck(step, d) {
    if (step === 0) {
      if (!d.email || !d.password || !d.password2 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) return t('required');
      if (d.password.length < 8) return t('pw_short');
      if (d.password !== d.password2) return t('pw_mismatch');
    } else if (step === 1) {
      if (!d.first_name || !d.last_name || !d.birth_date) return t('required');
      if (d.birth_date > new Date().toISOString().slice(0, 10) || d.birth_date < '1900-01-01') return t('rg_birth_bad');
    } else {
      if (!d.nom_guerre || !d.esquadra || !d.rank) return t('required');
      if (!!d.jm !== !!d.jy) return t('rg_joined_both');
    }
    return '';
  }
  function regSubmit(f) {
    regCollect(f);
    var d = S.rg.d, bad = regCheck(S.rg.step, d);
    if (bad) { msg(f, bad, true); return; }
    if (S.rg.step < 2) { S.rg.step++; drawReg(); return; }
    f.querySelector('button[type=submit]').disabled = true;
    sb.auth.signUp({ email: d.email, password: d.password, options: { emailRedirectTo: location.origin + location.pathname,
      data: { first_name: d.first_name, last_name: d.last_name, birth_date: d.birth_date, nom_guerre: d.nom_guerre, esquadra: d.esquadra, rank: d.rank, joined: d.joined || '', lang: S.lang } } }).then(function (r) {
      if (r.error) throw r.error;
      var rank = d.rank; S.rg = null; drawRegDone(rank);
    }).catch(function (er) {
      var m = /rate limit/i.test(er.message || '') ? t('rg_rate') : t('error') + ' ' + er.message;
      msg(f, m, true); f.querySelector('button[type=submit]').disabled = false;
    });
  }
  function drawRegDone(rank) {
    var dlg = document.getElementById('login-dlg');
    dlg.className = 'dlg dlg-wide';
    dlg.innerHTML = '<div class="rg-done"><span class="mark mark-xl" aria-hidden="true"></span><h2>' + esc(t('rg_done_t')) + '</h2>' +
      '<p class="rg-welcome">' + esc(t('rg_welcome').replace('{rank}', rank)) + '</p>' +
      '<ol class="rg-steps"><li><span class="sp-n">1</span><div><b>' + esc(t('rg_w1')) + '</b><p>' + esc(t('rg_w1p')) + '</p></div></li>' +
      '<li><span class="sp-n">2</span><div><b>' + esc(t('rg_w2')) + '</b><p>' + esc(t('rg_w2p')) + '</p></div></li></ol>' +
      '<p class="form-actions"><button type="button" class="btn" data-act="close-dlg">' + esc(t('rg_ok')) + '</button></p></div>';
  }
  document.addEventListener('close', function (e) { if (e.target && e.target.id === 'login-dlg') S.rg = null; }, true);
  function closeLogin() { var dlg = document.getElementById('login-dlg'); if (dlg.open) { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); } }
  function msg(form, text, bad) { var m = form.querySelector('.form-msg'); if (m) { m.textContent = text; m.classList.toggle('bad', !!bad); } }

  /* ------------------------------------------------------------------ actions */
  function save() {
    if (isBusy()) { toast(t('busy_wait'), true); return; }
    syncDraft();
    pruneFallbacks();
    // v3 pages keep the model timeline private; its public one-line summary is rebuilt on every save
    if (S.draft.page && S.draft.priv && S.draft.priv.versions) {
      S.draft.page.content.pats = S.draft.priv.versions.map(function (v) { return { year: v.year, title: v.title || {}, nine: !!v.nine }; });
    }
    var btn = document.querySelector('#editbar [data-act="save"]'); if (btn) btn.disabled = true;
    var orig = S.draft.page ? { page: S.byId[S.draft.page.id], priv: S.priv[S.draft.page.id] } : { site: S.site, dep: S.depot };
    var warn = null, job = busy(t('saving'));
    return translateDraft(orig, job).catch(function (e) { console.warn(e); warn = t('translate_fail'); }).then(function () { if (S.draft.page) syncFigs(S.draft.page.content, S.lang); job.set(t('saving')); return store(btn, warn, job); });
  }
  function store(btn, warn, bj) {
    var job;
    if (S.draft.page) {
      var pg = S.draft.page;
      var row = { id: pg.id, parent_id: pg.parent_id || null, sort: pg.sort || 0, name: plain(pg.name) || pg.id, ib: plain(pg.ib), status: pg.status,
        image: pg.image || '', card: pg.card || '', related: pg.related || [], content: pg.content };
      if (!row.content.diagram) delete row.content.diagram;
      var orphans = orphansAfterSave(pg.id, S.draft.priv);
      job = sb.from('pages').update(row).eq('id', pg.id).then(q).then(function () {
        (S.draft.priv.regs || []).forEach(function (r) { delete r._new; });
        return sb.from('page_private').upsert({ page_id: pg.id, content: S.draft.priv }).then(q);
      }).then(function () {
        if (orphans.length) return sb.storage.from(PRIVATE_BUCKET).remove(orphans).catch(function (e) { console.warn(e); });
      });
    } else {
      var rows = ['home', 'decisions', 'fonts', 'simulator', 'regs', 'depot'].filter(function (k) { return S.draft.site[k]; }).map(function (k) { return { key: k, value: S.draft.site[k] }; });
      job = (isAdmin() ? sb.from('site').upsert(rows).then(q) : Promise.resolve()).then(function () { return S.draft.dep ? dpStore(S.draft.dep, S.depot) : null; });
    }
    return job.then(function () { return loadPublic(); }).then(loadPrivate).then(function () {
      S.dirty = false; S.draft = null; S.edit = false; searchIndex = null; S.edits = {}; if (bj) bj.end(true); if (warn) toast(warn, true); render();
    }).catch(function (e) { if (bj) bj.end(false); prefillLang(); fail(e); }).then(function () { if (btn) btn.disabled = false; });
  }

  /* ------------------------------------------------------------------ automatic translation of edited texts into the other languages */
  // Finds every text whose value in the edited language changed, sends them in one batch to the "translate"
  // function (Supabase Edge Function) and writes the results into the other languages of the draft.
  function changedDicts(draft, orig, lang) {
    var out = [];
    (function walk(o, path) {
      if (!o || typeof o !== 'object') return;
      if (isLangDict(o)) {
        var v = o[lang];
        if (v == null || v === '' || (Array.isArray(v) && !v.length)) return;
        var before = getPath(orig, path);
        if (!before || JSON.stringify(before[lang]) !== JSON.stringify(v)) out.push(path);
        return;
      }
      for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k) && k !== 'diagram') walk(o[k], path ? path + '.' + k : k);
    })(draft, '');
    return out;
  }
  function translateDraft(orig, job) {
    var lang = S.lang, paths = changedDicts(S.draft, orig, lang);
    if (!paths.length || !sb.functions) return Promise.resolve(0);
    var texts = [], slots = []; // slot: { path, shape } where shape is 'str' | 'list' | 'pairs'
    paths.forEach(function (path) {
      var v = getPath(S.draft, path)[lang], start = texts.length, shape;
      if (typeof v === 'string') { texts.push(v); shape = 'str'; }
      else if (Array.isArray(v) && v.every(function (x) { return typeof x === 'string'; })) { v.forEach(function (x) { texts.push(x); }); shape = 'list'; }
      else if (Array.isArray(v)) { v.forEach(function (x) { texts.push(String(x[0] || '')); texts.push(String(x[1] || '')); }); shape = 'pairs'; }
      else return;
      slots.push({ path: path, shape: shape, start: start, len: texts.length - start, skipFr: /\.tr$/.test(path) });
    });
    if (!texts.length) return Promise.resolve(0);
    var targets = LANGS.filter(function (k) { return k !== lang; });
    if (job) job.set(t('translating')); else toast(t('translating'));
    return sb.functions.invoke('translate', { body: { source: lang, targets: targets, texts: texts } }).then(function (r) {
      if (r.error) throw r.error;
      var tr = (r.data && r.data.translations) || {};
      slots.forEach(function (s) {
        var dict = getPath(S.draft, s.path);
        targets.forEach(function (k) {
          var arr = tr[k]; if (!arr || arr.length !== texts.length) return;
          if (s.skipFr && k === 'fr') return; // the French original is shown instead of a translation
          var part = arr.slice(s.start, s.start + s.len);
          if (s.shape === 'str') dict[k] = part[0];
          else if (s.shape === 'list') dict[k] = part;
          else { var pairs = []; for (var i = 0; i < part.length; i += 2) pairs.push([part[i], part[i + 1]]); dict[k] = pairs; }
        });
      });
      return texts.length;
    });
  }

  function listAction(act, listPath, i, tpl) {
    syncDraft();
    var arr = getPath(S.draft, listPath);
    if (!Array.isArray(arr)) { arr = []; setPath(S.draft, listPath, arr); }
    if (act === 'add') arr.push(TPL[tpl] ? TPL[tpl]() : '');
    else if (act === 'del') { if (!window.confirm(t('confirm_remove'))) return; arr.splice(i, 1); }
    else if (act === 'up' && i > 0) arr.splice(i - 1, 0, arr.splice(i, 1)[0]);
    else if (act === 'down' && i < arr.length - 1) arr.splice(i + 1, 0, arr.splice(i, 1)[0]);
    else if (act === 'move' && tpl !== i && tpl >= 0 && tpl < arr.length) arr.splice(tpl, 0, arr.splice(i, 1)[0]);
    // the infographic points follow their part when parts are removed or reordered
    if (/^page\.content\.parts\./.test(listPath) && S.draft.page && Array.isArray(S.draft.page.content.hot)) {
      var hh = S.draft.page.content.hot;
      while (hh.length < arr.length + 1) hh.push(null);
      if (act === 'del') hh.splice(i, 1);
      else if (act === 'up' && i > 0) hh.splice(i - 1, 0, hh.splice(i, 1)[0]);
      else if (act === 'down') hh.splice(i + 1, 0, hh.splice(i, 1)[0]);
      else if (act === 'move' && tpl !== i) hh.splice(tpl, 0, hh.splice(i, 1)[0]);
    }
    S.dirty = true;
    keepScroll(render);
  }
  function keepScroll(fn) { var y = window.scrollY; fn(); window.scrollTo(0, y); }

  var savedRange = null;
  function richCmd(cmd) {
    var el = document.activeElement;
    if (!el || !el.isContentEditable) return;
    if (cmd === 'link') {
      var url = window.prompt(t('link_url'), 'https://');
      if (url === null) return;
      if (!url || url === 'https://') document.execCommand('unlink');
      else if (/^(https?:|mailto:|#)/i.test(url)) document.execCommand('createLink', false, url);
    } else if (cmd === 'image') {
      var sel = window.getSelection(); savedRange = sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null;
      var target = el;
      pickFile('image/*').then(function (files) {
        if (!files.length) return;
        return track(t('up_image'), upload(PUBLIC_BUCKET, files[0], 'inline', IMG.page)).then(function (url) {
          target.focus();
          if (savedRange) { var s = window.getSelection(); s.removeAllRanges(); s.addRange(savedRange); }
          document.execCommand('insertImage', false, url);
          S.dirty = true;
        });
      }).catch(fail);
      return;
    } else if (cmd === 'list') document.execCommand('insertUnorderedList');
    else if (cmd === 'clear') document.execCommand('removeFormat');
    else document.execCommand(cmd);
    S.dirty = true;
  }

  function importSeed(form) {
    var seedFile = form.seed.files[0], imgs = Array.prototype.slice.call(form.imgs.files || []);
    if (!seedFile) return;
    var btn = form.querySelector('button[type=submit]'); btn.disabled = true;
    msg(form, t('uploading'));
    var ij = busy(t('importing'), imgs.length);
    seedFile.text().then(function (txt) {
      var seed = JSON.parse(txt);
      var byName = {}; imgs.forEach(function (f) { byName[f.name] = f; });
      var chain = Promise.resolve();
      var pages = (seed.pages || []).map(function (p) { var x = clone(p); return x; });
      // insert without parents first, then set parents (avoids order problems)
      chain = chain.then(function () {
        return sb.from('pages').upsert(pages.map(function (p) { var x = clone(p); x.parent_id = null; return x; })).then(q);
      }).then(function () {
        return Promise.all(pages.filter(function (p) { return p.parent_id; }).map(function (p) {
          return sb.from('pages').update({ parent_id: p.parent_id }).eq('id', p.id).then(q);
        }));
      });
      var uploaded = {};
      Object.keys(byName).forEach(function (name) {
        chain = chain.then(function () {
          msg(form, t('uploading') + ' ' + name);
          var path = 'evid/' + name;
          return sb.storage.from(PRIVATE_BUCKET).upload(path, byName[name], { upsert: true, contentType: byName[name].type || undefined })
            .then(function (r) { q(r); uploaded[name] = path; ij.tick(); });
        });
      });
      chain = chain.then(function () {
        var rows = (seed.private || []).map(function (r) {
          var c = clone(r.content);
          (c.figs || []).forEach(function (f) { if (!f.path && f.file) f.path = 'evid/' + f.file; });
          if (c.figs) { c.groups = c.figs.length ? [{ title: { ca: '' }, desc: { ca: '' }, figs: c.figs }] : []; delete c.figs; delete c.wide; }
          return { page_id: r.page_id, content: c };
        });
        return sb.from('page_private').upsert(rows).then(q);
      }).then(function () {
        var rows = Object.keys(seed.site || {}).map(function (k) { return { key: k, value: seed.site[k] }; });
        return rows.length ? sb.from('site').upsert(rows).then(q) : null;
      });
      return chain;
    }).then(function () { return loadPublic(); }).then(loadPrivate).then(function () {
      ij.end(true); msg(form, t('import_done')); renderChrome();
    }).catch(function (e) { ij.end(false); msg(form, t('error') + ' ' + (e.message || e), true); console.error(e); })
      .then(function () { btn.disabled = false; });
  }
  function backup() {
    Promise.all([sb.from('pages').select('*'), sb.from('page_private').select('*'), sb.from('site').select('*'), sb.from('squads').select('name')]).then(function (r) {
      var data = { version: 1, exported_at: new Date().toISOString(), pages: q(r[0]), private: q(r[1]), site: {}, squads: q(r[3]) };
      (q(r[2]) || []).forEach(function (x) { data.site[x.key] = x.value; });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }));
      a.download = '9e-backup-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a); a.click(); a.remove();
    }).catch(fail);
  }

  /* ------------------------------------------------------------------ events */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (el) {
      var act = el.getAttribute('data-act');
      if (act === 'login') { e.preventDefault(); openLogin(); return; }
      if (act === 'register') { e.preventDefault(); openRegister(); return; }
      if (act === 'rg-back') { var rf = document.getElementById('f-register'); if (rf) regCollect(rf); S.rg.step = Math.max(0, S.rg.step - 1); drawReg(); return; }
      if (act === 'close-dlg') { S.rg = null; closeLogin(); return; }
      if (act === 'sim-fit') { var sbx = document.getElementById('sim-box'); if (sbx) { var on = sbx.classList.toggle('fit'); document.body.classList.toggle('sim-fit', on); } return; }
      if (act === 'sim-fs') { var fr = document.getElementById('sim-frame'); if (fr && fr.requestFullscreen) fr.requestFullscreen().catch(function () {}); return; }
      if (act === 'theme') {
        e.preventDefault();
        var nt = isDark() ? 'light' : 'dark', open = !!el.closest('.acct-menu[open]');
        document.documentElement.dataset.theme = nt;
        try { localStorage.setItem('9e-theme', nt); } catch (er) {}
        if (window.setFavicon) window.setFavicon();
        renderChrome();
        if (open) { var m = document.querySelector('.acct-menu'); if (m) m.open = true; }
        return;
      }
      if (act === 'logout') { e.preventDefault(); if (!leaveEditOk()) return; S.edit = false; sb.auth.signOut().catch(fail); return; }
      if (act === 'toggle-edit') {
        if (!S.edit && !S.privReady) { toast(t('loading')); return; }
        if (S.edit && !leaveEditOk()) return;
        S.edit = !S.edit; S.draft = null; S.dirty = false; render(); return;
      }
      if (act === 'save') { save(); return; }
      if (act.indexOf('dp-') === 0 && (dpClick(act, el) || dpWorkClick(act, el) || dpOrderClick(act, el))) return;
      if (act === 'discard') { if (isBusy() && !window.confirm(t('busy_leave'))) return; S.draft = null; S.dirty = false; S.edit = false; render(); return; }
      if (act === 'add' || act === 'del' || act === 'up' || act === 'down') {
        listAction(act, el.getAttribute('data-list'), parseInt(el.getAttribute('data-i') || '0', 10), el.getAttribute('data-tpl')); return;
      }
      if (act === 'img') {
        var target = el.getAttribute('data-target'), also = el.getAttribute('data-also');
        pickFile('image/*').then(function (files) {
          if (!files.length) return;
          syncDraft();
          return track(t('up_image'), upload(PUBLIC_BUCKET, files[0], 'img', IMG.page)).then(function (url) { setPath(S.draft, target, url); if (also) setPath(S.draft, also, url); S.dirty = true; keepScroll(render); });
        }).catch(fail);
        return;
      }
      if (act === 'add-photos') {
        var gi = parseInt(el.getAttribute('data-g'), 10);
        pickFile('image/*', true).then(function (files) {
          if (!files.length) return;
          syncDraft();
          var pid = S.draft.page.id, done = 0, chain = Promise.resolve(), bj = busy(t('up_photos'), files.length);
          files.forEach(function (f) {
            chain = chain.then(function () {
              return uploadPhoto(f, 'evid/' + pid).then(function (r) {
                done++; bj.tick();
                S.draft.priv.groups[gi].figs.push({ path: r.path, thumb: r.thumb, w: r.w, h: r.h, alt: f.name.replace(/\.[^.]+$/, ''), cap: { ca: '' } });
                S.dirty = true;
              });
            });
          });
          return chain.then(function () { bj.end(true); toast(t('saved_photos').replace('{n}', done)); keepScroll(render); }, function (e) { bj.end(false); throw e; });
        }).catch(function (e) { fail(e); keepScroll(render); });
        return;
      }
      if (act === 'hot-pick') { syncDraft(); var hi = parseInt(el.getAttribute('data-i'), 10); S.hotPick = S.hotPick === hi ? null : hi; keepScroll(render); return; }
      if (act === 'hot-del') { syncDraft(); var hc = S.draft.page.content; (hc.hot = hc.hot || [])[parseInt(el.getAttribute('data-i'), 10)] = null; S.dirty = true; keepScroll(render); return; }
      if (act === 'hot-set') {
        if (S.hotPick == null) return;
        var rc = el.getBoundingClientRect(), hx = Math.round(1000 * (e.clientX - rc.left) / rc.width) / 10, hy = Math.round(1000 * (e.clientY - rc.top) / rc.height) / 10;
        syncDraft(); var hc2 = S.draft.page.content; hc2.hot = hc2.hot || [];
        while (hc2.hot.length < S.hotPick) hc2.hot.push(null);
        hc2.hot[S.hotPick] = [hx, hy]; S.hotPick = null; S.dirty = true; keepScroll(render); return;
      }
      if (act === 'ver-sel') {
        e.preventDefault();
        var ev = el.closest('.evol'), vi = +el.getAttribute('data-i');
        if (!ev) return;
        S.verSel = S.verSel || {}; S.verSel[routeId()] = vi;
        ev.querySelectorAll('.vtl li').forEach(function (li, k) {
          li.classList.toggle('sel', k === vi);
          var a = li.querySelector('a'); if (k === vi) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        });
        ev.querySelectorAll('.ver-panel').forEach(function (pn, k) { pn.hidden = k !== vi; });
        return;
      }
      if (act === 'ver-open') {
        e.preventDefault();
        var vd = document.getElementById(routeId() + '-ver-' + el.getAttribute('data-i'));
        if (vd) { vd.open = true; vd.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
        return;
      }
      if (act === 'fig-del') {
        e.preventDefault();
        if (!window.confirm(t('remove_img') + '?')) return;
        syncDraft();
        var fid = el.getAttribute('data-fig'), dpath = 'page.content.desc.' + S.lang, darr = getPath(S.draft, dpath) || [];
        setPath(S.draft, dpath, darr.filter(function (x) { return String(x).trim() !== '[[fig:' + fid + ']]'; }));
        S.dirty = true; keepScroll(render); return;
      }
      if (act === 'fig-add') {
        var at = S.figAt;
        pickFile('image/*').then(function (files) {
          if (!files.length) return;
          return track(t('up_image'), upload(PUBLIC_BUCKET, files[0], 'img', IMG.page)).then(function (url) {
            syncDraft();
            var pc = S.draft.page.content, dpath = 'page.content.desc.' + S.lang, arr = getPath(S.draft, dpath);
            if (!Array.isArray(arr)) { arr = []; setPath(S.draft, dpath, arr); }
            var fid = Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 5);
            pc.figs = pc.figs || {}; pc.figs[fid] = { src: url, cap: {} }; pc.figs[fid].cap[S.lang] = '';
            arr.splice(at == null ? arr.length : Math.min(at, arr.length), 0, '[[fig:' + fid + ']]');
            S.figAt = null; S.dirty = true; keepScroll(render);
          });
        }).catch(fail);
        return;
      }
      if (act === 'rot') { rotateFig(parseInt(el.getAttribute('data-g'), 10), parseInt(el.getAttribute('data-i'), 10), parseInt(el.getAttribute('data-d'), 10)); return; }
      if (act === 'pic-add') { picsDialog(); return; }
      if (act === 'pic-del') { syncDraft(); S.draft.priv.pics.splice(parseInt(el.getAttribute('data-i'), 10), 1); S.dirty = true; keepScroll(render); return; }
      if (act === 'lightbox') { lightbox(el.getAttribute('data-pid'), parseInt(el.getAttribute('data-g'), 10), parseInt(el.getAttribute('data-i'), 10)); return; }
      if (act === 'add-file') {
        pickFile('', true).then(function (files) {
          if (!files.length) return;
          syncDraft();
          var pid = S.draft.page.id, bj = busy(t('up_files'), files.length);
          return Promise.all(files.map(function (f) { return upload(PRIVATE_BUCKET, f, 'files/' + pid).then(function (p) { bj.tick(); return p; }); }))
            .then(function (v) { bj.end(true); return v; }, function (e) { bj.end(false); throw e; }).then(function (paths) {
            paths.forEach(function (p, i) {
              var title = {}; title[S.lang] = files[i].name.replace(/\.[^.]+$/, ''); if (!title.ca) title.ca = title[S.lang];
              S.draft.priv.downloads.push({ path: p, filename: files[i].name, size: files[i].size, title: title, desc: { ca: '' } });
            });
            S.dirty = true; keepScroll(render);
          });
        }).catch(fail);
        return;
      }
      if (act === 'download') {
        sb.storage.from(PRIVATE_BUCKET).createSignedUrl(el.getAttribute('data-path'), 120, { download: el.getAttribute('data-name') }).then(function (r) {
          var d = q(r); if (d && d.signedUrl) window.location.href = d.signedUrl;
        }).catch(fail);
        return;
      }
      if (act === 'sub-detach' || act === 'sub-attach') {
        var kid = act === 'sub-detach' ? el.getAttribute('data-id') : (document.getElementById('subcat-pick') || {}).value;
        if (!kid) return;
        var me = S.draft && S.draft.page ? S.draft.page.id : null;
        var newPar = act === 'sub-detach' ? (S.byId[me].parent_id || null) : el.getAttribute('data-id');
        track(t('saving'), sb.from('pages').update({ parent_id: newPar }).eq('id', kid).then(q).then(function () { return loadPublic(); })).then(function () { keepScroll(render); }).catch(fail);
        return;
      }
      if (act === 'edit-history') { showEditHistory(el.getAttribute('data-pid')); return; }
      if (act === 'sub-new') { if (!leaveEditOk()) return; S.newParent = el.getAttribute('data-id'); S.edit = false; S.draft = null; S.dirty = false; location.hash = 'nova'; return; }
      if (act === 'lang-open') { var lp = document.getElementById('lang-pop'); lp.hidden = !lp.hidden; el.setAttribute('aria-expanded', String(!lp.hidden)); return; }
      if (act === 'lang-set') { document.getElementById('lang-pop').hidden = true; setLang(el.getAttribute('data-lang')); return; }
      if (act === 'delete-page') {
        if (!window.confirm(t('delete_page_q'))) return;
        var id = S.draft.page.id;
        track(t('deleting'), sb.from('pages').delete().eq('id', id).then(q).then(function () {
          S.draft = null; S.dirty = false; S.edit = false;
          return loadPublic().then(loadPrivate);
        })).then(function () { location.hash = ''; render(); }).catch(fail);
        return;
      }
      if (act === 'addrow') {
        var tb = main.querySelector('.block-html table tbody');
        if (tb && tb.rows.length) { var tr = tb.rows[tb.rows.length - 1].cloneNode(true); Array.prototype.forEach.call(tr.cells, function (c) { c.innerHTML = '&nbsp;'; }); tb.appendChild(tr); S.dirty = true; }
        return;
      }
      if (act === 'mem-sort') {
        var sk = el.getAttribute('data-k'), so = S.mem.sort;
        if (so.k === sk) { if (so.dir > 0) so.dir = -1; else { so.k = ''; so.dir = 1; } } else { so.k = sk; so.dir = 1; }
        drawMembers(); return;
      }
      if (act === 'mem-link') { var lt = el.closest('tr'); if (lt) memLink(lt.getAttribute('data-id').slice(3)); return; }
      if (act === 'mem-edit') { S.mem.edit = true; drawMembers(); return; }
      if (act === 'mem-cancel') {
        if (S.mem.rows.some(function (m) { return m._e; })) { if (!window.confirm(t('mem_discard_q'))) return; S.mem.rows.forEach(function (m) { delete m._e; }); }
        S.mem.edit = false; drawMembers(); return;
      }
      if (act === 'mem-save') {
        var dirty = S.mem.rows.filter(function (m) { return m._e; });
        if (!dirty.length) { S.mem.edit = false; drawMembers(); return; }
        var jobs = [];
        for (var di = 0; di < dirty.length; di++) { var jb = memPrepare(dirty[di]); if (jb.err) { toast(jb.err, true); return; } jobs.push(jb); }
        track(t('saving'), Promise.all(jobs.map(function (jb2) { return memStore(jb2); }))).then(function () {
          var meSaved = false;
          jobs.forEach(function (jb2) { Object.keys(jb2.upd).forEach(function (k) { jb2.m[k] = jb2.upd[k]; }); delete jb2.m._e; if (S.session && jb2.m.id === S.session.user.id) meSaved = true; });
          S.mem.edit = false; drawMembers();
          if (meSaved) loadProfile().then(renderChrome);
        }).catch(fail);
        return;
      }
      if (act === 'mem-clear') { S.mem.f = { q: '', status: '', role: '', esquadra: '', rank: '' }; S.mem.sort = { k: '', dir: 1 }; drawMembers(); return; }
      if (act === 'save-member') {
        var mrow = el.closest('tr'), mm = memRowById(mrow.getAttribute('data-id'));
        if (!mm || !mm._e) return;
        var jb = memPrepare(mm);
        if (jb.err) { toast(jb.err, true); return; }
        track(t('saving'), memStore(jb)).then(function () {
          Object.keys(jb.upd).forEach(function (k) { mm[k] = jb.upd[k]; }); delete mm._e; drawMembers();
          if (S.session && mm.id === S.session.user.id) loadProfile().then(renderChrome);
        }).catch(fail);
        return;
      }
      if (act === 'del-squad') {
        if (!window.confirm(t('confirm_remove'))) return;
        track(t('deleting'), sb.from('squads').delete().eq('id', el.getAttribute('data-id')).then(q).then(function () { return loadPublic(); })).then(render).catch(fail);
        return;
      }
      if (act === 'backup') { backup(); return; }
      if (act === 'forgot') {
        var f = document.getElementById('f-login'), em = f.email.value.trim();
        if (!em) { msg(f, t('need_email'), true); return; }
        sb.auth.resetPasswordForEmail(em, { redirectTo: location.origin + location.pathname + '#contrasenya' }).then(function (r) { if (r && r.error) throw r.error; msg(f, t('forgot_sent')); }).catch(function (er) { msg(f, er.message, true); });
        return;
      }
    }
    // tabs
    var tab = e.target.closest('[role="tab"]');
    if (tab) { selectTab(tab, false); return; }
    // regulation refs
    var ref = e.target.closest('.ref');
    if (ref && !S.edit) {
      var d = document.getElementById(ref.getAttribute('data-ref'));
      var view = ref.closest('.view'), pid = view && view.getAttribute('data-view');
      var regTab = pid && document.getElementById(pid + '-tab-reg');
      if (!d) { if (regTab) selectTab(regTab, false); return; }
      var pan = d.closest('[role=tabpanel]');
      if (pan && pan.hidden) { var tb2 = document.querySelector('[aria-controls="' + pan.id + '"]'); if (tb2) selectTab(tb2, false); }
      d.open = true; d.classList.remove('flash'); void d.offsetWidth; d.classList.add('flash');
      window.scrollTo({ top: d.getBoundingClientRect().top + window.scrollY - 90, behavior: reduced() ? 'auto' : 'smooth' });
      return;
    }
    var tg = e.target.closest('.regs-toggle');
    if (tg) {
      var box = document.getElementById(tg.getAttribute('data-target'));
      var open = tg.getAttribute('aria-expanded') !== 'true';
      Array.prototype.forEach.call(box.querySelectorAll('details.reg'), function (x) { x.open = open; });
      tg.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
  });
  function reduced() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function selectTab(t2, focus) {
    var list = t2.closest('[role=tablist]'); if (!list) return;
    Array.prototype.forEach.call(list.querySelectorAll('[role=tab]'), function (x) {
      var on = x === t2;
      x.setAttribute('aria-selected', on ? 'true' : 'false'); x.tabIndex = on ? 0 : -1;
      var p = document.getElementById(x.getAttribute('aria-controls')); if (p) p.hidden = !on;
    });
    var view = t2.closest('.view'); if (view) S.tab[view.getAttribute('data-view')] = t2.getAttribute('data-tab');
    if (focus) t2.focus();
  }
  document.addEventListener('keydown', function (e) {
    var tab = e.target.closest && e.target.closest('[role="tab"]');
    if (tab) {
      var tabs = Array.prototype.slice.call(tab.closest('[role=tablist]').querySelectorAll('[role=tab]')), i = tabs.indexOf(tab), j = null;
      if (e.key === 'ArrowRight') j = (i + 1) % tabs.length; else if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') j = 0; else if (e.key === 'End') j = tabs.length - 1;
      if (j !== null) { e.preventDefault(); selectTab(tabs[j], true); }
    }
    if (e.target.isContentEditable && e.target.hasAttribute('data-single') && e.key === 'Enter') e.preventDefault();
    if (S.edit && (e.ctrlKey || e.metaKey) && e.key === 's' && S.draft) { e.preventDefault(); save(); }
  });
  main.addEventListener('input', function () { if (S.edit) S.dirty = true; });
  main.addEventListener('change', function (e) {
    var sel = e.target.closest && e.target.closest('.gal-move');
    if (!sel || sel.value === '' || !S.draft) return;
    syncDraft();
    var gs = S.draft.priv.groups, from = parseInt(sel.getAttribute('data-g'), 10), i = parseInt(sel.getAttribute('data-i'), 10), to = parseInt(sel.value, 10);
    gs[to].figs.push(gs[from].figs.splice(i, 1)[0]);
    S.dirty = true; keepScroll(render);
  });
  main.addEventListener('paste', function (e) {
    if (!e.target.closest || !e.target.closest('[contenteditable]')) return;
    e.preventDefault();
    var text = (e.clipboardData || window.clipboardData).getData('text/plain');
    document.execCommand('insertText', false, text);
  });
  document.getElementById('editbar').addEventListener('mousedown', function (e) {
    var b = e.target.closest('[data-cmd]'); if (!b) return;
    e.preventDefault(); richCmd(b.getAttribute('data-cmd'));
  });
  document.addEventListener('selectionchange', function () {
    var sel = window.getSelection(); if (!sel || !sel.rangeCount) return;
    var n = sel.anchorNode; if (!n) return;
    var elx = n.nodeType === 1 ? n : n.parentNode; if (!elx || !elx.closest) return;
    var box = elx.closest('.ed-desc'); if (!box) return;
    if (elx.closest('figure')) return;
    var child = elx; while (child && child.parentNode !== box) child = child.parentNode;
    if (!child) return;
    var idx = 0;
    for (var k = 0; k < box.children.length && box.children[k] !== child; k++) { var ch = box.children[k]; if (ch.tagName === 'FIGURE' || plain(ch.innerHTML)) idx++; }
    S.figAt = idx;
  });
  window.addEventListener('beforeunload', function (e) { if (isBusy() || (S.edit && S.dirty)) { e.preventDefault(); e.returnValue = ''; } });

  document.addEventListener('submit', function (e) {
    var f = e.target, fid = f.getAttribute('id');
    if (fid === 'f-login') {
      e.preventDefault();
      msg(f, '');
      sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.password.value }).then(function (r) {
        if (r.error) { msg(f, t('bad_login'), true); return; }
        closeLogin();
      }).catch(function () { msg(f, t('bad_login'), true); });
    } else if (fid === 'f-register') {
      e.preventDefault(); regSubmit(f);
    } else if (fid === 'f-profile') {
      e.preventDefault();
      var upd = {}; ['first_name', 'last_name', 'nom_guerre', 'esquadra'].forEach(function (k) { upd[k] = (f[k].value || '').trim(); });
      if (Object.keys(upd).some(function (k) { return !upd[k]; })) { msg(f, t('required'), true); return; }
      upd.rank = (f.rank.value || '').trim() || null; upd.birth_date = f.birth_date.value || null;
      if (!!f.jm.value !== !!f.jy.value) { msg(f, t('rg_joined_both'), true); return; }
      upd.joined_9e = f.jy.value ? f.jy.value + '-' + f.jm.value + '-01' : null;
      track(t('saving'), sb.from('profiles').update(upd).eq('id', S.session.user.id).then(q).then(loadProfile)).then(function () { renderChrome(); msg(f, t('saved')); })
        .catch(function (er) { msg(f, t('error') + ' ' + er.message, true); });
    } else if (fid === 'f-password') {
      e.preventDefault();
      if (f.password.value.length < 8) { msg(f, t('pw_short'), true); return; }
      if (f.password.value !== f.password2.value) { msg(f, t('pw_mismatch'), true); return; }
      track(t('saving'), sb.auth.updateUser({ password: f.password.value })).then(function (r) { if (r.error) throw r.error; f.reset(); msg(f, t('pw_changed')); })
        .catch(function (er) { msg(f, t('error') + ' ' + er.message, true); });
    } else if (fid === 'f-squad') {
      e.preventDefault();
      var name = f.name.value.trim(); if (!name) return;
      track(t('saving'), sb.from('squads').insert({ name: name }).then(q).then(function () { return loadPublic(); })).then(render).catch(fail);
    } else if (fid === 'f-import') {
      e.preventDefault(); importSeed(f);
    } else if (fid === 'f-newpage') {
      e.preventDefault();
      var id = f.pid.value.trim();
      if (!/^[a-z0-9][a-z0-9-]{0,59}$/.test(id)) { msg(f, t('id_bad'), true); return; }
      if (S.byId[id] || SPECIAL[id]) { msg(f, t('id_taken'), true); return; }
      var name2 = f.pname.value.trim(), h2 = {}; h2[S.lang] = f.h2.value.trim() || name2;
      var row = { id: id, parent_id: f.parent.value || null, sort: parseInt(f.sort.value, 10) || 0, name: name2, ib: name2, status: 'pending', image: '', card: '', related: [],
        content: { h2: h2, lead: {}, desc: {}, parts: {}, info: {}, std: {}, just: {}, gaps: {} } };
      row.content.desc[S.lang] = [''];
      var srcLang = S.lang, targets = LANGS.filter(function (k) { return k !== srcLang; });
      var nj = busy(t('translating'));
      sb.functions.invoke('translate', { body: { source: srcLang, targets: targets, texts: [h2[srcLang]] } }).then(function (r) {
        nj.set(t('creating_page'));
        var tr = r && r.data && r.data.translations;
        if (tr) targets.forEach(function (k) { if (tr[k] && tr[k][0]) h2[k] = tr[k][0]; });
      }).catch(function () {}).then(function () {
        return sb.from('pages').insert(row).then(q);
      }).then(function () {
        return sb.from('page_private').upsert({ page_id: id, content: { narr: {}, regs: [], evid: {}, groups: [], downloads: [] } }).then(q);
      }).then(function () { return loadPublic(); }).then(loadPrivate).then(function () {
        nj.end(true); S.edit = true; S.draft = null; location.hash = id;
      }).catch(function (er) { nj.end(false); msg(f, t('error') + ' ' + er.message, true); });
    }
  });
  document.addEventListener('input', function (e) {
    var f = e.target.form;
    if (!f || f.getAttribute('id') !== 'f-newpage') return;
    if (e.target.name === 'pname' && !f.pid.dataset.touched) f.pid.value = slug(e.target.value);
    if (e.target.name === 'pid') f.pid.dataset.touched = '1';
  });

  document.addEventListener('click', function (e) {
    var lp = document.getElementById('lang-pop');
    if (lp && !lp.hidden && !e.target.closest('#lang-pick')) lp.hidden = true;
  });
  // drag and drop of editable list rows
  var dnd = null;
  document.addEventListener('dragstart', function (e) {
    var h = e.target.closest && e.target.closest('.drag-h'); if (!h) return;
    dnd = { list: h.getAttribute('data-dnd'), i: parseInt(h.getAttribute('data-i'), 10) };
    e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', 'row'); } catch (er) { /* ignore */ }
    var row = h.closest('[data-row]'); if (row) row.classList.add('dragging');
  });
  document.addEventListener('dragover', function (e) {
    if (!dnd) return;
    var row = e.target.closest && e.target.closest('[data-row]');
    if (row && row.getAttribute('data-row') === dnd.list) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; }
  });
  document.addEventListener('drop', function (e) {
    if (!dnd) return;
    var row = e.target.closest && e.target.closest('[data-row]');
    if (row && row.getAttribute('data-row') === dnd.list) { e.preventDefault(); listAction('move', dnd.list, dnd.i, parseInt(row.getAttribute('data-ri'), 10)); }
    dnd = null;
  });
  document.addEventListener('dragend', function () { dnd = null; Array.prototype.forEach.call(document.querySelectorAll('.dragging'), function (r) { r.classList.remove('dragging'); }); });

  function setLang(lang) {
    if (LANGS.indexOf(lang) < 0 || lang === S.lang) return;
    syncDraft(); pruneFallbacks();
    S.lang = lang;
    try { localStorage.setItem('9e-lang', S.lang); } catch (er) { /* ignore */ }
    prefillLang();
    searchIndex = null;
    keepScroll(render);
  }

  /* ------------------------------------------------------------------ side menu */
  (function () {
    var mbtn = document.getElementById('menu-btn'), mpanel = document.getElementById('menu-panel');
    var backdrop = document.getElementById('side-backdrop'), closeBtn = document.getElementById('side-close');
    var pinned = false, timer = null, canHover = window.matchMedia && matchMedia('(hover: hover)').matches;
    function setMenu(open, pin) {
      clearTimeout(timer); pinned = open && !!pin;
      mpanel.classList.toggle('open', open); mpanel.setAttribute('aria-hidden', open ? 'false' : 'true');
      if ('inert' in mpanel) mpanel.inert = !open;
      mbtn.setAttribute('aria-expanded', open ? 'true' : 'false'); backdrop.hidden = !pinned;
    }
    setMenu(false);
    function laterClose() { clearTimeout(timer); timer = setTimeout(function () { if (!pinned) setMenu(false); }, 280); }
    if (canHover) {
      mbtn.addEventListener('mouseenter', function () { if (!pinned) setMenu(true, false); });
      mbtn.addEventListener('mouseleave', laterClose);
      mpanel.addEventListener('mouseenter', function () { clearTimeout(timer); });
      mpanel.addEventListener('mouseleave', laterClose);
    }
    mbtn.addEventListener('click', function (e) { e.stopPropagation(); if (pinned) setMenu(false); else setMenu(true, true); });
    closeBtn.addEventListener('click', function () { setMenu(false); mbtn.focus(); });
    backdrop.addEventListener('click', function () { setMenu(false); });
    mpanel.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && mpanel.classList.contains('open')) { setMenu(false); mbtn.focus(); } });
  })();

  /* ------------------------------------------------------------------ search: item pages only, any language, with suggestions */
  // extra words people may type for each item (several languages, including Spanish); admins can add more per page ("keywords")
  var SYN = {
    shako: ['shako', 'shakos', 'chako', 'chaco', 'chacó', 'xacó', 'tschako', 'czako', 'hat', 'headdress', 'headgear', 'barret', 'sombrero', 'cappello', 'chapeau', 'couvre-chef', 'kopfbedeckung', 'hut'],
    cordon: ['cordon', 'cordons', 'cord', 'cords', 'shako cords', 'cordó', 'cordón', 'cordone', 'cordoni', 'schnur', 'schnüre', 'raquettes', 'tresse'],
    plaque: ['plaque', 'plate', 'shako plate', 'badge', 'placa', 'escut', 'escudo', 'piastra', 'placca', 'schild', 'tschakoschild', 'emblem'],
    plumet: ['plumet', 'plume', 'plumes', 'feather', 'plomall', 'ploma', 'penacho', 'pluma', 'pennacchio', 'federbusch', 'feder'],
    cocarde: ['cocarde', 'cockade', 'escarapel·la', 'escarapela', 'escarapella', 'coccarda', 'kokarde', 'roundel'],
    pompon: ['pompon', 'pompom', 'pompoms', 'tuft', 'borla', 'nappina', 'houppe', 'puschel'],
    col: ['col', 'stock', 'neck stock', 'cravat', 'coll', 'corbata', 'cuello', 'colletto', 'cravatta', 'halsbinde', 'cravate'],
    veste: ['veste', 'waistcoat', 'vest', 'gilet', 'armilla', 'chaleco', 'panciotto', 'weste', 'jupa'],
    pantalon: ['pantalon', 'trousers', 'pants', 'breeches', 'pantaló', 'pantalons', 'pantalón', 'pantalones', 'pantaloni', 'calzoni', 'hose', 'culotte', 'calçons'],
    guetres: ['guêtres', 'guetres', 'gaiters', 'spatterdashes', 'leggings', 'polaines', 'polaina', 'polainas', 'ghette', 'gamaschen', 'gamasche'],
    habit: ['habit', 'habit-veste', 'coat', 'jacket', 'tunic', 'uniform coat', 'casaca', 'jaqueta', 'chaqueta', 'giacca', 'abito', 'rock', 'uniformrock', 'veste courte'],
    boutons: ['boutons', 'bouton', 'buttons', 'button', 'botons', 'botó', 'botones', 'botón', 'bottoni', 'bottone', 'knöpfe', 'knopf'],
    epaulettes: ['épaulettes', 'epaulettes', 'epaulets', 'shoulder', 'charreteres', 'xarreteres', 'charreteras', 'hombreras', 'spalline', 'epauletten'],
    giberne: ['giberne', 'cartridge box', 'cartridge pouch', 'pouch', 'cartutxera', 'cartuchera', 'canana', 'giberna', 'patronentasche'],
    briquet: ['briquet', 'sabre-briquet', 'sabre', 'sword', 'short sword', 'sabre curt', 'espasa', 'espada', 'sable', 'sciabola', 'säbel', 'saebel'],
    dragonne: ['dragonne', 'sword knot', 'dragona', 'troddel', 'portepee', 'fiocco'],
    buffleterie: ['buffleterie', 'belts', 'belting', 'crossbelt', 'crossbelts', 'leather equipment', 'buff equipment', 'corretjam', 'corretges', 'correaje', 'correas', 'bandolera', 'cuoiame', 'lederzeug', 'baudrier', 'porte-giberne']
  };
  var searchIndex = null, sItems = [], sSel = -1;
  function norm(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[·'’]/g, '').trim(); }
  var ARTICLES = /^(el|la|els|les|l|the|il|lo|gli|le|i|der|die|das|den|un|une|una|a|an)\s+/;
  function buildIndex() {
    return S.order.map(function (id) {
      var p = S.byId[id], c = p.content || {}, terms = {};
      function add(x) { x = norm(plain(x || '')); if (x.length > 1) { terms[x] = 1; terms[x.replace(ARTICLES, '')] = 1; } }
      add(p.name); add(p.ib); add(id.replace(/-/g, ' '));
      LANGS.forEach(function (k) { if (c.h2 && c.h2[k]) add(c.h2[k]); if (TERMS[k][id]) TERMS[k][id].forEach(add); });
      (SYN[id] || []).forEach(add);
      (c.keywords || []).forEach(add);
      return { id: id, terms: Object.keys(terms) };
    });
  }
  function lev(a, b) {
    if (a === b) return 0;
    var m = a.length, n = b.length, prev = [], cur, i, j;
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur = [i];
      for (j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[n];
  }
  // 100 exact · 90 starts with · 80 a word starts with · 70 contains · up to 60 similar spelling
  function scoreTerm(qv, term) {
    if (term === qv) return 100;
    if (term.indexOf(qv) === 0) return 90;
    var words = term.split(/[\s-]+/);
    if (words.some(function (w) { return w.indexOf(qv) === 0; })) return 80;
    if (qv.length > 2 && term.indexOf(qv) > -1) return 70;
    var best = 0;
    words.concat([term]).forEach(function (w) {
      var cut = w.slice(0, qv.length + 1);
      var sim = Math.max(1 - lev(qv, w) / Math.max(qv.length, w.length, 1), 1 - lev(qv, cut) / Math.max(qv.length, cut.length, 1));
      if (sim > best) best = sim;
    });
    return Math.round(best * 60);
  }
  function searchPieces(qv) {
    if (!searchIndex) searchIndex = buildIndex();
    return searchIndex.map(function (e) {
      var best = 0, via = '';
      e.terms.forEach(function (term) { var s = scoreTerm(qv, term); if (s > best) { best = s; via = term; } });
      return { id: e.id, score: best, via: via };
    }).sort(function (a, b) { return b.score - a.score || S.order.indexOf(a.id) - S.order.indexOf(b.id); });
  }
  var qIn = document.getElementById('q'), sBox = document.getElementById('s-results');
  function sClose() { sBox.hidden = true; qIn.setAttribute('aria-expanded', 'false'); sSel = -1; }
  function sRun() {
    var qv = norm(qIn.value);
    if (qv.length < 2 || !S.ready) { sClose(); return; }
    var all = searchPieces(qv);
    var hits = all.filter(function (r) { return r.score >= 65; }).slice(0, 8);
    var suggest = !hits.length;
    if (suggest) hits = all.filter(function (r) { return r.score >= 25; }).slice(0, 6);
    sBox.innerHTML = ''; sItems = []; sSel = -1;
    var head = document.createElement('div'); head.className = 's-group';
    head.textContent = suggest ? (hits.length ? t('did_you_mean') : t('none')) : t('pieces_found');
    sBox.appendChild(head);
    hits.forEach(function (r, i) {
      var p = S.byId[r.id], c = p.content || {};
      var title = plain(L(c.h2)) || p.name;
      var a = document.createElement('a'); a.className = 's-item s-piece'; a.href = '#' + r.id; a.id = 's-opt-' + i;
      a.setAttribute('role', 'option'); a.setAttribute('aria-selected', 'false');
      var par = parentOf(r.id);
      var via = r.via && norm(title).indexOf(r.via) < 0 && norm(p.name).indexOf(r.via) < 0 ? '<span class="s-via">“' + esc(r.via) + '” →</span> ' : '';
      a.innerHTML = '<span class="s-snip">' + via + '<strong>' + esc(title) + '</strong>' + (p.name && norm(p.name) !== norm(title) ? ' <span class="s-fr" lang="fr">' + esc(p.name) + '</span>' : '') +
        (par ? '<span class="s-par">' + esc(plain(L(S.byId[par].content.h2)) || S.byId[par].name) + '</span>' : '') + '</span>';
      a.addEventListener('mousedown', function (ev) { ev.preventDefault(); sGo(r.id); });
      sBox.appendChild(a); sItems.push({ a: a, id: r.id });
    });
    if (!hits.length) {
      // nothing similar: offer the full list of items
      S.order.forEach(function (id, i) {
        var a = document.createElement('a'); a.className = 's-item s-piece'; a.href = '#' + id; a.id = 's-opt-' + i;
        a.setAttribute('role', 'option'); a.setAttribute('aria-selected', 'false');
        a.innerHTML = '<span class="s-snip"><strong>' + esc(plain(L(S.byId[id].content.h2)) || S.byId[id].name) + '</strong></span>';
        a.addEventListener('mousedown', function (ev) { ev.preventDefault(); sGo(id); });
        sBox.appendChild(a); sItems.push({ a: a, id: id });
      });
      head.textContent = t('none') + ' · ' + t('all_pieces');
    }
    sBox.hidden = false; qIn.setAttribute('aria-expanded', 'true');
  }
  function sGo(id) {
    sClose(); qIn.value = ''; qIn.blur();
    if (routeId() !== id) location.hash = id;
  }
  qIn.addEventListener('input', sRun);
  qIn.addEventListener('focus', function () { if (qIn.value.trim().length > 1) sRun(); });
  qIn.addEventListener('blur', function () { setTimeout(sClose, 120); });
  qIn.addEventListener('keydown', function (ev) {
    function mark(i) { sItems.forEach(function (it, j) { it.a.setAttribute('aria-selected', j === i ? 'true' : 'false'); }); sSel = i; if (sItems[i]) { sItems[i].a.scrollIntoView({ block: 'nearest' }); qIn.setAttribute('aria-activedescendant', sItems[i].a.id); } }
    if (ev.key === 'ArrowDown') { ev.preventDefault(); if (sItems.length) mark(Math.min(sItems.length - 1, sSel + 1)); }
    else if (ev.key === 'ArrowUp') { ev.preventDefault(); if (sItems.length) mark(Math.max(0, sSel - 1)); }
    else if (ev.key === 'Enter') { if (sItems.length) { ev.preventDefault(); sGo(sItems[Math.max(0, sSel)].id); } }
    else if (ev.key === 'Escape') sClose();
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === '/' && document.activeElement !== qIn && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !document.activeElement.isContentEditable) { ev.preventDefault(); qIn.focus(); }
  });

  /* ------------------------------------------------------------------ start */
  // language: the visitor's saved choice, else the browser's preferred language if supported, else English
  (function () {
    try { var sl = localStorage.getItem('9e-lang'); if (LANGS.indexOf(sl) > -1) { S.lang = sl; return; } } catch (er) { /* ignore */ }
    var prefs = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || ''];
    for (var i = 0; i < prefs.length; i++) { var c = String(prefs[i] || '').toLowerCase().split('-')[0]; if (LANGS.indexOf(c) > -1) { S.lang = c; return; } }
  })();
  window.addEventListener('hashchange', route);

  /* ------------------------------------------------------------------ comments, mentions and notifications */
  S.dir = null; S.notifs = []; S.cmts = {}; S.cmtFocus = null;
  function dirName(m) { return m.nom_guerre || ((m.first_name || '') + ' ' + (m.last_name || '')).trim() || '?'; }
  function loadDir() {
    if (S.dir || !isMember()) return Promise.resolve(S.dir || []);
    return sb.rpc('member_directory').then(function (r) { S.dir = q(r) || []; return S.dir; });
  }
  // names a member can be mentioned by: nom de guerre, full name, first name (longest first)
  function mentionKeys() {
    var out = [];
    (S.dir || []).forEach(function (m) {
      [m.nom_guerre, ((m.first_name || '') + ' ' + (m.last_name || '')).trim(), m.first_name].forEach(function (k) {
        if (k && k.trim()) out.push({ k: k.trim(), id: m.id });
      });
    });
    return out.sort(function (a, b) { return b.k.length - a.k.length; });
  }
  function rxq(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function findMentions(text) {
    var ids = [];
    mentionKeys().forEach(function (x) {
      if (new RegExp('@' + rxq(x.k) + '(?![\\p{L}\\p{N}_])', 'iu').test(text) && ids.indexOf(x.id) < 0) ids.push(x.id);
    });
    return ids;
  }
  function cmBody(c) {
    var h = esc(c.body);
    var keys = mentionKeys().filter(function (x) { return (c.mentions || []).indexOf(x.id) > -1; });
    if (keys.length) {
      var rx = new RegExp('@(' + keys.map(function (x) { return rxq(esc(x.k)); }).join('|') + ')(?![\\p{L}\\p{N}_])', 'giu');
      h = h.replace(rx, function (m) { return '<span class="cm-at">' + m + '</span>'; });
    }
    h = h.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
    return h.replace(/\n/g, '<br>');
  }
  function cmForm(parent) {
    return '<form class="cm-form" data-parent="' + (parent || '') + '"><div class="cm-ta"><textarea rows="' + (parent ? 2 : 3) + '" required maxlength="5000" placeholder="' + esc(t(parent ? 'cm_reply_ph' : 'cm_ph')) + '"></textarea></div>' +
      '<div class="cm-actions">' + (parent ? '<button type="button" class="btn-ghost" data-act="cm-cancel">' + esc(t('cm_cancel')) + '</button>' : '') +
      '<button type="submit" class="btn">' + esc(t('cm_post')) + '</button></div></form>';
  }
  function cmOne(c, kids) {
    var me = S.session && c.author === S.session.user.id;
    return '<article class="cm' + (c.parent_id ? ' cm-r' : '') + '" id="c-' + c.id + '">' +
      '<header><b>' + esc(c.author_name || '?') + '</b> <time datetime="' + esc(c.created_at) + '">' + esc(fmtDate(c.created_at, true)) + '</time></header>' +
      '<div class="cm-body">' + cmBody(c) + '</div>' +
      '<footer>' + (c.parent_id ? '' : '<button type="button" class="link" data-act="cm-reply" data-id="' + c.id + '">' + esc(t('cm_reply')) + '</button>') +
      (me || isAdmin() ? '<button type="button" class="link" data-act="cm-del" data-id="' + c.id + '">' + esc(t('cm_delete')) + '</button>' : '') + '</footer>' +
      (kids ? '<div class="cm-replies">' + kids.map(function (k) { return cmOne(k); }).join('') + '<div class="cm-slot" data-slot="' + c.id + '"></div></div>' : '') +
      '</article>';
  }
  function drawCmts(pid) {
    var box = document.getElementById('cmts');
    if (!box || box.getAttribute('data-pid') !== pid) return;
    var all = S.cmts[pid] || [], top = all.filter(function (c) { return !c.parent_id; });
    box.innerHTML = '<h3>' + esc(t('cm_title')) + (all.length ? ' <span class="count">' + all.length + '</span>' : '') + '</h3>' +
      (top.length ? top.map(function (c) { return cmOne(c, all.filter(function (k) { return k.parent_id === c.id; })); }).join('') : '<p class="muted">' + esc(t('cm_none')) + '</p>') +
      cmForm('');
    if (S.cmtFocus) {
      var el = document.getElementById('c-' + S.cmtFocus); S.cmtFocus = null;
      if (el) { el.classList.add('cm-hit'); el.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' }); }
    }
  }
  function cmMount(id) {
    if (!S.byId[id] || S.edit) return;
    var sec = document.createElement('section');
    sec.className = 'cmts'; sec.id = 'cmts'; sec.setAttribute('data-pid', id);
    var host = main.querySelector('.wiki-body') || main.querySelector('.view') || main;
    host.appendChild(sec);
    if (!isMember()) { sec.innerHTML = '<h3>' + esc(t('cm_title')) + '</h3><p class="muted">' + esc(t('cm_locked')) + '</p>'; return; }
    if (S.cmts[id]) drawCmts(id);
    Promise.all([loadDir(), sb.from('comments').select('*').eq('page_id', id).order('created_at').then(q)]).then(function (r) {
      S.cmts[id] = r[1] || []; drawCmts(id);
    }).catch(fail);
  }
  function cmPost(form) {
    var ta = form.querySelector('textarea'), body = ta.value.trim(), pid = document.getElementById('cmts').getAttribute('data-pid');
    if (!body) return;
    var row = { page_id: pid, body: body, mentions: findMentions(body) };
    if (form.getAttribute('data-parent')) row.parent_id = +form.getAttribute('data-parent');
    form.querySelector('[type=submit]').disabled = true;
    track(t('saving'), sb.from('comments').insert(row).select().single().then(q)).then(function (c) {
      (S.cmts[pid] = S.cmts[pid] || []).push(c); S.cmtFocus = c.id; drawCmts(pid);
    }).catch(function (e) { form.querySelector('[type=submit]').disabled = false; fail(e); });
  }
  /* @-autocomplete */
  var MP = { el: null, ta: null, at: -1, items: [], sel: 0 };
  function mpClose() { if (MP.el) MP.el.hidden = true; MP.ta = null; }
  function mpUpdate(ta) {
    var v = ta.value, pos = ta.selectionStart, before = v.slice(0, pos);
    var m = /(^|[^\p{L}\p{N}_])@([\p{L}\p{N}_' .-]{0,24})$/u.exec(before);
    if (!m || !S.dir) return mpClose();
    var qv = norm(m[2]);
    if (/\s\s|\s$/.test(m[2]) && !S.dir.some(function (d) { return norm(dirName(d)).indexOf(qv) === 0; })) return mpClose();
    MP.items = S.dir.filter(function (d) {
      return !qv || [d.nom_guerre, d.first_name, d.last_name, ((d.first_name || '') + ' ' + (d.last_name || ''))].some(function (k) { return k && norm(k).indexOf(qv) === 0; });
    }).slice(0, 8);
    if (!MP.items.length) return mpClose();
    MP.ta = ta; MP.at = pos - m[2].length - 1; MP.sel = 0;
    if (!MP.el) { MP.el = document.createElement('div'); MP.el.className = 'mention-pop'; MP.el.setAttribute('role', 'listbox'); }
    ta.parentNode.appendChild(MP.el);
    mpDraw();
  }
  function mpDraw() {
    MP.el.hidden = false;
    MP.el.innerHTML = MP.items.map(function (d, i) {
      var full = ((d.first_name || '') + ' ' + (d.last_name || '')).trim();
      return '<button type="button" role="option" data-mi="' + i + '" aria-selected="' + (i === MP.sel) + '"><b>' + esc(dirName(d)) + '</b>' +
        (d.nom_guerre && full ? '<span>' + esc(full) + '</span>' : '') + '</button>';
    }).join('');
  }
  function mpPick(i) {
    var d = MP.items[i], ta = MP.ta; if (!d || !ta) return;
    var ins = '@' + dirName(d) + ' ';
    ta.value = ta.value.slice(0, MP.at) + ins + ta.value.slice(ta.selectionStart);
    var p = MP.at + ins.length; ta.focus(); ta.setSelectionRange(p, p); mpClose();
  }
  document.addEventListener('input', function (e) { if (e.target.matches && e.target.matches('.cm-form textarea')) mpUpdate(e.target); });
  document.addEventListener('keydown', function (e) {
    if (!MP.ta || e.target !== MP.ta || MP.el.hidden) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); MP.sel = (MP.sel + (e.key === 'ArrowDown' ? 1 : -1) + MP.items.length) % MP.items.length; mpDraw(); }
    else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); mpPick(MP.sel); }
    else if (e.key === 'Escape') { e.preventDefault(); mpClose(); }
  }, true);
  document.addEventListener('mousedown', function (e) {
    var b = e.target.closest && e.target.closest('.mention-pop [data-mi]');
    if (b) { e.preventDefault(); mpPick(+b.getAttribute('data-mi')); }
    else if (MP.ta && !(e.target.closest && e.target.closest('.mention-pop'))) mpClose();
  });
  document.addEventListener('submit', function (e) { if (e.target.matches('.cm-form')) { e.preventDefault(); cmPost(e.target); } });
  /* notifications */
  function loadNotifs() {
    if (!S.session || !isMember()) { S.notifs = []; drawBell(); return Promise.resolve(); }
    return sb.from('notifications').select('*').order('created_at', { ascending: false }).limit(30).then(function (r) { S.notifs = q(r) || []; drawBell(); }).catch(function (e) { console.error(e); });
  }
  function drawBell() {
    var w = document.getElementById('bell-wrap'); if (!w) return;
    if (!S.session || !isMember()) { w.innerHTML = ''; return; }
    var n = S.notifs.filter(function (x) { return !x.read_at; }).length, open = !!S.bellOpen;
    w.innerHTML = '<button type="button" class="btn-ghost bell" data-act="bell" aria-expanded="' + open + '" aria-label="' + esc(t('notif_title') + (n ? ' (' + n + ')' : '')) + '" title="' + esc(t('notif_title')) + '">' +
      '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22Zm7-6V11a7 7 0 0 0-5.5-6.84V3.5a1.5 1.5 0 0 0-3 0v.66A7 7 0 0 0 5 11v5l-2 2v1h18v-1l-2-2Z"/></svg>' +
      (n ? '<span class="badge">' + (n > 9 ? '9+' : n) + '</span>' : '') + '</button>' +
      (open ? '<div class="bell-pop"><div class="bell-h"><b>' + esc(t('notif_title')) + '</b>' + (n ? '<button type="button" class="link" data-act="notif-all">' + esc(t('notif_all_read')) + '</button>' : '') + '</div>' +
        (S.notifs.length ? S.notifs.map(function (x) {
          var pg = S.byId[x.page_id];
          return '<button type="button" class="notif' + (x.read_at ? '' : ' unread') + '" data-act="notif-go" data-id="' + x.id + '"><span><b>' + esc(x.actor_name || '?') + '</b> ' + esc(t(x.kind === 'reply' ? 'cm_replied' : x.kind === 'edit' ? 'notif_edited' : x.kind === 'signup' ? 'notif_signup' : 'cm_mentioned')) + (x.kind === 'signup' ? '' : ' <b lang="fr">' + esc(pg ? pg.name : x.page_id) + '</b>') + '</span><time>' + esc(fmtDate(x.created_at, true)) + '</time></button>';
        }).join('') : '<p class="muted">' + esc(t('notif_none')) + '</p>') + '</div>' : '');
  }
  function markRead(ids) {
    var now = new Date().toISOString();
    S.notifs.forEach(function (x) { if (ids.indexOf(x.id) > -1 && !x.read_at) x.read_at = now; });
    drawBell();
    return sb.from('notifications').update({ read_at: now }).in('id', ids).is('read_at', null).then(q).catch(function (e) { console.error(e); });
  }
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]'), act = el && el.getAttribute('data-act');
    if (S.bellOpen && !e.target.closest('#bell-wrap')) { S.bellOpen = false; drawBell(); }
    if (!act) return;
    if (act === 'bell') { S.bellOpen = !S.bellOpen; drawBell(); if (S.bellOpen) loadNotifs(); }
    else if (act === 'notif-all') { markRead(S.notifs.map(function (x) { return x.id; })); }
    else if (act === 'notif-go') {
      var x = S.notifs.filter(function (n) { return n.id === +el.getAttribute('data-id'); })[0]; if (!x) return;
      S.bellOpen = false; markRead([x.id]); if (x.kind === 'signup') { location.hash = 'gestio'; return; } S.cmtFocus = x.comment_id; delete S.cmts[x.page_id];
      if (routeId() === x.page_id) render(); else location.hash = x.page_id;
    } else if (act === 'cm-reply') {
      var slot = document.querySelector('[data-slot="' + el.getAttribute('data-id') + '"]');
      if (!slot) { var art = document.getElementById('c-' + el.getAttribute('data-id')); art.insertAdjacentHTML('beforeend', '<div class="cm-replies"><div class="cm-slot" data-slot="' + el.getAttribute('data-id') + '"></div></div>'); slot = art.querySelector('.cm-slot'); }
      if (!slot.firstChild) slot.innerHTML = cmForm(el.getAttribute('data-id'));
      slot.querySelector('textarea').focus();
    } else if (act === 'cm-cancel') { el.closest('.cm-slot').innerHTML = ''; }
    else if (act === 'cm-del') {
      if (!window.confirm(t('cm_del_q'))) return;
      var cid = +el.getAttribute('data-id'), pid = document.getElementById('cmts').getAttribute('data-pid');
      track(t('deleting'), sb.from('comments').delete().eq('id', cid).then(q)).then(function () {
        S.cmts[pid] = (S.cmts[pid] || []).filter(function (c) { return c.id !== cid && c.parent_id !== cid; }); drawCmts(pid);
      }).catch(fail);
    }
  });
  setInterval(function () { if (document.visibilityState === 'visible') loadNotifs(); }, 60000);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') loadNotifs(); });

  function afterAuth() {
    return loadProfile().then(loadPrivate).then(function () {
      searchIndex = null;
      if (!isAdmin()) { S.edit = false; S.draft = null; }
      S.dir = null; S.cmts = {}; S.sq = null;
      render(); loadNotifs();
    }).catch(fail);
  }
  function start() {
    main.innerHTML = '<p class="muted loading">' + esc(t('loading')) + '</p>';
    if (!sb) { main.innerHTML = '<p class="muted">' + esc(t('load_err')) + ' (config.js)</p>'; return; }
    // show the public site as soon as pages and profile are in; members-only data follows in the background
    sb.auth.getSession().then(function (r) {
      S.session = r.data && r.data.session || null;
      return Promise.all([loadPublic(), loadProfile()]);
    }).then(function () {
      S.ready = true; route(); loadNotifs();
      if (!isMember()) return;
      return loadPrivate().then(function () {
        var id = routeId();
        searchIndex = null;
        // redraw only views that show members-only data (never the simulator, which would restart the game)
        if (S.byId[id] || id === 'regulacions' || isDepotRoute(id)) keepScroll(render);
      });
    }).catch(function (e) { console.error(e); if (!S.ready) main.innerHTML = '<p class="muted">' + esc(t('load_err')) + '</p>'; else fail(e); });

    sb.auth.onAuthStateChange(function (event, session) {
      // run outside the auth callback (supabase-js recommends not awaiting inside it)
      setTimeout(function () {
        var had = S.session && S.session.user.id, now = session && session.user.id;
        S.session = session || null;
        if (event === 'PASSWORD_RECOVERY') { location.hash = 'contrasenya'; }
        if (!S.ready) return;
        if (had !== now || event === 'USER_UPDATED') afterAuth();
      }, 0);
    });
  }
  /* ------------------------------------------------------------------ my squad (every approved member) */
  // a list per squad: people with a web account are added automatically, others are entered by hand
  var SQ_BASE = ['first_name', 'last_name', 'nom_guerre', 'rank', 'birth_date', 'joined_9e', 'email'];
// Campanyes del 9e Légère (font: «Història i Disseny de Campanya»). Nivell 1 en preparació; la resta, pendents.
  const CAMPAIGNS = [
    { n: 1, title: {ca: "Forjant la República (1792-1797)", en: "Forging the Republic (1792–1797)"}, levels: [
        { n: 1, name: {ca: "El Bateig de Foc (Philippeville)", en: "The Baptism of Fire (Philippeville)"}, desc: {ca: "Pilot de 20 homes contra una patrulla de 15 jägers en un bosc travessat per un rierol: flanqueig silenciós i sorpresa per l'esquena.", en: "A 20-man platoon against a 15-strong Jäger patrol in a forest crossed by a stream: a silent flanking movement and a surprise attack from behind."} },
        { n: 2, name: {ca: "La Línia de Neerwinden", en: "The Neerwinden Line"} },
        { n: 3, name: {ca: "Esgotar el Perseguidor", en: "Wearing Down the Pursuer"} },
        { n: 4, name: {ca: "Avançada cap a Hondschoote", en: "Advance on Hondschoote"} },
        { n: 5, name: {ca: "La Càrrega a Hondschoote", en: "The Charge at Hondschoote"} },
        { n: 6, name: {ca: "Boscos de Wattignies", en: "The Woods of Wattignies"} },
        { n: 7, name: {ca: "Trencament del Setge", en: "Breaking the Siege"} },
        { n: 8, name: {ca: "L'Amalgama de Fleurus", en: "The Amalgam of Fleurus"} },
        { n: 9, name: {ca: "La Defensa Implacable", en: "The Relentless Defence"} },
        { n: 10, name: {ca: "Les Altures de Partenheim", en: "The Heights of Partenheim"} },
        { n: 11, name: {ca: "Foc a Gaualgesheim", en: "Fire at Gaualgesheim"} },
        { n: 12, name: {ca: "Consolidació a Kempten", en: "Consolidation at Kempten"} }
    ] },
    { n: 2, title: {ca: "La Forja de L'Incomparable (1798-1800)", en: "The Forge of L'Incomparable (1798–1800)"}, levels: [
        { n: 13, name: {ca: "L'Espessor de la Vendée", en: "The Thickness of the Vendée"} },
        { n: 14, name: {ca: "La Preparació a Dijon", en: "Preparation at Dijon"} },
        { n: 15, name: {ca: "L'Infern de Gel (Valais)", en: "The Winter Hell (Valais)"} },
        { n: 16, name: {ca: "Les Ribes de la Chiusella", en: "The Banks of the Chiusella"} },
        { n: 17, name: {ca: "La cursa cap a Piacenza", en: "The Race to Piacenza"} },
        { n: 18, name: {ca: "Captura d'Honor", en: "Captured with Honour"} },
        { n: 19, name: {ca: "El Col·lapse del Matí (Marengo)", en: "The Collapse of the Morning (Marengo)"} },
        { n: 20, name: {ca: "L'Ancora de Desaix", en: "Desaix's Anchor"} },
        { n: 21, name: {ca: "La Mort del Comandant", en: "The Death of the Commander"} },
        { n: 22, name: {ca: "La Càrrega Incomparable", en: "The Incomparable Charge"} },
        { n: 23, name: {ca: "La Fama Sancionada", en: "The Fame Sanctioned"} }
    ] },
    { n: 3, title: {ca: "El Sol d'Austerlitz i les Ombres del Danubi (1803-1805)", en: "The Sun of Austerlitz and the Shadows of the Danube (1803–1805)"}, levels: [
        { n: 24, name: {ca: "Exercicis a Boulogne", en: "Drills at Boulogne"} },
        { n: 25, name: {ca: "La Marxa d'Àguiles", en: "The March of the Eagles"} },
        { n: 26, name: {ca: "La Solitud de Haslach", en: "Solitude at Haslach"} },
        { n: 27, name: {ca: "El Laberint de Jungingen", en: "The Labyrinth of Jungingen"} },
        { n: 28, name: {ca: "Caça i Captura a Ulm", en: "Hunt and Capture at Ulm"} },
        { n: 29, name: {ca: "L'Eixam del Danubi", en: "The Swarm on the Danube"} },
        { n: 30, name: {ca: "Ombres de Dürenstein", en: "Shadows of Dürenstein"} },
        { n: 31, name: {ca: "Acer fred a la Nit", en: "A Cold Night"} },
        { n: 32, name: {ca: "Ocupació a Viena", en: "Occupation of Vienna"} },
        { n: 33, name: {ca: "Recompte i Reforma", en: "Accounting and Reform"} }
    ] },
    { n: 4, title: {ca: "Triomf, Tragèdia i Redempció (1806-1807)", en: "Triumph, Tragedy and Redemption (1806–1807)"}, levels: [
        { n: 34, name: {ca: "Avançant a Turíngia (Jena)", en: "Advance into Thuringia (Jena)"} },
        { n: 35, name: {ca: "L'Obsolescència (Jena)", en: "Obsolescence (Jena)"} },
        { n: 36, name: {ca: "La Rereguarda Esgotada", en: "The Exhausted Rearguard"} },
        { n: 37, name: {ca: "Fam al Fang i la Neu", en: "Hunger in the Frost and Snow"} },
        { n: 38, name: {ca: "Pànic a Mohrungen", en: "Panic at Mohrungen"} },
        { n: 39, name: {ca: "L'Eclipsi de l'Àguila", en: "The Eclipse of the Eagle"} },
        { n: 40, name: {ca: "Eylau: Esgotament Blanc", en: "Eylau: White Exhaustion"} },
        { n: 41, name: {ca: "L'Error de Bennigsen", en: "Bennigsen's Error"} },
        { n: 42, name: {ca: "El Càstig dels Canons", en: "The Punishment of the Guns"} },
        { n: 43, name: {ca: "Purificats pel Foc", en: "Purified by Fire"} },
        { n: 44, name: {ca: "Tilsit i Nou Equipament", en: "Tilsit and New Equipment"} }
    ] },
    { n: 5, title: {ca: "Sang a Espanya i Foc a Àustria (1808-1811)", en: "Blood in Spain and Fire in Austria (1808–1811)"}, levels: [
        { n: 45, name: {ca: "Els Engorjats (Pirineus)", en: "The Gorges (Pyrenees)"} },
        { n: 46, name: {ca: "La Marxa Furtiva (Talavera)", en: "The Stealthy March (Talavera)"} },
        { n: 47, name: {ca: "L'Assalt a l'Alt de Medellín", en: "The Assault on the Medellín Heights"} },
        { n: 48, name: {ca: "El Preu de la Foscor", en: "The Price of the Darkness"} },
        { n: 49, name: {ca: "Suportant el Càstig", en: "Enduring the Punishment"} },
        { n: 50, name: {ca: "Les Trinxeres de Badajoz", en: "The Trenches of Badajoz"} },
        { n: 51, name: {ca: "Cobrint el Glacis", en: "Covering the Glacis"} },
        { n: 52, name: {ca: "El Cap de Pont d'Essling", en: "The Bridgehead at Essling"} },
        { n: 53, name: {ca: "L'Escorxador (Aspern-Essling)", en: "The Slaughterhouse (Aspern-Essling)"} },
        { n: 54, name: {ca: "La Ruta a l'Illa de Lobau", en: "The Route to the Isle of Lobau"} },
        { n: 55, name: {ca: "Tempesta a Lobau", en: "Storm on Lobau"} },
        { n: 56, name: {ca: "Silenciant els Grenz", en: "Silencing the Grenadiers"} },
        { n: 57, name: {ca: "L'Infern Lineal de l'Artilleria", en: "The Linear Hell of the Artillery"} },
        { n: 58, name: {ca: "La Cacera i les Amputacions", en: "The Hunt and the Amputations"} }
    ] },
    { n: 6, title: {ca: "El Desastre i el Renaixement (1812-1813)", en: "Disaster and Renaissance (1812–1813)"}, levels: [
        { n: 59, name: {ca: "La Pols del Niemen", en: "The Dust of the Niemen"} },
        { n: 60, name: {ca: "Smolensk En Flames", en: "Smolensk in Flames"} },
        { n: 61, name: {ca: "L'Ombra de Borodino", en: "The Shadow of Borodino"} },
        { n: 62, name: {ca: "La Fletxa Trencada", en: "The Broken Arrow"} },
        { n: 63, name: {ca: "L'Arrelament (Borodino)", en: "Rooting In (Borodino)"} },
        { n: 64, name: {ca: "L'Infern de Cristall", en: "The Crystal Hell"} },
        { n: 65, name: {ca: "Berezina Gelada", en: "The Frozen Berezina"} },
        { n: 66, name: {ca: "La Generació \"Marie Louise\"", en: "The \"Marie Louise\" Generation"} },
        { n: 67, name: {ca: "Desesperació a Lützen", en: "Despair at Lützen"} },
        { n: 68, name: {ca: "Ganivetada a Bautzen", en: "Stabbed at Bautzen"} },
        { n: 69, name: {ca: "Tancats a Dresden", en: "Trapped in Dresden"} },
        { n: 70, name: {ca: "La Doctrina dels Dos Rangs", en: "The Doctrine of Two Ranks"} },
        { n: 71, name: {ca: "La Gran Derrota (Leipzig)", en: "The Great Defeat (Leipzig)"} }
    ] },
    { n: 7, title: {ca: "La Defensa de França i la Descomposició (1814)", en: "The Defence of France and Its Collapse (1814)"}, levels: [
        { n: 72, name: {ca: "La Guerrilla Imperial", en: "The Imperial Guerrilla"} },
        { n: 73, name: {ca: "El Foc Cremant (Vauchamps)", en: "The Burning Fire (Vauchamps)"} },
        { n: 74, name: {ca: "La Costa Carnissera (Craonne)", en: "The Butchers' Coast (Craonne)"} },
        { n: 75, name: {ca: "Les Roques del Sud (Orthez)", en: "The Southern Rocks (Orthez)"} },
        { n: 76, name: {ca: "Retrocés Destructiu", en: "Destructive Retreat"} },
        { n: 77, name: {ca: "El Mur Ensangonat (Tolosa)", en: "The Bloodied Wall (Toulouse)"} },
        { n: 78, name: {ca: "L'Amagatall i la Vergonya", en: "The Hiding Place and the Shame"} }
    ] },
    { n: 8, title: {ca: "El Vol de l'Àliga i l'Ocàs (1815)", en: "The Flight and Fall of the Eagle (1815)"}, levels: [
        { n: 79, name: {ca: "L'Àliga a la Llum", en: "The Eagle in the Light"} },
        { n: 80, name: {ca: "Oportunitat Furtiva", en: "A Furtive Opportunity"} },
        { n: 81, name: {ca: "L'Infern Absolut (Ligny)", en: "Absolute Hell (Ligny)"} },
        { n: 82, name: {ca: "L'Espasa Partida de Blücher", en: "Blücher's Broken Sword"} },
        { n: 83, name: {ca: "La Ceguesa als Boscos", en: "Blindness in the Woods"} },
        { n: 84, name: {ca: "Tancat entre les Aigües (Wavre)", en: "Trapped Between the Waters (Wavre)"} },
        { n: 85, name: {ca: "L'Ordre de Llicenciament", en: "The Order of Discharge"} }
    ] }
  ];
    var SQ_ROUTES = { esquadra: 'members', 'esquadra-assistencia': 'attend', 'esquadra-esdeveniments': 'events' };
  var SQ_SECS = ['equipement', 'petit-equipement', 'entretien'];
  var KIT_VALS = ['ok', 'missing', 'wrong'];
  // squads that work as one: their members see all of them together by default
  var SQ_TOGETHER = [['5e Escouade - Catalonia', '7e Escouade - Catalonia 2']];
  function sqState() {
    if (!S.sq) {
      S.sq = { view: 'list', aview: 'grid', sec: '', loaded: '', rows: [], events: [], set: {} };
      var saved = [];
      try { saved = JSON.parse(localStorage.getItem('sq-squads2-' + (S.session ? S.session.user.id : '')) || '[]'); } catch (x) { saved = []; }
      saved = (Array.isArray(saved) ? saved : []).filter(function (n) { return S.squads.some(function (s) { return s.name === n; }); });
      var own = (S.profile && S.profile.esquadra) || ((S.squads[0] || {}).name) || '', grp = SQ_TOGETHER.filter(function (g) { return g.indexOf(own) > -1; })[0];
      sqSetSquads(saved.length ? saved : (grp ? grp.filter(function (n) { return S.squads.some(function (x) { return x.name === n; }); }) : [own]).filter(Boolean), false);
    }
    return S.sq;
  }
  // one or more squads shown together; the first is the one new rows go to, the combination has its own column settings
  function sqSetSquads(list, persist) {
    var Q = S.sq; Q.squads = list; Q.squad = list[0] || ''; Q.key = list.join(' + ');
    if (persist) { try { localStorage.setItem('sq-squads2-' + (S.session ? S.session.user.id : ''), JSON.stringify(list)); } catch (x) { /* optional */ } }
  }
  function sqName(m) { return sqv(m, 'nom_guerre') || ((sqv(m, 'first_name') || '') + ' ' + (sqv(m, 'last_name') || '')).trim() || '—'; }
  function sqFull(m) { return ((sqv(m, 'first_name') || '') + ' ' + (sqv(m, 'last_name') || '')).trim(); }
  function sqv(m, k) {
    if (SQ_BASE.indexOf(k) > -1) return m._p ? m._p[k] : m[k];
    return (m.extra || {})[k];
  }
  function sqCols() {
    var Q = sqState(), st = (Q.medit ? Q.setE : Q.set) || {}, hide = st.hide || [];
    return (Q.squads.length > 1 ? [{ k: '_sq', label: t('esquadra'), ro: 1 }] : [])
      .concat(SQ_BASE.filter(function (k) { return hide.indexOf(k) < 0; }).map(function (k) { return { k: k, label: t(k === 'joined_9e' ? 'joined' : k), base: 1 }; }))
      .concat((st.extra || []).map(function (c) { return { k: c.id, label: c.label }; }));
  }
  function squadView(id) {
    var title = t('sq_my');
    if (!isMember()) return '<section class="view narrow"><h2 class="page-title" tabindex="-1">' + esc(title) + '</h2>' + lockedHtml() + '</section>';
    var Q = sqState(), names = S.squads.map(function (s) { return s.name; });
    Q.squads.forEach(function (n) { if (names.indexOf(n) < 0) names.push(n); });
    var tabs = [['esquadra', 'members'], ['esquadra-assistencia', 'sq_attend'], ['esquadra-esdeveniments', 'sq_events']];
    return '<section class="view squad-view" data-view="' + id + '"><p class="crumb"><a href="#">' + esc(t('home')) + '</a> <span aria-hidden="true">/</span> ' + esc(title) + '</p>' +
      '<div class="sq-head"><h2 class="page-title" tabindex="-1">' + esc(title) + '</h2>' +
      '<details class="sq-pick sq-sel"><summary>' + esc(t('esquadra')) + ': <strong>' + esc(Q.squads.join(' + ') || t('choose')) + '</strong></summary><div class="acct-pop sq-pop"><p class="muted">' + esc(t('sq_sel_hint')) + '</p>' +
      names.map(function (n) { return '<label><input type="checkbox" data-sqsel="1" value="' + esc(n) + '"' + (Q.squads.indexOf(n) > -1 ? ' checked' : '') + '> ' + esc(n) + '</label>'; }).join('') + '</div></details></div>' +
      '<nav class="tabs sq-tabs" aria-label="' + esc(title) + '">' + tabs.map(function (x) {
        return '<a href="#' + x[0] + '"' + (x[0] === id ? ' aria-current="page"' : '') + '>' + esc(t(x[1])) + '</a>';
      }).join('') + '</nav>' +
      '<div id="sq" class="members-wide">' + (SQ_ROUTES[id] === 'events' ? '<p class="sq-soon">' + esc(t('sq_events_soon')) + '</p>' : '<p class="muted">' + esc(t('loading')) + '</p>') + '</div></section>';
  }
  function loadSquad(force) {
    var Q = sqState(), sq = Q.key, box = document.getElementById('sq');
    if (!box || SQ_ROUTES[routeId()] === 'events') return;
    if (!sq) { box.innerHTML = '<p class="muted">' + esc(t('sq_no_squad')) + '</p>'; return; }
    if (!force && Q.loaded === sq) { drawSquad(); return; }
    sqFetch(Q.squads).then(drawSquad).catch(fail);
  }
  // loads the roster, events and accounts of one squad into the state (also used from the administration table)
  function sqFetch(sqs) {
    var Q = sqState(), sq = sqs.join(' + ');
    return Promise.all([
      sb.from('squad_rosters').select('*').eq('squad', sq).maybeSingle(),
      sb.from('squad_members').select('*').order('sort').order('created_at'),
      sb.from('squad_events').select('*').in('squad', sqs).order('year', { ascending: true, nullsFirst: true }).order('created_at'),
      sb.rpc('squad_directory')
    ]).then(function (r) {
      var set = q(r[0]), all = q(r[1]) || [], evs = q(r[2]) || [], prof = q(r[3]) || [];
      var byP = {}, linked = {}, jobs = [], top = 0;
      prof.forEach(function (p) { byP[p.id] = p; });
      Q.prof = prof; Q.others = {};
      all.forEach(function (m) {
        if (m.profile_id) { linked[m.profile_id] = m; if (sqs.indexOf(m.squad) < 0) Q.others[m.profile_id] = m; }
        if (sqs.indexOf(m.squad) > -1) top = Math.max(top, m.sort || 0);
      });
      // web members whose account names this squad get a row of their own the first time the list is opened
      prof.forEach(function (p) {
        if (sqs.indexOf(p.esquadra) > -1 && !linked[p.id]) jobs.push(sb.from('squad_members').insert({ squad: p.esquadra, profile_id: p.id, sort: ++top }).select().single().then(q));
      });
      return Promise.all(jobs).then(function (added) {
        added.forEach(function (x) { if (x && x.id) all.push(x); });
        if (sqState().key !== sq) return;
        Q.set = (set && set.settings) || {};
        Q.rows = all.filter(function (m) { return sqs.indexOf(m.squad) > -1; }).map(function (m) { m._p = m.profile_id ? byP[m.profile_id] || null : null; return m; });
        // order of entry into the unit: earliest joining date first; people without a date after those with one, in list order
        Q.rows.sort(function (a, b) {
          var x = sqv(a, 'joined_9e') || '9999', y = sqv(b, 'joined_9e') || '9999';
          return x < y ? -1 : x > y ? 1 : ((a.sort || 0) - (b.sort || 0)) || String(a.created_at).localeCompare(String(b.created_at));
        });
        Q.events = evs;
        Q.loaded = sq;
      });
    });
  }
  function drawSquad() {
    var Q = sqState(), box = document.getElementById('sq'), part = SQ_ROUTES[routeId()];
    if (!box || !part || part === 'events') return;
    var html = part === 'members' ? (Q.view === 'kit' ? sqKitHtml() : sqListHtml()) : (Q.aview === 'stats' ? sqStatsHtml() : sqAttendHtml());
    var sx = box.querySelector('.table-wrap'), left = sx ? sx.scrollLeft : 0;
    box.innerHTML = html;
    sx = box.querySelector('.table-wrap'); if (sx) sx.scrollLeft = left;
  }
  function sqSwitch(a, b, cur, act) {
    return '<div class="sq-switch" role="group">' + [a, b].map(function (x) {
      return '<button type="button" class="seg' + (x[0] === cur ? ' on' : '') + '" aria-pressed="' + (x[0] === cur) + '" data-sq="' + act + '" data-v="' + x[0] + '">' + esc(t(x[1])) + '</button>';
    }).join('') + '</div>';
  }
  /* member list */
  // value shown in the list: the pending edit (m._e) wins while the table is in edit mode
  function sqev(m, k) {
    var e = m._e || {};
    if (SQ_BASE.indexOf(k) > -1) return (!m._p && k in e) ? e[k] : sqv(m, k);
    return (e.extra && k in e.extra) ? e.extra[k] : sqv(m, k);
  }
  function sqCell(m, c) {
    if (c.ro) return esc(m.squad || '');
    var v = sqev(m, c.k), web = m._p && c.base;
    if (web || !sqState().medit) {
      if (c.k === 'birth_date') return esc(v ? fmtDate(v) : '');
      if (c.k === 'joined_9e') return esc(v ? new Date(String(v).slice(0, 7) + '-01T12:00:00').toLocaleDateString(S.lang, { month: 'short', year: 'numeric' }) : '');
      return esc(v || '');
    }
    var ar = ' data-sk="' + esc(c.k) + '" aria-label="' + esc(c.label) + '"';
    if (c.k === 'rank') return '<select' + ar + '><option value=""></option>' + RANKS.map(function (r) { return '<option' + (r === v ? ' selected' : '') + '>' + esc(r) + '</option>'; }).join('') + (v && RANKS.indexOf(v) < 0 ? '<option selected>' + esc(v) + '</option>' : '') + '</select>';
    if (c.k === 'birth_date') return '<input type="date"' + ar + ' value="' + esc(v || '') + '" min="1900-01-01" max="' + new Date().toISOString().slice(0, 10) + '">';
    if (c.k === 'joined_9e') {
      var y0 = new Date().getFullYear(), cy = (v || '').slice(0, 4), cm = (v || '').slice(5, 7), ys = '', ms = '', i;
      for (i = y0; i >= 1970; i--) ys += '<option' + (String(i) === cy ? ' selected' : '') + '>' + i + '</option>';
      for (i = 1; i <= 12; i++) { var mm = (i < 10 ? '0' : '') + i; ms += '<option value="' + mm + '"' + (mm === cm ? ' selected' : '') + '>' + esc(new Date(2000, i - 1, 1).toLocaleDateString(S.lang, { month: 'short' })) + '</option>'; }
      return '<span class="mem-joined"><select data-sk="jm" aria-label="' + esc(t('month')) + '"><option value=""></option>' + ms + '</select><select data-sk="jy" aria-label="' + esc(t('year')) + '"><option value=""></option>' + ys + '</select></span>';
    }
    return '<input type="' + (c.k === 'email' ? 'email' : 'text') + '"' + ar + ' value="' + esc(v || '') + '" maxlength="120">';
  }
  function sqListHtml() {
    // read-only until "Edit table"; column and cell changes are kept as a draft and written together with Save
    var Q = sqState(), ed = !!Q.medit, cols = sqCols(), hide = ((ed ? Q.setE : Q.set).hide || []);
    var bar = '<div class="sq-bar">' + sqSwitch(['list', 'sq_list'], ['kit', 'sq_kit'], 'list', 'view') +
      (ed ? '<button type="button" class="btn-ghost" data-sq="add-col">+ ' + esc(t('sq_add_col')) + '</button>' +
        hide.map(function (k) { return '<button type="button" class="btn-small" data-sq="show-col" data-k="' + k + '">' + esc(t('sq_show')) + ': ' + esc(t(k === 'joined_9e' ? 'joined' : k)) + '</button>'; }).join('')
        : '<details class="sq-addmenu"><summary class="btn">+ ' + esc(t('sq_add_row')) + '</summary><div class="acct-pop sq-pop">' +
        '<button type="button" data-sq="add-existing">' + esc(t('sq_add_existing')) + '</button>' +
        '<button type="button" data-sq="add-new">' + esc(t('sq_add_new')) + '</button></div></details>') +
      '<span class="sq-right">' + (ed ? '<button type="button" class="btn-ghost" data-sq="m-cancel">' + esc(t('cancel')) + '</button><button type="button" class="btn" data-sq="m-save">' + esc(t('save')) + '</button>'
        : '<button type="button" class="btn-ghost" data-sq="m-edit">' + esc(t('mem_edit')) + '</button>') + '</span></div>';
    var head = '<thead><tr>' + cols.map(function (c) {
      return '<th scope="col"><span class="sq-th">' + esc(c.label) + (ed && !c.ro ? '<button type="button" class="mini del" data-sq="' + (c.base ? 'hide-col' : 'del-col') + '" data-k="' + esc(c.k) + '" title="' + esc(t(c.base ? 'sq_hide_col' : 'sq_del_col')) + '" aria-label="' + esc(t(c.base ? 'sq_hide_col' : 'sq_del_col') + ': ' + c.label) + '">×</button>' : '') + '</span></th>';
    }).join('') + '<th scope="col"><span class="sr-only">' + esc(t('remove')) + '</span></th></tr></thead>';
    var body = '<tbody>' + (Q.rows.length ? Q.rows.map(function (m) {
      return '<tr data-sid="' + m.id + '" class="' + (m._p ? 'sq-webrow' : '') + (m._e ? ' dirty' : '') + '">' + cols.map(function (c) { return '<td>' + sqCell(m, c) + '</td>'; }).join('') +
        '<td class="sq-act">' + (m._p ? '<span class="sq-badge" title="' + esc(t('sq_web_hint')) + '">' + esc(t('sq_web')) + '</span>'
          : '<span class="sq-badge unconf" title="' + esc(t('sq_unconf_hint')) + '">' + esc(t('st_unconfirmed')) + '</span> <button type="button" class="btn-small" data-sq="link-row" title="' + esc(t('sq_link_t')) + '">' + esc(t('sq_link')) + '</button>' + (ed ? ' <button type="button" class="mini del" data-sq="del-row" title="' + esc(t('sq_del_row')) + '" aria-label="' + esc(t('sq_del_row')) + '">🗑</button>' : '')) + '</td></tr>';
    }).join('') : '<tr><td colspan="' + (cols.length + 1) + '" class="muted">' + esc(t('no_members')) + '</td></tr>') + '</tbody>';
    return bar + sqNoticeHtml() + '<div class="table-wrap"><table class="members sq-table">' + head + body + '</table></div>';
  }
  /* uniform level: one group of columns per item (shako), one column for the item and each of its sub-pieces (cordon, plaque…) */
  function sqKitGroups() {
    var Q = sqState(), secs = (Q.sec ? [Q.sec] : SQ_SECS).filter(function (s) { return S.byId[s]; }), out = [];
    function desc(id) { var r = []; (S.children[id] || []).forEach(function (x) { if (!isSection(x)) { r.push(x); r = r.concat(desc(x)); } }); return r; }
    function walk(sec) {
      (S.children[sec] || []).forEach(function (id) {
        if (isSection(id)) { walk(id); return; }
        var ids = [id].concat(desc(id));
        out.push({ id: id, name: S.byId[id].name || id, cols: ids.map(function (x) { return { key: x, label: ids.length > 1 ? (S.byId[x].name || x) : '' }; }) });
      });
    }
    secs.forEach(walk);
    return out;
  }
  function sqKitSel(m, key, label) {
    var v = (m.kit || {})[key] || '';
    return '<select class="kit k-' + (v || 'none') + '" data-kk="' + esc(key) + '" aria-label="' + esc(sqName(m) + ' · ' + label) + '"><option value="">·</option>' +
      KIT_VALS.map(function (x) { return '<option value="' + x + '"' + (x === v ? ' selected' : '') + '>' + esc(t('sq_' + x)) + '</option>'; }).join('') + '</select>';
  }
  function sqKitHtml() {
    var Q = sqState(), groups = sqKitGroups(), keys = [];
    groups.forEach(function (g) { g.cols.forEach(function (c) { keys.push(c.key); }); });
    var chips = [['', t('sq_all')]].concat(SQ_SECS.filter(function (s) { return S.byId[s]; }).map(function (s) { return [s, plain(L((S.byId[s].content || {}).h2)) || S.byId[s].name]; }));
    var bar = '<div class="sq-bar">' + sqSwitch(['list', 'sq_list'], ['kit', 'sq_kit'], 'kit', 'view') +
      '<div class="sq-chips" role="group">' + chips.map(function (c) {
        return '<button type="button" class="sq-chip' + (Q.sec === c[0] ? ' on' : '') + '" aria-pressed="' + (Q.sec === c[0]) + '" data-sq="sec" data-v="' + c[0] + '">' + esc(c[1]) + '</button>';
      }).join('') + '</div>' +
      '<p class="sq-legend"><span class="k-ok">' + esc(t('sq_ok')) + '</span><span class="k-missing">' + esc(t('sq_missing')) + '</span><span class="k-wrong">' + esc(t('sq_wrong')) + '</span></p></div>';
    var h1 = '<tr><th scope="col" rowspan="2" class="sq-stick">' + esc(t('sq_soldier')) + '</th><th scope="col" rowspan="2" class="sq-score">' + esc(t('sq_ok')) + '</th>' +
      groups.map(function (g) {
        var one = g.cols.length === 1 && !g.cols[0].label;
        return '<th scope="colgroup" class="grp"' + (one ? ' rowspan="2"' : ' colspan="' + g.cols.length + '"') + '><a href="#' + g.id + '" lang="fr">' + esc(g.name) + '</a></th>';
      }).join('') + '</tr>';
    var h2 = '<tr>' + groups.map(function (g) {
      return g.cols.length === 1 && !g.cols[0].label ? '' : g.cols.map(function (c, i) { return '<th scope="col" class="sub' + (i === 0 ? ' g0' : '') + '"><a href="#' + c.key + '" lang="fr">' + esc(c.label) + '</a></th>'; }).join('');
    }).join('') + '</tr>';
    var body = Q.rows.length ? Q.rows.map(function (m) {
      var ok = keys.filter(function (k) { return (m.kit || {})[k] === 'ok'; }).length;
      return '<tr data-sid="' + m.id + '"><th scope="row" class="sq-stick"><strong>' + esc(sqName(m)) + '</strong>' + (sqv(m, 'nom_guerre') && sqFull(m) ? '<span>' + esc(sqFull(m)) + '</span>' : '') + '</th>' +
        '<td class="sq-score">' + ok + '/' + keys.length + '</td>' +
        groups.map(function (g) { return g.cols.map(function (c, i) { return '<td' + (i === 0 ? ' class="g0"' : '') + '>' + sqKitSel(m, c.key, g.name + (c.label ? ' · ' + c.label : '')) + '</td>'; }).join(''); }).join('') + '</tr>';
    }).join('') : '<tr><td colspan="' + (keys.length + 2) + '" class="muted">' + esc(t('no_members')) + '</td></tr>';
    return bar + '<p class="muted sq-hint">' + esc(t('sq_kit_hint')) + '</p><div class="table-wrap sq-kitwrap"><table class="sq-kit"><thead>' + h1 + h2 + '</thead><tbody>' + body + '</tbody></table></div>';
  }
  /* attendance: events in rows, members in columns; read-only until "Edit table" is pressed */
  function evv(e, k) { return (e._e && k in e._e) ? e._e[k] : e[k]; }
  function sqAttendHtml() {
    var Q = sqState(), ev = Q.events, rows = Q.rows, ed = !!Q.aedit;
    var dirty = ev.some(function (e) { return e._e; });
    var bar = '<div class="sq-bar">' + sqSwitch(['grid', 'sq_grid'], ['stats', 'sq_analysis'], 'grid', 'aview') +
      '<span class="sq-right">' + (ed ? '<button type="button" class="btn-ghost" data-sq="a-cancel">' + esc(t('cancel')) + '</button><button type="button" class="btn" data-sq="a-save">' + esc(t('save')) + '</button>'
        : '<button type="button" class="btn-ghost" data-sq="a-edit">' + esc(t('mem_edit')) + '</button>') + '</span></div>';
    var add = !ed ? '' : '<form class="form inline sq-evform" id="f-sq-ev"><strong>' + esc(t('sq_new_ev')) + '</strong>' +
      '<input name="name" required maxlength="120" placeholder="' + esc(t('sq_event')) + '" aria-label="' + esc(t('sq_event')) + '">' +
      '<input name="year" type="number" min="1900" max="2100" value="' + new Date().getFullYear() + '" aria-label="' + esc(t('year')) + '">' +
      '<input name="country" maxlength="60" placeholder="' + esc(t('sq_country')) + '" aria-label="' + esc(t('sq_country')) + '">' +
      (Q.squads.length > 1 ? sqSquadSel('squad', Q.squad) : '') +
      '<button class="btn" type="submit">' + esc(t('sq_add_ev')) + '</button></form>';
    var head = '<thead><tr><th scope="col" class="sq-stick c1">' + esc(t('sq_event')) + '</th><th scope="col" class="sq-stick c2">' + esc(t('year')) + '</th><th scope="col" class="sq-stick c3">' + esc(t('sq_country')) + '</th>' +
      rows.map(function (m) { return '<th scope="col" class="sq-mem"><strong>' + esc(sqName(m)) + '</strong>' + (sqv(m, 'nom_guerre') && sqFull(m) ? '<span>' + esc(sqFull(m)) + '</span>' : '') + '</th>'; }).join('') +
      '<th scope="col">' + esc(t('sq_total')) + '</th>' + (ed ? '<th scope="col"><span class="sr-only">' + esc(t('remove')) + '</span></th>' : '') + '</tr></thead>';
    var body = ev.length ? ev.map(function (e) {
      var att = evv(e, 'attendees') || [], n = rows.filter(function (m) { return att.indexOf(m.id) > -1; }).length;
      var cell = function (k, c, type) {
        var v = evv(e, k);
        return ed ? '<input data-ek="' + k + '" ' + (type === 'number' ? 'type="number" min="1900" max="2100"' : 'maxlength="' + (k === 'name' ? 120 : 60) + '"') + ' value="' + esc(v == null ? '' : v) + '" aria-label="' + esc(t(k === 'name' ? 'sq_event' : k === 'year' ? 'year' : 'sq_country')) + '">' : esc(v == null ? '' : v);
      };
      return '<tr data-eid="' + e.id + '"' + (e._e ? ' class="dirty"' : '') + '><th scope="row" class="sq-stick c1">' + cell('name') + '</th><td class="sq-stick c2">' + cell('year', 0, 'number') + '</td><td class="sq-stick c3">' + cell('country') + '</td>' +
        rows.map(function (m) {
          var on = att.indexOf(m.id) > -1, lab = sqName(m) + ' · ' + (evv(e, 'name') || '');
          return '<td class="sq-chk">' + (ed ? '<input type="checkbox" data-att="' + m.id + '"' + (on ? ' checked' : '') + ' aria-label="' + esc(lab) + '">'
            : (on ? '<span class="sq-yes" role="img" aria-label="' + esc(lab) + '">✓</span>' : '')) + '</td>';
        }).join('') + '<td class="sq-num">' + n + '</td>' +
        (ed ? '<td class="sq-act"><button type="button" class="mini del" data-sq="del-ev" title="' + esc(t('remove')) + '" aria-label="' + esc(t('remove')) + '">🗑</button></td>' : '') + '</tr>';
    }).join('') : '<tr><td colspan="' + (rows.length + 5) + '" class="muted">' + esc(t('sq_no_events')) + '</td></tr>';
    return bar + add + '<div class="table-wrap sq-attwrap"><table class="members sq-att' + (ed ? ' editing' : '') + '">' + head + '<tbody>' + body + '</tbody></table></div>';
  }
  function sqStatsHtml() {
    var Q = sqState(), ev = Q.events, rows = Q.rows;
    var bar = '<div class="sq-bar">' + sqSwitch(['grid', 'sq_grid'], ['stats', 'sq_analysis'], 'stats', 'aview') + '</div>';
    if (!ev.length) return bar + '<p class="muted">' + esc(t('sq_no_events')) + '</p>';
    var ids = {}; rows.forEach(function (m) { ids[m.id] = 1; });
    var cnt = function (e) { return (e.attendees || []).filter(function (x) { return ids[x]; }).length; };
    var pct = function (a, b) { return b ? Math.round(100 * a / b) : 0; };
    var meter = function (p) { return '<span class="sq-meter"><span style="width:' + p + '%"></span></span> ' + p + '%'; };
    var total = 0; ev.forEach(function (e) { total += cnt(e); });
    var avg = ev.length ? total / ev.length : 0;
    var kpi = '<div class="sq-kpis"><div><b>' + ev.length + '</b><span>' + esc(t('sq_n_ev')) + '</span></div><div><b>' + rows.length + '</b><span>' + esc(t('sq_n_mem')) + '</span></div>' +
      '<div><b>' + avg.toFixed(1).replace('.', ',') + '</b><span>' + esc(t('sq_avg')) + '</span></div><div><b>' + pct(avg, rows.length) + '%</b><span>' + esc(t('sq_share')) + '</span></div></div>';
    var per = rows.map(function (m) {
      var mine = ev.filter(function (e) { return (e.attendees || []).indexOf(m.id) > -1; }), cs = {}, last = 0;
      mine.forEach(function (e) { if (e.country) cs[norm(e.country)] = 1; if (e.year > last) last = e.year; });
      return { m: m, n: mine.length, c: Object.keys(cs).length, last: last };
    }).sort(function (a, b) { return b.n - a.n || sqName(a.m).localeCompare(sqName(b.m), S.lang); });
    var t1 = '<h3>' + esc(t('sq_by_member')) + '</h3><div class="table-wrap"><table class="sq-stats"><thead><tr><th scope="col">' + esc(t('sq_soldier')) + '</th><th scope="col">' + esc(t('sq_attended')) + '</th><th scope="col">' + esc(t('sq_share')) + '</th><th scope="col">' + esc(t('sq_countries')) + '</th><th scope="col">' + esc(t('sq_last')) + '</th></tr></thead><tbody>' +
      per.map(function (x) {
        return '<tr><th scope="row"><strong>' + esc(sqName(x.m)) + '</strong>' + (sqv(x.m, 'nom_guerre') && sqFull(x.m) ? ' <span class="muted">' + esc(sqFull(x.m)) + '</span>' : '') + '</th><td class="sq-num">' + x.n + ' / ' + ev.length + '</td><td>' + meter(pct(x.n, ev.length)) + '</td><td class="sq-num">' + x.c + '</td><td class="sq-num">' + (x.last || '—') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    function grouped(list, keyf, label) {
      var g = {}, order = [];
      list.forEach(function (e) { var k = keyf(e) || '—'; if (!g[k]) { g[k] = { n: 0, a: 0 }; order.push(k); } g[k].n++; g[k].a += cnt(e); });
      return '<section class="sq-group"><h3>' + esc(label) + '</h3><div class="table-wrap"><table class="sq-stats"><thead><tr><th scope="col">' + esc(label) + '</th><th scope="col">' + esc(t('sq_n_ev')) + '</th><th scope="col">' + esc(t('sq_avg')) + '</th><th scope="col">' + esc(t('sq_share')) + '</th></tr></thead><tbody>' +
        order.map(function (k) { var a = g[k].a / g[k].n; return '<tr><th scope="row">' + esc(k) + '</th><td class="sq-num">' + g[k].n + '</td><td class="sq-num">' + a.toFixed(1).replace('.', ',') + '</td><td>' + meter(pct(a, rows.length)) + '</td></tr>'; }).join('') + '</tbody></table></div></section>';
    }
    var newest = ev.slice().sort(function (a, b) { return (b.year || 0) - (a.year || 0); });
    var byCountry = ev.slice().sort(function (a, b) { return (a.country || '').localeCompare(b.country || '', S.lang); });
    return bar + kpi + t1 + '<div class="sq-two">' + grouped(newest, function (e) { return e.year ? String(e.year) : ''; }, t('sq_by_year')) +
      grouped(byCountry, function (e) { return (e.country || '').trim(); }, t('sq_by_country')) + '</div>';
  }
  function sqRow(el) { var tr = el.closest && el.closest('[data-sid]'), Q = sqState(); return tr && Q.rows.filter(function (m) { return m.id === tr.getAttribute('data-sid'); })[0]; }
  function sqEv(el) { var tr = el.closest && el.closest('[data-eid]'), Q = sqState(); return tr && Q.events.filter(function (e) { return e.id === tr.getAttribute('data-eid'); })[0]; }
  function sqDirty() { var Q = sqState(); return Q.rows.some(function (x) { return x._e; }) || JSON.stringify(Q.setE || {}) !== JSON.stringify(Q.set || {}); }
  function sqDropEdit() { var Q = sqState(); Q.rows.forEach(function (x) { delete x._e; }); Q.medit = false; Q.setE = null; }
  function sqSaveSet() {
    var Q = sqState();
    return track(t('saving'), sb.from('squad_rosters').upsert({ squad: Q.key, settings: Q.set }, { onConflict: 'squad' }).then(q)).then(drawSquad).catch(fail);
  }
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('[data-sq]'); if (!el || !S.sq) return;
    var Q = S.sq, act = el.getAttribute('data-sq'), k = el.getAttribute('data-k');
    if (act === 'view') { Q.view = el.getAttribute('data-v'); drawSquad(); return; }
    if (act === 'aview') { Q.aview = el.getAttribute('data-v'); drawSquad(); return; }
    if (act === 'sec') { Q.sec = el.getAttribute('data-v'); drawSquad(); return; }
    if (act === 'add-existing') { closeAddMenu(); sqOpenPick(null); return; }
    if (act === 'add-new') { closeAddMenu(); Q.nw = { step: 0, d: {} }; sqDrawNew(); showDlg(sqDlg()); return; }
    if (act === 'dlg-close') { sqCloseDlg(); return; }
    if (act === 'a-edit') { Q.aedit = true; drawSquad(); return; }
    if (act === 'm-edit') { Q.medit = true; Q.setE = JSON.parse(JSON.stringify(Q.set || {})); drawSquad(); return; }
    if (act === 'm-cancel') {
      var mleave = function () { sqDropEdit(); drawSquad(); };
      if (!sqDirty()) { mleave(); return; }
      sqAsk({ title: t('cancel'), text: t('mem_discard_q'), ok: t('sq_discard') }).then(function (ok) { if (ok) mleave(); });
      return;
    }
    if (act === 'm-save') {
      var mrows = Q.rows.filter(function (x) { return x._e; }), setChg = JSON.stringify(Q.setE || {}) !== JSON.stringify(Q.set || {});
      if (!mrows.length && !setChg) { sqDropEdit(); drawSquad(); return; }
      var jobs = mrows.map(function (x) { return sb.from('squad_members').update(x._e).eq('id', x.id).then(q); });
      if (setChg) jobs.push(sb.from('squad_rosters').upsert({ squad: Q.key, settings: Q.setE }, { onConflict: 'squad' }).then(q));
      track(t('saving'), Promise.all(jobs)).then(function () {
        mrows.forEach(function (x) { Object.keys(x._e).forEach(function (f) { x[f] = x._e[f]; }); delete x._e; });
        if (setChg) Q.set = Q.setE;
        Q.medit = false; Q.setE = null; drawSquad();
      }).catch(fail);
      return;
    }
    if (act === 'a-cancel') {
      var dirtyEv = Q.events.some(function (x) { return x._e; });
      var leave = function () { Q.events.forEach(function (x) { delete x._e; }); Q.aedit = false; drawSquad(); };
      if (!dirtyEv) { leave(); return; }
      sqAsk({ title: t('cancel'), text: t('mem_discard_q'), ok: t('sq_discard') }).then(function (ok) { if (ok) leave(); });
      return;
    }
    if (act === 'a-save') {
      var chg = Q.events.filter(function (x) { return x._e; });
      if (!chg.length) { Q.aedit = false; drawSquad(); return; }
      if (chg.some(function (x) { return !String(evv(x, 'name') || '').trim(); })) { toast(t('required'), true); return; }
      track(t('saving'), Promise.all(chg.map(function (x) { return sb.from('squad_events').update(x._e).eq('id', x.id).then(q); }))).then(function () {
        chg.forEach(function (x) { Object.keys(x._e).forEach(function (k) { x[k] = x._e[k]; }); delete x._e; });
        Q.events.sort(function (a2, b2) { return (a2.year || 0) - (b2.year || 0) || (a2.sort || 0) - (b2.sort || 0); });
        Q.aedit = false; drawSquad();
      }).catch(fail);
      return;
    }
    if (act === 'link-row') { var lr = sqRow(el); if (lr) sqOpenPick(lr.id); return; }
    if (act === 'link-suggest') { sqLink(el.getAttribute('data-sid'), el.getAttribute('data-id')); return; }
    if (act === 'pick') { sqPick(el.getAttribute('data-id')); return; }
    if (act === 'nw-back') { var nf = document.getElementById('f-sq-new'); if (nf) nwCollect(nf); Q.nw.step = Math.max(0, Q.nw.step - 1); sqDrawNew(); return; }
    if (act === 'del-row') {
      var m = sqRow(el); if (!m) return;
      sqAsk({ title: t('sq_del_row'), text: t('sq_del_row_q'), ok: t('remove'), danger: true }).then(function (ok) {
        if (!ok) return;
        track(t('deleting'), sb.from('squad_members').delete().eq('id', m.id).then(q)).then(function () {
          Q.rows = Q.rows.filter(function (x) { return x !== m; }); drawSquad();
        }).catch(fail);
      });
      return;
    }
    if (act === 'add-col') {
      if (!Q.medit) return;
      sqAsk({ title: t('sq_add_col'), label: t('sq_col_name'), input: true, ok: t('add') }).then(function (name) {
        if (!name) return;
        Q.setE.extra = (Q.setE.extra || []).concat([{ id: 'c' + Date.now().toString(36), label: name.slice(0, 60) }]);
        drawSquad();
      });
      return;
    }
    if (act === 'del-col') {
      if (!Q.medit) return;
      sqAsk({ title: t('sq_del_col'), text: t('sq_del_col_q'), ok: t('remove'), danger: true }).then(function (ok) {
        if (!ok) return;
        Q.setE.extra = (Q.setE.extra || []).filter(function (c) { return c.id !== k; });
        drawSquad();
      });
      return;
    }
    if (act === 'hide-col') { if (!Q.medit) return; Q.setE.hide = (Q.setE.hide || []).concat([k]); drawSquad(); return; }
    if (act === 'show-col') { if (!Q.medit) return; Q.setE.hide = (Q.setE.hide || []).filter(function (x) { return x !== k; }); drawSquad(); return; }
    if (act === 'del-ev') {
      var ev = sqEv(el); if (!ev) return;
      sqAsk({ title: t('remove'), text: t('sq_del_ev_q'), ok: t('remove'), danger: true }).then(function (ok) {
        if (!ok) return;
        track(t('deleting'), sb.from('squad_events').delete().eq('id', ev.id).then(q)).then(function () {
          Q.events = Q.events.filter(function (x) { return x !== ev; }); drawSquad();
        }).catch(fail);
      });
    }
  });
  document.addEventListener('change', function (e) {
    var el = e.target; if (!S.sq || !el.closest || !el.closest('#sq, .sq-head')) return;
    var Q = S.sq;
    if (el.getAttribute && el.getAttribute('data-sqsel')) {
      sqDropEdit();
      var list = Array.prototype.map.call(document.querySelectorAll('[data-sqsel]:checked'), function (c) { return c.value; });
      if (!list.length) { el.checked = true; return; }
      sqSetSquads(S.squads.map(function (s) { return s.name; }).concat(Q.squads).filter(function (n, i, a) { return list.indexOf(n) > -1 && a.indexOf(n) === i; }), true);
      Q.loaded = ''; Q.aedit = false; var sel = document.querySelector('.sq-sel strong'); if (sel) sel.textContent = Q.squads.join(' + ');
      loadSquad(true); return;
    }
    var sk = el.getAttribute('data-sk'), kk = el.getAttribute('data-kk'), ek = el.getAttribute('data-ek'), att = el.getAttribute('data-att'), m, upd = {};
    if (sk) {
      m = sqRow(el); if (!m) return;
      if (sk === 'jm' || sk === 'jy') {
        var tr = el.closest('tr'), jm = tr.querySelector('[data-sk=jm]').value, jy = tr.querySelector('[data-sk=jy]').value;
        if ((jm && !jy) || (jy && !jm)) return; // wait until both are chosen
        upd.joined_9e = jm ? jy + '-' + jm + '-01' : null;
      } else if (SQ_BASE.indexOf(sk) > -1) upd[sk] = el.value.trim() || null;
      else { var ex = {}, ex0 = (m._e && m._e.extra) || m.extra || {}; Object.keys(ex0).forEach(function (x) { ex[x] = ex0[x]; }); ex[sk] = el.value.trim(); upd.extra = ex; }
      if (!Q.medit) return;
      m._e = m._e || {}; Object.keys(upd).forEach(function (x) { m._e[x] = upd[x]; });
      el.closest('tr').classList.add('dirty');
      return;
    }
    if (kk) {
      m = sqRow(el); if (!m) return;
      var kit = {}; Object.keys(m.kit || {}).forEach(function (x) { kit[x] = m.kit[x]; });
      if (el.value) kit[kk] = el.value; else delete kit[kk];
      el.className = 'kit k-' + (el.value || 'none');
      track(t('saving'), sb.from('squad_members').update({ kit: kit }).eq('id', m.id).then(q)).then(function () {
        m.kit = kit;
        var sc = el.closest('tr').querySelector('.sq-score'), n = 0, tot = sqKitGroups().reduce(function (a, g) { g.cols.forEach(function (c) { if (kit[c.key] === 'ok') n++; }); return a + g.cols.length; }, 0);
        if (sc) sc.textContent = n + '/' + tot;
      }).catch(fail);
      return;
    }
    if (ek || att) {
      var ev = sqEv(el); if (!ev) return;
      ev._e = ev._e || {};
      if (ek) { var v = el.value.trim(); ev._e[ek] = ek === 'year' ? (parseInt(v, 10) || null) : (ek === 'name' ? v : (v || null)); }
      else {
        var a = (evv(ev, 'attendees') || []).filter(function (x) { return x !== att; });
        if (el.checked) a.push(att);
        ev._e.attendees = a;
        var c = el.closest('tr').querySelector('.sq-num'); if (c) c.textContent = Q.rows.filter(function (m2) { return a.indexOf(m2.id) > -1; }).length;
      }
      el.closest('tr').classList.add('dirty');
    }
  });
  document.addEventListener('submit', function (e) {
    if (e.target.id !== 'f-sq-ev' || !S.sq) return;
    e.preventDefault();
    var f = e.target.elements, Q = S.sq, name = f.name.value.trim(); if (!name) return;
    var row = { squad: (f.squad && f.squad.value) || Q.squad, name: name, year: parseInt(f.year.value, 10) || null, country: f.country.value.trim() || null };
    track(t('saving'), sb.from('squad_events').insert(row).select().single().then(q)).then(function (ev) {
      Q.events.push(ev);
      Q.events.sort(function (a, b) { return (a.year || 0) - (b.year || 0); });
      drawSquad();
    }).catch(fail);
  });

  /* adding members: pick an existing web member, or create one in three steps (personal, 9e, extra columns) */
  function sqDlg() {
    var d = document.getElementById('sq-dlg');
    if (!d) { d = document.createElement('dialog'); d.id = 'sq-dlg'; d.className = 'dlg dlg-wide'; document.body.appendChild(d); d.addEventListener('close', function () { if (S.sq) { S.sq.nw = null; S.sq.linkRow = null; } }); }
    return d;
  }
  function sqCloseDlg() { var d = document.getElementById('sq-dlg'); if (d && d.open) { if (d.close) d.close(); else d.removeAttribute('open'); } }
  function closeAddMenu() { Array.prototype.forEach.call(document.querySelectorAll('.sq-addmenu[open]'), function (x) { x.removeAttribute('open'); }); }
  document.addEventListener('click', function (e) { Array.prototype.forEach.call(document.querySelectorAll('.sq-addmenu[open]'), function (x) { if (!x.contains(e.target)) x.removeAttribute('open'); }); });
  function sqDlgHead(title) {
    return '<div class="dlg-tabs"><span class="dlg-cur">' + esc(title) + '</span><button type="button" class="btn-ghost" data-sq="dlg-close">' + esc(t('sq_close')) + '</button></div>';
  }
  function sqTop() { var top = 0; sqState().rows.forEach(function (m) { top = Math.max(top, m.sort || 0); }); return top; }
  function sqAdded(name) { return t('sq_added').replace('{name}', name).replace('{squad}', sqState().key); }
  // confirmation / short question in the site's own pop-up style (replaces the browser's confirm and prompt)
  function sqAsk(o) {
    return new Promise(function (res) {
      var d = document.getElementById('cf-dlg'), done = false;
      if (!d) { d = document.createElement('dialog'); d.id = 'cf-dlg'; d.className = 'dlg'; document.body.appendChild(d); }
      d.innerHTML = '<div class="dlg-tabs"><span class="dlg-cur">' + esc(o.title) + '</span></div><form class="form" id="f-cf" novalidate>' +
        (o.text ? '<p class="cf-text">' + esc(o.text) + '</p>' : '') + (o.input ? field('v', o.label || '', 'text', '', ' required maxlength="60" autocomplete="off"') : '') +
        '<p class="form-actions"><button type="button" class="btn-ghost" data-cf="no">' + esc(t('cancel')) + '</button>' +
        '<button type="submit" class="' + (o.danger ? 'btn-danger' : 'btn') + '">' + esc(o.ok || t('rg_ok')) + '</button></p></form>';
      var form = d.querySelector('form');
      function fin(v) { if (done) return; done = true; if (d.open) { if (d.close) d.close(); else d.removeAttribute('open'); } res(v); }
      form.addEventListener('submit', function (e) { e.preventDefault(); if (o.input) { var v = form.elements.v.value.trim(); if (!v) { form.elements.v.focus(); return; } fin(v); } else fin(true); });
      d.querySelector('[data-cf=no]').addEventListener('click', function () { fin(o.input ? '' : false); });
      d.addEventListener('close', function () { fin(o.input ? '' : false); }, { once: true });
      showDlg(d);
      var f = d.querySelector('input'); if (f) f.focus(); else d.querySelector('button[type=submit]').focus();
    });
  }
  function sqRowName(m) { return sqv(m, 'nom_guerre') || sqFull(m) || '—'; }
  function sqEmpty(m, att) { return !att[m.id] && !Object.keys(m.kit || {}).length && !Object.keys(m.extra || {}).some(function (k) { return m.extra[k]; }); }
  // web accounts a hand-made member can be linked to: no row yet, or only the empty row the site created by itself
  function sqCandidates() {
    var Q = sqState(), rowOf = {}, att = {};
    Q.rows.forEach(function (m) { if (m.profile_id) rowOf[m.profile_id] = m; });
    Q.events.forEach(function (e) { (e.attendees || []).forEach(function (id) { att[id] = 1; }); });
    return (Q.prof || []).filter(function (p) { var r = rowOf[p.id]; if ((Q.others || {})[p.id]) return false; return !r || sqEmpty(r, att); });
  }
  function sqSameMail(m, p) { return !!(m && p && m.email && p.email && String(m.email).trim().toLowerCase() === String(p.email).trim().toLowerCase()); }
  function sqOpenPick(linkId) {
    var Q = sqState(), have = {}, dlg = sqDlg(), lm = linkId && Q.rows.filter(function (m) { return m.id === linkId; })[0];
    Q.linkRow = lm ? lm.id : null;
    Q.rows.forEach(function (m) { if (m.profile_id) have[m.profile_id] = 1; });
    Q.pickList = lm ? sqCandidates() : (Q.prof || []).filter(function (p) { return !have[p.id]; });
    dlg.className = 'dlg dlg-wide';
    dlg.innerHTML = sqDlgHead(t(lm ? 'sq_link_t' : 'sq_pick_t')) + '<div class="form">' + (lm ? '<p class="sq-linkfor">' + esc(t('sq_link_for').replace('{name}', sqRowName(lm))) + '</p>' : '') +
      '<input id="sq-pickq" type="search" placeholder="' + esc(t('sq_pick_search')) + '" aria-label="' + esc(t('sq_pick_search')) + '" autocomplete="off">' +
      '<ul class="sq-picklist" id="sq-picklist"></ul></div>';
    sqFillPick(''); showDlg(dlg);
    var i = document.getElementById('sq-pickq'); if (i) i.focus();
  }
  function sqFillPick(qs) {
    var Q = sqState(), ul = document.getElementById('sq-picklist'); if (!ul) return;
    var qn = norm(qs || ''), list = (Q.pickList || []).filter(function (p) {
      return !qn || [p.nom_guerre, p.first_name, p.last_name, (p.first_name || '') + ' ' + (p.last_name || '')].some(function (x) { return x && norm(x).indexOf(qn) > -1; });
    });
    var lm = Q.linkRow && Q.rows.filter(function (m) { return m.id === Q.linkRow; })[0];
    list.sort(function (a, b) { return (sqSameMail(lm, b) - sqSameMail(lm, a)) || dirName(a).localeCompare(dirName(b), S.lang); });
    ul.innerHTML = list.length ? list.map(function (p) {
      var full = ((p.first_name || '') + ' ' + (p.last_name || '')).trim();
      return '<li><button type="button" class="sq-pickrow" data-sq="pick" data-id="' + p.id + '"><strong>' + esc(p.nom_guerre || full || '—') + '</strong>' +
        (p.nom_guerre && full ? '<span>' + esc(full) + '</span>' : '') + (sqSameMail(lm, p) ? '<b class="sq-badge">' + esc(t('sq_same_email')) + '</b>' : '') + '<em>' + esc(p.esquadra || '') + '</em></button></li>';
    }).join('') : '<li class="muted sq-pickempty">' + esc(t(lm ? 'sq_link_none' : 'sq_pick_none')) + '</li>';
  }
  document.addEventListener('input', function (e) { if (e.target.id === 'sq-pickq') sqFillPick(e.target.value); });
  function sqPick(pid) {
    var Q = sqState(), p = (Q.prof || []).filter(function (x) { return x.id === pid; })[0]; if (!p) return;
    if (Q.linkRow) { sqLink(Q.linkRow, pid); return; }
    var other = (Q.others || {})[pid], sort = sqTop() + 1, name = p.nom_guerre || ((p.first_name || '') + ' ' + (p.last_name || '')).trim();
    sqCloseDlg();
    var job = busy(t('sq_adding'));
    var tgt = Q.squads.indexOf(p.esquadra) > -1 ? p.esquadra : Q.squad;
    (other ? sb.from('squad_members').update({ squad: tgt, sort: sort }).eq('id', other.id).then(q)
      : sb.from('squad_members').insert({ squad: tgt, profile_id: pid, sort: sort }).select().single().then(q)).then(function () {
      job.end(true, sqAdded(name)); Q.loaded = ''; loadSquad(true);
    }).catch(function (er) { job.end(false); fail(er); });
  }
  // links a hand-made member to a web account: the row keeps its attendance and uniform level and takes the account's details
  function sqLink(rowId, pid) {
    var Q = sqState(), m = Q.rows.filter(function (x) { return x.id === rowId; })[0], p = (Q.prof || []).filter(function (x) { return x.id === pid; })[0];
    if (!m || !p) return;
    var acc = p.nom_guerre || ((p.first_name || '') + ' ' + (p.last_name || '')).trim(), who = sqRowName(m);
    var dup = Q.rows.filter(function (x) { return x.profile_id === pid && x.id !== rowId; })[0];
    sqAsk({ title: t('sq_link_t'), text: t('sq_link_q').replace('{name}', who).replace('{account}', acc), ok: t('sq_link') }).then(function (ok) {
      if (!ok) return;
      sqCloseDlg();
      var job = busy(t('sq_linking'));
      (dup ? sb.from('squad_members').delete().eq('id', dup.id).then(q) : Promise.resolve()).then(function () {
        return sb.from('squad_members').update({ profile_id: pid }).eq('id', rowId).then(q);
      }).then(function () {
        job.end(true, t('sq_linked').replace('{name}', who).replace('{account}', acc)); Q.loaded = '';
        if (document.getElementById('sq')) loadSquad(true);
        if (document.getElementById('members')) loadMembers();
      }).catch(function (er) { job.end(false); fail(er); });
    });
  }
  // an account registered with the e-mail of a hand-made member is offered as a match
  function sqNoticeHtml() {
    var Q = sqState(), cand = sqCandidates(), out = [];
    Q.rows.forEach(function (m) {
      if (m._p || m.profile_id || !m.email) return;
      var p = cand.filter(function (c) { return sqSameMail(m, c); })[0];
      if (p) out.push('<li><span>' + esc(t('sq_notice').replace('{name}', sqRowName(m)).replace('{account}', p.nom_guerre || ((p.first_name || '') + ' ' + (p.last_name || '')).trim())) + '</span> ' +
        '<button type="button" class="btn-small" data-sq="link-suggest" data-sid="' + m.id + '" data-id="' + p.id + '">' + esc(t('sq_link_both')) + '</button></li>');
    });
    return out.length ? '<ul class="sq-notice" role="status">' + out.join('') + '</ul>' : '';
  }
  function nwVis(k) { return (sqState().set.hide || []).indexOf(k) < 0; }
  function sqDrawNew() {
    var Q = sqState(), st = Q.nw.step, d = Q.nw.d, names = ['sq_s1', 'sq_s2', 'sq_s3'], dlg = sqDlg(), h = '', a = [];
    dlg.className = 'dlg dlg-wide';
    var stepper = '<ol class="stepper">' + names.map(function (k, i) {
      return '<li class="' + (i < st ? 'done' : i === st ? 'on' : '') + '"' + (i === st ? ' aria-current="step"' : '') + '><span class="sp-n">' + (i < st ? '✓' : i + 1) + '</span><span class="sp-l">' + esc(t(k)) + '</span></li>';
    }).join('') + '</ol>';
    if (st === 0) {
      if (nwVis('first_name')) a.push(field('first_name', t('first_name'), 'text', d.first_name, ' required maxlength="80" autocomplete="off"'));
      if (nwVis('last_name')) a.push(field('last_name', t('last_name'), 'text', d.last_name, ' required maxlength="120" autocomplete="off"'));
      if (a.length) h += '<div class="two">' + a.join('') + '</div>';
      if (nwVis('email')) h += field('email', t('email') + ' (' + t('optional') + ')', 'email', d.email, ' maxlength="120" autocomplete="off"');
      if (nwVis('birth_date')) h += field('birth_date', t('birth_date'), 'date', d.birth_date, ' required max="' + new Date().toISOString().slice(0, 10) + '" min="1900-01-01" autocomplete="off"');
    } else if (st === 1) {
      if (nwVis('nom_guerre')) a.push(field('nom_guerre', t('nom_guerre'), 'text', d.nom_guerre, ' required maxlength="80" autocomplete="off"'));
      if (nwVis('rank')) a.push(rankField(d.rank, true));
      if (a.length) h += '<div class="two">' + a.join('') + '</div>';
      if (nwVis('joined_9e')) h += joinedFields(d.jy, d.jm);
      if (Q.squads.length > 1) h += sqSquadSel('sq', d.sq || Q.squad);
    } else {
      (Q.set.extra || []).forEach(function (c) { h += field('x_' + c.id, c.label, 'text', d['x_' + c.id], ' maxlength="120" autocomplete="off"'); });
      if (!h) { h = '<p class="muted">' + esc(t('sq_noextra')) + '</p>'; }
    }
    if (!h) h = '<p class="muted">' + esc(t('sq_nofields')) + '</p>';
    dlg.innerHTML = sqDlgHead(t('sq_new_t').replace('{squad}', Q.key)) + stepper + '<form class="form" id="f-sq-new" novalidate>' + h + '<p class="form-msg" role="status"></p>' +
      '<p class="form-actions">' + (st > 0 ? '<button type="button" class="btn-ghost" data-sq="nw-back">' + esc(t('rg_back')) + '</button>' : '<button type="button" class="btn-ghost" data-sq="dlg-close">' + esc(t('cancel')) + '</button>') +
      '<button class="btn" type="submit">' + esc(st === 2 ? t('sq_create') : t('next')) + '</button></p></form>';
    var inp = dlg.querySelector('form input, form select'); if (inp) inp.focus();
  }
  function sqSquadSel(name, cur) {
    return '<label class="field"><span>' + esc(t('esquadra')) + '</span><select name="' + name + '">' + sqState().squads.map(function (n) { return '<option' + (n === cur ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select></label>';
  }
  function nwCollect(f) {
    var d = sqState().nw.d;
    Array.prototype.forEach.call(f.elements, function (el) { if (el.name && el.name !== 'jm' && el.name !== 'jy') d[el.name] = (el.value || '').trim(); });
    if (f.jm) { d.jm = f.jm.value; d.jy = f.jy.value; }
  }
  function nwCheck(st, d) {
    var today = new Date().toISOString().slice(0, 10);
    if (st === 0) {
      if ((nwVis('first_name') && !d.first_name) || (nwVis('last_name') && !d.last_name) || (nwVis('birth_date') && !d.birth_date)) return t('required');
      if (d.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) return t('sq_email_bad');
      if (nwVis('birth_date') && (d.birth_date > today || d.birth_date < '1900-01-01')) return t('rg_birth_bad');
    } else if (st === 1) {
      if ((nwVis('nom_guerre') && !d.nom_guerre) || (nwVis('rank') && !d.rank)) return t('required');
      if (nwVis('joined_9e') && !!d.jm !== !!d.jy) return t('rg_joined_both');
    }
    return '';
  }
  function nwSave(f) {
    var Q = sqState(), d = Q.nw.d, row = { squad: (d.sq && Q.squads.indexOf(d.sq) > -1) ? d.sq : Q.squad, sort: sqTop() + 1, extra: {} };
    ['first_name', 'last_name', 'nom_guerre', 'email', 'rank', 'birth_date'].forEach(function (k) { if (nwVis(k) && d[k]) row[k] = d[k]; });
    if (nwVis('joined_9e') && d.jy && d.jm) row.joined_9e = d.jy + '-' + d.jm + '-01';
    (Q.set.extra || []).forEach(function (c) { if (d['x_' + c.id]) row.extra[c.id] = d['x_' + c.id]; });
    var name = row.nom_guerre || ((row.first_name || '') + ' ' + (row.last_name || '')).trim();
    if (!name) { msg(f, t('required'), true); return; }
    f.querySelector('button[type=submit]').disabled = true;
    var job = busy(t('sq_adding'));
    sb.from('squad_members').insert(row).select().single().then(q).then(function () {
      sqCloseDlg(); job.end(true, sqAdded(name)); Q.loaded = ''; loadSquad(true);
    }).catch(function (er) { job.end(false); fail(er); f.querySelector('button[type=submit]').disabled = false; });
  }
  document.addEventListener('submit', function (e) {
    if (e.target.id !== 'f-sq-new' || !S.sq || !S.sq.nw) return;
    e.preventDefault();
    var f = e.target, Q = S.sq; nwCollect(f);
    var bad = nwCheck(Q.nw.step, Q.nw.d);
    if (bad) { msg(f, bad, true); return; }
    if (Q.nw.step < 2) { Q.nw.step++; sqDrawNew(); return; }
    nwSave(f);
  });
  window.__app = { S: S, render: render }; // for debugging and tests
  start();
  // 9e model tab: one view at a time, switched like the squad page (standard / pattern / guide)
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-m9v]'); if (!b) return;
    var hub = b.closest('.m9-hub'); if (!hub) return;
    var v = b.getAttribute('data-m9v');
    hub.querySelectorAll('.m9-view').forEach(function (p) { p.hidden = p.getAttribute('data-m9p') !== v; });
    hub.querySelectorAll('.m9-switch .seg').forEach(function (x) { var on = x.getAttribute('data-m9v') === v; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
    if (!b.classList.contains('seg')) { // a step card: bring the switch back under the sticky header
      var bar = hub.querySelector('.m9-bar'), top = document.querySelector('.tabs.sticky-tabs') || document.querySelector('.bar'), off = top ? top.getBoundingClientRect().bottom : 0;
      if (bar) window.scrollTo({ top: bar.getBoundingClientRect().top + window.scrollY - off - 12 });
    }
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-goto]'); if (!b) return;
    var el = document.getElementById(b.getAttribute('data-goto')); if (!el) return;
    e.preventDefault(); el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  });
})();
