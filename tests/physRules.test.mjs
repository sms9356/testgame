// 구르는 물건 고르기 (v574): 규칙의 모형 이름이 진짜로 있나 · 전시품 · 동상 · 열쇠 · 이야기 물건은 고르지 않나 · 시설 물건이 제 건물 안에 놓이나
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { liveSchool, facFloor, imp, pause, THREE, PROJ } from '../tools/interact/world.mjs';
const [{ RULES }, { RULES3 }, { KIT_RULES, PER }, { BOUNDS, GUARD_LOOSE, createPhysHook, kitLists, propLists }, { GUARD_KIT }, { createColIndex }, { mergeGeometries }] = await Promise.all(['physProps.js', 'physRules.js', 'physKit.js', 'physHook.js', 'guardKit.js', 'colliders.js', 'vendor/addons/utils/BufferGeometryUtils.js'].map(f => imp(f)));
const NAMES = Object.keys({ ...RULES, ...RULES3 }), has = n => ['.glb', `/${n}.glb`, `/${n}_1k.gltf`, `/${n}_2k.gltf`, '.gltf', ''].some(e => fs.existsSync(PROJ + 'assets/models/' + n + e)) || fs.existsSync(PROJ + `assets/models/sf/${n}.glb`);

test('규칙에 적힌 모형은 파일과 크기표에 모두 있다', () => { for (const n of NAMES) { assert.ok(has(n), '파일 없음 ' + n); assert.ok(BOUNDS[n], '크기 모름 ' + n); } });
test('새 건물 · 야외의 전시품 · 동상 · 열쇠 · 관측 장비 · 경비실 장비는 규칙에 없다', () => {
  const FIX = /SM_OUT_|_(VIT[A-E]|HCSA|LEDG|TCAP|TCPD|MODL|ORGN|STOL|ODSK2?|UNIF|UPLT|GBKS|OBRD|TROF|TLIN|PFRM|STOV|SCOP|SCPM|SCPT|PLTB|PROJ|CELG|GLOB|HPL[A-D]|TPIR|DOM[BRS]|DCBX|RLMP|SBRD|CFRM|MFLM|MFLC|CCAT|CCAD|GATE)$|SM_GRD_(?!CONE$|SLPR$)/;
  for (const n of NAMES) assert.ok(!FIX.test(n), '움직이면 안 되는 것 ' + n);
  const loose = GUARD_KIT.filter(m => GUARD_LOOSE.includes(m.id)); assert.equal(loose.length, 2); for (const m of loose) { assert.equal(m.zone, 'ext'); assert.match(m.name, /CONE$/); }
  for (const k of Object.keys(PER)) if (/^(hist|astro)\./.test(k)) assert.match(k, /^(hist\.(sto|ofc)|astro\.(eqp|ctl))$/);   // 전시실 · 로비에는 놓지 않는다
});

// 진짜 학교 + 진짜 엔진: 게임과 같은 순서로 놓는다
const at = new Proxy({}, { get: () => () => {} }); let G = null;
// 설치 뒤 90초까지 도는 확인 타이머가 시험 프로그램을 붙잡지 않게 한다
const later = globalThis.setTimeout; globalThis.setTimeout = (f, t, ...a) => { const h = later(f, t, ...a); if (t >= 8000 && h.unref) h.unref(); return h; };
async function school() { if (G) return G; const W = await liveSchool({}); await pause(200); globalThis.window ||= globalThis; window.__furn = 0; window.dispatchEvent ||= () => true; window.__facModels = null; const { P, RBG, world, floors, scene } = W;
  const H = createPhysHook({ THREE, merge: mergeGeometries, bytes: fs.readFileSync(PROJ + 'vendor/rapier/rapier_wasm3d_bg.wasm'), P, rbg: () => RBG, world, scene, floors, index: createColIndex({ movers: F => (F.f === 0 ? world.facDoors : null) }), floorAt: facFloor, sfx: at, at: () => at, lure() {}, dust() {}, shake() {}, cap: () => 32, low: () => false, calm: () => false, key: () => 'G', store: { x1: 58.95, x2: 68.05, z1: 14.85, z2: 21.15, y: .15 } }); P.x = 200; P.z = 200; await H.install(); const X = H.props, kits = kitLists(world); return (G = { ...W, H, X, kits, lists: propLists(RBG, world, kits), live: X.B.filter(b => b && !b.deb) }); }
test('시설에 놓은 물건은 그 건물 안에 있다 (체육관 공이 본관에 놓이던 것) · 시설마다 하나 이상', async () => { const { live, kits } = await school(), seen = {};
  for (const b of live) { const m = /^kit:(gym|cafe|union|aud|pool|library|hist|astro|b1)\./.exec(b.id); if (!m) continue; seen[m[1]] = (seen[m[1]] || 0) + 1; const k = kits.find(q => q.key.toLowerCase().endsWith('_' + m[1])), M = await imp(m[1] + 'Plan.js'), w = (M.D && M.D.W) || M.SITE.W, d = (M.D && M.D.D) || M.SITE.D, x = b.home[0] - k.T.ox - k.Z.cx, z = b.home[2] - k.T.oz - k.Z.cz; assert.ok(Math.abs(x) < w / 2 && Math.abs(z) < d / 2, `${b.id} 가 건물 밖 (${b.home.slice(0, 3).map(v => v.toFixed(1))})`); }
  for (const b of live) if (b.id.startsWith('kit:store.')) { seen.store = 1; assert.ok(b.home[1] > .15 && b.home[0] > 58.9 && b.home[0] < 68.1); }
  for (const k of ['gym', 'cafe', 'union', 'aud', 'pool', 'library', 'hist', 'astro', 'b1', 'store']) assert.ok(seen[k], k + ' 에 물건이 없다'); });
test('만지고 조사하는 가구(꼬리표)는 고르지 않는다: 시설 · 경비실 · 본관', async () => { const { live, lists } = await school(); let n = 0, tags = 0;
  for (const L of lists) { const T = L.T || { ox: 0, oz: 0, s: 1 }; for (const m of L.list) { if (!m.t && !m.so) continue; tags++; if ({ ...RULES, ...RULES3 }[m.name]?.tag) continue; const x = T.ox + m.x * T.s, z = T.oz + m.z * T.s, y = (m.y || 0) + (L.dy || 0); assert.ok(!live.some(b => b.name === m.name && b.f === L.f && Math.hypot(b.x - x, b.z - z) < .01 && Math.abs(b.y - y) < .01), '고른 것 ' + m.name + ' ' + m.t); n++; } }
  assert.ok(tags > 900, '꼬리표 ' + tags); for (const k of ['FAC_hist', 'FAC_astro', 'FAC_library']) assert.ok(lists.find(l => l.key === 'fac:' + k).list.some(m => m.t), k + ' 꼬리표가 전해지지 않았다');
  const g = live.filter(b => b.id.startsWith('guard:')); assert.ok(g.length >= 1 && g.every(b => /CONE$/.test(b.name))); });
test('조사 지점 · 단서를 막지 않는다: 새로 놓은 물건은 모든 조사 지점에서 30cm 넘게 떨어져 있다', async () => { const { live, world, floors } = await school(); for (const b of live) { if (!b.kit || b.hung) continue; for (const q of world.items || []) if (!q.taken && q.pos && q.floor === b.f) assert.ok(Math.hypot(q.pos.x - b.home[0], q.pos.z - b.home[2]) > .3 || Math.abs(q.pos.y - b.home[1]) > 1.6, b.id + ' 가 단서 곁'); } });
test('하나씩 깨워도 제자리에 있다 (바닥에 잠기거나 떠 있지 않다)', async () => { const { X, live, P } = await school(), bad = [], [part, parts] = (process.env.PART || '0/1').split('/').map(Number); /* 느린 PC: PART=0/3 · 1/3 · 2/3 으로 나눠 돌린다 */ for (const b of live) { if (b.hung || b.quat || b.i % parts !== part) continue; b.parts ||= []; P.floor = b.f; X.wake(b); for (let i = 0; i < 60; i++) X.tick(1 / 60); const k = b.i * 3, p = X.R.p, d = Math.hypot(p[k] - b.home[0], p[k + 1] - b.home[1], p[k + 2] - b.home[2]); if (d > .12 || b.broken) bad.push(b.id + ' ' + d.toFixed(2)); } if (process.env.NETLOG) console.log('자리를 뜬 것', bad.length, '/', live.length, bad.join(' | ')); assert.ok(bad.length <= live.length * .01, bad.join('\n')); });
