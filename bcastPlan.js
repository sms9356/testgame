// 본관 4층 방송실 재설계 데이터 (v560) — 벽 · 창 · 가구 · 장비 랙 · 조작 화면이 한 벌을 함께 쓴다:
//   CAD(tools/cad/bcast_cad.py) · 블렌더(tools/tex/bcast_kit.py) · 게임(bcastBuild.js · bcastLife.js) · 콘솔 화면(bcastUI.js)
//   좌표 = 방송실 로컬 (m): x 동(+), 0 = 서쪽 벽 안쪽 면(월드 −43.4) · z 남(+), 0 = 복도 벽 가운데 · y 위, 0 = 4층 바닥(월드 10.8). THREE 를 쓰지 않는다
//   고증(2008 고교 방송실): 콘솔은 녹음실 창 바로 밑, 창턱 높이까지 · 방음문은 창 바로 옆 · 랙 두 대는 콘솔 오른쪽 끝에서 운영자를 본다(전관방송 39U · 영상) · 창 위에 4:3 모니터 네 대 ·
//     인조석 바닥 · 흰 벽 · 체리색 몰딩 · 분홍 주름 커튼 · 합판 회전의자 · 회의 탁자 두 개 · 스튜디오는 회색 천 + 청록 천 벽 · 연회색 카펫 단상 · 학교 항공 사진 배경막
//   그대로: 방 크기 · 복도 문 · 방음문 자리 · 장비실(잠긴 철문)과 문 자리 · 단서 · 열쇠 · 조사 지점의 번호와 결과
const PI = Math.PI, HP = PI / 2;
export const SITE = Object.freeze({ x0: -43.4, y0: 10.8, W: 17.8, Z1: .112, Z2: 9.988, CEIL: 3.1, XP: 9, T: .1 });
export const RY = Object.freeze({ N: 0, S: PI, W: HP, E: -HP });   // 벽 가구: 등진 벽 (정면은 방 안쪽)
export const toWorld = (x, z) => [SITE.x0 + x, z];

const R = (id, name, x1, x2, z1, z2, fin) => ({ id, name, x1, x2, z1, z2, cx: (x1 + x2) / 2, cz: (z1 + z2) / 2, area: +((x2 - x1) * (z2 - z1)).toFixed(1), fin });
export const EQ = Object.freeze({ x1: 5.8, z1: 7.2, d1: 6.1, d2: 7.0, t: .06 });   // 장비실: 서벽 · 북벽 가운데선, 철문 자리 (game.js installEqDoor)
export const ROOMS = [
  R('ctrl', '조정실', 0, SITE.XP - SITE.T, SITE.Z1, SITE.Z2, '인조석 물갈기 · 흰 수성 도장 · 참나무 징두리'),
  R('studio', '스튜디오', SITE.XP + SITE.T, SITE.W, SITE.Z1, SITE.Z2, '연회색 카펫 · 회색 / 청록 흡음 천 · 체리 몰딩'),
  R('store', '장비실', EQ.x1 + EQ.t, SITE.XP - SITE.T, EQ.z1 + EQ.t, SITE.Z2, '인조석 · 수성 도장'),
];
export const room = id => ROOMS.find(r => r.id === id);
export const roomAt = (x, z) => x > EQ.x1 && x < SITE.XP && z > EQ.z1 ? room('store') : x < SITE.XP ? room('ctrl') : room('studio');
// 개구부: 복도 문 · 방음문 · 녹음실 창(이중 고정창) · 장비실 문 · 바깥 창
export const DOOR = Object.freeze({ corr: { a: .6, b: 1.6, h: 2.08 }, stud: { a: .45, b: 1.45, h: 2.12 }, eq: { a: EQ.d1, b: EQ.d2, h: 2.08 } });
export const GLASS = Object.freeze({ a: 2.44, b: 6.40, y0: 1.06, y1: 2.30 });   // 문짝(z 1.33 → 2.25)이 열려 서도 창을 가리지 않는다
export const WIN = [{ a: .5, b: 8.3 }, { a: 9.5, b: 17.3 }].map(w => Object.freeze({ ...w, y0: .9, y1: 2.4 }));
export const STAGE = Object.freeze({ x1: 14.85, x2: 17.76, z1: 1.30, z2: 5.10, h: .15 });   // 단상
export const PIL = [{ x: 0, r: .15 }, { x: 8.9, r: .25 }, { x: 17.8, r: .15 }];   // 벽 기둥 (북쪽 z .25 · 남쪽 z 9.9 까지)

// ── 새 모델 크기 [폭, 깊이, 높이] (정면 +z · 원점 = 밑면 가운데, 벽걸이는 벽 쪽 밑 가운데) ──
export const SZ = {
  PARK: [.60, .60, 1.95], AVRK: [.60, .60, 1.95], RKDR: [.55, .03, 1.79], CNSL: [2.76, .90, 1.07], MHSG: [2.24, .36, .58], CHDK: [1.20, .60, .74], PLYC: [.62, .62, .83], CTVB: [.38, .38, .34],
  TPSW: [1.20, .27, .64], TARC: [1.80, .30, 1.90], CRPK: [.62, .12, 1.72], CRPC: [1.30, .11, 1.72], MIRN: [.38, .04, 1.22], TRCH: [.10, .09, .27], SPKW: [.18, .22, .27], BATB: [.48, .32, .33], CPC: [1.0, .50, .46],
  NDSK: [1.80, .70, .765], BDRP: [3.10, .12, 2.25], CAMT: [.86, .86, 1.52], LPIP: [3.40, .34, .40], RDTB: [1.20, .70, .73], ONAR: [.34, .11, .15],
  BLRS: [2.50, .12, 2.42], ASHA: [1.20, .45, 1.80], ASHB: [1.20, .45, 1.80], TDEV: [.96, .36, .30], CBLW: [.92, .17, .62], TRPS: [.95, .22, .38], FLWR: [.34, .22, .27],
};
export const KIT = [];
const Bc = n => 'bcast/SM_BC_' + n, Fa = n => 'fac/SM_FAC_' + n, St = n => 'staff/SM_STF_' + n, Gd = n => 'guard/SM_GRD_' + n, Rm = n => 'room/SM_RM_' + n;
const half = (w, d, h, ry) => Math.abs(Math.sin(ry)) > .5 ? [d / 2, w / 2, h] : [w / 2, d / 2, h];
const put = (m, x, z, ry = 0, o = {}) => { const e = { m, x: +x.toFixed(3), z: +z.toFixed(3), y: 0, ry, ...o }; KIT.push(e); return e; };
const at = (n, x, z, ry = 0, t, o = {}) => { const [w, d, h] = SZ[n]; return put(Bc(n), x, z, ry, { ...(o.free ? {} : { c: half(w, d, h, ry) }), ...(t ? { t } : {}), ...o }); };
const edge = { N: SITE.Z1, S: SITE.Z2, W: .012, P: SITE.XP - SITE.T, Q: SITE.XP + SITE.T, E: SITE.W - .012 };   // P = 칸막이 조정실 쪽 · Q = 스튜디오 쪽
const onWall = (m, s, u, y, o = {}) => { const e = edge[s] + (s === 'N' || s === 'W' || s === 'Q' ? .004 : -.004), ry = { N: 0, S: PI, W: HP, E: -HP, P: -HP, Q: HP }[s]; return put(m, s === 'N' || s === 'S' ? u : e, s === 'N' || s === 'S' ? e : u, ry, { y, ...o }); };

// ── 조정실 ──
export const CON = Object.freeze({ x: 8.42, z: 4.42, w: 2.76 });   // 콘솔 가운데 (운영자는 서쪽에서 동쪽을 본다 · 왼손 = 북쪽)
at('CNSL', CON.x, CON.z, -HP, 'console'); at('CHDK', 8.57, 2.40, -HP, 'pcdesk'); put(Bc('CPC'), 8.58, 2.42, -HP, { y: .74, t: 'pc' });
at('CTVB', 8.62, 5.46, -HP, 'crt', { y: 1.06, free: 1 }); put(Bc('MHSG'), edge.P - .004, CON.z, -HP, { y: 2.36, t: 'wall4' }); put(Fa('MIXR'), 8.30, 3.515, -HP, { y: .762, s: .84, t: 'mixer' });
const chair = (m, x, z, ry, t, o = {}) => put(m, x, z, ry, { c: [.22, .22, .80], t, ...o });   // 의자 충돌은 앉는 자리만큼만 (사이로 지나갈 수 있게)
for (const [z, a, r] of [[3.80, 'chA', HP - .1], [5.06, 'chB', HP + .45]]) chair(Bc('PLYC'), 7.52, z, r, a); chair(Bc('PLYC'), 7.62, 2.38, HP + .25, 'chP');
at('PARK', 7.37, 6.82, PI, 'pa'); at('AVRK', 7.99, 6.82, PI, 'av'); put(Bc('BATB'), 8.56, 6.80, PI, { c: [.24, .17, .33], t: 'batt' });   // 랙: 등은 장비실 벽, 앞은 북쪽(운영자)
[3.02, 5.82].forEach((z, i) => put(Bc('SPKW'), edge.P - .004, z, -HP, { y: 2.42, t: 'spk' + i }));
[[3.30, 4.50], [4.06, 4.50]].forEach(([x, z], i) => put(Fa('CTAB'), x, z, HP, { c: [.376, .90, .74], t: 'mt' + i }));   put(Bc('CLTA'), 3.72, 4.26, .25, { y: .74, t: 'clutter' });   // 회의 탁자 두 개를 긴 쪽으로 맞붙임 · 가운데에 테이프와 신청곡 쪽지
[[2.58, 3.95, HP + .1], [2.55, 5.02, HP - .15], [4.80, 3.92, -HP - .1], [4.84, 5.08, -HP + .2]].forEach(([x, z, r], i) => chair(Bc('PLYC'), x, z, r, 'chM' + i));
put(Fa('WBRD'), 3.34, SITE.Z1 + .004, 0, { y: 1.42, s: .60, t: 'wb' });   // 화이트보드 (부원 · 이번 주 당번)
put(Bc('MIRN'), 2.26, SITE.Z1 + .004, 0, { y: .46, t: 'mirror' }); put(Bc('TRCH'), 1.90, SITE.Z1 + .004, 0, { y: 1.42, t: 'torch' });
[4.80, 5.52, 6.24].forEach((x, i) => put(Rm('LOCK'), x, SITE.Z1 + .252, 0, { c: [.36, .21, 1.20], t: 'lock' + i })); at('TRPS', 5.16, SITE.Z1 + .225, 0, 'trophy', { y: 1.20, free: 1 });
put('sf_sofa', .52, 4.46, HP, { c: [.46, .975, .80], t: 'sofa' });
[1.95, 2.86].forEach((z, i) => put(Rm('LOWC'), .225, z, HP, { c: [.21, .45, .90], t: 'lowc' + i })); [1.88, 3.12].forEach((z, i) => put(Bc('TPSW'), .016, z, HP, { y: 1.34, t: 'tps' + 'AB'[i] }));
put(St('CABS'), .255, 7.86, HP, { c: [.24, .405, 1.90], t: 'gear' }); put(Gd('TVST'), .30, 9.08, HP, { c: [.21, .25, 1.0], t: 'cctv' });   // 기자재함 · CCTV 수상기와 녹화기
[2.90, 4.12].forEach((x, i) => put(St('DESK'), x, 9.30, PI, { c: [.60, .355, .74], t: 'ed' + i })); put(St('PC'), 2.86, 9.36, PI, { y: .744, t: 'nle' }); put(Rm('LCD'), 4.20, 9.36, PI, { y: .744, t: 'nle2' }); chair(St('CHAIR'), 3.02, 8.55, .2, 'chE0'); chair(St('CHAIR'), 4.20, 8.58, -.15, 'chE1');
at('TARC', EQ.x1 - EQ.t - .17, 8.55, -HP, 'archive');   // 자료 테이프 선반 (장비실 서쪽 바깥벽)
for (const x of [.62, 5.36]) at('CRPK', x, 9.80, PI, 'curW', { y: .80, free: 1 }); for (const x of [2.30, 3.62]) at('CRPC', x, 9.80, PI, 'curW', { y: .80, free: 1 });   // 편집 화면에 빛이 비치지 않게 책상 뒤만 닫음
// ── 스튜디오 ──
at('BDRP', SITE.W - .045, 3.20, -HP, 'backdrop', { y: .42, free: 1 }); at('NDSK', 15.72, 3.20, -HP, 'desk', { y: STAGE.h }); at('FLWR', 15.62, 2.46, -HP + .3, 'flower', { y: .916, free: 1 });
[2.62, 3.78].forEach((z, i) => chair(St('CHAIR'), 16.50, z, -HP + (i ? .12 : -.1), 'chN' + i, { y: STAGE.h })); put(Fa('PODM'), 16.62, 4.70, -HP, { y: STAGE.h, c: [.25, .37, 1.0], s: .80, t: 'lectern' });
[[12.75, 2.25, .10], [12.75, 4.20, -.10]].forEach(([x, z, r], i) => at('CAMT', x, z, HP + r, 'cam' + i)); put(Gd('TVST'), 13.55, 3.22, HP, { c: [.21, .25, 1.0], t: 'talent' });   // 카메라 둘 · 진행자가 보는 확인용 수상기
at('LPIP', 13.75, 3.20, HP, 'lights', { y: 2.62, free: 1 });
at('RDTB', 9.84, 4.42, HP, 'radio'); [4.08, 4.76].forEach((z, i) => chair(Bc('PLYC'), 10.60, z + (i ? .10 : -.10), -HP + (i ? .1 : -.1), 'chR' + i));   // 라디오 탁자: 진행자는 창 너머 조정실을 본다
[11.65, 13.05].forEach((x, i) => put(Fa('ARC1'), x, SITE.Z1 + .265, 0, { c: [.45, .225, 1.8], t: 'master' + i })); put(Fa('ARC2'), 12.35, SITE.Z1 + .265, 0, { c: [.24, .225, 1.8], v: [.52, 1, 1], t: 'masterM' });
[16.22, 17.07].forEach((x, i) => put(St(i ? 'CABG' : 'CABS'), x, SITE.Z1 + .245, 0, { c: [i ? .44 : .40, .235, 1.9], t: 'prop' + i }));
at('BLRS', SITE.W - .08, 7.55, -HP, 'chroma', { free: 1 }); put(Rm('RTBS'), 15.75, 7.55, 0, { c: [.40, .40, .75], t: 'talk' }); [[15.02, 6.95, 2.2], [15.02, 8.15, .95]].forEach(([x, z, r], i) => chair(St('CHAIR'), x, z, r, 'chT' + i));
put(Rm('OTBL'), 10.10, 9.10, HP, { c: [.30, .60, .74], t: 'side' }); put(Rm('FCART'), 11.75, 9.36, 0, { c: [.57, .30, 1.19], t: 'fcart' }); put(Rm('MIC'), 14.25, 5.72, -.4, { c: [.12, .12, 1.5], t: 'mstand' }); put(Rm('MSTD'), 14.55, 6.10, -.7, { c: [.16, .16, 1.3], t: 'sstand' });
for (const x of [9.75, 17.0]) at('CRPK', x, 9.80, PI, 'curS', { y: .80, free: 1 }); for (const x of [10.75, 12.05, 13.35, 14.65, 15.95]) at('CRPC', x, 9.80, PI, 'curS', { y: .80, free: 1 });
// ── 장비실 ──
at('ASHA', 6.68, SITE.Z2 - .262, PI, 'shelfA'); at('ASHB', 7.96, SITE.Z2 - .262, PI, 'shelfB'); at('TDEV', 6.68, SITE.Z2 - .272, PI, 'device', { y: .985, free: 1 });
put(Bc('CBLW'), EQ.x1 + EQ.t + .004, 8.78, HP, { y: 1.20, t: 'cables' });

// ── 19인치 장비 앞판 (mm · 왼쪽 아래 원점 · 너비 482.6 · 1U = 44.45) ── 랙 모델 · 불빛 · 조작 화면이 같은 자리를 쓴다
export const U = 44.45, RW = 482.6;
const row = (n, x, dx, f) => Array.from({ length: n }, (_, i) => f(+(x + i * dx).toFixed(2), i));
const key = (id, x, y, w, h, led) => ({ t: 'key', id, x, y, w, h, ...(led ? { led } : {}) }), led = (id, x, y, c, r = 1.7) => ({ t: 'led', id, x, y, c, r }), knob = (id, x, y, r) => ({ t: 'knob', id, x, y, r }), rock = (id, x = 414, y = 44, h = 26) => ({ t: 'rocker', id, x, y, w: 15, h }), win = (id, x1, x2, y1, y2) => ({ t: 'win', id, x1, x2, y1, y2 });
export const SELX = [66, 90, ...row(8, 111, 16.6, x => x), 248, ...row(8, 269, 16.6, x => x)];   // 셀렉터 건반 19: 전체 · 묶음1 · 1~8 · 묶음2 · 9~15 · 예비
export const UNITS = {
  BLK1: { u: 1, c: [] }, BLK2: { u: 2, c: [] }, VNT: { u: 1, c: [{ t: 'slots', x1: 66, x2: 232, y1: 10, y2: 34, n: 26 }, { t: 'slots', x1: 250, x2: 416, y1: 10, y2: 34, n: 26 }] },
  MON: { u: 2, hd: 1, c: [win('lvl', 58, 164, 11, 74), ...row(8, 64, 13.6, (x, i) => row(7, 17, 8.6, (y, j) => led(`v${i}${j}`, x, y, j > 4 ? 'r' : j > 2 ? 'a' : 'g', 1.9))).flat(), ...row(6, 191, 20.4, (x, i) => key('att' + i, x, 60, 15.5, 26, 'a')), ...row(8, 180, 17.6, (x, i) => key('ch' + i, x, 27, 14.6, 25, 'g')), { t: 'grille', x: 374, y: 44, r: 33 }] },
  EMG: { u: 2, hd: 1, c: [win('fire', 60, 146, 26, 62), led('eOut', 226, 58, 'r'), led('eStb', 226, 42, 'g'), { t: 'mic', x: 288, y: 48 }, { t: 'jack', x: 332, y: 28, r: 9 }, knob('eVol', 368, 40, 12), rock('eTest')] },
  TIM: { u: 2, hd: 1, c: [win('clock', 60, 166, 18, 68), ...row(6, 250, 14.8, (x, i) => [key('ta' + i, x, 49, 12.4, 6), key('tb' + i, x, 35, 12.4, 6)]).flat(), knob('tVol', 358, 42, 12), key('tOut', 392, 42, 11, 5, 'g'), key('tRst', 415, 42, 11, 5)] },
  CHM: { u: 1, hd: 1, c: [...row(4, 296, 18.4, (x, i) => key('chime' + i, x, 22, 14.6, 27, 'g')), ...row(2, 380, 17.6, (x, i) => key('siren' + i, x, 22, 14.6, 27, 'r')), key('chOff', 416, 22, 14.6, 27)] },
  SEL: { u: 1, hd: 1, c: [...SELX.map((x, i) => key('sel' + i, x, 21, 13.6, 27, i === 0 || i === 1 || i === 10 ? 'r' : 'g')), led('sTim', 407, 33, 'g', 1.3), led('sRem', 418, 33, 'g', 1.3)] },
  EXC: { u: 1, hd: 1, c: row(5, 306, 25, (x, i) => led('ex' + i, x, 22, i ? 'g' : 'r')) },
  PRE: { u: 2, hd: 1, c: [...row(9, 60, 27.6, (x, i) => [led('sig' + i, x + 6, 78, 'g', 1.5), led('pk' + i, x + 14.5, 78, 'r', 1.5), ...[67, 54, 41, 28].map((y, j) => knob(`p${i}${j}`, x + 7.6, y, 4.8)), { t: 'fader', id: 'f' + i, x: x + 20, y1: 24, y2: 71 }, { t: 'strip', x1: x + 1.2, x2: x + 25.6, y1: 8.5, y2: 17.5 }]).flat(), ...[67, 54, 41, 28].flatMap((y, j) => [knob('pa' + j, 324, y, 5.4), knob('pb' + j, 350, y, 5.4)]), { t: 'fader', id: 'fm', x: 380, y1: 24, y2: 71 }, led('pkm', 380, 79, 'r', 1.5), rock('pPow')] },
  TUN: { u: 1, hd: 1, c: [win('freq', 60, 138, 9, 36), ...row(8, 182, 15.2, (x, i) => [key('na' + i, x, 29, 12.6, 6.5), key('nb' + i, x, 15, 12.6, 6.5)]).flat(), knob('nVol', 340, 22, 10.5), rock('nPow', 414, 22, 24)] },
  CDP: { u: 2, hd: 1, c: [{ t: 'tray', x1: 112, x2: 300, y1: 52, y2: 69 }, win('cd', 112, 240, 18, 42), ...row(4, 318, 24.6, (x, i) => [key('ca' + i, x, 61, 21, 11), key('cb' + i, x, 30, 21, 17)]).flat(), rock('cPow', 78, 44)] },
  DCK: { u: 3, hd: 1, c: [{ t: 'deck', id: 'dA', x1: 56, x2: 180, y1: 33, y2: 122, wx1: 73, wx2: 163, wy1: 77, wy2: 107 }, win('dcnt', 200, 256, 94, 118), key('ejA', 205, 78, 15, 8), key('ejB', 251, 78, 15, 8), ...row(4, 201, 18, (x, i) => [key('dm' + i, x, 63, 15, 6), key('dn' + i, x, 52, 15, 6)]).flat(), { t: 'deck', id: 'dB', x1: 276, x2: 400, y1: 33, y2: 122, wx1: 293, wx2: 383, wy1: 77, wy2: 107 }, ...row(8, 133.5, 27, (x, i) => key('tk' + i, x, 17, 25, 14)), knob('dRec', 420, 112, 8), knob('dOut', 420, 91, 8), rock('dPow', 420, 61, 22), { t: 'jack', x: 420, y: 30, r: 6 }] },
  PAM: { u: 3, hd: 1, c: [{ t: 'slots', x1: 60, x2: 252, y1: 22, y2: 113, n: 30, rows: 3 }, ...['prot', 'clip', 'm10', 'm40'].map((n, i) => led(n, 300 + i * 22, 78, i < 2 ? 'r' : 'g', 2)), rock('aPow')] },
  CHG: { u: 2, hd: 1, c: [win('bat', 62, 152, 32, 64), rock('bPow')] },
  // 영상 랙: 모니터 두 대 · 영상 셀렉터 · 케이블 TV 변조기 · 결합기 · DVD/VHS 겸용기(은색) · 튜너 · 서랍 · 무정전 전원
  VMN: { u: 5, hd: 1, c: [{ t: 'crt', id: 'vA', x1: 52, x2: 232, y1: 48, y2: 190 }, { t: 'crt', id: 'vB', x1: 250, x2: 430, y1: 48, y2: 190 }, ...[52, 250].flatMap((a, k) => [...row(4, a + 14, 21, (x, i) => knob(`w${k}${i}`, x, 26, 5.5)), key('wp' + k, a + 160, 26, 14, 10, 'g')])] },
  VSW: { u: 2, hd: 1, c: [...row(10, 78, 25.4, (x, i) => [key('sa' + i, x, 60, 19, 15, i === 2 ? 'g' : 'a'), key('sb' + i, x, 30, 19, 15, i === 0 ? 'r' : 'a')]).flat(), knob('sVol', 346, 45, 11), rock('sPow')] },
  MOD: { u: 3, c: [...row(10, 50, 38.6, (x, i) => ({ t: 'card', id: 'm' + i, x1: x, x2: x + 36.4, y1: 6, y2: 127 }))] },
  CMB: { u: 1, c: [...row(9, 66, 40, x => ({ t: 'jack', x, y: 22, r: 5.5 }))] },
  VTR: { u: 3, c: [{ t: 'vtr', id: 'vt', x1: 26, x2: 456, y1: 12, y2: 108 }] },
  TVT: { u: 1, hd: 1, c: [win('tvch', 60, 112, 9, 36), ...row(12, 134, 16, (x, i) => key('tc' + i, x, 22, 13, 12)), rock('tPow', 414, 22, 24)] },
  DRW: { u: 4, c: [{ t: 'draw', x1: 24, x2: 458.6, y1: 4, y2: 174 }] },
  UPS: { u: 3, hd: 1, c: [win('ups', 70, 150, 60, 104), ...row(3, 186, 16, (x, i) => led('u' + i, x, 82, i ? 'g' : 'a', 2)), key('uOn', 262, 82, 24, 18, 'g'), key('uOff', 296, 82, 24, 18), { t: 'slots', x1: 60, x2: 252, y1: 12, y2: 48, n: 30, rows: 1 }] },
  PDS: { u: 3, hd: 1, c: [win('volt', 60, 154, 78, 110), ...['ac', 'dc', 'em'].map((n, i) => led('l' + n, 208, 101 - i * 14, i > 1 ? 'r' : 'g', 2)), rock('mPow', 414, 38)] },
};
// 랙에 끼운 차례 (위 → 아래 · 39U)
export const PA_STACK = ['BLK1', 'MON', 'EMG', 'TIM', 'CHM', 'SEL', 'SEL', 'SEL', 'EXC', 'PRE', 'TUN', 'CDP', 'DCK', 'VNT', 'PAM', 'VNT', 'PAM', 'VNT', 'PAM', 'CHG', 'PDS', 'BLK2'];
export const AV_STACK = ['BLK1', 'VMN', 'VSW', 'MOD', 'CMB', 'VNT', 'VTR', 'VTR', 'VTR', 'VNT', 'TVT', 'BLK2', 'DRW', 'DRW', 'UPS', 'BLK2'];
export const RACK = Object.freeze({ y0: 118, H: 39 * U, z: .262 });   // 첫 장비 밑면 높이(mm) · 앞판 면의 z(m)
export const stackY = (list = PA_STACK) => { let y = RACK.H; return list.map(n => ({ n, y: +(RACK.y0 + (y -= UNITS[n].u * U)).toFixed(2) })); };   // 장비마다 밑면 높이 (mm, 바닥부터)
// 셀렉터 구역 이름 (위 칸 = 화면에서 고르는 전관 셀렉터 · 이름표 테이프)
export const ZONES = [['all', '전체'], ['main', '본관'], ['z1', '1학년'], ['z2', '2학년'], ['z3', '3학년'], ['z4', '특별실'], ['z5', '교무실'], ['z6', '복도'], ['z7', '방송실'], ['z8', '지하'], ['annex', '별관'], ['z9', '별관1'], ['z10', '별관2'], ['z11', '별관3'], ['yard', '운동장'], ['z12', '강당'], ['z13', '급식실'], ['dorm', '청운학사']];

// ── 옮겨 온 물건 · 조사 지점 (rebuildGame.js · game.js · interactionsPlus.js 가 함께 쓴다) ── [x, z] 로컬
export const SPOT = Object.freeze({
  console: [8.05, 4.43], minaSeat: [7.52, 3.80], cctvRec: [.86, 9.08], tape: [[3.63, 9.18, .745], [4.12, 4.95, .745], [13.05, 1.0], [16.3, 1.0]], mina: [8.41, 7.62], recorder: [15.05, .5], scope: [.225, 2.88, .90, HP],
  sq: [[14.0, 7.2], [11.4, 7.6], [4.9, 6.6]], read: [16.12, 3.20], deck: [7.95, 3.92], cue: [7.95, 5.12],
  search: { master: [12.35, 1.0], edit: [3.5, 8.75], prop: [16.75, 1.05], shelf: [6.68, 9.30] },
});
// 줍는 물건 · 쪽지가 놓이는 가구 윗면 [x, z, 높이] (서로 .9m 넘게 떨어뜨린다) · 이름이 없는 것은 TOPS 차례로
export const ITEMS = Object.freeze({ n8: [3.10, 4.05, .745], nC: [15.90, 7.72, .755], nx_paper08: [10.10, 9.54, .745], battery: [10.12, 8.62, .745], medkit: [.24, 1.95, .905] });
export const TOPS = [[15.60, 4.00, .885], [2.75, 4.96, .745]];
// 방송 중 등 [x, z, 높이, 방향] (조정실 · 스튜디오 방음문 위 · 복도 문 위) · 벽시계 · 무대등 줄 스위치
export const ONAIR = [[edge.P - .002, .95, 2.24, -HP], [edge.Q + .002, .95, 2.24, HP], [1.1, -.116, 2.44, PI]];
export const CLOCKS = [[edge.P - .002, 2.05, 2.52, -HP], [edge.Q + .002, 4.42, 2.62, HP]], PULL = Object.freeze({ x: 13.75, z: 4.78, y: 1.62, top: 2.94 });
// 방음문 문짝: 경첩 자리와 열어 둔 각도 (늘 열려 있다 — 유리창 옆 벽에 붙는다)
export const LEAF = Object.freeze({ x: 9.148, z: 1.43, y: .032, ry: -HP + .10, len: .93 });
// 저사양에서도 세우는 것: 부딪히는 것과 이름표가 있는 것 (조사 지점 · 켜지는 화면 · 조명 봉). 커튼 · 벽 스피커 · 탁자 위 잡동사니만 뺀다 — 뺀 물건의 조사 지점도 함께 빠진다(bcastLife.js)
export const inLite = k => !!k.c || (!!k.t && !/^(cur[WS]|spk\d|clutter)$/.test(k.t));
export const FREE = [[5.9, 4.3], [5.7, 6.0], [12.0, 6.4], [13.2, 8.7], [1.9, 6.9], [11.4, 3.2]];
export const SEATS = [['chA', .47], ['chB', .47], ['chE0', .5], ['chR0', .47], ['chR1', .47], ['chN0', .65], ['chN1', .65], ['chM0', .47]], SIT = ['chA', 'chB', 'chE0', 'chR0', 'chR1', 'chM1', 'chN0', 'chN1'];   // SEATS 인물이 앉는 의자(좌판 높이) · SIT 플레이어가 앉는 의자(예전 방 의자 여섯이 차례로 온다)
// 구역 켜고 끄기: 묶음(전체 · 본관 · 별관)을 누르면 딸린 구역이 함께 움직인다. BC.ch 는 켜진 모양을 한 낱말로 줄인 것
export const LEAF_Z = ZONES.map(z => z[0]).filter(k => !/^(all|main|annex)$/.test(k)), GROUP = { all: LEAF_Z, main: LEAF_Z.filter(k => /^z[1-8]$/.test(k)), annex: ['z9', 'z10', 'z11'] };
export const zoneOn = (S, k) => (GROUP[k] || [k]).every(q => S.has(q));
export const zoneTap = (S, k) => { const on = zoneOn(S, k); (GROUP[k] || [k]).forEach(q => on ? S.delete(q) : S.add(q)); return S; };
export const zoneName = S => !S.size ? '' : ['all', 'main', 'annex', 'yard', 'dorm'].find(k => zoneOn(S, k) && S.size === (GROUP[k] || [k]).length) || 'mix';
// ── 걸을 수 있는 바닥 (0.1m 칸 · 몸 반경 r): 복도 문과 장비실 안에서 이어지는 칸만 ── 검사와, 예전 배치에서 저장한 자리를 옮길 때 쓴다
export function walkable(r = .27) {
  const { XP, T, W, Z1, Z2 } = SITE, t = EQ.t, d = DOOR.stud, B = [[XP - T, XP + T, 0, d.a], [XP - T, XP + T, d.b, 10], [EQ.x1 - t, EQ.x1 + t, EQ.z1 - t, 10], [EQ.x1 - t, EQ.d1, EQ.z1 - t, EQ.z1 + t], [EQ.d2, XP, EQ.z1 - t, EQ.z1 + t]];
  for (const p of PIL) B.push([p.x - p.r, p.x + p.r, 0, .25], [p.x - p.r, p.x + p.r, 9.9, 10]); for (const k of KIT) if (k.c && k.y < 1) B.push([k.x - k.c[0], k.x + k.c[0], k.z - k.c[1], k.z + k.c[1]]); for (let q = 0; q <= 1; q += .1) { const x = LEAF.x + Math.cos(LEAF.ry) * LEAF.len * q, z = LEAF.z - Math.sin(LEAF.ry) * LEAF.len * q; B.push([x - .04, x + .04, z - .04, z + .04]); }
  const mid = (v, a, b) => Math.max(a, Math.min(v, b)), free = (x, z) => x > r && x < W - r && z > Z1 + r && z < Z2 - r && !B.some(b => Math.hypot(x - mid(x, b[0], b[1]), z - mid(z, b[2], b[3])) < r);
  const S = .1, seen = new Set(), q = [], at = (i, j) => { const k = i * 1000 + j; if (seen.has(k) || !free(i * S, j * S)) return; seen.add(k); q.push([i, j]); }; at(11, 6); at(77, 83);
  for (let n = 0; n < q.length; n++) { const [i, j] = q[n]; at(i + 1, j); at(i - 1, j); at(i, j + 1); at(i, j - 1); }
  return { cells: q.map(([i, j]) => [i * S, j * S]), free, has: (x, z) => seen.has(Math.round(x / S) * 1000 + Math.round(z / S)) };
}
// 저장한 자리(월드)가 새 가구 · 벽 속이거나 갇힌 틈이면 같은 구역의 가장 가까운 빈 바닥, 괜찮으면 null
export function safeSpot(wx, wz) {
  const x = wx - SITE.x0, z = wz; if (x < 0 || x > SITE.W || z < SITE.Z1 || z > SITE.Z2) return null; const M = walkable(); if (M.free(x, z) && M.has(x, z)) return null;
  const id = roomAt(x, z).id; let best = null, bd = 1e9; for (const [a, b] of M.cells) { const d = Math.hypot(a - x, b - z) + (roomAt(a, b).id === id ? 0 : 50); if (d < bd) { bd = d; best = [a, b]; } } return best && toWorld(...best);
}
export const META = { id: 'bcast', name: '본관 4층 방송실', title: '서린고등학교 본관 4층 방송실 재설계', file: 'SM_BC_ROOM' };
