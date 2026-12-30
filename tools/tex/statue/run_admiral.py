import sys, time, pickle, os; t0 = time.time(); exec(open('admiral.py', encoding='utf8').read()); Q, FT, nh = head()
c = Q[FT].mean(1); f = FT[~((c[:, 1] < 1.38) | (np.abs(c[:, 0]) > .13) | (c[:, 2] < -.035) | (c[:, 1] > 1.625))]; u = np.unique(f); r = -np.ones(len(Q), int); r[u] = np.arange(len(u)); parts = {}
only = sys.argv[2].split(',') if len(sys.argv) > 2 else None
if only and os.path.exists(W + '/admiral_parts.pkl'): parts = pickle.load(open(W + '/admiral_parts.pkl', 'rb'))
zc = Q[(np.abs(Q[:, 0]) < .02) & (Q[:, 1] > 1.41) & (Q[:, 1] < 1.44)][:, 2].max(); print('턱', zc, '얼굴', Q[u].min(0).round(3), Q[u].max(0).round(3))
order = ['cloth', 'skirt', 'pauld', 'cape', 'nguard', 'helmet', 'finial', 'beard', 'sword', 'plate', 'head', 'handL', 'handR']
for k in order[:10]:
    if not only or k in only: parts[k] = globals()[k](*([zc] if k == 'beard' else [])); print(k, len(parts[k][0]), round(time.time() - t0, 1), flush=True)
F = Field((-.09, 1.30, -.13), (.09, 1.60, .05), .0026); F.add(*tube([[0, 1.32, -.03, .06, .062], [0, 1.40, -.03, .06, .06], [0, 1.48, -.025, .07, .07], [0, 1.58, -.015, .07, .08]], up=(0, 0, 1), n=12)); np_, nt_ = F.mesh(); parts['head'] = (np.concatenate([Q[u], np_]), np.concatenate([r[f], nt_ + len(u)]))
g = SP(1.016); d_ = np.array([-.30, .02, .95]); d_ /= np.linalg.norm(d_); n_ = np.array([.95, 0, .30]); n_ -= d_ * (n_ @ d_); n_ /= np.linalg.norm(n_); H = hands((66, 80, 42), (14, 20, 20)); parts['handR'] = put_hand(*H, d_, n_, g - d_ * .104 - n_ * .041, .128, True)
H = hands((84, 98, 58), (8, 44, 44)); parts['handL'] = put_hand(*H, (-.10, -.93, .36), (-.95, .10, .0), (.314, .848, .078), .134, False)
parts = {k: parts[k] for k in order}; pickle.dump(parts, open(W + '/admiral_parts.pkl', 'wb')); P = np.concatenate([p for p, t in parts.values()]); o = 0; T = []
for p, t in parts.values(): T.append(t + o); o += len(p)
T = np.concatenate(T); print(sculpt.iou(C, mask, P, T, [437] * 4)); sculpt.over(C, mask, P, T, BOX, sheet, 2.2, W + '/admiral_a.jpg'); print(time.time() - t0)
