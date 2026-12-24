# 대강당에만 있는 것 (hall_shell.py 가 끝에서 읽는다): 객석 9단 · 발밑등 갓 · 무대 문틀 · 음향판 · 천장 반사판 · 조명 바 · 창문 커튼 · 현관 난간 · 경사로
Y_, RP, HX = D['Y'], J['RAMP'], next(r for r in RM if r['id'] == 'hall'); FY = Y_ + FL; TI = [d for d in J['DECKS'] if d.get('tier')]; PX_, RX_ = HX['x1'], HX['x2']
def rail(m, a, b, posts, h=.95, r=.040):
    a, b = Vector(a), Vector(b); up_ = Vector((0, 1, 0)); beam(m, a + up_ * h, b + up_ * h, r, r); beam(m, a + up_ * h * .5, b + up_ * h * .5, r * .6, r * .6)
    for i in range(posts): p = a.lerp(b, i / max(1, posts - 1)); box(m, p.x - r / 2, p.x + r / 2, p.y, p.y + h, p.z - r / 2, p.z + r / 2, 'D')
# 객석 단: 윗면 · 앞면 · 노란 코 (통로만)
bo = next(r for r in RM if r['id'] == 'booth'); g = D['P'] / 2
for i, d in enumerate(TI):
    x1, x2, y, lo = d['x1'], min(d['x2'], RX_), d['h'] + FL, (TI[i - 1]['h'] + FL if i else FL)
    for a, b, c, e in ([(x1, x2, -IZ, IZ)] if i < len(TI) - 1 else [(x1, bo['x1'], -IZ, IZ), (bo['x1'], x2, -IZ, bo['z1'] - 2 * g), (bo['x1'], x2, bo['z2'] + 2 * g, IZ)]): ori('in:CARPET', [(a, y, c), (b, y, c), (b, y, e), (a, y, e)], (0, 1, 0), True)
    ori('in:CARPET', [(x1, lo, -IZ), (x1, lo, IZ), (x1, y, IZ), (x1, y, -IZ)], (-1, 0, 0), True)
    for a, b in ((-IZ + .02, -10.2), (-4.45, -3.35), (3.35, 4.45), (10.2, IZ - .02)): box('in:NOSE', x1 - .003, x1 + .04, y - .02, y + .003, a, b, 'DE')
    for z in (-3.42, 3.42): box('in:ALU', x1 + .40, x1 + .52, y, y + .05, z - .02, z + .02, 'D')
# 조정실 지붕: 얇은 판 · 앞 테두리
ce_ = bo['ce']; box('in:TRIM', bo['x1'] - 2 * g - .05, bo['x2'], ce_, ce_ + .09, bo['z1'] - 2 * g - .05, bo['z2'] + 2 * g + .05); box('in:DARKWOOD', bo['x1'] - 2 * g - .07, bo['x1'] - 2 * g, ce_ - .10, ce_ + .11, bo['z1'] - 2 * g - .07, bo['z2'] + 2 * g + .07, 'E', True)
# 무대 문틀: 목재 기둥 · 머리 · 금빛 줄
op = next(p for p in WALLS[0]['op'] if p['k'] == 'stage'); a, b, y0, y1 = box4(op)
for s, u in ((-1, a), (1, b)): q = sorted((u + s * .16, u + s * .62)); box('in:DARKWOOD', PX_, PX_ + .10, FL, y1 + .62, *q, 'DW', True); q = sorted((u + s * .20, u + s * .24)); box('in:NOSE', PX_ + .10, PX_ + .106, .9, y1 + .5, *q, 'W')
box('in:DARKWOOD', PX_, PX_ + .10, y1 + .16, y1 + .62, a - .16, b + .16, 'W', True); box('in:NOSE', PX_ + .10, PX_ + .106, y1 + .20, y1 + .24, a - .2, b + .2, 'W')
# 옆벽 음향판: 높은 창 사이마다 세로 골판 · 천 판이 번갈아
for s, n in ((-1, 1), (1, -1)):
    zw = s * IZ
    for x in (-6.4, -2.1, 1.7, 5.5, 9.6):
        w = .62 if x > -6 and x < 9 else .5; q = sorted((zw, zw + n * .07)); box('in:SLAT', x - w, x + w, 3.35, 6.6, *q, 'N' if n > 0 else 'S', True)
        for e in (-w - .03, w): box('in:DARKWOOD', x + e, x + e + .03, 3.32, 6.63, *q, 'N' if n > 0 else 'S')
    box('in:DARKWOOD', PX_, RX_, 2.98, 3.06, *sorted((zw, zw + n * .05)), 'N' if n > 0 else 'S')
# 높은 창 커튼: 두 폭 (반쯤 걷힘) · 봉
for w in WIN0:
    if w['s'] not in 'NS' or w['y0'] < 4: continue
    zi = (-IZ if w['s'] == 'N' else IZ); n = 1 if w['s'] == 'N' else -1; c, W3 = w['c'], w['w'] / 2 + .16; box('in:FRAME', c - W3 - .06, c + W3 + .06, w['y1'] + .14, w['y1'] + .17, *sorted((zi + n * .09, zi + n * .12)))
    for sg in (-1, 1):
        k = 9; L = .78; xs = [c + sg * (W3 - L * i / k) for i in range(k + 1)]; zz = [zi + n * (.105 + (.035 if i % 2 else -.02)) for i in range(k + 1)]
        for i in range(k):
            p = [(xs[i], w['y0'] - .22, zz[i]), (xs[i + 1], w['y0'] - .22, zz[i + 1]), (xs[i + 1], w['y1'] + .13, zz[i + 1]), (xs[i], w['y1'] + .13, zz[i])]; ori('in:VELVET', p, (0, 0, n), True); ori('in:VELVET', p, (0, 0, -n))
# 천장 반사판: 비스듬한 판 넷 · 가운데 배기구
for x, t in ((-5.2, .55), (-1.6, .35), (2.0, .20), (5.6, .08)):
    y = HX['ce'] - .42; p = [(x - 1.2, y - t / 2, -9.2), (x + 1.2, y + t / 2, -9.2), (x + 1.2, y + t / 2, 9.2), (x - 1.2, y - t / 2, 9.2)]; ori('in:TRIM', p, (0, -1, 0), True); q = [(u, v + .04, w) for u, v, w in p]; ori('in:TRIM', q, (0, 1, 0))
    for (u1, v1, w1), (u2, v2, w2) in zip(p, p[1:] + p[:1]): m = Vector(((u1 + u2) / 2 - x, 0, (w1 + w2) / 2)); ori('in:DARKWOOD', [(u1, v1, w1), (u2, v2, w2), (u2, v2 + .04, w2), (u1, v1 + .04, w1)], m)
    for u in (-1.0, 1.0):
        for z in (-8.4, 0, 8.4): box('in:FRAME', x + u - .008, x + u + .008, y, HX['ce'], z - .008, z + .008, 'UD')
# 무대 조명 바 셋 · 뒷막
SH_ = D['SH']
for x in (-8.6, -11.4, -14.0):
    y = SH_ + 4.90 + .035; box('in:FRAME', x - .025, x + .025, y, y + .05, -6.2, 6.2)
    for z in (-5.6, -1.9, 1.9, 5.6): box('in:FRAME', x - .01, x + .01, y + .05, 6.9, z - .01, z + .01, 'UD')
zs = [-6.9 + 13.8 * i / 46 for i in range(47)]; xs = [-IX + .32 + (.05 if i % 2 else -.03) for i in range(47)]
for i in range(46): ori('in:C02', [(xs[i], SH_ + FL, zs[i]), (xs[i + 1], SH_ + FL, zs[i + 1]), (xs[i + 1], 6.6, zs[i + 1]), (xs[i], 6.6, zs[i])], (1, 0, 0), True)
# 바깥: 현관 단 · 계단 난간 · 경사로
O = W2
rail('ex:ALU', (O + .12, FY, -2.54), (O + 2.3, FY, -2.54), 3); rail('ex:ALU', (O + 2.34, FY, -2.54), (O + 2.34, FY, -1.9), 2)
for z in (-2.46, 2.46): rail('ex:ALU', (O + 2.55, FY - .17, z), (O + 4.1, .02, z), 3)
rail('ex:ALU', (O + 2.55, FY - .17, 0), (O + 4.1, .02, 0), 3); rail('ex:ALU', (O + .12, FY, 2.54), (O + .84, FY, 2.54), 2)
rx1, rx2, rz1, rz2 = RP['x1'], RP['x2'], RP['z1'], RP['z2']
ori('ex:CONC', [(rx1, FY, rz1), (rx2, FY, rz1), (rx2, .01, rz2), (rx1, .01, rz2)], (0, 1, 0), True)
for x, n in ((rx1, -1), (rx2, 1)): ori('ex:CONC', [(x, 0, rz1), (x, 0, rz2), (x, .01, rz2), (x, FY, rz1)], (n, 0, 0), True); rail('ex:ALU', (x - n * .05, FY, rz1 + .05), (x - n * .05, .02, rz2 - .1), 7, .85)
print('AUD extra: tiers', len(TI))
