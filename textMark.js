// 글씨 표식: 캔버스에 쓴 글씨의 크기(화소)를 캔버스에 적어 둔다
//   문패 · 안내문 · 게시물 그림은 너무 작게 줄이면 획이 끊겨 읽을 수 없다. 어느 캔버스에 어떤 크기의 글씨가 있는지 알면
//   텍스처 예산(vramBudget.js)이 읽을 수 있는 크기 밑으로는 줄이지 않는다. 화면에 붙어 있는 UI 캔버스는 세지 않는다.
const PX = new Map();
export function fontPx(font) { let n = PX.get(font); if (n === undefined) { const m = /(\d+(?:\.\d+)?)px/.exec(font || ''); n = m ? +m[1] : 10; PX.set(font, n); } return n; }
export function noteText(canvas, px, chars) { const T = canvas.__txt || (canvas.__txt = { n: 0, h: {} }), k = Math.max(1, Math.round(px)); T.h[k] = (T.h[k] || 0) + chars; T.n += chars; }
// 읽어야 하는 글씨의 크기: 글자 수로 따져 작은 쪽 4분의 1 지점 (그보다 작은 글씨는 장식으로 본다) · 글씨가 없으면 0
export function readPx(canvas) { const T = canvas && canvas.__txt; if (!T || !T.n) return 0; let s = 0; for (const k of Object.keys(T.h).map(Number).sort((a, b) => a - b)) { s += T.h[k]; if (s >= T.n * .25) return k; } return 0; }
export function installTextMark(proto = typeof CanvasRenderingContext2D !== 'undefined' ? CanvasRenderingContext2D.prototype : null) {
  if (!proto || !proto.fillText || proto.__txtMark) return false; proto.__txtMark = true; const draw = proto.fillText;
  proto.fillText = function (...a) {
    const c = this.canvas;
    if (c && !c.isConnected) try { const n = String(a[0]).replace(/\s/g, '').length; if (n) { const m = this.getTransform(); noteText(c, fontPx(this.font) * Math.hypot(m.b, m.d), n); } } catch (e) { /* 표식이 없으면 보통 그림으로 다룬다 */ }
    return draw.apply(this, a);
  };
  return true;
}
installTextMark();
