// 용량: 화면에 남지 않는 자리(영구히 숨긴 옛 층 · 새 본관 · 별관이 선 옛 건물 자리)에만 놓인 모형은 받지 않는다 (game.js loadModels)
//   학교 전체를 앞뒤로 지어 그려지는 메시 7325개가 모두 같은 것을 확인했다 — docs/TRAFFIC_2008.md. 여기서는 고르는 규칙만 본다
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import * as THREE from '../vendor/three.module.js';
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r/g, ''), G = read('game.js'), at = G.indexOf('function loadModels() {'), SRC = G.slice(at, G.indexOf('\n}\n', at) + 2);
// loadModels 를 그대로 돌리고, 받으려 한 모형 이름을 모은다 (받기는 모두 실패한 것으로 친다)
function asked(MODELS, old = [1, 2, 3, 8, 9, 10]) {
  const got = [], floors = [...Array(11).keys()].map(f => ({ f, interior: new THREE.Group() })), RBG = old && { oldFloors: new Set(old.map(f => floors[f])), inside: (x, z) => Math.abs(x) < 51 && z > -34 && z < 10.9 }, window = {};
  const env = { THREE, RBG, floors, window, world: { MODELS, modelAudit: { duplicatesRemoved: 0 } }, removeDuplicateModels: () => 0, GLTFLoader: class { load(u, ok, p, no) { got.push(u); no(new Error('시험')); } }, loadShared: (l, ...a) => l.load(...a), h133File: n => n, console: { warn() {} }, setTimeout() {}, itemUnbury() {}, performance, P2: true };
  new Function(...Object.keys(env), SRC + '\nloadModels();')(...Object.values(env)); assert.ok(window.__modelsDone != null, '다 받은 신호가 없다'); return got.map(u => u.replace(/^.*\/([^/]+)\.\w+$/, '$1')).sort();
}
const m = (model, f, x = 0, z = 0, y = 0) => ({ model, f, x, y, z });

test('숨긴 옛 층 · 옛 건물 자리에만 놓인 모형은 청하지 않는다', () => {
  assert.deepEqual(asked([m('th102/TH-014', 8), m('sf_vending', 1), m('sf_vending', 2, 200, 200), m('wheelchair_01', 0, 5, 5), m('sf_bulkhead_lamp', 'out', -40, 3, 2)]), []);
});
test('한 곳이라도 남는 모형은 예전처럼 받는다: 바깥 · 지하 대피소 · 옛 건물 자리 밖의 0층', () => {
  assert.deepEqual(asked([m('sf_park_bench', 'out', 60, 40), m('metal_trash_can', 1), m('metal_trash_can', 'out', 0, 30), m('sf_sofa', 0, 80, -22), m('h133/BSM-004', 4), m('ceiling_fan', 2)]), ['BSM-004', 'metal_trash_can', 'sf_park_bench', 'sf_sofa']);
  assert.deepEqual(asked([m('sf_fuse_box', 'out', 0, 0, -3)]), ['sf_fuse_box'], '땅속에 놓인 것은 걷어 내지 않는다');
});
test('새 건물이 없으면 모두 받는다', () => { assert.deepEqual(asked([m('sf_vending', 1), m('wheelchair_01', 0, 5, 5)], null), ['sf_vending', 'wheelchair_01']); });
test('고르는 규칙은 rebuildGame.js 가 걷어 내는 규칙과 같다', () => {
  const R = read('rebuildGame.js'); assert.match(R, /if \(inOld\(p\.x, p\.z\) && p\.y > -\.5\) \{ arr\.fill\(0, k, k \+ 16\)/); assert.match(R, /inside\(x, z\) \{ return inOld\(x, z\); \}/);
  assert.match(R, /oldFloors: new Set\(OLD_FLOORS\)/); assert.match(R, /OLD_FLOORS\.forEach\(F => \{ if \(F\.interior\.visible\) F\.interior\.visible = false;/); assert.match(SRC, /RBG\.inside\(m\.x, m\.z\) && \(m\.y \|\| 0\) > -\.5/);
});
