# 촘촘한 조각 → 게임용 성긴 모형 + UV + 구운 그림(법선 · 색 · 가림/거칠기/금속 · 자리)
#   blender -b --factory-startup -P bake.py -- <작업 폴더> <이름> [low|bake] (low = 줄이고 펴기 → <이름>_low.blend, bake = 굽기)
import bpy, sys, os, json, numpy as np, time
A = sys.argv[sys.argv.index('--') + 1:]; W, n, step = A[0], A[1], A[2]; t0 = time.time(); RES = 1024; VOX = {'girl': .0013, 'sejong': .0013, 'admiral': .0016}[n]
CFG = dict(  # 조각마다 [삼각형 수, UV 배율]
    girl=dict(cloth=(5000, 1.), hair=(2600, 1.05), head=(1900, 1.8), handL=(640, 1.5), handR=(640, 1.5), book=(260, 1.), stool=(160, .75)),
    sejong=dict(cloth=(4250, 1.), shoes=(330, .9), belt=(260, 1.), hat=(700, 1.15), wings=(240, 1.1), beard=(330, 1.5), book=(240, 1.), throne=(1380, .72), plate=(44, .55), head=(1700, 1.9), handL=(560, 1.3), handR=(620, 1.5)),
    admiral=dict(cloth=(2270, .95), skirt=(1500, 1.), pauld=(800, 1.05), cape=(1000, .85), nguard=(620, 1.1), helmet=(620, 1.2), finial=(460, 1.1), beard=(340, 1.6), sword=(620, 1.), plate=(30, .6), head=(760, 2.), handL=(520, 1.4), handR=(620, 1.4)))[n]
def mk(name, P, T, attrs={}):
    me = bpy.data.meshes.new(name); Q = np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1); me.vertices.add(len(Q)); me.vertices.foreach_set('co', Q.astype(np.float32).ravel()); me.loops.add(len(T) * 3); me.loops.foreach_set('vertex_index', T.astype(np.int32).ravel()); me.polygons.add(len(T)); me.polygons.foreach_set('loop_start', np.arange(len(T), dtype=np.int32) * 3); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', np.ones(len(T), bool))
    for k, v in attrs.items(): a = me.color_attributes.new(k, 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([v, np.ones((len(v), 1))], 1).astype(np.float32).ravel())
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def high():
    Z = np.load(f'{W}/{n}_high.npz', allow_pickle=True); c = np.load(f'{W}/{n}_col.npz'); P, T, lab, names = Z['P'], Z['T'], Z['lab'], list(Z['names']); ao = c['ao']; vis = ao > (.0015 if step == 'low' and n == 'girl' else .012); vis |= (P[:, 1] > .735) & (P[:, 1] < np.where(lab == names.index('hair'), .92, .80)) if n == 'girl' else False; keep = vis[T].any(1); H = {}; lo, hi = P.min(0), P.max(0); json.dump([lo.tolist(), hi.tolist()], open(f'{W}/{n}_box.json', 'w'))
    rm = c['rm'] if 'rm' in c.files else np.zeros((len(P), 2)) + [.85, 0]
    for i, k in enumerate(names):
        f = T[keep & (lab[T[:, 0]] == i)]; u = np.unique(f); r = -np.ones(len(P), np.int64); r[u] = np.arange(len(u)); H[k] = mk('H_' + k, P[u], r[f], dict(col=c['col'][u], orm=np.stack([ao[u], rm[u, 0], rm[u, 1]], 1), pos=(P[u] - lo) / (hi - lo)))
    return H
def only(*o):
    bpy.ops.object.select_all(action='DESELECT')
    for q in o: q.select_set(True)
    bpy.context.view_layer.objects.active = o[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
if step == 'low':
    H = high(); L = []
    for k, (cnt, uv) in CFG.items():
        o = H[k]; only(o); q = o.copy(); q.data = o.data.copy(); q.name = 'L_' + k; bpy.context.scene.collection.objects.link(q); only(q)
        for a in list(q.data.color_attributes): q.data.color_attributes.remove(a)
        if k == 'head':   # 입술 틈 · 속살을 메운 뒤 줄인다
            import bmesh; from mathutils import kdtree
            z = np.load(f'{W}/{n}_high.npz', allow_pickle=True); lab = z['lab'] == list(z['names']).index('head'); T_ = z['T'][lab[z['T'][:, 0]]]; u_ = np.unique(T_); r_ = -np.ones(len(z['P']), int); r_[u_] = np.arange(len(u_)); q.data = mk('t', z['P'][u_], r_[T_]).data; bpy.data.objects.remove(bpy.data.objects['t']); only(q)
            bm = bmesh.new(); bm.from_mesh(q.data); bm.to_mesh(q.data); bm.free(); m = q.modifiers.new('s', 'SOLIDIFY'); m.thickness = .005; m.offset = -1; m.use_rim = True; bpy.ops.object.modifier_apply(modifier='s'); m = q.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = VOX; bpy.ops.object.modifier_apply(modifier='r'); a_ = np.load(f'{W}/{n}_col.npz')['ao'][u_]; kd = kdtree.KDTree(len(u_)); Q_ = z['P'][u_]
            for i in range(len(u_)): kd.insert((Q_[i, 0], -Q_[i, 2], Q_[i, 1]), i)
            kd.balance(); bm = bmesh.new(); bm.from_mesh(q.data); bad = [v for v in bm.verts if max(a_[j[1]] for j in kd.find_n(v.co, 6)) < .012]; bmesh.ops.delete(bm, geom=bad, context='VERTS'); seen = set(); best = []
            for v in bm.verts:   # 가장 큰 껍질만
                if v in seen: continue
                st, g = [v], []; seen.add(v)
                while st:
                    a = st.pop(); g.append(a)
                    for e in a.link_edges:
                        b_ = e.other_vert(a)
                        if b_ not in seen: seen.add(b_); st.append(b_)
                best.append(g)
            best.sort(key=len, reverse=True); bmesh.ops.delete(bm, geom=[v for g in best[1:] for v in g], context='VERTS'); bm.to_mesh(q.data); bm.free()
        if k == 'plate':   # 청동 깔판: 모서리만 깎은 판
            co = [v.co.copy() for v in q.data.vertices]; mn = [min(c[i] for c in co) for i in range(3)]; mx = [max(c[i] for c in co) for i in range(3)]; import bmesh; bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.)
            for v in bm.verts: v.co = [mn[i] + (v.co[i] + .5) * (mx[i] - mn[i]) for i in range(3)]
            bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < -.9], context='FACES_ONLY'); bmesh.ops.bevel(bm, geom=[e for e in bm.edges if not e.is_boundary], offset=.005, segments=1, affect='EDGES'); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(q.data); bm.free()
        d = q.modifiers.new('d', 'DECIMATE'); nt = sum(len(p.vertices) - 2 for p in q.data.polygons); d.ratio = min(1, cnt / nt); d.use_symmetry = False; bpy.ops.object.modifier_apply(modifier='d'); bpy.ops.object.shade_smooth_by_angle(angle=np.radians(45)) if k in ('plate', 'throne', 'stool', 'book') else bpy.ops.object.shade_smooth()
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.delete_loose(); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=np.radians(62), island_margin=0., area_weight=.3); bpy.ops.object.mode_set(mode='OBJECT')
        print(k, nt, '→', len(q.data.polygons)); L.append(q)
    for o in H.values(): bpy.data.objects.remove(o)
    # 한꺼번에 채우기: 조각마다 실제 넓이 × 배율
    only(*L); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    for q in L:
        k = CFG[q.name[2:]][1]; uv = q.data.uv_layers.active.data; a = np.zeros(len(uv) * 2, np.float32); uv.foreach_get('uv', a); uv.foreach_set('uv', a * k)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
    try: bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=.0032, shape_method='CONCAVE')
    except TypeError: bpy.ops.uv.pack_islands(rotate=True, margin=.003)
    bpy.ops.object.mode_set(mode='OBJECT')
    for q in L: uv = q.data.uv_layers.active.data; a = np.zeros(len(uv) * 2, np.float32); uv.foreach_get('uv', a); a[1::2] = .1 + a[1::2] * .9; uv.foreach_set('uv', a)   # 맨 아래 띠는 명판 자리
    print('삼각형', sum(len(q.data.polygons) for q in L), time.time() - t0); bpy.ops.wm.save_as_mainfile(filepath=f'{W}/{n}_low.blend')
else:
    bpy.ops.wm.open_mainfile(filepath=f'{W}/{n}_low.blend'); L = [o for o in bpy.data.objects if o.name.startswith('L_')]; H = high(); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 4; sc.render.threads_mode = 'FIXED'; sc.render.threads = 6; sc.cycles.use_denoising = False
    b = sc.render.bake; b.use_selected_to_active = True; b.cage_extrusion = .006; b.max_ray_distance = .016; b.margin = 6
    for nm, ty in (('N', 'NORMAL'), ('C', 'EMIT'), ('ORM', 'EMIT'), ('POS', 'EMIT')):
        im = bpy.data.images.new(nm, RES, RES, alpha=True, float_buffer=nm != 'N' or True); im.colorspace_settings.name = 'Non-Color'; im.generated_color = (0, 0, 0, 0)
        ml = bpy.data.materials.new('t' + nm); ml.use_nodes = True; ti = ml.node_tree.nodes.new('ShaderNodeTexImage'); ti.image = im; ml.node_tree.nodes.active = ti
        mh = bpy.data.materials.new('h' + nm); mh.use_nodes = True; nt = mh.node_tree
        if ty == 'EMIT': nt.nodes.clear(); v = nt.nodes.new('ShaderNodeVertexColor'); v.layer_name = {'C': 'col', 'ORM': 'orm', 'POS': 'pos'}[nm]; e = nt.nodes.new('ShaderNodeEmission'); u = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(v.outputs['Color'], e.inputs['Color']); nt.links.new(e.outputs[0], u.inputs[0])
        for i, q in enumerate(L):
            h = H[q.name[2:]]; h.data.materials.clear(); h.data.materials.append(mh); q.data.materials.clear(); q.data.materials.append(ml)
            for o in list(H.values()) + L: o.hide_render = o not in (h, q)
            CG = .011 if q.name in ('L_hair', 'L_cloth', 'L_cape', 'L_beard', 'L_skirt', 'L_pauld') else .006; only(h, q); b.use_clear = i == 0; bpy.ops.object.bake(type=ty, use_clear=i == 0, use_selected_to_active=True, cage_extrusion=CG, max_ray_distance=CG * 2.6, margin=6)
        a = np.empty(RES * RES * 4, np.float32); im.pixels.foreach_get(a); np.save(f'{W}/{n}_bk_{nm}.npy', a.reshape(RES, RES, 4)[::-1]); print(nm, time.time() - t0, flush=True)
