// 인물 GLB 를 브라우저 없이 읽는다 (시험 · tools/motion 공용): 그림 · 재질은 떼고 뼈 · 동작 · 메시만 — 진짜 GLTFLoader 를 그대로 쓴다
import fs from 'node:fs'; import { registerHooks } from 'node:module';
const V = new URL('../../vendor/', import.meta.url);
try { registerHooks?.({ resolve(s, c, n) { if (s === 'three') return { url: new URL('three.module.js', V).href, shortCircuit: true }; return n(s, c); } }); } catch { /* 이미 걸려 있다 */ }
export const THREE = await import(new URL('three.module.js', V).href);
const { GLTFLoader } = await import(new URL('addons/loaders/GLTFLoader.js', V).href), { MeshoptDecoder } = await import(new URL('addons/libs/meshopt_decoder.module.js', V).href);
await MeshoptDecoder.ready;
globalThis.self ||= globalThis;
export async function readChar(file) {
  const b = fs.readFileSync(file), jl = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + jl).toString('utf8'));
  delete j.images; delete j.textures; delete j.samplers;
  for (const m of j.materials || []) { for (const k of ['normalTexture', 'occlusionTexture', 'emissiveTexture', 'extensions']) delete m[k]; if (m.pbrMetallicRoughness) { delete m.pbrMetallicRoughness.baseColorTexture; delete m.pbrMetallicRoughness.metallicRoughnessTexture; } }
  let s = JSON.stringify(j); while (Buffer.byteLength(s) % 4) s += ' '; const jb = Buffer.from(s), rest = b.subarray(20 + jl), out = Buffer.alloc(20 + jb.length + rest.length);
  b.copy(out, 0, 0, 12); out.writeUInt32LE(out.length, 8); out.writeUInt32LE(jb.length, 12); out.writeUInt32LE(0x4E4F534A, 16); jb.copy(out, 20); rest.copy(out, 20 + jb.length);
  const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder);
  return L.parseAsync(out.buffer.slice(out.byteOffset, out.byteOffset + out.length), '');
}
