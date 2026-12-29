// 인트로 시네마틱: 첫 화면 전에 레터박스 · 원화 카메라 이동 · 자막 · 페이드 (클릭 / 아무 키로 건너뛰기)
(function () {
  if (/[?&]nointro\b/.test(location.search)) return;
  const IMG = 'assets/ui/title_main.webp';
  const SHOTS = [   // [object-position, 시작 배율, 끝 배율, 자막, 작은 글씨]
    ['50% 10%', 2.4, 1.9, '2008년 10월 12일, 밤', '서린고등학교'],
    ['74% 55%', 2.6, 2.1, '일주일 전 오늘, 한 학생이 집에 돌아오지 않았다', ''],
    ['46% 66%', 2.2, 1.7, '학교는 그날 밤 아무 일도 없었다고 했다', ''],
    ['50% 50%', 1.06, 1.0, '', '', 'paper'],   // 2008 신문 지면 (글자는 HTML — 번역)
    ['60% 45%', 1.35, 1.0, '', ''],
  ];
  const D = 3800, css = `
#introCine{position:fixed;inset:0;z-index:99990;background:#000;overflow:hidden;cursor:pointer;opacity:1;transition:opacity 1.4s ease}
#introCine.out{opacity:0;pointer-events:none}
#introCine .sh{position:absolute;inset:0;opacity:0;transition:opacity 1.6s ease}
#introCine .sh.on{opacity:1}
#introCine .sh img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:saturate(.85) contrast(1.08) brightness(.9);will-change:transform}
#introCine .bar{position:absolute;left:0;right:0;height:12vh;background:#000;z-index:3;transition:height 1.8s cubic-bezier(.6,0,.2,1)}
#introCine .bar.t{top:0}#introCine .bar.b{bottom:0}#introCine.open .bar{height:0}
#introCine .vig{position:absolute;inset:0;z-index:2;background:radial-gradient(ellipse at 50% 50%,transparent 45%,rgba(0,0,0,.75) 100%)}
#introCine .grain{position:absolute;inset:-50%;z-index:2;opacity:.07;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");animation:cg .4s steps(3) infinite}
@keyframes cg{0%{transform:translate(0,0)}33%{transform:translate(-3%,2%)}66%{transform:translate(2%,-3%)}}
#introCine .cap{position:absolute;left:0;right:0;bottom:17vh;z-index:4;text-align:center;font-family:'Noto Serif KR',serif;color:#efe6cf;font-size:clamp(20px,2.6vw,38px);letter-spacing:.12em;text-shadow:0 2px 18px #000;opacity:0;transform:translateY(8px);transition:opacity 1.2s ease,transform 1.2s ease}
#introCine .cap.on{opacity:1;transform:none}#introCine .cap small{display:block;margin-top:10px;font-size:.5em;letter-spacing:.5em;color:#c9a560}
#introCine .ttl{position:absolute;inset:0;z-index:4;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:'Noto Serif KR',serif;color:#efe6cf;opacity:0;transition:opacity 2s ease;text-shadow:0 4px 30px #000}
#introCine .ttl.on{opacity:1}#introCine .ttl b{font-size:clamp(56px,9vw,140px);letter-spacing:.18em}#introCine .ttl i{font-style:normal;font-size:clamp(18px,2.2vw,32px);letter-spacing:.6em;color:#c9a560;margin-top:8px}
#introCine .skip{position:absolute;right:24px;bottom:20px;z-index:5;font:12px 'Noto Sans KR',sans-serif;color:rgba(255,255,255,.45);letter-spacing:.1em}
#introCine .np{position:absolute;inset:0;z-index:1;display:flex;align-items:center;justify-content:center;background:#0b0a08}
#introCine .np .pg{position:relative;width:min(70vw,112vh);aspect-ratio:16/10;background:url(assets/img/case/intro_paper.webp) center/cover;box-shadow:0 30px 80px #000;transform:rotate(-2deg)}
#introCine .np .mh{position:absolute;left:4%;right:4%;top:4%;display:flex;justify-content:space-between;align-items:flex-end;color:#1c1813;font-family:'Noto Serif KR',serif}
#introCine .np .mh b{font-size:clamp(22px,3.6vw,54px);letter-spacing:.3em;font-weight:900}#introCine .np .mh span{font-size:clamp(10px,1.1vw,16px);color:#4a3e30}
#introCine .np h2{position:absolute;left:4%;right:4%;top:22%;margin:0;color:#14110d;font:900 clamp(18px,3vw,46px)/1.25 'Noto Serif KR',serif}
html[lang=en] #introCine .np h2{font-size:clamp(14px,2.5vw,40px);letter-spacing:0}/* 영어 제목은 길어서 세 줄이 되면 사진을 덮는다 */
#introCine .np h2 em{display:inline;font-style:normal;background:linear-gradient(transparent 55%,rgba(200,40,30,.35) 55%)}
@media (prefers-reduced-motion:reduce){#introCine .sh img{transition:none!important}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'introCine';
  el.innerHTML = SHOTS.map(s => s[5] === 'paper' ? '<div class="sh np"><div class="pg"><div class="mh"><b>서린일보</b><span>2008년 10월 14일 (화)</span></div><h2>서린고 3학년 여학생 귀가 안 해<br><em>학교 측 “귀가 중 연락 두절”</em></h2></div></div>' : `<div class="sh"><img src="${IMG}" alt=""></div>`).join('') +
    '<div class="vig"></div><div class="grain"></div><div class="bar t"></div><div class="bar b"></div><div class="cap"></div><div class="ttl"><b>서린고</b><i>잊혀진 시간</i></div><div class="skip">클릭 또는 아무 키 — 건너뛰기</div>';
  const mount = () => document.body.appendChild(el);
  document.body ? mount() : addEventListener('DOMContentLoaded', mount);
  const sh = el.querySelectorAll('.sh'), cap = el.querySelector('.cap'), ttl = el.querySelector('.ttl'), timers = [];
  let done = false;
  // 시계: 실제로 그려진 프레임 시간만 센다(프레임당 최대 100ms) — 첫 로딩으로 화면이 멈춘 동안엔 컷 시간도 멈춘다
  let clock = 0, lastF = 0;
  const tick = now => { if (done) return; if (lastF) clock += Math.min(100, now - lastF); lastF = now;
    for (let k = timers.length - 1; k >= 0; k--) if (timers[k][0] <= clock) { const f = timers[k][1]; timers.splice(k, 1); f(); }
    requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  const at = (ms, f) => timers.push([clock + ms, f]);
  // 컷은 앞 컷이 끝난 뒤에 다음 타이머를 건다 — 첫 로딩으로 메인 스레드가 막혀도 밀린 타이머가 한꺼번에 터져 컷(신문 장면)을 건너뛰지 않게
  SHOTS.forEach(([pos, z0, z1], i) => { const im = sh[i].firstChild; im.style.objectPosition = pos; im.style.transformOrigin = pos; im.style.transform = `scale(${z0})`; });
  const play = i => {
    if (done) return;
    if (i >= SHOTS.length) { at(1800, end); return; }
    const [, , z1, t, s] = SHOTS[i], im = sh[i].firstChild;
    sh.forEach((x, j) => x.classList.toggle('on', j === i));
    im.style.transition = `transform ${D + 1600}ms cubic-bezier(.25,.1,.25,1)`; requestAnimationFrame(() => { im.style.transform = `scale(${z1})`; });
    cap.classList.remove('on');
    if (t) { at(500, () => { cap.innerHTML = t + (s ? `<small>${s}</small>` : ''); cap.classList.add('on'); }); at(D - 700, () => cap.classList.remove('on')); }
    if (i === SHOTS.length - 1) { at(400, () => el.classList.add('open')); at(900, () => ttl.classList.add('on')); }
    at(D, () => play(i + 1));
  };
  at(300, () => play(0));
  const end = () => { if (done) return; done = true; timers.length = 0; el.classList.add('out'); setTimeout(() => el.remove(), 1500); removeEventListener('keydown', end, true); };
  el.addEventListener('click', end); addEventListener('keydown', end, true);
})();
