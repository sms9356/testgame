// 생활 상호작용 공용 도구 (staffLife.js 교무실 · roomLife.js 교실 · 특별실): 문이 열리고 화면이 켜지는 움직임을 기존 'look' 조사 시스템(world.props · E 키) 위에 얹는다
//   · 메시는 처음 만질 때 만든다. 움직이는 것이 없으면 rAF 도 돌지 않는다 · 단서 · 퍼즐 · 세이브는 건드리지 않는다
const LI = { ko: 0, en: 1, ja: 2, zh: 3 };
export const ease = (v, to, dt, k = 7) => { const n = v + (to - v) * Math.min(1, dt * k); return Math.abs(n - to) < .002 ? to : n; };
// 효과 키트 자리 (game.js 가 채운다 · fxScenes.js life). 비어 있거나 꺼져 있으면(낮음 · ?nofxkit) 아래 puff · flow 는 null → 부르는 쪽의 예전 모양이 그대로 돈다
export const lifeFx = { kit: null };
export const localAt = (m, x, z) => { const c = Math.cos(m.ry || 0), s = Math.sin(m.ry || 0), k = m.s || 1; return [m.x + (x * c + z * s) * k, m.z + (z * c - x * s) * k]; };   // 모델 앞 지역 좌표 → 건물 좌표

export function makeLife({ THREE, scene, world, sfx = {}, lang = () => 'ko', cloneModel, raf = typeof requestAnimationFrame !== 'undefined' ? requestAnimationFrame : null }) {
  const t4 = a => a[LI[lang()] ?? 0] ?? a[0], snd = (n, ...a) => { try { sfx[n] && sfx[n](...a); } catch (e) { /* 소리 없음 */ } };
  const get = n => cloneModel ? cloneModel(n) : import('./rebuild/models.js?v=578').then(R => R.cloneModel(n));
  const anims = new Set(); let last = 0, running = false;
  const tick = now => { const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; for (const f of [...anims]) if (f(dt, now) === false) anims.delete(f); if (anims.size) raf(tick); else running = false; };
  const run = f => { anims.add(f); if (!running && raf) { running = true; last = 0; raf(tick); } };
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  // 모델 자리에 겹쳐 놓는 그룹 (좌표 = 모델 지역 좌표)
  const rig = (b, m, kind) => { const tw = b.local ? (p, q) => [p, q] : b.toWorld, [x, z] = tw(m.x, m.z), [fx, fz] = tw(m.x + Math.sin(m.ry || 0), m.z + Math.cos(m.ry || 0)), g = new THREE.Group(); g.position.set(x, m.y, z); g.rotation.y = Math.atan2(fx - x, fz - z); m.v ? g.scale.set(...m.v) : g.scale.setScalar(m.s || 1); g.name = 'LIFE_' + kind; g.userData.rbKeep = g.userData.relaid = true; g.userData.dynamic = true; (b.host || scene).add(g); return g; };
  // 모델 지역 좌표 → 세계 좌표와 앞쪽 방향 (rig 와 같은 셈)
  const spot = (b, m, [lx, ly, lz]) => { const tw = b.local ? (p, q) => [p, q] : b.toWorld, y = m.ry || 0, [x, z] = tw(m.x, m.z), [fx, fz] = tw(m.x + Math.sin(y), m.z + Math.cos(y)), a = Math.atan2(fx - x, fz - z), c = Math.cos(a), s = Math.sin(a), k = m.s || 1, v = new THREE.Vector3(x + (lx * c + lz * s) * k, m.y + ly * k, z + (lz * c - lx * s) * k), w = new THREE.Vector3(v.x + s, v.y, v.z + c); if (b.host) { b.host.updateWorldMatrix(true, false); b.host.localToWorld(v); b.host.localToWorld(w); } return { x: v.x, y: v.y, z: v.z, dir: [w.x - v.x, 0, w.z - v.z] }; };
  const kitOn = () => !!(lifeFx.kit && lifeFx.kit.on());
  const puff = (b, m, at, name, o = {}) => { if (!kitOn()) return null; const p = spot(b, m, at); return lifeFx.kit.burst(name, p.x, p.y, p.z, { dir: p.dir, ...o }); };   // 한 번
  const flow = (b, m, at, name, o = {}) => { if (!kitOn()) return null; return lifeFx.kit.stream(name, { ...spot(b, m, at), ...o }); };                                    // 이어서: { stop() }
  // 닫힌 모델(InstancedMesh 의 한 칸)을 감춘다 — 거리 컬링(perfStabilizer)이 따로 쥔 원본 행렬(src)도 함께 (그것만 남으면 다음 컬링 때 되살아난다). show 로 되돌린다
  const hidden = new Map();
  const each = (b, m, f) => { let n = 0; (b.root || scene).traverse(o => { if (!o.isInstancedMesh || o.name !== 'RBM_' + m.name) return;
    const go = (a, cnt, key) => { let k = 0; for (let i = 0; i < cnt; i++) { const j = i * 16; if (Math.abs(a[j + 12] - m.x) < .02 && Math.abs(a[j + 14] - m.z) < .02 && Math.abs(a[j + 13] - m.y) < .3) { f(a, j, o.uuid + key + i); k++; } } return k; };
    const e = typeof window !== 'undefined' && window.__perfInst && window.__perfInst(o); n += Math.max(go(o.instanceMatrix.array, o.count, 'a'), e && e.src ? go(e.src, e.n, 's') : 0); o.instanceMatrix.needsUpdate = true; }); return n; };
  const hide = (b, m) => each(b, m, (a, j, k) => { if (!hidden.has(k)) hidden.set(k, a.slice(j, j + 11)); for (let q = 0; q < 11; q++) a[j + q] = 0; });   // 자리는 두고 크기만 0
  const show = (b, m) => { let src = null; each(b, m, (a, j, k) => { const v = hidden.get(k); if (v && v.some(x => x)) src = v; }); if (src) each(b, m, (a, j, k) => { for (let q = 0; q < 11; q++) a[j + q] = src[q]; hidden.delete(k); }); };
  const box = (g, mt, x1, x2, y1, y2, z1, z2) => { const me = new THREE.Mesh(new THREE.BoxGeometry(x2 - x1, y2 - y1, z2 - z1), mt); me.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2); g.add(me); return me; };
  const plane = (g, mt, w, h, x, y, z, rx = 0) => { const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mt); me.position.set(x, y, z); me.rotation.x = rx; g.add(me); return me; };
  const glow = (color, opacity = .8, o = {}) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, ...o });
  const mats = {}, mat = (k, make) => mats[k] ||= make();
  // PC 화면: 부팅 글자 → 로그인 창 (글씨는 캔버스)
  const pcScreen = (title, login) => mat('pc' + title + login, () => new THREE.MeshBasicMaterial({ map: canvas(400, 300, (q, w, h) => { if (!login) { q.fillStyle = '#050607'; q.fillRect(0, 0, w, h); q.fillStyle = '#b8bcc0'; q.font = '13px monospace'; ['Memory Test :  1048576K OK', '', 'Primary Master   : 160GB', 'Secondary Master : DVD-ROM', '', 'Starting system ...'].forEach((l, i) => q.fillText(l, 16, 30 + i * 20)); return; }
    const g = q.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2c5a86'); g.addColorStop(1, '#16314d'); q.fillStyle = g; q.fillRect(0, 0, w, h); q.fillStyle = '#e8eaec'; q.fillRect(80, 80, 240, 140); q.fillStyle = '#3a6ea5'; q.fillRect(80, 80, 240, 24); q.fillStyle = '#fff'; q.font = 'bold 13px sans-serif'; q.fillText(title, 90, 97);
    q.fillStyle = '#222'; q.font = '13px sans-serif'; q.fillText('사용자', 96, 134); q.fillText('비밀번호', 96, 164); q.fillStyle = '#fff'; q.fillRect(160, 120, 140, 20); q.fillRect(160, 150, 140, 20); q.strokeStyle = '#888'; q.strokeRect(160, 120, 140, 20); q.strokeRect(160, 150, 140, 20); q.fillStyle = '#d0d4d8'; q.fillRect(232, 184, 68, 22); q.strokeRect(232, 184, 68, 22); q.fillStyle = '#222'; q.fillText('확인', 252, 200); }) }));
  // 조사 지점 등록: s = { m, label() } · fn = 누르면 도는 함수. _rf · _eq: 옛 조사 지점을 방 이름 · 「PC」 라벨로 다른 가구에 옮겨 붙이는 보정(rebuildGame)에서 뺀다
  const add = (b, q, s, fn) => { const [x, z] = b.toWorld(q.lx, q.lz), p = { kind: 'look', floor: b.fl || 0, rbY: q.y0, x, z, y: q.y0 + q.h, r: q.r, fn, n: 0, _rb: true, _rf: true, _eq: true, life: q.kind, at: q.m ? b.toWorld(q.m.x, q.m.z) : null };
    Object.defineProperty(p, 'label', { enumerable: true, configurable: true, get: () => t4(s.label()), set() {} }); world.props.push(p); return p; };
  const fail = (w, e) => console.warn('[생활 상호작용]', w, e && e.message);
  return { t4, snd, get, run, canvas, rig, hide, show, box, plane, glow, mat, pcScreen, add, fail, puff, flow };
}
