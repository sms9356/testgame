// 첫 실행 단축 (bootShim.js): 타이틀 메뉴(정적 HTML)를 바로 보여 주고, 게임 본체(game.js — 월드 생성 · 텍스처 · 모델)는
//   플레이어가 메뉴를 처음 누를 때 불러온다. 예전엔 game.js 가 메뉴 전에 월드 전체를 동기로 지어 첫 화면까지 수십 초 로딩 화면에 갇혔다.
//   · 누른 버튼은 기억했다가 게임이 준비되면(game.js 가 'game-ready' 를 보냄) 다시 누른다
//   · 자동 점검(?test · ?norender 등 쿼리) · 웹드라이버 · ?eager 는 예전처럼 바로 불러온다
(function () {
  const me = document.currentScript, src = me && me.dataset.game; if (!src) return;
  const ld = document.getElementById('loading'), title = document.getElementById('title');
  let started = false, pending = null;
  const load = () => { if (started) return; started = true; window.__bootT = performance.now(); const s = document.createElement('script'); s.type = 'module'; s.fetchPriority = 'high'; s.src = src; document.body.appendChild(s); };
  const ready = () => !!window.__gameReady;
  window.addEventListener('game-ready', () => { const t = pending; pending = null; if (t && document.contains(t)) setTimeout(() => t.click(), 0); });
  const eager = !!location.search.replace(/^\?/, '') || navigator.webdriver;
  if (eager || !title) { load(); return; }
  if (ld) ld.classList.remove('show');   // 로딩 화면 대신 타이틀 메뉴부터
  const grab = t => { if (ready()) return false; pending = t; if (ld) ld.classList.add('show'); load(); return true; };
  title.addEventListener('click', e => { if (ready()) return; const b = e.target.closest('button'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation(); grab(b); }, true);
  window.addEventListener('keydown', e => { if (ready() || pending || (e.code !== 'Enter' && e.code !== 'Space' && e.code !== 'NumpadEnter')) return; if (!title.classList.contains('show')) return;
    const b = title.querySelector('#tMenu button.sel') || title.querySelector('#tMenu button:not([style*="display:none"])'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation(); grab(b); }, true);
  // 이어하기 버튼: 저장이 있으면 바로 보여 준다 (game.js 의 refreshTitle 이 나중에 자세한 정보를 채운다)
  try { if (localStorage.getItem('haegyo_save_v5') || localStorage.getItem('haegyo_save_v5_bak')) { const c = document.getElementById('mContinue'); if (c) c.style.display = 'block'; } } catch (e) { /* 저장소 막힘 */ }
})();
