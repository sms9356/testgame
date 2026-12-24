/**
 * [Module 7] 본관 ↔ 별관 실내 연결복도 패치
 * (사용자 제공 코드 — 게임 연결은 game.js 의 "실내 연결복도 연결" 부분)
 */
import * as THREE from './vendor/three.module.js';
/**
 * ============================================================================
 * 〈서린고 : 잊혀진 시간〉 본관 ↔ 별관 '실내 연결복도(Indoor Passage)' 패치 모듈
 * - 막힌 실내 복도, 철제 방화문 바리케이드, 청소도구함 은신, 스팀 배관 밸브, 순차 소등 이벤트
 * ============================================================================
 */
class IndoorCorridorPassagePatch {
  constructor() {
    this.scene = null;
    this.camera = null;
    this.audioCtx = null;

    this.passageGroup = null;
    this.leftDoorPivot = null;
    this.rightDoorPivot = null;
    this.steamParticles = null;
    this.ceilingLights = [];

    // 실내 연결복도 상태 관리
    this.state = {
      fireDoorClosed: false,
      fireDoorBarricaded: false, // 옛 이름만 남긴다 (빗장은 없다)
      barricadeTimer: 0,         // 열어 둔 방화문이 저절로 닫힐 때까지 남은 시간 (도어 클로저)
      steamActive: false,
      steamTimer: 0,             // 스팀 분출 유지 시간 (12초)
      blackoutTriggered: false   // 형광등 절전 소등을 했는지
    };

    this.interactables = []; // 기존 게임의 E키 상호작용에 추가할 목록
  }

  init({ scene, camera, audioCtx } = {}) {
    this.scene = scene || window.scene;
    this.camera = camera || window.camera;
    this.audioCtx = audioCtx || window.audioCtx;
    this.textures = this._createPassageTextures();
    console.log("[IndoorPassagePatch] 본관-별관 실내 연결복도 모듈 로드 완료");
  }

  _ensureAudio() {
    if (!this.audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.audioCtx = new AC();
    }
    if (this.audioCtx.state === "suspended") this.audioCtx.resume();
    return this.audioCtx;
  }

  /* =========================================================
     1. 실내 연결복도 전용 절차적 텍스처 (습기 찬 복도 벽, 리놀륨/시멘트 바닥, 철제 방화문)
     ========================================================= */
  _createPassageTextures() {
    const makeTex = (drawFn, rx = 1, ry = 1) => {
      const c = document.createElement("canvas");
      c.width = 512; c.height = 512;
      drawFn(c.getContext("2d"), 512);
      if (typeof THREE !== "undefined") {
        const t = new THREE.CanvasTexture(c);
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace;
        return t;
      }
      return null;
    };

    return {
      // ① 실내 연결복도 벽면: 상단 바랜 회벽 + 하단 군청/청록색 유성페인트 + 습기 곰팡이
      indoorWall: makeTex((ctx, s) => {
        const split = Math.floor(s * 0.58);
        ctx.fillStyle = "#b8b3a6"; ctx.fillRect(0, 0, s, split);
        ctx.fillStyle = "#42524c"; ctx.fillRect(0, split, s, s - split);
        ctx.fillStyle = "#2b241d"; ctx.fillRect(0, split - 6, s, 12);

        // 하단 습기로 인해 올라온 검은 곰팡이와 페인트 들뜸
        for (let i = 0; i < 80; i++) {
          ctx.fillStyle = "rgba(18, 20, 16, 0.22)";
          ctx.beginPath();
          ctx.arc(Math.random() * s, split + Math.random() * (s - split), 8 + Math.random() * 28, 0, Math.PI * 2);
          ctx.fill();
        }
      }, 4, 1),

      // ② 실내 복도 바닥: 낡은 학교 디럭스 타일(체크무늬 마모 타일) + 중앙 건물 이음매 줄눈
      indoorFloor: makeTex((ctx, s) => {
        const grid = 4;
        const cell = s / grid;
        for (let y = 0; y < grid; y++) {
          for (let x = 0; x < grid; x++) {
            ctx.fillStyle = (x + y) % 2 === 0 ? "#4e524f" : "#434744";
            ctx.fillRect(x * cell, y * cell, cell, cell);
            ctx.strokeStyle = "#2b2d2b";
            ctx.lineWidth = 2;
            ctx.strokeRect(x * cell, y * cell, cell, cell);
          }
        }
        // 발길질에 닳은 흙먼지 자국
        ctx.fillStyle = "rgba(25, 22, 18, 0.28)";
        ctx.fillRect(s * 0.2, 0, s * 0.6, s);
      }, 3, 8),

      // ③ 철제 양개 방화문 텍스처 ('방화문 · 상시개방엄금' 스텐실)
      fireDoorTex: makeTex((ctx, s) => {
        ctx.fillStyle = "#4a4e52"; ctx.fillRect(0, 0, s, s);
        ctx.strokeStyle = "#2b2e30"; ctx.lineWidth = 10;
        ctx.strokeRect(12, 12, s - 24, s - 24);

        // 녹슨 얼룩
        ctx.fillStyle = "rgba(95, 42, 22, 0.35)";
        ctx.beginPath(); ctx.arc(120, 400, 70, 0, Math.PI * 2); ctx.fill();

        // 경고 문구
        ctx.fillStyle = "#c9382e";
        ctx.fillRect(100, 160, s - 200, 70);
        ctx.fillStyle = "#f0eae1";
        ctx.font = "bold 36px sans-serif";
        ctx.fillText("방 화 문", 185, 208);
        ctx.fillStyle = "#d4cfc7";
        ctx.font = "bold 24px sans-serif";
        ctx.fillText("상 시 개 방 엄 금", 160, 265);
      }, 1, 1)
    };
  }

  /* =========================================================
     2. 본관-별관 실내 연결복도 3D 아키텍처 및 프롭 생성
     * @param {THREE.Vector3} centerPos - 연결복도 중심 좌표
     ========================================================= */
  buildIndoorPassage(centerPos, { length = 16, width = 3.0, height = 2.9, rotationY = 0 } = {}) {
    if (!this.scene) return;

    const group = new THREE.Group();
    group.position.copy(centerPos);
    group.rotation.y = rotationY;
    this.passageGroup = group;

    this.textures.indoorWall.repeat.set(length / 4, 1); this.textures.indoorFloor.repeat.set(width / 2, length / 2); const wallMat = new THREE.MeshStandardMaterial({ map: this.textures.indoorWall, roughness: 0.78 });
    const floorMat = new THREE.MeshStandardMaterial({ map: this.textures.indoorFloor, roughness: 0.62 });
    const ceilingMat = new THREE.MeshStandardMaterial({ color: 0x6e6c64, roughness: 0.85 });

    // 1) 바닥, 천장, 양옆 막힌 실내 콘크리트 벽 생성
    const floor = new THREE.Mesh(new THREE.BoxGeometry(width, 0.2, length), floorMat);
    floor.position.set(0, -0.1, 0);

    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(width, 0.2, length), ceilingMat);
    ceiling.position.set(0, height + 0.1, 0);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, height, length), wallMat);
    leftWall.position.set(-width / 2, height / 2, 0);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, height, length), wallMat);
    rightWall.position.set(width / 2, height / 2, 0);

    group.add(floor, ceiling, leftWall, rightWall);

    // 2) 천장 노출 소방/보일러 파이프 2줄 & 벽면 스팀 밸브 (상호작용 기믹)
    const redPipeMat = new THREE.MeshStandardMaterial({ color: 0x7a1f1b, metalness: 0.7, roughness: 0.4 });
    const silverPipeMat = new THREE.MeshStandardMaterial({ color: 0x7d8487, metalness: 0.6, roughness: 0.5 });

    const firePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, length, 10), redPipeMat);
    firePipe.rotation.x = Math.PI / 2;
    firePipe.position.set(-width / 2 + 0.35, height - 0.22, 0);

    const steamPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, length, 10), silverPipeMat);
    steamPipe.rotation.x = Math.PI / 2;
    steamPipe.position.set(width / 2 - 0.35, height - 0.25, 0);

    // 벽으로 내려온 스팀 밸브 핸들
    const valveWheel = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.025, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0xc42b2b, metalness: 0.6 })
    );
    valveWheel.rotation.y = Math.PI / 2;
    valveWheel.position.set(width / 2 - 0.14, 1.35, -2.2);

    // 스팀 분출 구름 메쉬 (평소엔 숨김)
    this.steamParticles = new THREE.Mesh(
      new THREE.SphereGeometry(1.35, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xd8e2e6, transparent: true, opacity: 0.0, depthWrite: false })
    );
    this.steamParticles.position.set(0, 1.4, -2.2);

    group.add(firePipe, steamPipe, valveWheel, this.steamParticles);

    // 상호작용 등록 ①: 난방 배관 스팀 밸브
    this._registerInteractable(valveWheel, {
      id: "passage_steam_valve",
      promptText: "[E] 난방 배관 스팀 밸브 열어 보기",
      onInteract: ({ notify }) => {
        if (this.state.steamActive) {
          notify("김이 아직 나오고 있다.");
          return;
        }
        this.state.steamActive = true;
        this.state.steamTimer = 12.0;
        if (this.steamParticles) this.steamParticles.material.opacity = 0.65;
        this._playSound("steam_burst");

        notify("배관에서 김이 새어 나와 바닥에 깔린다. 밸브 꼬리표에 「누설 · 6월 신고」라고 적혀 있다.");
      }
    });

    // 3) 통로 중앙 '양개형 철제 방화문(Double Fire Door)' + 소화기
    const doorMat = new THREE.MeshStandardMaterial({
      map: this.textures.fireDoorTex,
      roughness: 0.45,
      metalness: 0.7
    });

    const halfW = (width - 0.2) / 2;
    this.leftDoorPivot = new THREE.Group();
    this.leftDoorPivot.position.set(-width / 2 + 0.1, 0, 0);
    const leftDoorMesh = new THREE.Mesh(new THREE.BoxGeometry(halfW, 2.3, 0.08), doorMat);
    leftDoorMesh.position.set(halfW / 2, 1.15, 0);
    this.leftDoorPivot.add(leftDoorMesh);

    this.rightDoorPivot = new THREE.Group();
    this.rightDoorPivot.position.set(width / 2 - 0.1, 0, 0);
    const rightDoorMesh = new THREE.Mesh(new THREE.BoxGeometry(halfW, 2.3, 0.08), doorMat);
    rightDoorMesh.position.set(-halfW / 2, 1.15, 0);
    this.rightDoorPivot.add(rightDoorMesh);

    // 처음에는 양쪽으로 활짝 열려 벽에 붙어 있음
    this.leftDoorPivot.rotation.y = Math.PI * 0.45;
    this.rightDoorPivot.rotation.y = -Math.PI * 0.45;

    group.add(this.leftDoorPivot, this.rightDoorPivot);

    // 상호작용 등록 ②: 양개형 철제 방화문 (열고 닫는다 · 열어 두면 도어 클로저가 천천히 닫는다)
    const doorHandler = {
      id: "passage_fire_door",
      promptText: "[E] 연결복도 방화문 닫기",
      onInteract: ({ notify, blockMonsterPathFn }) => {
        if (this.state.fireDoorClosed) {
          this._setFireDoor(false);
          this.state.barricadeTimer = 25.0;
          notify("방화문을 밀어 열었다. 손을 놓으면 천천히 닫힌다.");
          if (blockMonsterPathFn) blockMonsterPathFn(false);
          return;
        }

        this._setFireDoor(true);
        notify("방화문이 무겁게 닫혔다.");
        if (blockMonsterPathFn) blockMonsterPathFn(true);
      }
    };
    this._registerInteractable(leftDoorMesh, doorHandler);
    this._registerInteractable(rightDoorMesh, doorHandler);

    // 4) 복도 한쪽 구석 '철제 청소도구함(Mop Locker)' & 치워 둔 책걸상
    const mopLocker = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 1.85, 0.65),
      new THREE.MeshStandardMaterial({ color: 0x3b4d43, roughness: 0.5, metalness: 0.6 })
    );
    mopLocker.position.set(-width / 2 + 0.5, 0.925, 3.8);
    group.add(mopLocker);

    this._registerInteractable(mopLocker, {
      id: "passage_mop_locker",
      promptText: "[E] 복도 청소도구함 살펴보기",
      onInteract: ({ notify }) => {
        this._playSound("door_heavy");
        notify("대걸레와 락스 통이 들어 있다. 문 안쪽 당번표는 10월 10일에서 끝난다.");
      }
    });

    // 5) 천장 형광등 3개 일렬 배치 (절전 소등)
    [-length * 0.32, 0, length * 0.32].forEach((zPos) => {
      const pLight = new THREE.PointLight(0xd8f0ff, 0.85, 9, 1.8);
      pLight.position.set(0, height - 0.25, zPos);
      group.add(pLight);
      this.ceilingLights.push(pLight);
    });

    this.scene.add(group);
    return group;
  }

  /* =========================================================
     3. 매 프레임 업데이트 (방화문 도어 클로저, 스팀, 절전 소등)
     ========================================================= */
  update(dt = 0.016, playerPos, notifyFn) {
    if (!this.passageGroup || !playerPos) return;

    // 1) 도어 클로저: 열어 둔 방화문은 시간이 지나고 사람이 비켜서면 저절로 닫힌다
    if (!this.state.fireDoorClosed && this.state.barricadeTimer > 0) {
      this.state.barricadeTimer -= dt;
      if (this.state.barricadeTimer <= 0) {
        if (playerPos.distanceTo(this.passageGroup.position) < 2.5) this.state.barricadeTimer = 2;
        else this._setFireDoor(true);
      }
    }

    // 2) 스팀 지속 시간 체크
    if (this.state.steamActive) {
      this.state.steamTimer -= dt;
      if (this.state.steamTimer <= 0) {
        this.state.steamActive = false;
        if (this.steamParticles) this.steamParticles.material.opacity = 0.0;
      }
    }

    // 3) 복도에 처음 들어설 때: 절전 시각이 되어 형광등이 차례로 꺼진다
    const dist = playerPos.distanceTo(this.passageGroup.position);
    if (!this.state.blackoutTriggered && dist < 5.5) {
      this.state.blackoutTriggered = true;
      this._triggerSequentialBlackout(notifyFn);
    }
  }

  _setFireDoor(closed) {
    this.state.fireDoorClosed = closed;
    if (this.leftDoorPivot) this.leftDoorPivot.rotation.y = closed ? 0 : Math.PI * 0.45;
    if (this.rightDoorPivot) this.rightDoorPivot.rotation.y = closed ? 0 : -Math.PI * 0.45;
    this._playSound(closed ? "door_slam" : "door_heavy");
  }

  _triggerSequentialBlackout(notifyFn) {
    if (notifyFn) {
      notifyFn("연결복도 형광등이 끝에서부터 하나씩 꺼진다. 벽 스위치에 「절전 타이머 18:00」이라고 적혀 있다.");
    }

    this.ceilingLights.forEach((light, idx) => {
      setTimeout(() => {
        this._playSound("bulb_pop");
        light.intensity = 0.05;
      }, (idx + 1) * 650);
    });

    // 4초 뒤 비상 전력으로 희미하게 하나만 다시 켜짐
    setTimeout(() => {
      if (this.ceilingLights[1]) this.ceilingLights[1].intensity = 0.45;
    }, 4200);
  }

  _registerInteractable(mesh, data) {
    mesh.userData.interactable = data;
    this.interactables.push({ mesh, ...data });
  }

  /* =========================================================
     4. Web Audio API 절차적 사운드 (철제 방화문 쾅, 스팀 파열음, 형광등 퍽)
     ========================================================= */
  _playSound(type) {
    const ctx = this._ensureAudio();
    const now = ctx.currentTime;

    if (type === "steam_burst") {
      // 고압 수증기 치이이이익- 화이트 노이즈
      const dur = 2.5;
      const bufSize = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * 0.35;

      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(2400, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + dur);

      src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
      src.start(now);
      return;
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain); gain.connect(ctx.destination);

    if (type === "door_slam") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(24, now + 0.45);
      gain.gain.setValueAtTime(0.5, now);
      gain.gain.exponentialRampToValueAtTime(0.005, now + 0.5);
      osc.start(now); osc.stop(now + 0.52);
    } else if (type === "bulb_pop") {
      osc.type = "square";
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(60, now + 0.08);
      gain.gain.setValueAtTime(0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.005, now + 0.09);
      osc.start(now); osc.stop(now + 0.1);
    } else {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(180, now);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.005, now + 0.25);
      osc.start(now); osc.stop(now + 0.26);
    }
  }
}

window.indoorPassagePatch = new IndoorCorridorPassagePatch();
export { IndoorCorridorPassagePatch };
