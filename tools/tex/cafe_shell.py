# 급식실 건물 본체 (단층): 설계 JSON(cafePlan.js) → 외벽 · 칸막이 · 바닥 · 천장 · 창 · 문틀 · 배식구 셔터 · 노출 배관(급수 · 급탕 · 가스) · 지붕 → 가구까지 넣고 AO → GLB
#   DORM_JSON=cafe.json DORM_CAD=. blender -b --factory-startup --python tools/tex/cafe_shell.py -- <출력 폴더> <AO webp> [미리보기 앞이름 또는 -] [noao]
#   면 만들기 · 창 · 메시 · 굽기 · 내보내기는 dorm_shell.py 의 같은 토막을 그대로 쓴다 (좌표 규칙도 같다: x 동 · y 위 · z 남)
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = open(HERE + '/dorm_shell.py', encoding='utf8').read(); cut = lambda a, b=None: SRC[SRC.index(a):SRC.index(b) if b else None]
_J = json.load(open(os.environ['DORM_JSON'], encoding='utf8')); _J.update(ZW=0, GX=[], CORRS=[], HATCH=None, ST=None)
_J['CAMS'] = [((19, 5, 12), (0, 1.5, 2), 26), ((15, 5, -22), (0, 1.5, -8), 26), ((-15, 5, -20), (-3, 1.5, -8), 26), ((5.9, 1.65, 1.0), (-3, 1.1, 8), 17), ((-6.2, 1.7, 13.2), (2, 1.2, 0), 17), ((3.0, 1.65, 1.9), (-1.5, 1.2, -4), 17), ((3.1, 1.65, -7.9), (-2, 1.0, -3), 16), ((-2.6, 1.65, -8.0), (2.4, 1.1, -3.4), 16), ((-3.4, 1.65, -1.9), (-6.4, 1.0, -6), 15), ((6.4, 1.65, -4.7), (4.0, 1.0, -1.8), 14), ((-3.2, 1.65, -8.8), (-6.4, 1.0, -13), 15), ((.2, 1.65, -8.7), (-1.6, 1.0, -13.4), 14), ((3.2, 1.65, -8.6), (.9, 1.2, -10.8), 14), ((6.4, 1.65, -8.7), (3.9, .9, -13), 14), ((-3.4, 1.65, -6.7), (-6.7, 1.4, -8.6), 16)]
_load = json.load; json.load = lambda f, **k: _J
exec(compile(cut('import bpy', '# ── 1. CAD'), 'dorm_shell.py', 'exec')); json.load = _load
FL, G, PH = .012, P / 2, HT + .25; WALLS, META_C = J['WALLS'], next(d for d in EXT if d['k'] == 'main')['c']; MS = 'E'
room = lambda x, z: next((r for r in RM if r['x1'] < x < r['x2'] and r['z1'] < z < r['z2']), None)
FLOOR = dict(hall='TERR', kit='F04', off='DECO', dry='F05', cold='F04', rest='F01'); CEILM = dict(hall='C01', kit='C03', off='C01', dry='C04', cold='HOUSING', rest='C01'); LOWW = dict(hall='W05', kit='W05', cold='HOUSING'); HIGHW = dict(kit='W05', cold='HOUSING')
def ori(m, pts, want, ao=False):   # want 쪽을 보게 감는다
    n = Vector((0, 0, 0)); o = Vector(pts[0])
    for i in range(1, len(pts) - 1): n += (Vector(pts[i]) - o).cross(Vector(pts[i + 1]) - o)
    face(m, pts if n.dot(Vector(want)) > 0 else pts[::-1], None, ao)
def cells(ax, c, a, b, sg, y0, y1, holes, mat, ys=()):   # 벽 한 면: 개구부 · 방 경계 · 타일 높이로 잘라 붙인다
    e = 'x1 x2'.split() if ax == 'z' else 'z1 z2'.split(); us = sorted({a, b, *[u for h in holes for u in h[:2]], *[r[k] for r in RM for k in e]}); us = [u for u in us if a - 1e-6 <= u <= b + 1e-6]; vs = sorted({y0, y1, *[v for h in holes for v in h[2:]], *ys}); vs = [v for v in vs if y0 <= v <= y1]; w = (0, 0, sg) if ax == 'z' else (sg, 0, 0)
    for u1, u2 in zip(us, us[1:]):
        if u2 - u1 < 1e-4: continue
        run = None
        for v1, v2 in list(zip(vs, vs[1:])) + [(None, None)]:   # 위아래로 같은 재질은 한 장으로
            m = None if v1 is None or any(h[0] < (u1 + u2) / 2 < h[1] and h[2] < (v1 + v2) / 2 < h[3] for h in holes) else mat((u1 + u2) / 2, (v1 + v2) / 2)
            if run and run[0] == m: run[2] = v2; continue
            if run and run[0]: q = ((u1, run[1]), (u2, run[1]), (u2, run[2]), (u1, run[2])); ori(run[0], [(u, v, c) if ax == 'z' else (c, v, u) for u, v in q], w, True)
            run = [m, v1, v2]
def wmat(ax, c, sg):
    def f(u, v):
        r = room(u, c + sg * .02) if ax == 'z' else room(c + sg * .02, u)
        return r and 'in:' + (LOWW if v < D['DADO'] else HIGHW).get(r['fin'], 'W01')
    return f
box4 = lambda p: (p['c'] - p['w'] / 2, p['c'] + p['w'] / 2, p.get('y0', 0), p['y1'] if 'y1' in p else p['h'])
# ── 1. 벽 · 바닥 · 천장 ──
for w in WALLS: [cells(w['ax'], w['at'] + s * G, w['a'], w['b'], s, 0, CE, [box4(p) for p in w['op']], wmat(w['ax'], w['at'] + s * G, s), (D['DADO'],)) for s in (-1, 1)]
OH = {s: [box4(q) for q in WINS + EXT if q['s'] == s] for s in 'NSEW'}
for s, ax, c, L, n in (('N', 'z', -1, 'x', 1), ('S', 'z', 1, 'x', -1), ('W', 'x', -1, 'z', 1), ('E', 'x', 1, 'z', -1)):
    i, o, li, lo = (IZ, D2, IX, W2) if ax == 'z' else (IX, W2, IZ, D2); cells(ax, c * i, -li, li, n, 0, CE, OH[s], wmat(ax, c * i, n), (D['DADO'],)); cells(ax, c * o, -lo, lo, -n, 0, PH, OH[s], lambda u, v: 'ex:PAINT')
    for a, b, y0, y1 in OH[s]:
        q = lambda u, y, d: side(s, u, y, d); mid = Vector(q((a + b) / 2, (y0 + y1) / 2, -T / 2))
        for m, d1, d2 in (('ex:PAINT', 0, -.13), ('in:W01', -.13, -T)):
            for u1, v1, u2, v2 in ((a, y0, a, y1), (b, y0, b, y1), (a, y1, b, y1), (a, y0, b, y0)):
                if v1 == v2 == 0: continue
                p = [q(u1, v1, d1), q(u2, v2, d1), q(u2, v2, d2), q(u1, v1, d2)]; ori(m, p, mid - (Vector(p[0]) + Vector(p[2])) / 2, True)
for r in RM:
    x1, x2, z1, z2 = (r[k] for k in ('x1', 'x2', 'z1', 'z2')); q = lambda y: [(x1, y, z1), (x2, y, z1), (x2, y, z2), (x1, y, z2)]; ori('in:' + FLOOR[r['fin']], q(FL), (0, 1, 0), True); ori('in:' + CEILM[r['fin']], q(CE), (0, -1, 0), True)
for c in J['COLS']: x, z, k = c['x'], c['z'], c['r']; [box('in:' + m, x - k, x + k, a, b, z - k, z + k, 'UD', True) for m, a, b in (('W05', FL, D['DADO']), ('W01', D['DADO'], CE))]; [box('in:SASH', x + i * k - .012, x + i * k + .012, FL, D['DADO'], z + j * k - .012, z + j * k + .012) for i in (-1, 1) for j in (-1, 1)]
# ── 2. 창 (기숙사와 같은 미닫이 · 방범창) ──
span = lambda p, i: max(q[i] for q in p) - min(q[i] for q in p); near = lambda a, b, e=.002: abs(a - b) < e
exec(compile(cut('IN_ = -(T + LIN)', '# ── 3. 외벽'), 'dorm_shell.py', 'exec'))
# ── 3. 외벽 · 지붕 ──
gaps = {s: [(d['c'] - d['w'] / 2 - .10, d['c'] + d['w'] / 2 + .10, 0, d['h']) for d in EXT if d['s'] == s] for s in 'NSEW'}
SD = (('N', W2), ('S', W2), ('E', D2), ('W', D2))
def ring(m, y1, y2, o, ao=False):
    for s, L in SD:
        e = L + (o if s in 'NS' else 0); a = -e
        for g0, g1 in sorted(g[:2] for g in gaps[s] if g[3] > y1) + [(e, None)]:
            if g0 - a > .01: wbox(m, s, a, g0, y1, y2, 0, o, '', ao)
            a = g1
ring('ex:GRANITE', 0, .28, .05); ring('ex:BRICK', .28, .85, .032, True); ring('ex:TRIM', .85, .885, .045); ring('ex:BAND', 3.30, 3.58, .045); ring('ex:CONC', 3.62, 3.84, .12, True); ring('ex:CONC', 3.56, 3.62, .06)
for s, L in SD:
    a = -L - .03
    for g0, g1 in sorted(g[:2] for g in gaps[s]) + [(L + .03, None)]: wquad('ex:GRIME', s, a, g0, .29, .85, .036, True, [(a / 2, 0), (g0 / 2, 0), (g0 / 2, 1), (a / 2, 1)]); a = g1
PZ = dict(E=(-13.85, -8.95, -5.40, -1.45, 3.60, 7.60, 10.70, 13.85), W=(-13.85, -8.45, -6.40, -1.45, 3.25, 6.55, 9.85, 13.85), N=(-6.85, -2.60, .55, 3.45, 6.85), S=(-6.85, -2.30, 2.30, 6.85))
[wbox('ex:PIL', s, u - .15, u + .15, .885, 3.30, 0, .08, 'D', True) for s in PZ for u in PZ[s]]
for (x1, x2, z1, z2) in ((-W2 - .06, W2 + .06, -D2 - .06, -D2 + .14), (-W2 - .06, W2 + .06, D2 - .14, D2 + .06), (-W2 - .06, -W2 + .14, -D2 + .14, D2 - .14), (W2 - .14, W2 + .06, -D2 + .14, D2 - .14)): box('ex:CONC', x1, x2, PH, HT + .9, z1, z2, 'D', True); box('ex:ALU', x1 - .03, x2 + .03, HT + .9, HT + .945, z1 - .03, z2 + .03)
rw, rd = W2 - .14, D2 - .14; ori('ex:ROOF', ((-rw, PH + .004, rd), (rw, PH + .004, rd), (rw, PH + .004, -rd), (-rw, PH + .004, -rd)), (0, 1, 0), True); [box('ex:ROOF', *q) for q in ((-rw, rw, PH, PH + .25, -rd, -rd + .014), (-rw, rw, PH, PH + .25, rd - .014, rd), (-rw, -rw + .014, PH, PH + .25, -rd, rd), (rw - .014, rw, PH, PH + .25, -rd, rd))]
def pipe(m, pts, r, n=8, band=None):   # 배관: 토막마다 원통 + 꺾인 곳 이음쇠 · 띠 · 고정쇠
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
for a in (-1, 1):   # 선홈통 네 곳
    for z in (.55 - D2, D2 - .55): x = a * (W2 + .10); pipe('ex:PVC', [(x, .12, z), (x, 3.42, z)], .05, 10); box('ex:PVC', x - .09, x + .09, 3.40, 3.58, z - .09, z + .09); box('ex:PVC', x - .055, x + .055 + a * .10, .03, .13, z - .055, z + .055); [box('ex:FRAME', x - .065, x + .065, y, y + .03, z - .065, z + .065) for y in (.9, 2.4)]
# 현관 캐노피 · 포치 · 바깥문 틀 · 처마
c0 = META_C; wbox('ex:CONC', MS, c0 - 2.2, c0 + 2.2, 2.75, 2.97, 0, 2.0, '', True); wbox('ex:ALU', MS, c0 - 2.24, c0 + 2.24, 2.97, 3.01, 0, 2.04); wbox('ex:TRIM', MS, c0 - 2.1, c0 + 2.1, 2.73, 2.75, .02, 1.9, 'U')
for a in (-1, 1): wbox('ex:PIL', MS, c0 + a * 1.95 - .11, c0 + a * 1.95 + .11, .03, 2.75, 1.66, 1.88, 'UD', True); wbox('ex:GRANITE', MS, c0 + a * 1.95 - .14, c0 + a * 1.95 + .14, .03, .33, 1.63, 1.91, 'D')
wbox('ex:GRANITE', MS, c0 - 2.3, c0 + 2.3, -.02, .03, 0, 2.1, 'D', True); wbox('ex:RUBBER', MS, c0 - .8, c0 + .8, .03, .042, .35, 1.25, 'D')
for d in EXT:
    s, c, w, h, m = d['s'], d['c'], d['w'], d['h'], d['k']; mm = 'ex:' + ('SASH' if m == 'main' else 'FRAME'); a, b = c - w / 2, c + w / 2
    for q in ((a, a + .05, 0, h), (b - .05, b, 0, h), (a + .05, b - .05, h - .05, h)): wbox(mm, s, *q, IN_ - .012, .02)
    for q in ((a - .06, a, 0, h + .06), (b, b + .06, 0, h + .06), (a, b, h, h + .06)): wbox(mm, s, *q, 0, .024); wbox(mm, s, *q, IN_ - .012, IN_ + .003)
    wbox('ex:GRANITE', s, a, b, -.01, .014, IN_, .02)
    if m == 'main': wbox(mm, s, a + .05, b - .05, 2.10, 2.15, -.16, -.08); wquad('ex:GLO', s, a + .05, b - .05, 2.15, h - .05, -.11); wquad('in:GLI', s, a + .05, b - .05, 2.15, h - .05, -.13, False)
    else: wbox('ex:CONC', s, a - .3, b + .3, h + .22, h + .32, 0, 1.25 if m == 'load' else .85, '', True); wbox('ex:HOUSING', s, c - .10, c + .10, h + .10, h + .18, 0, .10); wbox('ex:CONC', s, c - w / 2 - .3, c + w / 2 + .3, -.02, .02, 0, 1.1, 'D', True)
y_ = J['YARD']; box('ex:CONC', y_['x1'], y_['x2'], -.04, .018, y_['z1'], y_['z2'], 'D', True)   # 하역 마당 바닥
W_ = J['WATER']   # 옥외 급배수: 계량기함 · 인입관 → 옥상 물탱크 · 오수받이 뚜껑
def lid(x, z, r, m='ex:FRAME'): c = [(x + r * math.cos(i * math.pi / 10), z + r * math.sin(i * math.pi / 10)) for i in range(20)]; ori(m, [(a, .034, b) for a, b in c], (0, 1, 0)); [ori(m, [(*c[i][:1], 0, c[i][1]), (c[i - 1][0], 0, c[i - 1][1]), (c[i - 1][0], .034, c[i - 1][1]), (c[i][0], .034, c[i][1])], (c[i][0] - x, 0, c[i][1] - z)) for i in range(20)]
x, z = W_['manhole']; box('ex:CONC', x - .42, x + .42, -.02, .022, z - .42, z + .42, 'D'); lid(x, z, .32); [box('ex:GRILLE', x - .24, x + .24, .034, .038, z + k * .08 - .012, z + k * .08 + .012, 'D') for k in range(-3, 4) if abs(k) < 3]
x, z = W_['meter']; box('ex:CONC', x - .30, x + .30, -.02, .05, z - .22, z + .22, 'D'); box('ex:TEAL', x - .25, x + .25, .05, .062, z - .17, z + .17, 'D'); box('ex:FRAME', x - .05, x + .05, .062, .070, z + .10, z + .13, 'D')
rx, rz = W_['riser']; tx, tz = W_['tank']; pipe('ex:PVC', [(x, .02, z), (x, .16, z), (rx, .16, z), (rx, .16, rz), (rx, 4.62, rz), (tx - .55, 4.62, rz), (tx - .55, 4.62, tz + .95), (tx - .55, 5.20, tz + .95), (tx - .55, 5.20, tz + .60)], .024, 8, 'ex:HDPE_B'); pipe('ex:PVC', [(tx + .3, 4.08, tz + .62), (tx + .3, 4.08, tz + 1.4), (-IX - .10, 4.08, tz + 1.4), (-IX - .10, PH, tz + 1.4)], .024, 8, 'ex:HDPE_B')
# ── 4. 실내: 문틀 · 배식구 셔터 · 고정창 · 몰딩 · 걸레받이 · 배관 ──
def ib(w, m, u1, u2, y1, y2, n1, n2, skip='', ao=False): box(m, u1, u2, y1, y2, w['at'] + n1, w['at'] + n2, skip, ao) if w['ax'] == 'z' else box(m, w['at'] + n1, w['at'] + n2, y1, y2, u1, u2, skip, ao)
for w in WALLS:
    for p in w['op']:
        a, b, y0, y1 = box4(p); k = p['k']; m = 'in:' + dict(door='DARKWOOD' if p.get('leaf') == 'W' else 'FRAME', walk='SS').get(k, 'SASH'); t = .05 if k == 'walk' else .03; f = y0 if y0 else 0
        for q in ((a, a + t, f, y1), (b - t, b, f, y1), (a + t, b - t, y1 - t, y1)): ib(w, m, *q, -G - .012, G + .012)
        if y0: ib(w, m, a, b, y0, y0 + t, -G - .012, G + .012)
        c = .09 if k == 'walk' else .06
        for s in (-1, 1): [ib(w, m, *q, *sorted((s * G, s * (G + .014)))) for q in ((a - c, a + .001, f, y1 + c), (b - .001, b + c, f, y1 + c), (a, b, y1 - .001, y1 + c), *(((a - c, b + c, y0 - c, y0 + .001),) if y0 else ()))]
        if not y0: r1 = room(p['c'], w['at'] - .3) if w['ax'] == 'z' else room(w['at'] - .3, p['c']); ib(w, 'in:' + ('GRANITE' if k != 'walk' else 'SS'), a, b, -.01, .014, -G, G, 'D')
        if k == 'iwin':
            for u in (p['c'],): ib(w, m, u - .02, u + .02, y0 + t, y1 - t, -.02, .02)
            for s in (-1, 1): q = [(a + t, y0 + t), (b - t, y0 + t), (b - t, y1 - t), (a + t, y1 - t)]; ori('in:GLI', [(u, v, w['at'] + s * .004) if w['ax'] == 'z' else (w['at'] + s * .004, v, u) for u, v in q], (0, 0, s) if w['ax'] == 'z' else (s, 0, 0))
            [ib(w, 'in:TRIM', a - .05, b + .05, y0 - .03, y0 + .004, *sorted((s * G, s * (G + .10)))) for s in (-1, 1)]
        if k in ('serve', 'hatch'):   # 감아 올린 셔터 상자 (식당 쪽) · 가이드 레일 · 내려온 살 세 줄
            ib(w, 'in:PANEL', a - .10, b + .10, y1 + .02, y1 + .34, G, G + .27, 'N', True); [ib(w, 'in:SASH', *q, y0 or 0, y1 + .02, G, G + .05) for q in ((a - .07, a), (b, b + .07))]; [ib(w, 'in:ALU', a + .005, b - .005, y1 - .055 * i - .052, y1 - .055 * i, G + .010, G + .024) for i in range(2)]; ib(w, 'in:FRAME', a + .005, b - .005, y1 - .150, y1 - .110, G + .004, G + .030)
def runs(r, s):   # 방 한 변에서 바닥까지 뚫린 자리를 뺀 구간
    ax, at, a, b = ('z', r['z1'] if s == 'N' else r['z2'], r['x1'], r['x2']) if s in 'NS' else ('x', r['x1'] if s == 'W' else r['x2'], r['z1'], r['z2']); g = [box4(p) for w in WALLS if w['ax'] == ax and abs(abs(w['at'] - at) - G) < .01 for p in w['op']] + [box4(d) for d in EXT if d['s'] == s and abs(abs(at) - (IZ if s in 'NS' else IX)) < .01]
    out = []; o = {q['id'] for q in RM}
    for p in sorted(q for q in g if q[2] < .05 and a < (q[0] + q[1]) / 2 < b) + [(b, b, 0, 0)]:
        if p[0] - .06 - a > .03: out.append((a, p[0] - (.06 if p[0] < b else 0)))
        a = p[1] + .06
    return ax, at, out
def strip(m, r, h1, h2, t, full):
    for s in 'NSWE':
        ax, at, seg = runs(r, s); n = 1 if s in 'NW' else -1
        if r['id'] in ('cook', 'cw', 'ce') and ax == 'x' and abs(abs(at) - IX) > .1 and not any(w['ax'] == 'x' and abs(abs(w['at'] - at) - G) < .01 and w['a'] < r['z1'] + .1 for w in WALLS): continue   # 트인 경계
        if full: seg = [(r['x1'], r['x2']) if ax == 'z' else (r['z1'], r['z2'])]
        for a, b in seg: q = sorted((at, at + n * t)); box(m, a, b, h1, h2, *q) if ax == 'z' else box(m, *q, h1, h2, a, b)
for r in RM:
    if r['fin'] in ('off', 'rest', 'dry'): strip('in:SKIRT', r, FL, .11, .012, False)
    if r['fin'] in ('hall', 'off', 'rest'): strip('in:TRIM', r, CE - .035, CE, .028, True)
for x1, x2, z1, z2, s in ((-IX, IX, S_ := -1.5 + G, IZ, 'hall'),):   # 식당 타일 위 마감대 (창 · 문 · 배식구 자리는 비운다)
    for s in 'NSWE':
        ax, at, _ = runs(next(r for r in RM if r['id'] == 'hall'), s); n = 1 if s in 'NW' else -1; a, e = (x1, x2) if ax == 'z' else (z1, z2); h = [box4(p) for w in WALLS if w['ax'] == ax and abs(abs(w['at'] - at) - G) < .01 for p in w['op']] + ([] if s == 'N' else OH[s])
        for p in sorted(q for q in h if q[2] < 1.2 < q[3] and a < (q[0] + q[1]) / 2 < e) + [(e, e, 0, 0)]:
            if p[0] - .08 - a > .03: q = sorted((at, at + n * .014)); u = (a, p[0] - (.08 if p[0] < e else 0)); box('in:SASH', *u, 1.192, 1.212, *q) if ax == 'z' else box('in:SASH', *q, 1.192, 1.212, *u)
            a = p[1] + .08
for p in J['PIPES']: pipe('in:PVC', p['pts'], .019 if len(p['id']) == 1 else .015, 8, 'in:HDPE_B' if p['k'] == 'cold' else 'in:RED')
for p in J['GAS']['pipe']: pipe('in:HDPE_Y', p, .021, 8)
for x, z, ry, l in J['PANEL_AT'].values(): [box('in:PVC', x, x + .028, 1.90, CE, z + o - .014, z + o + .014, 'UD') for o in (-.09, .02, .12)]
# ── 5. 메시 · AO · 미리보기 · 내보내기 ──
_t = cut('# ── 6. 블렌더 메시'); exec(compile(_t, 'dorm_shell.py', 'exec'))
