# 본관 · 별관 방 가구 배치 도면 (A3 · 1/60): 방마다 가구 · 앞 방향 · 치수 · 조사 지점(초록) · 옛 조사 지점(붉은 별) (room_cad.py 가 부른다)
import math
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle, Circle
from matplotlib.backends.backend_pdf import PdfPages
from matplotlib import font_manager as fm
INK, DIM, FUR = '#1b2a3a', '#8a3b2a', '#5b7486'; WHERE = dict(main='본관', annex='별관', bridge='연결 다리')
mm = lambda m: '{:,}'.format(int(round(m * 1000)))
def draw(J, OUT):
    [fm.fontManager.addfont('C:/Windows/Fonts/' + f) for f in ('malgun.ttf', 'malgunbd.ttf')]; plt.rcParams['font.family'] = 'Malgun Gothic'; plt.rcParams['axes.unicode_minus'] = False
    pdf = PdfPages(OUT + '/본관 · 별관 방 배치_설계도면.pdf'); W, H, made = 26.4, 16.0, []; order = dict(main=0, bridge=1, annex=2)
    cells = [(r, (r['R']['x2'] - r['R']['x1']) + 1.9, (r['R']['z2'] - r['R']['z1']) + 2.7) for r in sorted(J, key=lambda r: (order[r['tag'].split(' ')[0]], r['f'], r['R']['x1']))]; pages, row, rows, x, y = [], [], [], 0, 0
    for c in cells:   # 줄 채우기: 26.4 × 16.0m (1/60) 안에 방을 늘어놓는다. 복도처럼 긴 것은 한 줄을 따로 쓴다
        w, h = min(c[1], W), c[2]
        if x + w > W + .01: x = 0; y += max(q[2] for q in row); row = []
        if y + h > H + .01: pages.append(rows); rows, row, x, y = [], [], 0, 0
        row.append(c); rows.append((c[0], x, y, w / c[1])); x += w
    pages.append(rows)
    for n, L in enumerate(pages, 1):
        f = plt.figure(figsize=(16.5, 11.7)); a = f.add_axes([.02, .075, .96, .905]); a.set_aspect('equal'); a.axis('off')
        for yy, h, l in ((.017, .966, 1.6), (.017, .050, 1)): f.add_artist(Rectangle((.012, yy), .976, h, fill=False, ec=INK, lw=l, transform=f.transFigure))
        names = sorted({'%s %d층' % (WHERE[r['tag'].split(' ')[0]], r['f'] + 1) for r, *_ in L}); no = 'K-%d' % (100 + n)
        for xx, q, s in ((.025, '서린고등학교 본관 · 별관 가구 배치', 13), (.33, ' · '.join(names), 12), (.60, '축척 1/60 (A3) · 치수 mm · 위 = 복도 쪽 · ● 조사 지점 · ★ 옛 조사 지점', 9), (.93, no, 17)): f.text(xx, .036, q, fontsize=s, weight='bold' if s > 12 else 'normal', color=INK)
        for r, ox, oy, k in L:
            R = r['R']; X = lambda x: ox + 1.1 + (x - R['x1']) * k; Z = lambda z: oy + 1.6 + (z - R['z1']) * k; rec = lambda x1, x2, z1, z2, **o: a.add_patch(Rectangle((X(x1), Z(z1)), (x2 - x1) * k, (z2 - z1) * k, **o)); w, d = R['x2'] - R['x1'], R['z2'] - R['z1']
            rec(R['x1'] - .1, R['x2'] + .1, R['z1'] - .1, R['z2'] + .1, fc='#55656f', ec=INK, lw=.8); rec(R['x1'], R['x2'], R['z1'], R['z2'], fc='#faf7ee', ec=INK, lw=.5)
            for q in r['doors']: rec(q[0], q[1], R['z1'] - .11, R['z1'] + .01, fc='#f0c890', ec=INK, lw=.6)
            for q in sorted(r['items'], key=lambda q: q['b'][5]):
                b = q['b']; hi = b[4] > 1.1; rec(b[0], b[1], b[2], b[3], fc='#dfeaf2' if hi else '#ffffff', ec=FUR, lw=.6, ls=':' if hi else '-', alpha=.9, zorder=3 + b[4]); m = min(b[1] - b[0], b[3] - b[2])
                if m > .28 and not hi: a.plot([X(q['x']), X(q['x'] + math.sin(q['ry']) * m * .42)], [Z(q['z']), Z(q['z'] + math.cos(q['ry']) * m * .42)], color='#b06a2a', lw=.7, zorder=9)
                if (b[1] - b[0]) * (b[3] - b[2]) > .10: a.text((X(b[0]) + X(b[1])) / 2, (Z(b[2]) + Z(b[3])) / 2, q['n'], fontsize=4.2, ha='center', va='center', color=INK, zorder=10, rotation=90 if b[3] - b[2] > 1.6 * (b[1] - b[0]) else 0)
            for s in r['spots']: a.add_patch(Circle((X(s['x']), Z(s['z'])), .075 * k, fc='#1a9a3a', ec='w', lw=.4, zorder=12))
            for p in r['pts']: a.plot(X(p['x']), Z(p['z']), marker='*', ms=6, color='#c02020', zorder=12)
            a.text(X(R['x1']) - .1, oy + .62, '%s · %s %d층' % (r['label'], WHERE[r['tag'].split(' ')[0]], r['f'] + 1), fontsize=9, weight='bold', color=INK, va='center'); a.text(X(R['x2']) + .1, oy + .62, '%.1f㎡ · 가구 %d · 조사 %d' % (w * d, len(r['items']), len(r['spots'])), fontsize=6.6, color=DIM, va='center', ha='right')
            ar = dict(arrowstyle='<->', color=DIM, lw=.6, shrinkA=0, shrinkB=0); a.annotate('', (X(R['x1']), oy + 1.22), (X(R['x2']), oy + 1.22), arrowprops=ar); a.text((X(R['x1']) + X(R['x2'])) / 2, oy + 1.08, mm(w), fontsize=6.4, ha='center', va='center', color=DIM); a.annotate('', (ox + .72, Z(R['z1'])), (ox + .72, Z(R['z2'])), arrowprops=ar); a.text(ox + .52, (Z(R['z1']) + Z(R['z2'])) / 2, mm(d), fontsize=6.4, ha='center', va='center', rotation=90, color=DIM)
        a.set_xlim(-.2, W + .2); a.set_ylim(H + .2, -.2); f.savefig(OUT + '/K%d.png' % (100 + n), dpi=100); pdf.savefig(f); plt.close(f); made.append(no)
    pdf.close(); print('drawings ok', len(made), made[0], '~', made[-1])
