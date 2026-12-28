#!/usr/bin/env python3
"""구역별 환경맵(HDRI)을 만든다 — Poly Haven CC0 1K .hdr → assets/env/<구역>.webp (512x512, 위 = 색 · 아래 = 배율 M).
사용: python -I tools/build_env.py <원본 폴더> [--sheet 미리보기.jpg] [--out assets/env]
  원본 폴더에 없으면 내려받는다(이미 있으면 그대로). numpy + Pillow 만 쓴다.
  부호: 값 = 32 · (rgb · M)² — 제곱근이라 어두운 곳 계단이 덜 보인다. 알파에 넣으면 브라우저가 미리 곱해 값이 깨진다 → 그림 아래쪽에 따로 쌓는다.
  해독은 envZones.js decodeRGBM. 모든 맵은 입체각 평균 휘도 1 로 맞춘다(밝기는 게임의 ENV_GAIN 이 정한다).
"""
import argparse, math, os, re, sys, urllib.request
import numpy as np
from PIL import Image, ImageDraw
W, H, RANGE = 512, 256, 32.
MOON_POS = (-40, 90, -120)   # game.js 와 같은 자리: 달이 뜬 쪽에서 가장 밝다
#        구역     원본                        채도  달 맞춤
MAPS = {'moon': ('narrow_moonlit_road', .6, True), 'dusk': ('suburban_football_field', .8, False), 'dark': ('debris_basement_corridor', .6, False),
        'class': ('small_empty_room_2', .6, False), 'gym': ('squash_court', .6, False), 'hall': ('school_hall', .6, False)}
# 실제 상호 · 낙서 글자가 있던 자리 (원본 1K 화소 x1 · y1 · x2 · y2): 512 로 줄면 어차피 못 읽지만 가로 중앙값으로 지워 둔다
WIPE = {'school_hall': [(756, 246, 800, 258), (818, 246, 862, 258)], 'suburban_football_field': [(178, 249, 292, 260)]}
URL = 'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/%s_1k.hdr'
LUM = np.array([.2126, .7152, .0722], np.float32)

def fetch(slug, d):
    p = os.path.join(d, slug + '_1k.hdr')
    if not os.path.exists(p):
        with urllib.request.urlopen(urllib.request.Request(URL % slug, headers={'User-Agent': 'Mozilla/5.0 (compatible; asset-fetch/1.0)'}), timeout=60) as r: b = r.read(8_000_001)
        check(b, slug)
        with open(p, 'xb') as f: f.write(b)
    return p

def check(b, name):
    if not 200_000 < len(b) < 8_000_000: raise SystemExit(f'{name}: 크기가 이상하다 ({len(b)})')
    if not re.match(rb'#\?(RADIANCE|RGBE)\n', b): raise SystemExit(f'{name}: Radiance HDR 이 아니다 {b[:16]!r}')

def read_hdr(p):
    b = open(p, 'rb').read(); check(b, os.path.basename(p))
    end = b.index(b'\n\n'); head = b[:end].decode('latin1')
    if '32-bit_rle_rgbe' not in head: raise SystemExit('모르는 형식: ' + head)
    m = re.match(rb'-Y (\d+) \+X (\d+)\n', b[end + 2:end + 60]); h, w = int(m[1]), int(m[2]); i = end + 2 + m.end()
    if not (0 < h <= 1024 and w == h * 2): raise SystemExit(f'크기 {w}x{h}')
    a = np.empty((h, w, 4), np.uint8); f = np.frombuffer(b, np.uint8)
    for y in range(h):
        if b[i] != 2 or b[i + 1] != 2 or (b[i + 2] << 8 | b[i + 3]) != w: raise SystemExit(f'줄 {y} 압축 형식')
        i += 4
        for c in range(4):
            x = 0
            while x < w:
                n = b[i]; i += 1
                if n > 128: n -= 128; a[y, x:x + n, c] = b[i]; i += 1
                else: a[y, x:x + n, c] = f[i:i + n]; i += n
                if n == 0: raise SystemExit('깨진 줄')
                x += n
            if x != w: raise SystemExit('줄 길이')
    e = a[..., 3:4].astype(np.int32)
    return np.where(e > 0, a[..., :3].astype(np.float32) * np.exp2((e - 136).astype(np.float32)), 0).astype(np.float32)

def solid(h):   # 줄마다 입체각 무게 (합 1)
    t = (np.arange(h) + .5) / h * math.pi; s = np.sin(t).astype(np.float32); return s / s.sum()
def mean(img): return float(((img @ LUM).mean(1) * solid(img.shape[0])).sum())

def build(slug, sat, moon, d):
    a = read_hdr(fetch(slug, d)); raw = mean(a)
    for x1, y1, x2, y2 in WIPE.get(slug, []): a[y1:y2, x1:x2] = np.median(a[y1:y2, x1:x2], 1, keepdims=True)
    # 달 · 등은 실제 조명이 이미 비춘다 → 두 번 더하지 않게 평균의 20배에서 자른다. 자르면 평균이 내려가므로 되풀이
    for _ in range(12):
        cap = 20 * mean(a); L = a @ LUM; k = np.where(L > cap, cap / np.maximum(L, 1e-9), 1)[..., None]; a *= k
        if k.min() > .999: break
    g = (a @ LUM)[..., None]; a = g + (a - g) * sat
    if moon:   # 가장 밝은 열을 달 방위로 가로 이동 (three: u = atan(z, x) / 2π + .5)
        L = a @ LUM; col = int(np.convolve(np.pad(L[:a.shape[0] // 2].max(0), 4, 'wrap'), np.ones(9), 'valid').argmax())
        a = np.roll(a, int(round((math.atan2(MOON_POS[2], MOON_POS[0]) / (2 * math.pi) + .5) * a.shape[1])) - col, 1)
        # 높이도 맞춘다: 원본 달은 67°, 게임 달은 35° — 지평선과 천정은 두고 하늘만 세로로 옮긴다 (줄 사이는 이어 섞는다)
        h = a.shape[0]; top = np.convolve(np.pad((a @ LUM)[:h // 2].max(1), 4, 'edge'), np.ones(9), 'valid'); src = 90 - (int(top.argmax()) + .5) / h * 180; dst = math.degrees(math.atan2(MOON_POS[1], math.hypot(MOON_POS[0], MOON_POS[2])))
        el = 90 - (np.arange(h // 2) + .5) / h * 180; y = np.clip((90 - np.interp(el, [0, dst, 90], [0, src, 90])) / 180 * h - .5, 0, h - 1); i = np.floor(y).astype(int); t = (y - i)[:, None, None].astype(np.float32)
        a[:h // 2] = a[i] * (1 - t) + a[np.minimum(i + 1, h - 1)] * t
    f = a.shape[1] // W; a = a.reshape(H, f, W, f, 3).mean((1, 3)); a /= mean(a)
    return np.clip(a, 0, RANGE), raw

def encode(a):
    s = np.sqrt(a / RANGE); m = np.ceil(np.maximum(s.max(2, keepdims=True), 1 / 255) * 255) / 255
    return np.concatenate([np.round(s / m * 255), np.repeat(m * 255, 3, 2)]).clip(0, 255).astype(np.uint8)
def decode(u): v = u.astype(np.float32) / 255; return RANGE * (v[:H] * v[H:, :, :1]) ** 2

def tone(a, k=.55): return (np.clip(1 - np.exp(-a * k), 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('src'); ap.add_argument('--sheet'); ap.add_argument('--out', default=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'env')); o = ap.parse_args()
    os.makedirs(o.src, exist_ok=True); os.makedirs(o.out, exist_ok=True); tot = 0; sheet = Image.new('RGB', (1040, 6 * 280), (12, 12, 14)); dr = ImageDraw.Draw(sheet)
    for n, (zone, (slug, sat, moon)) in enumerate(MAPS.items()):
        a, raw = build(slug, sat, moon, o.src); p = os.path.join(o.out, zone + '.webp'); Image.fromarray(encode(a)).save(p, 'WEBP', quality=90, method=6)
        r = decode(np.asarray(Image.open(p).convert('RGB'))); size = os.path.getsize(p); tot += size
        w = solid(H)[:, None]; err = float((np.abs(r - a).mean(2) * w).sum() / (a.mean(2) * w).sum())
        print(f'{zone:6}{slug:28}원본 평균 {raw:8.4f}  평균 {mean(r):.3f}  최대 {r.max():5.1f}  오차 {err * 100:.1f}%  {size / 1024:.0f}KB')
        for i, im in enumerate((a, r)): sheet.paste(Image.fromarray(tone(im)), (4 + i * 520, 20 + n * 280))
        dr.text((6, 5 + n * 280), f'{zone} - {slug}   (left: source, right: decoded webp)', fill=(230, 230, 230))
    print(f'합계 {tot / 1024:.0f}KB')
    if o.sheet: sheet.save(o.sheet, quality=90)
