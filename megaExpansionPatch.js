// 사용자 제공 「메가 익스팬션 & 엔진 최적화」 패치 — 클래스 원문 그대로 (모듈로 감싸기만 함). 게임 연결: game.js §17
import * as THREE from './vendor/three.module.js';
import { vegCarrier } from './vegModels.js?v=580';
/**
 * ============================================================================
 * 〈서린고 : 잊혀진 시간〉 캠퍼스 확장 구역 · 성능 안정화 · 서약서를 쓴 학생들의 명찰과 증언 테이프
 * - 1) 청크 컬링(Zone Frustum/Distance Culling)
 * - 2) 캠퍼스 확장 구역(대강당, 중앙 중정, 지하 방공호) 생성기
 * - 3) 명찰 12개(10월 13일 서약서를 쓴 학생들이 뒷면에 적어 둔 한 줄) · 증언 테이프 6개 · J 키 기록
 * ============================================================================
 */
class MegaSchoolExpansionAndOptimizer {
  constructor() {
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.audioCtx = null;

    // 1. 성능 안정화(Optimization) 레지스트리
    this.optimConfig = {
      cullDistance: 34.0,       // 34m 밖의 방 내부 프롭은 렌더링 자동 일시 중지
      floorHeightTolerance: 2.6, // 다른 층의 세부 가구는 즉시 컬링
      maxActivePointLights: 4,  // 동시에 켜질 수 있는 최대 PointLight 개수 (스터터링 방지)
      cullCheckInterval: 0.25,  // 0.25초마다 청크 가시성 갱신 (CPU 연산 절약)
      cullTimer: 0
    };
    this.registeredChunks = []; // { id, group, centerPos, radius, floorY }
    this.managedLights = [];    // { light, baseIntensity, worldPos }
    this.sharedCache = { geometries: new Map(), materials: new Map(), textures: new Map() };

    // 2. 찾아낸 명찰 · 증언 테이프
    this.storyState = {
      nametags: new Set(),  // 찾은 명찰 (12)
      tapes: new Set(),     // 들은 테이프 (6)
      totalNametags: 12,
      totalTapes: 6
    };

    // 명찰: 10월 13일 조회 뒤 서약서를 쓴 열두 명. 뒷면 볼펜 글씨 = 그날 밤 · 이튿날 아침 선생님들이 한 일 (때 순서대로)
    // 테이프: 저마다의 변명과 진술. 그 말을 깨는 문서는 다른 방에 있다
    this.LORE_DB = {
      nametags: [
        { id: "tag_11", name: "2-3 오채원", time: "22:45", desc: "의자를 다 접고 대강당을 나왔다. 경비 아저씨가 본관 환기구에 귀를 대고 있다가 교무실 쪽으로 뛰어갔다." },
        { id: "tag_10", name: "1-1 신동혁", time: "22:47", desc: "체육관 관람석 불이 한꺼번에 꺼졌다. 강태식 선생님이 “너희는 못 들은 걸로 해라”라고 했다. 무슨 소리였는지는 말해 주지 않았다." },
        { id: "tag_01", name: "2-3 김서윤", time: "22:50", desc: "현관에서 교무부장 선생님이 방송부 선배들을 집으로 보냈다. 하늘 선배만 없었다. 한 선배가 자꾸 뒤를 돌아봤다." },
        { id: "tag_03", name: "1-4 최예은", time: "23:00", desc: "매점 옆 공중전화에 교무부장 선생님이 있었다. “네, 아침까지만” 하고 끊었다. 나를 보더니 기숙사로 가라고 했다." },
        { id: "tag_06", name: "3-1 정민재", time: "23:20", desc: "본관만 불이 나갔다. 과학부장 선생님이 계단에 서서 “세 번이나 올렸는데” 하고 혼잣말을 했다." },
        { id: "tag_04", name: "3-2 한도윤", time: "23:40", desc: "운동장 스피커가 지직거리다 뚝 끊겼다. 조금 뒤 지하 환기구에서 하늘이 목소리가 들렸다. 사감 선생님이 창문을 닫으라고 했다." },
        { id: "tag_08", name: "2-4 윤성현", time: "01:00", desc: "본관은 깜깜한데 교무회의실 창에만 손전등 불빛이 모여 있었다. 선생님들 차는 한 대도 안 나갔다." },
        { id: "tag_05", name: "2-2 이나래", time: "05:50", desc: "새벽 운동을 나왔다가 봤다. 교무부장 선생님이 장화를 신고 본관 지하로 내려갔다. 비도 안 오는 날이었다." },
        { id: "tag_02", name: "2-1 박지호", time: "05:55", desc: "보건실 앞 복도가 젖어 있었다. 보건 선생님이 담요 두 장을 안고 뛰어갔다. 운동화에서 물이 났다." },
        { id: "tag_09", name: "3-3 조예린", time: "06:02", desc: "재단 승합차가 후문으로 나갔다. 운전은 교무부장 선생님이 했다. 뒷유리는 안에서 신문지로 가려 놓았다." },
        { id: "tag_07", name: "1-2 강하은", time: "06:20", desc: "구급차가 정문까지 왔다가 그냥 돌아갔다. 교감 선생님이 “애들 장난 전화입니다” 하고 종이에 서명했다." },
        { id: "tag_12", name: "3-4 배준서", time: "07:30", desc: "출석부를 가지러 갔다. 교감 선생님이 3-2 출석부 한 칸을 볼펜으로 채우고 있었다. 조회도 하기 전이었다." }
      ],
      tapes: [
        { id: "tape_01", title: "증언 테이프 1 — 행정실 직원", who: "📼 행정실 직원", transcript: "월요일 아침에 출근했더니 제 책상에 서약서 열두 장이 올라와 있었어요. 학생 이름은 벌써 찍혀 있었고요. 교감 선생님이 서명만 받아 오라고 했어요. 무슨 일이냐고 물으니까, 조회 때 휴교를 알릴 거라고만 했어요. 저는 심부름만 했어요. 정말 그것뿐이에요." },
        { id: "tape_02", title: "증언 테이프 2 — 당직 경비 박종철", who: "🔦 당직 경비원 · 박종철 아저씨", transcript: "밤 열 시 사십오 분이었어유. 환기구에서 뭐 두드리는 소리가 나길래 교무실에 가서 지하 열쇠를 달라 혔지유. 교무부장님이 애들은 다 보냈다, 배관 소리다, 그러데유. 열한 시 오 분에는 무전으로 지하는 돌지 말라 혔고. 그래서 안 돌았어유. 열쇠는 나한티 없었어유." },
        { id: "tape_03", title: "증언 테이프 3 — 과학부장 최동혁", who: "📼 과학부장 · 최동혁 선생님", transcript: "정전은 열한 시 이십 분입니다. 본관 부하가 넘쳤어요. 예비 퓨즈 하나로는 안 됐습니다. 저는 분전반만 봤습니다. 지하에 누가 있는지는 들은 바 없습니다. 안전 요청은 규정대로 올렸고, 결재는 제 소관이 아닙니다. 이제 됐습니까." },
        { id: "tape_04", title: "증언 테이프 4 — 3-2 담임 정은수", who: "📼 3학년 2반 담임 · 정은수 선생님", transcript: "하늘이 담임입니다. 월요일 아침에 출석부를 폈더니 하늘이 칸에 벌써 결석이라고 적혀 있었어요. 제 글씨가 아니었습니다. 고쳐 달라고 했더니 교감 선생님이 서류대로 하라고 하셨어요. 저는 서명하지 않았습니다. 화요일에 전출 통보를 받았어요." },
        { id: "tape_05", title: "증언 테이프 5 — 교장 한경수", who: "📼 제9대 교장 · 한경수", transcript: "학교 입장은 하나일세. 학생은 연습을 마치고 귀가하던 중에 연락이 끊겼네. 교내에는 이상이 없었어. 지하 열쇠는 당직 경비가 관리하는 걸세. 내가 보고를 받은 건 아침 일곱 시 반이야. 그 전에는 전화 한 통 받은 적이 없네." },
        { id: "tape_06", title: "증언 테이프 6 — 박민아의 취재 녹음", who: "📱 박민아 (취재 녹음)", transcript: "박민아, 취재 녹음. 토요일 밤이다. 발표문에는 귀가 중이라고 되어 있다. 그런데 정문 경비 일지에는 하늘 언니가 나간 기록이 없다. 방송실 장비실에 예약 타이머가 있다고 들었다. 확인하고 나온다. 오래 걸리면 다은 언니한테 전화할 것." }
      ]
    };

    this.interactables = [];
  }

  /* =========================================================
     1. 초기화 및 기존 렌더러/씬 성능 최적화 패치 적용
     ========================================================= */
  init({ scene, camera, renderer, audioCtx } = {}) {
    this.scene = scene || window.scene;
    this.camera = camera || window.camera;
    this.renderer = renderer || window.renderer;
    this.audioCtx = audioCtx || window.audioCtx;

    this._applyRendererPerformanceTuning();
    this._scanAndPoolExistingLights();
    this._injectMegaUI();
    this._bindMegaHotkeys();

    console.log("[MegaExpansion] ready");
  }

  // WebGL 렌더러 해상도 및 섀도우맵 최적화로 저사양/고해상도 모니터 프레임 드랍 방지
  _applyRendererPerformanceTuning() {
    if (!this.renderer) return;
    // 픽셀 비율을 최대 1.5로 제한해 4K/레티나 화면에서 프레임이 반토막 나는 현상 방지
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    if (this.renderer.shadowMap) {
      this.renderer.shadowMap.autoUpdate = false;
      this.renderer.shadowMap.needsUpdate = true;
    }
  }

  // 씬 내의 모든 PointLight를 수집하여 플레이어 주변 4개만 켜지도록 풀링(Pooling) 등록
  _scanAndPoolExistingLights() {
    if (!this.scene) return;
    this.managedLights = [];
    this.scene.traverse((obj) => {
      if (obj.isPointLight && obj.name !== "player_flashlight") {
        const wp = new THREE.Vector3();
        obj.getWorldPosition(wp);
        this.managedLights.push({
          light: obj,
          baseIntensity: obj.intensity || 0.8,
          worldPos: wp
        });
      }
      // 불필요한 연산을 줄이기 위해 정적 메쉬의 matrixAutoUpdate 비활성화 지원
      if (obj.isMesh && obj.userData.isStaticWall) {
        obj.updateMatrix();
        obj.matrixAutoUpdate = false;
      }
    });
  }

  // 대규모 구역(방/층/별관)을 청크 컬링 대상에 등록하는 헬퍼
  registerRoomChunk(id, group, centerPos, radius = 12.0, floorY = 0) {
    this.registeredChunks.push({ id, group, centerPos: centerPos.clone(), radius, floorY });
  }

  /* =========================================================
     2. 학교 공간 대규모 스케일 확장 빌더 (대강당/체육관, 중앙 중정, 지하 보존서고)
     * - 기존 본관/별관을 잇는 광활한 대형 아레나 구역 3곳 추가!
     ========================================================= */
  buildExpandedCampusMegaZones(originOffset = new THREE.Vector3(0, 0, 0)) {
    if (!this.scene) return;

    // ① [대강당 겸 실내체육관 (Grand Gymnasium)] — 폭 18m × 길이 26m × 층고 7.5m 초대형 공간!
    const gymCenter = new THREE.Vector3(originOffset.x - 28, originOffset.y, originOffset.z - 18);
    const gymGroup = this._createGrandGymnasium(gymCenter);
    this.registerRoomChunk("mega_gymnasium", gymGroup, gymCenter, 22.0, originOffset.y);

    // ② [본관-별관 야외 중앙 중정 (Central Courtyard)] — 폭 16m × 길이 16m 고목나무와 석상 정원
    const courtCenter = new THREE.Vector3(originOffset.x, originOffset.y, originOffset.z - 22);
    const courtGroup = this._createCentralCourtyard(courtCenter);
    this.registerRoomChunk("mega_courtyard", courtGroup, courtCenter, 18.0, originOffset.y);

    // ③ [지하 심층 보존서고 & 방공호 통로 (Underground Bunker Archive)] — 폭 12m × 길이 20m
    const bunkerCenter = new THREE.Vector3(originOffset.x + 18, originOffset.y - 4.0, originOffset.z - 12);
    const bunkerGroup = this._createUndergroundBunker(bunkerCenter);
    this.registerRoomChunk("mega_bunker", bunkerGroup, bunkerCenter, 18.0, originOffset.y - 4.0);
  }

  _createGrandGymnasium(centerPos) {
    const g = new THREE.Group();
    g.position.copy(centerPos);
    const W = 18.0, D = 26.0, H = 7.2;

    // 우레탄 코트 마루 바닥 (농구 코트 라인 포함)
    const courtCanvas = document.createElement("canvas");
    courtCanvas.width = 512; courtCanvas.height = 512;
    const ctx = courtCanvas.getContext("2d");
    ctx.fillStyle = "#5c3c24"; ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = "rgba(235, 230, 215, 0.55)"; ctx.lineWidth = 6;
    for (let k = 0; k < 16; k++) { ctx.fillStyle = k % 2 ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.03)"; ctx.fillRect(0, k * 32, 512, 32); }   // 대강당 원목 마루 (코트 라인 제거)

    const floorMat = new THREE.MeshStandardMaterial({
      map: Object.assign(new THREE.CanvasTexture(courtCanvas), { colorSpace: THREE.SRGBColorSpace }),
      roughness: 0.35
    });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.25, D), floorMat);
    floor.position.y = -0.105;
    g.add(floor);

    // 정면 단상 무대 (Stage) & 붉은 벨벳 커튼 (뒤에 숨기 가능)
    const stage = new THREE.Mesh(
      new THREE.BoxGeometry(W - 2.0, 1.1, 4.5),
      new THREE.MeshStandardMaterial({ color: 0x332218, roughness: 0.7 })
    );
    stage.position.set(0, 0.55, -D / 2 + 2.5);

    const velvetCurtain = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 4.8, 0.25),
      new THREE.MeshStandardMaterial({ color: 0x5e1218, roughness: 0.9 })
    );
    velvetCurtain.position.set(-W / 2 + 2.5, 3.5, -D / 2 + 4.6);

    const podium = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 1.25, 0.65),
      new THREE.MeshStandardMaterial({ color: 0x4a2c1a })
    );
    podium.position.set(0, 1.72, -D / 2 + 3.8);

    g.add(stage, velvetCurtain, podium);

    // 리허설 녹음 테이프가 걸린 음향 콘솔 (동작은 game.js 가 연결한다)
    podium.userData.interactable = {
      id: "gym_stage_podium",
      promptText: "[E] 대강당 단상 음향 콘솔 — 끊긴 리허설 테이프 잇기",
      onInteract: () => {}
    };
    this.interactables.push({ mesh: podium, ...podium.userData.interactable });

    // 대강당 수집품 스폰 (학생 명찰 #11 & 카세트테이프 #4)
    this.spawnCollectibleItem(g, new THREE.Vector3(-W / 2 + 2.2, 1.15, -D / 2 + 3.2), "nametag", "tag_11");
    this.spawnCollectibleItem(g, new THREE.Vector3(W / 2 - 2.2, 0.2, 4.0), "tape", "tape_04");

    this.scene.add(g);
    return g;
  }

  _createCentralCourtyard(centerPos) {
    const g = new THREE.Group();
    g.position.copy(centerPos);

    // 중정 리모델링 (참고 평면도 · 16.0 × 16.0m · 오픈 타입): 보도블록 + 화강석 십자 산책로 (동서남북 4방향 출입) · 중앙 원형 화단 (지름 5m · 조경수) + 원형 벤치 · 네 모서리 퍼걸러 (3 × 3m) 휴게 공간 + 석재 화단 · 가로등 4 · 창립자 흉상 (남측)
    const paveCv = document.createElement("canvas"); paveCv.width = 256; paveCv.height = 256; const pc = paveCv.getContext("2d");
    pc.fillStyle = "#a8826a"; pc.fillRect(0, 0, 256, 256); pc.strokeStyle = "#7a5a48"; pc.lineWidth = 3;
    for (let r = 0; r < 16; r++) { pc.beginPath(); pc.moveTo(0, r * 16); pc.lineTo(256, r * 16); pc.stroke(); for (let c = 0; c < 8; c++) { const x = c * 32 + (r % 2) * 16; pc.beginPath(); pc.moveTo(x, r * 16); pc.lineTo(x, r * 16 + 16); pc.stroke(); } }
    const paveTex = new THREE.CanvasTexture(paveCv); paveTex.wrapS = paveTex.wrapT = THREE.RepeatWrapping; paveTex.repeat.set(5, 5); paveTex.colorSpace = THREE.SRGBColorSpace;
    const ground = new THREE.Mesh(new THREE.BoxGeometry(16, 0.2, 16), new THREE.MeshStandardMaterial({ map: paveTex, roughness: 0.85 })); ground.position.y = -0.075;
    const graniteM = new THREE.MeshStandardMaterial({ color: 0xb8b2a8, roughness: 0.6 }), stoneM2 = new THREE.MeshStandardMaterial({ color: 0x9a968e, roughness: 0.8 });
    const soilM = new THREE.MeshStandardMaterial({ color: 0x4a3424, roughness: 1 }), leafM2 = new THREE.MeshStandardMaterial({ color: 0x3a7a3a, roughness: 0.85 }), flowerM = new THREE.MeshStandardMaterial({ color: 0xe86a9a, roughness: 0.8 });
    const woodP = new THREE.MeshStandardMaterial({ color: 0x7a5232, roughness: 0.75 }), ironM = new THREE.MeshStandardMaterial({ color: 0x1a1c1e, roughness: 0.5, metalness: 0.6 });
    // 조경수 · 관목 · 덩굴: 다면체 덩어리 → 실물 모델(veg09 — 느티 · 회양목 · 철쭉) 인스턴스. 자리 그대로 · 색은 예전 재질 색
    const vegE = [], vegAt = (k, x, y, z, ry, s, col, sy = s) => vegE.push({ k, m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, sy, s)), c: col.clone() });
    g.add(ground);
    [[0, 0, 3.2, 16], [0, 0, 16, 3.2]].forEach(([x, z, w, d]) => { const p = new THREE.Mesh(new THREE.BoxGeometry(w, .03, d), graniteM); p.position.set(x, .04, z); g.add(p); });   // 십자 화강석 산책로
    // 중앙 원형 화단 (지름 5m · 높이 0.6m) + 조경수 + 꽃 + 원형 벤치 4
    { const rim = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, .6, 32), stoneM2); rim.position.y = .3; const soil = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, .05, 32), soilM); soil.position.y = .61; g.add(rim, soil);
      vegAt('zelkova', 0, .61, 0, .4, .8, leafM2.color);   // 예전 줄기 + 수관 덩어리 4 (꼭대기 6m)
      for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; vegAt('shrub_azalea', Math.cos(a) * 1.9, .6, Math.sin(a) * 1.9, a * 2.3, .3, (k % 2 ? flowerM : leafM2).color); }   // 꽃 · 잎 포기 14
      [Math.PI / 4, 3 * Math.PI / 4, 5 * Math.PI / 4, 7 * Math.PI / 4].forEach(a => { const b = new THREE.Group(); b.position.set(Math.cos(a) * 3.0, 0, Math.sin(a) * 3.0); b.rotation.y = -a + Math.PI / 2; g.add(b);
        const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, .06, .5), woodP); seat.position.y = .45; const back = new THREE.Mesh(new THREE.BoxGeometry(1.8, .4, .06), woodP); back.position.set(0, .72, .24); b.add(seat, back); [-.8, .8].forEach(d => { const l = new THREE.Mesh(new THREE.BoxGeometry(.06, .44, .45), ironM); l.position.set(d, .22, 0); b.add(l); }); }); }
    // 네 모서리 퍼걸러 (3 × 3 × 2.5m) + 벤치 + L자 석재 화단
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { const px = sx * 5.2, pz = sz * 5.2;
      [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]].forEach(([a, b]) => { const p = new THREE.Mesh(new THREE.BoxGeometry(.16, 2.5, .16), woodP); p.position.set(px + a, 1.25, pz + b); g.add(p); });
      for (let k = 0; k < 7; k++) { const r = new THREE.Mesh(new THREE.BoxGeometry(3.2, .1, .08), woodP); r.position.set(px, 2.55, pz - 1.5 + k * .5); g.add(r); }
      [-1.5, 1.5].forEach(d => { const r = new THREE.Mesh(new THREE.BoxGeometry(.1, .14, 3.2), woodP); r.position.set(px + d, 2.45, pz); g.add(r); });
      for (let k = 0; k < 10; k++) vegAt('shrub_azalea', px - 1.4 + (k % 5) * .7, 2.58, pz + (k < 5 ? -1 : 1) * .9, k * 1.7, .42, leafM2.color, .32);   // 퍼걸러 위 덩굴 뭉치
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, .06, .5), woodP); seat.position.set(px, .45, pz + sz * .9); const back = new THREE.Mesh(new THREE.BoxGeometry(1.8, .4, .06), woodP); back.position.set(px, .72, pz + sz * 1.15); g.add(seat, back);
      [[sx * 7.0, pz, 1.8, 3.4], [px, sz * 7.0, 3.4, 1.8]].forEach(([x, z, w, d]) => { const pl = new THREE.Mesh(new THREE.BoxGeometry(w, .6, d), stoneM2); pl.position.set(x, .3, z); const sl = new THREE.Mesh(new THREE.BoxGeometry(w - .2, .05, d - .2), soilM); sl.position.set(x, .61, z); g.add(pl, sl);
        for (let k = 0; k < 4; k++) vegAt(k % 2 ? 'shrub_box' : 'shrub_azalea', x + (w > d ? (k - 1.5) * .7 : 0), .62, z + (w > d ? 0 : (k - 1.5) * .7), k * 2.1 + x, k % 2 ? .5 : .42, (k % 2 ? leafM2 : flowerM).color); }); });
    vegCarrier(g, 'courtyard', vegE, { near: 30, far: 200 });   // 위 조경수 · 관목 · 덩굴 (원본은 숨김 InstancedMesh)
    // 가로등 4 (H3.5)
    [[-2.2, -6.8], [2.2, 6.8], [-6.8, 2.2], [6.8, -2.2]].forEach(([x, z]) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(.05, .08, 3.5, 8), ironM); p.position.set(x, 1.75, z); const l = new THREE.Mesh(new THREE.BoxGeometry(.3, .4, .3), new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffd898, emissiveIntensity: .9 })); l.position.set(x, 3.6, z); g.add(p, l); });
    // 창립자 흉상 (남측 · 중앙 화단 앞)
    const statueBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.2, 1.1), new THREE.MeshStandardMaterial({ color: 0x6c7074, roughness: 0.72 })); statueBase.position.set(0, .6, 3.6);
    const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x4a5d4e, roughness: 0.35, metalness: 0.78 });
    const bustShoulders = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.4, 0.4), bronzeMat); bustShoulders.position.set(0, 1.4, 3.6);
    const bustHead = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), bronzeMat); bustHead.position.set(0, 1.8, 3.6);
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.44, 0.05), new THREE.MeshStandardMaterial({ color: 0x262a2e, metalness: 0.6, roughness: 0.4 })); plaque.position.set(0, .7, 4.17);
    g.add(statueBase, bustShoulders, bustHead, plaque);

    statueBase.userData.interactable = {
      id: "courtyard_founder_statue",
      promptText: "[E] 창립자 흉상 — 받침대 뒤 점검함 열어 보기",
      onInteract: () => {}
    };
    this.interactables.push({ mesh: statueBase, ...statueBase.userData.interactable });

    this.scene.add(g);
    return g;
  }

  _createUndergroundBunker(centerPos) {
    const g = new THREE.Group();
    g.position.copy(centerPos);

    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(12, 0.2, 20),
      new THREE.MeshStandardMaterial({ color: 0x1e2224, roughness: 0.85 })
    );
    floor.position.y = -0.1;
    g.add(floor);

    // 지하 보존서고 철제 금고 캐비닛 & 수집품 배치
    this.spawnCollectibleItem(g, new THREE.Vector3(0, 0.032, -6.0), "tape", "tape_06");
    this.spawnCollectibleItem(g, new THREE.Vector3(-3.3, 0.357, 1.95), "nametag", "tag_02");

    this.scene.add(g);
    return g;
  }

  /* =========================================================
     3. 3대 수집품(명찰 12종 / 카세트테이프 6종) 3D 오브젝트 생성 및 습득
     ========================================================= */
  spawnCollectibleItem(parentGroup, localPos, category = "nametag", itemId = "tag_01") {
    const isTape = category === "tape";
    const mesh = new THREE.Mesh(
      isTape ? new THREE.BoxGeometry(0.28, 0.06, 0.18) : new THREE.BoxGeometry(0.22, 0.03, 0.12),
      new THREE.MeshStandardMaterial({
        color: isTape ? 0x222629 : 0xd4cfc2,
        emissive: isTape ? 0x113344 : 0x443311,
        roughness: 0.3
      })
    );
    mesh.position.copy(localPos);
    parentGroup.add(mesh);

    const itemInfo = (isTape ? this.LORE_DB.tapes : this.LORE_DB.nametags).find(x => x.id === itemId) || {
      id: itemId, name: itemId, title: itemId, time: "", desc: "", transcript: "..."
    };

    mesh.userData.interactable = {
      id: `collect_${itemId}`,
      promptText: isTape ? `[E] 증언 카세트테이프 듣기 (${itemInfo.title.split(' — ').pop()})` : `[E] 명찰 뒷면 읽기 (${itemInfo.name})`,
      onInteract: ({ notify }) => {
        if (!mesh.visible) return;
        mesh.visible = false;
        this.collectLoreItem(category, itemId, notify);
      }
    };
    this.interactables.push({ mesh, ...mesh.userData.interactable });
    return mesh;
  }

  collectLoreItem(category, itemId, notifyFn) {
    this._playSFX("collect");
    if (category === "nametag") {
      this.storyState.nametags.add(itemId);
      const info = this.LORE_DB.nametags.find(x => x.id === itemId);
      if (notifyFn && info) notifyFn(`명찰 뒷면 · ${info.name} — ${info.time} — ${info.desc}`);
    } else if (category === "tape") {
      this.storyState.tapes.add(itemId);
      const info = this.LORE_DB.tapes.find(x => x.id === itemId);
      this._playTapeVoiceEffect();
      if (notifyFn && info) notifyFn(`테이프를 틀었다 — ${info.title}`);
    }
    this._updateJournalUI();
  }

  /* =========================================================
     5. 매 프레임 업데이트: 60FPS 구역 청크 컬링 + 라이트 풀링 + 미니게임 커서
     ========================================================= */
  update(dt = 0.016, playerPos) {
    if (!playerPos) return;

    // 2) 0.25초 주기로 구역 청크 가시성(Chunk Culling) 및 라이트 풀링 최적화 수행!
    this.optimConfig.cullTimer -= dt;
    if (this.optimConfig.cullTimer <= 0) {
      this.optimConfig.cullTimer = this.optimConfig.cullCheckInterval;
      this._performChunkAndLightCulling(playerPos);
    }
  }

  _performChunkAndLightCulling(playerPos) {
    // A. 멀리 있거나 다른 층에 있는 방 그룹을 통째로 비가시화하여 드로우콜 대폭 절감
    for (const chunk of this.registeredChunks) {
      if (!chunk.group) continue;
      const distXZ = Math.hypot(playerPos.x - chunk.centerPos.x, playerPos.z - chunk.centerPos.z);
      const diffY = Math.abs(playerPos.y - chunk.floorY);
      const isOutdoorChunk = Math.abs(chunk.floorY) < 1.0 && (chunk.id.startsWith("chunk_") || chunk.id === "mega_gymnasium" || chunk.id === "mega_courtyard");
      const maxDist = isOutdoorChunk ? 240.0 : (this.optimConfig.cullDistance + chunk.radius);
      const maxDiffY = isOutdoorChunk ? 20.0 : (this.optimConfig.floorHeightTolerance * 2.2);
      const shouldShow = (distXZ <= maxDist) && (diffY <= maxDiffY);
      if (chunk.group.visible !== shouldShow) {
        chunk.group.visible = shouldShow;
      }
    }

    // B. 라이트 풀링: 플레이어와 가장 가까운 상위 4개의 PointLight만 켜고 나머지는 visible=false 처리!
    if (this.managedLights.length > this.optimConfig.maxActivePointLights) {
      this.managedLights.sort((a, b) => {
        return a.worldPos.distanceToSquared(playerPos) - b.worldPos.distanceToSquared(playerPos);
      });
      for (let i = 0; i < this.managedLights.length; i++) {
        const item = this.managedLights[i];
        item.light.visible = (i < this.optimConfig.maxActivePointLights);
      }
    }
  }

  /* =========================================================
     6. journal UI (J)
     ========================================================= */
  _injectMegaUI() {
    if (document.getElementById("patch-lore-journal")) return;

    const style = document.createElement("style");
    style.textContent = `
      #patch-lore-journal {
        position: fixed; inset: 0; background: rgba(0, 0, 0, 0.78);
        z-index: 9996; display: none; align-items: center; justify-content: center;
      }
      .patch-modal-card {
        width: 440px; max-width: 92vw; background: #14181c; border: 1px solid #4a5560;
        border-radius: 8px; padding: 20px; color: #e8e2d8; font-family: sans-serif;
        box-shadow: 0 12px 40px rgba(0,0,0,0.9);
      }
    `;
    document.head.appendChild(style);

    const journal = document.createElement("div");
    journal.id = "patch-lore-journal";
    journal.innerHTML = `
      <div class="patch-modal-card" style="width:540px;">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #333;padding-bottom:10px;margin-bottom:12px;">
          <b style="font-size:17px;color:#ffd277;">서약서를 쓴 학생들 [J]</b>
          <button onclick="document.getElementById('patch-lore-journal').style.display='none'" style="background:#333;color:#fff;border:none;padding:4px 10px;cursor:pointer;">✕</button>
        </div>
        <div id="patch-journal-content" style="font-size:13px;line-height:1.6;max-height:360px;overflow-y:auto;"></div>
      </div>
    `;
    document.body.appendChild(journal);
    this._updateJournalUI();
  }

  _updateJournalUI() {
    const box = document.getElementById("patch-journal-content");
    if (!box) return;
    const S = this.storyState;
    const tags = this.LORE_DB.nametags.filter((t) => S.nametags.has(t.id));
    const tapes = this.LORE_DB.tapes.filter((t) => S.tapes.has(t.id));
    const row = (head, body) => '<div style="margin:0 0 10px;padding:0 0 8px;border-bottom:1px solid #2a3138;"><b style="color:#ffd277;">' + head + '</b><br/>' + body + '</div>';
    box.innerHTML =
      '<div style="background:#1c2228;padding:10px;border-left:3px solid #6b5a34;margin-bottom:12px;">10월 13일 조회가 끝난 뒤, 열두 명이 서약서에 이름을 썼다.<br/>말하지 않겠다고 쓴 대신, 명찰 뒤에 한 줄씩 적어 두고 갔다.</div>' +
      '<div style="margin-bottom:8px;"><b>명찰</b> <span>' + tags.length + ' / ' + S.totalNametags + '</span></div>' +
      tags.map((t) => row(t.time + ' · ' + t.name, t.desc)).join('') +
      '<div style="margin:12px 0 8px;"><b>증언 테이프</b> <span>' + tapes.length + ' / ' + S.totalTapes + '</span></div>' +
      tapes.map((t) => row(t.title, t.transcript)).join('');
  }

  _bindMegaHotkeys() {
    window.addEventListener("keydown", (e) => {
      if (e.code === "KeyJ") {
        const el = document.getElementById("patch-lore-journal");
        if (el) el.style.display = (el.style.display === "flex") ? "none" : "flex";
      }
    });
  }

  _ensureAudio() {
    if (!this.audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.audioCtx = new AC();
    }
    if (this.audioCtx.state === "suspended") this.audioCtx.resume();
    return this.audioCtx;
  }

  _playSFX(type) {
    const ctx = this._ensureAudio();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain); gain.connect(ctx.destination);

    if (type === "collect") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(783.99, now + 0.09);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.005, now + 0.28);
      osc.start(now); osc.stop(now + 0.3);
    } else if (type === "spark_fail") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(140, now);
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.005, now + 0.25);
      osc.start(now); osc.stop(now + 0.26);
    }
  }

  _playTapeVoiceEffect() {
    const ctx = this._ensureAudio();
    const now = ctx.currentTime;
    // 카세트테이프 돌아가는 아날로그 로우파이 험(Hum) 사운드
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(120, now);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(now); osc.stop(now + 1.55);
  }
}

window.megaSchoolPatch = new MegaSchoolExpansionAndOptimizer();
export default window.megaSchoolPatch;
