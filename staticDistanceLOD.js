// Render-only distance LOD for small baked static geometry.
// Never edits visibility, geometry, collision, saves, or dynamic actors.
import * as THREE from './vendor/three.module.js';
const PERFBASE = typeof location !== 'undefined' && /[?&]perfbase\b/.test(location.search);
export function createStaticDistanceLOD(scene) {
  let entries = [], farList = [], scanAt = -Infinity, tickAt = -Infinity, scans = 0, lastCam = null;
  const SCAN_AT = [0, 8000, 25000, 60000, 120000];   // 늦게 불러오는 모델까지 몇 번만 다시 훑는다 (2초마다 씬 전체 1만 7천 개를 훑던 것이 주기적 끊김의 원인)
  const position = new THREE.Vector3(), size = new THREE.Vector3();
  function scan() {
    const previous = new Map(entries.map(e => [e.mesh, e]));
    entries = [];
    scene.traverse(mesh => {
      if (!mesh.isMesh || mesh.isInstancedMesh || !mesh.userData.baked || mesh.userData.dynamic) return;
      for (let p = mesh.parent; p; p = p.parent) if (p.userData.dynamic) return;
      const box = new THREE.Box3().setFromObject(mesh);
      box.getSize(size);
      // Keep walls, floors, roofs, terrain and large merged chunks.
      if (box.isEmpty() || (Math.max(size.x, size.y, size.z) >= 12 && !mesh.userData.lbSmall)) return;   // 성능 5차: 늦은 배칭의 '작은 바깥 소품' 칸(lbSmall)은 커도 같은 규칙
      entries.push({ mesh, box, far: previous.get(mesh)?.far || false });
    });
  }
  return {
    render(camera, now, quality, draw) {
      // 낮음 · 보통: 40m 밖 작은 정적 조각 생략. 높음 · 최고도 이제 켠다(60m, 밤안개 너머) — GTX 1650 실측에서 바깥 드로우가 병목이었다.
      // 구조 실루엣(벽 · 바닥 · 지붕 · 12m 이상 묶음)은 그대로. ?perfbase 면 예전처럼 높음에선 끔
      const hi = quality === 'high' || quality === 'ultra', enabled = !hi || !PERFBASE, R = hi ? 60 : 40;
      if (enabled && scans < SCAN_AT.length && now - scanAt >= (SCAN_AT[scans] - (SCAN_AT[scans - 1] || 0))) { scan(); scanAt = now; scans++; }
      if (enabled && (camera !== lastCam || now - tickAt >= 200)) {   // 카메라가 바뀌면 바로 다시 잰다: 경비실 CCTV 화면(먼 카메라)을 그린 뒤 0.2초 동안 내 앞의 벽 · 소품이 사라져 깜빡였다
        camera.getWorldPosition(position);
        for (const e of entries) {
          const dx = Math.max(e.box.min.x - position.x, 0, position.x - e.box.max.x);
          const dz = Math.max(e.box.min.z - position.z, 0, position.z - e.box.max.z);
          e.far = dx * dx + dz * dz > (e.far ? (R - 5) * (R - 5) : R * R);
        }
        farList = entries.filter(e => e.far);   // 매 프레임엔 먼 것만 돈다 (예전: 프레임마다 전체 목록)
        tickAt = now; lastCam = camera;
      }
      const changed = [];
      if (enabled) for (const e of farList) if (e.far && (e.mesh.layers.mask & 1)) {
        changed.push([e.mesh, e.mesh.layers.mask]);
        e.mesh.layers.disable(0);
      }
      try { return draw(); }
      finally { for (const [mesh, mask] of changed) mesh.layers.mask = mask; }
    },
    invalidate() { farList = []; scanAt = tickAt = -Infinity; scans = Math.min(scans, SCAN_AT.length - 1); },
  };
}
