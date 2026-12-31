# 웹 다운로드 트래픽 · 로딩 줄이기 — v474 기준

"웹에서 받는 양이 너무 많고 로딩이 길다" 에 대한 측정 → 수정 → 재측정 기록. (렌더링 렉은 docs/PERF_2008.md)

## 측정 방법

- 헤드리스 Chromium + SwiftShader, 960×540, `hardwareConcurrency` · `deviceMemory` = 8, `index.html?debug`, 서비스 워커 막음(첫 방문).
- 서버: GitHub Pages 흉내 — `Cache-Control: max-age=600` + `Last-Modified`(gzip 없음 → **전송 바이트가 아니라 파일 바이트**. 실제 Pages 는
  js · css · json · html 을 gzip 하므로 그 몫은 실제로 더 작다).
- CDP `Network.loadingFinished.encodedDataLength` 로 응답마다 바이트를 기록, 디스크 · 메모리 캐시에서 온 것은 0 으로 셌다.
  - 주의: Playwright `route()` 를 켜면 HTTP 캐시가 꺼져 같은 파일을 몇 번이고 다시 받는 것처럼 보인다(처음 측정에서 "중복 7MB" 로 잘못 보였다).
    외부 요청은 `Network.setBlockedURLs` 로만 막았다.
- 구간: (a) 첫 로드 → `window.__loadTimes` → `__g.start()` → 로딩 · 타이틀 화면이 닫힐 때까지, (b) 정문 앞에서 60초 서 있기,
  (c) 투어 10곳(체육관 · 수영장 · 급식실 · 경비실 · 조리실 · 수조 · 기구함 · 배수구 · 본관 1F · 2F 복도, 각 12초).
- 수정 전은 HEAD 사본(`git archive`)을 다른 포트로 띄워 같은 스크립트로 번갈아 쟀다.

## 무엇을 받고 있었나 (수정 전)

| 구간 | 바이트 | 큰 몫 |
|---|---:|---|
| 첫 로드 ~ 시작 | 56.6MB | `assets/tex` webp 14.8 · `assets/models` 10.6 · 캐릭터 GLB 9.2(서연 4.6 · 민아 4.5) · 경비실 `guardroom_v6.glb` 5.9 · BGM 2.8 · 글꼴 2.7 · JS 6.9 |
| 정문 60초 | 12.8MB | **대사 mp3 7.9MB**(시작하자마자 주인공 대사 90여 개를 한꺼번에 미리 받음) · 소품 모델 3.5 |
| 투어 | 8.7MB | 보건실 GLB · 소품 glTF(.bin + 1k jpg) |

- 압축: GLB · glTF 는 전부 압축 없는 float 정점(EXT_meshopt / Draco 없음). GLB 안 텍스처는 이미 대부분 webp(10.7MB), jpg 1.7MB.
  `assets/tex` 도 이미 webp. KTX2 도구(toktx · basisu)는 이 환경에 없다.
- 중복: HTTP 캐시가 켜진 상태에서는 거의 없음(`SchoolDesk_01.gltf` · `v_corridor.webp` 2건 — 두 모듈이 같은 파일을 상대/절대 주소로 거의 동시에 요청).
- 캐시 무효화: `tools/versionAudit.mjs` 가 에셋(webp · glb · mp3 …)의 `?v=` 까지 **게임 버전**으로 맞췄다 → 버전을 올릴 때마다
  바뀌지 않은 큰 파일도 새 주소가 되어 HTTP 캐시를 버렸다(서비스 워커는 경로로 캐시하고 조건부 요청을 해 본문은 안 받지만, 워커가 없는 첫 방문 · 다른 탭은 다시 받음).
- 배포: `pages.yml` 이 main 전체를 gh-pages 로 밀어 넣는다. 게임이 한 번도 요청하지 않는 원본 작업 파일 85MB
  (캐릭터 `.blend/.fbx/.obj`·LOD 실험 `assets/characters/Mina|Guard|QualityControl|GameIntegration`, `assets/schoolwide`, `UnrealPort`, `desktop`)가 사이트에 올라갔다.

## 수정

| 수정 | 파일 |
|---|---|
| 런타임 GLB · glTF 249개 중 메시가 있고 3% 넘게 줄어드는 97개(GLB 68 · glTF 29)를 **EXT_meshopt_compression(FILTER 모드, 양자화 없음 = 정점 값 그대로)** 로 다시 씀: GLB 30.8 → 22.2MB, glTF 버퍼 8.9 → 3.9MB. 양자화(정규화 int16)는 쓰지 않았다 — `rebuild/models.js` · `game.js` · `infirmaryAssets.js` · `megaCampus15000.js` 등이 불러온 지오메트리에 `applyMatrix4` · `mergeGeometries` 를 하는데 정규화 정수 속성은 거기서 값이 잘린다 | `assets/**/*.glb`, `assets/models/*/*.gltf` + `.bin` |
| 모든 GLTFLoader 에 MeshoptDecoder: 공용 `GLTFLoader.prototype.parse` 에서 비어 있으면 채움(로더를 만드는 곳이 동적 import 포함 십여 곳이라 한 곳에서) | `gltfSetup.js`(새 파일, game.js 가 three 다음 첫 import), `vendor/addons/libs/meshopt_decoder.module.js`(meshoptimizer 1.2.0), `tools/photo_people.js`, `tools/charViewer.html` |
| 같은 모델 파일을 동시에 두 번 받던 것: `THREE.Cache` 를 `assets/models/` 파일에만 켜고 키를 절대 주소로 맞춤, 2분 뒤 지움 | `gltfSetup.js` |
| 주인공 대사 미리 받기: 시작 직후 쓰는 5개만 바로, 나머지 90여 개는 20초 뒤부터 한가할 때(`idleTimeout`) 6개씩 4초 간격. 못 받은 대사는 `speak()` 가 그때 받는다 | `game.js` |
| BGM `<audio>` `preload='auto'` → `'none'`: 재생할 때 Range 스트리밍 | `audio.js` |
| 에셋 `?v=` 는 게임 버전 대신 **파일 내용 해시**(sha256 앞 10자리). `bump-version.mjs` 가 버전을 올려도 바뀌지 않은 에셋 주소는 그대로, 에셋을 바꾸면 `--fix` 가 해시를 고친다. 찾을 수 없는 주소(템플릿 문자열)는 건드리지 않음. 테스트 추가 | `tools/versionAudit.mjs`, `tools/bump-version.mjs`(설명), `tests/versionConsistency.test.mjs`, `index.html` · `game.js` 의 해당 주소 |
| gh-pages 에 밀 때 위 원본 작업 폴더를 커밋에서 빼고 민다(main 은 그대로, 목록은 `tools/stage-desktop.mjs` 와 같음 + UnrealPort · desktop) | `.github/workflows/pages.yml` |

## 전 · 후

| | 수정 전 | 수정 후 | 변화 |
|---|---:|---:|---|
| 첫 로드 ~ 시작 | 56.6MB | 48.8MB | −7.8MB (−14%) |
| 정문 60초 | 12.8MB | 12.2MB | −0.6MB (대사는 20초 뒤부터 나눠 받으므로 서 있으면 60초 안에 대부분 들어온다 — 줄어든 것은 몰림) |
| 투어 10곳 | 8.7MB | 7.0MB | −1.7MB (−19%) |
| 합계 | 78.1MB | 68.0MB | −10.1MB (−13%) |
| 저장소 트리(HEAD) | 365.2MB | 351.5MB | −13.7MB |
| 배포되는 사이트 | 365.2MB | 266.6MB | −98.6MB (원본 작업 파일 84.9MB 제외 포함) |
| `__loadTimes` 까지 | 27.2s | 27.4s | 같음(SwiftShader 에서는 셰이더 컴파일 · 빌드가 지배) |
| 로딩 · 타이틀 닫힘까지 | 66.8s | 61.5s | 한 번씩 잰 값 — 오차 범위 |

시각: 정문 · 본관 1F · 2F 복도 · 체육관 · 수영장 · 경비실 · 1학년 1반 교실 · 3인칭 캐릭터 스크린샷 전/후 비교에서 기하 · 재질 차이 없음
(차이는 대사 자막 · 토스트 타이밍뿐). meshopt FILTER 는 정점을 그대로 되살리므로 기하가 같아야 맞다.

## 남은 것 / 확인 못 한 것

- **가장 큰 남은 몫은 첫 로드의 `assets/tex` webp 약 15~19MB**(세계 재질을 빌드 때 한꺼번에 만듦). 시작 지점에 필요한 재질만 먼저 받고
  나머지를 자리표시 재질 → 교체로 바꾸려면 `tex.js loadPBR` · `facilityRebuild.js` · `rebuild/mainBuilding.js` 구조를 바꿔야 해서 이번엔 하지 않았다.
  KTX2(ETC1S/UASTC)는 도구가 없어 못 했고, 이미 webp 라 바이트는 오히려 늘 수 있다(이득은 GPU 메모리 · 업로드 시간).
- 경비실 `guardroom_v6.glb`(4.6MB)는 4096 아틀라스 webp 가 대부분 — 해상도를 낮추면 줄지만 시각 확인이 더 필요해 손대지 않았다. → 새 경비실로 바꾸면서 파일을 지웠다.
- 캐릭터 GLB 주소의 `?v=155`(npcVisuals) · `${k}.glb?v=457`(game.js 템플릿)은 감사기가 못 고치는 형태라 그대로다. 파일 내용이 바뀌었으므로
  서비스 워커가 없는 브라우저는 HTTP 캐시가 만료(최대 10분)된 뒤 새 파일을 받는다 — 예전 파일이 잠시 쓰여도 디코더는 둘 다 읽는다.
  → 이런 주소는 서비스 워커가 담지 않아 올 때마다 다시 받고 있었다. v579 뒤에 번호를 떼고 감사기 규칙 5 로 막았다(아래 「3차」).
- 실제 GitHub Pages 의 gzip 여부(.glb · .bin)와 실제 회선 속도에서의 로딩 시간은 재지 못했다. 위 바이트는 압축 전 파일 크기.
- 실제 GPU · 모바일에서 meshopt 디코드 시간은 재지 않았다(WASM SIMD, 보통 수십 MB/s 이상).
- pages.yml 변경은 Actions 에서 아직 돌려 보지 않았다.

---

# 재질 텍스처(assets/tex) 자리표시 → 교체 — v477 이후

docs/SYSTEM_2008.md §4 에서 발견만 해 둔 문제: `game.js` 는 `loadPBR()` 을 2.5초만 기다리고, 그 안에 못 받은 세트는 `pbr(name, gen)` 이
즉석 생성(CPU) 재질로 **영구히** 바꿨다. 받던 webp 는 끝까지 받았지만 쓰이지 않았다 → 느린 회선에서 대역폭과 CPU 를 둘 다 낭비.

## 수정 (`tex.js` `loadPBR` · `pbr`, `game.js` 두 줄)

- `loadPBR()` 이 24세트 × (map · normal · rough) = 72장의 `THREE.Texture` 를 **먼저** 만든다. 이미지는 1×1 자리표시(색 맵: 그 webp 의 평균색,
  법선: (128,128,255), 거칠기: 그 webp 의 G 평균) — 받기 전 잠깐 보이는 면도 실사와 밝기 · 광택이 같다.
  반복(RepeatWrapping) · 이방성 16 · 색 공간(map 만 sRGB)은 처음부터 이 Texture 에 둔다.
- `pbr(name, gen)` 은 세트가 있으면 **항상 같은 Texture 객체**를 돌려준다 → `world.js` · `megaCampus15000.js` 재질이 처음부터 map · normalMap ·
  roughnessMap 을 가지므로 나중에 실사가 와도 **셰이더 재컴파일이 없다**(재질 구조 그대로, 바뀌는 것은 텍스처 내용뿐).
- 실제 이미지가 오면 `img.decode()` 뒤 같은 Texture 의 `image` 를 바꾸고 `dispose()` → `needsUpdate`(1×1 → 1024² 로 크기가 바뀌므로 GPU 저장소를
  새로 잡게 — WebGL texStorage 불변 저장소 · WebGPU 둘 다). 재질 쪽에서 복사해 둔 반복 · 오프셋 · 이방성 · 색 공간은 같은 객체라 그대로.
- `__texByFile`(본관 재건축 `rebuild/mainBuilding.js tx()` 가 같은 파일을 다시 받지 않게 공유)에 자리표시 단계에서 바로 등록 → 본관도 같은 객체를
  받아 교체를 따라간다(예전엔 2.5초 안에 못 온 파일은 본관이 따로 한 번 더 받았다).
- 우선순위: 시작 지점(정문 · 본관 1층 복도 · 교실)에서 보이는 17세트(tile wall wood ceil step base facade brick dirt paint varnish varnishDark locker
  door twall tfloor bc_fabric) + 창 아틀라스는 바로 요청, 나머지 7세트(rust track pooltile roofmetal bluemetal bc_leather bc_metal)는 시작 세트가
  끝나고 `requestIdleCallback` 뒤 **2개씩**.
  - 처음엔 시작 세트도 6개씩 줄을 세웠는데, 빌드 중 메인 스레드가 막혀 있는 동안 다음 요청이 안 나가 5Mbps 에서 시작 시점 실사 세트가 8/24 로 오히려
    나빠졌다 → 시작 세트는 한꺼번에 요청하고 연결 수는 브라우저에 맡긴다.
- `textureBudget`: 1×1 캔버스는 예산이 등록하지 않으므로(정적 이미지만), 교체 때 `setPBRSwapHook` 으로 `textureBudget.prepareTextures([t])` 를 부른다.
  예산이 줄이면(저품질 · iGPU = 512) 예산이 dispose · needsUpdate 를 하고, 줄일 필요가 없으면 교체 쪽이 한다(버전 번호로 판단해 두 번 올리지 않음).
  품질을 나중에 바꿔도 예산이 원본 이미지에서 다시 줄인다.
- `refineFurnitureTexture`: 구운 `d2_*` 가 없어서 원본을 받은 경우에만 임시 Texture 에 적용한 뒤 그 결과 이미지를 옮긴다(예전과 같은 결과).
  `clearFurnitureDetailCache` 는 나머지 세트까지 끝난 뒤.
- `texWarm`: 자리표시는 바로 GPU 에 올라가 `seen` 으로 표시되고, 교체된 1024² 는 처음 그려질 때 올라간다(이미 `decode()` 를 끝낸 이미지라 동기 디코딩 없음).
- 받지 못한 세트(404 · 오프라인)는 그 세트를 처음 요청한 곳이 넘긴 절차 생성기로 이미지를 채운다(예전 대체 동작 유지, 실패한 경우에만 CPU 사용).
- 품질 프리셋: 저품질 · iGPU 라고 `assets/tex` 를 건너뛰는 코드는 원래 없다(예산이 512 로 줄일 뿐) — 그 동작을 그대로 둔다.
- 측정용 `window.__pbrStats`(placeholder · real · fallback · failed · priorityMs · laterMs).

## 측정 (CDP `Network.emulateNetworkConditions`, 지연 40ms)

헤드리스 Chromium + SwiftShader, 960×540, `?debug`, 서비스 워커 막음, `python3 -m http.server`(gzip · 캐시 헤더 없음).
`__loadTimes` 뒤 `__g.start()` → 로딩 · 타이틀이 닫힐 때까지 = "시작". 재질 수 = 장면 재질 중 법선 맵이 실사 파일(assets/tex)인 것 / 큰 캔버스(절차 생성)인 것 / 아직 1×1 자리표시인 것.
같은 스크립트로 수정 전(HEAD) · 후를 한 번씩 — 시간은 SwiftShader 셰이더 컴파일이 지배해 ±15초는 오차.

| 회선 | | `__loadTimes` | 시작 | 처음 30초 전체 / tex | 시작까지 tex | 빌드(`build`) | 시작 시 재질 실사 / 절차 / 자리표시 | 끝 실사 / 절차 / 자리표시 |
|---|---|---:|---:|---:|---:|---:|---|---|
| 제한 없음 | 전 | 37.2s | 93.2s | 19.2 / 9.4MB | 14.1MB | 4.1s | 478 / 4 / – | 478 / 4 / – |
| | 후 | 46.0s | 123.4s | 16.4 / 6.6MB | 12.4MB | 2.6s | 467 / 4 / 11 | 508 / 4 / 0 |
| 20Mbps | 전 | 56.5s | 129.2s | 14.8 / 4.9MB | 14.1MB | 4.2s | 475 / **9** / – | 506 / 9 / – |
| | 후 | 50.3s | 106.9s | 15.4 / 5.5MB | 11.4MB | 2.5s | 466 / 4 / 12 | 508 / 4 / 0 |
| 5Mbps | 전 | 64.1s | 142.4s | 10.8 / 0.9MB | 14.1MB | 6.3s | 93 / **366** / – | 123 / **367** / – |
| | 후 | 60.5s | 133.2s | 10.8 / 0.9MB | 11.4MB | 2.8s | 466 / 4 / 12 | 493 / 4 / 15 |

- 5Mbps 수정 전: 2.5초 안에 온 세트가 거의 없어 세계 재질 366개가 절차 생성으로 굳었고, 받은 webp 14.1MB 는 버려졌다. 수정 후: 시작 때 시작 세트 17/17 실사,
  절차 재질은 4개(원래부터 절차인 것)뿐. 정문 스크린샷이 제한 없음 수정 전과 같다(경비실 외벽 · 기둥 질감).
- 빌드 시간 4.1~6.3s → 2.5~2.8s: 2.5초 안에 못 온 세트를 CPU 로 그리던 것(2048² 벽 · 타일 · 나무 등)이 없어졌다.
- 처음 30초 바이트는 거의 같다(5Mbps 는 회선이 꽉 차 있음). 시작까지 받는 tex 가 14.1 → 11.4~12.4MB: 나머지 7세트(약 2.9MB)를 시작 뒤로 미룸.
  **총 바이트는 같다** — 이번 수정은 "받은 것을 버리지 않기"와 CPU 절약이지 바이트 감소가 아니다.
- 나머지 7세트는 메인 스레드가 한가할 때만 다음 요청을 내므로 시작 화면(셰이더 컴파일) 동안 멈춰 있다가 시작 무렵 들어온다(제한 없음 · 20Mbps:
  시작 ±2초에 72/72). 5Mbps 에서는 측정 끝(약 170초)까지 1세트만 더 왔다 — 회선을 모델 · 대사 · BGM 과 나눠 쓰기 때문. 그동안 수영장 · 트랙 ·
  방송실은 평균색 자리표시로 보인다(시작 지점에서는 안 보이는 곳).

## 확인 못 한 것

- 실제 GPU · WebGPU 백엔드에서 교체(dispose → 재할당) 때의 끊김. SwiftShader WebGL 에서만 봤다.
- 실제 모바일 회선(지연 변동 · 패킷 손실)과 HTTP/2(GitHub Pages) — 로컬 서버는 HTTP/1.1 이라 연결 6개 제한이 있다.
- 404 · 오프라인 대체 경로(절차 생성기로 채움)는 코드로만 확인, 브라우저에서 파일을 막아 본 적은 없다.

---

# 받는 양 · 사이트 용량 3차 — v579 에서 잰 것

GitHub Pages 의 한 달 전송량(100 GB)과 사이트 크기(1 GB)에 여유를 두려고 한 일. 화면과 소리는 그대로 두고 받는 바이트만 줄였다.

## 고친 것

| 수정 | 파일 |
|---|---|
| 게임이 부르지 않는 그림 · 모형 19개(2.1 MB)를 지움 | `assets/` |
| **사이트에만 올리지 않는 것** 57 MB: 개발용 폴더(tools · tests · docs · konan · server)와 틀 수 없는 녹음 136개. main 에는 그대로 있다. 녹음은 게임의 대사표와 `voice.js` 를 그대로 돌려 고르고, 코드 모양이 바뀌어 알 수 없으면 하나도 빼지 않는다 | `tools/publish-skip.mjs`, `.github/workflows/pages.yml`, `tests/publishSkip.test.mjs` |
| 모형 102개를 **무손실**로 다시 담음(EXT_meshopt, 거르개 · 양자화 없음 — 점 · 삼각형 · 그림이 바이트까지 같다): 받는 양 26.8 → 22.3 MB | `tools/glb_pack.mjs`, `tools/glb_plain.mjs`, `tests/glbPack.test.mjs` |
| **새 판이 나와도 바뀐 파일만 받는다**: 배포할 때 파일 번호 목록 `files.txt` 를 함께 올리고, `sw.js` 가 앞 판 캐시의 내용과 견주어 같으면 요청 없이 옮겨 담는다 | `sw.js`, `tools/publish-list.mjs`, `tests/swReuse.test.mjs`, `tests/helpers/swSim.mjs` |
| **새 판으로 넘어가는 순간**을 빠르고 확실하게 (아래에 따로 적음) | `sw.js` `precache` · `activate` · `tidy`, `net.js`, `tests/netUpdate.test.mjs` |
| 주소에 굳어 있던 옛 번호 일곱 곳(`?v=565` 등)을 뗌 — 워커가 다른 판의 요청으로 보고 담지 않아 올 때마다 다시 받던 파일 | `npcVisuals.js` · `game.js` · `loadingV2.js` · `megaCampus15000.js` · `bcastUI.js` · `outdoorBuild.js`, `tools/versionAudit.mjs` 규칙 5 |
| 화면에 남지 않는 자리(숨긴 옛 층 · 새 본관 · 별관이 선 옛 건물 자리)의 모형은 받지 않는다: 81종 → 10종, 파일 109개 5.5 MB | `game.js` `loadModels`, `tests/oldFloorModels.test.mjs` |

## 전 · 후

| | 전 | 후 |
|---|---:|---:|
| 사이트 | 444.8 MB · 5,042개 | 378.3 MB · 4,155개 |
| 새 게임 한 판, 시작할 때까지 (어림) | 146.7 MB | 141.6 MB |
| 새 게임 한 판, 늦게 오는 그림까지 (어림) | 153.6 MB | 143.7 MB |
| 코드만 바뀐 새 판에 다시 온 사람 | 141.0 MB | 1.9 MB |

- 1 MB = 1,000,000 바이트. 글 · 모형(js css html json glb gltf bin)은 gzip 으로 눌러 잰 값, 그림 · 소리 · 글꼴은 파일 크기 그대로.
- 새 게임은 실제 회선에서 잰 값이 아니다: v573 때 적어 둔 요청 기록에, 그 뒤 생긴 파일(학교를 화면 없이 지어 청하는 것을 모음)을 더해 셈했다.
- 새 판은 진짜 크롬에서 한 번 재어 보았다(처음 온 사람, GitHub Pages 를 흉내 낸 서버, 보통 화질, 그리지 않음): 플레이가 시작될 때까지 146.2 MB, 음악 2.8 MB 포함. 없는 파일 · 페이지 오류는 없었다.
- 다시 온 사람은 진짜 `sw.js` 를 진짜 파일 목록 위에서 돌려 셈했고, 진짜 크롬에서 1,522개를 받아 보아도 같았다(이번 판 23.6 MB · 코드만 바뀐 판 1.9 MB). 음악 2.8 MB 는 따로다 — 조금씩 이어 받는 요청(Range)이라 워커가 손대지 않는다.
- 이 판이 처음 올라간 뒤의 첫 방문에는 다시 담은 모형 때문에 23.6 MB 를 한 번 받는다.
- 저장소 기록은 3.1 MB 늘었다(830 MB 가운데). 그림을 건드리지 않아 git 이 앞 판과의 차이만 담는다.

## files.txt 와 sw.js

- 첫 줄은 게임 버전. 그 뒤 `/` 로 끝나는 줄은 폴더, 나머지는 git 파일 번호 앞 10자리 + 이름. 4,129개, gzip 45 KB. main 에는 없고 배포할 때 만든다.
- 워커는 앞 판 캐시에 담긴 내용의 번호(SHA-1 of `blob <길이>\0` + 내용)를 스스로 셈해 목록과 견준다. 그래서 이 기능이 없던 판이 담아 둔 캐시에도 통한다.
- 목록이 없다 · 다른 판의 것이다 · 목록에 없는 파일이다 · 셈할 수 없는 브라우저다 · 담긴 내용이 깨졌다 · 너무 늦다 → 모두 예전 방식(조건부 요청)으로 간다. 배포 도구가 멈춰도 알림만 남고 배포는 된다.

## 새 판으로 넘어가는 순간 (`net.js` · `sw.js`)

판을 잇달아 올리며 진짜 크롬으로 다시 찾아가 보고 찾은 것. 재어 본 PC 는 다른 프로그램으로 바빴고 회선은 100 Mbps 로 묶었다.

| | v579 | 지금 |
|---|---:|---:|
| 새 워커 설치 (모듈 256개 미리 담기) | 11 ~ 12초 | 3 ~ 8초 |
| `net.js` 가 기다리는 8초 안에 새 워커를 만났나 | 세 번 모두 못 만남 | 만남 |
| 한 판 파일 1,522개를 다시 갖추기 (번갈아 두 번씩) | 25.5 · 17.4초 | 11.9 · 11.4초 |

- 8초 안에 못 만나면 새 코드가 **예전 워커 아래에서** 돈다. 이름이 그대로인 그림 · 모형은 예전 것을 받는다. 예전에는 창을 닫을 때까지 그대로였다. 이제 설치가 끝나는 대로 새로고침 없이 넘겨받는다.
- 설치 때 여덟 개씩 묶어 묶음마다 가장 느린 파일을 기다리던 것을 뗐다. 한꺼번에 받는 수는 그대로 여덟이다.
- `activate` 에는 넘겨받기만 둔다. 새로고침한 페이지가 그 끝을 기다린다. 캐시에 담긴 파일을 세는 것(`keys()`)만으로 3초가 넘게 걸렸다 → 정리(`tidy`)는 켜지고 2분 뒤에 한 번.
- 워커가 바뀌는 한가운데서 `location.reload()` 를 부르면 크롬에서 페이지가 영영 뜨지 않는 때가 있었다. 새로고침은 한 번만, 넘겨받은 뒤에 한다.
- 배포 뒤 옛 탭이 열려 있으면 브라우저가 예전 주소(`sw.js?v=<이전>`)를 다시 읽어 워커를 하나 더 깔아 둔다. 페이지보다 예전 판의 워커에게는 넘기지 않는다.
- 고친 뒤 판을 열여섯 번 잇달아 올려 보았다(여덟 번은 옛 탭을 켜 둔 채): 멎음 0 · 필요 없는 안내 0 · 내용이 다른 파일 0.

## 새로 넣을 때

- 모형(GLB): `GLTF_LIB=<meshoptimizer 가 깔린 폴더> node tools/glb_pack.mjs` 로 얼마나 주는지 보고 `--write` 로 쓴다. 조금만 주는 것은 바꾸지 않는다 — 바꿀 때마다 저장소 기록이 늘어난다.
- 시험이나 도구에서 GLB 의 점을 직접 읽을 때는 `tools/glb_plain.mjs` 의 `plainGlb()` 로 먼저 푼다.
- 조각으로 짓는 주소(`x/${a}.glb`)에는 `?v=` 를 붙이지 않는다. 파일 이름이 글자 그대로 있는 주소는 `versionAudit` 이 내용 번호를 맞춘다.
- `voice/` 주소를 새 파일에서 만들거나 `audioFile` · `recast` 를 다른 곳에서 쓰면 publish-skip 이 스스로 멈추고 녹음을 모두 올린다(배포 기록에 알림). 그때 도구를 맞춘다.

## 하지 않은 것 · 남은 것

- 법선 그림을 손실 WebP 로 더 누르기: 색 해상도가 반으로 줄어 가장 나쁜 그림이 33 dB 였다. 점 양자화도 하지 않았다. 최고 화질을 지키는 쪽을 골랐다.
- JPEG 를 무손실로 다시 누르기: 받는 양 3 MB 를 줄이려고 저장소 기록이 56 MB 늘어난다.
- 이름만 다르고 내용이 같은 파일 38묶음(1.7 MB).
- 가장 큰 몫은 시작할 때 한꺼번에 받는 모형 89 MB 다. 건물 안 모형을 가까이 갈 때 받으면 가장 많이 준다.
- 실제 GitHub Pages 에서의 전송량과, 크롬이 아닌 브라우저에서 새 판으로 넘어가는 순간은 아직 재지 못했다.
