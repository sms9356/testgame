# 조각 도구: 거리장(음수 = 안) 위에 덩어리를 부드럽게 붙이고 깎아 촘촘한 겉면을 뽑는다. 좌표 m, y 위, +z 앞
import numpy as np
def S(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def spline(P, n):
    """점들을 지나는 부드러운 길 (Catmull-Rom, 열 = 자리 · 반지름 무엇이든) → n 점"""
    P = np.asarray(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); t = np.linspace(0, len(P) - 1 - 1e-9, n); i = t.astype(int); f = (t - i)[:, None]; a, b, c, d = Q[i], Q[i + 1], Q[i + 2], Q[i + 3]
    return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3)
class Field:
    def __init__(s, lo, hi, h):
        s.h = h; s.lo = np.array(lo, float); s.n = np.ceil((np.array(hi) - s.lo) / h).astype(int) + 1; s.D = np.full(s.n, 1e3, np.float32); s.ax = [(s.lo[k] + np.arange(s.n[k]) * h).astype(np.float32) for k in range(3)]
    def box(s, lo, hi, m=.02):
        a = np.clip(np.floor((np.array(lo) - m - s.lo) / s.h).astype(int), 0, s.n); b = np.clip(np.ceil((np.array(hi) + m - s.lo) / s.h).astype(int) + 1, 0, s.n); return tuple(slice(i, j) for i, j in zip(a, b))
    def grid(s, sl): return np.meshgrid(*[s.ax[k][sl[k]] for k in range(3)], indexing='ij', sparse=True)
    def add(s, f, lo, hi, k=0., m=.03):
        sl = s.box(lo, hi, m + k); d = f(*s.grid(sl)).astype(np.float32); a = s.D[sl]
        if k > 0: h = np.maximum(k - np.abs(a - d), 0) / k; s.D[sl] = np.minimum(a, d) - h * h * h * k / 6
        else: s.D[sl] = np.minimum(a, d)
    def cut(s, f, lo, hi, k=0., m=.03):
        sl = s.box(lo, hi, m + k); d = -f(*s.grid(sl)).astype(np.float32); a = s.D[sl]
        if k > 0: h = np.maximum(k - np.abs(a - d), 0) / k; s.D[sl] = np.maximum(a, d) + h * h * h * k / 6
        else: s.D[sl] = np.maximum(a, d)
    def mesh(s, iso=0.):
        """표면 그물(naive surface nets) → 정점, 삼각형"""
        D = s.D - iso; I = D < 0; nx, ny, nz = D.shape
        c = np.zeros((nx - 1, ny - 1, nz - 1), np.uint8)
        for a in (0, 1):
            for b in (0, 1):
                for e in (0, 1): c += I[a:nx - 1 + a, b:ny - 1 + b, e:nz - 1 + e]
        act = (c > 0) & (c < 8); del c; ix = np.argwhere(act); idx = np.full(act.shape, -1, np.int32); idx[act] = np.arange(len(ix)); acc = np.zeros((len(ix), 3)); cnt = np.zeros(len(ix)); C = np.array([[a, b, e] for a in (0, 1) for b in (0, 1) for e in (0, 1)])
        for u in range(8):
            for ax in range(3):
                v = C[u].copy()
                if v[ax]: continue
                v[ax] = 1; p, q = ix + C[u], ix + v; a, b = D[p[:, 0], p[:, 1], p[:, 2]].astype(float), D[q[:, 0], q[:, 1], q[:, 2]].astype(float); m = (a < 0) != (b < 0); t = a[m] / (a[m] - b[m]); acc[m] += C[u] + np.eye(3)[ax] * t[:, None]; cnt[m] += 1
        V = s.lo + (ix + acc / cnt[:, None]) * s.h; Q = []
        for ax in range(3):
            o1, o2 = (ax + 1) % 3, (ax + 2) % 3; sl0 = [slice(1, -1)] * 3; sl1 = [slice(1, -1)] * 3; sl0[ax] = slice(0, -1); sl1[ax] = slice(1, None); a, b = I[tuple(sl0)], I[tuple(sl1)]
            for flip, m in ((False, a & ~b), (True, ~a & b)):
                e = np.argwhere(m); e[:, o1] += 1; e[:, o2] += 1
                def g(d1, d2): r = e.copy(); r[:, o1] -= d1; r[:, o2] -= d2; return idx[r[:, 0], r[:, 1], r[:, 2]]
                q = np.stack([g(1, 1), g(0, 1), g(0, 0), g(1, 0)], 1); Q.append(q[:, ::-1] if flip else q)
        Q = np.concatenate(Q); return V, np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]])
def ell(c, r, R=None):
    c, r = np.array(c, float), np.array(r, float)
    def f(x, y, z):
        p = [x - c[0], y - c[1], z - c[2]]
        if R is not None: p = [p[0] * R[0][k] + p[1] * R[1][k] + p[2] * R[2][k] for k in range(3)]   # R 의 열 = 제 축
        k0 = np.sqrt((p[0] / r[0]) ** 2 + (p[1] / r[1]) ** 2 + (p[2] / r[2]) ** 2); k1 = np.sqrt((p[0] / r[0] ** 2) ** 2 + (p[1] / r[1] ** 2) ** 2 + (p[2] / r[2] ** 2) ** 2); return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
    m = r.max() if R is not None else r; return f, c - m, c + m
def rbox(c, hs, r, R=None):
    c, hs = np.array(c, float), np.array(hs, float)
    def f(x, y, z):
        p = [x - c[0], y - c[1], z - c[2]]
        if R is not None: p = [p[0] * R[0][k] + p[1] * R[1][k] + p[2] * R[2][k] for k in range(3)]
        q = [np.abs(p[k]) - hs[k] + r for k in range(3)]; return np.sqrt(sum(np.maximum(a, 0) ** 2 for a in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - r
    m = np.linalg.norm(hs) if R is not None else hs; return f, c - m, c + m
def tube(pts, up=(0, 1, 0), n=20, e=2., cap=True):
    """길 따라 가는 납작관: pts = [x, y, z, a, b] (a = 옆 반지름, b = up 쪽 반지름), e = 단면 네모짐"""
    P = spline(pts, n); C, A, B = P[:, :3], np.maximum(P[:, 3], 1e-3), np.maximum(P[:, 4], 1e-3); up = np.asarray(up, float); U = np.broadcast_to(up, C.shape) if up.ndim == 1 else spline(up, n)
    def f(x, y, z, mg=.045):
        X, Y, Z = x.ravel(), y.ravel(), z.ravel(); out = np.full((len(X), len(Y), len(Z)), 1e3, np.float32)
        for i in range(n - 1):
            a, d = C[i], C[i + 1] - C[i]; mr = max(A[i], A[i + 1], B[i], B[i + 1]) + mg; lo, hi = np.minimum(a, C[i + 1]) - mr, np.maximum(a, C[i + 1]) + mr; sl = tuple(slice(np.searchsorted(q, l), np.searchsorted(q, h, 'right')) for q, l, h in zip((X, Y, Z), lo, hi))
            if any(q.stop <= q.start for q in sl): continue
            x_, y_, z_ = X[sl[0]][:, None, None], Y[sl[1]][None, :, None], Z[sl[2]][None, None, :]; L = d @ d; t = np.clip(((x_ - a[0]) * d[0] + (y_ - a[1]) * d[1] + (z_ - a[2]) * d[2]) / max(L, 1e-12), 0, 1).astype(np.float32); T = d / np.sqrt(max(L, 1e-12)); u = U[i] - T * (U[i] @ T); u /= np.linalg.norm(u); s_ = np.cross(u, T)
            q = [x_ - a[0] - d[0] * t, y_ - a[1] - d[1] * t, z_ - a[2] - d[2] * t]; pu = q[0] * u[0] + q[1] * u[1] + q[2] * u[2]; ps = q[0] * s_[0] + q[1] * s_[1] + q[2] * s_[2]; pt = q[0] * T[0] + q[1] * T[1] + q[2] * T[2]
            ra = A[i] + (A[i + 1] - A[i]) * t; rb = B[i] + (B[i + 1] - B[i]) * t; mn = np.minimum(ra, rb)
            if e == 2: k0 = np.sqrt((ps / ra) ** 2 + (pu / rb) ** 2 + (pt / mn) ** 2); k1 = np.sqrt((ps / ra ** 2) ** 2 + (pu / rb ** 2) ** 2 + (pt / mn ** 2) ** 2); q = np.where(k0 < 1e-4, -mn, k0 * (k0 - 1) / np.maximum(k1, 1e-6))
            else: k0 = (np.abs(ps / ra) ** e + np.abs(pu / rb) ** e + np.abs(pt / mn) ** e) ** (1 / e); q = (k0 - 1) * mn
            out[sl] = np.minimum(out[sl], q)
        return out
    m = np.maximum(A, B)[:, None]; return f, (C - m).min(0), (C + m).max(0)
def loft(rows, e=2.4, n=64):
    """가로 단면을 쌓은 덩어리: rows = [y, x 가운데, 반 너비, z 뒤, z 앞(, 네모짐)] 아래→위"""
    R = np.asarray(rows, float); y = np.linspace(R[0, 0], R[-1, 0], n); from scipy.interpolate import PchipInterpolator as PC
    G = np.stack([PC(R[:, 0], R[:, k])(y) for k in range(1, R.shape[1])], 1); lo = np.array([(G[:, 0] - G[:, 1]).min(), y[0], G[:, 2].min()]); hi = np.array([(G[:, 0] + G[:, 1]).max(), y[-1], G[:, 3].max()])
    def f(x, yy, z):
        v = yy.ravel(); g = [np.interp(v, y, G[:, k]).reshape(yy.shape).astype(np.float32) for k in range(G.shape[1])]; cz, rz = (g[2] + g[3]) / 2, np.maximum((g[3] - g[2]) / 2, 1e-3); rx = np.maximum(g[1], 1e-3); ee = g[4] if G.shape[1] > 4 else e
        k0 = (np.abs((x - g[0]) / rx) ** ee + np.abs((z - cz) / rz) ** ee) ** (1 / ee); d = (k0 - 1) * np.minimum(rx, rz) * .9; dy = np.maximum(y[0] - yy, yy - y[-1]); return np.maximum(d, dy)
    return f, lo, hi
def smooth_mesh(P, T, n=3, lam=.5):
    import scipy.sparse as sp; N = len(P); i = np.r_[T[:, 0], T[:, 1], T[:, 2]]; j = np.r_[T[:, 1], T[:, 2], T[:, 0]]; A = sp.csr_matrix((np.ones(len(i)), (i, j)), (N, N)); A = ((A + A.T) > 0).astype(float); d = np.asarray(A.sum(1)).ravel(); A = sp.diags(1 / np.maximum(d, 1)) @ A
    for _ in range(n): P = P + lam * (A @ P - P); P = P - lam * 1.04 * (A @ P - P)
    return P
