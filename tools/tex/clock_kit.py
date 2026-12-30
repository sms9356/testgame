# 시계탑 → SM_OUT_CLOCK.glb : 노드 SM_OUT_CLOCK · SM_OUT_CLOCK_L(먼 것) · HAND_H · HAND_M (바늘은 +y 를 가리킨다 · 원점 = 축)
#   blender -b --factory-startup -P tools/tex/clock_kit.py -- <결과 폴더> <돌 그림 폴더>     크기 = outdoorPlan.js CLOCK · 정면(명판) +z · 돌은 동상 받침과 같은 화강암 .6 m 판
import bpy, bmesh, sys, os, math, random, numpy as np
A = sys.argv[sys.argv.index('--') + 1:]; OUT, TX = A[:2]; HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(HERE, 'src', 'out')
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene; C, S, PI = math.cos, math.sin, math.pi; sys.path.insert(0, HERE)
src = open(os.path.join(HERE, 'statue', 'asm.py'), encoding='utf8').read(); ns = dict(bpy=bpy, os=os, np=np, math=math, random=random); i = src.index('def image('); exec(src[i:src.index('# ── 받침')], ns); mat, image = ns['mat'], ns['image']; i = src.index('SMO = '); exec(src[i:src.index('class Ped')], ns); SMO, nz = ns['SMO'], ns['nz']
T = .6
class Mesh:
    def __init__(s): s.V, s.F, s.U, s.C = [], [], [], []
    def quad(s, P, U, col): i = len(s.V); s.V += [tuple(p) for p in P]; s.U += U; s.C += [tuple(c) for c in col]; s.F.append(tuple(range(i, i + len(P))))
    def build(s, name, m, ang=40):
        me = bpy.data.meshes.new(name); me.from_pydata([(x, -z, y) for x, y, z in s.V], [], s.F); u = me.uv_layers.new(name='UVMap').data; c = me.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER').data
        for l in me.loops: u[l.index].uv = s.U[l.vertex_index]; c[l.index].color = (*s.C[l.vertex_index], 1)
        o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.materials.append(m); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-5); bm.to_mesh(me); bm.free(); me.color_attributes.active_color_index = 0; bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(ang)); return o
def tone(p, N, sid):   # 돌마다 다른 밝기 · 처마 밑 빗물 · 바닥 흙물 · 안쪽 그늘
    x, y, z = p; q = random.Random(sid * 31).uniform(-1, 1); c = np.array([1., .99, .97]) * (1 + .06 * q); t = x if abs(N[2]) >= abs(N[0]) else z
    if N[1] < .5:
        for ly, ln, k in ((6.05, .55, .55), (4.65, .7, .45), (1.0, .3, .40), (.40, .15, .4), (2.25, .35, .3), (3.45, .35, .3)):
            if y < ly + .002: s_ = max(0, nz(t + ly, .045, 3) * .6 + nz(t, .16, 5) * .8) * math.exp(-(ly - y) / ln); c = c * (1 - k * s_) * np.array([1, .985, .94])
        if 1 < y < 4.66: c = c * (1 - .30 * SMO(.5, 0, 4.65 - y)); c = c * (.62 if (abs(x) < .32 and abs(N[0]) > .5) or (abs(z) < .32 and abs(N[2]) > .5) else 1)
    else: c = c * (.90 + .08 * nz(x * 1.1 + z * .7, .13, 6))
    if N[1] < -.3: c = c * .5
    g = SMO(.16, 0, y); c = c * (1 - g * np.array([.28, .34, .46]) * (.75 + .25 * nz(t, .07, 9))); ms = max(0, nz(t, .11, 11) + .1) * SMO(.10, 0, y); c = c * (1 - ms * np.array([.30, .10, .42])); return np.clip(c, .05, 1)
def face(M, P, sid, uv=None, k=None):
    a, b, c = (np.array(P[i], float) for i in (0, 1, 2)); N = np.cross(b - a, c - a); N /= max(1e-9, np.linalg.norm(N)); ax = int(np.argmax(np.abs(N) * [1, 1.02, 1])); of = ((sid * .37) % 1, (sid * .61) % 1)
    U = uv or [((p[2] * (-1 if N[0] > 0 else 1), p[1]) if ax == 0 else (p[0], -p[2]) if ax == 1 else (p[0] * (1 if N[2] > 0 else -1), p[1])) for p in P]; M.quad(P, [(u / T + of[0], v / T + of[1]) for u, v in U], [tone(p, N, sid) * (k if k is not None else 1) for p in P])
def block(M, x0, x1, y0, y1, z0, z1, sid, b=.008, cell=.6, skip=''):   # 모서리를 깎은 돌 하나 (위 x1 등은 숫자 또는 (아래, 위) 짝 = 비스듬한 면)
    pr = lambda v: v if isinstance(v, tuple) else (v, v); X0, X1, Z0, Z1 = map(pr, (x0, x1, z0, z1)); n = max(1, round((y1 - y0) / cell)); ys = [y0 + b] + [y0 + (y1 - y0) * i / n for i in range(1, n)] + [y1 - b]; at = lambda q, y: q[0] + (q[1] - q[0]) * (y - y0) / (y1 - y0)
    R = lambda y, i: (at(X0, y) + i, at(X1, y) - i, at(Z0, y) + i, at(Z1, y) - i)
    def loop(y, i, ch): a, c, d, e = R(y, i); return [(a + ch, y, e), (c - ch, y, e), (c, y, e - ch), (c, y, d + ch), (c - ch, y, d), (a + ch, y, d), (a, y, d + ch), (a, y, e - ch)]
    L = ([loop(y0, b, b * .4)] if 'B' not in skip else []) + [loop(y, 0, b) for y in ys] + [loop(y1, b, b * .4)]
    for A_, B_ in zip(L, L[1:]):
        for i in range(8): j = (i + 1) % 8; face(M, [A_[i], A_[j], B_[j], B_[i]], sid)
    if 'T' not in skip: face(M, L[-1], sid)
    if 'B' not in skip: face(M, L[0][::-1], sid)
BR, SL = (.52, .52, .98, .98), (.52, .02, .98, .46)   # 청동 · 명판 돌 자리 (UV)
def metal(M, P, reg=BR, col=1., sc_=.7): a, b, c = (np.array(P[i], float) for i in (0, 1, 2)); N = np.cross(b - a, c - a); ax = int(np.argmax(np.abs(N))); r = lambda t: (lambda q: q if q < 1 else 2 - q)((t / sc_) % 2); M.quad(P, [(reg[0] + (reg[2] - reg[0]) * r((p[2] if ax == 0 else p[0]) + .3), reg[1] + (reg[3] - reg[1]) * r(p[1] if ax != 1 else p[2])) for p in P], [(col,) * 3] * len(P))
def mbox(M, x0, x1, y0, y1, z0, z1, b=.004, reg=BR, col=1.):
    lp = lambda y, i: [(x0 + i + b, y, z1 - i), (x1 - i - b, y, z1 - i), (x1 - i, y, z1 - i - b), (x1 - i, y, z0 + i + b), (x1 - i - b, y, z0 + i), (x0 + i + b, y, z0 + i), (x0 + i, y, z0 + i + b), (x0 + i, y, z1 - i - b)]; L = [lp(y0, b), lp(y0 + b, 0), lp(y1 - b, 0), lp(y1, b)]
    for A_, B_ in zip(L, L[1:]): [metal(M, [A_[i], A_[(i + 1) % 8], B_[(i + 1) % 8], B_[i]], reg, col) for i in range(8)]
    metal(M, L[-1], reg, col); metal(M, L[0][::-1], reg, col * .6)
def turned(P, k): c, s = [(1, 0), (0, 1), (-1, 0), (0, -1)][k]; return [(x * c + z * s, y, -x * s + z * c) for x, y, z in P]
def tower(far):
    G, K = Mesh(), Mesh(); ri = random.Random(3); n = 12 if far else 48; R1, cap, h = 1.95, .30, .45
    # 화단: 거친 면 화강석 두 단 + 매끈한 갓돌
    sub = 1 if far else 5; stones = 12 if far else 14
    def polar(r, a, y): return (r * S(a), y, r * C(a))
    for row, (y0, y1) in enumerate(((0, .37),) if far else ((-.02, .185), (.185, .365))):
        for k in range(stones):
            a0, a1 = PI * 2 * (k + .5 * row) / stones, PI * 2 * (k + 1 + .5 * row) / stones; sid = 100 + row * 40 + k; rb = R1 - .045; nv = 1 if far else 3
            def pt(i, j):
                u, v = i / sub, j / nv; e = min(1, min(u, 1 - u, v, 1 - v) * 9) if not far else 1; bump = 0 if far else .026 * e * (.6 + .55 * nz(u * 3.1 + sid * 1.7, .5, 21) + .5 * nz(v * 2.3 + u * 1.9 + sid, .4, 23)); g = 0 if far else .004; a = a0 + (a1 - a0) * u + (g if i == 0 else -g if i == sub else 0) / rb; y = y0 + (y1 - y0) * v + (g if j == 0 else -g if j == nv else 0); return polar(rb - (.012 if e == 0 else 0) + bump, a, y), (rb * a, y)
            for i in range(sub):
                for j in range(nv): q = [pt(*w) for w in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))]; face(G, [w[0] for w in q], sid, [w[1] for w in q], .88)
    if not far:   # 이음매 속
        for i in range(28): a, b = PI * 2 * i / 28, PI * 2 * (i + 1) / 28; face(G, [polar(R1 - .063, a, -.02), polar(R1 - .063, b, -.02), polar(R1 - .063, b, .37), polar(R1 - .063, a, .37)], 5, [(a * 2, 0), (b * 2, 0), (b * 2, .4), (a * 2, .4)], .4)
    cs = 12
    for k in range(cs):
        a0, a1 = PI * 2 * k / cs, PI * 2 * (k + 1) / cs; m = 1 if far else 3; g = 0 if far else .003; ro, rn, y0, y1, b = R1 + .02, R1 - cap, h - .085, h, .008; pf = [(ro - .03, y0), (ro, y0), (ro, y1 - b), (ro - b, y1), (rn + b, y1), (rn, y1 - b), (rn, y0 - .05)] if not far else [(ro, y0), (ro, y1), (rn, y1), (rn, y0)]
        for i in range(m):
            u0, u1 = a0 + (a1 - a0) * i / m + (g if i == 0 else 0), a0 + (a1 - a0) * (i + 1) / m - (g if i == m - 1 else 0); d = 0
            for (r0, q0), (r1, q1) in zip(pf, pf[1:]): l = math.hypot(r1 - r0, q1 - q0); face(G, [polar(r0, u0, q0), polar(r0, u1, q0), polar(r1, u1, q1), polar(r1, u0, q1)], 200 + k, [(R1 * u0, d), (R1 * u1, d), (R1 * u1, d + l), (R1 * u0, d + l)]); d += l
    ns_ = 12 if far else 24
    for i in range(ns_):   # 흙
        a, b = PI * 2 * i / ns_, PI * 2 * (i + 1) / ns_; rr = R1 - cap + .01; w = [polar(rr, a, .375), polar(rr, b, .375), polar(.8, b, .40), polar(.8, a, .40)]; G.quad(w, [(p[0] / T, p[2] / T) for p in w], [(.17, .125, .085)] * 4)
    # 굽 · 네 기둥 · 시계집 · 지붕
    B = .003 if far else .010; block(G, (-.86, -.70), (.86, .70), .30, 1.0, (-.86, -.70), (.86, .70), 1, B * 1.4, 9 if far else .24, 'B'); nj = 1 if far else 3; js = [1.0, 2.25, 3.45, 4.65]
    for sx in (-1, 1):
        for sz in (-1, 1):
            for k in range(1 if far else 3):
                y0, y1 = (1.0, 4.65) if far else (js[k], js[k + 1]); x = sorted((sx * .6, sx * .3)); z = sorted((sz * .6, sz * .3)); block(G, *x, y0, y1, *z, 10 + k * 4 + sx + 2 * sz, B, 9 if far else .42, 'BT')
            for y, bh in ((2.25, .11), (3.45, .11)): e = .012; mbox(K, min(sx * .6, sx * .3) - e, max(sx * .6, sx * .3) + e, y - bh / 2, y + bh / 2, min(sz * .6, sz * .3) - e, max(sz * .6, sz * .3) + e, .002 if far else .005)
    for y in (2.25, 3.45):
        for s in (-1, 1): mbox(K, -.31, .31, y - .02, y + .02, s * .45 - .02, s * .45 + .02, .003); mbox(K, s * .45 - .02, s * .45 + .02, y - .02, y + .02, -.31, .31, .003)
    block(G, -.66, .66, 4.62, 4.75, -.66, .66, 30, B, 9); w = .63; block(G, -w, w, 4.75, 5.95, -w, w, 31, B, 9 if far else .3, 'BT'); mbox(K, -w - .012, w + .012, 4.775, 4.835, -w - .012, w + .012, .004); mbox(K, -w - .012, w + .012, 5.905, 5.955, -w - .012, w + .012, .004); block(G, -.67, .67, 5.95, 6.05, -.67, .67, 32, B, 9)
    block(G, -.81, .81, 6.05, 6.25, -.81, .81, 33, B * 1.5, 9); block(G, (-.60, -.10), (.60, .10), 6.25, 6.42, (-.60, -.10), (.60, .10), 34, B, 9, 'B'); mbox(K, -.05, .05, 6.41, 6.445, -.05, .05); mbox(K, -.011, .011, 6.44, 6.62, -.011, .011, .003)
    # 문자판 네 면 + 둥근 테
    cy, r, ns2 = 5.38, .47, 20 if far else 40; z0 = w + .001
    for k in range(4):
        uv = lambda x, y: ((.5 + .5 * x / r * .985) * .5, .5 + .5 * y / r * .985); c0 = [(r * S(PI * 2 * i / ns2), cy + r * C(PI * 2 * i / ns2)) for i in range(ns2)]; P = [(x, y, z0 + .022) for x, y in c0][::-1]; K.quad(turned(P, k), [uv(x, y - cy) for x, y, _ in P], [(1, 1, 1)] * ns2)
        pf = [(r + .048, 0), (r + .048, .030), (r + .040, .044), (r + .008, .044), (r - .002, .020)] if not far else [(r + .046, 0), (r + .046, .042), (r, .042), (r, .02)]
        for i in range(ns2):
            a, b = PI * 2 * i / ns2, PI * 2 * (i + 1) / ns2
            for (r0, d0), (r1, d1) in zip(pf, pf[1:]): q = turned([(r0 * S(a), cy + r0 * C(a), z0 + d0), (r1 * S(a), cy + r1 * C(a), z0 + d1), (r1 * S(b), cy + r1 * C(b), z0 + d1), (r0 * S(b), cy + r0 * C(b), z0 + d0)], k); metal(K, q)
        if not far:   # 옆 판 못 넷
            for sx in (-1, 1):
                for sy in (-1, 1): q = [(sx * .53 + .016 * C(PI * i / 3), cy + sy * .47 + .016 * S(PI * i / 3), z0 + .006) for i in range(6)]; metal(K, turned(q, k))
    # 앞 명판 (굽의 비스듬한 면): .80 × .40 가운데 y .67
    th = math.atan2(.16, .70); f = lambda x, d, n_: (x, .67 + d * C(th) + n_ * S(th), .86 - (.67 - .30 + d * C(th)) * .16 / .70 + n_ * C(th))
    for (a, b_, n0), (c_, d_, n1) in (((.41, .21, -.004), (.41, .21, .018)), ((.41, .21, .018), (.402, .202, .024))):
        q0, q1 = [(-a, -b_), (a, -b_), (a, b_), (-a, b_)], [(-c_, -d_), (c_, -d_), (c_, d_), (-c_, d_)]; [metal(K, [f(*q0[i], n0), f(*q0[(i + 1) % 4], n0), f(*q1[(i + 1) % 4], n1), f(*q1[i], n1)], SL) for i in range(4)]
    P = [f(*q, .024) for q in ((-.402, -.202), (.402, -.202), (.402, .202), (-.402, .202))]; metal(K, P, SL); print('명판 가운데', f(0, 0, .024), '기울기', round(th, 4)); return G, K
gm = mat('MI_OUT_Granite', 'granite', TX, True); cm = mat('MI_OUT_CLOCK', 'granite', TX, True); nt = cm.node_tree
for nd in [q for q in nt.nodes if q.type in ('TEX_IMAGE', 'NORMAL_MAP')]:   # 시계 재질: 법선 없이 색 · ORM · 빛 한 벌
    if nd.type == 'NORMAL_MAP' or nd.image.name.startswith('granite_N'): nt.nodes.remove(nd)
    else: nd.image = image(f"{SRC}/clock_{'BC' if '_BC' in nd.image.name else 'ORM'}.png", '_BC' not in nd.image.name)
b = next(q for q in nt.nodes if q.type == 'BSDF_PRINCIPLED'); e = nt.nodes.new('ShaderNodeTexImage'); e.image = image(f'{SRC}/clock_E.png', 0); nt.links.new(e.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1.
def join(L, name):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in L]; bpy.context.view_layer.objects.active = L[0]; bpy.ops.object.join(); L[0].name = L[0].data.name = name; return L[0]
def hand(name, pts, z, t):   # 바늘: 가운데 능선이 선 얇은 쇠
    K = Mesh(); n = len(pts)
    for i in range(n): (x0, y0), (x1, y1) = pts[i], pts[(i + 1) % n]; metal(K, [(x0, y0, z), (x1, y1, z), (x1 * .75, y1, z + t), (x0 * .75, y0, z + t)], col=.55)
    metal(K, [(x * .75, y, z + t) for x, y in pts], col=.42); cap = [(.030 * C(PI * i / 6), .030 * S(PI * i / 6), z + t + .004) for i in range(12)]; metal(K, cap, col=.5); [metal(K, [(cap[i][0] * 1.1, cap[i][1] * 1.1, z), (cap[(i + 1) % 12][0] * 1.1, cap[(i + 1) % 12][1] * 1.1, z), cap[(i + 1) % 12], cap[i]], col=.5) for i in range(12)]; return K.build(name, cm)
O = []
for far in (False, True): G, K = tower(far); O.append(join([G.build('G', gm), K.build('K', cm)], 'SM_OUT_CLOCK' + ('_L' if far else '')))
O += [hand('HAND_H', [(-.017, -.07), (.017, -.07), (.023, .17), (.012, .265), (0, .285), (-.012, .265), (-.023, .17)], .004, .006), hand('HAND_M', [(-.013, -.10), (.013, -.10), (.016, .25), (.007, .395), (0, .41), (-.007, .395), (-.016, .25)], .014, .006)]
for o in O: v = [q.co for q in o.data.vertices]; print('KIT', o.name, sum(len(p.vertices) - 2 for p in o.data.polygons), '삼각형', [round(max(q[i] for q in v) - min(q[i] for q in v), 3) for i in range(3)])
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in O]; bpy.ops.export_scene.gltf(filepath=f'{OUT}/SM_OUT_CLOCK.glb', export_format='GLB', use_selection=True, export_yup=True, export_image_format='AUTO', export_apply=True, export_normals=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True); print('KIT 저장', os.path.getsize(f'{OUT}/SM_OUT_CLOCK.glb') // 1024, 'KB')
