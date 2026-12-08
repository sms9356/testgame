// 일러스트: 그림이 없던 쪽지 · 문서에 붙이는 사진 (assets/img/<값>.webp)
// 그림은 tools/art_archive.py 가 기존 원화를 재구성해 만든다 (낡은 사진 · 폴라로이드 · 날짜 각인). 문서 문장은 story.js 그대로.
// 문서 종류에 따라 CSS(uiV3.css)가 복사지 · 바랜 사진 느낌을 입힌다.
export const NOTE_ART = {
  n3: 'case/meeting',        // 교무회의록 — 10.13 새벽 1시 교무회의실
  n22: 'case/five',          // 은폐 봉인 서약서 — 다섯 구역 · 다섯 몫
  nx_slip: 'case/slip',      // 문틈의 쪽지 — 펌프실 철문 아래
  n24: 'case/night98',       // 경비 일지 — 1998.10.12 밤의 본관
  n8: 'case/tape',           // 하교 방송 원고 — 송출되지 않은 테이프
  q1b: 'case/attend',        // 고쳐 쓴 출석부
  nx_paper08: 'case/clip',   // 『서현고 소식』 스크랩
};
export const DOSSIER_ART = 'case/five';   // 진상 규명 기록부 (다섯 책임자의 증거)
