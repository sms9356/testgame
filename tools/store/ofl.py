# OFL 글꼴 (tg-live/vendor/fonts, unicode-range 로 쪼갠 woff2) 를 PIL 에서 한 글꼴처럼 쓰기 — 글자마다 맞는 조각 파일을 고른다
import re
from PIL import ImageFont, ImageDraw
import os
VF = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'vendor', 'fonts').replace('\\', '/') + '/'
_css = open(VF + 'fonts.css', encoding='utf-8').read()
FACES = {}
for fam, wt, fn, rng in re.findall(r"font-family: '([^']+)';.*?font-weight: (\d+);\s*src: url\(files/([^)]+)\)[^;]*;\s*unicode-range: ([^;]+);", _css, re.S):
    rs = []
    for part in rng.split(','):
        part = part.strip()[2:]
        a, b = (part.split('-') + [None])[:2]
        rs.append((int(a, 16), int(b or a, 16)))
    FACES.setdefault((fam, int(wt)), []).append((fn, rs))
_cache = {}
class MF:
    def __init__(self, fam, wt, size):
        if (fam, wt) not in FACES: wt = min((w for f, w in FACES if f == fam), key=lambda w: abs(w - wt))
        self.fam, self.wt, self.size = fam, wt, int(size); self.base = self.f('가')
    def f(self, ch):
        o = ord(ch)
        for fn, rs in FACES[(self.fam, self.wt)]:
            if any(a <= o <= b for a, b in rs):
                k = (fn, self.size)
                if k not in _cache: _cache[k] = ImageFont.truetype(VF + 'files/' + fn, self.size)
                return _cache[k]
        for fn, rs in FACES[('Noto Sans KR', 400)]:   # 없는 글자는 Noto Sans KR
            if any(a <= o <= b for a, b in rs):
                k = (fn, self.size)
                if k not in _cache: _cache[k] = ImageFont.truetype(VF + 'files/' + fn, self.size)
                return _cache[k]
        return self.base if hasattr(self, 'base') else ImageFont.load_default()
    def length(self, s): return sum(self.f(c).getlength(c) for c in s)
    def metrics(self): return self.base.getmetrics()
_text, _len, _bbox = ImageDraw.ImageDraw.text, ImageDraw.ImageDraw.textlength, ImageDraw.ImageDraw.textbbox
def _base_y(font, y, a):
    asc, desc = font.metrics(); v = a[1] if len(a) > 1 else 'a'
    return {'a': y + asc, 't': y + asc, 'm': y + (asc - desc) / 2, 's': y, 'b': y, 'd': y - desc}[v]
def text(self, xy, s, fill=None, font=None, anchor=None, spacing=4, align='left', direction=None, features=None, language=None, stroke_width=0, stroke_fill=None, *a, **k):
    if not isinstance(font, MF): return _text(self, xy, s, fill, font, anchor, spacing, align, direction, features, language, stroke_width, stroke_fill, *a, **k)
    an = anchor or 'la'; x, y = xy; w = font.length(s)
    x -= {'l': 0, 'm': w / 2, 'r': w}[an[0]]; by = _base_y(font, y, an)
    for c in s:
        f = font.f(c); _text(self, (x, by), c, fill, f, 'ls', stroke_width=stroke_width, stroke_fill=stroke_fill); x += f.getlength(c)
def textlength(self, s, font=None, *a, **k): return font.length(s) if isinstance(font, MF) else _len(self, s, font, *a, **k)
def textbbox(self, xy, s, font=None, anchor=None, *a, **k):
    if not isinstance(font, MF): return _bbox(self, xy, s, font, anchor, *a, **k)
    an = anchor or 'la'; x, y = xy; w = font.length(s); asc, desc = font.metrics()
    x -= {'l': 0, 'm': w / 2, 'r': w}[an[0]]; by = _base_y(font, y, an); return (x, by - asc, x + w, by + desc)
ImageDraw.ImageDraw.text, ImageDraw.ImageDraw.textlength, ImageDraw.ImageDraw.textbbox = text, textlength, textbbox
# 예전 이름 → OFL 글꼴
MAP = {'malgunbd.ttf': ('Noto Sans KR', 700, 1.), 'malgun.ttf': ('Noto Sans KR', 400, 1.), 'H2PORM.TTF': ('Nanum Pen Script', 400, 1.3), 'H2HDRM.TTF': ('Noto Sans KR', 700, 1.),
       'H2GTRE.TTF': ('Noto Sans KR', 500, 1.), 'DOKDO': ('East Sea Dokdo', 400, 1.25), 'CODE': ('Nanum Gothic Coding', 400, 1.), 'CODEB': ('Nanum Gothic Coding', 700, 1.),
       'SERIF': ('Noto Serif KR', 700, 1.), 'SERIFR': ('Noto Serif KR', 400, 1.)}
def F(name, size): fam, wt, sc = MAP[name]; return MF(fam, wt, size * sc)
