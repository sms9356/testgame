import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// 경비실 3D 장비 · 가구 (guardKit.js · assets/models/guard) + 생활 상호작용 (guardLife.js)
const noop = () => {}, g2 = new Proxy({}, { get: (t, k) => (k in t ? t[k] : /Gradient/.test(String(k)) ? () => ({ addColorStop: noop }) : noop), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document ??= { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => g2, addEventListener: noop }), createElementNS: () => ({ style: {}, addEventListener: noop }) };
globalThis.location ??= { search: '', href: 'http://localhost/' }; globalThis.localStorage ??= { getItem: () => null, setItem: noop };
const THREE = await import('../vendor/three.module.js'), KIT = await import('../guardKit.js'), LIFE = await import('../guardLife.js'), { MODEL_BOUNDS } = await import('../modelBounds.js'), { SITE } = await import('../guardPlan.js');
const bb = m => { const b = MODEL_BOUNDS[m.name], k = m.v || [m.s || 1, m.s || 1, m.s || 1], c = Math.cos(m.ry), s = Math.sin(m.ry), xs = [], zs = []; for (const x of [b[0] * k[0], b[3] * k[0]]) for (const z of [b[2] * k[2], b[5] * k[2]]) { xs.push(m.x + x * c + z * s); zs.push(m.z + z * c - x * s); } return { n: m.name.replace(/^.*SM_/, ''), x1: Math.min(...xs), x2: Math.max(...xs), y1: m.y + b[1] * k[1], y2: m.y + b[4] * k[1], z1: Math.min(...zs), z2: Math.max(...zs) }; };

test('배치: 모델 파일 · 크기표 · 출처가 있고, 방 밖으로 나가거나 벽을 뚫지 않는다', async () => {
  const cr = JSON.parse(await readFile(new URL('../assets/models/guard/credits.json', import.meta.url), 'utf8')), bad = [];
  for (const m of KIT.GUARD_KIT) { assert.ok(MODEL_BOUNDS[m.name], m.name); if (m.name.startsWith('guard/')) { assert.ok(cr.assets.includes(m.name.slice(6)), m.name); await readFile(new URL(`../assets/models/${m.name}.glb`, import.meta.url)); }
    const q = bb(m), ins = q.x1 > SITE.x1 - .03 && q.x2 < SITE.x2 + .03 && q.z1 > SITE.z1 - .03 && q.z2 < SITE.z2 + .03 && q.y1 > -.01 && q.y2 < 2.8; if (m.zone !== 'ext' && !ins) bad.push(q); }
  assert.deepEqual(bad, []); assert.ok(KIT.GUARD_KIT.length > 70);
});
test('배치: 가구끼리 파고들지 않는다', () => {
  const Q = KIT.GUARD_KIT.map(bb), ok = /RKB .*RKD|GLKO .*GLKD|MFB .*MFD|WFAN .*WFANB|GSWB .*BLND|RACK|KCAB|PIN|PEX|DOR[WK]|GRIL|UNIF|GLKD|CHAIR .*(GDSK|CONS)|(GDSK|CONS) .*CHAIR|SASH|BLND/, bad = [];
  for (let i = 0; i < Q.length; i++) for (let j = i + 1; j < Q.length; j++) { const a = Q[i], b = Q[j], d = Math.min(a.x2 - b.x1, b.x2 - a.x1, a.z2 - b.z1, b.z2 - a.z1, a.y2 - b.y1, b.y2 - a.y1); if (d > .025 && !ok.test(a.n + ' ' + b.n) && !ok.test(b.n + ' ' + a.n)) bad.push(`${a.n} × ${b.n} ${d.toFixed(3)}`); }
  assert.deepEqual(bad, []);
});
test('글: 네 언어가 모두 있다', () => { for (const [k, v] of [...Object.entries(LIFE.TXT), ...Object.entries(LIFE.MSG)]) for (const a of Array.isArray(v[0]) ? v : [v]) { assert.equal(a.length, 4, k); assert.ok(a.every(s => s.length > 1), k); assert.match(a[0], /[가-힣]/); assert.doesNotMatch(a[1], /[가-힣]/); } });

function stage({ power = true } = {}) {
  const scene = new THREE.Scene(), group = new THREE.Group(), sw = { OUT: true, SW2: true, SW3: true }, world = { props: [], guardAnnex: { k3: true, group, sw, toggle: k => (sw[k] = !sw[k]) } }, S = { power, snd: [] }, q = [], P = { fear: .5, x: 8, z: 64, floor: 0 }; let now = 1000; scene.add(group);
  for (const m of KIT.GUARD_KIT) { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(.1, .1, .1), new THREE.MeshBasicMaterial(), 1); im.name = 'RBM_' + m.name; im.setMatrixAt(0, new THREE.Matrix4().makeRotationY(m.ry || 0).setPosition(m.x, m.y, m.z)); group.add(im); }
  const api = LIFE.installGuardLife({ THREE, scene, world, sfx: new Proxy({}, { get: (t, k) => () => S.snd.push(k) }), P, power: () => S.power, lang: () => 'ko', raf: f => q.push(f), every: null, channel: () => '정문', cloneModel: async n => { const g = new THREE.Group(); g.name = n; return g; } });
  const play = async sec => { await new Promise(r => setTimeout(r, 0)); for (let t = 0; t < sec; t += .033) { now += 33; for (const f of q.splice(0)) f(now); } };
  return { scene, group, world, S, P, api, q, play, of: k => world.props.find(p => p.life === k) };
}
test('상호작용: 옛 모습(저사양)에서는 생기지 않고, 켜지면 종류마다 하나씩', () => {
  assert.equal(LIFE.installGuardLife({ THREE, scene: new THREE.Scene(), world: { props: [], guardAnnex: { k3: false } } }), null);
  const s = stage(); assert.equal(s.api.count, 32); assert.equal(new Set(s.world.props.map(p => p.life)).size, 32); assert.ok(s.world.props.every(p => p.kind === 'look' && p.rbY == null && p._rb && p.label.length > 2));
});
test('문 · 창 · 캐비닛: 열리면 닫힌 모델을 감추고 움직이며, 다시 누르면 닫힌다', async () => {
  const s = stage(), cases = [['rack', 'guard/SM_GRD_RKD', o => o.rotation.y, -1.85], ['fridge', 'guard/SM_GRD_MFD', o => o.rotation.y, -1.65], ['win', 'guard/SM_GRD_SASH', o => o.position.x, -.90], ['cab', 'staff/SM_STF_CABR', o => o.rotation.y, 1.6]];
  for (const [k, n, f, v] of cases) { const p = s.of(k), l0 = p.label; assert.ok(p.fn(p).length > 8, k); assert.notEqual(p.label, l0); await s.play(3); const o = s.scene.getObjectByName(n); assert.ok(Math.abs(f(o) - v) < .02, `${k} ${f(o)}`); p.fn(p); await s.play(3); assert.ok(Math.abs(f(o)) < .02, k); assert.equal(p.label, l0); }
  const im = s.group.children.find(o => o.name.endsWith('GRD_RKD')); assert.equal(im.instanceMatrix.array[0], 0); assert.ok(Math.abs(im.instanceMatrix.array[12] - KIT.kit('RKD').x) < .001);
  s.api.locker(); await s.play(3); assert.ok(Math.abs(s.scene.getObjectByName('guard/SM_GRD_GLKD').rotation.y + 1.05) < .02);
});
test('전기: 정전이면 스탠드 · 난로 · 선풍기 · 라디오가 켜지지 않고, 켜져 있던 것은 꺼진다', async () => {
  const d = stage({ power: false }); for (const k of ['lamp', 'heat', 'fan', 'radio', 'tv']) { const p = d.of(k), l = p.label; assert.ok(p.fn(p)); assert.equal(p.label, l, k); } assert.equal(d.q.length, 0);
  const s = stage(); for (const k of ['lamp', 'heat', 'fan', 'radio', 'tv', 'alrm']) s.of(k).fn(s.of(k)); await s.play(2); const b = s.scene.getObjectByName('guard/SM_GRD_WFANB'); assert.ok(Math.abs(b.rotation.z) > 5); assert.ok(s.q.length > 0);
  s.S.power = false; await s.play(12); assert.equal(s.q.length, 0, '멈추면 반복도 멈춘다'); assert.equal(s.of('lamp').label, '책상 스탠드 켜기'); assert.equal(s.of('heat').label, '전기 난로 켜기');
});
test('마음: 침대 · 난로는 조금 가라앉히고(쿨타임), 확성기는 놀라게 한다', () => {
  const s = stage(), c = s.of('cot'); c.fn(c); assert.ok(Math.abs(s.P.fear - .38) < 1e-6); c.fn(c); assert.ok(Math.abs(s.P.fear - .38) < 1e-6); const h = s.of('heat'); h.fn(h); assert.ok(s.P.fear < .33); const m = s.of('mega'); const f = s.P.fear; m.fn(m); assert.ok(s.P.fear > f);
});
test('새 상호작용: 누를 때마다 글이 나오고 눈에 보이게 움직인다', async () => {
  const s = stage(), hit = k => { const p = s.of(k); assert.ok(p, k); const r = p.fn(p); assert.ok(r.length > 4, k); return p; }, at = n => s.scene.getObjectByName(n);
  hit('blind'); await s.play(3); assert.ok(Math.abs(at('guard/SM_GRD_BLND').scale.y - 1.88) < .02); hit('blind'); await s.play(3); assert.ok(at('guard/SM_GRD_BLND').scale.y < 1.05);
  hit('spin'); await s.play(.6); assert.ok(at('staff/SM_STF_CHAIR').rotation.y > 1); hit('bell'); await s.play(.12); assert.ok(Math.abs(at('guard/SM_GRD_BICY').rotation.x) > .005); hit('slpr'); await s.play(2); hit('cot'); await s.play(.8); assert.ok(at('guard/SM_GRD_BEDD').scale.y < .8); hit('keys'); await s.play(.15); assert.ok(Math.abs(at('guard/SM_GRD_KPNL').rotation.z) > .005);
  for (const [k, g] of [['tap', 'tap'], ['post', 'post'], ['chan', 'chan'], ['air', 'air'], ['flask', 'flask']]) { hit(k); await s.play(.3); assert.ok(at('LIFE_' + g).children.length > 0, k); } assert.match(s.of('chan').fn(s.of('chan')), /정문$/);
  for (const [k, w] of [['out', 'OUT'], ['sw2', 'SW2'], ['sw3', 'SW3']]) { const l = s.of(k).label; hit(k); assert.equal(s.world.guardAnnex.sw[w], false); assert.notEqual(s.of(k).label, l); hit(k); assert.equal(s.world.guardAnnex.sw[w], true); }
  await s.play(95); assert.equal(s.q.length, 0, '다 멎으면 반복도 멈춘다');
});
