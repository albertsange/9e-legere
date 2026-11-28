# -*- coding: utf-8 -*-
"""Builds the assembly guide of an item of the 9e guide as PDF, one per language.

Usage:  python3 tools/manuals/build_guide.py            (all languages)
        python3 tools/manuals/build_guide.py ca en      (some languages)
Needs:  google-chrome (headless) and pdftoppm (poppler) for the cover thumbnails.
Output: site/docs/guetres-guide-<lang>.pdf and site/docs/guetres-guide-<lang>.jpg

The page structure (sections) is shared by every guide; see the project doc
claude/manual-template.md. The drawings use the real pattern pieces exported by
export_pieces.js, so they follow the shape of the generator.
"""
import base64, html, json, math, os, re, subprocess, sys, tempfile
sys.path.insert(0, os.path.dirname(__file__))
from guetres_content import T, VERSION, REFS

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(ROOT, 'site', 'docs')
PIECES = json.load(open(os.path.join(HERE, 'pieces.json')))

NAVY, INK, PAPER = '#1f3a78', '#1d1d22', '#faf8f3'
OUTF, OUTS = '#2a2e38', '#0e1016'          # estamette
LINF, LINS = '#ebe3cc', '#9a8d6c'          # linen
LEA = '#8a5a33'                            # leather
SEAM, ACC = '#2f8f5b', '#b07a1e'           # seam to sew (green), notes (ochre)

def esc(s): return html.escape(str(s), quote=True)
def data_uri(path, mime='image/png'): return 'data:%s;base64,%s' % (mime, base64.b64encode(open(path, 'rb').read()).decode())
LOGO = {k: data_uri(os.path.join(HERE, 'assets', k + '.png')) for k in ['depot-navy', 'horn-navy']}
REFIMG = {k: data_uri(os.path.join(HERE, 'assets', 'refs', k + '.jpg'), 'image/jpeg') for k in REFS}
REG = '9<sup>me</sup> Demie Brigade Légère'

# ---------- drawing helpers (pattern mm, y down) ----------
def pts(P, dx=0, dy=0, mx=1):
    return [(mx * p[0] + dx, -p[1] + dy) for p in P]

def path(Q, close=True, **st):
    d = 'M' + ' L'.join('%.1f %.1f' % q for q in Q) + (' Z' if close else '')
    a = ' '.join('%s="%s"' % (k.replace('_', '-'), v) for k, v in st.items())
    return '<path d="%s" %s/>' % (d, a)

def svg(content, box, w='100%'):
    x0, y0, x1, y1 = box
    return '<svg viewBox="%.1f %.1f %.1f %.1f" width="%s" xmlns="http://www.w3.org/2000/svg">%s</svg>' % (x0, y0, x1 - x0, y1 - y0, w, content)

def bbox(Qs, pad=12):
    xs = [q[0] for Q in Qs for q in Q]; ys = [q[1] for Q in Qs for q in Q]
    return (min(xs) - pad, min(ys) - pad, max(xs) + pad, max(ys) + pad)

def arrow(a, b, col=NAVY, w=2.2):
    ang = math.atan2(b[1] - a[1], b[0] - a[0]); L = 9
    h1 = (b[0] - L * math.cos(ang - 0.45), b[1] - L * math.sin(ang - 0.45)); h2 = (b[0] - L * math.cos(ang + 0.45), b[1] - L * math.sin(ang + 0.45))
    return path([a, b], False, stroke=col, stroke_width=w, fill='none', stroke_linecap='round') + path([b, h1, h2], True, fill=col)

def label(x, y, s, size=16, col=NAVY, anchor='middle', weight=700, fam='Alegreya Sans SC'):
    return '<text x="%.1f" y="%.1f" font-family="%s" font-size="%s" font-weight="%s" fill="%s" text-anchor="%s">%s</text>' % (x, y, fam, size, weight, col, anchor, esc(s))

def seam(Q, w=3.2): return path(Q, False, stroke=SEAM, stroke_width=w, fill='none', stroke_dasharray='9 5', stroke_linecap='round')

def piece(pc_id, model='hun'):
    return next(p for p in PIECES[model]['pieces'] if p['id'] == pc_id)

def outer(Q): return path(Q, fill=OUTF, stroke=OUTS, stroke_width=1.5)
def lining(Q, op=1): return path(Q, fill=LINF, stroke=LINS, stroke_width=1.5, fill_opacity=op)

def leg(model, measure=False, mirror=False):
    s = open(os.path.join(HERE, 'leg-%s.svg' % model)).read()
    if not measure:
        s = re.sub(r'<line class="pg-(m|h)"[^>]*/>', '', s)
        s = re.sub(r'<path class="pg-ar"[^>]*/>', '', s)
        s = re.sub(r'<circle class="pg-n"[^>]*/>', '', s)
        s = re.sub(r'<text class="pg-nt"[^>]*>\d</text>', '', s)
    if mirror: s = s.replace('<path class="pg-skin"', '<g transform="translate(200,0) scale(-1,1)"><path class="pg-skin"', 1).replace('</svg>', '</g></svg>')
    return s

# ---------- step drawings ----------
E = PIECES['hun']['edges']
def d_cut():
    A = pts(piece('A')['P']); B = pts(piece('B')['P'], dx=330)
    Qs = [A, B]; x0, y0, x1, y1 = bbox(Qs, 26)
    fab = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    back = [(x + 10, y - 10) for x, y in fab]
    c = path(back, fill='#3a3f4c', stroke=OUTS, stroke_width=1.2) + path(fab, fill=OUTF, stroke=OUTS, stroke_width=1.5)
    for Q in Qs: c += path(Q, fill='none', stroke='#f4efe2', stroke_width=2, stroke_dasharray='6 4')
    c += arrow((150, -120), (150, -290), '#f4efe2') + arrow((380, -110), (380, -260), '#f4efe2')
    c += label(120, -330, 'A', 34, '#f4efe2') + label(400, -300, 'B', 34, '#f4efe2') + label(x1 - 14, y0 + 30, '×2', 26, '#f4efe2', 'end')
    return svg(c, (x0 - 4, y0 - 16, x1 + 16, y1 + 6))

def d_facing():
    A = pts(piece('A')['P']); top = A[-1][1]; bot = A[0][1]
    G = [(-10, bot), (30, bot), (30, top), (-10, top)]
    c = outer(A) + lining(G, 0.95) + seam([(-10, bot), (-10, top)])
    c += arrow((80, -230), (36, -230)) + label(10, -250, 'G', 30) + label(150, -300, 'A', 34, '#f4efe2')
    return svg(c, bbox([A], 16))

def d_facing_b():
    B = pts(piece('B')['P']); top = B[-1][1]; bot = B[0][1]
    H = [(-12, bot), (22, bot), (22, top), (-12, top)]
    c = outer(B) + lining(H, 0.95) + seam([(-12, bot), (-12, top)])
    c += arrow((75, -230), (30, -230)) + label(5, -250, 'H', 30) + label(80, -300, 'B', 34, '#f4efe2')
    return svg(c, bbox([B], 16))

def d_slit():
    A = pts(piece('A')['P']); C = piece('C')['P']; bt = E['A']['bottom']
    apex = bt[2]; Cq = pts(C, dx=apex[0], dy=-apex[1])
    c = outer(A) + path(Cq, fill='#4a5060', stroke=OUTS, stroke_width=1.5, fill_opacity=0.92)
    sl = pts(bt[1:4]); c += seam([sl[0], sl[1]]) + seam([sl[1], sl[2]])
    c += label(apex[0], -apex[1] + 70, 'C', 30, '#f4efe2') + label(apex[0] + 120, -apex[1] - 60, 'A', 30, '#f4efe2')
    xs = [q[0] for q in Cq] + [apex[0] - 140, apex[0] + 170]; ys = [q[1] for q in Cq] + [-apex[1] - 120]
    return svg(c, (min(xs) - 10, min(ys) - 10, max(xs) + 10, max(ys) + 10))

def d_back():
    A = pts(piece('A')['P']); Bp = piece('B')['P']
    wmax = max(p[0] for p in E['A']['back']) + max(p[0] for p in E['B']['back'])
    X0 = wmax / 2 + 14
    B = pts(Bp, dx=2 * X0, mx=-1)
    c = outer(A) + outer(B) + seam(pts(E['A']['back'])) + seam(pts(E['B']['back'], dx=2 * X0, mx=-1))
    for h in (120, 220, 320):
        xa = max(p[0] for p in E['A']['back'] if abs(p[1] - h) < 6); c += arrow((xa + 4, -h), (X0 - 2, -h), SEAM, 2.4) + arrow((2 * X0 - xa - 4, -h), (X0 + 2, -h), SEAM, 2.4)
    c += label(110, -260, 'A', 34, '#f4efe2') + label(2 * X0 - 60, -260, 'B', 34, '#f4efe2')
    return svg(c, bbox([A, B], 14))

def d_lining():
    I = pts(piece('I')['P']); bt = E['A']['bottom']; apex = bt[2]
    C = pts(piece('C')['P'], dx=apex[0], dy=-apex[1])
    c = lining(I) + lining(C, 0.95) + seam([I[0], I[1]]) + seam([I[3], I[4]])
    c += label((I[4][0] + I[-2][0]) / 2 + 30, I[-1][1] + 40, 'I', 30) + label(apex[0], -apex[1] + 70, 'C', 26)
    return svg(c, bbox([I, C], 14))

def d_top():
    A = pts(piece('A')['P']); top = pts(E['A']['top'])
    D = pts(piece('D')['P'])
    band = [(x, y + 3) for x, y in top]
    c = outer(A) + path(band, False, stroke='#ffffff', stroke_width=6, fill='none', stroke_linejoin='round') + lining(D, 0.55) + seam(top, 3)
    ys = [q[1] for q in top]; xs = [q[0] for q in top]
    c += label(sum(xs) / len(xs), max(ys) + 50, 'D', 30, NAVY)
    return svg(c, (min(xs) - 20, min(ys) - 18, max(xs) + 20, max(ys) + 90))

def d_holes(kind):
    pc = piece('A' if kind == 'bh' else 'B'); Q = pts(pc['P']); c = outer(Q)
    for k in pc['mk']:
        if kind == 'bh' and k['t'] == 'bh':
            a, b = pts([k['a'], k['b']]); c += path([a, b], False, stroke='#f4efe2', stroke_width=3.2)
        if kind == 'btn' and k['t'] == 'btn':
            x, y = pts([k['p']])[0]; c += '<circle cx="%.1f" cy="%.1f" r="%.1f" fill="#d9d2bd" stroke="#f4efe2" stroke-width="1.2"/>' % (x, y, k['r'])
        if k['t'] == 'cl':
            a, b = pts([k['a'], k['b']]); c += path([a, b], False, stroke='#9aa3b5', stroke_width=1.2, stroke_dasharray='3 4')
    top = Q[-1][1]; bot = Q[0][1]
    if kind == 'bh': c += arrow((105, top + 18), (40, top + 18), ACC, 2.4) + label(112, top + 24, '11', 18, ACC, 'start')
    return svg(c, (-40, top - 14, 150, bot + 14))

def d_strap():
    s = leg('hun').replace('</svg>', '<path d="M40 333 L132 333" stroke="%s" stroke-width="5" stroke-linecap="round"/><circle cx="86" cy="330" r="26" fill="none" stroke="%s" stroke-width="2" stroke-dasharray="5 4"/><circle cx="85" cy="104" r="20" fill="none" stroke="%s" stroke-width="2" stroke-dasharray="5 4"/></svg>' % (LEA, ACC, ACC))
    return s

def d_pair():
    return '<div class="pair">' + leg('hun', mirror=True) + leg('hun') + '</div>'

def d_pieces(t):
    """All the pieces of one gaiter, laid out in rows, coloured by material."""
    order = ['A', 'B', 'D', 'E', 'C', 'C2', 'I', 'J', 'G', 'H', 'F']
    rowW, gap, x, y, rowH, c, allQ = 820, 26, 0, 0, 0, '', []
    for pid in order:
        P = piece(pid[0])['P']
        if pid in 'GH':  # long strips are drawn lying down
            P = [(p[1], p[0]) for p in P]
        mnx = min(p[0] for p in P); mxh = max(p[1] for p in P)
        w = max(p[0] for p in P) - mnx; h = mxh - min(p[1] for p in P)
        if x + w > rowW and x > 0: x, y, rowH = 0, y + rowH + gap, 0
        Q = pts(P, dx=x - mnx, dy=y + mxh)
        fill, st = (OUTF, OUTS) if pid in ('A', 'B', 'C') else ((LEA, '#5d3a1f') if pid == 'F' else (LINF, LINS))
        c += path(Q, fill=fill, stroke=st, stroke_width=1.5)
        cx = x + w / 2; cy = y + h / 2
        c += label(cx, cy + 10, pid[0], 30 if pid not in ('F', 'G', 'H') else 20, '#f4efe2' if pid in ('A', 'B', 'C', 'F') else NAVY)
        allQ.append(Q); x += w + gap; rowH = max(rowH, h)
    return svg(c, bbox(allQ, 10))

ICON = {
    'gen': '<svg viewBox="0 0 60 60" width="22mm"><circle cx="30" cy="30" r="29" fill="#eef1f8"/><path d="M19 13 H35 L42 20 V47 H19 Z" fill="#fff" stroke="#1f3a78" stroke-width="2"/><path d="M35 13 V20 H42" fill="none" stroke="#1f3a78" stroke-width="2"/><path d="M30 25 V40 M24 34 L30 40 L36 34" fill="none" stroke="#2f8f5b" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    'print': '<svg viewBox="0 0 60 60" width="22mm"><circle cx="30" cy="30" r="29" fill="#eef1f8"/><rect x="17" y="17" width="26" height="26" fill="#fff" stroke="#1d1d22" stroke-width="2"/><text x="30" y="34" font-family="IM Fell French Canon SC" font-size="9" text-anchor="middle">5 cm</text></svg>',
    'mock': '<svg viewBox="0 0 60 60" width="22mm"><circle cx="30" cy="30" r="29" fill="#eef1f8"/><circle cx="20" cy="40" r="5" fill="none" stroke="#1f3a78" stroke-width="2.4"/><circle cx="34" cy="44" r="5" fill="none" stroke="#1f3a78" stroke-width="2.4"/><path d="M23 36 L42 14 M30 40 L36 18" stroke="#1f3a78" stroke-width="2.4" stroke-linecap="round"/><path d="M10 22 H24" stroke="#2f8f5b" stroke-width="2" stroke-dasharray="3 3"/></svg>',
    'prep': '<svg viewBox="0 0 60 60" width="22mm"><circle cx="30" cy="30" r="29" fill="#eef1f8"/><path d="M14 40 H46 C46 31 40 25 31 25 H22 L14 40 Z" fill="#fff" stroke="#1f3a78" stroke-width="2.2" stroke-linejoin="round"/><path d="M24 25 V20 H36" fill="none" stroke="#1f3a78" stroke-width="2.2"/><path d="M20 47 Q22 44 20 41 M28 48 Q30 45 28 42 M36 48 Q38 45 36 42" fill="none" stroke="#9aa3b5" stroke-width="1.8"/></svg>',
}

STEP_FIG = [d_cut, d_facing, d_facing_b, d_slit, d_back, d_lining, d_top, lambda: d_holes('bh'), lambda: d_holes('btn'), d_strap, d_pair]

# ---------- page assembly ----------
CSS = open(os.path.join(HERE, 'guide.css')).read()

def page(inner, cls='', n=None, t=None):
    head = ''
    if t is not None:
        head = ('<header class="run"><img src="%s" alt=""><span class="run-reg">%s</span><span class="run-r">%s</span></header>' % (LOGO['horn-navy'], REG, esc(t['running'])) +
                '<footer class="foot"><span class="foot-dep"><img src="%s" alt="">Dépôt de la Catalogne</span><span>%s · %s %d</span></footer>' % (LOGO['depot-navy'], esc(t['version'].format(v=VERSION)), esc(t['page']), n))
    return '<section class="page %s">%s%s</section>' % (cls, head, inner)

def build_html(lg):
    t = T[lg]; pages = []
    # cover
    pages.append(page(
        '<div class="frame"><img class="cover-horn" src="%s" alt="9e Léger"><p class="cover-reg">%s</p>' % (LOGO['horn-navy'], REG) +
        '<div class="cover-mid"><p class="cover-kicker">%s</p><h1>%s</h1><p class="cover-models">%s</p></div>' % (esc(t['kicker']), esc(t['title']), esc(t['models'])) +
        '<p class="cover-note">%s</p><p class="cover-ver">%s · %s</p>' % (esc(t['cover_note']), esc(t['version'].format(v=VERSION)), esc(t['lang'])) +
        '<p class="cover-dep"><img src="%s" alt="">Dépôt de la Catalogne</p></div>' % LOGO['depot-navy'], 'cover'))
    n = 2
    # the object + contents
    toc = '<nav class="toc"><h4>%s</h4><ol>%s</ol></nav>' % (esc(t['toc_h']), ''.join('<li>%s</li>' % esc(x) for x in t['toc']))
    obj = ('<h2>%s</h2>' % esc(t['obj_h']) + ''.join('<p class="lead">%s</p>' % esc(p) for p in t['obj_p']) +
           '<div class="models">' +
           '<div class="model"><div class="fig">%s</div><h3>%s</h3><p>%s</p></div>' % (leg('hun'), esc(t['m_hun_t']), esc(t['m_hun_p'])) +
           '<div class="model"><div class="fig">%s</div><h3>%s</h3><p>%s</p></div>' % (leg('plain'), esc(t['m_toile_t']), esc(t['m_toile_p'])) +
           '</div><div class="std"><h3>★ %s</h3><p>%s</p></div>' % (esc(t['std_h']), esc(t['std_p'])))
    pages.append(page('<div class="grid-toc">%s<div>%s</div></div>' % (toc, obj), '', n, t)); n += 1
    # sources
    src = '<h2>%s</h2><p class="muted">%s</p><ol class="tl">%s</ol>' % (esc(t['src_h']), esc(t['src_intro']),
          ''.join('<li><span class="yr">%s</span><p>%s</p></li>' % (esc(y), esc(x)) for y, x in t['src']))
    pages.append(page(src, '', n, t)); n += 1
    fig = lambda i, cls: '<figure class="%s"><img src="%s" alt=""><figcaption>%s</figcaption></figure>' % (cls, REFIMG[REFS[i]], esc(t['imgs'][i]))
    imgs = ('<h2>%s</h2><p class="muted">%s</p><div class="refs3">%s</div><div class="refs2">%s</div>' %
            (esc(t['img_h']), esc(t['img_intro']), fig(0, 'r') + fig(1, 'r') + fig(2, 'r'), fig(3, 'r2') + fig(4, 'r2')))
    pages.append(page(imgs, '', n, t)); n += 1
    # materials + pieces
    rows = ''.join('<tr><th>%s</th><td>%s</td><td>%s</td></tr>' % tuple(esc(x) for x in r) for r in t['mat'])
    mat = ('<h2>%s</h2><table class="mat"><thead><tr>%s</tr></thead><tbody>%s</tbody></table>' % (esc(t['mat_h']), ''.join('<th>%s</th>' % esc(x) for x in t['mat_cols']), rows) +
           '<p class="tools"><strong>%s.</strong> %s</p>' % (esc(t['tools_h']), esc(t['tools'])))
    legend = ('<div class="legend"><span><i style="background:%s"></i>%s</span><span><i style="background:%s;border-color:%s"></i>%s</span><span><i style="background:%s"></i>%s</span><span><b class="sw"></b>%s</span></div>' %
              (OUTF, esc(t['leg_outer']), LINF, LINS, esc(t['leg_lining']), LEA, esc(t['leg_leather']), esc(t['leg_seam'])))
    pl = '<ul class="pcs">%s</ul>' % ''.join('<li><b>%s</b> %s <em>%s</em></li>' % (esc(a), esc(b), esc(c)) for a, b, c in t['pcs'])
    pcs = '<h2>%s</h2><p class="muted">%s</p><div class="pieces-fig">%s</div>%s%s' % (esc(t['pcs_h']), esc(t['pcs_intro']), d_pieces(t), legend, pl)
    pages.append(page(mat + pcs, '', n, t)); n += 1
    # before you start
    icons = [leg('hun', measure=True), ICON['gen'], ICON['print'], ICON['mock'], ICON['prep']]
    cards = ''.join('<div class="prep"><div class="pfig">%s</div><div><h3><span class="num">%d</span>%s</h3><p>%s</p></div></div>' % (icons[i] if i else '<div class="pleg">%s</div>' % icons[0], i + 1, esc(h), esc(p)) for i, (h, p) in enumerate(t['prep']))
    pages.append(page('<h2>%s</h2><div class="preps">%s</div>' % (esc(t['prep_h']), cards), '', n, t)); n += 1
    # steps, four per page
    st = t['steps']
    for k in range(0, len(st), 4):
        cardsS = ''.join('<div class="step"><div class="sfig">%s</div><h3><span class="num">%d</span>%s</h3><p>%s</p></div>' % (STEP_FIG[i](), i + 1, esc(st[i][0]), esc(st[i][1])) for i in range(k, min(k + 4, len(st))))
        extra = ''
        if k + 4 >= len(st):
            extra = '<div class="tips"><div class="tip"><h4>%s</h4><p>%s</p></div><div class="tip"><h4>%s</h4><p>%s</p></div></div>' % (esc(t['tip1_h']), esc(t['tip1']), esc(t['tip2_h']), esc(t['tip2']))
        pages.append(page(('<h2>%s</h2>' % esc(t['steps_h']) if k == 0 else '') + '<div class="steps">%s</div>%s' % (cardsS, extra), '', n, t)); n += 1
    # wearing, credits
    wear = '<h2>%s</h2><ul class="wear">%s</ul>' % (esc(t['wear_h']), ''.join('<li>%s</li>' % esc(w) for w in t['wear']))
    cred = '<h2>%s</h2><p>%s</p><p class="made"><img src="%s" alt="">%s</p>' % (esc(t['cred_h']), esc(t['cred_p']), LOGO['horn-navy'], esc(t['cred_made']))
    pages.append(page(wear + cred, '', n, t)); n += 1
    # back cover: the regiment first, the depot small; no other marks
    pages.append(page('<div class="frame back"><img class="cover-horn" src="%s" alt=""><p class="cover-reg">%s</p>'
                      '<p class="cover-dep"><img src="%s" alt="">Dépôt de la Catalogne</p><p class="cover-ver">%s</p></div>' %
                      (LOGO['horn-navy'], REG, LOGO['depot-navy'], esc(t['version'].format(v=VERSION))), 'cover'))
    fonts = os.path.join(HERE, 'fonts')
    return ('<!DOCTYPE html><html lang="%s"><head><meta charset="utf-8"><title>%s</title><style>%s</style></head><body>%s</body></html>' %
            (lg, esc(t['title'] + ' · ' + t['kicker']), CSS.replace('FONTS/', 'file://' + fonts + '/'), ''.join(pages)))

def main(langs):
    os.makedirs(OUT, exist_ok=True)
    for lg in langs:
        h = build_html(lg)
        tmp = os.path.join(tempfile.gettempdir(), 'guide-%s.html' % lg)
        open(tmp, 'w').write(h)
        pdf = os.path.join(OUT, 'guetres-guide-%s.pdf' % lg)
        subprocess.run(['google-chrome', '--headless=new', '--no-sandbox', '--disable-gpu', '--no-pdf-header-footer', '--print-to-pdf=' + pdf, 'file://' + tmp], check=True, stderr=subprocess.DEVNULL)
        subprocess.run(['pdftoppm', '-jpeg', '-jpegopt', 'quality=82', '-r', '40', '-f', '1', '-l', '1', '-singlefile', pdf, os.path.join(OUT, 'guetres-guide-%s' % lg)], check=True)
        print(lg, os.path.getsize(pdf))

if __name__ == '__main__':
    main(sys.argv[1:] or ['ca', 'en', 'fr', 'it', 'de'])
