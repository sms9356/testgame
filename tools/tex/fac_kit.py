# 시설 5동(청운학사 · 학생회관 · 역사관 · 과학천문관 · 대강당) 가구 · 장비 → assets/models/fac/SM_FAC_*.glb
#   blender -b --factory-startup --python tools/tex/fac_kit.py -- <출력 폴더> [미리보기 앞이름 또는 -] [이름,이름] [fast]
#   좌표 · 재질 규칙은 room_kit.py 와 같다 (정면 +z · 원점 = 밑면 가운데 · 벽걸이는 벽 쪽 가운데 · 문짝은 경첩 밑 · 상표 · 글씨 없음)
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from room_kit3 import *
from room_kit3 import LIN, HP, painted, SK, GLASS, P, PARTS, MATS, S, C, varn
from mathutils import Matrix
pedestal = SK.pedestal; shelfload = SK.shelfload; GLASS.name = 'MI_FAC_GLASS'; PI2 = 2 * math.pi
frm = mat('frm', (.10, .115, .13), .42, .25, var=.05, wear=.55, wearcol=(.34, .30, .26), **painted)          # 짙은 회청 분체 도장 철관
gsl = mat('gsl', (.235, .32, .275), .48, .10, var=.05, wear=.6, wearcol=(.25, .20, .15), **painted)          # 쑥색 철제 관물함
gsi = mat('gsi', (.10, .13, .115), .6, .10, var=.06, wear=.3, **painted)
matt = mat('matt', (.52, .55, .50), .95, var=.05, scale=6, wear=0, img=LIN, size=.20, mean=.38, amt=.5, bump=.0004, ao=.8)
blkA = mat('blkA', (.085, .12, .23), .95, var=.07, scale=6, wear=0, img=LIN, size=.14, mean=.38, amt=.8, bump=.0008, ao=.85)
blkB = mat('blkB', (.36, .27, .17), .95, var=.07, scale=6, wear=0, img=LIN, size=.14, mean=.38, amt=.8, bump=.0008, ao=.85)
QSRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src', '')   # 이불 무늬: 직접 만든 생성 이미지
qmink = mat('qmink', None, .97, var=.04, scale=6, wear=0, img=QSRC + 'quilt_mink.webp', size=1.05, bump=.0006, ao=.85); qplaid = mat('qplaid', None, .95, var=.04, scale=6, wear=0, img=QSRC + 'quilt_plaid.webp', size=.62, bump=.0006, ao=.85); qdots = mat('qdots', None, .95, var=.04, scale=6, wear=0, img=QSRC + 'quilt_dots.webp', size=.70, bump=.0008, ao=.85)
ply = mat('ply', (.50, .33, .17), .36, var=.06, scale=3, wear=.4, wearcol=(.66, .50, .32), img='fac_oak_map.webp', size=.8, rot=(0, 0, HP), mean=.30, amt=.6, bump=.0002)
cwood = mat('cwood', (.135, .060, .030), .34, var=.07, scale=3, wear=.3, wearcol=(.34, .19, .10), img='fac_walnut_map.webp', size=1.1, rot=(0, 0, HP), mean=.09, amt=.6, bump=.0002, dirt=.3)   # 전시장 · 강연대 체리목
linen = mat('linen', (.50, .47, .40), .96, var=.04, scale=6, wear=0, img=LIN, size=.16, mean=.38, amt=.7, bump=.0005, ao=.8)
velr = mat('velr', (.235, .018, .028), .93, var=.09, scale=22, wear=.18, wearcol=(.38, .10, .10), img=LIN, size=.12, mean=.38, amt=.5, bump=.0004, ao=.85)
vinr = mat('vinr', (.26, .035, .035), .48, var=.07, scale=20, wear=.3)
chalk = mat('chalk', (.030, .105, .062), .82, var=.22, scale=4, wear=0); wbrd = mat('wbrd', (.80, .81, .80), .18, var=.02, wear=0)
porc = mat('porc', (.80, .81, .79), .12, var=.02, wear=0, ao=.7); lampw = mat('lampw', (.88, .86, .78), .35, var=.01, wear=0)
wool = mat('wool', (.028, .034, .052), .96, var=.07, scale=10, wear=.1, img=LIN, size=.12, mean=.38, amt=.7, bump=.0005, ao=.85)
rock = mat('rock', (.10, .085, .075), .82, .15, var=.35, scale=14, wear=.4, wearcol=(.30, .22, .16)); iron = mat('iron', (.17, .15, .135), .42, .7, var=.30, scale=22, wear=.4)
sepia = mat('sepia', (.36, .28, .19), .8, var=.30, scale=16, wear=0); optic = mat('optic', (.05, .07, .13), .05, .2, var=.03, wear=0); sea = mat('sea', (.035, .075, .20), .3, var=.18, scale=4, wear=.1)
starb = mat('starb', (.030, .034, .055), .38, .1, var=.08, wear=.35); scrn = mat('scrn', (.018, .045, .040), .10, var=.04, wear=0); leaf_ = mat('leaf_', (.72, .55, .33), .9, var=.08, wear=0)
def screw(x, y, z, r=.004): disc((x, y, z - .0005), r, .0018, chrome, seg=6)
def shift(n, x, y, z, rot=None):
    for o in PARTS[n:]:
        if rot: turn(o, rot, (0, 0, 0))
        o.data.transform(Matrix.Translation(P(x, y, z)))
def ring(c, r, t, m, n=20, axis='z', seg=5):
    f = dict(z=lambda a: (c[0] + r * C(a), c[1] + r * S(a), c[2]), y=lambda a: (c[0] + r * C(a), c[1], c[2] + r * S(a)), x=lambda a: (c[0], c[1] + r * C(a), c[2] + r * S(a)))[axis]; tube([f(PI2 * k / n) for k in range(n + 1)], t, m, seg)
def ball(c, r, m, n=16, k=8, sy=1., a0=0., a1=1.): lathe([(max(.0005, r * S(math.pi * (a0 + (a1 - a0) * i / k))), -r * sy * C(math.pi * (a0 + (a1 - a0) * i / k))) for i in range(k + 1)], c, m, n)
def rail(x0, x1, y, z, t, m): box(x0, x1, y - t, y + t, z - t, z + t, m, .002)
def glassbox(X, y0, y1, Z, t=.012, m=alu, top=True):   # 유리 진열 상자 (알루미늄 모서리 띠)
    for a in (-1, 1):
        for b in (-1, 1): box(*sorted((a * X, a * (X - t))), y0, y1, *sorted((b * Z, b * (Z - t))), m, .001)
        box(*sorted((a * X, a * (X - t))), y1 - t, y1, -Z, Z, m, .001); box(-X, X, y1 - t, y1, *sorted((a * Z, a * (Z - t))), m, .001)
        box(*sorted((a * (X - .004), a * (X - .007))), y0, y1 - t, -Z + t, Z - t, GLASS, skip='TBNS'); box(-X + t, X - t, y0, y1 - t, *sorted((a * (Z - .004), a * (Z - .007))), GLASS, skip='TBWE')
    if top: box(-X + t, X - t, y1 - .006, y1 - .003, -Z + t, Z - t, GLASS, skip='NSWE')

# ── 청운학사 ──
def BUNK(qs=(qplaid, qmink)):   # 철제 2층 침대 1.00 × 2.10 × 1.68 (베개 -z · 사다리 +x 쪽 발치)
    X, Z, H = .48, 1.02, 1.68
    for a in (-1, 1):
        for b in (-1, 1): box(a * X - .02, a * X + .02, .012, H, b * Z - .02, b * Z + .02, frm, .004, 2); box(a * X - .024, a * X + .024, 0, .02, b * Z - .024, b * Z + .024, rubber, .003); box(a * X - .021, a * X + .021, H, H + .008, b * Z - .021, b * Z + .021, black, .003)
    for y in (.34, 1.22):
        for a in (-1, 1): box(a * X - .014, a * X + .014, y - .055, y + .015, -Z, Z, frm, .003)
        for b in (-1, 1): box(-X, X, y - .055, y + .015, b * Z - .014, b * Z + .014, frm, .003); [tube([(x, y, b * Z), (x, y + .36, b * Z)], .008, frm, 6) for x in (-.24, 0, .24)]; tube([(-X, y + .36, b * Z), (X, y + .36, b * Z)], .013, frm, 6)
        [box(-X + .01, X - .01, y - .012, y + .003, z - .04, z + .04, ply, skip='T') for z in [-.90 + k * .20 for k in range(10)]]
        cushion(0, y + .004, 0, .90, 1.98, .13, matt, r=.035, crown=.012, K=28, ex=.16)
        n = y > 1; m = qs[n]; q = .06 if n else -.05
        def bl(u, v, s, y=y, q=q, n=n):   # 덮은 이불: 끝이 매트 옆으로 흘러내린다
            x = (u - .5) * 1.06; z = -.36 + q + v * 1.32; e = abs(x) - .43; d = max(0, e) * 1.7 + max(0, z - .93) * 1.2; w = .010 * S(9 * u + 5 * v + n) + .008 * S(17 * v + 3 * u); return (math.copysign(min(abs(x), .462), x) if x else 0, y + .176 + w * (1 - min(1, d * 6)) - d * .9 - .03 * max(0, 1 - v * 8) * (n * .5), min(z, .997))
        grid(bl, 22, 24, m, both=True, flip=True); box(-.40, .40, y + .160, y + .200, -.36 + q, -.20 + q, sheetw, .014, 3)
        cushion(-.02, y + .138, -.76, .56, .34, .085, sheetw, r=.04, crown=.030, K=20, rot=(0, .06 if n else -.10, 0))
    for y in (1.40, 1.56): tube([(X, y, -Z), (X, y, .46)], .011, frm, 6); tube([(-X, y, -Z), (-X, y, Z)], .011, frm, 6)   # 떨어짐 막이
    tube([(X, 1.24, .46), (X, 1.56, .46)], .011, frm, 6)
    for z in (.58, .90): tube([(X + .035, .012, z), (X + .035, 1.60, z), (X + .005, 1.64, z)], .012, frm, 6)
    [tube([(X + .035, .30 + k * .26, .58), (X + .035, .30 + k * .26, .90)], .011, chrome, 6) for k in range(5)]
def DDSK():   # 기숙사 책상 1.20 × .60 × .72 + 뒤 책꽂이 (1.14)
    X, Z = .60, .30
    for a in (-1, 1): box(*sorted((a * X, a * (X - .022))), 0, .70, -Z, Z - .02, ply, .003, 2); box(*sorted((a * (X - .004), a * (X - .022))), .722, 1.14, -Z, -Z + .22, ply, .003)
    box(-X, X, .698, .722, -Z, Z, birch, .004, 2); box(-X + .022, X - .022, .30, .698, -Z + .02, -Z + .036, ply); box(-X + .02, X - .02, .722, 1.14, -Z, -Z + .010, ply)
    box(-X + .004, X - .004, 1.12, 1.14, -Z, -Z + .22, birch, .003); box(-X + .02, X - .02, .92, .936, -Z + .01, -Z + .21, birch, .002); box(-.02, 0, .722, .92, -Z + .01, -Z + .21, ply)
    pedestal(X - .42, X - .024, .69, -Z + .05, Z - .03, birch, 3, .03); bookrow(-X + .03, -.04, .722, .19, -Z + .02, -Z + .19, 21); bookrow(.03, .44, .936, .17, -Z + .02, -Z + .18, 8); bookrow(-X + .04, -.22, .936, .16, -Z + .02, -Z + .17, 31, [paper, navy, kraft, moss])
    n = len(PARTS); disc((0, 0, 0), .065, .018, black, 'y', 16); tube([(0, .01, 0), (-.01, .17, -.03), (0, .27, .06)], .007, chrome, 6); lathe([(.018, .05), (.030, .04), (.062, .0)], (0, .245, .085), gsteel, 14); ball((0, .262, .085), .020, lampw, 8, 5); shift(n, .42, .722, -.02, (0, -.4, 0))   # 스탠드
    box(-.20, .06, .7225, .738, -.05, .15, navy, .002, rot=(0, .12, 0)); box(-.196, .056, .738, .744, -.046, .146, paper, rot=(0, .12, 0), pivot=(-.07, .7225, .05)); tube([(.10, .727, .02), (.13, .727, .15)], .004, yel, 5); disc((.25, .722, .08), .034, .085, skin, 'y', 12)
    n = len(PARTS); box(-.14, .14, 0, .19, 0, .003, paper); [box(-.12 + k * .062, -.07 + k * .062, .02, .13, .003, .0036, (leaf_, paper, pink, paper)[k], skip='N') for k in range(4)]; shift(n, -.30, .945, -Z + .014)
def dlk(open_):   # 관물함 한 칸 .40 × .50 × 1.80
    X, Z, H = .20, .25, 1.80; box(-X + .01, X - .01, 0, .06, -Z + .02, Z - .05, black)
    if open_:
        for a in (-1, 1): box(*sorted((a * X, a * (X - .012))), .06, H, -Z, Z - .02, gsl, .002)
        box(-X, X, H - .015, H, -Z, Z - .02, gsl, .002); box(-X, X, .06, .075, -Z, Z - .02, gsl); box(-X + .012, X - .012, .075, H - .015, -Z, -Z + .008, gsi, skip='N'); box(-X + .012, X - .012, 1.45, 1.462, -Z, Z - .04, gsi, .001); box(-X + .012, X - .012, .42, .432, -Z, Z - .04, gsi, .001)
        tube([(-X + .012, 1.40, -.02), (X - .012, 1.40, -.02)], .009, chrome, 8)
        for k, (x, m) in enumerate(((-.10, wool), (-.03, sheetw), (.05, navy), (.12, wool))): tube([(x, 1.42, -.02), (x, 1.36, -.02)], .0025, chrome, 4); prism([(-.20, .72 + k * .03), (.16, .72 + k * .03), (.155, 1.27), (.06, 1.37), (-.08, 1.37), (-.195, 1.27)], x - .022, x + .022, m)
        cushion(-.02, 1.463, -.03, .32, .30, .14, blkB, r=.05, crown=.02, K=16); box(-.17, .02, .433, .50, -.20, .10, kraft, .003); bookrow(.03, .18, .433, .24, -.22, .02, 5)
        for x in (-.09, .06): cushion(x, .076, .02, .09, .27, .07, (black, white)[x > 0], r=.03, crown=.015, K=12)
    else:
        box(-X, X, .06, H, -Z, Z - .018, gsl, .003); dlkd(-X, .06)
def dlkd(x0, y0):
    z = .25; box(x0 + .003, x0 + .397, y0 + .006, y0 + 1.734, z - .017, z, gsl, .003, 2)
    for k in range(5): box(x0 + .11, x0 + .29, y0 + 1.52 + k * .024, y0 + 1.526 + k * .024, z - .0005, z + .0015, black, skip='N'); box(x0 + .11, x0 + .29, y0 + .10 + k * .024, y0 + .106 + k * .024, z - .0005, z + .0015, black, skip='N')
    box(x0 + .335, x0 + .362, y0 + .82, y0 + .96, z - .001, z + .006, chrome, .002); tube([(x0 + .348, y0 + .845, z + .004), (x0 + .348, y0 + .845, z + .024), (x0 + .348, y0 + .92, z + .024)], .005, chrome, 6); tag(x0 + .20, y0 + 1.40, z, .09, .035)
def DLK(): dlk(False)
def DLKO(): dlk(True)
def DLKD():   # 관물함 문 (원점 = 왼쪽 경첩 · 문 뒷면 · 바닥): 안쪽 거울 · 시간표 · 사진
    n = len(PARTS); dlkd(0, .06); shift(n, 0, 0, -.233); box(.12, .28, 1.20, 1.46, -.003, -.0005, chrome, skip='S'); box(.10, .30, .80, 1.08, -.002, -.0005, paper, skip='S'); [box(.09 + k * .09, .165 + k * .09, .60, .70, -.002, -.0005, (sepia, leaf_, pink)[k], skip='S') for k in range(3)]
def SHOE():   # 신발장 2.40 × .35 × 1.20 : 24칸 + 실내화 · 운동화
    X, Z, H = 1.20, .175, 1.20; box(-X, X, H - .024, H, -Z, Z, birch, .003, 2); box(-X, X, 0, .06, -Z + .01, Z - .03, black); box(-X + .02, X - .02, .06, H - .02, -Z, -Z + .008, ply)
    for a in (-1, 1): box(*sorted((a * X, a * (X - .02))), 0, H - .024, -Z, Z, birch, .002)
    R = random.Random(4)
    for j in range(4):
        y = .06 + j * .279; box(-X + .02, X - .02, y, y + .016, -Z + .008, Z - .004, birch, .001)
        for i in range(6):
            x = -X + .02 + i * (2 * X - .04) / 6; w = (2 * X - .04) / 6
            if i: box(x - .007, x + .007, y + .016, y + .279, -Z + .008, Z - .006, birch)
            if R.random() < .16: continue
            m, so = R.choice(((sheetw, white), (sheetw, white), (black, white), (navy, white), (leath, black), (vinr, white)))
            for q in (-1, 1): cx = x + w / 2 + q * .062 + R.uniform(-.008, .008); r = R.uniform(-.10, .10); cushion(cx, y + .017, .01, .092, .275, .022, so, r=.02, crown=.0, K=12, rot=(0, r, 0)); cushion(cx, y + .037, -.045, .084, .150, .060, m, r=.025, crown=.004, K=12, rot=(0, r, 0), pivot=(cx, 0, .01)); cushion(cx, y + .037, .065, .084, .130, .030, m, r=.022, crown=.012, K=12, rot=(0, r, 0), pivot=(cx, 0, .01)); disc((cx, y + .088, -.055), .028, .011, black, 'y', 8)
def DRYK():   # 접이식 빨래 건조대 .60 × 1.30 × 1.00 (긴 쪽 = z) + 빨래
    for z in (-.60, .60): tube([(-.28, .015, z), (.24, .96, z)], .010, alu, 6); tube([(.28, .015, z), (-.24, .96, z)], .010, alu, 6); [disc((a * .28, 0, z), .015, .02, rubber, 'y', 8) for a in (-1, 1)]
    for x, y in ((-.24, .96), (-.08, .94), (.08, .94), (.24, .96), (-.19, .32), (.19, .32)): tube([(x, y, -.62), (x, y, .62)], .006, alu, 6)
    def cloth_(x, z0, z1, y, d1, d2, m, sd):
        def f(u, v, s): t = v * 2 - 1; l = d1 if t < 0 else d2; return (x + (.012 + .03 * abs(t)) * (1 if t > 0 else -1) * min(1, abs(t) * 6) + .010 * S(u * 11 + sd) * abs(t), y + .008 - abs(t) * l - .012 * S(u * 7 + sd) * abs(t), z0 + (z1 - z0) * u + .008 * S(v * 9 + sd))
        grid(f, 10, 12, m, both=True)
    cloth_(-.24, -.55, -.12, .96, .42, .36, sheetw, 1); cloth_(-.08, -.05, .50, .94, .50, .46, blkA, 3); cloth_(.08, -.58, -.20, .94, .38, .44, sheetw, 5); cloth_(.24, .02, .32, .96, .34, .30, vinr, 2); cloth_(.24, -.50, -.10, .96, .46, .40, matt, 7)
    for k in range(4): z = .36 + k * .06; n = len(PARTS); cushion(0, -.17, 0, .012, .075, .17, (sheetw, navy)[k > 1], r=.004, crown=0, K=8); shift(n, .24, .955, z); box(.234, .246, .935, .985, z - .006, z + .006, (pink, blue, yel, green)[k])
def VNTY():   # 공용 세면대 1.60 × .55 × .82 : 인조석 상판 · 도기 볼 2 · 냉온수 수전 · 비누
    X, Z, H = .80, .275, .82; [box(*sorted((a * X, a * (X - .03))), 0, H - .06, -Z, Z - .06, white, .003) for a in (-1, 1)]; box(-X + .03, X - .03, .42, H - .06, -Z + .03, -Z + .05, white, .002)
    for c0, c1, zz in ((-X - .005, -.64, Z), (-.16, .16, .17), (.64, X + .005, Z)): box(c0, c1, H - .035, H, -zz, zz, putty, .002, 2)
    box(-.64, .64, H - .035, H, -Z, -.17, putty, .002); box(-.64, .64, H - .035, H, .17, Z, putty, .002); box(-X - .005, X + .005, H - .12, H - .03, Z - .02, Z, putty, .006, 2); box(-X, X, H, H + .09, -Z, -Z + .02, putty, .004)
    for q in (-1, 1):
        cx = q * .40; grid(lambda u, v, s, cx=cx: (lambda r, d: (cx + .245 * r * math.copysign(abs(C(u * PI2)) ** .7, C(u * PI2)), H + .002 - d, .172 * r * math.copysign(abs(S(u * PI2)) ** .7, S(u * PI2))))(1.02 - v * .9, .13 * (1 - (1 - v) ** 2.2)), 22, 7, porc, both=True); disc((cx, H - .131, 0), .024, .006, chrome, 'y', 10)
        def rim(u, v, s, cx=cx):   # 볼 테두리와 네모 개구부 사이를 메우는 상판
            x, z = .249 * math.copysign(abs(C(u * PI2)) ** .7, C(u * PI2)), .175 * math.copysign(abs(S(u * PI2)) ** .7, S(u * PI2)); k = 1 / max(abs(x) / .243, abs(z) / .173); k = max(k, 1); return (cx + x * (1 + (k - 1) * v), H - .0008, z * (1 + (k - 1) * v))
        grid(rim, 44, 1, putty, both=True)
        disc((cx, H, -.215), .024, .05, chrome, 'y', 12); tube([(cx, H + .04, -.215), (cx, H + .12, -.20), (cx, H + .125, -.09), (cx, H + .10, -.08)], .011, chrome, 8); [(disc((cx + a * .075, H, -.215), .015, .045, chrome, 'y', 10), box(cx + a * .075 - .025, cx + a * .075 + .025, H + .045, H + .056, -.222, -.208, (blue, red)[a < 0], .003)) for a in (-1, 1)]
        tube([(cx, H - .13, 0), (cx, H - .32, 0), (cx, H - .34, -.10), (cx, H - .34, -.22)], .018, chrome, 8)
    cushion(0, H, .02, .13, .09, .014, white, r=.006, crown=0, K=12); cushion(0, H + .014, .02, .075, .05, .022, blue, r=.01, crown=.006, K=12)
def KUPC():   # 주방 상부장 1.20 × .35 × .70 (원점 = 벽 · 밑면 가운데)
    X = .60; box(-X, X, 0, .70, 0, .332, white, .003); [(box(*sorted((a * .002, a * (X - .003))), .004, .696, .333, .350, white, .003, 2), box(a * .05 - .006, a * .05 + .006, .04, .16, .349, .362, chrome, .003)) for a in (-1, 1)]; box(-X + .02, X - .02, -.012, 0, .27, .33, white)
def TOLT():   # 양변기 .37 × .68 × .78 (원점 = 벽 쪽 밑면 가운데)
    def shell(prof): grid(lambda u, v, s: (lambda q: (q[0] * math.copysign(abs(S(u * PI2)) ** .85, S(u * PI2)), q[2], q[3] + q[1] * C(u * PI2)))(prof[round(v * (len(prof) - 1))]), 24, len(prof) - 1, porc)
    shell([(.115, .20, 0, .30), (.105, .19, .06, .30), (.105, .19, .16, .31), (.150, .225, .28, .37), (.180, .245, .37, .40), (.183, .248, .395, .40), (.165, .23, .402, .40), (.135, .19, .396, .41), (.10, .14, .30, .42), (.05, .07, .24, .43), (.001, .001, .235, .43)])
    box(-.10, .10, .10, .40, .05, .22, porc, .02, 3); ring((0, .412, .41), .165, .014, white, 24, 'y', 6); cushion(0, .420, .405, .37, .46, .022, white, r=.012, crown=.006, K=24, ex=.75)
    box(-.19, .19, .40, .745, .015, .195, porc, .02, 3); box(-.20, .20, .745, .775, .008, .205, porc, .010, 3); tube([(-.15, .69, .195), (-.15, .69, .212), (-.09, .682, .216)], .008, chrome, 6)
    tube([(-.17, .15, .012), (-.17, .15, .05), (-.16, .40, .08)], .006, chrome, 6); disc((-.17, .15, 0), .018, .03, chrome, 'z', 8)
def STLF(): stal(False)
def STLD():   # 칸막이 문 (원점 = 왼쪽 경첩 · 바닥)
    n = len(PARTS); stal(True); shift(n, .371, 0, 0)
def STAL():   # 화장실 칸막이 앞판 .95 : 문 .62 (닫힘) · 옆 기둥판 · 다리 · 손잡이 (원점 = 칸 가운데 밑면)
    X = .475; box(-X, -X + .10, .10, 1.95, -.012, .012, ivory, .003); box(X - .22, X, .10, 1.95, -.012, .012, ivory, .003); box(-X, X, 1.95, 1.99, -.02, .02, alu, .003); [disc((x, 0, 0), .014, .11, chrome, 'y', 8) for x in (-X + .05, X - .11)]
    box(-X + .106, X - .226, .13, 1.90, -.010, .012, pod if False else lam, .003); disc((X - .29, 1.02, .010), .020, .012, chrome, seg=12); box(X - .30, X - .28, .965, 1.06, .020, .026, chrome, .003); box(X - .315, X - .265, 1.10, 1.125, .010, .018, chrome, .002); [box(-X + .096, -X + .116, y, y + .07, -.004, .018, chrome, .002) for y in (.30, 1.65)]

# ── 학생회관 ──
def legsT(X, Z, H, m, t=.018):
    for a in (-1, 1):
        for b in (-1, 1): box(a * X - t, a * X + t, .012, H, b * Z - t, b * Z + t, m, .003); box(a * X - t - .002, a * X + t + .002, 0, .016, b * Z - t - .002, b * Z + t + .002, rubber, .002)
def CTAB():   # 식당 탁자 1.80 × .75 × .74 : 멜라민 상판(검은 테) · 각파이프 틀
    box(-.90, .90, .712, .740, -.375, .375, lam, .004, 2); box(-.901, .901, .717, .735, -.376, .376, black, .003, 2, skip='TB'); legsT(.83, .315, .712, frm); [box(-.83, .83, .665, .70, b * .315 - .012, b * .315 + .012, frm) for b in (-1, 1)]; [box(a * .83 - .012, a * .83 + .012, .665, .70, -.315, .315, frm) for a in (-1, 1)]; box(-.83, .83, .16, .19, -.012, .012, frm); [box(a * .83 - .012, a * .83 + .012, .16, .19, -.315, .315, frm) for a in (-1, 1)]
def STAB():   # 스테인리스 작업대 1.60 × .70 × .85
    box(-.80, .80, .80, .85, -.35, .35, steel, .005, 2); box(-.80, .80, .85, .93, -.35, -.335, steel, .003); box(-.74, .74, .24, .262, -.29, .29, steel, .003)
    for a in (-1, 1):
        for b in (-1, 1): tube([(a * .75, .03, b * .30), (a * .75, .80, b * .30)], .019, steel, 8); disc((a * .75, 0, b * .30), .024, .035, rubber, 'y', 8)
def MTBL():   # 회의 탁자 2.40 × 1.20 × .74 : 호두 무늬목 · 검은 띠 · T 다리
    box(-1.2, 1.2, .706, .74, -.60, .60, walnut, .006, 3); box(-1.201, 1.201, .712, .728, -.601, .601, black, .003, 2, skip='TB'); box(-.90, .90, .40, .70, -.012, .012, walnut, .002)
    for a in (-1, 1): box(a * .92 - .03, a * .92 + .03, .04, .706, -.10, .10, frm, .006, 2); box(a * .92 - .035, a * .92 + .035, .012, .045, -.46, .46, frm, .008, 2); box(a * .92 - .03, a * .92 + .03, .675, .706, -.48, .48, frm, .003); [disc((a * .92, 0, b * .43), .018, .014, rubber, 'y', 8) for b in (-1, 1)]
    disc((0, .739, 0), .032, .003, black, 'y', 14)
def CFTB():   # 휴게실 낮은 탁자 1.20 × .60 × .45 + 잡지 · 리모컨
    box(-.60, .60, .418, .45, -.30, .30, walnut, .008, 3); box(-.54, .54, .16, .178, -.25, .25, walnut, .003); [tube([(a * .53, .42, b * .24), (a * .56, .005, b * .265)], .019, cwood, 8) for a in (-1, 1) for b in (-1, 1)]
    for k, (x, z, r, m) in enumerate(((-.22, .02, .2, wine), (-.20, .03, .05, sepia), (-.21, .01, -.15, sea))): box(x - .105, x + .105, .45 + k * .007, .456 + k * .007, z - .14, z + .14, m, .001, rot=(0, r, 0))
    box(.20, .245, .45, .468, -.10, .07, black, .004, rot=(0, .5, 0)); disc((.38, .45, .10), .036, .085, skin, 'y', 12); bookrow(-.40, -.12, .178, .012, -.2, .2, 2)
def WCHR(st=ply):   # 쌓는 의자 .45 × .52 × .80 : 크롬 관 · 합판 (앉은 사람은 +z)
    for a in (-1, 1): x = a * .20; tube([(x, .012, .215), (x, .435, .205), (x, .445, .185), (x, .435, -.17), (x + a * .003, .56, -.20), (x, .79, -.245)], .0105, chrome, 7); tube([(x, .43, -.13), (x, .012, -.225)], .0105, chrome, 7); [disc((x, 0, z), .0135, .02, rubber, 'y', 8) for z in (.215, -.225)]; tube([(x, .20, .211), (x, .20, -.182)], .007, chrome, 6)
    tube([(-.20, .20, .02), (.20, .20, .02)], .007, chrome, 6)
    grid(lambda u, v, s: ((u - .5) * .42 * (1 - .10 * (1 - v)), .462 + .016 * (2 * u - 1) ** 2 - .020 * max(0, v - .80) * 5 * (v - .8) * 5 + (.004 if s > 0 else -.008), -.18 + v * .415), 8, 10, st, both=True, flip=True); [box(-.205, .205, .448, .458, z - .012, z + .012, frm) for z in (-.12, .14)]
    grid(lambda u, v, s: ((u - .5) * .42, .555 + v * .235, -.205 - v * .046 - .022 * (1 - (2 * u - 1) ** 2) + (.005 if s > 0 else -.005)), 10, 5, st, both=True)
def PCHR():   # 천을 씌운 쌓는 의자
    WCHR(ply); n = len(PARTS); cushion(0, .462, .035, .40, .40, .035, cloth, r=.018, crown=.010); grid(lambda u, v, s: ((u - .5) * .36, .575 + v * .195, -.196 - v * .042 - .020 * (1 - (2 * u - 1) ** 2) + .012 * min(1, 8 * min(u, 1 - u, v, 1 - v))), 10, 6, cloth)
def FCHR():   # 접이식 철제 의자 .45 × .50 × .80 : 앉은 사람은 +z
    for a in (-1, 1): x = a * .205; tube([(x, .012, .22), (x, .44, .03), (x, .78, -.20)], .0105, chrome, 7); tube([(x * .88, .012, -.225), (x * .88, .435, .08)], .0105, chrome, 7); [disc((x * k, 0, z), .014, .022, rubber, 'y', 8) for k, z in ((1, .22), (.88, -.225))]
    tube([(-.205, .78, -.20), (0, .80, -.215), (.205, .78, -.20)], .0105, chrome, 7); tube([(-.18, .10, -.165), (.18, .10, -.165)], .007, chrome, 6); tube([(-.205, .12, .172), (.205, .12, .172)], .007, chrome, 6)
    cushion(0, .425, .035, .39, .38, .032, vinr, r=.014, crown=.012); n = len(PARTS); box(-.195, .195, 0, .16, -.004, .008, vinr, .006, 2); shift(n, 0, .61, -.086, (-.59, 0, 0))
def TRET():   # 퇴식대 1.80 × .60 × .90 : 스테인리스 상판 · 쌓은 식판 · 수저통 · 선반 · 잔반통 구멍
    X, Z, H = .90, .30, .90; box(-X, X, H - .045, H, -Z, Z, steel, .005, 2); box(-X, X, H, H + .10, -Z, -Z + .015, steel, .003); box(-X + .06, X - .06, .22, .242, -Z + .05, Z - .05, steel, .003)
    for a in (-1, 1):
        for b in (-1, 1): tube([(a * (X - .05), .03, b * (Z - .05)), (a * (X - .05), H - .04, b * (Z - .05))], .019, steel, 8); disc((a * (X - .05), 0, b * (Z - .05)), .024, .035, rubber, 'y', 8)
    for k, n_ in enumerate((14, 9, 11)):
        x = -.62 + k * .46
        for j in range(n_): y = H + j * .0125; r = .02 * S(j * 2.3 + k); box(x - .195, x + .195, y, y + .009, -.135, .145, steel, .003, rot=(0, r, 0))
        y = H + n_ * .0125 - .003; [cushion(x + a, y - .0015, b, w, d, .002, silver, r=.001, crown=-.0005, K=14, bottom=False) for a, b, w, d in ((-.10, .06, .15, .13), (.08, .06, .19, .13), (-.12, -.075, .11, .10), (0, -.075, .10, .10), (.12, -.075, .11, .10))]
    for q in (0, 1):
        c = (.70, H, -.12 + q * .19); disc(c, .062, .16, steel, 'y', 16); disc((c[0], H + .158, c[2]), .056, .004, black, 'y', 14)
        for j in range(9): a = j * 2.4; r = .012 + .004 * j; x, z = c[0] + r * C(a), c[2] + r * S(a); tube([(x, H + .12, z), (x + r * .5 * C(a), H + .245 + .012 * (j % 3), z + r * .5 * S(a))], .0032, chrome, 4); q or ball((x + r * .5 * C(a), H + .262 + .012 * (j % 3), z + r * .5 * S(a)), .014, chrome, 6, 4, 1.4)
    for x in (-.50, .10): box(x - .24, x + .24, .243, .40, -.20, .20, (blue, putty)[x > 0], .010, 2); box(x - .22, x + .22, .398, .402, -.18, .18, black, skip='NSWE')
def BPAN(w, h, m, tray=True):   # 칠판 · 백판 (원점 = 벽 · 가운데)
    box(-w / 2 + .02, w / 2 - .02, -h / 2 + .02, h / 2 - .02, .004, .014, m); frame(w, h, .026, .030, alu, 0); [box(a * (w / 2 - .02) - .022, a * (w / 2 - .02) + .022, b * (h / 2 - .02) - .022, b * (h / 2 - .02) + .022, .0, .030, black, .004) for a in (-1, 1) for b in (-1, 1)]
    box(-w * .42, w * .42, -h / 2 - .012, -h / 2 + .004, .010, .085, alu, .003); box(-w * .42, w * .42, -h / 2 + .002, -h / 2 + .012, .078, .085, alu, .001)
def CHBD():
    BPAN(2.0, 1.0, chalk); y = -.494; [tube([(-.6 + k * .09, y + .005, .045), (-.55 + k * .09, y + .005, .05 + .008 * (k % 2))], .0045, (white, white, yel, pink, white)[k], 6) for k in range(5)]; box(.45, .58, y, y + .038, .022, .070, navy, .004, 2); box(.45, .58, y, y + .010, .022, .070, felt)
def WBRD():
    BPAN(2.4, 1.2, wbrd); y = -.594; [(tube([(-.7 + k * .16, y + .008, .045), (-.60 + k * .16, y + .008, .046)], .0085, white, 8), tube([(-.60 + k * .16, y + .008, .046), (-.565 + k * .16, y + .008, .0463)], .009, (black, blue, red)[k], 8)) for k in range(3)]; box(.55, .68, y, y + .034, .022, .070, blue, .004, 2)

# ── 역사관 ──
def vit_base(X=.70, Z=.375, H=.95, y0=.62):   # 탁상 진열장: 체리목 몸통 · 다리 · 아마포 바닥 · 유리 상자
    box(-X, X, .22, y0, -Z, Z, cwood, .005, 2); box(-X - .012, X + .012, y0 - .03, y0 + .006, -Z - .012, Z + .012, cwood, .008, 3); box(-X + .022, X - .022, y0 + .004, y0 + .010, -Z + .022, Z - .022, linen)
    for a in (-1, 1):
        for b in (-1, 1): prism([(b * (Z - .05) - .03, .23), (b * (Z - .05) + .03, .23), (b * (Z - .05) + .020, 0), (b * (Z - .05) - .020, 0)], a * (X - .05) - .028, a * (X - .05) + .028, cwood)
    for b in (-1, 1): panel_frame(-X + .06, X - .06, .28, y0 - .06, b * Z, b)
    disc((X - .12, y0 - .045, Z), .007, .004, brass); glassbox(X, y0 + .006, H, Z); return y0 + .010
def panel_frame(x0, x1, y0, y1, z, b):
    for q in ((x0, x1, y0, y0 + .02), (x0, x1, y1 - .02, y1), (x0, x0 + .02, y0 + .02, y1 - .02), (x1 - .02, x1, y0 + .02, y1 - .02)): box(*q, *sorted((z, z + b * .010)), cwood, .003)
def card(x, y, z, w=.09, d=.05): prism([(z, y), (z + d, y), (z, y + d * .7)], x - w / 2, x + w / 2, white);
def VITA():   # 졸업 앨범 · 교복 단추 · 학생증 · 황동 손종
    y = vit_base()
    for x, m, r in ((-.44, navy, .12), (-.20, wine, -.06)): box(x - .11, x + .11, y, y + .028, -.18, .12, m, .003, rot=(0, r, 0)); box(x - .07, x + .07, y + .028, y + .0292, -.10, -.02, gold, rot=(0, r, 0), pivot=(x, 0, -.03))
    n = len(PARTS); [box(*sorted((a * .002, a * .20)), 0, .014, -.14, .14, paper, .003, rot=(0, 0, a * -.05), pivot=(0, 0, 0)) for a in (-1, 1)]; [box(-.17 + (k % 3) * .055 + (.19 if k > 5 else 0), -.13 + (k % 3) * .055 + (.19 if k > 5 else 0), .018, .0195, -.10 + (k // 3 % 2) * .10, -.04 + (k // 3 % 2) * .10, sepia) for k in range(12)]; shift(n, .16, y + .006, -.03, (.12, -.05, 0))   # 펼친 앨범
    lathe([(.004, .165), (.012, .16), (.010, .10), (.016, .092), (.028, .085), (.034, .05), (.046, .012), (.050, 0), (.044, .002)], (.52, y, -.12), brass, 18); lathe([(.001, .19), (.014, .18), (.013, .12), (.010, .10)], (.52, y, -.12), cwood, 12)
    [disc((.44 + (k % 3) * .05, y + .001, .10 + (k // 3) * .05), .012, .006, gold, 'y', 12) for k in range(6)]; box(-.52, -.43, y, y + .003, .20, .26, paper); box(-.51, -.485, y + .003, y + .004, .21, .245, sepia); [card(x, y, .255) for x in (-.30, .16, .50)]
def VITB():   # 옛 교복 · 교모 · 배지 · 책보
    y = vit_base(); cushion(-.30, y, -.02, .46, .40, .045, wool, r=.018, crown=.008, K=24, ex=.18); cushion(-.30, y + .045, -.06, .42, .30, .030, wool, r=.014, crown=.006, K=24, ex=.18); box(-.38, -.22, y + .078, y + .100, -.20, -.145, sheetw, .008, 3); [disc((-.30, y + .084, -.12 + k * .055), .010, .006, gold, 'y', 10) for k in range(4)]
    lathe([(.001, .075), (.09, .072), (.118, .060), (.110, .045), (.088, .040), (.088, .002)], (.14, y, -.06), wool, 22); grid(lambda u, v, s: (.14 + (.09 + .055 * v) * S((u - .5) * 2.2), y + .014 - v * .010 + s * .002, -.06 + (.086 + .060 * v) * C((u - .5) * 2.2)), 10, 3, lacq, both=True, flip=True); disc((.14, y + .032, .030), .014, .006, gold, seg=12)
    n = len(PARTS); cushion(0, 0, 0, .26, .17, .09, blkA, r=.03, crown=.02, K=18, ex=.3); [ball((q * .05, .125, 0), .028, blkA, 8, 5, .7) for q in (-1, 1)]; shift(n, .48, y, -.10, (0, .3, 0)); [box(.36 + k * .07, .40 + k * .07, y, y + .006, .12, .17, (red, gold, navy)[k], .002) for k in range(3)]; [card(x, y, .255) for x in (-.30, .14, .48)]
def VITC():   # 방송부 기록: 릴 녹음기 · 릴 테이프 · 탁상 마이크 · 헤드폰 · 큐시트
    y = vit_base(); box(-.56, -.20, y, y + .13, -.20, .10, putty, .008, 2); box(-.545, -.215, y + .128, y + .134, -.185, .02, silver, .002)
    for x in (-.465, -.295): [disc((x, y + .134 + q, -.085), .075, .002, m, 'y', 24) for q, m in ((0, steel), (.012, steel))]; disc((x, y + .136, -.085), .060, .010, amber, 'y', 24); disc((x, y + .146, -.085), .016, .010, black, 'y', 10)
    [disc((-.50 + k * .05, y + .09, .10), .013, .014, black, seg=12) for k in range(4)]; box(-.31, -.23, y + .065, y + .11, .099, .104, lampw, .002)
    for k in range(3): disc((.02 + k * .012, y + k * .014, -.12 + k * .01), .088, .012, (sepia, kraft, sepia)[k], 'y', 26); disc((.044, y + .040, -.10), .020, .004, steel, 'y', 12)
    lathe([(.055, 0), (.055, .012), (.018, .022), (.008, .03), (.008, .12)], (.30, y, -.10), chrome, 16); n = len(PARTS); box(-.032, .032, -.045, .045, -.022, .022, silver, .014, 3); [box(-.034, .034, -.035 + k * .014, -.030 + k * .014, -.024, .024, black, .001) for k in range(6)]; shift(n, .30, y + .175, -.10, (-.25, 0, 0))
    ring((.52, y + .02, -.08), .075, .007, black, 20, 'y'); [disc((.52 + a * .075, y + .001, -.02), .034, .03, black, 'y', 14) for a in (-1, 1)]; [sheet(.02 + k * .17, .14, .15, .20, y + .001 + k * .0004, (leaf_, paper, leaf_)[k], .08 - k * .1) for k in range(3)]; [card(x, y, .265) for x in (-.38, .06, .48)]
def VITD():   # 우승컵 · 메달 · 상장 · 트로피
    y = vit_base()
    for x, k in ((-.48, 1.0), (.42, .82)): lathe([(.050, 0), (.050, .03), (.030, .036), (.012, .05), (.012, .09), (.020, .10), (.050, .13), (.062, .19), (.066, .235), (.058, .235), (.050, .19)], (x, y, -.12), gold if k == 1 else silver, 20); [tube([(x + a * .06, y + .21, -.12), (x + a * .105, y + .20, -.12), (x + a * .10, y + .155, -.12), (x + a * .050, y + .135, -.12)], .005, gold if k == 1 else silver, 6) for a in (-1, 1)]; box(x - .06, x + .06, y - .001, y + .025, -.18, -.06, cwood, .003)
    n = len(PARTS); box(-.16, .16, 0, .23, 0, .014, cwood, .003); box(-.14, .14, .02, .21, .013, .016, paper); box(-.06, .06, .165, .18, .0155, .017, gold); [box(-.10, .10, .05 + k * .022, .053 + k * .022, .0155, .0166, black) for k in range(4)]; shift(n, -.05, y, -.10, (-.30, 0, 0))
    for k in range(4): x = -.34 + k * .13; disc((x, y + .001, .16), .028, .005, (gold, silver, copper, gold)[k], 'y', 18); [box(x - .012, x + .012, y + .001, y + .003, .05, .14, (blue, red, blue, wine)[k], rot=(0, a * .10, 0)) for a in (-1, 1)]
    box(.26, .40, y, y + .10, .06, .16, cwood, .004); box(.275, .385, y + .02, y + .08, .159, .163, brass, .001); [card(x, y, .265) for x in (-.44, 0, .50)]
def VITE():   # 등사기 · 롤러 · 탁본 · 줄판 (지역 기증품)
    y = vit_base(); box(-.56, -.10, y, y + .05, -.20, .14, varn, .004); box(-.53, -.13, y + .048, y + .054, -.17, .11, felt)
    n = len(PARTS); frame(.40, .30, .018, .025, varn); box(-.18, .18, -.13, .13, .004, .006, leaf_); shift(n, -.33, y + .16, -.14, (-.95, 0, 0)); tube([(-.47, y + .085, .07), (-.19, y + .085, .07)], .026, rubber, 12); tube([(-.48, y + .085, .07), (-.48, y + .085, .13), (-.18, y + .085, .13), (-.18, y + .085, .07)], .005, chrome, 6); tube([(-.33, y + .085, .13), (-.33, y + .09, .24)], .012, cwood, 8)
    n = len(PARTS); box(-.17, .17, -.24, .24, 0, .003, paper); [box(-.10, .10, -.20 + k * .10, -.12 + k * .10, .003, .0036, black) for k in range(4)]; [box(-.07 + (k % 3) * .05, -.05 + (k % 3) * .05, -.19 + (k // 3) * .10, -.13 + (k // 3) * .10, .0035, .0042, paper) for k in range(12)]; shift(n, .18, y + .002, -.04, (-HP, 0, .05))   # 옛 교문 현판 탁본
    box(.42, .60, y, y + .018, -.20, .06, varn, .003); box(.435, .585, y + .018, y + .021, -.185, .045, iron); tube([(.45, y + .008, .12), (.57, y + .010, .14)], .004, cwood, 6); disc((.52, y, .19), .03, .05, black, 'y', 14); [card(x, y, .265) for x in (-.33, .18)]
def vtal(fill):   # 높은 진열장 1.20 × .60 × 2.10 : 나무 받침 · 유리 선반 2
    X, Z, H = .60, .30, 2.10; box(-X, X, 0, .42, -Z, Z, cwood, .005, 2); box(-X - .01, X + .01, .40, .43, -Z - .01, Z + .01, cwood, .006, 2); box(-X, X, H - .09, H, -Z, Z, cwood, .005, 2); panel_frame(-X + .06, X - .06, .07, .36, Z, 1); box(-X + .02, X - .02, .43, .436, -Z + .02, Z - .02, linen)
    box(-X + .012, X - .012, .43, H - .09, -Z + .004, -Z + .012, linen, skip='N')
    for a in (-1, 1): [box(*sorted((a * X, a * (X - .016))), .43, H - .09, *sorted((b * Z, b * (Z - .016))), alu, .002) for b in (-1, 1)]; box(*sorted((a * (X - .005), a * (X - .009))), .43, H - .09, -Z + .016, Z - .016, GLASS, skip='TBNS')
    box(-X + .016, X - .016, .43, H - .09, Z - .009, Z - .005, GLASS, skip='TBWE'); disc((.02, 1.2, Z - .005), .012, .010, chrome, seg=10); box(-.003, .003, .43, H - .09, Z - .010, Z - .003, alu)
    for y in (.97, 1.48): box(-X + .014, X - .014, y, y + .008, -Z + .014, Z - .03, GLASS); [box(a * (X - .02) - .006, a * (X - .02) + .006, y - .012, y, b - .012, b + .012, chrome) for a in (-1, 1) for b in (-.2, .2)]; box(-X + .014, X - .014, y, y + .008, Z - .031, Z - .028, alu)
    [fill(k, y) for k, y in enumerate((.436, .978, 1.488))]
def stone(x, y, z, r, m, sd):
    def f(u, v, s): a, b = u * PI2, math.pi * v; d = Vector((S(b) * C(a), -C(b), S(b) * S(a))); k = r * (1 + .55 * noise.noise(d * 1.7 + Vector((sd, sd * .7, 1))) + .18 * noise.noise(d * 5 + Vector((sd, 0, 0)))); return (x + d.x * k * 1.2, y + r * .78 + d.y * k * .85, z + d.z * k)
    grid(f, 18, 11, m, flip=True)
def VTLA():   # 운석 · 광물 표본 · 달 탐사 모형
    def f(k, y):
        if k == 0: [(box(x - .09, x + .09, y, y + .05, -.10, .08, cwood, .004), stone(x, y + .05, -.01, r, m, sd), card(x, y, .15)) for x, r, m, sd in ((-.36, .085, iron, 2), (0, .11, rock, 5), (.36, .075, iron, 9))]
        elif k == 1:
            for i, (x, m) in enumerate(((-.40, rock), (-.20, amber), (0, copper), (.20, sea), (.40, bone))): box(x - .07, x + .07, y, y + .02, -.07, .07, white, .002); stone(x, y + .02, 0, .040 + .008 * (i % 2), m, i * 3 + 1); card(x, y, .13, .07, .035)
        else:   # 로켓 모형 3
            for x, h, m in ((-.30, .40, white), (0, .30, white), (.30, .36, silver)): disc((x, y, 0), .06, .015, black, 'y', 16); lathe([(.026, .02), (.026, h * .62), (.018, h * .70), (.018, h * .86), (.001, h)], (x, y, 0), m, 14); lathe([(.0265, h * .30), (.0265, h * .36)], (x, y, 0), red, 14); [box(x - .002, x + .002, y + .015, y + .085, .02, .055, red, rot=(0, q * HP, 0), pivot=(x, 0, 0)) for q in range(4)]
    vtal(f)
def VTLB():   # 망원경 · 쌍안경 · 접안렌즈 · 혼천의
    def f(k, y):
        if k == 0:
            n = len(PARTS); tube([(-.24, 0, 0), (.20, 0, 0)], .034, white, 16); tube([(.18, 0, 0), (.27, 0, 0)], .040, black, 16); tube([(-.33, 0, 0), (-.24, 0, 0)], .020, black, 12); tube([(-.12, .05, 0), (.04, .05, 0)], .010, black, 10); shift(n, 0, y + .20, -.02, (0, 0, .32)); [tube([(0, y + .17, -.02), (.13 * C(a), y + .003, -.02 + .12 * S(a))], .008, cwood, 6) for a in (.5, 2.6, 4.7)]; card(.34, y, .14); card(-.34, y, .14)
        elif k == 1:
            for q in (-1, 1): x = -.30 + q * .045; tube([(x, y + .035, -.07), (x, y + .035, .06)], .026, black, 12); tube([(x, y + .035, .06), (x, y + .035, .10)], .034, black, 12); disc((x, y + .035, .099), .029, .002, optic, seg=14); tube([(x * 1 - q * .008, y + .040, -.11), (x - q * .008, y + .040, -.07)], .017, black, 10)
            box(-.33, -.27, y + .03, y + .05, -.04, .04, black, .004); [(disc((.02 + i * .09, y, -.02), .020 - .002 * i, .055 + .008 * i, black, 'y', 14), disc((.02 + i * .09, y + .055 + .008 * i, -.02), .016, .014, chrome, 'y', 14), disc((.02 + i * .09, y + .069 + .008 * i, -.02), .010, .001, optic, 'y', 10)) for i in range(5)]; card(-.30, y, .16); card(.20, y, .16)
        else:   # 혼천의
            lathe([(.07, 0), (.07, .015), (.03, .03), (.012, .05), (.012, .12)], (-.20, y, 0), brass, 16); c = (-.20, y + .26, 0); ring(c, .135, .005, brass, 32, 'y'); ring(c, .135, .005, brass, 32, 'z'); ring(c, .130, .005, brass, 32, 'x'); ball(c, .035, sea, 12, 8); tube([(-.20 - .10, y + .17, 0), (-.20 + .10, y + .35, 0)], .003, brass, 6)
            lathe([(.06, 0), (.06, .012), (.012, .03), (.012, .08)], (.22, y, 0), cwood, 14); ball((.22, y + .18, 0), .095, sea, 20, 12); ring((.22, y + .18, 0), .108, .004, brass, 28, 'z'); card(.02, y, .15)
    vtal(f)
def TCAP():   # 타임캡슐 .62 × .38 × .43 : 스테인리스 원통 · 볼트 띠 · 황동 명판 · 받침
    box(-.31, .31, 0, .035, -.19, .19, cwood, .006, 2)
    for x in (-.17, .17): prism([(-.13, .035), (.13, .035), (.15, .13), (.10, .10), (0, .075), (-.10, .10), (-.15, .13)], x - .018, x + .018, cwood)
    tube([(-.235, .235, 0), (.235, .235, 0)], .160, steel, 28)
    for a in (-1, 1): tube([(a * .195, .235, 0), (a * .232, .235, 0)], .176, silver, 28); tube([(a * .234, .235, 0), (a * .250, .235, 0)], .150, steel, 28); [tube([(a * .190, .235 + .168 * C(q * PI2 / 10), .168 * S(q * PI2 / 10)), (a * .240, .235 + .168 * C(q * PI2 / 10), .168 * S(q * PI2 / 10))], .008, chrome, 6) for q in range(10)]
    grid(lambda u, v, s: ((u - .5) * .20, .235 + .1625 * S(.42 + (v - .5) * .5), .1625 * C(.42 + (v - .5) * .5)), 2, 5, brass)
def INFO():   # 안내대 1.80 × .70 × 1.02 : 체리목 앞판(+z) · 단 높은 상판 · 안내지 꽂이 · 종
    X, Z = .90, .35; box(-X, X, 0, .07, -Z + .06, Z - .05, black); box(-X, X, .07, .98, Z - .06, Z - .02, cwood, .003); [box(*sorted((a * X, a * (X - .03))), .07, .98, -Z + .04, Z - .02, cwood, .003) for a in (-1, 1)]; box(-X - .02, X + .02, .98, 1.02, Z - .32, Z, cwood, .008, 3); box(-X + .03, X - .03, .71, .74, -Z, Z - .06, dtop, .004, 2)
    [panel_frame(x - .26, x + .26, .16, .90, Z - .02, 1) for x in (-.58, 0, .58)]; box(-X, X, .925, .94, Z - .021, Z - .012, brass)
    for k in range(3): x = -.62 + k * .125; box(x - .055, x + .055, 1.02, 1.03, Z - .22, Z - .10, black, .002); n = len(PARTS); box(-.05, .05, 0, .20, 0, .012, (sea, wine, leaf_)[k]); shift(n, x, 1.03, Z - .16, (-.22, 0, 0)); box(x - .055, x + .055, 1.03, 1.09, Z - .11, Z - .105, black)
    disc((.45, 1.02, Z - .16), .042, .008, black, 'y', 18); lathe([(.036, .010), (.034, .026), (.022, .040), (.004, .046)], (.45, 1.02, Z - .16), chrome, 18); disc((.45, 1.064, Z - .16), .005, .012, chrome, 'y', 8); box(.05, .30, 1.0205, 1.032, Z - .26, Z - .08, leath, .003); box(.06, .29, 1.032, 1.036, Z - .25, Z - .09, paper)
def arc(seed):   # 자료 선반 .90 × .45 × 1.80 : 볼트 앵글 · 보존 상자 · 서류철
    X, Z, H = .45, .225, 1.80; R = random.Random(seed)
    for a in (-1, 1):
        for b in (-1, 1): box(*sorted((a * X, a * (X - .035))), 0, H, *sorted((b * Z, b * (Z - .003))), grey, skip='B'); box(*sorted((a * X, a * (X - .003))), 0, H, *sorted((b * Z, b * (Z - .035))), grey, skip='B'); [disc((a * (X - .018), .14 + k * .19, b * Z - (.001 if b < 0 else 0)), .0045, .001, black, seg=6) for k in range(9) if b > 0]
    for k in range(5):
        y = .07 + k * .415 * (H - .12) / 1.68; box(-X + .003, X - .003, y, y + .028, -Z + .003, Z - .003, grey, .002)
        if k == 4: break
        y += .028; q = R.random()
        if q < .5:
            x = -X + .03
            while x < X - .20: w = R.choice((.26, .30, .38)); w = min(w, X - .03 - x); h = R.uniform(.22, .31); m = R.choice((kraft, kraft, moss, putty)); box(x, x + w - .012, y, y + h, -.19, .17 + R.uniform(0, .03), m, .003, skip='B'); box(x - .001, x + w - .011, y + h - .06, y + h + .004, -.193, .205, m, .003, skip='B'); box(x + w * .3, x + w * .7, y + h * .30, y + h * .62, .200, .2045, paper, skip='N') if m in (moss, putty) else None; x += w
        elif q < .85: shelfload(-X + .03, X - .05, y, .32, -.16, .18, seed + k)
        else: [box(-.36 + R.uniform(0, .02), -.02, y + j * .035, y + j * .035 + .032, -.17, .16, R.choice((paper, leaf_, kraft)), .001) for j in range(6)]; n = len(PARTS); [tube([(.10 + j * .06, y + .03 + .055 * (j % 2), -.19), (.10 + j * .06, y + .03 + .055 * (j % 2), .19)], .028, (paper, leaf_)[j % 2], 10) for j in range(5)]
def ARC1(): arc(3)
def ARC2(): arc(12)
def ARC3(): arc(27)
def XPNL():   # 전시 패널 틀 1.20 × 2.40 × .06 (원점 = 밑면 가운데, 그림 면 z .034 은 게임이 붙인다)
    box(-.585, .585, .06, 2.40, -.024, .030, white, .002); [box(a * .592 - .012, a * .592 + .012, .02, 2.42, -.030, .036, alu, .003) for a in (-1, 1)]; box(-.58, .58, 2.395, 2.42, -.030, .036, alu, .003); box(-.58, .58, .045, .075, -.030, .036, alu, .003); [box(a * .592 - .03, a * .592 + .03, 0, .022, -.05, .05, black, .004) for a in (-1, 1)]

# ── 과학천문관 ──
def PROJ():   # 천체 투영기 1.32 : 원뿔 받침 · U 자 요크 · 아령형 항성구 2 · 행성 투영통
    lathe([(.30, 0), (.30, .04), (.26, .06), (.20, .30), (.17, .52), (.19, .56), (.19, .60), (.001, .60)], (0, 0, 0), starb, 24); ring((0, .57, 0), .192, .006, silver, 24, 'y'); box(-.10, .10, .22, .38, .185, .225, black, .006, 2, rot=(-.18, 0, 0)); [disc((-.06 + k * .04, .30, .222), .009, .010, (red, green, yel, white)[k], seg=8) for k in range(4)]
    for a in (-1, 1): tube([(a * .08, .59, 0), (a * .27, .66, 0), (a * .28, .86, 0)], .026, starb, 8); disc((a * .28 - .02, .86, 0), .05, .04, silver, 'x', 16)
    n = len(PARTS); tube([(0, -.16, 0), (0, .16, 0)], .075, starb, 14); [ring((0, k * .07, 0), .088, .008, silver, 20, 'y') for k in (-2, -1, 0, 1, 2)]; tube([(-.26, 0, 0), (.26, 0, 0)], .018, silver, 8)
    for a in (-1, 1):
        c = (0, a * .29, 0); ball(c, .165, starb, 26, 14); R = random.Random(5)
        for k in range(34):
            t, f = math.acos(1 - 2 * (k + .5) / 34), k * 2.39996; d = Vector((S(t) * C(f), C(t), S(t) * S(f)));
            if d.y * a < -.75: continue
            q = [c[i] + d[i] * .160 for i in range(3)]; e = [c[i] + d[i] * (.172 + .006 * (k % 3)) for i in range(3)]; tube([q, e], .013 if k % 3 else .018, black, 8); tube([e, [e[i] + d[i] * .0015 for i in range(3)]], .009 if k % 3 else .013, optic, 8)
        ring(c, .167, .005, silver, 26, 'y')
    for k in range(5): f = k * PI2 / 5; d = (C(f), 0, S(f)); tube([(d[0] * .07, .02, d[2] * .07), (d[0] * .125, .035, d[2] * .125)], .018, black, 8)
    shift(n, 0, .86, 0, (.42, 0, 0)); tube([(.20, .02, .16), (.34, .008, .34), (.36, .008, .60)], .010, black, 6)
def PSEA():   # 투영실 젖힘 의자 .56 × .85 × 1.02 : 머리받침 · 팔걸이 (앉은 사람은 +z)
    for a in (-1, 1): box(a * .265 - .02, a * .265 + .02, .02, .58, -.14, .14, frm, .008, 2); box(a * .265 - .032, a * .265 + .032, 0, .025, -.20, .20, frm, .006); cushion(a * .265, .58, .02, .060, .40, .035, leath, r=.014, crown=.004, K=14)
    cushion(0, .37, .06, .47, .50, .11, velr, r=.04, crown=.018, rot=(-.14, 0, 0)); box(-.22, .22, .34, .375, -.16, .28, black, .006, rot=(-.14, 0, 0), pivot=(0, .37, .06))
    n = len(PARTS); cushion(0, 0, 0, .47, .62, .10, velr, r=.04, crown=.020); cushion(0, .012, -.37, .34, .16, .10, velr, r=.04, crown=.016); box(-.22, .22, -.018, .010, -.42, .30, black, .012, 2); [box(-.21, .21, .112, .116, z - .003, z + .003, wine) for z in (-.12, .06)]; shift(n, 0, .70, -.33, (.95, 0, 0))
def SCOP():   # 굴절 망원경 (구경 150) + 독일식 적도의 + 기둥 : 접안 쪽 +z 아래 · 렌즈 -z 위
    lathe([(.42, 0), (.42, .035), (.20, .05), (.17, .12), (.155, .84), (.19, .87), (.19, .92), (.001, .92)], (0, 0, 0), wsteel, 24); [disc((.35 * C(k * HP + .78), .034, .35 * S(k * HP + .78)), .020, .022, steel, 'y', 6) for k in range(4)]; box(-.07, .07, .42, .68, .150, .205, black, .008, 2); [disc((-.035 + k * .035, .60, .205), .010, .008, (red, green, yel)[k], seg=8) for k in range(3)]; tube([(0, .42, .18), (.02, .10, .20), (.10, .06, .42)], .010, black, 6)
    n = len(PARTS); tube([(0, -.20, 0), (0, .24, 0)], .075, starb, 16); tube([(0, .24, 0), (0, .30, 0)], .105, silver, 24); shift(n, 0, 1.06, .02, (-.90, 0, 0)); box(-.10, .10, .92, 1.00, -.11, .11, starb, .012, 2)   # 극축
    q = Vector((0, 1.06 + .30 * C(.90), .02 - .30 * S(.90))); tube([(-.36, q.y, q.z), (.24, q.y, q.z)], .055, starb, 14); tube([(-.86, q.y, q.z), (-.36, q.y, q.z)], .018, chrome, 10); [tube([(-.80 + k * .13, q.y, q.z), (-.71 + k * .13, q.y, q.z)], .115, iron, 22) for k in range(2)]; tube([(.12, q.y, q.z), (.16, q.y, q.z)], .095, silver, 24)
    n = len(PARTS); lathe([(.088, -.92), (.088, 1.02)], (0, 0, 0), white, 26); lathe([(.092, .86), (.112, .90), (.112, 1.30), (.106, 1.30), (.100, 1.06)], (0, 0, 0), white, 26); disc((0, 1.05, 0), .098, .006, optic, 'y', 24)
    lathe([(.088, -.92), (.070, -.96), (.045, -1.0), (.045, -1.12), (.034, -1.13), (.034, -1.24)], (0, 0, 0), black, 18); tube([(0, -1.23, 0), (0, -1.28, .02), (0, -1.30, .09)], .026, black, 12); tube([(0, -1.30, .09), (0, -1.305, .15)], .020, black, 12); [disc((a * .045 - (.03 if a < 0 else 0), -1.06, 0), .020, .03, chrome, 'x', 10) for a in (-1, 1)]
    for y in (-.22, .24): ring((0, y, 0), .094, .012, black, 24, 'y', 6)
    box(-.115, -.085, -.30, .32, -.05, .05, starb, .006); tube([(.035, -.95, .125), (.035, -.52, .125)], .022, black, 12); tube([(.035, -.52, .125), (.035, -.42, .125)], .030, black, 12); [ring((.035, y, .125), .026, .005, silver, 14, 'y') for y in (-.88, -.60)]; [box(.02, .05, y - .01, y + .01, .085, .11, black) for y in (-.88, -.60)]
    shift(n, .35, q.y, q.z, (-.92, 0, 0))
def OCON():   # 관측 조작대 1.80 × .80 × 1.12 (조작 쪽 +z) : 경사 계기판 · 브라운관 2 · 적도의 표시창 · 자판
    X, Z, H = .90, .40, .74; box(-X, X, H - .03, H, -Z, Z, lam, .005, 2); box(-X - .001, X + .001, H - .024, H - .008, -Z - .001, Z + .001, black, .002, skip='TB'); pedestal(-X + .02, -X + .42, H - .032, -Z + .05, Z - .06, grey); [box(*sorted((a * (X - .02), a * (X - .045))), .02, H - .03, -Z + .05, Z - .06, grey, .003) for a in (1,)]; box(-X + .42, X - .045, .14, H - .03, -Z + .05, -Z + .066, grey, .002)
    prism([(-Z + .02, H), (.02, H), (-.02, H + .06), (-.20, H + .36), (-Z + .02, H + .38)], -X + .02, X - .02, ivory)
    n = len(PARTS)
    for cx in (-.52, .52): box(cx - .22, cx + .22, .0, .30, .0, .012, black, .004); grid(lambda u, v, s, cx=cx: (cx + (u - .5) * .37, .03 + v * .25, .012 + .008 * (1 - (2 * u - 1) ** 2) * (1 - (2 * v - 1) ** 2)), 8, 6, scrn); [disc((cx + .11 + k * .025, .014, .010), .006, .006, silver, seg=6) for k in range(3)]
    box(-.22, .22, .16, .29, .0, .008, silver, .002); [box(-.20 + k * .20, -.02 + k * .20, .20, .26, .007, .010, (scrn, scrn)[k]) for k in range(2)]
    for j in range(2):
        for i in range(7): x = -.18 + i * .06; disc((x, .045 + j * .05, .0), .012, .014, (black, silver)[j], seg=10) if (i + j) % 3 else box(x - .010, x + .010, .036 + j * .05, .056 + j * .05, 0, .012, (red, green, yel, white)[(i + j) % 4], .002)
    shift(n, 0, H + .055, -.017, (-.535, 0, 0))
    box(-.24, .22, H, H + .022, .12, .29, putty, .004); [box(-.225 + i * .029, -.200 + i * .029, H + .020, H + .030, .135 + j * .028, .158 + j * .028, ivory, .002) for i in range(15) for j in range(5)]; cushion(.34, H, .20, .062, .10, .028, putty, r=.012, crown=.008, K=12); box(.52, .74, H, H + .012, .06, .34, navy, .002); box(.53, .73, H + .012, H + .016, .07, .33, paper)
    n = len(PARTS); box(-.05, .05, 0, .035, -.09, .09, black, .008, 2); [disc((a * .022, .034, b), .010, .006, silver, 'y', 8) for a in (-1, 1) for b in (-.03, .02)]; disc((0, .034, .055), .012, .006, red, 'y', 8); shift(n, -.44, H, .22, (0, .3, 0)); tube([(-.44, H + .01, .14), (-.50, H + .008, .05), (-.46, H + .008, .0)], .005, black, 5)   # 손 조작기
def SRCK():   # 장비 랙 .60 × .62 × 1.90 : 기록 장치 · 증폭기 · 배선반 · 통풍판
    X, Z, H = .30, .31, 1.90; box(-X, X, .05, H, -Z, Z - .05, black, .006, 2); [box(*sorted((a * X, a * (X - .055))), .05, H, Z - .06, Z, black, .004) for a in (-1, 1)]; box(-X, X, H - .05, H, Z - .06, Z, black, .004); box(-X, X, .05, .11, Z - .06, Z, black, .004); [disc((a * .24, .0, b * .24), .030, .052, rubber, 'y', 10) for a in (-1, 1) for b in (-1, 1)]
    y = .12; w = .243
    for k, (h, m, t) in enumerate(((.17, grey, 'v'), (.13, silver, 'a'), (.13, silver, 'a'), (.09, black, 'p'), (.18, ivory, 'r'), (.18, black, 's'), (.13, grey, 'v'), (.09, silver, 'k'), (.13, black, 'k'), (.18, grey, 'v'))):
        box(-w, w, y, y + h - .008, Z - .06, Z - .022, m, .003); [screw(a * (w - .012), y + b, Z - .022) for a in (-1, 1) for b in (.015, h - .023)]
        if t == 'v': [box(-.18, .18, y + .025 + i * .018, y + .031 + i * .018, Z - .0225, Z - .0205, black, skip='N') for i in range(int((h - .05) / .018))]
        elif t == 'a': [disc((x, y + h * .46, Z - .023), .022, .022, black, seg=14) for x in (-.13, .13)]; box(-.07, .07, y + .035, y + .085, Z - .0225, Z - .019, lampw, .001); disc((.20, y + .06, Z - .023), .006, .005, red, seg=6)
        elif t == 'p': [disc((-.21 + i * .0275, y + .024 + j * .034, Z - .023), .0065, .004, chrome, seg=8) for i in range(16) for j in range(2)]; [tube([(-.18 + i * .09, y + .03, Z - .02), (-.15 + i * .09, y - .06, Z + .03), (-.10 + i * .09, y + .05, Z - .02)], .004, (red, yel, blue, white)[i], 5) for i in range(4)]
        elif t == 'r': box(-.20, .06, y + .03, y + .14, Z - .023, Z - .018, scrn, .002); [disc((.12 + i * .045, y + .10 - j * .05, Z - .023), .012, .012, black, seg=10) for i in range(2) for j in range(2)]
        elif t == 's': [(disc((x, y + .09, Z - .023), .062, .006, steel, seg=24), disc((x, y + .09, Z - .018), .046, .004, amber, seg=20), disc((x, y + .09, Z - .015), .014, .008, silver, seg=10)) for x in (-.10, .10)]
        else: [disc((-.18 + i * .045, y + h * .5, Z - .023), .010, .012, (silver, black)[m is silver], seg=8) for i in range(9)]
        y += h
def ORRB():   # 태양계 모형 받침 Ø1.00 × .92 : 둥근 나무 받침 · 황동 눈금 고리
    lathe([(.46, 0), (.48, .05), (.42, .08), (.30, .14), (.24, .40), (.26, .66), (.36, .78), (.48, .82), (.50, .85), (.50, .90), (.48, .915), (.001, .915)], (0, 0, 0), cwood, 36); ring((0, .905, 0), .485, .008, brass, 40, 'y'); disc((0, .912, 0), .455, .006, sea, 'y', 40); [ring((0, .919, 0), r, .0016, brass, 36, 'y', 4) for r in (.18, .26, .34, .42)]; [box(.44, .455, .917, .921, -.002, .002, brass, rot=(0, k * PI2 / 24, 0), pivot=(0, 0, 0)) for k in range(24)]
    lathe([(.05, .915), (.03, .93), (.010, .95), (.010, 1.08)], (0, 0, 0), brass, 14); lathe([(.262, .52), (.272, .53), (.272, .56), (.262, .57)], (0, 0, 0), brass, 30)
def CELG():   # 천구의 .62 × 1.15 : 세 발 나무 받침 · 자오 고리 · 지평 고리
    ball((0, .82, 0), .245, sea, 30, 18); R = random.Random(9)
    for k in range(60): t, f = math.acos(R.uniform(-.95, .95)), R.uniform(0, PI2); d = Vector((S(t) * C(f), C(t), S(t) * S(f))); a = [(0, .82, 0)[i] + d[i] * .2445 for i in range(3)]; tube([a, [a[i] + d[i] * .0012 for i in range(3)]], R.choice((.0025, .004, .006)), gold, 5)
    n = len(PARTS); ring((0, 0, 0), .258, .006, brass, 40, 'z', 6); tube([(0, -.275, 0), (0, .275, 0)], .005, brass, 6); [ball((0, a * .275, 0), .012, brass, 8, 6) for a in (-1, 1)]; ring((0, 0, 0), .2465, .0015, gold, 40, 'y', 4); shift(n, 0, .82, 0, (0, 0, -.41))
    grid(lambda u, v, s: ((.268 + v * .045) * C(u * PI2), .82 + (.006 if s > 0 else -.006), (.268 + v * .045) * S(u * PI2)), 40, 1, cwood, both=True, flip=True); lathe([(.313, .814), (.316, .82), (.313, .826)], (0, 0, 0), brass, 40)
    for k in range(3): a = k * PI2 / 3 + .5; tube([(.29 * C(a), .81, .29 * S(a)), (.22 * C(a), .50, .22 * S(a)), (.12 * C(a), .34, .12 * S(a)), (.28 * C(a), .015, .28 * S(a))], .017, cwood, 8); ball((.28 * C(a), .018, .28 * S(a)), .022, brass, 8, 6)
    lathe([(.001, .30), (.10, .305), (.12, .33), (.10, .355), (.02, .36), (.012, .52), (.03, .55), (.001, .555)], (0, 0, 0), cwood, 18)

# ── 대강당 ──
def ASEA(end=False):   # 극장 의자 한 자리 (폭 .55 · 왼쪽 받침대 하나 포함, 200석이라 가볍게)
    if not end:
        n = len(PARTS); cushion(0, 0, 0, .475, .43, .085, velr, r=.028, crown=.014, K=12, ex=.3); box(-.215, .215, -.02, .004, -.18, .19, black, .008); shift(n, 0, .405, .01, (-.07, 0, 0))
        n = len(PARTS); cushion(0, 0, 0, .475, .54, .070, velr, r=.028, crown=.016, K=12, ex=.3); grid(lambda u, v, s: ((u - .5) * .50, -.012 - .010 * (1 - (2 * u - 1) ** 2), -.29 + v * .60), 4, 1, ply, flip=False); box(-.25, .25, -.012, .001, -.30, .30, black, skip='T'); shift(n, 0, .765, -.235, (HP - .14, 0, 0))
    x = -.275; box(x - .021, x + .021, .02, .60, -.13, .13, frm, .006); box(x - .03, x + .03, 0, .024, -.20, .20, frm, .004); cushion(x, .60, .01, .060, .38, .034, cwood, r=.012, crown=.004, K=10, ex=.35)
def ASED(): ASEA(True)
def GPNO():   # 그랜드 피아노 1.50 × 2.10 (건반 +z · 뚜껑은 -x 경첩으로 열려 +x 로 울린다)
    def out(t):   # 몸통 윤곽 (왼쪽 앞 → 뒤 → 오른쪽 굽은 옆판)
        L = [(-.74, .80), (-.74, -.62), (-.70, -.92), (-.55, -1.06), (-.36, -1.05), (-.20, -.92), (-.08, -.70), (.08, -.46), (.34, -.26), (.60, -.10), (.72, .06), (.74, .24), (.74, .80)]; q = t * (len(L) - 1); i = min(int(q), len(L) - 2); f = q - i; a, b = L[max(0, i - 1)], L[i]; c, d = L[i + 1], L[min(len(L) - 1, i + 2)]
        if i in (0, 11): return (b[0] + (c[0] - b[0]) * f, b[1] + (c[1] - b[1]) * f)
        return tuple(.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f ** 3) for k in (0, 1))
    N = 60; O = [out(k / N) for k in range(N + 1)]
    def slab(y0, y1, m, ins=0., pts=None):
        pts = pts or O; cx, cz = 0, -.1; Q = [(cx + (x - cx) * (1 - ins), cz + (z - cz) * (1 - ins)) for x, z in pts]; bm = bmesh.new(); A, B = [[bm.verts.new(P(x, y, z)) for x, z in Q] for y in (y0, y1)]; bm.faces.new(A); bm.faces.new(B); n = len(Q); [bm.faces.new((A[i], A[(i + 1) % n], B[(i + 1) % n], B[i])) for i in range(n)]; bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('s'); bm.to_mesh(me); bm.free(); return add(me, m)
    grid(lambda u, v, s: (out(u)[0] * (1 - .035 * (s < 0)), .64 + v * .31, (out(u)[1] + .1) * (1 - .035 * (s < 0)) - .1), N, 1, lacq, both=True, flip=True); grid(lambda u, v, s: (out(u)[0] * (1 - .035 * v), .95, (out(u)[1] + .1) * (1 - .035 * v) - .1), N, 1, lacq, flip=True)
    slab(.64, .66, lacq, .01); slab(.80, .82, gold, .05, [p for p in O if p[1] < .42] )   # 바닥판 · 금빛 철골
    for k in range(26): x = -.64 + k * .046; z1 = next((z for q, z in sorted(((abs(o[0] - x), o[1]) for o in O if o[1] < .2)) ), -.2); tube([(x, .842, .36), (x + .05, .842, z1 + .10)], .0016, copper if k < 8 else chrome, 3)
    box(-.66, .66, .835, .85, .26, .30, felt); [box(-.60 + k * .30, -.56 + k * .30, .82, .85, -.05 - .55 * (k < 2), .36, gold, .006) for k in range(4)]; box(-.70, .70, .66, .90, .40, .50, lacq, .004)
    box(-.74, .74, .60, .655, .40, .98, lacq, .006, 2); [box(*sorted((a * .74, a * .655)), .655, .80, .50, .98, lacq, .008, 2) for a in (-1, 1)]; box(-.655, .655, .655, .668, .50, .97, lacq); box(-.655, .655, .668, .672, .60, .80, wine); W = 1.31 / 52
    for k in range(52):
        x = -.655 + k * W; box(x + .0006, x + W - .0006, .672, .702, .80, .955, ivk, skip='B')
        if k < 51 and (k + 5) % 7 not in (2, 6): box(x + W - .0055, x + W + .0055, .700, .714, .80, .895, lacq, skip='B')
    n = len(PARTS); box(-.655, .655, 0, .16, 0, .014, lacq, .003); shift(n, 0, .71, .775, (-.16, 0, 0)); n = len(PARTS); box(-.36, .36, 0, .24, 0, .012, lacq, .004); score(.115, .105, .27, .012); shift(n, 0, .905, .46, (-.28, 0, 0))   # 건반 뚜껑 · 보면대 · 악보
    n = len(PARTS); slab(0, .020, lacq, -.02, [p for p in O if p[1] < .36]); shift(n, .74, 0, 0); shift(n, 0, 0, 0, (0, 0, .62)); shift(n, -.745, .955, 0); tube([(.62, .95, -.02), (.42, 1.70, .02)], .010, lacq, 8)   # 연 뚜껑 + 버팀목
    for x, z in ((-.60, .62), (.60, .62), (-.42, -.80)): prism([(z - .055, .62), (z + .055, .62), (z + .030, .09), (z - .030, .09)], x - .05, x + .05, lacq); tube([(x - .016, .042, z), (x + .016, .042, z)], .042, brass, 12); box(x - .025, x + .025, .06, .10, z - .025, z + .025, brass)
    tube([(-.09, .60, .52), (-.06, .16, .50)], .012, lacq, 6); tube([(.09, .60, .52), (.06, .16, .50)], .012, lacq, 6); box(-.11, .11, .08, .16, .44, .56, lacq, .006); [box(q * .06 - .012, q * .06 + .012, .075, .088, .55, .68, brass, .005, 2) for q in (-1, 0, 1)]
def PODM():   # 강연대 .90 × .58 × 1.20 (객석 쪽 +z) : 체리목 · 황동 휘장 · 거위목 마이크
    X = .42; prism([(-.18, .06), (.22, .06), (.26, 1.08), (.24, 1.12), (-.24, 1.02), (-.24, .98)], -X, X, cwood); box(-X - .03, X + .03, 0, .06, -.24, .28, cwood, .008, 3); box(-X + .05, X - .05, .30, .96, -.245, -.10, black)
    n = len(PARTS); box(-X - .03, X + .03, 0, .028, -.27, .27, cwood, .010, 3); box(-X + .04, X - .04, .028, .032, -.21, .19, leath, .002); box(-X + .02, X - .02, .028, .050, -.245, -.225, cwood, .004); box(-.12, .12, .033, .037, -.14, .14, paper); shift(n, 0, 1.075, 0, (-.20, 0, 0))
    for a in (-1, 1): prism([(.228, .12), (.240, .12), (.266, .98), (.254, .98)], a * .34 - .022, a * .34 + .022, brass)
    n = len(PARTS); lathe([(.10, 0), (.115, .008), (.10, .016), (.085, .012), (.001, .012)], (0, 0, 0), brass, 32); [box(-.012, .012, .010, .018, -.072, .0, gold, .003, rot=(0, k * PI2 / 5, 0), pivot=(0, 0, 0)) for k in range(5)]; disc((0, .010, 0), .026, .012, gold, 'y', 16); shift(n, 0, .66, .243, (HP - .030, 0, 0))
    for x in (-.10, .10): disc((x, 1.135, .14), .022, .012, black, 'y', 12); tube([(x, 1.14, .14), (x, 1.26, .12), (x * .9, 1.36, .05), (x * .8, 1.40, -.03)], .005, black, 6); tube([(x * .8, 1.40, -.03), (x * .78, 1.415, -.07)], .013, black, 10)
def PASP():   # 확성 스피커 묶음 .60 × .50 × 1.62 : 아래 저음통 + 위 2웨이
    for y0, y1, w in ((.05, .86, .30), (.875, 1.60, .27)):
        box(-w, w, y0, y1, -.25 if y0 < .5 else -.22, .235 if y0 < .5 else .215, black, .010, 2); z = .236 if y0 < .5 else .216; box(-w + .02, w - .02, y0 + .02, y1 - .02, z - .002, z + .010, frm, .006)
        c = (y0 + .33) if y0 < .5 else y0 + .24; r = .215 if y0 < .5 else .165; ring((0, c, z + .010), r, .008, black, 26); disc((0, c, z + .009), r - .006, .003, rubber, seg=26); disc((0, c, z + .011), r * .33, .008, black, seg=16)
        if y0 > .5: box(-.17, .17, y0 + .47, y0 + .66, z + .009, z + .013, black, .008); box(-.12, .12, y0 + .51, y0 + .62, z + .012, z + .015, gloss, .004)
        else: [disc((x, y0 + .69, z + .009), .050, .003, gloss, seg=16) for x in (-.17, .17)]
        [tube([(a * w, (y0 + y1) / 2 + .12, -.05), (a * (w + .022), (y0 + y1) / 2 + .10, -.05), (a * (w + .022), (y0 + y1) / 2 + .10, .07), (a * w, (y0 + y1) / 2 + .12, .07)], .009, black, 6) for a in (-1, 1)]
    [tube([(a * .22 - .014, .035, b), (a * .22 + .014, .035, b)], .035, rubber, 10) for a in (-1, 1) for b in (-.18, .16)]; tube([(.10, .30, -.25), (.16, .10, -.33), (.18, .012, -.30)], .008, black, 5); box(-.10, .10, .2, .34, -.254, -.248, silver, .002)
def MIXR():   # 16채널 음향 조정기 1.10 × .62 × .17 (조작 쪽 +z)
    prism([(.31, 0), (.31, .035), (-.14, .095), (-.29, .17), (-.31, .17), (-.31, 0)], -.55, .55, black); [prism([(.312, 0), (.316, .045), (-.14, .108), (-.29, .185), (-.316, .185), (-.316, 0)], *sorted((a * .55, a * .568)), cwood) for a in (-1, 1)]
    n = len(PARTS); box(-.545, .545, 0, .0015, -.45, 0, grey)
    for i in range(20):
        x = -.505 + i * .0525; mm = (white, white, blue, yel, green, red)[i % 6 if i < 16 else 5]
        box(x - .0015, x + .0015, .001, .0025, -.155, -.02, gloss); f = .5 + .42 * S(i * 1.9); z = -.145 + f * .11; box(x - .0095, x + .0095, .002, .016, z - .011, z + .011, black, .002); box(x - .0095, x + .0095, .0155, .0168, z - .0012, z + .0012, white)
        [disc((x, .001, -.185 - k * .029), .0085, .013, (mm, black, red, black, blue, white, black, silver)[k], 'y', 8) for k in range(8)]; box(x - .006, x + .006, .001, .005, -.440, -.425, (red, green)[i % 3 > 0]); i and i % 4 == 0 and box(x - .0268, x - .0258, .001, .002, -.45, -.005, white)
    shift(n, 0, .0365, .305, (.132, 0, 0)); n = len(PARTS); box(-.53, .53, 0, .0015, 0, .155, grey); [disc((-.50 + i * .0525, .001, .03 + j * .045), .009, .004, chrome, 'y', 8) for i in range(16) for j in range(2)]; box(.36, .50, .001, .006, .02, .13, gloss, .002); [box(.375 + k * .055, .415 + k * .055, .006, .0075, .03 + j * .012, .037 + j * .012, (green, green, green, green, yel, yel, red)[j]) for k in range(2) for j in range(7)]; shift(n, 0, .173, -.292, (.463, 0, 0))
def PARL():   # 무대 PAR 조명 (원점 = 매다는 고리 위 · 빛은 +z 아래로) + 색 필름 틀
    tube([(0, 0, 0), (0, -.05, 0)], .012, chrome, 8); box(-.022, .022, -.03, .02, -.022, .022, black, .004); box(-.135, .135, -.058, -.050, -.014, .014, black); [box(*sorted((a * .135, a * .129)), -.22, -.050, -.014, .014, black) for a in (-1, 1)]; [disc((a * .150 - (.0 if a > 0 else .0) - (.018 if a < 0 else 0), -.21, 0), .014, .020, black, 'x', 8) for a in (-1, 1)]
    n = len(PARTS); lathe([(.001, -.17), (.05, -.165), (.085, -.12), (.104, -.04), (.108, .16), (.103, .16), (.098, .06), (.001, .055)], (0, 0, 0), black, 20); disc((0, .056, 0), .092, .004, lampw, 'y', 18); frame(.235, .235, .006, .022, black);
    for o in PARTS[-4:]: turn(o, (-HP, 0, 0), (0, 0, 0)); o.data.transform(Matrix.Translation(P(0, .165, 0)))
    shift(n, 0, -.21, 0, (2.35 - .15, 0, 0)); tube([(0, -.10, -.10), (.03, -.02, -.10), (.05, .02, -.02)], .006, black, 5)
def WEDG():   # 무대 바닥 모니터 .56 × .40 × .34 (소리 면 +z 위로)
    prism([(-.20, 0), (.20, 0), (.20, .08), (-.06, .34), (-.20, .34)], -.28, .28, black); n = len(PARTS); box(-.26, .26, -.165, .165, -.004, .006, frm, .004); ring((-.08, 0, .006), .125, .006, black, 22); disc((-.08, 0, .005), .120, .003, rubber, seg=22); box(.09, .23, -.05, .07, .005, .009, gloss, .004); shift(n, 0, .212, .074, (-.785, 0, 0)); [tube([(a * .28, .20, -.12), (a * .295, .20, -.12), (a * .295, .20, -.02), (a * .28, .20, -.02)], .008, black, 5) for a in (-1, 1)]

_ = 1024; H5 = 512
def stal(door):   # STAL 을 틀과 문짝으로 나눈 것 (문이 열린다)
    X = .475
    if not door: box(-X, -X + .10, .10, 1.95, -.012, .012, ivory, .003); box(X - .22, X, .10, 1.95, -.012, .012, ivory, .003); box(-X, X, 1.95, 1.99, -.02, .02, alu, .003); [disc((x, 0, 0), .014, .11, chrome, 'y', 8) for x in (-X + .05, X - .11)]; [box(-X + .096, -X + .106, y, y + .07, -.004, .018, chrome, .002) for y in (.30, 1.65)]; return
    box(-X + .106, X - .226, .13, 1.90, -.011, .011, lam, .003); disc((X - .29, 1.02, .010), .020, .012, chrome, seg=12); box(X - .30, X - .28, .965, 1.06, .020, .026, chrome, .003); box(X - .315, X - .265, 1.10, 1.125, .010, .018, chrome, .002); box(X - .32, X - .24, 1.04, 1.07, -.026, -.010, chrome, .003); [box(-X + .100, -X + .116, y, y + .07, .010, .018, chrome, .002) for y in (.30, 1.65)]; tube([(-.06, 1.72, -.012), (-.06, 1.72, -.05), (-.06, 1.75, -.055)], .005, chrome, 6)
KIT = dict(STLF=(STLF, H5), STLD=(STLD, H5), BUNG=(lambda: BUNK((qmink, qdots)), 1024), BUNK=(BUNK, _), DDSK=(DDSK, _), DLK=(DLK, H5), DLKO=(DLKO, H5), DLKD=(DLKD, H5), SHOE=(SHOE, _), DRYK=(DRYK, H5), VNTY=(VNTY, _), KUPC=(KUPC, H5), TOLT=(TOLT, H5), STAL=(STAL, H5),
    CTAB=(CTAB, H5), STAB=(STAB, H5), MTBL=(MTBL, _), CFTB=(CFTB, H5), WCHR=(WCHR, H5), PCHR=(PCHR, H5), FCHR=(FCHR, H5), TRET=(TRET, _), CHBD=(CHBD, H5), WBRD=(WBRD, H5),
    VITA=(VITA, _), VITB=(VITB, _), VITC=(VITC, _), VITD=(VITD, _), VITE=(VITE, _), VTLA=(VTLA, _), VTLB=(VTLB, _), TCAP=(TCAP, H5), INFO=(INFO, _), ARC1=(ARC1, _), ARC2=(ARC2, _), ARC3=(ARC3, _), XPNL=(XPNL, H5),
    PROJ=(PROJ, _), PSEA=(PSEA, H5), SCOP=(SCOP, _), OCON=(OCON, _), SRCK=(SRCK, _), ORRB=(ORRB, _), CELG=(CELG, _), ASEA=(ASEA, H5), ASED=(ASED, 256), GPNO=(GPNO, _), PODM=(PODM, _), PASP=(PASP, _), MIXR=(MIXR, _), PARL=(PARL, H5), WEDG=(WEDG, H5))
if __name__ == '__main__': run_kit(KIT, 'FAC')
