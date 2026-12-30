import sys, numpy as np, cv2, os
o, *f = sys.argv[1:]; I = [cv2.imdecode(np.fromfile(x, np.uint8), 1) for x in f]; h = max(i.shape[0] for i in I); I = [i if i.shape[0] == h else cv2.resize(i, None, fx=h / i.shape[0], fy=h / i.shape[0]) for i in I]; cv2.imencode('.jpg', np.concatenate(I, 1), [1, 92])[1].tofile(o)
