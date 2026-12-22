# 본관 교무실 가구 · 사무기기 (2008년 한국 학교) → assets/models/staff/SM_STF_*.glb
#   blender -b --factory-startup --python tools/tex/staff_kit.py -- <출력 폴더> [미리보기 앞이름 또는 -] [이름,이름]
#   좌표: x, y(위), z = 게임 로컬 (m) · 정면 +z (앉는 쪽 · 문 쪽 · 화면 쪽) · 원점 = 밑면 가운데 (칸막이 POD 만 책상 윗면 가운데)
#   재질: assets/tex 의 CC0 실사 재질(참나무 · 호두 무늬목, 도장 철판, 가죽)과 rough_linen(CC0) 사진을 상자 투영해 색 · 거칠기 · 노멀로 굽는다. 상표 · 글씨 없음.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kitlib import *
from kitlib import P, PARTS, MATS
LIN = os.environ.get('STF_LINEN', 'bc_fabric_map.webp')   # 직물 사진 (rough_linen, Poly Haven CC0)
HP = math.pi / 2
oak = mat('oak', (.47, .30, .155), .42, var=.06, scale=3, wear=.3, img='fac_oak_map.webp', size=1.1, rot=(0, 0, HP), mean=.30, amt=.75, bump=.0003, ao=.5)
walnut = mat('walnut', (.115, .052, .026), .36, var=.08, scale=3, wear=.35, wearcol=(.30, .17, .09), img='fac_walnut_map.webp', size=1.2, rot=(0, 0, HP), mean=.09, amt=.7, bump=.0003)
lam = mat('lam', (.60, .585, .53), .38, var=.05, scale=14, wear=.2, dirt=.4)                              # 아이보리 멜라민 상판
painted = dict(img='greymetal_map.webp', size=1.6, mean=.16, amt=.16, bump=.0002, dirt=.9)
grey = mat('grey', (.335, .345, .335), .46, .12, var=.05, wear=.55, wearcol=(.50, .50, .48), **painted)     # 회색 소부 도장 철판
ivory = mat('ivory', (.56, .55, .485), .46, .10, var=.05, wear=.5, wearcol=(.42, .38, .30), **painted)      # 미색 도장 철제 캐비닛
white = mat('white', (.70, .705, .69), .34, var=.03, scale=6, wear=.25, dirt=.6)
steel = mat('steel', (.55, .56, .57), .30, .85, var=.05, wear=.3, img='cafe_steel_map.webp', size=.8, mean=.42, amt=.6)
chrome = mat('chrome', (.72, .72, .70), .22, .95, var=.04)
black = mat('black', (.024, .024, .026), .52, var=.12, scale=40, wear=.5, wearcol=(.10, .10, .10))          # 검은 ABS
gloss = mat('gloss', (.012, .013, .016), .10, var=.05, wear=0)                                              # 꺼진 화면
rubber = mat('rubber', (.03, .03, .03), .85, var=.15)
keys = mat('keys', (.045, .045, .048), .6, var=.10, scale=60, wear=.7, wearcol=(.16, .16, .16))
putty = mat('putty', (.52, .49, .41), .5, var=.05, wear=.35, wearcol=(.68, .65, .56))                       # 누렇게 바랜 아이보리 플라스틱
cloth = mat('cloth', (.030, .036, .062), .95, var=.10, scale=8, wear=.25, wearcol=(.10, .11, .15), img=LIN, size=.16, mean=.38, amt=1.4, bump=.0007, ao=.8)   # 남색 의자 천
pod = mat('pod', (.165, .215, .150), .95, var=.08, scale=6, wear=.1, img=LIN, size=.22, mean=.38, amt=1.2, bump=.0006, ao=.7)                               # 쑥색 칸막이 천
alu = mat('alu', (.56, .57, .58), .36, .85, var=.05, wear=.4)
paper = mat('paper', (.78, .76, .69), .92, var=.05, wear=0); yel = mat('yel', (.78, .62, .12), .9, var=.06, wear=0); pink = mat('pink', (.70, .30, .34), .9, var=.06, wear=0); red = mat('red', (.42, .03, .03), .45, var=.08)
green = mat('green', (.03, .30, .09), .4, var=.05); navy = mat('navy', (.028, .05, .14), .42, var=.10, scale=25, wear=.5); wine = mat('wine', (.18, .022, .028), .42, var=.10, scale=25, wear=.5); moss = mat('moss', (.03, .11, .06), .42, var=.10, scale=25, wear=.5); kraft = mat('kraft', (.46, .31, .16), .88, var=.10, scale=40)
SPINE = [navy, wine, black, moss, putty, kraft]
def group(fn, rot, pv):
    n = len(PARTS); fn()
    for o in PARTS[n:]: turn(o, rot, pv)
def handle(x0, x1, y, z, r=.0045, out=.024, m=None): tube([(x0, y, z - .002), (x0, y, z + out), (x1, y, z + out), (x1, y, z - .002)], r, m or chrome, 6)
def lock(x, y, z): disc((x, y, z - .001), .008, .005, chrome, seg=10); box(x - .001, x + .001, y - .004, y + .004, z + .003, z + .0045, black, skip='N')
def tag(x, y, z, w=.06, h=.022): box(x - w / 2 - .004, x + w / 2 + .004, y - h / 2 - .004, y + h / 2 + .004, z - .001, z + .0022, chrome, .001, skip='N'); box(x - w / 2, x + w / 2, y - h / 2, y + h / 2, z, z + .003, paper, skip='N')
def pedestal(x0, x1, y1, z0, z1, m, n=3, y0=.03):   # 서랍장: 몸통 + 앞으로 뜬 서랍 앞판 n + 손잡이 · 이름표 · 자물쇠
    box(x0, x1, y0, y1, z0, z1 - .018, m, .002); box(x0 + .012, x1 - .012, y0 + .01, y1 - .01, z1 - .02, z1 - .008, black, skip='N'); hs = [1, 1, 1.75] if n == 3 else [1] * n; H = y1 - y0 - .012; y = y1 - .006; cx = (x0 + x1) / 2
    for k in range(n):
        h = H * hs[k] / sum(hs); box(x0 + .003, x1 - .003, y - h + .004, y - .002, z1 - .018, z1, m, .003, 2); handle(cx - .055, cx + .055, y - min(h * .38, .07), z1); y -= h
        if k == n - 1: tag(cx, y + h - .135, z1)
    lock(x1 - .045, y1 - .045, z1)
    for x in (x0 + .04, x1 - .04):
        for z in (z0 + .05, z1 - .07): disc((x, 0, z), .018, y0 + .002, rubber, 'y', 8)

def DESK():   # 교사용 철제 책상 1.20 × .70 × .74 : 멜라민 상판(고무 띠) · 3단 서랍 · 옆판 다리 · 뒤 가림판 · 배선 구멍
    X, Z, H = .60, .35, .74
    box(-X, X, H - .026, H, -Z, Z, lam, .003, 2); box(-X - .0005, X + .0005, H - .021, H - .006, -Z - .0005, Z + .0005, black, .002, skip='TB')
    pedestal(-X + .02, -X + .43, H - .028, -Z + .03, Z - .02, grey)
    box(X - .045, X - .02, .03, H - .026, -Z + .03, Z - .05, grey, .003); box(X - .055, X - .012, .012, .04, -Z + .02, Z - .035, black, .004)
    for z in (-Z + .06, Z - .08): disc((X - .033, 0, z), .016, .014, rubber, 'y', 8)
    box(-X + .43, X - .045, .30, H - .026, -Z + .035, -Z + .050, grey, .002)
    for k in range(9): box(-.10 + k * .062, -.065 + k * .062, .56, .566, -Z + .0495, -Z + .0508, black, skip='N')   # 가림판 통풍 홈
    box(-X + .43, X - .045, H - .075, H - .026, Z - .075, Z - .055, grey, .002)   # 앞 보강대
    disc((X - .09, H - .001, -Z + .07), .030, .0035, black, 'y', 14); disc((X - .09, H + .002, -Z + .07), .012, .0012, rubber, 'y', 8)
def CHAIR():   # 사무용 회전의자: 천 좌판 · 등받이(뒤 플라스틱 껍질) · 팔걸이 · 가스통 · 5발 · 쌍바퀴 · 앉는 사람은 +z 를 본다
    for k in range(5):
        a = 2 * math.pi * k / 5 + HP; c, s = math.cos(a), math.sin(a); tube([(c * .03, .105, s * .03), (c * .16, .095, s * .16), (c * .275, .068, s * .275)], .021, black, 6, .75)
        x, z = c * .275, s * .275; disc((x, .045, z), .008, .026, chrome, 'y', 6)
        for q in (-1, 1): t = .013 * q; tube([(x - s * (t - .008), .026, z + c * (t - .008)), (x - s * (t + .008), .026, z + c * (t + .008))], .026, black, 8)
    disc((0, .085, 0), .034, .07, black, 'y', 12); disc((0, .15, 0), .026, .15, black, 'y', 12); disc((0, .29, 0), .014, .09, chrome, 'y', 10); box(-.09, .09, .375, .405, -.11, .10, black, .006); tube([(.08, .39, .02), (.19, .385, .03), (.225, .392, .03)], .006, black, 6)
    cushion(0, .400, .01, .48, .47, .030, black, r=.018, crown=0); cushion(0, .425, .01, .485, .475, .070, cloth, r=.032, crown=.010, K=20)
    tube([(0, .392, -.09), (0, .392, -.235), (0, .44, -.285), (0, .60, -.292), (0, .72, -.284)], .022, black, 8, .45)
    def back(): cushion(0, .74, -.262, .43, .40, .024, black, r=.02, crown=.006, K=16, rot=(-HP, 0, 0), pivot=(0, .74, -.262)); cushion(0, .74, -.262, .425, .395, .052, cloth, r=.024, crown=.012, K=20, rot=(HP, 0, 0), pivot=(0, .74, -.262))
    group(back, (-.11, 0, 0), (0, .62, -.26))
    for q in (-1, 1): tube([(q * .20, .40, .02), (q * .262, .41, .02), (q * .272, .47, .01), (q * .272, .625, -.01)], .013, black, 6, .7); cushion(q * .272, .622, .0, .052, .25, .026, black, r=.010, crown=.003, K=12)
def PC():   # 2008 보급형: 19인치 LCD · 키보드 · 마우스 · 책상 위 본체 (원점 = 모니터 받침 가운데, 화면 +z)
    cushion(0, 0, -.02, .23, .19, .016, black, r=.008, crown=.004, K=22, ex=.8); box(-.035, .035, .014, .17, -.055, -.030, black, .006)
    def lcd():
        box(-.205, .205, .085, .415, -.018, .016, black, .007, 2); box(-.150, .150, .13, .36, -.042, -.017, black, .012, 2); box(-.190, .190, .108, .398, .0135, .0168, gloss, skip='N')
        for a, b, c, d in ((-.205, .205, .398, .415), (-.205, .205, .085, .108), (-.205, -.190, .108, .398), (.190, .205, .108, .398)): box(a, b, c, d, .012, .022, black, .003)
        for k in range(4): box(.095 + k * .018, .107 + k * .018, .090, .0945, .0215, .0232, keys, .0006)
        for k in range(8): box(-.10 + k * .027, -.082 + k * .027, .335, .339, -.0432, -.0415, rubber, skip='S')
    group(lcd, (-.07, 0, 0), (0, .12, 0))
    x0, z0 = -.225, .155   # 키보드 .45 × .155
    box(x0, -x0, 0, .012, z0, z0 + .158, black, .004); box(x0, -x0, .008, .021, z0, z0 + .020, black, .004)
    rows = [(.024, [1] * 16), (.045, [1] * 13 + [2]), (.064, [1.5] + [1] * 12 + [1.5]), (.083, [1.8] + [1] * 11 + [2.2]), (.102, [2.3] + [1] * 10 + [2.7]), (.121, [1.4, 1.2, 1.2, 5.5, 1.2, 1.2, 1.3, 2])]
    for dz, ws in rows:
        x = x0 + .010; u = .298 / sum(ws)
        for w in ws: box(x + .001, x + u * w - .001, .010, .0195, z0 + dz, z0 + dz + .0165, keys, 0, skip='B'); x += u * w
        for k in range(3 if dz != .083 else 0):
            if dz == .102 and k != 1: continue
            box(.082 + k * .0187, .0995 + k * .0187, .010, .0195, z0 + dz, z0 + dz + .0165, keys, 0, skip='B')
        for k in range(4): box(.143 + k * .0187, .1605 + k * .0187, .010, .0195, z0 + dz, z0 + dz + .0165, keys, 0, skip='B')
    box(.27, .46, 0, .003, .145, .325, rubber, .001); cushion(.365, .003, .235, .058, .105, .028, black, r=.012, crown=.006, K=16, ex=.75); box(.361, .369, .030, .040, .195, .215, keys, .002); tube([(.365, .016, .185), (.35, .006, .13), (.28, .005, .06), (.20, .005, -.06)], .0022, black, 5)
    X0, X1, Y, Z0, Z1 = -.525, -.335, .43, -.166, .234   # 본체 .19 × .40 × .43
    box(X0, X1, .008, Y, Z0, Z1 - .02, grey, .003); box(X0 - .001, X1 + .001, .006, Y + .002, Z1 - .022, Z1, black, .006); c = (X0 + X1) / 2
    for y in (.365, .318): box(X0 + .02, X1 - .02, y, y + .041, Z1 - .002, Z1 + .003, black, .002); box(X1 - .05, X1 - .033, y + .006, y + .011, Z1 + .002, Z1 + .005, alu, .0008); box(X0 + .026, X1 - .06, y + .017, y + .0185, Z1 + .0025, Z1 + .0036, rubber)
    box(X0 + .035, X1 - .035, .275, .300, Z1 - .002, Z1 + .003, black, .002); box(X0 + .045, X1 - .045, .286, .289, Z1 + .002, Z1 + .004, rubber); disc((c, .225, Z1 - .001), .016, .006, alu, seg=14); disc((c, .190, Z1 - .001), .004, .002, green, seg=6)
    for k in range(2): box(c - .035 + k * .045, c - .010 + k * .045, .145, .152, Z1 - .0005, Z1 + .0012, rubber)
    for k in range(7): box(X0 + .035, X1 - .035, .035 + k * .013, .040 + k * .013, Z1 - .0005, Z1 + .0012, rubber)
    for x in (X0 + .025, X1 - .025):
        for z in (Z0 + .05, Z1 - .06): disc((x, 0, z), .012, .009, rubber, 'y', 8)
def PHONE():   # 사무용 전화기 (누렇게 바랜 아이보리) .19 × .21 : 쐐기 몸통 · 수화기 · 숫자판 12 · 단축 단추 · 꼬인 줄
    def body(): box(-.095, .095, .012, .040, -.105, .105, putty, .008, 2)
    group(body, (.13, 0, 0), (0, .012, .105)); box(-.085, .085, 0, .016, -.095, .100, black, .003); s = math.sin(.13); top = lambda z: .040 + (.105 - z) * s
    for r in range(4):
        for k in range(3): z = -.002 + r * .024; box(.000 + k * .027, .020 + k * .027, top(z + .008) - .006, top(z + .008) + .005, z, z + .017, white, .002, skip='B')
    for r in range(6): z = -.080 + r * .012; box(.065, .086, top(z) - .006, top(z) + .003, z, z + .008, black, .001, skip='B') if r > 0 else None
    box(-.002, .055, top(-.05) - .006, top(-.05) + .003, -.078, -.030, gloss, .002)
    x = -.058
    def hs(): tube([(x, .068, -.082), (x, .076, -.045), (x, .079, 0), (x, .076, .045), (x, .068, .082)], .0165, putty, 8, .85); disc((x, .044, -.082), .026, .028, putty, 'y', 12); disc((x, .044, .082), .026, .028, putty, 'y', 12)
    group(hs, (.13, 0, 0), (0, .04, .105))
    tube([(-.095 - .012 + .009 * math.cos(k * 1.6), .010 + .007 + .007 * math.sin(k * 1.6), .095 - k * .0042) for k in range(44)], .0023, putty, 3)
def POD():   # 4인 묶음 칸막이 2.50 × 1.45 × .43 (원점 = 책상 윗면): 알루미늄 테 + 천 · 압정 메모
    def panel(L, ax):
        def go():
            n = 2 if L > 2 else 1; w = L / n
            for i in range(n):
                a, b = -L / 2 + i * w, -L / 2 + (i + 1) * w; box(a + .016, b - .016, .022, .398, -.014, .014, pod, .004); box(a + .002, a + .018, 0, .418, -.018, .018, alu, .002); box(b - .018, b - .002, 0, .418, -.018, .018, alu, .002); box(a, b, 0, .024, -.018, .018, alu, .002); box(a, b, .396, .428, -.019, .019, alu, .006, 2)
        group(go, (0, HP if ax else 0, 0), (0, 0, 0))
    panel(2.48, 0); panel(1.44, 1)
    for x in (-1.1, -.15, .15, 1.1):
        for q in (-1, 1): box(x - .02, x + .02, -.004, .03, q * .017 - .004, q * .017 + .004, black, .002)
    memo = [(-.95, .25, yel, 0), (-.80, .20, paper, .05), (-.62, .27, pink, -.04), (.42, .23, paper, .03), (.66, .28, yel, -.05), (.98, .22, paper, 0)]
    for i, (x, y, m, r) in enumerate(memo):
        for q in (-1, 1): X = x * q + .03 * q; w, h = (.038, .038) if m is not paper else (.055, .080); box(X - w, X + w, y - h, y + h, *sorted((q * .0145, q * .0155)), m, rot=(0, 0, r)); disc((X, y + h - .010, q * .0155), .004, q * .005, red, seg=6)
def TABLE():   # 회의 탁자 1.10 × 5.00 × .77 (긴 쪽 = z) : 참나무 무늬목 3장 · 검은 띠 · 철제 T 다리 · 배선 뚜껑
    H, L = .77, 5.0; w = L / 3
    for i in range(3): a = -L / 2 + i * w; box(-.55, .55, H - .032, H, a + .0012, a + w - .0012, oak, .003, 2); box(-.5505, .5505, H - .026, H - .006, a + .001, a + w - .001, black, .001, skip='TB')
    for i in range(3): z = -L / 2 + (i + .5) * w; box(-.09, .09, H - .001, H + .003, z - .045, z + .045, alu, .002); box(-.075, .075, H + .0025, H + .0036, z + .025, z + .032, rubber)
    for z in (-2.25, -.83, .83, 2.25): box(-.40, .40, 0, .035, z - .035, z + .035, grey, .008); box(-.055, .055, .03, H - .06, z - .025, z + .025, grey, .006); box(-.42, .42, H - .062, H - .032, z - .025, z + .025, grey, .003); [disc((x, -.0, z), .022, .010, rubber, 'y', 8) for x in (-.36, .36)]
    box(-.018, .018, H - .10, H - .06, -2.25, 2.25, grey, .003)
def shelfload(x0, x1, y, h, z0, z1, seed):   # 서류철 · 각대봉투 묶음
    R = random.Random(seed); x = x0
    while x < x1 - .05:
        if R.random() < .10: x += .05; continue
        w = R.choice((.055, .07, .075, .032)); hh = min(h, R.choice((.315, .32, .30, .26))); m = R.choice(SPINE)
        if x + w > x1: break
        box(x, x + w - .002, y, y + hh, z0, z1 - R.random() * .02, m, .0015, skip='BN')
        if w > .05: box(x + w * .2, x + w * .8 - .002, y + hh * .52, y + hh * .84, z1 - .002, z1 + .0012, paper, skip='N')
        x += w
def cab(w, glass=None):   # 철제 캐비닛 w × .45 × 1.90 — 유리형: 위 유리 미닫이 + 서류철 · 아래 철 미닫이 / 양문형
    X, D, H, t = w / 2, .225, 1.90, .02; box(-X, X, 0, .06, -D + .01, D - .03, black, skip='B')
    if glass:
        box(-X, -X + t, .06, H, -D, D, ivory, .002); box(X - t, X, .06, H, -D, D, ivory, .002); box(-X, X, H - .03, H, -D, D, ivory, .003); box(-X + t, X - t, .06, H - .03, -D, -D + .012, ivory, skip='N'); box(-X + t, X - t, .06, .10, -D, D, ivory, .002); box(-X + t, X - t, .80, .84, -D, D, ivory, .002)
        for y in (1.18, 1.52): box(-X + t, X - t, y, y + .018, -D + .012, D - .075, ivory, .001)
        for i, y in enumerate((.84, 1.198, 1.538)): shelfload(-X + t + .02, X - t - .02, y, .31, -D + .06, D - .10, 7 + i)
        for k in (0, 1):   # 미닫이 두 겹
            a, b = (-X + t, .02) if k == 0 else (-.02, X - t); z = D - .012 - k * .026; box(a, b, .105, .795, z - .016, z, ivory, .002); c = a + .07 if k == 0 else b - .07; box(c - .016, c + .016, .42, .52, z - .001, z + .003, chrome, .002); box(c - .010, c + .010, .43, .51, z + .0025, z + .0036, black)
            for p, q, r, s in ((a, a + .028, .845, 1.865), (b - .028, b, .845, 1.865), (a + .028, b - .028, .845, .873), (a + .028, b - .028, 1.837, 1.865)): box(p, q, r, s, z - .016, z, ivory, .002)
            box(a + .028, b - .028, .873, 1.837, z - .009, z - .006, glass, skip='NWETB'); box(c - .008, c + .008, 1.28, 1.38, z - .001, z + .004, chrome, .002)
        for y in (.105, .795, .845, 1.862): box(-X + t, X - t, y - .003, y + .003, D - .055, D, alu)
        tag(-X * .5, .73, D - .012, .07, .03); tag(X * .5, .73, D - .038, .07, .03)
    else:
        box(-X, X, .06, H, -D, D - .018, ivory, .003); box(-X + .006, X - .006, .068, H - .008, D - .019, D - .010, black, skip='N')
        for q in (-1, 1): a, b = sorted((q * .002, q * (X - .004))); box(a, b, .066, H - .006, D - .018, D, ivory, .003, 2); [box(q * X * .5 - .06, q * X * .5 + .06, y, y + .006, D - .0005, D + .0015, black, skip='N') for y in [1.70 + k * .022 for k in range(5)] + [.16 + k * .022 for k in range(5)]]; tag(q * X * .5, 1.55, D, .08, .035)
        box(.018, .046, .93, 1.07, D - .001, D + .006, chrome, .002); tube([(.032, .955, D + .004), (.032, .955, D + .028), (.032, 1.03, D + .028)], .006, chrome, 6); lock(.032, 1.052, D + .006)
        for q in (-1, 1): [disc((q * (X - .001), y, D - .012), .005, .05, ivory, 'y', 6) for y in (.25, .95, 1.62)]
def CABG(): cab(.90, GLASS)
def CABS(): cab(.80)
def BOXES():   # 캐비닛 위 문서 보존 상자 두 개 + 말아 둔 전지
    for x, w, h, r, m in ((-.19, .33, .26, .04, kraft), (.19, .32, .24, -.06, kraft)): box(x - w / 2, x + w / 2, 0, h, -.19, .17, m, .003, rot=(0, r, 0)); box(x - w / 2 - .004, x + w / 2 + .004, h - .055, h + .006, -.194, .174, m, .003, rot=(0, r, 0), pivot=(x, 0, 0)); box(x - .05, x + .05, h * .35, h * .35 + .07, .168, .1755, paper, rot=(0, r, 0), pivot=(x, 0, 0)); box(x - .035, x + .035, h - .10, h - .075, .168, .1745, black, .002, rot=(0, r, 0), pivot=(x, 0, 0))
def FRIDGE():   # 2도어 냉장고 .60 × .60 × 1.60
    X, Z, H = .30, .30, 1.60; box(-X, X, .05, H, -Z, Z - .062, white, .006, 2); box(-X + .02, X - .02, 0, .055, -Z + .03, Z - .05, black)
    for k in range(6): box(-X + .05, X - .05, .012 + k * .007, .015 + k * .007, Z - .051, Z - .049, rubber)
    for a, b in ((.065, 1.035), (1.047, H - .004)): box(-X, X, a, b, Z - .052, Z, white, .012, 3); box(-X + .012, X - .012, a + .01, b - .01, Z - .064, Z - .050, rubber, skip='NS')
    for a, b in ((.62, .99), (1.09, 1.32)): box(X - .062, X - .034, a, b, Z + .018, Z + .036, white, .007, 2); [box(X - .060, X - .036, y, y + .03, Z - .002, Z + .022, white, .003) for y in (a + .006, b - .036)]
    for y in (1.592, 1.035): box(-X + .015, -X + .065, y, y + .014, Z - .06, Z - .008, black, .003)
    for x, y, m in ((-.12, 1.36, red), (-.05, 1.18, green), (.02, .90, yel)): disc((x, y, Z - .001), .013, .008, m, seg=10)
    box(-.17, -.07, 1.22, 1.355, Z, Z + .001, paper, rot=(0, 0, .04)); box(-.09, -.01, 1.10, 1.175, Z, Z + .001, yel, rot=(0, 0, -.05)); box(-.05, .10, .70, .895, Z, Z + .001, paper, rot=(0, 0, .02)); box(-.045, .055, 1.42, 1.44, Z, Z + .002, alu, .0008)
def COPIER():   # 디지털 복합기 .80 × .70 × 1.08 : 급지함 3단 · 배지 칸 · 조작판 · 원고 이송기 · 수동 급지판
    X0, X1, Z = -.32, .30, .32; box(X0, X1, .03, .60, -Z, Z - .012, putty, .006); box(X0 + .02, X1 - .02, 0, .04, -Z + .03, Z - .04, black)
    for k, (a, b) in enumerate(((.045, .225), (.232, .412), (.419, .592))): box(X0 + .004, X1 - .004, a, b, Z - .014, Z + .004, putty, .005, 2); c = (X0 + X1) / 2; box(c - .085, c + .085, b - .058, b - .030, Z + .001, Z + .0055, black, .003); box(X1 - .07, X1 - .03, a + .03, a + .055, Z + .003, Z + .006, white, .001)
    box(X0, X1, .60, .632, -Z, Z, black, .004); box(X0, -.255, .632, .80, -Z, Z - .02, putty, .004); box(X0, X1, .632, .80, -Z, -.06, putty, .004); box(X1 - .045, X1, .632, .80, -.07, Z - .02, putty, .004); box(X0, X1, .80, .93, -Z, Z - .015, putty, .008, 2)   # 가운데 배지 칸
    box(-.24, .24, .634, .642, -.05, Z - .03, black, .002); sheet(.0, .11, .21, .28, .6435, paper, .04); sheet(.01, .115, .21, .28, .6455, paper, -.03, .006)
    def panel(): box(X0 + .02, X1, .905, .940, Z - .03, Z + .125, putty, .008, 2); box(X0 + .10, X0 + .28, .938, .9425, Z + .015, Z + .105, gloss, .001); [box(.03 + i * .028, .052 + i * .028, .938, .944, Z + .02 + j * .022, Z + .036 + j * .022, white, .002, skip='B') for i in range(3) for j in range(4)]; disc((.175, .938, Z + .085), .016, .008, green, 'y', 14); disc((.175, .938, Z + .035), .011, .007, red, 'y', 12); [box(.21, .255, .938, .943, Z + .02 + j * .022, Z + .034 + j * .022, black, .001, skip='B') for j in range(4)]
    group(panel, (.22, 0, 0), (0, .92, Z - .01))
    box(X0 + .01, X1 - .01, .93, .938, -Z + .01, Z - .02, black); box(X0 + .005, X1 - .005, .938, .985, -Z, Z - .02, white, .010, 2); box(X0 + .005, -.06, .985, 1.075, -Z + .03, Z - .06, white, .018, 3); box(-.06, .22, .990, .996, -.19, .17, white, .002, rot=(0, 0, .16), pivot=(-.06, .99, 0)); sheet(.075, -.01, .21, .29, 1.03, paper, HP + .02)
    for z in (-.12, .10): box(-.02, .15, 1.012, 1.034, z - .004, z + .004, black, .001, rot=(0, 0, .16), pivot=(-.06, .99, 0))
    def tray(): box(X1, X1 + .20, .50, .512, -.17, .17, putty, .004); box(X1 + .02, X1 + .19, .511, .514, -.11, .11, paper)
    group(tray, (0, 0, .35), (X1, .50, 0)); [tube([(x - .012, .028, z), (x + .012, .028, z)], .028, black, 8) for x in (X0 + .06, X1 - .06) for z in (-Z + .07, Z - .08)]
def SINK():   # 탕비대 1.80 × .55 × .89 : 흰 하부장 4문 · 스테인리스 상판 + 개수통 · 수전 · 물막이 · 컵 건조대 · 주전자
    X, D, H = .90, .275, .89; box(-X + .01, X - .01, 0, .09, -D, D - .06, black, skip='B'); box(-X, X, .09, H - .035, -D, D - .02, white, .002)
    for k in range(4): a = -X + .003 + k * .4495; box(a, a + .4455, .095, H - .045, D - .021, D - .003, white, .003, 2); x = a + (.40 if k % 2 == 0 else .045); tube([(x, .64, D - .004), (x, .64, D + .020), (x, .76, D + .020), (x, .76, D - .004)], .0045, chrome, 6)
    a, b, c, d = -.62, -.12, -.17, .17   # 개수통
    for p, q, r, s in ((-X, a, -D, D), (b, X, -D, D), (a, b, -D, c), (a, b, d, D)): box(p, q, H - .035, H - .008, r, s, steel, 0, skip='B')
    box(-X, X, H - .038, H, D - .016, D + .002, steel, .005, 2); box(-X, X, H - .01, H + .10, -D, -D + .012, steel, .003)
    for p, q, r, s, sk in ((a, a + .003, c, d, 'W'), (b - .003, b, c, d, 'E'), (a, b, c, c + .003, 'N'), (a, b, d - .003, d, 'S')): box(p, q, H - .19, H - .007, r, s, steel, 0, skip=sk + 'B')
    box(a, b, H - .193, H - .188, c, d, steel, skip='B'); disc((-.37, H - .189, 0), .038, .004, chrome, 'y', 16); disc((-.37, H - .186, 0), .024, .003, black, 'y', 10)
    for p, q, r, s in ((a - .014, b + .014, c - .014, c), (a - .014, b + .014, d, d + .014), (a - .014, a, c, d), (b, b + .014, c, d)): box(p, q, H - .009, H - .003, r, s, steel, .001)
    disc((-.37, H - .008, -.225), .026, .02, chrome, 'y', 12); tube([(-.37, H, -.225), (-.37, H + .20, -.225), (-.37, H + .245, -.205), (-.37, H + .258, -.15), (-.37, H + .245, -.09), (-.37, H + .215, -.075)], .0105, chrome, 8); tube([(-.37, H + .035, -.225), (-.30, H + .055, -.215)], .007, chrome, 6)
    for z in (-.15, .15): tube([(.10, H + .03, z), (.52, H + .03, z)], .003, chrome, 5); tube([(.10, H + .10, z), (.52, H + .10, z)], .003, chrome, 5)
    for x in (.10, .52): tube([(x, H - .008, -.15), (x, H + .10, -.15), (x, H + .10, .15), (x, H - .008, .15)], .003, chrome, 5)
    for k in range(9): x = .135 + k * .044; tube([(x, H + .03, -.15), (x, H + .03, .15)], .002, chrome, 4)
    for x, z, m in ((.18, -.07, white), (.28, -.06, navy), (.38, -.08, putty), (.23, .06, wine), (.35, .06, white)): disc((x, H + .033, z), .036, .085, m, 'y', 14); disc((x, H + .117, z), .030, .002, black, 'y', 12)
    disc((.72, H - .008, -.02), .085, .012, black, 'y', 16); cushion(.72, H + .004, -.02, .17, .17, .14, steel, r=.03, crown=.03, K=20, ex=1.0); disc((.72, H + .172, -.02), .012, .02, black, 'y', 8); tube([(.795, H + .05, -.02), (.845, H + .11, -.02), (.86, H + .135, -.02)], .012, steel, 6); tube([(.64, H + .14, -.02), (.60, H + .15, -.02), (.60, H + .05, -.02), (.64, H + .04, -.02)], .008, black, 6)
    box(-.80, -.72, H - .008, H + .13, -.21, -.14, green, .008, 2); disc((-.76, H + .13, -.175), .012, .035, white, 'y', 8); box(-.83, -.72, H - .008, H + .018, .02, .09, yel, .004)
def MDESK():   # 행정실 ㄱ자 책상: 호두 무늬목 1.60 × .80 + 옆 책상 .70 × 1.20 (사용자 쪽 +z, 옆 책상은 오른쪽 +x)
    H = .76; box(-.80, .80, H - .035, H, -.40, .40, walnut, .004, 2); box(-.785, -.75, 0, H - .035, -.37, .37, walnut, .003); box(-.75, .75, .20, H - .035, -.33, -.312, walnut, .002); pedestal(-.75, -.32, H - .037, -.30, .36, walnut)
    box(.30, 1.0, H - .035, H - .0005, .402, 1.60, walnut, .004, 2); box(.955, .985, 0, H - .035, .43, 1.57, walnut, .003); box(.33, .955, 0, H - .035, 1.545, 1.57, walnut, .003)
    box(.75, .785, 0, H - .035, -.37, .37, walnut, .003); box(-.30, .30, H - .001, H + .002, .02, .37, black, .001)   # 가죽 책상 깔개
def CUP():   # 머그컵 + 연필꽂이
    disc((0, 0, 0), .040, .092, white, 'y', 18); disc((0, .0905, 0), .035, .0022, black, 'y', 16); tube([(.036, .072, 0), (.062, .066, 0), (.066, .046, 0), (.060, .028, 0), (.036, .022, 0)], .0055, white, 6)
    x, z = -.095, .01; disc((x, 0, z), .036, .098, black, 'y', 14); disc((x, .097, z), .031, .002, rubber, 'y', 12)
    for k, m in enumerate((yel, red, navy, black, alu, green)): a = k * 1.05; tube([(x + math.cos(a) * .008, .05, z + math.sin(a) * .008), (x + math.cos(a) * .030, .165 + .012 * (k % 3), z + math.sin(a) * .030)], .0038, m, 6)
def CLIP():   # 결재판 (남색 하드보드 + 공문 + 집게) .23 × .32
    box(-.115, .115, 0, .004, -.16, .16, navy, .0015); [sheet((k - 1) * .002, .008, .205, .285, .0048 + k * .0011, paper, (k - 1) * .015) for k in range(3)]; box(-.055, .055, .004, .016, -.155, -.130, chrome, .003); tube([(-.03, .014, -.150), (-.03, .026, -.158), (.03, .026, -.158), (.03, .014, -.150)], .0025, chrome, 5)
    tube([(.03, .0095, .05), (.075, .0095, .12)], .0045, black, 6)
# ── 여닫는 판 (rebuild/staffLife.js · smartObjects.js 캐비닛): 속이 빈 몸통 + 경첩을 원점으로 둔 문짝. 닫힌 겉모습은 CABS · FRIDGE · DESK 와 같다
def hollow(X, y0, y1, D, t, back, m, ins):   # 앞이 트인 상자
    for a, b in ((-X, -X + t), (X - t, X)): box(a, b, y0, y1, -D, D, m, .002)
    box(-X + t, X - t, y1 - t, y1, -D, D, m, .002); box(-X + t, X - t, y0, y0 + t, -D, D, m, .002); box(-X + t, X - t, y0 + t, y1 - t, -D, -D + back, ins)
def CABO():   # CABS 몸통 .80 × .45 × 1.90 — 선반 4단 · 서류철 · 갱지 묶음 · 상자 · 줄넘기 바구니 · 휴지통
    X, D = .40, .225; box(-X, X, 0, .06, -D + .01, D - .03, black, skip='B'); hollow(X, .06, 1.90, D - .009, .016, .012, ivory, ivory)
    for y in (.46, .84, 1.20, 1.54): box(-X + .016, X - .016, y, y + .018, -D + .02, D - .06, ivory, .002)
    shelfload(-X + .03, X - .03, 1.558, .30, -D + .05, D - .08, 21); shelfload(-X + .03, X - .20, 1.218, .30, -D + .05, D - .08, 24)
    for k in range(4): sheet(.28 + (k % 2) * .004, -.02, .17, .24, 1.220 + k * .004, paper, (k - 1.5) * .05)
    for x, w, h, r in ((-.20, .30, .21, .05), (.17, .32, .24, -.04)): box(x - w / 2, x + w / 2, .858, .858 + h, -.17, .10, kraft, .003, rot=(0, r, 0)); box(x - w / 2 - .003, x + w / 2 + .003, .858 + h - .05, .858 + h + .004, -.174, .104, kraft, .003, rot=(0, r, 0), pivot=(x, 0, 0)); box(x - .05, x + .05, .92, .97, .0985, .1055, paper, rot=(0, r, 0), pivot=(x, 0, 0))
    for i, (x, n) in enumerate(((-.22, 5), (.03, 7), (.26, 3))):
        for k in range(n): box(x - .107, x + .107, .478 + k * .042, .518 + k * .042, -.16, .12, (paper, putty)[(i + k) % 2], .002, rot=(0, (k % 3 - 1) * .03, 0))
    box(-.34, -.02, .076, .30, -.16, .11, navy, .006, 2); box(-.325, -.035, .285, .302, -.145, .095, black, skip='B')
    for k in range(5): tube([(-.29 + k * .05, .29, -.10), (-.27 + k * .05, .345, -.02 + (k % 2) * .03), (-.28 + k * .05, .29, .07)], .008, (red, yel, white, green, red)[k], 6)
    disc((.16, .076, -.03), .11, .24, putty, 'y', 18); disc((.16, .316, -.03), .115, .018, putty, 'y', 18); disc((.16, .334, -.03), .02, .02, black, 'y', 8)
def leaf(q):   # 문짝: q = -1 왼쪽(경첩 왼쪽) · 1 오른쪽(손잡이 달림). 원점 = 경첩 · 문 뒷면
    a, b = sorted((-q * .001, -q * .397)); c = (a + b) / 2; box(a, b, .066, 1.894, 0, .018, ivory, .003, 2)
    for y in [1.70 + k * .022 for k in range(5)] + [.16 + k * .022 for k in range(5)]: box(c - .06, c + .06, y, y + .006, .0175, .0195, black, skip='N')
    tag(c, 1.55, .018, .08, .035); box(a + .03, b - .03, .12, 1.84, -.004, .001, ivory, .002); box(c - .09, c + .09, 1.18, 1.44, -.006, -.0035, paper)   # 안쪽 보강판 · 목록표
    for k in range(6): box(c - .07, c + .05 - (k % 3) * .02, 1.215 + k * .034, 1.219 + k * .034, -.0072, -.0055, keys)
    if q > 0: x = -.367; box(x - .014, x + .014, .93, 1.07, .017, .024, chrome, .002); tube([(x, .955, .022), (x, .955, .046), (x, 1.03, .046)], .006, chrome, 6); lock(x, 1.052, .024); box(x - .02, x + .02, .97, 1.03, -.014, -.003, chrome, .002)
    for y in (.25, .95, 1.62): disc((0, y, .006), .005, .05, ivory, 'y', 6)
def CABL(): leaf(-1)
def CABR(): leaf(1)
def FRB():   # FRIDGE 몸통: 냉장실이 비어 있고 냉동실 문은 닫힌 채
    X, Z, H = .30, .30, 1.60; F = Z - .062; box(-X + .02, X - .02, 0, .055, -Z + .03, Z - .05, black)
    for k in range(6): box(-X + .05, X - .05, .012 + k * .007, .015 + k * .007, Z - .051, Z - .049, rubber)
    for a, b in ((-X, -X + .035), (X - .035, X)): box(a, b, .05, 1.04, -Z, F, white, .004)
    box(-X + .035, X - .035, .05, .10, -Z, F, white, .003); box(-X + .035, X - .035, .10, 1.02, -Z, -Z + .06, white); box(-X, X, 1.02, H, -Z, F, white, .006, 2)
    a, b = 1.047, H - .004; box(-X, X, a, b, Z - .052, Z, white, .012, 3); box(-X + .012, X - .012, a + .01, b - .01, Z - .064, Z - .050, rubber, skip='NS')
    box(X - .062, X - .034, 1.09, 1.32, Z + .018, Z + .036, white, .007, 2); [box(X - .060, X - .036, y, y + .03, Z - .002, Z + .022, white, .003) for y in (1.096, 1.284)]
    for y in (1.592, 1.035): box(-X + .015, -X + .065, y, y + .014, Z - .06, Z - .008, black, .003)
    for x, y, m in ((-.12, 1.36, red), (-.05, 1.18, green)): disc((x, y, Z - .001), .013, .008, m, seg=10)
    box(-.17, -.07, 1.22, 1.355, Z, Z + .001, paper, rot=(0, 0, .04)); box(-.09, -.01, 1.10, 1.175, Z, Z + .001, yel, rot=(0, 0, -.05)); box(-.045, .055, 1.42, 1.44, Z, Z + .002, alu, .0008)
    L, z0, z1 = X - .037, -Z + .062, .135   # 선반(철망) 3단 · 채소 칸
    for y in (.36, .58, .80):
        for x in (-L, L - .006): box(x, x + .006, y - .012, y, z0, z1, white)
        for z in (z0 + .01, z1): tube([(-L, y, z), (L, y, z)], .004, white, 6)
        for k in range(13): x = -L + .02 + k * (2 * L - .04) / 12; tube([(x, y, z0 + .01), (x, y, z1)], .0022, white, 4)
    box(-L + .01, L - .01, .105, .30, z0 + .01, z1 + .02, putty, .008, 2); box(-.06, .06, .24, .262, z1 + .018, z1 + .030, white, .004)
    for x, z, w, d, h, m, y in ((-.15, -.06, .17, .13, .07, white, .584), (-.15, -.06, .16, .12, .055, putty, .656), (.14, -.05, .19, .14, .09, white, .584), (.0, -.05, .18, .13, .06, putty, .364)): box(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, m, .010, 2); box(x - w / 2 - .005, x + w / 2 + .005, y + h - .012, y + h + .006, z - d / 2 - .005, z + d / 2 + .005, (navy, green, red, wine)[int(abs(x * 100 + h * 100)) % 4], .004)   # 반찬통
    for x, z, m in ((-.20, .02, kraft), (-.10, .04, kraft)): disc((x, .804, z), .042, .15, m, 'y', 14); disc((x, .954, z), .022, .02, red, 'y', 10)   # 보리차 병
    for x in (.05, .13, .21): box(x - .032, x + .032, .804, .885, -.02, .044, white, .003); box(x - .031, x + .031, .822, .852, .0435, .0455, (red, green, red)[int(x * 12) % 3])   # 우유 곽
    for x in (.18, .23): disc((x, .364, .05), .026, .12, (green, wine)[x > .2], 'y', 12)
    box(-.05, .05, .975, .995, -.10, .02, white, .005, 2)   # 실내등 덮개
def FRD():   # 냉장실 문 (원점 = 왼쪽 경첩 · 문 뒷면 · 바닥 높이)
    W, T = .60, .052; a, b = .065, 1.035; box(0, W, a, b, 0, T, white, .012, 3); box(.012, W - .012, a + .01, b - .01, -.012, .002, rubber, skip='NS'); box(.05, W - .05, a + .05, b - .05, -.018, -.010, white, .004)
    box(W - .062, W - .034, .62, .99, T + .018, T + .036, white, .007, 2); [box(W - .060, W - .036, y, y + .03, T - .002, T + .022, white, .003) for y in (.626, .954)]
    disc((.32, .90, T - .001), .013, .008, yel, seg=10); box(.25, .40, .70, .895, T, T + .001, paper, rot=(0, 0, .02))
    for y in (.20, .46, .74):   # 문 안쪽 칸 + 병
        box(.06, W - .06, y, y + .012, -.090, -.012, white, .002); box(.06, W - .06, y, y + .07, -.092, -.086, white, .002); box(.06, .066, y, y + .07, -.090, -.012, white); box(W - .066, W - .06, y, y + .07, -.090, -.012, white)
        for k, x in enumerate((.12, .20, .29, .40)):
            if (k + int(y * 10)) % 4 == 0: continue
            h = .13 + .02 * ((k * 3 + int(y * 50)) % 4); disc((x, y + .012, -.050), .026, h, (red, kraft, green, yel)[(k + int(y * 7)) % 4], 'y', 10); disc((x, y + .012 + h, -.050), .013, .022, (white, red)[k % 2], 'y', 8)
def DRW():   # DESK 맨 위 서랍 (원점 = 앞판 앞면 · 밑면 가운데): .30 만큼 빼면 뒷판이 책상 앞면의 손잡이를 가린다
    x = .202; box(-x, x, .0, .173, -.018, .0008, grey, .003, 2); handle(-.055, .055, .107, .0005); lock(.158, .137, .0005)
    for a, b in ((-x + .010, -x + .013), (x - .013, x - .010)): box(a, b, .012, .150, -.272, -.018, grey)
    box(-x + .010, x - .010, .012, .015, -.272, -.018, grey); box(-x + .010, x - .010, .012, .150, -.272, -.268, grey)
    box(-.185, .185, .016, .042, -.090, -.026, black, .004); box(-.180, .180, .034, .044, -.085, -.031, rubber, skip='B')   # 필기구 칸
    for k, m in enumerate((red, navy, yel, black, green)): z = -.082 + k * .011; tube([(-.16 + k * .02, .047, z), (-.02 + k * .02, .047, z + .003)], .0038, m, 6)
    box(.06, .10, .044, .058, -.075, -.045, white, .003); box(.115, .165, .044, .066, -.078, -.044, putty, .003)   # 지우개 · 스탬프대
    for k in range(5): sheet(-.09 + (k % 2) * .004, -.180, .148, .165, .0165 + k * .0016, paper, (k - 2) * .02)
    box(.02, .105, .016, .030, -.245, -.115, black, .003); box(.030, .095, .030, .0315, -.150, -.125, moss)   # 계산기
    for i in range(4):
        for j in range(4): box(.030 + i * .017, .042 + i * .017, .030, .034, -.236 + j * .019, -.222 + j * .019, (putty, red)[i == 3], .001, skip='B')
    for k in range(3): disc((.135 + k * .021, .016, -.20), .009, .045, (wine, black, kraft)[k], 'y', 10)   # 도장
    tube([(.125, .018, -.13), (.150, .018, -.105), (.172, .018, -.125), (.150, .018, -.150), (.125, .018, -.13)], .004, chrome, 6); box(.150, .180, .016, .019, -.160, -.150, chrome)
KIT = dict(DESK=(DESK, 1024), CHAIR=(CHAIR, 1024), PC=(PC, 1024), PHONE=(PHONE, 512), POD=(POD, 1024), TABLE=(TABLE, 1024), CABG=(CABG, 1024), CABS=(CABS, 1024), BOXES=(BOXES, 512), FRIDGE=(FRIDGE, 512), COPIER=(COPIER, 1024), SINK=(SINK, 1024), MDESK=(MDESK, 1024), CUP=(CUP, 256), CLIP=(CLIP, 256), CABO=(CABO, 1024), CABL=(CABL, 512), CABR=(CABR, 512), FRB=(FRB, 1024), FRD=(FRD, 512), DRW=(DRW, 512))
GLASS = bpy.data.materials.new('MI_STF_GLASS'); GLASS.use_nodes = True; b = next(n for n in GLASS.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); inp(b, 'Base Color').default_value = (.70, .80, .80, 1); inp(b, 'Alpha').default_value = .13; inp(b, 'Roughness').default_value = .06
try: GLASS.surface_render_method = 'BLENDED'
except Exception: GLASS.blend_method = 'BLEND'
DONE = []; sc.cycles.samples = 16; FAST = 'fast' in ARG[3:]
for name, (fn, size) in KIT.items():
    if ONLY and name not in ONLY: continue
    PARTS.clear(); fn()
    if FAST:   # 모양만 빨리 본다 (굽지 않고 합치기만)
        bpy.ops.object.select_all(action='DESELECT')
        for q in PARTS: q.select_set(True)
        bpy.context.view_layer.objects.active = PARTS[0]; bpy.ops.object.join(); o = PARTS[0]; v = [q.co for q in o.data.vertices]; print('KIT', name, 'tris', sum(len(q.vertices) - 2 for q in o.data.polygons), 'size', ['%.3f..%.3f' % (min(q[i] for q in v), max(q[i] for q in v)) for i in range(3)])
    else: o = finish(name, size, 'STF', True)
    o.hide_render = True; DONE.append((name, o))
if len(ARG) > 1 and ARG[1] != '-':   # 미리보기: 하나씩 정면 · 비스듬히
    w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True; next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND').inputs[1].default_value = .55; next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND').inputs[0].default_value = (.75, .78, .82, 1)
    me = bpy.data.meshes.new('g'); me.from_pydata([P(*p) for p in ((-9, 0, 9), (9, 0, 9), (9, 0, -9), (-9, 0, -9))], [], [(0, 1, 2, 3)]); gm = bpy.data.materials.new('g'); gm.use_nodes = True; inp(next(n for n in gm.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), 'Base Color').default_value = (.30, .30, .28, 1); me.materials.append(gm); sc.collection.objects.link(bpy.data.objects.new('g', me))
    ar = bpy.data.lights.new('A', 'AREA'); ar.size = 1.5; ao = bpy.data.objects.new('A', ar); sc.collection.objects.link(ao); cam = bpy.data.cameras.new('C'); cam.lens = 45; co = bpy.data.objects.new('C', cam); sc.collection.objects.link(co); sc.camera = co
    sc.cycles.samples = 32; sc.cycles.use_denoising = True
    if FAST: sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'MATERIAL'; sc.display.shading.show_cavity = True; sc.display.shading.show_shadows = True; sc.view_settings.view_transform = 'Standard'; sc.view_settings.exposure = 1.0
    sc.render.resolution_x, sc.render.resolution_y = 640, 560
    for n, o in DONE:
        o.hide_render = False; v = [q.co for q in o.data.vertices]; lo = [min(q[i] for q in v) for i in range(3)]; hi = [max(q[i] for q in v) for i in range(3)]; c = Vector([(a + b) / 2 for a, b in zip(lo, hi)]); r = (Vector(hi) - Vector(lo)).length
        ao.location = c + Vector((-.7, -.8, 1.3)) * r; ao.rotation_euler = (c - ao.location).to_track_quat('-Z', 'Y').to_euler(); ar.size = r * .6; ar.energy = 38 * r * r; o.location.z = 0
        for t, d in (('', (.55, -.95, .55)), ('_b', (-.75, .9, .45)))[:2 if FAST else 1]: co.location = c + Vector(d).normalized() * r * 1.55; co.rotation_euler = (c - co.location).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = ARG[1] + '_%s%s.png' % (n, t); bpy.ops.render.render(write_still=True)
        o.hide_render = True
