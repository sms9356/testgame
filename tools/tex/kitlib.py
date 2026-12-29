# 블렌더 소품 키트 공용 도구 — decor_kit.py · staff_kit.py 가 함께 쓴다 (재질 노드 · 도형 · 굽기 · GLB 내보내기)
#   좌표: x, y(위), z = 게임 로컬 (m) · 정면 +z · 재질은 Cycles 로 BC(색) · MR(거칠기 · 금속) · 선택으로 N(노멀) 에 굽는다. 글씨는 굽지 않는다.
import bpy, bmesh, math, sys, os, random
from mathutils import Vector, noise
ARG = sys.argv[sys.argv.index('--') + 1:]; OUT = os.path.abspath(ARG[0]) + '/'; ONLY = ARG[2].split(',') if len(ARG) > 2 and ARG[2] else None
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = False
if os.environ.get('KIT_GPU'):   # 그래픽 카드로 굽는다 (KIT_GPU=1): CPU 는 다른 일에 남겨 둔다
    try: cp = bpy.context.preferences.addons['cycles'].preferences; cp.compute_device_type = 'CUDA'; cp.get_devices(); [setattr(d, 'use', d.type == 'CUDA') for d in cp.devices]; sc.cycles.device = 'GPU'; print('GPU', [d.name for d in cp.devices if d.use])
    except Exception as e: print('GPU 사용 못 함', e)
P = lambda x, y, z: Vector((x, -z, y)); random.seed(20081019)
inp = lambda n, i: next(s for s in n.inputs if s.identifier == i or s.name == i)
MATS, DENSE = {}, {}
TEX = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'tex')) + '/'
def mat(name, rgb, rough=.6, metal=0., var=.10, scale=9., wear=.25, wearcol=None, grain=None, ao=.55, img=None, size=1., rot=(0, 0, 0), mean=.5, amt=1., bump=.0, dirt=0., plane=None, mirror=False, tint=None, photo=1., dense=1.):
    """색 = 바탕 × 얼룩 노이즈, 볼록한 모서리는 닳은 색, 오목한 틈은 AO 로 어둡게
    img: 실사 재질 사진(상자 투영, 한 장 = size m). rgb 가 None 이면 사진 색 그대로, 아니면 사진 명암 / mean × rgb (amt = 명암 세기). bump: 노멀 요철(m) · dirt: 바닥 20cm 의 때
    plane=(o, u, v): 사진을 한 평면에 그대로 붙인다 (o = 왼쪽 아래, u = 오른쪽 끝까지, v = 위 끝까지 · 게임 좌표) · mirror: 거울 반복(이음매 없음)
    tint: 사진 색 × 색조 (사진 색을 살린다) · photo: 사진 비율 (나머지는 rgb 민무늬) · dense: 아틀라스에서 이 재질에 줄 해상도 배율"""
    m = bpy.data.materials.new(name); m.diffuse_color = (*(rgb or (.35, .2, .1)), 1); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear()
    out = N.new('ShaderNodeOutputMaterial'); em = N.new('ShaderNodeEmission'); L.new(em.outputs[0], out.inputs[0])
    tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); L.new(tc.outputs['Object'], mp.inputs[0])
    if grain: inp(mp, 'Scale').default_value = grain
    nz = N.new('ShaderNodeTexNoise'); inp(nz, 'Scale').default_value = scale; inp(nz, 'Detail').default_value = 8; L.new(mp.outputs[0], nz.inputs[0])
    def math_(op, a, b, clamp=False):
        n = N.new('ShaderNodeMath'); n.operation = op; n.use_clamp = clamp
        for i, v in enumerate((a, b)):
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: L.new(v, n.inputs[i])
        return n.outputs[0]
    f = next(s for s in nz.outputs if s.type == 'VALUE'); k = math_('ADD', math_('MULTIPLY', math_('SUBTRACT', f, .5), var * 4), 1)
    pic = None; hgt = f
    if img:
        im2 = N.new('ShaderNodeMapping'); L.new(tc.outputs['Object'], im2.inputs[0]); inp(im2, 'Scale').default_value = (1 / size,) * 3; inp(im2, 'Rotation').default_value = rot
        ti = N.new('ShaderNodeTexImage'); ti.image = bpy.data.images.load(img if os.path.isabs(img) else TEX + img, check_existing=True); ti.projection = 'BOX'; ti.projection_blend = .15; L.new(im2.outputs[0], ti.inputs[0])
        if mirror: ti.extension = 'MIRROR'
        if plane:
            o_, *ax = [P(*q) for q in plane]; cb = N.new('ShaderNodeCombineXYZ'); ti.projection = 'FLAT'; ti.extension = 'EXTEND'
            for i, a in enumerate(ax):
                sb = N.new('ShaderNodeVectorMath'); sb.operation = 'SUBTRACT'; L.new(tc.outputs['Object'], sb.inputs[0]); sb.inputs[1].default_value = o_; dt = N.new('ShaderNodeVectorMath'); dt.operation = 'DOT_PRODUCT'; L.new(sb.outputs[0], dt.inputs[0]); dt.inputs[1].default_value = a / a.length_squared; L.new(next(q for q in dt.outputs if q.type == 'VALUE'), cb.inputs[i])
            L.new(cb.outputs[0], ti.inputs[0])
        sp = N.new('ShaderNodeSeparateColor'); L.new(ti.outputs[0], sp.inputs[0]); pic = [sp.outputs[i] for i in range(3)]; bw = N.new('ShaderNodeRGBToBW'); L.new(ti.outputs[0], bw.inputs[0]); hgt = bw.outputs[0]
        if tint: pic = [math_('MULTIPLY', pic[i], tint[i]) for i in range(3)]
        if tint or photo < 1:
            if rgb is not None: pic = [math_('ADD', math_('MULTIPLY', pic[i], photo), rgb[i] * (1 - photo)) for i in range(3)]
            rgb = None
        elif rgb is not None: q = math_('ADD', math_('MULTIPLY', math_('SUBTRACT', math_('DIVIDE', hgt, mean), 1), amt), 1); k = math_('MULTIPLY', k, q)
    if dirt:
        sx = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sx.inputs[0]); low = math_('MULTIPLY', math_('SUBTRACT', 1, math_('DIVIDE', sx.outputs[2], .22), True), math_('GREATER_THAN', sx.outputs[2], -.004)); low.node.inputs[1].links[0].from_node.label = 'FLOOR'   # 벽 · 천장에 다는 모델은 finish 가 이 문턱을 올려 바닥 때를 끈다
        k = math_('MULTIPLY', k, math_('SUBTRACT', 1, math_('MULTIPLY', math_('MULTIPLY', low, low), math_('MULTIPLY', f, dirt * 2))))
    geo = N.new('ShaderNodeNewGeometry'); bev = N.new('ShaderNodeBevel'); bev.samples = 6; inp(bev, 'Radius').default_value = .004
    dot = N.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'; L.new(bev.outputs[0], dot.inputs[0]); L.new(geo.outputs['Normal'], dot.inputs[1])
    edge = math_('MULTIPLY', math_('MULTIPLY', math_('SUBTRACT', 1, next(s for s in dot.outputs if s.type == 'VALUE')), 7), math_('MULTIPLY', f, 1.6), True)
    aon = N.new('ShaderNodeAmbientOcclusion'); aon.samples = 12; inp(aon, 'Distance').default_value = .05; aoV = next(s for s in aon.outputs if s.type == 'VALUE'); shade = math_('ADD', math_('MULTIPLY', aoV, ao), 1 - ao)
    wc = wearcol or tuple(min(1, c * 1.7 + .08) for c in (rgb or (.3, .2, .1))); mix = lambda a, b: math_('ADD', math_('MULTIPLY', a, math_('SUBTRACT', 1, math_('MULTIPLY', edge, wear))), math_('MULTIPLY', b, math_('MULTIPLY', edge, wear)))
    comb = N.new('ShaderNodeCombineColor')
    for i in range(3): L.new(math_('MULTIPLY', mix(math_('MULTIPLY', k, rgb[i] if rgb is not None else pic[i]), wc[i]), shade, True), comb.inputs[i])
    mr = N.new('ShaderNodeCombineColor'); mr.inputs[0].default_value = 1; L.new(math_('ADD', math_('MULTIPLY', math_('SUBTRACT', f, .5), .35), rough, True), mr.inputs[1]); mr.inputs[2].default_value = metal
    df = N.new('ShaderNodeBsdfDiffuse'); nin = inp(df, 'Normal')   # 노멀 굽기용: 둥근 모서리(bevel) + 요철
    if bump:
        bp = N.new('ShaderNodeBump'); inp(bp, 'Distance').default_value = bump; inp(bp, 'Strength').default_value = 1; L.new(hgt, inp(bp, 'Height')); L.new(bev.outputs[0], inp(bp, 'Normal')); L.new(bp.outputs[0], nin)
    else: L.new(bev.outputs[0], nin)
    DENSE[m.name] = dense; MATS[m.name] = (m, em, comb.outputs[0], mr.outputs[0], df, out); return m
PARTS, CLONE = [], []
def clone(n, at):   # PARTS[n:] 을 at = [(dx, dy, dz, ry)] 자리에 되풀이한다: 원본 하나만 굽고 UV 를 함께 쓴다 → 같은 물건이 많아도 또렷하다
    CLONE.append((PARTS[n:], at))
def copies(at):
    from mathutils import Matrix
    return [Matrix.Translation(P(x, y, z)) @ Matrix.Rotation(r, 4, 'Z') for x, y, z, r in at]
def add(me, m, name='p', smooth=False):
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.materials.clear(); me.materials.append(m)
    for p in me.polygons: p.use_smooth = smooth; p.material_index = 0
    PARTS.append(o); return o
def box(x0, x1, y0, y1, z0, z1, m, bev=0., seg=1, rot=None, pivot=None, skip=''):
    bm = bmesh.new(); c = [P(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]; v = [bm.verts.new(q) for q in c]
    F = dict(W=(0, 1, 3, 2), E=(4, 6, 7, 5), B=(0, 4, 5, 1), T=(2, 3, 7, 6), N=(0, 2, 6, 4), S=(1, 5, 7, 3))
    for f in F.values(): bm.faces.new([v[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    drop = [f for f in bm.faces if any(f.normal.dot(P(*d)) > .9 for k, d in dict(W=(-1, 0, 0), E=(1, 0, 0), B=(0, -1, 0), T=(0, 1, 0), N=(0, 0, -1), S=(0, 0, 1)).items() if k in skip)]
    if bev: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if not any(f in drop for f in e.link_faces)], offset=bev, segments=seg, profile=.6, affect='EDGES')
    if drop:   # 모서리를 깎으면 면이 새로 만들어진다 → 방향과 바깥 면 위치로 다시 찾는다
        drop = []; V = dict(W=(-1, 0, 0), E=(1, 0, 0), B=(0, -1, 0), T=(0, 1, 0), N=(0, 0, -1), S=(0, 0, 1)); bm.normal_update()
        for k in skip: n = Vector(P(*V[k])); m0 = max(q.co.dot(n) for q in bm.verts); drop += [f for f in bm.faces if f.normal.dot(n) > .99 and f.calc_center_median().dot(n) > m0 - 1e-5]
    if drop: bmesh.ops.delete(bm, geom=drop, context='FACES')
    me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); o = add(me, m, smooth=seg > 1)
    if rot: turn(o, rot, pivot or ((x0 + x1) / 2, y0, (z0 + z1) / 2))
    return o
def turn(o, rot, pv):   # rot = (rx, ry, rz) 게임 축
    from mathutils import Matrix
    R = Matrix.Rotation(rot[1], 4, 'Z') @ Matrix.Rotation(rot[0], 4, 'X') @ Matrix.Rotation(-rot[2], 4, 'Y'); p = P(*pv); o.data.transform(Matrix.Translation(p) @ R @ Matrix.Translation(-p))
def tube(pts, r, m, seg=6, flat=1.):   # 꺾은선 관 (flat < 1 이면 납작한 끈)
    pts = [P(*p) for p in pts]; bm = bmesh.new(); rings = []; up = None
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); u = (up - d * up.dot(d)).normalized() if up else d.cross(Vector((0, 0, 1)) if abs(d.z) < .9 else Vector((1, 0, 0))).normalized(); up = u; w = d.cross(u)
        rings.append([bm.verts.new(p + (u * math.cos(2 * math.pi * k / seg) * r + w * math.sin(2 * math.pi * k / seg) * r * flat)) for k in range(seg)])
    for A, B in zip(rings, rings[1:]):
        for k in range(seg): bm.faces.new((A[k], A[(k + 1) % seg], B[(k + 1) % seg], B[k]))
    bm.faces.new(rings[0]); bm.faces.new(rings[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free(); return add(me, m, smooth=True)
def disc(c, r, h, m, axis='z', seg=12): d = dict(x=(h, 0, 0), y=(0, h, 0), z=(0, 0, h))[axis]; return tube([c, tuple(a + b for a, b in zip(c, d))], r, m, seg)
def frame(w, h, d, bw, m, z0=0., bev=.002):   # 네 변 액자 테 (가운데 기준)
    X, Y = w / 2, h / 2; box(-X, X, Y - bw, Y, z0, z0 + d, m, bev); box(-X, X, -Y, -Y + bw, z0, z0 + d, m, bev); box(-X, -X + bw, -Y + bw, Y - bw, z0, z0 + d, m, bev); box(X - bw, X, -Y + bw, Y - bw, z0, z0 + d, m, bev)
def sheet(cx, cz, w, d, y, m, ry=0, curl=0.):   # 얇은 종이 한 장
    bm = bmesh.new(); n = 4 if curl else 1; g = [[bm.verts.new(P(-w / 2 + w * i / n, y + curl * (i / n) ** 2, dz)) for i in range(n + 1)] for dz in (-d / 2, d / 2)]
    for i in range(n): bm.faces.new((g[0][i], g[1][i], g[1][i + 1], g[0][i + 1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces:
        if f.normal.z < 0: f.normal_flip()
    me = bpy.data.meshes.new('s'); bm.to_mesh(me); bm.free(); o = add(me, m); turn(o, (0, ry, 0), (0, y, 0)); o.data.transform(__import__('mathutils').Matrix.Translation(P(cx, 0, cz))); return o

def cushion(cx, cy, cz, w, d, h, m, r=.02, crown=.008, K=20, ex=.42, rot=None, pivot=None, bottom=True):   # 둥근 모서리 방석 · 받침 (cy = 밑면): 초타원 고리 + 볼록한 윗면
    bm = bmesh.new(); rings = []
    for ins, y in ((r * .8, 0), (r * .2, r * .35), (0, h * .5), (r * .15, h - r * .45), (r * .9, h), (min(w, d) * .27, h + crown)):
        ring = []
        for k in range(K):
            a = 2 * math.pi * (k + .5) / K; c, s = math.cos(a), math.sin(a); ring.append(bm.verts.new(P(cx + (w / 2 - ins) * math.copysign(abs(c) ** ex, c), cy + y, cz + (d / 2 - ins) * math.copysign(abs(s) ** ex, s))))
        rings.append(ring)
    for A, B in zip(rings, rings[1:]):
        for k in range(K): bm.faces.new((A[k], A[(k + 1) % K], B[(k + 1) % K], B[k]))
    if bottom: bm.faces.new(rings[0])
    bm.faces.new(rings[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('c'); bm.to_mesh(me); bm.free(); o = add(me, m, smooth=True)
    if rot: turn(o, rot, pivot or (cx, cy, cz))
    return o
def finish(name, size, prefix='DEC', normal=False):
    low = min(v.co.z for o in PARTS for v in o.data.vertices)
    for m_ in bpy.data.materials:
        for n_ in (m_.node_tree.nodes if m_.use_nodes else ()):
            if n_.label == 'FLOOR': n_.inputs[1].default_value = 1e6 if low < -.02 else -.004
    keep = [o for o in PARTS if o.data.materials[0].name.endswith('_GLASS')]; body = [o for o in PARTS if o not in keep]
    bpy.ops.object.select_all(action='DESELECT')
    for k, (L_, _a) in enumerate(CLONE):
        any(q in keep for q in L_) and print('Error 되풀이 안에 유리가 있다', name)
        for q in L_: at = q.data.attributes.new('cl', 'INT', 'FACE'); at.data.foreach_set('value', [k + 1] * len(q.data.polygons))
    for o in body: o.select_set(True)
    bpy.context.view_layer.objects.active = body[0]; bpy.ops.object.join(); o = body[0]; o.name = o.data.name = 'SM_%s_%s' % (prefix, name)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.006, area_weight=.3, scale_to_bounds=False)
    dk = [DENSE.get(m.name, 1.) for m in o.data.materials]
    if any(q != 1 for q in dk):   # 사진 앞면은 아틀라스에서 더 크게
        bpy.ops.object.mode_set(mode='OBJECT'); uv = o.data.uv_layers.active.data
        for f in o.data.polygons:
            q = dk[f.material_index]
            if q != 1:
                for i in f.loop_indices: uv[i].uv = uv[i].uv * q
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(margin=.006 if not CLONE and all(q == 1 for q in dk) else .003); bpy.ops.object.mode_set(mode='OBJECT')
    imgs = []
    for kind in ('BC', 'MR') + (('N',) if normal else ()):
        sz = size // 2 if normal and kind == 'MR' else size; im = bpy.data.images.new('T_%s_%s_%s' % (prefix, name, kind), sz, sz); im.colorspace_settings.name = 'sRGB' if kind == 'BC' else 'Non-Color'; imgs.append(im)
        for m in o.data.materials:
            mm, em, bc, mr, df, out = MATS[m.name]; L = mm.node_tree.links; L.new(bc if kind == 'BC' else mr, em.inputs[0]); L.new((df if kind == 'N' else em).outputs[0], out.inputs[0]); t = mm.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; mm.node_tree.nodes.active = t; t.name = 'BAKE'
        bpy.ops.object.bake(type='NORMAL' if kind == 'N' else 'EMIT', margin=4, use_clear=True)
        for m in o.data.materials: T = MATS[m.name][0].node_tree.nodes; T.remove(T['BAKE'])
        im.pack()
    f = bpy.data.materials.new('MI_%s_%s' % (prefix, name)); f.use_nodes = True; N, L = f.node_tree.nodes, f.node_tree.links; b = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); f.use_backface_culling = True
    t = N.new('ShaderNodeTexImage'); t.image = imgs[0]; L.new(t.outputs[0], inp(b, 'Base Color')); q = N.new('ShaderNodeTexImage'); q.image = imgs[1]; s = N.new('ShaderNodeSeparateColor'); L.new(q.outputs[0], s.inputs[0]); L.new(s.outputs[1], inp(b, 'Roughness')); L.new(s.outputs[2], inp(b, 'Metallic'))
    if normal: q = N.new('ShaderNodeTexImage'); q.image = imgs[2]; nm = N.new('ShaderNodeNormalMap'); L.new(q.outputs[0], inp(nm, 'Color')); L.new(nm.outputs[0], inp(b, 'Normal'))
    o.data.materials.clear(); o.data.materials.append(f)
    for p in o.data.polygons: p.material_index = 0
    if CLONE:   # 구운 뒤에 되풀이 (UV 그대로)
        bm = bmesh.new(); bm.from_mesh(o.data); la = bm.faces.layers.int.get('cl'); G = [[f for f in bm.faces if f[la] == k + 1] for k in range(len(CLONE))]
        for g, (_l, at) in zip(G, CLONE):
            for M in copies(at): d = bmesh.ops.duplicate(bm, geom=g); bmesh.ops.transform(bm, matrix=M, verts=[q for q in d['geom'] if isinstance(q, bmesh.types.BMVert)])
        bm.to_mesh(o.data); bm.free(); o.data.attributes.remove(o.data.attributes['cl'])
    if keep:
        bpy.ops.object.select_all(action='DESELECT')
        for k in keep: k.select_set(True)
        o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.join()
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; p = OUT + o.name + '.glb'
    bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', use_selection=True, export_image_format='JPEG', export_jpeg_quality=82, export_yup=True, export_apply=True)
    v = [q.co for q in o.data.vertices]; dim = [max(q[i] for q in v) - min(q[i] for q in v) for i in range(3)]
    print('KIT', o.name, 'tris', sum(len(q.vertices) - 2 for q in o.data.polygons), 'mats', len(o.data.materials), 'w%.3f d%.3f h%.3f' % tuple(dim), 'min y %.3f z %.3f' % (min(q[2] for q in v), -max(q[1] for q in v)), 'KB', os.path.getsize(p) // 1024); return o
def glass_mat(prefix):
    GLASS = bpy.data.materials.new('MI_%s_GLASS' % prefix); GLASS.use_nodes = True; b = next(n for n in GLASS.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); inp(b, 'Base Color').default_value = (.70, .80, .80, 1); inp(b, 'Alpha').default_value = .13; inp(b, 'Roughness').default_value = .06
    try: GLASS.surface_render_method = 'BLENDED'
    except Exception: GLASS.blend_method = 'BLEND'
    return GLASS
def run_kit(KIT, prefix):   # -- <출력 폴더> [미리보기 앞이름 또는 -] [이름,이름] [fast]
    DONE = []; sc.cycles.samples = int(os.environ.get('KIT_SPP', 16)); FAST, LOOK = 'fast' in ARG[3:], 'look' in ARG[3:]   # look: 굽지 않고 재질을 바로 렌더해 본다
    for name, (fn, size) in KIT.items():
        if ONLY and name not in ONLY: continue
        PARTS.clear(); CLONE.clear(); fn()
        if FAST or LOOK:
            for L_, at in CLONE:
                for M in copies(at):
                    for q in L_: c = q.copy(); c.data = q.data.copy(); c.data.transform(M); sc.collection.objects.link(c); PARTS.append(c)
        if FAST or LOOK:   # 모양만 빨리 본다 (굽지 않고 합치기만)
            bpy.ops.object.select_all(action='DESELECT')
            for q in PARTS: q.select_set(True)
            bpy.context.view_layer.objects.active = PARTS[0]; bpy.ops.object.join(); o = PARTS[0]; v = [q.co for q in o.data.vertices]; print('KIT', name, 'tris', sum(len(q.vertices) - 2 for q in o.data.polygons), 'size', ['%.3f..%.3f' % (min(q[i] for q in v), max(q[i] for q in v)) for i in range(3)])
        else: o = finish(name, size, prefix, True)
        o.hide_render = True; DONE.append((name, o))
    if len(ARG) > 1 and ARG[1] != '-':   # 미리보기: 하나씩 정면 · 비스듬히
        w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True; next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND').inputs[1].default_value = .55; next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND').inputs[0].default_value = (.75, .78, .82, 1)
        me = bpy.data.meshes.new('g'); me.from_pydata([P(*p) for p in ((-9, 0, 9), (9, 0, 9), (9, 0, -9), (-9, 0, -9))], [], [(0, 1, 2, 3)]); gm = bpy.data.materials.new('g'); gm.use_nodes = True; inp(next(n for n in gm.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), 'Base Color').default_value = (.30, .30, .28, 1); me.materials.append(gm); gob = bpy.data.objects.new('g', me); sc.collection.objects.link(gob)
        ar = bpy.data.lights.new('A', 'AREA'); ar.size = 1.5; ao = bpy.data.objects.new('A', ar); sc.collection.objects.link(ao); cam = bpy.data.cameras.new('C'); cam.lens = 45; co = bpy.data.objects.new('C', cam); sc.collection.objects.link(co); sc.camera = co
        sc.cycles.samples = 32; sc.cycles.use_denoising = True
        if FAST: sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'MATERIAL'; sc.display.shading.show_cavity = True; sc.display.shading.show_shadows = True; sc.view_settings.view_transform = 'Standard'; sc.view_settings.exposure = 1.0
        sc.render.resolution_x, sc.render.resolution_y = 640, 560
        if LOOK:
            for m, em, bc, mr, df, out in MATS.values():
                N, L = m.node_tree.nodes, m.node_tree.links; b = N.new('ShaderNodeBsdfPrincipled'); se = N.new('ShaderNodeSeparateColor'); L.new(mr, se.inputs[0]); L.new(bc, inp(b, 'Base Color')); L.new(se.outputs[1], inp(b, 'Roughness')); L.new(se.outputs[2], inp(b, 'Metallic')); src = inp(df, 'Normal').links; src and L.new(src[0].from_socket, inp(b, 'Normal')); L.new(b.outputs[0], out.inputs[0])
        for n, o in DONE:
            o.hide_render = False; v = [q.co for q in o.data.vertices]; lo = [min(q[i] for q in v) for i in range(3)]; hi = [max(q[i] for q in v) for i in range(3)]; c = Vector([(a + b) / 2 for a, b in zip(lo, hi)]); r = (Vector(hi) - Vector(lo)).length
            ao.location = c + Vector((-.7, -.8, 1.3)) * r; ao.rotation_euler = (c - ao.location).to_track_quat('-Z', 'Y').to_euler(); ar.size = r * .6; ar.energy = 38 * r * r; o.location.z = 0; gob.location.z = min(0, lo[2])   # 벽에 거는 것(높이 0 아래)도 바닥에 묻히지 않게
            for t, d in (('', (.55, -.95, .55)), ('_b', (-.75, .9, .45)))[:2 if FAST else 1]: co.location = c + Vector(d).normalized() * r * 1.55; co.rotation_euler = (c - co.location).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = ARG[1] + '_%s%s.png' % (n, t); bpy.ops.render.render(write_still=True)
            o.hide_render = True
