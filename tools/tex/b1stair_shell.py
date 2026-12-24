# 본관 지하 계단실 본체: 설계 JSON(b1Stair.js) → 벽(계단 기울기를 따라가는 녹색 징두리) · 디딤판 · 계단참 · 천장 · 전실 · 문틀 · 손스침 · 배관 → 소품까지 넣고 AO → GLB
#   node tools/cad/b1stair_json.mjs b1st.json; DORM_JSON=b1st.json DORM_CAD=. blender -b --factory-startup --python tools/tex/b1stair_shell.py -- <출력 폴더> <AO webp> [미리보기 앞이름 또는 -] [noao]
#   좌표 = 본관 좌표 그대로 (y 0 = 1층 바닥). 재질 이름 = 본관 재질 이름(wall · wain · terr · conc · skirt · nonslip · deskLeg …) → b1StairBuild.js 가 본관 재질을 그대로 물려 위층 계단과 같은 벽 · 바닥이 된다
#   면 만들기 · 메시 · 굽기 · 내보내기는 dorm_shell.py, 배관은 cafe_shell.py 의 같은 토막을 쓴다
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); SRC, SRC2 = (open(HERE + f, encoding='utf8').read() for f in ('/dorm_shell.py', '/cafe_shell.py')); cut = lambda a, b=None, s=SRC: s[s.index(a):s.index(b) if b else None]
_J = json.load(open(os.environ['DORM_JSON'], encoding='utf8')); _J.update(D=dict(W=2, D=2, T=.2, P=.2, FH=3.6, CEIL=3.35, H=3.6, LIN=0), IX=1, IZ=1, ZW=0, GX=[], ROOMS=[], CORRS=[], WINS=[], EXTDOORS=[], HATCH=None, ST=None)
_J['CAMS'] = [((5.25, 1.6, -.9), (6.0, -1.0, 4.4), 18), ((6.0, .6, 2.3), (4.6, -.7, 5.6), 17), ((6.2, -.2, 4.9), (2.7, -2.0, 2.4), 17), ((3.0, -.2, 5.0), (3.0, -2.9, -1.5), 17), ((3.0, -2.0, .2), (6.2, -2.6, -1.75), 17), ((6.2, -2.0, -1.5), (2.8, -2.6, 1.2), 17), ((1.9, -2.0, -1.5), (6.3, -2.6, .45), 17), ((6.0, -2.0, -1.2), (6.0, -2.7, .4), 17)]
_J['LIGHTS'] = [dict(lvl=(y - 2.5) / 3.6, lamps=[[x, z, 0]]) for x, y, z in ((4.5, .35, 5.0), (5.0, -.6, -.6), (5.8, 2.4, -.5), (2.6, -.7, .2))]
_load = json.load; json.load = lambda f, **k: _J
exec(compile(cut('import bpy', '# ── 1. CAD'), 'dorm_shell.py', 'exec')); json.load = _load
exec(compile(cut('def ori(', 'def cells(', SRC2), 'cafe_shell.py', 'exec')); exec(compile(cut('def pipe(', 'for a in (-1, 1):   # 선홈통', SRC2), 'cafe_shell.py', 'exec'))
TILE.update(wall=2.5, wain=2.5, terr=2.4, conc=2.5, skirt=1., nonslip=.05, deskLeg=1., trim=1., soil=1., cond=1., FRAME=1., white=1.4)
Q = J['S']; X1, X2, ZN, ZA, ZB, ZS, P1, P2, N, RI, RU, BOT, LA, UP, SOF, H, SLAB = (Q[k] for k in ('x1', 'x2', 'zN', 'zA', 'zB', 'zS', 'p1', 'p2', 'N', 'RISE', 'RUN', 'BOT', 'LAND', 'UP', 'SOF', 'H', 'SLAB')); DD, DD2 = Q['DADO'], Q['DADO2']
E, CL = .004, -SLAB - .005; PW, PE = P1 - E, P2 + E; zs, zn = ZA + E, ZA - E   # 칸막이벽 마감면 · 슬래브 끝 앞뒤
sl = RI / RU; nose1 = lambda z: -(z - ZA) * sl; nose2 = lambda z: LA - (ZB - z) * sl; soff1 = lambda z: (z - ZA) * sl - SOF; soff2 = lambda z: H - (z - ZA) * sl - SOF
dado1 = lambda z: (nose1(z) if z < ZB else LA) + DD
def dado2(z): return LA + DD if z > ZB else BOT + DD2 if z < ZA else BOT + DD2 + (LA + DD - BOT - DD2) * (z - ZA) / (ZB - ZA)
const = lambda v: lambda u: v
def put(m, pts, uv, want, ao=True):   # want 쪽을 보게 감는다 (UV 도 함께)
    n = Vector((0, 0, 0)); o = Vector(pts[0])
    for i in range(1, len(pts) - 1): n += (Vector(pts[i]) - o).cross(Vector(pts[i + 1]) - o)
    f = n.dot(Vector(want)) > 0; face(m, pts if f else pts[::-1], (uv if f else uv[::-1]) if uv else None, ao)
def at(ax, c, u, y): return (c, y, u) if ax == 'x' else (u, y, c)
def strip(m, ax, c, sg, us, f0, f1, base=None, ao=True, tile=2.5):   # 벽면 한 띠: 아랫선 f0 · 윗선 f1 (가로 자리의 함수). base: 무늬가 따라갈 기준선 (징두리 때가 계단 기울기를 따라간다)
    for a, b in zip(us, us[1:]):
        if b - a < 1e-4: continue
        ea, eb = a + 1e-5, b - 1e-5; P_ = [(a, f0(ea)), (b, f0(eb)), (b, f1(eb)), (a, f1(ea))]; fl = sg if ax == 'z' else -sg; uv = [(fl * u / tile, (y - (base(min(max(u, ea), eb)) if base else 0)) / tile) for u, y in P_]
        put(m, [at(ax, c, u, y) for u, y in P_], uv, (0, 0, sg) if ax == 'z' else (sg, 0, 0), ao)
def paint(ax, c, sg, us, lo, hi, da, h=DD): strip('in:wain', ax, c, sg, us, lo, da, lambda u: da(u) - h); strip('in:wall', ax, c, sg, us, da, hi)
def band(m, ax, c, sg, us, f0, f1, t):   # 걸레받이 · 띠: 앞면 + 윗면
    strip(m, ax, c + sg * t, sg, us, f0, f1, None, False, 1.)
    for a, b in zip(us, us[1:]): ea, eb = a + 1e-5, b - 1e-5; put(m, [at(ax, c, a, f1(ea)), at(ax, c, b, f1(eb)), at(ax, c + sg * t, b, f1(eb)), at(ax, c + sg * t, a, f1(ea))], None, (0, 1, 0), False)
def trims(ax, c, sg, us, foot, da): band('in:skirt', ax, c, sg, us, lambda u: foot(u) - .16, lambda u: foot(u) + .12, .012); band('in:trim', ax, c, sg, us, lambda u: da(u) - .012, lambda u: da(u) + .014, .006)
flat = lambda m, x1, x2, z1, z2, y, up, ao=True: ori(m, [(x1, y, z1), (x2, y, z1), (x2, y, z2), (x1, y, z2)], (0, up, 0), ao)
# ── 1. 벽 ── 첫째 비행(동쪽 반): 동벽 · 칸막이벽 동면 / 둘째 비행(서쪽 반): 서벽 · 칸막이벽 서면 / 계단참 남벽 / 전실
foot1 = lambda z: nose1(z) if z < ZB else LA; lo1 = lambda z: (nose1(z) - .2) if z < ZB else LA; hi1 = lambda z: soff2(z) if z < ZB - E else UP
foot2 = lambda z: LA if z > ZB else BOT if z < ZA else nose2(z); lo2 = lambda z: LA if z > ZB else BOT if z < ZA else nose2(z) - .2; hi2 = lambda z: UP if z > ZB - E else CL if z < zs else soff1(z)
e_ = ZB - E; zp = ZA + (H - SOF - 2.9) / sl
paint('x', X2, -1, [zs, e_, ZB, ZS], lo1, hi1, dado1); trims('x', X2, -1, [zs, ZB, ZS], foot1, dado1)
paint('x', X1, 1, [ZN, ZA, zs, e_, ZB, ZS], lo2, hi2, dado2); trims('x', X1, 1, [ZN, ZA, ZB, ZS], foot2, dado2)
paint('z', ZS, -1, [X1, X2], const(LA), const(UP), const(LA + DD)); trims('z', ZS, -1, [X1, X2], const(LA), const(LA + DD))
paint('x', PE, 1, [zn, zp, ZB + E], lambda z: nose1(z) - .2, lambda z: min(2.9, soff2(z)), lambda z: nose1(z) + DD); trims('x', PE, 1, [zs, ZB + E], nose1, lambda z: nose1(z) + DD)
paint('x', PW, -1, [zn, zs, ZB + E], lambda z: nose2(z) - .2, lambda z: soff1(z) if z > zs else CL, dado2); trims('x', PW, -1, [zn, ZB + E], nose2, dado2)
paint('z', ZB + E, 1, [PW, PE], const(LA), const(UP), const(LA + DD)); trims('z', ZB + E, 1, [PW, PE], const(LA), const(LA + DD))
D_ = J['DOOR']; dx1, dx2, dt = D_['x'] - D_['w'] / 2, D_['x'] + D_['w'] / 2, BOT + D_['h']; da0 = const(BOT + DD2)
paint('x', X2, -1, [ZN, zn], const(BOT), const(CL), da0, DD2); trims('x', X2, -1, [ZN, zn], const(BOT), da0)
paint('z', zn, -1, [PW, X2], const(BOT), const(CL), da0, DD2); trims('z', zn, -1, [PW, X2], const(BOT), da0)
for a, b in ((X1, dx1), (dx2, X2)): paint('z', ZN, 1, [a, b], const(BOT), const(CL), da0, DD2)
for a, b in ((X1, dx1 - .06), (dx2 + .06, X2)): trims('z', ZN, 1, [a, b], const(BOT), da0)
strip('in:wall', 'z', ZN, 1, [dx1, dx2], const(dt), const(CL))
# ── 2. 바닥 · 천장 · 단 ──
flat('in:terr', X1, P1, ZN, ZA, BOT, 1); flat('in:terr', P1, X2, ZN, zn, BOT, 1); flat('in:terr', X1, X2, ZB, ZS, LA, 1)
for x in (X1, (X1 + X2) / 2): flat('in:conc', x, x + (X2 - X1) / 2, ZN, zs, CL, -1)
flat('in:conc', X1, X2, e_, ZS, UP, -1)
for a, b, f in ((X1, PW, soff1), (PE, X2, soff2)): ori('in:conc', [(a, f(zs), zs), (b, f(zs), zs), (b, f(e_), e_), (a, f(e_), e_)], (0, -1, 0), True); strip('in:conc', 'z', e_, -1, [a, b], const(UP), const(f(e_)))
strip('in:conc', 'z', zs, 1, [X1, PW], const(CL), const(soff1(zs)))
strip('in:terr', 'z', ZA + .002, 1, [PE, X2], const(-RI), const(.0195), None, False, 2.4)   # 1층 바닥 끝 (첫 챌면)
box('in:nonslip', PE + .06, X2 - .06, .0195, .0235, ZA - .048, ZA + .001, 'D')
for k in range(N):
    z, y = ZA + RU * k, -RI * (k + 1); flat('in:terr', PE, X2, z, z + RU, y, 1)
    if k: strip('in:terr', 'z', z, 1, [PE, X2], const(y), const(y + RI), None, True, 2.4)
    if k < N - 1: box('in:nonslip', PE + .06, X2 - .06, y, y + .004, z + RU - .05, z + RU, 'D')
    z, y = ZB - RU * k, LA - RI * (k + 1); flat('in:terr', X1, PW, z - RU, z, y, 1); strip('in:terr', 'z', z, -1, [X1, PW], const(y), const(y + RI), None, True, 2.4)
    if k < N - 1: box('in:nonslip', X1 + .06, PW - .06, y, y + .004, z - RU, z - RU + .05, 'D')
box('in:nonslip', X1 + .06, PW - .06, LA, LA + .004, ZB, ZB + .05, 'D')
# ── 3. 방화문 틀 · 문턱 · 문 뒤 어둠 (복도는 다른 층 좌표에 있다) ──
z1, z2 = D_['z'] - .10, ZN + .012
for a, b, c, d in ((dx1, dx1 + .03, BOT, dt), (dx2 - .03, dx2, BOT, dt), (dx1 + .03, dx2 - .03, dt - .03, dt)): box('in:FRAME', a, b, c, d, z1, z2)
for a, b, c, d in ((dx1 - .06, dx1 + .001, BOT, dt + .06), (dx2 - .001, dx2 + .06, BOT, dt + .06), (dx1, dx2, dt - .001, dt + .06)): box('in:FRAME', a, b, c, d, ZN, ZN + .014)
box('in:GRANITE', dx1, dx2, BOT - .01, BOT + .014, z1, ZN, 'D'); strip('in:BLACK', 'z', z1 + .012, 1, [dx1, dx2], const(BOT), const(dt), None, False)
# ── 4. 손스침 · 배관 · 등 몸통 ──
def tube(m, pts, r, n=12):   # 이음매 없이 꺾이는 관
    P_ = [Vector(p) for p in pts]; rings = []
    for i, p in enumerate(P_):
        a = (p - P_[i - 1]).normalized() if i else None; b = (P_[i + 1] - p).normalized() if i < len(P_) - 1 else None; d = ((a or b) + (b or a)).normalized(); k = 1 / max(.5, d.dot(a or b)); u = d.cross(Vector((1, 0, 0)) if abs(d.x) < .9 else Vector((0, 1, 0))).normalized(); v = d.cross(u)
        rings.append([p + (u * math.cos(j * 2 * math.pi / n) * k + v * math.sin(j * 2 * math.pi / n)) * r for j in range(n)])
    for (A_, B_), (p, q) in zip(zip(rings, rings[1:]), zip(P_, P_[1:])):
        for j in range(n): e = (j + 1) % n; ori(m, [A_[j], A_[e], B_[e], B_[j]], (A_[j] + A_[e] - p * 2))
    for R_, s in ((rings[0], P_[0] - P_[1]), (rings[-1], P_[-1] - P_[-2])): ori(m, R_, s)
for r in J['RAILS']:
    x, w = r['x'], r['w']; pts = r['pts']; tube('in:deskLeg', [(x, y, z) for z, y in pts], .021); s = 1 if w > x else -1
    for (z0, y0), (za, ya) in zip(pts, pts[1:]):
        n = max(1, round(abs(za - z0) / 1.15))
        for k in range(n + (n > 1)):
            t = (k + .5) / n if n == 1 else .06 + .88 * k / n; z, y = z0 + (za - z0) * t, y0 + (ya - y0) * t
            tube('in:deskLeg', [(w, y - .075, z), (x, y - .075, z), (x, y - .012, z)], .0075, 6); box('in:deskLeg', w, w - s * .006, y - .115, y - .035, z - .024, z + .024)
for p in J['PIPES']: pipe('in:' + p['k'], p['pts'], p['r'], 14 if p['k'] == 'soil' else 8)
for p in J['PIPES']:   # 전선관 새들 · 배수관 달대
    for a, b in zip(p['pts'], p['pts'][1:]):
        L = Vector(b) - Vector(a); n = int(L.length / .9); r = p['r']
        for k in range(n):
            c = Vector(a) + L * ((k + .5) / n)
            if abs(L.y) > .5: box('in:cond', c.x - r - .008, c.x + r + .008, c.y - .009, c.y + .009, c.z - (.0 if c.z > 1 else r + .004), c.z + (r + .004 if c.z < 1 else 0)) if p['k'] == 'cond' else box('in:FRAME', c.x - r - .012, c.x + r + .012, c.y - .02, c.y + .02, c.z - r - .006, zn)
            elif p['k'] == 'soil': box('in:FRAME', c.x - .008, c.x + .008, c.y + r, CL, c.z - .008, c.z + .008, 'UD'); box('in:FRAME', c.x - r - .008, c.x + r + .008, c.y - r - .008, c.y + r + .008, c.z - .012, c.z + .012)
l = J['LAMPS'][1]; box('in:white', l['x'] - l['len'] / 2, l['x'] + l['len'] / 2, l['y'] - .045, l['y'], l['z'] - .055, l['z'] + .055, 'U'); [box('in:white', l['x'] + s * l['len'] / 2 - .02, l['x'] + s * l['len'] / 2 + .02, l['y'] - .085, l['y'] - .044, l['z'] - .02, l['z'] + .02) for s in (-1, 1)]
# ── 5. 메시 · AO · 미리보기 · 내보내기 ──
MC_ = dict(wall=(.78, .74, .64), wain=(.13, .22, .15), terr=(.42, .41, .38), conc=(.66, .63, .55), skirt=(.05, .08, .065), nonslip=(.03, .03, .03), deskLeg=(.06, .08, .07), trim=(.05, .10, .07), soil=(.025, .025, .028), cond=(.42, .43, .42), FRAME=(.06, .07, .08), BLACK=(0, 0, 0), GRANITE=(.3, .3, .29), white=(.8, .8, .78)); NAME = J['META']['file']; BID = 'b1st'
_t = cut('# ── 6. 블렌더 메시').replace('MT = {}', 'MC.update(MC_); MT = {}', 1).replace('2048', '1024').replace('2049', '1025').replace('island_margin=.0012', 'island_margin=.004').replace('margin=.0012, rotate', 'margin=.004, rotate'); exec(compile(_t, 'dorm_shell.py', 'exec'))
