# 화단 · 산울타리 텍스처 두 장: plant_leaf_map (1024 · 잎 · 꽃 알파 조각) · plant_base_map/_normal (1024 · 512 · 잎 속 · 흙 · 벽돌 · 줄기 · 이끼 · 돌)
#   원본: 구상 그림(ref 폴더의 atlas_leaves · atlas_flowers · plant_marigold · plant_salvia · bed_brick · pond_edge_detail) — 회색 바탕과 그림자를 걷어 내고 조각만 오려 쓴다
#   python tools/yard/mk_plant_tex.py <ref 폴더>  → assets/tex/plant_*.webp · tools/yard/cells.json (칸 자리 = plantModels.js CELL · 시험이 대조)
import sys, os, json, numpy as np, cv2
from PIL import Image
from scipy.ndimage import gaussian_filter, label, distance_transform_edt
REF = sys.argv[1]; HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../../assets/tex'); rng = np.random.default_rng(20081019)
im = lambda n: np.asarray(Image.open(f'{REF}/{n}.webp').convert('RGB')).astype(np.float32) / 255
sm = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
lum = lambda a: a @ np.array([.299, .587, .114], np.float32)
hsv = lambda a: cv2.cvtColor(np.clip(a, 0, 1).astype(np.float32), cv2.COLOR_RGB2HSV)
SRC = {}
def src(n): return SRC.setdefault(n, im(n))
# 오리기: 회색 바탕 · 회색 그림자는 색이 없다 → 색의 세기(Lab a · b)와 아주 어두운 곳만 남긴다
def cut(n, x1, y1, x2, y2, lo=11, hi=21, dark=88, hue=None, keep=1, grow=0):
    a = src(n)[y1:y2, x1:x2].copy(); lab = cv2.cvtColor(a, cv2.COLOR_RGB2Lab); bg = np.median(src(n)[:40].reshape(-1, 3), 0).reshape(1, 1, 3).astype(np.float32); lb = cv2.cvtColor(bg, cv2.COLOR_RGB2Lab)[0, 0]
    ch = np.hypot(lab[..., 1] - lb[1], lab[..., 2] - lb[2]); al = np.maximum(sm(ch, lo, hi), sm(dark / 255 * 100 - lab[..., 0], 0, 8))
    if hue is not None: h = hsv(a); al *= hue(h[..., 0], h[..., 1], h[..., 2])
    if grow: al = cv2.morphologyEx(al, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (grow, grow)))
    lb2, k = label(al > .4)
    if k: sz = np.bincount(lb2.ravel()); sz[0] = 0; ids = np.argsort(sz)[::-1][:keep]; near = cv2.dilate(np.isin(lb2, ids).astype(np.uint8), np.ones((3, 3))) > 0; al = al * near
    return bleed(a, al)
def bleed(a, al):   # 가장자리 밖으로 잎 색을 번지게 (밉맵에서 회색 테가 안 생긴다)
    solid = cv2.erode((al > .9).astype(np.uint8), np.ones((3, 3))) > 0; solid = solid if solid.any() else al > .5; idx = distance_transform_edt(~solid, return_distances=False, return_indices=True); return np.dstack([a[idx[0], idx[1]] * (1 - solid[..., None]) + a * solid[..., None], al])
def rot(p, deg): h, w = p.shape[:2]; r = int(np.hypot(h, w)) + 4; M = cv2.getRotationMatrix2D((w / 2, h / 2), deg, 1); M[:, 2] += [(r - w) / 2, (r - h) / 2]; q = cv2.warpAffine(p, M, (r, r), flags=cv2.INTER_CUBIC, borderValue=(0, 0, 0, 0)); return trim(np.clip(q, 0, 1))
def trim(p): ys, xs = np.where(p[..., 3] > .3); return p[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
def tint(p, f): q = p.copy(); q[..., :3] = np.clip(f(p[..., :3]), 0, 1); return q
def grade(stops):   # 밝기 → 색 띠
    s = np.array([t for t, _ in stops]); c = np.array([[int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)] for _, h in stops]); return lambda a: np.dstack([np.interp(lum(a), s, c[:, k]) for k in range(3)]).astype(np.float32)
def hs(dh=0, ks=1, kv=1): return lambda a: (lambda h: cv2.cvtColor(np.dstack([(h[..., 0] + dh) % 360, np.clip(h[..., 1] * ks, 0, 1), np.clip(h[..., 2] * kv, 0, 1)]).astype(np.float32), cv2.COLOR_HSV2RGB))(hsv(a))
L, FL, MG, SV = 'atlas_leaves', 'atlas_flowers', 'plant_marigold', 'plant_salvia'
warm = lambda h, s, v: ((h < 62) | (h > 340)).astype(np.float32) * sm(s, .35, .55); red = lambda h, s, v: ((h < 26) | (h > 335)).astype(np.float32) * sm(s, .3, .5)
P = {}
P['box0'], P['box1'] = cut(L, 440, 92, 740, 556, keep=2), cut(L, 880, 92, 1170, 556, keep=2)
P['aza0'], P['aza1'] = cut(L, 445, 615, 760, 1062, keep=3), cut(L, 1295, 628, 1605, 1062, keep=3)
# 쥐똥나무: 회양목 가지를 길게 늘이고 누르스름한 빛 바랜 초록으로 (10월이면 아랫잎이 노랗다)
def privet(p, dh, k): q = tint(p, hs(dh, .82, 1.12)); h, w = q.shape[:2]; y = np.linspace(0, 1, h)[:, None]; m = sm(gaussian_filter(rng.standard_normal((h, w)), 14) * 26 + y * 1.1, .62, 1.25)[..., None] * k; q[..., :3] = q[..., :3] * (1 - m) + (lum(q[..., :3])[..., None] * np.array([1.75, 1.45, .38])).clip(0, 1) * m; return q
P['pri0'], P['pri1'] = privet(cut(L, 1305, 92, 1590, 556, keep=3), -22, .9), privet(P['box1'], -16, .55)
P['cosP'], P['cosM'] = cut(FL, 105, 118, 482, 484, lo=9, hi=15), cut(FL, 903, 118, 1262, 480, lo=34, hi=50)
P['cosW'] = tint(P['cosP'], lambda a: (lambda y, s: y * (1 - s) + a * s)(np.clip(lum(a)[..., None] * 1.0 + .2, 0, .97) * np.array([1., .995, .97]), ((hsv(a)[..., 0] > 30) & (hsv(a)[..., 0] < 75) & (hsv(a)[..., 1] > .35))[..., None].astype(np.float32)))
P['cosS'] = trim(cut(FL, 1380, 122, 1748, 330))
P['mumY'], P['mumS'] = cut(FL, 1180, 428, 1518, 766, lo=20, hi=34, dark=0), cut(FL, 1618, 400, 1944, 580, lo=18, hi=30)
MR = grade([(0, '#160206'), (.4, '#3a0610'), (.62, '#6e1020'), (.8, '#98203a'), (1, '#c4586a')]); P['mumR'], P['mumT'] = tint(P['mumY'], MR), tint(P['mumS'], MR)
P['mumO'] = tint(cut(FL, 960, 718, 1290, 1060, lo=20, hi=34, dark=0), grade([(0, '#2a1c0e'), (.5, '#6a4a22'), (.75, '#a07a34'), (1, '#c8a860')]))   # 시든 국화
P['mar0'] = cut(MG, 1092, 476, 1304, 664, hue=warm, grow=5); P['mar1'] = cut(MG, 868, 326, 1086, 498, hue=warm, grow=5); P['marS'] = cut(MG, 912, 116, 1112, 262)
P['salv'] = rot(cut(SV, 560, 200, 756, 520, lo=9, hi=18, keep=1), -20); P['salu'] = rot(cut(SV, 1278, 205, 1472, 478, lo=9, hi=18, keep=1), 22)
h = P['salu'].shape[0]; P['salv'] = P['salv'][:int(P['salv'].shape[0] * .80)]
g2 = grade([(0, '#1c120c'), (.35, '#5a3a28'), (.6, '#8c6a50'), (1, '#b8a084')]); P['salF'] = tint(P['salu'], g2)   # 진 샐비어
P['cosL'], P['cosN'] = cut(FL, 86, 556, 508, 1044, lo=8, hi=16, keep=2), rot(cut(FL, 515, 562, 940, 1046, lo=8, hi=16, keep=2), 28)
P['mumL'], P['mumM'] = cut(FL, 1440, 688, 1676, 1052), rot(cut(FL, 1696, 704, 1946, 1050), 24)
P['marL'] = rot(cut(MG, 1284, 792, 1410, 978), 158); P['salL'] = rot(cut(SV, 1304, 670, 1436, 862), 146)
P['salL'] = P['salL'] if P['salL'][:P['salL'].shape[0] // 2, :, 3].sum() < P['salL'][P['salL'].shape[0] // 2:, :, 3].sum() else P['salL'][::-1]
P['dry'] = tint(P['mumL'], grade([(0, '#1a100a'), (.3, '#4a3020'), (.6, '#8a6844'), (1, '#c0a070')]))
# 낙엽 3: 은행 · 벚 · 느티 — 부채꼴과 잎 모양을 직접 그린다
def leaf(kind):
    n = 192; y, x = np.mgrid[0:n, 0:n].astype(np.float32); X, Y = (x - n / 2) / (n / 2), (n * .86 - y) / (n * .8); a = np.arctan2(X, Y + 1e-6); r = np.hypot(X, Y); nz = gaussian_filter(rng.standard_normal((n, n)), 9) * 9
    if kind == 'g': al = sm(1.02 + .05 * np.cos(a * 9) - .22 * np.exp(-(a / .09) ** 2) - r, 0, .03) * sm(1.12 - np.abs(a), 0, .04) * (r > .06); al = np.maximum(al, (np.abs(X) < .018) * (Y < .1) * (Y > -.16)); v = .82 + .12 * np.cos(a * 60) * sm(r, .1, .5) + nz * .16; c = np.array([.86, .66, .14]) * v[..., None]; c[sm(nz + r * .6, .6, .9) > .6] *= [.72, .62, .6]
    else: w = .46 * np.sin(np.clip(Y, 0, 1) ** .8 * np.pi) ** .85 * (1 + .05 * np.sin(Y * 90)); al = sm(w - np.abs(X), 0, .02) * (Y > 0) * (Y < 1); al = np.maximum(al, (np.abs(X) < .02) * (Y < .1) * (Y > -.16)); rib = np.exp(-(X / .022) ** 2) * .3 + .1 * np.cos((Y * 1.0 - np.abs(X) * .8) * 52); c = (np.array([.62, .20, .07]) if kind == 'c' else np.array([.46, .29, .12])) * (.84 + rib + nz * .34)[..., None]
    return bleed(np.clip(c, 0, 1).astype(np.float32), al.astype(np.float32))
P['leafG'], P['leafC'], P['leafZ'] = leaf('g'), leaf('c'), leaf('z')
# 부들 · 창포 잎: 긴 칼 모양 세 가닥 (초록 · 누런 끝)
def blade(k):
    H, W = 460, 96; o = np.zeros((H, W, 4), np.float32); y, x = np.mgrid[0:H, 0:W].astype(np.float32); t = 1 - y / H
    cx = W / 2 + (np.sin(t * 2.2 + k) - np.sin(k)) * 10; w = 15 * np.clip(1 - t, 0, 1) ** .55 + 1.2; u = (x - cx) / w; al = sm(1.02 - np.abs(u), 0, .12); nz = gaussian_filter(rng.standard_normal((H, W)), (26, 5)) * 9
    dry = sm(t * 1.1 + nz * .35 + (np.abs(u) - .5) * .25 + (.35 if k > 1 else -.05), .62, 1.0)[..., None]; g = np.array([.29, .40, .13]) * (.74 + .3 * np.cos(u * 16)[..., None] * .35 + .3 * t[..., None]); b = np.array([.66, .50, .20]) * (.8 + .12 * np.cos(u * 18)[..., None]); o[..., :3] = np.clip(g * (1 - dry) + b * dry, 0, 1); o[..., 3] = al; return bleed(o[..., :3], al)
P['reed0'], P['reed1'] = blade(0), blade(2)
# ── 잎 아틀라스 배치 ──
A = np.zeros((1024, 1024, 4), np.float32); CELL = {}
def put(k, x, y, w, h, fit='c', src_=None, pad=5):
    p = P[src_ or k]; H_, W_ = p.shape[:2]; s = min((w - 2 * pad) / W_, (h - 2 * pad) / H_); nw, nh = max(1, int(W_ * s)), max(1, int(H_ * s)); pm = p.copy(); q = cv2.resize(pm, (nw, nh), interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC); x0 = x + (w - nw) // 2; y0 = y + (h - nh - pad if fit == 'b' else (h - nh) // 2)
    c = np.zeros((h, w, 4), np.float32); c[y0 - y:y0 - y + nh, x0 - x:x0 - x + nw] = np.clip(q, 0, 1); A[y:y + h, x:x + w] = bleed(c[..., :3], c[..., 3]) if (c[..., 3] > .85).any() else c; CELL[k] = [x0 - 1, y0 - 1, nw + 2, nh + 2]
for i, k in enumerate(['box0', 'box1', 'aza0', 'aza1', 'pri0', 'pri1']): put(k, [0, 162, 330, 520, 700, 862][i], 0, [162, 168, 190, 180, 162, 162][i], 260, 'b')
for i, k in enumerate(['cosP', 'cosW', 'cosM', 'mumY', 'mumR', 'mar0', 'mar1']): put(k, [0, 156, 312, 468, 616, 764, 896][i], 260, [156, 156, 156, 148, 148, 132, 128][i], 156)
for i, k in enumerate(['cosS', 'mumS', 'mumT', 'marS', 'mumO', 'salv', 'salu', 'salF']): put(k, [0, 156, 300, 444, 560, 690, 800, 912][i], 416, [156, 144, 144, 116, 130, 110, 112, 112][i], 184, 'b')
for i, k in enumerate(['cosL', 'cosN', 'mumL', 'mumM', 'marL', 'salL']): put(k, [0, 184, 380, 530, 700, 850][i], 600, [184, 196, 150, 170, 150, 174][i], 214, 'b')
for i, k in enumerate(['leafG', 'leafC', 'leafZ', 'dry']): put(k, [0, 150, 270, 390][i], 814, [150, 120, 120, 130][i], 210, 'c')
for i, k in enumerate(['reed0', 'reed1']): put(k, 540 + i * 60, 814, 60, 210, 'b', pad=3)
# 수련 잎 (V 홈) 둘: 초록 · 누렇게 뜬 것
def lily(k):
    n = 200; y, x = np.mgrid[0:n, 0:n].astype(np.float32); X, Y = (x - n / 2) / (n / 2 - 3), (y - n / 2) / (n / 2 - 3); r, a = np.hypot(X, Y), np.arctan2(Y, X); nz = gaussian_filter(rng.standard_normal((n, n)), 8) * 10
    al = sm(1.0 + .015 * np.sin(a * 7 + k) - r, 0, .03) * np.where(np.abs(a - np.pi / 2) < .30 * np.clip(r * 1.4, 0, 1), 0, 1); vein = np.clip(np.cos(a * 11 + k) - .93, 0, 1) * 12 * sm(r, .05, .3); v = (.72 + .16 * r + nz * .12 + vein * .10)[..., None]
    g = np.array([.25, .37, .13]) * v; br = np.array([.62, .44, .11]) * v; dk = np.array([.26, .15, .06]) * v; m = sm(nz * (1.4 if k else .7) + r * .55 + (.45 if k else -.12), .55, 1.0)[..., None]; e = sm(nz * .9 + r, 1.12, 1.5)[..., None] * (1 if k else .6); c = g * (1 - m) + br * m; c = c * (1 - e) + dk * e; return bleed(np.clip(c, 0, 1).astype(np.float32), al.astype(np.float32))
P['lily0'], P['lily1'] = lily(0), lily(1); put('lily0', 664, 814, 180, 210); put('lily1', 844, 814, 180, 210)
rgba = np.clip(A, 0, 1); cv = lambda a: (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)
Image.fromarray(cv(rgba), 'RGBA').save(f'{OUT}/plant_leaf_map.webp', quality=88, method=6, exact=True, alpha_quality=92)
# ── 바탕 아틀라스 ──
B = np.zeros((1024, 1024, 3), np.float32); HT = np.zeros((1024, 1024), np.float32); BC = {}
def mat(keys, w, h, n, size, dark, tilt=70):   # 잎 속: 가지를 겹겹이 찍는다. 아래 겹일수록 어둡다 · 가로는 이어진다
    c = np.zeros((h, w, 3), np.float32) + np.array(dark, np.float32); z = np.zeros((h, w), np.float32)
    for i in range(n):
        d = i / n; p = P[keys[rng.integers(len(keys))]]; q = rot(p, rng.uniform(-tilt, tilt)); s = size * rng.uniform(.8, 1.15) / max(q.shape[:2]); q = np.clip(cv2.resize(q, None, fx=s, fy=s, interpolation=cv2.INTER_AREA), 0, 1); H_, W_ = q.shape[:2]; x0, y0 = rng.integers(0, w), rng.integers(-H_ // 2, h - H_ // 2)
        ys = np.arange(y0, y0 + H_); ok = (ys >= 0) & (ys < h); ys = ys[ok]; xs = (np.arange(x0, x0 + W_)) % w; q = q[ok]; a = q[..., 3:] ; ix = np.ix_(ys, xs); k = .30 + .62 * d ** 1.6; sh = 1 - .45 * gaussian_filter(q[..., 3], 5)[..., None]; c[ix] = c[ix] * sh; c[ix] = c[ix] * (1 - a) + q[..., :3] * k * a; z[ix] = z[ix] * (1 - a[..., 0]) + (d + .25 * lum(q[..., :3])) * a[..., 0]
    return c, z
def base(k, x, y, w, h, c, z): B[y:y + h, x:x + w] = c; HT[y:y + h, x:x + w] = z; BC[k] = [x, y, w, h]
base('matBox', 0, 0, 512, 256, *mat(['box0', 'box1'], 512, 256, 420, 92, [.03, .045, .02])); base('matAza', 512, 0, 512, 256, *mat(['aza0', 'aza1'], 512, 256, 380, 92, [.05, .035, .025])); base('matPri', 0, 256, 512, 256, *mat(['pri0', 'pri1'], 512, 256, 330, 104, [.04, .045, .02]))
def tile(img, w, h):   # 이음매 없는 칸: 반 칸 밀어 섞기
    im2 = cv2.resize(img, (w, h), interpolation=cv2.INTER_AREA); r = np.roll(im2, (h // 2, w // 2), (0, 1)); y, x = np.mgrid[0:h, 0:w]; m = np.maximum(np.abs(x / w - .5), np.abs(y / h - .5)) * 2; m = sm(m, .55, .95)[..., None]; return im2 * (1 - m) + r * m
def quilt(patches, w, h, n=260, sz=84):   # 깨끗한 조각들을 부드러운 테두리로 겹쳐 찍어 이음매 없는 칸을 만든다 (원본 해상도 그대로)
    m = np.mean([p.reshape(-1, 3).mean(0) for p in patches], 0); c = np.zeros((h, w, 3), np.float32) + m.astype(np.float32); y, x = np.mgrid[0:sz, 0:sz]
    for i in range(n):
        p = patches[rng.integers(len(patches))]; H_, W_ = p.shape[:2]; a, b = rng.integers(0, H_ - sz + 1), rng.integers(0, W_ - sz + 1); q = p[a:a + sz, b:b + sz]; q = q if rng.random() < .5 else q[:, ::-1]; q = q + (m - q.reshape(-1, 3).mean(0)) * .7
        e = np.minimum(np.minimum(x, sz - 1 - x), np.minimum(y, sz - 1 - y)) + gaussian_filter(rng.standard_normal((sz, sz)), 5) * 60; al = sm(e, 4, 16)[..., None]; ix = np.ix_((np.arange(sz) + rng.integers(h)) % h, (np.arange(sz) + rng.integers(w)) % w); c[ix] = c[ix] * (1 - al) + q * al
    return np.clip(c, 0, 1).astype(np.float32)
def flat(a, s=40, k=.8): l = lum(a); g = gaussian_filter(l, s, mode='nearest'); return np.clip(a * ((g.mean() / g) ** k)[..., None], 0, 1)
bb = src('bed_brick'); soil = quilt([flat(bb[1015:1150, 1450:1630]), flat(bb[1040:1140, 1770:1880]), flat(bb[868:960, 1700:1830])], 512, 512); lz = lum(soil); soil = soil * .82; base('soil', 512, 256, 512, 512, soil, gaussian_filter(lz, 1.0) * 1.2)
# 벽돌: 그림의 벽돌 옆면 색 + 잔 얼룩 (면 두 벌)
def brick(w, h):
    c0 = np.median(src('bed_brick')[880:960, 1000:1060].reshape(-1, 3), 0); n1 = gaussian_filter(rng.standard_normal((h, w)), 1.2) * 1.6; n2 = gaussian_filter(rng.standard_normal((h, w)), 12) * 11; n3 = gaussian_filter(rng.standard_normal((h, w)), 3.2) * 4; y, x = np.mgrid[0:h, 0:w]; e = np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y)) / 12
    c = c0 * (.92 + .10 * n1 + .16 * n2)[..., None]; d = sm(n3 + (1 - np.clip(e, 0, 1)) * .8, .9, 1.7)[..., None]; c = c * (1 - d) + np.array([.52, .44, .38]) * d; gr = sm(n2 + n3 * .6 + y / h * .8, 1.1, 1.9)[..., None] * .7; c = c * (1 - gr) + np.array([.20, .20, .13]) * gr; return np.clip(c, 0, 1).astype(np.float32), (n1 * .12 + n3 * .15 - d[..., 0] * .5).astype(np.float32)
base('brick0', 0, 512, 256, 128, *brick(256, 128)); base('brick1', 256, 512, 256, 128, *brick(256, 128))
def bark(w, h, c0, c1): n = gaussian_filter(rng.standard_normal((h, w)), (2.2, 14), mode='wrap') * 9; m = gaussian_filter(rng.standard_normal((h, w)), 2, mode='wrap') * 3; t = sm(n + m * .4, -1, 1.2)[..., None]; return (np.array(c0) * (1 - t) + np.array(c1) * t).astype(np.float32), (n * .3).astype(np.float32)
base('bark', 0, 640, 512, 64, *bark(512, 64, [.16, .11, .08], [.42, .34, .27])); base('stem', 0, 704, 512, 64, *bark(512, 64, [.17, .20, .09], [.34, .38, .18]))
# 연못 돌 (자연석) · 이끼 · 물가 진흙: 물가 그림에서
pe = src('pond_edge_detail'); rock = quilt([flat(pe[430:600, 840:1100], 50, .6), flat(pe[230:400, 330:500], 50, .8), flat(pe[130:270, 700:890], 50, .8), flat(pe[700:840, 330:560], 50, .7)], 512, 256, 160, 120); base('rock', 0, 768, 512, 256, rock, gaussian_filter(lum(rock), 1.2) * 1.8)
moss = quilt([flat(pe[330:430, 130:270], 30, .7), flat(pe[485:572, 380:500], 30, .7)], 256, 256, 120, 72) * .72; base('moss', 512, 768, 256, 256, moss, gaussian_filter(lum(moss), 1) * 1.4)
mud = quilt([flat(pe[960:1090, 480:1000], 50, .8), flat(pe[740:880, 760:1080], 50, .8)], 256, 256, 90, 110) * 1.25; base('mud', 768, 768, 256, 256, mud, gaussian_filter(lum(mud), 1.4) * 1.0)
Image.fromarray(cv(B)).save(f'{OUT}/plant_base_map.webp', quality=86, method=6)
gx = np.gradient(gaussian_filter(HT, .8), axis=1); gy = np.gradient(gaussian_filter(HT, .8), axis=0); N = np.dstack([-gx * 3.4, gy * 3.4, np.ones_like(gx)]); N /= np.linalg.norm(N, axis=2, keepdims=True); N5 = cv2.resize(N.astype(np.float32), (512, 512), interpolation=cv2.INTER_AREA); Image.fromarray(cv(N5 * .5 + .5)).save(f'{OUT}/plant_base_normal.webp', quality=88, method=6)
json.dump({'leaf': CELL, 'base': BC}, open(f'{HERE}/cells.json', 'w'), indent=0)
for f in ('plant_leaf_map', 'plant_base_map', 'plant_base_normal'): print(f, os.path.getsize(f'{OUT}/{f}.webp'))
print(json.dumps({'leaf': CELL, 'base': BC}))
