# 색 입히기: 시트 네 방향을 겉면에 비추고 그림 속 명암을 덜어 낸다 + 꼭짓점 가림(AO) · 거칠기 · 금속  → <이름>_col.npz (정점마다 col, ao, rough, metal)
import sys, numpy as np, cv2, ras, sculpt, time
from sdf import S, smooth_mesh
W, n = sys.argv[1:3]; Z = np.load(f'{W}/{n}_high.npz', allow_pickle=True); P, T, lab, names = Z['P'], Z['T'], Z['lab'], list(Z['names']); C = ras.cams(n); sheet, mask = sculpt.load(W, n); t0 = time.time()
N = ras.vnormals(P, T); G = sculpt.Sculpt(P, T, C, [(0, 0, 1)] * 4)
# 가림: 여러 방향에서 본 깊이로 하늘이 얼마나 보이나
def ao(nd=72, res=460):
    g = np.pi * (3 - 5 ** .5); i = np.arange(nd); y = 1 - (i + .5) / nd * 1.55; r = np.sqrt(np.maximum(1 - y * y, 0)); D = np.stack([np.cos(g * i) * r, y, np.sin(g * i) * r], 1); c = (P.min(0) + P.max(0)) / 2; R = np.linalg.norm(P - c, axis=1).max(); a = np.zeros(len(P)); w = np.zeros(len(P)); k = res / (2 * R)
    for d in D:
        u = np.cross([0, 1, .01], d); u /= np.linalg.norm(u); v = np.cross(d, u); q = P - c; XY = np.stack([q @ u, -(q @ v)], 1) * k + res / 2; z = q @ d; f, b, dep = ras.raster(XY, -z + 10, T, res, res); dep = np.where(f < 0, 1e6, dep).astype(np.float32); p = np.clip(XY.astype(int), 0, res - 1); s = (-z + 10) - dep[p[:, 1], p[:, 0]]; vis = 1 - S(.004, .012, s); m = np.maximum(N @ d, 0) * (1.0 if d[1] > -.05 else .55); a += vis * m; w += m
    return a / np.maximum(w, 1e-3)
A = ao(); print('가림', time.time() - t0)
Ns = N.copy(); I = cv2.cvtColor(sheet, cv2.COLOR_BGR2RGB).astype(np.float32) / 255; I = I ** 2.2; stone = n == 'girl'
sym = [names.index(k) for k in names if n == 'girl' or k in ('throne', 'plate', 'hat')]; sy = np.isin(lab, sym)
acc = np.zeros((len(P), 3)); wt = np.zeros(len(P)); base = np.median(I.reshape(-1, 3)[mask[0][::3, ::3].ravel()[:len(I.reshape(-1, 3))]], 0)
def take(v, cam, uvs, ok, nv, gate):
    global acc, wt
    M0 = mask[v][1::3, 1::3].astype(np.uint8); g_ = I[M0 == 0]; bg = np.median(g_[::7], 0); like = (np.abs(I - bg).max(-1) < .16) & (I.max(-1) - I.min(-1) < .05); edge = (cv2.erode(M0, np.ones((15, 15))) == 0); M0[cv2.dilate((like & edge).astype(np.uint8), np.ones((3, 3))) > 0] = 0   # 가장자리에 묻은 바탕색은 버린다
    M = cv2.erode(M0, np.ones((3, 3))).astype(np.float32); inm = sculpt.samp(M, uvs, cv2.INTER_LINEAR); w = ok * S(.18, .75, nv) ** 1.5 * (inm > .95) * gate * S(.08, .28, A) * (1 if stone else P[:, 1] > .036); w = w * EX(v, uvs); m = w > .02; L = np.log(np.maximum(sculpt.samp(I, uvs), .004)); vn = cam.view(Ns); x, y, z = vn.T
    H = np.stack([np.ones(len(P)), x, y, z, x * y, x * z, y * z, x * x - z * z, 3 * y * y - 1, np.log(np.maximum(A, .05)), np.log(np.maximum(A, .05)) ** 2], 1); lum = L.mean(1); ii = np.nonzero(m)[0]; ii = ii[:: max(1, len(ii) // 60000)]
    for _ in range(3):   # 밝기 = 방향 + 가림 (얼룩은 남긴다: 벗어난 점은 덜 믿는다)
        q = H[ii]; r = lum[ii] - (q @ co if _ else np.median(lum[ii])); s_ = np.median(np.abs(r)) * 2 + .05; ww = w[ii] / (1 + (r / s_) ** 2); co = np.linalg.solve((q * ww[:, None]).T @ q + np.eye(11) * 1e-2 * ww.sum() / 100, (q * ww[:, None]).T @ lum[ii])
    sh = H @ co; mid = np.median(sh[m]); k = .82 if stone else .72; Ld = L - k * np.clip(sh - mid, -1.0, .9)[:, None]; acc += np.exp(Ld) * w[:, None]; wt += w; print(v, '덜어낸 명암', np.std(sh[m]).round(3), '남은', np.std(Ld[m].mean(1)).round(3), m.mean().round(3))
def EX(v, uvs):   # 손 · 책이 가린 그림을 옷에 비추지 않는다
    if n != 'sejong': return 1.
    c = lab == names.index('cloth'); R_ = {0: [(66, 258, 108, 308), (182, 328, 310, 382)], 1: [(410, 262, 460, 308), (418, 326, 528, 378)], 2: [(912, 260, 945, 300)], 3: [(1024, 260, 1076, 308)]}[v]; o = np.zeros(len(P), bool)
    for a, b, d, e in R_: o |= (uvs[:, 0] > a) & (uvs[:, 0] < d) & (uvs[:, 1] > b) & (uvs[:, 1] < e)
    return 1. - (o & c)
for v in range(4):
    uv, ok, nv = G.vis(v, .008); take(v, C[v], uv, ok, nv, (1. if v != 3 else .30))
# 못 본 옆면: 대칭인 곳은 반대쪽 옆 그림을 뒤집어 쓴다
c1 = C[1]; C[1] = ras.Cam(-c1.th, c1.s, c1.D, c1.yh, c1.v0, c1.cx); G.cams = C; G.norm(); uv, ok, nv = G.vis(1, .008); uvm = np.stack([2 * c1.cx - uv[:, 0], uv[:, 1]], 1); take(1, C[1], uvm, ok, nv, sy * 1. if n != 'admiral' else .35 * (np.abs(P[:, 0]) > .02)); C[1] = c1
have = wt > .06; col = acc / np.maximum(wt, 1e-6)[:, None]
from scipy.spatial import cKDTree
if (~have).any():   # 어느 그림에도 없는 곳: 가까운 색을 섞고 얼룩을 얹는다
    b = np.nonzero(~have)[0]; g = np.nonzero(have)[0]; g = g[:: max(1, len(g) // 150000)]; X = np.hstack([P, N * .03]); d, j = cKDTree(X[g]).query(X[b], k=24, workers=4); w = 1 / (d + .004); fill = (col[g][j] * w[..., None]).sum(1) / w.sum(1, keepdims=True); rs = np.random.RandomState(4); pk = rs.randint(0, 24, len(b)); far = S(.01, .06, d[:, 0]); col[b] = fill
    s = np.clip(wt[b] / .06, 0, 1)[:, None]; col[b] = col[b] * (1 - s) + np.where(wt[b, None] > 1e-3, acc[b] / np.maximum(wt[b], 1e-6)[:, None], fill) * s
if stone:   # 펼친 책장: 비춘 그림에 남은 그림자를 지우고 고른 돌빛으로
    b = lab == names.index('book'); m_ = np.median(col[have], 0); up = S(.2, .7, N[:, 1]) * b; col = col * (1 - .85 * up)[:, None] + (m_ * 1.04) * (.85 * up)[:, None]
if n == 'sejong': b = lab == names.index('book'); col[b] = col[b] * .3 + np.median(col[have], 0) * .72
lu = col @ [.3, .5, .2]; lo_, hi_ = np.percentile(lu[have], [2, 97.5]); col = col * (np.clip(lu, lo_, hi_) / np.maximum(lu, 1e-5))[:, None]
print('그림에서 온 겉면 %', (have.mean() * 100).round(1), '가운데 색', np.median(col, 0).round(3))
rm = None if stone else np.stack([.72 - .20 * S(.45, .95, A) - .10 * np.isin(lab, [names.index(k) for k in ('head', 'handL', 'handR', 'hat', 'wings', 'helmet', 'finial', 'sword') if k in names]) * S(.5, .9, A), np.full(len(P), .32) * S(.15, .6, A)], 1).astype(np.float32)
np.savez(f'{W}/{n}_col.npz', col=col.astype(np.float32), ao=A.astype(np.float32), have=have, **({} if rm is None else dict(rm=rm))); np.savez(f'{W}/{n}_view.npz', P=P, T=T, col=np.clip(col, 0, 1) * (1 if stone else 1)); print(time.time() - t0)
