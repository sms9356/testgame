# 이음매 없는(타일) 절차적 텍스처 굽기: 4D 노이즈를 토러스로 감아 u, v 양쪽이 이어지게 한 뒤 Emission 으로 굽는다
# blender -b --factory-startup --python texbake.py -- <outdir> [names,...]
import bpy, sys, math, os
import numpy as np
argv = sys.argv[sys.argv.index('--') + 1:]
OUT = argv[0]; ONLY = argv[1].split(',') if len(argv) > 1 else None
RES = 512
os.makedirs(OUT, exist_ok=True)

sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.samples = 4; sc.cycles.device = 'CPU'
sc.render.bake.margin = 0
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
bpy.ops.mesh.primitive_plane_add(size=1)
PL = bpy.context.active_object

def sock(sockets, ident):
    for s in sockets:
        if s.identifier == ident: return s
    raise KeyError(ident)

class T:
    def __init__(s, name):
        s.mat = bpy.data.materials.new(name); s.mat.use_nodes = True
        s.nt = s.mat.node_tree; s.N = s.nt.nodes; s.L = s.nt.links
        for n in list(s.N): s.N.remove(n)
        s.out = s.N.new('ShaderNodeOutputMaterial'); s.em = s.N.new('ShaderNodeEmission')
        s.L.new(sock(s.em.outputs, 'Emission'), sock(s.out.inputs, 'Surface'))
        tc = s.N.new('ShaderNodeTexCoord'); sp = s.N.new('ShaderNodeSeparateXYZ')
        s.L.new(sock(tc.outputs, 'UV'), sock(sp.inputs, 'Vector'))
        s.u = sock(sp.outputs, 'X'); s.v = sock(sp.outputs, 'Y')
    def link(s, a, b): s.L.new(a, b)
    def math(s, op, a, b=None, c=None):
        n = s.N.new('ShaderNodeMath'); n.operation = op
        for i, x in enumerate([a, b, c]):
            if x is None: continue
            if isinstance(x, (int, float)): n.inputs[i].default_value = x
            else: s.L.new(x, n.inputs[i])
        return n.outputs[0]
    def torus(s, R, ox=0., oy=0., fu=1, fv=1):
        a = s.math('MULTIPLY', s.u, 2 * math.pi * fu); b = s.math('MULTIPLY', s.v, 2 * math.pi * fv)
        x = s.math('ADD', s.math('MULTIPLY', s.math('COSINE', a), R), ox); y = s.math('MULTIPLY', s.math('SINE', a), R)
        z = s.math('ADD', s.math('MULTIPLY', s.math('COSINE', b), R), oy); w = s.math('MULTIPLY', s.math('SINE', b), R)
        cm = s.N.new('ShaderNodeCombineXYZ')
        s.L.new(x, sock(cm.inputs, 'X')); s.L.new(y, sock(cm.inputs, 'Y')); s.L.new(z, sock(cm.inputs, 'Z'))
        return cm.outputs[0], w
    def noise(s, R, detail=4., rough=.5, ox=0., oy=0., fu=1, fv=1, dist=0.):
        vec, w = s.torus(R, ox, oy, fu, fv); n = s.N.new('ShaderNodeTexNoise'); n.noise_dimensions = '4D'
        s.L.new(vec, sock(n.inputs, 'Vector')); s.L.new(w, sock(n.inputs, 'W'))
        sock(n.inputs, 'Scale').default_value = 1.; sock(n.inputs, 'Detail').default_value = detail
        sock(n.inputs, 'Roughness').default_value = rough; sock(n.inputs, 'Distortion').default_value = dist
        return sock(n.outputs, 'Fac')
    def voronoi(s, R, feature='F1', ox=0., oy=0., rand=1.):
        vec, w = s.torus(R, ox, oy); n = s.N.new('ShaderNodeTexVoronoi'); n.voronoi_dimensions = '4D'; n.feature = feature
        s.L.new(vec, sock(n.inputs, 'Vector')); s.L.new(w, sock(n.inputs, 'W'))
        sock(n.inputs, 'Scale').default_value = 1.; sock(n.inputs, 'Randomness').default_value = rand
        col = sock(n.outputs, 'Color') if feature != 'DISTANCE_TO_EDGE' else None
        return sock(n.outputs, 'Distance'), col
    def ramp(s, fac, stops):
        n = s.N.new('ShaderNodeValToRGB'); el = n.color_ramp.elements
        while len(el) > 1: el.remove(el[-1])
        el[0].position = stops[0][0]; el[0].color = (*stops[0][1], 1)
        for p, c in stops[1:]: e = el.new(p); e.color = (*c, 1)
        s.L.new(fac, sock(n.inputs, 'Fac')); return sock(n.outputs, 'Color')
    def mix(s, fac, a, b, blend='MIX'):
        n = s.N.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = blend
        s.L.new(fac, n.inputs[0]) if not isinstance(fac, float) else setattr(n.inputs[0], 'default_value', fac)
        ia = [i for i in n.inputs if i.identifier == 'A_Color'][0]; ib = [i for i in n.inputs if i.identifier == 'B_Color'][0]
        for so, x in ((ia, a), (ib, b)):
            if isinstance(x, tuple): so.default_value = (*x, 1)
            else: s.L.new(x, so)
        return [o for o in n.outputs if o.identifier == 'Result_Color'][0]
    def gray(s, f): return f   # float → emission colour (자동 변환)
    def bake(s, socket, fname, data=False):
        s.L.new(socket, sock(s.em.inputs, 'Color'))
        img = bpy.data.images.new(fname, RES, RES, alpha=False, float_buffer=True)
        if data: img.colorspace_settings.name = 'Non-Color'
        tn = s.N.new('ShaderNodeTexImage'); tn.image = img; s.N.active = tn
        PL.data.materials.clear(); PL.data.materials.append(s.mat)
        bpy.ops.object.select_all(action='DESELECT'); PL.select_set(True); bpy.context.view_layer.objects.active = PL
        bpy.ops.object.bake(type='EMIT', margin=0)
        a = np.array(img.pixels[:], dtype=np.float32).reshape(RES, RES, 4)[:, :, :3]
        s.N.remove(tn); return a

def save(arr, fname, srgb=True):
    a = np.clip(arr, 0, 1)
    if srgb: a = np.where(a <= .0031308, a * 12.92, 1.055 * np.power(a, 1 / 2.4) - .055)
    img = bpy.data.images.new(fname + '_o', RES, RES, alpha=False)
    img.colorspace_settings.name = 'Non-Color'
    px = np.ones((RES, RES, 4), np.float32); px[:, :, :3] = a; img.pixels[:] = px.ravel()
    img.filepath_raw = os.path.join(OUT, fname + '.png'); img.file_format = 'PNG'; img.save()
    print('saved', fname, 'mean', a.mean(axis=(0, 1)).round(3))

def normal_from(h, strength):
    h = h[:, :, 0]
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * strength; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * strength
    n = np.dstack([-dx, -dy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    return n * .5 + .5   # OpenGL(+Y up, 픽셀 행 0 = 아래 — Blender 이미지 좌표 그대로)

J = {}
def want(n): return ONLY is None or n in ONLY

# 1) 소품 표면 닳음 (정점 색에 곱하는 회색 · 평균 약 .9) — 삼면 투영으로 잡동사니 · 관목 바탕에 쓴다
if want('wear'):
    t = T('wear')
    big = t.noise(2.0, 3, .5); fine = t.noise(14., 6, .62, 3., 1.); spk, _ = t.voronoi(22., 'F1', 7., 2.)
    base = t.math('ADD', .80, t.math('MULTIPLY', big, .2))
    base = t.math('ADD', base, t.math('MULTIPLY', t.math('SUBTRACT', fine, .5), .14))
    dirt = t.math('LESS_THAN', spk, .06)
    col = t.math('SUBTRACT', base, t.math('MULTIPLY', dirt, .18))
    c = t.bake(col, 'wear_c', True)
    h = t.bake(t.math('ADD', t.math('MULTIPLY', fine, .7), t.math('MULTIPLY', big, .3)), 'wear_h', True)
    save(c, 'detail_wear_map', srgb=False); save(normal_from(h, 2.2), 'detail_wear_normal', srgb=False)

# 2) 화분 테라코타 (u 둘레 · v 높이 — 물레 자국은 v 방향 줄무늬)
if want('pot'):
    t = T('pot')
    n1 = t.noise(3., 5, .55); n2 = t.noise(18., 4, .6, 5., 2.)
    rings = t.math('SINE', t.math('MULTIPLY', t.v, 2 * math.pi * 24))
    clay = t.ramp(t.math('ADD', t.math('MULTIPLY', n1, .8), t.math('MULTIPLY', n2, .25)), [(.3, (.32, .12, .055)), (.55, (.45, .19, .09)), (.75, (.52, .24, .12))])
    eff = t.noise(4., 6, .7, 9., 4.)
    effm = t.math('MULTIPLY', t.math('GREATER_THAN', eff, .62), .55)
    col = t.mix(effm, clay, (.56, .48, .40))
    c = t.bake(col, 'pot_c')
    h = t.bake(t.math('ADD', t.math('MULTIPLY', rings, .12), t.math('MULTIPLY', n2, .6)), 'pot_h', True)
    save(c, 'veg_pot_map'); save(normal_from(h, 3.), 'veg_pot_normal', srgb=False)

# 3) 화분 흙 (어두운 흙 + 자갈 + 펄라이트 흰 알갱이)
if want('soil'):
    t = T('soil')
    n1 = t.noise(5., 6, .65)
    soil = t.ramp(n1, [(.3, (.035, .022, .014)), (.7, (.075, .05, .03))])
    pd, pc = t.voronoi(9., 'F1', 2., 6.)
    peb = t.math('LESS_THAN', pd, .32)
    bw = t.N.new('ShaderNodeRGBToBW'); t.link(pc, bw.inputs[0])
    stone = t.ramp(bw.outputs[0], [(0., (.07, .06, .05)), (1., (.22, .19, .15))])
    col = t.mix(peb, soil, stone)
    wd, _ = t.voronoi(26., 'F1', 11., 3.)
    perl = t.math('LESS_THAN', wd, .09)
    col = t.mix(perl, col, (.62, .6, .55))
    c = t.bake(col, 'soil_c')
    hh = t.math('ADD', t.math('MULTIPLY', t.math('SUBTRACT', 1., t.math('MULTIPLY', pd, 2.5)), t.math('MULTIPLY', peb, .8)), t.math('MULTIPLY', n1, .5))
    h = t.bake(hh, 'soil_h', True)
    save(c, 'veg_soil_map'); save(normal_from(h, 2.), 'veg_soil_normal', srgb=False)

# 4) 관목 속(잎 사이로 보이는 어두운 잎 덩어리) — 잎 모양 칸 + 칸마다 색 차이 + 가장자리 그늘
if want('core'):
    t = T('core')
    d, cc = t.voronoi(10., 'F1', 4., 8.)
    e, _ = t.voronoi(10., 'DISTANCE_TO_EDGE', 4., 8.)
    vary = t.mix(.35, cc, (.5, .5, .5))
    leaf = t.ramp(t.math('ADD', t.math('MULTIPLY', d, .3), .35), [(.3, (.05, .09, .035)), (.6, (.11, .17, .07))])
    leaf = t.mix(.25, leaf, vary, 'MULTIPLY')
    edge = t.math('SUBTRACT', 1., t.math('MULTIPLY', t.math('LESS_THAN', e, .06), .75))
    gap = t.noise(3., 3, .5, 6., 6.)
    col = t.mix(t.math('MULTIPLY', t.math('GREATER_THAN', gap, .64), .8), leaf, (.012, .018, .01))
    col = t.mix(1., col, t.ramp(edge, [(0, (.25, .25, .25)), (1, (1, 1, 1))]), 'MULTIPLY')
    c = t.bake(col, 'core_c')
    h = t.bake(t.math('SUBTRACT', t.math('MINIMUM', t.math('MULTIPLY', e, 4.), 1.), t.math('MULTIPLY', gap, .3)), 'core_h', True)
    save(c, 'veg_core_map'); save(normal_from(h, 2.5), 'veg_core_normal', srgb=False)
print('BAKE DONE')
