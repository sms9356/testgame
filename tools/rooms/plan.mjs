// 본관 · 별관 방 배치표(rooms/*.js) 도구 (v564) — 게임 없이 Node 로 방을 지어 검사하고, CAD(tools/cad/room_cad.py) · 시험(tests/roomSets.test.mjs)에 넘긴다
//   node tools/rooms/plan.mjs [출력.json] [방 이름 일부] : 방마다 가구 · 조사 지점 · 걸을 수 있는 바닥, 어긋난 곳
import fs from 'node:fs'; import { fileURLToPath, pathToFileURL } from 'node:url';
const noop = () => {};
const ctx2d = cv => new Proxy({ canvas: cv, measureText: s => ({ width: String(s).length * 8, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }), getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)), width: w, height: h }),
  createImageData: (w, h) => ({ data: new Uint8ClampedArray(Math.max(1, (w.width || w) * (w.height || h) * 4)), width: w.width || w, height: w.height || h }), createLinearGradient: () => ({ addColorStop: noop }), createRadialGradient: () => ({ addColorStop: noop }), createConicGradient: () => ({ addColorStop: noop }),
  createPattern: () => ({ setTransform: noop }), getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }), getLineDash: () => [], isPointInPath: () => false }, { get: (t, k) => (k in t ? t[k] : noop), set: (t, k, v) => { t[k] = v; return true; } });
class El { constructor(tag) { this.tagName = String(tag).toUpperCase(); this.style = {}; this.width = 300; this.height = 150; this.dataset = {}; } getContext(k) { return k === '2d' ? (this._c ||= ctx2d(this)) : null; } toDataURL() { return 'data:,'; } addEventListener() {} removeEventListener() {} setAttribute() {} appendChild(c) { return c; } }
globalThis.document ||= { createElement: t => new El(t), createElementNS: (n, t) => new El(t), body: new El('body'), documentElement: new El('html'), addEventListener: noop, querySelector: () => null, getElementById: () => null };
globalThis.window ||= globalThis; globalThis.location ??= { search: '', href: 'http://localhost/', hostname: 'localhost' }; globalThis.localStorage ??= { getItem: () => null, setItem: noop, removeItem: noop };
globalThis.Image ??= class extends El { constructor() { super('img'); } }; globalThis.OffscreenCanvas ??= class extends El { constructor(w, h) { super('canvas'); this.width = w; this.height = h; } };
const si0 = globalThis.setInterval; globalThis.setInterval = (...a) => { const t = si0(...a); t.unref?.(); return t; };
const ROOT = new URL('../../', import.meta.url).href;
const V = '?v=' + /VERSION = (\d+)/.exec(fs.readFileSync(new URL('../../version.js', import.meta.url), 'utf8'))[1];   // 게임과 같은 모듈 한 벌을 쓰게
export const MB = await import(ROOT + 'rebuild/mainBuilding.js'), RS = await import(ROOT + 'roomSet.js' + V), RI = await import(ROOT + 'rooms/index.js' + V), { MODEL_BOUNDS } = await import(ROOT + 'modelBounds.js' + V);
const MAIN = { southEntry: true, roofStair: true, centerStair: 'east', bridge: true };
const ANX = { spec: MB.ANNEX_SPEC, plan: MB.ANNEX_PLAN, x: -3, z: -20, ry: Math.PI, bridge: true, endExits: true, name: 'REBUILD_ANNEX', label: '별관', prefix: '', signText: '서린고 별관 · 예술 실습동', noLib: true, classLabel: (f, n) => `3학년 ${n + 5}반` };
export const build = (which, q = '') => { globalThis.location.search = q; try { return MB.buildMainBuilding({ ...(which === 'annex' ? ANX : MAIN) }); } finally { globalThis.location.search = ''; } };
export const bridge = () => MB.buildWalkway({ x1: -5.4, x2: -1.6, z1: -16.4, z2: -3.6, y: 3.6, sup: [-5.66, -1.74] });
const FMT = v => v.toFixed(2), PROJ = fileURLToPath(ROOT), dir = PROJ + 'assets/models/', MBD = MODEL_BOUNDS, NEW = Object.assign({}, ...RI.PACKS.map(p => p.NEW || {}));
const size = m => { const n = m.name.split('_').pop(), q = MBD[m.name] || (NEW[n] && [-NEW[n][0] / 2, 0, -NEW[n][1] / 2, NEW[n][0] / 2, NEW[n][2], NEW[n][1] / 2]); if (!q) return null; const [sx, sy, sz] = m.v || [m.s || 1, m.s || 1, m.s || 1], c = Math.cos(m.ry || 0), s = Math.sin(m.ry || 0), X = [], Z = []; for (const x of [q[0], q[3]]) for (const z of [q[2], q[5]]) { X.push(m.x + x * sx * c + z * sz * s); Z.push(m.z - x * sx * s + z * sz * c); }
  return { x1: Math.min(...X), x2: Math.max(...X), z1: Math.min(...Z), z2: Math.max(...Z), y1: m.y + q[1] * sy, y2: m.y + q[4] * sy }; };
const hit = (a, b, e = .02) => Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1) > e && Math.min(a.z2, b.z2) - Math.max(a.z1, b.z1) > e && Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1) > e;
const SMART = (() => { const s = fs.readFileSync(PROJ + 'smartObjects.js', 'utf8'), q = s.slice(s.indexOf('const ROOM_PLAN = {') + 18); return Function('return ' + q.slice(0, q.indexOf('};') + 1))(); })();
const RULES = [...RI.ROOM_DATA.RULES, ...RS.UR], TXT = { ...RS.UT, ...RI.ROOM_DATA.TXT }, MSG = { ...RS.UM, ...RI.ROOM_DATA.MSG };
// 방 배치표 검사: 벽 뚫음 · 천장 · 문 앞 · 겹침 · 손이 닿는가 · 쪽지 받침 · 이름표 규칙 · 네 언어 → { out, bad, warn }
export function checkRooms(FILT = '', say = () => {}) {
  const out = [], bad = [], warn = [];
  for (const [k, v] of [...Object.entries(RI.ROOM_DATA.TXT), ...Object.entries(RI.ROOM_DATA.MSG)]) for (const e of (Array.isArray(v[0]) ? v : [v])) { if (e.length !== 4 || e.some(t => !t)) bad.push(`글 ${k}: 4개 언어가 아니다`); if (/시신|주검|사체|1998|10년|해마다|십 년/.test(e.join())) bad.push(`글 ${k}: 금지어 ${e[0]}`); if (/ten years|every year|毎年|每年|corpse|body/i.test(e.join())) bad.push(`글 ${k}: 금지어 ${e[1]}`); }
  for (const which of ['main', 'annex', 'bridge']) { const B = which === 'bridge' ? bridge() : build(which), CEIL = 3.1, FH = 3.6;
    for (const m of B.models) if (/^(fac|room|staff|bcast)\//.test(m.name) && !MBD[m.name] && !NEW[m.name.split('_').pop()]) bad.push(`${which} 모델 크기 없음 ${m.name}`);
    const sets = [...new Set(B.models.map(m => m.set).filter(Boolean))].filter(s => s.includes(FILT));
    for (const id of sets) { const L = B.models.filter(m => m.set === id), f = +id.match(/\d+/)[0], y0 = which === 'bridge' ? 3.6 : f * FH, type = id.split(':')[1], tag = `${which} ${id}`; let R;
      if (which === 'bridge') R = { x1: -5.4, x2: -1.6, z1: -16.4, z2: -3.6 }; else if (/^(corridor|stair)/.test(type)) R = { x1: -B.layout.L / 2 + .1, x2: B.layout.L / 2 - .1, z1: B.layout.zN, z2: B.layout.zS }; else { const cx = L.reduce((a, m) => a + m.x, 0) / L.length; R = B.props.filter(p => p.kind === 'room' && p.floor === f && p.x1 != null).find(p => cx > p.x1 && cx < p.x2 && L.every(m => m.z > p.z1 - .2)); }
      if (!R) { bad.push(tag + ' 방을 못 찾음'); continue; }
      const boxes = L.map(m => ({ m, b: size(m) }));
      for (const { m, b } of boxes) { const n = m.name.split('/').pop(); if (!fs.existsSync(dir + m.name + '.glb') && !NEW[m.name.split('_').pop()] && !/^(sf_|potted|wall_clock|School)/.test(m.name)) { let ok = fs.existsSync(dir + m.name) || fs.existsSync(dir + 'sf/' + m.name + '.glb'); if (!ok) bad.push(`${tag} 파일 없음 ${m.name}`); }
        if (!b) { warn.push(`${tag} 크기 모름 ${m.name}`); continue; }
        if (type !== 'corridor' && (b.x1 < R.x1 - .03 || b.x2 > R.x2 + .03 || b.z1 < R.z1 - .03 || b.z2 > R.z2 + .03)) bad.push(`${tag} 벽을 뚫음 ${n} ${[b.x1 - R.x1, R.x2 - b.x2, b.z1 - R.z1, R.z2 - b.z2].map(FMT)}`);
        if (b.y1 < y0 - .03 || b.y2 > y0 + CEIL + .02) bad.push(`${tag} 바닥 · 천장 ${n} ${FMT(b.y1 - y0)}~${FMT(b.y2 - y0)}`);
        if (m.t && !RULES.some(r => r[0].test(m.t))) bad.push(`${tag} 규칙 없는 이름표 ${m.t}`); }
      const near = B.col.filter(c => !c.door && (c.y1 ?? 0) < y0 + 1.7 && (c.y2 ?? 9) > y0 + .3 && c.x2 > R.x1 - .5 && c.x1 < R.x2 + .5 && c.z2 > R.z1 - 1.2 && c.z1 < R.z2 + .3);
      const doors = B.doors.filter(d => Math.abs(d.py - y0) < .5 && d.cx2 > R.x1 - .2 && d.cx1 < R.x2 + .2 && d.cz2 > R.z1 - .6 && d.cz1 < R.z2 + .6);
      if (type !== 'corridor') for (const d of doors) for (const c of near) if (c.x2 > d.cx1 + .08 && c.x1 < d.cx2 - .08 && c.z1 < Math.max(d.cz2, R.z1) + .95 && c.z2 > d.cz1 + .2 && c.z1 > R.z1 - .02) bad.push(`${tag} 문 앞을 막음 문 x ${FMT(d.cx1)}~${FMT(d.cx2)} ← 상자 ${[c.x1, c.x2, c.z1, c.z2].map(FMT)}`);
      for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const a = boxes[i], b = boxes[j]; if (!a.b || !b.b || a.m.name === b.m.name && /POD|CURT/.test(a.m.name)) continue; if (hit(a.b, b.b, .05)) { const small = q => (q.b.x2 - q.b.x1) * (q.b.z2 - q.b.z1) < .35 || /CHAIR|CHR|STOOL|EXCH/.test(q.m.name); (small(a) || small(b) ? warn : bad).push(`${tag} 겹침 ${a.m.name.split('_').pop()}(${FMT(a.m.x)},${FMT(a.m.z)}) × ${b.m.name.split('_').pop()}(${FMT(b.m.x)},${FMT(b.m.z)})`); } }
      { const need = SMART[type] || [], got = L.map(m => m.so).filter(Boolean); for (const k of new Set([...need, ...got])) { const a = need.filter(q => q === k).length, b2 = got.filter(q => q === k).length; if (a !== b2) (a > b2 ? bad : warn).push(`${tag} so '${k}' ${a}개 필요, ${b2}개 있음`); } for (const m of L) if (m.so && m.t) bad.push(`${tag} so 와 t 를 함께 달았다 ${m.t}`); }
      // 걸어서 닿는가: 문에서 물 붓기 (0.1m 격자 · 반지름 .24)
      const reach = new Set(), N = 10, key = (i, j) => i + ',' + j, free = (x, z) => x > R.x1 + .2 && x < R.x2 - .2 && z > R.z1 - .8 && z < R.z2 - .2 && !near.some(c => x > c.x1 - .24 && x < c.x2 + .24 && z > c.z1 - .24 && z < c.z2 + .24), q = [];
      const st = type === 'corridor' ? [[(R.x1 + R.x2) / 2 + 2, -1.8]] : which === 'bridge' ? [[-3.5, -4.2]] : doors.map(d => [(d.cx1 + d.cx2) / 2, Math.max(d.cz2, R.z1) + .35]).concat(/toilet/.test(type) || type === 'corehall' ? [[(R.x1 + R.x2) / 2, R.z1 + 1]] : []);
      for (const [x, z] of st) q.push([Math.round(x * N), Math.round(z * N)]); while (q.length) { const [i, j] = q.pop(), k = key(i, j); if (reach.has(k) || !free(i / N, j / N)) continue; reach.add(k); q.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); }
      const can = (x, z, r) => { for (let i = Math.floor((x - r) * N); i <= (x + r) * N; i++) for (let j = Math.floor((z - r) * N); j <= (z + r) * N; j++) if (reach.has(key(i, j)) && Math.hypot(i / N - x, j / N - z) < r) return true; return false; };
      const spots = L.filter(m => m.t).map(m => { const r = RULES.find(r => r[0].test(m.t)); if (!r) return null; const c = Math.cos(m.ry), s = Math.sin(m.ry), [vx, , vz] = m.v || [1, 1, 1], fx = r[5] || 0; return { t: m.t, kind: r[1], x: m.x + fx * vx * c + r[2] * vz * s, z: m.z - fx * vx * s + r[2] * vz * c, h: r[3] + (m.y - y0), r: r[4] }; }).filter(Boolean);
      if (type !== 'corridor') for (const s of spots) { if (!can(s.x, s.z, s.r)) bad.push(`${tag} 손이 안 닿음 ${s.t} (${FMT(s.x)}, ${FMT(s.z)}) 반경 ${s.r}`); if (s.h < .05 || s.h > 2.2) bad.push(`${tag} 높이가 이상함 ${s.t} ${FMT(s.h)}`); }
      const pts = B.props.filter(p => p.x != null && p.floor === f && p.kind !== 'room' && p.x > R.x1 && p.x < R.x2 && p.z > R.z1 && p.z < R.z2);
      if (type !== 'corridor') for (const p of pts) { if (!can(p.x, p.z, 1.5)) bad.push(`${tag} 옛 조사 지점에 못 감 ${p.kind} ${p.id || p.label} (${FMT(p.x)}, ${FMT(p.z)})`);
        if (p.kind === 'note') { const y = p.y - .1, tops = L.filter(m => { const b = size(m); return b && p.x > b.x1 - .05 && p.x < b.x2 + .05 && p.z > b.z1 - .05 && p.z < b.z2 + .05; }).map(m => m.top != null ? y0 + m.top : size(m).y2); if (!tops.some(t => Math.abs(t - y) < .035)) bad.push(`${tag} 쪽지 ${p.id} 밑에 받침이 없다 (높이 ${FMT(y - y0)}, 밑 가구 윗면 ${tops.map(t => FMT(t - y0)).join(' ') || '없음'})`); } }
      const area = (R.x2 - R.x1) * (R.z2 - R.z1); out.push({ tag, type, f, R: { x1: R.x1, x2: R.x2, z1: R.z1, z2: R.z2 }, label: R.label || type, y0, items: boxes.filter(q => q.b).map(({ m, b }) => ({ n: m.name.split('_').pop().split('/').pop(), t: m.t || '', x: m.x, z: m.z, ry: m.ry || 0, y: m.y - y0, b: [b.x1, b.x2, b.z1, b.z2, b.y1 - y0, b.y2 - y0] })), col: near.map(c => [c.x1, c.x2, c.z1, c.z2]), doors: doors.map(d => [d.cx1, d.cx2, d.cz1, d.cz2]), spots, pts: pts.map(p => ({ k: p.kind, id: p.id || p.label || '', x: p.x, z: p.z, h: p.y - y0 })), seats: (B.seats || []).filter(s => Math.abs(s.y - y0 - .5) < .5 && s.x > R.x1 && s.x < R.x2 && s.z > R.z1 && s.z < R.z2).map(s => [s.x, s.z, s.yaw]), free: +(reach.size / 100 / area * 100).toFixed(0) });
      say(`${tag}: 가구 ${L.length} · 조사 ${spots.length} · 옛 지점 ${pts.length} · 걸을 수 있는 바닥 ${out.at(-1).free}%`); } }
  return { out, bad: [...new Set(bad)], warn: [...new Set(warn)] };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { out, bad, warn } = checkRooms(process.argv[3] || '', console.log); if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(out));
  console.log(bad.length ? 'BAD ' + bad.length + '\n  ' + bad.join('\n  ') : 'BAD 0'); if (warn.length) console.log('살펴볼 것 ' + warn.length + '\n  ' + warn.slice(0, 40).join('\n  ')); process.exit(bad.length ? 1 : 0);
}
