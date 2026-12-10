# 수영장 굽기 결과 → 게임 텍스처
#   pool_ao.webp : AO (둘째 UV · 데크 · 수조 · 벽 타일 공용 아틀라스)
#   pool_lm.webp : 조명맵 (수중등 청록 · 창으로 드는 달빛 · sRGB 저장 · 세기 배율은 pool_bake.json 의 lmScale)
#   pool_env.webp : 수면 반사 파노라마 (등장방형)
#   사용: python tools/pool/mk_pool_bake.py <굽기 폴더>
import sys, os, json
import numpy as np
from PIL import Image, ImageFilter
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'models', 'pool') + os.sep
SRC = sys.argv[1]
def save(a, name, q=88):
    Image.fromarray(np.clip(np.asarray(a, np.float32) * 255 + .5, 0, 255).astype(np.uint8)).save(OUT + name, 'WEBP', quality=q, method=6)
ao = Image.open(os.path.join(SRC, 'pool_ao.png')).convert('L').filter(ImageFilter.GaussianBlur(1.0))
ao = np.asarray(ao, np.float32) / 255
save(np.stack([ao] * 3, -1), 'pool_ao.webp', 88)
lm = np.load(os.path.join(SRC, 'pool_lm.npy')).astype(np.float32)[..., :3]
for ax in (0, 1): lm = (np.roll(lm, -2, ax) + 4 * np.roll(lm, -1, ax) + 6 * lm + 4 * np.roll(lm, 1, ax) + np.roll(lm, 2, ax)) / 16   # 굽기 잡음 (가우스 5탭)
s = float(np.percentile(lm.max(-1), 99.7)) or 1.; x = np.clip(lm / s, 0, 1)
srgb = np.where(x <= .0031308, x * 12.92, 1.055 * np.power(x, 1 / 2.4) - .055)
save(srgb, 'pool_lm.webp', 90)
env = os.path.join(SRC, 'pool_env.png')
if os.path.exists(env):   # 반사 파노라마: 게임의 홀 벽 · 천장은 조명맵이 없어 어둡다 → 반사도 그만큼 낮춘다 (×.5)
    e = np.asarray(Image.open(env).convert('RGB'), np.float32) / 255; save(e * .5, 'pool_env.webp', 86)
json.dump({'lmScale': round(s, 4)}, open(OUT + 'pool_bake.json', 'w', newline='\n'), indent=1)
print('ok', s)
