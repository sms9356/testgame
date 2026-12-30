# 정문 경비실 도면 (v574): guard_json.mjs 가 낸 JSON → DXF + SVG + PNG 여섯 장 (치수 mm · 북쪽이 위)
#   node tools/cad/guard_json.mjs guard.json ; python tools/cad/guard_cad.py guard.json docs/floorplans/guard [PNG 폴더]
import json, sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import sheet2d; from sheet2d import Sheet
J = json.load(open(sys.argv[1], encoding='utf8')); OUT = sys.argv[2]; os.makedirs(OUT, exist_ok=True); sheet2d.OUT = OUT; sheet2d.PRE = sys.argv[3] if len(sys.argv) > 3 else OUT
S, D, R, T = J['SITE'], J['D'], J['ROOF'], J['TOP']; WALLS, KIT, ROOMS = J['WALLS'], J['KIT'], J['ROOMS']; n = lambda z: -z; FC, FL = D['FL'] + D['CEIL'], D['FL']
WF, BR, ST, GL, FN = '#b9b2a4', '#d9a58c', '#efe9da', '#cfe3ea', {'lino': '#efe8d6', 'tile': '#e3e9ea', 'ondol': '#f0dcae'}
NM = dict(cpanel='계기판', desk='책상', console='관제 콘솔', rack='장비 함', sink='개수대', fridge='냉장고', shelf='선반', ktable='탁자', locker='사물함', tv='TV', cab='철제 캐비닛', bed='이부자리', lowt='상', keycab='열쇠보관함', mwall='모니터 9', heat='난로', acout='실외기', barr='차단대', mail='우편함', bicycle='자전거', notice='게시판', brom='빗자루', panel='분전반', receiver='수신기', eqbox='열쇠함')
def rect(s, L, r, fill=None): s.rect(L, r['x1'], n(r['z2']), r['x2'], n(r['z1']), fill)
def walls(s, plain=False):
    for w in WALLS:
        h = w['t'] / 2; X = w['ax'] == 'x'; a = w['a']
        def seg(p, q, L='WALL', f=WF): s.rect(L, *((p, n(w['at'] + h), q, n(w['at'] - h)) if X else (w['at'] - h, n(q), w['at'] + h, n(p))), fill=f)
        for o in w['op']:
            if o['a'] > a: seg(a, o['a'])
            a = o['b']
            if o['k'] in ('win', 'high'):
                seg(o['a'], o['b'], 'EDGE', GL); m = o.get('n', 1)
                for i in range(m):   # 미닫이 짝: 두 홈에 엇갈려
                    p, q = o['a'] + (o['b'] - o['a']) * i / m, o['a'] + (o['b'] - o['a']) * (i + 1) / m; k = .025 * (1 if i % 2 else -1); s.line('STEEL', *(((p, n(w['at'] + k)), (q, n(w['at'] + k))) if X else ((w['at'] + k, n(p)), (w['at'] + k, n(q)))))
        if w['b'] > a: seg(a, w['b'])
def leaf(s, hx, hz, w, a0, a1): s.line('EDGE', *[(hx + math.cos(a0 + (a1 - a0) * i / 14) * w, n(hz + math.sin(a0 + (a1 - a0) * i / 14) * w)) for i in range(15)])
def doors(s):
    d = J['DOOR']; rect(s, 'STEEL', J['leaf'], '#2f7f8c'); leaf(s, d['hx'], d['hz'], d['w'], math.pi / 2, math.pi)
    for q in J['STAY']: rect(s, 'STEEL', q, '#2f7f8c')
def rooms(s, names=True):
    for r in ROOMS: rect(s, 'EDGE', r, FN[r['fin']])
    if names:
        for r, (dx, dz) in zip(ROOMS, ((-.15, 1.02), (0, .28), (-.25, .06), (0, .75), (-.15, -.20))): s.text(r['cx'] + dx, n(r['cz'] + dz), r['name'], .15); s.text(r['cx'] + dx, n(r['cz'] + dz + .17), f"{r['area']:.1f} ㎡", .11)
def kit(s, ids=None, names=True, L='EDGE', fill='#ffffff'):
    for k in KIT:
        if ids and k['id'] not in ids: continue
        hi = k.get('on') in ('w',) or k.get('wallx'); rect(s, 'HID' if hi else L, k['fp'], None if hi or k.get('on') else fill)
        if names and k['id'] in NM: f = k['fp']; w, h = f['x2'] - f['x1'], f['z2'] - f['z1']; s.text((f['x1'] + f['x2']) / 2, n((f['z1'] + f['z2']) / 2), NM[k['id']], .085 if max(w, h) > .3 else .07, rot=90 if h > w * 1.6 and w < .5 else 0)
# ── 1. 배치 ──
s = Sheet('01_site', '경비실 배치도 — 정문 안 동쪽, 진입 광장 옆 900 · 담에서 2,850 (단위 mm · 북쪽이 위)', (-7.5, -74.6, 21, -55.8), 42)
for a in J['AROUND']:
    q = dict(x1=max(a[1], -7.5), x2=min(a[2], 21), z1=max(a[3], 55.8), z2=min(a[4], 74.6)); flat = a[5] == 0; g_ = a[0] in ('향나무', '담 밑 화단'); rect(s, 'PLANT' if g_ else 'ROAD' if flat else 'WALL', q, '#c9d8b4' if g_ else '#e9e3d5' if flat else '#b9b2a4')
s.rect('WALL', -7.5, n(70.25), -4.5, n(69.75), '#b9b2a4'); s.rect('WALL', -5.15, n(70.65), -3.85, n(69.35), '#b9b2a4'); s.rect('WALL', -4.2, n(74), -3.8, n(70), '#b9b2a4'); s.text(0, n(72.2), '정문 (밖으로 열림)', .42); s.text(-.4, n(61.5), '진입 광장', .5); s.text(12.5, n(58.05), '산책로', .42); s.text(18.2, n(63.5), '교직원 주차장', .42); s.text(12.3, n(70.0), '담 높이 2,800', .28); s.text(4.3, n(66.05), '가로등', .24)
rect(s, 'ROAD', J['PAVE'], '#ded6c4'); rect(s, 'EDGE', J['APRON'], '#dcd7cc'); rect(s, 'HID', R); rooms(s, False); walls(s); doors(s); kit(s, names=False); s.text(9.7, n(61.55), '경비실 8,800 × 4,600', .42)
for k, c in (('guard', 'BRICK'), ('window', 'PLANT')): s.line(c, *[(x, n(z)) for x, z in J['ROUTES'][k]])
s.text(2.1, n(68.65), '경비 동선', .26, L='BRICK'); s.text(2.2, n(65.7), '창구', .26, L='PLANT')
for v in J['VIEWS']:
    x, z = v[1], v[3]; q = J['SEAT']; t = min(1, (z - 55.8 if z < 60 else 1) and 1)
    if z < 56: t = (56 - q['z']) / (z - q['z'])
    s.line('DIM', (q['x'], n(q['z'])), (q['x'] + (x - q['x']) * t, n(q['z'] + (z - q['z']) * t)))
s.dim((4.4, n(66.9)), (S['x1'], n(66.9)), -4.6, '900'); s.dim((S['x1'], n(62.3)), (S['x2'], n(62.3)), 1.5); s.dim((S['x2'], n(S['z2'])), (S['x2'], n(69.75)), 1.0); s.dim((S['x2'], n(S['z1'])), (S['x2'], n(S['z2'])), 1.0); s.save()
# ── 2. 평면 ──
s = Sheet('02_plan', '경비실 평면도 — 관제 · 근무실 · 탕비 세면 · 열쇠보관실 · 숙직실 (바깥 치수 8,800 × 4,600 · 처마 500)', (3.4, -69.5, 16.2, -60.2), 118)
rect(s, 'ROAD', J['PAVE'], '#e6dfcf'); rect(s, 'EDGE', J['APRON'], '#e4e0d6'); rect(s, 'HID', R); rooms(s); kit(s); walls(s); doors(s); c = J['COUNTER']; rect(s, 'WALL', c['out'], '#a9a69c'); rect(s, 'BRICK', c['in'], '#d8b98a')
s.text(c['out']['x1'] - .1, n(64.55), '민원 창구 돌 선반', .11, rot=90); s.text(4.05, n(66.95), '광장에서 →', .13); s.text(8.45, n(68.35), '문 950 × 2,100 (밖으로 여닫이, 동쪽 경첩)', .12)
q = [S['x1'], 5.95, 7.35, 7.95, 8.90, 11.90, 13.20, S['x2']]; [s.dim((a, n(69.0)), (b, n(69.0)), -.0001) for a, b in zip(q, q[1:])]; s.dim((S['x1'], n(69.0)), (S['x2'], n(69.0)), -.28)
q = [S['x1'], 5.85, 7.45, 10.05, 10.85, 11.70, 12.30, S['x2']]; [s.dim((a, n(61.2)), (b, n(61.2)), .0001) for a, b in zip(q, q[1:])]
q = [S['x1'], S['x1'] + D['T'], J['LN']['a'] - D['P'] / 2, J['LN']['a'] + D['P'] / 2, J['LN']['b'] - D['P'] / 2, J['LN']['b'] + D['P'] / 2, S['x2'] - D['T'], S['x2']]; [s.dim((a, n(60.75)), (b, n(60.75)), .0001) for a, b in zip(q, q[1:]) if b - a > .3]
q = [S['z1'], 62.85, 66.25, S['z2']]; [s.dim((4.45, n(a)), (4.45, n(b)), .0001) for a, b in zip(q, q[1:])]; q = [S['z1'] + D['T'], J['LN']['c'] - D['P'] / 2, J['LN']['c'] + D['P'] / 2, S['z2'] - D['T']]; [s.dim((15.15, n(a)), (15.15, n(b)), .0001) for a, b in zip(q, q[1:]) if b - a > .3]; s.dim((15.55, n(S['z1'])), (15.55, n(S['z2'])), .0001)
for t, x, y, dx, dy in (('A', 5.0, 63.95, 9.6, 0), ('B', 5.0, 65.72, 9.6, 0), ('C', 7.35, 61.9, 0, 5.4)): s.line('BRICK', (x, n(y)), (x + (.25 if dx else 0), n(y + (.25 if dy else 0)))); s.line('BRICK', (x + dx, n(y + dy)), (x + dx - (.25 if dx else 0), n(y + dy - (.25 if dy else 0)))); s.text(x + dx + (.12 if dx else 0), n(y + dy + (.12 if dy else 0)), t, .18, L='BRICK')
s.save()
# ── 3. 입면 넷 ──
s = Sheet('03_elevations', '경비실 입면도 — 아래 1,000 적갈색 치장벽돌 · 미색 줄눈 / 흰 시멘트 띠 80 / 위 미색 뿜칠 / 흰 콘크리트 지붕판 180 + 난간 300 (꼭대기 3,200)', (-.6, -5.1, 23.6, 4.6), 66)
def elev(x0, g, W, side, title):
    w = next(q for q in WALLS if q['id'] == side); lo, hi = w['a'], w['b']; flip = side in 'NE'; U = lambda u: x0 + ((hi - u) if flip else (u - lo)); y = lambda v: g + v; X = w['ax'] == 'x'
    s.line('WALL', (x0 - 1.1, g), (x0 + W + 1.1, g)); s.rect('WALL', x0, y(D['BRICK'] + D['BAND']), x0 + W, y(FC), ST); s.rect('BRICK', x0, y(0), x0 + W, y(D['BRICK']), BR)
    for i in range(1, 15): s.line('BRICK', (x0, y(i * .067)), (x0 + W, y(i * .067)))
    s.rect('EDGE', x0 - .015, y(D['BRICK']), x0 + W + .015, y(D['BRICK'] + D['BAND']), '#ffffff')
    for o in w['op']:
        a, b = sorted((U(o['a']), U(o['b'])))
        if o['k'] == 'door': s.rect('WALL', a, y(0), b, y(o['y1']), '#8a9aa6'); s.rect('EDGE', a + .22, y(1.35), b - .22, y(1.90), GL); h = U(o['hinge']); q = b - .1 if abs(h - a) < .1 else a + .1; s.circ('WALL', q, y(1.0), .03, '#444444'); t = J['TRANSOM']; s.rect('STEEL', a - .05, y(0), a, y(t['y1'] + .05), '#8a9aa6'); s.rect('STEEL', b, y(0), b + .05, y(t['y1'] + .05), '#8a9aa6'); s.rect('WALL', a, y(t['y0']), b, y(t['y1']), GL)   # 문 위 교창
        else:
            s.rect('WALL', a, y(o['y0']), b, y(o['y1']), GL); m = o.get('n', 1); [s.rect('STEEL', a + (b - a) * i / m, y(o['y0']), a + (b - a) * (i + 1) / m, y(o['y1'])) for i in range(m)]
            if o.get('bar'): [s.line('WALL', (a + (b - a) * i / 12, y(o['y0'] - .03)), (a + (b - a) * i / 12, y(o['y1'] + .03))) for i in range(13)]
            else: s.rect('EDGE', a - .04, y(o['y0'] - .06), b + .04, y(o['y0']), '#ffffff')
    if side == 'W': c = J['COUNTER']['out']; s.rect('WALL', U(c['z1']), y(c['y'] - c['t']), U(c['z2']), y(c['y']), '#a9a69c')
    for k in KIT:
        f = k['fp']; e = k.get('on') == 'ext' or k.get('ext'); near = {'W': f['x2'] <= S['x1'] + .03, 'E': f['x1'] >= S['x2'] - .03, 'N': f['z2'] <= S['z1'] + .03, 'S': f['z1'] >= S['z2'] - .03}[side]
        if e and near and not k['id'].startswith('gril'):
            a, b = sorted((U(f['x1' if X else 'z1']), U(f['x2' if X else 'z2']))); s.rect('EDGE', a, y(k['ys'][0]), b, y(k['ys'][1]), '#f4f2ec'); t = NM.get(k['id']) or {'lampS': '', 'lampW': '등', 'name': '현판', 'meter': '계량기'}.get(k['id'], ''); s.text((a + b) / 2, y(sum(k['ys']) / 2), t, .13, rot=90 if b - a < .3 else 0)
    e = D['EAVE']; s.rect('WALL', x0 - e, y(FC), x0 + W + e, y(FC + D['SLAB']), '#ffffff'); s.rect('WALL', x0 - e, y(FC + D['SLAB']), x0 + W + e, y(T), '#ffffff'); p = x0 + W - .12 if side in 'SN' else None
    if p: s.rect('STEEL', p - .05, y(.1), p + .05, y(FC), '#d8dcdc')
    s.text(x0 + W / 2, y(T + .28), title, .24)
elev(.6, .5, 4.6, 'W', '서쪽 — 광장 (민원 창구)'); elev(7.2, .5, 8.8, 'S', '남쪽 — 정문 · 담 (출입문)'); elev(18.0, .5, 4.6, 'E', '동쪽 — 주차장'); elev(7.2, -4.4, 8.8, 'N', '북쪽 — 운동장'); g = .5
s.dim((5.75, g), (5.75, g + 1), -.0001); s.dim((5.75, g + 1), (5.75, g + 2.2), -.0001); s.dim((5.75, g + 2.2), (5.75, g + FC), -.0001); s.dim((6.05, g), (6.05, g + T), -.12); s.dim((16.75, g), (16.75, g + 2.1), -.0001)
s.text(.2, -2.0, '마감', .22, 'l'); [s.text(.2, -2.35 - i * .27, t, .15, 'l') for i, t in enumerate(('벽돌 190 × 57 · 줄눈 10 (게임 재질 brick)', '뿜칠 미색 (fac_stucco · 새 본관과 같은 색)', '창틀 회색 알루미늄 70 · 유리 5 · 방충망 안쪽', '문 회청색 철문 · 위 1/3 망입 유리', '빗물받이 100 각 · 물받이는 지붕판 속', '벽 아래 이끼 · 처마 밑 빗물 자국 · 창 밑 녹물'))]
s.save()
# ── 4. 단면 셋 ──
s = Sheet('04_sections', '경비실 단면도 — 바닥 +20 · 천장 2,700 · 온돌 +180', (-.6, -5.2, 21.6, 4.5), 70)
def sect(x0, g, ax, at, look, title):   # ax 'z' = z 를 자른다(동서로 길게) · look -1 북/서 · +1 남/동 을 본다
    X = ax == 'z'; lo, hi = (S['x1'], S['x2']) if X else (S['z1'], S['z2']); flip = look > 0 if X else look < 0; U = lambda u: x0 + ((hi - u) if flip else (u - lo)); y = lambda v: g + v; W = hi - lo; e = D['EAVE']
    s.line('WALL', (x0 - 1, g), (x0 + W + 1, g)); s.rect('WALL', x0, y(-.35), x0 + W, y(FL), '#c9c4b8')
    for r in ROOMS:
        if not ((r['z1'] < at < r['z2']) if X else (r['x1'] < at < r['x2'])): continue
        a, b = sorted((U(r['x1' if X else 'z1']), U(r['x2' if X else 'z2']))); s.rect('EDGE', a, y(r['y']), b, y(FC), '#f7f3e8'); s.rect('EDGE', a, y(r['y']), b, y(D['DADO']), '#dfe7d6') if r['id'] == 'office' else None
        if r['y'] > .1: s.rect('BRICK', a, y(FL), b, y(r['y']), '#e0c088')
        far = r[('z' if X else 'x') + ('1' if look < 0 else '2')]
        for w in WALLS:
            if w['ax'] == ('x' if X else 'z') and abs(w['at'] - far) < w['t'] / 2 + .01:
                for o in w['op']:
                    if o['b'] > r['x1' if X else 'z1'] and o['a'] < r['x2' if X else 'z2']: p, q = sorted((U(o['a']), U(o['b']))); s.rect('STEEL', p, y(o['y0']), q, y(o['y1']), GL if o['k'] in ('win', 'high') else '#c4ccd0')
        ks = [k for k in KIT if k['fp']['x1'] > r['x1'] - .05 and k['fp']['x2'] < r['x2'] + .05 and k['fp']['z1'] > r['z1'] - .05 and k['fp']['z2'] < r['z2'] + .05]; c = lambda k: (k['fp']['z1'] + k['fp']['z2']) / 2 if X else (k['fp']['x1'] + k['fp']['x2']) / 2
        for k in sorted(ks, key=lambda k: c(k) * -look):
            if (c(k) - at) * look < 0: continue
            f = k['fp']; p, q = sorted((U(f['x1' if X else 'z1']), U(f['x2' if X else 'z2']))); s.rect('EDGE', p, y(FL + k['ys'][0]), q, y(FL + k['ys'][1]), '#ffffff')
            if k['id'] in NM and q - p > .2: s.text((p + q) / 2, y(FL + sum(k['ys']) / 2), NM[k['id']], .11)
        for l in J['LAMPS']:
            if l['room'] == r['id']: p = U(l['x' if X else 'z']); s.rect('STEEL', p - .3, y(FC - .1), p + .3, y(FC - .03), '#fff6c8')
        s.text((a + b) / 2, y(FC - .26), r['name'], .13)
    for w in WALLS:
        if w['ax'] == ('z' if X else 'x') and w['a'] < at < w['b']:
            h = w['t'] / 2; p, q = sorted((U(w['at'] - h), U(w['at'] + h))); o = next((o for o in w['op'] if o['a'] < at < o['b']), None)
            if not o: s.rect('WALL', p, y(0), q, y(FC), WF)
            else: (s.rect('WALL', p, y(0), q, y(o['y0']), WF) if o['y0'] > 0 else None); s.rect('WALL', p, y(o['y1']), q, y(FC), WF); (s.rect('STEEL', (p + q) / 2 - .02, y(o['y0']), (p + q) / 2 + .02, y(o['y1']), GL) if o['k'] in ('win', 'high') else None)
    s.rect('WALL', x0 - e, y(FC), x0 + W + e, y(FC + D['SLAB']), WF); [s.rect('WALL', q, y(FC + D['SLAB']), q + .12, y(T), WF) for q in (x0 - e, x0 + W + e - .12)]; s.text(x0 + W / 2, y(T + .25), title, .22)
sect(.6, .3, 'z', 63.95, -1, '단면 A — 북쪽을 봄: 관제 자리 · 탕비 · 열쇠보관실'); sect(.6, -4.6, 'z', 65.72, 1, '단면 B — 남쪽을 봄: 숙직실 온돌 · 출입문'); sect(13.4, .3, 'x', 7.35, -1, '단면 C — 서쪽을 봄: 창구 책상')
g = .3; s.dim((10.3, g + FL), (10.3, g + FC), -.0001, '2,700'); s.dim((10.65, g), (10.65, g + T), -.0001); q = J['SEAT']; s.text(13.4, -.75, f"앉은 눈높이 {round(q['eye'] * 1000):,} · 창 1,000~2,200 → 정문 · 광장 · 산책로 · 운동장이 보인다", .15, 'l'); s.save()
# ── 5. 전기 · 소방 ──
s = Sheet('05_mep', '경비실 전기 · 조명 · 소방 — 회로 ext:guard(등 · 콘센트) · ext:cctv(관제) · 에어컨', (4.2, -68.6, 18.6, -61.0), 100)
rooms(s, False); kit(s, names=False, L='HID', fill='#faf8f2'); walls(s); doors(s); P, F = J['POWER'], J['FIRE']; pos = {}
for l in J['LAMPS']:
    x, z = l['x'], l['z']; pos[l['id']] = (x, z)
    if l['kind'] == 'tube': (s.rect('STEEL', x - .63, n(z + .09), x + .63, n(z - .09), '#fff6c8') if not l.get('ry') else s.rect('STEEL', x - .09, n(z + .63), x + .09, n(z - .63), '#fff6c8'))
    else: s.circ('STEEL', x, n(z), .19 if l['kind'] == 'ring' else .09, '#fff6c8')
    s.text(x + .02, n(z - .2), l['id'], .12)
for q in P['switches']:
    for l in J['LAMPS']:
        if l['sw'] == q['id']: s.line('DIM', (q['x'], n(q['z'])), (l['x'], n(l['z'])))
    s.circ('DIM', q['x'], n(q['z']), .05, '#b03030'); s.text(q['x'] + .1, n(q['z'] + .12), q['id'], .11, 'l', 'DIM')
for q in P['outlets']: s.circ('BRICK', q['x'], n(q['z']), .06, '#ffffff'); s.text(q['x'], n(q['z']), 'C', .08, L='BRICK')
q = P['panel']; s.rect('BRICK', q['x'], n(q['z'] + .2), q['x'] + .12, n(q['z'] - .2), '#e6b08a'); s.text(q['x'] + .18, n(q['z']), '분전반', .11, 'l', 'BRICK')
for h in F['heat']: s.circ('WATER', h['x'], n(h['z']), .09, '#d5e6f2'); s.text(h['x'] + .13, n(h['z']), '열', .1, 'l', 'WATER')
for e in F['ext']: s.circ('BRICK', e['x'], n(e['z']), .11, '#d04030'); s.text(e['x'] - .16, n(e['z']), '소화기', .1, 'r', 'BRICK')
s.text(9.35, n(66.44), '화재 수신기', .1, L='BRICK'); q = F['exit']; s.rect('PLANT', q['x'] - .18, n(66.7), q['x'] + .18, n(66.62), '#9fd6a4'); s.text(q['x'], n(66.48), '유도등', .1, L='PLANT'); q = F['emerg']; s.rect('PLANT', q['x'] - .1, n(q['z'] + .15), q['x'], n(q['z'] - .15), '#9fd6a4'); s.text(q['x'] - .14, n(q['z']), '비상등', .1, 'r', 'PLANT')
q = J['CCTV_CAM']; s.circ('WATER', q['x'], n(q['z']), .07, '#2c5f8a'); s.text(q['x'] - .02, n(q['z'] - .16), 'CCTV', .09, L='WATER')
for i, t in enumerate(('기호', 'L1~L4 형광등 40W 두 등 · L5 둥근 형광등 · X1 X2 벽등', 'SW1 근무실 + 바깥 (guardlight 자리)', 'SW2 탕비 · 열쇠보관실   SW3 숙직실', 'C 콘센트 · 열 정온식 감지기', 'ext:guard 20A · ext:cctv 15A · 에어컨 20A', '진짜 광원은 둘 (office · back), 나머지는 구운 빛')): s.text(14.6, n(62.6 + i * .32), t, .14 if i else .18, 'l')
s.save()
# ── 6. 상호작용 자리 ──
s = Sheet('06_anchors', '상호작용 자리 — 옛 id 그대로 새 자리 (번호는 오른쪽 표)', (4.2, -68.6, 20.6, -61.0), 100)
rooms(s, False); kit(s, names=False, L='HID', fill='#faf8f2'); walls(s); doors(s); own = {'guardRoom': '#2f7f8c', 'guardAnnex': '#a5552e', 'guardLife': '#3f7a35'}
for i, (k, a) in enumerate(J['ANCHORS'].items()): s.circ('EDGE', a['x'], n(a['z']), .075, own.get(a['f'], '#2c5f8a')); s.text(a['x'] + .1, n(a['z'] - .08), str(i + 1), .1, 'l'); s.text(14.8 + (i // 24) * 2.9, n(61.7 + (i % 24) * .275), f"{i + 1} {k}  ({a['x']:.2f}, {a['z']:.2f}, {a['y']:.2f})", .12, 'l')
s.text(4.4, n(68.3), '청록 guardRoom · 갈색 guardAnnex · 초록 guardLife · 파랑 game / fiveZones / campusRelayout', .14, 'l'); s.save(); print('sheets 6')
