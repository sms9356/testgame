# 그림(시트)을 보며 새기는 도구: 시트 위에 그린 선 · 테두리를 그 방향에서 보이는 겉면에 돋우고 판다. 색 입히기도 같은 투영을 쓴다
import numpy as np, cv2, ras
from sdf import S, smooth_mesh
def samp(img, uv, mode=cv2.INTER_CUBIC):
    n = len(uv); w = int(np.ceil(n ** .5)); q = np.zeros((w * w, 2), np.float32); q[:n] = uv; r = cv2.remap(img.astype(np.float32), q[:, 0].reshape(w, w), q[:, 1].reshape(w, w), mode, borderMode=cv2.BORDER_REPLICATE); return r.reshape(w * w, *r.shape[2:])[:n]
class Sculpt:
    def __init__(s, P, T, cams, zoom): s.P, s.T, s.cams, s.zoom, s.K = P.copy(), T, cams, zoom, 6; s.norm()
    def norm(s): s.N = ras.vnormals(s.P, s.T); s._v = {}
    def vis(s, v, tol=.012):
        if v in s._v: return s._v[v]
        c = s.cams[v]; uv, z = c.proj(s.P); k = 2.5; o = uv.min(0) - 4; w, h = (np.ceil((uv.max(0) + 4 - o) * k)).astype(int); f, b, d = ras.raster((uv - o) * k, -z + 50, s.T, w, h); d = np.where(f < 0, 1e9, d); d = cv2.erode(d.astype(np.float32), np.ones((3, 3)))   # 가장 가까운 깊이
        q = np.clip(np.round((uv - o) * k).astype(int), 0, [w - 1, h - 1]); ok = (-z + 50) < cv2.dilate(np.where(d > 1e8, -1e9, d).astype(np.float32), np.ones((3, 3)))[q[:, 1], q[:, 0]] + tol; nv = c.view(s.N)[:, 2]; s._v[v] = (uv, ok, nv); return s._v[v]
    def z2uv(s, v, pts): x0, y0, k = s.zoom[v]; return np.asarray(pts, float) / k + [x0, y0]
    def curve(s, pts, n=60):
        from sdf import spline
        return spline(pts, max(n, 8 * len(pts))) if len(pts) > 2 else np.linspace(pts[0], pts[1], n)
    def put(s, d, mask=None): s.P = s.P + s.N * (d if mask is None else d * mask)[:, None]; s.norm()
    def wv(s, v, lo=.12, hi=.45): uv, ok, nv = s.vis(v); return ok * S(lo, hi, nv)
    def strokes(s, v, L, mir=False, sel=None):
        """L = [(점들(확대 그림 픽셀), 깊이 m(+ 돋움 / - 팜), 너비 px(시트), 끝 가늘게(0~1))]"""
        uv, ok, nv = s.vis(v); w = s.wv(v); tot = np.zeros(len(s.P)); idx = np.nonzero(w > .01)[0] if sel is None else np.nonzero((w > .01) & sel)[0]; U = uv[idx]; cx = s.cams[v].cx
        for q in L:
            pts, dep, wd = q[:3]; tp = q[3] if len(q) > 3 else 1.; C0 = s.curve(s.z2uv(v, pts))
            for m in ((0, 1) if mir else (0,)):
                C = C0 if not m else np.stack([2 * cx - C0[:, 0], C0[:, 1]], 1); b = (U > C.min(0) - 3 * wd).all(1) & (U < C.max(0) + 3 * wd).all(1); u = U[b]
                if not len(u): continue
                a, d = C[:-1], np.diff(C, axis=0); L2 = np.maximum((d ** 2).sum(1), 1e-9); best = np.full(len(u), 1e9); tt = np.zeros(len(u))
                for i in range(len(a)): t = np.clip(((u - a[i]) @ d[i]) / L2[i], 0, 1); e = ((u - a[i] - t[:, None] * d[i]) ** 2).sum(1); g = e < best; best[g] = e[g]; tt[g] = (i + t[g]) / len(a)
                tot[idx[b]] += dep * np.exp(-best / wd ** 2 * 1.4) * (1 - tp + tp * np.sin(np.pi * np.clip(tt, .02, .98)) ** .6)
        s.put(tot * w)
    def reliefs(s, v, L, mir=False, sel=None):
        """L = [(테두리 점들, 높이 m, 가장자리 px, 곡선?)]"""
        uv, ok, nv = s.vis(v); w = s.wv(v, .02, .25); tot = np.zeros(len(s.P)); k = 6; cx = s.cams[v].cx
        for q in L:
            pts, h, e = q[:3]; C0 = s.z2uv(v, pts); C0 = s.curve(np.vstack([C0, C0[:1]])) if len(q) > 3 and q[3] else C0
            for m in ((0, 1) if mir else (0,)):
                C = C0 if not m else np.stack([2 * cx - C0[:, 0], C0[:, 1]], 1); o = C.min(0) - 8; sz = np.ceil((C.max(0) + 8 - o) * k).astype(int); M = np.zeros((sz[1], sz[0]), np.uint8); cv2.fillPoly(M, [np.round((C - o) * k).astype(np.int32)], 1); d = (cv2.distanceTransform(M, cv2.DIST_L2, 5) - cv2.distanceTransform(1 - M, cv2.DIST_L2, 5)) / k
                p = np.round((uv - o) * k).astype(int); b = (p >= 0).all(1) & (p < sz).all(1); tot[b] += h * S(-e, e, d[p[b, 1], p[b, 0]])
        s.put(tot * w * (1 if sel is None else sel))
    def inside(s, v, pts, curve=False):
        uv, ok, nv = s.vis(v); C = s.z2uv(v, pts); C = s.curve(np.vstack([C, C[:1]])) if curve else C; k = 4; M = np.zeros((756 * k, 1344 * k), np.uint8); cv2.fillPoly(M, [np.round(C * k).astype(np.int32)], 1); p = np.clip(np.round(uv * k).astype(int), 0, [1344 * k - 1, 756 * k - 1]); return (M[p[:, 1], p[:, 0]] > 0) & ok
    def photo(s, v, sheet, amp, lo, hi, sel=None, clip=2.2, gamma=1., mask=None):
        """그림 밝기의 가운데 잔무늬(폭 lo ~ hi px)를 높낮이로: 어두운 골 = 파임"""
        g = cv2.cvtColor(sheet, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255; g = np.log(np.maximum(g, .03)); M = np.ones_like(g) if mask is None else cv2.erode(mask.astype(np.float32), np.ones((3, 3)))
        bl = lambda a, r: cv2.GaussianBlur(a * M, (0, 0), r) / np.maximum(cv2.GaussianBlur(M, (0, 0), r), 1e-3); h = bl(g, lo) - bl(g, hi); sd = np.sqrt(np.mean(h[M > 0] ** 2)); h = np.clip(h / sd, -clip, clip); uv, ok, nv = s.vis(v); q = samp(h, uv); return q * s.wv(v, .25, .6) * amp * (1 if sel is None else sel)
    def fit(s, mask, views, it=6, reach=10, sig=.03, step=.8, freeze=None, zmask=None):
        """윤곽 맞추기: 그 방향의 테두리에 닿는 점을 그림 윤곽까지 밀고, 이웃은 부드럽게 따라온다. mask = 3배 윤곽"""
        from scipy.spatial import cKDTree
        for i in range(it):
            v = views[i % len(views)]; c = s.cams[v]; uv, z = c.proj(s.P); k = 3; n = np.zeros((756 * k, 1344 * k), np.uint8); f, b, d = ras.raster(uv * k, -z + 50, s.T, 1344 * k, 756 * k); A = (f >= 0).astype(np.uint8); M = mask[v].astype(np.uint8); sd = lambda m: cv2.distanceTransform(m, cv2.DIST_L2, 5) - cv2.distanceTransform(1 - m, cv2.DIST_L2, 5)
            DA, DM = sd(A), cv2.GaussianBlur(sd(M), (0, 0), 2); q = np.clip(np.round(uv * k).astype(int), 1, [1344 * k - 2, 756 * k - 2]); nv = c.view(s.N); e = np.nonzero((np.abs(DA[q[:, 1], q[:, 0]]) < 3) & (np.abs(nv[:, 2]) < .5))[0]
            if zmask is not None: e = e[zmask(uv[e], s.P[e])]
            g = DM[q[e, 1], q[e, 0]] / k; gx = (DM[q[e, 1], q[e, 0] + 1] - DM[q[e, 1], q[e, 0] - 1]) / 2; gy = (DM[q[e, 1] + 1, q[e, 0]] - DM[q[e, 1] - 1, q[e, 0]]) / 2; G = np.stack([gx, gy], 1); G /= np.maximum(np.linalg.norm(G, axis=1, keepdims=True), 1e-3); m = (np.abs(g) < reach); e, g, G = e[m], g[m], G[m]; al = np.abs((G * nv[e][:, :2] * [1, -1]).sum(1)); g = g * S(.2, .6, al)
            dv = -G * g[:, None] / c.s; t = np.radians(c.th); D = np.stack([dv[:, 0] * np.cos(t), -dv[:, 1], -dv[:, 0] * np.sin(t)], 1)
            if len(e) < 20: continue
            # 드물게 뽑아 부드럽게 번지기
            key = np.round(s.P[e] / .008).astype(int); _, u, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); cn = np.bincount(inv); X = np.stack([np.bincount(inv, s.P[e, a]) / cn for a in range(3)], 1); DD = np.stack([np.bincount(inv, D[:, a]) / cn for a in range(3)], 1); tr = cKDTree(X); ff = np.nonzero(freeze < 1)[0] if freeze is not None else np.arange(len(s.P)); dd, j = tr.query(s.P[ff], k=12, distance_upper_bound=sig * 2.4, workers=4); ok = np.isfinite(dd); w = np.where(ok, np.exp(-(np.where(ok, dd, 9) / sig) ** 2 * 1.5), 0); j = np.where(ok, j, 0); W = w.sum(1, keepdims=True); mv = (DD[j] * w[..., None]).sum(1) / np.maximum(W, 1e-9) * np.exp(-(np.where(ok[:, :1], dd[:, :1], 9) / sig) ** 2 * 1.2)
            if freeze is not None: q_ = np.zeros_like(s.P); q_[ff] = mv; mv = q_ * (1 - freeze)[:, None]
            s.P = s.P + mv * step; s.norm()
def iou(cams, mask, P, T, rows=None):
    """네 방향 윤곽 겹침률 %"""
    o = []
    for v, c in enumerate(cams):
        uv, z = c.proj(P); f, b, d = ras.raster(uv * 3, -z + 50, T, 4032, 2268); A = f >= 0; M = mask[v].copy()
        if rows: r = int(rows[v] * 3); A[r:] = False; M[r:] = False
        o.append(100 * (A & M).sum() / (A | M).sum())
    return np.round(o, 1)
def over(cams, mask, P, T, boxes, sheet, k=2.4, path=None, col=None):
    """위: 시트 · 가운데: 점토 · 아래: 윤곽 겹침 (빨강 = 모형만, 파랑 = 그림만)"""
    A, B, C = [], [], []
    for v, c in enumerate(cams):
        x0, y0, x1, y1 = boxes[v]; im, f = ras.draw(c, P, T, boxes[v], k, col=col); h, w = im.shape[:2]; A.append(cv2.resize(sheet[y0:y1, x0:x1], (w, h), interpolation=cv2.INTER_CUBIC)); B.append(im); M = cv2.resize(mask[v][y0 * 3:y1 * 3, x0 * 3:x1 * 3].astype(np.uint8), (w, h)) > 0; F = f >= 0; q = np.full((h, w, 3), 255, np.uint8); q[M & F] = (190, 190, 190); q[M & ~F] = (230, 90, 30); q[F & ~M] = (40, 40, 230); C.append(q)
    g = np.concatenate([np.concatenate(r, 1) for r in (A, B, C)]); cv2.imencode('.jpg', g, [1, 90])[1].tofile(path)
def load(W, n):
    sheet = cv2.imdecode(np.fromfile(f'{W}/od_{n}_sheet.jpg', np.uint8), 1); m = np.load(f'{W}/mask_{n}.npz')['m']; M = []
    for v in range(4):
        q = np.zeros_like(m); q[:, v * 1008:(v + 1) * 1008] = m[:, v * 1008:(v + 1) * 1008]
        if n == 'girl':   # 밝은 정수리가 배경에 묻힌 곳: 머리 윗부분은 볼록하게 채운다
            t = q[:390].astype(np.uint8); c, _ = cv2.findContours(t, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); h = cv2.convexHull(np.concatenate(c)); cv2.fillPoly(t, [h], 1); q[:390] = t > 0
        M.append(q)
    if n == 'admiral':   # 칼과 몸 · 다리 사이로 보이는 바탕
        g = cv2.resize(sheet, None, fx=3, fy=3, interpolation=cv2.INTER_CUBIC).astype(np.float32); bg = cv2.GaussianBlur(np.where((m > 0)[..., None], 0, g), (0, 0), 60) / np.maximum(cv2.GaussianBlur(np.where(m > 0, 0, 1).astype(np.float32), (0, 0), 60), 1e-3)[..., None]; like = (g.min(-1) > 165) & (np.abs(g - bg).max(-1) < 26) & (g.max(-1) - g.min(-1) < 14); like = cv2.morphologyEx(like.astype(np.uint8), cv2.MORPH_OPEN, np.ones((7, 7))) > 0; like[1290:] = False; M = [q & ~like for q in M]
    return sheet, M
