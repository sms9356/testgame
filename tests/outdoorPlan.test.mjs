// 야외 자리표 (outdoorPlan.js): 겹치지 않고, 길 · 문 · 등을 막지 않고, 조사 지점 이름이 그대로이고, 보여야 할 곳에서 보인다
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, existsSync } from 'node:fs';
const rd = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const O = await import('../outdoorPlan.js'), { NET, LAMPS, DOOR_FRONT, TACTILE } = await import('../streetPlan.js'), Y = await import('../yardPlan.js');
const fac = rd('facilityRebuild.js'), i = fac.indexOf('export const ZONES = {'), a = fac.indexOf('{', i), { SITE: CAFE } = await import('../cafePlan.js'), G = await import('../gymPlan.js'), A = await import('../audPlan.js'), P = await import('../poolPlan.js');
const ZONES = new Function('CAFE_SITE', 'GYM_SITE', 'POOL_SITE', 'AUD_SITE', 'return ' + fac.slice(a, fac.indexOf('\n};', a) + 2))(CAFE, G.SITE, P.SITE, A.SITE);
const B = [...Object.entries(ZONES).map(([k, Z]) => [k, Z.cx - Z.W / 2, Z.cx + Z.W / 2, Z.cz - Z.D / 2, Z.cz + Z.D / 2]), ['main', -50, 50, -3.7, 10.5], ['annex', -32, 26, -30.5, -16], ['store', 58.3, 68.7, 14.2, 21.9], ['guard', 5, 14.3, 62, 67.2], ['baseball', 72, 96, -5, 21.06], ['basket', 51, 65, -1.5, 13.5], ['tennis', 49, 65, 28, 48]];
const S = JSON.parse(rd('tests/fixtures/outdoorSolids.json')), FT = O.footprints(), C = O.outdoorColliders();
const hit = (p, q, m = 0) => p[0] < q[1] + m && p[1] > q[0] - m && p[2] < q[3] + m && p[3] > q[2] - m, gone = c => O.REMOVE.some(r => !r.nocol && c[0] > r.at[0] - .3 && c[1] < r.at[1] + .3 && c[2] > r.at[2] - .3 && c[3] < r.at[3] + .3), box = c => [c.x1, c.x2, c.z1, c.z2];

test('새 시설은 건물 · 담 · 서로 · 지금 서 있는 것(나무 · 등 · 의자 · 조회대)과 겹치지 않는다', () => {
  for (const [n, ...r] of FT) { assert.ok(r[0] > -113 && r[1] < 113 && r[2] > -100 && r[3] < 69.4, n + ' 담장');
    for (const [b, ...q] of B) assert.ok(!hit(r, q), `${n} ↔ ${b}`); for (const q of Y.FOOT) assert.ok(!hit(r, q, 1.5), `${n} ↔ 조회대 · 관중석`);
    for (const q of S.cols) if (!gone(q)) assert.ok(!hit(r, q, .05), `${n} ↔ ${q}`); }
  FT.forEach((p, k) => FT.slice(k + 1).forEach(q => assert.ok(!hit(p.slice(1), q.slice(1), .1), `${p[0]} ↔ ${q[0]}`)));
});
test('길 · 문 · 점자블록 · 가로등을 막지 않는다 (앞마당 화분 줄만 벽 쪽에 붙고 2 m 넘게 남는다)', () => {
  for (const [n, ...r] of FT) { const pots = n.startsWith('fill_pots'); for (const q of [...NET, ...O.PAVE]) if (hit(r, q)) { if (n === 'od_booth') continue; assert.ok(pots && q[4] === 'plaza' && q[3] - r[3] > 2, `${n} 길 ${q}`); }
    for (const q of TACTILE) assert.ok(!hit(r, q, .3), n + ' 점자블록'); for (const l of LAMPS) if (l[4] !== 'canopy') assert.ok(!hit(r, [l[0] - .16, l[0] + .16, l[1] - .16, l[1] + .16], .15), `${n} 등 ${l}`); for (const [x, z] of DOOR_FRONT) assert.ok(!hit(r, [x, x, z, z], 1.6), `${n} 문 앞 ${x},${z}`); }
  for (const l of LAMPS) if (l[4] !== 'canopy') for (const q of O.PAVE) assert.ok(!hit([l[0], l[0], l[1], l[1]], q), '새 포장 위 등 ' + l);
});
test('새 포장은 있던 길에 이어지고 물건 앞에 설 자리가 있다', () => {
  const t = (p, q) => hit(p, q, .05), seen = new Set(), go = O.PAVE.map((p, k) => (NET.some(q => t(p, q)) ? k : -1)).filter(k => k >= 0); go.forEach(k => seen.add(k)); while (go.length) { const c = go.pop(); O.PAVE.forEach((q, k) => { if (!seen.has(k) && t(O.PAVE[c], q)) { seen.add(k); go.push(k); } }); }
  assert.equal(seen.size, O.PAVE.length); for (const p of O.PAVE) { assert.ok(Math.min(p[1] - p[0], p[3] - p[2]) >= 1.6 - 1e-9, '너비 ' + p); for (const [b, ...q] of B) assert.ok(!hit(p, q), `${b} ${p}`); }
});
// 사람(반지름 .32 = game.js collide)이 갈 수 있는 곳: 0.1 m 칸을 퍼져 나간다 (yardPlan.js 의 규칙: h ≤ .34 면 올라선다)
const R0 = .32; function reach(x1, x2, z1, z2, from, to) {
  const q = .1, nx = Math.round((x2 - x1) / q), nz = Math.round((z2 - z1) / q), W = [...C.map(box).filter((_, k) => !(C[k].h != null && C[k].h <= .34)), ...S.cols.filter(c => !gone(c)), ...B.filter(b => !/baseball|basket|tennis|store/.test(b[0])).map(b => b.slice(1)), [58.66, 68.34, 14.8, 21.44]].filter(c => hit(c, [x1, x2, z1, z2], 1));
  const ok = (i, k) => { const x = x1 + i * q, z = z1 + k * q; return !W.some(c => { const dx = Math.max(c[0] - x, 0, x - c[1]), dz = Math.max(c[2] - z, 0, z - c[3]); return dx * dx + dz * dz < R0 * R0; }); };
  const at = ([x, z]) => [Math.round((x - x1) / q), Math.round((z - z1) / q)], s = at(from), g = at(to), see = new Set([s[0] * 9999 + s[1]]), go = [s]; if (!ok(...s)) return 'start'; let best = 9;
  while (go.length) { const [i, k] = go.pop(); best = Math.min(best, Math.hypot(i - g[0], k - g[1]) * q); for (const [di, dk] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = k + dk, key = a * 9999 + b; if (a < 0 || b < 0 || a > nx || b > nz || see.has(key) || !ok(a, b)) continue; see.add(key); go.push([a, b]); } } return best; }
test('조사 지점마다 길에서 걸어가 손이 닿는다 · 공중전화는 문턱까지 들어선다', () => {
  const start = { od_sejong: [-14, 25], od_admiral: [-28.4, 32], od_girl: [70.5, 25], od_clock: [33, 13], od_motto: [-20, 61], od_donor: [36.6, 41.5], east_payphone: [55, 19], plazaboard: [-46.7, -14.7], plazawater: [-46.7, -14.7], plazarecycle: [-46.7, -14.7] };
  for (const p of O.PROPS) { const f = start[p.k]; assert.ok(f, p.k); const d = reach(Math.min(f[0], p.x) - 5, Math.max(f[0], p.x) + 5, Math.min(f[1], p.z) - 5, Math.max(f[1], p.z) + 5, f, [p.x, p.z]); assert.ok(d < p.r - .4, `${p.k} ${d}`); }
  assert.ok(reach(52, 60, 15, 22, [55, 19], [O.BOOTH.x - .42, O.BOOTH.z]) < .12, '부스 문턱'); assert.ok(reach(35, 45, 38, 45, [35.6, 41.5], [40, 41.5]) < .12, '등나무 쉼터 안'); assert.ok(reach(-56, -46, -22, -15, [-46.7, -17], [-51.6, -18.2]) < .12, '서북 등나무 쉼터 안');
});
test('소방차 · 순환로: 차가 다니는 길과 그 옆 0.3 m 에는 아무것도 없다', () => { for (const [n, ...r] of FT) for (const q of NET) if (q[4] === 'road') assert.ok(!hit(r, q, .3), `${n} ${q}`); });
test('보여야 할 곳에서 보인다: 정문 → 세종대왕상 · 시계탑, 현관 · 운동장 → 시계탑', () => {
  const T = [[Y.STAND.x1, Y.STAND.x2, Y.standBack, Y.STAND.zF], [Y.PODIUM.x1, Y.PODIUM.x2, Y.PODIUM.z1, Y.PODIUM.z2], ...B.filter(b => !/baseball|basket|tennis/.test(b[0])).map(b => b.slice(1)), ...O.TREES.map(([, x, z]) => [x - 1, x + 1, z - 1, z + 1])];
  const clear = ([x, z], o) => { for (let t = 0; t < .97; t += .004) { const a = x + (o.x - x) * t, b = z + (o.z - z) * t; const w = T.find(q => a > q[0] && a < q[1] && b > q[2] && b < q[3]); if (w) return String(w); } return true; };
  assert.equal(clear([0, 68], O.SEJONG), true); assert.equal(clear([0, 58], O.SEJONG), true); assert.equal(clear([0, 58], O.CLOCK), true); assert.equal(clear([-3, 12.2], O.CLOCK), true); assert.equal(clear([0, 40], O.CLOCK), true); assert.equal(clear([-28.4, 45], O.ADMIRAL), true); assert.equal(clear([70, 24], O.GIRL), true);
  assert.ok(Math.hypot(O.SEJONG.x - O.ADMIRAL.x, O.SEJONG.z - O.ADMIRAL.z) > 20, '두 동상은 떨어져 선다');
});
test('조사 지점: 옛 이름 · 글은 그대로, 새 이름은 겹치지 않는다. 다른 조사 지점과 손이 다투지 않는다', () => {
  const src = ['game.js', 'megaCampus15000.js', 'outdoorPlan.js'].map(rd).join('\n'), g = rd('game.js'), ks = O.PROPS.map(p => p.k); assert.equal(new Set(ks).size, ks.length);
  for (const p of O.PROPS) { if (p.old) { assert.ok(src.includes(`k: '${p.k}'`) && src.includes(p.label), p.k); assert.ok(g.includes(`'${p.k}'`), p.k + ' 처리'); } else assert.match(p.k, /^od_/);
    for (const [k, x, z] of S.props) if (k !== p.k && !O.PROPS.some(q => q.k === k)) assert.ok(Math.hypot(p.x - x, p.z - z) > 1.8, `${p.k} ↔ ${k}`); }
  for (const r of O.REMOVE) if (r.keepProp) assert.ok(ks.includes(r.keepProp), r.id); const b = O.PROPS.find(p => p.k === 'east_payphone'); assert.ok(b.x > 54 && b.x < 58.66 && b.z > 14.5 && b.z < 21.5, '공중전화는 매점 옆');
  for (const k of ['east_payphone', 'plazaboard', 'plazawater', 'plazarecycle']) assert.ok(ks.includes(k));
});
test('새긴 글: 네 언어가 모두 있고 쓰지 않기로 한 말이 없다 · 교훈은 하나', () => {
  for (const [k, t] of Object.entries(O.TEXT)) { assert.equal(t.plate.length, 4, k); for (const L of t.plate) { assert.equal(L.length, t.plate[0].length, k); L.forEach(q => assert.ok(q.trim())); } if (t.say) assert.equal(t.say.length, 4, k); const all = JSON.stringify(t); assert.doesNotMatch(all, /1998|10년|해마다|매년|시신|시체|\bbody\b|\bbones?\b/i, k); }
  for (const p of O.PROPS) if (p.text) assert.ok(O.TEXT[p.text].say, p.k); for (const t of O.TREE_TAGS) assert.ok(O.TEXT[t[3]]); for (const f of O.FILL) if (f[0] === 'motto' || f[0] === 'name') assert.ok(O.TEXT[f[4]]); assert.ok(rd('facExhibit.js').includes(O.TEXT.motto.plate[0][0]));
  for (const f of ['en', 'ja', 'zh']) { const d = JSON.parse(rd(`lang/${f}.json`)), n = { en: 1, ja: 2, zh: 3 }[f]; for (const p of O.PROPS) assert.ok(d[p.label], f + ' ' + p.label); for (const [l] of O.LABELS) assert.ok(d[l], f + ' ' + l); for (const t of Object.values(O.TEXT)) { t.plate[0].forEach((q, k) => { if (/[가-힣]/.test(q)) assert.equal(d[q], t.plate[n][k], f + ' ' + q); }); if (t.say) assert.equal(d[t.say[0]], t.say[n], f); } }
});
test('크기: 목표대로 (좌상 1.5 + 받침 1.4 · 입상 1.9 + 1.7 · 소녀 1.0 + .8 · 부스 .95 × 2.35 · 시계탑 6.5 / 받침 4.5 이하)', () => {
  assert.deepEqual([O.SEJONG.fig.H, O.SEJONG.base.H, O.ADMIRAL.fig.H, O.ADMIRAL.base.H, O.GIRL.fig.H, O.GIRL.base.H, O.BOOTH.W, O.BOOTH.H, O.CLOCK.H], [1.5, 1.4, 1.9, 1.7, 1, .8, .95, 2.35, 6.5]); assert.ok(O.CLOCK.ring.r * 2 <= 4.5);
  const L = JSON.parse(rd('tools/cad/outdoor_outline.json')); for (const [k, o] of [['sejong', O.SEJONG], ['admiral', O.ADMIRAL], ['girl', O.GIRL]]) for (const v of ['front', 'side', 'back']) { const y = L[k][v].map(p => p[1]); assert.ok(Math.abs(Math.max(...y) - o.fig.H) < .02, k + v); }
});
test('비켜 갈 곳: 시설 바닥은 모두 KEEP 안, 길에는 KEEP 이 걸치지 않는다', () => {
  for (const o of [O.SEJONG, O.ADMIRAL, O.GIRL, O.BOOTH, O.CLOCK, ...O.ARBORS]) assert.ok(O.inOutdoorFoot(o.x, o.z), o.id); for (const [n, ...r] of FT) if (!/^tree|bikeRack|pots/.test(n)) assert.ok(O.KEEP.some(k => k[0] <= r[0] && k[1] >= r[1] && k[2] <= r[2] && k[3] >= r[3]), n);
  for (const k of O.KEEP) for (const q of NET) if (!O.PAVE.some(p => String(p) === String(q))) assert.ok(!hit(k, q, -.12), `${k} ↔ ${q}`); for (const s of ['sejong', 'admiral', 'girl', 'clock']) for (const [, x, z] of O.FLOWERS()[s]) assert.ok(O.inOutdoorFoot(x, z, -.15), s + x + ',' + z);
});
test('치울 것: 아직 남은 것은 적은 그대로 찾을 수 있고, 딸린 파일은 다른 곳에서 쓰지 않는다', () => {
  for (const r of O.REMOVE) { const t = rd(r.file), there = t.includes(r.find); if (r.asset) { const n = r.asset.split('/').pop().replace('.glb', ''); if (!there) assert.ok(!existsSync(new URL('../' + r.asset, import.meta.url)), r.asset + ' 이 남았다'); for (const f of ['world.js', 'game.js', 'modelBounds.js', 'sw.js', 'facilityRebuild.js', 'campusRelayout.js']) assert.ok(!rd(f).includes(n), f + ' ' + n); } }
});
