// 겹침 감사(tools/audit) 환경: 브라우저 없이 Node 로 학교를 짓는다 — 그림은 비우고 모양(삼각형)만 진짜로 읽는다
//   · 합친 메시도 물건 하나하나로 볼 수 있게, 합치는 함수가 조각 경계(userData.parts)를 남기도록 불러올 때만 덧댄다 (게임 파일은 그대로)
import fs from 'node:fs'; import { registerHooks } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';
export const ROOT = new URL('../../', import.meta.url).href, PROJ = fileURLToPath(ROOT);
export const V = '?v=' + /VERSION = (\d+)/.exec(fs.readFileSync(PROJ + 'version.js', 'utf8'))[1];
const noop = () => {}, GRAD = { addColorStop: noop };
const ctx2d = cv => new Proxy({ canvas: cv, measureText: s => ({ width: String(s).length * 8, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }), getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)), width: w, height: h }),
  createImageData: (w, h) => ({ data: new Uint8ClampedArray(Math.max(1, (w.width || w) * (w.height || h) * 4)), width: w.width || w, height: w.height || h }), createLinearGradient: () => GRAD, createRadialGradient: () => GRAD, createConicGradient: () => GRAD,
  createPattern: () => ({ setTransform: noop }), getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }), getLineDash: () => [], isPointInPath: () => false }, { get: (t, k) => (k in t ? t[k] : noop), set: (t, k, v) => { t[k] = v; return true; } });
class El { constructor(tag) { this.tagName = String(tag).toUpperCase(); this.style = { setProperty: noop }; this.width = 300; this.height = 150; this.dataset = {}; this.children = []; this.classList = { add: noop, remove: noop, toggle: noop, contains: () => false }; }
  getContext(k) { return k === '2d' ? (this._c ||= ctx2d(this)) : null; } toDataURL() { return 'data:,'; } addEventListener() {} removeEventListener() {} setAttribute() {} getAttribute() { return null; } appendChild(c) { return c; } append() {} remove() {} insertBefore(c) { return c; } querySelector() { return new El('div'); } querySelectorAll() { return []; } getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 100 }; } focus() {} click() {} }
globalThis.document ||= { createElement: t => new El(t), createElementNS: (n, t) => new El(t), body: new El('body'), head: new El('head'), documentElement: new El('html'), baseURI: 'http://localhost/', addEventListener: noop, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, fonts: { ready: Promise.resolve(), load: async () => [] } };
globalThis.window ||= globalThis; globalThis.location ??= { search: '?nobake', href: 'http://localhost/?nobake', hostname: 'localhost' }; globalThis.localStorage ??= { getItem: () => null, setItem: noop, removeItem: noop };
globalThis.addEventListener ??= noop; globalThis.innerWidth ??= 1280; globalThis.innerHeight ??= 720; globalThis.devicePixelRatio ??= 1; globalThis.requestAnimationFrame ??= () => 0; globalThis.matchMedia ??= () => ({ matches: false, addEventListener: noop });
globalThis.Image ??= class extends El { constructor() { super('img'); } }; globalThis.OffscreenCanvas ??= class extends El { constructor(w, h) { super('canvas'); this.width = w; this.height = h; } };
// 되풀이 · 늦은 정리 타이머는 스스로 돌지 않는다: 감사가 순서대로 직접 부른다 (LATE)
export const LATE = []; const st0 = globalThis.setTimeout, si0 = globalThis.setInterval;
globalThis.setTimeout = (f, ms = 0, ...a) => { if (ms >= 400) { LATE.push([ms, f, a]); return { unref() {}, ref() {} }; } return st0(f, ms, ...a); };
globalThis.setInterval = (...a) => { const t = si0(...a); t.unref?.(); clearInterval(t); return t; };
export const pause = ms => new Promise(r => st0(r, ms));

const MERGE_TAG = `
function __auditParts(geometries, out) { if (!out) return out; const idx = out.index, parts = []; let s = 0;
  for (const g of geometries) { const n = g.index ? g.index.count : g.attributes.position.count, p = g.userData && g.userData.parts; if (p) for (const q of p) parts.push([s + q[0], q[1], q[2]]); else parts.push([s, n, (g.userData && g.userData.src) || '']); s += n; } out.userData = { ...out.userData, parts }; return out; }
`;
registerHooks({ load(url, ctx, next) {
  const r = next(url, ctx); if (!url.startsWith(ROOT)) return r; const f = url.slice(ROOT.length).replace(/\?.*/, ''); let s;
  if (f === 'vendor/addons/utils/BufferGeometryUtils.js') { s = String(r.source); const n = s.replace('function mergeGeometries( geometries, useGroups = false ) {', 'function mergeGeometries( geometries, useGroups = false ) { return __auditParts( geometries, __merge0( geometries, useGroups ) ); }\nfunction __merge0( geometries, useGroups = false ) {'); if (n === s) throw Error('audit: mergeGeometries 를 못 찾음'); return { ...r, source: n + MERGE_TAG }; }
  if (f === 'world.js') { s = String(r.source); const n = s.replace('m.setIndex(idx); return m;', 'm.setIndex(idx); { let q = 0; m.userData.parts = list.map(g => { const c = g.index.count, o = [q, c, (g.userData && g.userData.src) || ""]; q += c; return o; }); } return m;'); if (n === s) throw Error('audit: world.js merge 를 못 찾음'); return { ...r, source: n }; }
  return r; } });

export const THREE = await import(ROOT + 'vendor/three.module.js');
const { GLTFLoader } = await import(ROOT + 'vendor/addons/loaders/GLTFLoader.js'); await import(ROOT + 'gltfSetup.js' + V); THREE.Cache.enabled = false;
export const { MeshBVH, ExtendedTriangle, acceleratedRaycast } = await import(ROOT + 'vendor/addons/bvh/three-mesh-bvh.module.js');
// 파일은 디스크에서 바로, 그림은 읽지 않는다
const toFile = u => { u = String(u).replace(/[?#].*/, ''); if (u.startsWith('file:')) return fileURLToPath(u); return PROJ + u.replace(/^http:\/\/localhost\//, '').replace(/^\.?\//, ''); };
export const LOADS = { pending: 0, failed: [] };
THREE.FileLoader.prototype.load = function (url, ok, prog, err) { const p = toFile((this.path || '') + url); LOADS.pending++; fs.readFile(p, (e, b) => { LOADS.pending--; if (e) { LOADS.failed.push(url); err && err(e); return; } ok(this.responseType === 'arraybuffer' ? b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) : this.responseType === 'json' ? JSON.parse(b.toString()) : b.toString()); }); };
THREE.ImageLoader.prototype.load = function () { return new El('img'); }; THREE.ImageBitmapLoader.prototype.load = function () {};
const parse0 = GLTFLoader.prototype.parse;
GLTFLoader.prototype.parse = function (...a) { if (!this.__noTex) { this.__noTex = true; this.register(p => { p.loadTexture = async () => null; p.assignTexture = async () => null; return { name: 'AUDIT_NOTEX' }; }); } return parse0.apply(this, a); };
globalThis.fetch = async u => { const p = toFile(typeof u === 'string' ? u : u.url || u.href); try { const b = fs.readFileSync(p); return { ok: true, status: 200, json: async () => JSON.parse(b), text: async () => b.toString(), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } catch { return { ok: false, status: 404 }; } };
// 만든 자리 기록 (AUDIT_SRC=1): 어긋난 상자를 어느 줄이 세웠는지
if (process.env.AUDIT_SRC) { Error.stackTraceLimit = 7; const B = THREE.BufferGeometry.prototype, sa = B.setAttribute;
  B.setAttribute = function (k, a) { if (k === 'position' && !this.userData.src) { const st = new Error().stack.split('\n').slice(2).filter(l => /overlap|v57|seorin/.test(l) || l.includes(PROJ.slice(0, 3))).filter(l => !/three\.(core|module)|BufferGeometryUtils|audit/.test(l)).slice(0, 4).map(l => (/([\w.]+)(?:\?[^:]*)?:(\d+):(\d+)\)?$/.exec(l) || []).slice(1).join(':')); this.userData = { ...this.userData, src: st.join(' < ') }; } return sa.call(this, k, a); }; }
// 다 지은 뒤 메모리 비우기: 장면에 없는 원본 지오메트리(합치기 전 조각 · 모델 저장소)와 법선 · 그림 좌표를 버린다
const GEO = [], BGP = THREE.BufferGeometry.prototype, sa1 = BGP.setAttribute; BGP.setAttribute = function (k, a) { if (k === 'position' || k === 'uv') { if (!this.__seen) { Object.defineProperty(this, '__seen', { value: 1, enumerable: false }); GEO.push(new WeakRef(this)); } } return sa1.call(this, k, a); };
export function slim(scene) { for (const w of trees) { const g = w.deref(); if (g) delete g.boundsTree; } trees = []; const keep = new Set(); scene.traverse(o => o.geometry && keep.add(o.geometry)); for (const w of GEO.splice(0)) { const g = w.deref(); if (!g) continue; const k = keep.has(g); for (const n of Object.keys(g.attributes)) if (n !== 'position' || !k) delete g.attributes[n]; g.morphAttributes = {}; if (!k) { g.index = null; delete g.userData.parts; } } globalThis.gc?.(); }
// 짓는 동안 게임 코드가 쏘는 광선을 빠르게: 여러 번 맞는 큰 지오메트리에만 BVH 를 세운다 (결과는 같다)
const ray0 = THREE.Mesh.prototype.raycast, hits = new WeakMap(); let trees = [];
THREE.Mesh.prototype.raycast = function (r, out) { const g = this.geometry; if (g && !g.boundsTree) { const a = g.attributes.position, n = (hits.get(g) || 0) + 1; hits.set(g, n); if (n > 2 && a && !a.isInterleavedBufferAttribute && (g.index ? g.index.count : a.count) > 900 && !Array.isArray(this.material)) { try { g.boundsTree = new MeshBVH(g, { indirect: true }); trees.push(new WeakRef(g)); } catch { hits.set(g, -1e9); } } } return (g && g.boundsTree ? acceleratedRaycast : ray0).call(this, r, out); };
export const imp = f => import(ROOT + f + V);
export const mem = () => { const m = process.memoryUsage(); peak = Math.max(peak, m.rss); return [m.rss, m.heapUsed, m.arrayBuffers, peak].map(v => Math.round(v / 1048576)).join(' · '); }; let peak = 0;   // 지금 · 힙 · 배열 · 꼭대기 (MB)
