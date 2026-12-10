# 수영장 리모델 텍스처 (절차 생성 · 반복 타일 · OFL 글꼴) → assets/models/pool/
#   타일: pool_deck / pool_basin / pool_wain (+ _n 법선 · _r 거칠기) · pool_grime (정점색 소품 때)
#   아틀라스: pool_decal (RGBA 반투명 데칼 · 망입 유리) · pool_sign (OFL 표지판 · 시계 · 전광판) · pool_cut (알파 테스트: 배수 그레이팅 · 창 그물)
#   물: pool_caustic (코스틱 16프레임 4×4 · 반복 타일 · 순환) · pool_water_n (물결 법선 · 반복)
#   사용: python tools/pool/mk_pool_tex.py
import os, sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(HERE, '..', 'store'))
from layout import DECAL, DECAL_W, SIGN, SIGN_W, CUT, CUT_W
from ofl import MF
OUT = os.path.join(HERE, '..', '..', 'assets', 'models', 'pool') + os.sep
os.makedirs(OUT, exist_ok=True)

def save(a, name, q=88):
    a = np.clip(np.asarray(a, np.float32) * 255 + .5, 0, 255).astype(np.uint8)
    Image.fromarray(a).save(OUT + name, 'WEBP', quality=q, method=6)

def fnoise(n, beta, seed, m=None):
    """반복(토러스) 노이즈: 백색 잡음 → 1/f^beta → 0..1"""
    m = m or n; r = np.random.default_rng(seed); w = r.standard_normal((m, n))
    fy = np.fft.fftfreq(m)[:, None]; fx = np.fft.fftfreq(n)[None, :]; f = np.sqrt(fx * fx + fy * fy); f[0, 0] = 1
    a = np.real(np.fft.ifft2(np.fft.fft2(w) / f ** beta)); a -= a.min(); return (a / a.max()).astype(np.float32)

def normal_from(h, k):
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5
    nx, ny, nz = -gx * k, gy * k, np.ones_like(h); L = np.sqrt(nx * nx + ny * ny + nz * nz)
    return np.stack([nx / L * .5 + .5, ny / L * .5 + .5, nz / L * .5 + .5], -1)

def tiles(N, ntx, nty, grout_px, bevel_px, seed):
    """타일 격자: (타일 번호 맵, 줄눈 마스크 0..1, 높이) — N 픽셀에 가로 ntx · 세로 nty 장"""
    y, x = np.mgrid[0:N, 0:N].astype(np.float32)
    tx, ty = x * ntx / N, y * nty / N; ix, iy = np.floor(tx).astype(int), np.floor(ty).astype(int)
    px = (tx - ix) * N / ntx; py = (ty - iy) * N / nty; sx, sy = N / ntx, N / nty
    d = np.minimum(np.minimum(px, sx - px), np.minimum(py, sy - py))   # 타일 가장자리까지 거리 (px)
    grout = np.clip(1 - (d - grout_px * .5) / 1.2, 0, 1)
    h = np.clip((d - grout_px * .5) / bevel_px, 0, 1); h = np.sin(h * np.pi / 2)
    tid = (ix % ntx) * 131 + (iy % nty) * 71 + seed
    return tid, grout, h

def per_tile(tid, seed, n=3):
    r = np.random.default_rng(seed); lut = r.random((tid.max() + 1, n)).astype(np.float32); return lut[tid]

PARTS = set(filter(None, os.environ.get('PARTS', '').split(',')))
def want(k): return not PARTS or k in PARTS
N = 1024
# ── 1) 데크 바닥: 20cm 미끄럼방지 자기질 타일 (1m = 1024px · 5×5) ──
if want('deck'):
    tid, gr, h = tiles(N, 5, 5, 4, 7, 3); pt = per_tile(tid, 5)
    speck = fnoise(N, .2, 7); low = fnoise(N, 1.6, 8); mid = fnoise(N, 1.1, 9)
    base = np.array([.80, .80, .765], np.float32)
    col = base[None, None, :] * (.94 + .07 * pt[..., :1]) * (1 - .08 * (speck > .62)[..., None]) * (1 - .1 * np.clip((low - .5) * 2.5, 0, 1))[..., None]
    grc = np.array([.40, .39, .35], np.float32) * (1 - .35 * mid)[..., None]
    col = col * (1 - gr[..., None]) + grc * gr[..., None]
    save(col, 'pool_deck.webp')
    save(normal_from(h * 3.2 + speck * .5 - gr * 1.0, 1.6), 'pool_deck_n.webp', 90)
    r = .42 + .2 * speck + .18 * low; r = r * (1 - gr) + .92 * gr; save(np.stack([r, r, r], -1), 'pool_deck_r.webp')

# ── 2) 수조: 5cm 하늘색 모자이크 (1m = 1024px · 20×20) · 줄눈에 이끼 ──
if want('basin'):
    tid, gr, h = tiles(N, 20, 20, 3, 4, 11); pt = per_tile(tid, 13)
    low = fnoise(N, 1.7, 14); alg = fnoise(N, 1.3, 15)
    pal = np.array([[.40, .69, .80], [.46, .74, .83], [.33, .62, .76], [.52, .78, .85], [.30, .55, .70]], np.float32)
    pick = (pt[..., 0] * 5).astype(int).clip(0, 4); col = pal[pick] * (.93 + .1 * pt[..., 1:2])
    col *= (1 - .12 * np.clip((low - .45) * 2, 0, 1))[..., None]
    grc = np.array([.70, .76, .74], np.float32) * (1 - gr[..., None] * 0) ; ga = np.array([.30, .40, .30], np.float32)
    am = np.clip((alg - .45) * 2.2, 0, 1)[..., None]; grc = grc * (1 - am) + ga * am
    col = col * (1 - gr[..., None]) + grc * gr[..., None]
    save(col, 'pool_basin.webp')
    save(normal_from(h * 2.4 - gr * .8, 1.4), 'pool_basin_n.webp', 90)
    r = .1 + .08 * low; r = r * (1 - gr) + .75 * gr; save(np.stack([r, r, r], -1), 'pool_basin_r.webp')

# ── 3) 벽 징두리 타일: 15cm 흰 유약 타일 1.5m 높이 (가로 1.5m 반복 · 세로는 반복 없음: 맨 위 남색 띠 · 맨 아래 걸레받이 줄 · 물 튄 때) ──
if want('wain'):
    tid, gr, h = tiles(N, 10, 10, 3, 5, 21); pt = per_tile(tid, 23)
    y = np.mgrid[0:N, 0:N][0].astype(np.float32) / N   # 0 = 위
    row = (y * 10).astype(int)
    col = np.array([.86, .86, .83], np.float32)[None, None, :] * (.95 + .06 * pt[..., :1])
    col = np.where((row == 0)[..., None], np.array([.10, .22, .42], np.float32) * (.9 + .15 * pt[..., :1]), col)
    col = np.where((row == 9)[..., None], np.array([.55, .60, .62], np.float32) * (.92 + .1 * pt[..., :1]), col)
    low = fnoise(N, 1.5, 24); st = fnoise(N, .9, 25, )
    streak = np.clip((fnoise(N, 1.2, 26)[:, :] - .5) * 2, 0, 1)
    # 세로 줄 얼룩 (위에서 흘러내림): 열마다 값 · 아래로 갈수록 진하게
    colv = np.repeat(fnoise(N, 1.0, 27)[:1, :], N, 0); drip = np.clip((colv - .6) * 3, 0, 1) * (y ** 1.5)
    splash = np.clip((y - .7) / .3, 0, 1) ** 2 * (.6 + .4 * low)
    dirt = np.clip(.28 * splash + .18 * drip + .06 * np.clip((low - .5) * 3, 0, 1), 0, .6)[..., None]
    col = col * (1 - dirt) + np.array([.42, .40, .32], np.float32) * dirt
    grc = np.array([.62, .62, .58], np.float32) * (1 - .3 * y[..., None]); col = col * (1 - gr[..., None]) + grc * gr[..., None]
    save(col, 'pool_wain.webp')
    save(normal_from(h * 2.6 - gr * .9, 1.3), 'pool_wain_n.webp', 90)
    r = .14 + .25 * dirt[..., 0]; r = r * (1 - gr) + .8 * gr; save(np.stack([r, r, r], -1), 'pool_wain_r.webp')

# ── 4) 정점색 소품 때 (512 · 1m 반복 · 평균 ≈ .93) ──
if want('grime'):
    M = 512; n1, n2 = fnoise(M, 1.5, 31), fnoise(M, .6, 32)
    g = .96 - .13 * np.clip((n1 - .55) * 3, 0, 1) - .04 * n2
    save(np.stack([g, g * .99, g * .96], -1), 'pool_grime.webp', 85)
    save(normal_from(n2 * 1.5 + n1 * 2, 1.0), 'pool_grime_n.webp', 85)

# ── 5) 데칼 아틀라스 (RGBA) ──
if want('decal'):
    W = DECAL_W; D = np.zeros((W, W, 4), np.float32)
    def put(rect, rgb, a):
        x, y, w, h = rect; D[y:y + h, x:x + w, :3] = rgb; D[y:y + h, x:x + w, 3] = np.clip(a, 0, 1)
    def nz(w, h, beta, seed):
        s = max(w, h); a = fnoise(s, beta, seed); return a[:h, :w]
    NAVY = np.array([.05, .10, .24], np.float32)
    x, y, w, h = DECAL['lane']; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    edge = np.clip(np.minimum(xx, w - 1 - xx) / 5, 0, 1); n = nz(w, h, 1.2, 41)
    put(DECAL['lane'], NAVY[None, None] * (.85 + .3 * n[..., None]), .95 * edge)
    x, y, w, h = DECAL['tbar']; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    put(DECAL['tbar'], NAVY[None, None] * (.9 + .2 * nz(w, h, 1.2, 42)[..., None]), .95 * np.clip(np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy)) / 4, 0, 1))
    x, y, w, h = DECAL['target']; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    cross = ((np.abs(xx - w / 2) < w / 6) | (np.abs(yy - h / 2) < h / 6)).astype(np.float32)
    put(DECAL['target'], NAVY[None, None], .95 * np.asarray(Image.fromarray((cross * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5)), np.float32) / 255)
    x, y, w, h = DECAL['scum']; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); n = nz(w, h, 1.3, 43)
    prof = np.exp(-((yy - h * .3) / 5) ** 2) * .8 + np.clip(1 - (yy - h * .3) / (h * .65), 0, 1) * (yy > h * .3) * .45
    put(DECAL['scum'], np.array([.24, .25, .18], np.float32) * (.8 + .4 * n[..., None]), prof * (.6 + .5 * n))
    for k in range(4):
        x, y, w, h = DECAL['drip%d' % k]; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        r = np.random.default_rng(50 + k); a = np.zeros((h, w), np.float32)
        for _ in range(9):
            cx = r.uniform(10, w - 10); ln = r.uniform(.3, 1.) * h; wd = r.uniform(2, 9)
            a += np.exp(-((xx - cx - np.sin(yy * .013 + k) * 3) / wd) ** 2) * np.clip(1 - yy / ln, 0, 1) ** .7 * r.uniform(.25, .7)
        a += np.clip(1 - yy / (h * .12), 0, 1) * .35 * nz(w, h, 1.0, 60 + k)
        put(DECAL['drip%d' % k], np.array([.20, .17, .12], np.float32), np.clip(a, 0, .85) * np.clip(np.minimum(xx, w - 1 - xx) / 8, 0, 1))
    for k in range(4):
        x, y, w, h = DECAL['wet%d' % k]; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        rr = np.hypot((xx - w / 2) / (w / 2), (yy - h / 2) / (h / 2)); n = nz(w, h, 1.4, 70 + k)
        a = np.clip((1 - rr * (1.0 + .7 * (n - .5) * 2)) * 2.5, 0, 1) * .55 * np.clip((1 - rr) * 4, 0, 1)
        put(DECAL['wet%d' % k], np.array([.07, .08, .08], np.float32), a)
    x, y, w, h = DECAL['glass']; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); n = nz(w, h, 1.2, 80)
    wire = ((np.abs(((xx + yy * 0) % 32) - 16) < .8) | (np.abs((yy % 32) - 16) < .8)).astype(np.float32)   # 망입유리 철망 (정사각)
    gcol = np.array([.08, .10, .14], np.float32)[None, None] * (1 + .5 * n[..., None]) + wire[..., None] * .12 + np.clip((yy / h - .75) * 4, 0, 1)[..., None] * np.array([.12, .11, .08]) * n[..., None]
    put(DECAL['glass'], gcol, .82 + .1 * wire + .08 * n)
    x, y, w, h = DECAL['rust']; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); n = nz(w, h, 1.0, 81)
    a = np.exp(-((xx - w / 2 - (n - .5) * 40) / (w * .18)) ** 2) * np.clip(1 - yy / h, 0, 1) ** 1.3 * .75
    put(DECAL['rust'], np.array([.42, .20, .07], np.float32) * (.8 + .4 * n[..., None]), a)
    # 데크 가장자리 표시: 흰 바탕 없이 남색 글자 (타일 위에 칠한 글자) · 다이빙 금지 그림
    def mark(rect, txt, red=False, pict=False):
        x, y, w, h = rect; im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); g = ImageDraw.Draw(im)
        if pict:
            cx, cy, R = w / 2, h * .38, h * .3
            g.ellipse([cx - R, cy - R, cx + R, cy + R], outline=(190, 25, 25, 255), width=14)
            g.line([cx - 52, cy - 40, cx + 22, cy + 16], fill=(20, 30, 60, 255), width=13)   # 다이버: 발(왼쪽 위) → 머리 · 팔(오른쪽 아래, 물로)
            g.line([cx + 10, cy + 8, cx + 52, cy + 44], fill=(20, 30, 60, 255), width=8); g.ellipse([cx + 18, cy + 2, cx + 42, cy + 26], fill=(20, 30, 60, 255))
            g.line([cx - 60, cy + 62, cx + 60, cy + 62], fill=(40, 90, 170, 255), width=7)
            g.line([cx - R * .7, cy - R * .7, cx + R * .7, cy + R * .7], fill=(190, 25, 25, 255), width=14)
            f = MF('Noto Sans KR', 900, 54); g.text((w / 2, h * .86), txt, fill=(190, 25, 25, 255), font=f, anchor='mm')
        elif txt:
            f = MF('Noto Sans KR', 900, 112); g.text((w / 2, h * .42), txt, fill=(150, 20, 20, 255) if red else (18, 34, 80, 255), font=f, anchor='mm')
            f2 = MF('Noto Sans KR', 700, 58); g.text((w / 2, h * .84), '수심', fill=(18, 34, 80, 255), font=f2, anchor='mm')
        a = np.asarray(im, np.float32) / 255; n = nz(w, h, 1.0, 90 + x % 97)
        a[..., 3] *= .78 + .22 * n   # 닳은 페인트
        D[y:y + h, x:x + w] = a
    mark(DECAL['mk12'], '1.2m'); mark(DECAL['mk14'], '1.4m'); mark(DECAL['mknd'], '다이빙 금지', pict=True)
    x, y, w, h = DECAL['crack']; im = Image.new('L', (w, h), 0); g = ImageDraw.Draw(im); r = np.random.default_rng(91)
    for _ in range(5):
        px, py = r.uniform(0, w), r.uniform(0, h); ang = r.uniform(0, 6.28)
        for s in range(40):
            ang += r.normal(0, .35); nx_, ny_ = px + math.cos(ang) * 9, py + math.sin(ang) * 9
            g.line([px, py, nx_, ny_], fill=int(200 - s * 3), width=max(1, int(3 - s / 15))); px, py = nx_, ny_
    a = np.asarray(im.filter(ImageFilter.GaussianBlur(.7)), np.float32) / 255
    put(DECAL['crack'], np.array([.08, .07, .06], np.float32), a * .9 + .12 * nz(w, h, 1.3, 92) * (a > -1))
    x, y, w, h = DECAL['puddle']; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    rr = np.hypot((xx - w / 2) / (w / 2), (yy - h / 2) / (h / 2)); n = nz(w, h, 1.4, 93); rr2 = rr * (1 + .5 * (n - .5))
    ring = np.exp(-((rr2 - .8) / .03) ** 2) * .7 + np.exp(-((rr2 - .6) / .02) ** 2) * .4 + np.clip(.8 - rr2, 0, 1) * .3
    put(DECAL['puddle'], np.array([.62, .62, .56], np.float32), np.clip(ring, 0, .8) * (rr2 < 1))
    x, y, w, h = DECAL['algae']; n = nz(w, h, 1.5, 94); n2 = nz(w, h, .7, 95); yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    fade = np.clip(np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy)) / 60, 0, 1)
    put(DECAL['algae'], np.array([.18, .26, .14], np.float32) * (.7 + .5 * n2[..., None]), np.clip((n - .48) * 3, 0, .7) * fade)
    D[..., :3] *= (D[..., 3:] > 0)   # 빈 칸 정리
    save(D, 'pool_decal.webp', 90)

# ── 6) 표지판 아틀라스 (불투명 · OFL 글꼴) ──
if want('sign'):
    S = Image.new('RGB', (SIGN_W, SIGN_W), (128, 128, 128)); g = ImageDraw.Draw(S)
    def R(k): x, y, w, h = SIGN[k]; return x, y, w, h
    def plate(k, bg, border=None, bw=10):
        x, y, w, h = R(k); g.rectangle([x, y, x + w - 1, y + h - 1], fill=bg)
        if border: g.rectangle([x + bw, y + bw, x + w - 1 - bw, y + h - 1 - bw], outline=border, width=bw)
        return x, y, w, h
    KO = lambda wt, s: MF('Noto Sans KR', wt, s)
    for k, num in (('depth12', '1.2m'), ('depth14', '1.4m')):
        x, y, w, h = plate(k, (236, 234, 226), (24, 52, 120), 12)
        g.text((x + w * .5, y + h * .3), '수 심', fill=(24, 52, 120), font=KO(900, 70), anchor='mm')
        g.text((x + w * .5, y + h * .68), num, fill=(24, 52, 120), font=KO(900, 140), anchor='mm')
    x, y, w, h = plate('nodive', (236, 234, 226), (170, 24, 24), 12)
    cx, cy, Rr = x + 160, y + h / 2, 110
    g.ellipse([cx - Rr, cy - Rr, cx + Rr, cy + Rr], outline=(190, 25, 25), width=20)
    g.line([cx - 70, cy - 55, cx + 25, cy + 18], fill=(20, 20, 20), width=20); g.line([cx + 10, cy + 8, cx + 66, cy + 52], fill=(20, 20, 20), width=11)
    g.ellipse([cx + 18, cy - 2, cx + 50, cy + 30], fill=(20, 20, 20)); g.line([cx - 80, cy + 76, cx + 80, cy + 76], fill=(40, 90, 170), width=10)
    g.line([cx - Rr * .7, cy - Rr * .7, cx + Rr * .7, cy + Rr * .7], fill=(190, 25, 25), width=20)
    g.text((x + 450, y + h * .4), '다이빙', fill=(170, 24, 24), font=KO(900, 96), anchor='mm'); g.text((x + 450, y + h * .74), '금 지', fill=(170, 24, 24), font=KO(900, 96), anchor='mm')
    x, y, w, h = plate('rules', (240, 236, 222), (30, 50, 100), 8)
    g.rectangle([x + 8, y + 8, x + w - 9, y + 110], fill=(30, 50, 100)); g.text((x + w / 2, y + 60), '수영장 안전수칙', fill=(245, 245, 240), font=KO(900, 64), anchor='mm')
    rules = ['입수 전 반드시 샤워를 합시다', '수영모를 꼭 착용합시다', '안전요원이 없을 때는', '   입수를 금지합니다', '식사 후 30분 동안은', '   수영을 삼갑시다', '다이빙 · 뛰어들기 금지', '수영장 안에서 뛰지 맙시다', '몸이 불편하면 즉시', '   안전요원에게 알립시다']
    num = 0
    for i, s in enumerate(rules):
        ty = y + 160 + i * 62
        if not s.startswith('   '): num += 1; g.text((x + 40, ty), '%d.' % num, fill=(30, 50, 100), font=KO(700, 40), anchor='lm')
        g.text((x + 90, ty), s.strip(), fill=(30, 30, 30), font=KO(500, 40), anchor='lm')
    g.text((x + w / 2, y + h - 50), '서린고등학교 체육부 · 2008. 3.', fill=(90, 90, 90), font=KO(500, 30), anchor='mm')
    x, y, w, h = plate('score', (14, 18, 16), (60, 74, 64), 6)
    CO = lambda s: MF('Nanum Gothic Coding', 700, s)
    for i, s in enumerate(['레인', '기록', '순위']): g.text((x + [110, 400, 660][i], y + 70), s, fill=(200, 216, 192), font=KO(700, 46), anchor='mm')
    for k in range(1, 5):
        ty = y + 70 + k * 120; g.text((x + 110, ty), str(k), fill=(232, 210, 120), font=CO(80), anchor='mm')
        g.text((x + 400, ty), '--:--.--' if k == 4 else '00:00.00', fill=(255, 64, 48) if k == 4 else (58, 74, 64), font=CO(64), anchor='mm')
        g.text((x + 660, ty), '-' if k == 4 else str(k), fill=(255, 64, 48) if k == 4 else (58, 74, 64), font=CO(64), anchor='mm')
    def face(k, bg, ticks, nums, hands):
        x, y, w, h = R(k); cx, cy, Rr = x + w / 2, y + h / 2, w / 2 - 6
        g.rectangle([x, y, x + w - 1, y + h - 1], fill=(30, 30, 30)); g.ellipse([cx - Rr, cy - Rr, cx + Rr, cy + Rr], fill=bg, outline=(40, 40, 40), width=max(4, int(w / 60)))
        for t in range(ticks):
            a = t / ticks * 2 * math.pi; big = t % (ticks // 12) == 0; r0 = Rr * (.8 if big else .88)
            g.line([cx + math.sin(a) * r0, cy - math.cos(a) * r0, cx + math.sin(a) * Rr * .95, cy - math.cos(a) * Rr * .95], fill=(20, 20, 20), width=max(2, int(w / (90 if big else 220))))
        for i, s in enumerate(nums):
            a = (i + 1) / len(nums) * 2 * math.pi; g.text((cx + math.sin(a) * Rr * .66, cy - math.cos(a) * Rr * .66), s, fill=(180, 20, 20) if s in ('60', '12') else (20, 20, 20), font=KO(700, int(w / 11)), anchor='mm')
        for a, L, wd, c in hands: g.line([cx, cy, cx + math.sin(a) * Rr * L, cy - math.cos(a) * Rr * L], fill=c, width=wd)
        g.ellipse([cx - 10, cy - 10, cx + 10, cy + 10], fill=(20, 20, 20))
    face('pace', (240, 238, 230), 60, [str(5 * i) for i in range(1, 13)], [(47 / 60 * 2 * math.pi, .9, 10, (190, 20, 20)), (12 / 60 * 2 * math.pi, .78, 8, (20, 20, 20))])
    face('clock', (236, 232, 220), 60, [str(i) for i in range(1, 13)], [((2 + 17 / 60) / 12 * 2 * math.pi, .5, 7, (20, 20, 20)), (17 / 60 * 2 * math.pi, .78, 5, (20, 20, 20))])
    for i in range(1, 5):
        x, y, w, h = plate('num%d' % i, (30, 70, 150)); g.text((x + w / 2, y + h / 2 + 4), str(i), fill=(245, 245, 245), font=KO(900, 100), anchor='mm')
    x, y, w, h = plate('deep', (232, 226, 210), (176, 24, 24), 8); g.text((x + w / 2, y + h / 2), '깊은 곳 위험   뛰지 마시오', fill=(176, 24, 24), font=KO(900, 64), anchor='mm')
    x, y, w, h = plate('slip', (230, 186, 30), (20, 20, 20), 10); g.text((x + w / 2, y + h / 2), '미끄럼 주의', fill=(20, 20, 20), font=KO(900, 96), anchor='mm')
    x, y, w, h = plate('banner', (238, 234, 224)); g.text((x + w / 2, y + h / 2), '안전한 수영  우리의 약속입니다', fill=(168, 32, 32), font=KO(900, 92), anchor='mm')
    x, y, w, h = R('lens'); g.rectangle([x, y, x + w - 1, y + h - 1], fill=(60, 80, 80))
    for rr_ in range(60, 0, -2): v = 1 - rr_ / 60; g.ellipse([x + 64 - rr_, y + 64 - rr_, x + 64 + rr_, y + 64 + rr_], fill=(int(80 + 175 * v), int(200 + 55 * v), int(200 + 55 * v)))
    x, y, w, h = R('ring')
    for i in range(8): g.rectangle([x + i * 16, y, x + i * 16 + 15, y + h - 1], fill=(214, 70, 30) if i % 2 == 0 else (236, 232, 222))
    x, y, w, h = R('kick')
    for i, c in enumerate([(40, 90, 190), (226, 180, 30), (200, 40, 40), (40, 140, 90)]): g.rounded_rectangle([x + i * 256 + 4, y + 4, x + i * 256 + 251, y + h - 5], 40, fill=c)
    x, y, w, h = plate('door', (150, 168, 176)); g.rectangle([x, y + h - 120, x + w - 1, y + h - 1], fill=(120, 124, 126))
    for k in range(3): g.rectangle([x + 40, y + 60 + k * 160, x + w - 40, y + 70 + k * 160], fill=(130, 148, 156))
    x, y, w, h = plate('paint', (226, 224, 216))
    A = np.asarray(S, np.float32) / 255
    for k in ('door', 'paint', 'kick', 'rules', 'score', 'depth12', 'depth14', 'nodive', 'deep', 'slip', 'banner'):   # 때 · 손자국 · 바랜 자국
        x, y, w, h = SIGN[k]; n = fnoise(max(w, h), 1.4, 100 + x + y)[:h, :w]; n2 = fnoise(max(w, h), .5, 200 + x)[:h, :w]
        A[y:y + h, x:x + w] *= (1 - .16 * np.clip((n - .5) * 2.5, 0, 1) - .05 * n2)[..., None]
    save(A, 'pool_sign.webp', 92)

# ── 7) 알파 테스트 아틀라스: 배수 그레이팅 (아이보리 PVC · 1m × 25cm) · 창 보호 그물 (나일론 · 마름모) ──
if want('cut'):
    C = np.zeros((CUT_W, CUT_W, 4), np.float32)
    x, y, w, h = CUT['grate']; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); n = fnoise(w, 1.2, 300)[:h, :w]
    slat = ((xx % 25.6) > 7).astype(np.float32); rail = ((np.abs(yy - h * .5) < 5) | (yy < 8) | (yy > h - 9)).astype(np.float32)
    a = np.maximum(slat, rail); colg = np.array([.78, .76, .66], np.float32)[None, None] * (.75 + .3 * n[..., None]) * (1 - .25 * ((xx % 25.6) < 10)[..., None])
    C[y:y + h, x:x + w, :3] = colg; C[y:y + h, x:x + w, 3] = a
    x, y, w, h = CUT['net']; im = Image.new('L', (w, h), 0); g2 = ImageDraw.Draw(im); r = np.random.default_rng(301); P = 34
    holes = [(r.uniform(100, w - 100), r.uniform(100, h - 100), r.uniform(40, 90)) for _ in range(3)]
    for s in (-1, 1):
        for k in range(-h // P - 2, w // P + h // P + 3):
            pts = []
            for t in range(0, h + 8, 8):
                xs = k * P + s * t * .9 + math.sin(t * .02 + k) * 2; pts.append((xs if s > 0 else xs + h * .9, t + math.sin(k + t * .01) * 3))
            for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
                if any(math.hypot(x0 - hx, y0 - hy) < hr for hx, hy, hr in holes): continue
                g2.line([x0, y0, x1, y1], fill=255, width=3)
    a = np.asarray(im, np.float32) / 255; C[y:y + h, x:x + w, :3] = np.array([.16, .22, .17]); C[y:y + h, x:x + w, 3] = a
    save(C, 'pool_cut.webp', 92)

# ── 8) 코스틱 16프레임 (빛 다발 굴절 누적 · 반복 타일 · 시간 순환) · 물결 법선 ──
if want('water'):
    F, NC = 16, 128; rng = np.random.default_rng(400)   # 프레임 128² (아틀라스 512²) — 수조 바닥 픽셀 비용 · 대역폭 절약
    waves = [(rng.integers(-5, 6), rng.integers(-5, 6), rng.uniform(.4, 1.) / (1 + k * .15), rng.integers(1, 3), rng.uniform(0, 6.28)) for k in range(14)]
    waves = [w_ for w_ in waves if (w_[0], w_[1]) != (0, 0)]
    SS = 768; gy, gx = np.mgrid[0:SS, 0:SS].astype(np.float32) / SS
    frames = []
    for f in range(F):
        t = f / F * 2 * math.pi; dx = np.zeros_like(gx); dy = np.zeros_like(gx)
        for kx, ky, amp, om, ph in waves:
            arg = 2 * math.pi * (kx * gx + ky * gy) + om * t + ph; c = np.cos(arg) * amp
            dx += c * kx; dy += c * ky
        s = .0042; px = (gx - dx * s) % 1; py = (gy - dy * s) % 1
        hst, _, _ = np.histogram2d(py.ravel(), px.ravel(), bins=NC, range=[[0, 1], [0, 1]])
        hst = hst.astype(np.float32); hst = (hst + np.roll(hst, 1, 0) + np.roll(hst, -1, 0) + np.roll(hst, 1, 1) + np.roll(hst, -1, 1)) / 5
        frames.append(hst)
    allv = np.stack(frames); allv = allv / np.percentile(allv, 99.7); allv = np.clip(allv - .25, 0, None) / .75; allv = np.clip(allv, 0, 1) ** 1.3
    atlas = np.zeros((NC * 4, NC * 4), np.float32)
    for f in range(F): atlas[(f // 4) * NC:(f // 4 + 1) * NC, (f % 4) * NC:(f % 4 + 1) * NC] = allv[f]
    save(np.stack([atlas] * 3, -1), 'pool_caustic.webp', 90)
    WN = 256; gy, gx = np.mgrid[0:WN, 0:WN].astype(np.float32) / WN; hgt = np.zeros_like(gx)
    for kx, ky, amp, om, ph in waves + [(rng.integers(-14, 15), rng.integers(-14, 15), .12, 1, rng.uniform(0, 6.28)) for _ in range(10)]:
        hgt += amp * np.sin(2 * math.pi * (kx * gx + ky * gy) + ph)
    hgt = hgt / np.abs(hgt).max() + fnoise(WN, 1.6, 401) * .15
    save(normal_from(hgt * 6, 1.0), 'pool_water_n.webp', 90)
print('ok')
