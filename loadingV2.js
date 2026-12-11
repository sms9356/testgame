// 로딩 화면 v2 — 「사건 기록」 페이지 · 일러스트 · 진행 막대 (설정: 2008.10.12 서린고 은폐 사건)
// 게임 코드와 독립: #loading 이 보이는 동안만 기록 페이지를 넘기고, 진행 막대는 실제 소품 불러오기 수(__modelLoadState)가 있으면 그것을, 없으면 경과 시간으로 추정한다.
(function () {
  const PAGES = [
    { img: 'gate', title: '2008.10.12 (일) 23:40 — 서린고 본관', date: '기록 01 · 현장', text: '야간 자율학습 2부가 끝나야 할 시각. 4층 방송실 창문에만 불이 켜져 있었다. 예정된 하교 방송은 끝내 나오지 않았다.' },
    { img: 'tape', title: '방송실 — 송출되지 않은 테이프', date: '기록 02 · 방송부', text: '23:40으로 잡힌 하교 방송 큐. 담당은 3학년 2반 윤하늘. 다음 날 아침, 원본 테이프는 교장실이 회수했다.' },
    { img: 'pump', title: '지하 펌프실 — 밖에서 잠긴 문', date: '기록 03 · 시설', text: '지하에서 올라온 학생 셋은 “문이 안 열렸다”고 진술했다. 학교 시설 일지에는 그날 밤 지하 출입 기록이 없다.' },
    { img: 'attend', title: '3학년 2반 출석부 — 수정액 한 줄', date: '기록 04 · 교무부', text: '10월 12일 야간 자율학습은 “전원 정상 하교”. 윤하늘의 칸만 수정액 아래로 지워진 글씨가 비친다.' },
    { img: 'meeting', title: '교무회의실 — 10.13 새벽 1시', date: '기록 05 · 회의', text: '다섯 명의 교직원이 모였다. 회의록에는 “대외비” 도장이 찍혔다. 다음 날부터 학교의 말은 하나로 맞춰졌다.' },
    { img: 'clip', title: '서린일보 스크랩 — 내사 종결', date: '기록 06 · 언론', text: '11월 2일, 경찰은 단순 사고로 내사를 종결했다. 기사 아래 누군가 연필로 적었다. “그날 밤 열쇠는 누가 갖고 있었나?”' },
    // 애니풍 일러스트 컷 (타이틀 원화의 부분 확대: 새 파일 없음) — 인트로 시네마틱(introCine.js)과 겹치지 않는 자리만
    { art: 'assets/ui/title_main.webp', pos: '50% 12%', z: 1.9, title: '23:40 — 시계탑 아래, 꺼지지 않은 창', date: '기록 07 · 목격', text: '달이 시계탑 바로 위에 걸려 있었다. 경비 아저씨는 4층 끝 창문에 사람 그림자가 한 번 지나갔다고 했다.' },
    { art: 'assets/ui/title_main.webp', pos: '92% 62%', z: 2.3, title: '정문 기둥 — 서린고등학교', date: '기록 08 · 현장', text: '정문은 밤 11시에 잠긴다. 그날 밤 잠근 사람의 서명은 일지에 없다. 쇠사슬에는 새 자물쇠가 걸려 있었다.' },
    { art: 'assets/ui/title_main.webp', pos: '8% 15%', z: 2.0, title: '본관 앞 — 철 지난 꽃잎', date: '기록 09 · 기억', text: '하늘은 방송부실 창가에서 늘 같은 나무를 내려다봤다. “졸업하면 이 나무 아래서 마지막 방송을 틀 거야.”' },
    { img: 'night98', title: '현관 — 젖은 계단의 발자국', date: '기록 10 · 현장', text: '그날 밤 비는 오지 않았다. 그런데 새벽, 현관 계단에 발자국이 두 줄 남아 있었다. 지하로 내려간 발자국은 말라 있었고, 올라온 발자국만 젖어 있었다.' },   // 2008 필름 사진(날짜 각인)
  ];
  const ov = document.getElementById('loading'); if (!ov) return;
  const $ = id => document.getElementById(id);
  const img = $('ldImg'), img2 = $('ldImg2'), tEl = $('ldTitle'), dEl = $('ldDate'), xEl = $('ldText'), nEl = $('ldNo'), fill = $('ldFill'), pageEl = $('ldPage');
  if (!img || !tEl) return;
  const urlOf = p => p.art || ('assets/img/case/' + p.img + '.webp?v=296');
  // 다음 장만 미리 받는다 (넘길 때 깜빡임 방지) — 예전엔 열 장(약 0.8MB)을 첫 로딩에 한꺼번에 받아 소품 불러오기와 대역폭을 다퉜다
  const warm = new Set(), prefetch = i => { const u = urlOf(PAGES[(i + PAGES.length) % PAGES.length]); if (warm.has(u)) return; warm.add(u); const im = new Image(); im.src = u; };
  let k = Math.floor(Math.random() * PAGES.length), front = img, back = img2, timer = 0, t0 = performance.now(), shownAt = t0;
  function show(i, instant) {
    k = (i + PAGES.length) % PAGES.length; const p = PAGES[k];
    back.src = urlOf(p); back.style.objectPosition = p.pos || ''; back.style.transformOrigin = p.pos || ''; back.style.setProperty('--z', p.z || 1); back.classList.add('on'); front.classList.remove('on'); const tmp = front; front = back; back = tmp;
    pageEl.classList.remove('in'); void pageEl.offsetWidth;
    tEl.textContent = p.title; dEl.textContent = p.date; xEl.textContent = p.text; nEl.textContent = String(k + 1).padStart(2, '0') + ' / ' + String(PAGES.length).padStart(2, '0');
    pageEl.classList.add('in'); shownAt = performance.now(); prefetch(k + 1);
  }
  show(k, true);
  const visible = () => ov.classList.contains('show');
  function tick() {
    if (!visible()) { t0 = performance.now(); return; }
    const now = performance.now();
    if (now - shownAt > 7500) show(k + 1);
    const s = window.__modelLoadState; let p;
    if (window.__bootProgress != null && !window.__gameReady) p = Math.min(1, window.__bootProgress);   // 게임 본체 준비 단계 (game.js bootMark)
    else if (s && s.total) p = Math.min(1, s.completed / s.total);
    else p = Math.min(.94, 1 - Math.exp(-(now - t0) / 16000));   // 진행 수를 모르는 첫 로딩: 시간 기준 추정 (끝에서 멈추지 않게 94%까지만)
    if (window.__gameReady && window.__gateProgress != null) p = Math.min(1, window.__gateProgress);   // 성능 3차: 시작 전 준비(모델 · 텍스처 · 배칭 · 셰이더) 실제 진행
    if (!window.__gameReady) { p = Math.max(p, tick.hi || 0); tick.hi = p; } else tick.hi = 0;   // 시간 추정 → 실제 단계로 넘어갈 때 막대가 뒤로 가지 않게
    if (fill) fill.style.width = (p * 100).toFixed(1) + '%';
  }
  timer = setInterval(tick, 200);
  ov.addEventListener('click', () => { if (visible()) show(k + 1); });
  addEventListener('keydown', e => { if (!visible()) return; if (e.code === 'ArrowRight') show(k + 1); else if (e.code === 'ArrowLeft') show(k - 1); });
  // 다시 나타날 때(새 게임 · 이어하기의 소품 불러오기) 새 기록부터
  let wasVis = visible(); new MutationObserver(() => { const v = visible(); if (v && !wasVis) { t0 = performance.now(); show(k + 1); } wasVis = v; }).observe(ov, { attributes: true, attributeFilter: ['class'] });
})();
