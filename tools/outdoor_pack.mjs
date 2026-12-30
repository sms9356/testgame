// 바깥 모형 싸기 (동상 · 시계탑 …): 블렌더가 내보낸 원본 GLB → 그림은 webp, 법선 8비트 · UV 16비트, meshopt (자리 값은 그대로 두어 노드 배율이 생기지 않는다)
//   GLTF_LIB=<gltf-transform 이 깔린 폴더> node tools/outdoor_pack.mjs <원본 폴더> [이름,이름]   → assets/models/outdoor/
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const R = createRequire(path.join(process.env.GLTF_LIB || '.', 'x.js')), { NodeIO, Accessor } = R('@gltf-transform/core'), { ALL_EXTENSIONS, EXTMeshoptCompression, EXTTextureWebP, KHRMeshQuantization } = R('@gltf-transform/extensions'), { weld, dedup, prune } = R('@gltf-transform/functions'), { MeshoptEncoder, MeshoptDecoder } = R('meshoptimizer'), sharp = R('sharp');
const SRC = process.argv[2], OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../assets/models/outdoor'), only = process.argv[3]?.split(','); await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder }); let sum = 0;
for (const f of fs.readdirSync(SRC).filter(f => /^SM_OUT_\w+\.glb$/.test(f) && (!only || only.includes(f.slice(7, -4))))) {
  const d = await io.read(path.join(SRC, f)); await d.transform(weld(), dedup({ propertyTypes: ['Accessor', 'Texture'] }), prune({ keepAttributes: true, keepExtras: false })); let tri = 0;
  for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) { tri += p.getIndices().getCount() / 3;
    const conv = (sem, A, k) => { const a = p.getAttribute(sem); if (!a || a.getArray() instanceof A) return; const v = a.getArray(); if (sem !== 'NORMAL' && (Math.min(...v) < 0 || Math.max(...v) > 1)) return; a.setArray(A.from(v, x => Math.round(Math.max(-1, Math.min(1, x)) * k))).setNormalized(true); };
    conv('NORMAL', Int8Array, 127); conv('TEXCOORD_0', Uint16Array, 65535); conv('COLOR_0', Uint8Array, 255); }
  for (const t of d.getRoot().listTextures()) { const n = /_N$/.test(t.getName()), c = /_BC$/.test(t.getName()); t.setImage(new Uint8Array(await sharp(t.getImage()).webp({ quality: c ? 74 : n ? 72 : 54, effort: 6, smartSubsample: c }).toBuffer())).setMimeType('image/webp'); }
  if (d.getRoot().listTextures().length) d.createExtension(EXTTextureWebP).setRequired(true); d.createExtension(KHRMeshQuantization).setRequired(true); d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const o = path.join(OUT, f); await io.write(o, d); const kb = fs.statSync(o).size / 1024; sum += kb; console.log(f, tri, '삼각형', Math.round(fs.statSync(path.join(SRC, f)).size / 1024), '→', Math.round(kb), 'KB', d.getRoot().listNodes().filter(n => n.getScale().some(v => v !== 1)).length ? '노드 배율!' : '');
}
console.log('합', Math.round(sum), 'KB');
