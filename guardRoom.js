// 경비실 조종기: 출입문 여닫이 · 창구 책상 모니터(실시간 화면) · 보이기. 건물 · 가구 · 등불은 guardAnnex.js 가 세운다
import * as THREE from './vendor/three.module.js';
import { cctvScreenMaterial } from './campusCctvLive.js?v=576';
import { DOOR, D, leafRect, doorSweep, kitOf } from './guardPlan.js?v=576';

/** ready 는 성공해도 실패해도 이 조종기로 풀린다 (status · error 로 가린다)
 *  guardRoom = { layout, doorPivot, doorCollider, state } (world.js) · guardAnnex = buildGuardAnnex 의 반환값 */
export function installGuardRoom({ camera = null, guardRoom, guardAnnex = null, cctvTexture = null }) {
  if (!guardRoom?.doorCollider) throw new Error('guardRoom.doorCollider is required');
  const state = { cctvOn: false, lightOn: false, doorOpen: false }, refs = { doorPivot: guardRoom.doorPivot || guardAnnex?.doorPivot || null, screen: null, screens: [], leaf: null }, col = guardRoom.doorCollider, eye = new THREE.Vector3();
  let status = 'loading', error = null, angle = 0, dirty = true, liveScreenMaterials = [];
  const screenOff = new THREE.MeshBasicMaterial({ color: 0x06080a }), screenOn = new THREE.MeshBasicMaterial({ map: cctvTexture, color: 0xffffff, toneMapped: false });
  // 창구 책상 모니터 화면 (모형 LCD 의 화면 자리 · 7도 뒤로 기운다)
  { const k = kitOf('lcd'), g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(.377, .287), screenOff); g.position.set(k.x, k.y + D.FL, k.z); g.rotation.y = k.ry; m.position.set(0, .2540, .0096); m.rotation.x = -.07; m.name = 'GUARDROOM_CCTV_SCREEN'; g.name = 'GUARDROOM_LCD'; g.add(m);
    for (const o of [g, m]) Object.assign(o.userData, { dynamic: true, noBatch: true, rbKeep: true, facNew: true, relaid: true }); (guardAnnex?.zones?.office || guardAnnex?.group || g).add?.(guardAnnex ? g : new THREE.Group()); refs.screen = m; refs.screens = [m]; }
  // 사람(반지름 .32)이 멈춘 문짝 상자와 겹쳐 서 있는지
  const touches = p => !!p && p.floor === 0 && Math.hypot(p.x - Math.max(col.x1, Math.min(p.x, col.x2)), p.z - Math.max(col.z1, Math.min(p.z, col.z2))) < .33;
  const settle = () => { Object.assign(col, leafRect(state.doorOpen)); refs.leaf = { ...leafRect(state.doorOpen) }; };
  const controller = {
    ready: null, guardRoom, refs,
    get status() { return status; }, get error() { return error; }, get angle() { return angle; }, get closing() { return !state.doorOpen && angle > 0; },
    // 닫히는 문짝이 쓸고 갈 자리에 사람이 있으면 닫지 않는다
    canClose(p) { return !p || (p.floor ?? 0) !== 0 || !doorSweep(p.x, p.z, .12); },
    setLiveTextures(textures = []) { liveScreenMaterials.forEach(m => m.dispose()); liveScreenMaterials = textures.slice(0, 3).map(map => cctvScreenMaterial(map, { color: 0xe2ffe8 })); controller.applyState(state); },
    applyState(v = {}) {
      for (const k of Object.keys(state)) if (v[k] !== undefined) { if (k === 'doorOpen' && state[k] !== !!v[k]) dirty = true; state[k] = !!v[k]; }
      refs.screens.forEach((m, i) => { m.material = state.cctvOn ? (liveScreenMaterials[i] || (cctvTexture ? screenOn : screenOff)) : screenOff; });
      guardAnnex?.setCctv?.(state.cctvOn); return controller;
    },
    tick(dt = 0, player = null) {
      const to = state.doorOpen ? DOOR.openDir : 0, was = angle;
      angle += (to - angle) * Math.min(1, Math.max(0, Number.isFinite(dt) ? dt : 0) * 7); if (Math.abs(to - angle) < 1e-4) angle = to;   // 큰 dt 는 바로 끝까지, 넘치지 않게
      if (refs.doorPivot && (angle !== was || dirty)) refs.doorPivot.rotation.y = angle;
      if (dirty) { settle(); dirty = false; }
      // 여닫는 도중에는 부딪히지 않게 두고, 다 멈춘 뒤에도 사람이 겹쳐 서 있으면 비켜설 때까지 기다렸다가 막는다 (예전: 문 앞 사람을 1m 가까이 튕겨 냈다)
      col.off = Math.abs(to - angle) > .02 || (!!col.off && touches(player));
      if (guardAnnex?.tick) { const c = camera?.getWorldPosition ? camera.getWorldPosition(eye) : player && { x: player.x, y: 1.6, z: player.z }; if (c) guardAnnex.tick(c.x, c.z, c.y); }
    },
  };
  controller.applyState(guardRoom.state || {}); settle(); dirty = true;
  controller.ready = Promise.resolve(guardAnnex?.ready).then(() => { status = 'ready'; return controller; }, e => { status = 'error'; error = e; return controller; });
  return controller;
}
