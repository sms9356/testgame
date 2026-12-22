# 2008년식 승용차 3종(세단 · 경차 해치백 · SUV, 상표 · 로고 없음)을 블렌더로 만들어 carMesh.js 로 굽는다 (v547)
#   실행: blender -b --factory-startup --python tools/tex/car_kit.py -- <저장소 절대 경로> [미리보기 폴더]
#   좌표(게임): 길이 +X(앞) · 높이 Y · 폭 Z, 바닥 y=0. 부품: paint · glass · dark · chrome · head · tail (번호판은 carKit.js 가 붙인다)
#   차체 = 단면을 앞뒤로 이은 곡면 + 휠 아치 불리언. 유리 · 등화 · 문 틈 · 그릴은 광선으로 차체에 붙인 얇은 조각이라 곡면을 그대로 따른다
import bpy, bmesh, sys, os, math, json, base64
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
A = sys.argv[sys.argv.index('--') + 1:]; REPO = A[0]; PREV = A[1] if len(A) > 1 else None
MATS = ['paint', 'glass', 'dark', 'chrome', 'head', 'tail']
SPEC = {
  'sedan': dict(L=4.6, W=1.76, wb=2.68, r=.31, sill=.2, roof=1.42, belt=.97, cab=[-1.62, -.92, .22, 1.12], bx=-.22,
    top=[(-2.3, .93), (-2.05, .995), (-1.45, 1.02), (.95, 1.0), (1.5, .95), (2.0, .86), (2.3, .75)], lean=(.07, .1), hub='cap', bump='paint'),
  'mini': dict(L=3.5, W=1.6, wb=2.36, r=.28, sill=.2, roof=1.48, belt=.95, cab=[-1.69, -1.5, .12, .98], bx=-.32,
    top=[(-1.75, .93), (-1.6, .98), (.85, .98), (1.25, .91), (1.58, .8), (1.75, .69)], lean=(.03, .1), hub='cap', bump='dark'),
  'suv': dict(L=4.6, W=1.84, wb=2.64, r=.36, sill=.32, roof=1.72, belt=1.1, cab=[-2.22, -2.0, .3, 1.14], bx=-.3,
    top=[(-2.3, 1.08), (-2.1, 1.13), (1.0, 1.13), (1.6, 1.08), (2.1, .99), (2.3, .87)], lean=(.03, .07), hub='spoke', bump='dark'),
}
G2B = lambda p: (p[0], -p[2], p[1])      # 게임 → 블렌더
lerp = lambda a, b, t: a + (b - a) * t

class Mesh:
    def __init__(s): s.v = []; s.f = []; s.m = []; s.sm = []
    def add(s, vs, fs, mat, smooth=True):
        o = len(s.v); s.v += [tuple(map(float, p)) for p in vs]; s.f += [tuple(i + o for i in f) for f in fs]; s.m += [MATS.index(mat)] * len(fs); s.sm += [smooth] * len(fs)
    def grid(s, rows, mat, flip=False, close=False, smooth=True):
        n = len(rows[0]); vs = [p for r in rows for p in r]; fs = []
        for i in range(len(rows) - 1):
            for j in range(n if close else n - 1):
                k = (j + 1) % n; q = (i * n + j, i * n + k, (i + 1) * n + k, (i + 1) * n + j); fs.append(q[::-1] if flip else q)
        s.add(vs, fs, mat, smooth)
    def obj(s, name):
        me = bpy.data.meshes.new(name); me.from_pydata([G2B(p) for p in s.v], [], s.f)
        for m in MATS: me.materials.append(bpy.data.materials.get(m) or bpy.data.materials.new(m))
        for p, m, q in zip(me.polygons, s.m, s.sm): p.material_index = m; p.use_smooth = q
        o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o

def fix_normals(o, weld=1e-4):
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=weld)
    bmesh.ops.dissolve_degenerate(bm, dist=1e-5, edges=bm.edges); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()

def body(S, hi):
    L, W, sill, wb = S['L'], S['W'], S['sill'], S['wb']; hx = L / 2; px, py = zip(*S['top'])
    ytop = lambda x: float(np.mean([np.interp(x + d, px, py) for d in (-.12, -.06, 0, .06, .12)]))
    def ring(x, inset=0.):
        s = sill + .05 * max(0, (abs(x) - (hx - .5)) / .5); t = ytop(x); w = W / 2 * (1 - .06 * (abs(x) / hx) ** 4); e = t - .055; H = e - s; r = .07
        P = [(0, s), (w * .6, s), (w * .93, s), (w * .965, s + .035)]
        side = lambda y: w * (1 - .035 * ((y - s) / H - .5) ** 2 * 4) + (.012 * math.exp(-(((y - s) / H - .74) / .05) ** 2) if hi else 0)
        for f in ((.14, .26, .38, .5, .6, .68, .74, .8) if hi else (.35, .72)): P.append((side(s + H * f), s + H * f))
        z1 = side(e - r)
        for a in ((0, 25, 50, 72, 90) if hi else (0, 90)): a = math.radians(a); P.append((z1 - r * (1 - math.cos(a)) * 1.2, e - r + r * math.sin(a)))
        for f in (.72, .4, 0): P.append((w * f, t - .05 * f * f))
        if inset: cy = (s + t) / 2; P = [(max(0, z - inset) if z else 0, y - math.copysign(min(inset, abs(y - cy)), y - cy)) for z, y in P]
        return P, w
    def warp(x, z, y, w):   # 앞뒤 끝: 위에서 볼 때 둥글게 · 옆에서 볼 때 위가 눕게
        u = max(0, (abs(x) - (hx - .75)) / .75); k = u * u; ln = S['lean'][1 if x > 0 else 0]
        return x - math.copysign(k * (.15 * abs(z / w) ** 2.4 + ln * max(0, (y - .5) / .4) ** 1.3), x)
    r = .08; st = [(x, 0.) for x in np.linspace(-hx + r, hx - r, 35 if hi else 13)]
    ang = (30, 60, 85) if hi else (75,)
    st = [(-(hx - r + r * math.sin(math.radians(a))), r * (1 - math.cos(math.radians(a)))) for a in ang[::-1]] + st + [((hx - r + r * math.sin(math.radians(a))), r * (1 - math.cos(math.radians(a)))) for a in ang]
    rows = []
    for x, ins in st:
        P, w = ring(x, ins); full = [(z, y) for z, y in P] + [(-z, y) for z, y in P[-2:0:-1]]
        rows.append([(warp(x, z, y, w), y, z) for z, y in full])
    M = Mesh(); M.grid(rows, 'paint', close=True)
    for x, ins in (st[0], st[-1]):   # 끝면
        P, w = ring(x, ins); cs = np.linspace(-1, 1, 13 if hi else 4)
        M.grid([[(warp(x, z * c, y, w), y, z * c) for c in cs] for z, y in P[1:-1]], 'paint')
        for (z, y), (z0, y0) in ((P[1], P[0]), (P[-2], P[-1])): M.grid([[(warp(x, z * c, y, w), y, z * c) for c in cs], [(warp(x, z * c, y0, w), y0, z * c) for c in cs]], 'paint') if abs(y - y0) > 1e-4 else None
    o = M.obj('body'); fix_normals(o, .002)
    ar = S['r'] + (.065 if S['hub'] == 'cap' else .085)
    for x in (wb / 2, -wb / 2):
        for sd in (1, -1):
            bpy.ops.mesh.primitive_cylinder_add(vertices=40 if hi else 14, radius=ar, depth=.42, location=G2B((x, S['r'] + .01, sd * (W / 2 - .13))), rotation=(math.pi / 2, 0, 0))
            c = bpy.context.object; c.data.materials.clear()
            for m in MATS: c.data.materials.append(bpy.data.materials[m])
            for p in c.data.polygons: p.material_index = MATS.index('dark')
            md = o.modifiers.new('b', 'BOOLEAN'); md.operation = 'DIFFERENCE'; md.object = c; md.solver = 'EXACT'
            bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='b'); bpy.data.objects.remove(c)
    return o, ytop

def cabin(S, hi):
    W, roof = S['W'], S['roof']; c0, c1, c2, c3 = S['cab']; y0 = S['belt'] - .09; rr = .075; yt = roof - .035
    lv = [(v, 0) for v in np.linspace(0, 1, 6 if hi else 2)]; H = yt - rr - y0; rows = []
    N = 5 if hi else 1; nx, nz = (12, 8) if hi else (3, 2)
    def plan(x0, x1, w, rad):
        P = []; bow = lambda z: .09 * (z / w) ** 2
        for a in np.linspace(0, 90, N + 1): P.append((x1 - rad + rad * math.cos(math.radians(a)), w - rad + rad * math.sin(math.radians(a))))
        for t in np.linspace(0, 1, nx)[1:-1]: P.append((lerp(x1 - rad, x0 + rad, t), w))
        for a in np.linspace(90, 180, N + 1): P.append((x0 + rad + rad * math.cos(math.radians(a)), w - rad + rad * math.sin(math.radians(a))))
        F = P + [(x0, z) for z in np.linspace(w - rad, -(w - rad), nz)[1:-1]] + [(x, -z) for x, z in P[::-1]] + [(x1, z) for z in np.linspace(-(w - rad), w - rad, nz)[1:-1]]
        m = (x0 + x1) / 2
        return [(x - math.copysign(bow(z) * min(1, abs(x - m) / ((x1 - x0) / 2)) ** 6, x - m), z) for x, z in F]
    def lev(v, ins, y):
        b = .05 * math.sin(math.pi * min(1, v))
        return [(x, y, z) for x, z in plan(lerp(c0, c1, v) - b * .5 + ins, lerp(c3, c2, v) + b * .5 - ins, lerp(W / 2 - .075, W / 2 - .235, v ** 1.25) - ins, .1)]
    for v, _ in lv: rows.append(lev(v, 0, y0 + H * v))
    for a in ((22, 45, 68, 90) if hi else (60,)): a = math.radians(a); rows.append(lev(1, rr * (1 - math.cos(a)) * 1.15, yt - rr + rr * math.sin(a)))
    last = rows[-1]; cx = (c1 + c2) / 2; yl = last[0][1]
    for k in ((.8, .55, .28, 0) if hi else (.5, 0)): rows.append([(cx + (x - cx) * k, yl + (roof - yl) * (1 - k * k), z * k) for x, y, z in last])
    M = Mesh(); M.grid(rows, 'paint', close=True); o = M.obj('cabin'); fix_normals(o, .0015)
    return o

class Skin:   # 광선으로 차체 겉면에 붙이기
    def __init__(s, objs, hi=True):
        V, F = [], []; s.add = 0 if hi else .024
        for o in objs:
            k = len(V); V += [v.co.copy() for v in o.data.vertices]; F += [[i + k for i in p.vertices] for p in o.data.polygons if p.material_index == 0]
        s.t = BVHTree.FromPolygons(V, F); s.M = Mesh()
    def hit(s, d, a, y, off):   # d: 'side+1' 같은 방향 이름 → (가로 좌표 a, 높이 y)를 표면으로
        th = {'L': 90, 'R': -90, 'F': 0, 'B': 180}.get(d, d); t = math.radians(th); D = Vector((math.cos(t), 0, math.sin(t)))   # 바깥 방향 (게임)
        if d in ('L', 'R'): o = Vector((a, y, 0))
        elif d in ('F', 'B'): o = Vector((0, y, a))
        else: o = Vector((-math.sin(t) * a, y, math.cos(t) * a))
        h, n, i, _ = s.t.ray_cast(Vector(G2B(o + D * 6)), Vector(G2B(-D)))
        if h is None: return None
        db = Vector(G2B(D)); n = n if n.dot(db) > 0 else -n; h = h + n * (off + s.add); return (h.x, h.z, -h.y)
    def wrap(s, px, pz, sx, sz, t0, t1, ylo, yhi, mat, off, nu, nv):   # 모서리를 감싸는 조각: 차 안 한 점에서 부챗살로 (각도 0 = 앞뒤, 90 = 옆) · ylo/yhi(u)
        rows = []
        for j in range(nv + 1):
            row = []
            for i in range(nu + 1):
                u = i / nu; t = math.radians(lerp(t0, t1, u)); D = Vector((sx * math.cos(t), 0, sz * math.sin(t))); y = lerp(ylo(u), yhi(u), j / nv)
                h, n, _, _ = s.t.ray_cast(Vector(G2B(Vector((px, y, pz)) + D * 3)), Vector(G2B(-D)))
                if h is None: row.append(None); continue
                db = Vector(G2B(D)); n = n if n.dot(db) > 0 else -n; h = h + n * (off + s.add); row.append((h.x, h.z, -h.y))
            rows.append(row)
        return s._quad(rows, mat, Vector((sx, 0, sz)))
    def up(s, x, z, off):
        h, n, i, _ = s.t.ray_cast(Vector(G2B((x, 4, z))), Vector((0, 0, -1))); return None if h is None else (h.x, h.z + off, -h.y)
    def _quad(s, rows, mat, D):
        rows = [[p for p in r] for r in rows]
        if any(p is None for r in rows for p in r): return False
        a, b, c = (Vector(rows[0][0]), Vector(rows[0][-1]), Vector(rows[-1][0])); f = (b - a).cross(c - a).dot(D) < 0
        s.M.grid(rows, mat, flip=f); return True
    def dirv(s, d): t = math.radians({'L': 90, 'R': -90, 'F': 0, 'B': 180}.get(d, d)); return Vector((math.cos(t), 0, math.sin(t)))
    def patch(s, d, q, mat, off=.004, nu=8, nv=4, bow=0):   # q = [왼아래, 오른아래, 오른위, 왼위]
        rows = []
        for j in range(nv + 1):
            v = j / nv; l = [lerp(q[0][k], q[3][k], v) for k in (0, 1)]; r = [lerp(q[1][k], q[2][k], v) for k in (0, 1)]
            rows.append([s.hit(d, lerp(l[0], r[0], i / nu), lerp(l[1], r[1], i / nu) + bow * math.sin(math.pi * i / nu) * (1 if v > .5 else 0), off) for i in range(nu + 1)])
        ok = s._quad(rows, mat, s.dirv(d))
        if not ok: print('MISS', d, q)
        return ok
    def line(s, d, pts, mat='dark', w=.008, off=.0045, step=.035):
        P = [pts[0]]
        for a, b in zip(pts, pts[1:]):
            n = max(1, round(math.dist(a, b) / step)); P += [(lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)) for i in range(1, n + 1)]
        A_, B_ = [], []
        for i, p in enumerate(P):
            a, b = P[max(0, i - 1)], P[min(len(P) - 1, i + 1)]; t = (b[0] - a[0], b[1] - a[1]); l = math.hypot(*t) or 1; n = (-t[1] / l * w / 2, t[0] / l * w / 2)
            A_.append(s.hit(d, p[0] + n[0], p[1] + n[1], off)); B_.append(s.hit(d, p[0] - n[0], p[1] - n[1], off))
        k = [i for i in range(len(P)) if A_[i] and B_[i]]
        if len(k) > 1: s._quad([[A_[i] for i in k], [B_[i] for i in k]], mat, s.dirv(d))
    def topline(s, pts, mat='dark', w=.008, off=.0045):
        A_, B_ = [], []
        for i, p in enumerate(pts):
            a, b = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]; t = (b[0] - a[0], b[1] - a[1]); l = math.hypot(*t) or 1; n = (-t[1] / l * w / 2, t[0] / l * w / 2)
            A_.append(s.up(p[0] + n[0], p[1] + n[1], off)); B_.append(s.up(p[0] - n[0], p[1] - n[1], off))
        if all(A_) and all(B_): s._quad([A_, B_], mat, Vector((0, 1, 0)))

def rbox(M, c, size, mat, bev=.012, seg=2, rot=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    if bev: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bev, min(size) * .45), segments=seg, profile=.5, affect='EDGES')
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.verts.index_update(); vs = []
    for v in bm.verts:
        p = v.co.copy()
        if rot: p = Vector((p.x * math.cos(rot) + p.z * math.sin(rot), p.y, -p.x * math.sin(rot) + p.z * math.cos(rot)))
        vs.append((p.x + c[0], p.y + c[1], p.z + c[2]))
    M.add(vs, [[v.index for v in f.verts] for f in bm.faces], mat); bm.free()

def lathe(M, x, y, z, sd, prof, mat, seg):   # prof: [(반지름, 바깥으로 나온 거리)]
    rows = [[(x + r * math.cos(a), y + r * math.sin(a), z + sd * o) for a in np.linspace(0, 2 * math.pi, seg, endpoint=False)] for r, o in prof]
    M.grid(rows, mat, flip=sd < 0, close=True)

def wheel(M, S, x, sd, hi):
    r = S['r']; z = sd * (S['W'] / 2 - .035); sg = 32 if hi else 10; rim = r * .66
    if hi: lathe(M, x, r, z, sd, [(rim * .9, -.19), (r * .93, -.19), (r * .985, -.175), (r, -.15), (r, -.045), (r * .985, -.018), (r * .93, 0), (r * .8, .006), (rim * 1.03, 0), (rim, -.012)], 'dark', sg)
    else: lathe(M, x, r, z, sd, [(r, -.18), (r, -.01), (rim, 0)], 'dark', sg)
    if not hi: lathe(M, x, r, z, sd, [(rim, 0), (.001, .004)], 'chrome', sg); return
    if S['hub'] == 'cap':
        lathe(M, x, r, z, sd, [(rim, -.012), (rim * .97, .004), (rim * .86, .006), (rim * .78, -.006), (rim * .5, .002), (rim * .3, .012), (rim * .24, .02), (.002, .022)], 'chrome', sg)
        for k in range(10):   # 휠 덮개 바람 구멍
            a = k * math.pi / 5; c, s_ = math.cos(a), math.sin(a); q = []
            for t in np.linspace(0, 2 * math.pi, 8, endpoint=False): u, v = .02 * math.cos(t), .014 * math.sin(t); R = rim * .66 + u; q.append((x + R * c - v * s_, r + R * s_ + v * c, z + sd * .003))
            M.add(q, [tuple(range(8)) if sd > 0 else tuple(range(8))[::-1]], 'dark')
    else:
        lathe(M, x, r, z, sd, [(rim, -.012), (rim * .98, .004), (rim * .9, .002), (rim * .87, -.03)], 'chrome', sg); lathe(M, x, r, z, sd, [(rim * .88, -.045), (.002, -.045)], 'dark', sg)
        lathe(M, x, r, z, sd, [(rim * .3, -.03), (rim * .28, .0), (rim * .2, .008), (.002, .01)], 'chrome', 16)
        for k in range(5):
            a = math.pi / 2 + k * math.tau / 5; c, s_ = math.cos(a), math.sin(a); vs = []
            for R, w, o in ((rim * .18, .042, .002), (rim * .9, .03, -.001)):
                for v, dz in ((-w, -.03), (-w * .75, o), (w * .75, o), (w, -.03)): vs.append((x + R * c - v * s_, r + R * s_ + v * c, z + sd * dz))
            fs = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6)]; M.add(vs, [f[::-1] if sd > 0 else f for f in fs], 'chrome', False)

def build(kind, hi):
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    S = SPEC[kind]; L, W, hx, belt, roof, sill = S['L'], S['W'], S['L'] / 2, S['belt'], S['roof'], S['sill']; c0, c1, c2, c3 = S['cab']; bx = S['bx']; ax = S['wb'] / 2; r = S['r']
    b, ytop = body(S, hi); c = cabin(S, hi); K = Skin([b, c], hi); M = K.M; nu, nv = (8, 5) if hi else (2, 2)
    yb, yt = belt + .035, roof - .125; y0 = belt - .09; Hc = roof - .11 - y0
    xf = lambda y: lerp(c3, c2, (y - y0) / Hc); xr = lambda y: lerp(c0, c1, (y - y0) / Hc)
    # 옆 유리: 고무 몰딩(검정) 위에 유리 — 앞문 · 뒷문 · (SUV) 짐칸
    qx = {'suv': -1.32, 'mini': -1.06}.get(kind); pf, pr = .15, (.2 if kind == 'sedan' else .17)
    wins = [[(bx + .035, yb), (xf(yb) - pf - .04, yb), (xf(yt) - pf + .02, yt), (bx + .035, yt)]]
    if qx: wins += [[(qx + .04, yb), (bx - .035, yb), (bx - .035, yt), (qx + .04, yt)], [(xr(yb) + pr, yb), (qx - .04, yb), (qx - .04, yt), (xr(yt) + pr, yt)]]
    else: wins += [[(xr(yb) + pr + (.12 if kind == 'sedan' else 0), yb), (bx - .035, yb), (bx - .035, yt), (xr(yt) + pr, yt)]]
    for d in ('L', 'R'):
        for q in wins:
            if hi: e = .018; K.patch(d, [(q[0][0] - e, q[0][1] - e), (q[1][0] + e, q[1][1] - e), (q[2][0] + e, q[2][1] + e), (q[3][0] - e, q[3][1] + e)], 'dark', .003, nu, nv)
            K.patch(d, q, 'glass', .0065, nu, nv)
        if hi: K.line(d, [(bx, yb - .015), (bx, yt + .015)], 'dark', .07, .0045)   # B 필러 검은 띠
    # 앞 · 뒤 유리
    wb_, wt_ = W / 2 - .2, W / 2 - .34; yb2 = belt + (.055 if kind != 'mini' else .05); ytw = roof - .1
    for d, lo in (('F', yb2), ('B', yb2 + (.03 if kind != 'sedan' else .02))):
        if hi: K.patch(d, [(-wb_ - .025, lo - .02), (wb_ + .025, lo - .02), (wt_ + .025, ytw + .018), (-wt_ - .025, ytw + .018)], 'dark', .003, 10, 5)
        K.patch(d, [(-wb_, lo), (wb_, lo), (wt_, ytw), (-wt_, ytw)], 'glass', .0065, 10 if hi else 2, nv)
    # 등화 — 모서리를 감싸도록 비스듬히 붙인다
    yh = ytop(hx - .15) - .115; hh = .075 if kind != 'suv' else .085; yr = ytop(-hx + .1) - .17
    for sg in (1, -1):
        px, pz = hx - .46, (W / 2 - .44) * sg; lo = lambda u: yh - hh * (1 - .45 * u); up_ = lambda u: yh + hh * (.6 + .4 * math.sin(math.pi * min(1, u * .8)))
        if hi: K.wrap(px, pz, 1, sg, -10, 73, lambda u: lo(u) - .012, lambda u: up_(u) + .012, 'dark', .003, 18, 4)
        K.wrap(px, pz, 1, sg, -8, 71, lo, up_, 'head', .008, 18 if hi else 5, 4 if hi else 1)
        if hi:   # 렌즈 속 반사갓 2개
            for a, rr in ((pz + .1 * sg, .046), (pz - .0 * sg, .036)):
                ce = K.hit('F', a, yh - .008, .0115); ring = [K.hit('F', a + rr * math.cos(u), yh - .008 + rr * math.sin(u), .0115) for u in np.linspace(0, math.tau, 14, endpoint=False)]
                if ce and all(ring): M.add(ring + [ce], [((i + 1) % 14, i, 14) for i in range(14)], 'chrome')
        # 후미등: 세단은 가로로, 해치백 · SUV 는 세로로
        sed = kind == 'sedan'; th = .08 if sed else .19; ty = yr - (0 if sed else .02); t0, t1 = (-8, 66) if sed else (16, 68); bx_, bz_ = -hx + .46, (W / 2 - .44) * sg
        l2 = lambda u: ty - th * (1 - .15 * u); u2 = lambda u: ty + th * (1 - .1 * u)
        if hi: K.wrap(bx_, bz_, -1, sg, t0 - 1.5, t1 + 1.5, lambda u: l2(u) - .01, lambda u: u2(u) + .01, 'dark', .003, 18, 8)
        K.wrap(bx_, bz_, -1, sg, t0, t1, l2, u2, 'tail', .013, 18 if hi else 5, 10 if hi else 3)
        if hi: K.wrap(bx_, bz_, -1, sg, t0 + 3, t0 + 24, lambda u: ty - th * .3, lambda u: ty + th * .12, 'head', .0175, 6, 2)   # 후진등
    # 앞얼굴: 그릴 · 아래 흡기구 · 안개등 자리
    gw = W / 2 - .56; K.patch('F', [(-gw, yh - .075), (gw, yh - .075), (gw + .05, yh + .03), (-gw - .05, yh + .03)], 'dark', .005, 8 if hi else 2, 2 if hi else 1)
    if hi:
        for k in range(3): y = yh - .05 + k * .032; K.line('F', [(-gw + .02, y), (gw - .02, y)], 'chrome', .009, .011, .12)
    ylow = sill + .14; K.patch('F', [(-.5, ylow - .035), (.5, ylow - .035), (.46, ylow + .06), (-.46, ylow + .06)], 'dark', .009, 12 if hi else 3, 3 if hi else 1)
    if S['bump'] == 'dark':   # 무도장 범퍼 아랫단 (경차 · SUV) · SUV 는 문 아래 몰딩까지
        for d in ('F', 'B'): K.patch(d, [(-W / 2 + .2, sill + .1), (W / 2 - .2, sill + .1), (W / 2 - .19, sill + .25), (-W / 2 + .19, sill + .25)], 'dark', .007, 16 if hi else 4, 4 if hi else 1)
    x0, x1 = -ax + r + .11, ax - r - .11
    for d in ('L', 'R'):
        if kind == 'suv': K.patch(d, [(x0, sill + .06), (x1, sill + .06), (x1, sill + .2), (x0, sill + .2)], 'dark', .006, 10 if hi else 1, 2 if hi else 1)
        else: K.line(d, [(x0 + .05, sill + .285), (x1 - .02, sill + .285)], 'dark', .045, .01, .15 if hi else 3)
    plate = dict(pf=[round(K.hit('F', 0, sill + .235, .014)[0], 3), round(sill + .235, 3)], pb=[round(K.hit('B', 0, yr - (.0 if kind == 'sedan' else .24), .014)[0], 3), round(yr - (.0 if kind == 'sedan' else .24), 3)])
    if hi:
        xd = xf(yb) - .1; ys = sill + .075
        for d in ('L', 'R'):
            K.line(d, [(xd + .02, yb - .03), (xd + .035, .72), (min(xd, x1 - .01), .5), (min(xd - .03, x1 - .03), ys)]); K.line(d, [(bx, yb - .03), (bx, ys)])   # 앞문 앞 · 뒤 틈
            re = -ax + r + .12; rb = xr(yb) + pr + (.1 if kind == 'sedan' else .0) if not qx else qx
            K.line(d, [(rb, yb - .03), (rb, .74), (max(rb, re - .02), .62), (re, .42), (re + .03, ys)]); K.line(d, [(re + .03, ys), (min(xd - .03, x1 - .03), ys)])
            K.line(d, [(ax + r + .12, sill + .33), (hx - .2, sill + .36)], w=.007); K.line(d, [(-ax - r - .12, sill + .36), (-hx + .18, sill + .36)], w=.007)   # 범퍼 이음
            sg = 1 if d == 'L' else -1
            for hxp in (bx + .16, (rb + .2)):   # 손잡이
                p = K.hit(d, hxp, belt - .13, .016); q = K.hit(d, hxp, belt - .13, .002)
                if p: rbox(M, (p[0], p[1], p[2]), (.17, .028, .024), 'paint', .01); K.patch(d, [(hxp - .05, belt - .16), (hxp + .05, belt - .16), (hxp + .05, belt - .1), (hxp - .05, belt - .1)], 'dark', .0025, 2, 1)
            p = K.hit(d, xf(yb) - .27, belt + .075, 0)   # 사이드미러
            rbox(M, (p[0] + .02, belt + .1, p[2] + sg * .115), (.11, .125, .19), 'paint', .035, 3, sg * .12); rbox(M, (p[0] - .038, belt + .1, p[2] + sg * .115), (.012, .1, .16), 'glass', .004, 1, sg * .12); rbox(M, (p[0] + .02, belt + .035, p[2] + sg * .03), (.07, .035, .09), 'dark', .01)
        fx = {'sedan': -ax + .02, 'mini': -1.3, 'suv': -1.6}[kind]   # 주유구 (오른쪽 뒤)
        K.line('R', [(fx - .08, belt - .2), (fx + .08, belt - .2), (fx + .08, belt - .06), (fx - .08, belt - .06), (fx - .08, belt - .2)], w=.006)
        for sg in (1, -1): K.topline([(x, sg * (W / 2 - .17 - .05 * ((x - c3) / (hx - c3)) ** 2)) for x in np.linspace(c3 + .05, hx - .3, 14)])   # 보닛 틈
        if kind == 'sedan':
            for sg in (1, -1): K.topline([(x, sg * (W / 2 - .2)) for x in np.linspace(c0 - .06, -hx + .17, 7)])
            K.line('B', [(-W / 2 + .5, yr - .1), (W / 2 - .5, yr - .1)], w=.008)
        else:   # 뒷문(해치) 틈 · 뒤 와이퍼 · 손잡이
            tb = sill + .3; K.line('B', [(-W / 2 + .2, belt - .0), (-W / 2 + .3, yr - .22), (-W / 2 + .3, tb), (W / 2 - .3, tb), (W / 2 - .3, yr - .22), (W / 2 - .2, belt - .0)])
            K.line('B', [(-.02, belt + .07), (.36, belt + .13)], w=.016, off=.016); K.patch('B', [(-.16, yr - .12), (.16, yr - .12), (.16, yr - .08), (-.16, yr - .08)], 'chrome' if kind == 'suv' else 'dark', .008, 4, 1)
        K.line('B', [(-W / 2 + .2, sill + .37), (W / 2 - .2, sill + .37)], w=.008); K.line('F', [(-gw - .02, yh - .09), (gw + .02, yh - .09)], w=.007)
        for a, b_ in (((-.55, belt + .07), (.02, belt + .1)), ((.05, belt + .07), (.6, belt + .1))): K.line('F', [a, b_], w=.016, off=.018)   # 와이퍼
        for sg in (1, -1):
            q = [(.56 * sg, ylow - .02), (.68 * sg, ylow - .015), (.68 * sg, ylow + .06), (.55 * sg, ylow + .065)]; K.patch('F', q, 'dark', .0095, 4, 3)
        e = -hx + .03   # 배기구
        rows = [[(e + dx, sill + .015 + rr * math.sin(a), -W / 2 + .42 + rr * math.cos(a)) for a in np.linspace(0, math.tau, 12, endpoint=False)] for dx, rr in ((.25, .026), (0, .026), (0, .021), (.1, .021))]; M.grid(rows, 'chrome', close=True)
        t = K.up(c1 + .12, 0, 0); rows = [[(t[0] - .16 * u + (.006 - .004 * u) * math.cos(a), t[1] - .004 + .2 * u, t[2] + (.006 - .004 * u) * math.sin(a)) for a in np.linspace(0, math.tau, 6, endpoint=False)] for u in (0, 1)]; M.grid(rows, 'dark', close=True)   # 안테나
        if kind == 'suv':   # 지붕 레일
            for sg in (1, -1):
                zz = sg * (W / 2 - .33); xs = np.linspace(c1 + .15, c2 - .1, 9); P = [K.up(x, zz, 0) for x in xs]; f = [0] + [1] * 7 + [0]
                M.grid([[(p[0], p[1] + .05 * k + .012 * math.sin(a), p[2] + .014 * math.cos(a)) for a in np.linspace(0, math.tau, 8, endpoint=False)] for p, k in zip(P, f)], 'dark', close=True)
    else:
        for sg in (1, -1): p = K.hit('L' if sg > 0 else 'R', xf(yb) - .27, belt + .075, 0); rbox(M, (p[0] + .02, belt + .1, p[2] + sg * .1), (.1, .12, .18), 'paint', 0)
    for x in (ax, -ax):
        for sg in (1, -1): wheel(M, S, x, sg, hi)
    d = M.obj('detail'); bpy.ops.object.select_all(action='DESELECT')
    for o in (b, c, d): o.select_set(True)
    bpy.context.view_layer.objects.active = b; bpy.ops.object.join(); b.name = f'{kind}_{"hi" if hi else "lo"}'
    b.data.set_sharp_from_angle(angle=math.radians(34))
    tri = b.modifiers.new('t', 'TRIANGULATE'); bpy.ops.object.modifier_apply(modifier='t')
    return b, plate

def pack(o):
    me = o.data; cn = me.corner_normals; out = {}; tot = 0
    for mi, name in enumerate(MATS):
        key, P, N, I = {}, [], [], []
        for p in me.polygons:
            if p.material_index != mi: continue
            for li in p.loop_indices:
                v = me.vertices[me.loops[li].vertex_index].co; n = cn[li].vector; pp = (round(v.x * 8000), round(v.z * 8000), round(-v.y * 8000)); nn = (round(n.x * 127), round(n.z * 127), round(-n.y * 127)); k = pp + nn
                if k not in key: key[k] = len(P); P.append(pp); N.append(nn)
                I.append(key[k])
        tot += len(I) // 3; b64 = lambda a, t: base64.b64encode(np.array(a, dtype=t).tobytes()).decode()
        out[name] = [b64(P, '<i2'), b64(N, 'i1'), b64(I, '<u2')]
    return out, tot

def preview(o, path):
    sc = bpy.context.scene; COL = dict(paint=(.45, .47, .5), glass=(.01, .012, .015), dark=(.018, .018, .02), chrome=(.6, .62, .64), head=(.75, .78, .8), tail=(.35, .01, .01))
    for m, c in COL.items():
        mt = bpy.data.materials[m]; mt.use_nodes = True; n = next(n for n in mt.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); n.inputs['Base Color'].default_value = (*c, 1); n.inputs['Roughness'].default_value = .12 if m in ('glass', 'head') else .8 if m == 'dark' else .32; n.inputs['Metallic'].default_value = .8 if m == 'chrome' else .3 if m == 'paint' else 0
    sc.world = sc.world or bpy.data.worlds.new('w'); sc.world.use_nodes = True; bg = next(n for n in sc.world.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.7, .75, .8, 1); bg.inputs[1].default_value = .7
    ld = bpy.data.lights.new('s', 'SUN'); ld.energy = 3; ld.angle = .2; l = bpy.data.objects.new('s', ld); l.rotation_euler = (.7, .3, .5); sc.collection.objects.link(l)
    try: sc.render.engine = 'CYCLES'
    except TypeError: pass
    sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.render.resolution_x = 760; sc.render.resolution_y = 460
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); cam.data.lens = 60; sc.collection.objects.link(cam); sc.camera = cam
    for i, p in enumerate(((6.4, 6, 2.4), (-6.8, 5.5, 2.6), (.2, 9.6, 1.1))):
        cam.location = p; cam.rotation_euler = (Vector((0, 0, .68)) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = f'{path}_{i}.png'; bpy.ops.render.render(write_still=True)

data = {}
for kind in SPEC:
    data[kind] = {}
    for hi in (True, False):
        o, plate = build(kind, hi); q, n = pack(o); data[kind]['hi' if hi else 'lo'] = q; data[kind].update(plate); print('CAR', kind, 'hi' if hi else 'lo', n, 'tris', plate)
        if PREV: preview(o, os.path.join(PREV, f'car_{kind}_{"hi" if hi else "lo"}'))
with open(os.path.join(REPO, 'carMesh.js'), 'w', encoding='utf-8', newline='\n') as f:
    f.write('// 자동 생성: tools/tex/car_kit.py (블렌더) — 직접 고치지 않는다. 차종 · 단계(hi 가까이 / lo 동네 배경)별 부품 [위치 int16 ÷ 8000 m, 법선 int8, 색인 uint16] base64\n')
    f.write('export const CAR_MESH = ' + json.dumps(data, separators=(',', ':')) + ';\n')
print('SIZE', os.path.getsize(os.path.join(REPO, 'carMesh.js')))
