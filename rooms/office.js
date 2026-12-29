// 본관 2층 교장실 · 회의실 배치표 (v564). 좌표 = 건물 로컬, z1 = 복도 쪽(북) · z2 = 창 쪽(남). 글은 [한국어, 영어, 일본어, 중국어]
//   교장실: 문 쪽 절반은 융단 위 1인용 소파 일곱과 탁자 둘, 창 쪽 절반은 창을 등진 중역 책상과 낮은 장. 서쪽 벽 서적장 · 트로피장 · 금고 · 교훈, 동쪽 벽 수납장 · 역대 교장 · 행사 계획판
//     옛 자리 그대로: 금고(서쪽 벽 z1 + 5.5, 벽과 앞을 비운다) · 녹취기(창가 낮은 장 윗면 .76) · 책상 서랍 · 쪽지 h1 · h4(책상 윗면 .78)
//   회의실: ㄷ자 회의 탁자(동쪽이 열린 앞쪽) · 강연대 · 전동 스크린 · 화이트보드 · 서류장. 여섯 자리만 의자가 빠져나와 있다 — 급한 회의 뒤 급히 치운 방
const PI = Math.PI, HP = PI / 2;
const FL = .03;              // 마룻바닥 윗면: 가구 밑이 마루에 묻히지 않게
const WALNUT = 0x7a645d;     // 밝은 단풍나무 장(LOWC · GLD)에 곱해 책상과 같은 짙은 호두나무 빛으로
const OAK = 0xb39a88;        // 트로피장 · 진열장도 한 톤 눌러 책장과 어울리게
const onFloor = o => ({ y: FL, ...o });

// ── 벽에 붙이는 것 ──
// 벽에 건 것의 자리를 적어 둔다 — 나중에 붙는 벽걸이 장치(인터폰 · 단말기)가 그 앞을 피한다 (rebuildGame.js R.wallDeco)
const hold = (C, R, s, u, y, w, h, d = .06) => { const Y = R.y0 + y, q = { id: 'of' + s + Math.round(u * 10), y1: Y - h / 2, y2: Y + h / 2 }; C.wallDeco.push(s === 'W' ? { ...q, x1: R.x1, x2: R.x1 + d, z1: u - w / 2, z2: u + w / 2 } : s === 'E' ? { ...q, x1: R.x2 - d, x2: R.x2, z1: u - w / 2, z2: u + w / 2 } : { ...q, x1: u - w / 2, x2: u + w / 2, z1: R.z1, z2: R.z1 + d }); };
// 액자 틀 하나 (s = 벽, u = 벽을 따라간 가운데, y = 바닥에서 가운데 높이) → 속 그림 자리 [x, y, z, ry, 보는 방향]
function frame(C, R, s, u, y, w, h, key = 'dkwood', t = .022) {
  const Y = R.y0 + y, a = u - w / 2, b = u + w / 2, y1 = Y - h / 2, y2 = Y + h / 2, n = .004, q = n + t + .003; hold(C, R, s, u, y, w, h);
  if (s === 'W') { C.box(key, R.x1 + n, R.x1 + n + t, y1, y2, a, b); return [R.x1 + q, Y, u, HP, 'x+']; }
  if (s === 'E') { C.box(key, R.x2 - n - t, R.x2 - n, y1, y2, a, b); return [R.x2 - q, Y, u, -HP, 'x-']; }
  C.box(key, a, b, y1, y2, R.z1 + .012 + n, R.z1 + .012 + n + t); return [u, Y, R.z1 + .012 + q, 0, 'z+'];
}
// 원목 징두리 (1.2m — 학교 벽 아랫단의 초록 칠을 모두 덮는다): 네 벽 · 구석 기둥 · 창 밑 · 창턱. 전등 스위치 자리(x1 + .32)는 목수처럼 따낸다
function wainscot(C, R) {
  const { x1, x2, z1, z2, y0 } = R, H = 1.19, n0 = z1 + .012, s0 = z2 - .013;
  const P = (s, k, d1, d2, y1, y2, a, b) => s === 'W' ? C.box(k, x1 + d1, x1 + d2, y0 + y1, y0 + y2, a, b) : s === 'E' ? C.box(k, x2 - d2, x2 - d1, y0 + y1, y0 + y2, a, b) : s === 'N' ? C.box(k, a, b, y0 + y1, y0 + y2, n0 + d1, n0 + d2) : C.box(k, a, b, y0 + y1, y0 + y2, s0 - d2, s0 - d1);
  const run = (s, a, b, h = H, cap = true) => { P(s, 'dkpanel', .004, .018, .031, h, a, b); P(s, 'dkwood', .004, .028, .031, .13, a, b); if (cap) P(s, 'dkwood', .004, .034, h, h + .045, a, b); for (let i = 0, n = Math.max(1, Math.round((b - a) / .9)); i <= n; i++) { const u = a + (b - a - .05) * i / n; P(s, 'dkwood', .018, .025, .13, h, u, u + .05); } };
  run('W', z1 + .18, z2 - .13); run('E', z1 + .18, z2 - .13);
  const dn = R.corr8 ? 2.553 : 1.653; run('N', x1 + dn, x2 - dn);   // 문틀 바깥 선에서 시작한다 (v571: 두 짝 문틀)
  run('N', x2 - .547, x2 - .18); run('N', x1 + .18, x1 + .547, 1.125, false);
  for (const [a, b] of [[x1 + .18, x1 + .274], [x1 + .366, x1 + .547]]) { P('N', 'dkpanel', .004, .018, 1.125, H, a, b); P('N', 'dkwood', .004, .034, H, H + .045, a, b); } P('N', 'dkwood', .0005, .0018, 1.125, H + .045, x1 + .274, x1 + .366);
  run('S', x1 + .18, x1 + .50); run('S', x2 - .50, x2 - .18); run('S', x1 + .50, x2 - .50, .86, false); P('S', 'dkwood', .004, .024, .86, .901, x1 + .50, x2 - .50); C.box('dkwood', x1 + .488, x2 - .488, y0 + .901, y0 + .926, z2 - .056, z2 + .078);
  for (const w of [0, 1]) for (const n of [0, 1]) { const q = (k, d, y1, y2) => C.box(k, w ? x2 - .18 - d : x1 + .001, w ? x2 - .001 : x1 + .18 + d, y0 + y1, y0 + y2, n ? z2 - .13 - d : z1 + .013, n ? z2 - .014 : z1 + .18 + d); q('dkpanel', 0, .031, H); q('dkwood', .016, H, H + .045); q('dkwood', .010, .031, .13); }
}
const trophy = (C, x, y, z, k = 1) => { C.cyl('dkwood', x, y, z, .045 * k, .04 * k, .045 * k, 12); C.cyl('gold', x, y + .04 * k, z, .012 * k, .07 * k, .01 * k, 8); C.cyl('gold', x, y + .11 * k, z, .022 * k, .085 * k, .052 * k, 14); };

// 구겨 던진 종이 뭉치 (색인 있는 구를 울퉁불퉁하게)
const crumple = (C, r, x, y, z, i, col = 0xe6e0d0) => { const g = new C.THREE.SphereGeometry(r, 7, 5), p = g.attributes.position; for (let n = 0; n < p.count; n++) { const a = p.getX(n), b = p.getY(n), c = p.getZ(n), q = 1 + .22 * Math.sin(a / r * 7 + i * 2.1 + b / r * 5) * Math.cos(c / r * 6 - i); p.setXYZ(n, a * q, b * q, c * q); } g.computeVertexNormals(); C.cl(g, col, x, y, z, i); };

// ── 캔버스 그림 (모두 2008년 10월) ──
const SERIF = '"Batang","Nanum Myeongjo",serif', SANS = '"Malgun Gothic","Nanum Gothic",sans-serif', HAND = '"Nanum Pen Script","Malgun Gothic",cursive,sans-serif';
const rnd = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const say = (g, t, x, y, size, col, al = 'left', font = SANS, max) => { g.fillStyle = col; g.textAlign = al; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; max ? g.fillText(t, x, y, max) : g.fillText(t, x, y); };
const ART = {
  rug(g, w, h) { const r = rnd(11); g.fillStyle = '#592a2c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 3000; i++) { g.fillStyle = i % 2 ? 'rgba(18,6,8,.17)' : 'rgba(216,160,130,.08)'; g.fillRect(r() * w, r() * h, 2, 1.3); }
    const m = w * .10; g.strokeStyle = 'rgba(200,164,108,.26)'; g.lineWidth = 1; for (let y = m * 1.9, j = 0; y < h - m * 1.4; y += w * .055, j++) for (let x = m * 1.6 + (j % 2) * w * .04; x < w - m * 1.3; x += w * .08) { const d = w * .011; g.beginPath(); g.moveTo(x, y - d); g.lineTo(x + d, y); g.lineTo(x, y + d); g.lineTo(x - d, y); g.closePath(); g.stroke(); }
    for (const [q, c, l] of [[.018, '#2a1214', 7], [.040, '#b6925c', 3], [.062, '#3a1a1c', 9], [.086, '#b6925c', 1.5]]) { g.strokeStyle = c; g.lineWidth = l * w / 430; g.strokeRect(w * q, w * q, w * (1 - 2 * q), h - w * 2 * q); }
    const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, 'rgba(230,190,160,.12)'); l.addColorStop(.35, 'rgba(230,190,160,0)'); l.addColorStop(1, 'rgba(0,0,0,.10)'); g.fillStyle = l; g.fillRect(0, 0, w, h); },   // 문 쪽은 발길에 결이 누워 조금 밝다
  motto(g, w, h) { g.fillStyle = '#efe6cf'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,90,50,.35)'; g.lineWidth = 2; g.strokeRect(h * .06, h * .06, w - h * .12, h * .88);
    say(g, '校  訓', w * .5, h * .19, h * .10, '#7a6448', 'center', SERIF); say(g, '성실 · 창의 · 봉사', w * .485, h * .56, h * .30, '#17120e', 'center', SERIF, w * .76);
    g.fillStyle = '#a5281e'; g.fillRect(w * .905, h * .70, h * .13, h * .13); g.strokeStyle = '#efe6cf'; g.lineWidth = 1.5; g.strokeRect(w * .905 + h * .025, h * .70 + h * .025, h * .08, h * .08); },
  // 역대 교장 여덟 사람: 액자마다 상반신 · 아래 놋쇠 이름판 (이름은 적지 않는다). 액자 사이는 비운다
  heads(g, w, h) { const n = 8, st = w / n, fw = st * .60, fh = h * .72, y0 = h * .06; g.clearRect(0, 0, w, h);
    for (let i = 0; i < n; i++) { const x = st * (i + .5) - fw / 2, cx = st * (i + .5), old = i / 7, bg = 118 + i * 9; g.save(); g.beginPath(); g.rect(x, y0, fw, fh); g.clip();
      const l = g.createLinearGradient(0, y0, 0, y0 + fh); l.addColorStop(0, `rgb(${bg},${bg - 4},${bg - 14})`); l.addColorStop(1, `rgb(${bg - 44},${bg - 48},${bg - 56})`); g.fillStyle = l; g.fillRect(x, y0, fw, fh);
      const hy = y0 + fh * .40, hr = fw * .185; g.fillStyle = ['#23252a', '#1d2430', '#2a2624', '#20262e'][i % 4]; g.beginPath(); g.ellipse(cx, y0 + fh * 1.02, fw * .46, fh * .36, 0, 0, 7); g.fill();   // 양복 어깨
      g.fillStyle = '#e6e2d8'; g.beginPath(); g.moveTo(cx - fw * .11, y0 + fh * .67); g.lineTo(cx + fw * .11, y0 + fh * .67); g.lineTo(cx, y0 + fh * .92); g.fill(); g.fillStyle = ['#3a2a2a', '#2a3040', '#4a2a20', '#2a3a34'][i % 4]; const tw = fw * (.030 + (i * 5 % 4) * .011); g.fillRect(cx - tw, y0 + fh * .69, tw * 2, fh * .22);   // 셔츠 · 넥타이 (폭이 조금씩 다르다)
      const sk = 172 + (i * 7 % 5) * 6, c = old < .45 ? `rgb(${sk - 10},${sk - 18},${sk - 34})` : `rgb(${sk + 14},${sk - 14},${sk - 40})`; g.fillStyle = c; g.fillRect(cx - hr * .42, hy + hr * .8, hr * .84, hr * .8); g.beginPath(); g.ellipse(cx, hy, hr, hr * 1.28, 0, 0, 7); g.fill();   // 목 · 얼굴
      const hair = ['#2a2826', '#6a6864', '#1c1a1a', '#8c8a86'][(i * 3 + 1) % 4]; g.fillStyle = hair; g.beginPath(); g.ellipse(cx, hy - hr * .52, hr * 1.05, hr * (i % 3 ? .86 : .62), 0, PI, 0); g.fill(); g.fillRect(cx - hr * 1.05, hy - hr * .56, hr * .20, hr * .55); g.fillRect(cx + hr * .85, hy - hr * .56, hr * .20, hr * .55);
      g.fillStyle = 'rgba(30,22,18,.75)'; g.fillRect(cx - hr * .58, hy - hr * .10, hr * .36, hr * .11); g.fillRect(cx + hr * .22, hy - hr * .10, hr * .36, hr * .11); g.fillStyle = 'rgba(90,50,40,.6)'; g.fillRect(cx - hr * .26, hy + hr * .62, hr * .52, hr * .09); g.fillStyle = 'rgba(70,45,32,.28)'; g.fillRect(cx - hr * .07, hy + hr * .05, hr * .15, hr * .36);
      if (i % 3 !== 1) { g.strokeStyle = 'rgba(24,20,18,.85)'; g.lineWidth = Math.max(1, hr * .07); g.strokeRect(cx - hr * .70, hy - hr * .22, hr * .58, hr * .40); g.strokeRect(cx + hr * .12, hy - hr * .22, hr * .58, hr * .40); }   // 안경
      g.restore(); g.strokeStyle = '#c4b48e'; g.lineWidth = h * .012; g.strokeRect(x, y0, fw, fh); g.fillStyle = '#b89a56'; g.fillRect(cx - fw * .34, y0 + fh + h * .045, fw * .68, h * .10); say(g, `제${i + 1}대`, cx, y0 + fh + h * .098, h * .075, '#2a1c0c', 'center', SERIF); } },
  // 10월 행사 계획판: 앞면 두 단 (1~16 · 17~31)
  plan(g, w, h) { g.fillStyle = '#f5f5f0'; g.fillRect(0, 0, w, h); say(g, '10월 행사 계획', w * .5, h * .062, h * .072, '#16233f', 'center', SANS); say(g, '2008', w * .055, h * .064, h * .046, '#16233f'); const top = h * .125, rh = (h * .985 - top) / 17, W = '수목금토일월화', E = { 3: '개천절', 9: '한글날', 12: '방송부 30주년 리허설 (대강당)', 14: '학력평가 1~4교시 (1 · 2학년)', 15: '서린제', 16: '서린제', 17: '서린제', 20: '학부모 상담 주간 ~24일', 24: '가을 체육대회', 28: '2학년 수학여행 ~30일', 31: '독서 감상문 마감' };
    for (const [k, c] of [0, 1].entries()) { const x = w * (.02 + c * .49), cw = w * .47; g.fillStyle = '#dfe6ee'; g.fillRect(x, top, cw, rh); [['일', .05], ['요일', .145], ['행 사', .58]].forEach(([t, u]) => say(g, t, x + cw * u, top + rh * .5, rh * .56, '#23324e', 'center'));
      for (let i = 0; i < 16; i++) { const d = k * 16 + i + 1, y = top + rh * (i + 1); if (d > 31) break; const wd = (d - 1) % 7, red = wd === 4 || d === 3, blue = wd === 3; say(g, String(d), x + cw * .05, y + rh * .52, rh * .60, red ? '#b8281e' : blue ? '#26489a' : '#222', 'center'); say(g, W[wd], x + cw * .145, y + rh * .52, rh * .54, red ? '#b8281e' : blue ? '#26489a' : '#444', 'center'); if (E[d]) say(g, E[d], x + cw * .215, y + rh * .54, rh * .98, '#1d2f66', 'left', HAND, cw * .77); }
      g.strokeStyle = 'rgba(40,56,84,.55)'; g.lineWidth = 1; for (let i = 0; i <= 17; i++) { g.beginPath(); g.moveTo(x, top + rh * i); g.lineTo(x + cw, top + rh * i); g.stroke(); } for (const u of [0, .10, .19, 1]) { g.beginPath(); g.moveTo(x + cw * u, top); g.lineTo(x + cw * u, top + rh * 17); g.stroke(); }
      if (!k) { g.fillStyle = '#ffffff'; g.fillRect(x + cw * .195, top + rh * 13 + 1, cw * .80, rh - 2); g.fillStyle = 'rgba(90,110,160,.10)'; g.fillRect(x + cw * .26, top + rh * 13.30, cw * .34, rh * .34); }   // 13일: 문질러 지운 자리
    }
    const y15 = top + rh * 15; g.strokeStyle = '#c0281e'; g.lineWidth = Math.max(2, rh * .085); g.beginPath(); for (const [x, y] of [[.02, y15 + rh * .5], [.02, y15 + rh * 1.5], [.51, top + rh * 1.5]]) { g.moveTo(w * (x + .47 * .205), y); g.lineTo(w * (x + .47 * .44), y + rh * .03); } g.stroke(); },   // 15 ~ 17일 서린제 위 붉은 줄
  plate(g, w, h) { g.fillStyle = '#120d0a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a98a4a'; g.lineWidth = h * .035; g.strokeRect(h * .08, h * .10, w - h * .16, h * .80); say(g, '교장', w * .25, h * .53, h * .36, '#d8bc78', 'center', SERIF); say(g, '한 경 수', w * .62, h * .53, h * .54, '#ecd9a0', 'center', SERIF); },
  // 회의실 화이트보드: 지난 회의 안건 · 그 옆에 덜 지워진 글씨
  agenda(g, w, h) { g.fillStyle = '#f5f6f2'; g.fillRect(0, 0, w, h); const r = rnd(5); g.lineCap = g.lineJoin = 'round'; for (let i = 0; i < 15; i++) { const x = w * (.05 + r() * .36), y = h * (.12 + r() * .66), L = w * (.05 + r() * .09); g.strokeStyle = `rgba(70,84,130,${.014 + r() * .024})`; g.lineWidth = h * (.05 + r() * .04); g.beginPath(); g.moveTo(x, y); for (let k = 1; k < 6; k++) g.lineTo(x + (k % 2 ? L : 0) + r() * L * .25, y + k * h * .022); g.stroke(); }   // 지우개로 문지른 자국
    ['임시 회의', '10월 12일 당직 보고', '09:00 전까지'].forEach((t, i) => say(g, t, w * (.055 + i * .02), h * (.20 + i * .22), h * .105, 'rgba(52,64,128,.17)', 'left', HAND));
    say(g, '교직원 회의', w * .55, h * .13, h * .095, '#1a2a6c', 'left', HAND, w * .2); say(g, '10. 13.(월) 16:40', w * .965, h * .135, h * .062, '#1a2a6c', 'right', HAND, w * .19); g.strokeStyle = '#1a2a6c'; g.lineWidth = h * .008; g.beginPath(); g.moveTo(w * .545, h * .205); g.lineTo(w * .745, h * .215); g.stroke();
    ['1. 서린제 무기한 연기 안내', '2. 중간고사 결과 분석', '3. 야간 자율학습 감독 배정', '4. 기타'].forEach((t, i) => say(g, t, w * .56, h * (.32 + i * .145), h * .078, '#1a2a6c', 'left', HAND, w * .405)); say(g, '※ 외부 문의는 교무부로', w * .56, h * .91, h * .07, '#b32a22', 'left', HAND, w * .405); },
  // 회의실 사용표 (10월 셋째 주)
  roster(g, w, h) { g.fillStyle = '#fbfaf3'; g.fillRect(0, 0, w, h); say(g, '회의실 사용표', w * .5, h * .075, h * .070, '#1c1c1c', 'center'); say(g, '10월 셋째 주 (13일~17일)', w * .5, h * .145, h * .042, '#555', 'center'); const D = ['월', '화', '수', '목', '금'], T = ['오전', '점심', '오후', '방과 후'], x0 = w * .06, y0 = h * .20, cw = w * .88 / 6, rh = h * .72 / 5; g.fillStyle = '#e4eaf0'; g.fillRect(x0, y0, cw * 6, rh); D.forEach((d, i) => say(g, d, x0 + cw * (i + 1.5), y0 + rh * .5, h * .05, '#222', 'center')); T.forEach((t, i) => say(g, t, x0 + cw * .5, y0 + rh * (i + 1.5), h * .040, '#222', 'center', SANS, cw * .92));
    g.fillStyle = '#f3e6b8'; g.fillRect(x0 + cw * 3, y0 + rh, cw * 3, rh * 4); say(g, '서린제 준비', x0 + cw * 4.5, y0 + rh * 3, h * .066, '#5a3a12', 'center', HAND, cw * 2.7); say(g, '교직원', x0 + cw * 1.5, y0 + rh * 3.30, h * .044, '#1a2a6c', 'center', HAND, cw * .88); say(g, '회의', x0 + cw * 1.5, y0 + rh * 3.70, h * .044, '#1a2a6c', 'center', HAND, cw * .88);
    g.strokeStyle = '#7c838c'; g.lineWidth = 1; for (let i = 0; i <= 5; i++) { g.beginPath(); g.moveTo(x0, y0 + rh * i); g.lineTo(x0 + cw * (i > 1 && i < 5 ? 3 : 6), y0 + rh * i); g.stroke(); } for (const i of [0, 1, 2, 3, 6]) { g.beginPath(); g.moveTo(x0 + cw * i, y0); g.lineTo(x0 + cw * i, y0 + rh * 5); g.stroke(); } },
  baduk(g, w, h) { g.fillStyle = '#d2a65e'; g.fillRect(0, 0, w, h); const r = rnd(3); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(120,74,26,${.03 + r() * .06})`; g.fillRect(r() * w, 0, 1 + r() * 3, h); } const m = w * .045, c = (w - 2 * m) / 18, d = (h - 2 * m) / 18; g.strokeStyle = 'rgba(30,20,10,.8)'; g.lineWidth = w * .0022; g.beginPath(); for (let i = 0; i < 19; i++) { g.moveTo(m + c * i, m); g.lineTo(m + c * i, h - m); g.moveTo(m, m + d * i); g.lineTo(w - m, m + d * i); } g.stroke();
    'cdqdpqcpdnfqqnrkdrcfocnkkqjdqgeqfpoqgddfcgoe'.match(/../g).forEach((p, i) => { const x = m + c * (p.charCodeAt(0) - 97), y = m + d * (p.charCodeAt(1) - 97), q = c * .47, l = g.createRadialGradient(x - q * .35, y - q * .4, q * .08, x, y, q); l.addColorStop(0, i % 2 ? '#ffffff' : '#5a5c62'); l.addColorStop(1, i % 2 ? '#d8d5c8' : '#0c0d10'); g.fillStyle = 'rgba(40,24,8,.35)'; g.beginPath(); g.arc(x + q * .12, y + q * .16, q, 0, 7); g.fill(); g.fillStyle = l; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); }); },
  sign(g, w, h) { g.fillStyle = '#efe6cf'; g.fillRect(0, 0, w, h); say(g, '성실 · 창의 · 봉사', w * .5, h * .54, h * .52, '#17120e', 'center', SERIF, w * .88); },
  noSignal(g, w, h) { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#1a3f9e'); l.addColorStop(1, '#122c74'); g.fillStyle = l; g.fillRect(0, 0, w, h); say(g, '입력 신호 없음', w * .5, h * .47, h * .085, '#e6ecff', 'center'); say(g, '컴퓨터 1', w * .06, h * .09, h * .05, '#b8c8f4'); },
};

// ═════════════ 교장실 ═════════════
const principal = {
  plan(k, R) { const { x1, x2, z1, z2 } = R, xm = (x1 + x2) / 2, { Fa, St, Rm, Gd } = k;
    // 서쪽 벽: 서적장 · 트로피장 · 화분 · (금고 자리 z1 + 5.18 ~ 5.82 는 비운다) · 낮은 책장 둘(위에 교훈 액자) · 교기
    k.put(Rm('BKS2'), x1 + .19, z1 + 1.72, HP, onFloor({ c: [.15, .45, 2], t: 'bookOF' }));
    k.put(Rm('TROP'), x1 + .24, z1 + 3.35, HP, onFloor({ c: [.21, 1.1, 2.06], tint: OAK }));
    k.put('potted_plant_04', x1 + .38, z1 + 4.82, .4, onFloor({ s: 3, c: [.2, .2, .8] }));
    k.put(Rm('BKL'), x1 + .19, z1 + 6.45, HP, onFloor({ c: [.15, .45, .85], top: .88, t: 'motoOF' })); k.put(Rm('BKL'), x1 + .19, z1 + 7.35, HP, onFloor({ c: [.15, .45, .85], top: .88 }));
    k.put(Fa('FLGP'), x1 + .30, z2 - .56, HP - .12, onFloor({ c: [.14, .14, 2.2], t: 'flagOF' }));
    // 동쪽 벽: 옷걸이(뒷문 옆) · 수납장 넷(위에 역대 교장) · 세단기 · 행사 계획판 · 유리장 · 에어컨
    k.put(Fa('COAT'), x2 - .34, z1 + .70, -.5, onFloor({ c: [.17, .17, 1.7], t: 'coatOF' }));
    [1.75, 2.65, 3.55, 4.45].forEach((u, i) => k.put(Rm('LOWC'), x2 - .24, z1 + u, -HP, onFloor({ c: [.21, .45, .9], top: .93, tint: WALNUT, ...(i ? {} : { t: 'portOF' }) })));
    k.put('decor/SM_DEC_D01A', x2 - .24, z1 + 1.53, -HP, { y: .93 }); k.put('decor/SM_DEC_D01B', x2 - .25, z1 + 1.81, -HP + .07, { y: .93 });
    k.put(Gd('KETL'), x2 - .25, z1 + 4.50, -HP + .06, { y: .93 }); k.put('potted_plant_04', x2 - .24, z1 + 3.86, 1.1, { y: .93, s: 1.5 });
    k.put(Fa('SHRD'), x2 - .22, z1 + 5.32, -HP, onFloor({ c: [.155, .22, .77], t: 'shrdOF' }));
    k.hang(Fa('WBRD'), 'E', z1 + 6.42, 1.70, 'planOF', { v: [.62, .72, 1] });
    k.put(Rm('GLD'), x2 - .25, z1 + 7.90, -HP, onFloor({ c: [.22, .45, 2], tint: WALNUT }));
    k.hang(Rm('AC'), 'E', z1 + 8.95, 2.34);
    k.put('potted_plant_04', x2 - .46, z2 - .62, 2.2, onFloor({ s: 3.2, c: [.22, .22, .85] }));
    // 복도 쪽 벽(문과 문 사이): 낮은 책장 · 기념품 진열장 · 정수기 — 모두 1.4m 아래 (위는 채광창)
    [-2.02, -1.10, 1.10].forEach(u => k.put(Rm('BKL'), xm + u, z1 + .21, 0, onFloor({ c: [.45, .15, .85], top: .88 })));
    k.put(Rm('SHOW'), xm, z1 + .42, 0, onFloor({ c: [.605, .355, 1.3], t: 'showOF', tint: OAK }));
    k.put('sf_water_cooler', xm + 2.02, z1 + .33, .04, onFloor({ c: [.22, .26, 1.3], t: 'waterOFP' }));
    k.hang('wall_clock', 'N', xm + 1.35, R.corr8 ? 2.76 : 2.64, undefined, { n: .012 });
    // 응접 자리: 마주 보는 1인용 소파 여섯 + 윗자리 하나 · 탁자 둘
    [2.22, 3.34, 4.42].forEach((u, i) => { k.put(Fa('EXAR'), xm - 1.30 + [0, .03, -.05][i], z1 + u, HP + [.05, -.04, .10][i], onFloor({ c: [.42, .43, .8] })); k.put(Fa('EXAR'), xm + 1.30 + [.06, 0, -.03][i], z1 + u, -HP + [-.12, .03, -.05][i], onFloor({ c: [.42, .43, .8] })); });
    k.put(Fa('EXAR'), xm + .04, z1 + 5.42, PI + .10, onFloor({ c: [.43, .42, .8] }));
    k.put(Fa('CFTB'), xm, z1 + 2.80, HP, onFloor({ c: [.3, .6, .45], top: .48 })); k.put(Fa('CFTB'), xm, z1 + 4.00, -HP, onFloor({ c: [.3, .6, .45], top: .48, t: 'teaOF' }));
    k.put('bcast/SM_BC_FLWR', xm + .01, z1 + 3.40, .6, { y: .48 }); k.put('decor/SM_DEC_D05', xm + .13, z1 + 2.72, -HP + .2, { y: .48 });
    // 교장 책상 (앞판이 손님 쪽) · 창을 등진 의자 · 책상 위 · 앞에 끌어다 놓은 손님 의자 하나
    k.put(Fa('EXDK'), xm, z1 + 7.45, PI, onFloor({ v: [1, .9914, 1], c: [.9, .45, .75], top: .78 }));
    k.put(Fa('EXCH'), xm - .05, z1 + 8.34, PI + .42, onFloor({}));
    k.put(Rm('LCD'), xm + .53, z1 + 7.565, 0, { y: .78, t: 'pcOF' }); k.put(St('PHONE'), xm - .72, z1 + 7.56, .14, { y: .78, t: 'phonOF' }); k.put(Gd('LAMP'), xm - .77, z1 + 7.15, .85, { y: .78, t: 'lampOF' });
    k.put(St('CUP'), xm + .03, z1 + 7.43, .5, { y: .78 }); k.put('decor/SM_DEC_D02', xm + .70, z1 + 7.17, PI, { y: .78 });
    k.put(Fa('PCHR'), xm + .78, z1 + 6.22, -.35, onFloor({}));   // 회의실에 있던 여분 의자 — 거기 줄에서 하나가 빈다
    // 책상 왼편의 곁장 (ㄱ자) · 창가 쪽의 작은 원탁
    k.put(Rm('LOWC'), xm - 1.135, z1 + 8.12, HP, onFloor({ v: [1, .8, 1], c: [.21, .45, .72], top: .75, tint: WALNUT })); k.put(St('CLIP'), xm - 1.12, z1 + 8.36, HP + .3, { y: .75 });
    k.put(Rm('RTBS'), xm + 2.38, z1 + 8.05, .4, onFloor({ c: [.42, .42, .75], top: .78, tint: 0x8c6e58 })); k.put(Rm('LCHR'), xm + 2.36, z1 + 7.29, .06, onFloor({ c: [.21, .24, .83] })); k.put(Rm('LCHR'), xm + 2.50, z1 + 8.86, PI + .28, onFloor({ c: [.23, .25, .83] }));
    // 창가: 낮은 장 다섯 (윗면 .76 — 녹취기 자리 x1 + 2.5 는 비운다) · 화분 · 묶어 걷은 커튼
    for (let i = 0; i < 5; i++) k.put(Rm('LOWC'), xm - 1.9 + i * .9, z2 - .41, PI, onFloor({ v: [1, .8111, 1], c: [.45, .21, .73], top: .76, tint: WALNUT }));
    k.put('potted_plant_04', xm + 1.72, z2 - .40, .3, { y: .76, s: 1.5 });
    for (const u of [x1 + .74, xm - 1.95, xm + 1.95, x2 - .74]) k.put(Rm('CURT'), u, z2 - .092, PI, { y: .945, tint: 0x9a6a62 }); },
  decor(C, R) { const { x1, x2, z1, z2, y0 } = R, xm = (x1 + x2) / 2, y = h => y0 + h; C.darkMats();
    C.box('dkwood', x1, x2, y(.021), y(.031), z1, z2);   // 짙은 마루
    wainscot(C, R);
    for (const x of [x1, x2]) for (let i = 0; i < 5; i++) C.artAvoid.push({ x, z: z1 + 1 + i * 2, y: y(1), r: 1 });   // 자동으로 거는 액자(artFrames)는 이 방에 걸지 않는다: 모델 가구를 벽으로 알고, 거기 적힌 역대 교장(제9 ~ 11대)이 지금 교장(제9대)과 어긋난다
    C.col.push({ x1: x1 + .02, x2: x1 + .66, z1: z1 + 5.18, z2: z1 + 5.82, y1: y0, y2: y0 + .8 });   // 교장실 금고 (game.js 가 세운다): 옛 상자 그대로
    C.paint('ofRug', 3.9, 4.3, xm, y(.0345), z1 + 3.72, 0, ART.rug, { flat: true, px: 110 });
    // 커튼 상자 (창 위)
    C.box('dkwood', x1 + .42, x2 - .42, y(2.46), y(2.62), z2 - .215, z2 - .20); C.box('dkwood', x1 + .42, x2 - .42, y(2.606), y(2.62), z2 - .20, z2 - .02); for (const [a, b] of [[x1 + .42, x1 + .435], [x2 - .435, x2 - .42]]) C.box('dkwood', a, b, y(2.46), y(2.606), z2 - .20, z2 - .02);
    // 서쪽: 교훈 · 달력
    { const [x, h, z, ry] = frame(C, R, 'W', z1 + 6.90, 1.74, 1.62, .62); C.paint('ofMotto', 1.52, .52, x, h, z, ry, ART.motto, { px: 300 }); }
    C.a08('cal', .36, .495, x1 + .010, y(1.64), z1 + 8.38, HP); hold(C, R, 'W', z1 + 8.38, 1.64, .36, .5);
    // 동쪽: 역대 교장 여덟 (마지막 옆에 못 하나)
    for (let i = 0; i < 8; i++) C.box('dkwood', x2 - .024, x2 - .004, y(2.03) - .205, y(2.03) + .205, z1 + 1.52 + i * .46 - .165, z1 + 1.52 + i * .46 + .165);
    hold(C, R, 'E', z1 + 1.52 + 3.5 * .46, 2.03, 3.7, .42); hold(C, R, 'E', z1 + 6.42, 1.70, 1.5, .9); hold(C, R, 'E', z1 + 8.95, 2.49, .92, .3, .25); hold(C, R, 'N', xm + 1.35, R.corr8 ? 2.78 : 2.64, .34, .34);
    C.paint('ofHeads', 3.68, .40, x2 - .0275, y(2.03), z1 + 1.52 + 3.5 * .46, -HP, ART.heads, { px: 260, clear: true }); C.box('alu', x2 - .035, x2 - .001, y(2.215), y(2.221), z1 + 5.197, z1 + 5.203);
    C.paint('ofPlan', 1.40, .765, x2 - .0225, y(1.70), z1 + 6.42, -HP, ART.plan);
    // 북쪽 채광창 위: 태극기
    { const [x, h, z, , f] = frame(C, R, 'N', xm, R.corr8 ? 2.83 : 2.64, .66, .46); C.deco09(6, x, h, z, .57, .38, f); }
    // 수납장 위: 감사패 셋 (방 안쪽을 본다)
    [[2.32, .17, .22], [2.62, .15, .19], [2.93, .18, .24]].forEach(([u, w, h], i) => { const z = z1 + u, x = x2 - .20; C.box('dkwood', x - .035, x + .035, y(.93), y(.952), z - w / 2 - .01, z + w / 2 + .01); C.box(i === 1 ? 'glass' : 'dkwood', x - .008, x + .010, y(.950), y(.952 + h), z - w / 2, z + w / 2); if (i !== 1) C.box('gold', x - .0115, x - .008, y(.952 + h * .10), y(.952 + h * .90), z - w * .40, z + w * .40); C.deco09(3, x - .0145, y(.952 + h * .5), z, w * .72, h * .74, 'x-'); });
    // 복도 쪽 낮은 책장 위: 상장 액자 · 트로피 · 책 몇 권
    for (const [u, c, w, h] of [[-2.22, 3, .26, .22], [-1.18, 0, .30, .22], [1.02, 2, .30, .22]]) { const x = xm + u, z = z1 + .17; C.box('dkwood', x - w / 2, x + w / 2, y(.88), y(.88 + h), z, z + .018); C.box('dkwood', x - .02, x + .02, y(.88), y(.88 + h * .7), z - .08, z); C.deco09(c, x, y(.88 + h / 2), z + .0205, w - .04, h - .04, 'z+'); }
    trophy(C, xm - 1.80, y(.88), z1 + .20, 1.15); trophy(C, xm - 1.62, y(.88), z1 + .17, .9); trophy(C, xm - .78, y(.88), z1 + .20, 1); trophy(C, xm + 1.36, y(.88), z1 + .19, 1.05);
    // 서쪽 낮은 책장 위: 눕힌 책 · 액자
    { const x = x1 + .19; [[.24, .16, .030, 0x3a2424], [.23, .155, .024, 0x24304a], [.21, .15, .028, 0x6a5a3a]].reduce((h, [d, w, t, c], i) => { C.clBox(w, t, d, c, x + i * .006, y(h), z1 + 7.55, .05 - i * .07); return h + t; }, .88); trophy(C, x, y(.88), z1 + 6.22, 1.1); C.box('dkwood', x - .02, x - .004, y(.88), y(1.10), z1 + 6.93, z1 + 7.21); C.box('dkwood', x - .10, x - .02, y(.88), y(1.03), z1 + 7.05, z1 + 7.09); C.deco09(1, x - .0015, y(.99), z1 + 7.07, .24, .18, 'x+'); }
    // 창가 낮은 장 위: 사진 액자 셋 · 탁상 국기 · 책 (방 안쪽을 본다)
    for (const [u, c, w, h] of [[-1.36, 0, .26, .20], [-1.04, 2, .22, .17], [1.28, 1, .24, .18]]) { const x = xm + u, z = z2 - .36; C.box('dkwood', x - w / 2, x + w / 2, y(.76), y(.76 + h), z - .016, z); C.box('dkwood', x - .02, x + .02, y(.76), y(.76 + h * .7), z, z + .08); C.deco09(c, x, y(.76 + h / 2), z - .0185, w - .036, h - .036, 'z-'); }
    { const x = xm + .02, z = z2 - .42; C.cyl('dkwood', x, y(.76), z, .07, .018, .07, 16); C.cyl('gold', x, y(.778), z, .005, .33, .005, 6); C.deco09(6, x - .079, y(1.045), z - .002, .147, .098, 'z-'); C.deco09(6, x - .079, y(1.045), z + .002, .147, .098, 'z+'); }
    for (let i = 0; i < 9; i++) C.book([], i % 4, xm + .36 + i * .034, xm + .391 + i * .034, y(.76), y(.98 + (i * 5 % 4) * .012), z2 - .52, z2 - .33);
    // 책상 위: 명패 · 메모지
    { const g = new C.THREE.BoxGeometry(.42, .088, .016); g.rotateX(.30); C.cl(g, 0x120d0a, xm - .02, y(.8245), z1 + 7.075); C.clBox(.43, .012, .075, 0x120d0a, xm - .02, y(.78), z1 + 7.085); const m = C.paint('ofPlate', .40, .076, xm - .02, y(.8245) + Math.sin(.30) * .011, z1 + 7.075 - Math.cos(.30) * .011, PI, ART.plate, { px: 700 }); m.rotation.x = .30; }
    C.clBox(.09, .022, .09, 0xe9dfae, xm - .52, y(.78), z1 + 7.76, .2);
    // 응접 탁자: 찻잔 네 벌 (한 잔은 가득 찬 그대로)
    [[-.20, 3.62, .012], [-.19, 2.62, .036], [.19, 3.10, .034], [.10, 4.40, .038]].forEach(([u, v, dip]) => { const x = xm + u, z = z1 + v; C.cyl('mug', x, y(.48), z, .040, .009, .058, 18); C.cyl('mug', x, y(.489), z, .024, .052, .036, 18); C.cyl('dkwood', x, y(.5415 - dip * .02), z, .031, .0012, .031, 16); });
    // 원탁 위: 두다 만 바둑 · 돌통 둘. 곁장 위: 결재판 · 사진
    { const x = xm + 2.38, z = z1 + 8.05; C.box('wood', x - .212, x + .212, y(.78), y(.828), z - .226, z + .226); C.paint('ofGo', .42, .448, x, y(.8295), z, 0, ART.baduk, { flat: true, px: 760 }); for (const [a, c, col] of [[-.31, .12, 0x15161a], [.31, -.10, 0xe9e7de]]) { C.cyl('dkwood', x + a, y(.78), z + c, .046, .055, .056, 16); C.cl(new C.THREE.CylinderGeometry(.047, .047, .004, 16), col, x + a, y(.836), z + c); } }
    { const x = xm - 1.14; [[0x5a1f22, .02], [0x20304e, -.05]].forEach(([c, r], i) => C.clBox(.235, .014, .32, c, x + .01, y(.75 + i * .0145), z1 + 7.92, r)); C.box('dkwood', x - .09, x - .075, y(.75), y(.95), z1 + 8.02, z1 + 8.26); C.box('dkwood', x - .15, x - .09, y(.75), y(.88), z1 + 8.12, z1 + 8.16); C.deco09(2, x - .0725, y(.85), z1 + 8.14, .21, .16, 'x+'); }
    // 책상 옆 휴지통 · 구겨 던진 종이
    { const x = xm + 1.12, z = z1 + 7.92; C.cyl('rubber', x, y(.031), z, .105, .27, .13, 16); [[0, .30, 0, .04], [.05, .285, .04, .034], [-.05, .29, .02, .036], [.21, .06, -.10, .033]].forEach(([a, h, c, r], i) => crumple(C, r, x + a, y(h), z + c, i)); } },
  plus: false,
};

// ═════════════ 회의실 ═════════════
const meeting = {
  plan(k, R) { const { x1, x2, z1, z2 } = R, xm = (x1 + x2) / 2, zc = z1 + 4.85, bx = x1 + 2.90, { Fa, St, Rm, Gd } = k;
    // ㄷ자 회의 탁자: 서쪽 두 개(남북으로 이어) + 양쪽 날개 하나씩. 2.40 × .80 (모델 깊이 1.20 → .80)
    const tb = (x, z, ry, t) => k.put(Fa('MTBL'), x, z, ry, onFloor({ v: [1, 1, .8 / 1.2], c: ry ? [.4, 1.2, .74] : [1.2, .4, .74], top: .77, ...(t ? { t } : {}) }));
    tb(bx, zc - 1.2, HP); tb(bx, zc + 1.2, HP, 'mtabOF'); tb(bx + 1.6, zc - 2, 0); tb(bx + 1.6, zc + 2, 0);
    // 의자: 앞줄은 밀어 넣어 두었고, 남서쪽 여섯 자리만 빠져나와 있다
    const ch = (x, z, ry) => k.put(St('CHAIR'), x, z, ry, onFloor({}));
    ch(bx - .74, zc - 1.80, HP + .03); ch(bx - 1.02, zc - .62, HP - .22); ch(bx - .96, zc + .58, HP + .16); ch(bx - 1.10, zc + 1.78, HP + .34);
    ch(bx + .02, zc - 2.74, .02); ch(bx + 1.06, zc - 2.73, -.03); ch(bx + 2.12, zc - 2.75, .02);
    ch(bx + .10, zc + 3.02, PI + .20); ch(bx + 1.16, zc + 2.95, PI - .26); ch(bx + 2.14, zc + 2.74, PI + .02); ch(bx + 1.08, zc + .52, -HP - .35);
    // 서쪽 벽: 정수기 · 유리 서류장 셋(위에 보존 상자) · 양문 서류장 · 회의록 책장 둘(위에 시계) · 치우지 않은 선풍기 · 화분
    k.put('sf_water_cooler', x1 + .32, z1 + 1.50, HP, onFloor({ c: [.26, .22, 1.3], t: 'waterOFM' }));
    [2.60, 3.50, 4.40].forEach(u => k.put(St('CABG'), x1 + .27, z1 + u, HP, onFloor({ c: [.23, .45, 1.9] }))); k.put(St('BOXES'), x1 + .27, z1 + 2.62, HP + .04, { y: 1.93 }); k.put(St('BOXES'), x1 + .28, z1 + 4.36, HP - .06, { y: 1.93 });
    k.put(St('CABS'), x1 + .27, z1 + 5.27, HP, onFloor({ c: [.23, .41, 1.9], t: 'cabOF' }));
    k.put(Rm('BKS1'), x1 + .18, z1 + 6.20, HP, onFloor({ c: [.15, .45, 2] })); k.put(Rm('BKS2'), x1 + .18, z1 + 7.11, HP, onFloor({ c: [.15, .45, 2], t: 'minOF' }));
    k.hang('wall_clock', 'W', z1 + 6.20, 2.40, undefined, { so: 'clock' });
    k.put(Fa('FANS'), x1 + .32, z1 + 8.02, HP + .5, onFloor({ c: [.2, .2, 1.1] }));
    k.put('potted_plant_04', x1 + .44, z2 - .58, PI, onFloor({ s: 3.1, c: [.22, .22, .85], so: 'plant' }));
    // 동쪽 벽(앞): 교기 · 강연대 · 스크린 밑 기자재장 · 화이트보드 · 복합기
    k.put(Fa('FLGP'), x2 - .30, z1 + 1.02, -HP + .15, onFloor({ c: [.14, .14, 2.2] }));
    k.put(Fa('PODM'), x2 - .84, z1 + 2.30, -HP, onFloor({ c: [.26, .45, 1.15], t: 'podmOF' }));
    k.put(Rm('LOWC'), x2 - .24, zc, -HP, onFloor({ c: [.21, .45, .9], top: .93, t: 'scrnOF' })); k.put(Gd('VCRS'), x2 - .25, zc + .02, -HP, { y: .93 });
    k.hang(Fa('WBRD'), 'E', z1 + 7.35, 1.57, undefined, { so: 'board' });
    k.put(St('COPIER'), x2 - .43, z1 + 9.16, -HP, onFloor({ c: [.36, .41, 1.05], t: 'copierOF' }));
    // 복도 쪽 벽: 여분 의자 다섯 · 게시판 (채광창 아래)
    [-1.95, -1.33, -.71, .55, 1.17].forEach((u, i) => k.put(Fa('PCHR'), xm + u, z1 + .36, [.02, -.03, .05, 0, -.16][i], onFloor({ c: [.21, .25, .78] })));
    k.hang(Gd('FRMP'), 'N', xm - .10, 1.18, 'notcOF', { v: [1, .66, 1], n: .012 });
    // 창가: 낮은 장 넷 · 차 쟁반 · 전화 · 정리하다 만 상자 · 화분 · 신문 묶음 · 커튼
    for (let i = 0; i < 4; i++) k.put(Rm('LOWC'), xm - 1.35 + i * .9, z2 - .41, PI, onFloor({ c: [.45, .21, .9], top: .93 }));
    k.put(Gd('KETL'), xm - 1.38, z2 - .42, PI + .05, { y: .93, t: 'trayOF' }); k.put(St('PHONE'), xm - .16, z2 - .44, PI + .12, { y: .93, t: 'phnMOF' }); k.put(St('BOXES'), xm + .68, z2 - .42, PI - .09, { y: .93 }); k.put('potted_plant_04', xm + 1.48, z2 - .40, .8, { y: .93, s: 1.5 });
    k.put(Gd('NEWS'), xm + 2.12, z2 - .42, .35, onFloor({}));
    for (const u of [x1 + .74, xm - .02, x2 - 1.30]) k.put(Rm('CURT'), u, z2 - .092, PI, { y: .945 }); },
  decor(C, R) { const { x1, x2, z1, z2, y0 } = R, xm = (x1 + x2) / 2, zc = z1 + 4.85, bx = x1 + 2.90, y = h => y0 + h, TH = .7725; C.darkMats();
    C.box('wood', x1, x2, y(.021), y(.031), z1, z2);   // 참나무 마루
    for (const w of [0, 1]) { const q = (key, d, y1, y2) => C.box(key, w ? x2 - d : x1 - .001, w ? x2 + .001 : x1 + d, y(y1), y(y2), z1 + .163, z2 - .113); q('wain', .012, .003, 1.2); q('skirt', .027, .003, .12); }   // 복도 쪽 · 창 쪽 벽의 초록 칠이 옆벽에서 끊기지 않게
    hold(C, R, 'N', xm - .10, 1.18, 1.75, .7); hold(C, R, 'E', z1 + 7.35, 1.57, 2.4, 1.2, .1); hold(C, R, 'E', zc, 2.0, 2.6, 1.5, .1); hold(C, R, 'W', z1 + 6.20, 2.40, .34, .34);
    C.box('alu', x1 + .42, x2 - .42, y(2.50), y(2.53), z2 - .112, z2 - .072); for (const x of [x1 + .52, (x1 + x2) / 2, x2 - .52]) C.box('alu', x - .01, x + .01, y(2.505), y(2.525), z2 - .075, z2 + .01);   // 커튼 레일 + 벽 받침 셋
    // 앞벽: 교훈 · 태극기 (강연대 뒤) · 말아 올린 스크린 통 (내리는 것은 상호작용)
    { const [a, h, b, ry] = frame(C, R, 'E', z1 + 2.30, 2.62, 1.50, .30); C.paint('ofSign', 1.42, .23, a, h, b, ry, ART.sign, { px: 360 }); }
    { const [a, h, b, , f] = frame(C, R, 'E', z1 + 2.30, 2.13, .70, .49); C.deco09(6, a, h, b, .60, .40, f); }
    C.box('white', x2 - .17, x2 - .05, y(2.62), y(2.75), zc - 1.25, zc + 1.25); for (const s of [-1, 1]) { C.box('rubber', x2 - .175, x2 - .045, y(2.615), y(2.755), zc + s * 1.262 - .012, zc + s * 1.262 + .012); C.box('alu', x2 - .05, x2 - .004, y(2.66), y(2.72), zc + s * .95 - .03, zc + s * .95 + .03); } C.box('alu', x2 - .122, x2 - .098, y(2.592), y(2.62), zc - 1.17, zc + 1.17);
    C.paint('ofAgenda', 2.28, 1.06, x2 - .0225, y(1.57), z1 + 7.35, -HP, ART.agenda, { px: 330 });
    // 천장 프로젝터
    { const x = x2 - 3.40; C.box('white', x - .15, x + .15, y(2.70), y(2.81), zc - .18, zc + .18); C.cyl('alu', x, y(2.81), zc, .02, .285, .02, 8); C.box('alu', x - .06, x + .06, y(3.082), y(3.094), zc - .06, zc + .06); const g = new C.THREE.CylinderGeometry(.034, .034, .03, 16); g.rotateZ(HP); C.cl(g, 0x0e1114, x + .163, y(2.755), zc + .08); }
    // 북쪽 게시판에 꽂은 종이
    { const z = z1 + .0262, pin = (x, h) => C.box('red', x - .006, x + .006, h - .006, h + .006, z, z + .008), P = (c, u, h, w, t) => { C.deco09(c, xm + u, y(h), z, w, t, 'z+'); pin(xm + u, y(h) + t / 2 - .014); }; C.paint('ofRoster', .42, .50, xm - .54, y(1.18), z, 0, ART.roster, { px: 620 }); pin(xm - .72, y(1.41)); pin(xm - .36, y(1.41)); P(7, -.14, 1.22, .21, .297); P(8, .13, 1.17, .21, .297); P(5, .39, 1.23, .21, .297); P(4, .62, 1.16, .19, .27); }
    // 탁자 위: 자리마다 회의 자료 · 잔 자국 여섯 · 볼펜
    const sheet = (x, z, f, c = 4) => C.deco09(c, x, y(TH), z, .21, .297, f, true);
    sheet(bx - .16, zc - 1.78, 'x-'); sheet(bx - .10, zc - .50, 'x-'); sheet(bx - .14, zc + .66, 'x-', 7); sheet(bx + .05, zc - 2.16, 'z-'); sheet(bx + 1.05, zc - 2.15, 'z-'); sheet(bx + 2.10, zc - 2.17, 'z-'); sheet(bx + 1.22, zc + 2.12, 'z+'); sheet(bx + 2.16, zc + 2.16, 'z+');
    [[-.20, -.86], [-.12, .30], [-.22, 1.42], [.28, 2.18], [.92, 2.10], [.24, .62]].forEach(([u, v]) => { const g = new C.THREE.RingGeometry(.033, .0375, 24); g.rotateX(-HP); C.cl(g, 0x2a1811, bx + u, y(.7718), zc + v); });
    { const g = new C.THREE.CylinderGeometry(.0045, .0045, .145, 6); g.rotateZ(HP); C.cl(g, 0x1a2c6a, bx + .06, y(.7755), zc + .02, .5); }
    C.clBox(.10, .016, .14, 0xf0ead0, xm + .06, y(.93), z2 - .42, .25);   // 전화 옆 메모지
    // 복합기 옆 휴지통 · 구긴 종이
    { const x = x2 - .30, z = z1 + 8.52; C.cyl('rubber', x, y(.031), z, .11, .29, .135, 16); [[0, .315, 0, .042], [.05, .30, .04, .036], [-.05, .305, -.02, .038], [-.24, .066, .10, .035]].forEach(([a, h, c, r], i) => crumple(C, r, x + a, y(h), z + c, i + 5)); } },
  plus: false,
};

export default {
  ROOMS: { 'main:principal': principal, 'main:meeting': meeting }, SZ: {},
  NEW: { EXDK: [1.8, .9, .76], EXCH: [.68, .7, 1.18], EXAR: [.87, .85, .8], FLGP: [.5, .4, 2.3], COAT: [.43, .43, 1.78], SHRD: [.44, .31, .77], FANS: [.43, .39, 1.16] },
  // 이름표 → [종류, 모델 앞 거리, 높이, 반경, 옆]
  RULES: [[/^bookOF/, 'ofBook', .45, 1.3, 1.0], [/^motoOF/, 'ofMoto', .45, 1.6, 1.15], [/^flagOF/, 'ofFlag', .35, 1.4, 1.05], [/^coatOF/, 'ofCoat', .35, 1.3, 1.0], [/^portOF/, 'ofPort', .5, 1.95, 1.2], [/^shrdOF/, 'ofShrd', .42, .7, 1.05], [/^planOF/, 'ofPlan', .5, 0, 1.2], [/^showOF/, 'ofShow', .6, 1.1, 1.15], [/^teaOF/, 'ofTea', 0, .5, 1.25], [/^pcOF/, 'ofPc', .65, .25, 1.05], [/^phonOF/, 'ofPhon', .3, .1, 1.0], [/^lampOF/, 'ofLamp', -.15, .25, 1.1], [/^waterOF/, 'water', .4, .95, 1.1],
    [/^scrnOF/, 'ofScrn', .5, .95, 1.15], [/^podmOF/, 'ofPodm', -.55, 1.1, 1.1], [/^copierOF/, 'copier', .65, .95, 1.05], [/^cabOF/, 'ofCab', .5, 1.1, 1.0], [/^minOF/, 'ofMin', .45, 1.2, 1.0], [/^mtabOF/, 'ofMtab', 0, .76, 1.3], [/^trayOF/, 'ofTray', .45, .15, 1.0], [/^phnMOF/, 'ofPhnM', .45, .1, 1.0], [/^notcOF/, 'ofNotc', .9, 0, 1.15]],
  TXT: {
    ofBook: ['서적장 책등 훑어보기', 'Scan the book spines', '書棚の背表紙を見る', '看看书脊'], ofMoto: ['교훈 액자 보기', 'Look at the school motto', '校訓の額を見る', '看看校训匾额'], ofFlag: ['교기 살펴보기', 'Look at the school flag', '校旗を見る', '看看校旗'], ofCoat: ['옷걸이 재킷 살펴보기', 'Check the jacket on the stand', '掛けてある上着を見る', '看看挂着的外套'],
    ofPort: ['역대 교장 사진 보기', 'Look at the former principals', '歴代校長の写真を見る', '看看历任校长照片'], ofShrd: ['문서 세단기 눌러 보기', 'Press the shredder button', 'シュレッダーを押してみる', '按一下碎纸机'], ofPlan: ['10월 행사 계획판 읽기', 'Read the October schedule', '10月の行事予定表を読む', '看十月活动计划板'], ofShow: ['기념품 진열장 보기', 'Look into the display case', '記念品の陳列棚を見る', '看看纪念品展柜'], ofTea: ['응접 탁자 살펴보기', 'Look over the tea table', '応接テーブルを見る', '看看会客茶几'],
    ofPc: ['교장실 컴퓨터 켜기', 'Turn on the principal\'s computer', '校長室のパソコンをつける', '打开校长室电脑'], ofPcC: ['교장실 컴퓨터 끄기', 'Turn off the computer', 'パソコンを消す', '关掉电脑'], ofPhon: ['직통 전화 들어 보기', 'Pick up the direct line', '直通電話を取る', '拿起直拨电话'], ofLamp: ['책상 스탠드 켜기', 'Turn on the desk lamp', '卓上スタンドをつける', '打开台灯'], ofLampC: ['책상 스탠드 끄기', 'Turn off the desk lamp', '卓上スタンドを消す', '关掉台灯'],
    ofScrn: ['스크린 내리기', 'Lower the screen', 'スクリーンを下ろす', '放下投影幕'], ofScrnC: ['스크린 올리기', 'Raise the screen', 'スクリーンを上げる', '收起投影幕'], ofPodm: ['강연대 마이크 켜기', 'Switch on the podium mic', '演台のマイクを入れる', '打开讲台话筒'], ofCab: ['회의 서류장 열기', 'Open the file cabinet', '会議の書類棚を開ける', '打开文件柜'], ofCabC: ['회의 서류장 닫기', 'Close the file cabinet', '書類棚を閉める', '关上文件柜'],
    ofMin: ['회의록 책장 보기', 'Look at the shelf of minutes', '議事録の本棚を見る', '看看会议记录书架'], ofMtab: ['회의 탁자 살펴보기', 'Look over the meeting table', '会議机を見る', '看看会议桌'], ofTray: ['차 쟁반 살펴보기', 'Look over the tea tray', 'お茶の盆を見る', '看看茶盘'], ofPhnM: ['회의실 전화 들어 보기', 'Pick up the meeting room phone', '会議室の電話を取る', '拿起会议室电话'], ofNotc: ['회의실 게시판 읽기', 'Read the notice board', '会議室の掲示板を読む', '看看会议室布告栏'],
  },
  MSG: {
    ofBook: [['교육 법령집과 학교 요람이 연도순으로 꽂혀 있다. 맨 아래 칸은 뽑아 본 자국이 없다.', 'Education codes and school handbooks stand in order of year. The bottom shelf looks untouched.', '教育法令集と学校要覧が年度順に並ぶ。一番下の段は抜いた跡がない。', '教育法规和学校要览按年份排好。最下面一格没有抽动过的痕迹。'],
      ['졸업 앨범이 한 줄로 서 있다. 가장 새것은 2008년 2월 것이다.', 'Graduation albums stand in a row. The newest is from February 2008.', '卒業アルバムが一列に並ぶ。一番新しいのは2008年2月のものだ。', '毕业纪念册排成一排。最新的是2008年2月那本。'],
      ['결재철 두 권만 거꾸로 꽂혀 있다. 급히 넣은 모양이다.', 'Two approval binders are shelved upside down, as if pushed in by someone in a hurry.', '決裁つづりが二冊だけ逆さに差してある。急いで入れたようだ。', '只有两本审批夹倒着插在里面，像是匆忙塞进去的。']],
    ofMoto: [['「성실 · 창의 · 봉사」. 획 끝마다 먹이 고인 자국이 또렷하다.', '"Sincerity, Creativity, Service." Ink has pooled at the end of each stroke.', '「誠実・創意・奉仕」。筆の止めに墨のたまりがはっきり残る。', '“诚实·创意·奉献”。每一笔收尾都留着清楚的墨痕。'],
      ['액자 둘레로 벽 색이 조금 밝다. 전에는 더 큰 액자가 걸려 있던 자리다.', 'The wall is a shade lighter around the frame. A larger one used to hang here.', '額の周りだけ壁の色が少し明るい。前はもっと大きな額が掛かっていた。', '匾额四周的墙色略浅。以前这里挂的是更大的一幅。']],
    ofFlag: [['남색 천이 접힌 채 늘어져 있다. 금실 글자 「瑞林」은 주름 안쪽으로 말려 들어갔다.', 'The navy cloth hangs in folds. The gold-thread letters "瑞林" are rolled up inside.', '紺色の布がひだを作って垂れている。金糸の「瑞林」はひだの内側に巻き込まれている。', '藏青色的布打着褶垂下来。金线绣的“瑞林”卷在褶子里面。'],
      ['놋쇠 받침에 손자국이 남아 있다. 조회 때마다 들고 나가는 깃대다.', 'There are fingerprints on the brass base. This pole is carried out for each assembly.', '真鍮の台に手の跡が残る。朝礼のたびに持ち出す旗竿だ。', '铜底座上留着手印。每次朝会都要把这根旗杆抬出去。']],
    ofCoat: [['회색 양복 윗도리가 걸려 있다. 세탁소 꼬리표가 단춧구멍에 그대로 달려 있다.', 'A grey suit jacket. The dry cleaner\'s tag is still on the buttonhole.', '灰色の背広の上着だ。クリーニングの札がボタン穴に付いたままだ。', '挂着一件灰色西装上衣。干洗店的标签还系在扣眼上。'],
      ['안주머니에 서린제 개회식 식순이 접혀 있다. 교장 인사말 줄에만 밑줄이 그어져 있다.', 'A folded program for the Seorin Festival opening. Only the principal\'s address is underlined.', '内ポケットにソリン祭の開会式次第が折ってある。校長挨拶の行だけ下線がある。', '内袋里折着瑞林节开幕式的流程单。只有校长致辞那一行划了线。']],
    ofPort: [['제1대부터 제8대까지 여덟 장이다. 마지막 액자 옆에 못 하나가 먼저 박혀 있다.', 'Eight photographs, first principal to eighth. Beside the last frame a nail is already in the wall.', '初代から第8代まで八枚。最後の額の横に、釘が一本先に打ってある。', '从第一任到第八任，共八张。最后一个相框旁边，已经先钉好了一颗钉子。'],
      ['여덟 장 모두 같은 사진관 배경이다. 넥타이 폭만 조금씩 다르다.', 'The same studio backdrop in all eight. Only the width of the ties changes.', '八枚とも同じ写真館の背景だ。ネクタイの幅だけが少しずつ違う。', '八张都是同一家照相馆的背景。只有领带的宽窄略有不同。']],
    ofShrd: [['모터가 종이를 문 채 떨다가 멈춘다. 통이 찼다는 빨간 불이 들어온다.', 'The motor shudders with a page in its teeth, then stops. The red "bin full" light comes on.', 'モーターが紙をくわえたまま震えて止まる。満杯の赤いランプがつく。', '马达咬着纸抖了几下就停了。纸箱已满的红灯亮起。'],
      ['종이 띠가 통 밖까지 삐져나와 있다. 파란 도장 자국이 잘게 나뉘어 있다.', 'Paper strips spill out of the bin. A blue stamp mark is split into threads.', '紙の帯が箱の外まではみ出している。青い印の跡が細かく分かれている。', '纸条挤出了箱外。蓝色的印章痕迹被切成细丝。']],
    ofPlan: [['15일부터 17일까지 「서린제」라고 적혀 있다. 그 위로 붉은 줄이 반듯하게 그어졌다.', 'The 15th to the 17th reads "Seorin Festival". A straight red line runs through it.', '15日から17日まで「ソリン祭」とある。その上に赤い線がまっすぐ引かれている。', '15日到17日写着“瑞林节”。上面笔直地划了一道红线。'],
      ['13일 칸만 유난히 하얗다. 여러 번 문질러 지운 자리다.', 'Only the row for the 13th is bright white. It has been wiped more than once.', '13日の欄だけがやけに白い。何度もこすって消した跡だ。', '只有13日那格白得显眼。那里被反复擦过。'],
      ['24일 칸에 가을 체육대회가 그대로 있다. 서린제 뒤로는 아무도 손대지 않았다.', 'Sports day still stands on the 24th. No one has touched anything after the festival.', '24日の欄に秋の体育大会がそのまま残る。ソリン祭から後は誰も手を付けていない。', '24日那格还写着秋季运动会。瑞林节以后的格子没有人动过。']],
    ofShow: [['펼친 기념 책자와 작은 금잔이 놓여 있다. 설명 카드마다 「개교 40주년」이라고 적혀 있다.', 'An open commemorative book and a small gold cup. Each card reads "40th Anniversary".', '開いた記念誌と小さな金の杯。説明カードにはどれも「開校40周年」とある。', '摆着翻开的纪念册和一只小金杯。每张说明卡上都写着“建校40周年”。'],
      ['유리에 손자국이 여럿 겹쳐 있다. 손님들이 여기서 한 번씩 멈춘 모양이다.', 'Handprints overlap on the glass. Visitors must have paused here.', 'ガラスに手の跡がいくつも重なっている。客はここで一度足を止めるらしい。', '玻璃上叠着好几个手印。来客大概都在这里停过脚。']],
    ofTea: [['찻잔 네 벌이 그대로 놓여 있다. 한 잔은 입을 댄 자국이 없다.', 'Four cups are still out. One was never touched.', '湯飲みが四つ出たままだ。一つは口をつけた跡がない。', '四套茶杯还摆着。其中一杯没有喝过的痕迹。'],
      ['식은 차가 말라 잔 안쪽에 갈색 줄을 남겼다. 일주일째 치운 사람이 없다.', 'The tea has dried to a brown line inside the cups. No one has cleared them for a week.', '冷めた茶が乾いて、内側に茶色の線を残した。一週間、片付けた人がいない。', '凉茶干了，在杯壁留下一圈褐色。一个星期没有人收拾。'],
      ['학교 연혁 책자가 손님 자리 쪽에 놓여 있다. 표지에 찻물 방울이 말라붙었다.', 'A booklet of school history sits on the guests\' side. A drop of tea has dried on the cover.', '学校沿革の冊子が客席の側に置いてある。表紙に茶のしずくが乾いている。', '学校沿革手册放在客人那一侧。封面上有一滴干掉的茶渍。']],
    ofPc: [['부팅 글자가 지나가고 로그온 창이 뜬다. 비밀번호 칸만 비어 있다.', 'Boot text scrolls by and a logon window appears. Only the password box is empty.', '起動の文字が流れ、ログオン画面が出る。パスワード欄だけが空だ。', '开机文字闪过，出现登录窗口。只有密码栏是空的。'],
      ['모니터 테두리에 접착 자국이 남아 있다. 붙여 둔 쪽지를 떼어 냈다.', 'There is glue on the edge of the monitor where a note was peeled off.', 'モニターの縁に糊の跡が残る。貼ってあったメモははがされている。', '显示器边框上留着胶痕。贴着的便条被撕掉了。']],
    ofPcC: ['책상 아래에서 본체 소리가 잦아든다.', 'The machine under the desk winds down.', '机の下で本体の音が静まる。', '桌下主机的声音渐渐停了。'],
    ofPhon: [['신호음이 고르게 이어진다. 전화기 옆면에 내선 번호 102가 붙어 있다.', 'The tone runs steady. A label on the side reads "Ext. 102".', '発信音が一定に続く。側面に内線番号102の札が貼ってある。', '听筒里是平稳的提示音。机身侧面贴着内线号码102。'],
      ['단축 번호표에 교무부, 행정실, 재단이 차례로 적혀 있다. 글씨가 반듯하다.', 'The speed-dial card lists academic affairs, the office, the foundation. The writing is very neat.', '短縮番号の札に教務部、事務室、財団と順に書いてある。字がきちんとしている。', '快捷拨号卡上依次写着教务部、行政室、财团。字迹工整。']],
    ofLamp: [['초록 갓 아래만 밝아진다. 책상 가죽에 볼펜으로 눌러쓴 자국이 여러 줄 남아 있다.', 'Only the circle under the green shade lights up. Rows of pen marks are pressed into the desk leather.', '緑の笠の下だけが明るくなる。机の革にペンで押した跡が何本も残っている。', '只有绿色灯罩下亮了起来。桌面皮革上留着好几行用力写字的压痕。'],
      ['불빛이 책상 끝에서 멈춘다. 먼지가 앉은 자리와 닦인 자리가 나뉜다.', 'The light stops at the edge of the desk. It shows where the dust lies and where it was wiped.', '光は机の端で止まる。埃の積もった所と拭いた所がはっきり分かれる。', '灯光停在桌边。落灰的地方和擦过的地方分得很清楚。']],
    ofScrn: [['모터가 돌고 흰 천이 천천히 내려온다. 천장 프로젝터가 따라 켜진다.', 'The motor turns and white cloth comes slowly down. The ceiling projector wakes with it.', 'モーターが回り、白い布がゆっくり下りてくる。天井のプロジェクターも続いてつく。', '马达转动，白幕慢慢落下。天花板上的投影机也跟着亮了。'],
      ['천 가운데에 접힌 자국이 한 줄 있다. 파란 화면에는 신호가 없다는 글자뿐이다.', 'There is one crease across the cloth. The blue picture only says there is no signal.', '布の中央に折り目が一本ある。青い画面には信号なしの文字だけだ。', '幕布中间有一道折痕。蓝色画面上只写着没有信号。']],
    ofScrnC: ['천이 통 속으로 말려 올라간다.', 'The cloth winds back into its case.', '布が筒の中へ巻き上がっていく。', '幕布卷回了筒里。'],
    ofPodm: [['천장 스피커가 낮게 울다 잠잠해진다. 마이크 목이 한쪽으로 꺾여 있다.', 'The ceiling speaker hums low, then settles. The microphone neck is bent to one side.', '天井のスピーカーが低く鳴って静まる。マイクの首が片方に曲がっている。', '天花板喇叭低响一阵又安静下来。话筒的软管歪向一边。'],
      ['원고 받침에 안내문 초안이 한 장 남아 있다. 「학부모님께」 다음 줄이 비어 있다.', 'A draft notice is left on the stand. After "Dear parents" the next line is empty.', '原稿台に案内文の下書きが一枚残る。「保護者の皆様へ」の次の行が空いている。', '讲稿架上留着一页通知草稿。“致家长”之后那一行是空的。']],
    ofCab: [['연수 자료와 회의록이 학기별로 꽂혀 있다. 10월 묶음만 비어 있다.', 'Training papers and minutes are filed by term. Only the October folder is empty.', '研修資料と議事録が学期ごとに並ぶ。十月の束だけが空だ。', '培训资料和会议记录按学期排好。只有十月那一叠是空的。'],
      ['서류장 안쪽에 새 자물쇠가 달려 있다. 열쇠 자국이 아직 반짝인다.', 'There is a new lock inside the cabinet. The key marks still shine.', '棚の内側に新しい錠が付いている。鍵の跡がまだ光っている。', '柜子里装了一把新锁，钥匙的划痕还发亮。']],
    ofMin: [['교직원 회의록이 학년도별로 꽂혀 있다. 책등마다 같은 사람 글씨다.', 'Staff minutes are shelved by school year. The same hand labeled each spine.', '職員会議録が年度別に並ぶ。背の字はどれも同じ人の筆跡だ。', '教职员会议记录按学年排好。书脊上都是同一个人的字。'],
      ['규정집에 견출지가 빽빽하다. 「복무」와 「출장」 쪽이 가장 닳았다.', 'The rule book bristles with index tabs. "Duty" and "Travel" are the most worn.', '規定集に見出し紙がびっしり付いている。「服務」と「出張」の所が一番すり切れている。', '规章汇编贴满了索引贴。“服务”和“出差”那几页磨损最厉害。']],
    ofMtab: [['둥근 잔 자국이 여섯 개 남아 있다. 잔은 하나도 없다.', 'Six round cup marks are left on the wood. There is not one cup.', '丸い茶碗の跡が六つ残っている。茶碗は一つもない。', '桌上留着六个圆圆的杯印。杯子一个也没有。'],
      ['자리마다 같은 회의 자료가 놓여 있다. 펴 본 흔적이 있는 것은 두 부뿐이다.', 'The same handout lies at each seat. Only two look as if they were opened.', 'どの席にも同じ会議資料がある。開いた跡があるのは二部だけだ。', '每个座位都放着同样的会议资料。只有两份像是翻开过。'],
      ['볼펜 한 자루가 탁자 이음새에 끼어 있다. 뚜껑에 이로 문 자국이 있다.', 'A pen is caught in the gap between two tables. The cap has tooth marks.', 'ボールペンが一本、机の継ぎ目に挟まっている。キャップに噛んだ跡がある。', '一支圆珠笔卡在桌缝里。笔帽上有牙印。']],
    ofTray: [['보온병 물은 다 식었다. 커피믹스 상자가 반쯤 비었다.', 'The water in the flask has gone cold. The box of coffee mix is half empty.', '魔法瓶の湯はすっかり冷めている。コーヒーミックスの箱は半分空だ。', '保温瓶里的水全凉了。速溶咖啡盒空了一半。'],
      ['주전자 밑에 둥근 물자국이 말라 있다. 쟁반은 일주일째 이 자리다.', 'A round water mark has dried under the kettle. The tray has sat here for a week.', 'やかんの下に丸い水の跡が乾いている。盆は一週間ここに置かれたままだ。', '水壶底下有一圈干掉的水印。茶盘在这里放了一个星期。']],
    ofPhnM: [['신호음에 잡음이 섞인다. 수화기에서 담배 냄새가 난다.', 'Static runs under the tone. The handset smells of cigarettes.', '発信音に雑音が混じる。受話器から煙草の匂いがする。', '提示音里夹着杂音。听筒上有烟味。'],
      ['전화 옆 메모지의 맨 위 장이 뜯겨 있다. 눌린 글씨는 읽을 수 없다.', 'The top sheet of the memo pad is torn off. The dents underneath cannot be read.', '電話の横のメモ帳は一番上が破り取られている。残った筆圧の跡は読めない。', '电话旁的便条本最上面一张被撕走了。下面的压痕看不清。']],
    ofNotc: [['10월 셋째 주 회의실 사용표다. 15일부터 사흘이 「서린제 준비」로 묶여 있다.', 'The room schedule for the third week of October. Three days from the 15th are blocked out for "Seorin Festival prep".', '10月第3週の会議室使用表。15日から三日間が「ソリン祭準備」でまとめてある。', '十月第三周的会议室使用表。从15日起三天标着“瑞林节准备”。'],
      ['교원 연수 안내가 압정 하나로 매달려 있다. 신청자 칸은 모두 비어 있다.', 'A teacher training notice hangs by one pin. The sign-up boxes are all empty.', '教員研修の案内が画びょう一つでぶら下がっている。申込者の欄はどれも空だ。', '教师研修通知只靠一颗图钉挂着。报名栏全是空的。']],
  },
  more: ({ THREE, T, M, cyc, soft, lit, say1, power, K, b }) => { const { t4, snd, run, rig, box, plane, glow, mat, canvas, pcScreen, hide, get } = K;
    const phone = s => { s.label = () => T[s.kind]; return () => { snd('pickupClick'); if (!power(s)) return t4(M.phoneNo); snd('ringback', 1); setTimeout(() => snd('hangClick'), 3400); return cyc(s, M[s.kind]); }; };
    return {
      ofBook: say1('ofBook', 'paper'), ofMoto: say1('ofMoto', 'ui'), ofFlag: say1('ofFlag', 'tissue'), ofCoat: say1('ofCoat', 'tissue'), ofPort: say1('ofPort', 'ui'), ofPlan: say1('ofPlan', 'ui'), ofShow: say1('ofShow', 'ui'), ofTea: say1('ofTea', 'clank', .12), ofMin: say1('ofMin', 'paper'), ofMtab: say1('ofMtab', 'paper'), ofTray: say1('ofTray', 'clank', .15), ofNotc: say1('ofNotc', 'paper'), ofPhon: phone, ofPhnM: phone,
      // 책상 스탠드: 갓 속 전구 + 책상 위에 고인 빛
      ofLamp(s) { s.label = () => s.on ? T.ofLampC : T.ofLamp; return () => { snd('click'); if (s.on) { s.on = false; return ''; } if (!power(s)) return t4(M.noPow); s.on = true;
        lit(s, g => { const c = new THREE.Mesh(new THREE.SphereGeometry(.024, 12, 8), mat('ofBulb', () => new THREE.MeshBasicMaterial({ color: 0xffe6b0 }))); c.position.set(0, .318, .088); g.add(c); plane(g, mat('ofPool', () => glow(0xffd490, .46, { map: soft() })), .66, .60, 0, .006, .17, -HP).renderOrder = 2; }); return cyc(s, M.ofLamp); }; },
      // 책상 컴퓨터: 부팅 글자 → 로그온 창
      ofPc(s) { s.label = () => s.on ? T.ofPcC : T.ofPc; return () => { snd('click'); if (s.on) { s.on = false; return t4(M.ofPcC); } if (!power(s)) return t4(M.noPow); s.on = true; const ttl = '교장실 PC 로그온';
        lit(s, g => { s.scr = plane(g, pcScreen(ttl, 0), .376, .286, 0, .2540, .0096, -.07); }, t => { s.scr.material = pcScreen(ttl, t > 1.8 ? 1 : 0); }); return cyc(s, M.ofPc); }; },
      // 세단기: 종이를 문 채 잠깐 떨다 멈추고 빨간 불이 깜빡인다
      ofShrd(s) { s.label = () => T.ofShrd; const go = () => { let t = 0; run(dt => { t += dt; s.g.position.x = s.x0 + (t < 1.3 ? Math.sin(t * 74) * .0016 : 0); s.led.visible = t > 1.3 && (t * 4 | 0) % 2 === 1; if (t > 4) { s.led.visible = s.busy = false; return false; } return true; }); };
        return () => { snd('click'); if (!power(s)) return t4(M.noPow); if (s.busy) return cyc(s, M.ofShrd); s.busy = true; snd('copier');
          if (s.g) go(); else get('fac/SM_FAC_SHRD').then(o => { s.g = rig(b, s.m, 'shrd'); s.x0 = s.g.position.x; s.g.add(o); s.led = plane(s.g, mat('ofLed', () => glow(0xff2a18, .95, { map: soft() })), .05, .05, .157, .545, .157); s.led.visible = false; hide(b, s.m); go(); }).catch(e => { s.busy = false; K.fail('shrd', e); }); return cyc(s, M.ofShrd); }; },
      // 양문 서류장 (교무실 캐비닛과 같은 부품): 손잡이 달린 오른쪽이 먼저 열린다
      ofCab(s) { s.label = () => s.open ? T.ofCabC : T.ofCab; const go = () => run(dt => { const to = s.open ? 1.85 : 0, v = (s.a || 0) + (to - (s.a || 0)) * Math.min(1, dt * (s.open ? 5 : 8)); s.a = Math.abs(v - to) < .002 ? to : v; if (s.L) { s.L.rotation.y = -Math.max(0, s.a * 1.12 - .22); s.R.rotation.y = s.a; } return s.a !== to; });
        return () => { s.open = !s.open; snd(s.open ? 'cabinet' : 'lockerShut', .5); if (s.rig) go(); else { s.rig = true; Promise.all(['CABO', 'CABL', 'CABR'].map(n => get('staff/SM_STF_' + n))).then(([o, L, R]) => { const g = rig(b, s.m, 'cab'); L.position.set(-.399, 0, .207); R.position.set(.399, 0, .207); g.add(o, L, R); s.L = L; s.R = R; hide(b, s.m); go(); }).catch(e => K.fail('cab', e)); } return s.open ? cyc(s, M.ofCab) : ''; }; },
      ofPodm(s) { s.label = () => T.ofPodm; return () => { snd('click'); if (!power(s)) return t4(M.noPow); snd('staticNoise', .35); return cyc(s, M.ofPodm); }; },
      // 전동 스크린: 통(decor)에서 흰 천이 내려오고 천장 프로젝터가 켜진다. 좌표 = 밑에 선 장의 지역 좌표 (+z 방 안쪽 · +x 창 쪽)
      ofScrn(s) { const TOP = 2.565, LEN = 1.41, Z = -.13; s.a = 0; s.label = () => s.open ? T.ofScrnC : T.ofScrn;
        const pose = () => { const h = Math.max(.012, LEN * s.a); s.cl.scale.y = h; s.cl.position.y = TOP - h / 2; s.bar.position.y = TOP - h - .012; };
        const beam = g => { const w = .90, y1 = TOP - LEN + .035, y2 = y1 + 1.35, p = [.08, 2.725, 2.97], q = [[-w, y1], [w, y1], [w, y2], [-w, y2]], v = []; for (let i = 0; i < 4; i++) { const a = q[i], c = q[(i + 1) % 4]; v.push(...p, a[0], a[1], Z + .02, c[0], c[1], Z + .02); }
          plane(g, mat('ofNoSig', () => new THREE.MeshBasicMaterial({ map: canvas(640, 480, ART.noSignal) })), w * 2, 1.35, 0, (y1 + y2) / 2, Z + .008); const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.add(new THREE.Mesh(e, mat('ofBeam', () => glow(0x4f7cff, .035, { side: THREE.DoubleSide })))); const l = new THREE.Mesh(new THREE.SphereGeometry(.024, 12, 8), mat('ofLens', () => new THREE.MeshBasicMaterial({ color: 0xdce8ff }))); l.position.set(...p); g.add(l); };
        return () => { snd('click'); if (!power(s)) return t4(M.noPow); s.open = !s.open; s.on = false; snd('elevator', 2.4);
          if (!s.g) { s.g = rig(b, s.m, 'scrn'); s.cl = plane(s.g, mat('ofCloth', () => new THREE.MeshStandardMaterial({ color: 0xe9e8e2, roughness: .95, side: THREE.DoubleSide })), 2.30, 1, 0, TOP, Z); s.bar = box(s.g, mat('ofBar', () => new THREE.MeshStandardMaterial({ color: 0x9aa0a4, roughness: .4, metalness: .6 })), -1.17, 1.17, -.014, .014, Z - .012, Z + .012); }
          if (!s.run) { s.run = true; run(dt => { const to = s.open ? 1 : 0, d = dt / 3.6; s.a = Math.abs(to - s.a) <= d ? to : s.a + Math.sign(to - s.a) * d; pose(); if (s.a !== to) return true; s.run = false; if (s.open && power(s)) { s.on = true; lit(s, beam, null, 90); } return false; }); }
          return s.open ? cyc(s, M.ofScrn) : t4(M.ofScrnC); }; },
    }; },
};
