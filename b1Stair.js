// 본관 지하 계단실 설계 데이터 (v560) — 본관 1층 중앙 계단실에서 지하 1층 전실까지. 단 · 벽 · 문 · 전등 · 소품 · 충돌을 한 벌로 적고
//   CAD(tools/cad/b1stair_cad.py) · 블렌더(tools/tex/b1stair_shell.py) · 게임(rebuild/mainBuilding.js 보행 · 충돌, b1StairBuild.js 시공) · 시험이 함께 쓴다. THREE 를 쓰지 않는다
//   좌표 = 본관 좌표 = 월드 (m): x 동(+) · z 남(+) · y 위, 0 = 1층 바닥. 지하 1층(4번 층) 좌표 = 본관 좌표 − OFF: 돌리지 않고 옮기기만 해서 1층 지도와 지하 지도의 자리 · 방향이 맞는다
//   바뀐 점: 1층 쪽 1.8m 구덩이(순간이동 철문)와 지하 쪽 4.0m 콘크리트 계단(방향이 반대)을 모두 철거하고, 위층 계단과 같은 치수(열두 단 × 2 · 한 단 15cm · 너비 30cm)의
//     U자 계단 한 벌을 1층 바닥에서 지하 1층 바닥(−3.6m)까지 끊기지 않게 지었다. 열쇠로 여는 곳은 맨 위 쇠창살 문, 지하 복도와는 두 짝 방화문으로 나뉜다
const PI = Math.PI, HP = PI / 2;
export const OFF = Object.freeze({ x: 4.5, y: -3.6, z: -3.45 });
export const toMain = (x, z) => [+(x + OFF.x).toFixed(4), +(z + OFF.z).toFixed(4)], toB1 = (x, z) => [+(x - OFF.x).toFixed(4), +(z - OFF.z).toFixed(4)];
// 뼈대: 안쪽 벽면 x1 · x2 (본관 계단실 벽보다 18mm 안쪽: 1층 징두리 · 걸레받이를 덮는 새 마감), 전실 북벽 zN, 비행이 시작 · 끝나는 선 zA · zB, 계단참 남벽 zS, 가운데 칸막이벽 p1 ~ p2
//   동쪽 반 = 1층에서 남쪽으로 내려가는 첫째 비행(오름 둘째 비행 밑), 서쪽 반 = 계단참에서 북쪽으로 내려가는 둘째 비행(오름 첫째 비행 밑)
export const S = Object.freeze({ x1: 1.63, x2: 7.37, zN: -1.75, zA: .45, zB: 4.05, zS: 5.646, p1: 4.35, p2: 4.65, N: 12, RISE: .15, RUN: .30, H: 3.6, LAND: -1.8, BOT: -3.6, SLAB: .25, SOF: .19, UP: 1.545, WT: .2, DADO: 1.2, DADO2: 1.1 });
const clampN = n => Math.min(S.N, Math.max(0, n)), up = v => Math.ceil(v - 1e-6);
export const step1 = z => -S.RISE * clampN(up((z - S.zA) / S.RUN)), step2 = z => S.LAND - S.RISE * clampN(up((S.zB - z) / S.RUN));   // 디딤판 높이
export const nose1 = z => -(z - S.zA) * S.RISE / S.RUN, nose2 = z => S.LAND - (S.zB - z) * S.RISE / S.RUN;   // 디딤판 앞끝을 이은 선 (손스침 · 징두리 기울기)
export const soff1 = z => (z - S.zA) * S.RISE / S.RUN - S.SOF, soff2 = z => S.H - (z - S.zA) * S.RISE / S.RUN - S.SOF;   // 머리 위: 둘째 비행 위 = 오름 첫째 비행 밑면, 첫째 비행 위 = 오름 둘째 비행 밑면
// 전실 방화문 (두 짝 · 계단실 쪽으로 열린다) — 지하 복도 남벽(지하 z 1.6)의 개구부와 같은 자리
export const DOOR = Object.freeze({ x: 6.0, z: -1.85, w: 1.6, h: 2.1, lw: .735, m: 'fac/SM_FAC_BDBL' });
export const PASS = Object.freeze({ hall: { x: DOOR.x, z: -1.0, yaw: PI }, corr: { x: DOOR.x - OFF.x, z: .95, yaw: 0 }, r: 1.35 });   // 문을 지난 뒤 서는 자리: 전실(본관 좌표) · 지하 복도(지하 좌표)
// 쇠창살 문: 1층 첫 단 바로 앞. 고정 창살 + 여닫는 창살문 + 위 창살 · 사슬과 자물쇠. 문짝은 칸막이벽 쪽 경첩, 계단 위로 열려 벽에 붙는다
export const GATE = Object.freeze({ z: .42, x1: 4.60, x2: 7.388, cx: 5.994, top: 2.62, hy: 2.06, hx: 4.69, len: 1.135, open: -HP * .985, lx: 5.835, lockY: 1.02, hangX: 5.895, hangY: .695, x: 5.25, pz: -.42 });   // lx · lockY: 사슬 자리, hangX · hangY: 연 뒤 가운데 기둥의 띠쇠에 걸어 둔 자리, x · pz: 조사 지점
export const GATE_COL = Object.freeze({
  closed: [{ x1: 4.60, x2: 7.40, z1: .37, z2: .47, y1: -.6, y2: 2.62 }],
  open: [{ x1: 5.845, x2: 7.40, z1: .37, z2: .47, y1: -.6, y2: 2.62 }, { x1: 4.64, x2: 4.72, z1: .39, z2: 1.57, y1: -.6, y2: 2.1 }],
});
// 보행면 (건물 walk 목록에 그대로 넣는다) · 충돌 상자
export const walks = () => [
  { x1: S.p2, x2: S.x2, z1: S.zA, z2: S.zB, h: (x, z) => step1(z), stair: true, b1: 'f1' }, { x1: S.x1 - .1, x2: S.x2 + .1, z1: S.zB, z2: S.zS, h: () => S.LAND, b1: 'land' },
  { x1: S.x1, x2: S.p1, z1: S.zA, z2: S.zB, h: (x, z) => step2(z), stair: true, b1: 'f2' }, { x1: S.x1 - .1, x2: S.x2 + .1, z1: S.zN, z2: S.zA, h: () => S.BOT, b1: 'hall' }];
export function cols() {   // 1층 바닥(y 0) 위쪽은 본관 벽이 막는다. 전실 벽 · 창고 벽은 1층 슬래브 밑까지만
  const w = S.WT, out = [], C = (id, x1, x2, z1, z2, y1, y2) => out.push({ b1: id, x1, x2, z1, z2, y1, y2 }), lo = -S.SLAB - .01;
  C('W', S.x1 - w, S.x1, S.zN - w, S.zS + w, S.BOT, lo); C('E', S.x2, S.x2 + w, S.zN - w, S.zS + w, S.BOT, 0); C('S', S.x1 - w, S.x2 + w, S.zS, S.zS + w, S.BOT, 0); C('N', S.x1 - w, S.x2 + w, S.zN - w, S.zN, S.BOT, lo);
  C('P', S.p1, S.p2, S.zA, S.zB, S.BOT, 0); C('store', S.p2, S.x2, S.zA, S.zA + .1, S.BOT, lo);
  for (const k of KIT) if (k.c) C(k.t || k.m, k.x - k.c[0], k.x + k.c[0], k.z - k.c[1], k.z + k.c[1], k.y, k.y + k.c[2]);
  return out;
}
export const inWell = (x, z) => x > S.x1 - .12 && x < S.x2 + .12 && z > S.zN - .02 && z < S.zS + .05;   // 계단실 안 (발 높이가 1층 바닥보다 낮아도 되는 곳)
export const below = (x, z, y) => y < -.05 && inWell(x, z);   // 지하 계단실에 있나 (1층 바닥보다 아래)
export const lampDim = y => Math.max(0, Math.min(1, (S.LAND - y) / .9));   // 1층 천장등을 줄이는 정도 (0 = 그대로 · 1 = 끔): 복도가 보이는 첫째 비행 · 계단참에서는 그대로 두고, 칸막이벽에 가려진 둘째 비행의 여섯 단에 걸쳐 끈다
export const floorAt = (x, z) => walks().filter(w => x >= w.x1 && x <= w.x2 && z >= w.z1 && z <= w.z2).reduce((b, w) => Math.max(b, w.h(x, z)), -Infinity);   // 그 자리의 지하 계단 바닥 높이 (저장 자리 보정)
// ── 전등 ── 계단참 남벽 철망등 · 전실 천장 형광등 (비상 회로: 건물 차단기를 내려도 희미하게 켜져 있다) [보이는 자리 · 빛 자리]
export const LAMPS = Object.freeze([{ id: 'land', k: 'cage', x: 4.5, y: .42, z: S.zS, ry: PI, lx: 4.5, ly: .40, lz: 5.10 }, { id: 'hall', k: 'tube', x: 5.05, y: -S.SLAB - .005, z: -.65, ry: 0, len: .98, lx: 4.7, ly: -.75, lz: -.65 }]);
// ── 소품 ── [모델, 자리, 방향] · c: 충돌 반치수 [x, z, 높이] · 벽걸이는 벽 쪽 밑 가운데. 여닫는 문짝 · 창살문은 b1StairBuild.js 가 따로 단다
const Fa = n => 'fac/SM_FAC_' + n, B = S.BOT;
export const KIT = Object.freeze([
  { m: Fa('CGLP'), x: 4.5, y: .42, z: S.zS, ry: PI, t: 'lampA' }, { m: Fa('STDR'), x: 5.36, y: B, z: S.zA - .006, ry: PI, t: 'store' }, { m: Fa('MOPB'), x: 6.40, y: B, z: S.zA - .25, ry: PI, c: [.33, .22, 1.4], t: 'mops' },
  { m: 'staff/SM_STF_CABS', x: S.x2 - .245, y: B, z: -.46, ry: -HP, c: [.235, .40, 1.9], t: 'cabinet' }, { m: 'korean_fire_extinguisher_01', x: 7.13, y: B, z: -1.50, ry: 0, c: [.13, .13, .6], t: 'ext' },
  { m: Fa('KFDR'), x: 3.0, y: B, z: -.55, ry: 0, t: 'drain' }, { m: Fa('EXLD'), x: 3.0, y: -S.SLAB - .215, z: S.zA - .06, ry: PI, t: 'exit' }, { m: Fa('EXLL'), x: 4.5, y: .06, z: S.zS - .018, ry: PI, t: 'exit2' },
]);
// ── 노출 배관 · 전선관 (본체에 함께 만든다) [x, y, z] ── soil: 주철 배수관 · cond: 전선관
export const PIPES = Object.freeze([
  { k: 'soil', r: .055, pts: [[4.50, B, .365], [4.50, -.43, .365], [4.50, -.43, S.zN]] },
  { k: 'cond', r: .011, pts: [[4.98, -.275, -.65], [4.98, -.275, S.zN + .015], [4.98, B + 1.27, S.zN + .015]] },
  { k: 'cond', r: .011, pts: [[4.56, -.275, -.65], [S.x1 + .015, -.275, -.65], [S.x1 + .015, -.275, S.zA - .004]] },
  { k: 'cond', r: .011, pts: [[4.5, .66, S.zS - .015], [4.5, S.UP, S.zS - .015]] },
]);
// ── 벽 손스침 (강관 + 벽 받침) ── x: 관 가운데 · w: 벽면 · pts: [z, y]
const RH = .85, RG = .075;
export const RAILS = Object.freeze([
  { x: S.x2 - RG, w: S.x2, pts: [[S.zA + .02, nose1(S.zA) + RH], [S.zB, nose1(S.zB) + RH], [S.zB + .28, S.LAND + RH]] },
  { x: S.x1 + RG, w: S.x1, pts: [[S.zB + .28, S.LAND + RH], [S.zB, nose2(S.zB) + RH], [S.zA, nose2(S.zA) + RH], [S.zA - .28, B + RH]] },
]);
export const SWITCH = Object.freeze({ x: 4.98, y: B + 1.2, z: S.zN + .008, ry: 0 });
// ── 표지 ── [제목, 덧붙임, 폭, 높이, x, y, z, 방향, 바탕, 글씨] (b1StairBuild.js 가 한 장에 그린다)
const navy = ['#24485a', '#f3efe0'], yel = ['#f0c818', '#1a1a1a'], grn = ['#1f6a44', '#f4f8f0'], pap = ['#f6f3e6', '#26323a'];
export const SIGNS = Object.freeze([
  ['지하층 출입 금지', '열쇠는 교무실 · 관리 번호 B-07', .56, .25, 6.62, 1.525, GATE.z - .0152, PI, ...yel],
  ['지하 1층', '기계실 · 전기실 · 펌프실 · 문서 보관실', .96, .34, 3.05, B + 1.72, S.zN + .008, 0, ...navy],
  ['방화문', '지나간 뒤 꼭 닫아 두세요', .62, .19, DOOR.x, B + 2.36, S.zN + .008, 0, ...grn],
  ['계단 밑 창고', '청소 도구 · 왁스', .34, .13, 5.33, B + 1.23, S.zA - .0485, PI, ...pap],
]);
export const LEVEL = Object.freeze({ up: '1층', dn: '지하 1층', x: 4.5, y: S.LAND + 1.35, z: S.zS - .008 });   // 계단참 남벽 층 안내판 (위층 계단참과 같은 그림)
// ── 세월의 때 ── b1_stain.webp 칸 [종류, 면, 가로 자리(벽: z 또는 x · 바닥/천장: [x, z]), 높이, 폭, 키, 뒤집기] · 면: W E S N 바깥벽 · PE PW 칸막이벽 동 · 서면 · store 창고 벽 · C 천장 · F 바닥
export const STAINS = Object.freeze([
  ['damp', 'W', 4.9, .30, 1.4, 1.4], ['leak', 'E', 4.6, .10, .40, 1.7], ['peel', 'S', 6.4, .15, 1.1, 1.0], ['crack', 'E', 2.7, .75, 1.1, 1.3], ['damp', 'N', 2.35, B + 2.5, 1.2, 1.2], ['mould', 'W', S.zN + .55, B + .56, 1.1, 1.1, 1], ['scuff', 'W', 1.6, B + 1.35, 1.2, .6, 1], ['leak', 'N', 4.45, B + 2.2, .36, 1.8],
  ['peel', 'PE', 2.4, .35, .9, .9], ['rust', 'PW', 3.4, -1.25, .26, .9], ['damp', 'C', [3.2, -.75], 0, 1.9, 1.7], ['damp', 'F', [5.6, -.6], B, 1.4, 1.2], ['scuff', 'store', 7.0, B + .7, .6, .5],
]);
export const META = Object.freeze({ id: 'b1st', name: '본관 지하 계단실', file: 'SM_FAC_B1ST', ao: 'b1st_ao' });
