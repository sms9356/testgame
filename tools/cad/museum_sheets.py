# 역사관 · 천문관 치수 도면 (평면 · 설비 평면 · 단면) → docs/floorplans/<건물>/NN_이름.svg + .dxf
#   python tools/cad/museum_sheets.py <dorm_json.mjs 출력.json> <출력 폴더>
#   설계 파일(histPlan.js · astroPlan.js)의 숫자를 그대로 그린다. SVG 는 보기용, DXF 는 실제 치수(mm · 층(layer) 나눔 · R12). 좌표: x 동, 위쪽 = 북
import json, math, os, sys
J = json.load(open(sys.argv[1], encoding='utf8')); OUT = sys.argv[2]; os.makedirs(OUT, exist_ok=True)
D, IX, IZ, ZW, GX, RM, CO, WINS, EXT, ST, KIT, MT = (J[k] for k in ('D', 'IX', 'IZ', 'ZW', 'GX', 'ROOMS', 'CORRS', 'WINS', 'EXTDOORS', 'ST', 'KIT', 'META')); T, P, FH, CE, H = D['T'], D['P'], D['FH'], D['CEIL'], D['H']; W2, D2 = D['W'] / 2, D['D'] / 2; DM = J.get('DOME'); rid = {r['id']: r for r in RM}
LAY = dict(WALL=(7, '#1c2733', 1.4), PART=(8, '#44525e', 1.1), WIN=(4, '#2d7fa6', .9), DOOR=(30, '#8a5a2a', .9), STAIR=(9, '#6b7780', .7), ITEM=(252, '#5b7486', .7), CASE=(40, '#a9772c', 1.0), ROUTE=(3, '#2e9a57', 1.6), DIM=(1, '#a33c2b', .6), TEXT=(7, '#1c2733', .6), AXIS=(11, '#c58b78', .5), LIGHT=(2, '#c79a12', .9), CIRC=(6, '#8a3fa8', .8), SWITCH=(5, '#1f5fb0', 1.0), POWER=(150, '#1f5fb0', .9), PANEL=(5, '#12306a', 1.6), FIRE=(1, '#c02a1c', 1.0), EXIT=(3, '#1a7a40', 1.0), VENT=(140, '#2a8a9a', .9), SLAB=(8, '#7b868d', 1.0), EARTH=(33, '#9b8a6a', .6))
class Sheet:
    def __init__(s, no, name, title, box, sc):   # box = 도면 범위 (m) x1 y1 x2 y2, sc = 1m 의 화면 크기
        s.no, s.name, s.title, s.b, s.k = no, name, title, box, sc; s.svg, s.top, s.ent, s.used = [], [], [], set()   # top: 글씨는 맨 위에 (가구에 가리지 않게)
    def X(s, x): return round((x - s.b[0]) * s.k + 24, 2)
    def Y(s, y): return round((s.b[3] - y) * s.k + 24, 2)
    def st(s, l, fill='none', w=None, dash=None): s.used.add(l); c = LAY[l]; return 'fill="%s" stroke="%s" stroke-width="%.2f"%s' % (fill, c[1], w or c[2], ' stroke-dasharray="%s"' % dash if dash else '')
    def poly(s, l, pts, close=True, fill='none', w=None, dash=None):
        s.svg.append('<path d="M%s%s" %s/>' % (' L'.join('%s %s' % (s.X(x), s.Y(y)) for x, y in pts), 'Z' if close else '', s.st(l, fill, w, dash)))
        s.ent += ['0', 'POLYLINE', '8', l, '66', '1', '70', '1' if close else '0', '10', '0', '20', '0', '30', '0']
        for x, y in pts: s.ent += ['0', 'VERTEX', '8', l, '10', '%.1f' % (x * 1000), '20', '%.1f' % (y * 1000), '30', '0']
        s.ent += ['0', 'SEQEND', '8', l]
    def rect(s, l, x1, x2, y1, y2, fill='none', **o): s.poly(l, [(x1, y1), (x2, y1), (x2, y2), (x1, y2)], True, fill, **o)
    def line(s, l, a, b, **o): s.poly(l, [a, b], False, **o)
    def circ(s, l, x, y, r, fill='none', w=None, dash=None): s.svg.append('<circle cx="%s" cy="%s" r="%.2f" %s/>' % (s.X(x), s.Y(y), r * s.k, s.st(l, fill, w, dash))); s.ent += ['0', 'CIRCLE', '8', l, '10', '%.1f' % (x * 1000), '20', '%.1f' % (y * 1000), '30', '0', '40', '%.1f' % (r * 1000)]
    def arc(s, l, x, y, r, a0, a1): n = 12; s.poly(l, [(x + r * math.cos(a0 + (a1 - a0) * i / n), y + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)], False)
    def text(s, x, y, t, h=.16, l='TEXT', a='middle', rot=0, b=False):
        s.used.add(l); s.top.append('<text x="%s" y="%s" font-size="%.1f" fill="%s" stroke="#fbfaf6" stroke-width="3" stroke-linejoin="round" paint-order="stroke" text-anchor="%s"%s%s>%s</text>' % (s.X(x), round(s.Y(y) + h * s.k * .35, 2), h * s.k, LAY[l][1], a, ' font-weight="700"' if b else '', ' transform="rotate(%d %s %s)"' % (-rot, s.X(x), s.Y(y)) if rot else '', t.replace('&', '&amp;').replace('<', '&lt;')))
        j = dict(start=0, middle=1, end=2)[a]; s.ent += ['0', 'TEXT', '8', l, '10', '%.1f' % (x * 1000), '20', '%.1f' % (y * 1000), '30', '0', '40', '%.0f' % (h * 1000), '1', t, '50', str(rot), '7', 'KR', '72', str(j), '11', '%.1f' % (x * 1000), '21', '%.1f' % (y * 1000), '31', '0', '73', '2']
    def dim(s, a, b, off=0, t=None):   # 가로 또는 세로 치수선
        v = abs(a[0] - b[0]) < 1e-6; p, q = ((a[0] + off, a[1]), (b[0] + off, b[1])) if v else ((a[0], a[1] + off), (b[0], b[1] + off)); s.line('DIM', p, q); m = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); d = math.hypot(b[0] - a[0], b[1] - a[1])
        for e, o in ((p, a), (q, b)): s.line('DIM', (e[0] - .06, e[1] - .06), (e[0] + .06, e[1] + .06), w=1.2); off and s.line('DIM', o, (e[0] + (.08 * (1 if off > 0 else -1) if v else 0), e[1] + (0 if v else .08 * (1 if off > 0 else -1))), w=.35)
        s.text(m[0] - (.12 if v else 0), m[1] + (0 if v else .12), t or '{:,}'.format(round(d * 1000)), .13, 'DIM', rot=90 if v else 0)
    def save(s):
        w, h = s.X(s.b[2]) + 24, s.Y(s.b[1]) + 74; f = '%s/%s_%s' % (OUT, s.no, s.name); foot = '<path d="M12 %.0f H%.0f" stroke="#1c2733"/><text x="24" y="%.0f" font-size="19" font-weight="700" fill="#1c2733">%s</text><text x="%.0f" y="%.0f" font-size="13" text-anchor="end" fill="#1c2733">%s · 치수 mm · 도면 번호 %s</text>' % (h - 44, w - 12, h - 18, s.title, w - 24, h - 18, MT['title'], s.no)
        open(f + '.svg', 'w', encoding='utf8', newline='\n').write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %.0f %.0f" font-family="Malgun Gothic, Noto Sans KR, sans-serif"><rect width="100%%" height="100%%" fill="#fbfaf6"/>\n%s\n%s</svg>\n' % (w, h, '\n'.join(s.svg + s.top), foot))
        L = sorted(s.used); tb = ['0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1009', '9', '$DWGCODEPAGE', '3', 'ANSI_949', '9', '$INSUNITS', '70', '4', '0', 'ENDSEC', '0', 'SECTION', '2', 'TABLES', '0', 'TABLE', '2', 'LTYPE', '70', '1', '0', 'LTYPE', '2', 'CONTINUOUS', '70', '0', '3', 'Solid', '72', '65', '73', '0', '40', '0', '0', 'ENDTAB', '0', 'TABLE', '2', 'LAYER', '70', str(len(L))]
        for l in L: tb += ['0', 'LAYER', '2', l, '70', '0', '62', str(LAY[l][0]), '6', 'CONTINUOUS']
        tb += ['0', 'ENDTAB', '0', 'TABLE', '2', 'STYLE', '70', '1', '0', 'STYLE', '2', 'KR', '70', '0', '40', '0', '41', '1', '50', '0', '71', '0', '42', '200', '3', 'malgun.ttf', '4', '', '0', 'ENDTAB', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES']
        s.text(s.b[0] + 1, s.b[1] - .4, s.title, .3, a='start'); open(f + '.dxf', 'w', encoding='cp949', newline='\r\n', errors='replace').write('\n'.join(tb + s.ent + ['0', 'ENDSEC', '0', 'EOF', '']))
        print(os.path.basename(f), len(s.svg))
gap = lambda r: r.get('gap') or [r['x1'] + .12, r['x2'] - .12]
def shell(s, l, soft=False):   # 벽 · 창 · 문 · 계단
    for sd in 'NSEW':
        cut = sorted([(w['c'] - w['w'] / 2, w['c'] + w['w'] / 2, w) for w in WINS if w['s'] == sd and (w['l'] == l or w['k'] == 'strip' and l == 0)] + [(d['c'] - d['w'] / 2, d['c'] + d['w'] / 2, None) for d in EXT if d['s'] == sd and d['l'] == l], key=lambda q: q[0]); L = W2 if sd in 'NS' else D2 - T; a = -L
        def seg(u, v, y='WALL', f='#2b3947'):
            n = {'N': (u, v, D2 - T, D2), 'S': (u, v, -D2, -D2 + T), 'E': (W2 - T, W2, -v, -u), 'W': (-W2, -W2 + T, -v, -u)}[sd]; s.rect(y, *n, fill=f)
        for u, v, w in cut + [(L, L, 0)]:
            v > a and u > a and seg(a, u)
            if w: seg(u, v, 'WIN', '#dbeef6')
            a = v
    for r in RM:
        if r['lvl'] != l: continue
        q = 1 if r['n'] else -1; y1, y2 = sorted((q * (ZW - P / 2), q * (ZW + P / 2))); gs = [gap(r)] if r.get('open') else [[x - .45, x + .45] for x in r['door']]; a = r['x1'] - (P if r['b'][0] else 0)
        for u, v in gs + [[r['x2'] + (P if r['b'][1] < len(GX) - 2 else 0)] * 2]: u - a > .02 and s.rect('PART', a, u, y1, y2, fill='#6d7a84'); a = v
        if r['b'][1] < len(GX) - 2: x = GX[r['b'][1] + 1]; s.rect('PART', x - P / 2, x + P / 2, *sorted((-r['z1'], -r['z2'])), fill='#6d7a84')
        for x in r.get('door', []): s.line('DOOR', (x - .45, q * ZW), (x - .45, q * (ZW + .9)), w=1.6); s.arc('DOOR', x - .45, q * ZW, .9, 0, q * math.pi / 2)
    for d in EXT:
        if d['l'] == l: [(s.line('DOOR', (k * d['w'] / 2, -D2), (k * d['w'] / 2, -D2 - d['w'] / 2), w=1.6), s.arc('DOOR', k * d['w'] / 2, -D2, d['w'] / 2, -math.pi / 2, -math.pi if k > 0 else 0)) for k in (-1, 1)]; s.text(0, -D2 - 1.35, '▲ 주출입구', .18)
    for i in range(ST['N']):
        for (x1, x2), z in ((ST['a'], ST['zs'] - i * ST['RUN']), (ST['b'], ST['zl'] + i * ST['RUN'])): s.line('STAIR', (x1, -z), (x2, -z))
    s.rect('STAIR', ST['a'][1], ST['b'][0], -ST['zs'], -ST['zl'], fill='#c9ced0'); m = (ST['a'][0] + ST['a'][1]) / 2 if not l else (ST['b'][0] + ST['b'][1]) / 2; s.line('STAIR', (m, -ST['zs'] - .1), (m, -ST['zl'] + .1), w=1.2); s.text(m, -ST['zs'] - .22, 'UP' if not l else 'DN', .15)
    if DM and l: [s.line('STAIR', (DM['x1'], -(DM['z0'] - k * DM['RUN'])), (DM['x'], -(DM['z0'] - k * DM['RUN']))) for k in range(DM['N'])]; s.rect('STAIR', DM['x'], DM['x2'], -DM['z2'], -DM['z1'], fill='#e3eadb'); s.circ('SLAB', DM['cx'], -DM['cz'], DM['hole'], dash='7 4'); s.circ('SLAB', DM['cx'], -DM['cz'], DM['r'] + .15, dash='2 3')
LBL = dict(TLIN='연표판', TROF='우승컵 진열장', HCSA='유리 진열장', TCAP='타임캡슐', MODL='학교 모형', GBKS='방명록', INFO='안내대', UNIF='옛 교복', ORGN='풍금', OBRD='칠판', STOV='조개탄 난로', XPNL='자료 판', VITA='진열장', VITB='진열장', VITC='진열장', VITD='진열장', VITE='진열장', MTBL='탁자', CHBD='칠판', PLTB='태양계 모형', PCOL='망원경 기둥', PROJ='투영기', VTLA='운석 진열장', VTLB='기구 진열장', CELG='천구의', SBRD='성도판', OCON='관측 조작대', SRCK='장비 랙', TPIR='망원경', ODSK2='관측 책상', CABN='공구함', DCHN='돔 손사슬', DCBX='슬릿 단추함', DESK='책상', MPNL='MP', FRCV='수신기', COPIER='복사기', SCBX='망원경 상자', TRPS='소형 망원경', HYDB='소화전')
def box(k): c = k['c']; return k['x'] + k.get('cx', 0) - c[0], k['x'] + k.get('cx', 0) + c[0], -(k['z'] + k.get('cz', 0)) - c[1], -(k['z'] + k.get('cz', 0)) + c[1]
def plan(l):
    s = Sheet('0%d' % (l + 1), 'plan_%df' % (l + 1), '%d층 평면도 — 전시 · 가구 배치와 관람 동선' % (l + 1), (-W2 - 1.6, -D2 - 2.3, W2 + 1.6, D2 + 1.7), 62)
    for r in RM + CO: r['lvl'] == l and s.rect('AXIS', r['x1'], r['x2'], -r['z2'], -r['z1'], fill=dict(gen='#f0f1ec', off='#f4ecda', read='#efe6d2', ind='#e6e7e3', dome='#e0ebda', proj='#dfe1ee').get(r['fin'], '#f1efe8'), w=.01)
    shell(s, l)
    for k in KIT:
        if k['f'] != l or 'c' not in k or k.get('deck') or k['m'] == 'COL': continue
        n = k['m'].split('_')[-1]; ex = n in ('TLIN', 'TROF', 'HCSA', 'MODL', 'XPNL', 'SBRD', 'CELG', 'PLTB', 'UPLT', 'ORGN') or n[:3] in ('VIT', 'VTL', 'TCP'); s.rect('CASE' if ex else 'ITEM', *box(k), fill='#fbf0d6' if ex else '#ffffff')
    seen = set()
    for k in KIT:
        n = k['m'].split('_')[-1]
        if k['f'] == l and n in LBL and (n, round(k['x'] / 1.6), round(k['z'] / 1.2)) not in seen: seen.add((n, round(k['x'] / 1.6), round(k['z'] / 1.2))); thin = min(k.get('c', [.05, .05])[:2]) < .15; q = .36 if thin else 0; s.text(k['x'] + math.sin(k['ry']) * q, -k['z'] - math.cos(k['ry']) * q, LBL[n], .125)
    for f, pts in J.get('ROUTE', []):
        if f != l: continue
        s.poly('ROUTE', [(x, -z) for x, z in pts], False, dash='9 5')
        for a, b in list(zip(pts, pts[1:]))[::2]: x, y = (a[0] + b[0]) / 2, -(a[1] + b[1]) / 2; t = math.atan2(-(b[1] - a[1]), b[0] - a[0]); s.poly('ROUTE', [(x + .16 * math.cos(t), y + .16 * math.sin(t)), (x + .12 * math.cos(t + 2.5), y + .12 * math.sin(t + 2.5)), (x + .12 * math.cos(t - 2.5), y + .12 * math.sin(t - 2.5))], True, '#2e9a57')
    for n, a in J['ANCHORS'].items(): a[3] == l and (s.circ('FIRE', a[0], -a[1], .11, '#fff'), s.text(a[0], -a[1], '!', .15, 'FIRE', b=True))
    bx = [box(k) for k in KIT if k['f'] == l and 'c' in k and not k.get('deck') and k['m'] != 'COL']
    for r in RM:   # 방 이름은 가구와 겹치지 않는 자리에
        if r['lvl'] != l: continue
        t = '%s  %.1f㎡' % (r['name'], (r['x2'] - r['x1']) * (r['z2'] - r['z1'])); w = len(t) * .062; best = None
        for i in range(24):
            for x in (r['cx'], r['x1'] + w + .15, r['x2'] - w - .15):
                y = -r['z2'] + .25 + i * (r['z2'] - r['z1'] - .5) / 23; c = sum(1 for a, b, e, f in bx if a - .05 < x + w and b + .05 > x - w and e - .14 < y and f + .14 > y) * 10 + abs(y + (r['z1'] + r['z2']) / 2) * .3 + (r.get('stair') or r.get('stairTop') or 0) * (3 if -ST['zs'] < y < -ST['zl'] else 0)
                if best is None or c < best[0]: best = (c, x, y)
        s.text(best[1], best[2], t, .19, b=True)
    s.text(W2 - T - .7, .0, '복도 %.1fm' % (2 * D['CORR']), .16)
    for i, x in enumerate(GX): s.line('AXIS', (x, -D2 - .3), (x, D2 + 1.05), dash='12 4 2 4'); s.circ('AXIS', x, D2 + 1.25, .18, '#fff'); s.text(x, D2 + 1.25, str(i + 1), .15)
    [s.dim((a, D2 + .1), (b, D2 + .1), .55) for a, b in zip(GX, GX[1:])]; s.dim((-W2, -D2), (W2, -D2), -.75)
    for z1, z2 in ((-D2, -ZW), (-ZW, ZW), (ZW, D2)): s.dim((-W2, -z2), (-W2, -z1), -.55)
    s.dim((W2, -D2), (W2, D2), .8); DM and l and (s.dim((DM['x'], -DM['z2'] + .5), (DM['x2'], -DM['z2'] + .5)), s.dim((DM['cx'] - DM['hole'], -DM['cz'] + .9), (DM['cx'] + DM['hole'], -DM['cz'] + .9), 0, '지붕 구멍 Ø{:,}'.format(round(DM['hole'] * 2000))), s.text(6.5, -DM['z2'] + .25, '관측 마루 +%d (계단 %d단 × %.0f)' % (DM['H'] * 1000, DM['N'], DM['RISE'] * 1000), .15))
    s.line('ROUTE', (-W2, -D2 - 1.9), (-W2 + .8, -D2 - 1.9), dash='9 5'); s.text(-W2 + .95, -D2 - 1.9, '관람 동선', .15, a='start'); s.circ('FIRE', -W2 + 2.6, -D2 - 1.9, .11, '#fff'); s.text(-W2 + 2.6, -D2 - 1.9, '!', .15, 'FIRE'); s.text(-W2 + 2.85, -D2 - 1.9, '조사 지점', .15, a='start'); s.rect('CASE', -W2 + 4.4, -W2 + 4.8, -D2 - 2.0, -D2 - 1.8, fill='#fbf0d6'); s.text(-W2 + 4.95, -D2 - 1.9, '전시물', .15, a='start'); s.save()
def mep(l):
    s = Sheet('0%d' % (l + 3), 'elec_fire_%df' % (l + 1), '%d층 설비 평면도 — 전등 회로 · 스위치 · 분전반 · 콘센트 · 소방 · 환기' % (l + 1), (-W2 - 1.6, -D2 - 4.1, W2 + 1.6, D2 + .9), 62); shell(s, l)
    CC = dict(L1='#c0392b', L2='#1f5fb0', L3='#1d8a4a', P1='#8a3fa8')
    def fl(x, y, r): w, h = (.32, 1.26) if r else (1.26, .32); s.rect('LIGHT', x - w / 2, x + w / 2, y - h / 2, y + h / 2, fill='#fff7d6'); s.circ('LIGHT', x, y, .09, '#c79a12')
    def sw(x, y, r): s.circ('SWITCH', x + math.sin(r) * .12, y - math.cos(r) * .12, .07, '#1f5fb0')
    def out(x, y, r): x += math.sin(r) * .14; y -= math.cos(r) * .14; s.circ('POWER', x, y, .11, '#fff'); [s.line('POWER', (x - .05, y + k), (x + .05, y + k)) for k in (-.035, .035)]
    def det(x, y, k): s.rect('FIRE', x - .14, x + .14, y - .14, y + .14, fill='#fff') if k == 'smk' else s.arc('FIRE', x, y - .06, .16, 0, math.pi) or s.line('FIRE', (x - .16, y - .06), (x + .16, y - .06)); k == 'smk' and s.text(x, y, 'S', .15, 'FIRE')
    def ext(x, y): s.poly('FIRE', [(x - .15, y - .12), (x + .15, y - .12), (x, y + .16)], True, '#fff'); s.text(x, y - .04, '소', .09, 'FIRE')
    def hyd(x, y): s.rect('FIRE', x - .34, x + .34, y - .12, y + .12, fill='#fff'); s.poly('FIRE', [(x - .34, y - .12), (x + .34, y - .12), (x + .34, y + .12)], True, '#c02a1c')
    def exi(x, y): s.circ('EXIT', x, y, .13, '#1a7a40'); s.line('EXIT', (x - .09, y), (x + .09, y))
    def gui(x, y): s.rect('EXIT', x - .18, x + .18, y - .08, y + .08, fill='#e8f6ec')
    def eml(x, y): [s.circ('LIGHT', x + k * .09, y, .08, '#f2c230') for k in (-1, 1)]
    def fan(x, y): s.rect('VENT', x - .16, x + .16, y - .16, y + .16, fill='#fff'); s.line('VENT', (x - .16, y - .16), (x + .16, y + .16)); s.line('VENT', (x - .16, y + .16), (x + .16, y - .16))
    def track(x, y, L, r, n): dx, dy = (0, 1) if abs(math.sin(r)) > .5 else (1, 0); s.line('CIRC', (x - dx * L / 2, y - dy * L / 2), (x + dx * L / 2, y + dy * L / 2), w=2); [s.circ('CIRC', x + dx * L * ((i + .5) / n - .5), y + dy * L * ((i + .5) / n - .5), .08, '#f0dcff') for i in range(n)]
    for q in J['LIGHTS']:
        if q['lvl'] != l: continue
        c = CC.get(q['br'], '#444'); [fl(x, -z, r) for x, z, r in q['lamps']]; p = (q['sw'][0], -q['sw'][1]); sw(*p, q['sw'][2]); rest = [(x, -z) for x, z, _ in q['lamps']]; prev = (p[0] + math.sin(q['sw'][2]) * .12, p[1] - math.cos(q['sw'][2]) * .12)
        while rest: n = min(rest, key=lambda t: math.hypot(t[0] - prev[0], t[1] - prev[1])); rest.remove(n); s.used.add('CIRC'); s.poly('CIRC', [prev, n], False); prev = n
        s.text(q['lamps'][0][0] + .28, -q['lamps'][0][1] + .30, 'LP-%d %s' % (l + 1, q['br']), .12, 'CIRC', b=True)
    for f, x, z, L, r, n, *_ in J.get('RAILS', []): f == l and (track(x, -z, L, r, n), s.text(x + .22, -z, 'P1 레일', .11, 'CIRC', rot=90))
    for _id, f, _n, on, (x, z, r) in J.get('RAILSW', []): f == l and (sw(x, -z, r), [s.line('CIRC', (x + math.sin(r) * .12, -z - math.cos(r) * .12), (J['RAILS'][i][1], -J['RAILS'][i][2]), dash='3 3') for i in on])   # 레일 스위치
    for q in J['OUTLETS']: q[0] == l and (out(q[1], -q[2], q[3]), s.text(q[1] + math.sin(q[3]) * .38, -q[2] - math.cos(q[3]) * .38, q[4], .11, 'POWER'))
    for k, (x, z, r, f) in J['PANEL_AT'].items():
        if f == l: a, b = (.12, .40 if k == 'MP' else .27) if abs(math.sin(r)) > .5 else (.27, .10); s.rect('PANEL', x + math.sin(r) * .12 - a, x + math.sin(r) * .12 + a, -z - math.cos(r) * .10 - b, -z - math.cos(r) * .10 + b, fill='#12306a'); s.text(x + math.sin(r) * .55, -z - math.cos(r) * .32, k, .15, 'PANEL', b=True)
    for q in J['DETECT']: q[0] == l and det(q[1], -q[2], q[3])
    for q in J['EXTS']: q[0] == l and ext(q[1], -q[2])
    for q in J['HYDRANT']: q[0] == l and hyd(q[1], -q[2] - .12)
    for q in J['EXITS']: q[0] == l and exi(q[1], -q[2] + (.22 if q[2] > 2 else -.22))
    for q in J['GUIDES']: q[0] == l and gui(q[1], -q[2] - .1)
    for q in J['EMLS']: q[0] == l and eml(q[1], -q[2] - .1)
    for q in J.get('FANS', []): q[0] == l and fan(q[1], -q[2] + (.2 if q[2] > 0 else -.2))
    for r in RM: r['lvl'] == l and s.text(r['x1'] + .15, -r['z1'] - .2, r['name'], .13, a='start')
    x, y = -W2, -D2 - 1.8; it = [(lambda a, b: fl(a, b, 0), '형광등 32W × 2'), (lambda a, b: sw(a, b, 0), '스위치 (바닥에서 1.2m)'), (lambda a, b: out(a, b, 0), '2구 접지 콘센트 (0.3m)'), (lambda a, b: s.rect('PANEL', a - .25, a + .25, b - .1, b + .1, fill='#12306a'), '분전반 (MP · LP)'), (lambda a, b: det(a, b, 'smk'), '연기 감지기'), (lambda a, b: det(a, b, 'dif'), '차동식 열감지기'), (lambda a, b: hyd(a, b), '옥내소화전함 · 발신기'), (lambda a, b: ext(a, b), '분말 소화기 3.3kg'), (lambda a, b: exi(a, b), '피난구유도등'), (lambda a, b: gui(a, b), '통로유도등 (바닥에서 0.62m)'), (lambda a, b: eml(a, b), '비상조명등'), (lambda a, b: fan(a, b), '벽 환풍기 Ø250')]
    if J.get('RAILS'): it.append((lambda a, b: track(a, b, .9, 0, 2), '전시 레일 조명 (갓 Ø110 · 1.1m 간격)'))
    dx = (2 * W2) / 4
    for i, (fn, t) in enumerate(it): a, b = x + .7 + (i % 4) * dx, y - (i // 4) * .52; fn(a, b); s.text(a + .75, b, t, .14, a='start')
    s.save()
def sect(no, name, title, ax, at, look):   # ax 'x': x = at 에서 잘라 look 쪽을 본다 (가로 = 북 ← → 남) · 'z': z = at 에서 잘라 북쪽을 본다
    S_ = D2 if ax == 'x' else W2; s = Sheet(no, name, title, (-S_ - 2.4, -1.2, S_ + 2.6, 11.6 if DM else 9.6), 62); w = lambda x, z: z if ax == 'x' else x
    s.line('EARTH', (-S_ - 2.2, 0), (S_ + 2.2, 0), w=2); [s.line('EARTH', (-S_ - 2 + i * .5, 0), (-S_ - 2.2 + i * .5, -.2)) for i in range(int((2 * S_ + 4) / .5) + 1)]; s.rect('SLAB', -S_, S_, -.2, 0, fill='#b8bfc3')
    def hole(lo, hi):   # 자른 면에 걸리는 지붕 구멍
        if not DM: return None
        d = at - (DM['cx'] if ax == 'x' else DM['cz']); return None if abs(d) >= DM['hole'] else [(DM['cz'] if ax == 'x' else DM['cx']) + k * math.sqrt(DM['hole'] ** 2 - d * d) for k in (-1, 1)]
    ho = hole(0, 0); hl = ST['hole']; cut2 = [hl['z1'], hl['z2']] if ax == 'x' and hl['x1'] < at < hl['x2'] else [hl['x1'], hl['x2']] if ax == 'z' and hl['z1'] < at < hl['z2'] else None
    def slab(y1, y2, c): 
        for a, b in ([(-S_, c[0]), (c[1], S_)] if c else [(-S_, S_)]): b - a > .02 and s.rect('SLAB', a, b, y1, y2, fill='#b8bfc3')
    slab(FH - .3, FH, cut2); slab(H, H + .25, ho); [s.rect('WALL', *sorted((k * S_ - k * .14, k * S_ + k * .06)), H + .25, H + 1, fill='#2b3947') for k in (-1, 1)]
    for k in (-1, 1):   # 외벽: 자른 자리에 창 · 문이 있으면 비운다
        sd = ('N' if k < 0 else 'S') if ax == 'x' else ('W' if k < 0 else 'E'); ops = sorted([(q['l'] * FH + q['y0'], q['l'] * FH + q['y1'], 'WIN') for q in WINS if q['s'] == sd and abs(q['c'] - at) < q['w'] / 2] + [(d['l'] * FH, d['l'] * FH + d['h'], 'DOOR') for d in EXT if d['s'] == sd and abs(d['c'] - at) < d['w'] / 2]); y = 0; X = sorted((k * S_, k * (S_ - T)))
        for a, b, t in ops + [(H, H, None)]: a - y > .01 and s.rect('WALL', *X, y, a, fill='#2b3947'); t and s.rect(t, X[0] + .08, X[1] - .08, a, b, fill='#dbeef6'); y = b
    for l in (0, 1):
        y0 = l * FH; rs = [r for r in RM + CO if r['lvl'] == l and (r['x1'] - .07 < at < r['x2'] + .07 if ax == 'x' else r['z1'] - .07 < at < r['z2'] + .07)]
        for r in rs:
            a, b = (r['z1'], r['z2']) if ax == 'x' else (r['x1'], r['x2']); c = r.get('ceil') or CE; r.get('stairTop') or r.get('stair') or r.get('ceil') or s.line('PART', (a, y0 + c), (b, y0 + c), w=1.2); hid = r['id'].startswith('corr'); s.text((a + b) / 2, y0 + (CE - .42 if not hid else 1.75), r['name'], .17, b=True)
            if ax == 'z' and r['b'][1] < len(GX) - 2: x = GX[r['b'][1] + 1]; s.rect('PART', x - P / 2, x + P / 2, y0, y0 + FH - .3, fill='#6d7a84')
            if ax == 'x' and not hid:
                g = [gap(r)] if r.get('open') else [[q - .45, q + .45] for q in r['door']]; op = next((q for q in g if q[0] < at < q[1]), None); z = -ZW if r['n'] else ZW; h = (CE - .22 if r.get('open') else 2.1) if op else 0; s.rect('PART', z - P / 2, z + P / 2, y0 + h, y0 + FH - .3, fill='#6d7a84')
        for q in J['LIGHTS']:
            if q['lvl'] == l: [s.rect('LIGHT', w(x, z) - (.16 if (r == 1) == (ax == 'z') else .63), w(x, z) + (.16 if (r == 1) == (ax == 'z') else .63), y0 + (q.get('y') or CE) - .08, y0 + (q.get('y') or CE), fill='#fff1b0') for x, z, r in q['lamps'] if abs((x if ax == 'x' else z) - at) < 1.8 and look * ((x if ax == 'x' else z) - at) >= -.4]
    if ax == 'x' and abs(at) < ST['x2']:   # 계단 단면
        f = ST['a'] if at < 0 else ST['b']; up = at < 0; pts = [(ST['zs'], 0 if up else FH)]
        if up:
            for i in range(ST['N']): z = ST['zs'] - i * ST['RUN']; pts += [(z, i * ST['RISE']), (z, (i + 1) * ST['RISE'])]
            pts += [(-IZ, ST['land']), (-IZ, ST['land'] - .18), (ST['zl'], ST['land'] - .18), (ST['zs'], 0)]; s.poly('STAIR', pts, True, '#cfd5d8'); far = [(ST['zl'] + i * ST['RUN'] + d, ST['land'] + (i + e) * ST['RISE']) for i in range(ST['N']) for d, e in ((0, 0), (0, 1))]; s.poly('STAIR', far, False, dash='4 3')
        s.dim((-IZ, ST['land']), (ST['zl'], ST['land']), .5); s.text((ST['zs'] + ST['zl']) / 2 + .2, .25, '%d단 × %.0f · 디딤 %.0f' % (2 * ST['N'], ST['RISE'] * 1000, ST['RUN'] * 1000), .13)
    HT_ = dict(TLIN=(1.24, 3.6), TROF=(2.0, 3.0), TLBD=(1, 1))
    for k in KIT:   # 자른 면 뒤로 보이는 가구
        if 'c' not in k or k.get('deck') or k['m'] == 'COL': continue
        d = (k['x'] if ax == 'x' else k['z']) - at
        if look * d < -.05 or abs(d) > 3.3: continue
        b = box(k); a_, b_ = (-b[3], -b[2]) if ax == 'x' else (b[0], b[1]); y = k['f'] * FH + k['y']; top = y + max(k['c'][2], .1); s.rect('ITEM', a_, b_, y, top, fill='#ffffff')
        n = k['m'].split('_')[-1]; b_ - a_ > .5 and n in LBL and s.text((a_ + b_) / 2, (y + top) / 2, LBL[n], .11)
    if DM and (ax == 'z' or at > DM['x']):
        c = DM['cz'] if ax == 'x' else DM['cx']; y = FH + DM['H']; r = DM['r']; a_, b_ = (DM['z1'], DM['z2']) if ax == 'x' else (DM['x'], DM['x2']); s.rect('SLAB', a_, b_, y - .1, y, fill='#9fb59a')
        if ax == 'z': s.rect('PART', DM['x'], DM['x'] + .1, FH, y, fill='#6d7a84'); s.line('STAIR', (DM['x'] + .04, y), (DM['x'] + .04, y + 1.1), w=1.4); s.dim((DM['x1'] + .5, FH), (DM['x1'] + .5, y))
        s.rect('WALL', c - r - .15, c - r, H + .25, DM['y'], fill='#7b868d'); s.rect('WALL', c + r, c + r + .15, H + .25, DM['y'], fill='#7b868d'); n = 40; s.poly('WALL', [(c + (r + .04) * math.cos(math.pi * i / n), DM['y'] + (r + .04) * math.sin(math.pi * i / n)) for i in range(n + 1)], False, w=2.4); s.poly('WALL', [(c + (r - .05) * math.cos(math.pi * i / n), DM['y'] + (r - .05) * math.sin(math.pi * i / n)) for i in range(n + 1)], False)
        s.rect('ITEM', c - .25, c + .25, 0, y - .1, fill='#d9d4cb'); s.rect('ITEM', c - .20, c + .20, y, y + 1.1, fill='#d9d4cb'); p = (c, y + 1.62); q = math.radians(48 if ax == 'z' else 132); s.poly('ITEM', [(p[0] + u * math.cos(q) - v * math.sin(q), p[1] + u * math.sin(q) + v * math.cos(q)) for u, v in ((-.75, -.1), (.85, -.1), (.85, .1), (-.75, .1))], True, '#ffffff', w=1.2); s.line('ROUTE', p, (p[0] + 4.6 * math.cos(q), p[1] + 4.6 * math.sin(q)), dash='9 5'); s.text(p[0] + 4.2 * math.cos(q) + .9, p[1] + 4.6 * math.sin(q) - .15, '슬릿 1.5m', .14, 'ROUTE'); s.dim((c - r, DM['y']), (c, DM['y']), 0, 'R{:,}'.format(round(r * 1000))); s.text(c + .55, 1.2, '망원경 기둥 (건물과 분리)', .13, a='start'); s.text(c, y + .22, '관측 마루', .15, b=True)
        s.dim((S_ + .5, DM['y']), (S_ + .5, DM['y'] + r), .7); s.dim((S_ + .5, H), (S_ + .5, DM['y']), .7)
    for y, t in ((0, '1층 바닥 ±0'), (CE, '1층 반자 +2,700'), (FH, '2층 바닥 +3,600'), (FH + CE, '2층 반자 +6,300'), (H, '슬래브 밑 +7,200'), (H + 1, '난간벽 +8,200')): s.line('DIM', (S_ + .15, y), (S_ + .75, y)); s.text(S_ + .85, y + .08, t, .13, 'DIM', a='start')
    s.dim((-S_, 0), (-S_, FH), -.8); s.dim((-S_, FH), (-S_, H), -.8); s.dim((-S_, H), (-S_, H + 1), -.8); s.dim((-S_, 0), (S_, 0), -.65); s.save()
[plan(l) for l in (0, 1)]; [mep(l) for l in (0, 1)]
sect('05', 'section_a', 'A-A 단면도 (계단실 · 현관, 동쪽을 본다)', 'x', -.45, 1)
if DM: sect('06', 'section_b', 'B-B 단면도 (투영실 · 계단 · 관측 돔, 북쪽을 본다)', 'z', DM['cz'] + .02, -1); sect('07', 'section_c', 'C-C 단면도 (전시실 · 관측 돔, 동쪽을 본다)', 'x', DM['cx'] - .02, 1)
else: sect('06', 'section_b', 'B-B 단면도 (전시실 · 계단, 북쪽을 본다)', 'z', -2.60, -1); sect('07', 'section_c', 'C-C 단면도 (학예실 · 전시실, 서쪽을 본다)', 'x', -3.2, -1)
