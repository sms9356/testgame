import { FAC_MOVES } from './campusRelayout.js?v=556';
// 캠퍼스 인도 재배치: 예전 배치(옛 시설 · 옛 본관 기준)로 깔린 보도블록이 새 건물 벽을 뚫고 지나가거나
// 서로 겹쳐(같은 높이 → 깜빡임) 지저분했다 → 예전 보도를 모두 걷고, 같은 경로를 격자로 합친 뒤
// 건물 바닥 사각형을 빼고, 새 현관마다 진입로를 이어 한 장의 겹침 없는 인도로 다시 깐다 (경계엔 연석).
import * as THREE from './vendor/three.module.js';
import { mergeGeometries } from './vendor/addons/utils/BufferGeometryUtils.js';
import { ZONES } from './facilityRebuild.js?v=556';

const CELL = .2, X0 = -130, X1 = 130, Z0 = -100, Z1 = 90;
// 캠퍼스 재배치 후 새 인도망 (폭 2.8m 안팎): 예전 보도는 모두 걷고 동선대로 다시 깐다 — 대로 4줄 + 안쪽 종단로 + 각 건물 현관 진입로
// ── 인도망 v2 (전면 재설계): 예전 인도 · 연석 · 잔재(굳힌 메시 포함)는 모두 걷고, 지금 건물 현관 · 시설 출입구 기준으로 다시 깐다 ──
//   위계: ① 정문 앞마당 → 운동장 남쪽 산책로 → 운동장 양옆 산책로 → 본관 앞 광장  ② 본관 · 별관 사이 중앙 횡단로(별관 현관 · 비상구 2곳 · 연결로)
//         ③ 외곽 순환 대로 (북 · 서 · 동 · 남)  ④ 각 건물 현관 진입로 — 폭: 대로 2.8~3.2m · 진입로 2.4~2.8m
export const NET = [
  // ① 정문 축
  [-5.0, 4.4, 59.4, 69.6],                 // 정문 앞마당 (경비실 서쪽 · 정문 기둥 사이)
  [-19.4, 30.0, 58.9, 62.0],               // 운동장 남쪽 산책로 (운동장 잔디 끝 ~ 정자 · 기념석 앞)
  [-32.2, -19.4, 60.5, 62.0], [-32.2, -29.6, 56.0, 62.0],   // 남서 연결 (야외 운동기구 모래밭 남쪽으로 돌아 서쪽 산책로와 이음)
  [-29.6, -27.2, 10.5, 56.0], [27.4, 30.0, 10.5, 62.0],   // 운동장 서 · 동 산책로
  [-54.75, 50.0, 10.5, 13.6],              // 본관 앞 광장 (정문 현관 · 급식실 현관까지)
  // ② 본관 ↔ 별관
  [-69.4, 69.3, -15.9, -13.5],             // 중앙 횡단로: 별관 남쪽 벽을 따라 서편 대로 ↔ 동편 대로 (별관 현관 · 비상구 2곳)
  [-4.6, -1.4, -13.5, -4.1],               // 별관 현관 ↔ 본관 북쪽 현관 연결로
  [-52.2, -50.0, -15.9, 10.5],             // 본관 서쪽 옆길 (급식실 현관 ↔ 중앙 횡단로)
  // ③ 외곽 순환 대로
  [-72.2, 71.7, -35.2, -32.4],             // 북부 대로
  [-72.2, -69.4, -45.0, 57.2],             // 서편 대로
  [69.3, 71.7, -51.5, 30.0], [69.3, 70.6, 30.0, 48.0], [69.3, 71.7, 48.0, 57.2],   // 동편 대로 (도서관 서쪽 벽에서 좁아짐)
  [-113.8, -29.6, 54.0, 57.2], [30.0, 69.3, 54.0, 57.2],   // 남부 대로 (서문 ↔ 운동장 · 운동장 ↔ 동편 대로)
  [-69.4, -29.6, 26.6, 29.4],              // 중서부 연결로 (서편 대로 ↔ 운동장 서쪽 산책로 · 급식실 남쪽)
  // ④ 현관 진입로 — 북쪽 학술정원 · 서쪽 학술 · 생활 · 동쪽 스포츠
  [1.6, 4.4, -44.0, -35.2],                // 북쪽 광장 (분수 화단)
  [-10.6, -7.4, -75.5, -35.2],             // 호수 정원
  [33.6, 36.4, -45.0, -35.2],              // 야외음악당
  [65.5, 69.3, -51.2, -48.6],              // 생태온실
  [-83.72, -72.2, -35.0, -32.4], [-89.4, -72.2, -10.7, -7.9], [-89.4, -72.2, 22.0, 24.8], [-89.5, -86.5, 51.68, 54.0],   // 청운학사 · 역사관 · 과학천문관 · 학생회관
  [-52.5, -47.9, 56.4, 57.2],              // 대강당 현관 앞 (남부 대로와 이어짐)
  [71.7, 85.4, -27.9, -23.4], [71.7, 90.2, -6.85, -5.15], [52.0, 66.0, -3.4, -1.6], [65.5, 69.3, -4.6, -2.9],   // 체육관(테니스장 북쪽 출입문 x 82.6~84.2 도 이 길) · 야구장(테니스장 · 야구장 사이 통로 → 북쪽 관람 출입문 x 88.2~90.2 — 예전 진입로 [71.7, 72.6, 6.5, 9.5] · 테니스 [71.7, 73.8, -16.5, -13.5] 는 문 없는 펜스에서 끝났다) · 농구장 (농구장 출입문은 북쪽 펜스 서쪽 x 52~55 — 예전 진입로는 동쪽 펜스에서 막혔다 · 동편 광장 화분대 x 65.8~68.2 는 남쪽으로 비켜 감)
  [67.6, 69.3, 33.6, 36.4], [62.0, 69.3, 21.2, 23.6],   // 수영장 · 매점
  [71.7, 85.4, 50.4, 53.2], [82.6, 85.4, 48.5, 50.4],   // 도서관
];
// 길을 깔지 않는 자리: 시설 · 코트 · 경기장 · 정자 · 기념석 · 모래밭 · 운동장 잔디
const KEEP_OUT = [[74, 94, -50, -28], [74, 94, -23, -7], [72, 96, -5, 21], [51, 65, -1.5, 13.5], [73, 95, 30, 48], [58.9, 68.1, 14.8, 21.2], [58, 65.5, -53, -47], [31.2, 38.8, -52, -45],
  [-30.6, -19.4, 55.2, 60.5], [-14.3, -8.8, 60.4, 66.6], [-22.2, -17.6, 62.4, 65.7], [3.9, 11.6, 59.3, 68.2], [-27.2, 27.2, 14.9, 53.4], [50.7, 60.2, -26.2, -16.4], [53.0, 62.8, -13.2, -9.6], [-5.2, 11.2, -60.2, -44.0], [-26.6, 8.6, -96.5, -75.5]];
if (typeof window !== 'undefined') window.__pathKEEP = KEEP_OUT;   // world.js 도 NET 을 읽는다 (node 시험에선 window 없음)
const near = (a, b) => Math.abs(a - b) < .05;

export function relayCampusPaths({ world, footprints = [] }) {
  const OUT = world.OUT, pave = OUT.userData.pave; if (!pave) return null;
  // 1) 예전 보도 수집 · 숨김 (tileRoad 목록 + 같은 재질의 다른 평면 보도)
  const bb = new THREE.Box3();
  (OUT.userData.paths || []).forEach(p => { p.mesh.visible = false; });
  OUT.traverse(o => { if (!o.isMesh || o.material !== pave || !o.visible) return; bb.setFromObject(o); if (bb.max.y > .06) return; o.visible = false; });
  if (OUT.userData.pathCurb) OUT.userData.pathCurb.visible = false;
  // v2: 다른 재배치가 남긴 옛 보도 · 연석(동편 baked_relaid 평판), 본관 ↔ 별관 옛 연결 보도, 이미 굳힌(bake) 옛 연석 삼각형까지 걷는다
  { const scene = OUT.parent || OUT; const curbMat = OUT.userData.curbMat; const b2 = new THREE.Box3();
    scene.traverse(o => { if (!o.isMesh || !o.visible) return; if (o.name === 'RB_link_path') { o.visible = false; return; }
      let rel = false; for (let a = o; a; a = a.parent) if (a.name === 'baked_relaid' || a.userData.relaid) rel = true; if (!rel) return; if (o.material !== pave && o.material !== curbMat) return; b2.setFromObject(o); if (b2.max.y - b2.min.y < .15) o.visible = false; });
    carveOldWalks(scene, pave, curbMat); }
  const rects = NET.slice();
  window.__pathNET = NET;   // 점검 스크립트용
  // 2) 격자에 칠하고 건물 바닥(벽 두께 포함)을 뺀다
  const nx = Math.round((X1 - X0) / CELL), nz = Math.round((Z1 - Z0) / CELL), G = new Uint8Array(nx * nz);
  const paint = (x1, x2, z1, z2, v) => { const i1 = Math.max(0, Math.round((x1 - X0) / CELL)), i2 = Math.min(nx, Math.round((x2 - X0) / CELL)), k1 = Math.max(0, Math.round((z1 - Z0) / CELL)), k2 = Math.min(nz, Math.round((z2 - Z0) / CELL)); for (let k = k1; k < k2; k++) G.fill(v, k * nx + i1, k * nx + i2); };
  rects.forEach(r => paint(...r, 1));
  const blocks = [...Object.values(ZONES).map(Z => [Z.cx - Z.W / 2, Z.cx + Z.W / 2, Z.cz - Z.D / 2, Z.cz + Z.D / 2]), ...footprints, ...KEEP_OUT, [4.8, 11.4, 59.6, 67.9]];   // + 경비동
  blocks.forEach(b => paint(b[0] - .05, b[1] + .05, b[2] - .05, b[3] + .05, 0));
  // 3) 겹침 없는 사각형으로 묶기 (가로 구간 → 같은 구간이 이어지는 줄끼리 세로로 합침)
  const quads = [], open = new Map();
  const flush = (key, q) => { quads.push(q); open.delete(key); };
  for (let k = 0; k <= nz; k++) {
    const runs = new Set();
    if (k < nz) for (let i = 0; i < nx;) { if (!G[k * nx + i]) { i++; continue; } let j = i; while (j < nx && G[k * nx + j]) j++; runs.add(i + ':' + j); i = j; }
    for (const [key, q] of [...open]) if (!runs.has(key)) flush(key, q); else { q[3] = k + 1; runs.delete(key); }
    for (const key of runs) { const [i, j] = key.split(':').map(Number); open.set(key, [i, j, k, k + 1]); }
  }
  // 4) 메시: 월드 좌표 UV (이음매 없이 이어지는 판석 무늬) · 한 장으로 합침
  const geos = quads.map(([i, j, k1, k2]) => { const x1 = X0 + i * CELL, x2 = X0 + j * CELL, z1 = Z0 + k1 * CELL, z2 = Z0 + k2 * CELL;
    const g = new THREE.PlaneGeometry(x2 - x1, z2 - z1); g.rotateX(-Math.PI / 2); g.translate((x1 + x2) / 2, .013, (z1 + z2) / 2);
    const uv = g.attributes.uv, pos = g.attributes.position; for (let n = 0; n < uv.count; n++) uv.setXY(n, pos.getX(n) / 3, -pos.getZ(n) / 3); return g; });
  const root = new THREE.Group(); root.name = 'CAMPUS_PATHS'; root.userData.rbKeep = true; root.userData.facKeep = true;
  if (geos.length) { const m = new THREE.Mesh(mergeGeometries(geos), pave); m.receiveShadow = true; root.add(m); }
  // 5) 연석: 인도 칸과 잔디 칸이 맞닿는 경계를 따라 (가로 · 세로로 이어 붙여 상자 수를 줄인다)
  const curb = [], cw = .14, ch = .08, on = (i, k) => i >= 0 && k >= 0 && i < nx && k < nz && G[k * nx + i] === 1;
  const blocked = (i, k) => { const x = X0 + (i + .5) * CELL, z = Z0 + (k + .5) * CELL; return blocks.some(b => x > b[0] - .1 && x < b[1] + .1 && z > b[2] - .1 && z < b[3] + .1); };   // 건물 벽에 닿는 쪽은 연석 없음
  for (const dk of [-1, 1]) for (let k = 0; k < nz; k++) for (let i = 0; i < nx;) { if (!(on(i, k) && !on(i, k + dk) && !blocked(i, k + dk))) { i++; continue; } let j = i; while (j < nx && on(j, k) && !on(j, k + dk) && !blocked(j, k + dk)) j++;
    const z = Z0 + (dk > 0 ? k + 1 : k) * CELL; const g = new THREE.BoxGeometry((j - i) * CELL, ch, cw); g.translate(X0 + (i + j) / 2 * CELL, ch / 2, z); curb.push(g); i = j; }
  for (const di of [-1, 1]) for (let i = 0; i < nx; i++) for (let k = 0; k < nz;) { if (!(on(i, k) && !on(i + di, k) && !blocked(i + di, k))) { k++; continue; } let j = k; while (j < nz && on(i, j) && !on(i + di, j) && !blocked(i + di, j)) j++;
    const x = X0 + (di > 0 ? i + 1 : i) * CELL; const g = new THREE.BoxGeometry(cw, ch, (j - k) * CELL); g.translate(x, ch / 2, Z0 + (k + j) / 2 * CELL); curb.push(g); k = j; }
  if (curb.length) { const cm = new THREE.Mesh(mergeGeometries(curb), OUT.userData.curbMat || pave); cm.receiveShadow = true; root.add(cm); }
  OUT.add(root);
  return { quads: quads.length, curbs: curb.length, rects: rects.length };
}

// 굳힌(bake) 메시 속 옛 보도 · 연석 삼각형: 재질이 보도 · 연석이고, 세 꼭짓점이 모두 땅에 붙은 높이(≤ 9cm)이며, 캠퍼스 담장 안(바깥 차도 연석은 둔다)
const WALK_CARVED = new WeakSet();
export function carveOldWalks(scene, pave, curbMat) {
  let n = 0; const v = new THREE.Vector3();
  scene.traverse(o => { if (!o.isMesh || o.isInstancedMesh || WALK_CARVED.has(o) || !o.userData.baked || !o.geometry || !o.geometry.attributes.position) return;
    if (o.material !== pave && o.material !== curbMat) return; for (let a = o; a; a = a.parent) if (a.name === 'CAMPUS_PATHS') return;
    WALK_CARVED.add(o); o.updateMatrixWorld(); const g = o.geometry, P = g.attributes.position, idx = g.index ? Array.from(g.index.array) : [...Array(P.count).keys()], keep = [];
    const low = i => { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); return v.y > -.03 && v.y < .095 && v.x > -113.6 && v.x < 118 && v.z > -99 && v.z < 69.4; };
    let cut = 0; for (let t = 0; t < idx.length; t += 3) { if (low(idx[t]) && low(idx[t + 1]) && low(idx[t + 2])) { cut++; continue; } keep.push(idx[t], idx[t + 1], idx[t + 2]); }
    if (!cut) return; if (!keep.length) { o.visible = false; n += cut; return; } g.setIndex(keep); if (g.groups.length === 1) g.groups[0].count = keep.length; g.computeBoundingSphere(); n += cut; });
  return n;
}

// 재배치 뒤 남은 잔재 · 인도 위 장애물 정리 (늦게 불러오는 모델이 있어 몇 번 더 돈다)
//   ① 옛 수영장 현관문(옛 자리 동쪽 벽 바깥) · 옛 야외농구장 바닥 선  ② 새 인도 위에 놓인 작은 인스턴스 소품(화단 풀 · 쓰레기통 · 라바콘 등)
const LEFTOVER = [[-34.7, -31.5, 38.2, 43.8, 99], [28.0, 44.6, 37.0, 57.0, .06], [69.8, 72.6, -10.0, -7.0, 99], [-49.2, -47.8, 25.8, 27.2, 99]];   // + 동편 대로 위 옛 광장 소품 · 급식실 서쪽 길 위 잔해   // [x1, x2, z1, z2, 이 높이 아래 메시만]
const CLEAN_SEEN = new WeakSet();
export function cleanupCampus({ scene, floors }) {
  const inner = new Set(); floors.forEach((F, i) => { if (F && i) { inner.add(F.interior); if (F.shell) inner.add(F.shell); } });
  const bb = new THREE.Box3(), c = new THREE.Vector3(), s = new THREE.Vector3(), m4 = new THREE.Matrix4(), v = new THREE.Vector3(); let hid = 0, inst = 0;
  const inNet = (x, z) => NET.some(q => x > q[0] + .3 && x < q[1] - .3 && z > q[2] + .3 && z < q[3] - .3);
  const walk = o => { if (inner.has(o) || !o.visible || o.isCamera || o.isSkinnedMesh) return; const n = o.name || '';
    if (/^(FAC_|CAMPUS_PATHS|REBUILD)/.test(n) || o.userData.relaid || o.userData.facNew) return;
    if (o.isInstancedMesh) { let hit = 0; const e = window.__perfInst && window.__perfInst(o), arr = e ? e.src : null, cnt = e ? e.n : o.count, from = o.userData.cleanN || 0; o.userData.cleanN = cnt;   // 이미 본 인스턴스는 다시 보지 않는다
      for (let i = from; i < cnt; i++) { if (arr) m4.fromArray(arr, i * 16); else o.getMatrixAt(i, m4); if (m4.elements[0] === 0 && m4.elements[5] === 0 && m4.elements[10] === 0) continue;
        v.setFromMatrixPosition(m4).applyMatrix4(o.matrixWorld); if (v.y < -.5 || v.y > 2.5 || !inNet(v.x, v.z)) continue;
        { const gs = o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere); const sc = Math.hypot(m4.elements[0], m4.elements[1], m4.elements[2]); if (gs && gs.radius * sc > 1.3) continue; } /* 나무 · 큰 조형물은 남긴다 */ m4.makeScale(0, 0, 0); if (arr) m4.toArray(arr, i * 16); o.setMatrixAt(i, m4); hit++; }
      if (hit) { o.instanceMatrix.needsUpdate = true; inst += hit; } return; }
    if (o.isMesh) { if (CLEAN_SEEN.has(o)) return; CLEAN_SEEN.add(o); v.setFromMatrixPosition(o.matrixWorld); if (!LEFTOVER.some(r => v.x > r[0] - 20 && v.x < r[1] + 20 && v.z > r[2] - 20 && v.z < r[3] + 20) && o.geometry && (o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere)).radius < 15) return;   // 잔재 구역 근처만 상자 계산 (매번 전체 상자를 재면 100ms 씩 멈췄다)
      bb.setFromObject(o); if (bb.isEmpty()) return; bb.getCenter(c); bb.getSize(s); if (Math.max(s.x, s.z) > 25) return;
      const L = LEFTOVER.find(r => c.x > r[0] && c.x < r[1] && c.z > r[2] && c.z < r[3] && bb.max.y < r[4] && bb.min.y > -.5); if (L) { o.visible = false; hid++; } return; }
    o.children.forEach(walk); };
  scene.children.forEach(walk);
  // 옛 체육관 골조(창틀 · 창 · 띠 — 벽 없이 떠 있던 것): 새 외관(FAC_gym)을 지었으니 걷는다
  scene.traverse(o => { if (!o.isMesh || !o.visible) return; let rel = false, fac = false; for (let a = o; a; a = a.parent) { if (a.userData && a.userData.relaid) rel = true; if (/^FAC_/.test(a.name || '')) fac = true; } if (!rel || fac) return;
    bb.setFromObject(o); if (bb.isEmpty() || bb.max.y < .3) return; bb.getCenter(c); if (c.x > 73.4 && c.x < 94.6 && c.z > -50.6 && c.z < -27.4) { o.visible = false; hid++; } });
  hid += carveFloating(scene);
  { const OUT = window.__g && window.__g.world && window.__g.world.OUT; if (OUT && OUT.userData.pave) hid += carveOldWalks(scene, OUT.userData.pave, OUT.userData.curbMat); }
  // 옮긴 시설(역사관 · 천문관 · 대강당 · 수영장)의 옛 자리에 남은 통째 충돌 상자: 빈 땅인데 건물처럼 막혀 있었다
  const F0 = floors[0]; if (F0) for (const k of ['col', 'walls']) { const L = F0[k]; if (!L) continue;
    for (let i = L.length - 1; i >= 0; i--) { const r = L[i]; if (r.x1 == null) continue; const cx = (r.x1 + r.x2) / 2, cz = (r.z1 + r.z2) / 2, w = r.x2 - r.x1, d = r.z2 - r.z1;
      if (w > 6 && d > 6 && Object.values(FAC_MOVES).some(m => Math.abs(cx - m.from[0]) < 3 && Math.abs(cz - m.from[1]) < 3 && !Object.values(FAC_MOVES).some(n => Math.abs(cx - n.to[0]) < n.W / 2 && Math.abs(cz - n.to[1]) < n.D / 2))) { L.splice(i, 1); hid++; } } }
  return { hid, inst };
}
// 건물 이동 뒤 남은 굳힌(bake) 잔재 삼각형: 운동장 서쪽 6.5m 높이 녹슨 막대 · 받침 없이 떠 있는 옛 차양 판 · 마당의 옛 경계석 띠
const FLOAT_BOXES = [[-48.8, -29.6, .05, .62, 24.5, 25.7],   // 옛 급식실 터 남쪽 기초 띠 (높이 0.4m 회색 줄)
  [-49.5, -47, 5.5, 8.5, 15, 62], [-62, -30, 4.5, 9, 27, 62], [-34.6, -32.2, -.1, 3.6, 38.8, 43.3],
  [-37, 37, -.3, .6, -32.2, -4.2]];   // 본관 ↔ 별관 사이 마당: 예전 건물 경계석 · 바닥 띠(흰 줄 · 붉은 줄)가 잔디 위로 비쳤다
const CARVED = new WeakSet();
function carveFloating(scene) {
  let n = 0; const v = new THREE.Vector3(), bb = new THREE.Box3();
  scene.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || CARVED.has(o) || !o.userData.baked || !o.geometry || !o.geometry.attributes.position) return;
    bb.setFromObject(o); if (!FLOAT_BOXES.some(([x1, x2, y1, y2, z1, z2]) => bb.max.x > x1 && bb.min.x < x2 && bb.max.y > y1 && bb.min.y < y2 && bb.max.z > z1 && bb.min.z < z2)) return;
    CARVED.add(o); const g = o.geometry, P = g.attributes.position, idx = g.index ? Array.from(g.index.array) : [...Array(P.count).keys()], keep = [];
    const inBox = i => { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); return FLOAT_BOXES.some(([x1, x2, y1, y2, z1, z2]) => v.x > x1 && v.x < x2 && v.y > y1 && v.y < y2 && v.z > z1 && v.z < z2); };
    let cut = 0; for (let t = 0; t < idx.length; t += 3) { if (inBox(idx[t]) && inBox(idx[t + 1]) && inBox(idx[t + 2])) { cut++; continue; } keep.push(idx[t], idx[t + 1], idx[t + 2]); }
    if (!cut) return; g.setIndex(keep); g.clearGroups && g.groups.length && g.groups.length === 1 && (g.groups[0].count = keep.length); g.computeBoundingSphere(); n += cut;
  });
  return n;
}
