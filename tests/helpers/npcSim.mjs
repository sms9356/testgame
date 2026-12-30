// 인물 동작 모의실험 (시험 · tools/motion): 진짜 GLB 와 진짜 npcVisuals 를 정해진 길로 걷게 하고 뼈 자리를 잰다
import { THREE, readChar } from './charRig.mjs';
const g2 = new Proxy({}, { get: (t, k) => k in t ? t[k] : (...a) => /ImageData/.test(String(k)) ? { data: new Uint8ClampedArray((a[2] || a[0] || 1) * (a[3] || a[1] || 1) * 4), width: a[2] || a[0], height: a[3] || a[1] } : /Gradient/.test(String(k)) ? { addColorStop() {} } : { width: 1 }, set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document ||= { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => g2 }), createElementNS: () => ({ style: {}, addEventListener() {} }) };
export { THREE };
let now = 1000; const realNow = performance.now.bind(performance); export const wall = realNow;
export function fakeClock() { performance.now = () => now; } export const tickClock = dt => { now += dt * 1000; };
export async function person(id, { file, createNPCVisuals, yaw = 0, ...opt } = {}) {
  const mod = createNPCVisuals || (await import('../../npcVisuals.js')).createNPCVisuals, url = file || new URL(`../../assets/characters/${id}.glb`, import.meta.url);
  class L { loadAsync() { return readChar(url); } }
  const npc = mod({ THREE, GLTFLoader: L }), h = new THREE.Group(), scene = new THREE.Scene(); scene.add(h);
  const r = await npc.load(id, h, { native: true, yawDegrees: yaw, clipNames: ['idle'], ...opt }); if (!r.ok) throw new Error(r.error);
  const model = h.userData.characterModel, bone = {}; model.traverse(o => { if (o.isBone) bone[o.name] = o; });
  return { npc, h, scene, model, bone, sole: soleOf(model, bone), id };
}
// 신발 바닥의 실제 정점: 앞뒤 1.2cm 칸마다 가장 낮은 것 (뒤꿈치 → 발끝 차례). 보이는 살갗 그대로 재려고 뼈 무게까지 계산한 자리를 쓴다
export function soleOf(model, bone) {
  const out = {}; model.updateMatrixWorld(true);
  for (const s of ['l', 'r']) { const bins = new Map(), v = new THREE.Vector3();
    model.traverse(o => { if (!o.isSkinnedMesh || !/shoe|loafer|boot/i.test(o.name)) return; const B = o.skeleton.bones, ids = ['foot_', 'ball_'].map(n => B.indexOf(bone[n + s])), P = o.geometry.attributes.position, SI = o.geometry.attributes.skinIndex, SW = o.geometry.attributes.skinWeight, F = new THREE.Vector3().setFromMatrixPosition(o.skeleton.boneInverses[ids[0]].clone().invert());
      for (let i = 0; i < P.count; i++) { let w = 0; for (let q = 0; q < 4; q++) if (ids.includes(SI.getComponent(i, q))) w += SW.getComponent(i, q); if (w < .5) continue; v.fromBufferAttribute(P, i).applyMatrix4(o.bindMatrix); const k = Math.round((v.z - F.z) / .012), b = bins.get(k); if (!b || v.y < b.y) bins.set(k, { o, i, y: v.y }); } });
    const lo = Math.min(...[...bins.values()].map(b => b.y)); out[s] = [...bins].sort((a, b) => a[0] - b[0]).map(b => b[1]).filter(b => b.y < lo + .026); }
  return out;
}
export function wpos(b, out = new THREE.Vector3()) { return out.setFromMatrixPosition(b.matrixWorld); }
export function solePts(p, s) { return p.sole[s].map(q => q.o.getVertexPosition(q.i, new THREE.Vector3()).applyMatrix4(q.o.matrixWorld)); }
export const lowest = q => q.reduce((m, v) => Math.min(m, v.y), 1e9);
// 무릎: 굽힘 각(도 · 펴짐 0)과 굽힘 방향(양수 = 무릎이 골반 앞쪽으로 나온다)
export function knee(p, s) { const a = wpos(p.bone['thigh_' + s]), b = wpos(p.bone['calf_' + s]), c = wpos(p.bone['foot_' + s]), u = b.clone().sub(a).normalize(), w = c.clone().sub(b).normalize(), f = wpos(p.bone.thigh_l).sub(wpos(p.bone.thigh_r)).cross(new THREE.Vector3(0, 1, 0)).normalize(), ac = c.clone().sub(a).normalize(), k = b.clone().sub(a); k.addScaledVector(ac, -k.dot(ac)); return { deg: Math.acos(Math.min(1, u.dot(w))) * 57.2958, fwd: k.dot(f) }; }
// run(p, path, {T, dt}, cb): path(t, st) 이 { x, y, z, yaw, clip, … } 를 준다
export function run(p, path, { T = 4, dt = 1 / 60, t0 = 0 } = {}, cb = null) {
  let clip = p._clip; const n = Math.round(T / dt);
  for (let i = 0; i <= n; i++) { const t = t0 + i * dt, q = path(t) || {}; if (q.x != null) p.h.position.set(q.x, q.y || 0, q.z || 0); if (q.yaw != null) p.h.rotation.y = q.yaw; if (q.data) Object.assign(p.h.userData, q.data);
    if (q.clip && q.clip !== clip) { clip = p._clip = q.clip; p.npc.play(p.h, clip, { fade: .3 }); }
    tickClock(dt); p.npc.update(dt); p.scene.updateMatrixWorld(true); cb?.(t, i); }
}
// 디딤발 미끄러짐: 바닥에 닿은 정점(높이 < tol)이 두 프레임 사이에 수평으로 움직인 거리 가운데 가장 작은 것(닿은 자리의 진짜 이동)을 걸음마다 더한다 → cm/걸음
export function slideMeter(p, { ground = () => 0, tol = .006 } = {}) {
  const S = { l: null, r: null }, steps = [];
  return { steps, tick() { for (const s of ['l', 'r']) { const q = solePts(p, s), h = q.map(v => v.y - ground(v.x, v.z)), lo = Math.min(...h), st = S[s];
      if (lo < tol) { if (!st) S[s] = { q, h, d: 0, n: 1, sink: lo }; else { let d = 1e9; for (let i = 0; i < q.length; i++) if (h[i] < tol && st.h[i] < tol) d = Math.min(d, Math.hypot(q[i].x - st.q[i].x, q[i].z - st.q[i].z)); if (d < 1e9) st.d += d; st.q = q; st.h = h; st.n++; st.sink = Math.min(st.sink, lo); } }
      else if (st) { if (st.n > 3) steps.push({ s, cm: st.d * 100, n: st.n, sink: st.sink * 100 }); S[s] = null; } } } };
}
