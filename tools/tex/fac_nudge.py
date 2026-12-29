# 시설 본체 GLB 의 작은 부재만 옮긴다 (다시 굽지 않고 꼭짓점 자리만): 세면대 거울 앞을 지나던 급수관
#   python tools/tex/fac_nudge.py  — 설계(*Plan.js 의 PIPES)는 이미 새 자리로 적어 두었다. 본체를 처음부터 다시 구우면 이 손질은 필요 없다
import json, os, struct
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'models', 'fac') + '/'
# (파일, 재질, x1, x2, y1, y2, z1, z2, dx, dy, dz)
JOBS = [('SM_FAC_GYM', 'PVC HDPE_B', -8.66, -8.58, .7, 2.84, 2.63, 2.71, .51, 0, 0), ('SM_FAC_GYM', 'PVC HDPE_B', -9.66, -9.58, .7, 2.84, -.87, -.79, .83, 0, 0),
        ('SM_FAC_AUD', 'PVC HDPE_B', 13.3, 14.4, 1.9, 3.92, 6.90, 7.0, 0, 0, .85),
        ('SM_FAC_B1', 'CONC', 16.7, 19.3, -.1, 3.5, -13.681, -13.679, 0, 0, .003)]   # 방폭 전실 북벽: 방공호 남벽 면(z -13.68)과 겹쳐 깜박이던 것
for f in sorted({j[0] for j in JOBS}):
    b = bytearray(open(R + f + '.glb', 'rb').read()); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); o = 20 + n + 8; hit = {}
    for m in J['meshes']:
        for p in m['primitives']:
            name = J['materials'][p['material']]['name']; a = J['accessors'][p['attributes']['POSITION']]; v = J['bufferViews'][a['bufferView']]; s = v.get('byteStride', 12); at = o + v.get('byteOffset', 0) + a.get('byteOffset', 0); lo, hi, ch = [1e9] * 3, [-1e9] * 3, False
            for i in range(a['count']):
                q = list(struct.unpack_from('<3f', b, at + i * s))
                for k, (g, mats, x1, x2, y1, y2, z1, z2, *d) in enumerate(JOBS):
                    if g == f and any(name.endswith(w) for w in mats.split()) and x1 < q[0] < x2 and y1 < q[1] < y2 and z1 < q[2] < z2: q = [u + w for u, w in zip(q, d)]; struct.pack_into('<3f', b, at + i * s, *q); hit[k] = hit.get(k, 0) + 1; ch = True; break
                lo = [min(u, w) for u, w in zip(lo, q)]; hi = [max(u, w) for u, w in zip(hi, q)]
            if ch: a['min'], a['max'] = struct.unpack('<3f', struct.pack('<3f', *lo)), struct.unpack('<3f', struct.pack('<3f', *hi))
    print(f, hit)
    if not hit: continue
    t = json.dumps(J, separators=(',', ':'), ensure_ascii=False).encode('utf8'); t += b' ' * (-len(t) % 4); rest = bytes(b[20 + n:]); out = struct.pack('<III', 0x46546C67, 2, 20 + len(t) + len(rest)) + struct.pack('<II', len(t), 0x4E4F534A) + t + rest; open(R + f + '.glb', 'wb').write(out)
