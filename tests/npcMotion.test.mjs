// 인물 몸 움직임(npcMotion.js): 진짜 GLB 를 정해진 길로 걷게 하고 보이는 신발 바닥 · 무릎 · 손을 잰다
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { THREE, person, run, fakeClock, slideMeter, knee, solePts, wpos, lowest, wall } from './helpers/npcSim.mjs'; import { SC, GROUND } from '../tools/motion/scenes.mjs'; import { gaitOf, stancePitch, ownsClip, GRIPS, PERSONA } from '../npcMotion.js';
fakeClock(); const IDS = ['mina', 'jihun', 'seoyeon'], med = a => [...a].sort((x, y) => x - y)[a.length >> 1];
async function scene(id, name, { T = 4, skip = 1 } = {}) {
  const S = SC[name], g = S.ground ? GROUND[S.ground] : () => 0, p = await person(id), st = {}; p.npc.motion.setGround(S.ground ? (x, z) => g(x, z) : null);
  const M = slideMeter(p, { ground: g }), r = { p, fwd: 9, jump: 0, low: 0, nan: 0, air: 0, n: 0, cm: null }; let last = null;
  run(p, t => S.path(t, st, p.h), { T }, t => { if (t < skip) return; M.tick(); r.n++; const k = [knee(p, 'l'), knee(p, 'r')]; for (const q of k) if (q.deg > 8) r.fwd = Math.min(r.fwd, q.fwd); if (last) r.jump = Math.max(r.jump, Math.abs(k[0].deg - last[0].deg), Math.abs(k[1].deg - last[1].deg)); last = k;
    let up = true; for (const s of ['l', 'r']) for (const q of solePts(p, s)) { if (!Number.isFinite(q.x + q.y + q.z)) r.nan++; const h = q.y - Math.min(g(q.x, q.z), g(q.x, q.z + .03), g(q.x, q.z - .03)); r.low = Math.min(r.low, h); if (h < .008) up = false; } if (up) r.air++; });
  r.cm = M.steps.map(s => s.cm); r.air /= r.n; return r;
}
const ok = (r, name, { slide = 1.5, jump, low = -.012 }) => { assert.equal(r.nan, 0, name + ': 숫자가 아닌 값'); assert.ok(r.cm.length >= 2, name + ': 걸음을 세지 못함'); assert.ok(Math.max(...r.cm) <= slide, `${name}: 디딤발 미끄러짐 ${r.cm.map(x => x.toFixed(1))}cm`); assert.ok(r.fwd > 0, `${name}: 무릎이 뒤로 굽음 ${r.fwd}`); assert.ok(r.jump < jump, `${name}: 무릎이 한 프레임에 ${r.jump.toFixed(1)}° 튐`); assert.ok(r.low > low, `${name}: 신발이 바닥 아래 ${(r.low * 100).toFixed(1)}cm`); };

test('걸음 식: 속도가 오르면 보폭은 길어지고 디딤은 짧아진다 · 뛰면 두 발이 다 뜨는 때가 있다', () => {
  let last = 0; for (const v of [.4, .8, 1.2, 1.6, 2]) { const g = gaitOf(v, .87, 0); assert.ok(g.step > last); last = g.step; assert.ok(g.duty > .55 && g.duty < .68); }
  const w = gaitOf(1.35, .87, 0), c = 1.35 / w.step * 60; assert.ok(c > 100 && c < 135, '보통 걸음 분당 ' + c.toFixed(0) + '보'); for (const v of [3, 4, 5]) { const g = gaitOf(v, .87, 1); assert.ok(g.duty < .4 && v / g.step > 2.3 && v / g.step < 3.6); }
  assert.ok(stancePitch(0, 0, 0, 1, 0) < -.25 && Math.abs(stancePitch(.35, 0, 0, 1, 0)) < .02 && stancePitch(1, 0, 0, 1, 0) > .7, '뒤꿈치 → 발바닥 → 앞꿈치');
});
for (const id of IDS) test(id + ': 걷기 · 빠른 걸음 · 뛰기에서 디딤발이 미끄러지지 않고 무릎이 튀지 않는다', async () => {
  const w = await scene(id, 'walk'); ok(w, 'walk', { jump: 12 }); assert.equal(w.air, 0, '걷는 동안 두 발이 함께 뜸'); ok(await scene(id, 'slow'), 'slow', { jump: 12 }); ok(await scene(id, 'hurry'), 'hurry', { jump: 24 });
  const r = await scene(id, 'run'); ok(r, 'run', { jump: 38 }); assert.ok(r.air > .12, '뛰는데 뜨는 때가 없음 ' + r.air); const s = await scene(id, 'sprint', { skip: 1.4 }); ok(s, 'sprint', { jump: 45 });
});
for (const id of IDS) test(id + ': 옆걸음 · 비스듬히 · 뒷걸음 · 웅크려 걷기 · 출발과 멈춤 · 제자리 돌기', async () => {
  for (const [n, j] of [['strafe', 24], ['diag', 16], ['back', 26], ['crouch', 12]]) ok(await scene(id, n), n, { slide: 1.9, jump: j }); ok(await scene(id, 'start', { skip: .1 }), 'start', { jump: 30 }); ok(await scene(id, 'turn', { T: 5, skip: .5 }), 'turn', { jump: 30 });
});
for (const id of IDS) test(id + ': 계단 · 비탈에서 발이 단 위에 놓이고 단 속으로 들어가지 않는다', async () => {
  for (const n of ['up', 'down', 'upFast', 'downFast', 'upSchool', 'downSchool', 'slope']) { const r = await scene(id, n); ok(r, n, { slide: 2.6, jump: 28, low: -.02 }); assert.ok(med(r.cm) < 1.25, n + ' 가운데 ' + med(r.cm)); }
});
test('높이가 한 단씩 툭툭 바뀌어도(계단 바닥을 그대로 받을 때) 골반이 덜컥거리지 않는다', async () => {
  for (const id of ['mina', 'jihun']) for (const n of ['upStep', 'downStep']) { const S = SC[n], g = GROUND[S.ground], p = await person(id), c = p.npc.bodyOf(p.h), hip = new THREE.Vector3(); p.npc.motion.setGround((x, z) => g(x, z)); let last = null, jump = 0, low = 9; run(p, t => S.path(t, {}, p.h), { T: 4 }, t => { if (t < .5) return; wpos(p.bone.pelvis, hip); if (last != null) jump = Math.max(jump, Math.abs(hip.y - last)); last = hip.y; low = Math.min(low, hip.y - c.flatY); }); assert.ok(jump < .05, `${id} ${n}: 골반이 한 프레임에 ${(jump * 100).toFixed(1)}cm`); assert.ok(low > c.hipY * .72, `${id} ${n}: 골반 높이 ${(low * 100).toFixed(0)}cm`); }
});
test('시선: 눈이 고개보다 먼저 가고, 고개가 따라오면 가운데로 돌아온다 · 눈알은 제자리에서 돈다', async () => {
  for (const id of ['mina', 'jihun', 'seoyeon', 'guard']) { const p = await person(id), c = p.npc.bodyOf(p.h), at = new THREE.Vector3(), d = new THREE.Vector3(); assert.equal(c.eyes?.bones.length, 2, id + ' 눈 뼈'); const e = c.eyes.bones[0], yaw = () => { d.set(0, 0, 1).transformDirection(e.matrixWorld); return Math.atan2(d.x, d.z); }, head = () => c.look[2]; let M; p.model.traverse(o => { if (o.isSkinnedMesh && /_eyes$/i.test(o.name)) M = o; }); const v = new THREE.Vector3();
    p.h.userData.lookTarget = null; run(p, () => ({ x: 0, z: 0, yaw: 0, clip: 'Idle' }), { T: 1.5 }); const y0 = yaw(), h0 = head(); p.h.userData.lookTarget = new THREE.Vector3(2, 1.5, 1.6); run(p, () => ({ x: 0, z: 0, yaw: 0, clip: 'Idle' }), { T: .12 }); const ey = yaw() - y0, hd = head() - h0; assert.ok(ey > .2 && ey > hd * 1.4, `${id}: 0.12초 뒤 눈 ${ey.toFixed(2)} 고개 ${hd.toFixed(2)}`);
    run(p, () => ({ x: 0, z: 0, yaw: 0, clip: 'Idle' }), { T: 2 }); assert.ok(head() > .4, id + ' 고개 ' + head().toFixed(2)); assert.ok(Math.abs(yaw() - head()) < .45, id); wpos(e, at); let lo = 9, hi = 0; for (let i = 0; i < M.geometry.attributes.position.count; i++) { M.getVertexPosition(i, v).applyMatrix4(M.matrixWorld); const r = v.distanceTo(at); if (r < .03) { lo = Math.min(lo, r); hi = Math.max(hi, r); } } assert.ok(lo > .008 && hi < .022, `${id}: 눈알 반지름 ${lo.toFixed(4)}~${hi.toFixed(4)}`); }
});
test('팔은 다리와 엇갈려 흔들리고 골반 · 가슴은 반대로 돈다 · 힘 뺀 손가락은 굽어 있다', async () => {
  const p = await person('seoyeon'), A = [], v = new THREE.Vector3(), rel = n => { wpos(p.bone[n], v); return v.z - p.h.position.z; }; const yaw = (a, b) => { const l = wpos(p.bone[a]).sub(wpos(p.bone[b])); return Math.atan2(-l.z, l.x); };
  run(p, t => SC.walk.path(t), { T: 4 }, t => { if (t > 1.5) A.push([rel('hand_l'), rel('hand_r'), rel('foot_l'), rel('foot_r'), yaw('thigh_l', 'thigh_r'), yaw('upperarm_l', 'upperarm_r')]); });
  const cor = (i, j) => { const mi = A.reduce((s, a) => s + a[i], 0) / A.length, mj = A.reduce((s, a) => s + a[j], 0) / A.length; let n = 0, x = 0, y = 0; for (const a of A) { n += (a[i] - mi) * (a[j] - mj); x += (a[i] - mi) ** 2; y += (a[j] - mj) ** 2; } return n / Math.sqrt(x * y); }, span = i => Math.max(...A.map(a => a[i])) - Math.min(...A.map(a => a[i]));
  assert.ok(cor(0, 3) > .8 && cor(1, 2) > .8, '왼손은 오른발과 ' + cor(0, 3)); assert.ok(span(0) > .2 && span(0) < .75, '손 흔들림 ' + span(0)); assert.ok(cor(4, 5) < -.4, '골반과 어깨 ' + cor(4, 5));
  const q = ['01', '02', '03'].map(n => wpos(p.bone[`middle_${n}_l`])), a = q[1].clone().sub(q[0]).normalize(), b = q[2].clone().sub(q[1]).normalize(); const d = Math.acos(a.dot(b)) * 57.3; assert.ok(d > 8 && d < 60, '가운뎃손가락 굽힘 ' + d);
});
test('손 뻗기: 손바닥이 닿을 자리에 3cm 안으로 · 등 뒤나 먼 것에는 뻗지 않는다', async () => {
  for (const id of IDS) { const p = await person(id), c = p.npc.bodyOf(p.h), at = new THREE.Vector3(), out = new THREE.Vector3(); for (const [x, y, z] of [[.15, 1.3, .42], [-.18, 1.15, .42], [.05, .95, .4], [-.25, 1.4, .38], [.1, .55, .5]]) for (const s of ['l', 'r']) { at.set(x, y, z); run(p, () => ({ x: 0, z: 0, yaw: 0, clip: 'Idle', data: { reachAt: at, reachK: 1, reachHand: s } }), { T: 1.2 }); p.npc.motion.handPoint(c, s === 'l' ? 0 : 1, out); assert.ok(out.distanceTo(at) < .03, `${id} ${s} (${x},${y},${z}) 손 오차 ${(out.distanceTo(at) * 100).toFixed(1)}cm`); }
    at.set(0, 1.2, -.6); run(p, () => ({ x: 0, z: 0, yaw: 0, clip: 'Idle', data: { reachAt: at, reachK: 1, reachHand: 'r' } }), { T: 1.5 }); assert.ok(c.K[4] < .05, '등 뒤로 손을 뻗음'); }
});
test('가리키기 · 손 뻗기 · 손스침이 끝나거나 자리가 바뀌어도 손이 한 프레임에 튀지 않는다', async () => {
  const v = (x, y, z) => new THREE.Vector3(x, y, z), reach = { reachAt: v(.15, 1.2, .5), reachK: 1 }, none = { reachAt: null, pointAt: null, railAt: null, idlePose: 'none' };
  for (const id of IDS) for (const [n, a, b] of [['손 뻗기 끝', { ...reach, idlePose: 'touch' }, none], ['가리키기 끝', { pointAt: v(.8, 1, 3) }, none], ['가리키는 곳이 반대쪽으로', { pointAt: v(.8, 1, 3) }, { pointAt: v(-.8, 1, 3) }], ['손스침 끝', { railAt: v(.4, .9, .1), railK: 1 }, none], ['뻗다가 가리키기', reach, { reachAt: null, pointAt: v(-.8, 1, 3) }]]) {
    const p = await person(id), H = [v(0, 0, 0), v(0, 0, 0)], L = [null, null]; let max = 0; const go = (data, T) => run(p, () => ({ x: 0, z: 0, yaw: 0, clip: 'Idle', data }), { T }, () => { for (let i = 0; i < 2; i++) { wpos(p.bone[i ? 'hand_r' : 'hand_l'], H[i]); if (L[i]) max = Math.max(max, H[i].distanceTo(L[i])); L[i] = H[i].clone(); } });
    go(none, 1); max = 0; go(a, 1.3); go(b, 1.3); assert.ok(max < .09, `${id} ${n}: 손이 한 프레임에 ${(max * 100).toFixed(1)}cm`); }
});
test('자세마다 숫자가 온전하고 발이 바닥에 있다 · 손전등 · 휴대폰은 쥐는 자세에서만 보인다', async () => {
  for (const id of IDS) { const p = await person(id), c = p.npc.bodyOf(p.h); for (const d of [{}, { idlePose: 'hug' }, { idlePose: 'phone' }, { idlePose: 'lean' }, { idlePose: 'sit' }, { idlePose: 'chair', seatH: .45, seatK: 1 }, { idlePose: 'cover', scared: 1 }, { idlePose: 'write' }, { workPose: true }, { idlePose: 'radio' }, { showProp: true, torchOn: true }, { pointAt: new THREE.Vector3(.5, 1.2, 3) }]) {
    run(p, () => ({ x: 0, z: 0, yaw: 0, clip: 'Idle', data: { idlePose: 'none', scared: 0, workPose: false, showProp: false, torchOn: false, pointAt: null, seatK: null, ...d } }), { T: 1.6 }); const n = JSON.stringify(d).slice(0, 40); let bad = 0; p.model.traverse(o => { if (o.isBone && !o.matrixWorld.elements.every(Number.isFinite)) bad++; }); assert.equal(bad, 0, id + n); for (const s of ['l', 'r']) { const y = lowest(solePts(p, s)); assert.ok(y > -.02 && y < .045, `${id} ${n} 발 높이 ${(y * 100).toFixed(1)}cm`); }
    if (c.phone) assert.equal(c.phone.visible, d.idlePose === 'phone', id + n + ' 휴대폰'); if (c.prop) assert.equal(c.prop.visible, !!d.showProp, id + n + ' 손전등'); if (d.seatH) assert.ok(Math.abs(wpos(p.bone.pelvis).y - c.X0[0].y + c.X0[14].y - .535) < .06, '앉은 높이'); } }
});
test('손전등: 비출 때 렌즈가 앞을 보고 시선 위아래를 따라간다', async () => {
  for (const id of ['mina', 'jihun', 'seoyeon', 'guard']) { const p = await person(id), c = p.npc.bodyOf(p.h), a = new THREE.Vector3(), b = new THREE.Vector3(), hand = 7 + 6; const dirAt = pit => { run(p, () => ({ x: 0, z: 0, yaw: 0, clip: 'Idle', data: { showProp: true, torchOn: true, aimPitch: pit } }), { T: 1.5 }); const q = new THREE.Quaternion(c.R[hand * 4], c.R[hand * 4 + 1], c.R[hand * 4 + 2], c.R[hand * 4 + 3]); return c.torch.d.clone().applyQuaternion(q); }; const f = dirAt(0), u = dirAt(.5), d = dirAt(-.5); assert.ok(f.z > .93, id + ' 앞 ' + f.z.toFixed(2)); assert.ok(u.y > .3 && d.y < -.3, id + ' 위아래 ' + u.y.toFixed(2) + ' ' + d.y.toFixed(2)); }
});
test('클립을 오갈 때(깨어남 → 일어서기 → 걷기) 몸이 튀지 않고 끝난 클립 자세로 돌아간다', async () => {
  const p = await person('mina'), H = new THREE.Vector3(), L = new THREE.Vector3(); let max = 0, first = true; const names = [['SittingAgainstWall', 1], ['Recovery', 1.5], ['StandUp', 1.5], ['Idle', 1.2], ['Walk', 1]]; let t0 = 0;
  for (const [n, T] of names) { run(p, t => ({ x: 0, z: n === 'Walk' ? t * 1.2 : 0, yaw: 0, clip: n }), { T }, () => { wpos(p.bone.head, H); H.z -= p.h.position.z; if (!first) max = Math.max(max, H.distanceTo(L)); first = false; L.copy(H); }); t0 += T; } assert.ok(max < .06, `머리가 한 프레임에 ${(max * 100).toFixed(1)}cm`); assert.ok(ownsClip('Idle') && ownsClip('Walk') && !ownsClip('Recovery') && !ownsClip('StandUp') && !ownsClip('SittingAgainstWall') && !ownsClip('Surprised'));
});
test('치마: 걷고 뛰는 동안 허벅지 살이 치마를 뚫고 나오지 않는다', async () => {
  for (const id of ['mina', 'seoyeon']) { const p = await person(id), c = p.npc.bodyOf(p.h), K = c.skirt; assert.ok(K && K.bones.length === 10, id + ' 치마 뼈'); const a = new THREE.Vector3(), h = new THREE.Vector3(), k = new THREE.Vector3(), d = new THREE.Vector3(); let worst = 9;
    for (const n of ['walk', 'run']) run(p, t => SC[n].path(t), { T: 2.5 }, t => { if (t < 1 || Math.round(t * 60) % 3) return; for (const s of ['l', 'r']) { wpos(p.bone['thigh_' + s], h); wpos(p.bone['calf_' + s], k); d.copy(k).sub(h).normalize(); a.copy(h).addScaledVector(d, .3); const fwd = d.z > 0 ? 0 : 5, bo = K.bones[fwd]; const w = wpos(bo), y = new THREE.Vector3(0, 1, 0).transformDirection(bo.matrixWorld).negate(); const t1 = (a.y - w.y) / y.y, z = w.z + y.z * t1; worst = Math.min(worst, (fwd ? -1 : 1) * (z - a.z)); } }); assert.ok(worst > .045, `${id}: 치마 앞뒤 자락과 허벅지 가운데 ${(worst * 100).toFixed(1)}cm`); }
});
test('비용: 네 사람이 걸어도 한 프레임 0.35ms 안 · 먼 사람은 드물게 움직인다', async () => {
  const P = []; for (const id of ['mina', 'jihun', 'seoyeon', 'guard']) P.push(await person(id)); for (const p of P) p.npc.play(p.h, 'Walk', { fade: .2 }); const T = []; for (let i = 0; i < 900; i++) { const t = i / 60; P.forEach((p, k) => p.h.position.set(k, 0, t * (1.2 + k * .5))); const a = wall(); for (const p of P) p.npc.update(1 / 60, null); T.push(wall() - a); }
  const m = med(T.slice(300)); assert.ok(m < (process.env.CI ? 1.2 : .35), '네 사람 ' + m.toFixed(3) + 'ms'); const p = P[0], c = p.npc.bodyOf(p.h), eye = new THREE.Vector3(0, 1.6, p.h.position.z - 30), s = p.npc.motion.stats, n0 = s.n; for (let i = 0; i < 40; i++) { p.h.position.z += .02; p.npc.update(1 / 60, eye); } assert.equal(s.n - n0, 10, '25m 밖은 네 프레임에 한 번'); assert.ok(c);
});
test('손 모양 · 인물 표가 온전하다 · 게임이 바닥 높이와 카메라 자리를 넘긴다', () => {
  for (const [n, g] of Object.entries(GRIPS)) assert.equal(g.length, 7, n); for (const id of [...IDS, 'guard', '_']) for (const k of ['step', 'wide', 'out', 'arm', 'sway', 'hip', 'lean', 'bounce', 'lag', 'limp', 'tempo']) assert.ok(Number.isFinite(PERSONA[id][k]), id + k);
  const G = fs.readFileSync(new URL('../game.js', import.meta.url), 'utf8'); assert.match(G, /npcVisuals\.motion\?\.setGround\(/); assert.match(G, /npcVisuals\.update\(dt, camera\.position\)/); assert.match(G, /handPoint\(body, 1, _hand, true\)/); assert.doesNotMatch(G, /characterModel\.position\.y = -cr/);
});
test('바닥에 앉아 잠든 자세: 두 다리를 모아 뻗고 치마가 허벅지를 덮는다 · 일어서면 클립의 다리로 돌아간다', async () => {
  const p = await person('mina'), c = p.npc.bodyOf(p.h), K = c.skirt, a = new THREE.Vector3(), b = new THREE.Vector3(), y = new THREE.Vector3();
  for (const n of ['SittingAgainstWall', 'Recovery']) { run(p, () => ({ x: 0, z: 0, yaw: 0, clip: n }), { T: 1.5 }); p.h.updateMatrixWorld(true);
    const kl = wpos(p.bone.calf_l).clone(), kr = wpos(p.bone.calf_r).clone(), hip = wpos(p.bone.thigh_l).clone(); assert.ok(kl.distanceTo(kr) < .17, `${n}: 무릎 사이 ${(kl.distanceTo(kr) * 100).toFixed(1)}cm`); assert.ok(kl.y - hip.y < .16, `${n}: 무릎이 골반보다 ${((kl.y - hip.y) * 100).toFixed(1)}cm 높다`);
    for (const s of ['l', 'r']) { const f = wpos(p.bone['foot_' + s]); assert.ok(f.y > .04 && f.y < .14, `${n}: 발목 높이 ${(f.y * 100).toFixed(1)}cm`); }
    wpos(K.bones[0], a); y.set(0, 1, 0).transformDirection(K.bones[0].matrixWorld); b.copy(a).addScaledVector(y, -K.len); assert.ok(b.z > kl.z - .16, `${n}: 앞자락 끝에서 무릎까지 ${((kl.z - b.z) * 100).toFixed(1)}cm`); assert.ok(b.y > hip.y + .05, n + ': 앞자락이 허벅지 위에 있다'); }
  const q = p.bone.thigh_l.quaternion, r = q.clone(); run(p, () => ({ x: 0, z: 0, yaw: 0, clip: 'StandUp' }), { T: 6 }); assert.ok(q.angleTo(r) > .5 && !c.mod, '서면 클립의 다리로 돌아간다');
});
