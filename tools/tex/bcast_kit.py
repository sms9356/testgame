# 본관 4층 방송실 가구 · 방송 장비 (v560) → assets/models/bcast/SM_BC_*.glb
#   KIT_PREFIX=BC OUT=assets/models/bcast bash …/stf/rbakeall.sh bcast_kit 로그 "PARK,AVRK" …   (모양만: rfast.sh · 재질까지: rlook.sh)
#   장비 앞판(단추 · 표시등 · 손잡이 자리)은 bcastPlan.js 의 UNITS 를 그대로 읽는다 → 게임의 불빛 · 콘솔 화면과 1mm 도 어긋나지 않는다
#   크기 = bcastPlan.js SZ · 정면 +z · 원점 = 밑면 가운데 (벽걸이는 벽 쪽 · 문짝은 경첩 밑) · 상표 · 글씨 없음 (이름표 테이프 글씨는 게임에서)
import sys, os, json, subprocess, shutil; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from photo_kit import *
from photo_kit import HP, PI2, GLASS, PARTS, S, C, shift, ring, ball, hose, slab, blk, cwood
from fac_kit import P, LIN, painted, screw, linen, wbrd
from b1_kit import Face, B1S, ph, arc, louv
from kitlib import turn, clone
GLASS.name = 'MI_BC_GLASS'; ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); R_ = random.Random
PLAN = json.loads(subprocess.check_output([shutil.which('node') or 'node', '--input-type=module', '-e', "import * as P from './bcastPlan.js'; console.log(JSON.stringify({ U: P.UNITS, PA: P.stackY(P.PA_STACK), AV: P.stackY(P.AV_STACK), R: P.RACK, SZ: P.SZ }))"], cwd=ROOT)); UN = PLAN['U']; BCS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src', 'bcast', '')
have = lambda f: os.path.exists(BCS + f)
ivy = mat('ivy', (.60, .57, .46), .44, .08, var=.05, wear=.45, wearcol=(.33, .29, .23), **painted); taup = mat('taup', (.33, .295, .245), .5, .08, var=.05, wear=.35, wearcol=(.20, .17, .14), **painted)   # 누레진 아이보리 · 회갈색 분체 도장
bpl = mat('bpl', (.0165, .0165, .0185), .40, .45, var=.12, scale=5, grain=(.5, 1, 70), wear=.30, wearcol=(.17, .17, .175)); dark = mat('darkb', (.003, .003, .003), .9, var=.02, wear=0); hblk = mat('hblk', (.022, .022, .023), .36, .1, var=.06, wear=.4, wearcol=(.13, .13, .13))
cher = mat('cher', (.315, .102, .036), .30, var=.06, scale=3, wear=.35, wearcol=(.50, .25, .12), img='fac_walnut_map.webp', size=1.0, rot=(0, 0, HP), mean=.09, amt=.5, bump=.0002); terc = mat('terc', (.37, .165, .088), .50, var=.06, scale=16, wear=.25, wearcol=(.46, .28, .19), dirt=.2)
kgr = mat('kgr', (.030, .20, .075), .28, var=.04, wear=.2); krd = mat('krd', (.40, .032, .022), .28, var=.04, wear=.2); kam = mat('kam', (.42, .24, .035), .30, var=.04, wear=.2); kgy = mat('kgy', (.27, .27, .26), .42, var=.05, wear=.35, wearcol=(.42, .42, .41)); kwh = mat('kwh', (.62, .61, .555), .40, var=.04, wear=.3)
acry = mat('acry', (.020, .007, .008), .06, var=.03, wear=0); acrg = mat('acrg', (.008, .013, .012), .06, var=.03, wear=0); crtg = mat('crtg', (.036, .043, .041), .10, var=.03, wear=0); loff = dict(r=mat('lofr', (.15, .012, .010), .25, var=.03, wear=0), g=mat('lofg', (.012, .10, .032), .25, var=.03, wear=0), a=mat('lofa', (.17, .095, .012), .25, var=.03, wear=0))
slv = mat('slv', (.50, .505, .51), .34, .55, var=.05, scale=5, grain=(.5, 1, 60), wear=.3, wearcol=(.62, .62, .62)); mbl = mat('mbl', (.085, .12, .165), .5, var=.06, wear=.3, wearcol=(.2, .24, .28)); wstrip = mat('wstrip', (.70, .685, .60), .7, var=.08, scale=20, wear=.2); ytape = mat('ytape', (.72, .56, .10), .75, var=.06, wear=0)
gtop = mat('gtop', (.010, .060, .043), .05, var=.02, wear=0); lgr = mat('lgr', (.50, .51, .50), .5, .05, var=.05, wear=.3, **painted); wtub = mat('wtub', (.66, .655, .63), .36, .1, var=.03, wear=.35, wearcol=(.35, .33, .30)); emer = mat('emer', (.020, .085, .058), .94, var=.06, scale=6, wear=.1, img=LIN, size=.14, mean=.38, amt=.7, bump=.0005, ao=.8)
plyw = mat('plyw', (.215, .062, .034), .30, var=.07, scale=3, wear=.4, wearcol=(.42, .20, .11), img='fac_walnut_map.webp', size=.9, rot=(0, 0, HP), mean=.09, amt=.6, bump=.0002); curr = mat('curr', (.46, .110, .112), .95, var=.05, scale=4, wear=0, img=LIN, size=.20, mean=.38, amt=.5, bump=.0004, ao=.9); blus = mat('blus', (.030, .085, .30), .85, var=.03, scale=3, wear=0)
gold = mat('gold', (.62, .42, .12), .24, .9, var=.06, wear=.2); marb = mat('marb', (.50, .48, .45), .16, var=.22, scale=7, wear=0); mirr = mat('mirr', (.66, .70, .71), .05, 1., var=.01, wear=0); leat = mat('leat', (.075, .036, .022), .42, var=.10, scale=30, wear=.35, wearcol=(.16, .09, .06), bump=.0004); orng = mat('orng', (.60, .20, .03), .6, var=.05, wear=.1); bakb = mat('bakb', (.55, .55, .53), .8, var=.03, wear=0)

def dome(x0, x1, y0, y1, z, b, m, k=8):   # 볼록한 브라운관 유리
    grid(lambda u, v, s: (x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, z + b * (1 - (2 * u - 1) ** 2 * .55 - (2 * v - 1) ** 2 * .45)), k, k, m)
def coil(p, q, r, n, m, t=.0022, sag=.0):   # 꼬인 줄 (p → q)
    L = []; K = n * 7
    for i in range(K + 1): u = i / K; a = u * n * PI2; L.append((p[0] + (q[0] - p[0]) * u + r * C(a), p[1] + (q[1] - p[1]) * u - sag * 4 * u * (1 - u), p[2] + (q[2] - p[2]) * u + r * S(a)))
    tube(L, t, m, 4)
def cat(pts, k=5):   # 캐트멀-롬으로 이은 점들
    q = [pts[0]] + list(pts) + [pts[-1]]; o = []
    for a, b, c, d in zip(q, q[1:], q[2:], q[3:]): o += [tuple(.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3) for n in range(len(b))) for t in [j / k for j in range(k)]]
    return o + [pts[-1]]

# ── 19인치 장비 앞판 ──
def unit(n, yb, Z=.262):   # yb = 밑면 높이(mm) · Z = 앞판 앞면
    u = UN[n]; h = u['u'] * 44.45; X = lambda x: (x - 241.3) / 1000; Y = lambda y: (yb + y) / 1000; pl = lambda a, b, c, d, z, m, bev=.0008, **k: box(X(a), X(b), Y(c), Y(d), Z - .001, Z + z, m, bev, skip='N', **k)
    if n not in ('MOD', 'DRW'): box(X(0), X(482.6), Y(.4), Y(h - .4), Z - .003, Z, bpl, .0008)
    for sx in (8, 474.6): [(disc((X(sx), Y(sy), Z - .0005), .0042, .0024, chrome, seg=8), box(X(sx - 2.4), X(sx + 2.4), Y(sy - .45), Y(sy + .45), Z + .0015, Z + .0021, dark, skip='N')) for sy in ((22.2,) if h < 50 else (16, h - 16))]
    if u.get('hd'): a, b = (8, h - 8) if h < 50 else (15, h - 15); [tube([(X(x), Y(a), Z - .002), (X(x), Y(a), Z + .026), (X(x), Y(a + 5), Z + .031), (X(x), Y(b - 5), Z + .031), (X(x), Y(b), Z + .026), (X(x), Y(b), Z - .002)], .0050, hblk, 7) for x in (33, 449.6)]
    R = R_(n)
    for c in u['c']:
        t = c['t']
        if t == 'key':
            x, y, w, q, L = c['x'], c['y'], c['w'], c['h'], c.get('led')
            if n in ('SEL', 'CHM'): box(X(x - w / 2), X(x + w / 2), Y(y - q / 2), Y(y + q / 2), Z - .001, Z + .0075, dict(r=krd, g=kgr).get(L, kgy), .0014, 2, rot=(-.13, 0, 0), pivot=(X(x), Y(y - q / 2), Z), skip='N')   # 피아노 건반식 (불 들어오는 투명 플라스틱)
            elif n == 'MON': pl(x - w / 2, x + w / 2, y - q / 2, y + q / 2, .0050, dict(a=kam, g=kgr)[L], .0014)
            elif L: pl(x - w / 2, x + w / 2, y - q / 2, y + q / 2, .0042, kgy if q > 8 else kwh); pl(x - w * .28, x + w * .28, y + q / 2 - 3.6, y + q / 2 - 1.4, .0046, loff[L], 0)
            else: pl(x - w / 2, x + w / 2, y - q / 2, y + q / 2, .0038 if q < 10 else .0052, kgy)
        elif t == 'led': disc((X(c['x']), Y(c['y']), Z - .0005), c['r'] / 1000, .0022, loff[c['c']], seg=8)
        elif t == 'knob':
            x, y, r = X(c['x']), Y(c['y']), c['r'] / 1000; disc((x, y, Z), r * 1.12, .002, dark, seg=12); disc((x, y, Z + .001), r, .0105 if r < .008 else .014, hblk, seg=14); a = R.uniform(-1.9, 1.9); box(x - .0006, x + .0006, y + r * .25, y + r * .98, Z + (.0112 if r < .008 else .0148), Z + (.0119 if r < .008 else .0155), white, rot=(0, 0, a), pivot=(x, y, Z), skip='N')
        elif t == 'rocker': x, y, w, q = c['x'], c['y'], c['w'], c['h']; pl(x - w / 2 - 2, x + w / 2 + 2, y - q / 2 - 2, y + q / 2 + 2, .0016, hblk); box(X(x - w / 2), X(x + w / 2), Y(y - q / 2), Y(y + q / 2), Z, Z + .0048, kgr if c['id'] in ('mPow', 'aPow', 'pPow', 'dPow', 'cPow') else hblk, .001, rot=(.17, 0, 0), pivot=(X(x), Y(y), Z + .002), skip='N')
        elif t == 'win': pl(c['x1'] - 2.4, c['x2'] + 2.4, c['y1'] - 2.4, c['y2'] + 2.4, .0012, hblk); pl(c['x1'], c['x2'], c['y1'], c['y2'], .0018, acry if c['id'] in ('clock', 'volt', 'fire', 'lvl') else acrg, .0004)
        elif t == 'slots':
            rw = c.get('rows', 1); dy = (c['y2'] - c['y1']) / rw; dx = (c['x2'] - c['x1']) / c['n']
            for j in range(rw): [pl(c['x1'] + i * dx, c['x1'] + i * dx + dx * .52, c['y1'] + j * dy + 2.4, c['y1'] + (j + 1) * dy - 2.4, .0003, dark, 0) for i in range(c['n'])]
        elif t == 'grille':
            ring((X(c['x']), Y(c['y']), Z), c['r'] / 1000, .0014, hblk, 24, seg=5); [disc((X(c['x'] + k * 6.4 * C(a)), Y(c['y'] + k * 6.4 * S(a)), Z), .0018, .0004, dark, seg=6) for k in range(5) for a in [PI2 * j / max(1, 6 * k) for j in range(max(1, 6 * k))]]
        elif t == 'mic':   # 손 마이크 (꼬인 줄은 잭까지)
            x, y = X(c['x']), Y(c['y']); box(x - .010, x + .010, y + .012, y + .030, Z, Z + .012, chrome, .002); box(x - .021, x + .021, y - .028, y + .034, Z + .012, Z + .038, mbl, .009, 3); [box(x - .013, x + .013, y + .008 + j * .005, y + .010 + j * .005, Z + .0375, Z + .0386, dark, skip='N') for j in range(4)]; box(x + .020, x + .025, y - .006, y + .016, Z + .018, Z + .032, hblk, .002)
            coil((x, y - .030, Z + .026), (x + .020, y - .118, Z + .034), .0065, 11, hblk); coil((x + .020, y - .118, Z + .034), (X(332), Y(28) - .002, Z + .014), .0065, 9, hblk)
        elif t == 'jack': x, y, r = X(c['x']), Y(c['y']), c['r'] / 1000; ring((x, y, Z + .001), r, .0016, chrome, 14, seg=5); disc((x, y, Z), r * .72, .0008, dark, seg=10)
        elif t == 'fader': x, k = c['x'], R.uniform(.12, .70); pl(x - 1.2, x + 1.2, c['y1'], c['y2'], .0003, dark, 0); y = c['y1'] + (c['y2'] - c['y1']) * k; pl(x - 4.4, x + 4.4, y - 7, y + 7, .0095, kgy, .0018); pl(x - 4.4, x + 4.4, y - .6, y + .6, .0100, white, 0)
        elif t == 'strip': pl(c['x1'], c['x2'], c['y1'], c['y2'], .0004, wstrip, 0)
        elif t == 'tray': pl(c['x1'], c['x2'], c['y1'], c['y2'], .0036, bpl, .0010); pl(c['x1'] + 1, c['x2'] - 1, c['y1'] - 1.1, c['y1'] - .3, .0004, dark, 0)
        elif t == 'deck':   # 카세트 문: 테 · 유리창 · 안의 테이프와 심
            pl(c['x1'], c['x2'], c['y1'], c['y2'], .0040, hblk, .0014); pl(c['x1'] + 7, c['x2'] - 7, c['y1'] + 14, c['y2'] - 6, .0044, bpl, .0006); pl(c['wx1'], c['wx2'], c['wy1'], c['wy2'], .0048, acrg, .0004)
            [disc((X((c['wx1'] + c['wx2']) / 2 + q * 21), Y((c['wy1'] + c['wy2']) / 2), Z + .0044), .0056, .0010, kwh, seg=12) for q in (-1, 1)]; pl((c['wx1'] + c['wx2']) / 2 - 9, (c['wx1'] + c['wx2']) / 2 + 9, (c['wy1'] + c['wy2']) / 2 - 7, (c['wy1'] + c['wy2']) / 2 + 7, .0050, dark, 0); pl(c['x1'] + 16, c['x2'] - 16, c['y1'] + 4, c['y1'] + 9, .0050, kgy, .0006)
        elif t == 'crt': a, b, y1, y2 = X(c['x1']), X(c['x2']), Y(c['y1']), Y(c['y2']); box(a, b, y1, y2, Z - .001, Z + .010, hblk, .005, 2, skip='N'); box(a + .010, b - .010, y1 + .010, y2 - .010, Z + .0095, Z + .0102, dark, 0, skip='N'); dome(a + .012, b - .012, y1 + .012, y2 - .012, Z + .0104, .0030, crtg)
        elif t == 'card':   # 케이블 TV 변조기 한 장
            a, b = c['x1'], c['x2']; m = (a + b) / 2; pl(a, b, c['y1'], c['y2'], .0016, mput, .0008); disc((X(m), Y(114), Z), .0020, .0022 + .001, loff['g'], seg=8); disc((X(m), Y(100), Z + .001), .0032, .0012, dark, seg=8); [(disc((X(m), Y(q), Z + .001), .0058, .006, chrome, seg=6), disc((X(m), Y(q), Z + .007), .0034, .0015, dark, seg=8)) for q in (26, 48)]; pl(a + 4, b - 4, 62, 84, .0020, wstrip, 0); [screw(X(m), Y(q), Z + .0020, .0030) for q in (11, 121)]
        elif t == 'vtr':   # 선반에 얹은 은색 DVD · VHS 겸용기
            a, b, y1, y2 = c['x1'], c['x2'], c['y1'], c['y2']; pl(0, 482.6, 0, 9, .0035, hblk); box(X(a), X(b), Y(y1), Y(y2), Z - .05, Z + .014, slv, .0035, 2, skip='N'); q = Z + .0145; f = lambda p, w_, e, g, z, m, bev=.0006: box(X(p), X(w_), Y(e), Y(g), q - .001, q + z, m, bev, skip='N')
            f(a + 18, a + 168, y1 + 66, y1 + 84, .0012, bpl); f(a + 196, a + 374, y1 + 52, y1 + 86, .0008, hblk); f(a + 204, a + 366, y1 + 57, y1 + 81, .0020, acrg); f(a + 18, a + 168, y1 + 26, y1 + 54, .0010, acrg); [f(a + 198 + i * 17, a + 211 + i * 17, y1 + 24, y1 + 34, .0022, kgy) for i in range(10)]; disc((X(b - 34), Y(y1 + 60), q), .017, .008, slv, seg=20); disc((X(b - 34), Y(y1 + 60), q + .008), .011, .0008, hblk, seg=16)
            [f(a + 20 + i * 14, a + 30 + i * 14, y1 + 10, y1 + 17, .0014, kgy) for i in range(5)]; disc((X(b - 14), Y(y1 + 84), q), .0024, .0016, loff['r'], seg=8); [disc((X(a + 30 + i * 380), Y(9), Z - .012), .008, (y1 - 9) / 1000, rubber, 'y', 8) for i in (0, 1)]
        elif t == 'draw': pl(c['x1'] - 23, c['x2'] + 23, .5, h - .5, .0010, bpl); pl(c['x1'] + 10, c['x2'] - 10, c['y1'] + 6, c['y2'] - 6, .0060, bpl, .002); pl(190, 292, c['y2'] - 50, c['y2'] - 26, .0064, dark, .001); disc((X(241.3), Y(c['y1'] + 26), Z + .005), .008, .004, chrome, seg=14)
def rack(L):   # 39U 장 .60 × .60 × 1.95 : 아이보리 철판 옆판 · 앞 기둥 · 검은 받침 · 바퀴 자국
    W, D, t0, t1 = .300, .300, PLAN['R']['y0'] / 1000, (PLAN['R']['y0'] + PLAN['R']['H']) / 1000; box(-W + .012, W - .012, .018, .095, -D + .02, .268, black, .004); [disc((x, 0, z), .022, .022, rubber, 'y', 12) for x in (-.24, .24) for z in (-.22, .20)]
    for q in (-1, 1):
        box(*sorted((q * W, q * (W - .014))), .095, 1.93, -D, .286, ivy, .004, 2); box(*sorted((q * (W - .014), q * .2425)), .095, 1.93, .232, .286, ivy, .002); [box(*sorted((q * (W + .0004), q * (W - .002))), 1.70 + k * .022, 1.708 + k * .022, -.16, .10, dark, 0) for k in range(8)]; [screw(q * .272, y, .2865, .0052) for y in (.14, 1.0, 1.88)]
    box(-W, W, 1.93, 1.95, -D, .286, ivy, .005, 2); box(-.2425, .2425, t1, 1.93, .232, .286, ivy, .002); box(-.2425, .2425, .095, t0, .232, .286, ivy, .002); box(-W + .014, W - .014, .095, 1.93, .200, .212, dark, skip='N'); box(-W + .014, W - .014, .095, 1.93, -D + .004, -D + .010, taup, .002)
    done = {}
    for e in L:
        if e['n'] in done and e['n'] not in ('BLK1', 'BLK2'): done[e['n']][1].append((0, (e['y'] - done[e['n']][0]) / 1000, 0, 0)); continue
        n = len(PARTS); unit(e['n'], e['y']); done[e['n']] = (e['y'], [], PARTS[n:])
    for y, at, ps in done.values():
        if at: from_ = __import__('kitlib'); from_.CLONE.append((ps, at))
def PARK(): rack(PLAN['PA']); box(.301, .3022, 1.02, 1.32, -.10, .11, paper, skip='W'); box(-.3022, -.301, 1.10, 1.40, -.05, .16, paper, skip='E')   # 옆에 붙인 조작 순서표 · 종 시간표 자리 (글씨는 게임에서)
def AVRK(): rack(PLAN['AV'])

# ── 콘솔 ──
def keysq(x, y, z, s, m, h=.006): box(x - s / 2, x + s / 2, y - s / 2, y + s / 2, z - .001, z + h, m, .0014, skip='N')
def phones(x, y, z, ry=0, s=1.):   # 눕혀 놓은 헤드폰
    n = len(PARTS); tube([(.082 * C(a), .012 + .010 * S(a), -.095 * S(a)) for a in [math.pi * k / 14 for k in range(15)]], .0065, black, 6, .55); [(disc((q * .082, .0, .012), .036, .028, black, 'y', 18), disc((q * .082, .028, .012), .030, .010, hblk, 'y', 18), ring((q * .082, .0375, .012), .027, .005, rubber, 18, 'y', 6)) for q in (-1, 1)]
    hose([(.082, .010, .046), (.075, .006, .09), (.02, .005, .11), (-.06, .005, .09), (-.10, .005, .13)], .0024, rubber, 5, 4); shift(n, x, y, z, (0, ry, 0))
def goose(x, y, z, tx, ty, tz):   # 거위목 마이크
    disc((x, y, z), .040, .016, hblk, 'y', 22); disc((x, y + .016, z), .011, .022, chrome, 'y', 12); hose([(x, y + .03, z), (x, y + (ty - y) * .62, z + .01), (x + (tx - x) * .35, ty + .03, z + (tz - z) * .35), (tx, ty, tz)], .0050, hblk, 8, 6); n = len(PARTS); tube([(0, 0, 0), (0, 0, .020), (0, 0, .058)], .0135, black, 14); disc((0, 0, .058), .0125, .004, chrome, seg=14); shift(n, tx, ty, tz, (.55, 0, 0))
def CNSL():   # 송출 콘솔 2.76 × .90 × 1.07 : 아이보리 철제 몸 · 테라코타 경사 상판 · 체리목 앞테 · 덱과 작은 모니터가 든 앞판 · 위 선반
    X = 1.38; T = .0476; top = lambda z: .7665 + (.43 - z) * math.tan(T)
    for q in (-1, 1): box(*sorted((q * X, q * (X - .026))), .055, .735, -.42, .34, taup, .005, 2); box(*sorted((q * X, q * (X - .060))), 0, .055, -.44, .43, ivy, .006, 2); [disc((q * (X - .03), -.0005, z), .016, .006, rubber, 'y', 8) for z in (-.40, .39)]
    box(-X + .026, X - .026, .10, .735, -.432, -.420, ivy, .002)
    box(-.43, .43, .075, .735, -.42, -.02, ivy, .004); box(-.41, .41, 0, .075, -.41, -.05, black, .003)   # 가운데 기기 칸 (앞문 둘 · 통풍 틈)
    n = len(PARTS); box(.004, .424, .095, .722, -.02, -.004, ivy, .004, 2); louv(.07, .36, .55, 6, .020, -.004, ivy, .006); [box(.07, .36, .552 + k * .020, .561 + k * .020, -.0042, -.0036, dark, skip='N') for k in range(6)]; box(.030, .044, .36, .46, -.004, .012, chrome, .003); clone(n, [(-.428, 0, 0, 0)])
    prism([(.43, .722), (.43, .7650), (-.20, .7950), (-.20, .722)], -X, X, ivy); prism([(.418, .7652), (.418, .7662), (-.196, .7962), (-.196, .7950)], -X + .004, X - .004, terc); box(-X, X, .716, .7735, .424, .462, cher, .015, 4); box(-X, X, .7655, .7690, .414, .425, alu, .0008)
    prism([(-.196, .790), (-.250, 1.043), (-.440, 1.043), (-.440, .722), (-.196, .722)], -X, X, ivy); box(-X - .004, X + .004, 1.043, 1.066, -.450, -.236, terc, .004, 2); box(-X - .004, X + .004, 1.040, 1.069, -.240, -.224, cher, .006, 3); [box(*sorted((q * (X + .004), q * (X - .012))), 1.040, 1.0688, -.450, -.236, cher, .004, 2) for q in (-1, 1)]
    a = math.atan2(.054, .253); n = len(PARTS)   # ── 앞판 (y 0 → .258, 뒤로 기운 면)
    box(-1.345, -.480, .012, .246, -.004, .003, bpl, .002)   # 왼쪽: 막대 레벨 표시 16 (아래는 믹서가 가린다)
    for k in range(16): x = -1.315 + k * .0525; box(x, x + .020, .148, .236, .002, .0040, acrg, .0006, skip='N'); [box(x + .004, x + .016, .152 + j * .0082, .1575 + j * .0082, .0038, .0044, loff['r' if j > 8 else 'a' if j > 6 else 'g'], skip='N') for j in range(10)]
    box(-.462, -.010, .010, .248, -.004, .002, hblk, .002)   # 가운데 왼쪽: 은색 덱 두 대
    for k in (0, 1):
        y = .016 + k * .115; box(-.455, -.017, y, y + .108, .000, .012, slv, .003, 2, skip='N'); box(-.440, -.290, y + .036, y + .098, .011, .0145, hblk, .002, skip='N'); box(-.428, -.302, y + .050, y + .090, .0140, .0152, acrg, .0006, skip='N'); [disc((-.365 + q * .024, y + .070, .0150), .0065, .0010, kwh, seg=12) for q in (-1, 1)]; box(-.270, -.130, y + .062, y + .096, .011, .0134, acrg, .0008, skip='N')
        [box(-.440 + i * .0265, -.4165 + i * .0265, y + .010, y + .024, .011, .0155, kgy, .0010, skip='N') for i in range(8)]; [disc((-.105 + i * .036, y + .078, .012), .0105, .012, slv, seg=16) for i in (0, 1)]; [box(-.215 + i * .030, -.193 + i * .030, y + .034, y + .046, .011, .0145, kgy, .0010, skip='N') for i in range(6)]; disc((-.030, y + .018, .012), .0026, .0016, loff['r'], seg=8)
    box(.008, .462, .010, .248, -.004, .002, hblk, .002)   # 가운데 오른쪽: 작은 흑백 모니터 두 대
    for x in (.022, .240): box(x, x + .208, .030, .206, .000, .012, hblk, .006, 2, skip='N'); dome(x + .016, x + .192, .052, .192, .0126, .0035, crtg); [disc((x + .050 + i * .030, .040, .012), .0058, .008, hblk, seg=12) for i in range(4)]; box(x + .060, x + .148, .212, .230, .001, .0030, ytape, 0, skip='N')
    box(.480, 1.345, .012, .246, -.004, .003, bpl, .002)   # 오른쪽: 불 들어오는 네모 단추 2줄 · 인터컴 스피커 · 작은 시계 창 · 큰 방송 단추
    for j in (0, 1): [keysq(.520 + i * .040, .066 + j * .060, .002, .030, (krd if i == 0 else kam if i < 3 else kgr if i < 6 else kwh)) for i in range(9)]; [box(.506 + i * .040, .534 + i * .040, .088 + j * .060, .097 + j * .060, .002, .0034, wstrip, 0, skip='N') for i in range(9)]
    ring((.955, .128, .003), .046, .002, hblk, 26, seg=5); [disc((.955 + k * .0085 * C(b), .128 + k * .0085 * S(b), .0028), .0024, .0006, dark, seg=6) for k in range(5) for b in [PI2 * j / max(1, 6 * k) for j in range(max(1, 6 * k))]]; [disc((.952 + q * .024, .046, .002), .011, .013, hblk, seg=14) for q in (-1, 1)]
    box(1.030, 1.180, .150, .206, .002, .0045, hblk, .002, skip='N'); box(1.036, 1.174, .156, .200, .0040, .0052, acry, .0004, skip='N'); [box(1.034 + i * .038, 1.062 + i * .038, .060, .088, .002, .0065, kgy, .0014, skip='N') for i in range(4)]
    box(1.214, 1.322, .070, .190, .002, .006, chrome, .002, skip='N'); box(1.222, 1.314, .078, .182, .005, .014, krd, .004, 2, skip='N')
    shift(n, 0, .791, -.1955, (-a, 0, 0))
    n = len(PARTS)   # ── 상판의 영상 스위처 (단추 두 줄 · 티바)
    box(-.440, .150, .0, .007, -.190, .150, mdrk, .003, 2); [keyt(x, z, m) for z, ms in ((-.050, (krd,) * 1 + (kwh,) * 9), (-.005, (kwh, kwh, kgr) + (kwh,) * 7), (.070, (kam,) * 3 + (kgy,) * 7)) for x, m in zip([-.410 + i * .036 for i in range(10)], ms)]
    box(-.030, -.022, .007, .0076, -.130, .060, dark); box(-.052, .000, .007, .012, -.140, .070, hblk, .002); box(-.029, -.023, .0118, .0124, -.120, .050, dark); tube([(-.026, .010, .012), (-.026, .055, .020)], .0040, chrome, 8); box(-.062, .010, .052, .066, .013, .028, hblk, .006, 3)
    [disc((.045 + i * .034, .006, -.120 + j * .045), .0085, .016, hblk, 'y', 14) for i in range(3) for j in range(3)]; disc((.080, .006, .060), .024, .006, hblk, 'y', 20); tube([(.080, .010, .060), (.080, .046, .064)], .0045, chrome, 8); ball((.080, .050, .065), .0085, hblk, 12, 8); box(-.420, -.250, .007, .0085, -.165, -.110, acrg, .0006); [box(-.225 + i * .030, -.203 + i * .030, .007, .012, -.150, -.132, kgy, .001) for i in range(5)]
    shift(n, 0, top(-.02), -.02, (T, 0, 0))
    goose(.30, top(-.13), -.13, .235, 1.135, .10); phones(.66, top(.10) + .002, .10, .5)
    [hose([(x, .735, -.36), (x + .02, .50, -.385), (x - .03, .25, -.39), (x + .05, .06, -.40)], r, rubber, 6, 4) for x, r in ((-1.10, .007), (-1.02, .005), (-.96, .009), (.86, .007), (.93, .005), (1.05, .008))]; hose([(-1.06, .05, -.40), (-.50, .012, -.44), (.40, .012, -.44), (1.0, .05, -.40)], .010, rubber, 6, 5)
def keyt(x, z, m, s=.026): box(x - s / 2, x + s / 2, .006, .0135, z - s / 2, z + s / 2, m, .0016, skip='B')
def MHSG():   # 창 위 모니터 함 2.24 × .42 × .56 (벽 쪽 z 0): 아이보리 철판 함에 15인치 4:3 모니터 넷, 앞으로 조금 숙임
    X = 1.12; n = len(PARTS); box(-X, X, 0, .485, 0, .300, ivy, .006, 2); box(-X, X, -.012, .497, .285, .312, ivy, .006, 2)
    k = len(PARTS); cx = -.8175; box(cx - .258, cx + .258, .030, .455, .306, .330, hblk, .010, 3); box(cx - .218, cx + .218, .092, .428, .3285, .3310, dark, .002, skip='N'); dome(cx - .212, cx + .212, .098, .422, .3312, .0080, crtg, 10); [disc((cx - .19 + i * .022, .060, .330), .0056, .007, kgy, seg=10) for i in range(5)]; box(cx + .150, cx + .190, .050, .070, .329, .334, kgy, .002); disc((cx + .215, .060, .330), .0032, .0018, loff['g'], seg=8); box(cx - .050, cx + .050, .034, .050, .329, .3306, ytape, 0, skip='N'); clone(k, [(.545 * i, 0, 0, 0) for i in (1, 2, 3)])
    [box(x - .10, x + .10, .10 + j * .03, .112 + j * .03, .008, .020, dark) for x in (-.8, 0, .8) for j in range(3)]; shift(n, 0, .030, .020, (.15, 0, 0)); [(box(x - .020, x + .020, .02, .52, 0, .030, ivy, .003), box(x - .014, x + .014, .015, .040, .0, .30, ivy, .003)) for x in (-.95, .95)]; [hose([(x, .05, .05), (x + .03, -.02, .02), (x + .02, -.10, .012)], .006, rubber, 6, 4) for x in (1.02,)]

# ── 화면 · 책상 · 의자 ──
def tv(W, H, D, m, sx, sy, y0, z1, k=8):   # 브라운관 상자: 앞테 + 뒤로 좁아지는 몸 (화면 가운데 y0)
    box(-W / 2, W / 2, 0, H, z1 - D * .34, z1, m, .012, 3); prism([(z1 - D * .34, .012), (z1 - D * .34, H - .010), (z1 - D * .92, H * .80), (z1 - D, H * .66), (z1 - D, .030), (z1 - D * .9, .012)], -W * .43, W * .43, m); box(-sx / 2 - .013, sx / 2 + .013, y0 - sy / 2 - .013, y0 + sy / 2 + .013, z1 - .001, z1 + .003, hblk, .004, 2, skip='N'); box(-sx / 2, sx / 2, y0 - sy / 2, y0 + sy / 2, z1 + .002, z1 + .0034, dark, .001, skip='N'); dome(-sx / 2, sx / 2, y0 - sy / 2, y0 + sy / 2, z1 + .0036, .007, crtg, k)
def CTVB():   # 14인치 은색 수상기 .38 × .37 × .35
    tv(.38, .345, .36, slv, .285, .214, .205, .175); [box(-.165 + i * .0075, -.1615 + i * .0075, .028, .072, .174, .1755, dark, skip='N') for i in range(18)]; box(.0, .150, .022, .078, .174, .1770, hblk, .002, skip='N'); [box(.012 + i * .024, .030 + i * .024, .044, .056, .176, .180, kgy, .001, skip='N') for i in range(5)]; disc((.140, .034, .176), .0032, .0022, loff['r'], seg=8); [box(x - .02, x + .02, -.001, .006, z - .02, z + .02, rubber) for x in (-.13, .13) for z in (-.10, .12)]
def CPC():   # 콘솔 옆 컴퓨터: 17인치 아이보리 브라운관 · 자판 · 마우스 · 미니타워
    n = len(PARTS); tv(.405, .370, .395, putty, .312, .236, .212, .150, 10); [box(-.05 + i * .022, -.036 + i * .022, .030, .038, .149, .1530, kgy, .001, skip='N') for i in range(4)]; disc((.150, .034, .150), .007, .004, kgy, seg=12); disc((.170, .034, .150), .0026, .002, loff['g'], seg=8); shift(n, .02, .050, -.055); lathe([(.001, 0), (.128, 0), (.130, .008), (.060, .026), (.055, .055), (.001, .055)], (.02, 0, -.09), putty, 26)
    n = len(PARTS); prism([(.080, .004), (.080, .012), (-.080, .030), (-.080, .004)], -.225, .225, putty); [box(-.212 + i * .0218 + (j % 3) * .004, -.1925 + i * .0218 + (j % 3) * .004, .0135, .0200, .0415 - j * .0205, .0590 - j * .0205, kwh if 0 < i < 13 else kgy, .0014, rot=(.112, 0, 0), pivot=(0, .012, .080), skip='B') for j in range(5) for i in range(15 if j else 14)]; box(-.110, .080, .0135, .0195, .0610, .0755, kwh, .0014, rot=(.112, 0, 0), pivot=(0, .012, .080), skip='B'); shift(n, -.01, 0, .165)
    cushion(.300, .002, .155, .062, .105, .034, putty, r=.014, crown=.006, K=20, ex=.6); box(.2995, .3005, .0355, .0385, .110, .150, dark); box(.205, .400, 0, .002, .055, .250, mdrk, .001)
    box(-.500, -.312, .012, .385, -.235, .205, putty, .006, 2); box(-.496, -.316, .016, .381, .204, .214, putty, .008, 3); [box(-.482, -.330, .318 - k * .046, .354 - k * .046, .213, .216, kwh, .002, skip='N') for k in (0, 1)]; box(-.462, -.350, .200, .206, .213, .2155, dark, skip='N'); disc((-.406, .130, .214), .012, .005, kgy, seg=16); disc((-.372, .130, .214), .0028, .002, loff['g'], seg=8); [box(-.500 - .0004, -.4985, .06 + k * .014, .066 + k * .014, -.16, .06, dark) for k in range(8)]; [box(x - .02, x + .02, 0, .014, z - .02, z + .02, rubber) for x in (-.48, -.33) for z in (-.20, .17)]
def CHDK():   # 체리색 사무용 책상 1.20 × .60 × .74 : 녹색 고무판 · 오른쪽 3단 서랍 · 자판 자국
    box(-.60, .60, .712, .740, -.30, .30, cher, .006, 3); box(-.40, .30, .7402, .7425, -.24, .275, emerp, .001); [box(*sorted((q * .588, q * .566)), .015, .712, -.28, .27, cher, .003) for q in (-1, 1)]; box(-.566, .566, .22, .712, -.262, -.246, cher, .002)
    box(.180, .562, .05, .706, -.24, .252, cher, .003); [(box(.186, .556, .056 + k * .218, .268 + k * .218, .252, .268, cher, .004, 2), handle(.330, .412, .190 + k * .218, .268, .0045, .020)) for k in range(3)]; disc((.520, .660, .268), .008, .004, chrome, seg=12)
emerp = mat('emerp', (.030, .135, .075), .42, var=.10, scale=12, wear=.2, wearcol=(.10, .22, .15))
def solid(fn, nu, nv, t, m):   # 곡면 판에 두께를 준다
    bm = bmesh.new(); g = [[bm.verts.new(P(*fn(i / nu, j / nv))) for i in range(nu + 1)] for j in range(nv + 1)]; [bm.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i])) for j in range(nv) for i in range(nu)]; bm.normal_update(); bmesh.ops.solidify(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], thickness=t); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('sd'); bm.to_mesh(me); bm.free(); return add(me, m, smooth=True)
def PLYC():   # 합판 회전의자 .62 × .62 × .83 : 한 장으로 휜 와인색 합판 · 보이는 나사 · 가스통 · 다섯 발
    L = cat([(.205, .425), (.198, .448), (.120, .452), (.0, .438), (-.105, .434), (-.168, .462), (-.196, .530), (-.212, .640), (-.236, .760), (-.250, .826)], 3); W = cat([(.150,), (.196,), (.212,), (.214,), (.196,), (.150,), (.142,), (.180,), (.178,), (.128,)], 3); K = len(L) - 1
    def f(u, v): k = v * K; i = min(K - 1, int(k)); q = k - i; z, y = [L[i][n] + (L[i + 1][n] - L[i][n]) * q for n in (0, 1)]; w = W[i][0] + (W[i + 1][0] - W[i][0]) * q; e = (2 * u - 1); b = min(1, max(0, (v - .5) * 6)); return (e * w, y + .014 * e * e * (1 - b), z + .030 * e * e * b)
    solid(f, 10, K, .011, plyw)
    for x in (-.060, .060): [disc((x, .4375 + dy, z), .0075, .0040, chrome, 'y', 10) for z, dy in ((.060, .008), (-.060, .001))]; disc((x * .8, .570, -.1955), .0070, .006, chrome, seg=10); disc((x * .8, .665, -.2100), .0070, .006, chrome, seg=10)
    box(-.085, .085, .402, .428, -.105, .105, hblk, .006, 2); tube([(.080, .412, .02), (.200, .405, .03), (.225, .400, .03)], .0055, hblk, 6); disc((0, .235, 0), .0165, .17, chrome, 'y', 14); disc((0, .090, 0), .027, .150, kgy, 'y', 16); disc((0, .066, 0), .042, .042, hblk, 'y', 18)
    n = len(PARTS); prism([(.03, .066), (.03, .100), (.285, .070), (.285, .050)], -.017, .017, hblk); disc((0, .036, .285), .010, .022, hblk, 'y', 8); [disc((q * .0145 - .0085, .0255, .288), .0255, .017, black, 'x', 16) for q in (-1, 1)]; box(-.023, .023, .030, .052, .262, .314, hblk, .008, 2); clone(n, [(0, 0, 0, PI2 * k / 5) for k in (1, 2, 3, 4)])

# ── 테이프 선반 ──
VC = [black, black, mdrk, putty, navy, black, paper, wine]
def vhs(x0, x1, y, zf, seed, fill=.97, lean=True):   # 비디오테이프 한 줄 (앞면 zf): 겉상자 .188 × .104 × .026 · 등에 흰 이름표
    R = R_(seed); x = x0
    while x < x1 - .027:
        w = R.uniform(.0255, .0275)
        if R.random() < fill:
            z = zf - R.uniform(0, .010); m = VC[R.randrange(len(VC))]; h = .188 if R.random() < .82 else .204; box(x, x + w - .0008, y, y + h, z - .104, z, m, .0012, skip='BN')
            if R.random() < .85: a = .055 + R.uniform(-.004, .004); box(x + .004, x + w - .005, y + a, y + a + .098, z - .0005, z + .0005, paper if R.random() < .8 else ytape, skip='N'); [box(x + .0085 + j * .005, x + .0095 + j * .005, y + a + .008, y + a + R.uniform(.05, .09), z + .0004, z + .0008, mdrk, skip='N') for j in range(R.choice((1, 2)))]
        x += w
def cds(x0, x1, y, zf, seed):   # CD 케이스 한 줄
    R = R_(seed); x = x0; M = [black, putty, navy, wine, moss, paper, slv, kraft]
    while x < x1 - .011: z = zf - R.uniform(0, .006); box(x, x + .0100, y, y + .125, z - .140, z, M[R.randrange(len(M))], .0006, skip='BN'); R.random() < .7 and box(x + .002, x + .008, y + .012, y + .112, z - .0004, z + .0004, (paper, ytape, putty, kgy)[R.randrange(4)], skip='N'); x += .0106
def caset(x0, x1, y, zf, seed):   # 카세트 케이스 한 줄 (등 .109 높이)
    R = R_(seed); x = x0
    while x < x1 - .018: z = zf - R.uniform(0, .006); box(x, x + .0165, y, y + .109, z - .070, z, (black, mdrk, putty)[R.randrange(3)], .001, skip='BN'); box(x + .003, x + .0135, y + .010, y + .099, z - .0004, z + .0004, paper, skip='N'); x += .0172
def TPSW():   # 벽 테이프 선반 1.20 × .24 × .60 (벽 쪽 z 0) : 참나무 무늬 칸막이 3 × 2
    X, H, D = .60, .60, .235
    for y in (0, .294, .582): box(-X, X, y, y + .018, 0, D, oak, .0015)
    for x in (-X, -.209, .191, X - .018): box(x, x + .018, .018, .582, 0, D, oak, .001)
    box(-X, X, .01, .59, 0, .005, oak, skip='N'); Y = (.018, .312); vhs(-.580, -.212, Y[1], .205, 1); vhs(-.188, .150, Y[1], .205, 2, .96); cds(.212, .575, Y[1], .190, 3); cds(-.580, -.330, Y[0], .190, 4); caset(-.320, -.215, Y[0], .170, 5); vhs(-.188, .186, Y[0], .205, 6, .93); vhs(.212, .44, Y[0], .205, 7); box(.452, .575, Y[0], Y[0] + .085, .03, .20, kraft, .003); box(.470, .560, Y[0] + .085, Y[0] + .088, .05, .18, paper)
def TARC():   # 자료 테이프 선반 1.80 × .30 × 1.90 : 다섯 칸, 해마다 모은 비디오테이프
    X, H, D = .90, 1.90, .15; [box(x - .011, x + .011, 0, H, -D, D, oak, .002) for x in (-X + .011, -.30, .30, X - .011)]; box(-X, X, .0, .06, -D + .01, D - .02, oak, .001); [box(-X + .011, X - .011, y, y + .022, -D, D, oak, .0015) for y in (.06, .43, .72, 1.01, 1.30, 1.59, 1.878)]; box(-X + .01, X - .01, .05, H - .01, -D, -D + .005, oak, skip='N')
    Y = [y + .022 for y in (.43, .72, 1.01, 1.30, 1.59)]; G = [(-.886, -.314), (-.286, .286), (.314, .886)]
    for i, (a, b, s, at) in enumerate(((G[0][0], G[0][1], 11, [(1, 2), (2, 0), (0, 4)]), (G[0][0], G[0][1] - .03, 12, [(1, 1), (2, 3)]), (G[0][0], G[0][1], 13, [(1, 0), (2, 4), (1, 3)]), (G[0][0], G[0][1] - .05, 14, [(2, 2), (2, 1)]))): n = len(PARTS); vhs(a, b, Y[(0, 2, 1, 3)[i]], .125, s, .97); clone(n, [(.60 * c, Y[r] - Y[(0, 2, 1, 3)[i]], 0, 0) for c, r in at])
    cds(-.286, -.02, Y[4], .110, 15); caset(.0, .28, Y[4], .080, 16)
    for x, w, h in ((-.62, .46, .26), (-.02, .50, .28), (.60, .42, .22)): box(x - w / 2, x + w / 2, .083, .083 + h, -.12, .11, kraft, .003); box(x - w / 2 + .02, x + w / 2 - .02, .083 + h, .087 + h, -.10, .09, kraft); box(x - .05, x + .05, .12, .17, .1098, .1106, paper, skip='N')

# ── 창 · 벽 ──
def CRPK():   # 걷어 묶은 커튼 .60 × 1.72 (밑단이 y 0)
    H = 1.70; w = lambda v: .30 - .165 * math.exp(-((v - .58) / .16) ** 2) - .02 * v; grid(lambda u, v, s: ((u - .5) * 2 * w(v), H - v * H + .006 * S(u * PI2 * 7) * v, s * .003 + (.032 + .014 * (1 - w(v) / .30)) * S(u * PI2 * 7) * (.6 + .4 * w(v) / .30)), 42, 12, curr, True, flip=True); y = H * .42; tube([(-.128, y - .02, 0), (-.08, y, .056), (0, y + .004, .070), (.08, y, .056), (.128, y - .02, 0), (.08, y - .015, -.05), (-.08, y - .015, -.05), (-.128, y - .02, 0)], .020, curr, 6, .4)
    [tube([(x, H - .004, 0), (x, H + .014, .004), (x, H + .018, 0)], .003, chrome, 4) for x in [-.26 + k * .087 for k in range(7)]]
def CRPC():   # 쳐 놓은 커튼 한 폭 1.30 × 1.72
    H = 1.70; grid(lambda u, v, s: ((u - .5) * 1.31, H - v * H + .004 * S(u * PI2 * 10) * v, s * .003 + (.030 + .012 * v) * S(u * PI2 * 10 + .5 * S(v * 3)) + .010 * S(u * 7)), 80, 6, curr, True, flip=True); [tube([(x, H - .004, 0), (x, H + .014, .004), (x, H + .018, 0)], .003, chrome, 4) for x in [-.60 + k * .12 for k in range(11)]]
def MIRN(): box(-.165, .165, .025, 1.195, .006, .014, mirr, .001); frame(.38, 1.22, .022, .026, varn, 0, .004); shift(len(PARTS) - 4, 0, .61, 0); box(-.18, .18, .01, 1.21, 0, .006, varn)   # 좁은 전신 거울
def TRCH():   # 벽걸이 비상 손전등 (벽 쪽 z 0)
    box(-.036, .036, .03, .235, 0, .010, black, .004, 2); ring((0, .060, .046), .030, .006, black, 20, 'y', 6); ring((0, .165, .046), .030, .006, black, 20, 'y', 6); [box(-.010, .010, y - .012, y + .012, .006, .020, black, .002) for y in (.060, .165)]
    lathe([(.001, 0), (.022, 0), (.024, .006), (.024, .150), (.030, .170), (.037, .186), (.038, .226), (.036, .232), (.001, .232)], (0, .012, .046), krd, 24); disc((0, .2445, .046), .033, .002, chrome, 'y', 20); [ring((0, .030 + k * .010, .046), .0245, .0012, krd, 20, 'y', 4) for k in range(9)]; box(-.007, .007, .130, .150, .069, .074, black, .002)
def SPKW():   # 벽걸이 스피커 .18 × .22 × .27
    n = len(PARTS); box(-.088, .088, 0, .260, 0, .150, black, .008, 3); box(-.080, .080, .008, .252, .149, .154, mdrk, .003); [disc((-.070 + i * .010, .018 + j * .010, .1538), .0022, .0006, dark, seg=5) for i in range(15) for j in range(24) if (i + j) % 2 == 0]; shift(n, 0, .012, .062, (.18, 0, 0)); box(-.018, .018, .06, .20, 0, .012, mdrk, .002); tube([(0, .13, .01), (0, .13, .075)], .011, mdrk, 8)
def SDRB():   # 방음문 한 짝 .93 × 2.05 × .09 (경첩 x 0 → 손잡이 +x): 두 면 모두 누빈 인조가죽 판 · 가장자리 철판 · 고무 · 막대 손잡이
    W, H, T = .93, 2.05, .036; box(0, W, .006, H, -T, T, mput, .004, 2); [box(a, b, c, d, -T - .004, T + .004, rubber, .002) for a, b, c, d in ((.006, W - .006, .012, .026), (.006, W - .006, H - .020, H - .006), (.006, .020, .012, H - .006), (W - .020, W - .006, .012, H - .006))]
    x0, x1, y0, y1 = .075, W - .115, .26, H - .10; Na, Nb = 5, 9; K = 6   # 누빔: 마름모 5 × 9 (골이 그물눈에 딱 맞게)
    def q(u, v, sg): p, r = u * Na + v * Nb, u * Na - v * Nb; e = min(1, u * 14, (1 - u) * 14, v * 32, (1 - v) * 32); return (x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, sg * (T + .004 + e * (.003 + .017 * (abs(S(math.pi * p)) * abs(S(math.pi * r))) ** .5)))
    grid(lambda u, v, s_: q(u, v, 1), Na * K, Nb * K, leat); grid(lambda u, v, s_: q(u, v, -1), Na * K, Nb * K, leat, flip=True)
    for sg in (-1, 1):
        [box(a, b, c, d, *sorted((sg * (T - .001), sg * (T + .010))), cher, .003, 2) for a, b, c, d in ((x0 - .022, x1 + .022, y1, y1 + .022), (x0 - .022, x1 + .022, y0 - .022, y0), (x0 - .022, x0, y0, y1), (x1, x1 + .022, y0, y1))]
        box(.05, W - .05, .04, .20, *sorted((sg * (T - .001), sg * (T + .003))), alu, .001); z = sg * (T + .055); tube([(W - .055, .84, z), (W - .055, 1.30, z)], .014, chrome, 14); [tube([(W - .055, y, sg * T), (W - .055, y, z)], .009, chrome, 8) for y in (.88, 1.26)]; box(W - .078, W - .032, .72, .80, *sorted((sg * (T - .001), sg * (T + .006))), alu, .002); disc((W - .055, .762, sg * T if sg > 0 else -T - .012), .011, .012, chrome, seg=14)
        [disc((x0 + (x1 - x0) * i / (2 * Na), y0 + (y1 - y0) * j / (2 * Nb), sg * (T + .007) - (.004 if sg < 0 else 0)), .0065, .004, leat, seg=6) for i in range(1, 2 * Na) for j in range(1, 2 * Nb) if (i + j) % 2 == 0]   # 누빔 단추
    [tube([(-.004, y - .055, T * .6), (-.004, y + .055, T * .6)], .011, alu, 10) for y in (.22, 1.02, 1.82)]
def ONAR():   # 방송 중 등 .34 × .11 × .15 (벽 쪽 z 0): 함과 붉은 아크릴 판 (글씨 · 불은 게임에서)
    box(-.170, .170, 0, .150, 0, .082, ivy, .006, 2); box(-.158, .158, .012, .138, .080, .096, krd, .003, 2); box(-.166, .166, .004, .012, .080, .100, ivy, .002); box(-.166, .166, .138, .146, .080, .100, ivy, .002); [box(*sorted((q * .166, q * .158)), .004, .146, .080, .100, ivy, .002) for q in (-1, 1)]; [box(-.06, .06, .149, .1505, .02 + k * .012, .026 + k * .012, dark) for k in range(4)]
def BLRS():   # 파란 두루마리 배경막 2.50 × 2.42
    box(-1.27, 1.27, 2.30, 2.42, -.055, .055, ivy, .008, 2); grid(lambda u, v, s: ((u - .5) * 2.44, 2.31 - v * 2.25, .030 + .004 * S(u * 5 + v * 3) + .10 * max(0, v - .94) * 6 * .1), 12, 14, blus, True, flip=True); disc((-1.23, .055, .030), .012, 2.46, alu, 'x', 10); tube([(1.20, 2.31, .06), (1.20, 1.10, .06)], .002, white, 5); disc((1.20, 1.08, .06), .008, .03, white, 'y', 8)
def CBLW():   # 케이블 걸이 .92 × .17 × .62 (벽 쪽 z 0): 판에 박은 고리 다섯 · 감아 건 케이블
    box(-.46, .46, .54, .62, 0, .018, oak, .003); R = R_(9)
    for k, (m, r, nl) in enumerate(((rubber, .0042, 8), (rubber, .0052, 6), (kgy, .0040, 7), (rubber, .0036, 9), (orng, .0055, 5))):
        x = -.36 + k * .18; tube([(x, .585, .016), (x, .580, .060), (x, .570, .100), (x, .585, .125)], .0055, chrome, 7); a, b = R.uniform(.056, .072), R.uniform(.15, .20)
        for j in range(nl): A, B_, z = a + R.uniform(-.010, .010), b + R.uniform(-.018, .012), .030 + j * .0095 + R.uniform(-.002, .002); tube([(x + A * S(t) * (1 if C(t) < .6 else .75), .575 - B_ + B_ * C(t), z + .004 * S(2 * t)) for t in [PI2 * i / 18 for i in range(19)]], r, m, 5)
        tube([(x + a * .5 * S(t), .575 - b * .9 + .010 * C(t), .062 + .045 * C(t)) for t in [PI2 * i / 10 for i in range(11)]], .005, (ytape, white)[k % 2], 5); hose([(x + a, .40, .07), (x + a + .012, .28, .075), (x + a - .01, .20, .07)], r, m, 5, 4); disc((x + a - .010, .160, .070), .0085, .045, (chrome, black)[k % 2], 'y', 10)

# ── 스튜디오 ──
def NDSK():   # 뉴스 데스크 1.80 × .70 × .765 (방청 쪽 +z): 짙은 녹색 유리 상판 · 흰 철관 다리 · 연회색 앞판 · 원고 · 거위목 마이크
    X, Z = .90, .35; box(-X, X, .735, .747, -Z, Z, gtop, .003, 2); [disc((x, .727, z), .020, .008, chrome, 'y', 14) for x in (-.80, .80) for z in (-.26, .26)]
    for q in (-1, 1): [tube([(q * .80, .02, z), (q * .80, .727, z)], .021, wtub, 14) for z in (-.26, .26)]; [tube([(q * .80, y, -.26), (q * .80, y, .26)], .013, wtub, 10) for y in (.10, .66)]; [disc((q * .80, 0, z), .026, .020, rubber, 'y', 12) for z in (-.26, .26)]
    [tube([(-.80, y, -.26 if y < .3 else .26), (.80, y, -.26 if y < .3 else .26)], .013, wtub, 10) for y in (.10, .66)]; box(-.86, .86, .12, .70, .284, .302, lgr, .004, 2); box(-.86, .86, .10, .125, .280, .308, cher, .004, 2); box(-.86, .86, .695, .720, .280, .308, cher, .004, 2); disc((0, .43, .302), .110, .004, wtub, seg=36); ring((0, .43, .306), .110, .004, cher, 40, seg=6)
    goose(-.30, .747, .02, -.36, 1.00, -.16); goose(.30, .747, .02, .36, 1.00, -.16); [sheet(x, z, .21, .297, .7485 + k * .0006, paper, a) for x, z, a, k in ((-.52, -.14, .06, 0), (-.52, -.14, .02, 1), (.55, -.13, -.05, 0), (.55, -.13, -.10, 1))]
def FLWR():   # 노란 조화 한 단
    lathe([(.001, 0), (.032, 0), (.040, .02), (.046, .055), (.036, .085), (.030, .100), (.036, .112), (.030, .110), (.001, .10)], (0, 0, 0), porc, 24); R = R_(3)
    for k in range(17):
        a, r, y = R.uniform(0, PI2), R.uniform(.02, .135), R.uniform(.15, .235); x, z = r * C(a), r * .62 * S(a); hose([(0, .09, 0), (x * .4, .13 + y * .15, z * .4), (x, y, z)], .0018, leafg, 4, 3); n = len(PARTS); [cushion(.013 * C(b), 0, .013 * S(b), .021, .021, .006, ylf, r=.004, crown=.003, K=4) for b in [PI2 * j / 6 for j in range(6)]]; ball((0, .006, 0), .0065, kam, 8, 5); shift(n, x, y, z, (S(a) * .7 * r / .135, 0, -C(a) * .7 * r / .135))
        if k % 2: solid(lambda u, v, x=x, z=z, y=y, a=a: (x * .7 + .05 * v * C(a) + .010 * (u - .5) * S(math.pi * v) * -S(a), y * .75 + .03 * S(v * 2), z * .7 + .05 * v * S(a) + .010 * (u - .5) * S(math.pi * v) * C(a)), 2, 5, .0008, leafg)
ylf = mat('ylf', (.78, .52, .03), .8, var=.10, wear=0); leafg = mat('leafg', (.05, .15, .045), .7, var=.12, wear=0); porc = mat('porcb', (.72, .71, .67), .15, var=.02, wear=0)
def BDRP():   # 학교 항공 사진 배경막 3.10 × .12 × 2.25 : 천장에서 내린 쇠줄 · 위아래 관 · 인쇄 천 2.94 × 2.06
    [tube([(-1.55, y, 0), (1.55, y, 0)], .018, wtub, 12) for y in (2.18, .070)]; [disc((q * 1.55 - .012, y, 0), .022, .024, black, 'x', 12) for q in (-1, 1) for y in (2.18, .070)]; [tube([(x, 2.18, 0), (x, 2.25, 0)], .004, chrome, 5) for x in (-1.3, 0, 1.3)]
    pic = BCS + 'aerial.webp'; m = mat('aerial', None, .62, 0, img=pic, plane=((-1.47, .085, 0), (2.94, 0, 0), (0, 2.085, 0)), var=.02, wear=0, ao=.2, dense=2.2) if have('aerial.webp') else blus
    grid(lambda u, v, s: ((u - .5) * 2.94, 2.17 - v * 2.085, s * .001 + .0225 * (1 - 2 * abs(v - .5)) * 0 + .006 * S(u * 9 + v * 2) + .005 * S(u * 4 - v * 5)), 24, 16, m, False, flip=True); grid(lambda u, v, s: ((u - .5) * 2.94, 2.17 - v * 2.085, -.004 + .006 * S(u * 9 + v * 2) + .005 * S(u * 4 - v * 5)), 12, 8, bakb, False); [disc((-1.38 + k * .23, 2.158, .008), .009, .004, chrome, seg=10) for k in range(13)]
def CAMT():   # MiniDV 캠코더 + 삼각대 .86 × .86 × 1.52 (렌즈 +z)
    n = len(PARTS); a = .43; tube([(.030, .86, .018), (.215, .43, .124)], .0135, black, 10); tube([(.205, .45, .118), (.360, .060, .208)], .0095, chrome, 8); box(.180, .226, .425, .470, .095, .150, hblk, .006, 2); tube([(.345, .085, .199), (.372, .026, .215)], .0115, black, 8); disc((.375, 0, .2165), .018, .028, rubber, 'y', 12); tube([(.355, .075, .205), (.060, .095, .035)], .006, hblk, 6); clone(n, [(0, 0, 0, PI2 / 3), (0, 0, 0, PI2 * 2 / 3)])
    disc((0, .080, 0), .038, .030, hblk, 'y', 16); disc((0, .52, 0), .015, .60, chrome, 'y', 12); disc((0, .83, 0), .045, .070, black, 'y', 18); lathe([(.001, 0), (.050, 0), (.055, .012), (.040, .034), (.044, .060), (.050, .075), (.001, .078)], (0, .985, 0), black, 22); disc((-.060, 1.090, 0), .036, .120, hblk, 'x', 20); box(-.038, .038, 1.105, 1.150, -.060, .070, hblk, .008, 3); box(-.030, .030, 1.150, 1.166, -.080, .095, mdrk, .004, 2); hose([(.066, 1.09, 0), (.095, 1.07, -.05), (.135, 1.00, -.26), (.150, .97, -.36)], .0065, chrome, 8, 4); tube([(.146, .976, -.31), (.156, .955, -.43)], .0125, rubber, 10)
    Y = 1.166; box(-.056, .050, Y, Y + .112, -.170, .100, cambd, .014, 4); box(-.050, .044, Y + .018, Y + .100, .096, .150, cambd, .016, 4); disc((-.003, Y + .060, .148), .044, .050, hblk, seg=24); ring((-.003, Y + .060, .178), .0445, .003, rubber, 26, seg=5); prism([(.196, Y + .014), (.196, Y + .106), (.262, Y + .122), (.262, Y - .002)], -.066, .060, black); box(-.054, .048, Y + .008, Y + .112, .2605, .2632, dark, .002); disc((-.003, Y + .060, .2625), .034, .0012, acrg, seg=22)
    box(-.012, .012, Y + .112, Y + .150, .062, .100, cambd, .005, 2); box(-.012, .012, Y + .112, Y + .150, -.130, -.092, cambd, .005, 2); box(-.014, .014, Y + .146, Y + .170, -.135, .120, cambd, .009, 3); disc((-.030, Y + .176, .010), .0115, .200, rubber, seg=14); [ring((-.030, Y + .176, z), .0135, .004, hblk, 16, seg=5) for z in (.060, .110)]; box(-.030, .000, Y + .160, Y + .170, .070, .100, hblk, .003)
    box(.050, .058, Y + .020, Y + .100, -.140, .030, hblk, .003); n = len(PARTS); box(0, .098, 0, .074, -.006, .006, cambd, .004, 2); box(.007, .091, .007, .067, .0055, .0065, crtg, .001); turn_all(n, (0, -2.5, 0)); shift(n, .058, Y + .022, .030); lathe([(.001, 0), (.019, 0), (.021, .010), (.019, .040), (.024, .050), (.001, .052)], (0, 0, 0), rubber, 18); m_ = len(PARTS) - 1; shift(m_, -.004, Y + .098, -.165, (-HP * .82, 0, 0)); box(-.050, .045, Y + .012, Y + .060, -.205, -.168, black, .006, 2); disc((-.045, Y + .085, -.172), .0035, .003, loff['r'], seg=8)
    hose([(.030, Y + .030, -.200), (.055, Y - .10, -.215), (.030, .80, -.10), (.028, .45, -.05), (.060, .10, -.08), (.12, .012, -.28), (.02, .010, -.42)], .0042, rubber, 6, 4)
cambd = mat('cambd', (.058, .060, .066), .42, .15, var=.08, wear=.35, wearcol=(.20, .20, .21))
def turn_all(n, rot): [turn(o, rot, (0, 0, 0)) for o in PARTS[n:]]
def LPIP():   # 천장 조명 관 3.40 : 매달린 관 · 작은 무대등 다섯 (비추는 쪽 +z, 아래로)
    tube([(-1.70, .30, 0), (1.70, .30, 0)], .0215, wtub, 14); [disc((q * 1.70 - .01, .30, 0), .024, .02, black, 'x', 12) for q in (-1, 1)]; [(tube([(x, .30, 0), (x, .478, 0)], .006, chrome, 6), disc((x, .466, 0), .030, .012, chrome, 'y', 14), ring((x, .30, 0), .026, .005, chrome, 16, 'x', 6)) for x in (-1.45, 0, 1.45)]
    n = len(PARTS); k = n; x = 0; lathe([(.001, 0), (.042, 0), (.052, .010), (.056, .055), (.056, .150), (.063, .160), (.063, .178), (.001, .170)], (0, 0, 0), black, 22); disc((0, .1705, 0), .054, .002, lens, 'y', 20); [ring((0, .030 + i * .016, 0), .0575, .0022, hblk, 22, 'y', 4) for i in range(5)]; box(-.071, .071, .176, .182, -.071, .071, black, .002, skip='TB')
    for q in range(4): m_ = len(PARTS); solid(lambda u, v: ((u - .5) * (.120 + .05 * v), .182 + .085 * v, .068 + .060 * v), 1, 1, .0015, black); turn_all(m_, (0, HP * q, 0))
    turn_all(k, (HP + .62, 0, 0)); shift(k, 0, .100, .030); [box(*sorted((q * .070, q * .074)), .075, .245, .055, .085, hblk, .001) for q in (-1, 1)]; box(-.074, .074, .238, .246, .050, .090, hblk, .001); disc((0, .240, .070), .008, .050, chrome, 'y', 8); box(-.018, .018, .270, .330, -.030, .032, hblk, .004); disc((.018, .30, 0), .006, .03, chrome, 'x', 8); [disc((q * .074 - .008, .112, .070), .012, .016, chrome, 'x', 10) for q in (-1, 1)]; hose([(0, .13, -.045), (.02, .20, -.06), (.05, .27, -.035), (.09, .29, -.026)], .004, rubber, 5, 4)
    shift(k, -1.30, 0, 0); clone(k, [(.65 * i, 0, 0, 0) for i in (1, 2, 3, 4)]); hose([(-1.68, .325, .01), (-.8, .327, .012), (.4, .326, .010), (1.62, .327, .012), (1.60, .47, .01)], .0085, rubber, 6, 4)
lens = mat('lens', (.42, .44, .44), .12, var=.08, scale=30, wear=0)
def DMIC_(x, y, z, ry):   # 탁상 마이크 (머리 +z)
    n = len(PARTS); lathe([(.001, 0), (.060, 0), (.062, .006), (.052, .016), (.012, .022), (.001, .022)], (0, 0, 0), hblk, 26); tube([(0, .02, 0), (0, .120, 0)], .0065, chrome, 10); box(-.012, .012, .112, .136, -.014, .014, black, .004, 2); m_ = len(PARTS); lathe([(.001, -.075), (.0105, -.074), (.0125, -.02), (.016, .015), (.0165, .022), (.001, .022)], (0, 0, 0), mdrk, 18); lathe([(.0165, .022), (.023, .030), (.025, .048), (.020, .066), (.001, .073)], (0, 0, 0), chrome, 20); turn_all(m_, (.95, 0, 0)); shift(m_, 0, .146, .020); hose([(0, .118, -.060), (0, .07, -.085), (.02, .012, -.09), (.06, .006, -.11), (.10, .006, -.08)], .003, rubber, 5, 4); shift(n, x, y, z, (0, ry, 0))
def RDTB():   # 라디오 탁자 1.20 × .70 × .73 (진행자 +z): 녹색 천을 씌운 상판 · 마이크 둘 · 헤드폰 둘 · 원고 · 작은 시계
    [tube([(x, .012, z), (x, .70, z)], .016, wtub, 10) for x in (-.55, .55) for z in (-.30, .30)]; [disc((x, 0, z), .021, .014, rubber, 'y', 10) for x in (-.55, .55) for z in (-.30, .30)]; box(-.58, .58, .695, .722, -.33, .33, oak, .003)
    def f(u, v, s_):
        x, z = (u - .5) * 1.60, (v - .5) * 1.10; dx, dz = max(0, abs(x) - .592), max(0, abs(z) - .342); m = min(dx, dz); w = .009 * S(x * 21) * min(1, dz * 9) * (1 - min(1, dx * 9)) + .009 * S(z * 23) * min(1, dx * 9) * (1 - min(1, dz * 9)); t = s_ * .0008
        X = min(abs(x), .592) + ((.010 if dx else 0) + .32 * m + .06 * max(0, dx - dz) * (m > 0) + (w + t if dx else 0)); Z = min(abs(z), .342) + ((.010 if dz else 0) + .32 * m + .06 * max(0, dz - dx) * (m > 0) + (w + t if dz else 0)); return (math.copysign(X, x), .7255 + (0 if dx or dz else t) - math.hypot(dx, dz) * .97, math.copysign(Z, z))
    grid(f, 48, 34, emer, True, flip=True); DMIC_(-.33, .727, -.02, 0); DMIC_(.33, .727, -.02, 0); phones(-.06, .728, .02, .4); phones(.52, .728, .14, -1.1)
    [sheet(x, z, .21, .297, .7285 + k * .0006, paper, a) for x, z, a, k in ((-.34, .19, .05, 0), (-.34, .19, -.02, 1), (.24, .19, -.06, 0), (.24, .19, .03, 1))]; lathe([(.001, 0), (.046, 0), (.050, .006), (.050, .030), (.046, .036), (.001, .036)], (0, 0, 0), kwh, 28); m_ = len(PARTS) - 1; disc((0, .0362, 0), .042, .0008, paper, 'y', 26); turn_all(m_, (HP - .25, 0, 0)); shift(m_, .02, .776, -.24); box(.0, .04, .727, .732, -.262, -.215, kwh, .002)

# ── 장비실 ──
def ashelf(ys, H=1.80):   # 구멍 뚫린 앵글 선반 1.20 × .45
    X, Z = .60, .225
    for a in (-1, 1):
        for b in (-1, 1):
            box(*sorted((a * X, a * (X - .038))), 0, H, *sorted((b * Z, b * (Z - .003))), ivy, 0); box(*sorted((a * X, a * (X - .003))), 0, H, *sorted((b * Z, b * (Z - .038))), ivy, 0); [box(*sorted((a * (X - .014), a * (X - .024))), y, y + .022, *sorted((b * (Z + .0004), b * (Z - .0002))), dark, 0) for y in [.08 + k * .085 for k in range(20)]]
    for y in ys: box(-X + .004, X - .004, y - .030, y, -Z + .004, Z - .004, ivy, .002); [disc((a * (X - .019), y - .015, b * Z - (.005 if b < 0 else 0)), .008, .005, chrome, seg=6) for a in (-1, 1) for b in (-1, 1)]
def carton(x, y, z, w, h, d, ry=0): n = len(PARTS); box(-w / 2, w / 2, 0, h, -d / 2, d / 2, kraft, .003); box(-w / 2 - .0004, w / 2 + .0004, h - .0004, h + .0008, -.024, .024, tapeb); box(-.024, .024, h - .06, h, d / 2 - .0002, d / 2 + .0007, tapeb); box(-w * .30, -w * .05, h * .35, h * .62, d / 2, d / 2 + .0010, paper, skip='N'); shift(n, x, y, z, (0, ry, 0))
tapeb = mat('tapeb', (.40, .27, .12), .35, var=.05, wear=0)
def oldamp(x, y, z, w=.44, h=.15, d=.30, m=None, ry=0):   # 오래된 회색 앰프: 바늘 계기 · 손잡이 · 토글
    n = len(PARTS); m = m or lgrey; box(-w / 2, w / 2, .008, h, -d / 2, d / 2 - .006, m, .004, 2); box(-w / 2 + .004, w / 2 - .004, .012, h - .004, d / 2 - .007, d / 2, slv, .002); q = d / 2; box(-w * .44, -w * .24, h * .36, h * .82, q - .001, q + .004, hblk, .002, skip='N'); box(-w * .43, -w * .25, h * .40, h * .78, q + .0035, q + .0045, paper, 0, skip='N'); box(-w * .34 - .0006, -w * .34 + .0006, h * .42, h * .72, q + .0044, q + .0050, black, rot=(0, 0, .5), pivot=(-w * .34, h * .42, q), skip='N')
    [disc((-w * .16 + i * w * .105, h * .58, q), .0125, .016, hblk, seg=14) for i in range(5)]; [tube([(-w * .16 + i * w * .105, h * .24, q), (-w * .16 + i * w * .105, h * .24 + .006, q + .014)], .0028, chrome, 6) for i in range(5)]; box(w * .37, w * .45, h * .34, h * .70, q - .001, q + .005, krd, .002, skip='N'); [disc((a, 0, b), .012, .010, rubber, 'y', 8) for a in (-w * .4, w * .4) for b in (-d * .38, d * .38)]; shift(n, x, y, z, (0, ry, 0))
lgrey = mat('lgreyb', (.30, .315, .31), .5, .1, var=.07, wear=.5, wearcol=(.22, .17, .13), **painted)
def reel(x, y, z, ry=0):   # 세워 쓰는 옛 릴 녹음기 .44 × .22 × .42
    n = len(PARTS); box(-.22, .22, .01, .42, -.10, .085, mdrk, .006, 2); box(-.212, .212, .018, .412, .084, .092, slv, .002)
    for q in (-1, 1): c = (q * .104, .290, .100); disc((c[0], c[1], .092), .016, .026, chrome, seg=16); [disc((c[0], c[1], zz), .092, .0014, slv, seg=30) for zz in (.098, .112)]; disc((c[0], c[1], .0995), .070 if q < 0 else .046, .012, rtape, seg=28); [box(c[0] - .012, c[0] + .012, c[1] + .034, c[1] + .076, .1134, .1142, dark, .004, rot=(0, 0, k * PI2 / 3), pivot=c, skip='N') for k in range(3)]
    box(-.055, .055, .150, .190, .091, .112, hblk, .004, 2); tube([(-.175, .245, .106), (-.050, .172, .108), (.050, .172, .108), (.150, .250, .106)], .0012, rtape, 4); [(box(q * .150 - .034, q * .150 + .034, .098, .142, .091, .096, hblk, .002, skip='N'), box(q * .150 - .030, q * .150 + .030, .102, .138, .0955, .0965, paper, 0, skip='N')) for q in (-1, 1)]; [box(-.105 + i * .036, -.073 + i * .036, .040, .074, .091, .106, hblk if i != 5 else krd, .002, skip='N') for i in range(6)]; [disc((q * .165, .062, .092), .014, .016, hblk, seg=16) for q in (-1, 1)]; [disc((a, 0, 0), .014, .012, rubber, 'y', 8) for a in (-.18, .18)]; shift(n, x, y, z, (0, ry, 0))
rtape = mat('rtape', (.070, .035, .022), .35, var=.06, wear=0)
def megap(x, y, z, ry=0):   # 확성기 (나팔 +z)
    n = len(PARTS); lathe([(.026, 0), (.030, .05), (.044, .12), (.075, .19), (.112, .235), (.116, .240), (.108, .236), (.070, .186), (.001, .10)], (0, 0, 0), white, 26); disc((0, -.075, 0), .034, .080, krd, 'y', 20); turn_all(n, (HP, 0, 0)); box(-.014, .014, -.135, -.02, -.055, -.020, hblk, .006, 2); shift(n, x, y + .118, z, (0, ry, 0))
def ttable(x, y, z, ry=0):   # 턴테이블
    n = len(PARTS); box(-.215, .215, .012, .095, -.17, .17, walnut, .004, 2); box(-.208, .208, .095, .100, -.163, .163, slv, .002); disc((-.045, .100, 0), .142, .014, hblk, 'y', 36); disc((-.045, .114, 0), .132, .003, rubber, 'y', 34); disc((-.045, .117, 0), .003, .012, chrome, 'y', 6); disc((.155, .100, -.10), .024, .026, chrome, 'y', 18); hose([(.155, .130, -.10), (.150, .132, .02), (.105, .126, .085)], .004, chrome, 6, 4); box(.088, .112, .116, .128, .080, .104, hblk, .003); [disc((.150 + i * .03, .100, .13), .010, .012, chrome, 'y', 12) for i in (0, 1)]; [disc((a, 0, b), .016, .012, rubber, 'y', 10) for a in (-.17, .17) for b in (-.13, .13)]; shift(n, x, y, z, (0, ry, 0))
def ASHA():   # 장비실 선반 1: 셋째 칸은 장치 자리로 비워 둔다
    ashelf((.10, .54, .98, 1.42, 1.79)); carton(-.36, .10, 0, .40, .30, .36, .04); carton(.10, .10, .01, .36, .25, .34, -.05); carton(.43, .10, -.02, .26, .34, .32, .02); oldamp(-.33, .54, .02, ry=.05); oldamp(-.32, .69, .01, .42, .11, .28, taup, -.04); reel(.24, .54, 0, -.06); carton(-.34, 1.42, 0, .42, .24, .36, -.03); megap(.06, 1.42, .02, .5); megap(.30, 1.42, .0, -.2); hose([(-.55, 1.80, .02), (-.2, 1.835, -.03), (.3, 1.835, .02), (.56, 1.81, -.04)], .032, linen, 10, 4)
def ASHB():   # 장비실 선반 2: 턴테이블 · 옛 기기 · 접은 삼각대 · 상자
    ashelf((.10, .54, .98, 1.42, 1.79)); [tube([(-.50, .125 + k * .055, -.12 + k * .10), (.46, .135 + k * .055, -.10 + k * .10)], .021, (black, mdrk, black)[k], 10) for k in range(3)]; [tube([(-.50, .125 + k * .055, -.12 + k * .10), (-.56, .125 + k * .055, -.12 + k * .10)], .013, chrome, 8) for k in range(3)]; ttable(-.33, .54, 0, .05); oldamp(.25, .54, .01, .48, .17, .32, mput, -.04); carton(-.36, .98, .01, .40, .30, .34, -.04); reel(.10, .98, -.02, .05); box(.36, .56, .98, 1.26, -.12, .12, tolex, .008, 3); ring((.46, 1.09, .121), .072, .004, mdrk, 24, seg=6); disc((.46, 1.09, .118), .070, .003, dark, seg=24); disc((.46, 1.21, .118), .024, .004, mdrk, seg=16)
    vhs(-.56, -.10, 1.42, .14, 21, .92); carton(.12, 1.42, 0, .34, .20, .32, .06); carton(.42, 1.42, .01, .24, .26, .30, -.04); carton(-.30, 1.79, 0, .44, .20, .34, .05)
def TDEV():   # 스스로 돌던 장치 .96 × .36 × .30 : 옛 카세트 덱 · 24시간 기계식 타이머 · 작은 앰프 · 밀폐 축전지 두 개 · 집게 전선
    n = len(PARTS); box(-.215, .215, .010, .118, -.13, .115, mdrk, .004, 2); box(-.213, .213, .012, .116, .114, .120, slv, .002); box(-.198, -.055, .034, .108, .119, .1235, hblk, .002, skip='N'); box(-.186, -.067, .050, .100, .123, .1242, acrg, .0006, skip='N'); [disc((-.1265 + q * .022, .075, .1240), .0068, .0010, kwh, seg=12) for q in (-1, 1)]; [box(-.200 + i * .0255, -.1775 + i * .0255, .015, .029, .119, .127, kgy if i != 5 else krd, .001, skip='N') for i in range(6)]
    [(box(a, a + .060, .066, .104, .119, .1225, hblk, .001, skip='N'), box(a + .003, a + .057, .070, .100, .1222, .1230, paper, 0, skip='N')) for a in (-.036, .032)]; [disc((-.020 + i * .034, .040, .120), .0095, .012, hblk, seg=14) for i in range(4)]; disc((.190, .092, .1195), .0030, .0022, loff['r'], seg=8); box(.176, .204, .030, .058, .119, .125, hblk, .002, skip='N'); [disc((a, 0, b), .012, .012, rubber, 'y', 8) for a in (-.18, .18) for b in (-.10, .09)]; shift(n, -.26, 0, 0, (0, .05, 0))
    box(.005, .335, .0, .032, .050, .105, kwh, .006, 2); [(disc((.045 + i * .062, .0315, .0775), .019, .0008, putty, 'y', 18), [disc((.045 + i * .062 + q * .0065, .0320, .0775), .0022, .0006, dark, 'y', 6) for q in (-1, 1)]) for i in range(5)]; box(.300, .328, .032, .040, .062, .092, krd, .002)
    n = len(PARTS); box(-.036, .036, 0, .118, -.026, .018, kwh, .006, 3); disc((0, .060, .017), .0335, .008, white, seg=36); [box(-.0016, .0016, .0260, .0335, .0245, .0285, (krd if 20 < k < 23 else kwh), 0, rot=(0, 0, PI2 * k / 48), pivot=(0, .060, 0), skip='N') if 0 else box(-.0014, .0014, .0855, .0935, .0165, .0275, (krd if k in (31, 32, 33) else kwh), 0, rot=(0, 0, PI2 * k / 48), pivot=(0, .060, 0)) for k in range(48)]; disc((0, .060, .025), .0215, .003, kwh, seg=28); disc((0, .060, .028), .006, .004, kgy, seg=12); prism([(.0275, .098), (.0275, .106), (.0245, .102)], -.004, .004, krd); disc((0, .060, -.045), .016, .020, kwh, seg=16); shift(n, .045, .034, .078)   # 타이머: 콘센트에 꽂혀 서 있다
    n = len(PARTS); box(-.115, .115, .008, .068, -.09, .085, lgrey, .004, 2); [disc((-.085 + i * .030, .040, .085), .0088, .013, hblk, seg=14) for i in range(5)]; box(.072, .092, .026, .054, .084, .090, krd, .002, skip='N'); disc((.060, .042, .085), .0026, .002, loff['g'], seg=8); [disc((a, 0, b), .010, .010, rubber, 'y', 8) for a in (-.09, .09) for b in (-.07, .06)]; shift(n, .20, 0, -.075, (0, -.06, 0))
    for k, x in enumerate((.395, .395)): z = -.085 + k * .115; box(x - .075, x + .075, 0, .092, z - .049, z + .049, black, .004, 2); box(x - .072, x + .072, .092, .096, z - .046, z + .046, mdrk, .002); [(box(x + q * .056 - .008, x + q * .056 + .008, .096, .106, z - .006, z + .006, (krd, hblk)[q > 0], .001), box(x + q * .056 - .005, x + q * .056 + .005, .104, .130, z - .012, z + .012, (krd, hblk)[q > 0], .003)) for q in (-1, 1)]; box(x - .055, x + .055, .030, .068, z + .049, z + .0497, paper, skip='N')
    hose([(.339, .128, -.085), (.30, .17, -.06), (.24, .15, -.10), (.23, .075, -.165)], .0034, krd, 6, 5); hose([(.451, .128, .030), (.46, .19, .0), (.36, .20, -.11), (.27, .08, -.170)], .0034, hblk, 6, 5); hose([(.451, .126, -.085), (.462, .150, -.03), (.40, .150, .0), (.339, .126, .030)], .0034, hblk, 6, 5); hose([(-.10, .06, -.13), (.02, .04, -.165), (.10, .05, -.165), (.17, .04, -.165)], .003, rubber, 5, 4); hose([(-.06, .03, -.13), (.0, .02, .0), (.02, .06, .07), (.10, .045, .080)], .0032, rubber, 5, 4); hose([(.004, .016, .078), (-.03, .008, .12), (-.20, .006, .15), (-.46, .006, .13)], .0036, kwh, 5, 4)
def BATB():   # 바닥 축전지함 .48 × .32 × .33
    box(-.24, .24, .02, .33, -.16, .155, ivy, .006, 2); box(-.226, .226, .036, .316, .153, .161, ivy, .003); louv(-.16, .16, .235, 4, .018, .161, ivy, .006); [box(-.16, .16, .2365 + k * .018, .2445 + k * .018, .1608, .1614, dark, skip='N') for k in range(4)]; disc((.190, .180, .161), .008, .004, chrome, seg=12); [box(x - .03, x + .03, 0, .02, z - .03, z + .03, black) for x in (-.18, .18) for z in (-.10, .10)]; hose([(.10, .20, -.16), (.12, .26, -.175), (.20, .34, -.15), (.262, .30, -.12)], .009, rubber, 6, 4)
def TRPS():   # 사물함 위 우승컵 셋 · 상패 둘 .95 × .22 × .38
    for x, s, m in ((-.38, 1., gold), (-.18, .78, slv), (.02, .88, gold)): n = len(PARTS); box(-.055, .055, 0, .055, -.055, .055, marb, .004, 2); box(-.040, .040, .018, .040, .055, .0565, gold, .001, skip='N'); lathe([(.001, .055), (.030, .055), (.026, .064), (.010, .078), (.008, .110), (.014, .124), (.010, .134), (.026, .160), (.046, .200), (.054, .250), (.056, .262), (.050, .260), (.001, .19)], (0, 0, 0), m, 26); lathe([(.056, .262), (.040, .285), (.012, .300), (.008, .312), (.001, .335)], (0, 0, 0), m, 24); [tube([(q * .048, .205, 0), (q * .082, .215, 0), (q * .088, .245, 0), (q * .056, .250, 0)], .0045, m, 6) for q in (-1, 1)]; [o.data.transform(__import__('mathutils').Matrix.Scale(s, 4)) for o in PARTS[n:]]; shift(n, x, 0, .0)
    for x, w, h in ((.215, .19, .25), (.395, .12, .17)): n = len(PARTS); box(-w / 2, w / 2, 0, h, -.008, .008, cwood, .003, 2); box(-w / 2 + .016, w / 2 - .016, .030, h - .018, .008, .0095, gold, .001, skip='N'); shift(n, x, .004, .02, (-.20, 0, 0))
def CLTA():   # 탁자 위 잡동사니 .50 × .34 : 카세트 · DV 테이프 · 사인펜 · 이름표 테이프 · CD
    R = R_(4)
    for k in range(5): n = len(PARTS); box(-.0545, .0545, 0, .0165, -.035, .035, (black, mdrk, putty)[k % 3], .001); box(-.044, .044, .0165, .0168, -.026, .020, paper); shift(n, -.16 + R.uniform(-.006, .006), k * .0167, -.06, (0, R.uniform(-.14, .14), 0))
    for k in range(6): n = len(PARTS); box(-.0335, .0335, 0, .0125, -.0245, .0245, (kwh, mdrk, navy)[k % 3], .001); shift(n, .0 + (k % 2) * .075, (k // 2) * .0127, .09, (0, R.uniform(-.1, .1), 0))
    [tube([(-.05 + k * .016, .006, -.13), (-.02 + k * .018, .006, .0 - k * .01)], .0055, (navy, krd, black, moss)[k], 8) for k in range(4)]; ring((.155, .012, -.04), .030, .009, ytape, 24, 'y', 6); disc((.155, .003, -.04), .023, .018, kraft, 'y', 20); [box(.10, .242, .0004 + k * .0105, .0100 + k * .0105, .040, .165, (putty, black, wine)[k], .001, rot=(0, .08 * k, 0)) for k in range(3)]; box(-.24, -.06, 0, .0022, .045, .165, paper, 0, rot=(0, .15, 0))

_ = 1024; H5 = 512; Q = 256
KIT = dict(PARK=(PARK, _), AVRK=(AVRK, _), CNSL=(CNSL, _), MHSG=(MHSG, H5), CTVB=(CTVB, H5), CPC=(CPC, H5), CHDK=(CHDK, H5), PLYC=(PLYC, H5), TPSW=(TPSW, _), TARC=(TARC, _), CRPK=(CRPK, H5), CRPC=(CRPC, H5), MIRN=(MIRN, Q), TRCH=(TRCH, Q), SPKW=(SPKW, Q), SDRB=(SDRB, _), ONAR=(ONAR, Q), BLRS=(BLRS, Q), CBLW=(CBLW, H5),
           NDSK=(NDSK, _), FLWR=(FLWR, Q), BDRP=(BDRP, _), CAMT=(CAMT, _), LPIP=(LPIP, H5), RDTB=(RDTB, _), ASHA=(ASHA, _), ASHB=(ASHB, _), TDEV=(TDEV, _), BATB=(BATB, Q), TRPS=(TRPS, H5), CLTA=(CLTA, H5))
if __name__ == '__main__': run_kit(KIT, 'BC')
