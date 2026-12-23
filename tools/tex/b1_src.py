# 본관 지하 구상 이미지(Flow) → 모델 · 얼룩 원본 텍스처  python -X utf8 tools/tex/b1_src.py <Flow 원본 폴더>
#   정면 사진은 실제 물건 비율에 맞게 빈 도장면만 잘라 이어 붙인다 (계기 · 손잡이가 찌그러지지 않게). 결과는 tools/tex/src/b1/*.webp (굽기 전용 — 게임은 읽지 않는다)
import sys, os
import numpy as np
from PIL import Image
SRC = sys.argv[1].rstrip('/') + '/'; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src', 'b1') + '/'; os.makedirs(OUT, exist_ok=True)
def load(n): return np.asarray(Image.open(SRC + n + '.webp').convert('RGB'), dtype=np.float32)
def pc(a, x0, x1, y0, y1): h, w = a.shape[:2]; return a[int(h * y0 / 100):int(h * y1 / 100), int(w * x0 / 100):int(w * x1 / 100)]
def drop(a, cuts, f=14):   # 세로 띠 [시작%, 끝%] 를 들어내고 양쪽을 f 픽셀 겹쳐 잇는다
    w = a.shape[1]; parts, x = [], 0
    for p, q in [(int(w * p / 100), int(w * q / 100)) for p, q in cuts]: parts.append((x, p)); x = q
    parts.append((x, w)); out = a[:, parts[0][0]:parts[0][1]]
    for p, q in parts[1:]:
        k = np.linspace(0, 1, f)[None, :, None]; j = out[:, -f:] * (1 - k) + a[:, p - f if p >= f else p:(p - f if p >= f else p) + f] * k; out = np.concatenate([out[:, :-f], j, a[:, p:q]], 1)
    return out
def rows(a, cuts): return drop(a.transpose(1, 0, 2), cuts).transpose(1, 0, 2)
def save(n, a, w, h, q=84): Image.fromarray(np.clip(a, 0, 255).astype('uint8')).resize((w, h), Image.LANCZOS).save(OUT + n + '.webp', quality=q, method=6); print(n, w, h, os.path.getsize(OUT + n + '.webp') // 1024, 'KB')
# 저압 배전반 .90 × 2.02: 빈 옆면을 들어낸다 (환기 틈 줄은 틈 사이에서)
a = load('f_lvsb'); up, lo = drop(a, [(7, 17.5), (79, 84)]), drop(a, [(5, 13), (23.4, 25.6), (87.2, 92.5)]); w = min(up.shape[1], lo.shape[1]); up, lo = up[:, :w], lo[:, :w]; h = a.shape[0]; y0, y1 = int(h * .838), int(h * .862); k = np.clip((np.arange(h) - y0) / (y1 - y0), 0, 1)[:, None, None]
save('lvsb', pc(up * (1 - k) + lo * k, 3.6, 95.6, 1.6, 98.2), 512, 1152)
save('hvcb', pc(load('f_hvcb'), 6, 97.5, 1, 99), 640, 1112)
save('mcc', rows(pc(load('f_mcc'), 1.5, 98.5, .6, 99.4), [(64, 75.5)]), 704, 1126)
save('gcp', pc(load('f_gcp'), 1.5, 98.5, .8, 99.2), 576, 1040)
save('mdf', pc(load('f_mdf'), 4, 96, 3.4, 96.6), 640, 1064)
save('pbx', pc(load('f_pbx'), 7.5, 95.5, 4.2, 97), 576, 1082)
save('mosaic', pc(load('f_mosaic'), 1.6, 98.4, 2.8, 97), 1152, 640)
save('console', pc(load('f_console'), 3.6, 96.4, 52, 91), 1152, 272)
save('tools', pc(load('f_tools'), 1, 99, 1.5, 98.5), 1152, 684)
save('batt', load('f_batt'), 1024, 1024); save('radi', pc(load('f_radi'), 1, 99, 1, 99), 768, 768); save('smc', pc(load('f_smc'), .6, 99.4, .6, 99.4), 768, 768); save('card', pc(load('f_card'), 2.5, 97.5, 2, 98), 640, 640)
save('binders', pc(load('f_binders'), .4, 99.6, 11.6, 93.4), 1152, 534); save('crate', pc(load('f_crate'), .5, 99.5, 1, 98), 768, 768)
d = load('f_door'); save('door', pc(drop(d, [(8, 19), (66, 70.5)]), 3.3, 97, 1.6, 98.6), 448, 1000); save('doorn', pc(drop(d, [(6, 30), (64.6, 70.6)]), 3.8, 96.4, 1.6, 98.6), 360, 1000)
g = load('f_gate'); save('gatep', pc(g, 6, 47, 57.5, 85.5), 512, 620); save('stripe', pc(g, 4, 96, 87.6, 97.2), 1024, 188)
save('locker', pc(load('f_locker'), .8, 99.2, .8, 99.2), 1024, 1024)
for n in 'm_panel m_red m_green m_blue m_lag m_jacket m_iron m_olive m_oxide m_galv m_wood'.split(): save(n, load(n), 1024, 1024, 80)
