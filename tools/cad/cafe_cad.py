# 급식실 재건축 CAD (FreeCAD 무화면): 설계 JSON → 솔리드(외벽 · 칸막이 불리언 · 슬래브 · 난간벽) → 치수 · 간섭 · 보행 · 전기 · 소방 · 급배수 검사 → FCStd · STEP · DXF · 도면 PDF
#   freecadcmd tools/cad/cafe_cad.py  (환경 변수 CAFE_JSON = cafe_json.mjs 출력, CAFE_OUT = 출력 폴더, CHECK=1 이면 검사만) · 단위 mm, X = 동, Y = 북(= -z), Z = 위
import FreeCAD as App, Part, json, os, math, sys
J = json.load(open(os.environ['CAFE_JSON'], encoding='utf8')); OUT = os.environ.get('CAFE_OUT', '.'); os.makedirs(OUT, exist_ok=True)
D, IX, IZ, RM, WL, WINS, EXT, KIT, MT = (J[k] for k in ('D', 'IX', 'IZ', 'ROOMS', 'WALLS', 'WINS', 'EXTDOORS', 'KIT', 'META')); T, P, CE, HT = D['T'], D['P'], D['CEIL'], D['H']; W2, D2 = D['W'] / 2, D['D'] / 2; V = App.Vector
def B(x1, x2, y1, y2, z1, z2): return Part.makeBox((x2 - x1) * 1000, (z2 - z1) * 1000, (y2 - y1) * 1000, V(x1 * 1000, -z2 * 1000, y1 * 1000))
ok, bad = [], []
def chk(c, m): (ok if c else bad).append(m)
def eop(s, a, b, y0, y1): return B(a, b, y0, y1, -D2 - .1, -D2 + T + .05) if s == 'N' else B(a, b, y0, y1, D2 - T - .05, D2 + .1) if s == 'S' else B(W2 - T - .05, W2 + .1, y0, y1, a, b) if s == 'E' else B(-W2 - .1, -W2 + T + .05, y0, y1, a, b)
S = {}; ops = [eop(w['s'], w['c'] - w['w'] / 2, w['c'] + w['w'] / 2, w['y0'], w['y1']) for w in WINS] + [eop(d['s'], d['c'] - d['w'] / 2, d['c'] + d['w'] / 2, -.001, d['h']) for d in EXT]
S['EXT'] = [B(-W2, W2, 0, HT, -D2, D2).cut(B(-W2 + T, W2 - T, -.1, HT + .1, -D2 + T, D2 - T)).cut(Part.makeCompound(ops))]; S['CORE'] = []
for w in WL:
    g = P / 2; q = (lambda a, b, y0, y1, e: B(a, b, y0, y1, w['at'] - g - e, w['at'] + g + e)) if w['ax'] == 'z' else (lambda a, b, y0, y1, e: B(w['at'] - g - e, w['at'] + g + e, y0, y1, a, b)); s = q(w['a'], w['b'], .001, HT - .01, 0); o = [q(p['c'] - p['w'] / 2, p['c'] + p['w'] / 2, p['y0'] - .001, p['y1'], .1) for p in w['op']]; S['CORE'].append(s.cut(Part.makeCompound(o)) if o else s)
S['COL'] = [B(c['x'] - c['r'], c['x'] + c['r'], 0, HT, c['z'] - c['r'], c['z'] + c['r']) for c in J['COLS']]; S['SLAB'] = [B(-W2, W2, -.2, 0, -D2, D2), B(-W2, W2, HT, HT + .25, -D2, D2)]
S['PARA'] = [B(-W2 - .06, W2 + .06, HT + .25, HT + .9, -D2 - .06, D2 + .06).cut(B(-W2 + .14, W2 - .14, HT + .2, HT + 1, -D2 + .14, D2 - .14))]
# ── 검사 ──
for k, l in S.items(): [chk(s.isValid() and s.Volume > 0, 'solid ' + k) for s in l]
need = dict(hall='식사공간', cook='조리공간', nut='영양사실', dry='보관공간', cold='보관공간(냉장)', frz='보관공간(냉동)'); rid = {r['id']: r for r in RM}; [chk(k in rid and rid[k]['area'] > 7, 'required room ' + v) for k, v in need.items()]
seats = 6 * len(J['TX']) * len(J['TZ']); chk(rid['hall']['area'] / seats >= 1.0, 'dining %.2f m2/seat (%d seats)' % (rid['hall']['area'] / seats, seats))
def room(x, z, e=0): return next((r for r in RM if r['x1'] - e < x < r['x2'] + e and r['z1'] - e < z < r['z2'] + e), None)
name = lambda k: (k.get('t') or k['m'].split('_')[-1]) + '@%.2f,%.2f' % (k['x'], k['z'])
bx = lambda k: [k['x'] + k.get('cx', 0) - k['c'][0], k['x'] + k.get('cx', 0) + k['c'][0], k['z'] + k.get('cz', 0) - k['c'][1], k['z'] + k.get('cz', 0) + k['c'][1]]
items = [(k, bx(k)) for k in KIT if 'c' in k]; inside = [(k, b) for k, b in items if abs(k['z']) < IZ]
for w in WINS + EXT:   # 창 · 문이 칸막이에 걸리지 않는다
    for q in WL:
        if (q['ax'] == 'z') == (w['s'] in 'EW') and abs(q['b' if w['s'] in 'ES' else 'a']) > (IX if q['ax'] == 'z' else IZ) - .01: chk(abs(w['c'] - q['at']) > w['w'] / 2 + P / 2, 'opening %s%.2f clear of wall %.2f' % (w['s'], w['c'], q['at']))
for i, (a, p) in enumerate(items):
    for c, q in items[i + 1:]:
        if a['c'][2] + a['y'] > c['y'] and c['c'][2] + c['y'] > a['y']: ov = min(min(p[1], q[1]) - max(p[0], q[0]), min(p[3], q[3]) - max(p[2], q[2])); chk(ov <= .015, 'overlap %.2f %s | %s' % (ov, name(a), name(c)))
def segs(w):   # 벽 조각 (바닥에서 막히는 곳)
    a = w['a']; out = []
    for p in sorted(w['op'], key=lambda p: p['c']) + [None]:
        if p and p['y0'] > .3: continue
        e = p['c'] - p['w'] / 2 if p else w['b']; out.append((a, e)); a = p['c'] + p['w'] / 2 if p else 0
    return [((x1, x2, w['at'] - P / 2, w['at'] + P / 2) if w['ax'] == 'z' else (w['at'] - P / 2, w['at'] + P / 2, x1, x2)) for x1, x2 in out]
walls = [s for w in WL for s in segs(w)]
for w in WL:   # 문이 열리는 자리
    for p in w['op']:
        if p['k'] in ('door', 'walk'):
            r = (p['c'] - p['w'] / 2, p['c'] + p['w'] / 2, *sorted((w['at'] + p['into'] * P / 2, w['at'] + p['into'] * (P / 2 + p['w'])))); [chk(not (b[0] < r[1] - .02 and b[1] > r[0] + .02 and b[2] < r[3] - .02 and b[3] > r[2] + .02), 'door swing %s vs %s' % (p['id'], name(k))) for k, b in inside]
G, RAD = .05, .27; nx, nz = int(2 * IX / G) + 1, int(2 * IZ / G) + 1
free = [[abs(-IX + i * G) <= IX - RAD and abs(-IZ + j * G) <= IZ - RAD for i in range(nx)] for j in range(nz)]
for a, b, c, e in walls + [b for k, b in inside if k['c'][2] + k['y'] > .3 and k['y'] < 1.6] + [(c['x'] - c['r'], c['x'] + c['r'], c['z'] - c['r'], c['z'] + c['r']) for c in J['COLS']]:
    for j in range(max(0, int((c - RAD + IZ) / G) + 1), min(nz, int((e + RAD + IZ) / G) + 1)):
        for i in range(max(0, int((a - RAD + IX) / G) + 1), min(nx, int((b + RAD + IX) / G) + 1)): free[j][i] = False
st = [(int((5.6 + IX) / G), int((1.05 + IZ) / G))]; seen = {st[0]: 0}; q = 0
while q < len(st):
    i, j = st[q]; q += 1
    for a, b in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)):
        if 0 <= a < nx and 0 <= b < nz and free[b][a] and (a, b) not in seen: seen[(a, b)] = seen[(i, j)] + G; st.append((a, b))
pts = [(-IX + i * G, -IZ + j * G) for i, j in seen]; near = lambda x, z: min(math.hypot(a - x, b - z) for a, b in pts)
for r in RM: n = sum(1 for x, z in pts if r['x1'] < x < r['x2'] and r['z1'] < z < r['z2']) * G * G; chk(n > .8, 'walkable %s %.1f m2' % (r['id'], n))
for k in KIT:
    if k.get('t') and abs(k['z']) < IZ and k['y'] < 2: d = near(k['x'], k['z']); chk(d < 1.45, 'reach %.2f %s' % (d, name(k)))
for n, a in J['ANCHORS'].items():
    if n not in ('out', 'cam', 'camK'): d = near(a[0], a[1]); chk(d < 1.0, 'anchor %s reach %.2f' % (n, d))
# 전기: 회로 부하 · 전압 강하
CU = 1 / 58.; pan = J['PANEL_AT']; load = {}
for l in J['LIGHTS']: load[('LP-1', l['br'])] = load.get(('LP-1', l['br']), 0) + 72 * len(l['lamps'])
for o in J['OUTLETS']: k = ('LP-1' if o[4][0] == 'R' else 'LP-2', o[4]); load[k] = load.get(k, 0) + (150 if o[4][0] == 'R' else 0)
load[('LP-1', 'EM')] = 15 * (len(J['EXITS']) + len(J['GUIDES']) + len(J['EMLS'])); [load.__setitem__((p, b), v) for p, q_ in J['LOADS'].items() for b, v in q_.items()]
for p in J['PANELS']:
    for b, nm, A, br, sq, note in p['rows']:
        if b == 'SP': continue
        va = load.get((p['id'], b), 0); amp = va / (math.sqrt(3) * 380) if '3상' in note else va / 220; chk(0 < amp <= A * .8, '%s %s %.1fA <= 80%% of %dA' % (p['id'], b, amp, A))
        t = [(q[0], q[1]) for l in J['LIGHTS'] if l['br'] == b for q in l['lamps']] + [(o[1], o[2]) for o in J['OUTLETS'] if o[4] == b]
        if t: a = pan[p['id']]; far = max(abs(a[0] - x) + abs(a[1] - z) for x, z in t) + 3.6; dv = 2 * far * amp * CU / sq / 220 * 100; chk(dv <= 3, 'voltage drop %s %s %.2f%%' % (p['id'], b, dv))
for r in RM: chk(any(room(q[0], q[1]) is r for l in J['LIGHTS'] for q in l['lamps']), 'light in ' + r['id']); chk(any(room(d[1], d[2]) is r for d in J['DETECT']), 'detector in ' + r['id'])
# 소방: 감지기 담당 면적 · 소화기 · 소화전 25m · 출구 보행거리
for r in RM:
    n = sum(1 for d in J['DETECT'] if room(d[1], d[2]) is r); n and chk(r['area'] / n <= 60, 'detector area %s %.1f m2' % (r['id'], r['area'] / n))
hy = J['HYDRANT'][0]; far = max(math.hypot(x - hy[1], z - hy[2]) for x in (-IX, IX) for z in (-IZ, IZ)); chk(far <= 25, 'hydrant reach %.1f <= 25 m' % far)
for x, z in pts[::40]: chk(min(math.hypot(x - e[1], z - e[2]) for e in J['EXTS']) <= 15, 'extinguisher within reach (%.1f,%.1f)' % (x, z))
chk(max(seen.values()) <= 50, 'walk to main door %.1f <= 50 m' % max(seen.values()))
# 급배수: 물 쓰는 곳마다 관 끝 · 갈래관은 어미관 위에서
for f in J['FIXTURES']:
    for k, n in (('c', 'cold'), ('h', 'hot')):
        if f[k]: d = min(math.hypot(p['pts'][-1][0] - f['x'], p['pts'][-1][2] - f['z']) for p in J['PIPES'] if p['k'] == n); chk(d < .85, '%s water to %s %.2f' % (n, f['id'], d))
for p in J['PIPES']:
    if len(p['id']) == 2: a = p['pts'][0]; m = min(sum(max(min(u, v) - c, 0, c - max(u, v)) for u, v, c in zip(s, e, a)) for q_ in J['PIPES'] if q_['k'] == p['k'] and q_['id'] == p['id'][0] for s, e in zip(q_['pts'], q_['pts'][1:])); chk(m < .02, 'branch %s joins main %.3f' % (p['id'], m))
print('CAD checks ok %d bad %d' % (len(ok), len(bad)))
for b in bad: print('BAD', b)
# ── 내보내기 · 도면 ──
if not os.environ.get('CHECK'):
    doc = App.newDocument('Cafe'); allp = []
    for k, l in S.items():
        g = doc.addObject('App::DocumentObjectGroup', 'G_' + k)
        for i, s in enumerate(l): o = doc.addObject('Part::Feature', '%s%d' % (k, i)); o.Shape = s; g.addObject(o); allp.append(o)
    for k, b in items: o = doc.addObject('Part::Feature', 'F_' + k['m'].split('_')[-1]); o.Shape = B(b[0], b[1], k['y'] + .015, k['y'] + k['c'][2], b[2], b[3])
    pg = doc.addObject('App::DocumentObjectGroup', 'G_PIPES')
    for p in J['PIPES']: o = doc.addObject('Part::Feature', 'PIPE_' + p['k'] + '_' + p['id']); o.Shape = Part.makePolygon([V(x * 1000, -z * 1000, y * 1000) for x, y, z in p['pts']]); pg.addObject(o)
    doc.recompute(); doc.saveAs(OUT + '/cafe.FCStd'); Part.export(allp, OUT + '/cafe.step')
    def section(n, h, keys): return [(k, w) for k in keys for s in S[k] for w in s.slice(n, h * 1000)]
    PL = dict(plan=section(V(0, 0, 1), 1.3, ('EXT', 'CORE', 'COL')), cut=section(V(1, 0, 0), .9, ('EXT', 'CORE', 'SLAB', 'PARA')))
    try:
        import importDXF
        for n, w in PL.items(): o = doc.addObject('Part::Feature', n.upper()); o.Shape = Part.makeCompound([q for k, q in w]); doc.recompute(); importDXF.export([o], OUT + '/cafe_%s.dxf' % n)
    except Exception as e: print('dxf fail', repr(e))
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import cafe_sheets; cafe_sheets.draw(J, PL, items, load, OUT, seats)
