# 본관 지하 1층 CAD (FreeCAD 무화면): 설계 JSON → 솔리드(외벽 · 칸막이 불리언 · 기둥 · 슬래브) → 간섭 · 문 여닫이 · 보행 · 전기 · 소방 · 배관 · 방유제 검사 → FCStd · STEP · DXF · 도면 PDF
#   freecadcmd tools/cad/b1_cad.py  (환경 변수 B1_JSON = b1_json.mjs 출력, B1_OUT = 출력 폴더, CHECK=1 이면 검사만) · 단위 mm, X = 동, Y = 북(= -z), Z = 위
import FreeCAD as App, Part, json, os, math, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import b1stair_cad   # 중앙 계단실 (본관 쪽 본체): 검사 · 평면 · 단면
J = json.load(open(os.environ['B1_JSON'], encoding='utf8')); OUT = os.environ.get('B1_OUT', '.'); os.makedirs(OUT, exist_ok=True)
D, IX, IZ, RM, WL, KIT, MT, ST = (J[k] for k in ('D', 'IX', 'IZ', 'ROOMS', 'WALLS', 'KIT', 'META', 'STAIR')); P, CE, HT = D['P'], D['CEIL'], D['H']; V = App.Vector; TW = .3
def B(x1, x2, y1, y2, z1, z2): return Part.makeBox((x2 - x1) * 1000, (z2 - z1) * 1000, (y2 - y1) * 1000, V(x1 * 1000, -z2 * 1000, y1 * 1000))
ok, bad = [], []
def chk(c, m): (ok if c else bad).append(m)
def span(w):   # 벽 두께 (바깥벽은 땅 쪽으로 30cm)
    g = w.get('g', P / 2); o = w.get('out', 0); return (w['at'] - (TW if o < 0 else g), w['at'] + (TW if o > 0 else g))
S = dict(EXT=[], CORE=[], COL=[], SLAB=[B(-IX - TW, IX + TW, -.25, 0, -IZ - TW, IZ + TW), B(-IX - TW, IX + TW, HT, HT + .2, -IZ - TW, IZ + TW)])
for w in WL:
    lo, hi = span(w); q = (lambda a, b, y0, y1, e=0: B(a, b, y0, y1, lo - e, hi + e)) if w['ax'] == 'z' else (lambda a, b, y0, y1, e=0: B(lo - e, hi + e, y0, y1, a, b)); s = q(w['a'], w['b'], .001, HT - .001)
    if w['op']: s = s.cut(Part.makeCompound([q(p['c'] - p['w'] / 2, p['c'] + p['w'] / 2, p['y0'], p['y1'], .05) for p in w['op']]))
    S['EXT' if w.get('out') else 'CORE'].append(s)
S['COL'] = [B(c['x'] - c['r'], c['x'] + c['r'], 0, HT, c['z'] - c['r'], c['z'] + c['r']) for c in J['COLS']]; J2 = json.load(open(os.environ['B1ST_JSON'], encoding='utf8')); OF, S2 = J2['OFF'], J2['S']; S['STAIR'] = []   # 계단실 본체는 지하층 좌표로 옮겨 평면에 함께 그린다 (아래)
S['BUND'] = [B(J['BUND']['x1'], J['BUND']['x2'], 0, J['BUND']['h'], J['BUND']['z1'], J['BUND']['z2']).cut(B(J['BUND']['x1'] + .15, J['BUND']['x2'] - .15, -.1, 1, J['BUND']['z1'] + .15, J['BUND']['z2'] - .15))]
# ── 검사 ──
for k, l in S.items(): [chk(s.isValid() and s.Volume > 0, 'solid ' + k) for s in l]
rid = {r['id']: r for r in RM}
for i, r in enumerate(RM):
    for q in RM[i + 1:]: ov = min(min(r['x2'], q['x2']) - max(r['x1'], q['x1']), min(r['z2'], q['z2']) - max(r['z1'], q['z1'])); chk(ov < .001 or {r['id'], q['id']} == {'corr', 'hall'}, 'rooms overlap %s %s %.2f' % (r['id'], q['id'], ov))
def room(x, z, e=0): return next((r for r in RM if r['x1'] - e < x < r['x2'] + e and r['z1'] - e < z < r['z2'] + e), None)
name = lambda k: (k.get('t') or k['m'].split('_')[-1]) + '@%.2f,%.2f' % (k['x'], k['z'])
bx = lambda k: [k['x'] + k.get('cx', 0) - k['c'][0], k['x'] + k.get('cx', 0) + k['c'][0], k['z'] + k.get('cz', 0) - k['c'][1], k['z'] + k.get('cz', 0) + k['c'][1]]
items = [(k, bx(k)) for k in KIT if 'c' in k]; inside = [(k, b) for k, b in items if k['z'] > -14]
hit = lambda b, r, e=.02: b[0] < r[1] - e and b[1] > r[0] + e and b[2] < r[3] - e and b[3] > r[2] + e
for i, (a, p) in enumerate(items):
    for c, q in items[i + 1:]:
        if a['c'][2] + a['y'] > c['y'] and c['c'][2] + c['y'] > a['y']: ov = min(min(p[1], q[1]) - max(p[0], q[0]), min(p[3], q[3]) - max(p[2], q[2])); chk(ov <= .015, 'overlap %.2f %s | %s' % (ov, name(a), name(c)))
SO2 = b1stair_cad.check(J2, J, chk, items); MV = V(-OF['x'] * 1000, OF['z'] * 1000, -OF['y'] * 1000)
for k in ('WALL', 'STEP'):
    for s in SO2[k]: q = s.copy(); q.translate(MV); S['STAIR'].append(q)
def segs(w):   # 벽 조각 (바닥에서 막히는 곳)
    a = w['a']; out = []; lo, hi = span(w)
    for p in sorted(w['op'], key=lambda p: p['c']) + [None]:
        if p and p['y0'] > .3: continue
        e = p['c'] - p['w'] / 2 if p else w['b']; out.append((a, e)); a = p['c'] + p['w'] / 2 if p else 0
    return [((x1, x2, lo, hi) if w['ax'] == 'z' else (lo, hi, x1, x2)) for x1, x2 in out]
walls = [s for w in WL for s in segs(w)] + [(ST['x1'] - 1, ST['x2'] + 1, ST['z1'], IZ)]   # 계단실 칸 · 양옆 샤프트는 지하층에서 막힌 자리
colb = [(c['x'] - c['r'], c['x'] + c['r'], c['z'] - c['r'], c['z'] + c['r']) for c in J['COLS']]
for k, b in inside:   # 가구가 벽 · 기둥에 박히지 않는다
    for s in walls + colb: chk(not hit(b, s, .012), 'in wall %s vs %.2f..%.2f,%.2f..%.2f' % (name(k), *s))
for w in WL:   # 문이 열리는 자리
    for p in w['op']:
        if p['k'] in ('door', 'dbl', 'blast'):
            n = p['w'] / 2 if p['k'] == 'dbl' else p['w']; r = (p['c'] - p['w'] / 2, p['c'] + p['w'] / 2, *sorted((w['at'] + p['into'] * P / 2, w['at'] + p['into'] * (P / 2 + n))))
            [chk(not hit(b, r), 'door swing %s vs %s' % (p['id'], name(k))) for k, b in inside if k['y'] < 2]; [chk(not hit(b, r), 'door swing %s vs column' % p['id']) for b in colb]
            for q in WL:
                if q['ax'] == 'x' and q['a'] < w['at'] < q['b'] + .2: chk(abs(p['c'] - q['at']) > p['w'] / 2 + .1, 'door %s clear of wall %.1f' % (p['id'], q['at']))
G, RAD, Z0 = .05, .27, -13.7; nx, nz = int(2 * IX / G) + 1, int((IZ - Z0) / G) + 1; free = [[False] * nx for _ in range(nz)]
def paint(b, v, e=0):
    for j in range(max(0, int((b[2] - e - Z0) / G) + 1), min(nz, int((b[3] + e - Z0) / G) + 1)):
        for i in range(max(0, int((b[0] - e + IX) / G) + 1), min(nx, int((b[1] + e + IX) / G) + 1)): free[j][i] = v
for r in RM: paint((r['x1'] + (RAD if r['x1'] == -IX else 0), r['x2'] - (RAD if r['x2'] == IX else 0), r['z1'] - .11, r['z2'] + .11), True)
BU = J['BUND']; bund = [(BU['x1'], BU['x2'], BU['z1'], BU['z2'])]
for b in walls + colb + bund + [b for k, b in inside if k['c'][2] + k['y'] > .3 and k['y'] < 1.6]: paint(b, False, RAD)
SD = J['STAIR_DOOR']; st = [(int((SD['stand'][0] + IX) / G), int((SD['stand'][1] - Z0) / G))]; seen = {st[0]: 0}; q = 0
while q < len(st):
    i, j = st[q]; q += 1
    for a, b in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)):
        if 0 <= a < nx and 0 <= b < nz and free[b][a] and (a, b) not in seen: seen[(a, b)] = seen[(i, j)] + G; st.append((a, b))
pts = [(-IX + i * G, Z0 + j * G) for i, j in seen]; near = lambda x, z: min(math.hypot(a - x, b - z) for a, b in pts)
for r in RM: n = sum(1 for x, z in pts if r['x1'] < x < r['x2'] and r['z1'] < z < r['z2']) * G * G; chk(n > 2, 'walkable %s %.1f m2' % (r['id'], n))
for k in KIT:
    if k.get('t') and k['z'] > -13.7 and k['y'] < 2: d = near(k['x'], k['z']); lim = 1.45 if k['m'].split('_')[-1] not in ('OILT', 'BOLR', 'WTNK', 'GENR') else 3.2; chk(d < lim, 'reach %.2f %s' % (d, name(k)))
for n, a in J['ANCHORS'].items():
    if n not in ('shelterIn', 'gen', 'boil'): d = near(a[0], a[1]); chk(d < 1.15, 'anchor %s reach %.2f' % (n, d))
for x in J['LOCKERS']: b = (x - .5, x + .5, -1.5, -.95); [chk(not (w['at'] == J['ZN'] and abs(p['c'] - x) < p['w'] / 2 + .75), 'locker %.1f clear of door %s' % (x, p['id'])) for w in WL for p in w['op']]; [chk(not hit(b, q), 'locker %.1f vs %s' % (x, name(k))) for k, q in inside]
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
# 소방 · 방유제
for r in RM:
    n = sum(1 for d in J['DETECT'] if room(d[1], d[2]) is r); n and chk(r['area'] / n <= 60, 'detector area %s %.1f m2' % (r['id'], r['area'] / n))
hyd = lambda x, z: min(math.hypot(x - h[1], z - h[2]) for h in J['HYDRANT'])
for x, z in pts[::40]: chk(hyd(x, z) <= 25, 'hydrant reach (%.1f,%.1f) %.1f' % (x, z, hyd(x, z))); chk(min(math.hypot(x - e[1], z - e[2]) for e in J['EXTS']) <= 15, 'extinguisher within reach (%.1f,%.1f)' % (x, z))
chk(max(seen.values()) <= 60, 'walk to stair %.1f <= 60 m' % max(seen.values()))
vol = (BU['x2'] - BU['x1'] - .3) * (BU['z2'] - BU['z1'] - .3) * BU['h'] * 1000; chk(vol >= J['WATER']['oilL'] * .7, 'bund holds %.0f L of %d L' % (vol, J['WATER']['oilL']))
for p in J['PIPES']:   # 관은 방 안(벽 관통은 됨) · 천장 밑, 같은 높이의 두 관이 겹치지 않는다
    for x, y, z in p['pts']: chk(-IX < x < IX and z > -9.62 and z < 9.6 and p['r'] <= y <= CE - p['r'] + .16, 'pipe %s inside (%.2f,%.2f,%.2f)' % (p['id'], x, y, z)); chk(not (ST['x1'] - 1 < x < ST['x2'] + 1 and ST['z1'] < z < IZ), 'pipe %s clear of stair' % p['id'])
def sg(p): return [(p, a, b) for a, b in zip(p['pts'], p['pts'][1:])]
AS = [s for p in J['PIPES'] for s in sg(p)]
for i, (p, a, b) in enumerate(AS):
    for q_, c, d in AS[i + 1:]:
        if p['id'] == q_['id'] or p['k'] == q_['k']: continue
        gap = max(max(min(a[k], b[k]) - max(c[k], d[k]), min(c[k], d[k]) - max(a[k], b[k])) for k in range(3)); chk(gap > p['r'] + q_['r'] - .02, 'pipes cross %s %s gap %.3f' % (p['id'], q_['id'], gap))
print('CAD checks ok %d bad %d' % (len(ok), len(bad)))
for b in bad: print('BAD', b)
# ── 내보내기 · 도면 ──
if not os.environ.get('CHECK'):
    doc = App.newDocument('B1'); allp = []
    for k, l in S.items():
        g = doc.addObject('App::DocumentObjectGroup', 'G_' + k)
        for i, s in enumerate(l): o = doc.addObject('Part::Feature', '%s%d' % (k, i)); o.Shape = s; g.addObject(o); allp.append(o)
    for k, b in items: o = doc.addObject('Part::Feature', 'F_' + k['m'].split('_')[-1]); o.Shape = B(b[0], b[1], k['y'] + .015, k['y'] + k['c'][2], b[2], b[3])
    pg = doc.addObject('App::DocumentObjectGroup', 'G_PIPES')
    for p in J['PIPES']: o = doc.addObject('Part::Feature', 'PIPE_' + p['k'] + '_' + p['id']); o.Shape = Part.makePolygon([V(x * 1000, -z * 1000, y * 1000) for x, y, z in p['pts']]); pg.addObject(o)
    doc.recompute(); doc.saveAs(OUT + '/b1.FCStd'); Part.export(allp, OUT + '/b1.step')
    def section(n, h, keys): return [(k, w) for k in keys for s in S[k] for w in s.slice(n, h * 1000)]
    PL = dict(plan=section(V(0, 0, 1), 1.3, ('EXT', 'CORE', 'COL', 'STAIR')) + section(V(0, 0, 1), .3, ('BUND',)), cut=section(V(1, 0, 0), -15.5, ('EXT', 'CORE', 'SLAB')))
    try:
        import importDXF
        for n, w in PL.items(): o = doc.addObject('Part::Feature', n.upper()); o.Shape = Part.makeCompound([q for k, q in w]); doc.recompute(); importDXF.export([o], OUT + '/b1_%s.dxf' % n)
    except Exception as e: print('dxf fail', repr(e))
    import b1_sheets; b1_sheets.draw(J, PL, items, load, OUT, lambda sheet, save: b1stair_cad.sheets(J2, SO2, sheet, save))
