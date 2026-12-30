# 전기 · 소방 설계: 검토(부하 · 전압 강하 · 감지 면적 · 보행 거리)와 도면(E-101 · 102 전등 · 전열, E-201 단선 결선도 · 회로표, F-101 · 102 소방 평면, F-201 소방 계통도)
#   dorm_cad.py 가 설계 JSON 에 LIGHTS 가 있을 때 부른다. 좌표는 게임 로컬(x 동, z 남) → 도면(x, -z)
import math
VA_FL = 72; VA_OUT = 150   # 형광등 32W × 2 (안정기 포함) · 콘센트 1개 산정 부하
CU = 1 / 58.0
def loads(J):
    o = {}
    for l in J['LIGHTS']: k = ('LP-%d' % (l['lvl'] + 1), l['br']); o[k] = o.get(k, 0) + VA_FL * len(l['lamps'])
    for f, br in ((q[0], q[4]) for q in J['OUTLETS']): k = ('LP-%d' % (f + 1), br); o[k] = o.get(k, 0) + VA_OUT
    P1 = (J.get('META') or {}).get('p1', [4500, 2400])   # 전용 회로 부하 (주방 · 무대 …)
    for f in (1, 2): o[('LP-%d' % f, 'P1')] = P1[f - 1]; o[('LP-%d' % f, 'EM')] = 15 * sum(1 for g in J['GUIDES'] + J['EXITS'] + J['EMLS'] if g[0] == f - 1)
    return o
def runlen(J, lvl, x, z): p = J['PANEL_AT']['LP-%d' % (lvl + 1)]; return abs(p[0] - x) + abs(p[1] - z) + 3.4   # 배관 길이 (직각 + 위아래)
def check(J, chk, walk, G, inroom):
    L = loads(J); IX, IZ = J['IX'], J['IZ']
    for p in J['PANELS'][1:]:
        for id_, name, A, br, mm, note in p['rows']:
            va = L.get((p['id'], id_), 0); amp = va / 220.0; chk(amp <= A * .8, '%s %s %.1fA <= 80%% of %dA' % (p['id'], id_, amp, A)); chk(va > 0, '%s %s has load' % (p['id'], id_))
            pts = [(q[0], q[1]) for l in J['LIGHTS'] if l['lvl'] == p['lvl'] and l['br'] == id_ for q in l['lamps']] + [(o[1], o[2]) for o in J['OUTLETS'] if o[0] == p['lvl'] and o[4] == id_]
            if pts: far = max(runlen(J, p['lvl'], *q) for q in pts); dv = 2 * far * amp * CU / mm / 220 * 100; chk(dv <= 3, 'voltage drop %s %s %.2f%% <= 3%%' % (p['id'], id_, dv))
    for a, b in ((J['PANELS'][1], 'LP-1'), (J['PANELS'][2], 'LP-2')): tot = sum(v for k, v in L.items() if k[0] == b); chk(tot * .7 / (math.sqrt(3) * 380) <= 40, 'feeder %s %.1fA (수용률 0.7)' % (b, tot * .7 / (math.sqrt(3) * 380)))
    for r in J['ROOMS']:   # 방마다 전등 · 스위치 · 감지기, 스위치는 문 1.2m 안
        if r.get('stair') or r.get('stairTop'): continue
        l = next((q for q in J['LIGHTS'] if q['id'] == r['id']), None); chk(l is not None, 'light ' + r['id']); a = (r['x2'] - r['x1']) * (r['z2'] - r['z1'])
        if l:
            chk(all(r['x1'] < x < r['x2'] and r['z1'] < z < r['z2'] for x, z, _ in l['lamps']), 'lamps inside ' + r['id']); lx = len(l['lamps']) * 2 * 2900 * .55 * .7 / a; chk(lx >= (90 if r['fin'] in ('wet', 'ind', 'gen', 'dome', 'proj') else 200), 'illuminance %s %.0f lx' % (r['id'], lx))
            if r.get('door'): chk(min(abs(l['sw'][0] - x) for x in r['door']) < 1.2, 'switch beside the door ' + r['id'])
        d = [q for q in J['DETECT'] if q[0] == r['lvl'] and r['x1'] <= q[1] <= r['x2'] and r['z1'] <= q[2] <= r['z2']]; chk(d and a / len(d) <= 70, 'detector area %s %.0f m2 / %d' % (r['id'], a, len(d)))
        chk(all(math.hypot(q[1] - x, q[2] - z) > .5 for q in d for x, z, _ in (l['lamps'] if l else [])), 'detector clear of lamps ' + r['id'])
    for lvl in (0, 1):
        cells = [(-IX + i * G, -IZ + j * G) for i, j in walk[lvl]][::7]; h = [q for q in J['HYDRANT'] if q[0] == lvl]; ex = [q for q in J['EXTS'] if q[0] == lvl]; g = sorted(q[1] for q in J['GUIDES'] + J['EXITS'] if q[0] == lvl)
        chk(max(min(math.hypot(x - q[1], z - q[2]) for q in h) for x, z in cells) <= 25, 'hydrant radius 25 m, floor %d' % (lvl + 1)); chk(max(min(abs(x - q[1]) + abs(z - q[2]) for q in ex) for x, z in cells) <= 20, 'extinguisher walk 20 m, floor %d' % (lvl + 1)); chk(max(b - a for a, b in zip(g, g[1:])) <= 20, 'guide light spacing, floor %d' % (lvl + 1))
def draw(J, C):
    sheet, poly, plan, pdf, plt, R, P, Arc, OUT, W2, D2, INK, T = (C[k] for k in ('sheet', 'poly', 'plan', 'pdf', 'plt', 'Rectangle', 'Polygon', 'Arc', 'OUT', 'W2', 'D2', 'INK', 'T')); EC = dict(L1='#b0301f', L2='#1f5fb0', L3='#1d8a4a', L4='#8a3fa8', R1='#b0301f', R2='#1f5fb0', R3='#1d8a4a', L5='#a86a1a', P1='#8a3fa8'); L = loads(J); RC = J['META'].get('recv', [-3.70, True]); east = J['META'].get('exst') == 'E'
    lim = lambda a: (a.set_xlim(-W2 - 1.9, W2 + 2.9), a.set_ylim(-D2 - 3.4, D2 + 1.3))
    def base(a, l):
        poly(a, plan[l], 'x', 'y', dict(EXT='#c9d0d4', CORE='#d9dee1', STAIR='#eceff0'), .5)
        for r in J['ROOMS']:
            if r['lvl'] == l: a.text(r['x1'] + .15, -r['z1'] - .15 if not r['n'] else -r['z1'] - .15, r['name'], fontsize=7.5, color='#8b979d', va='top', zorder=3)
    def fl(a, x, y, rot, c):   # 형광등 32W × 2
        w, h = (.34, 1.24) if rot else (1.24, .34); a.add_patch(R((x - w / 2, y - h / 2), w, h, fc='w', ec=c, lw=1.0, zorder=7)); a.add_patch(plt.Circle((x, y), .15, fc=c, ec=c, zorder=8))
    def wire(a, p, q, c, ls='-', k=.12):   # 배관 배선 (활 모양) + 가닥 표시
        mx, my = (p[0] + q[0]) / 2 - (q[1] - p[1]) * k, (p[1] + q[1]) / 2 + (q[0] - p[0]) * k; t = [i / 14 for i in range(15)]; X = [(1 - u) ** 2 * p[0] + 2 * u * (1 - u) * mx + u * u * q[0] for u in t]; Y = [(1 - u) ** 2 * p[1] + 2 * u * (1 - u) * my + u * u * q[1] for u in t]; a.plot(X, Y, color=c, lw=.9, ls=ls, zorder=5)
        dx, dy = X[8] - X[6], Y[8] - Y[6]; n = math.hypot(dx, dy) or 1
        for i in (-1, 0, 1): cx, cy = X[7] + dx / n * i * .07, Y[7] + dy / n * i * .07; a.plot([cx - dy / n * .1 - dx / n * .04, cx + dy / n * .1 + dx / n * .04], [cy + dx / n * .1 - dy / n * .04, cy - dx / n * .1 + dy / n * .04], color=c, lw=.7, zorder=6)
    def outl(a, x, y, ry, c): nx, ny = math.sin(ry), -math.cos(ry); x += nx * .16; y += ny * .16; a.add_patch(plt.Circle((x, y), .14, fc='w', ec=c, lw=1.0, zorder=7)); [a.plot([x + s * .05 * ny - nx * .14 * 0 - .10 * nx, x + s * .05 * ny + .10 * nx], [y - s * .05 * nx - .10 * ny, y - s * .05 * nx + .10 * ny], color=c, lw=.9, zorder=8) for s in (-1, 1)]
    def panel(a, id_, l):
        x, z, ry, f = J['PANEL_AT'][id_]
        if f == l: nx, ny = math.sin(ry), -math.cos(ry); w = .8 if id_ == 'MP' else .55; q = (abs(nx) * .22 + abs(ny) * w, abs(ny) * .22 + abs(nx) * w); cx, cy = x + nx * .11, -z + ny * .11; a.add_patch(R((cx - q[0] / 2, cy - q[1] / 2), *q, fc=INK, ec=INK, zorder=9)); a.text(cx + nx * .45, cy + ny * .32, id_, fontsize=8.5, weight='bold', color=INK, zorder=9, ha='left' if nx > 0 else 'center', va='center')
    for l in (0, 1):   # ── E-10x 전등 · 전열 평면 ──
        f, a = sheet('%d층 전등 · 전열 평면도' % (l + 1), 'E-10%d' % (l + 1), '1/75'); base(a, l); pan = J['PANEL_AT']['LP-%d' % (l + 1)]; [panel(a, k, l) for k in J['PANEL_AT']]
        last = {}
        for q in J['LIGHTS']:
            if q['lvl'] != l: continue
            c = EC[q['br']]; pts = [(x, -z) for x, z, _ in q['lamps']]; [fl(a, x, -z, rot, c) for x, z, rot in q['lamps']]; s = (q['sw'][0], -q['sw'][1]); sx, sy = s[0] + math.sin(q['sw'][2]) * .14, s[1] - math.cos(q['sw'][2]) * .14
            a.add_patch(plt.Circle((sx, sy), .085, fc=c, ec=c, zorder=9)); a.text(sx + .12, sy + .1, q['br'] + ('₃' if len(pts) > 4 else ''), fontsize=6.5, color=c, zorder=9); od = sorted(pts, key=lambda p: (round((p[0] - s[0]) ** 2 + (p[1] - s[1]) ** 2, 3))); prev = (sx, sy)
            rest = od[:]
            while rest: n = min(rest, key=lambda p: math.hypot(p[0] - prev[0], p[1] - prev[1])); rest.remove(n); wire(a, prev, n, c); prev = n
            near = min(od, key=lambda p: abs(p[1])); hub = last.get(q['br']); target = hub or (pan[0], -pan[1]); (not q['id'].startswith('corr')) and wire(a, (near[0], near[1]), (near[0] * .97, 0.35 if near[1] > 0 else -.35), c, '--', .05)
        for i, br in enumerate(('L1', 'L2', 'L3', 'L4')):   # 복도 천장 배관 (분전반 → 회로)
            y = .62 - i * .10; xs = [q['lamps'][0][0] for q in J['LIGHTS'] if q['lvl'] == l and q['br'] == br]; a.plot([min(min(xs), pan[0] + .4), max(max(xs), pan[0])], [y, y], color=EC[br], lw=.9, ls=(0, (7, 2)), zorder=5)
        for q in J['OUTLETS']: q[0] == l and outl(a, q[1], -q[2], q[3], EC[q[4]]) or (q[0] == l and a.text(q[1] + math.sin(q[3]) * .42, -q[2] - math.cos(q[3]) * .42, q[4], fontsize=6.2, color=EC[q[4]], ha='center', va='center', zorder=9))
        y = -D2 - 1.3; x = -W2; a.text(x, y + .55, '범 례', fontsize=9.5, weight='bold', color=INK)
        fl(a, x + .7, y, 0, INK); a.text(x + 1.5, y, '형광등 FL 32W × 2', fontsize=8, va='center'); a.add_patch(plt.Circle((x + 5.4, y), .085, fc=INK)); a.text(x + 5.7, y, '텀블러 스위치 (1.2m)', fontsize=8, va='center'); outl(a, x + 9.9, y + .16, 0, INK); a.text(x + 10.3, y, '2구 접지 콘센트 (0.3m)', fontsize=8, va='center'); a.add_patch(R((x + 14.4, y - .11), .55, .22, fc=INK)); a.text(x + 15.2, y, '분전반', fontsize=8, va='center'); wire(a, (x + 17.2, y), (x + 18.4, y), INK); a.text(x + 18.6, y, 'IV 2.5㎟ × 3 (PVC 16C 매입)', fontsize=8, va='center')
        rows = next(p for p in J['PANELS'] if p['id'] == 'LP-%d' % (l + 1))['rows']
        for i, q in enumerate(rows[:7]): a.text(x + (i % 4) * 5.7, y - .75 - (i // 4) * .45, '%s  %s — %s VA' % (q[0], q[1], '{:,}'.format(int(L.get(('LP-%d' % (l + 1), q[0]), 0)))), fontsize=7.6, color=EC.get(q[0], INK))
        lim(a); f.savefig(OUT + '/elec_%df.png' % (l + 1), dpi=110); pdf.savefig(f); plt.close(f)
    f, a = sheet('분전반 단선 결선도 · 회로표', 'E-201', '없음'); a.set_xlim(0, 100); a.set_ylim(0, 68)   # ── E-201 ──
    def bk(x, y, t, c=INK): a.plot([x, x], [y + 1.1, y + .5], color=c, lw=1.2); a.plot([x, x + .55], [y - .35, y + .55], color=c, lw=1.4); a.plot([x, x], [y - .4, y - 1.1], color=c, lw=1.2); a.text(x + .8, y, t, fontsize=7.2, va='center', color=c)
    a.plot([50, 50], [67, 64.4], color=INK, lw=1.6); a.text(50.8, 66.2, '저압 인입 3φ 4W 380/220V 60Hz · ' + J['PANELS'][0]['feed'], fontsize=8.5, va='center'); a.add_patch(plt.Circle((50, 63.4), 1.0, fc='w', ec=INK, lw=1.2)); a.text(50, 63.4, 'WH', fontsize=7.5, ha='center', va='center'); a.plot([50, 50], [62.4, 61.6], color=INK, lw=1.6); bk(50, 60.5, J['PANELS'][0]['main']); a.plot([50, 50], [59.4, 57.6], color=INK, lw=1.6); a.plot([14, 88], [57.6, 57.6], color=INK, lw=2.6); a.text(8.5, 57.6, 'MP', fontsize=12, weight='bold', va='center'); a.plot([14, 14], [57.6, 56.4], color=INK, lw=1); a.text(14, 55.9, '접지 E1 10Ω 이하', fontsize=7.5, ha='center', va='top')
    for i, (q, x) in enumerate(zip(J['PANELS'][0]['rows'], (27, 72, 48, 60))): c = '#b0301f' if '적색' in q[3] else INK; a.plot([x, x], [57.6, 55.4], color=c, lw=1.2); bk(x, 54.3, '%s %dA' % (q[3].replace(' 적색', ''), q[2]), c); a.text(x + .8, 52.6, '%s %s' % (q[0], q[1]), fontsize=7.6, color=c)
    for p, x0 in ((J['PANELS'][1], 4), (J['PANELS'][2], 53)):
        X = 27 if p['id'] == 'LP-1' else 72; a.plot([X, X], [53.2, 48.6], color=INK, lw=1.4); a.text(X + .8, 50.4, p['feed'], fontsize=7.4); bk(X, 47.5, p['main']); a.plot([X, X], [46.4, 45], color=INK, lw=1.4); n = len(p['rows']); st = 42.0 / n; a.plot([x0 + .5, x0 + .5 + st * (n - 1)], [45, 45], color=INK, lw=2.6); a.text(x0 - .6, 46.2, p['id'], fontsize=12, weight='bold')
        for i, q in enumerate(p['rows']): x = x0 + .5 + i * st; c = '#b0301f' if '적색' in q[3] else '#1f5fb0' if 'ELB' in q[3] else INK; a.plot([x, x], [45, 43.4], color=c, lw=1.2); bk(x, 42.3, '%dA' % q[2], c); a.plot([x, x], [41.2, 39.4], color=c, lw=1.2); a.add_patch(plt.Circle((x, 38.6), .8, fc='w', ec=c, lw=1)); a.text(x, 38.6, q[0], fontsize=6.6, ha='center', va='center', color=c)
        y = 35.4; cols = (0, 4.2, 23.6, 27.6, 36.4, 40.2, 44.2); [a.text(x0 + cx, y, t, fontsize=7.8, weight='bold', color=INK) for cx, t in zip(cols, ('회로', '부하 이름', '정격', '차단기', '전선', 'VA', 'A'))]; a.plot([x0 - .4, x0 + 46.6], [y - .7] * 2, color=INK, lw=.9)
        for i, q in enumerate(p['rows']): va = L.get((p['id'], q[0]), 0); yy = y - 2.2 - i * 2.2; [a.text(x0 + cx, yy, t, fontsize=7.6, color=INK) for cx, t in zip(cols, (q[0], q[1], '%dA' % q[2], q[3], '%g㎟' % q[4], '{:,}'.format(int(va)), '%.1f' % (va / 220)))]; a.plot([x0 - .4, x0 + 46.6], [yy - .7] * 2, color='#c4ccd0', lw=.5)
        tot = sum(v for k, v in L.items() if k[0] == p['id']); a.text(x0, y - 2.6 - n * 2.2, '합계 %s VA · 수용률 0.7 → %s VA · 간선 %.1f A (50A 이내)' % ('{:,}'.format(int(tot)), '{:,}'.format(int(tot * .7)), tot * .7 / (math.sqrt(3) * 380)), fontsize=8.4, weight='bold', color=INK)
    a.text(4, 8.6, '주 1) 물 쓰는 곳과 콘센트 회로는 누전차단기(30mA · 0.03초)로 보호한다.   2) 수신기 · 유도등 회로는 전용 · 적색 차단기로 하고 「끄지 마시오」 표지를 붙인다.\n    3) 전등 · 전열 IV 2.5㎟ 합성수지관 매입, 비상 회로 HIV 내화 배선.   4) 전압 강하는 분기 회로 3% 이내 (CAD 검토 통과).', fontsize=8, va='top', color=INK, linespacing=1.7); f.savefig(OUT + '/elec_single_line.png', dpi=110); pdf.savefig(f); plt.close(f)
    RED = '#c02a1c'; GR = '#1a7a40'
    def det(a, x, y, k):
        if k == 'smk': a.add_patch(R((x - .20, y - .20), .40, .40, fc='w', ec=RED, lw=1.1, zorder=8)); a.text(x, y - .01, 'S', fontsize=8, ha='center', va='center', color=RED, zorder=9)
        else:
            a.add_patch(Arc((x, y - .08), .44, .44, theta1=0, theta2=180, color=RED, lw=1.3, zorder=8)); a.plot([x - .22, x + .22], [y - .08] * 2, color=RED, lw=1.3, zorder=8)
            if k == 'fix': a.plot([x, x], [y - .08, y + .14], color=RED, lw=1.2, zorder=8)
    def tri(a, x, y): a.add_patch(P([(x - .2, y - .16), (x + .2, y - .16), (x, y + .2)], closed=True, fc='w', ec=RED, lw=1.1, zorder=8)); a.text(x, y - .05, '소', fontsize=5.5, ha='center', va='center', color=RED, zorder=9)
    def hyd(a, x, y): a.add_patch(R((x - .36, y - .11), .72, .22, fc='w', ec=RED, lw=1.2, zorder=8)); a.add_patch(P([(x - .36, y - .11), (x + .36, y - .11), (x + .36, y + .11)], closed=True, fc=RED, ec=RED, zorder=8)); [(a.add_patch(plt.Circle((x - .3 + i * .3, y - .36), .13, fc='w', ec=RED, lw=.9, zorder=8)), a.text(x - .3 + i * .3, y - .365, t, fontsize=5.6, ha='center', va='center', color=RED, zorder=9)) for i, t in enumerate('PBL')]
    def exitl(a, x, y): a.add_patch(plt.Circle((x, y), .17, fc=GR, ec=GR, zorder=8)); a.plot([x - .12, x + .12], [y - .12, y + .12], color='w', lw=1.1, zorder=9); a.plot([x - .12, x + .12], [y + .12, y - .12], color='w', lw=1.1, zorder=9)
    def guide(a, x, y): a.add_patch(R((x - .22, y - .1), .44, .2, fc='w', ec=GR, lw=1.1, zorder=8)); a.annotate('', (x + .18, y), (x - .18, y), arrowprops=dict(arrowstyle='<->', color=GR, lw=.9, shrinkA=0, shrinkB=0), zorder=9)
    def eml(a, x, y): [a.add_patch(plt.Circle((x + s * .11, y), .10, fc='#f2c230', ec=INK, lw=.8, zorder=8)) for s in (-1, 1)]
    for l in (0, 1):   # ── F-10x 소방 평면 ──
        f, a = sheet('%d층 소방 설비 평면도' % (l + 1), 'F-10%d' % (l + 1), '1/75'); base(a, l); H = next(q for q in J['HYDRANT'] if q[0] == l); hx, hy = H[1], -H[2]; pts = [(q[1], -q[2], q[3]) for q in J['DETECT'] if q[0] == l]
        for side in (1, -1):   # 감지기 배선 (송배전식): 방 줄마다 한 바퀴 돌아 발신기함으로
            ps = sorted([p for p in pts if (p[1] > .5) == (side > 0) and abs(p[1]) > .5]); ps and [a.plot([p[0], q[0]], [p[1], q[1]], color=RED, lw=.8, ls=(0, (6, 2)), zorder=5) for p, q in zip(ps, ps[1:])]; n = min(ps, key=lambda p: abs(p[0] - hx)); a.plot([n[0], n[0], hx], [n[1], .55 * side, .55 * side], color=RED, lw=.8, ls=(0, (6, 2)), zorder=5)
        cs = sorted([p for p in pts if abs(p[1]) <= .5]); a.plot([cs[0][0], cs[-1][0]], [0, 0], color=RED, lw=.8, ls=(0, (6, 2)), zorder=5); a.plot([hx, hx], [-.55, hy], color=RED, lw=1.0, zorder=5); [det(a, *p) for p in pts]; hyd(a, hx, hy - .13)
        for q in J['EXTS']: q[0] == l and tri(a, q[1], -q[2])
        for q in J['EXITS']: q[0] == l and exitl(a, q[1] - (.25 if q[1] > 9 else -.25 if q[1] < -9 else 0), -q[2] + (.3 if q[2] > 5 else 0))
        for q in J['GUIDES']: q[0] == l and guide(a, q[1], -q[2] - math.cos(q[3]) * .16)
        for q in J['EMLS']: q[0] == l and eml(a, q[1], -q[2] - math.cos(q[3]) * .16)
        if not l: a.add_patch(R((-10.72, -RC[0] - .30), .22, .6, fc=RED, ec=RED, zorder=9)); a.text(-10.4, -RC[0] - .95, 'P형 1급\n수신기 (5회로)', fontsize=7.5, color=RED, va='center', zorder=9); a.plot([-10.5, -10.0, -10.0, hx], [-RC[0] - .15, -RC[0] - .15, .75, .75], color=RED, lw=1.1, zorder=5); RC[1] and a.add_patch(plt.Circle((10.30, -4.75), .2, fc='w', ec=RED, lw=1.2, zorder=8)); RC[1] and a.text(10.30, -4.75, '자', fontsize=6, ha='center', va='center', color=RED, zorder=9)
        for (tx, ty, dx) in ((((-W2, 0, -1), (0, 0, 0)) if not l else ((W2, 0, 1), (0, 0, 0))) if east else ((0, -D2, 0), (W2, 0, 1)) if not l else ((-W2, 0, -1), (0, 0, 0))): a.annotate('', (tx + dx * .9, ty - (.9 if dx == 0 and not l else 0)), (tx - dx * .9, ty + (.9 if dx == 0 and not l else 0)), arrowprops=dict(arrowstyle='-|>', color=GR, lw=2.0), zorder=9) if dx or not l else None
        y = -D2 - 1.3; x = -W2; a.text(x, y + .55, '범 례', fontsize=9.5, weight='bold', color=INK); items = [(lambda q, w: det(a, q, w, 'smk'), '연기 감지기 (광전식 2종)'), (lambda q, w: det(a, q, w, 'dif'), '차동식 열감지기 (2종)'), (lambda q, w: det(a, q, w, 'fix'), '정온식 열감지기 (특종 70℃)'), (lambda q, w: hyd(a, q, w + .12), '옥내소화전함 + 발신기(P) · 경종(B) · 표시등(L)'), (lambda q, w: tri(a, q, w), '분말 소화기 3.3kg'), (lambda q, w: exitl(a, q, w), '피난구유도등'), (lambda q, w: guide(a, q, w), '복도통로유도등 (1m 이하)'), (lambda q, w: eml(a, q, w), '비상조명등 (축전지 20분)')]
        for i, (fn, t) in enumerate(items): qx, qy = x + .4 + (i % 4) * 5.8, y - (i // 4) * .75; fn(qx, qy); a.text(qx + .55, qy, t, fontsize=8, va='center')
        a.text(x, y - 1.6, '경계 구역 %d · 배선 HIV 1.5㎟ × 2~7 (감지기 송배전식, 말단 저항 10kΩ) · 소화전 반경 25m · 소화기 보행 거리 20m 이내 · 녹색 화살표 = 피난 방향' % (l + 1), fontsize=8.4, color=INK); lim(a); f.savefig(OUT + '/fire_%df.png' % (l + 1), dpi=110); pdf.savefig(f); plt.close(f)
    f, a = sheet('소방 설비 계통도', 'F-201', '없음'); a.set_xlim(0, 100); a.set_ylim(0, 68)   # ── F-201 ──
    for y, t in ((12, '1층 바닥'), (32, '2층 바닥'), (52, '지붕')): a.plot([4, 96], [y, y], color=INK, lw=1.2); a.text(4, y + .6, t, fontsize=9, color=INK)
    a.add_patch(R((8, 16), 9, 12, fc='w', ec=RED, lw=1.6)); a.text(12.5, 22, 'P형 1급\n화재 수신기\n5회로\n(축전지 60분)', fontsize=9, ha='center', va='center', color=RED); a.plot([6, 6, 8], [9, 20, 20], color=INK, lw=1.2); a.text(6, 7.4, '전용 회로 FP 20A (MP)', fontsize=8, ha='left')
    a.plot([17, 40], [22, 22], color=RED, lw=1.4); a.text(28, 22.6, 'HIV 1.5㎟ × 9 (28C)', fontsize=8, ha='center', color=RED); a.plot([40, 40], [22, 42], color=RED, lw=1.4); a.text(39.4, 33, 'HIV 1.5㎟ × 7 (22C)', fontsize=8, rotation=90, ha='right', va='center', color=RED); BL = '#1f5fb0'
    a.plot([52, 52], [4, 50], color=BL, lw=2.4); a.text(52.8, 5, '옥내소화전 입상관 50A — 본관 소화 펌프(지하)에서 분기', fontsize=8.5, color=BL); a.plot([52, 52], [50, 51], color=BL, lw=2.4)
    for l, y in ((0, 12), (1, 32)):
        a.add_patch(R((44, y + 5), 7, 10, fc='w', ec=RED, lw=1.6)); a.text(47.5, y + 7.6, '옥내소화전\n40A · 호스 15m×2', fontsize=6.8, ha='center', va='center', color=RED); a.plot([51, 52], [y + 8] * 2, color=BL, lw=2)
        for i, t in enumerate('PBL'): a.add_patch(plt.Circle((45.4 + i * 2.1, y + 13), .8, fc='w', ec=RED, lw=1.1)); a.text(45.4 + i * 2.1, y + 13, t, fontsize=7.5, ha='center', va='center', color=RED)
        a.plot([40, 44], [y + 10] * 2, color=RED, lw=1.4); D_ = [q for q in J['DETECT'] if q[0] == l]; a.plot([47.5, 47.5, 92], [y + 15, y + 17, y + 17], color=RED, lw=1); X = 56; tot = {}
        for q in D_: tot[q[3]] = tot.get(q[3], 0) + 1
        for k, t in (('smk', '연기'), ('dif', '차동식'), ('fix', '정온식')):
            a.plot([X, X], [y + 17, y + 14.6], color=RED, lw=1)
            if k == 'smk': a.add_patch(R((X - .9, y + 12.8), 1.8, 1.8, fc='w', ec=RED, lw=1.2)); a.text(X, y + 13.7, 'S', fontsize=9, ha='center', va='center', color=RED)
            else: a.add_patch(Arc((X, y + 12.9), 2.2, 3.2, theta1=0, theta2=180, color=RED, lw=1.4)); a.plot([X - 1.1, X + 1.1], [y + 12.9] * 2, color=RED, lw=1.4); k == 'fix' and a.plot([X, X], [y + 12.9, y + 14.5], color=RED, lw=1.3)
            a.text(X, y + 11.4, '%s × %d' % (t, tot.get(k, 0)), fontsize=8, ha='center', color=INK); X += 9
        a.text(86, y + 15.6, '말단 저항 10kΩ', fontsize=8, color=RED); g = lambda n: sum(1 for q in J[n] if q[0] == l); a.text(56, y + 6.2, '피난구유도등 %d · 통로유도등 %d · 비상조명등 %d · 소화기 %d%s' % (g('EXITS'), g('GUIDES'), g('EMLS'), g('EXTS'), ' · 주방 자동확산소화기 1' if not l else ''), fontsize=9, color=GR); a.text(56, y + 3.6, '회로 EM 20A (LP-%d) · HIV 2.5㎟' % (l + 1), fontsize=8, color=INK)
    a.text(4, 64, '동작 순서: 감지기 또는 발신기 작동 → 수신기 화재등 · 지구등 점등, 주음향 → 두 층 경종 울림 · 표시등 점멸 → 확인 뒤 「음향 정지」 → 원인 제거 뒤 「복구」', fontsize=9.5, color=INK, weight='bold'); f.savefig(OUT + '/fire_riser.png', dpi=110); pdf.savefig(f); plt.close(f)
