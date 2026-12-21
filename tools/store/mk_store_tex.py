# 학우매점 텍스처 생성기 — 라벨 아틀라스 · 안내문 · 외상 장부 · 달력 · 가격판 · 간판 · POS (PIL · OFL 글꼴 · 상표 없는 가상 상품명)
#   날짜 · 연도 · 안내문 문구는 store_text.json 에서 바꾼다 (시나리오 연표가 바뀌면 거기만 고치고 다시 굽기)
#   다시 굽기: python tools/store/mk_store_tex.py && python tools/store/mk_atlas.py   → assets/models/store/{labels,print}_*.webp
#   아틀라스 칸 배치(rects.json)는 GLB 의 UV 와 맞물려 있으니 칸 크기 · 위치는 바꾸지 말 것
import os, random, math, json, calendar
from PIL import Image, ImageDraw, ImageFont, ImageFilter
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build'); os.makedirs(D, exist_ok=True)
CFG = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'store_text.json'), encoding='utf-8'))
FD = 'C:/Windows/Fonts/'
import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from ofl import F   # v2: OFL 글꼴 (Noto · 나눔 · 동해독도)
BOLD, REG, HAND, HEAD, GOTH = 'malgunbd.ttf', 'malgun.ttf', 'H2PORM.TTF', 'H2HDRM.TTF', 'H2GTRE.TTF'
random.seed(7)
def hexc(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def mix(a, b, t): return tuple(int(a[i] * (1 - t) + b[i] * t) for i in range(3))
def ctext(d, xy, s, font, fill, anchor='mm', **k): d.text(xy, s, font=font, fill=fill, anchor=anchor, **k)
def fit(d, s, fname, maxw, size):
    while size > 8:
        f = F(fname, size)
        if d.textlength(s, font=f) <= maxw: return f
        size -= 2
    return F(fname, size)
def age(im, amt=.18, seed=0):   # 바랜 · 얼룩
    r = random.Random(seed); w, h = im.size; ov = Image.new('RGBA', im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    for _ in range(int(w * h / 9000)):
        x, y, rr = r.randrange(w), r.randrange(h), r.randrange(4, 40)
        d.ellipse((x - rr, y - rr, x + rr, y + rr), fill=(90, 70, 40, r.randrange(6, 22)))
    ov = ov.filter(ImageFilter.GaussianBlur(6)); im = im.convert('RGBA'); im.alpha_composite(ov)
    fade = Image.new('RGBA', im.size, (236, 228, 205, int(255 * amt))); im.alpha_composite(fade); return im.convert('RGB')

S = int(CFG.get('labels_scale', 2))   # 라벨 아틀라스 배율: 칸 좌표는 256px 기준으로 쓰고 실제로는 256·S 로 그린다 (S=2 → 4096²)
class SD:
    def __init__(self, d, s): self.d, self.s = d, s
    def _p(self, v):
        if isinstance(v, (int, float)): return v * self.s
        return type(v)(self._p(x) for x in v) if isinstance(v, (list, tuple)) else v
    def _k(self, k):
        for n in ('width', 'radius', 'stroke_width'):
            if n in k and k[n]: k[n] = k[n] * self.s
        if 'font' in k: k['font'] = self._f(k['font'])
        return k
    def _f(self, f): return MF(f.fam, f.wt, f.size * self.s) if isinstance(f, MF) else f
    def line(self, xy, fill=None, width=1, **k): return self.d.line(self._p(xy), fill=fill, width=max(1, int(width * self.s)), **k)
    def rectangle(self, xy, *a, **k): return self.d.rectangle(self._p(xy), *a, **self._k(k))
    def ellipse(self, xy, *a, **k): return self.d.ellipse(self._p(xy), *a, **self._k(k))
    def polygon(self, xy, *a, **k): return self.d.polygon(self._p(xy), *a, **self._k(k))
    def arc(self, xy, *a, **k): return self.d.arc(self._p(xy), *a, **self._k(k))
    def rounded_rectangle(self, xy, radius=0, *a, **k): return self.d.rounded_rectangle(self._p(xy), radius * self.s, *a, **self._k(k))
    def text(self, xy, s, *a, **k): return self.d.text(self._p(xy), s, *a, **self._k(k))
    def textlength(self, s, font=None, *a, **k): return self.d.textlength(s, font=self._f(font), *a, **k) / self.s
from ofl import MF
C = 256; A = Image.new('RGB', (C * 8 * S, C * 8 * S), (128, 128, 128)); ad = SD(ImageDraw.Draw(A), S)
def cell(i): return (i % 8) * C, (i // 8) * C
PKG = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src', 'pkg')   # 포장 사진 (Flow 시안 · 글자 없음) — 있으면 그 칸은 사진 위에 상품명만 얹는다
def photo(i):
    f = os.path.join(PKG, 'pk_%02d.webp' % i)
    if not os.path.exists(f): return False
    x0, y0 = cell(i); A.paste(Image.open(f).convert('RGB').resize((C * S, C * S), Image.LANCZOS), (x0 * S, y0 * S)); return True
def bag(i, name, bg, fg, sub, shape):
    x0, y0 = cell(i); b = hexc(bg); d = ad
    if photo(i):
        d.ellipse((x0 + 22, y0 + 34, x0 + C - 22, y0 + 114), fill=(255, 255, 255), outline=hexc(fg), width=4)
        ctext(d, (x0 + 128, y0 + 74), name, fit(d, name, HEAD, 190, 40), hexc(fg))
        d.rounded_rectangle((x0 + 166, y0 + 206, x0 + 240, y0 + 230), 6, fill=(255, 255, 255)); ctext(d, (x0 + 203, y0 + 218), sub, F(BOLD, 15), hexc(fg)); return
    for y in range(C): d.line((x0, y0 + y, x0 + C, y0 + y), fill=mix(b, (0, 0, 0), .35 * y / C) if y > C * .5 else mix((255, 255, 255), b, min(1, .82 + y / C)))
    d.rectangle((x0, y0, x0 + C, y0 + 18), fill=mix(b, (0, 0, 0), .3)); d.rectangle((x0, y0 + C - 18, x0 + C, y0 + C), fill=mix(b, (0, 0, 0), .3))
    for k in range(0, C, 6): d.line((x0 + k, y0, x0 + k, y0 + 18), fill=mix(b, (0, 0, 0), .45)); d.line((x0 + k, y0 + C - 18, x0 + k, y0 + C), fill=mix(b, (0, 0, 0), .45))
    # 그림 (과자 모양 추상)
    cx, cy = x0 + 128, y0 + 168
    if shape == 'chip': [d.ellipse((cx - 50 + k * 22, cy - 22 + (k % 2) * 10, cx - 4 + k * 22, cy + 18 + (k % 2) * 10), fill=(232, 190, 90), outline=(180, 130, 40)) for k in range(4)]
    elif shape == 'stick': [d.rounded_rectangle((cx - 60 + k * 18, cy - 40, cx - 50 + k * 18, cy + 34), 4, fill=(214, 160, 80), outline=(150, 100, 40)) for k in range(7)]
    elif shape == 'ball': [d.ellipse((cx - 56 + (k % 4) * 30, cy - 34 + (k // 4) * 30, cx - 30 + (k % 4) * 30, cy - 8 + (k // 4) * 30), fill=mix(b, (255, 220, 150), .55), outline=(120, 80, 40)) for k in range(8)]
    elif shape == 'ring': [d.ellipse((cx - 60 + k * 36, cy - 26, cx - 20 + k * 36, cy + 14), outline=(230, 200, 120), width=9) for k in range(3)]
    else: d.ellipse((cx - 64, cy - 30, cx + 64, cy + 36), fill=(240, 220, 170), outline=(160, 120, 60), width=3)
    d.ellipse((x0 + 22, y0 + 38, x0 + C - 22, y0 + 118), fill=(255, 255, 255)); d.ellipse((x0 + 26, y0 + 42, x0 + C - 26, y0 + 114), outline=hexc(fg), width=3)
    ctext(d, (x0 + 128, y0 + 78), name, fit(d, name, HEAD, 190, 40), hexc(fg))
    d.rounded_rectangle((x0 + 160, y0 + 212, x0 + 238, y0 + 236), 6, fill=(255, 255, 255)); ctext(d, (x0 + 199, y0 + 224), sub, F(BOLD, 15), hexc(fg))
    d.polygon([(x0 + 14, y0 + 200), (x0 + 70, y0 + 200), (x0 + 42, y0 + 238)], fill=(255, 230, 0)); ctext(d, (x0 + 42, y0 + 212), '맛', F(BOLD, 16), (200, 0, 0))
SN = [('바삭새우칩', '#c8241c', '#c8241c', '90g', 'chip'), ('왕감자칩', '#e0a818', '#7a3a00', '66g', 'chip'), ('꽈배기 한판', '#e06a18', '#8a2a00', '80g', 'stick'), ('옥수수콘콘', '#f0c020', '#2a6a20', '72g', 'ball'),
      ('군고구마칩', '#6a2a8a', '#5a1a7a', '83g', 'chip'), ('오징어볼', '#1a4aa8', '#1a3a8a', '60g', 'ball'), ('매콤떡볶이칩', '#d83a10', '#a01000', '110g', 'stick'), ('초코쿠키볼', '#5a2a14', '#4a1a08', '46g', 'ball'),
      ('버터와플', '#e8d8a0', '#8a5a10', '12개입', 'disc'), ('양파칩칩', '#2a8a3a', '#1a6a2a', '84g', 'ring'), ('쌀튀밥과자', '#e8ecd8', '#3a7a2a', '120g', 'disc'), ('카라멜팝콘', '#b86a18', '#7a3a08', '74g', 'ball'),
      ('치즈볼볼', '#f08a10', '#c04a00', '55g', 'ball'), ('김맛스낵', '#1e4a2a', '#123a1a', '40g', 'chip'), ('별사탕콘', '#e85a9a', '#b01a5a', '70g', 'ball'), ('참깨스틱', '#d8c090', '#6a4a20', '75g', 'stick')]
for i, s in enumerate(SN): bag(i, *s)
def wrap(i, name, bg, fg, sub, kind):   # 캔 · 병 라벨 (가로로 감김)
    if photo(i):
        x0, y0 = cell(i); d = ad; dk = mix(hexc(bg), (0, 0, 0), .55)
        for off in (0, 128): ctext(d, (x0 + 64 + off, y0 + 112), name, fit(d, name, HEAD, 118, 34), (255, 255, 255), stroke_width=3, stroke_fill=dk)
        for off in (0, 128): ctext(d, (x0 + 64 + off, y0 + 168), sub, F(BOLD, 17), (255, 255, 255), stroke_width=2, stroke_fill=dk)
        return
    x0, y0 = cell(i); b = hexc(bg); d = ad; d.rectangle((x0, y0, x0 + C, y0 + C), fill=b)
    for k in range(0, C, 4): d.line((x0 + k, y0, x0 + k, y0 + C), fill=mix(b, (255, 255, 255), .12 * (1 + math.sin(k / 18))))
    d.rectangle((x0, y0 + 30, x0 + C, y0 + 40), fill=(255, 255, 255)); d.rectangle((x0, y0 + C - 40, x0 + C, y0 + C - 30), fill=(255, 255, 255))
    for off in (0, 128): ctext(d, (x0 + 64 + off, y0 + 120), name, fit(d, name, HEAD, 118, 34), hexc(fg) if fg != bg else (255, 255, 255), stroke_width=1 if fg != bg else 0, stroke_fill=(255, 255, 255))
    for off in (0, 128): ctext(d, (x0 + 64 + off, y0 + 175), sub, F(BOLD, 16), (255, 255, 255))
CANS = [('톡 콜라', '#b8101e', '#b8101e', '250ml'), ('맑은사이다', '#1e7a34', '#1e7a34', '250ml'), ('아침식혜', '#d8a020', '#6a3a00', '238ml'), ('이온워터', '#1a5ac8', '#1a5ac8', '500ml'),
        ('포도알알', '#5a1a6a', '#5a1a6a', '238ml'), ('캔커피 블랙', '#2a1a10', '#2a1a10', '175ml'), ('오렌지100', '#e87810', '#e87810', '340ml'), ('맑은샘 생수', '#a8d0e8', '#1a4a8a', '500ml')]
for i, s in enumerate(CANS): wrap(16 + i, *s, 'can')
def plain(i, bg, lines, fg='#202020', font=BOLD, sizes=None, border=None):
    x0, y0 = cell(i); d = ad; d.rectangle((x0, y0, x0 + C, y0 + C), fill=hexc(bg))
    if border: d.rectangle((x0 + 6, y0 + 6, x0 + C - 6, y0 + C - 6), outline=hexc(border), width=6)
    n = len(lines); sizes = sizes or [40] * n
    for k, s in enumerate(lines): ctext(d, (x0 + 128, y0 + 128 + (k - (n - 1) / 2) * 62), s, fit(d, s, font, 224, sizes[k]), hexc(fg))
def cup(i, name, bg, fg):
    if photo(i):
        x0, y0 = cell(i); d = ad
        for off in (0, 128): ctext(d, (x0 + 64 + off, y0 + 74), name, fit(d, name, HEAD, 118, 36), hexc(fg), stroke_width=3, stroke_fill=(255, 255, 255))
        return
    x0, y0 = cell(i); d = ad; b = hexc(bg); d.rectangle((x0, y0, x0 + C, y0 + C), fill=b)
    d.rectangle((x0, y0 + 150, x0 + C, y0 + C), fill=(250, 246, 236)); [d.ellipse((x0 + 20 + k * 60, y0 + 170, x0 + 70 + k * 60, y0 + 230), fill=(200, 120, 40)) for k in range(4)]
    for off in (0, 128): ctext(d, (x0 + 64 + off, y0 + 80), name, fit(d, name, HEAD, 118, 36), hexc(fg), stroke_width=3, stroke_fill=(255, 255, 255))
for k, s in enumerate([('얼큰사발', '#b81010', '#b81010'), ('해물짬뽕컵', '#e06010', '#a02000'), ('짜장컵', '#1a1a1a', '#1a1a1a'), ('김치큰사발', '#2a6a2a', '#b81010')]): cup(24 + k, *s)
def carton(i, name, bg, fg):
    if photo(i):
        x0, y0 = cell(i); d = ad; ctext(d, (x0 + 128, y0 + 62), name, fit(d, name, HEAD, 230, 40), hexc(fg)); ctext(d, (x0 + 128, y0 + 238), '200ml · 가공유', F(BOLD, 15), (255, 255, 255), stroke_width=2, stroke_fill=(60, 40, 20)); return
    x0, y0 = cell(i); d = ad; b = hexc(bg); d.rectangle((x0, y0, x0 + C, y0 + C), fill=(250, 248, 240)); d.rectangle((x0, y0 + 120, x0 + C, y0 + C), fill=b)
    d.ellipse((x0 + 70, y0 + 130, x0 + 186, y0 + 230), fill=mix(b, (255, 255, 255), .5)); ctext(d, (x0 + 128, y0 + 70), name, fit(d, name, HEAD, 230, 40), hexc(fg)); ctext(d, (x0 + 128, y0 + 236), '200ml · 가공유', F(BOLD, 15), (60, 40, 20))
carton(28, '바나나 우유', '#f0c828', '#6a4a00'); carton(29, '딸기맛 우유', '#f08aa8', '#a01a4a'); carton(30, '커피 우유', '#8a5a30', '#4a2a10')
x0, y0 = cell(31)
if photo(31): ctext(ad, (x0 + 128, y0 + 78), '호빵', F(HEAD, 100), (255, 240, 200), stroke_width=3, stroke_fill=(120, 10, 10)); ctext(ad, (x0 + 128, y0 + 146), '단팥 · 야채 · 피자', F(BOLD, 22), (255, 228, 170), stroke_width=2, stroke_fill=(120, 10, 10))
else: ad.rectangle((x0, y0, x0 + C, y0 + C), fill=(178, 22, 22)); ctext(ad, (x0 + 128, y0 + 110), '호빵', F(HEAD, 110), (255, 240, 200)); ctext(ad, (x0 + 128, y0 + 205), '단팥 · 야채 · 피자', F(BOLD, 22), (255, 220, 160))
plain(32, '#b89a68', ['컵라면 24입', '취급주의 ▲'], '#3a2410', HEAD, [40, 28]); plain(33, '#c8ae7a', ['생수 2L × 6', '맑은샘'], '#1a3a6a', HEAD, [40, 30]); plain(34, '#a88a58', ['과자 BOX', '바삭새우칩 20입'], '#5a1a10', HEAD, [44, 24]); plain(35, '#e8c020', ['공병 수거', '한빛음료'], '#3a2a00', HEAD, [44, 28])
x0, y0 = cell(36); ad.rectangle((x0, y0, x0 + C, y0 + C), fill=(255, 255, 255)); ad.ellipse((x0 + 8, y0 + 8, x0 + C - 8, y0 + C - 8), fill=(220, 30, 30)); ctext(ad, (x0 + 128, y0 + 100), '유통기한', F(BOLD, 44), (255, 255, 255)); ctext(ad, (x0 + 128, y0 + 160), '경과', F(BOLD, 56), (255, 255, 255))
x0, y0 = cell(37); ad.rectangle((x0, y0, x0 + C, y0 + C), fill=(255, 250, 200)); ad.rectangle((x0 + 14, y0 + 60, x0 + C - 14, y0 + C - 60), outline=(200, 20, 20), width=10); ctext(ad, (x0 + 128, y0 + 128), '폐 기', F(HEAD, 74), (200, 20, 20))
plain(38, '#fff8d0', ['700원'], '#c01010', HEAD, [80], '#e0a000'); plain(39, '#f0f0e8', ['국물 버리는 곳', '▼'], '#2a2a2a', BOLD, [34, 40], '#c01010')
x0, y0 = cell(40); ad.rectangle((x0, y0, x0 + C, y0 + C), fill=(235, 232, 220)); ad.rectangle((x0 + 20, y0 + 40, x0 + C - 20, y0 + 150), fill=(255, 255, 255)); ctext(ad, (x0 + 128, y0 + 95), 'C-60  NORMAL', F(BOLD, 24), (40, 40, 40)); ad.line((x0 + 30, y0 + 125, x0 + C - 30, y0 + 125), fill=(60, 60, 200), width=2)
plain(41, '#2a3a5a', ['외 상 장 부', CFG['ledger_cover']], '#e8e0c8', HEAD, [42, 34]); plain(42, '#f4efe0', ['위생 젓가락', '일회용'], '#8a1a1a', BOLD, [36, 24]); plain(43, '#f0f0f0', ['온 수', '뜨거움 주의'], '#c01010', HEAD, [64, 24])
plain(44, '#fffbe0', ['사용 후', '문 닫아 주세요'], '#202020', HAND, [38, 32]); plain(45, '#f4f4f0', ['관계자 외', '출입금지'], '#b01010', HEAD, [44, 44], '#b01010'); plain(46, '#d8d0b8', ['반품', '한빛식품'], '#3a2a1a', HEAD, [50, 26]); plain(47, '#1a1a1a', ['  ', '  '], '#1a1a1a')
# 48~55: 사탕 포장 · 영수증 · 컵 · 스티커
for k, c in enumerate(['#e8202a', '#f0c010', '#2aa040', '#2a6ae0', '#e060b0', '#f08020']):
    x0, y0 = cell(48 + k); b = hexc(c); ad.rectangle((x0, y0, x0 + C, y0 + C), fill=b)
    for s in range(-C, C, 40): ad.line((x0 + s, y0, x0 + s + C, y0 + C), fill=(255, 255, 255), width=12)
x0, y0 = cell(54); ad.rectangle((x0, y0, x0 + C, y0 + C), fill=(246, 244, 236))
for k in range(10): ad.text((x0 + 16, y0 + 12 + k * 23), ['학우매점', CFG['receipt_time'], '--------------', '컵라면       600', '막대사탕     100', '--------------', '합계         700', '받은돈     1,000', '거스름돈     300', '감사합니다'][k], font=F('CODE', 18), fill=(50, 50, 60))
plain(55, '#fff6c8', ['새우칩', '1,000원'], '#1a2a8a', 'H2PORM.TTF', [56, 64], '#d0a020')   # 손글씨 가격표
x0, y0 = cell(47); ad.rectangle((x0, y0, x0 + C, y0 + C), fill=(240, 240, 232)); ctext(ad, (x0 + 128, y0 + 128), '7', F(BOLD, 200), (190, 20, 20))   # 떨어진 자석 글자
plain(56, '#fff6c8', ['초코쿠키볼', '800원'], '#c01010', 'H2PORM.TTF', [52, 64], '#d0a020'); plain(57, '#fff6c8', ['컵라면', '600원'], '#1a2a8a', 'H2PORM.TTF', [60, 64], '#d0a020')
x0, y0 = cell(58); ad.rectangle((x0, y0, x0 + C, y0 + C), fill=(210, 160, 90)); ad.rectangle((x0, y0 + 108, x0 + C, y0 + 148), fill=(200, 190, 160))   # 골판지 + 테이프 띠
x0, y0 = cell(59); ad.rectangle((x0, y0, x0 + C, y0 + C), fill=(250, 250, 250)); ad.rectangle((x0, y0 + 150, x0 + C, y0 + C), fill=(240, 200, 40)); ctext(ad, (x0 + 128, y0 + 80), '바나나 우유', F(BOLD, 40), (110, 80, 0)); ctext(ad, (x0 + 128, y0 + 200), '200ml · 가공유', F(BOLD, 22), (90, 60, 0))
A.save(D + '/labels.png')

# 안내문 (축제 당일 야간 연장 영업 · 누렇게 바랜 종이 · 진한 붉은 매직 · 바깥 면 테이프 · 문구는 store_text.json)
im = Image.new('RGB', (600, 848), (236, 222, 176)); d = ImageDraw.Draw(im)
d.rectangle((24, 24, 576, 824), outline=(170, 20, 20), width=6)
ctext(d, (300, 100), '알  림', F('DOKDO', 84), (20, 30, 100))
N = CFG['notice']; ctext(d, (300, 250), N['head1'], F('DOKDO', 104), (165, 8, 8)); ctext(d, (300, 370), N['head2'], F('DOKDO', 88), (165, 8, 8))
ctext(d, (300, 172), N.get('date_line', ''), fit(d, N.get('date_line', ''), 'H2PORM.TTF', 520, 44), (20, 30, 100)) if N.get('date_line') else None
ctext(d, (300, 490), N['body1'], F('H2PORM.TTF', 50), (25, 25, 25)); ctext(d, (300, 556), N['body2'], F('H2PORM.TTF', 40), (25, 25, 25))
ctext(d, (300, 740), '- 학 우 매 점 -', F('DOKDO', 50), (20, 30, 100))
im = age(im, .2, 3)
tp = ImageDraw.Draw(im, 'RGBA'); [tp.rectangle(r, fill=(225, 215, 160, 210)) for r in [(0, 0, 96, 38), (504, 0, 600, 38), (0, 810, 96, 848), (504, 810, 600, 848)]]
P2 = CFG.get('notice2')   # 나중에 덧붙인 흰 쪽지 (아래쪽을 비스듬히 덮음 · 테이프 네 귀)
if P2:
    sh = Image.new('RGB', (420, 250), (250, 249, 244)); sd = ImageDraw.Draw(sh); sd.rectangle((8, 8, 411, 241), outline=(40, 40, 40), width=3)
    ctext(sd, (210, 62), P2['head'], fit(sd, P2['head'], BOLD, 380, 46), (20, 20, 20))
    for k, t in enumerate(P2.get('lines', [])): ctext(sd, (210, 130 + k * 44), t, fit(sd, t, BOLD, 380, 30), (40, 40, 40))
    sh = age(sh, .06, 21).convert('RGBA').rotate(-4, expand=True, resample=Image.BICUBIC); im = im.convert('RGBA'); im.alpha_composite(sh, (100, 560))
    tp = ImageDraw.Draw(im, 'RGBA'); [tp.rectangle(r, fill=(232, 226, 200, 200)) for r in [(96, 560, 170, 590), (440, 545, 514, 575), (110, 800, 184, 830), (455, 785, 529, 815)]]
    im = im.convert('RGB')
im.save(D + '/notice.png')

# 외상 장부 (김민수 줄 없음 · 마지막 줄 윤하늘에 여러 겹 붉은 동그라미 · 줄 문구는 아직 그대로)
W, H = 1200, 800; im = Image.new('RGB', (W, H), (222, 206, 164)); d = ImageDraw.Draw(im)
for p in (0, 1):
    x0 = p * W // 2; d.rectangle((x0 + 20, 20, x0 + W // 2 - 20, H - 20), fill=(236, 224, 186))
    for k in range(17): y = 100 + k * 40; d.line((x0 + 30, y, x0 + W // 2 - 30, y), fill=(150, 170, 200), width=2)
    for xx in (96, 262, 410, 478): d.line((x0 + xx, 60, x0 + xx, H - 40), fill=(220, 120, 120), width=2)
    for xx, t in zip((34, 104, 272, 418, 486), ('날짜', '이름', '품목', '금액', '비고')): d.text((x0 + xx, 62), t, font=F(BOLD, 24), fill=(120, 60, 60))
d.line((W // 2, 0, W // 2, H), fill=(150, 130, 90), width=6)
rows = [('10/5', '3-2 박진수', '컵라면', '600', '갚음'), ('10/6', '2-4 이수경', '빵, 우유', '900', '갚음'), ('10/6', '3-7 정태호', '호빵 2', '800', ''), ('10/7', '1-3 김영미', '사이다', '500', '갚음'),
        ('10/8', '3-2 박진수', '컵라면', '600', ''), ('10/9', '2-1 최은정', '과자', '500', '갚음'), ('10/9', '3-5 한상우', '식혜', '500', ''), ('10/10', '3-7 정태호', '컵라면', '600', ''),
        ('10/11', '2-6 오세훈', '빵', '500', '갚음'), ('10/12', '3-1 서동민', '캔커피', '500', ''), ('10/12', '3-3 강현우', '컵라면 2', '1200', ''), ('10/12', '3-4 문지영', '호빵', '400', '')]
r = random.Random(4)
def row_at(x0, y, row, col, sz=30):
    for j, (xx, t) in enumerate(zip((30, 102, 268, 414, 484), row)): d.text((x0 + xx + r.randint(-1, 1), y + r.randint(-2, 2) + (2 if j == 0 else 0)), t, font=F('H2PORM.TTF', sz - 6 if j == 0 else sz), fill=col)
for k, row in enumerate(rows[:9]):
    y = 104 + k * 40; col = (30, 40, 120) if k % 3 else (20, 20, 20); row_at(0, y, row, col)
    if row[4] == '갚음': d.line((102, y + 17, 476, y + 15), fill=(30, 40, 120), width=2)
x0 = W // 2
for k, row in enumerate(rows[9:]): row_at(x0, 104 + k * 40, row, (30, 40, 120) if k % 2 else (20, 20, 20))
LL = CFG['ledger_last']; row_at(x0, 224, tuple(LL['row']), (15, 15, 15), 33)
d.text((x0 + 104, 266), LL['note'], font=F('H2PORM.TTF', 36), fill=(15, 15, 15))
for k in range(5):   # 여러 겹 붉은 동그라미 (못 지운 흔적)
    e = r.uniform(-8, 8); d.ellipse((x0 + 84 + e, 212 + e * .5 - k * 2, x0 + 520 - e, 310 + k * 3), outline=(175 - k * 8, 25, 25), width=3)
im = age(im, .1, 9); im.save(D + '/ledger.png')

# 달력 (store_text.json 의 calendar: 연 · 월 · 지운 날 · 붉은 날 · 동그라미 · 약국 판촉 달력)
K = CFG['calendar']; Y, M = K['year'], K['month']; first, ndays = calendar.monthrange(Y, M); first = (first + 1) % 7   # 일요일 = 0
MN = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'][M - 1]
im = Image.new('RGB', (600, 900), (246, 242, 230)); d = ImageDraw.Draw(im)
for y in range(0, 330): d.line((0, y, 600, y), fill=mix((120, 150, 190), (230, 190, 150), y / 330))
d.polygon([(0, 330), (130, 170), (250, 280), (400, 130), (600, 300), (600, 330)], fill=(70, 96, 74)); d.polygon([(0, 330), (220, 240), (600, 330)], fill=(46, 70, 52))
for k in range(9): d.ellipse((380 + k * 22, 250 - k * 6, 400 + k * 22, 270 - k * 6), fill=(196, 70, 40))   # 단풍
ctext(d, (300, 380), '%d   %d   %s' % (Y, M, MN), F('SERIF', 44), (30, 30, 30))
for k, c in enumerate('일월화수목금토'): ctext(d, (60 + k * 80, 440), c, F(BOLD, 26), (200, 30, 30) if k == 0 else (30, 60, 160) if k == 6 else (40, 40, 40))
rows = (first + ndays + 6) // 7; rh = 66 if rows <= 5 else 56
for dd in range(1, ndays + 1):
    idx = dd - 1 + first; row, colm = idx // 7, idx % 7; x, y = 60 + colm * 80, 500 + row * rh
    ctext(d, (x, y), str(dd), F(BOLD, 34), (200, 30, 30) if colm == 0 or dd in K.get('red', []) else (30, 60, 160) if colm == 6 else (40, 40, 40))
    if dd <= K.get('crossed_through', 0): d.line((x - 26, y - 22, x + 26, y + 22), fill=(60, 60, 60), width=3)
    if dd == K.get('circle_day'):
        d.ellipse((x - 34, y - 30, x + 34, y + 30), outline=(200, 20, 20), width=4)
        if K.get('circle_label'): ctext(d, (x, y + 40), K['circle_label'], F('H2PORM.TTF', 24), (200, 20, 20))
for nt in K.get('notes', []):   # 손글씨 메모: 그 날 아래 + 화살표
    idx = nt['day'] - 1 + first; row, colm = idx // 7, idx % 7; x, y = 60 + colm * 80, 500 + row * rh
    ctext(d, (x + 14, y + 38), nt['label'], F('H2PORM.TTF', 26), (200, 20, 20)); d.line((x + 52, y + 38, 580, y + 38), fill=(200, 20, 20), width=3); d.polygon([(580, y + 31), (594, y + 38), (580, y + 45)], fill=(200, 20, 20))
d.rectangle((0, 840, 600, 900), fill=(30, 90, 60)); ctext(d, (300, 870), K.get('footer', ''), F(BOLD, 26), (240, 240, 230))
im = age(im, .14, 11); im.save(D + '/calendar.png')

# 가격판 (자석 글자 · 「바나나우유 700」의 7 이 떨어짐)
im = Image.new('RGB', (1024, 560), (238, 236, 226)); d = ImageDraw.Draw(im); d.rectangle((0, 0, 1023, 559), outline=(60, 60, 60), width=16)
ctext(d, (512, 70), '가 격 표', F(BOLD, 60), (20, 60, 140))
items = [('컵라면', '600'), ('삼각김밥', '700'), ('호빵', '400'), ('바나나우유', ' 00'), ('캔음료', '500'), ('과자', '500~1,000'), ('막대사탕', '100'), ('아이스크림', '300~500')]
for k, (a, b) in enumerate(items):
    x = 70 + (k // 4) * 460; y = 160 + (k % 4) * 92; d.text((x, y), a, font=F(BOLD, 44), fill=(30, 30, 30)); d.text((x + 260 + (k < 4) * 40, y + 2), b, font=fit(d, b, BOLD, 1000 - x - 260, 44), fill=(190, 20, 20))   # 게임판: 오른쪽 값이 판 밖으로 잘리던 것
d.rectangle((370, 432, 396, 486), outline=(200, 196, 180), width=2)   # 떨어진 7 자리 자국
im = age(im, .14, 13); im.save(D + '/menu.png')

# 간판 (누렇게 변색된 아크릴 · 아래쪽 빗물 자국 · 「매」 한 획 탈락 · 전화번호)
im = Image.new('RGB', (2048, 400), (226, 214, 176)); d = ImageDraw.Draw(im)
for i, ch in enumerate('학우매점'): ctext(d, (1024 + (i - 1.5) * 470, 175), ch, F('SERIF', 210), (40, 58, 108))
d.rectangle((1259 + 38, 175 - 108, 1259 + 80, 175 - 30), fill=(226, 214, 176))   # 「매」 오른쪽 획 윗부분 탈락
ctext(d, (1024, 340), '서린고등학교 학생복지회   ☎ 02-012-3407', F(BOLD, 34), (80, 84, 96))
r = random.Random(5); ov = Image.new('RGBA', im.size, (0, 0, 0, 0)); od = ImageDraw.Draw(ov)
for _ in range(110):
    x = r.randrange(2048); w = r.randrange(4, 20); y0 = r.randrange(150, 300); od.rectangle((x, y0, x + w, 400), fill=(80, 64, 36, r.randrange(20, 60)))
for _ in range(30): x = r.randrange(2048); od.ellipse((x, 360, x + r.randrange(40, 140), 420), fill=(60, 50, 30, 50))
ov = ov.filter(ImageFilter.GaussianBlur(6)); im = im.convert('RGBA'); im.alpha_composite(ov); im = age(im.convert('RGB'), .22, 15); im.save(D + '/sign.png')
im = Image.new('RGB', (512, 256), (240, 236, 222)); d = ImageDraw.Draw(im); d.rectangle((0, 0, 511, 255), outline=(40, 60, 110), width=10)
ctext(d, (256, 70), '운 영 시 간', F(BOLD, 44), (40, 60, 110)); ctext(d, (256, 140), '평일 08:00 ~ 18:00', F(BOLD, 36), (30, 30, 30)); ctext(d, (256, 200), '토요일 08:00 ~ 13:00', F(BOLD, 30), (30, 30, 30))
age(im, .18, 17).save(D + '/hours.png')
# POS 화면 (파란 도스풍 · 나눔고딕코딩 · 발광용)
im = Image.new('RGB', (320, 240), (8, 26, 120)); d = ImageDraw.Draw(im)
for k, t in enumerate(['학우매점 POS v2.1', '────────────────', '바나나우유   1   700', '', '외상: 3-2 윤하늘', '합계             700', '', '[F1]현금 [F2]외상']): d.text((10, 8 + k * 27), t, font=F('CODEB' if k in (0, 5) else 'CODE', 19), fill=(220, 230, 255) if k != 5 else (255, 240, 120))
d.rectangle((0, 0, 319, 239), outline=(40, 60, 160), width=3); im.save(D + '/pos.png')
# 위생 포스터
im = Image.new('RGB', (512, 724), (220, 236, 214)); d = ImageDraw.Draw(im); d.rectangle((0, 0, 512, 160), fill=(40, 120, 70))
ctext(d, (256, 80), '바른 먹거리', F(BOLD, 64), (255, 255, 255)); ctext(d, (256, 250), '불량식품은', F(BOLD, 54), (40, 80, 40)); ctext(d, (256, 330), '이제 그만!', F(BOLD, 54), (200, 40, 30))
d.ellipse((156, 400, 356, 600), fill=(250, 220, 120)); d.ellipse((206, 460, 226, 480), fill=(40, 40, 40)); d.ellipse((286, 460, 306, 480), fill=(40, 40, 40)); d.arc((206, 500, 306, 560), 0, 180, fill=(40, 40, 40), width=6)
ctext(d, (256, 670), '학교보건위원회', F(BOLD, 30), (40, 80, 40)); age(im, .3, 19).save(D + '/poster.png')
# 빛 웅덩이 · 빛 번짐 (알파, 게임: 가산 혼합 데칼 / 스프라이트)
g = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); gp = g.load()
for y in range(256):
    for x in range(256):
        rr_ = math.hypot(x - 128, y - 128) / 128; a = max(0., 1 - rr_) ** 2.2; gp[x, y] = (255, 255, 255, int(255 * a))
g.save(D + '/glow.png')
# 쏟아진 과자 데칼 (위에서 본 칩 · 부스러기, 알파)
g = Image.new('RGBA', (512, 512), (0, 0, 0, 0)); gd = ImageDraw.Draw(g); r = random.Random(77)
for k in range(46):
    a = r.uniform(-1, 1); rr_ = r.uniform(.05, .95) ** .7 * 230; x, y = 256 + math.cos(a) * rr_, 256 + math.sin(a) * rr_ * .7
    w = r.uniform(10, 22); h = w * r.uniform(.6, .9); gd.ellipse((x - w, y - h, x + w, y + h), fill=(214 + r.randint(-10, 10), 160 + r.randint(-14, 14), 70, 255), outline=(150, 100, 40, 255))
for k in range(220): x, y = 256 + r.gauss(0, 110), 256 + r.gauss(0, 70); s_ = r.uniform(1, 4); gd.ellipse((x - s_, y - s_, x + s_, y + s_), fill=(190, 140, 60, 230))
g.save(D + '/chips_decal.png')
print('OK', sorted(os.listdir(D)))
