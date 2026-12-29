# 연못 바닥 텍스처 (1.6 m 한 칸 · 이음매 없음): 고운 진흙 위에 자갈 · 가라앉은 낙엽 · 잔가지. 난수 씨앗 고정, 바깥 그림을 쓰지 않고 새로 그린다
#   python tools/yard/mk_pond_tex.py   → assets/tex/pond_bed_map.webp (512)
import numpy as np, os
from PIL import Image, ImageFilter
R = np.random.default_rng(573); N = 1024; HERE = os.path.dirname(os.path.abspath(__file__))
def noise(f, o=5):   # 이음매 없는 값 잡음
    out = np.zeros((N, N)); a = 1; s = 0
    for k in range(o):
        n = f * 2 ** k
        if n > N // 2: break
        g = R.random((n, n)); im = Image.fromarray(np.tile(g, (3, 3)).astype('float32')).resize((N * 3, N * 3), Image.BICUBIC); out += a * np.asarray(im)[N:2 * N, N:2 * N]; s += a; a *= .55
    return out / s
base = noise(3, 7); fine = noise(48, 4); g = .55 * base + .45 * fine
mud = np.stack([.30 + .26 * g, .235 + .20 * g, .135 + .115 * g], -1); al = np.clip((noise(5, 4) - .52) * 4, 0, 1)[..., None]; mud = mud * (1 - al * .55) + np.array([.17, .19, .07]) * al * .55 * (.7 + .6 * fine[..., None])
yy, xx = np.mgrid[0:N, 0:N].astype('float32'); img = mud; hgt = fine * .12
def blob(cx, cy, a, b, th, wob):
    dx = (xx - cx + N * 1.5) % N - N / 2; dy = (yy - cy + N * 1.5) % N - N / 2; c, s = np.cos(th), np.sin(th); u = (dx * c + dy * s) / a; v = (-dx * s + dy * c) / b; an = np.arctan2(v, u)
    return u, v, np.sqrt(u * u + v * v) * (1 + wob * np.sin(an * 3 + cx) + wob * .6 * np.sin(an * 5 + cy))
for i in range(300):   # 자갈: 작은 것이 많고 큰 것이 드물다. 반쯤 진흙에 묻혀 가장자리가 흐리다
    r = 9 + 50 * R.random() ** 3.2; a, b = r * R.uniform(.95, 1.35), r * R.uniform(.7, .95); u, v, d = blob(R.random() * N, R.random() * N, a, b, R.random() * 6.3, .06)
    m = np.clip((1 - d) * r / 5, 0, 1)[..., None]; sh = np.clip((1.35 - d) * 1.6, 0, 1)[..., None] * (1 - m); tone = R.uniform(.24, .52); hue = np.array([1.0, R.uniform(.86, .96), R.uniform(.68, .88)]); z = np.sqrt(np.clip(1 - d * d, 0, 1)); lit = (.62 + .42 * z - .16 * v)[..., None]
    img = img * (1 - sh * .42); img = img * (1 - m) + m * (hue * tone * lit * (.72 + .56 * fine[..., None]) * (1 - .22 * al))
for i in range(34):   # 가라앉은 잎
    L = R.uniform(34, 58); u, v, d = blob(R.random() * N, R.random() * N, L, L * R.uniform(.38, .62), R.random() * 6.3, .10); m = np.clip((1 - d) * 9, 0, 1)[..., None]; sh = np.clip((1.25 - d) * 2.4, 0, 1)[..., None] * (1 - m); c = np.array([[.40, .25, .09], [.33, .17, .07], [.46, .36, .13], [.22, .14, .07]][i % 4]); vein = 1 - .28 * np.exp(-(v * 14) ** 2)[..., None]
    img = img * (1 - sh * .4); img = img * (1 - m * .92) + m * .92 * c * vein * (.7 + .5 * fine[..., None])
for i in range(12):   # 잔가지
    L = R.uniform(60, 130); u, v, d = blob(R.random() * N, R.random() * N, L, 2.6, R.random() * 6.3, .0); m = np.clip((1 - d) * 3, 0, 1)[..., None]; img = img * (1 - m * .85) + m * .85 * np.array([.16, .11, .07])
im = Image.fromarray((np.clip(img, 0, 1) * 255).astype('uint8')).resize((512, 512), Image.LANCZOS); im.save(HERE + '/../../assets/tex/pond_bed_map.webp', quality=88, method=6); print('pond_bed', im.size, np.asarray(im).mean((0, 1)))

# 둑 흙 (1.6 m 한 칸 · 이음매 없음): plant_base 의 흙 · 이끼 칸을 이음매 없이 엮는다 — 부스러진 흙 위에 이끼 · 마른 풀이 군데군데 (색 512 · 법선 512)
def tileable(a):   # 가장자리 1/4 을 반 칸 민 그림과 섞는다
    n = a.shape[0]; b = np.roll(a, (n // 2, n // 2), (0, 1)); t = np.abs(np.linspace(-1, 1, n)); w = np.clip((np.maximum(t[:, None], t[None, :]) - .55) / .35, 0, 1); w = (w * w * (3 - 2 * w))[..., None]; return a * (1 - w) + b * w
atl = np.asarray(Image.open(HERE + '/../../assets/tex/plant_base_map.webp').convert('RGB')).astype('float32') / 255
soil = atl[258:766, 514:1022]; moss = atl[770:1022, 514:766]
big = lambda a, s: np.asarray(Image.fromarray((a * 255).astype('uint8')).resize((s, s), Image.LANCZOS)).astype('float32') / 255
so = tileable(big(soil, 512)); so = so / so.mean((0, 1)) * np.array([.30, .245, .19]); mo = tileable(big(np.concatenate([np.concatenate([moss, moss[:, ::-1]], 1), np.concatenate([moss[::-1], moss[::-1, ::-1]], 1)], 0), 512)); mo = mo / mo.mean((0, 1)) * np.array([.235, .235, .10])
n0 = noise(3, 6)[::2, ::2]; n1 = noise(20, 4)[::2, ::2]; m = np.clip((n0 * .7 + n1 * .3 + so.mean(-1) * .12 - .56) * 9, 0, 1)[..., None]; out = np.clip(so * (1 - m) + mo * m, 0, 1)
Image.fromarray((out * 255).astype('uint8')).save(HERE + '/../../assets/tex/pond_bank_map.webp', quality=86, method=6)
L = out.mean(-1) + m[..., 0] * .10; gx = (np.roll(L, -1, 1) - np.roll(L, 1, 1)) * 3.2; gy = (np.roll(L, -1, 0) - np.roll(L, 1, 0)) * 3.2; nn = np.stack([-gx, gy, np.ones_like(L)], -1); nn /= np.linalg.norm(nn, axis=-1, keepdims=True)
Image.fromarray(((nn * .5 + .5) * 255).astype('uint8')).save(HERE + '/../../assets/tex/pond_bank_normal.webp', quality=88, method=6); print('pond_bank', out.mean((0, 1)))
