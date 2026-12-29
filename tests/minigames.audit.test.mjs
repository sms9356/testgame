// 미니게임 점검: 진짜 minigames.js 를 가짜 브라우저(tools/minigames/fakeDom.mjs)에서 돌려, 놀이마다 실제 키 · 마우스 이벤트로 이기고 지고 닫아 본다
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import * as THREE from '../vendor/three.module.js';
import { createEnv } from '../tools/minigames/fakeDom.mjs'; import { KINDS } from '../tools/minigames/kinds.mjs';
import { SOLVE, slideTable, ringPath, fusePress, valvePath, mazePath } from '../tools/minigames/solvers.mjs';
const IDS = Object.keys(KINDS), kindOf = id => KINDS[id].kind || id, settle = async () => { for (let i = 0; i < 4; i++) await null; };
const open = (env, id, extra) => { const o = { ...KINDS[id].opts(), ...extra }, st = env.run(kindOf(id), o); return [st, o]; };
const clean = (env, base, msg) => { env.step(240); const lk = env.leaks(); lk.gl = Math.min(lk.gl, 1); assert.deepEqual(lk, { ...base, gl: lk.gl }, msg + ' — 닫은 뒤 남은 타이머 · 루프 · 이벤트 · WebGL'); };
const status = env => env.doc.getElementById('mgStatus').textContent;

for (const [fps, gl] of [[60, true], [30, true], [144, true], [60, false]]) test(`모든 놀이를 실제 입력으로 이긴다 · ${fps}프레임${gl ? '' : ' · WebGL 없는 PC'}`, async () => {
  const env = await createEnv({ gl, seed: 11 + fps }), base = env.leaks();
  for (const id of IDS) {
    env.stats.warns.length = 0; env.stats.draws = 0; env.stats.renders = 0;
    const [st, o] = open(env, id); env.step(800, fps); assert.ok(!st.done, `${id}: 손대기 전에 끝났다`);
    assert.ok(env.stats.draws + env.stats.renders + env.doc.getElementById('mgBody').children.length > 0, `${id}: 아무것도 그리지 않았다`);
    SOLVE[kindOf(id)](env, st, fps, o); env.step(3500, fps); await settle();
    assert.equal(st.ok, true, `${id}: 이기지 못했다 (${status(env)})`); assert.equal(env.doc.getElementById('mg').classList.contains('show'), false); assert.deepEqual(env.stats.warns, [], id);
    clean(env, base, id);
  }
});
test('가만히 두면 이기지 않고, Esc · 포기 단추로 바로 닫히며 흔적이 없다', async () => {
  const env = await createEnv({ seed: 5 }), base = env.leaks();
  for (const id of IDS) for (const how of ['Escape', 'button']) {
    const [st] = open(env, id); env.step(how === 'button' ? 15000 : 1200, 30); await settle(); assert.notEqual(st.ok, true, `${id}: 가만히 있었는데 이겼다`);
    if (!st.done) { how === 'button' ? env.doc.getElementById('mgCancel').onclick() : env.tap('Escape'); await settle(); assert.equal(st.ok, false, id); }
    clean(env, base, id);
  }
});
test('질 수 있는 놀이는 지면 false 로 끝난다', async () => {
  const env = await createEnv({ seed: 9, gl: false }), base = env.leaks(), rep = (n, f, ms = 60) => { for (let i = 0; i < n && env.MG.active; i++) { f(i); env.step(ms, 60); } };
  const LOSE = {
    pipes: () => env.step(125000, 20), rings: () => rep(30, i => env.tap(i % 2 ? 'ArrowLeft' : 'ArrowRight')), fuse: () => rep(40, () => env.tap('Space')),
    timing: () => rep(200, () => { const T = env.MG.tm; if (Math.abs(T.pos - T.zone) > T.w) { env.tap('Space'); env.step(200); } }, 30),
    simon: () => rep(200, () => { const H = env.MG.sm; if (!H.busy) env.tap('Digit' + ((H.seq[0] + 1) % 4 + 1)); }, 120),
    ouija: () => { env.tap('Digit1'); env.key('Space'); env.step(500); env.keyUp('Space'); env.step(2500); },
    memory: () => { const D = env.MG.mm.deck; for (let i = 0; i < 14 && env.MG.active; i++) { const a = D.findIndex(d => !d.done), b = D.findIndex((d, k) => !d.done && d.ic !== D[a].ic); for (const t of [a, b]) { rep(14, () => env.tap('ArrowLeft'), 0); for (let k = 0; k < t; k++) env.tap('ArrowRight'); env.tap('Space'); } env.step(900); } },
    lockpick: () => { rep(6, () => env.tap('KeyE'), 0); env.key('Space'); env.keyUp('Space'); rep(400, i => { env.key('KeyE'); env.key('Space'); env.step(2800, 30); env.keyUp('Space'); env.tap('KeyQ'); env.tap('KeyE'); env.tap(i % 6 < 5 ? 'KeyD' : 'KeyA'); if (i % 6 === 5) rep(5, () => env.tap('KeyA'), 0); }, 0); },
  };
  for (const id in LOSE) { const [st] = open(env, id); env.step(100); LOSE[id](); env.step(1500); await settle(); assert.equal(st.ok, false, `${id}: 져야 하는데 ${st.ok} (${status(env)})`); clean(env, base, id); }
  // 매점 자판기처럼 지는 조건이 없는 놀이는 여기서 빠진다. 창고 미로 · 낚시는 아래에서 따로 본다
  const [st] = open(env, 'maze'); const H = env.MG.mz; H.gh.wake = 0; H.gh.x = H.pl.x; H.gh.y = H.pl.y; env.step(1500); await settle(); assert.equal(st.ok, false, '경비원과 부딪히면 잡힌다'); clean(env, base, 'maze');
});
test('앞 판의 예약이 다음 판을 건드리지 않는다 · 두 번 이어 열기 · 열린 채 또 열기', async () => {
  const env = await createEnv({ seed: 3 }), base = env.leaks();
  for (const id of IDS) {
    const [a, o] = open(env, id); env.step(300); SOLVE[kindOf(id)](env, a, 60, o);   // 이긴 직후(닫히기 전)에 Esc → 정해진 결과 그대로
    env.step(40); if (env.MG.active) { env.tap('Escape'); env.step(700); } await settle(); assert.equal(a.ok, true, `${id}: 이긴 뒤 Esc 를 눌러도 이긴 것`);
    const [b] = open(env, id); env.step(1500); await settle(); assert.equal(b.ok, null, `${id}: 다시 열었더니 저절로 끝났다`);
    const c = env.run('circuit', {}); await settle(); assert.equal(c.ok, false, '열려 있는 동안 다른 놀이는 열리지 않는다'); assert.equal(b.ok, null);
    env.tap('Escape'); await settle(); clean(env, base, id);
  }
});
test('대안 1 선긋기로 갈아타도 약속이 이어지고 앞 놀이가 남지 않는다', async () => {
  const env = await createEnv({ seed: 4 }), base = env.leaks();
  for (const id of IDS.filter(k => k !== 'sketchLine')) {
    const [st] = open(env, id); env.step(500); const gl0 = env.stats.gl, b = env.doc.querySelectorAll('#mgAltBar button')[0]; b.onclick(); env.step(300);
    assert.ok(env.stats.gl <= 2, `${id}: 앞 놀이의 WebGL 이 남았다 (${gl0} → ${env.stats.gl})`); assert.equal(st.ok, null);
    SOLVE.sketchLine(env, st, 60); env.step(1500); await settle(); assert.equal(st.ok, true, id); clean(env, base, id);
  }
  // 손으로 긋기: 점선을 따라 끌면 이어지고, 서 있는 점만 눌러서는 이어지지 않는다
  const [st] = open(env, 'sketchLine'), cv = env.doc.querySelector('canvas.mgCanvas:not([data-own3d])'), P = [[68, 224], [142, 112], [232, 72], [324, 116], [392, 220], [230, 236]];
  env.click(cv, ...P[0]); env.step(100); assert.ok(!/1 \/ 5/.test(status(env))); env.mouse('pointerdown', cv, ...P[0]); for (let i = 1; i < 6; i++) for (let k = 1; k <= 8; k++) env.mouse('pointermove', cv, P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k / 8, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k / 8);
  env.mouse('pointerup', cv, ...P[5]); env.step(1500); await settle(); assert.equal(st.ok, true);
});
test('무작위 문제 500판이 모두 풀린다', async () => {
  const env = await createEnv({ gl: false }), T = slideTable(); let far = 0; assert.equal(T.size, 181440);
  const quick = (id, seed, f) => { env.seed(seed * 2654435761); open(env, id); f(env.MG); env.tap('Escape'); };
  const reach = (H, r0, out) => { const D = [[1, -1, 0, 4], [2, 0, 1, 8], [4, 1, 0, 1], [8, 0, -1, 2]], seen = new Set([r0 + ',0']), q = [[r0, 0]]; assert.ok(H.sol[r0][0] & 8); while (q.length) { const [y, x] = q.shift(); for (const [b, dy, dx, o] of D) { const ny = y + dy, nx = x + dx; if (H.sol[y][x] & b && H.sol[ny] && H.sol[ny][nx] & o && !seen.has(ny + ',' + nx)) { seen.add(ny + ',' + nx); q.push([ny, nx]); } } } return seen; };
  const turns = (a, b) => { for (let k = 0; k < 4; k++) { if (a === b) return true; a = ((a << 1) | (a >> 3)) & 15; } return false; };
  for (let s = 1; s <= 500; s++) {
    quick('circuit', s, ({ ci: H }) => { assert.ok(!H.won); assert.ok(reach(H, H.r0).has(H.r1 + ',' + (H.C - 1)) && H.sol[H.r1][H.C - 1] & 2, 'circuit ' + s); H.grid.forEach((r, y) => r.forEach((m, x) => assert.ok(turns(m, H.sol[y][x])))); });
    quick('pipes', s, ({ pp: H }) => { const seen = reach(H, H.cur.y); assert.ok([...Array(H.R).keys()].filter(y => seen.has(y + ',' + (H.C - 1)) && H.sol[y][H.C - 1] & 2).length >= 2, 'pipes ' + s); H.grid.forEach((r, y) => r.forEach((m, x) => assert.ok(turns(m, H.sol[y][x])))); });
    quick('slide', s, ({ sl: H }) => { const k = H.t.join(''); assert.ok(T.has(k) && k !== '012345678', 'slide ' + s); });
    quick('rings', s, ({ rg: H }) => { const p = ringPath(H.off, H.target, H.N); assert.ok(p && p.length > 0 && p.length <= 14, `rings ${s}: ${p && p.length}번`); far = Math.max(far, p.length); });
    quick('fuse', s, ({ fu: H }) => { const p = fusePress(H.on); assert.ok(p && p.length > 0 && p.length + 6 <= H.max, `fuse ${s}: ${p && p.length} / ${H.max}`); });
    quick('maze', s, ({ mz: H }) => { const a = mazePath(H.wall, [1, 1], H.key), b = mazePath(H.wall, H.key, H.exit); assert.ok(a && b && a.length > 3, 'maze ' + s); assert.ok(mazePath(H.wall, [1, 1], [H.gh.x | 0, H.gh.y | 0]).length > 5, '시작하자마자 마주치지 않는다'); });
    quick('oscilloscope', s, ({ os: { s: o } }) => { assert.ok(o.tf >= .8 && o.tf <= 4.8 && o.ta >= 18 && o.ta <= 98 && Math.abs(o.tf - o.uf) >= .6); });
    quick('tune', s, ({ tn: { s: o } }) => { assert.ok(o.targetF > .05 && o.targetF < .95 && o.targetG > .05 && o.targetG < .95 && Math.abs(o.f - o.targetF) > .1); });
    quick('filmFocus', s, ({ ff: { s: o } }) => { assert.ok(Math.hypot(o.uf - o.tf, o.ut - o.tt) > .13 && o.tf > .1 && o.tt < .9); });
    quick('cassetteSplice', s, ({ cs: { s: o } }) => { assert.ok(o.targetAz > .1 && o.targetAz < .9 && Math.abs(o.az - o.targetAz) > .1); });
    quick('memory', s, ({ mm: { deck } }) => { const n = {}; deck.forEach(d => { n[d.ic] = (n[d.ic] || 0) + 1; }); assert.ok(Object.values(n).every(v => v === 2)); });
    quick('order', s, ({ od }) => { assert.ok(od.cur.some((v, i) => v !== i) && od.cur.slice().sort().join() === '0,1,2,3,4'); });
  }
  const v = valvePath([24, 72, 30]); assert.ok(v && v.length <= 8, '수압 밸브 ' + (v && v.length) + '번');
});
test('처음 하는 사람도 해볼 만하다: 어설픈 손으로도 자주 이긴다', async () => {
  const env = await createEnv({ gl: false });
  const rate = async (n, id, play) => { let w = 0; for (let s = 1; s <= n; s++) { env.seed(s * 7919); const [st, o] = open(env, id); env.step(300, 60); play(st, o); env.step(2500, 60); await settle(); if (st.ok) w++; if (env.MG.active) { env.tap('Escape'); await settle(); } } return w / n; };
  // 짝 맞추기: 본 카드를 넷 중 셋만 기억하는 사람
  for (const id of ['memory', 'memory7']) { const r = await rate(40, id, () => { const D = env.MG.mm.deck, mem = new Map(); let r1 = 77; const rnd = () => (r1 = (r1 * 16807) % 2147483647) / 2147483647, go = t => { for (let k = 0; k < D.length; k++) env.tap('ArrowLeft'); for (let k = 0; k < t; k++) env.tap('ArrowRight'); env.tap('Space'); if (rnd() < .75) mem.set(t, D[t].ic); };
      for (let i = 0; i < 40 && env.MG.active && D.some(d => !d.done); i++) { const free = D.map((d, k) => k).filter(k => !D[k].done), known = free.find(k => mem.has(k) && free.some(j => j !== k && mem.get(j) === mem.get(k))), a = known ?? (free.find(k => !mem.has(k)) ?? free[0]); go(a); const m = free.find(k => k !== a && mem.get(k) === D[a].ic), rest = free.filter(k => k !== a && !mem.has(k)), b = m ?? rest[(rnd() * rest.length) | 0] ?? free.find(k => k !== a); go(b); env.step(700, 30); } }); assert.ok(r >= .6, `${id} ${r}`); }
  // 타이밍: 100ms 늦게 누르는 사람 (±45ms 흔들림)
  const t = await rate(60, 'timing', st => { let k = 0; for (let i = 0; i < 3000 && !st.done; i++) { const T = env.MG.tm; if (Math.abs(T.pos - T.zone) < T.w * .5) { env.step(20 + (k++ * 31) % 70, 120); env.tap('Space'); env.step(500, 60); } else env.step(8, 120); } }); assert.ok(t >= .6, '타이밍 ' + t);
  // 미로: 경비원이 가까우면 불을 끄는 사람
  const m = await rate(20, 'maze', (st, o) => SOLVE.maze(env, st, 60, o)); assert.ok(m >= .85, '미로 ' + m);
  // 낚시 · 배관: 여유 시간 안에 끝난다
  const f = await rate(10, 'fishing', (st, o) => SOLVE.fishing(env, st, 60, o)); assert.ok(f >= .9, '낚시 ' + f);
});
test('같은 시간 누르면 30 · 144 프레임에서 같은 결과', async () => {
  const run = async fps => { const env = await createEnv({ gl: false }), out = []; env.seed(42); open(env, 'tune'); env.key('KeyD'); env.step(1000, fps); env.keyUp('KeyD'); out.push(env.MG.tn.s.f); env.tap('Escape');
    env.seed(42); open(env, 'hoopShot'); env.key('Space'); env.step(500, fps); env.keyUp('Space'); out.push(env.MG.hp.s.pwr); env.key('KeyW'); env.tap('Escape'); env.seed(42); open(env, 'maze'); const H = env.MG.mz; env.key(H.wall[1][2] ? 'KeyS' : 'KeyD'); env.step(400, fps); out.push(H.pl.x + H.pl.y); env.tap('Escape');
    env.seed(42); open(env, 'oscilloscope'); env.key('KeyW'); env.step(400, fps); out.push(env.MG.os.s.ua / 20); env.tap('Escape'); env.seed(42); open(env, 'timing'); env.step(500, fps); out.push(env.MG.tm.pos); env.tap('Escape'); return out; };
  const [a, b] = [await run(30), await run(144)]; a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < .1, `${i}: ${v} / ${b[i]}`));
});
test('창이 뒤로 가면 누르고 있던 키를 놓고, 결과가 정해진 뒤의 클릭은 받지 않는다', async () => {
  const env = await createEnv({ gl: false, seed: 8 }); const [s1] = open(env, 'maze'), H = env.MG.mz; env.key(H.wall[1][2] ? 'KeyS' : 'KeyD'); env.step(200); env.win.dispatchEvent(new env.E.Event('blur')); const p = [H.pl.x, H.pl.y]; env.step(500); assert.deepEqual([H.pl.x, H.pl.y], p); env.tap('Escape'); await settle(); assert.equal(s1.ok, false);
  const [st, o] = open(env, 'timing'); SOLVE.timing(env, { get done() { return /3\/3/.test(status(env)) || !env.MG.active; } }, 60, o); const cv = env.doc.querySelector('canvas'); for (let i = 0; i < 6 && env.MG.active; i++) env.click(cv, 5, 5); env.step(2000); await settle(); assert.equal(st.ok, true);
});
test('3D 화면을 누르면 보이는 그 자리가 눌린다', async () => {
  const env = await createEnv({ seed: 2 }); const seenK = [];
  for (const id of IDS) {
    const [st] = open(env, id); env.step(200); const c = env.doc.querySelector('canvas.mgCanvas:not([data-own3d])'), d3 = env.doc.querySelector('canvas.mgCanvas[data-own3d]'), hi = env.doc.querySelector('canvas.mgHi');
    if (c && d3 && hi) { const [sc, cam] = d3._last; let scr = null; sc.traverse(o => { if (o.isMesh && o.material.map && o.material.map.image === hi) scr = o; }); assert.ok(scr, id); let got = null; c.addEventListener('mousemove', e => { got = [e.clientX, e.clientY]; });
      for (const [u, v] of [[.1, .15], [.5, .5], [.9, .85]]) { const w = scr.parent.localToWorld(new THREE.Vector3((u - .5) * 1.6, (.5 - v) * 1.6 * c.height / c.width, scr.position.z)).project(cam); assert.ok(Math.abs(w.x) < 1 && Math.abs(w.y) < 1, `${id}: 화면 모서리가 창 밖`); env.mouse('mousemove', d3, (w.x + 1) / 2 * d3.width, (1 - w.y) / 2 * d3.height); assert.ok(got && Math.hypot(got[0] - u * c.width, got[1] - v * c.height) < 2, `${id}: ${got} ≠ ${u * c.width},${v * c.height}`); } seenK.push(id); }
    if (!st.done) env.tap('Escape');
  }
  assert.ok(seenK.length >= 15, seenK.join());
});
test('손가락: 캔버스를 끌면 마우스로 바뀌고, 키가 필요한 놀이에는 화면 단추가 나온다', async () => {
  const env = await createEnv({ gl: false, seed: 6 }), base = env.leaks(); const [st] = open(env, 'filmFocus'), cv = env.doc.querySelector('canvas.mgCanvas'); env.step(100); env.mouse('pointerdown', cv, 100, 100, { pointerType: 'touch', pointerId: 7 }); env.mouse('pointermove', cv, 230, 145, { pointerType: 'touch', pointerId: 7 }); assert.ok(Math.abs(env.MG.ff.s.uf - .5) < .01); env.mouse('pointerup', cv, 230, 145, { pointerType: 'touch', pointerId: 7 }); env.tap('Escape'); await settle(); assert.equal(st.ok, false);
  const [s2] = open(env, 'maze'); env.step(100); const H = env.MG.mz, code = H.wall[1][2] ? 'ArrowDown' : 'ArrowRight', b = env.doc.querySelector(`#mgKeys button[data-code="${code}"]`); assert.ok(b, '한 번 손을 대면 다음 놀이부터 화면 단추가 처음부터 있다'); const x0 = H.pl.x + H.pl.y; env.mouse('pointerdown', b, 5, 5, { pointerType: 'touch' }); env.step(300); env.mouse('pointerup', b, 5, 5, { pointerType: 'touch' }); const x1 = H.pl.x + H.pl.y; assert.ok(x1 > x0 + .3); env.step(300); assert.equal(H.pl.x + H.pl.y, x1, '떼면 멈춘다'); env.tap('Escape'); await settle(); assert.equal(s2.ok, false); clean(env, base, '화면 단추');
});
test('게임패드: 십자키 · 스틱 · A 로 조작하고 B 로 닫는다. 놀이를 연 A 는 다시 떼었다 눌러야 듣는다', async () => {
  const pads = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }, env = await createEnv({ gl: false, seed: 6, pads }), base = env.leaks(), press = (i, ms = 60) => { pads.buttons[i].pressed = true; env.step(ms); pads.buttons[i].pressed = false; env.step(40); };
  let [st] = open(env, 'fuse'); env.step(100); press(15); assert.equal(env.MG.fu.cur.x, 1); press(3); assert.equal(env.MG.fu.used, 1); env.hover = env.doc.querySelector('canvas'); press(0); assert.equal(env.MG.fu.used, 2, 'A = 커서 자리 누르기'); press(1); await settle(); assert.equal(st.ok, false, 'B = 닫기'); clean(env, base, 'fuse');
  pads.buttons[0].pressed = true; [st] = open(env, 'fuse'); env.step(300); assert.equal(env.MG.fu.used, 0); pads.buttons[0].pressed = false; env.step(50); env.hover = env.doc.querySelector('canvas'); press(0); assert.equal(env.MG.fu.used, 1); press(1);
  [st] = open(env, 'maze'); env.step(60); const H = env.MG.mz; pads.axes[H.wall[1][2] ? 1 : 0] = 1; env.step(300); pads.axes = [0, 0, 0, 0]; env.step(30); assert.ok(H.pl.x + H.pl.y > 3.4); press(1); await settle(); clean(env, base, 'maze');
});
test('움직임 줄이기를 켜면 떨림 · 깜박임이 없고, 색만으로 알아야 하는 신호가 없다', async () => {
  const env = await createEnv({ classes: 'reduce-motion', seed: 12 }); const [st, o] = open(env, 'filmFocus'); SOLVE.filmFocus(env, st, 60, o); env.step(1500); await settle(); assert.equal(st.ok, true);
  const css = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8'); assert.match(css, /#mgStatus\.ok:before\{content:'✓ '\}#mgStatus\.err:before\{content:'✕ '\}/); assert.match(css, /body\.reduce-motion #mg\.show > \.win[^{]*\{animation:none\}/);
  open(env, 'maze'); env.stats.text.length = 0; env.step(100); assert.ok(env.stats.text.includes('출구')); env.tap('Escape'); open(env, 'pipes'); env.stats.text.length = 0; env.step(100); assert.ok(env.stats.text.includes('배출')); env.tap('Escape');
});
test('성공 · 실패 테두리가 공통 창 스타일에 덮이지 않는다', () => {
  // uiDesign.css 가 .overlay>.win 의 테두리 · 그림자를 !important 로 못박는다 → 놀이 창의 신호도 !important 여야 이긴다 (선택자는 #mg 가 더 세다)
  const rd = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), base = rd('uiDesign.css').match(/\.overlay>\.win\{([^}]*)\}/)[1], html = rd('index.html'); assert.match(base, /border:[^;]*!important/); assert.match(base, /box-shadow:[^;]*!important/);
  for (const c of ['mgOk', 'mgBad']) { const r = html.match(new RegExp(`#mg\\.${c} > \\.win\\{([^}]*)\\}`))[1]; assert.match(r, /border-color:[^;]*!important/, c); assert.match(r, /box-shadow:[^;]*!important/, c); }
});
test('낚시: 줄을 세 번 놓치면 진다', async () => {
  const env = await createEnv({ seed: 17, gl: false }), base = env.leaks(), [st] = open(env, 'fishing'), H = env.MG.fh, down = new Set(), set = (c, on) => { if (on !== down.has(c)) { on ? down.add(c) : down.delete(c); on ? env.key(c) : env.keyUp(c); } };
  for (let i = 0; i < 9000 && !st.done; i++) { if (H.hooked) { ['KeyA', 'KeyD', 'KeyW', 'KeyS'].forEach(c => set(c, false)); set('Space', true); } else { set('Space', false); const s = H.s, L = Math.hypot(s.rx - s.AX, s.ry - s.AY), u = (Math.atan2(s.rx - s.AX, s.ry - s.AY) - s.ang) * 6 - s.av * 3; set('KeyW', s.len > L + 3); set('KeyS', s.len < L - 3); set('KeyD', u > .25); set('KeyA', u < -.25); } env.step(1000 / 60); }
  [...down].forEach(c => env.keyUp(c)); env.step(1500); await settle(); assert.equal(st.ok, false, status(env)); clean(env, base, 'fishing');
});
test('적정: pH 는 맞는데 뜨거우면 온도를 짚어 준다', async () => {
  for (const seed of [1, 2, 3, 4]) { const env = await createEnv({ seed, gl: false }), [st] = open(env, 'chemMix'), H = env.MG.cx, ok = () => H.s.ph >= 7 && H.s.ph <= 7.4;
    for (let i = 0; i < 60 && !(ok() && H.s.temp > 46); i++) env.tap(H.s.ph > 7.2 ? 'Digit1' : 'Digit2'); assert.ok(ok() && H.s.temp > 46); env.tap('Space'); assert.match(status(env), /뜨겁다/); env.step(2000); await settle(); assert.equal(st.ok, null); env.tap('Escape'); }
});
test('실로폰 · 드럼은 그 악기로 보이고, 보이는 음판을 눌러 이길 수 있다', async () => {
  const env = await createEnv({ seed: 31 }), base = env.leaks(), shape = {};
  for (const id of ['simon', 'simonDrum']) { const [st] = open(env, id); env.step(100); const d3 = env.doc.querySelector('canvas.mgCanvas[data-own3d]'), H = env.MG.sm;
    const [sc, cam] = d3._last, part = {}; sc.traverse(o => { if (o.isGroup && o.userData.i !== undefined) part[o.userData.i] = o; }); assert.equal(Object.keys(part).length, 4, id); shape[id] = Object.values(part).map(g => g.children.map(m => m.geometry.type).join()).join('|');
    for (let i = 0; i < 400 && !st.done; i++) { if (!H.busy) for (const v of H.seq) { const w = part[v].getWorldPosition(new THREE.Vector3()).project(cam); assert.ok(Math.abs(w.x) < .95 && Math.abs(w.y) < .95, `${id} ${v}: 화면 밖`); env.mouse('mousedown', d3, (w.x + 1) / 2 * d3.width, (1 - w.y) / 2 * d3.height); env.step(250); } env.step(100); }
    await settle(); assert.equal(st.ok, true, id + ' ' + status(env)); clean(env, base, id); }
  assert.notEqual(shape.simon, shape.simonDrum);
});
test('자물쇠: 고정된 핀은 색 말고도 표시가 바뀐다 · 책상 나뭇결은 판마다 새 텍스처', async () => {
  const env = await createEnv({ seed: 13 }), [st] = open(env, 'lockpick'); env.step(100); const tags = () => { const t = []; env.doc.querySelector('canvas.mgCanvas[data-own3d]')._last[0].traverse(o => { if (o.isMesh && o.material.map && o.geometry.type === 'PlaneGeometry') t.push(o.material.map); }); return t; }, a = tags(); assert.equal(new Set(a).size, 5, '핀 번호 다섯 개가 서로 다르다');
  const H = env.MG.lp, i = H.order[0]; for (let k = 0; k < i; k++) env.tap('KeyD'); env.step(200); env.key('Space'); for (let k = 0; k < 300 && !H.set[i]; k++) env.step(16); env.keyUp('Space'); env.step(400); const b = tags(); assert.ok(H.set[i]); b.forEach((m, k) => assert.equal(m !== a[k], k === i)); env.tap('Escape'); await settle(); assert.equal(st.ok, false);
  const wood = () => { open(env, 'maze'); env.step(60); let w = null; env.doc.querySelector('canvas.mgCanvas[data-own3d]')._last[0].traverse(o => { if (o.isMesh && o.material.map && o.material.map.wrapS === THREE.RepeatWrapping) w = o.material.map; }); env.tap('Escape'); return w; }, w1 = wood(), w2 = wood(); assert.ok(w1 && w2 && w1 !== w2); assert.equal(w1.image, w2.image, '그림은 한 번만 그린다');
});
test('놀이 글자는 영어 · 일본어 · 중국어로 모두 나온다', async () => {
  const env = await createEnv({ seed: 21 }), dom = new Map(), cv = new Set(), HG = /[가-힣]/, trSpy = (env.win.__i18n = { tr: t => { cv.add(t); return 'x x'; } }), grab = id => { ['mgTitle', 'mgHint', 'mgStatus'].forEach(k => { const n = env.doc.getElementById(k); if (n.innerHTML && k === 'mgHint') dom.set('H' + n.innerHTML, id); else if (HG.test(n.textContent)) dom.set(n.textContent, id); }); env.doc.querySelectorAll('#mgBody button, #mgBody .mgInfo, #mgBody .btn, #mgAltBar button, #mgKeys button').forEach(n => { if (HG.test(n.textContent)) dom.set(n.children.length ? 'H' + n.innerHTML : n.textContent, id); }); env.stats.text.forEach(t => { if (HG.test(t)) cv.add(t); }); env.stats.text.length = 0; };
  for (const id of IDS) { const [st, o] = open(env, id); env.step(200); grab(id); const step = env.step; env.step = (...a) => { step(...a); if (env.MG.active) grab(id); }; SOLVE[kindOf(id)](env, st, 60, o); env.step = step; env.step(3000); await settle(); }
  // 이기는 길에서는 안 나오는 글자: 틀렸을 때 안내 · 게임패드 안내 · 화면 단추 이름 (소스에서 문장을 뽑고 ${…} 자리는 숫자 7 로 채운다)
  const code = fs.readFileSync(new URL('../minigames.js', import.meta.url), 'utf8'); for (const m of code.matchAll(/(?:status|endWith)\((?:[^'`;]*\? )?(['`])((?:(?!\1).)*[가-힣](?:(?!\1).)*)\1(?: : (['`])((?:(?!\3).)*[가-힣](?:(?!\3).)*)\3)?/g)) [m[2], m[4]].forEach(t => { if (t) dom.set(t.replace(/\$\{[^{}]*\}/g, '7'), 'status'); });
  for (const m of code.matchAll(/'(🎮 [^']+)'/g)) dom.set(m[1], 'pad'); for (const m of code.slice(code.indexOf('const PADKEYS'), code.indexOf('const PADKEYS') + 2600).split('};')[0].matchAll(/'([^'<>]*[가-힣][^'<>]*)'/g)) dom.set(m[1], 'keys');
  // 번역기 본체만 떼어 쓴다 (화면 감시 · 음성 부분은 브라우저가 있어야 한다)
  const src = fs.readFileSync(new URL('../i18n.js', import.meta.url), 'utf8').split('// ── 화면 글자 자동 번역 ──')[0].replace(/^import .*$/m, "const SET = { lang: 'en' }, saveSET = () => {};");
  const mod = await import('data:text/javascript;base64,' + Buffer.from(src + `\nexport { build as __test };\nexport const __html = h => { const [k, n] = hkey(h.trim()), v = hdict.get(k); return v != null ? v.replace(/§(\\d+)/g, (m, i) => n[+i] ?? '') : h.replace(/(^|>)([^<]+)/g, (m, a, b) => a + tr(b)); };`).toString('base64')); const bad = [];
  for (const L of ['en', 'ja', 'zh']) { const d = JSON.parse(fs.readFileSync(new URL(`../lang/${L}.json`, import.meta.url), 'utf8')); mod.__test(d); for (const [t, id] of [...dom, ...[...cv].map(t => [t, 'canvas'])]) { const out = t[0] === 'H' ? mod.__html(t.slice(1)) : mod.tr(t); if (HG.test(out)) bad.push(`${L} ${id}: ${t.slice(0, 160)}  ⇒  ${out.slice(0, 120)}`); } }
  if (process.env.MGTEXT) fs.writeFileSync(process.env.MGTEXT, bad.join('\n')); assert.deepEqual(bad.slice(0, 12), [], bad.length + '개');
});
