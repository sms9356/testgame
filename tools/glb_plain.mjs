// 압축(EXT_meshopt_compression)된 GLB 를 압축 없는 GLB 로 편다 — 점과 삼각형을 직접 읽거나 고치는 시험 · 도구가 쓴다 (게임은 gltfSetup.js 가 끼운 같은 해독기로 스스로 푼다)
import { MeshoptDecoder } from '../vendor/addons/libs/meshopt_decoder.module.js'; await MeshoptDecoder.ready;
export const EXT = 'EXT_meshopt_compression';
const pad = n => (4 - n % 4) % 4;
export const parseGlb = b => { const n = b.readUInt32LE(12); if (b.toString('latin1', 0, 4) !== 'glTF' || b.toString('latin1', 16, 20) !== 'JSON') throw new Error('GLB 가 아님'); return { j: JSON.parse(b.toString('utf8', 20, 20 + n)), bin: b.subarray(28 + n, 28 + n + (b.length > 20 + n ? b.readUInt32LE(20 + n) : 0)) }; };
export function buildGlb(j, parts) {
  let js = Buffer.from(JSON.stringify(j)); js = Buffer.concat([js, Buffer.alloc(pad(js.length), 32)]); const bin = Buffer.concat(parts), h = Buffer.alloc(20), h2 = Buffer.alloc(8);
  h.write('glTF', 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + js.length + bin.length, 8); h.writeUInt32LE(js.length, 12); h.write('JSON', 16); h2.writeUInt32LE(bin.length, 0); h2.write('BIN\0', 4); return Buffer.concat([h, js, h2, bin]);
}
/** 묶음(bufferView) i 의 풀린 내용 */
export function viewBytes({ j, bin }, i) {
  const v = j.bufferViews[i], e = v.extensions?.[EXT]; if (!e) return bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
  const out = new Uint8Array(e.count * e.byteStride); MeshoptDecoder.decodeGltfBuffer(out, e.count, e.byteStride, bin.subarray(e.byteOffset || 0, (e.byteOffset || 0) + e.byteLength), e.mode, e.filter); return Buffer.from(out.buffer);
}
/** 압축이 없으면 받은 그대로 돌려준다 */
export function plainGlb(b) {
  const g = parseGlb(b); if (!(g.j.extensionsUsed || []).includes(EXT)) return b;
  const parts = []; let off = 0; const views = g.j.bufferViews.map((v, i) => { const d = viewBytes(g, i), { [EXT]: _, ...x } = v.extensions || {}, r = { ...v, buffer: 0, byteOffset: off, byteLength: d.length }; delete r.extensions; if (Object.keys(x).length) r.extensions = x; parts.push(d, Buffer.alloc(pad(d.length))); off += d.length + pad(d.length); return r; });
  const j = { ...g.j, bufferViews: views, buffers: [{ byteLength: off }] };
  for (const k of ['extensionsUsed', 'extensionsRequired']) if (j[k]) { j[k] = j[k].filter(e => e !== EXT); if (!j[k].length) delete j[k]; }
  return buildGlb(j, parts);
}
