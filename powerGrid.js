// 배전 모델 (powerGrid.js) — 분전반 → 회로 → 부하. DOM · THREE 없이 동작한다 (tests/powerGrid.test.mjs)
//   회로 종류
//     light     : 일반 전등 · 콘센트 — [차단기 ON] · [상용 전원]
//     emergency : 유도등 · 통로유도등 · 비상조명등 — [차단기 ON] · ([상용 전원] 또는 [축전지 남음])
//                 축전지: 유도등 · 비상조명등 내장 니카드 (2008 화재안전기준: 20분 이상) — 정전 동안 닳고 전원이 돌아오면 천천히 충전
//     exterior  : 외등 — [차단기 ON] · [상용 전원] · [광센서: 어두움] (모드 auto · on · off)
//     cctv      : 방범 카메라 · 녹화기 — 상용 전원
//     guard     : 경비실 전등 · 관제 콘솔 — 상용 전원
//   부하 종류
//     lamp · exitSign · guideLight · emergencyLight · camera · console · streetLight
//       emergencyLight(비상조명등)는 평소 꺼져 있다가 상용 전원이 끊기면 축전지로 켜진다
//       exitSign · guideLight(유도등)는 늘 켜져 있고 정전 때는 축전지로 버틴다
export const BATTERY_S = 20 * 60;   // 축전지 용량 (초)
export const RECHARGE = 1 / 6;      // 충전 속도 (방전 1초당 6초 충전)

export function createPowerGrid() {
  const panels = new Map(), circuits = new Map(), loads = new Map();
  const st = { mains: true, dark: false, extMode: 'auto' };
  const panel = (id, o = {}) => { let p = panels.get(id); if (!p) panels.set(id, p = { id, label: o.label || id, bld: o.bld || null, floor: o.floor ?? null, circuits: [] }); return p; };
  const circuit = (id, o) => {
    if (circuits.has(id)) return circuits.get(id);
    const p = panels.get(o.panel); if (!p) throw new Error('없는 분전반: ' + o.panel);
    const c = { id, panel: p, kind: o.kind || 'light', label: o.label || id, on: o.on ?? true, battery: BATTERY_S, loads: [] };
    p.circuits.push(c); circuits.set(id, c); return c;
  };
  const load = (id, o) => {
    const c = circuits.get(o.circuit); if (!c) throw new Error('없는 회로: ' + o.circuit);
    const l = { id, kind: o.kind || 'lamp', circuit: c, ref: o.ref ?? null }; c.loads.push(l); loads.set(id, l); return l;
  };
  // 회로에 전기가 있나 (축전지 포함)
  const live = c => {
    if (typeof c === 'string') c = circuits.get(c); if (!c || !c.on) return false;
    if (c.kind === 'emergency') return st.mains || c.battery > 0;
    if (c.kind === 'exterior') return st.mains && (st.extMode === 'on' || (st.extMode === 'auto' && st.dark));
    return st.mains;
  };
  // 부하가 켜져 있나
  const loadOn = l => {
    if (typeof l === 'string') l = loads.get(l); if (!l) return false;
    if (!live(l.circuit)) return false;
    if (l.kind === 'emergencyLight') return !st.mains;   // 상용 전원이 있으면 꺼진 채 충전만
    return true;
  };
  // dt 초 진행: 축전지 방전 · 충전
  function step(dt, o = {}) {
    if (o.mains != null) st.mains = !!o.mains; if (o.dark != null) st.dark = !!o.dark; if (o.extMode) st.extMode = o.extMode;
    for (const c of circuits.values()) { if (c.kind !== 'emergency') continue;
      if (!st.mains && c.on) c.battery = Math.max(0, c.battery - dt);
      else if (st.mains) c.battery = Math.min(BATTERY_S, c.battery + dt * RECHARGE); }
  }
  const setBreaker = (id, on) => { const c = circuits.get(id); if (!c) return false; c.on = !!on; return true; };
  const count = (pred = () => true) => [...loads.values()].filter(pred).length;
  return { panels, circuits, loads, panel, circuit, load, live, loadOn, step, setBreaker, count, state: st };
}
