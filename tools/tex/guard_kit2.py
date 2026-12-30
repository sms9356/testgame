# 새 경비실 소품 (문짝 · 창짝 · 블라인드 · 개수대 · 열쇠보관함 · 이부자리 · 우편함 · 자전거 · 부품 상자) → assets/models/guard/SM_GRD_*.glb
#   blender -b --factory-startup --python tools/tex/guard_kit2.py -- <출력 폴더> [미리보기 앞이름 또는 -] [이름,이름] [fast|look]     (GUARD_JSON = tools/cad/guard_json.mjs 결과 · 부품 상자 자리)
#   좌표 · 재질 규칙은 guard_kit.py 와 같다 (정면 +z · 원점 = 밑면 가운데 · 벽걸이는 벽 쪽 가운데 · 문짝은 경첩 밑). 앞면 사진 = guard_src.py. 상표 · 글씨 없음
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from guard_kit import *
from guard_kit import LIN, HP, PI2, GLASS, P, PARTS, S, C, painted
from kitlib import clone
from mathutils import noise as NZ
GS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src', 'guard', ''); J = json.load(open(os.environ['GUARD_JSON'], encoding='utf8')) if os.environ.get('GUARD_JSON') else None
pnt = lambda n, c, r=.46, wear=.45, wc=(.20, .13, .085), **k: mat(n, c, r, .08, var=.06, wear=wear, wearcol=wc, **{**painted, 'dirt': .5, **k})
sasha = mat('sasha', (.335, .350, .350), .42, .5, var=.06, scale=12, wear=.35, wearcol=(.50, .50, .49)); blind = mat('blind', (.60, .545, .40), .46, .05, var=.05, scale=5, wear=0, ao=.8); blindd = mat('blindd', (.52, .47, .34), .5, var=.05, wear=.2)
gdoor = pnt('gdoor', (.215, .255, .275)); kdoor = pnt('kdoor', (.345, .355, .375)); kgrn = pnt('kgrn', (.185, .200, .170)); tgrn = pnt('tgrn', (.270, .280, .235), .5); pbox = pnt('pbox', (.225, .240, .205)); ventm = mat('ventm', (.05, .05, .05), .8, var=.1, wear=0)
kick = mat('kick', (.235, .220, .205), .42, .65, var=.14, scale=18, wear=.4, wearcol=(.42, .40, .37), dirt=.6); knobm = mat('knobm', (.44, .37, .25), .30, .9, var=.10, scale=30, wear=.3, wearcol=(.60, .55, .45)); wire = mat('wire', (.30, .32, .30), .5, .4, var=.03, wear=0)
wleaf = mat('wleaf', (.215, .115, .055), .42, var=.07, scale=3, wear=.4, wearcol=(.42, .27, .15), img='fac_oak_map.webp', size=.9, rot=(0, 0, HP), mean=.30, amt=.8, bump=.0003, dirt=.6); lwood = mat('lwood', (.165, .058, .024), .30, var=.16, scale=6, wear=.5, wearcol=(.36, .20, .10), img='fac_oak_map.webp', size=.6, mean=.30, amt=.7, bump=.0002)
inox = mat('inox', (.47, .47, .46), .36, .42, var=.14, scale=10, wear=.25, wearcol=(.60, .60, .58), dirt=.2); tubg = mat('tubg', (.30, .30, .29), .45, .7, var=.12, wear=.3, dirt=.5); bowlp = mat('bowlp', (.62, .57, .48), .45, var=.05, wear=.2, dirt=.4); sponge = mat('sponge', (.05, .26, .10), .95, var=.12, scale=90, wear=0); sponge2 = mat('sponge2', (.62, .52, .12), .95, var=.12, scale=90, wear=0)
flor = mat('flor', None, .95, var=.05, scale=5, wear=0, img=GS + 'floral.webp', size=.46, bump=.0009, ao=.9); flor2 = mat('flor2', None, .95, var=.05, scale=5, wear=0, img=GS + 'floral.webp', size=.34, tint=(.98, .93, .86), bump=.0009, ao=.9); pil = mat('pil', (.60, .53, .41), .95, var=.06, scale=9, wear=0, img=LIN, size=.12, mean=.38, amt=.7, bump=.0006, ao=.9); pilb = mat('pilb', (.30, .17, .08), .95, var=.08, scale=9, wear=0, img=LIN, size=.10, mean=.38, amt=.8, bump=.0006); burnt = mat('burnt', (.050, .020, .010), .75, var=.35, scale=14, wear=0, ao=.2); lining = mat('lining', (.60, .53, .42), .95, var=.05, scale=6, wear=0, img=LIN, size=.14, mean=.38, amt=.5, bump=.0004, ao=.9)
enam = mat('enam', (.020, .020, .021), .30, .1, var=.10, scale=25, wear=.75, wearcol=(.13, .075, .045), dirt=.9); tyre = mat('tyre', (.040, .038, .035), .90, var=.18, scale=40, wear=.5, wearcol=(.12, .11, .095), dirt=1.2); rchr = mat('rchr', (.36, .33, .29), .36, .85, var=.22, scale=30, wear=.5, wearcol=(.22, .12, .07)); leath = mat('leath', (.040, .026, .018), .48, var=.16, scale=22, wear=.7, wearcol=(.17, .10, .06)); refl = mat('refl', (.40, .02, .015), .25, var=.04, wear=0)
plaq = mat('plaq', (.33, .20, .105), .40, var=.08, scale=3, wear=.35, wearcol=(.48, .33, .20), img='fac_oak_map.webp', size=.7, mean=.30, amt=.8, bump=.0003, dirt=.2); felt = mat('felt', (.055, .150, .095), .95, var=.08, scale=10, wear=0, img=LIN, size=.14, mean=.38, amt=.7, bump=.0004); dial = mat('dial', (.70, .69, .64), .5, var=.03, wear=0); swp = mat('swp', (.64, .60, .48), .42, var=.04, wear=.25, dirt=0)
class Face:   # 사진을 붙인 정면 (사진 % 자리: 왼쪽 · 위에서) — 도드라진 것은 up 으로 실제 두께를 준다
    def __init__(s, n, img, x0, x1, y0, y1, z, ry=0, t=(0, 0, 0), dense=1.8, **k):
        c, q = C(ry), S(ry); R = lambda v: (v[0] * c + v[2] * q, v[1], -v[0] * q + v[2] * c); s.w, s.h = x1 - x0, y1 - y0; s.b = (x0, x1, y0, y1); s.z, s.n, s.ry, s.t = z, len(PARTS), ry, t
        s.m = mat(n, None, k.pop('rough', .5), k.pop('metal', .06), img=GS + img + '.webp', plane=(tuple(a + b for a, b in zip(R((x0, y0, z)), t)), R((s.w, 0, 0)), R((0, s.h, 0))), **{**dict(var=.02, scale=6, wear=.15, wearcol=(.20, .16, .12), ao=.35, dense=dense, bump=.0005), **k})
    def X(s, p): return s.b[0] + s.w * p / 100
    def Y(s, p): return s.b[3] - s.h * p / 100
    def up(s, a, b, c, d, h, bev=0., m=None, z=0, skip='N'): box(*sorted((s.X(a), s.X(b))), s.Y(d), s.Y(c), s.z + z - .001, s.z + z + h, m or s.m, bev, 1, skip=skip); return s
    def end(s): (s.ry or any(s.t)) and shift(s.n, *s.t, (0, s.ry, 0))
def glassq(x0, x1, y0, y1, z, t=.002): box(x0, x1, y0, y1, z - t, z + t, GLASS, skip='WETB')
def lz(prof, c, m, seg=16, back=False):   # z 축으로 돌린 꼴 (손잡이 · 계기): prof (반지름, 앞으로)
    n = len(PARTS); lathe(prof, (0, 0, 0), m, seg); shift(n, 0, 0, 0, (HP, 0, 0)); back and shift(n, 0, 0, 0, (0, math.pi, 0)); shift(n, *c)
def knob(x, y, zf, zb, m=None): m = m or knobm; pr = [(.036, 0), (.033, .008), (.013, .011), (.013, .032), (.029, .048), (.025, .064), (.001, .070)]; lz(pr, (x, y, zf), m, 12); lz(pr, (x, y, zb), m, 12, True)
def soft(cx, cy, cz, w, d, h, m, nu, nv, p=7, q=.34, amp=.006, seed=0, fr=7):   # 푹신한 천 덩이 윗면: 가장자리는 둥글게 떨어지고 주름이 진다
    def f(u, v, s): a, b = S((u - .5) * math.pi), S((v - .5) * math.pi); e = max(0, (1 - abs(a) ** p) * (1 - abs(b) ** p)) ** q; x, z = cx + w / 2 * a * (1 - .02 * abs(b) ** 6), cz + d / 2 * b * (1 - .02 * abs(a) ** 6); n = NZ.noise(Vector((x * fr, z * fr, seed))) + .5 * NZ.noise(Vector((x * fr * 2.3, z * fr * 2.3, seed + 5))); return (x + amp * .6 * n * abs(b) ** 3, cy + h * e + amp * n * e, z)
    return grid(f, nu, nv, m, flip=True)
def hinges(ys, x, z, m=None): [(disc((x, y - .05, z), .0075, .10, m or kick, 'y', 8), box(x - .030, x - .004, y - .045, y + .045, z - .004, z + .0005, m or kick, skip='N')) for y in ys]

def SASH():   # 창구 가운데 미닫이 창짝 1.13 × 1.11 (바깥 +z): 껍데기 창짝과 같은 살 · 유리 · 말구멍 판 · 검은 손잡이
    W, H, t, s = .565, 1.11, .011, .036
    for x in (-W, W - s): box(x, x + s, 0, H, -t, t, sasha, .002)
    box(-W + s, W - s, 0, .046, -t, t, sasha, .002, skip='WE'); box(-W + s, W - s, H - .036, H, -t, t, sasha, .002, skip='WE')
    glassq(-W + s, W - s, .046, H - .036, 0)
    for q in (-1, 1):
        lz([(.066, 0), (.062, .006), (.052, .004), (.001, .004)], (0, .40, .002 * q), sasha, 16, q < 0)
        for r, n in ((.0, 1), (.028, 6)): [lz([(.0080, .0045), (.001, .0046)], (r * C(PI2 * k / n), .40 + r * S(PI2 * k / n), .002 * q), ventm, 6, q < 0) for k in range(n)]
        for x in (-W + s / 2, W - s / 2): box(x - .010, x + .010, .50, .62, *sorted((q * t, q * (t + .0035))), black, 0, skip='N' if q > 0 else 'S'); box(x - .005, x + .005, .52, .60, *sorted((q * (t + .003), q * (t + .009))), black, 0, skip='N' if q > 0 else 'S')
    box(-W, W, -.004, .001, -.004, .004, rubber, skip='T')
def BLND():   # 알루미늄 블라인드 1.10 × .60 (원점 = 위 가운데 · 방 쪽 +z): 반쯤 걷어 아래에 겹친 살
    W = .55; box(-W, W, -.028, 0, -.014, .014, blindd, .002); N = 21; p0, dy = -.040, .0225
    def slat(y, a, m=blind): c, s = C(a), S(a); return grid(lambda u, v, q: (-W + .004 + (2 * W - .008) * u, y + (v - .5) * -.025 * s + .0022 * (1 - (2 * v - 1) ** 2) * c + (q - 1) * .0003, (v - .5) * .025 * c), 1, 2, m, True)
    n = len(PARTS); slat(p0, .55); clone(n, [(0, -dy * k, 0, 0) for k in range(1, N)]); y = p0 - dy * N
    for k in range(9): box(-W + .004, W - .004, y - .004 * k - .0032, y - .004 * k, -.0125, .0125, blind, skip='WE' if k % 3 else '')
    box(-W + .003, W - .003, -.600, -.582, -.013, .013, blindd, .003)
    for x in (-.42, 0, .42):
        for z in (-.0135, .0135): box(x - .0012, x + .0012, -.585, -.026, z - .0006, z + .0006, paper, skip='TB')
    tube([(.50, -.02, .017), (.501, -.45, .019)], .0012, paper, 4); disc((.501, -.48, .019), .005, .03, blindd, 'y', 6); tube([(-.50, -.02, .017), (-.499, -.42, .020)], .0032, blindd, 5)
def holed(x0, x1, y0, y1, h, z0, z1, m, bev=.003):   # 창 구멍이 난 문짝: 세로 두 쪽 + 위아래
    a, b, c, d = h; box(x0, a, y0, y1, z0, z1, m, bev, skip='E'); box(b, x1, y0, y1, z0, z1, m, bev, skip='W'); box(a, b, d, y1, z0, z1, m, 0, skip='WE'); box(a, b, y0, c, z0, z1, m, 0, skip='WE')
def DOOR():   # 바깥 철문 .94 × 2.07 × .045 (원점 = 경첩 밑 · 닫힘 -x · 바깥 +z): 앞 = 구상 사진, 창틀 · 철망 유리 · 손잡이 · 발판은 실제 두께
    X0, X1, Y0, Y1, T = -.944, -.006, .005, 2.070, .045; F = Face('fdoor', 'door', X0, X1, Y0, Y1, 0, dense=2.0, dirt=.3); a, b, c, d = F.X(18.9), F.X(81.4), F.Y(46.8), F.Y(8.6); holed(X0, X1, Y0, Y1, (a, b, c, d), -T, 0, F.m)
    for z0, z1 in ((-.012, .007), (-T - .007, -T + .012)):
        for q in ((a - .018, a + .006, c - .018, d + .018), (b - .006, b + .018, c - .018, d + .018), (a + .006, b - .006, d - .006, d + .018), (a + .006, b - .006, c - .018, c + .006)): box(*q, z0, z1, gdoor, .0025, skip='WE' if q[1] - q[0] > .1 else '')
    glassq(a, b, c, d, -T / 2, .003); w, h, st = b - a, d - c, .052; n = int((w + h) / st) + 1
    for k in range(1, n):   # 철망 유리의 마름모 철사
        s = k * st
        for m in (1, -1):
            u0, v0 = (s, 0) if s < w else (w, s - w); u1, v1 = (0, s) if s < h else (s - h, h); e = .0006; q = [(a + (u if m > 0 else w - u), c + v) for u, v in ((u0, v0), (u1, v1))]; (xa, ya), (xb, yb) = q
            for z, r in ((-T / 2 + .0036, 1), (-T / 2 - .0036, -1)): v = [(xa - e, ya - e * m, z), (xa + e, ya + e * m, z), (xb + e, yb + e * m, z), (xb - e, yb - e * m, z)]; me = bpy.data.meshes.new('w'); me.from_pydata([P(*p) for p in v], [], [(0, 1, 2, 3)]); me.update(); f = me.polygons[0]; (f.normal.y < 0) == (r > 0) or me.flip_normals(); add(me, wire)
    knob(F.X(8.7), F.Y(52.8), 0, -T); kx = F.X(8.7); box(X0 - .001, X0 + .003, F.Y(52.8) - .06, F.Y(52.8) + .06, -T / 2 - .012, -T / 2 + .012, kick)
    for z0, z1, sk in ((-.001, .0022, 'N'), (-T - .0022, -T + .001, 'S')): box(X0 + .012, X1 - .010, .020, .205, z0, z1, kick, 0, skip=sk)
    [disc((x, y, .0018), .005, .0022, kick, seg=6) for x in (X0 + .03, X0 + .32, X1 - .32, X1 - .03) for y in (.192,)]; hinges((F.Y(12), F.Y(86.5)), -.001, .005)
def leafrim(X0, X1, Y0, Y1, T, m): box(X0, X1, Y0, Y1, -T, 0, m, .004, 2)
def DORK():   # 열쇠보관실 철문 .85 × 2.005 × .04 (원점 = 경첩 밑 · 앞 +z): 민짜 철판 · 눌린 테 · 이름표 틀 · 손잡이 · 녹슨 경첩
    X0, X1, Y0, Y1, T = -.880, -.030, .008, 2.012, .040; leafrim(X0, X1, Y0, Y1, T, kdoor)
    for z0, z1, sk in ((-.001, .0025, 'N'), (-T - .0025, -T + .001, 'S')):
        for q in ((X0 + .09, X0 + .102, .16, 1.88), (X1 - .102, X1 - .09, .16, 1.88), (X0 + .102, X1 - .102, 1.868, 1.88), (X0 + .102, X1 - .102, .16, .172)): box(*q, z0, z1, kdoor, 0, skip=sk + ('WE' if q[1] - q[0] > .1 else 'TB'))
        box(X0 + .02, X1 - .02, .020, .16, z0, z1, kick, 0, skip=sk)
    x = (X0 + X1) / 2; box(x - .062, x + .062, 1.56, 1.61, -.001, .003, kick, .001, skip='N'); box(x - .054, x + .054, 1.567, 1.603, .003, .0036, dial, skip='N'); knob(X0 + .065, .98, 0, -T, rchr); box(X0 - .001, X0 + .003, .92, 1.04, -T / 2 - .011, -T / 2 + .011, kick); hinges((.25, 1.02, 1.80), -.024, .004, rchr)
def DORW():   # 숙직실 나무문 .85 × 2.005 × .036 (원점 = 경첩 밑 · 앞 +z): 무늬목 · 돌림 테 두 칸 · 아래 통풍 살 · 손잡이
    X0, X1, Y0, Y1, T = -.880, -.030, .008, 2.012, .036; leafrim(X0, X1, Y0, Y1, T, wleaf)
    for z0, z1, sk in ((-.001, .007, 'N'), (-T - .007, -T + .001, 'S')):
        for ya, yb in ((.62, 1.86), (.36, .54)):
            for q in ((X0 + .10, X0 + .125, ya, yb), (X1 - .125, X1 - .10, ya, yb), (X0 + .125, X1 - .125, yb - .025, yb), (X0 + .125, X1 - .125, ya, ya + .025)): box(*q, z0, z1, wleaf, 0, skip=sk + ('WE' if q[1] - q[0] > .1 else ''))
    for q in (1, -1):
        for k in range(5): n = len(PARTS); prism([(-.001, 0), (.010, -.004), (.010, 0), (-.001, .020)], X0 + .128, X1 - .128, wleaf); q < 0 and shift(n, 0, 0, 0, (0, math.pi, 0)); shift(n, X0 + X1 if q < 0 else 0, .392 + k * .025, 0 if q > 0 else -T)
    knob(X0 + .065, .98, 0, -T); box(X0 - .001, X0 + .003, .92, 1.04, -T / 2 - .010, -T / 2 + .010, kick); hinges((.25, 1.80), -.024, .004)
    box(X0 + .02, X1 - .02, .012, .14, -.001, .0016, kick, .0006, skip='N')
def SINK():   # 스테인리스 개수대 .90 × .50 × .80 (수전 끝 1.02): 둥근 개수통 · 앞치마 · 뒤 턱 · 관 다리 · 아래 선반과 플라스틱 대야
    X, Z, H, K = .45, .25, .80, 32; cx, cz, w, d = -.10, .02, .56, .35; bm = bmesh.new(); rings = []
    def ring_(rx, rz, y, ex, x0=cx, z0=cz): return [bm.verts.new(P(x0 + rx * math.copysign(abs(C(a)) ** ex, C(a)), y, z0 + rz * math.copysign(abs(S(a)) ** ex, S(a)))) for a in [PI2 * (k + .5) / K for k in range(K)]]
    def edge_():   # 바깥 네모 둘레 (같은 각도)
        o = []
        for k in range(K): a = PI2 * (k + .5) / K; c, s = C(a) * w, S(a) * d; t = min((X - cx if c > 0 else X + cx) / max(1e-6, abs(c)), ((Z - .004 - cz) if s > 0 else (Z - .026 + cz)) / max(1e-6, abs(s))); o.append(bm.verts.new(P(cx + c * t, H, cz + s * t)))
        for tx, tz in ((X, Z - .004), (-X, Z - .004), (-X, -Z + .026), (X, -Z + .026)): v = min(o, key=lambda v: (v.co.x - tx) ** 2 + (-v.co.y - tz) ** 2); v.co = P(tx, H, tz)
        return o
    rings = [edge_(), ring_(w / 2 + .012, d / 2 + .012, H, .42), ring_(w / 2, d / 2, H - .006, .42), ring_(w / 2 - .010, d / 2 - .010, H - .10, .42), ring_(w / 2 - .026, d / 2 - .026, H - .150, .46), ring_(w / 2 - .075, d / 2 - .075, H - .166, .55), ring_(.045, .045, H - .172, 1)]
    for A, B in zip(rings, rings[1:]): [bm.faces.new((A[k], A[(k + 1) % K], B[(k + 1) % K], B[k])) for k in range(K)]
    bm.faces.new(rings[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.faces.ensure_lookup_table(); bm.normal_update(); bm.faces[0].normal.z < 0 and bmesh.ops.reverse_faces(bm, faces=bm.faces); me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); add(me, inox, smooth=True)
    disc((cx, H - .1715, cz), .036, .002, kick, 'y', 16); [disc((cx + .018 * C(k * PI2 / 6), H - .170, cz + .018 * S(k * PI2 / 6)), .0035, .001, ventm, 'y', 5) for k in range(6)]
    box(-X, X, H - .17, H, Z - .006, Z, inox, .003); [box(*sorted((q * X, q * (X - .006))), H - .17, H, -Z + .02, Z - .005, inox, .002) for q in (-1, 1)]; box(-X, X, H - .02, H + .085, -Z, -Z + .024, inox, .004); box(-X + .006, X - .006, H - .172, H - .168, -Z + .02, Z - .006, tubg)
    for x in (-X + .025, X - .025):
        for z in (-Z + .04, Z - .03): tube([(x, .0, z), (x, H - .16, z)], .0165, tubg, 8); disc((x, 0, z), .021, .03, rubber, 'y', 8)
    box(-X + .02, X - .02, .135, .143, -Z + .03, Z - .02, inox, .002); box(-X + .02, X - .02, .115, .140, Z - .026, Z - .020, inox, .002)
    for k in range(3): tube([(.16 + k * .10, H + .0005, -.17), (.16 + k * .10 + .0, H + .0005, .17)], .0025, inox, 4)   # 오른쪽 물 빠짐 골
    tube([(cx, H - .17, cz), (cx, H - .30, cz), (cx, H - .36, cz - .03), (cx, H - .33, cz - .09), (cx, H - .32, cz - .16), (cx, .0, cz - .17)], .019, bowlp, 7)
    lathe([(.080, 0), (.10, .004), (.150, .085), (.158, .088), (.158, .094), (.146, .090), (.098, .010), (.001, .010)], (.20, .143, .03), bowlp, 18); lathe([(.030, 0), (.032, .13), (.012, .155), (.012, .175), (.001, .176)], (-.30, .143, -.08), moss, 10)
    n = len(PARTS); lz([(.030, 0), (.028, .006), (.013, .010), (.012, .07), (.001, .07)], (0, 0, 0), rchr, 14); tube([(0, 0, .055), (0, .010, .085), (0, .004, .125), (0, -.030, .148), (0, -.062, .150)], .0095, rchr, 10); disc((0, 0, .058), .013, .046, rchr, 'y', 10); disc((0, .044, .058), .006, .016, rchr, 'y', 8)
    [tube([(0, .062, .058), (.034 * C(a), .064, .058 + .034 * S(a))], .0055, rchr, 5) for a in (.5, .5 + math.pi, .5 + HP, .5 - HP)]; tube([(0, -.055, .150), (.004, -.09, .150), (.016, -.125, .152)], .0115, sponge2, 8); shift(n, cx + .05, H + .15, -Z)   # 벽 수도꼭지 + 고무 호스
    box(.22, .31, H, H + .022, .04, .10, sponge2, 0, 1, rot=(0, .3, 0)); box(.221, .309, H + .022, H + .030, .041, .099, sponge, 0, 1, rot=(0, .3, 0), pivot=(.265, H, .07)); cushion(.30, H, -.13, .10, .065, .022, ivory, .010, .004, 14, .7)
KROW = ((77, 101, 111, 169), (184, 208, 219, 276), (291, 315, 329, 385), (399, 423, 437, 493))
def pegs(F, ox, oy, w, h, x0, dx, tags, rail):   # 사진 자리(구상 그림 픽셀)로 고리 줄 · 이름표를 도드라지게
    px = lambda x: (x - ox) * 100 / w; py = lambda y: (y - oy) * 100 / h
    for (a, b, c, d), T in zip(KROW, tags): F.up(px(rail[0]), px(rail[1]), py(a), py(b), .0035); [F.up(px(x0 + dx * i - 12.5), px(x0 + dx * i + 12.5), py(c), py(d), .0055) for i in T]
def KCAB():   # 열쇠보관함 몸통 .80 × .62 × .14 (벽걸이 · 원점 = 벽 쪽 가운데): 속 = 구상 사진 (고리 네 줄) · 문은 KCDL · KCDR. 비운 고리 셋 = 첫 줄 왼쪽
    X, Y, D = .40, .31, .140; t = .012; F = Face('fkcab', 'kcab', -X + t, X - t, -Y + t, Y - t, .022, dense=2.2); box(-X + .004, X - .004, -Y + .004, Y - .004, 0, .010, kgrn, skip='S'); box(*F.b, .010, .022, F.m, skip='NWETB'); pegs(F, 372, 36, 600, 458, 427, 32.6, ((5, 9, 12, 15), (1, 2, 5, 7, 8, 10), (1, 2, 3, 7, 10, 11, 12, 13), (2, 5, 6, 8, 12, 14)), (408, 937))
    for a in ((-X, -X + t, -Y, Y), (X - t, X, -Y, Y), (-X + t, X - t, Y - t, Y), (-X + t, X - t, -Y, -Y + t)): box(*a, 0, D, kgrn, .0025, skip='N' + ('WE' if a[1] - a[0] > .1 else ''))
    for a in ((-X + t, -X + .030, -Y + t, Y - t), (X - .030, X - t, -Y + t, Y - t), (-X + .030, X - .030, Y - .028, Y - t), (-X + .030, X - .030, -Y + t, -Y + .028)): box(*a, D - .006, D - .001, kgrn, .001, skip='WE' if a[1] - a[0] > .1 else 'TB')
    [disc((x, y, .021), .006, .004, rchr, seg=8) for x in (-X + .035, X - .035) for y in (-Y + .035, Y - .035)]; [disc((s * (X + .001), y - .03, D + .001), .0055, .06, kgrn, 'y', 8) for s in (-1, 1) for y in (-.20, .20)]
def kdoor_(s, img, x0, dx, tags, rail, ox, w):   # 문짝 .396 × .616 × .018 : 겉(+z) 민짜 · 안(-z) 고리 (s = 1 이면 경첩이 왼쪽, 원점 = 경첩 줄 가운데 높이)
    W, Y, T = .396, .308, .018; a, b = sorted((s * .002, s * (.002 + W))); box(a, b, -Y, Y, -.004, 0, kgrn, .0015); [box(*q, -T, -.003, kgrn, .002, skip='S') for q in ((a, a + .010, -Y, Y), (b - .010, b, -Y, Y), (a + .010, b - .010, Y - .010, Y), (a + .010, b - .010, -Y, -Y + .010))]
    F = Face('f' + img, img, -W / 2 + .010, W / 2 - .010, -Y + .010, Y - .010, .0, math.pi, ((a + b) / 2, 0, -.0045), dense=2.0); box(*F.b, -.0005, 0, F.m, skip='NWETB'); pegs(F, ox, 12, w, 522, x0, dx, tags, rail); F.end(); return a, b
def KCDL():   # 왼쪽 문 (원점 = 경첩: 몸통 기준 (-.40, 0, .142) · 열면 rotation.y 음수)
    a, b = kdoor_(1, 'kcdl', 1060 - 1048 + 50, 32.2, ((0, 1, 2, 6, 7), (1, 2, 5, 6, 7), (2, 3, 4, 5, 7), (0, 1, 2, 4, 6, 7)), (43, 306), 12, 324); box(b - .016, b - .002, -.06, .06, 0, .0025, rchr, .0008, skip='N'); box(b - .10, b - .06, .20, .225, 0, .002, rchr, .0006, skip='N')
def KCDR():   # 오른쪽 문 (원점 = 경첩: 몸통 기준 (.40, 0, .142) · 열면 rotation.y 양수) : 12 키 숫자판 · 손잡이 · 겉 표시등 자리 (-.340, .092, .0165)
    a, b = kdoor_(-1, 'kcdr', 1060, 32, ((1, 2, 3, 4, 5, 6), (1, 2, 4, 5, 6, 7), (1, 2, 4, 5, 6), (0, 1, 3, 4, 6)), (1038, 1302), 1010, 332); x = a + .054; box(x - .034, x + .034, -.050, .110, 0, .015, putty, .004, 2, skip='N'); box(x - .026, x + .026, .078, .102, .0145, .0158, gloss, .001, skip='N')
    [box(x - .025 + i * .0175, x - .010 + i * .0175, -.040 + j * .0275, -.018 + j * .0275, .0145, .0185, silver, .0012, skip='N') for i in range(3) for j in range(4)]; box(x - .012, x + .012, -.150, -.075, 0, .010, rchr, .002, skip='N'); tube([(x, -.085, .008), (x, -.092, .024), (x, -.133, .024), (x, -.140, .008)], .0045, rchr, 8)
def KTBL():   # 작은 철제 탁자 .90 × .52 × .72 : 앵글 다리 · 서랍 하나 · 가로대 (앞 +z)
    X, Z, H = .45, .26, .72; box(-X, X, H - .026, H, -Z, Z, tgrn, .004); box(-X + .03, X - .03, H - .13, H - .026, -Z + .03, Z - .035, tgrn, 0, skip='T'); box(-.19, .19, H - .122, H - .034, Z - .037, Z - .024, tgrn, .002, skip='N'); tube([(-.045, H - .078, Z - .025), (-.045, H - .078, Z - .004), (.045, H - .078, Z - .004), (.045, H - .078, Z - .025)], .0045, rchr, 6)
    for x in (-1, 1):
        for z in (-1, 1): a, b = x * (X - .025), z * (Z - .025); box(*sorted((a, a - x * .030)), .012, H - .026, *sorted((b, b - z * .004)), tgrn, 0); box(*sorted((a, a - x * .004)), .012, H - .026, *sorted((b - z * .004, b - z * .030)), tgrn, 0); box(*sorted((a + x * .003, a - x * .033)), 0, .014, *sorted((b + z * .003, b - z * .033)), rubber, 0)
    for z in (-1, 1): box(-X + .03, X - .03, .165, .190, *sorted((z * (Z - .029), z * (Z - .033))), tgrn, 0, skip='WE')
    for x in (-1, 1): box(*sorted((x * (X - .029), x * (X - .033))), .165, .190, -Z + .03, Z - .03, tgrn, 0, skip='NS')
def BEDD():   # 이부자리 1.90 × .88 × .32 (머리 -x): 깐 요 · 발치에 접어 둔 꽃무늬 이불 · 메밀 베개
    cushion(0, 0, 0, 1.86, .86, .040, lining, .020, .0, 20, .16); soft(0, .022, 0, 1.875, .872, .045, flor, 20, 10, 14, .30, .007, 1, 5)
    cx, cz, y = .50, .0, .062; sz = [(.74, .80, .052, 0, .0), (.72, .785, .050, .012, -.006), (.71, .79, .048, -.010, .008)]
    for i, (w, d, h, ox, oz) in enumerate(sz): cushion(cx + ox, y, cz + oz, w, d, h, (flor2, lining, flor2)[i], .025, .004, 24, .20); y += h - .004
    soft(cx - .006, y - .012, cz + .004, .70, .782, .040, flor2, 14, 12, 9, .32, .010, 4, 6)
    # 메밀 베개: 가운데가 볼록한 납작한 통 + 짙은 마구리
    def pillow(u, v, s): t = u * 2 - 1; r = (1 - .10 * abs(t) ** 3); a = PI2 * v; n = NZ.noise(Vector((t * 3, C(a) * 1.5, S(a) * 1.5))) * .010; return (t * .215, .052 + (S(a) * .050 * r + n * .7) * (1 if S(a) > 0 else .86), C(a) * (.115 * r + n))
    n = len(PARTS); grid(pillow, 10, 14, pil)
    for q in (-1, 1):
        lz([(1., 0), (.80, .015), (.001, .018)], (0, 0, 0), pilb, 12)
        for v in PARTS[-1].data.vertices: v.co = P(q * (.213 + (-v.co.y)), .052 + v.co.z * .045, v.co.x * .1035 * q)
    grid(lambda u, v, s: (lambda x, y, z: (x, .052 + (y - .052) * 1.02, z * 1.02))(*pillow(.02 + .08 * u, v, s)), 1, 14, pilb); grid(lambda u, v, s: (lambda x, y, z: (x, .052 + (y - .052) * 1.02, z * 1.02))(*pillow(.90 + .08 * u, v, s)), 1, 14, pilb); shift(n, cx - .02, y + .014, .02, (0, HP + .16, .0))
def LOWT():   # 접이식 나무 상 .60 × .42 × .28 : 둥근 모서리 판 · 불에 그을린 자국 · 접는 다리와 쇠 버팀
    cushion(0, .258, 0, .60, .42, .022, lwood, .006, .0, 24, .22); box(-.27, .27, .246, .258, -.18, .18, lwood, 0, skip='T'); [(disc((x, .2797, z), r, .0006, burnt, 'y', 20), PARTS[-1].data.polygons.foreach_set('use_smooth', [False] * len(PARTS[-1].data.polygons))) for x, z, r in ((.13, .05, .050), (-.17, -.08, .030))]
    for x in (-1, 1):
        for z in (-1, 1): o = box(*sorted((x * .235, x * .262)), 0, .25, *sorted((z * .145, z * .175)), lwood, .003); shrink(o, 0, .25, .86, (x * .249, z * .16))
        box(*sorted((x * .240, x * .256)), .062, .084, -.146, .146, lwood, 0); box(*sorted((x * .238, x * .258)), .205, .246, -.146, .146, lwood, 0); [tube([(x * .246, .10, z * .13), (x * .10, .240, z * .13)], .0042, kick, 6) for z in (-1, 1)]; [disc((x * .235, .222, z * .16), .006, .034 * x, rchr, 'x', 8) for z in (-1, 1)]
def MAIL():   # 우편함 셋 1.05 × .40 × .18 (벽걸이 · 원점 = 벽 쪽 가운데): 앞 = 구상 사진 · 투입구 덮개 · 손잡이 · 자물쇠 · 비스듬한 지붕
    X, Y, D = .525, .20, .140; F = Face('fmail', 'mail', -X + .004, X - .004, -Y, Y - .030, D, dense=2.2, dirt=0); [box(-X + k * .35 + .003, -X + (k + 1) * .35 - .003, -Y, Y - .030, 0, D, F.m, .003, 1) for k in range(3)]; prism([(0, Y - .034), (D + .022, Y - .034), (D + .024, Y - .026), (0, Y)], -X, X, pbox)
    for k in range(3):
        o = 33.33 * k; fx = lambda v: o + v * 100 / 1344; vy = lambda v: v * 100 / 512; a, b = F.X(fx(66)), F.X(fx(380)); y1, y0 = F.Y(vy(82)), F.Y(vy(174)); prism([(D - .001, y0 + .003), (D + .013, y0), (D + .015, y0 + .002), (D + .004, y1), (D - .001, y1)], a, b, F.m); disc((a - .001, y1 + .001, D + .003), .0038, b - a + .002, pbox, 'x', 5)
        F.up(fx(168), fx(278), vy(216), vy(255), .003); prism([(D, F.Y(vy(247))), (D + .017, F.Y(vy(252))), (D + .019, F.Y(vy(262))), (D + .016, F.Y(vy(262))), (D, F.Y(vy(256)))], F.X(fx(188)), F.X(fx(258)), rchr); lz([(.0165, 0), (.0160, .006), (.011, .008), (.011, .005), (.001, .005)], (F.X(fx(80)), F.Y(vy(380)), D), knobm, 14); box(F.X(fx(80)) - .0016, F.X(fx(80)) + .0016, F.Y(vy(380)) - .006, F.Y(vy(380)) + .006, D + .005, D + .0056, ventm, skip='N')
        for q in ((157, 289, 354, 364), (157, 289, 396, 406), (157, 175, 364, 396), (271, 289, 364, 396)): F.up(fx(q[0]), fx(q[1]), vy(q[2]), vy(q[3]), .0035)
        disc((F.X(fx(415)), F.Y(vy(500)), D + .002), .0035, F.h * .90, pbox, 'y', 6)
def bent(p, r, m, seg=8, k=4):   # 부드럽게 휜 관
    q = [p[0]] + list(p) + [p[-1]]; o = []
    for a, b, c, d in zip(q, q[1:], q[2:], q[3:]): o += [tuple(.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3) for n in range(3)) for t in [j / k for j in range(k)]]
    tube(o + [p[-1]], r, m, seg)
def BICY():   # 검은 짐자전거 1.70 × .50 × 1.05 (앞 = +x · 받침대로 서 있음) : 굵은 짐받이 · 체인 덮개 · 가죽 안장 · 대롱 브레이크 · 전조등
    A, y0, R = .51, .338, .320; n = len(PARTS)   # 뒷바퀴 하나를 굽고 앞바퀴는 되풀이
    def tor(r, a, b, m, nu, nv): grid(lambda u, v, s: (-A + (r + a * C(v * PI2)) * C(u * PI2), y0 + (r + a * C(v * PI2)) * S(u * PI2), b * S(v * PI2)), nu, nv, m, flip=False)
    tor(R, .0185, .0195, tyre, 26, 6); tor(R - .024, .010, .014, rchr, 26, 4); disc((-A, y0, -.036), .020, .072, rchr, 'z', 10); disc((-A, y0, -.034), .030, .004, rchr, 'z', 12); disc((-A, y0, .030), .030, .004, rchr, 'z', 12); disc((-A, y0, -.062), .007, .124, kick, 'z', 6)
    for k in range(20): a = PI2 * k / 20; s = 1 if k % 2 else -1; e = a + (.42 if k % 4 < 2 else -.42); tube([(-A + .028 * C(e), y0 + .028 * S(e), s * .030), (-A + (R - .030) * C(a), y0 + (R - .030) * S(a), 0)], .0013, rchr, 3)
    clone(n, [(2 * A, 0, 0, 0)]); B = (-.075, .285, 0)
    tube([B, (-.215, .775, 0)], .0155, enam, 10); tube([(-.203, .735, 0), (.338, .815, 0)], .0140, enam, 10); tube([(.360, .705, 0), B], .0155, enam, 10); tube([(.328, .865, 0), (.372, .665, 0)], .0190, enam, 12); disc((-.075, .285, -.040), .024, .080, enam, 'z', 12)
    for z in (-1, 1):
        tube([(B[0], B[1], z * .020), (-.30, .305, z * .046), (-A, y0, z * .054)], .0095, enam, 7); tube([(-.212, .755, z * .014), (-.30, .63, z * .044), (-A, y0, z * .054)], .0085, enam, 7); bent([(.372, .672, z * .018), (.385, .645, z * .046), (.425, .505, z * .050), (.462, .415, z * .050), (A, y0, z * .052)], .0105, enam, 6, 2)
        tube([(-A, y0, z * .062), (-.60, .55, z * .092), (-.66, .690, z * .100)], .0065, enam, 6); tube([(-A, y0, z * .062), (-.40, .56, z * .090), (-.36, .690, z * .100)], .0065, enam, 6)   # 짐받이 다리
        tube([(-.315, .700, z * .060), (-.36, .702, z * .105), (-.845, .702, z * .105), (-.848, .702, z * .060)], .0080, enam, 7); tube([(-A + .01, y0 - .02, z * .066), (-A - .06, .16, z * .092), (-A - .105, .012, z * .105)], .0085, rchr, 7)   # 받침대
        n2 = len(PARTS); tube([(.325, .955, 0), (.330, .957, z * .05)], .0110, rchr, 6); bent([(.330, .957, z * .05), (.352, .985, z * .115), (.315, 1.012, z * .185), (.225, 1.010, z * .228), (.150, .995, z * .236)], .0105, rchr, 6, 2); tube([(.215, 1.008, z * .230), (.105, .986, z * .238)], .0155, rubber, 8); bent([(.345, .945, z * .055), (.352, .962, z * .120), (.300, .982, z * .185), (.180, .972, z * .222)], .0042, rchr, 4, 2)
    tube([(-A - .105, .012, -.105), (-A - .112, .010, 0), (-A - .105, .012, .105)], .0085, rchr, 7); [tube([(-.42 - .085 * k, .702, -.105), (-.42 - .085 * k, .702, .105)], .0062, enam, 5) for k in range(5)]; tube([(-.848, .702, -.062), (-.848, .702, .062)], .0080, enam, 7); box(-.80, -.40, .7085, .7165, -.045, .045, lwood, .002)   # 짐받이 널
    bent([(-.42, .720, -.10), (-.44, .727, 0), (-.42, .720, .10)], .0045, rubber, 5, 3); tube([(.332, .85, 0), (.323, .955, 0)], .0115, rchr, 8)
    def fend(cx, a0, a1, m=enam): grid(lambda u, v, s: (lambda r, a: (cx + r * C(a), y0 + r * S(a), (v - .5) * .060 + (s - 1) * 0))(R + .034 - .016 * abs(2 * v - 1) ** 2.2, math.radians(a0 + (a1 - a0) * u)), 12, 3, m, True)
    fend(-A, 14, 196); fend(A, 28, 178); [tube([(c + (R + .012) * C(a), y0 + (R + .012) * S(a), z * .030), (c, y0, z * .060)], .0025, rchr, 4) for c, a in ((-A, math.radians(178)), (A, math.radians(160))) for z in (-1, 1)]
    # 체인 덮개 · 크랭크 · 페달
    pts = [(B[0] + .098 * C(math.radians(a)), B[1] + .098 * S(math.radians(a))) for a in range(-90, 91, 18)] + [(-A + .052 * C(math.radians(a)), y0 + .052 * S(math.radians(a))) for a in range(90, 271, 30)]; bm = bmesh.new(); F0, F1 = [[bm.verts.new(P(x, y, z)) for x, y in pts] for z in (.046, .066)]; bm.faces.new(F0); f = bm.faces.new(F1); [bm.faces.new((F0[i], F0[(i + 1) % len(pts)], F1[(i + 1) % len(pts)], F1[i])) for i in range(len(pts))]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.bevel(bm, geom=list(f.edges), offset=.005, segments=1, affect='EDGES'); me = bpy.data.meshes.new('c'); bm.to_mesh(me); bm.free(); add(me, enam)
    tube([(B[0], B[1], -.080), (B[0], B[1], .084)], .0095, rchr, 8)
    for s in (-1, 1): c = (B[0] + s * .150, B[1] + s * -.070, s * .098); tube([(B[0], B[1], s * .078), (B[0] + s * .075, B[1] - s * .035, s * .086), (c[0], c[1], s * .092)], .0088, rchr, 7); disc((c[0], c[1], s * .092), .006, s * .095, kick, 'z', 6); [box(c[0] + q - .010, c[0] + q + .010, c[1] - .012, c[1] + .012, *sorted((s * .105, s * .182)), rubber, 0) for q in (-.028, .028)]
    # 안장
    tube([(-.215, .77, 0), (-.234, .855, 0)], .0125, rchr, 8)
    def sad(u, v, s): t = u; hw = .020 + .078 * (max(0, t - .22) / .78) ** 1.25 if t > .22 else .020 * (.62 + .38 * math.sqrt(max(0, 1 - (1 - t / .22) ** 2))); a = (v - .5) * 2; return (-.115 - .265 * t, .900 + .022 * t - .014 * S(math.pi * t) - .042 * abs(a) ** 2.6 * (1 - .15 * t), a * hw)
    grid(sad, 8, 6, leath, True, flip=True); box(-.385, -.372, .868, .912, -.080, .080, leath, .004); tube([(-.14, .872, 0), (-.20, .852, .014), (-.33, .852, .030)], .0045, rchr, 5); tube([(-.14, .872, 0), (-.20, .852, -.014), (-.33, .852, -.030)], .0045, rchr, 5)
    for z in (-.058, .058): tube([(-.345 + .017 * C(k * HP), .846 + .0065 * k, z + .017 * S(k * HP)) for k in range(8)], .0034, rchr, 4)
    # 전조등 · 종 · 반사판
    n2 = len(PARTS); lathe([(.001, 0), (.016, .008), (.033, .040), (.037, .062), (.037, .066), (.001, .067)], (0, 0, 0), rchr, 12); shift(n2, .385, .825, 0, (0, 0, -HP)); disc((.452, .825, 0), .032, .003, dial, 'x', 14); tube([(.345, .84, 0), (.395, .822, 0)], .006, kick, 6)
    lathe([(.024, 0), (.023, .008), (.014, .018), (.001, .021)], (.318, 1.022, .135), rchr, 12); disc((-.862, .55, 0), .020, .010, refl, 'x', 12); box(-.850, -.838, .53, .60, -.012, .012, enam, .002)
def GLOB():   # 문 위 등 받침 (벽걸이 · 원점 = 벽 쪽 · 부착판 가운데): 휜 목 + 녹슨 갓 — 젖빛 유리 공(반지름 .098 · 가운데 (0, -.135, .190))은 게임이 발광 재질로 그린다
    lz([(.048, 0), (.046, .010), (.030, .018), (.001, .019)], (0, 0, 0), enam, 12); bent([(0, 0, .012), (0, .040, .040), (0, .088, .105), (0, .070, .170), (0, .010, .190), (0, -.030, .190)], .0085, enam, 7, 3); lathe([(.050, -.044), (.056, -.044), (.052, -.020), (.030, -.004), (.001, .005)], (0, 0, .190), rchr, 14)
    bent([(0, .092, .115), (.012, .11, .075), (.018, .10, .010), (.018, .10, .002)], .0035, rubber, 4, 2); [disc((s * .034, 0, .009), .004, .004, rchr, seg=6) for s in (-1, 1)]
def CPNL():   # 관제 콘솔 계기판 .52 × .24 × .27 (콘솔 위에 놓는 경사 함 · 원점 = 밑면 가운데): 앞 = 구상 사진 · 단추 · 표시등 · 손잡이는 실제 두께
    W, H = .52, .292; n = len(PARTS); F = Face('fcpnl', 'cpnl', -W / 2, W / 2, 0, H, 0, dense=2.4, dirt=0); box(*F.b, -.016, 0, F.m, .003, 1); px, py = lambda v: v * 100 / 1344, lambda v: v * 100 / 756
    def btn(x, y): F.up(px(x - 27), px(x + 27), py(y - 28), py(y + 28), .006)
    [btn(x, 150) for x in (159, 242, 325, 408, 491, 575, 767, 850, 933, 1017, 1183)]; [btn(x, 312) for x in (159, 242, 325, 408, 575)]; [btn(x, 485) for x in (159, 242, 325, 408, 767, 850, 933, 1017, 1100, 1183)]; [btn(x, 648) for x in (242, 325, 408, 850, 933, 1017, 1100, 1183)]
    for x, y in ((160, 248), (243, 248), (325, 248), (408, 248), (575, 248), (160, 583), (243, 583), (325, 583), (408, 583), (767, 583), (850, 583), (933, 583), (1017, 583), (1100, 583), (1183, 583)): disc((F.X(px(x)), F.Y(py(y)), -.001), .0068, .0055, F.m, seg=6)
    for y in (485, 648): disc((F.X(px(575)), F.Y(py(y)), -.001), .0135, .013, black, seg=12)
    for x, y in ((1101, 148), (160, 650), (767, 650)): tube([(F.X(px(x)), F.Y(py(y)), 0), (F.X(px(x)), F.Y(py(y)) - .003, .014)], .0022, rchr, 6)
    for x, y0, y1 in ((79, 270, 490), (1270, 270, 490)): X_ = F.X(px(x)); bent([(X_, F.Y(py(y0)), 0), (X_, F.Y(py(y0)) - .004, .018), (X_, F.Y(py(y1)) + .004, .018), (X_, F.Y(py(y1)), 0)], .0045, rchr, 6, 2)
    a = .52   # 뒤로 기운 각
    for o in PARTS[n:]: turn(o, (-a, 0, 0), (0, 0, 0)); o.data.transform(Matrix.Translation(P(0, .014, .118)))
    for m_ in (F.m,):   # 사진을 기울어진 판에 다시 맞춘다
        N = m_.node_tree.nodes; o_, u_, v_ = P(-W / 2, .014, .118), P(W, 0, 0), P(0, H * C(a), -H * S(a)); sb = [q for q in N if q.type == 'VECT_MATH' and q.operation == 'SUBTRACT']; dt = [q for q in N if q.type == 'VECT_MATH' and q.operation == 'DOT_PRODUCT' and any(l.from_node in sb for l in q.inputs[0].links)]; [setattr(q.inputs[1], 'default_value', o_) for q in sb]; dt[0].inputs[1].default_value = u_ / u_.length_squared; dt[1].inputs[1].default_value = v_ / v_.length_squared
    y, z = .014 + H * C(a), .118 - H * S(a); pr = [(.116, .004), (.116, .012), (z - .006, y - .012), (-.118, y - .012), (-.118, .004)]; prism(pr, -W / 2 + .004, W / 2 - .004, tgrn); vents(-.15, .15, .05, .02, 6, -.118); [disc((s * .22, 0, q), .010, .005, rubber, 'y', 8) for s in (-1, 1) for q in (-.09, .09)]
# ── 부품 상자: 도면 자리(건물 가운데 기준)에 놓은 채로 한 모델에 굽는다 ──
def put(n, x, y, z, ry=0): shift(n, x - J['SITE']['cx'], y, z - J['SITE']['cz'], (0, ry, 0))
kit = lambda i: next(k for k in J['KIT'] if k['id'] == i)
def cabbox(w, h, d, m, side=1):   # 벽걸이 철제 함: 몸통 · 뜬 문짝 · 누름 손잡이 · 경첩
    X, Y = w / 2, h / 2; box(-X, X, -Y, Y, 0, d - .014, m, .003, skip='N'); box(-X + .012, X - .012, -Y + .012, Y - .012, d - .016, d - .010, black, skip='N'); box(-X + .010, X - .010, -Y + .010, Y - .010, d - .012, d, m, .003, skip='N'); x = side * (X - .045)
    box(x - .012, x + .012, -.035, .035, d - .001, d + .004, rchr, .002, skip='N'); disc((x, .016, d + .003), .006, .002, ventm, seg=8); [disc((-side * (X - .004), q * Y * .62 - .022, d - .005), .005, .044, rchr, 'y', 6) for q in (-1, 1)]
def PIN():   # 안쪽 부품: 분전반 · 장비 열쇠함 · 스위치 셋 · 콘센트 다섯 · 숙직실 둥근 등 받침 · 열 감지기 넷
    for i, m in (('panel', pbox), ('eqbox', ivory)):
        k = kit(i); n = len(PARTS); cabbox(k['w'], k['h'], k['d'], m, 1 if i == 'panel' else -1); i == 'eqbox' and box(-.055, .055, .135, .175, k['d'] - .001, k['d'] + .002, dial, .001, skip='N'); put(n, k['x'], k['y'], k['z'], k['ry'])
    ry = lambda q: {66.70: math.pi, 62.50: 0}.get(q['z'], HP if q['x'] in (5.50, 9.82) else -HP); at = J['POWER']
    for q, nb in zip(at['switches'], (2, 3, 1)):
        n = len(PARTS); box(-.035, .035, -.06, .06, 0, .009, swp, .002, skip='N'); bw = .040 / nb; [box(-.020 + bw * k + .001, -.020 + bw * (k + 1) - .001, -.030, .030, .008, .014, swp, 0, skip='N', rot=(.06, 0, 0), pivot=(0, 0, .010)) for k in range(nb)]; [disc((0, s * .048, .0085), .003, .0012, rchr, seg=6) for s in (-1, 1)]; put(n, q['x'], q['y'], q['z'], ry(q))
    for q in at['outlets']:
        if abs(q['x'] - 13.9) < .01 and abs(q['z'] - 65.75) < .01: continue   # 거기는 OUTL 모형이 있다
        n = len(PARTS); box(-.035, .035, -.06, .06, 0, .008, swp, 0, skip='N'); [(disc((0, s * .026, .007), .021, .0025, swp, seg=10), [box(e * .0095 - .0024, e * .0095 + .0024, s * .026 - .0024, s * .026 + .0024, .0090, .0098, ventm, skip='NWETB') for e in (-1, 1)]) for s in (-1, 1)]; put(n, q['x'], q['y'], q['z'], ry(q))
    CE = J['D']['FL'] + J['D']['CEIL']; L = next(l for l in J['LAMPS'] if l['id'] == 'L5'); n = len(PARTS); lathe([(.001, -.040), (.060, -.040), (.215, -.022), (.225, 0)], (0, 0, 0), white, 20); disc((0, -.052, 0), .020, .014, chrome, 'y', 10); put(n, L['x'], CE, L['z'])
    for q in J['FIRE']['heat']: n = len(PARTS); lathe([(.001, -.036), (.018, -.036), (.046, -.018), (.051, 0)], (0, 0, 0), white, 10); put(n, q['x'], CE, q['z'])
def PEX():   # 바깥 부품: 계량기 함 · 나무 현판 · 게시판 — 글씨는 게임이 붙인다
    k = kit('meter'); n = len(PARTS); X, Y, d = .15, .21, .16; box(-X, X, -Y, Y, 0, d - .012, putty, .004, skip='N')
    for a in ((-X + .008, X - .008, Y - .035, Y - .008), (-X + .008, X - .008, -Y + .008, -.045), (-X + .008, -.105, -.045, Y - .035), (.105, X - .008, -.045, Y - .035)): box(*a, d - .013, d, putty, .003, skip='N')
    box(-.105, .105, -.045, Y - .035, .06, .070, ventm, skip='N'); lz([(.078, 0), (.078, .045), (.070, .052), (.001, .050)], (0, .065, .070), dial, 14); box(-.034, .034, .078, .096, .1195, .122, gloss, skip='N'); disc((0, .045, .119), .024, .002, rchr, seg=14); glassq(-.105, .105, -.045, Y - .035, d - .004); disc((0, -.12, d - .001), .009, .006, rchr, seg=8); prism([(0, Y + .012), (d + .018, Y - .004), (d + .018, Y + .001), (0, Y + .018)], -X - .012, X + .012, putty); put(n, k['x'], k['y'], k['z'], k['ry'])
    k = kit('name'); n = len(PARTS); box(-.08, .08, -.30, .30, .004, .030, plaq, .005, 2); [disc((0, s * .275, .029), .006, .003, knobm, seg=10) for s in (-1, 1)]; put(n, k['x'], k['y'], k['z'], k['ry'])
    k = kit('notice'); n = len(PARTS); X, Y, d = .60, .40, .065; box(-X + .02, X - .02, -Y + .02, Y - .02, 0, .018, felt, skip='N')
    for a in ((-X, X, Y - .035, Y), (-X, X, -Y, -Y + .035), (-X, -X + .035, -Y + .035, Y - .035), (X - .035, X, -Y + .035, Y - .035)): box(*a, 0, d, sasha, .003, skip='N')
    box(-.012, .012, -Y + .035, Y - .035, .046, .060, sasha, .002, skip='NTB'); [glassq(a, b, -Y + .035, Y - .035, .050) for a, b in ((-X + .035, -.012), (.012, X - .035))]; [box(s * .026 - .005, s * .026 + .005, -.05, .05, .052, .062, black, .002, skip='N') for s in (-1, 1)]; prism([(0, Y), (.080, Y), (.080, Y + .004), (0, Y + .026)], -X - .01, X + .01, sasha); put(n, k['x'], k['y'], k['z'], k['ry'])
KIT = dict(SASH=(SASH, 512), BLND=(BLND, 512), DOOR=(DOOR, 1024), DORK=(DORK, 512), DORW=(DORW, 1024), SINK=(SINK, 1024), KCAB=(KCAB, 1024), KCDL=(KCDL, 512), KCDR=(KCDR, 512), KTBL=(KTBL, 512), BEDD=(BEDD, 1024), LOWT=(LOWT, 512), MAIL=(MAIL, 1024), BICY=(BICY, 1024), GLOB=(GLOB, 256), CPNL=(CPNL, 1024), PIN=(PIN, 768), PEX=(PEX, 512))
if __name__ == '__main__': run_kit(KIT, 'GRD')
