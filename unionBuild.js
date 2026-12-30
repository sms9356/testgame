// 학생회관 재건축 (v555) — 설계 unionPlan.js → CAD(tools/cad/dorm_cad.py + mep_sheets.py) → 블렌더 본체(SM_FAC_UNION.glb) 를 게임에 세운다
//   · 골조 · 문 · 계단 · 충돌은 기숙사와 같은 시공 함수(dormBuild.js buildPlan). 이 파일: 분기 회로별 등기구 · 스위치 · 분전반, 소화전 · 분전반 문짝, 표지
//   · 좌표는 unionPlan.js 에만 있다. 상호작용은 unionLife.js · 매점은 야외 학우매점 하나뿐이다 (여기는 교지편집부실)
import * as THREE from './vendor/three.module.js';
import * as PLAN from './unionPlan.js?v=575';
import { buildPlan, planCols, loadShell, signAtlas, kitItem } from './dormBuild.js?v=575';
import { cloneModel } from './rebuild/models.js?v=575';
const { D, IX, IZ, ZW, ROOMS, room, ST, KIT, ANCHORS, LIGHTS, PANELS, PANEL_AT, META, HATCH } = PLAN, PI = Math.PI, HP = PI / 2, FH = D.FH;
export const unionCols = () => planCols(PLAN);
export const RIGGED = /SM_FAC_(HYDD|LPND)$/;   // 여닫는 문짝: 인스턴스로 묶지 않고 경첩 묶음으로 세운다
// 분기 회로 → 분전반 차단기 이름 (LP-1 = 1층, LP-2 = 2층)
export const brkOf = L => `LP-${L.lvl + 1} ${L.br}`;
export const elecPlan = (Z, P = PLAN, bid = 'fac:union') => ({ bid, name: P.META.name, floor: Z.floor || 0, y0: Z.y0 || 0, panels: P.PANELS.map(p => { const [x, z, ry, lvl] = P.PANEL_AT[p.id], nx = Math.sin(ry), nz = Math.cos(ry); return { id: p.id, name: p.name.replace(/ \(.*/, ''), x: Z.cx + x + nx * .1, y: lvl * FH + 1.05, z: Z.cz + z + nz * .1, nx, nz, rows: p.rows.map(r => [r[0], r[1]]) }; }) });
// 전기 설계가 있는 건물 공용: 회로별 등기구 메시 + 회로마다 스위치 + 분전반 자리
export function fitLights(B, P, bid) {
  for (const q of P.LIGHTS) { for (const [x, z, rot] of q.lamps) B.lamp(x, z, q.lvl, q.lvl * P.D.FH + (q.y || P.D.CEIL) - .036, rot, q.id); const [x, z, ry] = q.sw; B.addSwitch(x, z, ry, q.lvl, q.name + ' 형광등', { circ: q.id, brk: brkOf(q), gang: q.lamps.length > 4 ? 3 : q.lamps.length > 2 ? 2 : 1 }); }
  (B.ctx.world.elecPlans ||= []).push(elecPlan(B.Z, P, bid));
}
// 여닫는 문짝 · 서랍: 인스턴스로 묶지 않고 묶음 하나로 (이름표 t → 움직이는 묶음)
export const rigDoor = (B, key, k, at = null, model = k.m) => { const m = kitItem(B.Z, k), g = new THREE.Group(), p = new THREE.Group(); g.position.set(m.x, m.y, m.z); g.rotation.y = m.ry; if (at) p.position.set(...at); g.userData.dynamic = p.userData.dynamic = true; g.add(p); B.g.add(g); cloneModel(model).then(o => p.add(o)).catch(err => console.warn('[문짝]', err && err.message)); return (B.g.userData.rigs ||= {})[key] = p; };

export function buildUnion2(B, { LITE = false, exitMat } = {}) {
  const Z = B.Z, items = buildPlan(B, PLAN, { LITE, rigged: RIGGED }), W2 = D.W / 2, D2 = D.D / 2, L = B.L;
  // 등기구 = 회로별 메시 하나, 스위치 = 회로마다 하나
  fitLights(B, PLAN, 'fac:union');
  // 현관 간판 · 비상구 바깥 유도등
  B.box(4.4, .42, .06, 'ALU', 0, 3.36, D2 + 2.54); B.box(4.44, .03, .08, 'FRAME', 0, 3.585, D2 + 2.54); B.sign('학 생 회 관', 'STUDENT UNION · 서린고등학교 동아리연합회관', 4.1, .36, 0, 3.36, D2 + 2.575, 0, ['#f4f2ea', '#5a2a22']);
  if (exitMat) for (const [x, ry, l] of [[W2 + .012, HP, 0], [-W2 - .012, -HP, 1]]) B.mesh(new THREE.PlaneGeometry(.36, .13), exitMat, x, l * FH + 2.24, .31, { ry });   // 문등 옆
  // ── 표지: 방 이름표 · 전기 · 소방 표지 · 식당 · 동아리 · 게시물 ──
  const S = [], INW = D.LIN + .008, add = (lvl, t, s, w, h, x, y, z, ry, bg, fg) => S.push({ t, s, w, h, x, y: lvl * FH + y, z, ry, bg, fg }), navy = ['#24485a', '#f3efe0'], red = ['#a83226', '#fff4e6'], yel = ['#f0c818', '#1a1a1a'], w = r => r.x1 + INW, e = r => r.x2 - INW, NB_ = -ZW + D.P / 2 + D.LIN + .006, SB_ = -NB_, NI = -ZW - D.P / 2 - INW, SI = -NI;
  for (const r of ROOMS) for (const x of r.door || []) add(r.lvl, r.name.replace(/^동아리실 (\d) · /, '$1 · '), '', r.name.length > 8 ? .42 : .36, .12, x + (r.id === 'vid' ? -.71 : .71), 1.62, r.n ? NB_ : SB_, r.n ? 0 : PI, ...navy);
  const club = (id, t, s) => { const r = room(id); add(r.lvl, t, s, .36, .24, r.door[0] + .71 * (id === 'vid' ? -1 : 1), 1.38, NB_, 0, '#f3efe0', '#2a2a26'); };
  club('ph', '사진부 「빛그림」', ['흑백 현상 · 10월 출사', '신입 부원 모집']); club('band', '밴드부 「소리샘」', ['화 · 목 17:00 합주', '방음문을 닫아 주세요']); club('lit', '문예부 「글나래」', ['교지 원고 마감', '10월 24일']); club('vid', '영상편집실', ['사용 전 대장 기록', '음식물 반입 금지']);
  { const r = room('elec'), x = r.door[0]; add(0, '위험 · 전기', '관계자 외 출입 금지', .34, .16, x - .72, 1.62, NB_, 0, ...yel); add(0, '주분전반 MP', '3상 4선 380/220V', .30, .10, w(r), 2.02, -5.30, HP, ...yel); add(0, '분전반 LP-1', '1층', .30, .08, w(r) + .004, 1.94, -4.38, HP); add(0, 'P형 1급 수신기', '화재 때 울림 · 지구음향 정지 · 복구 순서로', .52, .12, w(r) + .004, .80, -3.70, HP, ...red); add(0, '비상 연락', ['경비실 100 · 행정실 105', '소방서 119'], .34, .22, e(r), 1.62, -3.30, -HP); }
  add(1, '분전반 LP-2', '2층', .30, .08, PANEL_AT['LP-2'][0], 2.02, NB_, 0); for (const [f, x] of PLAN.HYDRANT) add(f, '소화전 · 발신기', '화재 때 누르세요', .44, .10, x, 1.62, NB_, 0, ...red);
  { const r = room('dine'); add(0, '이번 주 식단 (10월 3주)', ['월 김치볶음밥 · 화 카레라이스', '수 짜장밥 · 목 비빔밥 · 금 떡볶이', '토 휴무'], 1.30, .62, w(r), 1.62, 5.65, HP, '#24382e', '#f2ecd8'); add(0, '퇴 식 구', '식판 · 수저 분리해서 반납', .80, .20, 5.85, 1.62, SI, 0, ...navy); add(0, '배 식 대', '', .44, .14, e(r), 1.90, 2.80, -HP, ...navy); add(0, '가스 밸브 확인', '쓰고 나면 반드시 잠급니다', .36, .13, e(r) - .005, 1.55, 4.78, -HP, ...red); add(0, '식 권', '점심 1장 · 12:10 ~ 13:00', .60, .18, w(r), 2.12, 3.80, HP, ...navy); }
  { const r = room('lob'); add(0, '식 권 판 매', '점심시간에만 엽니다', .70, .18, e(r), 2.12, 3.80, -HP, ...navy); add(0, '층별 안내', ['2층  소극장 · 회의실 · 문예부', '      밴드부 · 영상편집실 · 휴게공간', '1층  학생회실 · 학생식당 · 사진부', '      교지편집부실 · 전기소방관리실'], .72, .46, w(r), 1.70, 3.72, HP, ...navy); }
  add(0, '피난 안내', ['비상구: 1층 동쪽 · 2층 서쪽 철제 계단', '소화전 · 발신기: 복도 북쪽 가운데'], .62, .22, -1.95 - .55, 1.62, NB_, 0); add(1, '피난 안내', ['비상구: 2층 서쪽 철제 계단', '소화전 · 발신기: 복도 북쪽 가운데'], .62, .22, -1.95 - .20, 1.62, NB_, 0);
  { const r = room('hall'); add(1, '소 극 장', ['정원 40명 · 공연 중 문을 닫습니다', '사용 신청은 학생회실'], .62, .24, e(r), 1.70, 2.35, -HP, ...navy); const c = room('conf'); add(1, '회의실 이용', ['학생회 · 동아리 대표자 회의 매주 수', '끝나면 불을 꺼 주세요'], .56, .24, e(c), 1.62, 3.60, -HP); const b = room('band'); add(1, '합주 시간표', ['화 17:00 · 목 17:00', '서린제 전주 매일 17:00'], .42, .24, e(b), 1.62, -2.90, -HP); const p = room('ph'); add(0, '암실 사용 중', '문 열지 마세요', .40, .16, e(p), 1.72, -4.90, -HP, ...red); add(0, '약품 순서', ['현상 90초 · 정지 30초', '정착 5분 · 수세 10분'], .38, .24, 8.41, 1.62, -IZ + INW, 0); }
  // 게시판 (로비 · 2층 휴게공간)
  const N1 = [['서린제 15~17일', ['무기한 연기', '— 교감']], ['기념방송 리허설', ['10월 12일 일요일', '대강당 19시']], ['분실물', ['학생회실 보관', '우산 3 · 체육복 1']], ['동아리 등록', ['2학기 마감', '10월 24일']], ['교지 원고', ['시 · 수필 · 만화', '편집부실로']], ['식권 분실', '재발급 안 됩니다']], N2 = [['밴드부 공연', ['10월 17일 16시', '소극장']], ['헌책 나눔', '문예부로 가져오세요'], ['사진전', ['「빛그림」 정기전', '1층 로비']], ['학생회 회의록', '열람은 학생회실'], ['청소 당번', ['1층 2학년', '2층 1학년']]];
  const pin = (r, q, x, ry, z0) => q.forEach(([t, s], i) => S.push({ t, s, w: .25, h: i % 2 ? .19 : .24, x, y: r.lvl * FH + 1.62 - Math.floor(i / 3) * .33 + (i % 3) * .015, z: z0 + ((i % 3) - 1) * .40 + (i > 2 ? .05 : 0), ry, bg: ['#f6f3e6', '#eaf0f2', '#f5e6c4', '#e6f0df'][i % 4], fg: '#26323a' }));
  pin(room('lob'), N1, e(room('lob')) - .024, -HP, 2.15); pin(room('lng'), N2, e(room('lng')) - .024, -HP, 4.60);
  signAtlas(B, S);
  B.ready = loadShell(B, META);
  // ── 여닫는 문짝: 소화전함 2 · 층 분전반 2 · 학생회 보관함(기존 조사 union_locker) ──
  for (const k of KIT) if (RIGGED.test(k.m)) rigDoor(B, k.t, k);
  const lk = rigDoor(B, 'locker', KIT.find(k => /_DLKO$/.test(k.m)), [-.20, 0, .233], 'fac/SM_FAC_DLKD');
  // 소극장 무대 앞 단차 표시 (야광 테이프)
  B.box(.03, .004, 4.9, 'WHITE', -8.23, FH + .402, 4.04);
  // 액자(artFrames)가 전기실 · 창고 · 화장실 · 암실 벽에 걸리지 않게
  for (const id of ['elec', 'stor', 'wm1', 'ww1', 'ph', 'wm2', 'ww2']) { const r = room(id), cz = (r.z1 + r.z2) / 2; for (const [x, z] of [[r.x1, r.z1 + 1.5], [r.x1, cz], [r.x1, r.z2 - 1], [r.x2, r.z1 + 1.5], [r.x2, cz], [r.x2, r.z2 - 1], [r.cx, r.z1], [r.cx, r.z2]]) (B.g.userData.artAvoid ||= []).push({ x: B.wx(x), z: B.wz(z), y: r.lvl * FH + 1.6, r: 1.1 }); }
  B.finish();
  return { B, items, anchors: { ...ANCHORS, union_locker: [...ANCHORS.union_locker, { anim: { type: 'hinge', doorPiv: lk, openAngle: -1.75, t: 0, active: false } }] } };
}
