# 급식실 도면 8장: 평면 · 단면/입면 · 주방 장비와 가스 · 급수/급탕/배수 · 전기 평면 · 회로표 · 소방 (cafe_cad.py 가 부른다)
import math, os
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Polygon, Arc, Rectangle, Circle
from matplotlib.backends.backend_pdf import PdfPages
from matplotlib import font_manager as fm
KN = dict(KSLN='배식대(보온)', KTSK='식판 · 수저대', KRTN='퇴식대', KDWS='식기세척기', KSNK='2조 세정대', KPRP='작업대', KTLE='회전식 국솥', KRNG='가스레인지', KRIC='3단 취반기', KFRG='냉장고 45박스', KPSV='보존식 냉동고', KSTR='칼 · 도마 소독기', KDRY='식판 소독보관고', KSH1='식품 선반', KSH2='식품 선반', KSHC='냉장 선반', KSHT='식기 선반', KRSK='쌀 받침대', KSCL='검수 저울', KHND='손 세정대', KCRT='운반차', KBIN='잔반통', KBOT='위생화 · 앞치마', KLPG='LPG 용기 보관실', KBLR='급탕 저탕조', KMLK='우유 상자', KWTR='급수 관리대', KYTP='마당 수도')
def draw(J, PL, items, load, OUT, seats):
    [fm.fontManager.addfont('C:/Windows/Fonts/' + f) for f in ('malgun.ttf', 'malgunbd.ttf')]; plt.rcParams['font.family'] = 'Malgun Gothic'; plt.rcParams['axes.unicode_minus'] = False
    D, RM, WL, WINS, EXT, MT = (J[k] for k in ('D', 'ROOMS', 'WALLS', 'WINS', 'EXTDOORS', 'META')); T, P, CE, HT = D['T'], D['P'], D['CEIL'], D['H']; W2, D2 = D['W'] / 2, D['D'] / 2; INK, DIM, FUR = '#1b2a3a', '#8a3b2a', '#5b7486'
    TINT = dict(hall='#f6ecd2', kit='#d9eaf0', off='#e9e2f0', dry='#efe2cf', cold='#cfe0f2', rest='#e0ecd8'); mm = lambda m: '{:,}'.format(int(round(m * 1000))); pdf = PdfPages(OUT + '/급식실_설계도면.pdf'); note = lambda a, t: a.text(-D2, W2 + 2.4, t, fontsize=9.5, color=INK)
    def sheet(t, no, sc='1/100'):   # 도면은 가로로 눕힌다: 왼쪽 = 북
        f = plt.figure(figsize=(16.5, 11.7)); a = f.add_axes([.03, .09, .94, .88]); a.set_aspect('equal'); a.axis('off')
        for y, h, l in ((.017, .966, 1.6), (.017, .055, 1)): f.add_artist(Rectangle((.012, y), .976, h, fill=False, ec=INK, lw=l, transform=f.transFigure))
        for x, q, s in ((.025, MT['title'], 15), (.33, t, 15), (.66, '축척 %s (A3) · 치수 mm · 재건축 2008 설정' % sc, 10), (.92, no, 18)): f.text(x, .038, q, fontsize=s, weight='bold' if s > 10 and x != .33 else 'normal', color=INK)
        return f, a
    def rect(a, x1, x2, z1, z2, **k): a.add_patch(Rectangle((z1, x1), z2 - z1, x2 - x1, **k))
    def line(a, p, **k): a.plot([q[1] for q in p], [q[0] for q in p], **k)
    def base(a, tint=True, furn=True, names=True, dimm=False):
        for r in RM: tint and rect(a, r['x1'], r['x2'], r['z1'], r['z2'], fc=TINT[r['fin']], ec='none', zorder=1)
        for k, w in PL['plan']: a.add_patch(Polygon([(-q.y / 1000, q.x / 1000) for q in w.discretize(Deflection=2)], closed=True, fc='#24323f' if k == 'EXT' else '#55656f', ec=INK, lw=.7, zorder=4))
        k = [w for w in PL['plan'] if w[0] == 'EXT']
        rect(a, -W2 + T, W2 - T, -D2 + T, D2 - T, fc='none', ec=INK, lw=.5, zorder=3)
        for w in WINS: u, h = w['c'] - w['w'] / 2, w['w']; q = dict(N=(u, u + h, -D2, -D2 + T), S=(u, u + h, D2 - T, D2), W=(-W2, -W2 + T, u, u + h), E=(W2 - T, W2, u, u + h))[w['s']]; rect(a, *q, fc='#cfe6f2', ec=INK, lw=.7, zorder=5)
        for w in WL:
            for p in w['op']:
                u, v = p['c'] - p['w'] / 2, p['c'] + p['w'] / 2; q = (u, v, w['at'] - P / 2, w['at'] + P / 2) if w['ax'] == 'z' else (w['at'] - P / 2, w['at'] + P / 2, u, v)
                if p['k'] in ('iwin', 'hatch', 'serve'): rect(a, *q, fc='#cfe6f2' if p['k'] == 'iwin' else '#ffe9b8', ec=INK, lw=.6, zorder=5)
                if p['k'] in ('door', 'walk'): h = u if p['hinge'] < 0 else v; z = w['at'] + p['into'] * P / 2; a.plot([z, z + p['into'] * p['w']], [h, h], color=INK, lw=1.4 if p['k'] == 'door' else 3, zorder=6); t0 = (0 if p['into'] > 0 else 90) if p['hinge'] < 0 else (270 if p['into'] > 0 else 180); a.add_patch(Arc((z, h), 2 * p['w'], 2 * p['w'], theta1=t0, theta2=t0 + 90, color=INK, lw=.5, zorder=6))
        for d in EXT: x, z = dict(E=(W2 + .5, d['c']), S=(d['c'], D2 + .5), N=(d['c'], -D2 - .5), W=(-W2 - .5, d['c']))[d['s']]; a.text(z, x, dict(main='주출입구', load='검수구').get(d['k'], '비상구' if d['s'] == 'S' else '조리원 출입구'), ha='center', va='center', rotation=0 if d['s'] in 'EW' else 90, fontsize=8.5, color='#1a7a40' if d['k'] == 'fire' else INK, zorder=9)
        if furn:
            for k, b in items: rect(a, *b, fc='#ffffffb0', ec=FUR, lw=.6, zorder=2)
            for x in J['TX']:
                for z in J['TZ']: [a.add_patch(Circle((z + s * J['STOOL']['dz'], x + d), .16, fc='w', ec=FUR, lw=.5, zorder=2)) for d in J['STOOL']['dx'] for s in (-1, 1)]
        if names: [a.text((r['z1'] + r['z2']) / 2, (r['x1'] + r['x2']) / 2, '%s\n%.1f㎡' % (r['name'], r['area']), ha='center', va='center', fontsize=9 if r['area'] > 9 else 7, weight='bold', color=INK, zorder=8, bbox=dict(fc='#ffffffc8', ec='none', pad=1)) for r in RM]
        if dimm:
            ar = dict(arrowstyle='<->', color=DIM, lw=.8, shrinkA=0, shrinkB=0); zs = [-D2, -11.0, -8.3, -6.4, -5.0, -1.5, D2]; xs = [-W2, -3.0, 3.5, W2]
            for u, v in zip(zs, zs[1:]): a.annotate('', (u, -W2 - 1.0), (v, -W2 - 1.0), arrowprops=ar); a.text((u + v) / 2, -W2 - 1.25, mm(v - u), ha='center', va='center', fontsize=7.5, color=DIM)
            for u, v in zip(xs, xs[1:]): a.annotate('', (-D2 - 1.3, u), (-D2 - 1.3, v), arrowprops=ar); a.text(-D2 - 1.55, (u + v) / 2, mm(v - u), ha='center', va='center', rotation=90, fontsize=7.5, color=DIM)
            a.annotate('', (-D2, -W2 - 1.8), (D2, -W2 - 1.8), arrowprops=ar); a.text(0, -W2 - 2.05, mm(2 * D2), ha='center', va='center', fontsize=8.5, color=DIM)
        a.annotate('N', (-D2 - .4, W2 + 1.6), (-D2 + 1.0, W2 + 1.6), arrowprops=dict(arrowstyle='-|>', color=INK, lw=1.6), va='center', fontsize=12, weight='bold'); a.set_xlim(-D2 - 2.3, D2 + 1.6); a.set_ylim(W2 + 2.8, -W2 - 3.0)
    def save(f, n): f.savefig(OUT + '/%s.png' % n, dpi=100); pdf.savefig(f); plt.close(f)
    f, a = sheet('평면도', 'A-101'); base(a, dimm=True); note(a, '연면적 %.0f㎡ · 식사 %d석 · 식재료: 검수구 → 전처리 → 보관 → 조리 → 배식 / 학생: 현관 → 손 씻는 곳 → 식판 → 배식대 → 식탁 → 퇴식구' % (4 * W2 * D2, seats)); save(f, 'A101_plan')
    f, a = sheet('단면도 · 동측 입면도', 'A-201')
    for k, w in PL['cut']: a.add_patch(Polygon([(-q.y / 1000, q.z / 1000) for q in w.discretize(Deflection=2)], closed=True, fc='#8b979d' if k == 'SLAB' else '#24323f' if k in ('EXT', 'PARA') else '#55656f', ec=INK, lw=.7))
    a.plot([-D2, D2], [CE, CE], color=DIM, lw=.7, ls='--'); [a.text(D2 + .4, y, t, fontsize=8, va='center', color=DIM) for y, t in ((0, '바닥 ±0'), (CE, '천장 +%s' % mm(CE)), (HT + .25, '지붕 +%s' % mm(HT + .25)), (HT + .95, '난간벽 +%s' % mm(HT + .9)))]; [a.text(z, 1.4, t, ha='center', fontsize=9) for z, t in ((6, '식사공간'), (-3.2, '조리실'), (-11, '냉장 · 냉동실'))]; a.text(0, -1.1, '종단면도', ha='center', fontsize=12, weight='bold'); a.add_patch(Rectangle((-5.57, 2.02), 1.3, .98, fc='#c9ced0', ec=INK, lw=.7)); a.text(-4.92, 2.4, '후드', ha='center', fontsize=7)
    o = 7.2; [a.add_patch(Rectangle((x, y), w, h, fc=c, ec=INK, lw=1)) for x, y, w, h, c in ((-D2, o, 2 * D2, HT + .9, '#e7e0cf'), (-D2, o, 2 * D2, .85, '#a9603f'), (-D2 - .1, o + HT, 2 * D2 + .2, .3, '#2f6e8c'))]
    for w in WINS + [dict(s=d['s'], c=d['c'], w=d['w'], y0=0, y1=d['h']) for d in EXT]:
        if w['s'] == 'E': a.add_patch(Rectangle((-w['c'] - w['w'] / 2, o + w['y0']), w['w'], w['y1'] - w['y0'], fc='#a9c6d6', ec=INK, lw=1)); a.plot([-w['c']] * 2, [o + w['y0'], o + w['y1']], color='w', lw=1.4)
    a.add_patch(Rectangle((-1.05 - 2.2, o + 2.75), 4.4, .22, fc='#d8d4c8', ec=INK)); a.text(-1.05, o + 3.25, MT['sign'], ha='center', va='center', fontsize=11, weight='bold', bbox=dict(fc='#f4f2ea', ec=INK, lw=.6)); a.text(0, o - .7, '동측 입면도 (주출입구 · 왼쪽 = 남)', ha='center', fontsize=12, weight='bold'); a.set_xlim(-D2 - 1.5, D2 + 3.5); a.set_ylim(-2, o + 6); save(f, 'A201_section')
    f, a = sheet('주방 장비 배치 · 가스 설비', 'K-101'); base(a, names=False)
    for k, b in items: nm = KN.get(k['m'].split('_')[-1]); nm and a.text((b[2] + b[3]) / 2, (b[0] + b[1]) / 2, nm, ha='center', va='center', fontsize=5.8, color=INK, zorder=9, rotation=90 if b[1] - b[0] > b[3] - b[2] + .2 else 0)
    g = J['GAS']; line(a, g['main'], color='#c89000', lw=2, zorder=7); [line(a, [(q[0], q[2]) for q in p], color='#c89000', lw=1.6, zorder=7) for p in g['pipe']]; a.plot(g['valve'][1], g['valve'][0], marker='X', ms=11, color='#c02020', zorder=9); [a.plot(q[1], q[0], marker='s', ms=8, color='#c02020', mfc='w', zorder=9) for q in g['alarm']]; rect(a, 2.78 - 5.0, 2.78, -5.57, -4.27, fc='none', ec='#c02020', lw=1.2, ls='--', zorder=8); note(a, '노란 선 = LPG 배관 (외벽 → 천장) · X = 중간 밸브 · □ = 가스 누설 경보기 (LPG 는 공기보다 무거워 바닥 30cm 위) · 붉은 점선 = 배기 후드 5.0 × 1.3m'); save(f, 'K101_kitchen')
    f, a = sheet('급수 · 급탕 · 배수 계통도', 'P-101'); base(a, tint=False); w = J['WATER']; br = '#7a5a2a'
    for p in J['PIPES']: line(a, [(q[0], q[2]) for q in p['pts']], color='#1f66c0' if p['k'] == 'cold' else '#c8322a', lw=1.9, zorder=9, solid_joinstyle='round')
    line(a, [w['meter'], w['riser'], w['main']], color='#1f66c0', lw=2.4, zorder=9)
    for t in J['TRENCH']: q = (t['x1'], t['x2'], t['z'] - .13, t['z'] + .13) if t['ax'] == 'x' else (t['x'] - .13, t['x'] + .13, t['z1'], t['z2']); rect(a, *q, fc='#b9c4c9', ec='#4b5a5f', hatch='||||', lw=.8, zorder=7); line(a, [((q[0] + q[1]) / 2, (q[2] + q[3]) / 2), w['trap']], color=br, lw=1.6, ls=(0, (6, 3)), zorder=8)
    for x, z in J['DRAINS']: a.add_patch(Circle((z, x), .11, fc='w', ec='#4b5a5f', lw=1.2, zorder=9)); line(a, [(x, z), w['trap']], color=br, lw=.8, ls=(0, (6, 3)), zorder=7)
    rect(a, w['trap'][0] - .48, w['trap'][0] + .48, w['trap'][1] - .3, w['trap'][1] + .3, fc='#d8c8a0', ec=INK, zorder=9); a.text(w['trap'][1], w['trap'][0], '그리스\n트랩', ha='center', va='center', fontsize=6, zorder=10); line(a, [w['trap'], w['manhole']], color=br, lw=2.2, zorder=8)
    for q, r, t, h in ((w['manhole'], .32, '오수받이', 'left'), (w['meter'], .25, '계량기', 'right')): a.add_patch(Circle((q[1], q[0]), r, fc='w', ec=INK, lw=1.2, zorder=9)); a.text(q[1] + (.5 if h == 'left' else -.4), q[0], t, fontsize=7.5, va='center', ha=h)
    [a.plot(q['z'], q['x'], marker='o', ms=5, color='#1f66c0', zorder=10) for q in J['FIXTURES']]; a.add_patch(Rectangle((w['tank'][1] - .65, w['tank'][0] - .85), 1.3, 1.7, fill=False, ec='#1f66c0', lw=1.2, ls='--', zorder=9)); a.text(w['tank'][1], w['tank'][0], '옥상 물탱크\n(2톤)', ha='center', va='center', fontsize=7, color='#1f66c0', zorder=10)
    note(a, '파랑 = 급수 (상수도 → 계량기 → 옥상 물탱크 → 급수 관리대 · 원 밸브 → 갈래) · 빨강 = 급탕 (저탕조 300L) · 갈색 점선 = 배수 (트렌치 · 배수구 → 그리스트랩 → 오수받이)'); save(f, 'P101_water')
    f, a = sheet('전등 · 전열 · 동력 평면도', 'E-101'); base(a, tint=False, furn=False); CL = dict(L1='#c07000', L2='#7a4ac0', L3='#1f7ac0', L4='#2a8a4a', L5='#b03060')
    for l in J['LIGHTS']:
        c = CL[l['br']]; line(a, [l['sw'][:2]] + [q[:2] for q in l['lamps']], color=c, lw=.8, ls='--', zorder=6); a.text(l['sw'][1], l['sw'][0], 'S', fontsize=8, color=c, weight='bold', ha='center', va='center', zorder=9, bbox=dict(fc='w', ec=c, pad=.8))
        for x, z, r in l['lamps']: h, v = (.62, .09) if r else (.09, .62); rect(a, x - v, x + v, z - h, z + h, fc='w', ec=c, lw=1.3, zorder=7)
    for o in J['OUTLETS']: a.plot(o[2], o[1], marker='o', ms=7, mfc='w', color=INK, zorder=9); a.text(o[2] + .22, o[1], o[4], fontsize=6.5, va='center', zorder=9)
    for p, q in J['PANEL_AT'].items(): rect(a, q[0], q[0] + .25, q[1] - .27, q[1] + .27, fc=INK, ec=INK, zorder=9); a.text(q[1], q[0] + .5, p, fontsize=7.5, weight='bold', ha='center', va='center', zorder=10)
    save(f, 'E101_power')
    f, a = sheet('분전반 회로표', 'E-201', '-'); y = 0; a.set_xlim(0, 30); a.set_ylim(24, -1); xs = (0, 2.5, 11, 16, 20, 24)
    for p in J['PANELS']:
        a.text(0, y, p['name'] + ' · 주차단기 ' + p['main'], fontsize=13, weight='bold', color=INK); y += 1; [a.text(x, y, h, fontsize=10, color=DIM) for x, h in zip(xs, ('회로', '부하', '차단기', '부하(VA)', '전류(A)', '전선'))]
        for b, nm, A, k, sq, nt in p['rows']: y += .95; va = load.get((p['id'], b), 0); amp = va / (math.sqrt(3) * 380) if '3상' in nt else va / 220; [a.text(q, y, t, fontsize=10, color=INK) for q, t in zip(xs, (b, nm, '%s %dA' % (k, A), va and '{:,}'.format(va) or '-', va and '%.1f' % amp or '-', '%s㎟ %s' % (sq, nt)))]; a.plot([0, 29.5], [y + .35] * 2, color='#c9ced0', lw=.6)
        y += 2
    save(f, 'E201_panels')
    f, a = sheet('소방 설비 평면도', 'F-101'); base(a, tint=False, furn=False); hy = J['HYDRANT'][0]; R = '#c02020'
    for l, x, z, k in J['DETECT']: a.add_patch(Circle((z, x), .24, fc='w', ec=R, lw=1.2, zorder=8)); a.text(z, x, dict(dif='차', fix='정', smk='연')[k], fontsize=7.5, ha='center', va='center', color=R, zorder=9)
    [a.plot(z, x, marker='^', ms=10, color=R, zorder=9) for l, x, z, r in J['EXTS']]; rect(a, hy[1] - .3, hy[1], hy[2] - .35, hy[2] + .35, fc=R, ec=INK, zorder=9); a.add_patch(Circle((hy[2], hy[1]), 25, fill=False, ec=R, lw=.6, ls=':', zorder=3))
    for g, t in ((J['EXITS'], '비상구'), (J['GUIDES'], '유도')): [a.text(z, x, t, fontsize=6.5, color='w', ha='center', va='center', zorder=10, bbox=dict(fc='#1a9048', ec='none', pad=1.2)) for l, x, z, y_, r in g]
    [a.plot(z, x, marker='D', ms=7, color='#d09000', zorder=9) for l, x, z, r in J['EMLS']]; note(a, '차 = 차동식 · 정 = 정온식(주방) · 연 = 연기식 · ▲ 소화기 · ■ 옥내소화전 + 발신기 (반경 25m) · ◆ 비상조명등 · 수신기는 영양사실'); save(f, 'F101_fire')
    pdf.close(); print('drawings ok', sorted(os.listdir(OUT)))
