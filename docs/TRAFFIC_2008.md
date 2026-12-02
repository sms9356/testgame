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
- 경비실 `guardroom_v6.glb`(4.6MB)는 4096 아틀라스 webp 가 대부분 — 해상도를 낮추면 줄지만 시각 확인이 더 필요해 손대지 않았다.
- 캐릭터 GLB 주소의 `?v=155`(npcVisuals) · `${k}.glb?v=457`(game.js 템플릿)은 감사기가 못 고치는 형태라 그대로다. 파일 내용이 바뀌었으므로
  서비스 워커가 없는 브라우저는 HTTP 캐시가 만료(최대 10분)된 뒤 새 파일을 받는다 — 예전 파일이 잠시 쓰여도 디코더는 둘 다 읽는다.
- 실제 GitHub Pages 의 gzip 여부(.glb · .bin)와 실제 회선 속도에서의 로딩 시간은 재지 못했다. 위 바이트는 압축 전 파일 크기.
- 실제 GPU · 모바일에서 meshopt 디코드 시간은 재지 않았다(WASM SIMD, 보통 수십 MB/s 이상).
- pages.yml 변경은 Actions 에서 아직 돌려 보지 않았다.
