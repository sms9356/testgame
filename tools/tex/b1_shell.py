# 본관 지하 1층 본체: 설계 JSON(b1Plan.js) → 실내 면(바닥 · 천장 · 벽) · 문틀 · 방유제 · 노출 배관 · 전선 트레이 · 급기 덕트 → 설비까지 넣고 AO → GLB
#   DORM_JSON=b1.json DORM_CAD=. blender -b --factory-startup --python tools/tex/b1_shell.py -- <출력 폴더> <AO webp> [미리보기 앞이름 또는 -] [noao]
#   땅속이라 외벽 · 창 · 지붕이 없다. 면 만들기 · 메시 · 굽기 · 내보내기는 dorm_shell.py, 벽 쪼개기 · 배관은 cafe_shell.py 의 같은 토막을 쓴다
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); SRC, SRC2 = (open(HERE + f, encoding='utf8').read() for f in ('/dorm_shell.py', '/cafe_shell.py')); cut = lambda a, b=None, s=SRC: s[s.index(a):s.index(b) if b else None]
_J = json.load(open(os.environ['DORM_JSON'], encoding='utf8')); _J.update(ZW=0, GX=[], CORRS=[], HATCH=None, ST=None, WINS=[], EXTDOORS=[]); _J['KIT'] = [k for k in _J['KIT'] if k['z'] > -13.7]
_J['CAMS'] = [((-35.2, 1.65, .9), (-10, 1.3, -.2), 18), ((35.2, 1.65, .9), (10, 1.3, -.2), 18), ((-27, 1.65, -2.1), (-29, 1.2, -9), 15), ((-16, 1.65, -2.1), (-15.6, 1.2, -9), 15), ((-9.3, 1.65, -2.1), (-7.6, 1.0, -8), 15), ((11, 1.65, -2.1), (12, 1.2, -9), 15), ((22, 1.65, -2.1), (24.5, 1.2, -8), 15), ((32, 1.65, -2.1), (32, 1.0, -9), 15), ((-31, 1.65, 2.1), (-32.5, 1.0, 8), 15), ((-24, 1.65, 2.1), (-24, 1.1, 9), 15), ((-15.5, 1.65, 2.1), (-15.5, 1.1, 9), 15), ((-6, 1.65, 2.1), (-8.5, 1.1, 8), 15), ((0, 1.65, 0), (0, 1.1, 8), 15), ((17, 1.65, 2.1), (11, 1.1, 7), 15), ((23, 1.65, 2.1), (23.5, 1.1, 9), 15), ((18, 1.65, -2.2), (18, 1.2, -13), 16)]
_load = json.load; json.load = lambda f, **k: _J
exec(compile(cut('import bpy', '# ── 1. CAD'), 'dorm_shell.py', 'exec')); json.load = _load
FL, G, WALLS = .012, P / 2, J['WALLS']
room = lambda x, z: next((r for r in RM if r['x1'] < x < r['x2'] and r['z1'] < z < r['z2']), None)
TILE['F06'] = 3.2; FLOOR = dict(corr='F06', mach='F06', elec='F06', wet='F06', off='DECO', bunk='F06'); CEILM = dict(off='C01'); LOWW = dict(corr='W01G', wet='W05', mach='W04', elec='W04', off='W01G', bunk='CONC'); HIGHW = dict(corr='W01', off='W01', bunk='CONC')
exec(compile(cut('def ori(', 'def wmat(', SRC2), 'cafe_shell.py', 'exec')); exec(compile(cut('def pipe(', 'for a in (-1, 1):   # 선홈통', SRC2), 'cafe_shell.py', 'exec')); exec(compile(cut('def ib(', 'for w in WALLS:\n    for p', SRC2), 'cafe_shell.py', 'exec'))
def wmat(ax, c, sg):
    def f(u, v): r = room(u, c + sg * .02) if ax == 'z' else room(c + sg * .02, u); return r and 'in:' + (LOWW if v < D['DADO'] else HIGHW).get(r['fin'], 'W04')
    return f
box4 = lambda p: (p['c'] - p['w'] / 2, p['c'] + p['w'] / 2, p['y0'], p['y1'])
# ── 1. 벽 · 바닥 · 천장 · 기둥 · 방유제 ──
for w in WALLS:
    g = w.get('g', G); [cells(w['ax'], w['at'] + s * g, w['a'], w['b'], s, 0, CE, [box4(p) for p in w['op']], wmat(w['ax'], w['at'] + s * g, s), (D['DADO'],)) for s in w.get('sides', (-1, 1))]
# 계단실 앞 벽(world.js 가 세운 콘크리트 벽)의 복도 쪽 면: 복도와 같은 두 색 칠 · 걸레받이 · 모서리 쇠
cells('z', -1.444, -4.15, 4.15, 1, 0, CE, [(-1.05, 1.05, 0, 2.42)], wmat('z', -1.444, 1), (D['DADO'],))
for s in (-1, 1):
    for m, h1, h2, t in (('SKIRT', FL, .11, .012), ('TRIM', 1.09, 1.115, .008)): box('in:' + m, *sorted((s * 1.05, s * 4.15)), h1, h2, -1.444, -1.444 + t)
    box('in:TRIM', *sorted((s * 4.148, s * 4.168)), FL, CE, -1.50, -1.436)
# 진입 계단실 안쪽: 새까맣던 옛 벽 위에 복도와 같은 칠을 입히고(천장 3.6m 까지) 나무 문틀 자리에 쇠 문틀 · 문턱을 댄다. 계단 · 충돌은 world.js 그대로
_st = lambda u, v: 'in:' + ('W01G' if v < D['DADO'] else 'W01')
for ax, c, a, b, sg, op in (('x', -3.844, -9.6, -1.75, 1, []), ('x', 2.034, -9.6, -1.75, -1, []), ('z', -9.594, -3.85, 2.04, 1, []), ('z', -1.756, -3.85, 2.04, -1, [(-1.0, 1.0, 0, 2.42)])): cells(ax, c, a, b, sg, 0, 3.6, op, _st, (D['DADO'],))
for m, h1, h2, t in (('SKIRT', FL, .11, .012), ('TRIM', 1.09, 1.115, .008)):
    box('in:' + m, 2.034 - t, 2.034, h1, h2, -9.59, -1.76); box('in:' + m, -1.10, 2.03, h1, h2, -9.594, -9.594 + t); [box('in:' + m, *q, h1, h2, -1.756 - t, -1.756) for q in ((-3.84, -1.08), (1.08, 2.03))]
[box('in:FRAME', *sorted((s * .93, s * 1.07)), 0, 2.46, -1.795, -1.425) for s in (-1, 1)]; box('in:FRAME', -1.07, 1.07, 2.36, 2.46, -1.795, -1.425); box('in:CHECKER', -.93, .93, -.01, .016, -1.79, -1.43, 'D')
for r in RM:
    x1, x2, z1, z2 = (r[k] for k in ('x1', 'x2', 'z1', 'z2')); nx = max(1, round((x2 - x1) / 12)); xs = [x1 + (x2 - x1) * i / nx for i in range(nx + 1)]
    for a, b in zip(xs, xs[1:]): q = lambda y: [(a, y, z1), (b, y, z1), (b, y, z2), (a, y, z2)]; ori('in:' + FLOOR[r['fin']], q(FL), (0, 1, 0), True); ori('in:' + CEILM.get(r['fin'], 'C04'), q(CE), (0, -1, 0), True)
for c in J['COLS']: x, z, k = c['x'], c['z'], c['r']; box('in:W04', x - k, x + k, FL, CE, z - k, z + k, 'UD', True); [box('in:HDPE_Y', x + i * k - .010, x + i * k + .010, FL, 1.1, z + j * k - .010, z + j * k + .010) for i in (-1, 1) for j in (-1, 1)]
b = J['BUND']; t = b['t']; [box('in:CONC', *q, FL, b['h'], *e, 'D', True) for q, e in (((b['x1'], b['x2']), (b['z1'], b['z1'] + t)), ((b['x1'], b['x2']), (b['z2'] - t, b['z2'])), ((b['x1'], b['x1'] + t), (b['z1'] + t, b['z2'] - t)), ((b['x2'] - t, b['x2']), (b['z1'] + t, b['z2'] - t)))]
[box('in:HDPE_Y', b['x1'] - .002, b['x2'] + .002, b['h'] - .10, b['h'] + .002, z - .002, z + .002) for z in (b['z1'],)]; box('in:RUBBER', b['x1'] + t, b['x2'] - t, FL, FL + .004, b['z1'] + t, b['z2'] - t, 'D')
# 보 (천장 밑 콘크리트 보: 방마다 한 줄 · 복도는 6m 마다)
for x in (-32, -24, -16, -8, 8, 16, 24, 32): box('in:C04', x - .15, x + .15, 3.20, CE, -1.5, 1.5, 'UNS', True)
# 바닥 안전 띠: 전기실 · 발전기실 설비 앞 노란 선
for x1, x2, z in ((-19.8, -14.7, -7.55), (-10.2, -5.8, -5.35), (28.9, 30.4, -5.9)): box('in:HDPE_Y', x1, x2, FL, FL + .0015, z - .04, z + .04, 'D')
box('in:HDPE_Y', -13.62, -13.54, FL, FL + .0015, -8.7, -4.8, 'D')
# ── 2. 문틀 · 창 · 보 밑 ──
for w in WALLS:
    g = w.get('g', G); sd = w.get('sides', (-1, 1))
    for p in w['op']:
        a, b, y0, y1 = box4(p); k = p['k']
        if k == 'pass': ori('in:W04', [(a, y1, w['at'] - g), (b, y1, w['at'] - g), (b, y1, w['at'] + g), (a, y1, w['at'] + g)], (0, -1, 0), True); continue
        m = 'in:' + ('FRAME' if k != 'iwin' else 'SASH'); t = .035 if k == 'blast' else .03; f = y0 or 0
        for q in ((a, a + t, f, y1), (b - t, b, f, y1), (a + t, b - t, y1 - t, y1)): ib(w, m, *q, -g - .012, g + .012)
        if y0: ib(w, m, a, b, y0, y0 + t, -g - .012, g + .012)
        c = .13 if k == 'blast' else .06
        for s in sd: [ib(w, m, *q, *sorted((s * g, s * (g + (.05 if k == 'blast' else .014))))) for q in ((a - c, a + .001, f, y1 + c), (b - .001, b + c, f, y1 + c), (a, b, y1 - .001, y1 + c), *(((a - c, b + c, y0 - c, y0 + .001),) if y0 else ()))]
        if not y0: ib(w, 'in:' + ('CHECKER' if k == 'blast' else 'GRANITE'), a, b, -.01, .030 if k == 'blast' else .014, -g, g, 'D')
        if k == 'iwin':
            ib(w, m, p['c'] - .02, p['c'] + .02, y0 + t, y1 - t, -.02, .02)
            for s in (-1, 1): q = [(a + t, y0 + t), (b - t, y0 + t), (b - t, y1 - t), (a + t, y1 - t)]; ori('in:GLI', [(u, v, w['at'] + s * .004) for u, v in q], (0, 0, s))
            [ib(w, 'in:TRIM', a - .05, b + .05, y0 - .03, y0 + .004, *sorted((s * g, s * (g + .10)))) for s in (-1, 1)]
# ── 3. 걸레받이 · 띠 ──
def runs(r, s):
    ax, at, a, b = ('z', r['z1'] if s == 'N' else r['z2'], r['x1'], r['x2']) if s in 'NS' else ('x', r['x1'] if s == 'W' else r['x2'], r['z1'], r['z2']); g = [box4(p) for w in WALLS if w['ax'] == ax and abs(abs(w['at'] - at) - w.get('g', G)) < .02 for p in w['op']]; out = []
    if r['id'] == 'corr' and s == 'N': g.append((-4.2, 4.2, 0, 3))   # 계단실 앞은 world.js 벽
    for p in sorted(q for q in g if q[2] < .05 and a < (q[0] + q[1]) / 2 < b) + [(b, b, 0, 0)]:
        if p[0] - .06 - a > .03: out.append((a, p[0] - (.06 if p[0] < b else 0)))
        a = p[1] + .06
    return ax, at, out
for r in RM:
    if r['id'] == 'hall': continue
    for s in 'NSWE':
        ax, at, seg = runs(r, s); n = 1 if s in 'NW' else -1
        for a, b in seg:
            for m, h1, h2, t in (('SKIRT', FL, .11, .012), *((('TRIM', 1.09, 1.115, .008),) if r['fin'] in ('corr', 'off') and not (r['id'] == 'mgmt' and s == 'N') else ())): q = sorted((at, at + n * t)); box('in:' + m, a, b, h1, h2, *q) if ax == 'z' else box('in:' + m, *q, h1, h2, a, b)
r = rid['hall']; [box('in:SKIRT', *sorted((x, x + n * .012)), FL, .11, 1.7, r['z2']) for x, n in ((r['x1'], 1), (r['x2'], -1))]; box('in:SKIRT', r['x1'], r['x2'], FL, .11, r['z2'] - .012, r['z2'])
# ── 4. 배관 · 트레이 · 덕트 ──
PM_ = dict(fire=('RED_', None), cold=('PVC', 'HDPE_B'), hot=('PVC', 'RED'), heat=('TOWEL', 'RED'), oil=('HDPE_Y', None), drain=('HDPE_GR', None), exh=('ALU', 'FRAME'))
for p in J['PIPES']: m, bd = PM_[p['k']]; pipe('in:' + m, p['pts'], p['r'], 10 if p['r'] < .1 else 14, bd and 'in:' + bd)
for p in J['PIPES']:   # 달대 (천장에서 2.4m 마다)
    for a, b in zip(p['pts'], p['pts'][1:]):
        L = abs(a[0] - b[0])
        if L > 3 and a[1] > 2.4 and p['r'] < .1: [box('in:PVC', x - .006, x + .006, a[1] + p['r'] - .01, CE, a[2] - .006, a[2] + .006, 'UD') for x in [min(a[0], b[0]) + .8 + 4.8 * i for i in range(int((L - .8) / 4.8) + 1)]]
for t in J['TRAYS']:
    x1, x2, z, y, h = t['x1'], t['x2'], t['z'], t['y'], t['w'] / 2; [box('in:ALU', x1, x2, y, y + .07, z + s * h - .004, z + s * h + .004) for s in (-1, 1)]; n = int((x2 - x1) / .6); [box('in:ALU', x1 + i * .6, x1 + i * .6 + .03, y, y + .012, z - h, z + h) for i in range(n + 1)]
    for k, (o, r_) in enumerate(((-.62, .020), (-.30, .028), (.05, .018), (.36, .024), (.66, .015))): pipe('in:' + ('BLACK', 'FRAME', 'HDPE_GR', 'BLACK', 'HDPE_Y')[k], [(x1 + .02, y + .012 + r_, z + o * h), (x2 - .02, y + .012 + r_, z + o * h)], r_, 6)
    [box('in:PVC', x - .006, x + .006, y, CE, z + s * h - .006, z + s * h + .006, 'UD') for x in [x1 + 1 + 4 * i for i in range(int((x2 - x1 - 1) / 4) + 1)] for s in (-1, 1)]
for d in J['DUCT']: box('in:ALU', d['x1'], d['x2'], d['y1'], d['y2'], d['z1'], d['z2'], '', True); [box('in:SASH', x - .02, x + .02, d['y1'] - .02, d['y2'] + .02, d['z1'] - .02, d['z2'] + .02) for x in ([d['x1'] + 1.2 * i for i in range(1, int((d['x2'] - d['x1']) / 1.2) + 1)] if d['x2'] - d['x1'] > 3 else [])]
d = J['DUCT'][0]; [box('in:BLACK', x - .30, x + .30, d['y1'] - .012, d['y1'], -3.0, -2.6) for x in (-31.4, -24.0)]; [box('in:SASH', x - .28 + i * .062, x - .27 + i * .062, d['y1'] - .02, d['y1'] - .010, -3.0, -2.6) for x in (-31.4, -24.0) for i in range(10)]
for x, z, ry, l in J['PANEL_AT'].values(): [box('in:PVC', x + o - .016, x + o + .016, 1.90, CE, z - .034, z, 'UD') for o in (-.14, -.05, .05, .14)]
# ── 5. 메시 · AO · 미리보기 · 내보내기 ──
FACES[:] = [('in:PIPE_R' if f[0] == 'in:RED_' else f[0], *f[1:]) for f in FACES]
MC_ = dict(W01G=(.36, .5, .40), RED=(.4, .05, .06), PIPE_R=(.5, .04, .03), HDPE_Y=(.7, .55, .05), HDPE_B=(.05, .15, .45), FRAME=(.06, .07, .08), TOWEL=(.7, .62, .45), BLACK=(.02, .02, .02))
_t = cut('# ── 6. 블렌더 메시').replace('MT = {}', 'MC.update(MC_); MT = {}', 1).replace("k['z'], k['f'] * FH", "k['z'], k['f'] * FH", 1); exec(compile(_t, 'dorm_shell.py', 'exec'))
