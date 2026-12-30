// 경비실 조종기 (guardRoom.js): 출입문 여닫이 · 충돌 · 책상 모니터 화면 — 건물(guardAnnex.js)의 등불 규칙도 함께 본다
import test from 'node:test'; import assert from 'node:assert/strict';
const noop = () => {}, g2 = new Proxy({}, { get: (t, k) => (k in t ? t[k] : /Gradient/.test(String(k)) ? () => ({ addColorStop: noop }) : k === 'measureText' ? () => ({ width: 10 }) : noop), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document ??= { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => g2, addEventListener: noop }), createElementNS: () => ({ style: {}, addEventListener: noop, removeEventListener: noop }) };
globalThis.location ??= { search: '', href: 'http://localhost/' }; globalThis.localStorage ??= { getItem: () => null, setItem: noop };
const THREE = await import('../vendor/three.module.js'), { installGuardRoom } = await import('../guardRoom.js'), { DOOR, leafRect, ANCHORS, SITE, LIGHT_SLOTS } = await import('../guardPlan.js'), near = (a, b, e = 1e-4) => assert.ok(Math.abs(a - b) < e, `${a} != ${b}`);
const rig = (state = {}, annex = null) => { const doorPivot = new THREE.Group(), doorCollider = { ...leafRect(true), off: false, tag: 'keep' }; return { doorPivot, doorCollider, c: installGuardRoom({ guardRoom: { doorPivot, doorCollider, state }, guardAnnex: annex, cctvTexture: new THREE.Texture() }) }; };

test('문: 닫힘 → 바깥으로 90도. 충돌 상자는 같은 물건으로 남고 문짝을 따라간다', async () => {
  const { c, doorPivot, doorCollider: d } = rig(); c.tick(1); near(doorPivot.rotation.y, 0); assert.equal(d.tag, 'keep'); assert.equal(d.off, false); for (const [k, v] of Object.entries(leafRect(false))) near(d[k], v);
  c.applyState({ doorOpen: true }); c.tick(1 / 60); assert.equal(d.off, true, '움직이는 동안은 막지 않는다'); c.tick(1); near(doorPivot.rotation.y, DOOR.openDir); near(Math.abs(DOOR.openDir), Math.PI / 2); assert.equal(d.off, false); for (const [k, v] of Object.entries(leafRect(true))) near(d[k], v); assert.ok(d.z2 > SITE.z2 + .6, '바깥으로 열린다');
  c.applyState({ doorOpen: false }); c.tick(1 / 60); assert.equal(c.closing, true); c.tick(1); near(doorPivot.rotation.y, 0); assert.equal((await c.ready).status, 'ready');
});
test('문: 쓸고 갈 자리에 사람이 있으면 닫지 않는다 (다른 층 · 먼 자리는 상관없다)', () => {
  const { c } = rig({ doorOpen: true }), p = { x: (DOOR.hx + ANCHORS.guarddoor.x) / 2, z: DOOR.hz + .5, floor: 0 }; assert.equal(c.canClose(p), false); assert.equal(c.canClose({ ...p, floor: 1 }), true); assert.equal(c.canClose({ x: 6, z: 64, floor: 0 }), true); assert.equal(c.canClose(null), true);
});
test('책상 모니터: 켜지면 실시간 화면, 꺼지면 검은 유리. 원래 그림은 건드리지 않는다', () => {
  const { c } = rig(), s = c.refs.screen, off = s.material; assert.equal(off.map, null); c.applyState({ cctvOn: true }); assert.ok(s.material.map); const t = new THREE.Texture(), v = t.version; c.setLiveTextures([t, t, t]); assert.notEqual(s.material, off); assert.equal(t.version, v); c.applyState({ cctvOn: false }); assert.equal(s.material, off);
});
test('건물: 등불은 전기 · 스위치 · 자리를 따른다 (진짜 빛은 둘뿐)', async () => {
  const { buildGuardAnnex } = await import('../guardAnnex.js'), warn = console.warn; console.warn = noop; const OUT = new THREE.Group(), props = [], cols = [], A = buildGuardAnnex({ OUT, props, col: (...a) => cols.push(a), load: async () => new THREE.Group() }); await A.ready; console.warn = warn;
  let n = 0; A.group.traverse(o => { if (o.isLight) n++; }); assert.equal(n, 2); assert.equal(n, LIGHT_SLOTS.length); assert.ok(cols.length > 25); assert.deepEqual(props.map(p => p.k).sort(), ['archive', 'cabinet', 'calendar', 'contacts', 'glocker', 'kettle', 'ledger', 'live', 'lost', 'roster']);
  const L = A.lamps, g = L.globe.position; A.tick(0, 66); A.setLights({ on: true, live: true }); assert.deepEqual(A.lit, { office: true, back: true, duty: true, out: true }); assert.ok(L.lights.office.intensity > 3 && L.lights.back.intensity > 3); assert.ok(L.lights.back.position.distanceTo(g) < .3, '밖에서는 둘째 빛이 문 위 등'); assert.ok(L.warm.visible && L.cool.visible);
  A.tick(8, 65); assert.ok(L.lights.back.position.x > 9.8, '안에서는 뒷방'); assert.equal(A.toggle('OUT'), false); assert.equal(L.globeM.emissiveIntensity, 0); assert.equal(L.warm.visible, false); A.toggle('OUT'); A.toggle('SW2'); assert.equal(A.lit.back, false); assert.equal(A.lit.duty, true); A.toggle('SW2');
  A.setLights({ live: false }); assert.deepEqual(A.lit, { office: false, back: false, duty: false, out: false }); for (const l of Object.values(L.lights)) assert.equal(l.intensity, 0); assert.equal(L.warm.visible || L.cool.visible, false); A.tick(0, 66); for (const l of Object.values(L.lights)) assert.equal(l.intensity, 0, '정전 때 밖으로 나가도 꺼진 채');
  A.setLights({ live: true, on: false }); assert.equal(A.lit.office, false); assert.equal(A.lit.out, true); A.setLights({ day: true }); assert.equal(A.lit.out, false); A.setLights({ day: false }); assert.equal(A.lit.out, true);
  A.tick(200, 0); assert.equal(A.zones.office.visible, false); A.tick(8, 65); assert.ok(A.zones.office.visible && A.zones.back.visible); assert.equal(A.screens.length, 4); A.setCctv(false); assert.ok(A.screens.slice(0, 3).every(s => !s.visible)); A.setCctv(true); assert.ok(A.screens.slice(0, 3).every(s => s.visible));
});
