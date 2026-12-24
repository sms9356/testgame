# 체육관에만 있는 것 (hall_shell.py 가 끝에서 읽는다): 동쪽 관중석 — 콘크리트 4단 · 통로 반 단 · 노란 코 · 난간 · 밑 공간 철문
S_ = J['STAND']; TI = [d for d in J['DECKS'] if d.get('stand')]; sx0, sz1, sz2 = S_['x0'], S_['z1'], S_['z2']
for d in TI:
    y = d['h'] + FL; lo = max([0] + [q['h'] for q in TI if abs(q['x2'] - d['x1']) < .01 and q['z1'] <= d['z1'] + .01 and q['z2'] >= d['z2'] - .01])
    ori('in:CONC', [(d['x1'], y, d['z1']), (d['x2'], y, d['z1']), (d['x2'], y, d['z2']), (d['x1'], y, d['z2'])], (0, 1, 0), True)
    ori('in:CONC', [(d['x1'], lo, d['z1']), (d['x1'], lo, d['z2']), (d['x1'], y, d['z2']), (d['x1'], y, d['z1'])], (-1, 0, 0), True)
    for z, n in ((d['z1'], -1), (d['z2'], 1)):   # 옆면: 바깥 끝 · 통로와 높이가 다른 곳
        if abs(z - (sz1 if n < 0 else sz2)) < .01 or not d.get('half'): ori('in:CONC', [(d['x1'], 0, z), (d['x2'], 0, z), (d['x2'], y, z), (d['x1'], y, z)], (0, 0, n), True)
    if any(abs(d['z1'] - a[0]) < .01 for a in S_['ais']): box('in:NOSE', d['x1'] - .003, d['x1'] + .05, y - .03, y + .003, d['z1'] + .02, d['z2'] - .02, 'DE')
    else: box('in:NOSE', d['x1'] - .003, d['x1'] + .035, y - .012, y + .003, d['z1'] + .02, d['z2'] - .02, 'DE')
def bar(a, b, r=.042): beam('in:ALU', a, b, r, r)
fx, fy = sx0 + .04, S_['rise'] + FL; cuts = [sz1] + [v for a in S_['ais'] for v in a] + [sz2]
for a, b in zip(cuts[::2], cuts[1::2]):   # 앞 난간
    a, b = a + .04, b - .04; [bar((fx, fy + h, a), (fx, fy + h, b), r) for h, r in ((.86, .045), (.58, .026), (.30, .026))]; n = max(2, round((b - a) / 1.3) + 1)
    for i in range(n): z = a + (b - a) * i / (n - 1); box('in:ALU', fx - .021, fx + .021, fy, fy + .86, z - .021, z + .021, 'D'); box('in:ALU', fx - .05, fx + .05, fy, fy + .008, z - .05, z + .05, 'D')
xs = [sx0 + .04] + [S_['x0'] + S_['first'] + S_['run'] * i for i in range(S_['tiers'] - 1)] + [IX - .05]
for z in (sz1 + .03, sz2 - .03):   # 양끝 난간: 단마다 기둥, 윗대는 비스듬히
    top = lambda x: S_['rise'] + FL + .90 + (x - xs[0]) * (S_['rise'] * (S_['tiers'] - 1)) / (xs[-2] - xs[0]) if x < xs[-2] else S_['rise'] * S_['tiers'] + FL + .90
    for a, b in zip(xs, xs[1:]): [bar((a, top(a) - e, z), (b, top(b) - e, z), r) for e, r in ((0, .045), (.32, .026), (.62, .026))]
    for i, x in enumerate(xs): y = S_['rise'] * min(i + 1, S_['tiers']) + FL; box('in:ALU', x - .021, x + .021, y, top(x), z - .021, z + .021, 'D')
ux, _z, uy = J['ANCHORS']['under']; box('in:FRAME', ux - .36, ux + .36, FL, 1.20, sz2, sz2 + .02, 'N'); box('in:PANEL', ux - .32, ux + .32, .05, 1.16, sz2 + .02, sz2 + .032, 'N', True); [box('in:BLACK', ux - .18, ux + .18, .30 + .05 * i, .325 + .05 * i, sz2 + .032, sz2 + .035, 'N') for i in range(6)]; box('in:ALU', ux + .20, ux + .28, .66, .70, sz2 + .032, sz2 + .06, 'N')
print('GYM extra: stand', len(TI))
