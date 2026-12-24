# -*- coding: utf-8 -*-
# 방송실(v560) 모니터 화면 한 장 → assets/tex/bc_screens.webp (4 × 3 칸 · 칸마다 256 × 256, 게임에서 4:3 으로 펴진다)
#   0 화면 조정 띠 · 1 1번 카메라 · 2 2번 카메라 · 3 제목 · 4 스튜디오 전체 · 5 잡음 · 6 편집 창 · 7 편집 미리 보기 · 8 1번 카메라(사람) · 9 지하 복도 · 10 어둠 · 11 학교 전경
#   카메라 화면은 이 게임 안에서 직접 찍은 것: cam1 · cam2 · wide · b1 .png (16:9) 와 학교 전경 view .png 를 한 폴더에 두고 (사람 그림자는 cam1 · b1 위에 그린다)
#   실행: python -X utf8 tools/tex/bcast_screens.py <폴더> [출력 파일]
import sys, os, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

SRC = sys.argv[1]; OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'tex', 'bc_screens.webp')
N, W, H = 256, 640, 480   # 칸 · 그릴 때의 크기 (4:3)
CAM1, CAM2, FIG, FIGCUT = (.22, .16, .78, .84), (.22, .16, .78, .84), (356, 214), 303   # 화면에서 잘라 쓸 자리 · 그림자의 머리 자리(오른쪽 의자) · 책상 뒤쪽 모서리
B1CAM = (27.0, 2.34, 1.1, -1.45, -.24)   # b1.png 을 찍은 자리 [x, 눈높이, z, 좌우, 위아래] (지하 좌표 · 세로 시야각 72도 · 건물 전등 끔 · 손전등 켬)
rng = np.random.default_rng(2008)
FT = lambda px, b=True: ImageFont.truetype('C:/Windows/Fonts/' + ('malgunbd.ttf' if b else 'malgun.ttf'), px)


def tube(a, sat=.86, gain=1.05, lift=8, noise=5, line=.13, blur=1.1, cast=(1.0, 1.02, 1.04)):
    """브라운관처럼: 살짝 번지고 · 주사선이 지나가고 · 가장자리가 어둡다"""
    im = a.filter(ImageFilter.GaussianBlur(blur)); v = np.asarray(im, np.float32); g = v.mean(-1, keepdims=True); v = (g + (v - g) * sat) * gain * np.array(cast, np.float32) + lift
    v += rng.normal(0, noise, v.shape[:2])[..., None]; v[1::4] *= 1 - line; v[2::4] *= 1 - line * .5
    y, x = np.mgrid[-1:1:H * 1j, -1:1:W * 1j]; v *= (1 - .30 * np.clip(x * x * .8 + y * y * .8, 0, 1.4) ** 1.6)[..., None]
    return Image.fromarray(np.clip(v, 0, 255).astype(np.uint8))


def shot(name, box=None, auto=2.2):   # 화면 찍은 것 → 4:3 (어두운 밤 화면이라 밝기를 올린다)
    im = Image.open(os.path.join(SRC, name + '.png')).convert('RGB'); w, h = im.size
    if box: im = im.crop([int(v * s) for v, s in zip(box, (w, h, w, h))]); w, h = im.size
    cw = min(w, h * 4 / 3); ch = cw * 3 / 4; im = im.crop((int((w - cw) / 2), int((h - ch) / 2), int((w + cw) / 2), int((h + ch) / 2))).resize((W, H), Image.LANCZOS)
    v = np.asarray(im, np.float32) / 255; hi = max(np.percentile(v, 99.2), .12); return Image.fromarray((np.clip(v / hi, 0, 1) ** (1 / auto) * 235).astype(np.uint8))


def text(d, xy, s, px, c, b=True, anchor='mm', sh=None):
    if sh: d.text((xy[0] + 2, xy[1] + 2), s, font=FT(px, b), fill=sh, anchor=anchor)
    d.text(xy, s, font=FT(px, b), fill=c, anchor=anchor)


def bars():
    im = Image.new('RGB', (W, H)); d = ImageDraw.Draw(im); c = [(191, 191, 191), (191, 191, 0), (0, 191, 191), (0, 191, 0), (191, 0, 191), (191, 0, 0), (0, 0, 191)]; b = [(0, 0, 191), (19, 19, 19), (191, 0, 191), (19, 19, 19), (0, 191, 191), (19, 19, 19), (191, 191, 191)]
    for i in range(7): x = (i * W // 7, (i + 1) * W // 7 - 1); d.rectangle([x[0], 0, x[1], int(H * .67)], fill=c[i]); d.rectangle([x[0], int(H * .67), x[1], int(H * .75)], fill=b[i])
    for x1, x2, k in ((0, .18, (0, 33, 76)), (.18, .36, (255, 255, 255)), (.36, .54, (50, 0, 106)), (.54, .72, (19, 19, 19)), (.72, .76, (9, 9, 9)), (.76, .80, (19, 19, 19)), (.80, .84, (29, 29, 29)), (.84, 1, (19, 19, 19))): d.rectangle([int(x1 * W), int(H * .75), int(x2 * W), H], fill=k)
    return tube(im, sat=1, lift=2, noise=2, line=.10)


def title():
    y = np.linspace(0, 1, H)[:, None, None]; v = np.array([18, 40, 92]) * (1 - y) + np.array([46, 96, 150]) * y; im = Image.fromarray(np.broadcast_to(v, (H, W, 3)).astype(np.uint8).copy()); d = ImageDraw.Draw(im)
    for i in range(7): d.arc([W / 2 - 60 - i * 44, H * .40 - 60 - i * 44, W / 2 + 60 + i * 44, H * .40 + 60 + i * 44], 200, 340, fill=(120, 166, 214), width=3)
    text(d, (W / 2, H * .44), 'SRBS', 118, (250, 250, 244), sh=(10, 20, 50)); text(d, (W / 2, H * .65), '서린고등학교 방송부', 44, (250, 250, 244), sh=(10, 20, 50)); d.rectangle([W * .2, H * .74, W * .8, H * .745], fill=(230, 196, 96)); text(d, (W / 2, H * .82), '개국 30주년  1978 – 2008', 32, (244, 222, 160), sh=(10, 20, 50))
    return tube(im, noise=2, lift=4)


def snow():
    v = rng.normal(118, 58, (H // 3, W // 3)); im = Image.fromarray(np.clip(v, 0, 255).astype(np.uint8)).resize((W, H), Image.BILINEAR).convert('RGB'); a = np.asarray(im, np.float32); a *= (1 + .35 * np.sin(np.linspace(0, 9, H)))[:, None, None]; return tube(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)), sat=0, noise=16, blur=.6)


def cam(name, tag, tc, **k):   # 카메라 화면 (가장자리 안전선 · 녹화 표시 없음 · 모서리 글씨만)
    im = name if isinstance(name, Image.Image) else shot(name, **k); d = ImageDraw.Draw(im); text(d, (46, 44), tag, 30, (240, 240, 236), anchor='lm', sh=(20, 20, 20)); text(d, (W - 46, H - 44), tc, 26, (240, 240, 236), False, 'rm', (20, 20, 20)); return tube(im, blur=1.7)


def figure():   # 1번 카메라에 앉아 있는 사람 (앵커 책상 뒤 · 머리카락 긴 그림자, 얼굴은 보이지 않는다)
    im = shot('cam1', box=CAM1); s = Image.new('L', (W, H), 0); d = ImageDraw.Draw(s); x, y = FIG
    P = lambda *q: d.polygon([(x + a, y + b) for a, b in q], fill=255); d.ellipse([x - 15, y - 20, x + 15, y + 19], fill=255); P((-17, -4), (17, -4), (21, 40), (-21, 40)); P((-9, 15), (9, 15), (35, 32), (41, 96), (-41, 96), (-35, 32))
    cut = Image.new('L', (W, H), 255); ImageDraw.Draw(cut).rectangle([0, FIGCUT, W, H], fill=0); m = np.minimum(np.asarray(s.filter(ImageFilter.GaussianBlur(2.6)), np.float32), np.asarray(cut.filter(ImageFilter.GaussianBlur(2)), np.float32)) / 255; v = np.asarray(im, np.float32)
    return Image.fromarray((v * (1 - m[..., None] * .93) + np.array([10, 13, 18]) * m[..., None] * .93).astype(np.uint8))


def nle(prev):   # 편집 창 (2008년 비선형 편집기: 상단 미리 보기 둘 · 아래 시간줄)
    im = Image.new('RGB', (W, H), (74, 78, 82)); d = ImageDraw.Draw(im); d.rectangle([0, 0, W, 17], fill=(58, 92, 150)); text(d, (8, 9), '하교방송_1012_가편집.prj', 12, (240, 244, 250), False, 'lm'); d.rectangle([0, 18, W, 33], fill=(212, 208, 200)); text(d, (8, 26), '파일(F)   편집(E)   클립(C)   효과(T)   창(W)   도움말(H)', 11, (30, 30, 30), False, 'lm')
    for x in (150, 398): d.rectangle([x, 42, x + 232, 236], fill=(38, 40, 42)); im.paste(prev.resize((216, 162)), (x + 8, 48)); [d.rectangle([x + 60 + i * 24, 216, x + 78 + i * 24, 229], fill=(116, 120, 124)) for i in range(5)]
    d.rectangle([6, 42, 144, 236], fill=(232, 232, 228)); [text(d, (14, 56 + i * 21), s, 12, (30, 30, 34), False, 'lm') for i, s in enumerate(['－ 원본', '    타이틀.bmp', '    교문_01.avi', '    교문_02.avi', '    인터뷰_수아.avi', '    배경음악.wav', '    학교종.wav', '＋ 완성본'])]
    d.rectangle([6, 244, W - 6, H - 22], fill=(46, 48, 51)); d.rectangle([70, 246, W - 8, 262], fill=(92, 96, 100)); [(d.line([70 + i * 14, 262 - (9 if i % 5 == 0 else 4), 70 + i * 14, 262], fill=(214, 216, 218)), i % 10 == 0 and text(d, (73 + i * 14, 253), f'00:{i // 10:02d}:00', 10, (228, 230, 232), False, 'lm')) for i in range(41)]
    T = [('V2', [(120, 80, (150, 110, 176), '자막'), (330, 120, (150, 110, 176), '자막 2')]), ('V1', [(72, 128, (90, 130, 186), '타이틀'), (202, 176, (90, 130, 186), '교문_01'), (380, 150, (90, 130, 186), '인터뷰_수아')]), ('A1', [(202, 328, (96, 160, 112), '목소리')]), ('A2', [(72, 458, (92, 150, 142), '배경음악')]), ('A3', [(470, 60, (170, 140, 80), '학교종')])]
    for i, (n, L) in enumerate(T):
        y = 266 + i * 37; d.rectangle([8, y, 66, y + 33], fill=(100, 104, 108)); text(d, (20, y + 17), n, 13, (238, 240, 242), anchor='lm'); d.rectangle([70, y, W - 8, y + 33], fill=(56, 58, 62))
        for x, w, c, s in L:
            d.rectangle([x, y + 1, x + w, y + 32], fill=c, outline=(20, 22, 24)); text(d, (x + 5, y + 9), s, 10, (248, 248, 248), False, 'lm')
            if n[0] == 'A': [d.line([x + q, y + 23 - h, x + q, y + 23 + h], fill=tuple(int(v * .55) for v in c)) for q, h in zip(range(3, w - 2, 2), np.abs(rng.normal(0, 4.2, w)).clip(0, 8))]
    d.line([412, 246, 412, H - 24], fill=(232, 40, 30), width=2); d.rectangle([0, H - 20, W, H], fill=(212, 208, 200)); text(d, (8, H - 10), '준비     00:00:24:12     720 × 480  29.97', 11, (30, 30, 30), False, 'lm'); return im


def play(prev):
    im = Image.new('RGB', (W, H), (30, 31, 33)); d = ImageDraw.Draw(im); im.paste(prev.resize((560, 398)), (40, 14)); d.rectangle([40, 420, 600, 426], fill=(90, 94, 98)); d.rectangle([40, 420, 268, 426], fill=(70, 130, 210)); d.ellipse([262, 416, 275, 430], fill=(230, 232, 236))
    c = (212, 214, 218); d.rectangle([263, 443, 277, 457], fill=c); [d.polygon([(x + 12, 442), (x + 12, 458), (x, 450)], fill=c) for x in (296, 308)]; d.polygon([(338, 440), (338, 460), (354, 450)], fill=c); [d.polygon([(x, 442), (x, 458), (x + 12, 450)], fill=c) for x in (374, 386)]; text(d, (560, 450), '00:24', 15, (190, 194, 198), False)
    text(d, (76, 450), '가편집 3', 15, (190, 194, 198), False); return im


def dragger(im):   # 지하 복도(본관 전체 정전 · 카메라 적외선 빛뿐): 펌프실 문 앞에서 철제 덮개를 끄는 사람. 사람 키 · 덮개를 미터로 적고 찍을 때의 카메라로 옮겨 그린다
    k = 3; w, h = im.size; f = h / 2 / math.tan(math.radians(36)); cp, sp, cy, sy = math.cos(B1CAM[4]), math.sin(B1CAM[4]), math.cos(B1CAM[3]), math.sin(B1CAM[3])
    fw, rt = np.array([-sy * cp, sp, -cy * cp]), np.array([cy, 0, -sy]); up = np.cross(rt, fw)
    def at(x, y, z): q = np.array([x, y, z]) - np.array(B1CAM[:3]); d = q @ fw; return ((w / 2 + f * (q @ rt) / d) * k, (h / 2 - f * (q @ up) / d) * k)
    X, Z = 31.0, .42; P = lambda u, v, x=0: at(X + x, v, Z - u); m = lambda: Image.new('L', (w * k, h * k), 0); body, plate, shade, pale = m(), m(), m(), m()
    B, S, A = ImageDraw.Draw(body), ImageDraw.Draw(shade), ImageDraw.Draw(pale)
    def limb(d, pts, r):   # 굵기가 변하는 팔다리: 마디마다 원 + 사이 네모
        q = [(P(u, v), rr * f / 4.3 * k) for (u, v), rr in zip(pts, r)]
        for (a, ra) in q: d.ellipse([a[0] - ra, a[1] - ra, a[0] + ra, a[1] + ra], fill=255)
        for (a, ra), (b, rb) in zip(q, q[1:]): n = np.array([b[1] - a[1], a[0] - b[0]], float); n /= max(np.hypot(*n), 1e-6); d.polygon([(a[0] + n[0] * ra, a[1] + n[1] * ra), (b[0] + n[0] * rb, b[1] + n[1] * rb), (b[0] - n[0] * rb, b[1] - n[1] * rb), (a[0] - n[0] * ra, a[1] - n[1] * ra)], fill=255)
    limb(B, [(-.30, .84), (-.44, .46), (-.52, .07)], [.115, .075, .052]); limb(B, [(-.24, .84), (.02, .50), (-.12, .07)], [.115, .080, .054]); limb(B, [(-.52, .05), (-.38, .04)], [.045, .035]); limb(B, [(-.12, .05), (.04, .04)], [.045, .035])
    limb(B, [(-.27, .86), (-.02, 1.06), (.17, 1.10)], [.125, .165, .135]); limb(B, [(.17, 1.06), (.33, .74), (.44, .37)], [.062, .046, .034]); limb(B, [(.10, 1.04), (.22, .72), (.41, .35)], [.062, .046, .034]); limb(B, [(.20, 1.13), (.33, 1.12)], [.075, .104])
    lid = [P(.42, .33, -.42), P(.42, .33, .42), P(1.24, .015, .42), P(1.24, .015, -.42)]; ImageDraw.Draw(plate).polygon(lid, fill=255); ImageDraw.Draw(plate).line([lid[0], lid[3]], fill=255, width=2 * k); limb(A, [(.27, 1.10), (.33, 1.09)], [.05, .06])
    S.polygon([P(-.58, 0, .02), P(.06, 0, .02), P(.02, 0, 1.3), P(-.66, 0, 1.3)], fill=170); S.polygon([P(.42, 0, -.42), P(1.24, 0, -.42), P(1.30, 0, .62), P(.42, 0, .62)], fill=190)
    a = np.asarray(im, np.float32); sm = lambda g, r: np.asarray(g.resize((w, h), Image.LANCZOS).filter(ImageFilter.GaussianBlur(r)), np.float32)[..., None] / 255
    a *= 1 - .72 * sm(shade, 7); g = sm(plate, 1.2); a = a * (1 - g) + np.array([118, 120, 122]) * g * (1 + rng.normal(0, .06, (h, w, 1))); g = sm(body, 1.6); a = a * (1 - g * .95) + np.array([19, 20, 22]) * g * .95; g = sm(pale, 3); return Image.fromarray(np.clip(a * (1 - g * .3) + 74 * g * .3, 0, 255).astype(np.uint8))


def cctv():
    raw = dragger(Image.open(os.path.join(SRC, 'b1.png')).convert('RGB').point(lambda q: min(255, int(q * 1.35 + 6)))); raw = raw.crop((0, 0, int(raw.height * 4 / 3), raw.height)).resize((W, H), Image.LANCZOS); v = np.asarray(raw.convert('L'), np.float32) / 255; hi = np.percentile(v, 98.6)
    y, x = np.mgrid[0:H, 0:W]; r = np.hypot((x - W * .60) / W, (y - H * .56) / H); a = (np.clip(v / hi, 0, 1) ** (1 / 1.45) * 226 * np.clip(1.12 - r * .95, .22, 1))[..., None].repeat(3, 2); y0 = int(H * .755)
    for k in range(9): a[y0 + k * 3:y0 + k * 3 + 2] = np.roll(a[y0 + k * 3:y0 + k * 3 + 2], int(rng.integers(-42, 42)), 1) * 1.15 + 14   # 멈춘 화면: 테이프가 우는 띠
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im); text(d, (30, 34), 'B1 복도', 32, (246, 246, 246), anchor='lm', sh=(0, 0, 0)); text(d, (W - 30, H - 34), '2008-10-12  23:31:07', 30, (246, 246, 246), anchor='rm', sh=(0, 0, 0)); [d.rectangle([W - x, 22, W - x + 8, 48], fill=(246, 246, 246)) for x in (52, 38)]; return tube(im, sat=0, noise=10, blur=.9, cast=(.94, 1.0, .98))


wide = shot('wide'); T = [bars(), cam('cam1', 'CAM 1', '스튜디오', box=CAM1), cam('cam2', 'CAM 2', '스튜디오', box=CAM2), title(), tube(wide, blur=1.4), snow(), nle(shot('view', auto=1.4)), play(shot('view', auto=1.4)), cam(figure(), 'CAM 1', '스튜디오'), cctv(),
                          tube(Image.new('RGB', (W, H), (4, 5, 6)), noise=2, lift=3), tube(shot('view', auto=1.4), sat=1, blur=.9)]
A = Image.new('RGB', (N * 4, N * 3)); [A.paste(t.resize((N, N), Image.LANCZOS), (i % 4 * N, i // 4 * N)) for i, t in enumerate(T)]
A.save(OUT, quality=84, method=6); print(OUT, os.path.getsize(OUT) // 1024, 'KB')
if len(sys.argv) < 3: P = os.path.join(os.path.dirname(OUT), '..', 'img', 'b1_cctv.webp'); T[9].save(P, quality=80, method=6); print(P, os.path.getsize(P) // 1024, 'KB')   # 단서 쪽지 그림 (같은 화면)
