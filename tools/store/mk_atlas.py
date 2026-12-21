# 인쇄물 아틀라스 (2048²) + 라벨 아틀라스 (4096²) → assets/models/store/*.webp, 칸 표 rects.json (UV: 왼쪽 아래 원점)
#   먼저 mk_store_tex.py 로 build/ 를 만든다. 칸 위치 · 크기는 GLB UV 와 맞물려 있어 바꾸면 안 된다
import json, os
from PIL import Image
ST = os.path.dirname(os.path.abspath(__file__)).replace('\\', '/') + '/'; T = ST + 'build/'; OUT = ST + '../../assets/models/store/'
A = Image.new('RGBA', (2048, 2048), (0, 0, 0, 0)); R = {}
def put(key, path, x, y, w, h):
    im = Image.open(path).convert('RGBA').resize((w, h), Image.LANCZOS); A.paste(im, (x, y))
    R[key] = [x / 2048, 1 - (y + h) / 2048, w / 2048, h / 2048]   # u0, v0, du, dv
put('sign.png', T + 'sign.png', 0, 0, 2048, 400)
put('awning', ST + 'src/awning_bake.png', 0, 400, 1024, 256)
put('menu.png', T + 'menu.png', 1024, 400, 1024, 560)
put('ledger.png', T + 'ledger.png', 0, 656, 1024, 683)
put('calendar.png', T + 'calendar.png', 1024, 960, 400, 600)
put('notice.png', T + 'notice.png', 1424, 960, 400, 566)
put('pos.png', T + 'pos.png', 1824, 960, 224, 168)
put('chips_decal.png', T + 'chips_decal.png', 0, 1339, 512, 512)
put('glow.png', T + 'glow.png', 512, 1339, 256, 256)
put('glow_v.png', ST + 'src/glow_v.png', 768, 1339, 256, 128)
A.paste(Image.new('RGBA', (64, 64), (255, 255, 255, 255)), (1024, 1600)); R['white'] = [(1024 + 24) / 2048, 1 - (1600 + 40) / 2048, 16 / 2048, 16 / 2048]
json.dump(R, open(ST + 'rects.json', 'w', newline='\n'), indent=1)
A.save(OUT + 'print_2048.webp', 'WEBP', quality=88, method=6); A.resize((1024, 1024), Image.LANCZOS).save(OUT + 'print_1024.webp', 'WEBP', quality=88, method=6)
L = Image.open(T + 'labels.png').convert('RGB')
L.save(OUT + 'labels_4096.webp', 'WEBP', quality=76, method=6)   # 포장 사진 칸(0~27)이 들어가 용량이 커져 품질을 낮춤 (시험: 4096 < 1.2MB, 2048 < 600KB)
for sz, q in ((2048, 80), (1024, 88)): L.resize((sz, sz), Image.LANCZOS).save(OUT + 'labels_%d.webp' % sz, 'WEBP', quality=q, method=6)
print({k: round(os.path.getsize(OUT + k) / 1024) for k in os.listdir(OUT)})
