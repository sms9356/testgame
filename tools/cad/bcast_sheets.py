# 본관 4층 방송실 도면 8장: 평면 · 단면 · 칸막이 입면 · 스튜디오 입면 · 가구 장비 배치 · 전원과 신호 계통 · 랙 정면 · 회로와 스피커 표 (bcast_cad.py 가 부른다)
import math, os
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Polygon, Arc, Rectangle, Circle, FancyBboxPatch
from matplotlib.backends.backend_pdf import PdfPages
from matplotlib import font_manager as fm
KN = dict(CNSL='송출 콘솔', CHDK='운영 책상', CPC='운영 PC', CTVB='브라운관 14인치', MHSG='모니터 4대 함', MIXR='음향 믹서', PLYC='합판 회전의자', PARK='전관방송 랙 39U', AVRK='영상 랙 39U', BATB='축전지함', SPKW='벽 스피커', CTAB='회의 탁자', WBRD='화이트보드', MIRN='거울', TRCH='비상 손전등', LOCK='사물함 6칸', TRPS='우승컵 · 상패', sofa='소파', LOWC='낮은 수납장', TPSW='테이프 벽 선반', CABS='기자재함', CABG='소품장', TVST='수상기 받침', DESK='편집 책상', PC='편집 PC', LCD='LCD 모니터', CHAIR='사무 의자', TARC='자료 테이프 선반',
          CRPK='커튼 (묶음)', CRPC='커튼 (닫음)', BDRP='학교 전경 배경막', NDSK='뉴스 데스크', FLWR='조화', PODM='교탁', CAMT='6mm 카메라', LPIP='무대등 5대', RDTB='라디오 탁자', ARC1='마스터 테이프장', ARC2='마스터 테이프장', BLRS='파란 배경막', RTBS='원탁', OTBL='접이 탁자', FCART='의자 운반차', MIC='마이크 스탠드', MSTD='보면대', ASHA='장비 선반', ASHB='장비 선반', TDEV='타이머 장치', CBLW='케이블 걸이')
UN = dict(BLK1='빈 판 1U', BLK2='빈 판 2U', VNT='통풍 판', MON='모니터 판', EMG='비상방송', TIM='프로그램 타이머', CHM='차임 · 사이렌', SEL='스피커 셀렉터', EXC='셀렉터 확장', PRE='프리앰프 9채널', TUN='AM/FM 튜너', CDP='CD 재생기', DCK='더블 카세트 덱', PAM='전력 증폭기 240W', CHG='충전기 DC24V', PDS='전원 분배기', VMN='확인 모니터 2대', VSW='영상 셀렉터', MOD='채널 변조기 10장', CMB='결합기', VTR='DVD · VHS 겸용기', TVT='TV 튜너', DRW='서랍 4U', UPS='무정전 전원 1kVA')
def draw(J, PL, items, X, OUT):
    [fm.fontManager.addfont('C:/Windows/Fonts/' + f) for f in ('malgun.ttf', 'malgunbd.ttf')]; plt.rcParams['font.family'] = 'Malgun Gothic'; plt.rcParams['axes.unicode_minus'] = False
    SI, WL, RM, EQ, ST, GL, DR, MT = (J[k] for k in ('SITE', 'WALLS', 'ROOMS', 'EQ', 'STAGE', 'GLASS', 'DOOR', 'META')); W, CE, Z1, Z2, XP = SI['W'], SI['CEIL'], SI['Z1'], SI['Z2'], SI['XP']; INK, DIM, FUR = '#1b2a3a', '#8a3b2a', '#5b7486'
    mm = lambda m: '{:,}'.format(int(round(m * 1000))); pdf = PdfPages(OUT + '/본관4층방송실_설계도면.pdf'); nm = lambda k: KN.get(k['m'].split('_')[-1], ''); ar = dict(arrowstyle='<->', color=DIM, lw=.8, shrinkA=0, shrinkB=0)
    def sheet(t, no, sc='1/50'):
        f = plt.figure(figsize=(23.4, 16.5)); a = f.add_axes([.025, .075, .95, .895]); a.set_aspect('equal'); a.axis('off')
        for y, h, l in ((.012, .976, 1.6), (.012, .044, 1)): f.add_artist(Rectangle((.01, y), .98, h, fill=False, ec=INK, lw=l, transform=f.transFigure))
        for x, q, s in ((.02, MT['title'], 15), (.38, t, 15), (.67, '축척 %s (A2) · 치수 mm · 2008년 고등학교 방송실 기준' % sc, 10), (.93, no, 18)): f.text(x, .028, q, fontsize=s, weight='bold' if s > 10 and x != .38 else 'normal', color=INK)
        return f, a
    def rect(a, x1, x2, y1, y2, **k): a.add_patch(Rectangle((x1, y1), x2 - x1, y2 - y1, **k))
    def dim(a, p, q, t, off=.12, rot=0): a.annotate('', p, q, arrowprops=ar); a.text((p[0] + q[0]) / 2 - (off if rot else 0), (p[1] + q[1]) / 2 + (0 if rot else off * .5), t, ha='center', va='center' if rot else 'bottom', rotation=rot, fontsize=8, color=DIM)
    def save(f, n): f.savefig(OUT + '/%s.png' % n, dpi=72); pdf.savefig(f); plt.close(f)
    ring = lambda w: [(q.x / 1000, q.y / 1000) for q in w.discretize(Deflection=2)]
    def base(a, tint=True, furn=True, label=False):
        if tint: [rect(a, r['x1'], r['x2'], -r['z2'], -r['z1'], fc=dict(ctrl='#e9ece4', studio='#e4e6ea', store='#efe6d3')[r['id']], ec='none', zorder=0 if r['id'] != 'store' else 1) for r in RM]
        rect(a, ST['x1'], ST['x2'], -ST['z2'], -ST['z1'], fc='#d8dbe2', ec=INK, lw=.8, zorder=1); [a.add_patch(Polygon(ring(w), closed=True, fc='#55656f' if k == 'WALL' else '#24323f', ec=INK, lw=.7, zorder=5)) for k, w in PL['plan']]
        for w in WL:
            for p in w['op']:
                u, v = p['c'] - p['w'] / 2, p['c'] + p['w'] / 2; q = (u, v, -(w['at'] + w['g']), -(w['at'] - w['g'])) if w['ax'] == 'z' else (w['at'] - w['g'], w['at'] + w['g'], -v, -u)
                if p['k'] in ('win', 'glass'): rect(a, *q, fc='#cfe6f2', ec=INK, lw=.7, zorder=6); [a.plot(*((([u, v], [-(w['at'] + d)] * 2)) if w['ax'] == 'z' else (([w['at'] + d] * 2, [-u, -v]))), color=INK, lw=.7, zorder=7) for d in (-.04, .04)]
                if p['k'] == 'slide': rect(a, u - .5, v - .45, .14, .18, fc='#fff', ec=INK, lw=1, zorder=7); a.annotate('', (v + .1, .3), (u, .3), arrowprops=dict(arrowstyle='<|-', color=INK, lw=.8))
                if p['k'] == 'door':
                    h = v if p['hinge'] > 0 else u; n = p['w'] - .06
                    if w['ax'] == 'x': x = w['at'] + w['g']; a.plot([x, x + n], [-h, -h], color=INK, lw=2.4, zorder=7); a.add_patch(Arc((x, -h), 2 * n, 2 * n, theta1=0, theta2=90, color=INK, lw=.6, zorder=7))
                    else: z = w['at'] - w['g']; a.plot([h, h], [-z, -z + n], color=INK, lw=2.4, zorder=7); a.add_patch(Arc((h, -z), 2 * n, 2 * n, theta1=0, theta2=90, color=INK, lw=.6, zorder=7))
        if furn:
            for k, b in sorted(items, key=lambda q: q[1][5]): hi = b[4] > 1.7; rect(a, b[0], b[1], -b[3], -b[2], fc='none' if hi else '#ffffffc0', ec='#a06a3a' if hi else FUR, lw=.8, ls='--' if hi else '-', zorder=3)
        a.annotate('N', (-.9, .2), (-.9, -.9), arrowprops=dict(arrowstyle='-|>', color=INK, lw=1.6), ha='center', fontsize=13, weight='bold'); a.set_xlim(-1.5, W + 1.3); a.set_ylim(-12.2, 1.75)
        if label: [a.text(x, -z, '%s\n%.1f㎡' % (n, s), ha='center', va='center', fontsize=12, weight='bold', color=INK, zorder=9, bbox=dict(fc='#ffffffd0', ec='none', pad=2)) for n, x, z, s in (('조정실', 5.9, 5.35, RM[0]['area'] - 8.9), ('스튜디오', 12.2, 6.1, RM[1]['area']), ('장비실', 7.4, 8.5, RM[2]['area']))]
    f, a = sheet('4층 방송실 평면도', 'A-101'); base(a, label=True)
    for y, xs in ((1.0, [0, .6, 1.6, 9, 9.1 + 8.7]), (-10.9, [0, .5, 8.3, 9.5, 17.3, 17.8]), (-11.4, [0, EQ['x1'], XP, 11.6, ST['x1'], W])): [dim(a, (u, y), (v, y), mm(v - u)) for u, v in zip(xs, xs[1:])]
    dim(a, (0, -11.9), (W, -11.9), mm(W)); [dim(a, (-.45, -u), (-.45, -v), mm(v - u), .16, 90) for u, v in zip([Z1, EQ['z1'], Z2], [EQ['z1'], Z2])]; [dim(a, (W + .5, -u), (W + .5, -v), mm(v - u), .16, 90) for u, v in zip([Z1, ST['z1'], ST['z2'], Z2], [ST['z1'], ST['z2'], Z2])]
    a.text(-1.4, 1.55, '콘솔은 녹음실 창 바로 밑 · 방음문은 창 북쪽 · 랙 두 대는 콘솔 오른쪽(남쪽) 끝에서 운영자를 본다 · 장비실은 잠긴 철문 · 가장 좁은 통로 %.2fm' % min(w for n, w in X['AIS'] if n != 'console'), fontsize=11, color=INK); save(f, 'A101_plan')
    f, a = sheet('종단면도 (창 · 뉴스 데스크, z = 3.2m, 북쪽을 봄)', 'A-201')
    for k, w in PL['cut']: a.add_patch(Polygon([(q.x / 1000, q.z / 1000) for q in w.discretize(Deflection=2)], closed=True, fc=dict(SLAB='#8b979d', CEIL='#c9ced0', STAGE='#b9a08a').get(k, '#55656f'), ec=INK, lw=.7, zorder=4))
    for k, b in sorted(items, key=lambda q: -q[1][3]):
        if b[2] < 5.2 and not (k.get('t') or '').startswith(('mt', 'chM', 'sofa')): near = b[2] < 3.45 and b[3] > 2.2; rect(a, b[0], b[1], b[4], b[5], fc='#fff' if near else '#f3f5f5', ec=INK if near else '#9fb0ba', lw=1 if near else .6, zorder=3 if near else 2)
    rect(a, XP - .03, XP + .03, GL['y0'], GL['y1'], fc='#cfe6f2', ec=INK, lw=.8, zorder=6); e, p = (7.52, 1.16), (16.5, 1.33); a.plot([e[0], p[0]], [e[1], p[1]], color='#c02020', lw=1, ls='--', zorder=8); [a.add_patch(Circle(q, .09, fc='#f0d8c0', ec=INK, zorder=8)) for q in (e, p)]; a.text(11.2, 1.36, '운영자 → 진행자 시선', color='#c02020', fontsize=10, zorder=9)
    [a.text(W + .3, y, t, fontsize=10, va='center', color=DIM) for y, t in ((0, '바닥 ±0'), (ST['h'], '단상 +150'), (CE, '천장 +' + mm(CE)), (3.6, '윗층 바닥 밑 +3,600'), (GL['y0'], '창턱 +' + mm(GL['y0'])), (GL['y1'], '창 위 +' + mm(GL['y1'])))]; [a.text(x, .35, t, fontsize=13, ha='center') for x, t in ((4.4, '조정실'), (11.2, '스튜디오'))]; dim(a, (0, -.45), (XP, -.45), mm(XP)); dim(a, (XP, -.45), (W, -.45), mm(W - XP)); a.set_xlim(-1.2, W + 2.6); a.set_ylim(-1.6, 5); save(f, 'A201_section')
    def elev(a, x0, w_, mir, sel, low, name):   # 벽 입면: 가로 = z (mir 이면 뒤집음)
        g = (lambda z: x0 + (z if not mir else Z2 + Z1 - z)); rect(a, x0 + Z1, x0 + Z2, 0, CE, fc='#fbfaf5', ec=INK, lw=1.2, zorder=1); low and rect(a, x0 + Z1, x0 + Z2, 0, low[0], fc=low[1], ec=INK, lw=.7, zorder=1)
        for k, b in sorted(items, key=lambda q: -q[1][1] if mir else q[1][0]):
            if sel(k, b): u, v = sorted((g(b[2]), g(b[3]))); rect(a, u, v, b[4], b[5], fc='#ffffffe0', ec=FUR, lw=.9, zorder=3); t = nm(k); t and v - u > .3 and a.text((u + v) / 2, (b[4] + b[5]) / 2, t, fontsize=8, ha='center', va='center', color=INK, zorder=6)
        a.text(x0 + (Z1 + Z2) / 2, CE + .25, name, fontsize=13, weight='bold', ha='center', color=INK); return g
    f, a = sheet('칸막이 입면도 (조정실 쪽 · 스튜디오 쪽)', 'A-301', '1/40')
    for x0, mir, sel, low, n in ((0, False, lambda k, b: 7.0 < k['x'] < 9.05 and k.get('t') not in ('chA', 'chB', 'chP', 'av') and b[2] < 7.3, (.9, '#e2cfab'), '조정실에서 본 칸막이 (동쪽을 봄)'), (11.2, True, lambda k, b: 9.05 < k['x'] < 10.9 and k.get('t') != 'side', (.9, '#9dbcb8'), '스튜디오에서 본 칸막이 (서쪽을 봄)')):
        g = elev(a, x0, 0, mir, sel, low, n); u, v = sorted((g(GL['a']), g(GL['b']))); rect(a, u - .09, v + .09, GL['y0'] - .09, GL['y1'] + .09, fc='#b5713a', ec=INK, lw=.8, zorder=2); rect(a, u, v, GL['y0'], GL['y1'], fc='#d9ecf5', ec=INK, lw=.8, zorder=2); a.plot([(u + v) / 2] * 2, [GL['y0'], GL['y1']], color=INK, lw=2.4, zorder=2); u, v = sorted((g(DR['stud']['a']), g(DR['stud']['b']))); rect(a, u, v, 0, DR['stud']['h'], fc='#5a3a28', ec=INK, lw=1, zorder=2); a.text((u + v) / 2, 1.1, '방음문', fontsize=10, color='w', ha='center', zorder=4)
        rect(a, (u + v) / 2 - .17, (u + v) / 2 + .17, 2.3, 2.45, fc='#c02020', ec=INK, zorder=4); a.text((u + v) / 2, 2.52, '방송 중 등', fontsize=8, ha='center'); dim(a, (x0 + Z1, -.3), (x0 + Z2, -.3), mm(Z2 - Z1)); [dim(a, (x0 + Z2 + .25, p), (x0 + Z2 + .25, q), mm(q - p), .14, 90) for p, q in ((0, GL['y0']), (GL['y0'], GL['y1']), (GL['y1'], CE))]
    a.set_xlim(-.6, 22.2); a.set_ylim(-3, 6); save(f, 'A301_partition')
    f, a = sheet('스튜디오 동쪽 벽 · 조정실 서쪽 벽 입면도', 'A-302', '1/40'); g = elev(a, 0, 0, False, lambda k, b: k['x'] > 15.4 and .5 < k['z'] < 9.6 and k.get('t') not in ('mstand', 'curS'), (.9, '#9dbcb8'), '스튜디오 동쪽 벽 (학교 전경 배경막 · 파란 배경막)'); rect(a, ST['z1'], ST['z2'], 0, ST['h'], fc='#b9a08a', ec=INK, lw=.9, zorder=4); rect(a, Z1, Z2, .88, .95, fc='#b5713a', ec=INK, lw=.6, zorder=2); rect(a, Z1, Z2, CE - .09, CE, fc='#b5713a', ec=INK, lw=.6, zorder=2)
    elev(a, 11.2, 0, True, lambda k, b: k['x'] < .9 and .5 < k['z'] < 9.7 and k.get('t') != 'curW', (.9, '#e2cfab'), '조정실 서쪽 벽 (수납장 · 테이프 선반 · 소파 · CCTV)'); [dim(a, (x + Z1, -.3), (x + Z2, -.3), mm(Z2 - Z1)) for x in (0, 11.2)]; a.set_xlim(-.6, 22.2); a.set_ylim(-3, 6); save(f, 'A302_walls')
    f, a = sheet('가구 · 장비 배치도', 'M-101'); base(a); G = {}
    for k, b in items: G.setdefault(nm(k) or k['m'], []).append(b)
    for i, (n, L) in enumerate(G.items()): [(a.text((b[0] + b[1]) / 2, -(b[2] + b[3]) / 2, str(i + 1), fontsize=8.5, weight='bold', ha='center', va='center', color='w', zorder=12, bbox=dict(boxstyle='circle', fc='#a03a2a' if b[4] > 1.7 else '#24506e', ec='none', pad=.22))) for b in L]; c, r = divmod(i, 5); a.text(-1.3 + c * 2.1, -10.55 - r * .33, '%d %s × %d' % (i + 1, n, len(L)), fontsize=9.5, color=INK)
    save(f, 'M101_equipment')
    f, a = sheet('전원 · 음향 · 영상 신호 계통도', 'E-101', '-'); a.set_xlim(0, 30); a.set_ylim(-.5, 20); C = dict(p='#a07800', s='#1f66c0', l='#c02020', v='#2a8a4a')
    def bl(x, y, t, c='w', w=3.1, h=1.05): a.add_patch(FancyBboxPatch((x, y), w, h, boxstyle='round,pad=.03', fc=c, ec=INK, lw=1.1, zorder=3)); a.text(x + w / 2, y + h / 2, t, ha='center', va='center', fontsize=9.5, color=INK, zorder=4); return (x, y, w, h)
    def ln(p, q, c, t='', side='h'): u, v = ((p[0] + p[2], p[1] + p[3] / 2), (q[0], q[1] + q[3] / 2)) if side == 'h' else ((p[0] + p[2] / 2, p[1]), (q[0] + q[2] / 2, q[1] + q[3])); m = (u[0] + v[0]) / 2; a.plot([u[0], m, m, v[0]] if side == 'h' else [u[0], u[0], v[0], v[0]], [u[1], u[1], v[1], v[1]] if side == 'h' else [u[1], (u[1] + v[1]) / 2, (u[1] + v[1]) / 2, v[1]], color=C[c], lw=1.8, zorder=2); a.annotate('', v, (v[0] - .01, v[1]) if side == 'h' else (v[0], v[1] + .01), arrowprops=dict(arrowstyle='-|>', color=C[c], lw=1.8)); t and a.text(m, max(u[1], v[1]) + .1, t, fontsize=8, color=C[c], ha='center')
    a.text(.2, 19.3, '음향 (전관방송)', fontsize=13, weight='bold'); src = [bl(.2, 17.6 - i * 1.35, t, '#eef4fb') for i, t in enumerate(('콘솔 거위목 마이크', '스튜디오 마이크 4', '더블 카세트 덱', 'CD 재생기', 'AM/FM 튜너', '운영 PC 소리'))]; mx = bl(5.2, 16.2, '음향 믹서\n(콘솔)', '#dfeaf7'); pre = bl(9.4, 14.6, '프리앰프 9채널\n(테이프 눈금 = 60)', '#dfeaf7'); [ln(s, mx if i < 2 else pre, 's') for i, s in enumerate(src)]; ln(mx, pre, 's', '라인'); ch = bl(9.4, 12.6, '차임 · 사이렌', '#eef4fb'); tm = bl(9.4, 11.0, '프로그램 타이머\n(수업 종)', '#eef4fb'); em = bl(9.4, 9.4, '비상방송 (화재 수신기 연동)', '#fbe9e7')
    am = bl(14.2, 14.6, '전력 증폭기\n240W × 3', '#f7e3df'); se = bl(18.6, 14.6, '스피커 셀렉터\n16구역 + 묶음 2', '#f7e3df'); [ln(q, am, 's') for q in (pre, ch, tm)]; ln(am, se, 'l', '100V'); ln(em, se, 'l', '우선'); [ln(se, bl(23.4, 18.4 - i * 1.0, '%s  %d개 · %dW' % (n, c, c * w), '#fff7f5', 5.4, .8), 'l') for i, (n, c, w) in enumerate(J['SPK'])]
    a.text(.2, 7.9, '영상 (교내 TV)', fontsize=13, weight='bold'); cm = [bl(.2, 6.4 - i * 1.3, t, '#edf6ef') for i, t in enumerate(('6mm 카메라 2대', 'DVD · VHS 겸용기 3', '운영 PC 자막', 'TV 튜너'))]; sw = bl(5.2, 4.6, '영상 스위처\n(콘솔)', '#dcefe0'); vs = bl(9.4, 4.6, '영상 셀렉터', '#dcefe0'); md = bl(14.2, 4.6, '채널 변조기 10장', '#dcefe0'); cb = bl(18.6, 4.6, '결합기 · 증폭기', '#dcefe0'); tv = bl(23.4, 4.6, '교실 TV · 식당 TV', '#f2faf3', 5.4); mo = bl(9.4, 2.4, '창 위 모니터 4대', '#f2faf3'); [ln(c, sw, 'v') for c in cm]; ln(sw, vs, 'v'); ln(vs, md, 'v'); ln(md, cb, 'v'); ln(cb, tv, 'v', '동축'); ln(sw, mo, 'v')
    a.text(14.2, 2.9, '전원 순서: 전원 분배기 ON → 앰프 3 · 2 · 1 (딸깍) → 보호 회로 3초 → 구역 선택 → 오름 차임 → 마이크 → 내림 차임 → 구역 해제 → 거꾸로 끔\n수업 종 타이머와 충전기는 늘 켜 둔다 · 정전이면 축전지함(DC 24V)이 비상방송을 30분 잇는다', fontsize=10, color=INK, va='top'); save(f, 'E101_signal')
    f, a = sheet('19인치 랙 정면도 (장비마다 단추 · 표시등 자리)', 'E-201', '1/5'); LC = dict(r='#d03020', g='#2a9a4a', a='#d09020')
    for x0, L, t in ((0, J['PA'], '전관방송 랙 (PARK)'), (980, J['AV'], '영상 랙 (AVRK)')):
        rect(a, x0 - 58, x0 + 541, 0, 1950, fc='#ece6d4', ec=INK, lw=1.2, zorder=1); rect(a, x0 - 2, x0 + 485, J['RACK']['y0'], J['RACK']['y0'] + J['RACK']['H'], fc='#111', ec=INK, lw=.8, zorder=1); a.text(x0 + 241, 1985, t, ha='center', fontsize=13, weight='bold')
        for e in L:
            u = J['UNITS'][e['n']]; y, h = e['y'], u['u'] * 44.45; rect(a, x0, x0 + 482.6, y + .6, y + h - .6, fc='#2b2d30' if e['n'] != 'VTR' else '#c9ccd0', ec='#777', lw=.5, zorder=2); a.text(x0 + 556, y + h / 2, '%s  %dU' % (UN[e['n']], u['u']), fontsize=8.5, va='center', color=INK)
            for c in u['c']:
                t = c['t']; k = dict(zorder=4, lw=.4)
                if t in ('key', 'rocker'): rect(a, x0 + c['x'] - c['w'] / 2, x0 + c['x'] + c['w'] / 2, y + c['y'] - c['h'] / 2, y + c['y'] + c['h'] / 2, fc=LC.get(c.get('led'), '#9aa0a4'), ec='#ddd', **k)
                elif t in ('led', 'knob', 'jack', 'grille'): a.add_patch(Circle((x0 + c['x'], y + c['y']), c['r'], fc=LC.get(c.get('c'), '#555'), ec='#ccc', **k))
                elif t == 'fader': a.plot([x0 + c['x']] * 2, [y + c['y1'], y + c['y2']], color='#ddd', lw=1.2, zorder=4)
                elif t == 'mic': a.add_patch(Circle((x0 + c['x'], y + c['y']), 26, fc='#33506a', ec='#ccc', **k))
                elif t == 'deck': rect(a, x0 + c['x1'], x0 + c['x2'], y + c['y1'], y + c['y2'], fc='#3a3d42', ec='#bbb', **k); rect(a, x0 + c['wx1'], x0 + c['wx2'], y + c['wy1'], y + c['wy2'], fc='#101a18', ec='#999', **k)
                elif 'x1' in c: rect(a, x0 + c['x1'], x0 + c['x2'], y + c['y1'], y + c['y2'], fc=dict(win='#3a0c0c', crt='#223430', strip='#f0ead4', card='#d9d5c8', vtr='#c9ccd0', draw='#33363a', tray='#3a3d42').get(t, '#1a1a1a'), ec='#888', **k)
    a.set_xlim(-120, 1960); a.set_ylim(-60, 2060); save(f, 'E201_racks')
    f, a = sheet('방송 전용 분전함 · 스피커 부하 · 잔향 표', 'E-202', '-'); a.set_aspect('auto'); a.set_xlim(0, 30); a.set_ylim(27, -1); y = 0; a.text(0, y, '분전함 LP-4B (단상 220V · 주차단기 MCCB 50A)', fontsize=13, weight='bold'); xs = (0, 1.6, 13, 18, 22, 25); y += 1.1; [a.text(x, y, h, fontsize=10.5, color=DIM) for x, h in zip(xs, ('회로', '부하', '차단기', '전선', '부하(VA)', '전류(A)'))]
    for no, n, br, sq, va in J['CIRC']: y += .95; [a.text(x, y, t, fontsize=10.5) for x, t in zip(xs, (no, n, br, sq, '{:,}'.format(va), '%.1f' % (va / 220)))]; a.plot([0, 28], [y + .3] * 2, color='#c9ced0', lw=.6)
    y += 1.8; a.text(0, y, '스피커 부하: 합계 %d W / 앰프 %d W (%.0f%%)' % (X['SPW'], J['AMPW'], X['SPW'] / J['AMPW'] * 100), fontsize=13, weight='bold')
    for i, (n, c, w) in enumerate(J['SPK']): r, q = i % 4, i // 4; a.text(q * 9, y + 1.1 + r * .85, '%s · %d개 × %dW = %dW' % (n, c, w, c * w), fontsize=10.5)
    y += 5.6; a.text(0, y, '잔향 시간 (사빈 식, 500Hz): 스튜디오 %.2f초 (목표 0.2~0.45) · 조정실 %.2f초' % (X['RT']['studio'], X['RT']['ctrl']), fontsize=13, weight='bold')
    for i, (k, L) in enumerate(J['ABS'].items()): [a.text(i * 14, y + 1.1 + j * .85, '%s · %.1f㎡ × %.3g' % (n, s, c), fontsize=10.5) for j, (n, s, c) in enumerate(L)]
    y += 6; a.text(0, y, '자리까지 가장 좁은 통로 (m): ' + ' · '.join('%s %.2f' % q for q in X['AIS'][:9]), fontsize=10); save(f, 'E202_tables'); pdf.close(); print('drawings ok', sorted(os.listdir(OUT)))
