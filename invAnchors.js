// 조사 게시물(이야기 단서 게시판) 자리 (v568): 방 배치표를 쓰는 본관에서는 빈 벽을 찾아 헤매지 않고 정해 둔 벽에 건다
//   도서실 가구를 바꾸자 빈 벽 후보가 모두 막혀 「서린일보 스크랩」이 통째로 빠졌다 (v565) → 자리를 못 박고 tests/invAnchors.test.mjs 가 가구 · 창 · 벽걸이와 겹치지 않는지 지킨다
//   id: [방 이름, 층, 벽(W · E = x, N · S = z), 벽을 따라 잰 가운데(건물 로컬)]
export const INV_AT = { inv_office: ['교무실 · 행정실', 0, 'W', 8.4], inv_principal: ['교장실', 1, 'W', 5.4], inv_library: ['도서실', 1, 'N', 20.85], inv_broadcast: ['창고', 3, 'W', 4.7], inv_nurse: ['보건실', 0, 'W', 4.6] };
export const INV_GAP = .05;   // 벽 마감(걸레받이 · 띠)보다 앞
// b = 건물 { props, models, toWorld } → { x, z, nx, nz, ry, room } (세계 좌표) · 배치표를 안 쓰는 건물(저사양 · ?norooms)이면 null
export function invAnchor(b, id) {
  const a = INV_AT[id]; if (!a || !(b.models || []).some(m => m.set)) return null; const [label, f, w, u] = a, r = (b.props || []).find(p => p.kind === 'room' && p.floor === f && p.label === label); if (!r) return null;
  const [lx, lz, nx, nz] = w === 'W' ? [r.x1 + INV_GAP, u, 1, 0] : w === 'E' ? [r.x2 - INV_GAP, u, -1, 0] : w === 'N' ? [u, r.z1 + INV_GAP, 0, 1] : [u, r.z2 - INV_GAP, 0, -1];
  const [x, z] = b.toWorld(lx, lz), [ix, iz] = b.toWorld(lx + nx, lz + nz); return { x, z, nx: ix - x, nz: iz - z, ry: Math.atan2(ix - x, iz - z), room: r, local: [lx, lz, nx, nz] };
}
