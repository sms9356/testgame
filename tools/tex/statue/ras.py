# 삼각형 그리기(node 도우미) · 점토 그림 · 시트 카메라
import numpy as np, subprocess, os, struct, atexit
HERE = os.path.dirname(os.path.abspath(__file__)); _D = None
def raster(XY, Z, T, w, h):
    """→ 면 번호(-1 = 빈 곳), 무게중심 좌표, 깊이"""
    global _D
    if _D is None: _D = subprocess.Popen(['node', HERE + '/rasterd.mjs'], stdin=subprocess.PIPE, stdout=subprocess.PIPE); atexit.register(lambda: (_D.stdin.close(), _D.wait(5)))
    m = np.array([w, h, len(XY), len(T)], np.int32).tobytes() + np.ascontiguousarray(XY, np.float64).tobytes() + np.ascontiguousarray(Z, np.float64).tobytes() + np.ascontiguousarray(T, np.int32).tobytes()
    _D.stdin.write(np.int32(len(m)).tobytes() + m); _D.stdin.flush(); n = w * h; r = np.frombuffer(_D.stdout.read(24 * n), np.uint8)
    return r[:4 * n].view(np.int32).reshape(h, w).copy(), r[4 * n:16 * n].view(np.float32).reshape(h, w, 3).copy(), r[16 * n:].view(np.float64).reshape(h, w).copy()
def vnormals(P, T):
    n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); N = np.stack([sum(np.bincount(T[:, k], n[:, c], len(P)) for k in range(3)) for c in range(3)], 1); return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
class Cam:
    """시트의 한 방향: th = 카메라가 선 쪽(0 앞, 90 = 상의 왼손 쪽(+x), 180 뒤), s = z 0 에서 px/m, D 거리, yh 눈높이, v0 눈높이의 줄, cx 가운데 칸"""
    def __init__(s, th, k, D, yh, v0, cx): s.th, s.s, s.D, s.yh, s.v0, s.cx = th, k, D, yh, v0, cx
    def view(s, P): t = np.radians(s.th); c, q = np.cos(t), np.sin(t); return np.stack([P[..., 0] * c - P[..., 2] * q, P[..., 1], P[..., 0] * q + P[..., 2] * c], -1)
    def proj(s, P): V = s.view(P); k = s.s / (1 - V[..., 2] / s.D); return np.stack([s.cx + V[..., 0] * k, s.v0 - (V[..., 1] - s.yh) * k], -1), V[..., 2]
    def eye(s): t = np.radians(s.th); return np.array([np.sin(t) * s.D, s.yh, np.cos(t) * s.D])
def draw(cam, P, T, box, k=4, col=None, N=None, bg=(214, 214, 212), base=(.62, .62, .60), spec=.12, amb=.30):
    """box = 시트 칸(x0, y0, x1, y1), k 배로 키워 점토 그림 → (h, w, 3) uint8 BGR, 면 번호"""
    uv, z = cam.proj(P); w, h = int((box[2] - box[0]) * k), int((box[3] - box[1]) * k); XY = (uv - [box[0], box[1]]) * k; f, b, d = raster(XY, -z + 50, T, w, h)
    N = vnormals(P, T) if N is None else N; m = f >= 0; t = T[f[m]]; n = (N[t] * b[m][..., None]).sum(1); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); n = cam.view(n)
    I = np.zeros(len(n)) + amb * (.6 + .4 * n[:, 1])
    for L, q in (((-.45, .75, .6), .62), ((.75, .35, .5), .22), ((0, .2, 1), .16)): L = np.array(L) / np.linalg.norm(L); I += q * np.maximum(n @ L, 0); H = L + [0, 0, 1]; H /= np.linalg.norm(H); I += spec * q * np.maximum(n @ H, 0) ** 24
    c = np.array(base) if col is None else (col[t] * b[m][..., None]).sum(1); im = np.zeros((h, w, 3)); im[:] = np.array(bg) / 255; im[m] = np.clip(I[:, None] * c, 0, 1); return (np.clip(im, 0, 1) ** (1 / 1.6 if col is None else 1) * 255).astype(np.uint8), f
CAM = {}
def cams(n):
    D = dict(girl=(427, 9.5, .96, 113, (171.5, 504.2, 839, 1161.1), (0, 90, 180, 31)), sejong=(270, 13.5, 1.3, 191, (180.4, 507.4, 830.0, 1158.5), (0, 90, 180, 27)), admiral=(218, 30, .3, 373.4, (168.5, 505.25, 839.4, 1176.75), (0, -90, 180, 30)))[n]
    return [Cam(D[5][i], D[0], D[1], D[2], D[3], D[4][i]) for i in range(4)]
