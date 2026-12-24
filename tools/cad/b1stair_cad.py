# 본관 지하 계단실 CAD (b1_cad.py 가 부른다): 설계 JSON(b1Stair.js → b1stair_json.mjs) → 솔리드(벽 · 칸막이벽 · 디딤판 24단 · 계단참 · 바닥) → 단 치수 · 머리 위 · 문 여닫이 · 통로 · 위아래 맞물림 검사 → 평면도 A-102 · 단면도 A-202
#   좌표: 본관(M) = 1층 바닥 0. 지하 1층 도면(b1)과는 OFF 만큼 옮기기만 한 같은 방향이다
import FreeCAD as App, Part, json, math, os
from matplotlib.patches import Polygon, Rectangle, Arc
V = App.Vector
def B(x1, x2, y1, y2, z1, z2): return Part.makeBox((x2 - x1) * 1000, (z2 - z1) * 1000, (y2 - y1) * 1000, V(x1 * 1000, -z2 * 1000, y1 * 1000))
def solids(J):
    S, O = J['S'], J['OFF']; w, t = S['WT'], S['RISE']; bot, land, slab = S['BOT'], S['LAND'], S['SLAB']; out = dict(WALL=[], STEP=[], SLAB=[], UP=[])
    ring = B(S['x1'] - w, S['x2'] + w, bot, -.001, S['zN'] - w, S['zS'] + w).cut(B(S['x1'], S['x2'], bot - .1, .1, S['zN'], S['zS'])); d = J['DOOR']; ring = ring.cut(B(d['x'] - d['w'] / 2, d['x'] + d['w'] / 2, bot, bot + d['h'], S['zN'] - w - .1, S['zN'] + .1)); out['WALL'] += [ring, B(S['p1'], S['p2'], bot, 0, S['zA'], S['zB']), B(S['p2'], S['x2'], bot, -slab, S['zA'], S['zA'] + .1)]
    for i in range(int(S['N'])):   # 첫째 비행(동쪽 반 · 남쪽으로 내려감) · 둘째 비행(서쪽 반 · 북쪽으로 내려감): 디딤판 + 18cm 두께 경사 슬래브
        z = S['zA'] + S['RUN'] * i; y = -t * (i + 1); out['STEP'].append(B(S['p2'], S['x2'], y - .20, y, z, z + S['RUN'])); q = S['zB'] - S['RUN'] * i; v = land - t * (i + 1); out['STEP'].append(B(S['x1'], S['p1'], v - .20 if i < S['N'] - 1 else v - .10, v, q - S['RUN'], q))
    out['SLAB'] += [B(S['x1'] - w, S['x2'] + w, land - .20, land, S['zB'], S['zS'] + w), B(S['x1'] - w, S['x2'] + w, bot - .25, bot, S['zN'] - w, S['zS'] + w), B(S['x1'] - w, S['x2'] + w, -slab, 0, -3.6, S['zA']), B(S['x1'] - w, S['x2'] + w, -.25, 0, S['zS'], S['zS'] + 1.2)]
    for i in range(int(S['N'])):   # 위층 계단 (본관 · 그대로): 서쪽 반 = 오름 첫째 비행, 동쪽 반 = 오름 둘째 비행 (머리 위 높이 · 단면도용)
        z = S['zA'] + S['RUN'] * i; out['UP'] += [B(S['x1'], S['p1'], t * (i + 1) - .20, t * (i + 1), z, z + S['RUN']), B(S['p2'], S['x2'], 3.6 - t * (i + 1) - .20 + t, 3.6 - t * (i + 1) + t, z, z + S['RUN'])]
    out['UP'].append(B(S['x1'] - w, S['x2'] + w, 1.6, 1.8, S['zB'], S['zS'] + w)); return out
def check(J, B1, chk, bounds):
    S, O, d, g = J['S'], J['OFF'], J['DOOR'], J['GATE']; r, t, n = S['RISE'], S['RUN'], S['N']; SO = solids(J)
    for k, l in SO.items(): [chk(s.isValid() and s.Volume > 0, 'stair solid ' + k) for s in l]
    chk(abs(2 * n * r - S['H']) < 1e-6, 'stair height %.3f' % (2 * n * r)); chk(.60 <= 2 * r + t <= .66, 'stair pitch 2R+T %.2f' % (2 * r + t)); chk(r <= .16 and t >= .26, 'school riser/tread %.2f/%.2f' % (r, t))
    chk(min(S['x2'] - S['p2'], S['p1'] - S['x1']) >= 1.5, 'flight width'); chk(S['zS'] - S['zB'] >= 1.5, 'landing depth %.2f' % (S['zS'] - S['zB'])); chk(abs(S['LAND']) <= 3, 'landing within 3 m')
    # 머리 위: 디딤판마다 위층 계단 · 슬래브 밑면까지 (피난 계단 2.1m 이상)
    ups = [(b.BoundBox.XMin / 1000, b.BoundBox.XMax / 1000, -b.BoundBox.YMax / 1000, -b.BoundBox.YMin / 1000, b.BoundBox.ZMin / 1000) for b in SO['UP'] + [SO['SLAB'][2]]]; low = 9
    for w in J['WALKS']:
        for i in range(25):
            z = w['z1'] + (w['z2'] - w['z1']) * (i + .5) / 25; y = max(w['y1'], w['y2']) if not w.get('stair') else (S['LAND'] if w['b1'] == 'f2' else 0) - r * math.ceil(((z - S['zA']) if w['b1'] == 'f1' else (S['zB'] - z)) / t - 1e-6)
            for x in (w['x1'] + .15, (w['x1'] + w['x2']) / 2, w['x2'] - .15): h = min([q[4] - y for q in ups if q[0] < x < q[1] and q[2] < z < q[3] and q[4] > y + .5] + [9]); low = min(low, h); chk(h >= 2.1, 'headroom %.2f at %s %.2f,%.2f' % (h, w['b1'], x, z))
    # 문: 방화문 두 짝이 전실 쪽으로 열리는 자리 · 쇠창살문이 계단 위로 열리는 자리
    hit = lambda a, b, e=.01: a[0] < b[1] - e and a[1] > b[0] + e and a[2] < b[3] - e and a[3] > b[2] + e; kit = [(k, [k['x'] - k['c'][0], k['x'] + k['c'][0], k['z'] - k['c'][1], k['z'] + k['c'][1]]) for k in J['KIT'] if k.get('c')]
    sw = [d['x'] - d['w'] / 2, d['x'] + d['w'] / 2, d['z'], d['z'] + d['lw'] + .06]; [chk(not hit(sw, b), 'fire door swing vs %s' % k['m']) for k, b in kit]; chk(S['zA'] - sw[3] >= 1.2, 'lobby between door swing and steps %.2f' % (S['zA'] - sw[3])); chk(abs(d['w'] - 2 * d['lw'] - .13) < .02, 'fire door leaves fill the opening')
    gs = [g['hx'], g['hx'] + .06, g['z'], g['z'] + g['len']]; chk(gs[0] > S['p2'] and gs[3] < S['zB'], 'gate swing inside the flight'); chk(g['len'] >= 1.0, 'gate clear width %.2f' % g['len']); chk(g['z'] < S['zA'], 'gate stands before the first step')
    for i, (a, p) in enumerate(kit):
        [chk(not hit(p, q), 'overlap %s | %s' % (a['m'], c['m'])) for c, q in kit[i + 1:]]; chk(p[0] >= S['x1'] - .01 and p[1] <= S['x2'] + .01 and p[2] >= S['zN'] - .01 and p[3] <= S['zA'] + .01, 'in lobby %s' % a['m'])
    # 위아래 맞물림: 지하 1층 평면의 방화문 · 계단실 칸, 본관 1층의 계단 칸
    sd, st = B1['STAIR_DOOR'], B1['STAIR']; chk(abs(d['x'] - O['x'] - sd['x']) < .001 and abs(d['z'] - O['z'] - sd['z']) < .001 and d['w'] == sd['w'] and d['h'] == sd['h'], 'fire door is the same door on both floors'); chk(abs(S['BOT'] - O['y']) < 1e-6, 'lobby floor = basement floor')
    chk(st['x1'] <= S['x1'] - O['x'] and st['x2'] >= S['x2'] - O['x'] and st['z1'] <= S['zN'] - O['z'] + 1e-6 and st['z2'] >= S['zS'] - O['z'], 'stair cell holds the stairwell'); chk(S['x1'] >= 1.6 and S['x2'] <= 7.4 and S['zS'] <= 5.7, 'inside the 1F stair room')
    print('stair headroom min %.2f m' % low); return SO
def dim(a, p, q, t, off=(0, 0), rot=0, c='#8a3b2a', fs=8):
    p, q = (p[0] + off[0], p[1] + off[1]), (q[0] + off[0], q[1] + off[1]); a.annotate('', p, q, arrowprops=dict(arrowstyle='<->', color=c, lw=.8, shrinkA=0, shrinkB=0)); a.text((p[0] + q[0]) / 2 - (.09 if rot else 0), (p[1] + q[1]) / 2 + (0 if rot else .07), t, ha='center', va='center' if rot else 'bottom', rotation=rot, fontsize=fs, color=c)
def sheets(J, SO, sheet, save, INK='#1b2a3a'):
    S, d, g = J['S'], J['DOOR'], J['GATE']; mm = lambda m: '{:,}'.format(int(round(m * 1000))); N = int(S['N']); w = S['WT']
    def fig(t, no, x, y): f, a = sheet(t, no, '1/50'); a.set_xlim(*x); a.set_ylim(*y); return f, a
    # ── A-102 세 높이의 평면 ──
    f, a = fig('중앙 계단실 평면도 (1층 · 계단참 -1.8m · 지하 1층)', 'A-102', (-1.2, 26.2), (-8.0, 5.2))
    def R(ox, x1, x2, z1, z2, **k): a.add_patch(Rectangle((ox + x1, -z2), x2 - x1, z2 - z1, **k))
    def frame(ox, up): [R(ox, *q, fc='#55656f', ec=INK, lw=.7, zorder=4) for q in ((S['x1'] - w, S['x1'], -1.95 if not up else 0, S['zS'] + w), (S['x2'], S['x2'] + w, -1.95 if not up else 0, S['zS'] + w), (S['x1'] - w, S['x2'] + w, S['zS'], S['zS'] + w), (S['p1'], S['p2'], S['zA'], S['zB']))]
    def flight(ox, x1, x2, dn, lab, c='#dfe6ea'):
        for i in range(N): R(ox, x1, x2, S['zA'] + i * S['RUN'], S['zA'] + (i + 1) * S['RUN'], fc=c, ec=INK, lw=.6, zorder=3)
        x = ox + (x1 + x2) / 2; a.annotate('', (x, -(S['zB'] - .12) if dn else -(S['zA'] + .12)), (x, -(S['zA'] + .12) if dn else -(S['zB'] - .12)), arrowprops=dict(arrowstyle='-|>', color=INK, lw=1.2), zorder=6); a.text(x, -(S['zA'] + S['zB']) / 2, lab, ha='center', va='center', fontsize=9, weight='bold', color=INK, zorder=7, bbox=dict(fc='#ffffffd0', ec='none', pad=1.5))
    o1, o2, o3 = -1.5, 7.2, 15.9; [a.text(o + 4.5, 4.35, t, ha='center', fontsize=12, weight='bold', color=INK) for o, t in ((o1, '1층 (바닥 ±0)'), (o2, '계단참 (-1,800)'), (o3, '지하 1층 전실 (-3,600)'))]
    R(o1, S['x1'] - w, S['x2'] + w, -3.6, S['zA'], fc='#f1efe6', ec='none', zorder=1); frame(o1, 1); flight(o1, S['x1'], S['p1'], 0, '2층으로\n오름 12단', '#f4f1e4'); flight(o1, S['p2'], S['x2'], 1, '지하로\n내림 12단'); a.text(o1 + 4.5, 1.9, '1층 복도', ha='center', fontsize=9, color=INK)
    R(o1, g['x1'], g['x2'], g['z'] - .03, g['z'] + .03, fc='#c02020', ec='#c02020', zorder=8); a.text(o1 + 6.1, -.02, '쇠창살 문 (B-07)', ha='center', fontsize=8, color='#c02020', zorder=9); a.plot([o1 + g['hx']] * 2, [-g['z'], -(g['z'] + g['len'])], color='#c02020', lw=1.6, zorder=8); a.add_patch(Arc((o1 + g['hx'], -g['z']), 2 * g['len'], 2 * g['len'], theta1=270, theta2=360, color='#c02020', lw=.6, zorder=8))
    R(o2, S['x1'], S['x2'], S['zB'], S['zS'], fc='#f1efe6', ec='none', zorder=1); frame(o2, 0); flight(o2, S['p2'], S['x2'], 1, '첫째 비행\n12단 × 150'); flight(o2, S['x1'], S['p1'], 0, '둘째 비행\n12단 × 150'); a.text(o2 + 4.5, -(S['zB'] + S['zS']) / 2, '계단참', ha='center', va='center', fontsize=9, color=INK)
    a.annotate('', (o2 + 3.0, -(S['zB'] - .12)), (o2 + 3.0, -(S['zA'] + .12)), arrowprops=dict(arrowstyle='<|-', color='#8a8f94', lw=.6), zorder=5)
    R(o3, S['x1'], S['x2'], S['zN'], S['zA'], fc='#f1efe6', ec='none', zorder=1); frame(o3, 0); flight(o3, S['x1'], S['p1'], 0, '계단참으로\n오름 12단'); R(o3, S['p2'], S['x2'], S['zA'], S['zB'], fc='#e8e4d8', ec=INK, lw=.6, hatch='//', zorder=2); a.text(o3 + 6.0, -2.3, '계단 밑 창고', ha='center', va='center', fontsize=9, color=INK, zorder=7, bbox=dict(fc='#ffffffd0', ec='none', pad=1.5))
    [R(o3, *q, fc='#55656f', ec=INK, lw=.7, zorder=4) for q in ((S['x1'] - w, d['x'] - d['w'] / 2, S['zN'] - w, S['zN']), (d['x'] + d['w'] / 2, S['x2'] + w, S['zN'] - w, S['zN']))]; a.text(o3 + 2.9, 1.0, '전실', ha='center', fontsize=10, weight='bold', color=INK)
    for s in (-1, 1): h = d['x'] + s * (d['w'] / 2 - .065); a.plot([o3 + h] * 2, [-d['z'], -(d['z'] + d['lw'])], color=INK, lw=2, zorder=8); a.add_patch(Arc((o3 + h, -d['z']), 2 * d['lw'], 2 * d['lw'], theta1=270 if s < 0 else 180, theta2=360 if s < 0 else 270, color=INK, lw=.5, zorder=8))
    a.text(o3 + d['x'], 2.12, '방화문 1,600 × 2,100 → 지하 1층 복도', ha='center', fontsize=8.5, color=INK)
    for k in J['KIT']:
        if k.get('c'): R(o3, k['x'] - k['c'][0], k['x'] + k['c'][0], k['z'] - k['c'][1], k['z'] + k['c'][1], fc='#ffffffb0', ec='#5b7486', lw=.7, zorder=5)
    for o in (o1, o2, o3):
        y = -(S['zS'] + w); dim(a, (o + S['x1'], y), (o + S['p1'], y), mm(S['p1'] - S['x1']), (0, -.45)); dim(a, (o + S['p1'], y), (o + S['p2'], y), mm(S['p2'] - S['p1']), (0, -.45), fs=6.5); dim(a, (o + S['p2'], y), (o + S['x2'], y), mm(S['x2'] - S['p2']), (0, -.45)); dim(a, (o + S['x1'], y), (o + S['x2'], y), mm(S['x2'] - S['x1']), (0, -.95))
        x = o + S['x1'] - w; dim(a, (x, -S['zA']), (x, -S['zB']), '%s = 12 × 300' % mm(S['zB'] - S['zA']), (-.35, 0), 90); dim(a, (x, -S['zB']), (x, -S['zS']), mm(S['zS'] - S['zB']), (-.35, 0), 90)
    dim(a, (o3 + S['x1'] - w, -S['zN']), (o3 + S['x1'] - w, -S['zA']), mm(S['zA'] - S['zN']), (-.35, 0), 90)
    a.text(-1.0, -7.75, '한 벌의 U자 계단: 위층 계단과 같은 칸 · 같은 치수(단 높이 150 · 디딤판 300)로 1층 바닥에서 지하 1층 바닥까지 3,600 을 끊기지 않게 잇는다. 세 평면은 같은 자리 · 같은 방향이고, 지하 1층 평면도(A-101)의 방화문과 이 방화문은 같은 문이다', fontsize=9.5, color=INK); save(f, 'A102_stair_plan')
    # ── A-202 단면 둘 (첫째 비행 x=6.0 · 둘째 비행 x=3.0) ──
    f, a = fig('중앙 계단실 단면도 (첫째 비행 · 둘째 비행)', 'A-202', (-4.8, 18.9), (-5.0, 4.6)); FC = dict(WALL='#55656f', STEP='#8b979d', SLAB='#8b979d', UP='#c9d0d4')
    def cut(ox, x):
        for k, l in SO.items():
            for s in l:
                for q in s.slice(V(1, 0, 0), x * 1000): a.add_patch(Polygon([(ox - p.y / 1000, p.z / 1000) for p in q.discretize(Deflection=2)], closed=True, fc=FC[k], ec=INK, lw=.6, zorder=2 if k == 'UP' else 4))
        a.plot([ox - 3.4, ox + 6.6], [0, 0], color='#8a8f94', lw=.5, ls=':', zorder=1); [a.text(ox + 6.15, y, t, fontsize=8.5, va='center', color='#8a3b2a') for y, t in ((0, '1층 ±0'), (S['LAND'], '계단참 -1,800'), (S['BOT'], '지하 1층 -3,600'))]
    cut(0, 6.0); cut(10.4, 3.0); [a.text(o + 1.6, 4.1, t, ha='center', fontsize=12, weight='bold', color=INK) for o, t in ((0, '가-가′ : 내림 첫째 비행 (x = 6.0)'), (10.4, '나-나′ : 내림 둘째 비행 (x = 3.0)'))]
    dim(a, (S['zA'], 0), (S['zB'], 0), '12 × 300 = 3,600', (0, 1.0)); dim(a, (S['zB'], S['LAND']), (S['zB'], 0), '12 × 150 = 1,800', (.35, 0), 90); dim(a, (10.4 + S['zA'], S['BOT']), (10.4 + S['zA'], S['LAND']), '12 × 150 = 1,800', (-.35, 0), 90); dim(a, (S['zN'], S['BOT']), (S['zN'], -S['SLAB']), '전실 높이 %s' % mm(-S['SLAB'] - S['BOT']), (.4, 0), 90)
    a.plot([g['z']] * 2, [0, g['top']], color='#c02020', lw=2.2, zorder=6); a.text(g['z'] - .1, g['top'] + .1, '쇠창살 문 %s' % mm(g['top']), ha='right', fontsize=8.5, color='#c02020'); [a.text(z, y, t, ha='center', fontsize=9, color=INK, zorder=8) for z, y, t in ((-1.9, .35, '1층 복도'), (-.65, -2.0, '전실'), (2.3, -2.9, '계단 밑 창고'), (4.85, -.9, '계단참'), (10.4 - .65, -2.0, '전실'), (10.4 + 4.85, -.9, '계단참'))]
    q = [(p[0], p[1]) for p in J['RAILS'][0]['pts']]; a.plot([p[0] for p in q], [p[1] for p in q], color='#a07800', lw=1.6, zorder=7); q = J['RAILS'][1]['pts']; a.plot([10.4 + p[0] for p in q], [p[1] for p in q], color='#a07800', lw=1.6, zorder=7)
    a.text(-4.4, -4.6, '손스침(황토색) 높이 850 · 계단 너비 2,720 / 2,720 · 머리 위 2,100 이상(위층 계단 밑면까지) · 등: 계단참 철망등 · 전실 형광등(비상 회로)', fontsize=9.5, color=INK); save(f, 'A202_stair_section')
