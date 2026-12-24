// 수영장 재건축 (v562) — 설계 poolPlan.js, 공용 시공 hallBuild.js. 이 파일: 방 이름 · 규칙 · 수심 · 전기 · 소방 표지. 물은 poolWater.js, 상호작용은 poolLife.js
import * as PLAN from './poolPlan.js?v=562';
import { hallCols } from './hallKit.js?v=562';
import { buildHall, NAVY, RED, YEL, GRN, BLU, PAP } from './hallBuild.js?v=562';
const { IX, IZ, G, BG, LN, Y, PANEL_AT, HYDRANT, BASIN } = PLAN, PI = Math.PI, HP = PI / 2;
export const poolCols2 = () => hallCols(PLAN);
export const DOORN = { mech: '기계실', staffHall: '안전요원실', men: '남자 탈의실', women: '여자 탈의실', gear: '비품실', warm: '온기실' };
function signs(add) {   // add(제목, 줄, 폭, 높이, x, y, z, ry, 색)
  const e = .008, hs = LN.S - BG - e, fs = LN.S + BG + e, lw = LN.b + G + e, le = LN.c - G - e, wf = LN.w + G + e, W = -IX + e, E = IX - e, N = -IZ + e, S = IZ - e, y = h => Y + h;
  add('남자 탈의실', '신발을 벗고 들어가세요', .44, .14, lw, y(2.28), 16.4, HP, BLU); add('여자 탈의실', '신발을 벗고 들어가세요', .44, .14, le, y(2.28), 16.4, -HP, ['#8a3a52', '#fdf2f4']); add('남자 탈의실 · 샤워실', '', .60, .11, -3.4, y(2.55), hs, PI, BLU); add('여자 탈의실 · 샤워실', '', .60, .11, 6.6, y(2.55), hs, PI, ['#8a3a52', '#fdf2f4']);
  add('안전요원실', '', .36, .10, 11.0, y(2.26), hs, PI, NAVY); add('기계실', '관계자 외 출입 금지', .44, .14, -10.7, y(2.28), hs, PI, RED); add('비품실', '', .36, .10, wf, y(2.26), -16.4, HP, NAVY); add('온기실', '10분 넘게 있지 마세요', .44, .14, wf, y(2.28), -12.4, HP, NAVY);
  add('수영장 이용 규칙', ['들어가기 전에 씻고 준비 운동', '뛰지 않기 · 밀지 않기', '혼자 들어가지 않기', '안전요원이 없으면 문을 잠급니다'], 1.20, .66, .9, y(1.95) - .05, fs, 0, NAVY); add('미끄럼 주의', '뛰지 마세요', .50, .16, IX - e, y(1.78), 1.9 - 3.2, -HP, YEL); add('미끄럼 주의', '뛰지 마세요', .50, .16, W, y(1.78), 2.2, HP, YEL);
  add('얕은 곳 0.98 m', '', .50, .13, 1.8, y(.115), BASIN.z2 + .72, PI, BLU); add('깊은 곳 1.16 m', '다이빙 금지', .60, .20, 4.6, y(1.72), N, 0, BLU); add('10월 이용 시간표', ['월 · 수 1학년 체육 5 · 6교시', '화 · 목 수영부 17:00 ~ 19:00', '금 여과기 청소', '주말 열지 않음'], .80, .50, 3.1, y(1.95), fs, 0, PAP);
  add('관람석', '', .50, .14, E, y(1.78), -7.6, -HP, NAVY); add('관람석', '', .50, .14, W, y(1.78), -7.5, HP, NAVY); add('소화전 · 발신기', '화재 때 누르세요', .44, .10, HYDRANT[0][1], y(1.62), hs, PI, RED); add('소화전 · 발신기', '화재 때 누르세요', .44, .10, E, y(1.62), HYDRANT[1][2], -HP, RED); add('피난 안내', ['비상구: 동쪽 · 북쪽 두 짝 문', '탈의실 쪽으로 돌아가지 마세요'], .72, .24, E, y(1.72), 8.35, -HP, PAP);
  add('분전반 LP-1', '전등 · 전열', .30, .09, PANEL_AT['LP-1'][0], 2.02, S, PI, YEL); add('분전반 PP-1', '여과 펌프 · 온기실', .30, .09, PANEL_AT['LP-2'][0], 2.02, S, PI, YEL); add('P형 1급 수신기', '화재 때 울림 · 지구음향 정지 · 복구 순서로', .52, .12, E, y(.82), 13.65, -HP, RED); add('비상 연락', ['경비실 100 · 보건실 108', '소방서 119'], .34, .22, 11.3, y(1.85), LN.S + BG + e, 0, PAP);
  add('여과기 운전', ['역세 먼저, 여과 나중', '압력이 붉은 칸이면 멈춤', '약품은 두 사람이 옮깁니다'], .60, .34, W, 2.55, 14.75, HP, PAP); add('공동구', '본관 지하 펌프실 연결 · 관계자 외 열지 마세요', .62, .13, LN.a - G - e, 2.35, 13.55, -HP, RED); add('배수 밸브', '안전요원 확인 뒤 여세요', .40, .12, -8.9, 1.72, fs, 0, RED); add('반입문', '차를 세우지 마세요', .50, .14, -9.0 + 1.5, 2.42, 19 + .012, 0, YEL);
}
export const buildPool2 = (B, o = {}) => buildHall(B, PLAN, { ...o, doorNames: DOORN, signs });
