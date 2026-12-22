# 교실 · 특별실 가구 (2008년 한국 고등학교) → assets/models/room/SM_RM_*.glb
#   blender -b --factory-startup --python tools/tex/room_kit.py -- <출력 폴더> [미리보기 앞이름 또는 -] [이름,이름] [fast]
#   좌표: x, y(위), z = 게임 로컬 (m) · 정면 +z (문 · 서랍 · 화면 쪽) · 원점 = 밑면 가운데 (벽걸이는 벽 쪽 가운데). 재질 · 도형은 staff_kit 과 함께 쓴다. 상표 · 글씨 없음.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kitlib import *
from kitlib import P, PARTS, MATS
import staff_kit as SK
from staff_kit import *
from staff_kit import LIN, HP, painted
GLASS = SK.GLASS; GLASS.name = 'MI_RM_GLASS'
varn = mat('varn', (.235, .115, .050), .38, var=.07, scale=3, wear=.4, wearcol=(.45, .28, .14), img='fac_oak_map.webp', size=.9, rot=(0, 0, HP), mean=.30, amt=.8, bump=.0003, dirt=.5)   # 짙은 니스 칠 교탁
locker = mat('locker', (.40, .425, .405), .48, .10, var=.05, wear=.65, wearcol=(.24, .19, .15), **painted)   # 회색 소부 도장 사물함 (모서리는 녹 · 벗겨짐)
lockin = mat('lockin', (.20, .215, .205), .6, .10, var=.06, wear=.3, **painted)
pp = mat('pp', (.80, .80, .80), .5, var=.05, scale=20, wear=.35, wearcol=(.95, .95, .95), dirt=.8)           # 색은 게임에서 곱한다 (분리수거함 3색)
curt = mat('curt', (.60, .53, .37), .95, var=.05, scale=4, wear=0, img=LIN, size=.20, mean=.38, amt=.6, bump=.0004, ao=.9)   # 누렇게 바랜 면 커튼
silver = mat('silver', (.42, .43, .45), .34, .55, var=.03, wear=.3)
blue = mat('blue', (.045, .12, .36), .5, var=.06, wear=.3); orange = mat('orange', (.62, .22, .04), .6, var=.06, wear=.2); mopc = mat('mopc', (.50, .47, .40), .97, var=.20, scale=60, wear=0); wood = mat('wood', (.50, .34, .19), .6, var=.10, scale=5, wear=.3, img='fac_oak_map.webp', size=.8, rot=(0, 0, HP), mean=.30, amt=.5)
def prism(pts, x0, x1, m, smooth=False):   # (z, y) 단면을 x 로 밀어 낸 판
    bm = bmesh.new(); A, B = [[bm.verts.new(P(x, y, z)) for z, y in pts] for x in (x0, x1)]; n = len(pts); bm.faces.new(A); bm.faces.new(B)
    for i in range(n): bm.faces.new((A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('q'); bm.to_mesh(me); bm.free(); return add(me, m, smooth=smooth)
def grid(fn, nu, nv, m, both=False, smooth=True, flip=False):   # fn(u, v) → (x, y, z) 곡면 (both: 뒷면도 · flip: v 가 아래로 갈 때)
    bm = bmesh.new()
    for s in ((1, -1) if both else (1,)):
        g = [[bm.verts.new(P(*fn(i / nu, j / nv, s))) for i in range(nu + 1)] for j in range(nv + 1)]
        for j in range(nv):
            for i in range(nu): q = (g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]); bm.faces.new(q if (s > 0) != flip else q[::-1])
        if s < 0:   # 뒷면은 1.5mm 띄운다 (앞면과 겹치면 구울 때 서로 그늘져 검은 격자가 생긴다)
            bm.normal_update(); [setattr(v, 'co', v.co + v.normal * .0015) for r in g for v in r]
    me = bpy.data.meshes.new('g'); bm.to_mesh(me); bm.free(); return add(me, m, smooth=smooth)
def shrink(o, y0, y1, k0, c=(0, 0)):   # 아래로 갈수록 좁아지게 (y0 에서 k0 배)
    for v in o.data.vertices: t = min(1, max(0, (v.co.z - y0) / (y1 - y0))); k = k0 + (1 - k0) * t; v.co.x = c[0] + (v.co.x - c[0]) * k; v.co.y = -c[1] + (v.co.y + c[1]) * k
    return o
def louver(x0, x1, y0, n, z, step=.016, m=None):
    for k in range(n): prism([(z - .001, y0 + k * step), (z + .004, y0 + k * step), (z - .001, y0 + k * step + .009)], x0, x1, m or black)
def panel(x0, x1, y0, y1, z, m, t=.016, inset=0, inner=None): box(x0, x1, y0, y1, z - t, z, m, .002); inset and box(x0 + inset, x1 - inset, y0 + inset, y1 - inset, z - .002, z + .004, inner or m, .003, skip='N')
def bookrow(x0, x1, y, hmax, z0, z1, seed, ms=None, fill=.95):   # 책 한 줄 (높이 · 두께 제각각 · 끝은 기울어진 책)
    R = random.Random(seed); x = x0; ms = ms or SPINE
    while x < x1 - .02:
        w = R.uniform(.014, .038); h = hmax * R.uniform(.72, 1); d = R.uniform(.72, .95) * (z1 - z0)
        if x + w > x1: break
        if R.random() < fill: box(x, x + w - .001, y, y + h, z1 - d, z1 - R.uniform(0, .012), ms[R.randrange(len(ms))], skip='BN'); R.random() < .35 and box(x + .001, x + w - .002, y + h * .62, y + h * .78, z1 - .012, z1 + .0006, paper, skip='BNWE')
        else: x += w
        x += w

# ── 1단계: 일반 교실 ──
def LECT():   # 교탁 .90 × .66 × 1.05 : 학생 쪽 판(+z) 이 막히고 교사 쪽(-z) 이 트인다 · 상판은 교사 쪽으로 낮다
    X, T = .45, .12; top = lambda z: 1.0 + z * math.tan(T)
    for q in (-1, 1): prism([(-.28, .06), (.305, .06), (.305, top(.305) - .02), (-.28, top(-.28) - .02)], *sorted((q * X, q * (X - .024))), varn)
    box(-X + .02, X - .02, .06, top(.30) - .02, .282, .304, varn)
    for a, b, c, d in ((-X, X, .06, .14), (-X, X, .93, 1.012), (-X, -X + .075, .14, .93), (X - .075, X, .14, .93), (-.035, .035, .14, .93)): box(a, b, c, d, .300, .320, varn, .003)   # 앞판 틀
    for a, b in ((-X + .075, -.035), (.035, X - .075)): box(a + .02, b - .02, .165, .905, .302, .312, varn, .006)   # 도드라진 판
    box(-X - .006, X + .006, 0, .062, -.285, .326, black, .003)   # 굽도리
    box(-X + .02, X - .02, .06, .085, -.27, .29, varn); box(-X + .02, X - .02, .43, .452, -.26, .285, varn)   # 바닥 · 선반
    box(-X + .024, X - .024, .775, .79, -.27, .285, varn); box(-X + .026, -.012, .795, .925, -.292, -.274, varn, .003); box(.012, X - .026, .795, .925, -.292, -.274, varn, .003); box(-.012, .012, .79, .94, -.28, .28, varn)
    for c in (-.22, .22): tube([(c + .045, .865, -.291), (c + .045, .865, -.314), (c - .045, .865, -.314), (c - .045, .865, -.291)], .005, chrome, 6); disc((c - .15, .885, -.2915), .008, -.004, chrome, seg=8)
    o = box(-X - .03, X + .03, .98, 1.018, -.335, .335, varn, .006, 2); turn(o, (-T, 0, 0), (0, 1.0, 0))
    o = box(-X - .02, X + .02, 1.016, 1.030, -.333, -.318, varn, .003); turn(o, (-T, 0, 0), (0, 1.0, 0))   # 책 흘림 막이 턱
    bookrow(-.36, -.08, .453, .25, -.24, .02, 5); box(.10, .36, .453, .475, -.22, .10, navy); box(.11, .35, .475, .492, -.21, .09, paper); box(.05, .30, .086, .24, -.20, .10, kraft, .004)   # 선반 안 교과서 · 유인물 · 상자
def LDRW():   # 교탁 서랍 (원점 = 앞판 앞면 가운데 밑면, 빼는 쪽 +z): 왼쪽 칸 .41 × .13
    x = .206; box(-x, x, 0, .13, -.018, .001, varn, .003); handle(-.045, .045, .07, .001, .005, .022); disc((.15, .09, 0), .008, .004, chrome, seg=8)
    for a, b in ((-x + .008, -x + .018), (x - .018, x - .008)): box(a, b, .01, .11, -.30, -.018, wood)
    box(-x + .008, x - .008, .008, .014, -.30, -.018, wood); box(-x + .008, x - .008, .01, .11, -.30, -.29, wood)
    box(-.17, -.05, .014, .045, -.12, -.04, yel, .002)   # 분필갑
    for k in range(7): tube([(-.16 + k * .014, .05, -.115), (-.16 + k * .014, .05, -.045)], .005, (paper, paper, pink, paper, yel, paper, paper)[k], 6)
    for k, m in enumerate((red, navy, red)): tube([(.0 + k * .014, .02, -.20), (.012 + k * .014, .02, -.06)], .005, m, 6)
    box(-.16, .02, .014, .030, -.27, -.14, moss); box(-.155, .015, .030, .033, -.265, -.145, paper); box(.06, .17, .014, .020, -.27, -.10, paper); box(.075, .175, .020, .025, -.265, -.12, pink)   # 출석 묶음 · 쪽지
CW, LH = .35769, .40
def locker_door(x0, y0, seed, z=.196):   # 문짝 한 칸 (문 앞면 z + .014)
    a, b, c, d = x0 + .004, x0 + CW - .004, y0 + .004, y0 + LH - .004; box(a, b, c, d, z, z + .014, locker, .0025); f = z + .014; m = (a + b) / 2
    louver(m - .085, m + .085, d - .058, 3, f, .015); louver(m - .085, m + .085, c + .022, 3, f, .015)
    cx = x0 + CW * .455; cy = y0 + LH * .68; box(cx - .094, cx + .094, cy - .026, cy + .026, f - .001, f + .0016, chrome, skip='N'); box(cx - .086, cx + .086, cy - .0195, cy + .0195, f, f + .0024, paper, skip='N')
    hx = x0 + CW - .058; hy = y0 + LH * .5; box(hx - .017, hx + .017, hy - .052, hy + .052, f - .001, f + .004, chrome, skip='N'); box(hx - .009, hx + .009, hy - .010, hy + .040, f + .002, f + .020, black, skip='N')   # 손잡이 판
    if seed % 3 != 1: tube([(hx - .008, hy - .040, f + .008), (hx - .008, hy - .026, f + .010), (hx + .008, hy - .026, f + .010), (hx + .008, hy - .040, f + .008)], .0022, chrome, 3); box(hx - .014, hx + .014, hy - .064, hy - .038, f + .003, f + .013, (yel, black, chrome)[seed % 3 if seed % 2 else 0], skip='N')   # 자물쇠
def LOCK(hole=False):   # 철제 사물함 2열 × 3단 .715 × .42 × 1.20 (hole: 왼쪽 맨 위 칸이 열린 몸통)
    X, D = CW, .21
    box(-X, X, 0, .04, -D + .02, D - .03, black)
    if not hole: box(-X, X, .036, 1.187, -D, .197, locker, skip='NTB')
    else:
        box(0, X, .036, 1.187, -D, .197, locker, skip='NTB'); box(-X, 0, .036, .8, -D, .197, locker, skip='NTB'); box(-X, -X + .010, .8, 1.19, -D, .197, locker); box(-X + .010, 0, .80, 1.19, -D, -D + .008, lockin)
        box(-X + .010, 0, .8, .806, -D, .196, lockin); box(-.0012, 0, .8, 1.19, -D, .196, lockin)
        bookrow(-X + .02, -.17, .807, .265, -.17, .09, 11); box(-.155, -.02, .807, .835, -.16, .14, navy); box(-.150, -.025, .835, .855, -.15, .13, paper); box(-.15, -.03, .855, .885, -.14, .12, wine)   # 교과서 줄 · 공책 더미
        cushion(-.09, .886, -.02, .11, .20, .07, white, r=.02, crown=.012, K=14); box(-.128, -.052, .945, .955, -.03, .07, blue, .002)   # 실내화
    for c in range(2):
        for r in range(3):
            if hole and c == 0 and r == 2: continue
            locker_door(-X + c * CW, r * LH, c * 3 + r)
    box(-X, X, .0, .036, .15, .199, locker); box(-X, X, 1.186, 1.2, -D, .212, locker, .002)
def LOCKO(): LOCK(True)
def LOCKD():   # 사물함 문 (원점 = 왼쪽 경첩 · 문 뒷면 · 칸 밑면): 안쪽에 거울 · 사진 스티커 · 시간표
    n = len(PARTS); locker_door(0, 0, 1, 0)
    box(.02, CW - .03, .02, LH - .02, -.0015, .0005, lockin, skip='S'); box(.10, .22, .20, .33, -.004, -.001, chrome); box(.106, .214, .206, .324, -.0050, -.0035, gloss)   # 거울
    box(.09, .24, .06, .17, -.0032, -.001, paper); box(.055, .085, .24, .28, -.0032, -.001, pink); box(.25, .30, .24, .30, -.0032, -.001, yel); box(.24, .28, .10, .15, -.0032, -.001, blue)
def broom_body(X, H, D, hole):
    if not hole: box(-X, X, .06, H, -D, D - .018, grey, .003, skip='N')
    else:
        box(-X, -X + .012, .06, H, -D, D - .018, grey); box(X - .012, X, .06, H, -D, D - .018, grey); box(-X, X, H - .014, H, -D, D - .018, grey); box(-X, X, .06, .074, -D, D - .018, grey); box(-X + .012, X - .012, .07, H - .01, -D, -D + .008, lockin); box(-X + .012, -X + .0135, .07, H - .01, -D, D - .02, lockin); box(X - .0135, X - .012, .07, H - .01, -D, D - .02, lockin)
        box(-X + .012, X - .012, 1.40, 1.412, -D, D - .03, grey)
    box(-X + .02, X - .02, 0, .062, -D + .02, D - .035, black)
def broom_door(x0, x1, H, z, inside=False):
    box(x0, x1, .075, H - .012, z, z + .016, grey, .003, 2); f = z + .016; c = (x0 + x1) / 2
    louver(c - .11, c + .11, H - .16, 5, f, .017); louver(c - .11, c + .11, .15, 5, f, .017)
    for a, b, p, q in ((x0 + .035, x1 - .035, .40, .404), (x0 + .035, x1 - .035, 1.10, 1.104)): box(a, b, p, q, f - .001, f + .0012, black, skip='N')
    h = x1 - .05; box(h - .018, h + .018, .82, .98, f - .001, f + .004, chrome, .0015); tube([(h, .86, f + .002), (h, .86, f + .024), (h, .94, f + .024), (h, .94, f + .002)], .005, chrome, 6); disc((h, .835, f), .007, .006, chrome, seg=8)
def BROOM(): broom_body(.275, 1.75, .25, False); broom_door(-.271, .271, 1.75, .233)   # 철제 청소함 .55 × .50 × 1.75
def BROOMO():   # 속이 보이는 청소함: 빗자루 3 · 대걸레 · 양동이 · 쓰레받기 · 걸레 · 왁스통
    broom_body(.275, 1.75, .25, True)
    for k, (x, m, a) in enumerate(((-.17, green, .02), (-.06, red, -.03), (.05, green, .04))):
        def br():
            tube([(x, .30, -.12), (x, 1.28, -.12)], .011, (alu, wood, alu)[k], 6); o = box(x - .055, x + .055, .20, .31, -.145, -.095, m, .006); box(x - .07, x + .07, .085, .205, -.150, -.090, m, .008)
        group(br, (0, 0, a), (x, .1, -.12))
    def mop(): tube([(.16, .30, -.10), (.16, 1.34, -.10)], .012, wood, 6); box(.12, .20, .26, .31, -.125, -.075, alu, .003); [tube([(.125 + (k % 5) * .018, .28, -.12 + (k // 5) * .02), (.118 + (k % 5) * .021, .17, -.13 + (k // 5) * .035), (.11 + (k % 5) * .025, .085, -.135 + (k // 5) * .045)], .009, mopc, 4) for k in range(15)]
    group(mop, (0, 0, -.03), (.16, .1, -.1))
    o = tube([(-.10, .076, .09), (-.10, .30, .09)], .115, blue, 16); shrink(o, .076, .30, .8, (-.10, .09)); disc((-.10, .285, .09), .104, .017, black, 'y', 16); tube([(-.215, .285, .09), (-.20, .20, .19), (-.10, .165, .225), (0, .20, .19), (.015, .285, .09)], .003, chrome, 5)   # 양동이
    cushion(-.09, .285, .08, .15, .13, .045, mopc, r=.02, crown=.012, K=12)   # 걸친 걸레
    def pan(): box(.05, .23, .08, .30, .10, .108, red, .002); box(.05, .056, .08, .27, .10, .145, red); box(.224, .23, .08, .27, .10, .145, red); box(.05, .23, .08, .088, .10, .15, red); tube([(.14, .29, .104), (.14, .62, .104)], .009, red, 6)
    group(pan, (-.12, 0, 0), (.14, .08, .10))
    disc((-.15, 1.413, -.06), .055, .13, yel, 'y', 14); disc((-.15, 1.543, -.06), .030, .02, black, 'y', 10); box(-.03, .19, 1.413, 1.50, -.16, .10, mopc, .012, 2); box(.0, .16, 1.50, 1.56, -.14, .06, mopc, .012, 2)   # 왁스통 · 접은 걸레
def BROOMD():   # 청소함 문 (원점 = 왼쪽 경첩 · 문 뒷면 · 바닥)
    broom_door(.004, .546, 1.75, 0); box(.02, .53, .09, 1.72, -.0015, .0005, lockin, skip='S'); box(.14, .40, 1.05, 1.42, -.0035, -.001, paper)
    for k in range(6): box(.16, .38, 1.09 + k * .05, 1.094 + k * .05, -.0045, -.003, black)   # 청소 당번표 줄
    tube([(.12, .95, -.004), (.12, .95, -.03), (.12, .97, -.035)], .003, chrome, 5); cushion(.12, .73, -.02, .16, .03, .22, mopc, r=.012, crown=0, K=10)   # 걸어 둔 걸레
def BIN(flap=True):   # 교실 분리수거함 .42 × .37 × .66 (색은 tint)
    shrink(box(-.198, .198, .0, .60, -.178, .178, pp, .018, 2), 0, .60, .86); box(-.21, .21, .585, .625, -.19, .19, pp, .010, 2)
    prism([(-.182, .620), (.182, .620), (.120, .700), (-.182, .712)], -.202, .202, pp)
    q = [(.1825, .6215), (.1215, .7005)]; dz, dy = q[1][0] - q[0][0], q[1][1] - q[0][1]; nz, ny = dy, -dz; L = math.hypot(nz, ny); nz, ny = nz / L * .002, ny / L * .002
    prism([(q[0][0] + dz * .10 + nz, q[0][1] + dy * .10 + ny), (q[0][0] + dz * .10 + nz * 2, q[0][1] + dy * .10 + ny * 2), (q[0][0] + dz * .92 + nz * 2, q[0][1] + dy * .92 + ny * 2), (q[0][0] + dz * .92 + nz, q[0][1] + dy * .92 + ny)], -.165, .165, black)   # 투입구
def BINF():   # 스윙 뚜껑 (원점 = 위쪽 축): 아래로 늘어진 판
    box(-.158, .158, -.088, .004, -.004, .004, pp, .003); disc((-.166, 0, 0), .006, .332, pp, 'x', 8); box(-.05, .05, -.070, -.058, .003, .010, pp, .002)
def TV():   # 42인치 PDP .94 × .60 (원점 = 벽 · 화면 가운데)
    box(-.16, .16, -.13, .13, 0, .012, black, .002); box(-.10, .10, -.05, .05, .01, .165, black, .004); [box(s * .12 - .012, s * .12 + .012, -.12, .12, .15, .172, black) for s in (-1, 1)]
    def pn():
        box(-.42, .42, -.25, .25, .165, .190, black, .008, 2); box(-.47, .47, -.30, .30, .185, .245, black, .008, 2)
        box(-.435, .435, -.215, .275, .243, .2465, gloss, skip='N')
        for a, b, c, d in ((-.47, .47, .275, .30), (-.47, .47, -.30, -.215), (-.47, -.435, -.215, .275), (.435, .47, -.215, .275)): box(a, b, c, d, .243, .258, black, .003)
        box(-.44, .44, -.288, -.232, .2575, .260, silver, .001)   # 은색 스피커 띠
        for k in range(30):
            if abs(k - 14.5) > 4: box(-.425 + k * .029, -.415 + k * .029, -.282, -.238, .2595, .2606, black, skip='NTB')
        disc((.40, -.225, .257), .004, .0025, red, seg=6)
        for k in range(10): box(-.30, .30, -.20 + k * .042, -.196 + k * .042, .1645, .1655, rubber, skip='S')
    group(pn, (.10, 0, 0), (0, 0, .17)); tube([(.15, -.10, .10), (.16, -.30, .03), (.16, -.62, .008)], .006, black, 5)
def TDESK():   # 교사용 PC 받침 책상 .60 × .60 × .72 : 멜라민 상판 · 각파이프 다리 · 본체 선반 + 본체
    box(-.30, .30, .694, .72, -.30, .30, lam, .003, 2); box(-.3006, .3006, .699, .714, -.3006, .3006, black, .002, skip='TB')
    for x in (-.27, .27):
        for z in (-.27, .27): box(x - .0145, x + .0145, .012, .694, z - .0145, z + .0145, grey, .002); box(x - .018, x + .018, 0, .016, z - .018, z + .018, rubber)
        box(x - .012, x + .012, .10, .125, -.27, .27, grey); box(x - .012, x + .012, .655, .69, -.27, .27, grey)
    box(-.27, .27, .655, .69, -.280, -.262, grey); box(-.26, .26, .27, .655, -.276, -.262, lam, .002); box(-.28, .28, .122, .138, -.27, .27, lam, .002)
    def tw(): SK.TOWER(0, -.02)
    n = len(PARTS); tw()
    for o in PARTS[n:]: o.data.transform(__import__('mathutils').Matrix.Translation(P(-.10, .138, 0)))
    tube([(-.08, .30, -.19), (.10, .34, -.23), (.20, .55, -.25), (.10, .70, -.27)], .005, black, 5); box(.06, .24, .138, .175, -.20, -.14, white, .003)   # 배선 · 멀티탭
def LCD():   # 본체 없는 LCD 세트 (키보드는 왼쪽으로 조금)
    n = len(PARTS); PC(False)
    for o in PARTS[n:]:
        v = [q.co for q in o.data.vertices]; z = -sum(q.y for q in v) / len(v); x = sum(q.x for q in v) / len(v); y = max(q.z for q in v)
        if y < .06 and (z > .08 or x > .24): o.data.transform(__import__('mathutils').Matrix.Translation(P(-.11 if x < .24 else -.145, 0, 0)))
def CURT():   # 묶어 걷은 커튼 한 폭 .44 × 1.56 (원점 = 밑단 가운데): 주름 · 허리띠
    H = 1.555
    def w(v): return .22 - .135 * math.exp(-((v - .56) / .17) ** 2) - .02 * v + .035 * max(0, v - .7)
    def f(u, v, s): a = u * 2 * math.pi * 6; k = w(v) / .22; return ((u - .5) * 2 * w(v), H - v * H + .008 * math.sin(a) * v, s * .004 + (.026 + .012 * (1 - k)) * math.sin(a) * (.55 + .45 * k) + .035 * (1 - k) * math.sin(u * math.pi))
    grid(f, 30, 10, curt, True, flip=True); q = .44 * H; tube([(-.090, q - .02, .0), (-.06, q, .055), (0, q + .004, .074), (.06, q, .055), (.090, q - .02, 0), (.05, q - .015, -.045), (-.05, q - .015, -.045), (-.090, q - .02, 0)], .016, curt, 6, .5)
    for k in range(6): x = -.19 + k * .076; tube([(x, H - .004, 0), (x, H + .018, .004), (x, H + .022, 0)], .003, chrome, 4)
def AC():   # 벽걸이 에어컨 .90 × .30 × .22 (원점 = 벽 · 밑면 가운데)
    prism([(0, .02), (.10, 0), (.175, .012), (.212, .06), (.220, .13), (.214, .25), (.19, .29), (.0, .30)], -.45, .45, white, False); 
    prism([(.172, .010), (.213, .060), (.215, .066), (.170, .014)], -.40, .40, black); [prism([(.180 + k * .012, .018 + k * .017), (.196 + k * .012, .022 + k * .017), (.196 + k * .012, .026 + k * .017)], -.39, .39, white) for k in range(2)]
    box(-.44, .44, .098, .101, .2175, .2205, black, skip='N'); box(.27, .38, .145, .175, .215, .2215, gloss, .001); disc((.41, .16, .2165), .004, .004, green, seg=6)
    for k in range(14): box(-.42, .42, .2985, .3012, .02 + k * .011, .025 + k * .011, black, skip='B')
    for x in (-.449, .449): box(x - .002, x + .002, .05, .27, .05, .055, black)
KIT = dict(LECT=(LECT, 1024), LDRW=(LDRW, 256), LOCK=(LOCK, 1024), LOCKO=(LOCKO, 1024), LOCKD=(LOCKD, 512), BROOM=(BROOM, 512), BROOMO=(BROOMO, 512), BROOMD=(BROOMD, 512), BIN=(BIN, 512), BINF=(BINF, 256), TV=(TV, 512), TDESK=(TDESK, 512), LCD=(LCD, 512), CURT=(CURT, 512), AC=(AC, 512))
if __name__ == '__main__': run_kit(KIT, 'RM')
