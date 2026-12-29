// 10월 화단 · 산울타리 (v573): 아틀라스 칸 · 모양 수 · 길과 문을 막지 않기 · 움직임 줄이기
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
globalThis.document ||= { createElementNS: () => ({ addEventListener() {}, removeEventListener() {} }), createElement: () => ({ getContext: () => null }) };
const M = await import('../plantModels.js'), { installPlants } = await import('../plantBeds.js'), { BEDS } = await import('../plantPlan.js'), { NET, TACTILE, DOOR_FRONT } = await import('../streetPlan.js'), { yardColliders, inYardFoot } = await import('../yardPlan.js'), THREE = await import('../vendor/three.module.js');
const world = () => ({ OUT: new THREE.Scene(), props: [{ x: -40, z: 15.7 }], items: [], doors: [{ x: 38, z: 14.7 }] });
test('잎 · 바탕 아틀라스 칸이 텍스처 도구가 쓴 자리표와 같고 겹치지 않는다', () => {
  const J = JSON.parse(readFileSync(new URL('../tools/yard/cells.json', import.meta.url), 'utf8')); assert.deepEqual(M.CELL, J);
  for (const k of ['leaf', 'base']) { const L = Object.entries(M.CELL[k]); for (const [n, [x, y, w, h]] of L) { assert.ok(x >= 0 && y >= 0 && x + w <= 1024 && y + h <= 1024, n); for (const [m, [a, b, c, d]] of L) if (n < m) assert.ok(x + w <= a || a + c <= x || y + h <= b || b + d <= y, n + ' × ' + m); } }
});
test('주요 종은 모양 3 벌 이상 · 두 거리 단계 · 값이 온전하고 멀면 가볍다', () => {
  for (const k of ['hbox', 'hpri', 'ball', 'azalea', 'cosmos', 'mum', 'marigold', 'salvia', 'rock', 'lily']) assert.ok(M.SPECIES[k][0] >= 3, k);
  for (const k in M.SPECIES) for (let v = 0; v < M.SPECIES[k][0]; v++) { const n = [0, 1].map(l => { let t = 0; const g = M.plantGeo(k, v, l); for (const q of Object.values(g)) { t += q.index.count / 3; for (const a of Object.values(q.attributes)) for (const x of a.array) if (!Number.isFinite(x)) assert.fail(k + v); } return t; }); assert.ok(n[0] < 1700, `${k}${v} ${n}`); if (n[0] > 200) assert.ok(n[1] < n[0] * .45, `${k}${v} ${n}`); }
});
test('심은 자리는 길 · 점자길 · 문 앞 · 조회대 · 조사 지점을 비우고, 울타리 충돌은 14 m 마다 끊긴다', () => {
  const W = world(), C = yardColliders().map(c => ({ ...c })), base = C.length, P = installPlants({ scene: W.OUT, world: W, floors: [{ col: C }], footprints: [[-50, 50, -4.1, 10.5], [-32, 26, -30.5, -15.9]] }), mine = C.slice(base); assert.ok(mine.length > 60); assert.ok(P.info.hedge > 200 && P.info.flower > 400, JSON.stringify(P.info));
  const hit = (c, r) => c.x1 < r[1] && c.x2 > r[0] && c.z1 < r[3] && c.z2 > r[2]; for (const c of mine) { for (const r of [...NET, ...TACTILE]) assert.ok(!hit(c, r), '길 위 ' + JSON.stringify(c)); assert.ok(Math.max(c.x2 - c.x1, c.z2 - c.z1) < 14.6, '너무 긴 울타리'); assert.ok(c.h <= 1.3); for (const [x, z] of [...DOOR_FRONT, [38, 14.7], [-40, 15.7]]) { const dx = x - Math.max(c.x1, Math.min(c.x2, x)), dz = z - Math.max(c.z1, Math.min(c.z2, z)); assert.ok(Math.hypot(dx, dz) > .7, `문 · 지점 앞 ${x},${z}`); } }
  for (const o of P.list) if (!['litter', 'edge'].includes(o.k)) assert.ok(!inYardFoot(o.x, o.z, 0), o.k);
  assert.ok(BEDS.length >= 8);
});
test('바람은 움직임 줄이기에서 멎고, 낮은 품질은 낙엽 · 마른 화초를 그리지 않는다', () => {
  const P = M.createPlants(), cam = new THREE.Vector3(0, 1.6, 5); P.add('mum', 0, 0, 0, 0); P.add('litter', 0, 1, 0, 0); P.ready(); P.tick(.1, { cam }); assert.ok(M.plantMaterials && P.WIND.uPW.value > .5); for (let i = 0; i < 60; i++) P.tick(.1, { cam, still: true }); assert.ok(P.WIND.uPW.value < .01); const t = P.WIND.uPT.value; P.tick(.1, { cam, still: true }); assert.equal(P.WIND.uPT.value, t);
  const count = () => P.root.children.filter(o => o.visible).map(o => o.name); assert.ok(count().some(n => /litter/.test(n))); P.setQuality(0); P.tick(.1, { cam }); assert.ok(!count().some(n => /litter/.test(n)) && count().some(n => /mum/.test(n)));
  let calls = P.root.children.length; P.tick(.1, { cam: cam.clone().setX(9) }); assert.equal(P.root.children.length, calls, '놀이 중에 새 그릇을 만들지 않는다');
});
test('먼 모양도 땅에 닿고, 게임은 가장 낮은 화질에서 심기를 줄인다', () => {
  for (const k of ['hbox', 'hpri', 'ball', 'azalea']) for (const l of [0, 1]) { let y = 9; for (const g of Object.values(M.plantGeo(k, 0, l))) { const a = g.attributes.position.array; for (let i = 1; i < a.length; i += 3) y = Math.min(y, a[i]); } assert.ok(y < .03, k + l + ' 이 떠 있다 ' + y); }
  assert.match(readFileSync(new URL('../game.js', import.meta.url), 'utf8'), /PLANTS\.setQuality\(IGPU \|\| qCur === 'low' \? 0 : 1\)/);
});
test('승강로 탑 자리에는 화단이 없고, 길섶 풀은 트랙 · 길 · 탑을 비우며 옛 십자 카드를 감춘다', () => {
  const W = world(), tower = [3.33, 5.67, -5.88, -3.9], grass = []; for (let x = -48; x < 48; x += 1.7) for (let z = -40; z < 69; z += 1.7) grass.push(new THREE.Matrix4().makeTranslation(x, 0, z)); W.OUT.userData.grass = grass; const card = W.OUT.userData.grassMesh = { visible: true, userData: {} };
  const P = installPlants({ scene: W.OUT, world: W, floors: [{ col: [] }], footprints: [[-50, 50, -4.1, 10.5], [-32, 26, -30.5, -15.9]], blocks: [tower] });
  for (const o of P.list) assert.ok(!(o.x > tower[0] && o.x < tower[1] && o.z > tower[2] && o.z < tower[3]), '승강로 안 ' + o.k);
  const T = P.list.filter(o => o.k === 'tuft'); assert.ok(T.length > 300, String(T.length)); assert.equal(card.visible, false); for (const o of T) { assert.ok(!(Math.abs(o.x) < 11 && o.z > 27 && o.z < 53), '트랙 위 풀'); assert.ok(!NET.some(r => o.x > r[0] && o.x < r[1] && o.z > r[2] && o.z < r[3]), '길 위 풀'); }
});
