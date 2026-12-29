// 미니게임 점검용 가짜 브라우저: 진짜 minigames.js 를 Node 에서 그대로 돌린다 (화면은 그리지 않고, 이벤트 · 타이머 · DOM 만 흉내 낸다)
//   시계는 손으로 넘긴다: env.step(ms, fps) — 30 · 144 프레임을 같은 코드로 시험한다
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
import * as THREE from '../../vendor/three.module.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

class Ev { constructor(type, o = {}) { Object.assign(this, { bubbles: false, cancelable: false }, o); this.type = type; this.defaultPrevented = false; this.isTrusted = false; } preventDefault() { if (this.cancelable) this.defaultPrevented = true; } stopPropagation() { this._stop = true; } stopImmediatePropagation() { this._stop = this._now = true; } }
class Target {
  constructor() { this._l = []; }
  addEventListener(t, f, o) { const c = !!(o === true || (o && o.capture)); if (!this._l.some(x => x.t === t && x.f === f && x.c === c)) this._l.push({ t, f, c }); }
  removeEventListener(t, f, o) { const c = !!(o === true || (o && o.capture)); this._l = this._l.filter(x => !(x.t === t && x.f === f && x.c === c)); }
  _run(e, phase) { for (const x of this._l.slice()) if (x.t === e.type && (phase === 2 || x.c === (phase === 1))) { x.f.call(this, e); if (e._now) return; } if (phase !== 1 && typeof this['on' + e.type] === 'function') this['on' + e.type](e); }
  dispatchEvent(e) {
    e.target = this; const up = []; for (let n = this._up; n; n = n._up) up.push(n);
    for (const n of up.slice().reverse()) { n._run(e, 1); if (e._stop) return !e.defaultPrevented; }
    this._run(e, 2); if (e.bubbles) for (const n of up) { if (e._stop) break; n._run(e, 3); }
    return !e.defaultPrevented;
  }
}
const styleOf = () => { const s = {}; Object.defineProperty(s, 'cssText', { get: () => Object.entries(s).map(([k, v]) => `${k}:${v}`).join(';'), set(v) { for (const k of Object.keys(s)) delete s[k]; String(v).split(';').forEach(p => { const i = p.indexOf(':'); if (i > 0) s[p.slice(0, i).trim().replace(/-([a-z])/g, (m, c) => c.toUpperCase())] = p.slice(i + 1).trim(); }); }, enumerable: false }); s.setProperty = undefined; Object.defineProperty(s, 'setProperty', { value: (k, v) => { s[k] = v; }, enumerable: false }); Object.defineProperty(s, 'removeProperty', { value: k => { delete s[k]; }, enumerable: false }); return s; };

export async function createEnv({ gl = true, seed = 1, width = 1280, height = 720, pads = null, classes = '' } = {}) {
  let now = 1000, idN = 1, rnd = seed >>> 0; const timers = new Map(), frames = new Map(), stats = { gl: 0, glMade: 0, observers: 0, warns: [], text: [], sfx: [] };
  const M = Object.create(Math); M.random = () => { rnd = (rnd + 0x6D2B79F5) | 0; let t = Math.imul(rnd ^ (rnd >>> 15), 1 | rnd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const win = new Target(), obs = new Set();
  class Node extends Target {
    constructor(tag) { super(); this.tagName = tag.toUpperCase(); this.childNodes = []; this.parentNode = null; this.attrs = {}; this.style = styleOf(); this._cls = new Set();
      this.classList = { add: (...a) => a.forEach(c => this._cls.add(c)), remove: (...a) => a.forEach(c => this._cls.delete(c)), contains: c => this._cls.has(c), toggle: (c, on) => { const v = on === undefined ? !this._cls.has(c) : on; v ? this._cls.add(c) : this._cls.delete(c); return v; } };
      this.dataset = new Proxy({}, { get: (_, k) => this.attrs['data-' + String(k).replace(/[A-Z]/g, c => '-' + c.toLowerCase())], set: (_, k, v) => { this.attrs['data-' + String(k).replace(/[A-Z]/g, c => '-' + c.toLowerCase())] = String(v); return true; } });
      if (tag === 'canvas') { this.width = 300; this.height = 150; } }
    get _up() { return this.parentNode || (this === doc.documentElement ? doc : null); }
    get id() { return this.attrs.id || ''; } set id(v) { this.attrs.id = v; }
    get className() { return [...this._cls].join(' '); } set className(v) { this._cls = new Set(String(v).split(/\s+/).filter(Boolean)); }
    get children() { return this.childNodes.filter(n => n.tagName !== '#TEXT'); } get firstElementChild() { return this.children[0] || null; } get firstChild() { return this.childNodes[0] || null; }
    get parentElement() { return this.parentNode; } get nextSibling() { const p = this.parentNode; return p ? p.childNodes[p.childNodes.indexOf(this) + 1] || null : null; }
    get isConnected() { let n = this; while (n.parentNode) n = n.parentNode; return n === doc.documentElement; }
    get textContent() { return this.tagName === '#TEXT' ? this._t : this.childNodes.map(n => n.textContent).join(''); }
    set textContent(v) { this.childNodes.forEach(n => { n.parentNode = null; }); this.childNodes = []; if (v !== '') { const t = new Node('#text'); t._t = String(v); t.parentNode = this; this.childNodes.push(t); } touch(this); }
    get innerHTML() { return this._html || ''; } set innerHTML(v) { this.childNodes.forEach(n => { n.parentNode = null; }); this.childNodes = []; this._html = String(v); parse(this, this._html); touch(this); }
    _detach() { const p = this.parentNode; if (p) { p.childNodes = p.childNodes.filter(n => n !== this); this.parentNode = null; } }
    insertBefore(n, ref) { n._detach(); const i = ref ? this.childNodes.indexOf(ref) : -1; if (ref && i < 0) throw new Error('insertBefore: 기준이 자식이 아님'); i < 0 ? this.childNodes.push(n) : this.childNodes.splice(i, 0, n); n.parentNode = this; touch(this); return n; }
    appendChild(n) { return this.insertBefore(n, null); } append(...a) { a.forEach(n => this.appendChild(n)); } remove() { const p = this.parentNode; this._detach(); if (p) touch(p); } after(n) { this.parentNode.insertBefore(n, this.nextSibling); }
    insertAdjacentHTML(w, h) { const t = new Node('div'); parse(t, h); const ref = w === 'afterbegin' ? this.firstChild : null; t.childNodes.slice().forEach(n => this.insertBefore(n, ref)); }
    setAttribute(k, v) { if (k === 'class') this.className = v; else this.attrs[k] = String(v); } getAttribute(k) { return this.attrs[k] ?? null; }
    contains(n) { for (; n; n = n.parentNode) if (n === this) return true; return false; }
    matches(sel) { return sel.split(',').some(s => one(this, s.trim())); } closest(sel) { for (let n = this; n && n.attrs; n = n.parentNode) if (n.matches(sel)) return n; return null; }
    querySelectorAll(sel) { const out = []; const walk = n => n.children.forEach(c => { if (c.matches(sel)) out.push(c); walk(c); }); walk(this); return out; } querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
    get offsetWidth() { return this.tagName === 'CANVAS' ? this.width : 480; } get offsetHeight() { return this.tagName === 'CANVAS' ? this.height : 200; }
    getBoundingClientRect() { const w = this.offsetWidth, h = this.offsetHeight; return { left: 0, top: 0, right: w, bottom: h, width: w, height: h, x: 0, y: 0 }; }
    click() { this.dispatchEvent(new E.MouseEvent('click', { bubbles: true, cancelable: true, clientX: 1, clientY: 1 })); } focus() {} blur() {}
    getContext() { return this._ctx || (this._ctx = ctx2d(this)); }
  }
  const one = (n, sel) => { const parts = sel.split(/\s+/), last = parts.pop(); if (!simple(n, last)) return false; let p = n.parentNode; while (parts.length) { const s = parts.pop(); while (p && !(p.attrs && simple(p, s))) p = p.parentNode; if (!p) return false; p = p.parentNode; } return true; };
  const simple = (n, s) => { let ok = true; s = s.replace(/:not\(([^)]*)\)/g, (m, x) => { if (simple(n, x)) ok = false; return ''; }); for (const m of s.matchAll(/([#.]?)([\w-]+)|\[([\w-]+)(?:="?([^"\]]*)"?)?\]/g)) { if (m[3]) { const v = m[3] === 'class' ? n.className : n.attrs[m[3]]; if (v === undefined || (m[4] !== undefined && v !== m[4])) ok = false; } else if (m[1] === '#') ok = ok && n.id === m[2]; else if (m[1] === '.') ok = ok && n._cls.has(m[2]); else ok = ok && n.tagName === m[2].toUpperCase(); } return ok; };
  const parse = (root, h) => { let cur = root; const VOID = /^(br|img|input|hr)$/i; for (const m of h.matchAll(/<\/(\w+)>|<(\w+)([^>]*)>|([^<]+)/g)) { if (m[1]) { let c = cur; while (c !== root && c.tagName !== m[1].toUpperCase()) c = c.parentNode; if (c !== root) cur = c.parentNode; } else if (m[2]) { const n = new Node(m[2]); for (const a of m[3].matchAll(/([\w-]+)(?:="([^"]*)")?/g)) { if (a[1] === 'style') n.style.cssText = a[2] || ''; else n.setAttribute(a[1], a[2] || ''); } n.parentNode = cur; cur.childNodes.push(n); if (!VOID.test(m[2])) cur = n; } else { const t = new Node('#text'); t._t = m[4]; t.parentNode = cur; cur.childNodes.push(t); } } };
  const ctx2d = cv => { const grad = { addColorStop() {} }, own = { canvas: cv, measureText: t => ({ width: String(t).length * 7 }), createLinearGradient: () => grad, createRadialGradient: () => grad, createPattern: () => ({}), getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(Math.max(4, w * h * 4)), width: w, height: h }), createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }), fillText: t => { stats.draws++; if (cv.isConnected) stats.text.push(String(t)); } }; return new Proxy(own, { get: (o, k) => k in o ? o[k] : (typeof k === 'string' && /^[a-z]/.test(k) ? (() => { stats.draws++; }) : undefined), set: (o, k, v) => { o[k] = v; return true; } }); };
  stats.draws = 0;
  const doc = new Target(); doc._up = win; doc.createElement = t => new Node(t); doc.documentElement = new Node('html'); doc.head = new Node('head'); doc.body = new Node('body'); doc.documentElement.appendChild = Node.prototype.appendChild;
  let pending = []; const touch = n => { for (const o of obs) if (o.el && o.el.contains && o.el.contains(n)) pending.push(o); };
  doc.documentElement.childNodes.push(doc.head, doc.body); doc.head.parentNode = doc.body.parentNode = doc.documentElement; doc.getElementById = id => doc.documentElement.querySelector('#' + id); doc.querySelector = s => doc.documentElement.querySelector(s); doc.querySelectorAll = s => doc.documentElement.querySelectorAll(s); doc.elementFromPoint = () => env.hover || null; doc.hidden = false;
  const flush = () => { for (let i = 0; pending.length && i < 20; i++) { const l = [...new Set(pending)]; pending = []; l.forEach(o => obs.has(o) && o.fn([])); } };
  const E = { Event: Ev, MouseEvent: class extends Ev { constructor(t, o) { super(t, { clientX: 0, clientY: 0, button: 0, buttons: 0, shiftKey: false, ...o }); } }, KeyboardEvent: class extends Ev { constructor(t, o) { super(t, { code: '', key: '', repeat: false, shiftKey: false, ...o }); } } };
  E.PointerEvent = class extends E.MouseEvent { constructor(t, o) { super(t, { pointerId: 1, pointerType: 'mouse', ...o }); } }; E.WheelEvent = class extends E.MouseEvent { constructor(t, o) { super(t, { deltaY: 0, ...o }); } };
  class GL { constructor() { if (!gl) throw new Error('WebGL 없음'); stats.gl++; stats.glMade++; this.domElement = new Node('canvas'); this.shadowMap = {}; this._alive = true; } setPixelRatio() {} setSize(w, h) { this.domElement.width = w; this.domElement.height = h; } setClearColor() {} render(s, c) { if (!this._alive) stats.warns.push('닫힌 WebGL 화면에 그림'); stats.renders = (stats.renders || 0) + 1; this.last = [s, c]; if (env.matrices) { s.updateMatrixWorld(); c.updateMatrixWorld(); } this.domElement._last = this.last; } dispose() { if (this._alive) { this._alive = false; stats.gl--; } } forceContextLoss() {} }
  const env = {
    stats, win, doc, E, matrices: gl, hover: null,
    globals: { window: win, document: doc, performance: { now: () => now }, Math: M, navigator: { getGamepads: pads ? () => [pads] : undefined }, innerWidth: width, innerHeight: height, devicePixelRatio: 1,
      setTimeout: (f, ms = 0) => { timers.set(idN, { at: now + ms, f }); return idN++; }, clearTimeout: id => timers.delete(id), setInterval: (f, ms) => { timers.set(idN, { at: now + ms, f, ms }); return idN++; }, clearInterval: id => timers.delete(id),
      requestAnimationFrame: f => { frames.set(idN, f); return idN++; }, cancelAnimationFrame: id => frames.delete(id), addEventListener: (...a) => win.addEventListener(...a), removeEventListener: (...a) => win.removeEventListener(...a), dispatchEvent: e => win.dispatchEvent(e),
      MouseEvent: E.MouseEvent, KeyboardEvent: E.KeyboardEvent, PointerEvent: E.PointerEvent, WheelEvent: E.WheelEvent, Event: Ev, matchMedia: () => ({ matches: false }), getComputedStyle: n => ({ position: n.style.position || 'static' }), Image: class { set src(v) { this._s = v; } },
      MutationObserver: class { constructor(fn) { this.fn = fn; } observe(el) { this.el = el; obs.add(this); } disconnect() { obs.delete(this); } }, console: { ...console, warn: (...a) => stats.warns.push(a.map(x => x && x.stack || String(x)).join(' ')) },
      __sfx: new Proxy({}, { get: (_, k) => () => { stats.sfx.push(k); } }), __THREE: { ...THREE, WebGLRenderer: GL } },
    step(ms, fps = 60) { const end = now + ms, dt = 1000 / fps; while (now < end - 1e-6) { now = Math.min(end, now + dt); for (;;) { let id = 0, best = null; for (const [i, t] of timers) if (t.at <= now && (!best || t.at < best.at)) { best = t; id = i; } if (!best) break; if (best.ms) best.at += best.ms; else timers.delete(id); best.f(); flush(); } const fs2 = [...frames]; frames.clear(); fs2.forEach(([, f]) => { f(now); flush(); }); } flush(); },
    // 남은 흔적 세기: 공용 무대(ST)의 렌더러 하나는 계속 두고 쓰는 것이라 gl 에 1 까지 허용
    leaks: () => ({ timers: timers.size, frames: frames.size, win: win._l.length, doc: doc._l.length, body: doc.getElementById('mgBody')._l.length, obs: obs.size, gl: stats.gl }),
    seed: v => { rnd = v >>> 0; }, now: () => now, flush,
    key(code, o = {}) { win.dispatchEvent.call(doc.body, new E.KeyboardEvent('keydown', { code, key: code, bubbles: true, cancelable: true, ...o })); flush(); }, keyUp(code) { doc.body.dispatchEvent(new E.KeyboardEvent('keyup', { code, key: code, bubbles: true, cancelable: true })); flush(); },
    tap(code, o) { env.key(code, o); env.keyUp(code); },
    mouse(type, el, x, y, o = {}) { const C = type === 'wheel' ? E.WheelEvent : /^pointer/.test(type) ? E.PointerEvent : E.MouseEvent; el.dispatchEvent(new C(type, { clientX: x, clientY: y, bubbles: true, cancelable: true, ...o })); flush(); },
    click(el, x, y, o) { env.mouse('pointerdown', el, x, y, o); env.mouse('mousedown', el, x, y, o); env.mouse('pointerup', el, x, y, o); env.mouse('mouseup', el, x, y, o); env.mouse(o && o.button === 2 ? 'contextmenu' : 'click', el, x, y, o); },
  };
  doc.body.className = classes;
  parse(doc.body, '<div id="mg" class="overlay"><div class="win"><div class="head"><b id="mgTitle"></b><button class="x" id="mgCancel">포기</button></div><div id="mgHint"></div><div id="mgBody"></div><div id="mgStatus"></div></div></div>');
  const names = Object.keys(env.globals).join(', '), src = fs.readFileSync(path.join(ROOT, 'minigames.js'), 'utf8').replace(/^import \{ sfx \}[^\n]*$/m, 'const sfx = __sfx;').replace(/^import \* as THREE[^\n]*$/m, 'const THREE = __THREE;');
  if (/^import /m.test(src)) throw new Error('minigames.js 의 import 가 바뀌었다 — fakeDom.mjs 도 고칠 것');
  const slot = '__mgEnv' + (globalThis.__mgEnvN = (globalThis.__mgEnvN || 0) + 1); globalThis[slot] = env.globals;
  const mod = await import('data:text/javascript;base64,' + Buffer.from(`const { ${names} } = globalThis[${JSON.stringify(slot)}];\n` + src + '\n//# sourceURL=minigames.js').toString('base64')); delete globalThis[slot];
  env.MG = mod.MG; env.run = (k, o) => { const st = { ok: null, get done() { return !mod.MG.active; } }; mod.run(k, o).then(r => { st.ok = r.ok; }); flush(); return st; };
  return env;
}
export { ROOT, pathToFileURL };
