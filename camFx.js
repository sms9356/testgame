// 화면 흔들림 · 번개 · 사진 플래시의 세기 곡선 (v566). DOM · three 를 쓰지 않아 node 로 검사한다 (tests/camFx.test.mjs)
//   예전엔 매 프레임 난수 · sin(시간×60) 이라 프레임 수에 따라 떨림이 달랐고, 설정을 꺼도 조금 남았다
const h1 = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
const n1 = t => { const i = Math.floor(t), f = t - i, s = f * f * (3 - 2 * f); return h1(i) + (h1(i + 1) - h1(i)) * s; };
export const noise = t => (n1(t) + .5 * n1(t * 2.13 + 17.3)) / 1.5;   // -1..1, 이어지는 잡음
// 흔들림: amp = 게임의 shake 값(0..), on = 설정의 화면 흔들림, still = 움직임 줄이기 → out { yaw, pitch, roll }
export function shakeAt(t, amp, on, still, out = {}) {
  if (!on || still || !(amp > 0)) { out.yaw = out.pitch = out.roll = 0; return out; }
  const s = Math.min(amp, 1.4), k = s * (.35 + .65 * s); out.yaw = k * .018 * noise(t * 11); out.pitch = k * .022 * noise(t * 13 + 7); out.roll = k * .010 * noise(t * 9 + 3); return out;
}
// 먼 마른번개: age = 번쩍인 뒤 지난 초 → 0..1. 두 번 번쩍이고 스러진다. soft(번쩍임 줄이기 · 깜박임 없음) = .8초 동안 한 번만 은은하게
export const BOLT_SEC = .9;
export function boltAt(age, soft) {
  if (!(age >= 0) || age >= BOLT_SEC) return 0;
  if (soft) return age < .8 ? .25 * Math.sin(Math.PI * age / .8) : 0;
  const p = (a, k) => a < 0 ? 0 : Math.min(1, a / .02) * Math.exp(-a * k); return Math.min(1, p(age, 11) + .6 * p(age - .24, 9)) * Math.min(1, (BOLT_SEC - age) / .2);
}
// 사진 플래시: 켜지자마자 가장 밝고 .45초 안에 잔상만 남기며 사라진다 (떨림 없음)
export const photoAt = age => age >= 0 && age < .45 ? (1 - age / .45) ** 2.4 : 0;
