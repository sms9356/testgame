// 경비실 문: 여닫는 도중 문 앞에 선 사람을 튕겨 내지 않는다 (2026-12-27 신고)
import test from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
import { installGuardRoom } from '../guardRoom.js'; import { collide } from '../world.js';
import { DOOR, leafRect } from '../guardPlan.js';
function rig(open) { const door = { ...leafRect(open), off: false }, c = installGuardRoom({ guardRoom: { doorPivot: new THREE.Group(), doorCollider: door, state: { doorOpen: open } } }); return { c, door }; }
test('문이 열리는 동안 문 앞 어디에 서 있어도 한 프레임에 5cm 넘게 밀리지 않는다', () => {
  for (let x = DOOR.hx - 1.4; x < DOOR.hx + .7; x += .1) for (let z = DOOR.hz - .8; z < DOOR.hz + 1.5; z += .1) for (const open of [false, true]) {
    const { c, door } = rig(open), P = { x, z, floor: 0 }; c.tick(1, null); c.tick(1, null);
    collide([door], P, .32); c.applyState({ doorOpen: !open });   // 멈춘 문에서 이미 비켜선 자리에서 시작
    for (let i = 0; i < 150; i++) { c.tick(1 / 60, P); const a = [P.x, P.z]; collide([door], P, .32); const d = Math.hypot(P.x - a[0], P.z - a[1]); assert.ok(d < .05, `${open ? '닫기' : '열기'} (${x.toFixed(1)}, ${z.toFixed(1)}) 에서 ${d.toFixed(2)}m 밀림`); }
  }
});
test('다 여닫힌 문은 비켜서면 다시 막는다', () => {
  for (const open of [false, true]) { const { c, door } = rig(open); c.tick(1); c.tick(1); c.applyState({ doorOpen: !open }); for (let i = 0; i < 200; i++) c.tick(1 / 60, { x: 0, z: 0, floor: 0 }); assert.equal(door.off, false); }
});
