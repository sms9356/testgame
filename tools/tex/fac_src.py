# 학생회관 · 도서관 · 급식실 구상 이미지(Flow) → 모델 원본 텍스처  python -X utf8 tools/tex/fac_src.py <Flow 원본 폴더(flow)> [이름,이름]
#   정면 사진은 실제 물건 비율에 맞게 빈 도장면만 들어내고, 책등은 한 줄로 반듯하게 편다. 결과는 tools/tex/src/kit/*.webp (굽기 전용 — 게임은 읽지 않는다)
import sys, os
import numpy as np
from PIL import Image
SRC = sys.argv[1].rstrip('/') + '/'; ONLY = sys.argv[2].split(',') if len(sys.argv) > 2 else None; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src', 'kit') + '/'; os.makedirs(OUT, exist_ok=True)
def load(n): return np.asarray(Image.open(SRC + n + '.webp').convert('RGB'), dtype=np.float32)
def pc(a, x0, x1, y0, y1): h, w = a.shape[:2]; return a[int(h * y0 / 100):int(h * y1 / 100), int(w * x0 / 100):int(w * x1 / 100)]
def drop(a, cuts, f=14):   # 세로 띠 [시작%, 끝%] 를 들어내고 양쪽을 f 픽셀 겹쳐 잇는다
    w = a.shape[1]; parts, x = [], 0
    for p, q in [(int(w * p / 100), int(w * q / 100)) for p, q in cuts]: parts.append((x, p)); x = q
    parts.append((x, w)); out = a[:, parts[0][0]:parts[0][1]]
    for p, q in parts[1:]:
        k = np.linspace(0, 1, f)[None, :, None]; j = out[:, -f:] * (1 - k) + a[:, p - f:p] * k; out = np.concatenate([out[:, :-f], j, a[:, p:q]], 1)
    return out
def rows(a, cuts): return drop(a.transpose(1, 0, 2), cuts).transpose(1, 0, 2)
def quad(a, q, w, h):   # 사각형 [왼위, 오위, 오아래, 왼아래](%) → 반듯한 w × h (원근 보정)
    H, W = a.shape[:2]; s = [(x * W / 100, y * H / 100) for x, y in q]; d = [(0, 0), (w, 0), (w, h), (0, h)]; M = []; B = []
    for (X, Y), (u, v) in zip(d, s): M.append([X, Y, 1, 0, 0, 0, -u * X, -u * Y]); M.append([0, 0, 0, X, Y, 1, -v * X, -v * Y]); B += [u, v]
    k = np.linalg.solve(np.array(M), np.array(B)); return np.asarray(Image.fromarray(a.astype('uint8')).transform((w, h), Image.PERSPECTIVE, tuple(k), Image.BICUBIC), dtype=np.float32)
def save(n, a, w, h, q=84):
    if ONLY and n not in ONLY: return
    Image.fromarray(np.clip(a, 0, 255).astype('uint8')).resize((w, h), Image.LANCZOS).save(OUT + n + '.webp', quality=q, method=6); print(n, w, h, os.path.getsize(OUT + n + '.webp') // 1024, 'KB')
want = lambda *n: not ONLY or any(k in ONLY for k in n)

# ── 급식실 ──
if want('range'): save('range', pc(load('front/kf_range'), 0, 100, 0, 88), 1280, 634)
if want('rice'): save('rice', load('front/kf_rice'), 640, 1138)
if want('fridge'): save('fridge', pc(load('front/kf_fridge'), 0, 100, 0, 99), 896, 1183)
if want('frz'): save('frz', drop(pc(load('front/kf_frz'), 0, 99, 0, 99.4), [(58, 75)]), 512, 1110)   # 문 가운데 빈 면을 들어낸다
if want('kster'): save('kster', pc(load('front/kf_kster'), 0, 100, 0, 100), 640, 1138)
if want('tray'): save('tray', pc(load('front/kf_tray'), 4, 96, 0, 97), 896, 1260)
if want('dish'): save('dish', load('front/kf_dish'), 640, 1138)
if want('hoodf'): save('hoodf', pc(load('front/kf_hood'), 3.6, 50, 20.8, 80), 512, 653)   # 거르개 한 장
if want('unitf'): save('unitf', pc(load('front/kf_unit'), 12, 88, .8, 88.4), 832, 540)
if want('unite'): save('unite', pc(load('front/kf_unit'), .8, 11.6, 1, 88), 200, 900)
if want('wdoor'): save('wdoor', drop(pc(load('front/kf_wdoor'), 0, 100, 0, 100), [(42, 47), (64, 71)]), 560, 1138)
if want('serve'): save('serve', pc(load('front/kf_serve'), 0, 100, 40, 100), 1280, 432)
if want('sackf'): save('sackf', pc(load('front/kf_sacks'), .2, 49.4, 32.8, 66.6), 896, 346)
if want('tin'): save('tin', pc(load('front/kf_tins'), .8, 14.2, 35, 64), 384, 467)
if want('pail'): save('pail', pc(load('front/kf_tins'), 32, 48.6, 35.8, 64.6), 512, 500)
if want('jug'): save('jug', pc(load('front/kf_tins'), 50, 64, 36.4, 93.6), 384, 882)
# ── 도서관 ──
CAT = [y for r in range(5) for y in ((6.0 + r * 18.32, 8.5 + r * 18.32), (17.9 + r * 18.32, 21.3 + r * 18.32))]
if want('cat'): save('cat', rows(pc(load('front/lf_cat'), 0, 100, 0, 100), CAT), 1152, 1068)   # 서랍을 납작하게: 이름표 위 · 고리 아래 빈 나무를 들어낸다
if want('film'): save('film', drop(pc(load('front/lf_film'), 3.6, 96.4, 1.6, 97.8), [(8, 23), (70, 85)]), 512, 1360)
if want('mags'):
    m = load('front/lf_mag'); save('mags', np.concatenate([np.concatenate([np.asarray(Image.fromarray(pc(m, 3.3 + c * 23.55, 26.0 + c * 23.55, y, y + 22.0).astype('uint8')).resize((320, 408), Image.LANCZOS), dtype=np.float32) for c in range(4)], 1) for y in (2.6, 33.9, 67.2)], 0), 1280, 1224)
if want('gate'): save('gate', pc(load('front/lf_gate'), 15.6, 87.4, 0, 100), 576, 1424)
# 책등: 원근을 펴서 한 줄로 (책 경계 = fac_books.py BOOKS)
if want('books1'): save('books1', quad(load('front/lf_book1'), [(.55, 10.6), (99.15, 10.6), (97.95, 96.2), (1.65, 96.2)], 2048, 1000), 2048, 1000, 86)
if want('books2'): save('books2', quad(load('front/lf_book2'), [(2.6, 18.4), (97.1, 18.4), (96.2, 88.6), (4.1, 88.6)], 2048, 860), 2048, 860, 86)
if want('books3'): save('books3', quad(load('front/lf_book3'), [(2.9, 12.6), (97.0, 12.6), (96.7, 85.2), (3.2, 85.2)], 2048, 890), 2048, 890, 86)
# ── 학생회관 ──
if want('mixer'): save('mixer', pc(load('front/uf_mixer'), .4, 99.4, 1, 99), 1408, 784)
if want('piano'): save('piano', pc(load('front/uf_piano'), .3, 99.7, 0, 99.6), 1408, 790)
if want('decks'): save('decks', pc(load('front/uf_decks'), 0, 100, 0, 100), 1280, 720)
if want('amp'): save('amp', pc(load('front/uf_amp'), .4, 99.6, .4, 99), 896, 896)
if want('board'): save('board', pc(load('front/uf_board'), .4, 99.6, .4, 99.6), 1024, 1365)
# ── 재질 ──
for n in 'm_sus m_cherry m_oak m_ply m_vinyl m_velvet m_foam'.split():
    if want(n): save(n, load('mat/' + n), 1024, 1024, 80)
