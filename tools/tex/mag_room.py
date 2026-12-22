# 학생회관 교지편집부실 실내 세트 (Flow 도면 · 배치도 · 구상도 기준) → assets/models/sf/sf_magazine_room08.glb
#   방 좌표: x 0..4.4 (서→동), z 0..5.48 (북→남), y 위 · Blender (x, -z, y) → glTF (x, y, z) = 방 로컬 (원점 = 방 북서 모서리)
#   blender -b --factory-startup --python tools/tex/mag_room.py -- <텍스처 폴더> <출력.glb> [미리보기.png]
import bpy, bmesh, math
from mathutils import Vector
import sys, os
ARG = sys.argv[sys.argv.index('--') + 1:]; D = os.path.abspath(ARG[0]) + '/'
W, DZ = 4.4, 5.48
COL = bpy.data.collections.get('mag_room08') or bpy.data.collections.new('mag_room08')
if COL.name not in bpy.context.scene.collection.children: bpy.context.scene.collection.children.link(COL)
for o in list(COL.objects): bpy.data.objects.remove(o, do_unlink=True)
MAT = {}
def bsdf(m): return next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
def inp(n, ident): return next(s for s in n.inputs if s.identifier == ident)
def mat(name, rgb=(1, 1, 1), rough=.6, metal=0., alpha=1., img=None, nrm=None, emis=0.):
    if name in MAT: return MAT[name]
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links
    for n in list(N):
        if n.type not in ('BSDF_PRINCIPLED', 'OUTPUT_MATERIAL'): N.remove(n)
    b = bsdf(m); inp(b, 'Base Color').default_value = (*rgb, 1); inp(b, 'Roughness').default_value = rough; inp(b, 'Metallic').default_value = metal
    if img:
        t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(D + img, check_existing=True); L.new(t.outputs['Color'], inp(b, 'Base Color'))
        if emis: L.new(t.outputs['Color'], inp(b, 'Emission Color')); inp(b, 'Emission Strength').default_value = emis
    if nrm:
        t2 = N.new('ShaderNodeTexImage'); t2.image = bpy.data.images.load(D + nrm, check_existing=True); t2.image.colorspace_settings.name = 'Non-Color'
        nm = N.new('ShaderNodeNormalMap'); L.new(t2.outputs['Color'], nm.inputs['Color']); L.new(nm.outputs['Normal'], inp(b, 'Normal'))
    if alpha < 1:
        inp(b, 'Alpha').default_value = alpha
        try: m.surface_render_method = 'BLENDED'
        except Exception: pass
    MAT[name] = m; return m
P = lambda x, y, z: Vector((x, -z, y))   # 방 좌표 → Blender

class Mesh:
    """재질별 면을 한 메시에 모은다 (모델 하나 = 메시 하나 · 재질 슬롯 여러 개)"""
    def __init__(s, name): s.name = name; s.bm = bmesh.new(); s.uv = s.bm.loops.layers.uv.new(); s.mats = []
    def mi(s, m):
        if m not in s.mats: s.mats.append(m)
        return s.mats.index(m)
    def face(s, pts, uvs, m, want=None):
        f = s.bm.faces.new([s.bm.verts.new(p) for p in pts]); f.material_index = s.mi(m)
        for l, u in zip(f.loops, uvs): l[s.uv].uv = u
        f.normal_update()
        if want is not None and f.normal.dot(Vector(want)) < 0: f.normal_flip()
        return f
    def box(s, x0, x1, y0, y1, z0, z1, m, uvs=1.0, skip=(), fm=None):
        """방 좌표 상자 · uvs = 월드 배율(텍스처 1장 = 1/uvs m) · fm = {면: (재질, uv 4개)} 덮어쓰기"""
        c = {(i, j, k): P((x0, x1)[i], (y0, y1)[j], (z0, z1)[k]) for i in (0, 1) for j in (0, 1) for k in (0, 1)}
        F = {   # 면 이름(방 좌표 법선) : 모서리 (바깥에서 보아 반시계)
            '+x': [(1, 0, 0), (1, 0, 1), (1, 1, 1), (1, 1, 0)], '-x': [(0, 0, 1), (0, 0, 0), (0, 1, 0), (0, 1, 1)],
            '+z': [(1, 0, 1), (0, 0, 1), (0, 1, 1), (1, 1, 1)], '-z': [(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)],
            '+y': [(0, 1, 0), (1, 1, 0), (1, 1, 1), (0, 1, 1)], '-y': [(0, 0, 1), (1, 0, 1), (1, 0, 0), (0, 0, 0)]}
        for k, q in F.items():
            if k in skip: continue
            pts = [c[v] for v in q]; wv = {'+x': (1, 0, 0), '-x': (-1, 0, 0), '+z': (0, -1, 0), '-z': (0, 1, 0), '+y': (0, 0, 1), '-y': (0, 0, -1)}[k]
            if fm and k in fm: mm, uv = fm[k]; s.face(pts, uv, mm, wv); continue
            ax = {'+x': (1, 2), '-x': (1, 2), '+z': (0, 2), '-z': (0, 2), '+y': (0, 1), '-y': (0, 1)}[k]
            s.face(pts, [(p[ax[0]] * uvs, p[ax[1]] * uvs) for p in pts], m, wv)
    def quad(s, c, n, w, h, m, uv=((0, 0), (1, 0), (1, 1), (0, 1))):
        """방 좌표 가운데 c · 법선 n ('+x','-x','+z','-z','+y') · 폭 w · 높이 h"""
        C = P(*c); nv = {'+x': Vector((1, 0, 0)), '-x': Vector((-1, 0, 0)), '+z': Vector((0, -1, 0)), '-z': Vector((0, 1, 0)), '+y': Vector((0, 0, 1))}[n]
        up = Vector((0, 1, 0)) if n == '+y' else Vector((0, 0, 1)); r = (-nv).cross(up) if n != '+y' else Vector((1, 0, 0))
        pts = [C - r * w / 2 - up * h / 2, C + r * w / 2 - up * h / 2, C + r * w / 2 + up * h / 2, C - r * w / 2 + up * h / 2]
        s.face(pts, list(uv), m, nv)
    def cyl(s, cx, cz, y0, y1, r, m, seg=12, top=True):
        for i in range(seg):
            a0, a1 = 2 * math.pi * i / seg, 2 * math.pi * (i + 1) / seg
            p = lambda a, y: P(cx + math.cos(a) * r, y, cz + math.sin(a) * r)
            am = (a0 + a1) / 2
            s.face([p(a1, y0), p(a0, y0), p(a0, y1), p(a1, y1)], [(i / seg, 0), ((i + 1) / seg, 0), ((i + 1) / seg, 1), (i / seg, 1)], m, (math.cos(am), -math.sin(am), 0))
        if top: s.face([P(cx + math.cos(2 * math.pi * i / seg) * r, y1, cz + math.sin(2 * math.pi * i / seg) * r) for i in range(seg)][::-1], [(.5, .5)] * seg, m, (0, 0, 1))
    def done(s):
        me = bpy.data.meshes.new(s.name); s.bm.normal_update(); s.bm.to_mesh(me); s.bm.free()
        for m in s.mats: me.materials.append(m)
        o = bpy.data.objects.new(s.name, me); COL.objects.link(o); return o


def hexa(s, b, t, m, uvs=1.0, skip=()):
    """아랫면 4점 b · 윗면 4점 t (방 좌표, 같은 순서) 로 만든 기둥 — 경사 · 뿔대 · 돌린 상자"""
    pb = [P(*q) for q in b]; pt = [P(*q) for q in t]; c = sum(pb + pt, Vector()) / 8
    F = {'bot': pb, 'top': pt}
    for i in range(4): F['s%d' % i] = [pb[i], pb[(i + 1) % 4], pt[(i + 1) % 4], pt[i]]
    for k, q in F.items():
        if k in skip: continue
        n = (q[1] - q[0]).cross(q[2] - q[0]); ctr = sum(q, Vector()) / 4
        if n.dot(ctr - c) < 0: q = q[::-1]; n = -n
        ax = max(range(3), key=lambda a: abs(n[a])); uv = [(p.y * uvs, p.z * uvs) if ax == 0 else (p.x * uvs, p.z * uvs) if ax == 1 else (p.x * uvs, p.y * uvs) for p in q]
        s.face(q, uv, m)
Mesh.hexa = hexa
def rbox(s, cx, cz, y0, y1, w, d, a, m, uvs=1.0, top=None, topm=None, skip=('bot',)):
    """수직축으로 a(도) 돌린 상자 · top = 윗면 uv4 (북쪽이 위)"""
    r = math.radians(a); C, S_ = math.cos(r), math.sin(r); q = [(cx + u * C - v * S_, cz + u * S_ + v * C) for u, v in ((-w / 2, d / 2), (w / 2, d / 2), (w / 2, -d / 2), (-w / 2, -d / 2))]
    s.hexa([(x, y0, z) for x, z in q], [(x, y1, z) for x, z in q], m, uvs, tuple(skip) + (('top',) if top else ()))
    if top: s.face([P(x, y1, z) for x, z in q], list(top), topm, (0, 0, 1))
Mesh.rbox = rbox
def AT(x, y, w, h, i=3): x, y, w, h = x + i, y + i, w - 2 * i, h - 2 * i; return ((x / 2048, 1 - (y + h) / 2048), ((x + w) / 2048, 1 - (y + h) / 2048), ((x + w) / 2048, 1 - y / 2048), (x / 2048, 1 - y / 2048))
rot = lambda uv, k: tuple(uv[(i + k) % 4] for i in range(4))
COV = lambda i: AT((i % 4) * 256, (i // 4) * 256, 256, 256); PRF = lambda i: AT(1024 + (i % 2) * 512, (i // 2) * 512, 512, 512, 16)
at = mat('mg_atlas', img='mag_atlas.jpg', rough=.72); wood = mat('mg_wood', img='mag_wood.jpg', rough=.55)
steel = mat('mg_steel', (.42, .45, .43), .45, .3); dark = mat('mg_dark', (.05, .05, .055), .6); leg = mat('mg_leg', (.33, .35, .36), .4, .6)
beige = mat('mg_beige', (.66, .62, .52), .5); beige2 = mat('mg_beige2', (.52, .48, .40), .55); white = mat('mg_white', (.80, .80, .77), .4); alu = mat('mg_alu', (.68, .70, .71), .35, .7)
box_ = mat('mg_card', (.50, .37, .23), .88); string = mat('mg_string', (.55, .44, .28), .9); red = mat('mg_red', (.55, .09, .08), .45); blue = mat('mg_blue', (.10, .18, .42), .45)
EDGE = AT(1664, 1230, 256, 200); WL = .066   # 벽 안쪽 마감(LIN .06) 바로 앞
def paper(s, cx, cz, y, h, a, w=.21, d=.29, top=None): s.rbox(cx, cz, y, y + h, w, d, a, white, 1, top or PRF(0), at)
def bundle(s, cx, cz, y, h, a, w, d, top):   # 끈으로 묶은 종이 · 교지 묶음: 옆면 = 종이 결
    r = math.radians(a); C, S_ = math.cos(r), math.sin(r); f = lambda u, v, yy: P(cx + u * C - v * S_, yy, cz + u * S_ + v * C); W2, D2 = w / 2, d / 2
    for (u0, v0), (u1, v1), n in (((-W2, D2), (W2, D2), (0, 1)), ((W2, D2), (W2, -D2), (1, 0)), ((W2, -D2), (-W2, -D2), (0, -1)), ((-W2, -D2), (-W2, D2), (-1, 0))):
        s.face([f(u0, v0, y), f(u1, v1, y), f(u1, v1, y + h), f(u0, v0, y + h)], list(EDGE), at, (n[0] * C - n[1] * S_, -(n[0] * S_ + n[1] * C), 0))
    s.face([f(-W2, D2, y + h), f(W2, D2, y + h), f(W2, -D2, y + h), f(-W2, -D2, y + h)], list(top), at, (0, 0, 1))
    s.rbox(cx, cz, y, y + h + .004, .012, d + .008, a, string); s.rbox(cx, cz, y, y + h + .004, w + .008, .012, a, string)

# ── 1) 편집 책상 2 (서쪽 창가 · 마주 봄) x .16 ~ 1.5 · z 1.72 ~ 3.06 ──
m = Mesh('mg_desks'); X0, X1, TY = .16, 1.5, .74
for z0, z1, s_ in ((1.72, 2.385, -1), (2.395, 3.06, 1)):
    m.box(X0, X1, TY - .03, TY, z0, z1, wood, 1.4)
    for x in (X0 + .03, X1 - .03):
        zc = (z0 + z1) / 2; m.box(x - .02, x + .02, .05, TY - .03, zc - .03, zc + .03, leg, skip=('+y', '-y')); m.box(x - .02, x + .02, .0, .05, z0 + .04, z1 - .04, leg); m.box(x - .017, x + .017, TY - .06, TY - .031, z0 + .05, z1 - .05, leg)
    m.box(X0 + .05, X1 - .05, .36, TY - .04, 2.36 if s_ < 0 else 2.41, 2.37 if s_ < 0 else 2.42, steel, 2)   # 앞가림판
    px0, px1 = (X1 - .46, X1 - .07) if s_ < 0 else (X0 + .07, X0 + .46); pf = z0 + .05 if s_ < 0 else z1 - .05   # 서랍
    a, b = sorted((pf, 2.33 if s_ < 0 else 2.45)); m.box(px0, px1, .1, TY - .05, a, b, steel, 2)
    for k in range(3):
        y = .12 + k * .19; fz = pf + s_ * .006; c, e = sorted((pf, fz)); m.box(px0 + .012, px1 - .012, y, y + .175, c, e, beige2); c, e = sorted((fz, fz + s_ * .015)); m.box((px0 + px1) / 2 - .05, (px0 + px1) / 2 + .05, y + .12, y + .135, c, e, alu)
m.done()
# ── 2) CRT · 자판 · 마우스 · 본체 · 책상 위 원고 ──
m = Mesh('mg_pc')
for s_, cx, zf in ((-1, .78, 2.02), (1, .86, 2.76)):   # zf = 화면 앞면 z, 화면은 의자 쪽(s_)
    zb = zf - s_ * .34; y0 = TY + .06; hw, hh = .19, .35
    m.rbox(cx, zf - s_ * .13, TY, TY + .025, .24, .22, 0, beige2); m.rbox(cx, zf - s_ * .13, TY + .025, y0, .12, .12, 0, beige2)
    a, b = sorted((zf, zf - s_ * .06)); m.box(cx - hw, cx + hw, y0, y0 + hh, a, b, beige)   # 테
    q = lambda z, w, l, h: [(cx - w, l, z), (cx + w, l, z), (cx + w, h, z), (cx - w, h, z)]
    m.hexa(q(zf - s_ * .06, hw - .012, y0 + .012, y0 + hh - .012), q(zb, .11, y0 + .05, y0 + hh - .09), beige)
    m.quad((cx, y0 + .19, zf + s_ * .001), '+z' if s_ > 0 else '-z', .335, .27, dark); m.quad((cx, y0 + .19, zf + s_ * .002), '+z' if s_ > 0 else '-z', .30, .235, at, AT(1664, 1024, 256, 192))
    c, e = sorted((zf, zf + s_ * .006)); m.box(cx + .12, cx + .14, y0 + .018, y0 + .032, c, e, beige2)
    kz = zf + s_ * .15; m.rbox(cx - .02, kz, TY, TY + .022, .42, .14, 0, beige); m.rbox(cx - .06, kz, TY + .022, TY + .03, .29, .10, 0, beige2); m.rbox(cx + .15, kz, TY + .022, TY + .03, .07, .10, 0, beige2)
    m.rbox(cx + .27, kz + .01, TY, TY + .03, .055, .10, -8 * s_, beige)
    tz = 2.06 if s_ < 0 else 2.72; tx = .34 if s_ < 0 else 1.32; m.box(tx - .09, tx + .09, .02, .40, tz - .2, tz + .2, beige, 2); fz = tz + s_ * .2; c, e = sorted((fz, fz + s_ * .004))   # 본체 (책상 아래)
    m.box(tx - .075, tx + .075, .31, .35, c, e, beige2); m.box(tx - .075, tx + .075, .255, .295, c, e, beige2); m.box(tx - .02, tx + .02, .19, .21, c, e, dark)
paper(m, 1.28, 1.95, TY, .012, 8, top=PRF(1)); paper(m, 1.33, 2.2, TY, .03, -14, top=PRF(2)); paper(m, .30, 1.98, TY, .02, -6, top=PRF(3)); paper(m, 1.30, 2.85, TY, .016, 12, top=PRF(0)); paper(m, .34, 2.86, TY, .008, 5, top=PRF(2))
for i, (x, z, a, c) in enumerate(((.32, 2.24, 4, 14), (.33, 2.235, -7, 9), (.315, 2.24, 11, 4), (1.31, 2.56, -5, 12), (1.30, 2.55, 9, 1))): m.rbox(x, z, TY + (i if i < 3 else i - 3) * .013, TY + (i + 1 if i < 3 else i - 2) * .013, .20, .20, a, white, 1, COV(c), at)
m.cyl(1.08, 2.2, TY, TY + .1, .035, blue, 10, top=False); m.cyl(1.08, 2.2, TY, TY + .01, .034, dark, 10)
for i, (dx, dz, mm) in enumerate(((.012, .01, red), (-.014, .006, dark), (.002, -.015, blue), (-.006, -.004, beige))): m.box(1.08 + dx - .003, 1.08 + dx + .003, TY + .01, TY + .15 + .008 * i, 2.2 + dz - .003, 2.2 + dz + .003, mm)
m.rbox(1.24, 1.86, TY + .012, TY + .018, .008, .14, 38, red); m.rbox(1.06, 2.8, TY, TY + .09, .075, .075, 0, white)   # 빨간 색연필 · 컵
m.done()
# ── 3) 학생 의자 2 (강관 + 합판) — 하나는 비스듬히 밀려 있다 ──
m = Mesh('mg_chairs')
for cx, cz, a in ((.84, 1.36, 14), (.88, 3.46, 176)):   # a=0: 등받이 북쪽 (남쪽을 보고 앉음)
    r = math.radians(a); C, S_ = math.cos(r), math.sin(r); f = lambda u, v: (cx + u * C - v * S_, cz + u * S_ + v * C)
    x, z = f(0, 0); m.rbox(x, z, .43, .448, .38, .38, a, wood, 2.0, skip=())
    x, z = f(0, -.19); m.rbox(x, z, .63, .80, .36, .014, a, wood, 2.0, skip=())
    for u in (-.17, .17):
        x, z = f(u, -.175); m.rbox(x, z, 0, .80, .022, .022, a, leg); x, z = f(u, .165); m.rbox(x, z, 0, .43, .022, .022, a, leg); x, z = f(u, 0); m.rbox(x, z, .405, .43, .02, .35, a, leg); m.rbox(x, z, .12, .14, .016, .33, a, leg)
m.done()
# ── 4) 동쪽 벽: 프린터 수납장 (z .55 ~ 1.5) · 철제 서류함 2 (z 1.58 ~ 2.5) · 책장 2 (z 2.62 ~ 4.54) ──
E = W - WL
m = Mesh('mg_printer'); x0, z0, z1 = 3.86, .55, 1.5
m.box(x0, E, 0, .06, z0 + .02, z1 - .02, dark); m.box(x0, E, .06, .70, z0, z1, wood, 1.2); m.box(x0 - .02, E, .70, .73, z0 - .02, z1 + .02, wood, 1.2)
for k in (0, 1): a = z0 + .015 + k * .465; m.box(x0 - .012, x0, .08, .685, a, a + .455, wood, 1.6); b = z0 + .435 + k * .08; m.box(x0 - .03, x0 - .012, .42, .52, b - .006, b + .006, alu)
py = .73; m.box(3.92, 4.30, py, py + .10, .62, 1.04, beige2); m.box(3.92, 4.30, py + .10, py + .25, .62, 1.04, beige)
m.hexa([(3.92, py + .25, 1.04), (4.30, py + .25, 1.04), (4.30, py + .25, .62), (3.92, py + .25, .62)], [(4.02, py + .30, 1.03), (4.29, py + .30, 1.03), (4.29, py + .30, .63), (4.02, py + .30, .63)], beige)
m.box(3.916, 3.92, py + .11, py + .125, .68, .98, dark); m.box(3.90, 3.92, py + .015, py + .085, .66, 1.0, beige); m.box(3.915, 3.92, py + .19, py + .225, .66, .74, dark); paper(m, 4.08, .83, py + .298, .003, 90, top=PRF(1))
for i, c in enumerate((3, 7, 10, 13)): m.rbox(4.12 - .004 * i, 1.3 + .006 * i, py + i * .014, py + (i + 1) * .014, .2, .2, (i * 37) % 17 - 8, white, 1, rot(COV(c), 1), at)
m.done()
m = Mesh('mg_filing')
for k in range(2):
    a, b = 1.58 + k * .465, 1.58 + k * .465 + .455; m.box(3.74, E, .0, .05, a + .01, b - .01, dark); m.box(3.74, E, .05, 1.32, a, b, steel, 2)
    for i in range(4):
        y = .065 + i * .313; out = .16 if (k, i) == (1, 2) else 0   # 서랍 하나는 덜 닫혔다
        m.box(3.728 - out, 3.74, y, y + .30, a + .012, b - .012, steel, 2); fx = 3.728 - out; c = (a + b) / 2
        m.box(fx - .022, fx, y + .13, y + .145, c - .06, c + .06, alu); m.quad((fx - .002, y + .22, c), '-x', .13, .062, at, AT(1664, 1440, 256, 128))
        if out: m.quad((fx + .09, y + .27, c), '+y', .12, b - a - .06, at, rot(EDGE, 1))
for i, (z, h, c) in enumerate(((1.8, .16, 6), (2.27, .10, 11))): bundle(m, 4.06, z, 1.32, h, 90 + (6 if i else -4), .27, .27, COV(c))
m.done()
m = Mesh('mg_shelves'); x0 = 4.0
for k in range(2):
    a, b = 2.62 + k * .965, 2.62 + k * .965 + .955
    for z in (a, b - .022): m.box(x0, E, 0, 1.878, z, z + .022, wood, 1.2, skip=('+y', '-y'))
    m.box(E - .012, E, 0, 1.878, a + .022, b - .022, wood, 1.2); m.box(x0, E, 1.878, 1.9, a, b, wood, 1.2); m.box(x0 + .02, E, 0, .07, a + .022, b - .022, wood, 1.2)
    for i in range(5):
        y = .07 + i * .362; m.box(x0 + .005, E - .012, y, y + .02, a + .022, b - .022, wood, 1.2)
        if (k, i) == (1, 1):   # 상자 칸
            m.rbox(4.18, a + .26, y + .02, y + .27, .28, .34, 3, box_); m.rbox(4.18, a + .68, y + .02, y + .24, .28, .36, -4, box_); m.quad((4.038, y + .15, a + .26), '-x', .15, .075, at, AT(1664, 1440, 256, 128)); continue
        r = (i + k * 2) % 4; u0 = 0 if (i + k) % 2 else 200; q = AT(u0, 1024 + r * 160, 824, 160, 2)
        m.quad((x0 + .07, y + .02 + .138, (a + b) / 2), '-x', b - a - .05, .276, at, q); m.box(x0 + .072, E - .014, y + .02, y + .24, a + .06, b - .06, dark, skip=('-x', '-y'))
for i, (z, h, c, g) in enumerate(((2.95, .14, 2, 5), (3.32, .09, 8, -6), (4.0, .17, 15, 3))): bundle(m, 4.17, z, 1.9, h, 90 + g, .26, .26, COV(c))
m.done()
# ── 5) 남쪽 창 아래 라이트 테이블 x 1.96 ~ 3.56 · z 4.74 ~ 5.38 (앞 .80 → 뒤 1.0 경사) · 꺼져 있음 ──
m = Mesh('mg_light'); x0, x1, z0, z1 = 1.96, 3.56, 4.74, 5.38; Y = lambda z: .82 + (z - z0) / (z1 - z0) * .18
for x in (x0 + .03, x1 - .03):
    for z in (z0 + .04, z1 - .04): m.box(x - .018, x + .018, 0, Y(z) - .11, z - .018, z + .018, leg)
    m.box(x - .012, x + .012, .16, .185, z0 + .04, z1 - .04, leg)
m.box(x0 + .03, x1 - .03, .16, .185, z1 - .05, z1 - .03, leg)
B4 = lambda xa, xb, za, zb, o: [(xa, Y(zb) + o, zb), (xb, Y(zb) + o, zb), (xb, Y(za) + o, za), (xa, Y(za) + o, za)]
m.hexa(B4(x0, x1, z0, z1, -.11), B4(x0, x1, z0, z1, 0), steel, 2); m.hexa(B4(x0 + .05, x1 - .05, z0 + .05, z1 - .05, 0), B4(x0 + .05, x1 - .05, z0 + .05, z1 - .05, .004), white, 1, ('bot',))
m.hexa(B4(x0, x1, z0, z0 + .02, 0), B4(x0, x1, z0, z0 + .02, .018), alu)
def tilt(cx, cz, w, d, a, uv, o):   # 경사면 위 종이 (남쪽이 위 = 앞에 선 사람이 바로 읽음)
    r = math.radians(a); C, S_ = math.cos(r), math.sin(r); q = [(cx + u * C - v * S_, cz + u * S_ + v * C) for u, v in ((w / 2, -d / 2), (-w / 2, -d / 2), (-w / 2, d / 2), (w / 2, d / 2))]
    m.face([P(x, Y(z) + o, z) for x, z in q], list(uv), at, (0, 0, 1))
for i, (x, z, a) in enumerate(((2.28, 5.06, 3), (2.72, 5.04, -4), (3.12, 5.08, 2), (3.38, 4.95, -11))): tilt(x, z, .36 if i < 3 else .2, .36 if i < 3 else .2, a, PRF((i * 3 + 1) % 4) if i < 3 else COV(15), .006 + i * .0008)
m.done()
# ── 6) 남서쪽 구석: 끈으로 묶은 종이 · 지난 교지 묶음 ──
m = Mesh('mg_bundles')
for i, (x, z, y, h, a, w, d, c) in enumerate(((.32, 5.12, 0, .24, 3, .38, .30, 5), (.32, 5.11, .245, .20, -6, .36, .29, 0), (.78, 5.10, 0, .28, -5, .38, .30, 12), (.33, 4.68, 0, .18, 8, .36, .29, 9), (.79, 5.09, .285, .13, 9, .34, .28, 3), (.31, 5.12, .45, .12, 4, .34, .28, 14))): bundle(m, x, z, y, h, a, w, d, COV(c))
m.done()
# ── 7) 북쪽 벽: 코르크 게시판 (문 서쪽) · 일정표 화이트보드 (문 동쪽) ──
m = Mesh('mg_boards')
def board(xc, yc, w, h, uv, fr):
    m.quad((xc, yc, WL + .014), '+z', w, h, at, uv); f = .025
    for a, b, c, e in ((xc - w / 2 - f, xc + w / 2 + f, yc + h / 2, yc + h / 2 + f), (xc - w / 2 - f, xc + w / 2 + f, yc - h / 2 - f, yc - h / 2), (xc - w / 2 - f, xc - w / 2, yc - h / 2, yc + h / 2), (xc + w / 2, xc + w / 2 + f, yc - h / 2, yc + h / 2)): m.box(a, b, c, e, WL - .004, WL + .022, fr, 2, skip=('-z',))
board(.84, 1.52, 1.2, .78, AT(1024, 1024, 640, 416), wood); board(3.48, 1.52, 1.2, .78, AT(1024, 1440, 640, 416), alu)
m.box(3.05, 3.9, 1.075, 1.09, WL, WL + .07, alu)
for i, (x, mm) in enumerate(((3.2, blue), (3.34, red), (3.5, dark))): m.box(x, x + .11, 1.09, 1.105, WL + .03, WL + .045, mm)
m.box(3.66, 3.78, 1.09, 1.125, WL + .02, WL + .06, dark); m.done()
# ── 8) 휴지통 (구겨진 원고) ──
m = Mesh('mg_bin'); m.cyl(1.72, 3.3, 0, .28, .12, beige2, 12, top=False); m.cyl(1.72, 3.3, .2, .21, .118, dark, 12)
for i in range(5): a = i * 1.3; m.rbox(1.72 + math.cos(a) * .055, 3.3 + math.sin(a) * .055, .2, .27 + .012 * (i % 3), .07, .06, i * 31, white)
m.rbox(1.93, 3.48, 0, .05, .06, .055, 25, white); m.done()

import sys, os
bpy.ops.object.select_all(action='DESELECT'); obs = list(COL.objects)
print('objects', len(obs), 'faces', sum(len(o.data.polygons) for o in obs), 'tris', sum(len(p.vertices) - 2 for o in obs for p in o.data.polygons), 'mats', len(MAT))
for o in obs: o.select_set(True)
bpy.context.view_layer.objects.active = obs[0]
bpy.ops.export_scene.gltf(filepath=ARG[1], export_format='GLB', use_selection=True, export_image_format='JPEG', export_jpeg_quality=82, export_yup=True, export_apply=True)
import os; print('GLB', os.path.getsize(ARG[1]))
if len(ARG) > 2:   # 미리보기: 벽 · 바닥 + 카메라 2
    sc = bpy.context.scene
    for o in [o for o in bpy.data.objects if o.name not in {x.name for x in obs}]: bpy.data.objects.remove(o, do_unlink=True)
    wl = bpy.data.materials.new('pv_wall'); wl.use_nodes = True; inp(bsdf(wl), 'Base Color').default_value = (.6, .58, .5, 1)
    def pl(pts): me = bpy.data.meshes.new('pv'); me.from_pydata([P(*q) for q in pts], [], [(0, 1, 2, 3)]); me.materials.append(wl); o = bpy.data.objects.new('pv', me); sc.collection.objects.link(o)
    pl([(0, 0, 0), (W, 0, 0), (W, 0, DZ), (0, 0, DZ)]); pl([(0, 0, WL - .006), (W, 0, WL - .006), (W, 2.9, WL - .006), (0, 2.9, WL - .006)]); pl([(W - .06, 0, 0), (W - .06, 0, DZ), (W - .06, 2.9, DZ), (W - .06, 2.9, 0)]); pl([(.06, 0, 0), (.06, 0, DZ), (.06, 2.9, DZ), (.06, 2.9, 0)]); pl([(0, 0, DZ - .06), (W, 0, DZ - .06), (W, 2.9, DZ - .06), (0, 2.9, DZ - .06)])
    for z in (1.4, 4.0): l = bpy.data.lights.new('L', 'AREA'); l.energy = 60; l.size = 1.2; o = bpy.data.objects.new('L', l); o.location = P(2.2, 2.85, z); sc.collection.objects.link(o)
    cam = bpy.data.cameras.new('C'); cam.lens = 17; co = bpy.data.objects.new('C', cam); sc.collection.objects.link(co); sc.camera = co; sc.render.engine = 'CYCLES'; sc.cycles.samples = 40; sc.cycles.use_denoising = True; sc.render.resolution_x, sc.render.resolution_y = 960, 600; sc.view_settings.view_transform = 'Standard'
    for i, (e, t) in enumerate((((2.2, 1.65, .25), (2.1, .85, 4.0)), ((2.6, 1.6, 5.2), (2.3, 1.0, .6)), ((2.9, 1.5, 2.9), (.7, .8, 2.4)), ((2.0, 1.6, 2.6), (4.3, .95, 2.4)))):
        co.location = P(*e); co.rotation_euler = (P(*t) - P(*e)).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = ARG[2] + '_%d.png' % i; bpy.ops.render.render(write_still=True)
