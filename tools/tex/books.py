# 사진 책등으로 채운 책 한 줄 (서가 · 책장 · 북트럭이 함께 쓴다) — 구상 이미지에서 바로 편 책등 띠 세 가지 (src/kit/books1~3.webp)
#   책 하나하나는 진짜 상자이고 앞면만 사진이다: 높이 · 두께는 사진 속 책과 같고, 깊이와 앞으로 나온 정도는 제각각이다
from fac_kit import *
from fac_kit import P, PARTS, S, C
from b1_kit import Face, B1S, ph
import random
KT = '../kit/'
E1 = [0, 5.9, 11.4, 16.4, 21.2, 24.1, 28.4, 33.0, 37.6, 42.3, 47.4, 50.7, 55.6, 60.4, 64.2, 70.2, 75.4, 80.0, 84.9, 90.1, 95.7, 100]; T1 = [1, 1.5, 3.5, 1.5, 7, 3, .5, 4, 3.5, 1.5, 7, 4.5, 3, 7, 1.5, 3.5, 2.5, 3.5, 1.2, 1.2, 2]
E2 = [0, 4.0, 6.7, 10.4, 13.9, 17.6, 21.6, 24.0, 27.4, 31.1, 34.7, 38.2, 41.6, 44.7, 47.8, 50.3, 53.3, 57.7, 61.3, 64.9, 67.4, 70.1, 72.6, 75.7, 79.4, 82.3, 85.7, 89.1, 92.9, 96.0, 100]; T2 = [.5, 11, .5, 11, .5, 6.5, 1, 7, 13, 1, 12.5, 1, 6.5, 1, 17, 11, 1, 7, 11, 1, 17.5, 13, 6.5, .5, 11, 13, 1, 11, 6.5, .5]
E3 = [k * 100 / 18 for k in range(19)]; T3 = [.6] * 18
SETS = dict(a=('books1', .553, .270, E1, T1), b=('books2', .562, .235, E2, T2), c=('books3', .645, .280, E3, T3))   # 이름: 사진 · 실제 너비 · 높이(m) · 책 사이 자리(%) · 책 위 끝(%)
pgs = mat('pgs', (.56, .50, .385), .92, var=.10, scale=40, wear=0, ao=.8); twine = mat('twine', (.40, .30, .17), .95, var=.1, wear=0); bndl = mat('bndl', (.47, .40, .285), .94, var=.16, scale=26, wear=0, ao=.85); bndc = mat('bndc', (.27, .185, .115), .9, var=.12, scale=9, wear=.2)
def _pages(o):   # 위를 보는 면은 종이 (책배)
    o.data.materials.append(pgs)
    for q in o.data.polygons:
        if q.normal.dot(P(0, 1, 0)) > .8: q.material_index = 1
def photorow(name, x0, x1, y, hmax, z0, z1, seed, kinds='ab', gap=0., dense=2.2, tint=None, fill=.98):   # 책 한 줄 (x0~x1 · 바닥 y · 앞면 z1): 남은 자리(gap)에는 두 권이 기대어 눕는다
    R = random.Random(seed); x, end, n = x0, x1 - gap, 0
    while x < end - .02:
        img, W, H, E, T = SETS[kinds[n % len(kinds)]]; s = min(1.06, hmax * .985 / H); i = R.randrange(0, len(T) - (5 if end - x > .2 else 2)); X0 = x - E[i] / 100 * W * s; f = Face('%s%d' % (name, n), KT + img, X0, X0 + W * s, y, y + H * s, z1, rough=.62, metal=0, dense=dense, bump=.0003, ao=.5, **({'tint': tint} if tint else {})); n += 1; stop = min(len(T), i + R.randrange(9, 16))
        for j in range(i, stop):
            a, b = X0 + E[j] / 100 * W * s, X0 + E[j + 1] / 100 * W * s
            if b > end: x = 1e9; break
            x = b
            if R.random() < fill: _pages(box(a + .0004, b - .0004, y, y + H * s * (1 - T[j] / 100), z1 - (z1 - z0) * R.uniform(.70, .96), z1 - R.uniform(0, .013), f.m, skip='BN'))
        if x > 1e8: break
    last = max(v.co.x for v in PARTS[-1].data.vertices)
    if gap > .07:   # 기댄 책 두 권: 사진 바탕도 함께 기울인다
        a_ = R.uniform(.20, .30); img, W, H, E, T = SETS[kinds[0]]; s = min(1.0, hmax * .93 / H); i = R.randrange(2, len(T) - 4); w = (E[i + 2] - E[i]) / 100 * W * s; px = last + .004 + H * s * S(a_); c_, s_ = C(a_), S(a_); U = lambda u, v: (px + u * c_ - v * s_ , y + u * s_ + v * c_)
        o0 = U(-E[i] / 100 * W * s, 0); m = mat(name + 'L', None, .62, 0, img=B1S + KT + img + '.webp', plane=((o0[0], o0[1], z1), (W * s * c_, W * s * s_, 0), (-H * s * s_, H * s * c_, 0)), var=.02, scale=6, wear=.1, wearcol=(.2, .18, .15), ao=.5, dense=dense)
        if px + w * c_ < x1 - .004:
            for j in (i, i + 1): u0, u1 = (E[j] - E[i]) / 100 * W * s, (E[j + 1] - E[i]) / 100 * W * s; h = H * s * (1 - T[j] / 100); poly = [U(u0 + .0004, 0), U(u1 - .0004, 0), U(u1 - .0004, h), U(u0 + .0004, h)]; slab_(poly, z0 + .03, z1 - .006 - .008 * (j - i), m)
def slab_(q, z0, z1, m):   # 기운 네모 판 (x, y 네 점)
    me = bpy.data.meshes.new('l'); me.from_pydata([P(x, y, z) for z in (z0, z1) for x, y in q], [], [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]); o = add(me, m); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); f = bm.faces[:][0]; f.normal.dot(P(0, 0, 1)) < 0 and bmesh.ops.reverse_faces(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); _pages(o)
def bundle(x, y, z, w, d, h, R):   # 끈으로 묶은 신문 · 문서 한 덩이
    yy = y
    while yy < y + h - .004: t = min(R.uniform(.012, .030), y + h - yy); j = R.uniform(-.006, .006); box(x - w / 2 + j, x + w / 2 + j, yy, yy + t - .0008, z - d / 2 + R.uniform(-.006, .006), z + d / 2 + R.uniform(-.008, .004), bndl if R.random() < .8 else bndc, .001); yy += t
    for u in (-.22, .22): tube([(x + u * w, y + .001, z + d / 2 + .006), (x + u * w, yy + .002, z + d / 2 + .003), (x + u * w, yy + .002, z - d / 2)], .0022, twine, 4)
    tube([(x - w / 2 - .004, yy + .002, z), (x + w / 2 + .004, yy + .002, z)], .0022, twine, 4)
def moved(n, x, y, z, rot=None):   # PARTS[n:] 을 (원점 기준으로 돌린 뒤) 옮긴다 — 평면에 붙인 사진의 기준점 · 축도 함께 옮겨 그림이 밀리지 않는다
    from mathutils import Matrix, Vector
    R = Matrix.Rotation(rot[1], 4, 'Z') @ Matrix.Rotation(rot[0], 4, 'X') @ Matrix.Rotation(-rot[2], 4, 'Y') if rot else Matrix.Identity(4); M = Matrix.Translation(P(x, y, z)) @ R; seen = set()
    for o in PARTS[n:]:
        o.data.transform(M)
        for m in o.data.materials:
            if m.name in seen: continue
            seen.add(m.name)
            for q in m.node_tree.nodes:
                if q.type != 'VECT_MATH' or q.operation != 'DOT_PRODUCT' or q.inputs[1].is_linked or not q.inputs[0].is_linked: continue
                b = q.inputs[0].links[0].from_node
                if b.type != 'VECT_MATH' or b.operation != 'SUBTRACT' or b.inputs[1].is_linked: continue
                q.inputs[1].default_value = R.to_3x3() @ Vector(q.inputs[1].default_value); b.inputs[1].default_value = M @ Vector(b.inputs[1].default_value)
