# 기숙사 · 학생회관 건물 본체: CAD 솔리드(OBJ) → 창 · 문틀 · 난간 · 걸레받이 · 외벽 디테일 → 가구까지 넣고 AO 굽기 → GLB
#   DORM_JSON=설계.json DORM_CAD=CAD출력폴더 blender -b --factory-startup --python tools/tex/dorm_shell.py -- <출력 폴더> <AO webp> [미리보기 앞이름 또는 -] [noao]
#   좌표: 게임 좌표(x 동 · y 위 · z 남, m)로 쌓고 마지막에 블렌더 좌표(x, -z, y)로 바꾼다. UV0 = 미터 / 타일 길이 (재질은 게임 lib() 코드 이름), UV1 = AO
import bpy, bmesh, json, os, sys, math
from mathutils import Vector, Matrix
A = sys.argv[sys.argv.index('--') + 1:]; OUT, AOF = os.path.abspath(A[0]).replace('\\', '/') + '/', os.path.abspath(A[1]); PREV = A[2] if len(A) > 2 and A[2] != '-' else None; NOAO = 'noao' in A
J = json.load(open(os.environ['DORM_JSON'], encoding='utf8')); CAD = os.environ['DORM_CAD'].rstrip('/') + '/'; ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')) + '/'
D, IX, IZ, ZW, GX, RM, CO, WINS, EXT, H, ST, KIT = (J[k] for k in ('D', 'IX', 'IZ', 'ZW', 'GX', 'ROOMS', 'CORRS', 'WINS', 'EXTDOORS', 'HATCH', 'ST', 'KIT')); T, P, FH, CE, LIN = D['T'], D['P'], D['FH'], D['CEIL'], D['LIN']; W2, D2, HT = D['W'] / 2, D['D'] / 2, D['H']
TILE = dict(F01=2.4, F02=1.8, F04=1.0, F05=2.4, W01=2.2, W01G=2.2, W03=2.2, W04=2.7, W05=1.2, C01=2.4, C03=2.4, C04=2.7, DECO=2.4, TERR=2.4, GRANITE=1.8, SLAB=2.7, ROOF=4.0, BRICK=1.4, PAINT=2.0, CONC=2.7, DARKWOOD=1.6, W06=2.2, W07=2.2, F07=2.4, F08=1.2)
META = J.get('META') or {}; SKIN = {'PIL': 'PAINT', **(META.get('skin') or {})}; BID = META.get('id', 'dorm'); NAME = META.get('file', 'SM_FAC_DORM'); FIN = .20 if META.get('fins') else .07; MS = META.get('main', 'S')   # 건물별 설정 (unionPlan.js META) · MS = 현관이 난 벽
HO = META.get('hole'); chi = lambda r: r.get('ceil') or CE; opn = lambda r: r.get('gap') or (r['x1'] + .12, r['x2'] - .12)   # 지붕 구멍 · 방 천장 높이 · 개방 폭
rid = {r['id']: r for r in RM}; FACES = []   # (part:재질, 점들, uv 또는 None, AO 여부)
def uvw(pts, m):
    n = Vector((0, 0, 0)); o = Vector(pts[0])
    for i in range(1, len(pts) - 1): n += (Vector(pts[i]) - o).cross(Vector(pts[i + 1]) - o)
    a = [abs(c) for c in n]; k = a.index(max(a)); t = TILE.get(m, 1.0)
    return [((q[0] / t, -q[2] / t) if k == 1 else (-math.copysign(1, n[0]) * q[2] / t, q[1] / t) if k == 0 else (math.copysign(1, n[2]) * q[0] / t, q[1] / t)) for q in pts]
def face(m, pts, uv=None, ao=False):
    if m[:3] == 'ex:': m = 'ex:' + SKIN.get(m[3:], m[3:])
    FACES.append((m, [tuple(p) for p in pts], uv or uvw(pts, m.split(':')[1]), ao))
def box(m, x1, x2, y1, y2, z1, z2, skip='', ao=False):   # skip: W E D U N S
    x1, x2 = sorted((x1, x2)); y1, y2 = sorted((y1, y2)); z1, z2 = sorted((z1, z2))
    for k, q in dict(W=((x1, y1, z1), (x1, y1, z2), (x1, y2, z2), (x1, y2, z1)), E=((x2, y1, z2), (x2, y1, z1), (x2, y2, z1), (x2, y2, z2)), D=((x1, y1, z1), (x2, y1, z1), (x2, y1, z2), (x1, y1, z2)), U=((x1, y2, z2), (x2, y2, z2), (x2, y2, z1), (x1, y2, z1)), N=((x2, y1, z1), (x1, y1, z1), (x1, y2, z1), (x2, y2, z1)), S=((x1, y1, z2), (x2, y1, z2), (x2, y2, z2), (x1, y2, z2))).items():
        if k not in skip: face(m, q, None, ao)
def beam(m, p, q, w, h):   # p → q 막대 (w 가로, h 세로)
    p, q = Vector(p), Vector(q); d = (q - p).normalized(); s = d.cross(Vector((0, 1, 0))); s = s.normalized() if s.length > 1e-4 else Vector((1, 0, 0)); u = s.cross(d); c = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; a = [p + s * w / 2 * i + u * h / 2 * j for i, j in c]; b = [q + s * w / 2 * i + u * h / 2 * j for i, j in c]
    for i in range(4): k = (i + 1) % 4; face(m, (a[i], b[i], b[k], a[k]) if True else 0)
    face(m, a); face(m, b[::-1])
def side(s, u, y, n): return (u, y, -D2 - n) if s == 'N' else (u, y, D2 + n) if s == 'S' else (W2 + n, y, u) if s == 'E' else (-W2 - n, y, u)
def wbox(m, s, u1, u2, y1, y2, n1, n2, skip='', ao=False): a, b = side(s, u1, y1, n1), side(s, u2, y2, n2); box(m, a[0], b[0], a[1], b[1], a[2], b[2], skip, ao)
def wquad(m, s, u1, u2, y1, y2, n, out=True, uv=None):
    q = [side(s, u1, y1, n), side(s, u2, y1, n), side(s, u2, y2, n), side(s, u1, y2, n)]; flip = (s in 'NE') == out
    if flip: q = [q[1], q[0], q[3], q[2]]
    face(m, q, uv)
# ── 1. CAD 솔리드 읽기 (면 합치기 → 보이지 않는 면 버리기) ──
def cad(name):
    V, F = [], []
    for l in open(CAD + name + '.obj'):
        if l.startswith('v '): x, y, z = map(float, l.split()[1:4]); V.append((x / 1000, z / 1000, -y / 1000))
        elif l.startswith('f '): F.append([int(t.split('/')[0]) - 1 for t in l.split()[1:]])
    bm = bmesh.new(); vs = [bm.verts.new(v) for v in V]
    for f in F:
        try: bm.faces.new([vs[i] for i in f])
        except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=.0002); bmesh.ops.dissolve_limit(bm, angle_limit=.01, verts=bm.verts[:], edges=bm.edges[:]); bm.normal_update(); return bm
def polys(bm): bm.normal_update(); return [([tuple(v.co) for v in f.verts], tuple(f.normal), tuple(f.calc_center_median())) for f in bm.faces]
def bisect(bm, co, no, geom=None): bmesh.ops.bisect_plane(bm, geom=geom or (bm.verts[:] + bm.edges[:] + bm.faces[:]), dist=1e-5, plane_co=co, plane_no=no)
span = lambda p, i: max(q[i] for q in p) - min(q[i] for q in p)
near = lambda a, b, e=.002: abs(a - b) < e
for p, n, c in polys(cad('EXT')):
    out = near(abs(c[0]), W2) and abs(n[0]) > .9 or near(abs(c[2]), D2) and abs(n[2]) > .9; k = max(range(3), key=lambda i: abs(n[i])); rev = min(span(p, i) for i in range(3) if i != k) <= T + .01 and .01 < c[1] < HT - .01
    if out or rev: face('ex:PAINT' if out or NAME == 'SM_FAC_DORM' else 'in:W01', p, None, True)   # 벽돌 건물의 창 옆 벽 두께는 회벽 마감
for p, n, c in polys(cad('CORE')):
    k = max(range(3), key=lambda i: abs(n[i])); y = c[1] % FH
    if min(span(p, i) for i in range(3) if i != k) <= P + .01 and .01 < y < CE - .01: face('in:W01', p, None, True)
gen = [r for r in RM + CO if r['fin'] == 'gen' or r['id'] in META.get('wains', ['lng'])]; hl = ST['hole']
slope = lambda z: 1.15 if z > ST['zs'] else 1.15 + min(1.8, (ST['zs'] - z) / ST['RUN'] * ST['RISE'])
slopb = lambda z: 4.75 if z > ST['zs'] else 2.95 + max(0, (z - ST['zl']) / ST['RUN'] * ST['RISE'])
def in_room(r, c, e=.03): return r['x1'] - e < c[0] < r['x2'] + e and r['z1'] - e < c[2] < r['z2'] + e
def lower(c):   # 복도 · 로비 · 계단실: 아래 1.15m 는 연녹색 도장 (계단실은 계단 기울기를 따라)
    s0 = rid['st0']
    if in_room(s0, c, .001) and c[2] < ST['zs']: return c[1] < (slope(c[2]) if c[0] < 0 else slopb(c[2])) if abs(c[0]) > s0['x2'] - .05 else c[1] < 2.95
    return any(r['lvl'] == int(c[1] // FH) and in_room(r, c) for r in gen) and c[1] % FH < 1.15
def liner_hidden(p, n, c):   # 벽 속을 보는 면
    y = c[1]
    for r in RM + CO:
        if r.get('stairTop') or r.get('lock') or not in_room(r, c, .001): continue
        if not (r['lvl'] * FH - .01 <= y <= (r['lvl'] * FH + chi(r) + .01 if not r.get('stair') else 9)): continue
        if n[0] > .9 and near(c[0], r['x2']) or n[0] < -.9 and near(c[0], r['x1']) or n[2] > .9 and near(c[2], r['z2']) or n[2] < -.9 and near(c[2], r['z1']): return True
        if abs(n[1]) > .9 and (near(y % FH, 0, .02) or near(y % FH, CE, .02) or near(y, r['lvl'] * FH + chi(r), .02)): return True
    return False
for m in [q for q in ('W01', 'W03', 'W04', 'W05', 'W06', 'W07') if os.path.exists(CAD + q + '.obj')]:
    bm = cad(m)
    if m == 'W01':
        for y in (1.15, FH + 1.15): bisect(bm, (0, y, 0), (0, 1, 0))
        q = lambda x: [f for f in bm.faces if near(f.calc_center_median()[0], x * (rid['st0']['x2'] - LIN), .004) and abs(f.normal[0]) > .9 and f.calc_center_median()[2] < -ZW]
        for sx in (-1, 1):
            for co, no in (((0, 0, ST['zs']), (0, 0, 1)), ((0, 0, ST['zl']), (0, 0, 1)), ((0, 2.95, 0), (0, 1, 0)), ((0, 1.15 if sx < 0 else 4.75, ST['zs']), (0, ST['RUN'], ST['RISE'] * (1 if sx < 0 else -1)))):
                bm.normal_update(); fs = q(sx); g = list({e for f in fs for e in list(f.verts) + list(f.edges)}) + fs; bisect(bm, co, no, g)
        fs = [f for f in bm.faces if abs(f.normal[2]) > .9 and f.calc_center_median()[2] < -IZ + .03 and abs(f.calc_center_median()[0]) < 1.6]; bisect(bm, (0, 2.95, 0), (0, 1, 0), list({e for f in fs for e in list(f.verts) + list(f.edges)}) + fs)
    for p, n, c in polys(bm):
        if not liner_hidden(p, n, c): face('in:' + ('W01G' if m == 'W01' and lower(c) else m), p, None, True)
for m in [q for q in ('TERR', 'F02', 'F04', 'F05', 'DECO', 'F07', 'F08') if os.path.exists(CAD + q + '.obj')]: [face('in:' + m, p, None, True) for p, n, c in polys(cad(m)) if n[1] > .9]
for m in [q for q in ('C01', 'C03', 'C04') if os.path.exists(CAD + q + '.obj')]: [face('in:' + m, p, None, True) for p, n, c in polys(cad(m)) if n[1] < -.9]
[face('in:GRANITE', p) for p, n, c in polys(cad('GRANITE')) if n[1] > .9]; [face('in:TERR', p, None, True) for p, n, c in polys(cad('STAIR')) if not (c[1] > FH - .001 and n[1] > .9 and c[2] > ST['zs'] - .05 or n[2] > .9 and near(c[2], ST['zl']) and span(p, 0) > 2 or n[1] > .9 and near(c[1], 1.8) and span(p, 2) < .3)]; face('in:TERR', ((ST['a'][1], 1.62, ST['zl']), (ST['b'][0], 1.62, ST['zl']), (ST['b'][0], 1.8, ST['zl']), (ST['a'][1], 1.8, ST['zl'])))
[face('ex:CONC', p, None, True) for p, n, c in polys(cad('PARA')) if n[1] > -.5]
# ── 2. 창 ──
IN_ = -(T + LIN)
for w in WINS:
    s, k = w['s'], w['k']; y0, y1 = w['l'] * FH + w['y0'], w['l'] * FH + w['y1']; a, b = w['c'] - w['w'] / 2, w['c'] + w['w'] / 2; lock = any(r.get('lock') and r['lvl'] == w['l'] and s in 'NS' and r['n'] == (s == 'N') and r['x1'] < w['c'] < r['x2'] for r in RM); m = 'ex:SASH'
    for q in ((a, a + .05, y0, y1), (b - .05, b, y0, y1), (a + .05, b - .05, y0, y0 + .05), (a + .05, b - .05, y1 - .05, y1)): wbox(m, s, *q, -.15, -.035)
    fr = k in ('high', 'strip'); top = y1 - .42 if k == 'std' else y1 - .05
    if k == 'strip': [wbox(m, s, a + .05, b - .05, y - .022, y + .022, -.12, -.06) for y in [y0 + .7 * i for i in range(1, 4)]]; wbox(m, s, w['c'] - .02, w['c'] + .02, y0 + .05, y1 - .05, -.115, -.065)
    else:
        if k == 'std': wbox(m, s, a + .05, b - .05, top - .025, top + .025, -.13, -.05)
        yb, yt, c = y0 + .05, top - (.025 if k == 'std' else 0), w['c']
        for u1, u2, n in ((a + .05, c + .02, -.075), (c - .02, b - .05, -.115)): [wbox(m, s, *q, n - .012, n + .012) for q in ((u1, u1 + .038, yb, yt), (u2 - .038, u2, yb, yt), (u1 + .038, u2 - .038, yb, yb + .045), (u1 + .038, u2 - .038, yt - .038, yt))]
        wbox('ex:CHROME', s, c - .012, c + .004, (yb + yt) / 2 - .035, (yb + yt) / 2 + .035, -.142, -.127)
    wquad('ex:' + ('GFO' if fr else 'GLO'), s, a + .04, b - .04, y0 + .04, y1 - .04, -.09)
    if not lock: wquad('in:' + ('GFI' if fr else 'GLI'), s, a + .04, b - .04, y0 + .04, y1 - .04, -.10, False)
    wbox('ex:TRIM', s, a - .08, b + .08, y0 - .055, y0, -.035, .09)
    if not lock:
        wbox('in:TRIM', s, a - .06, b + .06, y0 - .035, y0 + .004, IN_ - .055, -.15); [wbox('in:TRIM', s, *q, IN_ - .012, IN_ + .004) for q in ((a - .055, a, y0, y1 + .055), (b, b + .055, y0, y1 + .055), (a, b, y1, y1 + .055))]
    if w['l'] == 0 and k != 'strip' and w['y0'] > .8:   # 1층 방범창 (낮은 넓은 창은 없음)
        n_ = round(w['w'] / .125); [wbox('ex:GRILLE', s, a + (b - a) * i / n_ - .007, a + (b - a) * i / n_ + .007, y0 + .01, y1 + .03, .055, .069) for i in range(n_ + 1)]; [wbox('ex:GRILLE', s, a - .06, b + .06, y - .014, y + .014, .069, .075) for y in ([y0 + .06, (y0 + y1) / 2, y1 - .04] if k == 'std' else [y0 + .06, y1 - .04])]; [wbox('ex:GRILLE', s, u - .012, u + .012, y - .012, y + .012, 0, .069) for u in (a - .05, b + .05) for y in (y0 + .06, y1 - .04)]
    lo = w['l'] == 0; yt, yb = y0 - .06, .3 if lo else y0 - .75
    if META.get('fins') and w['l'] and k == 'std': wbox('ex:CONC', s, a - .10, b + .10, y1 + .10, y1 + .18, 0, .42, '', True)   # 2층 창 위 처마
    if k != 'strip' and yt - yb > .1: L = w['w'] + .1; wquad('ex:STREAK', s, a - .05, b + .05, yb, yt, .041 if lo and y0 < 1 else .004, True, [(0 + w['c'] % 1, 0), (L / 1.6 + w['c'] % 1, 0), (L / 1.6 + w['c'] % 1, 1), (w['c'] % 1, 1)])
# ── 3. 외벽 디테일 ──
gaps = {s: [(d['c'] - d['w'] / 2 - .10, d['c'] + d['w'] / 2 + .10, d['l'] * FH, d['l'] * FH + d['h']) for d in EXT if d['s'] == s] for s in 'NSEW'}
def ring(m, y1, y2, o, cuts=None, ao=False):   # 건물 둘레 띠
    for s, L in (('N', W2), ('S', W2), ('E', D2), ('W', D2)):
        c = sorted([g[:2] for g in gaps[s] if g[2] < y2 and g[3] > y1] + [q[1:] for q in (cuts or []) if q[0] == s]); e = L + (o if s in 'NS' else 0); a = -e
        for g0, g1 in c + [(e, None)]:
            if g0 - a > .01: wbox(m, s, a, g0, y1, y2, 0, o, '', ao)
            a = g1
low = [(w['s'], w['c'] - w['w'] / 2 - .08, w['c'] + w['w'] / 2 + .08, w['y0'] - .055) for w in WINS if w['l'] == 0 and w['y0'] < .85]; sw_ = next(w['w'] / 2 + .12 for w in WINS if w['k'] == 'strip')   # 낮은 창 자리는 징두리를 턱 밑에서 끊는다
[wbox('ex:BRICK', q, a, b, .28, y, 0, .032, '', True) for q, a, b, y in low]; low3 = [q[:3] for q in low]
ring('ex:GRANITE', 0, .28, .05); ring('ex:BRICK', .28, .85, .032, low3, True); ring('ex:TRIM', .85, .885, .045, low3); ring('ex:BAND', 3.45, 3.75, .045, [('N', -sw_, sw_)]); ring('ex:CONC', 7.02, 7.32, .10, None, True); ring('ex:CONC', 6.94, 7.02, .05)
for s, L in (('N', W2), ('S', W2), ('E', D2), ('W', D2)):   # 밑동 흙때
    a = -L - .03; c = [g[:2] for g in gaps[s] if g[2] < 1] + [q[1:] for q in low3 if q[0] == s]
    for g0, g1 in sorted(c) + [(L + .03, None)]: wquad('ex:GRIME', s, a, g0, .29, .85, .036, True, [(a / 2, 0), (g0 / 2, 0), (g0 / 2, 1), (a / 2, 1)]); a = g1
for s in 'NS': [wbox('ex:PIL', s, x - .15, x + .15, .885, 6.94, 0, FIN if s == 'S' else .07, 'D', True) for x in [(-W2 + .15)] + GX[1:-1] + [W2 - .15] if not (s == 'S' and MS == 'S' and abs(x) < 2.3)];
[wbox('ex:PIL', 'S', x - .15, x + .15, 3.2, 6.94, 0, FIN, '', True) for x in GX[1:-1] if MS == 'S' and abs(x) < 2.3]; [wbox('ex:PIL', s, z - .15, z + .15, .885, 6.94, 0, .07, 'D', True) for s in 'EW' for z in (-D2 + .15, D2 - .15)]
for s, L in (('N', W2), ('S', W2), ('E', D2), ('W', D2)): wbox('ex:ALU', s, -L - .1, L + .1, HT + 1.0, HT + 1.05, -.17, .10)
RT = HT + .25; rw, rd = W2 - .14, D2 - .14; HO or face('ex:ROOF', ((-rw, RT + .004, rd), (rw, RT + .004, rd), (rw, RT + .004, -rd), (-rw, RT + .004, -rd)), None, True); [box('ex:ROOF', *q) for q in ((-rw, rw, RT, RT + .3, -rd, -rd + .014), (-rw, rw, RT, RT + .3, rd - .014, rd), (-rw, -rw + .014, RT, RT + .3, -rd, rd), (rw - .014, rw, RT, RT + .3, -rd, rd))]
def holed(m, x1, x2, z1, z2, y, up, n=48):   # 원형 구멍이 뚫린 네모판 (구멍 둘레 점 → 테두리로 부챗살)
    cx, cz, r = HO['x'], HO['z'], HO['r']; A_ = sorted([2 * math.pi * i / n for i in range(n)] + [math.atan2(b - cz, a - cx) % (2 * math.pi) for a in (x1, x2) for b in (z1, z2)])
    def rim(a): c, s = math.cos(a), math.sin(a); t = min(((x2 if c > 0 else x1) - cx) / c if abs(c) > 1e-9 else 1e9, ((z2 if s > 0 else z1) - cz) / s if abs(s) > 1e-9 else 1e9); return (cx + c * t, y, cz + s * t)
    for a, b in zip(A_, A_[1:] + [A_[0] + 2 * math.pi]):
        if b - a > 1e-6: q = [(cx + r * math.cos(a), y, cz + r * math.sin(a)), rim(a), rim(b), (cx + r * math.cos(b), y, cz + r * math.sin(b))]; face(m, q[::-1] if up else q, None, True)
if HO:   # 천문 돔: 구멍 뚫린 지붕 · 노출 슬래브 밑면 · 구멍 옆면 (돔 받침 고리는 가구 모델)
    d_ = rid['dome']; holed('ex:ROOF', -rw, rw, -rd, rd, RT + .004, True); holed('in:C04', d_['x1'], d_['x2'], d_['z1'], d_['z2'], HT, False)
    for i in range(48): a, b = 2 * math.pi * i / 48, 2 * math.pi * (i + 1) / 48; p = lambda t, y: (HO['x'] + HO['r'] * math.cos(t), y, HO['z'] + HO['r'] * math.sin(t)); face('in:W06', (p(a, HT), p(a, RT + .01), p(b, RT + .01), p(b, HT))[::-1], None, True)
    [box('ex:CONC', *q, 'UD') for q in ((-W2, W2, HT, RT, -D2, -D2 + .1), (-W2, W2, HT, RT, D2 - .1, D2), (-W2, -W2 + .1, HT, RT, -D2, D2), (W2 - .1, W2, HT, RT, -D2, D2))]
def cyl(m, x, z, y1, y2, r, n=10):
    c = [(x + r * math.cos(i * 2 * math.pi / n), z + r * math.sin(i * 2 * math.pi / n)) for i in range(n)]; [face(m, ((c[i][0], y1, c[i][1]), (c[i][0], y2, c[i][1]), (c[(i + 1) % n][0], y2, c[(i + 1) % n][1]), (c[(i + 1) % n][0], y1, c[(i + 1) % n][1]))) for i in range(n)]; face(m, [(q[0], y2, q[1]) for q in c[::-1]])
for a in (-1, 1):   # 선홈통
    for z in (.55 - D2, D2 - .55): x = a * (W2 + .10); cyl('ex:PVC', x, z, .12, 6.80, .05); box('ex:PVC', x - .09, x + .09, 6.72, 6.94, z - .09, z + .09); box('ex:PVC', x - .055, x + .055 + a * .10, .03, .13, z - .055, z + .055); [box('ex:FRAME', x - .065, x + .065, y, y + .03, z - .065, z + .065) for y in (1.2, 3.0, 5.2)]
# 현관: 캐노피 · 기둥 · 포치 · 문틀
wbox('ex:CONC', MS, -2.2, 2.2, 2.89, 3.11, 0, 2.6, '', True); wbox('ex:ALU', MS, -2.24, 2.24, 3.11, 3.15, 0, 2.64); wbox('ex:TRIM', MS, -2.1, 2.1, 2.87, 2.89, .02, 2.5, 'U')
for a in (-1, 1): wbox('ex:PIL', MS, a * 1.9 - .13, a * 1.9 + .13, .03, 2.89, 2.13, 2.39, 'UD', True); wbox('ex:GRANITE', MS, a * 1.9 - .16, a * 1.9 + .16, .03, .33, 2.10, 2.42, 'D')
wbox('ex:GRANITE', MS, -2.3, 2.3, -.02, .03, 0, 2.7, 'D', True); wbox('ex:RUBBER', MS, -.8, .8, .03, .042, .35, 1.25, 'D')
hg, eh = D['ENT'] / 2, D['ENTH']
for s, c, w, h, l, m in [(d['s'], d['c'], d['w'], d['h'], d['l'], d['k']) for d in EXT]:
    y = l * FH; mm = 'ex:' + ('SASH' if m == 'main' else 'FRAME'); a, b = c - w / 2, c + w / 2
    for q in ((a, a + .05, y, y + h), (b - .05, b, y, y + h), (a + .05, b - .05, y + h - .05, y + h)): wbox(mm, s, *q, IN_ - .012, .02)
    for q in ((a - .06, a, y, y + h + .06), (b, b + .06, y, y + h + .06), (a, b, y + h, y + h + .06)): wbox(mm, s, *q, 0, .024); wbox(mm, s, *q, IN_ - .012, IN_ + .003)
    wbox('ex:GRANITE', s, a, b, y - .01, y + .014, IN_, .02)
    if m == 'main': wbox(mm, s, a + .05, b - .05, y + 2.10, y + 2.15, -.16, -.08); wquad('ex:GLO', s, a + .05, b - .05, y + 2.15, y + h - .05, -.11); wquad('in:GLI', s, a + .05, b - .05, y + 2.15, y + h - .05, -.13, False)
    else: wbox('ex:CONC', s, a - .3, b + .3, y + h + .22, y + h + .32, 0, .85, '', True); wbox('ex:HOUSING', s, c - .10, c + .10, y + h + .10, y + h + .18, 0, .10)
[wbox('ex:CONC', d['s'], -.75, .75, -.02, .02, 0, 1.1, 'D', True) for d in EXT if d['k'] == 'fire' and d['l'] == 0]
# ── 4. 실내 디테일: 문틀 · 걸레받이 · 천장 몰딩 ──
rail = lambda r: ('DARKWOOD' if r.get('leaf') in (None, 'D') else 'FRAME')
for r in RM:
    y = r['lvl'] * FH; q = -1 if r['n'] else 1
    for x in r.get('door', []):
        m = 'in:' + rail(r); z1, z2 = q * (ZW - P / 2 - LIN), q * (ZW + P / 2 + LIN); a, b = x - .45, x + .45
        for u in ((a, a + .03, y, y + 2.10), (b - .03, b, y, y + 2.10), (a + .03, b - .03, y + 2.065, y + 2.10)): box(m, *u, z1, z2)
        for z, o in ((z1, -q), (z2, q)): [box(m, *u, z, z + o * .014) for u in ((a - .06, a + .001, y, y + 2.16), (b - .001, b + .06, y, y + 2.16), (a, b, y + 2.099, y + 2.16))]
        if r.get('lock'): z = q * (ZW + .05); p = [(a, y, z), (b, y, z), (b, y + 2.1, z), (a, y + 2.1, z)]; face('in:BLACK', p if q < 0 else [p[1], p[0], p[3], p[2]])
def segs(a, b, cut):
    out = []
    for g0, g1 in sorted(cut) + [(b, None)]:
        if g0 - a > .03: out.append((a, g0))
        a = g1
    return out
for r in RM + CO:
    if r.get('lock'): continue
    y = r['lvl'] * FH; x1, x2, z1, z2 = r['x1'] + LIN, r['x2'] - LIN, r['z1'] + LIN, r['z2'] - LIN; cor = r['id'].startswith('corr'); C = dict(N=[], S=[], E=[], W=[])
    for o in RM:
        if o['lvl'] != r['lvl'] or not (cor or o is r): continue
        g = [tuple(opn(o))] if o.get('open') else [(x - .51, x + .51) for x in o['door']]; C[('N' if o['n'] else 'S') if cor else ('S' if o['n'] else 'N')] += g
    for d in EXT:
        if d['l'] == r['lvl'] and (cor if d['s'] in 'EW' else r.get('lobby') and d['s'] == 'S'): C[d['s']].append((d['c'] - d['w'] / 2 - .07, d['c'] + d['w'] / 2 + .07))
    za = ST['zs'] + .02 if r.get('stair') or r.get('stairTop') else z1
    for m, h1, h2, t, cut in (('in:SKIRT', .012, .11, .012, C), ('in:TRIM', CE - .035, CE, .028, None)):
        if r['fin'] in ('wet', 'ind') and m == 'in:SKIRT' or r['fin'] == 'ind' or r.get('ceil') and m == 'in:TRIM': continue
        c = cut or dict(N=[], S=[], E=[], W=[]); sk = 'U' if m == 'in:TRIM' else 'D'
        if za == z1: [box(m, a, b, y + h1, y + h2, z1, z1 + t, sk + 'N') for a, b in segs(x1, x2, c['N'])]
        [box(m, a, b, y + h1, y + h2, z2 - t, z2, sk + 'S') for a, b in segs(x1, x2, c['S'])]; [box(m, x1, x1 + t, y + h1, y + h2, a, b, sk + 'W') for a, b in segs(za, z2, c['W'])]; [box(m, x2 - t, x2, y + h1, y + h2, a, b, sk + 'E') for a, b in segs(za, z2, c['E'])]
# 사감실 안내 창: 틀 · 선반 · 유리(반 열림)
hx, a, b, y0, y1 = (H['x'], H['z1'], H['z2'], H['y0'], H['y1']) if H else (0, 0, 1, 0, 1); n0_ = len(FACES); t = P / 2 + LIN + .012
for q in ((y0, y1, a, a + .04), (y0, y1, b - .04, b), (y0, y0 + .04, a, b), (y1 - .04, y1, a, b)): box('in:SASH', hx - t, hx + t, *q)
box('in:DARKWOOD', hx - t - .20, hx + t + .03, y0 - .035, y0 + .003, a - .08, b + .08); m_ = (a + b) / 2
for z1_, z2_, x in ((a + .04, m_ + .02, -.02), (a + .20, m_ + .18, .02)):
    [box('in:SASH', hx + x - .01, hx + x + .01, *q) for q in ((y0 + .04, y1 - .04, z1_, z1_ + .03), (y0 + .04, y1 - .04, z2_ - .03, z2_), (y0 + .04, y0 + .07, z1_, z2_), (y1 - .07, y1 - .04, z1_, z2_))]; p = [(hx + x, y0 + .05, z2_), (hx + x, y0 + .05, z1_), (hx + x, y1 - .05, z1_), (hx + x, y1 - .05, z2_)]; face('in:GLI', p); face('in:GLI', [p[1], p[0], p[3], p[2]])
if not H: del FACES[n0_:]   # 안내 창이 없는 건물
# 로비 기둥 · 보, 부엌 벽타일, 복도 전선관
n0_ = len(FACES); c_ = META.get('col') or dict(x=GX[3], z=3.90); cx, cz = c_['x'], c_['z']; t_ = META['tile'] if 'tile' in META else dict(x=-IX + LIN, z1=1.95, z2=5.62, y1=.80, y2=1.64, s='W')
for m, y1_, y2_ in (('W01', 1.15, CE - .24), ('W01G', .01, 1.15)): box('in:' + m, cx - .15, cx + .15, y1_, y2_, cz - .15, cz + .15, 'UD', True)
box('in:SKIRT', cx - .162, cx + .162, .012, .11, cz - .162, cz + .162, 'D'); box('in:W01', cx - .15, cx + .15, CE - .24, CE + .01, ZW + P / 2 + LIN, IZ - LIN, 'UNS', True)
if 'col' in META and not META['col']: del FACES[n0_:]   # 기둥 없는 로비
t_ and box('in:W05', t_['x'], t_['x'] + (.008 if t_['s'] == 'W' else -.008), t_['y1'], t_['y2'], t_['z1'], t_['z2'], t_['s'] + 'D', True)
for q in META.get('boxes') or []: box(*q[:7], q[7] if len(q) > 7 else '', True)   # 무대 · 배관 샤프트 · 흡음판 …
for l in (0, 1): box('in:PVC', -IX + .1, IX - .1, l * FH + CE - .075, l * FH + CE - .045, ZW - P / 2 - LIN - .03, ZW - P / 2 - LIN, 'S')
# ── 5. 계단: 논슬립 · 난간 · 계단 밑 창고 벽 ──
a0, a1 = ST['a']; b0, b1 = ST['b']; zs, zl, RI, RU = ST['zs'], ST['zl'], ST['RISE'], ST['RUN']
for i in range(ST['N']):
    ya, yb = (i + 1) * RI, 1.8 + (i + 1) * RI; za, zb = zs - i * RU, zl + i * RU; box('in:RUBBER', a0 + .06, a1 - .06, ya, ya + .005, za - .055, za - .012, 'D'); box('in:RUBBER', b0 + .06, b1 - .06, yb, yb + .005, zb + .012, zb + .055, 'D')
xa, xb = a1 - .05, b0 + .05; ra, rb = (lambda z: (zs - z) / RU * RI + RI + .84), (lambda z: 1.8 + (z - zl) / RU * RI + RI + .84)
beam('in:DARKWOOD', (xa, ra(zs + .02), zs + .02), (xa, ra(zl), zl), .055, .05); beam('in:DARKWOOD', (xa, ra(zl), zl - .02), (xb, rb(zl), zl - .02), .05, .055); beam('in:DARKWOOD', (xb, rb(zl), zl), (xb, rb(zs), zs), .055, .05); beam('in:DARKWOOD', (xb, FH + 1.05, zs + .02), (xb, rb(zs) - .02, zs), .05, .05)
for f, x, r in ((0, xa, ra), (1, xb, rb)):
    for i in range(ST['N'] * 2 - 1): z = (zs - (i + .5) * RU / 2) if not f else zl + (i + .5) * RU / 2; j = i // 2; yb = (0 if not f else 1.8) + (j + 1) * RI; box('in:STEEL', x - .008, x + .008, yb, r(z) - .02, z - .008, z + .008, 'UD')
    beam('in:STEEL', (x, r(zs if not f else zl) - .72, zs if not f else zl), (x, r(zl if not f else zs) - .72, zl if not f else zs), .012, .03)
[box('in:STEEL', x - .025, x + .025, y1_, y2_, z - .025, z + .025, 'D') for x, y1_, y2_, z in ((xa, 0, ra(zs) + .03, zs + .04), (xa, 1.8, ra(zl) + .02, zl - .03), (xb, 1.8, rb(zl) + .02, zl - .03), (xb, FH, FH + 1.09, zs + .04))]
beam('in:DARKWOOD', (a0 + LIN, FH + 1.05, zs + .04), (xb, FH + 1.05, zs + .04), .055, .05); beam('in:STEEL', (a0 + LIN, FH + .10, zs + .04), (xb, FH + .10, zs + .04), .012, .03); n_ = 14; [box('in:STEEL', x - .008, x + .008, FH + .10, FH + 1.03, zs + .032, zs + .048, 'UD') for x in [a0 + .06 + i * (xb - a0 - .1) / n_ for i in range(n_ + 1)]]
for x, r, z1_, z2_ in ((a0 + LIN + .05, ra, zs, zl), (b1 - LIN - .05, rb, zl, zs)): beam('in:DARKWOOD', (x, r(z1_), z1_), (x, r(z2_), z2_), .04, .04); [box('in:STEEL', x - .055 if x < 0 else x, x if x < 0 else x + .055, r(z) - .035, r(z) - .015, z - .01, z + .01) for z in (z1_ + (z2_ - z1_) * .1, (z1_ + z2_) / 2, z1_ + (z2_ - z1_) * .9)]
box('in:W01G', a1, b1, .01, 1.15, zs, zs + .06, 'UD', True); box('in:W01', a1, b1, 1.15, CE, zs, zs + .06, 'UD', True); box('in:W01', a0, b1, CE - .02, FH, zs - .012, zs + .012, 'U', True); box('in:SKIRT', a1, b1, .012, .11, zs + .06, zs + .072, 'DN')
face('in:W01', ((b0, 0, zl), (b0, 0, zs), (b0, 3.25, zs), (b0, 1.66, zl)), None, True); face('in:W01', ((a1, 0, zl), (b0, 0, zl), (b0, 1.65, zl), (a1, 1.65, zl))); face('in:W01', ((a1, 0, zs), (a1, 0, zl), (a1, 1.58, zl), (a1, .02, zs - .25)))
cx_ = (b0 + b1) / 2; box('in:FRAME', cx_ - .42, cx_ + .42, .01, 1.80, zs + .06, zs + .078, 'DN'); box('in:GREENSTEEL', cx_ - .38, cx_ + .38, .02, 1.76, zs + .078, zs + .096, 'DN'); box('in:CHROME', cx_ + .28, cx_ + .33, .92, .98, zs + .096, zs + .135); [box('in:FRAME', cx_ - .28, cx_ + .28, .20 + k * .03, .212 + k * .03, zs + .096, zs + .102) for k in range(6)]
# ── 6. 블렌더 메시 ──
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(); sc = bpy.context.scene
MC = dict(TERR=(.42, .41, .38), F02=(.42, .24, .13), F04=(.6, .62, .6), F05=(.4, .43, .41), DECO=(.5, .47, .4), W01=(.72, .69, .6), W01G=(.36, .5, .40), W03=(.7, .62, .5), W04=(.6, .62, .6), W05=(.78, .8, .79), C01=(.75, .74, .71), C03=(.75, .77, .75), C04=(.45, .46, .45), PAINT=(.66, .6, .48), BRICK=(.36, .14, .08), BAND=(.03, .15, .24), ROOF=(.1, .3, .18), DARKWOOD=(.2, .1, .05), SKIRT=(.08, .13, .11), GLO=(.03, .06, .09), GFO=(.3, .38, .4), CURTAIN=(.5, .42, .3), VELVET=(.25, .02, .03), CORK=(.42, .28, .15), W06=(.66, .68, .5), W07=(.05, .06, .1), F07=(.09, .2, .12), F08=(.05, .05, .09), BLACK=(.01, .01, .01), GREENSTEEL=(.25, .38, .3))
MT = {}
def mat(n):
    if n not in MT: m = bpy.data.materials.new(n); m.use_nodes = True; b = next(q for q in m.node_tree.nodes if q.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*MC.get(n[3:], (.55, .56, .56)), 1); b.inputs['Roughness'].default_value = .6; m.use_backface_culling = True; MT[n] = m
    return MT[n]
def build(name, fs):
    bm = bmesh.new(); u0 = bm.loops.layers.uv.new('UVMap'); u1 = bm.loops.layers.uv.new('AO'); vd = {}; ms = sorted({f[0] for f in fs}); idx = {m: i for i, m in enumerate(ms)}
    for m, p, uv, ao in fs:
        vs = []; ll = []
        for q, t in zip(p, uv):
            k = (m, *(round(c, 4) for c in q)); v = vd.get(k)
            if v is None: v = vd[k] = bm.verts.new((q[0], -q[2], q[1]))
            if v not in vs: vs.append(v); ll.append(t)
        if len(vs) < 3: continue
        try: f = bm.faces.new(vs)
        except ValueError: continue
        f.material_index = idx[m]
        for l, t in zip(f.loops, ll): l[u0].uv = t; l[u1].uv = (.0015, .0015)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); [me.materials.append(mat(m)) for m in ms]; o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
big, det = build('SHELL', [f for f in FACES if f[3]]), build('DETAIL', [f for f in FACES if not f[3]])
def tris(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)
print('SHELL', tris(big), 'DETAIL', tris(det), 'mats', len(MT))
def sel(*os_):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in os_]; bpy.context.view_layer.objects.active = os_[0]
sc.render.engine = 'CYCLES'; sc.cycles.samples = int(os.environ.get('AO_SPP', 48)); sc.cycles.use_denoising = False
if os.environ.get('KIT_GPU'): _cp = bpy.context.preferences.addons['cycles'].preferences; _cp.compute_device_type = 'CUDA'; _cp.get_devices(); [setattr(d, 'use', d.type == 'CUDA') for d in _cp.devices]; sc.cycles.device = 'GPU'; sc.cycles.samples = 96   # 그래픽 카드로 굽는다
w = bpy.data.worlds.new('W'); sc.world = w
if not NOAO:
    sel(big); big.data.uv_layers.active = big.data.uv_layers['AO']; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=.0012, area_weight=0, correct_aspect=False, scale_to_bounds=False); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.0012, rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
    for l in big.data.uv_layers['AO'].data: l.uv = (.006 + l.uv[0] * .992, .006 + l.uv[1] * .992)
    furn, cache = [], {}
    for k in KIT:   # 가구를 실제 자리에 놓고 바닥 · 벽에 생기는 그늘을 함께 굽는다
        n = k['m']
        if n == 'COL': continue
        f = ROOT + 'assets/models/' + ('sf/%s.glb' % n if n.startswith('sf_') else n + '.glb' if '/' in n else '%s/%s.gltf' % (n, n))
        if not os.path.exists(f): print('no model', n); continue
        if n not in cache:
            b4 = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f); new = [o for o in bpy.data.objects if o not in b4]; bpy.context.view_layer.update(); cache[n] = [(o.data, o.matrix_world.copy()) for o in new if o.type == 'MESH']; [bpy.data.objects.remove(o) for o in new]
        v = k.get('v') or [1, 1, 1]; M = Matrix.Translation((k['x'], -k['z'], k['f'] * FH + k['y'] + .012)) @ Matrix.Rotation(k['ry'], 4, 'Z') @ Matrix.Diagonal((v[0], v[2], v[1], 1))
        for me, mw in cache[n]: o = bpy.data.objects.new('K', me); o.matrix_world = M @ mw; sc.collection.objects.link(o); furn.append(o)
    w.light_settings.distance = 1.1; im = bpy.data.images.new('AO', 2048, 2048); im.colorspace_settings.name = 'Non-Color'
    for m in big.data.materials: t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; m.node_tree.nodes.active = t
    sel(big); sc.render.bake.margin = 6; bpy.ops.object.bake(type='AO', use_clear=True)
    import numpy as np; px = np.array(im.pixels[:], dtype=np.float32).reshape(2048, 2048, 4); px[:12, :12] = 1; e = px[..., 0]; pad = np.pad(e, 1, mode='edge'); e = sum(pad[1 + i:2049 + i, 1 + j:2049 + j] * c for i, j, c in ((0, 0, .36), (0, 1, .16), (1, 0, .16), (0, -1, .16), (-1, 0, .16))); e[:9, :9] = 1; px[..., 0] = px[..., 1] = px[..., 2] = e; px[..., 3] = 1; im.pixels = px.ravel().tolist(); im.filepath_raw = AOF; im.file_format = 'WEBP'; im.save(quality=82) if 'quality' in im.bl_rna.functions['save'].parameters else im.save(); print('AO', os.path.getsize(AOF) // 1024, 'KB mean %.3f' % float(e.mean()))
    for m in big.data.materials: N = m.node_tree.nodes; t = next(q for q in N if q.type == 'TEX_IMAGE'); N.remove(t)
if PREV:   # 미리보기 (블렌더 안에서 먼저 본다)
    sun = bpy.data.objects.new('S', bpy.data.lights.new('S', 'SUN')); sun.data.energy = 2.4; sun.rotation_euler = (.7, .2, .5); sc.collection.objects.link(sun); w.use_nodes = True; next(q for q in w.node_tree.nodes if q.type == 'BACKGROUND').inputs[0].default_value = (.5, .55, .6, 1)
    LT = [(q[0], L_['lvl'] * FH + 2.5, q[1]) for L_ in J['LIGHTS'] for q in L_['lamps']] if 'LIGHTS' in J else [(0, 2.5, 0), (-3, 2.5, 4), (0, 6.1, 0), (0, 6.1, -4), (9.2, 6.1, -4), (-6.7, 2.5, 4), (2.9, 6.1, -4), (-3, 2.5, -4)]
    for x, y, z in LT: l = bpy.data.objects.new('L', bpy.data.lights.new('L', 'AREA')); l.data.energy = 90 if len(LT) < 10 else 40; l.data.size = 1.2; l.location = (x, -z, y); sc.collection.objects.link(l)
    cam = bpy.data.objects.new('C', bpy.data.cameras.new('C')); sc.collection.objects.link(cam); sc.camera = cam; sc.render.resolution_x, sc.render.resolution_y = 960, 600; sc.cycles.samples = 20; sc.cycles.use_denoising = True
    CAMS = (((-15, 5, 20), (0, 3, 0), 32), ((15, 6, -20), (0, 3, 0), 32), ((0, 1.6, 5.6), (0, 1.5, -6), 20), ((-4.2, 1.6, 6.2), (.8, 1.2, 1.2), 18), ((0, 1.6, -1.2), (0, 2.0, -6), 18), ((.2, 5.2, -1.3), (-.2, 3.4, -6), 18), ((-9, 1.6, 0), (9, 1.4, 0), 20), ((9.2, 5.2, -1.4), (9.2, 4.5, -6.5), 18))
    if BID == 'union': CAMS = CAMS[:2] + (((-1, 1.6, 6.2), (-5, 1.3, 2), 18), ((2.0, 1.6, 6.3), (9.5, 1.0, 2.5), 18), ((9.8, 1.6, -1.8), (7, 1.1, -6), 18), ((-2, 5.2, 6.2), (-10, 4.4, 3), 18), ((1.4, 5.2, 1.6), (3, 4.4, 6), 18), ((-2.4, 1.6, -1.6), (-3, 1, -6), 18), ((-8.7, 1.6, -1.7), (-10.4, 1.4, -6), 18), ((-6.6, 5.2, -1.7), (-9.5, 4.4, -6), 18), ((0, 1.6, -1.2), (0, 2.0, -6), 18))
    if BID == 'library': CAMS = (((-20, 5, 16), (0, 3, 0), 28), ((18, 6, -18), (0, 3, 0), 28), ((-10.2, 1.6, .3), (-5, 1.2, 5), 18), ((-3.4, 1.6, 2.2), (4, 1.2, 6), 18), ((9.9, 1.6, 2.2), (4, 1.2, 8), 18), ((2.6, 1.6, -2.0), (7, 1.0, -7), 18), ((-7, 1.6, -1.9), (-9.5, 1.2, -7), 18), ((0, 1.6, 0), (0, 2.2, -7), 18), ((-5.5, 5.2, 2.2), (-3, 4.4, 7), 18), ((2.5, 5.2, 2.2), (7, 4.6, 6), 18), ((2.6, 5.2, -2.0), (7, 4.4, -7), 18), ((1.0, 5.2, -1.6), (-.4, 3.4, -7), 18), ((-4.6, 1.6, -1.9), (-5, 1.0, -7), 18))
    CAMS = J.get('CAMS') or CAMS
    for i, (e, t, f) in enumerate(CAMS):
        cam.location = (e[0], -e[2], e[1]); d = Vector((t[0] - e[0], -(t[2] - e[2]), t[1] - e[1])); cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = f; cam.data.clip_start = .02; sc.render.filepath = '%s_%d.png' % (PREV, i); bpy.ops.render.render(write_still=True)
for o in [o for o in bpy.data.objects if o not in (big, det)]: bpy.data.objects.remove(o)
sel(big, det); bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = o.data.name = NAME; o.data.uv_layers.active = o.data.uv_layers['UVMap']; o.data.uv_layers['UVMap'].active_render = True; f = OUT + NAME + '.glb'
bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', use_selection=True, export_yup=True, export_apply=True, export_image_format='NONE'); print('GLB', os.path.getsize(f) // 1024, 'KB tris', tris(o), 'materials', len(o.data.materials))
