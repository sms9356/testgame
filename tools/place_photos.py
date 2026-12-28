# 장소 카드 · 증거 사진 (v564): 게임 속 새 방을 직접 찍은 화면(글자 숨김)으로 만든다. 예전엔 낡은 참고 도판 조각이라 지금 건물과 달랐다.
#   python -X utf8 tools/place_photos.py <찍은 그림 폴더> [이름 …]     고른 자리는 아래 PICK (파일 이름 · 자르기 · 다듬기)
#   → assets/img/<이름>.webp (640×360). 이어서 python tools/art_archive.py five night98 board rehearsal 로 파생 그림(폴라로이드 · 추리 보드)을 다시 굽는다.
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from art_archive import tone, grain, vignette, stamp, leak, fit, crop, font, ROOT
W, H = 640, 360
def save(im, n, q=78): p = os.path.join(ROOT, 'assets', 'img', n + '.webp'); im.convert('RGB').save(p, 'WEBP', quality=q, method=6); print(n, im.size, os.path.getsize(p))
def grade(im, gain=1.0, con=1.06, sat=.94, vig=.35):   # 화면 그대로보다 조금 단단하게
    im = ImageEnhance.Brightness(im).enhance(gain); im = ImageEnhance.Contrast(im).enhance(con); im = ImageEnhance.Color(im).enhance(sat); return vignette(im, vig)
def level(im, lo=1, hi=99.4, top=235):   # 어두운 방: 밝은 쪽만 살짝 끌어올린다
    a = np.asarray(im, np.float32); g = a.mean(axis=2); b, t = np.percentile(g, lo), np.percentile(g, hi); k = min(1.7, top / max(40, t)); return Image.fromarray(np.clip((a - b * .5) * k, 0, 255).astype(np.uint8))
def person(h, kind, seed=0):   # 멀리 흐릿하게 선 사람 (얼굴 없음)
    s = 4; w = int(h * .46); im = Image.new('RGBA', (w * s, h * s), (0, 0, 0, 0)); d = ImageDraw.Draw(im); H1 = h * s; cx = w * s / 2
    X = lambda v: cx + v * H1; Y = lambda v: v * H1; P = lambda pts, c: d.polygon([(X(a), Y(b)) for a, b in pts], fill=c); E = lambda a, b, r, q, c: d.ellipse([X(a - r), Y(b - q), X(a + r), Y(b + q)], fill=c)
    skin = (206, 172, 148, 255)
    if kind == 'girl':
        hair = (34, 26, 24, 255); shirt = (222, 222, 216, 255); skirt = (44, 50, 74, 255)
        P([(-.062, .05), (.062, .05), (.07, .26), (-.07, .26)], hair); P([(-.035, .56), (-.004, .56), (-.008, .93), (-.03, .93)], skin); P([(.004, .56), (.035, .56), (.03, .93), (.008, .93)], skin)
        P([(-.036, .92), (-.004, .92), (-.004, .975), (-.044, .975)], (24, 22, 24, 255)); P([(.004, .92), (.036, .92), (.044, .975), (.004, .975)], (24, 22, 24, 255))
        P([(-.058, .43), (.058, .43), (.086, .62), (-.086, .62)], skirt); P([(-.088, .195), (.088, .195), (.064, .45), (-.064, .45)], shirt); P([(-.088, .2), (-.064, .2), (-.078, .36), (-.108, .36)], shirt); P([(.064, .2), (.088, .2), (.108, .36), (.078, .36)], shirt)
        P([(-.104, .355), (-.08, .355), (-.082, .5), (-.1, .5)], skin); P([(.08, .355), (.104, .355), (.1, .5), (.082, .5)], skin); E(0, .1, .05, .064, skin); d.pieslice([X(-.058), Y(.024), X(.058), Y(.15)], 180, 360, fill=hair); P([(-.016, .2), (.016, .2), (.012, .25), (-.012, .25)], (120, 34, 40, 255))
    else:
        suit = (36, 46, 70, 255); line = (206, 210, 216, 255); hair = (22, 20, 20, 255)
        P([(-.072, .5), (-.006, .5), (-.012, .94), (-.062, .94)], suit); P([(.006, .5), (.072, .5), (.062, .94), (.012, .94)], suit); P([(-.066, .935), (-.01, .935), (-.01, .985), (-.076, .985)], (210, 210, 208, 255)); P([(.01, .935), (.066, .935), (.076, .985), (.01, .985)], (210, 210, 208, 255))
        P([(-.03, .15), (.03, .15), (.1, .2), (.084, .53), (-.084, .53), (-.1, .2)], suit); E(-.086, .218, .024, .034, suit); E(.086, .218, .024, .034, suit); P([(-.109, .215), (-.07, .2), (-.088, .37), (-.082, .5), (-.112, .5), (-.12, .36)], suit); P([(.109, .215), (.07, .2), (.088, .37), (.082, .5), (.112, .5), (.12, .36)], suit); P([(-.108, .22), (-.101, .22), (-.112, .37), (-.105, .5), (-.112, .5), (-.12, .37)], line); P([(.108, .22), (.101, .22), (.112, .37), (.105, .5), (.112, .5), (.12, .37)], line)
        E(-.098, .515, .016, .022, skin); E(.098, .515, .016, .022, skin); P([(-.02, .13), (.02, .13), (.024, .18), (-.024, .18)], skin); E(0, .092, .042, .06, skin); d.pieslice([X(-.047), Y(.02), X(.047), Y(.13)], 176, 364, fill=hair); P([(-.03, .165), (0, .2), (.03, .165), (.022, .155), (-.022, .155)], (190, 192, 196, 255))
    im = im.filter(ImageFilter.GaussianBlur(s * .7)); a = np.asarray(im, np.float32).copy(); yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]; u = (xx - cx) / H1   # 옆에서 드는 빛 · 옷 주름
    k = 1.0 - .34 * np.clip(u / .11 + .15, -1, 1) + .07 * np.sin(yy / H1 * 46 + xx / H1 * 21) + .05 * np.sin(yy / H1 * 19 - xx / H1 * 60); a[..., :3] *= k[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).resize((w, h), Image.LANCZOS)
def stand(im, x, foot, h, kind, blur=2.0, gain=.55, tint=(1, 1, 1), alpha=.94):   # 바닥 그림자까지
    im = im.convert('RGBA'); p = person(h, kind); a = np.asarray(p, np.float32).copy(); a[..., :3] *= gain * np.array(tint, np.float32); a[..., 3] *= alpha; p = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(blur))
    sh = Image.new('RGBA', im.size, (0, 0, 0, 0)); ImageDraw.Draw(sh).ellipse([x - h * .17, foot - h * .028, x + h * .17, foot + h * .03], fill=(0, 0, 0, 120)); im = Image.alpha_composite(im, sh.filter(ImageFilter.GaussianBlur(4)))
    im.alpha_composite(p, (int(x - p.width / 2), int(foot - h))); return im.convert('RGB')
def warp(im, layer, quad):   # 평평한 그림을 사진 속 네 점(왼위 · 오른위 · 오른아래 · 왼아래)에 맞춰 얹는다
    w, h = layer.size; A, B = [], []
    for (X, Y), (x, y) in zip(quad, [(0, 0), (w, 0), (w, h), (0, h)]): A += [[X, Y, 1, 0, 0, 0, -x * X, -x * Y], [0, 0, 0, X, Y, 1, -y * X, -y * Y]]; B += [x, y]
    k = np.linalg.solve(np.array(A, float), np.array(B, float)); lay = layer.transform(im.size, Image.PERSPECTIVE, tuple(k), Image.BICUBIC)
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).polygon([tuple(q) for q in quad], fill=255); a = np.asarray(lay, np.float32).copy(); a[..., 3] *= np.asarray(m, np.float32) / 255
    out = im.convert('RGBA'); out.alpha_composite(Image.fromarray(a.astype(np.uint8))); return out.convert('RGB')
def chalk(im, quad, lines, px=64, size=(900, 300), col=(236, 238, 230), al=215):   # 칠판 글씨: 분필 결
    lay = Image.new('RGBA', size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay); y = 0
    for t, x, sz in lines: d.text((x, y + 20), t, font=font(sz, 500), fill=(*col, al)); y += int(sz * 1.25)
    a = np.asarray(lay, np.float32).copy(); r = np.random.default_rng(3).random(a.shape[:2]); a[..., 3] *= np.where(r > .28, 1, .35); return warp(im, Image.fromarray(a.astype(np.uint8)).filter(ImageFilter.GaussianBlur(.6)), quad)
# 이름 → (찍은 그림, 자르기 l · t · r · b, 밝기, 더 할 일)
def patch(im, box, dx, dy=0):   # 안내 표식 같은 작은 자국: 옆 화면으로 덮는다 (비율)
    w, h = im.size; l, t, r, b = [int(v * (w if i % 2 == 0 else h)) for i, v in enumerate(box)]; q = im.crop((l + int(dx * w), t + int(dy * h), r + int(dx * w), b + int(dy * h))); m = Image.new('L', q.size, 0); ImageDraw.Draw(m).ellipse([1, 1, q.width - 2, q.height - 2], fill=255); im = im.copy(); im.paste(q, (l, t), m.filter(ImageFilter.GaussianBlur(2))); return im
def scribble(im, quad, seed=2):   # 매직으로 까맣게 칠한 자리
    s = 3; lay = Image.new('L', (im.width * s, im.height * s), 0); d = ImageDraw.Draw(lay); r = np.random.default_rng(seed); (x0, y0), (x1, y1) = quad; n = 34
    P = [(x0 + (x1 - x0) * (i / n) + r.uniform(-5, 5), (y0 if i % 2 else y1) + r.uniform(-7, 7)) for i in range(n + 1)]; d.line([(a * s, b * s) for a, b in P], fill=250, width=9 * s, joint='curve'); d.line([(a * s, (y0 + y1 - b + r.uniform(-4, 4)) * s) for a, b in P], fill=240, width=8 * s, joint='curve')
    out = im.convert('RGB'); out.paste((14, 13, 16), (0, 0), lay.resize(im.size, Image.LANCZOS)); return out
def photocopy(im): g = np.asarray(im.convert('L'), np.float32); g = np.clip((g - 26) * 1.75, 0, 255); n = np.random.default_rng(6).normal(0, 13, g.shape); y = np.arange(g.shape[0])[:, None]; g = np.clip(g + n + 10 * np.sin(y / 23) + 16, 0, 246); return Image.fromarray(g.astype(np.uint8)).convert('RGB')
class1 = lambda im: chalk(im, [(152, 132), (400, 138), (400, 214), (152, 214)], [('다시, 여기서.', 90, 118)], size=(820, 250))
def gymman(im): return stand(patch(im, (.68, .27, .75, .38), -.1), 84, 330, 196, 'coach', 1.4, .8, (1, .93, .85))
album = lambda im: tone(im.filter(ImageFilter.GaussianBlur(1.1)), (255, 226, 190), .3, .1, 1.0, .85)   # 앨범에 끼워 둔 사진
def labgirl(im): o = im.copy(); im = stand(im, 452, 262, 178, 'girl', 2.4, .62); m = Image.new('L', im.size, 0); ImageDraw.Draw(m).rectangle([330, 170, 600, 360], fill=255); im.paste(o, (0, 0), m.filter(ImageFilter.GaussianBlur(1))); return im   # 실험대 뒤 창가

def meet(im):   # 불 꺼진 복도 끝 문틈으로만 새는 불빛
    im = patch(patch(im, (.46, .48, .57, .7), .1), (.42, .4, .49, .52), .07)
    a = np.asarray(im, np.float32) * .42; h, w = a.shape[:2]; yy, xx = np.mgrid[0:h, 0:w]; g = np.exp(-((xx - w * .5) / (w * .05)) ** 2 - ((yy - h * .6) / (h * .13)) ** 2) * 105 + np.exp(-((xx - w * .5) / (w * .16)) ** 2 - ((yy - h * .74) / (h * .07)) ** 2) * 55; return Image.fromarray(np.clip(a + g[..., None] * np.array([1, .82, .5]), 0, 255).astype(np.uint8))
PICK = {
    'old_class': ('r1_0', (.0, .06, .94, 1), 1.0), 'old_office': ('r1_8', (.12, .04, .86, .76), 1.0), 'v_lab': ('s2_0', (.06, .2, .86, 1), 1.0),
    'v_corridor': ('v562s_4', (.18, .15, .75, .72), 1.5, lambda im: patch(patch(im, (.49, .56, .56, .72), .05), (.43, .5, .5, .6), 0, -.09)),
    'gym_full': ('v562g_1', (.13, .24, .80, .91), 1.0, lambda im: patch(im, (.46, .22, .52, .33), .08)), 'gym_stage': ('v562g_3', (.09, .27, .79, .97), 1.0, lambda im: patch(im, (.63, .28, .72, .42), -.1)), 'aud_hall': ('v563a_3', (.12, .08, .82, .78), 1.05),
    'cafe_hall': ('cf1_2', (.0, .12, .9, 1), 1.0), 'pool_locker': ('v562p_5', (.12, .08, .78, .74), 1.0, lambda im: patch(patch(im, (.64, .59, .70, .70), 0, -.1), (-.02, -.03, .12, .08), .14, .04)),
    # 새로 꾸민 방 · 바깥: 게임 배치표를 블렌더로 렌더한 사진 (ph_*)
    'v_music': ('ph_music', (0, 0, 1, 1), 1.0), 'v_library': ('ph_library', (0, 0, 1, 1), 1.0), 'v_art': ('ph_art', (0, 0, 1, 1), 1.0), 'v_computer': ('ph_computer', (0, 0, 1, 1), 1.0), 'v_nurse': ('ph_nurse', (.27, .03, 1, .76), 1.1),
    'v_toilet': ('ph_toilet', (0, 0, 1, 1), 1.0), 'v_roof': ('ph_roof', (0, 0, 1, 1), 1.0), 'annex_ext': ('ph_annex', (0, 0, 1, 1), 1.0),
    'photo_haneul': ('ph_piano', (.02, .02, .86, .86), 1.2, album),
    'photo_class': ('r1_0', (.22, .2, .74, .72), 1.1, class1), 'copy_class': ('r1_3', (.16, .2, .8, .84), 1.0, lambda im: scribble(photocopy(im), ((250, 176), (330, 246)))),
    'photo_gym': ('v562g_1', (.05, .24, .62, .81), .8, gymman), 'photo_meet': ('v562s_4', (.2, .2, .74, .74), 1.0, meet), 'photo_lab': ('s2_0', (.16, .2, .84, .88), .95, labgirl),
}
def make(n, src):
    s, box, gain, extra = (*PICK[n], None)[:4]; im = Image.open(os.path.join(src, s + '.png')).convert('RGB'); im = fit(crop(im, *box), W, H); im = level(im); im = extra(im) if extra else im; save(grade(im, gain), n)
if __name__ == '__main__':
    src = sys.argv[1]; [make(n, src) for n in (sys.argv[2:] or PICK)]
