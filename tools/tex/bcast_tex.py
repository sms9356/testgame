# -*- coding: utf-8 -*-
# 방송실(v560) 마감 텍스처를 숫자로 짓는다 (직접 만든 원본 · 밖에서 받은 그림 없음)
#   bc_weave_*  흡음 벽 천: 굵은 평직, 실마다 밝기가 다르다 (밝은 회색으로 두고 재질 색으로 회색 · 청록을 낸다) — 한 장 0.5m
#   bc_loop_*   고리 카펫: 4mm 고리 줄, 밝고 어두운 실이 섞인 연회색 — 한 장 0.6m
#   bc_terr_map 인조석 물갈기(도끼다시): 회백 시멘트에 흰 · 회 · 검 · 담녹 · 베이지 쇄석(3~13mm)을 섞어 갈고 1.2m 마다 황동 줄눈 — 한 장 1.2m
# 실행: python -X utf8 tools/tex/bcast_tex.py [출력 폴더]
import sys, os
import numpy as np
from PIL import Image

OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'tex')
N = 512
rng = np.random.default_rng(560)
Y, X = np.mgrid[0:N, 0:N].astype(np.float32)


def blur(a, r):
    """이어 붙여도 이음매가 없게 둘러 감는 가우스 흐림"""
    f = np.fft.rfft2(a); ky = np.fft.fftfreq(N)[:, None]; kx = np.fft.rfftfreq(N)[None]
    return np.fft.irfft2(f * np.exp(-2 * (np.pi * r) ** 2 * (kx * kx + ky * ky)), s=a.shape).astype(np.float32)


def norm(a): return (a - a.mean()) / (a.std() + 1e-6)


def cloud(r): return norm(blur(rng.standard_normal((N, N)).astype(np.float32), r))


def normal_map(h, k):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k
    n = np.stack([-dx, dy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return ((n * .5 + .5) * 255 + .5).astype(np.uint8)


def save(name, a, q):
    p = os.path.join(OUT, name + '.webp'); Image.fromarray(a).save(p, quality=q, method=6)
    print(name, os.path.getsize(p) // 1024, 'KB', 'mean', [int(v) for v in np.asarray(a).reshape(-1, 3).mean(0)])


def weave():
    p = 8                                             # 실 간격 8px ≈ 7.8mm / 2 (굵은 직물) — N 을 나누어떨어지게
    n = N // p; ix, iy = (X // p).astype(int), (Y // p).astype(int)
    u, v = (X % p + .5) / p * 2 - 1, (Y % p + .5) / p * 2 - 1
    over = ((ix + iy) % 2).astype(np.float32)         # 1 = 날실이 위
    warp = np.sqrt(np.clip(1 - (u * .96) ** 2, 0, 1)) * (.62 + .38 * np.cos(v * np.pi / 2)); weft = np.sqrt(np.clip(1 - (v * .96) ** 2, 0, 1)) * (.62 + .38 * np.cos(u * np.pi / 2))
    h = np.where(over > .5, warp, weft)
    tw, tf = rng.normal(0, 1, n), rng.normal(0, 1, n)  # 실마다 밝기
    slub = blur(rng.standard_normal((N, N)).astype(np.float32), 1.2); slub = norm(slub)
    lx = norm(np.repeat(np.repeat(rng.standard_normal((n // 4, n)).astype(np.float32), 4, 0), p, 1).repeat(p, 0)[:N, :N]); ly = norm(np.repeat(np.repeat(rng.standard_normal((n, n // 4)).astype(np.float32), 4, 1), p, 0).repeat(p, 1)[:N, :N])
    tone = np.where(over > .5, tw[ix] * .55 + lx * .55, tf[iy] * .55 + ly * .55)
    c = 196 + tone * 9 + slub * 5 + (h - .8) * 70 + cloud(60) * 2.2
    img = np.stack([c * 1.0, c * .995, c * .985], -1)
    save('bc_weave_map', np.clip(img, 0, 255).astype(np.uint8), 82); save('bc_weave_normal', normal_map(h + slub * .05, 1.5), 84)


def loop():
    px, py = 8, 8; n = N // px
    row = (Y // py).astype(int); sh = (row % 2) * px / 2
    jx = rng.normal(0, .8, (n, n + 1)); ix = ((X + sh) // px).astype(int) % n
    u = ((X + sh) % px + .5) / px * 2 - 1 - jx[row % n, ix] * .22; v = (Y % py + .5) / py * 2 - 1
    r2 = (u * .92) ** 2 + (v * .86) ** 2; h = np.sqrt(np.clip(1 - r2, 0, 1))
    lv = rng.choice([0, 1, 2, 3], p=[.44, .30, .18, .08], size=(n, n)); tone = np.array([0, -13, 12, -34], np.float32)[lv][row % n, ix] + rng.normal(0, 3.5, (n, n))[row % n, ix]
    fib = norm(blur(rng.standard_normal((N, N)).astype(np.float32), .8))
    c = 176 + tone + (h - .7) * 74 + fib * 7 + cloud(48) * 3.2
    img = np.stack([c * .995, c * 1.0, c * .985], -1)
    save('bc_loop_map', np.clip(img, 0, 255).astype(np.uint8), 82); save('bc_loop_normal', normal_map(h + fib * .07, 1.7), 84)


def terr():
    from PIL import ImageDraw
    M, K = 1024, 4; S = M * K; px = S / 1200.; im = Image.new('RGB', (S, S), (171, 170, 163)); d = ImageDraw.Draw(im)   # px = 1mm
    kinds = [((226, 224, 215), .36), ((186, 185, 178), .22), ((66, 66, 68), .15), ((128, 143, 124), .12), ((197, 180, 154), .15)]; cs = np.array([k[0] for k in kinds], np.float32); pr = np.array([k[1] for k in kinds])
    for r0, r1, n in ((4.4, 7.0, 4200), (2.6, 4.4, 15000), (1.2, 2.6, 32000)):                                           # 큰 돌부터 · 잔돌이 틈을 메운다
        for _ in range(n):
            x, y = rng.uniform(0, S, 2); r = rng.uniform(r0, r1) * px; k = rng.integers(5, 9); a = np.sort(rng.uniform(0, 2 * np.pi, k)) + rng.uniform(0, 6.28); q = rng.uniform(.72, 1.0, k); e = rng.uniform(.62, 1.0); t = rng.uniform(0, np.pi)
            ux, uy = np.cos(a) * r * q, np.sin(a) * r * q * e; vx, vy = ux * np.cos(t) - uy * np.sin(t), ux * np.sin(t) + uy * np.cos(t); c = cs[rng.choice(5, p=pr)] + rng.normal(0, 7) + rng.normal(0, 3, 3); c = tuple(int(v) for v in np.clip(c, 0, 255))
            for ox in ((0, S) if x < r else (0, -S) if x > S - r else (0,)):
                for oy in ((0, S) if y < r else (0, -S) if y > S - r else (0,)): d.polygon([(x + ox + p, y + oy + w) for p, w in zip(vx, vy)], fill=c)
    a = np.asarray(im.resize((M, M), Image.LANCZOS), np.float32); f = np.fft.fftfreq(M); g = np.exp(-2 * (np.pi * 90) ** 2 * (f[:, None] ** 2 + f[None] ** 2)); w = np.fft.ifft2(np.fft.fft2(rng.standard_normal((M, M))) * g).real; a = a * (1 + (w / w.std() * .012)[..., None])   # 발길에 닳은 얼룩은 아주 옅게
    e = np.minimum(np.arange(M), M - 1 - np.arange(M)) + .5; b = np.minimum(e[:, None], e[None]); a[b < 2.0] = (150, 133, 96); m = (b >= 2.0) & (b < 3.0); a[m] = a[m] * .62   # 황동 줄눈 4mm
    save('bc_terr_map', np.clip(a, 0, 255).astype(np.uint8), 84)


weave(); loop(); terr()
