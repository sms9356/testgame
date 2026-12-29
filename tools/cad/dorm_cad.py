# 청운학사 · 학생회관 재건축 CAD (FreeCAD 무화면): 설계 JSON → 솔리드(벽 · 개구부 불리언 · 슬래브 · 계단 · 지붕) → 치수 · 간섭 검사 → FCStd · STEP · DXF · 도면(PDF/PNG) · OBJ(블렌더용)
#   freecadcmd tools/cad/dorm_cad.py  (환경 변수 DORM_JSON = dorm_json.mjs 출력, DORM_OUT = 출력 폴더)
#   단위 mm, X = 동, Y = 북(= -z), Z = 위
import FreeCAD as App, Part, Mesh, MeshPart, json, os, math
J = json.load(open(os.environ['DORM_JSON'], encoding='utf8')); OUT = os.environ['DORM_OUT']; os.makedirs(OUT, exist_ok=True)
D, IX, IZ, ZW, GX, RM, CO, WINS, EXT, H, ST, KIT = (J[k] for k in ('D', 'IX', 'IZ', 'ZW', 'GX', 'ROOMS', 'CORRS', 'WINS', 'EXTDOORS', 'HATCH', 'ST', 'KIT')); T, P, FH, CE, LIN = D['T'], D['P'], D['FH'], D['CEIL'], D['LIN']; W2, D2 = D['W'] / 2, D['D'] / 2
V = App.Vector; NB = len(GX) - 1; MT = J.get('META') or dict(id='dorm', name='청운학사', title='서린고등학교 청운학사 재건축', sign='청 운 학 사'); MID = MT['id']; HO = MT.get('hole')   # 지붕 원형 구멍 (천문 돔)
def B(x1, x2, y1, y2, z1, z2): return Part.makeBox((x2 - x1) * 1000, (z2 - z1) * 1000, (y2 - y1) * 1000, V(x1 * 1000, -z2 * 1000, y1 * 1000))
def cut(s, tools): tools = [t for t in tools if t]; return s.cut(Part.makeCompound(tools)) if tools else s
rid = {r['id']: r for r in RM}; ok, bad = [], []
def chk(c, m): (ok if c else bad).append(m)
opn = lambda r: r.get('gap') or (r['x1'] + .12, r['x2'] - .12)   # 복도로 트인 방의 개방 폭 (gap 을 적으면 그만큼만)
chi = lambda r: r.get('ceil') or CE   # 방 천장 높이 (천문관 돔실은 반자 없이 지붕 슬래브까지)
# ── 개구부 (모든 벽 · 마감판에서 같은 상자로 뺀다) ──
op = []; E = .35
for w in WINS:
    y0, y1 = w['l'] * FH + w['y0'], w['l'] * FH + w['y1']; a, b = w['c'] - w['w'] / 2, w['c'] + w['w'] / 2
    op.append(B(a, b, y0, y1, -D2 - .1, -D2 + E) if w['s'] == 'N' else B(a, b, y0, y1, D2 - E, D2 + .1) if w['s'] == 'S' else B(W2 - E, W2 + .1, y0, y1, a, b) if w['s'] == 'E' else B(-W2 - .1, -W2 + E, y0, y1, a, b))
for d in EXT:
    y0 = d['l'] * FH; a, b = d['c'] - d['w'] / 2, d['c'] + d['w'] / 2; y1 = y0 + d['h']; op.append(B(a, b, y0 - .001, y1, D2 - E, D2 + .1) if d['s'] == 'S' else B(W2 - E, W2 + .1, y0 - .001, y1, a, b) if d['s'] == 'E' else B(-W2 - .1, -W2 + E, y0 - .001, y1, a, b))
for r in RM:
    y0 = r['lvl'] * FH; q = -1 if r['n'] else 1
    if r.get('open'): op.append(B(*opn(r), y0 - .001, y0 + CE - .22, *sorted((q * (ZW - .12), q * (ZW + .12)))))
    for x in r.get('door', []): op.append(B(x - D['DOOR'] / 2, x + D['DOOR'] / 2, y0 - .001, y0 + D['DOORH'], *sorted((q * (ZW - .12), q * (ZW + .12)))))
if H: op.append(B(H['x'] - .12, H['x'] + .12, H['y0'], H['y1'], H['z1'], H['z2']))
# ── 구조체 ──
S = {}
def grp(k, s, n): S.setdefault(k, []).append((n, s))
shell = B(-W2, W2, 0, D['H'], -D2, D2).cut(B(-W2 + T, W2 - T, -.1, D['H'] + .1, -D2 + T, D2 - T)); grp('EXT', cut(shell, op), 'outer_wall')
part = []
for lvl in (0, 1):
    y0, y1 = lvl * FH, lvl * FH + FH - .3; y0 += .001
    for s in (-1, 1): part.append(B(-IX, IX, y0, y1, *sorted((s * (ZW - P / 2), s * (ZW + P / 2)))))
    for r in RM:
        if r['lvl'] == lvl and r['b'][1] < NB - 1: x = GX[r['b'][1] + 1]; part.append(B(x - P / 2, x + P / 2, y0, y1, r['z1'], r['z2']))
core = [cut(p, op) for p in part]; [grp('CORE', c, 'partition%d' % i) for i, c in enumerate(core)]
hl = ST['hole']; grp('SLAB', B(-IX, IX, FH - .3, FH, -IZ, IZ).cut(B(hl['x1'], hl['x2'], FH - .4, FH + .1, hl['z1'] - .01, hl['z2'])), 'slab2'); grp('SLAB', B(-W2, W2, D['H'], D['H'] + .25, -D2, D2).cut(Part.makeCylinder(HO['r'] * 1000, 1000, V(HO['x'] * 1000, -HO['z'] * 1000, (D['H'] - .3) * 1000))) if HO else B(-W2, W2, D['H'], D['H'] + .25, -D2, D2), 'roof'); grp('SLAB', B(-W2, W2, -.2, 0, -D2, D2), 'ground')
par = B(-W2 - .06, W2 + .06, D['H'] + .25, D['H'] + 1.0, -D2 - .06, D2 + .06).cut(B(-W2 + .14, W2 - .14, D['H'] + .2, D['H'] + 1.1, -D2 + .14, D2 - .14)); grp('PARA', par, 'parapet')
# ㄷ자 계단 (밑이 비스듬히 트인 판계단: 단 + 경사 밑판)
def flight(x1, x2, z0, dz, y0, n):   # z0 에서 dz 방향으로 n 단
    pts = [V(x1 * 1000, -z0 * 1000, y0 * 1000)]; z, y = z0, y0
    for i in range(n):
        y += ST['RISE']; pts.append(V(x1 * 1000, -z * 1000, y * 1000))
        if i < n - 1: z += dz * ST['RUN']; pts.append(V(x1 * 1000, -z * 1000, y * 1000))
    z += dz * .12; pts.append(V(x1 * 1000, -z * 1000, y * 1000)); pts.append(V(x1 * 1000, -z * 1000, (y - .30) * 1000)); pts.append(V(x1 * 1000, -(z0 + dz * ST['RUN'] * .9) * 1000, max(y0, y0 - .0) * 1000 if y0 == 0 else (y0 - .12) * 1000))
    if y0 > 0: pts.append(V(x1 * 1000, -z0 * 1000, (y0 - .12) * 1000))
    pts.append(pts[0]); return Part.Face(Part.makePolygon(pts)).extrude(V((x2 - x1) * 1000, 0, 0))
fl1, fl2 = flight(*ST['a'], ST['zs'], -1, 0, ST['N']), flight(*ST['b'], ST['zl'], 1, ST['land'], ST['N']); land = B(ST['x1'], ST['x2'], ST['land'] - .18, ST['land'], -IZ, ST['zl'])
for n, s in (('flight1', fl1), ('flight2', fl2), ('landing', land)): grp('STAIR', s, n)
# ── 실내 마감판 (방마다 재질이 다르다) ──
FIN = dict(gen=('TERR', 'W01', 'C01'), wet=('F04', 'W05', 'C03'), dorm=('F02', 'W03', 'C01'), ind=('F05', 'W04', 'C04'), dine=('DECO', 'W01', 'C01'), off=('DECO', 'W01', 'C01'), read=('F02', 'W01', 'C01'), dome=('F07', 'W06', 'C04'), proj=('F08', 'W07', 'C01'))
area = {}
for r in RM + CO:
    y0, x1, x2, z1, z2 = r['lvl'] * FH, r['x1'], r['x2'], r['z1'], r['z2']; f, w, c = FIN[r['fin']]; area[r['id']] = (x2 - x1) * (z2 - z1)
    if r.get('lock'): continue
    ring = B(x1, x2, y0, y0 + chi(r), z1, z2).cut(B(x1 + LIN, x2 - LIN, y0 - .1, y0 + chi(r) + .1, z1 + LIN, z2 - LIN))
    if r.get('stair'): ring = B(x1, x2, 0, FH + CE, z1, z2).cut(B(x1 + LIN, x2 - LIN, -.1, FH + CE + .1, z1 + LIN, z2 - LIN))
    if not r.get('stairTop'): grp(w, cut(ring, op), 'wall_' + r['id'])
    if r.get('stairTop'): grp(f, B(x1, x2, y0 + .001, y0 + .012, hl['z2'], z2), 'floor_' + r['id']); grp(c, B(x1, x2, y0 + CE, y0 + CE + .02, z1, z2), 'ceil_' + r['id'])
    else: grp(f, B(x1, x2, y0 + .001, y0 + .012, z1, z2), 'floor_' + r['id']); r.get('ceil') or grp(c, B(x1, x2, y0 + CE, y0 + CE + .02, hl['z2'] if r.get('stair') else z1, z2), 'ceil_' + r['id'])
for o in (-1, 1):   # 개방부 문턱 바닥 (복도 벽 두께만큼)
    for r in RM:
        q = -1 if r['n'] else 1
        if q == o and not r.get('lock'):
            for a, b in ([opn(r)] if r.get('open') else [(x - D['DOOR'] / 2, x + D['DOOR'] / 2) for x in r['door']]): grp('GRANITE', B(a, b, r['lvl'] * FH + .001, r['lvl'] * FH + .014, *sorted((q * (ZW - P / 2), q * (ZW + P / 2)))), 'sill_' + r['id'])
# ── 검사 ──
for k, l in S.items():
    for n, s in l: chk(s.isValid() and s.Volume > 0, 'solid %s/%s' % (k, n))
chk(abs(ST['RISE'] * 2 * ST['N'] - FH) < 1e-6, 'stair: %d x %.0f = %.0f' % (2 * ST['N'], ST['RISE'] * 1000, FH * 1000)); chk(ST['RISE'] <= .18 + 1e-6 and ST['RUN'] >= .26, 'stair riser <= 180, tread >= 260'); chk(ST['zl'] + IZ >= 1.2, 'landing depth %.2f >= 1.20' % (ST['zl'] + IZ)); chk(ST['x2'] - ST['x1'] - 2 * ST['W'] >= .1, 'stair well gap')
chk(ST['land'] - .3 + 0 <= 1.8, 'landing'); chk(2 * D['CORR'] >= 1.8, 'corridor clear %.2f >= 1.80' % (2 * D['CORR']))
wet = [r for r in RM if r['fin'] == 'wet' and r['lvl'] == 1]; [chk(any(q['lvl'] == 0 and q['b'] == r['b'] and q['n'] == r['n'] and q['fin'] == 'wet' for q in RM), 'wet stack ' + r['id']) for r in wet]
for w in WINS:   # 창이 칸막이에 걸리지 않는다
    if w['s'] in 'NS': r = next((q for q in RM if q['lvl'] == w['l'] and q['n'] == (w['s'] == 'N') and q['x1'] <= w['c'] <= q['x2']), None); chk(r and w['c'] - w['w'] / 2 >= r['x1'] + .1 and w['c'] + w['w'] / 2 <= r['x2'] - .1, 'window %s%d @%.2f inside %s' % (w['s'], w['l'], w['c'], r and r['id']))
doors = [dict(lvl=r['lvl'], x=x, n=r['n'], id=r['id']) for r in RM for x in r.get('door', [])]
def box(k):
    if 'c' not in k: return None
    hx, hz = k['c'][0], k['c'][1]; return [k['x'] + k.get('cx', 0) - hx, k['x'] + k.get('cx', 0) + hx, k['z'] + k.get('cz', 0) - hz, k['z'] + k.get('cz', 0) + hz]
items = [(k, box(k)) for k in KIT if 'c' in k]; name = lambda k: (k.get('t') or k['m'].split('_')[-1]) + '@%.2f,%.2f/f%d' % (k['x'], k['z'], k['f'])
inroom = lambda k: next((r for r in RM + CO if r['lvl'] == k['f'] and r['x1'] - .01 <= k['x'] <= r['x2'] + .01 and r['z1'] - .01 <= k['z'] <= r['z2'] + .01), None)
for k, b in items:
    r = inroom(k); chk(r is not None, 'in a room: ' + name(k))
    if r: chk(b[0] >= r['x1'] - .03 and b[1] <= r['x2'] + .03 and b[2] >= r['z1'] - .03 and b[3] <= r['z2'] + .03, 'inside %s: %s' % (r['id'], name(k)))
    for d in doors:   # 문이 열리는 자리 (실 안쪽 90도)
        if d['lvl'] == k['f']: z = -ZW if d['n'] else ZW; s = [d['x'] - D['DOOR'] / 2, d['x'] + D['DOOR'] / 2] + sorted((z, z + (-1 if d['n'] else 1) * (D['DOOR'] + .02))); chk(not (b[0] < s[1] - .01 and b[1] > s[0] + .01 and b[2] < s[3] - .01 and b[3] > s[2] + .01), 'door swing %s vs %s' % (d['id'], name(k)))
for i, (a, p) in enumerate(items):
    for c, q in items[i + 1:]:
        if a['f'] == c['f'] and a['c'][2] + a['y'] > c['y'] and c['c'][2] + c['y'] > a['y']: ov = min(p[1], q[1]) - max(p[0], q[0]), min(p[3], q[3]) - max(p[2], q[2]); chair = 'CHR' in a['m'] + c['m'] or 'CHAIR' in a['m'] + c['m']; chk(min(ov) <= (.24 if chair else .012), 'overlap %.2fx%.2f %s | %s' % (*ov, name(a), name(c)))
# 보행: 반지름 .27m 사람이 현관에서 모든 열린 방의 상호작용 자리까지 걸어간다 (5cm 격자)
G = .05; nx, nz = int(2 * IX / G) + 1, int(2 * IZ / G) + 1; RAD = .27; walk = {}
for lvl in (0, 1):
    walls = []
    for r in RM:
        if r['lvl'] != lvl: continue
        q = -1 if r['n'] else 1; gaps = [opn(r)] if r.get('open') else [] if r.get('lock') else [(x - .45, x + .45) for x in r['door']]; a = r['x1'] - P
        for g0, g1 in gaps + [(r['x2'] + P, None)]: walls.append((a, g0, *sorted((q * (ZW - P / 2), q * (ZW + P / 2))))); a = g1
        if r['b'][1] < NB - 1: x = GX[r['b'][1] + 1]; walls.append((x - P / 2, x + P / 2, r['z1'], r['z2']))
    solid = walls + [b for k, b in items if k['f'] == lvl and k['c'][2] > .3 and not k.get('deck')]
    if lvl == 0: solid += [(ST['b'][0], ST['b'][1], ST['zn'], ST['zs'])]
    else: solid += [(ST['x1'], ST['a'][1], ST['zn'], ST['zs'])]
    free = [[-IX + RAD <= -IX + i * G <= IX - RAD and -IZ + RAD <= -IZ + j * G <= IZ - RAD for i in range(nx)] for j in range(nz)]
    for a, b, c, e in solid:
        for j in range(max(0, int((c - RAD + IZ) / G) + 1), min(nz, int((e + RAD + IZ) / G) + 1)):
            for i in range(max(0, int((a - RAD + IX) / G) + 1), min(nx, int((b + RAD + IX) / G) + 1)): free[j][i] = False
    s = (int((0 + IX) / G), int((.2 + IZ) / G)); seen = {s}; st = [s]
    while st:
        i, j = st.pop()
        for a, b in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)):
            if 0 <= a < nx and 0 <= b < nz and free[b][a] and (a, b) not in seen: seen.add((a, b)); st.append((a, b))
    walk[lvl] = seen
    for r in RM:
        if r['lvl'] == lvl and not r.get('lock'): n = sum(1 for i, j in seen if r['x1'] < -IX + i * G < r['x2'] and r['z1'] < -IZ + j * G < r['z2']); chk(n * G * G > .8, 'walkable %s %.1f m2' % (r['id'], n * G * G))
    for k in KIT:
        if k['f'] == lvl and k.get('t'): d = min(math.hypot(-IX + i * G - k['x'], -IZ + j * G - k['z']) for i, j in seen); chk(d < 1.45, 'reach %.2f %s' % (d, name(k)))
for n, a in J['ANCHORS'].items(): d = min(math.hypot(-IX + i * G - a[0], -IZ + j * G - a[1]) for i, j in walk[a[3]]); chk(d < .6, 'evidence %s reach %.2f' % (n, d))
if 'LIGHTS' in J:
    import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import mep_sheets; mep_sheets.check(J, chk, walk, G, inroom)
print('CAD checks ok %d bad %d' % (len(ok), len(bad)))
for b in bad: print('BAD', b)
# ── 내보내기 ──
if not os.environ.get('CHECK'):
    doc = App.newDocument(MID.capitalize()); allp = []
    for k, l in S.items():
        g = doc.addObject('App::DocumentObjectGroup', 'G_' + k)
        for n, s in l: o = doc.addObject('Part::Feature', n); o.Shape = s; g.addObject(o); allp.append(o)
        m = Mesh.Mesh(); [m.addMesh(MeshPart.meshFromShape(Shape=s, LinearDeflection=1, AngularDeflection=.3)) for n, s in l]; m.write(OUT + '/%s.obj' % k)
    for k in KIT:   # 가구 자리 (바닥 투영)
        if k.get('b') or 'c' in k:
            b = box(k) or None
            if b: o = doc.addObject('Part::Feature', 'F_' + k['m'].split('_')[-1]); o.Shape = B(b[0], b[1], k['f'] * FH + k['y'] + .015, k['f'] * FH + k['y'] + k['c'][2], b[2], b[3])
    doc.recompute(); doc.saveAs(OUT + '/%s.FCStd' % MID); Part.export(allp, OUT + '/%s.step' % MID)
    # 2차원 단면 (CAD 솔리드를 실제로 잘라 얻은 선)
    def section(n, h, keys, only=None):
        W = []
        for k in keys:
            for nm, s in S.get(k, []):
                if only and not only(nm): continue
                try: W += [(k, w) for w in s.slice(n, h * 1000)]
                except Exception as e: print('slice', nm, e)
        return W
    plan = {l: section(V(0, 0, 1), l * FH + 1.3, ('EXT', 'CORE', 'STAIR')) for l in (0, 1)}; cutx = section(V(1, 0, 0), ST['a'][0] + .6, ('EXT', 'CORE', 'SLAB', 'PARA', 'STAIR'))
    try:
        import importDXF
        for l in (0, 1): o = doc.addObject('Part::Feature', 'PLAN_%dF' % (l + 1)); o.Shape = Part.makeCompound([w for k, w in plan[l]]); doc.recompute(); importDXF.export([o], OUT + '/%s_plan_%df.dxf' % (MID, l + 1))
        o = doc.addObject('Part::Feature', 'SECTION_A'); o.Shape = Part.makeCompound([w for k, w in cutx]); doc.recompute(); importDXF.export([o], OUT + '/%s_section_a.dxf' % MID); print('dxf ok')
    except Exception as e: print('dxf fail', repr(e))
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt; from matplotlib.patches import Polygon, Arc, Rectangle, FancyBboxPatch; from matplotlib.backends.backend_pdf import PdfPages
    from matplotlib import font_manager as fm; fm.fontManager.addfont('C:/Windows/Fonts/malgun.ttf'); fm.fontManager.addfont('C:/Windows/Fonts/malgunbd.ttf'); plt.rcParams['font.family'] = 'Malgun Gothic'; plt.rcParams['axes.unicode_minus'] = False
    INK, WALL, DIM, FUR = '#1b2a3a', '#2b3b4b', '#8a3b2a', '#5b7486'; TINT = dict(dorm='#f3e7cf', wet='#d9eaf0', ind='#e4e4e0', gen='#eef0ec', dine='#f6ecd2', off='#e9e2f0', read='#e0ecd8', dome='#dfe9d6', proj='#dcdcea')
    def sheet(title, no, scale):
        f = plt.figure(figsize=(16.5, 11.7)); a = f.add_axes([.03, .09, .94, .87]); a.set_aspect('equal'); a.axis('off'); f.add_artist(plt.Rectangle((.012, .017), .976, .966, fill=False, ec=INK, lw=1.6, transform=f.transFigure)); f.add_artist(plt.Rectangle((.012, .017), .976, .055, fill=False, ec=INK, lw=1.0, transform=f.transFigure))
        f.text(.025, .038, MT['title'], fontsize=15, weight='bold', color=INK); f.text(.33, .038, title, fontsize=15, color=INK); f.text(.66, .038, '축척 %s (A3) · 치수 mm · 재건축 2008 설정' % scale, fontsize=10, color=INK); f.text(.93, .036, no, fontsize=20, weight='bold', color=INK); return f, a
    def poly(a, W, ax1, ax2, fc, lw=.8):
        for k, w in W: P_ = [(getattr(q, ax1) / 1000, getattr(q, ax2) / 1000) for q in w.discretize(Deflection=2)]; a.add_patch(Polygon(P_, closed=True, fc=fc.get(k, WALL), ec=INK, lw=lw, zorder=4))
    def dim(a, p, q, t, off=.0, v=False):
        (x1, y1), (x2, y2) = p, q; a.annotate('', p, q, arrowprops=dict(arrowstyle='<->', color=DIM, lw=.8, shrinkA=0, shrinkB=0)); a.text((x1 + x2) / 2 - (.18 if v else 0), (y1 + y2) / 2 + (0 if v else .10), t, color=DIM, fontsize=7.5, ha='center', va='center' if v else 'bottom', rotation=90 if v else 0)
    pdf = PdfPages(OUT + '/%s_설계도면.pdf' % MT['name']); mm = lambda m: '{:,}'.format(int(round(m * 1000)))
    for l in (0, 1):
        f, a = sheet('%d층 평면도' % (l + 1), 'A-10%d' % (l + 1), '1/75')
        for r in RM + CO:
            if r['lvl'] == l: a.add_patch(Rectangle((r['x1'], -r['z2']), r['x2'] - r['x1'], r['z2'] - r['z1'], fc=TINT[r['fin']], ec='none', zorder=1))
        for k in KIT:
            if k['f'] == l and ('c' in k):
                b = box(k); a.add_patch(Rectangle((b[0], -b[3]), b[1] - b[0], b[3] - b[2], fc='#ffffffb0', ec=FUR, lw=.7, zorder=2)); c = 'CHR' in k['m'] or 'CHAIR' in k['m']
                if k['m'].endswith('BUNK'): a.plot([b[0], b[1]], [-b[2], -b[3]], color=FUR, lw=.4, zorder=2)
        poly(a, plan[l], 'x', 'y', dict(EXT='#24323f', CORE='#55656f', STAIR='#c9ced0'))
        for i in range(ST['N']):   # 계단 디딤선
            for (x1, x2), z, on in ((ST['a'], ST['zs'] - i * ST['RUN'], True), (ST['b'], ST['zl'] + i * ST['RUN'], True)): a.plot([x1, x2], [-z, -z], color=INK, lw=.5, zorder=5)
        a.annotate('UP' if not l else 'DN', ((ST['a'][0] + ST['a'][1]) / 2, 1.6 - ST['zs']), ((ST['a'][0] + ST['a'][1]) / 2, -ST['zs']), arrowprops=dict(arrowstyle='->', color=INK, lw=.9), ha='center', fontsize=8, zorder=6)
        for w in WINS:
            if w['l'] != l: continue
            u, h = w['c'] - w['w'] / 2, w['w']; e = {'N': (u, D2 - T), 'S': (u, -D2), 'W': (-W2, -u - h), 'E': (W2 - T, -u - h)}[w['s']]; q = (h, T) if w['s'] in 'NS' else (T, h); a.add_patch(Rectangle(e, *q, fc='#cfe6f2', ec=INK, lw=.8, zorder=5)); (a.plot([e[0], e[0] + q[0]], [e[1] + q[1] / 2] * 2, color=INK, lw=.7, zorder=6) if w['s'] in 'NS' else a.plot([e[0] + q[0] / 2] * 2, [e[1], e[1] + q[1]], color=INK, lw=.7, zorder=6))
        for d in doors:
            if d['lvl'] == l: s = 1 if d['n'] else -1; w = D['DOOR']; x, y = d['x'] - w / 2, s * ZW; a.plot([x, x], [y, y + s * w], color=INK, lw=1.4, zorder=6); a.add_patch(Arc((x, y), 2 * w, 2 * w, theta1=0 if s > 0 else 270, theta2=90 if s > 0 else 360, color=INK, lw=.6, zorder=6))
        for d in EXT:
            if d['l'] == l:
                w = d['w'] / 2
                if d['s'] == 'S': [(a.plot([q * w, q * w], [-D2 + T, -D2 + T + w], color=INK, lw=1.4, zorder=6), a.add_patch(Arc((q * w, -D2 + T), 2 * w, 2 * w, theta1=90 if q > 0 else 0, theta2=180 if q > 0 else 90, color=INK, lw=.6))) for q in (-1, 1)]; a.text(0, -D2 - .35, '▲ 주출입구', ha='center', fontsize=9, color=INK)
                elif d['k'] == 'main': [(a.plot([-W2 + T, -W2 + T + w], [q * w, q * w], color=INK, lw=1.4, zorder=6), a.add_patch(Arc((-W2 + T, q * w), 2 * w, 2 * w, theta1=270 if q > 0 else 0, theta2=360 if q > 0 else 90, color=INK, lw=.6))) for q in (-1, 1)]; a.text(-W2 - .45, 0, '▶ 주출입구', rotation=90, ha='center', va='center', fontsize=9, color=INK)
                else: x = W2 if d['s'] == 'E' else -W2; a.text(x + (.25 if x > 0 else -.25), .0, '비상구', rotation=90, ha='center', va='center', fontsize=8, color='#1a7a40')
        for r in RM:
            if r['lvl'] == l: a.text(r['cx'], -(r['z1'] + r['z2']) / 2 + (.0 if not r.get('stair') else -1.9), '%s\n%.1f㎡%s' % (r['name'], area[r['id']], ' (잠김)' if r.get('lock') else ''), ha='center', va='center', fontsize=9.5, weight='bold', color=INK, zorder=8, bbox=dict(fc='#ffffffcc', ec='none', pad=1.2))
        a.text(4.2 if l else 3.0, 0, '복 도', ha='center', va='center', fontsize=10, color=INK, zorder=8)
        for i, x in enumerate(GX): a.plot([x, x], [-D2 - .9, D2 + 1.1], color='#b06a50', lw=.5, ls=(0, (12, 3, 2, 3)), zorder=0); a.add_patch(plt.Circle((x, D2 + 1.4), .28, fc='w', ec=INK, lw=.9)); a.text(x, D2 + 1.4, str(i + 1), ha='center', va='center', fontsize=9)
        for i in range(NB): dim(a, (GX[i], D2 + .75), (GX[i + 1], D2 + .75), mm(GX[i + 1] - GX[i]))
        dim(a, (-W2, -D2 - 1.0), (W2, -D2 - 1.0), mm(2 * W2)); dim(a, (-W2 - .9, -D2), (-W2 - .9, D2), mm(2 * D2), v=True); dim(a, (W2 + .8, ZW), (W2 + .8, D2 - T), mm(IZ - ZW), v=True); dim(a, (W2 + .8, -ZW), (W2 + .8, ZW), mm(2 * ZW), v=True); dim(a, (W2 + .8, -D2 + T), (W2 + .8, -ZW), mm(IZ - ZW), v=True)
        a.annotate('N', (W2 + 2.1, D2 + .9), (W2 + 2.1, D2 - .6), arrowprops=dict(arrowstyle='-|>', color=INK, lw=1.6), ha='center', fontsize=12, weight='bold'); a.set_xlim(-W2 - 1.9, W2 + 2.9); a.set_ylim(-D2 - 1.7, D2 + 2.0); f.savefig(OUT + '/plan_%df.png' % (l + 1), dpi=110); pdf.savefig(f); plt.close(f)
    f, a = sheet('A-A 단면도 (계단실 · 현관)', 'A-301', '1/75'); poly(a, [(k, w) for k, w in cutx], 'y', 'z', dict(EXT='#24323f', CORE='#55656f', SLAB='#8b979d', PARA='#24323f', STAIR='#aab4b8'))
    a.plot([-D2 - 2, D2 + 2], [0, 0], color=INK, lw=1.6)
    for y, t in ((0, '1층 바닥 ±0'), (CE, '1층 천장 +%s' % mm(CE)), (FH, '2층 바닥 +%s' % mm(FH)), (FH + CE, '2층 천장 +%s' % mm(FH + CE)), (D['H'] + .25, '지붕 +%s' % mm(D['H'] + .25)), (D['H'] + 1, '난간벽 +%s' % mm(D['H'] + 1))): a.plot([D2 + .3, D2 + 1.0], [y, y], color=DIM, lw=.7); a.text(D2 + 1.1, y, t, fontsize=8.5, va='center', color=DIM)
    dim(a, (-D2 - 1.1, 0), (-D2 - 1.1, FH), mm(FH), v=True); dim(a, (-D2 - 1.1, FH), (-D2 - 1.1, 2 * FH), mm(FH), v=True); a.text(-ST['zl'] - 1.2, ST['land'] + .25, '계단참 +%s' % mm(ST['land']), fontsize=8.5, ha='center'); a.text(4.2, .5, '계단 %d단 · 단높이 %d · 디딤 %d' % (2 * ST['N'], ST['RISE'] * 1000, ST['RUN'] * 1000), fontsize=9, ha='center', bbox=dict(fc='w', ec='none'), zorder=9); a.text(-5, 1.2, '현관 · 로비', fontsize=10, ha='center'); a.text(-5, FH + 1.2, '휴게실', fontsize=10, ha='center'); a.text(0, 1.2, '복도', fontsize=10, ha='center'); a.text(0, FH + 1.2, '복도', fontsize=10, ha='center')
    a.set_xlim(-D2 - 2.4, D2 + 4.4); a.set_ylim(-1.2, D['H'] + 2.4); f.savefig(OUT + '/section.png', dpi=110); pdf.savefig(f); plt.close(f)
    f, a = sheet('남측 정면도 · 북측 배면도', 'A-201', '1/100')
    for oy, s, t in ((D['H'] + 3.4, 'S', '남측 정면도'), (0, 'N', '북측 배면도')):
        q = 1 if s == 'S' else -1; a.add_patch(Rectangle((-W2, oy), 2 * W2, D['H'] + 1, fc='#e7e0cf', ec=INK, lw=1.2)); a.add_patch(Rectangle((-W2, oy), 2 * W2, .85, fc='#a9603f', ec=INK, lw=.8)); a.add_patch(Rectangle((-W2, oy + FH - .15), 2 * W2, .3, fc='#2f6e8c', ec=INK, lw=.6)); a.add_patch(Rectangle((-W2 - .1, oy + D['H'] + .15), 2 * W2 + .2, .3, fc='#c9c5ba', ec=INK, lw=.7)); [a.add_patch(Rectangle((x - .15, oy), .3, D['H'] + .15, fc='#d9d2c0', ec=INK, lw=.6)) for x in GX[1:-1]]
        for w in WINS:
            if w['s'] == s: x, y = q * w['c'] - w['w'] / 2, oy + w['l'] * FH + w['y0']; h = w['y1'] - w['y0']; a.add_patch(Rectangle((x, y), w['w'], h, fc='#a9c6d6', ec=INK, lw=1.0, zorder=5)); [a.plot([x + w['w'] * u] * 2, [y, y + h], color='w', lw=1.6, zorder=6) for u in ((.5,) if w['w'] > 1.2 else ())]; w['k'] == 'std' and a.plot([x, x + w['w']], [y + h - .42] * 2, color='w', lw=1.4, zorder=6)
        if s == 'S' and MT.get('main', 'S') == 'S': a.add_patch(Rectangle((-1, oy), 2, 2.4, fc='#7d97a6', ec=INK, lw=1.0, zorder=5)); a.plot([0, 0], [oy, oy + 2.4], color=INK, lw=1, zorder=6); a.add_patch(Rectangle((-2.2, oy + 2.89), 4.4, .22, fc='#d8d4c8', ec=INK, lw=1.0, zorder=7)); [a.add_patch(Rectangle((x - .12, oy), .24, 2.9, fc='#d8d4c8', ec=INK, lw=.8, zorder=7)) for x in (-1.9, 1.9)]; a.text(0, oy + 3.32, MT['sign'], ha='center', va='center', fontsize=11, weight='bold', color='#1f5f78', zorder=8, bbox=dict(fc='#f4f2ea', ec=INK, lw=.6))
        a.text(0, oy - .55, t, ha='center', fontsize=12, weight='bold', color=INK); a.plot([-W2 - 1, W2 + 1], [oy, oy], color=INK, lw=1.8)
    a.set_xlim(-W2 - 2, W2 + 2); a.set_ylim(-1.2, 2 * D['H'] + 5.4); f.savefig(OUT + '/elevation.png', dpi=110); pdf.savefig(f); plt.close(f)
    if 'LIGHTS' in J: import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import mep_sheets; mep_sheets.draw(J, dict(sheet=sheet, poly=poly, plan=plan, pdf=pdf, plt=plt, Rectangle=Rectangle, Polygon=Polygon, Arc=Arc, OUT=OUT, W2=W2, D2=D2, INK=INK, T=T))
    pdf.close(); print('drawings ok', sorted(os.listdir(OUT)))
