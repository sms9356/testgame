# 이어 붙는 돌 그림 (손으로 만든 무늬): 화강석 .6 m · 콩자갈 콘크리트 .5 m  → <폴더>/granite_*.png, pebble_*.png (512)
import sys, numpy as np, cv2
from scipy.spatial import cKDTree
O = sys.argv[1]; R = 512; yy, xx = np.mgrid[0:R, 0:R]; XY = np.stack([xx.ravel(), yy.ravel()], 1) + .5; rs = np.random.RandomState(20081019)
def blur(a, s): return cv2.GaussianBlur(np.tile(a, (3, 3) + (1,) * (a.ndim - 2)).astype(np.float32), (0, 0), s)[R:2 * R, R:2 * R]
def noise(s): a = blur(rs.normal(size=(R, R)), s); return (a - a.mean()) / a.std()
def cells(n): p = rs.uniform(0, R, (n, 2)); w = np.stack([noise(3), noise(3)], -1).reshape(-1, 2) * 1.1; d, i = cKDTree(p, boxsize=R).query((XY + w) % R, k=2); return i[:, 0].reshape(R, R), (d[:, 1] - d[:, 0]).reshape(R, R), d[:, 0].reshape(R, R)
def out(n, col, h, rough, k): 
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; N = np.stack([-gx, gy, np.ones_like(h)], -1); N /= np.linalg.norm(N, axis=-1, keepdims=True); ao = np.clip(1 - np.maximum(blur(h, 5) - h, 0) * .5, .4, 1)
    for a, s in ((col, 'BC'), (N * .5 + .5, 'N'), (np.stack([ao, rough, np.zeros_like(ao)], -1), 'ORM')): cv2.imencode('.png', (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)[..., ::-1])[1].tofile(f'{O}/{n}_{s}.png')
# 화강석: 장석(희끗) · 석영(잿빛) · 운모(검정) 알갱이 2~5 mm, 잔다듬 거죽
i, e, d = cells(40000); t = rs.uniform(size=40000); pal = np.array([[.80, .785, .75], [.74, .715, .68], [.63, .63, .62], [.54, .545, .545], [.36, .35, .34]]); kind = np.digitize(t, [.38, .66, .85, .935]); c = pal[kind] + rs.normal(0, .035, (40000, 1)); col = c[i]; col = blur(col, .55); col *= (1 + .035 * noise(40) + .02 * noise(9))[..., None]
h = blur(np.where(kind[i] == 4, -.5, rs.normal(0, .35, 40000)[i]), .8) + .35 * noise(1.6) + .4 * noise(5); out('granite', col * .93, h, np.clip(.80 + .05 * noise(3) - .14 * (kind[i] == 2), .5, .95), .30)
# 콩자갈: 자갈 5~14 mm 가 시멘트 위로 드러난다
n = 1500; p = rs.uniform(0, R, (n, 2)); r = rs.gamma(3.2, .75, n) + 1.5; tr = cKDTree(p, boxsize=R); order = np.argsort(-r); ok = np.zeros(n, bool)
for a in order:
    q = [b for b in tr.query_ball_point(p[a], r[a] + 14) if ok[b] and np.linalg.norm((p[a] - p[b] + R / 2) % R - R / 2) < (r[a] + r[b]) * .88]; ok[a] = not q
p, r = p[ok], r[ok]; w = np.stack([noise(4), noise(4)], -1).reshape(-1, 2) * 1.0; dd, ii = cKDTree(p, boxsize=R).query((XY + w) % R, k=4); f = (dd / r[ii]); j = f.argmin(1); f = f.min(1).reshape(R, R); ii = ii[np.arange(len(ii)), j].reshape(R, R); dome = np.sqrt(np.clip(1 - f ** 2, 0, 1)); inn = np.clip((1 - f) * 6, 0, 1)
pc = np.array([[.62, .58, .52], [.50, .47, .43], [.70, .66, .60], [.50, .43, .37], [.62, .52, .44], [.46, .46, .45], [.74, .72, .68]])[rs.randint(0, 7, len(p))] * rs.uniform(.85, 1.1, (len(p), 1)); cem = np.array([.585, .56, .505]) * (1 + .09 * noise(1.1) + .07 * noise(6) + .05 * noise(30))[..., None]; gone = rs.uniform(size=len(p)) < .22; g = gone[ii]
col = cem * (1 - inn[..., None]) + pc[ii] * (1 + .05 * noise(1.2))[..., None] * inn[..., None]; col[g & (inn > .1)] = (cem * .55)[g & (inn > .1)]; h = np.where(g, -dome * 1.6, dome * 1.8) * inn + .34 * noise(1.1) + .5 * noise(3); col *= (1 - .18 * np.clip(1 - np.abs(f - 1.05) * 5, 0, 1))[..., None]; out('pebble', blur(col, .5), blur(h, .7), np.clip(.90 - .16 * inn + .03 * noise(2), .5, 1), .34)
