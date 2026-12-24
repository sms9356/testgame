# 수영장에만 있는 것 (hall_shell.py 가 끝에서 읽는다): 높인 데크 바닥 · 수조(비탈 바닥 · 레인 표시 · 넘침 홈 · 배수구 · 수중등) · 기계실 단 · 난간 · 경사로
B_, Y_, HB, RP = J['BASIN'], D['Y'], J['HALLBOX'], J['RAMP']; FY = Y_ + FL; bx1, bx2, bz1, bz2 = B_['x1'], B_['x2'], B_['z1'], B_['z2']
warm = next(r for r in RM if r['id'] == 'warm'); rx, rz = warm['x2'] + D['P'], warm['z2'] + D['P']
bot = lambda z: B_['yN'] + (B_['yS'] - B_['yN']) * (z - bz1) / (bz2 - bz1)
flat = lambda m, x1, x2, z1, z2, y, ao=True: ori(m, [(x1, y, z1), (x2, y, z1), (x2, y, z2), (x1, y, z2)], (0, 1, 0), ao)
# 데크 바닥: 수조와 비품실 · 온기실 자리를 비우고 깐다
cx_, cz_ = sorted({HB[0], rx, bx1, bx2, HB[1]}), sorted({HB[2], rz, bz1, bz2, HB[3]})
for a, b in zip(cx_, cx_[1:]):
    for c, d in zip(cz_, cz_[1:]):
        x, z = (a + b) / 2, (c + d) / 2
        if (bx1 < x < bx2 and bz1 < z < bz2) or (x < rx and z < rz): continue
        flat('in:F04', a, b, c, d, FY)
# 수조: 벽 넷 · 비탈 바닥
for x, n in ((bx1, 1), (bx2, -1)): ori('in:MOSA', [(x, bot(bz1), bz1), (x, bot(bz2), bz2), (x, FY, bz2), (x, FY, bz1)], (n, 0, 0), True)
for z, n in ((bz1, 1), (bz2, -1)): ori('in:MOSA', [(bx1, bot(z), z), (bx2, bot(z), z), (bx2, FY, z), (bx1, FY, z)], (0, 0, n), True)
ori('in:MOSA', [(bx1, bot(bz1), bz1), (bx2, bot(bz1), bz1), (bx2, bot(bz2), bz2), (bx1, bot(bz2), bz2)], (0, 1, 0), True)
# 가장자리 돌 · 넘침 홈 (살은 윗면만)
for a, b, c, d in ((bx1 - .28, bx1 + .02, bz1 - .28, bz2 + .28), (bx2 - .02, bx2 + .28, bz1 - .28, bz2 + .28), (bx1 + .02, bx2 - .02, bz1 - .28, bz1 + .02), (bx1 + .02, bx2 - .02, bz2 - .02, bz2 + .28)): box('in:GRANITE', a, b, FY - .05, FY + .012, c, d, 'D', True)
def gutter(a, b, c, d):
    flat('in:BLACK', a, b, c, d, FY + .002, False); L, w = (d - c, 'z') if d - c > b - a else (b - a, 'x')
    for i in range(int(L / .12)):
        t = (c if w == 'z' else a) + .03 + i * .12; flat('in:PVC', a, b, t, t + .06, FY + .006, False) if w == 'z' else flat('in:PVC', t, t + .06, c, d, FY + .006, False)
for q in ((bx1 - .50, bx1 - .30, bz1 - .50, bz2 + .50), (bx2 + .30, bx2 + .50, bz1 - .50, bz2 + .50), (bx1 - .30, bx2 + .30, bz1 - .50, bz1 - .30), (bx1 - .30, bx2 + .30, bz2 + .30, bz2 + .50)): gutter(*q)
# 레인 표시: 바닥 줄 + 양끝 T · 끝벽 십자 · 레인 사이 고리
def onbot(m, x1, x2, z1, z2, e): ori(m, [(x1, bot(z1) + e, z1), (x2, bot(z1) + e, z1), (x2, bot(z2) + e, z2), (x1, bot(z2) + e, z2)], (0, 1, 0))
for i in range(B_['lanes']):
    x = bx1 + 2 * i + 1; onbot('in:LINEB', x - .125, x + .125, bz1 + 2, bz2 - 2, .005)
    for z in (bz1 + 2, bz2 - 2.25): onbot('in:LINEB', x - .5, x + .5, z, z + .25, .007)
    for z, n in ((bz1, 1), (bz2, -1)):
        if n < 0 and x < bx1 + 1.2: continue   # 계단 자리
        for u1, u2, v1, v2 in ((x - .125, x + .125, .42, 1.0), (x - .25, x + .25, .60, .80)): zz = z + n * (.004 if u2 - u1 < .3 else .006); ori('in:LINEB', [(u1, v1, zz), (u2, v1, zz), (u2, v2, zz), (u1, v2, zz)], (0, 0, n))
for x in [bx1 + 2 * i for i in range(1, B_['lanes'])]:
    for z, n in ((bz1, 1), (bz2, -1)): box('in:ALU', x - .02, x + .02, 1.0, 1.04, *sorted((z, z + n * .05)))
# 배수구 · 수중등
gx, gz = J['ANCHORS']['drain'][:2]; gy = bot(gz); box('in:BLACK', gx - .27, gx + .27, gy - .01, gy + .012, gz - .27, gz + .27, 'D'); [box('in:ALU', gx - .27 + .06 * i, gx - .24 + .06 * i, gy + .012, gy + .022, gz - .27, gz + .27, 'D') for i in range(10)]
def lamp(x, y, z, n):
    c = lambda r, d: [(x + n * d, y + r * math.cos(i * math.pi / 8), z + r * math.sin(i * math.pi / 8)) for i in range(16)]
    ori('in:ALU', c(.17, .012), (n, 0, 0)); ori('in:GFI', c(.13, .018), (n, 0, 0))
for z in (-13.0, -7.0, -1.0, 5.0): lamp(bx1, .72, z, 1); lamp(bx2, .72, z, -1)
# 수조 벽 구멍: 배수구 북쪽 벽의 환수 격자 둘
for x in (-1.2, 4.8): box('in:ALU', x - .20, x + .20, .30, .60, bz1, bz1 + .012, 'N'); [box('in:BLACK', x - .17, x + .17, .325 + .05 * i, .35 + .05 * i, bz1 + .012, bz1 + .015, 'N') for i in range(5)]
def rail(m, a, b, posts, h=.95, r=.040):   # a → b 난간 (바닥점) : 윗대 · 가운데대 · 기둥
    a, b = Vector(a), Vector(b); up_ = Vector((0, 1, 0)); beam(m, a + up_ * h, b + up_ * h, r, r); beam(m, a + up_ * h * .5, b + up_ * h * .5, r * .6, r * .6)
    for i in range(posts): p = a.lerp(b, i / max(1, posts - 1)); box(m, p.x - r / 2, p.x + r / 2, p.y, p.y + h, p.z - r / 2, p.z + r / 2, 'D')
# 기계실 단: 상판 · 난간
z0, zp, xe = 11.4 + D['T'] / 2, 12.7, -9.9
box('in:CONC', -IX, xe, 0, FY, z0, zp, 'DNW', True); box('in:NOSE', -IX, xe, FY - .06, FY + .002, zp - .05, zp + .004, 'DN')
rail('in:FRAME', (xe - .04, FY, z0 + .06), (xe - .04, FY, zp - .04), 3); rail('in:FRAME', (-10.16, FY, zp - .02), (xe - .06, FY, zp - .02), 2)
rail('in:FRAME', (-10.17, FY - .17, zp + .14), (-10.17, FL, zp + 1.68), 3)
# 수조 계단 손잡이
rail('in:ALU', (bx1 + 1.13, FY - .26, bz2 - .02), (bx1 + 1.13, bot(bz2 - .9), bz2 - .95), 2, .9)
# 바깥: 현관 난간 · 비상구 난간 · 경사로
O = D2; lx1, lx2 = -.7, 4.3
rail('ex:ALU', (lx1 + .06, FY, O + .12), (lx1 + .06, FY, O + 2.3), 3); rail('ex:ALU', (lx1 + .06, FY, O + 2.34), (.02, FY, O + 2.34), 2); rail('ex:ALU', (3.58, FY, O + 2.34), (lx2 - .06, FY, O + 2.34), 2)
for x in (.14, 3.46): rail('ex:ALU', (x, FY - .17, O + 2.55), (x, .02, O + 4.1), 3)
rail('ex:ALU', (lx2 - .06, FY, O + .12), (lx2 - .06, FY, O + .84), 2)
rail('ex:ALU', (W2 + 1.14, FY, 9.0), (W2 + 1.14, FY, 10.74), 3); rail('ex:ALU', (W2 + .06, FY, 10.74), (W2 + 1.14, FY, 10.74), 2); rail('ex:ALU', (W2 + 1.14, FY - .17, 8.86), (W2 + 1.14, .02, 7.4), 3)
rail('ex:ALU', (-7.84, FY, -O - 1.14), (-5.96, FY, -O - 1.14), 3); rail('ex:ALU', (-7.84, FY, -O - .08), (-7.84, FY, -O - 1.14), 2); rail('ex:ALU', (-5.76, FY - .17, -O - 1.14), (-4.3, .02, -O - 1.14), 3)
rx1, rx2, rz1, rz2 = RP['x1'], RP['x2'], RP['z1'], RP['z2']
ori('ex:CONC', [(rx1, FY, rz1), (rx2, .01, rz1), (rx2, .01, rz2), (rx1, FY, rz2)], (0, 1, 0), True)
for z, n in ((rz1, -1), (rz2, 1)): ori('ex:CONC', [(rx1, 0, z), (rx2, 0, z), (rx2, .01, z), (rx1, FY, z)], (0, 0, n), True); rail('ex:ALU', (rx1 + .05, FY, z - n * .05), (rx2 - .1, .02, z - n * .05), 7, .85)
print('POOL extra ok')
