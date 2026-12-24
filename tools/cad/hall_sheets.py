# 큰 홀 건물 도면 (체육관 · 수영장 · 대강당): 평면 · 단면 · 입면 · 기구 배치 · 급배수 · 전기 · 회로표 · 소방 (hall_cad.py 가 부른다)
import math, os
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Polygon, Arc, Rectangle, Circle
from matplotlib.backends.backend_pdf import PdfPages
from matplotlib import font_manager as fm
def draw(J, PL, items, load, OUT):
    [fm.fontManager.addfont('C:/Windows/Fonts/' + f) for f in ('malgun.ttf', 'malgunbd.ttf')]; plt.rcParams['font.family'] = 'Malgun Gothic'; plt.rcParams['axes.unicode_minus'] = False
    D, RM, WL, WINS, EXT, MT, VOL = (J[k] for k in ('D', 'ROOMS', 'WALLS', 'WINS', 'EXTDOORS', 'META', 'VOL')); T = D['T']; W2, D2 = D['W'] / 2, D['D'] / 2; INK, DIM, FUR = '#1b2a3a', '#8a3b2a', '#5b7486'; KN = J.get('NAMES', {})
    TINT = dict(court='#f3e3c0', stage='#e8cfa8', off='#e9e2f0', store='#e6e2d6', lobby='#f2ecdf', wet='#cfe6ec', pool='#cdeaf0', mach='#dcdfe0', seat='#ecd9d9', carpet='#ead6d3'); mm = lambda m: '{:,}'.format(int(round(m * 1000))); pdf = PdfPages(OUT + '/%s_설계도면.pdf' % MT['name'])
    OE = max([W2, *[s['x2'] for s in J.get('STEPS', []) if s.get('out') and s['x2'] > W2 and s['x1'] >= W2 - .01]]); NY = max(W2 + 2.6, OE + .75 if OE > W2 else 0); note = lambda a, t: a.text(-D2, NY, t, fontsize=9.5, color=INK); SC = MT.get('scale', '1/150'); made = []
    def sheet(t, no, sc=None):   # 도면은 가로로 눕힌다: 왼쪽 = 북
        f = plt.figure(figsize=(16.5, 11.7)); a = f.add_axes([.03, .09, .94, .88]); a.set_aspect('equal'); a.axis('off')
        for y, h, l in ((.017, .966, 1.6), (.017, .055, 1)): f.add_artist(Rectangle((.012, y), .976, h, fill=False, ec=INK, lw=l, transform=f.transFigure))
        for x, q, s in ((.025, MT['title'], 14), (.36, t, 14), (.66, '축척 %s (A3) · 치수 mm · 재건축 2008 설정' % (sc or SC), 10), (.92, no, 18)): f.text(x, .038, q, fontsize=s, weight='bold' if s > 10 and x != .36 else 'normal', color=INK)
        return f, a
    def rect(a, x1, x2, z1, z2, **k): a.add_patch(Rectangle((z1, x1), z2 - z1, x2 - x1, **k))
    def line(a, p, **k): a.plot([q[1] for q in p], [q[0] for q in p], **k)
    def base(a, tint=True, furn=True, names=True, dimm=False):
        for r in RM: tint and rect(a, r['x1'], r['x2'], r['z1'], r['z2'], fc=TINT.get(r['fin'], '#eee'), ec='none', zorder=1)
        for d in J['DECKS'] + J['STEPS']: rect(a, d['x1'], d['x2'], d['z1'], d['z2'], fc='none', ec='#9a7a4a', lw=.6, zorder=2)
        for q in J.get('LINES', []): line(a, q, color='#b06a2a', lw=.7, zorder=2)
        for k, w in PL['plan']: a.add_patch(Polygon([(-q.y / 1000, q.x / 1000) for q in w.discretize(Deflection=2)], closed=True, fc='#24323f' if k == 'EXT' else '#55656f', ec=INK, lw=.7, zorder=4))
        rect(a, -W2 + T, W2 - T, -D2 + T, D2 - T, fc='none', ec=INK, lw=.5, zorder=3)
        for w in WINS: u, h = w['c'] - w['w'] / 2, w['w']; q = dict(N=(u, u + h, -D2, -D2 + T), S=(u, u + h, D2 - T, D2), W=(-W2, -W2 + T, u, u + h), E=(W2 - T, W2, u, u + h))[w['s']]; rect(a, *q, fc='#cfe6f2', ec=INK, lw=.7, zorder=5)
        for w in WL:
            g = w['th'] / 2
            for p in w['op']:
                u, v = p['c'] - p['w'] / 2, p['c'] + p['w'] / 2; q = (u, v, w['at'] - g, w['at'] + g) if w['ax'] == 'z' else (w['at'] - g, w['at'] + g, u, v)
                if p['k'] in ('iwin', 'clere', 'shut', 'stage'): rect(a, *q, fc=dict(iwin='#cfe6f2', clere='#e4f1f7', shut='#ffe9b8', stage='#e8b8b0')[p['k']], ec=INK, lw=.6, ls=':' if p['k'] == 'clere' else '-', zorder=5)
        for q in J['IDOORS']:
            L = abs(q['sx']) * q['w']; s = 1 if q['sx'] > 0 else -1; an = [q['base'] + q['da'] * t / 10 for t in range(11)]; pt = [(q['hx'] + s * L * math.cos(t), q['hz'] - s * L * math.sin(t)) for t in an]; line(a, [(q['hx'], q['hz']), pt[-1]], color=INK, lw=1.3, zorder=6); line(a, pt, color=INK, lw=.5, zorder=6)
        for d in EXT: x, z = dict(E=(W2 + .7, d['c']), S=(d['c'], D2 + .7), N=(d['c'], -D2 - .7), W=(-W2 - .7, d['c']))[d['s']]; a.text(z, x, '주출입구' if d['k'] == 'main' else d.get('name', '비상구'), ha='center', va='center', rotation=0 if d['s'] in 'EW' else 90, fontsize=8.5, color=INK if d['k'] == 'main' else '#1a7a40', zorder=9)
        if furn:
            for k, b in items: rect(a, *b, fc='#ffffffb0', ec=FUR, lw=.6, zorder=3)
        if names: [a.text((r['z1'] + r['z2']) / 2, (r['x1'] + r['x2']) / 2, '%s\n%.1f㎡%s' % (r['name'], r['area'], ' (+%s)' % mm(r['y']) if r['y'] else ''), ha='center', va='center', fontsize=9 if r['area'] > 25 else 7, weight='bold', color=INK, zorder=8, bbox=dict(fc='#ffffffc8', ec='none', pad=1)) for r in RM]
        if dimm:
            ar = dict(arrowstyle='<->', color=DIM, lw=.8, shrinkA=0, shrinkB=0); zs = sorted({-D2, D2} | {round(w['at'], 3) for w in WL if w['ax'] == 'z'}); xs = sorted({-W2, W2} | {round(w['at'], 3) for w in WL if w['ax'] == 'x'})
            for u, v in zip(zs, zs[1:]): a.annotate('', (u, -W2 - 1.3), (v, -W2 - 1.3), arrowprops=ar); a.text((u + v) / 2, -W2 - 1.6, mm(v - u), ha='center', va='center', fontsize=7.5, color=DIM)
            for u, v in zip(xs, xs[1:]): a.annotate('', (-D2 - 1.6, u), (-D2 - 1.6, v), arrowprops=ar); a.text(-D2 - 1.95, (u + v) / 2, mm(v - u), ha='center', va='center', rotation=90, fontsize=7.5, color=DIM)
            a.annotate('', (-D2, -W2 - 2.3), (D2, -W2 - 2.3), arrowprops=ar); a.text(0, -W2 - 2.6, mm(2 * D2), ha='center', va='center', fontsize=8.5, color=DIM); a.annotate('', (-D2 - 2.6, -W2), (-D2 - 2.6, W2), arrowprops=ar); a.text(-D2 - 2.95, 0, mm(2 * W2), ha='center', va='center', rotation=90, fontsize=8.5, color=DIM)
        a.annotate('N', (-D2 - .4, W2 + 1.7), (-D2 + 1.4, W2 + 1.7), arrowprops=dict(arrowstyle='-|>', color=INK, lw=1.6), va='center', fontsize=12, weight='bold'); a.set_xlim(-D2 - 3.4, D2 + 2.4); a.set_ylim(NY + .6, -W2 - 3.4)
    def save(f, n): f.savefig(OUT + '/%s.png' % n, dpi=100); pdf.savefig(f); plt.close(f); made.append(n)
    f, a = sheet('평면도', 'A-101'); base(a, dimm=True); note(a, '연면적 %.0f㎡ · %s' % (4 * W2 * D2, MT.get('note', ''))); save(f, 'A101_plan')
    f, a = sheet('종단면도 · 횡단면도', 'A-201'); CLR = dict(EXT='#24323f', ROOF='#6c7a80', SLAB='#8b979d', DECK='#b58a4c', CORE='#55656f', COL='#55656f'); top = max(v['h'] + v.get('rise', 0) for v in VOL); o = -top - 5
    for k, w in PL['long']: a.add_patch(Polygon([(-q.y / 1000, q.z / 1000) for q in w.discretize(Deflection=4)], closed=True, fc=CLR[k], ec=INK, lw=.7))
    for k, w in PL['cross']: a.add_patch(Polygon([(q.x / 1000, o + q.z / 1000) for q in w.discretize(Deflection=4)], closed=True, fc=CLR[k], ec=INK, lw=.7))
    for y, t in [(0, '바닥 ±0')] + sorted({(v['h'], '처마 +%s' % mm(v['h'])) for v in VOL}) + ([(top, '용마루 +%s' % mm(top))] if top > max(v['h'] for v in VOL) + .05 else []): a.plot([-D2, D2 + .6], [y, y], color=DIM, lw=.5, ls='--'); a.text(D2 + .8, y, t, fontsize=8, va='center', color=DIM); a.plot([-W2, W2 + .6], [o + y] * 2, color=DIM, lw=.5, ls='--')
    a.text(0, -1.2, '종단면도 (동쪽을 본다 · 왼쪽 = 북)', ha='center', fontsize=12, weight='bold'); a.text(0, o - 1.2, '횡단면도 (북쪽을 본다 · 왼쪽 = 서)', ha='center', fontsize=12, weight='bold'); H2 = max(D2, W2); a.set_xlim(-H2 - 2, H2 + 5); a.set_ylim(o - 2.5, top + 2); save(f, 'A201_section')
    f, a = sheet('입면도', 'A-301'); y0 = 0
    for s, t in ((MT['main'], '정면도 (주출입구)'), (dict(W='E', E='W', S='N', N='S')[MT['main']], '배면도')):
        ew = s in 'EW'; sg = 1 if s in 'SW' else -1; half = D2 if ew else W2
        for v in sorted(VOL, key=lambda v: (v['x1'] if s == 'W' else -v['x2'] if s == 'E' else v['z1'] if s == 'N' else -v['z2']), reverse=True):
            u1, u2 = (v['z1'], v['z2']) if ew else (v['x1'], v['x2']); arc = [(u1 + (u2 - u1) * i / 24, v['h'] + .25 + v.get('rise', 0) * (1 if ew else 1 - (i / 12 - 1) ** 2)) for i in range(25)]; a.add_patch(Polygon([(sg * x, y0 + y) for x, y in [(u1, 0)] + arc + [(u2, 0)]], closed=True, fc='#6f8f7c' if v.get('rise') and ew else '#e7e0cf', ec=INK, lw=1)); a.add_patch(Rectangle((min(sg * u1, sg * u2), y0), u2 - u1, v['h'], fc='#e7e0cf', ec=INK, lw=1)); a.add_patch(Rectangle((min(sg * u1, sg * u2), y0), u2 - u1, D.get('PLINTH', 1.2), fc='#b98a63', ec=INK, lw=.6))
        for w in WINS + [dict(s=d['s'], c=d['c'], w=d['w'], y0=d.get('y', 0), y1=d.get('y', 0) + d['h']) for d in EXT]:
            if w['s'] == s: a.add_patch(Rectangle((sg * w['c'] - w['w'] / 2, y0 + w['y0']), w['w'], w['y1'] - w['y0'], fc='#a9c6d6', ec=INK, lw=1))
        a.text(0, y0 - 1.3, t, ha='center', fontsize=12, weight='bold'); y0 -= top + 6
    a.set_xlim(-D2 - 3, D2 + 3); a.set_ylim(y0 + top + 3, top + 2); save(f, 'A301_elevation')
    f, a = sheet('기구 · 가구 배치', 'K-101'); base(a, names=False)
    for k, b in items: nm = KN.get(k['m'].split('_')[-1]) or KN.get(k['m']); nm and a.text((b[2] + b[3]) / 2, (b[0] + b[1]) / 2, nm, ha='center', va='center', fontsize=5.6, color=INK, zorder=9, rotation=90 if b[1] - b[0] > b[3] - b[2] + .2 else 0)
    note(a, MT.get('noteK', '')); save(f, 'K101_equipment')
    f, a = sheet('급수 · 급탕 · 배수', 'P-101'); base(a, tint=False); w = J['WATER']; br = '#7a5a2a'
    for p in J['PIPES']: line(a, [(q[0], q[2]) for q in p['pts']], color=dict(cold='#1f66c0', hot='#c8322a', pool='#1a9a9a', ret='#6a7a2a', drain=br)[p['k']], lw=2, zorder=9, solid_joinstyle='round')
    for x, z in J['DRAINS']: a.add_patch(Circle((z, x), .16, fc='w', ec='#4b5a5f', lw=1.2, zorder=9)); line(a, [(x, z), (w['manhole'][0], z), w['manhole']], color=br, lw=.8, ls=(0, (6, 3)), zorder=7)
    for q, t in ((w['manhole'], '오수받이'), (w['meter'], '계량기')): a.add_patch(Circle((q[1], q[0]), .3, fc='w', ec=INK, lw=1.2, zorder=9)); a.text(q[1] + .45, q[0], t, fontsize=7.5, va='center', zorder=9)
    line(a, [w['meter'], (J['PIPES'][0]['pts'][0][0], J['PIPES'][0]['pts'][0][2])], color='#1f66c0', lw=2.4, zorder=8); [a.plot(q['z'], q['x'], marker='o', ms=5, color='#1f66c0', zorder=10) for q in J['FIXTURES']]; note(a, MT.get('noteP', '파랑 = 급수 · 빨강 = 급탕 · 갈색 점선 = 배수')); save(f, 'P101_water')
    f, a = sheet('전등 · 전열 평면도', 'E-101'); base(a, tint=False, furn=False); brs = sorted({l['br'] for l in J['LIGHTS']}); PAL = ['#c07000', '#7a4ac0', '#1f7ac0', '#2a8a4a', '#b03060', '#5a6a20', '#a04a20', '#207a7a', '#606060']; CL = {b: PAL[i % len(PAL)] for i, b in enumerate(brs)}
    for l in J['LIGHTS']:
        c = CL[l['br']]; line(a, [l['sw'][:2]] + [q[:2] for q in l['lamps']], color=c, lw=.8, ls='--', zorder=6); a.text(l['sw'][1], l['sw'][0], 'S', fontsize=8, color=c, weight='bold', ha='center', va='center', zorder=9, bbox=dict(fc='w', ec=c, pad=.8)); a.text(l['lamps'][0][1] + .5, l['lamps'][0][0] - .5, l['br'], fontsize=7, color=c, zorder=9)
        for q in l['lamps']:
            x, z = q[:2]; h, v = (.62, .09) if len(q) > 2 and q[2] else (.09, .62)
            if l.get('hi'): a.add_patch(Circle((z, x), .32, fc='w', ec=c, lw=1.5, zorder=7))
            else: rect(a, x - v, x + v, z - h, z + h, fc='w', ec=c, lw=1.3, zorder=7)
    for o_ in J['OUTLETS']: a.plot(o_[2], o_[1], marker='o', ms=7, mfc='w', color=INK, zorder=9); a.text(o_[2] + .3, o_[1], o_[4], fontsize=6.5, va='center', zorder=9)
    for p, q in J['PANEL_AT'].items(): rect(a, q[0] - .27, q[0] + .27, q[1] - .27, q[1] + .27, fc=INK, ec=INK, zorder=9); a.text(q[1], q[0] + .7, p, fontsize=7.5, weight='bold', ha='center', va='center', zorder=10)
    note(a, '○ = 고천장등(메탈할라이드) · □ = 형광등 · S = 스위치 · ● = 콘센트 · 점선 = 같은 스위치로 켜는 등'); save(f, 'E101_power')
    f, a = sheet('분전반 회로표', 'E-201', '-'); y = 0; a.set_aspect('auto'); a.set_xlim(0, 30); a.set_ylim(max(24, 2 * len(J['PANELS']) + sum(len(p['rows']) + 1 for p in J['PANELS'])), -1); xs = (0, 2.5, 11, 16, 20, 24)
    for p in J['PANELS']:
        a.text(0, y, p['name'] + ' · 주차단기 ' + p['main'], fontsize=13, weight='bold', color=INK); y += 1; [a.text(x, y, h, fontsize=10, color=DIM) for x, h in zip(xs, ('회로', '부하', '차단기', '부하(VA)', '전류(A)', '전선'))]
        for b, nm, A, k, sq, nt in p['rows']: y += .95; va = load.get((p['id'], b), 0); amp = va / (math.sqrt(3) * 380) if '3상' in nt else va / 220; [a.text(q, y, t, fontsize=10, color=INK) for q, t in zip(xs, (b, nm, '%s %dA' % (k, A), va and '{:,}'.format(int(va)) or '-', va and '%.1f' % amp or '-', '%s㎟ %s' % (sq, nt)))]; a.plot([0, 29.5], [y + .35] * 2, color='#c9ced0', lw=.6)
        y += 2
    save(f, 'E201_panels')
    f, a = sheet('소방 설비 평면도', 'F-101'); base(a, tint=False, furn=False); R = '#c02020'
    for d in J['DETECT']: a.add_patch(Circle((d[2], d[1]), .34, fc='w', ec=R, lw=1.2, zorder=8)); a.text(d[2], d[1], dict(dif='차', fix='정', smk='연')[d[3]], fontsize=7.5, ha='center', va='center', color=R, zorder=9)
    [a.plot(e[2], e[1], marker='^', ms=10, color=R, zorder=9) for e in J['EXTS']]
    for hy in J['HYDRANT']: rect(a, hy[1] - .35, hy[1] + .35, hy[2] - .35, hy[2] + .35, fc=R, ec=INK, zorder=9); a.add_patch(Circle((hy[2], hy[1]), 25, fill=False, ec=R, lw=.6, ls=':', zorder=3))
    for g, t in ((J['EXITS'], '비상구'), (J['GUIDES'], '유도')): [a.text(q[2], q[1], t, fontsize=6.5, color='w', ha='center', va='center', zorder=10, bbox=dict(fc='#1a9048', ec='none', pad=1.2)) for q in g]
    [a.plot(e[2], e[1], marker='D', ms=7, color='#d09000', zorder=9) for e in J['EMLS']]; note(a, MT.get('noteF', '차 = 차동식 · 정 = 정온식 · 연 = 연기식 · ▲ 소화기 · ■ 옥내소화전 + 발신기 (반경 25m) · ◆ 비상조명등')); save(f, 'F101_fire')
    pdf.close(); print('drawings ok', made)
