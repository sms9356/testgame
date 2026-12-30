# 구운 그림 마무리: 빈 곳 메우기 · 돌/청동 잔결 · 저장 → <이름>_{BC,N,ORM}.png
import sys, json, numpy as np, cv2
from scipy.ndimage import distance_transform_edt as edt
W, n = sys.argv[1:3]; L = lambda k: np.load(f'{W}/{n}_bk_{k}.npy'); C, N, O, P = (L(k) for k in ('C', 'N', 'ORM', 'POS')); lo, hi = map(np.array, json.load(open(f'{W}/{n}_box.json'))); H = C.shape[0]; ok = (C[..., 3] > .5) & (P[..., :3].sum(-1) > 1e-4); ii = edt(~ok, return_indices=True)[1]; f = lambda a: a[ii[0], ii[1], :3].astype(np.float32); C, N, O, P = map(f, (C, N, O, P)); P = P * (hi - lo) + lo
def vn(p, s, seed):   # 자리에 매인 잔결 (이음매가 보이지 않는다)
    q = p / s; i = np.floor(q).astype(np.int64); u = q - i; u = u * u * (3 - 2 * u); r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): h = ((i[..., 0] + a) * 73856093 ^ (i[..., 1] + b) * 19349663 ^ (i[..., 2] + c) * 83492791 ^ seed * 2654435761) & 0xffffffff; h = ((h ^ h >> 15) * 2246822519) & 0xffffffff; v = (h ^ h >> 13 & 0xffff) % 65536 / 32768. - 1; r = r + v * (u[..., 0] if a else 1 - u[..., 0]) * (u[..., 1] if b else 1 - u[..., 1]) * (u[..., 2] if c else 1 - u[..., 2])
    return r
stone = n == 'girl'; n1, n2, n3 = vn(P, .0022, 1), vn(P, .006, 2), vn(P, .03, 3); ao = np.clip(.10 + O[..., 0] ** .8 * .97, 0, 1); lum = C @ [.3, .5, .2]
# 색을 또렷하게 (꼭짓점 색이라 조금 흐리다)
bl = cv2.GaussianBlur(C, (0, 0), 2.0); C = np.clip(C + .55 * (C - bl), .002, 1)
if stone:
    pit = np.clip(n1 * .6 + n2 * .5 - .52, 0, 1) * 2.2; C = C * (1 + .15 * n1 + .08 * n2 + .05 * n3)[..., None] * (1 - .5 * np.clip(pit, 0, 1))[..., None]; h = n1 * .5 + n2 * .7 - pit * 1.6; rough = np.clip(.86 + .06 * n2, .6, 1); metal = 0 * rough; k = .26
else:
    C = C * (1 + .07 * n1 + .07 * n2 + .05 * n3)[..., None]; h = n1 * .35 + n2 * .6; r, g, b = C[..., 0], C[..., 1], C[..., 2]; gr = np.clip((g - r) / np.maximum(lum, .01) * 5 + .1, 0, 1)   # 푸른 녹은 거칠고 금속이 아니다
    rough = np.clip(O[..., 1] + .07 * n2 + .05 * n3 + .22 * gr, .28, .95); metal = np.clip(O[..., 2] * (1 - gr * .9), 0, 1); k = .10
h = h.astype(np.float32); v = N * 2 - 1; gx = cv2.Sobel(h, cv2.CV_32F, 1, 0, ksize=3) * k / 4; gy = cv2.Sobel(h, cv2.CV_32F, 0, 1, ksize=3) * k / 4; v[..., 0] -= gx; v[..., 1] += gy; v /= np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-6)
lo_ = N[..., 2] < .66; v[lo_] = v[lo_] * .3 + [0, 0, .7]; v /= np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-6)   # 어긋나게 구워진 자리는 눕힌다
# 명판 자리: 맨 아래 띠 왼쪽 212 × 97 (글씨 없음)
y0, wp, hp = H - 99, 212, 99; yy, xx = np.mgrid[0:hp, 0:wp].astype(np.float32); rs = np.random.RandomState(5); g1 = cv2.GaussianBlur(rs.normal(size=(hp, wp)).astype(np.float32), (0, 0), 7) * 18; g2 = cv2.GaussianBlur(rs.normal(size=(hp, wp)).astype(np.float32), (0, 0), .7) * 1.4; ver = np.repeat(cv2.GaussianBlur(rs.normal(size=(1, wp)).astype(np.float32), (0, 0), 9) * 5, hp, 0) * (yy / hp) ** .7; ed = np.minimum(np.minimum(xx, wp - 1 - xx), np.minimum(yy, hp - 1 - yy)); e_ = np.clip(1 - ed / 9, 0, 1)
if stone: c_ = np.array([.33, .34, .345]) * (1 + .10 * g1 + .05 * g2 - .16 * np.abs(ver) - .35 * e_ ** 2)[..., None]; r_ = np.clip(.46 + .07 * g1 + .2 * e_, .3, .8); m_ = np.full_like(ed, .85) - .5 * e_ ** 2
else: c_ = np.array([.046, .040, .032]) * (1 + .16 * g1 + .07 * g2 - .12 * np.abs(ver))[..., None] + np.array([.020, .046, .037]) * (np.clip(np.abs(ver) * .15 + e_ ** 2 * .9 + g1 * .12 - .1, 0, 1))[..., None]; r_ = np.clip(.50 + .07 * g1 + .25 * e_ ** 2, .3, .9); m_ = np.clip(.9 - .7 * np.clip(ver * .5 + e_ ** 2, 0, 1), 0, 1)
v[y0:, :wp] = np.stack([g2 * .03, 0 * g2, 1 + 0 * g2], -1); v[y0:, :wp] /= np.linalg.norm(v[y0:, :wp], axis=-1, keepdims=True); C[y0:, :wp] = np.clip(c_, .002, 1); ao[y0:, :wp] = 1 - .25 * e_; rough = np.broadcast_to(rough, ao.shape).copy(); metal = np.broadcast_to(metal, ao.shape).copy(); rough[y0:, :wp] = r_; metal[y0:, :wp] = m_
s = np.where(C <= .0031308, C * 12.92, 1.055 * C ** (1 / 2.4) - .055)
for a, t in ((s, 'BC'), (v * .5 + .5, 'N'), (np.stack([ao, rough, metal], -1), 'ORM')): cv2.imencode('.png', (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)[..., ::-1])[1].tofile(f'{W}/{n}_{t}.png')
print(n, '색 가운데', np.median(s[ok], 0).round(3), '가림', np.median(ao[ok]).round(2), '채움 %', (ok.mean() * 100).round(1))
