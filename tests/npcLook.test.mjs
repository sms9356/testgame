// 인물 재질 · 입 · 눈꺼풀 (v565): 어둠 속에서 스스로 빛나지 않고, 화면 밖에서는 그리지 않고, 말할 때 입이 움직인다
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as THREE from '../vendor/three.module.js';
const g2 = new Proxy({}, { get: (t, k) => k in t ? t[k] : (...a) => /ImageData/.test(String(k)) ? { data: new Uint8ClampedArray((a[2] || a[0] || 1) * (a[3] || a[1] || 1) * 4), width: a[2] || a[0], height: a[3] || a[1] } : /Gradient/.test(String(k)) ? { addColorStop() {} } : { width: 1 }, set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document ||= { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => g2 }), createElementNS: () => ({ style: {}, addEventListener() {} }) };
const { createNPCVisuals } = await import('../npcVisuals.js');
function person(scale = 1) {
  const root = new THREE.Group(), bone = new THREE.Bone(); root.add(bone);
  for (const [n, mt] of [['Mina_Body', 'Mina_Skin'], ['Mina_Eyes', 'Mina_Eye'], ['Mina_Teeth', 'Mina_Teeth'], ['Mina_Hair', 'Mina_Hair'], ['Mina_Emblem', 'Mina_Emblem'], ['Mina_Loafers', 'Mina_Loafer']]) {
    const g = new THREE.BoxGeometry(.2, .2, .2).translate(0, 1.4, 0), c = g.attributes.position.count; g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(c * 4), 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Float32Array(c * 4).map((_, i) => i % 4 ? 0 : 1), 4));
    const m = new THREE.MeshStandardMaterial({ name: mt, roughness: .5 }), o = new THREE.SkinnedMesh(g, m); o.name = n; o.scale.setScalar(scale); root.add(o); o.bind(new THREE.Skeleton([bone]));
  } return root;
}
test('인물 재질: 광택을 지키고 스스로 빛나지 않으며 잔 부품은 그림자를 만들지 않는다', () => {
  const npc = createNPCVisuals({ THREE, GLTFLoader: class {} }), m = person(.5); m.position.set(10, 3.6, -4); npc.enhanceCharacterMaterials(m, 'mina');
  m.traverse(o => { if (!o.isMesh) return; const q = o.material; if (Array.isArray(q)) return; assert.ok(q.userData.keepGloss, o.name); assert.ok(!q.emissiveMap && q.emissive.getHex() === 0, o.name); assert.equal(o.castShadow, !/Eyes|Teeth|Emblem/.test(o.name), o.name);
    if (!o.isSkinnedMesh || !o.boundingSphere) return; assert.ok(o.frustumCulled); m.updateMatrixWorld(true); const s = o.boundingSphere.clone().applyMatrix4(o.matrixWorld); assert.ok(s.center.distanceTo(new THREE.Vector3(10, 4.45, -4)) < 1e-6 && Math.abs(s.radius - 2.1) < 1e-6, o.name); });
});
test('피부 셰이더: 온기는 받은 빛에 비례하고, 바꿔 끼우는 자리가 지금 three 에 있다', () => {
  const npc = createNPCVisuals({ THREE, GLTFLoader: class {} }), m = person(); npc.enhanceCharacterMaterials(m, 'mina'); const mat = m.getObjectByName('Mina_Body').material, L = THREE.ShaderLib.physical, sh = { uniforms: {}, vertexShader: L.vertexShader, fragmentShader: L.fragmentShader };
  mat.onBeforeCompile(sh); assert.match(sh.fragmentShader, /uWarm \* min\(1\.0, got \* 2\.2\)/); assert.match(sh.fragmentShader, /fLip = exp/); assert.match(sh.vertexShader, /vBindP = position/); assert.match(sh.fragmentShader, /roughnessFactor = mix\(roughnessFactor, 0\.32/);
});
test('말할 때만 입이 움직이고 끝나면 닫힌다', async () => {
  const model = person(), body = model.getObjectByName('Mina_Body'); body.morphTargetDictionary = { Talk: 0, Blink: 1 }; body.morphTargetInfluences = [0, 0];
  class L { loadAsync() { return Promise.resolve({ scene: model, animations: [] }); } } const npc = createNPCVisuals({ THREE, GLTFLoader: L }), h = new THREE.Group(); const r = await npc.load('mina', h); assert.ok(r.ok, r.error);
  const inf = () => { let v = 0; h.traverse(o => { if (o.morphTargetDictionary) v = o.morphTargetInfluences[o.morphTargetDictionary.Talk]; }); return v; };
  for (let i = 0; i < 60; i++) npc.update(1 / 60); assert.equal(inf(), 0); assert.ok(npc.setTalking(h, true)); let hi = 0; for (let i = 0; i < 120; i++) { npc.update(1 / 60); hi = Math.max(hi, inf()); } assert.ok(hi > .2 && hi <= .55, String(hi));
  npc.setTalking(h, false); for (let i = 0; i < 60; i++) npc.update(1 / 60); assert.equal(inf(), 0);
});
test('번개는 번쩍임 줄이기를 켜면 실내에서 깜박이지 않는다', () => assert.match(fs.readFileSync(new URL('../game.js', import.meta.url), 'utf8'), /lightFlash \* \(SET\.flashReduce \|\| SET\.noFlicker \? \.4/));
