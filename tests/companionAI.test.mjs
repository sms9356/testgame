// 동행 · 민아 행동 (캐릭터팀): 길찾기 목표 다시 잡기 · 끼임 복구 · 비켜서기 · 발자취 따라가기 · 인물별 자리 · 상황 반응 트리거
import test from 'node:test'; import assert from 'node:assert/strict';
import { gridFromAscii, createNPC, stepNPC, startTask, walkableAt, followGoal, behindYaw, retarget, followStop, sideStep, unstickCell, dodgeView } from '../npcAI.js';
import { occludes } from '../minaDirector.js';
import { createTrail, trailPush, createTrailFollower, trailFollowStep, trailBackIndex, trailHiddenBack, REACTIONS, pickReaction, pickRemark, newRemarkMem, followAim, PERSONA, draftCompanionStrings, allCompanionStrings, unseenFrom } from '../companion.js';

const MAP = [
  '##########',
  '#........#',
  '#........#',
  '#...##...#',
  '#...##...#',
  '#........#',
  '##########',
];
const mkEnv = G => ({ player: { x: 0, z: 0, f: 0, on: false }, rand: () => .5, walkable: (f, x, z) => walkableAt(G, x, z), event() {}, stair: () => ({ x: 0, z: 0 }),
  plan(n, gx, gz) { return walkPlan(G, n, gx, gz); } });
import { astar } from '../npcAI.js';
function walkPlan(G, n, gx, gz) { n.pn = astar(G, n.x, n.z, gx, gz, n.path); n.pi = 0; return n.pn > 0; }

test('followGoal: player yaw (front = -sin,-cos) → behindYaw puts the goal behind, not in front', () => {
  const ok = () => true, g = followGoal(5, 5, behindYaw(0), ok, 2);   // P.yaw 0 = 북(-z) 을 봄
  assert.ok(Math.abs(g.x - 5) < 1e-9 && Math.abs(g.z - 7) < 1e-9, '뒤 = +z');
  const wrong = followGoal(5, 5, 0, ok, 2); assert.ok(wrong.z < 5, '예전처럼 P.yaw 를 그대로 넘기면 앞(-z) — 민아가 앞길을 막던 원인');
});

test('retarget: small goal moves patch the path end without A*, big moves replan, blocked goal fails', () => {
  const G = gridFromAscii(MAP), env = mkEnv(G); let plans = 0; const plan0 = env.plan; env.plan = (n, x, z) => { plans++; return plan0(n, x, z); };
  const n = createNPC({ id: 't', tasks: [{ f: 0, x: 1.5, z: 1.5, act: 'wait', dur: 1 }], speed: 2 }); n.x = 1.5; n.z = 1.5;
  const task = { f: 0, x: 0, z: 0, act: 'wait', dur: .1 };
  assert.equal(retarget(n, task, env, G, 0, 8.5, 1.5), 'plan'); assert.equal(plans, 1); assert.equal(n.state, 'walk');
  assert.equal(retarget(n, task, env, G, 0, 8.6, 1.6), 'keep', '0.9m 안: 그대로');
  assert.equal(retarget(n, task, env, G, 0, 8.5, 2.6), 'patch', '끝점에서 곧장 보이는 1m: 끝점만'); assert.equal(plans, 1);
  assert.ok(Math.abs(n.path[n.pn * 2 - 1] - 2.6) < 1e-5);
  assert.equal(retarget(n, task, env, G, 0, 1.5, 5.5), 'plan', '멀리 옮김: 새 길'); assert.equal(plans, 2);
  const G2 = gridFromAscii(['#####', '#.#.#', '#####']), n2 = createNPC({ id: 'u', tasks: [{ f: 0, x: 1.5, z: 1.5, act: 'wait', dur: 1 }] }); n2.x = 1.5; n2.z = 1.5;
  assert.equal(retarget(n2, { f: 0, x: 0, z: 0 }, mkEnv(G2), G2, 0, 3.5, 1.5), 'fail', '벽 너머 닫힌 칸: 길 없음');
});

test('patched path still walks to the new goal without leaving walkable cells', () => {
  const G = gridFromAscii(MAP), env = mkEnv(G), n = createNPC({ id: 't', tasks: [{ f: 0, x: 1.5, z: 1.5, act: 'wait', dur: 1 }], speed: 2 }); n.x = 1.5; n.z = 1.5;
  const task = { f: 0, x: 0, z: 0, act: 'wait', dur: .1 }; retarget(n, task, env, G, 0, 8.5, 1.5); retarget(n, task, env, G, 0, 8.5, 2.5);
  for (let i = 0; i < 300 && n.state === 'walk'; i++) { stepNPC(n, 1 / 30, env); assert.ok(walkableAt(G, n.x, n.z), `벽 속 (${n.x}, ${n.z})`); }
  assert.ok(Math.hypot(n.x - 8.5, n.z - 2.5) < .05);
});

test('followStop: stops mid-path but finishes the last short stretch; slow side-steps are kept', () => {
  const n = createNPC({ id: 't', tasks: [{ f: 0, x: 0, z: 0, act: 'wait', dur: 1 }] }); n.state = 'walk'; n.path[0] = 5; n.path[1] = 0; n.pn = 1; n.x = 0; n.z = 0; n.speed = 2.8;
  followStop(n); assert.equal(n.state, 'idle');
  n.state = 'walk'; n.pn = 1; n.x = 4.2; followStop(n); assert.equal(n.state, 'walk', '1.3m 안: 끝까지 걷는다');
  n.x = 0; n.speed = 1.2; followStop(n, true); assert.equal(n.state, 'walk', '비켜서기 걸음은 끊지 않는다');
});

test('stuck recovery: unstickCell leads out of furniture, sideStep moves away from a player who bumps in', () => {
  const G = gridFromAscii(MAP);
  assert.equal(unstickCell(G, 1.5, 1.5), -1, '걸을 수 있는 칸이면 그대로');
  const c = unstickCell(G, 4.6, 3.5); assert.ok(c >= 0 && G.w[c] === 1, '가구(#) 속: 가까운 빈칸');
  const o = { x: 0, z: 0 }; assert.ok(sideStep(G, 2.5, 2.5, 2.0, 2.5, (x, z) => walkableAt(G, x, z), o));
  assert.ok(o.x > 2.5 && walkableAt(G, o.x, o.z), '플레이어 반대쪽으로');
  assert.ok(sideStep(G, 1.5, 1.5, 2.1, 1.5, (x, z) => walkableAt(G, x, z), o), '벽 쪽이면 비스듬히'); assert.ok(walkableAt(G, o.x, o.z));
});

test('dodgeView: steps out of the camera ray to a free spot', () => {
  const G = gridFromAscii(MAP), V = { cx: 1.5, cz: 2.5, tx: 8.5, tz: 2.5 }, o = { x: 0, z: 0 };
  assert.ok(occludes(V.cx, V.cz, V.tx, V.tz, 3, 2.5, .4));
  assert.ok(dodgeView(G, 3, 2.5, V, (x, z) => walkableAt(G, x, z), occludes, o)); assert.ok(!occludes(V.cx, V.cz, V.tx, V.tz, o.x, o.z, .4));
});

test('door wait: a door that never opens counts as stuck after 3s (no endless waiting in front of doors)', () => {
  const G = gridFromAscii(MAP), env = mkEnv(G); let stuck = 0; env.event = (n, t) => { if (t === 'stuck') stuck++; }; env.door = () => true;
  const n = createNPC({ id: 't', tasks: [{ f: 0, x: 1.5, z: 1.5, act: 'wait', dur: 1 }], speed: 2 }); n.x = 1.5; n.z = 1.5;
  startTask(n, { f: 0, x: 8.5, z: 1.5, act: 'wait', dur: 1 }, env);
  for (let i = 0; i < 100; i++) stepNPC(n, 1 / 30, env); assert.equal(stuck, 1); assert.equal(n.stuckN, 1);
});

// 발자취 따라가기
const hidAll = { unseen: () => true }, seenAll = { unseen: () => false };
function walkTrail(T, pts, f = 0) { for (const [x, z] of pts) trailPush(T, f, x, z, 0); }
test('trail follower walks the corner the player walked and stops behind the player', () => {
  const T = createTrail(400); walkTrail(T, Array.from({ length: 31 }, (_, i) => [i * .3, 0])); walkTrail(T, Array.from({ length: 21 }, (_, i) => [9, i * .3]));
  const F = createTrailFollower(T); F.f = 0; F.x = 0; F.z = 0;
  const E = { pf: 0, px: 9, pz: 6, hold: false, stop: 1.8, walk: 2.8, run: 5, hidden: false, ...seenAll };
  for (let i = 0; i < 400; i++) { trailFollowStep(F, 1 / 30, E); assert.ok(!(F.x > .5 && F.x < 8.5 && F.z > .5), `모퉁이를 가로지름 (${F.x.toFixed(2)}, ${F.z.toFixed(2)})`); }
  const d = Math.hypot(F.x - 9, F.z - 6); assert.ok(d > 1.3 && d < 2.5, `플레이어 뒤에서 멈춤 (${d.toFixed(2)})`); assert.equal(F.v, 0);
});

test('trail follower survives old points being dropped (index shift) — no corner cutting', () => {
  const T = createTrail(40); walkTrail(T, Array.from({ length: 30 }, (_, i) => [i * .3, 0]));
  const F = createTrailFollower(T); F.x = 0; F.z = 0; F.f = 0;
  const E = { pf: 0, px: 0, pz: 0, hold: false, stop: 1.8, walk: 1, run: 2, hidden: false, ...seenAll };
  let x = 8.7, z = 0;
  for (let k = 0; k < 120; k++) { if (k < 40) x += .3; else z += .3; trailPush(T, 0, Math.min(x, 20.7), z, 0); E.px = Math.min(x, 20.7); E.pz = z; trailFollowStep(F, 1 / 30, E);
    const nearPath = T.pts.some(p => Math.hypot(p.x - F.x, p.z - F.z) < .35) || (F.z < .01); assert.ok(nearPath, `발자취를 벗어남 (${F.x.toFixed(2)}, ${F.z.toFixed(2)})`); }
  assert.ok(T.base > 0, '오래된 점이 지워졌다');
});

test('trail follower: floor change waits while seen, then appears hidden behind the player on the new floor', () => {
  const T = createTrail(400); walkTrail(T, Array.from({ length: 11 }, (_, i) => [i * .3, 0]), 0); walkTrail(T, Array.from({ length: 31 }, (_, i) => [50, 50 + i * .3]), 5);
  const F = createTrailFollower(T); F.f = 0; F.x = 0; F.z = 0;
  const E = { pf: 5, px: 50, pz: 59, hold: false, stop: 1.8, walk: 2.8, run: 5, hidden: true, unseen: (f, x, z) => f !== 5 || (z > 51 && z < 56) };   // 도착 자리(50,50)는 아직 보이지만 6m 뒤는 안 보인다
  for (let i = 0; i < 60; i++) trailFollowStep(F, 1 / 30, E); assert.equal(F.f, 0, '처음엔 계단 앞에서 기다린다');
  for (let i = 0; i < 120; i++) trailFollowStep(F, 1 / 30, E);
  assert.equal(F.f, 5, '플레이어 층으로 넘어옴'); assert.ok(F.z > 51 && F.z < 59 - 1.3, `플레이어 층 발자취 위 · 뒤쪽 (${F.z.toFixed(2)}) — 도착 자리(50,50)에 갑자기 나타나지 않는다`); assert.equal(F.stats.floorRejoins, 1);
  const S = { ...E, hidden: false, unseen: () => false }, G = createTrailFollower(T); G.f = 0; G.x = 0; G.z = 0;
  for (let i = 0; i < 300; i++) trailFollowStep(G, 1 / 30, S); assert.equal(G.f, 0, '보이는 동안은 절대 건너뛰지 않는다');
});

test('trail helpers: back index and hidden-back search', () => {
  const T = createTrail(); walkTrail(T, Array.from({ length: 41 }, (_, i) => [i * .3, 0]));
  const k = trailBackIndex(T, 3); assert.ok(Math.abs(T.s - T.pts[k].s - 3) < .35);
  assert.equal(trailBackIndex(createTrail(), 2), -1);
  assert.equal(trailHiddenBack(T, 0, () => false), -1); const h = trailHiddenBack(T, 0, (f, x) => x < 8); assert.ok(T.pts[h].x < 8 && T.s - T.pts[h].s >= 2.5);
});

test('unseenFrom stays consistent with Mina (canTeleportUnseen): close behind is still seen', () => {
  assert.equal(unseenFrom(0, 0, 0, -1, 0, 1.5), false, '1.8m 안 뒤쪽: 3인칭 카메라에 보인다'); assert.equal(unseenFrom(0, 0, 0, -1, 0, 4), true);
});

// 인물별 자리 · 반응
test('persona: Jihun walks beside / shields toward the ghost, Seoyeon trails behind and huddles when scared', () => {
  const s = { yaw: 0, px: 0, pz: 0, dark: false, ghost: null }, ok = () => true;
  const sj = followAim('seoyeon', s), gs = followGoal(0, 0, sj.yaw, ok, sj.dist, {}, sj.angles); assert.ok(gs.z > 1.5 && Math.abs(gs.x) < .01, '서연: 뒤');
  const jj = followAim('jihun', s), gj = followGoal(0, 0, jj.yaw, ok, jj.dist, {}, jj.angles); assert.ok(Math.abs(gj.x) > 1.2 && gj.z < .3, '지훈: 옆 · 반 걸음 앞');
  const g = { ...s, ghost: { x: 10, z: 0 } };
  const jg = followAim('jihun', g), pj = followGoal(0, 0, jg.yaw, ok, jg.dist, {}, jg.angles); assert.ok(pj.x > 1.2 && Math.abs(pj.z) < .01, '지훈: 유령 쪽으로 나선다');
  const sg = followAim('seoyeon', g); assert.ok(sg.dist < PERSONA.seoyeon.dist, '서연: 바짝 붙는다');
  assert.ok(followAim('seoyeon', { ...s, dark: true }).dist < PERSONA.seoyeon.dist); assert.equal(followAim('jihun', { ...s, dark: true }).dist, PERSONA.jihun.dist);
  assert.ok(PERSONA.seoyeon.freeze > 0 && PERSONA.jihun.freeze === 0);
});

test('reactions: every trigger has both voices, per-kind cooldown, short gap, and pushes ambient remarks back', () => {
  for (const [k, r] of Object.entries(REACTIONS)) { assert.ok(r.s && r.j && r.s !== r.j, k); assert.ok(r.cd > 0, k); }
  const m = newRemarkMem();
  const a = pickReaction('ghost_near', m, 100, 'seoyeon'); assert.equal(a.text, REACTIONS.ghost_near.s);
  assert.equal(pickReaction('clue', m, 103, 'jihun'), null, '반응끼리 6초 간격');
  assert.equal(pickReaction('clue', m, 107, 'jihun').text, REACTIONS.clue.j);
  assert.equal(pickReaction('ghost_near', m, 130, 'seoyeon'), null, '같은 반응 쿨다운');
  assert.ok(pickReaction('ghost_near', m, 160, 'seoyeon'));
  assert.equal(pickRemark({ inside: true, where: '' }, m, 170, 'seoyeon'), null, '반응 뒤 혼잣말은 기다린다');
  assert.equal(pickReaction('nope', m, 999, 'jihun'), null);
});

test('reaction lines are final (no drafts left) and all go through the translation check', () => {
  const D = draftCompanionStrings(), A = new Set(allCompanionStrings());
  assert.equal(D.length, 0, '대사팀 검수 후 임시(draft) 문구는 남지 않는다');
  for (const r of Object.values(REACTIONS)) assert.ok(A.has(r.s) && A.has(r.j), r.s);
  assert.ok(A.has(REACTIONS.clue.s) && A.has(REACTIONS.key.j), '번역이 있는 단서 · 열쇠 줄은 그대로 검사');
});

test('remarks: repeating lines back off (x2 each time), place lines once per place kind', () => {
  const m = newRemarkMem(), c = { inside: true, light: false, where: '' }; m.said.enter = 0;
  assert.equal(pickRemark(c, m, 100, 'jihun').id, 'dark');
  assert.equal(pickRemark(c, m, 100 + 241, 'jihun').id, 'dark', '두 번째: 4분 뒤');
  assert.equal(pickRemark(c, m, 341 + 300, 'jihun'), null, '세 번째는 8분 뒤까지 없음');
  assert.equal(pickRemark(c, m, 341 + 481, 'jihun').id, 'dark');
  const p = newRemarkMem(); p.said.enter = 0; const q = { inside: true, light: true, battery: 90 };
  assert.equal(pickRemark({ ...q, where: '본관 1층 복도' }, p, 0, 'seoyeon').id, 'p_corridor');
  assert.equal(pickRemark({ ...q, where: '본관 2층 복도' }, p, 60, 'seoyeon'), null, '다른 복도 이름이어도 같은 말을 바로 되풀이하지 않는다');
  assert.equal(pickRemark({ ...q, where: '1-1 교실' }, p, 120, 'seoyeon').id, 'p_class', '다른 종류의 장소는 말한다');
});
