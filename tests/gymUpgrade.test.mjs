import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { boxes, field, fakeDom } from './hallWalk.mjs';

// 체육관 개선 10건을 새 건물(v562)에서 이어받은 검사: 고천장등 · 환경광 · 손전등 노출 · 관중석 좌석 · 무대 막 · 벽 패드 · 배구 그물 · 기구실 · 충돌과 드로우콜 예산. 걷기 · 전기 · 소방은 gymRebuild.test.mjs
fakeDom();
const PLAN = await import('../gymPlan.js'), { gymCols } = await import('../gymBuild.js'), { KIT, LN, IX, STAND, COURT, LINES, LIGHTS, HI_Y, SZ, room, roomAt, D, WALLS, WINS, STEPS, DECKS } = PLAN;
const read = f => readFile(new URL('../' + f, import.meta.url), 'utf8'), [game, world, hall, fd2] = await Promise.all(['game.js', 'world.js', 'hallBuild.js', 'facilityDetail2.js'].map(read));
const of = n => KIT.filter(k => k.m === 'fac/SM_FAC_' + n), COLS = boxes(gymCols());

test('바닥: 농구 한 면의 선이 코트 안에 그려지고, 옛 마루 · 철망 · 무대 앞판 그림은 아무 데서도 부르지 않는다', async () => {
  assert.ok(LINES.length >= 12); for (const l of LINES) for (const [x, z] of l) assert.ok(x > LN.B && x < STAND.x0 && z > LN.T && z < 20, `${x},${z}`); assert.ok(COURT.cx + COURT.W / 2 < STAND.x0 - 1.5, '옆줄 ↔ 관중석 1.5m 이상');
  for (const s of [world, game, hall, fd2]) assert.doesNotMatch(s, /gym_(floor|wire|apron)_map/); assert.equal(room('hall').fin, 'court'); assert.equal(room('stg').fin, 'stage');
});
test('조명: 고천장 메탈할라이드 15등이 트러스 밑에 세 줄로 있고, 새 실시간 광원은 만들지 않으며, 체육관 안 환경광은 바깥보다 낮다', async () => {
  const hi = LIGHTS.filter(l => l.hi), lamps = hi.flatMap(l => l.lamps); assert.equal(lamps.length, 15); assert.equal(new Set(lamps.map(l => l[0])).size, 3); assert.ok(HI_Y < D.EAVE && HI_Y > 6); for (const [x, z] of lamps) assert.equal(roomAt(x, z).id, 'hall');
  assert.match(hall, /SM_FAC_GMLP/); for (const f of ['hallBuild.js', 'gymBuild.js', 'gymLife.js', 'facilityDetail2.js']) assert.doesNotMatch(await read(f), /new THREE\.\w*Light\(/, f); assert.match(game, /lerp\(\.68, 1\.15, dk\) \* \(P\.floor === 0 && inGym\(P\.x, P\.z\) \? \.6 : 1\)/);
});
test('손전등: 6.5m 안의 벽 · 선반을 비추면 서서히 줄인다 (좁은 방 노출)', () => {
  assert.match(game, /nk = nd >= 6\.5 \? 1 : nd >= 3\.5 \? \.55 \+ \.45 \* \(nd - 3\.5\) \/ 3 : clamp\(\.55 \* Math\.pow\(nd \/ 3\.5, 1\.8\), \.02, 1\)/); assert.match(game, /for \(let s = \.1; s < 6\.5; s \+= \.1\)/);
});
test('관중석: 낱낱의 좌석 156석이 단 위에 앉아 있고, 앉는 자리가 좌석과 겹치며, 충돌은 줄마다 하나뿐이다', () => {
  const S = [...of('GSEA'), ...of('GSEY'), ...of('GSED')]; assert.equal(S.length, STAND.seats * STAND.blocks.length * STAND.tiers); assert.equal(S.length, 156); assert.equal(of('GSED').length, 1, '내려온 의자 하나');
  for (const s of S) { assert.ok(s.x > STAND.x0 && s.x <= IX); assert.ok(DECKS.some(d => d.stand && Math.abs(d.h - s.y) < .01 && s.x > d.x1 && s.x <= d.x2 + .01 && s.z > d.z1 && s.z < d.z2), `${s.x},${s.z}`); assert.ok(!STAND.ais.some(([a, b]) => s.z > a && s.z < b), '통로 위 좌석'); }
  assert.ok(S.filter(s => s.sit).length >= 40); assert.equal(S.filter(s => s.cs).length, STAND.tiers * STAND.blocks.length); assert.equal(S.filter(s => s.c).length, 0); assert.match(hall, /_GSE\[AY\]\$/);
});
test('무대: 막 두 폭과 윗막이 무대 앞 개구부 뒤에 걸리고, 양쪽 계단이 코트에서 무대로 이어진다', () => {
  const op = WALLS.flatMap(w => w.op).find(o => o.k === 'stage'), c = of('GCUR'), v = of('GVAL')[0]; assert.equal(c.length, 2); for (const k of [...c, v]) { assert.equal(roomAt(k.x, k.z).id, 'stg'); assert.ok(k.z < LN.T && k.z > LN.T - .6); assert.ok(k.x > op.c - op.w / 2 - .1 && k.x < op.c + op.w / 2 + .1); }
  assert.ok(v.y + SZ.GVAL[2] >= op.y1 - .1 && v.y < op.y1, '윗막이 개구부 윗선을 덮는다'); const F = field(COLS); for (const x of [-2.35, 8.15]) { let y = 0; for (let z = LN.T + 2.2; z > LN.T - 1.0; z -= .05) { assert.ok(!F.blocked(x, z, y), `계단 ${x} ${z.toFixed(2)}`); y = F.support(x, z, y); } assert.equal(y, LN.SH); } assert.ok(STEPS.length >= 15);
});
test('벽 패드: 바닥에서 1.9m 남짓까지 덮고, 골대 뒤 · 코트 둘레 벽에 붙어 있다', () => {
  const P = of('GPAD'); assert.ok(P.length >= 18, String(P.length)); for (const p of P) { assert.ok(Math.abs(p.y - .12) < 1e-6); assert.ok(p.y + SZ.GPAD[2] > 1.85 && p.y + SZ.GPAD[2] < 2.0); assert.ok(!p.c, '얇은 패드는 충돌을 늘리지 않는다'); } assert.ok(P.filter(p => p.z > 19).length >= 12, '남쪽 골대 뒤');
});
test('창: 높은 창은 관중석 · 코트에서 손이 닿지 않는 높이에 있고 트러스 사이에 난다', () => {
  const E = WINS.filter(w => w.s === 'E'); assert.equal(E.length, 5); for (const w of E) { assert.ok(w.y0 >= STAND.rise * STAND.tiers + 2.0, String(w.y0)); assert.ok(!PLAN.VOL[0].truss.some(t => Math.abs(t - w.c) < w.w / 2), String(w.c)); }
});
test('기구실: 매트 · 뜀틀 · 공 수레 · 배구 지주와 그물 · 탁구대 · 허들 · 선반이 차 있고 반입문에서 셔터까지 길이 비어 있다', () => {
  const r = room('sto'), n = m => of(m).filter(k => roomAt(k.x, k.z) === r).length; for (const [m, c] of [['GMAT', 2], ['GVBX', 1], ['GBCG', 1], ['GVPL', 1], ['GTTB', 3], ['GHRD', 2], ['GHOL', 1], ['RKS1', 1], ['KSH1', 1]]) assert.ok(n(m) >= c, m); assert.ok(WALLS.flatMap(w => w.op).some(o => o.id === 'stoSh' && o.w >= 2.4));
  const F = field(COLS), gap = (x1, z1, x2, z2) => { for (let t = 0; t <= 1; t += .01) if (F.blocked(x1 + (x2 - x1) * t, z1 + (z2 - z1) * t, 0, .45)) return `${(x1 + (x2 - x1) * t).toFixed(1)},${(z1 + (z2 - z1) * t).toFixed(1)}`; return ''; }; assert.equal(gap(-13.2, -16.6, -10.2, -16.6), ''); assert.equal(gap(-10.2, -16.6, -10.2, -9.4), ''); assert.equal(gap(-10.2, -9.4, -6.0, -9.4), '');
});
test('충돌 상자 예산: 의자 156석에도 상자는 200개를 넘지 않고, 현관 캐노피 기둥 둘 말고는 모두 건물 자리 안에 있다', () => {
  assert.ok(COLS.length <= 200, String(COLS.length)); const out = COLS.filter(c => !(c.x1 >= -14.01 && c.x2 <= 14.01 && c.z1 >= -20.01 && c.z2 <= 20.01)); assert.equal(out.length, 2, JSON.stringify(out));
  for (const c of out) assert.ok(c.x1 > -16.3 && c.x2 < -15.9 && Math.abs(Math.abs((c.z1 + c.z2) / 2 - 15.3) - 1.95) < .01, JSON.stringify(c));   // 서쪽 현관 문 양옆
});
test('드로우콜 예산: 같은 모델은 묶어 그리므로 모델 종류 수가 곧 비용 — 80종 이하, 여닫는 문짝 말고는 따로 세우지 않는다', () => {
  const kinds = new Set(KIT.map(k => k.m)); assert.ok(kinds.size <= 80, String(kinds.size)); assert.ok(KIT.length > 300 && KIT.length / kinds.size > 4); assert.match(hall, /RIGGED = \/SM_FAC_\(HYDD\|LPND\)\$\//); assert.match(hall, /B\.models\.push\(/); assert.doesNotMatch(fd2, /function gym\(F\)/, '옛 체육관 장식은 걷어냈다');
});
