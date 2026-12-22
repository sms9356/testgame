# 교지편집부실 텍스처 아틀라스 2048 (Flow 표지 · 교정지 + PIL 글씨) → mag_atlas.jpg · mag_wood.jpg
import sys, random, os   # python tools/tex/mag/mag_atlas.py
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..') + '/'; sys.path.insert(0, G + 'tools/store'); from ofl import MF, F
H = os.path.dirname(os.path.abspath(__file__)) + '/'; R = random.Random(8)
A = Image.new('RGB', (2048, 2048), (200, 195, 180)); d = ImageDraw.Draw(A)
BOLD = 'malgunbd.ttf'; HEAD = 'H2HDRM.TTF'
T = lambda xy, s, f, sz, c, a='mm', dd=None: (dd or d).text(xy, s, font=F(f, sz), fill=c, anchor=a)
# 1) 표지 16 (0,0) 1024² — 윗띠에 제호 「서린」 + 연도 (1992 ~ 2007)
cov = Image.open(H + 'covers.webp').convert('RGB').resize((1024, 1024), Image.LANCZOS); A.paste(cov, (0, 0))
for i in range(16):
    x, y = (i % 4) * 256, (i // 4) * 256; band = np.asarray(cov.crop((x + 40, y + 20, x + 216, y + 60))).mean((0, 1)); ink = (52, 40, 34) if band.mean() > 165 else (248, 242, 226)
    T((x + 92, y + 44), '서 린', HEAD, 46, ink); T((x + 206, y + 50), str(1992 + i), BOLD, 22, ink)
# 2) 교정지 4 (1024,0) 1024² — 자리 채움 글자는 못 읽게 흐린다 (사진은 그대로)
p = Image.open(H + 'proof.webp').convert('RGB'); s = p.filter(ImageFilter.GaussianBlur(3.2)); m = Image.new('L', p.size, 255); md = ImageDraw.Draw(m)
for b in ((130, 195, 650, 580), (1130, 195, 1650, 580), (130, 1198, 650, 1580), (1398, 1198, 1915, 1580)): md.rectangle(b, fill=0)
p = Image.composite(s, p, m); A.paste(p.resize((1024, 1024), Image.LANCZOS), (1024, 0))
# 3) 책등 4줄 (0,1024) 1024 × 640 (줄마다 160)
cn = np.asarray(cov).astype(float)
for r in range(4):
    x = 0; y0 = 1024 + r * 160; d.rectangle((0, y0, 1024, y0 + 160), fill=(26, 20, 16))
    while x < 1010:
        if R.random() < .06: x += R.randint(14, 60); continue
        w = R.randint(9, 26); h = R.randint(118, 152); cx, cy = R.randrange(0, 1000), R.randrange(4) * 256 + 14; c = cn[cy:cy + 40, cx:cx + 8].mean((0, 1)) * R.uniform(.62, 1.02)
        strip = np.repeat(np.linspace(.72, 1.0, w)[None, :], h, 0); strip[:, -2:] *= .6; g = np.random.default_rng(x + r).normal(1, .035, (h, w)); im = np.clip(strip[..., None] * g[..., None] * c, 0, 255).astype('uint8')
        A.paste(Image.fromarray(im), (x, y0 + 160 - h)); ty = y0 + 160 - h
        if w > 12:
            lt = c.mean() < 140; ink = (230, 222, 200) if lt else (50, 40, 34); d.rectangle((x + 3, ty + 12, x + w - 4, ty + 14), fill=ink); T((x + w // 2, ty + 34), '서', HEAD, min(17, w - 2), ink); T((x + w // 2, ty + 54), '린', HEAD, min(17, w - 2), ink); T((x + w // 2, ty + h - 20), "'%02d" % R.choice([88, 90, 92, 94, 95, 97, 98, 99, 0, 1, 3, 4, 5, 6, 7]), BOLD, min(11, w - 3), ink)
        x += w
# 4) 코르크 게시판 (1024,1024) 640 × 416: 교정지 · 쪽지 · 사진
n = np.random.default_rng(3); ck = np.kron(n.normal(0, 1, (208, 320)), np.ones((2, 2))) * 12 + n.normal(0, 7, (416, 640)); ck = np.clip(np.array([172, 128, 82]) + ck[..., None], 0, 255).astype('uint8'); C = Image.fromarray(ck).filter(ImageFilter.GaussianBlur(.6)); 
P4 = p.resize((1024, 1024), Image.LANCZOS)
def pin(im, x, y, w, h, a):
    q = im.resize((w, h), Image.LANCZOS).convert('RGBA'); q = q.rotate(a, expand=True, resample=Image.BICUBIC); sh = Image.new('RGBA', q.size, (20, 12, 6, 110)); sh.putalpha(q.split()[3].point(lambda v: v * 0.4)); C.paste(sh, (x + 4, y + 5), sh); C.paste(q, (x, y), q)
    dd = ImageDraw.Draw(C); cx = x + q.size[0] // 2; dd.ellipse((cx - 5, y + 6, cx + 5, y + 16), fill=R.choice([(190, 40, 36), (40, 80, 160), (220, 180, 40)]))
def note(lines, bg, sz=22, wh=(220, 160), ink=(40, 44, 70)):
    q = Image.new('RGB', wh, bg); qd = ImageDraw.Draw(q)
    for k, l in enumerate(lines): qd.text((14, 16 + k * (sz + 12)), l, font=F('HAND' if False else BOLD, sz), fill=ink)
    return q
pin(P4.crop((20, 20, 480, 480)), 22, 26, 168, 168, 2); pin(P4.crop((540, 20, 1000, 480)), 208, 18, 168, 168, -3); pin(P4.crop((20, 540, 480, 1000)), 30, 214, 172, 172, -2); pin(P4.crop((540, 540, 1000, 1000)), 226, 212, 168, 168, 3)
pin(note(['표지 사진', '사진부에 부탁', '(가을 교정)'], (246, 236, 160)), 420, 26, 176, 128, -4); pin(note(['축제 특집', '4 ~ 9쪽', '서린제 10.31'], (238, 214, 206)), 428, 176, 170, 122, 3); pin(note(['설문지 걷기', '1 · 2학년'], (226, 236, 226)), 416, 312, 184, 92, -1)
A.paste(C, (1024, 1024))
# 5) 화이트보드 일정표 (1024,1440) 640 × 416
B = Image.new('RGB', (640, 416), (238, 240, 238)); bd = ImageDraw.Draw(B); blue, red, blk = (34, 60, 140), (190, 40, 40), (40, 40, 44)
for k in range(40): x, y = R.randrange(640), R.randrange(416); bd.line((x, y, x + R.randrange(20, 90), y + R.randrange(-6, 6)), fill=(226, 229, 230), width=R.randrange(3, 9))
T((320, 40), '2008 교지 「서린」 제작 일정', BOLD, 34, blue, dd=bd); bd.line((40, 68, 600, 66), fill=blue, width=3)
for k, (a, b, c, ok) in enumerate([('9/22', '(월)', '편집 회의 · 기획안', 1), ('10/10', '(금)', '1차 원고 걷기', 1), ('10/24', '(금)', '원고 마감', 0), ('11/7', '(금)', '1차 교정', 0), ('11/21', '(금)', '인쇄소 넘기기', 0), ('12/12', '(금)', '발행', 0)]):
    y = 100 + k * 42; bd.text((50, y), a, font=F(BOLD, 25), fill=blk, anchor='lm'); bd.text((134, y), b, font=F(BOLD, 21), fill=blk, anchor='lm'); bd.text((204, y), c, font=F(BOLD, 25), fill=blk, anchor='lm')
    if ok: bd.line((540, y, 552, y + 10, 574, y - 14), fill=red, width=5)
bd.text((50, 372), '※ 10/14부터 임시 휴업 — 편집실 사용 금지', font=F(BOLD, 24), fill=red, anchor='lm'); A.paste(B, (1024, 1440))
# 6) 꺼진 CRT 화면 (1664,1024) 256 × 192 · 신문지/종이 옆면 (1664,1230) · 안내 이름표
s = Image.new('RGB', (256, 192), (18, 22, 22)); sd = ImageDraw.Draw(s); sd.polygon([(20, 10), (110, 10), (60, 180), (10, 180)], fill=(30, 36, 36)); s = s.filter(ImageFilter.GaussianBlur(9)); A.paste(s, (1664, 1024))
q = np.random.default_rng(5); e = np.repeat(q.normal(0, 13, (200, 1)), 256, 1) + q.normal(0, 4, (200, 256)); A.paste(Image.fromarray(np.clip(np.array([206, 198, 176]) + e[..., None], 0, 255).astype('uint8')), (1664, 1230))
lb = Image.new('RGB', (256, 128), (240, 236, 222)); ld = ImageDraw.Draw(lb); ld.rectangle((4, 4, 251, 123), outline=(60, 60, 60), width=3); ld.text((128, 44), '사진 · 원고', font=F(BOLD, 34), fill=(40, 40, 40), anchor='mm'); ld.text((128, 92), '2000 ~ 2007', font=F(BOLD, 26), fill=(40, 40, 40), anchor='mm'); A.paste(lb, (1664, 1440))
A.save(H + 'mag_atlas.jpg', quality=88)
# 합판(무늬목) 결 512² — 가로 결 · 이어 붙음
rg = np.random.default_rng(11); yy, xx = np.mgrid[0:512, 0:512] / 512 * 2 * np.pi
warp = .5 * np.sin(xx + 1.3) + .28 * np.sin(2 * xx + yy) + .12 * np.sin(5 * xx + 2 * yy)
lay = sum(a * np.sin(f * yy + k * warp + ph) for f, a, k, ph in ((7, .5, 1.5, .2), (17, .35, 2.2, 1.7), (41, .25, 3.1, 4.), (83, .18, 3.5, 2.2)))
fib = rg.normal(0, 1, (512, 512)); fib = np.real(np.fft.ifft2(np.fft.fft2(fib) * np.exp(-(np.fft.fftfreq(512)[None, :] * 90) ** 2))); fib /= fib.std()
v = 1 + .045 * lay + .05 * fib; blot = 1 + .05 * np.sin(xx + 2 * yy) * np.sin(2 * xx - yy + 1)
w = np.clip(np.array([134, 94, 58]) * (v * blot)[..., None], 0, 255).astype('uint8'); Image.fromarray(w).save(H + 'mag_wood.jpg', quality=88)
