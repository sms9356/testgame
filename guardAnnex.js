// 정문 경비실 (v576 재건축 · guardPlan.js): 한 동짜리 건물 껍데기 · 등불 · CCTV 화면 · 열쇠보관함 · 벽에 붙은 종이와 책상 위 장부
//   껍데기 = SM_GRD_SHELL.glb (재질 이름 ex: 바깥 · in: 안). 바깥 · 근무실 · 뒷방을 따로 묶어 보일 때만 그린다
//   진짜 광원은 둘(LIGHT_SLOTS) — 나머지 밤 빛은 구운 그늘 그림(lightMap) · 발광 재질 · 빛 웅덩이 그림이라 조명 수가 늘지 않는다
import * as THREE from './vendor/three.module.js';
import { GLTFLoader } from './vendor/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from './vendor/addons/utils/BufferGeometryUtils.js';
import { SITE, LN, D, DOOR, LAMPS, LIGHT_SLOTS, ANCHORS, ART, kitOf, inGuard } from './guardPlan.js?v=578';
import { MWALL, isLite, placeGuardKit, GUARD_PROPS } from './guardKit.js?v=578';
import { cloneModel } from './rebuild/models.js?v=578';
import { outTex } from './outdoorTex.js?v=578';
const HP = Math.PI / 2, std = o => new THREE.MeshStandardMaterial(o);

// 키 보관함 비밀번호 = 펌프실 열쇠가 나간 시각 (대출 장부 22:50)
export const CABINET_CODE = '2250';
export const ANNEX_KEYS = [
  { id: 'main', name: '본관 열쇠', tag: '본관 교무실 · 숙직 서류함', color: '#c9a64a' },
  { id: 'gym', name: '체육관 열쇠', tag: '체육관 기구 창고 · 당직 함', color: '#4a8ac9' },
  { id: 'base', name: '지하실 열쇠', tag: '지하 시설창고 · 잠긴 상자', color: '#c94a4a' },
];

// ── 화면 아홉 개: 앞 셋(윗줄)은 game.js 가 실시간 화면으로 바꿔 끼우고, 나머지 여섯은 그림 한 장(768 × 432)을 나눠 쓴다 ──
const CAMS = ['CAM-01 정문', 'CAM-02 본관 1F 복도', 'CAM-03 B1 복도', 'CAM-04 교무실 앞', 'CAM-05 체육관', 'CAM-06 방송실 앞', 'CAM-07 수영장', 'CAM-08 청운학사', 'CAM-09 옥상'];
function screenDraw(g, label, seed) {
  g.fillStyle = '#0a110d'; g.fillRect(0, 0, 256, 144);
  let s = seed * 9301 + 49297; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < 1400; i++) { const v = 30 + r() * 70 | 0; g.fillStyle = `rgb(${v},${v + 8},${v})`; g.fillRect(r() * 256, r() * 144, 2, 1); }
  for (let y = 0; y < 144; y += 3) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, y, 256, 1); }
  g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, 0, 256, 18);
  g.fillStyle = '#c8ffd6'; g.font = '11px monospace'; g.fillText(label, 5, 13); g.fillStyle = '#ff5050'; g.fillText('● REC', 205, 13);
  g.fillStyle = '#c8ffd6'; g.fillText('2008-10-12  22:5' + (seed % 10), 5, 138);
}
function buildScreens(G) {
  const c = document.createElement('canvas'); c.width = 768; c.height = 432; const g = c.getContext('2d');
  CAMS.forEach((n, i) => { g.save(); g.translate(i % 3 * 256, (i / 3 | 0) * 144); g.beginPath(); g.rect(0, 0, 256, 144); g.clip(); screenDraw(g, n, i + 1); g.restore(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const geo = i => { const q = new THREE.PlaneGeometry(MWALL.w, MWALL.h), u = q.attributes.uv; for (let j = 0; j < 4; j++) u.setXY(j, (i % 3 + u.getX(j)) / 3, (2 - (i / 3 | 0) + u.getY(j)) / 3); q.translate(MWALL.x + (i % 3 - 1) * MWALL.sx, MWALL.y + .27 + (2 - (i / 3 | 0)) * MWALL.sy, MWALL.sz); return q; };
  const mk = (q, n) => { const m = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); m.name = n; m.userData.noBatch = m.userData.dynamic = true; G.add(m); return m; };
  const full = i => { const q = geo(i), u = q.attributes.uv; for (let j = 0; j < 4; j++) u.setXY(j, j % 2, j < 2 ? 1 : 0); return q; };   // 실시간 화면은 그림 전체를 쓴다
  const live = [0, 1, 2].map(i => mk(full(i), 'GUARD_SCREEN_' + i)), still = mk(mergeGeometries([3, 4, 5, 6, 7, 8].map(geo)), 'GUARD_SCREEN_still');
  return [...live, still];
}

// ── 종이 · 글씨 · 장부 한 장(2048 × 1024): 달력 · 교대표 · 연락망 · 순찰 약도 · 현판 · 게시물 · 우편함 이름 · 펼친 장부 · 표지 색 칸 ──
const PAPER_FONT = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR","NanumGothic",sans-serif';
const PAPER_CELL = { calendar: [0, 0, .5, .62], roster: [1, 0, .7, .9], contacts: [0, 1, .45, .6], patrol: [1, 1, 1.6, .9] };
const SWATCH = { black: '#1b1c1f', brown: '#5a3a24', navy: '#24314e', cream: '#e6dfca', red: '#8e2620', grey: '#4a4d50', dust: '#a8a294', green: '#33513f' };
let PAPER = null;
function paperAtlas() {
  if (PAPER) return PAPER;
  const S = 512, W = 2048, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), rects = {};
  g.fillStyle = '#3a3a36'; g.fillRect(0, 0, W, H);
  let sd = 1012; const r = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
  const T = (t, x, y, px, col = '#222', al = 'left', w = 1e4, wt = 'bold') => { g.font = `${wt} ${px}px ${PAPER_FONT}`; g.fillStyle = col; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(t, x, y, w); };
  const put = (k, x, y, pw, ph, bg, draw, tape) => { rects[k] = [(x + .5) / W, 1 - (y + ph - .5) / H, (x + pw - .5) / W, 1 - (y + .5) / H];
    g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, pw, ph); g.clip(); g.fillStyle = bg; g.fillRect(0, 0, pw, ph); draw(pw, ph);
    // 누렇게 바랜 얼룩 · 테이프 자국
    for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(120,96,50,${.03 + r() * .05})`; g.beginPath(); g.arc(r() * pw, r() * ph, 8 + r() * 40, 0, 7); g.fill(); }
    if (tape) { g.fillStyle = 'rgba(230,226,200,.55)'; g.fillRect(pw / 2 - tape, -4, tape * 2, 6 + tape * .4); }
    g.restore(); };
  const paper = (k, bg, draw) => { const [cx, cy, w, h] = PAPER_CELL[k], a = w / h, pw = a >= 1 ? S - 8 : Math.round((S - 8) * a), ph = a >= 1 ? Math.round((S - 8) / a) : S - 8; put(k, cx * S + (S - pw >> 1), cy * S + (S - ph >> 1), pw, ph, bg, draw, 30); };
  paper('calendar', '#f3eee0', (w, h) => {   // 2008년 10월 (1일 = 수요일) · 12일에 빨간 펜 동그라미
    g.fillStyle = '#7a1a1a'; g.fillRect(0, 0, w, h * .26); T('2008', 22, 42, 34, '#f0d8c8'); T('10月', w - 22, 70, 74, '#ffffff', 'right'); T('OCTOBER', 22, 92, 22, '#e8c0b0', 'left', 1e4, 'normal');
    const x0 = 14, y0 = h * .3, cw = (w - 28) / 7, ch = (h - y0 - 16) / 6;
    '일월화수목금토'.split('').forEach((d, i) => T(d, x0 + cw * (i + .5), y0 + 8, 22, i === 0 ? '#b01818' : i === 6 ? '#1a3a90' : '#333', 'center'));
    for (let d = 1; d <= 31; d++) { const i = d + 2, cx = x0 + cw * (i % 7 + .5), cy = y0 + ch * ((i / 7 | 0) + .55) + 14;
      T(String(d), cx, cy, 26, i % 7 === 0 || d === 3 || d === 9 ? '#b01818' : i % 7 === 6 ? '#1a3a90' : '#222', 'center');
      if (d === 12) { g.strokeStyle = 'rgba(200,20,20,.85)'; g.lineWidth = 3; g.beginPath(); g.ellipse(cx, cy, 22, 18, -.2, 0, 7); g.stroke(); } }
    g.strokeStyle = 'rgba(0,0,0,.15)'; g.lineWidth = 1; for (let k = 0; k <= 6; k++) { g.beginPath(); g.moveTo(x0, y0 + 20 + ch * k); g.lineTo(w - x0, y0 + 20 + ch * k); g.stroke(); }
  });
  paper('roster', '#ecebe0', (w, h) => {   // 근무 교대표 (2008.10)
    T('경비 근무 교대표', w / 2, 34, 30, '#1a2a3a', 'center'); T('2008년 10월 · 서린고등학교 행정실', w / 2, 66, 15, '#444', 'center', 1e4, 'normal');
    const cols = ['날짜', '주간 (08~18)', '야간 (18~08)', '확인'], cx = [14, 74, 200, 330, w - 14], y0 = 88, rh = (h - y0 - 20) / 16;
    g.strokeStyle = '#333'; g.lineWidth = 1.2; for (let k = 0; k <= 16; k++) { g.beginPath(); g.moveTo(14, y0 + rh * k); g.lineTo(w - 14, y0 + rh * k); g.stroke(); }
    cx.forEach(x => { g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 + rh * 16); g.stroke(); });
    cols.forEach((t, i) => T(t, (cx[i] + cx[i + 1]) / 2, y0 + rh / 2, 15, '#111', 'center'));
    const who = ['박○○', '김○○', '이○○'];
    for (let k = 1; k < 16; k++) { const d = 4 + k, y = y0 + rh * (k + .5);
      T(`10/${d}`, (cx[0] + cx[1]) / 2, y, 15, d === 12 ? '#a01010' : '#222', 'center', 1e4, 'normal');
      T(who[k % 3], (cx[1] + cx[2]) / 2, y, 15, '#223', 'center', 1e4, 'normal'); T(who[(k + 1) % 3], (cx[2] + cx[3]) / 2, y, 15, '#223', 'center', 1e4, 'normal');
      if (d > 14 && k % 3 !== 1) { const c = k % 3 ? 2 : 1; g.strokeStyle = 'rgba(180,30,30,.85)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx[c] + 12, y); g.lineTo(cx[c + 1] - 12, y); g.stroke(); }
      if (d < 12) { g.strokeStyle = 'rgba(180,30,30,.8)'; g.lineWidth = 2; g.beginPath(); g.arc((cx[3] + cx[4]) / 2, y, 8, 0, 7); g.stroke(); }
      if (d === 12) { g.strokeStyle = 'rgba(30,30,30,.85)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx[2] + 8, y); g.lineTo(cx[3] - 8, y); g.stroke(); } }
  });
  paper('contacts', '#f2ead0', (w, h) => {   // 비상연락망
    T('비상연락망', w / 2, 36, 32, '#3a2a1a', 'center'); g.fillStyle = '#3a2a1a'; g.fillRect(20, 60, w - 40, 3);
    const rows = [['교장', '☎ 000-0000'], ['교감', '☎ 000-0000'], ['행정실장', '☎ 000-0000'], ['시설 담당', '☎ 000-0000'], ['서린 파출소', '☎ 112'], ['소방서', '☎ 119'], ['전기 고장', '☎ 000-0000'], ['경비 용역', '☎ 000-0000']];
    rows.forEach(([a, b], i) => { const y = 96 + i * ((h - 120) / rows.length); T(a, 24, y, 19, '#2a2018'); T(b, w - 24, y, 18, '#2a2018', 'right', 1e4, 'normal'); g.fillStyle = 'rgba(60,40,20,.25)'; g.fillRect(20, y + 20, w - 40, 1); });
  });
  paper('patrol', '#e6e6de', (w, h) => {   // 순찰 경로 약도
    T('야간 순찰 경로', 18, 26, 22, '#2a3a4a'); T('정문 → 본관 → 체육관 → B1 · 2시간마다', w - 18, 26, 13, '#444', 'right', 1e4, 'normal');
    g.strokeStyle = '#4a5a6a'; g.lineWidth = 2; g.fillStyle = 'rgba(80,100,120,.15)';
    const B = [['본관', 40, 84, 280, 62], ['체육관', 414, 62, 76, 100], ['수영장', 336, 46, 62, 88], ['운동장', 150, 165, 220, 75], ['경비실', 400, 225, 60, 34]];
    B.forEach(([n, x, y, bw, bh]) => { g.fillStyle = 'rgba(80,100,120,.15)'; g.strokeStyle = '#4a5a6a'; g.lineWidth = 2; g.fillRect(x, y, bw, bh); g.strokeRect(x, y, bw, bh); T(n, x + bw / 2, y + bh / 2, 15, '#2a3a4a', 'center'); });
    g.strokeStyle = 'rgba(190,30,30,.9)'; g.lineWidth = 3; g.setLineDash([10, 6]); g.beginPath(); [[430, 225], [430, 205], [372, 160], [180, 155], [352, 152], [452, 172], [452, 92], [367, 70]].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.setLineDash([]);
    [[430, 225], [180, 155], [452, 92], [367, 70]].forEach(([x, y], i) => { g.fillStyle = '#b01818'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); T(String(i + 1), x, y + 1, 12, '#fff', 'center'); });
  });
  // 휘갈긴 손글씨 줄 (읽을 수 없는 글)
  const scrawl = (x, y, w, h = 7, col = 'rgba(30,40,90,.75)') => { g.strokeStyle = col; g.lineWidth = 1.5; g.beginPath(); for (let q = x; q < x + w; q += 3 + r() * 3) { if (r() < .14) g.moveTo(q += 5, y); else g.lineTo(q, y + (r() - .5) * h); } g.stroke(); };
  const lines = (x, w, y0, y1, step, col = 'rgba(60,80,120,.28)') => { g.fillStyle = col; for (let y = y0; y < y1; y += step) g.fillRect(x, y, w, 1); };
  const spine = (w, h) => { const q = g.createLinearGradient(w / 2 - 26, 0, w / 2 + 26, 0); q.addColorStop(0, 'rgba(60,45,25,0)'); q.addColorStop(.5, 'rgba(60,45,25,.55)'); q.addColorStop(1, 'rgba(60,45,25,0)'); g.fillStyle = q; g.fillRect(w / 2 - 26, 0, 52, h); };
  put('plaque', 1028, 4, 124, 500, '#7d5a38', (w, h) => {   // 세로 현판: 나무 바탕에 검은 붓글씨
    for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(${r() < .5 ? '40,24,10' : '190,150,100'},${.05 + r() * .10})`; g.lineWidth = 1 + r() * 2; const x = r() * w; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + (r() - .5) * 14, h * .3, x + (r() - .5) * 14, h * .7, x + (r() - .5) * 8, h); g.stroke(); }
    '경비실'.split('').forEach((t, i) => { g.font = `900 104px "Batang","Gungsuh",${PAPER_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(235,205,160,.35)'; g.fillText(t, w / 2 + 1.5, h * (.19 + i * .31) + 2); g.fillStyle = '#17110c'; g.fillText(t, w / 2, h * (.19 + i * .31)); }); });
  put('rules', 1160, 4, 440, 302, '#efe9d6', (w, h) => { g.save(); g.scale(w / 640, h / 440); g.strokeStyle = '#8a7a50'; g.lineWidth = 3; g.strokeRect(14, 14, 612, 412);
  g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = '#1c2a3a'; g.font = `bold 40px ${PAPER_FONT}`; g.fillText('경비원 근무 수칙', 320, 58); g.textAlign = 'left'; g.fillStyle = '#26221a'; g.font = `bold 23px ${PAPER_FONT}`;
  ['1. 출입자는 빠짐없이 대장에 적고 방문증을 준다.', '2. 야간 순찰은 2시간마다 한다.', '3. 순찰 시계는 정해진 자리에서 찍는다.', '4. 열쇠는 장부에 적은 뒤 내주고 돌려받는다.', '5. 이상이 있으면 바로 행정실에 알린다.'].forEach((t, i) => g.fillText(t, 44, 126 + i * 51, 560));
  g.textAlign = 'center'; g.font = `bold 24px ${PAPER_FONT}`; g.fillText('서린고등학교장', 320, 396); g.strokeStyle = 'rgba(180,30,30,.8)'; g.strokeRect(422, 377, 38, 38); g.fillStyle = 'rgba(180,30,30,.85)'; g.font = `bold 16px ${PAPER_FONT}`; g.fillText('직인', 441, 397);
    g.restore(); });
  ['행정실', '교무실', '학부모회'].forEach((t, i) => put('mail' + i, 1604, 4 + i * 48, 140, 44, '#e9e2cc', (w, h) => T(t, w / 2, h / 2 + 1, 26, '#2c2a26', 'center')));
  put('window', 1752, 4, 290, 110, '#f2efe4', (w, h) => { g.strokeStyle = '#2f5b8c'; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12); T('방문하시는 분은', w / 2, 38, 24, '#26364a', 'center'); T('창구에서 대장을 적어 주십시오', w / 2, 74, 19, '#26364a', 'center'); }, 22);
  put('spare', 1752, 118, 110, 30, '#e8e4d4', (w, h) => T('예비 열쇠', w / 2, h / 2 + 1, 19, '#7a1c18', 'center')); put('board', 1870, 118, 110, 30, '#e8e4d4', (w, h) => T('분전반', w / 2, h / 2 + 1, 19, '#1e2a3a', 'center'));
  put('keyLabel', 1604, 152, 400, 58, '#f2eee2', (w, h) => { g.strokeStyle = '#a01818'; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, h - 10); T('열쇠 관리함 · 무단 반출 금지', w / 2, h / 2 + 1, 26, '#a01818', 'center', w - 30); });
  put('barr', 1604, 214, 400, 88, '#e6dfca', (w, h) => T('관계자 외 출입금지', w / 2, h / 2 + 2, 42, '#a8281e', 'center', w - 24));
  const NEWS = [['외부인 출입 안내', '#1f3d5c', ['정문 경비실에서 방문증을 받아', '패용한 뒤 출입하여 주십시오.', '수업 중에는 교실 방문을', '삼가 주시기 바랍니다.'], '행정실'], ['차량 통제 시간', '#7a1c18', ['등교  07:40 ~ 08:20', '하교  16:30 ~ 17:10', '위 시간에는 학생 안전을 위해', '정문으로 차가 다닐 수 없습니다.'], '학생부'], ['분실물 보관', '#2c4a34', ['주운 물건은 경비실 보관실에', '두 주 동안 보관합니다.', '이름을 적고 찾아가십시오.', '우산 · 체육복 · 안경'], '경비실'], ['야간 자율학습', '#3a3a3a', ['18:30 ~ 22:00', '끝난 뒤 22:30 에 건물을 잠급니다.', '남은 학생은 담당 선생님께', '반드시 알립니다.'], '교무부']];
  NEWS.forEach(([t, col, L, by], i) => put('news' + i, 1160 + i * 204, 320, 200, 283, i % 2 ? '#efe9d8' : '#f4f1e8', (w, h) => { g.fillStyle = col; g.fillRect(0, 26, w, 44); T(t, w / 2, 49, 23, '#f6f2e6', 'center', w - 16); L.forEach((l, k) => T(l, 14, 104 + k * 30, 15, '#262626', 'left', w - 24, 'normal')); T('서린고등학교 ' + by, w / 2, h - 30, 16, '#262626', 'center'); g.fillStyle = 'rgba(150,40,30,.7)'; g.beginPath(); g.arc(w / 2, 10, 5, 0, 7); g.fill(); }));
  put('ledger', 1160, 612, 360, 252, '#efe7cf', (w, h) => {   // 열쇠 대출 장부: 마지막 줄 펌프실 22:50 · 들어온 시각이 비었다
    [8, w / 2 + 8].forEach((x, p) => { const cw = w / 2 - 18; T(p ? '10월 12일' : '열쇠 대출 장부', x + cw / 2, 18, 15, '#3a2a1a', 'center'); lines(x, cw, 34, h - 6, 20); [0, .40, .70].forEach(q => { g.fillStyle = 'rgba(120,60,50,.35)'; g.fillRect(x + cw * q, 34, 1, h - 40); });
      ['열쇠', '나감', '들어옴'].forEach((t, i) => T(t, x + cw * [.2, .55, .85][i], 44, 10, '#555', 'center', 1e4, 'normal'));
      const R = p ? [['체육관', '18:05', '18:40'], ['방송실', '19:10', '19:55'], ['과학실', '20:20', '21:00'], ['펌프실', '22:50', '']] : [['음악실', '08:10', '08:50'], ['도서실', '09:30', '12:10'], ['창고', '10:20', '10:45'], ['미술실', '13:00', '15:20'], ['체육관', '15:40', '17:30'], ['급식실', '16:10', '16:35']];
      R.forEach(([a, b, c2], i) => { const y = 64 + i * 20; T(a, x + 6, y, 12, '#1c2c5c', 'left', 1e4, 'normal'); T(b, x + cw * .55, y, 12, a === '펌프실' ? '#a01818' : '#1c2c5c', 'center', 1e4, a === '펌프실' ? 'bold' : 'normal'); T(c2, x + cw * .85, y, 12, '#1c2c5c', 'center', 1e4, 'normal'); }); }); spine(w, h); });
  put('diary', 1524, 612, 360, 252, '#eee6d0', (w, h) => { [8, w / 2 + 8].forEach((x, p) => { const cw = w / 2 - 18; lines(x, cw, 34, h - 6, 16); T(p ? '10. 12.' : '순찰 일지', x + cw / 2, 18, 15, '#3a2a1a', 'center'); for (let y = 42; y < h - (p ? 110 : 14); y += 16) scrawl(x + 4, y, cw * (.55 + r() * .42)); }); spine(w, h); });
  put('visit', 1160, 868, 340, 148, '#f0ead8', (w, h) => { T('방문객 출입 대장', w / 2, 14, 14, '#26364a', 'center'); lines(8, w - 16, 28, h - 4, 14); [.2, .45, .78].forEach(q => { g.fillStyle = 'rgba(80,80,90,.4)'; g.fillRect(w * q, 28, 1, h - 34); }); for (let y = 49; y < h - 14; y += 14) [[.03, .13], [.23, .16], [.48, .26], [.81, .12]].forEach(([a, b]) => r() < .9 && scrawl(w * a, y, w * b, 6)); });
  put('tape', 1504, 868, 150, 60, '#d8c8a0', (w, h) => { T('증언 10. 12.', w / 2, 17, 17, '#2a2620', 'center'); g.fillStyle = '#26262a'; g.fillRect(28, 32, 94, 22); [48, 102].forEach(x => { g.fillStyle = '#d8d2c4'; g.beginPath(); g.arc(x, 43, 8, 0, 7); g.fill(); g.fillStyle = '#26262a'; g.beginPath(); g.arc(x, 43, 4, 0, 7); g.fill(); }); });
  Object.entries(SWATCH).forEach(([k, col], i) => { const x = 1030 + i % 4 * 30, y = 516 + (i / 4 | 0) * 30; g.fillStyle = col; g.fillRect(x, y, 26, 26); rects['#' + k] = [(x + 12) / W, 1 - (y + 14) / H, (x + 14) / W, 1 - (y + 12) / H]; });
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.userData.hero = true;
  PAPER = { mat: std({ map: tex, roughness: .88, metalness: 0, name: 'guardPapers10' }), rects };
  return PAPER;
}
// 모양 하나를 종이 그림의 칸 k 로 칠한다 (판은 uv 를 옮기고, 덩어리는 색 칸 하나)
const cell = (geo, k) => { const [u0, v0, u1, v1] = paperAtlas().rects[k]; let q = geo.index ? geo.toNonIndexed() : geo; const u = q.attributes.uv, one = k[0] === '#'; for (let j = 0; j < u.count; j++) u.setXY(j, one ? (u0 + u1) / 2 : u0 + u.getX(j) * (u1 - u0), one ? (v0 + v1) / 2 : v0 + u.getY(j) * (v1 - v0)); return q; };
const M4 = new THREE.Matrix4(), QT = new THREE.Quaternion(), EU = new THREE.Euler(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(1, 1, 1);
const move = (geo, x, y, z, ry = 0, rz = 0, rx = 0) => geo.applyMatrix4(M4.compose(V1.set(x, y, z), QT.setFromEuler(EU.set(rx, ry, rz, 'YXZ')), V2));
const plate = (k, w, h, x, y, z, ry = 0, rz = 0, off = 0) => move(move(cell(new THREE.PlaneGeometry(w, h), k), 0, 0, off, 0, rz), x, y, z, ry);
// 모서리를 둥글린 납작한 덩어리 (바닥 y 0, 가로 w · 깊이 d · 높이 h)
export function slab(w, d, h, rad = .006, bev = .002) { const X = w / 2 - bev, Z = d / 2 - bev, q = Math.min(rad, X, Z), s = new THREE.Shape(); s.moveTo(-X + q, -Z); s.lineTo(X - q, -Z); s.quadraticCurveTo(X, -Z, X, -Z + q); s.lineTo(X, Z - q); s.quadraticCurveTo(X, Z, X - q, Z); s.lineTo(-X + q, Z); s.quadraticCurveTo(-X, Z, -X, Z - q); s.lineTo(-X, -Z + q); s.quadraticCurveTo(-X, -Z, -X + q, -Z);
  const g = new THREE.ExtrudeGeometry(s, { depth: h - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 4 }); g.rotateX(-HP); g.translate(0, bev, 0); return g; }
// 펼친 책: 가운데가 꺼지고 양쪽이 부풀었다 가장자리로 내려가는 종이 면 + 종이 두께 + 표지 (글 위쪽 = -z)
function openBook(k, w, d, t, cover) {
  const n = 18, f = u => { const a = Math.abs(u); return .0035 + t * (.30 + .70 * Math.sin(Math.PI * Math.min(1, .10 + a * .82)) ** .8 * (1 - .35 * a)) * Math.min(1, .25 + a * 9); }, top = new THREE.PlaneGeometry(w, d, n, 1); top.rotateX(-HP); const P = top.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, f(P.getX(i) / (w / 2))); top.computeVertexNormals();
  const sk = []; for (const s of [-1, 1]) { const q = new THREE.PlaneGeometry(w, 1, n, 1), Q = q.attributes.position; for (let i = 0; i < Q.count; i++) Q.setY(i, Q.getY(i) > 0 ? f(Q.getX(i) / (w / 2)) : .003); if (s < 0) q.rotateY(Math.PI); q.translate(0, 0, s * d / 2); sk.push(q); const e = new THREE.PlaneGeometry(d, 1), E = e.attributes.position; for (let i = 0; i < 4; i++) E.setY(i, E.getY(i) > 0 ? f(1) : .003); e.rotateY(s * HP); e.translate(s * w / 2, 0, 0); sk.push(e); }
  const all = [cell(top, k), ...sk.map(q => cell(q, '#cream')), cell(slab(w + .012, d + .012, .004, .004, .001), cover)]; return fuse(all);
}
const fuse = list => { const L = list.map(q => { const o = q.index ? q.toNonIndexed() : q; for (const n of Object.keys(o.attributes)) if (!['position', 'normal', 'uv'].includes(n)) o.deleteAttribute(n); return o; }); return mergeGeometries(L); };
const paperMesh = (G, geos, name) => { const m = new THREE.Mesh(fuse(geos), paperAtlas().mat); m.name = name; m.receiveShadow = true; m.userData.noBatch = m.userData.dynamic = true; G.add(m); return m; };
function buildPapers(Z) {
  const k = kitOf, mail = k('mail'), nt = k('notice'), nm = k('name'), bar = k('barr'), eq = k('eqbox'), pn = k('panel'), kl = k('keylog'), vl = k('vlog'), pt = k('patrol'), ru = k('rule'), A = ANCHORS;
  // 바깥: 현판 · 게시물 넷 · 우편함 이름 셋 · 차단대 글씨 · 창구 안내
  paperMesh(Z.ext, [plate('plaque', .132, .53, nm.x, nm.y, nm.z, nm.ry, 0, .0318), ...[-.415, -.170, .170, .415].map((x, i) => plate('news' + i, .212, .300, nt.x - x, nt.y + [.10, -.02, .06, -.08][i], nt.z, nt.ry, [.012, -.02, .016, -.008][i], .0572)),
    ...[0, 1, 2].map(i => plate('mail' + i, .072, .0225, mail.x - .521 + 1.042 * (i / 3 + 223 / 1344), mail.y - .1046, mail.z, mail.ry, 0, .1425)), ...(isLite() ? [] : [plate('barr', .92, .20, bar.x, .73, bar.z, bar.ry, 0, .048)]), plate('window', .29, .11, 5.378, 1.25, 65.72, -HP)], 'GUARD_PAPER_ext');
  // 근무실: 달력 · 교대표 · 연락망 · 예비 열쇠 글씨 + 책상 · 관제대 위 장부
  const D79 = .79 + D.FL, pads = [['#brown', 0, 0], ['#navy', .021, .07], ['#green', .042, -.09]].map(([c, y, a]) => move(fuse([cell(slab(.21, .29, .003, .004, .001), c), move(cell(slab(.204, .284, .015, .003, .001), '#cream'), 0, .003, 0), move(cell(slab(.21, .29, .003, .004, .001), c), 0, .0178, 0)]), 0, y, 0, a));
  paperMesh(Z.office, [plate('calendar', .32, .397, 5.512, 1.50, k('calendar').z, HP), plate('roster', .32, .411, 5.512, 1.50, k('roster').z, HP), plate('contacts', .23, .307, k('contacts').x, 1.45, 62.512, 0), plate('spare', .106, .036, eq.x, eq.y + .155, eq.z, eq.ry, 0, .1250), plate('keyLabel', .36, .052, eq.x, eq.y + .30, eq.z, eq.ry, 0, .006),
    move(openBook('ledger', .33, .235, .017, '#green'), kl.x, D79, kl.z, kl.ry), move(openBook('diary', .30, .215, .015, '#navy'), A.guardlog.x, D79, A.guardlog.z, HP - .10), move(openBook('visit', .29, .122, .010, '#brown'), vl.x, 1.03, vl.z, HP),
    ...pads.map(q => move(q, A.glog.x, D79, A.glog.z, HP + .12))], 'GUARD_PAPER_office');
  // 뒷방: 순찰 약도 · 근무 수칙 · 분전반 글씨
  paperMesh(Z.back, [plate('patrol', 1.248, .702, pt.x, pt.y, pt.z, 0, 0, .016), plate('rules', .572, .392, ru.x, ru.y, ru.z, ru.ry, 0, .016), plate('board', .11, .032, pn.x, pn.y + .19, pn.z, pn.ry, 0, .1215)], 'GUARD_PAPER_back');
}
// 책상 위 이야기 물건 모형: 무전기 · 보이스레코더 · 증언 카세트 (조사 지점은 game.js). 둥근 모서리 · 안테나 · 다이얼
export function guardDeskThings(OUT) {
  const D79 = .79 + D.FL, A = ANCHORS, cyl = (r0, r1, h, x, y, z, n = 10) => new THREE.CylinderGeometry(r0, r1, h, n).translate(x, y, z);
  const mesh = (list, x, y, z, ry, name) => { const m = new THREE.Mesh(fuse(list), paperAtlas().mat); m.name = name; m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; m.userData.noBatch = m.userData.dynamic = m.userData.rbKeep = m.userData.facNew = m.userData.relaid = true; OUT.add(m); return m; };
  mesh([cell(slab(.064, .040, .178, .010, .003), '#black'), cell(cyl(.0055, .0075, .15, .020, .245, 0), '#grey'), cell(cyl(.0085, .0085, .016, -.014, .184, 0, 14), '#grey'), ...[.060, .072, .084, .096].map(y => cell(new THREE.BoxGeometry(.040, .0035, .003).translate(0, y, .0200), '#grey')), cell(slab(.034, .003, .020, .001, .0005).translate(0, .125, .0205), '#dust'), cell(slab(.010, .044, .050, .003, .001).translate(-.034, .070, 0), '#grey')], A.gradio.x, D79, A.gradio.z, .3, 'GUARD_RADIO');
  mesh([cell(slab(.108, .036, .020, .008, .003), '#grey'), cell(slab(.044, .022, .002, .002, .0005).translate(-.020, .020, 0), '#dust'), ...[.014, .026, .038].map(x => cell(cyl(.0042, .0046, .003, x, .0210, .004, 10), '#black')), cell(cyl(.0052, .0052, .003, .038, .0210, -.008, 10), '#red')], A.guard_recorder.x, D79, A.guard_recorder.z, HP - .2, 'GUARD_RECORDER');
  const tape = mesh([cell(slab(.109, .069, .013, .005, .0015), '#black'), move(cell(new THREE.PlaneGeometry(.092, .040), 'tape'), 0, .0133, -.006, 0, 0, -HP), cell(slab(.060, .012, .002, .002, .0005).translate(0, .013, .026), '#grey')], A.ts_guard.x, D79, A.ts_guard.z, HP - .5, 'GUARD_TAPE');
  const led = new THREE.Mesh(new THREE.SphereGeometry(.0042, 8, 6), new THREE.MeshBasicMaterial({ color: 0x401010 })); led.position.set(A.gradio.x - .002, D79 + .178, A.gradio.z + .010); led.userData.rbKeep = led.userData.facNew = led.userData.relaid = led.userData.dynamic = true; OUT.add(led);
  return { led, tape };
}

// ── 껍데기 재질 · 나누기 ──
const TL = new THREE.TextureLoader(), own = (n, srgb) => { const t = TL.load(new URL(`./assets/tex/${n}.webp`, import.meta.url).href); t.flipY = false; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
function shellMats() {
  const ao = own('guard_ao'); ao.channel = 1; const tm = own('guard_trim_map', true), tn = own('guard_trim_normal'), to = own('guard_trim_orm'), A = { aoMap: ao, aoMapIntensity: 1.1, vertexColors: true }, V = n => new THREE.Vector2(n, n);
  const wall = () => std({ map: outTex('fac_wall'), normalMap: outTex('fac_wall', 'normal'), roughnessMap: outTex('fac_wall', 'rough'), roughness: .8, lightMap: ao, lightMapIntensity: 0, ...A }), trim = o => std({ map: tm, normalMap: tn, roughnessMap: to, metalnessMap: to, roughness: 1, metalness: 1, ...A, ...o });
  const inn = z => ({ ['in:WALL' + z]: wall(), ['in:TRIM' + z]: trim({ lightMap: ao, lightMapIntensity: 0 }) });
  return { 'ex:BRICK': std({ shadowSide: THREE.DoubleSide, map: outTex('brick'), normalMap: outTex('brick', 'normal'), roughnessMap: outTex('brick', 'rough'), roughness: 1, ...A }), 'ex:STUCCO': std({ shadowSide: THREE.DoubleSide, map: outTex('fac_stucco'), normalMap: outTex('fac_stucco', 'normal'), roughnessMap: outTex('fac_stucco', 'rough'), normalScale: V(1.6), ...A }), 'ex:TRIM': trim({ shadowSide: THREE.DoubleSide }),
    'ex:STAIN': std({ map: tm, roughness: .95, transparent: true, depthWrite: false, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), 'GLASS:G': std({ color: 0x9fb2b8, roughness: .05, metalness: .2, transparent: true, opacity: .22, depthWrite: false }), ...inn('|office'), ...inn('|back'), ...inn('|duty') };
}
// 안쪽 메시를 방 묶음별로 나눈다 (세모 가운데 자리로)
function splitRooms(geo) { const P = geo.attributes.position, I = geo.index, out = { office: [], back: [], duty: [] }; for (let i = 0; i < I.count; i += 3) { const [a, b, c] = [I.getX(i), I.getX(i + 1), I.getX(i + 2)], x = SITE.cx + (P.getX(a) + P.getX(b) + P.getX(c)) / 3, z = SITE.cz + (P.getZ(a) + P.getZ(b) + P.getZ(c)) / 3; out[x < LN.a ? 'office' : z < LN.c ? 'back' : 'duty'].push(a, b, c); }
  return Object.entries(out).filter(([, l]) => l.length).map(([k, l]) => { const g = new THREE.BufferGeometry(); for (const n of Object.keys(geo.attributes)) g.setAttribute(n, geo.attributes[n]); g.setIndex(l); const bb = new THREE.Box3(), v = new THREE.Vector3(); for (const i of l) bb.expandByPoint(v.fromBufferAttribute(P, i)); g.boundingBox = bb; g.boundingSphere = bb.getBoundingSphere(new THREE.Sphere()); return [k, g]; }); }
async function buildShell(Z, mats, load) {
  const src = await load(), list = []; src.traverse(o => o.isMesh && list.push(o));
  const add = (grp, geo, mk, n) => { const m = new THREE.Mesh(geo, mats[mk]), soft = /STAIN|GLASS/.test(n); m.name = 'GUARD_SHELL_' + mk.replace(/\W/g, '_'); m.position.set(SITE.cx, 0, SITE.cz); m.receiveShadow = true; m.castShadow = !soft; m.renderOrder = /STAIN/.test(n) ? 1 : /GLASS/.test(n) ? 2 : 0; m.userData.noBatch = m.userData.dynamic = true; grp.add(m); return m; };
  for (const o of list) { const n = o.material.name; if (n.startsWith('in:')) for (const [k, g] of splitRooms(o.geometry)) add(Z.shellIn, g, n + '|' + k, n); else if (mats[n]) add(n === 'ex:STAIN' && isLite() ? new THREE.Group() : Z.ext, o.geometry, n, n); }
}

// ── 등불: 형광등 관 · 둥근 등 · 문 위 등 · 빛 웅덩이 (켜짐은 setLights 한 곳에서) ──
function buildLamps(G, Z) {
  const tubeM = n => new THREE.MeshBasicMaterial({ color: 0x8a8c88, name: 'guardTube_' + n }), M = { office: tubeM('office'), back: tubeM('back'), duty: tubeM('duty') }, by = { office: [], back: [], duty: [] };
  for (const l of LAMPS) { if (l.kind === 'tube') for (const s of [-1, 1]) by[l.room === 'office' ? 'office' : 'back'].push(move(new THREE.CylinderGeometry(.013, .013, 1.18, 8).rotateZ(HP).translate(0, 0, s * .045), l.x, 2.654, l.z, l.ry)); if (l.kind === 'ring') by.duty.push(new THREE.TorusGeometry(.165, .015, 8, 28).rotateX(HP).translate(l.x, 2.665, l.z)); }
  for (const k of Object.keys(by)) { const m = new THREE.Mesh(mergeGeometries(by[k]), M[k]); m.name = 'GUARD_TUBE_' + k; m.userData.noBatch = m.userData.dynamic = true; (k === 'office' ? Z.office : Z.back).add(m); }
  const lights = Object.fromEntries(LIGHT_SLOTS.map(s => { const l = new THREE.PointLight(s.id === 'office' ? 0xeaf3f2 : 0xf3f0e2, 0, s.r + 3, 1.6); l.position.set(s.x, s.y, s.z); l.name = 'GUARD_LIGHT_' + s.id; l.userData.dynamic = true; G.add(l); return [s.id, l]; }));
  // 문 위 젖빛 유리 공 · 창구 모서리 벽등
  const gl = kitOf('lampS'), globeM = std({ color: 0xf4f0e4, roughness: .35, emissive: 0xffc987, emissiveIntensity: 0, name: 'guardGlobe' }), globe = new THREE.Mesh(new THREE.SphereGeometry(.098, 24, 16), globeM); globe.position.set(gl.x, gl.y - .135, gl.z + .19); globe.name = 'GUARD_GLOBE'; globe.userData.noBatch = globe.userData.dynamic = true; Z.ext.add(globe);
  // 빛 웅덩이: 가운데가 밝은 둥근 그림 한 장을 바닥 · 벽에 더해 그린다
  const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), rg = q.createRadialGradient(64, 64, 2, 64, 64, 64); [[0, '#fff'], [.18, '#b4b4b4'], [.42, '#4e4e4e'], [.72, '#141414'], [1, '#000']].forEach(([a, b]) => rg.addColorStop(a, b)); q.fillStyle = rg; q.fillRect(0, 0, 128, 128); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  const glowM = (col, op) => new THREE.MeshBasicMaterial({ color: col, map: tx, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, name: 'guardGlow' });
  const floor = (w, d, x, z) => new THREE.PlaneGeometry(w, d).rotateX(-HP).translate(x, .040, z), glow = (geos, m, n) => { const o = new THREE.Mesh(mergeGeometries(geos), m); o.name = n; o.renderOrder = 3; o.visible = false; o.userData.noBatch = o.userData.dynamic = true; Z.ext.add(o); return o; };
  const warm = glow([floor(4.6, 3.6, gl.x, 68.15), new THREE.PlaneGeometry(2.0, 1.4).rotateY(-HP).translate(SITE.x1 - .014, 2.15, 62.72), floor(2.4, 2.2, 4.75, 62.5)], glowM(0xff9d45, .62), 'GUARD_GLOW_warm');
  const cool = glow([floor(4.4, 6.6, 4.0, 64.55), floor(2.6, 2.6, 6.65, 67.75), floor(3.0, 2.4, 6.65, 61.5)], glowM(0xaac8dc, .40), 'GUARD_GLOW_cool');
  return { M, lights, globe, globeM, warm, cool };
}

// ── 열쇠보관함: 몸통 · 양문은 모델, 고리에 걸린 이야기 열쇠 셋은 여기서 만든다 ──
function keyGeo() { const c = (q, k) => { q = q.index ? q.toNonIndexed() : q; const n = q.attributes.position.count, a = new Float32Array(n * 3), v = k ? [1, 1, 1] : [.78, .70, .46]; for (let i = 0; i < n; i++) a.set(v, i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return q; };
  return mergeGeometries([c(new THREE.TorusGeometry(.0085, .0010, 6, 16).translate(0, -.0085, 0)), c(new THREE.CylinderGeometry(.0095, .0095, .0020, 14).rotateX(HP).translate(-.004, -.026, .001)), c(new THREE.BoxGeometry(.0042, .030, .0018).translate(-.004, -.049, .001)), c(new THREE.BoxGeometry(.0040, .0035, .0018).translate(0, -.056, .001)), c(new THREE.BoxGeometry(.0032, .0035, .0018).translate(-.0005, -.049, .001)), c(slab(.021, .036, .0032, .005, .0008).rotateX(HP).translate(.009, -.040, .004), 1)]); }
function buildKeyCabinet(G) {
  const k = kitOf('keycab'), R = new THREE.Group(); R.position.set(k.x, k.y, k.z); R.rotation.y = k.ry; R.name = 'GUARD_KEYCAB'; R.userData.noBatch = true; G.add(R);   // 문짝 묶음은 모형이 오기 전 비어 있다 → dynamic 이 없으면 빈 묶음 정리(bake.js)가 걷어 가 왼쪽 문짝이 없는 채 열쇠가 드러났다
  const door = (n, s) => { const p = new THREE.Group(); p.position.set(s * .40, 0, .142); p.name = 'GUARD_' + n; p.userData.dynamic = true; R.add(p); return p; }, L = door('KCDL', -1), Rr = door('KCDR', 1);
  const pad = new THREE.Mesh(slab(.022, .012, .004, .003, .001).rotateX(HP), new THREE.MeshBasicMaterial({ color: 0xff4030, name: 'guardPad' })); pad.position.set(-.340, .092, .0155); pad.name = 'GUARD_KEYPAD_LED'; Rr.add(pad);
  const geo = keyGeo(), hookKeys = ANNEX_KEYS.map((q, i) => { const m = new THREE.Mesh(geo, std({ color: 0xffffff, vertexColors: true, metalness: .35, roughness: .38, name: 'guardKey_' + q.id })); m.position.set([-.317, -.275, -.233][i], .206, .024); m.rotation.y = [.12, -.16, .08][i]; m.material.color.set(q.color).lerp(new THREE.Color(1, 1, 1), .25); m.name = 'GUARD_KEY_' + q.id; R.add(m); return m; });
  const cabDoor = { L, R: Rr, t: 0, target: 0, set(t) { this.t = t; L.rotation.y = -1.9 * t; Rr.rotation.y = 1.9 * t; } };
  const ready = Promise.all([cloneModel('guard/SM_GRD_KCDL').then(m => L.add(m)), cloneModel('guard/SM_GRD_KCDR').then(m => Rr.add(m))]);
  return { cabDoor, cabPad: pad, hookKeys, ready };
}

const loadShell = () => new Promise((ok, no) => new GLTFLoader().load(new URL('./assets/models/guard/SM_GRD_SHELL.glb', import.meta.url).href, g => ok(g.scene), undefined, no));
/** 경비실 한 동을 세운다. doorPivot(출입문)은 guardRoom.js 가 돌리고, 등불은 game.js 가 setLights 로, 보이기는 tick(카메라) 이 맡는다 */
export function buildGuardAnnex({ OUT, props, col, model, load = loadShell }) {
  const G = new THREE.Group(); G.name = 'GUARD_ANNEX'; const KEEP = { dynamic: true, rbKeep: true, relaid: true, facNew: true, facKeep: true }; Object.assign(G.userData, KEEP); OUT.add(G);
  const zone = (n, noBatch) => { const g = new THREE.Group(); g.name = 'GUARD_' + n; Object.assign(g.userData, KEEP, noBatch ? { noBatch: true } : {}); G.add(g); return g; };
  const Z = { ext: zone('EXT'), office: zone('OFFICE'), back: zone('BACK'), shellIn: zone('INNER', true) }; Z.small = zone('SMALL'); Z.wall = zone('WALL'); Z.ext.userData.surface = 'concrete';
  G.userData.artAvoid = ART.map(a => ({ x: a.x, z: a.z, y: a.y, r: Math.max(a.w, a.h) / 2 + .1 }));
  const doorPivot = new THREE.Group(); doorPivot.name = 'GUARD_DOOR'; doorPivot.position.set(DOOR.hx, D.FL, DOOR.hz); Object.assign(doorPivot.userData, KEEP, { noBatch: true }); G.add(doorPivot);
  const screens = buildScreens(Z.office), mats = shellMats(), lamps = buildLamps(G, Z), cab = buildKeyCabinet(Z.back); buildPapers(Z);

  const P = (k, label, o = {}) => props.push({ kind: 'ganx', k, floor: 0, x: ANCHORS[k].x, z: ANCHORS[k].z, y: ANCHORS[k].y, r: ANCHORS[k].r, label, ...o });
  P('live', '관제실 CCTV 모니터 월 — 실시간 화면'); P('archive', '2008년 녹화 테이프 열람 (VCR 데크)'); P('ledger', '열쇠 대출 장부 읽기'); P('cabinet', '벽걸이 열쇠보관함 — 비밀번호 입력 (자동 잠금)'); P('lost', '보관실 분실물 상자 뒤지기');
  P('roster', '근무 교대표 읽기 (2008.10)'); P('calendar', '2008년 10월 달력 보기'); P('glocker', '경비원 사물함 열기'); P('kettle', '보온 주전자 만져 보기'); P('contacts', '비상연락망 읽기');

  // 등불: on = 근무실 스위치, live = 경비실 전기, day = 낮(바깥 등은 꺼진다). SW2 · SW3 = 뒷방 · 숙직실, OUT = 바깥 등
  const sw = { SW2: true, SW3: true, OUT: true }, C = v => new THREE.Color(v), OFF = C(0x868883), COOL = C(0xf4faff), RING = C(0xfff3dc); let last = '';
  let porch = null, outside = true, inDuty = false;
  const setLights = ({ on = true, live = true, day = false } = {}) => { API.day = day;
    const a = !!(on && live), b = !!(sw.SW2 && live), c = !!(sw.SW3 && live), x = !!(sw.OUT && live && !day), key = [a, b, c, x, outside, day].join(); if (key === last) return false; last = key; API.lit = { office: a, back: b, duty: c, out: x };
    lamps.M.office.color.copy(a ? COOL : OFF); lamps.M.back.color.copy(b ? COOL : OFF); lamps.M.duty.color.copy(c ? RING : OFF);
    lamps.lights.office.intensity = a ? (outside ? 6.4 : 4.6) : 0; porch = null; place();
    for (const [z, q, v] of [['office', a, outside ? 2.5 : 1.55], ['back', b, 1.35], ['duty', c, 1.35]]) for (const n of ['in:WALL|', 'in:TRIM|']) mats[n + z].lightMapIntensity = q ? v : 0;
    lamps.globeM.emissiveIntensity = x ? 2.6 : 0; lamps.warm.visible = x; lamps.cool.visible = a && !day; if (blindM) blindM.emissiveIntensity = a ? (outside ? .62 : .34) : 0; if (wlmpM) wlmpM.emissiveIntensity = x ? .5 : 0; if (rackM) rackM.emissiveIntensity = a ? .014 : 0;
    return true;
  };
  // 밖에서 볼 때는 창 안이 더 밝다 (어두운 데서 들여다보는 눈) · 등불 둘째 자리는 하나로 나눠 쓴다: 밖에 있으면 문 위 둥근 등(벽 · 처마 · 바닥을 데운다), 안에 있으면 뒷방 · 숙직실
  const slot = LIGHT_SLOTS.find(s => s.id === 'back'), ring = LAMPS.find(l => l.id === 'L5'), gp = lamps.globe.position;   // 숙직실에 들어서면 둥근 등 밑으로 옮긴다 (북쪽 벽의 순찰 경로판 · 텔레비전 쪽이 캄캄했다)
  const place = () => { const l = lamps.lights.back, { back: b, duty: c, out: x } = API.lit; const at = outside ? 'out' : inDuty ? 'duty' : 'back'; if (porch !== at) { porch = at; outside ? l.position.set(gp.x, gp.y - .02, gp.z + .16) : inDuty ? l.position.set(ring.x, slot.y, ring.z) : l.position.set(slot.x, slot.y, slot.z); l.color.setHex(outside ? 0xffac5e : 0xf3f0e2); l.distance = outside ? 7.5 : slot.r + 3; } l.intensity = outside ? (x ? 7.0 : 0) : b && c ? 3.6 : b || c ? 2.0 : 0; };
  let blindM = null, wlmpM = null, rackM = null, lastOpt = {}, cctvOn = null;
  const glowMat = (n, col) => { let m = null; G.traverse(o => { if (!m && o.isInstancedMesh && o.name === 'RBM_guard/SM_GRD_' + n) { m = o.material = o.material.clone(); m.emissive = C(col); m.emissiveMap = m.map; m.emissiveIntensity = 0; m.name = 'guard_' + n; } }); return m; };
  const API = { group: G, day: false, zones: Z, k3: true, screens, ...cab, doorPivot, mats, lamps, light: lamps.lights.office, panelM: lamps.M.office, duty: { light: lamps.lights.back, panelM: lamps.M.duty }, sw, lit: {},
    setLights(o = {}) { lastOpt = { ...lastOpt, ...o }; return setLights(lastOpt); },
    toggle(k) { sw[k] = !sw[k]; setLights(lastOpt); return sw[k]; },
    // 화면 전원: 멈춘 화면 여섯은 검게, 실시간 셋은 감춘다 (모형의 어두운 유리가 남는다)
    setCctv(on) { on = !!on; if (on === cctvOn) return; cctvOn = on; screens[3].material.color.setHex(on ? 0xffffff : 0x000000); for (let i = 0; i < 3; i++) screens[i].visible = on; },
    // 멀면 안을 그리지 않는다: 벽 · 천장 24m, 근무실 가구 14m, 작은 소품 6m, 뒷방 = 안에 들어왔거나 문 · 창 바로 앞. 안에서는 외벽에 붙은 것을 뺀다
    tick(x, z, y = 1.6) { const d = Math.hypot(Math.max(SITE.x1 - x, 0, x - SITE.x2), Math.max(SITE.z1 - z, 0, z - SITE.z2)), up = y > 8, inn = inGuard(x, z, .2), si = !up && d < 24, of = !up && d < 14, bk = !up && (inn || d < 3), sm = !up && d < 6; const dt = inn && x > LN.a && z > LN.c; if (outside === inn) { outside = !inn; inDuty = dt; setLights(lastOpt); } else if (dt !== inDuty) { inDuty = dt; place(); } if (Z.office.visible !== of) Z.office.visible = of; if (Z.shellIn.visible !== si) Z.shellIn.visible = si; if (Z.small.visible !== sm) Z.small.visible = sm; if (Z.wall.visible === inn) Z.wall.visible = !inn; if (Z.back.visible !== bk) Z.back.visible = bk; } };
  setLights({ on: false, live: true });
  API.ready = Promise.all([buildShell(Z, mats, load).catch(e => console.warn('[경비실 건물]', e && e.message)), placeGuardKit({ ext: Z.ext, office: Z.office, back: Z.back, small: Z.small, wall: Z.wall }, col), cloneModel('guard/SM_GRD_DOOR').then(m => { m.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); doorPivot.add(m); }).catch(e => console.warn('[경비실 문]', e && e.message)), cab.ready.catch(e => console.warn('[열쇠보관함]', e && e.message))])
    .then(() => { rackM = glowMat('RKB', 0xe4ecee); if (rackM) rackM.emissiveMap = null;   // 녹화기 장의 검은 옆판이 그늘에서 새까만 판으로만 보였다 → 방 안에서 되비친 빛만큼
      blindM = glowMat('BLND', 0xdfeaf0); wlmpM = glowMat('WLMP', 0xffc27a); last = ''; setLights(lastOpt); G.traverse(o => { o.userData.dynamic = true; }); return API; });
  if (model) for (const p of GUARD_PROPS) model(p.name, p.x, p.y, p.z, p.ry, p.s ? { s: p.s } : {});
  return API;
}
