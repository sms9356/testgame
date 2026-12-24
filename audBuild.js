// 대강당 재건축 (v563) — 설계 audPlan.js, 공용 시공 hallBuild.js. 이 파일: 방 이름 · 규칙 · 좌석 줄 번호 · 전기 · 소방 표지. 상호작용은 audLife.js
import * as PLAN from './audPlan.js?v=561';
import { hallCols } from './hallKit.js?v=561';
import { buildHall, NAVY, RED, YEL, BLU, PAP } from './hallBuild.js?v=561';
const { IX, IZ, G, BG, Y, SH, LN, PANEL_AT, HYDRANT, SEATS, tierH, tierX } = PLAN, PI = Math.PI, HP = PI / 2;
export const audCols = () => hallCols(PLAN);
export const DOORN = { lobA: '객석', lobB: '객석', wait: '출연자 대기실', dim: '조광실', prop: '소품실', booth: '조정실', sto: '의자 창고', off: '관리실', wcm: '남자 화장실', wcf: '여자 화장실' };
function signs(add) {
  const e = .008, W = -IX + e, E = IX - e, h = LN.P + BG + e, f = LN.R + BG + e, r = LN.R - BG - e, n = -LN.l + G + e, s = LN.l - G - e, B = LN.bz + G + e;
  add('객석 (가)', '1 ~ 5줄은 앞쪽 문으로', .62, .17, f, Y + 2.42, -3.85, HP, ['#5a1020', '#f4e6c0']); add('객석 (나)', '음식물을 들고 들어가지 마세요', .62, .17, f, Y + 2.42, 3.85, HP, ['#5a1020', '#f4e6c0']); add('출연자 대기실', '관계자만', .44, .13, h, 2.30, -9.4, HP, NAVY); add('조 광 실', '고압 · 관계자 외 출입금지', .44, .13, h, 2.30, 9.4, HP, YEL);
  add('의자 창고', '', .36, .10, 12.7, Y + 2.26, n, 0, NAVY); add('관 리 실', '열쇠 · 대관', .36, .13, 15.2, Y + 2.28, n, 0, NAVY); add('남자 화장실', '', .36, .10, 12.9, Y + 2.26, s, PI, BLU); add('여자 화장실', '', .36, .10, 15.0, Y + 2.26, s, PI, ['#8a3a52', '#fdf2f4']); add('음향 · 조명 조정실', '방송부 · 담당 교사', .50, .13, 10.3, Y + 2.28, -B, PI, NAVY); add('소 품 실', '', .32, .10, LN.m + G + e, 2.26, 10.9, HP, NAVY);
  add('대강당 이용 안내', ['공연 10분 전까지 들어와 주세요', '객석에서 뛰지 않습니다', '비상구: 객석 앞 양쪽 두 짝 문', '마지막 사람이 불을 끕니다'], 1.0, .56, E, Y + 1.62, -4.35, -HP, NAVY); add('소화전 · 발신기', '화재 때 누르세요', .44, .10, h, 1.62, HYDRANT[0][2], HP, RED); add('소화전 · 발신기', '화재 때 누르세요', .44, .10, f, Y + 1.62, HYDRANT[1][2], HP, RED);
  add('분전반 LP-1', '전등 · 전열', .30, .09, LN.P - BG - e, 2.02, PANEL_AT['LP-1'][1], -HP, YEL); add('분전반 LP-2', '객석 · 무대', .30, .09, LN.P - BG - e, 2.02, PANEL_AT['LP-2'][1], -HP, YEL); add('조광기 사용법', ['객석등은 천천히 내립니다', '무대 조명 7.5kW 넘기지 말 것', '끝나면 주 차단기를 내립니다'], .62, .34, -8.6, 1.70, IZ - e, PI, YEL); add('P형 1급 수신기', '화재 때 울림 · 지구음향 정지 · 복구 순서로', .52, .12, LN.d + G + e, Y + .80, -9.4, HP, RED);
  add('출연자 유의 사항', ['10분 전 무대 옆 대기', '이름표는 끝나고 돌려주세요', '무대에서 뛰지 않습니다'], .66, .36, W, 1.66, -10.75 + .12, HP, PAP); add('무대 막', '손잡이로만 여닫습니다', .34, .11, LN.P - BG - e, SH + 1.62, -6.45, -HP, PAP); add('반입문', '차를 세우지 마세요', .50, .14, -17 - .012, 2.42, 11.0, -HP, YEL); add('비상구', '물건을 쌓지 마세요', .40, .12, -4.0 + 1.35, 1.62, -IZ + e, 0, PAP); add('비상구', '물건을 쌓지 마세요', .40, .12, -4.0 - 1.35, 1.62, IZ - e, PI, PAP);
  // 줄 번호: 가운데 블록 양끝 옆판
  for (let i = 0; i < SEATS.n; i++) for (const [z, ry] of [[-3.3 - .075, PI], [3.3 + .075, 0]]) add(`${i + 1}`, '', .11, .09, tierX(i) + .68, tierH(i) + .42, z, ry, ['#d8c48a', '#2a1e10']);
}
export const buildAud2 = (B, o = {}) => buildHall(B, PLAN, { ...o, doorNames: DOORN, signs });
