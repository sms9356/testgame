# 옥상 설비 모델 (v546) → assets/models/sf/sf_roof_*.glb
#   blender -b --factory-startup --python tools/tex/roof_kit.py -- <tools/tex/roofkit> <출력 폴더> [미리보기.png]
#   좌표: x, y(위), z = 게임 로컬 (원점 = 옥상 바닥 위 중심) · 정면(팬 · 조작반)은 -z
import bpy, bmesh, math, sys, os, random
from mathutils import Vector
ARG = sys.argv[sys.argv.index('--') + 1:]; D, OUT = os.path.abspath(ARG[0]) + '/', os.path.abspath(ARG[1]) + '/'
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
MAT = {}; P = lambda x, y, z: Vector((x, -z, y)); random.seed(20081019)
inp = lambda n, i: next(s for s in n.inputs if s.identifier == i)
def mat(name, rgb=(1, 1, 1), rough=.6, metal=0., img=None, two=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = next(n for n in N if n.type == 'BSDF_PRINCIPLED')
    inp(b, 'Base Color').default_value = (*rgb, 1); inp(b, 'Roughness').default_value = rough; inp(b, 'Metallic').default_value = metal; m.use_backface_culling = not two
    if img: t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(D + img + '.jpg', check_existing=True); L.new(t.outputs['Color'], inp(b, 'Base Color'))
    return m
beige, galv, frp, rust, green, conc = mat('rk_beige', rough=.55, metal=.1, img='beige'), mat('rk_galv', rough=.42, metal=.55, img='galv'), mat('rk_frp', rough=.5, img='frp'), mat('rk_rust', rough=.8, metal=.25, img='rust'), mat('rk_green', rough=.55, metal=.2, img='green'), mat('rk_conc', rough=.93, img='conc')
vane = mat('rk_vane', rough=.34, metal=.6, img='galv', two=True)
dark, foam, soil, stalk, wrap = mat('rk_dark', (.03, .03, .032), .7), mat('rk_foam', (.74, .73, .68), .9), mat('rk_soil', (.085, .06, .04), 1), mat('rk_stalk', (.26, .19, .10), .95), mat('rk_wrap', (.52, .50, .44), .75)

class Mesh:
    def __init__(s, name): s.name = name; s.bm = bmesh.new(); s.uv = s.bm.loops.layers.uv.new(); s.mats = []
    def face(s, pts, m, uvs=None, want=None, smooth=False):   # pts = 게임 좌표
        q = [P(*p) for p in pts]; f = s.bm.faces.new([s.bm.verts.new(v) for v in q])
        if m not in s.mats: s.mats.append(m)
        f.material_index = s.mats.index(m); f.smooth = smooth; f.normal_update()
        if want is not None and f.normal.dot(P(*want)) < 0: f.normal_flip(); f.normal_update()
        n = f.normal; ax = max(range(3), key=lambda i: abs(n[i]))
        for l in f.loops:   # UV: 월드 평면 투영 (1m = 1장) · 세로가 위
            c = l.vert.co; l[s.uv].uv = (c[1], c[2]) if ax == 0 else (c[0], c[2]) if ax == 1 else (c[0], c[1])
        return f
    def box(s, x0, x1, y0, y1, z0, z1, m, skip=''):
        c = lambda i, j, k: ((x0, x1)[i], (y0, y1)[j], (z0, z1)[k])
        for k, q, w in (('E', [(1, 0, 0), (1, 1, 0), (1, 1, 1), (1, 0, 1)], (1, 0, 0)), ('W', [(0, 0, 0), (0, 0, 1), (0, 1, 1), (0, 1, 0)], (-1, 0, 0)), ('T', [(0, 1, 0), (0, 1, 1), (1, 1, 1), (1, 1, 0)], (0, 1, 0)),
                        ('B', [(0, 0, 0), (1, 0, 0), (1, 0, 1), (0, 0, 1)], (0, -1, 0)), ('S', [(0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1)], (0, 0, 1)), ('N', [(0, 0, 0), (0, 1, 0), (1, 1, 0), (1, 0, 0)], (0, 0, -1))):
            if k not in skip: s.face([c(*v) for v in q], m, want=w)
    def tube(s, a, b, r, m, seg=8, r2=None, cap=False):   # 임의 두 점 사이 원기둥
        a, b = Vector(a), Vector(b); d = (b - a).normalized(); u = d.cross(Vector((0, 1, 0)) if abs(d.y) < .9 else Vector((1, 0, 0))).normalized(); v = d.cross(u); r2 = r if r2 is None else r2
        ring = lambda c, rr: [c + (u * math.cos(2 * math.pi * i / seg) + v * math.sin(2 * math.pi * i / seg)) * rr for i in range(seg)]
        A, B = ring(a, r), ring(b, r2)
        for i in range(seg): j = (i + 1) % seg; s.face([A[i], A[j], B[j], B[i]], m, want=(A[i] + A[j]) / 2 - a, smooth=True)
        if cap: s.face(A, m, want=-d); s.face(B, m, want=d)
    def path(s, pts, r, m, seg=8):
        for a, b in zip(pts, pts[1:]): s.tube(a, b, r, m, seg)
    def ring(s, c, R, r, m, seg=24, axis='z', k=4):   # 가는 철사 고리
        f = lambda a, t: ((R + math.cos(t) * r) * math.cos(a), (R + math.cos(t) * r) * math.sin(a), math.sin(t) * r)
        for i in range(seg):
            a0, a1 = 2 * math.pi * i / seg, 2 * math.pi * (i + 1) / seg
            for j in range(k):
                t0, t1 = 2 * math.pi * j / k, 2 * math.pi * (j + 1) / k; q = [f(a0, t0), f(a1, t0), f(a1, t1), f(a0, t1)]
                q = [(c[0] + p[0], c[1] + p[1], c[2] + p[2]) if axis == 'z' else (c[0] + p[0], c[1] + p[2], c[2] + p[1]) for p in q]; am, tm = (a0 + a1) / 2, (t0 + t1) / 2
                w = (math.cos(tm) * math.cos(am), math.cos(tm) * math.sin(am), math.sin(tm)); s.face(q, m, want=w if axis == 'z' else (w[0], w[2], w[1]))
    def lathe(s, prof, m, seg=24, two=False):   # (r, y) 단면 회전
        for (r0, y0), (r1, y1) in zip(prof, prof[1:]):
            for i in range(seg):
                a0, a1 = 2 * math.pi * i / seg, 2 * math.pi * (i + 1) / seg; p = lambda r, y, a: (math.cos(a) * r, y, math.sin(a) * r); am = (a0 + a1) / 2
                q = [p(r0, y0, a0), p(r0, y0, a1), p(r1, y1, a1), p(r1, y1, a0)]
                if r1 < 1e-4: q = q[:3]
                if r0 < 1e-4: q = [q[0], q[2], q[3]]
                dy, dr = y1 - y0, r1 - r0; s.face(q, m, want=(math.cos(am) * dy, -dr, math.sin(am) * dy), smooth=True)
    def done(s):
        me = bpy.data.meshes.new(s.name); bmesh.ops.remove_doubles(s.bm, verts=s.bm.verts, dist=1e-5); s.bm.to_mesh(me); s.bm.free()
        for m in s.mats: me.materials.append(m)
        o = bpy.data.objects.new(s.name, me); bpy.context.scene.collection.objects.link(o); return o
ALL = []

# ── 1) 에어컨 실외기 .90 × .76 × .34 (콘크리트 블록 받침 포함 높이 .82) ──
m = Mesh('sf_roof_ac')
for x in (-.32, .32): m.box(x - .07, x + .07, 0, .10, -.21, .21, conc); m.box(x - .02, x + .02, .10, .125, -.19, .19, galv)
X, Y0, Y1, Z = .45, .125, .82, .16; fx, fy, R = -.12, .475, .285
m.box(-X, X, Y0, Y1, -Z, Z, beige, skip='N'); m.box(-X - .008, X + .008, Y1 - .012, Y1 + .012, -Z - .008, Z + .008, beige)   # 몸통 · 윗덮개
seg = 24; C = [(fx + math.cos(2 * math.pi * i / seg) * R, fy + math.sin(2 * math.pi * i / seg) * R) for i in range(seg)]
def sq(a):   # 앞판 바깥 테두리 점 (원 구멍 → 사각)
    c, s_ = math.cos(a), math.sin(a); t = min([(X - fx) / c if c > 1e-6 else 9e9, (-X - fx) / c if c < -1e-6 else 9e9, (Y1 - fy) / s_ if s_ > 1e-6 else 9e9, (Y0 - fy) / s_ if s_ < -1e-6 else 9e9]); return (fx + c * t, fy + s_ * t)
cor = sorted([math.atan2(y - fy, x - fx) % (2 * math.pi) for x in (-X, X) for y in (Y0, Y1)])
for i in range(seg):   # 앞판(원형 구멍) + 벨마우스 안쪽
    a0, a1 = 2 * math.pi * i / seg, 2 * math.pi * (i + 1) / seg; j = (i + 1) % seg; mids = [a for a in cor if a0 + 1e-6 < a < a1 - 1e-6]
    outer = [sq(a0)] + [sq(a) for a in mids] + [sq(a1)]; m.face([(*C[i], -Z)] + [(*p, -Z) for p in outer] + [(*C[j], -Z)], beige, want=(0, 0, -1))
    am = (a0 + a1) / 2; m.face([(*C[i], -Z), (*C[j], -Z), (*C[j], -.02), (*C[i], -.02)], dark, want=(-math.cos(am), -math.sin(am), 0))
m.face([(*c, -.02) for c in C], dark, want=(0, 0, -1)); m.tube((fx, fy, -.03), (fx, fy, -.11), .05, dark, 12, cap=True)
for k in range(3):   # 팬 날개 (비틀림)
    for q in range(3):
        a = 2 * math.pi * k / 3 + q * .28; b = a + .28; r0, r1 = .05, .255; z0, z1 = -.05 - q * .02, -.07 - q * .02
        m.face([(fx + math.cos(a) * r0, fy + math.sin(a) * r0, z0), (fx + math.cos(a) * r1, fy + math.sin(a) * r1, z0), (fx + math.cos(b) * r1, fy + math.sin(b) * r1, z1), (fx + math.cos(b) * r0, fy + math.sin(b) * r0, z1)], galv, want=(0, 0, -1))
for r in (.06, .115, .17, .225, .275): m.ring((fx, fy, -Z - .022 + (r / .275) ** 2 * .012), r, .0028, galv, 24, k=3)   # 철망 보호망
for k in range(12): a = math.pi * k / 6; m.tube((fx + math.cos(a) * .06, fy + math.sin(a) * .06, -Z - .022), (fx + math.cos(a) * .285, fy + math.sin(a) * .285, -Z - .006), .0028, galv, 3)
for y in [Y0 + .06 + i * .032 for i in range(18)]: m.box(-X - .004, -X, y, y + .012, -Z + .03, Z - .03, dark)   # 옆 흡입 갤러리
for y in [Y0 + .05 + i * .032 for i in range(19)]: m.box(-X + .05, X - .24, y, y + .014, Z, Z + .004, dark)   # 뒷면 응축기 핀
m.box(.27, .44, .56, .72, -Z - .006, -Z, galv); m.box(X, X + .035, .20, .40, -.09, .09, beige)   # 명판 · 배관 덮개
m.path([(X + .02, .30, -.03), (X + .10, .28, -.03), (X + .12, .06, -.03), (X + .12, .05, .30)], .022, wrap, 8); m.path([(X + .02, .25, .03), (X + .08, .23, .03), (X + .09, .05, .03), (X + .09, .04, .30)], .014, wrap, 6)
ALL.append(m.done())

# ── 2) FRP 조립식 물탱크 2.5 × 2.5, 전체 높이 3.6 (철골 받침 1.0) ──
m = Mesh('sf_roof_tank'); H, B0, B1 = 1.25, 1.0, 3.4
for x in (-.9, .9):
    for z in (-.9, .9): m.box(x - .15, x + .15, 0, .12, z - .15, z + .15, conc); m.box(x - .055, x + .055, .12, .87, z - .055, z + .055, rust); m.box(x - .10, x + .10, .12, .135, z - .10, z + .10, rust)
for v in (-1.2, -.9, 0, .9, 1.2): m.box(-1.3, 1.3, .87, 1.0, v - .035, v + .035, rust) if abs(v) != 1.2 else m.box(-1.32, 1.32, .87, 1.0, v - .05, v + .05, rust)
for v in (-1.27, 1.27): m.box(v - .04, v + .04, .87, 1.0, -1.32, 1.32, rust)
for sgn in (-1, 1): m.tube((-.9, .2, sgn * .9), (.9, .85, sgn * .9), .018, rust, 5); m.tube((.9, .2, sgn * .9), (-.9, .85, sgn * .9), .018, rust, 5); m.tube((sgn * .9, .2, -.9), (sgn * .9, .85, .9), .018, rust, 5)
def panel(o, u, v, n, w, h):   # 압형 패널: 플랜지 → 경사 → 얕은 단 → X 자로 솟은 면
    o, u, v, n = map(Vector, (o, u, v, n)); q = lambda a, b, d: tuple(o + u * a + v * b + n * d); L = [(0, .0), (.035, .0), (.075, .045), (.15, .045), (.19, .025)]
    for (i0, d0), (i1, d1) in zip(L, L[1:]):
        for a, b in (((0, 0), (1, 0)), ((1, 0), (1, 1)), ((1, 1), (0, 1)), ((0, 1), (0, 0))):
            f = lambda c, i, d: q(w * c[0] + (i if c[0] == 0 else -i), h * c[1] + (i if c[1] == 0 else -i), d); m.face([f(a, i0, d0), f(b, i0, d0), f(b, i1, d1), f(a, i1, d1)], frp, want=n)
    i, d = L[-1]; K = [(i, i), (w - i, i), (w - i, h - i), (i, h - i)]
    for a, b in zip(K, K[1:] + K[:1]): m.face([q(*a, d), q(*b, d), q(w / 2, h / 2, .085)], frp, want=n)
W = H
for i in (0, 1):
    for j in (0, 1):
        y = B0 + j * 1.2; x = -H + i * W
        panel((x, y, -H), (1, 0, 0), (0, 1, 0), (0, 0, -1), W, 1.2); panel((x, y, H), (1, 0, 0), (0, 1, 0), (0, 0, 1), W, 1.2); panel((-H, y, x), (0, 0, 1), (0, 1, 0), (-1, 0, 0), W, 1.2); panel((H, y, x), (0, 0, 1), (0, 1, 0), (1, 0, 0), W, 1.2)
    for j in (0, 1): panel((-H + i * W, B1, -H + j * W), (1, 0, 0), (0, 0, 1), (0, 1, 0), W, W)
for y in (B0 + .02, B0 + 1.2, B1 - .02):   # 보강 앵글 띠
    for sgn in (-1, 1): e = sgn * (H + .03); m.box(-H - .05, H + .05, y - .025, y + .025, e - .02, e + .02, galv); m.box(e - .02, e + .02, y - .025, y + .025, -H - .05, H + .05, galv)
for sgn in (-1, 1): e = sgn * (H + .025); m.box(-.03, .03, B0, B1, e - .015, e + .015, galv); m.box(e - .015, e + .015, B0, B1, -.03, .03, galv)
m.tube((.45, B1 + .02, .45), (.45, B1 + .16, .45), .30, frp, 20); m.tube((.45, B1 + .16, .45), (.45, B1 + .20, .45), .33, frp, 20, cap=True); m.path([(.33, B1 + .20, .45), (.33, B1 + .26, .45), (.57, B1 + .26, .45), (.57, B1 + .20, .45)], .012, galv, 5)   # 맨홀
m.path([(-.6, B1, -.6), (-.6, B1 + .22, -.6), (-.6, B1 + .26, -.68), (-.6, B1 + .18, -.74)], .04, galv, 8)   # 통기관
LX = H + .16   # 사다리 + 등받이 울
for z in (-.22, .22): m.tube((LX, 0, z), (LX, B1 + .65, z), .02, galv, 6); m.tube((LX, 1.6, z), (H + .03, 1.6, z), .012, galv, 4); m.tube((LX, 3.1, z), (H + .03, 3.1, z), .012, galv, 4)
for k in range(12): m.tube((LX, .28 + k * .29, -.22), (LX, .28 + k * .29, .22), .012, galv, 5)
m.path([(-H - .02, 1.2, -.7), (-H - .22, 1.2, -.7), (-H - .22, .10, -.7), (-H - .22, .10, .9)], .035, wrap, 8); m.path([(-H - .02, 3.15, .7), (-H - .18, 3.15, .7), (-H - .18, .06, .7), (-H - .6, .06, .7)], .028, galv, 8)   # 급수 · 넘침관
m.box(-H - .29, -H - .15, .62, .76, -.77, -.63, green); m.ring((-H - .22, .69, -.80), .07, .010, rust, 14)   # 밸브
ALL.append(m.done())

# ── 3) 무동력 흡출기 (콘크리트 받침 .62 각) ──
m = Mesh('sf_roof_vent'); m.box(-.31, .31, 0, .34, -.31, .31, conc, skip='B'); m.box(-.35, .35, .34, .37, -.35, .35, galv); m.box(-.35, .35, .27, .34, -.355, -.35, galv); m.box(-.35, .35, .27, .34, .35, .355, galv); m.box(-.355, -.35, .27, .34, -.35, .35, galv); m.box(.35, .355, .27, .34, -.35, .35, galv)
m.lathe([(.30, .37), (.215, .43), (.215, .56), (.235, .565), (.235, .585), (.20, .585)], galv, 24)
m.lathe([(.12, .58), (.14, .70), (.12, .90)], dark, 14)
n = 22; prof = [(.205, .585), (.285, .645), (.325, .735), (.315, .825), (.25, .905), (.15, .945)]
for i in range(n):   # 굽은 날개
    for (r0, y0), (r1, y1) in zip(prof, prof[1:]):
        t = lambda y: (y - .585) * 1.1; a = 2 * math.pi * i / n; g = lambda r, y, off, ins: ((r - ins) * math.cos(a + t(y) + off), y, (r - ins) * math.sin(a + t(y) + off))
        m.face([g(r0, y0, 0, 0), g(r0, y0, .30, .045), g(r1, y1, .30, .045), g(r1, y1, 0, 0)], vane, want=(math.cos(a + t(y0)), 0, math.sin(a + t(y0))), smooth=True)
m.lathe([(.165, .94), (.155, .955), (.06, .975), (.0, .98)], galv, 22); m.tube((0, .975, 0), (0, 1.0, 0), .02, galv, 8, cap=True)
ALL.append(m.done())

# ── 4) 통신 철탑 7m (앵글 격자 · 가새) + TV 안테나 2 + 피뢰침 ──
m = Mesh('sf_roof_mast'); T0, T1, HT = .42, .24, 7.0; w = lambda y: T0 + (T1 - T0) * y / HT; cs = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
for a, b in cs: m.box(a * T0 - .14, a * T0 + .14, 0, .10, b * T0 - .14, b * T0 + .14, conc); m.tube((a * T0, .1, b * T0), (a * T1, HT, b * T1), .026, galv, 6)
ys = [.1 + i * (HT - .1) / 8 for i in range(9)]
for y0, y1 in zip(ys, ys[1:]):
    for i in range(4):
        (a, b), (c, d) = cs[i], cs[(i + 1) % 4]; m.tube((a * w(y1), y1, b * w(y1)), (c * w(y1), y1, d * w(y1)), .014, galv, 4); m.tube((a * w(y0), y0, b * w(y0)), (c * w(y1), y1, d * w(y1)), .011, galv, 4); m.tube((c * w(y0), y0, d * w(y0)), (a * w(y1), y1, b * w(y1)), .011, galv, 4)
m.box(-.30, .30, HT, HT + .03, -.30, .30, rust); m.tube((0, HT, 0), (0, HT + 1.4, 0), .02, galv, 6, r2=.006)
def yagi(y, ang, L, n_):   # 야기 안테나
    c, s_ = math.cos(ang), math.sin(ang); m.tube((c * .2, y, s_ * .2), (c * (.2 + L), y, s_ * (.2 + L)), .012, galv, 5)
    for i in range(n_): r = .3 + i * (L - .15) / (n_ - 1); h = .42 - i * .022; m.tube((c * r - s_ * h, y, s_ * r + c * h), (c * r + s_ * h, y, s_ * r - c * h), .006, galv, 4)
yagi(5.9, .5, 1.5, 9); yagi(6.5, 2.4, 1.15, 7)
m.path([(-.30, .1, -.30), (-.27, 3.2, -.27), (-.2, 6.9, -.2)], .012, dark, 5); m.box(-.24, .24, 1.0, 1.55, -.52, -.36, galv); m.path([(0, 1.0, -.44), (0, .04, -.44), (0, .04, -1.0)], .016, dark, 5)   # 케이블 · 단자함
for i in range(16):   # 접시 안테나
    for (r0, d0), (r1, d1) in zip([(0, 0), (.2, .03), (.38, .10), (.5, .18)], [(.2, .03), (.38, .10), (.5, .18), (.5, .18)][:3]):
        a0, a1 = 2 * math.pi * i / 16, 2 * math.pi * (i + 1) / 16; tl = .55; q = [(r0, a0, d0), (r1, a0, d1), (r1, a1, d1), (r0, a1, d0)]
        if r0 == 0: q = q[:3]
        pt = [(r * math.cos(a), 4.4 + r * math.sin(a) * math.cos(tl) + d * math.sin(tl), .42 + d * math.cos(tl) - r * math.sin(a) * math.sin(tl)) for r, a, d in q]; m.face(pt, vane, want=(0, .5, 1), smooth=True)
m.tube((0, 4.4, .2), (0, 4.4, .43), .03, galv, 6)
ALL.append(m.done())

# ── 5) 투광등 (기둥 2.6m · 발광면은 게임 쪽 lamp 상자) ──
m = Mesh('sf_roof_flood'); m.box(-.14, .14, 0, .02, -.14, .14, galv); m.tube((0, .02, 0), (0, 2.5, 0), .038, galv, 10); m.tube((0, .02, 0), (0, .3, 0), .05, rust, 10)
m.box(-.24, -.225, 2.45, 2.72, -.03, .03, galv); m.box(.225, .24, 2.45, 2.72, -.03, .03, galv); m.box(-.24, .24, 2.44, 2.455, -.03, .03, galv)
m.box(-.22, .22, 2.585, 2.70, -.13, .13, beige); m.box(-.23, .23, 2.56, 2.59, -.14, .14, galv, skip='B')
for i in range(9): x = -.17 + i * .0425; m.box(x - .005, x + .005, 2.70, 2.76, -.10, .10, galv)
m.path([(.05, 1.9, .03), (.055, .5, .03), (.055, .05, .03)], .008, dark, 5); m.box(-.06, .06, 1.1, 1.3, -.09, -.035, galv)
ALL.append(m.done())

# ── 6) 루프 드레인 (돔 거름망) ──
m = Mesh('sf_roof_drain'); m.lathe([(.17, .0), (.165, .018), (.12, .012), (.11, .004)], rust, 20); m.lathe([(.11, .004), (.0, .0041)], dark, 16)
for k in range(10): a = 2 * math.pi * k / 10; m.path([(math.cos(a) * .11, .01, math.sin(a) * .11), (math.cos(a) * .095, .06, math.sin(a) * .095), (math.cos(a) * .05, .095, math.sin(a) * .05), (0, .105, 0)], .006, rust, 4)
m.ring((0, .055, 0), .096, .005, rust, 16, axis='y')
ALL.append(m.done())

# ── 7) 스티로폼 텃밭 상자 (마른 고춧대) ──
m = Mesh('sf_roof_planter'); w0, d0, t, hh = .42, .28, .035, .33
for a, b, c, d in ((-w0, w0, -d0, -d0 + t), (-w0, w0, d0 - t, d0), (-w0, -w0 + t, -d0 + t, d0 - t), (w0 - t, w0, -d0 + t, d0 - t)): m.box(a, b, 0, hh, c, d, foam)
m.box(-w0 - .012, w0 + .012, .24, .27, -d0 - .012, d0 + .012, foam)
g = [[.265 + random.uniform(-.018, .018) for _ in range(6)] for _ in range(9)]; gx = lambda i: -w0 + t + i * (2 * w0 - 2 * t) / 8; gz = lambda j: -d0 + t + j * (2 * d0 - 2 * t) / 5
for i in range(8):
    for j in range(5): m.face([(gx(i), g[i][j] + .02, gz(j)), (gx(i), g[i][j + 1] + .02, gz(j + 1)), (gx(i + 1), g[i + 1][j + 1] + .02, gz(j + 1)), (gx(i + 1), g[i + 1][j] + .02, gz(j))], soil, want=(0, 1, 0), smooth=True)
for x in (-.25, .02, .27):
    z = random.uniform(-.06, .06); top = random.uniform(.55, .75); lean = random.uniform(-.10, .10); m.tube((x + .03, .2, z), (x + .035, .95, z), .008, stalk, 5); p0, p1 = Vector((x, .27, z)), Vector((x + lean, top, z + lean * .6)); m.tube(p0, p1, .007, stalk, 5, r2=.004)
    for k in range(6):
        q = p0.lerp(p1, .35 + k * .12); a = random.uniform(0, 6.28); e = q + Vector((math.cos(a) * .13, .05 - k * .012, math.sin(a) * .13)); m.tube(q, e, .003, stalk, 3)
        s_ = Vector((-math.sin(a), 0, math.cos(a))) * .022; f = e + Vector((math.cos(a) * .02, -.09, math.sin(a) * .02)); m.face([e, (e + f) / 2 + s_, f, (e + f) / 2 - s_], soil if k % 2 else stalk, want=(math.cos(a), 0, math.sin(a)))
ALL.append(m.done())

# ── 8) 옥상 배관 한 구간 4m (보온 냉매관 2 + 전선관 · 콘크리트 블록 받침) ──
m = Mesh('sf_roof_pipe')
for x in (-1.0, 1.0): m.box(x - .10, x + .10, 0, .10, -.16, .16, conc); m.box(x - .02, x + .02, .10, .115, -.15, .15, galv)
    
for z, r, mm in ((-.09, .040, wrap), (.01, .030, wrap), (.10, .016, galv)): m.tube((-2, .115 + r, z), (2, .115 + r, z), r, mm, 8)
for x in (-1.45, -.4, .55, 1.5): m.tube((x, .155, -.09), (x + .05, .155, -.09), .0425, galv, 8); m.tube((x + .1, .145, .01), (x + .14, .145, .01), .032, galv, 8)
for x in (-1.0, 1.0): m.box(x - .015, x + .015, .115, .20, -.135, -.13, galv); m.box(x - .015, x + .015, .195, .20, -.135, .125, galv)
ALL.append(m.done())

# ── 9) 비상발전기 1.5 × 1.2 × .9 (조작반 · 시동 레버는 게임 쪽에서 +z 면에 붙는다) ──
m = Mesh('sf_roof_gen')
for z in (-.40, .40): m.box(-.76, .76, .02, .12, z - .04, z + .04, rust)
for x in (-.6, 0, .6): m.box(x - .04, x + .04, .03, .11, -.36, .36, rust)
m.box(-.50, .06, .24, .62, -.20, .20, green); m.box(-.44, .0, .62, .82, -.13, .13, green); m.box(-.46, .02, .16, .24, -.16, .16, dark)   # 엔진 블록 · 헤드 · 오일팬
for i in range(4): x = -.40 + i * .125; m.tube((x, .72, -.13), (x, .72, -.24), .022, rust, 7); m.box(x - .035, x + .035, .82, .85, -.08, .08, dark)
m.tube((-.45, .72, -.26), (.05, .72, -.26), .038, rust, 9, cap=True); m.path([(.05, .72, -.26), (.16, .78, -.26), (.20, 1.24, -.26)], .034, rust, 9)
m.tube((.06, .44, 0), (.62, .44, 0), .235, green, 20, cap=True)   # 교류 발전기
for i in range(10): a = 2 * math.pi * i / 10; m.box(.62, .625, .44 + math.sin(a) * .15 - .015, .44 + math.sin(a) * .15 + .015, math.cos(a) * .15 - .03, math.cos(a) * .15 + .03, dark)
m.box(-.74, -.64, .16, .98, -.36, .36, green); m.box(-.745, -.74, .22, .92, -.31, .31, dark)   # 라디에이터
for i in range(21): z = -.30 + i * .03; m.box(-.752, -.745, .22, .92, z - .003, z + .003, galv)
m.tube((-.69, .98, .15), (-.69, 1.03, .15), .035, galv, 10, cap=True); m.path([(-.64, .88, .1), (-.55, .92, .08), (-.42, .84, .04)], .028, dark, 8); m.path([(-.64, .24, -.1), (-.56, .22, -.1), (-.48, .30, -.08)], .028, dark, 8)
for a in range(6): t = a * math.pi / 3; m.face([(-.60, .58 + math.cos(t) * .05, math.sin(t) * .05), (-.60, .58 + math.cos(t) * .30, math.sin(t) * .30), (-.57, .58 + math.cos(t + .4) * .30, math.sin(t + .4) * .30), (-.57, .58 + math.cos(t + .3) * .05, math.sin(t + .3) * .05)], vane, want=(1, 0, 0))
m.tube((-.30, .52, .20), (-.30, .52, .33), .05, beige, 10, cap=True); m.tube((-.12, .52, .20), (-.12, .50, .36), .04, dark, 10, cap=True); m.box(.30, .62, .12, .32, .26, .42, dark)   # 필터 · 배터리
m.path([(.36, .32, .34), (.30, .42, .30), (.05, .40, .22)], .010, rust, 5)
for x in (-.74, .70):   # 비가림 틀 + 지붕
    for z in (-.40, .40): m.box(x - .02, x + .02, .12, 1.16, z - .02, z + .02, green)
m.box(-.80, .78, 1.16, 1.18, -.46, .46, green); m.box(-.80, .78, 1.13, 1.16, -.46, -.45, green); m.box(-.80, .78, 1.13, 1.16, .45, .46, green); m.box(.12, .68, .72, 1.08, .36, .42, beige)
ALL.append(m.done())

for o in ALL:
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; f = OUT + o.name + '.glb'
    bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', use_selection=True, export_image_format='JPEG', export_jpeg_quality=80, export_yup=True, export_apply=True)
    print('KIT', o.name, 'tris', sum(len(p.vertices) - 2 for p in o.data.polygons), 'mats', len(o.data.materials), 'KB', os.path.getsize(f) // 1024)
if len(ARG) > 2:
    sc = bpy.context.scene; pos = dict(sf_roof_ac=(-2.6, -2.6), sf_roof_tank=(3.6, 1.6), sf_roof_vent=(-1.2, -2.7), sf_roof_mast=(-3.6, 3.6), sf_roof_flood=(-.1, .6), sf_roof_drain=(-.3, -3.2), sf_roof_planter=(.7, -2.9), sf_roof_pipe=(-3.2, -.8), sf_roof_gen=(-1.6, .4))
    for o in ALL: x, z = pos[o.name]; o.location = P(x, 0, z); o.rotation_euler.z = 0
    me = bpy.data.meshes.new('g'); me.from_pydata([P(-9, 0, -9), P(9, 0, -9), P(9, 0, 9), P(-9, 0, 9)], [], [(0, 1, 2, 3)]); gm = bpy.data.materials.new('g'); gm.use_nodes = True; inp(next(n for n in gm.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), 'Base Color').default_value = (.1, .17, .12, 1); me.materials.append(gm); sc.collection.objects.link(bpy.data.objects.new('g', me))
    sun = bpy.data.lights.new('S', 'SUN'); sun.energy = 3; sun.angle = .2; so = bpy.data.objects.new('S', sun); so.rotation_euler = (-.75, .35, .3); sc.collection.objects.link(so); wd = bpy.data.worlds.new('W'); sc.world = wd; wd.use_nodes = True; next(n for n in wd.node_tree.nodes if n.type == 'BACKGROUND').inputs[0].default_value = (.55, .62, .7, 1)
    cam = bpy.data.cameras.new('C'); co = bpy.data.objects.new('C', cam); sc.collection.objects.link(co); sc.camera = co; sc.render.engine = 'CYCLES'; sc.cycles.samples = 32; sc.cycles.use_denoising = True; sc.render.resolution_x, sc.render.resolution_y = 1100, 700
    for i, (e, t, L) in enumerate((((-1.0, 2.6, -8.5), (0, 1.5, 0), 28), ((-1.6, 1.0, -4.9), (-1.5, .45, -2.4), 32), ((.6, 1.7, -2.2), (-1.6, .6, .4), 34))):
        cam.lens = L; co.location = P(*e); co.rotation_euler = (P(*t) - P(*e)).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = ARG[2] + '_%d.png' % i; bpy.ops.render.render(write_still=True)
