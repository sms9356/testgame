# 생활 소품 시범 10종 (v548) → assets/models/decor/SM_DEC_*.glb
#   blender -b --factory-startup --python tools/tex/decor_kit.py -- <출력 폴더> [미리보기.png] [이름,이름]
#   좌표: x, y(위), z = 게임 로컬 (m) · 정면 +z · 원점: 벽걸이 = 뒷면 가운데, 탁상 · 바닥 = 밑면 가운데
#   재질은 절차 노드(얼룩 · 모서리 닳음 · 틈 그늘)를 Cycles EMIT 로 구워 BC(색) · MR(거칠기 · 금속) 두 장으로 만든다. 글씨는 굽지 않는다 — 게임이 캔버스로 얹는다 (seorinDecorExpansion.js)
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kitlib import *
from kitlib import P, PARTS, MATS
wood = mat('oak', (.30, .165, .075), .55, var=.22, scale=5, grain=(3, 22, 22), wear=.5, wearcol=(.42, .27, .15))
alu = mat('alu', (.56, .57, .58), .38, .85, var=.05, wear=.4); steel = mat('steel', (.075, .08, .085), .42, .35, var=.10, wear=.7, wearcol=(.30, .30, .30)); chrome = mat('chrome', (.72, .72, .70), .25, .95, var=.04)
cork = mat('cork', (.42, .27, .145), .92, var=.42, scale=150, wear=.0); paper = mat('paper', (.80, .78, .70), .9, var=.05, wear=.1); paperD = mat('paperD', (.66, .62, .52), .9, var=.12, scale=60, wear=0)
plas = mat('plas', (.62, .61, .56), .5, var=.06); dark = mat('dark', (.028, .028, .03), .6, var=.1); kraft = mat('kraft', (.50, .335, .17), .88, var=.10, scale=40, wear=.3)
felt = mat('felt', (.075, .16, .11), .95, var=.10, scale=120, wear=0); blueP = mat('blueP', (.055, .13, .27), .45, var=.06); mint = mat('mint', (.50, .60, .545), .48, .15, var=.06, wear=.6, wearcol=(.72, .75, .72)); cover = mat('cover', (.16, .028, .035), .5, var=.10, scale=30, wear=.55)
cloth = mat('cloth', (.60, .60, .60), .88, var=.12, scale=260, wear=.25, wearcol=(.85, .85, .85), ao=.8); trim = mat('trim', (.24, .24, .24), .8, var=.12, scale=200, wear=.2, ao=.8)
vin = {k: mat('v_' + k, c, .42, var=.08, scale=25, wear=.55) for k, c in dict(navy=(.028, .055, .15), wine=(.20, .022, .026), black=(.03, .03, .033), green=(.03, .115, .06), grey=(.33, .32, .29), brown=(.17, .085, .035)).items()}

# ── 벽걸이 ──
def C05():   # 학급 활동 사진 코너 .55 × .42 × .03 : 나무 테 + 코르크 + 압정
    frame(.55, .42, .03, .026, wood, bev=.003); box(-.25, .25, -.185, .185, 0, .012, cork, skip='N')
    for x, y in ((-.262, .197), (.262, .197), (-.262, -.197), (.262, -.197)): disc((x, y, .029), .004, .003, chrome, seg=8)
def B01():   # 학급 당번표 틀 .32 × .45 × .03 : 알루미늄 스냅 틀 · 벽 고리
    frame(.32, .45, .018, .020, alu, bev=.004); box(-.142, .142, -.207, .207, 0, .006, paper, skip='N')
    for x in (-.15, .15):
        for y in (-.215, .215): box(x - .014, x + .014, y - .014, y + .014, .012, .021, dark, .004)
    box(-.05, .05, .212, .226, .015, .03, steel, .003); disc((0, .219, .027), .006, .003, chrome, seg=8)
def B02():   # 월별 행사 게시 띠 1.00 × .30 × .02 : 위 · 아래 알루미늄 끼움 레일 + 판
    box(-.49, .49, -.142, .142, 0, .008, paper, skip='N')
    for s in (-1, 1): y = s * .141; box(-.50, .50, y - .009, y + .009, 0, .019, alu, .003); box(s * .495 - .006, s * .495 + .006, -.15, .15, 0, .02, dark, .002)
    for x in (-.42, 0, .42): disc((x, .141, .018), .0045, .003, chrome, seg=8)
def B04():   # 층별 사진 안내판 .70 × .50 × .04 : 벽에서 띄운 아크릴 판 + 네 귀 고정 볼트 + 아래 받침
    box(-.35, .35, -.25, .25, .014, .026, steel, .004); box(-.338, .338, -.238, .238, .024, .029, paper, .001)
    for x in (-.325, .325):
        for y in (-.226, .226): disc((x, y, 0), .008, .034, alu, seg=10); disc((x, y, .032), .0125, .007, chrome, seg=14)
def A04(glass):   # 학교 신문 유리함 .80 × 1.00 × .12 : 나무 상자 · 코르크 뒤판 · 유리문 한 짝 · 자물쇠 · 머리판
    X, Y, D, t = .40, .50, .12, .028
    box(-X, X, Y - t, Y, 0, D, wood, .004); box(-X, X, -Y, -Y + t, 0, D, wood, .004); box(-X, -X + t, -Y + t, Y - t, 0, D, wood, .003); box(X - t, X, -Y + t, Y - t, 0, D, wood, .003)
    box(-X + t, X - t, -Y + t, Y - t, 0, .012, cork, skip='N'); box(-X - .012, X + .012, Y - .002, Y + .016, 0, D + .012, wood, .005)
    A, B = X - t - .003, Y - t - .003   # 경첩 유리문 한 짝 (가운데 살이 신문을 가리지 않게)
    for q in (-1, 1): box(q * (A - .008) - .008, q * (A - .008) + .008, -B, B, .094, .108, alu, .0015); box(-A + .016, A - .016, q * (B - .008) - .008, q * (B - .008) + .008, .094, .108, alu, .0015)
    box(-A + .016, A - .016, -B + .016, B - .016, .0995, .1025, glass, skip='NWETB'); disc((A - .008, -.02, .106), .0075, .008, chrome, seg=12); box(A - .0095, A - .0065, -.026, -.014, .1135, .1147, dark)
    for y in (-.30, .30): tube([(-A - .001, y - .03, .110), (-A - .001, y + .03, .110)], .004, chrome, 6)
    for x in (-.30, .30): disc((x, Y - .014, D - .001), .005, .003, chrome, seg=8)
# ── 탁상 ──
def D02():   # 결재함 3단 .34 × .25 × .24
    X, Z = .17, .125
    for i in range(3):
        y = .006 + i * .078; box(-X, X, y, y + .004, -Z, Z - .006, steel, .001); box(-X, X, y, y + .034, -Z, -Z + .004, steel, .001)
        for s in (-1, 1): x = s * (X - .002); box(x - .002, x + .002, y, y + .034, -Z, Z - .02, steel, .001)
        box(-X, -.07, y, y + .020, Z - .010, Z - .006, steel, .001); box(.07, X, y, y + .020, Z - .010, Z - .006, steel, .001); box(-.068, .068, y - .002, y + .024, Z - .008, Z - .001, plas, .002)
        for k in range((4, 2, 6)[i]): sheet((random.random() - .5) * .02, -.012 + (random.random() - .5) * .016, .21, .20, y + .006 + k * .0022, paper if k % 3 else paperD, math.pi / 2 * 0 + (random.random() - .5) * .10, curl=.004 * random.random())
    box(-.105, .10, .162 + .006 + .015, .162 + .006 + .021, -.10, .085, vin['navy'], .002, rot=(0, .05, 0))   # 맨 위 칸 결재판
    for s in (-1, 1):
        for z in (-.115, .095): box(s * X - .004, s * X + .004, 0, .235, z - .004, z + .004, chrome, .001)
        tube([(s * X, .232, -.115), (s * X, .240, -.10), (s * X, .240, .08), (s * X, .232, .095)], .004, chrome, 6)
def binder(cx, w, h, d, col, lean=0.):
    n = len(PARTS); x0, x1 = cx - w / 2, cx + w / 2; z0, z1 = -d / 2, d / 2
    for a, b in ((x0, x0 + .003), (x1 - .003, x1)): box(a, b, 0, h, z0, z1, col, 0, skip='B')
    box(x0, x1, 0, h, z1 - .004, z1, col, .0015); box(x0 + .006, x1 - .010, .006, h - .022, z0 + .012, z1 - .035, paper, 0, skip='B')
    box(cx - w * .36, cx + w * .36, h * .46, h * .82, z1 - .001, z1 + .0012, plas, 0, skip='N')   # 라벨 꽂이 (글씨는 게임에서)
    tube([(cx + math.cos(a) * .011, h * .17 + math.sin(a) * .011, z1 + .0006) for a in [k * math.pi / 5 for k in range(11)]], .0018, chrome, 3); disc((cx, h * .17, z1 - .001), .0098, .0014, dark, seg=10)
    if lean:
        for o in PARTS[n:]: turn(o, (0, 0, lean), (cx - w / 2, 0, 0))
def D01A(): binder(-.082, .076, .34, .28, vin['navy']); binder(-.002, .076, .335, .275, vin['wine']); binder(.079, .07, .34, .28, vin['black'])
def D01B(): binder(-.082, .076, .335, .28, vin['green']); binder(-.002, .076, .34, .28, vin['grey']); binder(.076, .066, .325, .275, vin['brown'], .035)
def D05():   # 학교 연혁 책자 + 각대봉투 .28 × .21 × .03
    box(-.14, .10, 0, .0045, -.105, .070, kraft, .0012, rot=(0, .05, 0)); box(-.137, .097, .0046, .0052, .030, .068, kraft, 0, rot=(0, .05, 0), pivot=(-.02, 0, -.0175)); disc((-.02, .0052, .040), .008, .0012, cover, 'y', 10)
    box(-.032, .118, .006, .0275, -.106, .094, paper, .001, rot=(0, -.10, 0)); box(-.034, .121, .0055, .008, -.109, .097, cover, .001, rot=(0, -.10, 0), pivot=(.043, 0, -.006)); box(-.034, .121, .0265, .029, -.109, .097, cover, .001, rot=(0, -.10, 0), pivot=(.043, 0, -.006)); box(-.037, -.031, .0055, .029, -.109, .097, cover, .002, rot=(0, -.10, 0), pivot=(.043, 0, -.006))
def I01():   # 보건 기록함 .30 × .22 × .24 : 철제 카드함 · 앞 라벨 · 손잡이 · 젖혀 열린 뚜껑 사이로 빈 양식과 색인
    X, Z, H, t = .15, .11, .185, .004
    box(-X, X, 0, t, -Z, Z, mint, .001); box(-X, X, 0, H, Z - t, Z, mint, .0015); box(-X, X, 0, H, -Z, -Z + t, mint, .0015); box(-X, -X + t, 0, H, -Z, Z, mint, .0015); box(X - t, X, 0, H, -Z, Z, mint, .0015)
    for k in range(15): z = -.092 + k * .0122; hh = .150 + (.018 if k % 4 == 1 else 0) + random.random() * .005; box(-.135, .135, .01, hh, z, z + (.0016 if k % 4 == 1 else .007), kraft if k % 4 == 1 else paper, 0, rot=(-.05, 0, 0))
    for k, x in ((1, -.09), (5, -.03), (9, .03), (13, .09)): z = -.092 + k * .0122; box(x - .024, x + .024, .165, .184, z - .008, z - .0065, blueP if k % 8 == 1 else cover, 0)
    n = len(PARTS); box(-X - .003, X + .003, H, H + .004, -Z - .003, Z + .006, mint, .0015); box(-X - .003, X + .003, H - .020, H, Z + .002, Z + .006, mint, .001)
    for s in (-1, 1): box(s * (X + .0015) - .0015, s * (X + .0015) + .0015, H - .020, H, -Z, Z + .006, mint, .0008)
    tube([(-.045, H + .004, 0), (-.045, H + .022, 0), (.045, H + .022, 0), (.045, H + .004, 0)], .0035, chrome, 6)
    for o in PARTS[n:]: turn(o, (-.34, 0, 0), (0, H, -Z))
    box(-.055, .055, .082, .126, Z - .001, Z + .003, chrome, .0012); box(-.050, .050, .087, .121, Z + .002, Z + .0038, paper); box(-.014, .014, H - .032, H - .010, Z, Z + .005, chrome, .002)
    for x in (-.12, .12):
        for z in (-.085, .085): disc((x, -.0, z), .008, .003, dark, 'y', 8)
# ── 가방 ──
def soft(w, h, d, cy, cz, m, n=(6, 8, 3), bulge=.35, taper=.12, wr=.006, seed=0, K=11):   # 부푼 천 주머니: 초타원 단면 격자
    bm = bmesh.new(); R = []
    for j in range(n[1] + 1):
        v = j / n[1]; y = cy + h * (v - .5); e = (1 - abs(2 * v - 1) ** 5) ** .5 if 0 < v < 1 else .55; ww = w / 2 * (1 - taper * max(0, v - .35) ** 1.5) * (.78 + .22 * e); dd = d / 2 * (.45 + .55 * e) * (1 + bulge * (.42 - v) * .6)
        ring = []
        for k in range(K):
            a = 2 * math.pi * k / K; c, s = math.cos(a), math.sin(a); x = ww * math.copysign(abs(c) ** .5, c); z = dd * math.copysign(abs(s) ** .62, s); q = noise.noise(Vector((x * 14 + seed, y * 14, z * 14))) * wr; ring.append(bm.verts.new(P(x + q, y + q * .6, cz + z + q)))
        R.append(ring)
    for A, B in zip(R, R[1:]):
        for k in range(K): bm.faces.new((A[k], A[(k + 1) % K], B[(k + 1) % K], B[k]))
    bm.faces.new(R[0]); bm.faces.new(R[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('soft'); bm.to_mesh(me); bm.free(); return add(me, m, smooth=True)
def C03():   # 학생 가방 .32 × .43 × .18 (책상 고리에 걸린 자세 · 밝은 무채색 → 게임이 세 가지 색을 곱한다)
    body = soft(.305, .385, .115, .1945, -.018, cloth, (6, 6, 3)); pocket = soft(.235, .185, .055, .118, .050, cloth, (6, 4, 3), .2, .05, .004, 3)
    from mathutils.bvhtree import BVHTree
    def onto(o, x, y, off):   # 앞(+z)에서 광선을 쏘아 천 위에 붙인다
        t = BVHTree.FromPolygons([v.co for v in o.data.vertices], [tuple(q.vertices) for q in o.data.polygons]); h = t.ray_cast(P(x, y, 1), Vector((0, 1, 0)))[0]; return (x, y, (-h.y if h else 0) + off)
    arc = lambda n, rx, y0, ry: [(math.cos(math.pi * (1 - i / n)) * rx, y0 + math.sin(math.pi * i / n) ** .55 * ry) for i in range(n + 1)]
    tube([onto(pocket, -.088 + i * .044, .176 + math.sin(math.pi * i / 4) * .007, .0014) for i in range(5)], .0036, trim, 3); x, y, z = onto(pocket, .060, .178, .004); tube([(x, y, z), (x + .003, y - .026, z + .003)], .003, chrome, 3)   # 앞주머니 지퍼 · 손잡이
    tube([onto(body, x, y, .0012) for x, y in [(-.118, .232)] + arc(9, .118, .262, .085) + [(.118, .232)]], .0038, trim, 3)   # 큰 지퍼
    x, y, z = onto(body, 0, .268, 0); box(-.036, .036, .256, .280, z - .004, z + .0016, trim, .001)   # 가죽 상표 자리 (무지)
    tube([(math.cos(math.pi * (1 - i / 6)) * .034, .372 + math.sin(math.pi * i / 6) * .055, -.030) for i in range(7)], .0075, trim, 4, .6)   # 고리 손잡이
    for s in (-1, 1): tube([(s * .060, .372, -.050), (s * .066, .360, -.074), (s * .074, .30, -.090), (s * .085, .20, -.090), (s * .100, .10, -.078), (s * .118, .035, -.052)], .019, trim, 4, .3)   # 어깨끈
KIT = dict(C05=(C05, 512, 'w'), B01=(B01, 512, 'w'), B02=(B02, 512, 'w'), B04=(B04, 512, 'w'), A04=(A04, 1024, 'w'), D02=(D02, 512, 's'), D01A=(D01A, 512, 's'), D01B=(D01B, 512, 's'), D05=(D05, 512, 's'), I01=(I01, 512, 's'), C03=(C03, 512, 's'))

DONE = []
for name, (fn, size, k) in KIT.items():
    if ONLY and name not in ONLY: continue
    PARTS.clear()
    if name == 'A04':
        g = bpy.data.materials.new('MI_DEC_GLASS'); g.use_nodes = True; b = next(n for n in g.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); inp(b, 'Base Color').default_value = (.72, .82, .84, 1); inp(b, 'Alpha').default_value = .10; inp(b, 'Roughness').default_value = .06
        try: g.surface_render_method = 'BLENDED'
        except Exception: g.blend_method = 'BLEND'
        fn(g)
    else: fn()
    o = finish(name, size); o.hide_render = True; DONE.append((name, o, k))
if len(ARG) > 1 and ARG[1] != '-':
    for _, o, _k in DONE: o.hide_render = False
    x = 0; row = 0
    pos = dict(C05=(-1.0, 1.25), B01=(-.45, 1.25), B02=(.35, 1.38), B04=(.30, .98), A04=(1.35, 1.1), D02=(-1.15, 0), D01A=(-.72, 0), D01B=(-.40, 0), D05=(-.03, 0), I01=(.38, 0), C03=(.82, 0))
    for n, o, k in DONE: x, y = pos[n]; o.location = P(x, y + (0 if k == 'w' else .0), 0 if k == 'w' else .55); o.rotation_euler.z = 0 if k == 'w' else (.35 if n in ('C03', 'I01', 'D02') else .15)
    def plane(pts, c):
        me = bpy.data.meshes.new('g'); me.from_pydata([P(*p) for p in pts], [], [(0, 1, 2, 3)]); m = bpy.data.materials.new('g'); m.use_nodes = True; inp(next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), 'Base Color').default_value = (*c, 1); me.materials.append(m); q = bpy.data.objects.new('g', me); sc.collection.objects.link(q)
    plane([(-3, 0, -.001), (3, 0, -.001), (3, 3, -.001), (-3, 3, -.001)], (.55, .55, .5)); plane([(-3, 0, 2), (3, 0, 2), (3, 0, -.001), (-3, 0, -.001)], (.35, .36, .33))
    ar = bpy.data.lights.new('A', 'AREA'); ar.energy = 45; ar.size = 1.2; ao = bpy.data.objects.new('A', ar); ao.location = P(-1.5, 2.6, 2.6); ao.rotation_euler = (P(0, .6, 0) - ao.location).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(ao)
    w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True; next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND').inputs[1].default_value = .5
    cam = bpy.data.cameras.new('C'); co = bpy.data.objects.new('C', cam); sc.collection.objects.link(co); sc.camera = co; sc.cycles.samples = 48; sc.cycles.use_denoising = True; sc.render.resolution_x, sc.render.resolution_y = 1600, 900
    for i, (e, t, L) in enumerate((((.1, 1.0, 3.4), (.12, .82, 0), 40), ((-.35, .55, 1.65), (-.42, .13, .5), 38), ((.62, .5, 1.45), (.60, .17, .5), 45), ((.6, 1.25, 1.6), (.75, 1.2, 0), 32))):
        cam.lens = L; co.location = P(*e); co.rotation_euler = (P(*t) - P(*e)).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = ARG[1] + '_%d.png' % i; bpy.ops.render.render(write_still=True)
