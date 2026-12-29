# 복도 · 교실문(v571): 본관 나무 미서기문 · 문틀 · 복도창, 별관 필름 문 · 흰 PVC 틀, 방송실 방음문, 화장실 문, 방화문 → assets/models/fac/SM_FAC_*.glb
#   blender -b --factory-startup --python tools/tex/v571_corr.py -- <출력 폴더> - [이름,이름]
#   좌표 · 크기: keep/v571/SPEC.md 3-1. 미서기 문짝 · 틀 · 창 = 원점이 폭 · 두께 가운데의 바닥, 여닫이(TLTD · FDLF) = 원점이 경첩 모서리의 바닥이고 +x 로 뻗는다. 복도 쪽은 -z.
#   유리는 넣지 않는다 (구멍만 뚫는다 — 유리는 rebuild/doors08.js 가 그린다). 글씨 · 상표 없음.
#   대칭인 부분은 한 번만 굽고 되풀이한다(grp): 같은 그림 크기로 두 배쯤 또렷하다. 되풀이는 거울 또는 180도 돌리기라 앞뒤가 똑같아 보이지 않는다.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kitlib import *
from kitlib import P, PARTS, MATS, inp, ARG, OUT, ONLY
from mathutils import Matrix
HERE = os.path.dirname(os.path.abspath(__file__)); TX = os.path.join(HERE, '..', '..', 'assets', 'tex', ''); C, S = math.cos, math.sin

# ───────── 재질 ─────────
class NB:   # 노드 셈 도우미
    def __init__(s, m): s.N, s.L = m.node_tree.nodes, m.node_tree.links
    def put(s, v, sk): s.L.new(v, sk) if hasattr(v, 'links') else setattr(sk, 'default_value', v)
    def m(s, op, a, b=0., c=None, clamp=False):
        n = s.N.new('ShaderNodeMath'); n.operation = op; n.use_clamp = clamp
        for i, v in enumerate((a, b, c)): v is not None and s.put(v, n.inputs[i])
        return n.outputs[0]
    def add(s, a, b): return s.m('ADD', a, b)
    def mul(s, a, b): return s.m('MULTIPLY', a, b)
    def sub(s, a, b): return s.m('SUBTRACT', a, b)
    def inv(s, a): return s.m('SUBTRACT', 1., a, clamp=True)
    def ramp(s, v, a, b): return s.m('DIVIDE', s.sub(v, a), b - a, clamp=True)   # a → 0, b → 1
    def mix(s, a, b, t): return s.add(s.mul(a, s.inv(t)), s.mul(b, t))
    def noise(s, vec, scale, detail=5, st=(1, 1, 1), rough=.55, off=0.):
        mp = s.N.new('ShaderNodeMapping'); s.L.new(vec, mp.inputs[0]); inp(mp, 'Scale').default_value = st; inp(mp, 'Location').default_value = (off, off * .7, off * 1.3)
        n = s.N.new('ShaderNodeTexNoise'); inp(n, 'Scale').default_value = scale; inp(n, 'Detail').default_value = detail; inp(n, 'Roughness').default_value = rough; s.L.new(mp.outputs[0], n.inputs[0]); return next(q for q in n.outputs if q.type == 'VALUE')
def aged(name, rgb, pic=None, size=.8, amt=1., hue=(1, 1, 1), rough=.45, metal=0., blotch=.12, tone=.10, wear=.5, wearcol=(.57, .31, .105), wr=.0045, ao=.5, aoc=(1, 1.1, 1.25), bump=.0, marks=(), lines=(), scuff=0., scuffy=.30, dust=0., rub=0., runs=0., spots=0., chip=0., chipcol=(.16, .10, .07), fleck=0., turn=0.):
    """rgb 바탕(선형) × 사진 명암^hue × 부재마다 다른 색조 × 얼룩. pic 은 부재의 결 좌표(gr UV, 미터)로 붙인다 → 결이 늘 부재 길이를 따라간다
    marks: 손때 [(x, y, 가로 반지름, 세로 반지름, 세기)] (게임 x · y) · lines: 이음 [(축 'x'|'y', 자리, 반폭, 세기, 최소 y, 최대 y)] · scuff: 바닥 쪽 신발 자국 · rub: 닳은 광 차이 · runs: 흘러내린 칠 · spots: 찍힌 자국 · chip: 칠 벗겨짐"""
    m = bpy.data.materials.new(name); m.diffuse_color = (*rgb, 1); m.use_nodes = True; m.node_tree.nodes.clear(); q = NB(m); N, L = q.N, q.L
    out = N.new('ShaderNodeOutputMaterial'); em = N.new('ShaderNodeEmission'); L.new(em.outputs[0], out.inputs[0]); tc = N.new('ShaderNodeTexCoord').outputs['Object']; sx = N.new('ShaderNodeSeparateXYZ'); L.new(tc, sx.inputs[0]); X, Y = sx.outputs[0], sx.outputs[2]
    gu = N.new('ShaderNodeUVMap'); gu.uv_map = 'gr'; G = gu.outputs[0]; pu = N.new('ShaderNodeUVMap'); pu.uv_map = 'pt'; ps = N.new('ShaderNodeSeparateXYZ'); L.new(pu.outputs[0], ps.inputs[0]); T, V = ps.outputs[0], ps.outputs[1]
    f1 = q.noise(tc, 2.3, 4); f2 = q.noise(tc, 11., 6, off=3.); fine = q.noise(tc, 70., 4, off=7.)
    k = q.mul(q.add(1, q.mul(q.sub(f1, .5), blotch * 3)), q.add(1, q.mul(q.sub(T, .5), tone * 2))); H = fine
    if pic:
        mp = N.new('ShaderNodeMapping'); L.new(G, mp.inputs[0]); inp(mp, 'Scale').default_value = (1 / size,) * 3; inp(mp, 'Rotation').default_value = (0, 0, turn); ti = N.new('ShaderNodeTexImage'); ti.image = bpy.data.images.load(os.path.join(HERE, 'src', pic[4:]) if pic.startswith('src:') else TX + pic, check_existing=True); L.new(mp.outputs[0], ti.inputs[0]); bw = N.new('ShaderNodeRGBToBW'); L.new(ti.outputs[0], bw.inputs[0]); H = bw.outputs[0]
        px = ti.image; import numpy as np; a = np.empty(px.size[0] * px.size[1] * px.channels, dtype=np.float32); px.pixels.foreach_get(a); a = a.reshape(-1, px.channels)[::37, :3]; a = np.where(a < .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4); mean = float((a @ np.array([.2126, .7152, .0722])).mean()); H = q.m('DIVIDE', H, mean)
        k = q.mul(k, q.m('MAXIMUM', q.add(1, q.mul(q.sub(H, 1), amt)), .12))
    if runs: k = q.mul(k, q.inv(q.mul(q.ramp(q.noise(tc, 5., 3, (6, 6, .22), off=11.), .56, .74), runs)))
    if fleck: k = q.mul(k, q.add(1, q.mul(q.sub(q.noise(tc, 420., 2, off=5.), .5), fleck)))
    geo = N.new('ShaderNodeNewGeometry'); bev = N.new('ShaderNodeBevel'); bev.samples = 4; inp(bev, 'Radius').default_value = wr; dot = N.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'; L.new(bev.outputs[0], dot.inputs[0]); L.new(geo.outputs['Normal'], dot.inputs[1])
    edge = q.m('MULTIPLY', q.mul(q.sub(1, next(s for s in dot.outputs if s.type == 'VALUE')), 9), q.ramp(q.add(q.mul(f2, .7), q.mul(fine, .3)), .36, .62), clamp=True)
    aon = N.new('ShaderNodeAmbientOcclusion'); aon.samples = 5; inp(aon, 'Distance').default_value = .045; A = next(s for s in aon.outputs if s.type == 'VALUE'); occ = q.inv(A); edge = q.mul(edge, q.ramp(A, .55, .85))
    g = None   # 손때
    for x, y, rx, ry, st in marks:
        d = q.m('SQRT', q.add(q.m('POWER', q.m('DIVIDE', q.sub(X, x), rx), 2.), q.m('POWER', q.m('DIVIDE', q.sub(Y, y), ry), 2.))); w = q.mul(q.ramp(q.add(d, q.mul(q.sub(f2, .5), .9)), 1.05, .15), st); g = w if g is None else q.m('MAXIMUM', g, w)
    ln = None   # 이음매 · 홈
    for ax, at, hw, st, lo, hi in lines:
        d = q.m('ABSOLUTE', q.sub(q.m('ABSOLUTE', X) if ax == 'X' else X if ax == 'x' else Y, at)); w = q.mul(q.ramp(d, hw * 1.6, hw * .5), st); o = X if ax == 'y' else Y; w = q.mul(w, q.mul(q.m('GREATER_THAN', o, lo), q.m('LESS_THAN', o, hi))); ln = w if ln is None else q.m('MAXIMUM', ln, w)
    base = [q.mul(q.m('POWER', k, h), c) for h, c in zip(hue, rgb)]; R = q.add(q.add(rough, q.mul(q.sub(f2, .5), .22)), q.mul(q.sub(1, H) if pic else 0., .10)); M = metal; E = q.mul(edge, wear)
    base = [q.mix(b, w, E) for b, w in zip(base, wearcol)]; R = q.add(R, q.mul(E, .16))
    if chip:   # 칠이 떨어진 자리: 모서리와 찍힌 곳에 바탕쇠가 드러난다
        c_ = q.m('MAXIMUM', q.m('MULTIPLY', q.mul(edge, chip), q.ramp(q.noise(tc, 34., 5, off=19.), .50, .56), clamp=True), q.mul(q.ramp(q.noise(tc, 21., 5, off=23.), .705, .725), q.mul(chip, q.ramp(Y, 1.1, .1)))); base = [q.mix(b, w, c_) for b, w in zip(base, chipcol)]; R = q.add(R, q.mul(c_, .25))
    if spots: c_ = q.mul(q.ramp(q.noise(tc, 26., 2, (1, 1, .7), off=31.), .735, .77), spots); base = [q.mix(b, b_, c_) for b, b_ in zip(base, [c * .28 for c in rgb])]
    if scuff:   # 바닥 쪽: 신발 고무 자국(짙은 가로 획) · 긁혀 드러난 밝은 나무 · 걸레 물때
        low = q.ramp(q.add(Y, q.mul(q.sub(f2, .5), .16)), scuffy, .04); zone = q.ramp(q.noise(tc, 7., 3, off=41.), .42, .60)
        blk = q.mul(q.ramp(q.noise(tc, 9., 4, (1, 1, 7.5), off=47.), .60, .70), q.mul(low, zone)); pal = q.mul(q.ramp(q.noise(tc, 14., 5, (1.2, 1.2, 9), off=53.), .63, .69), low); wet = q.mul(q.ramp(q.add(Y, q.mul(q.sub(f1, .5), .10)), .105, .02), .55)
        base = [q.mix(q.mix(q.mul(b, q.inv(q.mul(wet, scuff))), w, q.mul(pal, scuff * .75)), d, q.mul(blk, scuff * .8)) for b, w, d in zip(base, wearcol, (.045, .038, .032))]; R = q.add(R, q.mul(q.m('MAXIMUM', pal, wet), .22 * scuff))
    if g is not None: base = [q.mix(b, c, g) for b, c in zip(base, (.055, .036, .022))]; R = q.add(R, q.mul(g, -.06))
    if ln is not None: base = [q.mul(b, q.inv(ln)) for b in base]; R = q.add(R, q.mul(ln, .3))
    base = [q.mul(b, q.m('POWER', q.inv(q.mul(occ, ao)), e)) for b, e in zip(base, aoc)]
    if dust: d_ = q.mul(q.mul(q.ramp(occ, .18, .75), q.ramp(f2, .35, .6)), dust); base = [q.mix(b, c, d_) for b, c in zip(base, (.20, .175, .14))]; R = q.add(R, q.mul(d_, .3))
    gk = q.ramp(V, .52, .56); base = [q.mix(b, c, gk) for b, c in zip(base, (.022, .022, .023))]; R = q.mix(R, .75, gk)   # pt.v 가 1 에 가까운 곳 = 검은 고무 줄 (PVC 유리 받침)
    if rub: R = q.sub(R, q.mul(q.ramp(q.noise(tc, 3.1, 3, off=61.), .5, .7), rub))
    cb = N.new('ShaderNodeCombineColor'); [L.new(q.m('MAXIMUM', q.m('MINIMUM', b, .92), .004), cb.inputs[i]) for i, b in enumerate(base)]
    mr = N.new('ShaderNodeCombineColor'); mr.inputs[0].default_value = 1; L.new(q.m('MAXIMUM', q.m('MINIMUM', R, .97), .12), mr.inputs[1]); q.put(q.mul(M, q.inv(gk)) if metal else 0., mr.inputs[2])
    df = N.new('ShaderNodeBsdfDiffuse'); nin = inp(df, 'Normal')
    if bump: bp = N.new('ShaderNodeBump'); inp(bp, 'Distance').default_value = bump; inp(bp, 'Strength').default_value = 1; h_ = H if ln is None else q.sub(H, q.mul(ln, 2.5)); L.new(h_, inp(bp, 'Height')); L.new(bev.outputs[0], inp(bp, 'Normal')); L.new(bp.outputs[0], nin)
    else: L.new(bev.outputs[0], nin)
    MATS[m.name] = (m, em, cb.outputs[0], mr.outputs[0], df, out); return m

# ───────── 도형 ─────────  (x, y, z) 게임 좌표 · 면마다 결 좌표(gr)와 부재 색조(pt)를 함께 적는다
GRP, META, RNG = [], {}, random.Random(571)
MX, MZ, R180 = Matrix.Diagonal((-1, 1, 1, 1)), Matrix.Diagonal((1, -1, 1, 1)), Matrix.Diagonal((-1, -1, 1, 1)); ID = Matrix.Identity(4); MV = lambda x, y=0, z=0: Matrix.Translation(P(x, y, z))
def grp(n, mats): GRP.append((PARTS[n:], [ID] + list(mats)))   # PARTS[n:] 을 구운 뒤 되풀이할 자리
def piece(faces, m, ax='y', tone=None, off=None, dens=1., smooth=False):   # faces = [(점들, 결 축 또는 None, [고무 줄 t] 또는 None)]
    bm = bmesh.new(); gr = bm.loops.layers.uv.new('gr'); pt = bm.loops.layers.uv.new('pt'); o_ = off or (RNG.random() * 3, RNG.random() * 3); t_ = RNG.random() if tone is None else tone; vs = {}
    def vert(p): k = tuple(round(c, 6) for c in p); vs[k] = vs.get(k) or bm.verts.new(p); return vs[k]
    A = dict(x=P(1, 0, 0), y=P(0, 1, 0), z=P(0, 0, 1))
    for f in faces:
        pts, a, tt = (*f, None, None)[:3]; q = [P(*p) for p in pts]; al = A[a or ax]
        fc = bm.faces.new([vert(p) for p in q]); fc.normal_update(); n = fc.normal
        if abs(n.dot(al)) > .8: al = A['x'] if abs(n.x) < .8 else A['y']   # 마구리
        c = n.cross(al).normalized()
        for lp, p, t in zip(fc.loops, q, tt or [0] * len(q)): lp[gr].uv = (p.dot(c) + o_[0], p.dot(al) + o_[1]); lp[pt].uv = (t_, t)
    me = bpy.data.meshes.new('p'); bm.to_mesh(me); bm.free(); o = add(me, m, smooth=smooth); META[o.name] = dens; return o
def rect(x0, x1, y0, y1, z): return [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)]   # +z 에서 볼 때 반시계
def oct_(cx, cy, w, h, c, z): a, b = w / 2, h / 2; return [(cx + x, cy + y, z) for x, y in ((-a + c, -b), (a - c, -b), (a, -b + c), (a, b - c), (a - c, b), (-a + c, b), (-a, b - c), (-a, -b + c))]
def circ(cx, cy, r, z, n=8): return [(cx + r * C(2 * math.pi * (k + .5) / n), cy + r * S(2 * math.pi * (k + .5) / n), z) for k in range(n)]
def ins(R, d, z): return [(x + (d if x == min(p[0] for p in R) else -d), y + (d if y == min(p[1] for p in R) else -d), z) for x, y, _ in R]
def band(A, B, axs=None, t=None): n = len(A); return [([A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]], axs[i % len(axs)] if axs else None, [t[0], t[0], t[1], t[1]] if t else None) for i in range(n)]   # A → B (바깥 고리 → 안쪽 고리)
XY = 'xyxy'
def cells(xs, ys, z, hole=None): return [rect(a, b, c, d, z) for a, b in zip(xs, xs[1:]) for c, d in zip(ys, ys[1:]) if not (hole and hole[0] <= a and b <= hole[1] and hole[2] <= c and d <= hole[3])]
def ext(pts, ax, a, b, t=None):   # 단면(진행 방향의 왼쪽이 바깥)을 ax 로 밀어낸다: ax = 'y' → (x, z) · 'x' → (z, y)
    f = (lambda p, l: (p[0], l, p[1])) if ax == 'y' else (lambda p, l: (l, p[1], p[0])); return [([f(p, a), f(q, a), f(q, b), f(p, b)], ax, None) for p, q in zip(pts, pts[1:])]
def back(faces): return [([(x, y, -z) for x, y, z in f[0]][::-1], *f[1:]) for f in faces]   # z 를 뒤집은 면
def pull(cx, cy, z, m, w=.030, h=.130, d=.006, c=.006):   # 오목 손잡이: 6 mm 도드라진 테 안쪽이 접시처럼 들어간다 (54각)
    a, b, e, g = oct_(cx, cy, w, h, c, z), oct_(cx, cy, w - .005, h - .005, c, z + d), oct_(cx, cy, w - .009, h - .009, c * .8, z + d - .0004), oct_(cx, cy, w - .014, h - .016, c * .6, z + .0006); piece(band(a, b) + band(b, e) + band(e, g) + [(g,)], m, 'y', .5, dens=1.5)

# ───────── 굽기 · 내보내기 ─────────
FILL = .84
def finish(name, size, nsize, prefix='FAC'):
    bpy.ops.object.select_all(action='DESELECT'); at_ = {o: META.get(o.name, 1.) for o in PARTS}; gid = {}
    for k, (L_, _m) in enumerate(GRP): gid.update({o: k + 1 for o in L_})
    for o in PARTS:
        for nm, v, ty in (('cl', gid.get(o, 0), 'INT'), ('dn', at_[o], 'FLOAT')): a = o.data.attributes.new(nm, ty, 'FACE'); a.data.foreach_set('value', [v] * len(o.data.polygons))
        o.data.uv_layers.new(name='UVMap'); o.data.uv_layers.active = o.data.uv_layers['UVMap']; o.data.uv_layers['UVMap'].active_render = True; o.select_set(True)
    o = PARTS[0]; bpy.context.view_layer.objects.active = o; bpy.ops.object.join(); o.name = o.data.name = 'SM_%s_%s' % (prefix, name); o.data.uv_layers.active = o.data.uv_layers['UVMap']; o.data.uv_layers['UVMap'].active_render = True
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(58), island_margin=.002, area_weight=.3, scale_to_bounds=False); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    uv, dn = o.data.uv_layers['UVMap'].data, o.data.attributes['dn'].data
    ua = lambda f: abs(sum(uv[i].uv[0] * uv[j].uv[1] - uv[j].uv[0] * uv[i].uv[1] for i, j in zip(f.loop_indices, list(f.loop_indices)[1:] + [f.loop_indices[0]]))) / 2; mt = math.sqrt(sum(f.area for f in o.data.polygons) / max(1e-9, sum(ua(f) for f in o.data.polygons)))   # UV 를 미터로
    for f in o.data.polygons:
        for i in f.loop_indices: uv[i].uv = uv[i].uv * dn[f.index].value * mt
    from bpy_extras.mesh_utils import mesh_linked_uv_islands   # 아주 긴 띠(문 둘레 모서리 · 긴 부재)는 길이만 눌러, 띠 하나 때문에 그림 전체가 작아지지 않게 한다 (결 방향이라 티가 안 난다)
    IS = []
    for isl in mesh_linked_uv_islands(o.data): li = [i for q in isl for i in o.data.polygons[q].loop_indices]; u = [uv[i].uv[0] for i in li]; v = [uv[i].uv[1] for i in li]; IS.append((li, min(u), max(u), min(v), max(v)))
    side = math.sqrt(sum((b - a + .012) * (d - c + .012) for _, a, b, c, d in IS) / FILL); print('ISL', len(IS), 'px/m %.0f' % (size / side), 'longest %.2f' % max(max(b - a, d - c) for _, a, b, c, d in IS), 'side %.2f' % side)
    for li, a, b, c, d in IS:
        for ax, w in ((0, b - a), (1, d - c)):
            if w > side * .97:
                for i in li: uv[i].uv[ax] *= side * .97 / w
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, rotate_method='CARDINAL', scale=True, margin_method='FRACTION', margin=2.2 / nsize, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
    q = [uv.uv for uv in o.data.uv_layers['UVMap'].data]; print('UV %.3f..%.3f %.3f..%.3f' % (min(a[0] for a in q), max(a[0] for a in q), min(a[1] for a in q), max(a[1] for a in q)))
    imgs = []
    for kind in ('BC', 'MR', 'N'):
        sz = size if kind == 'BC' else nsize; im = bpy.data.images.new('T_%s_%s_%s' % (prefix, name, kind), sz, sz); im.colorspace_settings.name = 'sRGB' if kind == 'BC' else 'Non-Color'; imgs.append(im)
        for m in o.data.materials:
            mm, em, bc, mr, df, out = MATS[m.name]; L = mm.node_tree.links; L.new(bc if kind == 'BC' else mr, em.inputs[0]); L.new((df if kind == 'N' else em).outputs[0], out.inputs[0]); t = mm.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; mm.node_tree.nodes.active = t; t.name = 'BAKE'
        bpy.ops.object.bake(type='NORMAL' if kind == 'N' else 'EMIT', margin=max(4, sz // 128), use_clear=True)
        for m in o.data.materials: T = MATS[m.name][0].node_tree.nodes; T.remove(T['BAKE'])
        im.pack()
    f = bpy.data.materials.new('MI_%s_%s' % (prefix, name)); f.use_nodes = True; N, L = f.node_tree.nodes, f.node_tree.links; b = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); f.use_backface_culling = True; t = []
    for im in imgs: q = N.new('ShaderNodeTexImage'); q.image = im; t.append(q)
    s = N.new('ShaderNodeSeparateColor'); nm = N.new('ShaderNodeNormalMap'); L.new(t[0].outputs[0], inp(b, 'Base Color')); L.new(t[1].outputs[0], s.inputs[0]); L.new(s.outputs[1], inp(b, 'Roughness')); L.new(s.outputs[2], inp(b, 'Metallic')); L.new(t[2].outputs[0], inp(nm, 'Color')); L.new(nm.outputs[0], inp(b, 'Normal'))
    o.data.materials.clear(); o.data.materials.append(f)
    for p in o.data.polygons: p.material_index = 0
    bm = bmesh.new(); bm.from_mesh(o.data); la = bm.faces.layers.int.get('cl'); G = [[q for q in bm.faces if q[la] == k + 1] for k in range(len(GRP))]
    for g, (_l, at) in zip(G, GRP):
        for M in at[1:]:
            d = bmesh.ops.duplicate(bm, geom=g)['geom']; bmesh.ops.transform(bm, matrix=M, verts=[q for q in d if isinstance(q, bmesh.types.BMVert)])
            if M.determinant() < 0: bmesh.ops.reverse_faces(bm, faces=[q for q in d if isinstance(q, bmesh.types.BMFace)])
    ar = sum(q.calc_area() for q in bm.faces); bm.to_mesh(o.data); bm.free()
    for nm_ in ('cl', 'dn'): o.data.attributes.remove(o.data.attributes[nm_])
    for nm_ in ('gr', 'pt'): o.data.uv_layers.remove(o.data.uv_layers[nm_])
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; p = OUT + o.name + '.glb'
    bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', use_selection=True, export_image_format='JPEG', export_jpeg_quality=86, export_yup=True, export_apply=True)
    v = [q.co for q in o.data.vertices]; lo, hi = [[fn(q[i] for q in v) for i in range(3)] for fn in (min, max)]
    print('KIT', o.name, 'tris', sum(len(q.vertices) - 2 for q in o.data.polygons), 'x %.4f..%.4f y %.4f..%.4f z %.4f..%.4f' % (lo[0], hi[0], lo[2], hi[2], -hi[1], -lo[1]), 'KB', os.path.getsize(p) // 1024); o.hide_render = True; return o

# ───────── 색 ─────────
OAK = 'fac_oak_map.webp'; GR = (.90, 1.12, 1.30)   # 짙은 결일수록 붉게
def wood(n, rgb, **k): return aged(n, rgb, OAK, **{**dict(size=.62, amt=2.3, hue=GR, rough=.42, blotch=.21, tone=.14, wear=1., ao=.85, bump=.0005, runs=.26, spots=.7, dust=.35, rub=.12), **k})
def film(n, rgb, **k): return aged(n, rgb, OAK, **{**dict(size=.95, amt=1.15, hue=(.95, 1.05, 1.15), rough=.50, blotch=.05, tone=.0, wear=.45, wearcol=(.42, .33, .22), ao=.7, bump=.00015, spots=.35, rub=.08), **k})
def pvc(n, **k): return aged(n, (.80, .775, .675), None, **{**dict(rough=.36, blotch=.07, tone=.03, wear=.25, wearcol=(.62, .57, .46), ao=.62, aoc=(1, 1.08, 1.3), bump=.00004, spots=.28, dust=.55, rub=.08), **k})
def steel(n, rgb, **k): return aged(n, rgb, 'greymetal_map.webp', **{**dict(size=.9, amt=.8, rough=.50, metal=.0, blotch=.07, tone=.03, wear=.5, wearcol=tuple(min(1, c * 1.45) for c in rgb), ao=.65, aoc=(1, 1.04, 1.1), bump=.00025, chip=.8, dust=.35), **k})
SUSP = 'src:cafe_steel_map.webp'
def sus(n, rgb=(.50, .50, .485), **k): return aged(n, rgb, SUSP, **{**dict(size=.30, turn=math.pi / 2, amt=1.6, rough=.33, metal=1., blotch=.10, tone=0, wear=.35, wearcol=(.72, .71, .68), wr=.0015, ao=.92, aoc=(1, 1.03, 1.08), bump=.00006, dust=.30), **k})
def brass(n, **k): return sus(n, (.46, .31, .115), wearcol=(.74, .56, .27), rough=.36, **k)

# ───────── 문짝 ─────────
def edges(x, y0, y1, z, m, ax=XY): piece(band(rect(-x, x, y0, y1, -z), rect(-x, x, y0, y1, z), ax), m, dens=.45)
def MSDL():   # 본관 5판 니스 미서기: 세로대 95 · 가로띠 여섯 · 오목한 판 넷 · 유리 자리 하나
    PX, PY, F, c, ii = -.4525, 1.0, .019, .003, .405
    LN = [('X', ii, .0011, .75, .02, 2.08)]
    W = wood('msw', (.285, .118, .050), marks=[(PX + .004, PY - .015, .075, .215, .72), (PX + .05, PY + .03, .16, .36, .34), (.445, 1.02, .06, .30, .30)], lines=LN, scuff=1., wearcol=(.57, .335, .15)); WP = wood('msp', (.325, .140, .060), size=.80, amt=1.9, tone=.10, marks=[(PX + .06, PY - .01, .17, .30, .30)], scuff=.8, wear=.5, runs=.18, wearcol=(.55, .32, .15)); SS = sus('msh', marks=[])
    ys = [.022 + c, .202, .512, .582, .892, .962, 1.272, 1.342, 1.692, 1.762, 1.990, 2.08 - c]; n = len(PARTS)
    for s in (-1, 1):   # 세로대 (한 장이 길어 굽는 그림에서만 둘로 나눈다)
        off, tn = (RNG.random() * 3, RNG.random() * 3), (.35, .62)[s > 0]
        for lo, hi in ((ys[0], ys[7]), (ys[7], ys[-1])):
            q = [y for y in ys if lo <= y <= hi]; inn = [(s * ii, y, F) for y in q]; o_ = [(s * (.5 - c), hi, F), (s * (.5 - c), lo, F)]; piece([((inn + o_) if s < 0 else (inn + o_)[::-1], 'y')], W, 'y', tn, off)
    [piece([(rect(-ii, ii, a, b, F), 'x')], W, 'x') for a, b in ((.512, .582), (.892, .962), (1.272, 1.342), (1.692, 1.762))]; piece(band(rect(-.5, .5, .022, 2.08, F - c), rect(-.5 + c, .5 - c, .022 + c, 2.08 - c, F), XY), W, 'y', .5); pull(PX, PY, F, SS); grp(n, [MZ])
    def panel(a, b): r = rect(-ii, ii, a, b, F); i = ins(r, .010, .0100); piece(band(r, i, XY) + [(i, 'x')], WP, 'x')
    n = len(PARTS); piece([(rect(-ii, ii, ys[0], .202, F), 'x')], W, 'x', .4); piece([(rect(-ii, ii, 1.990, ys[-1], F), 'x')], W, 'x'); panel(.202, .512); panel(1.762, 1.990)
    r = rect(-ii, ii, 1.342, 1.692, F); d = ins(r, 0, .0120); piece(band(r, d, XY) + band(d, ins(r, .010, 0), XY), W, 'x'); grp(n, [R180])
    FL = lambda cy: Matrix.Translation(P(0, cy, 0)) @ Matrix.Diagonal((-1, -1, -1, 1))   # 뒤집어 앞뒤 · 위아래를 바꾼 자리 → 앞뒤 판의 결이 서로 다르다
    n = len(PARTS); panel(.582, .892); grp(n, [FL(.737 + 1.117)]); n = len(PARTS); panel(.962, 1.272); grp(n, [FL(.737 + 1.117)]); edges(.5, .022, 2.08, F - c, W)
def ASDL():   # 별관 참나무 필름 미서기: 민무늬 · 아래 가로 홈 셋 · 작은 세로 유리
    PX, PY, F, c = -.410, 1.0, .019, .0025; x0, x1, y0, y1 = -.355, -.165, 1.35, 1.80
    W = film('asw', (.545, .355, .165), marks=[(PX + .004, PY - .01, .070, .19, .46), (PX + .06, PY + .03, .17, .33, .16)], scuff=.75, scuffy=.24, lines=[('x', -.462, .0010, .55, .02, 2.08), ('x', .462, .0010, .55, .02, 2.08)]); T = film('ast', (.50, .315, .14), wear=.8, tone=.0); SS = brass('ash')
    n = len(PARTS); off = (.4, .7); G, D = .0030, .0035; ys = [.022 + c]; [ys.extend((g - G, g + G)) for g in (.180, .230, .280)]; X = (-.5 + c, x0, x1, .5 - c)
    for a, b in zip(ys[::2], (ys + [y0])[1::2]): piece([(rect(X[0], X[3], a, b, F), 'y')], W, 'y', .5, off)
    for g in (.180, .230, .280): b_ = [(X[0], g, F - D), (X[3], g, F - D)]; piece([([(X[0], g - G, F), (X[3], g - G, F), b_[1], b_[0]], 'x'), ([b_[0], b_[1], (X[3], g + G, F), (X[0], g + G, F)], 'x')], T, 'x', .5, off, dens=.8)
    for a, b, lo, hi in ((X[0], x0, y0, y1), (x1, X[3], y0, y1), (X[0], X[3], y1, 2.08 - c)): piece([(rect(a, b, lo, hi, F), 'y')], W, 'y', .5, off)
    r = rect(x0, x1, y0, y1, F); u = [(x0 - .012, y0 - .012), (x1 + .012, y0 - .012), (x1 + .012, y1 + .012), (x0 - .012, y1 + .012)]; U = [(x, y, F) for x, y in u]; K = ins([(x, y, 0) for x, y in u], .003, F + .004); piece(band(U, K, XY) + band(K, ins(r, 0, F + .0036), XY) + band(ins(r, 0, F + .0036), ins(r, 0, 0), XY), T, 'y')
    piece(band(rect(-.5, .5, .022, 2.08, F - c), rect(-.5 + c, .5 - c, .022 + c, 2.08 - c, F), 'yyyy'), W, 'y', .5, off); pull(PX, PY, F, SS); grp(n, [MZ]); edges(.5, .022, 2.08, F - c, T)
# ───────── 문틀 ─────────
def frm(W, W2, RL, IR, SL, gasket=False):   # 2.000 × 2.580 × .240: 문이 끼는 홈이 파인 문설주 · 가로대 · 고창 두 칸 · 문턱과 레일 두 줄 · 붙박이 쇠고리
    n = len(PARTS); off = (RNG.random() * 3, 0); q = [(-.950, 0), (-.950, -.050), (-.940, -.050), (-.940, -.117), (-.943, -.120), (-1.0, -.120), (-1.0, -.100)]
    for a, b in ((0, 1.30), (1.30, 2.58)): piece(ext(q, 'y', a, b), W, 'y', .5, off)
    grp(n, [MX, MZ, R180]); n = len(PARTS)
    T = [(0, 2.066), (-.0035, 2.066), (-.0035, 2.100), (-.050, 2.100), (-.050, 2.066), (-.062, 2.066), (-.062, 2.100), (-.113, 2.100), (-.116, 2.103), (-.116, 2.150), (0, 2.150)]; Hd = [(0, 2.500), (-.100, 2.500), (-.100, 2.530), (-.117, 2.530), (-.120, 2.533), (-.120, 2.580), (-.100, 2.580)]
    o1, o2 = (RNG.random() * 3, 1.), (RNG.random() * 3, 1.)
    for a, b in ((-.94, 0), (0, .94)): piece(ext(T, 'x', a, b), W, 'x', .45, o1); piece(ext(Hd, 'x', a, b), W, 'x', .55, o2)
    grp(n, [R180]); n = len(PARTS); piece(ext([(.020, 0), (.020, -.100), (-.020, -.100), (-.020, 0)], 'y', 2.15, 2.50), W, 'y', .6); grp(n, [MZ])
    n = len(PARTS); r = rect(-.94, -.02, 2.15, 2.50, .020); i = ins(r, .013, 0); piece(back(band(r, i, XY, (0, 1)) if gasket else band(r, i, XY)), W2, 'x', .5, dens=.8); grp(n, [MX, MZ, R180])
    n = len(PARTS); q = [(-.100, 0), (-.100, .014), (-.092, .020), (-.046, .020), (-.044, .0165), (-.0275, .0165)]; piece(ext(q, 'x', -.95, 0), SL, 'x', .5); piece(ext([(-.0275, .0165), (-.0262, .0215), (-.0218, .0215), (-.0205, .0165)], 'x', -.95, 0), RL, 'x', .5, dens=.8); piece(ext([(-.0205, .0165), (0, .0165)], 'x', -.95, 0), SL, 'x', .5); grp(n, [MX, MZ, R180])
    n = len(PARTS); x, z, y = -.940, -.092, 1.115   # 걸쇠 받이: 문설주 안쪽 면에 박힌 쇠판과 고리 (복도 쪽)
    R = lambda a, b, lo, hi, d: [(x + d, lo, b), (x + d, lo, a), (x + d, hi, a), (x + d, hi, b)]; o_ = R(z - .013, z + .013, y - .032, y + .032, 0); i_ = R(z - .0115, z + .0115, y - .0305, y + .0305, .0022); piece(band(o_, i_) + [(i_,)], IR, 'y', .5, dens=1.5)
    path = [(.002, y - .013), (.016, y - .010), (.016, y + .010), (.002, y + .013)]; h = .0024
    sec = [(-h, -h), (h, -h), (h, h), (-h, h)]; nor = [(0, -1), (.7, -.7), (.7, .7), (0, 1)]; L_ = [[(x + a + nx * u, b + ny * u, z + w) for u, w in sec] for (a, b), (nx, ny) in zip(path, nor)]; piece([([B[k], B[(k + 1) % 4], A[(k + 1) % 4], A[k]],) for A, B in zip(L_, L_[1:]) for k in range(4)], IR, 'y', .5, dens=1.2); grp(n, [MX])
JN = [('X', .940, .0012, .7, 0, 2.6)]
def MFRM(): W = wood('mfw', (.270, .108, .044), lines=JN, marks=[(-.95, 1.05, .05, .36, .50)], scuff=.9, scuffy=.26, size=.62); W2 = wood('mfb', (.300, .124, .050), wear=.6); SL = wood('mfs', (.235, .110, .055), wear=1., rough=.62, wearcol=(.42, .27, .15), dust=.6, scuff=0, runs=0); frm(W, W2, brass('mfr', dust=.5), steel('mfi', (.30, .285, .27), metal=1., chip=0, wearcol=(.52, .50, .47)), SL)
def AFRM(): W = pvc('afw', lines=JN, marks=[(-.95, 1.05, .05, .34, .30)], scuff=.7, scuffy=.22); W2 = pvc('afb', wear=.1); SL = sus('afs', (.40, .40, .39), size=.25, rough=.45, dust=.6); frm(W, W2, sus('afr', dust=.4), sus('afi'), SL, True)
# ───────── 창 ─────────
def sash(x0, x1, y0, y1, z, m, st=.045, br=.055, tr=.045, mitre=False, side=None):   # 미서기 창짝 하나 (두께 28): 앞뒤 면 · 유리 자리 안쪽 · 겹치는 쪽 옆면
    a, b, off = z - .014, z + .014, (RNG.random() * 3, RNG.random() * 3); F = []
    O = lambda z_: rect(x0, x1, y0, y1, z_); I = lambda z_: rect(x0 + st, x1 - st, y0 + br, y1 - tr, z_)
    f = band(O(b), I(b), XY) if mitre else [(rect(x0, x0 + st, y0, y1, b), 'y'), (rect(x1 - st, x1, y0, y1, b), 'y'), (rect(x0 + st, x1 - st, y0, y0 + br, b), 'x'), (rect(x0 + st, x1 - st, y1 - tr, y1, b), 'x')]; F += f; F += [([(x, y, 2 * z - w) for x, y, w in q[0]][::-1], q[1]) for q in f]
    F += band(I(b), I(a), XY); X = x1 if side == 'r' else x0
    if side: e = [(X, y0, b), (X, y0, a), (X, y1, a), (X, y1, b)]; F += [(e if side == 'r' else e[::-1], 'y')]
    piece(F, m, 'y', None, off)
def win(W, W2, y1, sb, MT=None, gasket=False, beads=True):   # 3.700 폭: y1 = 아래 미서기 윗선(= 가로대 밑, 로컬), sb = 창짝 밑선
    T0, T1, U1, TP = y1, y1 + .05, y1 + .40, y1 + .48; n = len(PARTS)
    piece(ext([(-1.80, 0), (-1.80, -.120), (-1.85, -.120)], 'y', 0, TP), W, 'y', .5); grp(n, [MX, MZ, R180])
    n = len(PARTS); o1, o2, o3 = [(RNG.random() * 3, 1.) for _ in range(3)]
    B = [(-.100, 0), (-.120, 0), (-.120, .050), (0, .050)] if sb <= .051 else [(-.100, 0), (-.120, 0), (-.120, .047), (-.117, .050), (-.062, .050), (-.062, sb), (0, sb)]
    piece(ext(B, 'x', -1.8, 0), W, 'x', .4, o1); piece(ext([(0, T0), (-.113, T0), (-.116, T0 + .003), (-.116, T1), (0, T1)] if MT else [(0, T0), (-.116, T0), (-.116, T1), (0, T1)], 'x', -1.8, 0), W, 'x', .55, o2); piece(ext([(0, U1), (-.100, U1), (-.100, U1 + .03), (-.120, U1 + .03), (-.120, TP), (-.100, TP)], 'x', -1.8, 0), W, 'x', .5, o3); grp(n, [MV(1.8), R180, R180 @ MV(1.8)])
    n = len(PARTS); piece(ext([(.0225, 0), (.0225, -.100), (-.0225, -.100), (-.0225, 0)], 'y', sb, T0), W, 'y', .6); grp(n, [MZ]); n = len(PARTS); piece(ext([(.020, 0), (.020, -.100), (-.020, -.100), (-.020, 0)], 'y', T1, U1), W, 'y', .35); grp(n, [MZ, MV(-.9), MV(.9), R180 @ MV(-.9), R180 @ MV(.9)])
    for a, b, at in ((-1.8, -.92, [R180, MZ, MX]), (-.88, -.02, [R180, MZ, MX])): n = len(PARTS); r = rect(a, b, T1, U1, .018); i = ins(r, .012, 0); piece(back(band(r, i, XY, (0, 1)) if gasket else band(r, i, XY)), W2, 'x', .5, dens=.8); grp(n, at)
    n = len(PARTS); w = (1.7775 + .045) / 2; sash(-1.8, -1.8 + w, sb, T0, -.020, W2, mitre=gasket, side='r'); sash(-.0225 - w, -.0225, sb, T0, .020, W2, mitre=gasket, side='l')
    if MT:   # 창짝마다 오목 손가락 홈 쇠 · 겹치는 자리의 꽂이쇠
        ym = (sb + T0) / 2
        for x, z in ((-1.8 + .0225, -.034), (-.0225 - .0225, -.034 + .040)): r = rect(x - .009, x + .009, ym - .045, ym + .045, -z); piece(back(band(r, ins(r, .002, -z + .003)) + [(ins(r, .002, -z + .003),)]), MT, 'y', .5, dens=1.6)
        x = -.0225 - w + .0225; r = rect(x - .016, x + .016, ym - .013, ym + .013, .034); piece(band(r, ins(r, .003, .043)) + [(ins(r, .003, .043),)], MT, 'y', .5, dens=1.6)
    grp(n, [R180])
WJ = [('X', 1.80, .0014, .7, 0, 2.6)]
def MWNC(): win(wood('mcw', (.270, .108, .044), lines=WJ, wearcol=(.55, .32, .14)), wood('mcs', (.300, .124, .050), wear=.95, tone=.10, wearcol=(.57, .33, .14)), .850, .090, brass('mcm'))
def MWNH(): win(wood('mhw', (.270, .108, .044), lines=WJ, wearcol=(.55, .32, .14)), wood('mhs', (.300, .124, .050), wear=.95, tone=.10, wearcol=(.57, .33, .14)), .530, .050)
def AWNH(): win(pvc('ahw', lines=WJ), pvc('ahs', blotch=.05), .530, .050, gasket=True)
# ───────── 여닫이 · 철문 ─────────
def knob(cx, cy, z, m, n=8):   # 동그란 손잡이 (받침 접시 + 공)
    A = [circ(cx, cy, r, z + d, n) for r, d in ((.030, 0), (.013, .006), (.0250, .020), (.0245, .031), (.014, .040))]; piece([f for a, b in zip(A, A[1:]) for f in band(a, b)] + [(A[-1],)], m, 'y', .5, dens=1.3, smooth=True)
def plate(x0, x1, y0, y1, z, d, m, dens=1.): r = rect(x0, x1, y0, y1, z); i = ins(r, d, z + d); piece(band(r, i) + [(i,)], m, 'y', .5, dens=dens)
def trim(x0, x1, y0, y1, z, w, d, m, deep=0., ax=XY):   # 유리 둘레에 도드라진 테
    r = rect(x0, x1, y0, y1, 0); u = ins(r, -w, z); k = ins(r, -w + .003, z + d); i = ins(r, 0, z + d - .001); piece(band(u, k, ax) + band(k, i, ax) + band(i, ins(r, 0, deep), ax), m, 'y', .5)
def TLTD():   # 화장실 여닫이 .976 × 2.070 × .040 : 갈색 칠 나무 · 젖빛 유리 자리 · 동그란 손잡이 · 밀판 · 양쪽으로 도는 자유경첩
    W_, y0, y1, F, c, a, b = .976, .014, 2.084, .020, .003, .105, .871; gx0, gx1 = .363, .613
    W = wood('tlw', (.215, .083, .036), amt=1.1, rough=.40, blotch=.12, bump=.0004, runs=.22, wear=.9, wearcol=(.40, .24, .12), scuff=1., marks=[(.905, 1.0, .10, .20, .45), (.905, 1.32, .09, .16, .3)], lines=[('x', a, .0011, .7, 0, 2.1), ('x', b, .0011, .7, 0, 2.1)]); WP = wood('tlp', (.235, .092, .040), amt=1.0, rough=.42, bump=.0004, scuff=.8, wear=.6, wearcol=(.40, .24, .12)); SS = sus('tls'); K = brass('tlk')
    n = len(PARTS); ys = [y0 + c, .234, .640, .760, 1.166, 1.450, 1.750, y1 - c]
    for s, e, i_ in ((0, c, a), (1, W_ - c, b)):
        off = (RNG.random() * 3, RNG.random() * 3)
        for lo, hi in ((ys[0], .760), (.760, 1.450), (1.450, ys[-1])): q = [(i_, y, F) for y in ys if lo <= y <= hi] + [(e, hi, F), (e, lo, F)]; piece([(q if not s else q[::-1], 'y')], W, 'y', (.35, .6)[s], off)
    [piece([(rect(a, b, p, q, F), 'x')], W, 'x') for p, q in ((ys[0], .234), (.640, .760), (1.166, 1.450))]
    o_ = (1.3, .2); [piece([(rect(p, q, u, v, F), 'x')], W, 'x', .5, o_) for p, q, u, v in ((a, gx0, 1.450, 1.750), (gx1, b, 1.450, 1.750), (a, b, 1.750, ys[-1]))]
    for p, q in ((.234, .640), (.760, 1.166)): r = rect(a, b, p, q, F); i = ins(r, .012, .0105); piece(band(r, i, XY) + [(i, 'y')], WP, 'y')
    trim(gx0, gx1, 1.450, 1.750, F, .022, .006, W); piece(band(rect(0, W_, y0, y1, F - c), rect(c, W_ - c, y0 + c, y1 - c, F), XY), W, 'y', .5); knob(.916, .985, F, K); plate(.884, .948, 1.150, 1.410, F, .0016, SS, 1.1)
    for y in (.260, 1.840): A, B = [[(.0085 + .0085 * C(t), yy, F + .0045 + .0085 * S(t)) for t in [math.pi * (j / 3) for j in range(4)]] for yy in (y - .055, y + .055)]; piece([([A[j], B[j], B[j + 1], A[j + 1]],) for j in range(3)], SS, 'y', .5)
    grp(n, [MZ]); piece(band(rect(0, W_, y0, y1, -F + c), rect(0, W_, y0, y1, F - c), XY), W, dens=.45)
def lever(cx, cy, z, sx, m):   # 방화문 손잡이: 긴 받침판 + 눕힌 손잡이 (문 앞면에서 30 mm 안)
    plate(cx - .021, cx + .021, cy - .095, cy + .060, z, .003, m, 1.2); A = rect(cx - .008, cx + .008, cy - .008, cy + .008, z + .003); B = rect(cx - .008, cx + .008, cy - .008, cy + .008, z + .0195)
    x0, x1 = sorted((cx - sx * .010, cx + sx * .112)); r = rect(x0, x1, cy - .0085, cy + .0085, z + .0195); i = ins(r, .004, z + .030); u = rect(x0, x1, cy - .0085, cy + .0085, z + .0195)[::-1]; piece(band(A, B) + band(r, i) + [(i,), (u,)], m, 'y', .5, dens=1.3)
GREY = (.300, .335, .305)
def shell(x0, x1, y0, y1, F, c, hole, W, ys, bot=None):   # 유리 구멍 뚫린 철판 한 면 + 모서리
    hx0, hx1, hy0, hy1 = hole; o_ = (.3, .3); a, b, lo, hi = x0 + c, x1 - c, y0 + c, y1 - c
    for p, q in zip([lo] + ys, ys + [hy0]): piece([(rect(a, b, p, q, F), 'y')], W, 'y', .5, o_)
    for r in (rect(a, hx0, hy0, hy1, F), rect(hx1, b, hy0, hy1, F), rect(a, b, hy1, hi, F)): piece([(r, 'y')], W, 'y', .5, o_)
    piece(band(rect(x0, x1, y0, y1, F - c), rect(a, b, lo, hi, F), 'yyyy'), W, 'y', .5, o_)
def FDLF():   # 갑종 방화문 한 짝 1.212 × 2.181 × .050 : 눌러 접은 철판 · 망입 유리 자리 · 자석 받이 · 위아래 피벗 경첩
    W_, y0, y1, F, c = 1.212, .015, 2.196, .025, .003; h = (.531, .681, 1.250, 1.750)
    W = steel('fdw', GREY, scuff=.55, scuffy=.26, marks=[(1.12, 1.0, .10, .20, .28)], lines=[('x', .045, .0012, .5, .06, 2.15), ('x', W_ - .045, .0012, .5, .06, 2.15), ('y', .060, .0012, .5, .045, W_ - .045), ('y', 2.150, .0012, .5, .045, W_ - .045)], runs=.10); T = steel('fdt', (.250, .285, .262)); SS = sus('fds'); IR = steel('fdi', (.34, .34, .335), metal=1., chip=0)
    n = len(PARTS); shell(0, W_, y0, y1, F, c, h, W, [.700]); trim(*h, F, .024, .004, T)
    for x in (h[0] - .012, h[1] + .012): [piece([(circ(x, y, .0042, F + .0046, 6),)], SS, 'y', .5) for y in (1.30, 1.50, 1.70)]
    lever(1.145, 1.0, F, -1, SS)
    A = [circ(1.10, 1.985, r, F + d, 10) for r, d in ((.034, 0), (.032, .010), (.020, .0104))]; piece(band(A[0], A[1]) + band(A[1], A[2]) + [(A[2],)], IR, 'y', .5, dens=1.2); plate(1.045, 1.155, 1.930, 2.040, F, .0015, T)
    for a, b in ((y0 + .004, y0 + .034), (y1 - .034, y1 - .004)): plate(.006, .150, a, b, F, .0016, IR)
    grp(n, [MZ]); piece(band(rect(0, W_, y0, y1, -F + c), rect(0, W_, y0, y1, F - c), 'yyyy'), W, dens=.5)
def SSDL():   # 방송실 방음 철문 1.000 × 2.066 × .040 : 두 겹 철판 · 두꺼운 테 · 복도 쪽 긴 막대 손잡이, 방 쪽 오목 손잡이 · 아래 고무
    y0, y1, F, c = .014, 2.080, .020, .003; h = (-.075, .075, 1.350, 1.750); PX = -.410
    W = steel('ssw', GREY, scuff=.6, scuffy=.24, marks=[(PX, 1.05, .08, .32, .30)], lines=[('x', -.462, .0012, .5, .10, 2.04), ('x', .462, .0012, .5, .10, 2.04), ('y', 2.040, .0012, .5, -.462, .462), ('y', .100, .0012, .5, -.462, .462)]); T = steel('sst', (.235, .265, .245)); SS = sus('ssh'); RB = aged('ssr', (.028, .028, .029), rough=.78, blotch=.1, wear=.6, wearcol=(.11, .105, .10), ao=.5, dust=.8)
    n = len(PARTS); shell(-.5, .5, y0, y1, F, c, h, W, [.70]); trim(*h, F, .030, .005, T)
    for x in (h[0] - .016, h[1] + .016): [piece([(circ(x, y, .0045, F + .0056, 6),)], SS, 'y', .5) for y in (1.36, 1.55, 1.74)]
    plate(-.496, .496, y0 + .004, y0 + .050, F, .004, RB, .7); grp(n, [MZ]); piece(band(rect(-.5, .5, y0, y1, -F + c), rect(-.5, .5, y0, y1, F - c), 'yyyy'), W, dens=.5); pull(PX, 1.0, F, SS)
    r_ = .0125; ex = lambda y: [(PX + r_ * C(t), y, -F - .046 + r_ * S(t)) for t in [2 * math.pi * k / 8 for k in range(8)]]; A, B = ex(.76), ex(1.36); piece([([A[k], B[k], B[(k + 1) % 8], A[(k + 1) % 8]], 'y') for k in range(8)] + [(A, 'x'), (B[::-1], 'x')], SS, 'y', .5, dens=1.1)
    for y in (.84, 1.28): D = back(band(circ(PX, y, .022, F, 8), circ(PX, y, .020, F + .004, 8)) + band(circ(PX, y, .020, F + .004, 8), circ(PX, y, .0085, F + .005, 8)) + band(circ(PX, y, .0085, F + .005, 8), circ(PX, y, .0085, F + .038, 8))); piece(D, SS, 'y', .5)
def FDFR():   # 방화문 틀: 바깥 2.600 × 2.250 × .240, 안쪽 유효 2.500 × 2.200 (문 닿는 자리만 평평하고 그 밖은 바깥으로 물러난다)
    W = steel('ffw', (.270, .302, .276), scuff=.6, scuffy=.24, lines=[('X', 1.250, .0012, .45, 2.2, 2.26)], size=.7); n = len(PARTS); q = lambda i, o: [(i, 0), (i, -.038), (i - .007, -.044), (i - .007, -.117), (i - .010, -.120), (o, -.120), (o, -.100)]; o_ = (.2, .1)
    for a, b in ((0, 1.10), (1.10, 2.25)): piece(ext(q(-1.25, -1.30), 'y', a, b), W, 'y', .5, o_)
    grp(n, [MX, MZ, R180]); n = len(PARTS); hd = [(0, 2.200), (-.038, 2.200), (-.044, 2.207), (-.117, 2.207), (-.120, 2.210), (-.120, 2.250), (-.100, 2.250)]; piece(ext(hd, 'x', -1.257, 0), W, 'x', .5); grp(n, [MX, MZ, R180])
    n = len(PARTS); s = [(-1.257, .100), (-1.205, .100), (-1.205, .030), (-1.250, .030)]   # 문이 닿는 턱 (+z = 복도 쪽만: 문은 계단 쪽으로 열린다) — 닫은 문 둘레의 34 mm 틈을 가린다
    for a, b in ((0, 1.10), (1.10, 2.155)): piece(ext(s, 'y', a, b), W, 'y', .5, o_)
    piece(ext([(.100, 2.207), (.100, 2.155), (.030, 2.155), (.030, 2.200)], 'x', -1.257, 0), W, 'x', .5); grp(n, [MX])

KIT = dict(MSDL=(MSDL, 1024, 512), MFRM=(MFRM, 512, 512), MWNC=(MWNC, 512, 512), MWNH=(MWNH, 512, 512), ASDL=(ASDL, 1024, 512), AFRM=(AFRM, 512, 512), AWNH=(AWNH, 512, 512), TLTD=(TLTD, 512, 512), FDLF=(FDLF, 512, 512), FDFR=(FDFR, 512, 512), SSDL=(SSDL, 512, 512))
sc.cycles.samples = 16
for name, (fn, a, b) in KIT.items():
    if ONLY and name not in ONLY: continue
    PARTS.clear(); GRP.clear(); META.clear(); RNG.seed(571 + sum(map(ord, name))); fn(); finish(name, a, b)
