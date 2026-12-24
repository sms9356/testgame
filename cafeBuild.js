// 급식실 재건축 (v558) — 설계 cafePlan.js → CAD(tools/cad/cafe_cad.py) → 블렌더 본체(SM_FAC_CAFE.glb) 를 게임에 세운다
//   · 단층이라 충돌 · 문은 여기서 벽 목록(WALLS)으로 만들고, 본체 재질 · 여닫이 · 유리문 · 표지는 dormBuild.js, 회로 · 스위치 · 문짝은 unionBuild.js 공용 함수를 쓴다
//   · 좌표는 cafePlan.js 에만 있다. 상호작용은 cafeLife.js
import * as THREE from './vendor/three.module.js';
import * as PLAN from './cafePlan.js?v=563';
import { loadShell, signAtlas, kitItem, swingDoor, glassDoor } from './dormBuild.js?v=563';
import { fitLights, rigDoor } from './unionBuild.js?v=563';
import { cafeMenuTexture } from './decorKit.js?v=563';
const { D, IX, IZ, G, LN, ROOMS, room, WALLS, EXTDOORS, COLS, KIT, TX, TZ, STOOL, META, YARD, WATER, PANEL_AT, HYDRANT } = PLAN, PI = Math.PI, HP = PI / 2;
export const RIGGED = /SM_FAC_(HYDD|LPND|KWHL)$/;   // 여닫는 문짝 · 원 밸브 손바퀴
const open = q => q.k === 'door' || q.k === 'pass' || q.k === 'walk' || q.k === 'serve';   // 바닥까지 트인 개구부 (배식구는 배식대가 막는다)

// ── 충돌 (로컬 [x1, x2, z1, z2, 옵션]) — 시험에서도 쓴다 ──
export function cafeCols() {
  const W2 = D.W / 2, D2 = D.D / 2, T = D.T, out = [], C = (x1, x2, z1, z2, o = {}) => out.push([x1, x2, z1, z2, o]);
  const split = (a, b, gaps, f) => { for (const [p, q] of gaps.slice().sort((m, n) => m[0] - n[0])) { if (p > a) f(a, p); a = q; } if (b > a) f(a, b); };
  for (const s of ['N', 'S', 'W', 'E']) { const g = EXTDOORS.filter(e => e.s === s).map(e => [e.c - e.w / 2, e.c + e.w / 2]);
    if (s === 'N' || s === 'S') { const z = s === 'N' ? -D2 : D2 - T; split(-W2, W2, g, (a, b) => C(a, b, z, z + T, { wall: 1 })); } else { const x = s === 'W' ? -W2 : W2 - T; split(-D2, D2, g, (a, b) => C(x, x + T, a, b, { wall: 1 })); } }
  for (const w of WALLS) split(w.a, w.b, w.op.filter(open).map(q => [q.c - q.w / 2, q.c + q.w / 2]), (a, b) => w.ax === 'z' ? C(a, b, w.at - G, w.at + G) : C(w.at - G, w.at + G, a, b));
  for (const c of COLS) C(c.x - c.r, c.x + c.r, c.z - c.r, c.z + c.r);
  for (const k of KIT) if (k.c) { const x = k.x + (k.cx || 0), z = k.z + (k.cz || 0); C(x - k.c[0], x + k.c[0], z - k.c[1], z + k.c[1], { h: k.c[2] + k.y }); }
  for (const s of [-1.95, 1.95]) C(W2 + 1.63, W2 + 1.91, 1.05 + s - .14, 1.05 + s + .14);   // 현관 캐노피 기둥
  return out;
}
// 문 목록: 칸막이 문 → { hx, hz, da, sx } (경첩 · 여는 쪽)
export const innerDoors = () => WALLS.filter(w => w.ax === 'z').flatMap(w => w.op.filter(q => q.k === 'door' || q.k === 'walk').map(q => { const lw = q.k === 'walk' ? .93 : q.w - .06, bw = q.k === 'walk' ? .93 : .84; return { id: q.id, k: q.k, leaf: q.leaf, x: q.c, z: w.at, hx: q.c + q.hinge * lw / 2, hz: w.at + (q.k === 'walk' ? q.into * (G - .05) : 0), da: q.into * q.hinge * HP, sx: -q.hinge * lw / bw, w: bw }; }));
const DOORN = { washHall: '식기세척실', nut: '영양사실', prep: '전처리실', dry: '식품창고', cold: '냉장실', rest: '조리원 휴게실', nutCook: '영양사실', frz: '냉동실' };

export function buildCafe2(B, { LITE = false, exitMat } = {}) {
  const Z = B.Z, W2 = D.W / 2, D2 = D.D / 2, HT = D.H, RT = HT + .254, items = B.kit = KIT.map(k => kitItem(Z, k));
  for (const [x1, x2, z1, z2, o] of cafeCols()) B.col(x1, x2, z1, z2, o);
  // 가구 · 장비 (저사양은 걸리는 것 · 만지는 것 · 벽에 걸린 것만)
  const HALLR = ROOMS.find(r => r.id === 'hall');   // 식사공간(13.5 × 15.2m)의 식탁 · 의자는 끝에서 끝까지 보인다
  B.models.push(...items.filter(i => !RIGGED.test(i.name) && (!LITE || i.k.c || i.k.t || i.k.y)).map(({ k, ...i }) => (HALLR && k.x > HALLR.x1 && k.x < HALLR.x2 && k.z > HALLR.z1 && k.z < HALLR.z2 ? { ...i, far: 24 } : i)));
  for (const x of TX) for (const z of TZ) for (const a of STOOL.dx) for (const s of [-1, 1]) B.seat(x + a, STOOL.y + .012, z + s * STOOL.dz, s < 0 ? PI : 0, 'chair');   // 식탁 붙박이 의자 96
  for (const i of items) if (/_CHAIR$/.test(i.name)) B.seat(i.k.x, i.y + .46, i.k.z, i.ry + PI, 'chair'); else if (i.k.t === 'bench') for (const a of [-.45, .45]) B.seat(i.k.x, .47, i.k.z + a, i.ry + PI, 'chair');
  // 옥상: 배기팬 3 · 물탱크 · 환기구 · 배수구
  const M = (name, x, y, z, ry = 0) => B.models.push({ name, x: Z.cx + x, y, z: Z.cz + z, ry, s: 1 });
  for (const [x, z] of [[-.9, -5.6], [1.5, -5.6], [-4.8, -5.2]]) M('fac/SM_FAC_KRFN', x, RT, z); M('fac/SM_FAC_KTNK', WATER.tank[0], RT, WATER.tank[1]);
  M('sf_roof_ac', 5.2, RT, -3.2, HP); M('sf_roof_vent', 4.6, RT, -9.6, .7); M('sf_roof_vent', -3.2, RT, 7.4, 1.9); M('sf_roof_vent', 3.4, RT, 10.4, .3); for (const x of [-W2 + .6, W2 - .6]) M('sf_roof_drain', x, RT, D2 - .6);
  B.box(D.W, .25, D.D, 'SLAB', 0, HT + .125, 0);
  // ── 문 ──
  const doors = {};
  for (const q of innerDoors()) doors[q.id] = swingDoor(B, { hx: q.hx, hz: q.hz, da: q.da, w: q.w, sx: q.sx, model: q.k === 'walk' ? 'fac/SM_FAC_KDOR' : q.leaf === 'S' ? 'fac/SM_FAC_SDOR' : 'fac/SM_FAC_WDOR', label: DOORN[q.id], px: q.x, pz: q.z });
  for (const e of EXTDOORS) { const a = HP * 1.05;
    if (e.k === 'main') { glassDoor(B, (u, n) => [W2 + n, e.c - u], HP); continue; }
    if (e.k === 'load') { for (const s of [-1, 1]) swingDoor(B, { hx: e.c + s * e.w / 2, hz: -D2 + .12, base: 0, da: -s * a, w: .84, sx: -s * (e.w / 2 - .005) / .84, model: 'fac/SM_FAC_SDOR', label: e.name, px: e.c + s * .43, pz: -D2 + .12 }); continue; }
    if (e.s === 'S') swingDoor(B, { hx: e.c - .45, hz: D2 - .12, base: 0, da: -a, model: 'fac/SM_FAC_SDOR', sx: 1.07, label: '비상구', px: e.c, pz: D2 - .12 });
    else swingDoor(B, { hx: W2 - .12, hz: e.c + .45, base: HP, da: -a, model: 'fac/SM_FAC_SDOR', sx: 1.07, label: e.name || '비상구', px: W2 - .12, pz: e.c }); }
  B.g.userData.doors = doors;
  // ── 전기: 회로별 등기구 · 스위치 · 분전반 ──
  fitLights(B, PLAN, 'fac:cafe');
  // 간판 (현관 캐노피 이마) · 바깥 유도등
  B.box(.06, .42, 4.4, 'ALU', W2 + 1.96, 3.22, 1.05); B.box(.08, .03, 4.44, 'FRAME', W2 + 1.96, 3.445, 1.05); B.sign('급 식 실', 'CAFETERIA · 서린고등학교 급식실', 4.1, .36, W2 + 1.995, 3.22, 1.05, HP, ['#f4f2ea', '#1f5f78']);
  if (exitMat) for (const [x, y, z, ry] of [[W2 + .012, 2.28, -6.75, HP], [0, 2.28, D2 + .012, 0]]) B.mesh(new THREE.PlaneGeometry(.36, .13), exitMat, x, y, z, { ry });
  // ── 표지: 방 이름표 · 식당 안내 · 위생 수칙 · 전기 · 소방 · 가스 · 수도 ──
  const S = [], e = .008, add = (t, s, w, h, x, y, z, ry, bg, fg) => S.push({ t, s, w, h, x, y, z, ry, bg, fg }), navy = ['#24485a', '#f3efe0'], red = ['#a83226', '#fff4e6'], yel = ['#f0c818', '#1a1a1a'], grn = ['#2f6a48', '#f4f2e4'], blu = ['#1f5f9a', '#f2f6fa'];
  const hall = LN.S + G + e, kS = LN.S - G - e, kN = LN.K + G + e, pS = LN.K - G - e, W = -IX + e, E = IX - e;
  add('식기세척실', '조리원만', .30, .14, -3.62, 2.24, hall, 0, ...navy); add('영양사실', '상담은 5교시 뒤에', .36, .14, 5.95, 2.24, hall, 0, ...navy); add('전처리실', '', .30, .10, -5.0, 2.22, kN, 0, ...navy); add('식품창고', '', .30, .10, -1.15, 2.22, kN, 0, ...navy); add('냉장실', '0 ~ 5℃', .34, .13, 2.0, 2.20, kN, 0, ...blu); add('조리원 휴게실', '', .40, .10, 5.1, 2.22, kN, 0, ...navy); add('냉동실', '-18℃ 이하', .34, .13, 2.0, 2.20, LN.F + G + e, 0, ...blu); add('영양사실', '', .30, .10, 4.35, 2.22, LN.O - G - e, PI, ...navy);
  add('배 식 구', '식판 → 밥 → 국 → 반찬', 1.60, .26, .25, 2.43, hall + .27, 0, ...grn); add('퇴 식 구', '잔반 · 식판 · 수저를 나누어 주세요', 1.20, .22, -5.3, 2.18, hall + .16, 0, ...grn); add('손을 씻고 식사합시다', '비누로 30초', .80, .18, 4.42, 1.10, hall, 0, ...blu);
  add('원산지 표시판', ['쌀 국내산 · 김치 국내산(배추 · 고춧가루)', '돼지고기 국내산 · 쇠고기 호주산', '닭고기 국내산 · 고등어 국내산'], .84, .44, E, 1.72, 2.02 + .02 - .22, -HP, '#f6f3e6', '#26323a');
  add('식당 이용 안내', ['점심 12:10 ~ 13:10 · 저녁 17:50 ~ 18:50', '3학년 → 2학년 → 1학년 차례로', '뛰지 않기 · 새치기 하지 않기'], .92, .44, W, 1.86, 13.10, HP, ...navy); add('수요일은 잔반 없는 날', '먹을 만큼만 받아요', .90, .24, 3.6, 1.92, IZ - e, PI, ...grn); add('오늘의 잔반', ['월 38kg · 화 41kg', '수 12kg · 목 35kg'], .50, .30, W, 1.62, .75, HP, '#f6f3e6', '#26323a'); add('우유는 한 사람 한 개', '', .46, .12, W, 1.22, -.72, HP, ...blu);
  add('위생 수칙', ['위생복 · 위생모 · 앞치마 · 장화', '손 씻기 → 소독 → 입실', '반지 · 시계는 빼 둡니다'], .60, .36, W, 1.66, -6.60 - .10, HP, ...blu);
  add('칼 · 도마 구분', ['빨강 육류 · 파랑 어류', '초록 채소 · 노랑 조리된 음식'], .54, .26, LN.xw + G + e, 1.88, -3.62, HP, '#f6f3e6', '#26323a'); add('국솥 청소 당번', ['월 하 · 화 박 · 수 이', '목 최 · 금 다 함께'], .40, .24, .92, 1.66, kN, 0, '#f6f3e6', '#26323a');
  add('가스 밸브 확인', '쓰고 나면 반드시 잠급니다', .40, .13, LN.xw + G + e, .92, -2.52, HP, ...red); add('식기세척기', ['세척 60℃ · 헹굼 82℃ 이상', '물이 찬 뒤에 돌립니다'], .50, .24, W, 1.95 + .0, -3.10, HP, ...blu);
  add('분전반 LP-1', '전등 · 전열', .30, .09, W + .004, 1.98, -7.02, HP, ...yel); add('분전반 LP-2', '주방 동력 380V', .30, .09, W + .004, 1.98, -7.68, HP, ...yel); add('급수 주밸브', '오른쪽 잠금 · 왼쪽 열림', .36, .10, W, .52, -8.66, HP, ...blu);
  add('P형 1급 수신기', '화재 때 울림 · 지구음향 정지 · 복구 순서로', .52, .12, 5.38, .80, LN.O + G + e, 0, ...red); add('비상 연락', ['경비실 100 · 행정실 105', '소방서 119'], .34, .22, 5.20, 2.02 + .0, LN.O + G + e, 0);
  add('소화전 · 발신기', '화재 때 누르세요', .44, .10, E, 1.62, HYDRANT[0][2], -HP, ...red); add('피난 안내', ['비상구: 남쪽 문 · 조리원 출입문', '소화전 · 발신기: 현관 옆'], .62, .22, -1.05 + .16, 2.10, IZ - e, PI);
  add('검수 기준', ['쌀 · 채소 08:00 / 육류 · 어류 08:30', '냉장 5℃ · 냉동 -18℃ 넘으면 반품'], .62, .26, LN.n1 - G - e, 1.62, -11.35, -HP, '#f6f3e6', '#26323a'); add('선입 선출', '먼저 들어온 것부터 씁니다', .46, .15, -1.15, 1.42, -IZ + e, 0, ...grn); add('바닥에서 15cm 위에', '', .40, .11, LN.n1 + G + e, 1.95, -11.70, HP, '#f6f3e6', '#26323a'); add('안에 사람이 있는지 확인', '문을 닫기 전에 꼭 불러 보세요', .56, .16, 1.24, 1.62, kN, 0, ...red); add('갇혔을 때', '벽의 비상 손잡이를 당기세요', .38, .14, LN.n3 - G - e, 1.72, -11.75, -HP, ...red);
  add('LPG 용기 보관실', '화기 엄금 · 5m 안 금연', .90, .20, 4.9, 2.12, -D2 - .012, PI, ...red); add('식재료 검수구', '납품 차량은 여기에 세우세요', .90, .20, -4.75, 2.86, -D2 - .012, PI, ...navy);
  { // 휴게실 · 전처리실 쪽지
    const r = room('rest'); add('10월 근무표', ['월 수 금 하정숙 · 박 · 이', '화 목 최 · 정 · 윤', '토 청소 · 소독'], .46, .30, r.x2 - e, 1.62, -12.35, -HP, '#f6f3e6', '#26323a'); add('탈의 · 휴게', '신발은 신발장에', .36, .12, r.x1 + e, 2.02, -12.28, HP, ...navy); }
  signAtlas(B, S);
  // 주간 식단 칠판 (글은 decorKit.js cafeMenuTexture — 10월 20 ~ 24일)
  B.mesh(new THREE.PlaneGeometry(1.02, .82), new THREE.MeshStandardMaterial({ map: cafeMenuTexture(), roughness: .85 }), IX - .046, 1.62, 4.16, { ry: -HP }).name = 'cafe_menu';
  B.ready = loadShell(B, META);
  for (const k of KIT) if (RIGGED.test(k.m)) rigDoor(B, k.t, k);
  // 액자(artFrames)가 주방 · 창고 벽과 안내문 위에 걸리지 않게
  const no = (x, z, r = 1.0) => (B.g.userData.artAvoid ||= []).push({ x: B.wx(x), z: B.wz(z), y: 1.6, r });
  for (const r of ROOMS) if (r.id !== 'hall') { for (const x of [r.x1, r.x2]) for (let z = r.z1 + .5; z < r.z2; z += 1.8) no(x, z, 1.3); for (const z of [r.z1, r.z2]) for (let x = r.x1 + .5; x < r.x2; x += 1.8) no(x, z, 1.3); }
  for (const q of S) no(q.x, q.z, .6); for (const k of KIT) if (k.c && k.y + k.c[2] > 1.25) no(k.x, k.z, .85); no(IX, 4.16, 1.0);
  B.finish();
  return { B, items, doors, anchors: {} };
}
