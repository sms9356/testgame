# 가벼운 2D 도면 도우미 (yard_cad.py · guard_cad.py 가 함께 쓴다): 그림 요소를 한 번 적어 DXF · SVG · PNG 셋에 같이 낸다. FreeCAD 가 필요 없다
import math
OUT, PRE = '.', None   # 받을 폴더 · 미리보기(PNG) 폴더 — 쓰는 쪽이 정한다
LAY = {'WALL': (7, '#1c1c1c', .5), 'EDGE': (8, '#6b6b6b', .25), 'HID': (9, '#9a9a9a', .18), 'DIM': (1, '#b03030', .18), 'TEXT': (7, '#222222', .18), 'PLANT': (3, '#3f7a35', .25), 'BRICK': (30, '#a5552e', .3), 'WATER': (5, '#2c5f8a', .35), 'ROAD': (253, '#c9c2b2', .2), 'STEEL': (4, '#2f7f8c', .3)}
class Dxf:   # 외부 도구 없이 쓰는 DXF R12 (한글은 cp949) — 층 · 폴리선 · 원 · 글자만
    def __init__(s): s.o = []
    def g(s, *a):
        for i in range(0, len(a), 2): s.o.append(f'{a[i]:>3}\n{a[i + 1]}')
    def poly(s, L, P, cl):
        s.g(0, 'POLYLINE', 8, L, 66, 1, 70, 1 if cl else 0, 10, 0, 20, 0, 30, 0)
        for x, y in P: s.g(0, 'VERTEX', 8, L, 10, round(x * 1000, 2), 20, round(y * 1000, 2), 30, 0)
        s.g(0, 'SEQEND', 8, L)
    def circle(s, L, x, y, r): s.g(0, 'CIRCLE', 8, L, 10, round(x * 1000, 2), 20, round(y * 1000, 2), 30, 0, 40, round(r * 1000, 2))
    def text(s, L, x, y, t, h, rot, al): s.g(0, 'TEXT', 8, L, 10, round(x * 1000, 2), 20, round(y * 1000, 2), 30, 0, 40, round(h * 1000, 1), 1, t, 50, round(rot, 2), 7, 'KR', 72, al, 73, 2, 11, round(x * 1000, 2), 21, round(y * 1000, 2), 31, 0)
    def save(s, f):
        e, s.o = s.o, []; s.g(0, 'SECTION', 2, 'HEADER', 9, '$ACADVER', 1, 'AC1009', 9, '$DWGCODEPAGE', 3, 'ANSI_949', 9, '$INSUNITS', 70, 4, 0, 'ENDSEC', 0, 'SECTION', 2, 'TABLES', 0, 'TABLE', 2, 'LTYPE', 70, 1, 0, 'LTYPE', 2, 'CONTINUOUS', 70, 0, 3, 'Solid', 72, 65, 73, 0, 40, 0, 0, 'ENDTAB', 0, 'TABLE', 2, 'LAYER', 70, len(LAY))
        for n, (c, _, _w) in LAY.items(): s.g(0, 'LAYER', 2, n, 70, 0, 62, min(c, 255), 6, 'CONTINUOUS')
        s.g(0, 'ENDTAB', 0, 'TABLE', 2, 'STYLE', 70, 1, 0, 'STYLE', 2, 'KR', 70, 0, 40, 0, 41, 1, 50, 0, 71, 0, 42, 200, 3, 'malgun.ttf', 4, '', 0, 'ENDTAB', 0, 'ENDSEC', 0, 'SECTION', 2, 'ENTITIES'); s.o += e; s.g(0, 'ENDSEC', 0, 'EOF'); open(f, 'w', encoding='cp949', errors='replace', newline='\r\n').write('\n'.join(s.o) + '\n')
class Sheet:   # 그림 요소를 한 번 적어 DXF · SVG · 미리보기 셋에 같이 낸다. 단위 m → DXF 는 mm
    def __init__(s, name, title, box, k): s.name, s.title, s.box, s.k, s.e = name, title, box, k, []   # k = 1 m 의 그림 픽셀
    def line(s, L, *p, close=False, fill=None): s.e.append(('L', L, [tuple(q) for q in p], close, fill))
    def rect(s, L, x1, y1, x2, y2, fill=None): s.line(L, (x1, y1), (x2, y1), (x2, y2), (x1, y2), close=True, fill=fill)
    def circ(s, L, x, y, r, fill=None): s.e.append(('C', L, x, y, r, fill))
    def text(s, x, y, t, h=.25, a='m', L='TEXT', rot=0): s.e.append(('T', L, x, y, t, h, a, rot))
    def dim(s, a, b, off, t=None, h=None):   # a → b 치수, off = 옆으로 띄움 (왼쪽 +)
        h = h or 11 / s.k; dx, dy = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dy); ux, uy = dx / l, dy / l; nx, ny = -uy * off, ux * off; g = .25 * (1 if off > 0 else -1) * 16 / s.k; p, q = (a[0] + nx, a[1] + ny), (b[0] + nx, b[1] + ny); s.line('DIM', (a[0] - uy * g, a[1] + ux * g), (p[0] - uy * g, p[1] + ux * g)); s.line('DIM', (b[0] - uy * g, b[1] + ux * g), (q[0] - uy * g, q[1] + ux * g)); s.line('DIM', p, q)
        for e in (p, q): c = 4 / s.k; s.line('DIM', (e[0] - (ux + -uy) * c, e[1] - (uy + ux) * c), (e[0] + (ux - uy) * c, e[1] + (uy + ux) * c))
        rot = math.degrees(math.atan2(uy, ux)); rot = rot - 180 if rot > 91 else rot + 180 if rot < -89 else rot; tx, ty = -math.sin(math.radians(rot)), math.cos(math.radians(rot)); s.text((p[0] + q[0]) / 2 + tx * h * .75, (p[1] + q[1]) / 2 + ty * h * .75, t or f'{round(l * 1000):,}', h, 'm', 'DIM', rot)
    def save(s):
        x0, y0, x1, y1 = s.box; k = s.k; W, H = (x1 - x0) * k, (y1 - y0) * k + 46; X = lambda x: round((x - x0) * k, 2); Yy = lambda y: round((y1 - y) * k, 2)
        d = Dxf()
        o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" font-family="Malgun Gothic, Noto Sans KR, sans-serif"><rect width="100%" height="100%" fill="#fbfaf6"/>']
        for e in s.e:
            L = e[1]; col, w = LAY[L][1], LAY[L][2] * 3.2
            if e[0] == 'L':
                _, _, P, cl, f = e; d.poly(L, P, cl); o.append(f'<path d="M{" L".join(f"{X(x)} {Yy(y)}" for x, y in P)}{"Z" if cl else ""}" fill="{f or "none"}" stroke="{col}" stroke-width="{w:.2f}"/>')
            elif e[0] == 'C': _, _, x, y, r, f = e; d.circle(L, x, y, r); o.append(f'<circle cx="{X(x)}" cy="{Yy(y)}" r="{r * k:.2f}" fill="{f or "none"}" stroke="{col}" stroke-width="{w:.2f}"/>')
            else: _, _, x, y, t, h, a, rot = e; d.text(L, x, y, t, h * .8, rot, {'l': 0, 'm': 1, 'r': 2}[a]); o.append(f'<text x="{X(x)}" y="{Yy(y)}" font-size="{h * k:.1f}" fill="{col}" text-anchor="{dict(m="middle", l="start", r="end")[a]}" dominant-baseline="central"{f" transform=\"rotate({-rot:.1f} {X(x)} {Yy(y)})\"" if rot else ""}>{t}</text>')
        d.text('TEXT', x0, y0 - .6, s.title, .3, 0, 0); o.append(f'<path d="M0 {H - 44:.0f}H{W:.0f}" stroke="#222"/><text x="14" y="{H - 22:.0f}" font-size="16" dominant-baseline="central">{s.title}</text></svg>')
        open(f'{OUT}/{s.name}.svg', 'w', encoding='utf8', newline='\n').write('\n'.join(o)); d.save(f'{OUT}/{s.name}.dxf')
        if PRE:
            from PIL import Image, ImageDraw, ImageFont
            im = Image.new('RGB', (int(W), int(H)), '#fbfaf6'); g = ImageDraw.Draw(im)
            for e in s.e:
                c = LAY[e[1]][1]
                if e[0] == 'L': P = [(X(x), Yy(y)) for x, y in e[2]]; (g.polygon(P, fill=e[4]) if e[4] else None); g.line(P + ([P[0]] if e[3] else []), fill=c, width=2 if LAY[e[1]][2] >= .5 else 1)
                elif e[0] == 'C': r = e[4] * k; g.ellipse([X(e[2]) - r, Yy(e[3]) - r, X(e[2]) + r, Yy(e[3]) + r], outline=c, fill=e[5])
                else:
                    f = ImageFont.truetype('malgun.ttf', max(8, int(e[5] * k))); w, h2 = g.textbbox((0, 0), e[4], font=f)[2:]; t = Image.new('RGBA', (w + 4, h2 + 4), (0, 0, 0, 0)); ImageDraw.Draw(t).text((2, 0), e[4], font=f, fill=c); t = t.rotate(e[7], expand=True); ax = {'m': t.width / 2, 'l': 0, 'r': t.width}[e[6]]; im.paste(t, (int(X(e[2]) - ax), int(Yy(e[3]) - t.height / 2)), t)
            ImageDraw.Draw(im).text((14, H - 34), s.title, font=ImageFont.truetype('malgun.ttf', 16), fill='#222'); im.save(f'{PRE}/{s.name}.png')
