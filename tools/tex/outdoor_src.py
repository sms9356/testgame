# 바깥 모형용 그림 준비 (numpy · PIL): 전화기 앞면 사진 조각 · 긁힌 유리 · 시계 문자판
#   python tools/tex/outdoor_src.py <참고 그림 폴더>   → tools/tex/src/out/*.webp
#   글씨는 넣지 않는다 (전화기 화면 · 숫자판 글씨는 게임이 그린다)
import sys, os, numpy as np
from PIL import Image, ImageDraw, ImageFilter
REF = sys.argv[1]; O = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src', 'out'); os.makedirs(O, exist_ok=True); R = np.random.default_rng(20081019)
F = Image.open(os.path.join(REF, 'od_phone_face.webp')).convert('RGB')
for n, b in dict(lcd=(648, 116, 1094, 342), keys=(738, 418, 1004, 776), card=(1190, 466, 1530, 684), coin=(1662, 384, 1842, 550), ret=(1608, 766, 1892, 1050), plate=(1194, 116, 1892, 338), plate2=(672, 858, 1070, 1034), screw=(80, 552, 130, 602)).items(): F.crop(b).save(f'{O}/ph_{n}.webp', quality=92)
s = F.crop((478, 90, 650, 1090)).rotate(90, expand=True); a = np.asarray(s, np.float32); lo = np.asarray(s.filter(ImageFilter.GaussianBlur(60)), np.float32); Image.fromarray(np.clip(a - lo + a.mean((0, 1)), 0, 255).astype('uint8')).save(f'{O}/steel.webp', quality=92)   # 결 있는 강판 (그늘은 뺀다)
def noise(n, k, seed): r = np.random.default_rng(seed).random((k, k)).astype('f4'); r = np.pad(r, (0, 1), mode='wrap'); return np.asarray(Image.fromarray(r).resize((n, n), Image.BICUBIC))
fbm = lambda n, s: sum(noise(n, 4 * 2 ** i, s + i) / 2 ** i for i in range(6)) / 1.97
# 유리: 위 · 아래 두 장이 한 그림 (왼쪽 = 큰 위 유리, 오른쪽 = 아래 유리) RGBA — 긁힘 · 먼지 · 물때 · 떼어 낸 종이 자국
N = 512; im = Image.new('L', (N * 2, N * 2), 0); d = ImageDraw.Draw(im)
for i in range(420): x, y = R.uniform(0, N * 2, 2); l = R.exponential(26) + 5; t = R.normal(-.5, .5) if i % 3 else R.uniform(0, 3.14); d.line([x, y, x + np.cos(t) * l, y + np.sin(t) * l], fill=int(R.uniform(40, 150)), width=1)
for i in range(9): x, y = R.uniform(60, N * 2 - 60, 2); q = [(x, y)]; [q.append((q[-1][0] + R.normal(9, 8), q[-1][1] + R.normal(0, 9))) for _ in range(14)]; d.line(q, fill=190, width=2)   # 열쇠로 그은 낙서 흔적 (글자 아님)
sc = np.asarray(im.filter(ImageFilter.GaussianBlur(.7)).resize((N, N), Image.LANCZOS), 'f4') / 255; f = fbm(N, 5); yy, xx = np.mgrid[0:N, 0:N] / N; h = np.where(xx < .5, xx * 2, xx * 2 - 1); e = np.minimum(np.minimum(h, 1 - h), np.minimum(yy, 1 - yy)); A = .045 + .07 * np.clip(f - .42, 0, 1) + .34 * np.exp(-e / .045) * (.35 + f) + .20 * np.clip((yy - .62) / .38, 0, 1) ** 2 * (.3 + f)
drip = noise(N, 64, 9)[8]; A += .16 * np.clip(drip[None, :] - .62, 0, 1) * np.clip(1 - yy * .8, 0, 1) * 1.6; A += sc * .55
col = np.ones((N, N, 3), 'f4') * np.array([.72, .76, .74]); col *= (.80 + .3 * f)[..., None]; low = np.clip((yy - .72) / .28, 0, 1)[..., None]; col = col * (1 - low * .5) + np.array([.46, .40, .30]) * low * .5
def tape(x0, y0, x1, y1, a, c, seed, rip):   # 종이를 떼어 낸 자국: 테두리가 뜯긴 네모
    global A, col; q = fbm(N, seed); m = np.clip(np.minimum(np.minimum(xx - x0, x1 - xx), np.minimum(yy - y0, y1 - yy)) / .008 + (q - .5) * rip, 0, 1); m *= np.clip((q - .28) * 5, 0, 1); A = A * (1 - m) + (a * (.6 + .6 * q)) * m; col = col * (1 - m[..., None]) + np.array(c) * m[..., None]
tape(.14, .20, .30, .50, .50, (.80, .80, .76), 21, 6); tape(.33, .57, .44, .60, .42, (.70, .64, .46), 31, 3); tape(.12, .185, .16, .205, .5, (.72, .66, .46), 41, 2); tape(.70, .12, .86, .17, .30, (.76, .74, .68), 51, 7)
Image.fromarray((np.clip(np.dstack([col, A]), 0, 1) * 255).astype('uint8'), 'RGBA').save(f'{O}/glass.png')
# 시계 문자판 (숫자 없음 · 막대 눈금): 색 + 뒤에서 비치는 빛
S = 2048; c = S / 2; D = Image.new('L', (S, S), 0); d = ImageDraw.Draw(D)
for k in range(60):
    t = k * np.pi / 30; a, b, w = (.735, .93, .030 if k % 15 else .046) if k % 5 == 0 else (.905, .935, .006); u, v = np.sin(t), -np.cos(t); d.polygon([(c + c * (u * r + s * w * v), c + c * (v * r - s * w * u)) for r, s in ((a, 1), (b, 1), (b, -1), (a, -1))], fill=255)
M = 512; tick = np.asarray(D.resize((M, M), Image.LANCZOS), 'f4') / 255; yy, xx = (np.mgrid[0:M, 0:M] + .5) / M * 2 - 1; r = np.hypot(xx, yy); f = fbm(M, 71); st = noise(M, 48, 75)[5][None, :]
b = np.array([.80, .80, .765]) * (1 - .10 * np.clip(r - .5, 0, 1))[..., None] * (.93 + .14 * f)[..., None]; grime = np.clip((r - .86) / .12, 0, 1) * (.35 + .5 * f) + .22 * np.clip(st - .6, 0, 1) * np.clip((yy + 1) / 2, 0, 1); b *= 1 - (grime * .8)[..., None] * np.array([.8, .95, 1.2]); b = b * (1 - tick[..., None]) + np.array([.035, .036, .038]) * tick[..., None]
Image.fromarray((np.clip(b, 0, 1) * 255).astype('uint8')).save(f'{O}/dial_BC.png')
g = (.50 + .50 * np.exp(-((xx - .05) ** 2 + (yy + .02) ** 2) / .42)) * (1 - .28 * np.clip(r - .55, 0, 1)) * (.93 + .12 * f) * (1 - grime * .75) * (1 - .965 * tick); Image.fromarray((np.clip(np.dstack([g, g * (.93 - .05 * r), g * (.77 - .12 * r)]), 0, 1) * 255).astype('uint8')).save(f'{O}/dial_E.png')
# 시계탑 쇠붙이 한 장 (1024 × 512): 왼쪽 문자판 · 오른쪽 위 짙은 청동 · 오른쪽 아래 명판 돌
B = np.zeros((M, M * 2, 3), 'f4'); B[:, :M] = np.clip(b, 0, 1); q = fbm(M, 91); v = noise(M, 40, 93)[7][None, :] * .6 + noise(M, 96, 95)[9][None, :] * .4; br = np.array([.165, .135, .105]) * (.62 + .8 * q)[..., None]; vg = np.clip((v * .6 + q * .6 - .62) * 3.2, 0, 1)[..., None]; br = br * (1 - vg * .55) + np.array([.20, .30, .25]) * vg * .55; st2 = np.array([.052, .054, .058]) * (.75 + .5 * noise(M, 256, 97))[..., None] * (.8 + .4 * q)[..., None]; B[:256, M:] = br[:256]; B[256:, M:] = st2[256:]
O_ = np.ones((M, M * 2, 3), 'f4'); O_[:, :M, 1] = .38; O_[:, :M, 2] = 0; O_[:256, M:, 1] = np.clip(.42 + .5 * (q[:256] - .4) + .3 * vg[:256, :, 0], 0, 1); O_[:256, M:, 2] = .75 * (1 - vg[:256, :, 0] * .8); O_[256:, M:, 1] = np.clip(.22 + .35 * q[256:], 0, 1); O_[256:, M:, 2] = 0; E_ = np.zeros((M, M * 2, 3), 'f4'); E_[:, :M] = np.dstack([g, g * (.93 - .05 * r), g * (.77 - .12 * r)]); E_[:, :M][r > .985] = 0
for n_, a_ in (('clock_BC', B), ('clock_ORM', O_), ('clock_E', E_)): Image.fromarray((np.clip(a_, 0, 1) * 255).astype('uint8')).save(f'{O}/{n_}.png')
w = Image.new('RGB', (1536, 512)); gl = Image.open(f'{O}/glass.png'); bg = Image.new('RGB', gl.size, (30, 40, 60)); bg.paste(gl, (0, 0), gl); [w.paste(i, (k * 512, 0)) for k, i in enumerate((bg, Image.open(f'{O}/dial_BC.png'), Image.open(f'{O}/dial_E.png')))]; w.save(sys.argv[2], quality=90)
