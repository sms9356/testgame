// 새 판이 나왔을 때 바뀐 파일만 다시 받는가: 진짜 sw.js 를 가짜 캐시 · 서버로 돌려 N 판 → N+1 판을 겪게 한다 (틀: helpers/swSim.mjs)
//   어떤 경우에도 페이지가 받는 내용은 지금 판의 내용이어야 하고, 목록을 믿을 수 없으면 예전 방식(조건부 요청)으로 가야 한다
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import zlib from 'node:zlib'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { createWorld, gitId, BASE } from './helpers/swSim.mjs'; import { buildList, parseIndex } from '../tools/publish-list.mjs'; import { FOLDERS } from '../tools/publish-skip.mjs';
const ROOT = fileURLToPath(new URL('../', import.meta.url)), read = f => fs.readFileSync(ROOT + f, 'utf8');
const ART = [...Array(30).keys()].map(i => `assets/m${i}.glb`).concat('assets/그림 하나.webp', 'voice/a.mp3'), LISTP = 'files.txt';
// 한 판의 사이트: 판 번호가 적힌 코드 둘(늘 바뀜) + 번호 없는 코드 둘 + 큰 파일들
function site(v, { change = {}, list, listV = v, omit = [] } = {}) {
  const F = new Map(), put = (p, t) => F.set(p, Buffer.isBuffer(t) ? t : Buffer.from(t));
  put('index.html', `<script src="net.js?v=${v}"></script><script type="module" src="game.js?v=${v}"></script>`); put('net.js', '// 판과 상관없는 코드'); put('game.js', `import './part.js?v=${v}'; import './vendor/three.js';`); put('part.js', 'export const A = 1;'); put('vendor/three.js', 'three');
  for (const p of ART) put(p, (p + ' 첫 내용 ').repeat(40)); for (const p in change) put(p, change[p]);
  const t = list === undefined ? buildList(listV, [...F].filter(([p]) => !omit.includes(p)).map(([p, b]) => [p, gitId(b)])) : list; if (t != null) put(LISTP, t); return F;
}
const settle = W => W.wait(3000);
async function open(W, v, want = ART, o) { const s = W.worker(v, o); await s.install(); await s.activate(); const r = await Promise.all(want.map(p => s.get(p))); await settle(W); return { s, r }; }
/** 앞 판을 끝까지 한 사람 → 새 판을 배포 → 새 판을 연 결과. old: 앞 판의 목록이 없던 때처럼 */
async function update(o = {}, wo, prep) { const W = createWorld().deploy(site(579, { list: null })); await open(W, 579); if (prep) await prep(W); W.deploy(site(580, o)); W.clear(); return { W, ...await open(W, 580, ART, wo) }; }
const right = (W, r, want = ART) => want.forEach((p, i) => { assert.equal(r[i].status, 200, p); assert.deepEqual(r[i].body, W.site.files.get(p), p + ' 의 내용이 지금 판과 다름'); });
const asked = (W, re = /^(assets|voice)\//) => W.log.filter(e => re.test(e.p)).map(e => e.p).sort();

test('안 바뀐 파일은 요청하지 않고 옮겨 담는다 — 이 기능이 없던 판이 담아 둔 캐시에서도', async () => {
  const { W, r } = await update({ change: { 'assets/m3.glb': '바뀐 모형' } }); right(W, r);
  assert.deepEqual(asked(W), ['assets/m3.glb'], '바뀐 것만 받는다'); assert.deepEqual(asked(W, /./), ['assets/m3.glb', 'files.txt', 'game.js', 'index.html'].sort(), '코드도 바뀐 것만 · 목록은 한 번');
  assert.equal(W.log.find(e => e.p === LISTP).cache, 'no-store'); for (const p of ART) assert.ok(W.cacheOf(580).has(new URL(encodeURI(p), BASE).href), p + ' 가 새 판 캐시에 담겨 있다');
  // 같은 판을 다시 열면 아무것도 묻지 않는다
  W.clear(); const s = W.worker(580); right(W, await Promise.all(ART.map(p => s.get(p)))); assert.deepEqual(W.log, []);
});

test('목록이 없거나 · 다른 판이거나 · 비었거나 · 셈할 수 없으면 모두 예전처럼 서버에 묻는다', async () => {
  for (const [name, o, wo, n] of [['없음', { list: null }, undefined, 1], ['다른 판', { listV: 581 }, undefined, 1], ['예전 판', { listV: 579 }, undefined, 1], ['빈 목록', { list: '580\n' }, undefined, 1], ['엉뚱한 글', { list: '<html>404</html>' }, undefined, 1], ['셈 없음', {}, { subtle: false }, 0]]) {
    const { W, r } = await update(o, wo); right(W, r); assert.deepEqual(asked(W), [...ART].sort(), name); assert.ok(W.log.filter(e => /^assets/.test(e.p)).every(e => e.cond), name + ': 조건부 요청'); assert.equal(W.log.filter(e => e.p === LISTP).length, n, name + ': 목록 요청 수');
  }
});

test('목록에 없는 파일 · 담긴 내용이 깨진 파일만 서버에 묻는다', async () => {
  const { W, r } = await update({ omit: ['assets/m5.glb'] }, undefined, W => { const m = W.cacheOf(579), at = p => m.get(new URL(p, BASE).href); at('assets/m1.glb').b = Buffer.from('깨진 내용'); at('assets/m2.glb').b = at('assets/m2.glb').b.subarray(0, 9); at('voice/a.mp3').broken = true; });
  right(W, r); assert.deepEqual(asked(W), ['assets/m1.glb', 'assets/m2.glb', 'assets/m5.glb', 'voice/a.mp3']);
  // 목록과 다른 것이 확실하면 조건부로 묻지 않는다: 304 가 오면 깨진 내용을 또 쓰게 된다 · 알 수 없는 것만 예전처럼 조건부로
  assert.deepEqual(W.log.filter(e => /^(assets|voice)/.test(e.p) && e.cond).map(e => e.p), ['assets/m5.glb']);
});

test('한 파일을 한꺼번에 여러 번 불러도 셈은 한 번 · 온전한 내용을 저마다 받는다 · 메모리에는 넷까지만 올린다', async () => {
  const { W, r } = await update({}, undefined, W => W.clear()); right(W, r); assert.ok(W.mem.max > 1 && W.mem.max <= 4, '한꺼번에 ' + W.mem.max); assert.equal(asked(W).length, 0);
  const X = createWorld().deploy(site(579, { list: null })); await open(X, 579); X.deploy(site(580)); const s = X.worker(580); await s.install(); await s.activate(); await settle(X); X.clear();
  const L = await Promise.all(Array.from({ length: 20 }, () => s.get('assets/m0.glb'))); for (const q of L) assert.deepEqual(q.body, X.site.files.get('assets/m0.glb')); assert.equal(X.mem.n, 1); assert.deepEqual(X.log, []);
});

test('예전 판으로 도는 탭: 예전 주소 · 알려 온 탭의 요청은 예전 캐시에서 · 새 판과 섞이지 않는다', async () => {
  const { W, s } = await update({ change: { 'assets/m1.glb': '새 모형' } }), was = site(579).get('assets/m1.glb'); W.clear();
  assert.match((await s.get('game.js?v=579', { clientId: 'old' })).body.toString(), /v=579/); assert.match((await s.get('game.js?v=580')).body.toString(), /v=580/);
  await s.message({ type: 'hello', v: '579' }, 'old'); assert.deepEqual((await s.get('assets/m1.glb', { clientId: 'old' })).body, was); assert.equal((await s.get('assets/m1.glb')).body.toString(), '새 모형'); assert.deepEqual(W.log, []);
});

test('나눠 받는 요청(음악) · 다시 받으라는 요청은 건드리지 않는다', async () => {
  const { s } = await update(); assert.equal(await s.get('assets/m1.glb', { headers: { range: 'bytes=0-' } }), null); assert.equal(await s.get('assets/m1.glb', { cache: 'no-store' }), null);
});

test('워커가 중간에 꺼졌다 다시 떠도 이어서 쓴다 (목록을 다시 받지 않는다)', async () => {
  const W = createWorld().deploy(site(579, { list: null })); await open(W, 579); W.deploy(site(580)); W.clear(); await open(W, 580, ART.slice(0, 10));
  const s = W.worker(580); right(W, await Promise.all(ART.map(p => s.get(p)))); assert.deepEqual(asked(W), []); assert.equal(W.log.filter(e => e.p === LISTP).length, 1);
});

const later = async (W, s) => { await W.wait(121000); await s.message({ type: 'hello', v: String(s.v) }); };   // 2분 넘게 놀았다(탭이 20초마다 안부를 보낸다)
test('제목만 보고 간 판이 사이에 끼어도 그 앞 판에 담긴 것을 쓴다 · 그 뒤에는 정리한다', async () => {
  const W = createWorld().deploy(site(579, { list: null })); await later(W, (await open(W, 579)).s); W.deploy(site(580)); await later(W, (await open(W, 580, ['assets/m0.glb'])).s); assert.deepEqual(W.names(), ['seorin-assets-579', 'seorin-assets-580']);
  W.deploy(site(581, { change: { 'assets/m9.glb': '새것' } })); W.clear(); const b = await open(W, 581); right(W, b.r); assert.deepEqual(asked(W), ['assets/m9.glb']); await later(W, b.s); assert.deepEqual(W.names(), ['seorin-assets-579', 'seorin-assets-580', 'seorin-assets-581']);
  W.deploy(site(582, { change: { 'assets/m9.glb': '새것' } })); W.clear(); const c = await open(W, 582); right(W, c.r); assert.deepEqual(asked(W), []); await later(W, c.s); assert.deepEqual(W.names(), ['seorin-assets-581', 'seorin-assets-582'], '다 담은 판이 생기면 예전처럼 직전 것 하나만');
});

test('정리는 기다리는 새 판이 미리 담아 둔 캐시를 지우지 않는다 — 지우면 두 탭이 다른 판일 때 옛 탭이 새 판의 모듈을 받는다', async () => {
  const at = v => site(v, { change: { 'game.js': `import './part.js?v=${v}'; const late = () => import('./late.js?v=${v}');`, 'late.js': `export const V = ${v};` } });
  const W = createWorld().deploy(at(580)), a = (await open(W, 580, [])).s; W.deploy(at(581)); const b = W.worker(581); await b.install(); await settle(W); const n = W.cacheOf(581).size; assert.ok(n > 3);
  await later(W, a); assert.equal(W.cacheOf(581)?.size, n, '플레이 중인 580 이 정리해도 그대로'); await b.activate(); await b.message({ type: 'hello', v: '581' }, 'old');
  W.deploy(at(582)); const c = (await open(W, 582, [])).s; assert.equal((await c.get('late.js?v=581', { clientId: 'old' })).body.toString(), 'export const V = 581;', '다른 탭이 582 로 넘어간 뒤 옛 탭이 늦게 부르는 모듈');
});

test('켜 둔 탭이 아직 쓰는 판의 캐시는 두 판이 지나도 정리하지 않는다 · 그 탭이 닫히면 정리한다', async () => {
  const at = v => site(v, { change: { 'game.js': `const late = () => import('./late.js?v=${v}');`, 'late.js': `export const V = ${v};` } });
  const W = createWorld().deploy(at(580)); await open(W, 580); let s; for (const v of [581, 582]) { W.deploy(at(v)); s = (await open(W, v)).s; await s.message({ type: 'hello', v: '580' }, 'old'); await later(W, s); }
  assert.deepEqual(W.names(), ['seorin-assets-580', 'seorin-assets-581', 'seorin-assets-582']); assert.equal((await s.get('late.js?v=580', { clientId: 'old' })).body.toString(), 'export const V = 580;');
  await later(W, W.worker(582)); assert.deepEqual(W.names(), ['seorin-assets-581', 'seorin-assets-582'], '알려 오는 옛 탭이 없으면 직전 것 하나만');
});

test('켜질 때는 세지도 기다리지도 않는다(새로고침한 페이지가 그 끝을 기다린다) · 정리는 2분 뒤 한 번 · 틈이 없던 판이 이어져도 앞 판은 셋까지', async () => {
  const W = createWorld(); for (let v = 579; v < 586; v++) { W.deploy(site(v, v < 580 ? { list: null } : {})); W.clear(); const { s, r } = await open(W, v, v === 580 ? ART : ART.slice(0, 3)); right(W, r, v === 580 ? ART : ART.slice(0, 3)); await s.message({ type: 'hello', v: String(v) }); assert.ok(W.names().length <= 4, String(W.names())); }
  assert.equal(W.counted, 0); const s = W.worker(585); await later(W, s); const n = W.counted; assert.ok(n > 0); assert.deepEqual(W.names(), ['seorin-assets-584', 'seorin-assets-585']); await later(W, s); assert.equal(W.counted, n, '한 번만');
  // 페이지(HTML)는 캐시에 담기를 기다리지 않는다
  W.onPut = () => new Promise(() => {}); assert.match((await s.get('index.html', { mode: 'navigate' })).body.toString(), /v=585/);
});

test('캐시에 담을 자리가 없어도 파일은 준다', async () => {
  const W = createWorld().deploy(site(579, { list: null })); await open(W, 579); W.deploy(site(580)); const s = W.worker(580); await s.install(); await s.activate(); await settle(W); W.quota = true; W.clear();
  right(W, await Promise.all(ART.map(p => s.get(p)))); assert.deepEqual(asked(W), [], '앞 캐시에서 준다'); right(W, await Promise.all(ART.map(p => s.get(p)))); assert.deepEqual(asked(W), []);
  const X = createWorld().deploy(site(579, { list: null })); await open(X, 579, ['assets/m0.glb?v=aabbccddee']); X.deploy(site(580, { list: null })); X.quota = true; const t = X.worker(580); await t.activate(); X.clear(); assert.deepEqual((await t.get('assets/m0.glb?v=aabbccddee')).body, X.site.files.get('assets/m0.glb')); assert.deepEqual(X.log, [], '내용 해시 주소가 같으면 목록도 묻지 않는다');
});

test('숫자로만 된 내용 해시(?v=0123456789)를 게임 버전으로 잘못 보지 않는다', async () => {
  const W = createWorld().deploy(site(579, { list: null })), s = W.worker(579); await s.activate(); const p = 'assets/m0.glb?v=0123456789'; await s.get(p); await settle(W); W.clear(); await s.get(p); assert.deepEqual(W.log, [], '담아 두고 쓴다');
});

test('목록이 늦으면 4초까지만 기다리고 서버에 묻는다 · 늦게라도 오면 그때부터 쓴다', async () => {
  const W = createWorld().deploy(site(579, { list: null })); await open(W, 579); W.deploy(site(580)); const s = W.worker(580); await s.activate(); let go; const gate = new Promise(r => { go = r; }); W.before = p => p === LISTP ? gate : null; W.clear();
  const a = await Promise.all(ART.slice(0, 5).map(p => s.get(p))); right(W, a, ART.slice(0, 5)); assert.deepEqual(asked(W), ART.slice(0, 5).sort()); W.clear(); right(W, [await s.get(ART[6])], [ART[6]]); assert.deepEqual(asked(W), [ART[6]], '늦은 목록을 또 기다리지 않는다');
  go(); await W.wait(500); W.clear(); right(W, await Promise.all(ART.slice(10).map(p => s.get(p))), ART.slice(10)); assert.deepEqual(asked(W), []);
});

test('목록을 못 받으면 30초 뒤부터 모두 세 번까지만 다시 청한다', async () => {
  const W = createWorld().deploy(site(579, { list: null })); await open(W, 579); W.deploy(site(580, { list: null })); const s = W.worker(580); await s.activate(); W.clear(); const n = () => W.log.filter(e => e.p === LISTP).length;
  await s.get(ART[0]); await s.get(ART[1]); assert.equal(n(), 1); for (let i = 2; i < 7; i++) { await W.wait(33000); await s.get(ART[i]); } assert.equal(n(), 3); assert.equal(new Set(W.log.filter(e => e.p === LISTP).map(e => e.q)).size, 3, '다시 청할 때는 주소를 달리한다(중간 서버가 들고 있는 답을 피한다)');
  W.deploy(site(580)); const t = W.worker(580); W.clear(); await t.get(ART[9]); assert.deepEqual(asked(W), [], '새로 뜬 워커는 다시 청한다');
});

test('목록을 받다가 한두 번 끊기거나 503 이어도 곧 다시 청해 바뀐 파일만 받는다', async () => {
  for (const fails of [1, 2]) {
    const W = createWorld().deploy(site(579, { list: null })); await open(W, 579); W.deploy(site(580, { change: { 'assets/m3.glb': '바뀐 모형' } })); let n = 0; W.before = p => { if (p === LISTP && n++ < fails) throw new TypeError('Failed to fetch'); }; W.clear();
    const { r } = await open(W, 580); right(W, r); assert.deepEqual(asked(W), ['assets/m3.glb'], fails + '번 끊김'); assert.equal(n, fails + 1);
  }
});

test('셈이 세 번 늦으면 그 워커에서는 그만두고 예전 방식으로 간다', async () => {
  const W = createWorld().deploy(site(579, { list: null })); await open(W, 579); W.deploy(site(580)); const s = W.worker(580); await s.activate(); W.slowHash = 60000; W.clear(); const t = W.now;
  right(W, await Promise.all(ART.map(p => s.get(p)))); assert.deepEqual(asked(W), [...ART].sort()); assert.ok(W.now - t < 17000, `모두 ${W.now - t}ms 만에`); assert.ok(W.mem.n < 9, '늦은 셈을 되풀이하지 않는다: ' + W.mem.n);
});

test('서버가 끊겨도 앞 판에 있던 파일은 준다 · 처음 온 사람은 목록을 받지 않는다', async () => {
  const W = createWorld().deploy(site(579, { list: null })); await open(W, 579); W.deploy(site(580)); const s = W.worker(580); await s.install(); await s.activate(); await settle(W); W.down = true; right(W, await Promise.all(ART.map(p => s.get(p))));
  const X = createWorld().deploy(site(580)); right(X, (await open(X, 580)).r); assert.ok(!X.log.some(e => e.p === LISTP));
});

const VER = /net\.js\?v=(\d+)/, first = async (s, p = 'index.html') => (await s.get(p, { mode: 'navigate' })).body.toString().match(VER)[1];
test('서버가 끊긴 채 다시 열면 그 워커와 같은 판의 첫 화면이 나온다', async () => {
  const W = createWorld().deploy(site(579)), a = (await open(W, 579, [])).s; assert.equal(await first(a), '579'); await settle(W);
  W.deploy(site(580)); const b = (await open(W, 580, [])).s; assert.equal(await first(b), '580'); await settle(W); W.down = true; assert.equal(await first(b), '580', '판을 올린 뒤: 앞 판의 첫 화면이 아니다');
  // 새 판의 첫 화면만 받아 보고 끊긴 사람: 그 코드는 받을 길이 없다 → 지금 워커의 판으로 연다
  W.down = false; W.deploy(site(581)); assert.equal(await first(b), '581'); await settle(W); W.down = true; const v = await first(b); assert.equal(v, '580'); assert.equal((await b.get('game.js?v=' + v)).status, 200);
  // 깔리기만 하고 한 번도 열어 보지 않은 판
  W.down = false; const c = W.worker(581); await c.install(); await settle(W); await c.activate(); W.down = true; assert.equal(await first(c), '581'); assert.equal(await first(c, ''), '581', '주소가 / 로 끝나도'); right(W, await Promise.all(['game.js?v=581', 'part.js?v=581'].map(p => c.get(p))), ['game.js', 'part.js']);
  // 이 판의 것이 없을 때만 가장 가까운 앞 판의 것을 준다
  W.store.delete('seorin-assets-581'); assert.equal(await first(c), '580');
  // 설치하다 모듈 하나를 끝내 못 받았다: 이 판으로는 뜨지 않으니 첫 화면을 담지 않는다
  W.down = false; W.deploy(site(582)); W.before = p => { if (p === 'game.js') throw new TypeError('Failed to fetch'); }; const d = W.worker(582); await d.install(); await settle(W); await d.activate(); W.before = null; W.down = true; assert.equal(await first(d), '580');
});

test('첫 화면은 줄을 서지 않고 · 브라우저의 보통 캐시를 믿지 않고 · 서버가 안 되면 담아 둔 것을 바로 준다', async () => {
  const W = createWorld().deploy(site(580)), s = (await open(W, 580, [])).s; W.clear(); await first(s); assert.deepEqual(W.log.map(e => [e.p, e.cache]), [['index.html', 'no-cache']]); await settle(W);
  // 로딩 중에 새로고침: 앞 페이지가 청해 둔 파일이 아직 밀려 있다
  W.before = () => W.wait(400); const rest = Promise.all(ART.map(p => s.get(p))); await W.wait(100); let t = W.now; await first(s); assert.ok(W.now - t < 900, `${W.now - t}ms`); await rest; W.before = null;
  W.down = true; t = W.now; assert.equal(await first(s), '580'); assert.ok(W.now - t < 100, `끊겼을 때 ${W.now - t}ms`); W.down = false;
  // 담아 둔 것이 없으면 네 번까지 되풀이해 묻는다
  W.cacheOf(580).clear(); let n = 0; W.before = p => { if (++n < 4) throw new TypeError('Failed to fetch'); }; assert.equal(await first(s), '580'); assert.equal(n, 4);
});

test('설치: 느린 파일이 나머지를 막지 않는다 (net.js 는 8초만 기다린다) · 한꺼번에 받는 것은 여덟까지', async () => {
  const F = new Map([['index.html', Buffer.from('<script src="net.js?v=580"></script><script type="module" src="game.js?v=580"></script>')], ['net.js', Buffer.from('//')], ['game.js', Buffer.from([...Array(48).keys()].map(i => `import './m${i}.js?v=580';`).join('\n'))]]); for (let i = 0; i < 48; i++) F.set(`m${i}.js`, Buffer.from(i % 6 ? '//' : `import './sub/s${i}.js?v=580';`)); for (let i = 0; i < 48; i += 6) F.set(`sub/s${i}.js`, Buffer.from('//'));
  const W = createWorld().deploy(F), s = W.worker(580); let now = 0, max = 0; W.before = async p => { max = Math.max(max, ++now); await W.wait(/m\d*0\.js|m\d*5\.js/.test(p) ? 1000 : 50); now--; }; const t = W.now; await s.install();
  assert.ok(max > 6 && max <= 8, '한꺼번에 ' + max); assert.ok(W.now - t < 2600, `${W.now - t}ms`);   // 묶음마다 가장 느린 것을 기다리면 6초가 넘는다
  await settle(W); assert.equal(W.cacheOf(580).size, 59, '모듈과 첫 화면을 모두 담는다');
  const X = createWorld().deploy(F); X.onPut = () => new Promise(() => {}); let late; const end = await Promise.race([X.worker(580).install().then(() => '끝남'), new Promise(r => { late = setTimeout(() => r('캐시에 담기를 기다림'), 5000); })]); clearTimeout(late); assert.equal(end, '끝남');
});

test('목록 만들기: 번호는 git 이 붙인 것과 같고, 받을 일 없는 파일은 빠지고, 작다', () => {
  assert.equal(gitId(Buffer.from('hello world\n')), '3b18e512dba79e4c8300dd08aeb37f8e728b8dad');
  assert.equal(buildList(7, [['a.js', '1'.repeat(40)], ['index.html', '2'.repeat(40)], ['sw.js', '3'.repeat(40)], ['x/y.glb', '4'.repeat(40)], ['x/z.md', '5'.repeat(40)], ['files.txt', '6'.repeat(40)]]), '7\n/\n1111111111a.js\nx/\n4444444444y.glb\n');
  const F = parseIndex(execFileSync('git', ['-C', ROOT, 'ls-files', '-s', '-z'], { encoding: 'utf8', maxBuffer: 1 << 28 })).filter(([p]) => !FOLDERS.includes(p.split('/')[0])), ids = new Map(F); assert.ok(F.length > 3000);
  for (const p of ['assets/tex/varnish_map.webp', 'voice/tape5.mp3', 'assets/models/fac/SM_FAC_GYM.glb']) assert.equal(ids.get(p), gitId(fs.readFileSync(ROOT + p)), p);
  const t = buildList(580, F), z = zlib.gzipSync(t, { level: 6 }).length; assert.ok(z < 70000, `목록 ${z} 바이트`); for (const p of ['game.js', 'assets/tex/', 'voice/', 'vendor/']) assert.ok(t.includes(p)); assert.doesNotMatch(t, /\.html$/m);
});

test('배포 단계(pages.yml): 올리지 않을 것을 뺀 뒤에 목록을 만들고 함께 커밋한다 · 실패해도 배포는 된다', () => {
  const run = read('.github/workflows/pages.yml'), at = s => { const i = run.indexOf(s); assert.ok(i > 0, s); return i; };
  assert.ok(at('--pathspec-from-file=') < at('node tools/publish-list.mjs > files.txt') && at('node tools/publish-list.mjs > files.txt') < at('git commit')); const l = run.split('\n').find(l => /publish-list/.test(l) && !/^\s*#/.test(l)); assert.match(l, /&& git add -f files\.txt \|\| echo/);
  assert.match(read('sw.js'), /'files\.txt'/); assert.ok(!fs.existsSync(ROOT + 'files.txt'), 'files.txt 는 배포할 때만 만든다(main 에 두지 않는다)');
});
