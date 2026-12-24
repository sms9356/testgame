# 본관 지하 1층 도면 9장: 평면 · 중앙 계단실 평면 · 단면 · 계단실 단면 · 장비 배치 · 배관 계통 · 전기 평면 · 회로표 · 소방 (b1_cad.py 가 부른다)
import math, os
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Polygon, Arc, Rectangle, Circle
from matplotlib.backends.backend_pdf import PdfPages
from matplotlib import font_manager as fm
KN = dict(BOLR='보일러', BLWR='급기 송풍기', HTNK='급탕 탱크', EXPN='팽창탱크', CPMP='순환펌프', HEDR='난방 헤더', MCCP='동력반', LVSB='저압반', HVCB='특고압반', TRFM='변압기', BATT='축전지', GENR='비상발전기', GCPN='발전기반', DAYT='소출조', OILT='유류탱크', OPMP='이송펌프', SNDB='모래함', WTNK='SMC 저수조 27톤', BSTR='급수 부스터', FPMP='소화펌프', PTNK='압력탱크',
          ALRV='알람밸브', CYLB='CO₂ 용기', EXRK='소화기 거치대', MDFR='MDF', PBXC='구내교환기', WBNH='작업대', DRPR='탁상 드릴', PRCK='파이프 선반', WELD='용접기', RKS1='중량 선반', RKS2='중량 선반', CHST='의자 더미', MBRK='이동 서가', DHUM='제습기', MSNK='걸레 씻는 곳', CCRT='청소차', GSMK='방독면함', CRTS='비상 물자', BMSP='감시반', RACK='방송 랙', DESK='책상', CABG='문서함', KWTR='급수 관리대', FRCV='수신기', COT='간이침대', SUMP='집수정')
CP = dict(fire='#c02020', cold='#1f66c0', hot='#d8602a', heat='#8a5a9a', oil='#a07800', drain='#7a5a2a', exh='#606a70')
def draw(J, PL, items, load, OUT, extra=None):
    [fm.fontManager.addfont('C:/Windows/Fonts/' + f) for f in ('malgun.ttf', 'malgunbd.ttf')]; plt.rcParams['font.family'] = 'Malgun Gothic'; plt.rcParams['axes.unicode_minus'] = False
    D, RM, WL, MT, IX, IZ, P = (J[k] for k in ('D', 'ROOMS', 'WALLS', 'META', 'IX', 'IZ', 'ZS')); P = D['P']; CE, HT = D['CEIL'], D['H']; INK, DIM, FUR = '#1b2a3a', '#8a3b2a', '#5b7486'
    TINT = dict(corr='#f1efe6', mach='#dfe6ea', elec='#f6ecd2', wet='#d5e8f0', off='#e9e2f0', bunk='#dfe3d6'); mm = lambda m: '{:,}'.format(int(round(m * 1000))); pdf = PdfPages(OUT + '/본관지하_설계도면.pdf'); note = lambda a, t: a.text(-IX, -12.9, t, fontsize=10, color=INK)
    def sheet(t, no, sc='1/200'):
        f = plt.figure(figsize=(23.4, 11.7)); a = f.add_axes([.02, .08, .96, .88]); a.set_aspect('equal'); a.axis('off')
        for y, h, l in ((.017, .966, 1.6), (.017, .055, 1)): f.add_artist(Rectangle((.01, y), .98, h, fill=False, ec=INK, lw=l, transform=f.transFigure))
        for x, q, s in ((.02, MT['title'], 15), (.34, t, 15), (.66, '축척 %s (A2) · 치수 mm · 재설계 2008 설정' % sc, 10), (.93, no, 18)): f.text(x, .038, q, fontsize=s, weight='bold' if s > 10 and x != .34 else 'normal', color=INK)
        return f, a
    def rect(a, x1, x2, z1, z2, **k): a.add_patch(Rectangle((x1, -z2), x2 - x1, z2 - z1, **k))
    def line(a, p, **k): a.plot([q[0] for q in p], [-q[1] for q in p], **k)
    def base(a, tint=True, furn=True, names=True, dimm=False):
        s = J['SHELTER']; [rect(a, *q, fc='#eef0ea', ec=INK, lw=1, ls='--', zorder=1) for q in ((s['x1'], s['x2'], -15.4, s['z2']), (28, 36, 1.75, 9.9))]; a.text(18, 14.55, '방공호 · 보존서고 (그대로, 북쪽으로 20m)', ha='center', fontsize=9); a.text(32, -5.8, '비밀 구역 (도면에 없음)', ha='center', fontsize=9, color='#8a8f94')
        for r in RM: tint and rect(a, r['x1'], r['x2'], r['z1'], r['z2'], fc=TINT[r['fin']], ec='none', zorder=1)
        for k, w in PL['plan']: a.add_patch(Polygon([(q.x / 1000, q.y / 1000) for q in w.discretize(Deflection=2)], closed=True, fc='#24323f' if k == 'EXT' else '#fff' if k == 'STAIR' else '#55656f', fill=k not in ('STAIR', 'BUND'), ec=INK, lw=.7, zorder=4))
        a.text(0, -8.35, '중앙 계단실 (A-102)', ha='center', va='center', fontsize=8, weight='bold', color=INK, zorder=8); a.text(-1.5, -2.7, '전실', ha='center', va='center', fontsize=8, color=INK, zorder=8)
        for w in WL:
            for p in w['op']:
                u, v = p['c'] - p['w'] / 2, p['c'] + p['w'] / 2; q = (u, v, w['at'] - P / 2, w['at'] + P / 2) if w['ax'] == 'z' else (w['at'] - P / 2, w['at'] + P / 2, u, v); z = w['at'] + p.get('into', 0) * P / 2
                if p['k'] == 'iwin': rect(a, *q, fc='#cfe6f2', ec=INK, lw=.6, zorder=5)
                for h, n, d in (((u, p['w'] / 2, 1), (v, p['w'] / 2, -1)) if p['k'] in ('dbl', 'stair') else (((u, p['w'], 1),) if p.get('hinge', -1) < 0 else ((v, p['w'], -1),)) if p['k'] in ('door', 'blast') else ()):
                    p = dict(p, into=p.get('into', 1)); a.plot([h, h], [-z, -(z + p['into'] * n)], color=INK, lw=3 if p['k'] == 'blast' else 1.4, zorder=6); t0 = (0 if d > 0 else 90) if p['into'] < 0 else (270 if d > 0 else 180); a.add_patch(Arc((h, -z), 2 * n, 2 * n, theta1=t0, theta2=t0 + 90, color=INK, lw=.5, zorder=6))
        if furn: [rect(a, *b, fc='#ffffffb0', ec=FUR, lw=.6, zorder=2) for k, b in items if k['z'] > -14]
        if names: [a.text((r['x1'] + r['x2']) / 2 - (12 if r['id'] == 'corr' else 0), -(r['z1'] + r['z2']) / 2, '%s\n%.1f㎡' % (r['name'], r['area']), ha='center', va='center', fontsize=10 if r['area'] > 40 else 8, weight='bold', color=INK, zorder=8, bbox=dict(fc='#ffffffc8', ec='none', pad=1)) for r in RM]
        if dimm:
            ar = dict(arrowstyle='<->', color=DIM, lw=.8, shrinkA=0, shrinkB=0)
            for y, xs in ((10.5, [-36, -20, -12, -4, 4, 8, 16.7]), (10.5, [19.3, 28, 36]), (-10.6, [-36, -28, -20, -11, -4, 4, 20, 27.85])):
                for u, v in zip(xs, xs[1:]): a.annotate('', (u, y), (v, y), arrowprops=ar); a.text((u + v) / 2, y + .3, mm(v - u), ha='center', fontsize=8, color=DIM)
            for u, v in zip([-9.6, -1.6, 1.6, 9.6], [-1.6, 1.6, 9.6]): a.annotate('', (-37, -u), (-37, -v), arrowprops=ar); a.text(-37.3, -(u + v) / 2, mm(v - u), ha='center', va='center', rotation=90, fontsize=8, color=DIM)
            a.annotate('', (-36, -11.6), (36, -11.6), arrowprops=ar); a.text(0, -11.45, mm(72), ha='center', fontsize=9, color=DIM)
        a.annotate('N', (-38, 13.4), (-38, 11.4), arrowprops=dict(arrowstyle='-|>', color=INK, lw=1.6), ha='center', fontsize=13, weight='bold'); a.set_xlim(-38.8, 37.4); a.set_ylim(-13.6, 15.6)
    def save(f, n): f.savefig(OUT + '/%s.png' % n, dpi=80); pdf.savefig(f); plt.close(f)
    f, a = sheet('지하 1층 평면도', 'A-101'); base(a, dimm=True); note(a, '바닥 면적 %.0f㎡ · 북쪽 = 물 · 불 · 전기 설비 / 남쪽 = 연료 · 작업 · 보관 · 관리 · 발전기실과 유류탱크실 분리 · 방공호는 방폭 전실(문 두 겹)을 지난다 · 비상 철문 = 복도 서쪽 끝' % (4 * IX * IZ)); save(f, 'A101_plan'); extra and extra(sheet, save)
    f, a = sheet('횡단면도 (전기실 — 복도 — 시설창고, x = -15.5m)', 'A-201', '1/50')
    for k, w in PL['cut']: a.add_patch(Polygon([(-q.y / 1000, q.z / 1000) for q in w.discretize(Deflection=2)], closed=True, fc='#8b979d' if k == 'SLAB' else '#24323f' if k == 'EXT' else '#55656f', ec=INK, lw=.7))
    [a.text(10.3, y, t, fontsize=10, va='center', color=DIM) for y, t in ((0, '바닥 ±0'), (CE, '천장 +' + mm(CE)), (1.1, '걸레받이 띠 +1,100'))]; [a.text(z, .5, t, ha='center', fontsize=12) for z, t in ((-5.6, '전기실'), (0, '복도'), (5.6, '시설창고'))]
    for p in J['PIPES']:
        for u, v in zip(p['pts'], p['pts'][1:]):
            if min(u[0], v[0]) < -15.5 < max(u[0], v[0]): a.add_patch(Circle((u[2], u[1]), p['r'], fc='w', ec=CP[p['k']], lw=1.6, zorder=6)); a.text(u[2], u[1] + p['r'] + .03, p['id'], fontsize=7, ha='center', color=CP[p['k']])
    for t in J['TRAYS']:
        if t['x1'] < -15.5 < t['x2']: a.add_patch(Rectangle((t['z'] - t['w'] / 2, t['y']), t['w'], .08, fc='#c9a040', ec=INK, lw=.6))
    a.set_xlim(-10.5, 12.5); a.set_ylim(-1.2, 5); save(f, 'A201_section')
    f, a = sheet('장비 배치도', 'M-101'); base(a, names=False)
    for k, b in items:
        nm = KN.get(k['m'].split('_')[-1]); k['z'] > -13.7 and nm and k['y'] < 2 and a.text((b[0] + b[1]) / 2, -(b[2] + b[3]) / 2, nm, ha='center', va='center', fontsize=5.6, color=INK, zorder=9, rotation=0 if b[1] - b[0] > .8 else 90)
    save(f, 'M101_equipment')
    f, a = sheet('배관 계통 평면도', 'P-101'); base(a, tint=False, names=False)
    for p in J['PIPES']: line(a, [(q[0], q[2]) for q in p['pts']], color=CP[p['k']], lw=1.4 + p['r'] * 16, zorder=9, solid_joinstyle='round'); a.text(p['pts'][0][0], -p['pts'][0][2], p['id'], fontsize=6.5, color=CP[p['k']], zorder=10, bbox=dict(fc='w', ec='none', pad=.4))
    for t in J['TRAYS']: rect(a, t['x1'], t['x2'], t['z'] - t['w'] / 2, t['z'] + t['w'] / 2, fc='#f2dfa8', ec='#a07800', lw=.6, zorder=3)
    for t in J['DUCT']: rect(a, t['x1'], t['x2'], t['z1'], t['z2'], fc='#dfe3e6', ec=INK, lw=.6, zorder=3)
    b = J['BUND']; rect(a, b['x1'], b['x2'], b['z1'], b['z2'], fc='none', ec='#a07800', lw=2.4, zorder=8); w = J['WATER']
    note(a, '빨강 = 소화 · 파랑 = 급수 · 주황 = 급탕 · 보라 = 난방 · 황토 = 유류 · 갈색 = 배수 · 회색 = 배기 연도 · 저수조 %.0f톤 · 유류탱크 %s L 와 방유제' % (w['tankTon'], '{:,}'.format(w['oilL']))); save(f, 'P101_pipes')
    f, a = sheet('전등 · 전열 · 동력 평면도', 'E-101'); base(a, tint=False, furn=False); CL = dict(L1='#c07000', L2='#7a4ac0', L3='#1f7ac0', L4='#2a8a4a', L5='#b03060', L6='#606a20')
    for l in J['LIGHTS']:
        c = CL[l['br']]; line(a, [l['sw'][:2]] + [q[:2] for q in l['lamps']], color=c, lw=.8, ls='--', zorder=6); a.text(l['sw'][0], -l['sw'][1], 'S', fontsize=8, color=c, weight='bold', ha='center', va='center', zorder=9, bbox=dict(fc='w', ec=c, pad=.8))
        for x, z, r in l['lamps']: h, v = (.09, .62) if r else (.62, .09); rect(a, x - h, x + h, z - v, z + v, fc='w', ec=c, lw=1.3, zorder=7)
    for o in J['OUTLETS']: a.plot(o[1], -o[2], marker='o', ms=7, mfc='w', color=INK, zorder=9); a.text(o[1] + .25, -o[2], o[4], fontsize=6.5, va='center', zorder=9)
    for p, q in J['PANEL_AT'].items(): rect(a, q[0] - .27, q[0] + .27, q[1] - .25, q[1], fc=INK, ec=INK, zorder=9); a.text(q[0], -q[1] + .5, p, fontsize=7.5, weight='bold', ha='center', va='center', zorder=10)
    save(f, 'E101_power')
    f, a = sheet('분전반 회로표', 'E-201', '-'); y = 0; a.set_aspect('auto'); a.set_xlim(0, 30); a.set_ylim(24, -1); xs = (0, 2.5, 11, 16, 20, 24)
    for p in J['PANELS']:
        a.text(0, y, p['name'] + ' · 주차단기 ' + p['main'], fontsize=13, weight='bold', color=INK); y += 1; [a.text(x, y, h, fontsize=10, color=DIM) for x, h in zip(xs, ('회로', '부하', '차단기', '부하(VA)', '전류(A)', '전선'))]
        for b, nm, A, k, sq, nt in p['rows']: y += .95; va = load.get((p['id'], b), 0); amp = va / (math.sqrt(3) * 380) if '3상' in nt else va / 220; [a.text(q, y, t, fontsize=10, color=INK) for q, t in zip(xs, (b, nm, '%s %dA' % (k, A), va and '{:,}'.format(va) or '-', va and '%.1f' % amp or '-', '%s㎟ %s' % (sq, nt)))]; a.plot([0, 29.5], [y + .35] * 2, color='#c9ced0', lw=.6)
        y += 2
    save(f, 'E201_panels')
    f, a = sheet('소방 설비 평면도', 'F-101'); base(a, tint=False, furn=False); R = '#c02020'
    for l, x, z, k in J['DETECT']: a.add_patch(Circle((x, -z), .28, fc='w', ec=R, lw=1.2, zorder=8)); a.text(x, -z, dict(dif='차', fix='정', smk='연')[k], fontsize=7.5, ha='center', va='center', color=R, zorder=9)
    [a.plot(x, -z, marker='^', ms=9, color=R, zorder=9) for l, x, z, r in J['EXTS']]
    for l, x, z, r in J['HYDRANT']: rect(a, x - .35, x + .35, z - .25, z, fc=R, ec=INK, zorder=9); a.add_patch(Circle((x, -z), 12.5, fill=False, ec=R, lw=.6, ls=':', zorder=3))
    for g, t in ((J['EXITS'], '비상구'), (J['GUIDES'], '유도')): [a.text(x, -z, t, fontsize=6.5, color='w', ha='center', va='center', zorder=10, bbox=dict(fc='#1a9048', ec='none', pad=1.2)) for l, x, z, *_ in g]
    [a.plot(x, -z, marker='D', ms=7, color='#d09000', zorder=9) for l, x, z, r in J['EMLS'] if z > -13]; note(a, '차 = 차동식 · 정 = 정온식 (보일러 · 발전기 · 유류) · 연 = 연기식 · ▲ 소화기 · ■ 옥내소화전 (점선 = 12.5m) · ◆ 비상조명등'); save(f, 'F101_fire')
    pdf.close(); print('drawings ok', sorted(os.listdir(OUT)))
