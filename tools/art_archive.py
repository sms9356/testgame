# 일러스트: 기존 그림을 재구성해 1998/2008 「기록물」 그림을 만든다 (새 원화 없음 · 이미지 생성 API 없음)
#   낡은 사진(바랜 색 · 필름 그레인 · 날짜 각인) · 폴라로이드 · 복사지 질감 · 보드 카드 썸네일
#   python tools/art_archive.py  →  assets/img/case/{five,night98,slip,end_true,end_normal,end_cover}.webp · assets/ui/bd_*.webp
#   원본 중 gym_bleach · v_pool 은 이 스크립트가 쓴 뒤 저장소에서 지웠다(게임에서 안 씀): five 를 다시 만들려면 git 이력의 원본을
#   assets/ 구조 그대로 다른 폴더에 꺼내고 ART_SRC=<그 폴더> 로 실행한다.
import os, sys, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageEnhance

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.environ.get('ART_SRC', ROOT)          # 원본 그림을 읽을 저장소(지운 원본은 옛 커밋을 풀어 둔 폴더로)
A = lambda p: os.path.join(SRC, 'assets', p)
OUT = lambda p: os.path.join(ROOT, 'assets', p)
FONT = 'C:/Windows/Fonts/NotoSansKR-VF.ttf'
rnd = random.Random(1998)

def load(p): return Image.open(A(p)).convert('RGB')
def crop(im, l, t, r, b):
    w, h = im.size; return im.crop((int(l * w), int(t * h), int(r * w), int(b * h)))
def fit(im, w, h):   # 가운데 기준 cover
    s = max(w / im.width, h / im.height); im = im.resize((max(w, round(im.width * s)), max(h, round(im.height * s))), Image.LANCZOS)
    x, y = (im.width - w) // 2, (im.height - h) // 2; return im.crop((x, y, x + w, y + h))
def tone(im, tint=(255, 232, 196), amt=.45, fade=.12, con=1.0, sat=.55):
    im = ImageEnhance.Color(im).enhance(sat); im = ImageEnhance.Contrast(im).enhance(con)
    a = np.asarray(im, np.float32) / 255
    g = a.mean(axis=2, keepdims=True); t = np.array(tint, np.float32) / 255
    a = a * (1 - amt) + g * t * amt
    a = a * (1 - fade) + fade * np.array([.86, .80, .70], np.float32)   # 바랜 검정(밀크 블랙)
    return Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8))
def grain(im, s=10, seed=0):
    r = np.random.default_rng(seed); a = np.asarray(im, np.float32)
    n = r.normal(0, s, a.shape[:2])[..., None]; return Image.fromarray(np.clip(a + n, 0, 255).astype(np.uint8))
def vignette(im, k=.55):
    w, h = im.size; y, x = np.mgrid[0:h, 0:w]; d = np.sqrt(((x - w / 2) / (w / 2)) ** 2 + ((y - h / 2) / (h / 2)) ** 2)
    m = np.clip(1 - k * np.clip(d - .45, 0, None) ** 1.4, 0, 1)[..., None]
    return Image.fromarray((np.asarray(im, np.float32) * m).astype(np.uint8))
def leak(im, x=.95, y=.1, col=(255, 120, 40), r=.45, a=.35):   # 필름 빛샘
    w, h = im.size; yy, xx = np.mgrid[0:h, 0:w]; d = np.sqrt(((xx / w - x)) ** 2 + ((yy / h - y)) ** 2)
    m = (np.clip(1 - d / r, 0, 1) ** 2 * a)[..., None]; c = np.array(col, np.float32)
    return Image.fromarray(np.clip(np.asarray(im, np.float32) * (1 - m) + c * m, 0, 255).astype(np.uint8))
def mono(im, tint=(150, 255, 170), con=1.3):
    g = ImageEnhance.Contrast(im.convert('L')).enhance(con); a = np.asarray(g, np.float32)[..., None] / 255
    return Image.fromarray(np.clip(a * np.array(tint, np.float32), 0, 255).astype(np.uint8))
def scan(im, a=.18, step=3):
    b = np.asarray(im, np.float32).copy(); b[::step] *= (1 - a); return Image.fromarray(b.astype(np.uint8))

SEG = {'0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg'}
def stamp(im, text, x, y, h=18, col=(255, 150, 40)):   # 필름 카메라 날짜 각인 (7세그먼트 · 폰트 없이 그린다)
    glow = Image.new('RGB', im.size, 0); d = ImageDraw.Draw(glow); w = h * .55; t = max(2, h // 8); cx = x
    for ch in text:
        if ch == ' ': cx += w * .7; continue
        if ch in "'.:": d.rectangle([cx, y + (0 if ch == "'" else h - t), cx + t, y + (t * 2 if ch == "'" else h)], fill=col); cx += t * 3; continue
        on = SEG[ch]; P = {'a': (cx, y, cx + w, y + t), 'b': (cx + w - t, y, cx + w, y + h / 2), 'c': (cx + w - t, y + h / 2, cx + w, y + h), 'd': (cx, y + h - t, cx + w, y + h),
                           'e': (cx, y + h / 2, cx + t, y + h), 'f': (cx, y, cx + t, y + h / 2), 'g': (cx, y + h / 2 - t / 2, cx + w, y + h / 2 + t / 2)}
        for s in on: d.rectangle(P[s], fill=col)
        cx += w + t * 2
    blur = glow.filter(ImageFilter.GaussianBlur(h / 6))
    a = np.asarray(im, np.float32); g = np.asarray(glow, np.float32); bl = np.asarray(blur, np.float32)
    return Image.fromarray(np.clip(a + g * .85 + bl * .9, 0, 255).astype(np.uint8))
def font(sz, w=500):
    f = ImageFont.truetype(FONT, sz)
    try: f.set_variation_by_axes([w])
    except Exception: pass
    return f
def paper(w, h, base=(222, 210, 184), seed=3):   # 누런 종이 · 얼룩
    r = np.random.default_rng(seed); n = r.normal(0, 1, (h // 8 + 2, w // 8 + 2)).astype(np.float32)
    big = np.asarray(Image.fromarray(((n - n.min()) / (n.max() - n.min()) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC), np.float32) / 255
    fine = r.normal(0, 6, (h, w))
    a = np.array(base, np.float32)[None, None] * (.88 + .16 * big[..., None]) + fine[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
def polaroid(photo, pw, ph, cap='', capsz=20, rot=0.0):
    m = max(6, pw // 18); bot = m * 3 if cap else m
    card = Image.new('RGBA', (pw + m * 2, ph + m + bot), (240, 234, 220, 255))
    card.paste(fit(photo, pw, ph), (m, m))
    if cap:
        d = ImageDraw.Draw(card); f = font(capsz, 600); tw = d.textlength(cap, font=f)
        d.text(((card.width - tw) / 2, ph + m + (bot - capsz) / 2 - capsz * .25), cap, font=f, fill=(40, 34, 70))
    return card.rotate(rot, resample=Image.BICUBIC, expand=True)
def shadowed(base, card, x, y, off=6, blur=6):
    sh = Image.new('RGBA', card.size, (0, 0, 0, 0)); sh.putalpha(card.split()[3].point(lambda v: int(v * .55)))
    sh = Image.composite(Image.new('RGBA', card.size, (0, 0, 0, 255)), sh, sh).filter(ImageFilter.GaussianBlur(blur)); sh.putalpha(card.split()[3].point(lambda v: int(v * .5)).filter(ImageFilter.GaussianBlur(blur)))
    base.alpha_composite(sh, (x + off, y + off)); base.alpha_composite(card, (x, y))
def tape(base, x, y, w=60, h=20, rot=0):
    t = Image.new('RGBA', (w, h), (236, 226, 190, 150)); t = t.rotate(rot, expand=True, resample=Image.BICUBIC); base.alpha_composite(t, (int(x), int(y)))
def save(im, p, q=72):
    im.convert('RGB').save(OUT(p), 'WEBP', quality=q, method=6); print(p, im.size, os.path.getsize(OUT(p)))

def photo98(im, seed=0, k=.5, g=9):
    return grain(vignette(tone(im), k), g, seed)

# ── 1. 다섯 책임자의 증거: 다섯 구역 폴라로이드를 코르크 위 갱지에 ──
def five():
    W, H = 760, 500; base = paper(W, H, (196, 170, 130), 5).convert('RGBA')
    d = ImageDraw.Draw(base)
    src = [(crop(load('img/old_office.webp'), .03, .13, .76, .97), '① 교무실 금고'), (crop(load('img/v_library.webp'), 0, .24, .95, 1), '② 도서실'),
           (crop(load('img/old_lab.webp'), .06, .06, .94, .94), '③ 과학실'), (crop(load('img/gym_bleach.webp'), 0, .15, 1, 1), '④ 체육관'), (crop(load('img/v_pool.webp'), 0, .26, 1, 1), '⑤ 수영장')]
    pos = [(28, 34, -4), (268, 22, 3), (510, 40, -2), (120, 262, 2.5), (392, 258, -3.5)]
    centers = []
    for i, ((im, cap), (x, y, r)) in enumerate(zip(src, pos)):
        c = polaroid(photo98(im, i, .4), 196, 150, cap, 18, r); shadowed(base, c, x, y); centers.append((x + c.width / 2, y + 14))
        tape(base, x + c.width / 2 - 30, y - 6, 60, 18, rnd.uniform(-8, 8))
    for a, b in [(0, 1), (1, 2), (0, 3), (3, 4), (4, 2)]:   # 빨간 실
        d = ImageDraw.Draw(base); d.line([centers[a], centers[b]], fill=(170, 30, 30, 200), width=2)
    for c in centers: ImageDraw.Draw(base).ellipse([c[0] - 6, c[1] - 6, c[0] + 6, c[1] + 6], fill=(190, 40, 36, 255), outline=(90, 10, 10, 255))
    f = font(15, 700); ImageDraw.Draw(base).text((W - 214, H - 30), '1998.10.12 — 다섯 몫의 기록', font=f, fill=(70, 30, 26))
    save(vignette(base.convert('RGB'), .35), 'img/case/five.webp', 74)

# ── 2. 1998년 그날 밤: 본관 현관 — 바랜 필름 사진 + 날짜 각인 ──
def night98():
    im = crop(load('ui/title_main.webp'), .30, .22, .70, .86)
    im = tone(im, (255, 226, 180), .35, .10, 1.05, .6); im = leak(im, .96, .08, (255, 110, 40), .5, .3)
    im = fit(im, 720, 540); im = stamp(grain(vignette(im, .6), 5, 7), "'98 10 12", 340, 492, 22)   # 로딩 화면 오른쪽 그늘(ldVig)에 가리지 않게 가운데 쪽
    save(im, 'img/case/night98.webp', 66)

# ── 3. 문틈의 쪽지: 펌프실 철문 아래 · 손전등 원 안의 찢어진 쪽지 ──
def slip():
    im = fit(crop(load('img/case/pump.webp'), .38, .35, 1, 1), 640, 480)
    im = ImageEnhance.Brightness(ImageEnhance.Color(im).enhance(.5)).enhance(.55)
    w, h = im.size; yy, xx = np.mgrid[0:h, 0:w]; d = np.sqrt(((xx - w * .46) / (w * .34)) ** 2 + ((yy - h * .74) / (h * .26)) ** 2)
    m = (1.15 + 1.6 * np.clip(1 - d, 0, 1) ** 1.5)[..., None]; im = Image.fromarray(np.clip(np.asarray(im, np.float32) * m * np.array([1.05, 1, .9]), 0, 255).astype(np.uint8)).convert('RGBA')
    sc = Image.new('RGBA', (150, 100), (0, 0, 0, 0)); sd = ImageDraw.Draw(sc)
    pts = [(4, 12), (40, 2), (82, 8), (118, 0), (146, 10), (140, 52), (148, 92), (96, 98), (52, 90), (8, 96), (12, 54)]
    sd.polygon(pts, fill=(232, 224, 200, 255))
    for i, yv in enumerate(range(26, 84, 14)): sd.line([(18, yv), (126 - i * 12, yv + rnd.uniform(-2, 2))], fill=(60, 60, 90, 200), width=2)   # 알아볼 수 없는 연필 줄
    sc = sc.rotate(-14, expand=True, resample=Image.BICUBIC)
    shadowed(im, sc, int(w * .36), int(h * .66), 4, 3)
    save(grain(vignette(im.convert('RGB'), .7), 8, 3), 'img/case/slip.webp', 72)

# ── 4. 엔딩 장면 사진 (#outro .card.shot 배경) ──
def endings():
    t = crop(load('ui/title_main.webp'), .37, .06, .72, .52)
    t = tone(t, (255, 214, 150), .25, .06, 1.1, .8); a = np.asarray(t, np.float32)
    w, h = t.size; yy, xx = np.mgrid[0:h, 0:w]; dd = np.sqrt(((xx - w * .62) / (w * .16)) ** 2 + ((yy - h * .44) / (h * .14)) ** 2)   # 4층 창에 불
    m = np.clip(1 - dd, 0, 1)[..., None] ** 1.2; a = a * (1 + 1.3 * m) + np.array([60, 40, 0]) * m
    t = fit(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)), 640, 400)
    save(stamp(grain(vignette(t, .55), 7, 11), "'09 10 12", 462, 360, 20), 'img/case/end_true.webp', 72)
    g = crop(load('img/case/gate.webp'), 0, .12, 1, .88)
    g = tone(g, (170, 200, 255), .45, .06, 1.08, .5); g = fit(g, 640, 400)
    save(stamp(grain(vignette(g, .6), 8, 12), "'08 10 12", 462, 360, 20, (255, 140, 40)), 'img/case/end_normal.webp', 72)
    p = fit(crop(load('img/case/pump.webp'), .32, .12, 1, .95), 640, 400)
    p = ImageEnhance.Brightness(tone(p, (200, 200, 200), .7, .08, 1.15, .2)).enhance(.85)
    r = np.random.default_rng(4); n = np.asarray(Image.fromarray((r.random((25, 40)) * 255).astype(np.uint8)).resize((640, 400), Image.BICUBIC), np.float32) / 255
    yy = np.mgrid[0:400, 0:640][0] / 400; mask = np.clip((yy - .58 - .1 * n) * 12, 0, 1)[..., None]   # 아래에서 차오르는 회색 반죽
    conc = (150 + 40 * n[..., None] + np.random.default_rng(5).normal(0, 9, (400, 640, 1))) * np.array([1, .98, .94])
    p = Image.fromarray(np.clip(np.asarray(p, np.float32) * (1 - mask) + conc * mask, 0, 255).astype(np.uint8))
    save(stamp(grain(vignette(p, .6), 8, 13), "'08 12 03", 462, 360, 20), 'img/case/end_cover.webp', 72)

# ── 5. 추리 보드 카드 썸네일 (160×120) ──
def board():
    S = (160, 120)
    def b(name, im, q=70): save(im, 'ui/' + name + '.webp', q)
    v = fit(crop(load('img/v_corridor.webp'), 0, .2, 1, 1), *S); v = scan(ImageEnhance.Color(v).enhance(.6), .22, 2); v = v.convert('RGBA')
    d = ImageDraw.Draw(v); d.ellipse([8, 8, 18, 18], fill=(230, 30, 30)); d.text((22, 5), 'REC', font=font(12, 700), fill=(240, 240, 240)); d.text((96, 102), '10.09 PM', font=font(11, 600), fill=(240, 240, 240))
    b('bd_cam', v.convert('RGB'))
    c = mono(fit(crop(load('img/annex_ext.webp'), .2, .05, .8, 1), *S), (150, 255, 170), 1.2); c = scan(ImageEnhance.Brightness(c).enhance(.6), .3, 2)
    d = ImageDraw.Draw(c); d.text((6, 4), 'CAM-02', font=font(11, 700), fill=(220, 255, 220)); d.text((84, 102), '23:34:07', font=font(12, 700), fill=(220, 255, 220))
    b('bd_cctv', c)
    b('bd_timer', photo98(fit(crop(load('img/case/tape.webp'), .0, .25, .62, .75), *S), 1, .3, 4))
    b('bd_pump', photo98(fit(crop(load('img/case/pump.webp'), .38, .2, 1, .9), *S), 2, .3, 4))
    b('bd_office', photo98(fit(crop(load('img/old_office.webp'), .05, .2, .74, .95), *S), 3, .3, 4))
    an = ImageEnhance.Brightness(tone(fit(crop(load('img/annex_ext.webp'), .25, .1, .85, 1), *S), (150, 170, 220), .6, .04, 1.1, .5)).enhance(.6)
    b('bd_annex', grain(an, 6, 4))
    b('bd_bcast', photo98(fit(crop(load('img/bc_main.webp'), .2, .12, .8, .8), *S), 5, .3, 4))
    b('bd_guard', tone(fit(crop(load('ui/npc_guard.webp'), .1, .12, .9, .57), *S), (255, 236, 200), .3, .05, 1.05, .7))
    b('bd_mina', tone(fit(crop(load('ui/npc_mina.webp'), .05, .16, .95, .66), *S), (255, 236, 200), .3, .05, 1.05, .7))
    b('bd_record', photo98(fit(crop(load('img/case/attend.webp'), .0, .45, .75, 1), *S), 6, .3, 4))

# ── 6. 신문 스크랩 사진 (망점 인쇄) · 인트로 신문 지면 · 리허설 사진 ──
def halftone(im, cell=4, ink=(28, 24, 20), pap=(226, 216, 192)):
    from PIL import ImageOps
    g = ImageOps.autocontrast(im.convert('L'), cutoff=2).point(lambda v: int(255 * (v / 255) ** .5)); w, h = g.size   # 밤 사진: 어둠을 들어 올려야 망점이 보인다
    small = np.asarray(g.resize((w // cell, h // cell), Image.BILINEAR), np.float32) / 255
    out = Image.new('RGB', (w, h), pap); d = ImageDraw.Draw(out)
    for j in range(small.shape[0]):
        for i in range(small.shape[1]):
            r = (1 - small[j, i]) ** .9 * cell * .72
            if r > .3: cx, cy = i * cell + cell / 2, j * cell + cell / 2; d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=ink)
    return out
def news():
    J = [('np_9810', 'img/case/gate.webp', (0, .1, 1, .85)), ('np_9811', 'img/case/pump.webp', (.3, .15, 1, .85)),
         ('np_9910', 'img/case/tape.webp', (0, .2, 1, .8)), ('np_0810', 'ui/title_main.webp', (.36, .02, .66, .62))]
    for n, p, c in J:
        im = fit(crop(load(p), *c), 480, 320); save(grain(halftone(im, 4), 5, 9), 'img/case/' + n + '.webp', 66)
    # 인트로 지면: 글자는 HTML 로 얹는다(번역) — 그림은 종이 · 괘선 · 사진 · 가짜 본문 줄만
    W, H = 960, 600; pg = paper(W, H, (226, 216, 190), 8); d = ImageDraw.Draw(pg)
    d.rectangle([40, 100, W - 40, 104], fill=(30, 26, 22)); d.rectangle([40, 108, W - 40, 109], fill=(30, 26, 22))
    ph = fit(crop(load('img/case/gate.webp'), 0, .1, 1, .85), 420, 290); pg.paste(halftone(ph, 4), (40, 250))
    d.rectangle([40, 250, 460, 540], outline=(40, 34, 28), width=2)
    for col in range(3):
        x0 = 490 + col * 150
        for k in range(17):
            y = 252 + k * 17; ln = 132 - (rnd.random() * 30 if k % 6 == 5 else 0); d.rectangle([x0, y, x0 + ln, y + 6], fill=(70, 62, 52))
    for k in range(3): d.rectangle([40, 556 + k * 14, 40 + 420 - k * 60, 562 + k * 14], fill=(90, 80, 66))
    save(vignette(grain(pg, 6, 21), .35), 'img/case/intro_paper.webp', 70)
def rehearsal():
    im = fit(crop(load('img/gym_stage.webp'), .02, .14, 1, 1), 560, 360)
    save(stamp(grain(vignette(tone(im), .5), 6, 31), "'98 10 12", 380, 322, 18), 'img/case/rehearsal.webp', 70)

if __name__ == '__main__':   # python tools/art_archive.py [five night98 slip endings board news rehearsal]  (인자 없으면 전부)
    for n in sys.argv[1:] or ['five', 'night98', 'slip', 'endings', 'board', 'news', 'rehearsal']: globals()[n]()
