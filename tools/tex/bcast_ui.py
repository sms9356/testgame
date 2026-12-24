# 방송 장비 화면(bcastUI.js)의 그림: 랙 모델과 같은 앞판(bcast_kit.unit)을 정면에서 직교로 찍는다 → assets/img/bc_console.webp
#   blender -b --factory-startup --python tools/tex/bcast_ui.py -- <임시 폴더> - "" look   →   python tools/tex/bcast_ui.py pack <임시 폴더>   (배치는 bcastUI.js 의 ATLAS 와 같다 · 글씨 없음)
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); F0, F1 = 3.0, 1.6   # px/mm : 셀렉터 줄 · 나머지
COLS = [['MON', 'TIM', 'CHM', 'PRE', 'TUN', 'EXC'], ['DCK', 'PAM', 'PDS']]; SIDE = (200, 293.4)   # 옆 조작판 (mm)
if 'pack' in sys.argv:
    from PIL import Image, ImageEnhance
    D = sys.argv[sys.argv.index('pack') + 1]; A = Image.new('RGBA', (1864, 776), (0, 0, 0, 0))
    for n, x, y in (('sel', 0, 0), ('cap', 1456, 0), ('colA', 0, 136), ('colB', 772, 136), ('side', 1544, 136)): im = Image.open(os.path.join(D, n + '.png')).convert('RGBA'); print(n, im.size); A.paste(im, (x, y))
    out = os.path.join(HERE, '..', '..', 'assets', 'img', 'bc_console.webp'); A.save(out, quality=84, method=6, alpha_quality=90); print(out, os.path.getsize(out) // 1024, 'KB'); sys.exit()
sys.path.insert(0, HERE)
from bcast_kit import *
from bcast_kit import P, PARTS
from kitlib import CLONE, MATS, inp, sc, OUT
import bpy
from mathutils import Vector

def side():   # 마이크 페이더 · 말하기 단추 · 방송 단추가 달린 조작판 (왼쪽 아래 원점, m)
    B = lambda a, b, c, d, z, m, bev=.0008, **k: box(a, b, c, d, -.001, z, m, bev, skip='N', **k)
    box(0, .2, 0, .2934, -.004, 0, bpl, .001); [(disc((x, y, -.0005), .0042, .0024, chrome, seg=10), box(x - .0024, x + .0024, y - .00045, y + .00045, .0015, .0021, dark, skip='N')) for x in (.009, .191) for y in (.009, .2844)]
    B(.034, .070, .046, .244, .0014, hblk, .0012); B(.0496, .0544, .058, .232, .0016, dark, 0)
    for i in range(21): w = .010 if i % 5 == 0 else .0065; y = .060 + .170 * i / 20; [B(a, b, y - .00035, y + .00035, .0003, wstrip, 0) for a, b in ((.031 - w, .031), (.073, .073 + w))]
    B(.112, .168, .190, .232, .0024, hblk, .0014); B(.117, .163, .195, .227, .0120, kwh, .0030); B(.120, .160, .198, .2015, .0124, kgy, .0004)
    B(.100, .180, .066, .146, .0046, chrome, .0022); B(.104, .176, .070, .142, .0054, dark, .0010); B(.107, .173, .073, .139, .0150, krd, .0048)
    disc((.140, .1605, -.0005), .0030, .0026, loff['g'], seg=12); ring((.140, .1605, .0006), .0042, .0008, chrome, 16, seg=5)
    ring((.052, .0215, .001), .0105, .0018, chrome, 24, seg=6); disc((.052, .0215, 0), .0085, .0006, dark, seg=18); [disc((.052 + .0042 * C(a), .0215 + .0042 * S(a), .0004), .0012, .0012, chrome, seg=8) for a in (.52, 2.62, 4.71)]
    B(.092, .188, .020, .034, .0012, hblk, .0008); [B(.096 + k * .0116, .1035 + k * .0116, .0235, .0305, .0004 + .0012, dark, 0) for k in range(8)]
def cap(): box(-.017, .017, -.0100, .0100, 0, .012, kgy, .0032, 3); box(-.017, .017, -.0008, .0008, .0112, .0126, white, .0002, skip='N'); [box(-.0165, .0165, y - .0005, y + .0005, .0118, .0123, dark, 0, skip='N') for y in (-.0062, -.0040, .0040, .0062)]

def shot(name, build, x0, x1, y0, y1, k, clear=False):   # 게임 좌표 (m) 의 네모를 k px/mm 로
    PARTS.clear(); CLONE.clear(); build(); bpy.ops.object.select_all(action='DESELECT'); [q.select_set(True) for q in PARTS]; bpy.context.view_layer.objects.active = PARTS[0]; bpy.ops.object.join(); o = PARTS[0]
    W, H = (x1 - x0), (y1 - y0); sc.render.resolution_x, sc.render.resolution_y = round(W * 1000 * k), round(H * 1000 * k); cam.ortho_scale = max(W, H); c = P((x0 + x1) / 2, (y0 + y1) / 2, 0); co.location = c + Vector((0, -3, 0)); co.rotation_euler = Vector((0, 1, 0)).to_track_quat('-Z', 'Y').to_euler()
    ao.location = c + Vector((-.55, -1.15, .95)); ao.rotation_euler = (c - ao.location).to_track_quat('-Z', 'Y').to_euler(); sc.render.film_transparent = clear; sc.render.filepath = OUT + name + '.png'; bpy.ops.render.render(write_still=True); print('KIT', name, sc.render.resolution_x, sc.render.resolution_y); bpy.data.objects.remove(o, do_unlink=True)
def stack(L):
    def f():
        y = 0
        for n in reversed(L): unit(n, y, 0); y += UN[n]['u'] * 44.45
        box(-.2413, .2413, 0, y / 1000, -.012, -.004, dark, 0)
    return f, sum(UN[n]['u'] for n in L) * .04445

w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[1].default_value = .42; bg.inputs[0].default_value = (.80, .84, .90, 1)
ar = bpy.data.lights.new('A', 'AREA'); ar.size = .7; ar.energy = 34; ao = bpy.data.objects.new('A', ar); sc.collection.objects.link(ao); cam = bpy.data.cameras.new('C'); cam.type = 'ORTHO'; co = bpy.data.objects.new('C', cam); sc.collection.objects.link(co); sc.camera = co
sc.cycles.samples = 96; sc.cycles.use_denoising = True; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
for m, em, bc, mr, df, out in MATS.values():   # 굽기용 재질을 바로 보이는 재질로 (kitlib run_kit look 과 같다)
    N, L = m.node_tree.nodes, m.node_tree.links; b = N.new('ShaderNodeBsdfPrincipled'); se = N.new('ShaderNodeSeparateColor'); L.new(mr, se.inputs[0]); L.new(bc, inp(b, 'Base Color')); L.new(se.outputs[1], inp(b, 'Roughness')); L.new(se.outputs[2], inp(b, 'Metallic')); src = inp(df, 'Normal').links; src and L.new(src[0].from_socket, inp(b, 'Normal')); L.new(b.outputs[0], out.inputs[0])
f, h = stack(['SEL']); shot('sel', f, -.2413, .2413, 0, h, F0)
for n, L_ in zip(('colA', 'colB'), COLS): f, h = stack(L_); shot(n, f, -.2413, .2413, 0, h, F1)
shot('side', side, 0, SIDE[0] / 1000, 0, SIDE[1] / 1000, F1); shot('cap', cap, -.017, .017, -.010, .010, 2.0, True)
