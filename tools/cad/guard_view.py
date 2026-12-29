# 경비실 덩어리 보기 (v574): guard_json.mjs 의 JSON 을 작은 소프트웨어 그리기로 투시도 PNG 로 낸다 — GPU · 블렌더 없이 자리 · 비례 · 시야만 확인하는 그림
#   python tools/cad/guard_view.py guard.json <받을 폴더>
import json, sys, os, math
import numpy as np
from PIL import Image, ImageFilter
J = json.load(open(sys.argv[1], encoding='utf8')); OUT = sys.argv[2]; os.makedirs(OUT, exist_ok=True); S, D, R, T = J['SITE'], J['D'], J['ROOF'], J['TOP']; FC = D['FL'] + D['CEIL']; B = []
def box(x1, x2, y1, y2, z1, z2, c, m=''): B.append((x1, x2, y1, y2, z1, z2, c, m))
for w in J['WALLS']:   # 벽: 개구부를 비우고 아래 · 위를 채운다
    h, X, a, out = w['t'] / 2, w['ax'] == 'x', w['a'], 'out' in w
    def seg(p, q, y1, y2, c=(217, 210, 192), m=None): m = ('wall' if out else 'in') if m is None else m; box(p, q, y1, y2, w['at'] - h, w['at'] + h, c, m) if X else box(w['at'] - h, w['at'] + h, y1, y2, p, q, c, m)
    for o in w['op']:
        seg(a, o['a'], 0, FC); a = o['b']; seg(o['a'], o['b'], o['y1'], FC)
        if o['y0'] > 0:
            seg(o['a'], o['b'], 0, o['y0']); n = o.get('n', 1)
            for i in range(n + 1): u = o['a'] + (o['b'] - o['a']) * i / n; k = .025; f = (150, 154, 156); (box(u - k, u + k, o['y0'], o['y1'], w['at'] - .035, w['at'] + .035, f) if X else box(w['at'] - .035, w['at'] + .035, o['y0'], o['y1'], u - k, u + k, f))
            for y in (o['y0'], o['y1'] - .05): (box(o['a'], o['b'], y, y + .05, w['at'] - .035, w['at'] + .035, f) if X else box(w['at'] - .035, w['at'] + .035, y, y + .05, o['a'], o['b'], f))
            if o.get('bar'): e = w['at'] + h * w['out'] + .02 * w['out']; [box(o['a'] + (o['b'] - o['a']) * i / 10 - .008, o['a'] + (o['b'] - o['a']) * i / 10 + .008, o['y0'] - .03, o['y1'] + .03, e - .008, e + .008, (70, 72, 74)) for i in range(11)]
    seg(a, w['b'], 0, FC)
box(R['x1'], R['x2'], FC, FC + D['SLAB'], R['z1'], R['z2'], (214, 212, 204), 'slab')
for q in ((R['x1'], R['x2'], R['z1'], R['z1'] + .12), (R['x1'], R['x2'], R['z2'] - .12, R['z2']), (R['x1'], R['x1'] + .12, R['z1'], R['z2']), (R['x2'] - .12, R['x2'], R['z1'], R['z2'])): box(q[0], q[1], FC + D['SLAB'], T, q[2], q[3], (222, 220, 212), 'slab')
for r in J['ROOMS']: box(r['x1'], r['x2'], 0, r['y'], r['z1'], r['z2'], (196, 178, 128) if r['id'] == 'duty' else (188, 180, 160))
c = J['COUNTER']; box(c['out']['x1'], c['out']['x2'], c['out']['y'] - .05, c['out']['y'], c['out']['z1'], c['out']['z2'], (140, 140, 136)); q = J['DOOR']; box(q['hx'] - q['w'], q['hx'], 0, q['h'], q['hz'] - .03, q['hz'] + .02, (112, 128, 140), 'door')
CO = dict(cone1=(214, 96, 40), cone2=(214, 96, 40), bicycle=(46, 46, 50), mwall=(40, 44, 46), console=(120, 124, 122), desk=(128, 132, 126), mail=(110, 122, 112), bed=(170, 150, 140), acout=(206, 204, 196), barr=(206, 170, 60), receiver=(200, 190, 176), canopy=(150, 156, 158), brom=(150, 120, 70))
for k in J['KIT']: f = k['fp']; box(f['x1'], f['x2'], k['ys'][0], k['ys'][1], f['z1'], f['z2'], CO.get(k['id'], (164, 160, 150)))
for a in J['AROUND']:
    if a[5] and a[0] != '정문 짝 (동)': box(a[1], min(a[2], 30), 0, a[5], a[3], a[4], (96, 118, 70) if a[0] in ('향나무', '담 밑 화단') else (176, 172, 160) if a[0][:2] == '정문' and 'CCTV' not in a[0] else (96, 100, 104))
box(-30, -4.5, 0, 2.8, 69.75, 70.25, (176, 172, 160)); box(-5.3, -3.7, 0, 3.65, 69.2, 70.8, (176, 172, 160))
for s in (-1, 1):
    for i in range(14): z = 70.6 + i * .28; box(s * 4 - .02, s * 4 + .02, .1, 2.3, z - .015, z + .015, (52, 54, 58))
def view(name, eye, at, fov=62, W=1280, H=720, sky=(196, 208, 218)):
    e = np.array(eye, float); f = np.array(at, float) - e; f /= np.linalg.norm(f); r = np.cross(f, (0, 1, 0)); r /= np.linalg.norm(r); u = np.cross(r, f); F = W / 2 / math.tan(math.radians(fov / 2))
    X, Y = np.meshgrid((np.arange(W) + .5 - W / 2) / F, -(np.arange(H) + .5 - H / 2) / F); d = f + X[..., None] * r + Y[..., None] * u; img = np.empty((H, W, 3)); img[:] = sky; img *= (1 - .10 * np.clip(d[..., 1:2], 0, 1)); Z = np.full((H, W), 1e9)
    with np.errstate(divide='ignore', invalid='ignore'):
        t = -e[1] / d[..., 1]; g = (t > 0) & (t < 160); P = e + d * t[..., None]; pv = (P[..., 0] > -5) & (P[..., 0] < 4.4) | (P[..., 2] < 59.1) & (P[..., 2] > 57) | (P[..., 0] > 4.4) & (P[..., 0] < 9.4) & (P[..., 2] > 66.9) & (P[..., 2] < 68.6); ap = (P[..., 0] > 5) & (P[..., 0] < 14.4) & (P[..., 2] > 61.8) & (P[..., 2] < 67.4); road = P[..., 2] > 70.3
        col = np.where(road[..., None], (118, 118, 118), np.where((pv | ap)[..., None], (178, 170, 156), (150, 142, 112))); img[g] = col[g]; sh = g & (P[..., 0] > R['x1'] - 1.2) & (P[..., 0] < R['x2'] - .5) & (P[..., 2] > R['z1'] - 1.4) & (P[..., 2] < R['z2'] - .4); img[sh] *= .72; Z[g] = t[g]
        for x1, x2, y1, y2, z1, z2, c0, m in B:   # 광선 · 상자 (축 정렬)
            lo, hi = np.array((x1, y1, z1)), np.array((x2, y2, z2)); C = [lo + (hi - lo) * np.array((i & 1, i >> 1 & 1, i >> 2)) for i in range(8)]; q = [(np.dot(p - e, r), np.dot(p - e, u), np.dot(p - e, f)) for p in C]
            if max(v[2] for v in q) < .05: continue
            if min(v[2] for v in q) > .05: xs = [v[0] / v[2] * F + W / 2 for v in q]; ys = [H / 2 - v[1] / v[2] * F for v in q]; a, b, c_, d_ = max(0, int(min(xs)) - 1), min(W, int(max(xs)) + 2), max(0, int(min(ys)) - 1), min(H, int(max(ys)) + 2)
            else: a, b, c_, d_ = 0, W, 0, H
            if a >= b or c_ >= d_: continue
            dd = d[c_:d_, a:b]; t1 = (lo - e) / dd; t2 = (hi - e) / dd; n = np.minimum(t1, t2); tn = n.max(-1); tf = np.maximum(t1, t2).min(-1); ok = (tn < tf) & (tn > .02) & (tn < Z[c_:d_, a:b])
            if not ok.any(): continue
            ax = n.argmax(-1); P = e + dd * tn[..., None]; k = np.choose(ax, (.80 if e[0] < x1 else .66, 1.04 if e[1] > y2 else .50, .92 if e[2] > z2 else .60)); col = np.empty(ax.shape + (3,)); col[:] = c0
            if m in ('wall', 'in'):
                U = np.where(ax == 0, P[..., 2], P[..., 0]); V = P[..., 1]; inner = (P[..., 0] > S['x1'] + .02) & (P[..., 0] < S['x2'] - .02) & (P[..., 2] > S['z1'] + .02) & (P[..., 2] < S['z2'] - .02)
                row = np.floor(V / .067); br = (V < 1) & ~inner; jt = (V % .067 < .010) | ((U + (row % 2) * .1) % .2 < .010); col = np.where(br[..., None], np.where(jt[..., None], (190, 180, 162), np.array((150, 84, 62)) * (.88 + .24 * ((np.sin(row * 12.9 + np.floor((U + (row % 2) * .1) / .2) * 78.2) * 43758.5) % 1))[..., None]), col)
                col = np.where(((V >= 1) & (V < 1.08) & ~inner)[..., None], (232, 230, 222), col); col = np.where((inner & (V < 1.1))[..., None], (168, 186, 164), col)
            if m == 'door': gl = (P[..., 1] > 1.35) & (P[..., 1] < 1.9) & (np.abs(P[..., 0] - q_x) < .25); col = np.where(gl[..., None], (150, 170, 176), col)
            sub = img[c_:d_, a:b]; sz = Z[c_:d_, a:b]; sub[ok] = (col * k[..., None])[ok]; sz[ok] = tn[ok]
        for w in J['WALLS']:   # 유리: 옅은 푸른 막
            for o in w['op']:
                if o['k'] not in ('win', 'high'): continue
                i = 2 if w['ax'] == 'x' else 0; t = (w['at'] - e[i]) / d[..., i]; P = e + d * t[..., None]; U = P[..., 0 if i == 2 else 2]; ok = (t > .05) & (t < Z) & (U > o['a']) & (U < o['b']) & (P[..., 1] > o['y0']) & (P[..., 1] < o['y1']); img[ok] = img[ok] * .72 + np.array((190, 208, 216)) * .22
    Image.fromarray(np.clip(img, 0, 255).astype('uint8')).save(f'{OUT}/{name}.png', optimize=True)
q_x = q['hx'] - q['w'] / 2
view('view_gate', (-1.2, 1.62, 73.2), (7.2, 1.5, 66)); view('view_plaza', (-1.6, 1.62, 60.6), (8.2, 1.3, 65.2)); view('view_walk', (13.4, 1.62, 57.6), (8.6, 1.4, 64.2)); view('view_front', (-3.2, 1.62, 64.6), (6, 1.5, 64.6), 50)
s = J['SEAT']; view('view_seat', (s['x'], s['eye'] + .12, s['z']), (0, 1.0, 67.2), 88); view('view_office', (9.2, 1.62, 66.2), (6.4, .95, 63.4), 88); view('view_control', (6.3, 1.62, 65.9), (9.3, .95, 63.0), 78); print('views 7')
