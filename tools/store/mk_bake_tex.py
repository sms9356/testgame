# 매점 굽기 결과 → 게임 텍스처 (Blender gx/bake2 가 만든 <구역>_ao.png · _em.png · _lm.npy 를 받아서)
#   bake_<구역>_ao.webp : R = AO · G = 모서리 마모 · B = 먼지 (둘째 UV)
#   bake_<구역>_lm.webp : 형광등 켠 조명맵 (sRGB 로 저장 · 세기 배율은 bake_scale.json)
#   grime_map.webp · labels_n.webp : 정점색 소품 디테일(무채색 때 · 얼룩) · 과자 봉지 구김 법선
#   사용: python tools/store/mk_bake_tex.py <굽기 폴더> [--lm-only]
#   조명맵 색: 굽기에는 냉장고 청록 발광 · 청록 벽 반사가 섞여 천장이 청록으로 읽혔다 → 휘도 쪽으로 반쯤 빼고(채도 45%) 형광등 백색으로 맞춤
import sys, os, json
import numpy as np
from PIL import Image, ImageFilter
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'models', 'store') + os.sep
SRC = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('--') else None
LM_ONLY = '--lm-only' in sys.argv
LM_SAT, LM_WHITE = .45, np.array([1.0, 1.0, .97], np.float32)   # 조명맵 채도 · 형광등 백색 (약간 따뜻하게: 청록을 지운다)
def lm_neutral(lm):   # 휘도는 그대로 두고 색만 → 채도 낮추고 평균 색을 백색으로
    Y = lm @ np.array([.2126, .7152, .0722], np.float32); x = Y[..., None] + (lm - Y[..., None]) * LM_SAT
    lit = Y > np.percentile(Y, 60); avg = x[lit].mean(0); wb = LM_WHITE / (avg / max(float(avg @ np.array([.2126, .7152, .0722], np.float32)), 1e-6))
    return np.clip(x * wb, 0, None)
def save(a, name, q=88):
    Image.fromarray(np.clip(a * 255 + .5, 0, 255).astype(np.uint8)).save(OUT + name, 'WEBP', quality=q, method=6)
scale = {}
if SRC:
    for f in sorted(os.listdir(SRC)):
        if not f.endswith('_ao.png'): continue
        z = f[:-7]; ao = np.asarray(Image.open(os.path.join(SRC, f)).convert('L'), np.float32) / 255
        em = np.asarray(Image.open(os.path.join(SRC, z + '_em.png')).convert('RGB'), np.float32) / 255
        ao = np.asarray(Image.fromarray((ao * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)), np.float32) / 255
        e = em[..., 1]; e = np.clip(e * (.12 / e.mean()), 0, 1) if e.mean() > .15 else e   # Pointiness 로 구운 구역은 마스크가 넓다 → 평균 .12 로 맞춤
        if not LM_ONLY: save(np.stack([ao, e, em[..., 2]], -1), 'bake_%s_ao.webp' % z)
        lp = os.path.join(SRC, z + '_lm.npy')
        if os.path.exists(lp):
            lm = np.load(lp).astype(np.float32)[..., :3]
            for ax in (0, 1): lm = (np.roll(lm, -2, ax) + 4 * np.roll(lm, -1, ax) + 6 * lm + 4 * np.roll(lm, 1, ax) + np.roll(lm, 2, ax)) / 16   # 굽기 잡음 (가우스 5탭)
            lm = lm_neutral(lm)
            s = float(np.percentile(lm.max(-1), 99.5)) or 1.; x = np.clip(lm / s, 0, 1)
            srgb = np.where(x <= .0031308, x * 12.92, 1.055 * np.power(x, 1 / 2.4) - .055)
            save(srgb, 'bake_%s_lm.webp' % z, 90); scale[z] = round(s, 4)
    json.dump(scale, open(OUT + 'bake_scale.json', 'w', newline='\n'), indent=1)
if LM_ONLY: print('ok (lm only)', scale); sys.exit(0)
# 무채색 때 (평균 ≈ .93 · 얼룩 · 1m 반복) — 정점색에 곱해진다
rng = np.random.default_rng(11); N = 512
def noise(oct_, base):
    a = np.zeros((N, N), np.float32)
    for k in range(oct_):
        s = base * 2 ** k; g = rng.random((s, s)).astype(np.float32)
        im = Image.fromarray((g * 255).astype(np.uint8)).resize((N, N), Image.BICUBIC); a += np.asarray(im, np.float32) / 255 / 2 ** k
    a -= a.min(); return a / a.max()
n1, n2 = noise(5, 4), noise(3, 32)
g = .955 - .11 * np.clip((n1 - .55) * 3, 0, 1) - .035 * n2
save(np.stack([g, g * .99, g * .965], -1), 'grime_map.webp', 85)
# 과자 봉지 구김 법선 (라벨 아틀라스 칸 0~15 만, 나머지는 평평)
M = 1024; C = M // 8; h = np.zeros((M, M), np.float32)
r2 = np.random.default_rng(5)
for i in range(16):
    x0, y0 = (i % 8) * C, (i // 8) * C; t = np.zeros((C, C), np.float32)
    for _ in range(26):   # 주름: 무작위 방향 능선
        a = r2.uniform(0, np.pi); c = r2.uniform(0, C); yy, xx = np.mgrid[0:C, 0:C]
        d = (xx * np.cos(a) + yy * np.sin(a)) - c; t += np.exp(-(d / r2.uniform(1.5, 5)) ** 2) * r2.uniform(.2, 1)
    t += np.asarray(Image.fromarray((r2.random((16, 16)) * 255).astype(np.uint8)).resize((C, C), Image.BICUBIC), np.float32) / 255 * 2
    h[y0:y0 + C, x0:x0 + C] = t
h = np.asarray(Image.fromarray((h / h.max() * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.8)), np.float32) / 255
gy, gx = np.gradient(h); k = 3.
nx, ny, nz = -gx * k, gy * k, np.ones_like(h); L = np.sqrt(nx * nx + ny * ny + nz * nz)
save(np.stack([nx / L * .5 + .5, ny / L * .5 + .5, nz / L * .5 + .5], -1), 'labels_n.webp', 90)
print('ok', scale)
