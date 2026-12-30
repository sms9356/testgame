# 정문 경비실 껍데기 재질 한 장(2K 아틀라스): 장판 · 온돌 장판지 · 꽃무늬 벽지 · 천장 텍스 · 타일 · 화강석 · 나무 턱 · 알루미늄 · 걸레받이 · 흰 칠 콘크리트 · 물자국(알파)
#   python -X utf8 tools/tex/guard_tex.py [모아 보기 그림 이름]
#   → assets/tex/guard_trim_{map,normal,orm}.webp  +  tools/tex/src/guard/trim.json (조각 이름 → 그림 안 자리 · 실제 길이 m, guard_shell.py 가 읽는다)
#   모든 조각은 이음매 없이 되풀이된다(주기 잡음) → 둘레 16 픽셀을 되풀이해 밉맵이 옆 조각을 물지 않게 한다. orm = (1, 거칠기, 금속)
import sys, os, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ND
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..'); S = 2048; PAD = 16; R = np.random.default_rng(20081019); PATCH = {}
hexc = lambda r, g, b: np.array([r, g, b], np.float32) / 255
def noise(h, w, beta=1.6, lo=1, hi=1e9, ax=(1, 1)):   # 되풀이되는 잡음 (평균 0 · 표준편차 1): lo..hi = 긴 쪽 길이 안 물결 수 · ax 가 큰 쪽으로 길게 늘어난다
    M = max(h, w); fy = np.fft.fftfreq(h)[:, None] * M * ax[1]; fx = np.fft.rfftfreq(w)[None] * M * ax[0]; f = np.hypot(fx, fy); a = np.where((f >= lo) & (f <= hi), 1 / np.maximum(f, .5) ** beta, 0)
    n = np.fft.irfft2(a * np.exp(2j * np.pi * R.random(a.shape)), s=(h, w)); return ((n - n.mean()) / (n.std() + 1e-9)).astype(np.float32)
blur = lambda a, s: ND.gaussian_filter(a, s if np.ndim(a) == 2 else (s, s, 0), mode='wrap')
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(c, d, k): return c * (1 - k[..., None]) + np.asarray(d, np.float32) * k[..., None]
def flat(h, w, c): return np.ones((h, w, 3), np.float32) * c
def grid(h, w, nx, ny, off=None):   # 줄눈까지 거리(픽셀) · 칸 번호 (off: 줄마다 밀기)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32); y += .5; x += .5; j = np.floor(y * ny / h); xx = (x + (j % 2) * (off or 0) * w / nx) % w; i = np.floor(xx * nx / w); dx = xx - i * w / nx; dy = y - j * h / ny; return np.minimum(np.minimum(dx, w / nx - dx), np.minimum(dy, h / ny - dy)), i.astype(int), j.astype(int)
def specks(h, w, n, r0, r1, el=1.):   # 점 · 긁힘 모양 (되풀이)
    m = np.zeros((h, w), np.float32)
    for _ in range(n):
        cx, cy, a = R.random() * w, R.random() * h, R.random() * np.pi; r = R.uniform(r0, r1); L = int(r * el + 3); yy, xx = np.mgrid[-L:L + 1, -L:L + 1]; u = xx * np.cos(a) + yy * np.sin(a); v = -xx * np.sin(a) + yy * np.cos(a); k = np.clip(1.3 - np.hypot(u / (r * el), v / r), 0, 1)
        ys = (int(cy) + yy) % h; xs = (int(cx) + xx) % w; m[ys, xs] = np.maximum(m[ys, xs], k)
    return m
def scratches(h, w, n, l0, l1, wd=1.):
    k = 2; im = Image.new('L', (w * k, h * k)); d = ImageDraw.Draw(im)
    for _ in range(n):
        x, y, a, L, b = R.random() * w, R.random() * h, R.random() * 2 * np.pi, R.uniform(l0, l1), R.uniform(-.8, .8); q = [(x + L * t * np.cos(a + b * t), y + L * t * np.sin(a + b * t)) for t in np.linspace(0, 1, 9)]; v = int(R.uniform(70, 255))
        for ox in (-w, 0, w):
            for oy in (-h, 0, h): d.line([((p + ox) * k, (r + oy) * k) for p, r in q], fill=v, width=max(1, int(wd * k * R.uniform(.5, 1))))
    return np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255
def add(name, wm, hm, ppm, fn):   # fn(h, w, ppm) → 색 · 거칠기 · 높이(m) [· 금속 · 알파]
    w, h = round(wm * ppm), round(hm * ppm); r = fn(h, w, ppm); c, ro, he = r[:3]; me = r[3] if len(r) > 3 else 0; al = r[4] if len(r) > 4 else None; one = lambda v: np.ones((h, w), np.float32) * v
    gx = (np.roll(he, -1, 1) - np.roll(he, 1, 1)) * ppm / 2; gy = (np.roll(he, 1, 0) - np.roll(he, -1, 0)) * ppm / 2; n = np.stack([-gx, -gy, np.ones_like(gx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    PATCH[name] = dict(c=np.clip(c, 0, 1), o=np.stack([one(1), np.clip(one(ro), .04, 1), one(me)], -1), n=n * .5 + .5, a=one(1) if al is None else np.clip(al, 0, 1), m=(wm, hm))

# ── 바닥 ──
def vinyl(h, w, p):   # 미색 장판: 450 각 무늬 넷 × 넷, 조각 끝(1.8m)이 진짜 이음
    d, i, j = grid(h, w, 4, 4); tone = R.uniform(-1, 1, (4, 4))[j, i]; marb = noise(h, w, 1.25, 3, 200); fine = noise(h, w, .5, 60)
    c = flat(h, w, hexc(181, 171, 146)) * (1 + .030 * tone + .035 * marb + .022 * fine)[..., None]; c = mix(c, hexc(150, 134, 104), .34 * smooth(.6, 2.2, noise(h, w, 1.9, 2, 30)))
    c = mix(c, hexc(96, 84, 66), .55 * specks(h, w, 60, 1.0, 3.2, 2)); sc = scratches(h, w, 34, 14, 90, 1.1); c = mix(c, hexc(84, 72, 58), .42 * sc)
    jt = 1 - smooth(.4, 1.5, d); c = mix(c, hexc(98, 86, 68), .62 * jt); y, x = np.mgrid[0:h, 0:w]; e = np.minimum(np.minimum(x + .5, w - x - .5), np.minimum(y + .5, h - y - .5)); seam = 1 - smooth(.8, 2.6, e); c = mix(c, hexc(62, 52, 42), .75 * seam); c = mix(c, hexc(120, 106, 84), .30 * (1 - smooth(2, 26, e)))
    ro = .46 + .07 * noise(h, w, 1.5, 2, 60) + .10 * sc; return c, ro, .00012 * fine - .0005 * jt - .0012 * seam - .0002 * sc
def ondol(h, w, p):   # 콩기름 먹인 장판지: 90 각 두 장이 겹쳐 붙은 이음 · 얼룩 · 접힌 자국
    d, i, j = grid(h, w, 2, 1); y, x = np.mgrid[0:h, 0:w].astype(np.float32); u = (x % (w / 2)) / p; v = y / p; c = flat(h, w, hexc(214, 170, 96)); f = noise(h, w, 1.1, 10, 300); big = noise(h, w, 2.1, 1, 14)
    c = c * (1 + .045 * big + .030 * f + .05 * (i == 1) * .6)[..., None]; c = mix(c, hexc(178, 128, 62), .24 * smooth(.3, 2.2, noise(h, w, 1.8, 2, 40))); c = mix(c, hexc(222, 184, 110), .40 * smooth(.8, 2.4, noise(h, w, 1.7, 3, 30, (1, .5))))
    lap = np.exp(-((u - .030) / .010) ** 2) + np.exp(-((v - .030) / .010) ** 2); c = mix(c, hexc(150, 98, 38), np.clip(.26 * lap, 0, 1)); ed = (1 - smooth(.6, 2.2, np.minimum(u, v) * p)); c = mix(c, hexc(112, 72, 32), .60 * ed)
    c = mix(c, hexc(228, 192, 122), .35 * (np.abs(u - .47) < .0022)); sc = scratches(h, w, 26, 10, 70, 1.); c = mix(c, hexc(110, 68, 26), .45 * sc); c = mix(c, hexc(84, 50, 22), .6 * specks(h, w, 22, .8, 2.4))
    hh = .0007 * (1 - smooth(.0, .035, np.minimum(u, v))) * (1 - ed) + .0004 * noise(h, w, 2.2, 2, 20) + .00003 * f - .0002 * sc; return c, .30 + .06 * big + .08 * smooth(.4, 2, noise(h, w, 1.6, 3, 50)), hh
def ftile(h, w, p):   # 100 각 바닥 타일 (탕비 · 신발 벗는 자리)
    d, i, j = grid(h, w, 8, 8); t = R.uniform(-1, 1, (8, 8))[j, i]; f = noise(h, w, .9, 12, 300); g = smooth(1.0, 2.3, d); c = flat(h, w, hexc(164, 153, 139)) * (1 + .055 * t + .035 * f)[..., None]; sp = specks(h, w, 520, .8, 2.6, 1.5) * smooth(-.6, 1.4, noise(h, w, 1.6, 2, 20)); c = mix(c, hexc(92, 80, 68), .55 * sp)
    c = mix(flat(h, w, hexc(92, 84, 74)) * (1 + .09 * noise(h, w, .8, 20))[..., None], hexc(0, 0, 0), np.zeros((h, w), np.float32)) * (1 - g[..., None]) + c * g[..., None]; c = mix(c, hexc(84, 74, 60), .30 * (1 - smooth(1, 12, d)))
    return c, .52 + .06 * f + .28 * (1 - g), .0013 * smooth(.8, 4.5, d) + .00008 * f + .0004 * (t * .2)
# ── 벽 · 천장 ──
def wtile(h, w, p):   # 100 각 흰 벽 타일 : 번들거리고 줄눈은 누렇다
    d, i, j = grid(h, w, 8, 8); t = R.uniform(-1, 1, (8, 8))[j, i]; g = smooth(.5, 1.7, d); c = flat(h, w, hexc(224, 222, 214)) * (1 + .018 * t + .010 * noise(h, w, 1.6, 2, 30))[..., None]; c = mix(c, hexc(188, 176, 150), .30 * smooth(.6, 2.4, noise(h, w, 1.8, 2, 16)))
    gr = flat(h, w, hexc(168, 160, 142)) * (1 + .11 * noise(h, w, 1.2, 4))[..., None]; c = gr * (1 - g[..., None]) + c * g[..., None]; a = R.uniform(-1, 1, (8, 8, 2)); y, x = np.mgrid[0:h, 0:w].astype(np.float32); tx = ((x * 8 / w) % 1 - .5) * a[j, i, 0] + ((y * 8 / h) % 1 - .5) * a[j, i, 1]   # 타일마다 조금씩 기울어 반사가 다르다
    return c, .14 + .02 * t + .62 * (1 - g), .0011 * smooth(.6, 4.5, d) + .0006 * tx * g
def paper(h, w, p):   # 누렇게 바랜 꽃무늬 벽지: 폭 .53 두 장, 반 칸 내려 앉은 장미 다발
    k = 3; W, H = w * k, h * k; leaf, rose, vein = [Image.new('L', (W, H)) for _ in range(3)]; dl, dr, dv = map(ImageDraw.Draw, (leaf, rose, vein)); G = np.random.default_rng(7); px = p * k
    def put(fn, x, y):
        for ox in (-W, 0, W):
            for oy in (-H, 0, H):
                if -px * .16 < x + ox < W + px * .16 and -px * .16 < y + oy < H + px * .16: fn(x + ox, y + oy)
    def lf(x, y, a, L, b, v):   # 잎 하나 + 잎맥
        pt = [(x + (np.cos(a) * L * t - np.sin(a) * b * s * np.sin(np.pi * t ** .8)) * px, y + (np.sin(a) * L * t + np.cos(a) * b * s * np.sin(np.pi * t ** .8)) * px) for s, T in ((1, np.linspace(0, 1, 9)), (-1, np.linspace(1, 0, 9))) for t in T]; dl.polygon(pt, fill=v); dv.line([(x + np.cos(a) * L * t * px, y + np.sin(a) * L * t * px) for t in (.1, .9)], fill=170, width=2)
        for t in (.35, .55, .72): [dv.line([(x + np.cos(a) * L * t * px, y + np.sin(a) * L * t * px), (x + (np.cos(a) * L * (t + .16) - s * np.sin(a) * b * .7) * px, y + (np.sin(a) * L * (t + .16) + s * np.cos(a) * b * .7) * px)], fill=110, width=1) for s in (-1, 1)]
    def rs(x, y, r, v, a0):   # 겹꽃 하나
        for q, n in ((1., 6), (.72, 5), (.45, 4)):
            for m in range(n):
                a = a0 + q * 5 + 2 * np.pi * m / n; cx, cy, rr = x + np.cos(a) * r * q * .55 * px, y + np.sin(a) * r * q * .55 * px, r * .52 * q ** .5 * px; dr.ellipse((cx - rr, cy - rr, cx + rr, cy + rr), fill=int(v * (.72 + .28 * (1 - q)) + G.uniform(-22, 22))); dv.arc((cx - rr, cy - rr, cx + rr, cy + rr), np.degrees(a) - 85, np.degrees(a) + 85, fill=120, width=2)
        dr.ellipse((x - r * .16 * px, y - r * .16 * px, x + r * .16 * px, y + r * .16 * px), fill=min(255, int(v * 1.15)))
    def bouquet(x, y, s, rot):
        sd = G.integers(1 << 30); keep = G.bit_generator.state
        def one(X, Y):
            G.bit_generator.state = np.random.default_rng(sd).bit_generator.state
            for m in range(7):   # 줄기마다 잎 셋 · 넷
                a = rot + 2 * np.pi * m / 7 + G.uniform(-.28, .28); L = s * G.uniform(.052, .088); bend = G.uniform(-.7, .7); v = int(G.uniform(120, 215)); q = [(X + np.cos(a + bend * t) * L * t * px, Y + np.sin(a + bend * t) * L * t * px) for t in np.linspace(.2, 1, 7)]; dv.line(q, fill=150, width=3); dl.line(q, fill=120, width=3)
                for t, sd2 in ((.55, 1), (.68, -1), (.98, 0)): e = a + bend * t; lf(X + np.cos(e) * L * t * px, Y + np.sin(e) * L * t * px, e + sd2 * G.uniform(.6, .95), s * G.uniform(.022, .034), s * G.uniform(.0060, .0085), v)
            for m, (q, z, v) in enumerate(((.030, .030, 185), (.028, .026, 150), (.030, .024, 215), (.052, .016, 170), (.055, .014, 140))): a = rot + .9 + 2.2 * m; rs(X + np.cos(a) * s * q * px, Y + np.sin(a) * s * q * px, s * z, v, a)
            G.bit_generator.state = keep
        put(one, x, y); G.random()
    for cx in range(4):
        for cy in range(4): bouquet((cx + .5) * W / 4 + G.uniform(-.012, .012) * px, (cy + (.5 if cx % 2 else 0) + .02) * H / 4, (.96, .74)[(cx + cy) % 2], G.uniform(0, 6))
    for cx in range(4):
        for cy in range(4): X, Y = (cx + .02) * W / 4, (cy + (.5 if cx % 2 else .02) + .24) * H / 4; put(lambda a, b: (rs(a, b, .011, 160, cx), [lf(a, b, q + cx, .020, .0055, 140) for q in (0, 1.2, 3.3)]), X, Y)
    L, Q, V = [np.asarray(q.filter(ImageFilter.GaussianBlur(1.6)).resize((w, h), Image.LANCZOS), np.float32) / 255 for q in (leaf, rose, vein)]; f = noise(h, w, .7, 30); weave = noise(h, w, .2, 90, 1e9, (1, .35)); worn = np.clip(.80 + .16 * noise(h, w, 1.6, 4, 60), .35, 1)
    c = flat(h, w, hexc(208, 191, 163)) * (1 + .016 * f + .014 * weave)[..., None]; c = mix(c, hexc(184, 160, 122), .32 * smooth(.2, 2.4, noise(h, w, 2, 1, 10))); c = mix(c, hexc(147, 141, 114), np.clip(L * worn * .92, 0, 1)); c = mix(c, hexc(186, 146, 126), np.clip(Q * worn * 1.0, 0, 1)); c = mix(c, hexc(122, 104, 82), .62 * V * worn)
    y, x = np.mgrid[0:h, 0:w]; u = np.minimum(x % (w // 2), w // 2 - x % (w // 2)); sm = 1 - smooth(.3, 1.6, u.astype(np.float32)); c = mix(c, hexc(150, 128, 92), .55 * sm); return c, .84 + .03 * f, .00009 * weave + .00006 * f + .00010 * (L + Q) - .0004 * sm
def ceil(h, w, p):   # 석고 텍스 300 × 600 (벽돌처럼 엇갈림) : 벌레 먹은 홈 · 핀 자국 · 누런 물자국
    d, i, j = grid(h, w, 2, 4, .5); t = R.uniform(-1, 1, (4, 2))[j, i]; f = noise(h, w, .8, 30); pit = specks(h, w, 2600, .5, 1.25, 2.2); g = smooth(.5, 2.0, d); c = flat(h, w, hexc(212, 208, 196)) * (1 + .020 * t + .016 * f)[..., None]; c = mix(c, hexc(160, 153, 138), .42 * pit)
    c = mix(c, hexc(128, 120, 104), .70 * (1 - g)); c = mix(c, hexc(186, 166, 126), .26 * smooth(1.1, 2.4, noise(h, w, 2, 1, 8))); return c, .93, .0012 * smooth(0, 3.5, d) - .0004 * pit + .00015 * f
def conc(h, w, p):   # 흰 수성 칠 콘크리트 (띠 · 밑단 · 지붕판): 거푸집 결 · 붓 자국 · 실금 · 벗겨짐
    f = noise(h, w, .9, 8, 400); big = noise(h, w, 1.9, 1, 16); br = noise(h, w, 1.0, 6, 300, (6, 1)); c = flat(h, w, hexc(214, 210, 199)) * (1 + .022 * f + .032 * big + .015 * br)[..., None]; c = mix(c, hexc(158, 150, 132), .34 * smooth(.5, 2.2, noise(h, w, 1.7, 2, 30)))
    ch = smooth(2.75, 3.1, noise(h, w, 1.05, 7, 140)); c = mix(c, hexc(146, 142, 132), .80 * ch); cr = np.abs(noise(h, w, 1.9, 2, 40)); cr = (1 - smooth(.006, .026, cr)) * smooth(.7, 1.5, noise(h, w, 2, 1, 6)); c = mix(c, hexc(112, 104, 90), .55 * cr); hole = specks(h, w, 60, .8, 2.2); c = mix(c, hexc(120, 113, 100), .6 * hole)
    return c, .82 + .04 * f, .0004 * f + .0003 * br - .0009 * ch - .0008 * cr - .0012 * hole
def rooft(h, w, p):   # 옥상 회녹색 도막 방수 · 먼지
    f = noise(h, w, 1., 6); c = flat(h, w, hexc(104, 112, 104)) * (1 + .05 * f)[..., None]; return mix(c, hexc(134, 126, 108), .30 * smooth(-.6, 1.8, noise(h, w, 1.0, 5, 60))), .85, .0006 * f
# ── 막대 재질 (가로 = 길이 방향) ──
def granite(h, w, p):   # 회갈색 화강석 선반
    a, b, c3 = noise(h, w, .25, 60), noise(h, w, .35, 50), noise(h, w, .6, 25, 200); c = flat(h, w, hexc(148, 140, 131)) * (1 + .10 * c3)[..., None]; c = mix(c, hexc(62, 58, 56), .72 * smooth(.75, 1.5, a)); c = mix(c, hexc(198, 190, 180), .62 * smooth(.8, 1.6, b)); c = mix(c, hexc(170, 134, 116), .30 * smooth(1.0, 1.9, noise(h, w, .4, 40))); return mix(c, hexc(92, 86, 76), .28 * smooth(.4, 2, noise(h, w, 1.8, 2, 12))), .56 + .07 * c3, .00015 * a
def wood(h, w, p):   # 니스 칠 나무 턱
    g = noise(h, w, 1.0, 5, 500, (22, 1.)); f = noise(h, w, .6, 40, 1e9, (18, 1)); c = flat(h, w, hexc(138, 92, 54)) * (1 + .12 * g + .07 * f)[..., None]; c = mix(c, hexc(66, 36, 18), .48 * smooth(.8, 2.0, g)); wn = smooth(.9, 2.2, noise(h, w, 1.6, 2, 60, (1.8, 1))); c = mix(c, hexc(170, 120, 72), .36 * wn); sc = scratches(h, w, 18, 10, 80); return mix(c, hexc(56, 32, 18), .4 * sc), .38 + .22 * wn, .00010 * f - .0002 * sc
def alu(h, w, p):   # 회색 알루미늄 새시: 압출 결 · 산화 얼룩
    b = noise(h, w, .35, 20, 1e9, (30, 1)); ox = smooth(.5, 2.2, noise(h, w, 1.3, 4, 200)); c = flat(h, w, hexc(158, 161, 161)) * (1 + .030 * b + .03 * noise(h, w, 1.9, 1, 12))[..., None]; c = mix(c, hexc(128, 127, 122), .26 * ox); c = mix(c, hexc(96, 90, 80), .5 * specks(h, w, 60, .6, 1.8)); return c, .40 + .05 * b + .20 * ox, .00005 * b, .62 - .35 * ox
def skirt(h, w, p):   # 짙은 갈색 걸레받이: 아래가 벗겨짐
    y = np.mgrid[0:h, 0:w][0].astype(np.float32) / h; f = noise(h, w, 1., 6); c = flat(h, w, hexc(46, 37, 34)) * (1 + .10 * f)[..., None]; ch = smooth(1.75, 2.1, noise(h, w, 1.1, 5, 200) + .75 * y); c = mix(c, hexc(128, 104, 86), .80 * ch); c = mix(c, hexc(96, 88, 78), .22 * smooth(.6, 1, y)); sc = scratches(h, w, 50, 6, 50); return mix(c, hexc(110, 98, 88), .45 * sc), .48 + .10 * f * .5 + .25 * ch, -.0006 * ch + .0001 * f
def steel(h, w, p):   # 회청색 칠 철틀 (바깥문 틀): 모서리 녹 · 붓 자국
    f = noise(h, w, 1., 5); br = noise(h, w, .8, 8, 400, (10, 1)); c = flat(h, w, hexc(124, 136, 142)) * (1 + .030 * f + .022 * br)[..., None]; ch = smooth(2.45, 2.8, noise(h, w, 1.5, 4, 120)); c = mix(c, hexc(104, 70, 50), .75 * ch); return mix(c, hexc(92, 92, 86), .30 * smooth(.8, 2.2, noise(h, w, 1.7, 2, 30))), .50 + .04 * f + .3 * ch, .00012 * br - .0004 * ch, .06
def pvc(h, w, p):   # 회색 홈통 · 전선관
    f = noise(h, w, 1., 4); c = flat(h, w, hexc(150, 154, 155)) * (1 + .035 * f)[..., None]; return mix(c, hexc(108, 104, 94), .45 * smooth(.3, 2.1, noise(h, w, 1.5, 2, 90, (3, 1)))), .55 + .05 * f, .0001 * f
def frost(h, w, p): f = noise(h, w, .3, 25, 1e9); return flat(h, w, hexc(150, 160, 160)) * (1 + .05 * f)[..., None], .30, .0006 * f   # 불투명 무늬 유리
def dark(h, w, p): return flat(h, w, hexc(27, 27, 28)) * (1 + .08 * noise(h, w, 1., 3))[..., None], .75, np.zeros((h, w), np.float32)
# ── 물자국 (알파): 위 = 시작 ──
def streaks(col, n, lmin, lmax, wmin, wmax, amp, seed, side=False):
    def fn(h, w, p):
        G = np.random.default_rng(seed); y, x = np.mgrid[0:h, 0:w].astype(np.float32); a = np.zeros((h, w), np.float32); wob = blur(noise(h, w, 1.6, 2, 14, (1, .6)), 1.5) * .006 * p
        for _ in range(n):
            cx, L, b, k = G.random() * w, G.uniform(lmin, lmax) * h, G.uniform(wmin, wmax) * p, G.uniform(.35, 1) * amp; dx = (x + wob - cx + w / 2) % w - w / 2; a = np.maximum(a, k * np.exp(-(dx / (b * (1 - .35 * y / h))) ** 2) * (1 - smooth(L * .25, L, y)) * smooth(-2, 5, y))
        a = blur(a, 1.2) * np.clip(1 + .30 * noise(h, w, 1.1, 5, 200, (1, .3)), .3, 1.5); a = np.maximum(a, .34 * amp * (1 - smooth(0, .16 * h, y + noise(h, w, 1.4, 2, 30) * .03 * h)))   # 맨 위는 이어진 때
        edge = smooth(0, .05 * w, np.minimum(x, w - 1 - x)); return flat(h, w, col) * (1 + .1 * noise(h, w, 1.2, 4))[..., None], .9, np.zeros((h, w), np.float32), 0, a * (edge if side else 1) * (1 - smooth(.88 * h, h - 2, y))
    return fn
def basegr(h, w, p):   # 밑동 흙때 · 이끼 (아래 = 바닥)
    y = 1 - np.mgrid[0:h, 0:w][0].astype(np.float32) / h; n = noise(h, w, 1.5, 2, 80); a = np.clip(.62 * np.exp(-y / .22) * (1 + .5 * n), 0, .85) * (1 - smooth(.8, 1, y)); m = smooth(.7, 1.6, noise(h, w, 1.3, 4, 120)) * np.exp(-y / .14); c = mix(flat(h, w, hexc(74, 66, 54)), hexc(82, 90, 52), np.clip(m * 1.2, 0, .9)); return c, .95, np.zeros((h, w), np.float32), 0, np.clip(a + .4 * m, 0, .9)
def ringst(h, w, p):   # 처마 밑면 물 번짐: 가장자리가 짙은 얼룩
    f = noise(h, w, 2.2, 1, 24); y, x = np.mgrid[0:h, 0:w].astype(np.float32); e = np.minimum(np.minimum(x, w - 1 - x) / w, np.minimum(y, h - 1 - y) / h); f = f - 1.8 * (1 - smooth(0, .30, e)) + .5; rim = np.exp(-((f - .35) / .10) ** 2) + .6 * np.exp(-((f - .85) / .08) ** 2); return flat(h, w, hexc(122, 100, 66)), .95, np.zeros((h, w), np.float32), 0, np.clip(.42 * rim + .16 * smooth(.35, .5, f), 0, .6) * smooth(0, .08, e)
def screen(h, w, p):   # 방충망 (멀리서는 옅은 회색 막)
    y, x = np.mgrid[0:h, 0:w]; k = ((x % 4 == 0) | (y % 4 == 0)); return flat(h, w, hexc(70, 74, 74)), .7, np.zeros((h, w), np.float32), .2, np.where(k, .62, .16).astype(np.float32)

add('VINYL', 1.8, 1.8, 480, vinyl); add('ONDOL', 1.8, .9, 480, ondol); add('PAPER', 1.06, 1.06, 600, paper); add('CEIL', 1.2, 1.2, 400, ceil); add('FTILE', .8, .8, 560, ftile); add('WTILE', .8, .8, 560, wtile)
add('CONC', 1.6, .8, 400, conc); add('GRAN', 1.2, .3, 480, granite); add('WOOD', 1.2, .2, 640, wood); add('ALU', .6, .12, 800, alu); add('SKIRT', 1.2, .1, 640, skirt); add('STEEL', .6, .2, 640, steel); add('PVC', .6, .2, 480, pvc); add('ROOF', .8, .8, 240, rooft); add('FROST', .2, .2, 480, frost); add('DARK', .1, .1, 480, dark)
add('RAIN1', 1.2, .9, 220, streaks(hexc(112, 100, 78), 11, .25, .95, .012, .055, .30, 3)); add('RAIN2', 1.2, .9, 220, streaks(hexc(120, 108, 84), 6, .2, .9, .014, .08, .20, 9)); add('RUST', .9, .6, 260, streaks(hexc(128, 74, 34), 12, .25, .9, .006, .024, .66, 21, True)); add('FASC', 1.6, .42, 240, streaks(hexc(84, 80, 70), 22, .12, .8, .004, .022, .36, 5)); add('BASE', 1.6, .4, 240, basegr); add('RING', 1.2, .45, 240, ringst); add('SCREEN', .2, .2, 480, screen)

# ── 한 장에 담기 (키 순서로 줄 채우기 → 빈자리에 작은 것) ──
free = [(0, 0, S, S)]; atlas = {k: np.zeros((S, S, n), np.float32) for k, n in (('c', 3), ('n', 3), ('o', 3), ('a', 1))}; atlas['n'][:] = (.5, .5, 1); atlas['o'][:] = (1, .8, 0); atlas['c'][:] = .5; atlas['a'][:] = 1; J = {}
for name in sorted(PATCH, key=lambda k: -max(PATCH[k]['a'].shape) * 1000 - min(PATCH[k]['a'].shape)):
    q = PATCH[name]; h, w = q['a'].shape; H, W = h + 2 * PAD, w + 2 * PAD; fit = [(min(fw - W, fh - H), fy, fx, k) for k, (fx, fy, fw, fh) in enumerate(free) if fw >= W and fh >= H]
    if not fit: raise SystemExit('자리가 모자라다 ' + name)
    X, Y = free[min(fit)[3]][:2]; nf = []
    for fx, fy, fw, fh in free:   # 최대 직사각형 (겹치면 네 조각으로 나눈다)
        if X >= fx + fw or X + W <= fx or Y >= fy + fh or Y + H <= fy: nf.append((fx, fy, fw, fh)); continue
        if X > fx: nf.append((fx, fy, X - fx, fh))
        if X + W < fx + fw: nf.append((X + W, fy, fx + fw - X - W, fh))
        if Y > fy: nf.append((fx, fy, fw, Y - fy))
        if Y + H < fy + fh: nf.append((fx, Y + H, fw, fy + fh - Y - H))
    free = [a for i, a in enumerate(nf) if not any(i != j and a[0] >= b[0] and a[1] >= b[1] and a[0] + a[2] <= b[0] + b[2] and a[1] + a[3] <= b[1] + b[3] and (a != b or i > j) for j, b in enumerate(nf))]
    al = q['a'][..., None]; edge = 'edge' if name in ('RAIN1', 'RAIN2', 'RUST', 'FASC', 'BASE', 'RING') else 'wrap'
    for k, v in (('c', q['c']), ('n', q['n']), ('o', q['o']), ('a', al)): atlas[k][Y:Y + H, X:X + W] = np.pad(v, ((PAD, PAD), (PAD, PAD), (0, 0)), mode=edge)
    J[name] = [round(v, 6) for v in ((X + PAD) / S, (Y + PAD) / S, w / S, h / S)] + list(q['m'])   # u0 · v0(위에서) · 폭 · 높이 · m · m
os.makedirs(HERE + '/src/guard', exist_ok=True); json.dump(J, open(HERE + '/src/guard/trim.json', 'w', encoding='utf8', newline='\n'), indent=0); T = ROOT + '/assets/tex/guard_trim_'
im = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('uint8')); C = im(np.concatenate([atlas['c'], atlas['a']], -1)); C.save(T + 'map.webp', quality=86, alpha_quality=80, method=6, exact=True)
im(atlas['n']).save(T + 'normal.webp', quality=82, method=6); im(atlas['o']).resize((S // 2, S // 2), Image.BOX).save(T + 'orm.webp', quality=82, method=6)
for k in ('map', 'normal', 'orm'): print(k, os.path.getsize(T + k + '.webp') // 1024, 'KB')
print('빈자리', round(100 - 100 * sum((q['a'].shape[0] + 32) * (q['a'].shape[1] + 32) for q in PATCH.values()) / S / S, 1), '%')
if len(sys.argv) > 1: C.convert('RGB').save(sys.argv[1], quality=90)
