# 인체 바탕: MakeHuman 자료(base.obj · 모양 목표 · 뼈대 무게, 모두 CC0)를 직접 읽는다. 좌표 y 위 · +z 앞 · 미터
import numpy as np, gzip, json, os, glob
MH = os.environ.get('MH_DATA', os.path.expanduser('~') + '/AppData/Roaming/Blender Foundation/Blender/5.3/extensions/user_default/mpfb/data')
class Body:
    def __init__(s):
        P, F, G, g = [], [], [], ''; s.grp = {}
        for ln in open(MH + '/3dobjs/base.obj'):
            if ln.startswith('v '): P.append([float(x) for x in ln.split()[1:4]])
            elif ln.startswith('g '): g = ln[2:].strip()
            elif ln.startswith('f '):
                f = [int(t.split('/')[0]) - 1 for t in ln.split()[1:]]; f = f + [f[0]] if len(f) == 3 else f
                F.append(f); s.grp.setdefault(g, []).append(len(F) - 1)
        s.P0 = np.array(P); s.F = np.array(F); s.P = s.P0.copy()
        s.vg = {k: np.unique(s.F[v]) for k, v in s.grp.items()}
        s.rig = json.load(open(MH + '/rigs/standard/rig.default.json')); s.rig = s.rig.get('bones', s.rig)
        W = json.load(open(MH + '/rigs/standard/weights.default.json'))['weights']; s.names = list(s.rig)
        s.W = np.zeros((len(P), len(s.names)), np.float32)
        for k, b in enumerate(s.names):
            for v, w in W.get(b, []): s.W[v, k] = w
        t = s.W.sum(1, keepdims=True); s.W /= np.where(t > 0, t, 1); s.root = t[:, 0] <= 0
    def add(s, name, w):
        fs = glob.glob(f'{MH}/targets/{name}.target.gz')
        if not fs: raise KeyError(name)
        a = np.array([[float(x) for x in l.split()] for l in gzip.open(fs[0], 'rt') if l.strip() and l[0] != '#']).reshape(-1, 4); s.P[a[:, 0].astype(int)] += a[:, 1:4] * w
    def both(s, name, w):
        for q in 'lr': a, b = name.split('/'); s.add(f'{a}/{q}-{b}', w)
    def macro(s, T):
        for k, w in T.items(): s.add('macrodetails/' + k, w)
    def joints(s, P=None):
        P = s.P if P is None else P; J = {}
        def at(d):
            if d['strategy'] == 'CUBE': return P[s.vg[d['cube_name']]].mean(0)
            if d['strategy'] == 'VERTEX': return P[d['vertex_index']]
            return P[d['vertex_indices']].mean(0)
        for b, d in s.rig.items(): J[b] = (at(d['head']), at(d['tail']))
        return J
    def pose(s, dirs, twist={}, extra={}):
        """dirs: 뼈 → 향할 방향(온 세상 좌표), twist: 뼈 → 제 축으로 비트는 각(도), extra: 뼈 → 3x3 (부모 기준 앞에 곱함)"""
        J = s.joints(); R, O = {}, {}
        def go(b):
            if b in R: return
            p = s.rig[b].get('parent') or ''; h, t = J[b]
            if p: go(p); Rp = R[p]; o = O[p] + Rp @ (h - J[p][0])
            else: Rp = np.eye(3); o = h.copy()
            r = Rp.copy()
            if b in extra: r = extra[b] @ r
            a = r @ (t - h); a /= np.linalg.norm(a)
            if b in dirs: d = np.array(dirs[b], float); d /= np.linalg.norm(d); r = align(a, d) @ r; a = d
            if b in twist: r = rot(a, twist[b]) @ r
            R[b], O[b] = r, o
        for b in s.names: go(b)
        s.R, s.O = R, O; out = np.zeros_like(s.P)
        for k, b in enumerate(s.names):
            w = s.W[:, k:k + 1]
            if w.any(): out += w * ((s.P - J[b][0]) @ R[b].T + O[b])
        out[s.root] = s.P[s.root]; s.Jp = {b: (O[b], O[b] + R[b] @ (J[b][1] - J[b][0])) for b in s.names}; return out
def rot(a, deg):
    a = np.array(a, float); a /= np.linalg.norm(a); t = np.radians(deg); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K
def align(a, b):
    v = np.cross(a, b); c = a @ b
    if c < -.9999: return rot([1, 0, 0], 180)
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
def sub(F, vmask):
    """정점 표시로 면 고르기 → (면, 쓰는 정점)"""
    f = F[vmask[F].all(1)]; u = np.unique(f); r = -np.ones(len(vmask), int); r[u] = np.arange(len(u)); return r[f], u
def catmull(P, F, n=1):
    """사각형 메시 부드럽게 나누기 (Catmull-Clark, 열린 가장자리 지킴)"""
    for _ in range(n):
        N = len(P); tri = F[:, 3] == F[:, 0]; k = np.where(tri, 3, 4)
        fc = np.where(tri[:, None], P[F[:, :3]].mean(1), P[F].mean(1)); E = []; fi = []
        for a in range(4):
            b = (a + 1) % 4; m = ~(tri & (a == 3)); E.append(np.stack([F[m, a], F[m, b]], 1)); fi.append(np.nonzero(m)[0])
        E = np.concatenate(E); fi = np.concatenate(fi); Es = np.sort(E, 1); u, inv, cnt = np.unique(Es, axis=0, return_inverse=True, return_counts=True); inv = inv.ravel(); M = len(u)
        fs = np.zeros((M, 3)); np.add.at(fs, inv, fc[fi]); mid = P[u].mean(1); bd = cnt == 1; ep = np.where(bd[:, None], mid, (P[u].sum(1) + fs) / np.maximum(2 + cnt, 1)[:, None])
        nf = np.bincount(np.concatenate([F[:, 0], F[:, 1], F[:, 2], F[~tri, 3]]), minlength=N).astype(float); fa = np.zeros((N, 3))
        for a in range(4): m = ~(tri & (a == 3)); np.add.at(fa, F[m, a], fc[m])
        ea = np.zeros((N, 3)); ne = np.zeros(N)
        for a in (0, 1): np.add.at(ea, u[:, a], mid); np.add.at(ne, u[:, a], 1)
        n_ = np.maximum(nf, 1)[:, None]; V = (fa / n_ + 2 * ea / np.maximum(ne, 1)[:, None] + (n_ - 3) * P) / n_
        bv = np.zeros(N, bool); bv[u[bd]] = True; bs = np.zeros((N, 3)); bn = np.zeros(N)
        for a in (0, 1): np.add.at(bs, u[bd, a], mid[bd]); np.add.at(bn, u[bd, a], 1)
        V[bv] = (P[bv] * 2 + bs[bv]) / (2 + bn[bv])[:, None]; ei = np.full((len(F), 4), -1); c = 0
        for a in range(4): m = ~(tri & (a == 3)); q = m.sum(); ei[m, a] = inv[c:c + q]; c += q
        Q = []
        for a in range(4):
            m = ~(tri & (a == 3)); pr = np.where(tri, (a - 1) % 3, (a - 1) % 4); Q.append(np.stack([F[m, a], N + ei[m, a], N + M + np.nonzero(m)[0], N + ei[np.arange(len(F)), pr][m]], 1))
        P = np.concatenate([V, ep, fc]); F = np.concatenate(Q)
    return P, F
def tris(F): 
    t = F[:, 3] == F[:, 0]; return np.concatenate([F[:, :3], F[~t][:, [0, 2, 3]]])
