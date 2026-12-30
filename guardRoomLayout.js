// 경비실 자리 (예전 이름 그대로) — 숫자는 모두 설계 자료 guardPlan.js 한 곳에서 온다 (v576 에 한 동짜리로 새로 지었다)
import { SITE, D, DOOR, PAVE, ANCHORS, SEAT, STAND } from './guardPlan.js?v=577';
const at = (id, o = {}) => Object.freeze({ x: ANCHORS[id].x, z: ANCHORS[id].z, y: ANCHORS[id].y, ...o });
// originX · originZ = 남서쪽 바깥 모서리 (z 는 남쪽 끝), 건물은 거기서 +x · -z 로 뻗는다. doorX · doorZ = 출입문 가운데
export const GUARD_LAYOUT = Object.freeze({
  cx: SITE.cx, cz: SITE.cz, width: SITE.W, depth: SITE.D, height: D.CEIL, floorY: D.FL, originX: SITE.x1, originZ: SITE.z2, doorX: DOOR.x, doorZ: DOOR.z,
  cctv: at('guardcctv'), log: at('guardlog'), lightSwitch: at('guardlight', { z: 66.70 }), gateSwitch: at('guard_gate_switch', { z: 66.70 }), npc: Object.freeze({ x: SEAT.x, z: SEAT.z }), seat: SEAT, stand: STAND,
});
// 광장 끝에서 문 앞까지 잇는 포장
export const GUARD_SPUR = PAVE;
