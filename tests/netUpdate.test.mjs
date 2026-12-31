// 새 판으로 넘어가는 순간: 진짜 net.js 를 가짜 브라우저(워커 등록 · 시계 · 새로고침)에서 돌린다
//   지킬 것: 플레이 중인 탭은 저장 없이 새로고침되지 않는다 · 새 페이지는 새 워커를 만난다(설치가 오래 걸려도) · 필요 없는 안내를 띄우지 않는다
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm';
const SRC = fs.readFileSync(new URL('../net.js', import.meta.url), 'utf8'), ROOT = 'https://seorin.test/game/';
function browser() {   // 탭 여럿 + 워커 등록 하나(모든 탭이 함께 쓴다). 설치가 시작되면 그때 열려 있던 탭만 updatefound 를 듣는다
  const B = { ctl: null, reg: { installing: null, waiting: null, on: {}, addEventListener: (t, f) => (B.reg.on[t] ??= []).push(f), update: async () => {} }, session: new Map(), tabs: [] };
  const worker = v => { const w = { v, scriptURL: ROOT + 'sw.js?v=' + v, state: 'installing', on: [], asked: 0, addEventListener: (t, f) => w.on.push(f), postMessage: m => { if (m.type !== 'skipWaiting') return; w.asked++; if (w.state === 'installed' && !B.slow) B.take(w); } }; return w; };
  B.active = v => { B.ctl = worker(v); B.ctl.state = 'activated'; return B; };
  B.install = v => { const w = B.reg.installing = worker(v); B.found = () => { for (const t of B.tabs) if (!t.closed) t.found.forEach(f => f()); }; return w; };
  B.done = w => { w.state = 'installed'; B.reg.installing = null; B.reg.waiting = w; w.on.forEach(f => f()); };
  B.take = w => { w.state = 'activated'; B.reg.waiting = null; B.ctl = w; for (const t of B.tabs) if (!t.closed) t.change.forEach(f => f()); };
  B.open = async (v, { onRegister = () => {} } = {}) => {
    const T = { v, reloads: 0, stops: 0, banner: null, timers: [], change: [], found: [], registered: [] }; B.tabs.push(T);
    const part = () => ({ style: {}, setAttribute() {}, querySelector: () => part() });
    const sw = { get controller() { return B.ctl; }, addEventListener: (t, f) => { if (t === 'controllerchange') T.change.push(f); }, getRegistrations: async () => [],
      register: async u => { T.registered.push(u); const was = B.reg.installing; onRegister(u); if (B.reg.installing !== was) setImmediate(() => B.found()); return { get installing() { return B.reg.installing; }, get waiting() { return B.reg.waiting; }, update: async () => {}, addEventListener: (t, f) => { if (t === 'updatefound') T.found.push(f); } }; } };
    const w = { navigator: { serviceWorker: sw }, location: { protocol: 'https:', hostname: 'seorin.test', search: '', pathname: '/game/', href: ROOT, origin: 'https://seorin.test', reload() { T.reloads++; T.closed = true; } }, stop() { T.stops++; }, performance: { getEntriesByType: () => [] }, localStorage: { getItem: () => null },
      sessionStorage: { getItem: k => B.session.get(k) ?? null, setItem: (k, x) => B.session.set(k, x) }, document: { currentScript: { src: ROOT + 'net.js?v=' + v }, body: { appendChild: e => { T.banner = e; } }, createElement: part, querySelector: () => null, addEventListener() {}, visibilityState: 'visible' },
      setTimeout: (f, ms) => { T.timers.push([ms, f]); }, setInterval() {}, fetch: async () => ({ ok: true, status: 200, text: async () => '' }), Request, URL, console, Promise, Map, Math, Number, Set, JSON };
    w.window = w; vm.runInContext(SRC, vm.createContext(w)); T.after = ms => { for (const [m, f] of T.timers.splice(0)) if (m <= ms) f(); }; for (let i = 0; i < 3; i++) await new Promise(r => setImmediate(r)); return T;
  };
  return B;
}

test('새 판을 처음 열면: 로딩을 멈추고, 새 워커가 설치되자마자 넘겨받아 한 번만 새로고침한다', async () => {
  const B = browser().active('579'); let w; const t = await B.open('580', { onRegister: () => { w = B.install('580'); } });
  assert.equal(t.stops, 1); assert.deepEqual(t.registered, ['sw.js?v=580']); assert.equal(w.asked, 0); B.done(w); assert.ok(w.asked); assert.equal(t.reloads, 1); assert.equal(t.banner, null);
  const u = await B.open('580'); assert.equal(u.stops + u.reloads, 0); assert.equal(u.banner, null);
});

test('설치가 8초를 넘기면: 새로고침한 페이지가 끝나기를 지켜보다가, 새로고침도 안내도 없이 넘겨받는다', async () => {
  for (const waiting of [false, true]) {   // 새로고침하는 사이에 설치가 끝나 이미 기다리고 있던 때도
    const B = browser().active('579'); let w; const t = await B.open('580', { onRegister: () => { w = B.install('580'); } }); t.after(8000); assert.equal(t.reloads, 1); if (waiting) { w.on.length = 0; B.done(w); }
    const u = await B.open('580'); assert.equal(u.stops, 0, '두 번째에는 멈추지 않고 시작한다'); if (!waiting) { assert.equal(w.asked, 0); B.done(w); }
    assert.ok(w.asked, '넘겨받기를 청한다'); assert.equal(B.ctl.v, '580'); u.after(1e9); assert.equal(u.reloads, 0, '저장 없이 새로고침하지 않는다'); assert.equal(u.banner, null, '이미 새 판이니 알릴 것이 없다');
    // 그 뒤 또 다른 판이 나오면 여느 때처럼 알린다
    B.take(B.install('581')); assert.ok(u.banner); assert.equal(u.reloads, 0);
  }
});

test('8초가 되었을 때 이미 넘겨받는 중이면 끝나기를 기다렸다 한 번만 새로고침한다 (한가운데서 새로고침하면 페이지가 멎는 때가 있다)', async () => {
  const B = browser().active('579'); B.slow = true; let w; const t = await B.open('580', { onRegister: () => { w = B.install('580'); } }); B.done(w); assert.ok(w.asked); t.after(8000); assert.equal(t.reloads, 0); B.take(w); assert.equal(t.reloads, 1); t.closed = false; t.after(8000); B.take(w); assert.equal(t.reloads, 1);
  const C = browser().active('579'); C.slow = true; const u = await C.open('580', { onRegister: () => { w = C.install('580'); } }); C.done(w); u.after(8000); assert.equal(u.reloads, 0); u.after(8000); assert.equal(u.reloads, 1, '끝내 안 바뀌면 8초 뒤에는 새로고침한다');
});

test('브라우저가 예전 주소(sw.js?v=579)를 다시 읽어 깔아 둔 워커에게는 넘기지 않는다 · 다른 탭 때문에 그것으로 바뀌어도 우리 판을 기다린다', async () => {
  const B = browser().active('579'), again = B.install('579'); B.done(again); let w; const t = await B.open('580', { onRegister: () => { w = B.install('580'); } }); assert.equal(again.asked, 0); B.take(again); assert.equal(t.reloads, 0); assert.equal(t.banner, null);
  B.done(w); assert.equal(t.reloads, 1); const u = await B.open('580'); assert.equal(u.stops + u.reloads, 0); assert.equal(u.banner, null);
});

test('플레이 중인 예전 탭: 새 판이 설치되면 안내만 띄우고 넘겨받지 않는다 · 다른 탭이 넘겨받아도 새로고침하지 않는다', async () => {
  const B = browser().active('579'), t = await B.open('579'); assert.equal(t.stops, 0); const w = B.install('580'); B.found(); B.done(w); assert.ok(t.banner); assert.equal(w.asked, 0); assert.equal(B.ctl.v, '579');
  const C = browser().active('579'), old = await C.open('579'); let x; const neu = await C.open('580', { onRegister: () => { x = C.install('580'); } }); C.done(x); assert.equal(C.ctl.v, '580'); assert.equal(neu.reloads, 1); assert.equal(old.reloads, 0); assert.ok(old.banner);
});

test('첫 방문은 바로 넘겨받는다 · 같은 판 주소로 새 내용이 깔리면 예전처럼 안내한다 · 워커보다 예전인 페이지는 조용히 넘겨받지 않는다', async () => {
  const A = browser(); let w; const a = await A.open('580', { onRegister: () => { w = A.install('580'); } }); A.done(w); assert.ok(w.asked); assert.equal(a.reloads, 0); assert.equal(a.banner, null);
  const B = browser().active('579'), b = await B.open('579', { onRegister: () => { w = B.install('579'); } }); B.done(w); assert.ok(b.banner); assert.equal(w.asked, 0);
  const C = browser().active('580'); C.session.set('swBump', '579'); const c = await C.open('579', { onRegister: () => { w = C.install('579'); } }); C.done(w); assert.ok(c.banner); assert.equal(w.asked, 0); assert.equal(C.ctl.v, '580');
});
