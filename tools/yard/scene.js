// tools/yard/shot.mjs 가 여는 시험 장면: 게임의 바깥 빛(반구광 · 달빛 · 안개 · 노출 1.3)과 같은 값 + 낮 빛 한 벌. 본관은 자리만 보여 주는 상자
import * as THREE from '/vendor/three.module.js';
import { outMat, sharedOutMat } from '/outdoorTex.js?v=572';
export const VIEWS = {   // [눈 x, y, z, 보는 곳 x, y, z, 화각]
  podFront: [0, 1.62, 31, 0, 2.2, 19, 42], podTq: [-7.6, 1.62, 26.2, .2, 2.0, 19, 50], podRear: [6.2, 1.62, 14.4, -.6, 2.0, 19.6, 58], podLec: [-1.5, 2.82, 18.7, 0, 1.75, 19.9, 45], podLecF: [1.3, 1.62, 22.6, 0, 1.8, 19.9, 40], podDeck: [-2.2, 2.82, 18.3, 1.2, 2.2, 24, 62],
  stFront: [14.9, 1.62, 33, 14.9, 2.3, 19, 44], stTq: [5.2, 1.62, 25.6, 14.0, 1.8, 18.6, 55], stEnd: [4.6, 1.62, 19.2, 12, 2.0, 18.4, 62], stSeat: [9.6, 1.35, 22.1, 10.9, .55, 20.6, 50], stTop: [12.3, 3.2, 17.3, 6, 1.0, 26, 66], stRear: [18, 1.62, 12.4, 13, 2.2, 17, 62],
  yard: [-14, 1.62, 38, 8, 2.6, 18, 60], yardAir: [-20, 16, 48, 4, 0, 19, 50],
};
export async function start(want, W, H) {
  const names = want.split(','), has = re => names.some(n => re.test(n));
  const rn = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); rn.setSize(W, H, false); rn.toneMapping = THREE.ACESFilmicToneMapping; rn.shadowMap.enabled = true; rn.shadowMap.type = THREE.PCFShadowMap;
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, W / H, .05, 400), M = { rn, sc, cam, ticks: [] }; sc.add(cam);
  const hemi = new THREE.HemisphereLight(0x8aa0d0, 0x2a2018, .68), moon = new THREE.DirectionalLight(0x7f9ae0, 1.6), flash = new THREE.SpotLight(0xfff0d0, 0, 30, .56, .95, 1.3); sc.add(hemi, moon, moon.target, flash, flash.target); Object.assign(M, { hemi, moon, flash }); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 220 }); moon.shadow.bias = -.0006; moon.shadow.normalBias = .03;
  const lamp = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xffd9a0, 0, 16, 1.7); sc.add(l); return l; });
  const env = (a, b) => { const e = new THREE.Scene(); e.background = new THREE.Color(...b); const s = new THREE.Mesh(new THREE.SphereGeometry(20, 24, 12, 0, 6.3, 0, 1.45), new THREE.MeshBasicMaterial({ color: new THREE.Color(...a), side: THREE.BackSide })); e.add(s); return new THREE.PMREMGenerator(rn).fromScene(e, .04).texture; }, EN = { day: env([1.0, 1.05, 1.15], [.5, .42, .34]), night: env([.10, .13, .20], [.05, .045, .04]) };
  const flat = (m, x1, x2, z1, z2, y, t) => { const g = new THREE.PlaneGeometry(x2 - x1, z2 - z1).rotateX(-Math.PI / 2), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * (x2 - x1) / t, u.getY(i) * (z2 - z1) / t); const o = new THREE.Mesh(g, m); o.position.set((x1 + x2) / 2, y, (z1 + z2) / 2); o.receiveShadow = true; sc.add(o); return o; };
  if (has(/^(pod|st|yard|bed)/)) {
    flat(outMat('masato'), -40, 40, 13.6, 70, 0, 2); flat(sharedOutMat('paver'), -54, 50, 10.4, 13.6, .02, 4); const b = new THREE.Mesh(new THREE.BoxGeometry(72, 12, 8), new THREE.MeshStandardMaterial({ color: 0xb9ac92, roughness: .9 })); b.position.set(0, 6, 5.9); sc.add(b);
    const w = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 1.7, .1), new THREE.MeshStandardMaterial({ color: 0x2a333a, roughness: .25 }), 66), o = new THREE.Object3D(); let n = 0; for (let f = 0; f < 3; f++) for (let i = 0; i < 22; i++) { o.position.set(-33 + i * 3.15, 2.2 + f * 3.7, 9.9); o.updateMatrix(); w.setMatrixAt(n++, o.matrix); } sc.add(w);
    const { buildYard } = await import('/yardStand.js?v=572'); sc.add(buildYard()); }
  if (names.some(n => /^(bed|plant|pond|yard)/.test(n))) { try { const m = await import('/tools/yard/scene2.js'); await m.extend(M, names, VIEWS, flat); } catch (e) { console.warn('scene2 ' + e.message); } }
  const wait = async () => { for (let i = 0; i < 80; i++) { let p = 0; sc.traverse(o => { for (const m of [o.material].flat()) if (m) for (const k in m) { const t = m[k]; if (t && t.isTexture && t.source && !t.isRenderTargetTexture && t.image === undefined) p++; } }); if (!p) break; await new Promise(r => setTimeout(r, 150)); } }; await wait(); await new Promise(r => setTimeout(r, 300));
  return { M, async shot(k) {
    const night = /_[nf]$/.test(k), fl = /_f$/.test(k), v = VIEWS[k.replace(/_[nf]$/, '')]; if (!v) throw new Error('없는 보기 ' + k); cam.fov = v[6] || 50; cam.position.set(v[0], v[1], v[2]); cam.lookAt(v[3], v[4], v[5]); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    rn.toneMappingExposure = night ? 1.3 : 1.0; hemi.color.set(night ? 0x8aa0d0 : 0xcfdcf0); hemi.groundColor.set(night ? 0x2a2018 : 0x7a6a54); hemi.intensity = night ? .68 : 1.3; moon.color.set(night ? 0x7f9ae0 : 0xffe2bc); moon.intensity = night ? 1.6 : 3.2;
    const dir = night ? new THREE.Vector3(-40, 90, -120) : new THREE.Vector3(-60, 62, 78); moon.target.position.set(v[3], 0, v[5]); moon.position.copy(moon.target.position).addScaledVector(dir.normalize(), 90);
    sc.environment = night ? EN.night : EN.day; sc.environmentIntensity = night ? .19 : .7; sc.background = new THREE.Color(night ? 0x0a0f1c : 0xb9cbe0); sc.fog = night ? new THREE.FogExp2(0x070a12, .03) : new THREE.FogExp2(0xb9cbe0, .0025);
    flash.intensity = fl ? 45 : 0; flash.position.copy(cam.position).add(new THREE.Vector3(.18, -.25, 0)); flash.target.position.set(v[3], v[4], v[5]); (v[7] || [[-4.3, 3.5, 14], [4.3, 3.5, 14], [24.6, 3.5, 14]]).forEach((q, i) => { lamp[i].position.set(...q); lamp[i].intensity = night ? 9 : 0; });
    for (const t of M.ticks) t({ night, flash: flash.intensity, cam }); rn.render(sc, cam); rn.render(sc, cam); const i = rn.info; return { url: rn.domElement.toDataURL('image/jpeg', .92), info: { calls: i.render.calls, tris: i.render.triangles, prog: i.programs.length } };
  } };
}
