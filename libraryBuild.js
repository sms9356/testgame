// 중앙학술정보관(도서관) 재건축 (v556) — 설계 libraryPlan.js → CAD → 블렌더 본체(SM_FAC_LIBRARY.glb) 를 게임에 세운다
//   · 골조 · 문 · 계단 · 충돌 = dormBuild.js buildPlan, 회로 · 스위치 · 문짝 = unionBuild.js 공용 함수. 이 파일: 간판 · 표지 · 청구기호 안내 · 서랍
//   · 좌표는 libraryPlan.js 에만 있다. 상호작용은 libraryLife.js
import * as THREE from './vendor/three.module.js';
import * as PLAN from './libraryPlan.js?v=576';
import { buildPlan, planCols, loadShell, signAtlas } from './dormBuild.js?v=576';
import { fitLights, rigDoor } from './unionBuild.js?v=576';
const { D, IX, IZ, ZW, ROOMS, room, KIT, ANCHORS, PANEL_AT, META } = PLAN, PI = Math.PI, HP = PI / 2, FH = D.FH;
export const libraryCols = () => planCols(PLAN);
export const RIGGED = /SM_FAC_(HYDD|LPND|CCAD)$/;   // 여닫는 문짝 · 목록 카드 서랍
export const KDC = ['000 총류 · 100 철학', '200 종교 · 300 사회', '400 자연 · 500 기술', '600 예술 · 700 언어', '800 문학'];   // 한국십진분류법 5열 (900 역사 = 동쪽 벽)
export const STACKS = ['학급 문집', '졸업 앨범 · 교지', '학교 신문 합본', '향토 자료', '제적 예정 도서'];

export function buildLibrary2(B, { LITE = false, exitMat } = {}) {
  const items = buildPlan(B, PLAN, { LITE, rigged: RIGGED }), W2 = D.W / 2, D2 = D.D / 2;
  fitLights(B, PLAN, 'fac:library');
  // 간판: 서쪽 현관 캐노피 · 광장 쪽(북) 난간벽 · 2층 비상구 바깥 유도등
  B.box(.06, .42, 4.4, 'ALU', -W2 - 2.54, 3.36, 0); B.box(.08, .03, 4.44, 'FRAME', -W2 - 2.54, 3.585, 0); B.sign('중앙학술정보관', 'SEORIN HIGH SCHOOL LIBRARY · 서린고등학교 도서관', 4.1, .36, -W2 - 2.575, 3.36, 0, -HP, ['#f4f2ea', '#1f3a5a']);
  B.box(5.8, .62, .06, 'ALU', 0, 7.72, -D2 - .10); B.sign('중앙학술정보관', 'CENTRAL LIBRARY', 5.6, .54, 0, 7.72, -D2 - .136, PI, ['#221a14', '#f4e8c8']);
  if (exitMat) B.mesh(new THREE.PlaneGeometry(.36, .13), exitMat, W2 + .012, FH + 2.24, .31, { ry: HP });   // 문등 옆
  // ── 표지: 방 이름표 · 이용 안내 · 청구기호 · 전기 · 소방 ──
  const S = [], INW = D.LIN + .008, add = (lvl, t, s, w, h, x, y, z, ry, bg, fg) => S.push({ t, s, w, h, x, y: lvl * FH + y, z, ry, bg, fg }), navy = ['#1f3a5a', '#f3efe0'], red = ['#a83226', '#fff4e6'], yel = ['#f0c818', '#1a1a1a'], wood = ['#5a3a22', '#f4ead2'], w = r => r.x1 + INW, e = r => r.x2 - INW, NB_ = -ZW + D.P / 2 + D.LIN + .006, NI = -ZW - D.P / 2 - INW, SI = -NI;
  for (const r of ROOMS) for (const x of r.door || []) add(r.lvl, r.name, '', r.name.length > 8 ? .44 : .36, .12, x + .71, 1.62, r.n ? NB_ : -NB_, r.n ? 0 : PI, ...navy);
  const lob = room('lob'), ofc = room('ofc'), ref = room('ref'), mf = room('mf'), free = room('free'), stk = room('stk'), mm = room('mm'), grp = room('grp');
  add(0, '도서 검색 · 목록 카드', '컴퓨터가 멈추면 카드를 찾으세요', 1.00, .20, w(lob), 1.92, 4.75, HP, ...navy); add(0, '이용 시간', ['평일 08:00 ~ 22:00', '토요일 09:00 ~ 17:00', '일요일 휴관'], .56, .34, w(lob), 1.92, 6.75, HP);
  add(0, '반 납 창 구', '연체 하루에 하루 대출 정지', .86, .20, e(lob), 2.16, 3.90, -HP, ...navy); add(0, '무인 반납함', '문 닫은 뒤에는 여기로', .44, .14, e(lob), 1.40, 5.35, -HP, ...navy);
  add(0, '층별 안내', ['2층  자유열람실 · 멀티미디어실', '      보존서고 · 그룹학습실', '1층  종합자료실 · 신문 정기간행물실', '      사서실'], .78, .46, -2.02, 1.70, NB_, 0, ...navy);
  add(0, '정 숙', '휴대전화는 진동으로', .60, .20, .2, 1.98, SI, 0, ...navy); add(0, '대출 · 반납', '학생증을 보여 주세요', .60, .18, w(ref), 2.14, 5.45, HP, ...navy);
  KDC.forEach((t, i) => { const x = .60 + i * 1.72; for (const [z, ry] of [[2.535, PI], [5.275, 0]]) add(0, t, '', .56, .13, x, 1.86, z, ry, ...wood); }); add(0, '900 역사 · 향토', '', .70, .14, e(ref), 2.12, 4.86, -HP, ...wood);
  add(0, '이번 달 잡지', '빌려 갈 수 없습니다', .60, .16, w(mf), 2.04, -6.50, HP, ...navy); add(0, '독서확대기', ['축쇄판은 사서에게 신청', '쓰고 나면 전원을 끕니다'], .56, .24, 7.30, 1.86, NI, PI); add(0, '신문 합본', '넘길 때는 두 손으로', .50, .15, 6.10, 2.585, -IZ + INW, 0, ...navy);
  add(0, '주분전반 MP', '3상 4선 380/220V', .30, .10, w(ofc), 2.02, -7.62, HP, ...yel); add(0, '분전반 LP-1', '1층', .30, .08, w(ofc) + .004, 1.94, -6.62, HP); add(0, 'P형 1급 수신기', '화재 때 울림 · 지구음향 정지 · 복구 순서로', .52, .12, w(ofc) + .004, .80, -5.90, HP, ...red); add(0, '비상 연락', ['경비실 100 · 행정실 105', '소방서 119'], .34, .22, w(ofc), 1.62, -5.20, HP);
  add(1, '분전반 LP-2', '2층', .30, .08, PANEL_AT['LP-2'][0], 2.02, NB_, 0); for (const [f, x] of PLAN.HYDRANT) add(f, '소화전 · 발신기', '화재 때 누르세요', .44, .10, x, 1.62, NB_, 0, ...red);
  add(1, '피난 안내', ['비상구: 2층 동쪽 철제 계단', '소화전 · 발신기: 복도 북쪽'], .62, .22, -2.15, 1.62, NB_, 0);
  add(1, '자유열람실', ['자리를 30분 넘게 비우지 않습니다', '마지막 사람이 불을 끕니다'], .72, .26, -4.45, 1.72, SI, 0, ...navy); add(1, '좌석 1 ~ 32', '', .50, .13, e(free), 2.14, 5.65, -HP, ...navy);
  add(1, '보존서고', '사서와 함께 들어갑니다', .40, .16, stk.door[0] - .70, 1.62, -NB_, PI, ...red); STACKS.forEach((t, i) => add(1, `${i + 1}열`, t, .42, .18, 4.45 + i * 1.38, 1.78, 2.585, PI, ...wood));
  add(1, '컴퓨터 이용', ['한 사람 50분', '음식물 반입 금지'], .44, .24, w(mm), 1.72, -3.60, HP); add(1, '예약표', ['월 3-1 · 화 2-4 · 수 3-2', '목 1-5 · 금 2-1'], .50, .24, e(grp), 1.62, -3.30, -HP);
  // 게시판: 로비 · 2층 열람실
  const N1 = [['10월 신착 도서', ['소설 12 · 과학 8', '검색대 옆 서가']], ['독후감 대회', ['10월 31일까지', '원고지 다섯 장']], ['잃어버린 물건', ['필통 1 · 목도리 1', '사서실 보관']], ['도서부 모집', '점심시간에 오세요'], ['폐관 안내', ['22시 정각에', '불을 끕니다']], ['연체 도서', '이름은 적지 않습니다']], N2 = [['자리 맡기 금지', '가방만 두지 마세요'], ['수능까지', '25일'], ['야간 열람', ['3학년 우선', '22시까지']], ['분실물', '1층 사서실'], ['책상등', '고장 나면 알려 주세요']];
  const pin = (r, q, at) => q.forEach(([t, s], i) => { const u = ((i % 3) - 1) * .40 + (i > 2 ? .05 : 0), [x, z, ry] = at(u); S.push({ t, s, w: .25, h: i % 2 ? .19 : .24, x, y: r.lvl * FH + 1.62 - Math.floor(i / 3) * .33 + (i % 3) * .015, z, ry, bg: ['#f6f3e6', '#eaf0f2', '#f5e6c4', '#e6f0df'][i % 4], fg: '#26323a' }); });
  pin(lob, N1, u => [e(lob) - .024, 2.30 + u, -HP]); pin(free, N2, u => [-2.60 + u, SI + .024, 0]);
  signAtlas(B, S);
  B.ready = loadShell(B, META);
  for (const k of KIT) if (RIGGED.test(k.m)) rigDoor(B, k.t, k);
  // 액자(artFrames)가 서가 · 설비 앞과 화장실 벽에 걸리지 않게
  const no = (x, z, l, r = 1.0) => (B.g.userData.artAvoid ||= []).push({ x: B.wx(x), z: B.wz(z), y: l * FH + 1.6, r });
  for (const id of ['ofc', 'wm1', 'ww1', 'wm2', 'ww2', 'stk']) { const r = room(id), cz = (r.z1 + r.z2) / 2; for (const x of [r.x1, r.x2]) for (const z of [r.z1 + 1, cz - 1.2, cz + 1.2, r.z2 - 1]) no(x, z, r.lvl, 1.3); for (const z of [r.z1, r.z2]) for (let x = r.x1 + .8; x < r.x2; x += 1.8) no(x, z, r.lvl, 1.3); }
  for (const k of KIT) if (k.c && k.y + k.c[2] > 1.25) no(k.x, k.z, k.f, .85);
  for (const q of S) no(q.x, q.z, q.y > FH ? 1 : 0, .6);
  B.finish();
  return { B, items, anchors: { ...ANCHORS } };
}
