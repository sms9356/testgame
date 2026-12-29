# 복도 재설계(v571) 텍스처 굽기 — python tools/tex/corr08_tex.py [출력 폴더=assets/tex] [terr] [wain] [locker]
#   terrazzo08_{map,rough}  본관 복도 인조석 물갈기 (2.4 m 반복 · 쇄석 네 가지 크기 · 1.2 m 황동 줄눈)
#   wain08_{map,normal}     복도 하부벽 유성페인트 붓칠 (무채색 — 색은 corridor08.js 재질 색이 정한다)
#   locker08_{map,normal}   복도 나뭇결 2단 사물함 (문 4칸 × 2단 + 몸체용 나뭇결 띠)
#   인조석 · 붓칠은 전부 계산으로 그린다. 사물함 나뭇결만 저장소의 fac_oak (Poly Haven oak_veneer_01, CC0) 를 주황 쪽으로 물들여 쓴다.
import os, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); TEX = os.path.join(HERE, '..', '..', 'assets', 'tex')
OUT = sys.argv[1] if len(sys.argv) > 1 else TEX; ONLY = set(sys.argv[2:]) or {'terr', 'wain', 'locker'}; os.makedirs(OUT, exist_ok=True)

lin = lambda s: np.where(s <= .04045, s / 12.92, ((np.maximum(s, 0) + .055) / 1.055) ** 2.4)
srgb = lambda l: np.where(l <= .0031308, l * 12.92, 1.055 * np.maximum(l, 1e-6) ** (1 / 2.4) - .055)
hx = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

def blur(a, s):   # 이어지는(wrap) 가우스 흐림 — FFT
    sy, sx = s if isinstance(s, tuple) else (s, s); fy, fx = np.fft.fftfreq(a.shape[0]), np.fft.fftfreq(a.shape[1])
    return np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * np.pi ** 2 * sy ** 2 * fy ** 2)[:, None] * np.exp(-2 * np.pi ** 2 * sx ** 2 * fx ** 2)[None, :]).real
def noise(shape, s, r):   # 이음매 없는 잡음 (평균 0 · 표준편차 1)
    a = blur(r.random(shape), s); return (a - a.mean()) / a.std()
def half(a): return (a[0::2, 0::2] + a[1::2, 0::2] + a[0::2, 1::2] + a[1::2, 1::2]) / 4
def nrm(h_mm, px_mm, k=1.0):   # 높이(mm) → OpenGL 노멀
    dx = (np.roll(h_mm, -1, 1) - np.roll(h_mm, 1, 1)) / (2 * px_mm) * k; dy = (np.roll(h_mm, -1, 0) - np.roll(h_mm, 1, 0)) / (2 * px_mm) * k
    n = np.stack([-dx, dy, np.ones_like(dx)], -1); return n / np.linalg.norm(n, axis=-1, keepdims=True)
def halfN(n): m = np.stack([half(n[..., i]) for i in range(3)], -1); return m / np.linalg.norm(m, axis=-1, keepdims=True) * .5 + .5
def save(name, a, q=84):
    a = np.repeat(a[..., None], 3, -1) if a.ndim == 2 else a; p = f'{OUT}/{name}.webp'
    Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('uint8')).save(p, quality=q, method=6); print(name, a.shape, os.path.getsize(p) // 1024, 'KB', 'mean', (a.mean((0, 1)) * 255).round(1))

# ── 인조석 물갈기 ──────────────────────────────────────────────
def terr():
    R = np.random.default_rng(19780301); N = 2048; mm = 2400 / N   # 1.17 mm/px 로 그리고 절반으로 줄인다
    strip = 2                                                     # 줄눈 반폭(px) → 폭 4 px = 4.7 mm
    d = np.minimum.reduce([np.minimum(np.arange(N) + .5, N - np.arange(N) - .5), np.abs(np.arange(N) + .5 - N / 2)])   # 0 · 1.2 m 선까지 거리
    dl = np.minimum(d[:, None], d[None, :])
    occ = dl < strip + 1; free = lambda ys, xs, m: not (occ[np.ix_(ys, xs)] & m).any()
    # 바탕: 백시멘트 + 돌가루 (회백) — 넓은 얼룩은 약하게, 잔 알갱이는 또렷하게
    base = lin(hx('#c9c3b2'))[None, None] * (1 + .030 * noise((N, N), 90, R) + .035 * noise((N, N), 7, R) + .075 * noise((N, N), .8, R))[..., None]
    for k, (ty, tx) in enumerate([(0, 0), (0, 1), (1, 0), (1, 1)]):   # 칸마다 따로 부어 아주 조금씩 다르다
        base[ty * N // 2:(ty + 1) * N // 2, tx * N // 2:(tx + 1) * N // 2] *= [1.0, .982, 1.012, .994][k]
    img = base; rough = .50 + .035 * noise((N, N), 1.5, R)
    # 돌 종류: (비율, 색, 색 흔들림, 결 세기) — 백 · 상아 · 회 · 흑 · 담녹 · 적갈
    ST = [(.30, '#e9e5da', .05, .05), (.20, '#d6cbb2', .06, .06), (.22, '#97968f', .10, .08), (.17, '#3d3d3c', .22, .10), (.07, '#7d8874', .10, .10), (.04, '#8a6e5e', .12, .10)]
    P = np.cumsum([s[0] for s in ST]); P /= P[-1]; vein = noise((N, N), 2.2, R)
    AX = np.arange(-20, 21); GX, GY = np.meshgrid(AX, AX); cover = 0
    # 큰 돌부터 놓고 작은 돌이 사이를 메운다: (지름 mm 범위, 시도 수, 서로 띄우는 틈 px)
    for lo, hi, tries, gap in [(19, 28, 2400, 2.0), (10, 18, 17000, 1.1)]:
        put = 0
        for _ in range(tries):
            r = (lo + (hi - lo) * R.random() ** 1.6) / 2 / mm; cx, cy = R.random(2) * N; ix, iy = int(cx), int(cy); w = int(r * 1.25 + gap) + 2
            ys, xs = (np.arange(iy - w, iy + w + 1)) % N, (np.arange(ix - w, ix + w + 1)) % N
            if occ[ys[w], xs[w]]: continue
            if w <= 20: gx, gy = GX[20 - w:21 + w, 20 - w:21 + w] - (cx - ix), GY[20 - w:21 + w, 20 - w:21 + w] - (cy - iy)
            else: ax = np.arange(-w, w + 1); gx, gy = np.meshgrid(ax - (cx - ix), ax - (cy - iy))
            n = R.integers(5, 9); an = np.sort((np.arange(n) + R.random(n) * .8) / n * 6.2832) + R.random() * 6.28; rr = r * (.68 + .38 * R.random(n))   # 깨진 돌 = 불규칙한 볼록 다각형
            sd = np.max(np.cos(an)[:, None, None] * gx + np.sin(an)[:, None, None] * gy - rr[:, None, None], 0)
            if not free(ys, xs, sd < gap): continue
            occ[np.ix_(ys, xs)] |= sd < 0; a = np.clip(.5 - sd, 0, 1)[..., None]; q = ST[int(np.searchsorted(P, R.random()))]
            ix_ = np.ix_(ys, xs); c = lin(hx(q[1])) * np.exp(R.normal(0, q[2])) * (1 + R.normal(0, .018, 3)); v = 1 + q[3] * vein[ix_][..., None] + .05 * (gx * np.cos(an[0]) + gy * np.sin(an[0]))[..., None] / max(r, 2)
            img[ix_] = img[ix_] * (1 - a) + np.clip(c * v, .01, .95) * a; rough[ix_] = rough[ix_] * (1 - a[..., 0]) + (.34 + R.normal(0, .02)) * a[..., 0]; put += 1; cover += a.sum()
        print('  돌', lo, '-', hi, 'mm', put, '개 · 덮임', round(cover / N / N * 100, 1), '%', flush=True)
    # 잔돌: 남은 자리를 흔든 격자의 보로노이 칸으로 나눠 조금씩 줄인 조각 (8 mm → 4 mm 두 번)
    kc, kv = np.stack([lin(hx(s[1])) for s in ST]), np.array([s[2] for s in ST])
    for size, keep, shrink in [(7.8, .88, .75), (4.1, .82, .5)]:
        G = round(N * mm / size); cs = N / G; sx, sy = (np.arange(G)[None, :] + R.random((G, G))) * cs, (np.arange(G)[:, None] + R.random((G, G))) * cs; T = 256
        lab = np.zeros((N, N), 'int32'); ed = np.zeros((N, N), 'float32')
        for y0 in range(0, N, T):   # 가까운 씨앗 둘 → 칸 번호 · 칸 경계까지 거리
            yy, xx = np.mgrid[y0:y0 + T, 0:N].astype('float32') + .5; gy, gx = (yy / cs).astype(int), (xx / cs).astype(int); D, ID, WX, WY = [], [], [], []
            for j in (-2, -1, 0, 1, 2):
                for i in (-2, -1, 0, 1, 2):
                    if abs(i) + abs(j) > 3: continue
                    a, b = (gy + j) % G, (gx + i) % G; wx, wy = (sx[a, b] - xx + N / 2) % N - N / 2, (sy[a, b] - yy + N / 2) % N - N / 2; D.append((wx * wx + wy * wy).astype('float32')); ID.append(a * G + b); WX.append(wx.astype('float32')); WY.append(wy.astype('float32'))
            D = np.stack(D); o = np.argpartition(D, 1, 0)[:2]; o = np.where(np.take_along_axis(D, o[:1], 0) <= np.take_along_axis(D, o[1:], 0), o, o[::-1]); tk = lambda A: np.take_along_axis(np.stack(A), o, 0)
            d2 = np.take_along_axis(D, o, 0); ii, wx, wy = tk(ID), tk(WX), tk(WY); lab[y0:y0 + T] = ii[0]; ed[y0:y0 + T] = (d2[1] - d2[0]) / (2 * np.maximum(np.hypot(wx[1] - wx[0], wy[1] - wy[0]), 1e-3))
        n = G * G; on = (np.bincount(lab[occ], minlength=n) == 0) & (R.random(n) < keep)   # 이미 돌이 있는 칸은 비운다
        kind = np.searchsorted(P, R.random(n)); col = kc[kind] * np.exp(R.normal(0, 1, n) * kv[kind])[:, None]
        a = np.clip(ed - R.uniform(shrink * .5, shrink * 1.8, n)[lab], 0, 1) * on[lab]; img = img * (1 - a[..., None]) + col[lab] * (1 + .05 * vein)[..., None] * a[..., None]; rough = rough * (1 - a) + .35 * a
        occ |= a > .3; cover += a.sum(); print('  잔돌', size, 'mm', int(on.sum()), '개 · 덮임', round(cover / N / N * 100, 1), '%', flush=True)
    # 기공: 물갈이 뒤 남은 아주 작은 구멍 (때가 끼어 짙다)
    pits = blur((R.random((N, N)) < .00022).astype(float), .8) * 5; img *= (1 - .42 * np.clip(pits, 0, 1) * (dl > 4))[..., None]
    # 황동 줄눈: 가운데는 발길에 닦여 밝고, 양옆 틈에는 왁스 때
    m = np.clip(strip + .5 - dl, 0, 1)[..., None]; g = np.clip(1.6 - np.abs(dl - strip - .9), 0, 1)[..., None] * .34
    brass = lin(hx('#a98d54')) * (1 + .10 * noise((N, N), (30, 30), R) + .06 * noise((N, N), 1.2, R))[..., None]
    img = img * (1 - g); img = img * (1 - m) + brass * m; rough = rough * (1 - m[..., 0]) + .36 * m[..., 0]
    o = np.stack([half(img[..., i]) for i in range(3)], -1); t = lin(hx('#c5c0b0')); o *= t / o.mean((0, 1)); save('terrazzo08_map', srgb(o), 86)
    # 거칠기: 왁스 얼룩(닳은 곳은 탁함)을 얹고 평균 .37 로
    rh = half(rough); rh = half(rh); M = 512; rh = rh + .030 * noise((M, M), 26, R) + .022 * noise((M, M), 6, R); sc = noise((M, M), (1.0, 9), R); rh += .03 * np.clip(sc - 1.6, 0, 2); rh += .37 - rh.mean(); save('terrazzo08_rough', np.clip(rh, .22, .62), 80)

# ── 유성페인트 붓칠 ────────────────────────────────────────────
def strokes(N, mm, n, wmm, lmm, ang, R, amp, edge, body):   # 붓 한 획 = 털 결이 남은 긴 띠. 나중 획이 앞 획을 덮는다
    H = np.zeros((N, N))
    for _ in range(n):
        w, L = R.uniform(*wmm) / mm / 2, R.uniform(*lmm) / mm / 2; a = R.normal(0, ang); cx, cy = R.random(2) * N; ca, sa = np.cos(a), np.sin(a); hw, hh = int(abs(w * ca) + abs(L * sa)) + 3, int(abs(L * ca) + abs(w * sa)) + 3
        ax, ay = np.arange(-hw, hw + 1), np.arange(-hh, hh + 1); gx, gy = np.meshgrid(ax, ay); u, v = gx * ca + gy * sa, -gx * sa + gy * ca   # u = 폭 방향, v = 길이 방향
        k = 512; br = R.random(k); br = np.convolve(np.r_[br, br, br], np.exp(-.5 * (np.arange(-6, 7) / 1.1) ** 2), 'same')[k:2 * k]; br = (br - br.mean()) / br.std(); lo = np.convolve(np.r_[br, br, br], np.ones(17) / 17, 'same')[k:2 * k]
        t = u + 2.2 * np.sin(v / L * 2.2 + R.random() * 6); prof = np.interp(t % k, np.arange(k), br) * amp * (.65 + .35 * np.cos(v / L * 1.3)) + np.interp(t % k, np.arange(k), lo) * amp * .9 + R.normal(0, body)
        e = np.abs(u) / w; prof += edge * np.exp(-((e - .96) / .035) ** 2)   # 획 가장자리에 밀려 쌓인 칠
        al = ss(1.0, .93, e) * ss(1.0, .72, np.abs(v) / L + .10 * np.interp(t * 1.7 % k, np.arange(k), br)); ix = np.ix_((ay + int(cy)) % N, (ax + int(cx)) % N); H[ix] = H[ix] * (1 - al) + prof * al
    return H
def wain():
    R = np.random.default_rng(20080302)
    N = 1024; mm = 2500 / 3 / N   # 노멀 한 장 = .833 m (색 맵 2.5 m 의 1/3 — corridor08.js 에서 repeat 3)
    H = strokes(N, mm, 210, (62, 92), (260, 520), .055, R, .020, .030, .012); H += .012 * noise((N, N), 26, R)   # 밑 미장의 완만한 굴곡
    for _ in range(26): x, y, r = R.random() * N, R.random() * N, R.uniform(1.0, 2.2); gx, gy = np.meshgrid((np.arange(N) - x + N / 2) % N - N / 2, (np.arange(N) - y + N / 2) % N - N / 2); H += R.uniform(.05, .12) * np.exp(-(gx ** 2 + gy ** 2) / (2 * r * r))   # 칠에 앉은 먼지 알갱이
    save('wain08_normal', halfN(nrm(blur(H, .7), mm, 6.0)), 90)
    mm = 2500 / N; T = strokes(N, mm, 900, (65, 110), (300, 650), .05, R, .0065, .006, .012); T += .010 * noise((N, N), (150, 60), R) + .008 * noise((N, N), 22, R)
    c = np.array([1.0, 1.0, 1.0])[None, None] * (.90 * (1 + T))[..., None]
    warm = np.clip(noise((N, N), 55, R) - .9, 0, 2)[..., None]; c = c * (1 - warm * np.array([.004, .012, .028]))   # 손때로 살짝 누레진 자리
    sc = np.clip(noise((N, N), (.7, 16), R) - 3.0, 0, 1.2); c *= (1 - .10 * blur(sc, .5))[..., None]                 # 스친 가는 가로 자국
    save('wain08_map', np.stack([half(c[..., i]) for i in range(3)], -1), 94)

# ── 나뭇결 2단 사물함 ──────────────────────────────────────────
def locker():
    R = np.random.default_rng(20080825); N = 1024; CW, CH = 256, 384   # 문 한 칸 .378 × .60 m
    oak = lin(np.asarray(Image.open(f'{TEX}/fac_oak_map.webp').convert('RGB'), dtype=float) / 255); oak = oak / oak.mean((0, 1)); tone = lin(hx('#be8853'))
    wood = lambda ratio, k=1.0: tone * k * np.clip(ratio, .2, 3) ** np.array([.9, 1.05, 1.2])   # 어두운 결일수록 붉게
    C = np.zeros((N, N, 3)); H = np.zeros((N, N)); O = np.asarray(Image.fromarray(np.zeros((1, 1), 'uint8')))
    def crop(x, y, w, h, sx, sy):   # 참나무 결을 sx · sy 배로 줄여 가져온다 (이음매 없이 감는다)
        ys = (y + np.arange(int(h * sy))) % 1024; xs = (x + np.arange(int(w * sx))) % 1024; a = oak[np.ix_(ys, xs)]
        return np.stack([np.asarray(Image.fromarray(a[..., i].astype('float32')).resize((w, h), Image.LANCZOS)) for i in range(3)], -1)
    Y, X = np.mgrid[0:CH, 0:CW]
    for row in range(2):
        for col in range(4):
            c = wood(crop(int(R.integers(1024)), int(R.integers(1024)), CW, CH, 1.55, 1.75), 1 + R.normal(0, .045)); h = np.zeros((CH, CW)); kick = 28 if row else 0   # 아랫단 밑 4.5 cm 는 걸레받이 판
            x0, x1, y0, y1 = 2.0, CW - 2.0, 2.0 if row else 3.0, CH - 2.0 - kick; e = np.minimum.reduce([X + .5 - x0, x1 - X - .5, Y + .5 - y0, y1 - Y - .5]); inn = np.clip(e + .5, 0, 1)
            edge = np.exp(-((e - 1.6) / 1.1) ** 2); lit = edge * ((Y + .5 - y0 < 3.5) | (X + .5 - x0 < 3.5)); c = c * (1 + .22 * lit - .20 * (edge - lit))[..., None]   # 모서리 마감 띠
            wear = np.clip(noise((CH, CW), 5, R) - 1.1, 0, 1) * np.exp(-e / 7.0); c = c * (1 - .45 * wear[..., None]) + lin(hx('#c9b08a')) * .45 * wear[..., None]   # 모서리가 닳아 속이 보인다
            lx, ly = CW - 37, (52 if row else CH - 52); dl = np.hypot(X - lx, Y - ly); hand = np.exp(-(np.hypot(X - lx + 14, (Y - ly) * .8) / 46) ** 2); c *= (1 - .16 * hand * (1 + .3 * noise((CH, CW), 6, R)))[..., None]   # 자물쇠 둘레 손때
            if row: kd = np.clip((Y - (CH - 120)) / 90, 0, 1); c *= (1 - .13 * kd * np.clip(1 + .5 * noise((CH, CW), (5, 14), R), 0, 2))[..., None]   # 발에 차인 아래쪽
            for _ in range(R.integers(3, 7)):   # 가는 긁힘
                px, py, L, a = R.uniform(20, CW - 20), R.uniform(20, CH - 50), R.uniform(8, 42), R.normal(0, .5); t = (X - px) * np.cos(a) + (Y - py) * np.sin(a); s = -(X - px) * np.sin(a) + (Y - py) * np.cos(a) + .004 * t * t * R.normal(); k = np.exp(-(s / .55) ** 2) * (np.abs(t) < L / 2) * R.uniform(.12, .32); c = c * (1 - k[..., None]) + lin(hx('#d9bd92' if R.random() < .7 else '#4a2c18')) * k[..., None]
            # 이름표: 비닐 속 종이 (62 × 24 mm) — 글씨는 읽히지 않는 흐린 연필 줄
            if (row, col) not in ((0, 2), (1, 0)):
                w, hh = 42, 15; nx, ny = 62 + R.integers(-3, 4), (CH - 52 if not row else 52) + R.integers(-2, 3); a = R.normal(0, .018); u, v = (X - nx) * np.cos(a) + (Y - ny) * np.sin(a), -(X - nx) * np.sin(a) + (Y - ny) * np.cos(a)
                q = np.clip(np.minimum(w / 2 - np.abs(u), hh / 2 - np.abs(v)) + .5, 0, 1); sh = np.clip(np.minimum(w / 2 + 1.5 - np.abs(u - .8), hh / 2 + 1.5 - np.abs(v - 1)) , 0, 1) * .35; pap = np.broadcast_to(lin(hx('#e6dfca')) * R.uniform(.86, 1.0), c.shape).copy()
                wr = (np.abs(v + .5 - 1.6 * np.sin(u * 1.1 + col) * np.sin(u * .47 + row)) < .8) & (np.abs(u) < R.uniform(9, 14)); pap[wr] = pap[wr] * .45; c = c * (1 - sh[..., None]); c = c * (1 - q[..., None]) + pap * q[..., None]; h += .25 * q
            elif row == 0:   # 이름표가 떨어지고 접착 자국만 남은 칸
                q = ((np.abs(X - 62) < 21) & (np.abs(Y - (CH - 52)) < 8)).astype(float); q = q * (.5 + .25 * noise((CH, CW), 3, R)); c = c * (1 - .16 * np.clip(q, 0, 1)[..., None]) + .03 * np.clip(q, 0, 1)[..., None]
            # 캠 자물쇠: 검은 받침 고리 Ø28 + 은색 원통 (앞쪽 원통은 코드에서 입체로 덧씌운다)
            ring = np.clip(10.2 - dl, 0, 1); cyl = np.clip(7.4 - dl, 0, 1); sh = np.exp(-(np.hypot(X - lx - 1.5, Y - ly - 2.5) / 11) ** 4) * .4; c *= (1 - sh)[..., None]
            c = c * (1 - ring[..., None]) + lin(hx('#1c1c1d')) * ring[..., None]; met = .42 + .16 * np.cos(np.arctan2(Y - ly, X - lx) * 2 + .8); c = c * (1 - cyl[..., None]) + (met[..., None] * np.array([.98, 1, 1.02])) * cyl[..., None]
            slot = np.clip(1.3 - np.abs(X - lx), 0, 1) * (np.abs(Y - ly) < 4.2); c = c * (1 - slot[..., None]) + .015 * slot[..., None]
            gap = lin(hx('#1a110b')); c = c * inn[..., None] + gap * (1 - inn[..., None]); h = h - 3.0 * (1 - ss(0, 2.6, e)) + .9 * ring
            if kick:   # 걸레받이 판: 한 톤 어둡고 때가 탔다
                k = (Y >= CH - kick); kb = wood(crop(int(R.integers(1024)), int(R.integers(1024)), CW, CH, 1.2, 1.2), .50) * (1 - .28 * ss(CH - 14, CH, Y))[..., None]; c = np.where(k[..., None], kb, c); h = np.where(k, -1.2, h)
            C[row * CH:(row + 1) * CH, col * CW:(col + 1) * CW] = c; H[row * CH:(row + 1) * CH, col * CW:(col + 1) * CW] = h
    # 몸체 띠 (아래 256 px): 결이 가로로 흐른다 — 옆판(세워 쓴다) · 상판
    s = np.asarray([[0]]); big = np.stack([np.asarray(Image.fromarray(np.tile(oak[..., i], (2, 1))[:1536].astype('float32')).resize((256, 1024), Image.LANCZOS)) for i in range(3)], -1)
    f = ss(0, 90, np.arange(1024))[:, None, None]; src = np.stack([np.asarray(Image.fromarray(np.tile(oak[..., i], (3, 1))[:2048].astype('float32')).resize((640, 1024 + 256), Image.LANCZOS)) for i in range(3)], -1)[:, :256]
    a = src[:1024].copy(); w = ss(0, 256, np.arange(256))[:, None, None]; a[:256] = src[:256] * w + src[1024:1280] * (1 - w); C[768:] = wood(a.transpose(1, 0, 2), .93)
    C[768:] *= (1 - .10 * np.clip(noise((256, 1024), (5, 12), R) - .8, 0, 1.5))[..., None]
    save('locker08_map', srgb(C), 84); save('locker08_normal', halfN(nrm(blur(H, .6), 1.5, .55)), 88)

if 'terr' in ONLY: terr()
if 'wain' in ONLY: wain()
if 'locker' in ONLY: locker()
