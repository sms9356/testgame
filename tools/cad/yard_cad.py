# 앞마당 · 연못 도면 (v573): yard_json.mjs 가 낸 JSON → SVG + DXF 네 장 (치수 mm · 북쪽이 위)
#   node tools/cad/yard_json.mjs yard.json ; python tools/cad/yard_cad.py yard.json docs/floorplans/yard [미리보기 폴더]
import json, sys, os, math
J = json.load(open(sys.argv[1], encoding='utf8')); OUT = sys.argv[2]; PRE = sys.argv[3] if len(sys.argv) > 3 else None; os.makedirs(OUT, exist_ok=True)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import sheet2d; from sheet2d import Sheet; sheet2d.OUT, sheet2d.PRE = OUT, PRE
P, S, F = J['PODIUM'], J['STAND'], J['FLAGS']; n = lambda z: -z   # 남(+z)이 아래로
# ── 1. 배치도 ──
s = Sheet('01_site', '운동장 앞마당 배치도 — 조회대는 운동장 긴 변 가운데 축 x 0 위, 관중석은 같은 앞줄 (단위 mm)', (-36, -63, 38, -6), 19)
for r in J['NET']:
    if r[1] > -36 and r[0] < 38 and r[3] > 6 and r[2] < 63: s.rect('ROAD', max(r[0], -36), n(max(r[2], 6)), min(r[1], 38), n(min(r[3], 63)), fill='#e9e3d5')
s.rect('WALL', -36, n(6), 38, n(10.5), fill='#dcd7cc'); s.text(0, n(8.4), '본관 (남쪽 벽 z 10.5)', .9); s.rect('EDGE', -27, n(15), 27, n(59)); s.text(-19.5, n(57.6), '운동장 흙바닥 54,000 × 44,000', .8)
def track(x, z, r, L='EDGE'): s.line(L, *[(cx + math.cos(a) * r, n(cz + math.sin(a) * r)) for cx, cz, a0 in ((x, 40.1 + (z - r), 0), (-x, 40.1 + (z - r), 90), (-x, 40.1 - (z - r), 180), (x, 40.1 - (z - r), 270)) for a in [math.radians(a0 + q * 15) for q in range(7)]], close=True)
track(8.6, 13.3, 13.3); track(8.6, 9.6, 9.6); s.text(0, n(40.1), '트랙 · 축구장', 1.0)
s.line('DIM', (0, n(10.5)), (0, n(59))); s.text(.6, n(33), '운동장 축 x 0', .6, 'l', 'DIM')
s.rect('WALL', P['x1'], n(P['z1']), P['x2'], n(P['z2']), fill='#c8c2b6'); s.text(0, n(19.2), '조회대', .75)
for d in (-1, 1): e = P['x1'] if d < 0 else P['x2']; s.rect('WALL', e, n(P['stair']['z1']), e + d * J['stairRun'], n(P['stair']['z2']))
s.rect('EDGE', F['base']['x1'], n(F['base']['z1']), F['base']['x2'], n(F['base']['z2'])); [s.circ('STEEL', x, n(F['z']), .12, '#2f7f8c') for x, _ in F['poles']]
s.rect('WALL', S['x1'], n(J['standBack']), S['x2'], n(S['zF']), fill='#c8c2b6'); s.text(14.9, n(18.4), '관중석 5단', .75); [s.line('EDGE', (S['x1'], n(t[1])), (S['x2'], n(t[1]))) for t in J['tiers']]
for b in J['BEDS']:
    if b[1] > -36 and b[2] < 38 and 6 < b[3] < 63: s.rect('BRICK', b[1], n(b[3]), b[2], n(b[4]), fill='#f0d9c8')
for h in J['HEDGES']:
    if h[1] > -36 and h[3] < 38 and 6 < h[2] < 63: s.line('PLANT', (h[1], n(h[2])), (h[3], n(min(h[4], 62))))
for q in J['MOUNDS']:
    k = max(1, round(math.hypot(q[3] - q[1], q[4] - q[2]) / q[5]))
    for i in range(k + 1):
        x, z = q[1] + (q[3] - q[1]) * i / k, q[2] + (q[4] - q[2]) * i / k
        if -36 < x < 38 and 6 < z < 62: s.circ('PLANT', x, n(z), .5)
s.dim((-27, n(59)), (27, n(59)), -1.6); s.dim((-27, n(15)), (-27, n(59)), -1.8); s.dim((0, n(21)), (0, n(26.8)), 6.2, '앞줄 → 트랙 5,800'); s.dim((P['x1'], n(21)), (P['x2'], n(21)), -1.2); s.dim((P['x2'], n(21)), (S['x1'], n(21)), -1.2); s.dim((S['x1'], n(21)), (S['x2'], n(21)), -1.2); s.dim((-9, n(10.5)), (-9, n(P['z1'])), .0001, '본관 → 조회대 7,000'); s.save()
# ── 2. 조회대 ──
s = Sheet('02_podium', '조회대 평면 · 정면 · 단면 — 상판 7,000 × 3,500 × 1,200, 양옆 계단 7단 (챌면 171 · 디딤 280)', (-7.6, -5.4, 15.4, 5.6), 58)
q = lambda z: 4.6 - (z - 16.6)   # 평면: z 17 → 위
s.rect('WALL', P['x1'], q(P['z1']), P['x2'], q(P['z2']), fill='#e6e1d6'); R = P['roof']; s.rect('HID', R['x1'], q(R['z1']), R['x2'], q(R['z2']))
for d in (-1, 1):
    e = P['x1'] if d < 0 else P['x2']; [s.rect('EDGE', e + d * i * .28, q(P['stair']['z1']), e + d * (i + 1) * .28, q(P['stair']['z2'])) for i in range(P['stair']['n'] - 1)]
for x, z in P['posts']: s.circ('STEEL', x, q(z), P['postR'] * 1.4, '#2f7f8c')
s.rect('EDGE', J['LECTERN']['x'] - .4, q(J['LECTERN']['z'] - .24), J['LECTERN']['x'] + .4, q(J['LECTERN']['z'] + .24)); s.text(0, q(19.4), '연단', .2); s.circ('STEEL', J['MIC']['x'], q(J['MIC']['z']), .05); s.text(J['MIC']['x'] + .15, q(J['MIC']['z']), '마이크', .18, 'l')
s.dim((P['x1'], q(P['z2'])), (P['x2'], q(P['z2'])), -.55); s.dim((P['x2'], q(P['z2'])), (P['x2'] + J['stairRun'], q(P['z2'])), -.55); s.dim((P['x1'], q(P['z1'])), (P['x1'], q(P['z2'])), -2.75); s.dim((P['x1'] - J['stairRun'], q(18.3)), (P['x1'] - J['stairRun'], q(19.8)), -.4); s.text(0, q(17.0) + .1, '평면 (위가 본관)', .24)
g0 = -4.6; s.line('WALL', (-6.8, g0), (6.8, g0)); s.rect('WALL', P['x1'], g0, P['x2'], g0 + P['H'], fill='#e6e1d6'); [s.rect('STEEL', x - .057, g0 + P['H'], x + .057, g0 + R['yF']) for x in (-3.2, 3.2)]; s.rect('STEEL', R['x1'], g0 + R['yF'], R['x2'], g0 + R['yF'] + R['t'], fill='#cfe0e2'); s.line('STEEL', (P['x1'], g0 + P['H'] + .95), (P['x1'] - .0, g0 + P['H'] + .95))
for d in (-1, 1): e = P['x1'] if d < 0 else P['x2']; s.line('WALL', *[pt for i in range(P['stair']['n']) for pt in ((e + d * i * .28, g0 + P['H'] - i * J['RISE']), (e + d * i * .28, g0 + P['H'] - (i + 1) * J['RISE']))])
s.dim((R['x2'], g0), (R['x2'], g0 + R['yF']), -2.2); s.dim((P['x1'], g0), (P['x1'], g0 + P['H']), 2.4); s.text(0, g0 + 2.6, '정면 (운동장에서 본 모습)', .24)
c = lambda z: 9 + (z - 17); s.line('WALL', (8, g0), (15, g0)); s.rect('WALL', c(P['z1']), g0, c(P['z2']), g0 + P['H'], fill='#e6e1d6'); [s.rect('STEEL', c(z) - .057, g0 + P['H'], c(z) + .057, g0 + (R['yR'] if z < 19 else R['yF'])) for z in (17.8, 20.72)]; s.line('STEEL', (c(R['z1']), g0 + R['yR']), (c(R['z2']), g0 + R['yF']), (c(R['z2']), g0 + R['yF'] + .11), (c(R['z1']), g0 + R['yR'] + .11), close=True, fill='#cfe0e2'); s.dim((c(P['z1']), g0), (c(P['z2']), g0), -.35); s.dim((c(R['z1']), g0), (c(R['z1']), g0 + R['yR']), .5); s.text(c(19.3), g0 + 2.6, '단면 (왼쪽이 본관)', .24); s.save()
# ── 3. 관중석 ──
s = Sheet('03_stand', '관중석 평면 · 단면 — 16,000 × 4,750, 5단 (단 높이 330 · 단 너비 750) · 통로 1,400 두 곳 · 뒷벽 2,550', (4.2, -10.0, 26.6, 6.9), 54)
q = lambda z: 5.6 - (z - 16.0); s.rect('WALL', S['x1'], q(J['standBack']), S['x2'], q(S['zF']), fill='#e6e1d6'); s.rect('WALL', S['x1'], q(J['standBack']), S['x2'], q(J['standBack'] + S['rear']), fill='#b9b2a4'); [s.line('EDGE', (S['x1'] + .22, q(t[1])), (S['x2'] - .22, q(t[1]))) for t in J['tiers']]; [s.rect('WALL', x, q(J['standBack']), x + S['wall'], q(S['zF'])) for x in (S['x1'], S['x2'] - S['wall'])]
for a, b, col in J['bays']: [s.rect('EDGE', a + .1, q(t[2] + .03 - .335), b - .1, q(t[2] + .03), fill='#b8cfe4' if col == 'blue' else '#bcdcbf') for t in J['tiers']]
for a, b in S['aisles']: [s.line('EDGE', (a, q(t[2] + S['half'])), (b, q(t[2] + S['half']))) for t in J['tiers']]; s.text((a + b) / 2, q(18.6), '통로', .2)
RR = S['roof']; s.rect('HID', RR['x1'], q(RR['z1']), RR['x2'], q(RR['z2'])); [s.circ('STEEL', x, q(S['postZ']), .1, '#2f7f8c') for x in S['posts']]
s.dim((S['x1'], q(S['zF'])), (S['x2'], q(S['zF'])), -.75); s.dim((S['x1'], q(J['standBack'])), (S['x1'], q(S['zF'])), -.5); [s.dim((a, q(J['standBack'])), (b, q(J['standBack'])), .45) for a, b in S['aisles']]; s.text(14.9, q(15.45), '평면 (아래가 운동장)', .24)
g0 = -9.0; c = lambda z: 8 + (z - 16) * 1.6; k = 1.6; s.line('WALL', (6.6, g0), (18, g0)); s.line('WALL', (c(J['standBack'] + .2), g0), (c(J['standBack'] + .2), g0 + J['tiers'][-1][0] * k), *[pt for t in reversed(J['tiers']) for pt in ((c(t[1]), g0 + t[0] * k), (c(t[2]), g0 + t[0] * k))], (c(S['zF']), g0), close=True, fill='#e6e1d6'); s.rect('WALL', c(J['standBack']), g0, c(J['standBack'] + .2), g0 + S['parapet'] * k, fill='#b9b2a4'); [s.rect('EDGE', c(t[2] + .03 - .335), g0 + (t[0] + .072) * k, c(t[2] + .03), g0 + (t[0] + .11) * k, fill='#b8cfe4') for t in J['tiers']]
s.rect('STEEL', c(S['postZ']) - .1, g0 + 1.65 * k, c(S['postZ']) + .1, g0 + 4.05 * k); s.line('STEEL', (c(RR['z1']), g0 + RR['yR'] * k), (c(RR['z2']), g0 + RR['yF'] * k), (c(RR['z2']), g0 + (RR['yF'] + .1) * k), (c(RR['z1']), g0 + (RR['yR'] + .1) * k), close=True, fill='#cfe0e2')
s.dim((c(S['zF']), g0), (c(S['zF']), g0 + .33 * k), -.6, '330'); s.dim((c(S['zF'] - .75), g0), (c(S['zF']), g0), -.3, '750'); s.dim((c(J['standBack']), g0), (c(J['standBack']), g0 + S['parapet'] * k), .5, '2,550'); s.dim((c(RR['z1']), g0), (c(RR['z1']), g0 + RR['yR'] * k), 1.3, '4,000'); s.line('HID', (c(RR['z2']), g0 + RR['yF'] * k), (17.2, g0 + RR['yF'] * k)); s.dim((17.2, g0), (17.2, g0 + RR['yF'] * k), -.4, '앞 처마 4,820'); s.text(19.6, g0 + 3.2, '단면 (1.6 배 크게)', .24, 'l'); s.text(19.6, g0 + 2.7, '단 윗면 330 · 660 · 990 · 1,320 · 1,650', .22, 'l'); s.text(19.6, g0 + 2.3, '앉는 널 +110 · 통로 반 단 165', .22, 'l'); s.save()
# ── 4. 연못 ──
Q = J['POND']; s = Sheet('04_pond', '청운호 연못 평면 · 남북 단면 — 물가 60 m · 가장 깊은 곳 550 · 호안 돌 · 수련 · 창포 (충돌 · 산책로는 예전 그대로)', (-27.5, 69.6, 9.5, 97.2), 37)
A = Q['SITE']; s.rect('PLANT', A['x1'], n(A['z1']), A['x2'], n(A['z2']), fill='#e2e8d4'); s.rect('ROAD', A['x1'] + 1, n(A['z1'] + 1), A['x2'] - 1, n(A['z2'] - 1), fill='#efe8d8'); K = Q['LAKE']; r = K['r']
s.line('BRICK', *[(cx + math.cos(a) * r, n(cz + math.sin(a) * r)) for cx, cz, a0 in ((K['x2'] - r, K['z2'] - r, 0), (K['x1'] + r, K['z2'] - r, 90), (K['x1'] + r, K['z1'] + r, 180), (K['x2'] - r, K['z1'] + r, 270)) for a in [math.radians(a0 + i * 15) for i in range(7)]], close=True, fill='#d9d2b8'); s.line('WATER', *[(x, n(z)) for x, z in Q['shore']], close=True, fill='#a9c3cf')
for x, y, z, ry, sc, v in Q['rocks']: hx, hz = Q['half'][0] * sc[0], Q['half'][2] * sc[2]; s.line('EDGE', *[(x + math.cos(ry) * math.cos(t) * hx + math.sin(ry) * math.sin(t) * hz, n(z - math.sin(ry) * math.cos(t) * hx + math.cos(ry) * math.sin(t) * hz)) for t in [i * math.pi / 4 for i in range(8)]], close=True, fill='#bdb6aa')
for p in Q['plants']:
    if p[0] == 'lily': s.circ('PLANT', p[2], n(p[4]), .62 * p[6], '#8fb77d')
    elif p[0] in ('reed', 'ball', 'azalea'): s.circ('PLANT', p[2], n(p[4]), .2 if p[0] == 'reed' else .5 * p[6], '#5f8f4a' if p[0] == 'reed' else '#b9c79a')
D = Q['DECK']; s.line('WALL', *[(D['x'] + math.cos(math.pi / 8 + i * math.pi / 4) * D['rx'], n(D['z'] + math.sin(math.pi / 8 + i * math.pi / 4) * D['rz'])) for i in range(8)], close=True, fill='#d8c3a0'); s.text(D['x'], n(D['z']), '데크 +300', .4); V = Q['PAV']; s.line('WALL', *[(V['x'] + math.cos((i + .5) * math.pi / 3) * V['r'], n(V['z'] + math.sin((i + .5) * math.pi / 3) * V['r'])) for i in range(6)], close=True, fill='#d8c3a0'); s.text(V['x'], n(V['z']), '호심정 +300', .4); b = Q['BR']; s.rect('WALL', b['x1'], n(b['z1']), b['x2'], n(b['z2']), fill='#d8c3a0'); s.text(2.7, n(-88.5), '목교', .36)
for x, z in Q['LAMPS']: s.circ('STEEL', x, n(z), .15, '#e8c860')
s.dim((K['x1'], n(K['z2'])), (K['x2'], n(K['z2'])), -2.2); s.dim((K['x2'], n(K['z2'])), (K['x2'], n(K['z1'])), -2.4); s.dim((A['x1'], n(A['z2'])), (A['x2'], n(A['z2'])), -.6); s.text(-9, n(-86.9), '수련 27잎 × 13 무더기 · 창포 7곳', .36)
yb = 72.4; e = 2.0; zz = lambda z: -9 - (z + 86) * 1.4; s.line('WATER', (zz(-92), yb), (zz(-80), yb)); s.line('WALL', *[(zz(z), yb + y * e) for z, y, _ in Q['sec']]); s.dim((zz(-86), yb), (zz(-86), yb - Q['depth'] * e), .0001, '550'); s.text(-26.5, yb + .9, '단면 A (x -13 · 세로 2배): 땅은 파지 않고 셰이더가 이 깊이만큼 굴절시켜 보여 준다', .36, 'l'); s.save(); print('sheets 4')
