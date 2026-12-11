# 매점 삼각형 예산 (≤ 65k): 내보낸 구역 GLB 를 Blender 로 다시 읽어 무거운 묶음만 줄이고 다시 내보낸다
#   · Poly Haven 의자 12 · 병 상자: 평면 합치기(DISSOLVE) 뒤 접기(COLLAPSE) — LOD0 + 12m 밖 LOD1 (노드 <구역>_l1__<묶음>)
#   · 작은 소품 묶음(_d, 10m 안에서만 보임 · 둘째 UV 없음): 접기 — 정점색 · UV 보간
#   · 손대지 않은 묶음은 그대로 (법선 · 정점색 · 둘째 UV 왕복 확인: tests/storeRebuild.test.mjs)
#   사용 (라이브 Blender 창 · bqueue): REPO = '.../tg-store/'; STAGE = 'measure' | 'apply'; exec(open(REPO + 'tools/store/decimate_store.py').read())
import bpy, math, json, os
REPO = globals().get('REPO', 'C:/Users/sms93/tg-store/'); STAGE = globals().get('STAGE', 'measure')
D = REPO + 'assets/models/store/'
FILES = ['store_back', 'store_counter', 'store_facade', 'store_props', 'store_sales', 'store_yard']
# 묶음 → (평면 합치기 각도(도) 또는 0, 접기 비율)  — LOD0
PLAN = {
    'yard__ph_plastic_monobloc_chair': (0, .25),   # 12개 (파라솔 4 + 쌓은 것 8): 1,342 → ~335 / 개 (원본과 나란히 렌더해 비교)
    'yard__ph_plastic_crate': (4, .4),   # 구멍 뚫린 판: .3 은 판 음영이 얼룩졌다
    'back__ph_plastic_crate': (4, .4),
    'back_d__plain': (2, .42),
    'counter_d__plain': (2, .42),
    'back_d__plainM': (2, .6),
    'counter_d__plainM': (2, .6),
    'sales_d__labels': (0, .55),
    'counter_d__labels': (0, .65),
}
PLAN.update(globals().get('PLAN_OVERRIDE', {}))
# LOD1 (12m 밖): LOD0 에서 다시 접기
LOD1 = {'yard__ph_plastic_monobloc_chair': .35, 'yard__ph_plastic_crate': .4, 'back__ph_plastic_crate': .4, 'yard__ph_painted_wooden_bench': .4}
SMOOTH = math.radians(50)
SMOOTH_BY = {'yard__ph_plastic_crate': math.radians(30), 'back__ph_plastic_crate': math.radians(30)}   # 상자: 판은 평평하게

def tris(o):
    dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg); m = e.to_mesh(); m.calc_loop_triangles(); n = len(m.loop_triangles); e.to_mesh_clear(); return n

def fresh():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    for c in list(bpy.data.collections): bpy.data.collections.remove(c)
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.textures):   # 고아 데이터만 (재질 이름에 .001 이 붙지 않게)
        for d in list(coll):
            if d.users == 0: coll.remove(d)

def load():
    fresh(); sc = bpy.context.scene; out = {}
    for f in FILES:
        c = bpy.data.collections.new('IMP_' + f); sc.collection.children.link(c)
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=D + f + '.glb')
        for o in [o for o in bpy.data.objects if o not in before]:
            for cc in list(o.users_collection): cc.objects.unlink(o)
            c.objects.link(o)
            if o.type == 'MESH':
                out[o.name] = f
                for m in o.data.materials:
                    if m and 'orig' not in m: m['orig'] = m.name.split('.')[0] if m.name[-4:-3] == '.' and m.name[-3:].isdigit() else m.name
    return out

def decimate(o, planar, ratio):
    if planar:
        md = o.modifiers.new('pl', 'DECIMATE'); md.decimate_type = 'DISSOLVE'; md.angle_limit = math.radians(planar); md.delimit = {'UV', 'NORMAL'}
    if ratio < 1:
        md = o.modifiers.new('co', 'DECIMATE'); md.decimate_type = 'COLLAPSE'; md.ratio = ratio; md.use_collapse_triangulate = True

def bake_mods(o, renormal=True, angle=None):
    with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o], selected_editable_objects=[o]):
        for md in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)
    if renormal:   # 접은 뒤 법선: 50° 넘는 모서리만 각지게 + 면적 가중 (원래 내보내기와 같은 규칙)
        me = o.data
        if hasattr(me, 'shade_smooth'): me.shade_smooth()
        else:
            for p in me.polygons: p.use_smooth = True
        with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o], selected_editable_objects=[o]):
            try: bpy.ops.mesh.customdata_custom_splitnormals_clear()
            except Exception: pass
            try: bpy.ops.object.shade_smooth_by_angle(angle=angle or SMOOTH, keep_sharp_edges=True)
            except Exception: pass
            md = o.modifiers.new('wn', 'WEIGHTED_NORMAL'); md.keep_sharp = True; md.weight = 50; md.mode = 'FACE_AREA'
            bpy.ops.object.modifier_apply(modifier='wn')

if STAGE == 'measure':
    src = load(); res = {'before': {}, 'after': {}, 'lod1': {}}
    for n, f in src.items(): res['before'][n] = tris(bpy.data.objects[n])
    for n, (pl, r) in PLAN.items():
        o = bpy.data.objects.get(n)
        if not o: continue
        decimate(o, pl, r); res['after'][n] = tris(o)
    for n, r in LOD1.items():
        o = bpy.data.objects.get(n)
        if not o: continue
        md = o.modifiers.new('l1', 'DECIMATE'); md.decimate_type = 'COLLAPSE'; md.ratio = r; res['lod1'][n] = tris(o); o.modifiers.remove(md)
    tb = sum(res['before'].values()); ta = tb - sum(res['before'][n] - res['after'][n] for n in res['after'])
    res['total_before'] = tb; res['total_after'] = ta
    json.dump(res, open(REPO + 'tools/store/decimate_measure.json', 'w', newline='\n'), indent=1)

elif STAGE == 'apply':
    src = load(); changed = set(); man = {}
    for n, (pl, r) in PLAN.items():
        o = bpy.data.objects.get(n)
        if not o: continue
        decimate(o, pl, r); bake_mods(o, angle=SMOOTH_BY.get(n)); changed.add(src[n])
    for n, r in LOD1.items():
        o = bpy.data.objects.get(n)
        if not o: continue
        z, g = n.split('__', 1); z = z.replace('_d', '')
        c = o.copy(); c.data = o.data.copy(); c.name = z + '_l1__' + g; c.data.name = c.name
        for cc in o.users_collection: cc.objects.link(c)
        md = c.modifiers.new('l1', 'DECIMATE'); md.decimate_type = 'COLLAPSE'; md.ratio = r; bake_mods(c, angle=SMOOTH_BY.get(n)); changed.add(src[n])
    for f in sorted(changed):
        c = bpy.data.collections['IMP_' + f]
        for o in c.objects:
            if o.type == 'MESH' and o.data.color_attributes: o.data.color_attributes.active_color = o.data.color_attributes[0]
        # 재질 이름: 여러 GLB 를 한 세션에 읽으면 g_plain.001 처럼 붙는다 → 이 GLB 의 재질만 원래 이름으로 (게임 · 테스트가 g_<묶음> 을 본다)
        used = {m for o in c.objects if o.type == 'MESH' for m in o.data.materials if m}
        for i, m in enumerate(bpy.data.materials): m.name = 'zz_tmp_%d' % i
        for m in used: m.name = m.get('orig', m.name)
        bpy.ops.export_scene.gltf(filepath=D + f + '.glb', collection=c.name, export_format='GLB', export_yup=True, export_texcoords=True, export_normals=True,
                                  export_materials='EXPORT', export_image_format='WEBP' if f == 'store_props' else 'NONE', export_extras=False, export_animations=False,
                                  export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_tangents=False)
    for c in bpy.data.collections:
        if c.name.startswith('IMP_'):
            for o in c.objects:
                if o.type == 'MESH': man[o.name] = tris(o)
    man['_changed'] = sorted(changed); man['_total_lod0'] = sum(v for k, v in man.items() if not k.startswith('_') and '_l1__' not in k)
    man['_total_lod1'] = sum(v for k, v in man.items() if not k.startswith('_') and '_l1__' in k)
    json.dump(man, open(REPO + 'tools/store/decimate_manifest.json', 'w', newline='\n'), indent=1)
