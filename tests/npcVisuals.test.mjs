import test from 'node:test';
import assert from 'node:assert/strict';
import { createNPCVisuals } from '../npcVisuals.js';

test('GLB가 없으면 기존 모델로 안전하게 복귀', async () => {
  class FailingLoader { loadAsync() { return Promise.reject(new Error('404')); } }
  const npc = createNPCVisuals({ THREE: {}, GLTFLoader: FailingLoader });
  const child = { visible: true };
  const holder = { isObject3D: true, children: [child], visible: true };
  const r = await npc.load('guard', holder);
  assert.equal(r.ok, false);
  assert.equal(child.visible, true);
  assert.equal(holder.children.length, 1);
});

test('중복 로더 호출을 피함', async () => {
  let calls = 0;
  class MissingLoader { loadAsync() { calls++; return Promise.reject(new Error('missing')); } }
  const npc = createNPCVisuals({ THREE: {}, GLTFLoader: MissingLoader });
  const holder = { isObject3D: true, children: [], visible: true };
  const [r1, r2] = await Promise.all([npc.load('mina', holder), npc.load('mina', holder)]);
  assert.equal(calls, 1);
  assert.equal(r1.ok, false);
  assert.equal(r2.ok, false);
  npc.update(.016);
});

test('잘못된 holder는 설명 가능한 오류', async () => {
  class MissingLoader {}
  const npc = createNPCVisuals({ THREE: {}, GLTFLoader: MissingLoader });
  await assert.rejects(() => npc.load('guard', null), /그룹/);
});

test('머리카락 결 하이라이트: 나눗셈이 0 에 가까워 흰 점이 튀지 않게 막고, three 셰이더가 그대로인지 본다', async () => {
  const { calmStrands } = await import('../npcVisuals.js'), { ShaderChunk } = await import('../vendor/three.module.js'), k = 'lights_physical_pars_fragment', T = { ShaderChunk: { [k]: ShaderChunk[k] } };
  assert.equal(calmStrands(T), true, 'vendor 의 three 가 바뀌어 고칠 자리를 못 찾았다'); assert.ok(T.ShaderChunk[k].includes('max( dot( v, v ), a2 * a2 )')); assert.equal(calmStrands(T), false, '두 번 고치지 않는다'); assert.equal(calmStrands({}), false);
  // T · B · N 이 수직이면 dot(v, v) 는 늘 a2² 보다 크다 → 멀쩡한 자리의 빛은 그대로다
  for (let i = 0; i < 400; i++) { const aT = .05 + Math.random() * .95, aB = .05 + Math.random() * .95, a2 = aT * aB, z = Math.random(), f = Math.random() * 6.283, r = Math.sqrt(1 - z * z); assert.ok((aB * r * Math.cos(f)) ** 2 + (aT * r * Math.sin(f)) ** 2 + (a2 * z) ** 2 >= a2 * a2 - 1e-9); }
});
