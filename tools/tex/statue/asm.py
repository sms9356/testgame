# 동상 + 받침 모으기 → SM_OUT_<이름>.glb (가까운 것 + 먼 것 _L)
#   blender -b --factory-startup -P asm.py -- <작업 폴더> <이름> <결과 폴더> <돌 그림 폴더>
import bpy, bmesh, sys, os, math, random, numpy as np
A = sys.argv[sys.argv.index('--') + 1:]; W, n, OUT, TX = A[:4]; UP = n.upper(); bpy.ops.wm.open_mainfile(filepath=f'{W}/{n}_low.blend'); R = random.Random(8); sc = bpy.context.scene
def image(p, nc): im = bpy.data.images.load(p); im.colorspace_settings.name = 'Non-Color' if nc else 'sRGB'; im.name = os.path.basename(p)[:-4]; return im
def mat(name, pre, d, vc):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = next(q for q in nt.nodes if q.type == 'BSDF_PRINCIPLED'); L = nt.links.new
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = image(f'{d}/{pre}_BC.png', 0)
    if vc: v = nt.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'Color'; x = nt.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; L(t.outputs[0], x.inputs[6]); L(v.outputs[0], x.inputs[7]); L(x.outputs[2], b.inputs['Base Color'])
    else: L(t.outputs[0], b.inputs['Base Color'])
    q = nt.nodes.new('ShaderNodeTexImage'); q.image = image(f'{d}/{pre}_N.png', 1); k = nt.nodes.new('ShaderNodeNormalMap'); L(q.outputs[0], k.inputs['Color']); L(k.outputs[0], b.inputs['Normal'])
    o = nt.nodes.new('ShaderNodeTexImage'); o.image = image(f'{d}/{pre}_ORM.png', 1); s = nt.nodes.new('ShaderNodeSeparateColor'); L(o.outputs[0], s.inputs[0]); L(s.outputs[1], b.inputs['Roughness']); L(s.outputs[2], b.inputs['Metallic'])
    g = bpy.data.node_groups.get('glTF Material Output') or bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree')
    if 'Occlusion' not in [i.name for i in g.interface.items_tree]: g.interface.new_socket('Occlusion', in_out='INPUT', socket_type='NodeSocketFloat')
    z = nt.nodes.new('ShaderNodeGroup'); z.node_tree = g; L(s.outputs[0], z.inputs['Occlusion']); m.use_backface_culling = True; return m
# ── 받침: 네모 고리를 아래에서 위로 쌓는다. 띠 = ([(반 너비 x, 반 너비 z, 높이)…], 이음매 {면: [자리…]}, 칸 크기). 좌표 y 위
SMO = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (x - a) / (b - a))))
def nz(x, s, sd=0):
    def v(i): return random.Random(i * 7919 + sd * 104729).uniform(-1, 1)
    x = x / s; i = math.floor(x); f = x - i; f = f * f * (3 - 2 * f); return v(i) * (1 - f) + v(i + 1) * f
class Ped:
    def __init__(s, tile, dirt): s.V, s.F, s.U, s.C, s.tile, s.dirt = [], [], [], [], tile, dirt
    def face(s, pts, cols, ofs=(0, 0)):
        a, b, c = np.array(pts[0]), np.array(pts[1]), np.array(pts[2]); N = np.cross(b - a, c - a); N = N / max(np.linalg.norm(N), 1e-9); i = len(s.V); s.V += [tuple(p) for p in pts]; s.F.append(tuple(range(i, i + len(pts)))); ax = int(np.argmax(np.abs(N) * [1, 1.02, 1]))
        for p, j in zip(pts, cols): u = (p[2] * (-1 if N[0] > 0 else 1), p[1]) if ax == 0 else (p[0], -p[2]) if ax == 1 else (p[0] * (1 if N[2] > 0 else -1), p[1]); s.U.append(((u[0] + ofs[0]) / s.tile, (u[1] + ofs[1]) / s.tile)); s.C.append(s.dirt(p, N, j))
    def ring(s, prof, joints=None, cell=.2, bev=.007, stone=0):
        for sd in range(4):
            js = (joints or {}).get(sd, []) if isinstance(joints, dict) else (joints or [])
            for (hx0, hz0, y0), (hx1, hz1, y1) in zip(prof, prof[1:]):
                w0, w1 = (hx0, hx1) if sd in (0, 2) else (hz0, hz1); d0, d1 = (hz0, hz1) if sd in (0, 2) else (hx0, hx1); lim = max(w0, w1); cols = [(-1, 0, 0)]
                cut = sorted([-lim] + [q for q in js if abs(q) < lim - .03] + [lim]); seg = []
                for a, b in zip(cut, cut[1:]):
                    m = max(1, round((b - a) / cell)); seg.append([a + (b - a) * k / m for k in range(m + 1)])
                cs = []   # (u, 파임, 이음매?, 돌 번호)
                for k, q in enumerate(seg):
                    for i, u in enumerate(q):
                        if i == 0 and k: cs.append((u + .0045, 0, 0, k))
                        elif i == 0: cs.append((-9, 0, 0, k))
                        elif i == len(q) - 1 and k < len(seg) - 1: cs += [(u - .0045, 0, 0, k), (u, .006, 1, k)]
                        elif i == len(q) - 1: cs.append((9, 0, 0, k))
                        else: cs.append((u, 0, 0, k))
                def at(c, w, d, y):
                    u = max(-w + bev, min(w - bev, c[0])) if abs(c[0]) < 9 else math.copysign(w - bev, c[0]); z = d - c[1]; return {0: (u, y, z), 1: (z, y, -u), 2: (-u, y, -z), 3: (-z, y, u)}[sd]
                for c, e in zip(cs, cs[1:]):
                    kk = e[3] if c[2] else c[3]; o = (R.Random(f'{stone}{sd}{kk}').uniform(0, 3), R.Random(f'{stone}{sd}{kk}b').uniform(0, 3)) if 0 else ((stone * 1.37 + sd * .71 + kk * .93) % 3, (stone * .61 + sd * .37 + kk * 1.31) % 3); s.face([at(c, w0, d0, y0), at(e, w0, d0, y0), at(e, w1, d1, y1), at(c, w1, d1, y1)], [(c[2], stone * 40 + sd * 7 + kk), (e[2], stone * 40 + sd * 7 + kk)] + [(e[2], stone * 40 + sd * 7 + kk), (c[2], stone * 40 + sd * 7 + kk)], o)
                # 모서리 깎임
                a0, a1 = at((9, 0), w0, d0, y0), at((9, 0), w1, d1, y1); nx = {0: lambda w, d, y: (d, y, w - bev), 1: lambda w, d, y: (w - bev, y, -d), 2: lambda w, d, y: (-d, y, -(w - bev)), 3: lambda w, d, y: (-(w - bev), y, d)}[sd]
                W0, D0, W1, D1 = (hz0, hx0, hz1, hx1) if sd in (0, 2) else (hx0, hz0, hx1, hz1); b0, b1 = nx(W0, D0, y0), nx(W1, D1, y1); j = (0, stone * 40 + sd * 7); s.face([a0, b0, b1, a1], [j] * 4)
    def top(s, hx, hz, y, k=6, bev=.007):
        g = [[(-hx + 2 * hx * i / k, y, -hz + 2 * hz * j / k) for i in range(k + 1)] for j in range(k + 1)]
        for j in range(k):
            for i in range(k): s.face([g[j][i], g[j + 1][i], g[j + 1][i + 1], g[j][i + 1]], [(0, 999)] * 4)
    def build(s, name, m):
        me = bpy.data.meshes.new(name); me.from_pydata([(x, -z, y) for x, y, z in s.V], [], s.F); u = me.uv_layers.new(name='UVMap').data; c = me.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER').data
        for l in me.loops: u[l.index].uv = s.U[l.vertex_index]; c[l.index].color = (*s.C[l.vertex_index], 1)
        o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.materials.append(m); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-4); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-5); bm.to_mesh(me); bm.free(); me.color_attributes.active_color_index = 0; bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(50)); return o
def prof(*p): return [(q[0], q[0], q[1]) if len(q) == 2 else q for q in p]
def dirt_granite(foot, ledges):
    def f(p, N, j):
        x, y, z = p; q = random.Random(j[1]).uniform(-1, 1); c = np.array([1., .99, .97]) * (1 + .05 * q); t = x if abs(N[2]) >= abs(N[0]) else z
        if N[1] < .5:
            for ly, ln in ledges:   # 갓돌 · 턱 밑 빗물 자국
                if y < ly: s_ = max(0, nz(t + ly, .045, 3) * .6 + nz(t, .16, 5) * .7) * math.exp(-(ly - y) / ln); c = c * (1 - .42 * s_) * np.array([1, .985, .94])
        else: c = c * (.93 + .06 * nz(x * 1.1 + z * .7, .13, 6)); 
        g = SMO(.14, 0, y - foot); c = c * (1 - g * np.array([.26, .33, .45]) * (.75 + .25 * nz(t, .07, 9)))
        ms = max(0, nz(t, .11, 11) + .1) * SMO(.05, 0, y - foot); c = c * (1 - ms * np.array([.30, .10, .42]))
        if j[0]: c = c * np.array([.50, .48, .44])
        if N[1] < -.3: c = c * .62
        return tuple(np.clip(c, .05, 1))
    return f
low = [o for o in bpy.data.objects if o.name.startswith('L_')]; mb = mat(f'MI_OUT_{UP}', n, W, False); pl = None
if n == 'girl':
    BH = .8; gm = mat('MI_OUT_Pebble', 'pebble', TX, True)
    def dg(p, N, j):
        x, y, z = p; t = x if abs(N[2]) >= abs(N[0]) else z; c = np.array([1., .985, .95]) * (1 + .05 * nz(t * 1.3 + y, .13, 2)); lead = z > 0 and abs(N[2]) > .7 and abs(x) < .11 and y < .52
        if N[1] < .5: s_ = max(0, nz(t, .07, 3) * .8 + nz(t, .2, 5) * .7) * SMO(-.25, .62, y - .15); c = c * (1 - .62 * s_ * np.array([1, 1.02, 1.12])); c = c * (1.22 if lead else 1.06)
        else: c = c * (.82 + .10 * nz(x + 2 * z, .1, 6)); e = max(abs(x) - .17, 0); c = c * np.array([.93, 1.0, .82]) if nz(x * 2 + z, .09, 7) > .1 else c
        g = SMO(.16, 0, y); c = c * (1 - g * np.array([.30, .30, .46]) * (.8 + .3 * nz(t, .06, 9))); ms = max(0, nz(t, .08, 11) + .2) * SMO(.09, 0, y); c = c * (1 - ms * np.array([.36, .10, .5])); return tuple(np.clip(c, .05, 1.0))
    q = Ped(.5, dg); hx, hz = .31, .33; e = .014; ys = [0, .08, .18, .30, .44, .58, .70, .8 - e]; J = random.Random(3); q.ring([(hx - .003 + J.uniform(-.002, .002), hz - .003 + J.uniform(-.002, .002), y) for y in ys] + [(hx - .005, hz - .005, .8 - .004), (hx - e, hz - e, .8)], cell=.075, bev=.014); q.top(hx - e, hz - e, .8, 6); ped = q.build('PED', gm); plate = dict(w=.2, h=.09, y=.565, z=hz - .003, d=.006)
else:
    gm = mat('MI_OUT_Granite', 'granite', TX, True)
    if n == 'sejong':
        BH = 1.4; b = .010; q = Ped(.6, dirt_granite(0, [(.16, .05), (.34, .05), (.52, .05), (1.24, .22), (1.40, .06)])); st = [(1.2, 0, .16), (1.0, .16, .34), (.83, .34, .52)]
        for k, (h, y0, y1) in enumerate(st): nx = (st + [(.67, 0, 0)])[k + 1][0]; q.ring(prof((h, y0), (h, y1 - b), (h - b, y1), (nx - .01, y1)), {0: [-h / 3, h / 3], 1: [0], 2: [-h / 3, h / 3], 3: [0]} if k % 2 == 0 else {0: [0], 1: [-h / 2.6, h / 2.6], 2: [0], 3: [-h / 2.6, h / 2.6]}, cell=.55, stone=k)
        q.ring(prof((.70, .52), (.70, .600), (.692, .612), (.67, .640)), {0: [0], 1: [0], 2: [0], 3: [0]}, cell=.45, stone=4); q.ring(prof((.67, .640), (.67, .80), (.67, 1.0), (.67, 1.16), (.678, 1.172), (.70, 1.215), (.70, 1.24)), {0: [-.48, .48], 1: [-.22], 2: [-.48, .48], 3: [.22]}, cell=.33, stone=5); q.ring(prof((.722, 1.24), (.73, 1.25), (.73, 1.386), (.718, 1.4)), {0: [0], 1: [], 2: [0], 3: []}, cell=.3, stone=6); q.top(.718, .718, 1.4, 5); plate = dict(w=.62, h=.30, y=.89, z=.67, d=.018)
    else:
        BH = 1.7; b = .008; q = Ped(.6, dirt_granite(0, [(1.5, .20), (1.70, .05), (.20, .04)])); q.ring(prof((.57, 0), (.57, .125), (.562, .134), (.50, .182), (.47, .2), (.462, .2)), {0: [.0], 1: [-.2, .2], 2: [0], 3: [-.2, .2]}, cell=.6, stone=0); n_ = 5; hh = 1.3 / n_
        for k in range(n_): y0 = .2 + hh * k; y1 = y0 + hh; g = .0045; q.ring(prof((.454, y0), (.46, y0 + g), (.46, y0 + hh * .5), (.46, y1 - g), (.454, y1)), {s_: ([-.15 + .02 * s_] if (k + s_) % 2 else [-.29, .17]) for s_ in range(4)}, cell=.62, stone=2 + k)
        q.ring(prof((.46, 1.5), (.476, 1.508), (.480, 1.535), (.512, 1.552), (.520, 1.575), (.552, 1.592), (.56, 1.60), (.56, 1.645), (.552, 1.653), (.47, 1.656), (.468, 1.660), (.468, 1.692), (.460, 1.70)), {0: [0], 1: [.12], 2: [0], 3: [-.12]}, cell=.6, stone=9); q.top(.46, .46, 1.7, 3); plate = dict(w=.58, h=.34, y=1.15, z=.46, d=.02)
    ped = q.build('PED', gm)
# ── 명판: 빈 판 + 테두리 (글은 게임이 얇은 판에 그려 얹는다)
def plate_obj(p, m, uvrect=None, col=(1, 1, 1)):
    w, h, d, z = p['w'] / 2, p['h'] / 2, p['d'], p['z']; f = min(.012, h * .12); rows = [(w, h, z - .004), (w, h, z + d - .003), (w - .003, h - .003, z + d), (w - f, h - f, z + d), (w - f - .002, h - f - .002, z + d - .003)]; V, F = [], []
    for a, b_, z_ in rows: V += [(-a, -b_, z_), (a, -b_, z_), (a, b_, z_), (-a, b_, z_)]
    for k in range(len(rows) - 1):
        for i in range(4): j = (i + 1) % 4; F.append((k * 4 + i, k * 4 + j, k * 4 + 4 + j, k * 4 + 4 + i))
    F.append(tuple(range(len(V) - 4, len(V)))); me = bpy.data.meshes.new('PLATE'); me.from_pydata([(x, -zz, y + p['y']) for x, y, zz in V], [], F); u = me.uv_layers.new(name='UVMap').data; c = me.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER').data; r = uvrect or (0, 0, .4, .2)
    for l in me.loops: x, y, _ = V[l.vertex_index]; u[l.index].uv = (r[0] + (x / w * .5 + .5) * (r[2] - r[0]), r[1] + (y / h * .5 + .5) * (r[3] - r[1])); c[l.index].color = (*col, 1)
    o = bpy.data.objects.new('PLATE', me); sc.collection.objects.link(o); me.materials.append(m); return o
pl = plate_obj(plate, mb, (.004, .004, .203, .092))
HT = dict(sejong=1.5, admiral=1.9).get(n); SC = HT / max(v.co.z for o in low for v in o.data.vertices) if HT else 1.
for o in low: o.data.materials.clear(); o.data.materials.append(mb); o.scale = (SC,) * 3; o.location.z = BH; o.data.uv_layers.active.name = 'UVMap'
if n == 'sejong':   # 옷자락 · 신을 밑판에 붙인다 (틈으로 빛이 새지 않게)
    top = max(v.co.z for o in low if o.name.startswith('L_plate') for v in o.data.vertices)
    for o in low:
        if o.name[2:].split('.')[0] in ('cloth', 'shoes'):
            print('밑판', round(top, 4), o.name, round(min(v.co.z for v in o.data.vertices), 4))
            for v in o.data.vertices: h = v.co.z - top; v.co.z -= .016 * max(0, min(1, (.06 - h) / .035)) if h > -.004 else 0
if n == 'girl':   # 뒷목 깃 가장자리의 뜯긴 듯한 각을 고른다
    for o in low:
        if o.name[2:].split('.')[0] == 'cloth':
            bm = bmesh.new(); bm.from_mesh(o.data); Q = [v for v in bm.verts if v.co.z > .742 and abs(v.co.x) < .10 and v.co.y > .085]; print('깃 점', len(Q))
            for k_ in range(6): bmesh.ops.smooth_vert(bm, verts=Q, factor=-.52 if k_ % 2 else .5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
            bm.to_mesh(o.data); bm.free()
def join(L, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in L: o.select_set(True)
    bpy.context.view_layer.objects.active = L[0]; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(L) > 1: bpy.ops.object.join()
    L[0].name = name; L[0].data.name = name; return L[0]
def dup(o): q = o.copy(); q.data = o.data.copy(); sc.collection.objects.link(q); return q
def dec(o, cnt):
    k = len([1 for p in o.data.polygons for _ in range(len(p.vertices) - 2)]); bpy.context.view_layer.objects.active = o; m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, cnt / k); bpy.ops.object.modifier_apply(modifier='d')
for o in low: 
    if not o.data.color_attributes: c = o.data.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER'); c.data.foreach_set('color', np.ones(len(o.data.loops) * 4, np.float32))
tri = lambda o: sum(len(p.vertices) - 2 for p in o.data.polygons)
# 먼 것: 부분마다 따로 줄인다 (밑판은 그대로 · 얼굴 · 투구 꼭대기 · 칼은 덜 줄임), 받침은 잔칸 없이 새로 쌓는다
def far_ped():
    q = Ped(ped_.tile, ped_.dirt); z = dict(cell=99, bev=.012)
    if n == 'girl': q.ring(prof((.308, .326, 0), (.308, .326, .16), (.308, .326, .44), (.308, .326, .79), (.297, .317, .8)), **z);q.top(.297, .317, .8, 2); return q
    if n == 'sejong':
        for k, (h, y0, y1, nx) in enumerate([(1.2, 0, .16, .98), (1., .16, .34, .81), (.83, .34, .52, .66)]): q.ring(prof((h, y0), (h, y1), (nx, y1)), {0: [-h / 3, h / 3], 2: [-h / 3, h / 3]} if k % 2 == 0 else {0: [0], 2: [0]}, stone=k, **z)
        q.ring(prof((.70, .52), (.70, .605), (.67, .635), (.67, 1.17), (.70, 1.215), (.70, 1.24)), stone=4, **z); q.ring(prof((.73, 1.24), (.73, 1.39), (.718, 1.4)), {0: [0], 2: [0]}, stone=6, **z); q.top(.718, .718, 1.4, 2); return q
    q.ring(prof((.57, 0), (.57, .13), (.50, .182), (.455, .2)), stone=0, **z); hh = .26
    for k in range(5): q.ring(prof((.458, .2 + hh * k), (.458, .2 + hh * (k + 1))), {s_: ([-.15 + .02 * s_] if (k + s_) % 2 else [.17]) for s_ in range(4)}, stone=2 + k, **z)
    q.ring(prof((.458, 1.5), (.48, 1.53), (.516, 1.56), (.56, 1.60), (.56, 1.65), (.468, 1.657), (.468, 1.692), (.46, 1.7)), stone=9, **z); q.top(.46, .46, 1.7, 2); return q
ped_ = q; pedL = far_ped().build('PEDL', gm); WT = dict(plate=9, finial=2.2, wings=2., head=1.7, helmet=1.35, sword=1.4, beard=.9, handL=1.1, handR=1.1); FL = [(dup(o), WT.get(o.name[2:].split('.')[0], 1.)) for o in low]; bud = (2225 if n == 'admiral' else 2430) - tri(pedL) - tri(pl); lo, hi = 0, 1
for _ in range(30): k = (lo + hi) / 2; lo, hi = (k, hi) if sum(min(1, k * w) * tri(o) for o, w in FL) < bud else (lo, k)
for o, w in FL:
    if lo * w < 1: dec(o, lo * w * tri(o))
print('먼 받침', tri(pedL), '줄임', round(lo, 3)); figL = join([o for o, _ in FL], 'FIGL'); fig = join(low, 'FIG'); plL = dup(pl)
for o in (figL,): print('먼 상', tri(o))
near = join([fig, ped, pl], f'SM_OUT_{UP}'); far = join([figL, pedL, plL], f'SM_OUT_{UP}_L')
open(f'{W}/{n}_asm.txt', 'w', encoding='utf8').write(str([(o.name, sum(len(p.vertices) - 2 for p in o.data.polygons), [round(v, 3) for v in o.dimensions]) for o in (near, far)]))
for o in (near, far): print(o.name, sum(len(p.vertices) - 2 for p in o.data.polygons), '삼각형', [round(v, 3) for v in o.dimensions], [m.name for m in o.data.materials])
bpy.ops.object.select_all(action='DESELECT'); near.select_set(True); far.select_set(True); bpy.ops.export_scene.gltf(filepath=f'{OUT}/SM_OUT_{UP}.glb', export_format='GLB', use_selection=True, export_yup=True, export_image_format='AUTO', export_tangents=False, export_apply=True, export_normals=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True); print('저장', os.path.getsize(f'{OUT}/SM_OUT_{UP}.glb') // 1024, 'KB')
