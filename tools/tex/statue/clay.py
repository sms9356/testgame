# 조각 가까이 보기(점토): python clay.py <작업 폴더> <이름> <결과> "돌린각:x:y:z:화면폭 m:눈높이,…"
import sys, numpy as np, cv2, ras
W, n, o, V = sys.argv[1:5]; Z = np.load(f'{W}/{n}_high.npz', allow_pickle=True); P, T = Z['P'], Z['T']; L = []
for v in V.split(','):
    th, x, y, z, w, e = map(float, v.split(':')); s = 560 / w; c = ras.Cam(th, s, 2.2, e, 0, 0); uv, _ = c.proj(np.array([[x, y, z]])); u0, v0 = uv[0]; im, _ = ras.draw(c, P, T, (u0 - 280, v0 - 340, u0 + 280, v0 + 340), 1); L.append(im)
cv2.imencode('.jpg', np.concatenate(L, 1), [1, 92])[1].tofile(o)
