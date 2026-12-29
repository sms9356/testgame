// 엘리베이터 칸 · 승강장 · 승강로의 생김새 (2008년 학교 · 15인승 스테인리스 칸). 움직임은 elevatorCtl.js, 게임 연결은 rebuildGame.js
//   좌표: 건물 안쪽 좌표. 칸 묶음은 x = 승강기 가운데(EX), z = 바깥벽 겉면(zw) 이 원점, +z 가 복도 쪽 (아래 주석의 u = z − zw)
//   · 스테인리스는 금속 1 이라 환경 반사가 없으면 검다 → 칸 안 · 복도 모습을 식으로 그린 작은 환경맵(가로로 번진 빛 = 헤어라인)을 따로 물린다. 새 실시간 조명 없음(칸 등 한 개는 예전 그대로)
//   · 뒷벽 거울은 다시 그리지 않는다: 칸이 네모라서 셰이더 한 장이 '거울 속 네모 방'을 바로 계산한다 (문이 열리면 거울 속 문도 열린다)
//   · 문을 닫은 칸 밖(승강로)은 어디서도 보이지 않게 막음판을 둔다
import { mergeGeometries } from '../vendor/addons/utils/BufferGeometryUtils.js';

export const DIM = Object.freeze({
  W: .8, D1: -.20, D2: -1.70, H: 2.3, DW: .45, DH: 2.10, FL: .02,   // 칸 안 반폭 · 앞벽 · 뒷벽 · 높이 / 문 반폭 · 높이 / 바닥 마감 두께
  LAND: .150, CARD: -.142,   // 승강장 문 · 칸 문의 u
  WALL: .30, FACE: .312, OPEN: .52, OPENH: 2.16,   // 벽 두께 · 복도 쪽 마감면(벽돌 위 12mm 도장 마감: 판 · 표지는 이 면에 붙는다) · 벽 구멍 반폭 · 높이 (mainBuilding 의 winsN elev 와 같은 값)
  SHW: .97, SHD: -1.78, SHT: .2,     // 승강로 안 반폭 · 뒤 · 벽 두께
  CALLX: .66, CALLY: 1.0,
});
const D = DIM;
export const LAMP_I = .34, LAMP_Y = 2.23;   // 칸 등(점조명) 세기 — 나머지 밝기는 칸 환경맵이 채운다 (세면 스테인리스에 하얀 점이 맺힌다)
// ── 버튼 자리 (칸: x · y · u, 칸 바닥 기준 / 승강장: 층 바닥 기준). 세로 조작반은 앞벽(문 오른쪽, 안에서 문을 볼 때), 가로 조작반은 들어가며 오른쪽 옆벽
export const PANEL = { x: -.63, y: 1.165, w: .25, h: .73 }, SIDE = { u: -.95, y: 1.005, w: .46, h: .17 };
export function carButtons(n) {
  const L = [], z = D.D1 - .014, col = [-.042, .062], put = (id, f, px, y, r = .021) => L.push({ id, f, face: 'front', x: PANEL.x - px, y, z, r });
  const rows = Math.ceil(n / 2); for (let i = 0; i < n; i++) put('f', i, col[i % 2], 1.165 + (Math.floor(i / 2) - (rows - 1) / 2) * .066);
  put('open', -1, col[0], 1.045); put('close', -1, col[1], 1.045); put('alarm', -1, .010, 1.300);
  const m = n + 2, sp = .066, x0 = -(m) * sp / 2; const side = (id, f, k) => L.push({ id, f, face: 'side', x: D.W - .014, y: SIDE.y - .012, z: SIDE.u + x0 + k * sp, r: .021 });
  for (let i = 0; i < n; i++) side('f', i, i); side('open', -1, n + .2); side('close', -1, n + 1.2); side('alarm', -1, n + 2.2 - .05);
  return L;
}
export function hallButtons(f, n) { const z = D.FACE + .012, L = [], both = f > 0 && f < n - 1; if (f < n - 1) L.push({ id: 'up', dir: 1, x: D.CALLX - .012, y: D.CALLY + (both ? .042 : 0), z, r: .021 }); if (f > 0) L.push({ id: 'down', dir: -1, x: D.CALLX - .012, y: D.CALLY - (both ? .042 : 0), z, r: .021 }); return L; }
// 눈에서 나간 시선이 어느 버튼을 가리키나 (칸 좌표). 버튼보다 조금 넓게(손가락) 잡고, 가장 가까운 하나
export function aimButton(list, o, d, reach = 1.7, slack = .030) {
  let best = null, bd = 1;
  for (const b of list) { const side = b.face === 'side', dn = side ? d.x : b.face === 'front' ? d.z : -d.z; if (dn < .12) continue; const t = side ? (b.x - o.x) / d.x : (b.z - o.z) / d.z; if (!(t > 0) || t > reach) continue;
    const e = side ? Math.hypot(o.z + d.z * t - b.z, o.y + d.y * t - b.y) : Math.hypot(o.x + d.x * t - b.x, o.y + d.y * t - b.y), k = e / (b.r + slack); if (k < bd) { bd = k; best = b; } }
  return best;
}
// ── 설 수 있는 곳 (순수 식 · 시험도 쓴다). lx = x − EX, u = z − zw, pass = 문이 열려 지날 수 있음
export function liftFree(lx, u, r, pass) {
  const a = Math.abs(lx), rd = Math.min(r, .2);   // 문폭 90cm: 문을 지날 때만 어깨를 조금 비튼다
  if (a <= D.W - r && u >= D.D2 + r && u <= D.D1 - r) return true;
  return pass && a <= D.DW - rd && u > D.D1 - r - .001 && u >= D.D2 + r;
}
export const inShaft = (lx, u, pad = 0) => Math.abs(lx) < D.SHW + pad && u > D.SHD - pad && u < 0;
export const inCarBox = (lx, u) => Math.abs(lx) < D.W && u > D.D2 && u < D.D1 + .02;
export const inDoorway = (lx, u) => Math.abs(lx) < D.DW + .22 && u > D.D1 - .22 && u < D.LAND + .3;

// ───────── 그림 ─────────
const cvs = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const FONT = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
// 세로 헤어라인 + 가로 잔흠집 (바탕색). 결의 명암 차가 크면 나무 판자처럼 보인다 → 아주 옅게. 거칠기 그림은 손때 · 닦은 자국
function steelMaps() {
  const S = 512, r = rng(77), col = cvs(S, S, g => { g.fillStyle = '#d3d3d0'; g.fillRect(0, 0, S, S);
    for (let x = 0; x < S; x++) { const v = 203 + r() * 14 | 0; g.fillStyle = `rgba(${v},${v},${v - 2},.75)`; g.fillRect(x, 0, 1, S); }
    for (let i = 0; i < 1500; i++) { const v = r() < .5 ? 172 : 238, y = r() * S; g.fillStyle = `rgba(${v},${v},${v},.05)`; g.fillRect(r() * S | 0, y, 1, 30 + r() * 220); }
    for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(${r() < .6 ? '90,90,88' : '245,245,242'},${.05 + r() * .09})`; g.lineWidth = .6 + r() * .6; const x = r() * S, y = r() * S, L = 20 + r() * 120; g.beginPath(); g.moveTo(x, y); g.lineTo(x + L, y + (r() - .5) * 16); g.stroke(); } });
  const rough = cvs(S, S, g => { g.fillStyle = 'rgb(255,150,255)'; g.fillRect(0, 0, S, S);   // G = 거칠기 (재질 값과 곱해진다)
    for (let x = 0; x < S; x++) { const v = 141 + r() * 20 | 0; g.fillStyle = `rgba(255,${v},255,.7)`; g.fillRect(x, 0, 1, S); }
    for (let i = 0; i < 60; i++) { const x = r() * S, y = r() * S, w = 20 + r() * 70, q = g.createRadialGradient(x, y, 0, x, y, w), v = r() < .7 ? 200 : 120; q.addColorStop(0, `rgba(255,${v},255,.20)`); q.addColorStop(1, `rgba(255,${v},255,0)`); g.fillStyle = q; g.fillRect(x - w, y - w, w * 2, w * 2); } });
  return { col, rough };
}
// 진짜 한글 점자 (2×3 점 · 칸마다 점 번호): 숫자는 수표(3456) + a~d, 층 버튼 옆 · 열림 · 닫힘 · 비상 · 위(상) · 아래(하)
const BR = { 1: [[3, 4, 5, 6], [1]], 2: [[3, 4, 5, 6], [1, 2]], 3: [[3, 4, 5, 6], [1, 4]], 4: [[3, 4, 5, 6], [1, 4, 5]], open: [[1, 2, 5, 6], [5], [1, 3, 5], [2, 6]], close: [[2, 4], [3, 5], [2, 4, 5], [1, 3, 5], [2, 6]], alarm: [[4, 5], [1, 3, 5], [1, 2, 3], [2, 3, 5, 6]], up: [[1, 2, 3], [2, 3, 5, 6]], down: [[2, 4, 5]] };
function braille(g, key, cx, cy, w, h, K) {   // 스테인리스 판 + 볼록점 (K = 1m 당 픽셀)
  g.fillStyle = '#c4c4c0'; g.fillRect(cx - w / 2, cy - h / 2, w, h); g.strokeStyle = 'rgba(40,40,38,.55)'; g.lineWidth = Math.max(1, K * .0008); g.strokeRect(cx - w / 2, cy - h / 2, w, h);
  const cells = BR[key], p = Math.min(w * .92 / (cells.length * 2.55), h * .30), x0 = cx - (cells.length * 2.5 - 1.5) * p / 2;
  cells.forEach((c, i) => c.forEach(d => { const x = x0 + i * p * 2.5 + (d > 3 ? p : 0), y = cy + (((d - 1) % 3) - 1) * p, r = p * .34; g.fillStyle = 'rgba(30,30,28,.6)'; g.beginPath(); g.arc(x + r * .3, y + r * .35, r, 0, 7); g.fill(); g.fillStyle = '#f2f2ee'; g.beginPath(); g.arc(x, y, r * .85, 0, 7); g.fill(); }));
}
const brushed = (g, x, y, w, h, r, base = 176) => { for (let i = 0; i < w; i++) { const v = base + r() * 22 | 0; g.fillStyle = `rgb(${v},${v},${v - 2})`; g.fillRect(x + i, y, 1, h); } };
const rrect = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r); g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath(); };
const screw = (g, x, y, r) => { g.fillStyle = '#8d8d89'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = 'rgba(30,30,30,.7)'; g.lineWidth = r * .35; g.beginPath(); g.moveTo(x - r * .6, y - r * .35); g.lineTo(x + r * .6, y + r * .35); g.moveTo(x - r * .35, y + r * .6); g.lineTo(x + r * .35, y - r * .6); g.stroke(); };
// 버튼 얼굴 기호
function glyph(g, key, x, y, R) {
  const al = key === 'alarm'; const q = g.createRadialGradient(x - R * .3, y - R * .35, 0, x, y, R); q.addColorStop(0, al ? '#ffe27a' : '#e8e8e4'); q.addColorStop(1, al ? '#e0ae22' : '#a9a9a5'); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2);
  g.fillStyle = g.strokeStyle = al ? '#6a1408' : '#1d1f21'; g.lineWidth = R * .13; g.textAlign = 'center'; g.textBaseline = 'middle';
  const tri = (cx, d) => { g.beginPath(); g.moveTo(cx - d * R * .2, y - R * .36); g.lineTo(cx + d * R * .22, y); g.lineTo(cx - d * R * .2, y + R * .36); g.closePath(); g.fill(); }, v3 = d => { g.beginPath(); g.moveTo(x - R * .46, y + d * R * .3); g.lineTo(x, y - d * R * .42); g.lineTo(x + R * .46, y + d * R * .3); g.closePath(); g.fill(); };
  if (key === 'open' || key === 'close') { g.fillRect(x - R * .05, y - R * .48, R * .1, R * .96); const o = key === 'open' ? 1 : -1; tri(x + R * .36, o); tri(x - R * .36, -o); }
  else if (key === 'up') v3(1); else if (key === 'down') v3(-1);
  else if (al) { g.beginPath(); g.arc(x, y - R * .08, R * .34, Math.PI, 0); g.lineTo(x + R * .46, y + R * .34); g.lineTo(x - R * .46, y + R * .34); g.closePath(); g.fill(); g.beginPath(); g.arc(x, y + R * .46, R * .11, 0, 7); g.fill(); g.fillRect(x - R * .05, y - R * .56, R * .1, R * .16); }
  else { g.font = `bold ${R * 1.18}px ${FONT}`; g.fillText(key, x, y + R * .06); }
}
// 판 · 버튼 그림 한 장 (1024²): 세로 조작반 · 가로 조작반 · 부름판 2 · 버튼 얼굴 · 층 표시판
export const ATL = { S: 1024, panel: [0, 0, 340, 993], side: [348, 0, 660, 244], call: [348, 252, 160, 347], call1: [516, 252, 160, 347], face: [348, 612, 80], disp: [700, 252, 300, 80] };
function plateAtlas(n) {
  const r = rng(5), S = ATL.S;
  return cvs(S, S, g => { brushed(g, 0, 0, S, S, r, 178);
    const frame = (x, y, w, h, R) => { rrect(g, x + 2, y + 2, w - 4, h - 4, R); g.strokeStyle = 'rgba(35,35,33,.55)'; g.lineWidth = 3; g.stroke(); rrect(g, x + 5, y + 5, w - 10, h - 10, R); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.stroke(); };
    { const [X, Y, W, H] = ATL.panel, K = W / PANEL.w, px = x => X + W / 2 + x * K, py = y => Y + (PANEL.y + PANEL.h / 2 - y) * K;   // 세로 조작반
      frame(X, Y, W, H, 14); for (const sx of [-1, 1]) for (const sy of [-1, 1]) screw(g, px(sx * .108), Y + H / 2 + sy * (H / 2 - 22), 7);
      g.fillStyle = '#0c0708'; rrect(g, px(-.058), py(1.485), .116 * K, .068 * K, 5); g.fill(); g.strokeStyle = '#555551'; g.lineWidth = 3; g.stroke();
      g.fillStyle = '#17181a'; for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(px(-.036 + i * .009), py(1.377 - j * .009), 2.6, 0, 7); g.fill(); }
      const done = new Set(); for (const b of carButtons(n)) { if (b.face !== 'front') continue; const x = px(PANEL.x - b.x), y = py(b.y), k = b.id === 'f' ? String(b.f + 1) : b.id; done.add(k); g.fillStyle = 'rgba(25,25,24,.5)'; g.beginPath(); g.arc(x, y, .0262 * K, 0, 7); g.fill(); if (k === 'alarm') braille(g, k, x + .062 * K, y, .046 * K, .021 * K, K); else braille(g, k, x - .0465 * K, y, (k.length > 1 ? .042 : .034) * K, .021 * K, K); }
      g.fillStyle = '#26282a'; g.font = `600 ${.0125 * K}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('비상 호출', px(.010 - .066), py(1.300)); g.font = `500 ${.0092 * K}px ${FONT}`; g.fillText('3초 이상 누르세요', px(.010), py(1.264));
      // 열쇠 뚜껑 · 정원 표시
      g.strokeStyle = 'rgba(30,30,30,.7)'; g.lineWidth = 2; g.strokeRect(px(-.06), py(.985), .12 * K, .065 * K); g.fillStyle = '#6e6e6a'; g.beginPath(); g.arc(px(.043), py(.953), 9, 0, 7); g.fill(); g.fillStyle = '#1c1c1c'; g.fillRect(px(.043) - 1.5, py(.953) - 6, 3, 12);
      g.fillStyle = '#26282a'; g.font = `bold ${.0125 * K}px ${FONT}`; g.fillText('정원 15명 · 적재하중 1,000kg', px(0), py(.892)); g.font = `500 ${.0098 * K}px ${FONT}`; g.fillText('승객용  분속 60m', px(0), py(.872)); g.fillText('장애인 겸용', px(0), py(.855)); }
    { const [X, Y, W, H] = ATL.side, K = W / SIDE.w, px = u => X + W / 2 + (u - SIDE.u) * K, py = y => Y + (SIDE.y + SIDE.h / 2 - y) * K; frame(X, Y, W, H, 12); for (const sx of [-1, 1]) for (const sy of [-1, 1]) screw(g, X + W / 2 + sx * (W / 2 - 18), Y + H / 2 + sy * (H / 2 - 18), 6);
      for (const b of carButtons(n)) { if (b.face !== 'side') continue; const x = px(b.z), y = py(b.y), k = b.id === 'f' ? String(b.f + 1) : b.id; g.fillStyle = 'rgba(25,25,24,.5)'; g.beginPath(); g.arc(x, y, .0262 * K, 0, 7); g.fill(); braille(g, k, x, y - .045 * K, (k.length > 1 ? .044 : .034) * K, .021 * K, K); } }
    for (const [key, ys] of [['call', [['up', .042], ['down', -.042]]], ['call1', [['', 0]]]]) { const [X, Y, W, H] = ATL[key], K = W / .12; frame(X, Y, W, H, 10); screw(g, X + W / 2, Y + 20, 7); screw(g, X + W / 2, Y + H - 20, 7);
      for (const [k, y] of ys) { const cx = X + W / 2 - .012 * K, cy = Y + H / 2 - y * K; g.fillStyle = 'rgba(25,25,24,.5)'; g.beginPath(); g.arc(cx, cy, .0262 * K, 0, 7); g.fill(); if (k) braille(g, k, cx + .042 * K, cy, .021 * K, .021 * K, K); } }
    const [fx, fy, fs] = ATL.face; faceKeys(n).forEach((k, i) => glyph(g, k, fx + (i % 8 + .5) * fs, fy + (Math.floor(i / 8) + .5) * fs, fs / 2)); });
}
const faceKeys = n => ['1', '2', '3', '4', 'open', 'close', 'alarm', 'up', 'down'];
// 바닥: 300 각 비닐 타일 + 짙은 테두리, 문 쪽으로 닳은 길 · 구두 자국
function floorCanvas() {
  const K = 400, W = D.W * 2 * K | 0, H = (D.D1 - D.D2) * K | 0, r = rng(31);
  return cvs(W, H, g => { g.fillStyle = '#55554f'; g.fillRect(0, 0, W, H); const b = .15 * K; g.fillStyle = '#b9b7a9'; g.fillRect(b, b, W - b * 2, H - b * 2);
    for (let x = b; x < W - b - 1; x += .3 * K) for (let y = b; y < H - b - 1; y += .3 * K) { const v = (r() - .5) * 12; g.fillStyle = v > 0 ? `rgba(255,252,240,${v / 60})` : `rgba(70,64,50,${-v / 60})`; g.fillRect(x, y, Math.min(.3 * K, W - b - x), Math.min(.3 * K, H - b - y)); }
    for (let i = 0; i < 5200; i++) { const v = r(); g.fillStyle = v < .5 ? `rgba(92,86,72,${.10 + r() * .25})` : `rgba(236,232,218,${.10 + r() * .3})`; g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2); }
    g.strokeStyle = 'rgba(52,48,40,.55)'; g.lineWidth = 1.2; for (let x = b; x <= W - b + 1; x += .3 * K) { g.beginPath(); g.moveTo(x, b); g.lineTo(x, H - b); g.stroke(); } for (let y = b; y <= H - b + 1; y += .3 * K) { g.beginPath(); g.moveTo(b, y); g.lineTo(W - b, y); g.stroke(); }
    const wear = g.createRadialGradient(W / 2, H * .95, 20, W / 2, H * .8, W * .5); wear.addColorStop(0, 'rgba(74,66,52,.42)'); wear.addColorStop(1, 'rgba(74,66,52,0)'); g.fillStyle = wear; g.fillRect(0, 0, W, H);   // 문 앞(그림 아래쪽) 닳은 자리
    for (let i = 0; i < 46; i++) { g.strokeStyle = `rgba(28,26,24,${.08 + r() * .2})`; g.lineWidth = 1 + r() * 2.2; const x = r() * W, y = H * (.25 + r() * .75), a = r() * 6.3, L = 8 + r() * 34; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * L * .5 + 4, y + Math.sin(a) * L * .5, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }
    const ed = g.createLinearGradient(0, 0, W, 0); ed.addColorStop(0, 'rgba(18,16,12,.5)'); ed.addColorStop(.09, 'rgba(18,16,12,0)'); ed.addColorStop(.91, 'rgba(18,16,12,0)'); ed.addColorStop(1, 'rgba(18,16,12,.5)'); g.fillStyle = ed; g.fillRect(0, 0, W, H); });   // 구석에 낀 때
}
// 붙은 것들 (투명 바탕 1024²): 검사 합격증 · 비상시 이용 안내 · 층 안내 · 스티커 · 긁힘 · 손자국. 실제 기관 · 회사 이름은 쓰지 않는다
export const DEC = { S: 1024, cert: [8, 8, 300, 424], help: [316, 8, 300, 424], floors: [624, 8, 300, 424], lean: [8, 444, 190, 190], finger: [206, 444, 190, 190], small: [404, 444, 200, 110], torn: [404, 562, 200, 72], scuff: [8, 644, 600, 170], hand: [616, 444, 400, 370], sign: [8, 824, 190, 190], inter: [206, 824, 300, 110], fst: [514, 824, 190, 190] };
function decalCanvas(bname, notes, n) {
  const r = rng(11);
  return cvs(1024, 1024, g => { g.clearRect(0, 0, 1024, 1024); const T = (s, x, y, px, w = 500, c = '#1e2226', al = 'left') => { g.font = `${w} ${px}px ${FONT}`; g.fillStyle = c; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y); };
    const paper = ([x, y, w, h], c = '#efece0') => { g.fillStyle = c; g.fillRect(x, y, w, h); const q = g.createLinearGradient(x, y, x + w, y + h); q.addColorStop(0, 'rgba(120,96,40,.02)'); q.addColorStop(1, 'rgba(120,96,40,.16)'); g.fillStyle = q; g.fillRect(x, y, w, h); };
    { const [x, y, w, h] = DEC.cert; paper(DEC.cert); g.strokeStyle = '#2f5d4a'; g.lineWidth = 4; g.strokeRect(x + 12, y + 12, w - 24, h - 24); g.lineWidth = 1.2; g.strokeRect(x + 18, y + 18, w - 36, h - 36);
      T('승강기 검사 합격증', x + w / 2, y + 58, 27, 800, '#1d3b30', 'center'); T('정기검사', x + w / 2, y + 86, 15, 600, '#1d3b30', 'center');
      [['설치 장소', '서린고등학교 ' + bname], ['승강기 번호', bname === '본관' ? '제 2004-0317 호' : '제 2004-0318 호'], ['종    류', '승객용 (장애인 겸용)'], ['정원 · 하중', '15명 · 1,000kg'], ['검  사  일', '2008. 3. 11.'], ['유효 기간', '2009. 3. 10. 까지']].forEach(([a, b], i) => { const yy = y + 130 + i * 34; T(a, x + 34, yy, 14, 600, '#444'); T(b, x + 124, yy, 14.5, 600); g.fillStyle = 'rgba(40,60,50,.35)'; g.fillRect(x + 32, yy + 15, w - 64, 1); });
      T('위 승강기는 검사 기준에 맞음을 증명합니다.', x + w / 2, y + 350, 12, 500, '#333', 'center'); g.strokeStyle = 'rgba(178,34,24,.75)'; g.lineWidth = 3; g.strokeRect(x + w - 84, y + 362, 44, 44); T('검사', x + w - 62, y + 376, 15, 800, 'rgba(178,34,24,.8)', 'center'); T('필', x + w - 62, y + 394, 15, 800, 'rgba(178,34,24,.8)', 'center'); }
    { const [x, y, w, h] = DEC.help; paper(DEC.help, '#f4f3ee'); g.fillStyle = '#b3261c'; g.fillRect(x, y, w, 58); T('비상시 이용 안내', x + w / 2, y + 30, 25, 800, '#fff', 'center');
      ['멈추거나 갇혔을 때에는', '1. 당황하지 말고 노란 비상', '   버튼을 3초 이상 누르세요.', '2. 관리실이 나오면 건물 이름과', '   갇힌 층을 알려 주세요.', '3. 문을 억지로 열거나', '   뛰지 마세요.', '4. 정전이면 비상등이 켜지고,', '   가까운 층에서 문이 열립니다.', '불이 나면 계단을 이용하세요.'].forEach((s, i) => T(s, x + 20, y + 88 + i * 29, i === 0 || i === 9 ? 16 : 15, i === 0 || i === 9 ? 800 : 500, i === 9 ? '#b3261c' : '#22262a'));
      T('관리실 (구내) 114', x + w / 2, y + h - 26, 17, 800, '#20324a', 'center'); }
    { const [x, y, w, h] = DEC.floors; paper(DEC.floors, '#f1f3f0'); g.fillStyle = '#2f5d4a'; g.fillRect(x, y, w, 58); T(bname + ' 층별 안내', x + w / 2, y + 30, 25, 800, '#fff', 'center'); const H = (h - 74) / n;
      for (let i = 0; i < n; i++) { const f = n - 1 - i, yy = y + 66 + i * H; g.fillStyle = i % 2 ? 'rgba(47,93,74,.07)' : 'rgba(47,93,74,.15)'; g.fillRect(x + 10, yy, w - 20, H - 4); T(f + 1 + '층', x + 24, yy + H / 2 - 2, 27, 800, '#1d3b30'); const L = (notes[f] || '').split(' · '); L.forEach((s, k) => T(s, x + 96, yy + H / 2 - 2 + (k - (L.length - 1) / 2) * 21, 15.5, 600)); } }
    const tri = ([x, y, w, h], draw, text) => { g.fillStyle = '#f2c81e'; rrect(g, x + 6, y + 6, w - 12, h - 12, 12); g.fill(); g.strokeStyle = '#1b1b1b'; g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x + w / 2, y + 22); g.lineTo(x + w - 32, y + 134); g.lineTo(x + 32, y + 134); g.closePath(); g.stroke(); draw(x + w / 2, y + 96); T(text, x + w / 2, y + 160, 21, 800, '#1b1b1b', 'center'); };
    tri(DEC.lean, (x, y) => { g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + 22, y - 32); g.lineTo(x + 22, y + 28); g.moveTo(x - 16, y + 28); g.lineTo(x + 4, y - 10); g.lineTo(x + 18, y - 4); g.stroke(); g.fillStyle = '#1b1b1b'; g.beginPath(); g.arc(x + 4, y - 26, 9, 0, 7); g.fill(); }, '기대지 마세요');
    tri(DEC.finger, (x, y) => { g.fillStyle = '#1b1b1b'; g.fillRect(x + 8, y - 34, 8, 62); g.lineWidth = 7; g.lineCap = 'round'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x - 30, y - 6 + i * 9); g.lineTo(x + 4, y - 14 + i * 10); g.stroke(); } }, '손 끼임 주의');
    { const [x, y, w, h] = DEC.small; g.fillStyle = '#f3f3ee'; rrect(g, x + 4, y + 4, w - 8, h - 8, 8); g.fill(); g.strokeStyle = '#285a86'; g.lineWidth = 5; g.stroke(); T('문이 열릴 때', x + w / 2, y + 38, 22, 800, '#1f4468', 'center'); T('한 걸음 물러서 주세요', x + w / 2, y + 72, 16, 700, '#1f4468', 'center'); }
    { const [x, y, w, h] = DEC.torn; g.fillStyle = 'rgba(232,228,214,.75)'; g.beginPath(); g.moveTo(x + 6, y + 10); for (let i = 0; i <= 12; i++) g.lineTo(x + 6 + i * (w - 12) / 12, y + 6 + r() * 16); for (let i = 12; i >= 0; i--) g.lineTo(x + 6 + i * (w - 12) / 12, y + h - 6 - r() * 24); g.fill(); for (let i = 0; i < 24; i++) { g.fillStyle = `rgba(150,140,116,${r() * .4})`; g.fillRect(x + r() * w, y + 8 + r() * (h - 20), 8 + r() * 26, 1.5); } }   // 떼다 만 광고 스티커 자국
    { const [x, y, w, h] = DEC.scuff; for (let i = 0; i < 90; i++) { g.strokeStyle = r() < .7 ? `rgba(24,24,26,${.08 + r() * .26})` : `rgba(240,240,236,${.10 + r() * .28})`; g.lineWidth = .8 + r() * 3; const a = x + 20 + r() * (w - 160), b = y + 14 + r() * (h - 28), L = 14 + r() * 110; g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(a + L / 2, b + (r() - .5) * 16, a + L, b + (r() - .5) * 12); g.stroke(); } }   // 발로 찬 · 끌차가 긁은 자국
    { const [x, y, w, h] = DEC.hand; for (let i = 0; i < 26; i++) { const cx = x + 40 + r() * (w - 80), cy = y + 40 + r() * (h - 80), R = 14 + r() * 34, q = g.createRadialGradient(cx, cy, 0, cx, cy, R); q.addColorStop(0, `rgba(196,190,174,${.02 + r() * .04})`); q.addColorStop(1, 'rgba(196,190,174,0)'); g.fillStyle = q; g.fillRect(cx - R, cy - R, R * 2, R * 2); } }   // 손때
    { const [x, y, w, h] = DEC.sign; g.fillStyle = '#e9ece6'; rrect(g, x + 3, y + 3, w - 6, h - 6, 10); g.fill(); g.strokeStyle = '#2f5d4a'; g.lineWidth = 6; g.stroke(); g.save(); g.translate(x + w / 2, y + 74); g.strokeStyle = '#2f5d4a'; g.lineWidth = 6; g.strokeRect(-40, -44, 80, 88); g.fillStyle = '#2f5d4a'; for (const [cx, d] of [[-18, 1], [18, -1]]) { g.beginPath(); g.moveTo(cx - 13, d * 13); g.lineTo(cx, -d * 15); g.lineTo(cx + 13, d * 13); g.fill(); } g.restore(); T('승강기', x + w / 2, y + 152, 30, 800, '#1d3b30', 'center'); }
    { const [x, y, w, h] = DEC.inter; g.fillStyle = '#1f4468'; rrect(g, x + 3, y + 3, w - 6, h - 6, 10); g.fill(); T('정전 · 화재 때에는', x + w / 2, y + 36, 22, 700, '#fff', 'center'); T('계단을 이용하세요', x + w / 2, y + 74, 27, 800, '#ffe27a', 'center'); }
  });
}
// 층 표시 (붉은 점 표시기): 화살표 + 숫자. 점 배열로 그린다
const DOT = { 1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'], 2: ['01110', '10001', '00001', '00110', '01000', '10000', '11111'], 3: ['01110', '10001', '00001', '00110', '00001', '10001', '01110'], 4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'], u: ['00100', '01110', '11111', '00100', '00100', '00100', '00100'], d: ['00100', '00100', '00100', '00100', '11111', '01110', '00100'], E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'], '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'] };
export function drawDisplay(g, W, H, { text = '1', arrow = 0, phase = 0, on = true, emg = false } = {}) {
  g.fillStyle = '#0c0506'; g.fillRect(0, 0, W, H); const p = Math.min(W / 17, H / 9.4), y0 = H / 2 - 3.5 * p + p / 2;
  const put = (key, x0, sh = 0) => { const M = DOT[key]; for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) { const jj = ((j + sh) % 7 + 7) % 7, lit = on && M && M[jj][i] === '1'; g.fillStyle = lit ? emg ? '#ffb020' : '#ff3522' : '#33090b'; g.beginPath(); g.arc(x0 + i * p, y0 + j * p, p * (lit ? .44 : .30), 0, 7); g.fill(); } };
  const s = arrow ? Math.floor(phase) % 7 : 0; put(arrow > 0 ? 'u' : arrow < 0 ? 'd' : null, W / 2 - 6 * p, arrow > 0 ? s : -s); put(text, W / 2 + 2 * p);
}

// ───────── 환경 반사 (식으로 그린 등장방형 그림 → 게임의 환경맵과 같은 크기로 굽는다) ─────────
const box01 = (v, a, b, s) => Math.max(0, Math.min(1, (v - a) / s + .5)) * Math.max(0, Math.min(1, (b - v) / s + .5));
function carRadiance(x, y, z) {   // 칸 안에서 (x,y,z) 쪽을 볼 때의 밝기. 1 = 천장 등판
  const c = { x: 0, y: 1.25, z: (D.D1 + D.D2) / 2 }, tx = x ? ((x > 0 ? D.W : -D.W) - c.x) / x : 1e9, tz = z ? ((z > 0 ? D.D1 : D.D2) - c.z) / z : 1e9, ty = y ? ((y > 0 ? D.H : 0) - c.y) / y : 1e9, t = Math.min(tx, ty, tz), X = c.x + x * t, Y = c.y + y * t, Z = c.z + z * t;
  if (t === ty) return y > 0 ? .13 + .95 * box01(Math.abs(X), .05, .62, .06) * box01(Math.abs(Z - c.z), .05, .56, .06) : .12 + .08 * box01(Math.abs(X), -1, .62, .2);
  const k = Y / D.H, door = t === tz && z > 0; const el = Math.asin(Math.max(-1, Math.min(1, y))); return (door ? .075 : .10) + .40 * k * k * k + .16 * Math.exp(-(((el - .20) / .08) ** 2)) + .09 * Math.exp(-(((el + .27) / .07) ** 2)) - .035 * Math.exp(-(((el + .06) / .06) ** 2)) + (door && Math.abs(Math.abs(X) - .45) < .03 ? .06 : 0) + (Math.abs(Y - .88) < .03 ? .12 : 0) + (t === tz && z < 0 && Y > .95 && Y < 1.85 ? .06 : 0);
}
function hallRadiance(x, y, z) {   // 승강장 앞 복도 (층고 3.1 · 폭 3.6 · 형광등이 복도를 따라 이어진다)
  const cy = 1.3, zc = 1.7, tz = z ? ((z > 0 ? 3.6 : 0) - zc) / z : 1e9, ty = y ? ((y > 0 ? 3.1 : 0) - cy) / y : 1e9, tx = x ? 22 / Math.abs(x) : 1e9, t = Math.min(tx, ty, tz), X = x * t, Y = cy + y * t, Z = zc + z * t;
  if (t === ty && y > 0) { const l = ((X + 1.5) % 3 + 3) % 3 - 1.5; return .10 + 1.1 * box01(l, -.62, .62, .2) * box01(Z, 1.62, 2.0, .16) + .10 * Math.max(0, 1 - Math.abs(Z - 1.8)); }
  if (t === ty) { const l = ((X + 1.5) % 3 + 3) % 3 - 1.5; return .05 + .08 * box01(l, -.7, .7, .8) * box01(Z, 1.2, 2.4, .8); }
  if (t === tx) return .05; return Y < 1.2 ? .13 : .27 + .12 * Math.max(0, 1 - Math.abs(Y - 2.6));
}
export function envEquirect(fn, tint, W = 512, H = 256, blur = .5, low = tint) {   // low = 눈높이 아래 색 (복도 아랫벽의 녹색이 금속에 비친다)
    // 세로 결 금속은 빛을 가로로 번지게 비친다 → 방위각으로 크게 흐린다
  const w = 96, h = 96, a = new Float32Array(w * h); for (let j = 0; j < h; j++) { const th = ((j + .5) / h - .5) * Math.PI, cy = Math.cos(th), sy = Math.sin(th); for (let i = 0; i < w; i++) { let s = 0; for (const q of [.25, .75]) { const ph = ((i + q) / w - .5) * 2 * Math.PI; s += fn(Math.cos(ph) * cy, sy, Math.sin(ph) * cy); } a[j * w + i] = s / 2; } }
  const b = new Float32Array(w * h), R = Math.round(w * .5 / Math.PI * blur * 2.2); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let s = 0, n = 0; for (let k = -R; k <= R; k++) { const g = Math.exp(-4.5 * (k / R) ** 2); s += g * a[j * w + ((i + k) % w + w) % w]; n += g; } b[j * w + i] = s / n; }
  const out = new Float32Array(W * H * 4); for (let y = 0; y < H; y++) { const v = (y + .5) / H * h - .5, j = Math.max(0, Math.min(h - 2, Math.floor(v))), fy = Math.max(0, Math.min(1, v - j)), q = Math.max(0, Math.min(1, (y / H - .47) / .05)), T = tint.map((c, i) => low[i] + (c - low[i]) * q); for (let x = 0; x < W; x++) { const u = (x + .5) / W * w - .5, i = Math.floor(u), fx = u - i, i0 = (i + w) % w, i1 = (i + 1) % w, o = (y * W + x) * 4, L = (b[j * w + i0] * (1 - fx) + b[j * w + i1] * fx) * (1 - fy) + (b[(j + 1) * w + i0] * (1 - fx) + b[(j + 1) * w + i1] * fx) * fy; out[o] = L * T[0]; out[o + 1] = L * T[1]; out[o + 2] = L * T[2]; out[o + 3] = 1; } }
  return { data: out, w: W, h: H };
}

// ───────── 짓기 ─────────
// ctx: { THREE, b(건물), LITE, notes(층별 안내), webgpu }
export function buildLift({ THREE, b, LITE = false, notes = [], webgpu = false }) {
  const n = b.spec.floors, FH = b.spec.FH, EX = b.elevX, zN = b.layout.zN, zw = zN - b.spec.outer, bname = /ANNEX/.test(b.root && b.root.name || '') || b.name === '별관' ? '별관' : '본관';
  const tex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const M = {}, std = (k, o, gloss = true) => { const m = new THREE.MeshStandardMaterial(o); m.name = 'MI_ELEV_' + k; if (gloss) m.userData.keepGloss = true; m.userData.noDetail = true; return (M[k] = m); };
  const sm = steelMaps(), sc = tex(sm.col), sr = tex(sm.rough, false); for (const t of [sc, sr]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const plates = tex(plateAtlas(n)), decT = tex(decalCanvas(bname, notes, n)), flT = tex(floorCanvas());
  std('steel', { map: sc, roughnessMap: sr, color: 0xc0beb8, metalness: 1, roughness: .48 }); std('steelH', { map: sc, roughnessMap: sr, color: 0xbab9b4, metalness: 1, roughness: .52 });   // 칸 안 · 승강장 (거칠기 = 값 × 그림 .59 → 약 .34)
  std('plate', { map: plates, roughnessMap: sr, color: 0xd8d6d0, metalness: 1, roughness: .52 }); std('plateH', { map: plates, roughnessMap: sr, color: 0xd0cec8, metalness: 1, roughness: .55 });
  std('rail', { roughnessMap: sr, map: sc, color: 0xe2e1dc, metalness: 1, roughness: .36 });
  std('floor', { map: flT, roughness: .5, metalness: 0 }); std('paint', { color: 0xd9d7cd, roughness: .7, metalness: 0 });
  std('diff', { color: 0xe9ebe6, emissive: 0xf6f7f0, emissiveIntensity: .9, roughness: .55, metalness: 0 }); std('black', { color: 0x08090a, roughness: 1, metalness: 0 }, false); std('rubber', { color: 0x1c1d1e, roughness: .8, metalness: 0 }, false);
  std('emg', { color: 0xd9d4c4, emissive: 0xffd9a0, emissiveIntensity: 0, roughness: .4, metalness: 0 }); std('yellow', { color: 0xc99f2a, roughness: .72, metalness: 0 }, false);
  std('ring', { color: 0x6b3a36, emissive: 0xff2c14, emissiveIntensity: .05, roughness: .35, metalness: 0 }); std('ringOn', { color: 0xff5a3c, emissive: 0xff2c14, emissiveIntensity: 2.1, roughness: .35, metalness: 0 });
  M.dec = new THREE.MeshStandardMaterial({ map: decT, transparent: true, depthWrite: false, roughness: .62, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); M.dec.name = 'MI_ELEV_dec'; M.dec.userData.noDetail = true; M.decH = M.dec.clone(); M.decH.name = 'MI_ELEV_decH';   // 승강장 쪽 그림은 칸 등의 영향을 받지 않는다
  const dc = document.createElement('canvas'); dc.width = 136; dc.height = 76; const dg = dc.getContext('2d'); drawDisplay(dg, 136, 76); const dt = new THREE.CanvasTexture(dc); dt.colorSpace = THREE.SRGBColorSpace; dt.generateMipmaps = false; dt.minFilter = THREE.LinearFilter;
  M.disp = new THREE.MeshBasicMaterial({ map: dt, toneMapped: false }); M.disp.name = 'MI_ELEV_disp';

  // 형상 모으기: 재질마다 한 덩어리
  const bag = () => new Map(), put = (B, k, g) => { if (!g.index) { const c = g.attributes.position.count, ix = new Uint16Array(c); for (let i = 0; i < c; i++) ix[i] = i; g.setIndex(new THREE.BufferAttribute(ix, 1)); } g.clearGroups(); (B.get(k) || B.set(k, []).get(k)).push(g); return g; };
  const flush = (B, par, name, o = {}) => { const res = {}; for (const [k, L] of B) { const g = mergeGeometries(L, false); L.forEach(q => q.dispose()); const m = new THREE.Mesh(g, M[k] || k); m.name = `elev_${name}_${M[k] ? k : 'brick'}`; m.receiveShadow = !['disp', 'ring', 'ringOn', 'diff', 'dec', 'decH', 'emg'].includes(k); m.castShadow = !!o.cast; m.userData.dynamic = true; if (o.f != null) m.userData.rbStorey = o.f; else m.userData.noP6 = true; if (k === 'dec' || k === 'decH') m.renderOrder = 2; par.add(m); res[k] = m; } return res; };
  const uvBox = (g, w, h, d, s) => { const uv = g.attributes.uv, nn = g.attributes.normal; for (let i = 0; i < uv.count; i++) { const ax = Math.abs(nn.getX(i)), ay = Math.abs(nn.getY(i)); uv.setXY(i, uv.getX(i) * (ax > .5 ? d : w) / s, uv.getY(i) * (ay > .5 ? d : h) / s); } return g; };
  const bx = (B, k, x1, x2, y1, y2, z1, z2, s = .55, du = 0) => { const w = x2 - x1, h = y2 - y1, d = z2 - z1, g = uvBox(new THREE.BoxGeometry(w, h, d), w, h, d, s); if (du) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) + du); } g.translate((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2); return put(B, k, g); };
  const atl = (g, S, [x, y, w, h]) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * w) / S, 1 - (y + (1 - uv.getY(i)) * h) / S); return g; };
  const plane = (B, k, S, cell, w, h, x, y, z, ry) => { const g = atl(new THREE.PlaneGeometry(w, h), S, cell); g.rotateY(ry); g.translate(x, y, z); return put(B, k, g); };
  // 네 귀가 둥근 얇은 판 (조작반 · 부름판): 앞면은 그림, 옆면은 금속
  const plateG = (B, k, cell, w, h, x, y, z, ry, R = .012, T = .006) => { const s = new THREE.Shape(), a = w / 2, q = h / 2; s.moveTo(-a + R, -q); s.lineTo(a - R, -q); s.absarc(a - R, -q + R, R, -Math.PI / 2, 0); s.lineTo(a, q - R); s.absarc(a - R, q - R, R, 0, Math.PI / 2); s.lineTo(-a + R, q); s.absarc(-a + R, q - R, R, Math.PI / 2, Math.PI); s.lineTo(-a, -q + R); s.absarc(-a + R, -q + R, R, Math.PI, Math.PI * 1.5);
    const g = new THREE.ExtrudeGeometry(s, { depth: T - .0015, bevelEnabled: true, bevelThickness: .0015, bevelSize: .0015, bevelOffset: -.0015, bevelSegments: 1, curveSegments: LITE ? 2 : 5 }), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (cell[0] + (p.getX(i) + a) / w * cell[2]) / ATL.S, 1 - (cell[1] + (q - p.getY(i)) / h * cell[3]) / ATL.S); g.rotateY(ry); g.translate(x, y, z); return put(B, k, g); };
  const FK = faceKeys(n), faceCell = k => { const i = FK.indexOf(k), [x, y, s] = ATL.face; return [x + (i % 8) * s, y + Math.floor(i / 8) * s, s, s]; };
  const btn = (B, k, key, q, ry) => { const g = atl(new THREE.CircleGeometry(q.r * .84, LITE ? 14 : 22), ATL.S, faceCell(key)); g.translate(0, 0, .0045); g.rotateY(ry); g.translate(q.x, q.y, q.z); put(B, k, g);   // 버튼 얼굴 + 낮은 기둥
    const c = new THREE.CylinderGeometry(q.r * .84, q.r * .84, .006, LITE ? 14 : 22, 1, true); { const uv = c.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, .02 + uv.getX(i) * .02, .30); } c.rotateX(Math.PI / 2); c.translate(0, 0, .0015); c.rotateY(ry); c.translate(q.x, q.y, q.z); put(B, k, c); };
  const ringG = (B, k, q, ry) => { const g = new THREE.TorusGeometry(q.r * .98, .0034, LITE ? 5 : 7, LITE ? 16 : 26); g.translate(0, 0, .0022); g.rotateY(ry); g.translate(q.x, q.y, q.z); put(B, k, g); };
  const cyl = (B, k, r, len, x, y, z, ax, seg = LITE ? 8 : 14) => { const g = new THREE.CylinderGeometry(r, r, len, seg, 1, false); { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .2, uv.getY(i) * len / .55); } if (ax === 'x') g.rotateZ(Math.PI / 2); else if (ax === 'z') g.rotateX(Math.PI / 2); g.translate(x, y, z); return put(B, k, g); };

  const root = new THREE.Group(); root.name = 'elev_root'; root.position.set(EX, 0, zw); root.userData.dynamic = true; b.root.add(root);   // 승강장은 층마다 걸러 그린다(interiorCull rbStorey). 칸은 층 사이를 오가므로 거르지 않고 보일 때만 켠다(elevatorSys)
  // ── 승강로 탑 (바깥에서 보이는 벽돌) ──
  { const B = bag(), br = b.mats && b.mats.brick || M.paint, cn = b.mats && b.mats.conc || M.paint, top = n * FH + 1.35, W = D.SHW, T = D.SHT, z2 = D.SHD, bb = (m, x1, x2, y1, y2, za, zb) => { const g = uvBox(new THREE.BoxGeometry(x2 - x1, y2 - y1, zb - za), x2 - x1, y2 - y1, zb - za, 1.6); g.translate((x1 + x2) / 2, (y1 + y2) / 2, (za + zb) / 2); put(B, m, g); };
    bb(br, -W - T, W + T, -.3, top, z2 - T, z2); bb(br, -W - T, -W, -.3, top, z2, .01); bb(br, W, W + T, -.3, top, z2, .01); bb(cn, -W - T - .08, W + T + .08, top, top + .22, z2 - T - .08, .0); bb(cn, -W - T, W + T, top + .22, top + .30, z2 - T, -.1);
    const r = flush(B, root, 'shaft', { cast: true }); for (const o of root.children) { delete o.userData.dynamic; delete o.userData.noP6; o.updateMatrix(); } void r; }

  // ── 칸 ──
  const car = new THREE.Group(); car.name = 'elev_car'; car.userData.dynamic = true; car.userData.noP6 = true; root.add(car); const C = bag(), zf = D.D1, zb = D.D2, W = D.W, H = D.H, fl = D.FL;
  { const g = new THREE.PlaneGeometry(W * 2, zf - zb); g.rotateX(-Math.PI / 2); g.translate(0, fl, (zf + zb) / 2); put(C, 'floor', g); }   // 바닥 (그림 아래쪽 = 문 쪽)
  bx(C, 'black', -W - .04, W + .04, -.05, fl - .006, zb - .04, zf + .02);
  // 뒷벽 3장 · 옆벽 3장씩: 판 사이 4mm 홈(검은 바탕이 비친다), 위 띠 · 스테인리스 걸레받이
  bx(C, 'black', -W - .03, W + .03, 0, H + .06, zb - .03, zb - .012); for (const s of [-1, 1]) bx(C, 'black', s > 0 ? W + .012 : -W - .03, s > 0 ? W + .03 : -W - .012, 0, H + .06, zb, zf + .02);
  const J = .002, y1 = .115, y2 = 2.20;
  for (const [a, c, k] of [[-W, -.37, 0], [-.37, .37, .37], [.37, W, .73]]) bx(C, 'steel', a + J, c - J, y1, y2, zb - .012, zb, .55, k);
  const zs = [zb, zb + .5, zb + 1.0, zf]; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) bx(C, 'steel', s > 0 ? W : -W - .012, s > 0 ? W + .012 : -W, y1, y2, zs[i] + J, zs[i + 1] - J, .55, i * .31 + (s > 0 ? .17 : 0));
  bx(C, 'steel', -W, W, y2 + .006, H + .02, zb - .012, zb + .002, .55, .2); for (const s of [-1, 1]) bx(C, 'steel', s > 0 ? W - .002 : -W - .012, s > 0 ? W + .012 : -W + .002, y2 + .006, H + .02, zb, zf, .55, .6);
  bx(C, 'rail', -W, W, fl, y1 - .006, zb - .012, zb + .008); for (const s of [-1, 1]) bx(C, 'rail', s > 0 ? W - .008 : -W - .012, s > 0 ? W + .012 : -W + .008, fl, y1 - .006, zb, zf);   // 걸레받이
  // 앞벽: 양옆 판 · 문 위 인방 · 문설주 안쪽
  for (const s of [-1, 1]) { bx(C, 'steel', s > 0 ? D.DW : -W - .012, s > 0 ? W + .012 : -D.DW, fl, H + .02, zf, zf + .032, .55, .4 + s * .1); bx(C, 'rail', s > 0 ? D.DW + .012 : -W, s > 0 ? W : -D.DW - .012, fl, y1 - .006, zf - .006, zf + .001); }
  bx(C, 'steel', -D.DW - .001, D.DW + .001, D.DH, H + .02, zf, zf + .032, .55, .8);
  bx(C, 'rail', -D.DW - .03, D.DW + .03, -.02, fl + .003, zf, -.085); for (const z of [-.118, -.142, -.166]) bx(C, 'black', -D.DW - .03, D.DW + .03, fl + .0031, fl + .0045, z - .004, z + .004);   // 칸 쪽 문지방 · 홈
  // 천장: 도장 틀 + 우윳빛 등판 4칸 (12cm 턱) · 뒤쪽 환기 구멍 · 비상등 · 감시카메라 돔
  { const yt = H - .12 + .10, xi = .64, z1 = zb + .16, z2 = zf - .16, zm = (z1 + z2) / 2; bx(C, 'paint', -W, W, H, H + .05, zb, zf); const bar = (x1, x2, a, c, h = .045) => bx(C, 'paint', x1, x2, H - h, H + .001, a, c);
    bar(-W, W, zb, z1); bar(-W, W, z2, zf); bar(-W, -xi, z1, z2); bar(xi, W, z1, z2); bar(-.025, .025, z1, z2, .035); bar(-xi, xi, zm - .025, zm + .025, .035); void yt;
    bx(C, 'diff', -xi, xi, H - .018, H - .010, z1, z2); if (!LITE) for (let i = 0; i < 26; i++) bx(C, 'black', -.65 + i * .052 - .005, -.65 + i * .052 + .005, H - .0465, H - .0448, zb + .045, zb + .115);
    bx(C, 'emg', .46, .62, H - .0475, H - .044, zf - .115, zf - .055);
    if (!LITE) { const s = new THREE.SphereGeometry(.043, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); s.translate(-.66, H - .054, zf - .085); put(C, 'black', s); cyl(C, 'paint', .055, .014, -.66, H - .050, zf - .085, 'y', 18); } }
  // 손잡이 3면: 벽에서 5cm, 끝은 벽으로 꺾인다
  { const y = .85, o = .062, r = .017, xs = W - o, z1 = zb + .12, z2 = zf - .22; cyl(C, 'rail', r, (W - .10) * 2, 0, y, zb + o, 'x'); for (const s of [-1, 1]) { cyl(C, 'rail', r, z2 - z1, s * xs, y, (z1 + z2) / 2, 'z'); for (const z of [z1, z2]) { cyl(C, 'rail', r, o, s * (W - o / 2), y, z, 'x'); } for (const x of [W - .10]) cyl(C, 'rail', r, o, s * x, y, zb + o / 2, 'z'); if (!LITE) { cyl(C, 'rail', .009, o, s * (W - o / 2), y - .012, (z1 + z2) / 2, 'x'); cyl(C, 'rail', .009, o, s * .3, y - .012, zb + o / 2, 'z'); for (const z of [z1, z2]) cyl(C, 'rail', .03, .004, s * (W - .002), y, z, 'x'); } } }
  // 조작반 두 개 · 버튼 · 표시창
  const CB = carButtons(n), HB = Array.from({ length: n }, (_, f) => hallButtons(f, n)), key = q => q.id === 'f' ? String(q.f + 1) : q.id;
  plateG(C, 'plate', ATL.panel, PANEL.w, PANEL.h, PANEL.x, PANEL.y, zf - .0005, Math.PI, .012, .007); plateG(C, 'plate', ATL.side, SIDE.w, SIDE.h, W - .0005, SIDE.y, SIDE.u, -Math.PI / 2, .012, .007);
  const RG = new Map(); for (const q of CB) { const ry = q.face === 'front' ? Math.PI : -Math.PI / 2; btn(C, 'plate', key(q), q, ry); const id = key(q); if (!RG.has(id)) RG.set(id, bag()); ringG(RG.get(id), 'ring', q, ry); }
  const dispPlane = (B, w, h, x, y, z, ry) => { const g = new THREE.PlaneGeometry(w, h); g.rotateY(ry); g.translate(x, y, z); put(B, 'disp', g); };
  dispPlane(C, .108, .060, PANEL.x, 1.451, zf - .0094, Math.PI);
  bx(C, 'rubber', -.13, .13, 2.155, 2.245, zf - .012, zf + .001); dispPlane(C, .136, .076, 0, 2.2, zf - .0136, Math.PI);   // 문 위 층 표시
  // 붙은 것들
  const dec = (B, k, w, h, x, y, z, ry, mk = 'dec') => plane(B, mk, DEC.S, DEC[k], w, h, x, y, z, ry), eps = .0016;
  { bx(C, 'rail', -W, -W + .006, 1.255, 1.505, -.985, -.795); dec(C, 'cert', .165, .233, -W + .0078, 1.38, -.89, Math.PI / 2); dec(C, 'help', .165, .233, -W + eps, 1.38, -.655, Math.PI / 2); dec(C, 'floors', .165, .233, W - eps, 1.40, -.50, -Math.PI / 2);
    if (!LITE) { dec(C, 'torn', .11, .04, W - eps, 1.28, -1.42, -Math.PI / 2); dec(C, 'scuff', .62, .17, -.02, .30, zb + eps, 0); for (const s of [-1, 1]) dec(C, 'scuff', .58, .17, s * (W - eps), .26 + s * .04, -1.0 + s * .1, -s * Math.PI / 2); dec(C, 'hand', .44, .42, PANEL.x + .0, 1.62, zf - eps, Math.PI); dec(C, 'hand', .5, .46, W - eps, 1.18, -1.05, -Math.PI / 2); dec(C, 'inter', .15, .055, .63, 1.42, zf - eps, Math.PI); } }
  const cm = flush(C, car, 'car'); const rings = {}; for (const [id, B] of RG) rings[id] = flush(B, car, 'ring' + id).ring;
  // 거울
  const mir = mirror(THREE, car, { LITE, webgpu, n, M, annex: bname === '별관' });
  // 문짝: 스테인리스 판 + 맞닿는 고무 날 + 손때 · 스티커
  const leaf = (par, s, z, k, th, H1, stickers, f = null) => { const B = bag(), a = s < 0 ? -.465 : .003, c = s < 0 ? -.003 : .465; bx(B, k, a, c, fl + .004, H1, z - th / 2, z + th / 2, .55, s < 0 ? .05 : .52); bx(B, 'rubber', s < 0 ? -.004 : 0, s < 0 ? 0 : .004, fl + .006, H1 - .002, z - th / 2 - .0013, z + th / 2 + .0013); stickers(B); const g = new THREE.Group(); g.name = 'elev_leaf'; g.userData.dynamic = true; par.add(g); flush(B, g, 'leaf', { f }); return g; };
  const inFace = s => B => { const z = D.CARD - .0165 - eps; dec(B, s < 0 ? 'lean' : 'finger', .1, .1, s * .22, 1.52, z, Math.PI); if (!LITE) { dec(B, 'hand', .36, .5, s * .2, 1.15, z, Math.PI); dec(B, 'scuff', .40, .12, s * .23, .28, z, Math.PI); } };
  const outFace = s => B => { const z = D.LAND + .0175 + eps; dec(B, s < 0 ? 'finger' : 'lean', .1, .1, s * .22, 1.52, z, 0, 'decH'); if (!LITE) { dec(B, 'hand', .36, .5, s * .2, 1.15, z, 0, 'decH'); dec(B, 'scuff', .40, .12, s * .23, .24, z, 0, 'decH'); } };
  const carL = leaf(car, -1, D.CARD, 'steel', .033, 2.115, inFace(-1)), carR = leaf(car, 1, D.CARD, 'steel', .033, 2.115, inFace(1));
  const lamp = new THREE.PointLight(0xfff6e6, LAMP_I, 4.2, 2); lamp.position.set(0, LAMP_Y, (zf + zb) / 2); lamp.userData.elev = true; lamp.userData.dynamic = true; root.add(lamp);   // 칸을 감춰도 등 개수가 바뀌지 않게 칸 밖에 두고 높이만 맞춘다 (개수가 바뀌면 모든 셰이더를 다시 만든다)

  // ── 승강장 (층마다) ──
  const landing = [], sill = D.WALL, face = D.FACE;
  for (let f = 0; f < n; f++) { const g = new THREE.Group(); g.name = 'elev_land' + f; g.position.y = f * FH; g.userData.dynamic = true; root.add(g); const B = bag();
    // 문틀: 얼굴 45mm · 안쪽 깊이 13cm, 마감면에서 20mm 나온다 (걸레받이가 문틀에 물린다)
    for (const s of [-1, 1]) { bx(B, 'steelH', s > 0 ? D.DW : -D.OPEN - .012, s > 0 ? D.OPEN + .012 : -D.DW, 0, D.OPENH + .012, D.LAND + .0205, face + .020, .55, s * .2); bx(B, 'steelH', s > 0 ? D.DW + .021 : -D.OPEN, s > 0 ? D.OPEN : -D.DW - .021, 0, D.OPENH, -.055, D.LAND - .0195, .55, .3); bx(B, 'black', s > 0 ? D.DW + .026 : -D.SHW, s > 0 ? D.SHW : -D.DW - .026, -.296, 2.6, -.118, -.001); }
    bx(B, 'steelH', -D.DW, D.DW, D.DH, D.OPENH + .012, D.LAND + .0205, face + .020, .55, .6); bx(B, 'black', -D.OPEN + .004, D.OPEN - .004, D.DH + .02, D.OPENH, -.05, D.LAND - .0195); bx(B, 'black', -D.SHW, D.SHW, D.DH + .02, 2.6, -.118, -.001);
    // 문지방 (홈 3줄) + 칸과의 3cm 틈: 틈 아래는 막음판
    bx(B, 'steelH', -D.OPEN, D.OPEN, -.05, fl + .003, -.055, face + .020, .4, .1); for (const z of [D.LAND - .024, D.LAND, D.LAND + .024]) bx(B, 'black', -D.DW, D.DW, fl + .0031, fl + .0045, z - .004, z + .004); bx(B, 'black', -D.SHW, D.SHW, -.14, -.045, -.084, -.05);
    // 층 표시기 (문틀 위 7cm) · 부름판 · 표지 · 점자블록
    bx(B, 'rubber', -.245, .245, 2.24, 2.37, face, face + .028); bx(B, 'steelH', -.25, .25, 2.235, 2.24, face, face + .03); bx(B, 'steelH', -.25, .25, 2.37, 2.375, face, face + .03); dispPlane(B, .188, .105, 0, 2.305, face + .0298, 0);
    const hb = HB[f], hk = hb.length > 1 ? 'call' : 'call1'; plateG(B, 'plateH', ATL[hk], .12, .26, D.CALLX, D.CALLY, face, 0, .010, .010); for (const q of hb) { btn(B, 'plateH', q.id, q, 0); }
    dec(B, 'sign', .15, .15, -.68, 1.62, face + .004, 0, 'decH'); bx(B, 'rubber', -.757, -.603, 1.543, 1.697, face, face + .003); dec(B, 'inter', .20, .073, D.CALLX, 1.255, face + eps, 0, 'decH');
    if (!LITE) dec(B, 'hand', .30, .34, D.CALLX + .02, 1.02, face + eps, 0, 'decH');
    { const cx = D.CALLX - .01, cz = sill + .45, h = .006; bx(B, 'yellow', cx - .15, cx + .15, 0, fl + h, cz - .15, cz + .15); const m = LITE ? 0 : 6; for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) { const s = new THREE.CylinderGeometry(.011, .0175, .005, 8); s.translate(cx - .125 + i * .05, fl + h + .0025, cz - .125 + j * .05); put(B, 'yellow', s); } }   // 점형 블록 36점
    const pm = flush(B, g, 'land', { f }); const hr = {}; for (const q of hb) { const R = bag(); ringG(R, 'ring', q, 0); hr[q.id] = flush(R, g, 'hring', { f }).ring; }
    const L = leaf(g, -1, D.LAND, 'steelH', .035, 2.115, outFace(-1), f), R = leaf(g, 1, D.LAND, 'steelH', .035, 2.115, outFace(1), f); landing.push({ g, L, R, rings: hr, pm }); }

  // ── 매 프레임 ──
  const st = { light: 1, emg: 0, hall: 1, dispKey: '', flick: 0, live: true, vis: true };
  const api = { root, car, carL, carR, lamp, landing, rings, M, n, FH, EX, zw, b, CB, HB, mirror: mir, st, dispCanvas: dc, floorMesh: cm.floor,
    // 환경맵 물리기 (렌더러가 생긴 뒤 한 번). maps = { car, hall }
    setEnv(maps) { const ry = b.root && Math.abs(Math.cos(b.root.rotation.y) + 1) < .01 ? Math.PI : 0; for (const k of ['steel', 'plate', 'rail', 'floor', 'paint', 'dec']) { M[k].envMap = maps.car; M[k].envMapRotation.set(0, ry, 0); M[k].needsUpdate = true; } for (const k of ['steelH', 'plateH']) { M[k].envMap = maps.hall; M[k].envMapRotation.set(0, ry, 0); M[k].needsUpdate = true; } api.levels(); },
    levels() { const e = st.light + st.emg * .08; for (const [k, v] of [['steel', 1.5], ['plate', 1.35], ['rail', 1.3], ['floor', 1.3], ['paint', 1.5], ['dec', .95]]) M[k].envMapIntensity = v * e + .004; M.steelH.envMapIntensity = .9 * st.hall + .006; M.plateH.envMapIntensity = 1.05 * st.hall + .008; M.diff.emissiveIntensity = .9 * st.light; M.emg.emissiveIntensity = st.emg * 1.6; },
    setRing(m, on) { const w = on ? M.ringOn : M.ring; if (m && m.material !== w) m.material = w; },
    display(o) { const k = `${o.text}|${o.arrow}|${o.arrow ? Math.floor(o.phase) % 7 : 0}|${o.on}|${o.emg}`; if (k === st.dispKey) return; st.dispKey = k; drawDisplay(dg, 136, 76, o); dt.needsUpdate = true; } };
  void CB; api.levels(); return api;
}

// ── 거울: 네모난 칸을 셰이더에서 바로 되비춘다 (프로그램 하나 · 로딩 때 함께 준비된다) ──
//   바랜 안전거울이라 조금 뿌옇다. 문 두 짝 · 열린 문 너머 복도 · 천장 등 · 사람 윤곽(뿌연 그림자)까지 식으로 그린다
const MVS = `varying vec3 vP; varying vec2 vUv; void main(){ vP = position; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const MFS = `
uniform vec3 uCam; uniform float uL, uE, uDoor, uFlash, uHall, uT; uniform vec3 uDado; uniform sampler2D tF; uniform vec3 uFd; uniform vec4 uP[2]; varying vec3 vP; varying vec2 vUv;
const vec3 B1 = vec3(-.8, 0., -1.70), B2 = vec3(.8, 2.3, -.20);
float h1(float n){ return fract(sin(n) * 43758.5453); }
float n1(float x){ float i = floor(x), f = fract(x); return mix(h1(i), h1(i + 1.), f * f * (3. - 2. * f)); }
float bx(float v, float a, float b, float s){ return smoothstep(a - s, a + s, v) * (1. - smoothstep(b - s, b + s, v)); }
vec3 wall(vec3 p, float al){ float k = p.y / 2.3, l = .040 + .17 * k * k * k + .05 * exp(-abs(p.y - 1.75) * 3.); l *= .95 + .10 * n1(al * 5. + 3.); l *= .98 + .04 * h1(floor(al * 260.));
  l *= 1. - .7 * bx(abs(fract(al / .5 + .5) - .5), 0., .005, .007); l += .16 * bx(p.y, .835, .868, .004) - .03 * bx(p.y, .80, .83, .01); l *= mix(.75, 1., smoothstep(0., .25, p.y)); return vec3(l, l * .975, l * .93); }
vec3 room(vec3 o, vec3 d){
  vec3 t3 = ((step(0., d) * (B2 - B1) + B1) - o) / d; float t = min(t3.x, min(t3.y, t3.z)); vec3 p = o + d * t, c;
  if (t == t3.y) { if (d.y > 0.) { float g = bx(abs(p.x), .03, .63, .006) * bx(abs(p.z + .95), .03, .58, .006); c = mix(vec3(.20, .198, .185), vec3(1.05, 1.06, 1.02), g); }
      else { vec2 q = p.xz; float e = bx(q.x, -.65, .65, .003) * bx(q.y, -1.55, -.35, .003); c = mix(vec3(.035), vec3(.16, .156, .135), e) * (.85 + .3 * n1(q.x * 31. + q.y * 17.)); } }
  else if (t == t3.x) c = wall(p, p.z);
  else { float a = abs(p.x), s = sign(p.x), op = .45 * uDoor, dr = step(a, .45) * step(p.y, 2.1), hole = step(a, op) * dr;   // 앞벽 · 문
    vec2 uv = vec2(.5 - p.x / 1.6, p.y / 2.3); if (dr > .5) uv.x = .5 - (p.x - s * op) / 1.6; c = texture2D(tF, uv).rgb; c *= c * (3. - 2. * c) * .30 + .06 + .22 * pow(p.y / 2.3, 3.);
    c = mix(c, vec3(.004), dr * (1. - smoothstep(0., .012, abs(a - op))) * step(.02, uDoor));
    if (hole > .5) { vec3 q = p; float w = min((3.4 - q.z) / max(d.z, .001), 9.); vec3 r = q + d * w; float y = r.y; vec3 hc = y > 3.1 ? vec3(.10) : y < 0. ? vec3(.03) : mix(uDado, vec3(.12, .118, .10), step(1.2, y)); return hc * uHall; } }
  return c * (uL + uE * vec3(.085, .066, .042)) + c * uFlash * .34 * smoothstep(.55, 1., d.z);
}
// 사람: 바랜 거울 속 초점이 나간 모습 — 타원 몇 개를 넓게 흐려 섞는다. q = (x, 바라보는 각, z, 키)
void el(vec3 o, vec3 d, vec3 c, vec3 r, vec3 col, float w, inout float A, inout vec4 C){ vec3 a = (o - c) / r, b = d / r; float t = max(0., -dot(a, b) / dot(b, b)), k = 1. - smoothstep(.48, 1.30, length(a + b * t)); A = 1. - (1. - A) * (1. - k * .97); k = k * k * w; C += vec4(col, 1.) * k; }
vec4 who(vec3 o, vec3 d, vec4 q){ if (q.w <= 0.) return vec4(0.); vec3 c = vec3(q.x, 0., q.z), F = vec3(-sin(q.y), 0., -cos(q.y)), S = vec3(F.z, 0., -F.x); float s = q.w / 1.65, A = 0., f = smoothstep(.1, .9, -F.z); vec4 C = vec4(0.); vec3 hair = vec3(.016, .014, .013), skin = vec3(.115, .080, .062), top = vec3(.024, .026, .035), leg = vec3(.020, .020, .023);
  el(o, d, c + vec3(0., 1.545 * s, 0.) - F * .02 * s, vec3(.098, .128, .105) * s, hair, 1., A, C); el(o, d, c + vec3(0., 1.485 * s, 0.) + F * .03 * s, vec3(.062, .080, .07) * s, skin, 2.2 * f, A, C);
  el(o, d, c + vec3(0., 1.335 * s, 0.), vec3(.155, .105, .10) * s, top, 1., A, C); el(o, d, c + vec3(0., 1.12 * s, 0.), vec3(.205, .30, .13) * s, top, 1.4, A, C); el(o, d, c + vec3(0., .84 * s, 0.), vec3(.180, .30, .13) * s, leg, 1., A, C);
  for (float i = -1.; i < 2.; i += 2.) { el(o, d, c + S * i * .195 * s + vec3(0., 1.06 * s, 0.), vec3(.060, .30, .07) * s, top, .7, A, C); el(o, d, c + S * i * .080 * s + vec3(0., .40 * s, 0.), vec3(.085, .52, .10) * s, leg, 1., A, C); }
  return vec4(C.rgb / max(C.a, 1e-4), A); }
void main(){
  vec3 V = normalize(vP - uCam), wob = vec3((n1(vP.y * 2.6) - .5) * .004, (n1(vP.x * 2.2 + 4.) - .5) * .003, 0.); vec3 d = normalize(vec3(V.x, V.y, -V.z) + wob); d += step(abs(d), vec3(1e-4)) * 2e-4;
  vec3 o = vec3(vP.xy, -1.699), c = room(o, d);
  for (int i = 0; i < 2; i++) { vec4 k = who(o, d, uP[i]); c = mix(c, k.rgb * (uL * .85 + uE * vec3(.07, .054, .035) + uFlash * .05), k.a); }
  c *= vec3(.80, .785, .745); float haze = .010 * uL + .0015; c += haze * (1. + 1.4 * smoothstep(.32, .5, max(abs(vUv.x - .5), abs(vUv.y - .5))));
  float sp = smoothstep(.80, 1., n1(vUv.x * 41. + n1(vUv.y * 23.) * 5.) * n1(vUv.y * 37. + 9.)) ; c = mix(c, vec3(.03) * (uL + .05), sp * .30 * smoothstep(.36, .5, max(abs(vUv.x - .5), abs(vUv.y - .5))));   // 가장자리 은막이 삭은 얼룩
  if (uFlash > 0.) { vec3 m = vec3(uCam.xy, 2. * -1.70 - uCam.z) - uCam; float a = max(0., dot(normalize(vP - uCam), normalize(m + vec3(.16, -.2, 0.)))); float on = max(0., dot(uFd, vec3(0., 0., -1.))); c += uFlash * on * (vec3(1., .95, .85) * (pow(a, 900.) * 3.2 + pow(a, 60.) * .35 + pow(a, 8.) * .03)); }
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
function frontCanvas(n) { const r = rng(91); return cvs(512, 736, (g, W, H) => { const K = W / 1.6, X = x => W / 2 - x * K, Y = y => H - y * K; for (let i = 0; i < W; i++) { const v = 136 + r() * 4 | 0; g.fillStyle = `rgb(${v},${v},${v - 3})`; g.fillRect(i, 0, 1, H); }   // 안에서 본 앞벽 (왼쪽 = +x)
  g.fillStyle = 'rgba(12,12,12,.9)'; for (const s of [-1, 1]) g.fillRect(X(s * .45) - 2, Y(2.1), 4, 2.1 * K); g.fillRect(X(.45), Y(2.1) - 2, .9 * K, 4); g.fillRect(X(0) - 1.5, Y(2.1), 3, 2.1 * K);
  g.fillStyle = '#120808'; g.fillRect(X(.13), Y(2.245), .26 * K, .09 * K); g.fillStyle = '#ff5a40'; g.fillRect(X(-.02), Y(2.225), .02 * K, .05 * K);
  const px = X(PANEL.x + PANEL.w / 2), py = Y(PANEL.y + PANEL.h / 2); g.fillStyle = '#b7b7b2'; g.fillRect(px, py, PANEL.w * K, PANEL.h * K); g.strokeStyle = '#444'; g.strokeRect(px, py, PANEL.w * K, PANEL.h * K); g.fillStyle = '#150a0a'; g.fillRect(X(PANEL.x + .055), Y(1.48), .11 * K, .06 * K);
  for (const q of carButtons(n)) if (q.face === 'front') { g.fillStyle = q.id === 'alarm' ? '#e0b030' : '#e6e6e2'; g.beginPath(); g.arc(X(q.x), Y(q.y), .02 * K, 0, 7); g.fill(); g.strokeStyle = '#5a3a36'; g.stroke(); }
  g.fillStyle = '#e8c838'; g.fillRect(X(.27), Y(1.57), .1 * K, .1 * K); g.fillRect(X(-.17), Y(1.57), .1 * K, .1 * K); }); }
function mirror(THREE, car, { webgpu, n, M, annex }) {
  const w = 1.50, h = .90, g = new THREE.PlaneGeometry(w, h); g.translate(0, 1.42, D.D2 + .008); let m;
  if (webgpu) m = new THREE.MeshStandardMaterial({ color: 0xb8bcbc, metalness: 1, roughness: .14 });
  else { const t = new THREE.CanvasTexture(frontCanvas(n)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; m = new THREE.ShaderMaterial({ vertexShader: MVS, fragmentShader: MFS, fog: false, uniforms: { uCam: { value: new THREE.Vector3(0, 1.6, -.6) }, uL: { value: 1 }, uE: { value: 0 }, uDoor: { value: 0 }, uFlash: { value: 0 }, uHall: { value: .5 }, uDado: { value: annex ? new THREE.Vector3(.042, .064, .078) : new THREE.Vector3(.045, .07, .055) },   // 복도 아랫벽: 본관 옥색 · 별관 하늘색
      uT: { value: 0 }, tF: { value: t }, uFd: { value: new THREE.Vector3(0, 0, -1) }, uP: { value: [new THREE.Vector4(), new THREE.Vector4()] } } }); }
  m.name = 'MI_ELEV_mirror'; m.userData.keepGloss = true; const o = new THREE.Mesh(g, m); o.name = 'elev_mirror'; o.userData.dynamic = true; o.userData.noP6 = true; car.add(o);
  // 거울 틀 (얇은 스테인리스 테)
  const L = []; for (const [x1, x2, y1, y2] of [[-w / 2 - .012, w / 2 + .012, .958, .970], [-w / 2 - .012, w / 2 + .012, 1.870, 1.882], [-w / 2 - .012, -w / 2, .970, 1.870], [w / 2, w / 2 + .012, .970, 1.870]]) { const q = new THREE.BoxGeometry(x2 - x1, y2 - y1, .014); q.translate((x1 + x2) / 2, (y1 + y2) / 2, D.D2 + .006); q.clearGroups(); L.push(q); }
  const f = new THREE.Mesh(mergeGeometries(L, false), M.rail); f.name = 'elev_mirframe'; f.userData.dynamic = true; f.userData.noP6 = true; car.add(f);
  return { mesh: o, u: m.uniforms || null, frame: f };
}
// 두 환경맵 굽기: pm = PMREMGenerator (게임의 환경맵과 같은 128 크기 → 새 셰이더가 생기지 않는다)
export function bakeLiftEnv(THREE, pm) {
  const mk = (fn, tint, low) => { const e = envEquirect(fn, tint, 512, 256, .5, low), h = new Uint16Array(e.data.length); for (let i = 0; i < h.length; i++) h[i] = THREE.DataUtils.toHalfFloat(e.data[i]); const t = new THREE.DataTexture(h, e.w, e.h, THREE.RGBAFormat, THREE.HalfFloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.wrapS = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.LinearSRGBColorSpace; t.needsUpdate = true; const rt = pm.fromEquirectangular(t); t.dispose(); return rt.texture; };
  return { car: mk(carRadiance, [1, .995, .965]), hall: mk(hallRadiance, [1, .985, .94], [.90, 1, .95]) };
}
