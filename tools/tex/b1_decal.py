# 본관 지하 얼룩 · 포스터 · 기계실 바닥 텍스처 (구상 이미지 Flow → 게임 텍스처)   python -X utf8 tools/tex/b1_decal.py <Flow 원본 폴더>
#   assets/tex/b1_stain.webp (1024² RGBA · 칸 자리는 b1Plan.js STAIN_UV) · b1_poster.webp (768×1024 · 2×2 칸, 글씨는 게임이 그린다) · b1_floor.webp (1024² 이음매 없음)
import sys, os
import numpy as np
from PIL import Image, ImageFilter
SRC = sys.argv[1].rstrip('/') + '/'; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'tex') + '/'
load = lambda n: np.asarray(Image.open(SRC + n + '.webp').convert('RGB'), dtype=np.float32) / 255
def pc(a, x0, x1, y0, y1): h, w = a.shape[:2]; return a[int(h * y0 / 100):int(h * y1 / 100), int(w * x0 / 100):int(w * x1 / 100)]
def small(a, w, h): return np.stack([np.asarray(Image.fromarray(a[..., i]).resize((w, h), Image.LANCZOS)) for i in range(a.shape[2])], -1)
def key(a, lo=.03, gain=1.):   # 흰 종이 위 얼룩 → 색 + 투명도 (흰색이 섞인 만큼 투명하다)
    al = np.clip((1 - a.min(-1) - lo) / (1 - lo) * gain, 0, 1); c = np.clip((a - (1 - al[..., None])) / np.maximum(al[..., None], .02), 0, 1); return np.dstack([c, al])
def fade(d, l=.06, r=.06, t=.06, b=.06):   # 칸 끝에서 잘린 자리가 보이지 않게
    h, w = d.shape[:2]; x, y = np.arange(w) / w, np.arange(h) / h; s = lambda v, k: np.clip(v / k, 0, 1) if k else np.ones_like(v); d[..., 3] *= (s(x, l) * s(1 - x, r))[None] * (s(y, t) * s(1 - y, b))[:, None]; return d
A = np.zeros((1024, 1024, 4), np.float32)
def put(d, x, y, w, h): A[y:y + h, x:x + w] = np.clip(small(d.astype(np.float32), w, h), 0, 1)
put(fade(key(load('d_oil'))), 0, 0, 384, 384); put(fade(key(pc(load('d_damp'), 6, 94, 8, 92), .05, 1.15)), 384, 0, 384, 384)
put(fade(key(pc(load('d_leak'), 38, 64, 39, 92), .03, 1.5), .10, .10, .05, .12), 768, 0, 128, 384); put(fade(key(pc(load('d_rust'), 24, 39.5, 37, 88), .03, 1.1), .10, .10, .06, .12), 896, 0, 128, 384)
p = pc(load('d_peel'), 12, 88, 12, 88); g = p.mean(-1); m = Image.fromarray(((g < .80) * 255).astype('uint8')).resize((512, 512)); m = m.filter(ImageFilter.MaxFilter(17)).filter(ImageFilter.MaxFilter(17)).filter(ImageFilter.MinFilter(15)).filter(ImageFilter.GaussianBlur(5)); put(fade(np.dstack([p, np.clip(np.asarray(m.resize((p.shape[1], p.shape[0]))).astype(np.float32) / 255 * 1.4 - .2, 0, 1)])), 0, 384, 352, 352)
put(fade(key(pc(load('d_crack'), 14, 86, 10, 90), .05, 1.5)), 352, 384, 352, 352); put(fade(key(pc(load('d_mould'), 0, 74, 26, 100), .06, 1.0), 0, .10, .10, 0), 704, 384, 320, 352)
put(fade(key(pc(load('d_scuff'), 2, 96, 24, 74), .08, .8)), 0, 736, 512, 288); put(fade(key(pc(load('d_rust'), 22, 78, 36, 88), .03, 1.1), .06, .06, .05, .12), 512, 736, 512, 288)
def blur(q, r):   # 상자 흐림 (끝은 되돌이)
    for ax in (0, 1): q = sum(np.roll(q, k, ax) for k in range(-r, r + 1)) / (2 * r + 1)
    return q
al = A[..., 3:]   # 투명한 자리에도 가까운 색을 번져 놓는다 (밉맵 흰 테 방지)
c, w = A[..., :3] * al, al.copy()
for r in (3, 8, 20): c, w = np.where(w > .02, c, blur(c, r)), np.where(w > .02, w, blur(w, r))
A[..., :3] = np.where(al > .02, A[..., :3], np.clip(c / np.maximum(w, 1e-3), 0, 1)); Image.fromarray((A * 255).astype('uint8'), 'RGBA').save(OUT + 'b1_stain.webp', quality=80, method=6, exact=True)
P = Image.new('RGB', (768, 1024))
for i, n in enumerate(('p_fire', 'p_safe', 'p_civil', 'p_cal')): P.paste(Image.open(SRC + n + '.webp').convert('RGB').resize((384, 512), Image.LANCZOS), ((i % 2) * 384, (i // 2) * 512))
P.save(OUT + 'b1_poster.webp', quality=82, method=6)
f = small(load('m_oilfloor'), 1152, 1152); k = 128; r = np.linspace(0, 1, k, dtype=np.float32)   # 양 끝 128px 을 겹쳐 이음매를 없앤다
f[:, :k] = f[:, :k] * r[None, :, None] + f[:, -k:] * (1 - r)[None, :, None]; f = f[:, :-k]; f[:k] = f[:k] * r[:, None, None] + f[-k:] * (1 - r)[:, None, None]; f = f[:-k]
low = small(np.pad(small(f, 8, 8), ((4, 4), (4, 4), (0, 0)), mode='wrap'), 2048, 2048)[512:1536, 512:1536]; f = np.clip(f - (low - low.mean((0, 1))) * .8, 0, 1)   # 큰 명암 얼룩을 눌러 되풀이 무늬가 덜 보이게
Image.fromarray((f * 255).astype('uint8')).save(OUT + 'b1_floor.webp', quality=80, method=6)
for n in ('b1_stain', 'b1_poster', 'b1_floor'): print(n, os.path.getsize(OUT + n + '.webp') // 1024, 'KB', f.mean((0, 1)))
