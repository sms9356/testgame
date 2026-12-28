# 생활 소품(living_kit.py) 재질 그림: 기준 이미지(작업도구 flow/living)에서 잘라 내거나 직접 그린다 → tools/tex/src/living
#   python -X utf8 tools/tex/living_src.py <기준 이미지 폴더>
import sys, os, glob, random
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
D = sys.argv[1]; O = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src', 'living', ''); os.makedirs(O, exist_ok=True); R = np.random.default_rng(8)
def src(k): return Image.open(sorted(glob.glob(os.path.join(D, k + '*.webp')))[0]).convert('RGB')
def save(im, n): im.save(O + n + '.webp', quality=88, method=6); print(n, im.size)
def plaid(n, base, bands, size=512, rep=4):   # 체크 천: 날실 · 씨실이 겹치는 곳만 진하다
    s = size // rep; size = s * rep; ln = np.zeros((s, 4))
    for a, b, c, w in bands: ln[int(a * s):int(b * s)] = (*c, w)
    b0 = np.array(base, float); X = np.tile(ln, (rep, 1)); g = np.tile(b0, (size, size, 1)); v = X[:, None, :]; h = X[None, :, :]
    tw = ((np.add.outer(np.arange(size), np.arange(size)) // 2) % 2)[..., None]   # 능직
    g = np.where(tw == 0, g * (1 - v[..., 3:]) + v[..., :3] * v[..., 3:], g * (1 - h[..., 3:]) + h[..., :3] * h[..., 3:]); g = g * (1 + R.normal(0, .06, (size, size, 1))) ; save(Image.fromarray(np.clip(g, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.6)), n)
plaid('blanket', (196, 112, 118), [(.08, .30, (92, 92, 94), .85), (.36, .39, (222, 208, 200), .8), (.55, .77, (92, 92, 94), .55), (.88, .92, (222, 208, 200), .7)], rep=3)
plaid('cushion', (204, 178, 146), [(.06, .40, (158, 52, 50), .8), (.47, .51, (150, 60, 54), .7), (.60, .64, (238, 224, 200), .8), (.78, .82, (150, 60, 54), .7)], rep=6)
def quad(im, Q, size): W, H = im.size; q = [(int(W * x), int(H * y)) for x, y in Q]; return im.transform(size, Image.QUAD, (*q[0], *q[3], *q[2], *q[1]), Image.BICUBIC)   # Q = 왼위 · 오른위 · 오른아래 · 왼아래
g = src('School_desk_globe'); W, H = g.size; cx, cy, r = .494, .410, .240; save(g.crop((int(W * (cx - r)), int(H * (cy - r)), int(W * (cx + r)), int(H * (cy + r)))).resize((768, 768)), 'globe')   # 놋쇠 테에 걸리지 않는 안쪽만
save(quad(src('Glass_aquarium'), [(.17, .70), (.70, .775), (.70, .815), (.17, .742)], (768, 160)), 'gravel')
save(quad(src('Old_paper_cutter'), [(.065, .40), (.37, .265), (.795, .60), (.375, .765)], (640, 768)), 'board')
b = src('Two_tied'); W, H = b.size; save(b.crop((int(W * .17), int(H * .46), int(W * .43), int(H * .72))).resize((768, 768)), 'bag')
