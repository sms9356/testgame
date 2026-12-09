// 캐릭터 GLB 게임용 LOD: 소품 제거 + 메시별 단순화 (뼈대 · 애니메이션 · 표정 모프 유지)
// 실행: scratchpad 의 gltf-transform · meshoptimizer 가 있는 곳에서 node char_lod.mjs <src.glb> <dst.glb>. 몸(얼굴 포함)은 단순화하면 입 · 턱이 깨져 그대로 둔다.
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { simplifyPrimitive, weld, prune } from '@gltf-transform/functions';
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const DROP = /_(Belt|RadioPouch|Radio|Holster|PatchChest)$/;
const R = { Suit: .2, Teeth: .06, Tongue: .3, Hair: .35, Bangs: .7, Backpack: .15, Shoes: .2, Eyes: .3, Cap: .7 };
const [src, dst] = process.argv.slice(2); const d = await io.read(src); let tot = 0;
for (const n of d.getRoot().listNodes()) { const m = n.getMesh(); if (!m) continue; const key = n.getName().split('_').pop();
  if (DROP.test(n.getName())) { n.setMesh(null); n.dispose(); continue; }
  const r = R[key]; for (const p of m.listPrimitives()) { if (r) simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio: r, error: .08, lockBorder: key === 'Body' }); tot += p.getIndices().getCount() / 3; } }
await d.transform(prune()); await io.write(dst, d); console.log(dst.split('/').pop(), 'tris', tot);
