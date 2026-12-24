# 큰 홀 건물 본체 (체육관 · 수영장 · 대강당): 설계 JSON(hall_json.mjs) → 외벽(덩어리마다 높이가 다르다) · 박공벽 · 아치 지붕과 트러스 · 칸막이 · 높인 바닥 · 계단 · 창 · 문틀 · 배관 → AO → GLB
#   DORM_JSON=gym.json DORM_CAD=. blender -b --factory-startup --python tools/tex/hall_shell.py -- <출력 폴더> <AO webp> [미리보기 앞이름 또는 -] [noao]
#   면 만들기 · 창 · 메시 · 굽기 · 내보내기는 dorm_shell.py 의 같은 토막을 쓴다 (좌표: x 동 · y 위 · z 남)
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = open(HERE + '/dorm_shell.py', encoding='utf8').read(); cut = lambda a, b=None: SRC[SRC.index(a):SRC.index(b) if b else None]
_J = json.load(open(os.environ['DORM_JSON'], encoding='utf8')); _J['LIGHTS'] = [{**l, 'lamps': [[q[0], q[1]] for q in l['lamps']]} for l in _J['LIGHTS']]; _J.update(ZW=0, GX=[], CORRS=[], HATCH=None, ST=None, CAMS=_J['META']['cams'])
_load = json.load; json.load = lambda f, **k: _J
exec(compile(cut('import bpy', '# ── 1. CAD'), 'dorm_shell.py', 'exec')); json.load = _load
FL, VOL, WALLS, MS = .012, J['VOL'], J['WALLS'], META['main']; PR = J['META'].get('fin') or {}; PH_ = .25   # PH_ = 지붕 두께
TILE.update(MAPLE=2.28, MOSA=.60, SLAT=.864, STAGE=2.28, F03=2.1, CARPET=1.2, CHECKER=.6, METALR=1.0, VELVET=1.0)
_side = side
def side(s, u, y, n):   # 'c0' 처럼 소문자 = 안쪽 큰 벽(고창)의 바깥면
    if s[0] == 'c': w = WALLS[int(s[1:])]; g = w['th'] / 2; d = w.get('out', -1); return (w['at'] + d * (g + n), y, u) if w['ax'] == 'x' else (u, y, w['at'] + d * (g + n))
    return _side(s, u, y, n)
def wquad(m, s, u1, u2, y1, y2, n, out=True, uv=None):
    q = [side(s, u1, y1, n), side(s, u2, y1, n), side(s, u2, y2, n), side(s, u1, y2, n)]; o = Vector(side(s, u1, y1, n + 1)) - Vector(q[0]); nn = (Vector(q[1]) - Vector(q[0])).cross(Vector(q[2]) - Vector(q[0]))
    if (nn.dot(o) > 0) != out: q = [q[1], q[0], q[3], q[2]]
    face(m, q, uv)
arch = lambda v, x: v['h'] + v.get('rise', 0) * (1 - ((2 * x - v['x1'] - v['x2']) / (v['x2'] - v['x1'])) ** 2)
room = lambda x, z: next((r for r in RM if r['x1'] < x < r['x2'] and r['z1'] < z < r['z2']), None)
FLOOR = dict(court='MAPLE', stage='STAGE', off='DECO', store='F05', lobby='TERR', wet='F04', pool='F04', mach='F05', seat='CARPET', carpet='CARPET'); CEILM = dict(court=None, stage='C02', off='C01', store='C04', lobby='C01', wet='C03', pool=None, mach='C04', seat='C01', carpet='C01')
LOWW = dict(court='LPM', stage='C02', store='W04', lobby='W01G', off='W01', wet='W05', pool='MOSA', mach='W04', seat='SLAT', carpet='DARKWOOD'); HIGHW = dict(stage='C02', store='W04', wet='W05', mach='W04', seat='W03', carpet='W03')
for d_, k in ((FLOOR, 'floor'), (CEILM, 'ceil'), (LOWW, 'low'), (HIGHW, 'high')): d_.update(PR.get(k) or {})
dado = lambda r: r.get('dado', D['DADO'])
def ori(m, pts, want, ao=False):   # want 쪽을 보게 감는다
    n = Vector((0, 0, 0)); o = Vector(pts[0])
    for i in range(1, len(pts) - 1): n += (Vector(pts[i]) - o).cross(Vector(pts[i + 1]) - o)
    face(m, pts if n.dot(Vector(want)) > 0 else pts[::-1], None, ao)
YS = sorted({v for r in RM for v in (r['y'], r['ce'], r['y'] + dado(r))})
def cells(ax, c, a, b, sg, y0, y1, holes, mat, ys=()):   # 벽 한 면: 개구부 · 방 경계 · 마감 높이로 잘라 붙인다
    e = 'x1 x2'.split() if ax == 'z' else 'z1 z2'.split(); us = sorted({a, b, *[u for h in holes for u in h[:2]], *[r[k] for r in RM for k in e]}); us = [u for u in us if a - 1e-6 <= u <= b + 1e-6]; vs = sorted({y0, y1, *[v for h in holes for v in h[2:]], *ys}); vs = [v for v in vs if y0 <= v <= y1]; w = (0, 0, sg) if ax == 'z' else (sg, 0, 0)
    for u1, u2 in zip(us, us[1:]):
        if u2 - u1 < 1e-4: continue
        run = None
        for v1, v2 in list(zip(vs, vs[1:])) + [(None, None)]:
            m = None if v1 is None or any(h[0] < (u1 + u2) / 2 < h[1] and h[2] < (v1 + v2) / 2 < h[3] for h in holes) else mat((u1 + u2) / 2, (v1 + v2) / 2)
            if run and run[0] == m: run[2] = v2; continue
            if run and run[0]: q = ((u1, run[1]), (u2, run[1]), (u2, run[2]), (u1, run[2])); ori(run[0], [(u, v, c) if ax == 'z' else (c, v, u) for u, v in q], w, True)
            run = [m, v1, v2]
def wmat(ax, c, sg):
    def f(u, v):
        x, z = (u, c + sg * .02) if ax == 'z' else (c + sg * .02, u); r = room(x, z)
        if r and v > r['ce'] + .001: r = next((o for o in RM if o is not r and o['x1'] < x < o['x2'] and o['z1'] < z < o['z2'] and o['ce'] > v), None)   # 홀 안에 지은 방(대강당 조정실) 위로 이어지는 홀 벽
        if not r or v < r['y'] or v > r['ce'] + .001: return None
        return 'in:' + (LOWW if v < r['y'] + dado(r) else HIGHW).get(r['fin'], 'W01')
    return f
box4 = lambda p: (p['c'] - p['w'] / 2, p['c'] + p['w'] / 2, p.get('y0', p.get('y', 0)), p['y1'] if 'y1' in p else p.get('y', 0) + p['h'])
# ── 1. 벽 · 바닥 · 천장 ──
for w in WALLS:
    for s in (-1, 1): c = w['at'] + s * w['th'] / 2; cells(w['ax'], c, w['a'], w['b'], s, 0, w['h'], [box4(p) for p in w['op']], wmat(w['ax'], c, s), YS)
    if not w.get('big'): continue   # 낮은 날개 지붕 위로 드러나는 큰 벽의 바깥면
    for s in (-1, 1):
        c = w['at'] + s * w['th'] / 2; lowv = [v for v in VOL if v.get('rise', 0) == 0 and v['h'] < w['h'] - .5 and (v['x1'] - .02 < c + s * .1 < v['x2'] + .02 if w['ax'] == 'x' else v['z1'] - .02 < c + s * .1 < v['z2'] + .02)]
        for v in lowv: a, b = (v['z1'], v['z2']) if w['ax'] == 'x' else (v['x1'], v['x2']); cells(w['ax'], c, a, b, s, v['h'] + PH_, w['h'], [box4(p) for p in w['op'] if p['k'] == 'clere'], lambda u, q: 'ex:PAINT')
OH = {s: [box4(q) for q in WINS + EXT if q['s'] == s] for s in 'NSEW'}
def segs(s):   # 외벽 한 변에 놓인 덩어리들 → (덩어리, 시작, 끝)
    k = dict(N=('z1', -D2, 'x1', 'x2'), S=('z2', D2, 'x1', 'x2'), W=('x1', -W2, 'z1', 'z2'), E=('x2', W2, 'z1', 'z2'))[s]; return [(v, v[k[2]], v[k[3]]) for v in VOL if abs(v[k[0]] - k[1]) < .02]
for s, ax, c, L, n in (('N', 'z', -1, 'x', 1), ('S', 'z', 1, 'x', -1), ('W', 'x', -1, 'z', 1), ('E', 'x', 1, 'z', -1)):
    i, o, li = (IZ, D2, IX) if ax == 'z' else (IX, W2, IZ)
    cells(ax, c * i, -li, li, n, 0, max(v['h'] for v, _, _ in segs(s)), OH[s], wmat(ax, c * i, n), YS)
    for v, a, b in segs(s): cells(ax, c * o, a, b, -n, 0, v['h'] + (0 if v.get('rise') else PH_), OH[s], lambda u, q: 'ex:PAINT')
    for a, b, y0, y1 in OH[s]:
        q = lambda u, y, d: side(s, u, y, d); mid = Vector(q((a + b) / 2, (y0 + y1) / 2, -T / 2))
        for m, d1, d2 in (('ex:PAINT', 0, -.13), ('in:W01', -.13, -T)):
            for u1, v1, u2, v2 in ((a, y0, a, y1), (b, y0, b, y1), (a, y1, b, y1), (a, y0, b, y0)):
                if v1 == v2 == 0: continue
                p = [q(u1, v1, d1), q(u2, v2, d1), q(u2, v2, d2), q(u1, v1, d2)]; ori(m, p, mid - (Vector(p[0]) + Vector(p[2])) / 2, True)
for r in RM:   # 바닥 · 천장 (아치 홀은 아래에서)
    x1, x2, z1, z2 = (r[k] for k in ('x1', 'x2', 'z1', 'z2')); q = lambda y: [(x1, y, z1), (x2, y, z1), (x2, y, z2), (x1, y, z2)]
    if not r.get('nofloor'): ori('in:' + FLOOR[r['fin']], q(r['y'] + FL), (0, 1, 0), True)
    if not r.get('arch') and CEILM.get(r['fin']): ori('in:' + CEILM[r['fin']], q(r['ce']), (0, -1, 0), True)
# ── 2. 창 ──
CL = [dict(l=0, s='c%d' % i, c=p['c'], w=p['w'], y0=p['y0'], y1=p['y1'], k='high') for i, w in enumerate(WALLS) for p in w['op'] if p['k'] == 'clere']; WIN0 = WINS; WINS = WIN0 + CL
for c in CL:   # 고창 옆면
    a, b, y0, y1 = box4(c); th = WALLS[int(c['s'][1:])]['th']; q = lambda u, y, d: side(c['s'], u, y, d); mid = Vector(q((a + b) / 2, (y0 + y1) / 2, -th / 2))
    for m, d1, d2 in (('ex:PAINT', 0, -.13), ('in:W01', -.13, -th)):
        for u1, v1, u2, v2 in ((a, y0, a, y1), (b, y0, b, y1), (a, y1, b, y1), (a, y0, b, y0)): p = [q(u1, v1, d1), q(u2, v2, d1), q(u2, v2, d2), q(u1, v1, d2)]; ori(m, p, mid - (Vector(p[0]) + Vector(p[2])) / 2, True)
src = cut('IN_ = -(T + LIN)', '# ── 3. 외벽')
for a, b in (("w['y0'] > .8:", ".8 < w['y0'] < 3 and s in 'NSEW':"), (".3 if lo else y0 - .75", "max([.3 if lo and y0 < 3 else y0 - 1.1 if s in 'NSEW' else y0 - .62] + [q[3] + .14 for q in OH.get(s, []) if q[2] < y0 - .5 and q[3] < y0 and q[0] < b + .05 and q[1] > a - .05])")): assert src.count(a) == 1, a; src = src.replace(a, b)
exec(compile(src, 'dorm_shell.py', 'exec'))
for w in WINS:   # 높은 창 안쪽 공막이 철망틀
    if w['y0'] > 3 and J['META'].get('guard'):
        s, a, b, y0, y1 = w['s'], *box4(w); n = IN_ - .09
        [wbox('in:FRAME', s, *q, n - .012, n + .012) for q in ((a - .03, a, y0 - .03, y1 + .03), (b, b + .03, y0 - .03, y1 + .03), (a, b, y0 - .03, y0), (a, b, y1, y1 + .03))]; [wbox('in:FRAME', s, u - .003, u + .003, y0, y1, n - .003, n + .003) for u in [a + (b - a) * i / round((b - a) / .16) for i in range(1, round((b - a) / .16))]]; [wbox('in:FRAME', s, a, b, y - .003, y + .003, n - .003, n + .003) for y in [y0 + (y1 - y0) * i / round((y1 - y0) / .16) for i in range(1, round((y1 - y0) / .16))]]
# ── 3. 외벽 마감 · 지붕 ──
gaps = {s: [(d['c'] - d['w'] / 2 - .10, d['c'] + d['w'] / 2 + .10, d.get('y', 0), d.get('y', 0) + d['h']) for d in EXT if d['s'] == s] for s in 'NSEW'}; PL_ = D.get('PLINTH', 1.2)
def band(m, s, a0, b0, y1, y2, o, ao=False, ends=''):
    a = a0
    for g0, g1 in sorted(g[:2] for g in gaps.get(s, []) if g[3] > y1 and g[2] < y2 and a0 < (g[0] + g[1]) / 2 < b0) + [(b0, None)]:
        if g0 - a > .01: wbox(m, s, a, g0, y1, y2, 0, o, '', ao)
        a = g1
for s in 'NSEW':
    L = W2 if s in 'NS' else D2; e = lambda o: o if s in 'NS' else 0
    for m, y1, y2, o, ao in (('ex:GRANITE', 0, .28, .05, 0), ('ex:BRICK', .28, PL_, .032, 1), ('ex:TRIM', PL_, PL_ + .035, .045, 0)): band(m, s, -L - e(o), L + e(o), y1, y2, o, bool(ao))
    a = -L - .03
    for g0, g1 in sorted(g[:2] for g in gaps[s] if g[2] < .1) + [(L + .03, None)]: wquad('ex:GRIME', s, a, g0, .29, PL_, .036, True, [(a / 2, 0), (g0 / 2, 0), (g0 / 2, 1), (a / 2, 1)]); a = g1
    for v, a, b in segs(s):
        if v.get('rise'): band('ex:BAND', s, a, b, v['h'] - .42, v['h'] - .14, .045); 
        else: band('ex:BAND', s, a - (e(.045) if abs(a) > L - .1 else 0), b + (e(.045) if abs(b) > L - .1 else 0), v['h'] - .30, v['h'] - .04, .045); band('ex:CONC', s, a, b, v['h'] + .02, v['h'] + .24, .12, True)
for s, us in (J['META'].get('pil') or {}).items():   # 벽기둥
    for u in us: h = next((v['h'] for v, a, b in segs(s) if a - .01 <= u <= b + .01), 3); wbox('ex:PIL', s, u - .17, u + .17, PL_ + .035, h - (.42 if h > 4 else .30), 0, .09, 'D', True)
for v in VOL:
    x1, x2, z1, z2, h = v['x1'], v['x2'], v['z1'], v['z2'], v['h']
    if v.get('rise'):   # 아치: 박공벽(안 · 밖) + 바깥 지붕(처마 내밈) + 안쪽 데크 + 도리 · 트러스
        N, OV, OZ = 20, .55, .45; xs = [x1 + (x2 - x1) * i / N for i in range(N + 1)]; q = lambda x, e=0: arch(v, x) + e; inz = J['META'].get('gable') or [(z2 - T, -1), (z1 + T, 1)]
        for a, b in zip(xs, xs[1:]):
            for z, n in ((z1, -1), (z2, 1)): ori('ex:PAINT', [(a, h, z), (b, h, z), (b, q(b), z), (a, q(a), z)], (0, 0, n), True)
            for z, n in inz: ori('in:W01', [(a, h, z), (b, h, z), (b, q(b), z), (a, q(a), z)], (0, 0, n), True)
        r = next(r for r in RM if r.get('arch')); xs2 = [r['x1'] + (r['x2'] - r['x1']) * i / N for i in range(N + 1)]
        for a, b in zip(xs2, xs2[1:]): ori('in:METALR', [(a, q(a, -.02), r['z1']), (b, q(b, -.02), r['z1']), (b, q(b, -.02), r['z2']), (a, q(a, -.02), r['z2'])], (0, -1, 0), True)
        sl = (q(xs[1]) - q(xs[0])) / (xs[1] - xs[0]); pr = [(x1 - OV, q(x1) + .06 - sl * OV)] + [(x, q(x) + .24) for x in xs] + [(x2 + OV, q(x2) + .06 - sl * OV)]; pr[0] = (x1 - OV, q(x1) + .24 - sl * OV); pr[-1] = (x2 + OV, q(x2) + .24 - sl * OV)
        for (a, ya), (b, yb) in zip(pr, pr[1:]):
            ori('ex:ROOF', [(a, ya, z1 - OZ), (b, yb, z1 - OZ), (b, yb, z2 + OZ), (a, ya, z2 + OZ)], (0, 1, 0), True)
            for z, n in ((z1 - OZ, -1), (z2 + OZ, 1)): ori('ex:TEAL', [(a, ya - .24, z), (b, yb - .24, z), (b, yb + .02, z), (a, ya + .02, z)], (0, 0, n))
            for za, zb in ((z1 - OZ, z1), (z2, z2 + OZ)): ori('ex:TRIM', [(a, ya - .24, za), (b, yb - .24, za), (b, yb - .24, zb), (a, ya - .24, zb)], (0, -1, 0))
        for (a, ya), (b, yb), n in ((pr[0], pr[1], -1), (pr[-1], pr[-2], 1)): ori('ex:TRIM', [(a, ya - .24, z1 - OZ), (b, yb - .24, z1 - OZ), (b, yb - .24, z2 + OZ), (a, ya - .24, z2 + OZ)], (0, -1, 0)); ori('ex:TEAL', [(a, ya - .24, z1 - OZ), (a, ya + .02, z1 - OZ), (a, ya + .02, z2 + OZ), (a, ya - .24, z2 + OZ)], (n, 0, 0)); wx = sorted((a + n * .01, a + n * .13)); box('ex:PVC', *wx, ya - .20, ya - .06, z1 - OZ, z2 + OZ)
        [ori('ex:ROOFR', [(a, ya + .045, z - .012), (b, yb + .045, z - .012), (b, yb + .045, z + .012), (a, ya + .045, z + .012)], (0, 1, 0)) for z in ([] if J['META'].get('norib') else [z1 - OZ + .9 * i for i in range(1, int((z2 - z1 + 2 * OZ) / .9))]) for (a, ya), (b, yb) in zip(pr, pr[1:])]
        yb_, K = v.get('chord', h - .12), 12; X = [r['x1'] + (r['x2'] - r['x1']) * i / K for i in range(K + 1)]   # 트러스: 아래현 · 위현 · 살
        for i in range(1, K): box('in:FRAME', X[i] - .04, X[i] + .04, q(X[i]) - .16, q(X[i]) - .03, r['z1'], r['z2'], 'U')
        for z in v.get('truss', []):
            box('in:FRAME', r['x1'], r['x2'], yb_ - .07, yb_ + .07, z - .07, z + .07); [beam('in:FRAME', (a, q(a) - .24, z), (b, q(b) - .24, z), .14, .14) for a, b in zip(X, X[1:])]
            for i in range(1, K): box('in:FRAME', X[i] - .035, X[i] + .035, yb_, q(X[i]) - .24, z - .035, z + .035, 'UD')
            for i in range(1, K // 2): beam('in:FRAME', (X[i], yb_, z), (X[i + 1], q(X[i + 1]) - .26, z), .06, .06); beam('in:FRAME', (X[K - i], yb_, z), (X[K - i - 1], q(X[K - i - 1]) - .26, z), .06, .06)
            for x, n in ((r['x1'], 1), (r['x2'], -1)): xx = sorted((x, x + n * .20)); box('in:TRIM', *xx, v.get('corbel', 3.9), yb_ - .07, z - .17, z + .17, 'U', True); beam('in:FRAME', (x + n * .16, yb_ - 1.0, z), (x + n * 1.1, yb_, z), .07, .07)
    else:   # 평지붕 + 난간벽
        P1, tw = h + .85, lambda s, a, b: None; y = h + PH_
        ori('ex:ROOFF', [(x1, y + .004, z1), (x2, y + .004, z1), (x2, y + .004, z2), (x1, y + .004, z2)], (0, 1, 0), True)
        for a1, a2, b1, b2, on in ((x1, x2, z1 - .02, z1 + .16, abs(z1 + D2) < .02), (x1, x2, z2 - .16, z2 + .02, abs(z2 - D2) < .02), (x1 - .02, x1 + .16, z1, z2, abs(x1 + W2) < .02), (x2 - .16, x2 + .02, z1, z2, abs(x2 - W2) < .02)):
            if on: box('ex:CONC', a1, a2, y - .02, P1, b1, b2, 'D', True); box('ex:ALU', a1 - .03, a2 + .03, P1, P1 + .045, b1 - .03, b2 + .03)
def pipe(m, pts, r, n=8, band=None):   # 배관: 토막마다 원통 + 꺾인 곳 이음쇠 · 띠
    P_ = [Vector(p) for p in pts]
    for i, (a, b) in enumerate(zip(P_, P_[1:])):
        d = b - a; L = d.length
        if L < 1e-4: continue
        d /= L; u = d.cross(Vector((0, 1, 0)) if abs(d.y) < .9 else Vector((1, 0, 0))).normalized(); v = d.cross(u)
        def tubeq(mm, p, q, k):
            c = [u * math.cos(j * 2 * math.pi / n) * k + v * math.sin(j * 2 * math.pi / n) * k for j in range(n)]
            for j in range(n): e = (j + 1) % n; ori(mm, [p + c[j], p + c[e], q + c[e], q + c[j]], c[j] + c[e])
            for s, w in ((p, -d), (q, d)): ori(mm, [s + e for e in c], w) if mm != m else None
        tubeq(m, a - d * (r * .6 if i else 0), b + d * (r * .6 if i < len(P_) - 2 else 0), r)
        for s in ([b - d * .02] if i < len(P_) - 2 else []) + ([a + d * .02] if i else []): tubeq('in:FRAME' if m.startswith('in') else 'ex:FRAME', s - d * .022, s + d * .022, r * 1.35) if L > .12 else None
        if band and L > .5: [tubeq(band, a + d * (L * (k + .5) / max(1, int(L / 1.6)) - .05), a + d * (L * (k + .5) / max(1, int(L / 1.6)) + .05), r * 1.10) for k in range(max(1, int(L / 1.6)))]
for s, u, h in J['META'].get('down') or []: p = lambda y, n=.13: side(s, u, y, n); pipe('ex:PVC', [p(.12), p(h)], .05, 10); [wbox('ex:FRAME', s, u - .065, u + .065, y, y + .03, .03, .195) for y in (.9, h * .5, h - .6)]; wbox('ex:PVC', s, u - .055, u + .055, .03, .13, .08, .30)
c0 = next(d for d in EXT if d['k'] == 'main'); cw, c0 = max(2.2, c0['w'] / 2 + 1.0), c0['c']; cy = D.get('CANOPY', 2.75)   # 현관 캐노피 · 기둥 · 디딤
wbox('ex:CONC', MS, c0 - cw, c0 + cw, cy, cy + .22, 0, 2.4, '', True); wbox('ex:ALU', MS, c0 - cw - .04, c0 + cw + .04, cy + .22, cy + .26, 0, 2.44); wbox('ex:TRIM', MS, c0 - cw + .1, c0 + cw - .1, cy - .02, cy, .02, 2.3, 'U')
for a in (-1, 1): wbox('ex:PIL', MS, c0 + a * (cw - .25) - .13, c0 + a * (cw - .25) + .13, .03, cy, 1.98, 2.24, 'UD', True); wbox('ex:GRANITE', MS, c0 + a * (cw - .25) - .16, c0 + a * (cw - .25) + .16, .03, .33, 1.95, 2.27, 'D')
YM = next(d for d in EXT if d['k'] == 'main').get('y', 0) or 0
if YM < .1: wbox('ex:GRANITE', MS, c0 - cw - .1, c0 + cw + .1, -.02, .03, 0, 2.5, 'D', True)
wbox('ex:RUBBER', MS, c0 - .8, c0 + .8, YM + (.014 if YM > .1 else .03), YM + (.024 if YM > .1 else .042), .35, 1.25, 'D')
for d in EXT:
    s, c, w, h, m, y = d['s'], d['c'], d['w'], d['h'], d['k'], d.get('y', 0); mm = 'ex:' + ('SASH' if m == 'main' else 'FRAME'); a, b = c - w / 2, c + w / 2
    for q in ((a, a + .05, y, y + h), (b - .05, b, y, y + h), (a + .05, b - .05, y + h - .05, y + h)): wbox(mm, s, *q, IN_ - .012, .02)
    for q in ((a - .06, a, y, y + h + .06), (b, b + .06, y, y + h + .06), (a, b, y + h, y + h + .06)): wbox(mm, s, *q, 0, .024); wbox(mm, s, *q, IN_ - .012, IN_ + .003)
    wbox('ex:GRANITE', s, a, b, y - .01, y + .014, IN_, .02)
    if m == 'main': wbox(mm, s, a + .05, b - .05, y + 2.10, y + 2.15, -.16, -.08); wquad('ex:GLO', s, a + .05, b - .05, y + 2.15, y + h - .05, -.11); wquad('in:GLI', s, a + .05, b - .05, y + 2.15, y + h - .05, -.13, False)
    else: wbox('ex:CONC', s, a - .3, b + .3, y + h + .22, y + h + .32, 0, 1.25 if m == 'load' else .85, '', True); wbox('ex:HOUSING', s, c - .10, c + .10, y + h + .10, y + h + .18, 0, .10); wbox('ex:CONC', s, a - .3, b + .3, y - .02, y + .02, 0, 1.1, 'D', True)
W_ = J['WATER']
def lid(x, z, r, m='ex:FRAME'): c = [(x + r * math.cos(i * math.pi / 10), z + r * math.sin(i * math.pi / 10)) for i in range(20)]; ori(m, [(a, .034, b) for a, b in c], (0, 1, 0)); [ori(m, [(c[i][0], 0, c[i][1]), (c[i - 1][0], 0, c[i - 1][1]), (c[i - 1][0], .034, c[i - 1][1]), (c[i][0], .034, c[i][1])], (c[i][0] - x, 0, c[i][1] - z)) for i in range(20)]
x, z = W_['manhole']; box('ex:CONC', x - .42, x + .42, -.02, .022, z - .42, z + .42, 'D'); lid(x, z, .32); [box('ex:GRILLE', x - .24, x + .24, .034, .038, z + k * .08 - .012, z + k * .08 + .012, 'D') for k in (-2, -1, 0, 1, 2)]
x, z = W_['meter']; box('ex:CONC', x - .30, x + .30, -.02, .05, z - .22, z + .22, 'D'); box('ex:TEAL', x - .25, x + .25, .05, .062, z - .17, z + .17, 'D')
# ── 4. 실내: 문틀 · 셔터 · 고정창 · 무대 앞 · 계단 · 바닥 선 · 몰딩 · 걸레받이 · 배관 ──
def ib(w, m, u1, u2, y1, y2, n1, n2, skip='', ao=False): box(m, u1, u2, y1, y2, w['at'] + n1, w['at'] + n2, skip, ao) if w['ax'] == 'z' else box(m, w['at'] + n1, w['at'] + n2, y1, y2, u1, u2, skip, ao)
for w in WALLS:
    G = w['th'] / 2
    for p in w['op']:
        a, b, y0, y1 = box4(p); k = p['k']
        if k == 'clere': continue
        m = 'in:' + (('DARKWOOD' if p.get('leaf') == 'W' else 'FRAME') if k in ('door', 'dbl') else 'DARKWOOD' if k == 'stage' else 'SASH'); t = .03; r1 = room(p['c'], w['at'] - G - .2) if w['ax'] == 'z' else room(w['at'] - G - .2, p['c']); sill = y0 > .01 and k in ('iwin', 'stage'); base = y0
        for q in ((a, a + t, base, y1), (b - t, b, base, y1), (a + t, b - t, y1 - t, y1)): ib(w, m, *q, -G - .012, G + .012)
        if sill: ib(w, m, a, b, y0, y0 + (t if k == 'iwin' else .014), -G - .012, G + .012)
        c = .16 if k == 'stage' else .06
        for s in (-1, 1): [ib(w, m, *q, *sorted((s * G, s * (G + (.03 if k == 'stage' else .014))))) for q in ((a - c, a + .001, base, y1 + c), (b - .001, b + c, base, y1 + c), (a, b, y1 - .001, y1 + c), *(((a - c, b + c, y0 - c, y0 + .001),) if sill and k == 'iwin' else ()))]
        if k in ('door', 'dbl', 'pass', 'shut'): ib(w, 'in:' + ('GRANITE' if k != 'shut' else 'FRAME'), a, b, y0 - .01, y0 + .014, -G, G, 'D')
        if k == 'iwin':
            [ib(w, m, u - .02, u + .02, y0 + t, y1 - t, -.02, .02) for u in ([a + (b - a) * i / max(2, round(p['w'] / 1.0)) for i in range(1, max(2, round(p['w'] / 1.0)))])]
            for s in (-1, 1): q = [(a + t, y0 + t), (b - t, y0 + t), (b - t, y1 - t), (a + t, y1 - t)]; ori('in:GLI', [(u, v, w['at'] + s * .004) if w['ax'] == 'z' else (w['at'] + s * .004, v, u) for u, v in q], (0, 0, s) if w['ax'] == 'z' else (s, 0, 0))
            [ib(w, 'in:TRIM', a - .05, b + .05, y0 - .03, y0 + .004, *sorted((s * G, s * (G + .10)))) for s in (-1, 1)]
        if k == 'shut': s = p.get('box', 1); q = lambda n1, n2: sorted((s * n1, s * n2)); ib(w, 'in:PANEL', a - .10, b + .10, y1 + .02, y1 + .36, *q(G, G + .29), '', True); [ib(w, 'in:SASH', *e, y0, y1 + .02, *q(G, G + .06)) for e in ((a - .08, a), (b, b + .08))]; [ib(w, 'in:ALU', a + .005, b - .005, y1 - .055 * i - .052, y1 - .055 * i, *q(G + .010, G + .024)) for i in range(4)]; ib(w, 'in:FRAME', a + .005, b - .005, y1 - .27, y1 - .22, *q(G + .004, G + .034))
        if k == 'stage':   # 무대 앞 널벽: 세로 골 + 환기 살 + 코
            ib(w, 'in:DARKWOOD', a - .16, b + .16, FL, y0, G, G + .02, 'D', True); [ib(w, 'in:BLACK', u - .30, u + .30, .36, .36 + .18, G + .02, G + .024) for u in [a + (b - a) * (i + .5) / 6 for i in range(6)]]; [ib(w, 'in:DARKWOOD', u - .30, u + .30, .36 + .045 * j + .008, .36 + .045 * j + .026, G + .02, G + .034) for u in [a + (b - a) * (i + .5) / 6 for i in range(6)] for j in range(4)]; ib(w, 'in:STAGE', a, b, y0 - .035, y0 + .014, G, G + .045)
J['STEPS'] = [q for q in J['STEPS'] if not q.get('ghost')]   # ghost = 충돌만 있는 단 (경사로)
for i, q in enumerate(J['STEPS']): h = q['h']; m = ('ex:' if q.get('out') else 'in:') + (q.get('m') if q.get('m') in ('CONC', 'TERR', 'F04', 'GRANITE', 'MOSA') else 'STAGE'); box(m, q['x1'], q['x2'], FL if q.get('y0') is None else q['y0'], h + FL, q['z1'], q['z2'], 'D', True)
for q in J['STEPS']:   # 미끄럼막이 줄
    lx, lz = q['x2'] - q['x1'], q['z2'] - q['z1']; h = q['h'] + FL
    if lz < lx: z = q['z2'] - .035 if not any(abs(o['z1'] - q['z2']) < .01 and o['h'] > q['h'] and abs(o['x1'] - q['x1']) < .01 for o in J['STEPS']) and not any(abs(d['z1'] - q['z2']) < .03 and d['h'] > q['h'] for d in J['DECKS']) else q['z1'] + .035; box('in:BLACK', q['x1'] + .04, q['x2'] - .04, h, h + .003, z - .018, z + .018, 'D')
    else: x = q['x1'] + .035 if any(abs(o['x1'] - q['x2']) < .01 and o['h'] > q['h'] and abs(o['z1'] - q['z1']) < .01 for o in J['STEPS']) or any(abs(d['x1'] - q['x2']) < .1 and d['h'] > q['h'] for d in J['DECKS']) else q['x2'] - .035; box('in:BLACK', x - .018, x + .018, h, h + .003, q['z1'] + .04, q['z2'] - .04, 'D')
for i, L in enumerate(J.get('LINES') or []):   # 바닥 선
    m, w_ = (('in:LINEW', .05) if i < J['META'].get('lineA', 9) else ('in:LINEB', .05)); y = FL + J['META'].get('lineY', 0) + (.0035 if i < J['META'].get('lineA', 9) else .0025)
    for (ax_, az), (bx, bz) in zip(L, L[1:]):
        d = Vector((bx - ax_, 0, bz - az)); l = d.length
        if l < 1e-4: continue
        d /= l; n = Vector((-d.z, 0, d.x)) * w_ / 2; a, b = Vector((ax_, y, az)) - d * w_ * .3, Vector((bx, y, bz)) + d * w_ * .3; ori(m, [a + n, b + n, b - n, a - n], (0, 1, 0))
def runs(r, s):   # 방 한 변에서 바닥까지 뚫린 자리를 뺀 구간
    ax, at, a, b = ('z', r['z1'] if s == 'N' else r['z2'], r['x1'], r['x2']) if s in 'NS' else ('x', r['x1'] if s == 'W' else r['x2'], r['z1'], r['z2']); g = [box4(p) for w in WALLS if w['ax'] == ax and abs(abs(w['at'] - at) - w['th'] / 2) < .01 for p in w['op']] + [box4(d) for d in EXT if d['s'] == s and abs(abs(at) - (IZ if s in 'NS' else IX)) < .01]
    out = []
    for p in sorted(q for q in g if q[2] < r['y'] + .05 and q[3] > r['y'] + .3 and a < (q[0] + q[1]) / 2 < b) + [(b, b, 0, 0)]:
        if p[0] - .06 - a > .03: out.append((a, p[0] - (.06 if p[0] < b else 0)))
        a = p[1] + .06
    return ax, at, out
def strip(m, r, h1, h2, t, full):
    for s in 'NSWE':
        ax, at, seg = runs(r, s); n = 1 if s in 'NW' else -1
        if full: seg = [(r['x1'], r['x2']) if ax == 'z' else (r['z1'], r['z2'])]
        for a, b in seg: q = sorted((at, at + n * t)); box(m, a, b, h1, h2, *q) if ax == 'z' else box(m, *q, h1, h2, a, b)
for r in RM:
    y = r['y']
    if r['fin'] in ('off', 'store', 'court', 'carpet', 'seat'): strip('in:' + ('DARKWOOD' if r['fin'] in ('court', 'seat', 'carpet') else 'SKIRT'), r, y + FL, y + .11, .014, False)
    if r['fin'] in ('lobby', 'off', 'carpet') or (r['fin'] == 'seat' and not r.get('arch')): strip('in:TRIM', r, r['ce'] - .035, r['ce'], .028, True)
    if r['fin'] in ('court', 'pool'):   # 벽 아랫단 위 마감대: 창 · 문 자리를 비운다
        for s in 'NSWE':
            ax, at, _ = runs(r, s); n = 1 if s in 'NW' else -1; a, e = (r['x1'], r['x2']) if ax == 'z' else (r['z1'], r['z2']); t = y + dado(r); h = [box4(p) for w in WALLS if w['ax'] == ax and abs(abs(w['at'] - at) - w['th'] / 2) < .01 for p in w['op']] + (OH[s] if abs(abs(at) - (IZ if s in 'NS' else IX)) < .01 else [])
            for p in sorted(q for q in h if q[2] < t < q[3] and a < (q[0] + q[1]) / 2 < e) + [(e, e, 0, 0)]:
                g = .17 if p[1] - p[0] > 6 else .08
                if p[0] - g - a > .03: q = sorted((at, at + n * .018)); u = (a, p[0] - (g if p[0] < e else 0)); box('in:DARKWOOD' if r['fin'] == 'court' else 'in:SASH', *u, t - .012, t + .028, *q) if ax == 'z' else box('in:DARKWOOD' if r['fin'] == 'court' else 'in:SASH', *q, t - .012, t + .028, *u)
                a = p[1] + g
PC = dict(cold=('in:PVC', 'in:HDPE_B'), hot=('in:PVC', 'in:RED'), pool=('in:HDPE_B', None), ret=('in:HDPE_G', None), drain=('in:PVC', None))
for p in J['PIPES']: pipe(PC[p['k']][0], p['pts'], p.get('r', .019 if len(p['id']) == 1 else .015), 8, PC[p['k']][1])
for q in J['PANEL_AT'].values(): x, z, ry = q[:3]; r = room(x + math.sin(ry) * .2, z + math.cos(ry) * .2); [box('in:PVC', *sorted((x + (o if abs(math.cos(ry)) > .5 else 0) - .014, x + (o if abs(math.cos(ry)) > .5 else math.sin(ry) * .028) + .014)), (r['y'] if r else 0) + 1.90, r['ce'] if r else 3, *sorted((z + (o if abs(math.cos(ry)) < .5 else 0) - .014, z + (o if abs(math.cos(ry)) < .5 else math.cos(ry) * .028) + .014)), 'UD') for o in (-.12, 0, .12)]
if os.path.exists(HERE + '/%s_extra.py' % META['id']): exec(compile(open(HERE + '/%s_extra.py' % META['id'], encoding='utf8').read(), META['id'] + '_extra.py', 'exec'))   # 건물마다 다른 것 (수조 · 객석 단 · 반사판)
# ── 5. 메시 · AO · 미리보기 · 내보내기 ──
_t = cut('# ── 6. 블렌더 메시').replace("DARKWOOD=(.2, .1, .05)", "DARKWOOD=(.2, .1, .05), MAPLE=(.62, .42, .2), STAGE=(.5, .3, .14), MOSA=(.12, .42, .46), SLAT=(.3, .17, .08), METALR=(.6, .62, .62), FRAME=(.03, .035, .04), LPM=(.6, .5, .33), LINEW=(.85, .85, .82), LINEB=(.05, .15, .45), NOSE=(.6, .4, .03), C02=(.05, .05, .05), CARPET=(.22, .05, .04), ROOFF=(.2, .22, .2), ROOFR=(.07, .24, .14), TEAL=(.05, .22, .26)")
for a, b in (("sc.render.resolution_x, sc.render.resolution_y = 960, 600; sc.cycles.samples = 20", "sc.render.resolution_x, sc.render.resolution_y = 880, 550; sc.cycles.samples = 12; sc.render.engine = os.environ.get('PREV_ENGINE', 'BLENDER_EEVEE'); sc.view_settings.view_transform = 'Standard'"), ("l.data.energy = 90 if len(LT) < 10 else 40", "l.data.energy = 60; l.data.use_shadow = False")): assert _t.count(a) == 1, a; _t = _t.replace(a, b)
exec(compile(_t, 'dorm_shell.py', 'exec'))
