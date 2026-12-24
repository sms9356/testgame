// 구역별 색보정 (colorGrade.js): 바깥 밤 · 복도/교실(형광등) · 지하 · 체육관 — 색조(tint) · 채도(sat) · 대비(con, 로그 공간 18% 회색 기준)
//   fx.js(WebGL) · fxWebGPU.js(WebGPU) 가 같은 값을 쓴다. 구역이 바뀌면 1초 남짓에 걸쳐 섞인다 (갑자기 색이 바뀌지 않게)
import { inGym } from './gymPlan.js?v=562';
export const GRADES = {
  out: { tint: [.9, .97, 1.1], sat: .82, con: 1.1 },        // 달빛: 푸른 그림자 · 낮은 채도
  in: { tint: [.99, 1.02, .96], sat: .88, con: 1.12 },      // 형광등: 약한 녹색기 · 단단한 대비
  base: { tint: [1.05, .97, .86], sat: .7, con: 1.18 },     // 지하: 누런 백열 · 탁한 채도
  gym: { tint: [.97, 1.0, 1.04], sat: .84, con: 1.1 },
  none: { tint: [1, 1, 1], sat: 1, con: 1 },
};
export function areaOf({ outdoors, floor, x, z }) { return outdoors ? 'out' : floor === 4 ? 'base' : floor === 0 && x != null && inGym(x, z) ? 'gym' : 'in'; }   // 체육관은 운동장과 같은 층(0)의 건물 — 자리로 가린다
// cur 를 목표 구역 쪽으로 dt 만큼 섞는다 (제자리 수정 · 반환값 = cur)
export function blendGrade(cur, area, dt, rate = 2.5) { const g = GRADES[area] || GRADES.none, k = Math.min(1, dt * rate);
  for (let i = 0; i < 3; i++) cur.tint[i] += (g.tint[i] - cur.tint[i]) * k; cur.sat += (g.sat - cur.sat) * k; cur.con += (g.con - cur.con) * k; return cur; }
export const newGrade = (area = 'in') => { const g = GRADES[area]; return { tint: g.tint.slice(), sat: g.sat, con: g.con }; };
