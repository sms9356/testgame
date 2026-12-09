// 새 CCTV 세트: 카메라 수 · 위치 종류 · 전원 연동(LED) — 건물은 배치만 흉내 낸 가짜 (toWorld · layout · spec)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
import { buildCctvSet } from '../rebuild/cctvSet.js';
import { createCampusCctvLive } from '../campusCctvLive.js';

const bld = (name, ox, oz, stairs) => ({ name, spec: { floors: 3, FH: 3.6, CEIL: 2.9 }, toWorld: (x, z) => [ox + x, oz + z],
  layout: { L: 60, zN: -4, zS: 8, rooms: [{ kind: 'core', x1: -3, x2: 3 }, ...stairs.map(x => ({ kind: 'stair', x1: x - 2, x2: x + 2 }))] } });
function make() {
  const group = new THREE.Group(), MAIN = bld('REBUILD_MAIN', 0, 0, [-25, 25]), ANX = bld('REBUILD_ANNEX', -3, -20, [-25]);
  return { group, set: buildCctvSet({ THREE, group, MAIN, ANX, BRX: 0, BRZ1: -12, BRZ2: -4, FHB: 3.6 }) };
}

test('카메라 수 · 종류: 복도 끝 · 계단실 · 현관 둘 · 구름다리 · 정문 둘 · 주차장', () => {
  const { group, set } = make(), f = set.feeds, has = re => f.filter(x => re.test(x.label)).length;
  // 복도 끝 2 × 3층 × 2동 = 12, 계단실 (2+1) × 3층 = 9, 현관 2, 구름다리 1, 정문 2, 주차장 1
  assert.equal(f.length, 12 + 9 + 2 + 1 + 2 + 1);
  assert.equal(has(/복도 .*끝/), 12); assert.equal(has(/계단실/), 9); assert.equal(has(/현관/), 2); assert.equal(has(/정문/), 2); assert.equal(has(/주차장/), 1);
  assert.equal(new Set(f.map(x => x.id)).size, f.length, 'id 중복 없음');
  assert.equal(set.leds.length, f.length, '카메라마다 LED 하나');
  assert.equal(group.children.length, f.length, '카메라 모형도 하나씩');
  for (const x of f) { assert.equal(x.position.length, 3); assert.equal(x.target.length, 3); }
});

test('기둥형 카메라는 땅(0)에서 서 있다 — 떠 있지 않음', () => {
  const { group } = make();
  for (const g of group.children.filter(c => c.name === 'CCTV_POLE')) { const bb = new THREE.Box3().setFromObject(g); assert.ok(Math.abs(bb.min.y) < .01, g.name); }
});

test('전원 연동: 끄면 LED 가 모두 꺼지고, 다시 켜면 돌아온다', () => {
  const { set } = make(), on = set.leds[0].material;
  assert.equal(set.setPower(false), true); assert.ok(set.leds.every(l => l.material !== on)); assert.equal(set.powered, false);
  assert.equal(set.setPower(false), false, '같은 상태면 아무것도 안 함');
  set.setPower(true); assert.ok(set.leds.every(l => l.material === on));
});

function fakeRenderer() {
  const st = { renders: 0, clears: 0, target: null };
  return { st, r: { xr: { enabled: false }, shadowMap: { autoUpdate: true }, autoClear: true, getRenderTarget: () => st.target, setRenderTarget: t => { st.target = t; }, getViewport: v => v, getScissor: v => v, getScissorTest: () => false,
    setViewport() {}, setScissor() {}, setScissorTest() {}, clear: () => { st.clears++; }, render: () => { st.renders++; } } };
}
test('경비실 모니터: 멀면 렌더하지 않고, 가까우면 한 프레임에 한 채널 · 전원이 끊기면 화면을 검게', () => {
  const { st, r } = fakeRenderer(), feeds = [0, 1, 2].map(i => ({ id: 'c' + i, label: 'c' + i, floor: 0, position: [i, 2, 0], target: [0, 0, 0] }));
  const api = createCampusCctvLive({ renderer: r, scene: new THREE.Scene(), feeds, getPowered: () => true });
  for (let i = 0; i < 30; i++) api.tick(.2, { powered: true, near: false }); assert.equal(st.renders, 0, '멀면 0');
  api.tick(.2, { powered: true, near: true }); assert.equal(st.renders, 1, '한 번에 한 채널');
  const c0 = st.clears; api.tick(.2, { powered: false, near: true }); assert.equal(st.renders, 1); assert.ok(st.clears >= c0 + 3, '세 화면 검게');
  api.tick(.2, { powered: true, near: true }); assert.equal(st.renders, 2);
  assert.deepEqual(api.diagnostics.targetSize, [256, 192]);
});
