// 본관 · 별관 방 리모델링 공용 (v564): 방마다 배치표 한 벌 → 모델 · 충돌 · 앉을 자리 · 조사 지점
//   가구는 본관과 한 덩어리로 합쳐 그린다(mainBuilding 의 mdl). 저사양 · ?noroom3d 는 예전 상자 가구 그대로라 이 파일을 쓰지 않는다
//   상호작용은 새 시설들과 같은 엔진(unionLife.js installMepLife) — 움직이는 것 · 화면 · 물 · 소리 종류를 그대로 쓴다. 단서 · 퍼즐 · 세이브는 건드리지 않는다 · 새 조명 0
import { installMepLife, TXT as UT, MSG as UM, RULES as UR } from './unionLife.js?v=562';
import { kit as makeKit, HP, PI, RY, Fa, St, Gd, Rm, local, half } from './hallKit.js?v=562';
export { HP, PI, RY, Fa, St, Gd, Rm, local, half, UT, UM, UR };
const EYE = .012;   // 바닥 마감 위에 살짝 (같은 면 깜빡임 방지)

// 배치표: R = { x1, x2, z1, z2, y0, f } 건물 로컬(벽 안쪽 면 · 북 = 복도 쪽 z1). fn(k, R) 이 k.at · k.side · k.hang · k.put 으로 놓는다 — 좌표는 모두 건물 로컬 절대값, 높이 y 는 그 층 바닥 기준
//   k.at('이름', x, z, ry, '이름표', 옵션)      fac/SM_FAC_이름 · 충돌 상자 = SZ[이름] = [폭, 깊이, 높이]
//   k.side('이름', 'N|S|W|E', u, '이름표', 옵션)  벽에 등을 대고 (u = N · S 벽이면 x, W · E 벽이면 z)
//   k.hang(모델 전체 이름, 벽, u, 높이, '이름표')   벽걸이 (충돌 없음)
//   k.put(모델 전체 이름, x, z, ry, { c: [반폭x, 반폭z, 높이], y, t, v })   다른 모음의 모델 (St('DESK') · Rm('LCD') …)
export function planSet(id, R, SZ, fn) {
  const K = makeKit([{ id, name: id, x1: R.x1, x2: R.x2, z1: R.z1, z2: R.z2, y: R.y0 }], SZ), o = q => ({ r: id, ...q });
  fn({ KIT: K.KIT, HP, PI, RY, Fa, St, Gd, Rm, local, put: (m, x, z, ry = 0, q = {}) => K.put(m, x, z, ry, o(q)), at: (n, x, z, ry = 0, t, q = {}) => K.at(n, x, z, ry, t, o(q)), side: (n, s, u, t, q) => K.side(n, id, s, u, t, q), hang: (m, s, u, y, t, q) => K.hang(m, id, s, u, y, t, q), stalls: (s, u0, n, dir) => K.stalls(id, s, u0, n, dir) }, R);
  return K.KIT.map(k => ({ ...k, set: id }));
}
// 앉을 자리 [좌판 높이, 옆 위치들, 종류, 앞뒤]
const SIT = [[/_(FCHR|CHR|ASEA)$/, .46, [0], 'chair'], [/_(CHAIR|EXCH)$/, .48, [0], 'officeChair'], [/_BNCH$/, .45, [-.45, .45], 'bench'], [/^sf_sofa$/, .45, null], [/_EXAR$/, .43, [0], 'sofa'], [/_STOOL$/, .46, [0], 'stool'], [/_LCHR$/, .46, [0], 'libraryChair']];
// 이 방(또는 자리)에 배치표 가구가 있는가 — 옛 보강 가구(furnishV2) · 상자 사물(smartObjects)이 비켜 가게
export const setIn = (b, r) => { const FH = (b.spec && b.spec.FH) || 3.6; return (b.models || []).filter(m => m.set && Math.floor((m.y + .3) / FH) === r.floor && m.x > r.x1 - .1 && m.x < r.x2 + .1 && m.z > r.z1 - .1 && m.z < r.z2 + .1); };
export const seatsOf = L => L.flatMap(k => { const q = SIT.find(e => e[0].test(k.m)); if (!q || !q[2] || k.sit === 0) return []; const c = Math.cos(k.ry), s = Math.sin(k.ry); return q[2].map(a => [k.x + a * c, k.y + q[1], k.z - a * s, k.ry + PI, q[3]]); });
// 본관 짓기: K = { mdl, col, seat } — 되돌려 주는 값은 놓은 목록 (시험 · 도면용)
export function buildSet(K, L) {
  for (const k of L) { K.mdl(k.m, k.x, k.y + (k.y > .02 && k.fl ? EYE : 0), k.z, k.ry, { ...(k.v ? { v: k.v } : k.s && k.s !== 1 ? { s: k.s } : {}), ...(k.top != null ? { top: k.top } : {}), ...(k.tint != null ? { tint: k.tint } : {}), set: k.set, ...(k.t ? { t: k.t } : {}), ...(k.so ? { so: k.so } : {}) });
    for (const q of k.cs || (k.c ? [[(k.cx || 0) - k.c[0], (k.cx || 0) + k.c[0], (k.cz || 0) - k.c[1], (k.cz || 0) + k.c[1], k.c[2]]] : [])) K.col.push({ x1: k.x + q[0], x2: k.x + q[1], z1: k.z + q[2], z2: k.z + q[3], y1: k.y, y2: k.y + q[4] }); }
  for (const q of seatsOf(L)) K.seat(...q);   // sf_sofa 의 자리는 mdl 이 넣는다
  return L;
}
// 상호작용: D = { RULES, TXT, MSG, more(env), pc } — 이름표(t)가 달린 가구마다. 규칙은 D 것이 먼저, 없으면 공용(UR)
export function installRoomSets(o, D) {
  const { RBG, scene, world, power = () => false } = o; if (!RBG || !RBG.BLD) return 0; let n = 0;
  for (const B of RBG.BLD) { const L = (B.models || []).filter(m => m.set && m.t); if (!L.length || !B.root) continue; B.root.userData.setRoot = true;
    const KIT = L.map(m => ({ m: m.name, f: 0, x: m.x, z: m.z, ry: m.ry || 0, y: m.y || 1e-6, t: m.t, set: m.set, ...(m.v ? { v: m.v } : {}) })), FH = (B.spec && B.spec.FH) || 3.6;
    n += installMepLife({ ...o, Z: { cx: 0, cz: 0, W: 0, D: 0 }, elec: () => power(), power: () => power() }, { root: B.root.name, b: { root: B.root, host: B.root, local: true, toWorld: B.toWorld, FH, name: B.name }, bld: 'rooms:' + B.name, KIT, RULES: [...D.RULES, ...UR], ROOMS: [], ZW: 0, TXT: { ...UT, ...D.TXT }, MSG: { ...UM, ...D.MSG }, HYDRANT: [], EXTRA: [], circuitOf: () => '', pc: D.pc || '교내 PC 로그온', more: env => (D.more ? D.more({ ...env, o }) : {}) }); }
  return n;
}
// 옛 '뒤지기' 자리(b.props search 33곳): 게임에 연결되지 않아 눌리지 않던 곳을 살린다. 글은 rooms/*.js 의 SEARCH · SEARCH_L (라벨 원문 → 네 언어)
export function installSearch({ world, RBG, sfx = {}, lang = () => 'ko' }, D) {
  const L = { ko: 0, en: 1, ja: 2, zh: 3 }, t4 = a => a[L[lang()] ?? 0] ?? a[0]; let n = 0; if (!RBG || !RBG.BLD) return 0;
  for (const b of RBG.BLD) { const FH = (b.spec && b.spec.FH) || 3.6; for (const p of b.props || []) { const M = p.kind === 'search' && D.SEARCH && D.SEARCH[p.label]; if (!M) continue; const N = (D.SEARCH_L && D.SEARCH_L[p.label]) || [p.label], [x, z] = b.toWorld(p.x, p.z), y0 = p.floor * FH; let k = 0;
    const q = { kind: 'look', life: 'search', floor: 0, rbY: y0, x, z, y: p.y, r: 1.1, n: 0, _rb: true, _rf: true, _eq: true, fn: () => { try { (sfx[/서랍|책상/.test(p.label) ? 'drawer' : /장|함|선반|상자/.test(p.label) ? 'cabinet' : 'paper'] || sfx.paper || (() => {}))(); } catch (e) { /* 소리 없음 */ } return t4(M[k++ % M.length]); } };
    Object.defineProperty(q, 'label', { get: () => t4(N), enumerable: true }); world.props.push(q); n++; } }
  return n;
}
