// 소방 설비 보강 (2008 국내 학교 기준) — 새 본관 · 별관 + 경비실 관제실
//   mainBuilding.js 가 이미 만든 것: 소화기(교실 앞마다) · 옥내소화전함 · 발신기(fire_alarm) · 연기감지기 · 스프링클러 헤드 · 비상구 유도등 · 계단실 방화문 · 비상조명등
//   여기서 더하는 것 (모두 InstancedMesh — 종류마다 드로우콜 1 ~ 2개):
//     · 바닥 매립형 복도통로유도등 (복도 중앙선 10m 간격 · 바닥면과 같은 높이) — 비상 회로 (축전지)
//     · 경종(벨) + 위치표시등: 옥내소화전함 바로 위 벽면에 밀착
//     · 정온식 열감지기: 화장실 천장 (수증기 때문에 연기감지기 대신)
//     · P형 1급 화재 수신기: 경비실 근무실 남쪽 벽 (벽면 밀착)
//   반환: { counts, guide, setEmergency({ exit, emerg }), meshes, receiver }
import { mergeGeometries } from '../vendor/addons/utils/BufferGeometryUtils.js';
const GUIDE_STEP = 10;   // 통로유도등 간격 (기준: 보행거리 20m 이하)

export function buildFireLife({ THREE, group, MAIN, ANX, guard = null }) {
  const blds = [MAIN, ANX].filter(Boolean);
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
  // 건물 로컬 → 월드: 위치 + 로컬 +z 가 월드에서 향하는 각도
  const W = (b, lx, y, lz) => { const [x, z] = b.toWorld(lx, lz); return [x, y, z]; };
  const yawOf = b => { const [x0, z0] = b.toWorld(0, 0), [x1, z1] = b.toWorld(0, 1); return Math.atan2(x1 - x0, z1 - z0); };
  const list = { guide: [], bell: [], lamp: [], heat: [] };
  for (const b of blds) {
    const L = b.layout.L, zN = b.layout.zN, FH = b.spec.FH, CEIL = b.spec.CEIL || 2.7, ry = yawOf(b);
    for (let f = 0; f < b.spec.floors; f++) { const y0 = f * FH;
      // 복도통로유도등: 바닥 매립 (윗면 = 바닥면 + 3mm) · 화살표가 복도를 따라
      for (let x = -L / 2 + 5; x <= L / 2 - 5 + 1e-6; x += GUIDE_STEP) list.guide.push({ p: W(b, x, y0 + .0015, zN / 2), ry, f, b });
    }
    for (const q of (b.props || [])) {
      // 경종 · 위치표시등: 소화전함(등판 zN · 함 윗면 y0+1.55) 위 벽면에 밀착 (등판 = 벽면)
      if (q.kind === 'hydrant') { const y0 = q.y - 1.0, zw = zN;
        list.bell.push({ p: W(b, q.x - .14, y0 + 1.78, zw), ry, b, f: q.floor });
        list.lamp.push({ p: W(b, q.x + .14, y0 + 1.78, zw), ry, b, f: q.floor }); }
      // 화장실 천장 정온식 열감지기 (윗면 = 천장면)
      if (q.kind === 'toilet') { const y0 = q.y; list.heat.push({ p: W(b, q.x, y0 + CEIL, q.z), ry, b, f: q.floor }); }
    }
  }
  const meshes = [];
  const IM = (name, geo, mat, arr, place) => { if (!arr.length) return null; const m = new THREE.InstancedMesh(geo, mat, arr.length);
    arr.forEach((it, i) => { place(it, i); m.setMatrixAt(i, _m); }); m.instanceMatrix.needsUpdate = true; m.name = name; m.castShadow = false; m.receiveShadow = false; m.userData.dynamic = true; m.computeBoundingSphere?.(); group.add(m); meshes.push(m); return m; };
  const at = (p, ry, dy = 0, dz = 0, rx = 0) => { _q.setFromEuler(_e.set(rx, ry, 0, 'YXZ')); _v.set(p[0] + Math.sin(ry) * dz, p[1] + dy, p[2] + Math.cos(ry) * dz); _m.compose(_v, _q, _s); };

  // 통로유도등: 스테인리스 테(가로 0.36 × 세로 0.12 · 두께 3mm) + 녹색 발광면 — 둘 다 바닥 안쪽으로 들어가 윗면만 바닥과 맞닿는다
  const frameM = new THREE.MeshStandardMaterial({ color: 0xb8bcc0, roughness: .35, metalness: .8 });
  const guideOn = 0x2bd96a, guideM = new THREE.MeshStandardMaterial({ color: 0x0f4a26, emissive: guideOn, emissiveIntensity: 1.3, roughness: .4 });
  const guideFrame = IM('FIRE_guideFrame', new THREE.BoxGeometry(.36, .003, .12), frameM, list.guide, it => at(it.p, it.ry));
  const guide = IM('FIRE_guide', new THREE.BoxGeometry(.3, .001, .08), guideM, list.guide, it => at(it.p, it.ry, .0024));
  // 경종: Ø150 빨간 종 (벽에서 0.05m) · 위치표시등: Ø60 빨간 등 (벽에서 0.04m) — 원기둥 축을 벽 법선(로컬 +z)으로
  const bellM = new THREE.MeshStandardMaterial({ color: 0xc8161c, roughness: .35, metalness: .55 });
  const lampM = new THREE.MeshStandardMaterial({ color: 0x8a0c0c, emissive: 0xff2a1a, emissiveIntensity: 1.1, roughness: .4 });
  const bellG = new THREE.CylinderGeometry(.075, .075, .05, 16); bellG.translate(0, .025, 0);   // 밑면 y 0 → 회전 후 등판이 z 0 (벽면)
  const lampG = new THREE.CylinderGeometry(.03, .03, .04, 12); lampG.translate(0, .02, 0);
  IM('FIRE_bell', bellG, bellM, list.bell, it => at(it.p, it.ry, 0, 0, Math.PI / 2));
  IM('FIRE_lamp', lampG, lampM, list.lamp, it => at(it.p, it.ry, 0, 0, Math.PI / 2));
  // 정온식 열감지기: 흰 원반 Ø100 × 35 — 윗면이 천장면
  const heatG = new THREE.CylinderGeometry(.045, .05, .035, 14); heatG.translate(0, -.0175, 0);
  IM('FIRE_heat', heatG, new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: .5 }), list.heat, it => at(it.p, it.ry));

  // P형 1급 화재 수신기 (관제실): 벽걸이 철제 함 0.6 × 0.75 × 0.16 — 등판이 벽면
  let receiver = null;
  if (guard) { const g = new THREE.Group(); g.name = 'FIRE_receiver'; g.position.set(guard.x, guard.y, guard.z); g.rotation.y = guard.ry || 0; g.userData.dynamic = true;
    // 모서리를 접은 철판 함 · 도드라진 문 · 경첩 둘 · 자물쇠
    const shp = (w, h, r) => { const s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s; };
    const plate = (w, h, z0, z1, r, m) => { const bv = .004, q = new THREE.Mesh(new THREE.ExtrudeGeometry(shp(w - bv * 2, h - bv * 2, r), { depth: z1 - z0 - bv, bevelEnabled: true, bevelSize: bv, bevelThickness: bv, bevelSegments: 2, bevelOffset: 0, curveSegments: 4 }).translate(0, 0, z0), m); return q; }, fuse = (L, m) => g.add(new THREE.Mesh(mergeGeometries(L.map(q => { const o = (q.geometry.index ? q.geometry.toNonIndexed() : q.geometry); q.updateMatrix(); return o.applyMatrix4(q.matrix); })), m));
    const steel = new THREE.MeshStandardMaterial({ color: 0xc9c6ba, roughness: .52, metalness: .25 }), dark = new THREE.MeshStandardMaterial({ color: 0x4a4c4e, roughness: .4, metalness: .7 }); fuse([plate(.6, .75, .004, .142, .012, steel), plate(.572, .722, .146, .1555, .008, steel)], steel); const bits = [];
    for (const y of [-.26, .26]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .07, 8), dark); h.position.set(-.294, y, .150); bits.push(h); } const lock = new THREE.Mesh(new THREE.CylinderGeometry(.012, .013, .008, 16).rotateX(Math.PI / 2), dark); lock.position.set(.272, 0, .160); bits.push(lock); fuse(bits, dark);
    let map = null; const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(576, 720) : typeof document !== 'undefined' ? Object.assign(document.createElement('canvas'), { width: 576, height: 720 }) : null;   // DOM 밖 캔버스 (OffscreenCanvas) — 문서 레이아웃과 무관
    if (c && c.getContext) { const x = c.getContext('2d'); x.scale(3, 3);
      x.fillStyle = '#cfccc2'; x.fillRect(0, 0, 192, 240); x.fillStyle = '#111'; x.font = 'bold 16px sans-serif'; x.textAlign = 'center'; x.fillText('P형 1급 수신기', 96, 22);
      const zones = ['본관 1F', '본관 2F', '본관 3F', '별관 1F', '별관 2F', '별관 3F', '체육관', '경비실'];
      x.font = '11px sans-serif'; x.textAlign = 'left'; zones.forEach((z, i) => { const yy = 42 + i * 18; x.fillStyle = '#5a1010'; x.beginPath(); x.arc(16, yy, 5, 0, 7); x.fill(); x.fillStyle = '#111'; x.fillText(z, 28, yy + 4); });
      x.fillStyle = '#1a8a3a'; x.beginPath(); x.arc(130, 50, 6, 0, 7); x.fill(); x.fillStyle = '#111'; x.fillText('교류전원', 142, 54);
      x.fillStyle = '#444'; x.fillText('예비전원', 142, 74); x.fillText('주경종', 142, 94); x.fillText('지구경종', 142, 114);
      for (let i = 0; i < 6; i++) { const X = 110 + (i % 3) * 26, Y = 150 + ((i / 3) | 0) * 30; x.fillStyle = '#8d8a80'; x.fillRect(X - 1, Y - 1, 22, 20); x.fillStyle = i === 5 ? '#7a2018' : '#34363a'; x.fillRect(X, Y, 20, 17); x.fillStyle = 'rgba(255,255,255,.16)'; x.fillRect(X, Y, 20, 3); }
      x.fillStyle = '#6a675f'; for (let j = 0; j < 7; j++) for (let k = 0; k < 9; k++) { x.beginPath(); x.arc(18 + k * 7, 192 + j * 6, 1.5, 0, 7); x.fill(); } x.strokeStyle = 'rgba(60,58,50,.45)'; x.lineWidth = 1; x.strokeRect(6, 30, 88, 150); x.strokeRect(100, 36, 86, 92); x.strokeRect(100, 138, 86, 66);
      map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; }
    const face = new THREE.Mesh(new THREE.PlaneGeometry(.52, .66), new THREE.MeshStandardMaterial({ map, color: map ? 0xffffff : 0xcfccc2, roughness: .6 })); face.position.set(-.004, 0, .1605); g.add(face);
    group.add(g); receiver = g; }

  // 비상 회로 표시: exit = 유도등(늘 켜짐 · 축전지), emerg = 상용 전원 끊김 (수신기 '예비전원' 등 · 통로유도등 그대로)
  let lastExit = null;
  function setEmergency({ exit = true } = {}) { if (exit === lastExit) return false; lastExit = exit; guideM.emissiveIntensity = exit ? 1.3 : 0; guideM.emissive.setHex(exit ? guideOn : 0); return true; }
  return { counts: { guide: list.guide.length, bell: list.bell.length, lamp: list.lamp.length, heat: list.heat.length, receiver: receiver ? 1 : 0 }, items: list, guide, guideFrame, meshes, receiver, setEmergency, guideMat: guideM };
}
