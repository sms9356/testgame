# 바깥 소품 (공중전화 부스 · 전화기 · 등나무 쉼터 · 화단 소품) → assets/models/outdoor/SM_OUT_*.glb
#   blender -b --factory-startup --python tools/tex/outdoor_kit.py -- <출력 폴더> [미리보기 앞이름 또는 -] [이름,이름] [fast|look]   → node tools/outdoor_pack.mjs 로 싼다
#   좌표 · 재질 규칙은 guard_kit.py 와 같다 (정면 +z · 원점 = 밑면 가운데). 사진 조각 = outdoor_src.py. 상표 · 글씨 없음 (게임이 그린다)
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from guard_kit import *
from guard_kit import LIN, HP, PI2, GLASS, P, PARTS, S, C, painted
from guard_kit2 import lz
from kitlib import clone
from mathutils import noise as NZ
OS_ = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src', 'out', ''); GLASS.name = 'MI_OUT_GLASS'; nzv = lambda x, y, z: NZ.noise(Vector((x, y, z)))
alum = mat('alum', (.40, .41, .41), .42, .55, var=.10, scale=7, wear=.45, wearcol=(.56, .56, .55), img='greymetal_map.webp', size=.9, mean=.16, amt=.30, bump=.0002, dirt=1.1, ao=.7)
teal = mat('teal', (.016, .125, .135), .44, .05, var=.12, scale=6, wear=.55, wearcol=(.20, .29, .28), img='greymetal_map.webp', size=1.1, mean=.16, amt=.35, bump=.0003, ao=.6)
band = mat('band', (.60, .60, .565), .40, 0, var=.09, scale=5, wear=.4, wearcol=(.42, .39, .33), img='greymetal_map.webp', size=1.3, mean=.16, amt=.35, ao=.8)
steel = mat('steel', None, .36, .60, var=.10, scale=6, wear=.3, wearcol=(.62, .61, .59), img=OS_ + 'steel.webp', size=.9, rot=(0, HP, 0), mirror=True, tint=(.80, .80, .79), bump=.0002, ao=.7); steeld = mat('steeld', (.16, .155, .15), .5, .5, var=.12, wear=.4)
conc = mat('conc', None, .93, var=.10, scale=3, wear=.3, wearcol=(.44, .43, .40), img='fac_conc_map.webp', size=1.1, bump=.0016, dirt=.3, ao=.6); chk = mat('chk', None, .46, .55, var=.12, scale=5, wear=0, img='fac_checker_map.webp', size=.5, bump=.0010, ao=.5)
cast = mat('cast', (.375, .370, .350), .50, .30, var=.07, scale=16, wear=.75, wearcol=(.58, .57, .55), img='greymetal_map.webp', size=.4, mean=.16, amt=.25, bump=.00015, ao=.85); castd = mat('castd', (.032, .032, .034), .5, .1, var=.08, wear=.4); hand = mat('hand', (.018, .018, .020), .30, 0, var=.14, scale=30, wear=.8, wearcol=(.10, .10, .10), ao=.8); hole = mat('hole', (.006, .006, .007), .8, var=.05, wear=0)
book = mat('book', (.42, .36, .16), .8, var=.14, scale=12, wear=.7, wearcol=(.60, .56, .44), ao=.8); page = mat('page', (.56, .52, .42), .9, var=.12, scale=60, wear=0, grain=(.2, .2, 8))
def photo(n, img, cx, cy, w, h, z, d=.004, bev=.0012, metal=.25, rough=.45, dense=1.6):   # 앞면 사진을 붙인 도드라진 판
    m = mat(n, None, rough, metal, img=OS_ + 'ph_' + img + '.webp', plane=((cx - w / 2, cy - h / 2, z), (w, 0, 0), (0, h, 0)), var=.02, wear=.15, wearcol=(.5, .5, .48), ao=.4, dense=dense, bump=.0004); box(cx - w / 2, cx + w / 2, cy - h / 2, cy + h / 2, z - .001, z + d, m, bev, skip='N'); return m
def BOOTH():   # 공중전화 부스 .95 × .95 × 2.35 : 앞(+z)이 트이고 전화기 기둥은 오른쪽 뒤. 유리 · 등관 · 전화기는 게임이 얹는다
    w, t, top = .475, .07, 2.02
    b = box(-.54, .54, -.02, .045, -.54, .54, conc, .012, 2); box(-w + .02, w - .02, .044, .051, -w + .02, w + .01, chk, .002, skip='B')
    for sx in (-1, 1):
        for sz in (-1, 1):
            x0, x1 = sorted((sx * w, sx * (w - t))); z0, z1 = sorted((sz * w, sz * (w - t))); box(x0, x1, .048, top, z0, z1, alum, .006, 2, skip='BT'); fx = sorted((sx * w + sx * .022, sx * (w - t) - sx * .012)); fz = sorted((sz * w + sz * .022, sz * (w - t) - sz * .012)); box(*fx, .045, .058, *fz, steeld, .002, skip='B'); [disc((sx * (w + .010), .057, sz * (w - q)), .007, .007, steeld, 'y', 6) for q in (.018, .055)]
    r = w - t
    for y0, y1, d in ((.10, .185, .046), (.80, .88, .052), (1.945, top, .05)):   # 세 면의 가로 살
        c = w - t / 2; box(-r, r, y0, y1, -c - d / 2, -c + d / 2, alum, .003, skip='EW'); [box(s * c - d / 2, s * c + d / 2, y0, y1, -r, r, alum, .003, skip='NS') for s in (-1, 1)]
    for y0, y1 in ((.185, .80), (.88, 1.945)):   # 유리 고무 테
        for s in (-1, 1): [box(s * (w - t / 2) - .012, s * (w - t / 2) + .012, y0, y1, *q, hole, skip='TB') for q in ((-r, -r + .010), (r - .010, r))]
        [box(*q, y0, y1, -(w - t / 2) - .012, -(w - t / 2) + .012, hole, skip='TB') for q in ((-r, -r + .010), (r - .010, r))]
    box(-r, r, 1.955, top, w - t + .008, w - .010, alum, .003, skip='EW')
    # 지붕: 흰 띠 + 휜 청록 덮개 (휜 꼴이 앞에서 보인다)
    o = .505; box(-o, o, 2.018, 2.042, -o, o, teal, .004); box(-w - .004, w + .004, 2.04, 2.205, -w - .004, w + .004, band, .003, skip='TB')
    for s in (-1, 1): [box(*sorted((s * (w - .012), s * (w + .012))), 2.04, 2.205, *sorted((q * (w - .012), q * (w + .012))), alum, .003, skip='TB') for q in (-1, 1)]
    X, n = .535, 14; arc = [(-X + 2 * X * i / n, 2.232 + .118 * (1 - (2 * i / n - 1) ** 2)) for i in range(n + 1)]; k = len(PARTS); prism([(-X, 2.198), (X, 2.198)] + arc[::-1], -X, X, teal); turn(PARTS[-1], (0, HP, 0), (0, 0, 0)); [box(-X - .004, X + .004, 2.196, 2.226, *q, teal, .004, 2) for q in ((X - .004, X + .010), (-X - .010, -X + .004))]
    [disc((x, 2.232 + .118 * (1 - (x / X) ** 2) - .002, z), .008, .006, steeld, 'y', 6) for x in (-.36, 0, .36) for z in (-.50, .50)]
    box(-w + .01, w - .01, 1.988, 2.0, -w + .01, w - .01, band, skip='TNSEW'); [box(-.36, .36, 1.9875, 1.989, -.40 + .16 * i, -.394 + .16 * i, hole, skip='T') for i in range(6)]; box(-.33, .33, 1.952, 1.989, -.05, .05, band, .004, 2, skip='T'); [box(*sorted((s * .325, s * .300)), 1.925, 1.954, -.018, .018, band, .003) for s in (-1, 1)]
    # 전화기 기둥 · 선반
    a, b_, z0, z1 = .09, .39, -.425, -.34; box(a, b_, .05, 1.96, z0, z1, steel, .006, 2, skip='BT'); box(a - .012, b_ + .012, .05, .066, z0 - .005, z1 + .014, steeld, .003); [disc((x, y, z1 - .001), .006, .004, steeld, 'z', 6) for x in (a + .022, b_ - .022) for y in (.13, .55, .90, 1.52, 1.90)]; box(a - .001, b_ + .001, .935, .939, z0, z1 + .0012, hole, skip='N'); box(a + .055, b_ - .055, 1.60, 1.76, z1 - .001, z1 + .005, band, .002, skip='N'); [box(*q, z1 + .004, z1 + .010, steel, .002, skip='N') for q in ((a + .050, a + .062, 1.59, 1.77), (b_ - .062, b_ - .050, 1.59, 1.77), (a + .062, b_ - .062, 1.59, 1.602))]
    box(-.12, .40, .955, .980, z1, -.07, steel, .008, 3); box(-.12, .40, .980, .990, z1, z1 + .008, steel, .002); box(.10, .38, .979, 1.0, z1, -.15, steeld, .002)
    for x in (.12, .34): prism([(z1 - .002, .955), (-.12, .955), (-.13, .935), (z1 - .002, .77)], x, x + .006, steel)
    box(.06, .40, .600, .612, z1, -.13, steel, .003); box(.06, .40, .612, .640, -.136, -.130, steel, .002); k = len(PARTS); box(-.10, .10, 0, .034, -.13, .13, page, .003); box(-.103, .103, .034, .038, -.133, .133, book, .002, rot=(.03, 0, .05)); box(-.103, .103, -.004, 0, -.133, .133, book, .002); shift(k, .22, .617, -.232, (0, .22, 0)); tube([(.05, .66, z1 + .01), (.055, .60, z1 + .03), (.07, .57, -.24), (.10, .585, -.20), (.13, .616, -.19)], .003, steeld, 5)
def PHONE():   # 카드 · 동전 공중전화 .26 × .46 × .20 (원점 = 뒷면 밑 가운데). 수화기는 HANDSET (자리 -.090, .290, .152) · 화면 글씨는 게임이 그린다 (가운데 .043, .404 · .118 × .044 · z .1575)
    W = .13; prism([(0, 0), (.172, 0), (.186, .014), (.186, .118), (.180, .126), (.156, .150), (.150, .160), (.150, .440), (.140, .456), (.128, .46), (0, .46)], -W, W, cast); [prism([(0, .002), (.176, .002), (.190, .016), (.190, .120), (.183, .130), (.159, .154), (.154, .164), (.154, .440), (.143, .460), (.129, .464), (0, .464)], *sorted((s * (W - .004), s * (W + .003))), cast) for s in (-1, 1)]
    photo('lcd', 'lcd', .043, .404, .152, .077, .150, .005); photo('keys', 'keys', .022, .268, .112, .150, .150, .004); photo('coin', 'coin', .1035, .312, .040, .037, .150, .005); photo('card', 'card', -.052, .068, .118, .076, .186, .006); photo('ret', 'ret', .074, .062, .082, .082, .186, .006)
    [disc((x, y, .149), .0045, .003, steeld, 'z', 6) for x, y in ((-.045, .448), (.119, .172), (-.045, .172), (.119, .348))]; box(.090, .117, .225, .262, .149, .153, castd, .002, skip='N'); [box(.086 + .0095 * i, .091 + .0095 * i, .190, .206, .149, .153, castd, .001, skip='N') for i in range(3)]
    for y in (.196, .384):   # 수화기 받침 컵
        lz([(.001, .004), (.024, .004), (.027, .014), (.033, .014), (.034, 0)], (-.090, y, .149), castd, 16)
    box(-.118, -.062, .402, .416, .149, .176, cast, .004, 2); box(-.095, -.085, .388, .402, .150, .170, steeld, .002)   # 거는 고리
    disc((-W - .001, .060, .095), .013, -.016, steeld, 'x', 10); disc((-W - .015, .060, .095), .008, -.012, steeld, 'x', 8); lz([(.012, 0), (.012, .004), (.009, .006), (.001, .006)], (.012, .064, .1855), steeld, 10); box(-.05, .05, .4635, .467, .03, .11, castd, .002)
def HANDSET():   # 수화기 .055 × .235 × .06 (원점 = 가운데 · 귀 · 입 쪽 -z)
    n = 26; P_ = [(-.5 + i / n) for i in range(n + 1)]
    def f(u, v, s):
        a = u * PI2; y = -.112 + .224 * v; q = abs(2 * v - 1); z0 = .001 if q > .999 else 1; e = max(0, (q - .55) / .45); wx = .0145 + .0125 * min(1, e * 1.6) - .010 * max(0, (q - .93) / .07); wz = .0115 + .003 * min(1, e * 2) - .006 * max(0, (q - .93) / .07); return (wx * z0 * math.copysign(abs(C(a)) ** .8, C(a)), y, .040 - .012 * q ** 3 + wz * z0 * math.copysign(abs(S(a)) ** .8, S(a)))
    grid(f, 16, n, hand); [lz([(.024, 0), (.0265, .004), (.0265, .018), (.022, .032)], (0, y, .002), hand, 18) for y in (-.090, .090)]; [disc((0, y, .0015), .0225, .002, castd, 'z', 16) for y in (-.090, .090)]; [disc((.012 * C(k * PI2 / 6) * (k < 6), y + .012 * S(k * PI2 / 6) * (k < 6), .0008), .0022, .001, hole, 'z', 5) for k in range(7) for y in (-.090, .090)]; disc((0, -.124, .030), .006, .018, steeld, 'y', 8)
# ── 등나무 쉼터 · 화단 소품 ──
GRN = os.environ.get('OUT_GRANITE', os.path.abspath(os.path.join(OS_, '..', '..', '..', '..', '..', 'outdoor_src', 'tex', 'granite_BC.png')))   # 동상 받침과 같은 화강암
redp = mat('redp', (.140, .064, .044), .82, var=.34, scale=4, wear=.55, wearcol=(.36, .30, .24), img='plaster_map.webp', size=1.2, mean=.62, amt=.9, bump=.0012, dirt=1.3, ao=.7); cream = mat('cream', (.27, .240, .190), .92, var=.62, scale=5, wear=.7, wearcol=(.16, .15, .13), grain=(2.2, 2.2, .45), img='fac_conc_map.webp', size=1.3, mean=.30, amt=.8, bump=.0018, ao=.9); cwear = mat('cwear', (.25, .238, .212), .95, var=.36, scale=9, wear=.2, img='fac_conc_map.webp', size=.8, mean=.30, amt=.9, bump=.0020, dirt=.9)
barkv = mat('barkv', (.135, .108, .082), .95, var=.24, scale=9, wear=.4, wearcol=(.24, .21, .17), grain=(3, 3, .5), img='bark_map.webp', size=.42, mean=.30, amt=.9, bump=.0040, ao=.95, dirt=.5)
gran = mat('gran', None, .80, var=.07, scale=2.4, wear=.25, wearcol=(.62, .60, .56), img=GRN, size=.6, tint=(.88, .87, .84), bump=.0004, dirt=1.1, ao=.7); rock = mat('rock', (.168, .160, .145), .90, var=.44, scale=2.2, wear=.75, wearcol=(.40, .37, .32), img=GRN, size=.9, mean=.55, amt=.9, bump=.0045, dirt=1.2, ao=.9); inlay = mat('inlay', (.020, .021, .023), .30, var=.10, scale=5, wear=.3, wearcol=(.12, .12, .12), ao=.7)
def xprism(pts, z0, z1, m): o = prism(pts, -z1, -z0, m); turn(o, (0, HP, 0), (0, 0, 0)); return o   # (x, y) 단면을 z 로 민다
def limb(pts, r0, r1, m, seg=7, nv=None, knot=.12, sd=0, tip=False):   # 휘고 굵기가 변하는 줄기
    Q = [Vector(p) for p in pts]; n = len(Q) - 1; nv = nv or n * 3
    def at(t): t = max(0, min(n - 1e-6, t * n)); i = int(t); f = t - i; a, b, c, d = Q[max(0, i - 1)], Q[i], Q[i + 1], Q[min(n, i + 2)]; return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3)
    def f(u, v, s):
        p = at(v); d = (at(min(1, v + .01)) - at(max(0, v - .01))).normalized(); x = d.cross(Vector((.31, .2, .93))).normalized(); y = d.cross(x); a = u * PI2; r = (r0 + (r1 - r0) * v) * (1 + knot * nzv(v * n * 1.7 + sd, S(a) * .8, C(a) * .8)); r = .001 if tip and v > .999 else r; q = p + x * C(a) * r + y * S(a) * r; return tuple(q)
    return grid(f, seg, nv, m)
def ARBOR():   # 등나무 쉼터 5.6 × 3.4 × 2.74 : 둥근 기둥 여섯 · 끝을 친 들보 · 살대 13 · 감아 오른 묵은 줄기 두 그루 · 돌 탁자 + 걸상 셋 (잎과 긴 의자는 게임이 얹는다)
    r = .15; X, Z, H = (-2.4, 0, 2.4), (-1.32, 1.32), 2.3; k = len(PARTS); X0, Z0 = -2.4, 1.32
    lathe([(r + .012, -.03), (r - .008, .03), (r - .010, .34)], (X0, 0, Z0), cwear, 18); grid(lambda u, v, s: (X0 + r * S(u * PI2), (.10 + .16 * max(-.4, nzv(S(u * PI2) * 1.6 + 3, C(u * PI2) * 1.6, 1.3))) * (1 - v) + H * v, Z0 + r * C(u * PI2)), 18, 5, redp); clone(k, [(x - X0, 0, z - Z0, 0) for x in X for z in Z if (x, z) != (X0, Z0)])
    k = len(PARTS); xprism([(-2.8, H + .28), (-2.8, H + .15), (-2.62, H), (0, H), (0, H + .28)], Z0 - .09, Z0 + .09, cream); clone(k, [(0, 0, -2 * Z0, 0)]); k = len(PARTS); xprism([(0, H + .28), (0, H), (2.62, H), (2.8, H + .15), (2.8, H + .28)], Z0 - .09, Z0 + .09, cream); clone(k, [(0, 0, -2 * Z0, 0)])
    k = len(PARTS); y = H + .28; o = prism([(-1.7, y + .16), (-1.7, y + .075), (-1.60, y), (1.60, y), (1.7, y + .075), (1.7, y + .16)], -.05, .05, cream); shift(k, -2.58, 0, 0); clone(k, [(.43 * i, 0, .012 * (-1) ** i, .006 * (-1) ** i) for i in range(1, 13)])
    T = 2.80
    for q, (vx, vz) in enumerate(((-2.4, -1.0), (0, 1.02))):   # 감아 오른 줄기 + 살대 위로 뻗은 가지
        px, pz = vx, Z[0] if vz < 0 else Z[1]; into = 1 if vz < 0 else -1
        for s in range(3):
            pts = []
            for i in range(10): t = i / 9; a = s * PI2 / 3 + t * 5.6 + q; rr = .085 * (1 - .55 * t) + (.05 if i == 0 else 0); pts.append((px + rr * C(a) + .05 * S(t * 7 + q * 2), -.04 + 2.72 * t, pz + into * (.30 - .06 * t) + rr * S(a) * .9))
            e = pts[-1]; dx = (1.1, .3, -.35)[s] * (1 if q == 0 else (-1, 1, 2.4)[s]); pts += [(e[0] + dx * .5, T, e[2] + into * .30), (e[0] + dx * 1.3, T + .05, e[2] + into * (.8 + .3 * s)), (e[0] + dx * 1.9, T + .02, e[2] + into * (1.5 + .2 * s)), (e[0] + dx * 2.6, T + .10, e[2] + into * (2.0 + .15 * s))]; limb(pts, (.088, .062, .050)[s], .013, barkv, 8, 34, .42, s * 7 + q * 31)
        for b in range(9):   # 잔가지
            R = random.Random(b + q * 40); x = px + R.uniform(-.2, 2.2) * (1 if q == 0 else R.choice((-1, 1))); z = pz + into * R.uniform(.2, 2.3); a = R.uniform(0, PI2); p = [(x, T, z)]
            for i in range(4): a += R.uniform(-.8, .8); l = R.uniform(.22, .42); p.append((max(-2.95, min(2.95, p[-1][0] + C(a) * l)), T + R.uniform(-.02, .16) - (.10 if i == 3 else 0), max(-1.95, min(1.95, p[-1][2] + S(a) * l))))
            limb(p, .015, .004, barkv, 5, 8, .2, b, True)
    # 돌 탁자 · 걸상
    tx = 1.35; lathe([(.13, .650), (.408, .655), (.42, .665), (.42, .708), (.405, .72), (.001, .72)], (tx, 0, 0), gran, 28); lathe([(.17, 0), (.155, .05), (.12, .10), (.115, .60), (.15, .655)], (tx, 0, 0), cream, 16); k = len(PARTS); lathe([(.10, .352), (.182, .355), (.19, .365), (.19, .410), (.180, .42), (.001, .42)], (.55, 0, 0), gran, 20); lathe([(.135, 0), (.12, .04), (.105, .10), (.11, .355)], (.55, 0, 0), cream, 14); clone(k, [(1.2, 0, -.68, 0), (1.2, 0, .68, 0)])
def at4(k, i): shift(k, i * 4., 0, 0)   # 화단 소품은 한 장에 구워 4 m 간격으로 늘어놓는다 (게임이 x 로 나눈다)
def boulder(w, h, d, cy, m, seed, front=None, sub=4):   # 쪼갠 자연석: 둥근 덩이를 여러 평면으로 깎고 결을 준다
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1); R = random.Random(seed); cut = [(Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, .8))).normalized(), R.uniform(.74, .93)) for _ in range(17)]
    for v in bm.verts:
        p = v.co.copy()
        for n, dd in cut: e = p.dot(n) - dd; p -= n * max(0, e) * .93
        p *= 1 + .045 * NZ.noise(p * 2.1 + Vector((seed, 0, 0))) + .018 * NZ.noise(p * 6.3); x, y, z = p.x * w / 2 * 1.1, p.z * h / 2 * 1.1, -p.y * d / 2 * 1.1
        if front and z > front: z = front + (z - front) * .10
        v.co = P(x, max(-.05, y + cy), z)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('r'); bm.to_mesh(me); bm.free(); return add(me, m, smooth=True)
def GARDA():   # 돌 · 화분 : 0 MOTTO · 1 STONEBENCH · 2 POT_A 토분 · 3 POT_B 검은 플라스틱 · 4 POT_C 갈색 자배기 · 5 POT_D 시멘트 화분 · 6 POT_E 고무 화분 · 7 KERB 1 m
    k = len(PARTS); boulder(2.45, 1.52, 1.10, .92, rock, 11, .40); boulder(2.55, .34, 1.42, .06, rock, 5, None, 3); w, h, y = .76, .36, .98   # 판 1.52 × .72 가운데 y .98 · 앞 z .432
    ns = [(-w + .05, -h), (w - .05, -h), (w, -h + .05), (w, h - .05), (w - .05, h), (-w + .05, h), (-w, h - .05), (-w, -h + .05)]; xprism([(a, y + b) for a, b in ns], .37, .432, inlay); at4(k, 0)
    k = len(PARTS); box(-.75, .75, .315, .42, -.21, .21, gran, .010, 2); c = len(PARTS); box(-.52, -.30, -.03, .316, -.165, .165, gran, .008, 2, skip='BT'); clone(c, [(.82, 0, 0, 0)]); 
    for q in PARTS[k:]: q.data.transform(Matrix.Translation(P(4, 0, 0)))
    terra = mat('terra', (.40, .130, .058), .82, var=.14, scale=7, wear=.5, wearcol=(.52, .30, .20), dirt=.9, ao=.8, bump=.0006); blkp = mat('blkp', (.026, .028, .032), .50, var=.14, wear=.5, wearcol=(.12, .12, .12), dirt=1.2); brnp = mat('brnp', (.105, .042, .026), .30, var=.12, wear=.5, wearcol=(.25, .14, .10), dirt=.9); redr = mat('redr', (.19, .040, .024), .55, var=.12, wear=.5, wearcol=(.32, .13, .10), dirt=1.1); soil = mat('soil', None, .98, var=.12, scale=9, wear=0, img='veg_soil_map.webp', size=.5, tint=(.62, .60, .58), bump=.006, ao=.9)
    def pot(i, pr, m, ys, rs): k = len(PARTS); lathe(pr, (0, 0, 0), m, 20); grid(lambda u, v, s: ((rs * v + .001) * S(u * PI2), ys + .012 * NZ.noise(Vector((v * 3 * S(u * PI2), v * 3 * C(u * PI2), i))) + .012 * (1 - v), (rs * v + .001) * C(u * PI2)), 14, 3, soil, flip=True); at4(k, i)
    pot(2, [(.128, 0), (.130, .01), (.170, .30), (.186, .302), (.192, .312), (.192, .358), (.186, .364), (.166, .364), (.160, .32)], terra, .325, .162); pot(3, [(.122, 0), (.125, .01), (.162, .33), (.180, .335), (.182, .362), (.176, .368), (.163, .366), (.156, .32)], blkp, .33, .158); pot(4, [(.115, 0), (.120, .012), (.175, .09), (.198, .17), (.200, .22), (.212, .228), (.212, .248), (.204, .254), (.190, .248), (.184, .20)], brnp, .205, .186); pot(6, [(.150, 0), (.153, .01), (.188, .24), (.198, .244), (.200, .268), (.194, .274), (.182, .270), (.176, .22)], redr, .232, .178)
    k = len(PARTS); o = box(-.205, .205, 0, .27, -.165, .165, cwear, .012, 2, skip='T'); shrink(o, 0, .27, .84); [box(*q, cwear, .006, 2) for q in ((-.212, .212, .235, .285, .140, .172), (-.212, .212, .235, .285, -.172, -.140), (-.212, -.180, .235, .285, -.14, .14), (.180, .212, .235, .285, -.14, .14))]; box(-.181, .181, .20, .252, -.141, .141, soil, 0, skip='NSEWB'); at4(k, 5)
    k = len(PARTS); box(.004, .996, -.06, .18, -.075, .075, gran, .014, 3, skip='B'); at4(k, 7)
def GARDB():   # 쇠 · 타일 : 0 BOARD · 1 TAP · 2 RACK 한 칸 · 3 HOSE · 4 TREETAG
    galv = mat('galv', (.33, .325, .31), .5, .5, var=.16, scale=6, wear=.6, wearcol=(.24, .13, .07), img='greymetal_map.webp', size=1.1, mean=.16, amt=.35, bump=.0002, dirt=.7, ao=.8); grnp = mat('grnp', (.018, .110, .062), .5, .05, var=.12, scale=6, wear=.7, wearcol=(.20, .16, .11), img='greymetal_map.webp', size=1.0, mean=.16, amt=.3, dirt=1.0); feltg = mat('feltg', (.235, .25, .225), .95, var=.16, scale=2.2, wear=0, img=LIN, size=.3, mean=.38, amt=.5, bump=.0003, ao=.9); tube_ = mat('tube_', (.42, .42, .41), .36, .7, var=.10, scale=14, wear=.4, wearcol=(.24, .15, .09), dirt=.8)
    tilep = mat('tilep', (.42, .365, .31), .38, var=.34, scale=4, grain=(2, 2, .4), wear=.3, wearcol=(.36, .33, .28), img='fac_wtile_map.webp', size=1.2, mean=.62, amt=1.3, bump=.0014, dirt=.8, ao=.9); chr2 = mat('chr2', (.50, .50, .48), .26, .85, var=.10, scale=30, wear=.3, wearcol=(.38, .28, .16)); hosep = mat('hosep', (.020, .165, .075), .42, var=.10, scale=12, wear=.4, wearcol=(.12, .30, .18)); rustf = mat('rustf', (.10, .055, .035), .75, .3, var=.3, scale=14, wear=.4, wearcol=(.20, .10, .05), dirt=.6)
    k = len(PARTS); W = 1.5; box(-W + .03, W - .03, 1.03, 2.13, -.07, -.045, feltg, skip='N'); box(-W, W, 1.0, 2.17, -.085, -.068, galv, .003)   # 게시 면 z -.045 · 2.86 × 1.02 · 유리 자리 z .055
    for q in ((-W, W, 2.10, 2.17), (-W, W, 1.0, 1.07)): box(*q, -.075, .075, galv, .006, 2)
    for q in ((-W, -W + .07), (W - .07, W)): box(*q, 1.07, 2.10, -.075, .075, galv, .006, 2, skip='TB')
    box(-.018, .018, 1.07, 2.10, .050, .066, galv, .002, skip='NTB'); [box(s * .05 - .012, s * .05 + .012, 1.50, 1.60, .062, .072, steeld, .003, skip='N') for s in (-1, 1)]; box(-.016, .016, 1.40, 1.44, .062, .080, chr2, .003); prism([(-.20, 2.205), (.22, 2.165), (.22, 2.180), (-.20, 2.222)], -W - .06, W + .06, galv); box(-W - .06, W + .06, 2.150, 2.182, .212, .222, galv, .002); [prism([(-.075, 2.165), (.20, 2.165), (-.075, 2.205)], x - .01, x + .01, galv) for x in (-1.2, 0, 1.2)]
    c = len(PARTS); box(-1.16, -1.05, -.03, 1.0, -.055, .055, grnp, .006, 2, skip='BT'); box(-1.085, -1.02, .03, .98, -.012, .012, grnp, .003); box(-1.22, -.99, .0, .012, -.115, .115, grnp, .003); [disc((x, .012, z), .010, .012, steeld, 'y', 6) for x in (-1.19, -1.02) for z in (-.085, .085)]; clone(c, [(2.21, 0, 0, 0)]); 
    for q in PARTS[k:]: q.data.transform(Matrix.Translation(P(0, 0, 0)))
    # 수돗가: 뒤 벽 z -.38..-.22 · 물받이 -.22...38
    k = len(PARTS); D = 4.0; w = 1.62; box(D - w, D + w, -.04, .98, -.38, -.235, cwear, .006, 2, skip='S'); box(D - w, D + w, .62, .98, -.236, -.232, tilep, skip='NTB'); box(D - w, D + w, -.04, .62, -.236, -.232, cwear, skip='NTB'); box(D - w - .03, D + w + .03, .975, 1.05, -.40, -.205, gran, .010, 2)
    box(D - w, D + w, .40, .43, -.232, .36, cwear, skip='N'); box(D - w, D + w, .16, .62, .30, .36, tilep, skip='TN'); box(D - w, D + w, .43, .62, .298, .302, tilep, skip='STB'); box(D - w - .01, D + w + .01, .612, .645, .290, .372, gran, .006, 2); [(box(*sorted((D + s * w, D + s * (w - .06))), .16, .62, -.232, .30, tilep, skip='NTS'), box(*sorted((D + s * (w + .01), D + s * (w - .07))), .612, .645, -.232, .30, gran, .006, 2, skip='N')) for s in (-1, 1)]; [box(D + x - .10, D + x + .10, -.04, .41, -.20, .26, cwear, .008, 2, skip='TB') for x in (-1.25, 0, 1.25)]; disc((D, .431, .05), .045, .004, steeld, 'y', 14); [disc((D + .018 * i, .434, .05), .006, .002, hole, 'y', 6) for i in (-1, 0, 1)]; tube([(D + .22, .41, .05), (D + .22, .05, .05)], .035, galv, 10)
    c = len(PARTS); x = D - 1.28; lz([(.026, 0), (.024, .008), (.013, .010)], (x, .80, -.232), chr2, 12); tube([(x, .80, -.225), (x, .80, -.12), (x, .792, -.098), (x, .770, -.090), (x, .735, -.090)], .0115, chr2, 9); disc((x, .800, -.155), .016, .030, chr2, 'y', 10); disc((x, .828, -.155), .006, .022, chr2, 'y', 8); box(x - .030, x + .030, .846, .856, -.163, -.147, chr2, .003); clone(c, [(.64 * i, 0, 0, 0) for i in range(1, 5)])
    # 자전거 거치대 한 칸 .55 × 1.10 × .5 (잇대어 놓는다)
    k = len(PARTS); D = 8.0
    for z in (-.48, .48): box(D - .275, D + .275, 0, .035, z - .02, z + .02, tube_, .003, skip='EW')
    c = len(PARTS); x = D - .17
    tube([(x, .02, -.48), (x, .20, -.48), (x + .005, .43, -.44), (x + .012, .485, -.40), (x + .02, .497, -.34), (x + .03, .47, -.25), (x + .05, .25, .10), (x + .06, .13, .27), (x + .07, .115, .36), (x + .08, .13, .44), (x + .08, .02, .48)], .0125, tube_, 7); tube([(x + .13, .02, -.48), (x + .13, .20, -.48), (x + .125, .43, -.44), (x + .118, .485, -.40), (x + .11, .497, -.34), (x + .10, .47, -.25), (x + .09, .28, .05)], .0125, tube_, 7); clone(c, [(.275, 0, 0, 0)])
    # 호스 걸이 .6 × .4 × .8 (벽은 -z): 수도 기둥 + 접이 틀에 감은 초록 호스
    k = len(PARTS); D = 12.0; box(D - .30, D - .17, -.03, .74, -.19, -.06, cwear, .010, 2, skip='B'); tube([(D - .235, .64, -.06), (D - .235, .64, .02), (D - .235, .63, .045), (D - .235, .57, .05)], .011, chr2, 8); disc((D - .235, .65, -.02), .013, .03, chr2, 'y', 8); box(D - .262, D - .208, .688, .697, -.030, -.012, chr2, .003); cx, cy, cz = D + .10, .26, .04
    for s in (-1, 1): tube([(cx - .19, .0, cz + s * .135), (cx - .11, .20, cz + s * .125), (cx, cy + .02, cz + s * .125), (cx + .11, .20, cz + s * .125), (cx + .19, .0, cz + s * .135)], .010, rustf, 6); ring((cx, cy, cz + s * .108), .185, .006, rustf, 20); [tube([(cx, cy, cz + s * .108), (cx + .185 * C(a), cy + .185 * S(a), cz + s * .108)], .005, rustf, 4) for a in (.4, 1.97, 3.54, 5.11)]
    tube([(cx, cy, cz - .13), (cx, cy, cz + .13)], .012, rustf, 8); tube([(cx - .11, .20, cz + .125), (cx - .13, .50, cz + .02), (cx - .11, .20, cz - .125)], .009, rustf, 6); P2 = []
    for i in range(150): t = i / 149; a = t * PI2 * 9.4; q = (t * 5) % 2; P2.append((cx + (.118 + .042 * math.floor(t * 2.99) / 2 + .0035 * S(a * .37)) * C(a), cy + (.118 + .042 * math.floor(t * 2.99) / 2) * S(a), cz - .088 + .176 * (q if q < 1 else 2 - q)))
    tube(P2, .0125, hosep, 5); limb([(D - .235, .575, .05), (D - .235, .40, .06), (D - .21, .12, .12), (D - .10, .016, .20), (D + .02, .016, .22), (D + .12, .06, .18), (D + .20, .16, .12)], .0125, .0125, hosep, 6, 24, 0)
    # 나무 이름표
    k = len(PARTS); D = 16.0; tube([(D, -.05, 0), (D, .40, 0)], .0065, galv, 6); box(D - .09, D + .09, .34, .46, .004, .010, grnp, .002, rot=(-.42, 0, 0)); box(D - .084, D + .084, .346, .454, .0095, .0105, feltg, skip='NTBEW', rot=(-.42, 0, 0), pivot=(D, .34, .004))
KIT = dict(BOOTH=(BOOTH, 1024), PHONE=(PHONE, 512), HANDSET=(HANDSET, 256), ARBOR=(ARBOR, 1024), GARDA=(GARDA, 1024), GARDB=(GARDB, 1024))
if __name__ == '__main__': run_kit(KIT, 'OUT')
