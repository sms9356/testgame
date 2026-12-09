// 배전 모델: 분전반 → 회로 → 부하 · 비상 회로(축전지) · 외등 광센서 · 소방 보강 설비 개수 · 벽/바닥/천장 밀착
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from '../vendor/three.module.js';
import { createPowerGrid, BATTERY_S } from '../powerGrid.js';
import { buildFireLife } from '../rebuild/fireLife.js';

function floorGrid() {
  const g = createPowerGrid();
  g.panel('main:0', { bld: 'main', floor: 0 });
  g.circuit('main:0:light', { panel: 'main:0', kind: 'light' }); g.circuit('main:0:emerg', { panel: 'main:0', kind: 'emergency' });
  g.load('lamp1', { circuit: 'main:0:light', kind: 'lamp' }); g.load('exit1', { circuit: 'main:0:emerg', kind: 'exitSign' });
  g.load('guide1', { circuit: 'main:0:emerg', kind: 'guideLight' }); g.load('em1', { circuit: 'main:0:emerg', kind: 'emergencyLight' });
  g.panel('ext'); g.circuit('ext:street', { panel: 'ext', kind: 'exterior' }); g.load('st1', { circuit: 'ext:street', kind: 'streetLight' });
  g.circuit('ext:cctv', { panel: 'ext', kind: 'cctv' }); g.load('cam1', { circuit: 'ext:cctv', kind: 'camera' });
  return g;
}

test('배선: 분전반 → 회로 → 부하, 차단기를 내리면 그 회로 부하만 꺼진다', () => {
  const g = floorGrid();
  assert.equal(g.panels.get('main:0').circuits.length, 2);
  assert.equal(g.loads.get('lamp1').circuit.panel.id, 'main:0');
  assert.ok(g.loadOn('lamp1')); assert.ok(g.loadOn('exit1')); assert.ok(!g.loadOn('em1'), '비상조명등은 평소 꺼짐');
  g.setBreaker('main:0:light', false); assert.ok(!g.loadOn('lamp1')); assert.ok(g.loadOn('exit1'));
  assert.throws(() => g.circuit('x', { panel: 'nope' })); assert.throws(() => g.load('y', { circuit: 'nope' }));
});

test('정전: 일반 전등 · CCTV 꺼짐, 유도등 · 통로유도등 · 비상조명등은 축전지로 켜짐 → 20분 뒤 꺼짐 → 복전 후 충전', () => {
  const g = floorGrid();
  g.step(1, { mains: false });
  assert.ok(!g.loadOn('lamp1')); assert.ok(!g.loadOn('cam1'));
  assert.ok(g.loadOn('exit1')); assert.ok(g.loadOn('guide1')); assert.ok(g.loadOn('em1'), '비상조명등 점등');
  g.step(BATTERY_S, { mains: false });
  assert.ok(!g.loadOn('exit1') && !g.loadOn('em1'), '축전지 방전');
  g.step(60, { mains: true }); assert.ok(g.loadOn('exit1')); assert.ok(!g.loadOn('em1'));
  assert.ok(g.circuits.get('main:0:emerg').battery > 0 && g.circuits.get('main:0:emerg').battery < BATTERY_S, '충전 중');
  g.setBreaker('main:0:emerg', false); g.step(1, { mains: false }); assert.ok(!g.loadOn('exit1'), '비상 차단기 내리면 축전지도 못 씀');
});

test('외등: 광센서 자동 · 항상 켜짐 · 꺼짐', () => {
  const g = floorGrid();
  g.step(0, { dark: false }); assert.ok(!g.loadOn('st1'));
  g.step(0, { dark: true }); assert.ok(g.loadOn('st1'));
  g.step(0, { extMode: 'off' }); assert.ok(!g.loadOn('st1'));
  g.step(0, { dark: false, extMode: 'on' }); assert.ok(g.loadOn('st1'));
  g.step(0, { mains: false }); assert.ok(!g.loadOn('st1'), '정전이면 외등도 꺼짐');
});

const bld = (name, ox, oz) => ({ name, spec: { floors: 3, FH: 3.6, CEIL: 2.9 }, toWorld: (x, z) => [ox + x, oz + z],
  layout: { L: 60, zN: -4, zS: 8, rooms: [] },
  props: [0, 1, 2].flatMap(f => [{ kind: 'hydrant', x: -10, y: f * 3.6 + 1, z: -3.7, floor: f }, { kind: 'hydrant', x: 10, y: f * 3.6 + 1, z: -3.7, floor: f }, { kind: 'toilet', x: 20, y: f * 3.6, z: 1.2, floor: f }]) });
function fire() { const group = new THREE.Group(), MAIN = bld('M', 0, 0), ANX = bld('A', 0, -30); return { group, MAIN, ANX, F: buildFireLife({ THREE, group, MAIN, ANX, guard: { x: 7.3, y: 1.35, z: 59.762, ry: 0 } }) }; }

test('소방 보강 개수: 통로유도등(10m 간격) · 경종 · 표시등(소화전마다) · 열감지기(화장실) · 수신기 1', () => {
  const { F, group } = fire();
  assert.deepEqual(F.counts, { guide: 6 * 3 * 2, bell: 6 * 2, lamp: 6 * 2, heat: 3 * 2, receiver: 1 });
  const ims = group.children.filter(c => c.isInstancedMesh);
  assert.equal(ims.length, 5, '종류마다 인스턴스 메시 하나 (드로우콜)');
  for (const m of ims) assert.equal(m.count, { FIRE_guideFrame: 36, FIRE_guide: 36, FIRE_bell: 12, FIRE_lamp: 12, FIRE_heat: 6 }[m.name], m.name);
});

test('밀착: 경종 · 표시등 등판 = 벽면(zN), 통로유도등 = 바닥면, 열감지기 윗면 = 천장면, 수신기 등판 = 벽면', () => {
  const { F, group } = fire(), bb = new THREE.Box3(), m4 = new THREE.Matrix4();
  const boxOf = (m, i) => { m.getMatrixAt(i, m4); m.geometry.computeBoundingBox(); return bb.copy(m.geometry.boundingBox).applyMatrix4(m4); };
  const by = n => group.children.find(c => c.name === n);
  for (const n of ['FIRE_bell', 'FIRE_lamp']) { const m = by(n); for (let i = 0; i < m.count; i++) { const b = boxOf(m, i), zw = F.items[n === 'FIRE_bell' ? 'bell' : 'lamp'][i].p[2]; assert.ok(Math.abs(b.min.z - zw) < .002, `${n} ${b.min.z} vs ${zw}`); assert.ok(b.max.z - zw < .06); } }
  { const m = by('FIRE_guideFrame'); for (let i = 0; i < m.count; i++) { const b = boxOf(m, i), y0 = F.items.guide[i].f * 3.6; assert.ok(Math.abs(b.min.y - y0) < .002 && b.max.y - y0 < .005); } }
  { const m = by('FIRE_heat'); for (let i = 0; i < m.count; i++) { const b = boxOf(m, i), yc = F.items.heat[i].f * 3.6 + 2.9; assert.ok(Math.abs(b.max.y - yc) < .002); } }
  { const r = F.receiver; r.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(r); assert.ok(Math.abs(b.min.z - 59.762) < .002); }
});

test('비상 회로 표시: 유도등이 꺼지면 통로유도등 발광도 꺼진다', () => {
  const { F } = fire();
  assert.equal(F.setEmergency({ exit: false }), true); assert.equal(F.guideMat.emissiveIntensity, 0);
  assert.equal(F.setEmergency({ exit: false }), false);
  F.setEmergency({ exit: true }); assert.ok(F.guideMat.emissiveIntensity > 0);
});

test('배선 연결 (정적): electrical.js 가 배전 모델 · 비상 회로 · CCTV/경비실 차단기를 쓰고, game.js 가 따른다', async () => {
  const e = await readFile(new URL('../electrical.js', import.meta.url), 'utf8'), g = await readFile(new URL('../game.js', import.meta.url), 'utf8'), r = await readFile(new URL('../rebuildGame.js', import.meta.url), 'utf8'), mb = await readFile(new URL('../rebuild/mainBuilding.js', import.meta.url), 'utf8');
  assert.match(e, /createPowerGrid\(\)/); assert.match(e, /kind: 'emergency'/); assert.match(e, /brk\('ext', 'cctv'/); assert.match(e, /RBG\.setEmergency/);
  assert.match(g, /function cctvPowered\(\)[^\n]*ELEC\?\.cctvLive/); assert.match(g, /ELEC\?\.guardLive/);
  assert.match(r, /R\.setEmergency = /); assert.match(mb, /G\('emergLamp', g\)/, '비상조명등 렌즈는 일반 형광등 재질과 분리');
});
