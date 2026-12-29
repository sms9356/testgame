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
// 신발 바닥 세 점(뒤꿈치 · 발볼 · 발끝)을 뼈 로컬 좌표로: 묶인 자세의 메시에서 찾는다
export function soleOf(model, bone) {
  const out = {}, v = new THREE.Vector3();
  for (const s of ['l', 'r']) { const F = bone['foot_' + s], B = bone['ball_' + s]; let lo = 1e9; const pts = [];
    model.traverse(o => { if (!o.isSkinnedMesh) return; const k = o.skeleton.bones, fi = k.indexOf(F), bi = k.indexOf(B), P = o.geometry.attributes.position, SI = o.geometry.attributes.skinIndex, SW = o.geometry.attributes.skinWeight;
      for (let i = 0; i < P.count; i++) { let b = 0; for (let q = 1; q < 4; q++) if (SW.getComponent(i, q) > SW.getComponent(i, b)) b = q; const w = SI.getComponent(i, b); if (w !== fi && w !== bi) continue; v.fromBufferAttribute(P, i).applyMatrix4(o.bindMatrix); pts.push([v.x, v.y, v.z, w === bi]); lo = Math.min(lo, v.y); } });
    // 뒤꿈치 아래 · 발볼 아래 · 발끝 아래에서 가장 낮은 실제 정점 (묶인 자세는 뒤꿈치가 1~2cm 들려 있어 한 높이로 자르면 뒤꿈치를 놓친다)
    const sk = (() => { let r; model.traverse(o => { if (!r && o.isSkinnedMesh) r = o.skeleton; }); return r; })(), inv = b => sk.boneInverses[sk.bones.indexOf(b)], jp = b => new THREE.Vector3().setFromMatrixPosition(inv(b).clone().invert()), az = jp(F).z, bz = jp(B).z;
    const pick = (a, b, on) => { let m = null; for (const p of pts) if (p[2] > a && p[2] < b && (!m || p[1] < m[1])) m = p; return new THREE.Vector3(...m.slice(0, 3)).applyMatrix4(inv(on)); };
    out[s] = { heel: pick(az - .075, az - .02, F), ball: pick(bz - .03, bz + .003, F), toe: pick(bz + .035, bz + .065, B), lo }; }
  return out;
}
export function wpos(b, out = new THREE.Vector3()) { return out.setFromMatrixPosition(b.matrixWorld); }
export function solePts(p, s) { return { heel: p.sole[s].heel.clone().applyMatrix4(p.bone['foot_' + s].matrixWorld), ball: p.sole[s].ball.clone().applyMatrix4(p.bone['foot_' + s].matrixWorld), toe: p.sole[s].toe.clone().applyMatrix4(p.bone['ball_' + s].matrixWorld) }; }
// 무릎: 굽힘 각(도 · 펴짐 0)과 굽힘 방향(양수 = 무릎이 골반 앞쪽으로 나온다)
export function knee(p, s) { const a = wpos(p.bone['thigh_' + s]), b = wpos(p.bone['calf_' + s]), c = wpos(p.bone['foot_' + s]), u = b.clone().sub(a).normalize(), w = c.clone().sub(b).normalize(), f = wpos(p.bone.thigh_l).sub(wpos(p.bone.thigh_r)).cross(new THREE.Vector3(0, 1, 0)).normalize(), ac = c.clone().sub(a).normalize(), k = b.clone().sub(a); k.addScaledVector(ac, -k.dot(ac)); return { deg: Math.acos(Math.min(1, u.dot(w))) * 57.2958, fwd: k.dot(f) }; }
// run(p, path, {T, dt}, cb): path(t, st) 이 { x, y, z, yaw, clip, … } 를 준다
export function run(p, path, { T = 4, dt = 1 / 60, t0 = 0 } = {}, cb = null) {
  let clip = p._clip; const n = Math.round(T / dt);
  for (let i = 0; i <= n; i++) { const t = t0 + i * dt, q = path(t) || {}; if (q.x != null) p.h.position.set(q.x, q.y || 0, q.z || 0); if (q.yaw != null) p.h.rotation.y = q.yaw; if (q.data) Object.assign(p.h.userData, q.data);
    if (q.clip && q.clip !== clip) { clip = p._clip = q.clip; p.npc.play(p.h, clip, { fade: .3 }); }
    tickClock(dt); p.npc.update(dt); p.scene.updateMatrixWorld(true); cb?.(t, i); }
}
// 디딤발 미끄러짐: 바닥에 닿아 있는 동안(sole 점 높이 < tol) 가장 낮은 점의 수평 이동을 걸음마다 더한다 → cm/걸음 목록
export function slideMeter(p, { ground = () => 0, tol = .006 } = {}) {
  const S = { l: null, r: null }, steps = [], gap = [];
  return { steps, gap, tick() { for (const s of ['l', 'r']) { const q = solePts(p, s); let best = null, bh = 1e9; for (const k of ['heel', 'ball', 'toe']) { const h = q[k].y - ground(q[k].x, q[k].z); if (h < bh) { bh = h; best = k; } }
      const st = S[s]; if (bh < tol) { if (!st) S[s] = { q, d: 0, n: 1, x0: q.ball.x, z0: q.ball.z, sink: bh }; else { let d = 1e9; for (const k of ['heel', 'ball', 'toe']) if (q[k].y - ground(q[k].x, q[k].z) < tol) d = Math.min(d, Math.hypot(q[k].x - st.q[k].x, q[k].z - st.q[k].z)); st.d += d; st.q = q; st.n++; st.sink = Math.min(st.sink, bh); } }
      else if (st) { if (st.n > 3) steps.push({ s, cm: st.d * 100, n: st.n, sink: st.sink * 100 }); S[s] = null; } } } };
}
