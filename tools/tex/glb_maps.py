# 모델(.glb) 안의 요철 그림(노멀)을 색 그림의 절반 크기로 줄인다 — 눈에 띄지 않으면서 메모리 · 내려받기를 아낀다.
#   python -X utf8 tools/tex/glb_maps.py <파일 …>          (이미 줄인 파일은 건너뛴다)
# 노멀은 그냥 줄이면 벡터 길이가 달라지므로 네 칸을 평균한 뒤 길이를 다시 1 로 맞춘다. 색 · 거칠기 그림은 건드리지 않는다.
import io, json, struct, sys
import numpy as np
from PIL import Image


def halve_normals(b, floor=512):
    n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); off = 28 + n; views = j.get('bufferViews', []); imgs = j.get('images', []); texs = j.get('textures', [])
    src = lambda x: texs[x['index']].get('source') if x else None
    mats = j.get('materials', []); role = lambda key: {src(m.get(key) or m.get('pbrMetallicRoughness', {}).get(key)) for m in mats} - {None}
    color = role('baseColorTexture') | role('emissiveTexture'); normal = role('normalTexture') - color; new = {}
    size = lambda i: max(Image.open(io.BytesIO(raw(i))).size)
    def raw(i): v = views[imgs[i]['bufferView']]; o = off + v.get('byteOffset', 0); return b[o:o + v['byteLength']]
    big = max([size(i) for i in color] or [0])
    for i in normal:
        im = Image.open(io.BytesIO(raw(i))).convert('RGB'); w, h = im.size
        if max(w, h) <= floor or max(w, h) < big or w % 2 or h % 2: continue
        a = np.asarray(im, np.float32) / 127.5 - 1; a = (a[0::2, 0::2] + a[1::2, 0::2] + a[0::2, 1::2] + a[1::2, 1::2]) / 4; a /= np.maximum(np.linalg.norm(a, axis=2, keepdims=True), 1e-4)
        o = io.BytesIO(); Image.fromarray(np.clip((a + 1) * 127.5 + .5, 0, 255).astype(np.uint8)).save(o, 'JPEG', quality=90, subsampling=0, optimize=True); new[imgs[i]['bufferView']] = o.getvalue(); imgs[i]['mimeType'] = 'image/jpeg'
    if not new: return None
    parts, at = [], 0
    for k, v in enumerate(views):
        q = new.get(k); o = off + v.get('byteOffset', 0); q = b[o:o + v['byteLength']] if q is None else q
        pad = -at % 4; parts.append(b'\0' * pad); at += pad; v['byteOffset'] = at; v['byteLength'] = len(q); parts.append(q); at += len(q)
    parts.append(b'\0' * (-at % 4)); body = b''.join(parts); j['buffers'][0]['byteLength'] = at
    s = json.dumps(j, ensure_ascii=False, separators=(',', ':')).encode('utf8'); s += b' ' * (-len(s) % 4)
    return struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(s) + 8 + len(body)) + struct.pack('<I4s', len(s), b'JSON') + s + struct.pack('<I4s', len(body), b'BIN\0') + body


if __name__ == '__main__':
    k = was = now = 0
    for p in sys.argv[1:]:
        b = open(p, 'rb').read(); c = halve_normals(b)
        if c is None: continue
        open(p, 'wb').write(c); k += 1; was += len(b); now += len(c)
    print('줄인 모델 %d / %d · %.1f → %.1f MB' % (k, len(sys.argv) - 1, was / 1048576, now / 1048576))
