/**
 * [Module 6] 5대 구역(경비실 · 운동장 · 과학실 · 급식실 · 옥상) 확장 패치
 * (사용자 제공 코드 — 게임 연결은 game.js 의 "5대 구역 연결" 부분)
 */
import * as THREE from './vendor/three.module.js';
/**
 * ============================================================================
 * 〈서린고 : 잊혀진 시간〉 5대 구역(경비실·운동장·과학실·급식실·옥상) 확장 패치
 * - 기존 게임 코드와 중복 없이 E키 상호작용, 3D 프롭, 이벤트, 미션만 주입
 * ============================================================================
 */
class FiveZonesExpansionPatch {
  constructor() {
    this.scene = null;
    this.camera = null;
    this.audioCtx = null;

    // 5대 구역 전용 미션 진행 상태 (기존 열쇠/인벤토리와 자동 연동)
    this.missions = {
      guardPowerChecked: false,   // 경비실 정문 스위치 확인 여부
      rooftopGeneratorOn: false,  // 옥상 비상발전기 가동 여부
      // 이름은 옛 저장과 맞추려고 그대로 둔다. 뜻은 오른쪽 설명을 따른다
      rooftopSignalSent: false,   // 옥상에서 구조 문자를 보냈다
      scienceAcidCrafted: false,  // 과학실 실험대 서랍에서 옥상 발전기 구역 열쇠 · 인계 대장을 찾았다
      rooftopDoorMelted: false,   // 옥상 발전기 구역 철문을 열었다
      frozenKeyObtained: false,   // 급식실 냉동실 선반에서 얼어붙은 봉투를 꺼냈다
      frozenKeyMelted: false,     // 봉투를 녹여 식재료 검수표를 읽었다
      yardCapsuleDug: false       // 운동장 모래장에서 자물쇠가 든 과자 통을 파냈다
    };

    // 구역별 실시간 이벤트 상태
    this.events = {
      freezerLocked: false,
      freezerTimer: 30.0,
      yardFogActive: false,
      mannequinMesh: null,
      cctvnoiseCanvas: null,
      cctvNoiseCtx: null
    };

    this.interactables = []; // 기존 게임의 E키 Raycaster 배열에 추가할 오브젝트들
  }

  init({ scene, camera, audioCtx } = {}) {
    this.scene = scene || window.scene;
    this.camera = camera || window.camera;
    this.audioCtx = audioCtx || window.audioCtx;
    this.textures = this._createZoneTextures();
    console.log("[FiveZonesPatch] 운동장·경비실·옥상·과학실·급식실 모듈 로드 완료");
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
     1. 5대 구역 전용 절차적(Procedural) PBR 텍스처 생성기
     ========================================================= */
  _createZoneTextures() {
    const buildTex = (drawFn, rx = 4, ry = 4) => {
      const c = document.createElement("canvas");
      c.width = 512; c.height = 512;
      drawFn(c.getContext("2d"), 512);
      if (typeof THREE !== "undefined") {
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(rx, ry);
        return tex;
      }
      return null;
    };

    return {
      // ① 운동장 마사토(붉은 황토 + 잔디 잡초 + 흰색 트랙 라인 흔적)
      yardMasato: buildTex((ctx, s) => {
        ctx.fillStyle = "#6b4435"; ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 6500; i++) {
          ctx.fillStyle = i % 3 === 0 ? "#4d2f23" : (i % 2 === 0 ? "#855643" : "#3a4528");
          ctx.fillRect(Math.random() * s, Math.random() * s, 2.5, 2.5);
        }
        // 지워진 운동장 백회(하얀 라인) 흔적
        ctx.fillStyle = "rgba(220, 215, 205, 0.18)";
        ctx.fillRect(0, s * 0.48, s, 14);
      }, 14, 14),

      // ② 옥상 우레탄 방수 바닥 (벗겨진 녹색 방수페인트 + 회색 콘크리트 균열)
      rooftopUrethane: buildTex((ctx, s) => {
        ctx.fillStyle = "#355242"; ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 45; i++) {
          ctx.fillStyle = "rgba(75, 78, 76, 0.55)";
          ctx.beginPath();
          ctx.arc(Math.random() * s, Math.random() * s, 15 + Math.random() * 55, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = "#1f2421"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(40, 20); ctx.lineTo(260, 290); ctx.lineTo(480, 410); ctx.stroke();
      }, 6, 6),

      // ③ 과학실 내산성 검은 대리석 & 타일 바닥
      scienceLabTile: buildTex((ctx, s) => {
        ctx.fillStyle = "#1c2124"; ctx.fillRect(0, 0, s, s);
        ctx.strokeStyle = "#323b40"; ctx.lineWidth = 4;
        for (let i = 0; i <= 4; i++) {
          const p = (s / 4) * i;
          ctx.strokeRect(0, 0, p, p);
        }
        // 화학 약품 얼룩(초록/노란 산성 자국)
        ctx.fillStyle = "rgba(90, 170, 80, 0.22)";
        ctx.beginPath(); ctx.arc(180, 220, 48, 0, Math.PI * 2); ctx.fill();
      }, 6, 6),

      // ④ 급식실 주방 논슬립 타일 & 배수 트렌치 그레이팅
      kitchenTile: buildTex((ctx, s) => {
        ctx.fillStyle = "#7d8285"; ctx.fillRect(0, 0, s, s);
        const cell = s / 8;
        ctx.strokeStyle = "#3a3d3f"; ctx.lineWidth = 3;
        for (let y = 0; y < 8; y++) {
          for (let x = 0; x < 8; x++) {
            ctx.strokeRect(x * cell, y * cell, cell, cell);
          }
        }
        // 중앙 스테인리스 배수구 그레이팅 줄무늬
        ctx.fillStyle = "#2b2e30";
        ctx.fillRect(0, s * 0.45, s, 36);
      }, 6, 6)
    };
  }

  /* =========================================================
     2. 구역 ①: 경비실 (CCTV 모니터, 정문 개폐기)
     ========================================================= */
  buildGuardhouseProps(originPos) {
    if (!this.scene) return;
    const group = new THREE.Group();
    group.position.copy(originPos);

    // 1) 경비실 책상 & 4분할 CCTV 모니터
    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.78, 0.8),
      new THREE.MeshStandardMaterial({ color: 0x4a3b2c, roughness: 0.7 })
    );
    desk.position.set(0, 0.39, 0);

    // 실시간 캔버스 노이즈가 흐르는 CCTV 화면
    this.events.cctvNoiseCanvas = document.createElement("canvas");
    this.events.cctvNoiseCanvas.width = 256;
    this.events.cctvNoiseCanvas.height = 192;
    this.events.cctvNoiseCtx = this.events.cctvNoiseCanvas.getContext("2d");
    this._drawCCTVFrame(false);

    const cctvTex = new THREE.CanvasTexture(this.events.cctvNoiseCanvas);
    const cctvMonitor = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.52, 0.42),
      new THREE.MeshStandardMaterial({ map: cctvTex, emissive: 0x112218, roughness: 0.3 })
    );
    cctvMonitor.position.set(-0.35, 1.05, -0.1);

    // 2) 정문 전동 개폐기 컨트롤 박스
    const gateSwitch = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.45, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x2e3538, metalness: 0.6 })
    );
    gateSwitch.position.set(0.85, 1.35, -0.35);

    group.add(desk, cctvMonitor, gateSwitch);
    this.scene.add(group);

    // 상호작용 등록: CCTV 모니터
    this._registerInteractable(cctvMonitor, {
      id: "guard_cctv",
      promptText: "[E] 경비실 CCTV 녹화 목록 보기",
      onInteract: ({ notify }) => {
        this._drawCCTVFrame(false);
        cctvTex.needsUpdate = true;
        this._playSound("static");
        notify("현관 CCTV 녹화 목록. 10월 12일 23:10~23:50 구간만 비어 있다. 지운 계정은 「관리자」다.");
      }
    });

    // 상호작용 등록: 정문 개폐 스위치 (미션 연계)
    this._registerInteractable(gateSwitch, {
      id: "guard_gate_switch",
      promptText: "[E] 정문 전동 철문 개폐기 작동",
      onInteract: ({ notify, triggerFinalGateOpen }) => {
        this.missions.guardPowerChecked = true;
        if (!this.missions.rooftopGeneratorOn) {
          this._playSound("error");
          notify("모터가 대답하지 않는다. 조작함 안쪽에 「정전 시 옥상 발전기에서 공급」이라고 적혀 있다.");
        } else {
          this._playSound("power_up");
          notify("개폐기에 전원이 들어왔다. 모터가 낮게 돌기 시작한다.");
          if (triggerFinalGateOpen) triggerFinalGateOpen();
        }
      }
    });

    return group;
  }

  _drawCCTVFrame(showMonsterFace = false) {
    const ctx = this.events.cctvNoiseCtx;
    if (!ctx) return;
    ctx.fillStyle = "#0a140e";
    ctx.fillRect(0, 0, 256, 192);

    // 4분할 격자선
    ctx.strokeStyle = "#4aff88";
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, 128, 96);
    ctx.strokeRect(128, 0, 128, 96);
    ctx.strokeRect(0, 96, 128, 96);
    ctx.strokeRect(128, 96, 128, 96);

    ctx.fillStyle = "#7cffaa";
    ctx.font = "11px monospace";
    ctx.fillText("CAM1: 1F 복도", 8, 16);
    ctx.fillText("CAM2: 급식실", 136, 16);
    ctx.fillText("CAM3: 경비실 밖", 8, 112);
    ctx.fillText("CAM4: 옥상 입구", 136, 112);

    if (showMonsterFace) {
      ctx.fillStyle = "#ff2222";
      ctx.beginPath(); ctx.arc(64, 150, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#000";
      ctx.fillRect(50, 142, 8, 8); ctx.fillRect(70, 142, 8, 8);
    }
  }

  /* =========================================================
     3. 구역 ②: 야외 운동장 (조회대 마이크, 모래장)
     ========================================================= */
  buildSchoolYardProps(originPos) {
    if (!this.scene) return;
    const group = new THREE.Group();
    group.position.copy(originPos);

    // 1) 조회대 콘크리트 단상 & 앰프 마이크
    const podium = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.75, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x666866, roughness: 0.85 })
    );
    podium.position.set(0, 0.375, 0);

    const micStand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.03, 1.25, 8),
      new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.8 })
    );
    micStand.position.set(0, 1.35, -0.7);

    // 2) 씨름장/모래장
    const sandPit = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 2.4, 0.12, 16),
      new THREE.MeshStandardMaterial({ color: 0x8a6d4b, roughness: 0.95 })
    );
    sandPit.position.set(8.5, 0.06, 5.0);

    group.add(podium, micStand, sandPit);
    this.scene.add(group);

    // 상호작용: 조회대 마이크
    this._registerInteractable(micStand, {
      id: "yard_mic",
      promptText: "[E] 조회대 마이크 켜 보기",
      onInteract: ({ notify }) => {
        this._playSound("mic_howl");
        notify("삐 소리가 짧게 울린다. 받침대에 종이가 붙어 있다. 「10.13 긴급 조회. 교감 선생님 말씀. 질문은 받지 않음」");
      }
    });

    // 상호작용: 모래장 (며칠 전 누가 묻은 과자 통)
    this._registerInteractable(sandPit, {
      id: "yard_sandpit_capsule",
      promptText: "[E] 운동장 모래장 파 보기",
      onInteract: ({ notify, giveKeyPiece }) => {
        if (this.missions.yardCapsuleDug) {
          notify("더 나올 것은 없다. 파낸 모래만 젖어 있다.");
          return;
        }
        this.missions.yardCapsuleDug = true;
        this._playSound("dig");
        notify("얕게 묻은 과자 통이 나왔다. 10월 14일자 서린일보로 싼 자물쇠에 매직으로 「B1 비상구」라고 적혀 있다.");
        if (giveKeyPiece) giveKeyPiece();
      }
    });

    return group;
  }

  /* =========================================================
     4. 구역 ③: 과학실 (인체 골격 모형, 실험대 서랍)
     ========================================================= */
  buildScienceLabProps(originPos) {
    if (!this.scene) return;
    const group = new THREE.Group();
    group.position.copy(originPos);

    // 1) 검은 대리석 상판 실험대
    const labTable = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.85, 1.1),
      new THREE.MeshStandardMaterial({ color: 0x1a1e21, roughness: 0.3 })
    );
    labTable.position.set(0, 0.425, 0);

    // 2) 시약 플라스크
    const flask = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 0.32, 12),
      new THREE.MeshStandardMaterial({ color: 0x44ff77, transparent: true, opacity: 0.8, roughness: 0.1 })
    );
    flask.position.set(0.3, 1.0, 0);

    // 3) 인체 골격 모형 (제자리에 서 있다)
    const skeletonGroup = new THREE.Group();
    skeletonGroup.position.set(-2.5, 0, -2.0);
    const skull = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xd8d2c5, roughness: 0.6 })
    );
    skull.position.set(0, 1.58, 0);
    const spine = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.06, 1.4, 8),
      new THREE.MeshStandardMaterial({ color: 0xd0cabd })
    );
    spine.position.set(0, 0.8, 0);
    skeletonGroup.add(skull, spine);
    this.events.mannequinMesh = skeletonGroup;

    group.add(labTable, flask, skeletonGroup);
    this.scene.add(group);

    // 상호작용: 실험대 서랍 (옥상 발전기 구역 열쇠 · 인계 대장)
    this._registerInteractable(flask, {
      id: "science_acid_craft",
      promptText: "[E] 과학실 실험대 서랍 열어 보기",
      onInteract: ({ notify }) => {
        if (this.missions.scienceAcidCrafted) {
          notify("열쇠는 챙겼다. 인계 대장의 반납 칸은 비어 있다.");
          return;
        }
        this.missions.scienceAcidCrafted = true;
        this._playSound("dig");
        notify("서랍에 열쇠와 인계 대장이 있다. 「옥상 발전기 구역 · 10월 9일 대여 · 최동혁 · 안전 점검」. 반납 칸은 비어 있다.");
      }
    });

    return group;
  }

  /* =========================================================
     5. 구역 ④: 급식실 (국솥, 냉동실 선반의 봉투, 화구)
     ========================================================= */
  buildCafeteriaProps(originPos) {
    if (!this.scene) return;
    const group = new THREE.Group();
    group.position.copy(originPos);

    const stainlessMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 0.82, roughness: 0.28 });

    // 1) 대형 조리용 국솥 (Vat)
    const cookingVat = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.58, 1.05, 16), stainlessMat);
    cookingVat.position.set(-1.8, 0.525, -1.2);

    // 2) 조리실 가스 화구
    const gasStove = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 0.9), stainlessMat);
    gasStove.position.set(0.5, 0.425, -1.5);

    // 3) 냉동실 선반의 얼어붙은 봉투
    const freezerItem = new THREE.Mesh(
      new THREE.BoxGeometry(0.35, 0.25, 0.35),
      new THREE.MeshStandardMaterial({ color: 0x88ccff, transparent: true, opacity: 0.78, roughness: 0.1 })
    );
    freezerItem.position.set(3.2, 0.9, -2.0);

    // 4) 냉동실 안쪽 개방 레버
    const emergencyLever = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.38, 0.12),
      new THREE.MeshStandardMaterial({ color: 0xd92b2b })
    );
    emergencyLever.position.set(3.8, 1.35, -2.4);

    group.add(cookingVat, gasStove, freezerItem, emergencyLever);
    this.scene.add(group);

    // 상호작용 1: 대형 국솥
    this._registerInteractable(cookingVat, {
      id: "cafeteria_vat",
      promptText: "[E] 대형 조리용 국솥 살펴보기",
      onInteract: ({ notify }) => {
        this._playSound("metal_clang");
        notify("뚜껑을 들어 보니 종이컵 일곱 개가 포개져 있다. 10월 12일은 급식이 없는 날이었다.");
      }
    });

    // 상호작용 2: 냉동실 선반의 얼어붙은 봉투
    this._registerInteractable(freezerItem, {
      id: "cafeteria_frozen_key",
      promptText: "[E] 냉동실 선반의 얼어붙은 봉투 떼어 내기",
      onInteract: ({ notify }) => {
        if (this.missions.frozenKeyObtained) return;
        this.missions.frozenKeyObtained = true;
        freezerItem.visible = false;

        this._playSound("dig");
        notify("성에에 붙은 비닐 봉투를 떼어 냈다. 안의 종이가 얼어서 펴지지 않는다.");
      }
    });

    // 상호작용 3: 냉동실 안쪽 개방 레버 (갇히는 일은 없다)
    this._registerInteractable(emergencyLever, {
      id: "cafeteria_freezer_lever",
      promptText: "[E] 냉동실 안쪽 개방 레버 당겨 보기",
      onInteract: ({ notify }) => {
        this._playSound("metal_clang");
        notify("딸깍. 안에서도 문이 열린다. 스티커에 「안쪽 개방 장치 · 2008년 3월 설치 · 신청 최동혁」이라고 적혀 있다.");
      }
    });

    // 상호작용 4: 조리실 가스 화구 (봉투를 녹여 검수표를 읽는다)
    this._registerInteractable(gasStove, {
      id: "cafeteria_gas_stove",
      promptText: "[E] 조리실 화구 켜 보기",
      onInteract: ({ notify }) => {
        if (!this.missions.frozenKeyObtained) {
          notify("가스가 남아 있어 불이 붙는다. 언 것을 녹일 만하다.");
          return;
        }
        if (this.missions.frozenKeyMelted) {
          notify("검수표는 이미 읽었다. 화구 옆에 물이 조금 고여 있다.");
          return;
        }
        this.missions.frozenKeyMelted = true;
        this._playSound("bubble");
        notify("성에가 녹고 종이가 펴진다. 「식재료 검수표 · 10.13 05:50 도착 · 후문 앞 재단 승합차 정차로 하차 10분 지연」");
      }
    });

    return group;
  }

  /* =========================================================
     6. 구역 ⑤: 옥상 (발전기 구역 철문, 비상발전기, 휴대폰 신호)
     ========================================================= */
  buildRooftopProps(originPos) {
    if (!this.scene) return;
    const group = new THREE.Group();
    group.position.copy(originPos);

    // 1) 옥상 발전기 구역 철문 (과학실 실험대 서랍의 열쇠 필요)
    const rooftopDoor = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 2.1, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x4d3328, roughness: 0.85, metalness: 0.5 })
    );
    rooftopDoor.position.set(-3.0, 1.05, 0);

    // 2) 디젤 비상 발전기
    const generator = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 1.1, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x3b4d3b, roughness: 0.6, metalness: 0.5 })
    );
    generator.position.set(1.5, 0.55, -1.8);

    // 3) 옥상 통신 안테나 (유일하게 휴대폰 전파가 잡히는 지점)
    const antenna = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.12, 3.2, 8),
      new THREE.MeshStandardMaterial({ color: 0x888888, metalness: 0.8 })
    );
    antenna.position.set(3.5, 1.6, 1.5);

    group.add(rooftopDoor, generator, antenna);
    this.scene.add(group);

    // 상호작용 1: 옥상 발전기 구역 철문
    this._registerInteractable(rooftopDoor, {
      id: "rooftop_rusted_door",
      promptText: "[E] 옥상 발전기 구역 철문 열어 보기",
      onInteract: ({ notify }) => {
        if (!this.missions.scienceAcidCrafted) {
          this._playSound("error");
          notify("새 자물쇠가 걸려 있다. 꼬리표에 「열쇠: 과학부」라고 적혀 있다.");
          return;
        }
        if (!this.missions.rooftopDoorMelted) {
          this.missions.rooftopDoorMelted = true;
          rooftopDoor.rotation.y = Math.PI * 0.55;
          this._playSound("metal_clang");
          notify("실험대 서랍의 열쇠가 맞는다. 철문이 뻑뻑하게 열린다.");
        }
      }
    });

    // 상호작용 2: 옥상 비상발전기 (경비실 정문 개폐기에 전원 공급)
    this._registerInteractable(generator, {
      id: "rooftop_generator",
      promptText: "[E] 옥상 비상발전기 켜기",
      onInteract: ({ notify }) => {
        if (this.missions.rooftopGeneratorOn) {
          notify("발전기가 돌고 있다. 제어반에 「정문 개폐기」 등이 들어와 있다.");
          return;
        }
        this.missions.rooftopGeneratorOn = true;
        this._playSound("power_up");
        notify("발전기가 돈다. 「정문 개폐기」 등이 켜졌다. 옆 칸 「비상등 · 배수 펌프」에는 준공 도장만 있고 전선이 없다.");
      }
    });

    // 상호작용 3: 옥상 안테나 옆 (신호가 잡히는 자리에서 구조 문자)
    this._registerInteractable(antenna, {
      id: "rooftop_antenna_signal",
      promptText: "[E] 옥상 안테나 옆에서 휴대폰 신호 잡기",
      onInteract: ({ notify }) => {
        if (this.missions.rooftopSignalSent) {
          notify("구조 문자는 이미 보냈다.");
          return;
        }
        this.missions.rooftopSignalSent = true;
        // 기존 휴대폰 UI의 '신호 없음 ✕' 텍스트를 '📶 미약한 신호 (1칸)'으로 실시간 패치!
        document.querySelectorAll("b").forEach((b) => {
          if (b.textContent.includes("신호 없음")) b.textContent = "📶 미약한 신호 연결됨";
        });
        this._playSound("power_up");
        notify("신호가 한 칸 잡혔다. 서린고 안에 사람이 있다고 구조 문자를 보냈다.");
      }
    });

    return group;
  }

  /* =========================================================
     7. 매 프레임 업데이트 (게임이 부르는 자리. 갇힘 · 움직이는 모형은 없앴다)
     ========================================================= */
  update() {}

  _registerInteractable(mesh, data) {
    mesh.userData.interactable = data;
    this.interactables.push({ mesh, ...data });
  }

  _addPlayerFear(amount) {
    if (window.schoolPatchAddon) {
      window.schoolPatchAddon.addFear(amount);
    } else if (window.player && typeof window.player.fear === "number") {
      window.player.fear = Math.min(100, window.player.fear + amount);
    }
  }

  _playSound(type) {
    const ctx = this._ensureAudio();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === "power_up") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(440, now + 0.35);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.005, now + 0.4);
      osc.start(now); osc.stop(now + 0.42);
    } else if (type === "error") {
      osc.type = "square";
      osc.frequency.setValueAtTime(150, now);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.005, now + 0.25);
      osc.start(now); osc.stop(now + 0.26);
    } else if (type === "mic_howl") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(1550, now);
      osc.frequency.linearRampToValueAtTime(2400, now + 1.1);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.005, now + 1.2);
      osc.start(now); osc.stop(now + 1.25);
    } else {
      osc.frequency.setValueAtTime(320, now);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.005, now + 0.2);
      osc.start(now); osc.stop(now + 0.22);
    }
  }
}

window.fiveZonesPatch = new FiveZonesExpansionPatch();
export { FiveZonesExpansionPatch };
