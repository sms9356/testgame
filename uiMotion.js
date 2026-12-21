// 서린고 UI 움직임 (uiMotion.css 짝) — 탭을 바꿀 때 새 내용이 한 번 스르르 나타난다
// · 탭 버튼의 'on' 이 바뀔 때만(MutationObserver) Web Animations 로 opacity · transform 을 한 번 재생한다. 프레임마다 도는 코드 없음
// · 같은 탭을 다시 그리는 경우(GPS 갱신 등)는 'on' 이 바뀌지 않아 움직이지 않는다
// · 움직임 줄이기(설정 · 운영체제)를 따른다. 게임 본체가 뜨기 전(타이틀)에도 저장된 설정을 body.reduce-motion 으로 맞춘다
(() => {
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => mq.matches || document.body.classList.contains('reduce-motion');
  try { const s = JSON.parse(localStorage.getItem('haegyo_set') || '{}'); if (s.reduceMotion) document.body.classList.add('reduce-motion'); } catch (e) { /* ignore */ }
  // [탭 묶음, 바뀌는 내용] — 내용은 그때 보이는 것만 (설정 쪽 페이지는 uiMotion.css 의 .setPage.on 이 맡는다)
  const PAIRS = [['#qjTabs', '#qjBody'], ['#invTabs', '#invBody'], ['#phone .pTabs', '#pBody'], ['#mapTabs', '#bigMap, #guide'], ['#galTabs', '#galGrid']];
  const play = sel => {
    if (reduced()) return;
    document.querySelectorAll(sel).forEach(el => {
      if (!el.isConnected || !el.offsetParent || !el.animate) return;
      el.animate([{ opacity: .35, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 180, easing: 'cubic-bezier(.2,.8,.2,1)' });
    });
  };
  const watch = () => PAIRS.forEach(([tabs, pane]) => {
    const box = document.querySelector(tabs); if (!box || box.dataset.moWatch) return; box.dataset.moWatch = '1';
    new MutationObserver(list => {
      if (list.some(m => m.target.tagName === 'BUTTON' && m.target.classList.contains('on') && !/(^|\s)on(\s|$)/.test(m.oldValue || ''))) play(pane);
    }).observe(box, { subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch, { once: true }); else watch();
})();
