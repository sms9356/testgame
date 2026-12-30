# 얼굴 맞추기: 그림 속 얼굴 점(mediapipe 478)에 인체 바탕 얼굴을 맞춘다 — 사람 얼굴 모양 목표(MakeHuman, CC0)의 무게만 풀어서 녹은 얼굴이 되지 않는다
#   python face.py <작업 폴더> <이름>  → face/<이름>.npz (정점 이동 = 몸 정점 전체, 배율 · 끄덕임)
import sys, os, glob, numpy as np, cv2, mh, ras
from scipy.optimize import least_squares, nnls
W, NAME = sys.argv[1], sys.argv[2]; sys.path.insert(0, os.environ.get('MEASURE', W + '/../../../v572/tool')); import measure
MAC = dict(girl={'asian-female-child': 1, 'universal-female-child-averagemuscle-averageweight': 1}, sejong={'asian-male-old': .35, 'asian-male-young': .65, 'universal-male-young-averagemuscle-averageweight': .3, 'universal-male-young-averagemuscle-maxweight': .35, 'universal-male-old-averagemuscle-averageweight': .35},
    admiral={'asian-male-old': .3, 'asian-male-young': .7, 'universal-male-young-maxmuscle-averageweight': .7, 'universal-male-old-averagemuscle-averageweight': .3})[NAME]
B = mh.Body(); B.macro(MAC); P0 = B.P.copy(); body = np.zeros(len(P0), bool); body[B.vg['body']] = True
yn = B.joints()['neck01'][0][1]; hd = body & (P0[:, 1] > yn - .2) & (np.abs(P0[:, 0]) < 1.6); F, u = mh.sub(B.F, hd); T = mh.tris(F); ey = [mh.sub(B.F, np.isin(np.arange(len(P0)), B.vg[f'helper-{q}-eye'])) for q in 'lr']
# 모양 목표 모으기 (좌우는 묶는다)
A = {}; b0 = B.P.copy()
def tgt(p):
    B.P[:] = 0; B.add(p, 1); return B.P[hd | np.isin(np.arange(len(P0)), np.r_[B.vg['helper-l-eye'], B.vg['helper-r-eye']])].copy()
sel = hd | np.isin(np.arange(len(P0)), np.r_[B.vg['helper-l-eye'], B.vg['helper-r-eye']]); idx = np.nonzero(sel)[0]; inv = -np.ones(len(P0), int); inv[idx] = np.arange(len(idx))
for d in ['eyes', 'nose', 'mouth', 'head', 'cheek', 'chin', 'forehead', 'eyebrows', 'expression/units/asian']:
    for f in sorted(glob.glob(f'{mh.MH}/targets/{d}/*.target.gz')):
        n = os.path.basename(f)[:-10]
        if n.startswith('head-trans') or 'platysma' in n or 'open' in n and 'mouth' in n or 'parling' in n or 'part-later' in n: continue
        if NAME == 'girl' and any(q in n for q in ('corner-puller', 'angles-up', 'upward', 'hump-incr', 'opened')): continue
        k = d + '/' + n.replace('l-', '#-', 1) if n.startswith('l-') else d + '/' + n.replace('r-', '#-', 1) if n.startswith('r-') else d + '/' + n.replace('left', '#').replace('right', '#')
        A[k] = A.get(k, 0) + tgt(d + '/' + n)
for n in ['asian-male-old', 'asian-female-child', 'asian-female-young', 'universal-male-old-averagemuscle-maxweight'][1:3] if NAME == 'girl' else ['asian-male-old']: A['macrodetails/' + n] = tgt('macrodetails/' + n) - 0
K = list(A); A = np.stack([A[k] for k in K]); Pn = P0[idx]; print(NAME, '목표', len(K), '정점', len(idx))
C0 = Pn[inv[u]].mean(0); FT = np.concatenate([inv[u][T]] + [inv[e[1]][mh.tris(e[0])] for e in ey]); nh = len(T)
lm = np.load(W + '/face/lm.npz'); q0, q3 = lm[NAME + '0'][:468, :2], lm[NAME + '3'][:468, :2]; cs = ras.cams(NAME)
def detect(P, th, pitch):   # 점토 얼굴을 그려 같은 측정기로 잰다 → 얼굴 점이 놓인 면 · 무게중심
    c = ras.Cam(th, 95 * 1.0, 60, 0, 330, 330); R = mh.rot([1, 0, 0], pitch); Q = (P - C0) @ R.T * 1.0; col = np.tile([.72, .74, .78], (len(P), 1)); im, f = ras.draw(ras.Cam(th, 200, 60, 0, 330, 330), Q, FT, (0, 0, 660, 660), 1.3, col=col, bg=(120, 120, 120), amb=.45)
    q, M = measure.lm(im); 
    if q is None: cv2.imencode('.jpg', im)[1].tofile(W + '/face/fail.jpg'); raise SystemExit('얼굴을 못 찾음')
    q = np.array(q)[:468, :2]; uv, z = ras.Cam(th, 200, 60, 0, 330, 330).proj(Q); f, b, d = ras.raster(uv * 1.3, -z + 90, FT, 858, 858); xi = np.clip(np.round(q).astype(int), 0, 857); fi = f[xi[:, 1], xi[:, 0]]; bi = b[xi[:, 1], xi[:, 0]]; 
    bad = fi < 0
    if bad.any(): yy, xx = np.nonzero(f >= 0); from scipy.spatial import cKDTree; j = cKDTree(np.stack([xx, yy], 1)).query(q[bad])[1]; fi[bad] = f[yy[j], xx[j]]; bi[bad] = b[yy[j], xx[j]]
    return FT[fi], bi, im, q
OV = np.array([10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109])
EYE = np.array([33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246, 263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466]); MOU = np.array([61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 185, 40, 39, 37, 0, 267, 269, 270, 409, 78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 191, 80, 81, 82, 13, 312, 311, 310, 415]); BRO = np.array([70, 63, 105, 66, 107, 336, 296, 334, 293, 300, 46, 53, 52, 65, 55, 285, 295, 282, 283, 276]); NOS = np.array([1, 2, 4, 5, 6, 19, 94, 97, 98, 99, 168, 195, 197, 326, 327, 328, 48, 64, 278, 294, 129, 358, 45, 275, 115, 344])
wt0 = np.ones(468); wt0[EYE] = 3; wt0[MOU] = 2.2; wt0[NOS] = 2.5; wt0[BRO] = 1.6; wt0[OV] = 1.6; wt3 = wt0 * .5; wt3[OV] = .0
if NAME == 'admiral': wt3 *= .5
up = np.array([10, 338, 297, 332, 284, 109, 67, 103, 54, 151, 108, 337, 69, 299]); wt0[up] *= .25; wt3[up] = 0
if NAME != 'girl': lowf = np.array([152, 148, 176, 149, 150, 377, 400, 378, 379, 365, 136]); wt0[lowf] *= .5
w = np.zeros(len(K)); w0 = w.copy(); PITCH0 = dict(girl=17, sejong=1, admiral=1)[NAME]; pose = np.array([PITCH0, 0, 0, 40 / (np.ptp(Pn[:, 0]) + 1e-9) * 1.0, *q0.mean(0), *q3.mean(0), 36.])
def model(x, tri, bar, w): 
    P = Pn + np.tensordot(w, A, 1) if w is not None else Pn; L = (P[tri] * bar[..., None]).sum(1) - C0; return L
def views(L, p):
    R = mh.rot([1, 0, 0], p[0]) @ mh.rot([0, 1, 0], p[1]) @ mh.rot([0, 0, 1], p[2]); Q = L @ R.T * p[3]; o = []
    for th, c in ((0, p[4:6]), (p[8], p[6:8])): t = np.radians(th); o.append(np.stack([c[0] + Q[:, 0] * np.cos(t) - Q[:, 2] * np.sin(t), c[1] - Q[:, 1]], 1))
    return o
reg = np.array([1.6 if k.startswith('expression') else 2.2 if k.startswith('macro') else .9 for k in K])
for i, k in enumerate(K):
    if k.startswith('head') or 'trans-in' in k: reg[i] = 2
    if 'eye' in k and ('closure' in k or 'slit' in k): reg[i] = .8
    if k.startswith('mouth') or 'units/asian/mouth' in k: reg[i] = 2.4 if NAME == 'girl' else 1.4
CL = K.index('expression/units/asian/eye-#-closure')
for it in range(4):
    P = Pn + np.tensordot(w, A, 1); tri, bar, im, q = detect(P, 0, 0 if it == 0 else min(pose[0], 12)); L0 = (Pn[tri] * bar[..., None]).sum(1) - C0; LA = (A[:, tri] * bar[None, ..., None]).sum(2)
    for sub_ in range(5):   # 자세 ↔ 모양 무게를 번갈아 푼다 (무게는 0 이상)
        Lw = L0 + np.tensordot(w, LA, 1)
        def res(p): a, b = views(Lw, p); return np.concatenate([((a - q0) * wt0[:, None]).ravel(), ((b - q3) * wt3[:, None]).ravel(), [(p[8] - 33) * 60, p[1] * 20, p[2] * 20, (p[0] - PITCH0) * 40]])
        pose = least_squares(res, pose, x_scale=[5, 2, 2, 2, 3, 3, 3, 3, 5]).x; a, b = views(L0, pose); z = views(L0 * 0, pose)
        J = np.stack([np.concatenate([((u_ - z[0]) * wt0[:, None]).ravel(), ((v_ - z[1]) * wt3[:, None]).ravel()]) for u_, v_ in (views(l, pose) for l in LA)], 1); y = np.concatenate([((q0 - a) * wt0[:, None]).ravel(), ((q3 - b) * wt3[:, None]).ravel()]); lam = np.diag(reg * 14)
        H = J.T @ J + lam @ lam; ch = np.linalg.cholesky(H); w = np.minimum(nnls(ch.T, np.linalg.solve(ch, J.T @ y), maxiter=4000)[0], .7); w[CL] = np.clip(w[CL], 1., 1.) if NAME == 'girl' else np.clip(w[CL], .42, .5)
    a, b = views(L0 + np.tensordot(w, LA, 1), pose); print(it, 'px 앞', np.abs(a - q0).mean().round(2), '반쪽', np.abs(b - q3)[wt3 > 0].mean().round(2), '자세', pose.round(2))
print([(K[i], round(w[i], 2)) for i in np.argsort(-w)[:24]])
# 남은 차이(앞모습 가로 · 세로)를 부드럽게 마저 민다
P = Pn + np.tensordot(w, A, 1); L = L0 + np.tensordot(w, LA, 1); a, _ = views(L, pose); R = mh.rot([1, 0, 0], pose[0]) @ mh.rot([0, 1, 0], pose[1]) @ mh.rot([0, 0, 1], pose[2]); d = (q0 - a) / pose[3]; d3 = np.stack([d[:, 0], -d[:, 1], 0 * d[:, 0]], 1) @ R; good = np.ones(468, bool); good[OV] = False; good[up] = False
d3 = np.clip(d3, -.12, .12); from scipy.spatial import cKDTree; X = L + C0; k = cKDTree(X[good]); dd, j = k.query(P, k=12); s = .10; g = np.exp(-(dd / s) ** 2 / 2); sm = (d3[good][j] * g[..., None]).sum(1) / (g.sum(1, keepdims=True) + .25); P1 = P + sm * .8; print('마저 밂 mm', (np.linalg.norm(sm, axis=1).max() / 10 * 1000 * .1 * 10).round(1))
if NAME == 'girl':   # 감은 눈꺼풀이 불룩하지 않게: 눈 둘레만 고르고 조금 눌러 넣는다
    import sdf; X = (P1[tri] * bar[..., None]).sum(1); Ts = sdf.smooth_mesh(P1, FT[:nh], 6, .5)
    for e in ([159, 145, 33, 133], [386, 374, 263, 362]):
        c = X[e].mean(0); d = np.sqrt(((P1 - c) / [.17, .11, .2]) ** 2 @ np.ones(3)); g = np.exp(-d ** 4); g[np.unique(FT[nh:])] = 0; P1 = P1 + g[:, None] * (Ts - P1) * .8; P1[:, 2] -= g * .012
out = B0 = P0.copy(); out[idx] = P1; np.savez(W + f'/face/{NAME}.npz', P=out, pose=pose, idx=idx, C0=C0, K=np.array(K), w=w, FT=idx[FT], nh=nh)
ims = [im]
for th in (0, 36, 90):
    Q = (P1 - C0) @ R.T; ims.append(ras.draw(ras.Cam(th, 200, 60, 0, 330, 330), Q, FT, (0, 0, 660, 660), 1.3)[0])
sh = cv2.imdecode(np.fromfile(W + f'/od_{NAME}_sheet.jpg', np.uint8), 1)
for q in (q0, q3): c = q.mean(0).astype(int); r_ = 40; cr = sh[c[1] - r_:c[1] + r_, c[0] - r_:c[0] + r_]; ims.append(cv2.resize(cr, (858, 858), interpolation=cv2.INTER_CUBIC))
g = np.concatenate([np.concatenate([ims[4], ims[1], ims[3]], 1), np.concatenate([ims[5], ims[2], ims[0]], 1)]); cv2.imencode('.jpg', cv2.resize(g, None, fx=.7, fy=.7))[1].tofile(W + f'/face/fit_{NAME}.jpg')
# 그림과 같은 배율로 겹쳐 보기
o = []
for q, th in ((q0, 0), (q3, pose[8])):
    c = q.mean(0); r_ = 34; b = [int(c[0] - r_), int(c[1] - r_), int(c[0] + r_), int(c[1] + r_)]; Q = ((P1 - C0) @ R.T) * pose[3]; t = pose[4:6] if th == 0 else pose[6:8]; im, f = ras.draw(ras.Cam(th, 1, 1e6, 0, t[1], t[0]), Q, FT, b, 11, bg=(90, 90, 90)); cr = cv2.resize(sh[b[1]:b[3], b[0]:b[2]], None, fx=11, fy=11, interpolation=cv2.INTER_CUBIC); o += [cr, im, (cr * .5 + im * .5).astype(np.uint8)]
Q = ((P1 - C0) @ R.T) * pose[3]; im, f = ras.draw(ras.Cam(90 if NAME != 'admiral' else -90, 1, 1e6, 0, 34, 34), Q, FT, (0, 0, 68, 68), 11, bg=(90, 90, 90)); y0 = int(q0.mean(0)[1]) - 34; x0 = dict(girl=(370 + 575 // 4), sejong=360 + 700 // 4, admiral=410 + 430 // 4)[NAME] - 34; o += [cv2.resize(sh[y0:y0 + 68, x0:x0 + 68], None, fx=11, fy=11, interpolation=cv2.INTER_CUBIC), im, im * 0]
cv2.imencode('.jpg', cv2.resize(np.concatenate([np.concatenate(o[i:i + 3], 1) for i in (0, 3, 6)]), None, fx=.6, fy=.6, interpolation=cv2.INTER_AREA))[1].tofile(W + f'/face/cmp_{NAME}.jpg')
