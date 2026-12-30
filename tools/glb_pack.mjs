// 모형(GLB)의 받는 양을 완전 무손실로 줄인다 — 풀면 모든 점 · 삼각형 차례 · 그림이 바이트까지 같다
//   점 · 삼각형 묶음마다 '그대로'와 'meshopt 무손실(거르개 없음)' 가운데 gzip 뒤에 더 작은 쪽을 고른다. GitHub Pages 는 GLB 를 gzip 으로 보내므로 삼각형 번호가 가장 많이 준다.
//   그림은 건드리지 않는다: 다시 압축하면 화질이 깎이고, 저장소 기록이 그만큼 통째로 늘어난다 (지금 방식은 앞 판과의 차이만 늘어난다)
// 사용: GLTF_LIB=<meshoptimizer 가 깔린 폴더> node tools/glb_pack.mjs [--write] [파일 …]     파일이 없으면 assets 의 모든 GLB
//   고르는 기준: 받는 양이 20KB · 8% 넘게 줄거나 8KB · 12% 넘게 주는 것. --write 가 없으면 재기만 한다. 이미 압축된 것 · 드문 점(sparse)이 있는 것은 두고 간다
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url';
import { EXT, parseGlb, buildGlb, viewBytes } from './glb_plain.mjs';
export const gz = b => zlib.gzipSync(b, { level: 6 }).length, worth = (g0, g1) => (g0 - g1 >= 2e4 && g0 - g1 >= g0 * .08) || (g0 - g1 >= 8e3 && g0 - g1 >= g0 * .12);
const CS = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }, NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, pad = n => (4 - n % 4) % 4;
/** E: MeshoptEncoder → 줄인 GLB, 줄일 것이 없으면 null */
export function packGlb(b, E) {
  const { j, bin } = parseGlb(b), V = j.bufferViews || []; if (!V.length || (j.extensionsUsed || []).includes(EXT) || j.buffers.length !== 1 || j.buffers[0].uri || j.accessors.some(a => a.sparse)) return null;
  const use = V.map(() => null), mark = (i, idx, st) => { const u = use[i]; use[i] = !u || (u.idx === idx && u.st === st) ? { idx, st } : { bad: true }; };
  for (const m of j.meshes || []) for (const q of m.primitives) {
    if (q.extensions) return null; if (q.indices != null) { const a = j.accessors[q.indices]; mark(a.bufferView, true, CS[a.componentType]); }
    for (const at of [q.attributes, ...(q.targets || [])]) for (const k in at) { const a = j.accessors[at[k]]; if (a.bufferView != null) mark(a.bufferView, false, V[a.bufferView].byteStride || CS[a.componentType] * NC[a.type]); }
  }
  const parts = [], views = []; let off = 0, fall = 0, n = 0; const put = d => { const o = off; parts.push(d, Buffer.alloc(pad(d.length))); off += d.length + pad(d.length); return o; };
  V.forEach((v, i) => {
    const d = Buffer.from(bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)), u = use[i], { byteOffset, ...r } = v;
    if (u && !u.bad && d.length >= 256 && d.length % u.st === 0 && (u.idx ? u.st >= 2 : u.st % 4 === 0 && u.st <= 256)) {
      const count = d.length / u.st, mode = u.idx ? 'INDICES' : 'ATTRIBUTES', e = Buffer.from(E.encodeGltfBuffer(new Uint8Array(d), count, u.st, mode));
      if (gz(e) + 120 < gz(d) * .97) { n++; views.push({ ...r, buffer: 1, byteOffset: fall, extensions: { ...r.extensions, [EXT]: { buffer: 0, byteOffset: put(e), byteLength: e.length, byteStride: u.st, count, mode } } }); fall += d.length + pad(d.length); return; }
    }
    views.push({ ...r, buffer: 0, byteOffset: put(d) });
  });
  if (!n) return null;
  const out = { ...j, bufferViews: views, buffers: [{ ...j.buffers[0], byteLength: off }, { byteLength: fall, extensions: { [EXT]: { fallback: true } } }] }; for (const k of ['extensionsUsed', 'extensionsRequired']) out[k] = [...new Set([...(j[k] || []), EXT])];
  return buildGlb(out, parts);
}
/** 줄인 것이 원본과 같은가: 묶음마다 풀린 바이트 · 나머지 글(JSON)이 모두 같아야 한다 → 다르면 까닭 */
export function differs(a, b) {
  const A = parseGlb(a), B = parseGlb(b), rest = ({ bufferViews, buffers, extensionsUsed, extensionsRequired, ...r }) => JSON.stringify(r), own = l => (l || []).filter(e => e !== EXT).join();
  if (rest(A.j) !== rest(B.j)) return '글이 다름'; if (own(A.j.extensionsUsed) !== own(B.j.extensionsUsed) || own(A.j.extensionsRequired) !== own(B.j.extensionsRequired) || A.j.bufferViews.length !== B.j.bufferViews.length) return '묶음 수 · 확장이 다름';
  for (let i = 0; i < A.j.bufferViews.length; i++) { const p = A.j.bufferViews[i], q = B.j.bufferViews[i]; if (p.byteStride !== q.byteStride || p.target !== q.target || Buffer.compare(viewBytes(A, i), viewBytes(B, i))) return `묶음 ${i} 이 다름`; }
  return '';
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { MeshoptEncoder: E } = createRequire(path.join(process.env.GLTF_LIB || '.', 'x.js'))('meshoptimizer'); await E.ready;
  const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), A = process.argv.slice(2), write = A.includes('--write'), walk = d => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? (d === 'assets' && e.name === 'schoolwide' ? [] : walk(d + '/' + e.name)) : e.name.endsWith('.glb') ? [d + '/' + e.name] : []);
  const files = A.filter(a => !a.startsWith('--')), S = { n: 0, g0: 0, g1: 0, r0: 0, r1: 0 };
  for (const f of files.length ? files : walk('assets').sort()) {
    const p = path.resolve(ROOT, f), b = fs.readFileSync(p), o = packGlb(b, E); if (!o) continue; const g0 = gz(b), g1 = gz(o); if (!worth(g0, g1)) continue;
    const bad = differs(b, o); if (bad) throw new Error(f + ': ' + bad); S.n++; S.g0 += g0; S.g1 += g1; S.r0 += b.length; S.r1 += o.length; if (write) fs.writeFileSync(p, o); console.log(f, (g0 / 1e3).toFixed(0) + ' → ' + (g1 / 1e3).toFixed(0) + ' KB');
  }
  console.log(`${write ? '고쳐 쓴' : '줄일 수 있는'} 모형 ${S.n}개 · 받는 양 ${(S.g0 / 1e6).toFixed(2)} → ${(S.g1 / 1e6).toFixed(2)} MB · 파일 ${(S.r0 / 1e6).toFixed(2)} → ${(S.r1 / 1e6).toFixed(2)} MB`);
}
