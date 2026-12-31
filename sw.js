// 서비스 워커 — 정적 에셋 캐시로 서버 트래픽을 줄인다 (net.js 가 sw.js?v=<캐시 버전> 으로 등록)
// · 캐시 이름은 index.html 의 net.js?v= 버전(version.js)에 묶인다. 새 워커는 설치 뒤 '대기'한다:
//   - 페이지를 처음 열 때(게임 시작 전)는 net.js 가 바로 넘겨받게(skipWaiting 메시지) 한 뒤 한 번 새로고침한다.
//     8초 안에 설치가 안 끝나면 새로고침부터 하고, 끝나는 대로 새로고침 없이 넘겨받는다(페이지와 워커가 같은 판이라 섞이지 않는다).
//   - 플레이 중인 탭에는 net.js 가 '새 버전이 있습니다 — 저장 후 새로고침' 배너를 띄우고, 저장한 뒤에만 넘겨받는다.
//     → 한 세션 안에서 예전 모듈과 새 모듈이 섞이지 않는다. 넘겨받으면 clients.claim.
//   - 다른 탭이 먼저 넘겨받아도, 예전 ?v=<이전 버전> 요청은 직전 버전 캐시에서 내어 준다(섞임 방지).
// 직전 버전 캐시에 있는 파일이 새 판에서도 같으면 받지 않고 옮겨 담는다: 배포 목록(files.txt)의 번호와 견주고(아래 reuse),
//   그럴 수 없으면 조건부 요청(ETag/Last-Modified → 304)으로 묻는다 → 버전을 올려도 바뀐 파일만 받는다.
// · index.html(탐색 요청)은 네트워크 우선(실패 때만 캐시) — 새 버전을 늘 먼저 본다.
// · 그 밖의 같은 출처 GET 은 캐시 우선. 캐시 키는 쿼리를 뗀 경로: 같은 버전 안에서 a.js 와 a.js?v=<n> 은 같은 파일이다.
// · Range 요청(음악 스트리밍)은 손대지 않는다.
// · 네트워크: 같은 파일 동시 요청은 한 번만, 동시 다운로드는 최대 LIMIT 개, 오류 · 5xx · 429 는 지수 백오프로 재시도.
// 브라우저는 sw.js 본문이 바이트 단위로 같으면 주소(?v=)가 바뀌어도 새 워커를 설치하지 않는다 → 버전마다 본문이 달라지도록
// tools/bump-version.mjs 가 이 숫자를 version.js 와 함께 바꾼다(tests/versionConsistency.test.mjs 가 검사).
const SW_BUILD = 581;
const VERSION = new URL(self.location.href).searchParams.get('v') || String(SW_BUILD);
const PREFIX = 'seorin-assets-', CACHE = PREFIX + VERSION;
const LIMIT = 8, TRIES = 4;
const GAMEVER = /^\d{1,6}$/;   // ?v= 가 게임 버전인가 (내용 해시 10자리는 드물게 숫자로만 되어 있을 수 있다)

// 설치: 이 버전의 모듈 그래프(index.html 에서 시작해 ?v=<이 버전> 이 붙은 js · css · json 을 따라감)를 미리 담는다.
// 왜: 다른 탭이 새 버전으로 넘겨받은 뒤 예전 탭이 아직 안 받은 지연 모듈(예전 버전 주소의 동적 import)을 요청하면 예전 캐시에 없어
//   서버(이미 새 파일)에서 받아 예전/새 모듈이 섞였다(탭 사이 섞임의 원인). 버전마다 모듈 전체를 담아 두면 직전 버전 캐시에 늘 있다.
// 실패해도 설치는 막지 않는다(최선 노력). 서버의 index.html 이 이미 다른 버전이면 그 버전 파일은 받을 수 없으니 건너뛴다.
// 그 뒤 대기 — net.js 가 {type:'skipWaiting'} 를 보낼 때 넘겨받는다
self.addEventListener('install', e => e.waitUntil(precache().catch(() => {})));
const REF = /["'`(]((?:\.{1,2}\/|\/)?[\w\-./]+\.(?:js|mjs|css|json))\?v=(\d+)["'`)]/g;
async function precache() {
  const root = new URL('index.html', self.registration.scope).href;
  const html = await (await net(new Request(root, { cache: 'no-store', credentials: 'same-origin' }))).text();
  if (pageVer(html) !== VERSION) return;
  // 글을 받는 대로 그 안의 주소를 이어서 청한다. 서로 기다리지 않는다(동시에 받는 수는 net() 이 LIMIT 개로 묶는다):
  // 여덟 개씩 묶어 가장 느린 것을 기다리던 때에는 느린 PC 에서 11초 걸려, net.js 가 기다리는 8초를 넘겼다(새 코드가 예전 워커 아래에서 돌았다)
  let whole = true; const seen = new Set(), follow = (base, text) => Promise.all([...text.matchAll(REF)].map(async m => {
    if (m[2] !== VERSION) return;
    const u = new URL(m[1] + '?v=' + m[2], base); if (u.origin !== self.location.origin || u.pathname.endsWith('/sw.js')) return;
    if (seen.has(u.pathname)) return; seen.add(u.pathname);
    try { const r = await asset(new Request(u.href, { credentials: 'same-origin' })); if (retryable(r.status)) whole = false; if (r.ok && /\.m?js$/.test(u.pathname)) await follow(u.href, await r.text()); } catch (err) { whole = false; }
  }));
  await follow(root, html);
  // 한 번도 열어 보지 않은 새 판도 서버 없이 열리게 첫 화면도 담는다. 못 받은 모듈이 있으면 담지 않는다: 앞 판의 첫 화면이 나와야 게임이 뜬다. 다 담기를 기다리지는 않는다(디스크가 느리면 그만큼 새 판이 늦게 깔린다)
  if (whole) keepPage(root, new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })).catch(() => {});
}
const num = n => parseFloat(n.slice(PREFIX.length)) || 0;
const olderNames = async () => (await caches.keys()).filter(n => n.startsWith(PREFIX) && n !== CACHE && num(n) < (parseFloat(VERSION) || 0)).sort((a, b) => num(b) - num(a));   // 앞 판 캐시 이름, 높은 차례로
// 켜질 때는 넘겨받기만 한다: 새로고침한 페이지가 이 일이 끝나기를 기다린다. (정리할 틈이 없던 판이 이어져도 앞 판 캐시가 셋을 넘지 않게만 한다)
self.addEventListener('activate', e => e.waitUntil((async () => { await self.clients.claim(); await Promise.all((await olderNames()).slice(3).map(n => caches.delete(n))); })()));
// 정리는 켜지고 2분 뒤 한 번, 탭이 보내는 안부(hello · 20초마다)에 붙여서 한다: 담긴 파일을 세는 데만 느린 PC 에서 3초가 넘게 걸린다
const TIDY = 120000; let tidyAt = Date.now() + TIDY;
async function tidy() {
  // 직전 버전 하나만 남겨 다시 쓰고(reuse · 조건부 요청), 나머지 예전 캐시는 지운다.
  // 제목 화면만 보고 나간 판이 사이에 끼면 직전 캐시가 거의 비어 있다 → 그보다 두 배 넘게 담긴 앞 캐시가 있으면 그것도 하나 남긴다(다음 판에서 정리된다)
  const older = await olderNames(), keep = older.slice(0, 1);
  if (older.length > 1) try {
    const size = await Promise.all(older.map(async n => (await (await caches.open(n)).keys()).length)), most = size.indexOf(Math.max(...size));
    if (size[most] > size[0] * 2) keep.push(older[most]);
  } catch (err) { /* 하나만 남긴다 */ }
  for (const v of clientVer.values()) keep.push(PREFIX + v);   // 켜 둔 탭이 아직 쓰는 판(탭마다 20초에 한 번 알려 온다): 두 판 넘게 뒤처진 탭도 자기 판의 모듈을 받는다
  await Promise.all(older.filter(n => !keep.includes(n)).map(n => caches.delete(n)));   // 우리보다 새 판의 캐시는 건드리지 않는다: 설치를 마치고 기다리는 워커가 미리 담아 둔 모듈이다
}

let active = 0; const queue = [], inflight = new Map();
const acquire = () => active < LIMIT ? (active++, Promise.resolve()) : new Promise(r => queue.push(r));
const release = () => { active--; const n = queue.shift(); if (n) { active++; n(); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const retryable = s => s === 408 || s === 429 || s >= 500;
async function net(req, n = 0, line = true) {   // n: 몇 번째부터 셀까지 · line: 줄을 서는가
  if (line) await acquire();
  let r, err;
  try { r = await fetch(req); } catch (e) { err = e; } finally { if (line) release(); }
  if ((err || retryable(r.status)) && n + 1 < TRIES) { await wait(400 * 3 ** n + Math.random() * 250); return net(req, n + 1, line); }
  if (err) throw err;
  return r;
}
const keyOf = url => { const u = new URL(url); return u.origin + u.pathname; };

// 앞 판 캐시(직전 버전 + tidy 가 남긴 하나 · 아직 정리하지 않은 것) — 다시 쓰기 · 조건부 재검증에 쓴다
const oldCaches = async () => Promise.all((await olderNames()).map(n => caches.open(n)));

// ── 바뀌지 않은 파일은 다시 받지 않는다 ──
// 배포할 때마다 모든 파일의 날짜가 새로 찍혀 조건부 요청이 304 로 끝나지 않는다 → 바뀌지 않은 백몇십 MB 를 판마다 다시 받았다.
// 그래서 배포 때 만든 목록(files.txt · tools/publish-list.mjs: 첫 줄은 버전, 그 뒤 git 파일 번호 앞 10자리 + 이름)의 번호와
// 앞 판 캐시에 담긴 내용으로 셈한 번호(SHA-1 of "blob <길이>\0" + 내용)를 견주어, 같으면 요청 없이 그 내용을 쓴다. 이 기능이 없던 판이 담아 둔 캐시에도 통한다.
// 목록이 없다 · 다른 판의 것이다 · 목록에 없는 파일이다 · 셈할 수 없는 브라우저다 · 담긴 내용이 깨졌다 · 너무 늦다 → 모두 null → 예전 방식(조건부 요청)으로 간다.
const BASE = new URL('./', self.location.href).href, LIST = BASE + 'files.txt', LIST_WAIT = 4000, LIST_AGAIN = 30000, HASH_WAIT = 8000;
const within = (p, ms) => Promise.race([p, wait(Math.max(0, ms)).then(() => null)]);
const lane = n => { let on = 0; const q = []; return async f => { if (on < n) on++; else await new Promise(r => q.push(r)); try { return await f(); } finally { const next = q.shift(); if (next) next(); else on--; } }; };
const hashing = lane(4), copying = lane(4);   // 한꺼번에 메모리에 올리는 파일 수
let ids = null, listNow = null, listFrom = 0, listNext = 0, listTry = 0, hashLate = 0;
function parseList(t) {
  const L = t.split('\n'), m = new Map(); let dir = ''; if (L[0].trim() !== VERSION) return null;
  for (let i = 1; i < L.length; i++) { const s = L[i]; if (s.endsWith('/')) dir = s === '/' ? '' : s; else if (s.length > 10) m.set(dir + s.slice(10), s.slice(0, 10)); }
  return m.size ? m : null;
}
async function readList(n) {
  const cache = await caches.open(CACHE), kept = await cache.match(LIST), k = kept && parseList(await kept.text()); if (k) return k;   // 워커가 쉬다 다시 떠도 다시 받지 않는다
  const r = await net(new Request(`${LIST}?v=${VERSION}${n ? '.' + n : ''}`, { cache: 'no-store', credentials: 'same-origin' }), 0, false); if (!r.ok) return null;   // 한 번 끊겼다고 모두 새로 받지 않게 곧 다시 청한다 · 큰 파일들의 줄에 서지 않는다
  const t = await r.text(), m = parseList(t); if (m) cache.put(LIST, new Response(t)).catch(() => {}); return m;
}
// 목록은 한 번만 읽는다. 못 읽으면 30초 뒤부터 모두 세 번까지 다시 · 기다리는 것은 시작부터 4초까지(그 뒤에 온 요청은 기다리지 않는다)
async function list() {
  if (ids) return ids;
  if (!listNow) {
    if (listTry > 2 || Date.now() < listNext) return null;
    listFrom = Date.now(); listNow = readList(listTry++).catch(() => null).then(m => { ids = m; listNow = null; listNext = Date.now() + LIST_AGAIN; return m; });
  }
  return within(listNow, listFrom + LIST_WAIT - Date.now());
}
async function sameBody(r, id) {
  const body = new Uint8Array(await r.arrayBuffer()), head = new TextEncoder().encode(`blob ${body.length}\0`), all = new Uint8Array(head.length + body.length); all.set(head); all.set(body, head.length);
  return [...new Uint8Array(await self.crypto.subtle.digest('SHA-1', all), 0, 5)].map(b => b.toString(16).padStart(2, '0')).join('') === id;
}
// 앞 캐시에서 이 판의 캐시로 옮겨 담기. 기다리지 않는다: 못 담아도(공간 부족) 다음에 앞 캐시에서 다시 쓴다
const carry = (old, key) => { copying(() => within(old.match(key).then(async c => c && (await caches.open(CACHE)).put(key, c)), HASH_WAIT * 3)).catch(() => {}); };
// 앞 캐시의 답(prev)을 그대로 써도 되면 prev · 목록과 다른 것이 확실하면 false · 알 수 없으면 null
async function reuse(prev, old, key) {
  if (hashLate > 2 || !(self.crypto && self.crypto.subtle) || !key.startsWith(BASE)) return null;
  const m = await list(), id = m && m.get(decodeURI(key.slice(BASE.length))); if (!id) return null;
  const same = await hashing(() => hashLate > 2 ? null : within(sameBody(prev.clone(), id).catch(() => false), HASH_WAIT).then(x => { if (x === null) hashLate++; return x; })); if (!same) return same;   // 세 번 늦으면(디스크가 멎다시피 함) 그만둔다
  carry(old, key); return prev;
}

async function fromNetwork(req, key) {
  const cache = await caches.open(CACHE);
  let old = null, prev = null; for (const c of await oldCaches().catch(() => [])) { prev = await c.match(key).catch(() => null); if (prev) { old = c; break; } }
  // 내용 해시 주소(?v=<16진 해시>)가 직전 캐시에 담긴 것과 같으면 내용도 같다 → 네트워크 없이 그대로 옮겨 담는다(버전을 올려도 큰 에셋은 요청 0)
  const want = new URL(req.url).searchParams.get('v');
  if (prev && want && !GAMEVER.test(want) && prev.url && new URL(prev.url).searchParams.get('v') === want) { carry(old, key); return prev; }
  const kept = prev && await reuse(prev, old, key).catch(() => null); if (kept) return kept;
  if (kept === false) prev = null;   // 바뀌었거나 담긴 내용이 깨졌다: 조건부로 물어 304 가 오면 그 내용을 또 쓰게 되니 그냥 받는다
  // 직전 버전 캐시에 있으면 조건부 요청 — 304 면 본문을 받지 않고 옮겨 담는다
  const etag = prev && prev.headers.get('ETag'), lm = prev && prev.headers.get('Last-Modified');
  if (prev && (etag || lm)) {
    const h = new Headers(); if (etag) h.set('If-None-Match', etag); if (lm) h.set('If-Modified-Since', lm);
    const r = await net(new Request(req.url, { headers: h, cache: 'no-store', credentials: 'same-origin' })).catch(() => null);
    if (r && r.status === 304) { await cache.put(key, prev.clone()).catch(() => {}); return prev; }   // 직전 캐시는 지우지 않는다: 아직 예전 버전으로 도는 탭이 쓴다(다음 버전 활성화 때 정리)
    if (r && r.ok) { cache.put(key, r.clone()).catch(() => {}); return r; }
  }
  // cache:'no-cache' — 브라우저 HTTP 캐시가 휴리스틱으로 들고 있는 예전 GLB · WebP · 음성을 새 버전 캐시에 담지 않도록 반드시 재검증
  const r = await net(new Request(req.url, { credentials: 'same-origin', cache: 'no-cache' }));
  if (r.ok && r.status === 200 && r.type === 'basic') cache.put(key, r.clone()).catch(() => {});   // 기다리지 않는다: 본문은 스트리밍으로 바로 넘긴다
  return r;
}
// 탭(클라이언트)별 버전: net.js 가 {type:'hello', v} 를 보낸다. ?v= 가 없는 요청(lang/*.json · manifest 등)도
// 예전 버전 탭이면 그 버전 캐시에서 준다. 워커가 멈췄다 다시 뜨면 잊으므로 net.js 가 컨트롤러가 바뀔 때마다 다시 알린다.
const clientVer = new Map();
async function asset(req, clientId) {
  const key = keyOf(req.url);
  const cv = clientId && clientVer.get(clientId);
  if (cv && cv !== VERSION && !new URL(req.url).searchParams.has('v')) { const old = await caches.match(key, { cacheName: PREFIX + cv }).catch(() => null); if (old) return old; }
  // 예전 버전 페이지의 요청(?v=<이전>)은 그 버전 캐시에서 — 한 세션 안에서 예전/새 모듈이 섞이지 않게
  const rv = new URL(req.url).searchParams.get('v');
  // 다른 버전(?v=) 요청은 이 버전 캐시에 넣지 않는다: 새 버전 페이지가 넘겨받기 전(예전 워커 아래)에 보낸 요청이
  // 예전 캐시를 새 파일로 덮어 예전 탭에 섞이던 문제 방지 → 그 버전 캐시에 있으면 그것, 없으면 캐시 없이 네트워크
  if (rv && rv !== VERSION && GAMEVER.test(rv)) { const old = await caches.match(key, { cacheName: PREFIX + rv }).catch(() => null); return old || net(new Request(req.url, { credentials: 'same-origin', cache: 'no-cache' })); }
  const hit = await caches.match(key, { cacheName: CACHE });
  if (hit) return hit;
  let p = inflight.get(key);
  if (!p) { p = fromNetwork(req, key); inflight.set(key, p); p.then(() => inflight.delete(key), () => inflight.delete(key)); }
  return (await p).clone();
}
// 첫 화면(HTML)은 이 판의 것만 담고, 서버가 끊기면 이 판의 것을 먼저 준다. 캐시마다 담긴 차례로 찾으면 판을 올린 뒤에도 앞 판의 첫 화면이 나오고,
// 아직 깔리지 않은 새 판의 것을 담아 두면 그 코드를 받을 길이 없어 빈 화면이 된다
const pageVer = t => (t.match(/net\.js\?v=(\d+)/) || [])[1];
const keepPage = async (key, r) => { const v = pageVer(await r.clone().text()); if (!v || v === VERSION) await (await caches.open(CACHE)).put(key, r); };
const keptPage = async key => { const c = await caches.open(CACHE); return await c.match(key) || (key.endsWith('/') ? c.match(key + 'index.html') : undefined); };
// 서버에는 줄을 서지 않고 묻는다: 로딩 중에 새로고침하면 앞 페이지가 청해 둔 수백 개가 다 올 때까지 빈 화면이었다.
// 브라우저의 보통 캐시(10분)도 믿지 않는다: 거기 남은 앞 판의 첫 화면을 받으면 새 워커가 옛 판을 다시 깔았다 되돌아오느라 세 번 새로고침하며 10초를 넘겼다.
// 한 번 물어 안 되면 담아 둔 것을 바로 준다(되풀이해 묻는 것은 담아 둔 것이 없을 때만)
async function page(req) {
  const key = keyOf(req.url), ask = new Request(req.url, { cache: 'no-cache', credentials: 'same-origin', redirect: req.redirect });
  let r = await net(ask, TRIES - 1, false).catch(() => null);
  if (!r || retryable(r.status)) {
    const hit = await keptPage(key).catch(() => null); if (hit) return hit;
    try { r = await net(ask, 1, false); } catch (e) { for (const c of await oldCaches()) { const old = await c.match(key); if (old) return old; } throw e; }
  }
  if (r.ok && r.type === 'basic') keepPage(key, r.clone()).catch(() => {});   // 기다리지 않는다: 다른 파일을 담느라 밀리면 페이지가 그만큼 늦게 뜬다
  return r;
}

// 첫 방문 때 워커가 넘겨받기 전에 받은 파일들을 캐시에 옮겨 담는다(net.js 가 목록을 보냄 · 대개 HTTP 캐시에서 바로 나온다)
self.addEventListener('message', e => {
  const d = e.data;
  if (d && d.type === 'skipWaiting') { self.skipWaiting(); return; }   // net.js: 게임 시작 전이거나, 플레이어가 저장한 뒤
  if (d && d.type === 'hello' && e.source && /^\d+$/.test(String(d.v))) { clientVer.set(e.source.id, String(d.v)); if (clientVer.size > 64) clientVer.delete(clientVer.keys().next().value); if (Date.now() >= tidyAt) { tidyAt = Infinity; e.waitUntil(tidy().catch(() => {})); } return; }
  if (d && d.type === 'version' && e.source) { e.source.postMessage({ type: 'version', v: VERSION }); return; }
  if (!d || d.type !== 'warm' || !Array.isArray(d.urls)) return;
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    for (const url of d.urls.slice(0, 2000)) {
      try {
        const u = new URL(url); if (u.origin !== self.location.origin || u.pathname.endsWith('/sw.js')) continue;
        const key = keyOf(url);
        if (await cache.match(key) || inflight.has(key)) continue;
        const r = await net(new Request(url, { credentials: 'same-origin' }));
        if (r.ok && r.status === 200 && r.type === 'basic') await cache.put(key, r);
      } catch (err) { /* ignore */ }
    }
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const u = new URL(req.url);
  if (u.origin !== self.location.origin) return;
  if (u.pathname.endsWith('/sw.js')) return;
  if (req.mode === 'navigate' || u.pathname.endsWith('/') || u.pathname.endsWith('.html')) { e.respondWith(page(req)); return; }
  if (req.cache === 'no-store' || req.cache === 'reload') return;
  e.respondWith(asset(req, e.clientId));
});
