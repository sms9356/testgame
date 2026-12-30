# 네 방향 그림에서 동상 윤곽 따기 (3배로 키워 배경 색과의 차이 + GrabCut) → work/mask_<이름>.npz (view 0 앞 · 1 옆 · 2 뒤 · 3 반쪽, 3배 크기)
import numpy as np, cv2, sys, os
W = sys.argv[1]; REF = sys.argv[2]; cv2.setNumThreads(4)
for n in ('girl', 'sejong', 'admiral'):
    im = cv2.imdecode(np.fromfile(f'{REF}/od_{n}_sheet.webp', np.uint8), 1); a = cv2.imdecode(np.fromfile(f'{REF}/../outdoor_shots/sil_{n}.jpg', np.uint8), 0) if 0 else None
    z = np.load(f'{REF}/../outdoor_shots/sil_{n}.npz'); m0 = np.concatenate([z[f'arr_{i}'] for i in range(4)], 1) > 0
    I = cv2.resize(im, None, fx=3, fy=3, interpolation=cv2.INTER_CUBIC); M0 = cv2.resize(m0.astype(np.uint8), None, fx=3, fy=3, interpolation=cv2.INTER_NEAREST)
    k = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1)); G = np.full(M0.shape, cv2.GC_BGD, np.uint8); G[cv2.dilate(M0, k(12)) > 0] = cv2.GC_PR_BGD; G[M0 > 0] = cv2.GC_PR_FGD; G[cv2.erode(M0, k(14)) > 0] = cv2.GC_FGD
    out = np.zeros_like(M0)
    for v in range(4):
        x0, x1 = v * 1008, (v + 1) * 1008; b = np.zeros((1, 65)); f = np.zeros((1, 65)); g = G[:, x0:x1].copy(); cv2.grabCut(I[:, x0:x1].copy(), g, None, b, f, 4, cv2.GC_INIT_WITH_MASK); out[:, x0:x1] = (g == 1) | (g == 3)
    out = cv2.morphologyEx(out, cv2.MORPH_OPEN, k(1)); np.savez_compressed(f'{W}/mask_{n}.npz', m=out.astype(bool)); o = I.copy(); c, _ = cv2.findContours(out, cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE); cv2.drawContours(o, c, -1, (0, 0, 255), 2)
    cv2.imencode('.jpg', cv2.resize(o, (2016, 1134), interpolation=cv2.INTER_AREA))[1].tofile(f'{W}/mask_{n}.jpg')
