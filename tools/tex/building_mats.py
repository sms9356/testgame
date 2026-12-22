# 시설 건물 마감 재질 굽기 (v546) — python tools/tex/building_mats.py <Poly Haven 2K 원본 폴더> <출력 폴더>
#   규격 있는 마감(천장 텍스 · 비닐 타일 · 자기질 타일 · 무늬강판)은 mm 단위 높이맵에서 직접 만들고, 나머지는 Poly Haven CC0 스캔을 손본다.
#   색 맵은 밝은 중립색 — 최종 색은 facilityRebuild.js 재질 색이 정한다.
import sys, os
import numpy as np
from PIL import Image
SRC, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
N = 1024; R = np.random.default_rng(20081019)
_f = np.fft.fftfreq(N)
def blur(a, s):   # 이어지는(wrap) 가우스 흐림 — FFT
    sy, sx = s if isinstance(s, tuple) else (s, s)
    return np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * np.pi ** 2 * sy ** 2 * _f ** 2)[:, None] * np.exp(-2 * np.pi ** 2 * sx ** 2 * _f ** 2)[None, :]).real
def noise(cells, seed=None):   # 이음매 없는 값 노이즈 0~1 (평균 .5)
    r = np.random.default_rng(seed) if seed is not None else R
    a = blur(r.random((N, N)), N / cells / 2); a = (a - a.mean()) / a.std(); return np.clip(.5 + a * .2, 0, 1)
def nrm(h_mm, size_m, k=1.0):   # 높이(mm) → OpenGL 노멀
    px = size_m * 1000 / N
    dx = (np.roll(h_mm, -1, 1) - np.roll(h_mm, 1, 1)) / (2 * px) * k; dy = (np.roll(h_mm, -1, 0) - np.roll(h_mm, 1, 0)) / (2 * px) * k
    n = np.stack([-dx, dy, np.ones_like(dx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); return n * .5 + .5
def save(name, col=None, nor=None, rough=None, q=84):
    for ch, a in (('map', col), ('normal', nor), ('rough', rough)):
        if a is None: continue
        a = np.asarray(a); a = np.repeat(a[..., None], 3, -1) if a.ndim == 2 else a
        Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('uint8')).save(f'{OUT}/fac_{name}_{ch}.webp', quality=90 if ch == 'normal' else q, method=6)
def load(n, ch): return np.asarray(Image.open(f'{SRC}/{n}_{ch}.jpg').convert('RGB').resize((N, N), Image.LANCZOS), dtype=float) / 255
def scan(n, mean, sat=1.0, flat=0.0, con=1.0):   # 스캔 색: 큰 얼룩 제거(flat) · 채도 · 대비 · 평균색 맞춤
    a = load(n, 'map'); m = a.mean((0, 1))
    if flat: low = np.stack([blur(a[..., i], 90) for i in range(3)], -1); a = a - (low - m) * flat
    g = a.mean(-1, keepdims=True); a = g + (a - g) * sat; m = a.mean((0, 1)); return np.clip(np.asarray(mean) + (a - m) * con, 0, 1)
def nscale(n, k):   # 스캔 노멀 세기 조절
    v = load(n, 'normal') * 2 - 1; v[..., :2] *= k; v[..., 2] = np.sqrt(np.clip(1 - (v[..., :2] ** 2).sum(-1), .05, 1)); return v / np.linalg.norm(v, axis=-1, keepdims=True) * .5 + .5
def rng(a, lo, hi): p, q = np.percentile(a, 2), np.percentile(a, 98); return lo + np.clip((a - p) / max(q - p, 1e-4), 0, 1) * (hi - lo)
Y, X = np.mgrid[0:N, 0:N]
def grid(n):   # n × n 칸: 칸 안 좌표 · 칸 번호 · 가장자리까지 거리(px)
    s = N / n; ix, iy = (X / s).astype(int) % n, (Y / s).astype(int) % n; fx, fy = X % s, Y % s
    return ix, iy, np.minimum(np.minimum(fx, s - fx), np.minimum(fy, s - fy)), s, fx, fy
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

# 1) 천장 텍스: 600각 암면 흡음판 + 24mm 흰 T바 (2.4m = 4 × 4장)
ix, iy, e, s, fx, fy = grid(4); px = 2400 / N
bar = 1 - ss(12 / px - .6, 12 / px + .6, e)
tone = R.normal(0, .012, (4, 4))[iy, ix]
fis = noise(420, 1); worm = blur(R.random((N, N)), (1.0, 2.2)); worm = (worm - worm.mean()) / worm.std()
hole = np.clip((worm - 1.45) * 1.6, 0, 1); pin = (R.random((N, N)) > .985).astype(float); pin = blur(pin, .55) * 2.2
hole = np.clip(np.maximum(hole, pin), 0, 1) * (1 - bar)
col = np.ones((N, N, 3)) * np.array([.90, .895, .875]); col += (tone + (fis - .5) * .03)[..., None]
col *= (1 - hole * .34)[..., None]
# 누수 얼룩은 넣지 않는다 — 2.4m 마다 똑같이 반복돼 보인다 (surfaceMacro 가 불규칙하게 얹는다)
edge = np.exp(-((e - 12 / px) / 2.2) ** 2) * (e > 12 / px); col *= (1 - edge * .30)[..., None]
col = col * (1 - bar[..., None]) + np.array([.93, .93, .915]) * bar[..., None]
h = -hole * .8 + bar * 3.0 + (fis - .5) * .25 + ((fx / s - .5) * R.normal(0, 1.2, (4, 4))[iy, ix]) * (1 - bar)
save('ceil', col, nrm(h, 2.4, .8), .94 - bar * .42)

# 2) 비닐 아스타일 300각 (2.4m = 8 × 8): 장마다 결 방향이 엇갈리는 대리석 줄무늬 + 왁스 광택 얼룩
ix, iy, e, s, fx, fy = grid(8); px = 2400 / N
a1 = blur(R.random((N, N)), (1.2, 14)); a2 = blur(R.random((N, N)), (14, 1.2)); st = lambda a: (a - a.mean()) / a.std()
fl = ((ix + iy) % 2) == 0; streak = np.where(fl, st(a1), st(a2)); t8 = R.normal(0, .018, (8, 8))[iy, ix]
joint = 1 - ss(.2, 1.3, e); wear = noise(5, 11); scuff = np.clip(st(blur(R.random((N, N)), (.7, 9))) - 2.3, 0, 1)
col = np.ones((N, N, 3)) * np.array([.72, .70, .655]); col += (t8 + np.clip(streak, -2.2, 2.2) * .022)[..., None]
col -= (np.clip(streak - 1.2, 0, 1) * .10)[..., None]; col *= (1 - joint * .55 - scuff * .16 - (wear - .5) * .10)[..., None]
save('vinyl', col, nrm(-joint * .7 + R.normal(0, .35, (8, 8))[iy, ix] * (fx / s - .5) + (noise(60, 3) - .5) * .25, 2.4), np.clip(.40 + (wear - .5) * .5 + joint * .4 + scuff * .2, .22, .9))

# 3) 벽 자기질 타일 200각 (1.2m = 6 × 6): 흰 유약 + 회색 줄눈 / 4) 바닥 자기질 100각 (1.0m = 10 × 10)
def ceramic(name, n, size, base, grout, gmm, rlo, var, crackle):
    ix, iy, e, s, fx, fy = grid(n); px = size * 1000 / N; g = 1 - ss(gmm / 2 / px - .6, gmm / 2 / px + .8, e)
    t = R.normal(0, var, (n, n))[iy, ix]; pil = np.clip(e / (gmm / 2 / px + 7), 0, 1); dirt = noise(7, n)
    c = np.asarray(base) + (t + (noise(90, n + 1) - .5) * crackle)[..., None]; gc = np.asarray(grout) * (1 - (dirt - .35)[..., None] * .55)
    c = c * (1 - g[..., None]) + gc * g[..., None]; c *= (1 - np.exp(-((e - gmm / 2 / px) / 3) ** 2) * .10)[..., None]
    h = pil ** .5 * 1.3 + (R.normal(0, .5, (n, n))[iy, ix] * (fx / s - .5) + R.normal(0, .5, (n, n))[iy, ix] * (fy / s - .5)) + (noise(26, n + 2) - .5) * .5
    save(name, c, nrm(h, size), np.clip(rlo + g * .7 + (dirt - .5) * .22, .1, .95))
ceramic('wtile', 6, 1.2, [.90, .905, .895], [.60, .59, .56], 3.5, .16, .008, .015)
ceramic('ftile', 10, 1.0, [.70, .69, .655], [.40, .39, .37], 4.5, .42, .026, .07)

# 5) 무늬강판 (0.6m): 엇갈린 빗살 돌기
u = 600 / 12; mx, my = X * 600 / N, Y * 600 / N; cxi, cyi = (mx / u).astype(int), (my / u).astype(int)
sg = np.where((cxi + cyi) % 2 == 0, 1, -1); lx, ly = mx % u - u / 2, my % u - u / 2; p, q = (lx + sg * ly) / 2 ** .5, (-sg * lx + ly) / 2 ** .5
bump = np.clip(1 - ((p / 19) ** 2 + (q / 5) ** 2), 0, 1) ** .5; dirt = noise(8, 21)
c = np.ones((N, N, 3)) * .60 + (st(blur(R.random((N, N)), (.6, 6))) * .012)[..., None]; c *= (1 - (dirt - .3)[..., None] * np.array([.30, .36, .42]) * (1 - bump[..., None] * .8)); c += bump[..., None] * .10
save('checker', c, nrm(bump * 1.6, .6), np.clip(.55 + (dirt - .5) * .4 - bump * .2, .25, .9))

# 6) 실사 스캔 마감
sc = noise(3, 31)
w = scan('painted_plaster_wall', [.88, .875, .855], .35, .85, .55); save('wall', w, nscale('painted_plaster_wall', 1.1), rng(load('painted_plaster_wall', 'rough').mean(-1), .74, .92))   # 수성페인트 벽
a = scan('white_stucco', [.87, .86, .835], .6, .4, 1.6); save('stucco', a * (1 - (sc - .5)[..., None] * .05), nscale('white_stucco', 1.35), rng(load('white_stucco', 'rough').mean(-1), .84, .97))   # 외벽 뿜칠
save('brick', scan('red_brick', [.52, .315, .235], .78, .3, 1.0), nscale('red_brick', 1.0), rng(load('red_brick', 'rough').mean(-1), .80, .96))
save('granite', scan('granite_tile_03', [.60, .59, .575], .35, .3, 1.35), nscale('granite_tile_03', 1.0), rng(load('granite_tile_03', 'rough').mean(-1), .60, .86))
save('conc', scan('concrete_wall_008', [.66, .65, .625], .30, .3, 1.25), nscale('concrete_wall_008', 1.1), rng(load('concrete_wall_008', 'rough').mean(-1), .80, .96))
save('cfloor', scan('concrete_floor_worn_001', [.52, .515, .50], .6, .2, 1.5), nscale('concrete_floor_worn_001', 1.0), rng(load('concrete_floor_worn_001', 'rough').mean(-1), .50, .82))
save('hallwood', scan('laminate_floor_03', [.56, .385, .235], .95, .2, 1.05), nscale('laminate_floor_03', 1.0), rng(load('laminate_floor_03', 'rough').mean(-1), .30, .52))
save('oak', scan('oak_veneer_01', [.68, .53, .36], .9, .2, 1.0), None, rng(load('oak_veneer_01', 'rough').mean(-1), .38, .60))
save('walnut', scan('walnut_veneer', [.46, .31, .22], .95, .2, 1.25), nscale('walnut_veneer', 1.0), rng(load('walnut_veneer', 'rough').mean(-1), .34, .58))

# 7) 옥상 녹색 우레탄 방수 도막 (4m · 2048px): 롤러 결 · 겹친 도장 띠 · 보수한 실란트 균열 · 벗겨져 드러난 콘크리트 · 물 고였다 마른 테 · 이끼
N = 2048; _f = np.fft.fftfreq(N); Y, X = np.mgrid[0:N, 0:N]; px = 4000 / N
n1, n2, n3, mid = noise(4, 71), noise(9, 72), noise(26, 73), noise(70, 74); fine = R.random((N, N))
stip = st(blur(fine, 1.6)); lane = (Y / N * 16 + (noise(5, 75) - .5) * .5); band = np.modf(lane)[0]; lt = R.normal(0, .5, 17)[np.clip(lane.astype(int) % 16, 0, 16)]
grit = R.random((N, N)); green = np.array([.350, .455, .375]); col = np.ones((N, N, 3)) * green
col *= (1 + lt * .035 + np.exp(-(np.minimum(band, 1 - band) / .05) ** 2) * .025 + (n2 - .5) * .16 + stip * .035 + (grit - .5) * .09 + (noise(300, 78) - .5) * .14)[..., None]
col = col * (1 - (n1[..., None] - .35).clip(0, 1) * .55) + np.array([.47, .50, .44]) * (n1[..., None] - .35).clip(0, 1) * .55   # 햇볕에 바랜 자리
def path(x, y, a, L, wob, seed):   # 이어지는 균열 선 → 거리장(흐림으로 굵기 조절)
    r = np.random.default_rng(seed); m = np.zeros((N, N)); a00 = a
    for _ in range(L): a += r.normal(0, wob) - .012 * np.sin(a - a00); x += np.cos(a); y += np.sin(a); m[int(y) % N, int(x) % N] = 1
    return m
hair = sum(path(R.random() * N, R.random() * N, R.random() * 6.3, 350 + int(R.random() * 600), .13, 80 + i) for i in range(9)); hair = np.clip(blur(hair, .8) * 2.4, 0, 1)
seal0 = path(300, 100, 1.2, 2300, .05, 95) + path(1500, 1900, -2.6, 1500, .06, 96); seal = ss(.02, .05, blur(seal0, 9)) 
peelf = noise(30, 90) * .46 + mid * .24 + noise(190, 92) * .17 + noise(420, 93) * .13 + (n1 - .5) * .22; q0, q1 = np.percentile(peelf, 98.3), np.percentile(peelf, 96.6); peel = ss(q0, q0 + .008, peelf); rim = ss(q1, q0, peelf) * (1 - peel)
concr = np.array([.50, .485, .455]) * (1 + stip * .045 + (n3 - .5) * .3)[..., None]
col = col * (1 - seal[..., None]) + np.array([.27, .40, .315]) * seal[..., None]
col = col * (1 - rim[..., None] * .16) ; col = col * (1 - peel[..., None]) + concr * peel[..., None]; col *= (1 - hair[..., None] * .55 * (1 - peel[..., None]))
pud = noise(5, 91); ring = np.exp(-((pud - .64) / .010) ** 2) * .55 + np.exp(-((pud - .60) / .006) ** 2) * .25; wetz = ss(.60, .68, pud)
col = col * (1 - ring[..., None] * .3) + np.array([.30, .27, .21]) * ring[..., None] * .3; col = col * (1 - wetz[..., None] * np.array([.13, .11, .12]))
dirt = np.clip((n3 * .5 + mid * .5 - .52) * 4, 0, 1) * ss(.35, .7, n2); col = col * (1 - dirt[..., None] * .35) + np.array([.17, .16, .12]) * dirt[..., None] * .35
moss = np.clip(blur(hair + seal * .4 + peel * .3, 7) * 1.3, 0, 1) * ss(.45, .7, mid); col = col * (1 - moss[..., None] * .4) + np.array([.13, .19, .07]) * moss[..., None] * .4
h = stip * .10 + (grit - .5) * .18 + np.exp(-(np.minimum(band, 1 - band) / .03) ** 2) * .35 + seal * 1.6 - peel * 1.3 + rim * .5 - hair * .8 + (mid - .5) * .8 + peel * (stip * .15)
save('roof', col, nrm(h, 4.0, 1.1), np.clip(.62 + peel * .28 + (n2 - .5) * .25 - wetz * .30 + dirt * .15 + ring * .1, .22, .96), q=80)

# 8) 옥상 설비 모델용 512 타일 (Blender 가 GLB 에 넣는다 · JPEG): 바랜 베이지 도장 철판 · 용융아연 도금 · 하늘색 FRP · 녹 · 콘크리트
N = 512; _f = np.fft.fftfreq(N); Y, X = np.mgrid[0:N, 0:N]; KIT = os.path.join(OUT, 'roofkit'); os.makedirs(KIT, exist_ok=True)
def jpg(name, c): Image.fromarray((np.clip(c, 0, 1) * 255 + .5).astype('uint8')).save(f'{KIT}/{name}.jpg', quality=88)
def metal(name, base, rust, streak, seed):
    a, b, c = noise(6, seed), noise(30, seed + 1), noise(90, seed + 2); r = ss(.70, .80, a * .45 + b * .35 + c * .2 + rust); d = st(blur(R.random((N, N)), (26, 1.3)))
    k = np.asarray(base) * (1 + (b - .5) * .16 + (c - .5) * .10 - np.clip(d - .9, 0, 1) * streak)[..., None]
    halo = ss(.60, .74, a * .45 + b * .35 + c * .2 + rust) - r; k = k * (1 - halo[..., None] * np.array([.10, .22, .34])); rc = np.array([.34, .17, .08]) * (1 + (c - .5) * .9)[..., None]
    jpg(name, k * (1 - r[..., None]) + rc * r[..., None])
metal('beige', [.72, .69, .60], .06, .16, 201); metal('galv', [.56, .58, .59], .02, .12, 211); metal('frp', [.52, .66, .72], -.15, .20, 221); metal('rust', [.36, .33, .30], .22, .15, 231); metal('green', [.22, .31, .22], .05, .18, 241)
a, b = noise(10, 251), noise(120, 252); jpg('conc', np.array([.56, .55, .52]) * (1 + (a - .5) * .35 + (b - .5) * .25)[..., None])
