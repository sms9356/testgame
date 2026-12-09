// UI 생동감: 타이틀 미세 시차(마우스 → CSS 변수, rAF 한 번에 한 번) · 누르는 순간의 눌림 · 섬광 줄이기 설정을 body 클래스로
(function () {
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('reduce-motion');
  const flashSync = () => { try { const s = JSON.parse(localStorage.getItem('haegyo_set') || '{}'); document.body.classList.toggle('flash-reduce', !!(s.flashReduce || s.noFlicker)); } catch (e) { /* ignore */ } };
  let pend = false, mx = 0, my = 0;
  addEventListener('pointermove', e => {
    mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5;
    if (pend) return; pend = true;
    requestAnimationFrame(() => { pend = false; const t = document.getElementById('title'); if (!t || !t.classList.contains('show') || reduce()) return; t.style.setProperty('--vx', mx.toFixed(3)); t.style.setProperty('--vy', my.toFixed(3)); });
  }, { passive: true });
  addEventListener('pointerdown', e => {
    const b = e.target.closest && e.target.closest('button,.btn,.bdCard,#invGrid .cell'); if (!b || reduce()) return;
    b.classList.remove('vvTap'); void b.offsetWidth; b.classList.add('vvTap'); setTimeout(() => b.classList.remove('vvTap'), 220);
  }, true);
  const boot = () => { flashSync(); addEventListener('storage', flashSync); addEventListener('change', () => setTimeout(flashSync, 50), true); };
  document.body ? boot() : addEventListener('DOMContentLoaded', boot);
})();
