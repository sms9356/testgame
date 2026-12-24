# 본관 4층 방송실 CAD (FreeCAD 무화면): 설계 JSON → 솔리드(외벽 · 복도 벽 · 칸막이 · 장비실 벽 불리언 · 기둥 · 단상 · 슬래브) → 간섭 · 문 · 통로 · 시선 · 랙 · 전기 · 스피커 · 잔향 검사 → FCStd · STEP · DXF · 도면 PDF
#   freecadcmd tools/cad/bcast_cad.py  (환경 변수 BC_JSON = bcast_json.mjs 출력, BC_OUT = 출력 폴더, CHECK=1 이면 검사만) · 단위 mm, X = 동, Y = 북(= -z), Z = 위
import FreeCAD as App, Part, json, os, math, sys, heapq
J = json.load(open(os.environ['BC_JSON'], encoding='utf8')); OUT = os.environ.get('BC_OUT', '.'); os.makedirs(OUT, exist_ok=True); V = App.Vector
SI, WL, KIT, RM, EQ, ST, GL, DR = (J[k] for k in ('SITE', 'WALLS', 'KIT', 'ROOMS', 'EQ', 'STAGE', 'GLASS', 'DOOR')); W, CE, Z1, Z2, XP = SI['W'], SI['CEIL'], SI['Z1'], SI['Z2'], SI['XP']; HT = 3.6
def B(x1, x2, y1, y2, z1, z2): return Part.makeBox((x2 - x1) * 1000, (z2 - z1) * 1000, (y2 - y1) * 1000, V(x1 * 1000, -z2 * 1000, y1 * 1000))
ok, bad = [], []
def chk(c, m): (ok if c else bad).append(m)
S = dict(WALL=[], COL=[], STAGE=[B(ST['x1'], ST['x2'], 0, ST['h'], ST['z1'], ST['z2'])], SLAB=[B(-.2, W + .2, -.2, 0, -.1, Z2 + .2), B(-.2, W + .2, HT, HT + .2, -.1, Z2 + .2)], CEIL=[B(0, W, CE, CE + .015, Z1, Z2)])
for w in WL:
    lo, hi = w['at'] - w['g'], w['at'] + w['g']; q = (lambda a, b, y0, y1, e=0: B(a, b, y0, y1, lo - e, hi + e)) if w['ax'] == 'z' else (lambda a, b, y0, y1, e=0: B(lo - e, hi + e, y0, y1, a, b)); s = q(w['a'], w['b'], .001, HT - .001)
    if w['op']: s = s.cut(Part.makeCompound([q(p['c'] - p['w'] / 2, p['c'] + p['w'] / 2, max(p['y0'], .0005), p['y1'], .05) for p in w['op']]))
    S['WALL'].append(s)
pil = [(p['x'] - p['r'], p['x'] + p['r'], -.1, .25) for p in J['PIL']] + [(p['x'] - p['r'], p['x'] + p['r'], 9.9, Z2 + .2) for p in J['PIL']]; S['COL'] = [B(a, b, .001, HT - .001, c, d) for a, b, c, d in pil]
# ── 가구 자리: 충돌 상자(걷는 자리) · 모델 실제 크기(그림) ──
name = lambda k: (k.get('t') or k['m'].split('_')[-1]) + '@%.2f,%.2f' % (k['x'], k['z'])
def foot(k):   # [x1, x2, z1, z2, y1, y2] 모델 크기를 돌려 놓은 자리
    n = k['m'].split('SM_BC_')[-1]; q = J['SZ'].get(n, [.2, .2, .2]); g = 0 if n in ('TPSW', 'MHSG', 'SPKW', 'MIRN', 'TRCH', 'ONAR', 'CBLW') else q[1] / 2; b = k['b'] or [-q[0] / 2, 0, -g, q[0] / 2, q[2], q[1] - g]; s = k.get('s', 1); v = k.get('v') or [1, 1, 1]; c, d = math.cos(k['ry']), math.sin(k['ry'])
    P = [(x * v[0] * s * c + z * v[2] * s * d, -x * v[0] * s * d + z * v[2] * s * c) for x in (b[0], b[3]) for z in (b[2], b[5])]; return [k['x'] + min(p[0] for p in P), k['x'] + max(p[0] for p in P), k['z'] + min(p[1] for p in P), k['z'] + max(p[1] for p in P), k['y'] + b[1] * s, k['y'] + b[4] * v[1] * s]
bx = lambda k: [k['x'] - k['c'][0], k['x'] + k['c'][0], k['z'] - k['c'][1], k['z'] + k['c'][1]]; items = [(k, foot(k)) for k in KIT]; solid = [(k, bx(k)) for k in KIT if k.get('c')]
hit = lambda b, r, e=.02: b[0] < r[1] - e and b[1] > r[0] + e and b[2] < r[3] - e and b[3] > r[2] + e
def segs(w):   # 바닥에서 막히는 벽 조각
    a = w['a']; o = []; lo, hi = w['at'] - w['g'], w['at'] + w['g']
    for p in sorted(w['op'], key=lambda p: p['c']) + [None]:
        if p and p['y0'] > .3: continue
        e = p['c'] - p['w'] / 2 if p else w['b']; o.append((a, e)); a = p['c'] + p['w'] / 2 if p else 0
    return [((x1, x2, lo, hi) if w['ax'] == 'z' else (lo, hi, x1, x2)) for x1, x2 in o]
walls = [s for w in WL for s in segs(w)]
for i, (a, p) in enumerate(solid):
    for c, q in solid[i + 1:]:
        if a['c'][2] + a['y'] > c['y'] and c['c'][2] + c['y'] > a['y']: ov = min(min(p[1], q[1]) - max(p[0], q[0]), min(p[3], q[3]) - max(p[2], q[2])); chk(ov <= .015, 'overlap %.3f %s | %s' % (ov, name(a), name(c)))
    for s in walls + pil: chk(not hit(p, s, .012), 'in wall %s vs %.2f..%.2f,%.2f..%.2f' % (name(a), *s))
VOL = {n: Part.makeCompound(S[n]) for n in ('WALL', 'COL')}
for k, f in items:   # 모델 실제 크기도 벽 · 기둥 솔리드와 겹치지 않는다 (2cm 까지는 몰딩 · 고정쇠)
    if f[5] - f[4] < .02 or f[1] - f[0] < .05 or f[3] - f[2] < .05: continue
    s = B(f[0] + .02, f[1] - .02, f[4] + .01, f[5] - .01, f[2] + .02, f[3] - .02) if f[1] - f[0] > .05 and f[3] - f[2] > .05 else None
    for n, w in VOL.items(): v = s.common(w).Volume / 1e9; chk(v < 2e-4, 'model in %s %.4f m3 %s' % (n, v, name(k)))
    chk(f[5] < CE + (.001 if k.get('t') == 'lights' else -.005), 'under ceiling %.2f %s' % (f[5], name(k)))   # 무대 조명 봉은 천장에 매단다
# 문: 미닫이 앞 1m · 여닫이 반지름
sw = [('corr', (DR['corr']['a'], DR['corr']['b'], .1, 1.05)), ('stud', (XP + .1, XP + .1 + .93, DR['stud']['a'], DR['stud']['b'])), ('stud-ctrl', (XP - .95, XP - .1, DR['stud']['a'], DR['stud']['b'])), ('eq', (DR['eq']['a'], DR['eq']['b'], EQ['z1'] - .95, EQ['z1'] - .06)), ('leaf', (XP + .1, XP + .22, 1.44, 2.36))]
for n, r in sw: [chk(not hit(b, r), 'door %s vs %s' % (n, name(k))) for k, b in solid if k['y'] < 2]
# ── 통로: 5cm 격자에서 장애물까지 거리 → 복도 문에서 자리마다 가장 넓은 길의 가장 좁은 곳 ──
G = .05; nx, nz = int(W / G) + 1, int((Z2 - Z1) / G) + 1; obs = walls + pil + [b for k, b in solid if k['c'][2] + k['y'] > .3 and k['y'] < 1.6]; P2 = lambda i, j: (i * G, Z1 + j * G); inn = lambda x, z: 0 < x < W and Z1 < z < Z2
def clear(x, z): return min(math.hypot(max(b[0] - x, 0, x - b[1]), max(b[2] - z, 0, z - b[3])) for b in obs)
C = [[clear(*P2(i, j)) for i in range(nx)] for j in range(nz)]; st = (int(1.1 / G), int((.35 - Z1) / G)); wide = {st: C[st[1]][st[0]]}; hq = [(-wide[st], st)]
while hq:
    d, (i, j) = heapq.heappop(hq); d = -d
    if d < wide[(i, j)]: continue
    for a, b in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)):
        if 0 <= a < nx and 0 <= b < nz and C[b][a] > .2: e = min(d, C[b][a]); (e > wide.get((a, b), 0)) and (wide.__setitem__((a, b), e), heapq.heappush(hq, (-e, (a, b))))
def reach(x, z, lim): return max([(w, math.hypot(P2(i, j)[0] - x, P2(i, j)[1] - z)) for (i, j), w in wide.items() if math.hypot(P2(i, j)[0] - x, P2(i, j)[1] - z) < lim] or [(0, 9)])
SP = J['SPOT']; goal = [('console', SP['console'], .5), ('deck', SP['deck'], .5), ('read', SP['read'], .9), ('mina', SP['mina'], .7), ('recorder', SP['recorder'], .9), ('cctv', SP['cctvRec'], .95)] + [('tape%d' % i, p, 1.15) for i, p in enumerate(SP['tape'])] + [('sq%d' % i, p, .5) for i, p in enumerate(SP['sq'])] + [('search ' + k, p, .9) for k, p in SP['search'].items()]
AIS = []
for n, p, lim in goal: w, d = reach(p[0], p[1], lim); AIS.append((n, w * 2)); chk(w * 2 >= .55, 'aisle to %s %.2f m' % (n, w * 2))   # 사람 폭 50cm + 여유
# ── 시선: 운영자 눈(앉은키) → 진행자 얼굴 · 카메라 불, 창 유리 안을 지나고 콘솔 위 물건에 가리지 않는다 ──
desk = next(k for k in KIT if k.get('t') == 'desk'); eye = [(k['x'], 1.16, k['z']) for k in KIT if k.get('t') in ('chA', 'chB')]; face = [(k['x'], k['y'] + 1.18, k['z']) for k in KIT if (k.get('t') or '').startswith('chN')]
for i, e in enumerate(eye):
    for j, f in enumerate(face):
        t = (XP - e[0]) / (f[0] - e[0]); y, z = e[1] + (f[1] - e[1]) * t, e[2] + (f[2] - e[2]) * t; chk(GL['y0'] < y < GL['y1'] and GL['a'] + .02 < z < GL['b'] - .02, 'sight %d-%d through glass (y %.2f z %.2f)' % (i, j, y, z)); ln = Part.makeLine(V(e[0] * 1000, -e[2] * 1000, e[1] * 1000), V(f[0] * 1000, -f[2] * 1000, f[1] * 1000))
        for k, q in items:
            if k.get('t') in ('console', 'crt', 'pc', 'mixer', 'radio', 'cam0', 'cam1', 'talent', 'mstand', 'flower') and k.get('t') not in ('cam0', 'cam1'): bb = B(q[0], q[1], q[4], dict(console=1.07, talent=1.02).get(k['t'], q[5]), q[2], q[3]); chk(bb.distToShape(ln)[0] > 0, 'sight %d-%d clear of %s' % (i, j, name(k)))
pa = next(k for k in KIT if k.get('t') == 'pa'); ch = next(k for k in KIT if k.get('t') == 'chB'); d = math.hypot(pa['x'] - ch['x'], pa['z'] - ch['z']); chk(d < 2.0, 'rack within reach of the operator chair %.2f m' % d)
# ── 랙: 39U 가 꼭 차고, 무거운 앰프 · 전원은 허리 아래, 앰프마다 위에 통풍 판 ──
for n in ('PA_STACK', 'AV_STACK'): u = sum(J['UNITS'][q]['u'] for q in J[n]); chk(u == 39, '%s = %dU' % (n, u))
chk(all(J['PA_STACK'][i - 1] == 'VNT' for i, q in enumerate(J['PA_STACK']) if q == 'PAM'), 'vent panel above each power amp'); chk(all(e['y'] < 950 for e in J['PA'] if e['n'] in ('PAM', 'CHG', 'PDS')), 'heavy units below 0.95 m')
for n, u in J['UNITS'].items():
    for c in u['c']:
        if 'x' in c and 'y' in c: r = c.get('r', 0); a, b = c.get('w', 2 * r) / 2, c.get('h', 2 * r) / 2; chk(-.5 <= c['x'] - a and c['x'] + a <= 483.1 and c['y'] - b >= 0 and c['y'] + b <= u['u'] * 44.45, 'control %s.%s inside its plate' % (n, c.get('id', c['t'])))
# ── 전기 · 스피커 · 잔향 ──
for no, nm, br, sq, va in J['CIRC']: chk(va / 220 <= 16, 'circuit %s %.1f A <= 80%% of 20 A' % (no, va / 220))
spw = sum(n * w for _, n, w in J['SPK']); chk(spw <= J['AMPW'] * .85, 'speaker load %d W <= 85%% of %d W' % (spw, J['AMPW']))
AR = {r['id']: r for r in RM}; vol = dict(studio=AR['studio']['area'] * CE, ctrl=(AR['ctrl']['area'] - (XP - EQ['x1']) * (Z2 - EQ['z1'])) * CE); RT = {k: .161 * vol[k] / sum(a * c for _, a, c in q) for k, q in J['ABS'].items()}; chk(.2 <= RT['studio'] <= .45, 'studio RT60 %.2f s' % RT['studio']); chk(RT['ctrl'] <= .8, 'control room RT60 %.2f s' % RT['ctrl'])
print('CAD checks ok %d bad %d' % (len(ok), len(bad))); [print('BAD', b) for b in bad]; print('aisles', ' '.join('%s %.2f' % a for a in AIS)); print('RT60 studio %.2f ctrl %.2f · speakers %d W · power %d VA' % (RT['studio'], RT['ctrl'], spw, sum(c[4] for c in J['CIRC'])))
# ── 내보내기 · 도면 ──
if not os.environ.get('CHECK'):
    doc = App.newDocument('BCAST'); allp = []
    for k, l in S.items():
        g = doc.addObject('App::DocumentObjectGroup', 'G_' + k)
        for i, s in enumerate(l): o = doc.addObject('Part::Feature', '%s%d' % (k, i)); o.Shape = s; g.addObject(o); allp.append(o)
    g = doc.addObject('App::DocumentObjectGroup', 'G_FURNITURE')
    for k, f in items:
        if f[1] - f[0] > .01 and f[3] - f[2] > .01 and f[5] - f[4] > .01: o = doc.addObject('Part::Feature', 'F_' + k['m'].split('_')[-1]); o.Shape = B(f[0], f[1], f[4] + .001, f[5], f[2], f[3]); g.addObject(o)
    doc.recompute(); doc.saveAs(OUT + '/bcast.FCStd'); Part.export(allp, OUT + '/bcast.step')
    def section(n, h, keys): return [(k, w) for k in keys for s in S[k] for w in s.slice(n, h * 1000)]
    PL = dict(plan=section(V(0, 0, 1), 1.25, ('WALL', 'COL')), base=section(V(0, 0, 1), .08, ('WALL', 'STAGE')), cut=section(V(0, 1, 0), -3.2, ('WALL', 'SLAB', 'STAGE', 'CEIL')))
    try:
        import importDXF
        for n, w in PL.items(): o = doc.addObject('Part::Feature', n.upper()); o.Shape = Part.makeCompound([q for k, q in w]); doc.recompute(); importDXF.export([o], OUT + '/bcast_%s.dxf' % n)
    except Exception as e: print('dxf fail', repr(e))
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import bcast_sheets; bcast_sheets.draw(J, PL, items, dict(AIS=AIS, RT=RT, SPW=spw), OUT)
