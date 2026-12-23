// 재건축 본관 (2008년 한국 공립 고등학교 표준 설계 기준)
//   남향 교실 + 북측 편복도, 철근콘크리트 라멘조(기둥 9m 간격), 층고 3.6m · 반자높이 2.7m
//   교실 9.0m × 7.5m, 복도 폭 2.7m, 양 끝 U자 계단실(6m × 9m), 중앙 화장실 · 세면대 코어
//   전기(분전반 · 2등용 형광등 · 콘센트 · 스위치) · 소방(소화전함 · 소화기 · 감지기 · 유도등 · 방화문) · 수도(세면대 · 배관)
import * as THREE from '../vendor/three.module.js';
import { mergeGeometries } from '../vendor/addons/utils/BufferGeometryUtils.js';
import { makeFlag } from '../tex.js?v=559';
import * as PT from './periodTex.js?v=559';
import { collectRefs, dedupeMaterials, batchStaticChildren } from './staticBatch.js?v=559';
import { splitStoreys } from '../interiorCull.js?v=559';
import { classInfo, weekDuty, cleaningRota, shortSubj, DAYS, PERIOD_TIME } from './classData.js?v=559';
import { createDecorSet, placeFloor1, placeBag, textGeometry, textMaterials, decorEnabled } from '../seorinDecorExpansion.js?v=559';   // 생활 소품 시범 10종 (본관 1층)
import { whenIdle } from '../idleTasks.js?v=559';
import { wearMaterial, boxUV } from '../decorKit.js?v=559';   // 잡동사니 소품 닳음 텍스처 + 상자 투영 UV
// 교실 앞면 꾸밈 공용 (반 이름 · 텍스처 캐시)
let flagTex = null; const decorTex = new Map();
// 2008년 10월 복도 게시물 (현재 시점 — 2008 사건 증거물과 구분)
const NOTICES = [
  { t: '가 정 통 신 문', s: '제2008-87호', b: ['10월 10일(금) 개교 40주년', '기념 방송 및 야간 자율학습', '실시 안내', '', '학부모님께서는 자녀의 귀가', '시간을 확인해 주시기 바랍니다.'], c: '#f2ead2', h: '#1a1a1a' },
  { t: '10월 급식 식단표', s: '서린고등학교 영양실', b: ['13(월) 쌀밥 · 미역국 · 제육볶음', '14(화) 카레라이스 · 깍두기', '15(수) 비빔밥 · 계란국', '16(목) 짜장면 · 단무지', '17(금) 김치볶음밥 · 어묵국'], c: '#fff8e0', h: '#2a5a2a' },
  { t: '제41회 학예제', s: '2008. 10. 15 ~ 10. 17', b: ['합창 · 연극 · 밴드 공연', '사진부 전시 (본관 4층)', '방송부 UCC 상영회', '', '많은 참여 바랍니다'], c: '#e8f0ff', h: '#1a3a8a' },
  { t: '면학 분위기 조성', s: '학생부', b: ['복도에서 뛰지 맙시다', '바른 언어를 사용합시다', '쓰레기는 분리수거', '실내화 착용 철저', '', '— 선도부 —'], c: '#f4f0e0', h: '#8a1a1a' },
  { t: '수능 D-34', s: '2009학년도 대학수학능력시험', b: ['11월 13일(목)', '', '"오늘 흘린 땀방울이', '내일의 웃음이 된다"', '', '3학년부'], c: '#fff0f0', h: '#a01818', g3: true },   // 3학년 층에만 (다른 층은 끝의 대체 게시물)
  { t: '방과후학교 안내', s: '2008학년도 2학기', b: ['수능 대비 언어 · 수리 · 외국어', '논술 특강 (3학년)', '컴퓨터 자격증 (1·2학년)', '월~목 16:30 ~ 18:10', '', '— 방과후학교 담당 —'], c: '#eaf3ff', h: '#1a4a9a' },
  { t: '학교폭력 STOP!', s: '학교폭력 예방 주간', b: ['친구는 지켜 주는 것', '보고도 모른 척하면', '방관자입니다', '', '신고 · 상담', '학생부 · 상담실'], c: '#fff6e8', h: '#c02020' },
  { t: '야간 자율학습 안내', s: '교무부', b: ['1·2학년 21:00 까지', '3학년 22:00 까지', '', '22시 이후 교내 잔류 금지', '본관 출입문 22:30 자동 잠금', '— 당직 교사 확인 —'], c: '#eef4ea', h: '#2a2a2a' },
  { t: '10월 학력평가', s: '1 · 2학년 전국연합', b: ['10월 14일(화) 1 ~ 4교시', '', '언어 · 수리 · 외국어', '사회 / 과학 탐구', '', '— 교무부 —'], c: '#eef6ea', h: '#2a6a2a' },   // 1 · 2학년 층 대체 게시물
  { t: '동아리 활동 안내', s: '창의적 재량 활동', b: ['매주 금요일 6 · 7교시', '밴드부 · 사진부 · 방송부', '미술부 · 문예부 · 봉사부', '', '학예제 발표 준비 중', '— 학생부 —'], c: '#f3eefa', h: '#5a3a8a' },
];
function drawNotice(g, W, H, n) {
  g.fillStyle = n.c; g.fillRect(0, 0, W, H);
  const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, 'rgba(160,130,60,.18)'); gr.addColorStop(1, 'rgba(120,90,40,.05)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);   // 누렇게 바램
  g.fillStyle = n.h; g.textAlign = 'center'; g.font = 'bold 26px serif'; g.fillText(n.t, W / 2, 46); g.font = '13px serif'; g.fillStyle = '#555'; g.fillText(n.s, W / 2, 68);
  g.strokeStyle = n.h; g.lineWidth = 2; g.beginPath(); g.moveTo(24, 80); g.lineTo(W - 24, 80); g.stroke();
  g.fillStyle = '#222'; g.font = '16px sans-serif'; g.textAlign = 'left'; n.b.forEach((l, i) => g.fillText(l, 22, 112 + i * 28));
  g.fillStyle = '#c02020'; g.beginPath(); g.arc(W / 2, 10, 6, 0, 7); g.fill();   // 압정
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(90,70,40,${Math.random() * .08})`; g.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
}

// 책상 위 낙서 · 칼자국: 연필 · 볼펜 글씨 + 긁힌 선 (투명 판, 책상 윗면에 붙인다). 6가지를 돌려 쓴다 (재질 공유)
const GRAF = ['싸이월드 일촌 신청 ㄱㄱ', '졸면 죽는다', '수학 시험 망함 ㅠ', '서린고 3-2 화이팅', '떠든 사람: 김민수', '시험범위 p.41~78'], grafMat = [];
export function grafMaterial(k) { if (grafMat[k]) return grafMat[k]; const c = document.createElement('canvas'); c.width = 256; c.height = 176; const g = c.getContext('2d');
  const pen = k % 3 === 0 ? 'rgba(40,60,140,.75)' : k % 3 === 1 ? 'rgba(60,60,60,.7)' : 'rgba(120,30,30,.65)';
  g.save(); g.translate(128, 88); g.rotate((k % 2 ? -1 : 1) * .12); g.fillStyle = pen; g.font = `${k % 2 ? 'bold ' : ''}26px "Nanum Pen Script","Gaegu",cursive,sans-serif`; g.textAlign = 'center'; g.fillText(GRAF[k], 0, 0); g.restore();
  g.strokeStyle = 'rgba(70,45,20,.55)'; g.lineWidth = 1.2; for (let i = 0; i < 7; i++) { const x = Math.random() * 256, y = Math.random() * 176; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - .5) * 90, y + (Math.random() - .5) * 20); g.stroke(); }   // 칼 · 컴퍼스 긁힘
  if (k === 0) { g.strokeStyle = pen; g.lineWidth = 2; g.beginPath(); g.ellipse(128, 84, 100, 34, -.12, 0, 7); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (grafMat[k] = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); }
let grafN = 0;
// 9차 액자 · 서류 · 게시판 종이 아틀라스 (4×4 칸 · 칸 256²) — 내려받는 이미지 없이 캔버스로. 칸 순서는 deco09() 주석 참고
function decoAtlas09() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d'); let s = 97;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647, C = 256;
  const cell = (i, f) => { g.save(); g.translate((i % 4) * C, (i >> 2) * C); g.beginPath(); g.rect(0, 0, C, C); g.clip(); f(); g.restore(); };
  const people = (y, n, sc, rows) => { for (let q = 0; q < rows; q++) for (let k = 0; k < n; k++) { const x = 18 + (k + .5) * (220 / n) + (q % 2) * 6, yy = y + q * 34 * sc;
    g.fillStyle = ['#1c2433', '#24283a', '#2b2b2b'][(k + q) % 3]; g.beginPath(); g.ellipse(x, yy + 26 * sc, 11 * sc, 16 * sc, 0, Math.PI, 0); g.fill(); g.fillRect(x - 11 * sc, yy + 26 * sc, 22 * sc, 14 * sc);
    g.fillStyle = '#f2f0ea'; g.fillRect(x - 2.5 * sc, yy + 12 * sc, 5 * sc, 10 * sc); g.fillStyle = `rgb(${205 + r() * 25 | 0},${170 + r() * 20 | 0},${140 + r() * 15 | 0})`; g.beginPath(); g.arc(x, yy + 6 * sc, 7 * sc, 0, 7); g.fill();
    g.fillStyle = '#141414'; g.beginPath(); g.arc(x, yy + 3.5 * sc, 7.2 * sc, Math.PI, 0); g.fill(); } };
  const sepia = () => { const gr = g.createRadialGradient(128, 128, 40, 128, 128, 190); gr.addColorStop(0, 'rgba(255,240,200,0)'); gr.addColorStop(1, 'rgba(90,60,20,.35)'); g.fillStyle = gr; g.fillRect(0, 0, C, C); };
  // 서류 칸: A4 세로(0.7) 판에 잘려 쓰이므로 가운데 x 44 ~ 212 안에만 그린다
  const doc = (title, lines, stamp, bg = '#f7f5ee', hc = '#111') => { g.fillStyle = bg; g.fillRect(0, 0, C, C); g.fillStyle = hc; g.textAlign = 'center'; g.font = 'bold 19px serif'; g.fillText(title, 128, 36); g.fillRect(56, 46, 144, 2);
    g.textAlign = 'left'; g.font = '11px sans-serif'; lines.forEach((l, i) => { g.fillStyle = '#222'; g.fillText(l, 48, 72 + i * 18); });
    for (let i = lines.length; i < 10; i++) { g.fillStyle = 'rgba(40,40,40,.5)'; g.fillRect(48, 67 + i * 18, 60 + r() * 100, 3); }
    if (stamp) { g.strokeStyle = 'rgba(200,30,30,.8)'; g.lineWidth = 3; g.strokeRect(166, 206, 36, 36); g.fillStyle = 'rgba(200,30,30,.8)'; g.font = 'bold 12px serif'; g.textAlign = 'center'; g.fillText('서린', 184, 222); g.fillText('고장', 184, 237); } };
  cell(0, () => { g.fillStyle = '#9aa3a0'; g.fillRect(0, 0, C, C); g.fillStyle = '#c9c2b0'; g.fillRect(0, 150, C, 106); people(70, 7, 1, 3); g.fillStyle = '#fff'; g.font = 'bold 15px serif'; g.textAlign = 'center'; g.fillText('제23회 졸업 기념 2007. 2.', 128, 30); sepia(); });
  cell(1, () => { const gr = g.createLinearGradient(0, 0, 0, C); gr.addColorStop(0, '#9cc0d8'); gr.addColorStop(.55, '#e6e0c8'); gr.addColorStop(.56, '#5f7a48'); gr.addColorStop(1, '#3d5230'); g.fillStyle = gr; g.fillRect(0, 0, C, C);
    [['#6c7d88', 60, 70], ['#56677a', 170, 90], ['#4a5a50', 100, 110]].forEach(([col, x, h]) => { g.fillStyle = col; g.beginPath(); g.moveTo(x - 120, 142); g.lineTo(x, 142 - h); g.lineTo(x + 120, 142); g.fill(); }); sepia(); });
  cell(2, () => { g.fillStyle = '#a8c4da'; g.fillRect(0, 0, C, 150); g.fillStyle = '#7a9a58'; g.fillRect(0, 150, C, 106); g.fillStyle = '#e8e0cc'; g.fillRect(28, 70, 200, 84); g.fillStyle = '#3f6a50'; for (let k = 0; k < 4; k++) g.fillRect(28, 86 + k * 18, 200, 3);
    g.fillStyle = '#4d6a80'; for (let q = 0; q < 4; q++) for (let k = 0; k < 10; k++) g.fillRect(34 + k * 19.5, 74 + q * 18, 12, 9); g.fillStyle = '#b8b0a0'; g.fillRect(0, 178, C, 20); g.fillStyle = '#222'; g.font = 'bold 14px serif'; g.textAlign = 'center'; g.fillText('서린고등학교 전경 (1996)', 128, 232); sepia(); });
  cell(3, () => { g.fillStyle = '#fbf7e8'; g.fillRect(0, 0, C, C); g.strokeStyle = '#b48a2a'; g.lineWidth = 8; g.strokeRect(10, 10, 236, 236); g.lineWidth = 2; g.strokeRect(20, 20, 216, 216); g.fillStyle = '#111'; g.textAlign = 'center'; g.font = 'bold 34px serif'; g.fillText('감 사 패', 128, 70);
    g.font = '14px serif'; ['위 학교는 지역 사회 발전과', '청소년 육성에 이바지한 바', '크므로 이 패를 드립니다.'].forEach((l, i) => g.fillText(l, 128, 112 + i * 22)); g.font = 'bold 15px serif'; g.fillText('2005년 5월 15일', 128, 196); g.fillText('서린시 교육장', 128, 218); });
  cell(4, () => doc('교직원 회의 자료', ['일시: 2008. 10. 13.(월) 16:40', '장소: 2층 회의실', '1. 학예제 준비 상황 점검', '2. 2학기 중간고사 결과 분석', '3. 야간 자율학습 감독 배정'], false));
  cell(5, () => doc('기 안 문', ['문서번호: 서린고-2731', '시행일자: 2008. 10. 10.', '제목: 가을 체육대회 운영 계획', '', '1. 관련: 학사 일정 (10. 24.)'], true));
  cell(6, () => { g.fillStyle = '#f9f9f6'; g.fillRect(0, 0, C, C); g.translate(128, 0); g.scale(2 / 3, 1); g.translate(-128, 0);   // 3:2 판에 붙이므로 가로로 미리 줄여 그린다
    const fx = 128, fy = 128; g.save(); g.translate(fx, fy); g.rotate(Math.atan2(2, 3));
    g.fillStyle = '#cd2e3a'; g.beginPath(); g.arc(0, 0, 40, Math.PI, 0); g.fill(); g.fillStyle = '#0047a0'; g.beginPath(); g.arc(0, 0, 40, 0, Math.PI); g.fill();
    g.fillStyle = '#cd2e3a'; g.beginPath(); g.arc(-20, 0, 20, 0, 7); g.fill(); g.fillStyle = '#0047a0'; g.beginPath(); g.arc(20, 0, 20, 0, 7); g.fill(); g.restore();
    g.fillStyle = '#111'; const bars = (ang, pat) => { g.save(); g.translate(fx, fy); g.rotate(ang); for (let i = 0; i < 3; i++) { const y = -12 + i * 12; if (pat[i]) g.fillRect(62, y - 4, 40, 8); else { g.fillRect(62, y - 4, 18, 8); g.fillRect(84, y - 4, 18, 8); } } g.restore(); };
    bars(-Math.atan2(2, 3) - Math.PI, [1, 1, 1]); bars(Math.atan2(2, 3), [0, 0, 0]); bars(-Math.atan2(2, 3), [1, 0, 1]); bars(Math.PI + Math.atan2(2, 3), [0, 1, 0]); });
  cell(7, () => doc('교원 연수 계획', ['대상: 전 교직원', '기간: 2008. 11. 3.~11. 7.', '내용: NEIS 성적 처리', '      생활지도 사례 연구'], false));
  cell(8, () => doc('가정통신문', ['학부모님께', '2학기 학부모 상담 주간', '10. 20.(월) ~ 10. 24.(금)', '회신서 제출: 담임 선생님'], true, '#f4f1e2'));
  cell(9, () => { doc('10월 급식 식단', [], false, '#fbf7ea', '#2a6a2a'); g.strokeStyle = '#7a9a7a'; g.lineWidth = 1; for (let i = 0; i <= 5; i++) { g.beginPath(); g.moveTo(48, 60 + i * 34); g.lineTo(208, 60 + i * 34); g.stroke(); } for (let i = 0; i <= 5; i++) { g.beginPath(); g.moveTo(48 + i * 32, 60); g.lineTo(48 + i * 32, 230); g.stroke(); }
    g.fillStyle = '#333'; g.font = '9px sans-serif'; for (let q = 0; q < 5; q++) for (let k = 0; k < 5; k++) g.fillText(['밥', '국', '김치', '전', '우유'][(q + k) % 5], 51 + k * 32, 76 + q * 34); });
  cell(10, () => { doc('2학기 시간표', [], false, '#eef3fa', '#1a3a7a'); g.fillStyle = '#c8d6ea'; for (let q = 0; q < 7; q++) for (let k = 0; k < 5; k++) if ((q + k) % 2) g.fillRect(50 + k * 32, 60 + q * 24, 30, 22);
    g.fillStyle = '#222'; g.font = '10px sans-serif'; const sb = ['국어', '수학', '영어', '과학', '사회', '체육', '음악', '한문']; for (let q = 0; q < 7; q++) for (let k = 0; k < 5; k++) g.fillText(sb[(q * 3 + k * 5) % 8], 54 + k * 32, 75 + q * 24); });
  cell(11, () => { doc('수학 I 학습지 (12)', ['1. 다음 행렬의 역행렬을 구하시오.', '', '2. 등비수열의 합 S_n 을 구하시오.'], false, '#fdfdf8'); g.strokeStyle = 'rgba(30,60,160,.7)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(80, 132, 26, 12, -.1, 0, 7); g.stroke(); g.fillStyle = '#c02020'; g.font = 'bold 26px serif'; g.fillText('✓', 176, 196); });
  cell(12, () => { g.fillStyle = '#fff8c8'; g.fillRect(0, 0, C, C); g.fillStyle = '#222'; g.textAlign = 'center'; g.font = 'bold 24px "Nanum Pen Script",cursive,sans-serif'; ['분실물 찾아가세요', 'MP3 (흰색) · 체육복', '— 학생부 앞 —'].forEach((l, i) => g.fillText(l, 128, 80 + i * 44)); });
  cell(13, () => doc('사진부 신입 부원 모집', ['필름 카메라 · 디카 환영', '암실 실습 (매주 금)', '학예제 사진전 준비', '문의: 2학년 3반'], false, '#eef0f8', '#3a2a7a'));
  cell(14, () => { g.fillStyle = '#e9efe6'; g.fillRect(0, 0, C, C); g.fillStyle = '#2a5a2a'; g.font = 'bold 30px serif'; g.textAlign = 'center'; g.fillText('독서 감상문', 128, 60); g.fillText('대회', 128, 96); g.fillStyle = '#333'; g.font = '13px sans-serif'; ['10. 31.(금) 까지', '도서실 제출', '우수작 시상'].forEach((l, i) => g.fillText(l, 128, 140 + i * 22)); });
  cell(15, () => doc('학급 회의록', ['일시: 10. 10.(금) 6교시', '안건: 학예제 반 부스', '결정: 추억의 오락실', '서기: ○○○'], false, '#fbfaf3'));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// 교실 뒷벽 게시물 (2008년 10월, 투명 판 한 장 · 반마다 청소 당번표 명단이 다르다): 10월 급식 식단표 · 청소 당번표 · 수능 D-day (2009학년도 수능 11.13)
const backBoardDraw = info => (g, w, h) => { g.clearRect(0, 0, w, h);
  const paper = (x, y, pw, ph, rot, bg, title, tc, lines, fs = 17) => { g.save(); g.translate(x + pw / 2, y + ph / 2); g.rotate(rot); g.translate(-pw / 2, -ph / 2);
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(4, 5, pw, ph); g.fillStyle = bg; g.fillRect(0, 0, pw, ph); g.fillStyle = tc; g.font = 'bold 24px sans-serif'; g.textAlign = 'center'; g.fillText(title, pw / 2, 32);
    g.textAlign = 'left'; g.fillStyle = '#222'; g.font = `${fs}px sans-serif`; lines.forEach((t, i) => g.fillText(t, 14, 62 + i * (fs + 7)));
    g.fillStyle = '#c82020'; g.beginPath(); g.arc(pw / 2, 8, 6, 0, 7); g.fill(); g.restore(); };
  paper(16, 18, 330, 320, -.015, '#fbf6e2', '10월 급식 식단표', '#2a5a2a', ['6(월) 쌀밥 · 된장국 · 불고기', '7(화) 잡곡밥 · 김치찌개 · 계란말이', '8(수) 카레라이스 · 깍두기 · 요구르트', '9(목) 짜장덮밥 · 단무지 · 귤', '10(금) 비빔밥 · 미역국 · 떡', '13(월) 쌀밥 · 육개장 · 제육볶음', '14(화) 김치볶음밥 · 어묵국', '15(수) 스파게티 · 마늘빵 · 우유', '— 영양사 —'], 16);
  if (info) { const rota = cleaningRota(info); g.save(); g.translate(522, 186); g.rotate(.02); g.translate(-160, -160);   // 청소 당번표: 구역 · 번호 · 이름 (반마다 다르다)
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(4, 5, 320, 320); g.fillStyle = '#eef4fb'; g.fillRect(0, 0, 320, 320); g.textAlign = 'center'; g.fillStyle = '#1a3a7a'; g.font = 'bold 23px sans-serif'; g.fillText(`${info.grade}-${info.cls} 청소 당번표`, 160, 30);
    g.textAlign = 'left'; rota.forEach(([a, st], i) => { const y = 56 + i * 41; g.fillStyle = '#1a3a7a'; g.font = 'bold 14px sans-serif'; g.fillText(`■ ${a}  (${st[0].no}~${st[st.length - 1].no}번)`, 10, y);
      g.fillStyle = '#222'; g.font = '13px sans-serif'; g.fillText(st.map(q => q.name).join(' '), 14, y + 18, 300); });
    g.fillStyle = '#555'; g.font = '12px sans-serif'; g.fillText(`※ 매주 월요일 교대 · 담임 ${info.homeroom}`, 10, 312); g.fillStyle = '#c82020'; g.beginPath(); g.arc(160, 8, 6, 0, 7); g.fill(); g.restore(); }
  const gr = info ? info.grade : 3;
  g.save(); g.translate(690, 40); g.rotate(-.01); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(4, 5, 250, 270); g.fillStyle = gr === 3 ? '#fff' : '#f7f3e4'; g.fillRect(0, 0, 250, 270);
  if (gr === 3) {   // 수능 D-day 는 3학년 교실에만 (1 · 2학년 교실에 붙어 있으면 어색하다)
    g.fillStyle = '#b01818'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.fillText('2009학년도 수능', 125, 46); g.font = 'bold 96px sans-serif'; g.fillText('D-34', 125, 160);
    g.fillStyle = '#222'; g.font = '18px sans-serif'; g.fillText('2008. 11. 13 (목)', 125, 200); g.fillText('지금 자면 꿈을 꾸지만', 125, 232); g.fillText('지금 공부하면 꿈을 이룬다', 125, 256);
  } else { const [t, c, L] = gr === 2 ? ['수학여행 안내', '#1a5a8a', ['2학년 · 2박 3일', '10. 28 (화) ~ 30 (목)', '경주 · 부산', '', '참가 동의서 제출', '10. 17 (금) 까지']] : ['10월 학력평가', '#2a6a2a', ['전국연합 학력평가', '10. 14 (화) 1~4교시', '', '언어 · 수리 · 외국어', '사회 / 과학 탐구', '사인펜 · 수정테이프']];
    g.fillStyle = c; g.fillRect(0, 0, 250, 58); g.fillStyle = '#fff'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.fillText(t, 125, 40);
    g.fillStyle = '#222'; g.font = '19px sans-serif'; L.forEach((l, i) => g.fillText(l, 125, 96 + i * 28)); }
  g.fillStyle = 'rgba(150,120,60,.10)'; g.fillRect(0, 0, 250, 270);   // 형광등 · 햇빛에 살짝 바램
  g.restore(); };
// 교훈 (전교 같음 — 교실 · 복도 · 음악실 액자가 같은 글을 쓴다) · 급훈 (반마다, 학년 순 1-1 … 3-5)
export const MOTTO08 = '성실 · 창의 · 봉사';
export const GH08 = [
  // 1학년 (0~11)
  '꿈은 이루어진다', '엄마가 보고 있다', '인사 잘하는 우리 반', '서로 돕고 아끼자', '우리 반 최고!', '웃으면 복이 와요',
  '첫 마음 그대로', '정직하게 살자', '친구는 평생 간다', '작은 일에도 최선을', '오늘도 지각 없이', '책 속에 길이 있다',
  // 2학년 (12~23)
  '대학 가서 미팅하자', '노력은 배신하지 않는다', '공부해서 남 주자', '하면 된다', '오늘 흘린 땀은\n내일의 웃음', '일단 앉아라',
  '선생님 말씀 잘 듣자', '졸지 말자 (제발)', '천천히, 그러나 꾸준히', '할 수 있다 할 수 있다', '우리는 하나', '피할 수 없으면 즐겨라',
  // 3학년 (24~35)
  '오늘 걷지 않으면\n내일 뛰어야 한다', '지금 이 순간에 충실하자', '인내는 쓰고\n열매는 달다', '네 성적에 잠이 오냐?', '끝까지 간다! 수능 대박', '포기란 배추 셀 때나',
  '지금 흘린 침은\n내일 흘릴 눈물', '대학이 신랑감을 바꾼다', '1점이 운명을 바꾼다', '삼당사락은 없다', '마지막까지 펜을 놓지 마라', '11월 13일, 웃으며 만나자',
  // 그 밖의 교실 (36~)
  '깨끗한 교실 맑은 마음', '함께 가면 길이 된다', '시작이 반이다', '배워서 남 주자', '늘 처음처럼', '느려도 멈추지 말자', '말보다 실천', '쉬는 시간엔 쉬자'];
export const GH_USED_MAP = new Map(); const GH_POOL = [[0, 12], [12, 24], [24, 36], [36, GH08.length]], GH_USED = GH_USED_MAP;
const ghIndex = (key, grade) => { if (GH_USED.has(key)) return GH_USED.get(key); const taken = new Set(GH_USED.values()), pools = [GH_POOL[grade >= 1 && grade <= 3 ? grade - 1 : 3], ...GH_POOL];
  for (const [a, b] of pools) for (let i = a; i < b; i++) if (!taken.has(i)) { GH_USED.set(key, i); return i; }
  const i = GH_USED.size % GH08.length; GH_USED.set(key, i); return i; };   // 교실마다 다른 급훈 (학년 풀에서 먼저 · 다 쓰면 다른 풀)
// 8차 흔적 아틀라스: 종류 k 의 변형 수 · 첫 칸 (분필 4 · 의자 띠 11 은 1개, 나머지 3개 = 35칸 / 6×6)
const TRC_N = [3, 3, 3, 3, 1, 3, 3, 3, 3, 3, 3, 1, 3], TRC_SLOT = TRC_N.map((n, k) => TRC_N.slice(0, k).reduce((a, b) => a + b, 0));
let CP_HI = true;   // 본관을 지을 때만 켠다 (별관은 별관 팀 — 예전 해상도 그대로)
const canvasPlane = (w, h, cw, ch, draw, key, transparent = false) => { let t = key && decorTex.get(key);
  // 9차: 글씨가 뭉개지던 저해상도 판(0.42m 게시물 256px · 3.2m 지도 512px 등)은 같은 그림을 2배로 다시 그린다 (목표 ~600px/m, 한 변 2048 이하) — 내려받는 바이트 0, 밉맵 + 이방성 8
  if (!t) { const R = !CP_HI ? 1 : Math.max(1, Math.min(2, Math.ceil(600 * w / cw), Math.floor(2048 / Math.max(cw, ch)))), c = document.createElement('canvas'); c.width = cw * R; c.height = ch * R; const g = c.getContext('2d'); g.scale(R, R); draw(g, cw, ch);
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (key) decorTex.set(key, t); }
  const mk = transparent ? 'mT' : 'mO'; let m = t.userData[mk];   // 같은 텍스처 · 같은 설정 재질은 하나로 (교실마다 새 재질을 만들던 것 — 중복 재질 ~100개)
  if (!m) { m = new THREE.MeshStandardMaterial({ map: t, roughness: .85, transparent, polygonOffset: true, polygonOffsetFactor: -2 }); if (key) t.userData[mk] = m; }
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); };


// 학생 책걸상 세로 배율: 내려받은 모델은 책상 .882m · 의자 등받이 1.004m 로 국내 고교 규격보다 12cm 높다 → 책상 .76 · 좌판 .43 · 등받이 .865m.
//   책상 윗면이 충돌 상자 윗면(.76)과 같아져 그 높이에 올린 쪽지 · 녹음기가 상판 속에 묻히지 않는다
export const SCH_V = [1, .8615, 1], DESK_TOP = .76;
export const DESK_STICK = [.16, .762, -.2];   // 책상 이름 스티커: 책상 중심 기준 (학생 쪽 +x, 높이 = 상판 윗면 .76m + 2mm, 학생 오른쪽)
export const DESK_RY = Math.PI / 2, CHAIR_RY = -Math.PI / 2;   // 의자: 등받이가 교실 뒤쪽(+x) — 칠판(서쪽)을 바라본다 (측정으로 확인)   // 모델 정면 보정 (스크린샷으로 맞춘다)
export const SPEC = {
  floors: 4, FH: 3.6, CEIL: 3.1, slab: .25,   // 반자 높이 3.1m (예전 2.7m 는 답답했다)
  bay: 9, classDepth: 10, corridor: 3.6, wall: .2, outer: .3,   // 교실 9×10m · 복도 3.6m (건물 깊이 14m)
  stairW: 6, coreW: 9,           // 계단실 폭, 중앙 화장실 코어 폭
  classesPerSide: 4,              // 중앙 코어 좌우로 4교실씩 = 층당 8교실
};

// 배치: x 서→동  [계단 6][교실 ×4][코어 9][교실 ×4][계단 6] = 6+36+9+36+6 = 93m
// 층별 실 배치 (교실 칸 8개, 서→동). 1층 관리동 · 4층 특별실
//   1층: 1학년 1~5반 · 교무실·행정실(통합, 현관 쪽으로 확장) · 남/여 화장실 · 보건실/상담실 — 코어는 줄인 중앙 현관
//   2층: 2학년 1~5반 · 교장실 · 회의실 · 도서관
//   3층: 3학년 1~5반 · 진로상담실 · 자율학습실 · 학생회실
//   4층: 방송실(두 칸) · 창고 · 컴퓨터실 · 시청각실 · 기록보존실 · 교사 휴게실 · 사진부 암실      'a+b' = 한 칸을 칸막이로 나눈 두 방
export const ROOM_PLAN = [
  ['class', 'class', 'class', 'staff', 'toiletM+toiletF', 'nurse+counsel', 'class', 'class'],   // staff = 교무실 · 행정실 통합 (중앙 현관 서쪽 2.25m 까지 넓힌 사무실)
  ['class', 'class', 'class', 'principal', 'meeting', 'library', 'class', 'class'],
  ['class', 'class', 'class', 'career', 'study', 'class', 'class', 'council'],
  ['bcast', 'bcast', 'storage', 'computer', 'avroom', 'archive', 'teacher', 'club'],   // bcast 두 칸 = 칸막이 없는 18m 방송실 (예전 본관 방송실 설비를 그대로 옮겨 온다)
];
const OFFICE_EXT = 2.25;
const NEWROOMS = new Set(['council', 'avroom', 'archive', 'teacher', 'club', 'tech', 'prep', 'english', 'math', 'dance', 'band', 'history', 'lounge']), ROOMLOG = [];
const ENT_IN = 2.2, ENT_H = 2.85;   // 현관 유리문: 코어 양끝에서 들인 폭 · 높이 (넓힌 현관)   // 1층 중앙 현관에서 떼어 교무실에 붙이는 폭
const ROOM_NAME = { council: '학생회실', avroom: '시청각실', archive: '기록보존실', teacher: '교사 휴게실', club: '사진부 암실', tech: '기술실', prep: '과학준비실', english: '영어전용실', math: '수학교과실', dance: '무용 · 다목적실', band: '밴드부실', history: '학교 역사관', lounge: '학생 휴게실', toiletM: '남자 화장실', toiletF: '여자 화장실', meeting: '회의실', career: '진로상담실', storage: '창고', empty: '빈 교실', bcast: '방송실', admin: '행정실', principal: '교장실', staff: '교무실 · 행정실', nurse: '보건실', counsel: '상담실', broadcast: '방송실', science: '과학실', library: '도서실', music: '음악실', art: '미술실', computer: '컴퓨터실', home: '가정실', study: '자율학습실' };
// 별관 (3층 · 층당 4실): 1층 예체능 · 2층 실습 · 3층 3학년 교실
export const ANNEX_SPEC = { floors: 3, classesPerSide: 2 };
export const ANNEX_PLAN = [
  ['music', 'art', 'tech', 'home'],
  ['science', 'prep', 'english', 'math'],
  ['dance', 'band', 'history', 'lounge'],
];
export function layout(S = SPEC, cs = null) {   // cs: 중앙 계단실을 코어 'east' / 'west' 옆에
  const rooms = [], L = S.stairW * 2 + S.coreW + S.bay * S.classesPerSide * 2 + (cs ? S.stairW : 0);
  let x = -L / 2;
  const push = (kind, w) => { rooms.push({ kind, x1: x, x2: x + w }); x += w; };
  push('stair', S.stairW);
  for (let i = 0; i < S.classesPerSide; i++) push('class', S.bay);
  if (cs === 'west') push('cstair', S.stairW); push('core', S.coreW); if (cs === 'east') push('cstair', S.stairW);
  for (let i = 0; i < S.classesPerSide; i++) push('class', S.bay);
  push('stair', S.stairW);
  const zS = S.classDepth, zC = 0, zN = -S.corridor;   // 교실: z 0..7.5 (남), 복도: z -2.7..0 (북)
  return { L, rooms, zS, zC, zN, depth: S.classDepth + S.corridor };
}

// ── 절차 텍스처 ──
function canvasTex(w, h, draw, rep = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const rnd = (() => { let s = 1234567; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const TEX = {
  wall: () => canvasTex(512, 512, (g, w, h) => {   // 수성페인트 미장 벽 (상부 아이보리): 미세 반점 + 누런 물 얼룩 · 흘러내린 자국 · 덧바른 미장 · 손때
    g.fillStyle = '#e8e2d2'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const v = 200 + rnd() * 40; g.fillStyle = `rgba(${v},${v - 6},${v - 18},.22)`; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
    for (let i = 0; i < 6; i++) { const x = rnd() * w, y = rnd() * h, r = 30 + rnd() * 90, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(150,130,90,${.05 + rnd() * .08})`); gr.addColorStop(1, 'rgba(150,130,90,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }   // 누렇게 번진 물 얼룩
    for (let i = 0; i < 14; i++) { const x = rnd() * w, y0 = rnd() * h * .5, L = 60 + rnd() * 220; const gr = g.createLinearGradient(0, y0, 0, y0 + L); gr.addColorStop(0, 'rgba(120,105,80,.10)'); gr.addColorStop(1, 'rgba(120,105,80,0)'); g.fillStyle = gr; g.fillRect(x, y0, 1.5 + rnd() * 2.5, L); }   // 흘러내린 자국
    for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(245,242,232,${.25 + rnd() * .2})`; g.fillRect(rnd() * w, rnd() * h, 40 + rnd() * 70, 25 + rnd() * 50); }   // 덧바른 미장(조금 더 흰 네모)
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(70,60,50,${.04 + rnd() * .06})`; g.fillRect(rnd() * w, h * .65 + rnd() * h * .35, 4 + rnd() * 18, 1 + rnd() * 3); }   // 아래쪽 손때 · 긁힘
  }),
  wainscot: () => canvasTex(512, 512, (g, w, h) => {   // 하부 1.2m 녹색 유성페인트 (징두리): 붓 자국 · 벗겨진 칠(아래 미색 바탕이 드러남) · 신발 자국
    g.fillStyle = '#5f7a62'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(${rnd() < .5 ? '255,255,255' : '20,40,25'},${rnd() * .035})`; g.fillRect(0, y, w, 2); }   // 가로 붓 자국
    for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(30,50,35,${rnd() * .18})`; g.fillRect(rnd() * w, rnd() * h, 2, 3); }
    for (let i = 0; i < 8; i++) { const x = rnd() * w, y = h * .55 + rnd() * h * .45, r = 2 + rnd() * 7; g.fillStyle = '#a8a690'; g.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283, rr = r * (.5 + rnd() * .7); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); g.strokeStyle = 'rgba(30,40,30,.35)'; g.lineWidth = 1; g.stroke(); }   // 벗겨진 칠
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(20,20,18,${.06 + rnd() * .12})`; g.fillRect(rnd() * w, h * .82 + rnd() * h * .16, 10 + rnd() * 30, 2 + rnd() * 5); }   // 아래쪽 신발 자국
  }),
};

// ── 실사 PBR 재질 (assets/tex: Poly Haven CC0 스캔 + 구운 원본, map · normal · roughness) ──
const TL = new THREE.TextureLoader(), TCACHE = {};
function tx(file, srgb) {
  if (TCACHE[file]) return TCACHE[file];
  const shared = globalThis.__texByFile?.get(file);   // tex.js loadPBR 이 이미 받은 같은 파일 (같은 래핑 · 색공간) — GPU 사본 · 디코딩 한 벌 절약
  if (shared && (!srgb || shared.colorSpace === THREE.SRGBColorSpace) && (srgb || shared.colorSpace !== THREE.SRGBColorSpace)) return (TCACHE[file] = shared);
  const t = TL.load(new URL('../assets/tex/' + file, import.meta.url).href); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (file.startsWith('fac_')) (globalThis.__texByFile ||= new Map()).set(file, t);   // 시설 건물(facilityRebuild)과 같은 텍스처를 한 벌만
  return (TCACHE[file] = t);
}
// name: 텍스처 세트, own: 색 맵도 실사로 쓸지 (false 면 절차 색 + 실사 노멀 · 거칠기만)
function pbr(name, { own = true, map = null, color = 0xffffff, nScale = 1, rough = 1, metal = 0 } = {}) {
  return new THREE.MeshStandardMaterial({ map: own ? tx(name + '_map.webp', true) : map, normalMap: tx(name + '_normal.webp'), normalScale: new THREE.Vector2(nScale, nScale),
    roughnessMap: tx(name + '_rough.webp'), roughness: rough, metalness: metal, color });
}
// 재질별 텍스처 1장이 덮는 실제 크기(m) — 상자 UV 를 이 값으로 나눈다
const UVM = { book0: .3, book1: .3, book2: .3, book3: .3, binder0: .3, binder1: .3, binder2: .3, white: 1.4, crt: .5, deskTop: 3, wood: 2.2, terr: 2.4, ceil: 2.4, wall: 2.5, wain: 2.5, conc: 2.5, brick: 2, plinth: 1.4, frp: 4, stepc: 1.6, tile: 1.2, twall: 1.2, lockerM: 1.2, door: 1.0, steelG: 1.2, facade: 3, lectern: .7, lockerS: 1.2, steelTop: 1.2, cork: 1.0, tray: 1.0, nonslip: .05, deco: 2.4, skirt: 1, roofCoat: 4 };

export function buildMainBuilding(opt = {}) {
  const S = { ...SPEC, ...(opt.spec || {}) }, PLAN = opt.plan || ROOM_PLAN, LY = layout(S, opt.centerStair || null), root = new THREE.Group(); root.name = opt.name || 'REBUILD_MAIN';
  const csR = LY.rooms.find(r => r.kind === 'cstair'), ELX = csR ? (csR.x1 + csR.x2) / 2 : 3.7;   // 엘리베이터: 중앙 계단실 앞 (없으면 x 3.7)
  const MAINB = !opt.spec; CP_HI = MAINB;   // 본관 전용 손질 (별관은 별관 팀 — 같은 빌더를 쓰므로 여기서 갈라 둔다)
  const OX = opt.x || 0, OZ = opt.z || 0, RY = opt.ry || 0, cR = Math.cos(RY), sR = Math.sin(RY);
  root.position.set(OX, 0, OZ); root.rotation.y = RY;
  const col = [];      // 충돌 AABB {x1,x2,z1,z2,y1,y2}
  const walk = [];     // 보행면 {x1,x2,z1,z2, h:(x,z)=>y}
  const props = [];    // 상호작용 지점 {kind,label,x,y,z,floor}
  const clsBoxes = []; let clsRoom = { name: '', f: 0 };   // 교실 설비 배치 상자 (겹침 점검: 청소함 · 분리수거함 · 빗자루 · 에어컨 · TV)
  const lights = [];   // 형광등 위치 (게임 쪽 조명 예산이 고른다)
  const geo = new Map();  // 재질키 → 지오메트리 목록 (끝에서 병합 → 드로콜 최소화)
  const moonWins = [];   // 창 개구부 (달빛 기둥 · 먼지용)
  const artAvoid = []; root.userData.artAvoid = artAvoid;   // 6차: 복도 게시물 · 액자 · 거울 자리 (건물 로컬) — artFrames 가 이 앞에 사진 액자를 걸지 않게
  const mats = {}, stairwells = [], doors = [], models = [], wallDeco = []; let s_sci = 0, s_lib = 0, s_staff = 0; let y_ = 0, rmx = 0, rmz = 0, bseed = 7; const br = () => (bseed = (bseed * 16807) % 2147483647) / 2147483647;   // rmx/rmz: 지금 꾸미는 방의 중심
  // 앉을 자리 (건물 로컬): { x, y (좌판 윗면 절대 높이), z, yaw (바라보는 방향 · 게임 yaw), kind } — API.seats → rebuildGame 이 월드로 바꿔 decorKit 등록부(window.__seats · RBG.seats)에 넣는다
  const DECOR_DBG = [], SEATS = [], seat = (x, y, z, yaw, kind) => SEATS.push({ x, y, z, yaw, kind }), FACE_YAW = { 'x+': -Math.PI / 2, 'x-': Math.PI / 2, 'z+': Math.PI, 'z-': 0 };
  const FACE_IN = (a, b) => a < 0 ? 'x+' : a > 0 ? 'x-' : b < 0 ? -1 : 1;   // 탁자 둘레 의자: 가운데에서 (a, b) 쪽에 놓인 의자가 탁자를 보는 방향
  const mdl = (name, x, y, z, ry = 0, o = {}) => { models.push({ name, x, y, z, ry, ...(/^School(Desk|Chair)_01$/.test(name) ? { v: SCH_V } : null), ...o });
    if (name === 'SchoolChair_01') seat(x, y + .43, z, ry + Math.PI, 'classChair');   // 모델 정면 = ry + π (CHAIR_RY 로 칠판을 본다)
    else if (name === 'sf_sofa') { const c = Math.cos(ry), s2 = Math.sin(ry); for (const a of [-.6, 0, .6]) seat(x + a * c, y + .45, z - a * s2, ry + Math.PI, 'sofa'); } };
  const deskGraffiti = (x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.34, .23), grafMaterial(grafN++ % GRAF.length)); m.rotation.set(-Math.PI / 2, 0, Math.PI / 2 + (br() - .5) * .6); m.position.set(x + (br() - .5) * .08, y, z + (br() - .5) * .2); m.renderOrder = 2; root.add(m); };
  // 캔버스로 그리는 무거운 재질은 본관 · 별관이 한 벌을 함께 쓴다 (예전엔 건물마다 같은 텍스처를 다시 그려 재질 · 캔버스가 두 벌씩)
  const SHARE = new Set(['terr', 'chalk', 'tray', 'lockerF', 'deskMat', 'cork', 'nonslip', 'clsCurtain', 'roofCoat', 'tileW']);
  const M = (key, make) => mats[key] || (mats[key] = SHARE.has(key) ? PT.shared('mb_' + key, make) : make());
  const mat = {
    wood: M('wood', () => pbr('wood', { rough: .9 })),                                   // 노후 참나무 마루 (실사)
    terr: M('terr', () => pbr('terrazzo', { nScale: .6, rough: .7 })),   // 인조석 물갈기(도끼다시): 회백 바탕 + 백 · 흑 · 담녹 쇄석 + 1.2m 황동 줄눈 + 왁스 광택 얼룩 (진흙처럼 보이던 실사 타일 색 맵 대신)   // 왁스 칠한 인조석 바닥: 손전등 빛이 은은하게 번지도록 거칠기를 낮춤                                   // 인조석 물갈기 · 모자이크 (실사)
    ceil: M('ceil', () => pbr('fac_ceil', { color: 0xe8e6e0, nScale: .4 })),   // 600각 암면 텍스 + T바 (v546 — 예전 석고 요철 노멀은 손전등 아래 구겨진 은박처럼 번들거렸다)
    wall: M('wall', () => pbr('plaster', { color: 0xf4efe2, nScale: .7, rough: 1 })),       // 아이보리 수성 페인트 + 실사 요철
    wain: M('wain', () => pbr('wainpc', { own: false, map: TEX.wainscot(), nScale: .7, rough: .8 })),   // 녹색 유성 페인트 (벗겨진 요철)
    conc: MAINB ? M('conc', () => new THREE.MeshStandardMaterial({ color: 0xdedad0, roughness: .95, map: TEX.wall() }))   // 본관: 구조 콘크리트(계단 코어 · 계단 밑면 · 보 · 옥탑)도 미색 수성 도장 — 돌 무늬 스캔이 대리석 기둥처럼 보이던 것
      : M('conc', () => pbr('fac_conc', { color: 0xe4e0d6 })),                                   // 콘크리트 (실사)
    brick: M('brick', () => pbr('fac_stucco', { color: 0xd9d2c0 })),   // 외벽: 미색 뿜칠 도장 (시설 건물과 같은 재질 · v546)
    spand: M('spand', () => new THREE.MeshStandardMaterial({ color: 0xd9c7a2, roughness: .85, map: TEX.wall() })),   // 본관 창 밑 스팬드럴: 연황토 수성 도장
    band: M('band', () => new THREE.MeshStandardMaterial({ color: MAINB ? 0x3f6a50 : 0x2f6e8c, roughness: .55, metalness: .1 })),   // 층마다 두른 청록 띠 (학교 상징색)
    plinth: M('plinth', () => pbr('fac_brick', {})),   // 2008 외관 리모델링: 1층 하부 · 기둥 피복 치장벽돌 (적갈색 + 미색 줄눈) — 예전 화강석 걸레받이
    trim: M('trim', () => new THREE.MeshStandardMaterial({ color: 0xf2eee4, roughness: .78 })),             // 외벽 재도장: 창대 · 상인방 · 층간 띠 · 캐노피 (백색 수성 도장)
    aluW: M('aluW', () => new THREE.MeshStandardMaterial({ color: 0xd6dadd, roughness: .32, metalness: .55 })),   // 은백색 알루미늄 이중창 틀 (2000년대 창호 교체)
    grille: M('grille', () => new THREE.MeshStandardMaterial({ color: 0xe9e9e4, roughness: .5, metalness: .35 })),  // 1층 방범창 (백색 분체도장 철봉)
    pvc: M('pvc', () => new THREE.MeshStandardMaterial({ color: 0x9fa3a3, roughness: .55, metalness: .1 })),   // 회색 PVC 선홈통
    acUnit: M('acUnit', () => new THREE.MeshStandardMaterial({ color: 0xe4e4de, roughness: .5, metalness: .15 })), // 에어컨 실외기 · PVC 선홈통
    frp: M('frp', () => new THREE.MeshStandardMaterial({ roughness: .6, map: canvasTex(256, 256, (g, w, h) => {   // FRP 조립식 물탱크 패널 (하늘색 · 1m 격자 리브)
      g.fillStyle = '#b8ccd4'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(90,110,120,.35)'; for (let k = 0; k <= 4; k++) { g.fillRect(k * w / 4 - 3, 0, 6, h); g.fillRect(0, k * h / 4 - 3, w, 6); }
      for (let i = 0; i < 1200; i++) { const v = 170 + rnd() * 40 | 0; g.fillStyle = `rgba(${v},${v + 14},${v + 20},.25)`; g.fillRect(rnd() * w, rnd() * h, 2, 2); } }) })),
    chalk: M('chalk', () => new THREE.MeshStandardMaterial({ map: PT.chalkboard(), roughness: .93, normalMap: tx('d2_tex_paint_normal.webp'), normalScale: new THREE.Vector2(.12, .12) })),   // 교실 녹색 칠판(무광): 지우개 자국 · 지운 판서 흔적 · 분필 가루 — 4.8m 한 장으로 덮는다
    tray: M('tray', () => new THREE.MeshStandardMaterial({ map: PT.chalkTray(), roughness: .55, metalness: .55 })),   // 알루미늄 분필 받침 + 분필 가루 · 몽당 분필
    lockerS: M('lockerS', () => pbr('d2_tex_paint', { own: false, color: 0x9aa09e, rough: .55, metal: .35, nScale: .6 })),   // 철제 사물함 몸체: 회색 소부 도장
    lockerF: M('lockerF', () => new THREE.MeshStandardMaterial({ map: PT.lockerDoors(), normalMap: tx('d2_tex_paint_normal.webp'), normalScale: new THREE.Vector2(.4, .4), roughness: .5, metalness: .35 })),   // 사물함 문 16종 (명찰 · 갤러리 · 찌그러짐 · 녹)
    lectern: M('lectern', () => pbr('d2_tex_varnishDark', { rough: .5, color: 0x9c8a80, nScale: .6 })),   // 교탁: 짙은 니스 칠 원목
    steelTop: M('steelTop', () => pbr('d2_tex_paint', { own: false, color: 0x8e9496, rough: .5, metal: .4, nScale: .5 })),   // 교무실 철제 책상 상판 (회색 소부)
    deskMat: M('deskMat', () => new THREE.MeshStandardMaterial({ map: PT.deskMat(), roughness: .2, metalness: .05 })),   // 녹색 고무 매트 + 덮은 유리 (아래 끼운 시간표 · 메모 · 사진)
    alu: M('alu', () => new THREE.MeshStandardMaterial({ color: 0xb8bcc0, roughness: .35, metalness: .7 })),
    jamb: M('jamb', () => new THREE.MeshStandardMaterial({ color: 0xc4c8cb, roughness: .42, metalness: .45, map: canvasTex(4, 4, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); }) })),   // 본관 교실 문틀: 무늬 없는 은회색 알루미늄 — 맵이 없으면 공용 질감 보강(plainUpgrade)이 헤어라인 노멀을 가는 문틀에 늘여 줄무늬가 졌다
    glass: M('glass', () => new THREE.MeshStandardMaterial({ color: 0xbfd6dc, roughness: .08, metalness: .1, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide })),
    frost: M('frost', () => new THREE.MeshStandardMaterial({ color: 0xe6eef0, roughness: .45, metalness: .05, transparent: true, opacity: .62, depthWrite: false, side: THREE.DoubleSide })),   // 화장실 문: 불투명에 가까운 반투명(간유리)   // 투과(transmission) 굴절은 장면을 한 번 더 그리고 흐릿한 바닥 번짐을 만든다 → 반투명 유리
    steelG: M('steelG', () => pbr('d2_tex_paint', { color: 0xa8b8ac, rough: .7, metal: .35 })),   // 도장 철판 (분전반 · 방화문 · 캐비닛)
    red: M('red', () => new THREE.MeshStandardMaterial({ color: 0xb2201c, roughness: .45, metalness: .2 })),
    white: M('white', () => new THREE.MeshStandardMaterial({ roughness: .55, metalness: .08, map: canvasTex(256, 256, (g, w, h) => {   // 흰 도장 철판 · 합판: 미세한 결 · 손때 · 모서리 긁힘 (민무늬 흰 상자처럼 보이던 것)
      g.fillStyle = '#ece9e1'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = 225 + Math.random() * 26 | 0; g.fillStyle = `rgba(${v},${v - 2},${v - 8},.35)`; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); }
      for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(120,110,95,${.04 + Math.random() * .06})`; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 6 + Math.random() * 20, 3 + Math.random() * 10, Math.random() * 3, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(90,85,78,.25)'; g.lineWidth = 1; for (let i = 0; i < 10; i++) { const x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + Math.random() * 18, y + Math.random() * 3 - 1.5); g.stroke(); }
      g.fillStyle = 'rgba(70,66,60,.18)'; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3); }) })),
    lamp: M('lamp', () => new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf4f6ff, emissiveIntensity: 1.4 })),
    emergLamp: M('emergLamp', () => new THREE.MeshStandardMaterial({ color: 0xd8dade, emissive: 0xfff6e0, emissiveIntensity: 0, roughness: .4 })),   // 비상조명등 렌즈: 평소 꺼짐 · 정전 때 축전지로 켜진다 (electrical.js 비상 회로)
    exitG: M('exitG', () => new THREE.MeshStandardMaterial({ color: 0x1fa64a, emissive: 0x1fa64a, emissiveIntensity: 1.2 })),
    exitHalo: M('exitHalo', () => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);   // 유도등 녹색 번짐 (가산 평면)
      gr.addColorStop(0, 'rgba(60,255,120,.55)'); gr.addColorStop(.45, 'rgba(30,200,90,.18)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }); }),
    extLamp: M('extLamp', () => new THREE.MeshBasicMaterial({ color: 0xfff4dc, toneMapped: false })),
    exitSign: M('exitSign', () => { const c = document.createElement('canvas'); c.width = 256; c.height = 96; const g = c.getContext('2d');   // 비상구 유도등 표지 (녹색 바탕 · 달리는 사람 · 문 · '비상구')
      g.fillStyle = '#1aa04a'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#f4fff6'; g.fillRect(14, 14, 54, 68); g.fillStyle = '#1aa04a'; g.fillRect(22, 22, 38, 60);
      g.fillStyle = '#f4fff6'; g.beginPath(); g.arc(98, 26, 9, 0, 7); g.fill(); g.lineWidth = 9; g.lineCap = 'round'; g.strokeStyle = '#f4fff6';
      g.beginPath(); g.moveTo(96, 38); g.lineTo(86, 60); g.lineTo(100, 80); g.moveTo(86, 60); g.lineTo(72, 74); g.moveTo(93, 44); g.lineTo(78, 46); g.moveTo(95, 42); g.lineTo(110, 52); g.stroke();
      g.font = 'bold 40px sans-serif'; g.textBaseline = 'middle'; g.fillText('비상구', 126, 52);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map: t, toneMapped: false }); }),
    deskTop: M('deskTop', () => new THREE.MeshStandardMaterial({ map: tx('d2_th102_wood_edge_BaseColor.webp', true), normalMap: tx('d2_th102_wood_edge_Normal.webp'), normalScale: new THREE.Vector2(.35, .35), roughness: .62, color: 0xffd9a8 })),   // 합판 상판
    deskLeg: M('deskLeg', () => new THREE.MeshStandardMaterial({ color: 0x3d4a44, roughness: .45, metalness: .6 })),
    ...Object.fromEntries([[0x7a2a22, .8], [0x23406a, .8], [0x2f5a36, .8], [0xc8b48a, .85]].map(([c, r], k) => ['book' + k, M('book' + k, () => new THREE.MeshStandardMaterial({ color: c, roughness: r, map: PT.shared('bookCloth', PT.bookCloth) }))])),   // 책: 클로스 결 · 금박 띠 · 제목 띠 (예전 단색 상자)
    pcCase: M('pcCase', () => new THREE.MeshStandardMaterial({ roughness: .55, metalness: .35, map: canvasTex(128, 256, (g, w, h) => {   // 2000년대 초 미니타워: 짙은 회색 도장 + 손때 · 먼지 얼룩 + 옆판 통풍 타공
      g.fillStyle = '#3c3e40'; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const v = 40 + Math.random() * 40 | 0; g.fillStyle = `rgba(${v + 30},${v + 26},${v + 18},.18)`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 2 + Math.random() * 12, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(20,20,20,.55)'; for (let y = h * .62; y < h * .9; y += 7) for (let x = w * .25; x < w * .75; x += 7) g.fillRect(x, y, 3, 3); }) })),
    kbd: M('kbd', () => new THREE.MeshStandardMaterial({ roughness: .7, map: canvasTex(256, 96, (g, w, h) => {   // 104키 키보드 윗면: 검은 키캡 줄 + 닳은 글자 자리
      g.fillStyle = '#1c1c1e'; g.fillRect(0, 0, w, h); const rows = [[15, 13.2], [14, 13.2], [13, 13.2], [12, 13.2], [8, 13.2]];
      rows.forEach(([n, kw], r) => { for (let i = 0; i < n; i++) { const x = 6 + i * (w * .72 / 15), y = 6 + r * 17; g.fillStyle = '#2c2c30'; g.fillRect(x, y, w * .72 / 15 - 2, 14); g.fillStyle = 'rgba(190,190,180,.35)'; g.fillRect(x + 3, y + 3, 3, 3); } });
      for (let r = 0; r < 5; r++) for (let i = 0; i < 4; i++) { g.fillStyle = '#2c2c30'; g.fillRect(w * .8 + i * 12, 6 + r * 17, 10, 14); } }) })),
    brass: M('brass', () => new THREE.MeshStandardMaterial({ color: 0x9a7a40, roughness: .38, metalness: .9 })),   // 청동 배수 트랩
    hood: M('hood', () => new THREE.MeshStandardMaterial({ roughness: .32, metalness: .85, map: canvasTex(64, 256, (g, w, h) => { for (let y = 0; y < h; y++) { const v = 176 + Math.random() * 30 | 0; g.fillStyle = `rgb(${v},${v + 2},${v + 5})`; g.fillRect(0, y, w, 1); } }) })),   // 헤어라인 스테인리스 (주방 후드)
    crt: M('crt', () => new THREE.MeshStandardMaterial({ roughness: .5, map: PT.shared('beigePlastic', PT.beigePlastic) })),   // 누렇게 바랜 베이지 ABS 512 (예전 128px 은 58px/m 로 뭉개졌다) · 통풍구 · 손때 · 테이프 자국
    screen: M('screen', () => new THREE.MeshStandardMaterial({ color: 0x0c1014, roughness: .15, metalness: .2, map: PT.shared('screenGlass', PT.screenGlass), roughnessMap: PT.shared('screenRough', PT.screenRough) })),   // 꺼진 화면: 먼지 · 지문 · 형광등 반사
    cork: M('cork', () => pbr('bc_fabric', { own: false, map: PT.cork(), nScale: .5, rough: 1 })),   // 게시판 코르크: 알갱이 · 압정 구멍 · 테이프 자국
    curtain: M('curtain', () => { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');   // 병원식 커튼: 세로 주름 그늘 + 위쪽 그물망 띠, 살짝 비친다
      for (let x = 0; x < 256; x++) { const v = 205 + Math.sin(x / 256 * Math.PI * 18) * 26; g.fillStyle = `rgb(${v - 30},${v},${v - 8})`; g.fillRect(x, 0, 1, 64); }
      g.fillStyle = 'rgba(255,255,255,.55)'; for (let x = 0; x < 256; x += 4) for (let y = 0; y < 9; y += 4) g.fillRect(x, y, 2, 2);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(2, 1);
      return new THREE.MeshStandardMaterial({ map: t, roughness: .95, side: THREE.DoubleSide, transparent: true, opacity: .82, depthWrite: false }); }),
    porc: M('porc', () => new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: .15 })),
    shoeSt: M('shoeSt', () => new THREE.MeshStandardMaterial({ color: 0x9aa3a0, roughness: .5, metalness: .35, map: TEX.wall() })),   // 현관 신발장: 회녹색 분체도장 철제 (손때 얼룩 = 벽 텍스처 재활용)
    tile: MAINB ? M('tile', () => new THREE.MeshStandardMaterial({ color: 0xc4c7c2, map: PT.shared('mb_toiletTileTex', PT.toiletTile), normalMap: tx('d2_tex_paint_normal.webp'), normalScale: new THREE.Vector2(.12, .12), roughness: .62 }))   // 본관 화장실 · 실험실 바닥: 연회색 논슬립 자기질 200각 (어두운 갈색 스캔 타일이 흙바닥처럼 보이던 것)
      : M('tile', () => pbr('tfloor', { rough: .7 })),                                // 화장실 바닥 타일 (실사)
    rubber: M('rubber', () => new THREE.MeshStandardMaterial({ color: 0x3a3a38, roughness: .8 })),
    lockerM: M('lockerM', () => pbr('varnish', { rough: .8 })),                          // 니스 칠 나무 (사물함 · 문 · 서가)
  };
  for (const [k, sf] of Object.entries({ terr: 'terrazzo', deco: 'pvc', wear: 'pvc', tile: 'ceramic', wood: 'wood', dkwood: 'wood', conc: 'concrete', roofCoat: 'roofpaint', nonslip: 'stairs', rubber: 'rubber' })) if (mat[k] && !mat[k].userData.surface) mat[k].userData.surface = sf;   // 발소리 재질 태그 (footSurface.js)
  mat.hrail = M('hrail', () => new THREE.MeshStandardMaterial({ color: 0x6b4527, roughness: .5, metalness: .05 }));   // 계단 난간 원목 손스침 (니스 칠)
  mat.nonslip = M('nonslip', () => new THREE.MeshStandardMaterial({ map: PT.nonSlip(), roughness: .85, metalness: .1 }));   // 계단 논슬립
  // 2008 교실 바닥 PVC 데코타일 · 진회녹색 걸레받이 · 외벽 빗물 자국 · 밑동 때(백화) — 본관 · 별관 · 시설이 한 재질을 함께 쓴다 (periodTex 모듈 캐시)
  mat.roofCoat = M('roofCoat', () => pbr('fac_roof', {}));   // 옥상 녹색 우레탄 방수 도막 (tools/tex/building_mats.py) (본관 · 별관 한 정의 — 예전엔 두 곳에 같은 정의)
  mat.deco = M('deco', PT.MAT.deco); mat.skirt = M('skirt', PT.MAT.skirt); mat.streak = M('streak', PT.MAT.streak); mat.grime = M('grime', PT.MAT.grime);
  const wallDecal = (key, a, b, ya, yb, zf, out, tile, uo = 0) => { const W = b - a, g = new THREE.PlaneGeometry(W, yb - ya); if (out < 0) g.rotateY(Math.PI); const uv = g.attributes.uv;   // 외벽 면에 붙이는 투명 덧칠 (z 면)
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * W / tile + uo); g.translate((a + b) / 2, (ya + yb) / 2, zf + out * .004); G(key, g); };
  // 세부 소품 재질 (교실 커튼 · 서류철 · 머그컵 · 전화기 · 분리수거함)
  Object.assign(mat, {
    clsCurtain: M('clsCurtain', () => pbr('bc_fabric', { own: false, map: PT.curtain(), nScale: .6, rough: 1 })),   // 면 커튼: 주름 명암 · 직조 결 · 아래 손때   // 누렇게 바랜 교실 커튼 (2008 납품)
    ...Object.fromEntries([0x24407a, 0x8a2420, 0x2a2a2c].map((c, k) => ['binder' + k, M('binder' + k, () => new THREE.MeshStandardMaterial({ color: c, roughness: .45, map: PT.shared('binderVinyl', PT.binderVinyl) }))])),   // 비닐 문서철: 라벨 꽂이 · 손가락 구멍
    mug: M('mug', () => new THREE.MeshStandardMaterial({ color: 0xe8e2d4, roughness: .3 })),
    phone: M('phone', () => new THREE.MeshStandardMaterial({ color: 0xd6cfbe, roughness: .5 })),   // 누런 아이보리 사무용 전화기
    extTag: M('extTag', PT.MAT.extTag), exitPicto: M('exitPicto', PT.MAT.exitPicto), deskCal: M('deskCal', PT.MAT.deskCal), notice08: M('notice08', PT.MAT.notice08),   // 소품 라운드 2 (본관 · 별관 · 시설 공용)
    mop: M('mop', () => new THREE.MeshStandardMaterial({ color: 0xbdb6a4, roughness: 1 })), broomR: M('broomR', () => new THREE.MeshStandardMaterial({ color: 0xb8322a, roughness: .7 })),   // 회색으로 바랜 면 대걸레 · 빨간 플라스틱 빗자루
    clutter: wearMaterial(),   // 학생 자리 생활감 소품 (정점 색 — 물건마다 다른 색을 한 재질로)
    recycB: M('recycB',() => new THREE.MeshStandardMaterial({ color: 0x2a62a8, roughness: .6 })), recycY: M('recycY', () => new THREE.MeshStandardMaterial({ color: 0xd8b42a, roughness: .6 })), recycG: M('recycG', () => new THREE.MeshStandardMaterial({ color: 0x3a8a44, roughness: .6 })),
  });
  const uvBox = (w, h, d, u = 1) => { const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv, n = g.attributes.normal;
    for (let i = 0; i < uv.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); const sw = ax > .5 ? d : w, sh = ay > .5 ? d : h; uv.setXY(i, uv.getX(i) * sw / u, uv.getY(i) * sh / u); } return g; };
  const boxSeen = new Set();
  let radQ = null, muteG = 0;   // > 0 이면 그리지 않는다 — 상자 가구의 충돌 · 앉을 자리만 그대로 두고 모습은 모델로 바꿀 때 (교무실 staff/SM_STF_*)
  const ghosts = [];   // 모델로 바꾼 가구의 옛 상자 자리 — 라디에이터가 그 속을 파고들지 않게 (radFlush)
  const G = (key, g) => { if (muteG && radQ) { g.computeBoundingBox(); const b = g.boundingBox; ghosts.push({ x1: b.min.x, x2: b.max.x, y1: b.min.y, y2: b.max.y, z1: b.min.z, z2: b.max.z }); } if (!muteG) (geo.get(key) || geo.set(key, []).get(key)).push(g); };
  const box = (key, x1, x2, y1, y2, z1, z2, { solid = false, u = UVM[key] || 1 } = {}) => {
    const w = x2 - x1, h = y2 - y1, d = z2 - z1; if (w <= 0 || h <= 0 || d <= 0) return;
    { const id = key + [x1, x2, y1, y2, z1, z2].map(v => Math.round(v * 1000)).join(); if (boxSeen.has(id)) { if (solid) col.push({ x1, x2, z1, z2, y1, y2 }); return; } boxSeen.add(id); }   // 같은 자리 같은 재질 상자 두 번 (이웃 칸이 공유하는 기둥 · 이어 붙인 캐비닛 문틈) → 한 번만
    // 긴 상자(복도 천장 · 바닥 · 걸레받이: 한 변 최대 99m)는 4m 토막으로 나눈다 — 99m × 1.5cm 짜리 극단적으로 가는 삼각형이 카메라 근평면을 지나면
    //   보간된 법선이 NaN 이 되어(측정: MeshNormalMaterial 로도 NaN 34px) 블룸에서 검은 사각 판으로 번졌다. 토막 UV 는 월드 평면 투영이라 이음매가 없다.
    const L = Math.max(w, d);
    if (L > 6) { const ax = w >= d ? 'x' : 'z', n = Math.ceil(L / 4), a0 = ax === 'x' ? x1 : z1;
      for (let i = 0; i < n; i++) { const s1 = a0 + L * i / n, s2 = a0 + L * (i + 1) / n, cw = ax === 'x' ? s2 - s1 : w, cd = ax === 'x' ? d : s2 - s1;
        const g = new THREE.BoxGeometry(cw, h, cd); g.translate(ax === 'x' ? (s1 + s2) / 2 : (x1 + x2) / 2, (y1 + y2) / 2, ax === 'x' ? (z1 + z2) / 2 : (s1 + s2) / 2);
        const p = g.attributes.position, nn = g.attributes.normal, uv = g.attributes.uv;
        for (let k = 0; k < uv.count; k++) { const X = p.getX(k), Y = p.getY(k), Z = p.getZ(k), ax_ = Math.abs(nn.getX(k)), ay = Math.abs(nn.getY(k));
          if (ax_ > .5) uv.setXY(k, Z / u, Y / u); else if (ay > .5) uv.setXY(k, X / u, Z / u); else uv.setXY(k, X / u, Y / u); }
        G(key, g); }
      if (solid) col.push({ x1, x2, z1, z2, y1, y2 });
      return; }
    const g = uvBox(w, h, d, u); g.translate((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
    G(key, g);
    if (solid) col.push({ x1, x2, z1, z2, y1, y2 });
  };
  const yf = f => f * S.FH;
  // ── 세부 형상 빌더: 상자 하나로 때우던 가구를 실제 부품(문짝 · 손잡이 · 다리 · 리브)으로 짓는다 ──
  // 9차: 흰 상자로 때우던 사진 · 서류 · 태극기 액자 속지 · 게시판 종이 — 4×4 칸 아틀라스 한 장(1024²,  건물 공유) · 병합 재질 'deco09' (층 묶음당 드로콜 1)
  //   칸: 0 졸업 단체 사진 · 1 산 풍경 · 2 학교 전경 · 3 상장 · 4 회의 자료 · 5 결재 서류 · 6 태극기 · 7 연수 계획서 · 8~13 게시판 종이(가정통신문 · 급식 · 시간표 · 학습지 · 분실물 · 동아리)
  const deco09 = (cell, x, y, z, w, h, face, flat = false) => {
    if (!mat.deco09) mat.deco09 = M('deco09', () => new THREE.MeshStandardMaterial({ map: PT.shared('deco09tex', () => decoAtlas09()), roughness: .72, polygonOffset: true, polygonOffsetFactor: -2 }));
    const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv, cx = cell % 4, cy = cell >> 2, fu = Math.min(1, w / h) * .96, fv = Math.min(1, h / w) * .96;   // 칸은 정사각형 — 판 비율대로 가운데를 잘라 쓴다 (늘어나지 않게)
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (cx + (1 - fu) / 2 + uv.getX(k) * fu) / 4, 1 - (cy + 1 - ((1 - fv) / 2 + uv.getY(k) * fv)) / 4);
    if (flat) g.rotateX(-Math.PI / 2); g.rotateY({ 'z+': 0, 'z-': Math.PI, 'x+': Math.PI / 2, 'x-': -Math.PI / 2 }[face] || 0); g.translate(x, y, z); G('deco09', g); };
  const LITE = (() => { try { return /[?&]igpu\b/.test(location.search) || JSON.parse(localStorage.getItem('haegyo_set') || '{}').quality === 'igpu'; } catch (e) { return false; } })();
  const DX = MAINB && !LITE && decorEnabled() ? createDecorSet({ building: 'main', floor: 0 }) : null; root.userData.decorSet = DX;   // 생활 소품 시범 10종: 본관 1층만
  const CLUT = { n: 0 };
  const cl = (g, col, x, y, z, ry = 0, rz = 0) => { if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y, z); boxUV(g); const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); G('clutter', g); CLUT.n++; };
  // 9차 책 · 서류철: 단색 상자(흰 · 빨강 · 코르크색)가 칸마다 똑같이 반복되던 것 → 등 띠 · 제목 라벨 무늬 텍스처(회색조, 공유) × 정점 색(책마다 다른 차분한 색) 한 재질
  const BOOKC = [0x2a3a5e, 0x6a2424, 0x2f4a32, 0xb08a3a, 0x5a5a60, 0xd8d2c0, 0x1f5f7a, 0x7a4a6a, 0x8a3a1a, 0x3a3a3a, 0xc8b070, 0x4a6a9a];
  const book = (L, sel, x1, x2, y1, y2, z1, z2) => { if (!MAINB) return box(L[sel], x1, x2, y1, y2, z1, z2); if (x2 <= x1 || y2 <= y1 || z2 <= z1) return;   // 별관은 예전 그대로
    if (!mat.book09) mat.book09 = M('book09', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, map: PT.shared('book09tex', () => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
      g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#9a9a9a'; g.fillRect(0, 10, 128, 5); g.fillRect(0, 113, 128, 5); g.fillStyle = '#ffffff'; g.fillRect(30, 30, 68, 26); g.fillStyle = '#6a6a6a'; for (let i = 0; i < 3; i++) g.fillRect(38, 36 + i * 7, 52 - i * 10, 3);
      g.fillStyle = '#bdbdbd'; g.fillRect(40, 84, 48, 12); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }) }));
    const h = Math.abs(Math.round(x1 * 37 + z1 * 53 + y1 * 11)) + (sel | 0) * 5, g = new THREE.BoxGeometry(x2 - x1, y2 - y1, z2 - z1); g.translate((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
    const c = new THREE.Color(BOOKC[h % BOOKC.length]).multiplyScalar(.85 + (h % 7) * .04), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); G('book09', g); };
  // 성능 7차: 기울이지 않은(rz = 0) 잡동사니는 밑면(받친 면에 닿아 안 보임)을 뺀다 (12 → 10 삼각형)
  const clBox = (w, h, d, col, x, y, z, ry = 0, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (!rz) { const I = g.index.array; g.setIndex([...I.slice(0, 18), ...I.slice(24, 36)]); g.clearGroups(); } return cl(g, col, x, y + h / 2, z, ry, rz); };
  const shade = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return c; };
  const hsh = (x, z, k = 0) => { const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
  const BOOK = [0x2f4f8a, 0x8a2f2f, 0x2f7a4a, 0xd8c690, 0x6a4a8a, 0xc87830, 0x3a6a8a, 0xe8e2d0], PCASE = [0x203048, 0xd04a6a, 0x3a3a3a, 0x5a8ac8, 0xe8c040, 0x4a8a5a], BAG = [0x1c1e24, 0x24304a, 0x3a2a22, 0x4a1e22, 0x2a3a2a], JACKET = 0x1e2638, PHONE = [0x1a1a1e, 0xb8bcc4, 0x8a1e2a, 0xe0e0e8];
  // 교실 · 특별실 가구 모델 (assets/models/room/SM_RM_* · tools/tex/room_kit.py): 옛 상자 가구는 muteR 로 충돌 · 앉을 자리만 남기고 모습은 모델로. 저사양 · ?noroom3d 는 옛 모습
  const RM3 = !LITE && !/[?&]noroom3d\b/.test(location.search), muteR = fn => { if (!RM3) return fn(); muteG++; try { return fn(); } finally { muteG--; } };
  const rm = (n, x, y, z, ry = 0, o) => { if (RM3 && !muteG) mdl((n.startsWith('STF_') ? 'staff/SM_' : 'room/SM_RM_') + n, x, y, z, ry, o); };
  const HP = Math.PI / 2; let rmHold = false;   // ?nostaff3d 교무실: 의자까지 옛 상자로
  // 벽을 따라 모듈 가구를 이어 놓는다: ax 방향 a..b 를 size 폭 칸으로 나누고 길이에 맞게 조금 늘인다 (base = 모델의 원래 폭)
  const rmRow = (n, ax, at, a, b, y, ry, size = .9, vy = 1, vz = 1, base = size) => { const L = Array.isArray(n) ? n : [n], k = Math.max(1, Math.round((b - a) / size)), w = (b - a) / k; for (let i = 0; i < k; i++) { const c = a + (i + .5) * w; rm(L[i % L.length], ax === 'x' ? c : at, y, ax === 'x' ? at : c, ry, { v: [w / base, vy, vz] }); } };
  // 레트로 PC 세트 (2000년대 초): 베이지 15인치 CRT (두꺼운 뒤통수 · 받침) + 짙은 회색 미니타워 (ODD · FDD 베이 · 은색 앞판) + 검은 키보드 · 마우스
  //   dir: 화면이 보는 방향 'x+'|'x-'|'z+'|'z-' · (x, z): 모니터 받침 중심 · y: 책상 윗면 · tower: 'desk' 옆 | 'floor' 책상 아래 | null
  const retroPC = (x, y, z, dir, { tower = 'floor', kb = true, scale = 1, lcd = false } = {}) => {
    const ax = dir[0] === 'x', sg = dir[1] === '+' ? 1 : -1;
    const B = (key, f1, f2, y1, y2, l1, l2, o) => { f1 *= scale; f2 *= scale; l1 *= scale; l2 *= scale; const fa = sg > 0 ? f1 : -f2, fb = sg > 0 ? f2 : -f1, la = ax ? l1 * sg : -l2 * sg, lb = ax ? l2 * sg : -l1 * sg;
      if (ax) box(key, x + fa, x + fb, y + y1 * scale, y + y2 * scale, z + Math.min(la, lb), z + Math.max(la, lb), o); else box(key, x + Math.min(la, lb), x + Math.max(la, lb), y + y1 * scale, y + y2 * scale, z + fa, z + fb, o); };
    if (lcd) {   // 2008: 검은 19인치 LCD (얇은 패널 · 원형 받침 · 목) — 2000년대 후반 학교 보급형
      B('rubber', -.1, .06, 0, .015, -.1, .1); B('rubber', -.04, -.01, .015, .14, -.03, .03);
      B('rubber', -.015, .02, .08, .4, -.215, .215); B('screen', .02, .023, .1, .385, -.2, .2); B('exitG', .02, .024, .088, .094, .17, .178);
    } else {
    B('crt', -.13, .09, 0, .025, -.12, .12); B('crt', -.06, .03, .025, .08, -.06, .06);                       // 받침 · 목
    B('crt', .05, .12, .08, .43, -.195, .195);                                                                  // 앞 베젤
    B('screen', .12, .123, .12, .39, -.155, .155);                                                              // 브라운관 유리
    B('crt', -.2, .05, .1, .41, -.165, .165); B('crt', -.3, -.2, .15, .36, -.11, .11);                         // 뒤로 좁아지는 몸통 (편향 요크 자리)
    B('rubber', .12, .124, .092, .102, -.05, .05); B('exitG', .12, .124, .094, .1, .15, .158);                 // 상표 띠 · 전원 LED
    B('crt', .12, .125, .092, .104, .11, .135);                                                                  // 전원 버튼
    }
    if (kb) { B('rubber', .16, .34, 0, .02, -.23, .23); B('kbd', .17, .33, .02, .028, -.22, .22); B('rubber', .2, .3, 0, .03, .29, .345); }   // 키보드 · 마우스
    if (tower) { const ty = tower === 'floor' ? Math.floor((y + .1) / S.FH) * S.FH - y : 0,   // 책상 밑: 그 층 바닥 (예전엔 절대 높이 0 → 위층 본체가 1층 방 바닥에 떨어졌다)
       l0 = tower === 'floor' ? .05 : .3;
      const T = (key, f1, f2, y1, y2, l1, l2, o) => B(key, f1, f2, ty / scale + y1, ty / scale + y2, l0 + l1, l0 + l2, o);
      T('pcCase', -.3, .14, 0, .43, 0, .19, { solid: true });                                                    // 본체 (W190 D440 H430)
      T(lcd ? 'rubber' : 'alu', .14, .145, .04, .2, .02, .17); if (lcd) T('alu', .146, .148, .345, .35, .03, .16);   // 2008 검은 본체 · 은색 DVD/CD-ROM 트레이 줄 T('rubber', .14, .146, .33, .36, .02, .17); T('rubber', .14, .146, .28, .31, .02, .17);   // 은색 앞판 · ODD 2단
      T('rubber', .14, .146, .235, .245, .06, .13); T('crt', .145, .15, .09, .12, .085, .105); T('exitG', .145, .15, .135, .14, .09, .1); }   // FDD 슬롯 · 전원 버튼 · LED
  };
  // 실명판 (복도로 튀어나온 양면 돌출 간판): 흰 바탕 · 위쪽 파란 띠 · 굵은 검은 글씨 · 파란 밑줄
  const signTex = new Map();
  const roomSign = (text, x, y, z) => {
    let t = signTex.get(text);
    if (!t) { const c = document.createElement('canvas'); c.width = 320; c.height = 200; const g = c.getContext('2d'); g.fillStyle = '#fbfbf8'; g.fillRect(0, 0, 320, 200);
      const gr = g.createLinearGradient(0, 0, 320, 0); gr.addColorStop(0, '#1d8fd0'); gr.addColorStop(.12, '#1b3fa8'); gr.addColorStop(1, '#1a3aa0'); g.fillStyle = gr; g.fillRect(0, 0, 320, 18);
      g.fillStyle = '#111'; g.font = `bold ${text.length > 4 ? 52 : 70}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 160, 104); g.fillStyle = '#1a3aa0'; g.fillRect(30, 166, 260, 4);
      t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; signTex.set(text, t); }
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: .45 });
    [1, -1].forEach(sd => { const p = new THREE.Mesh(new THREE.PlaneGeometry(.5, .31), m); p.position.set(x + sd * .012, y, z - .33); p.rotation.y = sd * Math.PI / 2; root.add(p); });
    box('steelG', x - .01, x + .01, y - .16, y + .16, z - .59, z - .07);   // 간판 판 두께
    box('white', x - .03, x + .03, y - .18, y + .18, z - .08, z);   // 벽 브래킷
  };
  const cyl = (key, x, y, z, r, h, r2 = r, seg = Math.max(r, r2) < .05 ? 6 : Math.max(r, r2) < .1 ? 8 : 12) => {   // 성능 7차: 작은 원기둥은 면 수를 줄인다 (지름 10cm 미만 6각 · 20cm 미만 8각)
  const g = new THREE.CylinderGeometry(r2, r, h, seg); g.translate(x, y + h / 2, z); G(key, g); };
  // 라디에이터: 세로 리브 + 상하 헤더관 + 받침다리
  // 라디에이터 핀(성능 7차): 옆 두 면과 방 쪽(-z) 면만 — 위아래 끝은 레일 속, +z 는 벽 쪽이라 안 보인다 (12 → 6 삼각형)
  const radFin = (x1, x2, y1, y2, z1, z2) => { const g = uvBox(x2 - x1, y2 - y1, z2 - z1, UVM.white || 1), I = g.index.array; g.setIndex([...I.slice(0, 12), ...I.slice(30, 36)]); g.clearGroups(); g.translate((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2); G('white', g); };
  // 창 아래 라디에이터는 교실 가구를 다 놓은 뒤에 단다 — 창가 싱크대 · 수납장 · 선반이 있는 특별실에서 가구 속을 파고들던 것 (radQ: 교실 하나 동안 모아 둔다)
  const radMark = () => ({ g: new Map([...geo].map(([k, l]) => [k, l.length])), c: col.length });
  const RAD_OK = new Set(['clsCurtain', 'bcCurtain', 'leather', 'deco', 'trc0', 'trc1', 'trc2', 'trc3', 'wear', 'streak', 'grime']);   // 커튼 · 바닥 · 얼룩은 라디에이터 앞에 있어도 된다
  const radFlush = mk => { const q = radQ; radQ = null; if (!q) return;
    const hit = (a, b) => a.x1 < b.x2 - .005 && a.x2 > b.x1 + .005 && a.y1 < b.y2 - .005 && a.y2 > b.y1 + .005 && a.z1 < b.z2 - .005 && a.z2 > b.z1 + .005;
    const others = [];
    for (const [k, l] of geo) { if (RAD_OK.has(k)) continue; for (let i = mk.g.get(k) || 0; i < l.length; i++) { const g = l[i]; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; others.push({ x1: b.min.x, x2: b.max.x, y1: b.min.y, y2: b.max.y, z1: b.min.z, z2: b.max.z }); } }
    for (let i = mk.c; i < col.length; i++) others.push(col[i]); others.push(...ghosts.splice(0));
    for (const a of q) { const B = { x1: a[0], x2: a[1], y1: a[2] + .03, y2: a[2] + .6, z1: a[3], z2: a[4] }; if (!others.some(o => hit(B, o))) radiator(...a); } };
  const radiator = (xa, xb, y, za, zb) => { if (radQ) { radQ.push([xa, xb, y, za, zb]); return; } for (let x = xa; x <= xb; x += .065) radFin(x - .022, x + .022, y + .05, y + .58, za, zb); box('white', xa, xb, y + .55, y + .6, za + .01, zb - .01); box('white', xa, xb, y + .03, y + .08, za + .01, zb - .01); [xa + .05, xb - .05].forEach(x => box('alu', x - .015, x + .015, y - .15, y + .03, (za + zb) / 2 - .015, (za + zb) / 2 + .015)); };
  // 캐비닛: 받침 + 몸체 + 문짝 2~4(틈) + 손잡이 + 상판 — front: 앞면 방향 ('x+','x-','z+','z-')
  const cabinetD = (x1, x2, z1, z2, y, h, key, front, glassTop = false) => {
    box(key, x1 + .01, x2 - .01, y + .08, y + h - .03, z1 + .01, z2 - .01, { solid: true }); box('rubber', x1 + .03, x2 - .03, y, y + .08, z1 + .03, z2 - .03); box(key, x1, x2, y + h - .03, y + h, z1, z2);
    const alongX = front[0] === 'z', len = alongX ? x2 - x1 : z2 - z1, n = Math.max(2, Math.round(len / .5)), fs = front[1] === '+' ? 1 : -1;
    const fx = front[0] === 'x' ? (fs > 0 ? x2 : x1) : 0, fz = front[0] === 'z' ? (fs > 0 ? z2 : z1) : 0;
    for (let k = 0; k <= n; k++) { const t = (alongX ? x1 : z1) + k * len / n;   // 문짝 틈 (어두운 줄)
      if (alongX) box('rubber', t - .004, t + .004, y + .1, y + h - .05, Math.min(fz, fz + fs * .006), Math.max(fz, fz + fs * .006)); else box('rubber', Math.min(fx, fx + fs * .006), Math.max(fx, fx + fs * .006), y + .1, y + h - .05, t - .004, t + .004); }
    box('rubber', alongX ? x1 : Math.min(fx, fx + fs * .006), alongX ? x2 : Math.max(fx, fx + fs * .006), y + h * .45 - .004, y + h * .45 + .004, alongX ? Math.min(fz, fz + fs * .006) : z1, alongX ? Math.max(fz, fz + fs * .006) : z2);   // 상 · 하 칸 나눔
    for (let k = 0; k < n; k++) { const t = (alongX ? x1 : z1) + (k + .5) * len / n + (k % 2 ? -.12 : .12) * len / n;   // 손잡이
      [y + h * .45 + .12, y + h * .45 - .12].forEach(hy => alongX ? box('alu', t - .01, t + .01, hy - .05, hy + .05, Math.min(fz, fz + fs * .03), Math.max(fz, fz + fs * .03)) : box('alu', Math.min(fx, fx + fs * .03), Math.max(fx, fx + fs * .03), hy - .05, hy + .05, t - .01, t + .01)); }
    if (glassTop) alongX ? box('glass', x1 + .03, x2 - .03, y + h * .48, y + h - .06, Math.min(fz, fz + fs * .01), Math.max(fz, fz + fs * .01)) : box('glass', Math.min(fx, fx + fs * .01), Math.max(fx, fx + fs * .01), y + h * .48, y + h - .06, z1 + .03, z2 - .03);
  };
  // 교실 뒤 개인 사물함: 3단 × n열 칸 · 칸마다 문 틈 · 이름표 · 손잡이
  // 철제(회색 소부 도장) — 문짝 그림(틈 · 갤러리 · 명찰 · 잠금 고리 · 찌그러짐)은 앞면 판 한 장에 칸마다 텍스처 1칸씩 (8 × 2 변형)
  const lockerWall = (x, zA, zB, y, h) => { const n = Math.round((zB - zA) / .36);
    if (RM3 && !(n % 2)) { const cw = (zB - zA) / n, open = hsh(x, zA, 221) < .55 ? 1 + ((hsh(x, zA, 222) * (n / 2 - 2)) | 0) : -1, lk = new Set([.3, .75].map((f, k) => { const i = Math.floor(n / 2 * f); return i === open ? i + 1 : i; }));   // lk = 여닫을 수 있는 묶음 (roomLife.js) · 2열 × 3단 묶음을 이어 놓는다 · 반에 따라 한 칸은 문이 덜 닫혔다
      for (let i = 0; i < n / 2; i++) { const z = zA + (2 * i + 1) * cw; rm(i === open ? 'LOCKO' : 'LOCK', x - .21, y, z, -HP, { v: [cw / .35769, h / 1.2, 1], life: i !== open && lk.has(i) }); if (i === open) rm('LOCKD', x - .21 - .196, y + .8 * h / 1.2, z - cw, -HP - .35 - hsh(x, zA, 223) * .5); }
      return muteR(() => lockerBox(x, zA, zB, y, h, n)); }
    return lockerBox(x, zA, zB, y, h, n); };
  const lockerBox = (x, zA, zB, y, h, n) => { box('lockerS', x - .42, x, y, y + h, zA, zB, { solid: true });
    { const g = new THREE.PlaneGeometry(zB - zA, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * n / 8, uv.getY(i) * 3 / 2);
      g.rotateY(-Math.PI / 2); g.translate(x - .422, y + h / 2, (zA + zB) / 2); G('lockerF', g); }
    for (let r = 0; r < 3; r++) for (let k = 0; k < n; k++) { const za = zA + k * (zB - zA) / n, zb = za + (zB - zA) / n, ya = y + r * h / 3, fx = x - .42;
      box('alu', fx - .03, fx, ya + h / 6 - .02, ya + h / 6 + .02, zb - .075, zb - .055); } };   // 손잡이만 입체
  // 교탁: 앞판 · 옆판 · 경사 상판 · 안쪽 선반
  const LT = RM3 ? .12 : -.12;   // 상판 기울기: 모델은 교사(칠판) 쪽으로 낮다 (옛 상자는 반대였다)
  const lectern = (x, z, y) => { rm('LECT', x, y, z, HP); muteR(() => { box('lectern', x - .3, x + .3, y, y + .95, z - .45, z - .42, { solid: true }); box('lectern', x - .3, x + .3, y, y + .95, z + .42, z + .45); box('lectern', x - .33, x - .3, y, y + .98, z - .45, z + .45); box('lectern', x - .3, x + .3, y + .45, y + .48, z - .42, z + .42);
    const g = uvBox(.66, .04, .96, UVM.lectern); g.rotateZ(-.12); g.translate(x, y + 1.0, z); G('lectern', g); }); col.push({ x1: x - .33, x2: x + .33, z1: z - .45, z2: z + .45, y1: y, y2: y + 1.05 });
    // 경사 상판 위 (상판 기울기 그대로): 출석부(녹색 하드커버 + 흰 이름표) · 분필통(양철 원통 + 분필 몇 자루) · 지시봉(은색 안테나식)
    const onTop = (key, gg, dx, h, dz) => { gg.translate(dx, .02 + h / 2, dz); gg.rotateZ(LT); gg.translate(x, y + 1.0, z); G(key, gg); };
    onTop('book2', uvBox(.24, .022, .32, 1), -.02, .022, -.26); onTop('white', uvBox(.1, .003, .06, 1), -.02, .046, -.26);
    onTop('alu', new THREE.CylinderGeometry(.035, .035, .09, 10), .02, .09, .3);
    [[-.012, .01], [.01, -.008], [.004, .012]].forEach(([a, b], i) => onTop(i === 1 ? 'recycY' : 'white', new THREE.CylinderGeometry(.005, .005, .1, 5), .02 + a, .1 + .03, .3 + b));
    { const p = new THREE.CylinderGeometry(.004, .007, .62, 6); p.rotateX(Math.PI / 2); p.rotateY(.08); onTop('alu', p, .22, .014, 0); } };
  // 사무용 회전의자: 쿠션 · 등받이 · 가스 실린더 · 5발 받침 · 바퀴
  //   face: 1 · 0 = -z 를 보고, -1 = +z, 'x+' · 'x-' = 그쪽을 보고 앉는다
  const officeChair = (x, z, y, face = 0) => { if (RM3 && !muteG && !rmHold) { rm('STF_CHAIR', x, y, z, (face === 'x+' ? HP : face === 'x-' ? -HP : face >= 0 ? Math.PI : 0) + (hsh(x, z, 231) - .5) * .5); return muteR(() => officeChair(x, z, y, face)); } if (face === 'x+' || face === 'x-') return officeChairX(x, z, y, face === 'x+' ? 1 : -1); seat(x, y + .5, z, face >= 0 ? 0 : Math.PI, 'officeChair'); box('rubber', x - .23, x + .23, y + .42, y + .5, z - .23, z + .23); const bz = z + (face >= 0 ? .2 : -.2); box('rubber', x - .21, x + .21, y + .55, y + .95, Math.min(bz, bz + .05), Math.max(bz, bz + .05)); box('alu', x - .02, x + .02, y + .48, y + .6, bz - .02, bz + .02);
    chairLegs(x, z, y); };
  const chairLegs = (x, z, y) => { cyl('alu', x, y + .08, z, .025, .34); for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5, g = new THREE.BoxGeometry(.3, .03, .04); g.translate(.15, 0, 0); g.rotateY(a); g.translate(x, y + .08, z); G('rubber', g); cyl('rubber', x + Math.cos(a) * .29, y, z - Math.sin(a) * .29, .025, .05); } };
  const officeChairX = (x, z, y, s) => { seat(x, y + .5, z, FACE_YAW[s > 0 ? 'x+' : 'x-'], 'officeChair'); box('rubber', x - .23, x + .23, y + .42, y + .5, z - .23, z + .23); const bx = x - s * .2; box('rubber', Math.min(bx, bx - s * .05), Math.max(bx, bx - s * .05), y + .55, y + .95, z - .21, z + .21); box('alu', bx - .02, bx + .02, y + .48, y + .6, z - .02, z + .02); chairLegs(x, z, y); };
  // 침대: 철제 프레임 다리 · 매트리스 · 베개 · 머리 쪽 파이프
  const bed = (x1, x2, z, y) => { [[x1 + .05, z - .42], [x1 + .05, z + .42], [x2 - .05, z - .42], [x2 - .05, z + .42]].forEach(([x, zz]) => cyl('alu', x, y, zz, .02, .4)); box('alu', x1, x2, y + .36, y + .4, z - .44, z + .44);
    box('white', x1 + .02, x2 - .02, y + .4, y + .56, z - .43, z + .43, { solid: true }); box('porc', x2 - .45, x2 - .1, y + .56, y + .66, z - .3, z + .3); box('alu', x2 - .03, x2, y + .4, y + .95, z - .44, z + .44); box('alu', x2 - .03, x2, y + .9, y + .95, z - .44, z + .44); col.push({ x1, x2, z1: z - .45, z2: z + .45, y1: y, y2: y + .6 }); };
  // 과학 실험대: 하부장(문짝) · 검은 레진 상판 · 개수대 · 꺾인 수전 · 가스 꼭지
  const labTable = (x, z, y) => { cabinetD(x - .7, x + .7, z - .9, z + .9, y, .85, 'white', 'x+'); box('rubber', x - .72, x + .72, y + .85, y + .9, z - .92, z + .92); box('screen', x - .2, x + .2, y + .86, y + .905, z - .2, z + .2);
    cyl('alu', x, y + .9, z + .32, .015, .3); box('alu', x - .015, x + .015, y + 1.17, y + 1.2, z + .1, z + .33); [-.45, .45].forEach(dz => cyl('red', x + .5, y + .9, z + dz, .02, .06)); };
  // 업라이트 피아노: 몸체 · 건반대 · 흰/검은 건반 · 뚜껑 · 다리
  const upright = (x, z, y, front) => { if (RM3 && !muteG) { rm('PIANO', x, y, z, front * HP); rm('BENCHP', x + front * .78, y, z + .04, front * HP + .08); return muteR(() => upright(x, z, y, front)); } const fs = front; box('screen', x - .3, x + .3, y, y + 1.25, z - .75, z + .75, { solid: true }); box('screen', x - .3 + (fs > 0 ? .3 : -.1), x + .3 + (fs > 0 ? .1 : -.3), y + .7, y + .78, z - .72, z + .72);
    for (let k = 0; k < 36; k++) { const kz = z - .7 + k * .039; box('white', fs > 0 ? x + .3 : x - .45, fs > 0 ? x + .45 : x - .3, y + .78, y + .8, kz, kz + .035); if ([1, 2, 4, 5, 6].includes(k % 7)) box('screen', fs > 0 ? x + .3 : x - .38, fs > 0 ? x + .38 : x - .3, y + .8, y + .83, kz - .01, kz + .012); }
    box('screen', x - .32, x + .32, y + 1.25, y + 1.28, z - .77, z + .77); [-.7, .7].forEach(dz => box('screen', fs > 0 ? x + .3 : x - .45, fs > 0 ? x + .45 : x - .3, y, y + .7, z + dz - .03, z + dz + .03)); };
  // 양변기: 받침 · 도기 몸통 · 시트 · 물탱크 — 벽(+x 또는 -x)에 붙는다
  const toilet = (x, z, y, wallSide) => { const s = wallSide; cyl('porc', x, y, z, .17, .4, .2, 16); box('rubber', x - .2, x + .2, y + .4, y + .43, z - .2, z + .2); box('porc', x + s * .2, x + s * .38, y + .4, y + .8, z - .2, z + .2); box('alu', x + s * .25, x + s * .3, y + .8, y + .82, z + .1, z + .15); col.push({ x1: x - .22, x2: x + .22, z1: z - .22, z2: z + .22, y1: y, y2: y + .5 }); };
  // 세면대: 도기 볼 + 받침 기둥 + 수전 + 거울
  // 세면대 (서 · 동쪽 벽에 붙는 것): 볼이 벽에서 x 방향으로 나온다
  const sinkPedX = (x, z, y, wallX, mirror = true) => { const s = Math.sign(x - wallX) || 1; cyl('porc', x, y, z, .07, .7, .09, 12); box('porc', Math.min(wallX, x + s * .22), Math.max(wallX, x + s * .22), y + .72, y + .86, z - .28, z + .28); box('screen', x - .12, x + .12, y + .82, y + .861, z - .2, z + .2);
    cyl('alu', wallX + s * .06, y + .86, z, .015, .16); box('alu', Math.min(wallX + s * .06, wallX + s * .16), Math.max(wallX + s * .06, wallX + s * .16), y + 1.0, y + 1.02, z - .012, z + .012); if (mirror) box('glass', Math.min(wallX, wallX + s * .01), Math.max(wallX, wallX + s * .01), y + 1.15, y + 1.75, z - .3, z + .3); col.push({ x1: Math.min(wallX, x + s * .25), x2: Math.max(wallX, x + s * .25), z1: z - .3, z2: z + .3, y1: y, y2: y + .9, noSurf: true }); };   // noSurf: 세면대는 물건 놓는 자리가 아니다 (보건 교사 녹음기가 세면대 속에 놓였다)
  const sinkPed = (x, z, y, wallZ, mirror = true) => { const s = Math.sign(z - wallZ) || 1; cyl('porc', x, y, z, .07, .7, .09, 12); box('porc', x - .28, x + .28, y + .72, y + .86, Math.min(wallZ, z + s * .22), Math.max(wallZ, z + s * .22)); box('screen', x - .2, x + .2, y + .82, y + .861, Math.min(z - .12, z + .12), Math.max(z - .12, z + .12));
    cyl('alu', x, y + .86, wallZ + s * .06, .015, .16); box('alu', x - .012, x + .012, y + 1.0, y + 1.02, Math.min(wallZ + s * .06, wallZ + s * .16), Math.max(wallZ + s * .06, wallZ + s * .16)); if (mirror) box('glass', x - .3, x + .3, y + 1.15, y + 1.75, Math.min(wallZ, wallZ + s * .01), Math.max(wallZ, wallZ + s * .01)); col.push({ x1: x - .3, x2: x + .3, z1: Math.min(wallZ, z + s * .25), z2: Math.max(wallZ, z + s * .25), y1: y, y2: y + .9, noSurf: true }); };
  // 2도어 가정용 냉장고 (x 방향 벽용): xb = 벽 쪽 면, xf = 문 쪽 면 · 위 냉동실 1/3 · 문 틈 고무 · 세로 손잡이 · 아래 통풍 그릴 (예전: 흰 상자 하나)
  const fridgeX = (xb, xf, z1, z2, y, h = 1.6) => { if (RM3 && !muteG && !rmHold) { rm('STF_FRIDGE', xb + Math.sign(xf - xb) * .31, y, (z1 + z2) / 2, Math.sign(xf - xb) * HP, { v: [Math.min(1.12, (z2 - z1) / .62), h / 1.606, 1] }); return muteR(() => fridgeX(xb, xf, z1, z2, y, h)); } const s = Math.sign(xf - xb), a = Math.min(xb, xf), b = Math.max(xb, xf), yd = y + h * .64, f0 = xf - s * .04;
    box('white', a, b, y + .08, y + h, z1, z2, { solid: true }); box('rubber', Math.min(f0, xf - s * .03), Math.max(f0, xf - s * .03), y, y + .08, z1 + .02, z2 - .02);   // 몸체 · 걸레받이 그릴
    box('porc', Math.min(xf, xf + s * .035), Math.max(xf, xf + s * .035), y + .1, yd - .008, z1 + .01, z2 - .01); box('porc', Math.min(xf, xf + s * .035), Math.max(xf, xf + s * .035), yd + .008, y + h - .01, z1 + .01, z2 - .01);   // 냉장실 · 냉동실 문 (문 틈 16mm)
    box('rubber', Math.min(xf, xf + s * .02), Math.max(xf, xf + s * .02), yd - .008, yd + .008, z1 + .02, z2 - .02);
    [[y + .55, yd - .1], [yd + .1, y + h - .12]].forEach(([p, q]) => { box('alu', Math.min(xf + s * .035, xf + s * .06), Math.max(xf + s * .035, xf + s * .06), p, q, z2 - .09, z2 - .065); box('alu', Math.min(xf + s * .035, xf + s * .05), Math.max(xf + s * .035, xf + s * .05), p, p + .02, z2 - .09, z2 - .065); box('alu', Math.min(xf + s * .035, xf + s * .05), Math.max(xf + s * .035, xf + s * .05), q - .02, q, z2 - .09, z2 - .065); });   // 세로 손잡이 (받침 2)
  };
  // 복사기: 하부 급지 서랍 2단 · 본체 · 원고 덮개 · 조작판
  const copier = (x1, x2, z1, z2, y) => { box('white', x1, x2, y, y + .5, z1, z2, { solid: true }); for (let k = 1; k <= 2; k++) box('rubber', x1 - .005, x2 + .005, y + k * .17 - .005, y + k * .17, z1 - .005, z2 + .005); box('white', x1 + .03, x2 - .03, y + .5, y + .95, z1 + .03, z2 - .03); box('rubber', x1, x2, y + .95, y + 1.0, z1, z2); box('screen', x1 + .05, x1 + .3, y + .92, y + .96, z1 - .03, z1 + .1); box('rubber', x1 + .05, x2 - .05, y + .62, y + .64, z1 + .03 - .1, z1 + .03); };
  // ── 단서 배치: 쪽지(story.js NOTES id) · 증언 카세트(voice/<id>.mp3) — 실제 놓인 표면 높이(y) 위에 ──
  const clueNote = (id, x, y, z, f, ry = 0) => { const g = new THREE.BoxGeometry(.21, .004, .3); g.rotateY(ry); g.translate(x, y + .004, z); G('white', g); props.push({ kind: 'note', id, label: '쪽지 읽기', x, y: y + .1, z, floor: f }); };
  const clueTape = (id, x, y, z, f) => { box('screen', x - .13, x + .13, y, y + .07, z - .075, z + .075); box('red', x + .03, x + .07, y + .07, y + .085, z + .03, z + .06); props.push({ kind: 'tape', id, label: '녹음기 재생', x, y: y + .1, z, floor: f }); };
  // 코르크 게시판: 알루미늄 테두리 + 압정으로 꽂힌 공지 · 시간표 종이 (x 방향 벽용 / z 방향 벽용)
  const corkBoard = (xa, xb, ya, yb, z, side) => { const t = .02, zz = side > 0 ? [z, z + t] : [z - t, z]; box('cork', xa, xb, ya, yb, ...zz); box('alu', xa - .03, xb + .03, ya - .03, ya, zz[0], zz[1] + .01); box('alu', xa - .03, xb + .03, yb, yb + .03, zz[0], zz[1] + .01); box('alu', xa - .03, xa, ya, yb, zz[0], zz[1] + .01); box('alu', xb, xb + .03, ya, yb, zz[0], zz[1] + .01);
    for (let k = 0, x = xa + .15; x < xb - .3; k++, x += .32 + br() * .25) { const w = .21, h = .28 + br() * .05, y = ya + .15 + br() * (yb - ya - .55), zf = side > 0 ? zz[1] : zz[0] - .003; if (MAINB) deco09(8 + ((k + Math.round(xa * 7)) % 8 + 8) % 8, x + w / 2, y + h / 2, zf + side * .003, w, h, side > 0 ? 'z+' : 'z-'); else box(k % 5 === 2 ? 'book3' : 'white', x, x + w, y, y + h, Math.min(zf, zf + side * .003), Math.max(zf, zf + side * .003)); box('red', x + w / 2 - .01, x + w / 2 + .01, y + h - .03, y + h - .01, Math.min(zf, zf + side * .008), Math.max(zf, zf + side * .008)); } };
  const corkBoardZ = (x, side, za, zb, ya, yb) => { wallDeco.push({ id: 'cork', x1: x - .05, x2: x + .05, y1: ya, y2: yb, z1: za, z2: zb }); const t = .02, xx = side > 0 ? [x, x + t] : [x - t, x]; box('cork', ...xx, ya, yb, za, zb); [[ya - .03, ya], [yb, yb + .03]].forEach(([a, b]) => box('alu', xx[0], xx[1] + .01, a, b, za - .03, zb + .03));
    for (let k = 0, z = za + .15; z < zb - .3; k++, z += .32 + br() * .25) { const w = .21, h = .28 + br() * .05, y = ya + .15 + br() * (yb - ya - .55), xf = side > 0 ? xx[1] : xx[0] - .003; if (MAINB) deco09(8 + ((k + Math.round(za * 7)) % 8 + 8) % 8, xf + side * .003, y + h / 2, z + w / 2, w, h, side > 0 ? 'x+' : 'x-'); else box(k % 4 === 1 ? 'book3' : 'white', Math.min(xf, xf + side * .003), Math.max(xf, xf + side * .003), y, y + h, z, z + w); } };
  // 응접 소파: 좌판 쿠션 · 등받이 · 팔걸이 · 다리
  const sofa = (x1, x2, z1, z2, y, backSide) => { box('rubber', x1, x2, y + .12, y + .42, z1, z2, { solid: true }); [x1, x2 - .14].forEach(x => box('rubber', x, x + .14, y + .12, y + .62, z1, z2)); const bz = backSide > 0 ? z2 - .16 : z1; box('rubber', x1, x2, y + .42, y + .82, bz, bz + .16); for (let k = 1; k < 3; k++) { const x = x1 + k * (x2 - x1) / 3; box('screen', x - .004, x + .004, y + .42, y + .45, z1 + .02, z2 - .02); } [[x1 + .05, z1 + .05], [x2 - .05, z1 + .05], [x1 + .05, z2 - .05], [x2 - .05, z2 - .05]].forEach(([x, z]) => cyl('screen', x, y, z, .02, .12)); };

  // 벽 + 개구부 (x 방향 벽): 개구부 목록 [{a,b,y1,y2}] 사이만 채운다
  const wallX = (key, xa, xb, z1, z2, y0, ops = [], o = {}) => {
    const H = S.FH - S.slab; let cur = xa; ops = ops.slice().sort((p, q) => p.a - q.a);
    for (const op of ops) { box(key, cur, op.a, y0, y0 + H, z1, z2, { solid: true, ...o }); box(key, op.a, op.b, y0, y0 + op.y1, z1, z2, { solid: op.y1 > .3, ...o }); box(key, op.a, op.b, y0 + op.y2, y0 + H, z1, z2, o); cur = op.b; }
    box(key, cur, xb, y0, y0 + H, z1, z2, { solid: true, ...o });
  };
  const wallZ = (key, x1, x2, za, zb, y0, ops = [], o = {}) => {
    const H = S.FH - S.slab; let cur = za; ops = ops.slice().sort((p, q) => p.a - q.a);
    for (const op of ops) { box(key, x1, x2, y0, y0 + H, cur, op.a, { solid: true, ...o }); box(key, x1, x2, y0, y0 + op.y1, op.a, op.b, { solid: op.y1 > .3, ...o }); box(key, x1, x2, y0 + op.y2, y0 + H, op.a, op.b, o); cur = op.b; }
    box(key, x1, x2, y0, y0 + H, cur, zb, { solid: true, ...o });
  };
  // 내부 벽 마감: 하부 1.2m 녹색 징두리 + 상부 아이보리 (얇은 판을 벽 앞에 붙인다)
  const finishX = (xa, xb, z, side, y0, ops = [], HI = S.CEIL) => {
    const t = .012, z1 = side > 0 ? z : z - t, z2 = side > 0 ? z + t : z;
    let cur = xa; ops = ops.slice().sort((p, q) => p.a - q.a);
    const seg = (a, b, lo, hi) => { if (hi > 1.2) { box('wall', a, b, y0 + Math.max(lo, 1.2), y0 + hi, z1, z2); } if (lo < 1.2) box('wain', a, b, y0 + lo, y0 + Math.min(1.2, hi), z1, z2); };
    for (const op of ops) { seg(cur, op.a, 0, HI); seg(op.a, op.b, 0, op.y1); seg(op.a, op.b, op.y2, HI); cur = op.b; }
    seg(cur, xb, 0, HI);
    box('skirt', xa, xb, y0, y0 + .12, side > 0 ? z + t : z - t - .015, side > 0 ? z + t + .015 : z - t);   // 걸레받이 (진회녹색 PVC 12cm)
  };

  const finishZ = (x, side, za, zb, y0) => {   // z 방향 벽 내부 마감
    const t = .012, x1 = side > 0 ? x : x - t, x2 = side > 0 ? x + t : x;
    box('wall', x1, x2, y0 + 1.2, y0 + S.FH - S.slab, za, zb); box('wain', x1, x2, y0, y0 + 1.2, za, zb);
    box('skirt', side > 0 ? x + t : x - t - .015, side > 0 ? x + t + .015 : x - t, y0, y0 + .12, za, zb);
  };
  const { zS, zN } = LY, T = S.outer;
  const isSt = r => r.kind === 'stair' || r.kind === 'cstair';
  const SG = r => { const zA = r.kind === 'cstair' ? .45 : zN + 2.8, zB = zA + 12 * .3; return { zA, zB, zL: Math.min(zS, zB + 1.6) }; };   // 계단 한 비행 12단 (단 너비 0.3m) · 중간참 1.6m
  for (let f = 0; f < S.floors; f++) {
    const y0 = yf(f), top = y0 + S.FH;
    // 슬래브 (구조) + 바닥 마감 + 반자(천장) + 보
    // 계단실(층 참 남쪽 zA~zS)은 슬래브 · 반자 · 보행면을 비워 둔다 → 위아래 계단이 이어져 보인다
    const cuts = LY.rooms.filter(isSt);
    const spans = []; { let cx = -LY.L / 2 - T; cuts.forEach(r => { spans.push([cx, r.x1]); cx = r.x2; }); spans.push([cx, LY.L / 2 + T]); }
    spans.forEach(([a, b]) => { if (b - a < .01) return;
      box('conc', a, b, y0 - S.slab, y0, zN - T, zS + T);
      box('terr', Math.max(a, -LY.L / 2), Math.min(b, LY.L / 2), y0, y0 + .006, zN, -S.wall / 2);   // 복도 바닥 마감: 인조석 물갈기 (노출 콘크리트 대신 — 1970~90년대 학교 복도 표준)
      box('ceil', Math.max(a, -LY.L / 2), Math.min(b, LY.L / 2), y0 + S.CEIL, y0 + S.CEIL + .02, zN, zS);
      walk.push({ x1: Math.max(a, -LY.L / 2), x2: Math.min(b, LY.L / 2), z1: zN, z2: zS, h: () => y0, f }); });
    cuts.forEach(r => { const { zA, zL } = SG(r); box('conc', r.x1, r.x2, y0 - S.slab, y0, zN - T, zA); walk.push({ x1: r.x1, x2: r.x2, z1: zN, z2: zA, h: () => y0, f }); if (f === 0) box('conc', r.x1, r.x2, y0 - S.slab, y0, zA, zL);
      if (zL < zS) { box('conc', r.x1, r.x2, y0 - S.slab, y0, zL, zS + T); box('ceil', r.x1, r.x2, y0 + S.CEIL, y0 + S.CEIL + .02, zL, zS); walk.push({ x1: r.x1, x2: r.x2, z1: zL, z2: zS, h: () => y0, f }); }
      box('ceil', r.x1, r.x2, y0 + S.CEIL, y0 + S.CEIL + .02, zN, zA); });
    // 기둥 (500×500) — 교실 경계마다 외벽 · 복도벽 라인에
    LY.rooms.forEach(r => [r.x1, r.x2].forEach(x => [zS + T / 2, 0].forEach(z => box('conc', x - .25, x + .25, y0 + .003, top - S.slab, z - .25, z + .25, { solid: true }))));
    // 본관: 실내로 튀어나온 기둥도 벽과 같이 미장 · 도장 (상부 아이보리 · 하부 녹색 징두리 · 걸레받이) — 노출 콘크리트 기둥이 복도 · 교실에 나무 기둥처럼 보이던 것
    if (MAINB) { const clad = (xa, xb, za, zb, o) => { box('wall', xa, xb, y0 + 1.2, y0 + S.CEIL, za, zb); box('wain', xa, xb, y0 + .003, y0 + 1.2, za, zb); box('skirt', xa - .015, xb + .015, y0 + .003, y0 + .12, o < 0 ? za - .015 : za, o > 0 ? zb + .015 : zb); },
        xs = [...new Set(LY.rooms.flatMap(r => [r.x1, r.x2]))];   // 양 끝 계단실 모서리 기둥 · 현관 · 계단실 안쪽 면까지 전부 (돌 무늬 기둥이 남아 있던 것)
      xs.forEach(x => { clad(x - .262, x + .262, -.262, -S.wall / 2, -1); clad(x - .262, x + .262, S.wall / 2, .262, 1); clad(x - .262, x + .262, zS - .112, zS, -1); }); }
    // 외벽: 남측(교실 창 띠) · 북측(복도 창) · 동서 마구리
    const winsS = [], winsN = [];
    LY.rooms.forEach(r => {
      if (r.kind === 'class') { winsS.push({ a: r.x1 + .6, b: r.x2 - .6, y1: .9, y2: 2.4 }); winsN.push({ a: r.x1 + 1.5, b: r.x2 - 1.5, y1: 1.1, y2: 2.3 }); }
      else if (isSt(r)) winsS.push({ a: r.x1 + 1.5, b: r.x2 - 1.5, y1: f === 0 ? 2.6 : .3 + 1.8, y2: 3.0 });
      else if (r.kind === 'core' && f === 1 && opt.bridge) {}   // 2층 코어 북쪽: 구름다리 출입구
      else if (r.kind === 'core' && f === 0) {}   // 1층 코어 북쪽: 현관 유리문 (창을 겹쳐 두면 유리문 자리가 벽 · 벽돌로 막혀 보였다)
      else winsN.push({ a: r.x1 + 1.5, b: r.x2 - 1.5, y1: 1.5, y2: 2.3 });
    });
    // 1층 중앙 현관 (북측 = 운동장 반대편 주출입구, 남측은 교실)
    const core = LY.rooms.find(r => r.kind === 'core');
    if (f === 0) winsN.push({ a: core.x1 + ENT_IN, b: core.x2 - ENT_IN, y1: 0, y2: ENT_H, door: true });
    winsN.push({ a: ELX - .62, b: ELX + .62, y1: 0, y2: 2.15, door: true, elev: true });   // 엘리베이터 승강장 출입구
    if (f === 1 && opt.bridge) { winsN.push({ a: core.x1 + 2.6, b: core.x2 - 2.6, y1: 0, y2: 2.4, door: true }); walk.push({ x1: core.x1 + 2.6, x2: core.x2 - 2.6, z1: zN - T - .05, z2: zN, h: () => y0, f }); }   // 구름다리 출입구 (2층)   // 엘리베이터 승강장 출입구 (rebuildGame 승강로)
    if (f === 0 && opt.southEntry) winsS.push({ a: core.x1 + ENT_IN, b: core.x2 - ENT_IN, y1: 0, y2: ENT_H, door: true });   // 운동장 · 정문 쪽 주출입구
    wallX('brick', -LY.L / 2 - T, LY.L / 2 + T, zS, zS + T, y0, winsS);
    wallX('brick', -LY.L / 2 - T, LY.L / 2 + T, zN - T, zN, y0, winsN.filter(w => !(w.a > core.x1 && w.b < core.x2 && !w.door && f === 0)));
    finishX(-LY.L / 2, LY.L / 2, zN, 1, y0, winsN);
    if (f === 0 && opt.endExits) [[-LY.L / 2, 1], [LY.L / 2, -1]].forEach(([x, sd]) => {   // 비상구 쪽 끝벽: 안쪽 마감도 문 자리를 비운다 (예전엔 마감벽이 문 뒤를 막았다)
      finishZ(x, sd, zN, zN + .3, y0); finishZ(x, sd, zN + 1.6, zS, y0); const t = .012, x1 = sd > 0 ? x : x - t, x2 = sd > 0 ? x + t : x; box('wall', x1, x2, y0 + 2.2, y0 + S.FH - S.slab, zN + .3, zN + 1.6); });
    else { finishZ(-LY.L / 2, 1, zN, zS, y0); finishZ(LY.L / 2, -1, zN, zS, y0); }
    LY.rooms.filter(isSt).forEach(r => finishX(r.x1, r.x2, zS, -1, y0, winsS.filter(w => w.a >= r.x1 && w.b <= r.x2), S.FH - S.slab));   // 복도 쪽 외벽 안쪽 마감 (벽돌이 실내에 드러나지 않게)
    const exitOps = f === 0 && opt.endExits ? [{ a: zN + .3, b: zN + 1.6, y1: 0, y2: 2.2 }] : [];
    wallZ('brick', -LY.L / 2 - T, -LY.L / 2, zN - T, zS + T, y0, exitOps);
    wallZ('brick', LY.L / 2, LY.L / 2 + T, zN - T, zS + T, y0, exitOps);
    { const L2 = LY.L / 2 + T, o = .04;   // 외벽 장식: 층 슬래브 높이마다 청록 띠 (두께 .28) · 1층 화강석 걸레받이 (0.9m)
      if (f > 0) { box('band', -L2 - o, L2 + o, y0 - .16, y0 + .12, zS + T - .012, zS + T + o); box('band', -L2 - o, L2 + o, y0 - .16, y0 + .12, zN - T - o, zN - T + .012); box('band', -L2 - o, -L2, y0 - .16, y0 + .12, zN - T - o, zS + T + o); box('band', L2, L2 + o, y0 - .16, y0 + .12, zN - T - o, zS + T + o); }
      if (f === 0) { const sp = (a, b, z1, z2, X) => { box('plinth', a, b, 0, .9, z1, z2); const out = z1 > 0 ? 1 : -1; wallDecal('grime', a, b, 0, .9, out > 0 ? z2 : z1, out, 2); };   // + 밑동 흙때 · 백화
        const segs = (wins, z1, z2) => { let x = -L2; for (const w of wins.filter(q => q.door && q.y1 === 0).sort((p, q) => p.a - q.a)) { if (w.a > x) sp(x, w.a, z1, z2); x = Math.max(x, w.b); } if (x < L2) sp(x, L2, z1, z2); };
        segs(winsS, zS + T, zS + T + .03); segs(winsN, zN - T - .03, zN - T); if (!exitOps.length) { box('plinth', -L2 - .03, -L2, 0, .9, zN - T, zS + T); box('plinth', L2, L2 + .03, 0, .9, zN - T, zS + T); } } }
    if (exitOps.length) [-1, 1].forEach(sx => {   // 별관 양 끝 비상구: 바깥으로 열린 녹색 철문 · 비상구 유도등 · 문턱
      const xw = sx * (LY.L / 2 + T / 2);
      box('steelG', xw - .16, xw + .16, 2.2, 2.28, zN + .25, zN + 1.65); [zN + .3, zN + 1.6].forEach(z => box('steelG', xw - .16, xw + .16, 0, 2.2, z - .04, z + .04));
      { const w = 1.22, hz = zN + .34;   // 문틀 기둥(±.04) 안쪽 개구부 1.22m 에 맞춘다 (예전 1.26: 기둥에 박혔다)
          // 비상구 철문 (닫힌 채 시작 · [E] 로 여닫는다 · 바깥으로 열린다)
        doors.push({ kind: 'swing', axisZ: true, mat: 'steelG', win: false, w, h: 2.196, t: .05, px: xw, py: 0, pz: hz, ox: 0, oz: w / 2, dir: sx, open: false,
          cx1: xw - .1, cx2: xw + .1, cz1: hz, cz2: hz + w, mx: xw - sx * .7, mz: zN + .95, label: '비상구 철문', floor: 0 }); }
      box('lamp', xw - sx * .2 - .2, xw - sx * .2 + .2, 2.32, 2.5, zN + .75, zN + 1.15); exitSign(sx * (LY.L / 2 - .05), y0 + 2.4, zN + .95, true);
      walk.push({ x1: Math.min(xw - .2, xw + sx * .2) - .2, x2: Math.max(xw - .2, xw + sx * .2) + .2, z1: zN + .3, z2: zN + 1.6, h: () => 0, f: 0 });
      props.push({ kind: 'room', label: '비상구', x1: sx < 0 ? -LY.L / 2 : LY.L / 2 - .5, x2: sx < 0 ? -LY.L / 2 + .5 : LY.L / 2, z1: zN + .3, z2: zN + 1.6, floor: 0, exit: true }); });
    // 창호 (알루미늄 미서기창 + 유리)
    [[winsS, zS + T / 2], [winsN, zN - T / 2]].forEach(([ws, z]) => ws.forEach(w => { if (w.door) return;
      // 2008 창호 교체: 은백색 알루미늄 이중창 (바깥 · 안 두 줄 미서기 레일 · 문틀 · 위 고정창 가로살) — 예전 단창 대신
      box('aluW', w.a, w.b, y0 + w.y1, y0 + w.y1 + .06, z - .07, z + .07); box('aluW', w.a, w.b, y0 + w.y2 - .06, y0 + w.y2, z - .07, z + .07);
      box('aluW', w.a - .001, w.a + .05, y0 + w.y1 + .06, y0 + w.y2 - .06, z - .07, z + .07); box('aluW', w.b - .05, w.b + .001, y0 + w.y1 + .06, y0 + w.y2 - .06, z - .07, z + .07);
      const nS = Math.max(1, Math.round((w.b - w.a) / 1.6)), sw = (w.b - w.a) / nS, tH = w.y2 - w.y1 > 1.2 ? .42 : 0;
      for (let k = 1; k < nS; k++) { const x = w.a + k * sw; box('aluW', x - .035, x + .035, y0 + w.y1 + .06, y0 + w.y2 - .06, z - .06, z + .06); }
      for (let k = 0; k < nS; k++) { const x = w.a + (k + .5) * sw, dz = k % 2 ? .035 : -.035; box('aluW', x - .025, x + .025, y0 + w.y1 + .06, y0 + w.y2 - .06 - tH, z + dz - .02, z + dz + .02); }   // 미서기 짝 맞춤 살 (바깥 · 안 짝이 번갈아)
      if (tH) box('aluW', w.a + .05, w.b - .05, y0 + w.y2 - tH - .04, y0 + w.y2 - tH + .01, z - .065, z + .065);   // 위 고정창 가로살
      box('glass', w.a + .05, w.b - .05, y0 + w.y1 + .06, y0 + w.y2 - .06, z - .046, z - .03); box('glass', w.a + .05, w.b - .05, y0 + w.y1 + .06, y0 + w.y2 - .06, z + .03, z + .046);   // 이중 유리 (바깥 짝 · 안 짝)
      moonWins.push({ a: w.a + .05, b: w.b - .05, y1: y0 + w.y1 + .06, y2: y0 + w.y2 - .06, z, out: z > 0 ? 1 : -1, f, y0, nS });   // 달빛 창 기둥용 (moonShafts.js)
      // 바깥 콘크리트 창대 (물끊기) · 상인방
      const out = z > 0 ? 1 : -1, zo = z + out * (T / 2);
      box('trim', w.a - .08, w.b + .08, y0 + w.y1 - .06, y0 + w.y1, Math.min(zo - out * .01, zo + out * .12), Math.max(zo - out * .01, zo + out * .12));
      const spd = MAINB && out > 0 && w.y1 > .6 && w.y1 < 1.2;   // 본관 남면: 창 밑 스팬드럴 패널 (연한 황토색 도장 판 · 위아래 줄눈) — 흰 벽면에 층마다 가로 리듬
      if (spd) { box('spand', w.a - .08, w.b + .08, y0 + .16, y0 + w.y1 - .06, zo - .01, zo + .025); box('rubber', w.a - .08, w.b + .08, y0 + .16, y0 + .175, zo, zo + .027); }
      if (f > 0) wallDecal('streak', w.a - .05, w.b + .05, y0 + .16, y0 + w.y1 - .06, zo + (spd ? .025 : 0), out, 1.6, (w.a * .37 + f * .21) % 1);   // 창대 밑 빗물 자국 (아래 층 띠 위까지)
      box('trim', w.a - .05, w.b + .05, y0 + w.y2, y0 + w.y2 + .12, Math.min(zo - out * .01, zo + out * .04), Math.max(zo - out * .01, zo + out * .04));
      if (f === 0 && w.y1 < 2) {   // 1층 방범창: 백색 철봉 (12cm 간격) + 가로 띠철 3줄 · 벽에 고정하는 귀 — 창대 위에 선다
        const g1 = zo + out * .035, g2 = zo + out * .055, za = Math.min(g1, g2), zb = Math.max(g1, g2), ya = y0 + w.y1 + .02, yb = y0 + w.y2 - .02;
        for (let x = w.a + .06; x < w.b - .03; x += .12) box('grille', x - .008, x + .008, ya, yb, za, zb);
        [ya + .04, (ya + yb) / 2, yb - .04].forEach(y => box('grille', w.a - .02, w.b + .02, y - .015, y + .015, Math.min(zo + out * .03, zo + out * .062), Math.max(zo + out * .03, zo + out * .062)));
        [w.a - .04, w.b + .04].forEach(x => box('grille', x - .02, x + .02, ya, yb, Math.min(zo - out * .005, g2), Math.max(zo - out * .005, g2))); } }));
    if (f === 0) {   // 현관 유리문 2짝 + 바람막이 캐노피
      const d = { a: core.x1 + ENT_IN, b: core.x2 - ENT_IN };
      box('alu', d.a, d.b, ENT_H - .1, ENT_H, zN - .2, zN - .1); [d.a, (d.a + d.b) / 2, d.b].forEach(x => box('alu', x - .04, x + .04, 0, ENT_H - .1, zN - .2, zN - .1));
      if (opt.bridge) for (let k = 0; k < 4; k++) { const lz = zN - T - 1.2 - k * 2.2; [d.a + .6, d.b - .6].forEach(x => { box('alu', x - .32, x + .32, 3.28, 3.32, lz - .14, lz + .14); box('extLamp', x - .3, x + .3, 3.25, 3.28, lz - .12, lz + .12); }); if (k % 2 === 0) { const pl = new THREE.PointLight(0xffeccc, 1.6, 9, 1.7); pl.position.set((d.a + d.b) / 2, 3.0, lz - 1.1); pl.userData.alwaysOn = true; root.add(pl); } }   // 현관 통로(구름다리 밑) 천장등: 건물 소등과 상관없이 밤새 켜진 보안등
      { const w = (d.b - d.a) / 2 - .08; [[d.a, 1], [d.b, -1]].forEach(([hx, sx]) => doors.push({ kind: 'swing', mat: 'alu', win: false, w, h: ENT_H - .104, t: .05, px: hx, py: 0, pz: zN - .15, ox: sx * (.04 + w / 2), oz: 0, dir: sx, open: false,
          cx1: Math.min(hx, hx + sx * w), cx2: Math.max(hx, hx + sx * w), cz1: zN - .2, cz2: zN - .1, mx: (d.a + d.b) / 2, mz: zN - .2, label: '현관 유리문', floor: 0, glassLeaf: true })); }
      if (!opt.bridge) box('conc', d.a - 1, d.b + 1, 3.0, 3.2, zN - 3.2, zN - T);   // 구름다리가 있으면 그것이 차양
      // 현관 위 교명판 · 출입등 2개
      { const c = document.createElement('canvas'); c.width = 1024; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#2a2622'; g.fillRect(0, 0, 1024, 160); g.fillStyle = '#d8c9a0'; g.font = 'bold 92px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(opt.signText || '서 린 고 등 학 교', 512, 84);
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const sg = new THREE.Mesh(new THREE.PlaneGeometry(4.6, .72), new THREE.MeshStandardMaterial({ map: t, roughness: .6, metalness: .3 })); sg.position.set((core.x1 + core.x2) / 2, 3.75, zN - T - .02); sg.rotation.y = Math.PI; if (!opt.bridge) root.add(sg); }
      // 구름다리가 현관 위를 덮는 건물: 교명판을 다리 밑(그늘 · 가려짐) 대신 현관 동쪽 벽기둥에 세로 현판으로 (눈높이, 다리 밖이라 마당 · 보도에서 보인다)
      if (opt.bridge) { const txt = opt.label || '본관', pl = canvasPlane(.56, 1.9, 128, 432, (g, W, H) => { g.fillStyle = '#2a2622'; g.fillRect(0, 0, W, H); g.strokeStyle = '#a89870'; g.lineWidth = 6; g.strokeRect(8, 8, W - 16, H - 16); g.fillStyle = '#d8c9a0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 50px serif'; const t = ('서린고' + txt).split(''); t.forEach((ch, i) => g.fillText(ch, W / 2, 40 + i * (H - 80) / (t.length - 1))); }, 'plaque_' + txt);
        const px = Math.abs(core.x2 - 1.25 - ELX) < 1.5 ? core.x1 + 1.25 : core.x2 - 1.25; box('trim', px - .32, px + .32, .52, 2.48, zN - T - .03, zN - T); pl.position.set(px, 1.5, zN - T - .035); pl.rotation.y = Math.PI; root.add(pl); }   // 현판이 승강로 자리(ELX ±1.05)에 걸리면 코어 반대쪽 벽기둥으로 (별관: 칸 출입구 한가운데 서 있던 것)
      [d.a - .6, d.b + .6].forEach(x => { box('alu', x - .1, x + .1, 2.55, 2.85, zN - T - .14, zN - T); box('extLamp', x - .08, x + .08, 2.58, 2.82, zN - T - .16, zN - T - .14); lights.push({ x, y: 2.6, z: zN - T - .6 }); });
      exitSign((d.a + d.b) / 2, ENT_H + .06, zN - T - .04);   // 현관 위 비상구 유도등
      mdl('security_camera_01', d.a - .3, opt.bridge ? 3.15 : 2.9, zN - T - .3, Math.PI);   // 현관 CCTV (바깥을 본다)
      props.push({ kind: 'mainDoor', label: '현관 유리문', x: (d.a + d.b) / 2, y: 1.1, z: zN - .15, floor: 0 });
      walk.push({ x1: d.a, x2: d.b, z1: zN - T - .05, z2: zN, h: () => 0, f: 0 });   // 현관 문턱 (벽 두께)
    }
    if (f === 0 && opt.southEntry) {   // 남쪽 정문 현관 (운동장 · 정문을 마주 본다): 유리문 2짝 · 캐노피 · 교명판 · 출입등
      const d = { a: core.x1 + ENT_IN, b: core.x2 - ENT_IN }, zd = zS + T;
      box('alu', d.a, d.b, ENT_H - .1, ENT_H, zS + .1, zS + .2); [d.a, (d.a + d.b) / 2, d.b].forEach(x => box('alu', x - .04, x + .04, 0, ENT_H - .1, zS + .1, zS + .2));
      { const w = (d.b - d.a) / 2 - .08; [[d.a, 1], [d.b, -1]].forEach(([hx, sx]) => doors.push({ kind: 'swing', mat: 'alu', win: false, w, h: ENT_H - .104, t: .05, px: hx, py: 0, pz: zS + .15, ox: sx * (.04 + w / 2), oz: 0, dir: -sx, open: false,
          cx1: Math.min(hx, hx + sx * w), cx2: Math.max(hx, hx + sx * w), cz1: zS + .1, cz2: zS + .2, mx: (d.a + d.b) / 2, mz: zS + .2, label: '정문 현관 유리문', floor: 0, glassLeaf: true })); }
      // 2008 현관 리모델링: 백색 도장 캐노피 + 알루미늄 후레싱 · 치장벽돌 기둥 · 화강석 포치(+15cm) · 동쪽 장애인 경사로(1/16) + 스테인리스 난간
      box('trim', d.a - 1, d.b + 1, 3.0, 3.2, zd - .01, zd + 3.0); box('aluW', d.a - 1.03, d.b + 1.03, 3.2, 3.26, zd + 2.9, zd + 3.04); box('aluW', d.a - 1.03, d.b + 1.03, 3.2, 3.26, zd - .01, zd + 2.9);   // 캐노피 + 지붕 후레싱
      [d.a - .9, d.b + .9].forEach(x => box('plinth', x - .16, x + .16, .15, 3.0, zd + 2.59, zd + 2.91, { solid: true }));   // 캐노피 기둥 (치장벽돌)
      mat.porch = M('porch', () => new THREE.MeshStandardMaterial({ color: 0xaeaca6, roughness: .78 }));   // 버너 마감 화강석
      const PH = .15, rx0 = d.b + 1, rL = 2.4;   // 포치 높이 · 경사로 시작 x · 길이
      box('porch', d.a - 1, d.b + 1, -.02, PH, zd - .005, zd + 3.0);   // 현관 앞 포치
      walk.push({ x1: d.a - 1, x2: d.b + 1, z1: zd, z2: zd + 3.0, h: () => PH, f: 0 });
      { const ramp = new THREE.BoxGeometry(rL, .06, 1.5), q = Math.atan2(PH, rL); ramp.rotateZ(-q); ramp.translate(rx0 + rL / 2, PH / 2 - .03, zd + 1.05); G('porch', ramp);   // 경사판 (포치에서 동쪽으로 내려간다)
        box('porch', rx0, rx0 + rL, -.02, .005, zd + .25, zd + 1.85);
        walk.push({ x1: rx0, x2: rx0 + rL, z1: zd + .3, z2: zd + 1.8, h: x => Math.max(0, PH * (1 - (x - rx0) / rL)), f: 0 });
        [zd + .25, zd + 1.85].forEach(z => { for (let k = 0; k <= 3; k++) { const x = rx0 + k * rL / 3, yb = PH * (1 - k / 3); box('aluW', x - .02, x + .02, yb, yb + .86, z - .02, z + .02); }
          const len = Math.hypot(rL, PH), rail = new THREE.CylinderGeometry(.022, .022, len, 8); rail.rotateZ(Math.PI / 2 - Math.atan2(PH, rL)); rail.translate(rx0 + rL / 2, PH / 2 + .86, z); G('aluW', rail); });
        // 장애인 경사로 안내 표지 (파란 바탕 · 휠체어)
        const sg = canvasPlane(.3, .3, 128, 128, (g, W, H) => { g.fillStyle = '#1f4fa0'; g.fillRect(0, 0, W, H); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.arc(60, 82, 26, .3, 5.2); g.stroke(); g.beginPath(); g.arc(58, 26, 10, 0, 7); g.fill(); g.fillRect(52, 38, 11, 36); g.fillRect(52, 64, 34, 10); g.fillRect(80, 64, 10, 36); }, 'rampSign');
        sg.position.set(rx0 + rL + .02, PH + .7, zd + 1.85 + .03); root.add(sg); box('aluW', rx0 + rL - .02, rx0 + rL + .02, 0, 1.0, zd + 1.83, zd + 1.87); }
      { const c = document.createElement('canvas'); c.width = 1024; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#2a2622'; g.fillRect(0, 0, 1024, 160); g.fillStyle = '#d8c9a0'; g.font = 'bold 92px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(opt.signText || '서 린 고 등 학 교', 512, 84);
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const sg = new THREE.Mesh(new THREE.PlaneGeometry(4.6, .72), new THREE.MeshStandardMaterial({ map: t, roughness: .6, metalness: .3 })); sg.position.set((core.x1 + core.x2) / 2, 3.75, zd + .02); root.add(sg); }
      [d.a - .6, d.b + .6].forEach(x => { box('alu', x - .1, x + .1, 2.55, 2.85, zd, zd + .14); box('lamp', x - .08, x + .08, 2.58, 2.82, zd + .14, zd + .16); lights.push({ x, y: 2.6, z: zd + .6 }); });
      exitSign((d.a + d.b) / 2, ENT_H + .06, zd + .04);   // 현관 위 비상구 유도등 (바깥에서도 보인다)
      mdl('security_camera_01', d.a - .5, 2.9, zd + .3, 0); mdl('security_camera_01', d.b + .5, 2.9, zd + .3, 0);   // 현관 CCTV 2대 (캐노피 밑, 바깥 · 경사로 쪽을 본다)
      props.push({ kind: 'mainDoor', label: '정문 현관 유리문', x: (d.a + d.b) / 2, y: 1.1, z: zS + .15, floor: 0 });
      walk.push({ x1: d.a, x2: d.b, z1: zS, z2: zd + .05, h: (x, z) => .15 * Math.min(1, Math.max(0, (z - zS) / T)), f: 0 });   // 현관 문턱 (벽 두께): 포치 높이 → 실내 바닥으로 완만하게
    }
    // 복도벽(교실 ↔ 복도): 교실마다 앞 · 뒤 미닫이문 + 상부 고창
    LY.rooms.forEach(r => {
      if (r.kind === 'class') {
        const idx = LY.rooms.filter(q => q.kind === 'class').indexOf(r), type = PLAN[f][idx], name = roomName(f, idx);
        // 방송실(두 칸): 출입문은 조정실 앞문 하나뿐 — 나머지 세 문 자리는 벽 (방음 · 보안)
        const D0 = [{ a: r.x1 + .7, b: r.x1 + 1.7, y1: 0, y2: 2.1, k: 0 }, { a: r.x2 - 1.7, b: r.x2 - .7, y1: 0, y2: 2.1, k: 1 }];
        const dops = type === 'bcast' ? (PLAN[f][idx - 1] !== 'bcast' ? [D0[0]] : []) : D0;
        // 복도 쪽 벽에 화이트보드(자율학습실 · 도서실) · 흡음재와 서버 랙(방송실)을 거는 방은 상부 고창 없이 벽으로 — 창 위에 판이 걸려 있던 것
        const hiWin = !['study', 'library', 'bcast', 'history'].includes(type);   // 역사관: 졸업 사진 액자 벽
        const ops = [...dops, ...(hiWin ? [{ a: r.x1 + 2.4, b: r.x2 - 2.4, y1: 1.6, y2: 2.4 }] : [])];
        wallX('wall', r.x1, r.x2, -S.wall / 2, S.wall / 2, y0, ops);
        finishX(r.x1, r.x2, S.wall / 2, 1, y0, ops); finishX(r.x1, r.x2, -S.wall / 2, -1, y0, ops);
        dops.forEach(o => { const k = o.k, JK = MAINB ? 'jamb' : 'alu'; box(JK, o.a - .05, o.a + .012, y0, y0 + 2.15, -.12, .12); box(JK, o.b - .012, o.b + .05, y0, y0 + 2.15, -.12, .12); box(JK, o.a, o.b, y0 + 2.088, y0 + 2.15, -.12, .12);
          // 미서기 나무문 (복도 쪽 레일, 벽 안쪽으로 밀려 들어간다) + 문 위 실명판
          const w = o.b - o.a; doors.push({ kind: 'slide', mat: type === 'bcast' ? 'steelG' : 'lockerM', win: true, w, h: 2.08, t: .04, px: (o.a + o.b) / 2, py: y0, pz: -.14, ox: 0, oz: 0, dir: k ? -1 : 1, open: (f + idx + k) % 3 === 0,
            cx1: o.a, cx2: o.b, cz1: -.18, cz2: -.1, mx: (o.a + o.b) / 2, mz: -.5, label: `${name} ${k ? '뒷문' : '앞문'}`, floor: f });
          if (!k) { box('white', o.a, o.b + .3, y0 + 2.2, y0 + 2.4, -.16, -.12); if (!(type === 'bcast' && LY.rooms.filter(q => q.kind === 'class').indexOf(r) > 0 && PLAN[f][idx - 1] === 'bcast')) roomSign(/^\d학년 \d+반$/.test(name) ? name.replace(/^(\d)학년 (\d+)반$/, '$1-$2') : name.split(' · ')[0], o.a - .3, y0 + 2.3, -.1); } else if (type.includes('+')) { box('white', o.a, o.b + .3, y0 + 2.2, y0 + 2.4, -.16, -.12); roomSign(name.split(' · ')[1], o.a - .3, y0 + 2.3, -.1); }
          if (type === 'bcast') { box('red', o.a + .25, o.b - .25, y0 + 2.45, y0 + 2.6, -.2, -.14); box('rubber', o.a - .02, o.b + .02, y0, y0 + .04, -.2, -.1); } });   // 방송실: 방음 철문 · 문 위 ON AIR 등
        if (hiWin) box('glass', r.x1 + 2.4, r.x2 - 2.4, y0 + 1.6, y0 + 2.4, -.01, .01);
        // 교실 사이 칸막이벽 (동측) — 마지막 교실은 코어 · 계단실 벽이 대신한다
        { const nx = LY.rooms[LY.rooms.indexOf(r) + 1]; if (nx && nx.kind === 'class') { if (type === 'bcast' && PLAN[f][idx + 1] === 'bcast') box('wood', r.x2 - S.wall / 2 - .01, r.x2 + S.wall / 2 + .01, y0, y0 + .02, S.wall / 2, zS); else wallZ('wall', r.x2 - S.wall / 2, r.x2 + S.wall / 2, 0, zS, y0); } }
        { const mk = radMark(); radQ = []; classroom(r, f, y0, type, name); radFlush(mk); }
      } else if (r.kind === 'stair') {
        { const xi = r.x1 < 0 ? r.x2 : r.x1; wallZ(MAINB ? 'wall' : 'conc', xi - S.wall / 2, xi + S.wall / 2, zN - .1, zS + .1, y0, [{ a: zN + .1, b: zN + 2.6, y1: 0, y2: 2.2 }]);   // 양 끝을 외벽 속으로 10cm 묻어 마구리 면이 외벽 · 마감면과 겹쳐 깜빡이지 않게
          // 갑종 방화문 양개 (평소 자석으로 열어 둔 상태 — 계단실 쪽으로 젖혀진다)
          const w = 1.22, sx = r.x1 < 0 ? -1 : 1;   // 경첩을 문틀 안쪽으로 3cm — 열린 문짝이 벽(문설주) 속으로 파고들던 것
          [[zN + .13, 1], [zN + 2.57, -1]].forEach(([hz, sz]) => doors.push({ kind: 'swing', axisZ: true, mat: 'steelG', win: true, w, h: 2.196, t: .05, px: xi, py: y0, pz: hz, ox: 0, oz: sz * w / 2, dir: sx * sz, open: true,
            cx1: xi - .1, cx2: xi + .1, cz1: Math.min(hz, hz + sz * w), cz2: Math.max(hz, hz + sz * w), mx: xi + (r.x1 < 0 ? .6 : -.6), mz: zN + 1.35, label: '계단실 방화문', floor: f })); }   // 복도 쪽 벽만 (바깥쪽은 외벽), 방화문 개구부
        { const xi = r.x1 < 0 ? r.x2 : r.x1, sd = r.x1 < 0 ? -1 : 1;
          finishZ(xi - sd * S.wall / 2, -sd, zN + 2.6, zS, y0); finishZ(xi + sd * S.wall / 2, sd, zN + 2.6, zS, y0); }   // 계단실 칸막이벽 양면 마감 (문 개구부 남쪽)
        if (f > 0) box('terr', r.x1, r.x2, y0 - S.slab - .004, y0 + .02, zN + 2.77, zN + 2.81);   // 층 참 슬래브 끝 마감 (노출 콘크리트 단면 가리기)
        stair(r, f, y0);
      } else if (r.kind === 'cstair') {
        centerStair(r, f, y0);
      } else if (r.kind === 'core') {
        coreRoom(r, f, y0);
      }
    });
    // 복도: 형광등 · 감지기 · 유도등 · 소화전함 · 소화기
    for (let x = -LY.L / 2 + 3; x < LY.L / 2 - 2; x += 4.5) { fluor(x, y0 + S.CEIL - .05, zN / 2, true); }
    LY.rooms.filter(r => r.kind === 'class').forEach((r, i) => {
      extinguisher(r.x1 + .41, y0, -.32, Math.PI); if (i % 2 === 0) hydrant(r.x2 - .95, y0, zN, f);   // 창과 창 사이 벽(기둥 옆)에 — 창 앞에 떠 있지 않게 · x1 + .41: 기둥 미장(±.25) 밖 (예전 .35 면 기둥에 4cm)
      detector(r.x1 + 4.5, y0 + S.CEIL, zN / 2);
      [[3, 3.3], [6, 3.3], [3, 6.8], [6, 6.8]].forEach(([dx, z]) => sprink(r.x1 + dx, y0 + S.CEIL, z));   // 교실 스프링클러 헤드 (2008 소방 보강)
    });
    for (let x = -LY.L / 2 + 5.25; x < LY.L / 2 - 2; x += 4.5) sprink(x, y0 + S.CEIL, zN / 2);   // 복도 스프링클러 헤드 — 형광등 사이 (2008 소방 보강)
    LY.rooms.filter(r => r.kind === 'stair').forEach(r => exitSign((r.x1 + r.x2) / 2 + (r.x1 < 0 ? 3 : -3), y0 + 2.35, zN / 2, true));
    // 복도 실사 소품: 발신기(화재경보) · 복도 끝 CCTV · 계단실 앞 화분 · 화장실 앞 미끄럼 주의 표지
    LY.rooms.filter(r => r.kind === 'class').forEach((r, i) => { if (i % 2 === 0) mdl('fire_alarm', r.x2 + .75, y0 + 1.45, zN + .001); });   // 소화전 맞은편 기둥 옆 벽
    // 2008년 복도 게시물: 앞문과 복도 창 사이 벽에 A4 한 장씩 (가정통신문 · 급식표 · 학급 시간표 · 대회 포스터 · 표어) — 압정 · 누렇게 바랜 종이
    LY.rooms.filter(r => r.kind === 'class').forEach((r, i) => { const g3f = f === 2 && opt.label !== '별관'; let k = (i + f * 3) % (NOTICES.length - 2); if (g3f && i === 2) k = 4; else if (NOTICES[k].g3 && !g3f) k = NOTICES.length - 2 + (f & 1); const p = canvasPlane(.42, .58, 256, 354, (g, W, H) => drawNotice(g, W, H, NOTICES[k]), 'notice' + k, false); p.position.set(r.x2 + .38, y0 + 1.45, zN + .014); artAvoid.push({ x: r.x2 + .38, z: zN, y: y0 + 1.45, r: .3 }); p.rotation.set(0, 0, (k % 3 - 1) * .03); root.add(p); });   // 수능 D-34 는 3학년 층(본관 3층)에만 — 1 · 2학년 층은 학력평가 · 동아리 안내
    [-1, 1].forEach(sx => mdl('security_camera_01', sx * (LY.L / 2 - .31), y0 + S.CEIL - .15, zN + .2, sx > 0 ? -Math.PI / 2 : Math.PI / 2));   // 복도 끝벽 CCTV: 받침(모델 뒤 0.30m)이 끝벽에 닿게 (본관 · 별관 14대)
    LY.rooms.filter(r => r.kind === 'stair').forEach(r => { const x = r.x1 < 0 ? r.x2 + 2.55 : r.x1 - 2.55; mdl('potted_plant_04', x, y0, zN + .45, 0, { s: 2.6 }); });   // 분리수거함 너머 · 라디에이터 앞 (zN + .35 면 라디에이터에 7cm) (예전 경계 ±0.5m: 계단실 방화문 앞 통로를 0.4m 막았다)
    // 계단실 앞 화분 옆 분리수거함 3통 (일반 · 캔 · 페트, 2008년형 플라스틱) — 북쪽 벽에 붙여 복도 폭 3.2m 는 그대로
    LY.rooms.filter(r => r.kind === 'stair').forEach(r => { const sg = r.x1 < 0 ? 1 : -1, x0 = r.x1 < 0 ? r.x2 + .95 : r.x1 - .95;
      ['recycB', 'recycY', 'recycG'].forEach((k, i) => { const xa = x0 + sg * i * .42, xb = xa + sg * .38; box(k, Math.min(xa, xb), Math.max(xa, xb), y0, y0 + .7, zN + .04, zN + .42, { solid: true }); box('rubber', Math.min(xa, xb) + .02, Math.max(xa, xb) - .02, y0 + .7, y0 + .73, zN + .06, zN + .4); box('rubber', Math.min(xa, xb) + .1, Math.max(xa, xb) - .1, y0 + .731, y0 + .735, zN + .15, zN + .3); });
      // 분리수거함 위 복도 게시판 (2008: 가정통신문 · 방과후학교 · 학교폭력 예방) + 축광 피난구 유도표지
      const xm = (r.x1 < 0 ? r.x2 : r.x1) + sg * .8; corkBoard(xm - .62, xm + .62, y0 + 1.15, y0 + 1.75, zN, 1); artAvoid.push({ x: xm, z: zN, y: y0 + 1.45, r: .75 });   // 6차: 첫 교실 복도 창(경계 +1.5m) 앞을 0.7m 가리던 판 → 계단실 경계와 창 사이 벽(경계 +0.15 ~ +1.45m)으로 { const g = new THREE.PlaneGeometry(1.18, .48); g.translate(xm, y0 + 1.45, zN + .024); G('notice08', g); }
      { const g = new THREE.PlaneGeometry(.5, .19); g.translate(xm, y0 + 2.0, zN + .012); G('exitPicto', g); } });
    { const c = LY.rooms.find(r => r.kind === 'core'); if ((f + 1) % 2) mdl('WetFloorSign_01', c.x1 + .7, y0, -.9, .6); }   // 화장실 문 옆 (예전 c.x1 + 1.5: 문 바로 앞 통로)
    corridorDecor6(f, y0);   // 6차: 복도 사물함 · 표어/교훈 · 층별 안내도 · 행사 현수막 · 기둥 시계 · 계단 옆 거울 · 라디에이터 위 화분
    corridorClutter(f, y0);   // 생활감 3차: 창 아래 주물 라디에이터 · 1층 신발장 · 복도 게시판 압정 쪽지
    traces08(f, y0);   // 7차: 사용 흔적 데칼 (테이프 자국 · 신발 자국 · 손때 · 분필 가루 · 누수 얼룩 · 녹물 · 왁스 길)
    era08Corridor(f, y0);   // 2008 복도 설비 (정수기 · CCTV · 감지기 · 비상조명등 · 스피커 · 소화기 표지)
  }
  // 옥상 슬래브 + 파라펫
  const yr = yf(S.floors), eSt = opt.roofStair ? LY.rooms.filter(r => r.kind === 'stair').pop() : null, zA_ = zN + 2.8, zL_ = eSt ? SG(eSt).zL : zS;
  const ups = opt.roofStair ? LY.rooms.filter(r => isSt(r) && r.x1 > 0).sort((a, b) => a.x1 - b.x1) : [];   // 옥상까지 오르는 계단(동쪽 끝 · 중앙 계단): 그 위 슬래브를 뚫는다 — 중앙 계단은 판에 막혀 머리가 뚫고 나가던 것
  if (ups.length) { let cx = -LY.L / 2 - T;
    for (const u of ups) { const g = SG(u); box('conc', cx, u.x1, yr - S.slab, yr, zN - T, zS + T); box('conc', u.x1, u.x2, yr - S.slab, yr, zN - T, zN);   /* 옥탑 층 참(인조석 판, zN ~ zA)이 이 자리를 덮는다 — 옥상 슬래브와 같은 높이로 겹쳐 깜빡이던 것 */ box('conc', u.x1, u.x2, yr - S.slab, yr, g.zL, zS + T); cx = u.x2; }
    box('conc', cx, LY.L / 2 + T, yr - S.slab, yr, zN - T, zS + T);
  } else box('conc', -LY.L / 2 - T, LY.L / 2 + T, yr - S.slab, yr, zN - T, zS + T);
  box('brick', -LY.L / 2 - T, LY.L / 2 + T, yr, yr + 1.1, zS, zS + T, { solid: true }); box('brick', -LY.L / 2 - T, LY.L / 2 + T, yr, yr + 1.1, zN - T, zN, { solid: true });
  if (opt.roofStair) {
    // ── 옥상 리모델링: 우레탄 방수 바닥 · 사방 파라펫 + 안전 난간 · 실외기 · 물탱크 · 통신 철탑 · 투광등 · 버려진 옥상 텃밭 ──
    mat.roofLine = M('roofLine', () => new THREE.MeshStandardMaterial({ color: 0xd8c860, roughness: .7 }));
    const X1 = -LY.L / 2, X2 = LY.L / 2, P = .02;
    { const segs = []; let cx = X1;   // 옥상 바닥: 옥탑 계단실(동쪽 끝 · 중앙 계단) 자리만 남쪽 일부로
      for (const u of ups) { const g = SG(u); if (u.x1 - .2 > cx) segs.push([cx, u.x1 - .2, zN]); segs.push([u.x1 - .2, Math.min(X2, u.x2 + .2), g.zL + .2]); cx = Math.min(X2, u.x2 + .2); }
      if (cx < X2) segs.push([cx, X2, zN]);
      for (const [a, b, z1] of segs) { box('roofCoat', a, b, yr, yr + P, z1, zS); walk.push({ x1: a, x2: b, z1, z2: zS, h: () => yr + P, f: S.floors }); } }
    box('brick', X1 - T, X1, yr, yr + 1.1, zN - T, zS + T, { solid: true }); box('brick', X2, X2 + T, yr, yr + 1.1, zN - T, zS + T, { solid: true });
    box('conc', X1 - T - .04, X2 + T + .04, yr + 1.1, yr + 1.18, zS - .04, zS + T + .04); box('conc', X1 - T - .04, X2 + T + .04, yr + 1.1, yr + 1.18, zN - T - .04, zN + .04);
    box('conc', X1 - T - .04, X1 + .04, yr + 1.1, yr + 1.18, zN, zS); box('conc', X2 - .04, X2 + T + .04, yr + 1.1, yr + 1.18, zN, zS);
    for (let x = X1 + 1; x < X2; x += 2.4) [zN + .12, zS - .12].forEach(z => box('deskLeg', x - .02, x + .02, yr + 1.18, yr + 1.75, z - .02, z + .02));   // 파라펫 위 안전 난간
    [zN + .12, zS - .12].forEach(z => { box('deskLeg', X1, X2, yr + 1.72, yr + 1.77, z - .025, z + .025); box('deskLeg', X1, X2, yr + 1.44, yr + 1.465, z - .012, z + .012); });
    // 방수 도막 치켜올림: 파라펫 안쪽 밑 30cm (옥탑이 막은 자리는 뺀다)
    { box('roofCoat', X1, X2, yr + P, yr + .32, zS - .014, zS); box('roofCoat', X1, X1 + .014, yr + P, yr + .32, zN + 3.2, zS); box('roofCoat', X2 - .014, X2, yr + P, yr + .32, SG(eSt).zL + .2, zS);
      let a = X1 + 6.2; for (const u of ups) { if (u.x1 - .2 > a) box('roofCoat', a, u.x1 - .2, yr + P, yr + .32, zN, zN + .014); a = u.x2 + .2; } }
    const kit = (name, x, z, ry = 0, c = null, h = 1) => { mdl('sf_roof_' + name, x, yr + P, z, ry); if (c) col.push({ x1: x - c[0], x2: x + c[0], z1: z - c[1], z2: z + c[1], y1: yr, y2: yr + h }); };   // Blender 옥상 설비 (tools/tex/roof_kit.py)
    // 노란 보행 안내선 (옥탑 출입문 → 서쪽)
    //   옥상 바닥이 있는 곳만: 중앙 계단 옥탑(바닥이 zL+.2 부터) 위를 지나던 선이 4층→옥상 계단실 벽 · 참 위에 노란 막대로 떠 있던 것
    { let a = X1 + 2; const segs = [];
      for (const u of ups) { if (u === eSt) break; if (u.x1 - .2 > a) segs.push([a, u.x1 - .2]); a = u.x2 + .2; }
      if (eSt.x1 - .3 > a) segs.push([a, eSt.x1 - .3]);
      for (const [p, q] of segs) { box('roofLine', p, q, yr + P, yr + P + .005, 1.95, 2.05); box('roofLine', p, q, yr + P, yr + P + .005, 3.95, 4.05); } }
    // 루프 드레인 (돔 거름망)
    for (let x = X1 + 4; x < X2 - 8; x += 12) { kit('drain', x, zS - .4); if (!ups.some(u => x > u.x1 - .5 && x < u.x2 + .5) && x > X1 + 6.6) kit('drain', x, zN + .4); }
    // 에어컨 실외기 8대 + 보온 냉매관 — 남쪽 파라펫 따라
    for (let k = 0; k < 8; k++) kit('ac', X1 + 8 + k * 3.2, zS - 1.0, 0, [.5, .24], .85);
    for (let k = 0; k < 6; k++) kit('pipe', X1 + 9 + k * 4, zS - .6);
    // FRP 조립식 물탱크 2기 (서쪽) — 철골 받침 · 사다리 · 급수관
    for (const z of [1.6, 5.2]) kit('tank', X1 + 4, z, 0, [1.35, 1.35], 3.6);
    // 무동력 흡출기: 교실 환기 덕트 머리 (북쪽 파라펫 따라)
    for (const x of [X1 + 10, X1 + 15, X1 + 20, X1 + 25, X1 + 30, 13.5, 26, 32]) kit('vent', x, zN + 1.0, x * 1.7, [.36, .36], 1);
    // 통신 철탑 (옥탑 서쪽) + 피뢰침 + 경고등
    { const x = eSt.x1 - 3, z = zN + 1.2; kit('mast', x, z, 0, [.5, .5], 7); box('lamp', x - .08, x + .08, yr + 7.05, yr + 7.2, z - .08, z + .08); }
    // 비상발전기 본체 (울타리 안 — 조작반 · 레버 · 연료통은 game.js 7-6)
    kit('gen', 19.6, 4.4);
    // 투광등 4기 (파라펫 모서리)
    [[X1 + .5, zN + .5], [X1 + .5, zS - .5], [eSt.x1 - 1, zS - .5], [0, zN + .5]].forEach(([x, z]) => { kit('flood', x, z); box('lamp', x - .18, x + .18, yr + P + 2.545, yr + P + 2.56, z - .1, z + .1); lights.push({ x, y: yr + 2.4, z }); });
    // 버려진 옥상 텃밭 (스티로폼 상자 + 마른 흙) · 낡은 벤치 · 빨랫줄
    for (let k = 0; k < 6; k++) kit('planter', -6 + k * 1.1, zS - 2.3 + (k % 3 - 1) * .05, (k % 2 ? 0 : Math.PI) + (k % 3 - 1) * .09, [.45, .31], .36);
    // 낡은 벤치 — 예전 자리(x 4 ~ 6)는 중앙 계단 옥탑 안이었다
    box('wood', 9, 11, yr + .42, yr + .47, zN + .6, zN + 1.0); [9.2, 10.8].forEach(x => box('deskLeg', x - .04, x + .04, yr, yr + .42, zN + .62, zN + .98)); box('wood', 9, 11, yr + .47, yr + .9, zN + .58, zN + .62);
    col.push({ x1: 9, x2: 11, z1: zN + .55, z2: zN + 1.05, y1: yr, y2: yr + .9 });
    [-14, -4].forEach(x => box('deskLeg', x - .03, x + .03, yr, yr + 1.9, 1.0, 1.06)); box('deskLeg', -14, -4, yr + 1.85, yr + 1.87, 1.02, 1.04);
    // 서쪽 계단실 위 옥탑 (닫힌 기계실)
    { const w = LY.rooms.find(r => r.kind === 'stair'); box('conc', w.x1 - .2, w.x2 + .2, yr, yr + 2.6, zN - .2, zN + 3.2, { solid: true }); box('conc', w.x1 - .3, w.x2 + .3, yr + 2.6, yr + 2.8, zN - .3, zN + 3.3); box('steelG', w.x2 + .2, w.x2 + .23, yr, yr + 2.0, zN + .8, zN + 1.8); }
  }
  // 층간 띠 (외관 수평선)
  exteriorKit();
  for (let f = 1; f <= S.floors; f++) { box('trim', -LY.L / 2 - T - .05, LY.L / 2 + T + .05, yf(f) - .3, yf(f) - .002, zS + T - .015, zS + T + .08); }


  // ── 2008 외관 리모델링 키트: 치장벽돌 기둥 피복 · PVC 선홈통 · 벽걸이 에어컨 실외기 · 금속 교명 글자 · 별관 옥상 설비 · 비상구 바깥 유도등 ──
  function exteriorKit() {
    const L2 = LY.L / 2, N = S.floors, top = yr + 1.1;
    const xs = [...new Set(LY.rooms.flatMap(r => [r.x1, r.x2]).map(x => +x.toFixed(3)))];
    // 기둥 피복 (남 · 북 외벽, 바닥 ~ 파라펫 위): 미색 벽면을 세로로 나누는 적갈색 치장벽돌 — 2000년대 학교 리모델링 외관
    const coreR = LY.rooms.find(r => r.kind === 'core');
    // 북쪽 층간 띠 (남쪽과 같은 백색 띠 — 슬래브 끝 노출 콘크리트를 덮는다), 구름다리 접합부는 비운다
    for (let f = 1; f <= N; f++) { const y1 = yf(f) - .3, y2 = yf(f) - .002, z1 = zN - T - .08, z2 = zN - T + .015, X = L2 + T + .05;
      if (opt.bridge && f === 1) { box('trim', -X, coreR.x1 + .5, y1, y2, z1, z2); box('trim', coreR.x2 - .5, X, y1, y2, z1, z2); } else box('trim', -X, X, y1, y2, z1, z2); }
    xs.forEach(x => { box('plinth', x - .27, x + .27, 0, top, zS + T - .02, zS + .42, { solid: true });
      if (!(opt.bridge && x > coreR.x1 + .5 && x < coreR.x2 - .5) && Math.abs(x - ELX) > 1.1) box('plinth', x - .27, x + .27, 0, top, zN - T - .12, zN - T + .02, { solid: true }); });   // 엘리베이터 승강로(ELX ±1.05) 자리는 비운다 — 별관에서 벽돌 피복이 칸 출입구 옆을 뚫고 들어왔다
    // 모서리 기둥 (동 · 서 끝): 벽돌 귀퉁이
    [-1, 1].forEach(sx => { const xo = sx * (L2 + T); [[zS + T - .5, zS + T + .02], [zN - T - .02, zN - T + .5]].forEach(([za, zb]) => box('plinth', Math.min(xo - sx * .02, xo + sx * .1), Math.max(xo - sx * .02, xo + sx * .1), 0, top, za, zb, { solid: true })); });
    // PVC 선홈통 (옥상 루프 드레인 → 지면): 피복 기둥 옆, 코어 · 현관 · 구름다리 쪽은 피한다
    const pipe = (x, z, out) => { const g = new THREE.CylinderGeometry(.05, .05, top - .15, 10); g.translate(x, (top - .15) / 2 + .05, z); G('pvc', g);
      for (let y = 1.2; y < top - .5; y += S.FH) box('pvc', x - .06, x + .06, y, y + .04, Math.min(z, z - out * .1), Math.max(z, z - out * .1));   // 고정 밴드
      box('pvc', x - .07, x + .07, top - .25, top - .05, Math.min(z - out * .02, z + out * .12), Math.max(z - out * .02, z + out * .12));   // 깔때기 (집수기)
      box('pvc', x - .07, x + .07, 0, .12, Math.min(z, z + out * .22), Math.max(z, z + out * .22)); };   // 지면 엘보
    LY.rooms.forEach((r, i) => { if (r.kind === 'core' || r.kind === 'cstair' || i % 2) return; const x = r.x1 + .4;
      pipe(x, zS + T + .07, 1); if (!(opt.bridge && x > coreR.x1 - 1 && x < coreR.x2 + 1)) pipe(x, zN - T - .07, -1); });
    // 벽걸이 에어컨 실외기 (2008 교실 냉방 설치): 동 · 서 마구리벽 층마다 2대 — 철제 앵글 받침 + 냉매관이 벽으로 들어간다
    const ac = (xw, sx, y, z) => { const xa = xw + sx * .05, xb = xw + sx * .4;
      box('acUnit', Math.min(xa, xb), Math.max(xa, xb), y, y + .62, z - .42, z + .42);
      box('rubber', Math.min(xb, xb + sx * .005), Math.max(xb, xb + sx * .005), y + .1, y + .52, z - .3, z + .12);   // 팬 격자
      box('acUnit', Math.min(xb, xb + sx * .01), Math.max(xb, xb + sx * .01), y + .1, y + .52, z - .095, z - .085); box('acUnit', Math.min(xb, xb + sx * .01), Math.max(xb, xb + sx * .01), y + .305, y + .315, z - .3, z + .12);
      [z - .33, z + .33].forEach(zz => { box('deskLeg', Math.min(xw, xb + sx * .02), Math.max(xw, xb + sx * .02), y - .04, y, zz - .02, zz + .02); box('deskLeg', Math.min(xw, xw + sx * .04), Math.max(xw, xw + sx * .04), y - .4, y, zz - .02, zz + .02); });   // 앵글 받침
      const pg = new THREE.CylinderGeometry(.025, .025, .9, 8); pg.translate(xw + sx * .07, y + .9, z + .3); G('acUnit', pg); };
    [-1, 1].forEach(sx => { const xw = sx * (L2 + T); for (let f = 1; f < N; f++) [2.6, 6.8].forEach(z => ac(xw, sx, yf(f) + .5, z)); });
    // 교명 금속 글자 (남쪽 파라펫, 정문 · 운동장을 본다): 스테인리스 채널 글자 + 벽에 지는 그림자
    // 정면(운동장 쪽) 가운데 칸(코어): 맨 위층 벽에 교명 현판(검은 화강석 판 + 스테인리스 돋을 글자) · 그 아래 층 벽에 둥근 벽시계
    //   코어 남쪽 벽은 창이 없는 벽돌 면 — 판은 벽 면(zS + T)에 바로 붙이고, 글자 · 시계 문자판은 판 앞면에서 띄워 겹침 깜빡임이 없게
    if (opt.southEntry) { const cx = (coreR.x1 + coreR.x2) / 2, zw = zS + T, PW = Math.min(coreR.x2 - coreR.x1 - 1.4, 7.0), PH = 1.15, py = yf(N - 1) + 1.75;
      mat.signBd = mat.signBd || M('signBd', () => new THREE.MeshStandardMaterial({ color: 0x24221f, roughness: .35, metalness: .25 }));
      box('signBd', cx - PW / 2, cx + PW / 2, py - PH / 2, py + PH / 2, zw, zw + .07);   // 현판 (벽에 밀착, 두께 7cm)
      box('aluW', cx - PW / 2 - .04, cx + PW / 2 + .04, py + PH / 2, py + PH / 2 + .04, zw, zw + .085); box('aluW', cx - PW / 2 - .04, cx + PW / 2 + .04, py - PH / 2 - .04, py - PH / 2, zw, zw + .085);   // 위 · 아래 테
      box('aluW', cx - PW / 2 - .04, cx - PW / 2, py - PH / 2, py + PH / 2, zw, zw + .085); box('aluW', cx + PW / 2, cx + PW / 2 + .04, py - PH / 2, py + PH / 2, zw, zw + .085);   // 좌 · 우 테
      const txt = '서린고등학교', draw = shadow => (g, w, h) => { g.clearRect(0, 0, w, h); g.font = `bold ${h * .74 | 0}px "Noto Serif KR", "Batang", serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        if (shadow) { g.fillStyle = 'rgba(0,0,0,.75)'; g.fillText(txt, w / 2 + 5, h / 2 + 6, w - 40); return; }
        const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f4f2ea'); gr.addColorStop(.48, '#bfc3c6'); gr.addColorStop(.52, '#d8dadc'); gr.addColorStop(1, '#8a8e92'); g.fillStyle = gr; g.fillText(txt, w / 2, h / 2, w - 40);
        g.lineWidth = 2; g.strokeStyle = 'rgba(70,72,76,.8)'; g.strokeText(txt, w / 2, h / 2, w - 40); };
      const sh = canvasPlane(PW - .2, PH - .16, 1024, 160, draw(true), 'facadeLtrS', true), lt = canvasPlane(PW - .2, PH - .16, 1024, 160, draw(false), 'facadeLtr', true);
      lt.material.metalness = .35; lt.material.roughness = .3; lt.material.emissive = new THREE.Color(0x2a2a2a); lt.material.alphaTest = .3; sh.material.depthWrite = false;
      sh.position.set(cx, py, zw + .074); lt.position.set(cx, py, zw + .1); sh.name = 'RB_facadeSignS'; lt.name = 'RB_facadeSign'; sh.userData.noCull = lt.userData.noCull = true; root.add(sh); root.add(lt);
      // 벽시계 (지름 1.1m · 알루미늄 테 · 흰 문자판 · 검은 바늘) — 3층 높이 가운데, 캐노피 · 현관 교명판 위
      const R = .55, cy = yf(Math.max(1, N - 2)) + 1.8, rim = new THREE.CylinderGeometry(R, R, .09, 40); rim.rotateX(Math.PI / 2); rim.translate(cx, cy, zw + .045); G('aluW', rim);
      const back = new THREE.CylinderGeometry(R - .07, R - .07, .02, 40); back.rotateX(Math.PI / 2); back.translate(cx, cy, zw + .1); G('aluW', back);   // 안쪽 턱 (문자판 받침)
      const face = canvasPlane(2 * (R - .06), 2 * (R - .06), 512, 512, (g, w) => { const c = w / 2; g.fillStyle = '#f3f1ea'; g.beginPath(); g.arc(c, c, c, 0, 7); g.fill();
        g.fillStyle = '#1a1a1a'; for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, r1 = c * (i % 5 ? .9 : .82); g.save(); g.translate(c, c); g.rotate(a); g.fillRect(i % 5 ? -2 : -6, -c * .96, i % 5 ? 4 : 12, c * .96 - r1); g.restore(); }
        g.font = `bold ${w * .1 | 0}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let h = 1; h <= 12; h++) { const a = h / 12 * Math.PI * 2; g.fillText(String(h), c + Math.sin(a) * c * .68, c - Math.cos(a) * c * .68); }
        g.font = `${w * .04 | 0}px sans-serif`; g.fillText('서린고등학교', c, c * 1.38);
        g.fillStyle = '#151515'; g.beginPath(); g.arc(c, c, 14, 0, 7); g.fill(); }, 'facadeClock', true);
      face.material.alphaTest = .5; face.position.set(cx, cy, zw + .112); face.name = 'RB_facadeClock'; face.userData.noCull = true; root.add(face);
      // 바늘: 문자판 위 별도 메시 — 1초에 한 번만 갱신 (게임 시계 10월 밤 23:40 부터 실시간 x5 로 천천히 간다)
      { const hm = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: .6 }), rm = new THREE.MeshStandardMaterial({ color: 0xb01818, roughness: .6 });
        const mk = (len, wd, m, dz) => { const pv = new THREE.Group(); pv.position.set(cx, cy, zw + .118 + dz); const bar = new THREE.Mesh(new THREE.BoxGeometry(wd, len + .05, .008), m); bar.position.y = len / 2 - .025; bar.userData.noCull = true; pv.add(bar); pv.name = 'RB_facadeClockHand'; root.add(pv); return pv; };
        const hH = mk(R * .48, .035, hm, 0), hM = mk(R * .74, .022, hm, .004), hS = mk(R * .8, .008, rm, .008), t0 = performance.now(), base = 23 * 3600 + 40 * 60;
        const tick = () => { const t = (base + (performance.now() - t0) / 1000 * 5) % 43200; hH.rotation.z = -t / 43200 * Math.PI * 2; hM.rotation.z = -(t % 3600) / 3600 * Math.PI * 2; hS.rotation.z = -(t % 60) / 60 * Math.PI * 2; };
        tick(); root.userData.clockTick = tick; setInterval(tick, 1000); }
      const glass = new THREE.CylinderGeometry(R - .05, R - .05, .004, 40); glass.rotateX(Math.PI / 2); glass.translate(cx, cy, zw + .13); G('glass', glass); }
    const LTR = opt.letters ?? null;   // (예전: 남쪽 파라펫 금속 글자 — 맨 위층 현판으로 옮겼다)
    if (LTR) { const txt = LTR, W = Math.min(coreR.x2 - coreR.x1 - 1.2, txt.length * 1.05), H = .78, cx = (coreR.x1 + coreR.x2) / 2;
      const draw = shadow => (g, w, h) => { g.clearRect(0, 0, w, h); g.font = `bold ${h * .8 | 0}px "Noto Sans KR", "Malgun Gothic", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        if (shadow) { g.fillStyle = 'rgba(40,36,30,.55)'; g.fillText(txt, w / 2, h / 2 + 4, w - 8); return; }
        const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f6f8fa'); gr.addColorStop(.45, '#aeb4ba'); gr.addColorStop(.55, '#c8ced4'); gr.addColorStop(1, '#7e868e'); g.fillStyle = gr; g.fillText(txt, w / 2, h / 2, w - 8);
        g.lineWidth = 3; g.strokeStyle = 'rgba(60,64,70,.7)'; g.strokeText(txt, w / 2, h / 2, w - 8); };
      const sh = canvasPlane(W, H, 1024, 128, draw(true), 'ltrS_' + txt, true), lt = canvasPlane(W, H, 1024, 128, draw(false), 'ltr_' + txt, true);
      lt.material.metalness = .7; lt.material.roughness = .3; lt.material.alphaTest = .3; sh.material.depthWrite = false;
      sh.position.set(cx + .03, yr + .52, zS + T + .004); lt.position.set(cx, yr + .55, zS + T + .05); root.add(sh); root.add(lt); }
    // 북쪽(마당 · 구름다리 쪽) 파라펫에도 건물 이름 금속 글자: 구름다리(2층 띠 높이까지)보다 한참 위라 마당 어디서나 보인다
    if (opt.bridge) { const txt = opt.label || '본관', W = Math.min(coreR.x2 - coreR.x1 - 1.2, txt.length * 1.8), H = W / 2, CH = 256, cx = (coreR.x1 + coreR.x2) / 2;   // 글자 높이 ≈ 1.4m (마당에서 4층 위를 올려다봐도 읽히게) · 캔버스 비율 = 판 비율 (글자가 판 절반만 쓰고 가로로 눌리던 것)
      const draw = shadow => (g, w, h) => { g.clearRect(0, 0, w, h); g.font = `bold ${h * .88 | 0}px "Noto Sans KR", "Malgun Gothic", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        if (shadow) { g.fillStyle = 'rgba(40,36,30,.55)'; g.fillText(txt, w / 2, h / 2 + 4, w - 8); return; }
        const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f6f8fa'); gr.addColorStop(.45, '#aeb4ba'); gr.addColorStop(.55, '#c8ced4'); gr.addColorStop(1, '#7e868e'); g.fillStyle = gr; g.fillText(txt, w / 2, h / 2, w - 8);
        g.lineWidth = 3; g.strokeStyle = 'rgba(60,64,70,.7)'; g.strokeText(txt, w / 2, h / 2, w - 8); };
      const sh = canvasPlane(W, H, 512, CH, draw(true), 'ltrNS2_' + txt, true), lt = canvasPlane(W, H, 512, CH, draw(false), 'ltrN2_' + txt, true);
      lt.material.metalness = .7; lt.material.roughness = .3; lt.material.alphaTest = .3; sh.material.depthWrite = false;
      sh.position.set(cx - .03, yr + .22, zN - T - .004); lt.position.set(cx, yr + .25, zN - T - .05); sh.rotation.y = lt.rotation.y = Math.PI; lt.name = 'RB_ltrN'; root.add(sh); root.add(lt); }
    // 별관 · 일반 옥상 (출입 없음): 실외기 · FRP 물탱크 · 파라펫 갓돌 + 안전 난간
    if (!opt.roofStair) {
      box('trim', -L2 - T - .04, L2 + T + .04, yr + 1.1, yr + 1.16, zS - .04, zS + T + .04); box('trim', -L2 - T - .04, L2 + T + .04, yr + 1.1, yr + 1.16, zN - T - .04, zN + .04);
      box('brick', -L2 - T, -L2, yr, yr + 1.1, zN, zS, { solid: true }); box('brick', L2, L2 + T, yr, yr + 1.1, zN, zS, { solid: true });
      box('trim', -L2 - T - .04, -L2 + .04, yr + 1.1, yr + 1.16, zN + .04, zS - .04); box('trim', L2 - .04, L2 + T + .04, yr + 1.1, yr + 1.16, zN + .04, zS - .04);
      box('roofCoat', -L2, L2, yr, yr + .015, zN, zS);   // 녹색 우레탄 방수 바닥
      for (let x = -L2 + 1; x < L2; x += 2.4) [zN + .15, zS - .15].forEach(z => box('deskLeg', x - .02, x + .02, yr + 1.16, yr + 1.7, z - .02, z + .02));
      [zN + .15, zS - .15].forEach(z => box('deskLeg', -L2 + .5, L2 - .5, yr + 1.66, yr + 1.71, z - .025, z + .025));
      const kit = (name, x, z, ry = 0, c = null, h = 1, k = 1) => { mdl('sf_roof_' + name, x, yr + .015, z, ry, { s: k }); if (c) col.push({ x1: x - c[0], x2: x + c[0], z1: z - c[1], z2: z + c[1], y1: yr, y2: yr + h }); };
      for (let k = 0; k < 5; k++) kit('ac', -L2 + 6 + k * 3.0, zS - 1.0, 0, [.5, .24], .85); for (let k = 0; k < 4; k++) kit('pipe', -L2 + 7 + k * 4, zS - .6);
      kit('tank', L2 - 3.5, (zN + zS) / 2, 0, [1.15, 1.15], 3.1, .84); for (const x of [-L2 + 8, -L2 + 14, L2 - 12]) kit('vent', x, zN + 1.2, x, [.36, .36]); for (const x of [-L2 + 4, 0, L2 - 8]) kit('drain', x, zS - .4);
      box('roofCoat', -L2, L2, yr + .015, yr + .32, zS - .014, zS); box('roofCoat', -L2, L2, yr + .015, yr + .32, zN, zN + .014); [-1, 1].forEach(q => box('roofCoat', Math.min(q * L2, q * (L2 - .014)), Math.max(q * L2, q * (L2 - .014)), yr + .015, yr + .32, zN, zS));   // 방수 치켜올림
    }
    // 별관 마구리벽: 층마다 계단실 세로 창 (알루미늄 틀 · 반사 유리 · 인조석 창대 · 중간 문설주) — 밋밋하던 흰 벽을 나눈다 (겉면에만 붙는 장식, 실내 벽은 그대로)
    if (opt.label === '별관') [-1, 1].forEach(sx => { const xo = sx * (L2 + T), o = v => [Math.min(xo, xo + sx * v), Math.max(xo, xo + sx * v)], zc = (zN + zS) / 2 + 1.5;
      for (let f = 0; f < N; f++) { const ya = yf(f) + (f ? .9 : 2.7), yb = yf(f) + (f ? 2.5 : 3.3); if (yb <= ya) continue;
        box('aluW', ...o(.06), ya - .05, yb + .05, zc - .75, zc + .75); box('glass', ...o(.065), ya, yb, zc - .7, zc + .7); box('aluW', ...o(.075), ya, yb, zc - .02, zc + .02); box('aluW', ...o(.075), (ya + yb) / 2 - .02, (ya + yb) / 2 + .02, zc - .7, zc + .7);
        box('trim', ...o(.12), ya - .1, ya - .05, zc - .82, zc + .82); }
      [[zN - T, zN + .22], [zN + 1.68, zS + T]].forEach(([za, zb]) => box('plinth', ...o(.04), 0, .45, za, zb)); });   // 바닥 걸레받이 띠 (치장벽돌 · 빗물 튐 자국 가림)
    // 별관 양 끝 비상구: 바깥 문 위 유도등
    if (opt.endExits) [-1, 1].forEach(sx => exitSign(sx * (L2 + T + .04), 2.32, zN + .95, true));
  }
  // ── 교실 ──
  function roomName(f, idx) { const t = PLAN[f][idx]; if (t.includes('+')) return t.split('+').map(q => (opt.prefix || '') + ROOM_NAME[q]).join(' · '); if (t !== 'class') return (opt.prefix || '') + ROOM_NAME[t]; const n = PLAN[f].slice(0, idx + 1).filter(q => q === 'class').length; if (opt.classLabel) return opt.classLabel(f, n); return `${f + 1}학년 ${n}반`; }
  // 교실 앞면 꾸밈: 칠판 오른쪽에만 날짜 · 주번(반마다 다른 이름) · 전달사항, 칠판 옆 시간표, 칠판 위 가운데 태극기 액자 · 왼쪽 교훈 액자
  // 학급 시간표 (2008학년도 2학기): 교시 · 시각 + 월~토 칸에 과목 줄임말 · 담당 선생님 성 — 토요일은 4교시 (둘째 · 넷째 주 휴업)
  function ttDraw(g, w, h, CI) {
    g.fillStyle = '#f4f1e6'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.fillStyle = '#1c2a3a'; g.font = 'bold 34px sans-serif'; g.fillText(`${CI.label} 시간표`, w / 2, 40);
    g.font = '16px sans-serif'; g.fillStyle = '#334'; g.fillText(`2008학년도 2학기${CI.track ? ` · ${CI.track}계` : ''} · 담임 ${CI.homeroom} 선생님`, w / 2, 66);
    const X0 = 12, PC = 60, CW = (w - 24 - PC) / 6, Y0 = 80, HR = 30, RH = 56;
    g.fillStyle = '#d9e2ec'; g.fillRect(X0, Y0, w - 24, HR); g.fillStyle = '#f7e0dc'; g.fillRect(X0 + PC + CW * 5, Y0, CW, HR);
    g.font = 'bold 18px sans-serif'; g.fillStyle = '#1c2a3a'; g.fillText('교시', X0 + PC / 2, Y0 + 22); DAYS.forEach((d, c) => { g.fillStyle = c === 5 ? '#1838a0' : '#1c2a3a'; g.fillText(d, X0 + PC + CW * c + CW / 2, Y0 + 22); });
    for (let p = 0; p < 7; p++) { const y = Y0 + HR + p * RH; g.fillStyle = '#1c2a3a'; g.font = 'bold 20px sans-serif'; g.fillText(String(p + 1), X0 + PC / 2, y + 26); g.font = '11px sans-serif'; g.fillStyle = '#556'; g.fillText(PERIOD_TIME[p], X0 + PC / 2, y + 44);
      for (let c = 0; c < 6; c++) { const s = CI.days[c][p], cx = X0 + PC + CW * c + CW / 2; if (!s) { g.fillStyle = 'rgba(120,120,120,.18)'; g.fillRect(X0 + PC + CW * c + 1, y + 1, CW - 2, RH - 2); continue; }
        const t = shortSubj(s), tn = CI.subjT[s]; if (s === 'CA') { g.fillStyle = '#eef3e2'; g.fillRect(X0 + PC + CW * c + 1, y + 1, CW - 2, RH - 2); }
        g.fillStyle = s === 'HR' || s === '재량' || s === 'CA' ? '#5a3a1a' : '#111'; g.font = `bold ${t.length > 3 ? 15 : 19}px sans-serif`; g.fillText(t, cx, y + 26, CW - 6);
        g.font = '12px sans-serif'; g.fillStyle = '#4a5466'; g.fillText(s === 'CA' ? '동아리' : tn ? `(${tn[0]})` : '', cx, y + 45); } }
    g.strokeStyle = '#6a7380'; g.lineWidth = 1.2; const yB = Y0 + HR + 7 * RH;
    for (let c = 0; c <= 7; c++) { const x = c === 0 ? X0 : X0 + PC + CW * (c - 1); g.beginPath(); g.moveTo(x, Y0); g.lineTo(x, yB); g.stroke(); }
    for (let r = 0; r <= 8; r++) { const y = r === 0 ? Y0 : Y0 + HR + (r - 1) * RH; g.beginPath(); g.moveTo(X0, y); g.lineTo(w - 12, y); g.stroke(); }
    g.strokeStyle = '#a03030'; g.lineWidth = 2; g.beginPath(); g.moveTo(X0, Y0 + HR + 4 * RH); g.lineTo(w - 12, Y0 + HR + 4 * RH); g.stroke();   // 점심시간
    g.textAlign = 'left'; g.fillStyle = '#333'; g.font = '13px sans-serif';
    const notes = ['※ 12:40 ~ 13:30 점심시간 · 토요일 4교시 (CA 특별활동)', '※ 둘째 · 넷째 토요일 휴업 (주5일 수업제 격주 시행)'];
    if (CI.grade === 3) notes.push('※ 0교시 07:30 ~ 08:20 · 야간 자율학습 ~ 22:00 (수능 11.13)'); else notes.push(`※ 방과후 16:30 ~ 18:10 · ${CI.lang2 ? `제2외국어 ${CI.lang2}` : '한문 · 재량 활동 포함'}`);
    notes.forEach((t, i) => g.fillText(t, X0, yB + 22 + i * 20, w - 24));
  }
  // 반마다 다른 종이 · 이름표 한 장 (512²): 책상 이름 스티커 24 · 사물함 명찰 · 출석부 표지 이름표 — 반 하나 = 재질 하나로 합친다
  function classLabels(name, seats, lk, lec, y0) {
    const CI = classInfo(name); if (!CI) return; const key = 'clsLbl:' + name, st = CI.students, N = st.length, A = 512;
    const order = st.map((q, i) => i); { let h = CI.cls * 97 + CI.grade * 13; for (let k = N - 1; k > 0; k--) { h = (h * 1103515245 + 12345) >>> 0; const j = h % (k + 1); [order[k], order[j]] = [order[j], order[k]]; } }   // 자리 배치표 (번호 섞음)
    const c = document.createElement('canvas'); c.width = c.height = A; const g = c.getContext('2d'); g.textBaseline = 'middle'; g.textAlign = 'center';
    seats.forEach((s, i) => { const q = st[order[i % N]], x = (i % 4) * 128, y = ((i / 4) | 0) * 32; g.fillStyle = '#faf8ee'; g.fillRect(x, y, 128, 32); g.strokeStyle = '#4a70b0'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, 126, 30);
      g.fillStyle = '#1a2a6a'; g.font = 'bold 17px sans-serif'; g.fillText(`${CI.grade}-${CI.cls} ${String(q.no).padStart(2, '0')} ${q.name}`, x + 64, y + 17, 120); });
    const lkN = Math.min(72, lk.n * 3); for (let i = 0; i < lkN; i++) { const x = (i % 8) * 64, y = 196 + ((i / 8) | 0) * 20, q = st[i]; g.fillStyle = '#f0ead6'; g.fillRect(x, y, 64, 20); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(x, y, 64, 3);
      if (q) { g.fillStyle = i % 5 === 2 ? '#222' : '#1a2a6a'; g.font = '13px sans-serif'; g.fillText(`${q.no}. ${q.name}`, x + 32, y + 11, 60); } }
    g.fillStyle = '#fbfaf2'; g.fillRect(0, 400, 128, 76); g.fillStyle = '#1a3a2a'; g.font = 'bold 15px sans-serif'; g.fillText('2008 출석부', 64, 418); g.font = 'bold 19px sans-serif'; g.fillText(`${CI.grade}학년 ${CI.cls}반`, 64, 442); g.font = '13px sans-serif'; g.fillText(`담임 ${CI.homeroom}`, 64, 464);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    mat[key] = mats[key] = new THREE.MeshStandardMaterial({ map: t, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2 });
    const quad = (w, h, u0, v0, u1, v1) => { const q = new THREE.PlaneGeometry(w, h), uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) ? u1 : u0) / A, 1 - (uv.getY(i) ? v0 : v1) / A); return q; };
    seats.forEach(([cx, cz], i) => { const q = quad(.1, .025, (i % 4) * 128, ((i / 4) | 0) * 32, (i % 4) * 128 + 128, ((i / 4) | 0) * 32 + 32); q.rotateX(-Math.PI / 2); q.rotateY(Math.PI / 2); q.translate(cx + DESK_STICK[0], y0 + DESK_STICK[1], cz + DESK_STICK[2]); G(key, q); });   // 학생 쪽(+x) 모서리 · 글자 위가 칠판 쪽
    for (let i = 0; i < lkN; i++) { const k = (i / 3) | 0, r = 2 - (i % 3), cw = (lk.zB - lk.zA) / lk.n, za = lk.zA + k * cw, ya = lk.y + r * lk.h / 3;   // 번호는 열마다 위에서 아래로
      const q = quad(cw * .47, .037, (i % 8) * 64, 196 + ((i / 8) | 0) * 20, (i % 8) * 64 + 64, 196 + ((i / 8) | 0) * 20 + 20); q.rotateY(-Math.PI / 2); q.translate(lk.x - .4235, ya + lk.h / 3 * .68, za + cw * .455); G(key, q); }
    { const q = quad(.1, .06, 0, 400, 128, 476); q.rotateX(-Math.PI / 2); q.rotateY(-Math.PI / 2); q.translate(-.02, .0455, -.26); q.rotateZ(LT); q.translate(lec[0], y0 + 1.0, lec[1]); G(key, q); }   // 교탁 위 출석부 표지
  }
  function classDecor(name, x1, zc, y0) {
    let hsh = 0; for (const ch of name) hsh = (hsh * 31 + ch.charCodeAt(0)) >>> 0;
    const CI = classInfo(name) || classInfo(1, 1), [a, b] = weekDuty(CI);   // 주번: 그 반 명렬에서
    const put = (mesh, y, z, dx = .046) => { mesh.position.set(x1 + dx, y, z); mesh.rotation.y = Math.PI / 2; root.add(mesh); };
    // 칠판 필기: 칠판 전체 크기의 투명 판 — 보는 사람 기준 오른쪽 1/3 에만 분필 글씨
    put(canvasPlane(4.8, 1.2, 1536, 384, (g, w, h) => { g.clearRect(0, 0, w, h); const x = w * .7; g.strokeStyle = 'rgba(235,235,225,.55)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 30, 30); g.lineTo(x - 30, h - 30); g.stroke();
      g.fillStyle = 'rgba(242,242,232,.85)'; g.font = 'bold 50px serif'; g.fillText(CI.grade === 3 ? '10월 10일 (금)  수능 D-34' : '10월 10일 (금)  학예제 D-5', x, 90); g.font = 'bold 44px serif'; g.fillText(`주번: ${a}`, x, 170); g.fillText(`        ${b}`, x, 230);
      g.font = '36px serif'; g.fillStyle = 'rgba(242,242,232,.7)'; g.fillText(['※ 7교시 후 청소', '※ 석식 · 야자 신청서 제출', '※ 학예제 합창 연습 6교시', '※ 가정통신문 서명 받아 오기'][hsh % 4], x, 310); }, null, true), y0 + 1.55, zc);
    // 시간표 (칠판 오른쪽 벽): 흰 종이 + 요일 칸
    const z2 = zc - 2.4 - .65;
    put(canvasPlane(.8, 1.05, 480, 630, (g, w, h) => ttDraw(g, w, h, CI), 'tt:' + name), y0 + 1.6, z2, .018);   // 시간표는 칠판 옆 맨 벽에 붙인다 (제7차 교육과정 · 반마다 다른 과목 순서 · 담당 선생님)
    // 칠판 위: 가운데 태극기 액자 · 왼쪽 교훈 액자 (나무 테두리)
    flagTex = flagTex || makeFlag();
    const frame = (w, h, y, z, mat) => { const fr = new THREE.Mesh(new THREE.BoxGeometry(.03, h + .06, w + .06), M('frameWood', () => new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: .6 }))); fr.position.set(x1 + .03, y, z); root.add(fr); const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); p.position.set(x1 + .047, y, z); p.rotation.y = Math.PI / 2; root.add(p); };
    frame(.6, .4, y0 + 2.68, zc, M('flagFrame', () => new THREE.MeshStandardMaterial({ map: flagTex, roughness: .7 })));
    frame(1.3, .34, y0 + 2.68, zc + 1.35, canvasPlane(1.3, .34, 520, 136, (g, w, h) => { g.fillStyle = '#f4f0e2'; g.fillRect(0, 0, w, h); g.fillStyle = '#7a1a1a'; g.font = 'bold 30px serif'; g.textAlign = 'center'; g.fillText('교  훈', w / 2, 44); g.fillStyle = '#1a1a1a'; g.font = 'bold 40px serif'; g.fillText(MOTTO08, w / 2, 104); }, 'motto').material);
    // 칠판 위 오른쪽: 급훈 액자 — 반마다 다른 문구 (학년 분위기: 1학년 다짐 · 2학년 반 농담 · 3학년 수능), 전교 급훈 한 장 아틀라스(1024², 2×8 칸)를 UV 로 잘라 병합 (재질 1 · 드로콜 1)
    { const gi = ghIndex((root.name || '') + '|' + name + '|' + y0.toFixed(1) + '|' + x1.toFixed(1), CI && classInfo(name) ? CI.grade : 0), A = 1024, AH = Math.ceil(GH08.length / 2) * 128, cx = gi % 2, cy = gi >> 1;
      if (!mat.ghAtlas) mat.ghAtlas = mats.ghAtlas = (() => { const c = document.createElement('canvas'); c.width = A; c.height = AH; const g = c.getContext('2d'), BR = '"Nanum Brush Script", "Nanum Myeongjo", "Gungsuh", "궁서", "Batang", serif';
        GH08.forEach((t, i) => { const x = (i % 2) * 512, y = (i >> 1) * 128; g.fillStyle = ['#f6f2e6', '#f3eedc', '#f7f4ea'][i % 3]; g.fillRect(x, y, 512, 128); g.strokeStyle = 'rgba(120,90,50,.35)'; g.lineWidth = 3; g.strokeRect(x + 6, y + 6, 500, 116);
          g.fillStyle = '#9a1c1c'; g.font = `bold 30px ${BR}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('급', x + 40, y + 44); g.fillText('훈', x + 40, y + 84);
          g.strokeStyle = 'rgba(154,28,28,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 70, y + 20); g.lineTo(x + 70, y + 108); g.stroke();
          g.fillStyle = '#161616'; const L = t.split('\n'), fs = L.length > 1 ? 34 : t.length > 11 ? 36 : 46; g.font = `bold ${fs}px ${BR}`;
          L.forEach((l, k) => g.fillText(l, x + 290, y + 64 + (k - (L.length - 1) / 2) * (fs + 8), 410)); });
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshStandardMaterial({ map: t, roughness: .85, polygonOffset: true, polygonOffsetFactor: -2 }); })();
      const fr = new THREE.Mesh(new THREE.BoxGeometry(.03, .4, 1.36), M('frameWood', () => new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: .6 }))); fr.position.set(x1 + .03, y0 + 2.68, zc - 1.35); root.add(fr);
      const q = new THREE.PlaneGeometry(1.3, .325), uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (cx * 512 + uv.getX(i) * 512) / A, 1 - (cy * 128 + (1 - uv.getY(i)) * 128) / AH);
      q.rotateY(Math.PI / 2); q.translate(x1 + .047, y0 + 2.68, zc - 1.35); G('ghAtlas', q);  }
  }
  function classroom(r, f, y0, type = 'class', name = '') {
    clsRoom = { name, f };
    const x1 = r.x1 + S.wall / 2, x2 = r.x2 - S.wall / 2, z1 = S.wall / 2, z2 = zS;
    if (!type.startsWith('toilet')) box('deco', x1, x2, y0, y0 + .02, z1, z2);   // 2008 교실 바닥: PVC 데코타일 300각 (예전 참나무 마루 스캔) — 특별실은 제 바닥을 위에 덧깐다 · 화장실 칸은 타일 바닥을 따로 깐다
    const wetRoom = type.startsWith('toilet');   // 화장실 칸은 타일 벽이 마감을 대신한다 (페인트 · 징두리 마감과 같은 면에 겹쳐 깜박이던 것)
    if (!wetRoom) finishX(x1, x2, z2 - .001, -1, y0, [{ a: x1 + .4, b: x2 - .4, y1: .9, y2: 2.4 }]);
    for (let k = 0; k < 4; k++) radiator(x1 + 1 + k * 2, x1 + 2.2 + k * 2, y0 + .15, z2 - .2, z2 - .08);   // 창 아래 주물 라디에이터
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) fluor(x1 + 1.6 + i * 2.9, y0 + S.CEIL - .05, z1 + 1.3 + j * 2.4, false);
    detector((x1 + x2) / 2, y0 + S.CEIL, (z1 + z2) / 2);
    if (type.includes('+')) {   // 한 칸을 칸막이로 나눈 두 방 (앞문 → 서쪽 방, 뒷문 → 동쪽 방)
      const [ta, tb] = type.split('+'), xm = (x1 + x2) / 2, [na, nb] = name.split(' · ');
      wallZ('wall', xm - S.wall / 2, xm + S.wall / 2, S.wall / 2, zS, y0); if (!wetRoom) { finishZ(xm - S.wall / 2, -1, S.wall / 2, zS, y0); finishZ(xm + S.wall / 2, 1, S.wall / 2, zS, y0); }
      props.push({ kind: 'room', type: ta, label: na, x: (x1 + xm) / 2, y: y0, z: (z1 + z2) / 2, floor: f, x1, x2: xm - S.wall / 2, z1, z2 });
      props.push({ kind: 'room', type: tb, label: nb, x: (xm + x2) / 2, y: y0, z: (z1 + z2) / 2, floor: f, x1: xm + S.wall / 2, x2, z1, z2 });
      if (ta === 'toiletM') { props.pop(); props.pop(); toiletRoom(x1 - .1, xm - S.wall / 2 + .1, '남', f, y0); toiletRoom(xm + S.wall / 2 - .1, x2 + .1, '여', f, y0); return; }   // 1층 화장실 2개 (남 · 여)
      special(ta, x1, xm - S.wall / 2, z1, z2, y0, f); special(tb, xm + S.wall / 2, x2, z1, z2, y0, f); return;
    }
    const nxR = LY.rooms[LY.rooms.indexOf(r) + 1];
    if (type === 'staff' && f === 0 && opt.southEntry && nxR && nxR.kind === 'core') {   // 교무실 · 행정실: 현관 서쪽 2.25m 까지 한 방
      const xe = nxR.x1 + OFFICE_EXT - S.wall / 2;
      box('deco', x2, xe, y0, y0 + .02, z1, z2); finishX(x2, xe, z2 - .001, -1, y0, [{ a: x2 + .3, b: xe - .3, y1: .9, y2: 2.4 }]);
      for (let j = 0; j < 3; j++) fluor(x2 + 1.1, y0 + S.CEIL - .05, z1 + 1.3 + j * 2.4, false);
      props.push({ kind: 'room', type, label: name, x: (x1 + xe) / 2, y: y0, z: (z1 + z2) / 2, floor: f, x1, x2: xe, z1, z2 });
      special('office', x1, xe, z1, z2, y0, f); return;
    }
    props.push({ kind: 'room', type, label: name, x: (x1 + x2) / 2, y: y0, z: (z1 + z2) / 2, floor: f, x1, x2, z1, z2 });
    if (type === 'bcast') { const ci = LY.rooms.filter(q => q.kind === 'class').indexOf(r); if (PLAN[f][ci + 1] === 'bcast') special(type, x1, x2 + S.bay, z1, z2, y0, f); return; }   // 두 칸 방송실: 첫 칸에서 18m 로 한 번에
    if (type !== 'class' && type !== 'empty') { special(type, x1, x2, z1, z2, y0, f); return; }
    // 교단(높이 0.2) + 녹색 칠판 4.8m + 분필 받침 — 앞쪽(서측 벽)
    box('wood', x1, x1 + 1.2, y0, y0 + .2, z1 + 1.2, z2 - 1.2, { solid: false });
    walk.push({ x1, x2: x1 + 1.2, z1: z1 + 1.2, z2: z2 - 1.2, h: () => y0 + .2, f });
    { const g = new THREE.BoxGeometry(.03, 1.2, 4.8); g.translate(x1 + .025, y0 + 1.55, (z1 + z2) / 2); G('chalk', g); }   // 기본 상자 UV: 칠판 면 한 장에 텍스처 1장 (반복 무늬 없이)
    box('tray', x1 + .04, x1 + .12, y0 + .9, y0 + .94, (z1 + z2) / 2 - 2.4, (z1 + z2) / 2 + 2.4);
    { const zc = (z1 + z2) / 2, yt = y0 + .94;   // 분필 받침 위: 칠판지우개 2개(펠트 + 나무 등) · 분필 종이갑 (흰 · 색분필)
      [zc - 1.6, zc + .9].forEach(z => { box('rubber', x1 + .05, x1 + .11, yt, yt + .012, z, z + .14); box('wood', x1 + .055, x1 + .105, yt + .012, yt + .04, z + .005, z + .135); });
      box('white', x1 + .05, x1 + .11, yt, yt + .06, zc - .9, zc - .78); box('recycY', x1 + .05, x1 + .11, yt, yt + .06, zc - .76, zc - .66); }
    if (type === 'class') classDecor(name, x1, (z1 + z2) / 2, y0);   // 칠판 필기(한쪽) · 시간표 · 교훈 · 태극기 액자
    // 교탁
    lectern(x1 + 1.8, (z1 + z2) / 2, y0);
    // 학생 책상 · 의자 6열 × 4줄 = 24석 (줄 사이 0.5m 이상 — 책상 사이로 지나다닐 수 있다) (1인용 650×500, 통로 0.6m)
    // 복도 쪽 1.25m는 앞 · 뒷문 동선으로 비우고, 맨 뒷줄은 뒷문 앞을 막지 않게 1.5m 띄운다
    // 3분단 × 짝꿍 2열: 분단 사이 통로(약 0.7m)로 교실 안 어디든 걸어갈 수 있다
    // 3분단 × 짝꿍 2열 × 4줄 = 24석 — 반듯하게 줄 맞춤, 분단 사이 통로는 같은 너비로, 의자는 책상 쪽으로 붙여 넣는다
    const cols = 6, rows = 4, X0 = x1 + 2.9, XL = x2 - 1.55, dx = (XL - X0) / (rows - 1), PW = 1.48, zA = z1 + 1.2, zB = z2 - 1.0, gStep = (zB - zA - PW) / 2;
    const colZ = j => zA + ((j / 2) | 0) * gStep + (j % 2 ? PW - .37 : .37);
    const zz0 = zA, seats = [];
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      const cx = X0 + i * dx, cz = colZ(j);
      // 실사 학교 책걸상 모델 (Poly Haven SchoolDesk_01 · SchoolChair_01) — 칠판(서쪽)을 바라본다
      mdl('SchoolDesk_01', cx, y0, cz, DESK_RY); seats.push([cx, cz]);
      col.push({ x1: cx - .28, x2: cx + .28, z1: cz - .36, z2: cz + .36, y1: y0, y2: y0 + .76 });
      { const j1 = hsh(cx, cz, 91), j2 = hsh(cx, cz, 92); mdl('SchoolChair_01', cx + .5 + (j1 > .8 ? .1 + j2 * .12 : j1 * .05), y0, cz + (j2 - .5) * .06, CHAIR_RY + (j1 - .5) * (j1 > .8 ? .5 : .16)); }   // 의자: 똑같이 줄 맞춘 복제 대신 조금씩 비뚤게 · 몇 개는 뒤로 빼 둔 채   // 의자 앞 끝이 책상 뒤에 살짝 들어가되 겹치지 않게
    }
    if (type === 'class') {   // 데코타일 위 닳은 동선: 분단 사이 통로 · 교탁 앞 · 복도 쪽 문 동선 (교실 한 칸 = 텍스처 한 장)
      const W = x2 - x1, D = z2 - z1, lanes = [0, 1].map(k => [(zA + k * gStep + PW - z1) / D, (zA + (k + 1) * gStep - z1) / D]);
      mat.wear = mat.wear || M('wear', () => PT.MAT.wear(lanes, [1.2 / W, (X0 - .45 - x1) / W]));
      const g = new THREE.PlaneGeometry(W, D); g.rotateX(-Math.PI / 2); g.translate((x1 + x2) / 2, y0 + .0215, (z1 + z2) / 2); G('wear', g);
    }
    // 뒤쪽 사물함 (36칸, 높이 1.2) + 게시판
    lockerWall(x2 - .02, z1 + .3, z2 - .3, y0, 1.2);
    if (type === 'class') deskClutter(seats, y0, DX && f === 0 ? name.replace(/^(\d)학년 (\d+)반$/, '$1-$2') : null);
    if (type === 'class') classLife(seats, x1, x2, z1, z2, y0);   // 생활감: 책상 밑 실내화 · 사물함 위 화분 · 책 · 공 · 반쯤 열린 사물함 · 분필 토막 (정점 색 clutter 한 재질에 병합 — 드로콜 0)
    if (type === 'class') classLabels(name, seats, { x: x2 - .02, zA: z1 + .3, zB: z2 - .3, y: y0, h: 1.2, n: Math.round((z2 - .3 - z1 - .3) / .36) }, [x1 + 1.8, (z1 + z2) / 2], y0);   // 책상 이름 스티커 · 사물함 명찰 · 출석부 (반마다 다른 명렬)
    corkBoardZ(x2 - .02, -1, z1 + 1, z2 - 1, y0 + 1.4, y0 + 2.4);   // 뒷벽 학급 게시판
    if (type === 'class') { const bp = canvasPlane(2.4, .9, 960, 360, backBoardDraw(classInfo(name)), 'backBoard08:' + name, true); bp.position.set(x2 - .052, y0 + 1.9, z1 + 2.4); bp.rotation.y = -Math.PI / 2; root.add(bp); }   // 2008 학급 게시물: 급식 식단표 · 청소 당번표 · 수능 D-day
    // 3학년 2반(윤하늘의 반): 교탁 위 담임 수첩 · 교환일기 · 개근 스티커판 · 첫 번째 메모
    if (name === '3학년 2반' && !opt.noClues) { clueNote('n27', x1 + 1.8, y0 + 1.0, (z1 + z2) / 2, f, .2); clueNote('n28', x1 + 3.0, y0 + .74, zz0 + .36, f, -.3); clueNote('q1a', x2 - .03 - .05, y0 + 1.3, z1 + 2.0, f); clueNote('n29', x1 + 3.0, y0 + .74, zz0 + 1.08, f, .5); }
    // 태극기 액자 · 스피커 · 시계
    if (type !== 'class' && !MAINB) box('white', x1 + .02, x1 + .08, y0 + 2.25, y0 + 2.55, (z1 + z2) / 2 - .35, (z1 + z2) / 2 + .35); else if (type !== 'class') { const zc = (z1 + z2) / 2; box('dkwood', x1 + .02, x1 + .08, y0 + 2.22, y0 + 2.58, zc - .26, zc + .26); deco09(6, x1 + .081, y0 + 2.4, zc, .48, .32, 'x+'); }   // 태극기 액자 (일반 교실은 classDecor 의 액자가 있다 — 같은 자리에 흰 판이 겹쳐 튀어나오던 중복)
    mdl('wall_speaker', x1 + .006, y0 + 2.45, z1 + .65, Math.PI / 2);   // 교내 방송 스피커 (Blender 모델 · 아래로 숙인 아이보리 함 + 망)
    if (type === 'class' && hsh(x1, z1, 77) > .35) { mdl('milk_crate', x1 + 2.2, y0, z1 + .32, (hsh(x1, z1, 78) - .5) * .3); col.push({ x1: x1 + 1.99, x2: x1 + 2.41, z1: z1 + .15, z2: z1 + .49, y1: y0, y2: y0 + .15 }); }   // 앞문 옆 우유 급식 상자 (반마다 있거나 없다 · 두 팩은 이미 가져갔다)
    mdl('wall_clock', x2 - .004, y0 + 2.4, (z1 + z2) / 2, -Math.PI / 2);   // 뒷벽 벽시계 (실사)
    mdl('ceiling_fan', x1 + 3.4, y0 + S.CEIL, (z1 + z2) / 2 - 1.8); mdl('ceiling_fan', x1 + 6.6, y0 + S.CEIL, (z1 + z2) / 2 + 1.8);   // 천장 선풍기 2대
    // 2008 교실 기본 설비: 칠판 옆 벽걸이 42" PDP TV (브래킷) · 뒷벽 창가 쪽 벽걸이 에어컨 · 교탁 옆 교사용 LCD PC
    { const tz = (z1 + z2) / 2 + 2.55; clsBox('tv', x1 + .02, x1 + .285, y0 + 1.85, y0 + 2.45, tz - .02, tz + .92); rm('TV', x1 + .006, y0 + 2.15, tz + .45, HP); muteR(() => { box('alu', x1 + .02, x1 + .2, y0 + 2.15, y0 + 2.25, tz + .4, tz + .5); box('rubber', x1 + .2, x1 + .28, y0 + 1.85, y0 + 2.45, tz - .02, tz + .92); box('screen', x1 + .28, x1 + .285, y0 + 1.89, y0 + 2.41, tz + .02, tz + .88); }); }
    // 에어컨: 예전 스탠드형(앞 창가 구석 바닥)이 같은 자리 청소함 · 빗자루와 통째로 겹쳤다 → 뒷벽 창가 쪽 높이 벽걸이형 (사물함 · 게시판 위, 냉매관은 창 쪽 벽으로)
    { const ax2 = x2 - .02, ax1 = ax2 - .22, az1 = z2 - 1.05, az2 = z2 - .15, ay = y0 + 2.42;
      clsBox('ac', ax1, ax2, ay, ay + .3, az1, az2); rm('AC', ax2, ay, (az1 + az2) / 2, -HP); muteR(() => { box('white', ax1, ax2, ay, ay + .3, az1, az2);
      box('rubber', ax1 - .005, ax1, ay + .03, ay + .07, az1 + .04, az2 - .04);   // 아래 토출구
      box('screen', ax1 - .006, ax1, ay + .2, ay + .24, az2 - .2, az2 - .1); box('exitG', ax1 - .008, ax1 - .004, ay + .21, ay + .23, az2 - .09, az2 - .07); });   // 표시창 · 전원 LED
      box('white', ax2 - .1, ax2 - .04, ay + .08, ay + .14, az2, z2); }   // 냉매관 커버 → 창 쪽 벽
    { const ax = x1 + 1.95, bx = x1 + 2.55, az = (z1 + z2) / 2 + 1.7, bz = (z1 + z2) / 2 + 2.3;   // 교사용 PC 책상: 예전 통나무 상자 → 상판 (앞 모서리 둥근 띠) · 철제 다리 4 · 앞가림판 · 본체 선반
      rm('TDESK', (ax + bx) / 2, y0, (az + bz) / 2, HP); muteR(() => {
      box('lectern', ax, bx, y0 + .69, y0 + .72, az, bz); { const g = new THREE.CylinderGeometry(.015, .015, bz - az, 8); g.rotateX(Math.PI / 2); g.translate(bx, y0 + .705, (az + bz) / 2); G('lectern', g); }
      for (const [lx, lz] of [[ax + .03, az + .03], [bx - .03, az + .03], [ax + .03, bz - .03], [bx - .03, bz - .03]]) box('deskLeg', lx - .015, lx + .015, y0, y0 + .69, lz - .015, lz + .015);
      box('lectern', ax + .02, ax + .035, y0 + .25, y0 + .66, az + .04, bz - .04); box('deskLeg', ax + .03, bx - .03, y0 + .12, y0 + .14, az + .03, bz - .03);
      });
      col.push({ x1: ax, x2: bx, z1: az, z2: bz, y1: y0, y2: y0 + .72 }); } rm('LCD', x1 + 2.2, y0 + .722, (z1 + z2) / 2 + 2.0, HP, { s: .85 }); muteR(() => retroPC(x1 + 2.2, y0 + .72, (z1 + z2) / 2 + 2.0, 'x+', { tower: null, kb: true, scale: .85, lcd: true }));
    classBins(x1 + .66, z2, y0);   // 청소함 옆 창가 구석: 2008년식 교실 분리수거함 3통 (실외용 철제 쓰레기통 모델을 바꿨다)
    classExtras(x1, x2, z1, z2, y0);   // 창 커튼 · 청소함
    if (type === 'class') era08Class(name, f, x1, x2, z1, z2, y0);   // 2008: 실물화상기 · 달력 · 환경미화 (203 멀티미디어 설비)
  }
  // 교실 분리수거함 (2008 공립 고교 교실): 회색 일반쓰레기 · 파랑 재활용(캔 · 플라스틱) · 초록 종이류 — PP 사각 통 (W400 D360 H620) + 앞으로 젖히는 스윙 뚜껑 · 앞면 라벨.
  //   창가 벽(z2)에 붙여 바닥에 놓고, 청소함(x1 ~ x1 + .55) 바로 옆 → 교단 · 책상 줄(x1 + 2.6~) · 앞문 동선과 겹치지 않는다
  function classBins(xa, z2, y0) {
    mat.binGr = mat.binGr || M('binGr', () => new THREE.MeshStandardMaterial({ color: 0x8c9196, roughness: .55 }));
    const zb1 = z2 - .5, zb2 = z2 - .14, H = .6, W = .4;
    [['binGr', '일반쓰레기', '#5a5e62'], ['recycB', '재활용 (캔·플라스틱)', '#1e4c8a'], ['recycG', '종이류', '#2a6a34']].forEach(([k, t, c], i) => {
      const xb1 = xa + i * .43, xb2 = xb1 + W, tint = [0x9a9fa4, 0x2f62a8, 0x35803f][i];
      rm('BIN', (xb1 + xb2) / 2, y0, (zb1 + zb2) / 2, Math.PI, { tint, s: .97 }); rm('BINF', (xb1 + xb2) / 2, y0 + .6805, (zb1 + zb2) / 2 - .1198, Math.PI, { tint, s: .97, rx: .66 });
      muteR(() => {
      box(k, xb1 + .015, xb2 - .015, y0, y0 + .03, zb1 + .015, zb2 - .015);   // 바닥 테두리 (살짝 좁은 밑동)
      box(k, xb1, xb2, y0 + .03, y0 + H, zb1, zb2);   // 몸통
      box(k, xb1 - .01, xb2 + .01, y0 + H, y0 + H + .035, zb1 - .012, zb2 + .005);   // 뚜껑 테
      box('rubber', xb1 + .05, xb2 - .05, y0 + H + .035, y0 + H + .04, zb1 + .02, zb1 + .2);   // 스윙 플랩 (어두운 틈)
      box(k, xb1 + .06, xb2 - .06, y0 + H + .04, y0 + H + .06, zb1 + .21, zb1 + .24);   // 플랩 축
      });
      const lb = canvasPlane(.32, .14, 256, 112, (g, w, h) => { g.fillStyle = '#f6f4ec'; g.fillRect(0, 0, w, h); g.fillStyle = c; g.fillRect(0, 0, w, 30); g.fillStyle = '#fff'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('분리수거', w / 2, 16);
        g.fillStyle = c; g.font = `bold ${t.length > 6 ? 26 : 40}px sans-serif`; g.fillText(t, w / 2, 72); }, 'clsBin' + i);
      lb.position.set((xb1 + xb2) / 2, y0 + .43, RM3 ? zb1 + .0045 : zb1 - .002); lb.rotation.y = Math.PI; if (RM3) lb.rotation.x = .0415; lb.name = 'RB_clsBinLabel'; root.add(lb);
    });
    col.push({ x1: xa - .02, x2: xa + 1.27, z1: zb1 - .03, z2: z2, y1: y0, y2: y0 + .7 }); clsBox('bins', xa - .02, xa + 1.27, y0, y0 + .7, zb1 - .03, z2);
    props.push({ kind: 'binLook', x: xa + .63, y: y0 + .8, z: zb1 - .1 });   // 상호작용(분리수거함 들여다보기) 자리 — game.js 가 읽는다
  }
  // 교실 세부: 남쪽 창 커튼(레일 + 양 끝 · 가운데에 묶어 걷은 주름) · 교단 옆 창가 구석 철제 청소함(빗자루 · 대걸레)
  function classExtras(x1, x2, z1, z2, y0) {
    box('alu', x1 + .5, x2 - .3, y0 + 2.5, y0 + 2.53, z2 - .11, z2 - .07);   // 커튼 레일
    for (const cx of [x1 + .78, (x1 + x2) / 2, x2 - .55]) rm('CURT', cx, y0 + .945, z2 - .092, Math.PI);
    if (!RM3) for (const cx of [x1 + .78, (x1 + x2) / 2, x2 - .55]) for (let k = 0; k < 5; k++) { const xa = cx - .2 + k * .08, dz = k % 2 ? .02 : 0;   // 주름 5겹 (앞뒤 엇갈림)
      box('clsCurtain', xa, xa + .085, y0 + .95, y0 + 2.5, z2 - .1 - dz, z2 - .075 - dz); }
    const lx1 = x1 + .05, lx2 = x1 + .55, lz1 = z2 - .85, lz2 = z2 - .3;   // 청소함 (W550 D500 H1750, 문은 교실 쪽 +x)
    rm('BROOM', (lx1 + lx2) / 2, y0, (lz1 + lz2) / 2, HP); muteR(() => cabinetD(lx1, lx2, lz1, lz2, y0, 1.75, 'steelG', 'x+')); clsBox('cabinet', lx1, lx2 + .05, y0, y0 + 1.75, lz1, lz2);
    if (!RM3) for (let k = 0; k < 3; k++) box('rubber', lx2 - .002, lx2 + .004, y0 + 1.55, y0 + 1.6, lz1 + .12 + k * .05, lz1 + .14 + k * .05);   // 환기 갤러리
    const lbl = canvasPlane(.3, .1, 192, 64, (g, w, h) => { g.fillStyle = '#f4f0e2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#333'; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4); g.fillStyle = '#222'; g.font = 'bold 38px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('청 소 함', w / 2, h / 2 + 2); }, 'cleanLbl');
    lbl.position.set(lx2 + (RM3 ? .002 : .033), y0 + 1.35, (lz1 + lz2) / 2); lbl.rotation.y = Math.PI / 2; lbl.name = 'RB_cleanLabel'; root.add(lbl);
    // 청소함 옆 (칠판 쪽) 벽 구석: 벽에 기댄 빨간 플라스틱 빗자루 · 면 대걸레 · 서서 쓰는 쓰레받기 (충돌 상자 안 — 동선 밖)
    const lean = (key, gg, x, y, z, a) => { gg.rotateZ(a); gg.translate(x, y, z); G(key, gg); };
    { const z = lz1 - .14; lean('alu', new THREE.CylinderGeometry(.012, .012, 1.2, 6), x1 + .2, y0 + .66, z, .1); box('broomR', x1 + .2, x1 + .26, y0 + .03, y0 + .12, z - .13, z + .13);   // 빗자루 자루 · 머리
      for (let k = 0; k < 6; k++) box('broomR', x1 + .21, x1 + .25, y0, y0 + .04, z - .12 + k * .045, z - .09 + k * .045); }   // 솔 다발
    { const z = lz1 - .36, yp = y0 + .2;   // 교단 위
      lean('wood', new THREE.CylinderGeometry(.013, .013, 1.3, 6), x1 + .2, yp + .72, z, .08); box('alu', x1 + .2, x1 + .3, yp + .1, yp + .14, z - .06, z + .06);   // 대걸레 자루 · 집게
      for (let k = 0; k < 7; k++) { const a = (k - 3) * .25; box('mop', x1 + .25 + Math.cos(a) * .03 - .03, x1 + .25 + Math.cos(a) * .03 + .01, yp, yp + .12, z + Math.sin(a) * .07 - .018, z + Math.sin(a) * .07 + .018); } }   // 늘어진 면 가닥
    { const z = lz1 - .56, yp = y0 + .2; box('recycB', x1 + .14, x1 + .18, yp, yp + .2, z - .08, z + .08); box('recycB', x1 + .18, x1 + .28, yp, yp + .015, z - .08, z + .08); lean('recycB', new THREE.CylinderGeometry(.01, .01, .7, 6), x1 + .17, yp + .5, z, .06); }   // 쓰레받기
    col.push({ x1: x1 + .02, x2: x1 + .36, z1: lz1 - .68, z2: lz1, y1: y0, y2: y0 + 1.4 }); clsBox('brooms', x1 + .02, x1 + .36, y0, y0 + 1.4, lz1 - .68, lz1);
  }
  // 교실 설비 배치 점검용 (청소함 · 분리수거함 · 빗자루 · 에어컨 · TV 상자) — tests / 디버그가 겹침을 센다
  function clsBox(kind, x1, x2, y1, y2, z1, z2) { clsBoxes.push({ room: clsRoom.name, floor: clsRoom.f, kind, x1, x2, y1, y2, z1, z2 }); }
  // ── 특별실 집기 ──
  function desk(x, z, w = 1.4, d = .7, h = .74, key = 'deskTop') { box(key, x - w / 2, x + w / 2, y_ + h - .04, y_ + h, z - d / 2, z + d / 2);
    if (key === 'steelTop') { const g = new THREE.BoxGeometry(w - .08, .003, d - .08); g.translate(x, y_ + h + .0015, z); G('deskMat', g); }   /* 교무실 철제 책상: 녹색 고무 매트 + 유리 (매트 한 장에 텍스처 1장) */ box('steelG', x - w / 2 + .02, x - w / 2 + .45, y_, y_ + h - .04, z - d / 2 + .02, z + d / 2 - .02); box('deskLeg', x + w / 2 - .05, x + w / 2 - .02, y_, y_ + h - .04, z - d / 2 + .02, z + d / 2 - .02); box('deskLeg', x - w / 2 + .45, x + w / 2 - .05, y_ + h - .2, y_ + h - .04, z + d / 2 - .04, z + d / 2 - .02);   // 앞가림판
    for (const sz of [-1, 1]) { const fz = z + sz * (d / 2 - .02); for (let k = 1; k < 3; k++) box('rubber', x - w / 2 + .03, x - w / 2 + .44, y_ + k * (h - .04) / 3 - .004, y_ + k * (h - .04) / 3, Math.min(fz, fz + sz * .006), Math.max(fz, fz + sz * .006));   // 서랍 3단 틈
      for (let k = 0; k < 3; k++) box('alu', x - w / 2 + .17, x - w / 2 + .31, y_ + (k + .5) * (h - .04) / 3 - .01, y_ + (k + .5) * (h - .04) / 3 + .01, Math.min(fz, fz + sz * .025), Math.max(fz, fz + sz * .025)); }   // 서랍 손잡이
    col.push({ x1: x - w / 2, x2: x + w / 2, z1: z - d / 2, z2: z + d / 2, y1: y_, y2: y_ + h }); }
  // 책장 한 칸마다 책 줄 (높이 · 두께 · 색이 제각각, 가끔 비스듬히 쓰러진 책 · 빈칸)
  function books(xf, zc, y, side) {   // xf: 책 등(앞면) x · side: 책이 앞면에서 안쪽으로 들어가는 방향의 반대(-1 이면 +x 쪽으로 들어감). 예전엔 side -1 이면 상자 x 순서가 뒤집혀(폭<0) 책이 하나도 안 생겼다
    for (const ly of [.12, .52, .92, 1.32, 1.72]) { let z = zc - .64; while (z < zc + .62) { const t = .025 + br() * .04, h = .2 + br() * .12, dpt = .17 + br() * .05;
      if (br() < .08) { z += .12; continue; }   // 빠진 책 자리
      const key = 'book' + ((br() * 4) | 0); box(key, Math.min(xf, xf - side * dpt), Math.max(xf, xf - side * dpt), y + ly, y + ly + h, z, z + t); z += t + .003; } }
  }
  function chairAt(x, z, face = 1) { officeChair(x, z, y_, face); }
  function chairAtOld(x, z) { box('rubber', x - .22, x + .22, y_ + .42, y_ + .5, z - .22, z + .22); box('rubber', x - .22, x + .22, y_ + .5, y_ + .95, z + .18, z + .24); box('deskLeg', x - .02, x + .02, y_ + .05, y_ + .42, z - .02, z + .02); }
  function cabinet(x1, x2, z1, z2, h = 1.8, key = 'steelG', glassTop = false) { const narrowX = x2 - x1 < z2 - z1, front = narrowX ? (rmx > (x1 + x2) / 2 ? 'x+' : 'x-') : (rmz > (z1 + z2) / 2 ? 'z+' : 'z-'); cabinetD(x1, x2, z1, z2, y_, h, key, front, glassTop); }
  function darkMats() {   // 원목 · 가죽 · 금속 재질 (교장실 · 교사회의실)
    UVM.dkwood = 1.4; UVM.dkpanel = 1.2;
    mat.dkwood = M('dkwood', () => new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (g, w, h) => { for (let k = 0; k < 8; k++) { const v = 52 + (k * 37 % 5) * 6; g.fillStyle = `rgb(${v + 18},${v - 6},${v - 24})`; g.fillRect(0, k * 32, w, 32); for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(20,10,4,${.08 + Math.random() * .12})`; g.beginPath(); const y = k * 32 + Math.random() * 32; g.moveTo(0, y); g.bezierCurveTo(w * .3, y + 3, w * .6, y - 3, w, y); g.stroke(); } g.fillStyle = 'rgba(10,5,2,.55)'; g.fillRect(0, k * 32, w, 1.5); g.fillRect((k * 97) % w, k * 32, 1.5, 32); } }), roughness: .38, metalness: .05 }));
    mat.dkpanel = M('dkpanel', () => new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#4a2c18'; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(20,8,2,${.1 + Math.random() * .15})`; g.beginPath(); const x = Math.random() * w; g.moveTo(x, 0); g.lineTo(x + 4, h); g.stroke(); } g.strokeStyle = 'rgba(15,6,2,.7)'; g.lineWidth = 3; g.strokeRect(10, 10, w - 20, h - 20); }), roughness: .45 }));
    mat.leather = M('leather', () => new THREE.MeshStandardMaterial({ color: 0x18181a, roughness: .42, metalness: .05 }));
    mat.gold = M('gold', () => new THREE.MeshStandardMaterial({ color: 0xc8a040, roughness: .3, metalness: .85 }));
  }
  function artHelpers() {
    const plane = (tex, w, h, x, y, z, ry, basic = false) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), basic ? new THREE.MeshBasicMaterial({ map: tex }) : new THREE.MeshStandardMaterial({ map: tex, roughness: .6 })); m.position.set(x, y, z); m.rotation.y = ry; root.add(m); return m; };
    const ctex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
    return { plane, ctex };
  }
  // ── 본관 특별실 보강 (2차 정비): 상담실 · 진로상담실 · 보건실 · 학생회실 · 시청각실 · 창고 · 컴퓨터실 · 암실 · 교사 휴게실 —
  //   벽에 붙이는 게시물 · 시계 · 건의함 같은 납작한 것 위주 (충돌 · 동선 · 조사 지점은 건드리지 않는다). 방마다 쓰는 벽면은 아래 주석의 빈 구간만 골랐다.
  function roomPlus(type, x1, x2, z1, z2, y0, f) {
    y_ = y0; const zm = (z1 + z2) / 2, xm = (x1 + x2) / 2;
    // 벽 게시물: ax 'x' = 서 · 동 벽(side +1 이면 동쪽을 본다), 'z' = 남 · 북 벽. 종이 한 장 — 제목 띠 + 본문 줄
    const post = (id, ax, w0, side, pos, y, w, h, head, hc, lines, bg = '#f8f4e6') => {
      const p = canvasPlane(w, h, Math.round(w * 420), Math.round(h * 420), (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = hc; g.fillRect(0, 0, W, H * .17); g.fillStyle = '#fff'; g.font = `bold ${Math.round(H * .095)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(head, W / 2, H * .085, W - 12);
        g.fillStyle = '#222'; g.textAlign = 'left'; const fs = Math.round(H * .062); g.font = `${fs}px sans-serif`; lines.forEach((t, i) => g.fillText(t, W * .07, H * .26 + i * fs * 1.55, W * .88)); g.fillStyle = '#c82020'; g.beginPath(); g.arc(W / 2, H * .03, H * .012, 0, 7); g.fill(); }, 'rp_' + id);
      if (ax === 'x') { p.position.set(w0 + side * .006, y0 + y, pos); p.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2; } else { p.position.set(pos, y0 + y, w0 + side * .006); p.rotation.y = side > 0 ? 0 : Math.PI; }
      p.name = 'rp_' + id; root.add(p);
      if (ax === 'x') deco('rp_' + id, w0 - .05, w0 + .05, y0 + y - h / 2, y0 + y + h / 2, pos - w / 2, pos + w / 2); else deco('rp_' + id, pos - w / 2, pos + w / 2, y0 + y - h / 2, y0 + y + h / 2, w0 - .05, w0 + .05); };
    const deco = (id, x1, x2, y1, y2, z1, z2) => wallDeco.push({ id, x1, x2, y1, y2, z1, z2 });
    const clock = (x, y, z, ry) => { mdl('wall_clock', x, y0 + y, z, ry); deco('rp_clock', x - .22, x + .22, y0 + y - .22, y0 + y + .22, z - .22, z + .22); };
    if (type === 'counsel') {   // 상담실: 서쪽 칸막이 벽(빈 벽) · 탁자 위 소품
      post('cns1', 'x', x1, 1, z1 + 2.3, 1.55, .6, .85, '또래 상담', '#2a7a6a', ['고민이 있으면 언제든', '상담실 문을 두드려요', '', '월~금 점심시간 · 방과후', '비밀은 꼭 지켜 드립니다', '', '— 상담 선생님 —']);
      post('cns2', 'x', x1, 1, z1 + 3.4, 1.5, .5, .7, '진로 · 적성 검사', '#3a5aa0', ['2학기 검사 결과', '개별 상담 신청 받습니다', '', '※ 학생부 확인']);
      clock(x1 + .004, 2.4, zm, Math.PI / 2);
      box('lockerM', x1 + .02, x1 + .2, y0 + .95, y0 + 1.25, zm + 1.2, zm + 1.7); box('rubber', x1 + .2, x1 + .205, y0 + 1.12, y0 + 1.14, zm + 1.38, zm + 1.52); deco('rp_cnsBox', x1 + .02, x1 + .2, y0 + .95, y0 + 1.25, zm + 1.2, zm + 1.7);   // 상담 신청함 (투입구) · 벽 장식으로 등록: 감정 카드판이 그 위에 겹쳐 걸렸다
      { const lb = canvasPlane(.17, .07, 170, 70, (g, W, H) => { g.fillStyle = '#f4f0e2'; g.fillRect(0, 0, W, H); g.fillStyle = '#7a3a1a'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('신청함', W / 2, H / 2); }, 'rp_cnsLbl'); lb.position.set(x1 + .206, y0 + 1.2, zm + 1.45); lb.rotation.y = Math.PI / 2; root.add(lb); }
      box('white', xm - .08, xm + .1, y0 + .74, y0 + .83, zm - .1, zm + .08); box('recycY', xm - .5, xm - .2, y0 + .74, y0 + .755, zm + .1, zm + .4); col.push({ x1: xm - .2, x2: xm + .22, z1: zm - .2, z2: zm + .18, y1: y0 + .74, y2: y0 + .83, noSurf: true });   // 휴지갑 · 노란 상담 일지 철 · 휴지갑 위에는 쪽지 · 사진을 올리지 않게 표시(탁자 충돌 상자 안이라 걸음에는 영향 없음)
    } else if (type === 'career') {   // 진로상담실: 동쪽 책장 사이 · 서쪽 코르크판 위 · 시계
      post('car1', 'x', x2, -1, zm, 1.55, .9, 1.1, '2009학년도 대입 일정', '#a03030', ['수능  2008. 11. 13', '성적 통지  12. 3', '수시 2학기 합격 발표 12월', '정시 원서 접수  12월 말', '', '※ 개별 상담 예약제', '   진로상담실 · 3학년부']);
      clock(x2 - .004, 2.5, zm, -Math.PI / 2);
      [[z1 + 2.2, 'u1', '대학 입학 설명회', '#2a5aa0', ['10. 18 (토) 오후 2시', '시청각실 · 3학년 대상']], [zm - .1, 'u2', '직업 체험의 날', '#2a8a5a', ['11월 중 신청서 제출', '학부모 직업 소개 환영']], [zm + 1.7, 'u3', '모의고사 일정', '#8a5a2a', ['11. 5 (수) 전국연합 모의', '시간표 별도 공지']]].forEach(([z, id, h, c, l]) =>
        post('car' + id, 'x', x1 + .03, 1, z, 1.7, .5, .6, h, c, l));   // 코르크판 위에 핀으로 꽂은 안내문
    } else if (type === 'nurse') {   // 보건실: 서쪽 벽 빈 구간 (약품장 남쪽 ~ 세면대 북쪽)
      post('nur1', 'x', x1, 1, z1 + 3.7, 1.5, .5, .7, '손 씻기 6단계', '#2a8aa8', ['1 손바닥  2 손등', '3 손가락 사이  4 손톱 밑', '5 엄지  6 손목', '', '비누로 30초 이상']);
      post('nur2', 'x', x1, 1, z1 + 4.5, 1.5, .4, .6, '시력 검사표', '#444', ['  ㄱ  ㄴ  ㄷ', '  ㅏ  ㅗ  ㅜ', '   가  나  다', '    라  마', '      바']);
      post('nur3', 'x', x1, 1, z1 + 5.3, 1.5, .5, .7, '금연 · 건강 상담', '#a05030', ['담배는 NO! 건강은 YES!', '', '보건 선생님과 상담하세요', '월·수·금 점심시간']);
      clock(x1 + .004, 2.45, z1 + 4.5, Math.PI / 2);
      { const sx = x1 + .45, sz = z2 - 3.4; box('steelG', sx - .22, sx + .22, y0, y0 + .04, sz - .17, sz + .17); box('alu', sx - .015, sx + .015, y0 + .04, y0 + 1.95, sz - .015, sz + .015); box('rubber', sx - .2, sx + .2, y0 + .5, y0 + .54, sz - .15, sz + .15); box('alu', sx - .18, sx - .04, y0 + 1.0, y0 + 1.04, sz - .05, sz + .05);   // 신장 · 체중계 (눈금 기둥 + 발판 + 측정 바)
        col.push({ x1: sx - .24, x2: sx + .24, z1: sz - .19, z2: sz + .19, y1: y0, y2: y0 + 1.95 }); }
    } else if (type === 'council') {   // 학생회실: 서쪽 벽 (깃발 북쪽) · 동쪽 벽 서가 북쪽 · 시계
      post('cou3', 'x', x1, 1, zm + .8, 1.5, .8, 1.0, '2008 학생회 공약', '#1f4f8a', ['· 야자 선택제 건의', '· 급식 만족도 조사', '· 학예제 학생 주도 운영', '· 교내 분실물 센터', '', '— 학생회장 · 부회장 —']);   // 예전: 남쪽 창 유리에 3.4m 현수막이 붙어 있었다 (창 위 부유물) → 빈 서쪽 벽으로
      clock(x1 + .004, 2.5, zm - 1.7, Math.PI / 2);
      corkBoardZ(x1 + .02, 1, z1 + 1.6, z1 + 3.4, y0 + 1.2, y0 + 2.0);
      post('cou1', 'x', x1 + .03, 1, z1 + 2.5, 1.6, .55, .7, '10월 학생회 일정', '#1f4f8a', ['10/15~17  학예제', '10/20  임원 회의', '10/24  급식 만족도 조사', '10/31  전교 학생 총회']);
      post('cou2', 'x', x2, -1, zm - 1.2, 1.55, .8, 1.1, '제41회 학예제', '#8a2a5a', ['2008. 10. 15 ~ 17', '합창 · 연극 · 밴드', '사진부 전시 (본관 4층)', '방송부 UCC 상영', '', '학생회 · 학예제 준비위']);
      box('lockerM', x2 - .22, x2 - .02, y0 + .95, y0 + 1.25, zm + .2, zm + .7); box('rubber', x2 - .225, x2 - .22, y0 + 1.12, y0 + 1.14, zm + .38, zm + .52); deco('rp_cncBox', x2 - .22, x2 - .02, y0 + .95, y0 + 1.25, zm + .2, zm + .7);   // 학생 건의함
    } else if (type === 'avroom') {   // 시청각실: 동쪽 벽 (VHS 장 양옆) · 시계
      clock(x2 - .004, 2.45, zm, -Math.PI / 2);
      post('av1', 'x', x2, -1, zm - 1.5, 1.5, .5, .7, '시청각실 이용 안내', '#444', ['사용 후 전원 OFF', '비디오 · DVD 는', '교무부에서 대출', '암막 커튼은 원위치']);
      post('av2', 'x', x2, -1, zm + 1.5, 1.5, .5, .7, '이번 주 상영', '#2a6a8a', ['10. 14 (화) 6교시', '1학년 안전 교육', '10. 16 (목) 7교시', '학예제 리허설']);
    } else if (type === 'storage') {   // 창고: 서쪽 벽 (선반 줄 앞)
      post('sto1', 'x', x1, 1, zm, 1.5, .6, .8, '물품 관리 대장', '#6a6a30', ['소모품 · 비품 반출 시', '관리대장에 기록', '', '※ 소화기 위치: 출입문 옆', '※ 퇴실 시 소등 · 시건']);
    } else if (type === 'computer') {   // 컴퓨터실: 동쪽 벽 (수납장 사이)
      post('com1', 'x', x2, -1, zm, 1.5, .9, .75, '컴퓨터실 이용 수칙', '#1f4f8a', ['1. 음식물 반입 금지', '2. 정품 소프트웨어만 사용', '3. 불법 다운로드 · 게임 금지', '4. 작업 파일은 USB 에 저장', '5. 퇴실 전 모니터 · 본체 종료']);
    } else if (type === 'club') {   // 사진부 암실: 동쪽 벽
      post('clb1', 'x', x2, -1, zm, 1.6, .6, .5, '암실 사용 중', '#a01818', ['빛 주의 · 문을 열지 마시오', '현상액 취급 주의 — 사진부']);
      post('clb2', 'x', x2, -1, zm + 1.2, 1.4, .5, .6, '학예제 사진 전시', '#444', ['본관 4층 복도', '10. 15 ~ 17', '', '사진부 일동']);
    } else if (type === 'teacher') {   // 교사 휴게실: 서쪽 벽
      clock(x1 + .004, 2.4, zm, Math.PI / 2);
      corkBoardZ(x1 + .02, 1, zm - 1.6, zm - .4, y0 + 1.25, y0 + 2.0);
      post('tea1', 'x', x1 + .03, 1, zm - 1.0, 1.65, .55, .65, '10월 당직 근무표', '#2a5a3a', ['월 · 수  3학년부', '화 · 목  2학년부', '금  1학년부', '', '※ 22:30 순찰 · 시건 확인']);
    }
  }
  function special(type, x1, x2, z1, z2, y0, f) { rmHold = type === 'office' && /[?&]nostaff3d\b/.test(location.search); special0(type, x1, x2, z1, z2, y0, f); if (MAINB) roomPlus(type, x1, x2, z1, z2, y0, f); }
  function special0(type, x1, x2, z1, z2, y0, f) {
    y_ = y0; const zm = (z1 + z2) / 2, xm = (x1 + x2) / 2; rmx = xm; rmz = zm;
    // x 방향을 보는 의자 · 원형 스툴 · 칠판 (별관 특별실 공용) — face -1 이면 서쪽(칠판)을 본다
    const chairX = (x, z, face = -1, sch = false) => { if (RM3 && !muteG) { if (sch) models.push({ name: 'SchoolChair_01', x: x + (hsh(x, z, 233) > .8 ? .12 : 0), y: y0, z, ry: face * HP + (hsh(x, z, 232) - .5) * .4, v: SCH_V }); else rm('STF_CHAIR', x, y0, z, face * HP + (hsh(x, z, 232) - .5) * .5); return muteR(() => chairX(x, z, face)); }
      seat(x, y0 + .5, z, -face * Math.PI / 2, 'chair'); box('rubber', x - .24, x + .24, y0 + .42, y0 + .5, z - .24, z + .24); const bx = x - face * .22; box('rubber', Math.min(bx, bx - face * .06), Math.max(bx, bx - face * .06), y0 + .5, y0 + 1.0, z - .22, z + .22);   // 등받이 · 기둥이 좌판 · 받침에 닿는다 (예전 5cm · 2cm 틈)
      box('alu', x - .02, x + .02, y0 + .08, y0 + .42, z - .02, z + .02); box('alu', x - .25, x + .25, y0 + .05, y0 + .08, z - .02, z + .02); box('alu', x - .02, x + .02, y0 + .05, y0 + .08, z - .25, z + .25); };
    const stool = (x, z, h = .5, key = 'rubber') => { if (RM3 && !muteG) { rm('STOOL', x + (hsh(x, z, 234) - .5) * .07, y0, z + (hsh(x, z, 235) - .5) * .07, hsh(x, z, 236) * 3, { v: [1, h / .46, 1] }); return muteR(() => stool(x, z, h, key)); } seat(x, y0 + h, z, 0, 'stool'); cyl(key, x, y0 + h - .04, z, .16, .05, .16, 14); [[-.1, -.1], [.1, -.1], [-.1, .1], [.1, .1]].forEach(([a, b]) => box('alu', x + a - .012, x + a + .012, y0, y0 + h - .04, z + b - .012, z + b + .012)); [-.1, .1].forEach(b => box('alu', x - .11, x + .11, y0 + .18, y0 + .2, z + b - .01, z + b + .01)); };   // 발걸이 가로대: 다리 두 개를 잇는다 (예전엔 다리 사이 허공)
    const boardX = (key, wz, w = 3.6) => { box('alu', x1 + .01, x1 + .06, y0 + .9, y0 + 2.2, wz - w / 2 - .03, wz + w / 2 + .03); if (key === 'board') { const g = new THREE.BoxGeometry(.01, 1.2, w), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * w / 4.8); g.translate(x1 + .065, y0 + 1.55, wz); G('chalk', g); } else box(key, x1 + .06, x1 + .07, y0 + .95, y0 + 2.15, wz - w / 2, wz + w / 2); box('alu', x1 + .06, x1 + .14, y0 + .9, y0 + .93, wz - w / 2 + .2, wz + w / 2 - .2); };   // 칠판: 교실 칠판 텍스처(4.8 × 1.2m 한 장)를 세로는 꽉, 가로는 폭만큼 (예전엔 세로가 4배 늘어났다)
    // ── 재편 특별실 13종 (빈 교실 · 중복 교실 · 3학년 6~9반을 헐고 새로 꾸민 방) — 복도 쪽 1.3m 는 출입 동선으로 비운다 ──
    if (NEWROOMS.has(type)) { darkMats();
      const Z0 = z1 + 1.5, sign = (txt, x, y, z, w = 1.6, ry = 0, bg = '#f4f0e4', fg = '#1a1a1a') => { const p = canvasPlane(w, w * .22, 512, 112, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = fg; g.font = 'bold 54px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, W / 2, H / 2 + 3); }, 'sg_' + txt); p.position.set(x, y, z); p.rotation.y = ry; root.add(p); };
      const shelf = (xa, xb, za, zb, h = 2.0, levels = 5, key = 'wood', fill = true) => { box(key, xa, xb, y0, y0 + .04, za, zb); box(key, xa, xb, y0 + h - .03, y0 + h, za, zb); box(key, xa, xb, y0, y0 + h, za, za + .03); box(key, xa, xb, y0, y0 + h, zb - .03, zb);   // 옆판은 z 양 끝 (예전: x 양쪽 = 앞 · 뒤를 막아 선반이 통짜 벽처럼 보였다)
        if (xa - x1 < .2) box(key, xa, xa + .015, y0, y0 + h, za, zb); else if (x2 - xb < .2) box(key, xb - .015, xb, y0, y0 + h, za, zb);   // 벽에 붙은 선반만 뒤판
        for (let k = 1; k < levels; k++) { const y = y0 + k * h / levels; box(key, xa, xb, y - .02, y, za, zb); if (fill) for (let x = xa + .06; x < xb - .1; x += .09 + br() * .05) box('book' + ((br() * 4) | 0), x, x + .05 + br() * .03, y, y + .2 + br() * .1, za + .03, zb - .03); }
        col.push({ x1: xa, x2: xb, z1: za, z2: zb, y1: y0, y2: y0 + h }); };
      const table = (cx, cz, w, d, h = .74, key = 'wood') => { if (RM3 && !muteG) { rm('OTBL', cx, y0, cz, w >= d ? 0 : HP, { v: [Math.max(w, d) / 1.2, h / .74, Math.min(w, d) / .6] }); return muteR(() => table(cx, cz, w, d, h, key)); } box(key, cx - w / 2, cx + w / 2, y0 + h - .04, y0 + h, cz - d / 2, cz + d / 2); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => box('alu', cx + a * (w / 2 - .06) - .02, cx + a * (w / 2 - .06) + .02, y0, y0 + h - .04, cz + b * (d / 2 - .06) - .02, cz + b * (d / 2 - .06) + .02)); col.push({ x1: cx - w / 2, x2: cx + w / 2, z1: cz - d / 2, z2: cz + d / 2, y1: y0, y2: y0 + h }); };
      const search = (label, x, z, y = 1.0) => props.push({ kind: 'search', label, x, y: y0 + y, z, floor: f });
      const panelX = (x, ry, z, y, w, h, key, draw) => { const pl = canvasPlane(w, h, Math.round(w * 160), Math.round(h * 160), draw, key); pl.position.set(x, y, z); pl.rotation.y = ry; root.add(pl); return pl; };
      if (opt.label === '별관') [[x1, 1], [x2, -1]].forEach(([xw, d]) => { const a = Math.min(xw + d * .004, xw + d * .018), b = Math.max(xw + d * .004, xw + d * .018); box('wain', a, b, y0, y0 + 1.2, z1 + .12, z2 - .12); box('trim', Math.min(xw, xw + d * .03), Math.max(xw, xw + d * .03), y0 + 1.2, y0 + 1.24, z1 + .12, z2 - .12); });   // 별관 특별실 옆벽: 본관 교실과 같은 녹색 징두리 + 걸레받이 위 몰딩
      if (type === 'council') {   // 학생회실: 회의 테이블 · 학생회 깃발 · 트로피 장 · 공약 게시판
        box('dkwood', x1, x2, y0 + .02, y0 + .03, z1, z2); muteR(() => { table(xm, zm + .6, 3.6, 1.4, .75, 'dkwood'); }); for (const q of [-1, 1]) rm('LTBL', xm + q * .9, y0, zm + .6, HP, { v: [1.4 / .9, .75 / .72, 1] }); for (let k = 0; k < 4; k++) { mdl('SchoolChair_01', xm - 1.35 + k * .9, y0, zm - .35, 0); mdl('SchoolChair_01', xm - 1.35 + k * .9, y0, zm + 1.55, Math.PI); }
        muteR(() => { shelf(x2 - .5, x2 - .05, z2 - 3.4, z2 - .3, 1.9, 4, 'dkwood', false); for (let k = 0; k < 6; k++) cyl('brass', x2 - .27, y0 + .5 + (k % 3) * .48, z2 - 3.0 + ((k / 3) | 0) * 1.2, .05, .22, .09, 10); }); rm('TROP', x2 - .25, y0, z2 - 1.4, -HP); rm('BKS1', x2 - .2, y0, z2 - 2.95, -HP);
        cyl('alu', x1 + .5, y0, z2 - .6, .02, 2.2); const fl = canvasPlane(.9, .6, 256, 170, (g, W, H) => { g.fillStyle = '#1f4f8a'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.font = 'bold 36px sans-serif'; g.textAlign = 'center'; g.fillText('서린고 학생회', W / 2, H / 2 + 12); }, 'council_flag'); fl.position.set(x1 + .96, y0 + 1.8, z2 - .6); fl.rotation.y = Math.PI / 2; root.add(fl);
        if (!LITE) { const yt = y0 + .75;   // 회의 테이블: 회의록 철 · 흩어진 안건지 · 볼펜 · 휴대용 카세트 녹음기 · 종이컵 / 서가 옆: 행사 물품 상자 더미 · 둘둘 만 현수막
          clBox(.24, .04, .31, 0x1f4f8a, xm + 1, yt, zm + .6); for (let k = 0; k < 7; k++) clBox(.21, .0015, .297, 0xf2efe4, xm - 1.4 + k * .45 + hsh(k, 1) * .1, yt, zm + .6 + (k % 2 ? .35 : -.35) + (hsh(k, 2) - .5) * .1, hsh(k, 3) * 1.2);
          for (let k = 0; k < 4; k++) cl(new THREE.CylinderGeometry(.004, .004, .14, 6), 0x10308a, xm - 1.2 + k * .9, yt + .004, zm + .45, hsh(k, 4) * 3, Math.PI / 2);
          clBox(.2, .06, .1, 0x2a2a2e, xm - .2, yt, zm + .85); clBox(.06, .005, .04, 0x8a8a8a, xm - .25, yt + .06, zm + .85);   // 카세트 녹음기
          for (let k = 0; k < 3; k++) cl(new THREE.CylinderGeometry(.035, .026, .075, 8), 0xf4f0e8, xm - .9 + k * 1.1, yt + .037, zm + .2 + k * .12);
          for (let k = 0; k < 4; k++) clBox(.5, .3, .38, shade(0xb08a58, .85 + hsh(k, 6) * .25), x2 - .35, y0 + k * .3, z2 - 4.0 + (hsh(k, 7) - .5) * .05, (hsh(k, 8) - .5) * .15); col.push({ x1: x2 - .62, x2: x2 - .05, z1: z2 - 4.26, z2: z2 - 3.74, y1: y0, y2: y0 + 1.2 });
          { const g = new THREE.CylinderGeometry(.06, .06, 1.6, 10); cl(g, 0xe8e0c8, x1 + .35, y0 + .8, z2 - 1.3, 0, .12); } }
        search('학생회 회의록 철', xm + 1, zm + .6); }
      else if (type === 'avroom') {   // 시청각실: 계단식 대신 줄 맞춘 접이식 의자 · 대형 스크린 · 천장 프로젝터 · 암막 커튼
        box('dkwood', x1, x2, y0 + .02, y0 + .03, z1, z2); box('white', x1 + .03, x1 + .05, y0 + .7, y0 + 2.6, zm - 2, zm + 2); box('rubber', x1 + .05, x1 + .25, y0 + .7, y0 + .75, zm - 2.1, zm + 2.1);
        for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { const x = x1 + 2.6 + r * 1.3, z = Z0 + .4 + c * 1.15; if (z > z2 - .6) continue; mdl('SchoolChair_01', x, y0, z, -Math.PI / 2); }
        box('steelG', xm - .2, xm + .2, y0 + 2.75, y0 + 2.9, zm - .25, zm + .25); box('rubber', xm - .03, xm + .03, y0 + 2.9, y0 + 3.2, zm - .03, zm + .03);
        for (let k = 0; k < 4; k++) box('leather', x1 + 1.2 + k * 1.8, x1 + 2.6 + k * 1.8, y0 + .3, y0 + 2.9, z2 - .08, z2 - .05);   // 암막 커튼
        muteR(() => { table(x2 - .9, zm, .8, 1.6); box('crt', x2 - 1.1, x2 - .7, y0 + .74, y0 + 1.06, zm - .2, zm + .2); }); rm('CRTC', x2 - .85, y0, zm, -HP, { v: [1.33, 1, 1.5] }); search('시청각실 VHS 장', x2 - .9, zm); }
      else if (type === 'archive') {   // 교내 기록보존실: 철제 서가 줄 · 기록 상자 · 열람 책상 — 2008년 기록이 잠든 곳
        box('conc', x1, x2, y0 + .02, y0 + .03, z1, z2); for (let r = 0; r < 4; r++) { const x = x1 + 1.6 + r * 1.7; muteR(() => shelf(x, x + .5, Z0 + .3, z2 - .5, 2.2, 5, 'steelG', false)); rmRow('RACK', 'z', x + .25, Z0 + .3, z2 - .5, y0, HP, 1, 1.1, .5 / .62);
          for (let lv = 0; lv < 5; lv++) for (let z = Z0 + .4; z < z2 - .8; z += .42) if (br() < .85 && z < z2 - .89) { const w = (br() - .5) * .16; if (!RM3) mdl('cardboard_box_01', x + .25, y0 + lv * .44 + (lv ? 0 : .04), z + .16, w, { s: .78 }); else if (lv < 4) mdl('cardboard_box_01', x + .25, y0 + .257 + lv * .528, z + .16, w, { s: .78 }); } }   // 실사 기록 상자
        table(x2 - .9, Z0 + .8, 1.2, .7); search('「2008 학사 기록」 상자', x1 + 2.0, zm, 1.2); sign('기록보존실 — 무단 반출 금지', xm, y0 + 2.7, z1 + .03, 2.0, 0, '#7a1a1a', '#fff'); }   // 복도 쪽 창(1.6~2.4m) 위 벽 (예전 y 2.2 · 2.4m 폭: 창 윗부분을 가렸다)
      else if (type === 'teacher') {   // 교사 휴게실: 소파 · 낮은 탁자 · 전기포트 · 냉장고 · 개인 사물함
        box('dkwood', x1, x2, y0 + .02, y0 + .03, z1, z2); mdl('sf_sofa', x1 + 2.0, y0, z2 - .8, Math.PI); col.push({ x1: x1 + .9, x2: x1 + 3.1, z1: z2 - 1.28, z2: z2 - .15, y1: y0, y2: y0 + .8 });   // 실사 응접 소파 (예전: 가죽색 상자 2개)
        muteR(() => { table(x1 + 2, z2 - 2, 1.4, .7, .42, 'dkwood'); }); rm('LTBL', x1 + 2, y0, z2 - 2, HP, { v: [.7 / .9, .42 / .72, 1.4 / 1.8] }); fridgeX(x2 - .1, x2 - .8, z2 - .9, z2 - .2, y0); table(x2 - 1.6, zm, 1.2, .6, .85); cyl('alu', x2 - 1.9, y0 + .85, zm, .08, .2, .07, 14); cyl('porc', x2 - 1.4, y0 + .85, zm, .04, .09, .04, 10);
        for (let k = 0; k < 7; k++) mdl('h133/STO-001', x2 - .32, y0, Z0 + .2 + k * .37, -Math.PI / 2);   // 철제 개인 사물함 7 (예전: 니스 칠 상자 6)
        col.push({ x1: x2 - .62, x2: x2 - .02, z1: Z0, z2: Z0 + 2.62, y1: y0, y2: y0 + 1.9 }); search('교사 개인 사물함', x2 - .3, Z0 + 1.2);
        // 2차 생활감: 가운데 6인 식탁 (빈 방이던 가운데) · 의자 · 서쪽 벽 낮은 장 위 브라운관 TV · 문 옆 옷걸이
        { const tx = xm - .2, tz = zm + .3; muteR(() => table(tx, tz, 1.8, .9)); rm('LTBL', tx, y0, tz, HP, { v: [1, .74 / .72, 1] }); col.push({ x1: tx - .9, x2: tx + .9, z1: tz - .45, z2: tz + .45, y1: y0, y2: y0 + .74 });
          for (let k = 0; k < 3; k++) { mdl('SchoolChair_01', tx - .6 + k * .6, y0, tz - .78 - hsh(k, 1) * .1, (hsh(k, 2) - .5) * .4); mdl('SchoolChair_01', tx - .6 + k * .6, y0, tz + .78 + hsh(k, 3) * .1, Math.PI + (hsh(k, 4) - .5) * .4); }
          if (!LITE) { const yt = y0 + .74;   // 신문 · 믹스커피 상자 · 머그 · 귤 바구니 · 출석부 · 폴더폰
            clBox(.38, .006, .29, 0xe6e0d0, tx - .5, yt, tz - .1, .3); clBox(.36, .004, .27, 0xd8d0bc, tx - .45, yt + .006, tz - .05, -.2);
            clBox(.16, .1, .1, 0xc8302a, tx + .55, yt, tz + .15); for (let k = 0; k < 4; k++) cl(new THREE.CylinderGeometry(.04, .036, .09, 10), [0xf4f0e6, 0x2a4a8a, 0xc8a040, 0xf4f0e6][k], tx - .7 + k * .45, yt + .045, tz + (k % 2 ? .25 : -.28));
            cl(new THREE.CylinderGeometry(.13, .1, .08, 12), 0x8a6a3a, tx + .2, yt + .04, tz - .2); for (let k = 0; k < 5; k++) cl(new THREE.SphereGeometry(.035, 8, 6), 0xf08a20, tx + .2 + Math.cos(k * 1.3) * .06, yt + .09 + (k > 3 ? .03 : 0), tz - .2 + Math.sin(k * 1.3) * .06);
            clBox(.22, .02, .31, 0x1a3a6a, tx + .05, yt, tz + .25, -.15); clBox(.048, .018, .095, 0x1a1a1e, tx + .7, yt, tz - .25, .6); } }
        { const cx = x1 + .3, cz = zm + 2.2; rm('CRTC', x1 + .275, y0, cz, HP); muteR(() => { box('dkwood', x1 + .05, x1 + .5, y0, y0 + .6, cz - .6, cz + .6, { solid: true }); box('dkpanel', x1 + .5, x1 + .505, y0 + .08, y0 + .55, cz - .58, cz - .01); box('dkpanel', x1 + .5, x1 + .505, y0 + .08, y0 + .55, cz + .01, cz + .58);
          box('crt', cx - .2, cx + .22, y0 + .6, y0 + .98, cz - .3, cz + .3); box('screen', cx + .22, cx + .225, y0 + .65, y0 + .93, cz - .24, cz + .2); box('crt', cx - .22, cx + .05, y0 + .64, y0 + .94, cz - .22, cz + .22); box('exitG', cx + .222, cx + .228, y0 + .66, y0 + .67, cz + .25, cz + .26);   // 21인치 브라운관 TV (두꺼운 뒤통수)
          box('rubber', cx - .02, cx + .2, y0 + .6, y0 + .61, cz + .38, cz + .5); }); }   // 리모컨
        { const hx = x1 + .38, hz = z2 - .4; cyl('alu', hx, y0, hz, .18, .02, .18, 10); cyl('alu', hx, y0, hz, .015, 1.75, .015, 8); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, g = new THREE.CylinderGeometry(.008, .008, .16, 6); g.rotateZ(Math.PI / 2 - .5); g.rotateY(a); g.translate(hx + Math.cos(a) * .07, y0 + 1.68, hz - Math.sin(a) * .07); G('alu', g); }
          if (!LITE) { clBox(.42, .7, .14, 0x2a2a30, hx + .02, y0 + .95, hz + .02, .4); clBox(.36, .5, .1, 0x6a5a48, hx - .03, y0 + 1.1, hz - .04, -.6); } col.push({ x1: hx - .2, x2: hx + .2, z1: hz - .2, z2: hz + .2, y1: y0, y2: y0 + 1.8 }); } }
      else if (type === 'club') {   // 사진부 암실 · 동아리실: 붉은 안전등 · 현상 트레이 · 빨랫줄에 걸린 인화지 · 확대기
        box('conc', x1, x2, y0 + .02, y0 + .03, z1, z2); muteR(() => { table(xm, z2 - 1, 3.6, .8, .9); }); for (const q of [-1, 1]) rm('OTBL', xm + q * .9, y0, z2 - 1, 0, { v: [1.5, .9 / .74, .8 / .6] }); rm('DTRY', xm - .75, y0 + .9, z2 - 1.02, Math.PI);
        box('rubber', x1 + .05, x2 - .05, y0 + .92, y0 + 3.1, z2 - .06, z2 - .045); for (let x = x1 + .3; x < x2 - .2; x += .55) box('rubber', x, x + .06, y0 + .92, y0 + 3.1, z2 - .075, z2 - .06);   // 창 전체 암막 커튼 (주름) — 암실인데 창이 훤히 열려 있었다 for (let k = 0; k < 3; k++) box(['red', 'white', 'steelG'][k], xm - 1.5 + k * 1.1, xm - .7 + k * 1.1, y0 + .9, y0 + .96, z2 - 1.3, z2 - .7);
        muteR(() => { box('steelG', x1 + .6, x1 + 1.4, y0, y0 + .9, zm - .4, zm + .4, { solid: true }); box('steelG', x1 + .95, x1 + 1.05, y0 + .9, y0 + 1.9, zm - .05, zm + .05); box('rubber', x1 + .75, x1 + 1.25, y0 + 1.6, y0 + 1.8, zm - .2, zm + .2); }); rm('ENLG', x1 + 1.0, y0, zm, HP);
        box('alu', x1 + .5, x2 - .5, y0 + 2.2, y0 + 2.21, zm - .005, zm + .005); for (let x = x1 + 1; x < x2 - 1; x += .45) box('white', x, x + .3, y0 + 1.85, y0 + 2.2, zm - .003, zm + .003);
        const rl = new THREE.PointLight(0xff2010, 2.5, 6); rl.position.set(xm, y0 + 2.6, zm); root.add(rl); cyl('red', xm, y0 + 2.6, zm, .08, .1, .08, 12); search('현상 안 된 필름 통', xm + 1, z2 - 1); }
      else if (type === 'tech') {   // 기술실: 작업대 · 바이스 · 공구 벽판 · 전동 드릴 스탠드
        for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) { const cx = x1 + 2.6 + r * 3.2, cz = Z0 + 1.4 + c * 3.2; rm('WBEN', cx, y0, cz, 0); muteR(() => { table(cx, cz, 2.2, 1.1, .82, 'wood'); box('wood', cx - 1.04, cx + 1.04, y0 + .12, y0 + .15, cz - .48, cz + .48);   // 하부 선반
          [-1, 1].forEach(sd => { const vx = cx + sd * .85; box('steelG', vx - .1, vx + .1, y0 + .82, y0 + .9, cz - .62, cz - .4); box('steelG', vx - .08, vx + .08, y0 + .9, y0 + .98, cz - .6, cz - .55); box('steelG', vx - .08, vx + .08, y0 + .9, y0 + .98, cz - .5, cz - .45); cyl('alu', vx, y0 + .86, cz - .66, .01, .02); box('alu', vx - .09, vx + .09, y0 + .855, y0 + .865, cz - .67, cz - .66); }); });   // 목공 바이스 2 (앞턱 · 핸들)
          box('cork', cx - .3, cx + .2, y0 + .82, y0 + .86, cz - .1, cz + .25); box('white', cx + .3, cx + .55, y0 + .82, y0 + .823, cz + .1, cz + .4); [[-.7, 0], [.7, 0]].forEach(([a, b]) => stool(cx + a, cz + .95, .62)); }
        box('cork', x2 - .06, x2 - .03, y0 + 1.0, y0 + 2.0, Z0, z2 - .6); for (let z = Z0 + .3; z < z2 - .8; z += .35) { const ya = y0 + 1.2 + br() * .4, yb = ya + .25 + br() * .2; box('white', x2 - .065, x2 - .062, ya - .03, yb + .03, z - .03, z + .08); box('steelG', x2 - .12, x2 - .06, ya, yb, z, z + .05); box(br() < .5 ? 'red' : 'rubber', x2 - .13, x2 - .06, ya, ya + .1, z - .005, z + .055); }   // 공구 벽판: 흰 윤곽(제자리 표시) 위 공구 · 손잡이
        { const dx = x1 + .6, dz = z2 - .7; rm('DRLP', dx, y0, dz, Math.PI); muteR(() => { box('steelG', dx - .25, dx + .25, y0, y0 + .05, dz - .3, dz + .3); cyl('steelG', dx, y0 + .05, dz + .15, .04, 1.4); box('steelG', dx - .2, dx + .2, y0 + .7, y0 + .73, dz - .2, dz + .2); box('acUnit', dx - .12, dx + .12, y0 + 1.25, y0 + 1.6, dz - .1, dz + .3); cyl('alu', dx, y0 + 1.0, dz - .02, .012, .25); }); col.push({ x1: dx - .25, x2: dx + .25, z1: dz - .3, z2: dz + .3, y1: y0, y2: y0 + 1.6 }); }   // 탁상 드릴 프레스 (스탠드)
        { const lx = x1 + 1.6, lz = z2 - .35; for (let k = 0; k < 3; k++) box('deskLeg', lx + k * .9, lx + k * .9 + .04, y0, y0 + 1.6, lz - .2, lz + .2); for (let h = 0; h < 3; h++) { box('deskLeg', lx, lx + 1.84, y0 + .4 + h * .5, y0 + .43 + h * .5, lz - .2, lz + .2); for (let k = 0; k < 4; k++) box('wood', lx + .05, lx + 1.8 - k * .2, y0 + .43 + h * .5 + k * .03, y0 + .46 + h * .5 + k * .03, lz - .18 + k * .09, lz - .12 + k * .09); } col.push({ x1: lx, x2: lx + 1.84, z1: lz - .22, z2: lz + .22, y1: y0, y2: y0 + 1.6 }); }   // 각재 · 합판 거치대
        box('white', x1 + .02, x1 + .05, y0 + 1.5, y0 + 1.8, Z0 + .2, Z0 + .5); box('red', x1 + .05, x1 + .052, y0 + 1.6, y0 + 1.7, Z0 + .32, Z0 + .38); cyl('rubber', x2 - .5, y0, Z0 + .3, .22, .55, .22, 14);   // 구급함 · 톱밥 통
        search('공구함', x2 - .4, zm, .8); sign('안전 제일 — 보안경 착용', xm, y0 + 2.7, z1 + .03, 2.2, 0, '#e0c020', '#111'); }
      else if (type === 'prep') {   // 과학준비실: 약품장(유리문) · 표본 선반 · 현미경 보관함 · 개수대
        rmRow(['GLR', 'GLR', 'GLD'], 'z', x1 + .33, Z0, z2 - .3, y0, HP); muteR(() => { shelf(x1 + .1, x1 + .55, Z0, z2 - .3, 2.0, 5, 'white', false); for (let lv = 1; lv < 5; lv++) for (let z = Z0 + .2; z < z2 - .5; z += .22) cyl(br() < .5 ? 'glass' : 'porc', x1 + .32, y0 + lv * .4, z, .05, .16, .05, 10); });
        muteR(() => shelf(x2 - .55, x2 - .1, Z0, z2 - .3, 2.0, 4, 'steelG', false)); rmRow('RACK', 'z', x2 - .325, Z0, z2 - .3, y0, -HP, 1, 1, .45 / .62); for (let lv = 1; lv < 4; lv++) for (let z = Z0 + .3 + lv * .25; z < z2 - .6; z += .95) mdl('h133/SCI-005', x2 - .33, y0 + (RM3 ? .228 + lv * .48 : lv * .5) + .005, z + .12, -Math.PI / 2 + (lv - 2) * .2, { s: .68 });
        muteR(() => { table(xm, zm + .5, 2.4, 1.0, .9, 'white'); box('steelG', xm - .4, xm + .4, y0 + .9, y0 + .95, zm + .2, zm + .8); }); rm('LABD', xm, y0, zm + .5, Math.PI, { v: [2.4 / 2.44, 1, 1.0 / .94] });
        { const hx = xm - .9, hz = z2 - .45; rm('HOODF', hx, y0, hz, Math.PI); if (RM3) cyl('alu', hx, y0 + 2.5, hz, .115, S.CEIL - 2.5); muteR(() => { cabinetD(hx - .75, hx + .75, hz - .4, hz + .4, y0, .85, 'white', 'z-'); box('rubber', hx - .76, hx + .76, y0 + .85, y0 + .88, hz - .41, hz + .41); box('white', hx - .75, hx - .7, y0 + .88, y0 + 2.0, hz - .4, hz + .4); box('white', hx + .7, hx + .75, y0 + .88, y0 + 2.0, hz - .4, hz + .4); box('white', hx - .75, hx + .75, y0 + 1.75, y0 + 2.3, hz - .4, hz + .4); box('glass', hx - .7, hx + .7, y0 + 1.15, y0 + 1.75, hz - .41, hz - .4); box('alu', hx - .7, hx + .7, y0 + 1.14, y0 + 1.17, hz - .43, hz - .4); cyl('alu', hx, y0 + 2.3, hz + .1, .12, S.CEIL - 2.3); cyl('glass', hx - .3, y0 + .88, hz, .05, .2); cyl('red', hx + .5, y0 + .88, hz - .3, .015, .06); }); col.push({ x1: hx - .76, x2: hx + .76, z1: hz - .42, z2: hz + .42, y1: y0, y2: y0 + 2.3 }); }   // 흄 후드 (배기 덕트 → 천장)
        { const sx = xm + 1.4, sz = z2 - .35; rm('SINKU', sx, y0, sz, Math.PI, { v: [1.333, 1, 1] }); muteR(() => { cabinetD(sx - .6, sx + .6, sz - .3, sz + .3, y0, .85, 'lockerM', 'z-'); box('alu', sx - .61, sx + .61, y0 + .85, y0 + .87, sz - .31, sz + .31); box('rubber', sx - .3, sx + .3, y0 + .871, y0 + .874, sz - .2, sz + .15); cyl('alu', sx, y0 + .87, sz + .22, .015, .32); for (let k = 0; k < 5; k++) cyl('glass', sx - .5 + k * .05, y0 + 1.25 + (k % 2) * .1, sz + .27, .012, .14); box('alu', sx - .55, sx - .2, y0 + 1.2, y0 + 1.22, sz + .2, sz + .3); }); }   // 세척 개수대 + 시험관 건조대
        sign('MSDS · 약품 대장 비치 / 사용 후 반드시 시건', xm - 2.2, y0 + 2.7, z1 + .03, 2.0, 0, '#f4f0e4', '#7a1a1a');   /* 예전: 남쪽 창 유리 위 → 복도 쪽 벽 고창 위 */ search('잠긴 약품장', x1 + .35, zm, 1.2); sign('과학준비실 — 관계자 외 출입금지', xm + 1.4, y0 + 2.7, z1 + .03, 2.4, 0, '#2a5a8a', '#fff');   /* 고창(1.6~2.4) 위 벽 */ }
      else if (type === 'english') {   // 영어전용실: 원탁 모둠 · 세계지도 · 국기 줄 · "English Only" 
        box('wood', x1, x2, y0 + .02, y0 + .03, z1, z2); for (let k = 0; k < 4; k++) { const cx = x1 + 2.4 + (k % 2) * 3.4, cz = Z0 + 1.4 + ((k / 2) | 0) * 3.2; muteR(() => { cyl('wood', cx, y0 + .7, cz, .65, .04, .65, 24); cyl('alu', cx, y0, cz, .05, .7); }); rm('RTBL', cx, y0, cz, .4); col.push({ x1: cx - .65, x2: cx + .65, z1: cz - .65, z2: cz + .65, y1: y0, y2: y0 + .74 }); for (let a = 0; a < 4; a++) stool(cx + Math.cos(a * 1.57) * 1, cz + Math.sin(a * 1.57) * 1, .46); }
        const map = canvasPlane(3.2, 1.7, 512, 272, (g, W, H) => { g.fillStyle = '#9cc8e0'; g.fillRect(0, 0, W, H); g.fillStyle = '#7ab060'; [[60, 60, 120, 90], [220, 50, 110, 120], [300, 150, 90, 70], [380, 60, 100, 80], [120, 170, 60, 70], [420, 190, 60, 40]].forEach(([x, y, w, h]) => { g.beginPath(); g.ellipse(x, y + h / 2, w / 2, h / 2, .3, 0, 7); g.fill(); }); g.fillStyle = '#222'; g.font = 'bold 22px serif'; g.fillText('WORLD MAP', 200, 260); }, 'worldmap');
        map.position.set(x2 - .03, y0 + 1.6, zm - .9); map.rotation.y = -Math.PI / 2; root.add(map);   /* 세계지도: 남쪽 창 위 → 뒷벽(동쪽) 북쪽 칸 */ sign('ENGLISH ONLY — 영어로만 말해요', xm, y0 + 2.7, z1 + .03, 2.2, 0, '#c03030', '#fff'); boardX('white', zm, 3.0); rmRow(['BKS1', 'BKS2'], 'z', x2 - .22, zm + .8, z2 - .4, y0, -HP, .9, .9, 1.2); rm('TV', x1 + .006, y0 + 2.15, Z0 + .6, HP); muteR(() => { shelf(x2 - .45, x2 - .05, zm + .8, z2 - .4, 1.5, 4, 'wood', true); box('crt', x1 + .1, x1 + .6, y0 + 2.0, y0 + 2.45, Z0 + .3, Z0 + .9); box('deskLeg', x1 + .02, x1 + .1, y0 + 2.0, y0 + 2.04, Z0 + .5, Z0 + .7); });   // 화이트보드 · 원서 책장 · 벽걸이 TV
        table(x2 - .8, Z0 + .6, 1.2, .6); search('원어민 교사 책상', x2 - .8, Z0 + .6); }
      else if (type === 'math') {   // 수학교과실: 모둠 책상 · 대형 각도기·컴퍼스 교구 · 입체도형 모형 선반 · 그래프 칠판
        box('wood', x1, x2, y0 + .02, y0 + .03, z1, z2); boardX('board', zm, 4.2); for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { const cx = x1 + 2.6 + r * 2.2, cz = Z0 + 1.2 + c * 3.4; muteR(() => table(cx, cz, 1.4, 1.4)); rm('GTBL', cx, y0, cz, r % 2 ? HP : 0); [[-.5, -.85], [.5, -.85], [-.5, .85], [.5, .85]].forEach(([a, b]) => stool(cx + a, cz + b, .46)); }
        muteR(() => shelf(x2 - .5, x2 - .05, Z0, Z0 + 3, 1.6, 3, 'wood', false)); rmRow('LOWC', 'z', x2 - .27, Z0, Z0 + 3, y0, -HP, .9, 1, 1.05); [[0, 'red'], [1, 'white'], [2, 'brass']].forEach(([k, m]) => { if (RM3) { box(m, x2 - .4, x2 - .15, y0 + .9, y0 + 1.15, Z0 + .3 + k * .9, Z0 + .55 + k * .9); return cyl(m, x2 - .28, y0 + .9, Z0 + .8 + k * .9, .12, .28, .001, 4 + k * 8); } box(m, x2 - .4, x2 - .15, y0 + .55 + k * .53, y0 + .8 + k * .53, Z0 + .5, Z0 + .75); cyl(m, x2 - .28, y0 + .55 + k * .53, Z0 + 1.6, .12, .25, .001, 4); });
        panelX(x2 - .02, -Math.PI / 2, Z0 + 4.6, y0 + 1.75, 2.4, .9, 'mathPoster', (g, W, H) => { g.fillStyle = '#f4f1e6'; g.fillRect(0, 0, W, H); g.strokeStyle = '#2a4a7a'; g.lineWidth = 6; g.strokeRect(3, 3, W - 6, H - 6); g.fillStyle = '#2a4a7a'; g.font = 'bold 30px serif'; g.fillText('수학 공식 모음', 18, 38); g.fillStyle = '#222'; g.font = '22px serif';
          ['a² + b² = c²  (피타고라스 정리)', 'x = (−b ± √(b² − 4ac)) / 2a', 'sin²θ + cos²θ = 1', 'S = πr² · V = 4/3 πr³'].forEach((t, i) => g.fillText(t, 22, 72 + i * 30)); g.strokeStyle = '#c03030'; g.lineWidth = 3; g.beginPath(); g.moveTo(W - 140, H - 20); g.lineTo(W - 30, H - 20); g.lineTo(W - 30, H - 100); g.closePath(); g.stroke(); });
        { const px = x1 + .05, pz = zm + 2.6; const g = new THREE.CylinderGeometry(.35, .35, .012, 24, 1, false, 0, Math.PI); g.rotateZ(Math.PI / 2); g.translate(px, y0 + 1.7, pz); G('white', g); box('rubber', px, px + .015, y0 + 1.69, y0 + 1.71, pz - .35, pz + .35);   // 칠판용 대형 각도기 · 컴퍼스 · 삼각자 걸이
          box('wood', px, px + .02, y0 + 1.1, y0 + 1.6, pz - .03, pz + .01); box('wood', px, px + .02, y0 + 1.1, y0 + 1.6, pz + .1, pz + .14); box('alu', px, px + .03, y0 + 1.58, y0 + 1.64, pz - .03, pz + .14); const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute([px + .015, y0 + 1.0, pz - .9, px + .015, y0 + 1.0, pz - .3, px + .015, y0 + 1.5, pz - .9], 3)); t.setAttribute('normal', new THREE.Float32BufferAttribute([1, 0, 0, 1, 0, 0, 1, 0, 0], 3)); t.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2)); t.setIndex([0, 1, 2, 0, 2, 1]); G('wood', t); }
        search('수학 경시대회 답안지 묶음', x2 - .3, Z0 + 2.2); }
      else if (type === 'dance') {   // 무용 · 다목적실: 벽면 거울 · 발레 바 · 매트 · 음향 앰프
        box('wood', x1, x2, y0 + .02, y0 + .04, z1, z2); { const za = Z0 - .5, zb = z2 - .3, n = Math.round((zb - za) / 1.2), w = (zb - za) / n;   // 벽면 거울 (1200폭 판 · 알루미늄 틀 · 이음 몰딩) — 반사는 은은한 그라데이션 텍스처로 흉내
          box('alu', x2 - .06, x2 - .02, y0 + .18, y0 + .22, za - .03, zb + .03); box('alu', x2 - .06, x2 - .02, y0 + 2.38, y0 + 2.42, za - .03, zb + .03); box('alu', x2 - .06, x2 - .02, y0 + .18, y0 + 2.42, za - .04, za); box('alu', x2 - .06, x2 - .02, y0 + .18, y0 + 2.42, zb, zb + .04);
          for (let k = 0; k < n; k++) { const zc = za + (k + .5) * w; panelX(x2 - .045, -Math.PI / 2, zc, y0 + 1.3, w - .02, 2.16, 'danceMirror' + (k % 3), (g, W, H) => { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#aab4b8'); gr.addColorStop(.45, '#78868c'); gr.addColorStop(.55, '#929fa4'); gr.addColorStop(1, '#5f6b70'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
              g.fillStyle = 'rgba(70,50,35,.35)'; g.fillRect(0, H * .82, W, H * .18); g.fillStyle = 'rgba(95,122,98,.25)'; g.fillRect(0, H * .55, W, H * .27); g.fillStyle = 'rgba(255,255,255,.18)'; g.save(); g.translate(W * (.2 + k % 3 * .2), 0); g.rotate(.35); g.fillRect(0, -H, W * .08, H * 3); g.fillRect(W * .12, -H, W * .03, H * 3); g.restore(); g.fillStyle = 'rgba(40,40,40,.15)'; for (let i = 0; i < 6; i++) g.fillRect(Math.random() * W, H * (.4 + Math.random() * .3), 4, 3); });
            if (k) box('alu', x2 - .055, x2 - .03, y0 + .22, y0 + 2.38, za + k * w - .01, za + k * w + .01); } }
        [[1.0, .4], [.8, .48]].forEach(([h, off]) => { const g = new THREE.CylinderGeometry(.022, .022, z2 - .4 - (Z0 - .4), 12); g.rotateX(Math.PI / 2); g.translate(x2 - off, y0 + h, (z2 - .4 + Z0 - .4) / 2); G('wood', g); });   // 발레 바 2단 (원목 Ø44)
        for (let z = Z0 - .2; z < z2 - .4; z += 1.6) { box('alu', x2 - .5, x2 - .06, y0 + .97, y0 + 1.0, z - .015, z + .015); box('alu', x2 - .08, x2 - .06, y0 + .7, y0 + 1.05, z - .03, z + .03); box('alu', x2 - .5, x2 - .38, y0 + .77, y0 + .8, z - .015, z + .015); }   // 벽 브래킷
        sign('거울에 기대지 마세요 · 실내화 착용', xm, y0 + 2.7, z1 + .03, 2.0, 0, '#f4f0e4', '#7a1a1a');
        for (let k = 0; k < 4; k++) box(k % 2 ? 'red' : 'steelG', x1 + .6 + k * .7, x1 + 1.2 + k * .7, y0 + .04, y0 + .09, z2 - 2.2, z2 - .4); muteR(() => { box('rubber', x1 + .3, x1 + .8, y0, y0 + .9, Z0, Z0 + .5, { solid: true }); }); rm('AMP', x1 + .55, y0, Z0 + .25, HP, { v: [.86, 1.4, 1] }); search('음향 앰프 서랍', x1 + .55, Z0 + .25, .8); }
      else if (type === 'band') {   // 밴드부실: 드럼 세트 · 앰프 · 기타 거치대 · 방음 스펀지 벽
        box('cork', x1 + .3, x2 - .3, y0 + .02, y0 + .03, Z0 + .5, z2 - .3); for (let z = Z0; z < z2 - .4; z += .6) box('rubber', x2 - .08, x2 - .03, y0 + .3, y0 + 2.6, z, z + .5);
        const dx = xm + 1, dz = z2 - 1.6; rm('DSET', dx, y0 + .03, dz, Math.PI); muteR(() => { cyl('white', dx, y0, dz, .3, .45, .3, 20); [[-.5, -.3, .35], [.5, -.3, .5], [-.3, .4, .45]].forEach(([a, b, h]) => { cyl('white', dx + a, y0 + h, dz + b, .18, .2, .18, 16); cyl('alu', dx + a, y0, dz + b, .015, h); }); cyl('brass', dx + .7, y0 + 1.0, dz + .3, .22, .01, .22, 18); cyl('alu', dx + .7, y0, dz + .3, .012, 1.0); });
        muteR(() => { box('rubber', x1 + .6, x1 + 1.2, y0, y0 + .6, z2 - 1.2, z2 - .7, { solid: true }); box('rubber', x1 + 1.5, x1 + 2.1, y0, y0 + .6, z2 - 1.2, z2 - .7, { solid: true }); }); rm('AMP', x1 + .9, y0 + .03, z2 - .95, Math.PI); rm('AMP', x1 + 1.8, y0 + .03, z2 - .95, Math.PI + .12); for (let k = 0; k < 3; k++) { const gx = x1 + .74 + k * .5, gz = Z0 + .45;   // 기타 거치대 + 기타 (예전: 1m 짜리 각목 3개만 서 있어 쌓은 판자처럼 보였다)
          rm('GTR', gx, y0, gz, (k - 1) * .15, { tint: [0x9a5a28, 0xb02a20, 0x2a3a6a][k] }); if (RM3) continue; box('rubber', gx - .14, gx + .14, y0, y0 + .03, gz - .16, gz + .16); box('rubber', gx - .012, gx + .012, y0, y0 + .62, gz + .1, gz + .13);
          box(['dkwood', 'red', 'rubber'][k], gx - .17, gx + .17, y0 + .08, y0 + .52, gz - .04, gz + .04); box(['dkwood', 'red', 'rubber'][k], gx - .13, gx + .13, y0 + .52, y0 + .64, gz - .04, gz + .04);
          box('dkwood', gx - .025, gx + .025, y0 + .64, y0 + 1.18, gz - .02, gz + .02); box('rubber', gx - .04, gx + .04, y0 + 1.18, y0 + 1.32, gz - .025, gz + .025); }
        muteR(() => { box('rubber', x1 + .62, x1 + 1.18, y0 + .1, y0 + .5, z2 - .71, z2 - .7); box('rubber', x1 + 1.52, x1 + 2.08, y0 + .1, y0 + .5, z2 - .71, z2 - .7); });   // 앰프 그릴
        [[xm - 1.2, z2 - 2.6], [xm - .2, z2 - 2.8], [xm + 2.2, z2 - 2.4]].forEach(([mx, mz]) => { muteR(() => { cyl('rubber', mx, y0, mz, .14, .02, .14, 10); cyl('alu', mx, y0, mz, .01, 1.5); box('rubber', mx - .02, mx + .02, y0 + 1.48, y0 + 1.58, mz - .02, mz + .1); }); rm('MIC', mx, y0 + .03, mz, Math.PI + (hsh(mx, mz, 237) - .5)); box('rubber', mx - .005, mx + .005, y0 + .005, y0 + .012, mz, x2 - mx > 3 ? mz + 1.2 : mz + .6); });   // 마이크 스탠드 · 바닥 케이블
        [x1 + 2.8, x1 + 3.6].forEach(sx => { rm('MSTD', sx, y0 + .03, Z0 + 1.2, (sx - x1 - 3.2) * -.4); if (RM3) return; cyl('rubber', sx, y0, Z0 + 1.2, .012, 1.05); const g = new THREE.BoxGeometry(.5, .32, .01); g.rotateX(-.35); g.translate(sx, y0 + 1.18, Z0 + 1.2); G('rubber', g); });   // 보면대
        sign('합주 후 앰프 전원 OFF · 볼륨 0', xm, y0 + 2.7, z1 + .03, 2.0, 0, '#202020', '#f0d040'); search('밴드부 합주 녹음 카세트', x1 + .9, z2 - .95, .7); }
      else if (type === 'history') {   // 학교 역사관: 유리 진열장 · 역대 졸업 사진 액자 · 개교 기념 교기 — 2008년 칸만 비어 있다
        box('dkwood', x1, x2, y0 + .02, y0 + .03, z1, z2); for (let k = 0; k < 3; k++) { const cx = x1 + 2.2 + k * 2.4; rm('SHOW', cx, y0, zm, k % 2 ? Math.PI : 0); muteR(() => { box('dkwood', cx - .6, cx + .6, y0, y0 + .8, zm - .35, zm + .35, { solid: true }); box('glass', cx - .58, cx + .58, y0 + .8, y0 + 1.3, zm - .33, zm + .33); box(['brass', 'white', 'cork'][k], cx - .2, cx + .2, y0 + .82, y0 + .95, zm - .1, zm + .1); }); }
        for (let k = 0; k < 7; k++) { const yr = 2002 + k, x = x1 + 2.4 + (k % 4) * 1.05, yy = k < 4 ? 1.95 : 1.3;   /* 복도 쪽 벽 두 줄 (예전: 남쪽 창 유리 위 한 줄) */ const fr = canvasPlane(.8, .55, 192, 132, (g, W, H) => { g.fillStyle = '#5a3a1e'; g.fillRect(0, 0, W, H); g.fillStyle = yr === 2008 ? '#2a2a2a' : '#b8b0a0'; g.fillRect(10, 10, W - 20, H - 34); g.fillStyle = '#e8d8a0'; g.font = 'bold 18px serif'; g.textAlign = 'center'; g.fillText(yr === 2008 ? '2008 — (사진 없음)' : yr + ' 졸업', W / 2, H - 9); }, 'grad' + yr); fr.position.set(x, y0 + yy, z1 + .03); root.add(fr); }
        panelX(x1 + .02, Math.PI / 2, zm, y0 + 1.75, 4.2, .9, 'histTimeline', (g, W, H) => { g.fillStyle = '#efe6d0'; g.fillRect(0, 0, W, H); g.fillStyle = '#5a3a1e'; g.fillRect(0, 0, W, 34); g.fillStyle = '#e8d8a0'; g.font = 'bold 24px serif'; g.fillText('서린고 발자취', 14, 25); g.strokeStyle = '#5a3a1e'; g.lineWidth = 4; g.beginPath(); g.moveTo(20, 90); g.lineTo(W - 20, 90); g.stroke();
          [['1968', '개교 (6학급)'], ['1975', '본관 준공'], ['1988', '별관 증축'], ['2003', '구름다리 설치'], ['2008', '개교 40주년']].forEach(([y, t], i) => { const x = 75 + i * (W - 150) / 4; g.fillStyle = y === '2008' ? '#7a1a1a' : '#5a3a1e'; g.beginPath(); g.arc(x, 90, 8, 0, 7); g.fill(); g.font = 'bold 22px serif'; g.textAlign = 'center'; g.fillText(y, x, 68); g.font = '17px serif'; g.fillStyle = '#333'; g.fillText(t, x, 115); if (y === '2008') { g.fillStyle = '#7a1a1a'; g.fillText('— 기록 없음 —', x, 135); } g.textAlign = 'left'; }); });
        { const fx = x2 - .5, fz = z1 + 2.0; cyl('brass', fx, y0, fz, .18, .05, .2, 12); cyl('brass', fx, y0, fz, .018, 2.3); const gq = new THREE.SphereGeometry(.04, 8, 6); gq.translate(fx, y0 + 2.33, fz); G('brass', gq); col.push({ x1: fx - .2, x2: fx + .2, z1: fz - .2, z2: fz + .2, y1: y0, y2: y0 + 2.3 });
          const fl = canvasPlane(.9, .62, 256, 176, (g, W, H) => { g.fillStyle = '#1f3f7a'; g.fillRect(0, 0, W, H); g.strokeStyle = '#d8b850'; g.lineWidth = 8; g.strokeRect(4, 4, W - 8, H - 8); g.fillStyle = '#f2e6b0'; g.font = 'bold 40px serif'; g.textAlign = 'center'; g.fillText('서린고', W / 2, 80); g.font = '22px serif'; g.fillText('교기 · 校旗', W / 2, 126); }, 'histFlag'); fl.position.set(fx, y0 + 1.9, fz + .47); fl.rotation.y = Math.PI / 2; root.add(fl); }   // 교기 깃대 (금색 받침 · 창끝)
        rm('TROP', x2 - .25, y0, zm + .5, -HP); muteR(() => { box('dkwood', x2 - .45, x2 - .05, y0, y0 + .9, zm - .6, zm + 1.6, { solid: true }); box('glass', x2 - .45, x2 - .05, y0 + .9, y0 + 2.0, zm - .6, zm + 1.6); box('dkwood', x2 - .45, x2 - .05, y0 + 2.0, y0 + 2.06, zm - .6, zm + 1.6); for (let k = 0; k < 5; k++) { const z = zm - .4 + k * .45; cyl('brass', x2 - .25, y0 + .9, z, .05, .12, .07, 10); cyl('brass', x2 - .25, y0 + 1.02, z, .02, .18); cyl('brass', x2 - .25, y0 + 1.2, z, .09, .08, .04, 12); box('dkwood', x2 - .35, x2 - .15, y0 + 1.42, y0 + 1.6, z - .1, z + .1); } });   // 트로피장 (상장 · 우승컵)
        sign('서린고 역사관 1968 ~', xm, y0 + 2.75, z2 - .03, 2.6, Math.PI, '#5a3a1e', '#e8d8a0');   /* 창 윗선(2.4) 위 벽 */ search('2008년 빈 액자 뒤', x1 + 2.4 + 2 * 1.05, z1 + .3, 1.3); }
      else if (type === 'lounge') {   // 학생 휴게 공간: 자판기 · 소파 벤치 · 원형 테이블 · 게시판 낙서
        box('tile', x1, x2, y0 + .02, y0 + .03, z1, z2);
        mdl('sf_vending', x2 - .51, y0, Z0 + .5, -Math.PI / 2); mdl('sf_vending', x2 - .51, y0, Z0 + 1.55, -Math.PI / 2); col.push({ x1: x2 - 1.04, x2: x2 - .1, z1: Z0, z2: Z0 + 2.05, y1: y0, y2: y0 + 1.85 });   // (x2 - .37 → .51: 뒷면이 벽 속 13cm 박혀 있었다) 실사 음료 자판기 2 (예전: 빨간 상자 + 유리 판)
        for (let k = 0; k < 3; k++) { const cx = x1 + 2 + k * 2.2, cz = z2 - 2; muteR(() => { cyl('white', cx, y0 + .72, cz, .45, .03, .45, 20); cyl('alu', cx, y0, cz, .04, .72); }); rm('RTBS', cx, y0, cz, .4); col.push({ x1: cx - .45, x2: cx + .45, z1: cz - .45, z2: cz + .45, y1: y0, y2: y0 + .75 }); stool(cx - .7, cz, .46); stool(cx + .7, cz, .46); }
        for (let zz = Z0 + 1.1; zz + 1.0 < z2 - 3; zz += 2.1) mdl('sf_sofa', x1 + .55, y0, zz, Math.PI / 2, { s: .9 });
        if (!LITE) for (let k = 0; k < 3; k++) { const cx = x1 + 2 + k * 2.2, cz = z2 - 2, h = q => hsh(cx, cz, q), yt = y0 + .75;   // 원탁 위: 캔 음료 · 과자 봉지 · 잡지 · 컵라면 용기 (2008)
          for (let q = 0; q < 1 + (h(1) * 3 | 0); q++) { const a = h(2 + q) * 6.28, r = .12 + h(6 + q) * .2; cl(new THREE.CylinderGeometry(.033, .033, .12, 10), [0xc8202a, 0x2a5ab0, 0xe8e4d8, 0x2a8a3a, 0xd8a020][(h(10 + q) * 5) | 0], cx + Math.cos(a) * r, yt + .06, cz + Math.sin(a) * r); }
          if (h(20) < .6) clBox(.16, .03, .22, [0xe84a20, 0x2a6ac8, 0xf0c020][(h(21) * 3) | 0], cx - .15, yt, cz + .1, h(22) * 3);
          if (h(23) < .5) { clBox(.21, .006, .28, 0xe8e0d0, cx + .1, yt, cz - .12, h(24) * 2); clBox(.2, .004, .27, shade(0xc85a5a, .8 + h(25) * .3), cx + .1, yt + .006, cz - .12, h(24) * 2); }
          if (h(26) < .4) cl(new THREE.CylinderGeometry(.055, .045, .09, 12), 0xf2eee4, cx + .2, yt + .045, cz + .2); }
        if (!LITE) for (let zz = Z0 + 1.1, k = 0; zz + 1.0 < z2 - 3; zz += 2.1, k++) if (hsh(x1, zz, 3) < .5) { clBox(.32, .3, .14, BAG[k % BAG.length], x1 + .5, y0 + .42, zz + (hsh(x1, zz, 4) - .5) * .8, .2, -.25); }   // 소파 위 던져 둔 책가방   // 벽 따라 실사 소파 (예전: 가죽색 상자 벤치)
        col.push({ x1: x1 + .1, x2: x1 + 1.0, z1: Z0, z2: z2 - 3, y1: y0, y2: y0 + .5 }); search('자판기 반환구', x2 - .5, Z0 + .4, .5); }
      ROOMLOG.push(type); return;
    }
    if (x2 - x1 > 6 && !['principal', 'meeting', 'office', 'library'].includes(type)) corkBoard(x1 + 2.5, x2 - 2.5, y0 + .9, y0 + 1.5, z1 + .02, 1);   // 복도 쪽 코르크 게시판 (문 · 채광창 사이 벽면만)
    if (type === 'staff' || type === 'admin') {   // 교무실 · 행정실: 사무용 책상 섬 3개 × 6석, 캐비닛, 복사기
      const ni = Math.max(1, Math.min(3, Math.floor((x2 - x1 - 1.4) / 2.5))); for (let i = 0; i < ni; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 3; k++) { const x = x1 + 1.6 + i * 2.5, z = z1 + 2.1 + k * 1.5 + j * .72; desk(x, z, 1.2, .7, .74, 'steelTop'); chairAt(x, z + (j ? .55 : -.55)); { const sd = j ? 1 : -1, zc = z - sd * .12; box('crt', x - .17, x + .17, y0 + .79, y0 + 1.08, zc - .1, zc + .1); box('crt', x - .1, x + .1, y0 + .82, y0 + 1.03, zc - sd * .1 - .06, zc - sd * .1 + .06); box('screen', x - .14, x + .14, y0 + .82, y0 + 1.05, zc + sd * .1 - .005, zc + sd * .1 + .005); box('crt', x - .09, x + .09, y0 + .74, y0 + .79, zc - .08, zc + .08); box('crt', x - .2, x + .2, y0 + .74, y0 + .76, zc + sd * .2 - .07, zc + sd * .2 + .07); } }
      cabinet(x2 - .5, x2 - .05, z1 + .3, z1 + 3.5); cabinet(x1 + .05, x1 + .5, z1 + .3, z2 - 1.9, 1.2);   // 남쪽 끝 1.9m 는 키 큰 장이 선다 (겹치지 않게)
      copier(x2 - 1.2, x2 - .3, z2 - 1.2, z2 - .5, y0);   // 복사기
      if (type === 'staff' && !opt.noClues && !s_staff++) { clueNote('n3', x1 + 1.6, y0 + .74, z1 + 2.1, f, .3); clueNote('n22', x1 + 4.1, y0 + .74, z1 + 3.6, f, -.2); clueTape('ts_vice', x1 + 6.6, y0 + .74, z1 + 5.1, f); }
      if (type === 'admin' && !opt.noClues) clueNote('n21', x1 + 4.1, y0 + .74, z1 + 2.1, f, .1);
      props.push({ kind: 'search', label: type === 'staff' ? '교무실 서류함 뒤지기' : '행정실 장부 확인', x: x2 - .6, y: y0 + 1, z: z1 + 1.9, floor: f });
      mdl('drawer_cabinet', x1 + .32, y0, z2 - 1.2, Math.PI / 2); col.push({ x1: x1 + .05, x2: x1 + .6, z1: z2 - 1.8, z2: z2 - .6, y1: y0, y2: y0 + 1.9 });
      mdl('wall_clock', x1 + .004, y0 + 2.4, zm, Math.PI / 2); mdl('potted_plant_04', x2 - .4, y0, z2 - .4, 0, { s: 2.2 });
    } else if (type === 'principal') {   // 교장실 (참고 평면도 · 배치도): 다크 우드 바닥 · 원목 징두리 · 트로피/서적장 · 태극기 · 교훈 패널 · 교패 · 옷걸이 · 창가 하부장 · 응접 소파 세트(3인 + 1인 2) · 러그 · 교장 책상 + 하이백 의자 · 내방객 의자 2 · 수납장 + 액자
      darkMats(); const { plane, ctex } = artHelpers();
      box('dkwood', x1, x2, y0 + .02, y0 + .03, z1, z2);   // 다크 우드 마루
      // 벽: 원목 징두리 판넬 (서 · 동 · 창가 벽 아래 1.0m) + 걸레받이
      box('dkpanel', x1 + .005, x1 + .02, y0, y0 + 1.0, z1 + .1, z2 - .1); box('dkpanel', x2 - .02, x2 - .005, y0, y0 + 1.0, z1 + .1, z2 - .1);
      box('dkwood', x1 + .005, x1 + .03, y0 + 1.0, y0 + 1.06, z1 + .1, z2 - .1); box('dkwood', x2 - .03, x2 - .005, y0 + 1.0, y0 + 1.06, z1 + .1, z2 - .1);
      // ── 8차 정리: 책상 · 국기는 창가(안쪽), 응접 소파 세트는 문 쪽 — 2008년 교장실 배치 (예전: 책상이 문 앞 · 태극기가 문 옆 · 소파가 창가) ──
      const DZ = z2 - 2.45;   // 교장 책상 중심 (창가 하부장 앞 · 의자 뒤 50cm)
      // ── 책상 뒤 창가: 태극기 (문에서 보아 왼쪽) · 교기 (오른쪽) ──
      { const fx = xm + 1.6, fz = z2 - 1.0; cyl('gold', fx, y0, fz, .1, .06, .13, 12); cyl('dkwood', fx, y0 + .06, fz, .018, 2.2); cyl('gold', fx, y0 + 2.26, fz, .035, .08); col.push({ x1: fx - .14, x2: fx + .14, z1: fz - .14, z2: fz + .14, y1: y0, y2: y0 + 2.3 });
        const tg = ctex(300, 200, (g, w, h) => { g.fillStyle = '#fbfbf6'; g.fillRect(0, 0, w, h); g.save(); g.translate(w / 2, h / 2); g.rotate(Math.atan2(2, 3)); g.fillStyle = '#c8102e'; g.beginPath(); g.arc(0, 0, 50, Math.PI, 0); g.fill(); g.fillStyle = '#003478'; g.beginPath(); g.arc(0, 0, 50, 0, Math.PI); g.fill(); g.fillStyle = '#c8102e'; g.beginPath(); g.arc(-25, 0, 25, 0, Math.PI * 2); g.fill(); g.fillStyle = '#003478'; g.beginPath(); g.arc(25, 0, 25, 0, Math.PI * 2); g.fill(); g.restore();
          g.fillStyle = '#111'; const bar = (cx, cy, ang, pat) => { g.save(); g.translate(cx, cy); g.rotate(ang); pat.forEach((b, k) => { const y = (k - 1) * 14; if (b) g.fillRect(-22, y - 4, 44, 8); else { g.fillRect(-22, y - 4, 19, 8); g.fillRect(3, y - 4, 19, 8); } }); g.restore(); }; bar(60, 45, -Math.atan2(2, 3), [1, 1, 1]); bar(240, 155, -Math.atan2(2, 3), [0, 0, 0]); bar(240, 45, Math.atan2(2, 3), [1, 0, 1]); bar(60, 155, Math.atan2(2, 3), [0, 1, 0]); });
        const fl = plane(tg, .9, .6, fx - .47, y0 + 1.75, fz - .02, Math.PI); fl.material.side = THREE.DoubleSide; fl.rotation.z = .05;
        for (let k = 0; k < 6; k++) box('gold', fx - .04, fx - .03, y0 + 1.42 + k * .07, y0 + 1.46 + k * .07, fz - .01, fz + .01); }
      { const fx = xm - 1.6, fz = z2 - 1.0; cyl('gold', fx, y0, fz, .1, .06, .13, 12); cyl('dkwood', fx, y0 + .06, fz, .018, 2.2); cyl('gold', fx, y0 + 2.26, fz, .035, .08); col.push({ x1: fx - .14, x2: fx + .14, z1: fz - .14, z2: fz + .14, y1: y0, y2: y0 + 2.3 });   // 교기 (남색 바탕 · 금색 교표)
        const sg = ctex(300, 200, (g, w, h) => { g.fillStyle = '#14285a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c8a040'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16); g.lineWidth = 5; g.beginPath(); g.arc(150, 88, 50, 0, 7); g.stroke(); g.fillStyle = '#c8a040'; g.font = 'bold 40px serif'; g.textAlign = 'center'; g.fillText('瑞文', 150, 102); g.font = 'bold 24px sans-serif'; g.fillText('서린고등학교', 150, 176); });
        const fl = plane(sg, .9, .6, fx + .47, y0 + 1.75, fz - .02, Math.PI); fl.material.side = THREE.DoubleSide; fl.rotation.z = -.05;
        for (let k = 0; k < 6; k++) box('gold', fx + .03, fx + .04, y0 + 1.42 + k * .07, y0 + 1.46 + k * .07, fz - .01, fz + .01); }
      // ── 서쪽 벽: 트로피/서적장 · 금고 자리 · 교훈 액자 · 옷걸이 ──
      cabinetD(x1 + .05, x1 + .55, z1 + 2.45, z1 + 4.25, y0, .9, 'dkwood', 'x+'); box('dkwood', x1 + .05, x1 + .45, y0 + .9, y0 + 2.2, z1 + 2.45, z1 + 4.25, { solid: true }); box('glass', x1 + .45, x1 + .46, y0 + .95, y0 + 2.15, z1 + 2.5, z1 + 4.2);   // 트로피 · 서적장 (하부장 + 유리 상부장)
      for (let j = 0; j < 3; j++) { const y = y0 + 1.0 + j * .4; box('dkwood', x1 + .08, x1 + .44, y, y + .02, z1 + 2.5, z1 + 4.2); for (let k = 0; k < 4; k++) { const z = z1 + 2.7 + k * .42; if ((j + k) % 2) { cyl('gold', x1 + .25, y + .02, z, .05, .05, .07); cyl('gold', x1 + .25, y + .07, z, .015, .12); cyl('gold', x1 + .25, y + .19, z, .08, .1, .04, 14); } else for (let b = 0; b < 6; b++) book(['red', 'lockerM', 'cork', 'white'], b % 4, x1 + .12, x1 + .36, y + .02, y + .3, z - .15 + b * .05, z - .11 + b * .05); } }
      { const sz = z1 + 5.5; props.push({ kind: 'principalSpot', k: 'psafe', label: '교장실 금고 자리', x: x1 + .35, z: sz, y: y0, ry: Math.PI / 2, floor: f }); col.push({ x1: x1 + .02, x2: x1 + .66, z1: sz - .32, z2: sz + .32, y1: y0, y2: y0 + .8 }); }   // 교장실 금고 (game.js case5): 방 한가운데 → 서쪽 벽 (문은 방 안쪽 +x)
      const motto = ctex(512, 360, (g, w, h) => { g.fillStyle = '#f2ead8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3a2416'; g.lineWidth = 18; g.strokeRect(9, 9, w - 18, h - 18); g.fillStyle = '#1a1410'; g.font = 'bold 70px serif'; g.textAlign = 'center'; g.fillText('올바른 사람', 256, 150); g.fillText('더 나은 세상을', 256, 250); g.fillStyle = '#a02018'; g.fillRect(400, 280, 34, 34); });
      plane(motto, 1.4, 1.0, x1 + .03, y0 + 1.85, z1 + 7.1, Math.PI / 2);
      { const cx = x1 + .45, cz = z2 - 1.05; cyl('dkwood', cx, y0, cz, .2, .04, .22, 10); cyl('dkwood', cx, y0 + .04, cz, .025, 1.75); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; box('dkwood', cx + Math.cos(a) * .12 - .015, cx + Math.cos(a) * .12 + .015, y0 + 1.65, y0 + 1.72, cz + Math.sin(a) * .12 - .015, cz + Math.sin(a) * .12 + .015); } box('leather', cx - .18, cx + .02, y0 + .75, y0 + 1.65, cz - .2, cz + .2); col.push({ x1: cx - .25, x2: cx + .25, z1: cz - .25, z2: cz + .25, y1: y0, y2: y0 + 1.8 }); }   // 옷걸이 + 걸린 코트
      mdl('potted_plant_04', x1 + .55, y0, z1 + 4.72, 0, { s: 3.2 });   // 장식장(z1 + 4.25)과 금고 자리 사이 (예전 z1 + 4.42: 장식장에 10cm)
      // ── 창가: 하부장 (스탠드 · 액자 · 화분) ──
      cabinetD(x1 + 1.6, x2 - 2.0, z2 - .62, z2 - .24, y0, .72, 'dkwood', 'z-'); box('dkwood', x1 + 1.58, x2 - 1.98, y0 + .72, y0 + .76, z2 - .64, z2 - .22);
      { const lx = x1 + 2.0, lz = z2 - .43; cyl('gold', lx, y0 + .76, lz, .07, .02); cyl('gold', lx, y0 + .78, lz, .012, .3); cyl('white', lx, y0 + 1.06, lz, .16, .16, .1, 16); }
      for (let k = 0; k < 4; k++) { const x = x1 + 3.0 + k * 1.15; box('dkwood', x - .12, x + .12, y0 + .76, y0 + 1.0, z2 - .4, z2 - .37); box('gold', x - .1, x + .1, y0 + .78, y0 + .98, z2 - .403, z2 - .4); deco09([0, 2, 3, 1][k], x, y0 + .88, z2 - .405, .18, .18, 'z-'); box('dkwood', x - .02, x + .02, y0 + .76, y0 + .95, z2 - .37, z2 - .26); }
      mdl('potted_plant_04', x2 - 2.6, y0 + .76, z2 - .43, 0, { s: 1.4 });
      props.push({ kind: 'principalSpot', k: 'recorder', label: '교장실 녹취기 자리', x: x1 + 2.5, z: z2 - .43, y: y0 + .76, floor: f });   // 비밀 녹취기 (world.js robj): 바닥 아무 데나 → 창가 하부장 위 mdl('potted_plant_04', x2 - .55, y0, z2 - .55, 0, { s: 3.4 });
      // ── 동쪽 벽: 수납장 · 액자 · 대형 학교 그림 · 시계 ──
      cabinetD(x2 - .5, x2 - .05, z1 + 1.6, z2 - 1.3, y0, .9, 'dkwood', 'x-'); box('dkwood', x2 - .52, x2 - .04, y0 + .9, y0 + .94, z1 + 1.58, z2 - 1.28);
      for (let k = 0; k < 6; k++) { const z = z1 + 2.0 + k * 1.0; box('dkwood', x2 - .35, x2 - .32, y0 + .94, y0 + 1.22, z - .14, z + .14); box('white', x2 - .355, x2 - .35, y0 + .97, y0 + 1.19, z - .11, z + .11); }
      { const pic = ctex(512, 360, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9ab8d0'); gr.addColorStop(.6, '#dfe8e0'); gr.addColorStop(1, '#6a8a50'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#c8b8a0'; g.fillRect(90, 140, 330, 120); g.fillStyle = '#8a4a3a'; g.fillRect(80, 120, 350, 24); for (let i = 0; i < 9; i++) { g.fillStyle = '#5a7a9a'; g.fillRect(105 + i * 35, 165, 20, 30); g.fillRect(105 + i * 35, 215, 20, 30); } g.fillStyle = '#4a6a3a'; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(30 + i * 75, 300, 40, 0, 7); g.fill(); } g.strokeStyle = '#7a5a2a'; g.lineWidth = 22; g.strokeRect(11, 11, w - 22, h - 22); });
        plane(pic, 1.7, 1.2, x2 - .03, y0 + 1.95, z1 + 5.1, -Math.PI / 2); }
      mdl('wall_clock', x2 - .004, y0 + 2.45, z1 + 2.6, -Math.PI / 2);
      // ── 응접 공간: 러그 · 3인 소파 (창 쪽) · 1인 소파 2 · 응접 테이블 ──
      { const rug = ctex(256, 192, (g, w, h) => { g.fillStyle = '#cbb89a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${120 + Math.random() * 40},${100 + Math.random() * 30},${70 + Math.random() * 30},.25)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.strokeStyle = '#8a6a48'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20); g.lineWidth = 2; g.strokeRect(22, 22, w - 44, h - 44); });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.2), new THREE.MeshStandardMaterial({ map: rug, roughness: .98 })); m.rotation.x = -Math.PI / 2; m.position.set(xm, y0 + .035, z1 + 2.75); root.add(m); }
      const armchair = (cx, cz, face) => { seat(cx, y0 + .45, cz, FACE_YAW[face], 'loungeChair');   // face: 앉은 사람이 바라보는 방향 ('x+' 'x-' 'z+' 'z-')
        const ax = face[0] === 'x', s = face[1] === '+' ? 1 : -1, hw = .42;
        box('leather', cx - hw, cx + hw, y0 + .12, y0 + .45, cz - hw, cz + hw, { solid: true });
        if (ax) { const bx0 = s > 0 ? cx - hw : cx + hw - .16; box('leather', bx0, bx0 + .16, y0 + .12, y0 + .88, cz - hw, cz + hw); [cz - hw, cz + hw - .14].forEach(z => box('leather', cx - hw, cx + hw, y0 + .12, y0 + .62, z, z + .14)); }
        else { const bz0 = s > 0 ? cz - hw : cz + hw - .16; box('leather', cx - hw, cx + hw, y0 + .12, y0 + .88, bz0, bz0 + .16); [cx - hw, cx + hw - .14].forEach(x => box('leather', x, x + .14, y0 + .12, y0 + .62, cz - hw, cz + hw)); }
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => cyl('dkwood', cx + a * (hw - .05), y0, cz + b * (hw - .05), .025, .12)); };
      { const sx1 = xm - 1.35, sx2 = xm + 1.35, sz1 = z1 + 1.2, sz2 = z1 + 2.05;   // 3인 소파: 등받이는 복도 벽 쪽 (앉으면 책상 · 창 쪽을 본다)
        box('leather', sx1, sx2, y0 + .12, y0 + .45, sz1, sz2, { solid: true }); box('leather', sx1, sx2, y0 + .12, y0 + .9, sz1, sz1 + .2); [sx1, sx2 - .18].forEach(x => box('leather', x, x + .18, y0 + .12, y0 + .64, sz1, sz2));
        for (let k = 1; k < 3; k++) { const x = sx1 + .18 + k * (sx2 - sx1 - .36) / 3; box('screen', x - .004, x + .004, y0 + .45, y0 + .48, sz1 + .22, sz2 - .02); }
        [[sx1 + .06, sz1 + .06], [sx2 - .06, sz1 + .06], [sx1 + .06, sz2 - .06], [sx2 - .06, sz2 - .06]].forEach(([x, z]) => cyl('dkwood', x, y0, z, .025, .12)); }
      { const tz = z1 + 2.95; armchair(xm - 2.1, tz, 'x+'); armchair(xm + 2.1, tz, 'x-');
        box('dkwood', xm - .75, xm + .75, y0 + .38, y0 + .44, tz - .425, tz + .425); box('dkwood', xm - .7, xm + .7, y0 + .08, y0 + .12, tz - .375, tz + .375); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => box('dkwood', xm + a * .68 - .04, xm + a * .68 + .04, y0, y0 + .38, tz + b * .38 - .04, tz + b * .38 + .04)); col.push({ x1: xm - .75, x2: xm + .75, z1: tz - .425, z2: tz + .425, y1: y0, y2: y0 + .44 });
        mdl('potted_plant_04', xm, y0 + .44, tz, 0, { s: 1.2 }); }
      // ── 교장 책상 (2.2 × .95, 앞판 · 서랍) · 하이백 가죽 의자 · 모니터 · 스탠드 · 전화 · 명패 · 내방객 의자 2 ──
      { const dz = DZ, dx1 = xm - 1.1, dx2 = xm + 1.1, d1 = dz - .48, d2 = dz + .48;
        box('dkwood', dx1, dx2, y0 + .72, y0 + .78, d1, d2, { solid: true }); box('dkwood', dx1 + .02, dx1 + .55, y0, y0 + .72, d1 + .02, d2 - .02); box('dkwood', dx2 - .55, dx2 - .02, y0, y0 + .72, d1 + .02, d2 - .02); box('dkpanel', dx1 + .55, dx2 - .55, y0 + .15, y0 + .72, d1 + .02, d1 + .05);   // 상판 · 양쪽 서랍장 · 앞가림판 (내방객 쪽)
        for (let k = 0; k < 3; k++) [dx1 + .29, dx2 - .29].forEach(x => box('gold', x - .06, x + .06, y0 + .2 + k * .2, y0 + .22 + k * .2, d2 - .015, d2 - .005));
        { for (const ez of [d1, d2]) { const g = new THREE.CylinderGeometry(.03, .03, dx2 - dx1, 10); g.rotateZ(Math.PI / 2); g.translate(xm, y0 + .75, ez); G('dkwood', g); }   // 상판 앞 · 뒤 둥근 몰딩 (상자 모서리 대신)
          box('dkpanel', dx1 + .05, dx1 + .52, y0, y0 + .06, d1 + .05, d2 - .05); box('dkpanel', dx2 - .52, dx2 - .05, y0, y0 + .06, d1 + .05, d2 - .05);   // 서랍장 밑 걸레받이 (안으로 들인 짙은 띠)
          for (let k = 0; k < 3; k++) [dx1 + .02, dx2 - .55].forEach(x => box('dkpanel', x + .02, x + .51, y0 + .27 + k * .2, y0 + .28 + k * .2, d2 - .022, d2 - .015));   // 서랍 사이 틈 줄
          if (!LITE) { const yt = y0 + .78;   // 결재 서류함 2단 · 결재판 · 도장함 · 만년필꽂이 · 탁상 달력 · 폴더폰
            clBox(.26, .015, .34, 0x2a2420, dx2 - .45, yt, dz - .2); clBox(.24, .01, .32, 0xf0ece0, dx2 - .45, yt + .015, dz - .2); clBox(.26, .015, .34, 0x2a2420, dx2 - .45, yt + .09, dz - .2); for (const zz of [-.36, -.04]) clBox(.01, .1, .01, 0x8a8a8a, dx2 - .57, yt, dz + zz);
            clBox(.23, .012, .32, 0x5a1a1a, xm - .55, yt, dz - .1, .15); clBox(.21, .004, .29, 0xf4f0e6, xm - .55, yt + .012, dz - .1, .15);
            clBox(.08, .05, .06, 0x8a1e1e, dx1 + .6, yt, dz - .25); cl(new THREE.CylinderGeometry(.03, .03, .1, 10), 0x1a1a1a, dx1 + .3, yt + .05, dz - .2);
            for (let k = 0; k < 3; k++) cl(new THREE.CylinderGeometry(.005, .005, .14, 6), [0x101010, 0x8a1010, 0x10308a][k], dx1 + .3 + (k - 1) * .012, yt + .1, dz - .2, 0, (k - 1) * .2);
            clBox(.15, .11, .02, 0xe8e2d0, dx1 + .62, yt, dz + .02, -.3, 0); clBox(.048, .018, .095, 0x9aa0a8, xm + .45, yt, dz - .18, .4); }
        }
        box('rubber', xm - .32, xm + .32, y0 + .9, y0 + 1.27, dz + .12, dz + .15); box('rubber', xm - .03, xm + .03, y0 + .78, y0 + .9, dz + .14, dz + .2); box('rubber', xm - .12, xm + .12, y0 + .78, y0 + .79, dz + .08, dz + .25); box('screen', xm - .3, xm + .3, y0 + .92, y0 + 1.25, dz + .115, dz + .12);   // 모니터 (화면은 의자 쪽)
        box('rubber', xm - .25, xm + .25, y0 + .78, y0 + .8, dz - .15, dz + .02);   // 키보드
        cyl('gold', dx1 + .3, y0 + .78, dz + .2, .06, .02); cyl('gold', dx1 + .3, y0 + .8, dz + .2, .01, .28); cyl('white', dx1 + .3, y0 + 1.04, dz + .2, .1, .12, .06, 14);   // 스탠드
        box('rubber', dx2 - .5, dx2 - .28, y0 + .78, y0 + .84, dz + .05, dz + .25); box('dkwood', xm - .2, xm + .2, y0 + .78, y0 + .86, d1 + .04, d1 + .1); box('gold', xm - .19, xm + .19, y0 + .79, y0 + .85, d1 + .035, d1 + .04);   // 전화 · 명패
        { const np = ctex(256, 64, (g, w, h) => { g.fillStyle = '#c8a040'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a1a0a'; g.font = 'bold 40px serif'; g.textAlign = 'center'; g.fillText('교   장', 128, 46); }); plane(np, .37, .06, xm, y0 + .82, d1 + .028, Math.PI, true); }
        props.push({ kind: 'principalSpot', k: 'drawer', label: '교장 책상 서랍 자리', x: dx1 + .85, z: dz + .3, y: y0 + .78, floor: f });   // 교장 책상 서랍 (story.js 머리 퀘스트) — 책상 위 의자 쪽
        // 하이백 가죽 의자 (책상 뒤 · 창 쪽): 5발 받침 · 좌판 · 높은 등받이 · 팔걸이
        { const cx = xm, cz = dz + .95; for (let k = 0; k < 5; k++) { const a = k * 1.2566, gg = new THREE.BoxGeometry(.32, .03, .045); gg.translate(.16, 0, 0); gg.rotateY(a); gg.translate(cx, y0 + .08, cz); G('rubber', gg); } cyl('alu', cx, y0 + .08, cz, .03, .34);
          box('leather', cx - .3, cx + .3, y0 + .42, y0 + .55, cz - .28, cz + .28); box('leather', cx - .3, cx + .3, y0 + .55, y0 + 1.32, cz + .22, cz + .34); box('leather', cx - .24, cx + .24, y0 + 1.32, y0 + 1.4, cz + .23, cz + .33); [cx - .33, cx + .27].forEach(x => box('leather', x, x + .06, y0 + .62, y0 + .7, cz - .2, cz + .2)); }
        [xm - .55, xm + .55].forEach(cx => { const cz = d1 - .65; box('leather', cx - .27, cx + .27, y0 + .4, y0 + .5, cz - .25, cz + .25); box('leather', cx - .27, cx + .27, y0 + .5, y0 + .95, cz - .27, cz - .19); [cx - .29, cx + .25].forEach(x => { box('dkwood', x, x + .04, y0, y0 + .66, cz - .27, cz + .27); box('dkwood', x - .01, x + .05, y0 + .62, y0 + .67, cz - .29, cz + .29); }); });   // 내방객 의자 (등받이는 문 쪽)
        col.push({ x1: dx1, x2: dx2, z1: d1, z2: d2, y1: y0, y2: y0 + .8 });
        if (!opt.noClues) { clueNote('h1', dx1 + .7, y0 + .78, dz - .1, f, .2); clueNote('h4', dx2 - .75, y0 + .78, dz - .2, f, -.3); } }
      props.push({ kind: 'search', label: '교장실 트로피 · 서적장 살펴보기', x: x1 + .9, y: y0 + 1.2, z: z1 + 3.35, floor: f });
      props.push({ kind: 'search', label: '교장실 수납장 열기', x: x2 - .9, y: y0 + .8, z: z1 + 3.5, floor: f });
    } else if (type === 'nurse') {   // 보건실: 침대 3 · 칸막이 커튼 · 약품장 · 세면대
      for (let k = 0; k < 3; k++) { const z = z1 + 2.0 + k * 1.9; rm('NBED', x2 - 1.12, y0, z, Math.PI); col.push({ x1: x2 - .7, x2: x2 - .2, z1: z - .36, z2: z + .36, y1: y0 + .5, y2: y0 + .66, noSurf: true });   /* 베개 자리: 녹음기가 베개 끝에 반쯤 걸쳐 허공에 떴다 → 증거는 요 위에만 */ rm('NCUR', x2 - 1.1, y0, z + .61, Math.PI, { v: [1.1, 1, 1] }); muteR(() => { bed(x2 - 2.1, x2 - .2, z, y0); box('curtain', x2 - 2.1, x2 - .2, y0 + .25, y0 + 1.95, z + .6, z + .62); box('alu', x2 - 2.1, x2, y0 + 1.95, y0 + 1.98, z + .58, z + .64); }); }   // 침대 사이 커튼 + 레일 (레일 끝은 벽에 고정 · 커튼 윗단에 닿게)
      muteR(() => { cabinet(x1 + .05, x1 + .5, z1 + .5, z1 + 2.5, 1.9, 'white', true); }); rmRow('GLM', 'z', x1 + .28, z1 + .5, z1 + 2.5, y0, HP, 1);   // 유리문 약품장
      muteR(() => { desk(x1 + 2, z2 - 1.2); }); rm('WDESK', x1 + 2, y0, z2 - 1.2, 0, { v: [.875, .74 / .75, 1] }); chairAt(x1 + 2, z2 - .6);
      sinkPedX(x1 + .35, z2 - 2.3, y0, x1 + .02);   // 서쪽 벽 세면대 (예전: 벽을 z 로 잘못 넘겨 도기 판이 바닥 위에 길게 떠 있었다)
      props.push({ kind: 'search', label: '보건실 약품장 열기', x: x1 + .8, y: y0 + 1.2, z: z1 + 1.5, floor: f });
      mdl('medical_box', x1 + 2, y0 + .74, z2 - 1.2, .3); if (!opt.noClues) { clueNote('n2', x1 + 1.7, y0 + .74, z2 - 1.35, f, -.4); clueTape('ts_paramedic', x1 + 2.45, y0 + .74, z2 - 1.05, f); } mdl('wheelchair_01', x1 + 3.6, y0, z2 - .9, 2.4); col.push({ x1: x1 + 3.2, x2: x1 + 4.0, z1: z2 - 1.3, z2: z2 - .5, y1: y0, y2: y0 + 1, noSurf: true });   // noSurf: 휠체어 충돌 상자 윗면(1m)은 탁자가 아니다 — 진정제 병이 휠체어 위 허공에 놓였다
    } else if (type === 'office') {   // 교무실 · 행정실 (통합 대형 사무실): 칸막이 워크스테이션 4묶음(2×2) · 가운데 회의 탁자 · 행정실 코너(관리자 책상 · 서가) · 탕비 코너 · 캐비닛 벽
      // 1층 본관 교무실: 가구 · 사무기기를 블렌더 모델(assets/models/staff · tools/tex/staff_kit.py)로 — 상자 가구 코드는 충돌 · 앉을 자리만 남기고 그리지 않는다. 저사양(igpu) · ?nostaff3d 는 예전 상자
      const STF = MAINB && !LITE && f === 0 && !/[?&]nostaff3d\b/.test(location.search), old = fn => { if (!STF) return fn(); muteG++; try { fn(); } finally { muteG--; } };
      const sm = (n, x, y, z, ry = 0, o) => { if (STF) mdl('staff/SM_STF_' + n, x, y0 + y, z, ry, o); };
      const CH_RY = { 1: Math.PI, '-1': 0, 'x+': Math.PI / 2, 'x-': -Math.PI / 2 }, oc = (x, z, face) => { old(() => officeChair(x, z, y0, face)); sm('CHAIR', x, 0, z, CH_RY[face] + (hsh(x, z, 5) - .5) * .5); };   // 의자마다 조금씩 틀어 둔다
      const W = x2 - x1, pod = (px, pz) => {   // 4인 칸막이 묶음: 책상 2×2 (1.2 × .7) · 가운데 · 사이 녹색 칸막이 1.15m · 모니터 · 의자
        for (const dz of [-1, 1]) for (const dx of [-1, 1]) { const x = px + dx * .62, z = pz + dz * .37, zc = z - dz * .12, ry = dz > 0 ? 0 : Math.PI; old(() => desk(x, z, 1.2, .7, .74, 'steelTop')); oc(x, z + dz * .72, dz > 0 ? 1 : -1);
          if (STF) { const g = new THREE.BoxGeometry(1.06, .003, .60); g.translate(x, y0 + .7415, z + dz * .02); G('deskMat', g); sm('DESK', x, 0, z, ry); sm('PC', x - dz * .12, .743, zc - dz * .06, ry, { s: .9 }); const tx = x - dz * .507, tz = z - dz * .149; col.push({ x1: tx - .086, x2: tx + .086, z1: tz - .18, z2: tz + .18, y1: y0 + .74, y2: y0 + 1.13 }); }   // 앞가림판은 칸막이 쪽 · 본체는 칸막이 앞 · 마우스는 오른손 쪽
          else retroPC(x - .12, y0 + .74, zc - dz * .06, dz > 0 ? 'z+' : 'z-', { tower: 'desk', scale: .9, lcd: true });
          deskClutter(x, z, dz, dx < 0); }
        sm('POD', px, .74, pz); old(() => {
        box('pod', px - 1.24, px + 1.24, y0 + .74, y0 + 1.15, pz - .02, pz + .02); box('pod', px - .02, px + .02, y0 + .74, y0 + 1.15, pz - .72, pz + .72);   // 칸막이
        box('alu', px - 1.25, px + 1.25, y0 + 1.15, y0 + 1.17, pz - .025, pz + .025); }); };
      // 책상 위 잡동사니: 모니터 · 본체 반대쪽 끝에 칸막이에 기댄 서류철 3권 + 앞쪽에 머그컵 또는 아이보리 전화기(수화기 · 코일선)
      const deskClutter = (x, z, dz, tel) => { const sx = dz > 0 ? 1 : -1, bxc = x + sx * .45, ty = y0 + .74, zp = z - dz * .33, zq = z - dz * .07;
        if (!DX || f !== 0) [-.07, -.015, .04].forEach((o, i) => box('binder' + ((i + Math.round(x * 3)) % 3 + 3) % 3, bxc + o, bxc + o + .045, ty, ty + .29 - i * .02, Math.min(zp, zq), Math.max(zp, zq)));
        if (STF) { sm(tel ? 'PHONE' : 'CUP', bxc, .743, z + dz * .15, (dz > 0 ? 0 : Math.PI) + (hsh(x, z, 6) - .5) * .3); sm('CLIP', x - dz * .47, .743, z + dz * .19, (dz > 0 ? 0 : Math.PI) + (hsh(x, z, 7) - .5) * .2); }
        else if (tel) { const pz = z + dz * .15; box('phone', bxc - .1, bxc + .1, ty, ty + .06, pz - .08, pz + .08); box('phone', bxc - .1, bxc + .1, ty + .06, ty + .09, pz - dz * .08, pz - dz * .03); box('rubber', bxc - .06, bxc + .06, ty + .061, ty + .063, pz - .02 + dz * .02, pz + .03 + dz * .02); }
        else { cyl('mug', bxc, ty, z + dz * .15, .04, .1, .04, 10); box('mug', bxc + sx * .04, bxc + sx * .055, ty + .025, ty + .075, z + dz * .15 - .006, z + dz * .15 + .006); }   // 머그 + 손잡이
        // 결재판 (남색 하드보드 + 끼운 공문 + 집게) · 탁상달력 2008년 10월 (삼각 받침, 의자 쪽을 본다)
        if (!STF) { const cx = sx > 0 ? x - .47 : x + .45, cz = z + dz * .17; box('binder0', cx - .11, cx + .11, ty, ty + .012, cz - .155, cz + .155); box('white', cx - .1, cx + .1, ty + .012, ty + .014, cz - .14, cz + .13); box('alu', cx - .05, cx + .05, ty + .012, ty + .024, cz - dz * .15 - .012, cz - dz * .15 + .012); }
        { const cx = STF ? x + dz * .25 : sx > 0 ? x + .25 : x + .47, cz = z - dz * .27, cg = new THREE.PlaneGeometry(.17, .14); cg.rotateX(-.32); if (dz < 0) cg.rotateY(Math.PI); cg.translate(cx, ty + .067, cz); G('deskCal', cg);
          const bg = new THREE.BoxGeometry(.17, .14, .004); bg.rotateX(.32); bg.translate(0, 0, 0); if (dz < 0) bg.rotateY(Math.PI); bg.translate(cx, ty + .067, cz - dz * .045); G('rubber', bg); } };
      mat.pod = mat.pod || M('pod', () => new THREE.MeshStandardMaterial({ color: 0x6f8a5a, roughness: .9 }));
      const cxL = x1 + 2.2, cxR = x2 - 2.6, zr1 = z1 + 2.6, zr2 = z1 + 6.4;
      pod(cxL, zr1); pod(cxL, zr2); pod(cxR, zr1); pod(cxR, zr2);
      // 가운데 회의 탁자 (긴 원목 · 의자 8)
      const mx = (cxL + cxR) / 2; sm('TABLE', mx, 0, (zr1 + zr2) / 2); old(() => { box('wood', mx - .55, mx + .55, y0 + .72, y0 + .77, zr1 - .6, zr2 + .6); [zr1 - .4, zr2 + .4].forEach(z => box('alu', mx - .05, mx + .05, y0, y0 + .72, z - .3, z + .3)); }); col.push({ x1: mx - .55, x2: mx + .55, z1: zr1 - .6, z2: zr2 + .6, y1: y0, y2: y0 + .77 });
      for (let k = 0; k < 4; k++) { const z = zr1 - .2 + k * (zr2 - zr1 + .4) / 3; oc(mx - .95, z, 'x+'); oc(mx + .95, z, 'x-'); }   // 양쪽 모두 탁자를 보고 앉는다 (예전: 여덟 개가 다 복도 쪽을 봤다)
      // 행정실 코너 (서쪽 창가): ㄱ자 관리자 책상 · 서가 · 금고
      old(() => { desk(x1 + 1.2, z2 - .85, 1.6, .8, .76, 'lockerM'); desk(x1 + .55, z2 - 1.85, .7, 1.2, .76, 'lockerM'); }); sm('MDESK', x1 + 1.2, 0, z2 - .85, Math.PI); oc(x1 + 1.3, z2 - 1.55, -1);
      old(() => cabinet(x1 + .05, x1 + .5, z1 + .9, z1 + 3.6, 1.9, 'lockerM', true)); for (let k = 0; k < 3; k++) sm('CABG', x1 + .24, 0, z1 + 1.35 + k * .9, Math.PI / 2); sm('BOXES', x1 + .25, 1.9, z1 + 2.3, Math.PI / 2); mdl('drawer_cabinet', x1 + .32, y0, z2 - 3.6, Math.PI / 2); col.push({ x1: x1 + .05, x2: x1 + .6, z1: z2 - 4.2, z2: z2 - 3.0, y1: y0, y2: y0 + 1.9 });
      // 금고 자리: 서쪽 칸막이벽(교실 쪽 통벽)에 등을 대고 동쪽(사무실 안)을 본다 — 캐비닛 벽과 서랍장 사이 빈 벽, 앞은 두 칸막이 묶음 사이 통로라 문이 활짝 열리고 앞에서 바로 손이 닿는다
      //   (이야기 금고 = world.js buildSafe 를 rebuildGame 이 이 자리로 옮긴다. 예전엔 빈자리 무작위 → 서가에 끼고 의자가 앞을 막았다 · 장식용 두 번째 금고 모델은 뺐다)
      { const sz = z1 + 4.65, bx = x1 + .36; props.push({ kind: 'safeSpot', label: '교무실 금고 자리', x: bx, z: sz, y: y0, floor: f }); col.push({ x1: x1 + .02, x2: bx + .38, z1: sz - .37, z2: sz + .37, y1: y0, y2: y0 + .95 }); }
      // 탕비 코너 (동쪽 · 현관 칸막이 옆): 싱크 하부장 · 정수기 · 냉장고 · 복사기
      sm('SINK', x2 - .29, 0, z1 + 1.8, -Math.PI / 2); old(() => { cabinetD(x2 - .6, x2 - .05, z1 + .9, z1 + 2.7, y0, .86, 'white', 'x-'); box('rubber', x2 - .62, x2 - .04, y0 + .86, y0 + .89, z1 + .88, z1 + 2.72); sinkPedX(x2 - .35, z1 + 1.6, y0, x2 - .02); });   // 동쪽 벽 (예전: x 좌표를 벽 z 로 넘겨 도기 판 · 충돌이 복도를 가로질렀다)
      sm('FRIDGE', x2 - .345, 0, z1 + 3.3, -Math.PI / 2); old(() => fridgeX(x2 - .1, x2 - .7, z1 + 3.0, z1 + 3.6, y0));   // 냉장고 (2도어)
      mdl('sf_water_cooler', x2 - .32, y0, z1 + 4.05, -Math.PI / 2); col.push({ x1: x2 - .6, x2: x2 - .05, z1: z1 + 3.8, z2: z1 + 4.3, y1: y0, y2: y0 + 1.32 });   // 실사 생수통 정수기
      sm('COPIER', x2 - .56, 0, z2 - 1.25, -Math.PI / 2);   // 조작판이 방 쪽(서쪽)을 본다 — 예전엔 옆 캐비닛을 마주 봐 앞에 설 수 없었다
      old(() => { copier(x2 - 1.0, x2 - .2, z2 - 1.6, z2 - .9, y0); cabinet(x2 - .5, x2 - .05, z2 - 4.2, z2 - 1.8, 1.9, 'lockerM'); }); for (let k = 0; k < 3; k++) sm('CABS', x2 - .235, 0, z2 - 3.8 + k * .8, -Math.PI / 2); sm('BOXES', x2 - .25, 1.9, z2 - 3.75, -Math.PI / 2); sm('BOXES', x2 - .25, 1.9, z2 - 2.3, -Math.PI / 2 + .05);
      mdl('wall_clock', x1 + .004, y0 + 2.6, zm, Math.PI / 2); mdl('potted_plant_04', x2 - .4, y0, z2 - .4, 0, { s: 2.2 }); mdl('potted_plant_04', x1 + 2.0, y0, z1 + .5, 0, { s: 2.2 });
      corkBoardZ(x1 + .02, 1, z1 + 4.0, z2 - 4.35, y0 + 1.3, y0 + 2.2); artAvoid.push({ x: x1, z: z2 - 3.6, y: y0 + 1.5, r: .8 }, { x: x1, z: z1 + 4.8, y: y0 + 1.75, r: .85 });   // 서쪽 벽 게시판 — 서랍 선반 앞에서 끝난다 (예전엔 선반이 오른쪽 반을 가렸고 그 뒤에 액자까지 걸렸다)
      if (!opt.noClues && !s_staff++) { { const yn = y0 + (STF ? .764 : .74); clueNote('n3', cxL - .62, yn, zr1 - .37, f, .3); clueNote('n22', cxR + .62, yn, zr2 - .37, f, -.2); }   /* 자판 위에 얹힌 쪽지 (예전엔 자판 밑에 반쯤 묻혔다) */ clueTape('ts_vice', mx, y0 + .77, zm, f); clueNote('n21', x1 + 1.2, y0 + .76, z2 - .85, f, .1); }
      props.push({ kind: 'search', label: '교무실 서류함 뒤지기', x: x2 - .9, y: y0 + 1, z: z2 - 3.0, floor: f });
      props.push({ kind: 'search', label: '행정실 장부 확인', x: x1 + 1.9, y: y0 + 1, z: z2 - 1.6, floor: f });
      props.push({ kind: 'ganxSpot', label: '교무실 숙직 서류함 자리', x: x1 + 2.7, z: z2 - .55, y: y0, floor: f });   // 북쪽 창 아래 · 행정실 책상 동쪽 빈 바닥 (rebuildGame 이 잠긴 숙직 서류함을 이 자리로)
    } else if (type === 'meeting') {   // 교사회의실 (참고 배치도 · 3D 평면도 · 가구 규격도): 다크 우드 바닥 · 모듈 회의 테이블 ㅁ자 (1600×800) + 회의 의자 10 · 연단 · 스크린 · 화이트보드 · 빔 프로젝터 · 복합기 코너 · 창가 하부장 · 유리 수납장 · 자료장 · 교훈 패널 · 게시판 · 옷걸이
      darkMats(); const { plane, ctex } = artHelpers();
      box('dkwood', x1, x2, y0 + .02, y0 + .03, z1, z2);
      box('dkpanel', x1 + .005, x1 + .02, y0, y0 + .12, z1 + .1, z2 - .1); box('dkpanel', x2 - .02, x2 - .005, y0, y0 + .12, z1 + .1, z2 - .1);   // 걸레받이
      // 회의 의자 (W620 D620 H980): 5발 받침 · 가죽 좌판 · 등받이 · 크롬 팔걸이 — face: 앉아서 바라보는 방향 (+x · -x · +z · -z)
      const mchair = (cx, cz, face) => { seat(cx, y0 + .52, cz, FACE_YAW[face], 'chair'); const ax = face[0] === 'x', s2 = face[1] === '+' ? 1 : -1;
        for (let k = 0; k < 5; k++) { const a = k * 1.2566 + .3, gg = new THREE.BoxGeometry(.3, .03, .04); gg.translate(.15, 0, 0); gg.rotateY(a); gg.translate(cx, y0 + .07, cz); G('alu', gg); } cyl('alu', cx, y0 + .07, cz, .025, .36);
        box('leather', cx - .25, cx + .25, y0 + .43, y0 + .52, cz - .25, cz + .25);
        if (ax) { const bx = cx - s2 * .25; box('leather', Math.min(bx, bx - s2 * .07), Math.max(bx, bx - s2 * .07), y0 + .45, y0 + .98, cz - .23, cz + .23); [cz - .29, cz + .25].forEach(z => { box('alu', cx - .2, cx + .2, y0 + .66, y0 + .69, z, z + .04); box('alu', cx - .02, cx + .02, y0 + .47, y0 + .66, z, z + .04); box('alu', cx - .02, cx + .02, y0 + .47, y0 + .5, Math.min(z, cz - .25), Math.max(z + .04, cz + .25)); }); }
        else { const bz = cz - s2 * .25; box('leather', cx - .23, cx + .23, y0 + .45, y0 + .98, Math.min(bz, bz - s2 * .07), Math.max(bz, bz - s2 * .07)); [cx - .29, cx + .25].forEach(x => { box('alu', x, x + .04, y0 + .66, y0 + .69, cz - .2, cz + .2); box('alu', x, x + .04, y0 + .47, y0 + .66, cz - .02, cz + .02); box('alu', Math.min(x, cx - .25), Math.max(x + .04, cx + .25), y0 + .47, y0 + .5, cz - .02, cz + .02); }); } };
      // 회의 테이블: 모듈 1600×800 × 6 을 긴 변(남북)으로 두 줄 · 가운데 어두운 홈 (전선 · 화분) · 크롬 다리 — ㅁ자
      const tz1 = z1 + 2.3, tz2 = tz1 + 4.8, tx1 = xm - 1.2, tx2 = xm + 1.2, TH = .75;
      [[tx1, tx1 + .8], [tx2 - .8, tx2]].forEach(([a, b]) => { box('dkwood', a, b, y0 + TH - .04, y0 + TH, tz1, tz2); for (let k = 0; k <= 3; k++) { const z = tz1 + k * 1.6; [a + .05, b - .05].forEach(x => box('alu', x - .03, x + .03, y0, y0 + TH - .04, Math.min(Math.max(z, tz1 + .05), tz2 - .05) - .03, Math.min(Math.max(z, tz1 + .05), tz2 - .05) + .03)); } for (let k = 0; k < 3; k++) box('rubber', (a + b) / 2 - .1, (a + b) / 2 + .1, y0 + TH, y0 + TH + .005, tz1 + .8 + k * 1.6 - .04, tz1 + .8 + k * 1.6 + .04); });   // 테이블 매립 콘센트
      box('dkwood', tx1 + .8, tx2 - .8, y0 + TH - .04, y0 + TH, tz1, tz1 + .8); box('dkwood', tx1 + .8, tx2 - .8, y0 + TH - .04, y0 + TH, tz2 - .8, tz2);   // ㅁ자 양 끝
      box('rubber', tx1 + .7, tx2 - .7, y0 + TH - .07, y0 + TH - .04, tz1 + .7, tz2 - .7);   // 가운데 빈 홈 (어두운 바닥판)
      mdl('potted_plant_04', xm, y0 + TH - .04, tz1 + 1.8, 0, { s: 1.4 }); mdl('potted_plant_04', xm, y0 + TH - .04, tz2 - 1.8, 0, { s: 1.4 });   // 홈 바닥판 윗면 (TH - .1 이면 6cm 박혔다)
      col.push({ x1: tx1, x2: tx2, z1: tz1, z2: tz2, y1: y0, y2: y0 + TH });
      for (let k = 0; k < 4; k++) { const z = tz1 + .6 + k * 1.2; mchair(tx1 - .55, z, 'x+'); mchair(tx2 + .55, z, 'x-'); deco09(4 + (k & 1), tx1 + .3, y0 + TH + .004, z, .21, .3, 'x-', true); deco09(k % 3 ? 4 : 7, tx2 - .3, y0 + TH + .004, z, .21, .3, 'x+', true); }
      mchair(xm, tz1 - .55, 'z+'); mchair(xm, tz2 + .55, 'z-');
      // ── 동쪽 벽: 연단 (복도 쪽 구석) · 스크린 · 화이트보드 · 교명 · 시계 · 빔 프로젝터 · 복합기 코너 (창 쪽 구석) ──
      { const px = x2 - .7, pz = z1 + 1.5; box('dkwood', px - .27, px + .27, y0, y0 + .08, pz - .35, pz + .35); box('dkwood', px - .22, px + .22, y0 + .08, y0 + 1.05, pz - .3, pz + .3, { solid: true }); box('dkwood', px - .3, px + .3, y0 + 1.05, y0 + 1.15, pz - .38, pz + .38);
        const lg = ctex(128, 128, (g, w, h) => { g.fillStyle = '#4a2c18'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8a040'; g.beginPath(); g.arc(64, 64, 44, 0, 7); g.fill(); g.fillStyle = '#1a2a50'; g.beginPath(); g.arc(64, 64, 36, 0, 7); g.fill(); g.fillStyle = '#e8d8a0'; g.font = 'bold 44px serif'; g.textAlign = 'center'; g.fillText('서', 64, 80); }); plane(lg, .28, .28, px - .225, y0 + .7, pz, -Math.PI / 2); }
      { const sz = z1 + 3.9; box('rubber', x2 - .14, x2 - .04, y0 + 2.62, y0 + 2.72, sz - 1.2, sz + 1.2); box('white', x2 - .06, x2 - .05, y0 + 1.25, y0 + 2.62, sz - 1.1, sz + 1.1); box('rubber', x2 - .07, x2 - .04, y0 + 1.22, y0 + 1.26, sz - 1.12, sz + 1.12); }   // 전동 스크린 (2200×1400)
      { const wz = z1 + 6.6; box('alu', x2 - .06, x2 - .01, y0 + .95, y0 + 2.19, wz - 1.24, wz + 1.24); const wb = ctex(512, 256, (g, w, h) => { g.fillStyle = '#f6f6f2'; g.fillRect(0, 0, w, h); g.fillStyle = '#1c2a6a'; g.font = '26px sans-serif'; ['< 회의 안건 >', '1. 2학기 평가 계획', '2. 생활지도 협의', '3. 진로진학 운영 방안', '4. 기타 안건'].forEach((t, k) => g.fillText(t, 30, 44 + k * 42)); g.fillStyle = '#c03030'; g.fillText('2008. 10. 13 (월)', 300, 230); });
        plane(wb, 2.36, 1.16, x2 - .065, y0 + 1.57, wz, -Math.PI / 2); box('alu', x2 - .14, x2 - .06, y0 + .93, y0 + .96, wz - 1.1, wz + 1.1); }   // 화이트보드 (2400×1200) · 분필 받침
      { const sg = ctex(512, 160, (g, w, h) => { g.fillStyle = '#ece4d0'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a2a50'; g.beginPath(); g.arc(70, 80, 56, 0, 7); g.fill(); g.fillStyle = '#e8d8a0'; g.font = 'bold 60px serif'; g.textAlign = 'center'; g.fillText('서', 70, 102); g.fillStyle = '#1a2a50'; g.textAlign = 'left'; g.font = 'bold 50px sans-serif'; g.fillText('서린고등학교', 150, 70); g.fillText('교사회의실', 150, 132); }); plane(sg, 1.6, .5, x2 - .03, y0 + 2.75, z1 + 1.5, -Math.PI / 2); }
      mdl('wall_clock', x2 - .004, y0 + 2.75, z1 + 5.4, -Math.PI / 2);
      box('white', xm - .2, xm + .2, y0 + S.CEIL - .32, y0 + S.CEIL - .18, z1 + 3.75, z1 + 4.05); cyl('alu', xm, y0 + S.CEIL - .18, z1 + 3.9, .02, .18); cyl('rubber', xm + .21, y0 + S.CEIL - .25, z1 + 3.9, .04, .02);   // 천장 빔 프로젝터
      cabinetD(x2 - .55, x2 - .05, z2 - 1.95, z2 - .75, y0, .8, 'dkwood', 'x-'); copier(x2 - .52, x2 - .1, z2 - 1.85, z2 - 1.25, y0 + .8); box('rubber', x2 - .5, x2 - .12, y0 + .8, y0 + 1.1, z2 - 1.15, z2 - .8, { solid: true });   // 복합기 받침장 (1200×500×800) + 복합기 · 문서함
      mdl('potted_plant_04', x2 - .45, y0, z2 - .45, 0, { s: 3.2 }); mdl('potted_plant_04', x2 - .45, y0, z1 + 2.4, 0, { s: 3.0 });
      // ── 창가 하부장 (4200×450×800): 스탠드 · 상장 액자 · 책 · 화분 ──
      cabinetD(xm - 2.1, xm + 2.1, z2 - .68, z2 - .23, y0, .8, 'dkwood', 'z-'); box('dkwood', xm - 2.12, xm + 2.12, y0 + .8, y0 + .83, z2 - .7, z2 - .21);
      cyl('gold', xm - 1.8, y0 + .83, z2 - .45, .06, .02); cyl('gold', xm - 1.8, y0 + .85, z2 - .45, .01, .26); cyl('white', xm - 1.8, y0 + 1.08, z2 - .45, .14, .14, .09, 14);
      for (let k = 0; k < 3; k++) { const x = xm - 1.1 + k * .4; box('dkwood', x - .14, x + .14, y0 + .83, y0 + 1.06, z2 - .4, z2 - .37); box('gold', x - .12, x + .12, y0 + .85, y0 + 1.04, z2 - .403, z2 - .4); deco09([3, 0, 1][k], x, y0 + .945, z2 - .405, .22, .18, 'z-'); box('dkwood', x - .02, x + .02, y0 + .83, y0 + 1.0, z2 - .37, z2 - .27); }
      for (let b = 0; b < 10; b++) book(['red', 'lockerM', 'white', 'cork'], b % 4, xm + .4 + b * .06, xm + .45 + b * .06, y0 + .83, y0 + 1.1 - (b % 3) * .03, z2 - .55, z2 - .33);
      mdl('potted_plant_04', xm + 1.6, y0 + .83, z2 - .45, 0, { s: 1.3 });
      // ── 서쪽 벽: 유리 수납장 (3600×450×2100) · 자료장 (1800) · 옷걸이 ──
      { const sx = x1 + .05, sx2 = x1 + .5; cabinetD(sx, sx2, z1 + 2.6, z1 + 6.2, y0, .85, 'dkwood', 'x+'); box('dkwood', sx, sx2 - .05, y0 + .85, y0 + 2.1, z1 + 2.6, z1 + 6.2, { solid: true }); box('glass', sx2 - .05, sx2 - .04, y0 + .9, y0 + 2.05, z1 + 2.65, z1 + 6.15);
        for (let k = 1; k < 6; k++) box('dkwood', sx2 - .06, sx2 - .02, y0 + .85, y0 + 2.1, z1 + 2.6 + k * .6 - .015, z1 + 2.6 + k * .6 + .015);
        for (let j = 0; j < 3; j++) { const y = y0 + .9 + j * .4; box('dkwood', sx + .03, sx2 - .06, y, y + .02, z1 + 2.65, z1 + 6.15); for (let b = 0; b < 30; b++) if ((b * 7 + j) % 5) book(['white', 'lockerM', 'cork', 'red'], (b + j) % 4, sx + .1, sx2 - .1, y + .02, y + .3 - (b % 3) * .03, z1 + 2.7 + b * .115, z1 + 2.79 + b * .115); } }
      { const sx = x1 + .05, sx2 = x1 + .5, a = z1 + 6.5, b = a + 1.8; cabinetD(sx, sx2, a, b, y0, .85, 'dkwood', 'x+'); box('dkwood', sx, sx2 - .05, y0 + .85, y0 + 2.1, a, b, { solid: true });
        for (let j = 0; j < 3; j++) { const y = y0 + .9 + j * .4; box('dkwood', sx + .03, sx2 - .03, y, y + .02, a + .05, b - .05); for (let k = 0; k < 3; k++) { const z = a + .3 + k * .6; if ((j + k) % 3 === 1) { cyl('gold', sx + .25, y + .02, z, .05, .05, .07); cyl('gold', sx + .25, y + .07, z, .015, .1); cyl('gold', sx + .25, y + .17, z, .07, .09, .04, 12); } else for (let q = 0; q < 6; q++) book(['white', 'cork', 'lockerM'], q % 3, sx + .1, sx2 - .1, y + .02, y + .32, z - .2 + q * .07, z - .15 + q * .07); } } }   // 자료장 (트로피 · 서류철)
      { const cx = x1 + .5, cz = z2 - .75; cyl('dkwood', cx, y0, cz, .22, .04, .25, 10); cyl('dkwood', cx, y0 + .04, cz, .025, 1.76); for (let k = 0; k < 6; k++) { const a = k * 1.047; box('dkwood', cx + Math.cos(a) * .12 - .015, cx + Math.cos(a) * .12 + .015, y0 + 1.66, y0 + 1.72, cz + Math.sin(a) * .12 - .015, cz + Math.sin(a) * .12 + .015); } box('leather', cx + .02, cx + .2, y0 + .8, y0 + 1.66, cz - .18, cz + .18); col.push({ x1: cx - .25, x2: cx + .25, z1: cz - .25, z2: cz + .25, y1: y0, y2: y0 + 1.8 }); }   // 옷걸이 (500×500×1800)
      mdl('potted_plant_04', x1 + .5, y0, z1 + 1.9, 0, { s: 3.0 });
      // ── 복도 쪽 벽: 교훈 패널 · 게시판 (문과 문 사이) ──
      { const mt = ctex(384, 384, (g, w, h) => { g.fillStyle = '#f2ead8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#4a2c18'; g.lineWidth = 16; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#1a1410'; g.font = 'bold 50px serif'; g.textAlign = 'center'; ['바른 인성', '깊은 배움', '더 큰 세상으로'].forEach((t, k) => g.fillText(t, w / 2, 120 + k * 90)); });
        plane(mt, .85, .85, x1 + 2.8, y0 + 1.2, z1 + .02, 0); }   // 복도 채광창 유리 아래로
      { const bb = ctex(512, 320, (g, w, h) => { g.fillStyle = '#b08a5a'; g.fillRect(0, 0, w, h); for (let k = 0; k < 7; k++) { g.fillStyle = k % 2 ? '#f4f0e4' : '#e8f0f4'; const x = 20 + (k % 4) * 122, y = 20 + (k / 4 | 0) * 150; g.fillRect(x, y, 100, 130); g.fillStyle = '#c03030'; g.beginPath(); g.arc(x + 50, y + 6, 5, 0, 7); g.fill(); g.fillStyle = '#556'; for (let l = 0; l < 6; l++) g.fillRect(x + 10, y + 22 + l * 16, 80, 3); } g.strokeStyle = '#6a4a2a'; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14); });
        plane(bb, 1.8, .85, xm + .9, y0 + 1.2, z1 + .02, 0); }
      props.push({ kind: 'search', label: '교사회의실 유리 수납장 살펴보기', x: x1 + .95, y: y0 + 1.2, z: z1 + 4.4, floor: f });
      props.push({ kind: 'search', label: '회의 안건 화이트보드 읽기', x: x2 - .8, y: y0 + 1.5, z: z1 + 6.6, floor: f });
    } else if (type === 'career') {   // 진로상담실: 상담 원탁 · 진학 자료 책장 2 · 대학 안내 게시판 · 상담 책상
      rm('CTBL', xm, y0, zm); if (!RM3) box('lockerM', xm - .6, xm + .6, y0 + .7, y0 + .74, zm - .6, zm + .6); col.push({ x1: xm - .6, x2: xm + .6, z1: zm - .6, z2: zm + .6, y1: y0, y2: y0 + .74 });
      [[-1, 0], [1, 0], [0, 1]].forEach(([a, b]) => chairAt(xm + a * .95, zm + b * .95, FACE_IN(a, b)));
      [zm - 1.8, zm + 1.8].forEach(z => { mdl('wooden_bookshelf_worn', x2 - .32, y0, z, -Math.PI / 2); books(x2 - .58, z, y0, -1); col.push({ x1: x2 - .62, x2: x2 - .02, z1: z - .72, z2: z + .72, y1: y0, y2: y0 + 2.1 }); });
      muteR(() => { desk(x1 + 1.6, z2 - 1.3, 1.4, .7); }); rm('WDESK', x1 + 1.6, y0, z2 - 1.3, 0, { v: [.875, .74 / .75, 1] }); chairAt(x1 + 1.6, z2 - .7); corkBoardZ(x1 + .02, 1, z1 + 1.2, z2 - 2.2, y0 + 1.2, y0 + 2.2);
      mdl('potted_plant_04', x1 + .45, y0, z1 + .6, 0, { s: 2.2 });   // 앞문 옆 (x1 + .5 이면 문 통로에 3cm)
      props.push({ kind: 'search', label: '진학 자료 책장 살펴보기', x: x2 - .9, y: y0 + 1.2, z: zm, floor: f });
    } else if (type === 'storage') {   // 창고: 철제 선반 줄 · 상자 더미 · 접이식 의자 · 낡은 책걸상 — 선반은 앵글 기둥 + 판 (예전: 속이 꽉 찬 녹슨 상자에 상자가 묻혔다)
      for (let i = 0; i < 3; i++) { const x = x1 + 1.6 + i * 2.4; rmRow('RACK', 'z', x, z1 + 1.2, z2 - 1.6, y0, HP, 1); if (!RM3) for (let z = z1 + 1.2; z <= z2 - 1.6 + .01; z += (z2 - 2.8 - z1) / 5) [-1, 1].forEach(sx => box('steelG', x + sx * .3 - .02, x + sx * .3 + .02, y0, y0 + 2.0, z - .02, z + .02)); col.push({ x1: x - .32, x2: x + .32, z1: z1 + 1.2, z2: z2 - 1.6, y1: y0, y2: y0 + 2.0 }); for (let j = 0; j < 4; j++) { const yy = y0 + .2 + j * .48; if (!RM3) box('alu', x - .32, x + .32, yy, yy + .03, z1 + 1.2, z2 - 1.6); for (let k = 0; k < 5; k++) if ((i + j + k) % 3) [0, .42].forEach(d => mdl('cardboard_box_01', x, yy + .033, z1 + 1.62 + k * 1.1 + d, ((i * 7 + j * 3 + k) % 5 - 2) * .06, { s: .78 })); } }   // 실사 골판지 상자 (예전: 코르크색 상자)
      for (let k = 0; k < 5; k++) mdl('cardboard_box_01', x2 - 1.25 + (k % 2) * .45 + (k > 3 ? .22 : 0), y0 + .007 + (k >> 1) * .335, z2 - 1.05, [.05, -.12, .2, -.04, .35][k], { s: 1 }); col.push({ x1: x2 - 1.5, x2: x2 - .55, z1: z2 - 1.35, z2: z2 - .75, y1: y0, y2: y0 + 1.0 });   // 실사 상자 더미
      props.push({ kind: 'search', label: '창고 상자 뒤지기', x: x2 - 1.2, y: y0 + .8, z: z2 - 1.6, floor: f });
    } else if (type === 'counsel') {   // 상담실: 원탁 · 의자 4 · 책장 · 칸막이
      rm('CTBL', xm, y0, zm); if (!RM3) box('lockerM', xm - .6, xm + .6, y0 + .7, y0 + .74, zm - .6, zm + .6); col.push({ x1: xm - .6, x2: xm + .6, z1: zm - .6, z2: zm + .6, y1: y0, y2: y0 + .74 });
      [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([a, b]) => chairAt(xm + a * .95, zm + b * .95, FACE_IN(a, b)));
      mdl('wooden_bookshelf_worn', x2 - .32, y0, zm, -Math.PI / 2); books(x2 - .58, zm, y0, -1); col.push({ x1: x2 - .62, x2: x2 - .02, z1: zm - .72, z2: zm + .72, y1: y0, y2: y0 + 2.1 });
      mdl('potted_plant_04', x1 + .5, y0, z2 - .5, 0, { s: 2.4 });
    } else if (type === 'bcast') {   // 18m 방송실 (두 칸): 서쪽 주조정실(MCR) | 방음 유리 칸막이 · 방음문 | 동쪽 TV · 라디오 스튜디오 — 2008년 고교 방송실 실사 배치
      {
      const X1 = x1, X2 = x1 + 17.8, XP = X1 + 9;
      UVM.carpet = .5; UVM.foam = .6; UVM.fabric = 1.2; UVM.carpetS = .5;
      const tile = (bg, ln) => canvasTex(128, 128, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); for (let i = 0; i < 1800; i++) { const v = Math.random() * 30 - 15; g.fillStyle = `rgba(${128 + v},${128 + v},${140 + v},.08)`; g.fillRect(Math.random() * w, Math.random() * h, 1, 1); } g.strokeStyle = ln; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2); });
      // 실사 재질 (Poly Haven CC0): 카펫 타일 · 흡음 패브릭 · 벨벳 암막 · 인조가죽 의자 · 장비랙 철판
      UVM.carpet = UVM.carpetS = 1.5; UVM.fabric = 1.0; UVM.bcCurtain = 1.4; UVM.leather = .6; UVM.rack = .8;
      mat.carpet = M('carpet', () => pbr('bc_carpet', { color: 0x9aa4b8, rough: 1 }));
      mat.carpetS = M('carpetS', () => pbr('bc_carpet', { color: 0x6a6c74, rough: 1 }));
      mat.bcCurtain = M('bcCurtain', () => pbr('bc_curtain', { color: 0x4a2a30, rough: 1 }));
      mat.leather = M('leather', () => pbr('bc_leather', { color: 0x3a3c40, rough: .7, nScale: .6 }));
      mat.rack = M('rack', () => pbr('bc_metal', { color: 0x40444a, rough: .6, metal: .6 }));
      mat.foam = M('foam', () => new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (g, w, h) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const gr = g.createLinearGradient(x * 32, y * 32, x * 32 + 32, y * 32 + 32); const d = (x + y) % 2; gr.addColorStop(0, d ? '#3c3f46' : '#2a2c31'); gr.addColorStop(1, d ? '#1e2024' : '#45484f'); g.fillStyle = gr; g.fillRect(x * 32, y * 32, 32, 32); } }), roughness: 1 }));
      mat.fabric = M('fabric', () => pbr('bc_fabric', { color: 0x8a96a8, rough: 1 }));
      mat.ledG = M('ledG', () => new THREE.MeshStandardMaterial({ color: 0x40ff60, emissive: 0x30e050, emissiveIntensity: 1.2 }));
      mat.ledR = M('ledR', () => new THREE.MeshStandardMaterial({ color: 0xff4030, emissive: 0xff2010, emissiveIntensity: 1.2 }));
      mat.mon = M('mon', () => new THREE.MeshStandardMaterial({ color: 0x1a2a3a, emissive: 0x284a6a, emissiveIntensity: .45, roughness: .2 }));
      const sign = (text, w, h, x, y, z, ry, bg = '#3a0806', fg = '#ff5040', glow = true) => { const c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 * h / w); const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.fillStyle = fg; g.font = `bold ${Math.round(c.height * .55)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, c.width / 2, c.height / 2 + 2);
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glow ? new THREE.MeshBasicMaterial({ map: t }) : new THREE.MeshStandardMaterial({ map: t, roughness: .6 })); m.position.set(x, y, z); m.rotation.y = ry; root.add(m); return m; };
      const chairX = (x, z, dir) => { seat(x, y0 + .5, z, dir * Math.PI / 2, 'chair'); box('leather', x - .23, x + .23, y0 + .42, y0 + .5, z - .23, z + .23); box('leather', x + dir * .2 - .025, x + dir * .2 + .025, y0 + .5, y0 + .98, z - .21, z + .21); cyl('alu', x, y0 + .08, z, .025, .34);
        for (let k = 0; k < 5; k++) { const a = k * 1.2566, g = new THREE.BoxGeometry(.3, .03, .04); g.translate(.15, 0, 0); g.rotateY(a); g.translate(x, y0 + .08, z); G('rubber', g); } };
      // ── 바닥 · 벽 마감: 카펫 타일 (주조정실 청회색 · 스튜디오 진회색), 주조정실 벽 허리 아래 패브릭 흡음 패널
      box('carpet', X1, XP - .07, y0 + .02, y0 + .03, z1, z2); box('carpetS', XP + .07, X2, y0 + .02, y0 + .03, z1, z2);
      box('fabric', X1 + .01, X1 + .04, y0 + .1, y0 + 1.0, z1 + .2, z2 - .2); box('fabric', X1 + 1.8, XP - .1, y0 + .1, y0 + 1.0, z1 + .01, z1 + .04);
      // ── 주조정실(MCR) ──
      // 서쪽 벽 모니터 월: 랙 프레임 + 9분할 CRT + 프로그램/프리뷰 대형 모니터
      box('rack', X1 + .02, X1 + .38, y0 + .75, y0 + 2.5, z1 + 1.2, z1 + 6.6, { solid: true });
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const zc = z1 + 1.45 + i * 1.28; box('crt', X1 + .38, X1 + .42, y0 + 1.6 + j * .45, y0 + 2.0 + j * .45, zc, zc + 1.1); box('mon', X1 + .42, X1 + .43, y0 + 1.64 + j * .45, y0 + 1.96 + j * .45, zc + .05, zc + 1.05); }
      box('crt', X1 + .38, X1 + .44, y0 + .85, y0 + 1.5, z1 + 1.6, z1 + 3.6); box('mon', X1 + .44, X1 + .45, y0 + .9, y0 + 1.45, z1 + 1.7, z1 + 3.5);
      box('crt', X1 + .38, X1 + .44, y0 + .85, y0 + 1.5, z1 + 4.2, z1 + 6.2); box('mon', X1 + .44, X1 + .45, y0 + .9, y0 + 1.45, z1 + 4.3, z1 + 6.1);
      sign('PGM', .5, .14, X1 + .46, y0 + 1.52, z1 + 2.6, Math.PI / 2, '#300', '#f44'); sign('PVW', .5, .14, X1 + .46, y0 + 1.52, z1 + 5.2, Math.PI / 2, '#030', '#4f6');
      // 메인 콘솔: 하부장 + 경사 믹서 (페이더 32 · 노브 줄 · VU 미터 브리지) + 근접 모니터 스피커
      cabinetD(XP - 1.95, XP - 1.0, z1 + 1.4, z1 + 6.4, y0, .78, 'steelG', 'x-');   // 콘솔: 유리벽을 마주 보게 (운영자는 서쪽에 앉아 스튜디오를 본다)
      { const g = new THREE.BoxGeometry(1.0, .06, 5.0); g.rotateZ(.16); g.translate(XP - 1.47, y0 + .84, z1 + 3.9); G('rubber', g); }
      for (let k = 0; k < 32; k++) { const fz = z1 + 1.6 + k * .145; box('alu', XP - 1.82, XP - 1.55, y0 + .8, y0 + .82, fz - .01, fz + .01); box('white', XP - 1.64 - (k * 37 % 7) * .03, XP - 1.6 - (k * 37 % 7) * .03, y0 + .82, y0 + .85, fz - .02, fz + .02);
        for (let j = 0; j < 3; j++) cyl(j ? 'rubber' : 'red', XP - 1.12 - j * .12, y0 + .9 - j * .02, fz, .014, .03); }
      box('rubber', XP - 1.08, XP - .98, y0 + .92, y0 + 1.22, z1 + 1.5, z1 + 6.3); for (let k = 0; k < 16; k++) { const lz = z1 + 1.7 + k * .29; box(k % 5 === 4 ? 'ledR' : 'ledG', XP - 1.09, XP - 1.08, y0 + .97, y0 + .97 + .05 + (k * 13 % 5) * .03, lz - .04, lz + .04); }
      [z1 + 1.2, z1 + 6.6].forEach(z => { box('rubber', XP - 1.4, XP - 1.05, y0 + .8, y0 + 1.3, z - .17, z + .17); cyl('rubber', XP - 1.41, y0 + .95, z, .07, .02); });
      chairX(XP - 2.5, z1 + 3.0, -1); chairX(XP - 2.5, z1 + 4.8, -1);
      sign('송출 콘솔 · MASTER', .9, .16, XP - 1.96, y0 + .6, z1 + 3.9, -Math.PI / 2, '#20262c', '#d8e0e8', false);
      // 19인치 장비랙 4대 (복도 쪽 벽): VTR 데크 · 비디오 스위처 · 패치베이 · 전관방송 앰프 — 깜빡이는 LED
      for (let k = 0; k < 4; k++) { const rx = X1 + 2.3 + k * .78; cabinet(rx, rx + .66, z1 + .05, z1 + .75, 2.0, 'rack');
        for (let j = 0; j < 7; j++) { const yy = y0 + .25 + j * .24; box(j % 3 === 0 ? 'alu' : 'screen', rx + .05, rx + .61, yy, yy + .18, z1 + .75, z1 + .77); box(j % 2 ? 'ledG' : 'ledR', rx + .5, rx + .54, yy + .07, yy + .11, z1 + .77, z1 + .78); if (j % 3 === 1) box('rubber', rx + .1, rx + .4, yy + .05, yy + .1, z1 + .77, z1 + .79); } }
      sign('VTR · SWITCHER · PATCH · AMP', 3.0, .16, X1 + 3.85, y0 + 2.18, z1 + .78, 0, '#20262c', '#d8e0e8', false);
      // 전관방송 선택 패널 (서쪽 벽 남쪽): 학급별 스피커 셀렉터 단추 격자
      box('steelG', X1 + .02, X1 + .3, y0 + .95, y0 + 1.95, z1 + 7.1, z1 + 8.5, { solid: true });
      for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) box(j === 0 ? 'ledG' : 'white', X1 + .3, X1 + .32, y0 + 1.05 + j * .17, y0 + 1.15 + j * .17, z1 + 7.2 + i * .21, z1 + 7.33 + i * .21);
      sign('전관방송 선택', 1.2, .16, X1 + .33, y0 + 2.05, z1 + 7.8, Math.PI / 2, '#20262c', '#e8e0c8', false);
      // CCTV 녹화기 받침 + 모니터 (남서 구석)
      box('lockerM', X1 + .3, X1 + 1.3, y0, y0 + .72, z1 + 8.7, z2 - .3, { solid: true }); box('crt', X1 + .45, X1 + .95, y0 + .72, y0 + 1.12, z1 + 8.9, z1 + 9.4); box('mon', X1 + .95, X1 + .96, y0 + .76, y0 + 1.08, z1 + 8.95, z1 + 9.35); box('rubber', X1 + .4, X1 + 1.2, y0 + .72, y0 + .8, z1 + 9.45, z2 - .35);
      // 영상 편집석 (남쪽 창가): NLE PC 2대 · 키보드 · 조그 셔틀 · 의자
      desk(X1 + 3.6, z2 - .75, 3.0, .8, .74); [X1 + 2.9, X1 + 4.3].forEach(mx => { box('crt', mx - .25, mx + .25, y0 + .79, y0 + 1.2, z2 - .95, z2 - .55); box('mon', mx - .2, mx + .2, y0 + .84, y0 + 1.16, z2 - .96, z2 - .95); box('crt', mx - .22, mx + .22, y0 + .74, y0 + .76, z2 - 1.12, z2 - 1.0); });
      cyl('rubber', X1 + 3.6, y0 + .74, z2 - 1.05, .06, .03); chairAt(X1 + 3.6, z2 - 1.5, -1);
      era08Bcast(X1, z2, y0);   // 2008 추가: 디지털 믹서 · LCD · DVD/VHS 콤보 카트
      // 방송 시간표 게시판 · 벽시계
      box('cork', X1 + .02, X1 + .06, y0 + 1.35, y0 + 2.15, z1 + 8.65, z2 - .25); sign('방송 편성표 2008.10', .7, .5, X1 + .07, y0 + 1.75, (z1 + 8.65 + z2 - .25) / 2, Math.PI / 2, '#f0ece0', '#203040', false);   // 창을 가리지 않게 서쪽 벽 CCTV 받침 위
      // ── 방음 유리 칸막이 · 방음문 (가운데) · ON AIR 등 ──
      // 유리벽: 허리벽(0.8m) 위로 천장 밑(2.45m)까지 이중 투명 유리 · 멀리온 — 조정실에서 녹음실이 훤히 보인다. 장비실 구간(남쪽 2.8m)만 막힌 벽
      { const ZQ = z2 - 2.8, seg = [[z1 + 1.35, ZQ]];   // 문은 북쪽 끝(장비실 반대편) — 콘솔 뒤로 비집고 들어가던 가운데 문을 옮겼다
        box('wall', XP - .1, XP + .1, y0, y0 + S.CEIL, z1, z1 + .35, { solid: true });
        seg.forEach(([a, b]) => { box('wall', XP - .1, XP + .1, y0, y0 + .8, a, b); box('wall', XP - .1, XP + .1, y0 + 2.45, y0 + S.CEIL, a, b); col.push({ x1: XP - .1, x2: XP + .1, z1: a, z2: b, y1: y0, y2: y0 + S.CEIL });
          box('glass', XP - .03, XP - .02, y0 + .8, y0 + 2.45, a + .05, b - .05); box('glass', XP + .02, XP + .03, y0 + .8, y0 + 2.45, a + .05, b - .05);
          box('alu', XP - .1, XP + .1, y0 + .78, y0 + .82, a, b); box('alu', XP - .1, XP + .1, y0 + 2.43, y0 + 2.47, a, b);
          for (let z = a + 1.2; z < b - .3; z += 1.2) box('alu', XP - .06, XP + .06, y0 + .8, y0 + 2.45, z - .03, z + .03); });
        box('wall', XP - .1, XP + .1, y0, y0 + S.CEIL, ZQ, z2, { solid: true }); }
      box('wall', XP - .1, XP + .1, y0 + 2.15, y0 + S.CEIL, z1 + .35, z1 + 1.35);
      box('steelG', XP - .12, XP + .12, y0, y0 + 2.15, z1 + .3, z1 + .37); box('steelG', XP - .12, XP + .12, y0, y0 + 2.15, z1 + 1.33, z1 + 1.4); box('steelG', XP - .12, XP + .12, y0 + 2.1, y0 + 2.18, z1 + .3, z1 + 1.4);   // 문틀
      box('alu', XP - .14, XP + .14, y0, y0 + .015, z1 + .37, z1 + 1.33);   // 알루미늄 문턱 (문짝은 game.js — 두꺼운 방음문 · 원형 창)
      sign('ON AIR', .6, .2, XP - .11, y0 + 2.4, z1 + .85, -Math.PI / 2); sign('ON AIR', .6, .2, XP + .11, y0 + 2.4, z1 + .85, Math.PI / 2);
      // ── 스튜디오 ──
      // 흡음 폼: 동쪽 벽(배경막 남쪽) · 복도 쪽 벽 위쪽, 남쪽 창은 두꺼운 암막 커튼
      box('foam', X2 - .08, X2 - .02, y0 + .3, y0 + 2.6, z1 + 5.3, z2 - .3); box('foam', XP + 1.8, X1 + 15.9, y0 + 1.4, y0 + 2.6, z1 + .01, z1 + .07);
      for (let k = 0; k < 7; k++) box('bcCurtain', XP + .4 + k * 1.2, XP + 1.6 + k * 1.2, y0 + .5, y0 + 2.55, z2 - .1, z2 - .04);
      // 뉴스 배경막 (동쪽 벽) + 앵커 데스크 · 의자 2 · 데스크 마이크
      { const c = document.createElement('canvas'); c.width = 1024; c.height = 400; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 1024, 400); gr.addColorStop(0, '#0c2a5a'); gr.addColorStop(1, '#1c5a9a'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 400);
        g.strokeStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(780, 200, 40 + i * 30, 0, 7); g.stroke(); } g.fillStyle = '#f0f4fa'; g.font = 'bold 86px sans-serif'; g.textAlign = 'left'; g.fillText('SRBS 서린방송', 70, 180); g.font = '40px sans-serif'; g.fillText('서린고등학교 방송부 · Since 1987', 74, 250);
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 1.6), new THREE.MeshStandardMaterial({ map: t, roughness: .55 })); m.position.set(X2 - .04, y0 + 1.75, z1 + 3.1); m.rotation.y = -Math.PI / 2; root.add(m); }
      box('lockerM', X1 + 15.2, X1 + 15.9, y0, y0 + .76, z1 + 1.7, z1 + 4.5, { solid: true }); box('fabric', X1 + 15.18, X1 + 15.2, y0 + .1, y0 + .7, z1 + 1.8, z1 + 4.4); box('wood', X1 + 15.1, X1 + 16.0, y0 + .76, y0 + .8, z1 + 1.6, z1 + 4.6);
      sign('서린방송', .9, .22, X1 + 15.17, y0 + .45, z1 + 3.1, -Math.PI / 2, '#0c2a5a', '#f0f4fa', false);
      chairX(X1 + 16.5, z1 + 2.5, 1); chairX(X1 + 16.5, z1 + 3.8, 1);
      [z1 + 2.5, z1 + 3.8].forEach(z => { cyl('alu', X1 + 15.4, y0 + .8, z, .01, .25); box('rubber', X1 + 15.37, X1 + 15.43, y0 + 1.03, y0 + 1.12, z - .03, z + .03); });
      // ENG 카메라 2대 (삼각대) — 앵커석을 향해
      [z1 + 2.4, z1 + 4.0].forEach(z => { const cx = X1 + 12.2; [[-.35, -.2], [.25, -.3], [.1, .38]].forEach(([dx, dz]) => { const g = new THREE.CylinderGeometry(.015, .02, 1.3, 6); g.rotateZ(dx * .5); g.rotateX(dz * .5); g.translate(cx + dx * .5, y0 + .62, z + dz * .5); G('rubber', g); });
        box('rubber', cx - .25, cx + .3, y0 + 1.2, y0 + 1.5, z - .12, z + .12); cyl('rubber', cx + .38, y0 + 1.35 - .1, z, .07, .2); box('screen', cx - .3, cx - .26, y0 + 1.25, y0 + 1.45, z - .1, z + .1); box('ledR', cx + .1, cx + .14, y0 + 1.5, y0 + 1.53, z - .02, z + .02);
        col.push({ x1: cx - .45, x2: cx + .45, z1: z - .45, z2: z + .45, y1: y0, y2: y0 + 1.6 }); });
      // 조명 그리드 (천장 파이프 2줄) + 프레넬 조명 4개
      [z1 + 1.9, z1 + 4.4].forEach(z => { box('alu', XP + .6, X2 - .4, y0 + S.CEIL - .2, y0 + S.CEIL - .15, z - .025, z + .025); [X1 + 13.2, X1 + 14.8].forEach(x => { box('alu', x - .01, x + .01, y0 + S.CEIL - .45, y0 + S.CEIL - .17, z - .01, z + .01); const g = new THREE.CylinderGeometry(.11, .14, .3, 12); g.rotateZ(-1.0); g.translate(x, y0 + S.CEIL - .55, z); G('rubber', g); }); });
      // 라디오 토크 원탁 (남쪽): 마이크 붐 3 · 헤드폰 · 의자
      const tx = X1 + 12.3, tz = z1 + 7.3; cyl('wood', tx, y0 + .72, tz, .85, .05, .85, 24); cyl('alu', tx, y0, tz, .06, .72); col.push({ x1: tx - .85, x2: tx + .85, z1: tz - .85, z2: tz + .85, y1: y0, y2: y0 + .77 });
      [[0, -1], [1, 0], [-1, 0]].forEach(([a, b2]) => { chairAt(tx + a * 1.2, tz + b2 * 1.2, FACE_IN(a, b2)); cyl('alu', tx + a * .5, y0 + .77, tz + b2 * .5, .012, .35); box('rubber', tx + a * .5 - .04, tx + a * .5 + .04, y0 + 1.1, y0 + 1.24, tz + b2 * .5 - .04, tz + b2 * .5 + .04);
        const hp = new THREE.TorusGeometry(.08, .012, 6, 12, Math.PI); hp.translate(tx + a * .35, y0 + .78, tz + b2 * .35); G('rubber', hp); });
      // 마스터 테이프 보관장 (복도 쪽 벽, 유리문) · 스튜디오 소품장
      cabinet(XP + 1.3, XP + 5.4, z1 + .05, z1 + .55, 1.2, 'wood', true);   // 문 앞을 비워 둔다
      for (let k = 0; k < 33; k++) box(k % 3 ? 'screen' : 'rubber', XP + 1.4 + k * .12, XP + 1.48 + k * .12, y0 + .3, y0 + .5, z1 + .1, z1 + .5);
      cabinet(X2 - 1.6, X2 - .3, z1 + .05, z1 + .6, 1.6, 'steelG');
      if (!opt.noClues) { clueNote('n8', XP - 1.45, y0 + .9, z1 + 5.6, f, .1); clueTape('ts_mina', tx - .3, y0 + .78, tz, f); }
      props.push({ kind: 'search', label: '마스터 테이프 보관장 뒤지기', x: XP + 3.35, y: y0 + 1.0, z: z1 + .9, floor: f });
      props.push({ kind: 'search', label: '영상 편집석 서랍 열기', x: X1 + 3.6, y: y0 + .9, z: z2 - 1.25, floor: f });
      props.push({ kind: 'search', label: '스튜디오 소품장 열기', x: X2 - .95, y: y0 + 1.0, z: z1 + 1.0, floor: f });
      // ── 장비실 (조정실 남동쪽, 유리벽 뒤 3.2m × 2.8m): 칸막이벽 · 잠긴 방화 철문(문짝은 게임 쪽에서 · 열쇠로 연다) · 장비 선반 · 카세트 타이머 — 민아가 갇혀 있던 곳
      { const EX = XP - 3.2, EZ = z2 - 2.8, DX1 = XP - 2.9, DX2 = XP - 2.0;
        box('wall', EX - .06, EX + .06, y0, y0 + S.CEIL, EZ, z2, { solid: true });   // 서쪽 벽
        box('wall', EX, DX1, y0, y0 + S.CEIL, EZ - .06, EZ + .06, { solid: true }); box('wall', DX2, XP - .1, y0, y0 + S.CEIL, EZ - .06, EZ + .06, { solid: true }); box('wall', DX1, DX2, y0 + 2.1, y0 + S.CEIL, EZ - .06, EZ + .06);   // 북쪽 벽 + 문 위 상인방
        box('steelG', DX1 - .05, DX1, y0, y0 + 2.12, EZ - .08, EZ + .08); box('steelG', DX2, DX2 + .05, y0, y0 + 2.12, EZ - .08, EZ + .08); box('steelG', DX1 - .05, DX2 + .05, y0 + 2.08, y0 + 2.14, EZ - .08, EZ + .08);   // 문틀
        sign('장비실 · 관계자 외 출입금지', .9, .16, (DX1 + DX2) / 2, y0 + 2.32, EZ - .075, Math.PI, '#20242a', '#e8e8e8', false);
        // 서쪽 벽 스틸 선반 (4단): 카세트 데크 · 예약 타이머 · 테이프 상자 · 케이블 뭉치
        box('steelG', EX + .08, EX + .5, y0, y0 + 2.0, EZ + .3, z2 - .2, { solid: true });
        [.35, .8, 1.25, 1.7].forEach(h => box('alu', EX + .07, EX + .52, y0 + h - .02, y0 + h, EZ + .28, z2 - .18));
        box('rack', EX + .12, EX + .45, y0 + .82, y0 + .95, EZ + .5, EZ + .95); box('ledR', EX + .46, EX + .47, y0 + .9, y0 + .92, EZ + .88, EZ + .91);   // 카세트 데크 (빨간 대기등)
        box('white', EX + .15, EX + .4, y0 + .82, y0 + .98, EZ + 1.1, EZ + 1.32); cyl('rubber', EX + .41, y0 + .9, EZ + 1.21, .06, .015, .06, 16);   // 기계식 예약 타이머
        for (let k = 0; k < 6; k++) box(k % 2 ? 'screen' : 'rubber', EX + .12, EX + .42, y0 + 1.27, y0 + 1.47, EZ + .4 + k * .3, EZ + .62 + k * .3);   // 테이프 상자
        for (let k = 0; k < 3; k++) cyl('rubber', EX + .3, y0 + .37, EZ + .7 + k * .45, .14, .1, .14, 14);   // 케이블 뭉치
        box('rack', XP - .75, XP - .15, y0, y0 + 1.6, z2 - 1.0, z2 - .3, { solid: true }); for (let k = 0; k < 5; k++) box('ledG', XP - .77, XP - .75, y0 + .3 + k * .25, y0 + .32 + k * .25, z2 - .9, z2 - .85);   // 앰프 랙 (축전지 배선)
        props.push({ kind: 'search', label: '장비실 선반 뒤지기', x: EX + .9, y: y0 + 1.0, z: EZ + 1.4, floor: f }); }
      }
    } else if (type === 'broadcast') {   // 방송실: 주조정 콘솔 · 녹음 부스 유리벽 · 장비랙
      cabinetD(x1 + 2.1, x1 + 4.4, z1 + 2.2, z1 + 3.0, y0, .78, 'steelG', 'z+');   // 콘솔 하부장
      { const g = new THREE.BoxGeometry(2.3, .06, .8); g.rotateX(.18); g.translate(x1 + 3.25, y0 + .84, z1 + 2.6); G('rubber', g);   // 경사 믹서 상판
        for (let k = 0; k < 16; k++) { const fx = x1 + 2.25 + k * .13; box('alu', fx - .012, fx + .012, y0 + .87, y0 + .9, z1 + 2.62, z1 + 2.8); box('white', fx - .02, fx + .02, y0 + .89, y0 + .92, z1 + 2.66 + (k * 37 % 9) * .012, z1 + 2.68 + (k * 37 % 9) * .012); cyl('red', fx, y0 + .87, z1 + 2.45, .012, .03); cyl('white', fx, y0 + .86, z1 + 2.33, .012, .03); } }
      for (let k = 0; k < 3; k++) box('rubber', x1 + 2.3 + k * .7, x1 + 2.8 + k * .7, y0 + .95, y0 + 1.35, z1 + 2.9, z1 + 2.95);
      box('wall', x1 + 4.6, x1 + 4.75, y0, y0 + S.CEIL, z1, z2 - 2.4, { solid: true }); box('glass', x1 + 4.6, x1 + 4.75, y0 + .9, y0 + 2.1, z1 + 1, z2 - 3);
      for (let k = 0; k < 3; k++) cabinet(x2 - .7, x2 - .1, z1 + .4 + k * .7, z1 + 1 + k * .7, 2.0, 'rubber');
      chairAt(x1 + 3.2, z1 + 3.6);
      if (!opt.noClues) { clueNote('n8', x1 + 2.8, y0 + .96, z1 + 2.35, f, .1); clueTape('ts_mina', x1 + 3.9, y0 + .96, z1 + 2.3, f); }
      props.push({ kind: 'console', label: '방송 송출 콘솔', x: x1 + 3.2, y: y0 + 1, z: z1 + 2.6, floor: f });
    } else if (type === 'science') {   // 과학실 (참고 평면도 · 가구 규격도, 8.8 × 9.9m): 실험대 6 (1800×1200×850, 검정 상판 · 원목 하부장 · 개수대 · 가스꼭지) 2줄 × 3열 · 스툴 24 · 교사 실험대 (2400×900) · 칠판 · 시약장 (유리문 900×450×2000) · 싱크 실험대 · 안전 샤워대 · 인체 골격 모형 · 지구본 · 주기율표
      darkMats();
      const LX = [x1 + 3.7, x1 + 6.4], LZ = [zm - 2.6, zm, zm + 2.6];
      LX.forEach(x => LZ.forEach(z => {
        rm('LABT', x, y0, z, 0); col.push({ x1: x - .89, x2: x + .89, z1: z - .59, z2: z + .59, y1: y0 + .79, y2: y0 + .86 }); muteR(() => { cabinetD(x - .9, x + .9, z - .6, z + .6, y0, .82, 'wood', 'z+'); box('rubber', x - .92, x + .92, y0 + .82, y0 + .86, z - .62, z + .62);
        box('alu', x - .2, x + .2, y0 + .861, y0 + .865, z - .18, z + .18); box('rubber', x - .17, x + .17, y0 + .862, y0 + .866, z - .15, z + .15);   // 개수대
        cyl('alu', x, y0 + .86, z, .015, .38); box('alu', x - .01, x + .01, y0 + 1.22, y0 + 1.25, z - .18, z + .01);   // 거위목 수전
        [-.6, .6].forEach(d => { cyl('red', x + d, y0 + .86, z - .45, .015, .06); cyl('red', x + d, y0 + .86, z + .45, .015, .06); }); });   // 가스꼭지
        for (const s of [-1, 1]) [-.5, .5].forEach(d => stool(x + d, z + s * .9, .6));
        if (!LITE) { const h = k => hsh(x, z, k), yt = y0 + .866;   // 실험대 생활감: 비커 꽂이(나무 받침 · 시험관 6) · 갈색 시약병 · 가스꼭지 주황 고무호스 · 실험 노트 · 보안경 · 개수대 배수 마개
          { const rx = x + (h(1) < .5 ? -.55 : .55), rz = z + (h(2) - .5) * .3; clBox(.3, .015, .1, 0x8a6a3a, rx, yt, rz); clBox(.3, .015, .1, 0x8a6a3a, rx, yt + .09, rz); clBox(.015, .1, .1, 0x8a6a3a, rx - .145, yt, rz); clBox(.015, .1, .1, 0x8a6a3a, rx + .145, yt, rz);
            for (let k = 0; k < 6; k++) if (h(10 + k) < .75) cl(new THREE.CylinderGeometry(.011, .011, .15, 6), h(20 + k) < .3 ? 0xc8e0c0 : 0xe4eef0, rx - .12 + k * .048, yt + .075, rz); }
          for (let k = 0; k < 1 + (h(3) * 3 | 0); k++) { const bx = x + .25 + k * .09, bz = z - .38 + h(30 + k) * .1; cl(new THREE.CylinderGeometry(.035, .035, .12, 10), 0x5a3a1a, bx, yt + .06, bz); cl(new THREE.CylinderGeometry(.018, .022, .03, 8), 0x1a1a1a, bx, yt + .135, bz); }
          for (const sz of [-1, 1]) if (h(40 + sz) < .5) { const g = new THREE.TorusGeometry(.12, .008, 5, 10, Math.PI); g.rotateY(sz * .4); cl(g, 0xd86a2a, x + (h(42) < .5 ? -.6 : .6), yt + .02, z + sz * .35); }
          if (h(5) < .55) clBox(.18, .012, .25, shade(BOOK[(h(6) * 8) | 0], .9), x - .1 + (h(7) - .5) * .3, yt, z + (h(8) < .5 ? -.32 : .32), (h(9) - .5) * .6);
          if (h(50) < .35) { clBox(.15, .05, .06, 0x2a2a2e, x + .05, yt, z + .3, h(51)); clBox(.13, .035, .005, 0xa8c8d0, x + .05, yt + .01, z + .27, h(51)); }
          if (!RM3) cl(new THREE.CylinderGeometry(.025, .025, .012, 8), 0x1a1a1a, x + .05, yt + .001, z + .05); }
      }));
      // 실험 기구 · 현미경 · 분광기 (실험대 위)
      cyl('glass', LX[0] - .5, y0 + .86, LZ[0] + .2, .05, .18, .03); cyl('glass', LX[0] - .35, y0 + .86, LZ[0] + .25, .03, .2); box('rubber', LX[1] + .4, LX[1] + .55, y0 + .86, y0 + .9, LZ[1] - .3, LZ[1] - .1); cyl('rubber', LX[1] + .48, y0 + .9, LZ[1] - .2, .025, .28);
      { const sx = LX[1] - .4, sz = LZ[2] + .3, yt = y0 + .86;   // 분광기: 받침판 · 기둥 · 시준관 + 망원경 두 팔 (예전엔 실험대 위에 흰 상자 40 × 30 × 30cm 하나 — 깨진 모델처럼 보였다)
        box('rubber', sx - .14, sx + .14, yt, yt + .015, sz - .1, sz + .1); box('alu', sx - .02, sx + .02, yt + .015, yt + .12, sz - .02, sz + .02); cyl('rubber', sx, yt + .12, sz, .045, .012, .045, 14);
        [[0, .16], [.9, .15]].forEach(([a, L]) => { const g = new THREE.CylinderGeometry(.016, .018, L, 10); g.rotateZ(Math.PI / 2); g.translate(L / 2 + .03, 0, 0); g.rotateY(a); g.translate(sx, yt + .15, sz); G('alu', g); }); }
      cyl('alu', LX[0] + .5, y0 + .86, LZ[2] - .3, .04, .2);
      // 교사 실험대 (2400×900×900) + 칠판 (3600×1200) + 주기율표 · 게시물
      { const tx = x1 + 1.5; rm('LABD', tx, y0, zm, HP); col.push({ x1: tx - .44, x2: tx + .44, z1: zm - 1.19, z2: zm + 1.19, y1: y0 + .83, y2: y0 + .9 }); rm('LCD', tx + .02, y0 + .9, zm - .62, -HP, { s: .85 }); muteR(() => { cabinetD(tx - .45, tx + .45, zm - 1.2, zm + 1.2, y0, .86, 'white', 'x+'); box('rubber', tx - .47, tx + .47, y0 + .86, y0 + .9, zm - 1.22, zm + 1.22); box('alu', tx - .15, tx + .15, y0 + .901, y0 + .905, zm + .5, zm + .9); cyl('alu', tx - .3, y0 + .9, zm + .7, .015, .35);
        retroPC(tx + .05, y0 + .9, zm - .62, 'x-', { tower: null, kb: false, scale: .85 }); }); chairX(tx - .7, zm - .3, 1); }
      boardX('board', zm); box('white', x1 + .02, x1 + .03, y0 + 1.25, y0 + 2.05, zm + 2.1, zm + 3.3); box('red', x1 + .03, x1 + .035, y0 + 1.3, y0 + 1.5, zm + 2.2, zm + 3.2); box('white', x1 + .02, x1 + .03, y0 + 1.2, y0 + 2.0, zm - 3.0, zm - 2.2);   // 주기율표 · 안전 수칙
      mdl('wall_clock', x1 + .004, y0 + 2.6, zm + 1.5, Math.PI / 2);
      // 인체 골격 모형 (스탠드) · 지구본 — 칠판 옆
      { const sx = x1 + .5, sz = zm - 2.1; rm('SKEL', sx, y0, sz, HP); muteR(() => { cyl('alu', sx, y0, sz, .2, .03); cyl('alu', sx, y0, sz, .015, 1.75); const g = new THREE.SphereGeometry(.1, 12, 10); g.translate(sx, y0 + 1.62, sz); G('white', g); box('white', sx - .03, sx + .03, y0 + .95, y0 + 1.5, sz - .02, sz + .02); for (let k = 0; k < 6; k++) box('white', sx - .03, sx + .06, y0 + 1.2 + k * .05, y0 + 1.21 + k * .05, sz - .12, sz + .12); box('white', sx - .03, sx + .03, y0 + .1, y0 + .95, sz - .1, sz - .07); box('white', sx - .03, sx + .03, y0 + .1, y0 + .95, sz + .07, sz + .1); }); col.push({ x1: sx - .2, x2: sx + .2, z1: sz - .2, z2: sz + .2, y1: y0, y2: y0 + 1.8 }); }
      // 동쪽 벽: 시약장 (유리 상부 · 900 × 4) · 창가: 싱크 실험대 (1800×750 × 2) · 안전 샤워대 (700×700×2100)
      rmRow('GLR', 'z', x2 - .26, z1 + 2.0, z1 + 5.6, y0, -HP); muteR(() => { for (let k = 0; k < 4; k++) { const a = z1 + 2.0 + k * .9; cabinetD(x2 - .45, x2 - .05, a, a + .9, y0, 2.0, 'wood', 'x-', true); for (let j = 0; j < 3; j++) for (let q = 0; q < 4; q++) cyl(['glass', 'red', 'white'][(q + j + k) % 3], x2 - .25, y0 + 1.0 + j * .32, a + .15 + q * .2, .04, .16); } });
      [x1 + 2.0, x1 + 4.0].forEach(sa => rmRow(['SINKU', 'BASEU'], 'x', z2 - .36, sa, sa + 1.8, y0, Math.PI)); muteR(() => { [x1 + 2.0, x1 + 4.0].forEach(sa => { cabinetD(sa, sa + 1.8, z2 - .65, z2 - .05, y0, .82, 'white', 'z-'); box('rubber', sa - .02, sa + 1.82, y0 + .82, y0 + .86, z2 - .67, z2 - .05); box('alu', sa + .7, sa + 1.1, y0 + .861, y0 + .865, z2 - .5, z2 - .2); cyl('alu', sa + .9, y0 + .86, z2 - .15, .015, .35); }); });
      { const hx = x2 - .4, hz = z2 - .4; rm('SHWR', hx, y0, hz, Math.PI); muteR(() => { box('alu', hx - .35, hx + .35, y0, y0 + .03, hz - .35, hz + .35); cyl('exitG', hx + .25, y0, hz + .25, .03, 2.1); box('exitG', hx - .05, hx + .25, y0 + 2.05, y0 + 2.08, hz + .23, hz + .27); cyl('exitG', hx - .05, y0 + 1.95, hz + .25, .15, .1, .05); }); col.push({ x1: hx - .1, x2: hx + .35, z1: hz + .1, z2: hz + .35, y1: y0, y2: y0 + 2.1 }); }
      if (!opt.noClues && !opt.noSciLib && !s_sci++) { clueNote('n5', LX[0], y0 + .87, LZ[0] - .3, f, .2); clueNote('q7a', LX[0], y0 + .87, LZ[1] + .3, f, -.3); clueTape('ts_electric', LX[1], y0 + .87, LZ[0] + .3, f); }
      props.push({ kind: 'search', label: '과학실 약품장', x: x2 - .8, y: y0 + 1.2, z: z1 + 3.4, floor: f });
    } else if (type === 'music') {   // 음악실 (참고 배치도 · 가구 규격도, 8.8 × 9.9m): 2인 1조 책상 12조 24석 (오선 칠판 쪽을 본다) · 지휘자 단상 · 업라이트 피아노 · 오선 화이트보드 · 교사 책상 · 접이식 의자 적재대 · 우측 악기장 · 타악기 · 창가 수납장 · 스피커
      darkMats(); const { plane, ctex } = artHelpers();
      box('dkwood', x1, x2, y0 + .02, y0 + .03, z1, z2);
      // 학생 책상 (700×500×720) 2개 1조 + 학생 의자 (400×490×780) + 책상 위 악보대 — 서쪽(칠판)을 본다
      const sdesk = (cx, cz) => { if (RM3) { mdl('SchoolDesk_01', cx, y0, cz, DESK_RY); rm('MSTT', cx - .04, y0 + DESK_TOP, cz, HP); models.push({ name: 'SchoolChair_01', x: cx + .5 + hsh(cx, cz, 91) * .06, y: y0, z: cz, ry: CHAIR_RY + (hsh(cx, cz, 92) - .5) * .25, v: SCH_V }); return; }
        box('deskTop', cx - .25, cx + .25, y0 + .69, y0 + .72, cz - .35, cz + .35); box('steelG', cx - .22, cx + .22, y0 + .55, y0 + .6, cz - .32, cz + .32); [[-.22, -.32], [.22, -.32], [-.22, .32], [.22, .32]].forEach(([a, b]) => box('deskLeg', cx + a - .015, cx + a + .015, y0, y0 + .69, cz + b - .015, cz + b + .015));
        { const st = new THREE.BoxGeometry(.012, .26, .4); st.rotateZ(-.42); st.translate(cx - .1, y0 + .84, cz); G('rubber', st);   // 책상 위 접이식 악보대: 학생 쪽으로 기운 받침판 + 악보 + 아래 턱
          const sh = new THREE.BoxGeometry(.004, .22, .3); sh.rotateZ(-.42); sh.translate(cx - .09, y0 + .845, cz); G('white', sh); box('rubber', cx - .07, cx - .02, y0 + .72, y0 + .74, cz - .2, cz + .2); }
        const ch = cx + .55; box('wood', ch - .2, ch + .2, y0 + .43, y0 + .46, cz - .2, cz + .2); box('wood', ch + .17, ch + .2, y0 + .5, y0 + .78, cz - .19, cz + .19); [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]].forEach(([a, b]) => box('deskLeg', ch + a - .012, ch + a + .012, y0, y0 + (a > 0 ? .78 : .43), cz + b - .012, cz + b + .012)); };
      const RX = [x1 + 3.1, x1 + 4.45, x1 + 5.8, x1 + 7.15], GZ = [z1 + 2.45, z1 + 4.95, z1 + 7.45];
      RX.forEach(x => GZ.forEach(z => { sdesk(x, z - .35); sdesk(x, z + .35); col.push({ x1: x - .25, x2: x + .25, z1: z - .7, z2: z + .7, y1: y0, y2: y0 + (RM3 ? DESK_TOP : .72) }); }));
      // 서쪽 벽: 오선 화이트보드 (3600×1200) · 태극기 · 벽시계 · 교훈 액자 · 게시판 (1200×900) · 스피커
      { const wz = z1 + 5.2; box('alu', x1 + .01, x1 + .06, y0 + .95, y0 + 2.15, wz - 1.8, wz + 1.8); const wb = ctex(720, 240, (g, w, h) => { g.fillStyle = '#f8f8f4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#4a4a60'; g.lineWidth = 1.5; for (let st = 0; st < 3; st++) for (let l = 0; l < 5; l++) { const y = 30 + st * 72 + l * 9; g.beginPath(); g.moveTo(20, y); g.lineTo(w - 20, y); g.stroke(); } g.fillStyle = '#20204a'; g.font = '30px serif'; for (let n = 0; n < 26; n++) g.fillText('♪', 70 + n * 24, 52 + (n % 3) * 72 - (n * 7 % 5) * 4); });
        plane(wb, 3.56, 1.16, x1 + .065, y0 + 1.55, wz, Math.PI / 2); box('alu', x1 + .06, x1 + .14, y0 + .93, y0 + .96, wz - 1.6, wz + 1.6);
        const tg = ctex(150, 100, (g, w, h) => { g.fillStyle = '#fbfbf6'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8102e'; g.beginPath(); g.arc(75, 50, 22, Math.PI, 0); g.fill(); g.fillStyle = '#003478'; g.beginPath(); g.arc(75, 50, 22, 0, Math.PI); g.fill(); g.strokeStyle = '#3a2416'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); }); plane(tg, .55, .37, x1 + .03, y0 + 2.6, wz, Math.PI / 2);
        mdl('wall_clock', x1 + .004, y0 + 2.6, wz - 1.1, Math.PI / 2);
        const mt = (t, z) => { const tx = ctex(160, 100, (g, w, h) => { g.fillStyle = '#f2ead8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3a2416'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#1a1410'; g.font = 'bold 44px serif'; g.textAlign = 'center'; g.fillText(t, 80, 66); }); plane(tx, .55, .34, x1 + .03, y0 + 2.6, z, Math.PI / 2); }; mt('성실', wz + 1.2); mt('창의', wz - 2.0);
        corkBoardZ(x1 + .02, 1, z1 + 1.9, z1 + 3.1, y0 + 1.2, y0 + 2.1); corkBoardZ(x1 + .02, 1, wz + 1.95, wz + 2.6, y0 + 1.2, y0 + 2.1);
        [[x1 + .15, z2 - .25], [x2 - .15, z2 - .25]].forEach(([x, z]) => box('rubber', x - .12, x + .12, y0 + 2.35, y0 + 2.69, z - .1, z + .1)); }   // 벽걸이 스피커
      // 업라이트 피아노 (1500×620×1210) — 서쪽 벽 창가 쪽 · 지휘자 단상 (600×900) + 보면대
      upright(x1 + .4, z2 - 1.6, y0, 1);
      { const px = x1 + 1.9, pz = z1 + 5.2; box('rubber', px - .3, px + .3, y0, y0 + .15, pz - .45, pz + .45, { solid: true }); walk.push({ x1: px - .3, x2: px + .3, z1: pz - .45, z2: pz + .45, h: () => y0 + .15, f });
        muteR(() => { cyl('rubber', px, y0 + .15, pz, .02, .95); box('rubber', px - .02, px + .02, y0 + 1.05, y0 + 1.4, pz - .25, pz + .25); }); rm('MSTD', px + .12, y0 + .15, pz, -HP); }
      // 교사 책상 (1800×800×720) + 교사 의자 · 접이식 의자 적재대 (1200×700×1350)
      muteR(() => { desk(x1 + 1.1, z1 + 2.5, .8, 1.8, .72, 'deskTop'); }); rm('WDESK', x1 + 1.1, y0, z1 + 2.5, -HP, { v: [1.8 / 1.6, .72 / .75, .8 / .7] }); officeChair(x1 + .45, z1 + 2.5, y0, 'x+'); muteR(() => { box('screen', x1 + 1.0, x1 + 1.3, y0 + .72, y0 + .74, z1 + 2.0, z1 + 2.3); });
      { const rx = x1 + .45, rz = z1 + 1.15; rm('FCART', rx, y0, rz, HP); muteR(() => { box('alu', rx - .35, rx + .35, y0 + .05, y0 + .08, rz - .55, rz + .55); for (let k = 0; k < 10; k++) box('rubber', rx - .3, rx + .3, y0 + .1, y0 + 1.25, rz - .5 + k * .1, rz - .47 + k * .1); }); col.push({ x1: rx - .35, x2: rx + .35, z1: rz - .6, z2: rz + .6, y1: y0, y2: y0 + 1.35 }); }
      // 동쪽 벽: 우측 악기장 (900칸 × 6 · 2100) · 타악기 보관 (드럼 · 팀파니)
      rmRow('GLI', 'z', x2 - .275, z1 + 1.4, z1 + 6.8, y0, -HP, .9, 1.05); muteR(() => { for (let k = 0; k < 6; k++) { const a = z1 + 1.4 + k * .9; cabinetD(x2 - .5, x2 - .05, a, a + .9, y0, .9, 'wood', 'x-'); box('wood', x2 - .5, x2 - .05, y0 + .9, y0 + 2.1, a, a + .9, { solid: true }); box('glass', x2 - .51, x2 - .5, y0 + .95, y0 + 2.05, a + .05, a + .85);
        for (let j = 0; j < 2; j++) box(['rubber', 'lockerM', 'cork'][(k + j) % 3], x2 - .42, x2 - .12, y0 + 1.0 + j * .5, y0 + 1.4 + j * .5, a + .15, a + .75); } });
      rm('DRUMS', x2 - .4, y0, z2 - 1.22, -HP); muteR(() => { for (let k = 0; k < 3; k++) { const z = z2 - .6 - k * .62; cyl('white', x2 - .4, y0 + k * 0, z, .28, .4, .28, 16); cyl('rubber', x2 - .4, y0 + .4, z, .29, .03, .29, 16); }   // 타악기 (드럼)
      cyl('alu', x2 - .4, y0 + .4, z2 - .6, .3, .45, .3, 16); });
      // 창가 수납장 (7800×400×900): 악기 케이스 · 악보 · 서류함
      muteR(() => { cabinetD(x1 + .9, x2 - 1.0, z2 - .45, z2 - .05, y0, .9, 'wood', 'z-'); }); rmRow('LOWC', 'x', z2 - .255, x1 + .9, x2 - 1.0, y0, Math.PI);
      for (let k = 0; k < 12; k++) { const x = x1 + 1.2 + k * .58; if (k % 3 === 1) box('rubber', x - .12, x + .12, y0 + .9, y0 + 1.75, z2 - .35, z2 - .15); else for (let b = 0; b < 5; b++) book(['white', 'cork', 'lockerM'], b % 3, x - .2 + b * .08, x - .14 + b * .08, y0 + .9, y0 + 1.2, z2 - .38, z2 - .12); }
      mdl('potted_plant_04', x1 + .5, y0, z2 - .45, 0, { s: 3.0 });
      box('white', xm - .2, xm + .2, y0 + S.CEIL - .3, y0 + S.CEIL - .16, zm - .15, zm + .15); cyl('alu', xm, y0 + S.CEIL - .16, zm, .02, .16);   // 빔 프로젝터
      if (!opt.noClues) { clueNote('n18', x1 + 1.1, y0 + .74, z1 + 2.9, f, 0); clueTape('ts_music', x2 - .3, y0 + 2.1, z1 + 4.0, f); }
      props.push({ kind: 'piano', label: '음악실 피아노 건반 누르기', x: x1 + 1.0, y: y0 + 1, z: z2 - 1.6, floor: f });
    } else if (type === 'art') {   // 미술실 (참고 배치도 · 가구 규격도, 8.8 × 9.9m): 작업대 4조 (1800×1200) · 스툴 24 · 화이트보드 · 교사 책상 · 이젤 보관 · 미술 재료장 · 석고상 진열대 · 건조대 · 3구 개수대 · 접이식 의자 적재대
      darkMats(); const { plane, ctex } = artHelpers();
      box('dkwood', x1, x2, y0 + .02, y0 + .03, z1, z2);
      // 작업대 (1800×1200×750, 원목 상판 · 철제 프레임) 2×2 — 긴 변이 칠판과 수직, 스툴 (Ø330 · H450) 양옆 3개씩
      const TX = [xm - 1.5, xm + 1.5], TZ = [zm - 1.7, zm + 1.7];
      const paint = ctex(256, 384, (g, w, h) => { g.fillStyle = '#b08a5a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(90,60,30,${.15 + Math.random() * .2})`; g.beginPath(); g.moveTo(0, Math.random() * h); g.lineTo(w, Math.random() * h); g.stroke(); } const cs = ['#c8102e', '#1e5aa8', '#e8c020', '#2a8a3a', '#f0f0f0', '#7a3aa0']; for (let i = 0; i < 26; i++) { g.fillStyle = cs[i % cs.length]; g.globalAlpha = .55; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 2 + Math.random() * 7, 0, Math.PI * 2); g.fill(); } g.globalAlpha = 1; });
      TX.forEach((cx, i) => TZ.forEach((cz, j) => {
        rm('ARTT', cx, y0, cz, (i ^ j) ? Math.PI : 0); if (!RM3) { box('steelG', cx - .55, cx + .55, y0 + .66, y0 + .71, cz - .85, cz + .85); [[-.55, -.85], [.55, -.85], [-.55, .85], [.55, .85]].forEach(([a, b]) => box('steelG', cx + a - (a > 0 ? .04 : 0), cx + a + (a < 0 ? .04 : 0), y0, y0 + .71, cz + b - (b > 0 ? .04 : 0), cz + b + (b < 0 ? .04 : 0)));
        box('steelG', cx - .5, cx + .5, y0 + .12, y0 + .15, cz - .02, cz + .02);
        box('wood', cx - .6, cx + .6, y0 + .71, y0 + .75, cz - .9, cz + .9); const p = plane(paint, 1.2, 1.8, cx, y0 + .756, cz, 0); p.rotation.x = -Math.PI / 2; }
        col.push({ x1: cx - .6, x2: cx + .6, z1: cz - .9, z2: cz + .9, y1: y0, y2: y0 + .75 });
        for (const s of [-1, 1]) for (let k = -1; k <= 1; k++) { const sx = cx + s * .95, sz = cz + k * .58; if (RM3) { rm('STOOL', sx + (hsh(sx, sz, 234) - .5) * .08, y0, sz + (hsh(sx, sz, 235) - .5) * .08, hsh(sx, sz, 236) * 3); continue; } cyl('wood', sx, y0 + .42, sz, .165, .035, .165, 14); [[-.1, -.1], [.1, -.1], [-.1, .1], [.1, .1]].forEach(([a, b]) => box('deskLeg', sx + a - .012, sx + a + .012, y0, y0 + .42, sz + b - .012, sz + b + .012)); [-.1, .1].forEach(b => box('deskLeg', sx - .11, sx + .11, y0 + .15, y0 + .17, sz + b - .01, sz + b + .01)); }
        // 상판 소품: 연필꽂이 · 팔레트 · 스케치북 · 물통
        cyl('rubber', cx - .35, y0 + .75, cz - .55, .04, .11); for (let k = 0; k < 4; k++) box(['deskTop', 'cork', 'lockerM', 'white'][k], cx - .37 + k * .012, cx - .36 + k * .012, y0 + .8, y0 + .95, cz - .56, cz - .55);
        box('white', cx + .1, cx + .4, y0 + .75, y0 + .76, cz + .2, cz + .45); [[.15, .25, 'rubber'], [.3, .3, 'cork'], [.22, .4, 'lockerM']].forEach(([a, b, k]) => box(k, cx + a - .025, cx + a + .025, y0 + .76, y0 + .765, cz + b - .025, cz + b + .025));
        box((i + j) % 2 ? 'cork' : 'white', cx - .3, cx + .05, y0 + .75, y0 + .765, cz + .5, cz + .75); cyl('glass', cx + .35, y0 + .75, cz - .3, .05, .1);
      }));
      // 서쪽 벽: 화이트보드 (3600×1200, 그림) · 게시판 (1200×900) · 태극기 · 벽시계 (Ø300)
      { const wz = zm + .3; box('alu', x1 + .01, x1 + .06, y0 + .95, y0 + 2.15, wz - 1.8, wz + 1.8);
        const wb = ctex(720, 240, (g, w, h) => { g.fillStyle = '#f8f8f4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#333'; g.lineWidth = 3; g.beginPath(); g.ellipse(150, 120, 60, 80, 0, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(150, 40); g.lineTo(150, 200); g.moveTo(90, 120); g.lineTo(210, 120); g.stroke(); g.strokeStyle = '#1e5aa8'; g.beginPath(); g.moveTo(300, 190); g.lineTo(380, 60); g.lineTo(460, 190); g.closePath(); g.stroke(); g.strokeStyle = '#c8102e'; g.strokeRect(500, 70, 150, 110); g.fillStyle = '#222'; g.font = 'bold 26px sans-serif'; g.fillText('소묘 — 구도와 명암', 260, 34); g.font = '20px sans-serif'; g.fillText('빛 → 밝은 면 · 중간 · 어두운 면 · 그림자', 270, 225); });
        plane(wb, 3.56, 1.16, x1 + .065, y0 + 1.55, wz, Math.PI / 2); box('alu', x1 + .06, x1 + .14, y0 + .93, y0 + .96, wz - 1.6, wz + 1.6);
        const tg = ctex(150, 100, (g, w, h) => { g.fillStyle = '#fbfbf6'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8102e'; g.beginPath(); g.arc(75, 50, 22, Math.PI, 0); g.fill(); g.fillStyle = '#003478'; g.beginPath(); g.arc(75, 50, 22, 0, Math.PI); g.fill(); g.strokeStyle = '#3a2416'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); });
        plane(tg, .6, .4, x1 + .03, y0 + 2.5, wz, Math.PI / 2); mdl('wall_clock', x1 + .004, y0 + 2.6, wz + 1.2, Math.PI / 2);
        corkBoardZ(x1 + .02, 1, wz + 1.95, wz + 3.0, y0 + 1.2, y0 + 2.1); }
      // 교사 책상 (1400×700×740, 다크 그레이 + 원목 상판, 서랍 3) + 검정 사무용 의자 + 스탠드
      { const dx = x1 + 1.0, dz = z1 + 2.2; rm('WDESK', dx, y0, dz, -HP, { v: [.875, .74 / .75, 1] }); muteR(() => { box('rubber', dx - .35, dx + .35, y0, y0 + .7, dz - .7, dz - .28, { solid: true }); box('rubber', dx - .35, dx + .35, y0, y0 + .7, dz + .62, dz + .7, { solid: true }); box('wood', dx - .35, dx + .35, y0 + .7, y0 + .74, dz - .7, dz + .7);
        for (let k = 0; k < 3; k++) box('alu', dx + .35, dx + .36, y0 + .14 + k * .2, y0 + .16 + k * .2, dz - .55, dz - .43); });
        col.push({ x1: dx - .35, x2: dx + .35, z1: dz - .7, z2: dz + .7, y1: y0, y2: y0 + .74 }); officeChair(x1 + .35, dz, y0, 'x+');
        cyl('rubber', dx - .1, y0 + .74, dz + .45, .07, .02); box('rubber', dx - .11, dx - .09, y0 + .76, y0 + 1.1, dz + .44, dz + .46); box('rubber', dx - .11, dx + .1, y0 + 1.08, y0 + 1.12, dz + .4, dz + .5);
        box('white', dx - .15, dx + .1, y0 + .74, y0 + .76, dz - .3, dz); }
      // 서쪽 창가: 이젤 보관 (600×1600 × 5, 접어 세움) · 미술 재료장 (1200×400×1800, 상부 유리)
      [[z2 - .5, Math.PI / 2 - .25], [z2 - 1.0, Math.PI / 2 + .2]].forEach(([z, ry]) => mdl('h133/ART-001', x1 + .56, y0, z, ry, { s: .9 }));   // 실사 이젤 2 (예전: 납작한 판 5) — x1 + .4 일 때 비스듬히 돌린 다리가 서쪽 벽 속으로 10cm 박혀 있었다
      col.push({ x1: x1, x2: x1 + .9, z1: z2 - 1.25, z2: z2 - .1, y1: y0, y2: y0 + 1.6 });
      muteR(() => { cabinetD(x1 + .05, x1 + .45, z2 - 2.55, z2 - 1.35, y0, 1.8, 'wood', 'x+', true); }); rm('GLA', x1 + .26, y0, z2 - 1.95, HP, { v: [1.12, .95, 1] });
      // 창가: 낮은 오픈 선반 (4800×400×360) — 석고상 · 책 · 석고상 진열대 (1800×400×1000)
      { const sa = x1 + 1.0, sb = sa + 4.8; box('wood', sa, sb, y0, y0 + .36, z2 - .45, z2 - .05, { solid: true }); box('rubber', sa + .02, sb - .02, y0 + .04, y0 + .32, z2 - .44, z2 - .43);
        for (let k = 0; k < 8; k++) { const x = sa + .3 + k * .6; if (k % 2) for (let b = 0; b < 6; b++) book(['white', 'cork', 'lockerM'], b % 3, x - .2 + b * .065, x - .15 + b * .065, y0 + .36, y0 + .6, z2 - .38, z2 - .18); else mdl('h133/ART-004', x, y0 + .36 - .08 * .45, z2 - .25, Math.PI + (k - 3) * .15, { s: .45 }); }   // 실사 석고상 (예전: 원기둥 + 구)
        const da = sb + .2, db = da + 1.8; muteR(() => { box('wood', da, db, y0, y0 + 1.0, z2 - .45, z2 - .05, { solid: true }); box('glass', da + .02, db - .02, y0 + .1, y0 + .95, z2 - .46, z2 - .45); }); rmRow('LOWC', 'x', z2 - .255, da, db, y0, Math.PI, .9, 1 / .9);
        for (let k = 0; k < 3; k++) mdl('h133/ART-004', da + .3 + k * .6, y0 + 1.0 - .08 * .62, z2 - .25, Math.PI + (k - 1) * .3, { s: .62 }); }
      // 동쪽 창가: 건조대 (680×500×1500, 스틸) · 미술 재료장
      { const ra = x2 - .55, rz = z2 - .45; rm('DRYR', ra + .265, y0, rz); muteR(() => { [[-.0, -.34], [.5, -.34], [0, .34], [.5, .34]].forEach(([a, b]) => box('alu', ra + a, ra + a + .02, y0, y0 + 1.5, rz + b - .01, rz + b + .01)); for (let k = 0; k < 10; k++) { box('alu', ra, ra + .52, y0 + .1 + k * .14, y0 + .11 + k * .14, rz - .34, rz + .34); if (k % 3 === 1) box('white', ra + .03, ra + .5, y0 + .115 + k * .14, y0 + .12 + k * .14, rz - .3, rz + .3); } });
        col.push({ x1: ra, x2: x2, z1: rz - .36, z2: rz + .36, y1: y0, y2: y0 + 1.5 }); }
      muteR(() => { cabinetD(x2 - .45, x2 - .05, z2 - 2.1, z2 - 1.0, y0, 1.8, 'wood', 'x-', true); }); rm('GLA', x2 - .26, y0, z2 - 1.55, -HP, { v: [1.12, .95, 1] });
      // 동쪽 벽: 3구 개수대 (3600×600×850, 스테인리스 상판 · 회색 하부장 · 수전 3) + 게시판
      { const sa = zm - 2.2, sb = sa + 3.6; rmRow('SINKU', 'z', x2 - .325, sa, sb, y0, -HP, 1.2, 1, 1, .9); muteR(() => { cabinetD(x2 - .6, x2 - .05, sa, sb, y0, .82, 'lockerM', 'x-'); box('alu', x2 - .62, x2 - .03, y0 + .82, y0 + .85, sa, sb);
        for (let k = 0; k < 3; k++) { const z = sa + .6 + k * 1.2; box('rubber', x2 - .5, x2 - .15, y0 + .851, y0 + .855, z - .25, z + .25); cyl('alu', x2 - .1, y0 + .85, z, .02, .3); box('alu', x2 - .32, x2 - .1, y0 + 1.13, y0 + 1.16, z - .015, z + .015); } });
        box('porc', x2 - .02, x2, y0 + .85, y0 + 1.4, sa, sb); corkBoardZ(x2 - .02, -1, sa + .6, sa + 3.0, y0 + 1.6, y0 + 2.3); }
      // 접이식 의자 적재대 (900×600×1500) — 복도 쪽 동쪽
      { const rx = x2 - .35, rz = z1 + 2.3; rm('FCART', rx, y0, rz, HP, { v: [.9 / 1.14, 1, .95] }); muteR(() => { box('alu', rx - .3, rx + .3, y0 + .05, y0 + .08, rz - .45, rz + .45); for (let k = 0; k < 8; k++) box('rubber', rx - .27, rx + .27, y0 + .1, y0 + 1.2, rz - .4 + k * .1, rz - .37 + k * .1); }); col.push({ x1: rx - .3, x2: rx + .3, z1: rz - .45, z2: rz + .45, y1: y0, y2: y0 + 1.5 }); }
      if (!opt.noClues) clueTape('ts_art', TX[0], y0 + .76, TZ[0] - .3, f);
      props.push({ kind: 'search', label: '미술실 이젤 뒤 살펴보기', x: x1 + .9, y: y0 + 1, z: z2 - .8, floor: f });
    } else if (type === 'computer') {   // 컴퓨터실 (참고 평면도 · 가구 규격도, 8.8 × 9.9m): 1인 PC 책상 (1000×700×720) 4줄 × 4석 (2+2, 중앙 통로) · 17인치 4:3 모니터 · PC 본체 · 학생 의자 · 교사 책상 (1600×700) · 화이트보드 (3600×1200) · 스크린 · 프로젝터 · 게시판 · 벽시계 · 서가 · 화분 · 천장형 냉난방기
      darkMats();
      const row = [x1 + 2.5, x1 + 3.85, x1 + 5.2, x1 + 6.55], seat = [zm - 2.05, zm - 1.05, zm + 1.05, zm + 2.05];
      row.forEach((x, ri) => seat.forEach(z => {
        rm('PCD', x, y0, z, HP); rm('LCD', x - .1, y0 + .72, z - .02, HP); muteR(() => { box('wood', x - .35, x + .35, y0 + .68, y0 + .72, z - .5, z + .5); { const g = new THREE.CylinderGeometry(.02, .02, 1, 8); g.rotateX(Math.PI / 2); g.translate(x + .35, y0 + .7, z); G('rubber', g); }   // 상판 + 학생 쪽 둥근 PVC 모서리
        for (const sz of [-1, 1]) { const zz = z + sz * .47; for (const lx of [x - .31, x + .29]) box('deskLeg', lx - .018, lx + .018, y0, y0 + .68, zz - .018, zz + .018); box('deskLeg', x - .31, x + .29, y0 + .04, y0 + .07, zz - .012, zz + .012); box('deskLeg', x - .31, x + .29, y0 + .62, y0 + .66, zz - .015, zz + .015); }   // 철제 사각 파이프 다리 · 아래 · 위 가로대 (예전 통짜 검은 옆판)
        box('rubber', x - .35, x - .33, y0 + .3, y0 + .66, z - .45, z + .45); });   // 뒤 가림판 (낮게)
        if (!LITE && hsh(x, z, 5) < .35) { cl(new THREE.BoxGeometry(.16, .004, .16), 0x2a3a6a, x + .18, y0 + .722, z + .22); }   // 마우스패드 (몇 자리만)
        col.push({ x1: x - .35, x2: x + .35, z1: z - .5, z2: z + .5, y1: y0, y2: y0 + .72 });
        muteR(() => { retroPC(x - .1, y0 + .72, z - .02, 'x+', { tower: 'floor', lcd: true }); });   // 2008 교체: 검은 19" LCD (예전 베이지 CRT) + 책상 밑 미니타워 + 키보드 · 마우스 (화면은 학생 쪽 +x)
        chairX(x + .65, z, -1, true); }));
      // 교사 책상 (1600×700×750) + 의자 · 화이트보드 · 전동 스크린 · 천장 프로젝터
      { const tx = x1 + 1.2, tz = zm; rm('WDESK', tx, y0, tz, -HP); rm('LCD', tx + .08, y0 + .75, tz - .1, -HP); muteR(() => { box('dkwood', tx - .35, tx + .35, y0 + .71, y0 + .75, tz - .8, tz + .8); box('rubber', tx - .33, tx + .33, y0, y0 + .71, tz - .78, tz - .4, { solid: true }); box('rubber', tx - .33, tx + .33, y0, y0 + .71, tz + .4, tz + .78, { solid: true }); box('rubber', tx - .35, tx - .32, y0 + .2, y0 + .71, tz - .4, tz + .4); });
        col.push({ x1: tx - .35, x2: tx + .35, z1: tz - .8, z2: tz + .8, y1: y0, y2: y0 + .75 }); chairX(tx - .62, tz, 1);
        muteR(() => { box('rubber', tx - .1, tx - .05, y0 + .75, y0 + 1.1, tz - .2, tz + .2); box('screen', tx - .05, tx - .045, y0 + .78, y0 + 1.08, tz - .18, tz + .18); box('rubber', tx + .1, tx + .3, y0 + .75, y0 + 1.1, tz + .45, tz + .65); }); }
      boardX('white', zm); box('white', x1 + .25, x1 + .3, y0 + 1.1, y0 + 2.9, zm - 1.2, zm + 1.2); box('rubber', x1 + .2, x1 + .32, y0 + 2.9, y0 + 3.0, zm - 1.3, zm + 1.3);   // 스크린 (내려 둔 상태)
      box('white', x1 + 2.8, x1 + 3.16, y0 + S.CEIL - .32, y0 + S.CEIL - .2, zm - .15, zm + .15); cyl('alu', x1 + 2.98, y0 + S.CEIL - .2, zm, .02, .2);
      corkBoardZ(x1 + .02, 1, zm + 2.1, zm + 3.3, y0 + 1.2, y0 + 2.1); corkBoardZ(x1 + .02, 1, zm - 3.3, zm - 2.1, y0 + 1.2, y0 + 2.1); mdl('wall_clock', x1 + .004, y0 + 2.65, zm + 2.7, Math.PI / 2);
      // 동쪽 벽: 서가 · 수납장 (복도 문 동선 밖) · 화분 · 냉난방기
      muteR(() => { cabinetD(x2 - .45, x2 - .05, z2 - 3.0, z2 - 1.2, y0, 1.9, 'wood', 'x-', true); cabinetD(x2 - .45, x2 - .05, z1 + 2.0, z1 + 3.4, y0, .9, 'wood', 'x-'); }); rmRow(['BKS2', 'BKS1'], 'z', x2 - .23, z2 - 3.0, z2 - 1.2, y0, -HP, .9, .95, 1.25); rmRow('LOWC', 'z', x2 - .255, z1 + 2.0, z1 + 3.4, y0, -HP);
      [[x1 + .45, z2 - .45], [x2 - .45, z2 - .45], [x1 + .45, z1 + 1.9]].forEach(([x, z]) => mdl('potted_plant_04', x, y0, z, 0, { s: 3.0 }));
      { const ax = x1 + 5, az = zm; box('white', ax - .42, ax + .42, y0 + S.CEIL - .06, y0 + S.CEIL - .01, az - .42, az + .42); box('rubber', ax - .3, ax + .3, y0 + S.CEIL - .065, y0 + S.CEIL - .06, az - .3, az + .3); }
      props.push({ kind: 'search', label: '교사용 PC 켜 보기', x: x1 + 1.2, y: y0 + 1, z: zm, floor: f });
    } else if (type === 'study') {   // 자율학습실 (참고 자료 · 8.8 × 9.9m): 1인 칸막이 학습 책상 28석 (4열 × 7줄, 창 쪽을 본다) · 측면 통로 1.0 / 중앙 통로 1.2 · 교사 데스크 · 화이트보드 · 게시판 · 서가 · 블라인드 · 천장형 냉난방기
      darkMats(); const { plane, ctex } = artHelpers();
      mat.studyG = mat.studyG || M('studyG', () => new THREE.MeshStandardMaterial({ color: 0x24423a, roughness: .55, metalness: .2 }));
      mat.ledS = mat.ledS || M('ledS', () => new THREE.MeshStandardMaterial({ color: 0xf4f8f0, emissive: 0xe8f2e4, emissiveIntensity: 1.0 }));
      box('dkwood', x1, x2, y0 + .02, y0 + .03, z1, z2);
      box('wain', x1 + .005, x1 + .02, y0, y0 + 1.0, z1 + .1, z2 - .1); box('wain', x2 - .02, x2 - .005, y0, y0 + 1.0, z1 + .1, z2 - .1);   // 녹색 징두리
      // 1인 학습 책상 (W1000 D600 H1200): 상판 · 좌우 · 뒤 칸막이 · 윗 선반 밑 내장 형광등 스탠드 (FL 직관 · 2008 독서실 책상) · 이동 서랍장 (W400 D600 H600) · 학습 의자
      const carrel = (cx, cz) => { const a = cx - .5, b = cx + .5, f2 = cz - .3, bk = cz + .3;   // 앉는 쪽 = 복도 쪽(-z) · 칸막이 뒤판 = 창 쪽(+z): 창을 보고 앉는다
        rm('CARR', cx, y0, cz, Math.PI); muteR(() => { box('dkwood', a, b, y0 + .72, y0 + .75, f2, bk); box('dkwood', a, a + .025, y0, y0 + 1.2, f2, bk); box('dkwood', b - .025, b, y0, y0 + 1.2, f2, bk); box('dkwood', a, b, y0 + .75, y0 + 1.2, bk - .025, bk);
        box('dkwood', a + .03, b - .03, y0 + 1.0, y0 + 1.02, bk - .26, bk - .025); box('ledS', a + .1, b - .1, y0 + .985, y0 + 1.0, bk - .16, bk - .12);   // 윗 선반 · 선반 밑 형광등
        box('studyG', b - .45, b - .04, y0, y0 + .6, f2 + .05, bk - .05, { solid: true }); col[col.length - 1].noSurf = true; for (let k = 0; k < 3; k++) box('alu', b - .3, b - .19, y0 + .14 + k * .19, y0 + .16 + k * .19, f2 + .04, f2 + .05);   // 이동 서랍장
        for (let k = 0; k < 4; k++) book(['white', 'red', 'cork', 'lockerM'], (k + Math.round(cx * 3 + cz)) & 3, a + .08 + k * .05, a + .12 + k * .05, y0 + 1.02, y0 + 1.22, bk - .22, bk - .05); });   // 선반 위 책
        col.push({ x1: a, x2: b, z1: f2, z2: bk, y1: y0, y2: y0 + 1.2, noSurf: true });   // noSurf: 칸막이 윗면 · 책상 밑 서랍장 윗면은 물건 놓는 자리가 아니다 (쪽지가 서랍장 위 = 책상 상판 밑에 숨었다)
        officeChair(cx - .12, f2 - .38, y0, -1); };   // 창 쪽을 보고 앉는다 (등받이 복도 쪽)
      const pitch = 1.02, zr0 = z2 - .75, xs = [x1 + 1.0 + .5, x1 + 1.0 + 1.0 + 1.2 + .5, x1 + 1.0 + 1.0 + 1.2 + 1.5, x1 + 1.0 + 1.0 + 1.2 + 2.0 + 1.2 + .5];
      const off = ((x2 - x1) - (xs[3] + .5 + 1.0 - x1)) / 2; for (let j = 0; j < 7; j++) xs.forEach(x => carrel(x + off, zr0 - j * pitch));
      // 교사 데스크 (W1600 D700 H750) · 화이트보드 (W2400 H1200) · 게시판 2 (W1200 H900) · 낮은 수납장 · 벽시계 — 복도 쪽 벽
      { const tz = z1 + 1.15; rm('WDESK', xm, y0, tz, Math.PI); rm('LCD', xm + .42, y0 + .75, tz + .06, Math.PI, { s: .9 }); muteR(() => { box('dkwood', xm - .8, xm + .8, y0 + .71, y0 + .75, tz - .35, tz + .35); box('studyG', xm - .78, xm - .38, y0, y0 + .71, tz - .33, tz + .33); box('studyG', xm + .38, xm + .78, y0, y0 + .71, tz - .33, tz + .33); box('studyG', xm - .38, xm + .38, y0 + .2, y0 + .71, tz + .31, tz + .34); });
        col.push({ x1: xm - .8, x2: xm + .8, z1: tz - .35, z2: tz + .35, y1: y0, y2: y0 + .75 }); officeChair(xm, tz - .65, y0, -1); muteR(() => { retroPC(xm + .45, y0 + .75, tz - .02, 'z-', { tower: 'floor', scale: .9 }); }); box('white', xm - .5, xm - .2, y0 + .75, y0 + .78, tz - .1, tz + .15); }
      box('alu', xm - 1.22, xm + 1.22, y0 + .98, y0 + 2.22, z1 + .005, z1 + .03); box('white', xm - 1.18, xm + 1.18, y0 + 1.02, y0 + 2.18, z1 + .03, z1 + .035);
      [xm - 2.6, xm + 2.6].forEach(x => { if (x - .6 < x1 + 1.8 || x + .6 > x2 - 1.8) return; corkBoard(x - .6, x + .6, y0 + 1.25, y0 + 2.15, z1 + .02, 1); muteR(() => { box('dkwood', x - .6, x + .6, y0, y0 + .8, z1 + .03, z1 + .45, { solid: true }); }); rmRow('LOWC', 'x', z1 + .235, x - .6, x + .6, y0, 0, .6, .8 / .9, 1, .9); });
      mdl('wall_clock', xm, y0 + 2.55, z1 + .004, 0);
      // 서가 (W800 D400 H2000 × 4) — 동쪽 벽 가운데 · 서쪽 벽은 화분 · 게시물
      rmRow(['BKS1', 'BKS2'], 'z', x2 - .22, (z1 + z2) / 2 - 1.6, (z1 + z2) / 2 + 1.6, y0, -HP, .8, 1, 1.3, .9); muteR(() => { for (let k = 0; k < 4; k++) { const zc = (z1 + z2) / 2 - 1.6 + k * .8 + .4; box('dkwood', x2 - .42, x2 - .02, y0, y0 + 2.0, zc - .4, zc + .4, { solid: true }); for (let j = 0; j < 5; j++) { const yy = y0 + .1 + j * .38; box('dkwood', x2 - .42, x2 - .03, yy, yy + .02, zc - .38, zc + .38); for (let q = 0; q < 12; q++) if ((q + j + k) % 5) book(['white', 'red', 'cork', 'lockerM', 'screen'], (q * 3 + j) % 5, x2 - .38, x2 - .1, yy + .02, yy + .3 - (q % 3) * .03, zc - .36 + q * .06, zc - .31 + q * .06); } } });
      [[x1 + .45, z1 + 1.9], [x1 + .45, z2 - .5], [x2 - .45, z2 - .5], [x2 - .45, z1 + 1.9]].forEach(([x, z]) => mdl('potted_plant_04', x, y0, z, 0, { s: 3.2 }));   // 네 구석 (다섯째 x1 + 1.6 화분은 앞문 바로 안쪽 통로에 있었다)
      // 블라인드 (창 전체, 반쯤 내림) · 천장형 4방향 냉난방기
      for (let k = 0; k < 18; k++) box('white', x1 + .4, x2 - .4, y0 + 2.42 - k * .05, y0 + 2.43 - k * .05, z2 - .16, z2 - .1);
      box('alu', x1 + .4, x2 - .4, y0 + 2.45, y0 + 2.52, z2 - .18, z2 - .08);
      { const ax = xm, az = (z1 + z2) / 2 + .6; box('white', ax - .42, ax + .42, y0 + S.CEIL - .06, y0 + S.CEIL - .01, az - .42, az + .42); box('rubber', ax - .3, ax + .3, y0 + S.CEIL - .065, y0 + S.CEIL - .06, az - .3, az + .3); [[0, -.36], [0, .36], [-.36, 0], [.36, 0]].forEach(([dx, dz]) => box('screen', ax + dx - (dz ? .28 : .04), ax + dx + (dz ? .28 : .04), y0 + S.CEIL - .066, y0 + S.CEIL - .062, az + dz - (dz ? .04 : .28), az + dz + (dz ? .04 : .28))); }
      props.push({ kind: 'search', label: '자율학습실 서가 살펴보기', x: x2 - .9, y: y0 + 1, z: (z1 + z2) / 2, floor: f });
      props.push({ kind: 'search', label: '교사 데스크 서랍 열기', x: xm, y: y0 + .9, z: z1 + 1.9, floor: f });
    } else if (type === 'home') {   // 가정실 (참고 평면도 · 가구 규격도, 8.8 × 9.9m): 조리 실습대 6 (1800×900×850, 가스레인지 4구 + 싱크) 2줄 × 3열 · 원형 스툴 · 환기 후드 · 교사 시연대 (2400×900) · 화이트보드 · TV · 냉장고 2 · 전자레인지 · 식기 수납장 · 창가 싱크대
      const CX = [x1 + 3.6, x1 + 6.2], CZ = [zm - 2.6, zm, zm + 2.6];
      const stove = (x, z) => { box('rubber', x - .3, x + .3, y0 + .85, y0 + .9, z - .26, z + .26); [[-.14, -.12], [.14, -.12], [-.14, .12], [.14, .12]].forEach(([a, b]) => cyl('alu', x + a, y0 + .9, z + b, .07, .012, .07, 12)); box('alu', x + .3, x + .31, y0 + .78, y0 + .82, z - .2, z + .2); };
      CX.forEach(x => CZ.forEach(z => {
        rm('COOK', x, y0, z, 0); rm('HOOD', x - .46, y0 + S.CEIL - .78, z, 0); muteR(() => { cabinetD(x - .9, x + .9, z - .45, z + .45, y0, .82, 'porc', 'z+'); box('porc', x - .92, x + .92, y0 + .82, y0 + .85, z - .47, z + .47);
        stove(x - .45, z); box('alu', x + .2, x + .7, y0 + .851, y0 + .855, z - .25, z + .25); box('rubber', x + .23, x + .67, y0 + .852, y0 + .856, z - .22, z + .22); cyl('alu', x + .45, y0 + .85, z + .35, .015, .3); });
        col.push({ x1: x - .9, x2: x + .9, z1: z - .47, z2: z + .47, y1: y0, y2: y0 + .85 });
        if (!RM3) { const hx = x - .45, hy = y0 + S.CEIL;   // 환기 후드 (900×700): 아래 넓은 갓 → 위로 좁아지는 몸통 → 천장 덕트, 헤어라인 스테인리스
          box('hood', hx - .45, hx + .45, hy - .78, hy - .72, z - .35, z + .35); const tp = new THREE.CylinderGeometry(.2, .55, .22, 4, 1); tp.rotateY(Math.PI / 4); tp.scale(1, 1, .78); tp.translate(hx, hy - .61, z); G('hood', tp);
          box('hood', hx - .14, hx + .14, hy - .5, hy, z - .12, z + .12); box('rubber', hx - .4, hx + .4, hy - .785, hy - .78, z - .3, z + .3); }
        for (const s of [-1, 1]) [-.55, .55].forEach(d => stool(x + d, z + s * .75, .55, 'cork'));
      }));
      // 교사 시연대 (2400×900×850) · 화이트보드 · TV · 벽시계
      { const tx = x1 + 1.5; rm('COOKD', tx, y0, zm, -HP); rm('HOOD', tx, y0 + S.CEIL - .78, zm - .61, HP); muteR(() => { cabinetD(tx - .45, tx + .45, zm - 1.2, zm + 1.2, y0, .82, 'porc', 'x+'); box('porc', tx - .47, tx + .47, y0 + .82, y0 + .85, zm - 1.22, zm + 1.22); stove(tx, zm - .5); box('alu', tx - .2, tx + .2, y0 + .851, y0 + .855, zm + .4, zm + .9); cyl('alu', tx - .35, y0 + .85, zm + .65, .015, .3);
        box('alu', tx - .45, tx + .45, y0 + S.CEIL - .75, y0 + S.CEIL - .55, zm - .85, zm - .15); }); chairX(tx - .7, zm + .3, 1); }
      boardX('white', zm); muteR(() => { box('rubber', x1 + .02, x1 + .08, y0 + 1.5, y0 + 2.1, zm - 3.1, zm - 2.1); box('screen', x1 + .08, x1 + .085, y0 + 1.53, y0 + 2.07, zm - 3.07, zm - 2.13); }); rm('TV', x1 + .006, y0 + 1.85, zm - 2.6, HP);   // TV
      mdl('wall_clock', x1 + .004, y0 + 2.6, zm + 2.4, Math.PI / 2); corkBoardZ(x1 + .02, 1, zm + 2.1, zm + 3.3, y0 + 1.1, y0 + 2.0);
      // 동쪽 벽: 냉장고 2 (700×700×1800) · 전자레인지 선반 · 식기 수납장 (유리문 900×450×2000 × 3)
      [z1 + 1.6, z2 - .5].forEach(z => fridgeX(x2 - .05, x2 - .72, z - .35, z + .35, y0, 1.8));
      rmRow('LOWC', 'z', x2 - .275, z1 + 2.2, z1 + 3.8, y0, -HP, .9, .85 / .9, 1.1); [z1 + 2.6, z1 + 3.4].forEach(z => rm('MWV', x2 - .26, y0 + .85, z, -HP)); muteR(() => { cabinetD(x2 - .5, x2 - .05, z1 + 2.2, z1 + 3.8, y0, .85, 'porc', 'x-'); [z1 + 2.6, z1 + 3.4].forEach(z => { box('alu', x2 - .45, x2 - .05, y0 + .85, y0 + 1.16, z - .26, z + .26, { solid: true }); box('screen', x2 - .455, x2 - .45, y0 + .9, y0 + 1.1, z - .2, z + .1); }); });
      rmRow('GLD', 'z', x2 - .26, z1 + 4.1, z1 + 6.8, y0, -HP); muteR(() => { for (let k = 0; k < 3; k++) { const a = z1 + 4.1 + k * .9; cabinetD(x2 - .45, x2 - .05, a, a + .9, y0, 2.0, 'wood', 'x-', true); for (let j = 0; j < 3; j++) for (let q = 0; q < 4; q++) box('white', x2 - .35, x2 - .15, y0 + 1.0 + j * .32, y0 + 1.06 + j * .32, a + .1 + q * .2, a + .25 + q * .2); } });
      // 창가 싱크대 (900×600 × 5)
      rmRow(['SINKU', 'BASEU'], 'x', z2 - .36, x1 + 1.0, x1 + 5.5, y0, Math.PI); muteR(() => { cabinetD(x1 + 1.0, x1 + 5.5, z2 - .65, z2 - .05, y0, .82, 'porc', 'z-'); box('porc', x1 + .98, x1 + 5.52, y0 + .82, y0 + .85, z2 - .67, z2 - .05); for (let k = 0; k < 5; k++) { const x = x1 + 1.45 + k * .9; box('alu', x - .3, x + .3, y0 + .851, y0 + .855, z2 - .5, z2 - .2); cyl('alu', x, y0 + .85, z2 - .12, .015, .3); } });
      props.push({ kind: 'search', label: '가정실 찬장 열기', x: x2 - .9, y: y0 + 1, z: z1 + 4.9, floor: f });
    } else if (type === 'library') {   // 도서실 (참고 평면도 · 가구 규격도, 8.8 × 9.9m): 열람 테이블 6인용 (1800×900×720) 3 · 4인 테이블 · 열람 의자 · 벽면 단면 책장 (900×300×2000) · 창가 낮은 책장 · 사서 데스크 (2400×900, PC · 복합기) · 화이트보드 · 게시판 · 벽시계 · 화분
      darkMats();
      mat.studyG = mat.studyG || M('studyG', () => new THREE.MeshStandardMaterial({ color: 0x24423a, roughness: .55, metalness: .2 }));
      mat.ledS = mat.ledS || M('ledS', () => new THREE.MeshStandardMaterial({ color: 0xf4f8f0, emissive: 0xe8f2e4, emissiveIntensity: 1.0 }));
      const BK = ['white', 'red', 'cork', 'lockerM', 'screen', 'studyG'];
      const shelfX = (xa, side, za, zb, h = 2.0) => { const xb = xa + side * .3, lo = Math.min(xa, xb), hi = Math.max(xa, xb); box('wood', lo, hi, y0, y0 + h, za, zb, { solid: true }); const n = Math.max(1, Math.round(h / .4)); for (let j = 0; j < n; j++) { const yy = y0 + .08 + j * (h - .1) / n; box('wood', lo, hi + (side > 0 ? .005 : 0), yy, yy + .02, za, zb); for (let q = 0, z = za + .03; z < zb - .06; q++) { const w = .03 + ((q * 7 + j) % 3) * .012; if ((q + j) % 7) box(BK[(q * 5 + j) % BK.length], side > 0 ? hi - .02 : lo, side > 0 ? hi : lo + .02, yy + .02, yy + .22 + ((q + j) % 3) * .04, z, z + w); z += w + .005; } } };
      const shelfZ = (za, side, xa, xb, h) => { const zb = za + side * .3, lo = Math.min(za, zb), hi = Math.max(za, zb); box('wood', xa, xb, y0, y0 + h, lo, hi, { solid: true }); for (let q = 0, x = xa + .03; x < xb - .06; q++) { const w = .03 + (q % 3) * .012; if (q % 6) box(BK[q % BK.length], x, x + w, y0 + .1, y0 + .34, side > 0 ? hi : lo - .005, side > 0 ? hi + .005 : lo); x += w + .005; } };
      // 벽면 책장: 서쪽 · 동쪽 벽 (문 동선 1.6m 비움) · 창가 낮은 책장 (창대 0.9m 아래)
      muteR(() => { shelfX(x1, 1, z1 + 1.6, z2 - .1); shelfX(x2, -1, z1 + 4.4, z2 - .1); shelfZ(z2, -1, x1 + .4, x2 - .4, .85); }); rmRow(['BKS1', 'BKS2'], 'z', x1 + .155, z1 + 1.6, z2 - .1, y0, HP); rmRow(['BKS2', 'BKS1'], 'z', x2 - .155, z1 + 4.4, z2 - .1, y0, -HP); rmRow('BKL', 'x', z2 - .155, x1 + .4, x2 - .4, y0, Math.PI);
      // 열람 테이블 3 (1800×900, 긴 변이 창과 수직) + 6인 열람 의자 (녹색)
      const chair6 = (x, z, s, ry = s * HP) => { if (RM3) return rm('LCHR', x, y0, z, ry + (hsh(x, z, 238) - .5) * .3); box('studyG', x - .22, x + .22, y0 + .43, y0 + .48, z - .2, z + .2); box('studyG', Math.min(x - s * .2, x - s * .24), Math.max(x - s * .2, x - s * .24), y0 + .5, y0 + .82, z - .19, z + .19); [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]].forEach(([a, b]) => box('wood', x + a - .015, x + a + .015, y0, y0 + .43, z + b - .015, z + b + .015)); };
      const TXs = [xm - 2.45, xm, xm + 2.45], tz = z2 - 3.4;
      TXs.forEach((x, i) => { rm('LTBL', x, y0, tz); muteR(() => { box('wood', x - .45, x + .45, y0 + .68, y0 + .72, tz - .9, tz + .9); [[-.4, -.85], [.4, -.85], [-.4, .85], [.4, .85]].forEach(([a, b]) => box('wood', x + a - .03, x + a + .03, y0, y0 + .68, tz + b - .03, tz + b + .03)); }); col.push({ x1: x - .45, x2: x + .45, z1: tz - .9, z2: tz + .9, y1: y0, y2: y0 + .72 });
        for (const s of [-1, 1]) [-.6, 0, .6].forEach(d => chair6(x + s * .72, tz + d, -s)); if (!RM3) box('ledS', x - .05, x + .05, y0 + .72, y0 + .95, tz - .02, tz + .02); box('white', x - .3, x + .1, y0 + .72, y0 + .76, tz + .2 - i * .3, tz + .5 - i * .3); });
      // 4인 테이블 (복도 쪽 서측) · 사서 데스크 (2400×900×750, L자) + PC · 복합기
      { const x = x1 + 2.3, z = z1 + 2.6; rm('LTBL', x, y0, z, HP, { v: [1, 1, 1.2 / 1.8] }); muteR(() => { box('wood', x - .6, x + .6, y0 + .68, y0 + .72, z - .45, z + .45); [[-.55, -.4], [.55, -.4], [-.55, .4], [.55, .4]].forEach(([a, b]) => box('wood', x + a - .03, x + a + .03, y0, y0 + .68, z + b - .03, z + b + .03)); }); col.push({ x1: x - .6, x2: x + .6, z1: z - .45, z2: z + .45, y1: y0, y2: y0 + .72 }); [-.3, .3].forEach(d => { chair6(x + d, z - .7, 0, 0); chair6(x + d, z + .7, 0, Math.PI); }); }
      { const dx = x2 - 1.9, dz = z1 + 2.6; rm('CIRC', dx, y0, dz, Math.PI); rm('LCD', dx + .04, y0 + .76, dz - .1, 0); muteR(() => { box('wood', dx - 1.2, dx + 1.2, y0, y0 + .72, dz - .45, dz - .4, { solid: true }); box('dkwood', dx - 1.22, dx + 1.22, y0 + .72, y0 + .76, dz - .47, dz + .45); box('wood', dx + .8, dx + 1.2, y0, y0 + .72, dz - .4, dz + 1.1, { solid: true }); box('dkwood', dx + .78, dx + 1.22, y0 + .72, y0 + .76, dz - .4, dz + 1.12); });
        col.push({ x1: dx - 1.2, x2: dx + 1.2, z1: dz - .47, z2: dz + .45, y1: y0, y2: y0 + .76 }); officeChair(dx, dz + .75, y0, 0);
        muteR(() => { box('rubber', dx - .3, dx + .1, y0 + .76, y0 + 1.06, dz - .2, dz - .15); box('screen', dx - .28, dx + .08, y0 + .79, y0 + 1.04, dz - .149, dz - .145); box('rubber', dx + .3, dx + .5, y0, y0 + .4, dz - .3, dz + .1);
        for (let k = 0; k < 4; k++) box(BK[k], dx - .9 + k * .06, dx - .85 + k * .06, y0 + .76, y0 + 1.0, dz - .3, dz - .1);
        for (let k = 0; k < 8; k++) box('lectern', dx - 1.18 + k * .3, dx - 1.06 + k * .3, y0 + .1, y0 + .68, dz - .475, dz - .45);   // 앞판 세로 루버 (통판 상자 → 결 있는 띠)
        box('rubber', dx - 1.2, dx + 1.2, y0, y0 + .08, dz - .46, dz - .44); { const g = new THREE.CylinderGeometry(.02, .02, 2.44, 10); g.rotateZ(Math.PI / 2); g.translate(dx, y0 + .74, dz - .47); G('dkwood', g); } });   // 걸레받이 · 둥근 앞 모서리
        if (!LITE) { const yt = y0 + .76;   // 반납 도서 더미 · 날짜 도장 · 스탬프 패드 · 대출 카드 상자
          for (let k = 0; k < 5; k++) clBox(.16 + hsh(k, 1) * .05, .025 + hsh(k, 2) * .015, .23, shade(BOOK[k % 8], .8 + hsh(k, 3) * .3), dx + .55, yt + k * .034, dz + .05, (hsh(k, 4) - .5) * .4);
          clBox(.05, .06, .05, 0x3a2a1a, dx + .2, yt, dz + .2); clBox(.09, .012, .06, 0x1a2a6a, dx + .3, yt, dz + .2); clBox(.14, .09, .3, 0x8a7a5a, dx - .95, yt, dz + .15); for (let k = 0; k < 8; k++) clBox(.12, .07, .002, 0xf0ead8, dx - .95, yt + .02, dz + .03 + k * .03); }
        muteR(() => { copier(x2 - .7, x2 - .1, dz + 1.2, dz + 1.75, y0); }); rm('STF_COPIER', x2 - .42, y0, dz + 1.5, -HP); era08Lib(dx, dz, y0); }
      box('alu', xm - .92, xm + .92, y0 + 1.15, y0 + 2.05, z1 + .005, z1 + .03); box('white', xm - .9, xm + .9, y0 + 1.17, y0 + 2.03, z1 + .03, z1 + .035);   // 화이트보드 (1800×900)
      mdl('wall_clock', xm, y0 + 2.5, z1 + .004, 0); [[x1 + .5, z1 + 1.2], [x2 - .6, z2 - .6], [x1 + .55, z2 - .6]].forEach(([x, z]) => mdl('potted_plant_04', x, y0, z, 0, { s: 3.0 }));   // 동남 구석 x2 - .6 (예전 x2 - .5: 벽 서가에 5cm)
      if (!opt.noClues && !opt.noSciLib && !opt.noLib && !s_lib++) { clueNote('n4', x2 - 2.3, y0 + .77, z1 + 2.5, f, .2); clueNote('n25', x2 - 1.0, y0 + .77, z1 + 3.2, f, -.2); clueNote('q8a', TXs[0], y0 + .73, tz - .5, f, .4); clueTape('ts_reporter2', TXs[2], y0 + .73, tz + .4, f); }
      props.push({ kind: 'search', label: '대출 데스크 서랍', x: x2 - 1.9, y: y0 + 1, z: z1 + 3.2, floor: f });

    }
  }
  // ── 중앙 계단실 (본관 코어 옆): 복도에서 바로 오르는 U자 계단 · 양쪽 벽 · 난간 ──
  function centerStair(r, f, y0) {
    const core = LY.rooms.find(q => q.kind === 'core'), far = Math.abs(r.x1 - core.x2) < .01 ? r.x2 : r.x1;   // 코어와 맞닿지 않은 쪽 벽
    wallZ('wall', far - S.wall / 2, far + S.wall / 2, 0, zS, y0); finishZ(far + (far === r.x2 ? -1 : 1) * S.wall / 2, far === r.x2 ? -1 : 1, 0, zS, y0);
    const ops = [{ a: r.x1 + .4, b: r.x2 - .4, y1: 0, y2: 2.5 }]; wallX('wall', r.x1, r.x2, -S.wall / 2, S.wall / 2, y0, ops); finishX(r.x1, r.x2, -S.wall / 2, -1, y0, ops);
    box('terr', r.x1 + .1, r.x2 - .1, y0, y0 + .02, .1, .45);
    { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#1e3a2a'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#e8f0e0'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`중앙 계단 ${f + 1}F`, 128, 34);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, .3), new THREE.MeshBasicMaterial({ map: t })); m.position.set((r.x1 + r.x2) / 2, y0 + 2.62, -.12); m.rotation.y = Math.PI; root.add(m); }
    if (f > 0) box('terr', r.x1, r.x2, y0 - S.slab - .004, y0 + .018, .42, .46);
    roomSign('중앙계단', r.x1 + .25, y0 + 2.3, -.1);
    // (예전: 입구 옆 초록 '1F ▲2층' 층 안내판 — 철거. 계단참 방향 안내판만 남긴다)
    exitSign((r.x1 + r.x2) / 2, y0 + 2.36, -.32);   // 중앙계단 입구 위 비상구 유도등
    stair(r, f, y0);
    props.push({ kind: 'room', label: '중앙 계단', x1: r.x1, x2: r.x2, z1: 0, z2: zS, floor: f });
  }
  // ── U자 계단 (층마다 2개 비행 + 중간 참) ──
  function stair(r, f, y0) {
    const w = (r.x2 - r.x1 - .6) / 2, xa = r.x1 + .15, xb = xa + w + .3, { zA, zB, zL } = SG(r), run = zB - zA, H = S.FH, n = 12, rise = H / 2 / n, tr = run / n;
    if (f < S.floors - 1 || (opt.roofStair && r.x1 > 0)) {   // 중간참 정면 벽: 층 안내판 (위층 ▲ / 아래층 ▼) + 비상구 표지 — 계단을 오르내리며 바로 보이는 벽
      const up = f < S.floors - 1 ? `${f + 2}층` : '옥상', dn = `${f + 1}층`, c = document.createElement('canvas'); c.width = 512; c.height = 384; const g = c.getContext('2d');
      g.fillStyle = '#f2f0e8'; g.fillRect(0, 0, 512, 384); g.strokeStyle = '#1f5a3a'; g.lineWidth = 14; g.strokeRect(7, 7, 498, 370);
      g.fillStyle = '#1f2a24'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 120px sans-serif'; g.fillText(up, 256, 112); g.fillText(dn, 256, 276);
      g.fillStyle = '#1f5a3a'; g.font = 'bold 70px sans-serif'; g.fillText('▲', 70, 112); g.fillText('▼', 70, 276); g.fillRect(40, 190, 432, 6);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.0, .75), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
      m.position.set((r.x1 + r.x2) / 2, y0 + H / 2 + 1.35, zL - .03); m.rotation.y = Math.PI; root.add(m);
      exitSign((r.x1 + r.x2) / 2, y0 + H / 2 + 1.86, zL - .06); }
    box('terr', r.x1, r.x2, y0, y0 + .02, zN, zA);   // 층 참 (보행면은 슬래브 쪽에서)
    const roofUp = opt.roofStair && f === S.floors - 1 && r.x1 > 0;   // 맨 위층 동쪽 계단실: 옥상까지 이어지는 계단 + 옥탑 계단실
    // 벽 쪽 핸드레일 (비행마다 기울어진 봉 + 받침대)
    const rail = (x, za, zb, ya, yb) => { const len = Math.hypot(zb - za, yb - ya), m = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, len, 8), mats.deskLeg); m.position.set(x, (ya + yb) / 2 + .9, (za + zb) / 2); m.rotation.x = Math.atan2(zb - za, yb - ya); root.add(m);
      for (let k = 0; k <= 3; k++) { const t = k / 3; box('deskLeg', x - .015, x + .015, ya + (yb - ya) * t + .05, ya + (yb - ya) * t + .9, za + (zb - za) * t - .015, za + (zb - za) * t + .015); } };
    if (f < S.floors - 1 || roofUp) { rail(r.x1 + .2, zA, zB, y0, y0 + H / 2); rail(r.x2 - .2, zB, zA, y0 + H / 2, y0 + H); }
    // 수평 안전 난간 (층 참 끝 · 계단 구멍 쪽): 강관 동자 0.11m 간격 + 원목 손스침 1.1m + 아래 띠장 — 충돌은 한 판
    const railRun = (x1, x2, y, z) => { const RH = 1.1;
      for (let x = x1 + .06; x < x2 - .03; x += .11) box('deskLeg', x - .011, x + .011, y, y + RH - .02, z - .011, z + .011);
      box('deskLeg', x1, x1 + .05, y, y + RH + .03, z - .025, z + .025); box('deskLeg', x2 - .05, x2, y, y + RH + .03, z - .025, z + .025);   // 엄지기둥
      box('hrail', x1, x2, y + RH - .02, y + RH + .03, z - .03, z + .03); box('deskLeg', x1, x2, y + .1, y + .13, z - .012, z + .012);
      col.push({ x1, x2, z1: z - .05, z2: z + .05, y1: y, y2: y + RH + .05 }); };
    if (f === S.floors - 1 && !roofUp) {   // 맨 위층: 아래층 1비행 위로 뚫린 곳에 안전 난간
      railRun(xa, xa + w, y0, zA); }
    if (roofUp) {   // 옥탑: 옥상 높이 층 참 + 벽 + 지붕 (옥상 출입문은 북쪽 벽)
      const yr = y0 + H, ph = 2.8;
      box('terr', r.x1, r.x2, yr - .25, yr, zN, zA); walk.push({ x1: r.x1, x2: r.x2, z1: zN, z2: zA, h: () => yr, f: f + 1 });
      box('conc', r.x1 - .2, r.x2 + .2, yr, yr + ph, zN - .2, zN + .01, { solid: true });   /* 안쪽 면을 1cm 들여 옥상 파라펫 안쪽 면과 겹쳐 깜빡이지 않게 */ box('conc', r.x1 - .2, r.x2 + .2, yr, yr + ph, zL, zL + .2, { solid: true });
      box('conc', r.x1 - .2, r.x1, yr, yr + ph, zN + 1.55, zL, { solid: true }); box('conc', r.x1 - .2, r.x1, yr, yr + .02, zN, zN + .2, { solid: true }); box('conc', r.x1 - .2, r.x1, yr, yr + ph, zN, zN + .2, { solid: true }); box('conc', r.x1 - .2, r.x1, yr + 2.1, yr + ph, zN + .2, zN + 1.55);   // 서벽: 옥상 쪽 출입구 (z zN+.2 ~ zN+1.55)
      box('steelG', r.x1 - .2, r.x1 - .15, yr + 2.05, yr + 2.12, zN + .15, zN + 1.6); box('steelG', r.x1 - .22, r.x1 + .02, yr, yr + 2.1, zN + .15, zN + .2); box('steelG', r.x1 - .22, r.x1 + .02, yr, yr + 2.1, zN + 1.55, zN + 1.6);   // 문틀
      box('steelG', r.x1 - 1.3, r.x1 - .2, yr, yr + 2.05, zN + 1.55, zN + 1.6);   // 바깥으로 열어 둔 철문 짝
      walk.push({ x1: r.x1 - .3, x2: r.x1 + .1, z1: zN + .2, z2: zN + 1.55, h: () => yr, f: f + 1 });   // 출입문 문턱
      box('conc', r.x2 - .2, r.x2, yr + 1.1, yr + ph, zN, zL); box('conc', r.x2 - .2, r.x2 - .02, yr, yr + 1.1, zN, zL, { solid: true });   // 동벽: 파라펫 안쪽 (겹쳐 깜빡이지 않게)
      box('conc', r.x1 - .3, r.x2 + .3, yr + ph, yr + ph + .2, zN - .3, zL + .5);

      box('lamp', (r.x1 + r.x2) / 2 - .3, (r.x1 + r.x2) / 2 + .3, yr + 2.4, yr + 2.45, zN + .05, zN + .2); lights.push({ x: (r.x1 + r.x2) / 2, y: yr + 2.3, z: zN + .8 });
      box('lamp', r.x1 - .45, r.x1 - .25, yr + 2.25, yr + 2.32, zN + .7, zN + 1.0);   // 출입문 바깥 벽등
      railRun(xa, xa + w, yr, zA);   // 옥상 층 참: 2비행 쪽만 열려 있게 1비행 위 난간
    }
    if (f < S.floors - 1 || roofUp) {
      // 1비행: 서측 반, 남쪽으로 올라감 / 중간참: 남쪽 끝 / 2비행: 동측 반, 북쪽으로 올라감
      // 디딤판: 단 높이만큼 (예전엔 0.3m 상자가 서로 겹쳐 옆면이 깜빡이고 밑면이 톱니 모양) + 아래 경사 슬래브(계단 밑면) 한 판 — 1층 1비행은 바닥까지 채운다
      const soffit = (x1, x2, ylo, yhi, z1, z2) => { const len = Math.hypot(yhi - ylo, z2 - z1), th = Math.atan2(yhi - ylo, Math.abs(z2 - z1)) * Math.sign(z2 - z1), tk = .16, g = new THREE.BoxGeometry(x2 - x1 - .01, tk, len);
        g.translate(0, -tk / 2 - .002, 0); g.rotateX(-th); g.translate((x1 + x2) / 2, (ylo + yhi) / 2, (z1 + z2) / 2); G('conc', g); };
      if (f > 0) soffit(xa, xa + w, y0, y0 + H / 2, zA, zB);
      soffit(xb, xb + w, y0 + H / 2, y0 + H, zB, zA);
      for (let i = 0; i < n; i++) { box('terr', xa, xa + w, f > 0 ? y0 + rise * i : y0, y0 + rise * (i + 1), zA + i * tr, zA + (i + 1) * tr); box('nonslip', xa + .06, xa + w - .06, y0 + rise * (i + 1), y0 + rise * (i + 1) + .004, zA + i * tr, zA + i * tr + .05); }
      walk.push({ x1: xa, x2: xa + w, z1: zA, z2: zB, h: (x, z) => y0 + Math.min(n, Math.max(0, Math.ceil((z - zA) / tr))) * rise, f, stair: true });
      box('terr', r.x1, r.x2, y0 + H / 2 - .25, y0 + H / 2, zB, zL);
      walk.push({ x1: r.x1, x2: r.x2, z1: zB, z2: zL, h: () => y0 + H / 2, f });
      {
        for (let i = 0; i < n; i++) { box('terr', xb, xb + w, y0 + H / 2 + rise * i, y0 + H / 2 + rise * (i + 1), zB - (i + 1) * tr, zB - i * tr); box('nonslip', xb + .06, xb + w - .06, y0 + H / 2 + rise * (i + 1), y0 + H / 2 + rise * (i + 1) + .004, zB - i * tr - .05, zB - i * tr); }
        walk.push({ x1: xb, x2: xb + w, z1: zA, z2: zB, h: (x, z) => y0 + H / 2 + Math.min(n, Math.max(0, Math.ceil((zB - z) / tr))) * rise, f, stair: true });
      }
      // 계단 난간: 중앙 칸막이벽(1.1m) + 핸드레일
      box('wain', xa + w, xb, y0, y0 + H / 2 + 1.1, zA, zB, { solid: true });
      box('deskLeg', xa + w - .02, xb + .02, y0 + H / 2 + 1.1, y0 + H / 2 + 1.15, zA, zB);
      // 계단 구멍 쪽 난간: 2비행은 올라갈수록 칸막이벽(1.1m) 위로 드러난다 → 강관 동자(디딤판마다) + 원목 손스침 (2008 학교 계단 표준, 높이 0.9m)
      { const xr = xb + .045, th = Math.atan2(H / 2, run), len = Math.hypot(H / 2, run), RH = .9;
        const railY = z => y0 + H / 2 + RH + (zB - z) / run * (H / 2);
        for (let i = 0; i < n; i++) { const t = y0 + H / 2 + rise * (i + 1), zc = zB - (i + .5) * tr;
          box('deskLeg', xr - .011, xr + .011, t, railY(zc) - .02, zc - .011, zc + .011);
          col.push({ x1: xb, x2: xb + .08, z1: zB - (i + 1) * tr, z2: zB - i * tr, y1: t + .05, y2: t + 1.1 }); }
        box('deskLeg', xr - .03, xr + .03, y0 + H / 2, railY(zB - .02) + .05, zB - .05, zB + .01);   // 아래 · 위 엄지기둥 (계단참 · 층 참 끝)
        box('deskLeg', xr - .03, xr + .03, y0 + H, railY(zA + .02) + .05, zA - .01, zA + .05);
        const hr = new THREE.BoxGeometry(.055, .045, len + .06); hr.rotateX(th); hr.translate(xr, y0 + 3 * H / 4 + RH + .02, (zA + zB) / 2); G('hrail', hr);   // 손스침
        const sb = new THREE.BoxGeometry(.018, .03, len); sb.rotateX(th); sb.translate(xr, y0 + 3 * H / 4 + .24, (zA + zB) / 2); G('deskLeg', sb); }   // 아래 띠장
      // 계단 밑면(경사 슬래브)은 아래층 천장에서 보이지 않게 계단실 반자 제거
    }
    // 계단실은 반자 없음: 위층 슬래브에 2비행 구멍 (구멍은 슬래브를 다시 쪼개는 대신 계단실 위 슬래브를 생략)
    stairwells.push({ x1: r.x1, x2: r.x2, z1: zA, z2: zL, f });
    if (zL < zS - .05) { box('conc', r.x1, r.x2, y0, y0 + H - S.slab, zL, zL + .2, { solid: true }); }   // 중간참 남쪽은 막힌 계단실 창고
    box('lamp', (r.x1 + r.x2) / 2 - .3, (r.x1 + r.x2) / 2 + .3, y0 + 2.6, y0 + 2.65, zN + .01, zN + .16); lights.push({ x: (r.x1 + r.x2) / 2, y: y0 + 2.5, z: zN + .8 });   // 층 참 벽등
    if (f < S.floors - 1) { box('lamp', (r.x1 + r.x2) / 2 - .3, (r.x1 + r.x2) / 2 + .3, y0 + H / 2 + 2.3, y0 + H / 2 + 2.35, zL - .15, zL); lights.push({ x: (r.x1 + r.x2) / 2, y: y0 + H / 2 + 2.2, z: zL - .8 }); }   // 중간참 벽등
    exitSign((r.x1 + r.x2) / 2, y0 + 2.35, zN + .05);
    extinguisher(r.kind === 'stair' ? (r.x1 + r.x2) / 2 : r.x2 - .4, y0, zN + .4, 0);   // 끝 계단실: 참 북쪽 벽 가운데 (예전 r.x2 - .4: 서쪽 계단실은 방화문 · 별관 동쪽은 비상구 문이 열리는 자리) · 중앙 계단실은 그대로 (가운데는 엘리베이터 앞)
    // 방화문 (계단실 ↔ 복도) 표시
    props.push({ kind: 'fireDoor', label: '계단실 방화문', x: r.x1 < 0 ? r.x2 : r.x1, y: y0 + 1, z: zN + 1.35, floor: f });
  }
  // ── 중앙 코어: 남녀 화장실 · 복도 세면대 · 층별 분전반 · 교무실(1층) ──
  function toiletRoom(a, b, g, f, y0) {   // 화장실 (참고 평면도 · 배치도 · 규격도, 4.3 × 9.9m): 남 = 대변기 칸 3 (900×1500×1800) · 소변기 3 (400×700, 칸막이) · 여 = 대변기 부스 4 (1000×1600×1900) · 세면대 카운터 1800 (2구) · 거울 · 핸드타월기 · 휴지통 · 위생용품 수거함(여) · 청소도구함 · 바닥 배수구
      const man = g === '남', w = man ? b - .1 : a + .1, dir = man ? -1 : 1, ws = man ? a + .1 : b - .1, dS = -dir;   // 출입문 쪽(남 = 서, 여 = 동) 벽에 세면대, 반대 벽에 칸
      const X = (o, d1, d2) => [Math.min(o.w + o.d * d1, o.w + o.d * d2), Math.max(o.w + o.d * d1, o.w + o.d * d2)];
      const SW = { w, d: dir }, SS = { w: ws, d: dS };
      const bx = (o, key, d1, d2, y1, y2, z1, z2, opt2) => { const [p, q] = X(o, d1, d2); box(key, p, q, y0 + y1, y0 + y2, z1, z2, opt2); };
      UVM.tileW = 1.2; UVM.tileD = 1.2;
      mat.tileW = mat.tileW || M('tileW', () => new THREE.MeshStandardMaterial({ map: PT.toiletTile(), normalMap: tx('d2_tex_paint_normal.webp'), normalScale: new THREE.Vector2(.08, .08), roughness: .18 }));   // 흰 자기질 200각 타일 (줄눈 때 · 금 · 녹물)
      mat.tileD = mat.tileD || M('tileD', () => new THREE.MeshStandardMaterial({ color: 0x9a8c7a, map: PT.shared('mb_toiletTileTex', PT.toiletTile), normalMap: tx('d2_tex_paint_normal.webp'), normalScale: new THREE.Vector2(.08, .08), roughness: .25 }));   // 아랫단 베이지 타일: 같은 200각 타일 텍스처를 색만 바꿔 (예전 단색 면 900㎡)
      mat.hpl = mat.hpl || M('hpl', () => new THREE.MeshStandardMaterial({ color: 0xd8d0c2, roughness: .45 }));
      mat.granite = mat.granite || M('granite', () => new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (c, W, H) => { c.fillStyle = '#8c8680'; c.fillRect(0, 0, W, H); for (let i = 0; i < 900; i++) { const v = 90 + Math.random() * 90 | 0; c.fillStyle = `rgb(${v},${v - 4},${v - 8})`; c.fillRect(Math.random() * W, Math.random() * H, 2, 2); } }), roughness: .3 }));
      box('tile', a + .1, b - .1, y0, y0 + .02, .1, zS);
      // 벽: 하부 진회색 띠 타일 · 상부 연베이지 300×600 · 허리선 포인트
      [[a + .1, a + .112], [b - .112, b - .1]].forEach(([p, q]) => { box('tileD', p, q, y0, y0 + 1.2, .1, zS); box('tileD', p, q, y0 + 1.45, y0 + 1.6, .1, zS); box('tileW', p, q, y0 + 1.2, y0 + 1.45, .1, zS); box('tileW', p, q, y0 + 1.6, y0 + S.CEIL, .1, zS); });
      box('tileD', a + .1, b - .1, y0, y0 + 1.2, zS - .012, zS); box('tileW', a + .1, b - .1, y0 + 1.2, y0 + S.CEIL, zS - .012, zS);
      // 대변기 칸 (안쪽 끝 벽 쪽부터)
      const n = man ? 3 : 4, cw = man ? .9 : 1.0, cd = man ? 1.5 : 1.6, ch = man ? 1.8 : 1.9, z0 = zS - .1 - (man ? .6 : 0) - n * cw;
      for (let k = 0; k <= n; k++) { const z = z0 + k * cw; bx(SW, 'hpl', .006, cd, .15, .15 + ch, z - .012, z + .012, { solid: true }); bx(SW, 'alu', cd - .03, cd + .01, 0, .15, z - .02, z + .02); }
      bx(SW, 'alu', cd - .02, cd + .02, .15 + ch - .03, .15 + ch, z0, z0 + n * cw);   // 상부 알루미늄 레일
      for (let k = 0; k < n; k++) { const za = z0 + k * cw, zc = za + cw / 2;
        bx(SW, 'hpl', cd - .015, cd + .015, .15, .15 + ch, za + .01, za + .08, { solid: true }); bx(SW, 'hpl', cd - .015, cd + .015, .15, .15 + ch, za + cw - .08, za + cw - .01, { solid: true });   // 앞판 기둥
        if (k % 2) bx(SW, 'hpl', cd - .015, cd + .015, .15, .15 + ch, za + .08, za + cw - .08); else bx(SW, 'hpl', cd, cd + .55, .15, .15 + ch, za + .08, za + .1);   // 닫힌 문 / 반쯤 열린 문
        bx(SW, 'alu', cd + .015, cd + .03, .95, 1.0, za + cw - .16, za + cw - .1);   // 표시 잠금장치
        toilet(w + dir * .38, zc, y0, -dir); bx(SW, 'alu', .02, .12, .7, .95, za + .05, za + .1);   // 휴지걸이
        if (!man) { bx(SW, 'hpl', .05, .35, 0, .6, za + cw - .3, za + cw - .1, { solid: true }); } }   // 위생용품 수거함 (부스 안)
      // 소변기 3 (400×700, 센서식) + 칸막이 — 남자만
      if (man) for (let k = 0; k < 3; k++) { const z = 2.2 + k * .8; // 벽걸이 소변기 (W450 D320 H880, 바닥에서 550): 백자 몸통 · 위 덮개 · 양 옆 날개 · 앞 턱 + 센서 창 · 플러시 밸브 · 청동 S트랩
        bx(SW, 'porc', .006, .12, .55, 1.43, z - .225, z + .225, { solid: true }); bx(SW, 'porc', .12, .3, 1.22, 1.43, z - .2, z + .2); bx(SW, 'porc', .12, .32, .62, 1.22, z - .225, z - .17); bx(SW, 'porc', .12, .32, .62, 1.22, z + .17, z + .225);
        bx(SW, 'porc', .12, .34, .55, .68, z - .225, z + .225); bx(SW, 'porc', .3, .345, .66, .74, z - .2, z + .2); bx(SW, 'white', .12, .125, .68, 1.22, z - .17, z + .17); bx(SW, 'rubber', .2, .26, .681, .684, z - .035, z + .035);
        bx(SW, 'rubber', .3, .305, 1.27, 1.35, z - .07, z + .07); bx(SW, 'exitG', .305, .307, 1.3, 1.32, z - .04, z - .025);
        bx(SW, 'alu', .03, .07, 1.43, 1.62, z - .022, z + .022); bx(SW, 'alu', .02, .08, 1.6, 1.65, z - .04, z + .04);
        bx(SW, 'brass', .04, .18, .4, .55, z - .035, z + .035); bx(SW, 'brass', .04, .1, .22, .42, z - .03, z + .03); bx(SW, 'brass', .0, .1, .2, .26, z - .035, z + .035);
        bx(SW, 'hpl', .006, .45, .4, 1.5, z + .4 - .015, z + .4 + .015); if (!k) bx(SW, 'hpl', .006, .45, .4, 1.5, z - .4 - .015, z - .4 + .015); }
      // 세면대 카운터 (1800, 인조대리석 · 2구) + 거울 (1800×900) + 핸드타월기 + 휴지통
      { const za = man ? 3.6 : 3.0, zb = za + 1.8;   // 연립 세면대 (참고 규격도): 인조대리석 상판 + 앞 턱 · 들어간 회색 하부장(발 걸이) · 뒤 선반 · 강화유리 거울 판 · 구스넥 수전 3 · 물비누 디스펜서
        bx(SS, 'white', .006, .58, .8, .86, za, zb, { solid: true }); bx(SS, 'white', .52, .58, .62, .8, za, zb); bx(SS, 'steelG', .006, .48, .08, .8, za + .03, zb - .03); bx(SS, 'rubber', .006, .44, 0, .08, za + .06, zb - .06);
        bx(SS, 'white', 0, .13, .86, .95, za, zb); bx(SS, 'alu', 0, .02, .95, 1.9, za - .01, za + .01); bx(SS, 'alu', 0, .02, .95, 1.9, zb - .01, zb + .01); bx(SS, 'glass', .015, .025, .95, 1.88, za, zb); bx(SS, 'alu', 0, .03, 1.88, 1.9, za, zb);
        [za + .32, za + .9, zb - .32].forEach(z => { bx(SS, 'porc', .16, .46, .845, .862, z - .2, z + .2); bx(SS, 'hpl', .19, .43, .846, .863, z - .16, z + .16); bx(SS, 'alu', .29, .33, .8635, .865, z - .02, z + .02);   // 하부 매입 세면볼 (안쪽 그림자 · 배수구)
          bx(SS, 'alu', .06, .09, .95, 1.17, z - .015, z + .015); bx(SS, 'alu', .06, .22, 1.15, 1.18, z - .015, z + .015); bx(SS, 'alu', .2, .225, 1.07, 1.17, z - .013, z + .013); });   // 구스넥 수전
        bx(SS, 'alu', .03, .1, .95, 1.12, zb - .1, zb - .03); bx(SS, 'rubber', .09, .1, 1.04, 1.07, zb - .08, zb - .05);   // 물비누 디스펜서
        bx(SS, 'white', 0, .2, 1.2, 1.44, za - .45, za - .17, { solid: true });   // 핸드타월기 (280×240×200)
        mdl('h133/CLS-014', ws + dS * .2, y0 - .0165, za - .75, 0, { s: 1.1 }); col.push({ x1: ws + dS * .2 - .16, x2: ws + dS * .2 + .16, z1: za - .91, z2: za - .59, y1: y0, y2: y0 + .6 }); }   // 휴지통
      // 벽 스티커: 거울 위 절수 표어 · 소변기 위 '한 걸음 앞으로' (누렇게 바랜 코팅 종이)
      { const sticker = (txt, sub, w, h, x, y, z, face, key) => { const p = canvasPlane(w, h, 320, Math.round(320 * h / w), (c, W, H) => { c.fillStyle = '#f3efd8'; c.fillRect(0, 0, W, H); c.strokeStyle = '#3a6a9a'; c.lineWidth = 6; c.strokeRect(4, 4, W - 8, H - 8); c.fillStyle = '#1e3e6e'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `bold ${Math.round(H * .34)}px sans-serif`; c.fillText(txt, W / 2, sub ? H * .4 : H / 2); if (sub) { c.font = `${Math.round(H * .2)}px sans-serif`; c.fillStyle = '#444'; c.fillText(sub, W / 2, H * .76); } }, key);
          p.position.set(x, y0 + y, z); p.rotation.y = face > 0 ? Math.PI / 2 : -Math.PI / 2; p.name = 'RB_wcSticker'; root.add(p); };
        sticker('물을 아껴 씁시다', '서린고 환경부', .7, .2, ws + dS * .035, 2.05, (man ? 3.6 : 3.0) + .9, dS, 'wcSave');
        if (man) for (let k = 0; k < 3; k++) sticker('한 걸음 앞으로!', '', .24, .1, w + dir * .02, 1.78, 2.2 + k * .8, dir, 'wcStep'); }
      // 청소 코너 (안쪽 끝 세면대 쪽 모서리): 예전 키 큰 청소도구함(수납장 600×500×2100)은 화장실에 어울리지 않아 걷고 → 낮은 인조석 걸레 개수대(600×500×450) + 벽 수전 · 기대 세운 대걸레 · 바닥 배수구
      bx(SS, 'white', .006, .5, 0, .45, zS - .7, zS - .1, { solid: true }); bx(SS, 'rubber', .06, .44, .449, .452, zS - .64, zS - .16);   // 개수대 몸통 · 안쪽 (어두운 물받이)
      bx(SS, 'alu', .006, .05, .62, .66, zS - .42, zS - .38); bx(SS, 'alu', .03, .16, .6, .63, zS - .415, zS - .385);   // 벽 수전
      bx(SS, 'wood', .08, .1, .45, 1.6, zS - .14, zS - .12); bx(SS, 'mop', .05, .2, .45, .58, zS - .2, zS - .06);   // 개수대 가장자리에 기대 세운 대걸레
      box('alu', (a + b) / 2 - .1, (a + b) / 2 + .1, y0 + .021, y0 + .024, zS / 2 - .1, zS / 2 + .1);
      props.push({ kind: 'toilet', label: `${g}자 화장실`, x: (a + b) / 2, y: y0, z: 1.2, floor: f });
      props.push({ kind: 'sink', label: `${g}자 화장실 세면대`, x: ws + dS * .7, y: y0 + .9, z: (man ? 3.6 : 3.0) + .9, floor: f });
      props.push({ kind: 'room', type: 'toilet', label: `${g}자 화장실`, x: (a + b) / 2, y: y0, z: zS / 2, floor: f, x1: a + .1, x2: b - .1, z1: .1, z2: zS });   // 화장실 괴담 · 방 판정용
  }
  function coreRoom(r, f, y0) {
    const xm = (r.x1 + r.x2) / 2;
    if (!(f === 0 && opt.southEntry)) wallZ('wall', r.x1 - S.wall / 2, r.x1 + S.wall / 2, 0, zS, y0); wallZ('wall', r.x2 - S.wall / 2, r.x2 + S.wall / 2, 0, zS, y0);   // 1층: 교무실이 코어 서쪽까지 이어진다
    if (f === 0 && opt.southEntry) {   // 1층 코어 = 정문 현관 홀 (화장실은 2층부터)
      const ops = [{ a: xm - 2.2, b: xm + 2.2, y1: 0, y2: 2.6 }], lx = r.x1 + OFFICE_EXT;   // 현관은 lx ~ r.x2 (서쪽 2.25m 는 교무실)
      wallX('wall', r.x1, r.x2, -S.wall / 2, S.wall / 2, y0, ops); finishX(lx, r.x2, -S.wall / 2, -1, y0, ops); finishX(r.x1, r.x2, S.wall / 2, 1, y0, ops);
      wallZ('wall', lx - S.wall / 2, lx + S.wall / 2, S.wall / 2, zS, y0); finishZ(lx + S.wall / 2, 1, 0, zS, y0); finishZ(lx - S.wall / 2, -1, S.wall / 2, zS, y0);   // 교무실 | 현관 칸막이벽
      finishZ(r.x2 - S.wall / 2, -1, 0, zS, y0); finishX(lx, r.x2, zS, -1, y0, [{ a: r.x1 + 2.7, b: r.x2 - 2.7, y1: 0, y2: 2.6 }]);
      box('terr', lx + .1, r.x2 - .1, y0, y0 + .02, .1, zS);
      for (const sx of [-1, 1]) { const x0 = sx < 0 ? lx + S.wall / 2 + .1 : r.x2 - .55;   // 신발장 (양 벽)
        for (let k = 0; k < 3; k++) { const z = 1.2 + k * 1.3; box(MAINB ? 'shoeSt' : 'lockerM', x0, x0 + .4, y0, y0 + 1.6, z, z + 1.2, { solid: true }); for (let j = 1; j < 5; j++) box('alu', x0 - .005, x0 + .405, y0 + j * .32, y0 + j * .32 + .015, z, z + 1.2);
          const fx = sx < 0 ? x0 + .4 : x0, d = sx < 0 ? 1 : -1;   // 칸마다 실내화 (흰 고무 + 파란 띠, 앞코가 칸 밖으로 살짝) — 몇 칸은 비었다
          for (let j = 0; j < 5; j++) for (let q = 0; q < 5; q++) { if (((k * 7 + j * 3 + q * 5 + (sx > 0 ? 2 : 0)) % 6) === 0) continue; const zz = z + .06 + q * .23, yy = y0 + j * .32 + .015, xa = Math.min(fx - d * .02, fx + d * .025), xb = Math.max(fx - d * .02, fx + d * .025);
            [0, .1].forEach(o => { box('white', xa, xb, yy, yy + .05, zz + o, zz + o + .085); box('recycB', xa, xb, yy + .05, yy + .065, zz + o + .01, zz + o + .075); }); } } }
      box('steelG', r.x1 + .3, r.x1 + 1.1, y0 + .6, y0 + 2.0, zN, zN + .23, { solid: true });
      props.push({ kind: 'panel', label: `${f + 1}층 분전반`, x: r.x1 + .7, y: y0 + 1.3, z: zN + .3, floor: f });
      props.push({ kind: 'room', label: '중앙 현관', x1: r.x1 + OFFICE_EXT, x2: r.x2, z1: 0, z2: zS, floor: f });
      era08Hall(r, lx, y0);   // 2008: 돔 CCTV · 공중전화 · 우산꽂이 · 분실물 보관함
      return;
    }
    wallZ('wall', xm - .1, xm + .1, 0, zS, y0);
    const ops = [{ a: r.x1 + 1, b: r.x1 + 2, y1: 0, y2: 2.1 }, { a: r.x2 - 2, b: r.x2 - 1, y1: 0, y2: 2.1 }];
    wallX('wall', r.x1, r.x2, -S.wall / 2, S.wall / 2, y0, ops); finishX(r.x1, r.x2, -S.wall / 2, -1, y0, ops);
    ops.forEach((o, k) => {   // 화장실 출입구: 알루미늄 틀 반투명 간유리문 (닫힌 채 · [E] 로 여닫음) + 문 위 표지판
      box('alu', o.a - .05, o.a + .008, y0, y0 + 2.15, -.12, .12); box('alu', o.b - .008, o.b + .05, y0, y0 + 2.15, -.12, .12); box('alu', o.a, o.b, y0 + 2.088, y0 + 2.15, -.12, .12);   // 문틀이 개구부 면에서 살짝 나와 벽 면과 겹치지 않게
      doors.push({ kind: 'swing', mat: 'alu', win: false, w: o.b - o.a - .016, h: 2.084, t: .04, px: k ? o.b : o.a, py: y0, pz: 0, ox: (k ? -1 : 1) * (o.b - o.a) / 2, oz: 0, dir: k ? 1 : -1, open: false,
        cx1: o.a, cx2: o.b, cz1: -.08, cz2: .08, mx: (o.a + o.b) / 2, mz: -.5, label: `${k ? '여' : '남'}자 화장실 문`, floor: f, glassLeaf: true, frosted: true });
      const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 256, 64); g.fillStyle = k ? '#c8283a' : '#1f4fa8'; g.fillRect(0, 0, 64, 64);
      g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 18, 8, 0, 7); g.fill(); if (k) { g.beginPath(); g.moveTo(32, 26); g.lineTo(46, 56); g.lineTo(18, 56); g.closePath(); g.fill(); } else g.fillRect(24, 28, 16, 28);
      g.fillStyle = '#1a1a1a'; g.font = 'bold 28px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(k ? '여자화장실' : '남자화장실', 160, 34);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(.9, .225), new THREE.MeshStandardMaterial({ map: t, roughness: .5 })); m.position.set((o.a + o.b) / 2, y0 + 2.36, -.13); m.rotation.y = Math.PI; root.add(m); });
    [[r.x1, xm, '남'], [xm, r.x2, '여']].forEach(([a, b, g]) => { toiletRoom(a, b, g, f, y0);
      // 천장 형광등 (2등용 1200 × 300, 칸 위 · 세면대 위 3열) — 방 스위치(문 옆 벽, rebuildGame)가 이 회로를 끄고 켠다
      [1.7, 4.0, 6.3].forEach(z => fluor((a + b) / 2, y0 + S.CEIL - .05, z, false));
      const rp = props[props.length - 1]; if (rp && rp.type === 'toilet') rp.swX = g === '남' ? a + .55 : b - .55; });   // 스위치: 출입문 옆 (문 개구부 바깥쪽)
    // 복도측 세면대 (수도 · 배관)
    // 세면대는 화장실 벽(복도 남쪽) 두 문 사이에 — 1층 현관 앞(북쪽 벽)을 막지 않게
    if (opt.bridge && f === 1) {   // 구름다리 출입구 맞은편: 세면대 대신 학교 안내도 · 게시판 · 벤치
      box('lockerM', xm - 1.6, xm + 1.6, y0 + 1.0, y0 + 2.2, -.14, -.104); box('white', xm - 1.5, xm + 1.5, y0 + 1.06, y0 + 2.14, -.16, -.14);
      { const c = document.createElement('canvas'); c.width = 512; c.height = 192; const g = c.getContext('2d'); g.fillStyle = '#f2efe4'; g.fillRect(0, 0, 512, 192); g.fillStyle = '#2a3a4a'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.fillText('서린고등학교 안내도', 256, 46);
        g.strokeStyle = '#2a3a4a'; g.lineWidth = 3; g.strokeRect(40, 70, 432, 46); g.strokeRect(120, 140, 272, 34); g.beginPath(); g.moveTo(256, 116); g.lineTo(256, 140); g.stroke(); g.font = '20px sans-serif'; g.fillText('본관 (1~4층)', 256, 100); g.fillText('별관 (1~3층)', 256, 164); g.fillStyle = '#c02020'; g.fillText('● 현재 위치: 2층 구름다리', 256, 132);
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 1.05), new THREE.MeshStandardMaterial({ map: t, roughness: .7 })); m.position.set(xm, y0 + 1.6, -.17); m.rotation.y = Math.PI; root.add(m); }
      box('wood', xm - 1.0, xm + 1.0, y0 + .42, y0 + .47, -.75, -.35); [xm - .85, xm + .85].forEach(x => box('deskLeg', x - .03, x + .03, y0, y0 + .42, -.7, -.4)); col.push({ x1: xm - 1.0, x2: xm + 1.0, z1: -.78, z2: -.3, y1: y0, y2: y0 + .5 });
    } else {   // 복도: 세면대는 화장실 안으로 — 두 화장실 문 사이 벽에는 학생 게시판
      box('lockerM', xm - 1.5, xm + 1.5, y0 + 1.0, y0 + 2.1, -.14, -.104); box('cork', xm - 1.42, xm + 1.42, y0 + 1.07, y0 + 2.03, -.16, -.14);
      for (let k = 0; k < 6; k++) { if (MAINB) { deco09(8 + (k + f * 3) % 8, xm - 1.15 + k * .45, y0 + 1.45 + (k % 2) * .35, -.165, .3, .4, 'z-'); box('red', xm - 1.16 + k * .45, xm - 1.14 + k * .45, y0 + 1.6 + (k % 2) * .35, y0 + 1.62 + (k % 2) * .35, -.175, -.165); } else box('white', xm - 1.3 + k * .45, xm - 1.0 + k * .45, y0 + 1.25 + (k % 2) * .35, y0 + 1.65 + (k % 2) * .35, -.17, -.16); }   // 9차: 빈 흰 판 → 게시물 아틀라스 (층마다 다른 조합) + 압정
    }

    // 층 분전반 (EPS)
    box('steelG', r.x1 + .3, r.x1 + 1.1, y0 + .6, y0 + 2.0, zN, zN + .23, { solid: true });   // 코어 서쪽 (동쪽은 엘리베이터 승강장)
    props.push({ kind: 'panel', label: `${f + 1}층 분전반`, x: r.x1 + .7, y: y0 + 1.3, z: zN + .3, floor: f });
  }
  // ── 2008년 현재 시점 설비 (정수기 · CCTV · 무인경비 감지기 · 연기감지기 · 비상조명등 · 방송 스피커 · 공중전화 · 실물화상기 · 프로젝터 등) ──
  //   표지 · 게시물은 한 장의 아틀라스 텍스처(atl08)에 모아 병합 지오메트리 하나로 그린다 — 드로콜 몇 개로 끝
  function m08() { if (mat.atl08) return;
    mat.atl08 = M('atl08', () => { const t = canvasTex(1024, 1024, (g) => {
      const T = (s, x, y, font, col = '#111', al = 'center') => { g.font = font; g.fillStyle = col; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y); };
      g.fillStyle = '#ddd'; g.fillRect(0, 0, 1024, 1024);
      // 소화기 표지 (빨간 바탕 '소화기' + 사용 순서)
      g.fillStyle = '#c8161c'; g.fillRect(0, 0, 128, 256); g.fillStyle = '#fff'; g.fillRect(8, 70, 112, 178); T('소화기', 64, 36, 'bold 34px sans-serif', '#fff');
      ['사용방법', '① 안전핀을', '   뽑는다', '② 노즐을 불', '   쪽으로', '③ 손잡이를', '   움켜쥔다', '④ 골고루 쏜다'].forEach((s, i) => T(s, 14, 86 + i * 20, (i ? '' : 'bold ') + '15px sans-serif', '#222', 'left'));
      // 공중전화 (카드 · 동전 겸용)
      g.fillStyle = '#1d4f9c'; g.fillRect(128, 0, 256, 128); T('공중전화', 256, 48, 'bold 52px sans-serif', '#fff'); T('카드 · 동전 겸용', 256, 100, 'bold 24px sans-serif', '#ffe66a');
      // 분실물 보관함
      g.fillStyle = '#f2ead2'; g.fillRect(128, 128, 256, 128); g.strokeStyle = '#7a5a20'; g.lineWidth = 6; g.strokeRect(134, 134, 244, 116); T('분실물 보관함', 256, 172, 'bold 38px sans-serif', '#4a3010'); T('찾아가세요! — 학생부', 256, 222, '22px sans-serif', '#4a3010');
      // 2008년 10월 달력 (10월 1일 = 수요일 · 3일 개천절 — 한글날은 이 무렵 공휴일이 아니었다)
      { const X = 384; g.fillStyle = '#fbfaf6'; g.fillRect(X, 0, 256, 352); g.fillStyle = '#3a6a3a'; g.fillRect(X, 0, 256, 150); T('2008', X + 128, 40, 'bold 30px sans-serif', '#fff'); T('10  October', X + 128, 92, 'bold 40px serif', '#fff'); T('개교 40주년 · 학예제', X + 128, 132, '18px sans-serif', '#e6f0d0');
        ['일', '월', '화', '수', '목', '금', '토'].forEach((d, i) => T(d, X + 20 + i * 36, 166, 'bold 16px sans-serif', i === 0 ? '#c01818' : i === 6 ? '#1838a0' : '#222'));
        for (let d = 1; d <= 31; d++) { const k = d + 2, c = k % 7, r = (k / 7) | 0; T(String(d), X + 20 + c * 36, 194 + r * 30, (d === 10 ? 'bold ' : '') + '17px sans-serif', c === 0 || d === 3 ? '#c01818' : c === 6 ? '#1838a0' : '#222');
          if (d === 10) { g.strokeStyle = '#c01818'; g.lineWidth = 2; g.beginPath(); g.arc(X + 20 + c * 36, 194 + r * 30, 13, 0, 7); g.stroke(); } } }
      // 환경미화: 우리 반 목표 · 칭찬 릴레이 · 독서 마라톤
      const card = (X, Y, w, h, head, hc, lines, bg) => { g.fillStyle = bg; g.fillRect(X, Y, w, h); g.fillStyle = hc; g.fillRect(X, Y, w, 52); T(head, X + w / 2, Y + 27, 'bold 28px sans-serif', '#fff'); lines.forEach((s, i) => T(s, X + 12, Y + 80 + i * 32, '19px sans-serif', '#222', 'left')); };
      card(640, 0, 192, 256, '우리 반 목표', '#d0562a', ['★ 지각 0명 도전', '★ 2학기 성적 올리기', '★ 학예제 합창 1등', '★ 교실 청결 유지', '★ 서로 존중하기'], '#fff6e4');
      card(832, 0, 192, 256, '칭찬 릴레이', '#2a8a5a', ['♥ 분리수거 앞장', '♥ 친구 노트 정리', '♥ 칠판 청소 담당', '♥ 학예제 준비', '  — 10월 둘째 주'], '#eef8ec');
      card(0, 256, 192, 256, '독서 마라톤', '#2a5aa0', [], '#eef2fa');
      for (let r = 0; r < 6; r++) { g.fillStyle = '#c8d2e6'; g.fillRect(14, 334 + r * 28, 164, 2); g.fillStyle = ['#e04040', '#e0a020', '#40a040', '#4070d0', '#a040c0', '#e06080'][r]; g.fillRect(70, 318 + r * 28, 20 + (r * 37 % 90), 12); T(`${r + 1}모둠`, 14, 324 + r * 28, '14px sans-serif', '#223', 'left'); }
      // CCTV 녹화중 안내 스티커
      g.fillStyle = '#ffd21c'; g.fillRect(192, 256, 256, 128); g.fillStyle = '#111'; g.fillRect(192, 256, 256, 10); g.fillRect(192, 374, 256, 10); T('CCTV 녹화중', 320, 304, 'bold 40px sans-serif'); T('24시간 녹화 · 서린고등학교장', 320, 348, '18px sans-serif');
      // 정수기 위생 점검표
      g.fillStyle = '#e8f4fb'; g.fillRect(192, 384, 256, 128); g.fillStyle = '#1a6aa8'; g.fillRect(192, 384, 256, 36); T('정수기 위생 점검표', 320, 403, 'bold 22px sans-serif', '#fff');
      ['필터 교체: 2008. 9. 22', '수질 검사: 적합 (10. 1)', '관리 책임: 행정실'].forEach((s, i) => T(s, 204, 440 + i * 24, '17px sans-serif', '#123', 'left'));
      // 디지털 믹서 액정 · DVD/VHS 콤보 앞판 · 감지기 렌즈
      g.fillStyle = '#0c2a40'; g.fillRect(448, 352, 128, 64); g.fillStyle = '#5ad0ff'; for (let i = 0; i < 12; i++) g.fillRect(456 + i * 9, 410 - (i * 29 % 34) - 6, 6, (i * 29 % 34) + 6); T('SCENE 08 조회방송', 512, 364, '11px sans-serif', '#bfefff');
      g.fillStyle = '#18191c'; g.fillRect(448, 416, 256, 64); g.fillStyle = '#2c2e33'; g.fillRect(456, 426, 100, 12); g.fillRect(588, 426, 100, 12); T('DVD  0:12:48', 470, 460, '14px monospace', '#58f070', 'left'); T('VHS', 640, 460, 'bold 12px sans-serif', '#aaa');
      { const gr = g.createRadialGradient(608, 384, 4, 608, 384, 30); gr.addColorStop(0, '#5a2a2a'); gr.addColorStop(1, '#1a1012'); g.fillStyle = gr; g.fillRect(576, 352, 64, 64); }
    }); return new THREE.MeshStandardMaterial({ map: t, roughness: .75, polygonOffset: true, polygonOffsetFactor: -2 }); });
    mat.led08 = M('led08', () => new THREE.MeshStandardMaterial({ color: 0xff3020, emissive: 0xff1808, emissiveIntensity: 2.2 }));
    mat.dome08 = M('dome08', () => new THREE.MeshStandardMaterial({ color: 0x1c2024, roughness: .08, metalness: .4 }));
    mat.ss08 = M('ss08', () => new THREE.MeshStandardMaterial({ color: 0xc4c8cc, roughness: .28, metalness: .85 }));   // 스테인리스 (우산꽂이 · 공중전화 판)
  }
  // 아틀라스 칸 하나를 붙인 판: ry = 앞면이 보는 방향 (0 = +z), rx = 먼저 x 축으로 눕힘 (-π/2 = 위를 본다)
  function a08(cell, w, h, x, y, z, ry = 0, rx = 0) { m08(); const A = { ext: [0, 0, 128, 256], phone: [128, 0, 256, 128], lost: [128, 128, 256, 128], cal: [384, 0, 256, 352], goal: [640, 0, 192, 256], praise: [832, 0, 192, 256],
      read: [0, 256, 192, 256], cctv: [192, 256, 256, 128], water: [192, 384, 256, 128], mixLcd: [448, 352, 128, 64], dvd: [448, 416, 256, 64], pir: [576, 352, 64, 64] }[cell];
    const [cx, cy, cw, ch] = A, g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (cx + uv.getX(i) * cw) / 1024, 1 - (cy + (1 - uv.getY(i)) * ch) / 1024);
    if (rx) g.rotateX(rx); g.rotateY(ry); g.translate(x, y, z); G('atl08', g); }
  // 돔 CCTV (천장, 반구 스모크 커버 + 흰 받침 + 빨간 LED)
  function dome08(x, yc, z) { m08(); box('white', x - .08, x + .08, yc - .03, yc, z - .08, z + .08); const g = new THREE.SphereGeometry(.065, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2); g.rotateX(Math.PI); g.translate(x, yc - .03, z); G('dome08', g);
    box('led08', x + .045, x + .055, yc - .045, yc - .035, z - .005, z + .005); }
  // 무인경비 적외선 감지기 (벽 위 모서리: 흰 함체 + 검붉은 렌즈 + 빨간 LED) — (nx, nz) 벽에서 나오는 방향
  function pir08(x, y, z, nx, nz) { m08(); const s = .045;
    if (nx) { box('white', Math.min(x, x + nx * .06), Math.max(x, x + nx * .06), y - .07, y + .05, z - s, z + s); a08('pir', .06, .06, x + nx * .062, y - .01, z, nx > 0 ? Math.PI / 2 : -Math.PI / 2); box('led08', Math.min(x, x + nx * .064), Math.max(x, x + nx * .064), y - .06, y - .05, z + .02, z + .03); }
    else { box('white', x - s, x + s, y - .07, y + .05, Math.min(z, z + nz * .06), Math.max(z, z + nz * .06)); a08('pir', .06, .06, x, y - .01, z + nz * .062, nz > 0 ? 0 : Math.PI); box('led08', x + .02, x + .03, y - .06, y - .05, Math.min(z, z + nz * .064), Math.max(z, z + nz * .064)); } }
  // 광전식 연기감지기 (2000년대: 납작한 원반 + 빨간 작동 표시등)
  function smoke08(x, yc, z) { m08(); cyl('white', x, yc - .045, z, .075, .045, .07, 16); box('led08', x + .05, x + .06, yc - .05, yc - .04, z - .005, z + .005); }
  // 비상조명등 (벽부형 2구: 흰 함체 + 양쪽 헤드 + 녹색 충전 LED) — 벽에서 +z 로 나온다
  function emerg08(x, y, z) { box('white', x - .18, x + .18, y - .06, y + .06, z, z + .1);
    [-1, 1].forEach(s => { const g = new THREE.CylinderGeometry(.035, .04, .06, 10); g.rotateX(Math.PI / 2); g.translate(x + s * .12, y - .085, z + .07); G('emergLamp', g); }); box('exitG', x - .01, x + .01, y + .02, y + .035, z + .1, z + .103); }
  // 방송 스피커 (벽 상부, 나무 함 + 검은 그릴) — 벽에서 +z 로 나온다
  function spk08(x, y, z) { box('lockerM', x - .17, x + .17, y - .2, y + .2, z, z + .12); box('rubber', x - .14, x + .14, y - .17, y + .13, z + .12, z + .124); }
  // 복도: 층마다 (교실 칸 기준)
  // ── 복도 생활감 (2008): 북쪽 창 아래 주물 라디에이터(핀 · 밸브 · 배관) · 1층은 창 아래 철제 신발장(칸마다 실내화) · 남쪽 벽 소화기 옆 받침대
  //   북쪽 창 띠(교실 칸 x1+1.5 ~ x2−1.5, 창틀 높이 1.1m) 아래 벽에만 — 엘리베이터 승강장 · 현관 · 소화전(x2−0.95) · 발신기(x2+0.75)와 떨어져 있다. 깊이 0.35m 이하 (복도 3.6m 그대로)
  // ── 6차 복도 장식 (2008): 교실 칸마다 정해진 벽 구획에만 — 문 · 문짝이 밀려 들어가는 자리(앞문 x1+0.65~2.75 · 뒷문 x2−2.75~−0.65) · 창 · 소화전 · 발신기 · 비상벨 자리와 겹치지 않게
  //   남쪽 벽(교실 쪽): 앞 · 뒷문 문짝 사이 3.4m 에 학급 사물함(깊이 0.42m, 고창 1.6m 아래) — 복도 폭 3.5m 중 2.9m 이상 남는다
  //   북쪽 벽(창 쪽): 홀수 칸 창 사이 벽(x2−1.35 ~ −0.65, 소화전 없는 칸)에 표어 · 교훈 액자, 코어 서쪽 칸은 층별 안내도 · 둘째 칸 창 위 행사 현수막
  //   교실 경계 기둥(남쪽) 한 곳에 벽시계 · 양 끝 계단실 앞 전신 거울 · 라디에이터 위 작은 화분(내장 GPU 프리셋은 생략)
  function corridorDecor6(f, y0) {
    const cls = LY.rooms.filter(r => r.kind === 'class'), zw = -S.wall / 2;
    cls.forEach((r, i) => { if (PLAN[f][i] !== 'class') return;
      const xa = r.x1 + 2.8, xb = r.x2 - 2.8, h = 1.2, n = Math.round((xb - xa) / .36), zf = zw - .42;
      box('lockerS', xa, xb, y0, y0 + h, zf, zw, { solid: true }); box('lockerS', xa - .01, xb + .01, y0 + h, y0 + h + .02, zf - .01, zw);
      { const g = new THREE.PlaneGeometry(xb - xa, h), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * n / 8, uv.getY(k) * 3 / 2);
        g.rotateY(Math.PI); g.translate((xa + xb) / 2, y0 + h / 2, zf - .002); G('lockerF', g); }
      for (let q = 0; q < 3; q++) for (let k = 0; k < n; k++) { const x = xa + k * (xb - xa) / n, ya = y0 + q * h / 3; box('alu', x + .055, x + .075, ya + h / 6 - .02, ya + h / 6 + .02, zf - .03, zf); }
      wallDeco.push({ id: 'corrLocker', x1: xa, x2: xb, y1: y0, y2: y0 + h, z1: zf, z2: zw }); });
    const core = LY.rooms.find(r => r.kind === 'core'), guideI = cls.reduce((b, r, i) => (r.x2 <= core.x1 + .01 ? i : b), -1);
    cls.forEach((r, i) => { if (!(i % 2) && i !== guideI) return; const x = r.x2 - 1.0, z = zN + .012;
      if (i === guideI) { if (DX && f === 0) return;   /* 1층은 사진 안내판 모델 B04 (seorinDecorExpansion) */ const names = cls.map((q, j) => roomName(f, j)), bl = opt.label || '본관';
        box('lockerM', x - .42, x + .42, y0 + 1.16, y0 + 1.84, zN, zN + .02);
        const pl = canvasPlane(.78, .62, 390, 310, (g, W, H) => { g.fillStyle = '#f4f2ea'; g.fillRect(0, 0, W, H); g.fillStyle = '#1f4f8a'; g.fillRect(0, 0, W, 48); g.fillStyle = '#fff'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.fillText(`${bl} ${f + 1}층 안내도`, W / 2, 33);
          const n2 = names.length, w = (W - 24) / n2; g.font = '12px sans-serif';
          names.forEach((t, j) => { const px = 12 + j * w; g.fillStyle = j === i ? '#f3d9a0' : '#dfe6ee'; g.fillRect(px + 1, 70, w - 2, 110); g.strokeStyle = '#557'; g.strokeRect(px + 1, 70, w - 2, 110); g.fillStyle = '#222';
            t.split(' · ').forEach((u, k) => u.split(' ').forEach((v, m) => g.fillText(v, px + w / 2, 104 + k * 34 + m * 15))); });
          g.fillStyle = '#c8c4b8'; g.fillRect(12, 182, W - 24, 34); g.fillStyle = '#333'; g.font = 'bold 15px sans-serif'; g.fillText('복  도', W / 2, 204);
          g.fillStyle = '#c82020'; g.beginPath(); g.arc(12 + (i + 1) * w, 199, 7, 0, 7); g.fill(); g.font = 'bold 14px sans-serif'; g.fillText('● 현재 위치', W / 2, 246);
          g.fillStyle = '#1a8a3a'; g.font = '13px sans-serif'; g.fillText('비상시 양 끝 계단 · 녹색 유도등을 따라 대피', W / 2, 276); g.fillStyle = '#666'; g.font = '11px sans-serif'; g.fillText('서린고등학교 행정실 · 2008. 3.', W / 2, 298); }, 'floorGuide:' + bl + f);
        pl.position.set(x, y0 + 1.5, zN + .022); root.add(pl); artAvoid.push({ x, z: zN, y: y0 + 1.5, r: .5 }); return; }
      const k = (i + f) % 3, T = [['교  훈', MOTTO08], ['이 달의 표어', '바른 말 고운 말, 서로 웃는 학교'], ['생활 목표', '시간을 지키는 사람이 미래를 지킨다']][k];
      box('lockerM', x - .36, x + .36, y0 + 1.26, y0 + 1.76, zN, zN + .025);
      const pl = canvasPlane(.66, .44, 330, 220, (g, W, H) => { g.fillStyle = k ? '#f6f1df' : '#fbf8ef'; g.fillRect(0, 0, W, H); g.strokeStyle = '#b89a50'; g.lineWidth = 3; g.strokeRect(9, 9, W - 18, H - 18); g.textAlign = 'center';
        g.fillStyle = '#7a1a1a'; g.font = 'bold 30px serif'; g.fillText(T[0], W / 2, 70); g.fillStyle = '#1a1a1a'; g.font = (k ? 'bold 21px' : 'bold 34px') + ' serif'; g.fillText(T[1], W / 2, 135); g.fillStyle = '#777'; g.font = '14px serif'; g.fillText('서린고등학교', W / 2, 188); }, 'frame6:' + k);
      pl.position.set(x, y0 + 1.51, zN + .027); root.add(pl); artAvoid.push({ x, z: zN, y: y0 + 1.51, r: .45 }); });
    if (cls.length > 1) { const r = cls[1], xm = (r.x1 + r.x2) / 2, bl = opt.label || '본관';
      const txt = bl === '별관' ? ['동아리 신입 부원 모집', '밴드부 · 사진부 · 미술부 — 10월 말까지 동아리실로'] : [['제41회 서린 학예제', '10. 15(수) ~ 17(금) · 강당 · 본관 4층 복도 전시'], ['2008 가을 체육대회', '10. 24(금) · 운동장 · 반별 계주 · 줄다리기'], ['2009학년도 수능 11. 13(목)', '3학년 여러분, 끝까지 힘내세요!'], ['학예제 사진 전시', '사진부 · 미술부 작품 — 4층 복도 10. 15 ~ 17']][f] || ['서린고등학교', ''];
      const pl = canvasPlane(3.2, .26, 1024, 84, (g, W, H) => { g.fillStyle = '#f8f6f0'; g.fillRect(0, 0, W, H); g.fillStyle = f === 2 && bl !== '별관' ? '#b01818' : '#1f3f8a'; g.fillRect(0, 0, 14, H); g.fillRect(W - 14, 0, 14, H);
        g.textAlign = 'center'; g.font = 'bold 40px sans-serif'; g.fillText(txt[0], W / 2, 42); g.fillStyle = '#333'; g.font = '22px sans-serif'; g.fillText(txt[1], W / 2, 74); }, 'banner6:' + bl + f);
      pl.position.set(xm, y0 + 2.48, zN + .015); root.add(pl); [-1.6, 1.6].forEach(d => box('rubber', xm + d - .01, xm + d + .01, y0 + 2.35, y0 + 2.62, zN, zN + .02)); }
    if (cls.length > 2) mdl('wall_clock', cls[1].x2, y0 + 2.34, -.262 - .004, Math.PI);   // 교실 경계 기둥 남쪽 면 (앞문 위 실명판 0.4m 옆)
    mat.mirror6 = M('mirror6', () => new THREE.MeshStandardMaterial({ color: 0xc9d2d8, roughness: .12, metalness: .55 }));   // 전신 거울 (스테인리스 판재가 줄무늬 반사로 환기구처럼 보이던 것)
    LY.rooms.filter(r => r.kind === 'stair').forEach(r => { const xi = r.x1 < 0 ? r.x2 : r.x1, sd = r.x1 < 0 ? -1 : 1, x = xi + sd * 1.9;   // 계단실 방화문 문짝(경계 ~ ±1.22m) 밖, 창(턱 1.5m) 아래
      box('alu', x - .33, x + .33, y0 + .27, y0 + 1.46, zN, zN + .025); box('mirror6', x - .3, x + .3, y0 + .3, y0 + 1.43, zN + .025, zN + .03);
      artAvoid.push({ x, z: zN, y: y0 + .9, r: .45 }); wallDeco.push({ id: 'mirror', x1: x - .33, x2: x + .33, y1: y0 + .27, y2: y0 + 1.46, z1: zN, z2: zN + .03 }); });
    if (LITE) return;
    cls.forEach((r, i) => { const xm = (r.x1 + r.x2) / 2; if ((i + f) % 2 || Math.abs(xm - .7 - ELX) < 1.6) return;
      [xm - 1.55, xm - 1.05].forEach((x, k) => { cl(new THREE.CylinderGeometry(.06, .045, .1, 8), 0xa8562a, x, y0 + .82, zN + .1); cl(new THREE.SphereGeometry(.08 + k * .02, 7, 5), k ? 0x3e7a32 : 0x5a8a3a, x, y0 + .92 + k * .02, zN + .1); }); });
  }
  // ── 7차: 사용 흔적 (2008년 10월 밤 · 손전등) — 떼어 낸 게시물의 테이프 자국 · 압정 구멍 · 햇빛에 덜 바랜 네모, 찢긴 포스터 귀퉁이,
  //   문 앞 바닥 신발 자국 · 문틀 손때 · 걷어찬 고무 자국 · 칠판 아래 분필 가루 · 의자 등받이에 쓸린 띠 · 모서리 페인트 까짐,
  //   창가 천장 누수 얼룩 · 라디에이터 밑 녹물 · 복도 가운데 닳은 왁스 길. 아틀라스 한 장(4×4 칸) + 층마다 병합 판 하나 (드로콜 1개/층)
  //   내장 GPU 프리셋(LITE)은 천장 얼룩 · 왁스 길 · 의자 띠를 빼고 문 주변만 남긴다. 상호작용 · 이야기 소품 자리는 피한다 (바닥 · 벽면만, 아주 옅게)
  function traces08(f, y0) {
    if (!mat.trc) mat.trc = M('trc08', () => { const cv0 = document.createElement('canvas'); cv0.width = cv0.height = 1024; const g = cv0.getContext('2d'), C = 256;
      let sd = 9001; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
      // 8차: 6×6 칸 (칸 170px, 그림은 256 좌표로 그려 줄여 넣음) · 흔적 종류마다 변형 3개 (분필 · 의자 띠는 1개) — 같은 그림 함수를 다른 씨앗 · 변형 번호 v 로 다시 그린다
      const S6 = 1024 / 6; let v = 0; const cell = (k, fn) => { for (v = 0; v < TRC_N[k]; v++) { const s = TRC_SLOT[k] + v; sd = 9001 + k * 7919 + v * 104729; r(); g.save(); g.translate((s % 6) * S6, ((s / 6) | 0) * S6); g.beginPath(); g.rect(0, 0, S6, S6); g.clip(); g.scale(S6 / C, S6 / C);
        if (v && ![6, 8, 10].includes(k)) { g.translate(C / 2, C / 2); g.rotate(v * 1.3); g.scale(v === 1 ? .85 : 1.1, v === 1 ? 1.1 : .8); g.translate(-C / 2, -C / 2); } fn(); g.restore(); } };
      const soft = (x, y, rad, col, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); };
      cell(0, () => {   // 떼어 낸 게시물: 덜 바랜 네모 + 누런 테이프 자국 네 귀 + 압정 구멍
        g.fillStyle = 'rgba(255,252,240,.22)'; g.fillRect(28, 34, 200, 188); g.strokeStyle = 'rgba(120,100,70,.25)'; g.lineWidth = 2; g.strokeRect(28, 34, 200, 188);
        [[28, 34, -.5], [228, 34, .5], [28, 222, .5], [228, 222, -.5], [128, 34, 0]].filter((q, j) => v === 1 ? j === 0 || j === 4 || j === 3 : v === 2 ? true : j < 4).forEach(([x, y, a]) => { g.save(); g.translate(x, y); g.rotate(a + (r() - .5) * .3); g.fillStyle = 'rgba(190,160,86,.6)'; g.fillRect(-22, -8, 44, 16); g.fillStyle = 'rgba(90,70,30,.18)'; g.fillRect(-22, -8, 44, 2); g.restore(); });
        for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(30,25,20,.55)'; g.beginPath(); g.arc(40 + r() * 176, 30 + r() * 30, 1.6, 0, 7); g.fill(); } });
      cell(1, () => {   // 찢긴 포스터 귀퉁이 + 스테이플러 심
        g.fillStyle = 'rgba(236,226,196,.9)'; g.beginPath(); g.moveTo(10, 10); g.lineTo(150, 10); for (let t = 0; t <= 1; t += .1) g.lineTo(150 - t * 140 + (r() - .5) * 14, 10 + t * 150 + (r() - .5) * 14); g.closePath(); g.fill();
        g.fillStyle = 'rgba(200,40,40,.5)'; g.fillRect(14, 14, 120, 8); g.strokeStyle = 'rgba(150,150,155,.9)'; g.lineWidth = 3; g.beginPath(); g.moveTo(30, 34); g.lineTo(52, 30); g.stroke();
        g.fillStyle = 'rgba(196,168,96,.35)'; g.fillRect(170, 170, 50, 16); });
      cell(2, () => {   // 바닥 신발 · 고무 자국 (짧게 휜 검은 줄)
        for (let i = 0; i < 26; i++) { const x = r() * C, y = r() * C, L = 10 + r() * 40, a = r() * 6.3; g.strokeStyle = `rgba(18,16,14,${.3 + r() * .35})`; g.lineWidth = 2 + r() * 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * L * .6 + 6, y + Math.sin(a) * L * .6, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }
        for (let i = 0; i < 8; i++) soft(r() * C, r() * C, 30 + r() * 30, '50,42,32', .2); });
      cell(3, () => { for (let i = 0; i < 22; i++) soft(60 + r() * 136, 30 + r() * 196, 14 + r() * 26, '62,50,38', .2 + r() * .12); });   // 손때 (회갈색 번짐)
      cell(4, () => { soft(128, 128, 120, '235,235,225', .38); for (let i = 0; i < 1600; i++) { const y = 128 + (r() - .5) * (r() * 220); g.fillStyle = `rgba(245,245,238,${.3 + r() * .5})`; g.fillRect(r() * C, y, 1 + r() * 2, 1 + r() * 2); } });   // 분필 가루
      cell(5, () => {   // 천장 누수 얼룩: 번진 갈색 + 진한 테두리 몇 겹
        soft(128, 128, 115, '130,92,44', .5); for (let k = 0; k < 3; k++) { g.strokeStyle = `rgba(120,80,40,${.25 - k * .06})`; g.lineWidth = 3 - k * .6; g.beginPath(); const R = 70 + k * 22; for (let t = 0; t <= 6.3; t += .2) { const q = R + Math.sin(t * 3 + k) * 10 + (r() - .5) * 6; g.lineTo(128 + Math.cos(t) * q, 128 + Math.sin(t) * q); } g.closePath(); g.stroke(); } });
      cell(6, () => { for (let i = 0; i < 10; i++) { const x = 40 + r() * 176, L = 80 + r() * 150, w = 4 + r() * 10, gr = g.createLinearGradient(0, 0, 0, L); gr.addColorStop(0, 'rgba(150,72,22,.85)'); gr.addColorStop(1, 'rgba(150,72,22,0)'); g.fillStyle = gr; g.fillRect(x - w / 2, 0, w, L); } soft(128, 30, 110, '140,66,22', .5); soft(128 + (r() - .5) * 80, 90, 50, '110,50,18', .45); });   // 녹물 줄
      cell(7, () => { for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(150,145,135,${r() * .35})`; g.fillRect(r() * C, r() * C, 1 + r() * 2, 1 + r() * 2); } soft(128, 128, 140, '140,135,125', .18); });   // 먼지
      cell(8, () => { const gr = g.createLinearGradient(0, 0, 0, C); gr.addColorStop(0, 'rgba(50,45,38,0)'); gr.addColorStop(.5, 'rgba(40,36,30,.26)'); gr.addColorStop(1, 'rgba(50,45,38,0)'); g.fillStyle = gr; g.fillRect(0, 0, C, C);   // 왁스 길 (발길로 닳아 칙칙한 가운데 띠)
        for (let i = 0; i < 60; i++) { const y = 70 + r() * 116; g.strokeStyle = `rgba(30,26,20,${.03 + r() * .06})`; g.lineWidth = 1 + r() * 3; g.beginPath(); g.moveTo(-5, y); g.lineTo(C + 5, y + (r() - .5) * 8); g.stroke(); } });
      cell(9, () => { for (let i = 0; i < 7; i++) { const x = 30 + r() * 196, y = 30 + r() * 196; g.fillStyle = 'rgba(150,150,145,.75)'; g.strokeStyle = 'rgba(60,55,50,.5)'; g.lineWidth = 1.5; g.beginPath(); for (let t = 0; t < 6.3; t += .9) { const q = 6 + r() * 16; g.lineTo(x + Math.cos(t) * q, y + Math.sin(t) * q); } g.closePath(); g.fill(); g.stroke(); } });   // 페인트 까짐
      cell(10, () => { for (let i = 0; i < 30; i++) { const x = r() * C, y = 60 + r() * 140; g.strokeStyle = `rgba(15,15,15,${.3 + r() * .4})`; g.lineWidth = 2 + r() * 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 + r() * 30, y + (r() - .5) * 10); g.stroke(); } });   // 걷어찬 고무 자국
      cell(11, () => { const gr = g.createLinearGradient(0, 0, 0, C); gr.addColorStop(0, 'rgba(80,70,58,0)'); gr.addColorStop(.5, 'rgba(70,60,48,.3)'); gr.addColorStop(1, 'rgba(80,70,58,0)'); g.fillStyle = gr; g.fillRect(0, 0, C, C);   // 의자 등받이 쓸린 띠
        for (let i = 0; i < 40; i++) { const y = 90 + r() * 76; g.strokeStyle = `rgba(40,35,28,${.06 + r() * .1})`; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(r() * C, y); g.lineTo(r() * C, y + (r() - .5) * 4); g.stroke(); } });
      cell(12, () => { for (let i = 0; i < 14; i++) soft(60 + r() * 136, 60 + r() * 136, 8 + r() * 12, '60,50,40', .2); });   // 손가락 자국 (스위치 · 손잡이 주변)
      const t = new THREE.CanvasTexture(cv0); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      return new THREE.MeshStandardMaterial({ map: t, transparent: true, vertexColors: true, depthWrite: false, roughness: .9, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); });
    const key = 'trc' + f; mat[key] = mat.trc; const ANX = opt.label === '별관' ? 977 : 0;
    // 8차: 방(칸)마다 다른 씨앗 (층 · 칸 번호 · 건물) — 같은 흔적이 교실마다 똑같이 반복되던 것
    const seeded = n => { let s = (n * 2654435761 >>> 0) % 2147483646 + 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
    let rnd = seeded(7 + f * 131 + ANX);
    // k: 흔적 종류 · w,h: 크기 · face: '+z'|'-z'|'+x'|'-x'|'up'|'dn' · rot: 판 안에서 돌림 · o.v: 변형 (없으면 무작위) · o.a: 불투명도 (꼭짓점 알파)
    const dec = (k, w, h, face, x, y, z, rot = 0, o = {}) => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv, v = o.v ?? ((rnd() * TRC_N[k]) | 0), s = TRC_SLOT[k] + Math.min(v, TRC_N[k] - 1), cx = s % 6, cy = (s / 6) | 0, fl = rnd() < .5;
      for (let i = 0; i < uv.count; i++) { const u = fl ? 1 - uv.getX(i) : uv.getX(i); uv.setXY(i, (cx + .01 + u * .98) / 6, 1 - (cy + 1) / 6 + (.01 + uv.getY(i) * .98) / 6); }   // 좌우 뒤집기도 섞는다
      const a = Math.max(.15, Math.min(1, o.a ?? 1)), n = uv.count, ca = new Float32Array(n * 4); for (let i = 0; i < n; i++) ca.set([1, 1, 1, a], i * 4); g.setAttribute('color', new THREE.BufferAttribute(ca, 4));
      if (rot) g.rotateZ(rot);
      if (face === 'up') g.rotateX(-Math.PI / 2); else if (face === 'dn') g.rotateX(Math.PI / 2); else if (face === '-z') g.rotateY(Math.PI); else if (face === '+x') g.rotateY(Math.PI / 2); else if (face === '-x') g.rotateY(-Math.PI / 2);
      g.translate(x, y, z); G(key, g); };
    const cz = -S.wall / 2 - .012 - .004, fy = y0 + .006 + .004;   // 복도 쪽 벽면 · 복도 바닥
    const cls = LY.rooms.filter(r => r.kind === 'class');
    let prevSp = -1;
    cls.forEach((r, i) => { const type = PLAN[f][i]; if (!type || type.startsWith('toilet') || type === 'bcast' || type === 'storage') return;
      rnd = seeded(1000 + f * 97 + i * 13 + ANX);
      const x1 = r.x1 + S.wall / 2, x2 = r.x2 - S.wall / 2, zi = S.wall / 2 + .012 + .004, zw = zS - .013 - .004, ix = x1 + .012 + .004, ex = x2 - .012 - .004;
      // 방 성격: 0 깔끔 · 1 큰 누수 얼룩 · 2 테이프 자국 많음 · 3 바닥 신발 자국 많음 · 4 손때 · 먼지 — 이웃 칸과 겹치지 않게
      let sp = (rnd() * 5) | 0; if (sp === prevSp) sp = (sp + 1 + ((rnd() * 4) | 0)) % 5; prevSp = sp;
      let wear = .3 + (type === 'class' ? f * .2 : .1) + rnd() * .3; if (sp === 0) wear *= .5;   // 3학년(3층) 교실이 가장 닳았다
      const A = (b = .6) => b + (1 - b) * wear * (.7 + rnd() * .6), W = p => rnd() < p;
      // 문 두 짝: 안팎 바닥 신발 자국 · 문틀 옆 손때 · 아래 고무 자국 (있고 없음 · 크기 · 진하기 모두 방마다)
      [[r.x1 + .7, r.x1 + 1.7], [r.x2 - 1.7, r.x2 - .7]].forEach(([a, b], k) => { const m = (a + b) / 2, sc = .7 + rnd() * .7;
        if (W(.45 + wear * .55)) dec(2, 1.1 * sc, .8 * sc, 'up', m + (rnd() - .5) * .4, fy, -.55 - rnd() * .2, rnd() * 6.3, { a: A() });
        if (type === 'class' && W(.4 + wear * .6)) dec(2, 1.0 * sc, .7 * sc, 'up', m + (rnd() - .5) * .4, y0 + .024, .55 + rnd() * .25, rnd() * 6.3, { a: A() });
        if (W(.3 + wear * .7)) dec(3, .16, .4 + rnd() * .2, '-z', k ? a - .14 : b + .14, y0 + .95 + rnd() * .2, cz, 0, { a: A(.5) });
        if (W(.3 + wear * .7) || sp === 4) dec(3, .14, .36 + rnd() * .2, '+z', k ? a - .14 : b + .14, y0 + .95 + rnd() * .2, zi, 0, { a: A(sp === 4 ? .9 : .5) });
        if (W(wear)) dec(10, .35 + rnd() * .3, .14, '-z', k ? a - .3 - rnd() * .3 : b + .3 + rnd() * .3, y0 + .18 + rnd() * .06, cz, (rnd() - .5) * .2, { a: A() }); });
      if (W(.3 + wear * .7)) dec(12, .16, .16, '+z', r.x1 + 1.95, y0 + 1.3, zi, 0, { a: A() });   // 앞문 옆 스위치 언저리 손가락 자국
      // 복도 쪽 벽: 찢긴 포스터 귀퉁이 · 페인트 까짐 (개수 · 자리 방마다)
      if (W(.25 + wear * .5)) dec(1, .18 + rnd() * .1, .18 + rnd() * .1, '-z', r.x1 + 1.95 + rnd() * .3, y0 + 1.3 + rnd() * .3, cz, (rnd() - .5) * .8, { a: A(.7) });
      for (let n = Math.round(wear * 2 + rnd()), q = 0; q < n; q++) dec(9, .1 + rnd() * .1, .2 + rnd() * .15, '-z', q ? r.x1 + 2.4 + rnd() * (r.x2 - r.x1 - 4.6) : r.x2 - .2, y0 + .5 + rnd() * .9, cz, (rnd() - .5) * .3, { a: A() });
      // 교실 안: 떼어 낸 게시물 · 테이프 자국 (테이프 방은 여러 장)
      const nT = 1 + ((rnd() * (1 + wear * 2)) | 0) + (sp === 2 ? 4 : 0);
      for (let q = 0; q < nT; q++) { const pick = q % 3, s2 = .6 + rnd() * .6, ro = (rnd() - .5) * .25;
        if (pick === 0) dec(0, .5 * s2, .42 * s2, '-x', ex, y0 + 2.45 + rnd() * .4, zi + .6 + rnd() * (zw - zi - 1.2), ro, { a: A(.7) });   // 뒷벽 위
        else if (pick === 1) dec(0, .36 * s2, .3 * s2, '+z', x1 + 1.95 + rnd() * .2, y0 + 1.1 + rnd() * .25, zi, ro, { a: A(.7) });   // 앞문 옆 벽
        else dec(0, .4 * s2, .34 * s2, '+z', x1 + 3 + rnd() * (x2 - x1 - 5), y0 + 1.05 + rnd() * .3, zi, ro, { a: A(.7) }); }   // 복도 쪽 안벽 (상부 고창 아래 — 예전엔 유리 위에 찍혔다)
      if (type === 'class') { dec(4, 3.4 + rnd() * 1.2, .35 + rnd() * .25, 'up', ix + .26 + rnd() * .08, y0 + .204, (S.wall / 2 + zS) / 2 + (rnd() - .5) * .5, Math.PI / 2, { a: .55 + wear * .5 });   // 칠판 아래 분필 가루 (교단 위)
        if (!LITE && W(.35 + wear * .65)) { const L = (x2 - x1 - 4.5) * (.5 + rnd() * .5); dec(11, L, .16 + rnd() * .08, '+z', x1 + 3 + L / 2 + rnd() * (x2 - x1 - 4.5 - L), y0 + .8 + rnd() * .05, zi, 0, { a: A(.5) }); } }   // 의자 등받이에 쓸린 띠
      for (let n = sp === 3 ? 5 : (wear * 2.5) | 0, q = 0; q < n; q++) dec(2, .6 + rnd() * .5, .5 + rnd() * .4, 'up', x1 + 1.5 + rnd() * (x2 - x1 - 3), y0 + .024, zi + 1 + rnd() * (zw - zi - 2), rnd() * 6.3, { a: A(.5) });   // 통로 바닥 신발 자국
      for (let k = 0; k < 4; k++) if (W(.3 + wear * .6)) dec(6, .26 + rnd() * .14, .3 + rnd() * .14, 'up', x1 + 1.6 + k * 2 + (rnd() - .5) * .6, y0 + .024, zS - .3, Math.PI + (rnd() - .5) * .5, { a: A(.75) });   // 라디에이터 바로 밑 바닥 녹물 (더 진하게 — 예전엔 거의 안 보였다)
      if (!LITE && (sp === 1 || W(wear * .6))) { const big = sp === 1, s3 = big ? 1.8 + rnd() * .8 : .8 + rnd() * .5; dec(5, s3, s3 * (.7 + rnd() * .4), 'dn', x1 + 1.5 + rnd() * (x2 - x1 - 3), y0 + S.CEIL - .004, zS - (big ? 1.2 : .7) - rnd() * .4, rnd() * 6.3, { a: big ? 1 : A() }); }   // 창가 천장 누수 얼룩 (큰 얼룩 방)
      if (W(.35 + wear * .6) || sp === 4) dec(7, .4 + rnd() * .3, .4 + rnd() * .3, '-x', ex, y0 + 2.95, rnd() < .5 ? zw - .4 : zi + .4, 0, { a: A() });   // 뒷벽 높은 구석 먼지
      if (sp === 4) dec(7, .6, .4, '+z', x2 - .6, y0 + 2.95, zi, 0, { a: .8 });
    });
    // 복도: 칸(베이)마다 다른 씨앗 — 왁스 길 진하기 · 끊김, 북쪽 벽 테이프 자국, 창가 천장 얼룩, 바닥 신발 자국
    if (!LITE) for (let x = -LY.L / 2 + 2, b = 0; x < LY.L / 2 - 2; x += 3.9, b++) { rnd = seeded(5000 + f * 61 + b * 7 + ANX); if (rnd() < .15) continue; dec(8, 3.6 + rnd() * .6, 1.2 + rnd() * .6, 'up', x + 1.95, fy - .001, zN / 2 + .1 + (rnd() - .5) * .3, (rnd() - .5) * .06, { a: .5 + rnd() * .5 }); }
    const zn = zN + .012 + .005;
    cls.forEach((r, i) => { rnd = seeded(8000 + f * 53 + i * 11 + ANX);
      for (let q = 0, n = 1 + ((rnd() * 2.2) | 0); q < n; q++) dec(0, .3 + rnd() * .2, .36 + rnd() * .2, '+z', r.x2 + .3 + q * .5 + (rnd() - .5) * .1, y0 + 1.9 + rnd() * .3, zn, (rnd() - .5) * .2, { a: .6 + rnd() * .4 });
      if (!LITE && rnd() < .55) dec(5, .8 + rnd() * .6, .6 + rnd() * .4, 'dn', (r.x1 + r.x2) / 2 + (rnd() - .5) * 3, y0 + S.CEIL - .004, zN + .55, rnd() * 6.3, { a: .6 + rnd() * .4 });
      if (rnd() < .5) dec(2, .9, .7, 'up', (r.x1 + r.x2) / 2 + (rnd() - .5) * 2.5, fy, zN / 2 + (rnd() - .5) * 1.2, rnd() * 6.3, { a: .5 + rnd() * .4 }); });
  }
  function corridorClutter(f, y0) {
    if (LITE) return;
    LY.rooms.filter(r => r.kind === 'class').forEach((r, i) => { const xm = (r.x1 + r.x2) / 2, h = k => hsh(xm, f, k), zw = zN + .02;
      if (Math.abs(xm - .7 - ELX) < 1.6) return;
      { const a = xm - 1.9, n = 14; for (let k = 0; k < n; k++) clBox(.06, .58, .1, 0xc8c4b4, a + k * .085, y0 + .16, zw + .07);   // 라디에이터 핀
        clBox(n * .085, .03, .03, 0xb8b4a4, a + (n - 1) * .0425, y0 + .74, zw + .05); clBox(n * .085, .03, .03, 0xb8b4a4, a + (n - 1) * .0425, y0 + .18, zw + .05);
        clBox(.03, .16, .03, 0x9a9888, a - .08, y0, zw + .06); clBox(.03, .16, .03, 0x9a9888, a + n * .085, y0, zw + .06); cl(new THREE.CylinderGeometry(.03, .03, .05, 8), 0x8a2a1a, a - .08, y0 + .78, zw + .07);
        col.push({ x1: a - .1, x2: a + n * .085 + .02, z1: zN, z2: zN + .2, y1: y0, y2: y0 + .8 }); wallDeco.push({ id: 'radiator', x1: a - .1, x2: a + n * .085, y1: y0, y2: y0 + .8, z1: zN, z2: zN + .2 }); }
      if (f === 0) { const a = xm + .1, W = 1.6, D = .32, H = .95;   // 1층 신발장 (회색 철제 · 4단 × 5칸 · 칸마다 실내화 · 운동화)
        clBox(W, .02, D, 0x8a9094, a + W / 2, y0 + H - .02, zw + D / 2); clBox(.02, H, D, 0x8a9094, a, y0, zw + D / 2); clBox(.02, H, D, 0x8a9094, a + W, y0, zw + D / 2); clBox(W, H, .02, 0x7a8084, a + W / 2, y0, zw + .01);
        for (let q = 0; q < 4; q++) clBox(W, .015, D, 0x8a9094, a + W / 2, y0 + .02 + q * .23, zw + D / 2);
        for (let c = 1; c < 5; c++) clBox(.012, H, D, 0x8a9094, a + c * W / 5, y0, zw + D / 2);
        for (let q = 0; q < 4; q++) for (let c = 0; c < 5; c++) { const g = h(10 + q * 5 + c); if (g < .25) continue; const sx = a + (c + .5) * W / 5, col2 = g < .7 ? 0xece8dc : [0x2a3a6a, 0x1c1c1c, 0xc8c8c8][(g * 30 | 0) % 3];
          clBox(.09, .05, .25, col2, sx - .05, y0 + .035 + q * .23, zw + .16, (g - .5) * .2); clBox(.09, .05, .25, col2, sx + .05, y0 + .035 + q * .23, zw + .16, (g - .5) * .1); if (g < .7) clBox(.08, .012, .1, 0x2a5ab0, sx - .05, y0 + .085 + q * .23, zw + .22); }
        col.push({ x1: a, x2: a + W, z1: zN, z2: zN + .36, y1: y0, y2: y0 + H }); wallDeco.push({ id: 'shoeLocker', x1: a, x2: a + W, y1: y0, y2: y0 + H, z1: zN, z2: zN + .36 }); }
      // 앞문 옆 복도 게시판 쪽지: 코르크 판 대신 벽에 붙은 색 쪽지 (압정 · 2~3장) — 6차: 기둥 미장(경계 ±0.262m) 밖 x1+0.34 부터 (예전 0.2m: 쪽지 절반이 기둥 속)
      for (let k = 0; k < 2 + (h(40) * 2 | 0); k++) { const x = r.x2 + .34 + k * .11 + h(41 + k) * .03, y = y0 + 1.9 + (h(45 + k) - .5) * .12; cl(new THREE.PlaneGeometry(.1, .14), [0xf4e890, 0xf0c8d8, 0xc8e4f0, 0xf4f2ea][(h(50 + k) * 4) | 0], x, y, -S.wall / 2 - .008, Math.PI, (h(55 + k) - .5) * .2); cl(new THREE.SphereGeometry(.007, 5, 4), 0xc82020, x, y + .055, -S.wall / 2 - .012); }
    });
  }
  function era08Corridor(f, y0) {
    const yc = y0 + S.CEIL, cls = LY.rooms.filter(r => r.kind === 'class');
    cls.forEach((r, i) => {
      a08('ext', .16, .32, r.x1 + .35, y0 + 1.02, -S.wall / 2 - .006, Math.PI);   // 소화기 위 표지
      smoke08(r.x1 + 2.2, yc, zN + .9);
      emerg08(r.x2 - .95, y0 + 2.62, zN);   // 소화전 위 (북쪽 벽, 기둥 옆)
      if (i % 2) spk08(r.x2, y0 + 2.62, zN);
      if (i % 3 === 0) pir08(r.x1 + .3, yc - .12, zN, 0, 1);
    });
    if (opt.label === '별관' && cls.length) {   // 별관: 특별실 이용 수칙 게시판 (층마다 계단 쪽 첫 실 옆 복도 벽 · 방 경계 — 예전엔 상부 고창 유리 위에 걸려 있었다)
      const r = cls[0], x = r.x2, rules = ['1. 특별실은 담당 선생님 허락 후 이용합니다.', '2. 실험 · 실습 기구는 제자리에 정리합니다.', '3. 가스 · 수도 · 전원을 끄고 나갑니다.', '4. 음식물 반입을 금지합니다.', '5. 마지막 사용자는 창문을 잠급니다.'];
      box('alu', x - .46, x + .46, y0 + 1.22, y0 + 2.08, -S.wall / 2 - .025, -S.wall / 2);
      const pl = canvasPlane(.88, .82, 352, 328, (g, W, H) => { g.fillStyle = '#f6f3ea'; g.fillRect(0, 0, W, H); g.fillStyle = '#1f4f8a'; g.fillRect(0, 0, W, 58); g.fillStyle = '#fff'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.fillText('특별실 이용 수칙', W / 2, 41);
        g.fillStyle = '#222'; g.textAlign = 'left'; g.font = '17px sans-serif'; rules.forEach((t, i) => g.fillText(t, 14, 98 + i * 40)); g.fillStyle = '#666'; g.font = '15px sans-serif'; g.textAlign = 'right'; g.fillText('서린고등학교 교무부 · 2008. 3.', W - 12, H - 14); }, 'anxRules');
      pl.position.set(x, y0 + 1.65, -S.wall / 2 - .027); pl.rotation.y = Math.PI; root.add(pl); }
    // 계단실 층 착지 천장 돔 CCTV — 바로 위 슬래브에서 짧은 파이프로 내려온다
    LY.rooms.filter(r => r.kind === 'stair').forEach(r => { const x = (r.x1 + r.x2) / 2, yt = y0 + S.FH - S.slab; box('white', x - .012, x + .012, yc, yt, zN + 1.0 - .012, zN + 1.0 + .012); dome08(x, yc, zN + 1.0); pir08(r.x1 < 0 ? r.x2 - .12 : r.x1 + .12, yc - .12, zN, 0, 1); });
    // 중앙 계단 앞: 정수기 (복도 남쪽 벽, 화장실 문 · 계단 입구 사이) + 위생 점검표 · 돔 CCTV
    if (csR) { const x = csR.x1 - .55; mdl('sf_water_cooler', x, y0, -.42, Math.PI); col.push({ x1: x - .27, x2: x + .27, z1: -.68, z2: -.12, y1: y0, y2: y0 + 1.32 });   // 기둥(csR.x1 ± .25) 옆 (예전 csR.x1 - .3: 기둥 속 9cm)
      a08('water', .34, .17, x, y0 + 1.62, -S.wall / 2 - .006, Math.PI);
      dome08((csR.x1 + csR.x2) / 2, yc, -1.0); }
    // 복도 양 날개 돔 CCTV
    if (cls.length >= 4) [cls[1], cls[cls.length - 2]].forEach(r => dome08(r.x1 + 2.2, yc, zN + 2.2));
  }
  // 1층 중앙 현관 홀: 돔 CCTV · 녹화 안내 · 카드/동전 공중전화 2대 · 우산꽂이 · 분실물 보관함 · 감지기
  function era08Hall(r, lx, y0) {
    const yc = y0 + S.CEIL, ex = r.x2 - S.wall / 2, wx = lx + S.wall / 2;
    dome08((lx + r.x2) / 2, yc, 8.4); dome08((lx + r.x2) / 2, yc, 1.2); pir08(ex - .01, yc - .12, zS - .45, -1, 0);
    a08('cctv', .36, .18, wx + .006, y0 + 1.75, 8.2, Math.PI / 2);
    // 공중전화: 동쪽 벽 (신발장 남쪽), 스테인리스 판 + 본체 2대 (노란 카드식 · 회색 동전식)
    box('ss08', ex - .02, ex, y0 + .8, y0 + 1.95, 5.55, 6.95); a08('phone', .6, .3, ex - .022, y0 + 2.12, 6.25, -Math.PI / 2);
    [[5.9, 'recycY'], [6.6, 'crt']].forEach(([z, k]) => { box(k, ex - .2, ex - .02, y0 + 1.05, y0 + 1.72, z - .17, z + .17); box('rubber', ex - .23, ex - .2, y0 + 1.42, y0 + 1.66, z - .07, z + .03); box('screen', ex - .205, ex - .2, y0 + 1.5, y0 + 1.58, z + .06, z + .14);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) box('white', ex - .205, ex - .2, y0 + 1.12 + i * .06, y0 + 1.16 + i * .06, z + .04 + j * .035, z + .07 + j * .035); });
    box('rubber', ex - .3, ex - .02, y0 + .88, y0 + .9, 5.65, 6.85); col.push({ x1: ex - .3, x2: ex, z1: 5.55, z2: 6.95, y1: y0 + .85, y2: y0 + 1.95 });   // 전화번호부 받침
    // 우산꽂이 (스테인리스 원통 · 우산 몇 개) — 남쪽 출입문 옆 동쪽 구석
    { const x = ex - .3, z = zS - 1.0; cyl('ss08', x, y0, z, .17, .55, .17, 16);
      [['recycB', .06, .04], ['red', -.05, .05], ['rubber', 0, -.07], ['recycG', .07, -.05]].forEach(([k, a, b], i) => { const g = new THREE.CylinderGeometry(.012, .03, .85, 6); g.rotateZ(a * 1.2); g.rotateX(b * 1.2); g.translate(x + a, y0 + .42 + i * .02, z + b); G(k, g); });
      col.push({ x1: x - .18, x2: x + .18, z1: z - .18, z2: z + .18, y1: y0, y2: y0 + .9 }); }
    // 분실물 보관함 (서쪽 벽, 신발장 남쪽): 철제 캐비닛 + 위 바구니 + 표지
    cabinetD(wx, wx + .45, 6.0, 7.0, y0, 1.05, 'steelG', 'x+');
    box('recycB', wx + .05, wx + .4, y0 + 1.05, y0 + 1.2, 6.1, 6.55); box('lockerM', wx + .1, wx + .35, y0 + 1.1, y0 + 1.22, 6.65, 6.9);
    a08('lost', .5, .25, wx + .006, y0 + 1.55, 6.5, Math.PI / 2);
  }
  // 일반 교실: 실물화상기 · 10월 달력 · 환경미화 게시물 · 멀티미디어실(2학년 3반 칸 = 203)은 천장 빔 프로젝터 + 전동 스크린
  // ── 학생 자리 생활감 (2008): 책상 위 교과서 · 공책 · 필통 · 흩어진 시험지 · 폴더폰 · 물병, 책상 옆 고리에 건 책가방, 의자 등받이에 걸친 교복 재킷 ──
  //   자리마다 위치 해시로 고른다 (같은 반은 늘 같은 모습, 반마다 다름). 정점 색 재질 하나('clutter')로 합쳐 건물당 드로콜 1개 — 색 · 명도는 물건마다 조금씩 다르게.
  //   충돌 상자 · 문 · 동선과 무관 (책상 위 · 책상 옆 0.1m · 의자 등받이). 내장 GPU 프리셋이면 건너뛴다.
  function deskClutter(seats, y0, bagRoom = null) {   // bagRoom: 그 반 가방은 모델(C03)로 — 자리 · 가방 수는 그대로
    if (LITE) return;
    seats.forEach(([cx, cz], i) => { const h = k => hsh(cx, cz, k), yt = y0 + DESK_TOP, side = (i % 6) % 2 ? 1 : -1;   // side: 통로 쪽 (짝꿍 사이가 아닌 쪽)
      const busy = h(1);
      if (busy < .72) {   // 교과서 · 공책 더미 (1~3권, 조금씩 비뚤게)
        const nb = 1 + ((h(2) * 3) | 0); let yy = yt; const bx = cx - .02 + (h(3) - .5) * .1, bz = cz + (h(4) - .5) * .3;
        for (let k = 0; k < nb; k++) { const t = .012 + h(10 + k) * .014, w = .18 + h(20 + k) * .04, d = .25 + h(30 + k) * .03, c = BOOK[(h(40 + k) * BOOK.length) | 0];
          clBox(w, t, d, shade(c, .8 + h(50 + k) * .3), bx + (h(60 + k) - .5) * .03, yy, bz, (h(70 + k) - .5) * .35); { const pg = new THREE.PlaneGeometry(w - .012, t * .7); cl(pg, 0xefeadc, bx, yy + t * .15 + t * .35, bz + d / 2 + .003, 0); }   /* 책 종이 단면: 앞면 한 장 */ yy += t; } }
      if (h(5) < .55) { const px = cx + .1 + (h(6) - .5) * .06, pz = cz + (h(7) - .5) * .4, c = PCASE[(h(8) * PCASE.length) | 0];   // 필통 (지퍼 천 · 둥근 원통)
        const g = new THREE.CylinderGeometry(.03, .03, .2, 6); g.rotateX(Math.PI / 2); cl(g, shade(c, .85 + h(9) * .25), px, yt + .028, pz, (h(11) - .5) * 1.2); }
      if (h(12) < .45) { const n = 1 + ((h(13) * 2) | 0);   // 흩어진 시험지 · 유인물 (얇은 종이, 살짝 겹쳐)
        for (let k = 0; k < n; k++) clBox(.21, .0015, .297, shade(0xf2efe4, .9 + h(14 + k) * .1), cx + .02 + (h(15 + k) - .5) * .12, yt + .0005 + k * .0015, cz + (h(16 + k) - .5) * .25, (h(17 + k) - .5) * 1.4); }
      if (h(18) < .12) { const px = cx + .14, pz = cz + (h(19) > .5 ? .22 : -.22), c = PHONE[(h(20) * PHONE.length) | 0];   // 폴더폰 (닫힌 2단 + 외부 창)
        clBox(.048, .009, .095, c, px, yt, pz, (h(21) - .5) * 1.5); clBox(.048, .009, .095, shade(c, .85), px, yt + .009, pz, (h(21) - .5) * 1.5); }
      if (h(22) < .14) { const g = new THREE.CylinderGeometry(.032, .034, .2, 8); cl(g, h(23) < .5 ? 0x9ec8d8 : 0xd8d8d0, cx - .17, yt + .1, cz + side * .26); }   // 물병
      if (h(24) < .5) { const c = BAG[(h(25) * BAG.length) | 0], bz = cz + side * (.356 + .07), by = y0 + .21, bx = cx - .02; DECOR_DBG.push({ k: 'bag', x: bx, z: bz, y: y0 });   // 책상 옆 고리에 건 책가방 (몸통 · 앞주머니 · 끈)
        if (bagRoom && placeBag(DX, bagRoom, `desk_hook_${i}`, { x: bx, y: by - .015, z: bz + side * .012, side, h1: h(25), tilt: (h(27) - .5) * .12 })) { /* 모델로 놓았다 */ } else { clBox(.3, .38, .13, shade(c, .85 + h(26) * .3), bx, by, bz, 0, (h(27) - .5) * .12); clBox(.22, .16, .04, shade(c, .7), bx, by + .04, bz + side * .08, 0); clBox(.03, .2, .02, shade(c, .6), bx - .08, by + .36, bz - side * .03); clBox(.03, .2, .02, shade(c, .6), bx + .08, by + .36, bz - side * .03); } }
      if (h(28) < .2) {   // 의자 등받이에 걸친 교복 재킷 (어깨 · 앞뒤로 늘어진 두 자락) — 의자 비틀림(위치 · 각도 해시, 교실 의자 배치와 같은 식)을 따라간다
        const j1 = hsh(cx, cz, 91), j2 = hsh(cx, cz, 92), px = cx + .5 + (j1 > .8 ? .1 + j2 * .12 : j1 * .05), pz = cz + (j2 - .5) * .06, dr = (j1 - .5) * (j1 > .8 ? .5 : .16), c = shade(JACKET, .85 + h(29) * .3);
        const at = o => [px + o * Math.cos(dr), pz - o * Math.sin(dr)], BK = .3;   // 등받이 중심: 의자 원점에서 교실 뒤쪽(+x)으로 0.3m (모델 경계 0.34m 안쪽)
        { const [x, z] = at(BK); clBox(.1, .03, .4, c, x, y0 + .862, z, dr); DECOR_DBG.push({ k: 'jacket', x, z, y: y0 }); }
        { const [x, z] = at(BK - .055); clBox(.02, .4, .38, c, x, y0 + .464, z, dr, .04); }   // 앞자락 (좌판 쪽)
        { const [x, z] = at(BK + .055); clBox(.02, .46, .38, shade(c, .9), x, y0 + .41, z, dr, -.04); }
        for (const sz of [-1, 1]) { const x = px + (BK + .07) * Math.cos(dr) + sz * .2 * Math.sin(dr), z = pz - (BK + .07) * Math.sin(dr) + sz * .2 * Math.cos(dr); clBox(.07, .5, .06, shade(c, .8), x, y0 + .34, z, dr, -.06); } }   // 늘어진 소매 (등받이 바깥 양옆)
    });
  }
  // 교실 생활감 (2008 고교): 모두 clutter(정점 색) 병합 지오메트리 — 새 재질 · 드로콜 없음, 저사양(LITE)은 건너뛴다. 반마다 hsh 로 조금씩 다르게.
  //  · 책상 밑 실내화 한 켤레 (흰 고무 + 파랑/초록 띠, 일부 자리만) — 책상 충돌 상자 안쪽이라 동선을 막지 않는다
  //  · 뒷 사물함(x2-.44 ~ x2, 높이 1.2) 위: 다육 화분 1~3 · 눕혀 쌓은 교과서 · 농구공 — 에어컨 아래(창 쪽 1.2m) 와 시계 앞은 비운다
  //  · 사물함 문 1~2칸 반쯤 열림 (문판 + 어두운 안쪽) — 사물함 앞 0.3m 안
  //  · 분필 받침 위 분필 토막 몇 개
  function classLife(seats, x1, x2, z1, z2, y0) {
    if (LITE) return;
    const h = (a, b, k) => hsh(a, b, k), zc = (z1 + z2) / 2;
    seats.forEach(([cx, cz]) => { if (h(cx, cz, 201) > .38) return;
      const c = h(cx, cz, 202) < .5 ? 0x2d5aa0 : 0x2f7a4a, sx = cx + .12 + (h(cx, cz, 203) - .5) * .08, a = (h(cx, cz, 204) - .5) * .6;
      for (const s of [-1, 1]) { const z = cz + s * .065 + (h(cx, cz, 205 + s) - .5) * .03, r = a + s * .08;
        clBox(.26, .035, .09, 0xe9e6dc, sx, y0 + .02, z, r); clBox(.12, .012, .092, c, sx - .04, y0 + .055, z, r); } });   // 바닥 데코타일(.02) 위
    const lx = x2 - .23, ly = y0 + 1.2, zA = z1 + .6, zB = z2 - 1.3;   // 사물함 윗면 (에어컨 · 창 쪽 끝 비움)
    const spots = [0, 1, 2, 3, 4, 5].map(k => zA + (k + .5) * (zB - zA) / 6).filter(z => Math.abs(z - zc) > .3);   // 벽시계 앞 비움
    spots.forEach((z, k) => { const r = h(x2, z, 210 + k);
      if (r < .3) { const g = new THREE.CylinderGeometry(.06, .045, .1, 8); cl(g, 0xb4583a, lx, ly + .05, z);   // 토분 + 흙 + 잎
        cl(new THREE.CylinderGeometry(.055, .055, .01, 8), 0x3a2a1c, lx, ly + .1, z);
        for (let i = 0; i < 5; i++) { const t = i / 5 * Math.PI * 2 + r * 9; clBox(.02, .09 + (i % 2) * .04, .035, 0x4f7a3a, lx + Math.cos(t) * .025, ly + .1, z + Math.sin(t) * .025, t, Math.cos(t) * .35); } }
      else if (r < .6) { let yy = ly; for (let i = 0; i < 2 + ((r * 10) | 0) % 3; i++) { const t = .015 + h(z, i, 213) * .012; clBox(.19, t, .26, BOOK[(h(z, i, 214) * BOOK.length) | 0], lx, yy, z, (h(z, i, 215) - .5) * .4); yy += t; } }
      else if (r < .7) cl(new THREE.SphereGeometry(.12, 10, 7), 0xc0602a, lx, ly + .12, z); });   // 농구공
    const n = Math.round((z2 - .3 - z1 - .3) / .36), cw = (z2 - .6 - z1) / n, fx = x2 - .02 - .42;
    if (!RM3) for (let q = 0; q < 2; q++) { const r = h(x2, z1, 220 + q); if (r > .55) continue;   // 반쯤 열린 사물함 (아래 두 줄 중 한 칸)
      const k = 1 + ((r * 97) | 0) % (n - 2), row = ((r * 31) | 0) % 2, za = z1 + .3 + k * cw, ya = y0 + row * .4, ang = .5 + r;
      clBox(.004, .38, cw - .03, 0x14161a, fx + .002, ya + .01, za + cw / 2);   // 안쪽 어둠
      const dw = cw - .02, ox = -Math.sin(ang) * dw / 2, oz = Math.cos(ang) * dw / 2;   // 문판: 경첩(za) 기준으로 복도 쪽(-x)으로 연다
      clBox(.012, .38, dw, 0x8d9aa0, fx + ox - .006, ya + .01, za + .01 + oz, -ang); }
    { const yt = y0 + .94; for (let i = 0; i < 3 + ((h(x1, z1, 230) * 3) | 0); i++) { const g = new THREE.CylinderGeometry(.005, .005, .03 + h(x1, i, 231) * .04, 5); g.rotateX(Math.PI / 2); cl(g, [0xf2f0e8, 0xf2f0e8, 0xe8c840, 0xd86060][i % 4], x1 + .08, yt + .005, zc - 2 + h(x1, i, 232) * 4, h(x1, i, 233) * 3); } }   // 분필 토막
  }
  function era08Class(name, f, x1, x2, z1, z2, y0) {
    const zc = (z1 + z2) / 2, yc = y0 + S.CEIL;
    { const x = x1 + 1.8, z = zc + .26, y = y0 + 1.03;   // 실물화상기 (교탁 위, 접이식 팔 + 카메라 머리 + 전원 LED)
      box('white', x - .1, x + .1, y, y + .03, z - .12, z + .12); box('rubber', x - .1, x - .07, y + .03, y + .42, z - .015, z + .015); box('white', x - .1, x + .06, y + .4, y + .46, z - .04, z + .04); box('rubber', x + .02, x + .05, y + .38, y + .4, z - .025, z + .025); box('exitG', x + .07, x + .08, y + .03, y + .036, z + .08, z + .09); }
    a08('cal', .36, .495, x1 + .018, y0 + 1.25, zc + 3.35, Math.PI / 2);   // 달력: 벽면에 붙인다 (예전 5cm 떠 있었다)
    [['goal', zc - 1.15], ['praise', zc], ['read', zc + 1.15]].forEach(([k, z]) => a08(k, .42, .56, x2 - .048, y0 + 1.9, z, -Math.PI / 2));
    if (f === 1 && /2학년 3반$/.test(name)) {   // 멀티미디어실 (203)
      box('white', x1 + .12, x1 + .26, yc - .14, yc - .02, zc - 1.35, zc + 1.35); box('white', x1 + .17, x1 + .175, y0 + 1.95, yc - .14, zc - 1.25, zc + 1.25); box('rubber', x1 + .15, x1 + .2, y0 + 1.92, y0 + 1.96, zc - 1.27, zc + 1.27);
      const px = x1 + 3.6; box('alu', px - .01, px + .01, yc - .3, yc, zc - .01, zc + .01); box('white', px - .17, px + .17, yc - .42, yc - .3, zc - .14, zc + .14); cyl('rubber', px - .17, yc - .36, zc, .04, .02); box('led08', px + .1, px + .12, yc - .32, yc - .31, zc + .14, zc + .143); }
  }
  // 방송실 (2008 추가분만 — 콘솔 · 장비실 · 조사 지점은 그대로): 편집석 가운데 디지털 믹서 · 양 끝 19" LCD · 옆 장비 카트 (DVD/VHS 콤보 + LCD 프리뷰)
  function era08Bcast(X1, z2, y0) {
    { const x = X1 + 3.6, z = z2 - .62, y = y0 + .74;
      box('rack', x - .3, x + .3, y, y + .07, z - .22, z + .22); a08('mixLcd', .18, .09, x + .12, y + .072, z - .1, 0, -Math.PI / 2);
      for (let k = 0; k < 10; k++) box('alu', x - .28 + k * .045, x - .265 + k * .045, y + .07, y + .085, z + .02, z + .18); box('led08', x + .24, x + .26, y + .07, y + .075, z + .15, z + .17); }
    retroPC(X1 + 2.35, y0 + .74, z2 - .6, 'z-', { tower: null, kb: false, lcd: true, scale: .85 }); retroPC(X1 + 4.85, y0 + .74, z2 - .6, 'z-', { tower: null, kb: false, lcd: true, scale: .85 });
    { const x = X1 + 5.47, z = z2 - .65;
      box('rack', x - .24, x + .24, y0 + .05, y0 + .8, z - .27, z + .27, { solid: true }); box('rubber', x - .24, x + .24, y0, y0 + .05, z - .27, z + .27);
      box('rubber', x - .22, x + .22, y0 + .8, y0 + .9, z - .2, z + .2); a08('dvd', .4, .09, x, y0 + .85, z - .203, Math.PI);
      retroPC(x, y0 + .9, z + .05, 'z-', { tower: null, kb: false, lcd: true, scale: .7 }); }
  }
  // 도서실 대출 데스크: 바코드 스캐너 (거치대 + 건) · 외장 CD-ROM · 본체 ODD 슬롯
  function era08Lib(dx, dz, y0) { const y = y0 + .76;
    box('rubber', dx + .24, dx + .36, y, y + .02, dz - .02, dz + .1); box('rubber', dx + .28, dx + .32, y + .02, y + .1, dz + .02, dz + .06); { const g = new THREE.BoxGeometry(.05, .14, .06); g.rotateX(-.5); g.translate(dx + .3, y + .14, dz + .04); G('rubber', g); } box('led08', dx + .29, dx + .31, y + .2, y + .205, dz - .01, dz + .01);
    box('rubber', dx + .45, dx + .6, y, y + .03, dz - .35, dz - .15); box('alu', dx + .46, dx + .59, y + .012, y + .018, dz - .151, dz - .148);
    box('alu', dx + .33, dx + .47, y0 + .32, y0 + .34, dz + .1, dz + .104); }
  function fluor(x, y, z, alongX) {   // 2등용 매입 형광등 (1200 × 300)
    const [a, b] = alongX ? [.6, .15] : [.15, .6];
    box('lamp', x - a, x + a, y - .02, y, z - b, z + b); box('alu', x - a - .02, x + a + .02, y, y + .05, z - b - .02, z + b + .02); lights.push({ x, y: y - .1, z });   // 몸체(알루미늄 갓)가 반자에 붙는다 — 예전엔 발광판만 반자 아래 5cm 에 떠 있었다
  }
  // 하향식 스프링클러 헤드: 황동 몸체 + 디플렉터 (같은 재질 키로 층 끝에서 한 메시로 합친다)
  function sprink(x, y, z) { cyl('brass', x, y - .07, z, .011, .07, .011, 6); cyl('alu', x, y - .085, z, .032, .008, .032, 8); cyl('alu', x, y - .012, z, .04, .012, .04, 8); }
  function detector(x, y, z) { const g = new THREE.CylinderGeometry(.06, .07, .04, 12); g.translate(x, y - .02, z); (geo.get('white') || geo.set('white', []).get('white')).push(g); }
  // 유도등: 흰 테 + 앞뒤 표지면. alongX = true 면 복도를 따라 보이도록(표지면이 ±x 를 향함)
  function exitSign(x, y, z, alongX = false) { const w = .2, t = .025;
    if (alongX) { box('white', x - t - .006, x + t + .006, y - .01, y + .15, z - w - .01, z + w + .01); for (const sx of [-1, 1]) { const g = new THREE.PlaneGeometry(w * 2, .14); g.rotateY(sx * Math.PI / 2); g.translate(x + sx * (t + .008), y + .07, z); G('exitSign', g); const h = new THREE.PlaneGeometry(w * 3.4, .5); h.rotateY(sx * Math.PI / 2); h.translate(x + sx * (t + .03), y + .07, z); G('exitHalo', h); } }
    else { box('white', x - w - .01, x + w + .01, y - .01, y + .15, z - t - .006, z + t + .006); for (const sz of [-1, 1]) { const g = new THREE.PlaneGeometry(w * 2, .14); if (sz < 0) g.rotateY(Math.PI); g.translate(x, y + .07, z + sz * (t + .008)); G('exitSign', g); const h = new THREE.PlaneGeometry(w * 3.4, .5); if (sz < 0) h.rotateY(Math.PI); h.translate(x, y + .07, z + sz * (t + .03)); G('exitHalo', h); } } }
  // 실사 한국식 분말 소화기
  function extinguisher(x, y0, z, ry = 0) { mdl('korean_fire_extinguisher_01', x, y0, z, ry);
    { const g = new THREE.PlaneGeometry(.05, .075); g.rotateZ(.08); g.rotateY(ry); g.translate(x + Math.sin(ry) * .125 + Math.cos(ry) * .03, y0 + .4, z + Math.cos(ry) * .125 - Math.sin(ry) * .03); G('extTag', g); }   // 목에 건 노란 점검표 '2008.03 점검'
    props.push({ kind: 'extinguisher', label: '소화기', x, y: y0 + .3, z }); }
  function hydrant(x, y0, z, f) { box('red', x - .35, x + .35, y0 + .25, y0 + 1.55, z, z + .2, { solid: true }); box('white', x - .3, x + .3, y0 + 1.2, y0 + 1.42, z + .2, z + .205); props.push({ kind: 'hydrant', label: '옥내소화전', x, y: y0 + 1.0, z: z + .3, floor: f }); }

  // 계단실 위 슬래브 · 반자 구멍: 해당 층 위 슬래브에서 계단실 영역을 뺀다 — 단순화: 계단실 영역 위 반자 제거용 표시만 남긴다
  // 병합
  //   성능 6차(opt.storeySplit): 한 층 안에만 있는 실내 조각은 층마다 따로 합친다 (이름은 그대로 'RB_' + key — 발소리 · 정리 코드가 이름으로 찾는다).
  //   층 경계면에 닿는 것(슬래브 · 벽 · 기둥 · 계단)과 외벽 쪽 0.45m 안의 것은 '나머지' 한 덩어리 — 어느 층에서 봐도 빠지지 않게
  const split = opt.storeySplit ?? (typeof globalThis !== 'undefined' && globalThis.__pass6 === true);   // game.js 가 ?nopass6 아니면 window.__pass6 = true
  if (DX) {   // 생활 소품 시범: 방이 모두 선 뒤 실측 치수로 자리를 정한다 (충돌 · 상호작용 없음)
    const rm = props.filter(p => p.kind === 'room' && p.floor === 0 && p.x1 != null), wallT = S.wall / 2 + .012;
    const rooms = rm.map(p => p.type === 'class' ? { name: p.label.replace(/^(\d)학년 (\d+)반$/, '$1-$2'), kind: 'class', x1: p.x1, x2: p.x2, z1: p.z1, z2: p.z2 } : p.label === '중앙 현관' ? { name: 'hall', kind: 'hall', zn: wallT, x1: p.x1 + wallT, x2: p.x2 - wallT, z1: p.z1, z2: p.z2 } : { name: p.type === 'staff' ? 'office' : p.type, kind: p.type, x1: p.x1, x2: p.x2, z1: p.z1, z2: p.z2 });
    placeFloor1(DX, { rooms, zN: LY.zN + .012, y0: 0, wallS: -wallT, points: props.filter(p => p.floor === 0 && p.kind !== 'room' && p.x != null && p.y != null) });
    DX.models.forEach(m => models.push(m)); DX.boxes.forEach((b, i) => { if (/\/(A04|B0\d|C05)$/.test(b.id)) { artAvoid.push({ x: (b.x1 + b.x2) / 2, z: (b.z1 + b.z2) / 2, y: (b.y1 + b.y2) / 2, r: Math.max(b.x2 - b.x1, b.z2 - b.z1) / 2 + .15 }); wallDeco.push({ ...b }); } });
    { const nm = LY.rooms.filter(r => r.kind === 'class').map((r, i) => roomName(0, i)), oi = nm.findIndex(t => /교무실/.test(t)); nm.splice(oi + 1, 0, '중앙 현관 · 계단'); const tm = textMaterials(nm, whenIdle); textGeometry(DX.quads).forEach((g, i) => { if (g) { mat['decx' + i] = tm[i]; G('decx' + i, g); } }); }
    if (DX.skipped.length) console.info('[decor60] 건너뜀', DX.skipped.map(s => s.instanceId + ' ' + s.reason).join(', '));
  }
  const parts = split ? [...geo].flatMap(([key, list]) => splitStoreys(list, { FH: S.FH, n: S.floors, x0: -LY.L / 2 + .45, x1: LY.L / 2 - .45, z0: LY.zN + .45, z1: LY.zS - .45 }).map(p => [key, p.list, p.st, p.ext])) : [...geo].map(([key, list]) => [key, list, -1, false]);
  for (const [key, list, st, ext] of parts) { const g = mergeGeometries(list, false); const m = new THREE.Mesh(g, mat[key]); if (st >= 0) { m.userData.rbStorey = st; m.userData.rbFacade = ext; m.userData.noBatch = true; }   /* noBatch: 늦은 배칭이 다른 층 · 다른 것과 다시 섞지 않게 */ m.castShadow = !['glass', 'lamp', 'wear', 'streak', 'grime', 'exitHalo', 'clutter', 'deco09', 'book09'].includes(key) && !key.startsWith('trc'); m.receiveShadow = true; m.name = 'RB_' + key; if (key === 'signBd') m.userData.noCull = true; root.add(m); }   // 교명 현판: 운동장(먼 곳)에서 보라고 단 것 — perfStabilizer 거리 컬링 제외
  // 바닥 높이 조회 (계단 포함): 발 높이 기준으로 올라설 수 있는 가장 높은 면
  const groundAt = (x, z, feet) => { let best = null; for (const w of walk) { if (x < w.x1 || x > w.x2 || z < w.z1 || z > w.z2) continue; const h = w.h(x, z); if (h <= feet + .45 && (best == null || h > best)) best = h; } return best; };
  // 문짝: 병합하지 않은 개별 메시 (열고 닫는 애니메이션 · 닫혔을 때만 충돌)
  for (const d of doors) {
    const g = new THREE.Group(); g.position.set(d.px, d.py, d.pz); root.add(g); d.group = g;
    // 문짝 틈: 여닫이는 문틀과 옆 · 위 4mm, 바닥 마감(+6mm) 위 9mm / 미서기는 8mm 띄운다 (d.h = 문짝 윗면 높이). 예전엔 문틀 · 바닥과 딱 붙거나 겹쳤다
    const LIFT = d.kind === 'swing' ? .015 : .014, LW = d.kind === 'swing' ? d.w - .008 : d.w, LH = d.h - LIFT;
    const leaf = new THREE.Mesh(d.axisZ ? uvBox(d.t, LH, LW) : uvBox(LW, LH, d.t), d.glassLeaf ? (d.frosted ? mat.frost : mat.glass) : mat[d.mat]); if (d.glassLeaf) { const fr = new THREE.Mesh(new THREE.BoxGeometry(LW, .08, d.t + .01), mat.alu); fr.position.set(d.ox, LIFT + .04, 0); g.add(fr); const fr2 = fr.clone(); fr2.position.y = d.h - .04; g.add(fr2); } leaf.position.set(d.ox, LIFT + LH / 2, d.oz); g.add(leaf);
    if (d.win) { const gw = d.kind === 'swing' ? d.w * .5 : .5; const gl = new THREE.Mesh(d.axisZ ? new THREE.BoxGeometry(d.t + .004, .7, gw) : new THREE.BoxGeometry(gw, .7, d.t + .004), mat.glass); gl.position.set(d.ox, d.h * .7, d.oz); g.add(gl); }
    { const hd = new THREE.Mesh(d.axisZ ? new THREE.BoxGeometry(d.t + .06, .12, .03) : new THREE.BoxGeometry(.03, .12, d.t + .06), mat.alu); const k = d.kind === 'swing' ? .42 : -.4; hd.position.set(d.ox * (d.axisZ ? 1 : 1) + (d.axisZ ? 0 : Math.sign(d.ox || 1) * d.w * Math.abs(k) * (d.kind === 'swing' ? 1 : -1)), 1.0, d.oz + (d.axisZ ? Math.sign(d.oz) * d.w * .42 : 0)); g.add(hd); }
    d.col = { x1: d.cx1, x2: d.cx2, z1: d.cz1, z2: d.cz2, y1: d.py, y2: d.py + d.h, door: d }; col.push(d.col);
    d.t01 = d.open ? 1 : 0; d.target = d.t01; applyDoor(d);
  }
  function applyDoor(d) {
    if (d.kind === 'slide') d.group.position.x = d.px + d.dir * d.w * .95 * d.t01;
    else d.group.rotation.y = d.dir * d.t01 * Math.PI * .5;
    d.col.off = d.t01 > .25;
  }
  const tickDoors = dt => { for (const d of doors) if (d.t01 !== d.target) { d.t01 += Math.sign(d.target - d.t01) * Math.min(Math.abs(d.target - d.t01), dt * 2.2); applyDoor(d); } };
  const nearDoor = (x, z, y, r = 1.6) => { let best = null, bd = r; for (const d of doors) { if (Math.abs(d.py - y) > 1) continue; const dd = Math.hypot(d.mx - x, d.mz - z); if (dd < bd) { bd = dd; best = d; } } return best; };
  // 세계 ↔ 건물 좌표 (건물은 원점 기준으로 지은 뒤 통째로 옮기고 돌린다)
  const toLocal = (x, z) => { const dx = x - OX, dz = z - OZ; return [dx * cR - dz * sR, dx * sR + dz * cR]; };
  const toWorld = (x, z) => [OX + x * cR + z * sR, OZ - x * sR + z * cR];
  // 등받이 없는 스툴: 가장 가까운 탁자(윗면 0.6 ~ 0.98m)를 보고 앉는다 (예전엔 모두 북쪽 — 별관 실습실에서 앉으면 실습대를 등졌다)
  for (const q of SEATS) { if (q.kind !== 'stool') continue; const y0 = Math.round((q.y - .5) / S.FH) * S.FH; let bd = .9, by = null;
    for (const c of col) { const h = c.y2 - y0; if (c.door || h < .6 || h > .98) continue; const dx = Math.max(c.x1, Math.min(c.x2, q.x)) - q.x, dz = Math.max(c.z1, Math.min(c.z2, q.z)) - q.z, d = Math.hypot(dx, dz); if (d > .02 && d < bd) { bd = d; by = Math.atan2(-dx, -dz); } }
    if (by != null) q.yaw = by; }
  const API = { seats: SEATS, decorDbg: DECOR_DBG, wallDeco, clsBoxes, moonWins, elevX: ELX, mats, root, col, walk, props, lights, groundAt, layout: LY, spec: S, stairwells, doors, tickDoors, nearDoor, models, toLocal, toWorld, name: opt.label || '본관' };
  { const refs = collectRefs({ ...API, root: null }); for (const k in mats) refs.mats.add(mats[k]); dedupeMaterials(root, refs); batchStaticChildren(root, { objs: refs.objs, band: S.FH }); }   // 중복 재질 · 정적 메시 합치기 (성능)
  return API;
}

// 본관 ↔ 별관 1층 연결 통로 (유리 커튼월 복도, 천장 2.9m)
export function buildWalkway({ x1, x2, z1, z2, y = 0, sup = null }) {   // sup: [x 왼, x 오] 구름다리 껍데기 바깥면 (보 · 기둥을 거기에 맞춘다)   // y: 바닥 높이 (2층 구름다리면 층 높이)
  const root = new THREE.Group(); root.name = 'REBUILD_WALKWAY'; const col = [], walk = [{ x1, x2, z1, z2, h: () => y, f: y > .5 ? 1 : 0 }], lights = [];
  const mat = { terr: pbr('tile', { rough: .8 }), conc: pbr('step', { rough: 1 }), alu: new THREE.MeshStandardMaterial({ color: 0xb8bcc0, roughness: .35, metalness: .7 }),
    glass: new THREE.MeshStandardMaterial({ color: 0xbfd6dc, roughness: .08, metalness: .1, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide }), lamp: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf4f6ff, emissiveIntensity: 1.4 }) };
  const uvb = (w, h, d, u) => { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < uv.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); uv.setXY(i, uv.getX(i) * (ax > .5 ? d : w) / u, uv.getY(i) * (ay > .5 ? d : h) / u); } return g; };
  const add = (m, a, b, y1, y2, c, d, solid, par = root) => { const g = new THREE.Mesh(uvb(b - a, y2 - y1, d - c, m === mat.terr ? 2.4 : 2.5), m); g.position.set((a + b) / 2, (y1 + y2) / 2, (c + d) / 2); g.receiveShadow = true; g.castShadow = true; par.add(g); if (solid) col.push({ x1: a, x2: b, z1: c, z2: d, y1, y2 }); };
  mat.terr.userData.surface = 'terrazzo';   // 발소리 재질 태그
  add(mat.terr, x1, x2, y - .25, y, z1, z2); add(mat.conc, x1 - .2, x2 + .2, y + 2.9, y + 3.15, z1, z2);
  [x1 - .1, x2].forEach(x => { add(mat.conc, x, x + .1, y, y + .6, z1, z2, true); add(mat.glass, x + .04, x + .06, y + .6, y + 2.85, z1, z2, true); const n = Math.round((z2 - z1) / 2); for (let k = 0; k <= n; k++) { const z = z1 + k * (z2 - z1) / n; add(mat.alu, x, x + .1, y + .6, y + 2.9, z - .04, z + .04); } });
  for (let z = z1 + 1.5; z < z2 - 1; z += 3) { add(mat.lamp, (x1 + x2) / 2 - .6, (x1 + x2) / 2 + .6, y + 2.86, y + 2.9, z - .15, z + .15); lights.push({ x: (x1 + x2) / 2, y: y + 2.7, z }); }
  // 구름다리 구조: 바닥 밑 보 · 기둥 (늘 보이게 따로 묶는다 — 실내 겉모습을 다른 것으로 바꿔도 남는다)
  const support = new THREE.Group(); support.name = 'REBUILD_BRIDGE_SUPPORT';
  if (y > .5) { const [sa, sb] = sup || [x1 - .3, x2 + .3]; add(mat.conc, sa, sb, y - .6, y - .25, z1, z2, false, support);
    for (const z of [z1 + 1.2, (z1 + z2) / 2, z2 - 1.2]) for (const x of [sa + .2, sb - .2]) add(mat.conc, x - .22, x + .22, 0, y - .6, z - .22, z + .22, true, support); }
  const id = (x, z) => [x, z];
  return { root, support, col, walk, lights, toLocal: id, toWorld: id, groundAt: (x, z, feet) => (x >= x1 && x <= x2 && z >= z1 && z <= z2 && Math.abs(feet - y) < .5) ? y : null, props: [], doors: [], tickDoors() {}, nearDoor() { return null; }, models: [], name: '연결 통로' };
}
