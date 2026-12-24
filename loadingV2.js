// 로딩 화면 v2 — 「사건 기록」 = 학교가 내놓은 공식 서류 10장 (2008.10.12~10.17). 결론은 쓰지 않는다: 한 장마다 맞지 않는 것 하나만 남긴다 · 일러스트 · 진행 막대
// 게임 코드와 독립: #loading 이 보이는 동안만 기록 페이지를 넘기고, 진행 막대는 실제 소품 불러오기 수(__modelLoadState)가 있으면 그것을, 없으면 경과 시간으로 추정한다.
(function () {
  const PAGES = [
    { img: 'gate', title: '가정통신문 — 2008.10.13 (월)', date: '기록 01 · 교무부 발송', text: '“3학년 학생 한 명이 10월 12일 밤 귀가 중 연락이 끊겼습니다. 교내 시설에는 이상이 없습니다.” 교내를 살펴본 사람의 이름은 적혀 있지 않다.' },
    { img: 'tape', title: '대강당 사용 허가서 — 2008.10.12 (일)', date: '기록 02 · 방송부', text: '방송부 30주년 기념방송 리허설, 19:00~21:00. 맨 아래에 연필로 한 줄이 더 있다. “23:40 예약.” 그 줄에는 신청인도 도장도 없다.' },
    { img: 'pump', title: '지하 시설 점검표 — 2008.10.13 (월)', date: '기록 03 · 행정실', text: '배수 펌프 정상. 조명 정상. 출입문 정상. 점검 시각 칸만 비어 있다. 같은 날 물품 대장에서는 새 자물쇠 한 개가 나갔다.' },
    { img: 'attend', pos: '0% 100%', z: 1.9, title: '3학년 2반 출석부 — 2008.10.13 (월)', date: '기록 04 · 교무부', text: '윤하늘, 결석. 수정액이 마르기 전에 눌러쓴 글씨다. 그날은 1교시가 열리지 않았다. 다른 학생의 칸은 모두 비어 있다.' },
    { img: 'meeting', title: '교무회의실 사용 대장 — 2008.10.13 (월)', date: '기록 05 · 교무부', text: '사용 시각 01:00. 안건 칸은 비어 있다. 학교가 학생의 연락 두절을 처음 알린 것은 그날 아침이다.' },
    { img: 'clip', pos: '100% 40%', z: 1.25, title: '서린일보 스크랩 — 2008.10.17 (금)', date: '기록 06 · 언론', text: '“경찰은 16일 단순 가출로 보고 내사를 종결했다.” 학교 안내문에는 ‘귀가 중’이라고 되어 있다. 기사 옆에 연필로 물음표 하나가 있다.' },
    // 애니풍 일러스트 컷 (타이틀 원화의 부분 확대: 새 파일 없음) — 인트로 시네마틱(introCine.js)과 겹치지 않는 자리만
    { art: 'assets/ui/title_main.webp', pos: '50% 12%', z: 1.9, title: '당직 순찰표 — 2008.10.12 (일)', date: '기록 07 · 경비실', text: '22시, 본관 지하부터 4층까지 이상 없음. 23시 줄에서는 ‘지하’ 두 글자만 자를 대고 그어 지웠다. 그은 볼펜은 다른 칸과 색이 다르다.' },
    { art: 'assets/ui/title_main.webp', pos: '92% 62%', z: 2.3, title: '휴교 공고 — 2008.10.13 (월)', date: '기록 08 · 정문 게시', text: '“10월 13일부터 별도 통보 시까지 휴교합니다.” 교장 직인은 또렷하다. 사유는 한 줄도 없다.' },
    { art: 'assets/ui/title_main.webp', pos: '8% 15%', z: 2.0, title: '제41회 서린제 연기 안내 — 2008.10.13 (월)', date: '기록 09 · 학생회', text: '10월 15~17일 서린제는 무기한 연기. 함께 붙은 순서지의 방송 진행 칸에는 흰 종이가 덧대어 있다. 불빛에 비추면 세 글자 이름이 보인다.' },
    { img: 'night98', pos: '30% 0%', z: 1.3, title: '119 출동 확인서 사본 — 2008.10.13 (월)', date: '기록 10 · 현관', text: '“현장 도착, 요구조자 없음. 오인 신고.” 학교 확인란에는 서명이 있다. 신고한 사람이 무엇이라고 말했는지는 옮겨 적지 않았다.' },
  ];
  const ov = document.getElementById('loading'); if (!ov) return;
  const $ = id => document.getElementById(id);
  const img = $('ldImg'), img2 = $('ldImg2'), tEl = $('ldTitle'), dEl = $('ldDate'), xEl = $('ldText'), nEl = $('ldNo'), fill = $('ldFill'), pageEl = $('ldPage');
  if (!img || !tEl) return;
  const urlOf = p => p.art || ('assets/img/case/' + p.img + '.webp?v=561');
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
