// 가까운 등 몇 개만 실제 빛으로 비추는 '칸' 관리 (game.js 층 등 4칸 · perfStabilizer.js 점조명 풀 3~6칸이 같이 쓴다)
//   · 예전엔 걸어가다 가까운 등의 순서가 바뀌는 순간 칸의 빛이 통째로 옮겨 가 복도 벽 · 계단이 툭 밝아지거나 어두워졌다
//   · 이제 이미 켜 둔 등은 제 칸에 그대로 두고, 자리를 내주는 등은 서서히 끄고 새 등은 서서히 켠다
//   · 방금 스위치로 켠 등은 빈 칸(이나 거의 꺼져 가는 칸)에 바로 밝게 들어간다 — 아직 밝은 등의 칸은 빼앗지 않는다. 순간이동 · 다른 층은 한 번에 바꾼다. 꺼진 등은 바로 뺀다
export const LAMP_FADE = .4;
export const lampSlots = list => list.map(q => ({ q, src: null, k: 0, out: false }));
// want: 가까운 순서의 등 · live(등): 아직 켜져 있나 · fresh(등): 방금 켠 등인가 · snap: 한 번에 바꾼다
export function assignSlots(slots, want, { live = () => true, fresh = () => false, snap = false } = {}) {
  const rest = new Set(want.slice(0, slots.length));
  for (const s of slots) {
    if (!s.src) continue;
    if (rest.delete(s.src)) { s.out = false; if (snap) s.k = 1; }
    else if (snap || !live(s.src)) { s.src = null; s.k = 0; s.out = false; }
    else s.out = true;
  }
  for (const l of rest) {
    const now = snap || fresh(l);
    const s = slots.find(q => !q.src) || (now ? slots.filter(q => q.out && q.k < .4).sort((a, b) => a.k - b.k)[0] : null);
    if (s) { s.src = l; s.k = now ? 1 : 0; s.out = false; }   // 빈 칸이 없으면 나가는 등이 다 꺼진 뒤 다음 번에 들어온다
  }
  return slots;
}
// 매 프레임: 세기 비율 k 를 움직인다. 다 꺼진 칸이 생기면 true (바로 다음 등을 넣으라는 뜻)
export function fadeSlots(slots, dt, t = LAMP_FADE) {
  let freed = false;
  for (const s of slots) {
    if (!s.src) { s.k = 0; continue; }
    s.k = s.out ? s.k - dt / t : Math.min(1, s.k + dt / t);
    if (s.out && s.k <= 0) { s.src = null; s.k = 0; s.out = false; freed = true; }
  }
  return freed;
}
