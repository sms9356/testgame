# 야외 시설 도면 (v578): outdoor_json.mjs 가 낸 JSON → DXF + SVG + PNG 열두 장 (치수 mm · 북쪽이 위)
#   node tools/cad/outdoor_json.mjs outdoor.json ; python tools/cad/outdoor_cad.py outdoor.json docs/floorplans/outdoor [PNG 폴더]
import json, sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import sheet2d; from sheet2d import Sheet
J = json.load(open(sys.argv[1], encoding='utf8')); OUT = sys.argv[2]; os.makedirs(OUT, exist_ok=True); sheet2d.OUT = OUT; sheet2d.PRE = sys.argv[3] if len(sys.argv) > 3 else OUT
n = lambda z: -z; SJ, AD, GL, BT, CK, AB = (J[k] for k in ('SEJONG', 'ADMIRAL', 'GIRL', 'BOOTH', 'CLOCK', 'ARBOR')); OL = J['outline']
GR, BZ, WS, GN, BRK, LAWN, TEAL, GLS, ALU = '#d6d3cb', '#8a7460', '#e6e4da', '#b9d3a0', '#cf9478', '#e4ead8', '#2c8a8f', '#d5e8ec', '#c9ced1'
ROAD = {'walk': '#ead9cc', 'plaza': '#e2e2e6', 'road': '#cfd1d6'}; FL = dict(mum='#e2b53a', marigold='#e08a2a', salvia='#c0392b', cosmos='#d98bb0', azalea='#a8674a')
def R(s, L, r, f=None): s.rect(L, r[0], n(r[3]), r[1], n(r[2]), f)
def clip(r, b): q = [max(r[0], b[0]), min(r[1], b[1]), max(r[2], b[2]), min(r[3], b[3])]; return q if q[0] < q[1] and q[2] < q[3] else None
def rot(cx, cz, w, d, a, ox=0, oz=0): c, k = math.cos(a), math.sin(a); return [(cx + (x + ox) * c + (z + oz) * k, n(cz - (x + ox) * k + (z + oz) * c)) for x, z in ((-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2))]
def ell(cx, cz, a, b, m=36, t0=0, t1=2 * math.pi): return [(cx + a * math.cos(t0 + (t1 - t0) * i / m), n(cz + b * math.sin(t0 + (t1 - t0) * i / m))) for i in range(m + 1)]
def sq(s, L, x, z, a, f=None): s.rect(L, x - a / 2, n(z) - a / 2, x + a / 2, n(z) + a / 2, f)
def base(s, box, names=True, h=.8, solids=True):   # 지금 있는 것: 길 · 건물 · 충돌 상자 · 가로등
    for r in sorted(J['NET'], key=lambda r: ['walk', 'plaza', 'road'].index(r[4])):
        q = clip(r, box); q and R(s, 'ROAD', q, ROAD[r[4]])
    for r in J['PAVE']: q = clip(r, box); q and R(s, 'ROAD', q, '#e6bfa6')
    for m, *r in J['B']:
        q = clip(r, box)
        if q: open_ = m in ('야구장', '농구장', '테니스장'); R(s, 'EDGE' if open_ else 'WALL', q, '#f3efe2' if open_ else '#cfc9bd'); names and q[1] - q[0] > 3 and s.text((q[0] + q[1]) / 2, n((q[2] + q[3]) / 2), m, h)
    if solids:
        for r in J['solids']:
            c = ((r[0] + r[1]) / 2, (r[2] + r[3]) / 2)
            if box[0] < c[0] < box[1] and box[2] < c[1] < box[3] and not any(a[0] - .3 < c[0] < a[1] + .3 and a[2] - .3 < c[1] < a[3] + .3 for a in [q['at'] for q in J['REMOVE'] if q['id'] not in ('eastbikes', 'recycle', 'platforms', 'parking2', 'gymstrip')]): R(s, 'HID', clip(r, box))
    for r in J['YARD']: q = clip(r, box); q and R(s, 'EDGE', q, '#d8d3c6')
    for l in J['LAMPS']:
        if l[4] != 'canopy' and box[0] < l[0] < box[1] and box[2] < l[1] < box[3]: s.circ('STEEL', l[0], n(l[1]), .2, '#f1d36b')
def tree(s, t, nm=False): s.circ('PLANT', t[1], n(t[2]), 2.3 * t[3]); s.circ('PLANT', t[1], n(t[2]), .24, '#6f9a55')
def bench(s, x, z, ry, w=1.72, d=.52, f='#cda77d'): s.line('EDGE', *rot(x, z, w, d, ry), close=True, fill=f)
def flowers(s, k, r=.13):
    for q in J['flowers'][k]: s.circ('PLANT', q[1], n(q[2]), .42 if q[0] == 'azalea' else r, FL[q[0]])
def sejong(s):
    B = SJ['bed']; s.line('WALL', *ell(B['x'], B['zN'], B['a'], B['b'], 30, 0, math.pi), close=True, fill=GR); s.line('EDGE', *ell(B['x'], B['zN'] + .2, B['a'] - .2, B['b'] - .4, 30, 0, math.pi), close=True, fill=LAWN)
    for x, z, ry, l in J['hedge']: s.line('PLANT', *rot(x, z, l, .5, ry), close=True, fill=GN)
    for x, z, r in SJ['junipers']: s.circ('PLANT', x, n(z), r, '#7fa06a')
    flowers(s, 'sejong')
    for x, z in SJ['steps']: s.circ('EDGE', x, n(z), .2, '#c4c0b6')
    for a, _ in SJ['base']['steps']: sq(s, 'WALL', SJ['x'], SJ['z'], a, GR)
    sq(s, 'EDGE', SJ['x'], SJ['z'], SJ['base']['cap'][0], '#e6e3dc'); sq(s, 'WALL', SJ['x'], SJ['z'], .9, BZ); [bench(s, *b, 1.5, .42, GR) for b in SJ['benches']]
def admiral(s):
    b = AD['bed']; r = [b['x1'], b['x2'], b['z1'], b['z2']]; R(s, 'WALL', r, GR); R(s, 'EDGE', [r[0] + .2, r[1] - .2, r[2] + .2, r[3] - .2], LAWN); flowers(s, 'admiral'); sq(s, 'WALL', AD['x'], AD['z'], AD['base']['foot'][0], GR); sq(s, 'WALL', AD['x'], AD['z'], .66, BZ)
def girl(s):
    b = GL['bed']; r = [b['x1'], b['x2'], b['z1'], b['z2']]; R(s, 'BRICK', r, BRK); R(s, 'EDGE', [r[0] + .12, r[1] - .12, r[2] + .12, r[3] - .12], LAWN); flowers(s, 'girl'); s.line('WALL', *rot(GL['x'], GL['z'], GL['base']['W'], GL['base']['D'], GL['ry']), close=True, fill='#bdb6a6'); s.line('WALL', *rot(GL['x'], GL['z'], .39, .44, GL['ry']), close=True, fill=WS); tree(s, GL['tree']); [bench(s, *q) for q in GL['benches']]
def booth(s):
    p = rot(BT['x'], BT['z'], BT['W'], BT['D'], BT['ry']); s.line('STEEL', *p, close=True, fill=GLS); s.line('ROAD', p[2], p[3]); s.line('WALL', p[3], p[0], p[1], p[2]); s.line('WALL', *rot(BT['x'], BT['z'], .26, .2, BT['ry'], .25, .0), close=True, fill=ALU)   # 앞(서쪽)은 트임
def clock(s):
    x, z = CK['x'], n(CK['z']); s.circ('WALL', x, z, CK['ring']['r'], GR); s.circ('EDGE', x, z, CK['ring']['r'] - CK['ring']['cap'], LAWN); flowers(s, 'clock'); sq(s, 'WALL', x, CK['z'], CK['foot']['bot'], GR); sq(s, 'EDGE', x, CK['z'], CK['foot']['top'], '#e6e3dc')
    for a in (-1, 1):
        for b in (-1, 1): e = (CK['shaft'] - CK['post']) / 2; sq(s, 'WALL', x + a * e, CK['z'] + b * e, CK['post'], '#b9b5aa')
def arbor(s, o):
    x, z = o['x'], o['z']; s.rect('HID', x - AB['W'] / 2, n(z) - AB['D'] / 2, x + AB['W'] / 2, n(z) + AB['D'] / 2, '#efece2')
    for pz in AB['pz']: s.rect('HID', x - AB['W'] / 2, n(z + pz) - .09, x + AB['W'] / 2, n(z + pz) + .09)
    for px in AB['px']:
        for pz in AB['pz']: s.circ('WALL', x + px, n(z + pz), AB['r'], '#9a6a58')
    T = AB['table']; s.circ('WALL', x + T['x'], n(z + T['z']), T['r'], GR); [s.circ('WALL', x + a, n(z + b), AB['stoolR'], GR) for a, b in AB['stools']]; [bench(s, x + a, z + b, r) for a, b, r in AB['benches']]; [s.circ('PLANT', x + a, n(z + b), .14, '#7a5c40') for a, b in AB['vines']]
SZ = dict(motto=(2.7, 1.5), name=(2.2, 1.2), board=(3.1, .5), tap=(3.3, .76), stoneBench=(1.5, .42), hose=(.6, .4)); KO = dict(motto='교훈석', name='교명석', board='유리 게시판', tap='수돗가', stoneBench='돌 의자', hose='호스 걸이', kerbBed='화단', pots='화분 줄', bikeRack='자전거 거치대')
def fill(s, f, nm=.0):
    k, x, z, ry = f[:4]; q = f[4] if len(f) > 4 else None
    if k == 'kerbBed': s.line('WALL', *rot(x, z, *q, ry), close=True, fill=GR); s.line('EDGE', *rot(x, z, q[0] - .4, q[1] - .4, ry), close=True, fill=GN)
    elif k == 'pots': [s.circ('BRICK', x + (i - (q - 1) / 2) * .46, n(z), .2, BRK) for i in range(q)]
    elif k == 'bikeRack': s.line('STEEL', *rot(x, z, q * .55, 1.1, ry), close=True); [s.line('STEEL', (x + (i - (q - 1) / 2) * .55, n(z) - .45), (x + (i - (q - 1) / 2) * .55, n(z) + .45)) for i in range(q)]
    else: s.line('WALL', *rot(x, z, *SZ[k], ry), close=True, fill={'board': GLS, 'tap': '#dfe9ec', 'hose': '#4c8a62'}.get(k, GR))
    if nm: s.text(x, n(z) - (q[1] / 2 if k == 'kerbBed' else SZ.get(k, (1, 1))[1] / 2) - nm * .9, KO[k], nm)
def props(s, box, h=0):
    for p in J['PROPS']:
        if box[0] < p['x'] < box[1] and box[2] < p['z'] < box[3]: s.circ('DIM', p['x'], n(p['z']), .1, '#d04a4a'); h and s.text(p['x'], n(p['z']) - h, p['k'], h * .8, L='DIM')
def allnew(s, box, nm=0):
    ok = lambda x, z: box[0] < x < box[1] and box[2] < z < box[3]
    if ok(SJ['x'], SJ['z']): sejong(s)
    if ok(AD['x'], AD['z']): admiral(s)
    if ok(GL['x'], GL['z']): girl(s)
    if ok(BT['x'], BT['z']): booth(s)
    if ok(CK['x'], CK['z']): clock(s)
    [arbor(s, a) for a in J['ARBORS'] if ok(a['x'], a['z'])]; [fill(s, f, nm) for f in J['FILL'] if ok(f[1], f[2])]; [tree(s, t) for t in J['TREES'] if ok(t[1], t[2])]
def ground(s, a, b, y): s.line('WALL', (a, y), (b, y)); [s.line('HID', (a + i * .3, y), (a + i * .3 - .12, y - .12)) for i in range(1, int((b - a) / .3) + 1)]
def fig(s, P, cx, y, f, flip=1): s.line('WALL', *[(cx + flip * x, y + q) for x, q in P], close=True, fill=f)
# ── 1. 배치 ──
bx = (-114, 114, -60, 70); s = Sheet('01_site', '야외 배치도 — 새 시설 자리 (빨간 점 = 조사 지점 · 분홍 = 새 포장 · 회색 점선 상자 = 지금 있는 것 · 북쪽이 위 · 단위 mm)', (bx[0], n(70.6), bx[1], n(-60)), 9.4)
R(s, 'EDGE', [-114, 114, -60, 70], '#eef1e4'); R(s, 'HID', [-27, 27, 15, 59], '#f1ead8'); s.text(0, n(47), '운동장', 1.6); base(s, bx, True, 1.5); allnew(s, bx); props(s, bx)
for t, x, z in J['LABELS']: s.text(x, n(z) + (3.3 if t != '공중전화' else 2.0), t, 1.35, L='DIM')
s.text(-51.6, n(-13.0), '서북 쉼터 (게시판 · 수돗가 · 등나무)', 1.2, L='DIM'); s.text(-20, n(66.6), '교훈석', 1.2, L='DIM'); s.text(-86, n(-29.6), '화단 · 돌 의자 · 벚나무', 1.1, L='DIM'); s.text(82, n(51.6), '화단 · 돌 의자 · 나무', 1.1, L='DIM'); s.text(0, n(69), '정문', 1.2); s.save()
# ── 2. 앞마당 ──
bx = (-35, 38, 9, 37); s = Sheet('02_front', '앞마당 — 세종대왕상 · 이순신 장군상 · 시계탑 (단위 mm · 북쪽이 위)', (-35, n(37.4), 38, n(8.4)), 25)
R(s, 'EDGE', [-35, 38, 9, 37], '#eef1e4'); R(s, 'HID', [-27, 27, 15, 37], '#f1ead8'); base(s, bx, True, .8); allnew(s, bx); props(s, bx, .42); s.text(0, n(19.3), '조회대', .7); s.text(15, n(19), '관중석', .7)
s.text(-20.8, n(16.4), '세종대왕상', .6, L='DIM'); s.text(-31.5, n(35.2), '이순신 장군상', .5, L='DIM'); s.text(33, n(18.6), '시계탑', .5, L='DIM')
s.dim((-18.2, n(20.8)), (-9.8, n(20.8)), -1.5); s.dim((-9.8, n(16.6)), (-5.28, n(16.6)), .01, '조회대 계단까지 4,500'); s.dim((SJ['x'], n(24.2)), (0, n(24.2)), -.8); s.dim((-14, n(20.8)), (-14, n(26.8)), .01, '트랙까지 6,000'); s.dim((AD['bed']['x1'], n(33.9)), (AD['bed']['x2'], n(33.9)), -.5); s.dim((-29.9, n(31)), (-27.2, n(31)), .01, '산책로 2,700'); s.dim((31.05, n(13.8)), (34.95, n(13.8)), .9); s.dim((27, n(24)), (33, n(24)), .01, '운동장 모서리 6,000'); s.save()
# ── 3. 동쪽 ──
bx = (28, 82, 12, 46); s = Sheet('03_east', '동쪽 — 공중전화(매점 서쪽 벽) · 등나무 쉼터 · 책 읽는 소녀상 (단위 mm)', (28, n(46.4), 82, n(11.6)), 30)
R(s, 'EDGE', [28, 82, 12, 46], '#eef1e4'); base(s, bx, True, .8); allnew(s, bx, .36); props(s, bx, .36); [s.rect('EDGE', J['STONES']['x1'] + i * J['STONES']['step'] - .27, n(41.72), J['STONES']['x1'] + i * J['STONES']['step'] + .27, n(41.28), GR) for i in range(9)]
s.text(55.2, n(16.6), '공중전화', .55, L='DIM'); s.text(40, n(45), '등나무 쉼터', .6, L='DIM'); s.text(76.2, n(28.2), '책 읽는 소녀상', .5, L='DIM'); s.dim((37.2, n(39.8)), (42.8, n(39.8)), .6); s.dim((42.8, n(39.8)), (42.8, n(43.2)), 1.0); s.dim((75.2, n(23.6)), (79.8, n(23.6)), .5); s.dim((71.7, n(27)), (75.0, n(27)), -1.5); s.dim((56.6, n(17.4)), (58.3, n(17.4)), .5); s.save()
# ── 4. 서북 쉼터 ──
bx = (-56, -39, -33, -13); s = Sheet('04_northwest', '서북 쉼터 — 게시판 · 수돗가(보이지 않던 것을 새로) · 등나무 쉼터 · 거치대 · 화단 (단위 mm)', (-56, n(-13), -39, n(-33)), 52)
R(s, 'EDGE', [-56, -39, -33, -13], '#eef1e4'); base(s, bx, True, .5); allnew(s, bx, .24); props(s, bx, .26); s.rect('HID', -53.5, n(-27.4), -49.5, n(-29.6)); s.text(-51.5, n(-26.9), '지붕 · 기둥은 그대로', .24); s.rect('HID', -53.1, n(-22.7), -49.9, n(-23.6)); s.text(-51.5, n(-23.15), '분리수거함 (그대로)', .26); s.text(-51.6, n(-20.3), '등나무 쉼터', .3, L='DIM'); s.dim((-47.6, n(-16.6)), (-45.8, n(-16.6)), -.4); s.dim((-54.4, n(-16.5)), (-48.8, n(-16.5)), -.32); s.save()
# ── 5. 세종대왕상 ──
s = Sheet('05_sejong', '세종대왕상 — 앞 · 옆 · 뒤 · 평면. 청동 좌상 1,500 + 화강석 받침 1,400 (바깥 윤곽 = 목표 그림에서 딴 선)', (-1.9, -.65, 9.9, 3.5), 165); b = SJ['base']
def ped(s, cx, plate=False):
    y = 0
    for a, t in b['steps']: s.rect('WALL', cx - a / 2, y, cx + a / 2, t, GR); y = t
    d, t = b['die']; s.rect('WALL', cx - d / 2, y, cx + d / 2, t, '#e6e3dc'); c, k = b['cap']; s.rect('WALL', cx - c / 2, t, cx + c / 2, t + k, GR); s.line('EDGE', (cx - c / 2 + .03, t + .03), (cx + c / 2 - .03, t + .03))
    if plate: s.rect('WALL', cx - .31, .74, cx + .31, 1.04, '#9c7440'); s.text(cx, .89, '명판 620 × 300', .07)
ground(s, -1.7, 6.6, 0)
for cx, k, t in ((0, 'front', '앞'), (2.7, 'side', '옆 (왼쪽이 앞)'), (5.4, 'back', '뒤')): ped(s, cx, k == 'front'); fig(s, OL['sejong'][k], cx, b['H'], BZ); s.text(cx, 3.2, t, .15)
s.dim((1.2, 0), (1.2, 1.4), -.16); s.dim((1.2, 1.4), (1.2, 2.9), -.16); s.dim((-1.2, 0), (1.2, 0), -.28); s.dim((-.67, 1.24), (.67, 1.24), -1.62 + .0) if False else None
s.dim((-1.2, 0), (-1.2, 2.9), .3); s.dim((2.7 - .44, 2.9), (2.7 + .44, 2.9), .12); s.dim((-.44, 2.9), (.44, 2.9), .12); q = (8.35, 1.5); [s.rect('WALL', q[0] - a / 2, q[1] - a / 2, q[0] + a / 2, q[1] + a / 2, f) for a, f in [(x[0], GR) for x in b['steps']] + [(b['cap'][0], '#e6e3dc'), (.88, BZ)]]; s.text(q[0], 3.0, '평면', .15); s.dim((q[0] - 1.2, .3), (q[0] + 1.2, .3), -.2); s.dim((q[0] - .73, .77), (q[0] + .73, .77), -.2); s.text(q[0], -.2, '단: 높이 160 · 340 · 520, 한 변 2,400 · 2,000 · 1,660', .1); s.save()
# ── 6. 이순신 장군상 ──
s = Sheet('06_admiral', '이순신 장군상 — 앞 · 옆 · 뒤 · 화단 평면. 청동 입상 1,900 + 화강석 받침 1,700', (-1.4, -.65, 9.4, 4.2), 180); b = AD['base']; ground(s, -1.2, 4.9, 0)
for cx, k, t in ((0, 'front', '앞'), (2.0, 'side', '옆 (오른쪽이 앞)'), (4.0, 'back', '뒤')):
    f, h = b['foot']; d, y = b['die']; c, t2 = b['cap']; s.line('WALL', (cx - f / 2, 0), (cx + f / 2, 0), (cx + f / 2, h - .06), (cx + d / 2, h), (cx - d / 2, h), (cx - f / 2, h - .06), close=True, fill=GR); s.rect('WALL', cx - d / 2, h, cx + d / 2, y, '#e6e3dc'); s.line('WALL', (cx - d / 2, y), (cx + d / 2, y), (cx + c / 2, y + .08), (cx + c / 2, y + t2 - .05), (cx + c / 2 - .06, y + t2), (cx - c / 2 + .06, y + t2), (cx - c / 2, y + t2 - .05), (cx - c / 2, y + .08), close=True, fill=GR)
    for i in range(1, 5): yy = h + (y - h) * i / 5; s.line('EDGE', (cx - d / 2, yy), (cx + d / 2, yy))
    if k == 'front': s.rect('WALL', cx - .29, .98, cx + .29, 1.32, '#5a4a3a'); s.text(cx, .88, '명판 580 × 340', .07)
    fig(s, OL['admiral'][k], cx, b['H'], BZ); s.text(cx, 3.82, t, .15)
s.dim((.57, 0), (.57, 1.7), -.2); s.dim((.57, 1.7), (.57, 3.6), -.2); s.dim((-.57, 0), (-.57, 3.6), .5); s.dim((-.57, 0), (.57, 0), -.28); s.dim((2 - .46, .8), (2 + .46, .8), .01); X, Y = 7.4, 1.95; k = .95; B = AD['bed']; W, D = B['x2'] - B['x1'], B['z2'] - B['z1']
s.rect('WALL', X - W / 2 * k, Y - D / 2 * k, X + W / 2 * k, Y + D / 2 * k, GR); s.rect('EDGE', X - (W / 2 - .2) * k, Y - (D / 2 - .2) * k, X + (W / 2 - .2) * k, Y + (D / 2 - .2) * k, LAWN); [s.circ('PLANT', X + (q[1] - AD['x']) * k, Y - (q[2] - AD['z']) * k, .11, FL[q[0]]) for q in J['flowers']['admiral']]; s.rect('WALL', X - .57 * k, Y - .57 * k, X + .57 * k, Y + .57 * k, GR); s.rect('WALL', X - .33 * k, Y - .33 * k, X + .33 * k, Y + .33 * k, BZ); s.text(X + 1.0, Y, '앞 →', .12); s.text(X, 3.98, '화단 평면 (0.95 배)', .13); s.dim((X - W / 2 * k, Y - D / 2 * k), (X + W / 2 * k, Y - D / 2 * k), -.2, '3,200'); s.dim((X + W / 2 * k, Y - D / 2 * k), (X + W / 2 * k, Y + D / 2 * k), -.16, '3,800'); s.save()
# ── 7. 소녀상 ──
s = Sheet('07_girl', '책 읽는 소녀상 — 앞 · 옆 · 뒤 · 화단 평면. 흰 인조석 1,000 + 콩자갈 콘크리트 받침 800 (치마는 무릎 아래까지)', (-1.0, -.62, 8.9, 3.0), 185); b = GL['base']; ground(s, -.8, 3.3, 0)
for cx, k, w, t in ((0, 'front', b['W'], '앞'), (1.3, 'side', b['D'], '옆 (왼쪽이 앞)'), (2.6, 'back', b['W'], '뒤')):
    c = .035; s.line('WALL', (cx - w / 2, 0), (cx + w / 2, 0), (cx + w / 2, b['H'] - c), (cx + w / 2 - c, b['H']), (cx - w / 2 + c, b['H']), (cx - w / 2, b['H'] - c), close=True, fill='#bdb6a6'); fig(s, OL['girl'][k], cx, b['H'], WS); s.text(cx, 2.05, t, .11)
    if k == 'front': s.rect('EDGE', cx - .1, .52, cx + .1, .61, ALU); s.text(cx, .44, '명판 200 × 90', .055)
s.dim((.31, 0), (.31, .8), -.14); s.dim((.31, .8), (.31, 1.8), -.14); s.dim((-.31, 0), (-.31, 1.8), .24); s.dim((-.31, 0), (.31, 0), -.2); s.dim((1.3 - .33, 0), (1.3 + .33, 0), -.2); X, Y, k = 6.15, 1.12, .9; ox = 77.0; oz = 25.2; g = lambda x, z: (X + (x - ox) * k, Y - (z - oz) * k); B = GL['bed']
s.rect('BRICK', *g(B['x1'], B['z2']), *g(B['x2'], B['z1']), BRK); s.rect('EDGE', *g(B['x1'] + .12, B['z2'] - .12), *g(B['x2'] - .12, B['z1'] + .12), LAWN); [s.circ('PLANT', *g(q[1], q[2]), .11, FL[q[0]]) for q in J['flowers']['girl']]; s.rect('WALL', *g(GL['x'] - .33, GL['z'] + .31), *g(GL['x'] + .33, GL['z'] - .31), '#bdb6a6'); s.rect('WALL', *g(GL['x'] - .22, GL['z'] + .2), *g(GL['x'] + .22, GL['z'] - .2), WS); s.circ('PLANT', *g(GL['tree'][1], GL['tree'][2]), .24, '#8a7250'); s.text(*g(78.75, 24.95), '느티나무', .1); s.text(*g(75.75, 24.55), '← 앞', .1)
s.dim(g(B['x1'], B['z2']), g(B['x2'], B['z2']), -.16, '4,600'); s.dim(g(B['x2'], B['z2']), g(B['x2'], B['z1']), -.16, '3,200'); s.text(X + .3, 2.72, '화단 평면 (0.9 배 · 오른쪽이 동)', .11); s.save()
# ── 8. 공중전화 부스 ──
s = Sheet('08_booth', '공중전화 부스 — 앞(트인 쪽) · 옆 · 평면. 950 × 950 × 2,350, 은색 알루미늄 틀 · 옥색 지붕 · 유리 세 면', (-.95, -.45, 5.6, 2.75), 270); W, H, t = BT['W'], BT['H'], BT['post']; ground(s, -.8, 2.7, 0)
for cx, k in ((0, 'front'), (1.75, 'side')):
    x0, x1 = cx - W / 2, cx + W / 2; yr = H - BT['roof'] - BT['band']; o = .035
    if k == 'side': s.rect('EDGE', x0 + t, .16, x1 - t, yr - .1, GLS); s.line('STEEL', (x0 + t, BT['sill']), (x1 - t, BT['sill'])); s.rect('STEEL', x0 + t, BT['sill'] - .04, x1 - t, BT['sill'] + .04, ALU); s.rect('STEEL', x0 + t, .06, x1 - t, .16, ALU)
    else: s.rect('EDGE', x0 + t + .06, .16, x1 - t - .06, yr - .1, '#eef5f6'); s.rect('HID', x0 + t + .06, BT['sill'] - .04, x1 - t - .06, BT['sill'] + .04)
    s.rect('STEEL', x0, 0, x0 + t, yr, ALU); s.rect('STEEL', x1 - t, 0, x1, yr, ALU); s.rect('STEEL', x0, yr - .1, x1, yr, ALU); s.rect('STEEL', x0 - o, yr, x1 + o, yr + BT['band'], TEAL); s.rect('EDGE', x0 + .04, yr + .04, x1 - .04, yr + BT['band'] - .04, '#f4f6f6')
    yb = yr + BT['band']; r = .16; s.line('STEEL', (x0 - o, yb), (x1 + o, yb), (x1 + o, yb + BT['roof'] - r), *[(x1 + o - r + r * math.cos(a), H - r + r * math.sin(a)) for a in [math.pi / 2 * i / 6 for i in range(7)]], *[(x0 - o + r - r * math.sin(a), H - r + r * math.cos(a)) for a in [math.pi / 2 * i / 6 for i in range(7)]], close=True, fill=TEAL); s.line('EDGE', (x0 - o, yb + .05), (x1 + o, yb + .05))
    if k == 'front':
        px = cx + W / 2 - t - .17; s.rect('STEEL', px - .13, .02, px + .13, yr - .1, '#dfe3e5'); s.rect('WALL', px - .26, BT['shelf'] - .03, px + .13, BT['shelf'], ALU); s.rect('WALL', px - .15, 1.0, px + .13, 1.46, '#b7bcbf'); s.rect('EDGE', px - .06, 1.36, px + .08, 1.41, '#4e6152'); s.rect('EDGE', px, 1.17, px + .09, 1.3); s.line('WALL', (px - .19, 1.1), (px - .19, 1.36)); s.rect('EDGE', cx - .16, yr - .13, cx + .16, yr - .1, '#fff6d8'); s.text(cx - .17, 1.62, '천장 흰 등 ↑', .055)
    else: s.rect('HID', cx - .1, 1.0, cx + .1, 1.46); s.text(cx, 1.55, '전화기 (안쪽 세로 판)', .055)
    s.text(cx, 2.52, '앞 (서쪽 · 트임)' if k == 'front' else '옆 (유리)', .1)
s.dim((-W / 2, 0), (-W / 2, H), .28); s.dim((-W / 2, 0), (W / 2, 0), -.2); s.dim((W / 2, 0), (W / 2, BT['shelf']), -.17, '선반 980'); s.dim((1.75 + W / 2, 0), (1.75 + W / 2, H - .53), -.17); X, Y = 4.35, 1.2; k = 1.35; w = W * k / 2; s.rect('EDGE', X - w, Y - w, X + w, Y + w, '#eceeee')
for p in ((X - w, Y + w - .09, X + w, Y + w), (X + w - .09, Y - w, X + w, Y + w), (X - w, Y - w, X + w, Y - w + .09)): s.rect('STEEL', *p, GLS)
[s.rect('WALL', X + a * (w - .047) - .047, Y + b_ * (w - .047) - .047, X + a * (w - .047) + .047, Y + b_ * (w - .047) + .047, ALU) for a in (-1, 1) for b_ in (-1, 1)]; s.rect('WALL', X + .12, Y - w + .1, X + .36, Y - w + .46, '#dfe3e5'); s.rect('WALL', X - .12, Y - w + .1, X + .12, Y - w + .46, '#b7bcbf'); s.text(X, Y - w + .28, '전화기', .06); s.text(X - .3, Y + .12, '← 드나드는 앞', .09); s.text(X, 2.15, '평면 (1.35 배 · 위가 북, 왼쪽이 서)', .085); s.dim((X - w, Y - w), (X + w, Y - w), -.2, '950'); s.save()
# ── 9. 시계탑 ──
s = Sheet('09_clock', '시계탑 — 정면(북쪽) · 평면. 높이 6,500, 화강석 기둥 넷 + 청동색 띠, 흰 문자판 네 면, 둥근 화단 받침 지름 3,900', (-3.3, -.95, 8.4, 7.1), 116); ground(s, -3.0, 3.0, 0); r = CK['ring']; s.rect('WALL', -r['r'], 0, r['r'], r['h'] - .12, GR); s.rect('WALL', -r['r'] - .04, r['h'] - .12, r['r'] + .04, r['h'], '#e6e3dc'); [s.line('EDGE', (r['r'] * math.sin(a), 0), (r['r'] * math.sin(a), r['h'] - .12)) for a in [i * .26 - 1.3 for i in range(11)]]
f = CK['foot']; s.line('WALL', (-f['bot'] / 2, f['y1']), (f['bot'] / 2, f['y1']), (f['top'] / 2, f['y2'] - .1), (f['top'] / 2, f['y2']), (-f['top'] / 2, f['y2']), (-f['top'] / 2, f['y2'] - .1), close=True, fill='#e6e3dc'); s.rect('WALL', -.42, .52, .42, .84, '#3a3f42'); s.text(0, .68, '명판 840 × 320', .1, L='DIM'); [s.circ('PLANT', x, .56, .24, FL['azalea']) for x in (-1.5, -1.05, 1.05, 1.5)]
e = CK['shaft'] / 2; Bx = CK['box']; [s.rect('WALL', a, f['y2'], b_, Bx['y1'], GR) for a, b_ in ((-e, -e + CK['post']), (e - CK['post'], e))]; [s.line('EDGE', (a, y), (b_, y)) for a, b_ in ((-e, -e + CK['post']), (e - CK['post'], e)) for y in (1.6, 2.85, 4.05)]
for y, h in CK['bands']: s.rect('STEEL', -e - .02, y, e + .02, y + h, '#7a6a4a')
s.rect('WALL', -Bx['W'] / 2, Bx['y1'], Bx['W'] / 2, Bx['y2'], GR); [s.rect('STEEL', -Bx['W'] / 2 - .02, y, Bx['W'] / 2 + .02, y + .11, '#7a6a4a') for y in (Bx['y1'], Bx['y2'] - .02)]; D = CK['dial']; s.circ('WALL', 0, D['y'], D['r'] + .035, '#a9adb0'); s.circ('EDGE', 0, D['y'], D['r'], '#fbfbf6'); [s.line('WALL', (math.sin(a) * D['r'] * .78, D['y'] + math.cos(a) * D['r'] * .78), (math.sin(a) * D['r'] * .92, D['y'] + math.cos(a) * D['r'] * .92)) for a in [i * math.pi / 6 for i in range(12)]]; s.line('WALL', (0, D['y']), (-.09, D['y'] + .24)); s.line('WALL', (0, D['y']), (-.33, D['y'] - .19))
s.rect('EDGE', -.66, Bx['y2'] + .09, .66, Bx['y2'] + .25, '#4a4a46'); rf = CK['roof']; s.rect('WALL', -rf['W'] / 2, CK['H'] - rf['t'], rf['W'] / 2, CK['H'], '#8b8878'); s.dim((-1.95, 0), (-1.95, CK['H']), .5); s.dim((e, f['y2']), (e, Bx['y1']), -.5); s.dim((e, Bx['y1']), (e, Bx['y2']), -.5); s.dim((-1.95, 0), (1.95, 0), -.4); s.dim((-e, 2.8), (e, 2.8), .01); s.text(1.95, D['y'], '문자판 지름 940', .15, 'l')
X, Y = 5.9, 3.0; s.circ('WALL', X, Y, r['r'], GR); s.circ('EDGE', X, Y, r['r'] - r['cap'], LAWN); [s.circ('PLANT', X + q[1] - CK['x'], Y - (q[2] - CK['z']), .38 if q[0] == 'azalea' else .15, FL[q[0]]) for q in J['flowers']['clock']]; [s.rect('WALL', X - a / 2, Y - a / 2, X + a / 2, Y + a / 2, c) for a, c in ((f['bot'], GR), (f['top'], '#e6e3dc'))]; [s.rect('WALL', X + a * .45 - .15, Y + b_ * .45 - .15, X + a * .45 + .15, Y + b_ * .45 + .15, '#b9b5aa') for a in (-1, 1) for b_ in (-1, 1)]; s.dim((X - 1.95, Y - 1.95), (X + 1.95, Y - 1.95), -.3); s.dim((X - .86, Y + .86), (X + .86, Y + .86), 1.5); s.text(X, Y + 2.85, '평면', .2); s.save()
# ── 10. 등나무 쉼터 ──
s = Sheet('10_arbor', '등나무 쉼터 — 정면 · 옆면 · 평면. 5,600 × 3,400, 콘크리트 기둥 여섯 (자갈색 칠) · 들보 · 묵은 등나무 두 그루 · 나무 의자 둘 · 돌 탁자', (-3.6, -4.9, 8.0, 3.6), 118); ground(s, -3.3, 3.3, 0); ground(s, 4.0, 7.8, 0)
hp, bw, bh = AB['hPost'], *AB['beam']
for px in AB['px']: s.rect('WALL', px - AB['r'], 0, px + AB['r'], hp, '#9a6a58')
s.line('WALL', (-2.8, hp + bh), (2.8, hp + bh), (2.8, hp + .14), (2.6, hp), (-2.6, hp), (-2.8, hp + .14), close=True, fill=GR); k = round(5.3 / AB['slat']['gap']); [s.rect('WALL', -2.62 + i * 5.24 / k - .05, hp + bh, -2.62 + i * 5.24 / k + .05, hp + bh + .16, GR) for i in range(k + 1)]
for vx, s_ in ((-2.15, 1), (.25, 1)):
    for d in (-.05, .05): s.line('PLANT', *[(vx + d * math.cos(y * 5) + y * .06, y) for y in [i * hp / 14 for i in range(15)]])
s.line('PLANT', *[(-2.9 + i * .2, 2.86 + .16 * abs(math.sin(i * 1.7)) + (.14 if i % 3 == 0 else 0)) for i in range(30)]); T = AB['table']; s.rect('WALL', T['x'] - .42, .64, T['x'] + .42, .72, GR); s.rect('WALL', T['x'] - .13, 0, T['x'] + .13, .64, GR); [s.rect('WALL', a - .19, .36, a + .19, .44, GR) for a, _ in AB['stools'][:2]]; s.rect('EDGE', -2.0, .4, -.3, .46, '#cda77d'); s.rect('EDGE', -2.0, .55, -.3, .82, '#cda77d')
s.dim((-2.8, 0), (-2.8, AB['top']), .3); s.dim((-2.4, 0), (0, 0), -.3); s.dim((0, 0), (2.4, 0), -.3); s.text(0, 3.3, '정면 (남쪽)', .2); cx = 5.9; [s.rect('WALL', cx + a - AB['r'], 0, cx + a + AB['r'], hp, '#9a6a58') for a in AB['pz']]; [s.rect('WALL', cx + a - bw / 2, hp, cx + a + bw / 2, hp + bh, GR) for a in AB['pz']]; s.line('WALL', (cx - 1.7, hp + bh + .16), (cx + 1.7, hp + bh + .16), (cx + 1.7, hp + bh + .06), (cx + 1.6, hp + bh), (cx - 1.6, hp + bh), (cx - 1.7, hp + bh + .06), close=True, fill=GR); s.dim((cx - 1.32, 0), (cx + 1.32, 0), -.3); s.dim((cx + 1.7, 0), (cx + 1.7, hp), -.2, '들보 밑 2,300'); s.text(cx, 3.3, '옆면', .2)
Y = -2.75; arb = dict(x=0, z=-Y); arbor(s, arb); [s.rect('HID', -2.62 + i * 5.24 / k - .05, Y - 1.7, -2.62 + i * 5.24 / k + .05, Y + 1.7) for i in range(k + 1)]; s.dim((-2.8, Y - 1.7), (2.8, Y - 1.7), -.25); s.dim((2.8, Y - 1.7), (2.8, Y + 1.7), -.3); s.text(4.6, Y + .3, '평면 (점선 = 위 살)', .18, 'l'); s.text(4.6, Y, '살 간격 약 430', .16, 'l'); s.save()
# ── 11. 채우는 물건 ──
s = Sheet('11_fill', '빈 곳을 채우는 물건 — 정면 (목표 그림 od_garden · od_arbor 의 모양을 따른다)', (-.3, -.95, 15.2, 5.6), 88); ground(s, 0, 15, 0); ground(s, 0, 15, 3.1)
def T2(x, y, t): s.text(x, y - .35, t, .17); 
R_ = [(0, .2), (.12, .9), (.45, 1.35), (.95, 1.7), (1.6, 1.72), (2.2, 1.5), (2.58, 1.02), (2.7, .5), (2.62, .2)]; s.rect('WALL', .3, 3.1, 3.3, 3.3, GR); s.line('WALL', *[(.45 + x, 3.1 + y) for x, y in R_], close=True, fill='#aaa197'); s.line('EDGE', (1.1, 3.75), (2.55, 3.75), (2.55, 4.45), (1.1, 4.45), close=True, fill='#3a3f42'); T2(1.8, 3.1, '교훈석 2,700 × 1,500 × 1,750')
s.line('WALL', *[(4.2 + x * .8, 3.1 + y * .8) for x, y in R_], close=True, fill='#aaa197'); s.rect('EDGE', 4.7, 3.65, 5.9, 4.2, '#3a3f42'); T2(5.3, 3.1, '교명석 (같은 돌 0.8 배)')
x = 8.6; [s.rect('STEEL', x + a - .06, 3.1, x + a + .06, 4.2, '#2f5f56') for a in (-1.0, 1.0)]; s.rect('WALL', x - 1.55, 3.95, x + 1.55, 5.4, ALU); s.rect('EDGE', x - 1.45, 4.05, x + 1.45, 5.3, GLS); s.line('STEEL', (x, 4.05), (x, 5.3)); [s.rect('EDGE', x + a, 4.45, x + a + .34, 4.95, '#f7f5ea') for a in (-1.25, -.75, .15, .7)]; s.dim((x + 1.55, 3.1), (x + 1.55, 5.4), -.25); T2(x, 3.1, '유리 게시판 3,100 × 500')
x = 13.0; s.rect('WALL', x - 1.65, 3.1, x + 1.65, 3.55, GR); s.rect('WALL', x - 1.65, 3.55, x + 1.65, 3.8, '#dfe9ec'); s.rect('WALL', x - 1.65, 3.8, x + 1.65, 4.15, '#e9e2d6'); s.rect('WALL', x - 1.7, 4.15, x + 1.7, 4.23, GR); [s.line('STEEL', (x + a, 4.0), (x + a, 3.9), (x + a + .05, 3.86)) for a in (-1.2, -.6, 0, .6, 1.2)]; T2(x, 3.1, '타일 수돗가 3,300 × 760 · 꼭지 다섯')
s.rect('WALL', .3, .32, 1.8, .42, GR); [s.rect('WALL', a, 0, a + .26, .32, GR) for a in (.5, 1.34)]; T2(1.05, 0, '돌 의자 1,500 × 420'); [(s.line('BRICK', (2.6 + i * .46 - .15, 0), (2.6 + i * .46 + .15, 0), (2.6 + i * .46 + .2, .34), (2.6 + i * .46 - .2, .34), close=True, fill=BRK), s.circ('PLANT', 2.6 + i * .46, .52, .2, FL['mum' if i % 2 else 'azalea'])) for i in range(5)]; T2(3.5, 0, '화분 줄 (460 간격)')
for i in range(6): a = 5.4 + i * .55; s.line('STEEL', (a, .04), (a, .42), (a + .06, .5), (a + .16, .5), (a + .22, .42), (a + .22, .04))
s.rect('STEEL', 5.2, 0, 8.5, .05, ALU); T2(6.85, 0, '자전거 거치대 (550 간격)'); s.rect('WALL', 9.2, 0, 12.8, .18, GR); [s.circ('PLANT', 9.5 + i * .33, .36, .2, FL[('mum', 'azalea', 'marigold')[i % 3]]) for i in range(10)]; T2(11.0, 0, '화강석 턱 화단 3,600 × 1,800'); s.rect('WALL', 13.6, 0, 13.74, .75, GR); s.circ('PLANT', 14.15, .34, .3, '#4c8a62'); s.circ('EDGE', 14.15, .34, .1, '#dfe3e5'); T2(14.0, 0, '호스 걸이'); s.save()
# ── 12. 치울 것 ──
bx = (-114, 114, -60, 70); s = Sheet('12_remove', '치울 것 — 빨간 상자 (번호는 자리표 REMOVE 차례 · 단위 mm · 북쪽이 위)', (bx[0], n(70.6), bx[1], n(-60)), 9.4); R(s, 'EDGE', [-114, 114, -60, 70], '#eef1e4'); base(s, bx, True, 1.4, False)
for i, q in enumerate(J['REMOVE']):
    a = q['at']; g = .5 if a[1] - a[0] < 1 else 0; R(s, 'DIM', [a[0] - g, a[1] + g, a[2] - g, a[3] + g], None if q['id'] in ('gymstrip', 'parking2', 'recycle') else '#f0b0a8'); s.text((a[0] + a[1]) / 2, n(a[2] - g) + 1.0, f"{i + 1} {q['id']}", 1.0, L='DIM')
s.save(); print('sheets 12')
