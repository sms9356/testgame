# 본관 · 별관 방 가구 배치 CAD (v564, FreeCAD 무화면): tools/rooms/plan.mjs 가 낸 JSON → 방 껍데기 · 가구 솔리드 → 간섭 · 통로 검사 → FCStd · DXF · A3 도면(PDF · PNG)
#   node tools/rooms/plan.mjs <rooms.json> ; ROOM_JSON=… ROOM_OUT=… freecadcmd tools/cad/room_cad.py   (CHECK=1 이면 검사만) · 단위 mm, X = 동, Y = 북(= -z), Z = 위
import FreeCAD as App, Part, json, os, math, sys
J = json.load(open(os.environ['ROOM_JSON'], encoding='utf8')); OUT = os.environ.get('ROOM_OUT', '.'); os.makedirs(OUT, exist_ok=True); V = App.Vector; ok, bad = 0, []
def B(x1, x2, y1, y2, z1, z2): return Part.makeBox(max(1, (x2 - x1) * 1000), max(1, (z2 - z1) * 1000), max(1, (y2 - y1) * 1000), V(x1 * 1000, -z2 * 1000, y1 * 1000))
doc = App.newDocument('Rooms'); PLAN = {}
for r in J:
    R = r['R']; g = doc.addObject('App::DocumentObjectGroup', 'R_' + r['tag'].replace(' ', '_').replace(':', '_')); y = r['y0']; open_ = r['type'] in ('corridor', 'bridge', 'stair')
    if not open_:
        wall = B(R['x1'] - .1, R['x2'] + .1, y, y + 3.1, R['z1'] - .1, R['z2'] + .1).cut(B(R['x1'], R['x2'], y - .1, y + 3.2, R['z1'], R['z2']))
        for d in r['doors']: wall = wall.cut(B(d[0], d[1], y, y + 2.1, d[2] - .3, d[3] + .3))
        o = doc.addObject('Part::Feature', 'WALL'); o.Shape = wall; g.addObject(o)
    S = []
    for q in r['items']:
        b = q['b']; s = B(b[0], b[1], y + b[4], y + b[5], b[2], b[3]); o = doc.addObject('Part::Feature', 'F_' + q['n']); o.Shape = s; o.Label = (q['t'] or q['n']); g.addObject(o); S.append((q, s))
        if not open_:   # 벽 두께(100)를 넘지 않는가: 3cm 넘게 파고든 부피가 있으면 어긋남
            v = s.common(wall).Volume / 1e9; t = max(.0, min(b[1] - b[0], b[3] - b[2])); ok += 1
            if v > .03 * (b[5] - b[4]) * max(b[1] - b[0], b[3] - b[2]) + 1e-6: bad.append('%s: %s 가 벽을 파고든다 %.4f m3' % (r['tag'], q['n'], v))
    big = [(q, s) for q, s in S if (q['b'][1] - q['b'][0]) * (q['b'][3] - q['b'][2]) > .35 and q['b'][5] - q['b'][4] > .3]
    for i, (a, s) in enumerate(big):
        for c, u in big[i + 1:]:
            ok += 1; v = s.common(u).Volume / 1e9; m = min(s.Volume, u.Volume) / 1e9
            if v > .06 * m and v > .004: bad.append('%s: %s × %s 간섭 %.3f m3' % (r['tag'], a['t'] or a['n'], c['t'] or c['n'], v))
    PLAN.setdefault('%s_%d' % (r['tag'].split(' ')[0], r['f'] + 1), []).extend([s for _, s in S] + ([] if open_ else [wall]))
doc.recompute(); print('CAD checks ok %d bad %d' % (ok, len(bad))); [print('BAD', b) for b in bad]
if not os.environ.get('CHECK'):
    doc.saveAs(OUT + '/rooms.FCStd')
    try:
        import importDXF
        for k, L in PLAN.items():
            y = min(s.BoundBox.ZMin for s in L); w = [e for s in L for h in (y + 400, y + 1000, y + 1300) for e in s.slice(V(0, 0, 1), h)]; o = doc.addObject('Part::Feature', 'PLAN_' + k); o.Shape = Part.makeCompound(w); doc.recompute(); importDXF.export([o], OUT + '/%s.dxf' % k)
    except Exception as e: print('dxf fail', repr(e))
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import room_sheets; room_sheets.draw(J, OUT)
