# 담장 밖 동네 아틀라스 한 장 (2048 x 4096): 위쪽 = 가로로 이어지는 외벽 · 지붕 · 길바닥 띠(트림), 아래쪽 = 창 · 가게 · 아파트 · 간판 칸
#   python tools/tex/town_tex.py <참고 그림 폴더 v574b/ref> [미리보기.jpg]  ->  assets/tex/town_atlas.webp + townAtlas.js (자리표)
#   원본: 이 게임을 위해 새로 만든 구상 그림(상표 · 읽히는 글씨 없음)에서 오려 펴고, 때 · 물자국 · 금 · 띠는 계산으로 그린다. 간판 글씨는 지어낸 가게 이름. 씨앗 고정
import sys, os, json
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
REF, ROOT = sys.argv[1], os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
W, H, PM = 2048, 4096, 64            # 띠는 1m = 64 화소 -> 가로 32m 마다 되풀이
R = np.random.default_rng(20081019)
_c = {}
class Ref:                             # 그림은 8비트로 들고 있다가 오려 낼 때만 실수로 (메모리 300MB 아래)
    def __init__(s, n): s.a = np.asarray(Image.open(f'{REF}/{n}.webp').convert('RGB'))
    def __getitem__(s, k): return s.a[k].astype(np.float32) / 255
def ref(n):
    if n not in _c:
        if len(_c) > 3: _c.pop(next(iter(_c)))
        _c[n] = Ref(n)
    return _c[n]
lin = lambda a: np.where(a <= .04045, a / 12.92, ((np.maximum(a, 0) + .055) / 1.055) ** 2.4)
srgb = lambda a: np.where(a <= .0031308, a * 12.92, 1.055 * np.maximum(a, 1e-9) ** (1 / 2.4) - .055)
def rs(a, w, h):
    w, h = int(round(w)), int(round(h)); return cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA if w * h < a.shape[0] * a.shape[1] else cv2.INTER_CUBIC)
def crop(n, x0, y0, x1, y1): return ref(n)[y0:y1, x0:x1]
def quad(n, p, w, h):                  # 비스듬한 네모(왼위 · 오른위 · 오른아래 · 왼아래)를 정면으로 편다
    k = 3; M = cv2.getPerspectiveTransform(np.float32(p), np.float32([[0, 0], [w * k, 0], [w * k, h * k], [0, h * k]])); return rs(cv2.warpPerspective(ref(n).a, M, (w * k, h * k), flags=cv2.INTER_LINEAR).astype(np.float32) / 255, w, h)
hexc = lambda s: np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
def tone(a, target, sat=1.):           # 평균색을 목표색으로 (밝기 무늬는 그대로)
    m = a.reshape(-1, 3).mean(0); b = a * (hexc(target) / m); g = b.mean(2, keepdims=True); return np.clip(g + (b - g) * sat, 0, 1)
def noise(w, h, sx, sy):               # 가로로 이어지는 부드러운 얼룩 (-1~1)
    n = R.standard_normal((h * 3, w)).astype(np.float32); fx = np.fft.rfftfreq(w)[None], np.fft.fftfreq(h * 3)[:, None]
    f = np.fft.rfft2(n) * np.exp(-2 * (np.pi ** 2) * ((fx[0] * sx) ** 2 + (fx[1] * sy) ** 2)); o = np.fft.irfft2(f, s=(h * 3, w))[h:h * 2]; return (o / (np.abs(o).max() + 1e-6)).astype(np.float32)
def drips(w, h, n, ln, wd=(2, 9), top=0):   # 위 턱에서 흘러내린 물자국 (0~1)
    m = np.zeros((h, w), np.float32); yy = np.arange(h)[:, None]
    for _ in range(n):
        x, q, L, a = R.integers(w), R.uniform(*wd), R.uniform(.25, 1) * ln, R.uniform(.25, 1); dx = np.abs((np.arange(w) - x + w / 2) % w - w / 2)[None]
        m = np.maximum(m, a * np.exp(-(dx / q) ** 2) * np.clip(1 - (yy - top) / L, 0, 1) ** .8 * (yy >= top))
    return np.clip(m * (1 + .5 * noise(w, h, 1.2, 6)), 0, 1)
mul = lambda a, m, c: a * (1 - m[..., None] * (1 - hexc(c)))   # 얼룩 m 을 색 c 로 곱한다
grain = lambda h, k: 1 + R.normal(0, k, (h, W, 1)).astype(np.float32)

u8 = lambda a: (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)
A = np.full((H, W, 3), 128, np.uint8); STR, CEL = {}, {}; Y = 0
def strip(name, a, m):                 # a: (h, 2048, 3) · m: 띠 높이(미터)
    global Y; h = a.shape[0]; A[Y:Y + h] = u8(a); STR[name] = [Y, h, m]; Y += h
def tiled(src, nx, ny, h=192): t = rs(src, round(W / nx), h / ny); return rs(np.tile(t, (int(np.ceil(ny)) + 1, nx, 1))[:h], W, h)
def weather(a, dirt=.5, base=.35, big=.08, n=110, ln=95):
    h = a.shape[0]; a = a * (1 + big * noise(W, h, 60, 40)[..., None] + .05 * noise(W, h, 9, 9)[..., None])
    a = mul(a, dirt * drips(W, h, n, ln), '#6a6458'); g = np.clip(np.linspace(-.55, 1, h), 0, 1)[:, None] ** 2 * (1 + .6 * noise(W, h, 20, 4)); return mul(a, np.clip(base * g, 0, 1).astype(np.float32), '#7a7468')
jitter = lambda a, n, k: a * np.repeat(1 + R.uniform(-k, k, (1, n, 1)), W // n + 1, 1)[:, :W].astype(np.float32)

# ---- 외벽 띠 (층 하나 3m = 192) ----
tg = ref('tex_tile_grid'); ty = [4, 1131]; t = tone(tg[ty[0]:ty[1], 8:2042], '#c6b39f', .9)
strip('tile', weather(jitter(tiled(t, 12, 2), 12, .03), .55), 3)
t = tone(ref('tex_tile')[:, 0:1000], '#c9c2b4', .8); strip('tile2', weather(jitter(tiled(t, 24, 1.75), 24, .03), .5), 3)
b = ref('tex_brick')[:]; strip('brick', weather(jitter(tiled(tone(b, '#7c4b3b', .95), 16, 2.5), 16, .05), .5), 3)
strip('brickv', weather(jitter(tiled(tone(b, '#93604a', .9), 16, 2.5), 16, .05), .45), 3)
def conc(col, k, sat=.8):              # 칠 콘크리트: 큰 금 없는 두 조각을 뒤집어 가며 잇고 이음을 섞는다
    s = [ref('tex_concrete')[150:1130, 60:600], ref('tex_concrete')[60:1040, 1320:2030]]; o = np.zeros((192, W + 64, 3), np.float32); x = 0; i = 0
    while x < W:
        p = s[i % 2]; p = p[:, ::-1] if i % 3 == 1 else p; w = [150, 196][i % 2]; q = rs(p, w + 24, 192); w2 = min(w + 24, o.shape[1] - x); a = np.ones(w2, np.float32); n = min(24, w2)
        if x: a[:n] = np.linspace(0, 1, n)
        o[:, x:x + w2] = o[:, x:x + w2] * (1 - a[None, :, None]) + q[:, :w2] * a[None, :, None]; x += w; i += 1
    o = o[:, :W]; f = np.linspace(0, 1, 40)[None, :, None].astype(np.float32); o[:, -40:] = o[:, -40:] * (1 - f) + o[:, :40][:, ::-1] * f; return weather(tone(o, col, sat), k, .4, .10, 150, 130)
strip('concw', conc('#b4b4b2', .7, .5), 3); strip('concc', conc('#cbbfa8', .75), 3)
t = tone(ref('tex_granite')[4:1148, 4:2044], '#aaa59e', .8); strip('granite', weather(jitter(tiled(t, 9, 1.5), 9, .03), .35), 3)
a = np.ones((192, W, 3), np.float32) * hexc('#d3cabc'); a *= grain(192, .015); a[186:190] *= .86; a[:, ::256] *= .9; strip('apt', weather(a, .5, .12, .05, 90, 150), 3)

# ---- 난간벽 · 띠 · 지붕 · 바닥 ----
p = rs(ref('tex_concrete')[0:560, 0:1290], 700, 80); p = np.concatenate([p, p[:, ::-1]], 1); p = rs(np.tile(p, (1, 2, 1))[:, :2800], W, 80); p[:, -30:] = p[:, -30:] * np.linspace(1, 0, 30)[None, :, None] + p[:, :30][:, ::-1] * np.linspace(0, 1, 30)[None, :, None]
p = tone(p, '#a9a294', .7); p = mul(p, .75 * drips(W, 80, 260, 60), '#4c4a42'); p[:8] = p[:8] * .5 + .5 * hexc('#5d5b52'); strip('parapet', p, 1.25)
a = np.ones((16, W, 3), np.float32) * hexc('#bdb6aa') * grain(16, .03); a = mul(a, .8 * drips(W, 16, 300, 15, (2, 14)), '#55524a'); strip('ledge', a, .25)
def blot(a, thr, sx, sy, c, k): h = a.shape[0]; n = noise(W, h, sx, sy) + .45 * noise(W, h, sx / 4, sy / 4) + .25 * noise(W, h, 2, 2); return mul(a, (k * np.clip((n - thr) * 1.6, 0, 1) ** 1.4).astype(np.float32), c)   # 가장자리가 번진 얼룩
a = np.ones((96, W, 3), np.float32) * hexc('#5b7760') * grain(96, .04); m = np.clip((noise(W, 96, 10, 8) + .5 * noise(W, 96, 3, 3) - .5) * 4, 0, 1)[..., None]; a = a * (1 - m) + m * hexc('#8c8b82') * grain(96, .05); a = blot(a, .15, 34, 20, '#6b6a60', .8); a[:, ::342] *= .8; strip('roofg', a, 1.5)
a = np.ones((96, W, 3), np.float32) * hexc('#8b877d') * grain(96, .05); a = blot(a, .05, 40, 22, '#74726a', .8); a = blot(a, .4, 9, 7, '#5b5a54', .7); a[:, ::256] *= .72; a[94:] *= .75; strip('roofc', a, 1.5)
def game(n, m, h, off=0):              # 게임에 이미 있는 바닥 텍스처를 띠로
    s = np.asarray(Image.open(f'{ROOT}/assets/tex/{n}_map.webp').convert('RGB')).astype(np.float32) / 255; px = int(m * PM); s = rs(s, px, px); s = np.tile(s, (1 + h // px, -(-W // px), 1)); return s[:h, :W]
def cracks(a, n, c='#2c2b2a', k=.55):
    m = np.zeros(a.shape[:2], np.float32); h = a.shape[0]
    for _ in range(n):
        x, y, t = float(R.integers(W)), float(R.integers(h)), R.uniform(0, 6.3)
        for _ in range(int(R.integers(40, 170))):
            t += R.normal(0, .35); x2, y2 = x + 2.2 * np.cos(t), y + 1.6 * np.sin(t)
            if not 0 <= y2 < h: break
            cv2.line(m, (int(x) % W, int(y)), (int(x) % W + int(round(x2 - x)), int(y2)), 1., 1); x, y = x2, y2
    return mul(a, k * m, c)
a = tone(game('asph', 8, 192), '#5a5855', .6);
for _ in range(16):                    # 땜질 자국 (도시가스 · 수도 공사 뒤 다시 깐 아스팔트)
    x, w, y, h = R.integers(W - 260), R.integers(60, 250), R.integers(0, 130), R.integers(26, 62); a[y:y + h, x:x + w] *= R.uniform(.84, .95); cv2.rectangle(a, (int(x), int(y)), (int(x + w), int(y + h)), (.23, .23, .22), 1)
a = blot(a, .3, 22, 9, '#3a3836', .75); a = blot(a, .45, 5, 4, '#2a2826', .8); a = cracks(a, 60); strip('asph', a, 3)
a = tone(game('paver', 4, 128), '#8b8076', .8); a = blot(a, .25, 24, 10, '#5a564e', .6); strip('pave', a, 2)
a = tone(rs(np.tile(ref('tex_concrete')[600:1130, 60:700], (1, 4, 1)), W, 96), '#7d786f', .5); a[:, -40:] = a[:, -40:] * np.linspace(1, 0, 40)[None, :, None] + a[:, :40][:, ::-1] * np.linspace(0, 1, 40)[None, :, None]; a = blot(a, .1, 30, 14, '#5f5b52', .7); a = cracks(a, 26, '#3a3833'); a[:, ::192] *= .7; strip('lot', a, 1.5)
yy, xx = np.mgrid[0:64, 0:W].astype(np.float32); c = (yy % 16) / 16; v = .5 + .5 * np.cos(xx / 16 * 2 * np.pi)   # 시멘트 기와: 골 25cm, 단 25cm
a = hexc('#7a4a3e') * (.55 + .5 * v * (1 - .3 * c) - .28 * (c > .86))[..., None] * grain(64, .05); a = blot(a, .1, 20, 12, '#6a675e', .7); strip('rooft', a, 1)
v = .5 + .5 * np.cos(xx / 8 * 2 * np.pi); a = hexc('#5f7d92') * (.62 + .45 * v)[..., None] * grain(64, .03); a = blot(a, .35, 12, 10, '#8a5a3a', .75); strip('roofm', a, 1)
a = np.ones((16, W, 3), np.float32) * hexc('#99948a') * grain(16, .05); a[:3] *= 1.12; a[:, ::64] *= .55; strip('curb', a, .25)
a = np.ones((16, W, 3), np.float32) * hexc('#c9c6ba') * grain(16, .05); a = blot(a, -.1, 6, 3, '#6d6b66', .85); strip('paint', a, .25)
KY = Y

# ---- 칸 꾸리기: 선반 쌓기 · 가장자리는 3 화소 늘려 붙인다(작은 밉에서 옆 칸 색이 새지 않게) ----
SH = [KY, 0, 0]; P = 3
def cell(name, a, w=None, h=None):
    if w: a = rs(a, w, h)
    h, w = a.shape[:2]; q = np.pad(np.clip(a, 0, 1), ((P, P), (P, P), (0, 0)), 'edge')
    if SH[1] + w + 2 * P > W: SH[0] += SH[2]; SH[1] = SH[2] = 0
    y, x = SH[0], SH[1]; assert y + h + 2 * P <= H, f'아틀라스가 넘침 {name} {y + h}'
    A[y:y + h + 2 * P, x:x + w + 2 * P] = u8(q); CEL[name] = [x + P, y + P, w, h]; SH[1] += w + 2 * P; SH[2] = max(SH[2], h + 2 * P)
def row(): SH[0] += SH[2]; SH[1] = SH[2] = 0

# ---- 아파트: 정면 사진 두 장(낮 · 밤)을 층 x 세대 부분으로 잘라 같은 자리표에 다시 앉힌다 -> 낮 칸 + 밤 칸 (자리 차이가 같다) ----
FL, PW = 13, [54, 84, 52, 84, 54, 10]; ah = 30
DAY = [[68, 150, 152, 318, 326, 404, 408, 575, 583, 665, 672, 718], [726, 810, 813, 980, 988, 1065, 1068, 1235, 1238, 1322, 1330, 1374], [1381, 1470, 1473, 1640, 1648, 1726, 1729, 1896, 1898, 1980, 1984, 2010]]
NGT = [[26, 132, 134, 283, 300, 392, 393, 543, 551, 656, 664, 706], [710, 815, 820, 968, 982, 1076, 1077, 1227, 1233, 1339, 1345, 1386], [1391, 1497, 1504, 1652, 1660, 1762, 1763, 1912, 1914, 2023, 2026, 2044]]
D, N = ref('apt_front_day'), ref('apt_front_night'); dayA, ngtA = np.zeros((FL * ah, 338 * 3, 3), np.float32), np.zeros((FL * ah, 338 * 3, 3), np.float32)
for m in range(3):
    for r in range(FL):
        x = m * 338
        for k, w in enumerate(PW):
            s = 1 if k == 2 else 0     # 계단실 창은 반 층 엇갈린다: 반 층 내려 잘라 창이 칸 한가운데 오게
            y = 158 + 62.6 * r + s * 34; q = D[int(y):int(y + 62.6), DAY[m][k * 2]:DAY[m][k * 2 + 1]]; dayA[r * ah:(r + 1) * ah, x:x + w] = rs(q, w, ah)
            y = 108 + 79.5 * r + s * 36; q = N[int(y):int(min(y + 79.5, 1150)), NGT[m][k * 2]:NGT[m][k * 2 + 1]]; ngtA[r * ah:(r + 1) * ah, x:x + w] = rs(q, w, ah); x += w
cell('aptD', np.clip(dayA * .97, 0, 1)); cell('aptN', ngtA); row()

# ---- 창: 낮 넓은 것 · 낮 좁은 것 · 밤 넓은 것 · 밤 좁은 것 (밤 칸은 스스로 빛나는 그림) ----
F1, F2, FN = 'shops_front_day', 'shops_front2_day', 'shops_front_night'
wide = [(F1, 166, 316, 362, 411), (F1, 399, 316, 586, 410), (F1, 166, 537, 361, 632), (F1, 399, 537, 586, 631), (F1, 1122, 315, 1302, 417), (F1, 1336, 315, 1511, 416), (F1, 1121, 539, 1302, 639), (F1, 1335, 539, 1511, 639), (F2, 652, 275, 806, 350), (F2, 836, 275, 991, 350), (F2, 836, 446, 991, 523), (F2, 652, 621, 806, 697)]
for i, q in enumerate(wide): cell(f'w{i}', crop(*q), 164, 84)
row()
for i, (x0, x1, r) in enumerate([(394, 542, 1), (135, 282, 2), (1078, 1226, 2), (135, 282, 4), (821, 967, 4), (394, 542, 5), (821, 967, 7), (1505, 1651, 6), (1764, 1911, 4), (1505, 1651, 9), (394, 542, 10), (1078, 1226, 11)]):   # 밤 거실 창: 난간이 비치는 아래 1/3 은 자른다
    y = 108 + 79.5 * r; cell(f'wn{i}', np.clip(crop('apt_front_night', x0 + 2, int(y + 6), x1 - 2, int(y + 46)) * 1.12, 0, 1), 164, 84)
row()
VF = 'villa_front_day'
nar = [(F1, 696, 317, 802, 416), (F1, 914, 317, 1021, 416), (F1, 695, 538, 802, 637), (F1, 914, 539, 1021, 638), (F2, 1534, 319, 1637, 391), (F2, 1677, 262, 1769, 341), (F2, 1829, 262, 1921, 341), (F2, 1127, 444, 1216, 521), (VF, 323, 319, 463, 416), (VF, 964, 319, 1107, 416)]
for i, q in enumerate(nar): cell(f'n{i}', crop(*q), 92, 84)
def litroom(w, h, base, glow, cur=None, tv=False):   # 불 켠 방: 위가 밝은 벽 + 커튼 주름 + 창틀
    y, x = np.mgrid[0:h, 0:w].astype(np.float32); a = np.ones((h, w, 1), np.float32) * hexc(base) * (.55 + .5 * np.exp(-((x - w * .5) / (w * .5)) ** 2 - ((y - h * .1) / (h * .7)) ** 2))[..., None]
    if cur: m = ((x < w * .3) | (x > w * .74)); a = np.where(m[..., None], hexc(cur) * (.62 + .2 * np.sin(x * .9) + .1 * np.sin(x * .37))[..., None] * (1 - .25 * y / h)[..., None], a)
    if tv: a *= (.35 + .75 * np.exp(-((x - w * .3) / 24) ** 2 - ((y - h * .7) / 26) ** 2))[..., None]
    a = a * hexc(glow); f = 4; a[:f] *= .22; a[-f:] *= .22; a[:, :f] *= .22; a[:, -f:] *= .22; a[:, w // 2 - 2:w // 2 + 3] *= .2; return a.astype(np.float32)
nn = [quad(FN, [[752, 224], [862, 240], [862, 348], [752, 328]], 92, 84), quad('villa_street_night', [[1394, 291], [1528, 288], [1530, 404], [1394, 403]], 92, 84), litroom(92, 84, '#fff0cc', '#ffdca0', '#e8b878'), litroom(92, 84, '#f2fbff', '#dcecff'), litroom(92, 84, '#ffe8b8', '#ffcf88', '#c88a50'), litroom(92, 84, '#bcd2ff', '#6f8fe0', None, True), litroom(92, 84, '#eafff0', '#cfe8c8', '#9ab88a'), litroom(92, 84, '#fff6e0', '#ffe6bc', '#d9d2c4'),
      np.clip(crop('villa_street_night', 1396, 560, 1530, 652) * 1.05, 0, 1)]
for i, q in enumerate(nn): cell(f'nn{i}', q, 92, 84)
row()
rib = crop(F2, 141, 227, 539, 309); cell('ribbon', rib, 340, 70)        # 사무실 가로띠 창 (6.2m)
cell('ribbonN', np.clip(rs(rib, 340, 70) * .55 + hexc('#dff2f0') * .5, 0, 1) * np.where((np.arange(340) // 85 % 2 == 0)[None, :, None], 1, .16).astype(np.float32))
q = quad(FN, [[947, 279], [1117, 314], [1117, 398], [947, 380]], 164, 70); cell('blindN', q)
q = quad(FN, [[1150, 525], [1286, 542], [1286, 620], [1150, 612]], 164, 70); cell('officeN', q)
cell('doorv', crop(VF, 1311, 346, 1384, 476), 46, 82); cell('gate', crop(F1, 1566, 822, 1626, 960), 56, 82); cell('steel', crop(VF, 944, 125, 1012, 184), 40, 70)
def ac():                              # 실외기 앞면 (상표 없이)
    a = np.ones((60, 86, 3), np.float32) * hexc('#c9c6bc'); a[:3] *= 1.1; a[-6:] *= .7; cv2.circle(a, (30, 30), 24, (.36, .36, .35), -1, cv2.LINE_AA)
    for r in range(5, 25, 4): cv2.circle(a, (30, 30), r, (.62, .61, .58), 1, cv2.LINE_AA)
    cv2.circle(a, (30, 30), 6, (.72, .71, .67), -1, cv2.LINE_AA); a[8:52, 61:63] *= .75; a[20:46, 68:80] *= .9; a = a * (1 - .3 * np.clip(np.linspace(-.5, 1, 60), 0, 1)[:, None, None]); return a
cell('ac', ac()); a = np.ones((82, 40, 3), np.float32) * hexc('#a9aca9'); a[:, ::5] *= .88; a[:, :4] *= .8; a[60:] *= .9; a[4:14, 8:30] *= .9; cell('trans', a)
row()

# ---- 1층 가게: 낮 칸(유리 너머 어두운 안) · 밤 칸(형광등 켠 안) ----
SW, SHH = 334, 132
def nightshop(a, tint, k=1.):          # 낮 사진의 안쪽을 켠 모습으로: 어두운 곳을 들어 올리고 위쪽에 형광등 빛
    a = lin(rs(a, SW, SHH)); y = np.linspace(0, 1, SHH)[:, None, None]; a = np.clip(a * 2.6 + .012, 0, None) ** .82 * hexc(tint) * (1.1 - .45 * y) * k; a += .22 * np.exp(-((y - .06) / .12) ** 2) * hexc(tint); return np.clip(srgb(np.clip(a, 0, 1)), 0, 1).astype(np.float32)
day = {'mungu': (F1, 172, 780, 598, 962), 'bunsik': (F1, 640, 800, 1070, 965), 'laundry': (F1, 1118, 770, 1524, 962), 'office': (F2, 148, 802, 540, 950), 'super': (F2, 642, 808, 990, 966), 'salon': (F2, 1086, 802, 1430, 950), 'stair': (F2, 1536, 802, 1938, 950)}
tin = {'mungu': '#fff2d8', 'bunsik': '#ffe2b4', 'laundry': '#eafaff', 'office': '#eefcf4', 'super': '#f6fbff', 'salon': '#ffe9e2', 'stair': '#ffdcae'}
for k, q in day.items(): cell('s_' + k, crop(*q), SW, SHH)
pc = quad(FN, [[684, 712], [910, 716], [910, 906], [684, 914]], SW, SHH); vd = quad(FN, [[947, 716], [1108, 720], [1108, 902], [947, 910]], SW, SHH); wa = quad('shops_tq_day', [[1441, 566], [1860, 514], [1866, 1018], [1446, 958]], SW, SHH)
for n, a in (('pc', pc), ('video', vd)): g = a.mean(2, keepdims=True); cell('s_' + n, np.clip(lin(a) * .34 + .02, 0, 1) ** .52 * hexc('#c8d2d0'))
cell('s_wash', wa)
for k, q in day.items(): cell('n_' + k, nightshop(crop(*q), tin[k]))
cell('n_pc', pc); cell('n_video', vd); cell('n_wash', nightshop(wa, '#f2fbff'))
sh = rs(ref('tex_shutter')[:], SW, SHH)
cell('shut0', tone(sh, '#8f918f', .7)); a = tone(sh, '#a9a598', .8)
for y, h, c in ((34, 7, '#c79a3a'), (80, 5, '#48659a'), (90, 8, '#a8443a')): a[y:y + h] = a[y:y + h].mean(2, keepdims=True) / .62 * hexc(c)
cell('shut1', a); a = tone(sh, '#7c8a90', .8); g = np.clip((noise(SW * 2, SHH, 16, 10)[:, :SW] + .4 * noise(SW * 2, SHH, 3, 3)[:, :SW] - .1) * 1.8, 0, 1); a = a * (1 - .4 * g[..., None] * (1 - hexc('#8a5230')));
for _ in range(9): x, y = R.integers(20, SW - 40), R.integers(50, 100); a[y:y + 13, x:x + 10] = hexc(['#e6e0cc', '#d9c768', '#c9d6da'][int(R.integers(3))]) * R.uniform(.75, 1)
cell('shut2', a); row()

# ---- 간판 (지어낸 이름) ----
FD = 'C:/Windows/Fonts/'
def font(f, px): return ImageFont.truetype(FD + f, px)
FS = ['H2HDRM.TTF', 'malgunbd.ttf', 'HMKMRHD.TTF', 'H2GTRE.TTF', 'H2PORM.TTF', 'HMFMMUEX.TTC']
def txt(im, s, cx, cy, px, col, f, mw, sp=0):
    d = ImageDraw.Draw(im); ft = font(f, px); x0, y0, x1, y1 = d.textbbox((0, 0), s, font=ft); t = Image.new('RGBA', (x1 - x0 + 8, y1 - y0 + 8)); ImageDraw.Draw(t).text((4 - x0, 4 - y0), s, font=ft, fill=col)
    if t.width > mw: t = t.resize((int(mw), t.height), 3)
    im.paste(t, (int(cx - t.width / 2), int(cy - t.height / 2)), t)
SG = [('꿈나라문구', '문구 · 완구 · 준비물', '#23549a', '#ffffff', '#e8e6dc', 0), ('서린분식', '떡볶이 · 김밥 · 라면', '#b93a30', '#fff3d2', '#efe4cc', 2), ('깨끗한 세탁소', '세탁 · 수선', '#24704a', '#ffffff', '#e3b93c', 1), ('한빛 부동산', '매매 · 전세 · 월세', '#1d6b40', '#ffffff', None, 0), ('서린 슈퍼', '생필품 · 청과', '#0f5490', '#ffffff', None, 3), ('미소 미용실', '커트 · 파마 · 염색', '#a82a34', '#ffffff', None, 4),
      ('호프 · 소주', '생맥주 · 안주 일체', '#35373a', '#f3c65a', None, 5), ('별빛 PC방', '24시 · 초고속', '#e9ecec', '#23357e', None, 3), ('비디오 · 만화', '도서 대여', '#c79a2e', '#3a1c10', None, 2), ('셀프 빨래방', '', '#dfe3e2', '#17678f', None, 1), ('열쇠 · 도장', '전자키 설치', '#d9d3c0', '#8f1f1c', None, 0), ('우리 식당', '백반 · 찌개', '#7d2f22', '#ffeecb', None, 4),
      ('동네 철물', '공구 · 전기 · 수도', '#39506a', '#f0efe6', None, 0), ('서린 떡집', '잔치 · 답례', '#e8dfc6', '#7a2a50', '#7a2a50', 2), ('바삭 통닭', '배달 환영', '#d9a52a', '#a01b14', None, 5), ('서린 약국', '', '#f0efe8', '#1c7a3c', '#1c7a3c', 3), ('한마음 전자', '수리 · 판매', '#50606a', '#ffffff', None, 1), ('노래연습장', '최신 기기', '#5b2272', '#ffe06a', None, 5)]
for i, (n, s, bg, fg, side, f) in enumerate(SG):
    w, h, K = 334, 60, 3; im = Image.new('RGB', (w * K, h * K), bg); d = ImageDraw.Draw(im)
    if side: d.rectangle([0, 0, 58 * K, h * K], fill=side); d.rectangle([(w - 58) * K, 0, w * K, h * K], fill=side)
    txt(im, n, w * K / 2, (24 if s else 30) * K, 34 * K, fg, FS[f], (w - 128 if side else w - 40) * K)
    if s: txt(im, s, w * K / 2, 50 * K, 11 * K, fg, 'malgunbd.ttf', (w - 130) * K)
    a = rs(np.asarray(im).astype(np.float32) / 255, w, h); y = np.linspace(0, 1, h)[:, None, None]; a = a * (1.06 - .14 * y); a[:2] *= .6; a[-3:] *= .55; a[:, :2] *= .6; a[:, -2:] *= .6
    for x in (84, 168, 251): a[:, x] *= .9          # 아크릴 판 이음
    a = mul(a, .5 * drips(W, h, 200, 46)[:, 40 * i:40 * i + w], '#8f8a7c'); g = (R.uniform(.82, 1)); q = a.mean(2, keepdims=True); cell(f'g{i}', q + (a - q) * g)
row()
VG = [('한빛수학', '#143f86', '#ffffff'), ('영어학원', '#a81c20', '#ffffff'), ('태권도', '#e9e6da', '#15151a'), ('피아노', '#f0eadb', '#1e2c66'), ('독서실', '#25633a', '#ffffff'), ('치과', '#f2f4f2', '#0c5a9c'), ('당구장', '#1c5a30', '#ffffff'), ('컴퓨터', '#22306a', '#8fe6f4'), ('내과의원', '#f3f4ef', '#1c7a3c'), ('보습학원', '#d86a1c', '#ffffff'), ('목욕탕', '#dfe6ea', '#a3201c'), ('바둑', '#c9a04a', '#2a1a10'), ('노래방', '#57206e', '#ffe06a'), ('여관', '#7c1d2a', '#ffffff')]
for i, (n, bg, fg) in enumerate(VG):   # 돌출간판 (세로 글씨)
    w, h, K = 40, 150, 4; im = Image.new('RGB', (w * K, h * K), bg); st = (h - 14) / len(n)
    for j, c in enumerate(n): txt(im, c, w * K / 2, (7 + st * (j + .5)) * K, int(min(32, st - 3) * K), fg, FS[i % 4], 34 * K)
    a = rs(np.asarray(im).astype(np.float32) / 255, w, h); a[:2] *= .6; a[-2:] *= .6; a[:, :2] *= .65; a[:, -2:] *= .65; a[h // 2] *= .85; cell(f'v{i}', a * (1.05 - .12 * np.linspace(0, 1, h)[:, None, None]))
def draw(w, h, fn, K=3): im = Image.new('RGB', (w * K, h * K)); fn(im, ImageDraw.Draw(im), K); return rs(np.asarray(im).astype(np.float32) / 255, w, h)
def bus(im, d, K): d.rectangle([0, 0, 96 * K, 96 * K], fill='#1d4f9c'); d.rectangle([0, 48 * K, 96 * K, 96 * K], fill='#f2f2ec'); txt(im, '서린동', 48 * K, 18 * K, 22 * K, '#ffffff', 'malgunbd.ttf', 88 * K); txt(im, '버스 정류장', 48 * K, 38 * K, 12 * K, '#d8e6ff', 'malgunbd.ttf', 88 * K); txt(im, '351 · 6614', 48 * K, 62 * K, 15 * K, '#1d4f9c', 'malgunbd.ttf', 88 * K); txt(im, '마을02', 48 * K, 82 * K, 14 * K, '#2a7a3c', 'malgunbd.ttf', 88 * K)
cell('bus', draw(96, 96, bus))
def ad(im, d, K): d.rectangle([0, 0, 90 * K, 128 * K], fill='#eef0ec'); d.rectangle([0, 0, 90 * K, 40 * K], fill='#b3242a'); txt(im, '겨울방학', 45 * K, 13 * K, 18 * K, '#ffffff', 'malgunbd.ttf', 82 * K); txt(im, '특강', 45 * K, 30 * K, 16 * K, '#ffe9a8', 'malgunbd.ttf', 82 * K); txt(im, '수강생 모집', 45 * K, 62 * K, 15 * K, '#1a2a6a', 'malgunbd.ttf', 80 * K); d.rectangle([14 * K, 76 * K, 76 * K, 102 * K], fill='#9fb6cc'); txt(im, '한빛 보습학원', 45 * K, 115 * K, 12 * K, '#333333', 'malgunbd.ttf', 80 * K)
cell('ad', draw(90, 128, ad))
def digits(im, d, K):                  # 아파트 동 번호 101~112
    d.rectangle([0, 0, 256 * K, 96 * K], fill='#d3cabc')
    for i in range(12): txt(im, str(101 + i), (32 + i % 4 * 64) * K, (16 + i // 4 * 32) * K, 26 * K, '#4a5a66', 'malgunbd.ttf', 58 * K)
cell('num', draw(256, 96, digits))
def plates(im, d, K):
    L = '41가 2817|63노 5520|28두 9034|50머 1176|37보 6402|19수 3385|72조 8841|24거 4709'.split('|')
    for i, s in enumerate(L): x, y = i % 2 * 64, i // 2 * 16; d.rectangle([x * K, y * K, (x + 64) * K, (y + 16) * K], fill='#1c1c1c'); d.rectangle([(x + 1) * K, (y + 1) * K, (x + 63) * K, (y + 15) * K], fill='#ecebe2'); txt(im, s, (x + 32) * K, (y + 8) * K, 11 * K, '#141414', 'malgunbd.ttf', 56 * K)
cell('plates', draw(128, 64, plates))
def church(im, d, K):                  # 뾰족 아치 창 (어두운 색유리)
    d.rectangle([0, 0, 40 * K, 96 * K], fill='#6a4334'); d.pieslice([4 * K, 2 * K, 36 * K, 62 * K], 180, 360, fill='#cfc6b4'); d.rectangle([4 * K, 30 * K, 36 * K, 92 * K], fill='#cfc6b4'); d.pieslice([8 * K, 8 * K, 32 * K, 58 * K], 180, 360, fill='#27323e'); d.rectangle([8 * K, 32 * K, 32 * K, 88 * K], fill='#27323e')
    for y in range(20, 88, 11): d.line([8 * K, y * K, 32 * K, y * K], fill='#8a8272', width=K)
    d.line([20 * K, 8 * K, 20 * K, 88 * K], fill='#8a8272', width=K)
cell('church', draw(40, 96, church))
def stripe(im, d, K):                  # 전봇대 노랑 · 검정 빗금 띠
    d.rectangle([0, 0, 48 * K, 48 * K], fill='#c9a21e')
    for i in range(-3, 6): d.polygon([(i * 16 * K, 48 * K), ((i * 16 + 8) * K, 48 * K), ((i * 16 + 32) * K, 0), ((i * 16 + 24) * K, 0)], fill='#1a1a1a')
cell('hazard', draw(48, 48, stripe))
def goods(im, d, K):                   # 가게 앞 과일 상자 · 플라스틱 상자
    for i in range(6):
        x, y = i % 3 * 32, i // 3 * 24; c = ['#2f6a3e', '#c49a2a', '#27518c', '#a8703a', '#8a2f26', '#3f7a4c'][i]; d.rectangle([x * K, y * K, (x + 32) * K, (y + 24) * K], fill=c)
        for j in range(3): d.line([x * K, (y + 7 + j * 6) * K, (x + 32) * K, (y + 7 + j * 6) * K], fill='#00000055' if 0 else '#1e1e1a', width=K)
cell('goods', draw(96, 48, goods))
def awn(im, d, K):
    for i in range(12): d.rectangle([i * 8 * K, 0, (i * 8 + 4) * K, 48 * K], fill='#e2d8c4'); d.rectangle([(i * 8 + 4) * K, 0, (i * 8 + 8) * K, 48 * K], fill='#a9443a')
cell('awnr', draw(96, 48, awn)); cell('awng', draw(96, 48, awn)[:, :, [1, 0, 2]] * hexc('#d8f0d8'))
row()
for n, c in (('white', '#ffffff'), ('lamp', '#ffd9a0'), ('red', '#ff3a28'), ('glass', '#1a232b')): cell(n, np.ones((16, 16, 3), np.float32) * hexc(c))
print('띠', KY, '칸 끝', SH[0] + SH[2], '/', H)

im = Image.fromarray(A); im.save(f'{ROOT}/assets/tex/town_atlas.webp', quality=80, method=6); print('파일', os.path.getsize(f'{ROOT}/assets/tex/town_atlas.webp') // 1024, 'KB')
if len(sys.argv) > 2: im.resize((1024, 2048), 3).save(sys.argv[2], quality=88)
js = '// 동네 아틀라스 자리표 — tools/tex/town_tex.py 가 만든다 (직접 고치지 않는다). 화소, 위 = 0\n//   STRIP: 가로로 이어지는 띠 [위, 높이, 실제 높이 m] · 가로 32m 마다 되풀이  /  CELL: 칸 [왼쪽, 위, 폭, 높이]\nexport const ATLAS = { w: %d, h: %d, wrap: %d };\nexport const STRIP = %s;\nexport const CELL = %s;\n' % (W, H, W // PM, json.dumps(STR).replace('], ', '],\n  '), json.dumps(CEL).replace('], ', '],\n  '))
open(f'{ROOT}/townAtlas.js', 'w', encoding='utf8', newline='\n').write(js)
