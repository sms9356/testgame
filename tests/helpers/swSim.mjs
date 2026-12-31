// 서비스 워커(sw.js)를 브라우저 없이 그대로 돌리는 틀: 가짜 캐시 · 서버 · 시계
//   시계는 진짜 시간과 상관없다: 할 일이 모두 멎고 누군가 기다리고 있을 때만 다음 알람으로 건너뛴다 → 느린 컴퓨터에서도 결과가 같다
//   const w = createWorld(); w.deploy(site(580)); const s = w.worker(580); await s.install(); await s.activate(); await s.get('a.glb')
import fs from 'node:fs'; import vm from 'node:vm'; import { webcrypto, createHash } from 'node:crypto';
export const BASE = 'https://seorin.test/game/';
export const gitId = b => createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex');
const src0 = fs.readFileSync(new URL('../../sw.js', import.meta.url), 'utf8');

export function createWorld() {
  const W = { log: [], bytes: 0, site: null, down: false, quota: false, before: null, mem: { now: 0, max: 0, n: 0 }, store: new Map(), now: 1.7e12, counted: 0, onPut: null };
  const alarms = []; let busy = 0, asking = 0, seq = 0, pumping = false;
  const turn = () => new Promise(r => setImmediate(r)), work = async p => { busy++; try { return await p; } finally { busy--; } }, tick = () => work(turn());
  const timer = (f, ms = 0) => { alarms.push({ at: W.now + Math.max(0, ms), n: seq++, f }); alarms.sort((a, b) => a.at - b.at || a.n - b.n); pump(); };
  async function pump() { if (pumping) return; pumping = true; while (alarms.length && asking) { let calm = 0; while (calm < 4 && asking) { await turn(); calm = busy ? 0 : calm + 1; } if (!asking || !alarms.length) break; const a = alarms.shift(); W.now = Math.max(W.now, a.at); a.f(); } pumping = false; }
  const drive = async p => { asking++; pump(); try { return await p; } finally { asking--; } };   // 기다리는 사람이 있는 동안만 시간이 흐른다
  W.wait = ms => drive(new Promise(r => timer(r, ms)));
  // 응답: 본문은 한 번만 읽힌다(진짜와 같다)
  class Res {
    constructor(body, o = {}) { this.b = Buffer.isBuffer(body) ? body : Buffer.from(body ?? ''); this.status = o.status ?? 200; this.ok = this.status >= 200 && this.status < 300; this.headers = new Headers(o.headers); this.url = o.url || ''; this.type = o.type || 'default'; this.bodyUsed = false; this.broken = o.broken; this.kept = o.kept; }
    take() { if (this.bodyUsed) throw new TypeError('body stream already read'); this.bodyUsed = true; if (this.broken) throw new TypeError('Failed to read'); return this.b; }
    copy(o = {}) { return new Res(this.b, { status: this.status, headers: this.headers, url: this.url, type: this.type, broken: this.broken, ...o }); }
    clone() { if (this.bodyUsed) throw new TypeError('body used'); return this.copy({ kept: this.kept }); }
    async arrayBuffer() { if (this.kept) { W.mem.now++; W.mem.n++; W.mem.max = Math.max(W.mem.max, W.mem.now); } await tick(); try { const b = this.take(); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); } catch (e) { if (this.kept) W.mem.now--; throw e; } }
    async text() { await tick(); return this.take().toString('utf8'); }
  }
  class Req { constructor(u, o = {}) { const s = typeof u === 'string' ? { url: u } : u; this.url = new URL(s.url, BASE).href; this.method = o.method || s.method || 'GET'; this.headers = new Headers(o.headers || s.headers); this.cache = o.cache || s.cache || 'default'; this.credentials = o.credentials || 'same-origin'; this.mode = o.mode || s.mode || 'no-cors'; } }
  const k = q => typeof q === 'string' ? q : q.url;
  class Cache {
    constructor() { this.m = new Map(); }
    async match(q) { await tick(); if (W.onMatch) await W.onMatch(k(q), this); return this.m.get(k(q))?.copy({ kept: true }); }
    async put(q, r) { const b = r.take(); await tick(); if (W.onPut) await W.onPut(k(q)); if (W.quota) throw new DOMException('Quota exceeded', 'QuotaExceededError'); this.m.set(k(q), new Res(b, { status: r.status, headers: r.headers, url: r.url, type: r.type })); }
    async keys() { W.counted++; await tick(); return [...this.m.keys()].map(url => ({ url })); }
  }
  const caches = {
    async open(n) { if (!W.store.has(n)) W.store.set(n, new Cache()); return W.store.get(n); }, async keys() { await tick(); return [...W.store.keys()]; }, async delete(n) { return W.store.delete(n); },
    async match(q, { cacheName } = {}) { for (const [n, c] of W.store) if (!cacheName || n === cacheName) { const r = await c.match(q); if (r) return r; } return undefined; },
  };
  // 서버: 배포할 때마다 모든 파일의 날짜 · ETag 가 새로 찍힌다(GitHub Pages 처럼)
  W.fetch = async req => {
    const u = new URL(req.url), p = decodeURI(u.pathname.slice(new URL(BASE).pathname.length)), e = { p, q: u.search, cond: req.headers.has('if-none-match'), cache: req.cache, status: 0 }; W.log.push(e); if (W.before) await W.before(p, req); await tick();
    if (W.down) throw new TypeError('Failed to fetch'); const b = W.site.files.get(p), etag = `"${W.site.day}-${p.length}"`, o = { url: req.url, type: 'basic', headers: { ETag: etag, 'Last-Modified': 'day ' + W.site.day } };
    if (!b) { e.status = 404; return new Res('없음', { ...o, status: 404 }); } if (req.headers.get('if-none-match') === etag) { e.status = 304; return new Res('', { ...o, status: 304 }); }
    e.status = 200; W.bytes += b.length; return new Res(b, o);
  };
  let day = 0; W.deploy = s => { W.site = { files: s, day: ++day }; return W; }; W.clear = () => { W.log.length = 0; W.bytes = 0; W.mem.max = W.mem.n = 0; };
  W.names = () => [...W.store.keys()].sort(); W.cacheOf = v => W.store.get('seorin-assets-' + v)?.m;
  W.worker = (v, { src = src0, subtle = true } = {}) => {
    const on = {}, sent = [], self = { addEventListener: (t, f) => { (on[t] ??= []).push(f); }, skipWaiting() {}, clients: { async claim() {} }, location: new URL('sw.js?v=' + v, BASE), registration: { scope: BASE },
      crypto: subtle ? { subtle: { async digest(a, b) { try { await tick(); if (W.slowHash) await new Promise(r => timer(r, W.slowHash)); return await work(webcrypto.subtle.digest(a, new Uint8Array(b))); } finally { W.mem.now--; } } } } : {} };
    vm.runInContext(src, vm.createContext({ self, caches, fetch: W.fetch, Request: Req, Response: Res, Headers, URL, TextEncoder, Uint8Array, setTimeout: timer, Date: { now: () => W.now }, console, Math }));
    const fire = async (t, e = {}) => { const p = []; for (const f of on[t] || []) f({ ...e, waitUntil: x => p.push(x) }); await drive(Promise.all(p)); };
    return { v, sent, install: () => fire('install'), activate: () => fire('activate'), message: (data, id = 'tab') => fire('message', { data, source: { id, postMessage: m => sent.push(m) } }),
      /** 페이지가 보내는 요청 → { status, body, url } · 워커가 손대지 않으면 null */
      async get(p, { clientId = 'tab', ...o } = {}) { let r = null; const req = new Req(BASE + p, o); for (const f of on.fetch) f({ request: req, clientId, respondWith: x => { r = x; } }); if (!r) return null; r = await drive(r); return { status: r.status, body: r.take(), url: r.url }; } };
  };
  return W;
}
