// 사라진 물건: 학교를 짓는 동안 세운 인스턴스를 적어 두었다가, 다 지은 뒤 그 자리에서 없어진 것(늦은 정리가 0 으로 지우거나 옮긴 것)을 찾는다
//   v572 에서 전등 스위치 판이 옛 건물 정리에 거의 다 지워졌던 일 — 같은 일이 커튼 · 벽걸이 에어컨 · 쓰레기통 · 사물함 등에서도 있었다
import { THREE } from './env.mjs';
const REC = new Map(), IM = THREE.InstancedMesh.prototype, set0 = IM.setMatrixAt, f = Math.fround;
IM.setMatrixAt = function (i, m) { const e = m.elements; if (e[0] || e[5] || e[10] || e[1] || e[2]) { let r = REC.get(this); if (!r) REC.set(this, r = new Map()); r.set(i, [f(e[12]), f(e[13]), f(e[14])]); } return set0.call(this, i, m); };
const NEW = /REBUILD|FAC_|out08|GROUNDS|ELEC_|sv2|CAMPUS|STORE08|GUARD_/;   // 새로 지은 것들 (옛 건물 · 옛 터 소품은 일부러 지운다)
export function lost(S) { const inS = new Set(), out = [], v = new THREE.Vector3(); S.scene.updateMatrixWorld(true); S.scene.traverseVisible(o => inS.add(o)); let n = 0;
  for (const [o, r] of REC) { if (!inS.has(o)) continue; const p = []; for (let q = o; q; q = q.parent) p.unshift(q.name || q.type); if (!NEW.test(p.join('/'))) continue; n += r.size; const a = o.instanceMatrix.array, live = new Set(); for (let i = 0; i < o.count; i++) { const k = i * 16; if (a[k] || a[k + 1] || a[k + 2] || a[k + 5] || a[k + 10]) live.add(a[k + 12] + ',' + a[k + 13] + ',' + a[k + 14]); }
    for (const e of r.values()) if ((e[0] || e[1] || e[2]) && !live.has(e.join())) { v.set(...e).applyMatrix4(o.matrixWorld); out.push({ name: p.slice(-2).join('/'), at: [v.x, v.y, v.z] }); } }
  return { list: out, n }; }
