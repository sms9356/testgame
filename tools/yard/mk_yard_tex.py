# 조회대 · 관중석 재질 3장 (v573): 콘크리트 타일(yard_conc) · 칠벽과 챌면 띠(yard_trim) · 널과 철물 띠(yard_kit)
#   바탕: assets/tex 의 CC0 재질(step · dirt · rust · timber) + 구상 그림(ref/podium_front · stand_seat_detail)에서 반듯이 편 칠 · 널 조각
#   실행: python tools/yard/mk_yard_tex.py <구상 그림 폴더>   — 씨앗 고정. 띠 배치는 yardStand.js 의 STRIP 과 같아야 한다(시험이 대조)
import sys, os, json, numpy as np, cv2
from PIL import Image
from scipy.ndimage import gaussian_filter
REF = sys.argv[1]; T = os.path.join(os.path.dirname(__file__), '../../assets/tex/'); R = np.random.default_rng(20081019)
rd = lambda p: np.asarray(Image.open(p).convert('RGB')).astype(np.float32) / 255
def noise(h, w, cells, oct=4, seed=0):   # 이음매 없는 구름 잡음 0~1
    r = np.random.default_rng(seed + 7); o = np.zeros((h, w), np.float32); a = 1; s = 0
    for k in range(oct):
        cy, cx = [max(1, int(c * 2 ** k)) for c in cells]; g = r.random((cy, cx), np.float32); g = np.pad(g, ((2, 2), (2, 2)), 'wrap')
        yy = (np.arange(h) + .5) / h * cy + 1.5; xx = (np.arange(w) + .5) / w * cx + 1.5
        o += a * cv2.remap(g, np.tile(xx, (h, 1)).astype(np.float32), np.tile(yy[:, None], (1, w)).astype(np.float32), cv2.INTER_CUBIC); s += a; a *= .55
    o /= s; return np.clip((o - o.min()) / (o.max() - o.min()), 0, 1)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def warp(im, quad, w, h): M = cv2.getPerspectiveTransform(np.float32(quad), np.float32([[0, 0], [w, 0], [w, h], [0, h]])); return cv2.warpPerspective(im, M, (w, h), flags=cv2.INTER_CUBIC)
def tileU(im, w):   # 가로로 잇는다: 끝 1/6 을 앞머리와 섞는다
    b = w // 6; im = cv2.resize(im, (w + b, im.shape[0]), interpolation=cv2.INTER_AREA if im.shape[1] > w + b else cv2.INTER_CUBIC); k = ss(0, 1, np.linspace(0, 1, b))[None, :, None]; o = im[:, :w].copy(); o[:, :b] = im[:, w:w + b] * (1 - k) + im[:, :b] * k; return o
def flat(im, s=60, keep=.35):   # 햇빛 기울기를 지운다 (바탕색에 그림자를 굽지 않는다)
    lo = cv2.GaussianBlur(im, (0, 0), s, borderType=cv2.BORDER_REFLECT); m = im.mean((0, 1)); return np.clip(im * (m / np.maximum(lo, .02)) ** (1 - keep), 0, 1)
tint = lambda im, c, k=1: np.clip(im * (1 - k + k * np.array(c) / 255 / im.mean((0, 1))), 0, 1)
def nrm(h, k):   # 높이 → 법선 (+Y)
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; n = np.dstack([-gx, gy, np.ones_like(h)]); return n / np.linalg.norm(n, axis=2, keepdims=True) * .5 + .5
def save(n, im, size=None, q=88):
    a = Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)); a = a.resize((size, size), Image.LANCZOS) if size else a; a.save(T + n + '.webp', quality=q, method=6); print(n, a.size, os.path.getsize(T + n + '.webp'))
lum = lambda im: im @ np.float32([.3, .59, .11])
hp = lambda l, s=6: l - gaussian_filter(l, s, mode='wrap')
def cracks(h, w, n, seed, wmax=1.6):   # 실금: 비뚤비뚤 걷는 선
    r = np.random.default_rng(seed); m = np.zeros((h, w), np.float32)
    for _ in range(n):
        x, y, a = r.random() * w, r.random() * h, r.random() * 6.28; pts = []
        for i in range(r.integers(30, 90)): a += r.normal() * .28; x += np.cos(a) * 6; y += np.sin(a) * 6; pts.append((x, y))
        for ox in (-w, 0, w):
            for oy in (-h, 0, h): cv2.polylines(m, [np.int32([[p[0] * 8 + ox * 8, p[1] * 8 + oy * 8] for p in pts])], False, 1, 1, cv2.LINE_AA, 3)
    return cv2.GaussianBlur(m, (0, 0), .7) * 1.6

# ── 1) 콘크리트 타일 3 m: step(CC0) 을 밝게 하고 물 흐른 자국 · 실금 · 백화 ──
N = 1024; st = flat(rd(T + 'step_map.webp'), 90, .25); l = lum(st); st = np.dstack([l] * 3) * .55 + st * .45
c = tint(st, (138, 128, 117)); c = c.mean((0, 1)) + (c - c.mean((0, 1))) * .44
big = noise(N, N, (3, 3), 5, 1); run = noise(N, N, (2, 26), 4, 2) * ss(.35, .8, noise(N, N, (2, 5), 3, 3)); ck = np.clip(cracks(N, N, 9, 5), 0, 1); wh = ss(.70, .92, noise(N, N, (5, 9), 5, 4))
c = c * (.86 + .26 * big[..., None]) * (1 - .22 * ss(.3, .75, run))[..., None]; c = c * (1 - .45 * ck[..., None]) + wh[..., None] * .06
save('yard_conc_map', c); hC = hp(lum(c), 5) * 1.3 - ck * .12; save('yard_conc_normal', nrm(hC, 3.2), 512, 90)

# ── 2) 띠 1 (U 4 m): 크림 칠벽 1.2 m(아래 .3 초록) · 턱 · 챌면 3 · 디딤 2 ──
pf, sd = rd(REF + '/podium_front.webp'), rd(REF + '/stand_seat_detail.webp'); A = np.zeros((N, N, 3), np.float32); H = np.zeros((N, N), np.float32); S1 = {}
def put(img, y0, hgt, name, hk=1.0, dst=None, dH=None):
    global A, H; d = A if dst is None else dst; dh = H if dH is None else dH; im = cv2.resize(img, (N, hgt)) if img.shape[:2] != (hgt, N) else img; d[y0:y0 + hgt] = im; dh[y0:y0 + hgt] = hp(lum(im), 4) * hk; (S1 if dst is None else S2)[name] = [y0, hgt]
w0 = tileU(flat(pf[712:860, 520:1300], 120, .5), N); w0 = cv2.resize(w0, (N, 312)); g = noise(312, N, (10, 34), 5, 11); fine = flat(rd(T + 'step_map.webp'), 40, .2)[:312]
w0 = np.clip(w0 * (.93 + .14 * g[..., None]) * (.86 + .28 * (lum(fine) / lum(fine).mean())[..., None] * .5), 0, 1); yy = np.linspace(0, 1, 312)[:, None]
drip = ss(.45, .8, noise(312, N, (1, 60), 3, 12)) * (1 - ss(.1, .75, yy + .25 * noise(312, N, (1, 40), 2, 13))); w0 *= (1 - .22 * drip)[..., None]
chip = ss(.80, .86, noise(312, N, (9, 34), 5, 14) + .10 * ss(.8, 1, yy) + .07 * (1 - ss(0, .06, yy))); cc = cv2.resize(c[100:412], (N, 312)) * .92; w0 = w0 * (1 - chip[..., None]) + cc * chip[..., None]
mud = ss(.86, 1.0, yy + .06 * noise(312, N, (2, 30), 3, 15)); w0 = w0 * (1 - .55 * mud[..., None]) + np.float32([.47, .39, .30]) * .55 * mud[..., None]; put(w0, 0, 312, 'wall', .8); H[0:312] -= chip * .10
lp = cv2.resize(w0[10:50], (N, 40)); ed = ss(.62, .78, noise(40, N, (3, 60), 4, 16) + .35 * np.abs(np.linspace(-1, 1, 40))[:, None] ** 3); lp = lp * (1 - ed[..., None]) + cc[:40] * ed[..., None]; put(lp, 312, 40, 'lip')
r1 = warp(sd, [(640, 6), (1640, 50), (1640, 432), (640, 250)], 1100, 400); r1 = flat(r1, 130, .55); r2 = warp(sd, [(130, 2), (1300, 34), (1300, 372), (130, 160)], 1100, 400); r2 = flat(r2, 130, .55)
for i, (a, sh) in enumerate([(r1, 0), (r2, 300), (r1[:, ::-1], 520)]):   # 1 m 남짓한 조각을 옮겨 가며 4 m 로 — 조각마다 밝기 · 뒤집기를 달리해 되풀이를 감춘다
    row = np.zeros((96, N, 3), np.float32); src = [cv2.resize(q, (300, 96), interpolation=cv2.INTER_AREA) for q in (a, r2 if i != 1 else r1, a[:, ::-1], r2[:, ::-1])]; wt = np.zeros((96, N, 1), np.float32); k = np.minimum(1, np.minimum(np.arange(300), np.arange(300)[::-1]) / 46)[None, :, None] + 1e-3
    for j, q in enumerate(src):
        xs = (np.arange(300) + j * 256 + sh) % N; row[:, xs] += q * k * (.94 + .04 * j); wt[:, xs] += k
    row = tint(row / wt, (136, 125, 114), .85); row = row.mean((0, 1)) + (row - row.mean((0, 1))) * .60; y = np.linspace(0, 1, 96)[:, None]; row *= (1 - .30 * ss(.72, 1, y + .16 * noise(96, N, (1, 40), 3, 20 + i)))[..., None]; put(row, 352 + 96 * i, 96, 'riser%d' % i, 1.1)
for i in range(2):   # 디딤(.75 m): 앞 모서리는 닳아 밝고 안쪽 구석은 흙먼지
    t = np.roll(cv2.resize(c, (int(N * .75), int(N * .75))), i * 311, 1)[60 + i * 260:60 + i * 260 + 192]; t = np.hstack([t, t[:, ::-1]])[:, :N]; t = tileU(np.hstack([t, t[:, :200]]), N); y = np.linspace(0, 1, 192)[:, None]; n1 = noise(192, N, (3, 26), 4, 30 + i)
    t = tint(t, (142, 131, 119), .85) * (1 + .14 * ss(.86, 1, y))[..., None] * (1 - .30 * (1 - ss(.0, .22, y + .1 * n1)))[..., None]; dirt = ss(.6, .85, n1) * (1 - ss(.2, .7, y)); t = t * (1 - .4 * dirt[..., None]) + np.float32([.45, .37, .28]) * .4 * dirt[..., None]; put(t, 640 + 192 * i, 192, 'tread%d' % i)
A[0:352] = np.clip(A[0:352] * np.float32([.97, 1.0, 1.08]), 0, 1); save('yard_trim_map', A); save('yard_trim_normal', nrm(H, 3.0), 512, 90)

# ── 3) 띠 2 (U 2 m): 널 6(파랑 3 · 초록 3) · 칠한 철 2 · 골강판 · 테두리 · 깃대 · 스테인리스 · 나무 ──
B = np.zeros((N, N, 3), np.float32); HB = np.zeros((N, N), np.float32); RO = np.full((N, N), .8, np.float32); S2 = {}
pl = [warp(sd, q, 1500, 110) for q in ([(60, 290), (1370, 660), (1262, 768), (60, 366)], [(60, 232), (1470, 592), (1388, 650), (60, 262)], [(0, 183), (1555, 527), (1486, 578), (0, 204)])]
tm = rd(T + 'timber_map.webp').transpose(1, 0, 2); tm = flat(tm, 60, .2)
for i in range(6):
    p = flat(pl[i % 3], 200, .5); p = tileU(p if i < 3 else p[:, ::-1], N); p = cv2.resize(p, (N, 100)); gr = cv2.resize(tm[(i * 150) % 800:(i * 150) % 800 + 128], (N, 100)); gl = lum(gr) / lum(gr).mean(); mx, mn = p.max(2), p.min(2); sat = np.clip((p[..., 2] - p[..., 0]) / .30, 0, 1)   # 파란 칠이 남은 정도
    wn = noise(100, N, (5, 14), 5, 40 + i); y = np.linspace(-1, 1, 100)[:, None]; pm = ss(.13, .40, sat * .75 + .42 * wn + .10 * (1 - np.abs(y)) - .06 * (i % 3)); wood = np.float32([.545, .505, .46]) * (.52 + .48 * gl[..., None]) * (.9 + .2 * noise(100, N, (2, 9), 3, 60 + i)[..., None])
    col = np.float32([.29, .455, .565] if i < 3 else [.335, .445, .345]) * (.88 + .24 * wn[..., None]) * (.86 + .14 * gl[..., None]); q = wood * (1 - pm[..., None]) + col * (.86 + .22 * lum(p)[..., None] / lum(p).mean() * .7) * pm[..., None]; edge = ss(.90, 1, np.abs(y)); q *= (1 - .55 * edge)[..., None]; put(q, i * 100, 100, 'plank%d' % i, 1.4, B, HB); HB[i * 100:i * 100 + 100] += pm * .05; RO[i * 100:i * 100 + 100] = .92 - .30 * pm
ru = flat(rd(T + 'rust_map.webp'), 80, .3); rcol = lambda h, s: tint(np.roll(ru, s, 0)[:h] * .6 + .1, (112, 66, 40), .8)
def steel(y0, h, name, base, k, seed, rough=.55, streak=True):
    n = noise(h, N, (max(2, h // 20), 40), 5, seed); y = np.linspace(-1, 1, h)[:, None]; r = ss(k, k + .12, n + .10 * np.abs(y) ** 4 + .10 * noise(h, N, (1, 9), 2, seed + 1)); b = np.float32(base) * (.90 + .16 * noise(h, N, (2, 14), 3, seed + 2)[..., None]); dust = .16 * noise(h, N, (1, 70), 2, seed + 3)[..., None] if streak else 0
    q = b * (1 - dust) * (1 - r[..., None]) + rcol(h, seed * 37 % 700) * r[..., None]; halo = ss(k - .10, k, n) * (1 - r); q = q * (1 - .35 * halo[..., None]) + np.float32([.50, .33, .20]) * .35 * halo[..., None]; put(q, y0, h, name, .7, B, HB); RO[y0:y0 + h] = rough + .35 * r
steel(600, 64, 'paint', (.63, .625, .60), .885, 70); steel(664, 64, 'paintR', (.56, .54, .50), .74, 75)
gz = np.float32([.50, .475, .43]) * (.80 + .34 * noise(128, N, (5, 26), 5, 80)[..., None]); rr = ss(.50, .74, noise(128, N, (4, 11), 5, 81)) * .8; gz = gz * (1 - rr[..., None]) + rcol(128, 200) * rr[..., None]; put(gz, 728, 128, 'sheet', .7, B, HB); RO[728:856] = .62 + .3 * rr
steel(856, 64, 'fascia', (.53, .56, .57), .86, 85); steel(920, 40, 'white', (.76, .76, .74), .985, 90, .45); steel(960, 32, 'inox', (.62, .62, .61), 9, 95, .32, False)
wd = cv2.resize(tileU(rd(T + 'varnish_map.webp').transpose(1, 0, 2)[300:430], N), (N, 32)); put(tint(wd, (82, 58, 40), .9) * .85, 992, 32, 'wood', 1, B, HB); RO[992:] = .68
save('yard_kit_map', B, None, 90); save('yard_kit_normal', nrm(HB, 2.6), 512, 90); save('yard_kit_rough', np.dstack([RO] * 3), 512, 85)
json.dump({'trim': S1, 'kit': S2}, open(os.path.join(os.path.dirname(__file__), 'strips.json'), 'w'), indent=1); print(json.dumps({'trim': S1, 'kit': S2}))
