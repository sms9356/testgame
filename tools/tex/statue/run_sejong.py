import sys, time, pickle; t0 = time.time(); exec(open('sejong.py', encoding='utf8').read()); Q, FT, nh = head()
c = Q[FT].mean(1); f = FT[~((c[:, 1] < 1.10) | ((c[:, 1] < 1.17) & (c[:, 2] < -.17)) | (np.abs(c[:, 0]) > .14))]; u = np.unique(f); r = -np.ones(len(Q), int); r[u] = np.arange(len(u)); parts = {}
only = sys.argv[2].split(',') if len(sys.argv) > 2 else None; import os
if only and os.path.exists(W + '/sejong_parts.pkl'): parts = pickle.load(open(W + '/sejong_parts.pkl', 'rb'))
for k, g in (('cloth', cloth), ('shoes', shoes), ('belt', belt), ('hat', hat), ('wings', wings), ('beard', beard), ('book', book), ('throne', throne), ('plate', plate)):
    if not only or k in only: parts[k] = g(*([Q[(np.abs(Q[:, 0]) < .02) & (Q[:, 1] > 1.165) & (Q[:, 1] < 1.19)][:, 2].max()] if k == 'beard' else [])); print(k, len(parts[k][0]), round(time.time() - t0, 1), flush=True)
F = Field((-.09, 1.05, -.30), (.09, 1.33, -.08), .0026); F.add(*tube([[0, 1.06, -.215, .062, .064], [0, 1.16, -.208, .062, .062], [0, 1.24, -.200, .062, .066], [0, 1.31, -.190, .066, .07]], up=(0, 0, 1), n=12)); np_, nt_ = F.mesh(); parts['head'] = (np.concatenate([Q[u], np_]), np.concatenate([r[f], nt_ + len(u)]))
H = hands((.18, .22, .16), thumb=-6); parts['handR'] = put_hand(*H, (-.36, .38, .84), (.88, .10, .46), (-.338, .912, .184), .108, True)
H = hands((.42, .50, .4), thumb=4); parts['handL'] = put_hand(*H, (-.80, -.02, .60), (.05, .99, .10), (.300, .698, .060), .100, False)
order = ['cloth', 'shoes', 'belt', 'hat', 'wings', 'beard', 'book', 'throne', 'plate', 'head', 'handL', 'handR']; parts = {k: parts[k] for k in order}; pickle.dump(parts, open(W + '/sejong_parts.pkl', 'wb'))
P = np.concatenate([p for p, t in parts.values()]); o = 0; T = []
for p, t in parts.values(): T.append(t + o); o += len(p)
T = np.concatenate(T); print(sculpt.iou(C, mask, P, T, [546, 546, 546, 548])); sculpt.over(C, mask, P, T, BOX, sheet, 1.9, W + '/sejong_a.jpg'); print(time.time() - t0)
