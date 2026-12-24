/**
 * [Module 2] 남/녀 화장실 디테일 및 세면대/변기 상호작용 매니저
 * (사용자 제공 코드 — 게임 연결은 game.js 의 "화장실 연결" 부분)
 */
import * as THREE from './vendor/three.module.js';

class RestroomSystem {
  constructor(scene, audioCtx) {
    this.scene = scene;
    this.audioCtx = audioCtx;
    this.interactables = [];
  }

  _ensureAudio() {
    if (!this.audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.audioCtx = new AC();
    }
    if (this.audioCtx.state === "suspended") this.audioCtx.resume();
    return this.audioCtx;
  }

  createSinkUnit(position, rotationY = 0, sinkId = "sink_1") {
    const group = new THREE.Group();
    group.position.copy(position);
    group.rotation.y = rotationY;

    const basin = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.22, 0.48),
      new THREE.MeshStandardMaterial({ color: 0xd8dcd6, roughness: 0.2 })
    );
    basin.position.set(0, 0.82, 0);
    group.add(basin);
    this.scene.add(group);

    const sinkObj = {
      id: sinkId,
      type: "restroom_sink",
      mesh: basin,
      group,
      promptText: "[E] 세면대 수도꼭지 틀기",
      onInteract: (playerState, notifyUI) => {
        if (playerState) playerState.fear = Math.max(0, (playerState.fear || 0) - 25);
        if (notifyUI) notifyUI("찬물로 세수를 했다. 비누가 바짝 말라 갈라져 있다.");
      }
    };
    basin.userData.interactable = sinkObj;
    this.interactables.push(sinkObj);
    return group;
  }
}
window.RestroomSystem = RestroomSystem;
export { RestroomSystem };
