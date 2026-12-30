import sys, time, pickle; t0 = time.time(); exec(open('girl.py', encoding='utf8').read()); Q, FT, nh, pose = head()
dz = sz(495) - Q[FT[:nh].ravel()][:, 2].max() + .006; Q[:, 2] += dz
f = FT; c = Q[f].mean(1); keep = ~((c[:, 1] < .752) | ((c[:, 2] < -.100) & (c[:, 1] < .82)) | ((c[:, 1] < .785) & (np.abs(c[:, 0]) > .052))); f = f[keep]
parts = {'cloth': cloth()}; print('천', len(parts['cloth'][0]), time.time() - t0); parts['hair'] = hair(); parts['book'] = book(); parts['stool'] = stool(); u = np.unique(f); r = -np.ones(len(Q), int); r[u] = np.arange(len(u)); parts['head'] = (Q[u], r[f]); print(time.time() - t0)
# 목 기둥 (머리 조각은 목 뒤가 비어 있다)
F = Field((-.06, .69, -.18), (.06, .89, -.04), .002); F.add(*tube([[0, .705, -.118, .0425, .044], [0, .76, -.114, .0415, .045], [0, .80, -.110, .042, .046], [0, .87, -.104, .043, .046]], up=(0, 0, 1), n=10)); np_, nt_ = F.mesh(); hp_, hf_ = parts['head']; parts['head'] = (np.concatenate([hp_, np_]), np.concatenate([hf_, nt_ + len(hp_)]))
# 손: 왼손(+x)을 놓고 좌우로 뒤집는다
H, hf, ax, pal, side, kn = hands(); s_ = .115 / .1 * .1 * 1.0; sc = .056 / np.linalg.norm(kn)
A1 = np.stack([ax, pal, np.cross(ax, pal)], 1); d = np.array([-.42, -.13, .90]); d /= np.linalg.norm(d); pn = np.array([-.42, .90, -.05]); pn -= d * (pn @ d); pn /= np.linalg.norm(pn); B1 = np.stack([d, pn, np.cross(d, pn)], 1); L = (H * sc) @ (B1 @ A1.T).T + [.141, .4465, .010]; ht = mh.tris(hf)
parts['handL'] = (L, ht); parts['handR'] = (L * [-1, 1, 1], ht[:, ::-1])
pickle.dump(parts, open(W + '/girl_parts.pkl', 'wb')); P = np.concatenate([p for p, t in parts.values()]); o = 0; T = []
for p, t in parts.values(): T.append(t + o); o += len(p)
T = np.concatenate(T); print(sculpt.iou(C, mask, P, T, [510, 510, 510, 516])); sculpt.over(C, mask, P, T, BOX, sheet, 2.2, W + '/girl_a.jpg'); print(time.time() - t0)
im, _ = ras.draw(ras.Cam(25, 431, 6.9, .81, 178, 170), P, T, (95, 290, 245, 360), 9); im2, _ = ras.draw(C[1], P, T, (410, 290, 560, 360), 9); cv2.imencode('.jpg', np.concatenate([im, im2]))[1].tofile(W + '/girl_h.jpg')
