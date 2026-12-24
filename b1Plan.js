// 본관 지하 1층(B1) 재설계 데이터 (v559 · v560 계단 자리 바꿈) — 건축 · 설비 · 전기 · 소방 · 급배수를 한 벌로 적고 CAD(tools/cad/b1_cad.py) · 블렌더(tools/tex/b1_shell.py) · 게임(b1Build.js · world.js · map.js)이 함께 쓴다
//   좌표 = 지하층 로컬 (m): x 동(+) · z 남(+) · y 위 (바닥 0 = 월드 −30). THREE 를 쓰지 않는다
//   구조: 72 × 19.2m. 가운데 복도(폭 3m) 양쪽에 방. 북쪽 = 물 · 불 · 전기 설비, 남쪽 = 연료 · 작업 · 보관 · 관리. 가운데 = 대피 홀(북) ↔ 계단실 방화문(남)
//   바뀐 점: 외줄 복도 → 양쪽 복도 / 발전기와 연료 탱크 분리(유류탱크실) / 전기실 옆에 발전기실 / 저수조실 신설 / 방공호는 청소도구실 벽 대신 방폭 전실(문 두 겹)로 들어간다
//   계단실(v560): 1층 중앙 계단실에서 곧장 내려오는 계단 한 벌이라 본관 쪽(0번 층 좌표)에 있다 → b1Stair.js. 여기에는 복도 남벽의 두 짝 방화문만 있고, 그 뒤 STAIR 칸은 막힌 자리다
//   그대로: 펌프실 · 기계실 · 전기실 자리, 방공호(x 12 ~ 24, z −34 ~ −14), 비밀 자료실(펌프실 바닥 덮개로만), 단서 · 열쇠 · 번호
const PI = Math.PI, HP = PI / 2;
import { inTunnel, STAND as TUN } from './tunnelPlan.js?v=562';
export const Y0 = -30, SITE = Object.freeze({ cx: 0, cz: 0, W: 72, D: 19.2, y0: Y0, floor: 4 });
export const D = Object.freeze({ W: 72, D: 19.2, T: .3, P: .2, LIN: 0, FH: 3.6, CEIL: 3.4, H: 3.4, DADO: 1.1, DOOR: 1.0, DOORH: 2.1 });
export const IX = 36, IZ = 9.6, G = .1, ZN = -1.6, ZS = 1.6;   // 벽 중심선: 복도 북벽 · 남벽
export const STAIR = Object.freeze({ x1: -3, x2: 3, z1: 1.7, z2: 9.3 });   // 진입 계단실이 차지하는 칸 (안쪽 치수는 b1Stair.js S − OFF · 지하층 좌표에서는 들어갈 수 없다). 양옆 1m 는 막힌 배관 샤프트
export const STAIR_DOOR = Object.freeze({ id: 'stairDoor', x: 1.5, z: 1.6, w: 1.6, h: 2.1, stand: [1.5, .95] });   // 계단실 방화문 (b1Stair.js DOOR 와 같은 문) · stand: 문 앞에 서는 자리
export const SHELTER = Object.freeze({ x1: 12, x2: 24, z1: -34, z2: -14 }), SECRET = Object.freeze({ x1: 28, x2: 36, z1: 1.75, z2: 9.9 });
const R = (id, name, type, x1, x2, z1, z2, fin, o = {}) => ({ id, name, type, lvl: 0, fin, x1, x2, z1, z2, cx: (x1 + x2) / 2, cz: (z1 + z2) / 2, area: (x2 - x1) * (z2 - z1), ...o });
const n1 = -IZ, n2 = ZN - G, s1 = ZS + G, s2 = IZ;
export const ROOMS = [
  R('corr', '지하 복도', 'corridor', -IX, IX, ZN + G, ZS - G, 'corr'),
  R('boil', '기계실 (보일러)', 'boiler', -IX, -20 - G, n1, n2, 'mach'), R('elec', '전기실 (수변전)', 'electric', -20 + G, -12 - G, n1, n2, 'elec'), R('gen', '발전기실', 'generator', -12 + G, -4.16, n1, n2, 'mach'), R('hall', '대피 홀', 'shelterHall', -3.84, 3.84, n1, ZN + G, 'corr'),
  R('clean', '청소도구실', 'cleaning', 4.16, 8 - G, n1, n2, 'wet'), R('fire', '소방시설실', 'exit', 8 + G, 16.7 - G, n1, n2, 'mach'), R('air', '방폭 전실', 'airlock', 16.7 + G, 19.3 - G, -13.68, n2, 'bunk'),
  R('tank', '저수조실', 'tank', 19.3 + G, 28 - G, n1, n2, 'wet'), R('pump', '펌프실', 'pump', 28 + G, IX, n1, n2, 'wet'),
  R('oil', '유류탱크실', 'oil', -IX, -28 - G, s1, s2, 'mach'), R('shop', '유지보수실', 'workshop', -28 + G, -20 - G, s1, s2, 'mach'), R('store', '시설창고', 'storage', -20 + G, -11 - G, s1, s2, 'mach'),
  R('mgmt', '시설관리실', 'mgmt', -11 + G, -4 - G, s1, s2, 'off'), R('rec', '문서 보관실', 'records', 4 + G, 20 - G, s1, s2, 'off'), R('comm', '통신실', 'comm', 20 + G, 27.69, s1, s2, 'elec'),
];
export const room = id => ROOMS.find(r => r.id === id);
export const planRoom = (x, z) => ROOMS.find(r => x > r.x1 && x < r.x2 && z > r.z1 && z < r.z2) || null;
// 게임의 장소 판정: 복도 · 홀은 방이 아니다. 계단실 칸은 예전 이름 그대로 (지도 이름표 · 옛 저장 자리 판정)
export const b1RoomAt = (x, z) => {
  if (x > STAIR.x1 && x < STAIR.x2 && z > STAIR.z1 && z < STAIR.z2) return { type: 'stair', name: '중앙 계단실', cx: 0, id: '4:4' };
  if (inTunnel(x, z)) return { type: 'tunnel', name: '공동구', cx: TUN.pump[0], id: '4:tunnel' };   // 펌프실 북쪽 벽 너머: 수영장 기계실로 가는 배관 통로 (v562)
  const r = planRoom(x, z);
  return !r || r.id === 'corr' || r.id === 'hall' ? null : { type: r.type, name: r.name, cx: r.cx, id: '4:' + r.id, south: r.z1 > 0 };
};
// 개구부 { c 가운데, w 폭, y0, y1, k: door(철문) · dbl(두 짝 철문) · pass(트임) · iwin(고정창) · blast(방폭문) · stair(계단실 방화문: 늘 닫혀 막힌 것으로 친다 — 문짝 · 지나가기는 b1StairBuild.js) }
const dr = (c, id, o = {}) => ({ c, w: D.DOOR, y0: 0, y1: D.DOORH, k: 'door', id, hinge: -1, ...o }), db = (c, id, o = {}) => dr(c, id, { w: 1.6, k: 'dbl', ...o });
// 벽: ax 'z' = z 가 일정 (동서로 뻗는다). g = 두께의 절반, sides = 그리는 면(기본 둘 다), out = 땅에 닿은 바깥벽
export const WALLS = [
  { ax: 'z', at: ZN, a: -IX, b: IX, op: [db(-27, 'boil', { into: -1 }), db(-16, 'elec', { into: -1 }), db(-9.3, 'gen', { into: -1 }), { c: 0, w: 7.68, y0: 0, y1: 2.9, k: 'pass', id: 'hall' }, dr(6.0, 'clean', { into: -1 }), dr(11.0, 'fire', { into: -1 }), { c: 18, w: 1.2, y0: 0, y1: 2.05, k: 'blast', id: 'blastA', into: -1, hinge: -1 }, dr(22.0, 'tank', { into: -1 }), db(32, 'pump', { into: -1 })] },
  { ax: 'z', at: ZS, a: -IX, b: IX, op: [dr(-31, 'oil', { into: 1 }), db(-24, 'shop', { into: 1 }), db(-15.5, 'store', { into: 1 }), { c: -8.9, w: 1.8, y0: 1.0, y1: 2.1, k: 'iwin', id: 'mgmtWin' }, dr(-6.0, 'mgmt', { into: 1, hinge: 1 }), { c: STAIR_DOOR.x, w: STAIR_DOOR.w, y0: 0, y1: STAIR_DOOR.h, k: 'stair', id: STAIR_DOOR.id }, dr(8.0, 'rec', { into: 1 }), dr(17.0, 'rec2', { into: 1, hinge: 1 }), dr(23.0, 'comm', { into: 1 })] },
  ...[-20, -12, 8].map(at => ({ ax: 'x', at, a: n1, b: ZN + G, op: [] })),
  { ax: 'x', at: 16.7, a: -13.68, b: ZN + G, op: [] }, { ax: 'x', at: 19.3, a: -13.68, b: ZN + G, op: [] }, { ax: 'x', at: 28, a: n1, b: ZN + G, op: [] },
  { ax: 'z', at: -13.84, a: 16.8, b: 19.2, op: [{ c: 18, w: 1.2, y0: 0, y1: 2.05, k: 'blast', id: 'blastB', into: 1, hinge: -1 }], g: .16, sides: [1] },   // 방공호 남벽과 만나는 곳
  { ax: 'x', at: -4, a: n1, b: ZN + G, op: [], g: .16 }, { ax: 'x', at: 4, a: n1, b: ZN + G, op: [], g: .16 },   // 대피 홀 옆벽 (콘크리트 32cm: 옛 계단실 벽 자리)
  ...[-28, -20, -11, 20].map(at => ({ ax: 'x', at, a: ZS - G, b: s2, op: [] })), { ax: 'x', at: -4, a: ZS - G, b: s2, op: [], sides: [-1] }, { ax: 'x', at: 4, a: ZS - G, b: s2, op: [], sides: [1] }, { ax: 'x', at: 27.85, a: s1, b: s2, op: [], g: .16, sides: [-1], w: 1 },
  { ax: 'x', at: -IX, a: n1, b: s2, op: [], g: 0, sides: [1], out: -1 }, { ax: 'x', at: IX, a: n1, b: ZS, op: [], g: 0, sides: [-1], out: 1 },
  { ax: 'z', at: n1, a: -IX, b: 16.7, op: [], g: 0, sides: [1], out: -1 }, { ax: 'z', at: n1, a: 19.3, b: IX, op: [], g: 0, sides: [1], out: -1 }, { ax: 'z', at: s2, a: -IX, b: 28, op: [], g: 0, sides: [-1], out: 1 },
];
// 문짝: 경첩 자리 hx · 여는 각 a (방 쪽) · 좌우 뒤집기 sx — 충돌 · 여닫기 · 저장은 world.js 문 목록(doorList), 모델은 b1Build.js
const LEAF = { door: [.93, 'BDOR'], dbl: [.735, 'BDBL'], blast: [1.13, 'BLDR'] };
export const DOORS = WALLS.filter(w => w.ax === 'z').flatMap(w => w.op.filter(q => LEAF[q.k]).map(q => { const [lw, m] = LEAF[q.k];
  return { id: q.id, k: q.k, x: q.c, z: w.at, w: q.w, into: q.into, m: 'fac/SM_FAC_' + m, leaves: (q.k === 'dbl' ? [-1, 1] : [q.hinge]).map(s => ({ hx: q.c + s * (q.k === 'dbl' ? lw : lw / 2), a: q.into * s * HP * .97, sx: -s, w: lw })) }; }));
export const BLAST = [{ id: 'blastA', x: 18, z: ZN }, { id: 'blastB', x: 18, z: -13.84 }];   // 방폭문 두 겹: 복도 ↔ 전실 ↔ 방공호 (방공호 남벽 z −14 ~ −13.68)
export const COLS = [{ x: 14.75, z: 3.4, r: .2 }, { x: -31.5, z: -4.2, r: .2 }, { x: -3.49, z: -5.6, r: .2 }, { x: 3.49, z: -5.6, r: .2 }];
export const BUND = { x1: -35.35, x2: -29.85, z1: 5.35, z2: 8.75, h: .5, t: .15 };   // 유류탱크 방유제 (탱크 용량을 모두 받는 턱)
export const META = { id: 'b1', name: '본관 지하 1층', title: '서린고등학교 본관 지하 1층 재설계', sign: '', file: 'SM_FAC_B1', ao: 'b1_ao', main: 'N' };

// ── 설비 · 가구 ── 크기 [폭, 깊이, 높이] (정면 +z)
export const SZ = {
  BOLR: [1.95, 3.30, 2.25], BLWR: [1.50, 1.20, 1.60], EXPN: [.90, .90, 1.90], CPMP: [1.60, .90, .95], HEDR: [2.40, .60, 1.75], MCCP: [1.20, .50, 2.00], LVSB: [.90, .55, 2.10], HVCB: [1.20, 1.30, 2.30], TRFM: [1.80, 1.30, 1.70], BATT: [1.20, .55, 1.35],
  GENR: [3.30, 1.30, 1.75], GCPN: [.90, .50, 1.70], DAYT: [.90, .65, 1.65], OILT: [4.60, 1.90, 2.25], OPMP: [.90, .55, .75], SNDB: [.90, .60, 1.10], WTNK: [5.00, 3.00, 2.60], BSTR: [2.40, 1.10, 1.75], FPMP: [2.00, .90, 1.25], PTNK: [1.00, 1.00, 2.35], ALRV: [1.00, .50, 1.95], CYLB: [2.40, .60, 1.95], EXRK: [1.20, .40, .85],
  MDFR: [1.20, .45, 2.00], PBXC: [1.30, .60, 1.90], WBNH: [1.80, .75, 1.15], PRCK: [2.60, .60, 1.70], WELD: [.70, .70, .95], RKS1: [1.80, .60, 2.00], RKS2: [1.80, .60, 2.00], CHST: [1.30, .90, 1.75], MBRK: [2.40, 1.80, 2.15],
  DHUM: [.42, .40, .66], MSNK: [.90, .60, 1.15], CCRT: [1.10, .55, 1.02], GSMK: [.90, .45, 1.80], CRTS: [1.20, 1.00, 1.15], BMSP: [1.60, .55, 1.90], JCKT: [1.50, .30, 1.05],
};
export const KIT = [];
const put = (m, x, z, ry = 0, o = {}) => { const e = { m, f: 0, x: +x.toFixed(4), z: +z.toFixed(4), y: 0, ry, ...o }; KIT.push(e); return e; };
const Fa = n => 'fac/SM_FAC_' + n, St = n => 'staff/SM_STF_' + n, Gd = n => 'guard/SM_GRD_' + n, Rm = n => 'room/SM_RM_' + n, half = (w, d, h, ry) => Math.abs(Math.sin(ry)) > .5 ? [d / 2, w / 2, h] : [w / 2, d / 2, h];
const at = (n, x, z, ry = 0, t, o = {}) => { const [w, d, h] = SZ[n]; return put(Fa(n), x, z, ry, { c: half(w, d, h, ry), ...(t ? { t } : {}), ...o }); };
const RY = { N: 0, S: PI, W: HP, E: -HP }, edge = (r, s) => s === 'N' ? r.z1 : s === 'S' ? r.z2 : s === 'W' ? r.x1 : r.x2;
const wall = (r, s, u, n = 0) => { const e = edge(r, s) + (s === 'N' || s === 'W' ? n : -n); return s === 'N' || s === 'S' ? [u, e] : [e, u]; };
const side = (n, id, s, u, t, o = {}) => { const [x, z] = wall(room(id), s, u, SZ[n][1] / 2 + .02 + (o.gap || 0)); return at(n, x, z, RY[s], t, o); };
const hang = (m, id, s, u, y, t, o = {}) => { const [x, z] = wall(room(id), s, u, .004 + (o.n || 0)); return put(m, x, z, RY[s], { y, ...(t ? { t } : {}), ...o }); };
const desk = (id, s, u, t) => { const [x, z] = wall(room(id), s, u, .37); return put(St('DESK'), x, z, RY[s], { c: half(1.2, .7, .74, RY[s]), t }); }, chair = (x, z, ry, t) => put(St('CHAIR'), x, z, ry, { c: [.24, .24, .9], ...(t ? { t } : {}) });
{ // 기계실: 보일러 2 · 급탕 탱크 2 · 팽창 탱크 · 난방 분배 헤더 · 순환 펌프 · 급기 송풍기
  at('BOLR', -25.45, -7.55, 0, 'boilA'); at('BOLR', -22.35, -7.55, 0, 'boilB'); for (const x of [-35.25, -33.75]) put(Fa('KTNK'), x, -8.62, HP, { c: [.65, .86, 1.77], t: x < -35 ? 'htank' : '' }); at('EXPN', -32.15, -8.90, 0, 'expan'); side('HEDR', 'boil', 'N', -30.0, 'header');
  at('CPMP', -29.0, -6.45, 0, 'cpump'); at('CPMP', -33.4, -6.30, 0, 'cpump2'); side('BLWR', 'boil', 'W', -3.55, 'blower'); side('MCCP', 'boil', 'E', -4.75, 'mccB'); desk('boil', 'E', -2.90, 'logB'); put(Rm('BIN'), -20.42, -2.05, 0, { c: [.19, .19, .71] });
}
{ // 전기실: 특고압 수전반 2 · 변압기 · 저압반 4 (가운데 주 차단기) · 축전지
  side('HVCB', 'elec', 'N', -19.20, 'hvA'); side('HVCB', 'elec', 'N', -17.98, 'hvB'); side('TRFM', 'elec', 'N', -15.75, 'trans'); for (const [i, u] of [-8.10, -7.20, -6.30, -5.40].entries()) side('LVSB', 'elec', 'E', u, i === 2 ? '' : 'lv' + i);
  side('BATT', 'elec', 'W', -5.55, 'batt'); put(Fa('RMAT'), -13.20, -6.75, 0, { v: [.95, 1, 5.2] }); hang(Gd('BROM'), 'elec', 'W', -3.4, .02, '');
}
{ // 발전기실
  at('GENR', -8.0, -6.35, 0, 'genset'); side('GCPN', 'gen', 'W', -7.35, 'gctl'); side('BATT', 'gen', 'W', -5.35, 'gbatt'); side('DAYT', 'gen', 'N', -5.05, 'daytank'); put(Rm('LOWC'), -11.66, -3.15, HP, { c: [.22, .45, .9], t: 'glow' });
}
{ // 청소도구실
  side('MSNK', 'clean', 'N', 5.05, 'mopsink'); side('RKS2', 'clean', 'E', -7.70, 'supply'); at('CCRT', 7.32, -4.60, -HP, 'ccart'); put(Rm('BROOM'), 4.42, -6.30, HP, { c: [.24, .30, 1.8], t: 'broom' }); put(Fa('KFDR'), 5.9, -8.2);
}
{ // 소방시설실
  side('ALRV', 'fire', 'N', 9.05, 'alarmA'); side('ALRV', 'fire', 'N', 10.25, 'alarmB'); side('CYLB', 'fire', 'N', 13.95, 'gascyl'); side('EXRK', 'fire', 'E', -6.60, 'extrack'); side('MCCP', 'fire', 'W', -5.10, 'mccF'); hang(Fa('FRCV'), 'fire', 'E', -4.35, 1.02, 'recvB', { c: [.10, .30, .8], cx: -.09 });
}
{ // 방폭 전실: 방독면함 · 비상 물자 · 긴 의자
  side('GSMK', 'air', 'W', -4.30, 'gasmask'); side('GSMK', 'air', 'W', -5.25, 'gasmask2'); side('CRTS', 'air', 'E', -5.00, 'crateA'); for (const z of [-8.2, -10.0]) put(Fa('BNCH'), 17.04, z, HP, { c: [.17, .75, .5], t: 'benchA' + z }); hang(Fa('EMLT'), 'air', 'E', -7.40, 2.30, 'emltA');
}
{ // 저수조실
  at('WTNK', 23.65, -7.25, 0, 'wtank'); side('MCCP', 'tank', 'W', -3.70, 'mccT'); put(Fa('KWTR'), 27.9 - .004, -4.05, -HP, { y: .62, c: [.11, .43, 1.2], cx: -.11, t: 'wmainB' }); put(Fa('KWHL'), 27.9 - .249, -3.69, -HP, { y: .765, t: 'wheelB' }); put(Fa('KFDR'), 20.4, -5.2);
}
{ // 펌프실: 급수 부스터 · 소화 주펌프 · 압력 탱크 (가운데 2.6m 는 폴리스라인 · 집수정 자리)
  side('BSTR', 'pump', 'W', -7.75, 'booster', { c: [.55, 1.30, 1.75], cz: .10 }); side('FPMP', 'pump', 'E', -6.35, 'fpump'); at('PTNK', 35.35, -8.92, 0, 'ptank'); side('MCCP', 'pump', 'N', 31.0, 'mccP'); put(Fa('SUMP'), 32, -6.75, 0, { keep: 1 });   // keep: 저사양에서도 그린다 (조사 자리 · 마지막 출구가 빈 벽 · 빈 바닥이 되지 않게)
}
{ // 유류탱크실
  at('OILT', -32.6, 7.05, PI, 'oiltank'); side('OPMP', 'oil', 'E', 4.10, 'opump'); side('SNDB', 'oil', 'W', 3.20, 'sandbox');
}
{ // 유지보수실
  side('WBNH', 'shop', 'S', -26.75, 'benchW'); side('WBNH', 'shop', 'S', -24.85, 'benchV'); hang(Fa('TLBD'), 'shop', 'S', -25.80, 1.30, 'toolbd'); put(Rm('DRLP'), -23.30, s2 - .39, PI, { c: [.23, .37, 1.62], t: 'drill' }); side('PRCK', 'shop', 'E', 6.40, 'piperack'); side('WELD', 'shop', 'E', 3.60, 'weld'); side('RKS1', 'shop', 'W', 6.10, 'partsW');
  [2.35, 2.76, 3.17].forEach((z, i) => put(Fa('DLK'), room('shop').x1 + .26, z, HP, { c: [.25, .20, 1.8], t: i === 2 ? '' : 'lockB' + i })); put(Rm('STOOL'), -25.9, 8.15, .4, { c: [.18, .18, .45] });
}
{ // 시설창고
  [4.00, 5.85, 7.70].forEach((z, i) => side(i % 2 ? 'RKS2' : 'RKS1', 'store', 'W', z, i === 1 ? '' : 'rackW' + i)); side('RKS2', 'store', 'S', -16.90, 'rackS0'); side('RKS1', 'store', 'S', -15.05, 'rackS1'); side('CHST', 'store', 'E', 6.90, 'stackA'); side('CHST', 'store', 'E', 5.50, 'stackB'); put(Fa('STEP'), -12.0, 8.8, .5, { c: [.2, .2, .36] }); put(Rm('LOWC'), -19.66, 2.56, HP, { c: [.22, .45, .9], t: 'fuseCab' });   // 예비 퓨즈 자리
}
{ // 시설관리실: 복도 창 · 자동제어 감시반 · 책상 둘 · 열쇠판 · 간이침대
  desk('mgmt', 'S', -7.95, 'mdeskA'); desk('mgmt', 'S', -6.55, 'mdeskB'); put(St('PC'), -7.95, 9.27, PI, { y: .744, t: 'pcM', v: [.86, .86, .86] }); put(St('PHONE'), -6.75, 9.22, PI + .2, { y: .744, t: 'phoneM' }); chair(-7.95, 8.55, .2, ''); chair(-6.50, 8.50, -.3, '');
  side('BMSP', 'mgmt', 'W', 4.10, 'bms'); put(St('CABG'), -4.1 - .245, 6.55, -HP, { c: [.225, .45, 1.9], t: 'filesM' }); hang(Gd('KPNL'), 'mgmt', 'E', 5.20, 1.35, 'keysM'); hang(Fa('JCKT'), 'mgmt', 'W', 7.80, .84, 'jackets'); put(Gd('COT'), -10.54, 7.80, HP, { c: [.35, .95, .5], t: 'cotM' }); put(Rm('AC'), -4.104, 3.6, -HP, { y: 2.75 }); put(Gd('HEAT'), -9.55, 9.20, PI, { c: [.2, .1, .58] });
}
{ // 대피 홀
  const w = room('hall');
  for (const z of [-3.0, -7.6]) { put(Fa('BNCH'), w.x1 + .22, z, HP, { c: [.17, .75, .5], t: 'benchH' + z }); put(Fa('BNCH'), w.x2 - .22, z, -HP, { c: [.17, .75, .5] }); }
  side('CRTS', 'hall', 'N', -2.7, 'crateB'); side('CRTS', 'hall', 'N', -1.45, ''); side('GSMK', 'hall', 'N', 2.95, 'gasmaskH'); put('sf_water_cooler', 1.95, n1 + .28, 0, { c: [.22, .26, 1.32], t: 'waterH' }); put(Fa('WCHR'), .9, -9.0, 0, { c: [.33, .45, .9], t: 'wchair' }); hang(Fa('EMLT'), 'hall', 'E', -4.45, 2.30, 'emltH');
}
export const RACKX = [7.35, 9.35, 11.35], RACKZ = [4.95, 5.90, 6.85, 7.80];
{ // 문서 보관실: 양면 서가 셋 · 벽 서가 · 이동식 서가 · 열람 책상
  const r = room('rec'), arc = (n, x, z, ry, t) => put(Fa('ARC' + n), x, z, ry, { c: [.23, .45, 1.8], t });
  for (const [i, x] of RACKX.entries()) for (const [j, z] of RACKZ.entries()) { arc(1 + (i + j) % 3, x - .232, z, -HP, j === 1 ? 'rowW' + i : ''); arc(1 + (i + j + 1) % 3, x + .232, z, HP, j === 2 ? 'rowE' + i : ''); }
  desk('rec', 'W', 3.05, 'readA'); desk('rec', 'W', 4.30, 'readB'); chair(5.35, 3.0, -HP + .3, ''); desk('rec', 'E', 4.25, 'readC'); chair(18.65, 4.3, HP - .2, ''); at('MBRK', 16.9, 8.55, PI, 'mobile');
  for (const [i, u] of [6.2, 7.12].entries()) put(St('CABG'), r.x2 - .245, u, -HP, { c: [.225, .45, 1.9], t: i ? '' : 'filesR' });
  side('DHUM', 'rec', 'S', 13.7, 'dehum'); [5.60, 6.55].forEach((z, i) => arc(2 + i, r.x1 + .24, z, HP, i ? '' : 'rowA'));
}
{ // 통신실
  side('MDFR', 'comm', 'W', 4.30, 'mdf'); side('MDFR', 'comm', 'W', 5.62, ''); side('PBXC', 'comm', 'S', 22.4, 'pbx'); put(Rm('RACK'), 24.3, s2 - .34, PI, { c: [.49, .31, 2.0], t: 'amprack' }); side('BATT', 'comm', 'E', 6.6, 'cbatt'); desk('comm', 'E', 3.60, 'cdesk'); put(St('PHONE'), 27.33, 3.45, -HP + .2, { y: .744, t: 'phoneC' }); chair(26.45, 3.6, HP - .3, '');
}
{ // 복도: 서쪽 끝 비상 철문(정문 방향) · 비상조명
  put(Fa('EDOR'), -IX + .004, 0, HP, { t: '', keep: 1 }); hang(Fa('EMLT'), 'corr', 'E', -.95, 2.30, 'emltE'); hang(Fa('EMLT'), 'corr', 'N', -13.0, 2.30, 'emltN'); hang(Fa('EMLT'), 'corr', 'S', 13.6, 2.30, 'emltS');
}
{ // 방공호 (구조는 game.js): 간이침대 · 물자
  for (const x of [20.0, 21.4]) put(Fa('BUNK'), x, -15.30, PI, { c: [.53, 1.05, 1.7], t: x < 21 ? 'bunkS' : '' }); at('CRTS', 15.55, -14.62, PI, 'crateS');
}
// 소화기 · 옥내소화전 (어디서든 25m 안)
export const EXTS = [[-28.4, -1.86, PI], [-14.6, -1.86, PI], [-7.7, -1.86, PI], [12.2, -1.86, PI], [20.9, -1.86, PI], [30.4, -1.86, PI], [-29.8, 1.86, 0], [-22.4, 1.86, 0], [-12.9, 1.86, 0], [3.68, -2.05, -HP], [18.2, 1.86, 0], [24.2, 1.86, 0], [-4.7, 1.35, PI], [33.9, 1.35, PI]].map(([x, z, ry]) => [0, x, z, ry]);
for (const [, x, z, ry] of EXTS) put('korean_fire_extinguisher_01', x, z, ry, { t: 'ext' });
const local = (x, z, ry, lx, lz) => [x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry)];
export const HYDRANT = [[0, -19.95, ZS - G - .004, PI], [0, 5.55, ZS - G - .004, PI], [0, 25.9, ZS - G - .004, PI]];
HYDRANT.forEach(([, x, z, ry], i) => { put(Fa('HYDB'), x, z, ry, { c: [.35, .11, 1.5], cz: -.10, t: 'hyd' + i }); const [a, b] = local(x, z, ry, -.33, .19); put(Fa('HYDD'), a, b, ry, { t: 'hydd' + i }); });

// ── 전기 ── 한전 22.9kV → 수전반 → 변압기 → 저압반 / 정전이면 발전기 → 자동절환. 지하층 분전반 2 (전기실 남벽)
export const PANEL_AT = { 'LP-1': [-17.80, n2 - .004, PI, 0], 'LP-2': [-18.50, n2 - .004, PI, 0] };
export const PANELS = [
  { id: 'LP-1', name: 'LP-B1 (전등 · 전열)', lvl: 0, main: 'ELB 4P 100A', rows: [['L1', '복도 전등 (서)', 20, 'ELB', 2.5, 'HFIX 2.5sq'], ['L2', '복도 전등 (동) · 홀', 20, 'ELB', 2.5, 'HFIX 2.5sq'], ['L3', '기계 · 전기 · 발전기실 전등', 20, 'ELB', 2.5, '방습형'], ['L4', '소방 · 저수조 · 펌프실 전등', 20, 'ELB', 2.5, '방습형'], ['L5', '남쪽 방 전등 (서)', 20, 'ELB', 2.5, 'HFIX 2.5sq'], ['L6', '남쪽 방 전등 (동)', 20, 'ELB', 2.5, 'HFIX 2.5sq'], ['R1', '작업실 · 관리실 콘센트', 20, 'ELB', 4, 'HFIX 4sq'], ['R2', '보관실 · 통신실 콘센트', 20, 'ELB', 4, 'HFIX 4sq'], ['EM', '유도등 · 비상등', 20, 'MCCB', 2.5, 'HFIX 2.5sq'], ['SP', '예비', 20, 'ELB', 2.5, '-']] },
  { id: 'LP-2', name: 'PP-B1 (동력)', lvl: 0, main: 'MCCB 4P 225A', rows: [['P1', '보일러 · 순환 펌프', 50, 'ELB', 16, '3상 380V'], ['P2', '급기 송풍기', 30, 'ELB', 6, '3상 380V'], ['P3', '급수 부스터 펌프', 50, 'ELB', 16, '3상 380V'], ['P4', '소화 펌프 (비상)', 100, 'MCCB', 35, '3상 380V FR-8'], ['P5', '배수 펌프', 20, 'ELB', 4, '3상 380V'], ['P6', '통신 · 자동제어', 20, 'ELB', 4, 'HFIX 4sq'], ['P7', '공작 기계', 20, 'ELB', 4, '3상 380V'], ['SP', '예비', 20, 'ELB', 4, '-']] },
];
export const LOADS = { 'LP-2': { P1: 15500, P2: 7500, P3: 16500, P4: 37000, P5: 3700, P6: 1800, P7: 4000 } };
Object.entries(PANEL_AT).forEach(([, [x, z, ry]], i) => { put(Fa('LPNO'), x, z, ry, { y: 1.05, c: [.27, .10, .85], cz: -.10, t: 'lpnl' + i }); const [a, b] = local(x, z, ry, -.25, .14); put(Fa('LPND'), a, b, ry, { y: 1.05, t: 'lpnd' + i }); });
// 전등: 등기구 [x, z, 돌림] · 스위치 [x, z, ry]
const line = (xs, z, r = 0) => xs.map(x => [x, z, r]), e8 = .008, L = (id, name, br, lamps, sw, o = {}) => ({ id, name, lvl: 0, br, lamps, sw, ...o }), nd = n2 - e8, sd = s1 + e8;
export const LIGHTS = [
  L('corW', '복도 서쪽', 'L1', line([-33.5, -28.5, -23.5, -13.5, -8.5], 0), [-6.35, ZN + G + e8, 0]), L('corE', '복도 동쪽', 'L2', line([-1.6, 1.6, 8.5, 13.5, 23.5, 28.5, 33.5], 0), [4.62, ZN + G + e8, 0]), L('hall', '대피 홀', 'L2', line([-1.8, 1.8], -4.2).concat(line([-1.8, 1.8], -7.4)), [-3.84 + e8, -2.05, HP]),
  L('boil', '기계실', 'L3', [[-33.5, -4.6, 0], [-28.2, -4.4, 0], [-23.9, -4.6, 0], [-30.0, -7.6, 0]], [-25.95, nd, PI]), L('elec', '전기실', 'L3', [[-17.8, -4.6, 0], [-14.2, -4.6, 0], [-14.2, -7.2, 0]], [-14.95, nd, PI]), L('gen', '발전기실', 'L3', [[-10.1, -4.2, 0], [-6.2, -4.2, 0], [-8.0, -8.3, 0]], [-8.25, nd, PI]),
  L('clean', '청소도구실', 'L4', [[6.0, -5.6, 0]], [6.72, nd, PI]), L('fire', '소방시설실', 'L4', [[10.4, -5.4, 0], [14.2, -5.4, 0]], [11.72, nd, PI]), L('air', '방폭 전실', 'L4', [[18, -4.4, 1], [18, -11.2, 1]], [18.86, nd, PI]), L('tank', '저수조실', 'L4', [[21.8, -4.2, 0], [25.6, -4.2, 0]], [22.72, nd, PI]), L('pump', '펌프실', 'L4', [[30.0, -5.0, 0], [34.0, -5.0, 0]], [33.02, nd, PI]),
  L('oil', '유류탱크실', 'L5', [[-32.6, 3.9, 0]], [-30.28, sd, 0]), L('shop', '유지보수실', 'L5', [[-25.8, 6.6, 0], [-22.6, 6.6, 0], [-24, 3.6, 0]], [-22.95, sd, 0]), L('store', '시설창고', 'L5', [[-17.4, 5.2, 0], [-13.6, 5.2, 0]], [-14.45, sd, 0]), L('mgmt', '시설관리실', 'L5', [[-8.9, 4.4, 0], [-6.2, 4.4, 0], [-7.3, 7.6, 0]], [-6.72, sd, 0]),
  L('rec', '문서 보관실', 'L6', [[6.2, 3.1, 0], [10.35, 3.1, 0], [8.35, 6.4, 1], [10.35, 6.4, 1], [13.2, 6.4, 1], [17.0, 4.6, 0]], [8.72, sd, 0]), L('comm', '통신실', 'L6', [[22.6, 5.0, 0], [25.6, 5.0, 0]], [23.72, sd, 0]),
];
export const OUTLETS = [[-27.9 + e8, 4.6, HP, 'R1'], [-23.9, s2 - e8, PI, 'R1'], [-7.2, s2 - e8, PI, 'R1'], [-10.9 + e8, 5.6, HP, 'R1'], [-19.9 + e8, 9.2, HP, 'R1'], [4.1 + e8, 3.68, HP, 'R2'], [19.9 - e8, 5.15, -HP, 'R2'], [13.7, s2 - e8, PI, 'R2'], [27.69 - e8, 4.5, -HP, 'R2'], [23.3, s2 - e8, PI, 'P6'], [2.4, n1 + e8, 0, 'R1'], [-20.1 - e8, -3.6, -HP, 'R1']].map(([x, z, ry, br]) => [0, x, z, ry, br]);
OUTLETS.forEach(([, x, z, ry]) => put(Fa('WOUT'), x, z, ry, { y: .35 }));
// ── 소방 ── 감지기: 보일러 · 발전기 = 정온식, 전기 · 통신 · 보관 = 연기식, 나머지 = 차동식
const det = (k, ...p) => p.map(([x, z]) => [0, x, z, k]);
export const DETECT = [
  ...det('smk', [-31, .5], [-21, .5], [-11, .5], [6, .5], [16, .5], [26.5, .5], [35, .5], [0, -3.6], [0, -7.4], [-17, -6.2], [-13.6, -3.2], [7.0, 3.6], [12.3, 5.6], [17.6, 6.6], [22.0, 6.4], [25.8, 6.6], [18, -7.8]),
  ...det('fix', [-34.6, -5.4], [-27.0, -6.0], [-21.2, -4.2], [-30.4, -3.2], [-6.0, -5.0], [-10.8, -8.6], [-33.6, 4.6], [-29.4, 7.0], [6.2, -4.0]),
  ...det('dif', [9.6, -4.0], [14.6, -7.4], [20.4, -3.2], [26.6, -3.6], [29.8, -3.6], [34.4, -4.2], [-26.4, 4.6], [-21.6, 5.0], [-18.4, 6.8], [-13.0, 3.6], [-7.6, 5.8]),
];
DETECT.forEach(([, x, z, k]) => put(Fa({ dif: 'FIXD', fix: 'HETD', smk: 'SMKD' }[k]), x, z, 0, { y: D.CEIL - .001 }));
export const EXITS = [[0, STAIR_DOOR.x, ZS - G - .02, 2.42, PI], [0, -IX + .02, 0, 2.52, HP]];   // 계단실 방화문 위 · 서쪽 비상 철문
export const GUIDES = [[0, -14, ZS - G - .02, 2.36, PI, -1], [0, 14.4, ZS - G - .02, 2.36, PI, 1], [0, 29.4, ZS - G - .02, 2.36, PI, 1], [0, 18, -1.72, 2.40, PI, 0], [0, 0, -1.72, 3.03, PI, 0]];   // 끝 값 = 화살표 (마주 본 사람의 오른쪽 1 · 왼쪽 -1 · 문 위 0): 계단실 방화문 쪽을 가리킨다 · 대피 홀은 나가는 쪽 상인방
EXITS.concat(GUIDES).forEach(([, x, z, y, ry, d]) => put(Fa(d ? d > 0 ? 'EXLR' : 'EXLL' : 'EXLD'), x, z, ry, { y }));
export const EMLS = KIT.filter(k => /_EMLT$/.test(k.m)).map(k => [0, k.x, k.z, k.ry]);
// ── 배관 ── 천장 밑 노출: [x, y, z] · k: fire(소화 적색) · cold(급수 청띠) · hot(온수 적띠) · heat(난방 보온) · oil · drain · exh(배기 연도), r 반지름
//   관 끝은 설비 접속구에 붙는다: J(이름표, 모델 안 자리 x · 높이 · z) — 설비를 옮기면 관도 따라간다 (tests/b1Rebuild 가 끝마다 확인)
const P_ = (k, id, r, ...pts) => ({ k, id, r, pts: pts.map(q => q.map(v => +v.toFixed(3))) });
const J = (t, lx, y, lz = 0) => { const e = KIT.find(k => k.t === t || k.m === Fa(t)), [x, z] = local(e.x, e.z, e.ry, lx, lz); return [x, y, z]; };
const X = (p, x) => [x, p[1], p[2]], Y = (p, y) => [p[0], y, p[2]], Z = (p, z) => [p[0], p[1], z];   // 한 축만 바꾼 점
const fp = J('fpump', -.45, 1.22), pt = J('ptank', 0, .14, .46), alA = J('alarmA', -.10, 1.92, -.08), alB = J('alarmB', -.10, 1.92, -.08), co2 = J('gascyl', 1.10, 1.88, -.21), bOut = J('booster', -1.12, .19, .36), bIn = J('booster', .62, .19, -.36), mop = J('mopsink', 0, 1.12, -.22);
const hS = k => J('header', -.86 + k * .4, 1.75, -.10), hR = k => J('header', -.74 + k * .4, 1.75, .14), cIn = J('cpump', -.76, .84, -.05), cOut = J('cpump', .60, .84, -.05), wIn = J('cpump2', -.76, .84, -.05), wOut = J('cpump2', .60, .84, -.05), sA = J('boilA', 0, 2.21, -.95), sB = J('boilB', 0, 2.21, -.95), rA = J('boilA', 0, .55, -1.50), rB = J('boilB', 0, .55, -1.50), ex = J('expan', 0, .16, .40), hE = J('header', -1.15, 1.10, .14);
const oIn = J('opump', -.38, .70, -.20), oOut = J('opump', -.18, .75), oT = J('oiltank', 2.0, 2.06), bA = J('boilA', -.19, .94, 1.42), bB = J('boilB', -.19, .94, 1.42), dT = J('daytank', 0, 1.55), s1p = J('SUMP', .50, .62, -.50), s2p = J('SUMP', .24, .62, -.50);
const hyd = i => { const x = HYDRANT[i][1] + .28; return P_('fire', 'H' + i, .032, [x, 3.02, -1.12], [x, 3.02, 1.36], [x, 1.50, 1.36]); };   // 소화전함 위 표지를 비켜 내려온다
export const PIPES = [
  // 소화: 주펌프 → 복도 주관 → 알람 밸브 · 소화전 · 압력 탱크 / 이산화탄소 집합관
  P_('fire', 'F0', .055, fp, Y(fp, 3.02), [fp[0], 3.02, -1.12], [-35.4, 3.02, -1.12]), P_('fire', 'F1', .040, alA, Y(alA, 3.02), [alA[0], 3.02, -1.12]), P_('fire', 'F2', .040, alB, Y(alB, 3.02), [alB[0], 3.02, -1.12]),
  P_('fire', 'F3', .030, pt, Z(pt, -7.90), [35.83, .14, -7.90], [35.83, 2.30, -7.90], [35.83, 2.30, fp[2]], Y(fp, 2.30)), P_('fire', 'G0', .040, co2, Y(co2, 3.38)), hyd(0), hyd(1), hyd(2),
  // 급수: 저수조 → 부스터 펌프(흡입 뒤 · 토출 앞) → 복도 → 급탕 탱크 · 걸레 씻는 곳 / 시수 인입 → 저수조
  P_('cold', 'C2', .050, [26.15, .62, -8.40], [26.40, .62, -8.40], [26.40, .62, -9.38], [bIn[0], .62, -9.38], [bIn[0], .19, -9.38], bIn), P_('cold', 'C0', .045, bOut, Z(bOut, -6.40), [28.24, .19, -6.40], [28.24, 3.16, -6.40], [28.24, 3.16, -.86], [-34.0, 3.16, -.86], [-34.0, 3.16, -2.1], [-34.0, 2.70, -2.1], [-34.0, 2.70, -8.3], [-33.75, 2.70, -8.45], [-33.75, 1.74, -8.45]),
  P_('cold', 'C1', .025, [mop[0], 3.16, -.86], [mop[0], 3.16, mop[2]], mop), P_('cold', 'C3', .040, [27.75, 1.78, -4.35], [27.75, 2.92, -4.35], [25.4, 2.92, -5.2], [25.4, 2.53, -6.0]),
  // 난방: 보일러 → 공급 헤더 → 건물 → 환수 헤더 → 순환 펌프 → 보일러 / 팽창 탱크
  P_('heat', 'S0', .075, sA, Y(sA, 2.96), [hS(4)[0], 2.96, sA[2]], Y(hS(4), 2.96), hS(4)), P_('heat', 'S1', .075, sB, Y(sB, 2.96), Y(sA, 2.96)), P_('heat', 'S2', .060, hS(1), Y(hS(1), 2.78), [hS(1)[0], 2.78, -.55], [35.4, 2.78, -.55]), P_('heat', 'S3', .060, hR(0), Y(hR(0), 2.62), [hR(0)[0], 2.62, -.36], [35.4, 2.62, -.36]),
  P_('heat', 'S4', .060, hR(2), Y(hR(2), 2.45), [hR(2)[0], 2.45, cIn[2]], X(cIn, hR(2)[0]), cIn), P_('heat', 'S5', .060, cOut, X(cOut, -28.16), [-28.16, 2.20, cOut[2]], [-28.16, 2.20, -9.44], [rB[0], 2.20, -9.44], [rB[0], .55, -9.44], rB), P_('heat', 'S6', .060, [rA[0], 2.20, -9.44], [rA[0], .55, -9.44], rA), P_('heat', 'S7', .025, ex, Z(ex, -8.30), [-31.50, .16, -8.30], [-31.50, .16, hE[2]], [-31.50, 1.10, hE[2]], hE),
  P_('hot', 'W0', .035, [-35.25, 1.74, -8.45], [-35.25, 2.92, -8.45], [-35.25, 2.92, wIn[2]], [-34.34, 2.92, wIn[2]], X(wIn, -34.34), wIn), P_('hot', 'W1', .035, wOut, X(wOut, -32.60), [-32.60, 3.38, wOut[2]]),
  P_('exh', 'X0', .16, [-25.45, 2.20, -9.0], [-25.45, 3.16, -9.0], [-20.35, 3.16, -9.0], [-20.35, 3.38, -9.0]), P_('exh', 'X1', .16, [-22.35, 2.20, -9.0], [-22.35, 3.10, -9.0]), P_('exh', 'X2', .075, [-7.0, 1.75, -6.35], [-7.0, 3.08, -6.35], [-7.0, 3.08, -9.56]),
  // 유류: 탱크 → 이송 펌프 → 보일러 버너 둘 · 발전기 소출조
  P_('oil', 'O2', .028, oT, Y(oT, 2.72), [oIn[0], 2.72, oT[2]], Y(oIn, 2.72), oIn), P_('oil', 'O0', .020, oOut, Y(oOut, 2.48), [oOut[0], 2.48, 1.30], [-26.9, 2.48, 1.30], [-26.9, 2.48, bA[2]], X(bA, -26.9), bA), P_('oil', 'O3', .020, [-26.9, 2.48, bB[2]], [-23.9, 2.48, bB[2]], X(bB, -23.9), bB), P_('oil', 'O1', .020, [-26.9, 2.48, 1.20], [dT[0], 2.48, 1.20], Y(dT, 2.48), dT),
  P_('drain', 'D0', .055, [35.4, 2.86, 1.18], [-3.0, 2.86, 1.18], [-3.0, 3.38, 1.18]), P_('drain', 'D1', .040, s1p, Y(s1p, 2.86), [35.4, 2.86, s1p[2]], [35.4, 2.86, 1.18]), P_('drain', 'D2', .035, s2p, Y(s2p, 1.30), [s1p[0], 1.30, s1p[2]]),
];
export const TRAYS = [{ x1: -35.5, x2: 35.5, z: .62, y: 2.86, w: .40 }, { x1: -19.5, x2: -12.5, z: -4.1, y: 2.95, w: .40 }, { x1: 20.4, x2: 27.4, z: 4.2, y: 2.95, w: .30 }];
export const DUCT = [{ x1: -35.7, x2: -20.6, z1: -3.05, z2: -2.55, y1: 2.92, y2: 3.28 }, { x1: -35.65, x2: -35.05, z1: -3.8, z2: -2.55, y1: 1.6, y2: 3.28 }];   // 급기 덕트
export const TRENCH = [{ x1: -31.6, x2: -21.6, z: -5.35 }, { x1: 29.6, x2: 30.6, z: -9.0 }, { x1: 20.0, x2: 27.0, z: -5.05 }];
for (const t of TRENCH) for (let i = 0; i < Math.round(t.x2 - t.x1); i++) put(Fa('KTRG'), t.x1 + .5 + i, t.z, 0);
// ── 세월의 때 ── 얼룩 그림 한 장(assets/tex/b1_stain.webp · 구상 이미지 Flow → tools/tex/b1_decal.py)의 칸 [왼쪽, 위, 폭, 높이] px
export const STAIN_UV = { oil: [0, 0, 384, 384], damp: [384, 0, 384, 384], leak: [768, 0, 128, 384], rust: [896, 0, 128, 384], peel: [0, 384, 352, 352], crack: [352, 384, 352, 352], mould: [704, 384, 320, 352], scuff: [0, 736, 512, 288], rust3: [512, 736, 512, 288] };
// 붙이는 자리 [종류, 가로 자리, 높이, 폭, 키, 면, 면 위치 · 좌우 뒤집기]: 면 N/S/W/E = 방의 그 벽(방 이름), F = 바닥 · C = 천장 (가로 자리 = [x, z]) · 곰팡이(mould)는 왼쪽 · 아래가 반듯하게 잘린 구석용 그림이라 벽 구석에만 붙인다
const st = (k, id, s, u, y, w, h, o = {}) => ({ k, id, s, u, y, w, h, ...o });
export const STAINS = [
  st('damp', 'corr', 'N', -31.4, 2.55, 1.9, 1.5), st('leak', 'corr', 'N', -22.95, 2.0, .42, 1.9), st('peel', 'corr', 'N', -11.35, 1.42, .9, .8), st('scuff', 'corr', 'N', -18.7, .72, 1.5, .8), st('crack', 'corr', 'N', 28.9, 1.8, 1.3, 1.4), st('damp', 'corr', 'N', 15.2, 2.5, 1.7, 1.5, { flip: 1 }),
  st('peel', 'corr', 'S', -28.0, 2.45, 1.2, 1.1), st('leak', 'corr', 'S', 12.9, 1.9, .40, 1.8), st('scuff', 'corr', 'S', 20.4, .74, 1.4, .75, { flip: 1 }), st('crack', 'corr', 'S', -12.1, 2.3, 1.2, 1.3, { flip: 1 }), st('damp', 'corr', 'S', 30.4, 2.3, 2.0, 1.8), st('rust', 'corr', 'S', -20.55, 1.0, .28, .9), st('mould', 'corr', 'S', -35.45, .61, 1.1, 1.2, { flip: 1 }), st('mould', 'corr', 'S', 35.4, .61, 1.2, 1.2), st('damp', 'corr', 'E', .3, 2.2, 1.7, 1.7),
  st('oil', 'corr', 'F', [-24.6, .35], 0, 1.3, 1.3), st('damp', 'corr', 'F', [28.8, -.3], 0, 2.2, 1.8), st('damp', 'corr', 'C', [-19.6, .1], 0, 2.2, 2.0), st('damp', 'corr', 'C', [12.4, -.2], 0, 1.9, 2.0, { flip: 1 }),
  st('oil', 'boil', 'F', [-23.92, -6.55], 0, 1.5, 1.5), st('oil', 'boil', 'F', [-31.1, -6.35], 0, 1.1, 1.1, { flip: 1 }), st('rust3', 'boil', 'N', -23.9, 1.7, 1.3, 1.1), st('damp', 'boil', 'W', -6.4, 2.4, 1.8, 1.7), st('leak', 'boil', 'N', -29.0, 2.2, .45, 2.0), st('crack', 'boil', 'E', -7.0, 1.9, 1.3, 1.4),
  st('crack', 'elec', 'N', -13.3, 1.9, 1.3, 1.5, { flip: 1 }), st('scuff', 'elec', 'S', -13.0, .8, 1.2, .7), st('damp', 'elec', 'C', [-18.4, -3.0], 0, 1.6, 1.5), st('oil', 'gen', 'F', [-9.5, -7.95], 0, 1.3, 1.3), st('rust', 'gen', 'N', -7.0, 2.35, .34, 1.1), st('leak', 'gen', 'E', -6.9, 2.0, .42, 1.8), st('scuff', 'gen', 'S', -10.9, .8, 1.1, .7),
  st('mould', 'clean', 'N', 7.3, .61, 1.2, 1.2, { flip: 1 }), st('damp', 'clean', 'W', -5.6, 2.2, 1.5, 1.4), st('peel', 'clean', 'C', [6.4, -7.2], 0, 1.1, 1.0), st('rust', 'fire', 'F', [9.05, -8.95], 0, .5, .8), st('leak', 'fire', 'W', -8.3, 2.1, .42, 1.9), st('damp', 'fire', 'N', 11.7, 2.4, 1.7, 1.6),
  st('damp', 'air', 'E', -11.7, 2.1, 1.7, 1.7), st('crack', 'air', 'W', -8.8, 1.9, 1.3, 1.5), st('leak', 'air', 'W', -12.6, 2.1, .42, 1.9), st('damp', 'tank', 'N', 20.3, 2.4, 1.5, 1.5), st('rust', 'tank', 'E', -4.62, 1.2, .30, 1.1), st('mould', 'tank', 'W', -2.25, .61, 1.1, 1.2), st('damp', 'tank', 'F', [21.2, -3.75], 0, 2.0, 1.6),
  st('damp', 'pump', 'N', 33.6, 2.3, 1.9, 1.8), st('mould', 'pump', 'W', -2.25, .66, 1.1, 1.3), st('leak', 'pump', 'E', -3.5, 2.0, .45, 1.9), st('rust3', 'pump', 'N', 29.4, 2.4, 1.2, 1.0), st('damp', 'pump', 'F', [32.4, -4.6], 0, 2.4, 2.0), st('peel', 'pump', 'C', [30.8, -7.6], 0, 1.2, 1.1),
  st('oil', 'oil', 'F', [-29.1, 3.05], 0, 1.1, 1.1), st('damp', 'oil', 'W', 5.4, 2.3, 1.7, 1.6), st('rust', 'oil', 'E', 6.0, 2.2, .30, 1.2), st('oil', 'shop', 'F', [-24.7, 6.0], 0, 1.4, 1.4, { flip: 1 }), st('oil', 'shop', 'F', [-23.3, 8.0], 0, .8, .8), st('scuff', 'shop', 'N', -26.3, .8, 1.3, .75), st('peel', 'shop', 'E', 8.6, 2.4, 1.1, 1.0), st('damp', 'shop', 'C', [-25.6, 4.4], 0, 1.8, 1.7),
  st('scuff', 'store', 'N', -18.4, .8, 1.4, .8), st('damp', 'store', 'E', 3.0, 2.3, 1.4, 1.5), st('mould', 'store', 'S', -19.35, 2.79, 1.1, 1.2, { up: 1, flip: 1 }), st('peel', 'mgmt', 'E', 8.4, 2.5, 1.2, 1.1), st('damp', 'mgmt', 'C', [-9.6, 6.6], 0, 1.8, 1.6), st('scuff', 'mgmt', 'E', 2.6, .7, 1.1, .6),
  st('peel', 'hall', 'E', -7.0, 2.45, 1.4, 1.3), st('damp', 'hall', 'C', [-.7, -5.9], 0, 2.2, 2.0), st('crack', 'hall', 'W', -6.6, 2.3, 1.3, 1.4), st('scuff', 'hall', 'E', -8.8, .7, 1.1, .7), st('mould', 'hall', 'N', -3.34, .56, 1.0, 1.1), st('scuff', 'corr', 'S', 3.35, .74, 1.2, .7), st('leak', 'corr', 'S', -.65, 2.05, .40, 1.8), st('leak', 'rec', 'S', 11.6, 2.2, .42, 1.9), st('damp', 'rec', 'C', [13.0, 4.4], 0, 1.9, 1.8), st('mould', 'rec', 'E', 9.1, 2.79, 1.0, 1.2, { up: 1, flip: 1 }), st('crack', 'comm', 'N', 25.6, 2.1, 1.3, 1.4), st('damp', 'comm', 'W', 8.3, 2.4, 1.5, 1.5),
];
// 포스터 · 달력: 그림 = assets/tex/b1_poster.webp (2×2 칸), 글씨는 b1Build.js 가 그린다 [종류, 방, 벽, 가로 자리, 높이, 폭]
export const POSTERS = [['fire', 'corr', 'S', -29.45, 1.62, .54], ['fire', 'oil', 'W', 4.20, 1.62, .50], ['safe', 'shop', 'W', 4.55, 1.62, .54], ['safe', 'corr', 'N', -14.1, 1.62, .50], ['civil', 'hall', 'E', -3.45, 1.62, .54], ['civil', 'air', 'W', -7.75, 1.62, .50], ['cal', 'mgmt', 'W', 6.62, 1.62, .40], ['cal', 'boil', 'E', -2.30, 1.62, .36]];
export const WATER = { tankTon: 5 * 3 * 2 * .9, oilL: Math.round(PI * .82 * .82 * 4.3 * 1000 * .92) };

// ── 조사 지점 · 획득물 (world.js 가 읽는다) ── [x, z, 높이]
export const LOCKERS = [-20.99, -4.99, 25.6, 35.01];   // 숨는 사물함 (복도 북벽, 세 짝씩)
export const ANCHORS = {
  n11: [-20.52, -2.72, .756], battA: [-28.75, -2.35, .02], battB: [-34.6, -2.2, .02], blower: [-34.0, -3.55, 1.0],
  breaker: [-13.45, -6.3, 1.4], breakerAt: [-12.73, -6.3, 1.4], tapeE: [-14.25, -2.75, 0], bag: [-13.80, -2.62], medkit: [-13.35, -2.62, 0],
  fuse: [-19.62, 2.50, .912], nx_ups: [-11.1, -3.6, .02], mop: [6.35, -6.8, .02], battC: [24.9, -2.6, .02],
  nametag: [29.0, -4.5], paper: [32.0, -3.45], ilbo: [32.35, -3.75, .03], nx_slip: [32.45, -1.95, .02], hatch: [34.2, -2.8], ladder: [28.65, -2.7], sump: [32, -5.75, .4],
  box: [-12.55, 3.35, 0], shelf: [-15.05, 8.45, 1.1], battD: [-18.95, 2.45, .02], cards: [5.6, 1.83, 1.35], n12: [4.52, 2.72, .756], tape3: [4.52, 3.22, .754], ts_junho: [4.52, 4.02, .754], ts_reporter2: [4.52, 4.62, .754], n22: [19.5, 4.05, .744], np_9811: [19.1, 4.95, .02],
  exit: [-35.35, 0], blastA: [18, ZN], blastB: [18, -13.84], shelterIn: [18, -15.35], spawnStair: STAIR_DOOR.stand, hall: [0, -5.2], gen: [-8.0, -6.35], boil: [-25.45, -7.55],
};
// 유령 · 동행 길찾기 노드: 복도 줄 + 문 앞 → 방 안
export function nav() {
  const N = [], E = [], id = (x, z) => { N.push({ x, z }); return N.length - 1; };
  const doors = WALLS.filter(w => w.ax === 'z' && (w.at === ZN || w.at === ZS)).flatMap(w => w.op.filter(o => o.k === 'door' || o.k === 'dbl' || o.k === 'pass').map(o => ({ x: o.c, z: w.at + (w.at < 0 ? -1.6 : 1.6), r: o.id })));
  const xs = [...new Set([-34, -30, -20, -12, -4, 0, 4, 14, 20, 26, 29, 34, ...doors.map(d => d.x)])].sort((p, q) => p - q), cn = xs.map(x => id(x, 0));
  for (let i = 1; i < cn.length; i++) E.push([cn[i - 1], cn[i]]);
  for (const d of doors) E.push([cn[xs.indexOf(d.x)], id(d.x, d.z)]);
  return { nodes: N, edges: E };
}
// 구역 이름: 방 · 계단실이 아니면 방공호 · 비밀 자료실 · 복도(홀)
export const zoneAt = (x, z) => b1RoomAt(x, z)?.id || (z < -13.6 ? 'bunker' : x > 27.7 && z > 1.6 ? 'secret' : 'cor');
// 저장 파일의 자리 검사 (F: 지하 층): 지금 배치에서 멀쩡하면 null, 벽 · 설비 속이거나 걸어 나올 수 없는 틈이면 같은 구역의 안전한 자리 [x, z]
//   — 열리고 닫히는 문짝, 발로 넘는 낮은 턱은 막힌 것으로 치지 않는다. 옛 대피 홀 자리(지금 계단실 칸)는 방화문 앞으로
const SAFE = { bunker: ANCHORS.shelterIn, '4:tunnel': TUN.pump, '4:air': [18, -7.7], secret: [29.8, 3.1], '4:4': STAIR_DOOR.stand };
export function safeSpot(F, x, z) {
  const zn = zoneAt(x, z); if (zn === '4:4') return SAFE[zn];
  const S = .1, R = .25, doors = new Set(F.doorWalls || []), bin = {}, slot = v => Math.floor(v / 2), goal = [...F.nodes.map(n => [n.x, n.z]), ...Object.values(SAFE)];
  for (const c of F.col) if (!c.off && !doors.has(c) && !(c.h != null && c.h <= .34) && !(c.y0 > 1.5)) for (let i = slot(c.x1 - R); i <= slot(c.x2 + R); i++) (bin[i] ||= []).push(c);   // 2m 칸마다 가까운 벽 · 가구만
  const free = (a, b) => !bin[slot(a)]?.some(c => Math.hypot(a - Math.max(c.x1, Math.min(a, c.x2)), b - Math.max(c.z1, Math.min(b, c.z2))) < R), seen = new Set([0]), q = [[0, 0]];
  if (free(x, z)) for (let k = 0; k < q.length; k++) { const [i, j] = q[k], a = x + i * S, b = z + j * S; if (goal.some(g => Math.hypot(g[0] - a, g[1] - b) < .3)) return null;
    for (const [u, v] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) { const id = u * 4096 + v, c = x + u * S, d = z + v * S; if (seen.has(id) || (!inTunnel(c, d) && (Math.abs(c) > IX || d < SHELTER.z1 || d > IZ))) continue; seen.add(id); if (free(c, d)) q.push([u, v]); } }
  if (SAFE[zn]) return SAFE[zn]; const own = F.nodes.filter(n => zoneAt(n.x, n.z) === zn), n = (own.length ? own : F.nodes).reduce((p, c) => (Math.hypot(c.x - x, c.z - z) < Math.hypot(p.x - x, p.z - z) ? c : p)); return [n.x, n.z];
}
