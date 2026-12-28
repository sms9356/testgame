import { cloneV6, batchV6, guardDoorSweepContains, localBounds } from './guardRoomV6.js?v=564';
import { arrangeGuardRoomV6 } from './guardRoomV6Layout.js?v=564';
import * as THREE from './vendor/three.module.js';
import { cctvScreenMaterial } from './campusCctvLive.js?v=564';
import { GLTFLoader } from './vendor/addons/loaders/GLTFLoader.js';
import { toCreasedNormals } from './vendor/addons/utils/BufferGeometryUtils.js';

const URL = 'assets/guardroom/guardroom_v6.glb';
const nextFrame = () => new Promise(resolve => {
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(resolve);
  else resolve();
});
const load = (loader) => loader.loadAsync ? loader.loadAsync(URL)
  : new Promise((resolve, reject) => loader.load(URL, resolve, undefined, reject));
const hasMaps = material => material && ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'bumpMap'].some(k => material[k]);
function templateKind(name) {
  if (/SHELL.*FLOOR|FLOOR.*SHELL/i.test(name)) return 'floor';
  if (/SHELL/i.test(name)) return 'wall';
  if (/^F01(?:_|$)/i.test(name)) return 'wood';
  if (/^F03(?:_|$)/i.test(name)) return 'metal';
  if (/^F05(?:_|$)/i.test(name)) return 'fabric';
  return null;
}
// Planar coordinates use the two largest extents and template tile size in metres.
function addPlanarUV(geometry, tileMetres = 1) {
  if (geometry.getAttribute('uv')) return;
  geometry.computeBoundingBox();
  const size = geometry.boundingBox.getSize(new THREE.Vector3());
  const axes = ['x','y','z'].sort((a,b) => size[b] - size[a]);
  const p = geometry.getAttribute('position'), values = new Float32Array(p.count * 2);
  const get = (i, axis) => axis === 'x' ? p.getX(i) : axis === 'y' ? p.getY(i) : p.getZ(i);
  for (let i=0; i<p.count; i++) { values[i*2]=get(i,axes[0])/tileMetres; values[i*2+1]=get(i,axes[1])/tileMetres; }
  geometry.setAttribute('uv', new THREE.BufferAttribute(values,2));
}
function cloneModel(source, templates) {
  const result = source.clone(true);
  result.traverse(node => {
    node.userData = { ...node.userData, dynamic: true };
    if (!node.isMesh) return;
    // Never mutate cached loader geometries or materials.
    let geometry = node.geometry.clone();
    const repairedNormals = !geometry.getAttribute('normal');
    if (repairedNormals) {
      const repaired = toCreasedNormals(geometry, Math.PI / 3);
      if (repaired !== geometry) geometry.dispose();
      geometry = repaired;
    }
    const kind = templateKind(node.name), template = templates?.[kind];
    const mappedTemplate = hasMaps(template);
    if (mappedTemplate) addPlanarUV(geometry, kind === 'floor' ? 4 : kind === 'wall' ? 2 : 1);
    node.geometry = geometry;
    const glass = /WINDOW_(NORTH|WEST)_GLASS/i.test(node.name);
    const cloneMaterial = original => {
      const material = (mappedTemplate ? template : original).clone();
      material.vertexColors = !mappedTemplate && !!geometry.getAttribute('color');
      if (repairedNormals && material.flatShading) material.flatShading = false;
      if (glass) { material.transparent = true; material.depthWrite = false; }
      material.needsUpdate = true;
      return material;
    };
    node.material = Array.isArray(node.material) ? node.material.map(cloneMaterial) : cloneMaterial(node.material);
    const mats = Array.isArray(node.material) ? node.material : [node.material];
    node.castShadow = node.receiveShadow = mats.every(m => !m.transparent && m.opacity >= 1);
    node.matrixAutoUpdate = true;
  });
  return result;
}

/** Source is metres, Z-up. holder is already anchored by world.js; no bbox grounding.
 * ready resolves to this controller on success OR failure; inspect status/error.
 * templates are optional THREE materials (texture references remain shared/read-only).
 * frame is an optional async yield function, loader is an optional GLTFLoader-shaped object.
 */
export function installGuardRoom({ renderer, scene, camera, guardRoom, cctvTexture, textureBudget = null, loader = new GLTFLoader(), frame = nextFrame }) {
  if (!guardRoom?.holder) throw new Error('guardRoom.holder is required');
  const holder = guardRoom.holder;
  const state = { cctvOn: false, lightOn: false, doorOpen: false };
  const refs = { nodes: {}, doorPivot: null, screen: null, lamp: null, light: null, ceiling: null };
  let status = 'loading', error = null, model = null, sourceRoot = null;
  let v6 = false, diagnostics = null, doorColliderDirty = true;
  let doorAngle = 0, screenOn = null, screenOff = null, liveScreenMaterials = [];
  const doorBox = new THREE.Box3();
  const controller = {
    ready: null,
    get status() { return status; }, get error() { return error; },
    get model() { return model; }, get diagnostics() { return diagnostics; }, get closing() { return !state.doorOpen && doorAngle > 0; }, refs,
    canClose(player) { return !guardDoorSweepContains(guardRoom.layout || {doorX:6.55,doorZ:68.01}, player); },
    setLiveTextures(textures = []) {
      liveScreenMaterials.forEach(m => m.dispose());
      liveScreenMaterials = textures.slice(0,3).map(map => cctvScreenMaterial(map, { color: 0xe2ffe8 }));
      controller.applyState(state);
    },
    applyState(values = {}) {
      for (const key of Object.keys(state)) if (values[key] !== undefined) state[key] = !!values[key];
      (refs.screens || (refs.screen ? [refs.screen] : [])).forEach((screen,i) => { screen.material = state.cctvOn ? (liveScreenMaterials[i] || (cctvTexture ? screenOn : screenOff)) : screenOff; });
      if (refs.light) refs.light.intensity = state.lightOn ? 0.8 : 0;
      if (refs.lamp) refs.lamp.material.emissiveIntensity = state.lightOn ? 1 : 0;
      return controller;
    },
    tick(dt = 0, player = null) {
      const target = state.doorOpen ? Math.PI / 2 : 0;
      // Bounded delta, smooth approach without overshoot; large dt reaches target.
      const previousAngle = doorAngle;
      doorAngle += (target-doorAngle) * Math.min(1, Math.max(0, Number.isFinite(dt) ? dt : 0) * 10);
      if (Math.abs(target-doorAngle) < 1e-5) doorAngle = target;
      if (guardRoom.fallbackDoorPivot && (v6 || status !== 'ready')) guardRoom.fallbackDoorPivot.rotation.y = -doorAngle;
      if (refs.doorPivot) refs.doorPivot.rotation.z = -doorAngle;
      if (doorColliderDirty || doorAngle !== previousAngle) { updateDoorCollider(); doorColliderDirty = false; }
      // 여닫는 도중의 문짝 상자는 비스듬해서 실제 문보다 훨씬 크다 → 문 앞에 선 사람을 최대 1m 가까이 튕겨 냈다.
      //   움직이는 동안은 부딪히지 않게 두고, 다 멈춘 뒤에도 사람이 겹쳐 서 있으면 비켜설 때까지 기다렸다가 막는다.
      const c = guardRoom.doorCollider; if (c) c.off = Math.abs(target - doorAngle) > .02 || (!!c.off && touchesDoor(player));
    }
  };
  // 사람(반지름 0.32m)이 멈춘 문짝 상자와 겹쳐 서 있는지
  function touchesDoor(p) { const c = guardRoom.doorCollider; return !!p && p.floor === 0 && Math.hypot(p.x - Math.max(c.x1, Math.min(p.x, c.x2)), p.z - Math.max(c.z1, Math.min(p.z, c.z2))) < .33; }
  function updateDoorCollider() {
    const door = v6 || status !== 'ready' ? guardRoom.fallbackDoorPivot?.children[0] : refs.door;
    if (!door || !guardRoom.doorCollider) return;
    door.updateWorldMatrix(true, false);
    door.geometry.computeBoundingBox();
    doorBox.copy(door.geometry.boundingBox).applyMatrix4(door.matrixWorld);
    const c = guardRoom.doorCollider;
    c.x1 = doorBox.min.x; c.x2 = doorBox.max.x;
    c.z1 = doorBox.min.z; c.z2 = doorBox.max.z;
    refs.doorWorldBox = doorBox;
  }
  controller.applyState(guardRoom.state || {});
  controller.ready = (async () => {
    let stage;
    try {
      const gltf = await load(loader);
      if (!gltf?.scene) throw new Error('Guard room GLB contains no scene');
      v6 = !!gltf.scene.getObjectByName('F10_GROUP');
      sourceRoot = v6 ? cloneV6(gltf.scene) : cloneModel(gltf.scene, guardRoom.templates);
      const layoutReport = v6 ? arrangeGuardRoomV6(sourceRoot) : null;
      stage = new THREE.Group(); stage.name = 'GUARDROOM_LOADED';
      model = new THREE.Group(); model.name = 'GUARDROOM_Z_UP'; model.rotation.x = -Math.PI/2;
      model.add(sourceRoot); stage.add(model);
      sourceRoot.traverse(node => { if (node.name) refs.nodes[node.name] = node; });
      refs.door = sourceRoot.getObjectByName('ENTRANCE_DOOR');
      refs.handle = sourceRoot.getObjectByName('ENTRANCE_HANDLE');
      if (refs.door) {
        refs.doorPivot = new THREE.Group(); refs.doorPivot.name = 'GUARDROOM_DOOR_HINGE';
        refs.doorPivot.position.set(1.8,-0.11,0); sourceRoot.add(refs.doorPivot);
        sourceRoot.updateMatrixWorld(true);
        refs.doorPivot.attach(refs.door);
        if (refs.handle) refs.doorPivot.attach(refs.handle);
        refs.doorPivot.rotation.z = -doorAngle;
      }
      screenOff = new THREE.MeshBasicMaterial({ color: 0x080c10 });
      screenOn = new THREE.MeshBasicMaterial({ map: cctvTexture || null, color: 0xffffff, toneMapped: false });
      refs.screen = new THREE.Mesh(new THREE.PlaneGeometry(0.57,0.31), screenOff);
      refs.screen.name = 'GUARDROOM_CCTV_SCREEN'; refs.screen.position.set(0.99,1.052,1.04);
      refs.screen.rotation.x = Math.PI/2; model.add(refs.screen);
      if (v6) {
        refs.screen.removeFromParent(); refs.screens = [];
        sourceRoot.updateMatrixWorld(true);
        sourceRoot.traverse(node => {
          if (!node.isMesh || !/smudged_monitor_screen/i.test(node.name)) return;
          const b = localBounds(sourceRoot,node), size = b.getSize(new THREE.Vector3()), center = b.getCenter(new THREE.Vector3());
          const screen = new THREE.Mesh(new THREE.PlaneGeometry(size.x,size.z), screenOff);
          screen.name='GUARDROOM_CCTV_SCREEN'; screen.position.set(center.x,b.max.y+.002,center.z);
          screen.rotation.set(-Math.PI/2,0,0); model.add(screen); refs.screens.push(screen);
        });
        refs.screen = refs.screens[0] || null;
      }
      refs.lamp = new THREE.Mesh(new THREE.BoxGeometry(0.38,0.035,0.22),new THREE.MeshStandardMaterial({color:0xe8e5d8,emissive:0xffe7ba,emissiveIntensity:0}));
      if (v6 && sourceRoot.getObjectByName('F25_002_diffuser')) {
        refs.lamp.geometry.dispose(); refs.lamp.material.dispose();
        refs.lamp = sourceRoot.getObjectByName('F25_002_diffuser');
        refs.lamp.userData.dynamic = true; refs.lamp.material = refs.lamp.material.clone(); refs.lamp.material.emissive.setHex(0xffe7ba);
      }
      refs.lamp.name = 'GUARDROOM_CEILING_LAMP'; if (!v6 || !refs.lamp.parent) { refs.lamp.position.set(1.75,2.475,-1.4); stage.add(refs.lamp); }
      refs.light = new THREE.PointLight(0xffe7ba,0,5,2); refs.light.name='GUARDROOM_LOCAL_LIGHT';
      refs.light.position.set(1.75,2.2,-1.4); refs.light.layers.set(7); stage.add(refs.light);   // 카메라 레이어 밖(7): perfStabilizer 조명 풀이 대신 비춘다 — 경비실 보일 때마다 조명 수가 바뀌어 전체 셰이더가 다시 만들어지던 끊김
      // Disable when parent already provides the room's roof. Nominal top remains 2.5m.
      if (guardRoom.ceilingCover !== false) {
        const material = guardRoom.templates?.wall?.clone() || new THREE.MeshStandardMaterial({color:0xd9d5c8,side:THREE.DoubleSide});
        material.side = THREE.DoubleSide;
        refs.ceiling = new THREE.Mesh(new THREE.PlaneGeometry(3.5,2.8),material);
        refs.ceiling.name='GUARDROOM_CEILING_COVER'; refs.ceiling.rotation.x=Math.PI/2;
        refs.ceiling.position.set(1.75,2.5,-1.4); refs.ceiling.castShadow=refs.ceiling.receiveShadow=true; stage.add(refs.ceiling);
      }
      if (v6) {
        refs.furnitureBounds = {};
        sourceRoot.updateMatrixWorld(true);
        for (const entry of guardRoom.furnitureColliders || []) { const group=sourceRoot.getObjectByName(entry.id+'_GROUP'); if (group) refs.furnitureBounds[entry.id]=localBounds(sourceRoot,group); }
        diagnostics = {...batchV6(sourceRoot), layout:layoutReport}; diagnostics.sourceV6 = true;
        diagnostics.groups = Object.keys(refs.nodes).filter(n => /^F\d{2}_GROUP$/.test(n));
      }
      stage.traverse(node => { node.userData = {...node.userData,dynamic:true}; });
      controller.applyState(state);
      // Warm texture upload and shaders in a detached scene while fallback stays visible.
      await frame();
      // Compile both screen variants now so CCTV toggles do not first-use compile.
      const screenWarm = new THREE.Mesh(refs.screen?.geometry || new THREE.PlaneGeometry(.1,.1), refs.screen?.material === screenOn ? screenOff : screenOn);
      stage.add(screenWarm);
      const textures = new Set();
      stage.traverse(node => { if (!node.isMesh) return; for (const m of (Array.isArray(node.material)?node.material:[node.material])) for (const v of Object.values(m)) if (v?.isTexture) textures.add(v); });
      // 렉 개선: 텍스처를 한 프레임에 모두 올리면 게임 중 수 초씩 멈췄다 → 한 프레임에 하나씩 (옛 대기실이 그동안 보인다)
      // ? ?? (??? ??): ??? ???? ??? ??(? ? ?? 1024)?? ?? ??? ? 2K ? 4K ? ? ???? ? ?? ???
      if (textureBudget?.prepareTextures) { try { await textureBudget.prepareTextures([...textures]); } catch (e) { /* ignore */ } }
      if (renderer?.initTexture) for (const texture of textures) { renderer.initTexture(texture); await frame(); }
      await frame();
      const stagingScene = new THREE.Scene(); stagingScene.add(stage);
      if (renderer?.compileAsync) await renderer.compileAsync(stagingScene,camera,scene);
      else if (renderer?.compile) renderer.compile(stagingScene,camera,scene);
      await frame();
      screenWarm.removeFromParent();
      holder.add(stage);
      status = 'ready';
      controller.applyState(state); updateDoorCollider();
      if (guardRoom.fallback) {
        if (v6) {
          for (const node of guardRoom.fallback.children) node.visible = node === guardRoom.fallbackDoorPivot || /^(SHELL_|WINDOW_)/.test(node.name);
          for (const entry of guardRoom.furnitureColliders || []) {
            const group=sourceRoot.getObjectByName(entry.id+'_GROUP');
            // Groups still exist after batching: use pre-batch authored bounds captured below.
            const b=refs.furnitureBounds?.[entry.id];
            if (!b) continue;
            const c=entry.collider, origin=guardRoom.layout;
            c.x1=origin.originX+b.min.x; c.x2=origin.originX+b.max.x;
            c.z1=origin.originZ-b.max.y; c.z2=origin.originZ-b.min.y;
          }
        } else guardRoom.fallback.visible = false;
      }
      return controller;
    } catch (cause) {
      error = cause; status = 'error';
      if (stage?.parent) stage.removeFromParent();
      if (guardRoom.fallback) guardRoom.fallback.visible = true;
      model = null;
      return controller;
    }
  })();
  return controller;
}
