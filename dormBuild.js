// 청운학사(기숙사) 재건축 (v555) — 설계 dormPlan.js → CAD(tools/cad/dorm_cad.py) → 블렌더 본체(assets/models/fac/SM_FAC_DORM.glb) 를 게임에 세운다
//   · 이 파일: 본체 재질 연결(학교 공용 재질 + AO), 충돌, 계단, 여닫는 문, 등기구, 스위치, 표지, 가구 배치. 상호작용은 dormLife.js
//   · 순수 배치표는 dormPlan.js 에만 있다 (좌표를 여기서 다시 적지 않는다)
import * as THREE from './vendor/three.module.js';
import { GLTFLoader } from './vendor/addons/loaders/GLTFLoader.js';
import * as PLAN from './dormPlan.js?v=580';
import { cloneModel } from './rebuild/models.js?v=580';
const { D, IX, IZ, ZW, GX, ROOMS, room, ST, DORM_KIT, DORM_ROOMS, ANCHORS } = PLAN;
const PI = Math.PI, HP = PI / 2, FH = D.FH, FL = .012;   // FL: 마감 바닥 높이
export const NAMES = { r101: '빈방', r102: '김정민 이상훈 박성호 최재원', r103: '빈방', r104: '정우진 한승철 오동규 윤태식', r201: '빈방', r202: '서지혜 문소라 배은지 조아영', r203: '노현주 신미경 유정화 하수빈', r204: '박다은 권나리 임혜진', r205: '빈방', r206: '송가영 민선아 고은비 장유리' };
// 배치표 한 줄 → 월드 좌표 모델 항목
export const kitItem = (Z, k) => ({ name: k.m, x: Z.cx + k.x, y: k.f * FH + k.y + (k.y || /exit_sign|curt/i.test(k.m) ? 0 : FL), z: Z.cz + k.z, ry: k.ry, ...(k.v ? { v: k.v } : { s: 1 }), ...(k.tint != null ? { tint: k.tint } : {}), k });

// 본체 GLB: 재질 이름 「in:W01」 → lib().W01 (in = 실내, ex = 외벽). 넓은 면은 가구 그늘까지 구운 AO 를 곱한다
const AOK = /^(TERR|F0\d|DECO|W0\d|W01G|C0\d|PAINT|CONC|BRICK|ROOF|GRANITE|SLAB)$/;
function shellMats(L, aoN, more = null, aok = null) {
  const ao = new THREE.TextureLoader().load(`assets/tex/${aoN}.webp`); ao.flipY = false; ao.channel = 1; ao.anisotropy = 4; const M = {}, std = o => new THREE.MeshStandardMaterial(o);
  const own = { F06: () => { const m = L.F05[0].clone(), t = new THREE.TextureLoader().load('assets/tex/b1_floor.webp'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; m.map = t; m.color.setHex(0xffffff); return m; },   // 기계실 기름때 콘크리트 바닥 (b1_decal.py)
    W01G: () => { const m = L.W01[0].clone(); m.color.setHex(0xa4c2a6); m.roughness = .8; return m; }, GLO: () => std({ color: 0x1c2630, roughness: .08, metalness: .5, emissive: 0x0c1418, emissiveIntensity: .4 }), GFO: () => std({ color: 0x7f9096, roughness: .35, metalness: .1, emissive: 0x10181a, emissiveIntensity: .4 }),
    GLI: () => std({ color: 0x8fa6b2, roughness: .06, metalness: .3, transparent: true, opacity: .20, depthWrite: false }), GFI: () => std({ color: 0xa9b8bc, roughness: .5, emissive: 0x1a2a38, emissiveIntensity: .35 }), ...(more ? more(L) : {}) };
  return name => M[name] ||= (() => { const k = name.split(':')[1]; let m = own[k] ? own[k]() : L[k] ? L[k][0] : L.WHITE[0]; if (AOK.test(k) || (aok && aok.test(k))) { if (!own[k]) m = m.clone(); m.aoMap = ao; m.aoMapIntensity = 1.15; if (k[0] === 'C' && k.length === 3) m.emissive = new THREE.Color(0x0d0f11); } return m; })();
}
export function loadShell(B, META = PLAN.META) {   // META: 설계 파일의 건물 이름 · 본체 파일 · AO
  const file = `assets/models/fac/${META.file}.glb`;
  return new Promise(res => new GLTFLoader().load(file, g => { const mat = shellMats(B.L, META.ao, META.own, META.aok), list = []; g.scene.traverse(o => { if (o.isMesh) list.push(o); });
    for (const o of list) { const n = o.material.name, k = n.split(':')[1], ext = n.startsWith('ex:'); o.material.dispose(); const m = new THREE.Mesh(o.geometry, mat(n)); m.name = `${B.o.id}_${ext ? '' : 'in_'}${k}`; m.position.set(B.Z.cx, 0, B.Z.cz); m.userData.dynamic = true; m.receiveShadow = true;
      m.castShadow = ext && /^(PAINT|BRICK|CONC|GRILLE|ALU|ROOF)$/.test(k); if (/^G[LF][IO]$/.test(k)) m.renderOrder = k === 'GLI' ? 2 : 0; B.g.add(m); if (typeof window !== 'undefined' && window.__perfAdopt) window.__perfAdopt(m); }
    res(list.length); }, undefined, e => { console.warn(`[${META.name}] 본체`, e && e.message); res(0); }));
}

// 표지 · 이름표 · 안내문 한 장(아틀라스)에 모아 그린다: { t, s, w, h, x, y, z, ry, bg, fg }
export function signAtlas(B, list, px = 820) {
  const W = 2048; let x = 0, y = 0, rh = 0; for (const q of list) { q.pw = Math.min(W, Math.ceil(q.w * px)); q.ph = Math.ceil(q.h * px); if (x + q.pw > W) { x = 0; y += rh + 2; rh = 0; } q.px = x; q.py = y; x += q.pw + 2; rh = Math.max(rh, q.ph); }
  const H = Math.ceil((y + rh) / 4) * 4, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; const pos = [], uv = [], nor = [], idx = [];
  for (const q of list) { const { px: a, py: b, pw: w, ph: h } = q; g.fillStyle = q.bg || '#f1eee2'; g.fillRect(a, b, w, h); g.strokeStyle = q.fg || '#26323a'; g.globalAlpha = .45; g.lineWidth = 2; g.strokeRect(a + 3, b + 3, w - 6, h - 6); g.globalAlpha = 1; g.fillStyle = q.fg || '#26323a'; const F = '"Noto Sans KR","Malgun Gothic",sans-serif', L = Array.isArray(q.s) ? q.s : q.s ? [q.s] : [];
    const fit = (wt, n, a) => { g.font = `${wt} ${Math.round(n)}px ${F}`; const m = Math.max(0, ...a.map(s => g.measureText?.(s)?.width || 0)); if (m > w * .9) g.font = `${wt} ${Math.max(8, Math.floor(n * w * .9 / m))}px ${F}`; };   // 긴 글은 눌러 찌그러뜨리지 않고 글자 크기를 줄여 양옆에 여백을 남긴다
    const th = L.length ? h * (L.length > 1 ? .26 : .5) : h * .62; fit('bold', th, [q.t]); g.fillText(q.t, a + w / 2, L.length ? b + th * .72 + h * .04 : b + h / 2 + 1, w - 14); const y0 = th * 1.25 + h * .04, lh = (h - y0 - h * .06) / Math.max(1, L.length); fit('500', Math.min(lh * .74, h * .3), L); L.forEach((s, i) => g.fillText(s, a + w / 2, b + y0 + lh * (i + .5), w - 14));
    const cs = Math.cos(q.ry), sn = Math.sin(q.ry), n = pos.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(B.wx(q.x + u * q.w / 2 * cs), q.y + v * q.h / 2, B.wz(q.z - u * q.w / 2 * sn)); nor.push(sn, 0, cs); uv.push((a + (u + 1) / 2 * w) / W, 1 - (b + (1 - v) / 2 * h) / H); } idx.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeBoundingSphere();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.hero = true;   // 글씨가 있는 한 장: VRAM 예산(vramBudget.js)이 마지막까지 줄이지 않는다
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, roughness: .55 })); m.name = B.o.id + '_signs'; m.userData.dynamic = true; m.receiveShadow = true; B.g.add(m); return m;
}

// 여닫는 문 한 짝: 경첩(hx, hz) · 닫힘 방향 base · 열림 각 da (라디안) · 문짝 모델은 원점이 왼쪽 경첩
export function swingDoor(B, { hx, hz, lvl = 0, base = 0, da, w = .84, model, sx = 1, label = '문', px, pz, build }) {
  const y0 = lvl * FH, pivot = new THREE.Group(); pivot.userData.dynamic = true; pivot.position.set(B.wx(hx), y0 + FL, B.wz(hz)); B.g.add(pivot);
  if (build) build(pivot); else { pivot.scale.x = sx; cloneModel(model).then(m => pivot.add(m)).catch(e => console.warn('[문]', e && e.message)); }
  const c = B.col(0, 0, 0, 0, { lvl }), W = w * sx, D_ = { pivot, col: c, open: false, t: 0, target: 0, name: label,
    sync() { const a = base + da * this.t; pivot.rotation.y = a; const ex = pivot.position.x + W * Math.cos(a), ez = pivot.position.z - W * Math.sin(a), X = pivot.position.x, Z = pivot.position.z; c.x1 = Math.min(X, ex) - .03; c.x2 = Math.max(X, ex) + .03; c.z1 = Math.min(Z, ez) - .03; c.z2 = Math.max(Z, ez) + .03; } };
  D_.sync(); const prop = { kind: 'robj', k: 'fac_door', t: 'fac', floor: B.fl || 0, x: B.wx(px ?? hx), z: B.wz(pz ?? hz), y: y0 + 1.1, r: 1.6, label: '문 열기', fdoor: D_ }; B.ctx.world.props.push(prop); (B.ctx.world.facDoors ||= []).push(D_); return D_;
}

// ── 충돌: 외벽(개구부 제외) · 칸막이 · 2층 바닥 · ㄷ자 계단 · 난간 · 가구 ──
export const dormCols = () => planCols(PLAN);
export const mainSide = P => P.META.main || 'S';   // 현관이 난 벽 (도서관 = 서쪽)
export function planCols({ D, IX, IZ, ZW, GX, NB, ROOMS, ST, KIT, META, EXTDOORS }) {   // [x1, x2, z1, z2, 옵션] (로컬) — 시험에서도 쓴다 · 기숙사와 학생회관이 같은 규칙
  const W2 = D.W / 2, D2 = D.D / 2, T = D.T, out = [], C = (x1, x2, z1, z2, o = {}) => out.push([x1, x2, z1, z2, o]), hw = D.ENT / 2, P = D.P / 2 + D.LIN, mainS = mainSide({ META }) === 'S';
  C(-W2, W2, -D2, -D2 + T, { wall: 1 }); if (mainS) { C(-W2, -hw, D2 - T, D2, { wall: 1 }); C(hw, W2, D2 - T, D2, { wall: 1 }); C(-hw, hw, D2 - T, D2, { lvl: 1 }); } else C(-W2, W2, D2 - T, D2, { wall: 1 });
  for (const s of [-1, 1]) for (const l of [0, 1]) { const a = s * W2, b = s * (W2 - T), e = EXTDOORS.find(e => e.l === l && e.s === (s > 0 ? 'E' : 'W')), h = e ? e.w / 2 : 0; if (!e) C(a, b, -D2, D2, { lvl: l }); else { C(a, b, -D2, -h, { lvl: l }); C(a, b, h, D2, { lvl: l }); } }   // 비상구 · 서쪽 현관 자리만 비운다
  for (const lvl of [0, 1]) for (const n of [true, false]) { const q = n ? -1 : 1, z1 = q * (ZW - P), z2 = q * (ZW + P), rs = ROOMS.filter(r => r.lvl === lvl && r.n === n); let a = -IX;
    for (const r of rs) { const gaps = r.open ? [r.gap || [r.x1 + .12, r.x2 - .12]] : r.lock ? [] : r.door.map(x => [x - .42, x + .42]); for (const [p, e] of gaps) { C(a, p, z1, z2, { lvl }); a = e; }
      if (r.b[1] < NB - 1) { const x = GX[r.b[1] + 1]; C(x - P, x + P, r.z1, r.z2, { lvl }); } }
    C(a, IX, z1, z2, { lvl }); }
  if (META.col) C(META.col.x - .15, META.col.x + .15, META.col.z - .15, META.col.z + .15);   // 로비 기둥
  const h = ST.hole, F = (x1, x2, z1, z2) => C(x1, x2, z1, z2, { lvl: 1, h: 0 }); F(-IX, h.x1, -IZ, IZ); F(h.x2, IX, -IZ, IZ); F(h.x1, h.x2, h.z2, IZ);
  for (let i = 0; i < ST.N - 1; i++) { C(ST.a[0], ST.a[1], ST.zs - (i + 1) * ST.RUN, ST.zs - i * ST.RUN, { h: (i + 1) * ST.RISE }); C(ST.b[0], ST.b[1], ST.zl + i * ST.RUN, ST.zl + (i + 1) * ST.RUN, { h: ST.land + (i + 1) * ST.RISE }); }
  C(ST.x1, ST.x2, -IZ, ST.zl, { h: ST.land });
  C(ST.a[1] - .07, ST.b[0] + .07, ST.zl - .02, ST.zs, { maxY: 9 }); C(ST.x1, ST.b[0] + .07, ST.zs, ST.zs + .08, { lvl: 1 }); C(ST.a[1], ST.x2, ST.zs, ST.zs + .08, { maxY: 2 });   // 계단 사이 난간 · 2층 난간 · 계단 밑 창고 벽
  // 서쪽 옥외 비상계단 (2층 비상구 → 지면): 참 + 19단 + 난간 — 작은 건물(역사관 · 천문관)은 옥외계단이 없다 (exst: 'none')
  if (META.exst !== 'none') { const q = META.exst === 'E' ? -1 : 1, X = (x1, x2, z1, z2, o) => q > 0 ? C(x1, x2, z1, z2, o) : C(-x2, -x1, -z2, -z1, o);   // 동쪽이면 반 바퀴 돌려 세운다 (북쪽으로 내려간다)
  const ex = -W2 - .62; X(ex - .60, -W2, -.70, .70, { h: FH - .02 }); for (let k = 0; k < 19; k++) X(ex - .5, ex + .5, .70 + k * .255, .70 + (k + 1) * .255, { h: FH - .02 - (k + 1) * .179 });
  X(ex - .60, ex - .52, -.70, 5.5, { maxY: 9 }); X(ex + .52, ex + .60, .62, 5.5, { maxY: 9 }); X(ex - .60, -W2, -.74, -.66, { maxY: 9 }); }
  for (const k of KIT) if (k.c) { const x = k.x + (k.cx || 0), z = k.z + (k.cz || 0); C(x - k.c[0], x + k.c[0], z - k.c[1], z + k.c[1], { lvl: k.f, h: k.c[2] + k.y }); }
  return out;
}

// 현관 양개 유리문 (바깥으로 연다): U(벽을 따라, 바깥으로) → 로컬 [x, z] · q = 벽이 보는 쪽
export function glassDoor(B, U, q, y0 = B.doorY || 0) {   // y0: 현관 바닥 높이 (수영장처럼 높인 바닥)
  const L = B.L;
    const lw = .945, glass = new THREE.MeshStandardMaterial({ color: 0x9fb8c4, roughness: .06, metalness: .3, transparent: true, opacity: .28, depthWrite: false, side: THREE.DoubleSide }), half = s => { const p = new THREE.Group(), [x, z] = U(s * .95, -.12); p.userData.dynamic = true; p.position.set(B.wx(x), y0, B.wz(z)); B.g.add(p);
      const bx = (w, h, d, x, y, zz, m) => { const e = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), L[m][0]); e.position.set(-s * x, y, zz); e.castShadow = m === 'SASH'; p.add(e); }; bx(.06, 2.08, .045, .03, 1.055, 0, 'SASH'); bx(.06, 2.08, .045, lw - .03, 1.055, 0, 'SASH'); bx(lw - .12, .10, .045, lw / 2, .065, 0, 'SASH'); bx(lw - .12, .07, .045, lw / 2, 2.06, 0, 'SASH'); bx(lw - .12, .06, .04, lw / 2, .95, 0, 'SASH'); for (const q of [-1, 1]) bx(.025, .42, .02, lw - .10, 1.18, q * .055, 'CHROME');
      const g = new THREE.Mesh(new THREE.PlaneGeometry(lw - .12, 1.92), glass); g.position.set(-s * lw / 2, 1.07, 0); g.renderOrder = 2; p.add(g); return p; }, a = half(-1), b = half(1), c = B.col(0, 0, 0, 0, { lvl: 0, maxY: 3 });
    const d = { pivot: a, col: c, open: false, t: 0, target: 0, name: '현관', sync() { a.rotation.y = q - HP * 1.02 * this.t; b.rotation.y = q + HP * 1.02 * this.t; const o = this.t > .45, [xa, za] = U(o ? -.99 : -.95, o ? .02 : -.16), [xb, zb] = U(o ? -.93 : .95, o ? .80 : -.08); c.x1 = B.wx(Math.min(xa, xb)); c.x2 = B.wx(Math.max(xa, xb)); c.z1 = B.wz(Math.min(za, zb)); c.z2 = B.wz(Math.max(za, zb)); } }; d.sync(); const [px, pz] = U(0, -.12);
    B.ctx.world.props.push({ kind: 'robj', k: 'fac_door', t: 'fac', floor: 0, x: B.wx(px), z: B.wz(pz), y: y0 + 1.1, r: 1.8, label: '문 열기', fdoor: d }); (B.ctx.world.facDoors ||= []).push(d); return d;
}
// 공통 시공 (기숙사 · 학생회관): 충돌 · 가구 · 의자 앉기 · 지붕 설비 · 옥외계단 · 문 · 현관 유리문
export function buildPlan(B, P, { LITE = false, rigged = null } = {}) {   // rigged: 따로 세우는 모델(여닫는 문짝) 이름 정규식
  const { ROOMS, ZW, KIT, D } = P, east = P.META.exst === 'E', mW = mainSide(P) === 'W', q = mW ? -HP : 0, U = (u, n) => mW ? [-D.W / 2 - n, u] : [u, D.D / 2 + n];   // U(벽을 따라, 바깥으로) = 현관 기준 자리
  const Z = B.Z, L = B.L, items = B.kit = KIT.filter(k => k.m !== 'COL').map(k => kitItem(Z, k)), HT = D.H, W2 = D.W / 2, D2 = D.D / 2;
  // 충돌
  for (const [x1, x2, z1, z2, o] of planCols(P)) { if (o.wall) { const r = B.col(x1, x2, z1, z2, { lvl: 0, maxY: 99 }); delete r.maxY; B.ctx.floors[0].walls.push(r); } else B.col(x1, x2, z1, z2, o); }
  // 가구 · 소품 (저사양은 걸리는 것 · 만지는 것만)
  B.models.push(...items.filter(i => !(rigged && rigged.test(i.name)) && (!LITE || i.k.c || i.k.t || i.k.y)).map(({ k, ...i }) => i));
  for (const i of items) { const n = i.name; if (/_(PCHR|LCHR|WCHR|FCHR|CHAIR)$/.test(n)) B.seat(i.k.x, i.y + .46, i.k.z, i.ry + PI, 'chair'); else if (n === 'sf_sofa') { const c = Math.cos(i.ry), s = Math.sin(i.ry); for (const a of [-.6, 0, .6]) B.seat(i.k.x + a * c, i.y + .45, i.k.z - a * s, i.ry + PI, 'sofa'); } }
  const M = (name, x, y, z, ry = 0, s = 1) => B.models.push({ name, x: Z.cx + x, y, z: Z.cz + z, ry, s }), RT = HT + .254;
  if (P.META.exst !== 'none') M('fac/SM_FAC_EXST', (east ? 1 : -1) * (W2 + .62), 0, 0, east ? PI : 0); for (const x of P.META.acx || [-9.68, 9.68]) { M('sf_roof_ac', x, -.017, -D2 - .42, 0); B.col(x - .56, x + .56, -D2 - .69, -D2 - .15, { lvl: 0, h: .82 }); }
  for (const u of [2.2, 3.6]) M('sf_roof_ac', -W2 + u, RT, -D2 + 1.6, PI); M('sf_roof_pipe', -W2 + 3, RT, -D2 + .9); (P.META.vents || [[0, -D2 + 2], [W2 - 2, D2 - 2.4], [-2.5, D2 - 2.4]]).forEach(([x, z], i) => M('sf_roof_vent', x, RT, z, i * 1.3)); for (const x of [-W2 + .6, W2 - .6]) M('sf_roof_drain', x, RT, D2 - .6);
  if (!P.META.hole) B.box(D.W, .25, D.D, 'SLAB', 0, HT + .125, 0);   // 지붕 슬래브 (campusGrounds2008 의 옥탑 계단실이 이 메시 높이를 읽는다)
  // 문: 침실 · 화장실 · 철문 (방 안쪽으로 90°), 잠긴 방은 닫힌 문짝
  const leaf = r => 'fac/SM_FAC_' + (r.leaf === 'W' ? 'WDOR' : r.leaf === 'S' ? 'SDOR' : 'DDOR');
  for (const r of ROOMS) for (const x of r.door || []) { const z = r.n ? -ZW : ZW; if (r.lock) M(leaf(r), x - .42, r.lvl * FH + FL, z); else swingDoor(B, { hx: x - .42, hz: z, lvl: r.lvl, da: r.n ? HP : -HP, model: leaf(r), label: r.name, px: x, pz: z }); }
  for (const e of P.EXTDOORS) if (e.k === 'fire') { const s = e.s === 'E' ? 1 : -1; swingDoor(B, { hx: s * (W2 - .12), hz: s * .45, lvl: e.l, base: s * HP, da: -HP * 1.05, model: 'fac/SM_FAC_SDOR', sx: 1.07, label: '비상구', px: s * (W2 - .12), pz: 0 }); }
  glassDoor(B, U, q);
  for (const s of [-1.9, 1.9]) { const [x, z] = U(s, 2.26); B.col(x - .14, x + .14, z - .14, z + .14, { lvl: 0, maxY: 3 }); }
  return items;
}

export function buildDorm2(B, { LITE = false, exitMat } = {}) {
  const Z = B.Z, L = B.L, items = buildPlan(B, PLAN, { LITE }), W2 = D.W / 2, D2 = D.D / 2;
  // 등기구
  const Y = l => l * FH + D.CEIL - .036, lamp = (l, x, z, rot = 0) => B.lamp(x, z, l, Y(l), rot);
  for (const l of [0, 1]) for (const x of [-8.6, -4.4, 0, 4.4, 8.6]) lamp(l, x, 0);
  for (const r of ROOMS) { if (r.lock || r.open) continue; const c = (r.z1 + r.z2) / 2, w = r.x2 - r.x1; if (r.id === 'dine') for (const x of [-7.78, -5.72]) for (const z of [2.6, 5.1]) lamp(r.lvl, x, z, 1); else if (w > 4) for (const x of [6.1, 9.3]) for (const z of [2.7, 5.3]) lamp(r.lvl, x, z, 1); else for (const z of [c - 1.35, c + 1.35]) lamp(r.lvl, r.cx + (/^wc/.test(r.id) ? .62 : 0), z, 1); }   // 화장실: 칸막이 앞면이 어둡지 않게 세면대 쪽으로
  for (const l of [0, 1]) { for (const [x, z] of [[-3.1, 3.4], [.1, 3.4], [-3.1, 5.6], [.1, 5.6]]) lamp(l, x, z, 1); } lamp(1, 0, -4.8, 1); lamp(0, .35, -1.95);
  B.addSwitch(-1.17, IZ - D.LIN - .01, PI, 0, '1층 형광등 스위치'); B.addSwitch(ST.x2 - D.LIN - .01, -1.62, -HP, 1, '2층 형광등 스위치');
  // 현관 간판 · 비상구 유도등
  B.box(4.4, .42, .06, 'ALU', 0, 3.36, D2 + 2.54); B.box(4.44, .03, .08, 'FRAME', 0, 3.585, D2 + 2.54); B.sign('청 운 학 사', 'CHEONGUN DORMITORY · 서린고등학교 기숙사', 4.1, .36, 0, 3.36, D2 + 2.575, 0, ['#f4f2ea', '#1f5f78']);
  if (exitMat) for (const [x, z, ry, l] of [[W2 + .012, .31, HP, 0], [-W2 - .012, .31, -HP, 1]]) B.mesh(new THREE.PlaneGeometry(.36, .13), exitMat, x, l * FH + 2.24, z, { ry });   // 문등 옆
  // 표지 · 이름표 · 생활 안내
  const S = []; for (const r of ROOMS) for (const x of r.door || []) { const z = r.n ? -ZW + D.P / 2 + D.LIN + .006 : ZW - D.P / 2 - D.LIN - .006, dm = r.fin === 'dorm'; S.push({ t: r.name, s: dm ? NAMES[r.id].split(' ').reduce((a, n, i) => { (a[i >> 1] ||= []).push(n); return a; }, []).map(a => a.join(' · ')) : '', w: dm ? .30 : .36, h: dm ? .24 : .12, x: x + .68, y: r.lvl * FH + 1.62, z, ry: r.n ? 0 : PI, bg: dm ? '#f3efe0' : '#24485a', fg: dm ? '#2a2a26' : '#f3efe0' }); }
  const lo = room('lob'), wa = room('ward'), di = room('dine'), la = room('laun'), sh = room('sh1'), s2 = room('sh2'), st = room('std'), ln = room('lng'), w = r => r.x1 + D.LIN + .008, e = r => r.x2 - D.LIN - .008, add = (r, t, s, ww, hh, x, y, z, ry, bg, fg) => S.push({ t, s, w: ww, h: hh, x, y: r.lvl * FH + y, z, ry, bg, fg });
  add(lo, '사 감 실', '외출 · 외박 신고는 안내 창에서', .62, .16, e(lo), 2.10, 3.75, -HP, '#24485a', '#f3efe0'); add(lo, '생활 안내', ['점호 22:30 · 소등 23:00', '실내에서는 실내화를 신습니다', '외부인 출입 금지'], .50, .36, e(lo), 1.62, 5.55, -HP); add(lo, '공중전화', '통화는 3분 이내로', .34, .12, e(lo), 2.02, 2.35, -HP);
  add(di, '식당 이용', ['아침 07:00 ~ 07:50', '저녁 18:00 ~ 19:00', '먹은 그릇은 각자 씻습니다'], .50, .36, e(di), 1.60, 3.2, -HP); add(di, '가스 밸브 확인', '쓰고 나면 반드시 잠급니다', .36, .13, w(di) + .005, 1.42, 3.45, HP, '#a83226', '#fff4e6');
  add(la, '세탁실', ['07:00 ~ 22:00', '끝난 빨래는 바로 꺼내 주세요'], .42, .24, e(la), 1.62, -3.6, -HP); for (const r of [sh, s2]) add(r, '온수 시간', ['06:00 ~ 08:00', '20:00 ~ 22:30'], .36, .24, e(r), 1.70, -2.0, -HP);
  add(st, '정 숙', '심야 정독실 23:00 ~ 01:00', .52, .18, e(st), 1.95, 3.9, -HP, '#24485a', '#f3efe0'); add(ln, 'TV 시청', '평일 22:00 까지', .36, .14, e(ln), 1.75, 5.1, -HP); add(ln, '완강기', '화재 때 창으로 대피', .30, .11, e(ln) - .55, 1.02 - .30, IZ - D.LIN - .008, PI, '#a83226', '#fff4e6');
  // 게시판에 붙은 종이 (로비 · 휴게실)
  const N1 = [['10월 점호표', ['월 101 · 화 102', '수 103 · 목 104']], ['택배 보관', '사감실에서 찾아가세요'], ['귀가 신청', ['금요일 18시까지', '사감실 접수']], ['분실물', '열쇠 1 · 안경 1'], ['겨울 이불', '10월 25일부터 배부'], ['청소 당번', ['1층 201호', '2층 204호']]], N2 = [['TV 채널', '먼저 온 사람이 고릅니다'], ['정독실 신청', ['주 3회까지', '이름을 적어 주세요']], ['한밤 라면 금지', '냄새가 남습니다'], ['10월 생일', ['12일 · 19일', '함께 축하해요']], ['빨래 건조대', '이틀 넘기지 않기']];
  const pin = (r, L, x, ry, z0) => L.forEach(([t, s], i) => S.push({ t, s, w: .26, h: i % 2 ? .19 : .25, x, y: r.lvl * FH + 1.62 - Math.floor(i / 3) * .33 + (i % 3) * .015, z: z0 + ((i % 3) - 1) * .42 + (i > 2 ? .05 : 0), ry, bg: ['#f6f3e6', '#eaf0f2', '#f5e6c4', '#e6f0df'][i % 4], fg: '#26323a' }));
  pin(lo, N1, w(lo) + .024, HP, 3.55); pin(ln, N2, e(ln) - .024, -HP, 3.55);
  signAtlas(B, S);
  // 포스터 (글씨 없는 그림 3종): 책상 위 벽
  if (!LITE) { const pos = [], uv = [], nor = [], idx = []; DORM_ROOMS.forEach((id, i) => { const r = room(id), q = r.n ? 1 : -1; for (const a of [-1, 1]) { if ((i + (a > 0 ? 1 : 0)) % 4 === 3) continue; const p = (i * 2 + (a > 0 ? 1 : 0)) % 3, x = B.wx(a < 0 ? r.x1 + D.LIN + .004 : r.x2 - D.LIN - .004), z = B.wz((r.n ? r.z1 : r.z2) + q * (3.25 + .3 * (p - 1))), y = r.lvl * FH + 1.72, n = pos.length / 3, t = (i % 2 ? .02 : -.015); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(x, y + v * .27 + u * t * .18, z + u * .18 * a); nor.push(-a, 0, 0); uv.push((p + (u + 1) / 2) / 3 * .998, (v + 1) / 2); } idx.push(n, n + 1, n + 2, n, n + 2, n + 3); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere(); const t = new THREE.TextureLoader().load('assets/tex/dorm_posters.webp'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: .5, side: THREE.DoubleSide })); m.name = 'dorm_posters'; m.userData.dynamic = true; m.receiveShadow = true; B.g.add(m); }
  B.ready = loadShell(B);
  // 204호 박다은 사물함: 문짝만 경첩에 (기존 조사 dorm_locker 가 연다)
  const ev = items.find(i => /_DLKO$/.test(i.name)), rig = new THREE.Group(), piv = new THREE.Group(); rig.position.set(ev.x, ev.y, ev.z); rig.rotation.y = ev.ry; piv.position.set(-.20, 0, .233); rig.userData.dynamic = piv.userData.dynamic = true; rig.add(piv); B.g.add(rig); cloneModel('fac/SM_FAC_DLKD').then(m => piv.add(m)).catch(() => {});
  B.finish();
  return { B, anchors: { ...ANCHORS, dorm_locker: [...ANCHORS.dorm_locker, { anim: { type: 'hinge', doorPiv: piv, openAngle: -1.75, t: 0, active: false } }] } };
}
