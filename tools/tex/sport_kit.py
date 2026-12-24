# 체육관 · 수영장 · 대강당(v562~) 기구 → assets/models/fac/SM_FAC_*.glb
#   blender -b --factory-startup --python tools/tex/sport_kit.py -- <출력 폴더> [미리보기 앞이름 또는 -] [이름,이름] [fast]
#   크기는 gymPlan.js · poolPlan.js · audPlan.js 의 SZ 와 같다 (정면 +z · 원점 = 밑면 가운데 · 벽걸이는 벽 쪽 밑면 가운데). 상표 · 글씨 없음 — 구상 이미지: 작업도구 flow/sports
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from b1_kit import *
from b1_kit import LIN, HP, PI2, GLASS, P, PARTS, MATS, S, C, varn, shift, ring, ball, screw, painted, mesh_, add
vin = lambda n, c, w=.35: mat(n, c, .40, var=.07, scale=7, wear=w, wearcol=tuple(min(1, x * 1.9 + .06) for x in c), img=LIN, size=.09, mean=.38, amt=.18, bump=.0002, dirt=.35)
vgrn = vin('vgrn', (.022, .135, .062)); vblu = vin('vblu', (.018, .075, .29)); lthr = mat('lthr', (.24, .095, .040), .46, var=.16, scale=11, wear=.7, wearcol=(.46, .25, .13), dirt=.2); strap = mat('strap', (.66, .63, .54), .9, var=.12, scale=16, wear=0, img=LIN, size=.05, mean=.38, amt=.7, bump=.0004, dirt=.3)
mapl = mat('mapl', (.60, .39, .19), .38, var=.10, scale=4, wear=.45, wearcol=(.72, .56, .36), img='fac_oak_map.webp', size=.8, rot=(0, 0, HP), mean=.30, amt=.7, bump=.0002, dirt=.25); beech = mat('beech', (.56, .35, .17), .42, var=.10, scale=4, wear=.5, wearcol=(.70, .52, .32), img='fac_oak_map.webp', size=.7, mean=.30, amt=.7, dirt=.2)
dgrn = pnt('dgrn', (.018, .095, .050)); wpnt = pnt('wpnt', (.70, .69, .64), .42, .35, (.34, .25, .18)); redp = pnt('redp', (.52, .045, .030)); orim = pnt('orim', (.60, .13, .025), .44, .5, (.24, .17, .13)); netw = mat('netw', (.60, .58, .52), .95, var=.10, wear=0); ballo = mat('ballo', (.40, .125, .040), .74, var=.12, scale=30, wear=.35, wearcol=(.24, .08, .03)); ballw = mat('ballw', (.66, .63, .52), .55, var=.08, wear=.2); balb = mat('balb', (.05, .14, .40), .55, var=.08, wear=.2); baly = mat('baly', (.72, .50, .06), .55, var=.08, wear=.2)
ttop = mat('ttop', (.014, .060, .175), .36, var=.05, scale=5, wear=.4, wearcol=(.16, .24, .36), dirt=.2); seatb = mat('seatb', (.030, .115, .34), .46, var=.07, scale=6, wear=.4, wearcol=(.20, .32, .52), dirt=.3); led0 = mat('led0', (.055, .012, .010), .30, var=.02, wear=0); fring = mat('fring', (.52, .36, .10), .8, var=.18, scale=40, wear=0); rope = mat('rope', (.42, .32, .19), .95, var=.20, scale=60, wear=.1, img=LIN, size=.05, mean=.38, amt=.9, bump=.0008); hoopc = [mat('hp%d' % i, c, .38, var=.05, wear=.25) for i, c in enumerate(((.60, .05, .05), (.68, .50, .04), (.05, .22, .50), (.06, .36, .13), (.62, .16, .34)))]
def frus(x0, z0, x1, z1, y0, y1, m):   # 위로 갈수록 좁아지는 통 (반폭 x · 반깊이 z)
    v = [(a * x0, y0, b * z0) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] + [(a * x1, y1, b * z1) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; bm = bmesh.new(); q = [bm.verts.new(P(*p)) for p in v]
    for f in ((0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)): bm.faces.new([q[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.bevel(bm, geom=list(bm.edges), offset=.006, segments=2, profile=.6, affect='EDGES'); me = bpy.data.meshes.new('f'); bm.to_mesh(me); bm.free(); return add(me, m, smooth=True)
def caster(x, z, r=.05, m=None): disc((x - .014, r, z), r, .028, rubb, 'x', 16); box(x - .024, x + .024, r + .006, r * 2 + .018, z - .026, z + .026, m or galv, .003); disc((x - .022, r, z), .012, .044, chrome, 'x', 8)
def GHOP():   # 천장 매달림 농구대: 백보드 1.80 × 1.05 (밑 y 0) · 링 높이 .15 · 매단 틀 위 끝 y 4.0
    box(-.90, .90, 0, 1.05, -.030, 0, wpnt, .006, 2); [box(*q, 0, .0025, redp) for q in ((-.88, .88, .02, .07), (-.88, .88, .98, 1.03), (-.88, -.83, .07, .98), (.83, .88, .07, .98), (-.295, .295, .15, .20), (-.295, .295, .55, .60), (-.295, -.245, .20, .55), (.245, .295, .20, .55))]; cushion(0, -.045, -.015, 1.84, .075, .075, vblu, r=.02, crown=.002, K=24, ex=.2)
    box(-.11, .11, .06, .24, 0, .030, orim, .004, 2); box(-.05, .05, .125, .145, .02, .16, orim, .003); ring((0, .150, .375), .230, .0095, orim, 32, 'y', 8); [tube([(s * .10, .07, .025), (s * .155, .140, .215)], .007, orim, 6) for s in (-1, 1)]
    N = 12; R = [(.228, .142), (.205, .055), (.165, -.055), (.135, -.165), (.128, -.265), (.135, -.335)]
    for k in range(N):
        for d in (-1, 1): tube([((r := R[i][0]) * C(PI2 * (k + d * i * .5) / N), R[i][1], .375 + r * S(PI2 * (k + d * i * .5) / N)) for i in range(len(R))], .0042, netw, 4)
        a = PI2 * k / N; tube([(.230 * C(a), .150, .375 + .230 * S(a)), (.228 * C(a), .138, .375 + .228 * S(a))], .006, orim, 4)
    for s in (-1, 1):
        box(s * .52 - .03, s * .52 + .03, .10, 4.0, -.10, -.04, dgrn, .004); [box(s * .52 - .055, s * .52 + .055, y - .055, y + .055, -.045, -.028, dgrn, .003) for y in (.22, .85)]; [screw(s * .52 + a * .035, y + b * .035, -.030, .007) for y in (.22, .85) for a in (-1, 1) for b in (-1, 1)]
        tube([(s * .52, .62, -.09), (s * .52, 3.96, -1.28)], .028, dgrn, 8); box(s * .52 - .05, s * .52 + .05, 3.93, 4.0, -1.36, -1.20, dgrn, .004); box(s * .52 - .05, s * .52 + .05, 3.96, 4.0, -.16, .02, dgrn, .004)
    for y in (.45, 1.9, 3.3): box(-.52, .52, y - .025, y + .025, -.095, -.045, dgrn, .003)
    tube([(-.52, 1.9, -.07), (.52, 3.3, -.07)], .016, dgrn, 6); tube([(.52, 1.9, -.07), (-.52, 3.3, -.07)], .016, dgrn, 6); tube([(-.52, 2.35, -.71), (.52, 2.35, -.71)], .022, dgrn, 8); [tube([(0, 1.9, -.07), (0, 4.0, -.30)], .004, galv, 5)]
def GBLC():   # 접이 관람석 3단 3.00 × 1.75 × 1.29 (앞 +z)
    X = 1.49
    for k in range(3):
        z1 = .875 - .583 * k; z0 = z1 - .583; y = .42 * (k + 1)
        box(-X, X, y - .028, y - .004, z0, z1 - .29, ply, .003); box(-X, X, y - .022, y + .012, z1 - .30, z1, mapl, .006, 2); [cushion(-X + .30 + i * .598, y + .010, z1 - .150, .56, .275, .020, seatb, r=.012, crown=-.004, K=20, ex=.22) for i in range(5)]
        box(-X, X, y - .30, y - .03, z0 + .565, z0 + .575, gsi, .002); [box(x - .02, x + .02, .06, y - .028, z1 - .07, z1 - .03, frm, .003) for x in (-X + .04, -.5, .5, X - .04)]; [box(x - .018, x + .018, y - .065, y - .028, z0 + .01, z1 - .03, frm, .003) for x in (-X + .04, -.5, .5, X - .04)]
        [disc((x - .012, .035, z1 - .05), .035, .024, rubb, 'x', 12) for x in (-X + .04, -.5, .5, X - .04)]
    [tube([(s * (X - .04), .08, .80), (s * (X - .04), 1.20, -.80)], .014, frm, 6) for s in (-1, 1)]; [tube([(s * (X - .04), .08, -.80), (s * (X - .04), .78, .20)], .012, frm, 6) for s in (-1, 1)]
    [box(s * (X - .04) - .02, s * (X - .04) + .02, .05, 1.24, -.875, -.835, frm, .003) for s in (-1, 1)]
def GBAR():   # 늑목 1.00 × .20 × 2.60 (벽 = -z, 원점 = 벽 밑 가운데)
    for x in (-.48, 0, .48): box(x - .020, x + .020, .02, 2.58, .012, .125, beech, .006, 2); [box(x - .035, x + .035, y - .02, y + .02, 0, .012, frm, .002) for y in (.25, 1.3, 2.35)]
    for k in range(13): y = .22 + k * .165; tube([(-.50, y, .078), (.50, y, .078)], .0175, beech, 10)
    tube([(-.50, 2.42, .150), (.50, 2.42, .150)], .020, beech, 10); [box(x - .018, x + .018, 2.36, 2.48, .10, .175, beech, .006) for x in (-.48, 0, .48)]; box(-.50, .50, .02, .10, .012, .035, beech, .004)
def GPAD():   # 벽 보호 패드 1.20 × .08 × 1.80
    for s in (-1, 1): cushion(s * .30, 0, .040, .588, .078, 1.80, vblu, r=.022, crown=.0, K=28, ex=.12); [tube([(s * .30 - .27, y, .0805), (s * .30 + .27, y, .0805)], .0025, navy, 4) for y in (.03, 1.77)]
    box(-.58, .58, 1.80, 1.822, .0, .03, alu, .002); [disc((x, 1.70, .078), .010, .003, chrome, seg=10) for x in (-.52, -.08, .08, .52)]
def GVBX():   # 뜀틀 8단 1.50 × .90 × 1.15 : 나무 단 + 가죽 안장
    n, h = 8, .118; w = lambda t: (.75 - .20 * t, .45 - .245 * t)
    for k in range(n): a, b = w(k / n), w((k + .96) / n); frus(a[0], a[1], b[0], b[1], k * h, k * h + h - .004, mapl); y = k * h + h * .55; m_ = [(p + q) / 2 for p, q in zip(a, b)]; [cushion(0, y - .018, s * (m_[1] - .004), .150, .014, .036, black, r=.004, crown=0, K=16, ex=.6) for s in (-1, 1)]; [cushion(s * (m_[0] - .004), y - .018, 0, .014, .110, .036, black, r=.004, crown=0, K=16, ex=.6) for s in (-1, 1)]; [box(s * m_[0] - .012, s * m_[0] + .012, k * h + .012, k * h + .026, t * m_[1] - .035, t * m_[1] + .035, brass if 'brass' in globals() else chrome, .002) for s in (-1, 1) for t in (-1, 1) if k % 3 == 0]
    a = w(1); frus(a[0] + .01, a[1] + .01, a[0] + .005, a[1] + .005, n * h, n * h + .05, lthr); cushion(0, n * h + .02, 0, a[0] * 2 + .05, a[1] * 2 + .05, .165, lthr, r=.055, crown=.018, K=36, ex=.26); [disc((x, n * h + .035, s * (a[1] + .022)), .006, .004, brass if 'brass' in globals() else chrome, seg=8) for s in (1,) for x in [-.5 + i * .1 for i in range(11)]]
def GMAT():   # 매트 더미 2.00 × 1.05 × .95 : 밀차 + 매트 7
    box(-.98, .98, .125, .165, -.50, .50, galv, .006, 2); [caster(sx * .84, sz * .40, .052) for sx in (-1, 1) for sz in (-1, 1)]; r = random.Random(5)
    for k in range(7): y = .166 + k * .109; dx, dz = r.uniform(-.018, .018), r.uniform(-.018, .018); cushion(dx, y, dz, 1.94, .98, .104, vgrn, r=.018, crown=.004, K=36, ex=.09); [tube([(dx + x - .085, y + .062, dz + .487), (dx + x - .045, y + .048, dz + .508), (dx + x + .045, y + .046, dz + .508), (dx + x + .085, y + .060, dz + .487)], .017, strap, 6, .22) for x in (-.55, .55)]; tube([(dx + .967, y + .062, dz - .08), (dx + .985, y + .046, dz), (dx + .967, y + .062, dz + .08)], .017, strap, 6, .22)
def GBCG():   # 공 수레 1.10 × .70 × 1.05
    X, Z = .53, .33
    for sx in (-1, 1):
        for sz in (-1, 1): tube([(sx * X, .12, sz * Z), (sx * X, 1.04, sz * Z)], .013, dgrn, 8); caster(sx * (X - .03), sz * (Z - .03), .048)
    for y in (.13, .46, 1.03): tube([(-X, y, -Z), (X, y, -Z), (X, y, Z), (-X, y, Z), (-X, y, -Z)], .011, dgrn, 6)
    [tube([(x, .13, s * Z), (x, 1.03, s * Z)], .0035, dgrn, 4) for s in (-1, 1) for x in [-X + 2 * X * i / 10 for i in range(1, 10)]]; [tube([(s * X, .13, z), (s * X, 1.03, z)], .0035, dgrn, 4) for s in (-1, 1) for z in [-Z + 2 * Z * i / 6 for i in range(1, 6)]]; box(-X, X, .118, .126, -Z, Z, galv, .001); box(-X, X, .450, .456, -Z, Z, galv, .001); r = random.Random(9)
    for y0, nx in ((.127, 4), (.457, 4), (.660, 3)):
        for i in range(nx):
            for j in range(2):
                m, q = r.choice(((ballo, .120), (ballo, .120), (ballo, .120), (ballw, .104), (balb, .104))); x = (i - (nx - 1) / 2) * .252 + r.uniform(-.006, .006); z = (j - .5) * .28 + r.uniform(-.012, .012); ball((x, y0 + q, z), q, m, 18, 10); a = r.uniform(0, 3); ring((x, y0 + q, z), q * 1.002, .0022, black, 24, 'x' if a < 1 else 'z', 4); ring((x, y0 + q, z), q * 1.002, .0022, black, 24, 'y', 4)
def GVPL():   # 배구 지주 둘 + 말아 둔 네트 1.10 × .60 × 2.50 (벽에 기대 세움, 벽 = -z)
    box(-.52, .52, 0, .06, -.26, .26, frm, .004); box(-.52, .52, 1.55, 1.61, -.27, -.21, frm, .004); [box(s * .50 - .02, s * .50 + .02, .06, 1.58, -.27, -.23, frm, .003) for s in (-1, 1)]
    for x in (-.33, -.15): tube([(x, .06, .06), (x, 2.46, -.18)], .040, wpnt, 14); tube([(x, 1.35, -.069), (x, 2.42, -.176)], .032, chrome, 12); ring((x, 1.33, -.067), .043, .008, frm, 14, 'y', 5); disc((x + .03, 1.05, -.03), .035, .03, galv, 'x', 12); tube([(x + .06, 1.05, -.03), (x + .12, 1.05, -.03), (x + .12, 1.13, -.03)], .007, chrome, 5)
    n = len(PARTS); tube([(0, .06, 0), (.01, .60, 0), (-.01, 1.2, 0), (0, 1.42, 0)], .085, netw, 14); [tube([(.087 * C(a + k * .55), .08 + k * .09, .087 * S(a + k * .55)) for k in range(15)], .006, black, 4) for a in [PI2 * i / 7 for i in range(7)]]; [ring((0, y, 0), .090, .008, strap, 16, 'y', 5) for y in (.25, .75, 1.25)]; shift(n, .20, 0, .05, (-.12, 0, 0)); tube([(.42, .06, .02), (.42, 1.30, -.16)], .024, redp, 8); [disc((.42, .06 + i * .001, .02), .001, .001, black) for i in ()]
def GTTB():   # 접은 탁구대 1.60 × .62 × 1.65
    for s in (-1, 1):
        box(-.7625, .7625, .20, 1.57, *sorted((s * .075, s * .097)), ttop, .004, 2); [box(a, b, .20, 1.57, *sorted((s * .097, s * .0985)), wpnt) for a, b in ((-.7625, -.7425), (.7425, .7625), (-.0015, .0015))]; [box(-.7425, .7425, y, y + .02, *sorted((s * .097, s * .0985)), wpnt) for y in (.20, 1.55)]
        [box(x - .015, x + .015, .24, 1.52, *sorted((s * .045, s * .075)), frm, .003) for x in (-.72, .72)]; box(-.72, .72, .24, .28, *sorted((s * .045, s * .075)), frm, .003)
    for x in (-.60, .60): box(x - .018, x + .018, .10, .16, -.29, .29, frm, .004); box(x - .018, x + .018, .16, .92, -.018, .018, frm, .003); [caster(x, z, .046) for z in (-.26, .26)]; [tube([(x, .16, s * .26), (x, .80, s * .05)], .011, frm, 6) for s in (-1, 1)]
    box(-.60, .60, .88, .92, -.018, .018, frm, .003); tube([(-.76, 1.60, 0), (.76, 1.60, 0)], .010, frm, 6)
def GSCB():   # 탁상 넘김 점수판 .90 × .40 × .70 (숫자 글씨는 게임 표지)
    for s in (-1, 1): box(-.44, .44, .02, .66, *sorted((s * .02, s * .030)), gsi, .003, rot=(-s * .26, 0, 0), pivot=(0, .66, 0))
    tube([(-.44, .665, 0), (.44, .665, 0)], .008, chrome, 6)
    for x, m in ((-.29, white), (-.13, white), (.13, white), (.29, white)): n = len(PARTS); box(x - .070, x + .070, .18, .52, .031, .036, m, .002); [ring((x + d, .525, .030), .014, .0018, chrome, 12, 'x', 4) for d in (-.03, .03)]; [turn(o, (-.26, 0, 0), (0, .66, 0)) for o in PARTS[n:]]
    n = len(PARTS); box(-.40, -.02, .56, .60, .031, .034, redp); box(.02, .40, .56, .60, .031, .034, balb); [turn(o, (-.26, 0, 0), (0, .66, 0)) for o in PARTS[n:]]
def GHRD():   # 겹쳐 둔 허들 셋 1.25 × .75 × .95
    for k in range(3):
        n = len(PARTS); [(box(s * .56 - .015, s * .56 + .015, .02, .90, -.015, .015, wpnt, .003), box(s * .56 - .018, s * .56 + .018, 0, .035, -.02, .56, dgrn, .004)) for s in (-1, 1)]; box(-.60, .60, .84, .93, -.028, -.012, wpnt, .003); [box(x, x + .15, .841, .929, -.030, -.028, black) for x in (-.52, -.18, .16)]; box(-.56, .56, .30, .33, -.012, .012, wpnt, .003); shift(n, 0, 0, -.34 + k * .075)
def GHOL():   # 훌라후프 걸이 1.10 × .16 × 1.00 (벽걸이)
    box(-.54, .54, .90, .98, 0, .020, beech, .004); r = random.Random(3)
    for i, x in enumerate((-.42, -.14, .14, .42)): tube([(x, .94, .02), (x, .935, .12), (x, .965, .135)], .008, chrome, 6)
    for i, (x, z, R) in enumerate(((-.22, .045, .44), (-.06, .070, .42), (.10, .095, .44), (.22, .060, .40), (.0, .115, .43))): ring((x, .935 - R, z), R, .0095, hoopc[i], 44, 'z', 7)
def drape(x0, x1, y0, y1, amp, n, m, seed=0, nz=8, gather=0.):   # 주름 천
    r = random.Random(seed); ph_ = [r.uniform(-.6, .6) for _ in range(n + 1)]; am = [r.uniform(.7, 1.15) for _ in range(n + 1)]
    def f(u, v, s): k = u * n; i = min(n - 1, int(k)); t = k - i; p = ph_[i] * (1 - t) + ph_[i + 1] * t; a = am[i] * (1 - t) + am[i + 1] * t; g = 1 - gather * S(math.pi * min(1, v * 1.15)) if gather else 1; return (x0 + (x1 - x0) * u * g, y1 - (y1 - y0) * v, amp * a * C(PI2 * k + p * v) * (.75 + .35 * v) + .012 * S(7 * v + u * 9))
    grid(f, n * 6, nz, m, both=True, flip=True)
def GCUR():   # 무대 막 한 폭(걷은 모양) 3.40 × .32 × 4.30
    drape(-1.70, 1.70, .02, 4.28, .105, 17, velr, 2); box(-1.70, 1.70, 4.24, 4.30, -.02, .02, frm, .003); drape(-1.70, 1.70, .02, .10, .112, 17, fring, 2, 2)
def GVAL():   # 머리막 12.60 × .30 × .90
    drape(-6.30, 6.30, .10, .90, .075, 52, velr, 4, 4); drape(-6.30, 6.30, .0, .11, .080, 52, fring, 4, 2); box(-6.30, 6.30, .86, .90, -.02, .02, frm, .003)
def GMLP():   # 고천장등 갓 .46 × .46 × 1.00 : 안정기 통 · 알루미늄 갓 · 고리 (전구 유리는 게임이 켠다)
    lathe([(.045, .52), (.070, .50), (.085, .44), (.11, .36), (.165, .20), (.215, .06), (.225, 0), (.219, 0), (.205, .06), (.155, .20), (.10, .355), (.05, .40)], (0, 0, 0), alu, 30); disc((0, .52, 0), .075, .20, gsteel, 'y', 20); [box(-.079, .079, .55 + k * .035, .556 + k * .035, -.079, .079, gsteel, .001) for k in range(5)]; disc((0, .72, 0), .030, .04, chrome, 'y', 12); ring((0, .80, 0), .032, .006, chrome, 14, 'z', 6); tube([(0, .83, 0), (0, 1.0, 0)], .006, galv, 6); lathe([(.001, .10), (.035, .11), (.052, .17), (.045, .26), (.022, .34), (.020, .40)], (0, 0, 0), lampw, 14)
SEG = {'0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg'}
def digit(cx, cy, h, z, m):   # 꺼진 7획 숫자
    w, t = h * .5, h * .10; q = dict(a=(0, h / 2, w, t), g=(0, 0, w, t), d=(0, -h / 2, w, t), f=(-w / 2, h / 4, t, h / 2), b=(w / 2, h / 4, t, h / 2), e=(-w / 2, -h / 4, t, h / 2), c=(w / 2, -h / 4, t, h / 2))
    for x, y, a, b in q.values(): box(cx + x - a / 2 * .86, cx + x + a / 2 * .86, cy + y - b / 2 * .86, cy + y + b / 2 * .86, z, z + .004, m, .001)
def GESB():   # 전광판 2.60 × .20 × 1.30 (벽걸이)
    box(-1.30, 1.30, 0, 1.30, .02, .16, gsi, .010, 2); box(-1.25, 1.25, .05, 1.25, .158, .166, black, .004); frame_ = [(-1.28, 1.28, .0, .03), (-1.28, 1.28, 1.27, 1.30)]; [box(a, b, c, d, .16, .18, alu, .003) for a, b, c, d in frame_]
    for x in (-.30, -.10, .10, .30): digit(x, .98, .22, .166, led0)
    [disc((0, .98 + d, .166), .011, .004, led0, seg=10) for d in (-.05, .05)]
    for s in (-1, 1): [digit(s * .86 + d, .72, .34, .166, led0) for d in (-.24, 0, .24)]; [disc((s * .86 + (i - 2) * .11, .34, .166), .024, .004, led0, seg=12) for i in range(5)]; box(s * .86 - .30, s * .86 + .30, 1.05, 1.16, .166, .170, wpnt, .002)
    digit(0, .55, .24, .166, led0); [disc((x, .26, .166), .020, .004, led0, seg=12) for x in (-.12, 0, .12)]; [box(x - .04, x + .04, 1.28, 1.36, 0, .05, frm, .003) for x in (-1.0, 1.0)]
def GGRT():   # 바닥 점검구 .90 × .90 × .04 : 앵글 테 · 무늬 강판 살 · 손잡이
    [box(*q, frm, .003) for q in ((-.45, .45, 0, .022, -.45, -.40), (-.45, .45, 0, .022, .40, .45), (-.45, -.40, 0, .022, -.40, .40), (.40, .45, 0, .022, -.40, .40))]; box(-.40, .40, .000, .004, -.40, .40, black); [box(x - .004, x + .004, .004, .026, -.395, .395, galv, .001) for x in [-.38 + i * .04 for i in range(20)]]; [box(-.395, .395, .012, .020, z - .004, z + .004, galv, .001) for z in [-.30 + i * .10 for i in range(7)]]; [tube([(s * .10 - .05, .024, .30), (s * .10 - .05, .040, .30), (s * .10 + .05, .040, .30), (s * .10 + .05, .024, .30)], .006, chrome, 6) for s in (0,)]
def GRPE():   # 오르기 밧줄 .30 × .30 × 5.20 (아래 가죽 마개 · 위 고리) — 옆 벽 고리에 묶어 둔 모양
    tube([(.02 * S(k * .5), .10 + k * .34, .015 * C(k * .7)) for k in range(16)], .019, rope, 9); lathe([(.001, 0), (.030, .005), (.034, .03), (.030, .14), (.021, .17)], (0, 0, 0), lthr, 14); ring((0, 5.17, 0), .03, .006, chrome, 14, 'z', 6); ring((0, 1.7, 0), .026, .007, strap, 12, 'y', 5)
def GSPR():   # 구름판 1.20 × .75 × .30 (앞 = 낮은 쪽 +z 아님: 길이 방향 x)
    box(-.60, .60, 0, .022, -.36, .36, mapl, .004, 2); n = len(PARTS); box(-.60, .60, .022, .044, -.36, .36, mapl, .004, 2); box(-.56, .58, .044, .050, -.33, .33, vblu, .003); [turn(o, (0, 0, .19), (-.60, .022, 0)) for o in PARTS[n:]]; [box(.18 + i * .16, .22 + i * .16, .022, .14 + i * .032, s * .25 - .03, s * .25 + .03, beech, .003) for i in range(3) for s in (-1, 1)]
_, H5 = 1024, 512
KIT = dict(GHOP=(GHOP, _), GBLC=(GBLC, _), GBAR=(GBAR, H5), GPAD=(GPAD, H5), GVBX=(GVBX, H5), GMAT=(GMAT, H5), GBCG=(GBCG, _), GVPL=(GVPL, H5), GTTB=(GTTB, H5), GSCB=(GSCB, H5), GHRD=(GHRD, H5), GHOL=(GHOL, H5), GCUR=(GCUR, H5), GVAL=(GVAL, H5), GMLP=(GMLP, H5), GESB=(GESB, H5), GGRT=(GGRT, H5), GRPE=(GRPE, 256), GSPR=(GSPR, H5))
if __name__ == '__main__': run_kit(KIT, 'FAC')
