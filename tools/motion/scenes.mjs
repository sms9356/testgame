// 동작 장면 (그림 · 시험 공용): path(t, 기억, holder) → { x, y, z, yaw, clip, data }
const TAU = Math.PI * 2, ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const go = (v, clip, extra) => t => ({ x: 0, y: 0, z: v * t - 8, yaw: 0, clip, ...extra });
export const GROUND = {};
export const SC = {
  walk: { path: go(1.35, 'Walk'), ts: 1.06 / 12 },
  slow: { path: go(.6, 'Walk'), ts: 1.7 / 12 },
  hurry: { path: go(2.2, 'Walk'), ts: .84 / 12 },
  jog: { path: go(2.8, 'Walk'), ts: .74 / 12 },
  run: { path: go(3.8, 'Run'), ts: .7 / 12 },
  sprint: { path: go(5, 'Run'), ts: .64 / 12 },
  idle: { path: () => ({ x: 0, z: 0, yaw: 0, clip: 'Idle' }), ts: .5 },
};
