# 경비실 구상 그림(Flow, 1344×756) → 정면 사진 재질: 물건만 잘라 내고 문패 자국 · 큰 얼룩을 정리한다 → tools/tex/src/guard/*.webp (guard_kit2.py 가 읽는다)
#   python -X utf8 tools/tex/guard_src.py <구상 그림 폴더> [모아 보기 그림 이름]
import sys, os, json
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ND
HERE = os.path.dirname(os.path.abspath(__file__)); IN = sys.argv[1] + '/'; OUT = HERE + '/src/guard/'; os.makedirs(OUT, exist_ok=True); SHOW = []
rd = lambda n: np.asarray(Image.open(IN + n + '.webp').convert('RGB'), np.float32) / 255
def save(n, a, k=1.5, q=88):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('uint8')); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.6, 45, 2)); im.save(OUT + n + '.webp', quality=q, method=6); SHOW.append(im); print(n, im.size, os.path.getsize(OUT + n + '.webp') // 1024, 'KB')
def soft(h, w, m): y, x = np.mgrid[0:h, 0:w]; return np.clip(np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y)) / m, 0, 1)[..., None]
def join(a, y0, y1, m=26):   # y0..y1 줄을 덜어 내고 이어 붙인다
    d = a[y0:y0 + m].mean((0, 1)) - a[y1:y1 + m].mean((0, 1)); low = a[y1:].copy(); low += d * np.linspace(1, 0, len(low))[:, None, None] * .8; k = np.linspace(0, 1, m)[:, None, None]; return np.concatenate([a[:y0], a[y0:y0 + m] * (1 - k) + low[:m] * k, low[m:]])
# 바깥문 문짝 (손잡이는 실제 모형이 덮는다)
d = rd('gd_f_door')[35:739, 510:834]; save('door', d, 1.6)
# 열쇠함: 고리 여섯 줄 가운데 네 줄만 · 첫 줄 왼쪽 세 고리는 비운다 (게임이 진짜 열쇠를 건다)
k = rd('gd_f_kcab'); a = k[102:174, 394:508]; b = np.repeat(ND.gaussian_filter1d(a[:, :10].mean(1), 3, axis=0)[:, None], a.shape[1], 1) + ND.gaussian_filter(np.random.default_rng(3).normal(0, .05, a.shape[:2]), 1.1)[..., None]; e = soft(*a.shape[:2], 5); k[102:174, 394:508] = a * (1 - e) + b * e
c = k[36:722, 372:972]; c = join(c, 462, 672, 8); save('kcab', c, 1.5)
for n, a, b in (('kcdl', 12, 336), ('kcdr', 1010, 1342)): f = join(k[12:756, a:b].copy(), 484, 706, 10); save(n, f, 1.5)
# 우편함 셋: 아래 빈 판을 줄인다
m = join(rd('gd_f_mail'), 432, 676, 30); save('mail', m, 1.15)
# 관제 콘솔 윗판
save('cpnl', rd('gd_f_console'), 1.0)
# 이불 천: 벽지와 같은 꽃 · 더 희게
T = json.load(open(OUT + 'trim.json', encoding='utf8')); u, v, w, h = [round(q * 2048) for q in T['PAPER'][:4]]; p = np.asarray(Image.open(HERE + '/../../assets/tex/guard_trim_map.webp').convert('RGB'), np.float32)[v:v + h, u:u + w] / 255; g = p.mean(-1, keepdims=True); p = np.clip((p - p.mean((0, 1))) * np.array([1.25, 1.1, 1.0]) + np.array([.80, .755, .68]), 0, 1); save('floral', p, .8)
if len(sys.argv) > 2:
    W = sum(int(i.width * 420 / i.height) + 8 for i in SHOW); s = Image.new('RGB', (W, 420), (200, 0, 200)); x = 0
    for i in SHOW: j = i.resize((int(i.width * 420 / i.height), 420), Image.LANCZOS); s.paste(j, (x, 0)); x += j.width + 8
    s.save(sys.argv[2], quality=92)
