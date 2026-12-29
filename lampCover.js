// 꺼진 등기구 덮개 (v572): 건물 발광 재질 하나를 모든 방이 같이 쓰므로, 꺼진 회로의 등은 「불 꺼진 관 · 확산판」 모양으로 덮는다.
//   예전 덮개는 등마다 1.3 × 1.3 m 짙은 회색 판이라 복도 · 교실 천장에 검은 네모가 떠 보였다 → 등 하나하나의 실제 모양 · 크기를 그대로 따른다
// 등 기록(userData): tube = 노출 관 2개의 덮개 반지름 · louver = 매입등 발광면이 등 위치보다 얼마나 위인가 · cb = 발광 상자(월드 좌표) · 셋 다 없으면 덮지 않는다
export const LAMP_OFF = 0xdcdfda;   // 불 꺼진 형광관 · 확산판의 유백색
export const lampOffMat = THREE => new THREE.MeshStandardMaterial({ name: 'MI_LampOff', color: LAMP_OFF, roughness: .5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
const strip = g => { const q = g.index ? g.toNonIndexed() : g; if (q !== g) g.dispose(); return q; };
export function lampCoverGeos(THREE, l) {
  const u = l.userData || l, p = l.position || l, hx = u.hx || 0, hz = u.hz || 0;
  if (u.cb) { const b = u.cb, e = .003, g = new THREE.BoxGeometry(b[1] - b[0] + e * 2, b[3] - b[2] + e * 2, b[5] - b[4] + e * 2); g.translate((b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[4] + b[5]) / 2); return [strip(g)]; }
  if (!hx || !hz) return [];
  if (u.tube) return [-1, 1].map(s => { const along = hx > hz, g = new THREE.CylinderGeometry(u.tube, u.tube, Math.max(hx, hz) * 2 + .002, 8, 1, true); if (along) g.rotateZ(Math.PI / 2); else g.rotateX(Math.PI / 2); g.translate(p.x + (along ? 0 : s * .043), p.y + .097, p.z + (along ? s * .043 : 0)); return strip(g); });
  if (u.louver) { const g = new THREE.PlaneGeometry(hx * 2, hz * 2); g.rotateX(Math.PI / 2); g.translate(p.x, p.y + u.louver, p.z); return [strip(g)]; }
  return [];
}
