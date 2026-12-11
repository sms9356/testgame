// 추리 보드 화면 — 코르크 보드 · 폴라로이드/포스트잇 카드 · 빨간 실(SVG) · 추리 질문
// 판정은 deductionBoard.js (순수 로직). 이 파일은 열려 있을 때만 일한다: 프레임 루프 없음 · 드래그 중에만 pointermove 를 듣는다.
// 한국어 문구는 화면에 들어가는 순간 i18n 이 lang/*.json 으로 바꾼다 (원문이 키).
import { CARDS, foundCards, makeCtx, normalizeBoard, tryLink, linkedPairs, linkOf, cardById, deductionList, answerDeduction, DEDUCTIONS, markCardsSeen, newCardIds, boardSummary } from './deductionBoard.js?v=526';

const KIND_ORDER = { photo: 0, item: 1, doc: 2, person: 3, place: 4 };
const WRONG_LINK = ['이 둘 사이의 연결은 아직 보이지 않는다.', '실을 걸어 봤지만 맞물리지 않는다 — 다른 카드와 이어 보자.', '서로 이어지는 단서가 떠오르지 않는다. 조급해하지 말자.'];
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hash = s => { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) | 0; return h; };
const CW = 118, CH = 132, GAP = 18;   // 카드 칸 크기 (px)

export function installBoard(g) {
  if (typeof document === 'undefined') return null;
  const ov = document.createElement('div'); ov.id = 'boardOv'; ov.className = 'overlay';
  ov.innerHTML = `<div class="win" id="boardWin">
  <div class="head"><b>추리 보드</b><span class="qjHint" id="bdCount"></span><span class="qjHint bdHelp">카드를 끌어 다른 카드에 놓으면 빨간 실 · 터치는 두 카드를 차례로</span><button class="x" id="bdClose">닫기 <kbd id="bdKey">L</kbd></button></div>
  <div id="bdBody"><div id="bdCork"><svg id="bdStr" xmlns="http://www.w3.org/2000/svg"></svg><div id="bdCards"></div></div>
  <aside id="bdSide"><div id="bdMsg" aria-live="polite"></div><div id="bdReady"></div><h4>추리 노트</h4><div id="bdDed"></div></aside></div></div>`;
  document.body.appendChild(ov);
  const $ = s => ov.querySelector(s), cork = $('#bdCork'), svg = $('#bdStr'), wrap = $('#bdCards');
  let pos = {}, sel = null, arm = null, fresh = new Set(), drag = null, wrongN = 0, flashPair = null;
  const picks = {};
  const ctx = () => makeCtx(g.ctx());
  const state = () => normalizeBoard(g.getState());
  const isOpen = () => ov.classList.contains('show');

  function layout(list) {
    const w = Math.max(CW + GAP * 2, cork.clientWidth - 8), cols = Math.max(1, Math.floor((w - GAP) / (CW + GAP)));
    const ox = Math.max(GAP, (w - cols * (CW + GAP) + GAP) / 2);
    pos = {}; list.forEach((c, i) => { const h = hash(c.id); pos[c.id] = { x: ox + (i % cols) * (CW + GAP) + (h % 7), y: GAP + Math.floor(i / cols) * (CH + GAP) + ((h >> 3) % 9), r: (Math.abs(h >> 5) % 7) - 3 }; });
    const rows = Math.ceil(list.length / cols);
    return { w, h: GAP * 2 + rows * (CH + GAP) + 10 };
  }
  const pin = id => { const p = pos[id]; return p ? [p.x + CW / 2, p.y + 9] : null; };
  const icon = c => /^[a-z_0-9]+$/.test(c.icon) ? `<img src="assets/ui/${c.icon}.webp" alt="" draggable="false">` : `<i>${esc(c.icon)}</i>`;

  function drawStrings(tmp) {
    const pairs = linkedPairs(g.getState());
    let h = '';
    for (const [a, b] of pairs) {
      const A = pin(a), B = pin(b); if (!A || !B) continue;
      const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2 + Math.min(60, Math.hypot(B[0] - A[0], B[1] - A[1]) * .18);
      const on = flashPair && ((flashPair[0] === a && flashPair[1] === b) || (flashPair[0] === b && flashPair[1] === a));
      h += `<path class="bdS${on ? ' new' : ''}" d="M${A[0]},${A[1]} Q${mx},${my} ${B[0]},${B[1]}"/>`;
    }
    if (tmp) h += `<line class="bdS tmp" x1="${tmp[0]}" y1="${tmp[1]}" x2="${tmp[2]}" y2="${tmp[3]}"/>`;
    svg.innerHTML = h;
  }

  function render() {
    const c = ctx(), st = state(), ch = g.ch(), list = foundCards(c).sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind]);
    const sum = boardSummary(st, c, ch);
    $('#bdCount').innerHTML = `<span>카드</span> <b>${sum.cards}/${sum.total}</b> · <span>실</span> <b>${sum.links}/${sum.linkTotal}</b> · <span>추리</span> <b>${sum.solved}/${DEDUCTIONS.length}</b>`;
    $('#bdKey').textContent = g.keyLabel();
    if (g.ready) { try { $('#bdReady').innerHTML = g.ready(); } catch (e) { /* 준비도는 없어도 보드는 쓴다 */ } }   // 고발 준비도 (이야기 v2)
    const { w, h } = layout(list);
    wrap.style.height = h + 'px'; svg.setAttribute('width', w); svg.setAttribute('height', h); svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const linked = new Set(linkedPairs(st).flat());
    wrap.innerHTML = list.length ? list.map(cd => { const p = pos[cd.id]; return `<div class="bdCard k-${cd.kind}${sel === cd.id ? ' sel' : ''}${linked.has(cd.id) ? ' tied' : ''}" data-c="${cd.id}" style="left:${p.x}px;top:${p.y}px;--r:${p.r}deg" tabindex="0">`
      + `<span class="bdPin"></span>${fresh.has(cd.id) ? '<span class="bdNew">NEW</span>' : ''}<div class="bdPic">${icon(cd)}</div><b>${esc(cd.title)}</b><small>${esc(cd.sub)}</small></div>`; }).join('')
      : '<p class="bdEmpty">아직 보드에 붙일 단서가 없다. 문서와 증거를 찾아보자.</p>';
    drawStrings();
    renderDed(c, st, ch);
  }

  function renderDed(c = ctx(), st = state(), ch = g.ch()) {
    $('#bdDed').innerHTML = deductionList(st, c, ch).map(({ d, st: s, have, total, why }) => {
      if (s === 'locked') return `<div class="bdQ lock"><b>🔒</b> <span>${why === 'ch' ? '이야기가 더 진행되면 열린다' : '단서가 더 필요하다'}</span>${why === 'ch' ? '' : ` <em>${have}/${total}</em>`}</div>`;
      if (s === 'solved') return `<div class="bdQ done"><p class="q">✔ <span>${esc(d.q)}</span></p><p class="end">${esc(d.end)}</p></div>`;
      const P = picks[d.id] || (picks[d.id] = []);
      return `<div class="bdQ" data-d="${d.id}"><p class="q">${esc(d.q)}</p><div class="slots">${d.slots.map((sl, i) => { const cd = cardById(P[i]); const on = arm && arm.d === d.id && arm.i === i;
        return `<button class="bdSlot${on ? ' arm' : ''}${cd ? ' full' : ''}" data-d="${d.id}" data-i="${i}"><em>${esc(sl.label)}</em><span>${cd ? esc(cd.title) : on ? '보드에서 카드를 고르세요' : '카드 놓기'}</span></button>`; }).join('')}</div>`
        + `<button class="bdGo" data-go="${d.id}">추리 확인</button></div>`;
    }).join('');
  }

  function msg(html, kind = '') { const m = $('#bdMsg'); m.className = kind; m.innerHTML = html; }
  function rewardHTML(r) { return Object.entries(r).map(([k, n]) => `<span class="bdRw"><span>보답</span> ${esc(g.itemName(k))} ×${n}</span>`).join(''); }
  function give(r) { if (!r) return ''; Object.entries(r).forEach(([k, n]) => g.giveItem(k, n)); return rewardHTML(r); }
  const hintHTML = () => { const t = g.hint(); return t ? `<p class="bdHint"><span>지금 할 일</span> — ${esc(t)}</p>` : ''; };

  function link(a, b) {
    const r = tryLink(g.getState(), a, b, ctx());
    if (!r.ok) { if (r.why === 'wrong') { msg(`<p>${esc(WRONG_LINK[wrongN++ % WRONG_LINK.length])}</p>`, 'soft'); g.sfx('ui'); } return; }
    g.setState(r.state);
    flashPair = [a, b]; setTimeout(() => { flashPair = null; if (isOpen()) drawStrings(); }, 1600);
    msg(`<b>${r.first ? '🧵 실이 이어졌다' : '🧵 이미 이어 둔 실이다'}</b><p>${esc(r.link.t)}</p>${r.first ? hintHTML() : ''}${give(r.reward)}`, 'good');
    g.sfx(r.first ? 'paper' : 'ui');
    if (r.first) g.save();
    render();
  }

  function tapCard(id) {
    if (arm) { (picks[arm.d] ||= [])[arm.i] = id; arm = null; sel = null; g.sfx('ui'); render(); return; }
    if (sel && sel !== id) { const a = sel; sel = null; link(a, id); render(); return; }
    sel = sel === id ? null : id;
    const cd = cardById(id);
    if (sel && cd) { const ties = linkedPairs(g.getState()).filter(p => p.includes(id)).map(p => linkOf(p[0], p[1]).t); msg(`<b>${esc(cd.title)}</b><p>${esc(cd.sub)}</p>${ties.map(t => `<p class="bdTie">🧵 ${esc(t)}</p>`).join('')}<p class="bdTip">이어 볼 다른 카드를 누르세요</p>`); }
    render();
  }

  // 끌기: 카드에서 시작 → 다른 카드에 놓으면 연결 · 움직이지 않았으면 탭
  function down(e) {
    const el = e.target.closest('.bdCard'); if (!el || e.button > 0) return;
    e.preventDefault();
    const r = cork.getBoundingClientRect();
    drag = { id: el.dataset.c, x0: e.clientX, y0: e.clientY, moved: false, r };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', cancel);
  }
  function move(e) {
    if (!drag) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 8) return;
    drag.moved = true; const A = pin(drag.id), r = cork.getBoundingClientRect();
    if (A) drawStrings([A[0], A[1], e.clientX - r.left + cork.scrollLeft, e.clientY - r.top + cork.scrollTop]);
  }
  function end() { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', cancel); }
  function cancel() { end(); drag = null; drawStrings(); }
  function up(e) {
    end(); const d = drag; drag = null; if (!d) return;
    if (!d.moved) { tapCard(d.id); return; }
    const t = document.elementFromPoint(e.clientX, e.clientY), el = t && t.closest && t.closest('#boardOv .bdCard');
    drawStrings();
    if (el && el.dataset.c !== d.id) link(d.id, el.dataset.c);
  }
  cork.addEventListener('pointerdown', down);
  cork.addEventListener('keydown', e => { const el = e.target.closest('.bdCard'); if (el && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); e.stopPropagation(); tapCard(el.dataset.c); } });

  $('#bdSide').addEventListener('click', e => {
    const sl = e.target.closest('.bdSlot');
    if (sl) { const d = sl.dataset.d, i = +sl.dataset.i;
      if (sel) { (picks[d] ||= [])[i] = sel; sel = null; arm = null; }
      else arm = arm && arm.d === d && arm.i === i ? null : { d, i };
      g.sfx('ui'); render(); if (arm) msg('<p class="bdTip">보드에서 카드를 고르세요</p>'); return; }
    const go = e.target.closest('.bdGo'); if (!go) return;
    const r = answerDeduction(g.getState(), go.dataset.go, picks[go.dataset.go], ctx(), g.ch());
    if (r.ok) {
      g.setState(r.state); arm = null;
      msg(`<b>✔ 추리 성공</b><p>${esc(r.end)}</p>${r.first ? hintHTML() + give(r.reward) : ''}`, 'good'); g.sfx('unlock');
      if (r.first) { g.toast('추리 노트', r.end); g.save(); }
    } else if (r.why === 'empty') msg('<p>모든 칸에 카드를 놓아야 한다.</p>', 'soft');
    else if (r.why === 'wrong') { const n = r.right.filter(Boolean).length; msg(`<p>아직 아귀가 맞지 않는다. 카드를 다시 살펴보자.</p><p class="bdTip"><span>맞은 칸</span> ${n}/${r.right.length}</p>`, 'soft'); g.sfx('ui'); }
    render();
  });
  $('#bdClose').addEventListener('click', () => close());
  const onResize = () => { if (isOpen()) render(); };

  function open() {
    if (!g.openUI('boardOv')) return false;
    const c = ctx(); fresh = new Set(newCardIds(g.getState(), c)); sel = null; arm = null;
    msg(foundCards(c).length ? '<p class="bdTip">관련 있어 보이는 두 카드를 빨간 실로 이어 보자.</p>' : '');
    render(); g.setState(markCardsSeen(g.getState(), foundCards(c)));
    addEventListener('resize', onResize); g.sfx('paper');
    return true;
  }
  function close() { removeEventListener('resize', onResize); end(); drag = null; if (isOpen()) g.closeUI(); }
  // 다른 경로(Esc · 다른 메뉴 키)로 닫혀도 resize 를 놓는다
  new MutationObserver(() => { if (!isOpen()) { removeEventListener('resize', onResize); end(); drag = null; } }).observe(ov, { attributes: true, attributeFilter: ['class'] });
  return { open, close, isOpen, render, el: ov, picks, link, tapCard, summary: () => boardSummary(state(), ctx(), g.ch()), cards: () => foundCards(ctx()).map(c => c.id), CARDS };
}
