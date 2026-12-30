# 정문 경비실 건물 본체: guardPlan.js → 벽 · 지붕 · 창틀 · 문틀 · 바닥 · 천장 · 물자국 → AO 굽기 → SM_GRD_SHELL.glb
#   node tools/cad/guard_json.mjs guard.json ; blender -b --factory-startup --python tools/tex/guard_shell.py -- guard.json <출력 폴더> <AO webp> [noao]
#   좌표: 게임 좌표(x 동 · y 위 · z 남, m) 그대로 쌓고 마지막에 원점을 건물 가운데(SITE.cx, 0, SITE.cz)로 옮긴다. UV0 = 재질 · UV1 = AO · COLOR_0 = 색 곱(때 · 허리벽 초록)
#   재질 일곱: ex:BRICK(brick 세트 .94m) ex:STUCCO(fac_stucco 2m) ex:TRIM · in:TRIM(guard_trim 아틀라스) ex:STAIN(같은 아틀라스 · 알파) in:WALL(fac_wall 2.2m) GLASS
import json, os, sys, math, random
A = sys.argv[sys.argv.index('--') + 1:]; J = json.load(open(A[0], encoding='utf8')); OUT = os.path.abspath(A[1]).replace('\\', '/') + '/'; AOF = os.path.abspath(A[2]); NOAO = 'noao' in A
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(HERE + '/../..') + '/'; TRIM = json.load(open(HERE + '/src/guard/trim.json', encoding='utf8'))
S, D, RF, LN, WALLS, WIN, CO, DOOR, TR = (J[k] for k in ('SITE', 'D', 'ROOF', 'LN', 'WALLS', 'WIN', 'COUNTER', 'DOOR', 'TRANSOM')); RM = {r['id']: r for r in J['ROOMS']}; FL, CE = D['FL'], D['FL'] + D['CEIL']; X1, X2, Z1, Z2 = S['x1'], S['x2'], S['z1'], S['z2']; T, P = D['T'], D['P']
TILE = dict(BRICK=.94, STUCCO=2.0, WALL=2.2); FACES = []; R = random.Random(20081019); WH = (1, 1, 1)
lin = lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
def rgb(r, g, b, base=(.885, .885, .865)): return tuple(min(1.6, lin(v / 255) / lin(q)) for v, q in zip((r, g, b), base))   # 보이는 색 → 바탕 그림에 곱할 값
hsh = lambda *a: random.Random(repr(tuple(round(v, 3) if isinstance(v, float) else v for v in a))).random()
def blot(x, y, z, s=1.7):   # 느린 얼룩 (0..1)
    f = lambda a, b, c: .5 + .5 * math.sin(a * 2.1 + 1.7 * math.sin(b * 1.3 + c * .7) + c); return (f(x * s, z * s, y * s) + f(z * s * 1.9 + 3, y * s * 1.6, x * s * 1.3)) / 2
def emit(m, pts, nor, uv, col, ao): FACES.append((m, pts, nor, uv, col, ao))
def cells(a, b, w, o, extra=()):   # a..b 를 무늬 한 칸(w, 시작 o) 마다 · 구멍 자리마다 끊는다
    q = {round(a, 5), round(b, 5)} | {round(e, 5) for e in extra if a + 1e-4 < e < b - 1e-4}
    if w: k = math.ceil((a - o) / w - 1e-6); [q.add(round(o + i * w, 5)) for i in range(k, k + int((b - a) / w) + 2) if a + 1e-4 < o + i * w < b - 1e-4]
    return sorted(q)
def step(q, s):   # 너무 긴 칸을 나눈다 (정점색용)
    o = [q[0]]
    for a, b in zip(q, q[1:]): n = max(1, round((b - a) / s)); o += [a + (b - a) * (i + 1) / n for i in range(n)]
    return o
def rect(m, ax, at, f, a, b, c, d, holes=(), sub=None, col=None, ao=True, o=(0, 0), swap=False, fit=False):
    """평평한 면. ax 'x' = x 로 뻗은 벽(z = at) · 'z' = z 로 뻗은 벽(x = at) · 'h' = 바닥/천장(y = at, a..b = x, c..d = z). f = 보는 쪽(+1/-1). o = 무늬 시작 (밀기) · fit: 조각 하나를 통째로 늘려 붙인다"""
    k = m.split(':'); pt = k[2] if len(k) > 2 else None; w, h = TRIM[pt][4:] if pt else (None, None); w, h = (h, w) if swap else (w, h); dr = f if ax == 'x' else -f if ax == 'z' else 1
    U = cells(a, b, None if fit else w, o[0], [e for q in holes for e in q[:2]]); V = cells(c, d, None if fit else h, o[1], [e for q in holes for e in q[2:]]); U, V = (step(U, sub), step(V, sub)) if sub else (U, V); t = TILE.get(k[1], 1)
    for u0, u1 in zip(U, U[1:]):
        for v0, v1 in zip(V, V[1:]):
            um, vm = (u0 + u1) / 2, (v0 + v1) / 2
            if any(q[0] < um < q[1] and q[2] < vm < q[3] for q in holes): continue
            p = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]; X = [(u, v, at) if ax == 'x' else (at, v, u) if ax == 'z' else (u, at, v) for u, v in p]; n = (0, 0, f) if ax == 'x' else (f, 0, 0) if ax == 'z' else (0, f, 0); flip = (f < 0) if ax == 'x' else (f > 0)
            def UV(u, v):
                if fit: s, r = (u - a) / (b - a), (v - c) / (d - c); s = s if dr > 0 else 1 - s; r = 1 - r if ax == 'h' else r
                elif pt: s, r = (u - o[0]) / w - math.floor((um - o[0]) / w), (v - o[1]) / h - math.floor((vm - o[1]) / h); s = s if dr > 0 else 1 - s; r = 1 - r if ax == 'h' else r
                else: return (dr * (u - o[0]) / t, (v - o[1]) / t * (-1 if ax == 'h' else 1))
                if swap: s, r = r, s
                return tuv(pt, s, r)
            uv = [UV(*q) for q in p]; cl = [col(*q) if col else WH for q in X]
            if flip: X, uv, cl = X[::-1], uv[::-1], cl[::-1]
            emit(':'.join(k[:2]), X, [n] * 4, uv, cl, ao)
def tuv(pt, s, r): q = TRIM[pt]; return (q[0] + q[2] * min(1, max(0, s)), 1 - (q[1] + q[3] * (1 - min(1, max(0, r)))))   # 아틀라스 안 자리 (s 오른쪽 · r 위)
def bar(m, x1, x2, y1, y2, z1, z2, bev=.003, skip='', col=WH, ao=False):   # 모서리를 깎은 막대: 큰 면의 법선을 모서리까지 이어 둥글게 보인다. skip = 안 보이는 면 (W E D U N S)
    k = m.split(':'); pt = k[2]; w, h = TRIM[pt][4:]; lo, hi = [x1, y1, z1], [x2, y2, z2]; L = max(range(3), key=lambda i: hi[i] - lo[i]); A_, B_ = [i for i in range(3) if i != L]; NM = (('W', 'E'), ('D', 'U'), ('N', 'S')); sk = lambda i, s: NM[i][s] in skip
    q = [(0, 0), (1, 0), (1, 1), (0, 1)]; sec = []   # 단면: 모서리마다 두 점 [(a, b, 어느 면)] — 면 차례 b0 a1 b1 a0
    fa = [(B_, 0), (A_, 1), (B_, 1), (A_, 0)]; al, ah, bl, bh = lo[A_], hi[A_], lo[B_], hi[B_]; run = [(al, bl), (ah, bl), (ah, bh), (al, bh)]; dirs = [(1, 0), (0, 1), (-1, 0), (0, -1)]; c = [bev if not (sk(*fa[i - 1]) or sk(*fa[i])) else 0 for i in range(4)]
    o0 = lo[L] - hsh(x1, y1, z1, x2) * w; S_ = cells(lo[L], hi[L], w, o0); e0, e1 = (0 if sk(L, 0) else bev), (0 if sk(L, 1) else bev); st = [(lo[L], e0)] if e0 else []; S_ = [lo[L] + e0] + [v for v in S_[1:-1] if lo[L] + e0 + .001 < v < hi[L] - e1 - .001] + [hi[L] - e1]; cl = col if callable(col) else (lambda *a: col)
    def P3(s, a, b): v = [0, 0, 0]; v[L], v[A_], v[B_] = s, a, b; return tuple(v)
    def N3(i, s): v = [0, 0, 0]; v[i] = 1 if s else -1; return tuple(v)
    def poly(pts, ns, uvs):
        g = [sum(p[i] for p in ns) for i in range(3)]; e1_ = [pts[1][i] - pts[0][i] for i in range(3)]; e2_ = [pts[2][i] - pts[0][i] for i in range(3)]; cr = (e1_[1] * e2_[2] - e1_[2] * e2_[1], e1_[2] * e2_[0] - e1_[0] * e2_[2], e1_[0] * e2_[1] - e1_[1] * e2_[0])
        if sum(a * b for a, b in zip(cr, g)) < 0: pts, ns, uvs = pts[::-1], ns[::-1], uvs[::-1]
        emit(':'.join(k[:2]), pts, ns, uvs, [cl(*p) for p in pts], ao)
    def edge(i, ins=0):   # i 면의 두 끝 점 (ins = 끝면에서 안으로)
        p, d, n = run[i], dirs[i], dirs[(i + 1) % 4]; ln = (ah - al) if i % 2 == 0 else (bh - bl); a, b = max(c[i], 0), ln - max(c[(i + 1) % 4], 0); return [(p[0] + d[0] * t + n[0] * 0, p[1] + d[1] * t) for t in (a, b)], ln
    for i in range(4):
        if sk(*fa[i]): continue
        E, ln = edge(i); v0 = (h - min(ln, h)) * hsh(i, x1, y1, z1); H_ = max(ln, h) if ln > h else h; n = N3(*fa[i])
        for s0, s1 in zip(S_, S_[1:]): cu = math.floor(((s0 + s1) / 2 - o0) / w); U = lambda s: (s - o0) / w - cu; poly([P3(s0, *E[0]), P3(s1, *E[0]), P3(s1, *E[1]), P3(s0, *E[1])], [n] * 4, [tuv(pt, U(s0), v0 / h), tuv(pt, U(s1), v0 / h), tuv(pt, U(s1), (v0 + min(ln, h)) / h), tuv(pt, U(s0), (v0 + min(ln, h)) / h)])
        for (s, e, sd) in ((lo[L], e0, 0), (hi[L], e1, 1)):   # 끝면과 만나는 깎은 모서리
            if e: s2 = s + e if not sd else s - e; I = [(min(ah - bev, max(al + bev, a)), min(bh - bev, max(bl + bev, b))) for a, b in E]; poly([P3(s2, *E[0]), P3(s2, *E[1]), P3(s, *I[1]), P3(s, *I[0])], [n, n, N3(L, sd), N3(L, sd)], [tuv(pt, .02, .5), tuv(pt, .02, .5 + min(.4, ln / h)), tuv(pt, .02 + e / w, .5 + min(.4, ln / h)), tuv(pt, .02 + e / w, .5)])
    for i in range(4):   # 길이 방향 깎은 모서리 (i 면 시작 모서리 = i-1 면 끝)
        if not c[i]: continue
        a, b = edge(i - 1)[0][1], edge(i)[0][0]; na, nb = N3(*fa[i - 1]), N3(*fa[i])
        for s0, s1 in zip(S_, S_[1:]): cu = math.floor(((s0 + s1) / 2 - o0) / w); U = lambda s: (s - o0) / w - cu; poly([P3(s0, *a), P3(s1, *a), P3(s1, *b), P3(s0, *b)], [na, na, nb, nb], [tuv(pt, U(s0), .1), tuv(pt, U(s1), .1), tuv(pt, U(s1), .1 + bev * 1.4 / h), tuv(pt, U(s0), .1 + bev * 1.4 / h)])
        for (s, e, sd) in ((lo[L], e0, 0), (hi[L], e1, 1)):
            if e: s2 = s + e if not sd else s - e; I = (min(ah - bev, max(al + bev, a[0])), min(bh - bev, max(bl + bev, a[1]))); poly([P3(s2, *a), P3(s2, *b), P3(s, *I)], [na, nb, N3(L, sd)], [tuv(pt, .03, .5)] * 3)
    for (s, e, sd) in ((lo[L], e0, 0), (hi[L], e1, 1)):   # 끝면
        if not sk(L, sd): q = [(al + e, bl + e), (ah - e, bl + e), (ah - e, bh - e), (al + e, bh - e)]; poly([P3(s, *p) for p in q], [N3(L, sd)] * 4, [tuv(pt, .3 + (p[0] - al) / w, .1 + min(.85, (p[1] - bl) / h)) for p in q])
def sweep(m, ax, at, f, a, b, prof, ma=0, mb=0, col=None, ao=True, caps=False, sub=None):   # 단면 [(나온 길이 d, 높이 y)] 을 벽을 따라 민다. ma · mb = 끝에서 d 만큼 늘리기(+1 바깥 모서리 · -1 안쪽 모서리)
    k = m.split(':'); pt = k[2]; w, h = TRIM[pt][4:]; o0 = a - hsh(a, at, len(prof)) * w; Q = cells(a, b, w, o0); Q = step(Q, sub) if sub else Q; dr = f if ax == 'x' else -f
    def P3(u, d, y): u2 = u - ma * d if u == Q[0] else u + mb * d if u == Q[-1] else u; return (u2, y, at + f * d) if ax == 'x' else (at + f * d, y, u2)
    for (d0, y0), (d1, y1) in zip(prof, prof[1:]):
        ln = math.hypot(d1 - d0, y1 - y0); v0 = (h - min(ln, h)) * hsh(d0, y0, at)
        if ln < 1e-6: continue
        nd, ny = (y1 - y0) / ln, -(d1 - d0) / ln; n = (0, ny, f * nd) if ax == 'x' else (f * nd, ny, 0)
        for u0, u1 in zip(Q, Q[1:]):
            cu = math.floor(((u0 + u1) / 2 - o0) / w); U = lambda u: ((u - o0) / w - cu) if dr > 0 else 1 - ((u - o0) / w - cu); X = [P3(u0, d0, y0), P3(u1, d0, y0), P3(u1, d1, y1), P3(u0, d1, y1)]; uv = [tuv(pt, U(u0), v0 / h), tuv(pt, U(u1), v0 / h), tuv(pt, U(u1), (v0 + min(ln, h)) / h), tuv(pt, U(u0), (v0 + min(ln, h)) / h)]
            cl = [col(*p) if col else WH for p in X]; X, uv, cl = (X, uv, cl) if dr > 0 else (X[::-1], uv[::-1], cl[::-1]); emit(':'.join(k[:2]), X, [n] * 4, uv, cl, ao)
    if caps:
        for u, s in ((Q[0], -1), (Q[-1], 1)):
            X = [P3(u, d, y) for d, y in prof]; uv = [tuv(pt, .2 + d / w, .2 + min(.7, (y - prof[0][1]) / h)) for d, y in prof]; n = (s, 0, 0) if ax == 'x' else (0, 0, s); X, uv = (X[::-1], uv[::-1]) if (s > 0) == (dr > 0) else (X, uv); X = X if (s > 0) != (dr > 0) else X
            emit(':'.join(k[:2]), X, [n] * len(X), uv, [col(*p) if col else WH for p in X], False)
def pipe(m, pts, r, seg=8, col=WH):   # 관 (부드러운 법선)
    k = m.split(':'); pt = k[2]; w, h = TRIM[pt][4:]; V = lambda a, b: [a[i] - b[i] for i in range(3)]; nm = lambda v: [c / (math.sqrt(sum(q * q for q in v)) or 1) for c in v]; cr = lambda a, b: [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; up = None; rings = []
    q = [pts[0]]   # 긴 토막은 무늬 한 칸마다 나눈다
    for a, b in zip(pts, pts[1:]): L = math.dist(a, b); n = max(1, math.ceil(L / w)); q += [tuple(a[i] + (b[i] - a[i]) * j / n for i in range(3)) for j in range(1, n + 1)]
    for i, p in enumerate(q):
        d = nm(V(q[min(i + 1, len(q) - 1)], q[max(i - 1, 0)])); u = nm(cr(d, up or ([0, 1, 0] if abs(d[1]) < .9 else [1, 0, 0]))); up = cr(u, d); rings.append([[u[j] * math.cos(2 * math.pi * s / seg) + up[j] * math.sin(2 * math.pi * s / seg) for j in range(3)] for s in range(seg)])
    for i in range(len(q) - 1):
        L = math.dist(q[i], q[i + 1])
        for s in range(seg):
            t = (s + 1) % seg; X = [tuple(q[i][j] + rings[i][s][j] * r for j in range(3)), tuple(q[i + 1][j] + rings[i + 1][s][j] * r for j in range(3)), tuple(q[i + 1][j] + rings[i + 1][t][j] * r for j in range(3)), tuple(q[i][j] + rings[i][t][j] * r for j in range(3))]; N = [tuple(rings[i][s]), tuple(rings[i + 1][s]), tuple(rings[i + 1][t]), tuple(rings[i][t])]
            uv = [tuv(pt, a, b) for a, b in ((0, s / seg), (min(1, L / w), s / seg), (min(1, L / w), (s + 1) / seg), (0, (s + 1) / seg))]; g = cr(V(X[1], X[0]), V(X[2], X[0]))
            if sum(a * b for a, b in zip(g, N[0])) < 0: X, N, uv = X[::-1], N[::-1], uv[::-1]
            emit(':'.join(k[:2]), X, N, uv, [col] * 4, False)

# ── 벽 좌표 도우미 ──
OUTW = {w['id']: w for w in WALLS if w['id'] in 'WSNE'}
def face_at(w): return w['at'] + w['out'] * T / 2   # 바깥 면 자리
def wb(m, w, u1, u2, y1, y2, d1, d2, bev=.003, skip='', col=WH, ao=False):   # 바깥 벽 기준 막대: d = 바깥 면에서 바깥(+) · 안(-)
    e = face_at(w); a, b = sorted((e + w['out'] * d1, e + w['out'] * d2)); mp = dict(i=('E' if w['out'] < 0 else 'W') if w['ax'] == 'z' else ('S' if w['out'] < 0 else 'N'), o=('W' if w['out'] < 0 else 'E') if w['ax'] == 'z' else ('N' if w['out'] < 0 else 'S'), l='N' if w['ax'] == 'z' else 'W', r='S' if w['ax'] == 'z' else 'E'); sk = ''.join(mp.get(c, c) for c in skip)   # i 안쪽 · o 바깥쪽 · l r 양 끝
    bar(m, *((a, b, y1, y2, u1, u2) if w['ax'] == 'z' else (u1, u2, y1, y2, a, b)), bev, sk, col, ao)
def wr(m, w, d, u1, u2, y1, y2, out=True, **k): rect(m, w['ax'], face_at(w) + w['out'] * d, w['out'] * (1 if out else -1), u1, u2, y1, y2, **k)
def jamb(m, w, u, s, d1, d2, y1, y2, **k):   # 개구부 옆면 (s = 보는 쪽)
    e = face_at(w); a, b = sorted((e + w['out'] * d1, e + w['out'] * d2)); rect(m, 'x' if w['ax'] == 'z' else 'z', u, s, a, b, y1, y2, **k)
def soff(m, w, y, f, u1, u2, d1, d2, **k): e = face_at(w); a, b = sorted((e + w['out'] * d1, e + w['out'] * d2)); rect(m, 'h', y, f, *((a, b, u1, u2) if w['ax'] == 'z' else (u1, u2, a, b)), **k)

# ── 색: 때 · 허리벽 ──
def cst(x, y, z): k = 1 - .10 * blot(x, y, z) - .16 * max(0, 1 - (CE - y) / .35) * (.5 + .5 * blot(x * 3, 0, z * 3)) - .08 * max(0, 1 - (y - 1.08) / .4); return (.80 * k, .745 * k * .995, .612 * k * .97)   # 미색 뿜칠 (본관 0xd9d2c0 보다 조금 누렇다: 구상 그림)
def cbr(x, y, z): k = 1 - .16 * blot(x, y * .4, z, 2.4) - .30 * max(0, 1 - (y - .10) / .30); return (k * .98, k * .90, k * .88)
CREAM, GREEN = rgb(222, 216, 197), rgb(168, 194, 180)
def cwl(x, y, z, low):   # 실내 벽: 아래 1.1m 옅은 초록 · 모서리와 천장 밑이 그을음
    k = 1 - .10 * blot(x, y, z) - .16 * max(0, 1 - (y - .1) / .35) - .10 * max(0, 1 - (CE - y) / .3); c = GREEN if low else CREAM; return (c[0] * k, c[1] * k, c[2] * k * .985)
def wallrect(ax, at, f, a, b, y0, y1, holes=(), ao=True):   # 허리선에서 색을 딱 끊는다
    if y0 < D['DADO']: rect('in:WALL', ax, at, f, a, b, y0, min(y1, D['DADO']), holes, .62, lambda *p: cwl(*p, True), ao)
    if y1 > D['DADO']: rect('in:WALL', ax, at, f, a, b, max(y0, D['DADO']), y1, holes, .62, lambda *p: cwl(*p, False), ao)
cfl = lambda x, y, z: (lambda k: (k, k * .985, k * .96))(1 - .16 * blot(x, 0, z, 1.3) - (.22 * max(0, 1 - math.hypot(x - DOOR['x'], (z - 66.4) * .8) / .9)))
cconc = lambda x, y, z: (lambda k: (k, k * .99, k * .965))(1.08 - .14 * blot(x, y, z, 2.2) - .22 * max(0, 1 - max(0, y) / .10))

# ── 1. 바깥 벽: 밑단 · 벽돌 · 흰 띠 · 뿜칠 ──
W, S_, N_, E = (OUTW[k] for k in 'WSNE'); BR, BT = D['BRICK'], D['BRICK'] + D['BAND']; dm = next(o for o in S_['op'] if o['id'] == 'dMain'); co = CO['out']
for w in (W, S_, N_, E):
    a, b = w['a'], w['b']; ops = [o for o in w['op'] if o['k'] != 'door']; low = [o for o in ops if o['y0'] < BT + .001]; H = [(o['a'], o['b'], o['y0'], o['y1']) for o in ops] + ([(TR['x1'], TR['x2'], -1, TR['y1'])] if w is S_ else [])
    wr('ex:STUCCO', w, 0, a, b, BR, CE, holes=H, sub=.42, col=cst)
    e = .005; bh = [(o['a'], o['b'], o['y0'], 9) for o in low] + ([(TR['x1'], TR['x2'], -1, 9)] if w is S_ else []); wr('ex:BRICK', w, e, a - e, b + e, .08, BR, holes=[q for q in bh if q[2] < BR - .001], sub=.45, col=cbr, o=(a, BR + .004))
    def runs(cut):   # 띠가 이어지는 구간
        q, u = [], a
        for c0, c1 in sorted(cut): q.append((u, c0)); u = c1
        q.append((u, b)); return [(p, r_, 1 if p == a else 0, 1 if r_ == b else 0) for p, r_ in q if r_ - p > .02]
    dc = [(TR['x1'] - .05, TR['x2'] + .05)] if w is S_ else []; bc = dc + [(co['z1'], co['z2'])] if w is W else dc + [(o['a'] - .04, o['b'] + .04) for o in low]
    for p, q, ma, mb in runs(dc): sweep('ex:TRIM:CONC', w['ax'], face_at(w), w['out'], p, q, [(.025, -.05), (.025, .086), (.016, .10), (.0, .103)], ma, mb, cconc, caps=False, sub=.5)
    for p, q, ma, mb in runs(bc): sweep('ex:TRIM:CONC', w['ax'], face_at(w), w['out'], p, q, [(.003, BR - .002), (.020, BR), (.020, BT - .018), (.0, BT + .004)], ma, mb, lambda *p: cconc(p[0], p[1] + 1, p[2]), caps=True)

# ── 2. 창: 옆벽 · 창틀 · 창짝 · 유리 · 턱 ──
FR, DD, DP, LAP = WIN['fr'], WIN['d'], WIN['dep'], WIN['lap']; SW, TH = .036, .022   # 창짝 살 폭 · 두께
def sash(w, u1, u2, y1, y2, d, frost=False, hook=0):   # 미닫이 한 짝 (d = 가운데 깊이)
    c = (1, 1, 1); t = TH / 2; wb('ex:TRIM:ALU', w, u1, u1 + SW, y1, y2, -d - t, -d + t, .002, '', c); wb('ex:TRIM:ALU', w, u2 - SW, u2, y1, y2, -d - t, -d + t, .002, '', c); wb('ex:TRIM:ALU', w, u1 + SW, u2 - SW, y1, y1 + .046, -d - t, -d + t, .002, 'lrD', c); wb('ex:TRIM:ALU', w, u1 + SW, u2 - SW, y2 - .036, y2, -d - t, -d + t, .002, 'lrU', c); g = (u1 + SW, u2 - SW, y1 + .046, y2 - .036)
    for s in (1, -1): wr('ex:TRIM:FROST' if frost else 'GLASS:G', w, -d + s * .002, *g, out=s > 0, ao=False, **({'fit': True} if frost else {}))
    if hook: u = u1 + SW / 2 if hook < 0 else u2 - SW / 2; wb('ex:TRIM:DARK', w, u - .009, u + .009, (y1 + y2) / 2 - .05, (y1 + y2) / 2 + .05, -d - t - .006, -d + t + .006, .002)
for w in (W, S_, N_):
    for o in w['op']:
        if o['k'] == 'door': continue
        a, b, y0, y1, n = o['a'], o['b'], o['y0'], o['y1'], o['n']; ns = -1 if w['out'] < 0 else 1; IN = -T
        for (u, s) in ((a, 1), (b, -1)): jamb('ex:STUCCO', w, u, s, 0, -DD - .004, y0, y1, col=lambda *p: tuple(v * .9 for v in cst(*p))); duty = o['id'] == 'wDuty'; [jamb('in:TRIM:PAPER' if duty else 'in:WALL', w, u, s, -DD - DP, IN, *q, col=None if duty else (lambda *p, L=L: cwl(*p, L))) for q, L in (((y0, max(y0, min(y1, D['DADO']))), True), ((max(y0, D['DADO']), y1), False)) if q[1] - q[0] > .001]
        soff('ex:STUCCO', w, y1, -1, a, b, 0, -DD - .004, col=lambda *p: tuple(v * .8 for v in cst(*p))); soff('in:WALL', w, y1, -1, a, b, -DD - DP, IN, col=lambda *p: cwl(*p, False))
        d1, d2 = -DD, -DD - DP; al = 'ex:TRIM:ALU'
        wb(al, w, a, a + FR, y0, y1, d1, d2, .003, 'lDU'); wb(al, w, b - FR, b, y0, y1, d1, d2, .003, 'rDU'); wb(al, w, a + FR, b - FR, y0, y0 + FR, d1, d2, .003, 'lrD'); wb(al, w, a + FR, b - FR, y1 - FR, y1, d1, d2, .003, 'lrU')
        [wb(al, w, a + FR, b - FR, y0 + FR, y0 + FR + .010, -q - .0015, -q + .0015, 0, 'lrD') for q in (WIN['out'] + .014, WIN['inn'] + .014)]   # 미닫이 홈 레일
        ca, cb, ya, yb = a + FR - .004, b - FR + .004, y0 + FR + .002, y1 - FR + .006; ww = (cb - ca + (n - 1) * LAP) / n; high = o['k'] == 'high'
        for i in range(n):
            u = ca + i * (ww - LAP)
            if o.get('serve') and i == 1: continue   # 가운데 짝은 SM_GRD_SASH (움직인다)
            sash(w, u, u + ww, ya, yb, WIN['out'] if (i % 2 == 0) else WIN['inn'], high, 0 if o.get('serve') or high else (1 if i == 0 else -1))
        if n == 2 and not high: u = ca + ww - LAP; q = (u + .02, cb - .006, ya + .01, yb - .012); wr('ex:STAIN:SCREEN', w, -DD - .006, *q, ao=False); [wb(al, w, *e_, -DD - .003, -DD - .011, 0) for e_ in ((q[0] - .012, q[0], q[2], q[3]), (q[1] - .012, q[1], q[2], q[3]))]   # 바깥 방충망 (북 · 남 창의 한쪽)
        if not o.get('serve'):
            sweep('ex:TRIM:CONC', w['ax'], face_at(w), w['out'], a - .04, b + .04, [(0, y0 - .062), (.042, y0 - .060), (.050, y0 - .052), (.050, y0 - .016), (.044, y0 - .010), (-DD - .002, y0 + .003)], col=lambda *p: cconc(p[0], p[1] + 1, p[2]), caps=True)
            soff('in:TRIM:WOOD' if not high else 'in:WALL', w, y0 + .001, 1, a, b, -DD - DP, IN, ao=not high, **({'swap': w['ax'] == 'z'} if not high else {'col': lambda *p: cwl(*p, False)}))
            if not high: wb('in:TRIM:WOOD', w, a - .035, b + .035, y0 - .026, y0 + .001, IN + .001, IN - .038, .005, 'o')
# 민원 창구: 돌 선반 두 장 (가운데 이음) · 안쪽 나무 턱
y = co['y']; mid = (co['z1'] + co['z2']) / 2; ws = W['op'][0]
for z1, z2 in ((co['z1'], mid - .001), (mid + .001, co['z2'])): bar('ex:TRIM:GRAN', co['x1'], co['x2'] + .001, y - co['t'], y, z1, z2, .006, 'E', ao=False)
soff('ex:TRIM:GRAN', W, y - .0008, 1, ws['a'], ws['b'], .014, -DD, ao=True, swap=True); [bar('ex:TRIM:CONC', co['x1'] + .05, X1, y - co['t'] - .10, y - co['t'], z - .04, z + .04, .008, 'EU', (.86, .85, .82)) for z in (co['z1'] + .35, mid, co['z2'] - .35)]
ci = CO['in']; bar('in:TRIM:WOOD', X1 + DD + DP - .002, ci['x2'], y - ci['t'], y, ws['a'], ws['b'], .007, 'W'); [bar('in:TRIM:WOOD', X1 + T, X1 + T + .10, y - ci['t'] - .07, y - ci['t'], z - .012, z + .012, .003, 'WU') for z in (63.4, 64.55, 65.7)]
bar('in:TRIM:WOOD', X1 + T, X1 + T + .018, y - ci['t'] - .055, y - ci['t'], ws['a'], ws['b'], .004, 'WU')

# ── 3. 바깥문 · 교창 틀 ──
x1, x2, zo, zi = dm['a'], dm['b'], Z2, Z2 - T; st = 'ex:TRIM:STEEL'; hz = DOOR['hz']; c0 = (.96, .97, .98)
for a, b in ((x1 - .05, x1 + .001), (x2 - .001, x2 + .05)): bar(st, a, b, .0, TR['y1'] + .05, zo - .004, zo + .018, .004, 'DN', c0); bar(st, a, b, FL, TR['y1'] + .05, zi - .012, zi + .004, .004, 'DS', c0)
bar(st, x1, x2, TR['y1'], TR['y1'] + .05, zo - .004, zo + .018, .004, 'WEN', c0); bar(st, x1, x2, TR['y1'], TR['y1'] + .05, zi - .012, zi + .004, .004, 'WES', c0); bar(st, x1, x2, dm['y1'], TR['y0'], zi - .012, zo + .012, .004, 'WE', c0)   # 문과 교창 사이 가로대
for x, s in ((x1, 1), (x2, -1)): rect(st, 'z', x, s, zi, zo, .0, TR['y1'], swap=True, ao=True)
rect(st, 'h', TR['y1'], -1, x1, x2, zi, zo, ao=True)
bar(st, x1, x1 + .034, FL, dm['y1'], zi + .002, hz - DOOR['t'] - .003, .004, 'WDU', c0); bar(st, x2 - .034, x2, FL, dm['y1'], zi + .002, hz - DOOR['t'] - .003, .004, 'EDU', c0); bar(st, x1 + .034, x2 - .034, dm['y1'] - .034, dm['y1'], zi + .002, hz - DOOR['t'] - .003, .004, 'WEU', c0)   # 문받이
q = .032; z = TR['z']; [bar(st, *e_, z - .024, z + .024, .004, sk, c0) for e_, sk in (((x1, x1 + q, TR['y0'], TR['y1']), 'WDU'), ((x2 - q, x2, TR['y0'], TR['y1']), 'EDU'), ((x1 + q, x2 - q, TR['y0'], TR['y0'] + q), 'WED'), ((x1 + q, x2 - q, TR['y1'] - q, TR['y1']), 'WEU'))]; [rect('GLASS:G', 'x', z + s * .002, s, x1 + q, x2 - q, TR['y0'] + q, TR['y1'] - q, ao=False) for s in (1, -1)]
bar('ex:TRIM:GRAN', x1, x2, -.05, FL, zi - .008, zo + .045, .006, 'WED', (.86, .84, .80))

# ── 4. 지붕: 처마 밑면 · 물끊기 홈 · 판 옆 · 난간 · 방수 바닥 · 홈통 ──
ev, tp = D['EAVE'], J['TOP']; deck = CE + D['SLAB']; ip = ev - D['PAR'] * .4   # 난간 두께 120
ip = ev - .12; prof = [(-.002, CE), (ev - .075, CE), (ev - .075, CE + .012), (ev - .060, CE + .012), (ev - .060, CE), (ev - .026, CE), (ev - .020, CE + .006), (ev - .020, tp - .072), (ev, tp - .066), (ev, tp - .012), (ev - .012, tp), (ip + .004, tp - .006), (ip - .008, tp - .016), (ip - .008, tp - .05), (ip, tp - .055), (ip, deck + .06), (ip - .05, deck + .010)]
def croof(x, y, z): k = 1 - .10 * blot(x, y, z, 2.0) - (.10 if y < CE + .02 else 0) - .05 * max(0, 1 - (y - CE) / .06); return (1.10 * k, 1.09 * k, 1.06 * k)
for w in (W, S_, N_, E): sweep('ex:TRIM:CONC', w['ax'], face_at(w), w['out'], w['a'], w['b'], prof, 1, 1, croof, sub=.8)
q = ip - .05; rect('ex:TRIM:ROOF', 'h', deck + .010, 1, X1 - q, X2 + q, Z1 - q, Z2 + q, sub=None, col=lambda x, y, z: (lambda k: (k, k, k * .97))(1 - .25 * blot(x, 0, z, 1.1)))
pv = 'ex:TRIM:PVC'
for d in J['DRAINS']:
    x, s, z = d['x'], d['out'], d['z'] + d['out'] * .075; bar(pv, x - .085, x + .085, CE - .20, CE + .001, *sorted((d['z'], d['z'] + s * .165)), .006, 'NU' if s > 0 else 'SU'); bar(pv, x - .062, x + .062, CE - .26, CE - .20, *sorted((d['z'] + s * .010, d['z'] + s * .14)), .006, 'U')
    pipe(pv, [(x, CE - .25, z), (x, .16, z), (x, .115, z + s * .012), (x, .075, z + s * .05), (x, .055, z + s * .12)], .045, 9); [bar('ex:TRIM:ALU', x - .055, x + .055, v, v + .022, *sorted((d['z'], z + s * .052)), .003, 'N' if s > 0 else 'S') for v in (.55, 1.40, 2.15)]
    zz = d['z'] - s * 0 + s * (ip - .12); bar('ex:TRIM:DARK', x - .06, x + .06, deck + .008, deck + .030, zz - .06, zz + .06, .006, 'D')   # 옥상 물받이 망
# 실외기 배관(흰 테이프) · 계량기 전선관
pipe(pv, [(11.95, .42, Z2 + .20), (11.72, .44, Z2 + .10), (11.72, .60, Z2 + .034), (11.72, 2.40, Z2 + .034), (11.72, 2.47, Z2 + .02), (11.72, 2.47, Z2 - .02)], .024, 8, (1.5, 1.45, 1.32)); [bar('ex:TRIM:ALU', 11.68, 11.76, v, v + .02, Z2, Z2 + .062, .003, 'N') for v in (1.2, 1.9)]
mt = next(k for k in J['KIT'] if k['id'] == 'meter'); pipe(pv, [(X2 + .05, mt['ys'][1] - .02, mt['z']), (X2 + .05, CE - .10, mt['z']), (X2 + .05, CE - .03, mt['z'] - .06), (X2 + .05, CE - .03, 63.2)], .013, 7, (.75, .76, .78)); pipe(pv, [(X2 + .05, mt['ys'][0] + .02, mt['z'] - .05), (X2 + .045, 1.16, mt['z'] - .05), (X2 - .02, 1.12, mt['z'] - .05)], .011, 7, (.6, .6, .62)); [bar('ex:TRIM:ALU', X2, X2 + .066, v, v + .016, mt['z'] - .02, mt['z'] + .02, .002, 'W') for v in (1.95, 2.45)]

# ── 5. 물자국 (알파 판) ──
rain = CE - .006
for w in (W, S_, N_, E):
    H = [(o['a'] - .02, o['b'] + .02, 0, o['y1'] + .02) for o in w['op']] + ([(TR['x1'] - .055, TR['x2'] + .055, 0, TR['y1'] + .055)] if w is S_ else []); u = w['a'] - R.random() * .5; i = R.randrange(2)
    while u < w['b'] - .1:
        a, b = max(u, w['a']), min(u + 1.2, w['b']); L = (.9, .62, .78)[int(hsh(u, w['at']) * 3)]
        if b - a > .15: wr('ex:STAIN:RAIN%d' % (1 + i % 2), w, .0025, a, b, rain - .9, rain, holes=H, ao=False, o=(u, rain - .9))
        u += 1.2; i += 1
    for o in w['op']:   # 창 밑 녹물
        if o['k'] == 'door' or o.get('serve'): continue
        y0 = o['y0'] - .06; onb = y0 < BT; q = min(.6, y0 - .12) * (.8 if onb else 1)
        for u in (o['a'] - .06, o['b'] - .84 if o['w'] > 1 else o['a'] + .1): ub = min(u + .9, o['b'] + .10); wr('ex:STAIN:RUST', w, .0085 if onb else .003, u, ub, max(y0 - q, BT + .006 if not onb and y0 - q < BT else 0), y0, ao=False, fit=True)
    e = face_at(w) + w['out'] * (ev - .0185); rect('ex:STAIN:FASC', w['ax'], e, w['out'], w['a'] - ev + .02, w['b'] + ev - .02, tp - .072 - .42, tp - .072, holes=[(-99, 99, 0, CE + .004)], ao=False, o=(R.random() * 1.6, tp - .072 - .42))
    ops = [(TR['x1'] - .055, TR['x2'] + .055, 0, 9)] if w is S_ else []; wr('ex:STAIN:BASE', w, .0085, w['a'] - .006, w['b'] + .006, .10, .50, holes=ops, ao=False, o=(R.random() * 1.6, .10))
for x, z, v in ((6.3, Z2 + .24, 0), (9.6, Z2 + .27, 0), (12.6, Z2 + .22, 0), (7.6, Z1 - .25, 0), (11.9, Z1 - .22, 0), (X1 - .25, 63.6, 1), (X1 - .23, 66.0, 1), (X2 + .24, 64.9, 1)): a, b = (.6, .19) if not v else (.19, .6); rect('ex:STAIN:RING', 'h', CE - .003, -1, x - a, x + a, z - b, z + b, ao=False, fit=True, swap=False)

# ── 6. 실내 ──
def holes_of(ax, at):   # 이 벽면에 난 구멍
    for w in WALLS:
        if w['ax'] == ax and abs(abs(at - w['at']) - w['t'] / 2) < .002: return [(o['a'], o['b'], -1 if o['y0'] == 0 else o['y0'], (TR['y1'] if o['id'] == 'dMain' else o['y1'])) for o in w['op']]
    return []
of, nk, ky, pt_, dt = (RM[k] for k in ('office', 'nook', 'keys', 'pit', 'duty')); inner = {}
ROOMW = [(of['x1'], of['x2'], of['z1'], of['z2'], 'office'), (nk['x1'], nk['x2'], nk['z1'], nk['z2'], 'nook'), (ky['x1'], ky['x2'], ky['z1'], ky['z2'], 'keys'), (pt_['x1'], dt['x2'], pt_['z1'], pt_['z2'], 'duty')]
SKP = [(.013, FL), (.013, FL + .086), (.007, FL + .098), (.0, FL + .100)]
for x1_, x2_, z1_, z2_, id_ in ROOMW:
    for ax, at, f, a, b in (('x', z1_, 1, x1_, x2_), ('x', z2_, -1, x1_, x2_), ('z', x1_, 1, z1_, z2_), ('z', x2_, -1, z1_, z2_)):
        H = holes_of(ax, at)
        if id_ == 'duty': rect('in:TRIM:PAPER', ax, at, f, a, b, FL, CE, H, 1.1, lambda x, y, z: (lambda k: (k, k * .99, k * .965))(1 - .12 * blot(x, y, z) - .20 * max(0, 1 - (y - .1) / .4) - .10 * max(0, 1 - (CE - y) / .3)), o=(x2_ if ax == 'x' else z1_, FL + .20))
        else: wallrect(ax, at, f, a, b, FL, CE, H)
        cut = [(h[0] - .052, h[1] + .052) if h[1] - h[0] < .99 else (h[0], h[1]) for h in H if h[2] < 0]
        if id_ == 'nook': cut += [(a, b)] if (ax, f) == ('x', 1) else [(z1_, 63.40)] if ax == 'z' else []
        if id_ == 'duty': cut += [(dt['x1'] - .002, x2_)] if ax == 'x' else [(a, b)] if at == x2_ else []
        u = a; seg = []
        for c0, c1 in sorted(cut) + [(b, b)]:
            if c0 - u > .03: seg.append((u, c0))
            u = max(u, c1)
        for p, q in seg: sweep('in:TRIM:SKIRT', ax, at, f, p, q, SKP, -1 if p == a else 0, -1 if q == b else 0, caps=True, ao=False)
        if id_ == 'duty' and (at == x2_ or ax == 'x'): p = a if at == x2_ else dt['x1'] + .02; sweep('in:TRIM:ONDOL', ax, at, f, p, b, [(.02, dt['y']), (.006, dt['y'] + .012), (.004, dt['y'] + .066), (.0, dt['y'] + .068)], -1 if at == x2_ else 0, -1, ao=False)   # 벽으로 꺾어 올린 장판
        sweep('in:TRIM:' + ('WOOD' if id_ == 'duty' else 'CONC'), ax, at, f, a, b, [(0, CE - .034), (.012, CE - .034), (.020, CE - .020), (.020, CE)] if id_ == 'duty' else [(0, CE - .022), (.016, CE - .020), (.022, CE)], -1, -1, (lambda *p: (.55, .5, .48)) if id_ == 'duty' else (lambda *p: (.86, .84, .78)), ao=False)
    rect('in:TRIM:CEIL', 'h', CE, -1, x1_, x2_, z1_, z2_, sub=None, col=lambda x, y, z: (lambda k: (k, k * .985, k * .95))(1 - .13 * blot(x, 0, z, 1.5)), o=(x1_ - .15, z1_ - .1))
rect('in:TRIM:VINYL', 'h', FL, 1, of['x1'], of['x2'], of['z1'], of['z2'], sub=.6, col=cfl, o=(of['x1'] + .75, of['z1'] + .3)); rect('in:TRIM:VINYL', 'h', FL, 1, ky['x1'], ky['x2'], ky['z1'], ky['z2'], sub=.8, col=cfl, o=(ky['x1'], ky['z1'] + .2)); rect('in:TRIM:FTILE', 'h', FL, 1, nk['x1'], nk['x2'], nk['z1'], nk['z2'], sub=.8, col=cfl, o=(nk['x1'], nk['z1'])); rect('in:TRIM:FTILE', 'h', FL, 1, pt_['x1'], pt_['x2'], pt_['z1'], pt_['z2'], sub=.8, col=cfl, o=(pt_['x1'], pt_['z1']))
# 온돌: 앞 단은 장판지가 둥글게 접혀 내려온다
y = dt['y']; rect('in:TRIM:ONDOL', 'h', y, 1, dt['x1'] + .018, dt['x2'], dt['z1'], dt['z2'], sub=.6, col=lambda x, y, z: (lambda k: (k, k * .97, k * .93))(1 - .16 * blot(x, 0, z, 1.6)), o=(dt['x1'] - .30, dt['z1'] + .12)); sweep('in:TRIM:ONDOL', 'z', dt['x1'], -1, dt['z1'], dt['z2'], [(-.002, FL + .052), (.006, FL + .054), (.007, y - .030), (.002, y - .012), (-.007, y - .003), (-.018, y)][::1], ao=True, sub=.7); sweep('in:TRIM:SKIRT', 'z', dt['x1'], -1, dt['z1'], dt['z2'], [(-.002, FL), (-.002, FL + .054)])
# 탕비 벽타일 1.5m (북 · 서 · 동 모서리)
tt = FL + 1.5; tz = 63.40; g = .007
rect('in:TRIM:WTILE', 'x', nk['z1'] + g, 1, nk['x1'], nk['x2'], FL, tt, holes=[(o['a'], o['b'], o['y0'], o['y1']) for o in N_['op']], o=(nk['x1'], FL - .1), sub=None); rect('in:TRIM:WTILE', 'z', nk['x1'] + g, 1, nk['z1'], tz, FL, tt, o=(nk['z1'], FL - .1)); rect('in:TRIM:WTILE', 'z', nk['x2'] - g, -1, nk['z1'], tz, FL, tt, o=(nk['z1'], FL - .1))
rect('in:TRIM:WTILE', 'h', tt, 1, nk['x1'], nk['x2'], nk['z1'], nk['z1'] + g, ao=False); [(rect('in:TRIM:WTILE', 'h', tt, 1, *q, nk['z1'], tz, ao=False), rect('in:TRIM:WTILE', 'x', tz, 1, *q, FL, tt, ao=False)) for q in ((nk['x1'], nk['x1'] + g), (nk['x2'] - g, nk['x2']))]
# 안벽 개구부: 옆면 · 문틀 · 문턱
for w in WALLS:
    if w['id'] not in ('P1', 'P3'): continue
    for o in w['op']:
        a, b, y1, lo, hi = o['a'], o['b'], o['y1'], w['at'] - P / 2, w['at'] + P / 2
        if o['k'] == 'pass':
            for z, s in ((a, 1), (b, -1)): wallrect('x', z, s, lo, hi, FL, y1)
            rect('in:WALL', 'h', y1, -1, lo, hi, a, b, col=lambda *p: cwl(*p, False)); rect('in:TRIM:VINYL', 'h', FL, 1, lo, hi, a, b, col=cfl); bar('in:TRIM:ALU', hi - .035, hi + .005, FL - .001, FL + .005, a, b, .002, 'DNS'); continue
        m = 'in:TRIM:WOOD' if o['leaf'] == 'wood' else 'in:TRIM:STEEL'; k = .018; c = (.62, .60, .60) if o['leaf'] == 'wood' else (1.02, 1.06, 1.0)
        bar(m, lo - .012, hi + .012, FL, y1, a, a + k, .003, 'ND', c); bar(m, lo - .012, hi + .012, FL, y1, b - k, b, .003, 'SD', c); bar(m, lo - .012, hi + .012, y1 - k, y1, a + k, b - k, .003, 'NSU', c)
        for x, s in ((lo, -1), (hi, 1)):
            q = sorted((x, x + s * .013)); f = 'E' if s < 0 else 'W'; bar(m, *q, FL, y1 + .05, a - .05, a + .001, .004, 'D' + f, c); bar(m, *q, FL, y1 + .05, b - .001, b + .05, .004, 'D' + f, c); bar(m, *q, y1 - .001, y1 + .05, a, b, .004, 'NS' + f, c)
        rect('in:TRIM:VINYL', 'h', FL, 1, lo, hi, a, b, col=cfl); bar('in:TRIM:WOOD' if o['leaf'] == 'wood' else 'in:TRIM:ALU', w['at'] - .025, w['at'] + .025, FL, FL + .012, a + k, b - k, .004, 'DNS', (.7, .68, .66))
# 벽 전선 몰딩 (스위치 위 · 분전반 위 · 콘센트)
cm = (1.55, 1.50, 1.34)
for x, z, y0, wl in ((8.985, of['z2'], 1.25, 'S'), (of['x2'], 64.50, 1.25, 'E'), (of['x2'], 65.19, 1.25, 'E'), (nk['x1'], 63.0, 1.85, 'W')): bar('in:TRIM:PVC', *((x - .010, x + .010, y0, CE - .02, z - .010, z) if wl == 'S' else (x - .010, x, y0, CE - .02, z - .010, z + .010) if wl == 'E' else (x, x + .010, y0, CE - .02, z - .010, z + .010)), .002, 'DU' + wl, cm)
pipe('in:TRIM:PVC', [(ky['x2'] - .018, .42, 63.02), (ky['x2'] - .018, 2.56, 63.02), (ky['x2'] - .018, 2.60, 62.98), (ky['x2'] - .018, 2.60, 62.56), (ky['x2'] - .05, 2.60, 62.518), (ky['x1'] + .02, 2.60, 62.518)], .010, 6, (1.15, 1.2, 1.12))   # 열쇠보관실 노출 전선관

# ── 7. 블렌더 메시 ──
import bpy, bmesh
from mathutils import Vector, Matrix
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(); sc = bpy.context.scene; MT = {}
def mat(n):
    if n not in MT: m = bpy.data.materials.new(n); m.use_nodes = True; m.use_backface_culling = True; MT[n] = m
    return MT[n]
def build(name, fs):
    ms = sorted({f[0] for f in fs}); idx = {m: i for i, m in enumerate(ms)}; V, vd, PL, NO, UV, CL, MI = [], {}, [], [], [], [], []
    for m, p, n, uv, c, ao in fs:
        ids = []
        for q in p:
            k = (m, *(round(v, 4) for v in q)); i = vd.get(k)
            if i is None: i = vd[k] = len(V); V.append((q[0] - S['cx'], -(q[2] - S['cz']), q[1]))
            ids.append(i)
        keep = [j for j in range(len(ids)) if ids[j] != ids[j - 1]]
        if len(set(ids)) < 3 or len(set(ids)) != len(keep): continue
        PL.append([ids[j] for j in keep]); MI.append(idx[m]); NO += [Vector((n[j][0], -n[j][2], n[j][1])).normalized() for j in keep]; UV += [uv[j] for j in keep]; CL += [(*c[j], 1) for j in keep]
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], PL); u0 = me.uv_layers.new(name='UVMap'); u1 = me.uv_layers.new(name='AO'); ca = me.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER')
    assert len(me.loops) == len(UV), (len(me.loops), len(UV))
    u0.data.foreach_set('uv', [v for q in UV for v in q]); u1.data.foreach_set('uv', [.0015] * (2 * len(UV))); ca.data.foreach_set('color', [v for q in CL for v in q]); me.polygons.foreach_set('material_index', MI); me.polygons.foreach_set('use_smooth', [True] * len(PL)); [me.materials.append(mat(m)) for m in ms]; me.normals_split_custom_set(NO); me.update(); print(name, '잘못된 면', me.validate(verbose=False)); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
tris = lambda o: sum(len(p.vertices) - 2 for p in o.data.polygons); big, det = build('BIG', [f for f in FACES if f[5]]), build('DET', [f for f in FACES if not f[5]]); cnt = {}
for f in FACES: cnt[f[0]] = cnt.get(f[0], 0) + len(f[1]) - 2
print('SHELL big', tris(big), 'det', tris(det), 'sum', tris(big) + tris(det), cnt)
def sel(*os_): bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in os_]; bpy.context.view_layer.objects.active = os_[0]
AS = 1024; sel(big); big.data.uv_layers.active = big.data.uv_layers['AO']; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=.002, area_weight=0, correct_aspect=False, scale_to_bounds=False); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.0022, rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
for l in big.data.uv_layers['AO'].data: l.uv = (.008 + l.uv[0] * .990, .008 + l.uv[1] * .990)
if not NOAO:
    sc.render.engine = 'CYCLES'; sc.cycles.samples = int(os.environ.get('AO_SPP', 40)); sc.cycles.use_denoising = False; sc.render.threads_mode = 'FIXED'; sc.render.threads = 6; w = bpy.data.worlds.new('W'); sc.world = w; w.light_settings.distance = 1.0; furn, cache = [], {}
    gone = [f for f in det.data.polygons if det.data.materials[f.material_index].name in ('GLASS:G', 'ex:STAIN')]; occ = det.copy(); occ.data = det.data.copy(); sc.collection.objects.link(occ); bm = bmesh.new(); bm.from_mesh(occ.data); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.faces[f.index] for f in gone], context='FACES'); bm.to_mesh(occ.data); bm.free(); det.hide_render = True
    for k in J['KIT']:   # 큰 가구 그늘도 함께 굽는다
        n = k['m']; f = ROOT + 'assets/models/' + (n + '.glb' if '/' in n else '%s/%s.gltf' % (n, n)); f = OUT + os.path.basename(f) if os.path.exists(OUT + os.path.basename(f)) else f   # meshopt 로 싸기 전 원본을 읽는다
        if k.get('soft') or k['h'] < .3 or not os.path.exists(f) or os.path.getsize(f) > 1.3e6: continue
        if n not in cache:
            b4 = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f); new = [o for o in bpy.data.objects if o not in b4]; bpy.context.view_layer.update(); cache[n] = [(o.data, o.matrix_world.copy()) for o in new if o.type == 'MESH']; [bpy.data.objects.remove(o) for o in new]
        v = k.get('v') or [1, 1, 1]; y = k['y'] + (0 if k.get('on') in ('w', 'ext') or k.get('ext') else FL); M = Matrix.Translation((k['x'] - S['cx'], -(k['z'] - S['cz']), y)) @ Matrix.Rotation(k['ry'], 4, 'Z') @ Matrix.Diagonal((v[0], v[2], v[1], 1))
        for me, mw in cache[n]: o = bpy.data.objects.new('K', me); o.matrix_world = M @ mw; sc.collection.objects.link(o); furn.append(o)
    for me in {o.data for o in furn}:   # 재질은 필요 없다 (그림까지 올리면 메모리만 쓴다)
        me.materials.clear()
    [bpy.data.images.remove(i) for i in list(bpy.data.images)]; g = bpy.data.meshes.new('G'); g.from_pydata([(-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0)], [], [(0, 1, 2, 3)]); go = bpy.data.objects.new('G', g); sc.collection.objects.link(go); go.location.z = -.002
    im = bpy.data.images.new('AO', AS, AS); im.colorspace_settings.name = 'Non-Color'
    for m in big.data.materials: t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; m.node_tree.nodes.active = t
    sel(big); sc.render.bake.margin = 4; bpy.ops.object.bake(type='AO', use_clear=True)
    import numpy as np; px = np.array(im.pixels[:], dtype=np.float32).reshape(AS, AS, 4)[..., 0]; px[:7, :7] = 1; pad = np.pad(px, 1, mode='edge'); e = sum(pad[1 + i:AS + 1 + i, 1 + j:AS + 1 + j] * c for i, j, c in ((0, 0, .36), (0, 1, .16), (1, 0, .16), (0, -1, .16), (-1, 0, .16))); e = np.clip(e, .30, 1); e[:6, :6] = 1; q = np.ones((AS, AS, 4), np.float32); q[..., :3] = e[..., None]; im.pixels = q.ravel().tolist(); im.filepath_raw = AOF; im.file_format = 'WEBP'; im.save(quality=84) if 'quality' in im.bl_rna.functions['save'].parameters else im.save(); print('AO', os.path.getsize(AOF) // 1024, 'KB mean %.3f' % float(e.mean()))
    for o in furn + [occ, go]: bpy.data.objects.remove(o)
    for m in big.data.materials: N = m.node_tree.nodes; t = next(q for q in N if q.type == 'TEX_IMAGE'); N.remove(t)
sel(big, det); bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = o.data.name = 'SM_GRD_SHELL'; o.data.uv_layers.active = o.data.uv_layers['UVMap']; o.data.uv_layers['UVMap'].active_render = True; o.data.color_attributes.active_color_index = 0; f = OUT + 'SM_GRD_SHELL.glb'
bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', use_selection=True, export_yup=True, export_apply=True, export_image_format='NONE', export_vertex_color='ACTIVE'); print('GLB', os.path.getsize(f) // 1024, 'KB tris', tris(o), 'materials', len(o.data.materials))
