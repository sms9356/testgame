# 큰 홀 건물 CAD (체육관 · 수영장 · 대강당, FreeCAD 무화면): 설계 JSON → 솔리드(외벽 · 칸막이 · 슬래브 · 아치 지붕 · 높인 바닥) → 치수 · 간섭 · 보행 · 전기 · 소방 · 급배수 검사 → FCStd · STEP · DXF · 도면 PDF
#   freecadcmd tools/cad/hall_cad.py  (HALL_JSON = hall_json.mjs 출력, HALL_OUT = 출력 폴더, CHECK=1 이면 검사만) · 단위 mm, X = 동, Y = 북(= -z), Z = 위
import FreeCAD as App, Part, json, os, math, sys
J = json.load(open(os.environ['HALL_JSON'], encoding='utf8')); OUT = os.environ.get('HALL_OUT', '.'); os.makedirs(OUT, exist_ok=True)
D, IX, IZ, RM, WL, WINS, EXT, KIT, MT, VOL = (J[k] for k in ('D', 'IX', 'IZ', 'ROOMS', 'WALLS', 'WINS', 'EXTDOORS', 'KIT', 'META', 'VOL')); T = D['T']; W2, D2 = D['W'] / 2, D['D'] / 2; V = App.Vector; ID = MT['id']
def B(x1, x2, y1, y2, z1, z2): return Part.makeBox((x2 - x1) * 1000, (z2 - z1) * 1000, (y2 - y1) * 1000, V(x1 * 1000, -z2 * 1000, y1 * 1000))
ok, bad = [], []
def chk(c, m): (ok if c else bad).append(m)
def arch(v, u, e=0):   # 아치 지붕 높이 (span x)
    a, b = v['x1'], v['x2']; t = (2 * u - a - b) / (b - a); return v['h'] + e + v.get('rise', 0) * (1 - t * t)
def prof(v, y0, e=0, n=28):   # 볼륨 단면 → z 로 밀어낸 덩어리
    xs = [v['x1'] + (v['x2'] - v['x1']) * i / n for i in range(n + 1)]; p = [(v['x1'], y0)] + [(x, arch(v, x, e)) for x in xs] + [(v['x2'], y0)]
    f = Part.Face(Part.makePolygon([V(x * 1000, -v['z2'] * 1000, y * 1000) for x, y in p + p[:1]])); return f.extrude(V(0, (v['z2'] - v['z1']) * 1000, 0))
def eop(s, a, b, y0, y1): return B(a, b, y0, y1, -D2 - .1, -D2 + T + .05) if s == 'N' else B(a, b, y0, y1, D2 - T - .05, D2 + .1) if s == 'S' else B(W2 - T - .05, W2 + .1, y0, y1, a, b) if s == 'E' else B(-W2 - .1, -W2 + T + .05, y0, y1, a, b)
S = {}; ops = Part.makeCompound([eop(w['s'], w['c'] - w['w'] / 2, w['c'] + w['w'] / 2, w['y0'], w['y1']) for w in WINS] + [eop(d['s'], d['c'] - d['w'] / 2, d['c'] + d['w'] / 2, d.get('y', 0) - .001, d.get('y', 0) + d['h']) for d in EXT])
core = B(-W2 + T, W2 - T, -.1, 20, -D2 + T, D2 - T); S['EXT'] = [prof(v, 0).cut(core).cut(ops) for v in VOL]; S['ROOF'] = [prof(v, v['h'] - .001, .25).cut(prof(v, v['h'] - .01)) if v['roof'] == 'arch' else B(v['x1'], v['x2'], v['h'], v['h'] + .25, v['z1'], v['z2']) for v in VOL]; S['CORE'] = []
for w in WL:
    g = w['th'] / 2; q = (lambda a, b, y0, y1, e: B(a, b, y0, y1, w['at'] - g - e, w['at'] + g + e)) if w['ax'] == 'z' else (lambda a, b, y0, y1, e: B(w['at'] - g - e, w['at'] + g + e, y0, y1, a, b)); s = q(w['a'], w['b'], .001, w['h'], 0); o = [q(p['c'] - p['w'] / 2, p['c'] + p['w'] / 2, p['y0'] - .001, p['y1'], .1) for p in w['op']]; S['CORE'].append(s.cut(Part.makeCompound(o)) if o else s)
S['COL'] = [B(c['x'] - c['r'], c['x'] + c['r'], 0, c.get('h', D['H']), c['z'] - c['r'], c['z'] + c['r']) for c in J['COLS']]; S['SLAB'] = [B(-W2, W2, -.2, 0, -D2, D2)]; S['DECK'] = [B(d['x1'], d['x2'], .001, d['h'], d['z1'], d['z2']) for d in J['DECKS'] + J['STEPS'] if d['h'] > .01]
# ── 검사 ──
for k, l in S.items(): [chk(s.isValid() and s.Volume > 0, 'solid ' + k) for s in l]
def room(x, z, e=0): return next((r for r in RM if r['x1'] - e < x < r['x2'] + e and r['z1'] - e < z < r['z2'] + e), None)
for i, a in enumerate(RM):
    for b in RM[i + 1:]: chk(a.get('arch') or b.get('arch') or (a['id'] == 'booth' and b['id'] == 'hall') or min(a['x2'], b['x2']) - max(a['x1'], b['x1']) < .001 or min(a['z2'], b['z2']) - max(a['z1'], b['z1']) < .001, 'rooms overlap %s %s' % (a['id'], b['id']))
name = lambda k: (k.get('t') or k['m'].split('_')[-1]) + '@%.2f,%.2f' % (k['x'], k['z'])
bx = lambda k: [k['x'] + k.get('cx', 0) - k['c'][0], k['x'] + k.get('cx', 0) + k['c'][0], k['z'] + k.get('cz', 0) - k['c'][1], k['z'] + k.get('cz', 0) + k['c'][1]]
items = [(k, bx(k)) for k in KIT if 'c' in k] + [({**k, 'c': [0, 0, max(q[4] for q in k['cs'])]}, [k['x'] + min(q[0] for q in k['cs']), k['x'] + max(q[1] for q in k['cs']), k['z'] + min(q[2] for q in k['cs']), k['z'] + max(q[3] for q in k['cs'])]) for k in KIT if 'cs' in k]
inside = [(k, b) for k, b in items if abs(k['z']) < IZ and abs(k['x']) < IX]
for w in WINS + EXT:
    for q in WL:
        if (q['ax'] == 'z') == (w['s'] in 'EW') and abs(q['b' if w['s'] in 'ES' else 'a']) > (IX if q['ax'] == 'z' else IZ) - .01 and w.get('y0', 0) < q['h']: chk(abs(w['c'] - q['at']) > w['w'] / 2 + q['th'] / 2, 'opening %s%.2f clear of wall %.2f' % (w['s'], w['c'], q['at']))
for i, (a, p) in enumerate(items):
    r = room(a['x'], a['z'], .01) or room(a['x'], a['z'], .2)
    if r and abs(a['z']) < IZ: chk(p[0] > r['x1'] - .03 and p[1] < r['x2'] + .03 and p[2] > r['z1'] - .03 and p[3] < r['z2'] + .03, 'inside room %s: %s' % (r['id'], name(a)))
    for c, q in items[i + 1:]:
        if a['c'][2] + a['y'] > c['y'] + .01 and c['c'][2] + c['y'] > a['y'] + .01: ov = min(min(p[1], q[1]) - max(p[0], q[0]), min(p[3], q[3]) - max(p[2], q[2])); chk(ov <= (.12 if {a['m'].split('_')[-1], c['m'].split('_')[-1]} >= {'FCHR', 'CTAB'} else .02), 'overlap %.2f %s | %s' % (ov, name(a), name(c)))   # 접의자는 접이책상 밑으로 12cm 까지 밀어 넣는다
def gaps(w): return [p for p in w['op'] if p['k'] in ('door', 'dbl', 'pass', 'shut', 'stage')]
HI = {}   # 벽 자리에 걸린 물건이 개구부를 가리지 않는다
for k, b in inside:
    for w in WL:
        for p in w['op']:
            q = (p['c'] - p['w'] / 2, p['c'] + p['w'] / 2, w['at'] - w['th'] / 2 - .02, w['at'] + w['th'] / 2 + .02) if w['ax'] == 'z' else (w['at'] - w['th'] / 2 - .02, w['at'] + w['th'] / 2 + .02, p['c'] - p['w'] / 2, p['c'] + p['w'] / 2); chk(not (b[0] < q[1] and b[1] > q[0] and b[2] < q[3] and b[3] > q[2] and k['y'] < p['y1'] and k['y'] + k['c'][2] > p['y0'] + .02), 'opening %s blocked by %s' % (p['id'], name(k)))
    for d in EXT: q = eop(d['s'], d['c'] - d['w'] / 2, d['c'] + d['w'] / 2, 0, 1).BoundBox; q = (q.XMin / 1000 - .05, q.XMax / 1000 + .05, -q.YMax / 1000 - .05, -q.YMin / 1000 + .05); e = dict(E=(-.9, 0, 0, 0), W=(0, .9, 0, 0), N=(0, 0, 0, .9), S=(0, 0, -.9, 0))[d['s']]; q = [u + v for u, v in zip(q, e)]; chk(not (b[0] < q[1] and b[1] > q[0] and b[2] < q[3] and b[3] > q[2] and k['y'] < 2.1), 'exit %s%.1f blocked by %s' % (d['s'], d['c'], name(k)))
for q in J['IDOORS']:   # 문이 열리는 자리
    L = abs(q['sx']) * q['w']; a0, a1 = q['base'], q['base'] + q['da']; s = 1 if q['sx'] > 0 else -1; pt = [(q['hx'] + s * L * math.cos(a0 + (a1 - a0) * t / 8), q['hz'] - s * L * math.sin(a0 + (a1 - a0) * t / 8)) for t in range(3, 9)]
    for k, b in inside: chk(not any(b[0] < x < b[1] and b[2] < z < b[3] and k['y'] < q['y'] + 2 and k['y'] + k['c'][2] > q['y'] + .1 for x, z in pt), 'door swing %s vs %s' % (q['id'], name(k)))
# 보행: 게임과 같은 충돌 상자로 5cm 격자, 디딤 .34m 까지 오른다 — 현관 안쪽에서 모든 방 · 만지는 물건까지
G, RAD, STEP = .10, .27, .34; nx, nz = int(2 * IX / G) + 1, int(2 * IZ / G) + 1; CL = J['CLS']
sup = [[0.] * nx for _ in range(nz)]; blk = [[[] for _ in range(nx)] for _ in range(nz)]
for x1, x2, z1, z2, o in CL:
    if o.get('water'): continue   # 물을 뺀 뒤에도 바닥까지 걸어 내려갈 수 있는지 본다
    h = o.get('h'); hh = 99 if h is None else h
    for j in range(max(0, int((z1 - RAD + IZ) / G)), min(nz, int((z2 + RAD + IZ) / G) + 2)):
        for i in range(max(0, int((x1 - RAD + IX) / G)), min(nx, int((x2 + RAD + IX) / G) + 2)):
            x, z = -IX + i * G, -IZ + j * G
            if x1 - RAD < x < x2 + RAD and z1 - RAD < z < z2 + RAD: blk[j][i].append(hh)
            if hh < 5 and x1 - .1 < x < x2 + .1 and z1 - .1 < z < z2 + .1: sup[j][i] = max(sup[j][i], hh) if o.get('deck') or hh <= 1.3 else sup[j][i]
A0 = J['ANCHORS']['enter']; F0 = room(A0[0], A0[1])['y']; st = [(int((A0[0] + IX) / G + .5), int((A0[1] + IZ) / G + .5), F0)]; seen = {st[0][:2]: (0, F0)}; q = 0
while q < len(st):
    i, j, f = st[q]; q += 1
    for a, b in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)):
        if not (0 <= a < nx and 0 <= b < nz) or (a, b) in seen: continue
        if any(h > f + STEP for h in blk[b][a]): continue
        s = max([0.] + [h for h in blk[b][a] if h <= f + STEP and h <= sup[b][a] + 1e-6]); seen[(a, b)] = (seen[(i, j)][0] + G, s); st.append((a, b, s))
pts = [(-IX + i * G, -IZ + j * G, v[1]) for (i, j), v in seen.items()]
for r in RM: n = sum(1 for x, z, f in pts if r['x1'] < x < r['x2'] and r['z1'] < z < r['z2'] and abs(f - r['y']) < .5) * G * G; chk(n > min(1.2, r['area'] * .2), 'walkable %s %.1f m2' % (r['id'], n))
def near(x, z, y=None): return min([math.hypot(a - x, b - z) for a, b, f in pts if y is None or f - .5 < y < f + 2.9] or [99])
for k in KIT:
    if k.get('t') and abs(k['z']) < IZ and abs(k['x']) < IX and k['y'] < 2.9: d = near(k['x'], k['z'], k['y']); chk(d < 1.45, 'reach %.2f %s' % (d, name(k)))
for n, a in J['ANCHORS'].items():
    for q in (a if isinstance(a[0], list) else [a]):
        if n not in ('out', 'cam', 'hoop') and abs(q[0]) < IX and abs(q[1]) < IZ: d = near(q[0], q[1]); chk(d < 1.0, 'anchor %s reach %.2f' % (n, d))
# 전기: 회로 부하 · 전압 강하
CU = 1 / 58.; pan = J['PANEL_AT']; load = {}; own = {r[0]: p['id'] for p in J['PANELS'] for r in p['rows'] if r[0] != 'SP'}
for l in J['LIGHTS']: k = (own[l['br']], l['br']); load[k] = load.get(k, 0) + (l.get('va', 440 if l.get('hi') else 72)) * len(l['lamps'])
for o in J['OUTLETS']: k = (own[o[4]], o[4]); load[k] = load.get(k, 0) + 150
load[(own['EM'], 'EM')] = 15 * (len(J['EXITS']) + len(J['GUIDES']) + len(J['EMLS'])); [load.__setitem__((p, b), load.get((p, b), 0) + v) for p, q_ in J['LOADS'].items() for b, v in q_.items()]
for p in J['PANELS']:
    for b, nm, A, br, sq, note in p['rows']:
        if b == 'SP': continue
        va = load.get((p['id'], b), 0); amp = va / (math.sqrt(3) * 380) if '3상' in note else va / 220; chk(0 < amp <= A * .8, '%s %s %.1fA <= 80%% of %dA' % (p['id'], b, amp, A))
        t = [(q[0], q[1]) for l in J['LIGHTS'] if l['br'] == b for q in l['lamps']] + [(o[1], o[2]) for o in J['OUTLETS'] if o[4] == b]
        if t: a = pan[p['id']]; far = max(abs(a[0] - x) + abs(a[1] - z) for x, z in t) + 3.6; dv = 2 * far * amp * CU / sq / 220 * 100; chk(dv <= 5, 'voltage drop %s %s %.2f%% (%.0fm)' % (p['id'], b, dv, far))
for r in RM: chk(any(room(q[0], q[1]) is r for l in J['LIGHTS'] for q in l['lamps']), 'light in ' + r['id']); chk(any(room(d[1], d[2]) is r for d in J['DETECT']), 'detector in ' + r['id'])
for l in J['LIGHTS']: r = room(*l['sw'][:2], .05); chk(r is not None, 'switch in a room ' + l['id'])
# 소방: 감지기 담당 면적(높은 천장 차동식 35㎡ 대신 홀은 분산 배치 100㎡ 안) · 소화기 20m · 소화전 25m · 출구 보행거리
for r in RM:
    n = sum(1 for d in J['DETECT'] if room(d[1], d[2]) is r); n and chk(r['area'] / n <= (100 if r['ce'] > 4 else 70), 'detector area %s %.1f m2' % (r['id'], r['area'] / n))
for x, z in ((x, z) for x in (-IX, 0, IX) for z in (-IZ, 0, IZ)): d = min(math.hypot(x - h[1], z - h[2]) for h in J['HYDRANT']); chk(d <= 25, 'hydrant reach %.1f <= 25 m (%.0f,%.0f)' % (d, x, z))
for x, z, f in pts[::60]: chk(min(math.hypot(x - e[1], z - e[2]) for e in J['EXTS']) <= 20, 'extinguisher within reach (%.1f,%.1f)' % (x, z))
ex = [dict(E=(IX, d['c']), W=(-IX, d['c']), N=(d['c'], -IZ), S=(d['c'], IZ))[d['s']] for d in EXT]; chk(max(min(abs(x - a) + abs(z - b) for a, b in ex) for x, z, f in pts) <= 50, 'exit distance <= 50 m'); chk(len(EXT) >= 2, 'two exits')
for f in J['FIXTURES']:
    for k, n in (('c', 'cold'), ('h', 'hot')):
        if f[k]: d = min(math.hypot(p['pts'][-1][0] - f['x'], p['pts'][-1][2] - f['z']) for p in J['PIPES'] if p['k'] == n); chk(d < .85, '%s water to %s %.2f' % (n, f['id'], d))
print('CAD checks ok %d bad %d' % (len(ok), len(bad)))
for b in sorted(set(bad)): print('BAD', b)
# ── 내보내기 · 도면 ──
if not os.environ.get('CHECK'):
    doc = App.newDocument('Hall'); allp = []
    for k, l in S.items():
        g = doc.addObject('App::DocumentObjectGroup', 'G_' + k)
        for i, s in enumerate(l): o = doc.addObject('Part::Feature', '%s%d' % (k, i)); o.Shape = s; g.addObject(o); allp.append(o)
    for k, b in items: o = doc.addObject('Part::Feature', 'F_' + k['m'].split('_')[-1]); o.Shape = B(b[0], b[1], k['y'] + .015, k['y'] + k['c'][2], b[2], b[3])
    pg = doc.addObject('App::DocumentObjectGroup', 'G_PIPES')
    for p in J['PIPES']: o = doc.addObject('Part::Feature', 'PIPE_' + p['k'] + '_' + p['id']); o.Shape = Part.makePolygon([V(x * 1000, -z * 1000, y * 1000) for x, y, z in p['pts']]); pg.addObject(o)
    doc.recompute(); doc.saveAs(OUT + '/%s.FCStd' % ID); Part.export(allp, OUT + '/%s.step' % ID)
    def section(n, h, keys): return [(k, w) for k in keys for s in S[k] for w in s.slice(n, h * 1000)]
    PL = dict(plan=section(V(0, 0, 1), 1.3, ('EXT', 'CORE', 'COL')), long=section(V(1, 0, 0), J['META'].get('cutX', 2.4), ('EXT', 'CORE', 'SLAB', 'ROOF', 'DECK')), cross=section(V(0, 1, 0), -J['META'].get('cutZ', 3.0), ('EXT', 'CORE', 'SLAB', 'ROOF', 'DECK')))
    try:
        import importDXF
        for n, w in PL.items(): o = doc.addObject('Part::Feature', n.upper()); o.Shape = Part.makeCompound([q for k, q in w]); doc.recompute(); importDXF.export([o], OUT + '/%s_%s.dxf' % (ID, n))
    except Exception as e: print('dxf fail', repr(e))
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import hall_sheets; hall_sheets.draw(J, PL, items, load, OUT)
