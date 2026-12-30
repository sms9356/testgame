# 완성 GLB 미리보기: blender -b --factory-startup -P glbshot.py -- <glb> <노드> <결과 앞머리> <보기,…> [day|night] [표본]
import bpy, sys, math; from mathutils import Vector
A = sys.argv[sys.argv.index('--') + 1:]; G, node, O, V = A[:4]; night = len(A) > 4 and A[4] == 'night'; ns = int(A[5]) if len(A) > 5 else 32
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; bpy.ops.import_scene.gltf(filepath=G)
for o in list(bpy.data.objects):
    if o.name != node: o.hide_render = True
for m in list(bpy.data.materials):   # 꼭짓점 색 곱하기 (게임과 같게)
    if 'Granite' in m.name or 'Pebble' in m.name:
        nt = m.node_tree; b = next(q for q in nt.nodes if q.type == 'BSDF_PRINCIPLED'); i = b.inputs['Base Color']
        if i.links and i.links[0].from_node.type == 'TEX_IMAGE': f = i.links[0].from_socket; v = nt.nodes.new('ShaderNodeVertexColor'); v.layer_name = bpy.data.objects[node].data.color_attributes[0].name; x = nt.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; nt.links.new(f, x.inputs[6]); nt.links.new(v.outputs[0], x.inputs[7]); nt.links.new(x.outputs[2], i)
me = bpy.data.meshes.new('g'); me.from_pydata([(-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0)], [], [(0, 1, 2, 3)]); g = bpy.data.objects.new('g', me); sc.collection.objects.link(g); m = bpy.data.materials.new('g'); m.use_nodes = True; b = next(q for q in m.node_tree.nodes if q.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (.22, .21, .17, 1); b.inputs['Roughness'].default_value = .95; me.materials.append(m)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = next(q for q in w.node_tree.nodes if q.type == 'BACKGROUND'); bg.inputs[0].default_value = (.10, .14, .26, 1) if night else (.72, .80, .92, 1); bg.inputs[1].default_value = .16 if night else .8
def light(ty, e, c, d=None, p=None, a=.02): l = bpy.data.lights.new('s', ty); l.energy = e; l.color = c; o = bpy.data.objects.new('s', l); sc.collection.objects.link(o); (setattr(l, 'angle', a), setattr(o, 'rotation_euler', Vector(d).to_track_quat('-Z', 'Y').to_euler())) if ty == 'SUN' else (setattr(l, 'shadow_soft_size', .15), setattr(o, 'location', p))
if night: light('SUN', .10, (.6, .72, 1), d=(.4, .6, -1)); light('POINT', 330, (1, .78, .50), p=(3.2, -4.2, 4.2))
else: light('SUN', 3.0, (1, .95, .86), d=(.62, .68, -.95))
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = ns; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 3; sc.render.threads_mode = 'FIXED'; sc.render.threads = 6; sc.view_settings.view_transform = 'AgX' if night else 'Standard'; sc.render.image_settings.file_format = 'PNG'
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
for i, v in enumerate(V.split(',')):   # 돌린각:겨눈 x:겨눈 높이:화면높이:거리:눈높이:비:픽셀
    th, cx, cy, span, dist, eye, asp, hp = map(float, v.split(':')); t = math.radians(th); e = Vector((math.sin(t) * dist, -math.cos(t) * dist, eye)); c = Vector((cx * math.cos(t), cx * math.sin(t), cy)); co.location = e; co.rotation_euler = (c - e).to_track_quat('-Z', 'Y').to_euler(); cam.sensor_fit = 'VERTICAL'; cam.angle_y = 2 * math.atan(span / 2 / (c - e).length); cam.clip_start = .05; sc.render.resolution_y = int(hp); sc.render.resolution_x = int(hp * asp); sc.render.filepath = f'{O}_{i}.png'; bpy.ops.render.render(write_still=True)
