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
  title.addEventListener('click', e => { if (ready()) return; const b = e.target.closest('button'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation(); if (b.id === 'mNew' && preCharsel()) return; grab(b); }, true);
  window.addEventListener('keydown', e => { if (ready() || pending || (e.code !== 'Enter' && e.code !== 'Space' && e.code !== 'NumpadEnter')) return; if (!title.classList.contains('show')) return;
    const b = title.querySelector('#tMenu button.sel') || title.querySelector('#tMenu button:not([style*="display:none"])'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation(); if (b.id === 'mNew' && preCharsel()) return; grab(b); }, true);
  // 새 게임 → 캐릭터 선택을 바로: 저장이 없으면 story.js(캐릭터 자료 · 의존 없음 · game.js 와 같은 주소라 두 번 받지 않는다)만 불러 가벼운 카드를 그리고,
  //   게임 본체는 그 뒤에서 불러온다. 고른 주인공은 localStorage(haegyo_char)에 남기고, 준비되면 게임의 진짜 선택 화면으로 넘겨 같은 카드를 고른다 · [결정]을 눌렀으면 이어서 누른다
  const cs = document.getElementById('charsel'), cards = document.getElementById('csCards'), V = (src.split('?')[1] || '');
  const PRE = { on: false, pick: null, ok: false, keys: [] };
  const hasSave = () => { try { return !!(localStorage.getItem('haegyo_save_v5') || localStorage.getItem('haegyo_save_v5_bak')); } catch (e) { return true; } };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function preSelect(k) { PRE.pick = k; try { localStorage.setItem('haegyo_char', k); } catch (e) { /* */ } cards.querySelectorAll('.cs').forEach(el => { const on = el.dataset.k === k; el.classList.toggle('on', on); el.setAttribute('aria-selected', on); }); }
  function preCharsel() {
    if (!cs || !cards || hasSave()) return false;
    import('./story.js?v=521' + (V ? '?' + V : '')).then(m => { if (!PRE.on || ready()) return; const C = m.CHARACTERS; PRE.keys = Object.keys(C); let cur = null; try { cur = localStorage.getItem('haegyo_char'); } catch (e) { /* */ } if (!C[cur]) cur = 'seoyeon' in C ? 'seoyeon' : PRE.keys[0];
      cards.innerHTML = PRE.keys.map(k => { const c = C[k]; return `<div class="cs" data-k="${k}" style="--c:${c.color}" tabindex="0" role="option"><img class="pt" src="assets/ui/${c.portrait}.webp" alt="" decoding="async"><div><h3>${esc(c.name)}<small>${esc(c.age)} · ${esc(c.sex)}</small></h3><table><tr><td>학교</td><td>${esc(c.school)}</td></tr><tr><td>성격</td><td>${esc(c.pers)}</td></tr><tr><td>특징</td><td>${esc(c.trait)}</td></tr><tr><td>소개</td><td>${esc(c.intro)}</td></tr></table><div class="q">“${esc(c.quote)}”</div></div><div class="bd"><img class="csSheet" src="assets/ui/${c.body}.webp" alt="" decoding="async" style="display:block"></div><div class="perk">${c.perk.map(p => `<span>★ ${esc(p)}</span>`).join('')}</div></div>`; }).join('');
      preSelect(cur); }).catch(() => {});
    PRE.on = true; title.classList.remove('show'); cs.classList.add('show'); const okB = document.getElementById('csOk'); if (okB) okB.textContent = '결정 · 시작'; load(); return true;
  }
  if (cs) cs.addEventListener('click', e => { if (!PRE.on || ready()) return; const b = e.target.closest('button, .cs'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation();
    if (b.classList.contains('cs')) preSelect(b.dataset.k);
    else if (b.id === 'csOk') { PRE.ok = true; if (ld) ld.classList.add('show'); }
    else if (b.id === 'csBack') { PRE.on = false; PRE.ok = false; cs.classList.remove('show'); title.classList.add('show'); }
    else if (b.id === 'csPrev') { const i = PRE.keys.indexOf(PRE.pick); if (PRE.keys.length) preSelect(PRE.keys[(i + PRE.keys.length - 1) % PRE.keys.length]); } }, true);
  window.addEventListener('keydown', e => { if (!PRE.on || ready() || !cs.classList.contains('show')) return; const i = PRE.keys.indexOf(PRE.pick);
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { if (PRE.keys.length) preSelect(PRE.keys[(i + (e.code === 'ArrowRight' ? 1 : PRE.keys.length - 1)) % PRE.keys.length]); }
    else if (e.code === 'Enter' || e.code === 'NumpadEnter') { PRE.ok = true; if (ld) ld.classList.add('show'); }
    else if (e.code === 'Escape') { PRE.on = false; PRE.ok = false; cs.classList.remove('show'); title.classList.add('show'); } else return;
    e.preventDefault(); e.stopImmediatePropagation(); }, true);
  window.addEventListener('game-ready', () => { if (!PRE.on) return; PRE.on = false; const pick = PRE.pick, ok = PRE.ok; cs.classList.remove('show'); title.classList.add('show');
    setTimeout(() => { const n = document.getElementById('mNew'); if (n) n.click(); setTimeout(() => { const c = pick && cards.querySelector(`.cs[data-k="${pick}"]`); if (c) c.click(); if (ok) { const b = document.getElementById('csOk'); if (b) b.click(); } }, 30); }, 0); });
  // 이어하기 버튼: 저장이 있으면 바로 보여 준다 (game.js 의 refreshTitle 이 나중에 자세한 정보를 채운다)
  try { if (localStorage.getItem('haegyo_save_v5') || localStorage.getItem('haegyo_save_v5_bak')) { const c = document.getElementById('mContinue'); if (c) c.style.display = 'block'; } } catch (e) { /* 저장소 막힘 */ }
})();
