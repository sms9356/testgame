# 특별실 가구 (과학 · 음악 · 미술 · 기술 · 가정 · 컴퓨터 · 밴드) → assets/models/room/SM_RM_*.glb
#   blender -b --factory-startup --python tools/tex/room_kit2.py -- <출력 폴더> [미리보기 앞이름 또는 -] [이름,이름] [fast]
#   좌표 · 재질 규칙은 room_kit.py 와 같다 (정면 +z · 원점 = 밑면 가운데 · 상표 · 글씨 없음)
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from room_kit import *
from room_kit import LIN, HP, painted, SK, GLASS, P, PARTS, MATS
S, C = math.sin, math.cos
resin = mat('resin', (.022, .023, .025), .40, var=.12, scale=12, wear=.35, wearcol=(.12, .12, .12))     # 검은 레진 상판
wsteel = mat('wsteel', (.66, .675, .665), .40, .08, var=.04, wear=.45, wearcol=(.38, .34, .28), **painted)   # 흰 도장 철판
birch = mat('birch', (.62, .45, .26), .5, var=.06, scale=3, wear=.3, img='fac_oak_map.webp', size=1.0, rot=(0, 0, HP), mean=.30, amt=.55, bump=.0002)
leath = mat('leath', (.020, .019, .020), .42, var=.10, scale=30, wear=.45, wearcol=(.10, .08, .07))
brass = mat('brass', (.60, .42, .13), .28, .9, var=.08, wear=.3); copper = mat('copper', (.52, .24, .11), .32, .85, var=.10, wear=.3)
lacq = mat('lacq', (.012, .012, .013), .16, var=.04, wear=.25, wearcol=(.12, .11, .10))   # 검은 피아노 칠
ivk = mat('ivk', (.74, .72, .64), .30, var=.03, wear=0); bone = mat('bone', (.66, .60, .46), .55, var=.08, scale=14, wear=.2, ao=.8); amber = mat('amber', (.16, .055, .015), .2, var=.05, wear=0)
skin = mat('skin', (.70, .70, .66), .35, var=.05, wear=.1); felt = mat('felt', (.10, .28, .16), .95, var=.1, wear=0)
def move(n, x, y, z, rx=0):   # n 번째부터의 부품을 눕히고 옮긴다
    from mathutils import Matrix
    for o in PARTS[n:]:
        if rx: turn(o, (rx, 0, 0), (0, 0, 0))
        o.data.transform(Matrix.Translation(P(x, y, z)))
def legs(X, Z, H, t, m):
    for x in (-X, X):
        for z in (-Z, Z): box(x - t, x + t, .01, H, z - t, z + t, m, .0015); box(x - t - .002, x + t + .002, 0, .014, z - t - .002, z + t + .002, rubber)
def faucet(x, y, z, dz, h=.30, reach=.17):   # 거위목 수전 (dz: 물이 나오는 쪽 부호)
    disc((x, y, z), .022, .012, chrome, 'y', 10); tube([(x, y, z), (x, y + h * .72, z), (x, y + h * .93, z + dz * reach * .22), (x, y + h, z + dz * reach * .55), (x, y + h * .93, z + dz * reach * .9), (x, y + h * .78, z + dz * reach)], .0095, chrome, 7)
    tube([(x + .012, y + .035, z), (x + .055, y + .045, z)], .006, chrome, 6)
def basin(x0, x1, y, z0, z1, d, m=None):   # 개수통 안쪽 (위가 트인 통)
    m = m or steel; box(x0, x1, y - d, y - d + .003, z0, z1, m, skip='B')
    for a in ((x0, x0 + .004, z0, z1), (x1 - .004, x1, z0, z1), (x0, x1, z0, z0 + .004), (x0, x1, z1 - .004, z1)): box(a[0], a[1], y - d, y, a[2], a[3], m)
    disc(((x0 + x1) / 2, y - d + .003, (z0 + z1) / 2), .022, .002, black, 'y', 10)
def top_hole(X0, X1, Z0, Z1, y0, y1, h, m, bev=.004):   # 구멍 난 상판 h = (x0, x1, z0, z1)
    a, b, c, d = h; box(X0, a, y0, y1, Z0, Z1, m); box(b, X1, y0, y1, Z0, Z1, m); box(a, b, y0, y1, Z0, c, m, skip='WE'); box(a, b, y0, y1, d, Z1, m, skip='WE')
def doors(x0, x1, y0, y1, z, n, m, side=1, knob=chrome, drawer=0.):   # 앞판 문짝 n · 위쪽 서랍 줄 (side -1 = 뒤쪽 면)
    def go():
        w = (x1 - x0) / n; yd = y1 - drawer
        for k in range(n):
            a, b = x0 + k * w + .003, x0 + (k + 1) * w - .003; panel(a, b, y0, yd - (.004 if drawer else 0), z + .016, m); q = b - .035 if k % 2 == 0 else a + .035
            tube([(q, yd - .16, z + .015), (q, yd - .16, z + .036), (q, yd - .06, z + .036), (q, yd - .06, z + .015)], .004, knob, 5)
            if drawer: panel(a, b, yd, y1, z + .016, m); c = (a + b) / 2; handle(c - .045, c + .045, (yd + y1) / 2, z + .016, .004, .020, knob)
    group(go, (0, 0 if side > 0 else math.pi, 0), (0, 0, 0))

def LABT():   # 과학 실험대 1.84 × 1.24 × .86 : 나무 하부장 · 검은 레진 상판 · 개수대 · 거위목 수전 · 가스꼭지 4 · 콘센트 (양쪽 .2 무릎 자리)
    X, Z = .86, .42; box(-X + .03, X - .03, 0, .08, -Z + .03, Z - .03, black); box(-X, X, .08, .82, -Z, Z, birch, .002, skip='BT')
    for s in (1, -1): doors(-X + .02, -.02, .10, .80, Z, 2, birch, s); doors(.02, X - .02, .10, .80, Z, 2, birch, s)
    top_hole(-.92, .92, -.62, .62, .82, .86, (-.19, .19, -.15, .15), resin); basin(-.19, .19, .845, -.15, .15, .17, resin); faucet(0, .86, -.20, 1, .36, .19)
    for x in (-.6, .6):
        for z in (-.40, .40):
            disc((x, .86, z), .030, .006, chrome, 'y', 12); disc((x, .86, z), .011, .070, brass, 'y', 8)
            for q in (-1, 1): tube([(x, .915, z), (x + q * .045, .925, z), (x + q * .075, .925, z)], .006, brass, 6); box(x + q * .030 - .004, x + q * .030 + .004, .930, .952, z - .013, z + .013, yel, .002)
    for q in (-1, 1): box(q * .32 - .055, q * .32 + .055, .861, .925, -.035, .035, steel, .006); [disc((q * .32 + k * .026, .893, .034), .013, .003, white, seg=10) for k in (-1, 1)]
def LABD():   # 교사 실험대 2.44 × .94 × .90 : 학생 쪽(+z) 흰 판 · 뒤 서랍 · 왼쪽 개수대
    X, Z = 1.20, .45; box(-X + .03, X - .03, 0, .08, -Z + .14, Z - .04, black); box(-X, X, .08, .86, -Z + .10, Z, wsteel, .002, skip='BT')
    for k in range(4): panel(-X + .01 + k * .5975, -X + .5975 + k * .5975, .10, .845, Z + .012, wsteel, .012, .05)
    doors(-X + .02, -.32, .10, .84, Z - .10, 2, wsteel, -1, chrome, .16); doors(.32, X - .02, .10, .84, Z - .10, 2, wsteel, -1, chrome, .16)
    top_hole(-1.22, 1.22, -.47, .47, .86, .90, (-.90, -.50, -.16, .16), resin); basin(-.90, -.50, .885, -.16, .16, .18); faucet(-.70, .90, -.24, 1, .34, .20)
    disc((-1.02, .90, .10), .011, .070, brass, 'y', 8); tube([(-1.02, .955, .10), (-1.02, .965, .17)], .006, brass, 6); box(-1.026, -1.014, .968, .99, .085, .115, yel, .002)
def STOOL():   # 원형 나무 스툴 Ø.33 × .46
    disc((0, .425, 0), .165, .035, birch, 'y', 18); disc((0, .418, 0), .150, .008, birch, 'y', 18)
    ring = lambda r, y, t: tube([(C(HP * q + HP / 2) * r, y, S(HP * q + HP / 2) * r) for q in range(5)], t, grey, 5)
    for q in range(4): a = HP * q + HP / 2; tube([(C(a) * .115, .42, S(a) * .115), (C(a) * .165, .012, S(a) * .165)], .0105, grey, 6); disc((C(a) * .165, 0, S(a) * .165), .014, .016, rubber, 'y', 8)
    ring(.146, .17, .007); ring(.118, .405, .008)
def glasscab(m, fill, W=.90, D=.42, H=2.0, y1=.86):   # 아래 문짝 · 위 유리문 장
    X, Z = W / 2, D / 2; T = .02; box(-X + .02, X - .02, 0, .06, -Z + .02, Z - .03, black); box(-X, X, .06, y1, -Z, Z - .02, m, .002, skip='N'); doors(-X + .004, X - .004, .075, y1 - .012, Z - .02, 2, m)
    for a, b in ((-X, -X + T), (X - T, X)): box(a, b, y1, H, -Z, Z - .02, m)
    box(-X, X, H - .03, H, -Z, Z, m, .002); box(-X + T, X - T, y1, H - .03, -Z, -Z + .008, m); box(-X, X, y1 - .001, y1 + .018, -Z, Z - .012, m); n = 3; h = (H - .03 - y1 - .018) / n
    for k in range(n):
        y = y1 + .018 + k * h; k and box(-X + T, X - T, y - .016, y, -Z + .008, Z - .05, m); fill(-X + T + .02, X - T - .02, y, h - .03, -Z + .03, Z - .07, k)
    for q in (-1, 1):   # 유리문 두 짝: 틀 + 유리
        a, b = sorted((q * .003, q * (X - .003))); y, Y = y1 + .02, H - .033; w = .035
        for c in ((a, b, y, y + w), (a, b, Y - w, Y), (a, a + w, y + w, Y - w), (b - w, b, y + w, Y - w)): box(*c, Z - .02, Z - .002, m)
        box(a + w, b - w, y + w, Y - w, Z - .013, Z - .009, GLASS); disc((q * .022, (y + Y) / 2, Z - .003), .008, .014, chrome, seg=8)
def bottles(x0, x1, y, h, z0, z1, k):
    R = random.Random(k * 7 + 3)
    for z in (z0 + .06, z1 - .03):
        x = x0 + .04
        while x < x1 - .03:
            r = R.uniform(.022, .038); t = R.uniform(.09, .17); m = (amber, amber, white, skin, blue)[R.randrange(5)]
            if R.random() < .8:
                disc((x, y, z), r, t, m, 'y', 8); disc((x, y + t, z), r * .45, .022, m, 'y', 6); disc((x, y + t + .02, z), r * .55, .016, (black, red, white)[R.randrange(3)], 'y', 6)
                if z > (z0 + z1) / 2: grid(lambda u, v, s, x=x, r=r, t=t: (x + (r + .0008) * S((u - .5) * 1.9), y + t * (.25 + .45 * v), z + (r + .0008) * C((u - .5) * 1.9)), 3, 1, paper)
            x += r * 2 + R.uniform(.012, .035)
def dishes(x0, x1, y, h, z0, z1, k):
    c = (z0 + z1) / 2; n = 4
    for i in range(n):
        x = x0 + (i + .5) * (x1 - x0) / n
        if (i + k) % 3 == 0: [disc((x, y + q * .012, c), .085 - .004 * (q % 2), .009, skin, 'y', 14) for q in range(6 + k)]
        elif (i + k) % 3 == 1: [shrink(disc((x, y + q * .028, c), .065, .055, white, 'y', 12), y + q * .028, y + q * .028 + .055, .55, (x, c)) for q in range(3)]
        else: [disc((x + a, y, c + b), .034, .085, (skin, steel)[k % 2], 'y', 10) for a in (-.045, .045) for b in (-.05, .05)]
def cases(x0, x1, y, h, z0, z1, k):   # 악기 케이스 · 악보철
    if k == 0: cushion((x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0 - .06, z1 - z0, .20, black, r=.04, crown=.006, K=16); box(-.05, .05, y + .09, y + .11, z1 - .002, z1 + .016, chrome, .003); [box(q * .22 - .02, q * .22 + .02, y + .08, y + .12, z1 - .004, z1 + .004, chrome) for q in (-1, 1)]
    elif k == 1: bookrow(x0, x1 - .30, y, h * .85, z0, z1, 31, [paper, kraft, navy, wine]); box(x1 - .27, x1, y, y + .14, z0, z1, wine, .01, 2); box(x1 - .16, x1 - .11, y + .06, y + .075, z1 - .002, z1 + .010, chrome)
    else: [box(x0 + q * .20, x0 + q * .20 + .17, y, y + .10 + .03 * (q % 2), z0, z1, (black, navy, moss, kraft)[q], .006) for q in range(4)]
def artsup(x0, x1, y, h, z0, z1, k):   # 물감 상자 · 붓통 · 종이 묶음
    c = z1 - .08
    if k == 0: [box(x0 + .02, x1 - .32, y + q * .035, y + q * .035 + .031, z0, z1, (paper, kraft, paper)[q % 3], skip='B') for q in range(5)]; box(x1 - .28, x1 - .02, y, y + .15, z0, z1, kraft, .004)
    elif k == 1:
        for i in range(7): x = x0 + .06 + i * .11; m = (red, yel, blue, green, orange, white, black)[i]; disc((x, y, c), .036, .11, white, 'y', 10); disc((x, y + .11, c), .038, .02, m, 'y', 10); disc((x, y, c - .12), .036, .11, m, 'y', 10)
    else:
        for i in range(3):
            x = x0 + .12 + i * .27; disc((x, y, c), .05, .12, (steel, kraft, moss)[i], 'y', 12)
            for q in range(6): a = q * 1.05; tube([(x + .02 * C(a), y + .02, c + .02 * S(a)), (x + .045 * C(a), y + .24, c + .045 * S(a))], .004, (birch, black, red)[q % 3], 4)
def GLR(): glasscab(birch, bottles)   # 시약장
def GLD(): glasscab(birch, dishes)    # 식기장
def GLI(): glasscab(birch, cases)     # 악기장
def GLA(): glasscab(birch, artsup)    # 미술 재료장
def GLM(): glasscab(wsteel, bottles, W=1.0, D=.44, H=1.9)   # 보건실 약품장
def LOWC():   # 낮은 나무 수납장 .90 × .40 × .90
    box(-.43, .43, 0, .07, -.17, .16, black); box(-.45, .45, .07, .875, -.20, .182, birch, .002, skip='N'); doors(-.446, .446, .085, .865, .182, 2, birch, 1, chrome, .15); box(-.45, .45, .875, .90, -.20, .205, birch, .003)
def counter(m, top, sink):   # 작업대 한 칸 .90 × .62 × .86
    box(-.43, .43, 0, .08, -.27, .24, black); box(-.45, .45, .08, .825, -.30, .272, m, .002, skip='NT'); doors(-.446, .446, .095, .815, .272, 2, m, 1, chrome, 0 if sink else .16)
    if sink: top_hole(-.45, .45, -.31, .31, .82, .86, (-.28, .28, -.14, .20), top, .003); basin(-.28, .28, .85, -.14, .20, .19); faucet(0, .86, -.21, 1, .30, .18)
    else: box(-.45, .45, .82, .86, -.31, .31, top, .003)
def SINKU(): counter(wsteel, steel, True)
def BASEU(): counter(wsteel, steel, False)
def SKEL():   # 인체 골격 모형 1.75 (바퀴 받침 · 걸이 봉)
    for q in range(5): a = 2 * math.pi * q / 5; tube([(0, .06, 0), (.21 * C(a), .045, .21 * S(a))], .012, black, 6); disc((.21 * C(a), 0, .21 * S(a)), .022, .04, black, 'y', 8)
    tube([(0, .05, -.07), (0, 1.70, -.07), (0, 1.74, -.03), (0, 1.735, 0)], .010, chrome, 8)
    def ball(c, r, m=bone, u=10, v=7, sc=(1, 1, 1)): grid(lambda a, b, s: (c[0] - r * sc[0] * S(b * math.pi) * C(a * 2 * math.pi), c[1] + r * sc[1] * C(b * math.pi), c[2] + r * sc[2] * S(b * math.pi) * S(a * 2 * math.pi)), u, v, m, flip=True)
    ball((0, 1.625, -.005), .080, u=16, v=11, sc=(.90, 1.08, 1.12)); box(-.045, .045, 1.535, 1.60, .02, .072, bone, .014, 2); prism([(-.02, 1.55), (.066, 1.522), (.070, 1.500), (.045, 1.492), (-.03, 1.525)], -.045, .045, bone)   # 머리뼈 · 위턱 · 아래턱
    for q in (-1, 1): ball((q * .030, 1.615, .072), .020, black, 8, 6, (1, 1, .5)); tube([(q * .062, 1.60, .055), (q * .074, 1.59, .02), (q * .070, 1.585, -.02)], .006, bone, 5)
    prism([(.080, 1.578), (.070, 1.598), (.078, 1.598)], -.010, .010, black); box(-.030, .030, 1.532, 1.546, .062, .0745, ivk); box(-.028, .028, 1.516, 1.530, .060, .0715, ivk)
    for k in range(20): y = 1.49 - k * .029; r = .013 + k * .0006; disc((0, y - .010, -.022 - .018 * S(k * .33)), r, .021, bone, 'y', 8); k > 5 and box(-.028, .028, y - .004, y + .004, -.030, -.018, bone)   # 척추
    for k in range(10):   # 갈비 (한 쌍씩 앞으로 감는다)
        y = 1.43 - k * .032; w = .075 + .055 * S(min(1, (k + 1) / 7) * HP); d = .085 + .02 * S(k / 9 * math.pi)
        for q in (-1, 1): e = 1. if k < 7 else .72; tube([(q * w * S(t * e * 2.75), y - .055 * t * e, -.030 + d * .55 * (1 - C(t * e * 2.75)) - .02) for t in [i / 7 for i in range(8)]], .0055, bone, 4, .7)
    box(-.014, .014, 1.20, 1.40, .056, .066, bone, .004)   # 복장뼈
    for q in (-1, 1):
        tube([(q * .012, 1.415, .055), (q * .08, 1.44, .035), (q * .165, 1.445, -.01)], .007, bone, 5); prism([(-.060, 1.43), (-.052, 1.43), (-.052, 1.28), (-.060, 1.30)], *sorted((q * .05, q * .135)), bone)   # 빗장뼈 · 어깨뼈
        ball((q * .175, 1.425, -.012), .020); tube([(q * .175, 1.42, -.012), (q * .19, 1.13, -.015)], .0105, bone, 6); ball((q * .19, 1.125, -.015), .017)
        tube([(q * .183, 1.12, -.01), (q * .195, .875, .025)], .0075, bone, 5); tube([(q * .20, 1.12, -.02), (q * .217, .878, .015)], .0068, bone, 5); box(q * .206 - .020, q * .206 + .020, .845, .875, .008, .034, bone, .006)
        for f in range(4): tube([(q * (.190 + f * .011), .85, .022), (q * (.186 + f * .013), .79, .030), (q * (.185 + f * .013), .725 + .008 * abs(f - 1.5), .040)], .0042, bone, 4)
        tube([(q * .19, .85, .03), (q * .172, .81, .045), (q * .170, .775, .052)], .0045, bone, 4)
        grid(lambda a, b, s: (q * (.022 + .092 * S(a * 2.0)) * (1 - .30 * b), 1.0 - .115 * b + .03 * C(a * 2) * (1 - b), s * .004 - .055 + .085 * a), 7, 4, bone, True, flip=q > 0)   # 골반 날개
        tube([(q * .055, .885, -.01), (q * .040, .850, .02), (q * .010, .875, .045)], .010, bone, 5); ball((q * .085, .915, .0), .023); tube([(q * .085, .915, 0), (q * .118, .905, 0), (q * .112, .86, 0), (q * .080, .51, .005)], .0130, bone, 7); ball((q * .080, .495, .005), .029, sc=(1.1, .8, 1)); ball((q * .080, .50, .036), .015)
        tube([(q * .076, .475, .003), (q * .078, .12, -.004)], .0115, bone, 7); tube([(q * .108, .465, -.008), (q * .102, .12, -.012)], .0062, bone, 5); box(q * .085 - .022, q * .085 + .022, .085, .125, -.045, .03, bone, .010)
        for f in range(5): tube([(q * (.070 + f * .009), .095, .025), (q * (.066 + f * .013), .080, .085), (q * (.064 + f * .015), .072, .135 - .008 * f)], .0052, bone, 4)
def PIANO():   # 업라이트 피아노 1.54 × .76 × 1.27 (건반 쪽 +z) — 뚜껑이 열린 채
    X = .75; Z0, Z = -.32, .27
    box(-X, X, .10, 1.24, Z0, Z - .05, lacq, .004, 2); box(-X - .02, X + .02, 1.24, 1.27, Z0 - .01, Z, lacq, .006, 2)
    for a, b in ((-X, -X + .055), (X - .055, X)):
        box(a, b, 0, .70, Z0, Z + .02, lacq, .004); prism([(Z - .06, .70), (Z + .155, .70), (Z + .160, .78), (Z + .10, .84), (Z - .02, .92), (Z - .06, 1.0)], a, b, lacq); tube([((a + b) / 2, .05, Z + .12), ((a + b) / 2, .66, Z + .12)], .024, lacq, 10); box(a - .004, b + .004, 0, .055, Z0, Z + .16, lacq, .006, 2)
    box(-X + .05, X - .05, .02, .12, Z0 + .02, Z - .03, lacq); box(-X + .07, X - .07, .16, .64, Z - .056, Z - .040, lacq, .006, 2)   # 아래 앞판
    box(-X + .05, X - .05, .655, .735, Z - .06, Z + .155, lacq, .004); box(-X + .055, X - .055, .735, .748, Z - .05, Z + .15, felt)
    W = (2 * X - .13) / 52; x0 = -X + .065
    for k in range(52):
        x = x0 + k * W; box(x + .0006, x + W - .0006, .742, .772, Z - .02, Z + .132, ivk, skip='B')
        if k < 51 and (k + 5) % 7 not in (2, 6): box(x + W - .0055, x + W + .0055, .770, .784, Z - .02, Z + .075, lacq, skip='B')
    box(-X + .055, X - .055, .765, .80, Z - .035, Z - .018, wine)
    n = len(PARTS); box(-X + .058, X - .058, 0, .20, 0, .014, lacq, .003); tube([(-X + .058, .20, .007), (X - .058, .20, .007)], .010, lacq, 6); move(n, 0, .80, Z - .022, -.28)   # 젖힌 건반 뚜껑
    box(-X + .06, X - .06, 1.01, 1.225, Z - .056, Z - .044, lacq, .005, 2); box(-.36, .36, 1.005, 1.018, Z - .05, Z + .012, lacq, .003)   # 위 앞판 · 보면대 턱
    n = len(PARTS); score(.115, .105, .285); move(n, 0, 1.018, Z - .002, -.16)
    for q in (-1, 0, 1): tube([(q * .075, .045, Z - .05), (q * .075, .045, Z + .06), (q * .075, .038, Z + .10)], .011, brass, 6, .5)
    for q in (-1, 1): disc((q * .60, 1.12, Z - .044), .014, .004, brass, seg=10)
def score(c, w, h, z=0):   # 펼친 악보 두 쪽 (오선만)
    for q in (-1, 1):
        box(q * c - w, q * c + w, 0, h, z, z + .002, paper)
        for r in range(5):
            for l in range(5): y = h * .13 + r * h * .16 + l * .005; box(q * c - w * .82, q * c + w * .82, y, y + .0008, z + .002, z + .0026, black, skip='NTBWE')
def BENCHP():   # 피아노 의자 .62 × .34 × .48
    cushion(0, .40, 0, .62, .34, .075, leath, r=.028, crown=.010); box(-.29, .29, .345, .405, -.15, .15, lacq, .003); legs(.265, .13, .35, .020, lacq)
def MSTD():   # 접이식 보면대 1.2
    for q in range(3): a = 2 * math.pi * q / 3 + HP; tube([(0, .26, 0), (.24 * C(a), .012, .24 * S(a))], .007, black, 5); disc((.24 * C(a), 0, .24 * S(a)), .010, .016, rubber, 'y', 6); tube([(0, .12, 0), (.14 * C(a), .115, .14 * S(a))], .004, black, 4)
    tube([(0, .10, 0), (0, .70, 0)], .011, black, 8); tube([(0, .70, 0), (0, 1.08, 0)], .007, chrome, 8); disc((0, .69, 0), .015, .03, black, 'y', 8)
    n = len(PARTS); box(-.24, .24, 0, .32, -.004, .002, black, .002); box(-.24, .24, -.004, .006, -.004, .045, black, .002); score(.108, .104, .29, .003); move(n, 0, 1.02, .02, -.38)
def MSTT():   # 책상 위 악보 받침 .40
    n = len(PARTS); box(-.20, .20, 0, .26, -.004, .002, black, .002); box(-.20, .20, -.004, .006, -.004, .035, black, .002); score(.092, .090, .245, .003); move(n, 0, .004, 0, -.42); tube([(0, .16, -.075), (0, .004, -.15)], .004, black, 4); box(-.14, .14, 0, .006, -.155, -.143, black)
def FCART():   # 접이식 의자 적재대 1.16 × .66 × 1.18 : 철제 카트에 접힌 의자 10
    for z in (-.28, .28): box(-.56, .56, .10, .135, z - .018, z + .018, grey, .003)
    for x in (-.55, .55): box(x - .018, x + .018, .10, .135, -.28, .28, grey, .003); tube([(x, .13, -.27), (x, 1.14, -.27), (x, 1.18, -.23), (x, 1.18, .23), (x, 1.14, .27), (x, .13, .27)], .014, grey, 6); [disc((x * .93 - .012, .045, z), .045, .024, rubber, 'x', 10) for z in (-.24, .24)]
    for k in range(10):
        x = -.46 + k * .102
        def ch():
            for z in (-.20, .20): tube([(x, .14, z), (x + .012, 1.05, z)], .011, chrome, 5)
            tube([(x + .012, 1.05, -.20), (x + .013, 1.075, 0), (x + .012, 1.05, .20)], .011, chrome, 5); box(x - .004, x + .018, .80, 1.02, -.185, .185, navy, .005); box(x + .018, x + .044, .36, .74, -.18, .18, navy, .006); tube([(x + .035, .30, -.215), (x + .035, .30, .215)], .008, chrome, 5)
        group(ch, (0, 0, -.045), (x, .14, 0))
def drum(c, r, h, shell, axis='y', lug=6):
    ax = 1 if axis == 'y' else 2; disc(c, r, h, shell, axis, 20)
    for q in (0, 1): e = list(c); e[ax] += q * h - .010; disc(tuple(e), r + .006, .020, chrome, axis, 20); e = list(c); e[ax] += h + .0105 if q else -.0125; disc(tuple(e), r - .008, .002, skin, axis, 20)
    for k in range(lug):
        a = 2 * math.pi * k / lug; u, v = (r + .009) * C(a), (r + .009) * S(a); tube([(c[0] + u, c[1], c[2] + v), (c[0] + u, c[1] + h, c[2] + v)] if axis == 'y' else [(c[0] + u, c[1] + v, c[2]), (c[0] + u, c[1] + v, c[2] + h)], .004, chrome, 4)
def tripod(x, z, h, r=.20): [tube([(x, .24, z), (x + r * C(a), .010, z + r * S(a))], .007, chrome, 5) for a in (HP, HP + 2.094, HP + 4.189)]; tube([(x, .10, z), (x, h, z)], .009, chrome, 6)
def DRUMS():   # 음악실 타악기 1.95 × .66 : 팀파니 · 큰북 · 작은북 (x 로 나란히)
    x = -.62; grid(lambda u, v, s: (x - .30 * S(v * HP) * C(u * 2 * math.pi), .30 + .36 * (1 - C(v * HP)), .30 * S(v * HP) * S(u * 2 * math.pi)), 20, 7, copper); disc((x, .655, 0), .312, .022, chrome, 'y', 24); disc((x, .678, 0), .295, .003, skin, 'y', 24)
    for q in range(4): a = HP * q + .78; tube([(x + .30 * C(a), .65, .30 * S(a)), (x + .27 * C(a), .25, .27 * S(a)), (x + .22 * C(a), .03, .22 * S(a))], .011, black, 5); disc((x + .22 * C(a), 0, .22 * S(a)), .024, .05, black, 'y', 8)
    drum((.03, .40, -.14), .30, .28, wine, 'z', 8); [tube([(.03 + q * .26, .02, -.20), (.03 + q * .16, .17, 0), (.03 + q * .26, .02, .20)], .010, black, 5) for q in (-1, 1)]
    tripod(.66, 0, .60); drum((.66, .60, 0), .18, .14, chrome); [tube([(.52 + q * .02, .756, -.06 + q * .05), (.80 + q * .02, .760, .05 + q * .04)], .006, birch, 5) for q in (0, 1)]
def DSET():   # 밴드부 드럼 세트 1.6 × 1.2 (연주자 -z, 관객 +z)
    drum((0, .29, -.18), .27, .38, wine, 'z', 8); [tube([(q * .20, .16, .14), (q * .34, .01, .20)], .008, chrome, 5) for q in (-1, 1)]
    for q in (-1, 1): drum((q * .17, .62, -.02), .145, .19, wine); tube([(0, .55, 0), (q * .17, .66, -.02)], .010, chrome, 5)
    drum((.52, .24, -.30), .20, .36, wine); [tube([(.52 + .21 * C(a), 0, -.30 + .21 * S(a)), (.52 + .21 * C(a), .45, -.30 + .21 * S(a))], .006, chrome, 5) for a in (.5, 2.6, 4.7)]
    tripod(-.38, -.42, .56, .17); drum((-.38, .56, -.42), .165, .13, chrome)
    for x, z, h, r in ((-.62, .10, 1.02, .21), (.55, .16, 1.08, .24), (-.72, -.42, .86, .175)):
        tripod(x, z, h + .03, .19); disc((x, h, z), r, .003, brass, 'y', 22); disc((x, h + .002, z), r * .32, .010, brass, 'y', 14); disc((x, h + .012, z), .012, .014, black, 'y', 6)
    disc((-.72, .835, -.42), .175, .003, brass, 'y', 22); tripod(-.02, -.72, .42, .18); cushion(-.02, .42, -.72, .32, .32, .08, leath, r=.03, crown=.006, K=16, ex=1)
def AMP():   # 기타 앰프 .58 × .46 × .63
    box(-.29, .29, .03, .60, -.24, .22, black, .012, 2); box(-.265, .265, .05, .46, .215, .226, cloth, .002); box(-.265, .265, .475, .575, .215, .228, silver, .002); disc((.235, .525, .227), .008, .006, red, seg=8)
    for k in range(6): disc((-.21 + k * .07, .525, .227), .013, .016, black, seg=10)
    tube([(-.10, .60, 0), (-.09, .635, 0), (.09, .635, 0), (.10, .60, 0)], .010, black, 6, .5); [box(a - .02, a + .02, 0, .035, b - .02, b + .02, rubber) for a in (-.25, .25) for b in (-.20, .18)]
def GTR():   # 전기기타 + 스탠드 (몸통은 tint 로 색)
    for q in (-1, 1): tube([(0, .30, -.10), (q * .15, .015, .06)], .008, black, 5); tube([(q * .02, .14, -.02), (q * .11, .13, .02), (q * .11, .16, .10)], .008, black, 5)
    tube([(0, .30, -.10), (0, .02, -.17)], .008, black, 5); tube([(0, .28, -.10), (0, .70, -.055)], .008, black, 5); n = len(PARTS)
    o = [(-.11, .0), (.0, -.02), (.12, .01), (.165, .09), (.145, .18), (.115, .23), (.140, .30), (.150, .37), (.115, .41), (.075, .385), (.050, .345), (-.045, .345), (-.070, .40), (-.115, .435), (-.150, .40), (-.145, .32), (-.115, .235), (-.140, .18), (-.160, .09)]
    cr = lambda a, b, c, d, t: .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3); L = len(o); o = [tuple(cr(o[i - 1][e], o[i][e], o[(i + 1) % L][e], o[(i + 2) % L][e], t) for e in (0, 1)) for i in range(L) for t in (0, .33, .67)]   # 몸통 윤곽을 둥글게
    bm = bmesh.new(); A, B = [[bm.verts.new(P(x, y, z)) for x, y in o] for z in (-.020, .020)]; bm.faces.new(A); bm.faces.new(B)
    for i in range(len(o)): bm.faces.new((A[i], A[(i + 1) % len(o)], B[(i + 1) % len(o)], B[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('g'); bm.to_mesh(me); bm.free(); add(me, pp)
    box(-.055, .075, .10, .30, .019, .023, white, .002); box(-.040, .040, .075, .095, .020, .034, chrome, .002)
    for y in (.135, .205, .275): box(-.036, .036, y, y + .022, .022, .030, black, .002)
    box(-.024, .024, .30, .97, .018, .036, birch, .003); box(-.023, .023, .30, .965, .036, .040, walnut); prism([(.012, .965), (.030, .965), (.012, 1.13), (-.002, 1.13)], -.035, .040, birch)
    for k in range(1, 18): y = .34 + .62 * (1 - .945 ** k) / .65; box(-.023, .023, y, y + .002, .0395, .0415, chrome, skip='N')
    for k in range(6): disc((-.036, .99 + k * .022, .010), .005, -.022, chrome, 'x', 5); x = -.0175 + k * .007; tube([(x, .085, .036), (x * .85, .97, .044)], .0008, chrome, 3)
    move(n, 0, .165, .055, -.12)
def MIC():   # 마이크 스탠드
    disc((0, 0, 0), .14, .022, black, 'y', 18); tube([(0, .02, 0), (0, 1.0, 0)], .010, black, 8); tube([(0, 1.0, 0), (0, 1.48, 0)], .007, chrome, 8); disc((0, .985, 0), .015, .04, black, 'y', 8); tube([(0, 1.47, -.02), (0, 1.50, .05), (0, 1.515, .09)], .013, black, 8); tube([(0, 1.515, .09), (0, 1.522, .115), (0, 1.530, .145)], .024, silver, 10); tube([(0, 1.47, -.03), (.03, 1.1, -.03), (-.02, .5, -.02), (.03, .02, -.05), (.10, .006, -.16)], .003, black, 4)
def ARTT():   # 미술 작업대 1.20 × 1.80 × .75 : 물감 얼룩진 자작 상판 · 철제 틀
    box(-.60, .60, .712, .75, -.90, .90, birch, .004, 2); legs(.54, .84, .712, .020, grey); [box(x - .015, x + .015, .655, .712, -.84, .84, grey) for x in (-.54, .54)]; [box(-.54, .54, .655, .712, z - .015, z + .015, grey) for z in (-.84, .84)]; box(-.012, .012, .13, .16, -.84, .84, grey); [box(-.54, .54, .13, .16, z - .012, z + .012, grey) for z in (-.84, .84)]
    R = random.Random(5); K = (red, blue, yel, green, white, orange, navy, black)
    for k in range(34):
        x, z, r, e = R.uniform(-.55, .55), R.uniform(-.84, .84), R.uniform(.004, .024), R.uniform(.7, 1.9); o = disc((x, .7494, z), r, .0012, K[k % 8], 'y', 7)
        for v in o.data.vertices: v.co.x = x + (v.co.x - x) * e
    box(-.05, .48, .7502, .7512, -.55, -.16, paper); box(-.40, .02, .7502, .7508, .20, .62, kraft)
def DRYR():   # 그림 건조대 .56 × .70 × 1.50
    for x in (-.27, .27):
        for z in (-.33, .33): tube([(x, .05, z), (x, 1.46, z)], .010, steel, 6); disc((x - .008, .028, z), .028, .016, rubber, 'x', 8)
    [tube([(-.27, y, z), (.27, y, z)], .008, steel, 5) for y in (.08, 1.46) for z in (-.33, .33)]; [tube([(x, y, -.33), (x, y, .33)], .008, steel, 5) for y in (.08, 1.46) for x in (-.27, .27)]
    for k in range(10):
        y = .18 + k * .125; [tube([(-.26, y, z), (.26, y, z)], .0035, steel, 3) for z in (-.32, -.16, 0, .16, .32)]; [tube([(x, y, -.33), (x, y, .33)], .0045, steel, 3) for x in (-.26, .26)]
        if k % 3 != 2: box(-.22, .22, y + .004, y + .006, -.29, .29, paper); box(-.15, .12, y + .006, y + .0066, -.20, .10, (red, blue, yel, green, orange, navy, wine)[k % 7], skip='B')
def PCD():   # 컴퓨터실 책상 1.00 × .70 × .72 (앉는 쪽 +z) : 상판 · 철제 다리 · 가림판 · 본체 받침
    box(-.50, .50, .69, .72, -.35, .35, birch, .003, 2); box(-.5006, .5006, .696, .714, .33, .3508, black, .002, skip='N')
    for x in (-.46, .46): [box(x - .018, x + .018, .012, .69, z - .018, z + .018, grey, .002) for z in (-.30, .30)]; box(x - .014, x + .014, .05, .08, -.30, .30, grey); box(x - .014, x + .014, .645, .69, -.30, .30, grey); [box(x - .021, x + .021, 0, .015, z - .021, z + .021, rubber) for z in (-.30, .30)]
    box(-.45, .45, .32, .69, -.335, -.320, birch, .002); disc((.36, .719, -.27), .028, .003, black, 'y', 12); box(-.445, -.20, .085, .10, -.28, .20, grey, .002)
    n = len(PARTS); SK.TOWER(0, 0); move(n, -.325, .10, -.04)
def WDESK():   # 교사용 나무 책상 1.60 × .70 × .75 (앉는 쪽 +z) : 양쪽 서랍장 · 가림판
    box(-.80, .80, .72, .75, -.35, .35, oak, .004, 2)
    for q in (-1, 1):
        a, b = sorted((q * .78, q * .37)); box(a + .01, b - .01, 0, .05, -.31, .28, black); box(a, b, .045, .72, -.32, .315, oak, .002, skip='T'); lock(b - .05, .67, .331)
        for y, Y in ((.06, .30), (.305, .51), (.515, .705)): panel(a + .004, b - .004, y, Y, .331, oak, .016); handle((a + b) / 2 - .05, (a + b) / 2 + .05, (y + Y) / 2 + .02, .331)
    box(-.37, .37, .22, .72, -.32, -.30, oak, .002); box(-.37, .37, .655, .72, .27, .29, oak)
def WBEN():   # 기술실 작업대 2.20 × 1.10 × .82 : 두꺼운 집성목 상판 · 바이스 2 · 하부 선반
    box(-1.10, 1.10, .75, .82, -.55, .55, birch, .006, 2); [box(x - .04, x + .04, 0, .75, z - .04, z + .04, birch, .003) for x in (-1.0, 1.0) for z in (-.45, .45)]; [box(-1.0, 1.0, .62, .74, z - .018, z + .018, birch) for z in (-.45, .45)]; [box(x - .018, x + .018, .62, .74, -.45, .45, birch) for x in (-1.0, 1.0)]; box(-1.02, 1.02, .14, .165, -.47, .47, birch, .002)
    for k in range(1, 9): box(-1.095 + k * .2435, -1.0935 + k * .2435, .8195, .8206, -.545, .545, walnut, skip='NB')
    for q in (-1, 1):   # 바이스 (앞 턱 · 나사 · 손잡이) — -z 쪽 모서리
        x = q * .85; box(x - .10, x + .10, .70, .815, -.575, -.545, black, .004); box(x - .10, x + .10, .71, .835, -.665, -.635, navy, .006, 2); box(x - .085, x + .085, .722, .828, -.637, -.628, birch); [tube([(x + e, .745, -.55), (x + e, .745, -.70)], .010, chrome, 8) for e in (-.06, .06)]; tube([(x, .765, -.55), (x, .765, -.73)], .013, steel, 8); tube([(x - .11, .765, -.722), (x + .11, .765, -.722)], .007, chrome, 6); [disc((x + e * .11 - .006, .765, -.722), .011, .012, chrome, 'x', 7) for e in (-1, 1)]
    box(-.55, -.10, .166, .30, -.30, .20, moss, .006, 2); tube([(-.40, .30, -.05), (-.40, .335, -.05), (-.25, .335, -.05), (-.25, .30, -.05)], .008, chrome, 5); [box(.10 + k * .03, .85 - k * .04, .166 + k * .025, .189 + k * .025, -.30, -.10 + k * .05, birch) for k in range(4)]
    box(-.25, .20, .821, .845, -.12, .10, kraft, .002); tube([(.32, .832, .05), (.60, .832, .14)], .013, wood, 7); box(.585, .625, .822, .848, .085, .205, steel, .003); disc((-.70, .821, .20), .05, .10, steel, 'y', 12); [tube([(-.70, .84, .20), (-.70 + .05 * C(k * 1.3), 1.02, .20 + .05 * S(k * 1.3))], .005, (red, yel, black, birch)[k], 5) for k in range(4)]
def DRLP():   # 탁상 드릴 프레스 (바닥형) .46 × .56 × 1.62
    box(-.22, .22, 0, .05, -.26, .26, grey, .008, 2); disc((0, .05, -.12), .042, 1.45, steel, 'y', 14); box(-.18, .18, .76, .79, -.04, .26, steel, .004); box(-.05, .05, .70, .84, -.18, .0, grey, .006); [box(-.14 + k * .09, -.12 + k * .09, .7895, .7908, .0, .24, black, skip='B') for k in range(4)]
    box(-.13, .13, 1.24, 1.52, -.20, .22, moss, .02, 2); box(-.14, .14, 1.50, 1.62, -.30, .20, moss, .02, 2); disc((0, 1.31, .22), .045, .012, black, seg=14); disc((0, 1.10, .11), .030, .14, chrome, 'y', 12); disc((0, 1.04, .11), .018, .06, black, 'y', 10); tube([(0, 1.05, .11), (0, .93, .11)], .005, steel, 5)
    for k in range(3): a = 2.09 * k + .4; tube([(.13, 1.33, .08), (.17, 1.33 + .16 * S(a), .08 + .16 * C(a))], .006, chrome, 5); disc((.155, 1.33 + .16 * S(a), .08 + .16 * C(a)), .015, .03, black, 'x', 8)
    disc((.06, 1.44, .22), .014, .008, red, seg=10); disc((-.06, 1.44, .22), .014, .008, green, seg=10); box(-.09, .09, 1.30, 1.44, -.36, -.20, black, .01, 2)
def rangetop(x, y, z):   # 4구 가스레인지 (매립)
    box(x - .31, x + .31, y - .002, y + .012, z - .27, z + .27, steel, .004)
    for a in (x - .15, x + .15):
        for b in (z - .125, z + .125):
            disc((a, y + .012, b), .045, .008, black, 'y', 12); disc((a, y + .020, b), .026, .008, brass, 'y', 10); box(a - .095, a + .095, y + .030, y + .037, b - .004, b + .004, black); box(a - .004, a + .004, y + .030, y + .037, b - .095, b + .095, black)
            for p in (-1, 1): box(a + p * .09 - .005, a + p * .09 + .005, y + .010, y + .034, b - .005, b + .005, black, skip='B'); box(a - .005, a + .005, y + .010, y + .034, b + p * .09 - .005, b + p * .09 + .005, black, skip='B')
def cook(W, Z=.45):   # 조리 실습대: 왼쪽 레인지 · 오른쪽 개수대 · 흰 하부장
    X = W / 2 - .02; box(-X + .03, X - .03, 0, .08, -Z + .04, Z - .04, black); box(-X, X, .08, .812, -Z, Z - .016, wsteel, .002, skip='NT'); n = max(2, round(W / .46)); doors(-X + .004, X - .004, .095, .72, Z - .016, n, wsteel); box(-X + .004, X - .004, .728, .81, Z - .018, Z, steel, .003)
    doors(-X + .004, X - .004, .095, .80, Z - .002, n, wsteel, -1); top_hole(-W / 2, W / 2, -Z - .02, Z + .02, .81, .85, (W / 4 - .23, W / 4 + .23, -.20, .20), steel, .003); basin(W / 4 - .23, W / 4 + .23, .84, -.20, .20, .18); faucet(W / 4, .85, -.29, 1, .30, .20); rangetop(-W / 4, .85, 0)
    for k in range(4): x = -W / 4 - .21 + k * .14; disc((x, .769, Z), .019, .018, black, seg=12); box(x - .0015, x + .0015, .770, .786, Z + .018, Z + .0195, white, skip='N')
def COOK(): cook(1.84)
def COOKD(): cook(2.44)
def HOOD():   # 환기 후드 .90 × .70 × .78 (원점 = 갓 밑면 가운데)
    for a in ((-.45, .45, 0, .06, .335, .35), (-.45, .45, 0, .06, -.35, -.335), (-.45, -.435, 0, .06, -.335, .335), (.435, .45, 0, .06, -.335, .335)): box(*a, steel, .002)
    for q in (-1, 1): prism([(q * .13, .28), (q * .35, .06), (q * .345, .055), (q * .125, .275)], -.45, .45, steel)
    n = len(PARTS)
    for o in PARTS[n - 2:]:
        for v in o.data.vertices: v.co.x *= .15 / .45 if v.co.z > .2 else 1
    for q in (-1, 1): bm = bmesh.new(); v = [bm.verts.new(P(*p)) for p in ((q * .45, .06, -.35), (q * .45, .06, .35), (q * .15, .28, .13), (q * .15, .28, -.13))]; bm.faces.new(v if q < 0 else v[::-1]); me = bpy.data.meshes.new('h'); bm.to_mesh(me); bm.free(); add(me, steel)
    box(-.15, .15, .28, .78, -.13, .13, steel, .002, skip='T'); box(-.435, .435, .012, .020, -.335, .335, black); [box(-.40 + k * .205, -.215 + k * .205, .004, .012, -.30, .30, steel, .002) for k in range(4)]; box(-.10, .10, .018, .042, .349, .356, black, .002); [disc((-.06 + k * .04, .030, .355), .007, .004, (white, white, red)[k], seg=8) for k in range(3)]; [disc((q * .30, .002, -.20), .04, .003, white, 'y', 12) for q in (-1, 1)]
def MWV():   # 전자레인지 .52 × .40 × .31
    box(-.26, .26, .012, .31, -.20, .185, putty, .008, 2); box(-.255, .125, .02, .302, .184, .204, putty, .004); box(-.205, .075, .065, .262, .2035, .2065, gloss, skip='N'); box(.13, .255, .02, .302, .184, .200, putty, .004); box(.145, .24, .245, .280, .1995, .2025, gloss, skip='N'); [box(.147 + c * .033, .173 + c * .033, .110 + r * .031, .133 + r * .031, .1995, .203, white, .001, skip='N') for r in range(4) for c in range(3)]
    box(.147, .238, .045, .080, .1995, .204, putty, .002); tube([(.105, .07, .203), (.105, .07, .228), (.105, .255, .228), (.105, .255, .203)], .006, chrome, 6); [disc((x, 0, z), .014, .014, rubber, 'y', 6) for x in (-.21, .21) for z in (-.15, .14)]
KIT = dict(LABT=(LABT, 1024), LABD=(LABD, 1024), STOOL=(STOOL, 256), GLR=(GLR, 512), GLD=(GLD, 512), GLI=(GLI, 512), GLA=(GLA, 512), GLM=(GLM, 512), LOWC=(LOWC, 512), SINKU=(SINKU, 512), BASEU=(BASEU, 512), SKEL=(SKEL, 512), PIANO=(PIANO, 1024), BENCHP=(BENCHP, 256), MSTD=(MSTD, 256), MSTT=(MSTT, 256), FCART=(FCART, 512), DRUMS=(DRUMS, 512), DSET=(DSET, 512), AMP=(AMP, 256), GTR=(GTR, 512), MIC=(MIC, 256), ARTT=(ARTT, 1024), DRYR=(DRYR, 512), PCD=(PCD, 512), WDESK=(WDESK, 512), WBEN=(WBEN, 1024), DRLP=(DRLP, 512), COOK=(COOK, 1024), COOKD=(COOKD, 1024), HOOD=(HOOD, 512), MWV=(MWV, 256))
if __name__ == '__main__': run_kit(KIT, 'RM')
