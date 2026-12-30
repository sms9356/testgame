// 학교 곳곳 손대 보기(moreLife.js · moreYard.js): 실제로 지은 학교에 붙여 자리 · 움직임 · 전기 · 저장을 본다 (게임 없이 · 글자 찾기 아님)
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const Q = []; let T = 1000; globalThis.requestAnimationFrame = f => Q.push(f); const step = (n = 1, ms = 33) => { for (let i = 0; i < n; i++) { T += ms; for (const f of Q.splice(0)) f(T); } }, quiet = async () => { const L = globalThis.__more, tick = () => new Promise(r => setImmediate(r)); await tick(); if (L) await Promise.all(L.items.map(s => s.rig)); for (let i = 0; i < 4; i++) await tick(); };
const { liveSchool, THREE, imp, LATE, pause } = await import('../tools/interact/world.mjs'), X = await imp('moreText.js'), ML = await imp('moreLife.js');
const LATER = [], put = LATE.push; LATE.push = (...a) => { LATER.push(...a); return put.apply(LATE, a); };   // 늦은 정리(옮기기 · 옛 터 · 인도)를 뒤에서 한 번 더 부르려고 적어 둔다
const S = await liveSchool({}), { world, RBG, P, FL } = S, L = globalThis.__more, mine = new Set(L ? L.items.flatMap(s => s.props) : []), of = k => L.items.filter(s => s.kind === k);
const mats = s => { const o = s.g || (s.im && s.im[1]); if (!o) return ''; const b = []; o.updateWorldMatrix(true, true); o.traverse(q => { if (q.isMesh) b.push(...q.matrixWorld.elements.map(v => v.toFixed(3)), q.visible ? 1 : 0, q.material.opacity.toFixed(2)); if (q.isInstancedMesh) b.push(...[...q.instanceMatrix.array].map(v => v.toFixed(3))); }); return b.join(); };

test('새로 만질 수 있는 것이 서른 가지가 넘고 학교 여러 곳에 흩어져 있다', () => {
  assert.ok(L, S.warn.slice(-3).join('\n')); assert.ok(L.kinds.length >= 30, `${L.kinds.length}가지: ${L.kinds}`); assert.ok(L.n >= 100, `${L.n}곳`);
  const fl = new Set(L.items.filter(s => s.y0 != null).map(s => (s.b === RBG.MAIN ? '본' : '별') + Math.round(s.y0 / 3.6))); assert.ok(fl.size >= 7, [...fl].join());   // 본관 4층 + 별관 3층
  assert.ok(L.items.filter(s => s.y0 == null).length >= 12, '바깥');
});

test('서서 바라보면 뜬다: 다른 조사 지점에 가리지 않고, 다른 것을 가리지도 않는다', () => {
  const near = (a, b) => (a.rbY == null) === (b.rbY == null) && (a.rbY == null || Math.abs(a.rbY - b.rbY) < 1), open = (x, z, y, r) => y == null ? !world.floors[0].col.some(c => !c.off && !(c.h != null && c.h < .4) && x > c.x1 - r && x < c.x2 + r && z > c.z1 - r && z < c.z2 + r) : !RBG.blocked(x, z, y, r);
  // game.js findInteract 와 같은 셈: 바라보는 쪽 점수가 가장 높은 하나만 뜬다
  const best = (x, z, y, fx, fz) => { let b = null, bs = 0; for (const p of world.props) { if (p.done || (p.after && !p.after.done) || p.floor !== 0 || (p.rbY != null) !== (y != null) || (y != null && Math.abs(p.rbY - y) > 1.6)) continue; const dx = p.x - x, dz = p.z - z, dd = Math.hypot(dx, dz); if (dd > Math.min(p.r || 1.6, 1.7)) continue; const f = (dx * fx + dz * fz) / Math.max(dd, .01); if (!(f > .55 || (dd < .8 && f > .2))) continue; const s = f - dd * .1 + .1 + (p.prio || 0); if (s > bs) { bs = s; b = p; } } return b; };
  const bad = [], hide = []; const spots = p => { const o = []; for (const d of [.55, .75, .95, 1.15]) for (let i = 0; i < 16; i++) { if (d > (p.r || 1.6)) continue; const a = i * Math.PI / 8, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (open(x, z, p.rbY, .26)) o.push([x, z, -Math.cos(a), -Math.sin(a)]); } return o; };
  for (const s of L.items) if (!s.props.some(p => spots(p).some(([x, z, fx, fz]) => best(x, z, p.rbY, fx, fz) === p))) bad.push(s.key);
  for (const q of world.props) { if (mine.has(q) || q.x == null || q.kind === 'switch' || ![...mine].some(p => near(p, q) && Math.hypot(p.x - q.x, p.z - q.z) < 1.3)) continue; const o = spots(q); if (o.length && !q.done && !(q.after && !q.after.done) && o.some(([x, z, fx, fz]) => { const b = best(x, z, q.rbY, fx, fz); return b === q || mine.has(b); }) && !o.some(([x, z, fx, fz]) => best(x, z, q.rbY, fx, fz) === q)) hide.push((q.label || q.kind) + '@' + [q.x, q.z].map(v => v.toFixed(1))); }
  assert.deepEqual(bad, []); assert.deepEqual(hide, []);
});

test('안내 글 · 문구는 네 언어, 쓰지 않는 말이 없고 소리는 audio.js 에 있는 것만', () => {
  const all = []; for (const o of [X.MTXT, X.MMSG, X.BUDDY]) for (const k in o) for (const a of Array.isArray(o[k][0]) ? o[k] : [o[k]]) { assert.equal(a.length, 4, k); a.forEach((t, i) => { assert.ok(t && t.trim(), k); if (i) assert.ok(!/[가-힣]/.test(t), k + ' ' + t); all.push([k, t, i]); }); }
  for (const [k, t, i] of all) { assert.ok(!/1998|10년|해마다|매년|시신|주검|사체|귀신|유령/.test(t), k + ' ' + t); if (i === 1) assert.ok(!/\w*(body|bone)\w*/i.test(t), k + ' ' + t); }
  for (const s of L.items) { assert.equal(typeof s.label(), 'object', s.kind); for (const p of s.props) { assert.ok(p.label && p.label.length > 3, s.kind); assert.ok(Number.isFinite(p.x + p.y + p.z)); } }
  for (const s of L.items) assert.ok(s.once || (s.msg[1] && s.msg[1].length === 4), s.kind + ' 되돌릴 때 문구가 없다');
  const A = fs.readFileSync(new URL('../audio.js', import.meta.url), 'utf8'), src = ['moreLife.js', 'moreYard.js'].map(f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')).join('\n'), names = new Set(); for (const s of L.items) for (const q of s.snd) names.add(q[0]); for (const m of src.matchAll(/snd\('(\w+)'/g)) names.add(m[1]);
  for (const n of names) assert.ok(new RegExp(`^  ${n}\\(`, 'm').test(A), '없는 소리 ' + n);
});

test('누르면 정말 움직이고, 다시 누르면 처음 자리로 돌아온다', async () => {
  const still = [], back = []; for (const k of L.kinds) { const s = of(k)[0]; P.x = s.wx + 2; P.z = s.wz + 2; P.sh = s.y0 ?? 0; const was = s.on; L.press(s); await quiet(); await s.rig; await quiet(); assert.ok(!s.dead, k + ' 부품을 만들지 못했다'); const first = s.once ? null : s.on;
    if (s.p) s.p.forEach((q, i) => assert.ok(q.children.length, `${k} 부품 ${i} 가 비어 있다`)); if (s.p && !['chair', 'step', 'hyd'].includes(k)) assert.ok(s.rest.children.length, k + ' 몸통이 비어 있다');
    const a = mats(s); step(3); const b = mats(s); if (a === b) still.push(k); if (s.once) { step(400); continue; } assert.notEqual(first, was, k); step(260); assert.equal(s.u, s.on ? 1 : 0, k); if (s.keep) { L.press(s); await quiet(); step(260); assert.equal(s.u, was ? 1 : 0, k + ' 되돌리기'); if (s.on !== was) back.push(k); } }
  assert.deepEqual(still, []); assert.deepEqual(back, []);
});

test('전기가 끊기면 켜지지 않고, 켜 둔 것도 멎는다', async () => {
  const E = S.env; for (const k of ['ac', 'hood', 'heat', 'amp']) { const s = of(k)[0]; if (s.on) { L.press(s); await quiet(); step(200); } E.blackout = 1; const m = L.press(s); assert.equal(s.on, false, k); assert.ok(/전기/.test(m), k + ' ' + m); E.blackout = 0; L.press(s); await quiet(); step(80); assert.equal(s.on, true, k); }
  const fan = of('fan')[0]; if (!fan.on) L.press(fan); await quiet(); P.x = fan.wx; P.z = fan.wz; P.sh = fan.y0; step(120); assert.ok(fan.w > .9, '돈다'); E.blackout = 1; step(300); assert.equal(fan.w, 0, '정전이면 멎는다'); assert.equal(fan.on, true, '줄은 당겨 둔 그대로'); E.blackout = 0; step(120); assert.ok(fan.w > .9, '전기가 돌아오면 다시 돈다'); E.power = false; step(300); assert.ok(fan.w > .9, '이야기 속 주전원을 아직 못 살렸어도 전등이 켜져 있으면 선풍기도 돈다'); E.power = true; L.press(fan); await quiet(); step(300); assert.equal(fan.w, 0);
});

test('운동장 마이크는 앰프를 켜고 전기가 있을 때만 소리가 난다', () => {
  const amp = of('amp')[0], F = { id: 'yard_mic', n: 0 }; const mic = world.props.find(p => p.fz && p.fz.id === 'yard_mic'); if (!mic) { assert.ok(amp, '앰프'); return; } void F; const out = []; if (amp.on) L.press(amp); mic.fz.onInteract({ notify: t => out.push(t) }); assert.match(out[0], /앰프가 꺼져/); assert.match(out[0], /10\.13 긴급 조회/);
});

test('움직여 둔 것은 저장에 남고, 새 게임에서는 모두 처음 자리다', async () => {
  for (const s of L.items) if (s.on && s.keep) L.press(s); await quiet(); step(300); assert.equal(FL.more, undefined);
  const pick = ['hyd', 'win', 'board', 'plid', 'chair', 'cal', 'ghd', 'psw'].map(k => of(k)[0]); pick.forEach(s => { P.x = s.wx + (s.kind === 'ghd' ? 1.1 : 0); L.press(s); }); await quiet(); step(200); const saved = JSON.parse(JSON.stringify(FL.more)); assert.equal(Object.keys(saved).length, pick.length);
  delete FL.more; L.sync(); await quiet(); step(5); for (const s of pick) { assert.equal(s.on, false, s.kind); assert.equal(s.u, 0, s.kind); }
  Object.assign(FL, { more: saved }); L.sync(); await quiet(); step(5); for (const s of pick) { assert.equal(s.on, true, s.kind); assert.equal(s.u, 1, s.kind); } assert.equal(world.POND ? world.POND.sw : false, false, '연못 등은 꺼 둔 그대로');
  delete FL.more; L.sync(); await quiet(); step(5); assert.equal(new Set(L.items.map(s => s.key)).size, L.items.length, '열쇠말이 겹치지 않는다');
});

test('온실 문은 닫히면 막히고, 문간에 서 있으면 닫히지 않는다', async () => {
  const s = of('ghd')[0]; P.x = -12.72; P.z = -41; assert.match(L.press(s), /문간/); assert.equal(s.on, false); P.x = -11.5; const hit = () => world.floors[0].col.some(c => !c.off && c.x1 < -12.7 && c.x2 > -12.7 && c.z1 < -41 && c.z2 > -41); assert.equal(hit(), false); L.press(s); await quiet(); step(80); assert.equal(hit(), true); L.press(s); await quiet(); step(80); assert.equal(hit(), false);
});

test('접은 의자에는 아무도 앉지 못하고, 뺀 의자는 앉을 자리도 따라간다', async () => {
  const c = of('chair')[0], f = of('fchr').find(s => s.m); const seat = { x: c.wx0, z: c.wz0, wy: c.y0 + .45 }, sf = { x: f.wx0, z: f.wz0, wy: f.y0 + .45 }; (globalThis.window.__seats ||= []).unshift(seat, sf); c.seat = f.seat = null; L.press(c); L.press(f); await quiet(); step(80); assert.ok(Math.abs(Math.hypot(seat.x - c.wx0, seat.z - c.wz0) - .3) < .02); assert.ok(sf.x > 1000); L.press(c); L.press(f); await quiet(); step(80); assert.ok(Math.hypot(sf.x - f.wx0, sf.z - f.wz0) < .01);
});

test('자리를 옮기는 발판은 충돌 상자도 따라간다', async () => {
  for (const k of ['step']) { const s = of(k).find(q => q.cols); assert.ok(s, k + ' 충돌 상자'); const [a, n] = s.cols; P.x = P.z = 999; if (!s.on) L.press(s); await quiet(); step(80); assert.deepEqual([a.off, n.off], [true, false], k); L.press(s); await quiet(); step(80); assert.deepEqual([!!a.off, n.off], [false, true], k);
    const [x, z] = s.b.toWorld((n.x1 + n.x2) / 2, (n.z1 + n.z2) / 2); P.x = x; P.z = z; P.sh = s.y0; L.press(s); await quiet(); step(80); assert.equal(n.off, true, k + ' 사람이 서 있으면 기다린다'); P.x = 999; step(3); assert.equal(n.off, false, k); L.press(s); await quiet(); step(80); }
});

test('보면대를 올려도 기둥이 끊어지지 않는다', async () => {
  const s = of('mstd')[0]; if (!s.on) L.press(s); await quiet(); step(60); const box = g => { const b = new THREE.Box3(), v = new THREE.Vector3(); g.updateWorldMatrix(true, true); g.traverse(o => { const x = o.isMesh && o.geometry.index; if (x) for (let i = 0; i < x.count; i++) b.expandByPoint(v.fromBufferAttribute(o.geometry.attributes.position, x.getX(i)).applyMatrix4(o.matrixWorld)); }); return b; }, pole = box(s.p[0]), top = box(s.p[1]); assert.ok(pole.min.y - s.m.y < .72, '아래 기둥에 물려 있다'); assert.ok(pole.max.y > top.min.y, '보면대까지 닿는다'); assert.ok(top.min.y - s.m.y > 1.1, '올라갔다'); L.press(s); await quiet(); step(60);
});

test('전기 없이 선풍기 줄을 당기면 돈다고 말하지 않는다', async () => {
  const s = of('fan')[1]; if (s.on) { L.press(s); await quiet(); } S.env.blackout = 1; const m = L.press(s); assert.equal(m, X.MMSG.fanNo[0]); S.env.blackout = 0; await quiet(); L.press(s); await quiet(); step(200);
});

test('거리 컬링으로 앞에 몰린 인스턴스에서도 제 것만 움직인다', async () => {
  const s = of('shrp').find(q => q.im[1].count > 1 && q.im[2] === 1), im = s.im[1], src = Float32Array.from(im.instanceMatrix.array), n = im.count, was = globalThis.window.__perfInst;   // perfStabilizer 가 하듯: 1번만 보여 0번 칸으로 옮겨 왔다
  im.instanceMatrix.array.copyWithin(0, 16, 32); im.count = 1; globalThis.window.__perfInst = q => (q === im ? { src, n } : null); const at = () => [...im.instanceMatrix.array.slice(0, 16)], a = at(), o = [...src.slice(0, 16)];
  P.x = s.wx; P.z = s.wz; P.sh = s.y0; L.press(s); await quiet(); step(4); assert.notDeepEqual(at(), a, '보이는 칸이 돈다'); assert.deepEqual([...src.slice(0, 16)], o, '다른 교실 것은 그대로'); step(80); at().forEach((v, i) => assert.ok(Math.abs(v - a[i]) < 1e-4)); im.instanceMatrix.array.set(src); im.count = n; globalThis.window.__perfInst = was;
});

test('줍는 물건(쪽지 · 건전지) 바로 옆에는 새 조사 지점이 없다', () => {
  const near = []; for (const i of world.items) { if (!i.pos || i.floor !== 0) continue; for (const s of L.items) for (const p of s.props) if ((s.y0 == null || Math.abs(i.pos.y - s.y0 - 1) < 1.5) && Math.hypot(p.x - i.pos.x, p.z - i.pos.z) < 1.45) near.push(s.key + ' ' + (i.label || i.kind)); } assert.ok(world.items.length > 20); assert.deepEqual(near, []);
});

test('불러오기는 조용하고, 물이 나오던 비상 샤워는 잠긴다', async () => {
  const pick = ['board', 'ac', 'amp'].map(k => of(k)[0]); pick.forEach(s => s.on || L.press(s)); await quiet(); step(120); const saved = JSON.parse(JSON.stringify(FL.more)); delete FL.more; L.sync(); await quiet(); step(60); const n = () => [...S.calls.values()].reduce((a, b) => a + b, 0), n0 = n(); FL.more = saved; L.sync(); await quiet(); assert.equal(n(), n0, '소리'); pick.forEach(s => assert.equal(s.on, true)); step(5);
  const w = of('esh')[0]; P.x = w.wx; P.z = w.wz; P.sh = w.y0; L.press(w); await quiet(); step(20); assert.equal(w.on, true); delete FL.more; L.sync(); await quiet(); step(5); assert.equal(w.on, false); assert.equal(w.wt.visible, false);
});

test('바깥 물건은 재배치 정리에 걷히지 않고, 처음 만질 때 쓰는 재질은 로딩에서 미리 만든다', async () => {
  const y = S.scene.getObjectByName('MORE_YARD'); for (const k of ['rbKeep', 'relaid', 'facNew']) assert.ok(y.userData[k], k); assert.equal(y.parent, world.OUT || S.scene); if (of('fnt')[0]) { const f = of('fnt')[0]; if (!f.on) L.press(f); await quiet(); step(9); assert.equal(S.scene.getObjectByName('MORE_fountain').userData.noCull, true); L.press(f); await quiet(); step(200); }
  const n = await L.warm(), g = S.scene.getObjectByName('MORE_warm'); assert.ok(n > 20); assert.equal(g.visible, false); assert.equal(g.userData.noBatch, true); const have = new Set(g.children.map(o => o.material)); for (const s of L.items) for (const p of s.p || []) p.traverse(o => { if (o.isMesh && s.sels && o.material.type === 'MeshStandardMaterial' && !o.material.transparent) assert.ok(have.has(o.material), s.kind); });
});

test('부품 나누기: 삼각형은 하나도 잃지 않고 정점은 함께 쓴다', () => {
  const g = new THREE.Group(), a = new THREE.Mesh(ML.mergeColored(THREE, [[new THREE.BoxGeometry(1, 1, 1), 0xffffff], [new THREE.BoxGeometry(.2, .2, .2).translate(2, 0, 0), 0xff0000]]), new THREE.MeshBasicMaterial()); g.add(a); const [r, p] = ML.splitGroup(THREE, g, [lo => lo[0] > 1]); assert.equal(r[0].g.index.count + p[0].g.index.count, 72); assert.equal(p[0].g.index.count, 36); assert.equal(p[0].g.attributes.position, a.geometry.attributes.position);
});
// 실제 게임에서는 8초 뒤 늦은 배칭이 움직이지 않는 조각을 한 메시로 묶고, 그 뒤에도 정리(4 ~ 300초)가 되풀이된다.
//   묶음은 부모의 '남길 것' 표시 밖(OUT 바로 아래)에 붙어, 옛 자전거 보관소 자리의 새 자전거가 바퀴만 남기고 지워지고 새 대강당 · 별관 묶음의 삼각형이 잘려 나갔다
test('늦은 배칭 뒤에 정리가 다시 돌아도 묶음이 지워지거나 옮겨지거나 잘리지 않는다', async () => {
  const { createLateBatch } = await imp('lateBatch.js'), { cleanupCampus } = await imp('campusPaths.js'), cam = new THREE.PerspectiveCamera(); S.scene.updateMatrixWorld(true);
  const LB = createLateBatch({ THREE, renderer: { render() {}, getRenderTarget: () => null, setRenderTarget() {} }, scene: S.scene, camera: cam, world, floors: S.floors, getRBG: () => RBG, getTargets: () => [], pass4: true, pass5: true });
  await LB.run(1e9); const list = []; S.scene.traverse(o => { if (o.userData.lateBatch) list.push([o, o.parent, o.geometry.index ? o.geometry.index.count : 0, o.matrixWorld.elements.join()]); }); assert.ok(list.length > 200, `묶음 ${list.length}`);
  const off = []; S.scene.traverse(o => { if (o.isMesh && o.layers.lbOff) off.push([o, o.visible, o.parent]); });
  for (const [, f, a] of LATER.sort((p, q) => p[0] - q[0])) { try { f(...(a || [])); } catch { /* 화면이 있어야 하는 일 */ } } await pause(400); cleanupCampus({ scene: S.scene, floors: S.floors }); S.scene.updateMatrixWorld(true);
  const bad = list.filter(([o, p, n, m]) => !o.visible || o.parent !== p || (o.geometry.index ? o.geometry.index.count : 0) !== n || o.matrixWorld.elements.join() !== m).map(([o, p, n]) => { const b = new THREE.Box3().setFromBufferAttribute(o.geometry.attributes.position); return `${o.name} ${o.visible ? '' : '숨음 '}${o.parent ? '' : '지워짐 '}삼각형 ${n / 3}→${o.geometry.index ? o.geometry.index.count / 3 : 0} (${b.min.x.toFixed(1)},${b.min.z.toFixed(1)})~(${b.max.x.toFixed(1)},${b.max.z.toFixed(1)})`; });
  assert.equal(bad.length, 0, bad.length + '개\n' + bad.slice(0, 12).join('\n'));
});
process.on('exit', () => {}); test.after(() => setTimeout(() => process.exit(), 50).unref?.());
