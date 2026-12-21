# 학우매점 GLB 의 뒷줄 상품 판(냉장고 캔 6장 · 컵라면 선반 4장) 글씨 좌우 반전 바로잡기 (v544)
#   GLB 를 다시 내보내지 않고 TEXCOORD_0 의 u 만 아틀라스 칸 안에서 뒤집는다 (정점 · UV2 · 정점색 · 이름 그대로). 두 번 돌려도 안전 (반전된 판만 고침)
#   python tools/store/fix_mirror_labels.py
import json, os, struct, collections
import numpy as np
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'models', 'store')
CT = {5126: np.float32, 5123: np.uint16, 5125: np.uint32, 5121: np.uint8}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
for f in ('store_sales.glb', 'store_counter.glb'):
    p = os.path.join(D, f); raw = bytearray(open(p, 'rb').read()); jl = struct.unpack('<I', raw[12:16])[0]; j = json.loads(raw[20:20 + jl]); base = 28 + jl
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; dt = np.dtype(CT[a['componentType']]); n = NC[a['type']]
        return np.ndarray((a['count'], n), dt, raw, base + v.get('byteOffset', 0) + a.get('byteOffset', 0), (v.get('byteStride') or dt.itemsize * n, dt.itemsize)), a
    fixed = 0
    for nd in j['nodes']:
        if 'mesh' not in nd or not nd['name'].endswith('__labels'): continue
        for pr in j['meshes'][nd['mesh']]['primitives']:
            P = acc(pr['attributes']['POSITION'])[0].astype(float); U, ua = acc(pr['attributes']['TEXCOORD_0']); T = acc(pr['indices'])[0].reshape(-1, 3).astype(int)
            assert ua['componentType'] == 5126
            par = list(range(len(P))); seen = {}
            def find(a):
                while par[a] != a: par[a] = par[par[a]]; a = par[a]
                return a
            for i, q in enumerate(np.round(P, 4)):
                k = tuple(q); par[find(i)] = find(seen.setdefault(k, i))
            for t in T: par[find(t[0])] = find(t[1]); par[find(t[1])] = find(t[2])
            comp = collections.defaultdict(list)
            for n, t in enumerate(T): comp[find(t[0])].append(n)
            for ts in comp.values():
                t = T[ts]; ids = np.unique(t); u = U[ids].astype(float); cell = np.floor(u * 8)
                if np.ptp(P[ids], axis=0).min() > .002 or not ((cell[:, 1] == 2) | (cell[:, 1] == 3) & (cell[:, 0] < 4)).all(): continue   # 납작한 캔 · 컵 판만
                a, b, c = P[t[:, 0]], P[t[:, 1]], P[t[:, 2]]; x, y, z = (U[t[:, k]].astype(float) for k in range(3)); d1, d2 = y - x, z - x; det = d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]
                if (np.abs(det) < 1e-10).any(): continue
                # 오른쪽 × 위 가 면 바깥쪽이면 정상 = glTF(v 아래로) 에서 det < 0
                if not (det > 0).all(): continue
                U[ids, 0] = (2 * cell[:, 0] / 8 + 1 / 8 - u[:, 0]).astype(np.float32); fixed += 1
    if fixed: open(p, 'wb').write(raw)
    print(f, '고친 판', fixed)
