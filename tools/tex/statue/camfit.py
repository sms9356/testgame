# 시트 카메라 다듬기: 바탕 덩어리 윤곽이 그림과 가장 많이 겹치는 자리 · 거리 · 돌린 각을 찾는다
import sys, pickle, numpy as np, cv2, ras, sculpt
W, n = sys.argv[1], sys.argv[2]; sheet, mask = sculpt.load(W, n); C = ras.cams(n); parts = pickle.load(open(f'{W}/{n}_parts.pkl', 'rb')); rows = dict(girl=[508, 508, 508, 514], sejong=[518, 520, 526, 520], admiral=[425, 425, 425, 425])[n]
P = np.concatenate([p for p, t in parts.values()]); o = 0; T = []
for p, t in parts.values(): T.append(t + o); o += len(p)
T = np.concatenate(T); M = [cv2.resize(m.astype(np.uint8), None, fx=2 / 3, fy=2 / 3, interpolation=cv2.INTER_NEAREST) > 0 for m in mask]
key = np.round(P / .006).astype(int); _, u, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); P = P[u]; T = inv[T]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; T = np.unique(np.sort(T, 1), axis=0); print(len(T))
def score(x):
    s, D, yh, v0 = x[:4]; t = 0
    for v in range(4):
        c = ras.Cam(C[v].th if v < 3 else x[8], s, D, yh, v0, x[4 + v]); uv, z = c.proj(P); x0 = v * 672; f, b, d = ras.raster(uv * 2 - [x0, 0], -z + 50, T, 672, 1100); A = f >= 0; m = M[v][:1100, x0:x0 + 672].copy(); r = rows[v] * 2; A[r:] = 0; m[r:] = 0; t += (A & m).sum() / (A | m).sum()
    return t / 4
x = np.array([C[0].s, C[0].D, C[0].yh, C[0].v0, *[c.cx for c in C], C[3].th], float); st = np.array([4, 1.5, .1, 2, 1, 1, 1, 1.5, 3.]); b = score(x); print(b)
for it in range(int(sys.argv[3]) if len(sys.argv) > 3 else 3):
    for i in range(9):
        for sg in (1, -1):
            while True:
                y = x.copy(); y[i] += sg * st[i]
                if i == 2: y[3] += -sg * st[2] * y[0]   # 눈높이를 바꾸면 줄도 함께
                e = score(y)
                if e > b + 1e-5: b, x = e, y
                else: break
    st *= .5; print(it, round(b, 4), x.round(2).tolist(), flush=True)
