# -*- coding: utf-8 -*-
# 체육관 · 수영장 · 대강당(v562~) 마감 텍스처를 숫자로 짓는다 (직접 만든 원본 · 밖에서 받은 그림 없음)
#   sp_maple_*  체육관 단풍나무 마루: 폭 57mm 쪽마루 40줄, 길이 0.6~1.5m 엇갈림, 광택 우레탄 · 신발 자국 — 한 장 2.28m
#   sp_mosa_*   수영장 25mm 유리질 모자이크(청록 4색 · 흰 줄눈) — 한 장 0.60m
#   sp_slat_*   대강당 흡음 나무 살: 폭 40 · 틈 14mm 세로 살 — 한 장 0.86m
# 실행: python -X utf8 tools/tex/sport_tex.py [출력 폴더]
import sys, os
import numpy as np
from PIL import Image
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'tex')
rng = np.random.default_rng(562)
def blur(a, rx, ry=None):
    ry = rx if ry is None else ry; n, m = a.shape; f = np.fft.rfft2(a); ky = np.fft.fftfreq(n)[:, None]; kx = np.fft.rfftfreq(m)[None]
    return np.fft.irfft2(f * np.exp(-2 * np.pi ** 2 * ((rx * kx) ** 2 + (ry * ky) ** 2)), s=a.shape).astype(np.float32)
norm = lambda a: (a - a.mean()) / (a.std() + 1e-6)
def nmap(h, k): dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; n = np.stack([-dx, dy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); return ((n * .5 + .5) * 255 + .5).astype(np.uint8)
def save(name, a, q=86): p = os.path.join(OUT, name + '.webp'); a = np.clip(a, 0, 255).astype(np.uint8); Image.fromarray(a).save(p, quality=q, method=6); print(name, os.path.getsize(p) // 1024, 'KB mean', np.asarray(a).reshape(-1, a.shape[2] if a.ndim > 2 else 1).mean(0).round())
def maple():   # 쪽마루는 세로(v)로 길다
    N = 1024; R = 40; w = N / R; X = np.arange(N); ix = (X / w).astype(int); fx = X / w - ix; tone = np.zeros((N, N), np.float32); hue = np.zeros((N, N), np.float32); gap = np.zeros((N, N), np.float32)
    g1 = norm(blur(rng.standard_normal((N, N)).astype(np.float32), .9, 46)); g2 = norm(blur(rng.standard_normal((N, N)).astype(np.float32), 3.2, 90)); fl = norm(blur(rng.standard_normal((N, N)).astype(np.float32), 5, 2.2)); grain = np.zeros((N, N), np.float32)
    for r in range(R):
        c = ix == r; y = int(rng.integers(0, 300)); y0 = y; cuts = [y]
        while True:
            y += int(rng.integers(270, 640))
            if y > y0 + N - 220: break
            cuts.append(y)
        cuts.append(y0 + N)
        for a, b in zip(cuts, cuts[1:]):
            s = np.arange(a, b) % N; t = rng.normal(0, 1); h = rng.normal(0, 1); sh = int(rng.integers(0, N)); q = np.ix_(s, np.where(c)[0]); tone[q] = t; hue[q] = h; grain[q] = (.62 * np.roll(g1, sh, 0) + .5 * np.roll(g2, sh, 0) + .22 * np.roll(fl, sh, 0) * (rng.random() < .3))[q]; e = np.ix_(np.array([a, a + 1]) % N, np.where(c)[0]); gap[e] = np.maximum(gap[e], .8)
    gap[:, fx < 1.3 / w] = 1
    k = 1 + tone * .045 + grain * .040 - gap * .30; base = np.array([214, 172, 116], np.float32); col = base * k[..., None]; col[..., 0] += hue * 3; col[..., 2] -= hue * 5; wear = blur(norm(blur(rng.standard_normal((N, N)).astype(np.float32), 60)), 8); col *= (1 + wear * .018)[..., None]
    for _ in range(26):   # 고무 밑창이 끌린 자국
        x, y, a, L = rng.integers(0, N), rng.integers(0, N), rng.uniform(0, 6.28), rng.uniform(20, 90); t = np.linspace(0, 1, 160); xs = (x + np.cos(a + t * .8) * L * t).astype(int) % N; ys = (y + np.sin(a + t * .8) * L * t).astype(int) % N; col[ys, xs] *= .90
    ro = .30 + .05 * np.clip(-wear, 0, 2) + gap * .35 + grain * .012; save('sp_maple_map', col, 88); save('sp_maple_normal', nmap(blur(-gap, .8) + grain * .02, 1.5), 84); save('sp_maple_rough', np.repeat((np.clip(ro, 0, 1) * 255)[..., None], 3, 2), 80)
def mosaic():
    N = 768; R = 24; w = N / R; Y, X = np.mgrid[0:N, 0:N]; ix, iy = (X / w).astype(int), (Y / w).astype(int); fx, fy = X / w - ix, Y / w - iy; m = .055; d = np.minimum.reduce([fx, 1 - fx, fy, 1 - fy]); tile = np.clip((d - m) / .03, 0, 1); pal = np.array([[58, 158, 168], [82, 178, 184], [46, 138, 154], [104, 192, 194], [70, 168, 176]], np.float32); p = rng.choice(5, (R, R), p=[.3, .26, .18, .1, .16]); jit = rng.normal(0, 1, (R, R)).astype(np.float32)
    c = pal[p[iy, ix]] * (1 + jit[iy, ix] * .035)[..., None]; cl = norm(blur(rng.standard_normal((N, N)).astype(np.float32), 5)); c *= (1 + cl * .02)[..., None]; g = np.array([206, 212, 206], np.float32) * (1 + norm(blur(rng.standard_normal((N, N)).astype(np.float32), 30)) * .05)[..., None]; col = g * (1 - tile[..., None]) + c * tile[..., None]
    tx, ty = rng.normal(0, .5, (R, R)).astype(np.float32), rng.normal(0, .5, (R, R)).astype(np.float32); h = blur(tile.astype(np.float32), 1.2) * 1.6 + tile * (tx[iy, ix] * (fx - .5) + ty[iy, ix] * (fy - .5)) * .5; ro = .14 * tile + .75 * (1 - tile); save('sp_mosa_map', col, 86); save('sp_mosa_normal', nmap(h.astype(np.float32), 1.1), 84); save('sp_mosa_rough', np.repeat((ro * 255)[..., None], 3, 2), 78)
def slat():
    N = 768; R = 16; w = N / R; X = np.arange(N); ix = (X / w).astype(int); fx = X / w - ix; s = 40 / 54; in_ = fx < s; e = np.minimum(fx, s - fx) / s; g1 = norm(blur(rng.standard_normal((N, N)).astype(np.float32), .8, 40)); g2 = norm(blur(rng.standard_normal((N, N)).astype(np.float32), 3, 80)); t = rng.normal(0, 1, R).astype(np.float32); sh = rng.integers(0, N, R); gr = np.stack([np.roll(g1[:, i] * .6 + g2[:, i] * .6, sh[ix[i]]) for i in range(N)], 1)
    k = 1 + t[ix][None] * .05 + gr * .06; wood = np.array([158, 112, 70], np.float32) * k[..., None] * np.clip(.72 + e * 3.2, 0, 1)[None, :, None]; col = np.where(in_[None, :, None], wood, np.array([26, 22, 19], np.float32)); h = np.tile(np.where(in_, np.clip(e * 9, 0, 1), -.8)[None], (N, 1)).astype(np.float32) + gr * .02; ro = np.where(in_[None], .52 + gr * .02, .95); save('sp_slat_map', col, 86); save('sp_slat_normal', nmap(blur(h, .9), 1.7), 84); save('sp_slat_rough', np.repeat((ro * 255)[..., None], 3, 2), 78)
maple(); mosaic(); slat()
