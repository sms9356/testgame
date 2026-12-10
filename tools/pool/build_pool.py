# 수영장 리모델 (2008 · 밤) — Blender 5.3 에서 짓고 · 둘째 UV · AO/조명맵 굽기 · 환경 파노라마 · GLB 내보내기
#   좌표: 게임 좌표 (x 동, y 위(6층 바닥 기준), z 남) 로 적고 Blender (x - CX, -(z - CZ), y) 로 바꾼다. 게임은 루트를 (CX, 0, CZ) 에 둔다
#   묶음(= 재질 = 드로콜): deck · basin · wain (타일 + 둘째 UV 굽기) · steel · paint · rope · sign · decal · cut · lens
#   실행 (라이브 창 작업 대기열 또는 -b):  REPO = 'C:/.../tg-pool/'; STAGE = 'build' | 'uv2' | 'bake' | 'env' | 'export' | 'snap'
import bpy, bmesh, math, os, sys, json, time
from mathutils import Vector, Matrix
REPO = globals().get('REPO') or os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')).replace('\\', '/') + '/'
TOOLS = REPO + 'tools/pool/'; TEX = REPO + 'assets/models/pool/'
WORK = globals().get('WORK') or 'C:/Users/sms93/AppData/Local/Temp/claude/s/969344778271/scratchpad/pool/'
LIVE = globals().get('LIVE') or 'C:/Users/sms93/AppData/Local/Temp/claude/s/969344778271/scratchpad/liveimg/'
sys.path.insert(0, TOOLS)
import importlib, layout; importlib.reload(layout)
from layout import DECAL, DECAL_W, SIGN, SIGN_W, CUT, CUT_W, uv as auv
CX, CZ = -42.0, 40.0
X0, X1, ZS, ZN, H = -49.7, -34.3, 30.3, 50.0, 6.4          # 홀 안쪽 벽면 (서 · 동 · 남 · 북) · 천장
BX0, BX1, BZ0, BZ1 = -45.6, -37.4, 32.0, 45.5              # 수조
YS, YN, WL, WFULL = -1.4, -1.6, -1.3, -.16                 # 수조 바닥 (남 얕은 쪽 → 북 깊은 쪽) · 물 빠진 수위 · 가득 찬 수위
LW = (BX1 - BX0) / 4
DECK_Y = .01
def floor_y(z): return YS + (YN - YS) * min(1, max(0, (z - BZ0) / (BZ1 - BZ0)))
def B(p): return Vector((p[0] - CX, -(p[2] - CZ), p[1]))

# ── 정점 누적기: 면마다 정점 · UV · 정점색 (나중에 겹친 정점을 합친다) ──
class Acc:
    def __init__(s, name): s.name = name; s.v = []; s.f = []; s.uv = []; s.col = []
    def face(s, pts, uvs=None, col=(1, 1, 1)):
        i0 = len(s.v); s.v.extend(Vector(p) for p in pts); s.f.append(list(range(i0, i0 + len(pts))))
        s.uv.append(uvs or [(0, 0)] * len(pts)); c = (col[0], col[1], col[2], 1.); s.col.append([c] * len(pts))
    def tris(s): return sum(len(f) - 2 for f in s.f)
G = {}
def acc(name): return G.setdefault(name, Acc(name))
def srgb(h): c = [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]; return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)
def _n(p): return Vector(p[1]) - Vector(p[0])

def world_uv(pts, P=1., mode=None):
    a, b, c = Vector(pts[0]), Vector(pts[1]), Vector(pts[2]); n = (b - a).cross(c - a)
    ax = mode or max(range(3), key=lambda i: abs(n[i]))
    if ax == 1: return [(p[0] / P, -p[2] / P) for p in pts]
    if ax == 0: return [(-p[2] / P * (1 if n[0] > 0 else -1), p[1] / P) for p in pts]
    return [(p[0] / P * (1 if n[2] > 0 else -1), p[1] / P) for p in pts]
def quad(g, pts, uvs='world', P=1., col=(1, 1, 1)):
    if uvs == 'world': uvs = world_uv(pts, P)
    elif isinstance(uvs, tuple) and len(uvs) == 2 and isinstance(uvs[0], str):   # ('decal', 'lane') 아틀라스 칸 전체
        W = {'decal': DECAL_W, 'sign': SIGN_W, 'cut': CUT_W}[uvs[0]]; R = {'decal': DECAL, 'sign': SIGN, 'cut': CUT}[uvs[0]][uvs[1]]
        uvs = [auv(R, W, 0, 0), auv(R, W, 1, 0), auv(R, W, 1, 1), auv(R, W, 0, 1)]
    acc(g).face(pts, uvs, col)
def rect(g, o, u, v, uvs='world', P=1., col=(1, 1, 1)):   # o, o+u, o+u+v, o+v · 법선 = u × v
    o, u, v = Vector(o), Vector(u), Vector(v); quad(g, [o, o + u, o + u + v, o + v], uvs, P, col)
def box(g, x0, x1, y0, y1, z0, z1, P=1., col=(1, 1, 1), skip=(), uvs=None):
    V = lambda x, y, z: Vector((x, y, z))
    F = {'+y': [V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0), V(x0, y1, z0)], '-y': [V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1)],
         '+x': [V(x1, y0, z1), V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1)], '-x': [V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0)],
         '+z': [V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1)], '-z': [V(x1, y0, z0), V(x0, y0, z0), V(x0, y1, z0), V(x1, y1, z0)]}
    for k, pts in F.items():
        if k in skip: continue
        quad(g, pts, (uvs or {}).get(k, 'world'), P, col)
def xform_box(g, M, sx, sy, sz, col=(1, 1, 1), P=1., uvs=None, skip=()):   # 가운데 원점 상자를 행렬 M 으로 (회전 소품)
    s = len(acc(g).f); box(g, -sx / 2, sx / 2, -sy / 2, sy / 2, -sz / 2, sz / 2, P, col, skip, uvs)
    A = acc(g)
    for f in A.f[s:]:
        for i in f: A.v[i] = M @ A.v[i]
def M_at(x, y, z, ry=0., rx=0., rz=0.):
    return Matrix.Translation((x, y, z)) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(rz, 4, 'Z')

def smooth_path(pts, rf=.08, seg=4):
    P = [Vector(p) for p in pts]
    if len(P) < 3: return P
    out = [P[0]]
    for i in range(1, len(P) - 1):
        a, b, c = P[i - 1], P[i], P[i + 1]; d1 = min(rf, (b - a).length / 2); d2 = min(rf, (c - b).length / 2)
        p0 = b + (a - b).normalized() * d1; p2 = b + (c - b).normalized() * d2
        for k in range(seg + 1):
            t = k / seg; out.append((1 - t) ** 2 * p0 + 2 * (1 - t) * t * b + t * t * p2)
    out.append(P[-1]); return out
def tube(g, pts, r, n=8, col=(1, 1, 1), caps=True, rf=.08, seg=4):
    P = smooth_path(pts, rf, seg); T = []
    for i in range(len(P)):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); T.append(t)
    up = Vector((0, 1, 0)) if abs(T[0].y) < .9 else Vector((1, 0, 0)); N0 = T[0].cross(up).normalized(); rings = []; Nn = N0
    for i, p in enumerate(P):
        if i: Nn = (Nn - T[i] * Nn.dot(T[i])).normalized()
        Bn = T[i].cross(Nn); rings.append([p + (Nn * math.cos(a) + Bn * math.sin(a)) * r for a in [k / n * 2 * math.pi for k in range(n)]])
    L = 0.
    for i in range(len(P) - 1):
        l2 = L + (P[i + 1] - P[i]).length
        for k in range(n):
            k2 = (k + 1) % n; quad(g, [rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k]], [(k / n, L), ((k + 1) / n, L), ((k + 1) / n, l2), (k / n, l2)], col=col)
        L = l2
    if caps:
        acc(g).face(list(reversed(rings[0])), [(.5, .5)] * n, col); acc(g).face(rings[-1], [(.5, .5)] * n, col)
def cyl(g, a, b, r, n=8, col=(1, 1, 1), caps=True): tube(g, [a, b], r, n, col, caps)
def disc(g, c, nrm, r, n=16, uvr=None, col=(1, 1, 1)):
    c, nrm = Vector(c), Vector(nrm).normalized(); up = Vector((0, 1, 0)) if abs(nrm.y) < .9 else Vector((0, 0, 1))
    u = up.cross(nrm).normalized(); v = nrm.cross(u); pts = []; uvs = []
    for k in range(n):
        a = k / n * 2 * math.pi; pts.append(c + (u * math.cos(a) + v * math.sin(a)) * r)
        if uvr: W = {'sign': SIGN_W}[uvr[0]]; R = SIGN[uvr[1]]; uvs.append(auv(R, W, .5 + .5 * math.cos(a), .5 + .5 * math.sin(a)))
    acc(g).face(pts, uvs or None, col)

# ═════════ 짓기 ═════════
def build():
    G.clear()
    WHITE, NAVY, REDP, BLUEP, GREY, DARK = srgb(0xe8e6de), srgb(0x22407a), srgb(0xb8241c), srgb(0x2a5ab0), srgb(0x8a9094), srgb(0x34383a)
    # 1) 데크: 홀 전체 − (수조 + 마감석 + 배수로) · 높이 DECK_Y
    ix0, ix1, iz0, iz1 = BX0 - .55, BX1 + .55, BZ0 - .3, BZ1 + .3
    for x0, x1, z0, z1 in [(X0, X1, ZS, iz0), (X0, X1, iz1, ZN), (X0, ix0, iz0, iz1), (ix1, X1, iz0, iz1)]:
        nx, nz = max(1, round((x1 - x0) / 2)), max(1, round((z1 - z0) / 2))   # 2m 격자 (조명맵 · 안개 보간)
        for i in range(nx):
            for j in range(nz):
                a0, a1, b0, b1 = x0 + (x1 - x0) * i / nx, x0 + (x1 - x0) * (i + 1) / nx, z0 + (z1 - z0) * j / nz, z0 + (z1 - z0) * (j + 1) / nz
                quad('deck', [(a0, DECK_Y, b1), (a1, DECK_Y, b1), (a1, DECK_Y, b0), (a0, DECK_Y, b0)])
    # 2) 마감석 (둥근 코핑 · 폭 30cm): 단면 (바깥으로 d, 높이 y) 를 수조 둘레로 돌린다
    prof = [(.30, DECK_Y), (.30, .03), (.05, .03), (.025, .026), (.008, .016), (0., 0.)]
    def ring_pts(d, y): return [(BX0 - d, y, BZ0 - d), (BX1 + d, y, BZ0 - d), (BX1 + d, y, BZ1 + d), (BX0 - d, y, BZ1 + d)]
    for (d0, y0), (d1, y1) in zip(prof, prof[1:]):
        A, Bq = ring_pts(d0, y0), ring_pts(d1, y1)
        for k in range(4):
            k2 = (k + 1) % 4; pts = [A[k], A[k2], Bq[k2], Bq[k]]
            L = (Vector(A[k2]) - Vector(A[k])).length; L2 = (Vector(Bq[k2]) - Vector(Bq[k])).length
            uvs = [(0, d0 * 2.2), (L, d0 * 2.2), ((L + L2) / 2 + (L2 - L) / 2, d1 * 2.2), ((L - L2) / 2, d1 * 2.2)]
            quad('deck', pts, uvs)
    # 3) 배수로 (긴 변 · 폭 25cm · 깊이 11cm) + 그레이팅 (1m 칸마다 알파 테스트)
    for gx0, gx1 in [(BX0 - .55, BX0 - .3), (BX1 + .3, BX1 + .55)]:
        quad('deck', [(gx0, -.10, iz1), (gx1, -.10, iz1), (gx1, -.10, iz0), (gx0, -.10, iz0)])
        rect('deck', (gx0, -.10, iz1), (0, 0, iz0 - iz1), (0, DECK_Y + .10, 0))             # 서쪽 벽 (+x 를 본다)
        rect('deck', (gx1, -.10, iz0), (0, 0, iz1 - iz0), (0, DECK_Y + .10, 0))             # 동쪽 벽 (−x)
        rect('deck', (gx0, -.10, iz0), (gx1 - gx0, 0, 0), (0, DECK_Y + .10, 0))             # 남쪽 끝 (+z)
        rect('deck', (gx1, -.10, iz1), (gx0 - gx1, 0, 0), (0, DECK_Y + .10, 0))             # 북쪽 끝 (−z)
        n = round(iz1 - iz0)
        for k in range(n):
            za, zb = iz0 + (iz1 - iz0) * k / n, iz0 + (iz1 - iz0) * (k + 1) / n
            R = CUT['grate']; quad('cut', [(gx0, DECK_Y - .004, zb), (gx1, DECK_Y - .004, zb), (gx1, DECK_Y - .004, za), (gx0, DECK_Y - .004, za)],
                                   [auv(R, CUT_W, 0, 0), auv(R, CUT_W, 0, 1), auv(R, CUT_W, 1, 1), auv(R, CUT_W, 1, 0)])
    # 4) 수조: 바닥 (남 −1.4 → 북 −1.6 경사) · 네 벽 (바닥 → 0)
    NZ = 6
    for j in range(NZ):
        za, zb = BZ0 + (BZ1 - BZ0) * j / NZ, BZ0 + (BZ1 - BZ0) * (j + 1) / NZ
        for i in range(2):
            xa, xb = BX0 + (BX1 - BX0) * i / 2, BX0 + (BX1 - BX0) * (i + 1) / 2
            quad('basin', [(xa, floor_y(zb), zb), (xb, floor_y(zb), zb), (xb, floor_y(za), za), (xa, floor_y(za), za)])
    for j in range(NZ):
        za, zb = BZ0 + (BZ1 - BZ0) * j / NZ, BZ0 + (BZ1 - BZ0) * (j + 1) / NZ
        quad('basin', [(BX0, floor_y(zb), zb), (BX0, floor_y(za), za), (BX0, 0, za), (BX0, 0, zb)])          # 서벽 (+x 를 본다)
        quad('basin', [(BX1, floor_y(za), za), (BX1, floor_y(zb), zb), (BX1, 0, zb), (BX1, 0, za)])          # 동벽
    for i in range(2):
        xa, xb = BX0 + (BX1 - BX0) * i / 2, BX0 + (BX1 - BX0) * (i + 1) / 2
        quad('basin', [(xa, YS, BZ0), (xb, YS, BZ0), (xb, 0, BZ0), (xa, 0, BZ0)])                              # 남벽 (+z)
        quad('basin', [(xb, YN, BZ1), (xa, YN, BZ1), (xa, 0, BZ1), (xb, 0, BZ1)])                              # 북벽 (−z)
    # 수중등 렌즈 (긴 벽 4개씩) + 스테인리스 테
    for s, x in ((1, BX0 + .012), (-1, BX1 - .012)):
        for z in (34, 37.2, 40.4, 43.6):
            disc('lens', (x, -.8, z), (s, 0, 0), .13, 16, ('sign', 'lens'))
            tube('steel', [(x - s * .01, -.8 + .15 * math.cos(a), z + .15 * math.sin(a)) for a in [k / 12 * 2 * math.pi for k in range(13)]], .012, 4, caps=False, rf=.0)
    # 주 배수구 틀 (게임의 배수구 철망 둘레)
    fy = floor_y(44.85) + .006
    for x0, x1, z0, z1 in [(-41.86, -41.14, 44.49, 44.55), (-41.86, -41.14, 45.15, 45.21), (-41.86, -41.8, 44.55, 45.15), (-41.2, -41.14, 44.55, 45.15)]:
        box('steel', x0, x1, fy - .006, fy + .012, z0, z1)
    # 5) 벽 징두리 타일 (높이 1.5m · 벽면에서 2.5cm · 개구부 피함)
    TW, TH = .025, 1.5
    def wain(axis, face, a0, a1, sgn):   # axis 'x': 벽이 x=face (방향 sgn = 홀 쪽), 구간 z a0..a1 / 'z': 벽이 z=face, 구간 x a0..a1
        f2 = face + sgn * TW
        if axis == 'x':
            pts = [(f2, 0, a1), (f2, 0, a0), (f2, TH, a0), (f2, TH, a1)] if sgn > 0 else [(f2, 0, a0), (f2, 0, a1), (f2, TH, a1), (f2, TH, a0)]
            L = a1 - a0; u0 = a0 / 1.5
            quad('wain', pts, [(u0, 0), (u0 + L / 1.5, 0), (u0 + L / 1.5, 1), (u0, 1)])
            quad('wain', [(face, TH, a0), (face, TH, a1), (f2, TH, a1), (f2, TH, a0)] if sgn > 0 else [(f2, TH, a0), (f2, TH, a1), (face, TH, a1), (face, TH, a0)], [(0, .96)] * 4)
            for z, s2 in ((a0, -1), (a1, 1)): quad('wain', [(face, 0, z), (f2, 0, z), (f2, TH, z), (face, TH, z)] if s2 * sgn > 0 else [(f2, 0, z), (face, 0, z), (face, TH, z), (f2, TH, z)], [(0, 0), (.02, 0), (.02, 1), (0, 1)])
            cap = (min(face, f2 + sgn * .012), max(face, f2 + sgn * .012)); box('wain', cap[0], cap[1], TH, TH + .03, a0, a1, uvs={k: [(0, .97)] * 4 for k in ('+y', '-y', '+x', '-x', '+z', '-z')})
        else:
            pts = [(a0, 0, f2), (a1, 0, f2), (a1, TH, f2), (a0, TH, f2)] if sgn > 0 else [(a1, 0, f2), (a0, 0, f2), (a0, TH, f2), (a1, TH, f2)]
            L = a1 - a0; u0 = a0 / 1.5
            quad('wain', pts, [(u0, 0), (u0 + L / 1.5, 0), (u0 + L / 1.5, 1), (u0, 1)])
            quad('wain', [(a0, TH, f2), (a1, TH, f2), (a1, TH, face), (a0, TH, face)] if sgn > 0 else [(a0, TH, face), (a1, TH, face), (a1, TH, f2), (a0, TH, f2)], [(0, .96)] * 4)
            for x, s2 in ((a0, -1), (a1, 1)): quad('wain', [(x, 0, f2), (x, 0, face), (x, TH, face), (x, TH, f2)] if s2 * sgn > 0 else [(x, 0, face), (x, 0, f2), (x, TH, f2), (x, TH, face)], [(0, 0), (.02, 0), (.02, 1), (0, 1)])
            cap = (min(face, f2 + sgn * .012), max(face, f2 + sgn * .012)); box('wain', a0, a1, TH, TH + .03, cap[0], cap[1], uvs={k: [(0, .97)] * 4 for k in ('+y', '-y', '+x', '-x', '+z', '-z')})
    for a0, a1 in [(ZS, 34.0), (36.6, ZN)]: wain('x', X0, a0, a1, 1)
    for a0, a1 in [(ZS, 36.94), (39.06, ZN)]: wain('x', X1, a0, a1, -1)
    for a0, a1 in [(X0 + TW, -45.30), (-43.70, -38.30), (-36.70, X1 - TW)]: wain('z', ZS, a0, a1, 1)
    for a0, a1 in [(X0 + TW, -41.06), (-38.94, X1 - TW)]: wain('z', ZN, a0, a1, -1)
    # 6) 관람석 (서쪽 3단 · 계단 타일 = deck) + 플라스틱 의자 21개 + 앞 난간
    for k in range(3):
        w = 2.2 - k * .7; box('deck', X0, X0 + w, 0, .42 * (k + 1), 37.4, 46.6, skip=('-y', '-x'))
    for k in range(3):
        for q in range(7):
            x, y, z = X0 + 2.2 - k * .7 - .24, .42 * (k + 1), 38.0 + q * 1.35
            broken = (k, q) in ((1, 2), (0, 5)); c = srgb(0xc86a2a) if (k, q) == (2, 4) else BLUEP
            M = M_at(x, y, z, 0)
            xform_box('paint', M @ Matrix.Translation((-.02, .06, 0)), .38, .045, .42, c, .5)
            if not broken: xform_box('paint', M @ Matrix.Translation((-.21, .26, 0)) @ Matrix.Rotation(-.12, 4, 'Z'), .04, .34, .42, c, .5)
            xform_box('paint', M @ Matrix.Translation((-.02, .02, 0)), .1, .05, .1, DARK, .5)
    xr = X0 + 2.65
    tube('steel', [(xr, 1.0, 37.4), (xr, 1.0, 46.6)], .024, 8)
    for z in (37.4, 39.7, 42.0, 44.3, 46.6): cyl('steel', (xr, 0, z), (xr, 1.0, z), .021, 8)
    tube('steel', [(xr, .5, 37.4), (xr, .5, 46.6)], .016, 6)
    # 7) 스테인리스 사다리 4 (곡선 손잡이 2 · 발판 3)
    def ladder(x, z, nx, nz):   # 벽 위치 (x, z), 수조 안쪽 방향 (nx, nz)
        out_ = Vector((-nx, 0, -nz)); side = Vector((nz, 0, -nx)); y0 = floor_y(z)
        for s in (-.25, .25):
            o = Vector((x, 0, z)) + side * s
            P = [o + out_ * .45 + Vector((0, DECK_Y, 0)), o + out_ * .45 + Vector((0, .86, 0)), o + out_ * .18 + Vector((0, .98, 0)), o - out_ * .08 + Vector((0, .62, 0)),
                 o - out_ * .14 + Vector((0, .05, 0)), o - out_ * .14 + Vector((0, y0 + .55, 0)), o - out_ * .02 + Vector((0, y0 + .45, 0))]
            tube('steel', P, .021, 8, rf=.16, seg=4)
            disc('steel', o + out_ * .45 + Vector((0, DECK_Y + .004, 0)), (0, 1, 0), .045, 12)
        for r in range(3):
            y = -.3 - r * .3; c = Vector((x, y, z)) - out_ * .085
            M = Matrix.Translation(c) @ Matrix.Rotation(math.atan2(nx, nz), 4, 'Y'); xform_box('steel', M, .5, .035, .14)
        cw = Vector((x, 0, z)) - out_ * .004   # 발판 아래 녹물 (수조 벽)
        rect('decal', cw - side * .3 + Vector((0, -1.0, 0)), side * .6, Vector((0, .85, 0)), ('decal', 'rust'))
    ladder(BX0 + .9, BZ0, 0, 1); ladder(BX1 - .9, BZ0, 0, 1); ladder(BX0, 44.3, 1, 0); ladder(BX1, 44.3, -1, 0)
    # 8) 출발대 4 (북쪽 · 레인 번호판 · 배영 손잡이)
    for k in range(4):
        x = BX0 + (k + .5) * LW; zb = BZ1 + .02
        box('paint', x - .26, x + .26, DECK_Y, .62, zb + .08, zb + .5, .5, WHITE)                       # 기둥
        M = M_at(x, .66, zb + .2, 0, -.17); xform_box('paint', M, .56, .05, .62, NAVY, .5)                 # 기울어진 윗판 (앞이 낮다)
        box('paint', x - .28, x + .28, .6, .64, zb + .46, zb + .52, .5, WHITE)
        tube('steel', [(x - .22, .5, zb + .08), (x - .22, .5, zb - .03), (x + .22, .5, zb - .03), (x + .22, .5, zb + .08)], .013, 6, rf=.04)   # 배영 손잡이 (가로)
        rect('sign', (x + .12, .24, zb + .078), (-.24, 0, 0), (0, .24, 0), ('sign', 'num%d' % (k + 1)))   # 앞면 번호 (수조 쪽 −z 를 본다)
        # 뒷면 · 옆면: 뒤(북쪽 벽)에서 보면 맨 기둥만 보이던 것 → 남색 띠 · 걸레받이 · 스테인리스 틀 · 손잡이 · 옆/뒤 번호
        box('paint', x - .265, x + .265, .5, .56, zb + .075, zb + .505, .5, NAVY, skip=('-z', '-y'))              # 윗판 밑 남색 띠 (세 면)
        box('paint', x - .265, x + .265, DECK_Y, .07, zb + .075, zb + .505, .5, DARK, skip=('-z', '-y'))          # 걸레받이 (물때 · 짙은 회색)
        tube('steel', [(x - .235, DECK_Y, zb + .535), (x - .235, .585, zb + .535), (x + .235, .585, zb + .535), (x + .235, DECK_Y, zb + .535)], .016, 6, rf=.05)   # 뒷 틀 (ㄇ)
        tube('steel', [(x - .17, .655, zb + .48), (x - .17, .74, zb + .56), (x + .17, .74, zb + .56), (x + .17, .655, zb + .48)], .012, 6, rf=.03)   # 윗판 뒤 손잡이
        for sx in (-1, 1):   # 옆 손잡이 (윗판 아래 가로대)
            tube('steel', [(x + sx * .262, .42, zb + .14), (x + sx * .3, .42, zb + .14), (x + sx * .3, .42, zb + .44), (x + sx * .262, .42, zb + .44)], .011, 6, rf=.03)
        num = ('sign', 'num%d' % (k + 1))
        rect('sign', (x + .267, .2, zb + .4), (0, 0, -.2), (0, .2, 0), num)    # 동쪽 옆면 (+x 를 본다)
        rect('sign', (x - .267, .2, zb + .2), (0, 0, .2), (0, .2, 0), num)     # 서쪽 옆면 (−x)
        rect('sign', (x - .09, .2, zb + .507), (.18, 0, 0), (0, .18, 0), num)  # 뒷면 (+z · 벽 쪽)
    # 9) 배영 깃발 줄 2 (양 끝 5.1m) · 기둥 4
    for z in (BZ0 + 5.1, BZ1 - 5.1):
        xa, xb = BX0 - .62, BX1 + .62
        for x in (xa, xb): cyl('steel', (x, 0, z), (x, 1.95, z), .028, 8); disc('steel', (x, DECK_Y + .003, z), (0, 1, 0), .06, 10)
        cyl('steel', (xa, 1.86, z), (xb, 1.86, z), .004, 4, caps=False)
        n = 24
        for i in range(n):
            x = xa + .2 + (xb - xa - .4) * (i + .5) / n; sag = -.08 * math.sin((i + .5) / n * math.pi)
            c = [srgb(0xc02020), srgb(0xe8e4dc), srgb(0x2048a0)][i % 3]
            p0, p1, p2 = (x - .09, 1.86 + sag, z), (x + .09, 1.86 + sag, z), (x, 1.6 + sag, z + .02)
            acc('paint').face([p0, p1, p2], [(0, 0), (.3, 0), (.15, .3)], c); acc('paint').face([p1, p0, p2], [(0, 0), (.3, 0), (.15, .3)], c)
    # 10) 레인 줄 3 (물 빠진 수위 WL 에서 모델링 · 게임이 수위만큼 올린다) — 가운데 줄은 끊어져 가라앉음 (원래 이야기 장치)
    for k in (1, 2, 3):
        x = BX0 + k * LW; broken = k == 2; z = BZ0 + .2; i = 0
        while z < BZ1 - .15:
            if not (broken and 37 < z < 40):
                sag = -.18 * math.sin((z - 40) / 1.2 * math.pi) if broken and 40 < z < 41.2 else 0
                end = z < BZ0 + 5 or z > BZ1 - 5; c = (srgb(0xc02020) if i % 2 else srgb(0xd8b020)) if end else (srgb(0x2048a0) if i % 4 < 2 else srgb(0xd8b020))
                y = WL + sag + .012 * math.sin(z * 1.7 + k)
                cyl('rope', (x, y, z - .045), (x, y, z + .045), .052, 6, c)
            z += .11; i += 1
        for zz, zw in ((BZ0 + .2, BZ0), (BZ1 - .15, BZ1)): cyl('rope', (x, WL, zz), (x, WL + .02, zw), .006, 4, srgb(0x9aa0a4), caps=False)
        if broken:   # 끊어진 줄 끝: 축 늘어진 와이어
            cyl('rope', (x, WL, 36.95), (x + .05, WL - .25, 37.35), .006, 4, srgb(0x9aa0a4), caps=False); cyl('rope', (x, WL, 40.05), (x - .04, WL - .3, 39.6), .006, 4, srgb(0x9aa0a4), caps=False)
    for z in (BZ0 + .005, BZ1 - .005):   # 끝벽 고리
        for k in (1, 2, 3): box('steel', BX0 + k * LW - .03, BX0 + k * LW + .03, -.1, -.04, min(z, z + (.06 if z < 40 else -.06)), max(z, z + (.06 if z < 40 else -.06)))
    # 11) 안전요원 감시대 (동쪽 · 열쇠 자리 y 1.68 그대로) — 흰 철제 다리 · 빨간 좌석 · 사다리
    cx_, cz_ = -35.8, 44.0
    for a, b in [(-1, -1), (1, -1), (-1, 1), (1, 1)]: tube('steel', [(cx_ + a * .36, DECK_Y, cz_ + b * .36), (cx_ + a * .27, 1.56, cz_ + b * .22)], .026, 8)
    for r in range(1, 5): cyl('steel', (cx_ - .34 + r * .006, r * .31, cz_ - .345 + r * .009), (cx_ + .34 - r * .006, r * .31, cz_ - .345 + r * .009), .018, 6)
    box('paint', cx_ - .36, cx_ + .36, 1.56, 1.6, cz_ - .3, cz_ + .3, .5, REDP)
    box('paint', cx_ - .36, cx_ + .36, 1.6, 2.15, cz_ + .27, cz_ + .32, .5, REDP)
    for s in (-1, 1): tube('steel', [(cx_ + s * .36, 1.6, cz_ - .25), (cx_ + s * .36, 1.92, cz_ - .2), (cx_ + s * .36, 1.92, cz_ + .27)], .016, 6, rf=.06)
    tube('steel', [(cx_ - .3, .95, cz_ - .62), (cx_ + .3, .95, cz_ - .62)], .016, 6)   # 발 받침
    for s in (-1, 1): cyl('steel', (cx_ + s * .3, .95, cz_ - .62), (cx_ + s * .3, 1.1, cz_ - .3), .014, 6)
    # 12) 킥보드 · 풀부이 거치대 (남서 데크 · 서벽)
    rx0, rx1, rz0, rz1 = -49.62, -49.12, 32.1, 33.6
    for x in (rx0, rx1):
        for z in (rz0, rz1): box('paint', x - .02, x + .02, 0, 1.1, z - .02, z + .02, .5, GREY)
    for y in (.12, .5, 1.08): box('paint', rx0, rx1, y - .02, y, rz0, rz1, .5, GREY, skip=('-y',))
    for i in range(11):
        z = rz0 + .1 + i * .125; t = i % 4; kx0 = t * .25
        R = SIGN['kick']; kr = (R[0] + t * 256, R[1], 256, R[3])
        U = lambda u, v: auv(kr, SIGN_W, u, v)
        M = M_at((rx0 + rx1) / 2, .78, z, 0, .05 * ((i * 7) % 3 - 1))
        s = len(acc('sign').f); xform_box('sign', M, .44, .55, .035, uvs={'+z': [U(0, 0), U(1, 0), U(1, 1), U(0, 1)], '-z': [U(0, 0), U(1, 0), U(1, 1), U(0, 1)], '+y': [U(.1, .1)] * 4, '-y': [U(.1, .1)] * 4, '+x': [U(.1, .1)] * 4, '-x': [U(.1, .1)] * 4})
    for i in range(8):   # 풀부이 (8자 폼) 바닥 바구니
        x = rx0 + .1 + (i % 2) * .24; z = rz0 + .15 + (i // 2) * .34; c = [srgb(0xd8b020), srgb(0x2a60c0)][i % 2]
        cyl('paint', (x - .09, .2, z), (x + .09, .2, z), .06, 8, c); cyl('paint', (x - .09, .2, z + .13), (x + .09, .2, z + .13), .06, 8, c)
    # 13) 탈의실 문 (양개 · 벽에 붙여 열어 둠 · 철판 도장) + 문틀 띠
    R = SIGN['door']; DU = [auv(R, SIGN_W, 0, 0), auv(R, SIGN_W, 1, 0), auv(R, SIGN_W, 1, 1), auv(R, SIGN_W, 0, 1)]
    for o0, o1 in ((-45.25, -43.75), (-38.25, -36.75)):
        for hx, dirx in ((o0, -1), (o1, 1)):
            xa, xb = sorted((hx, hx + dirx * .74)); z0 = ZS + .035
            box('sign', xa, xb, .02, 2.36, z0, z0 + .04, uvs={'+z': DU, '-z': DU, '+y': [DU[0]] * 4, '-y': [DU[0]] * 4, '+x': [DU[0]] * 4, '-x': [DU[0]] * 4})
            cyl('steel', (hx + dirx * .64, 1.0, z0 + .04), (hx + dirx * .64, 1.0, z0 + .1), .012, 6); box('steel', hx + dirx * .64 - .1 if dirx < 0 else hx + dirx * .64 - .02, hx + dirx * .64 + .02 if dirx < 0 else hx + dirx * .64 + .1, .99, 1.01, z0 + .095, z0 + .115)
            for y in (.3, 1.2, 2.1): cyl('steel', (hx, y - .06, z0 + .02), (hx, y + .06, z0 + .02), .012, 6)
        for x in (o0, o1): box('paint', x - .04, x + .04, 0, 2.42, ZS, ZS + .03, .5, GREY)
    # 14) 높은 창 (서벽 4 · 북벽은 기계실과 맞닿은 안벽이라 창 없음): 알루미늄 틀 · 망입유리 · 보호 그물 · 창 아래 녹물 줄
    def window(cx, cy, cz, w, h, axis):
        if axis == 'x': face = X0; s = 1; P = lambda a, y, d: (face + s * d, y, a)
        else: face = ZN; s = -1; P = lambda a, y, d: (a, y, face + s * d)
        a0, a1, y0, y1 = (cz if axis == 'x' else cx) - w / 2, (cz if axis == 'x' else cx) + w / 2, cy - h / 2, cy + h / 2
        def frame_box(a, b, c_, d_):   # 벽에서 6cm 튀어나온 틀 막대
            if axis == 'x': box('paint', face, face + .06, c_, d_, a, b, .5, GREY)
            else: box('paint', a, b, c_, d_, face - .06, face, .5, GREY)
        frame_box(a0 - .06, a1 + .06, y0 - .08, y0); frame_box(a0 - .06, a1 + .06, y1, y1 + .06); frame_box(a0 - .06, a0, y0, y1); frame_box(a1, a1 + .06, y0, y1)
        frame_box((a0 + a1) / 2 - .025, (a0 + a1) / 2 + .025, y0, y1); frame_box(a0, a1, y0 + h * .62, y0 + h * .62 + .04)
        g = [P(a0, y0, .02), P(a1, y0, .02), P(a1, y1, .02), P(a0, y1, .02)]
        g = [g[1], g[0], g[3], g[2]]
        quad('decal', g, ('decal', 'glass'))
        n_ = [P(a0 - .05, y0 - .1, .14), P(a1 + .05, y0 - .1, .14), P(a1 + .05, y1 + .05, .14), P(a0 - .05, y1 + .05, .14)]
        n_ = [n_[1], n_[0], n_[3], n_[2]]
        quad('cut', n_, ('cut', 'net'))
        for a in (a0 - .05, a1 + .05):
            for y in (y0 - .1, y1 + .05): box('steel', *((face, face + .15, y - .015, y + .015, a - .015, a + .015) if axis == 'x' else (a - .015, a + .015, y - .015, y + .015, face - .15, face)))
        for i, a in enumerate((a0 + .3, (a0 + a1) / 2 + .15, a1 - .5) if axis == 'x' else ()):   # 창 아래 흘러내린 얼룩 (서벽)
            d = [P(a, y0 - 1.9, .028), P(a + .32, y0 - 1.9, .028), P(a + .32, y0 - .08, .028), P(a, y0 - .08, .028)]
            d = [d[1], d[0], d[3], d[2]]
            quad('decal', d, ('decal', 'drip%d' % (i % 4)))
    for z in (33, 37.5, 42, 46.5): window(None, 4.4, z, 2.8, 2.0, 'x')
    # 15) 벽 표지 · 시계 · 전광판 (OFL 글꼴 아틀라스)
    def wsign(key, c, w, h, axis, sgn, d=.012):   # 벽면에 붙인 판 (두께 1.2cm · 뒤판은 paint)
        x, y, z = c
        if axis == 'x':
            f = x + sgn * d; pts = [(f, y - h / 2, z + sgn * w / 2), (f, y - h / 2, z - sgn * w / 2), (f, y + h / 2, z - sgn * w / 2), (f, y + h / 2, z + sgn * w / 2)]
            box('paint', min(x, f), max(x, f), y - h / 2 - .01, y + h / 2 + .01, z - w / 2 - .01, z + w / 2 + .01, .5, DARK, skip=('+x',) if sgn > 0 else ('-x',))
        else:
            f = z + sgn * d; pts = [(x - sgn * w / 2, y - h / 2, f), (x + sgn * w / 2, y - h / 2, f), (x + sgn * w / 2, y + h / 2, f), (x - sgn * w / 2, y + h / 2, f)]
            box('paint', x - w / 2 - .01, x + w / 2 + .01, y - h / 2 - .01, y + h / 2 + .01, min(z, f), max(z, f), .5, DARK, skip=('+z',) if sgn > 0 else ('-z',))
        quad('sign', [Vector(p) + (Vector((sgn * .001, 0, 0)) if axis == 'x' else Vector((0, 0, sgn * .001))) for p in pts], ('sign', key))
    wsign('depth12', (-41.5, 2.0, ZS), .8, .4, 'z', 1)
    wsign('depth14', (-36.4, 2.05, ZN), .8, .4, 'z', -1)
    wsign('nodive', (X1, 2.3, 40.2), .9, .45, 'x', -1)
    wsign('nodive', (X0, 2.6, 41.8), .9, .45, 'x', 1)
    wsign('rules', (X1, 2.32, 44.6), 1.0, 1.344, 'x', -1)
    wsign('banner', (X1, 3.6, 41.5), 3.6, .79, 'x', -1, .004)
    wsign('deep', (-40.0, 3.72, ZN), 2.6, .745, 'z', -1, .006)
    wsign('slip', (-47.8, 2.1, ZS), .9, .31, 'z', 1)
    # 전광판 (북벽 · 레인 4 기록 '--:--.--' 를 그대로 보존)
    box('paint', -45.0, -42.0, 3.0, 5.25, ZN - .12, ZN, .5, srgb(0x141816))
    quad('sign', [(-42.1, 3.12, ZN - .121), (-44.9, 3.12, ZN - .121), (-44.9, 5.13, ZN - .121), (-42.1, 5.13, ZN - .121)], ('sign', 'score'))
    # 페이스 시계 (지름 1m) · 벽시계
    for (x, y, r, key) in ((-47.1, 2.35, .5, 'pace'), (-38.6, 4.6, .33, 'clock')):
        tube('paint', [(x, y, ZN), (x, y, ZN - .08)], r + .03, 24, srgb(0xd8d6d0) if key == 'pace' else srgb(0x2a2a2a), caps=False, rf=0)
        disc('sign', (x, y, ZN - .081), (0, 0, -1), r, 32, ('sign', key))
        disc('paint', (x, y, ZN - .083), (0, 0, -1), .03, 8, col=(.02, .02, .02))
    # A형 미끄럼 주의 보드 2 (예전 노란 A 보드 자리)
    for (x, z, ry) in ((-46.6, 31.0, .4), (-36.3, 46.9, -.6)):
        for s in (-1, 1):
            M = M_at(x, 0, z, ry) @ Matrix.Translation((0, .31, s * .1)) @ Matrix.Rotation(s * .25, 4, 'X')
            R = SIGN['slip']; U = [auv(R, SIGN_W, 0, 0), auv(R, SIGN_W, 1, 0), auv(R, SIGN_W, 1, 1), auv(R, SIGN_W, 0, 1)]
            xform_box('sign', M, .5, .62, .02, uvs={'+z': U if s > 0 else [(0, 0)] * 4, '-z': U if s < 0 else [(0, 0)] * 4, '+y': [U[0]] * 4, '-y': [U[0]] * 4, '+x': [U[0]] * 4, '-x': [U[0]] * 4})
    # 16) 데칼: 레인 선 · T · 벽 표적 · 물때 띠 · 이끼 · 물 자국 · 젖은 데크 · 금 · 데크 수심 표시
    for k in range(4):
        x = BX0 + (k + .5) * LW; za, zb = BZ0 + 2.0, BZ1 - 2.0; e = .004
        quad('decal', [(x - .125, floor_y(zb) + e, zb), (x + .125, floor_y(zb) + e, zb), (x + .125, floor_y(za) + e, za), (x - .125, floor_y(za) + e, za)],
             [auv(DECAL['lane'], DECAL_W, 0, 1), auv(DECAL['lane'], DECAL_W, 1, 1), auv(DECAL['lane'], DECAL_W, 1, 0), auv(DECAL['lane'], DECAL_W, 0, 0)])
        for z in (za, zb):
            quad('decal', [(x - .5, floor_y(z + .125) + e, z + .125), (x + .5, floor_y(z + .125) + e, z + .125), (x + .5, floor_y(z - .125) + e, z - .125), (x - .5, floor_y(z - .125) + e, z - .125)], ('decal', 'tbar'))
        for zw, sg in ((BZ0, 1), (BZ1, -1)):   # 벽 표적 (수면 30cm 아래) + 표적에서 바닥까지 세로 띠
            fz = zw + sg * .003; yb = floor_y(zw)
            if sg > 0: quad('decal', [(x - .25, -.72, fz), (x + .25, -.72, fz), (x + .25, -.22, fz), (x - .25, -.22, fz)], ('decal', 'target'))
            else: quad('decal', [(x + .25, -.72, fz), (x - .25, -.72, fz), (x - .25, -.22, fz), (x + .25, -.22, fz)], ('decal', 'target'))
            pts = [(x - .125, yb, fz), (x + .125, yb, fz), (x + .125, -.72, fz), (x - .125, -.72, fz)]
            if sg < 0: pts = [pts[1], pts[0], pts[3], pts[2]]
            quad('decal', pts, ('decal', 'lane'))
    # 물때 띠 (가득 찬 수위 −.16 둘레)
    def band(p0, p1, nrm):
        p0, p1 = Vector(p0), Vector(p1); L = (p1 - p0).length; n = max(1, round(L / 1.4))
        for i in range(n):
            a, b = p0 + (p1 - p0) * i / n, p0 + (p1 - p0) * (i + 1) / n; off = Vector(nrm) * .003
            quad('decal', [a + off + Vector((0, -.32, 0)), b + off + Vector((0, -.32, 0)), b + off + Vector((0, -.08, 0)), a + off + Vector((0, -.08, 0))], ('decal', 'scum'))
    band((BX0, 0, BZ1), (BX0, 0, BZ0), (1, 0, 0)); band((BX1, 0, BZ0), (BX1, 0, BZ1), (-1, 0, 0)); band((BX0, 0, BZ0), (BX1, 0, BZ0), (0, 0, 1)); band((BX1, 0, BZ1), (BX0, 0, BZ1), (0, 0, -1))
    def floorquad(key, x, z, w, d, rot=0., y=None):
        c, s = math.cos(rot), math.sin(rot); pts = []
        for u, v in ((-1, 1), (1, 1), (1, -1), (-1, -1)):
            px, pz = x + (u * w / 2) * c - (v * d / 2) * s, z + (u * w / 2) * s + (v * d / 2) * c
            pts.append((px, (floor_y(pz) + .005) if y is None else y, pz))
        quad('decal', pts, ('decal', key))
    floorquad('algae', -44.2, 44.6, 2.4, 1.3, .2); floorquad('algae', -38.6, 33.0, 2.0, 1.1, -.3); floorquad('algae', -42.8, 39.5, 1.8, 1.0, 1.2)
    floorquad('puddle', -41.4, 44.2, 2.2, 2.2, .3)
    for i, (x, z, w, r) in enumerate([(-44.5, 31.15, 1.6, .2), (-37.5, 31.2, 1.5, -.4), (-46.9, 44.0, 1.2, .9), (-36.4, 44.2, 1.0, .1), (-44.7, 46.4, 1.3, 2.0), (-38.4, 46.3, 1.1, .5), (-47.0, 35.2, 1.4, 1.3), (-36.3, 38.0, 1.8, 0.)]):
        floorquad('wet%d' % (i % 4), x, z, w, w * .8, r, DECK_Y + .002)
    floorquad('crack', -47.6, 39.0, .9, 1.1, .4, DECK_Y + .0025); floorquad('crack', -35.6, 32.4, .8, 1.0, 1.9, DECK_Y + .0025)
    for x in (BX0 + .7, BX1 - .7): floorquad('mk12', x, BZ0 - .15, .26, .28, math.pi, .0305)
    for x in (BX0 + .7, BX1 - .7): floorquad('mk14', x, BZ1 + .15, .26, .28, 0., .0305)
    for z in (36.0, 41.5): floorquad('mknd', BX0 - .15, z, .26, .28, -math.pi / 2, .0305); floorquad('mknd', BX1 + .15, z, .26, .28, math.pi / 2, .0305)
    return {k: a.tris() for k, a in G.items()}

# ═════════ Blender 객체로 ═════════
MAT_TEX = {'deck': 'pool_deck', 'basin': 'pool_basin', 'wain': 'pool_wain', 'paint': 'pool_grime', 'rope': 'pool_grime', 'sign': 'pool_sign', 'decal': 'pool_decal', 'cut': 'pool_cut', 'lens': 'pool_sign'}
def scene():
    sc = bpy.data.scenes.get('POOL') or bpy.data.scenes.new('POOL')
    for w in bpy.context.window_manager.windows:
        if w.scene != sc: w.scene = sc
    return sc
def coll(sc, name, clear=True):
    c = bpy.data.collections.get(name)
    if c and clear:
        for o in list(c.objects):
            me = o.data; bpy.data.objects.remove(o)
            if me and me.users == 0 and isinstance(me, bpy.types.Mesh): bpy.data.meshes.remove(me)
    if not c: c = bpy.data.collections.new(name)
    if c.name not in sc.collection.children: sc.collection.children.link(c)
    return c
def material(g):
    m = bpy.data.materials.get('pool_' + g) or bpy.data.materials.new('pool_' + g); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = nt.nodes.new; L = nt.links.new
    out = N('ShaderNodeOutputMaterial'); bs = N('ShaderNodeBsdfPrincipled'); L(bs.outputs[0], out.inputs[0])
    col = N('ShaderNodeVertexColor'); col.layer_name = 'Col'
    t = MAT_TEX.get(g)
    if t:
        im = bpy.data.images.load(TEX + t + '.webp', check_existing=True); tx = N('ShaderNodeTexImage'); tx.image = im
        uvn = N('ShaderNodeUVMap'); uvn.uv_map = 'UVMap'; L(uvn.outputs[0], tx.inputs[0])
        mix = N('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs[0].default_value = 1
        L(tx.outputs[0], mix.inputs[6]); L(col.outputs[0], mix.inputs[7]); L(mix.outputs[2], bs.inputs['Base Color'])
        if g in ('decal', 'cut'):
            L(tx.outputs[1], bs.inputs['Alpha'])
            if hasattr(m, 'surface_render_method'): m.surface_render_method = 'DITHERED'
        if g == 'lens': L(tx.outputs[0], bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value = 6
    else: L(col.outputs[0], bs.inputs['Base Color'])
    bs.inputs['Roughness'].default_value = {'deck': .5, 'basin': .15, 'wain': .2, 'steel': .25, 'decal': .3, 'sign': .45}.get(g, .55)
    bs.inputs['Metallic'].default_value = 1. if g == 'steel' else 0.
    if g == 'steel': bs.inputs['Base Color'].default_value = (.75, .77, .78, 1); [nt.links.remove(l) for l in list(bs.inputs['Base Color'].links)]
    return m
BEVEL = {'deck': .006, 'basin': 0, 'wain': .004, 'steel': 0, 'paint': .008, 'rope': 0, 'sign': .004, 'decal': 0, 'cut': 0, 'lens': 0}
def make_objects(only=None):   # only: 이 묶음만 다시 짓는다 (굽기 · 둘째 UV 가 있는 deck/basin/wain 은 그대로 두고 소품만 고칠 때)
    sc = scene(); c = coll(sc, 'POOL_export', clear=only is None); stat = {}
    for g, A in G.items():
        if only is not None:
            if g not in only: continue
            o0 = bpy.data.objects.get(g)
            if o0: me0 = o0.data; bpy.data.objects.remove(o0); me0.users == 0 and bpy.data.meshes.remove(me0)
        me = bpy.data.meshes.new(g); me.from_pydata([tuple(B(v)) for v in A.v], [], A.f)
        uvl = me.uv_layers.new(name='UVMap'); ca = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
        li = 0
        for fi, f in enumerate(A.f):
            for k in range(len(f)): uvl.data[li].uv = A.uv[fi][k]; ca.data[li].color = A.col[fi][k]; li += 1
        me.update(); o = bpy.data.objects.new(g, me); c.objects.link(o); me.materials.append(material(g))
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0004); bm.to_mesh(me); bm.free()
        for p in me.polygons: p.use_smooth = g in ('steel', 'rope', 'paint', 'lens', 'sign')
        if BEVEL.get(g):
            md = o.modifiers.new('bev', 'BEVEL'); md.width = BEVEL[g]; md.segments = 2 if g == 'deck' else 1; md.limit_method = 'ANGLE'; md.angle_limit = math.radians(50); md.harden_normals = True
        if g in ('steel', 'rope', 'paint', 'sign', 'deck', 'wain'):
            wn = o.modifiers.new('wn', 'WEIGHTED_NORMAL'); wn.keep_sharp = True; wn.weight = 50
        with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o], selected_editable_objects=[o]):
            for md in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)
        me.calc_loop_triangles(); stat[g] = len(me.loop_triangles)
    return stat
def proxies():   # 굽기 전용 가림막: 홀 벽(창 구멍) · 천장 · 데크 밖 바닥 — 내보내지 않음
    sc = scene(); c = coll(sc, 'POOL_proxy'); A = Acc('occ'); G['occ'] = A
    def q(pts): A.face(pts)
    # 천장
    q([(X0 - .3, H - .1, ZS - .3), (X1 + .3, H - .1, ZS - .3), (X1 + .3, H - .1, ZN + .3), (X0 - .3, H - .1, ZN + .3)])
    # 서벽: 창 구멍 (y 3.4~5.4 · z 각 창 ±1.4) 을 남기고 조각으로
    zs = [ZS, 31.6, 34.4, 36.1, 38.9, 40.6, 43.4, 45.1, 47.9, ZN]
    for i in range(len(zs) - 1):
        a, b = zs[i], zs[i + 1]; win = i % 2 == 1
        for y0, y1 in ([(0, 3.4), (5.4, H)] if win else [(0, H)]): q([(X0, y0, b), (X0, y0, a), (X0, y1, a), (X0, y1, b)])
    q([(X1, 0, ZN), (X0, 0, ZN), (X0, H, ZN), (X1, H, ZN)])   # 북벽 (기계실 칸막이)
    q([(X1, 0, ZS), (X1, 0, ZN), (X1, H, ZN), (X1, H, ZS)]); q([(X0, 0, ZS), (X1, 0, ZS), (X1, H, ZS), (X0, H, ZS)])
    me = bpy.data.meshes.new('occ'); me.from_pydata([tuple(B(v)) for v in A.v], [], A.f); o = bpy.data.objects.new('occ', me); c.objects.link(o)
    m = bpy.data.materials.get('pool_occ') or bpy.data.materials.new('pool_occ'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.32, .33, .32, 1); me.materials.append(m)
    del G['occ']
    # 조명: 수중등 8 (청록) · 창밖 달빛 (서 4 · 북 3)
    lc = coll(sc, 'POOL_lights')
    def light(name, typ, p, rot, energy, color, size=.3, size_y=None):
        ld = bpy.data.lights.new(name, typ); ld.energy = energy; ld.color = color
        if typ == 'AREA': ld.shape = 'RECTANGLE' if size_y else 'DISK'; ld.size = size; ld.size_y = size_y or size
        o = bpy.data.objects.new(name, ld); o.location = B(p); o.rotation_euler = rot; lc.objects.link(o)
    for s, x in ((1, BX0 + .05), (-1, BX1 - .05)):
        for z in (34, 37.2, 40.4, 43.6): light('uw', 'AREA', (x, -.8, z), (0, math.radians(-90 * s), 0), 55, (.32, .95, .9), .3)
    for z in (33, 37.5, 42, 46.5): light('moonW', 'AREA', (X0 - .6, 4.4, z), (0, math.radians(-68), 0), 260, (.55, .66, .95), 2.8, 2.0)
    sc.world = sc.world or bpy.data.worlds.new('POOL_world'); sc.world.use_nodes = True
    bg = sc.world.node_tree.nodes.get('Background'); bg.inputs[0].default_value = (.01, .012, .02, 1); bg.inputs[1].default_value = 1.

def uv2():
    objs = [bpy.data.objects[g] for g in ('deck', 'basin', 'wain')]
    for o in objs:
        if not o.data.uv_layers.get('lm'): o.data.uv_layers.new(name='lm')
        o.data.uv_layers.active = o.data.uv_layers['lm']; o.select_set(True)
    win = bpy.context.window_manager.windows[0]; area = next(a for a in win.screen.areas if a.type == 'VIEW_3D'); reg = next(r for r in area.regions if r.type == 'WINDOW')
    with bpy.context.temp_override(window=win, area=area, region=reg, active_object=objs[0], object=objs[0], selected_objects=objs, selected_editable_objects=objs, objects_in_mode=objs):
        bpy.context.view_layer.objects.active = objs[0]
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.0, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
        bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale()
        bpy.ops.uv.pack_islands(rotate=True, margin=0.003)
        bpy.ops.object.mode_set(mode='OBJECT')
    for o in objs: o.data.uv_layers.active = o.data.uv_layers['UVMap']; o.data.uv_layers['UVMap'].active_render = True; o.select_set(False)

def bake(ao_size=2048, lm_size=1024, ao_s=64, lm_s=384):
    sc = scene(); T0 = time.time(); LOG = []
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'
    cp = bpy.context.preferences.addons['cycles'].preferences; cp.compute_device_type = 'OPTIX'; cp.get_devices()
    for d in cp.devices: d.use = d.type == 'OPTIX'
    objs = [bpy.data.objects[g] for g in ('deck', 'basin', 'wain')]
    W = sc.world; aod = W.light_settings.distance; W.light_settings.distance = .6
    bg = W.node_tree.nodes.get('Background'); bgs = bg.inputs[1].default_value; bg.inputs[1].default_value = 0.
    keep = {}; hid = [o for o in bpy.data.collections['POOL_export'].objects if o.name.startswith('decal')]   # 데칼(망입유리 포함)은 빛을 가리지 않게
    for o in hid: o.hide_render = True
    for o in objs:
        o.data.uv_layers.active = o.data.uv_layers['lm']
        for s in o.material_slots:
            nt = s.material.node_tree; im = nt.nodes.get('BAKE') or nt.nodes.new('ShaderNodeTexImage'); im.name = 'BAKE'; nt.nodes.active = im; keep[s.material.name] = im
    def run(kind, name, size, samples, flt):
        img = bpy.data.images.get(name)
        if img: bpy.data.images.remove(img)
        img = bpy.data.images.new(name, size, size, alpha=False, float_buffer=flt)
        for im in keep.values(): im.image = img
        sc.cycles.samples = samples
        with bpy.context.temp_override(active_object=objs[0], object=objs[0], selected_objects=objs, selected_editable_objects=objs):
            if kind == 'DIFFUSE': bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=8, use_clear=True)
            else: bpy.ops.object.bake(type=kind, margin=8, use_clear=True)
        if flt:
            import numpy as np; a = np.empty(size * size * 4, np.float32); img.pixels.foreach_get(a); np.save(WORK + name + '.npy', np.flipud(a.reshape(size, size, 4)))
        else: img.filepath_raw = WORK + name + '.png'; img.file_format = 'PNG'; img.save()
        LOG.append('%s %.0fs' % (name, time.time() - T0))
    try:
        run('AO', 'pool_ao', ao_size, ao_s, False)
        bg.inputs[1].default_value = 0.
        run('DIFFUSE', 'pool_lm', lm_size, lm_s, True)
    finally:
        W.light_settings.distance = aod; bg.inputs[1].default_value = bgs
        for o in objs: o.data.uv_layers.active = o.data.uv_layers['UVMap']
        for m, im in keep.items(): bpy.data.materials[m].node_tree.nodes.remove(im)
        for o in hid: o.hide_render = False
    open(WORK + 'bake_log.txt', 'w').write('\n'.join(LOG))

def env(size=1024, samples=96):   # 수면 반사용 파노라마 (수면 위 0.5m · 홀 가운데)
    sc = scene(); sc.render.engine = 'CYCLES'; sc.cycles.samples = samples; sc.cycles.device = 'GPU'
    cam = bpy.data.objects.get('EnvCam') or bpy.data.objects.new('EnvCam', bpy.data.cameras.new('EnvCam'))
    if cam.name not in sc.collection.objects: sc.collection.objects.link(cam)
    cam.data.type = 'PANO'; cam.data.panorama_type = 'EQUIRECTANGULAR'
    cam.location = B(((BX0 + BX1) / 2, .5, (BZ0 + BZ1) / 2)); cam.rotation_euler = (math.radians(90), 0, math.radians(-90))
    sc.camera = cam; sc.render.resolution_x, sc.render.resolution_y = size, size // 2; sc.render.resolution_percentage = 100
    sc.view_settings.view_transform = 'Standard'; sc.render.image_settings.file_format = 'PNG'
    sc.render.filepath = WORK + 'pool_env.png'; bpy.ops.render.render(write_still=True)

def export():
    sc = scene(); c = bpy.data.collections['POOL_export']; man = {}
    for o in c.objects: o.data.calc_loop_triangles(); man[o.name] = len(o.data.loop_triangles)
    win = bpy.context.window_manager.windows[0]
    bpy.ops.export_scene.gltf(filepath=TEX + 'pool.glb', collection=c.name, export_format='GLB', export_yup=True, export_texcoords=True, export_normals=True,
                              export_materials='EXPORT', export_image_format='NONE', export_extras=False, export_animations=False, export_vertex_color='NAME', export_vertex_color_name='Col', export_all_vertex_colors=False)
    man['_total'] = sum(v for k, v in man.items() if not k.startswith('_'))
    json.dump(man, open(TOOLS + 'manifest.json', 'w', newline='\n'), indent=1)
    return man

def snap(name, cap, eye, tgt, engine='BLENDER_EEVEE', res=(960, 540), samples=24, lens=24):
    sc = scene(); cam = bpy.data.objects.get('SnapCam') or bpy.data.objects.new('SnapCam', bpy.data.cameras.new('SnapCam'))
    if cam.name not in sc.collection.objects: sc.collection.objects.link(cam)
    cam.data.type = 'PERSP'; cam.data.lens = lens; cam.location = B(eye); cam.rotation_euler = (B(tgt) - B(eye)).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam; sc.render.engine = engine; sc.render.resolution_x, sc.render.resolution_y = res; sc.render.resolution_percentage = 100
    if engine == 'CYCLES': sc.cycles.samples = samples; sc.cycles.device = 'GPU'; sc.cycles.use_denoising = True
    else:
        try: sc.eevee.taa_render_samples = samples
        except Exception: pass
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.exposure = 1.2
    n = [int(f[:3]) for f in os.listdir(LIVE) if f[:3].isdigit()]; k = max(n, default=0) + 1
    fn = '%03d_pool_%s' % (k, name); sc.render.filepath = LIVE + fn + '.png'; sc.render.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True)
    open(LIVE + fn + '.txt', 'w', encoding='utf-8').write(cap + '\n')
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.exposure = 0
    return fn

STAGE = globals().get('STAGE', 'build')
if STAGE == 'build':
    st = build(); st2 = make_objects(); proxies()
    open(WORK + 'build_stat.json', 'w').write(json.dumps({'acc': st, 'obj': st2, 'total': sum(st2.values())}, indent=1))
    bpy.ops.wm.save_as_mainfile(filepath=WORK + 'pool.blend')
elif STAGE == 'patch':   # 소품 묶음만 다시 (굽기 유지) — PATCH = ('paint', 'steel', 'sign')
    G.clear(); st = build(); st2 = make_objects(only=set(globals().get('PATCH', ('paint', 'steel', 'sign'))))
    open(WORK + 'build_stat.json', 'w').write(json.dumps({'acc': st, 'patched': st2}, indent=1)); bpy.ops.wm.save_mainfile()
elif STAGE == 'uv2': uv2(); bpy.ops.wm.save_mainfile()
elif STAGE == 'bake': bake(); bpy.ops.wm.save_mainfile()
elif STAGE == 'env': env()
elif STAGE == 'export': export()
