// 압축된 모형(EXT_meshopt_compression)이 게임이 쓰는 해독기로 제대로 풀리는가 (tools/glb_pack.mjs 로 줄인 것 포함)
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
import { EXT, parseGlb, viewBytes, plainGlb } from '../tools/glb_plain.mjs';
const ROOT = fileURLToPath(new URL('../', import.meta.url)), walk = d => fs.readdirSync(ROOT + d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(d + '/' + e.name) : e.name.endsWith('.glb') ? [d + '/' + e.name] : []);
const jsonOf = f => { const h = fs.openSync(ROOT + f, 'r'); try { const a = Buffer.alloc(20); fs.readSync(h, a, 0, 20, 0); const b = Buffer.alloc(a.readUInt32LE(12)); fs.readSync(h, b, 0, b.length, 20); return JSON.parse(b); } finally { fs.closeSync(h); } };
const packed = walk('assets/models').map(f => [f, jsonOf(f)]).filter(([, j]) => (j.extensionsUsed || []).includes(EXT));

test('무손실로 줄인 모형: 삼각형 번호가 모두 점 안에 있고, 적어 둔 크기(min · max)가 풀린 점과 정확히 같다', () => {
  const list = packed.filter(([, j]) => j.bufferViews.some(v => v.extensions?.[EXT]?.mode === 'INDICES' && !v.extensions[EXT].filter)); assert.ok(list.length > 90, String(list.length)); const bad = [];
  for (const [f] of list) {
    const g = parseGlb(fs.readFileSync(ROOT + f)), { j } = g, cache = new Map(), view = i => cache.get(i) || cache.set(i, new Uint8Array(viewBytes(g, i)).buffer).get(i);   // 새 버퍼에 담아 4바이트 자리에 맞춘다
    for (const m of j.meshes) for (const q of m.primitives) {
      const p = j.accessors[q.attributes.POSITION]; if (p.componentType !== 5126) continue; const P = new Float32Array(view(p.bufferView)), s = (j.bufferViews[p.bufferView].byteStride || 12) / 4, o = (p.byteOffset || 0) / 4, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < p.count; i++) for (let k = 0; k < 3; k++) { const v = P[o + i * s + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
      if (lo.some((v, k) => Math.abs(v - p.min[k]) > 1e-5) || hi.some((v, k) => Math.abs(v - p.max[k]) > 1e-5)) bad.push(f + ' 크기');
      if (q.indices != null) { const a = j.accessors[q.indices], I = new ({ 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }[a.componentType])(view(a.bufferView), a.byteOffset || 0, a.count); if (I.some(v => v >= p.count)) bad.push(f + ' 번호'); }
    }
  }
  assert.deepEqual([...new Set(bad)], []);
});

test('압축을 푼 GLB(plainGlb)에는 확장이 남지 않고 묶음 크기가 맞는다', () => {
  const [f] = packed[0], b = plainGlb(fs.readFileSync(ROOT + f)), { j, bin } = parseGlb(b); assert.ok(!JSON.stringify(j).includes(EXT)); assert.equal(j.buffers.length, 1); assert.equal(j.buffers[0].byteLength, bin.length); assert.equal(b.readUInt32LE(8), b.length);
  for (const v of j.bufferViews) assert.ok(v.byteOffset + v.byteLength <= bin.length); assert.equal(plainGlb(b), b);
});
