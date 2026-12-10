# 오디오 점검 (v482 기준)

"더빙과 효과음이 많이 안 나온다"는 제보를 받고 소리 전체를 점검한 기록이다.
아래 표(`VO-TABLE` 사이)는 `node tools/vo-audit.mjs <덤프>` 가 만든다. 손으로 고치지 않는다.

## 1. 한 줄 결론

- 소리 **파일**은 멀쩡하다. voice 723개 · assets/sfx 19개 · music 1개 전부 ffprobe 로 디코딩되고, 목록(voice/manifest.json)과 1:1 이며 sha256 도 전부 맞는다. 빠진 파일은 `voice/note_n_timer.mp3` 하나(코드가 없는 파일을 요청 → 404)뿐이었다.
- 배포(pages.yml) · 데스크톱 패키지(tools/stage-desktop.mjs)가 빼는 폴더에 소리는 없다. 서비스 워커 · Range(206) · 지연 로딩 · `?v=` 해시도 원인이 아니다(소리 주소에는 `?v=` 가 붙지 않는다).
- 실제로 "안 들리는" 까닭은 세 가지다.
  1. **녹음한 적이 없는 대사가 많다.** 화면에는 글이 뜨지만 녹음이 없는 말이 225줄이다(민아 대화 · 동행 모드 대사 · 동행자 한마디 등). 동행 모드가 v482 부터 기본이라 처음 30분에 나오는 말의 절반쯤이 여기에 해당한다.
  2. **대사 문이 좁았다(버그, 고침).** 주인공 혼잣말(`talk`)은 다른 대사가 재생 중이면 2.5초만 기다리다 조용히 버려졌다. 무전 · 방송 도중이나 직전 혼잣말 0.5초 뒤에 나온 말은 글만 뜨고 목소리가 없었다.
  3. **오디오 잠금 해제가 한 번뿐이었다(버그, 고침).** 첫 입력 한 번에만 `AudioContext.resume()` 을 걸어서, 그 한 번이 브라우저 정책에 막히거나(터치 시작 · 일부 키) 탭이 뒤로 갔다 와서 컨텍스트가 멈추면 끝까지 무음이었다.

## 2. 점검 방법

| 무엇 | 어떻게 |
|---|---|
| 파일 | ffprobe 743개, manifest 의 dur · audio_sha256 대조 |
| 참조 | audio.js(샘플 19 + BGM), voice.js 목록, story.js VO/LINES/NOTES, game.js(`talk` · `noteVoiceFor` · `mindVoice` · `registerLines`), partnerRadio.js, companion.js |
| 실행 | 헤드리스 Chromium(SwiftShader) `index.html?debug&norender`. AudioBufferSourceNode · OscillatorNode · HTMLMediaElement.play 를 가로채 **실제로 시작된 소리**를 센다 |
| 서비스 워커 | Range 를 지원하는 서버에서 `?sw` 로 두 번째 로드(playwright route 는 SW 를 건너뛰므로 route 없이) |
| 느린 망 | 8 Mbps 제한에서 시작 직후 대사 |
| 실제 흐름 | 지훈으로 시작해 스크립트로 진행, 화면 글과 목소리 시작을 시간순 대조 |

## 3. 결과

| 항목 | 고치기 전 | 고친 뒤 |
|---|---:|---:|
| 등록된 더빙 id | 769 | 769 |
| 그중 녹음이 있는 줄 | 751 | 751 |
| 불러서 실제 재생된 줄 | 751 | 751 |
| 녹음 없이 글만(등록 id) | 18 | 18 (목록화) |
| 404 나는 요청 | 1 (`note_n_timer`) | 0 |
| 효과음 함수 | 104 | 104 |
| 소리 나는 효과음 | 97 | 97 |
| 설계상 무음 효과음 | 7 | 7 |
| 실제 흐름 표본: 말 38개 중 목소리 | 17 (녹음 없음 18 · 문에서 버려짐 3) | 버려지던 3개는 아래 두 경우로 E2E 확인(표본 전체 재측정은 안 함) |
| 연달아 나온 혼잣말 2개 | 1개만 목소리 | 2개 다 |
| 무전 도중 혼잣말 | 무음 | 무전 뒤에 이어서 |

- 하나씩 부르면 녹음 있는 줄은 전부 재생된다. 문제는 **부를 때의 조건**(문 · 잠금)과 **녹음이 없는 줄**이었다.
- 서비스 워커를 켠 두 번째 로드: BGM 은 Range(bytes=0-) 로 흘려받아 재생 · 반복되고, 표본 대사 33/33 재생. SW 는 mp3(voice · sfx)를 캐시하고 music 은 캐시하지 않는다. 잘못된 버전 캐시 · 206 저장 문제 없음.
- 느린 망: 처음 대사가 최대 2.7초 늦게 시작하지만 빠지지 않는다.
- 기본값: master 0.9 · sfx 1 · voice 1 · amb 0.8 · music 0.6, 더빙 켬. 0 으로 시작하는 범주 없음.

## 4. 고친 것

| 파일 | 내용 |
|---|---|
| game.js | 오디오 잠금 해제를 `once` 한 번에서 pointerdown · pointerup · keydown · touchend · click 매번으로. |
| audio.js | `initAudio()` 를 다시 부르면 멈춘 컨텍스트를 `resume()` 하고 멈춘 BGM 을 다시 튼다. 없는 샘플(`sfx-ghost-step` · `sfx-screech`) 참조 제거. |
| voice.js | 목록이 온 뒤 등록되는 별칭 줄이 없는 파일을 가리키지 않게(`note_n_timer` 404). |
| voice.js | `speak(id, fx, story, maxWait)` — 혼잣말이 앞 대사가 끝나기를 최대 8초 기다린다. 묵은 건너뛰기 신호가 다음 대사 문을 바로 열어 버리던 것 수정. |
| game.js | `talk()` 가 기다렸다 나오는 목소리에 맞춰 자막을 다시 띄운다(자막이 이미 닫혔으면). |
| tests/audioRefs.test.mjs | 단위: 목록 ↔ 파일 1:1, 코드가 부르는 id 가 전부 있는지, 대본이 바뀐 줄이 재녹음 목록에 있는지, 배포 제외 폴더에 소리가 없는지. |
| tests/e2e.mjs | `E2E_ONLY=audio`: 녹음 있는 줄 전부 실제 재생, 효과음 전부 소리, BGM, 404 없음. |

## 5. 일부러 소리가 없는 곳

- **진엔딩 변형** — 구조 신호 · 명찰 · 무방송 변형에서는 `endTrue` 낭독을 틀지 않는다(v478, 글이 녹음과 다름).
- **동행 모드 대면 대사** — 동행 모드(v482 기본)에서는 무전 대사를 대면 대사로 바꿔 쓴다. 글이 녹음과 같은 19줄만 목소리가 나고, 바뀐 25줄은 글만 나온다. 무전 잡담 · 안부 무전은 동행 모드에서 아예 안 나온다.
- **동행자 한마디**(companion.js REMARKS) · **대면 전용 대사**(IP_LINES) — 글만.
- **민아 대화**(MINA_LINES) — 녹음된 줄(`mn_*` 75개)만 목소리, 나머지 123줄은 글만.
- **문서 8종**(UNVOICED_NOTES) — 낭독 없음.
- **출처 불명 방송 9줄**(`sg_sg_*`) — 구역 연출 글만.
- **폐기된 귀신 효과음 7종** — whisper · ghostLaugh · ghostGiggle · ghostSob · ghostWhisper · ghostDrag · ghostBreath 는 함수만 남고 비어 있다.
- **180 Hz 고역 통과** — 목소리 외 버스는 180 Hz 아래를 자른다(tests/lowFrequencyAudio.test.mjs). 추격 저음(52/48 Hz) · heartWall 은 사실상 안 들린다.
- **문서 낭독은 문서를 닫으면 멈춘다.**

## 6. 대본이 녹음과 달라진 줄 (재녹음)

방송실이 3층 → 4층으로 바뀐 4줄(`phone1` · `tape2` · `l_findMina_j` · `l_findMina_s`)과 테이프 2줄(`mtape_2` · `mtape_6`). 지금은 **옛 녹음이 그대로 나온다**(글은 4층, 목소리는 3층). 목록은 아래 표와 `docs/vo_redub.json`.

`nv_*`(증언) · `news_rep` 낭독은 문서 글의 요약 녹음이라 글과 다른 것이 정상이다.

## 7. 확인하지 못한 것

- 실제 브라우저의 자동재생 정책(헤드리스는 플래그 없이도 재생됨) — 잠금 해제 수정은 코드로만 확인.
- Electron exe: `desktop/main.cjs` 는 autoplay 정책을 풀어 두었지만, `app://` 핸들러가 Range 를 넘기지 않아 BGM 탐색(seek)은 안 될 수 있다. 처음부터 재생 · 반복에는 지장 없을 것으로 보이나 exe 로 돌려 보지 못했다.
- 실제 GitHub Pages, iOS Safari, 블루투스 출력 지연.
- 귀로 듣는 품질(음량 균형 · 발음). 여기서는 "재생이 시작됐는가"만 쟀다.
- 새 녹음은 만들지 않았다.

## 8. 다시 만들기

```
python3 -m http.server 8913 &
E2E_ONLY=audio AUDIO_DUMP=/tmp/audio_dump.json GAME_URL=http://127.0.0.1:8913/index.html node tests/e2e.mjs
node tools/vo-audit.mjs /tmp/audio_dump.json
node --test tests/audioRefs.test.mjs
```

## 9. 더빙 전체 표

<!-- VO-TABLE:BEGIN -->
생성: `node tools/vo-audit.mjs` (E2E_ONLY=audio 실행 결과 기준). 손으로 고치지 않는다.

### 집계

| 구분 | 줄 수 |
|---|---:|
| 게임에 등록된 더빙 id | 769 |
| 녹음 파일(voice/*.mp3) | 723 |
| 상태 OK | 620 |
| 상태 OK(증언) | 0 |
| 상태 대본 변경 | 6 |
| 상태 녹음 없음 | 18 |
| 상태 재생 실패 | 0 |
| 상태 미사용 | 58 |
| 상태 미참조 | 67 |
| 등록 id 없이 글로만 나오는 말(녹음한 적 없음) | 207 |
| **재녹음 · 새 녹음 필요 (docs/vo_redub.json)** | **231** |

### 화자별 재녹음 · 새 녹음 수와 ElevenLabs 음성

| 화자 | 대본 변경 | 녹음 없음 | voice_id (voice/manifest.json generation · 모델) |
|---|---:|---:|---|
| 민아 (mina) | 2 | 92 | `5I7B1di44aCL15NkP0jn` (eleven_v4, 66줄) |
| 서연 (seoyeon) | 2 | 58 | `O2KReOFLpoR65nz6C9Se` (eleven_v4, 175줄) |
| 지훈 (jihun) | 1 | 57 | `HrAPO433QYkPmU4F4CHw` (eleven_v4, 175줄) |
| 내레이션 (narrator) | 0 | 9 | `8G6jifm9f1BhHXadvwOt` (eleven_v4, 75줄) |
| 출처 불명 방송 (ghost) | 0 | 9 | 기록 없음 |
| 경비원 박종철 (guard) | 1 | 0 | `UmYoqGlufKxhJ6NCx5Mv` (eleven_v4, 28줄) |

### 전체 화자 → voice_id

| 화자 | voice_id | 줄 수 |
|---|---|---:|
| 미술교사 (artTeacher) | `ZJCNdZEjYwkOElxugmW2` | 1 |
| 학급 증언 (classRep) | `m3gJBS8OofDJfycyA2Ip` `O2KReOFLpoR65nz6C9Se` `u5V9D9qTP25lmjepYOSC` `QPFsEL6IBxlT15xfiD6C` `T6CkalnggsFZDOXwglLf` `5n5gqmaQi9Ewevrz7bOS` `C0l1SX0ePHQUHLr8V8dF` `ajfBUI2mmJMjvf2H6Yw7` `wf0zZlKrRqrI37otTqRS` `zgDzx5jLLCqEp6Fl7Kl7` | 10 |
| 조리실장 (cook) | `0oqpliV6dVSr9XomngOW` | 2 |
| 상담교사 (counselor) | `oxjV6KVVajggAI4msV3d` | 2 |
| 119 상황실 (dispatcher) | `nNTkFJj9NHSRZIngrG19` | 8 |
| 사감 (dormMother) | `0oqpliV6dVSr9XomngOW` | 3 |
| 전기 기사 (electrician) | `TRO4gatqxbbwLXHLDLSk` | 3 |
| 이수아 (friend) | `CZ86sooijZ9CfwhGGEY5` | 6 |
| 서다은 (friend2) | `j3SYRikKBpDmPJsvd1rf` | 11 |
| 경비원 박종철 (guard) | `UmYoqGlufKxhJ6NCx5Mv` | 28 |
| 윤하늘 (haneul) | `1BZBO072RKJTzZcDjRox` | 11 |
| 교무부장 (headTeacher) | `4JJwo477JUAx3HV0T7n7` | 14 |
| 담임 정은수 (homeroom) | `UqW1DivwFt1NwUMSGnTn` | 15 |
| 환경미화원 (janitor) | `tULcEaBAIILEj8JcgzPa` | 3 |
| 지훈 (jihun) | `HrAPO433QYkPmU4F4CHw` | 175 |
| 이준호 (junho) | `Ir7oQcBXWiq4oFGROCfj` | 13 |
| 사서 (librarian) | `sf8Bpb1IU97NI9BHSMRf` | 10 |
| 민아 (mina) | `5I7B1di44aCL15NkP0jn` | 66 |
| 엄마 (mom) | `9cino9hfS3ougiPeFvp1` | 11 |
| 하늘 어머니 (mother) | `tbMC7ogaglVnkFQgUOta` | 4 |
| 음악교사 (musicTeacher) | `ETPP7D0aZVdEj12Aa7ho` | 1 |
| 내레이션 (narrator) | `8G6jifm9f1BhHXadvwOt` | 75 |
| 보건교사 (nurse) | `fO7cRyAPqxprQ3ZaVbnt` | 5 |
| 교내 방송 (pa) | `6wIijutElRjsgwLbECzl` | 13 |
| 구급대 (paramedic) | `M7AHsCtFdpWTIL58I3ap` | 1 |
| 체육부장 (peTeacher) | `4tLzQecqf3Jg3zct76Fm` | 9 |
| 112 상황실 (police) | `M7AHsCtFdpWTIL58I3ap` | 5 |
| 교장 (principal) | `kiVK4omWhBQ9AzwcaRq7` | 11 |
| 기자 한진우 (reporter) | `J3IV02ZzZmojOIQbmpu0` | 14 |
| 과학부장 (scienceTeacher) | `l6fNdLYgoqjfTIPUeFc9` | 9 |
| 서연 (seoyeon) | `O2KReOFLpoR65nz6C9Se` | 175 |
| 매점 아주머니 (snackLady) | `VFNaRkx6q2IQZn2mmwwg` | 3 |
| 교감 (vicePrincipal) | `sQ3a15DhENXU8pKTHlcc` | 1 |
| 상담교사 (witness_counselor) | `CZ86sooijZ9CfwhGGEY5` | 1 |
| 보건교사 (witness_nurse) | `UvgKIGQwdeBJcpRJvb3P` | 1 |
| 교장 (witness_principal) | `kiVK4omWhBQ9AzwcaRq7` | 1 |
| 과학부장 (witness_science) | `l6fNdLYgoqjfTIPUeFc9` | 2 |

### 재녹음이 필요한 줄 — 대본 변경 (화면 글 ≠ 녹음)

| id | 화자 | 지금 화면 글 | 녹음된 글 | 파일 |
|---|---|---|---|---|
| phone1 | 민아 | ……들려? 나 지금 4층 방송실 근처야. 방금 스피커에서 그 방송이 또 나왔어. 누가 방송실 장비를 쓰고 있는 거야. 확인해 볼게. | ……들려? 나 지금 3층 방송실 근처야. 방금 스피커에서 그 방송이 또 나왔어. 누가 방송실 장비를 쓰고 있는 거야. 확인해 볼게. | voice/phone1.mp3 |
| tape2 | 민아 | ……누구든 이 테이프를 들으면 제발 도와줘. 지금 4층 방송실이야. 장비실 문이 뒤에서 잠겨서 안 열려. 발목을 다쳐서 움직이기도 힘들어. 아까 복도에서 발소리가 났는데, 누군지 몰라서 소리를 못… | ……누구든 이 테이프를 들으면 제발 도와줘. 지금 3층 방송실이야. 장비실 문이 뒤에서 잠겨서 안 열려. 발목을 다쳐서 움직이기도 힘들어. 아까 복도에서 발소리가 났는데, 누군지 몰라서 소리를 못… | voice/tape2.mp3 |
| l_findMina_j | 지훈 | 민아는 4층 방송실 안쪽 장비실에 갇혀 있을 거야. 어서 가 보자. | 민아는 3층 방송실 안쪽 장비실에 갇혀 있을 거야. 어서 가 보자. | voice/l_findMina_j.mp3 |
| l_findMina_s | 서연 | 민아 선배는 4층 방송실 장비실에 있어… 이제 선배를 데리러 가야 해! | 민아 선배는 3층 방송실 장비실에 있어… 이제 선배를 데리러 가야 해! | voice/l_findMina_s.mp3 |
| mtape_2 | 경비원 박종철 | 순찰 일지, 밤 열한 시 사십 분. 정전 직전에 펌프실 쪽에서 문 두드리는 소리가 났어유. 열쇠는 교무부장이 가져갔다고 혔고요. 본관과 별관 연결통로 방화문은 닫아 둬요. 그 그림자는 손전등을 비… | 순찰 일지, 밤 열한 시 사십 분. 정전 직전에 펌프실 쪽에서 문 두드리는 소리가 났어유. 열쇠는 교무부장이 가져갔다고 혔고요. 본관과 별관 연결통로 방화문은 닫아 둬요. | voice/mtape_2.mp3 |
| mtape_6 | 서연 | 이 녹음을 듣는다면 우리 길이 엇갈린 거야. 정문까지 가 봤는데 개폐기에 전원이 안 들어와. 증거만 모아서는 안 돼. 열두 개의 명찰에 적힌 이름을 모두 찾아 줘. 하늘 선배도, 그날 남겨진 사람… | 민아의 취재 녹음. 열두 개의 명찰이 있어. 그날 밤 학교에 남아 있던 열두 명 거야. 명찰 주인들의 증언을 다 모으면, 학교가 지운 그 밤을 처음부터 끝까지 다시 맞출 수 있어. 하늘 선배도, … | voice/mtape_6.mp3 |

### 녹음한 적 없는 줄

| id | 화자 | 화면 글 | 어디서 나오나 |
|---|---|---|---|
| note_n_timer | 내레이션 | 민아가 갇혀 있던 방송실 장비실 선반 — 먼지 하나 없는 카세트 데크와 기계식 예약 타이머가 23:40에 맞춰져 있다. 타이머 뒷면 매직 글씨: 「하늘아, 올해… | 등록된 대사(녹음 파일 없음) |
| note_nx_ups | 내레이션 | [한빛전기 — 작업 확인서 No. 98-0417] 현장: 서린고 본관 4층 방송실 · 작업일 1998. 9. 28 내용: 방송실 무정전 전원장치(UPS) 축전지… | 등록된 대사(녹음 파일 없음) |
| note_nx_diary98 | 내레이션 | [1998년 10월 12일 밤 — 수아] 10시 반. 겁만 주자고 한 건 나였다. 준호 선배가 문을 잠그고, 열쇠를 들고 교무실 쪽으로 갔다. 10시 50분. … | 등록된 대사(녹음 파일 없음) |
| note_nx_slip | 내레이션 | 공책을 찢어 접은 쪽지. 펌프실 철문 아래 틈에 끼어 물에 번져 있다. 「하늘아, 딱 10분만! 준호 선배가 금방 열어 줄 거야. 끝나면 떡볶이 내가 쏠게 — … | 등록된 대사(녹음 파일 없음) |
| note_nx_paper08 | 내레이션 | [서현고 소식 제87호 · 2008년 9월 22일 — 방송부 기획 연재 ①] 「폐교된 서린고, 해마다 10월 12일 밤 11시 40분에 울리는 하교 방송」 — … | 등록된 대사(녹음 파일 없음) |
| note_nx_memo08 | 내레이션 | [2008. 10. 8 — 서현고 방송부 지도교사 → 민아] 서린고 취재 기획안은 반려한다. 폐교 건물은 교육청 관리 구역이고, 정문 경비실은 1999년 봄부터… | 등록된 대사(녹음 파일 없음) |
| note_nx_cam1 | 내레이션 | [REC ● 2008.10.09 23:38:12 — 화면 녹취] 손전등 빛이 흔들리는 복도. 민아의 숨소리. “지금 23시 38분. 전기는 다 끊겼어요.” 23… | 등록된 대사(녹음 파일 없음) |
| note_nx_cam2 | 내레이션 | [REC ● 2008.10.09 23:51:47 — 화면 녹취] 방송실 문 유리창에 렌즈를 댄다. 안쪽 장비실, 카세트 데크의 타이머 램프가 초록색으로 깜빡인다… | 등록된 대사(녹음 파일 없음) |
| note_nx_guard98 | 내레이션 | [경비 수첩 — 1998. 10. 12 야간 · 볼펜 메모] 23:05 본관 지하 쪽 학생 소리 — 무전 1회. 응답 없음. 23:20 정전. 비상등 안 들어옴… | 등록된 대사(녹음 파일 없음) |
| sg_sg_class | 출처 불명 방송 | 다들... 여기 있어... 내 자리 지우지 마... | 등록된 대사(녹음 파일 없음) |
| sg_sg_corr | 출처 불명 방송 | 집에 갈 시간이 지났는데... | 등록된 대사(녹음 파일 없음) |
| sg_sg_toilet | 출처 불명 방송 | 거울 속에... 내가 안 보여... | 등록된 대사(녹음 파일 없음) |
| sg_sg_stairs | 출처 불명 방송 | 위층엔... 아무도 없어... | 등록된 대사(녹음 파일 없음) |
| sg_sg_art | 출처 불명 방송 | 빨간색이... 아직 부족해... | 등록된 대사(녹음 파일 없음) |
| sg_sg_music | 출처 불명 방송 | 피아노... 같이 칠래...? | 등록된 대사(녹음 파일 없음) |
| sg_sg_gym | 출처 불명 방송 | 체육 시간... 끝났어...? | 등록된 대사(녹음 파일 없음) |
| sg_sg_roof | 출처 불명 방송 | 아래에서... 누가 내 이름을 불렀어... | 등록된 대사(녹음 파일 없음) |
| sg_sg_pool | 출처 불명 방송 | 물이... 아직도 차가워... | 등록된 대사(녹음 파일 없음) |
| mn_hint_where | 민아 | {} 쪽이 계속 마음에 걸려. 같이 가 보자. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_hint_main | 민아 | 지금 할 일이라… "{}" 말이지? 천천히 해 봐. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_react_room_0 | 민아 | {}… 여기도 조심해서 보자. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_react_room_1 | 민아 | {}. 그날 밤에도 여길 지나갔었어. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_notice_0 | 민아 | 저기… {} 좀 봐. 그냥 지나치면 안 될 것 같아. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_notice_1 | 민아 | {}… 아까부터 눈에 걸려. 한번 살펴볼래? | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_radio_hint_where_j | 지훈 | {} 쪽부터 다시 봐. 거기서 막힌 것 같아. | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_radio_hint_where_s | 서연 | {} 쪽부터 다시 봐. 거기서 막힌 것 같아. | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_radio_hint_main_j | 지훈 | 지금 할 일은… "{}" 맞지? 서두르지 말자. | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_radio_hint_main_s | 서연 | 지금 할 일은… "{}" 맞지? 서두르지 말자. | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_radio_where_j | 지훈 | 지금 {} 맞지? 거기선 서두르지 마. | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_radio_where_s | 서연 | 지금 {} 맞지? 거기선 서두르지 마. | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_mutter_0 | 민아 | …발소리, 우리 둘 것만 맞지? | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_mutter_1 | 민아 | 하늘 언니 방송 원고, 내가 아직 외우고 있어. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_mutter_2 | 민아 | 여기 말고 B1… 거기가 끝이야. 알잖아. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_mutter_3 | 민아 | 조금만 천천히 가. 숨이 차. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_mutter_4 | 민아 | 정문 경비실 아저씨… 그날 밤 다 들었대. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_mutter_5 | 민아 | 손전등 꺼지면 말해. 내 거 아직 남았어. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_mutter_6 | 민아 | 증거 다 모이면, 방송실 콘솔 내가 같이 잡아 줄게. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_mutter_7 | 민아 | 복도가 이렇게 길었나. 낮에는 몰랐어. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_mutter_8 | 민아 | 창밖에 비 소리… 그날도 이랬어. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_mutter_9 | 민아 | 괜찮아. 나 아직 버틸 만해. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_exam_cabinet | 민아 | 서랍 속은 다 그대로네. 누가 일부러 안 치운 것 같아. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_exam_screen | 민아 | 화면 속 소리… 그 시절 그대로야. 소름 돋아. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_exam_pc | 민아 | 게시판 글은 지워도 기록은 남아. 언니가 늘 그랬어. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_exam_phone | 민아 | 아무도 안 받네. 그날 밤에도 그랬을까. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_exam_wall | 민아 | 누가 남긴 글씨야? 글씨체, 어디서 본 것 같은데. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_exam_any_0 | 민아 | 그거, 내가 단서 보드에 붙여 둘게. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_exam_any_1 | 민아 | 작은 거라도 놓치지 말자. 다 이어질지도 몰라. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_exam_any_2 | 민아 | 음… 이건 기억해 두자. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_exam_event | 민아 | 방금 그거… 너도 봤지? 나만 본 거 아니지? | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_exam_link | 민아 | 잠깐, 이거 아까 본 {} 얘기랑 이어져. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_board_contra_0 | 민아 | 이상해. {} 얘기가 서로 안 맞아. 누군가 거짓말을 했어. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_board_contra_1 | 민아 | 단서 보드 봐. {} 쪽 기록이 앞뒤가 안 맞아. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_board_sugg | 민아 | 보드에 {} 얘기가 자꾸 나와. 우리 아직 거긴 안 가 봤잖아. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_sound_look | 민아 | 방금 그 소리… 들었어? | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_idle_sit | 민아 | 다리 아파. 잠깐 앉아 있을게, 다 보면 불러. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_idle_phone | 민아 | …여긴 신호가 안 잡혀. 시간만 보는 거야. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_sep_found | 민아 | 아, 여기 있었구나. 놓친 줄 알았잖아. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_radio_banter0_a_j | 지훈 | 민아 옆에 있지? 안부 좀 전해 줘. | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_radio_banter0_a_s | 서연 | 민아 옆에 있지? 안부 좀 전해 줘. | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_banter0_m | 민아 | 들려. 나 괜찮아. 걱정은 고마워. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_radio_banter0_b_j | 지훈 | 둘 다 잘 있어. 금방 끝낼게. | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_radio_banter0_b_s | 서연 | 둘 다 잘 있어. 금방 끝낼게. | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_radio_banter1_a_j | 지훈 | 거기 너무 조용하다. 둘이 싸운 거 아니지? | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_radio_banter1_a_s | 서연 | 거기 너무 조용하다. 둘이 싸운 거 아니지? | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_banter1_m | 민아 | 싸울 기운도 없어. 발소리 듣느라 바빠. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_radio_banter1_b_j | 지훈 | 조용한 게 나아. 들어야 할 게 많거든. | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_radio_banter1_b_s | 서연 | 조용한 게 나아. 들어야 할 게 많거든. | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_radio_banter2_a_j | 지훈 | 끝나면 떡볶이 먹으러 가자. 셋이서. | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_radio_banter2_a_s | 서연 | 끝나면 떡볶이 먹으러 가자. 셋이서. | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_banter2_m | 민아 | …좋아. 언니가 좋아하던 집 알아. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_radio_banter2_b_j | 지훈 | 약속했다. 그러니까 조심해서 가자. | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_radio_banter2_b_s | 서연 | 약속했다. 그러니까 조심해서 가자. | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_radio_banter3_a_j | 지훈 | 민아한테 물어봐. 방송부 비밀 통로 같은 거 없냐고. | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_radio_banter3_a_s | 서연 | 민아한테 물어봐. 방송부 비밀 통로 같은 거 없냐고. | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_banter3_m | 민아 | 그런 게 있었으면 벌써 나갔지. 장난 그만해. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_radio_banter3_b_j | 지훈 | …농담 맞아. 긴장 좀 풀자고. | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_radio_banter3_b_s | 서연 | …농담 맞아. 긴장 좀 풀자고. | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_item_key_see | 민아 | 열쇠네. 고리에 붙은 이름표부터 봐. 어디 문인지 적혀 있을 거야. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_key_use | 민아 | 이 열쇠가 맞는 문, 우리가 지나온 길에 있었던 것 같아. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_key_how | 민아 | 잠긴 문 앞에서 그냥 지나치지 말고, 하나씩 다 대 봐. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_doc_see | 민아 | 종이 냄새… 누가 일부러 남겨 둔 기록 같아. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_doc_use | 민아 | 여기 적힌 장소, 단서 보드에 있는 거랑 겹치지 않아? | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_doc_how | 민아 | 날짜랑 이름만 따로 떼어서 봐. 다른 기록이랑 맞춰 보면 보일 거야. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_media_see | 민아 | 녹음이나 영상은 거짓말을 안 해. 끝까지 들어 봐야 해. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_media_use | 민아 | 이건 틀 수 있는 기계가 있는 곳으로 가져가야 할 것 같아. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_media_how | 민아 | 방송 장비 쪽이야. 전원부터 살아 있는지 봐. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_power_see | 민아 | 배터리다. 이런 건 아끼지 말고, 필요한 데 써. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_power_use | 민아 | 불이 꺼진 장치가 어디 있었는지 떠올려 봐. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_power_how | 민아 | 손전등이 약하면 소지품에서 바로 합쳐도 돼. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_care_see | 민아 | 그건 아껴 둬. 다쳤을 때 쓰는 거야. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_care_use | 민아 | 숨이 차거나 어지러우면 참지 말고 써. 나 기다려 줄 수 있어. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_tool_see | 민아 | 이런 건 혼자선 쓸모없어 보여도, 뭔가랑 합치면 달라져. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_tool_use | 민아 | 손이 안 닿던 데, 열리지 않던 데… 거기서 써 볼 수 있지 않을까? | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_tool_how | 민아 | 소지품 창에서 다른 물건이랑 하나씩 맞춰 봐. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_story_see | 민아 | 그거… 그날 밤이랑 이어진 물건이야. 잘 갖고 있어. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_story_use | 민아 | 언젠가 이걸 꺼내 보여 줘야 할 순간이 올 거야. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_again | 민아 | 아까 보여 준 거잖아. 잘 챙기고 있지? | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_necklace | 민아 | …내가 준 목걸이. 아직 하고 다녔구나. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_nametag | 민아 | 하늘 언니 명찰… 이름을 제대로 불러 줄 날이 와야 해. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_camcorder | 민아 | 내 캠코더… 그날 찍은 거, 너도 봤지? 끝까지 봐 줘. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_keypiece | 민아 | 증거 조각이야. 다섯 개가 다 모여야 이야기가 돼. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_gatekey | 민아 | 다 엮었구나… 이제 이걸로 나갈 수 있어. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_fuse_use | 민아 | 퓨즈는 전기실이지. 지하 어딘가에 빈 자리가 있을 거야. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_hook_use | 민아 | 이거면 물 근처, 손 안 닿는 데도 건질 수 있겠다. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_mop_use | 민아 | 자루만으론 부족해. 끝에 걸 만한 걸 찾아서 묶어 봐. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_emBattery_use | 민아 | 비상등용이네. 지하 쪽, 불이 꺼져 있던 데 기억나? | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_tapeTrio_use | 민아 | 반주 테이프는 방송실 데스크에서 틀어야 해. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_bookHome_use | 민아 | 빌린 책은 돌려줘야지. 도서실에 반납하는 데가 있었어. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_letterT_use | 민아 | 부치지 못한 편지라… 부칠 수 있는 걸 같이 찾아보자. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_valve_use | 민아 | 밸브 핸들이면 물을 다루는 곳이야. 수영장 근처 기계실 같은 데. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_booth_use | 민아 | 체육관 위쪽에 방송 부스가 있었지. 거기 문 아닐까? | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_eqKey_use | 민아 | 방송실 안쪽, 장비실 문이 잠겨 있었잖아. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_item_acid_use | 민아 | 조심해서 들어. 녹슨 자물쇠 같은 데 쓰는 거야. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_radio_item_key_j | 지훈 | 열쇠라고? 고리에 적힌 걸 읽어 줘. 어디 문인지 같이 생각해 보자. | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_radio_item_key_s | 서연 | 열쇠라고? 고리에 적힌 걸 읽어 줘. 어디 문인지 같이 생각해 보자. | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_radio_item_doc_j | 지훈 | 기록이면 날짜부터 불러 줘. 다른 데서 본 거랑 맞을지도 몰라. | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_radio_item_doc_s | 서연 | 기록이면 날짜부터 불러 줘. 다른 데서 본 거랑 맞을지도 몰라. | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_radio_item_media_j | 지훈 | 테이프? 틀 수 있는 기계가 있는 데로 가져가 봐. | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_radio_item_media_s | 서연 | 테이프? 틀 수 있는 기계가 있는 데로 가져가 봐. | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_radio_item_power_j | 지훈 | 배터리 아끼지 마. 꺼진 장치 생각나는 데 없어? | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_radio_item_power_s | 서연 | 배터리 아끼지 마. 꺼진 장치 생각나는 데 없어? | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_radio_item_care_j | 지훈 | 다쳤으면 바로 써. 무리하지 말고. | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_radio_item_care_s | 서연 | 다쳤으면 바로 써. 무리하지 말고. | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_radio_item_tool_j | 지훈 | 그거 하나로는 애매하네. 가진 거랑 합쳐 봐. | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_radio_item_tool_s | 서연 | 그거 하나로는 애매하네. 가진 거랑 합쳐 봐. | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_radio_item_story_j | 지훈 | …그건 꼭 지켜. 나중에 꼭 필요할 거야. | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_radio_item_story_s | 서연 | …그건 꼭 지켜. 나중에 꼭 필요할 거야. | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_radio_busy_j | 지훈 | (통화 중 — 끝나면 바로 연결) | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_radio_busy_s | 서연 | (통화 중 — 끝나면 바로 연결) | 무전 · 동행 답 (npcMind.js MINA_LINES) |
| mn_decor_trophy | 민아 | 트로피가 잔뜩이네. 상 받은 날은 다들 웃었겠지. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_decor_motto | 민아 | 급훈… 성실과 책임. 그날 밤 어른들은 그걸 안 지켰어. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_decor_photo | 민아 | 옛날 사진들… 이 중에 언니 얼굴이 있을까 봐 무서워. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_decor_timetable | 민아 | 시간표 그대로네. 내일 수업이 있을 것처럼. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_decor_broken | 민아 | 부서진 채로 그냥 뒀네. 아무도 치울 생각을 안 했나 봐. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_decor_poster | 민아 | 포스터 날짜가 다 그해에 멈춰 있어. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_decor_flag | 민아 | 태극기 액자가 조금 기울었어. 아무도 바로잡지 않았네. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_tidy_cabinet | 민아 | 문 열어 두면 자꾸 뭐가 튀어나올 것 같아서. 닫을게. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_tidy_blinds | 민아 | 밖에서 보일까 봐. 내려 둘게. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_seat_sit | 민아 | 나도 잠깐 앉을게. 다리가 후들거려. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_seat_across | 민아 | 마주 앉으니까 꼭 상담 시간 같다. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| mn_seat_up | 민아 | 가자. 나도 일어날게. | 민아 동행 대사 (npcMind.js MINA_LINES) |
| pr_start_s_0_ip | 지훈 | 서연아, 정문이 완전히 잠겼어. 이제 안에서 길을 찾는 수밖에 없어. 본관부터 가 보자. | 동행 모드 2인 대화 (partnerRadio.js PARTNER_SCENES_IP) — 무전판 녹음과 글이 달라 v482 부터 글로만 |
| pr_start_s_1_ip | 서연 | 응. 지훈아… 우리 절대 떨어지지 말자. | 동행 모드 2인 대화 (partnerRadio.js PARTNER_SCENES_IP) — 무전판 녹음과 글이 달라 v482 부터 글로만 |
| pr_start_s_2_ip | 지훈 | 걱정 마. 바로 뒤에 붙어 있을게. | 동행 모드 2인 대화 (partnerRadio.js PARTNER_SCENES_IP) — 무전판 녹음과 글이 달라 v482 부터 글로만 |
| pr_start_j_0_ip | 서연 | 지훈아, 정문이 잠겼어. 별관 쪽 창문도 보면서 본관으로 들어가자. | 동행 모드 2인 대화 (partnerRadio.js PARTNER_SCENES_IP) — 무전판 녹음과 글이 달라 v482 부터 글로만 |
| pr_start_j_1_ip | 지훈 | 알았어. 서연아, 무서우면 바로 말해. 혼자 버티지 말고. | 동행 모드 2인 대화 (partnerRadio.js PARTNER_SCENES_IP) — 무전판 녹음과 글이 달라 v482 부터 글로만 |
| pr_inside_s_0_ip | 서연 | 불이 하나도 안 켜져 있네… 손전등 하나로 버텨야겠어. | 동행 모드 2인 대화 (partnerRadio.js PARTNER_SCENES_IP) — 무전판 녹음과 글이 달라 v482 부터 글로만 |
| pr_inside_j_0_ip | 지훈 | 안이 완전히 깜깜해. 숨소리까지 울려. | 동행 모드 2인 대화 (partnerRadio.js PARTNER_SCENES_IP) — 무전판 녹음과 글이 달라 v482 부터 글로만 |
| pr_inside_j_1_ip | 서연 | 조심해… 민아 선배 마지막 메시지에 1학년 1반 얘기가 있었어. 거기부터 보자. | 동행 모드 2인 대화 (partnerRadio.js PARTNER_SCENES_IP) — 무전판 녹음과 글이 달라 v482 부터 글로만 |
| pr_cam_s_0_ip | 서연 | 지훈아! 민아 선배 캠코더야. 1학년 1반 책상 밑에 떨어져 있었어. | 동행 모드 2인 대화 (partnerRadio.js PARTNER_SCENES_IP) — 무전판 녹음과 글이 달라 v482 부터 글로만 |
| pr_cam_s_1_ip | 지훈 | 영상 남아 있어? …선배가 마지막으로 뭘 찍었는지 같이 보자. | 동행 모드 2인 대화 (partnerRadio.js PARTNER_SCENES_IP) — 무전판 녹음과 글이 달라 v482 부터 글로만 |
| pr_cam_j_0_ip | 지훈 | 서연아, 이거 민아 캠코더야. 책상 밑에 떨어져 있었어. | 동행 모드 2인 대화 (partnerRadio.js PARTNER_SCENES_IP) — 무전판 녹음과 글이 달라 v482 부터 글로만 |
| pr_cam_j_1_ip | 서연 | 선배가 그걸 두고 갔을 리가 없어… 영상 같이 확인해 보자, 지훈아. | 동행 모드 2인 대화 (partnerRadio.js PARTNER_SCENES_IP) — 무전판 녹음과 글이 달라 v482 부터 글로만 |
| pr_ch2_s_0_ip | 지훈 | 서연아, 이 경비실 일지 봐. 1998년 10월 12일 밤 기록만 찢겨 나가 있어. | 동행 모드 2인 대화 (partnerRadio.js PARTNER_SCENES_IP) — 무전판 녹음과 글이 달라 v482 부터 글로만 |
| pr_ch2_j_0_ip | 서연 | 지훈아, 여기 봐. 경비실 일지에 그날 밤 기록만 없어. 누가 찢어 갔어. | 동행 모드 2인 대화 (partnerRadio.js PARTNER_SCENES_IP) — 무전판 녹음과 글이 달라 v482 부터 글로만 |
| pr_ch4_s_0_ip | 지훈 | 서연아, 저기 별관 창 하나가 열려 있어. 교장 서고 얘기, 거기서 확인할 수 있을 것 같아. | 동행 모드 2인 대화 (partnerRadio.js PARTNER_SCENES_IP) — 무전판 녹음과 글이 달라 v482 부터 글로만 |
| pr_ch4_s_1_ip | 서연 | 같이 가 보자. 지훈아, 넌 뒤쪽 좀 살펴 줘. | 동행 모드 2인 대화 (partnerRadio.js PARTNER_SCENES_IP) — 무전판 녹음과 글이 달라 v482 부터 글로만 |
| pr_ch4_j_0_ip | 서연 | 지훈아, 방금 별관 2층에 불빛이 한 번 깜빡였어. 교장 서고가 그쪽이야. | 동행 모드 2인 대화 (partnerRadio.js PARTNER_SCENES_IP) — 무전판 녹음과 글이 달라 v482 부터 글로만 |
| pr_ch4_j_1_ip | 지훈 | 같이 가 보자. 서연아, 내 뒤에 바짝 붙어. | 동행 모드 2인 대화 (partnerRadio.js PARTNER_SCENES_IP) — 무전판 녹음과 글이 달라 v482 부터 글로만 |
| pr_ch6_s_1_ip | 서연 | …응. 떨리지만, 내가 할게. 지훈아, 옆에서 끝까지 들어 줘. | 동행 모드 2인 대화 (partnerRadio.js PARTNER_SCENES_IP) — 무전판 녹음과 글이 달라 v482 부터 글로만 |
| pr_ch6_j_0_ip | 서연 | 지훈아, 방송실 전원 들어왔어. 원고는 내가 옆에서 불러 줄게. | 동행 모드 2인 대화 (partnerRadio.js PARTNER_SCENES_IP) — 무전판 녹음과 글이 달라 v482 부터 글로만 |
| pr_mina_s_0_ip | 서연 | 지훈아! 민아 선배야… 숨은 쉬어. 살아 있어. | 동행 모드 2인 대화 (partnerRadio.js PARTNER_SCENES_IP) — 무전판 녹음과 글이 달라 v482 부터 글로만 |
| pr_mina_s_1_ip | 지훈 | 다행이다… 정말 다행이다. 선배 옆에 꼭 붙어 있자. 이제 셋이 같이 나가는 거야. | 동행 모드 2인 대화 (partnerRadio.js PARTNER_SCENES_IP) — 무전판 녹음과 글이 달라 v482 부터 글로만 |
| pr_mina_j_0_ip | 지훈 | 서연아… 민아야. 의식은 없는데, 숨은 쉬어. | 동행 모드 2인 대화 (partnerRadio.js PARTNER_SCENES_IP) — 무전판 녹음과 글이 달라 v482 부터 글로만 |
| pr_mina_j_1_ip | 서연 | 정말…? 다행이다. 지훈아, 이제 민아 선배 절대 혼자 두지 말자. | 동행 모드 2인 대화 (partnerRadio.js PARTNER_SCENES_IP) — 무전판 녹음과 글이 달라 v482 부터 글로만 |
| pr_battery_s_1_ip | 지훈 | 교실 사물함이나 교무실 서랍 같이 뒤져 보자. 건전지 하나쯤은 있을 거야. | 동행 모드 2인 대화 (partnerRadio.js PARTNER_SCENES_IP) — 무전판 녹음과 글이 달라 v482 부터 글로만 |
| ip_call_j | 지훈 | 저기, 잠깐만. | 동행 모드 호출 · 답 (partnerRadio.js IP_LINES) |
| ip_call_s | 서연 | 저기, 잠깐만. | 동행 모드 호출 · 답 (partnerRadio.js IP_LINES) |
| ip_busy_j | 지훈 | (지금은 얘기 중 — 끝나면 바로 물어본다) | 동행 모드 호출 · 답 (partnerRadio.js IP_LINES) |
| ip_busy_s | 서연 | (지금은 얘기 중 — 끝나면 바로 물어본다) | 동행 모드 호출 · 답 (partnerRadio.js IP_LINES) |
| ip_open2_j | 지훈 | 응, 왜? 뭐 찾았어? | 동행 모드 호출 · 답 (partnerRadio.js IP_LINES) |
| ip_open2_s | 서연 | 응, 왜? 뭐 찾았어? | 동행 모드 호출 · 답 (partnerRadio.js IP_LINES) |
| ip_where_j | 지훈 | 여기 {}잖아. 여기선 서두르지 말자. | 동행 모드 호출 · 답 (partnerRadio.js IP_LINES) |
| ip_where_s | 서연 | 여기 {}잖아. 여기선 서두르지 말자. | 동행 모드 호출 · 답 (partnerRadio.js IP_LINES) |
| ip_stuck_j | 지훈 | 우리 한참 같은 데만 맴돈 것 같아. 내가 아는 거 하나 말해 줄게. | 동행 모드 호출 · 답 (partnerRadio.js IP_LINES) |
| ip_stuck_s | 서연 | 우리 한참 같은 데만 맴돈 것 같아. 내가 아는 거 하나 말해 줄게. | 동행 모드 호출 · 답 (partnerRadio.js IP_LINES) |
| ip_item_key_j | 지훈 | 열쇠네? 고리에 적힌 거 같이 보자. 어디 문인지 같이 생각해 보자. | 동행 모드 호출 · 답 (partnerRadio.js IP_LINES) |
| ip_item_key_s | 서연 | 열쇠네? 고리에 적힌 거 같이 보자. 어디 문인지 같이 생각해 보자. | 동행 모드 호출 · 답 (partnerRadio.js IP_LINES) |
| ip_item_doc_j | 지훈 | 기록이면 날짜부터 보자. 다른 데서 본 거랑 맞을지도 몰라. | 동행 모드 호출 · 답 (partnerRadio.js IP_LINES) |
| ip_item_doc_s | 서연 | 기록이면 날짜부터 보자. 다른 데서 본 거랑 맞을지도 몰라. | 동행 모드 호출 · 답 (partnerRadio.js IP_LINES) |
| comp_mina_found_j | 지훈 | 민아야… 이제 됐어. 같이 나가자. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_mina_found_s | 서연 | 선배… 진짜 다행이다. 이제 같이 나가자. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_cam_j | 지훈 | 민아 캠코더야… 여기까지 왔었던 거야. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_cam_s | 서연 | 선배 캠코더… 선배가 여기까지 왔었다는 거잖아. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_key_j | 지훈 | 열쇠네. 어느 문인지 기억해 두자. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_key_s | 서연 | 열쇠다! 어디 맞는지 하나씩 대 보자. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_clue_j | 지훈 | 좋아, 하나 더 찾았어. 잘 챙겨 둬. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_clue_s | 서연 | 그거 뭐야? 나도 보여 줘… 잘 챙겨 두자. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_run_j | 지훈 | 서연아, 혼자 앞서가지 마! | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_run_s | 서연 | 같이 가! 혼자 뛰어가지 마! | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_dark_j | 지훈 | 서연아, 손전등 켜. 너무 어두워. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_dark_s | 서연 | 지훈아, 손전등 켜. 아무것도 안 보여. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_lowbat_j | 지훈 | 배터리 아껴. 꼭 필요할 때만 켜자. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_lowbat_s | 서연 | 배터리 얼마 안 남았지? 아껴 써. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_enter_j | 지훈 | 안이 생각보다 더 어둡다. 서연아, 내 뒤에 바짝 붙어. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_enter_s | 서연 | 안은 완전 깜깜하네… 지훈아, 천천히 가자. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_p_bcast_j | 지훈 | 방송실이다. 서연아, 여긴 네가 더 잘 알지? | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_p_bcast_s | 서연 | 방송실… 민아 선배랑 매일 오던 곳인데, 밤에 오니까 낯설다. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_p_office_j | 지훈 | 교무실이야. 서랍 하나하나 다 봐야 할 것 같아. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_p_office_s | 서연 | 교무실 서류는 함부로 섞지 말자. 순서도 단서일 수 있어. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_p_guard_j | 지훈 | 경비실이다. 근무 일지부터 찾아보자. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_p_guard_s | 서연 | 경비실… 근무 일지가 여기 있을 거야. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_p_basement_j | 지훈 | 지하다. 물 냄새가 나. 빨리 둘러보고 나가자. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_p_basement_s | 서연 | 지하는… 숨이 막혀. 오래 있고 싶지 않아. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_p_annex_j | 지훈 | 별관은 더 오래된 냄새가 나. 조심하자. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_p_annex_s | 서연 | 별관은 공기부터 다르네… 오래된 종이 냄새. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_p_stairs_j | 지훈 | 계단이야. 발밑 잘 봐. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_p_stairs_s | 서연 | 계단 조심해. 난간 잡고. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_p_class_j | 지훈 | 교실은 그대로네. 누가 막 나간 것처럼. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_p_class_s | 서연 | 책상이 그대로야… 다들 급하게 나간 것 같아. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_p_corridor_j | 지훈 | 복도 끝까지 아무것도 안 보여. 천천히 가자. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_p_corridor_s | 서연 | 복도가 이렇게 길었나… 발소리가 끝까지 울려. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_p_outside_j | 지훈 | 밖이 더 조용하네. 오히려 그게 더 신경 쓰여. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_p_outside_s | 서연 | 밖은 바람이 차다. 빨리 안으로 들어가자. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_late_j | 지훈 | 밤이 깊어지고 있어. 서두르자. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_late_s | 서연 | 벌써 시간이 이렇게 됐네… 서두르자. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_idle_j | 지훈 | 서연아, 괜찮아? 숨 좀 돌리고 가자. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| comp_idle_s | 서연 | …지훈아? 괜찮아? 잠깐 쉬었다 가도 돼. | 동행 캐릭터 혼잣말 (companion.js REMARKS) |
| mina_talk_0 | 민아 | …발소리, 우리 둘 것만 맞지? | 민아 혼잣말 (game.js MINA_TALK) |
| mina_talk_1 | 민아 | 하늘 언니 방송 원고, 내가 아직 외우고 있어. | 민아 혼잣말 (game.js MINA_TALK) |
| mina_talk_2 | 민아 | 여기 말고 B1… 거기가 끝이야. 알잖아. | 민아 혼잣말 (game.js MINA_TALK) |
| mina_talk_3 | 민아 | 조금만 천천히 가. 숨이 차. | 민아 혼잣말 (game.js MINA_TALK) |
| mina_talk_4 | 민아 | 정문 경비실 아저씨… 그날 밤 다 들었대. | 민아 혼잣말 (game.js MINA_TALK) |
| mina_talk_5 | 민아 | 손전등 꺼지면 말해. 내 거 아직 남았어. | 민아 혼잣말 (game.js MINA_TALK) |
| mina_talk_6 | 민아 | 증거 다 모이면, 방송실 콘솔 내가 같이 잡아 줄게. | 민아 혼잣말 (game.js MINA_TALK) |

### 등록된 더빙 전체 (769줄)

| id | 화자 | 화면 글 | 파일 | 길이(초) | 상태 |
|---|---|---|---|---:|---|
| intro1 | 내레이션 | 2008년 10월 12일, 오후 다섯 시 오십 분. 십 년 전 그 참사를 조용히 덮어 버린 서린고등학교 너머로 검붉은 해가 … | voice/intro1.mp3 | 11.3 | OK |
| intro2 | 내레이션 | 어젯밤, 방송부 선배 민아가 담력체험을 하겠다며 밤의 학교에 몰래 숨어 들어간 뒤 연락이 끊겼다. 함께 갔던 아이들은 모두 … | voice/intro2.mp3 | 12.6 | OK |
| intro3 | 민아 | 걱정 마, 촬영만 끝내고 바로 나갈게. 그런데 좀 이상해. 전기도 다 끊긴 학교인데, 복도 끝 스피커에서 자꾸 지직거리는 소… | voice/intro3.mp3 | 14.4 | OK |
| intro4 | 내레이션 | 십 년 전 오늘 밤, 이 학교에서 한 아이가 사라졌다. 그리고 해마다 10월 12일 밤 열한 시 사십 분이면, 학교 스피커에… | voice/intro4.mp3 | 12.9 | OK |
| cam1 | 민아 | ……녹화 돌아가지? 여긴 본관 1층, 1학년 1반 교실이야. 같이 온 애들은 무섭다고 먼저 복도로 나갔는데, 칠판에 다시 여… | voice/cam1.mp3 | 21.6 | OK |
| phone1 | 민아 | ……들려? 나 지금 4층 방송실 근처야. 방금 스피커에서 그 방송이 또 나왔어. 누가 방송실 장비를 쓰고 있는 거야. 확인해… | voice/phone1.mp3 | 10.5 | 대본 변경 |
| phone2 | 민아 | 지하, 지하 펌프실이야. 십 년 전에 하늘 선배가 갇혔던 곳. 거기 그날 밤 증거가 아직 남아 있어. 폴리스라인 안쪽을 봐. | voice/phone2.mp3 | 9.0 | OK |
| phone3 | 민아 | ……배터리가 얼마 안 남았어. 열한 시 사십 분이 되면 그 방송이 또 나올 거야. 그 전에 방송실로 와 줘. 누가 트는 건지… | voice/phone3.mp3 | 9.6 | OK |
| pa1 | 교내 방송 | 교내 방송입니다. 모두 교실로 돌아가세요. 다시 한 번 알립니다. 모두, 교실로, 돌아가세요. | voice/pa1.mp3 | 7.6 | OK |
| ghThanks | 하늘 어머니 | ……방송, 들었어요. 십 년 동안 우리 하늘이 이름을 제대로 불러 준 사람이 아무도 없었어요. 고마워요. 정말, 고마워요. | voice/ghThanks.mp3 | 11.0 | OK |
| tape1 | 보건교사 | 열한 시 이십 분, 갑자기 본관 전체가 정전됐다. 지하 배수 펌프까지 멈췄다고 하는데, 방송부 애들 말로는 아직 3학년 윤하… | voice/tape1.mp3 | 16.7 | OK |
| tape2 | 민아 | ……누구든 이 테이프를 들으면 제발 도와줘. 지금 4층 방송실이야. 장비실 문이 뒤에서 잠겨서 안 열려. 발목을 다쳐서 움직… | voice/tape2.mp3 | 17.5 | 대본 변경 |
| tape3 | 교무부장 | 오늘 밤 지하 펌프실 건은 단순 실종 사고로 정리한다. 경찰이나 교육청에 새어 나가선 안 돼. 오늘 밤 학교에 남아 있던 우… | voice/tape3.mp3 | 23.1 | OK |
| tape4 | 윤하늘 | 아, 아, 마이크 테스트. 하나, 둘, 셋. 기념 방송 날엔 꼭 내 목소리로 마지막 하교 방송을 할 거야. 여러분, 오늘 하… | voice/tape4.mp3 | 17.4 | OK |
| endTrue | 내레이션 | 그날 밤, 서린고 스피커에서 학교가 십 년 동안 숨겨 온 진실이 흘러나갔다. 민아를 부축해 정문을 나서는 두 사람의 등 뒤,… | voice/endTrue.mp3 | 14.4 | OK |
| endNormal | 내레이션 | 무거운 철문이 등 뒤에서 다시 닫혔다. 진실은 이번에도 서랍 속에 남았고, 이듬해 10월 12일 밤에도 스피커에서는 같은 방… | voice/endNormal.mp3 | 11.5 | OK |
| endBad | 내레이션 | 아무도 그 밤의 기록을 꺼내지 못했다. 십 년 전과 똑같이, 아침이 되어서야 구급차가 학교에 도착했다. | voice/endBad.mp3 | 8.7 | OK |
| l_arrive_j | 지훈 | 민아야… 정말 이 밤에 학교 안으로 숨어 들어간 거야? 조금만 기다려, 내가 꼭 찾아낼게. | voice/l_arrive_j.mp3 | 6.7 | OK |
| l_arrive_s | 서연 | 민아 선배… 아직 이 안에 있는 거죠? 무섭지만, 내가 꼭 데리고 나올게요. | voice/l_arrive_s.mp3 | 6.5 | OK |
| l_gate_j | 지훈 | 정문 철문이 저절로 닫히면서 잠겨 버렸어… 야간 자동 잠금인가 봐. 민아를 찾고 이 학교가 숨긴 5대 비밀 증거를 다 밝혀내… | voice/l_gate_j.mp3 | 10.7 | OK |
| l_gate_s | 서연 | 정문이 저절로 닫히면서 잠겨 버렸어… 야간 자동 잠금이야. 이제 선배를 찾고 이 학교가 은폐한 비밀 증거들을 모으는 수밖에 … | voice/l_gate_s.mp3 | 9.2 | OK |
| l_inside_j | 지훈 | 공기가 얼음장처럼 차가워… 내 숨소리까지 복도에 울릴 것 같아. | voice/l_inside_j.mp3 | 5.1 | OK |
| l_inside_s | 서연 | 안은 숨소리까지 들릴 만큼 고요해… 먼저 1학년 1반 교실부터 찾아보자. | voice/l_inside_s.mp3 | 6.2 | OK |
| l_camFound_j | 지훈 | 민아 캠코더다! 바닥에 떨어져 있었어… 아직 마지막 녹화 파일이 남아 있어. | voice/l_camFound_j.mp3 | 5.9 | OK |
| l_camFound_s | 서연 | 선배 캠코더야! 다행이다, 배터리가 남아서 마지막 녹화 파일을 볼 수 있어. | voice/l_camFound_s.mp3 | 6.1 | OK |
| l_afterCam_j | 지훈 | 민아가 마지막으로 향한 곳은 복도 끝 교무실이야. 거기부터 확인해 보자. | voice/l_afterCam_j.mp3 | 4.8 | OK |
| l_afterCam_s | 서연 | 교무실… 선배가 마지막으로 들어간 곳이야. 거기에 분명 단서가 있을 거야. | voice/l_afterCam_s.mp3 | 5.5 | OK |
| l_office_j | 지훈 | 교무회의록… 그날 밤 참사를 단순 실종으로 덮으려고 다섯 교직원이 핵심 증거와 봉인 인장을 다섯 조각으로 나눠 숨겼다고? | voice/l_office_j.mp3 | 9.6 | OK |
| l_office_s | 서연 | 학교가 그날 밤의 진실을 다섯 조각으로 쪼개 숨겼다니… 첫 번째 비밀 증거는 바로 이 교무실 금고 안에 있대! | voice/l_office_s.mp3 | 8.8 | OK |
| l_safeHint_j | 지훈 | 금고 비밀번호는 그날의 날짜 네 자리… 벽에 걸린 달력이랑 기록을 확인해 보자. | voice/l_safeHint_j.mp3 | 6.4 | OK |
| l_safeHint_s | 서연 | 비밀번호가 그날의 날짜라고 했어… 교무실 달력에 표시된 날을 찾아보자. | voice/l_safeHint_s.mp3 | 5.9 | OK |
| l_safeOpen_j | 지훈 | 10월 12일… 방송부 창립 기념 방송이 있던 그날 밤이구나. | voice/l_safeOpen_j.mp3 | 5.0 | OK |
| l_safeOpen_s | 서연 | 10월 12일… 십 년 전 그날 밤도 바로 오늘 같은 날이었어. | voice/l_safeOpen_s.mp3 | 5.3 | OK |
| l_key_j | 지훈 | 학교가 숨긴 비밀 증거 조각을 찾았어. 그날 밤의 추악한 진실이 조금씩 드러나고 있어. | voice/l_key_j.mp3 | 6.2 | OK |
| l_key_s | 서연 | 은폐된 비밀 증거 조각이야… 이 학교가 그날 밤 무슨 짓을 했는지 끝까지 밝혀낼 거야. | voice/l_key_s.mp3 | 6.3 | OK |
| l_keyLast_j | 지훈 | 다섯 번째 학교 비밀 증거 조각까지 모두 모았어! 이제 소지품에서 교장 직인 코어와 맞춰 보자. | voice/l_keyLast_j.mp3 | 6.8 | OK |
| l_keyLast_s | 서연 | 마지막 다섯 번째 비밀 증거 조각이야! 이제 소지품에서 진상 규명 기록부를 완성해 보자. | voice/l_keyLast_s.mp3 | 6.1 | OK |
| l_keyMade_j | 지훈 | 1998 서린고 진상 규명 마스터 기록부가 완성됐어! 이제 방송실에서 윤하늘 선배의 진실을 송출하고 세상에 폭로할 수 있어! | voice/l_keyMade_j.mp3 | 9.5 | OK |
| l_keyMade_s | 서연 | 드디어 서린고 진상 규명 기록부와 마스터 인장이 하나로 맞춰졌어! 이제 하늘 언니의 억울한 진실을 세상에 알릴 수 있어! | voice/l_keyMade_s.mp3 | 8.3 | OK |
| l_wake_j | 지훈 | 위층에서… 뭔가 끌리는 소리가 났어. | voice/l_wake_j.mp3 | 3.2 | OK |
| l_wake_s | 서연 | 방금… 위층에서 소리가 났어. | voice/l_wake_s.mp3 | 2.8 | OK |
| l_spotted_j | 지훈 | 누가 이쪽을 봤어. 일단 몸을 숨기자. | voice/l_spotted_j.mp3 | 2.8 | OK |
| l_spotted_s | 서연 | 누가 봤어…! 일단 숨자. | voice/l_spotted_s.mp3 | 2.4 | OK |
| l_hit_j | 지훈 | 크윽…! 여기서 멈추면 안 돼. | voice/l_hit_j.mp3 | 2.6 | OK |
| l_hit_s | 서연 | 윽…! 도망쳐야 해! | voice/l_hit_s.mp3 | 2.0 | OK |
| l_heal_j | 지훈 | 괜찮아. 아직 움직일 수 있어. | voice/l_heal_j.mp3 | 2.5 | OK |
| l_heal_s | 서연 | 조금 낫네… 계속 가자. | voice/l_heal_s.mp3 | 2.6 | OK |
| l_enrage_j | 지훈 | 기록부가 완성됐어. 이제 정문으로 가자! | voice/l_enrage_j.mp3 | 2.9 | OK |
| l_enrage_s | 서연 | 다 맞췄어… 이제 정문으로 가자! | voice/l_enrage_s.mp3 | 2.8 | OK |
| l_roof_j | 지훈 | 바람 소리뿐이야. 난간에 누가 꽃을 묶어 뒀어. | voice/l_roof_j.mp3 | 4.0 | OK |
| l_roof_s | 서연 | 바람 소리뿐이야… 난간에 누가 꽃을 묶어 뒀네. | voice/l_roof_s.mp3 | 4.7 | OK |
| l_b1_j | 지훈 | 지하… 이런 곳이 있었다니. | voice/l_b1_j.mp3 | 2.8 | OK |
| l_b1_s | 서연 | 지하…? 이런 곳이 있었다니. | voice/l_b1_s.mp3 | 3.0 | OK |
| l_gym_j | 지훈 | 불 꺼진 체육관… 바닥에 농구공 하나가 굴러다녀. | voice/l_gym_j.mp3 | 3.9 | OK |
| l_gym_s | 서연 | 불 꺼진 체육관이야… 소리가 엄청 울려. | voice/l_gym_s.mp3 | 3.7 | OK |
| l_pool_j | 지훈 | 물을 뺀 수영장인데… 배관에서 물 새는 소리가 나. | voice/l_pool_j.mp3 | 4.3 | OK |
| l_pool_s | 서연 | 물은 다 뺐는데… 배관에서 물이 새고 있어. | voice/l_pool_s.mp3 | 3.6 | OK |
| l_cafe_j | 지훈 | 식판이 그대로다. 방금까지 누가 있었던 것처럼. | voice/l_cafe_j.mp3 | 4.0 | OK |
| l_cafe_s | 서연 | 식판이 그대로야… 방금까지 누가 있었던 것처럼. | voice/l_cafe_s.mp3 | 4.4 | OK |
| l_piano_j | 지훈 | 피아노 위에 악보가 펼쳐져 있어. 누가 최근에 쳤나 봐. | voice/l_piano_j.mp3 | 4.0 | OK |
| l_piano_s | 서연 | 피아노 뚜껑이 열려 있어… 누가 최근에 쳤나 봐. | voice/l_piano_s.mp3 | 4.1 | OK |
| l_doorSlam_j | 지훈 | 바람에 문이 닫혔어. 창문이 열려 있나 봐. | voice/l_doorSlam_j.mp3 | 3.6 | OK |
| l_doorSlam_s | 서연 | 바람 때문에 문이 닫혔어… | voice/l_doorSlam_s.mp3 | 2.4 | OK |
| l_stall_j | 지훈 | …누구 있어? | voice/l_stall_j.mp3 | 1.9 | OK |
| l_stall_s | 서연 | …누구 있어요? | voice/l_stall_s.mp3 | 1.6 | OK |
| l_steps_j | 지훈 | 방금 그거, 발소리였어. 우리 말고 누가 있어. | voice/l_steps_j.mp3 | 4.0 | OK |
| l_steps_s | 서연 | …방금 발소리였어. 우리 말고 누가 있어. | voice/l_steps_s.mp3 | 3.5 | OK |
| l_ball_j | 지훈 | 공이 굴러왔어. 바닥이 기울어 있나 봐. | voice/l_ball_j.mp3 | 3.3 | OK |
| l_ball_s | 서연 | 공이 굴러왔네… 바닥이 기울었나. | voice/l_ball_s.mp3 | 3.2 | OK |
| l_speakers_j | 지훈 | 스피커에서 잡음이 나. 어딘가에서 아직 전원이 들어오고 있어. | voice/l_speakers_j.mp3 | 4.7 | OK |
| l_speakers_s | 서연 | 스피커가 지직거려… 방송 장비 어딘가에 전원이 살아 있어. | voice/l_speakers_s.mp3 | 4.8 | OK |
| l_breaker_j | 지훈 | 불이 들어왔다. 근데 소리가 너무 컸어. | voice/l_breaker_j.mp3 | 3.6 | OK |
| l_breaker_s | 서연 | 불이… 들어왔어. 근데 소리가 너무 컸어. | voice/l_breaker_s.mp3 | 4.5 | OK |
| l_lure_j | 지훈 | 지금이야. 여기서 빨리 벗어나자. | voice/l_lure_j.mp3 | 2.4 | OK |
| l_lure_s | 서연 | 지금이야… 여기서 빨리 벗어나야 해. | voice/l_lure_s.mp3 | 2.9 | OK |
| l_phone_j | 지훈 | 메시지야. 신호가 약해서 이제야 들어왔나 봐. | voice/l_phone_j.mp3 | 3.8 | OK |
| l_phone_s | 서연 | 메시지…? 신호가 약해서 늦게 들어왔나 봐. | voice/l_phone_s.mp3 | 4.0 | OK |
| l_tagFound_j | 지훈 | 3학년 2반 윤하늘… 이 명찰, 십 년 동안 배수구 철망에 걸려 있었어. 아무도 찾으려 하지 않은 거야. | voice/l_tagFound_j.mp3 | 8.8 | OK |
| l_tagFound_s | 서연 | 윤하늘 선배의 명찰… 펌프실 배수구에 십 년 동안 걸려 있었어. 아무도 찾지 않았던 거야. | voice/l_tagFound_s.mp3 | 8.3 | OK |
| l_needPower_j | 지훈 | 방송을 하려면 먼저 전기를 살려야 해. | voice/l_needPower_j.mp3 | 3.2 | OK |
| l_needPower_s | 서연 | 전원이 없어… 지하 전기실 차단기부터 올려야 해. | voice/l_needPower_s.mp3 | 4.0 | OK |
| l_needTag_j | 지훈 | 방송을 해도… 누구 이름을 불러야 하지? | voice/l_needTag_j.mp3 | 3.7 | OK |
| l_needTag_s | 서연 | 누구에게 하는 방송인지… 아직 모르겠어. | voice/l_needTag_s.mp3 | 4.1 | OK |
| l_calm_j | 지훈 | …끝났어. 이제 다 알려졌어. | voice/l_calm_j.mp3 | 3.2 | OK |
| l_calm_s | 서연 | …끝났어. 이제 모두가 알게 됐어. | voice/l_calm_s.mp3 | 3.6 | OK |
| l_findMina_j | 지훈 | 민아는 4층 방송실 안쪽 장비실에 갇혀 있을 거야. 어서 가 보자. | voice/l_findMina_j.mp3 | 4.5 | 대본 변경 |
| l_findMina_s | 서연 | 민아 선배는 4층 방송실 장비실에 있어… 이제 선배를 데리러 가야 해! | voice/l_findMina_s.mp3 | 5.3 | 대본 변경 |
| l_minaFound_j | 지훈 | 민아야! 정신 차려 봐, 나야, 지훈이! 괜찮아, 이제 내가 왔어. | voice/l_minaFound_j.mp3 | 4.9 | OK |
| l_minaFound_s | 서연 | 민아 선배! 정신 차려 보세요, 저 서연이에요! 다행이다, 아직 숨을 쉬고 있어… | voice/l_minaFound_s.mp3 | 6.3 | OK |
| l_sprint_j | 지훈 | 숨이 차… 조금만 쉬자. | voice/l_sprint_j.mp3 | 2.7 | OK |
| l_sprint_s | 서연 | 하아… 숨이… | voice/l_sprint_s.mp3 | 2.4 | OK |
| l_hide_j | 지훈 | 숨죽여. 누군지 확인하기 전엔 들키면 안 돼. | voice/l_hide_j.mp3 | 3.9 | OK |
| l_hide_s | 서연 | 숨을 죽여… 누군지 먼저 봐야 해. | voice/l_hide_s.mp3 | 3.8 | OK |
| l_combineFail_j | 지훈 | 이건 서로 안 맞아. | voice/l_combineFail_j.mp3 | 2.3 | OK |
| l_combineFail_s | 서연 | 이건 같이 쓸 수 없어. | voice/l_combineFail_s.mp3 | 2.8 | OK |
| l_locked_j | 지훈 | 잠겨 있다. | voice/l_locked_j.mp3 | 1.5 | OK |
| l_locked_s | 서연 | 잠겨 있어… | voice/l_locked_s.mp3 | 1.6 | OK |
| bc_j | 지훈 | 여기는 서린고등학교 방송실입니다. 1998년 10월 12일 밤, 3학년 2반 윤하늘은 실종된 게 아닙니다. 지하 펌프실 철문… | voice/bc_j.mp3 | 21.0 | OK |
| bc_s | 서연 | 여기는 서린고등학교 방송실입니다. 1998년 10월 12일 밤, 윤하늘 선배는 사라진 게 아니에요. 지하 펌프실에 갇혀서, … | voice/bc_s.mp3 | 21.2 | OK |
| mw_j | 민아 | ……지훈아? 정말 너구나…… 장비실 문이 뒤에서 철컥 잠겨 버렸어. 선반에 올라가다 떨어져서 발목을 다쳤고, 휴대폰도 다 꺼… | voice/mw_j.mp3 | 13.2 | OK |
| mw_s | 민아 | ……서연아? 정말 네가 왔구나…… 장비실 문이 뒤에서 철컥 잠겨 버렸어. 선반에 올라가다 떨어져서 발목을 다쳤고, 휴대폰도 … | voice/mw_s.mp3 | 13.3 | OK |
| note_n1 | 이수아 | 10월 11일. 내일 밤은 방송부 창립 30주년 기념 방송 리허설. 하늘이는 방송 원고를 몇 번이나 고쳐 썼다. “기념 방송… | voice/nd_n1.mp3 | 15.1 | 미사용 — 문서는 nv_n1 로 낭독 |
| note_n2 | 보건교사 | 10월 12일 밤 11시 20분, 정전. 비상등도 켜지지 않았다. 지하에서 물 빼는 펌프가 멈췄다는 연락. 아이 하나가 아직… | voice/nd_n2.mp3 | 14.4 | 미사용 — 문서는 nv_n2 로 낭독 |
| note_n3 | 교무부장 | 1998년 10월 12일 밤 지하 펌프실 사고 경위는 대외적으로 “하교 후 단순 실종”으로 정리한다. 펌프실은 즉시 폐쇄. … | voice/nd_n3.mp3 | 34.8 | 미사용 — 문서는 nv_n3 로 낭독 |
| note_n4 | 사서 | 같은 이름이 수백 번 적혀 있다. 윤하늘. 마지막 대출일 10월 12일. 『집으로 가는 길』. 반납란은 비어 있다. | voice/nd_n4.mp3 | 10.2 | 미사용 — 문서는 nv_n4 로 낭독 |
| note_n5 | 과학부장 | 10월 12일 23:40 — 학교 전원이 내려가 있는데 방송실 앰프 한 대에 축전지 배선이 물려 있다. 장비실 선반 위 카세… | voice/nv_n5.mp3 | 20.3 | 미사용 — 문서는 nv_n5 로 낭독 |
| note_n6 | 민아 | 뒤따라오는 사람은 보이지 않았다. 내가 멈춰도 발소리는 한 걸음 더 이어졌다 — 이 학교에 나 말고 누가 있다. 기억을 믿기… | voice/nd_n6.mp3 | 13.2 | 미사용 — 문서는 nv_n6 로 낭독 |
| note_n7 | 서다은 | 방송부 아이들이 담력 체험이라며 하늘이를 지하 펌프실에 넣고 문을 잠갔다고 했다. 십 분이면 꺼내 줄 장난이었다고. 그때, … | voice/nd_n7.mp3 | 11.3 | 미사용 — 문서는 nv_n7 로 낭독 |
| note_n8 | 윤하늘 | [원고 — 3학년 2반 윤하늘] “오늘 하루도 수고 많았습니다. 모두, 집으로 돌아가세요.” ※ 기념 방송 날 내가 읽을 거… | voice/nd_n8.mp3 | 8.8 | 미사용 — 문서는 nv_n8 로 낭독 |
| note_n9 | 체육부장 | 10월 12일, 기념 방송 리허설 날 밤. 관람석 불을 끄고 나왔다. 그날 이후 체육관 야간 조명 배선은 철거되었다. ※ 기… | voice/nd_n9.mp3 | 14.6 | 미사용 — 문서는 nv_n9 로 낭독 |
| note_n10 | 체육부장 | 배수 밸브 누수 — 물을 뺀 뒤에도 배관에서 물소리가 난다. 펌프실 문은 지하 B1로 이어진다. 그날 밤 펌프실 바닥은 물에… | voice/nd_n10.mp3 | 12.0 | 미사용 — 문서는 nv_n10 로 낭독 |
| note_n11 | 경비원 박종철 | 지하 B1 점검 완료. 비상 통로는 봉인. 단, 5대 비밀 증거와 교장 직인 코어를 결합해 『서린고 진상 규명 기록부(마스터… | voice/nd_n11.mp3 | 12.8 | 미사용 — 문서는 nv_n11 로 낭독 |
| note_n12 | 내레이션 | 졸업생 명부. 3학년 2반 윤하늘 — 이름이 붉게 지워져 있다. 이름 옆에 누군가 연필로 적어 두었다: “아직 집에 못 갔어… | voice/nd_n12.mp3 | 12.8 | 미사용 — 문서는 nv_n12 로 낭독 |
| note_n13 | 매점 아주머니 | 오늘의 급식: 아무도 먹지 않았다. 식판은 매일 같은 자리에 놓여 있다. 한 명분이 모자란 채로. | voice/nd_n13.mp3 | 8.0 | 미사용 — 문서는 nv_n13 로 낭독 |
| note_n14 | 이준호 | 10월 12일 담력 체험 계획. 참가 4명. 장소: 지하 펌프실. 문 잠그는 사람: ___ …아무도 그 다음 줄을 쓰지 않았… | voice/nd_n14.mp3 | 12.4 | 미사용 — 문서는 nv_n14 로 낭독 |
| note_n15 | 민아 | 전자칠판 예약 기록 — 매년 10월 12일 23:30, 같은 교실 사진을 띄우도록 예약돼 있다. 예약 계정: JUNHO98.… | voice/nd_n15.mp3 | 13.0 | 미사용 — 문서는 nv_n15 로 낭독 |
| note_n16 | 내레이션 | 실밥이 풀린 교복 한 벌이 의자에 걸려 있다. 이름표에는 “윤”이라는 글자만 남아 있다. | voice/nd_n16.mp3 | 7.5 | 미사용 — 문서는 nv_n16 로 낭독 |
| l_needCombine_j | 지훈 | 개별 증거 조각만으론 안 돼. 먼저 소지품(Tab)에서 5대 비밀 증거와 교장 직인 코어를 합쳐 진상 규명 기록부를 완성해야… | voice/l_needCombine_j.mp3 | 9.2 | OK |
| l_needCombine_s | 서연 | 먼저 소지품(Tab)에서 다섯 개의 비밀 증거와 교장 직인 코어를 하나로 맞춰야 해. | voice/l_needCombine_s.mp3 | 6.6 | OK |
| l_minaAsleep_j | 지훈 | 숨은 쉬고 있어. 그런데 아무리 불러도… | voice/l_minaAsleep_j.mp3 | 3.8 | OK |
| l_minaAsleep_s | 서연 | 숨은 쉬어… 그런데 깨어나질 않아. | voice/l_minaAsleep_s.mp3 | 3.7 | OK |
| l_withMina_j | 지훈 | 내 어깨 잡아, 민아야. 발목 조심하고. 이번엔 다 같이 나가는 거야. | voice/l_withMina_j.mp3 | 4.8 | OK |
| l_withMina_s | 서연 | 제 어깨 잡아요, 선배. 발목 조심하고요. 이제 다 같이 집으로 돌아가요. | voice/l_withMina_s.mp3 | 5.3 | OK |
| l_needPin_j | 지훈 | 잠겨 있다. 가는 철사나 핀이라도 있으면… | voice/l_needPin_j.mp3 | 3.7 | OK |
| l_needPin_s | 서연 | 잠겼어… 머리핀 같은 게 있으면 딸 수 있을 텐데. | voice/l_needPin_s.mp3 | 4.4 | OK |
| l_pinBroken_j | 지훈 | 핀이 부러졌다. 침착하게. | voice/l_pinBroken_j.mp3 | 2.7 | OK |
| l_pinBroken_s | 서연 | 아, 부러졌어… | voice/l_pinBroken_s.mp3 | 2.0 | OK |
| l_unlocked_j | 지훈 | 열렸다. | voice/l_unlocked_j.mp3 | 1.8 | OK |
| l_unlocked_s | 서연 | 열렸다! | voice/l_unlocked_s.mp3 | 1.3 | OK |
| l_dialWrong_j | 지훈 | 아니야. 다른 숫자다. | voice/l_dialWrong_j.mp3 | 2.4 | OK |
| l_dialWrong_s | 서연 | 아니야… 다른 번호인가 봐. | voice/l_dialWrong_s.mp3 | 2.9 | OK |
| l_needHook_j | 지훈 | 저 아래 뭔가 반짝인다. 손이 닿지 않아… 갈고리가 필요해. | voice/l_needHook_j.mp3 | 5.4 | OK |
| l_needHook_s | 서연 | 배수구 안에 뭔가 있어… 손이 안 닿아. 갈고리를 만들어야 해. | voice/l_needHook_s.mp3 | 5.3 | OK |
| l_hookMade_j | 지훈 | 자루에 철사를 감았다. 이거면 걸 수 있겠다. | voice/l_hookMade_j.mp3 | 3.3 | OK |
| l_hookMade_s | 서연 | 자루에 철사를 묶었어. 이걸로 낚을 수 있을 거야. | voice/l_hookMade_s.mp3 | 3.6 | OK |
| l_needFuse_j | 지훈 | 퓨즈가 빠져 있다. 예비 퓨즈를 찾아야 해. | voice/l_needFuse_j.mp3 | 3.6 | OK |
| l_needFuse_s | 서연 | 퓨즈가 없어… 어딘가에 예비 퓨즈가 있을 거야. | voice/l_needFuse_s.mp3 | 4.6 | OK |
| l_pianoOk_j | 지훈 | 피아노 아래에서 뭔가 떨어졌다. | voice/l_pianoOk_j.mp3 | 2.4 | OK |
| l_pianoOk_s | 서연 | 피아노 밑에서… 뭔가 떨어졌어. | voice/l_pianoOk_s.mp3 | 3.0 | OK |
| l_slideOk_j | 지훈 | 그림 뒤에 뭔가 붙어 있다. | voice/l_slideOk_j.mp3 | 2.4 | OK |
| l_slideOk_s | 서연 | 그림 뒤에… 사진이 붙어 있었어. | voice/l_slideOk_s.mp3 | 3.2 | OK |
| l_breath_j | 지훈 | …숨 참아. | voice/l_breath_j.mp3 | 1.3 | OK |
| l_breath_s | 서연 | …숨 참아, 제발. | voice/l_breath_s.mp3 | 2.1 | OK |
| l_repel_j | 지훈 | 고양이였어. 놀라서 도망갔네. | voice/l_repel_j.mp3 | 2.8 | OK |
| l_repel_s | 서연 | 고양이였구나… 깜짝 놀랐네. | voice/l_repel_s.mp3 | 2.8 | OK |
| note_n17 | 과학부장 | 약품장 자물쇠 번호 바꿈 — 원주율 앞 세 자리. 잊어버리는 사람은 수학 선생님께 혼남. — 과학부 | voice/nd_n17.mp3 | 7.8 | 미사용 — 문서는 nv_n17 로 낭독 |
| note_n18 | 윤하늘 | [하교 음악 — 학교종] 솔 솔 라 라 솔 솔 미 “기념 방송 날, 피아노 반주는 내가!” — 3-2 하늘 | voice/nd_n18.mp3 | 10.6 | 미사용 — 문서는 nv_n18 로 낭독 |
| note_n19 | 사서 | 사서가 조작한 대출 기록 원본(제2비밀 증거 조각)은 데스크 잠긴 서랍에 넣고 봉인했음. 서랍 열쇠는 분실. 급하면 머리핀으… | voice/nd_n19.mp3 | 15.2 | 미사용 — 문서는 nv_n19 로 낭독 |
| note_n20 | 체육부장 | 배수구 철망 아래로 보건교사가 던진 다섯 번째 비밀 증거 조각이 빠져 있다. 손이 닿지 않는다. 긴 자루에 철사를 감아 갈고… | voice/nd_n20.mp3 | 17.6 | 미사용 — 문서는 nv_n20 로 낭독 |
| note_n21 | 교장 | [가정통신문] 10월 12일(월) 방송부 창립 30주년 기념 특별 하교 방송. 방송부원은 밤 10시부터 방송실에서 리허설을 … | voice/nd_n21.mp3 | 12.3 | 미사용 — 문서는 nv_n21 로 낭독 |
| note_n22 | 교무부장 | 우리 다섯은 1998년 10월 12일 밤의 참사를 각자의 구역에 영구히 묻는다. 교무부장 · 보건교사 · 사서 · 과학부장 … | voice/nd_n22.mp3 | 22.5 | 미사용 — 문서는 nv_n22 로 낭독 |
| note_n23 | 서다은 | “우리는 10분 만에 돌아왔어요. 그런데 펌프실 문은 이미 열려 있었고, 하늘이는 없었어요. 그래서 먼저 집에 간 줄 알았어… | voice/nd_n23.mp3 | 13.6 | 미사용 — 문서는 nv_n23 로 낭독 |
| note_n24 | 경비원 박종철 | 10.12 23:30 순찰. 지하 펌프실 문이 밖에서 잠겨 있음. 안에서 노랫소리 같은 것이 들림. (앞서 22:45경) 열… | voice/nd_n24.mp3 | 14.3 | 미사용 — 문서는 nv_n24 로 낭독 |
| note_n25 | 사서 | 하늘이가 그날 밤 『집으로 가는 길』을 빌려 갔다는 대출 기록은 내가 나중에 적었다. 시키는 대로. 집에 가는 길에 사라진 … | voice/nd_n25.mp3 | 11.7 | 미사용 — 문서는 nv_n25 로 낭독 |
| note_n26 | 사서 | 『집으로 가는 길』 — 반납일: 10월 12일 (오늘). 반납 도장이 오늘 날짜로 찍혀 있다 — 누군가 오늘 이 카드를 만졌… | voice/nd_n26.mp3 | 14.3 | 미사용 — 문서는 nv_n26 로 낭독 |
| guard1 | 경비원 박종철 | 어이, 거기 학생! 이 시간에 학교엔 왜 자꾸 기어들어 오는 겨. 해 지믄 여긴 위험혀. 올핸 또 누구 찾으러 온 모양인디,… | voice/guard1.mp3 | 11.2 | OK |
| tape5 | 교무부장 | 사실 그날 밤, 지하 펌프실 철문 열쇠는 내 주머니 속에 있었다. 준호 녀석이 장난이라며 가져온 열쇠를, 버릇 좀 고쳐 주겠… | voice/tape5.mp3 | 28.6 | OK |
| echo1 | 이수아 | 하늘아, 리허설 끝나면 떡볶이 먹으러 가자. 우리가 맨 앞에서 들을게. | voice/echo1.mp3 | 5.4 | OK |
| echo2 | 서다은 | 내일 방송, 꼭 네 목소리로 해. 약속. | voice/echo2.mp3 | 3.5 | OK |
| teacher2 | 담임 정은수 | 교감은 출석부에 결석이라고 적으라더군요. 저는 끝까지 쓰지 않았어요. 삼 년 내내, 아침마다 제일 먼저 등교하던 아이였으니까… | voice/teacher2.mp3 | 11.7 | OK |
| note_n27 | 담임 정은수 | 10월 13일. 조회 시간, 하늘이 자리가 비어 있다. 교감은 출석부에 “결석”이라 적으라 했다. 나는 끝까지 쓰지 않았다.… | voice/nd_n27.mp3 | 21.6 | 미사용 — 문서는 nv_n27 로 낭독 |
| note_n28 | 이수아 | [수아] 하늘아, 리허설 끝나면 떡볶이! 우리가 맨 앞에서 들을게 ♡ [다은] 내일 방송 꼭 네 목소리로 해. 약속. …마지… | voice/nd_n28.mp3 | 17.2 | 미사용 — 문서는 nv_n28 로 낭독 |
| note_n29 | 윤하늘 | 「4층 방송실, 밤 10시. 리허설 시작 — 늦으면 하교 방송 못 해!」 하늘의 동글동글한 글씨. 뒷면에 다른 사람의 글씨가… | voice/nd_n29.mp3 | 17.0 | 미사용 — 문서는 nv_n29 로 낭독 |
| note_nC | 내레이션 | 개인 기록. | voice/note_nC.mp3 | 1.6 | 미참조 — 코드에서 부르지 않는 녹음 |
| guardHi | 경비원 박종철 | 아직도 안 가고 뭐 허는 겨. 해 떨어지기 전에 얼른 나가유. 오늘이 무슨 날인지 알고 이러는 거여? | voice/guardHi.mp3 | 7.0 | OK |
| guardMina | 경비원 박종철 | 방송부 조끼 입은 여학생 말여? 아까 해 질 무렵에 정문으로 쑥 들어가더구먼. 내가 뒤에서 암만 불러도 못 들은 척 앞만 보… | voice/guardMina.mp3 | 10.8 | OK |
| guardPast | 경비원 박종철 | 십 년 전 오늘 밤이여. 3학년 여자애 하나가 지하 펌프실에 갇혀서 끝내 못 나왔지. 학교에선 쉬쉬허고 덮어 버렸는디, 그 … | voice/guardPast.mp3 | 18.8 | OK |
| guardGift | 경비원 박종철 | 에잉, 기어이 들어가야 쓰겄어? 자, 이거 손전등 건전지 두 개 챙겨 가유. 대신 밤 열한 시 사십 분 전엔 기필코 정문 밖… | voice/guardGift.mp3 | 11.4 | OK |
| guardBye | 경비원 박종철 | 어이쿠, 벌써 저녁 일곱 시 퇴근 시간이네. 난 이제 정문 철문 걸어 잠그고 퇴근혀야 쓰겄어! 학생도 깜깜한 데서 넘어지지 … | voice/guardBye.mp3 | 10.4 | OK |
| phone0 | 민아 | ……여보세요? 내 메시지 들려? 나 민아야. 아직 정문 앞이지? 경비실엔 아무도 없어. 지금이야, 조용히 본관으로 들어와 줘… | voice/phone0.mp3 | 14.0 | OK |
| note_q1b | 내레이션 | 10월 13일 3학년 2반 — 윤하늘: 출석. 10년 동안 비어 있던 칸에 처음으로 바른 글씨가 들어갔다. | voice/nd_q1b.mp3 | 9.2 | 미사용 — 문서는 nv_q1b 로 낭독 |
| note_q1a | 담임 정은수 | 「윤하늘 — 3년 개근에 도전!」 칸마다 별 스티커가 빼곡하다. 마지막 칸 10월 13일만 비어 있다. 귀퉁이에 연필로: 「… | voice/nd_q1a.mp3 | 14.0 | 미사용 — 문서는 nv_q1a 로 낭독 |
| note_q3b | 내레이션 | 조각을 쥐고 배수구 앞에 잠시 서 있었다. 펌프실로 이어진 물길을 오래 바라보았다. 보건교사가 이 앞에서 무엇을 빌었을지, … | voice/nd_q3b.mp3 | 12.6 | 미사용 — 문서는 nv_q3b 로 낭독 |
| note_q2b | 내레이션 | 반주 테이프 B면에는 그날 오후의 리허설 녹음이 남아 있었다. 스피커에서 세 사람의 목소리가 겹쳐 흘러나왔다. “…모두, 수… | voice/nd_q2b.mp3 | 16.8 | 미사용 — 문서는 nv_q2b 로 낭독 |
| note_q2a | 서다은 | [하늘] 기념 방송 끝 곡은 학교종! 수아가 1절, 다은이가 2절, 나는 마지막에 하교 인사. [수아] 반주 테이프는 음악실… | voice/nd_q2a.mp3 | 16.0 | 미사용 — 문서는 nv_q2a 로 낭독 |
| note_q3a | 보건교사 | 봉인 서약서에 서명한 날, 나는 내 몫의 은폐 증거 조각을 차마 보관할 수 없었다. 그날 밤 펌프실로 달려갔을 땐 이미 물이… | voice/nd_q3a.mp3 | 27.0 | 미사용 — 문서는 nv_q3a 로 낭독 |
| note_q4b | 이준호 | [세진 · 유리 · 동민] “문은 준호 선배가 잠갔어요. 10분 뒤에 가 보니 문이 열려 있었어요.” [준호] “잠근 건 저… | voice/nd_q4b.mp3 | 19.6 | 미사용 — 문서는 nv_q4b 로 낭독 |
| note_q4a | 이준호 | 10.12 담력 체험 — 3학년 이준호(부장) · 2학년 박세진 · 최유리 · 1학년 한동민. 장소: 지하 펌프실. 대상: … | voice/nd_q4a.mp3 | 17.7 | 미사용 — 문서는 nv_q4a 로 낭독 |
| note_q4c | 기자 한진우 | 큐시트 뒷면의 펌프실 도면 — 펌프실 문은 두 개다. 아이들이 10분 뒤 확인한 건 수영장 쪽 점검문(늘 열려 있다). 하늘… | voice/nd_q4c.mp3 | 19.1 | 미사용 — 문서는 nv_q4c 로 낭독 |
| note_q5a | 담임 정은수 | 하늘이 어머님께. 학교는 하늘이가 그날 밤 집에 가다 사라졌다고 말할 것입니다. 사실이 아닙니다. 하늘이는 3년 동안 단 하… | voice/nd_q5a.mp3 | 21.8 | 미사용 — 문서는 nv_q5a 로 낭독 |
| note_q5b | 담임 정은수 | 교사 휴게실 우편함에 정은수 선생님 앞으로 온 반송 우편. 주소가 적힌 봉투와 쓰지 않은 우표 한 장. 받는 사람: 윤하늘 … | voice/nd_q5b.mp3 | 14.3 | 미사용 — 문서는 nv_q5b 로 낭독 |
| note_q6b | 서다은 | 방송실 앞에서 찍은 사진. 하늘 · 수아 · 다은이 마이크를 들고 웃는다. 그 옆에 다은의 손을 잡은 꼬마 — 뒷면: 「동생… | voice/nv_q6b.mp3 | 10.5 | 미사용 — 문서는 nv_q6b 로 낭독 |
| note_q5c | 내레이션 | 정문 경비실 우편함에 편지를 넣었다. 소인 날짜 칸에 누군가 미리 적어 둔 날짜: 10월 13일. …그날 아침 부쳐졌어야 할… | voice/nd_q5c.mp3 | 12.4 | 미사용 — 문서는 nv_q5c 로 낭독 |
| note_q6c | 민아 | “언니. 하늘 언니 방송, 내가 끝까지 들었어. 이번엔 아무도 혼자 두지 않았어. …이제 라디오 꺼도 돼.” | voice/nv_q6c.mp3 | 8.6 | 미사용 — 문서는 nv_q6c 로 낭독 |
| note_q7b | 내레이션 | 배터리팩을 끼우자 펌프실 비상등이 깜빡이다 켜졌다. 그날 밤 이 불이 켜져 있었다면, 하늘은 어둠 속에서 혼자가 아니었을 것… | voice/nd_q7b.mp3 | 9.9 | 미사용 — 문서는 nv_q7b 로 낭독 |
| note_q7a | 과학부장 | 펌프실 비상등 배터리 교체 요청 — 3회째. 교무부장 회신: “예산 없음, 다음 학기”. 예비 배터리팩은 과학실 공구함에 둔… | voice/nd_q7a.mp3 | 16.0 | 미사용 — 문서는 nv_q7a 로 낭독 |
| note_h2 | 내레이션 | 서린고등학교 1974년 3월 2일 개교 「배움은 집으로 가는 길을 밝힌다」 동판 아래 누군가 못으로 긁어 놓았다: “집에 못… | voice/nv_h2.mp3 | 13.2 | 미사용 — 문서는 nv_h2 로 낭독 |
| note_q6a | 민아 | [비공개] 언니는 10년째 10월 12일 밤이면 라디오를 켜 둔 채 잠든다. 하늘 언니의 방송을 기다린다고. 언니(서다은)는… | voice/nv_q6a.mp3 | 10.5 | 미사용 — 문서는 nv_q6a 로 낭독 |
| note_q8a | 윤하늘 | 도서실 바코드가 붙은 낡은 소설책. 마지막 장 여백에 동글동글한 글씨: 「엄마, 오늘 방송 꼭 들어. 끝나면 바로 집에 갈게… | voice/nd_q8a.mp3 | 15.9 | 미사용 — 문서는 nv_q8a 로 낭독 |
| note_h1 | 교장 | 다섯 교직원이 비밀 증거 조각을 나누어 숨기기로 했다. 나는 그 자리에 없었던 사람으로 남는다. 다만 다섯 증거를 하나로 결… | voice/nd_h1.mp3 | 36.1 | 미사용 — 문서는 nv_h1 로 낭독 |
| note_h3 | 전기 기사 | 별관은 본관과 다른 계통. 10.12 23:20 본관 정전 때도 별관 조명은 정상. 10.13 06:10 별관 전원 차단 —… | voice/nd_h3.mp3 | 20.8 | 미사용 — 문서는 nv_h3 로 낭독 |
| note_h4 | 교장 | 10.12 23:31 자율학습실 진열장 — 교장, 개교 기념 전시 준비. 23:33 창가로 가서 불이 꺼진 본관 쪽을 오래 … | voice/nd_h4.mp3 | 25.3 | 미사용 — 문서는 nv_h4 로 낭독 |
| call_mina1 | 민아 | ……여보세요? 들려? 나야, 민아! 아직 학교 안이지? 복도에서 계속 누가 발소리를 내며 걸어 다녀. 내가 나올 때까지 4층… | voice/call_mina1.mp3 | 11.5 | OK |
| note_q8b | 내레이션 | 반납함에 책을 넣고 10년 늦은 반납 도장을 찍었다. 대출 카드 뒷면에 하늘의 동글동글한 글씨: “다녀오겠습니다.” | voice/nd_q8b.mp3 | 9.8 | 미사용 — 문서는 nv_q8b 로 낭독 |
| call_unk1 | 이준호 | ……누군지는 묻지 마. 해마다 23시 40분에 나오는 그 방송, 귀신 같은 거 아니야. 방송실 장비실 선반 위를 봐. 타이머… | voice/call_unk1.mp3 | 10.4 | OK |
| call_mina2 | 민아 | ……여보세요? 아직 거기 있어? 방금 본관 뒤쪽 별관 건물에 불이 켜졌어. 아무도 없는 곳인데 누가 켠 거야…… 제발 끊지 … | voice/call_mina2.mp3 | 12.3 | OK |
| call_unk2 | 경비원 박종철 | 학생, 지금 3-2 교실 의자에 앉아 있지? 경비실 CCTV에 다 보여. 그 자리… 하늘이 자리여. 십 년째 아무도 못 치웠… | voice/call_unk2.mp3 | 10.4 | OK |
| call_home | 엄마 | 여보세요? 얘, 너 지금 어디야! 왜 이렇게 전화가 끊겨…… 서린고 앞이라고? 거기 위험하니까 꼼짝 말고 정문 쪽에 나와 있… | voice/call_home.mp3 | 10.9 | OK |
| call_guard | 경비원 박종철 | 어이, 학생! 나 경비실이여. 아직도 본관 안에 있는 겨? 해가 다 떨어졌는디 거기 혼자 돌아댕기믄 큰일 나유! 복도에서 무… | voice/call_guard.mp3 | 13.5 | OK |
| note_h5 | 교장 | 「개교 기념 열쇠 — 기증: 제9대 교장」 이름표 뒤에 접힌 쪽지. “이 문을 다시 여는 사람에게. 그날 밤 나는 불 켜진 … | voice/nd_h5.mp3 | 19.1 | 미사용 — 문서는 nv_h5 로 낭독 |
| call_fail | 내레이션 | 지금 거신 전화는 전파 음영 지역이거나 연결할 수 없습니다. 옥상 중계기를 점검하거나 내선 번호를 이용해 주십시오. | voice/call_fail.mp3 | 8.2 | OK |
| call_119 | 내레이션 | 119 종합상황실입니다. 전파 상태가 매우 불안정합니다. 이 시간에 서린고등학교 내부라고요? 위치 추적 완료했습니다. 구조대… | voice/call_119.mp3 | 12.3 | OK |
| mtape_4 | 서다은 | 담력 체험이라고, 잠깐만 문을 잠그자고 했어요. 하늘 선배가 안에서 그만하라고 했는데도 우린 웃었어요. 정전이 나자 다 도망… | voice/mtape_4.mp3 | 21.2 | OK |
| mtape_2 | 경비원 박종철 | 순찰 일지, 밤 열한 시 사십 분. 정전 직전에 펌프실 쪽에서 문 두드리는 소리가 났어유. 열쇠는 교무부장이 가져갔다고 혔고… | voice/mtape_2.mp3 | 15.2 | 대본 변경 |
| mtape_6 | 서연 | 이 녹음을 듣는다면 우리 길이 엇갈린 거야. 정문까지 가 봤는데 개폐기에 전원이 안 들어와. 증거만 모아서는 안 돼. 열두 … | voice/mtape_6.mp3 | 18.6 | 대본 변경 |
| mtape_3 | 과학부장 | 과학 준비실에서 예비 퓨즈를 찾고 있었습니다. 불이 나간 뒤 지하 펌프 소리도 끊겼어요. 아이가 아직 아래에 있다는 말을 듣… | voice/mtape_3.mp3 | 18.6 | OK |
| mtape_1 | 상담교사 | 그날 상담을 마치고 나오는데, 하늘이가 방송 원고를 보여 줬어요. 기념 방송은 자기가 꼭 하겠다고요. 아이가 사라진 뒤에도 … | voice/mtape_1.mp3 | 20.6 | OK |
| mtape_5 | 교장 | 보고서에는 실종이라고 썼네. 학교 이름이 신문에 나는 게 두려웠어. 그 아이 부모에게조차 정전 얘기는 하지 말라고 했지. 교… | voice/mtape_5.mp3 | 17.8 | OK |
| elv_open | 교내 방송 | 문이 열립니다. | voice/elv_open.mp3 | 1.7 | OK |
| elv_close | 교내 방송 | 문이 닫힙니다. | voice/elv_close.mp3 | 1.6 | OK |
| elv_up | 교내 방송 | 올라갑니다. | voice/elv_up.mp3 | 1.3 | OK |
| elv_down | 교내 방송 | 내려갑니다. | voice/elv_down.mp3 | 1.4 | OK |
| elv_floor_B1 | 교내 방송 | 지하 일 층입니다. | voice/elv_floor_B1.mp3 | 1.9 | OK |
| elv_floor_1 | 교내 방송 | 일 층입니다. | voice/elv_floor_1.mp3 | 1.2 | OK |
| elv_floor_2 | 교내 방송 | 이 층입니다. | voice/elv_floor_2.mp3 | 1.2 | OK |
| elv_floor_3 | 교내 방송 | 삼 층입니다. | voice/elv_floor_3.mp3 | 1.3 | OK |
| elv_select_B1 | 교내 방송 | 지하 일 층이 선택되었습니다. | voice/elv_select_B1.mp3 | 2.6 | OK |
| elv_select_1 | 교내 방송 | 일 층이 선택되었습니다. | voice/elv_select_1.mp3 | 2.2 | OK |
| elv_select_2 | 교내 방송 | 이 층이 선택되었습니다. | voice/elv_select_2.mp3 | 2.2 | OK |
| elv_select_3 | 교내 방송 | 삼 층이 선택되었습니다. | voice/elv_select_3.mp3 | 2.3 | OK |
| intro1n | 내레이션 | 2008년 10월 12일, 일요일. 저녁 다섯 시 오십 분. 십 년 전 그 사고를 덮어 버린 서린고등학교 너머로… 검붉은 해… | voice/intro1n.mp3 | 11.5 | OK |
| intro2n | 내레이션 | 사흘 전, 방송부 선배 민아는 1998년 그날 밤 학교가 숨긴 진실을 파헤치겠다며 혼자 밤의 학교로 숨어 들어갔다. 그 뒤로… | voice/intro2n.mp3 | 20.5 | OK |
| intro3n | 민아 | 나야, 민아. 이 메시지가 언제 들어갈지 모르겠어… 여기 신호가 이상해. 십 년 전 그날 밤, 학교는 사고를 그냥 실종으로 … | voice/intro3n.mp3 | 20.6 | OK |
| intro4n_s | 서연 | 선배… 사흘 동안 문자 하나 없더니, 이런 메시지만 남기면 어떡해요. 선배가 찾던 거, 제가 끝까지 찾아낼게요. 그리고 선배… | voice/intro4n_s.mp3 | 10.8 | OK |
| intro4n_j | 지훈 | 사흘째 연락 두절에… 음성 메시지 하나. 민아 너, 진짜 혼자서 이 학교를 파헤치러 들어간 거야? 기다려. 네가 찾던 진실,… | voice/intro4n_j.mp3 | 12.0 | OK |
| news_rep | 기자 한진우 | 서린일보 사회부 한진우입니다. 어젯밤 열한 시 이십 분경, 서린고 본관 정전 직후 3학년 윤하늘 양이 실종됐습니다. 학교 측… | voice/news_rep.mp3 | 19.2 | OK |
| news_s | 서연 | 귀가 중 실종인데… 펌프실 문은 밖에서 잠겨 있었다고? 말이 안 맞아. 선배도 여기서부터 의심했던 거야. 가설부터 세워 보자… | voice/news_s.mp3 | 13.9 | OK |
| news_j | 지훈 | 집에 가다 사라졌다면서, 펌프실 철문은 밖에서 잠겨 있었다… 이건 사고가 아니라 은폐야. 좋아, 가설을 세워 보자. 하나씩 … | voice/news_j.mp3 | 11.0 | OK |
| nv_n_guard_diary | 경비원 박종철 | 밤 열 시 사십오 분이었어유. 펌프실 환기구에서 쿵, 쿵… 철문 두드리는 소리가 났어. 교무실로 뛰어갔더니 교무부장이 그러더… | voice/nv_n_guard_diary.mp3 | 15.3 | OK |
| nv_n24 | 경비원 박종철 | 열한 시 반 순찰 때도 펌프실 문은 밖에서 잠겨 있었어유. 안에서 노랫소리 같은 게 들렸는디… 다음 날 아침에 이 일지를 회… | voice/nv_n24.mp3 | 13.6 | OK |
| nv_n2 | 보건교사 | 열한 시 이십 분, 정전이요. 비상등도 안 켜졌어요. 지하 펌프가 멈췄다는 연락을 받았는데… 아직 학교에 아이가 하나 남아 … | voice/nv_n2.mp3 | 14.4 | OK |
| nv_q3a | 보건교사 | 서약서에 이름을 쓴 날, 제 몫의 증거는 도저히 집에 가져갈 수가 없었어요. 펌프실에 달려갔을 땐 이미 물이 차 있었고요. … | voice/nv_q3a.mp3 | 16.4 | OK |
| nv_n27 | 담임 정은수 | 10월 13일 조회 시간. 하늘이 자리가 비어 있었어요. 교감 선생님은 결석이라고 적으라고 했죠. 저는 끝까지 안 썼습니다.… | voice/nv_n27.mp3 | 18.1 | OK |
| nv_q5a | 담임 정은수 | 하늘이 어머님께. 학교는 하늘이가 집에 가다 사라졌다고 말할 거예요. 사실이 아닙니다. 그날 밤에도 하늘이는 학교에 있었어요… | voice/nv_q5a.mp3 | 16.0 | OK |
| nv_q5b | 담임 정은수 | 반송된 봉투가 돌아왔어요. 주소는 맞는데, 제가 우표를 안 붙였더라고요. 붙일 수가 없었어요. 붙이는 순간, 정말로 끝나 버… | voice/nv_q5b.mp3 | 11.9 | OK |
| nv_n_principal_tape | 교장 | 이게 기자들 귀에 들어가면 재단도 학교도 끝일세. 보고서엔 하교 후 단순 실종. 오늘 밤 남아 있던 다섯이 증거를 한 조각씩… | voice/nv_n_principal_tape.mp3 | 12.9 | OK |
| nv_h1 | 교장 | 새벽 네 시. 다섯이 증거를 나눠 갖기로 했네. 나는 그 자리에 없었던 사람으로 남겠지. 대신 직인 코어는 내가 갖는다. 별… | voice/nv_h1.mp3 | 13.1 | OK |
| nv_h3 | 전기 기사 | 별관은 본관하고 계통이 달라요. 그날 밤 본관이 나갔을 때도 별관 불은 멀쩡했어요. 그런데 다음 날 새벽 여섯 시 십 분에 … | voice/nv_h3.mp3 | 17.2 | OK |
| nv_h4 | 교장 | 펌프실 열쇠는… 자네가 갖고 있게. 지금 내려가면 일이 더 커져. 내일 아침에 얘기하지. 창밖으로 꺼진 본관이 보였네. 아주… | voice/nv_h4.mp3 | 10.7 | OK |
| nv_h5 | 교장 | 이 문을 다시 여는 사람에게. 그날 밤 나는 불 켜진 곳에 있었네. 내려가지 않았어. 다섯 조각은 그들의 몫이고, 이 직인은… | voice/nv_h5.mp3 | 13.6 | OK |
| nv_n21 | 교장 | 학부모님께 알립니다. 10월 12일 목요일, 방송부 창립 30주년 기념 특별 하교 방송이 있습니다. 방송부원은 밤 열 시까지… | voice/nv_n21.mp3 | 12.0 | OK |
| nv_n3 | 교무부장 | 대외비. 이번 지하 펌프실 사고는 하교 후 단순 실종으로 정리한다. 펌프실은 즉시 폐쇄. 남아 있던 다섯 명이 원본 기록과 … | voice/nv_n3.mp3 | 13.6 | OK |
| nv_n22 | 교무부장 | 우리 다섯은 1998년 10월 12일 밤을, 각자의 구역에 영원히 묻는다. 교무부장, 보건교사, 사서, 과학부장, 체육부장.… | voice/nv_n22.mp3 | 15.3 | OK |
| nv_n_bunker_audit | 교무부장 | 재단 감사단이 온다는 연락이 왔다. 수사 기록하고 현장 사진은 전부 방공호 서류함으로 옮겨. 방폭문은 오늘 밤 안에 닫는다.… | voice/nv_n_bunker_audit.mp3 | 11.2 | OK |
| nv_n5 | 과학부장 | 10월 12일 23:40 — 학교 전원이 내려가 있는데 방송실 앰프 한 대에 축전지 배선 이 물려 있다. 장비실 선반 위 카… | voice/nv_n5.mp3 | 20.3 | OK |
| nv_n17 | 과학부장 | 약품장 번호 바꿨습니다. 원주율 앞 세 자리. 까먹는 사람은 수학 선생님한테 혼나는 겁니다. 그날 밤 이후로는, 아무도 안 … | voice/nv_n17.mp3 | 10.0 | OK |
| nv_q7a | 과학부장 | 펌프실 비상등 배터리 교체 요청, 이번이 세 번째입니다. 교무부장 회신은 예산 없음, 다음 학기. 예비 배터리는 과학실 공구… | voice/nv_q7a.mp3 | 15.6 | OK |
| nv_n9 | 체육부장 | 10월 12일, 기념 방송 리허설 날 밤. 관람석 불을 끄고 나왔다. 그날 이후 체육관 야간 조명 배선은 철거되었다. ※ 기… | voice/nv_n9.mp3 | 14.6 | OK |
| nv_n10 | 체육부장 | 배수 밸브 누수 — 물을 뺀 뒤에도 배관에서 물소리가 난다. 펌프실 문은 지하 B1로 이어진다. 그날 밤 펌프실 바닥은 물에… | voice/nv_n10.mp3 | 12.0 | OK |
| nv_n20 | 체육부장 | 배수구 철망 밑으로 뭔가 빠져 있다. 보건 선생이 던진 거다. 손은 안 닿아. 긴 자루에 철사를 감아서 갈고리를 만들면 건질… | voice/nv_n20.mp3 | 14.2 | OK |
| nv_n4 | 사서 | 대출 카드에 같은 이름이 수백 번 적혀 있어요. 윤하늘. 마지막 대출일은 10월 12일. 집으로 가는 길. 반납란은… 아직 … | voice/nv_n4.mp3 | 12.4 | OK |
| nv_n25 | 사서 | 하늘이가 그날 밤 그 책을 빌려 갔다는 기록, 사실 제가 나중에 적은 거예요. 시키는 대로요. 집에 가는 길에 사라진 것처럼… | voice/nv_n25.mp3 | 13.1 | OK |
| nv_n26 | 사서 | 『집으로 가는 길』 — 반납일: 10월 12일 (오늘). 반납 도장이 오늘 날짜 로 찍혀 있다 — 누군가 오늘 이 카드를 만… | voice/nv_n26.mp3 | 13.9 | OK |
| nv_q4b | 이준호 | 잠근 건 저예요. 이준호. 근데 열쇠는 바로 교무부장님께 드렸어요. 버릇 좀 고쳐 주마, 이따 내가 꺼내 주마, 그러셨어요.… | voice/nv_q4b.mp3 | 15.2 | OK |
| nv_q8a | 윤하늘 | 엄마, 오늘 방송 꼭 들어. 끝나면 바로 집에 갈게. 약속. | voice/nv_q8a.mp3 | 5.6 | OK |
| nv_q8b | 내레이션 | 반납함에 책을 넣고 10년 늦은 반납 도장을 찍었다. 대출 카드 뒷면에 하늘의 동글동글한 글씨: “다녀오겠습니다.” | voice/nv_q8b.mp3 | 10.0 | OK |
| nv_n8 | 윤하늘 | 3학년 2반 윤하늘입니다. 오늘 하루도 수고 많았습니다. 모두, 집으로 돌아가세요. 기념 방송 날엔 꼭 내가 읽을 거야! | voice/nv_n8.mp3 | 10.6 | OK |
| nv_n1 | 이수아 | 10월 11일. 하늘이가 원고를 또 고쳤어. 벌써 열 번째야. 기념 방송 날엔 꼭 자기 목소리로 하교 방송을 하겠대. | voice/nv_n1.mp3 | 9.6 | OK |
| nv_n18 | 윤하늘 | 솔, 솔, 라, 라, 솔, 솔, 미… 기념 방송 날, 피아노 반주는 내가 할 거야! | voice/nv_n18.mp3 | 7.6 | OK |
| nv_q2b | 내레이션 | 반주 테이프 B면에는 그날 오후의 리허설 녹음이 남아 있었다. 스피커에서 세 사람의 목소리가 겹쳐 흘러나왔다. “…모두, 수… | voice/nv_q2b.mp3 | 15.9 | OK |
| nv_q1b | 내레이션 | 10월 13일 3학년 2반 — 윤하늘: 출석. 10년 동안 비어 있던 칸에 처음으로 바른 글씨가 들어갔다. | voice/nv_q1b.mp3 | 9.2 | OK |
| nv_q5c | 내레이션 | 경비실 우편함에 편지를 넣었다. 소인 날짜 칸에 누군가 미리 적어 둔 날짜, 10월 13일. 그날 아침 부쳐졌어야 할 편지였… | voice/nv_q5c.mp3 | 11.0 | OK |
| nv_n28 | 이수아 | 하늘아, 리허설 끝나면 떡볶이! 우리가 맨 앞에서 들을게. 하늘이 없이 졸업했어. 기념 방송은… 셋이 하기로 했었는데. | voice/nv_n28.mp3 | 10.1 | OK |
| nv_q2a | 서다은 | 끝 곡은 학교종이야. 수아가 1절, 내가 2절, 하늘이가 마지막 하교 인사. 반주 테이프는 음악실 카세트 서랍에 넣어 놨어.… | voice/nv_q2a.mp3 | 12.6 | OK |
| nv_n23 | 서다은 | 저희는 십 분 만에 돌아왔어요. 근데 펌프실 문은 이미 열려 있었고, 하늘이는 없었어요. 그래서… 먼저 집에 간 줄 알았어요… | voice/nv_n23.mp3 | 11.5 | OK |
| nv_n7 | 서다은 | 담력 체험이라면서, 하늘이를 펌프실에 넣고 문을 잠갔대요. 십 분이면 꺼내 줄 장난이었다고. 그때 정전이 났어요. | voice/nv_n7.mp3 | 9.2 | OK |
| nv_n14 | 이준호 | 방송부 회의록이요. 10월 12일 담력 체험, 참가 네 명, 장소 지하 펌프실. 문 잠그는 사람 칸은… 아무도 안 적었어요.… | voice/nv_n14.mp3 | 13.0 | OK |
| nv_n29 | 윤하늘 | 3층 방송실, 밤 열 시 리허설 시작! 늦으면 하교 방송 못 해! 어? 뒤에 누가 적었지… 열 시 반, 지하 펌프실, 담력 … | voice/nv_n29.mp3 | 12.2 | OK |
| nv_n_dorm2f_diary | 사감 | [청운학사 2층 204호 사생 일기 — 1998. 10. 12] 2층 심야 정독실 창문 너머로 본관 전체가 꺼지는 걸 봤다.… | voice/nv_n_dorm2f_diary.mp3 | 19.1 | OK |
| nv_q4a | 이준호 | 담력 체험 명단은 제가 썼어요. 이준호, 박세진, 최유리, 한동민. 대상은 윤하늘. 긴장 풀어 주자는 거였어요. 진짜 그것뿐… | voice/nv_q4a.mp3 | 12.4 | OK |
| nv_q4c | 기자 한진우 | 큐시트 뒷면 도면을 보면 펌프실 문은 두 개입니다. 아이들이 십 분 뒤 확인한 건 늘 열려 있는 수영장 쪽 점검문. 하늘 양… | voice/nv_q4c.mp3 | 16.0 | OK |
| nv_n6 | 민아 | 뒤따라오는 사람은 보이지 않았다. 내가 멈춰도 발소리는 한 걸음 더 이어졌다 — 이 학교에 나 말고 누가 있다. 기억을 믿기… | voice/nv_n6.mp3 | 13.3 | OK |
| nv_n15 | 민아 | 전자칠판 예약 기록 — 매년 10월 12일 23:30, 같은 교실 사진을 띄우도록 예약돼 있다. 예약 계정: JUNHO98.… | voice/nv_n15.mp3 | 14.8 | OK |
| nv_q6a | 민아 | 언니는 십 년째, 10월 12일 밤이면 라디오를 켜 놓고 자. 하늘 언니 방송을 기다린대. 그래서 내가 가. 그 학교에. 언… | voice/nv_q6a.mp3 | 10.5 | OK |
| nv_q6b | 서다은 | 방송실 앞에서 찍은 사진이에요. 하늘이, 수아, 나. 내 손 꼭 잡고 있는 꼬마가 민아예요. 처음으로 방송실 구경 온 날. | voice/nv_q6b.mp3 | 10.5 | OK |
| nv_q6c | 민아 | 언니. 하늘 언니 방송, 내가 끝까지 들었어. 이번엔 아무도 혼자 두지 않았어. 이제 라디오 꺼도 돼. | voice/nv_q6c.mp3 | 8.6 | OK |
| nv_n16 | 내레이션 | 실밥이 풀린 교복 한 벌이 의자에 걸려 있다. 이름표에는, 윤이라는 글자만 남아 있다. | voice/nv_n16.mp3 | 6.8 | OK |
| nv_h2 | 내레이션 | 서린고등학교, 1974년 3월 2일 개교. 배움은 집으로 가는 길을 밝힌다. 동판 아래, 누군가 못으로 긁어 놓았다. 집에 … | voice/nv_h2.mp3 | 13.2 | OK |
| nv_q3b | 내레이션 | 조각을 쥐고 배수구 앞에 잠시 서 있었다. 펌프실로 이어진 물길을 오래 바라보았다. 보건교사가 이 앞에서 무엇을 빌었을지, … | voice/nv_q3b.mp3 | 12.4 | OK |
| nv_n11 | 경비원 박종철 | 보일러실 점검표여. 지하 B1 점검 끝났고, 비상 통로는 봉인혔어. 근디 다섯 증거하고 교장 직인이 하나로 모이믄, 그 봉인… | voice/nv_n11.mp3 | 11.5 | OK |
| nv_q7b | 내레이션 | 배터리팩을 끼우자, 펌프실 비상등이 깜빡이다 켜졌다. 그날 밤 이 불이 켜져 있었다면, 하늘은 어둠 속에서 혼자가 아니었을 … | voice/nv_q7b.mp3 | 10.8 | OK |
| nv_n12 | 내레이션 | 졸업생 명부. 3학년 2반 윤하늘 — 이름이 붉게 지워져 있다. 이름 옆에 누군가 연필로 적어 두었다: “아직 집에 못 갔어… | voice/nv_n12.mp3 | 12.2 | OK |
| nv_q1a | 담임 정은수 | 3년 개근에 도전. 하늘이가 직접 붙인 별 스티커예요. 마지막 칸, 10월 13일만 비어 있어요. 귀퉁이에 연필로… 내일도 … | voice/nv_q1a.mp3 | 12.9 | OK |
| nv_n13 | 매점 아주머니 | 그날 이후로도 급식실 식판은 매일 같은 자리에 놓였어. 아무도 안 먹는데. 꼭 한 명분이 모자란 채로. | voice/nv_n13.mp3 | 7.7 | OK |
| nv_n19 | 사서 | 대출 기록 원본은 데스크 서랍에 넣고 잠갔어요. 열쇠는 잃어버렸고요. 급하면 머리핀으로라도 딸 수 있어요. 보건실 침대 쪽에… | voice/nv_n19.mp3 | 11.2 | OK |
| nv_nC_s | 서연 | 송출 로그. 23시 40분, 송출자 3학년 2반 윤하늘, 상태 미송출. 마이크도 꺼져 있고 메인 전원도 차단. 버튼은 눌렸는… | voice/nv_nC_s.mp3 | 13.6 | 미참조 — 코드에서 부르지 않는 녹음 |
| nv_nC_j | 지훈 | 민아 쪽지야. 우리 숨바꼭질할 때 내가 항상 제일 먼저 찾아냈다고. 그래. 이번에도 찾아낼게. | voice/nv_nC_j.mp3 | 7.9 | 미참조 — 코드에서 부르지 않는 녹음 |
| vo_pe_tape | 체육부장 | 체육관 기록석, 강태식이다. 그날 밤 나는 관람석 불을 끄고 있었다. 지하에서 쿵쿵거리는 소리를 들었지. 배관 소리인 줄 알… | voice/vo_pe_tape.mp3 | 15.4 | OK |
| vo_guard_log | 경비원 박종철 | 경비 일지를 넘길 때마다 그날이 생각나. 교무부장은 열쇠를 쥐고 정문만 잠그라 혔고, 나는 시키는 대로 혔지. 그게 평생 걸… | voice/vo_guard_log.mp3 | 12.3 | OK |
| vo_principal_nb | 교장 | 만년필을 내려놓네. 학교 이름이 신문에 나는 게 두려웠어. 그 아이 부모에게조차 정전 얘기는 하지 말라고 했지. 그게 내가 … | voice/vo_principal_nb.mp3 | 11.2 | OK |
| vo_bunker_tape | 교무부장 | 경찰이고 교육청이고 새어 나가면 안 돼! 우리 다섯이 한 조각씩 맡는다. 다섯이 다 모이기 전엔, 아무도 오늘 밤을 열 수 … | voice/vo_bunker_tape.mp3 | 10.0 | OK |
| vo_dorm_student | 서다은 | 하늘이가 안에서 그만하라고 했는데도… 우린 웃었어요. 정전이 나니까 다 도망쳤고요. 누구라도 이걸 들으면, 그 목소리를 밖으… | voice/vo_dorm_student.mp3 | 12.0 | OK |
| vo_astro_log | 과학부장 | 동조 기록, 밤 열한 시 오십이 분. 구십팔 점 사 메가헤르츠에 방송부 송신기 반송파가 아직 살아 있다. 누군가 원고를 끝까… | voice/vo_astro_tune.mp3 | 15.6 | OK |
| vo_lib_confess | 상담교사 | 열 시 반쯤이었어요. 하늘이가 도서실 창가에서 원고를 소리 내서 읽고 있더라고요. "선생님, 내일 이거 꼭 들어 주세요." … | voice/vo_lib_lastseen.mp3 | 15.0 | OK |
| vo_union_stage | 윤하늘 | 아, 아, 마이크 테스트. 하나, 둘, 셋! 수아야, 다은아, 들려? 기념 방송 날엔 우리 셋이 같이 하는 거다? | voice/vo_union_stage.mp3 | 10.4 | OK |
| vo_pump_forensic | 교무부장 | 열쇠는 내 주머니에 있었다. 버릇 좀 고쳐 주겠다고… 내가 쥐고 있었어. 정전이 났을 때 바로 내려가서 문만 열었어도… 그 … | voice/vo_pump_forensic.mp3 | 12.8 | OK |
| vo_homeroom_tape | 담임 정은수 | 교감은 출석부에 결석이라고 적으라더군요. 저는 끝까지 쓰지 않았어요. 삼 년 내내, 아침마다 제일 먼저 등교하던 아이였으니까… | voice/vo_homeroom_tape.mp3 | 12.4 | OK |
| ts_junho | 이준호 | 이준호입니다. 2008년, 십 년 만에 처음 말해요. 열 시 오십 분에 교무부장님한테 펌프실 열쇠를 드렸어요. 그리고 열한 … | voice/ts_junho.mp3 | 18.2 | OK |
| ts_snack | 매점 아주머니 | 매점 아줌마예요. 그날 밤 열한 시쯤 셔터를 내리는데, 교무부장 선생이 매점 공중전화를 쓰더라고. 누구랑 통화하면서 그랬어.… | voice/ts_snack.mp3 | 15.3 | OK |
| ts_paramedic | 구급대 | 서린소방서 구급대 기록입니다. 서린고 출동 요청 접수 시각은 10월 13일 오전 여섯 시 십 분. 사고 시각으로부터 약 일곱… | voice/ts_paramedic.mp3 | 12.3 | OK |
| ts_mother | 하늘 어머니 | 하늘이 엄마예요. 그날 밤 아홉 시에 전화가 왔어요. 엄마, 방송 꼭 들어, 끝나면 바로 갈게. 학교는 애가 집에 오다가 없… | voice/ts_mother.mp3 | 17.4 | OK |
| ts_vice | 교감 | 교감입니다. 출석부 처리는 규정대로 했을 뿐이오. 결석은 결석이니까. 담임 전근이요? 그건, 인사 발령이지. 내가 결정한 게… | voice/ts_vice.mp3 | 13.7 | OK |
| ts_dorm | 사감 | 청운학사 사감이에요. 그날 밤 열한 시 오십 분 점호 때, 204호 다은이가 울면서 들어왔어요. 문 잠근 게 우리 때문이냐고… | voice/ts_dorm.mp3 | 14.4 | OK |
| ts_electric | 전기 기사 | 전기 기사입니다. 본관 지하 배전반, 그 전 달부터 합선 위험 보고서를 세 번 올렸어요. 다 반려됐습니다. 그날 밤 정전은 … | voice/ts_electric.mp3 | 12.1 | OK |
| ts_pe2 | 체육부장 | 체육관 기구함에 숨긴 건 당직 일지다. 열한 시 반에 교무부장이 나를 불러서 그러더군. 오늘 밤 아무것도 못 본 거라고. 나… | voice/ts_pe2.mp3 | 14.3 | OK |
| ts_reporter2 | 기자 한진우 | 한진우 기자입니다. 기사는 하루 만에 내려갔습니다. 재단에서 신문사로 전화가 왔다더군요. 이 테이프를 들은 분은, 제 취재 … | voice/ts_reporter2.mp3 | 12.3 | OK |
| ts_mina | 민아 | 민아의 취재 녹음, 셋째 날. 증언이 서로 엇갈려. 문은 열려 있었다, 잠겨 있었다. 근데 둘 다 맞을 수 있어. 문이 두 … | voice/ts_mina.mp3 | 15.4 | OK |
| gd_radio1 | 경비원 박종철 | 본부, 본부, 여기 정문 초소. 밤 열 시 사십오 분. 지하 펌프실 환기구 쪽에서… 쿵, 쿵… 철문 두드리는 소리가 나유. … | voice/gd_radio1.mp3 | 14.4 | OK |
| gd_radio2 | 경비원 박종철 | 교무실, 교무실, 응답 좀 해 봐유! 아니, 장난이라 해도 애가 안에 있잖여… 지금 꺼내야 혀유. 뭐라고유? 아침에 열라고유… | voice/gd_radio2.mp3 | 12.3 | OK |
| gd_radio3 | 경비원 박종철 | 정전이여, 정전! 본관 불이 싹 다 나갔슈! 비상등도 안 들어와유! 지하 쪽 소리가… 소리가 멈췄어유. 아무도 대답을 안 혀… | voice/gd_radio3.mp3 | 12.4 | OK |
| gd_log1 | 경비원 박종철 | 근무 일지. 10월 12일 월요일. 오후 여섯 시 교대. 방송부 애들 기념 방송 땜시 본관 개방, 리허설은 밤 열 시, 하교… | voice/gd_log1.mp3 | 18.6 | OK |
| gd_log2 | 경비원 박종철 | 10월 13일 새벽 다섯 시 오십 분. 교무부장이 펌프실 열쇠를 들고 내려갔슈. 한참을 안 올라오더니, 얼굴이 하얘가지고… … | voice/gd_log2.mp3 | 15.9 | OK |
| gd_log3 | 경비원 박종철 | 1999년 2월, 내 마지막 근무. 나도 이 학교를 떠나는댜. 열쇠 꾸러미 반납허고… 정문에 쇠사슬 감았슈. 근디 해마다 1… | voice/gd_log3.mp3 | 21.4 | OK |
| ts_guard | 경비원 박종철 | 민아 학생이라고 혔지? 이 늙은이 얘기 녹음허는 거 맞쥬. 그날 밤 나는 다 들었어. 쿵쿵 소리도, 교무실 무전도. 내가 열… | voice/ts_guard.mp3 | 23.6 | OK |
| gd_call | 경비원 박종철 | 서린고등학교 정문 경비실입니다. 지금은 근무자가 자리에 없슈. 용건 남기시믄… 밤에는 본관 출입 금지여유. 지하는 물이 차서… | voice/gd_call.mp3 | 12.9 | OK |
| ts_cook | 조리실장 | 급식실 조리실장이에요. 그날 저녁에 방송부 애들 먹으라고 주먹밥을 남겨 놨거든요. 하늘이가 와서 그랬어요. 아줌마, 리허설 … | voice/ts_cook.mp3 | 21.2 | OK |
| ts_music | 음악교사 | 음악실 열쇠는 제가 갖고 있었어요. 그날 밤 아홉 시 반, 하늘이가 피아노로 학교종을 열 번도 넘게 쳤어요. 틀릴 때마다 웃… | voice/ts_music.mp3 | 24.0 | OK |
| ts_art | 미술교사 | 미술실 박 선생입니다. 기념 방송 포스터, 하늘이가 그렸어요. 마이크 든 여자애 하나, 그 옆에 친구 둘. 사고 다음 날 교… | voice/ts_art.mp3 | 23.2 | OK |
| ts_janitor | 환경미화원 | 청소하는 김 씨여라. 13일 새벽 다섯 시에 지하 청소하러 내려갔는디, 펌프실 앞 바닥이 물바다였어라. 철문 안쪽에서 작은 … | voice/ts_janitor.mp3 | 22.0 | OK |
| ts_snack2 | 매점 아주머니 | 매점 장부 봤어? 10월 12일 밤 아홉 시 사십 분, 바나나우유 하나, 윤하늘. 외상이야. 내일 갚을게요, 그러더라고. 그… | voice/ts_snack2.mp3 | 16.1 | OK |
| call_119_a1 | 119 상황실 | 네, 119 종합상황실입니다. 신고자분, 천천히 말씀해 주세요. | voice/call_119_a1.mp3 | 5.5 | OK |
| call_119_a2 | 119 상황실 | 이 시간에 서린고등학교 안이요? 전파가 많이 끊깁니다. 지금 다치신 데는 없으십니까? | voice/call_119_a2.mp3 | 6.3 | OK |
| call_119_a3 | 119 상황실 | 위치 추적 들어갑니다. 잠시만요…… 확인됐습니다. 본관 쪽이네요. 서린소방서 구조대에 출동 지시했습니다. | voice/call_119_a3.mp3 | 8.2 | OK |
| call_119_a4 | 119 상황실 | 도착까지 이십 분 정도 걸립니다. 잠긴 공간에는 들어가지 마시고, 휴대폰 배터리를 아끼세요. | voice/call_119_a4.mp3 | 6.8 | OK |
| call_119_a5 | 119 상황실 | 혹시 거기 다른 분도 계십니까? …… 여보세요? 신고자분? 방금 뒤에서 들린 목소리는…… 누구죠? | voice/call_119_a5.mp3 | 8.5 | OK |
| call_119_b1 | 119 상황실 | 네, 상황실입니다. 아까 서린고에서 신고하신 분 맞으시죠? 구조대가 정문 쇠사슬을 끊고 있습니다. | voice/call_119_b1.mp3 | 7.5 | OK |
| call_119_b2 | 119 상황실 | 지하 펌프실이요? 잠시만요…… 1998년 10월 13일 새벽, 같은 학교 같은 장소로 구급 출동 기록이 있네요. 신고는 사고… | voice/call_119_b2.mp3 | 12.9 | OK |
| call_119_b3 | 119 상황실 | 그 기록, 저희 쪽에도 남아 있습니다. 경찰에 같이 넘기겠습니다. 지금은 신고자분 안전이 먼저입니다. 정문으로 오세요. | voice/call_119_b3.mp3 | 8.4 | OK |
| call_home_a1 | 엄마 | 여보세요? 얘, 너 지금 어디야! 왜 이렇게 전화가 자꾸 끊겨…… | voice/call_home_a1.mp3 | 5.3 | OK |
| call_home_a2 | 엄마 | 서린고? 이 밤에 거길 왜 들어가. 거기서 십 년 전에 애 하나 없어졌던 거, 너도 알잖아. | voice/call_home_a2.mp3 | 7.0 | OK |
| call_home_a3 | 엄마 | 민아가 거길 왜 들어가…… 알았어. 엄마가 지금 바로 차 끌고 갈게. 정문 쪽에서 절대 움직이지 마. | voice/call_home_a3.mp3 | 7.7 | OK |
| call_home_a4 | 엄마 | 그리고 얘…… 누가 이름 불러도 대답하지 마. 그 학교 얘긴…… 아니다. 그냥, 조심해. 알았지? | voice/call_home_a4.mp3 | 8.3 | OK |
| call_home_b1 | 엄마 | 또 너구나…… 엄마 지금 고가도로 위야. 비가 와서 차가 꼼짝도 안 해. | voice/call_home_b1.mp3 | 6.3 | OK |
| call_home_b2 | 엄마 | 뭐? 그 애가 실종된 게 아니라고? 그때 교장이 뉴스에 나와서 그랬어. 아이가 하교하다가 사라졌다고…… 다들 그 말을 믿었어. | voice/call_home_b2.mp3 | 9.6 | OK |
| call_home_b3 | 엄마 | 그게 정말 증거면…… 사진 찍어 둬, 전부. 엄마 친구가 신문사에 있어. 근데 너부터 살아서 나와야 해. 약속해. | voice/call_home_b3.mp3 | 9.2 | OK |
| call_home_c1 | 엄마 | 방금 라디오에서…… 네 목소리가 나왔어. 서린고등학교 방송실이라고. | voice/call_home_c1.mp3 | 5.6 | OK |
| call_home_c2 | 엄마 | 그 애 엄마도 지금 이 방송을 듣고 있겠지…… 십 년 동안, 얼마나 기다렸을까. | voice/call_home_c2.mp3 | 6.8 | OK |
| call_home_c3 | 엄마 | 정문 앞에 경찰차가 와 있어. 천천히, 침착하게 나와. 엄마 여기 있어. 장하다, 우리 애. | voice/call_home_c3.mp3 | 7.5 | OK |
| l_bunkerEnter_j | 지훈 | 지하 방공호 보존서고… 철제 방폭문 안쪽에 학교 재단이 숨겨 둔 1998년 비공개 감사 서류함과 수동 송풍기가 있어. | voice/l_bunkerEnter_j.mp3 | 9.4 | OK |
| l_bunkerEnter_s | 서연 | 여기가 방공호 보존서고구나… 방폭문과 기밀 캐비닛 안에 그날 밤 정전 사고의 진짜 원인이 적혀 있어. | voice/l_bunkerEnter_s.mp3 | 8.6 | OK |
| l_dorm2fClimb_j | 지훈 | 청운학사 2층으로 올라왔어. 2층 침실 복도랑 심야 정독실 책상 위에 그날 밤 사생들이 남긴 기록이 그대로 남아 있어. | voice/l_dorm2fClimb_j.mp3 | 8.9 | OK |
| l_dorm2fClimb_s | 서연 | 기숙사 2층 침실과 심야 정독실이야… 창문 너머로 본관 쪽에서 비명이 들렸다는 사생들의 일지가 있어. | voice/l_dorm2fClimb_s.mp3 | 8.8 | OK |
| l_headFound_j | 지훈 | 찾았다… 개교 기념 인장으로 위장해 진실을 덮으려고 십 년 동안 별관 진열장에 숨겨 둔 교장 직인 마스터 코어였어! | voice/l_headFound_j.mp3 | 8.7 | OK |
| l_headFound_s | 서연 | 개교 기념품이라니… 아무도 의심하지 못하게 교장 직인 마스터 코어를 십 년 동안 여기 전시해 둔 거였어! | voice/l_headFound_s.mp3 | 8.0 | OK |
| l_headMissing_j | 지훈 | 잠깐… 다섯 교직원의 비밀 증거는 다 맞췄는데, 이걸 최종 승인·해제할 교장의 직인 마스터 코어가 빠져 있어. 교장실부터 조… | voice/l_headMissing_j.mp3 | 10.4 | OK |
| l_headMissing_s | 서연 | 다섯 개의 비밀 증거는 모았는데 중심을 묶어 줄 교장 직인 마스터 코어가 없어… 교장 선생님이 별관 어딘가에 따로 숨겨 둔 … | voice/l_headMissing_s.mp3 | 10.1 | OK |
| l_pumpPolice_j | 지훈 | 지하 펌프실 한복판에 경찰 폴리스라인이 쳐져 있어… 바닥에 1998년 서린일보 지역신문 호외가 떨어져 있네. | voice/l_pumpPolice_j.mp3 | 9.2 | OK |
| l_pumpPolice_s | 서연 | 폴리스라인이야… 경찰이 지하 펌프실을 사건 현장으로 통제했었어. 바닥에 떨어진 지역신문 호외를 읽어 보자. | voice/l_pumpPolice_s.mp3 | 8.7 | OK |
| l_seomunPaper_j | 지훈 | 1998년 10월 13일자 서린일보 호외… "서린고 3학년 윤하늘 양 심야 실종, 지하 배수 펌프실 안쪽에서 마지막 흔적 발… | voice/l_seomunPaper_j.mp3 | 11.4 | OK |
| l_seomunPaper_s | 서연 | 서린일보 특별 호외야… 학교 측은 단순 가출이라고 주장했지만, 경찰 감식반은 펌프실 문이 밖에서 잠겨 있었다고 기록했어. | voice/l_seomunPaper_s.mp3 | 10.0 | OK |
| l_westGateReloc_j | 지훈 | 서문 대로 끝 외곽 아치 게이트도 봉인되어 있어. 학교가 은폐한 5대 비밀 증거를 모두 모아 진상 기록부를 완성해야 봉인이 … | voice/l_westGateReloc_j.mp3 | 8.8 | OK |
| l_westGateReloc_s | 서연 | 저기 서쪽 대로 끝에 봉인된 외곽 서문이 보여! 다섯 교직원이 숨긴 비밀 증거를 모두 밝혀내면 세상으로 나가 진실을 알릴 수… | voice/l_westGateReloc_s.mp3 | 10.0 | OK |
| l_wingExplore_j | 지훈 | 본관과 별관 양옆으로 확장된 연구동 날개까지 이어져 있어. 캠퍼스가 생각보다 훨씬 거대해. | voice/l_wingExplore_j.mp3 | 7.6 | OK |
| l_wingExplore_s | 서연 | 본관 동서 연구 윙이랑 별관 확장 구역까지… 이 넓은 학교 어딘가에 선배가 분명 남긴 단서가 더 있을 거야. | voice/l_wingExplore_s.mp3 | 8.8 | OK |
| call_rep_a1 | 기자 한진우 | 서린일보 사회부입니다. …서린고요? 그 사건이라면, 십 년 전에 제가 쓴 기사가 하루 만에 내려갔습니다. | voice/call_rep_a1.mp3 | 7.1 | OK |
| call_rep_a2 | 기자 한진우 | 증거 없이는 한 줄도 못 씁니다. 학교가 뭘 숨겼는지, 손에 잡히는 걸 가져오세요. 기록이든, 녹화든. | voice/call_rep_a2.mp3 | 6.9 | OK |
| call_rep_a3 | 기자 한진우 | 그리고 학생, 거기 오래 있지 말아요. 그 학교는… 아직 그날 밤을 안 끝냈습니다. | voice/call_rep_a3.mp3 | 5.6 | OK |
| call_rep_b1 | 기자 한진우 | CCTV 캡처라고요? 열쇠를 쥔 교무부장이 문을 안 열었다… 십 년 동안 바로 그 한 장면이 없었어요. | voice/call_rep_b1.mp3 | 7.5 | OK |
| call_rep_b2 | 기자 한진우 | 숙직 일지, 장비 수령부, 펌프실 자물쇠까지 모이면 재단도 더는 못 덮습니다. | voice/call_rep_b2.mp3 | 5.6 | OK |
| call_rep_b3 | 기자 한진우 | 학생 목소리로, 지금 본 걸 그대로 남겨 두세요. 그게 제일 강한 증언이 됩니다. | voice/call_rep_b3.mp3 | 5.6 | OK |
| call_rep_c1 | 기자 한진우 | 들었습니다. 방송이요. 우리 신문사 라디오에서도 잡혔어요. 데스크가 1면을 통째로 비워 두라네요. | voice/call_rep_c1.mp3 | 6.8 | OK |
| call_rep_c2 | 기자 한진우 | 십 년 만에 기사 제목을 다시 씁니다. 실종이 아니라, 은폐라고. | voice/call_rep_c2.mp3 | 5.0 | OK |
| call_rep_c3 | 기자 한진우 | 고마워요. 그리고… 윤하늘 학생에게도. 이제 집에 갈 수 있겠네요. | voice/call_rep_c3.mp3 | 5.5 | OK |
| call_og1 | 경비원 박종철 | 여보세유? …서린고? 아이고, 이 밤에 그 학교 얘기를 누가 묻는댜. | voice/call_og1.mp3 | 6.4 | OK |
| call_og2 | 경비원 박종철 | 경비실 열쇠함 말이여? 그거 번호는 경비장이 바꾸랬어. 마지막으로 나간 열쇠 시각으로. 장부 보면 나와유. | voice/call_og2.mp3 | 8.4 | OK |
| call_og3 | 경비원 박종철 | 그날 밤 마지막으로 나간 게… 펌프실 열쇠여. 교무부장이 가져가서, 끝내 안 돌려줬지. | voice/call_og3.mp3 | 7.8 | OK |
| call_og4 | 경비원 박종철 | 학생, 그 함 안에 지하실 열쇠도 있을 거여. 내가 못 한 거… 학생이 대신 좀 해 줘유. | voice/call_og4.mp3 | 7.5 | OK |
| call_hr1 | 담임 정은수 | …네, 하늘이 담임이었던 사람입니다. 이 번호는 어떻게 아셨어요? | voice/call_hr1.mp3 | 5.6 | OK |
| call_hr2 | 담임 정은수 | 그 편지요. 끝내 못 부쳤어요. 학교가 결석으로 적으라고 했을 때, 저는 그 칸을 비워 뒀습니다. | voice/call_hr2.mp3 | 8.5 | OK |
| call_hr3 | 담임 정은수 | 부탁 하나만 할게요. 출석부 마지막 칸, 하늘이 이름 옆에… 출석이라고 적어 주세요. 저 대신. | voice/call_hr3.mp3 | 8.1 | OK |
| call_jh1 | 이준호 | …이준호입니다. 이 번호로 전화가 올 줄은 몰랐어요. | voice/call_jh1.mp3 | 4.2 | OK |
| call_jh2 | 이준호 | 잠근 건 저예요. 열쇠는 교무부장님께 드렸고요. 꺼내 주신다고 했어요. 그 말을 믿었어요. | voice/call_jh2.mp3 | 7.4 | OK |
| call_jh3 | 이준호 | 증언이 필요하면 할게요. 제 이름 걸고요. 십 년 동안, 하고 싶었던 말이에요. | voice/call_jh3.mp3 | 6.2 | OK |
| call_jh4 | 이준호 | 하늘이한테… 미안하다고 전해 줄 수 있어요? 저는 아직, 그 이름을 소리 내서 못 부르겠어요. | voice/call_jh4.mp3 | 7.5 | OK |
| call_hn1 | 하늘 어머니 | ……방송 들었어요. 우리 하늘이 이름, 끝까지 불러 줬지요. | voice/call_hn1.mp3 | 5.9 | OK |
| call_hn2 | 하늘 어머니 | 십 년 동안 아무도 대답해 주지 않았어요. 고마워요. 이제 그 애를… 제대로 보내 줄 수 있겠어요. | voice/call_hn2.mp3 | 8.3 | OK |
| nd_n_guard_diary | 경비원 박종철 | [1998년 10월 12일 당직 경비원 박종철 순찰 일지] 22:45 — 본관 지하 B1 배수 펌프실 환기구 쪽에서 둔탁하게… | voice/nd_n_guard_diary.mp3 | 38.0 | OK |
| nd_n_principal_tape | 교장 | [1998년 10월 12일 23:10 교장실 극비 녹취록 — 제9대 교장] “지하 배전반 노후 합선과 펌프실 감금 사고가 경… | voice/nd_n_principal_tape.mp3 | 41.9 | OK |
| nd_n_bunker_audit | 교무부장 | [1998 재단 특별감사 기밀문서 — 지하 방공호 보존서고] 1. 지하 펌프실 배전반 노후 및 외부 잠금 방치로 인한 안전사… | voice/nd_n_bunker_audit.mp3 | 17.7 | OK |
| nd_n_dorm2f_diary | 서다은 | [청운학사 2층 204호 사생 일기 — 1998. 10. 12] 2층 심야 정독실 창문 너머로 본관 전체가 꺼지는 걸 봤다.… | voice/nd_n_dorm2f_diary.mp3 | 21.2 | OK |
| nd_n1 | 윤하늘 | 10월 11일. 내일 밤은 방송부 창립 30주년 기념 방송 리허설. 하늘이는 방송 원고를 몇 번이나 고쳐 썼다. “기념 방송… | voice/nd_n1.mp3 | 15.1 | OK |
| nd_n2 | 보건교사 | 10월 12일 밤 11시 20분, 정전. 비상등도 켜지지 않았다. 지하에서 물 빼는 펌프가 멈췄다는 연락. 아이 하나가 아직… | voice/nd_n2.mp3 | 14.4 | OK |
| nd_n3 | 교무부장 | 1998년 10월 12일 밤 지하 펌프실 사고 경위는 대외적으로 “하교 후 단순 실종”으로 정리한다. 펌프실은 즉시 폐쇄. … | voice/nd_n3.mp3 | 34.8 | OK |
| nd_n4 | 사서 | 같은 이름이 수백 번 적혀 있다. 윤하늘. 마지막 대출일 10월 12일. 집으로 가는 길. 반납란은 비어 있다. | voice/nd_n4.mp3 | 10.2 | OK |
| nd_n6 | 민아 | 뒤따라오는 사람은 보이지 않았다. 내가 멈춰도 발소리는 한 걸음 더 이어졌다 — 이 학교에 나 말고 누가 있다. 기억을 믿기… | voice/nd_n6.mp3 | 13.2 | OK |
| nd_n7 | 경비원 박종철 | 방송부 아이들이 담력 체험이라며 하늘이를 지하 펌프실에 넣고 문을 잠갔다고 했다. 십 분이면 꺼내 줄 장난이었다고. 그때, … | voice/nd_n7.mp3 | 11.3 | OK |
| nd_n8 | 윤하늘 | [원고 — 3학년 2반 윤하늘] “오늘 하루도 수고 많았습니다. 모두, 집으로 돌아가세요.” | voice/nd_n8.mp3 | 8.8 | OK |
| nd_n9 | 체육부장 | 10월 12일, 기념 방송 리허설 날 밤. 관람석 불을 끄고 나왔다. 그날 이후 체육관 야간 조명 배선은 철거되었다. ※ 기… | voice/nd_n9.mp3 | 14.6 | OK |
| nd_n10 | 체육부장 | 배수 밸브 누수 — 물을 뺀 뒤에도 배관에서 물소리가 난다. 펌프실 문은 지하 B1로 이어진다. 그날 밤 펌프실 바닥은 물에… | voice/nd_n10.mp3 | 12.0 | OK |
| nd_n11 | 교무부장 | 지하 B1 점검 완료. 비상 통로는 봉인. 단, 5대 비밀 증거와 교장 직인 코어를 결합해 서린고 진상 규명 기록부(마스터 … | voice/nd_n11.mp3 | 12.8 | OK |
| nd_n12 | 내레이션 | 졸업생 명부. 3학년 2반 윤하늘 — 이름이 붉게 지워져 있다. 이름 옆에 누군가 연필로 적어 두었다: “아직 집에 못 갔어… | voice/nd_n12.mp3 | 12.8 | OK |
| nd_n13 | 조리실장 | 오늘의 급식: 아무도 먹지 않았다. 식판은 매일 같은 자리에 놓여 있다. 한 명분이 모자란 채로. | voice/nd_n13.mp3 | 8.0 | OK |
| nd_n17 | 과학부장 | 약품장 자물쇠 번호 바꿈 — 원주율 앞 세 자리. 잊어버리는 사람은 수학 선생님께 혼남. — 과학부 | voice/nd_n17.mp3 | 7.8 | OK |
| nd_n18 | 윤하늘 | [하교 음악 — 학교종] 솔 솔 라 라 솔 솔 미 “기념 방송 날, 피아노 반주는 내가!” — 3-2 하늘 | voice/nd_n18.mp3 | 10.6 | OK |
| nd_n19 | 사서 | 사서가 조작한 대출 기록 원본(제2비밀 증거 조각)은 데스크 잠긴 서랍에 넣고 봉인했음. 서랍 열쇠는 분실. 급하면 머리핀으… | voice/nd_n19.mp3 | 15.2 | OK |
| nd_n20 | 체육부장 | 배수구 철망 아래로 보건교사가 던진 다섯 번째 비밀 증거 조각이 빠져 있다. 손이 닿지 않는다. 긴 자루에 철사를 감아 갈고… | voice/nd_n20.mp3 | 17.6 | OK |
| nd_n21 | 교장 | [가정통신문] 10월 12일(목) 방송부 창립 30주년 기념 특별 하교 방송. 방송부원은 밤 10시까지 방송실에서 리허설을 … | voice/nd_n21.mp3 | 12.3 | OK |
| nd_n22 | 교무부장 | 우리 다섯은 1998년 10월 12일 밤의 참사를 각자의 구역에 영구히 묻는다. 교무부장 · 보건교사 · 사서 · 과학부장 … | voice/nd_n22.mp3 | 22.5 | OK |
| nd_n23 | 이준호 | “우리는 10분 만에 돌아왔어요. 그런데 펌프실 문은 이미 열려 있었고, 하늘이는 없었어요. 그래서 먼저 집에 간 줄 알았어… | voice/nd_n23.mp3 | 13.6 | OK |
| nd_n24 | 경비원 박종철 | 10.12 23:30 순찰. 지하 펌프실 문이 밖에서 잠겨 있음. 안에서 노랫소리 같은 것이 들림. 열쇠를 찾으러 교무실에 … | voice/nd_n24.mp3 | 14.3 | OK |
| nd_n25 | 사서 | 하늘이가 그날 밤 집으로 가는 길을 빌려 갔다는 대출 기록은 내가 나중에 적었다. 시키는 대로. 집에 가는 길에 사라진 걸로… | voice/nd_n25.mp3 | 11.7 | OK |
| nd_n26 | 사서 | 『집으로 가는 길』 — 반납일: 10월 12일 (오늘). 반납 도장이 오늘 날짜 로 찍혀 있다 — 누군가 오늘 이 카드를 만… | voice/nd_n26.mp3 | 14.3 | OK |
| nd_n27 | 담임 정은수 | 10월 13일. 조회 시간, 하늘이 자리가 비어 있다. 교감은 출석부에 “결석”이라 적으라 했다. 나는 끝까지 쓰지 않았다.… | voice/nd_n27.mp3 | 21.6 | OK |
| nd_n28 | 이수아 | [수아] 하늘아, 리허설 끝나면 떡볶이! 우리가 맨 앞에서 들을게 ♡ [다은] 내일 방송 꼭 네 목소리로 해. 약속. …마지… | voice/nd_n28.mp3 | 17.2 | OK |
| nd_n29 | 윤하늘 | 「3층 방송실, 밤 10시. 리허설 시작 — 늦으면 하교 방송 못 해!」 하늘의 동글동글한 글씨. 뒷면에 다른 사람의 글씨가… | voice/nd_n29.mp3 | 17.0 | OK |
| nd_q1a | 담임 정은수 | 「윤하늘 — 3년 개근에 도전!」 칸마다 별 스티커가 빼곡하다. 마지막 칸 10월 13일만 비어 있다. 귀퉁이에 연필로: 「… | voice/nd_q1a.mp3 | 14.0 | OK |
| nd_q1b | 담임 정은수 | 10월 13일 3학년 2반 — 윤하늘: 출석. 10년 동안 비어 있던 칸에 처음으로 바른 글씨가 들어갔다. | voice/nd_q1b.mp3 | 9.2 | OK |
| nd_q2a | 이수아 | [하늘] 기념 방송 끝 곡은 학교종! 수아가 1절, 다은이가 2절, 나는 마지막에 하교 인사. [수아] 반주 테이프는 음악실… | voice/nd_q2a.mp3 | 16.0 | OK |
| nd_q2b | 내레이션 | 반주 테이프 B면에는 그날 오후의 리허설 녹음이 남아 있었다. 스피커에서 세 사람의 목소리가 겹쳐 흘러나왔다. “…모두, 수… | voice/nd_q2b.mp3 | 16.8 | OK |
| nd_q3a | 보건교사 | 봉인 서약서에 서명한 날, 나는 내 몫의 은폐 증거 조각을 차마 보관할 수 없었다. 그날 밤 펌프실로 달려갔을 땐 이미 물이… | voice/nd_q3a.mp3 | 27.0 | OK |
| nd_q3b | 보건교사 | 조각을 쥐고 배수구 앞에 잠시 서 있었다. 펌프실로 이어진 물길을 오래 바라보았다. 보건교사가 이 앞에서 무엇을 빌었을지, … | voice/nd_q3b.mp3 | 12.6 | OK |
| nd_q4a | 이준호 | 10.12 담력 체험 — 3학년 이준호(부장) · 2학년 박세진 · 최유리 · 1학년 한동민. 장소: 지하 펌프실. 대상: … | voice/nd_q4a.mp3 | 17.7 | OK |
| nd_q4b | 교무부장 | [세진 · 유리 · 동민] “문은 준호 선배가 잠갔어요. 10분 뒤에 가 보니 문이 열려 있었어요.” [준호] “잠근 건 저… | voice/nd_q4b.mp3 | 19.6 | OK |
| nd_q4c | 교무부장 | 큐시트 뒷면의 펌프실 도면 — 펌프실 문은 두 개다. 아이들이 10분 뒤 확인한 건 수영장 쪽 점검문(늘 열려 있다). 하늘… | voice/nd_q4c.mp3 | 19.1 | OK |
| nd_q5a | 담임 정은수 | 하늘이 어머님께. 학교는 하늘이가 그날 밤 집에 가다 사라졌다고 말할 것입니다. 사실이 아닙니다. 하늘이는 3년 동안 단 하… | voice/nd_q5a.mp3 | 21.8 | OK |
| nd_q5b | 담임 정은수 | 교사 휴게실 우편함에 정은수 선생님 앞으로 온 반송 우편. 주소가 적힌 봉투와 쓰지 않은 우표 한 장. 받는 사람: 윤하늘 … | voice/nd_q5b.mp3 | 14.3 | OK |
| nd_q5c | 담임 정은수 | 정문 경비실 우편함에 편지를 넣었다. 소인 날짜 칸에 누군가 미리 적어 둔 날짜: 10월 13일. …그날 아침 부쳐졌어야 할… | voice/nd_q5c.mp3 | 12.4 | OK |
| nd_q7a | 과학부장 | 펌프실 비상등 배터리 교체 요청 — 3회째. 교무부장 회신: “예산 없음, 다음 학기”. 예비 배터리팩은 과학실 공구함에 둔… | voice/nd_q7a.mp3 | 16.0 | OK |
| nd_q7b | 과학부장 | 배터리팩을 끼우자 펌프실 비상등이 깜빡이다 켜졌다. 그날 밤 이 불이 켜져 있었다면, 하늘은 어둠 속에서 혼자가 아니었을 것… | voice/nd_q7b.mp3 | 9.9 | OK |
| nd_q8a | 윤하늘 | 도서실 바코드가 붙은 낡은 소설책. 마지막 장 여백에 동글동글한 글씨: 「엄마, 오늘 방송 꼭 들어. 끝나면 바로 집에 갈게… | voice/nd_q8a.mp3 | 15.9 | OK |
| nd_h1 | 교장 | 다섯 교직원이 비밀 증거 조각을 나누어 숨기기로 했다. 나는 그 자리에 없었던 사람으로 남는다. 다만 다섯 증거를 하나로 결… | voice/nd_h1.mp3 | 36.1 | OK |
| nd_h3 | 과학부장 | 별관은 본관과 다른 계통. 10.12 23:20 본관 정전 때도 별관 조명은 정상. 10.13 06:10 별관 전원 차단 —… | voice/nd_h3.mp3 | 20.8 | OK |
| nd_h4 | 기자 한진우 | 10.12 23:31 전시 공간 — 교장, 개교 기념 전시 준비. 23:33 창가로 가서 불이 꺼진 본관 쪽을 오래 바라봄.… | voice/nd_h4.mp3 | 25.3 | OK |
| nd_h5 | 교장 | 「개교 기념 열쇠 — 기증: 제9대 교장」 이름표 뒤에 접힌 쪽지. “이 문을 다시 여는 사람에게. 그날 밤 나는 불 켜진 … | voice/nd_h5.mp3 | 19.1 | OK |
| nd_q8b | 사서 | 반납함에 책을 넣고 10년 늦은 반납 도장을 찍었다. 대출 카드 뒷면에 하늘의 동글동글한 글씨: “다녀오겠습니다.” | voice/nd_q8b.mp3 | 9.8 | OK |
| nd_n14 | 이준호 | 10월 12일 담력 체험 계획. 참가 4명. 장소: 지하 펌프실. 문 잠그는 사람: ___ …아무도 그 다음 줄을 쓰지 않았… | voice/nd_n14.mp3 | 12.4 | OK |
| nd_n15 | 전기 기사 | 전자칠판 예약 기록 — 매년 10월 12일 23:30, 같은 교실 사진을 띄우도록 예약돼 있다. 예약 계정: JUNHO98.… | voice/nd_n15.mp3 | 13.0 | OK |
| nd_n16 | 서다은 | 실밥이 풀린 교복 한 벌이 의자에 걸려 있다. 이름표에는 “윤”이라는 글자만 남아 있다. | voice/nd_n16.mp3 | 7.5 | OK |
| ts_lib2 | 사서 | 그해 시월 열사흘 아침에 교감 선생님이 오셔서, 윤하늘 학생 대출 카드를 새로 써 달라고 하셨어요. 전날 저녁 여섯 시에 책… | voice/ts_lib2.mp3 | 24.8 | OK |
| ts_astro | 과학부장 | 그날 밤 천문부 애들이랑 옥상 돔에서 페가수스자리를 보고 있었어요. 열한 시 이십 분에 본관 불이 한 번에 나갔는데, 이상한… | voice/ts_astro.mp3 | 22.0 | OK |
| ts_history | 환경미화원 | 개교 삼십 주년 타임캡슐 말이에요. 원래 그해 졸업생 편지를 넣는 거였는데, 행사 다음 날 교장실에서 봉투를 하나 더 넣으라… | voice/ts_history.mp3 | 19.3 | OK |
| ts_union | 서다은 | 선배들한테 들은 얘기예요. 그날 방송부 담력 체험은 딱 십 분만 하기로 했대요. 근데 열쇠를 가지러 간 이준호 선배가 교무실… | voice/ts_union.mp3 | 22.7 | OK |
| ts_auditor | 이준호 | 리허설 끝나고 대강당 음향 조정실에서 장비를 정리하고 있었어. 열 시 반쯤 하늘이가 지하에 있는 걸 알고 경비실로 뛰어갔지.… | voice/ts_auditor.mp3 | 22.0 | OK |
| ts_lake | 사감 | 그 밤에 호수 정자 쪽으로 산책을 나왔는데, 학교 쪽에서 쿵, 쿵 하고 철문 두드리는 소리가 났어요. 밤 열한 시가 넘어서요… | voice/ts_lake.mp3 | 19.2 | OK |
| ts_pool2 | 체육부장 | 수영장 기계실 펌프랑 본관 지하 배수 펌프가 같은 배관으로 이어져 있었어요. 정전되면 지하에 물이 차기 시작하죠. 저는 그날… | voice/ts_pool2.mp3 | 23.4 | OK |
| ts_bunker | 교무부장 | 원본은 태우지 않았다. 교장은 소각하라고 했지만, 나는 감사 보고서와 경비 일지 원본을 방공호 서고 철제 캐비닛에 넣고 잠갔… | voice/ts_bunker.mp3 | 18.1 | OK |
| ts_incin | 환경미화원 | 시월 열사흘 새벽 다섯 시에 행정실에서 서류 상자 세 개를 가져왔어요. 다 태우라고요. 근데 맨 아래 상자는 비어 있었어요.… | voice/ts_incin.mp3 | 21.1 | OK |
| ts_green | 이수아 | 하늘 언니는 온실에서 방송 원고를 연습하곤 했어요. 그날 오후에도 여기서 마지막 하교 방송 문장을 몇 번이나 읽었어요. 이제… | voice/ts_green.mp3 | 20.8 | OK |
| cr_1_1 | 학급 증언 | 1학년 1반 반장 김민수예요. 열 시 반쯤이었어요. 매점 앞에서... 3학년 형들 다섯 명이 손전등 들고 본관 지하로 내려가… | voice/cr_1_1.mp3 | 19.3 | OK |
| cr_1_2 | 학급 증언 | 1학년 2반 반장 이서연이에요. 하늘 언니는요, 그날 밤 아홉 시에 정문으로 나갔어요. 제가 직접 봤어요. 빨간 우산 쓰고.… | voice/cr_1_2.mp3 | 20.1 | OK |
| cr_1_3 | 학급 증언 | 1학년 3반 반장 박지훈입니다. 정전 난 시각은 정확히 기억해요. 열한 시 이십 분. 기숙사 벽시계가 그 자리에서 멈췄거든요… | voice/cr_1_3.mp3 | 23.0 | OK |
| cr_1_4 | 학급 증언 | 1학년 4반 반장 최유진이요. 펌프실 열쇠요? 그건 경비 아저씨가 처음부터 끝까지 갖고 계셨어요. 교무부장 선생님은 아무 상… | voice/cr_1_4.mp3 | 19.4 | OK |
| cr_1_5 | 학급 증언 | 1학년 5반 반장 강도윤이에요. 열한 시 사십 분쯤에 운동장 옆 지하 환기구에서 목소리가 들렸어요. 여자애가 방송 연습하듯이… | voice/cr_1_5.mp3 | 22.4 | OK |
| cr_2_1 | 학급 증언 | 2학년 1반 반장 조수아예요. 다은 언니가요, 열두 시 다 돼서 기숙사로 들어왔어요. 신발도 한 짝만 신고... 계속 같은 … | voice/cr_2_1.mp3 | 21.6 | OK |
| cr_2_2 | 학급 증언 | 2학년 2반 반장 윤재현. 아 진짜, 지하에서 소리 났다는 거 다 지어낸 얘기야. 그날 밤엔 아무 일도 없었어. 정전? 그런… | voice/cr_2_2.mp3 | 18.8 | OK |
| cr_2_3 | 학급 증언 | 2학년 3반 반장 장예린이에요. 이거 아무한테도 말 안 했는데요... 다음 날 아침 조회 때, 교무부장 선생님 바짓단이 무릎… | voice/cr_2_3.mp3 | 20.6 | OK |
| cr_2_4 | 학급 증언 | 2학년 4반 반장 임태호. 열쇠? 그거 교장실 금고에 다 있어. 내가 봤어, 다섯 개 다. 꾸러미째로 고스란히. 그러니까 쪼… | voice/cr_2_4.mp3 | 17.5 | OK |
| cr_2_5 | 학급 증언 | 2학년 5반 반장 한소영입니다. 하늘 선배 사물함 정리할 때, 맨 안쪽에서 쪽지가 하나 나왔어요. 연필로 딱 한 줄. "문은… | voice/cr_2_5.mp3 | 22.2 | OK |
| pr_start_s_0 | 지훈 | 서연아, 들려? 정문 쪽은 내가 볼게. 넌 본관부터 가 봐. 무전기 절대 끄지 마. | voice/pr_start_s_0.mp3 | 6.0 | OK |
| pr_start_s_1 | 서연 | 응, 잘 들려. 지훈아… 너도 혼자 무리하지 마. | voice/pr_start_s_1.mp3 | 5.1 | OK |
| pr_start_s_2 | 지훈 | 십 분마다 연락하자. 대답 없으면 바로 갈게. | voice/pr_start_s_2.mp3 | 3.6 | OK |
| pr_start_j_0 | 서연 | 지훈아, 들려? 난 별관 쪽 창문부터 확인할게. 넌 본관으로 들어가. | voice/pr_start_j_0.mp3 | 6.0 | OK |
| pr_start_j_1 | 지훈 | 알았어. 서연아, 무서우면 바로 불러. 혼자 버티지 말고. | voice/pr_start_j_1.mp3 | 5.0 | OK |
| pr_start_j_2 | 서연 | 그 말, 그대로 돌려줄게. 민아 선배 꼭 찾자. | voice/pr_start_j_2.mp3 | 4.6 | OK |
| pr_inside_s_0 | 서연 | 지훈아, 본관 안이야. 불이 하나도 안 켜져 있어… 손전등 하나로 버텨야겠어. | voice/pr_inside_s_0.mp3 | 6.3 | OK |
| pr_inside_s_1 | 지훈 | 천천히 가. 발소리 줄이고. 이상한 소리 들리면 바로 말해. | voice/pr_inside_s_1.mp3 | 4.6 | OK |
| pr_inside_j_0 | 지훈 | 서연아, 본관 들어왔어. 안이 완전히 깜깜해. 숨소리까지 울려. | voice/pr_inside_j_0.mp3 | 5.7 | OK |
| pr_inside_j_1 | 서연 | 조심해… 민아 선배 마지막 메시지에 1학년 1반 얘기가 있었어. 거기부터 봐. | voice/pr_inside_j_1.mp3 | 7.1 | OK |
| pr_cam_s_0 | 서연 | 지훈아! 민아 선배 캠코더 찾았어. 1학년 1반 책상 밑에 떨어져 있었어. | voice/pr_cam_s_0.mp3 | 6.0 | OK |
| pr_cam_s_1 | 지훈 | 영상 남아 있어? …선배가 마지막으로 뭘 찍었는지 봐야 해. | voice/pr_cam_s_1.mp3 | 5.1 | OK |
| pr_cam_s_2 | 서연 | 응… 화면이 흔들려. 선배가 누군가랑 얘기하고 있어. | voice/pr_cam_s_2.mp3 | 5.1 | OK |
| pr_cam_j_0 | 지훈 | 서연아, 민아 캠코더야. 1학년 1반에 떨어져 있었어. | voice/pr_cam_j_0.mp3 | 4.8 | OK |
| pr_cam_j_1 | 서연 | 선배가 그걸 두고 갔을 리가 없어… 영상 확인해 봐, 지훈아. | voice/pr_cam_j_1.mp3 | 5.1 | OK |
| pr_cam_j_2 | 지훈 | 배터리가 아직 남아 있어. 민아 목소리가… 들려. | voice/pr_cam_j_2.mp3 | 5.0 | OK |
| pr_ch2_s_0 | 지훈 | 서연아, 경비실 일지 봤어. 1998년 10월 12일 밤 기록만 찢겨 나가 있어. | voice/pr_ch2_s_0.mp3 | 6.8 | OK |
| pr_ch2_s_1 | 서연 | 누가 일부러 지운 거야. 학교가 그날 밤을 숨기고 있는 거지. | voice/pr_ch2_s_1.mp3 | 5.6 | OK |
| pr_ch2_j_0 | 서연 | 지훈아, 경비실 일지에 그날 밤 기록만 없어. 누가 찢어 갔어. | voice/pr_ch2_j_0.mp3 | 6.1 | OK |
| pr_ch2_j_1 | 지훈 | 십 년 동안 아무도 몰랐던 게 아니야. 다들 알고 입을 다문 거야. | voice/pr_ch2_j_1.mp3 | 5.6 | OK |
| pr_ch3_s_0 | 서연 | 지훈아, 교직원 다섯 명이 다 뭔가 하나씩 숨기고 있었어. | voice/pr_ch3_s_0.mp3 | 5.0 | OK |
| pr_ch3_s_1 | 지훈 | 하나씩 증거를 모으자. 하나라도 빠지면 또 덮일 거야. | voice/pr_ch3_s_1.mp3 | 4.5 | OK |
| pr_ch3_j_0 | 지훈 | 서연아, 교직원 다섯 명. 다 뭔가 숨기고 있어. | voice/pr_ch3_j_0.mp3 | 4.3 | OK |
| pr_ch3_j_1 | 서연 | 그럼 하나씩 다 찾아내자. 이번엔 아무것도 묻히게 두지 않을 거야. | voice/pr_ch3_j_1.mp3 | 5.5 | OK |
| pr_ch4_s_0 | 지훈 | 서연아, 별관 쪽 창 하나가 열려 있어. 교장 서고 얘기, 거기서 확인할 수 있을 것 같아. | voice/pr_ch4_s_0.mp3 | 6.1 | OK |
| pr_ch4_s_1 | 서연 | 알았어, 그쪽으로 갈게. 지훈아, 넌 바깥에서 망 좀 봐 줘. | voice/pr_ch4_s_1.mp3 | 5.3 | OK |
| pr_ch4_j_0 | 서연 | 지훈아, 별관 2층에 불빛이 한 번 깜빡였어. 교장 서고가 그쪽이야. | voice/pr_ch4_j_0.mp3 | 6.1 | OK |
| pr_ch4_j_1 | 지훈 | 내가 갈게. 서연아, 넌 무전 계속 붙들고 있어. | voice/pr_ch4_j_1.mp3 | 4.0 | OK |
| pr_ch5_s_0 | 서연 | 지훈아… 증거가 거의 다 모였어. 이거면 그날 밤 무슨 일이 있었는지 다 말할 수 있어. | voice/pr_ch5_s_0.mp3 | 7.0 | OK |
| pr_ch5_s_1 | 지훈 | 끝까지 가자. 하늘이라는 애… 이제 이름이라도 제대로 불러 줘야지. | voice/pr_ch5_s_1.mp3 | 5.5 | OK |
| pr_ch5_j_0 | 지훈 | 서연아, 거의 다 모았어. 진상 기록부 마지막 칸만 남았어. | voice/pr_ch5_j_0.mp3 | 4.6 | OK |
| pr_ch5_j_1 | 서연 | 하늘 선배 이름, 이번엔 꼭 방송으로 불러 주자. | voice/pr_ch5_j_1.mp3 | 4.0 | OK |
| pr_ch6_s_0 | 지훈 | 서연아, 방송실 전원 살아 있어. 네 목소리로 해. 방송부잖아. | voice/pr_ch6_s_0.mp3 | 5.6 | OK |
| pr_ch6_s_1 | 서연 | …응. 떨리지만, 내가 할게. 지훈아, 끝까지 들어 줘. | voice/pr_ch6_s_1.mp3 | 6.3 | OK |
| pr_ch6_j_0 | 서연 | 지훈아, 방송실 전원 들어왔어. 원고는 내가 무전으로 불러 줄게. | voice/pr_ch6_j_0.mp3 | 5.4 | OK |
| pr_ch6_j_1 | 지훈 | 좋아. 이번엔 아무도 이 방송 못 끊어. | voice/pr_ch6_j_1.mp3 | 3.4 | OK |
| pr_mina_s_0 | 서연 | 지훈아! 민아 선배 찾았어… 숨은 쉬어. 살아 있어. | voice/pr_mina_s_0.mp3 | 5.1 | OK |
| pr_mina_s_1 | 지훈 | 다행이다… 정말 다행이다. 선배 옆에 꼭 붙어 있어. 금방 갈게. | voice/pr_mina_s_1.mp3 | 5.4 | OK |
| pr_mina_j_0 | 지훈 | 서연아… 민아 찾았어. 의식은 없는데, 숨은 쉬어. | voice/pr_mina_j_0.mp3 | 5.1 | OK |
| pr_mina_j_1 | 서연 | 정말…? 다행이다. 지훈아, 민아 선배 절대 혼자 두지 마. | voice/pr_mina_j_1.mp3 | 6.1 | OK |
| pr_battery_s_0 | 서연 | 지훈아, 손전등이 깜빡거려… 배터리가 얼마 안 남았어. | voice/pr_battery_s_0.mp3 | 5.1 | OK |
| pr_battery_s_1 | 지훈 | 교실 사물함이나 교무실 서랍 뒤져 봐. 건전지 하나쯤은 있을 거야. | voice/pr_battery_s_1.mp3 | 4.7 | OK |
| pr_battery_j_0 | 지훈 | 서연아, 손전등 배터리가 거의 바닥이야. | voice/pr_battery_j_0.mp3 | 4.0 | OK |
| pr_battery_j_1 | 서연 | 사물함이랑 서랍부터 찾아봐. 어둠 속에선 절대 오래 있지 마. | voice/pr_battery_j_1.mp3 | 5.1 | OK |
| call_112_a1 | 112 상황실 | 네, 112 경찰입니다. 무슨 일이십니까? …… 여보세요? 목소리가 작게 들리세요. 크게 말씀하실 수 없는 상황이면 숫자 버… | voice/call_112_a1.mp3 | 10.5 | OK |
| call_112_a2 | 112 상황실 | 서린고등학교 안이라고요? 지금 혼자 계십니까? …… 알겠습니다. 침착하세요. 휴대폰 위치 확인하고 있습니다. | voice/call_112_a2.mp3 | 8.7 | OK |
| call_112_a3 | 112 상황실 | 위치 잡혔습니다. 서린지구대 순찰차 바로 보내겠습니다. 정문 쪽으로 나올 수 있으면 불 켜진 곳으로 이동하시고, 전화는 끊지… | voice/call_112_a3.mp3 | 9.3 | OK |
| call_112_b1 | 112 상황실 | 112입니다. 아까 서린고 신고하신 분 맞으시죠? 순찰차가 정문에 도착했는데 문이 안에서 잠겨 있답니다. | voice/call_112_b1.mp3 | 7.9 | OK |
| call_112_b2 | 112 상황실 | 1998년 10월 실종 사건이요? …… 잠시만요. 조회해 보니 당시 단순 사고로 종결 처리돼 있네요. 증거가 있으시면 절대 … | voice/call_112_b2.mp3 | 12.6 | OK |
| news_quote | 기자 한진우 | 기사에 인용된 녹취를 그대로 옮깁니다. "정전은 단순 사고, 학생은 귀가 중 실종이다. 펌프실 얘기는 이 방을 나가는 순간 … | voice/news_quote.mp3 | 15.1 | OK |
| vo_dorm_lookout | 서다은 | 정독실 불 끄고 몰래 빠져나왔어요. 수아 언니가… 하늘 언니 펌프실에 잠깐만 가둬서 겁만 주자고 했어요. 저는 계단에서 망만… | voice/vo_dorm_lookout.mp3 | 17.9 | OK |
| vo_astro_tune | 과학부장 | 동조 기록, 밤 열한 시 오십이 분. 구십팔 점 사 메가헤르츠에 방송부 송신기 반송파가 아직 살아 있다. 누군가 원고를 끝까… | voice/vo_astro_tune.mp3 | 15.6 | OK |
| vo_lib_lastseen | 상담교사 | 열 시 반쯤이었어요. 하늘이가 도서실 창가에서 원고를 소리 내서 읽고 있더라고요. "선생님, 내일 이거 꼭 들어 주세요." … | voice/vo_lib_lastseen.mp3 | 15.0 | OK |
| vo_principal_dawn | 교장 | 새벽 네 시. 교육청에 올릴 보고서를 세 번 고쳐 썼네. 정전도, 펌프실도, 전부 지워 버렸지. 마지막 장에 그 아이 이름을… | voice/vo_principal_dawn.mp3 | 13.5 | OK |
| r_home_a1_j | 지훈 | 엄마, 나 괜찮아. 서린고 안이야… 민아가 여기 들어갔대서. | voice/r_home_a1_j.mp3 | 5.4 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_home_a1_s | 서연 | 엄마, 나 괜찮아. 서린고 안이야… 민아 선배가 여기 들어갔다고 해서. | voice/r_home_a1_s.mp3 | 6.2 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_home_a2_j | 지훈 | 알아. 그래도 민아를 두고 그냥 나갈 순 없어. | voice/r_home_a2_j.mp3 | 4.2 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_home_a2_s | 서연 | 알아요… 그래도 선배를 두고 혼자 나갈 순 없어. | voice/r_home_a2_s.mp3 | 4.8 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_home_a3_j | 지훈 | 응, 정문 쪽에 있을게. 빨리 와. | voice/r_home_a3_j.mp3 | 3.0 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_home_a3_s | 서연 | 응, 정문 쪽에 있을게. 엄마, 빨리 와. | voice/r_home_a3_s.mp3 | 4.2 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_home_b1_j | 지훈 | 엄마, 그 애… 실종된 게 아니었어. 지하에 갇혔던 거야. | voice/r_home_b1_j.mp3 | 5.3 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_home_b1_s | 서연 | 엄마, 그 애 실종된 게 아니었어. 지하 펌프실에 갇혀 있었던 거야. | voice/r_home_b1_s.mp3 | 6.0 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_home_b2_j | 지훈 | 증거가 있어. 학교가 일부러 덮은 거야. | voice/r_home_b2_j.mp3 | 3.5 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_home_b2_s | 서연 | 증거 찾았어. 학교가 일부러 덮은 거라고. | voice/r_home_b2_s.mp3 | 4.0 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_home_c1_j | 지훈 | 응… 내가 했어. 하늘이 이름, 끝까지 불렀어. | voice/r_home_c1_j.mp3 | 4.5 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_home_c1_s | 서연 | 응, 나야. 하늘 선배 이름… 끝까지 불렀어. | voice/r_home_c1_s.mp3 | 4.8 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_home_c2_j | 지훈 | …나 이제 나갈게, 엄마. | voice/r_home_c2_j.mp3 | 2.7 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_home_c2_s | 서연 | 엄마… 나 이제 나갈게. | voice/r_home_c2_s.mp3 | 3.2 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_112_a1_j | 지훈 | 서린고등학교 안이에요… 크게 말 못 해요. | voice/r_112_a1_j.mp3 | 3.5 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_112_a1_s | 서연 | 서린고등학교 안이에요… 크게 말을 못 하겠어요. | voice/r_112_a1_s.mp3 | 4.8 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_112_a2_j | 지훈 | 네, 혼자예요. 친구가 안에서 연락이 끊겼어요. | voice/r_112_a2_j.mp3 | 4.8 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_112_a2_s | 서연 | 네… 혼자예요. 선배가 여기서 연락이 끊겼어요. | voice/r_112_a2_s.mp3 | 5.0 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_112_b1_j | 지훈 | 네, 저예요. 그리고… 1998년 10월 실종 사건 기록 좀 확인해 주세요. | voice/r_112_b1_j.mp3 | 7.3 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_112_b1_s | 서연 | 네, 저예요. 혹시… 1998년 10월 실종 사건 기록 좀 찾아 주실 수 있어요? | voice/r_112_b1_s.mp3 | 8.0 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_119_a1_j | 지훈 | 학교에 갇혔어요. 서린고등학교요. | voice/r_119_a1_j.mp3 | 3.5 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_119_a1_s | 서연 | 학교 안에 갇혔어요. 서린고등학교요. | voice/r_119_a1_s.mp3 | 3.7 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_119_a2_j | 지훈 | 다친 데는 없어요. 정문이 안에서 잠겼어요. | voice/r_119_a2_j.mp3 | 3.9 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_119_a2_s | 서연 | 다친 데는 없어요. 근데 정문이 잠겨서 못 나가요. | voice/r_119_a2_s.mp3 | 4.8 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_119_a4_j | 지훈 | 네… 배터리 아낄게요. | voice/r_119_a4_j.mp3 | 2.6 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_119_a4_s | 서연 | 네, 알겠어요. 배터리 아낄게요. | voice/r_119_a4_s.mp3 | 3.4 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_119_b1_j | 지훈 | 지하 펌프실에… 십 년 전 그날 기록 없어요? | voice/r_119_b1_j.mp3 | 4.0 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_119_b1_s | 서연 | 혹시 지하 펌프실… 십 년 전 출동 기록 있어요? | voice/r_119_b1_s.mp3 | 4.8 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_119_b2_j | 지훈 | 일곱 시간이요…? 그동안 아무도 신고 안 한 거네요. | voice/r_119_b2_j.mp3 | 4.4 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_119_b2_s | 서연 | 일곱 시간 뒤라고요…? 그동안 아무도 안 불렀던 거예요. | voice/r_119_b2_s.mp3 | 4.9 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_rep_a1_j | 지훈 | 그 사건 기사요. 지금 그 학교 안에 있어요. | voice/r_rep_a1_j.mp3 | 3.9 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_rep_a1_s | 서연 | 그 사건이요. 저 지금 그 학교 안에 있어요. | voice/r_rep_a1_s.mp3 | 4.6 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_rep_a2_j | 지훈 | 알겠어요. 찾아서 다시 연락할게요. | voice/r_rep_a2_j.mp3 | 3.3 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_rep_a2_s | 서연 | 알겠어요. 증거 찾아서 꼭 다시 전화할게요. | voice/r_rep_a2_s.mp3 | 4.4 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_rep_b1_j | 지훈 | CCTV 캡처 찾았어요. 교무부장이 열쇠를 쥐고 있었어요. | voice/r_rep_b1_j.mp3 | 5.1 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_rep_b1_s | 서연 | CCTV 캡처를 찾았어요. 열쇠는 교무부장이 갖고 있었어요. | voice/r_rep_b1_s.mp3 | 6.0 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_rep_b2_j | 지훈 | 다 모아 볼게요. | voice/r_rep_b2_j.mp3 | 2.4 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_rep_b2_s | 서연 | 남은 것도 다 모아 볼게요. | voice/r_rep_b2_s.mp3 | 2.9 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_rep_c1_j | 지훈 | …들으셨어요? 다행이다. | voice/r_rep_c1_j.mp3 | 2.9 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_rep_c1_s | 서연 | 들으셨어요…? 다행이에요. | voice/r_rep_c1_s.mp3 | 2.9 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_rep_c2_j | 지훈 | 꼭 그렇게 써 주세요. | voice/r_rep_c2_j.mp3 | 2.1 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_rep_c2_s | 서연 | 꼭… 그렇게 써 주세요. | voice/r_rep_c2_s.mp3 | 2.8 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_og1_j | 지훈 | 아저씨, 1998년에 서린고 당직이셨죠? 꼭 여쭤볼 게 있어요. | voice/r_og1_j.mp3 | 5.7 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_og1_s | 서연 | 아저씨, 1998년에 서린고 당직 서셨죠? 하나만 여쭤볼게요. | voice/r_og1_s.mp3 | 6.3 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_og2_j | 지훈 | 마지막으로 나간 열쇠가 뭐였는데요? | voice/r_og2_j.mp3 | 3.4 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_og2_s | 서연 | 그날 마지막으로 나간 열쇠가 뭐였어요? | voice/r_og2_s.mp3 | 4.0 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_og3_j | 지훈 | …교무부장이요. | voice/r_og3_j.mp3 | 1.7 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_og3_s | 서연 | 교무부장 선생님이… | voice/r_og3_s.mp3 | 2.4 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_hr1_j | 지훈 | 하늘이 담임 선생님이 쓰신 편지를 봤어요. | voice/r_hr1_j.mp3 | 3.7 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_hr1_s | 서연 | 선생님이 하늘 선배한테 쓰신 편지를 봤어요. | voice/r_hr1_s.mp3 | 4.3 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_hr2_j | 지훈 | 왜 그 칸을 비워 두셨어요? | voice/r_hr2_j.mp3 | 2.8 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_hr2_s | 서연 | 그 칸… 왜 비워 두셨어요? | voice/r_hr2_s.mp3 | 3.4 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_jh1_j | 지훈 | 그날 밤, 펌프실 문… 당신이 잠갔죠? | voice/r_jh1_j.mp3 | 4.0 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_jh1_s | 서연 | 그날 밤 펌프실 문, 선배가 잠근 거죠? | voice/r_jh1_s.mp3 | 4.4 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_jh2_j | 지훈 | 그걸 왜 십 년 동안 말 안 했어요? | voice/r_jh2_j.mp3 | 2.9 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_jh2_s | 서연 | 왜 십 년 동안… 아무 말도 안 했어요? | voice/r_jh2_s.mp3 | 3.8 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_jh3_j | 지훈 | …전할게요. 꼭. | voice/r_jh3_j.mp3 | 2.5 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_jh3_s | 서연 | …꼭 전할게요. | voice/r_jh3_s.mp3 | 2.2 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_hn1_j | 지훈 | 제가… 할 수 있는 건 그것뿐이었어요. | voice/r_hn1_j.mp3 | 3.8 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_hn1_s | 서연 | 제가 할 수 있는 게… 그것밖에 없었어요. | voice/r_hn1_s.mp3 | 3.9 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_vm1_j | 지훈 | 민아… 세 시간 전 메시지야. 4층 복도 끝이라고 했지. | voice/r_vm1_j.mp3 | 5.3 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_vm1_s | 서연 | 선배… 세 시간 전에 남긴 메시지야. 4층 복도 끝이라고 했어. | voice/r_vm1_s.mp3 | 5.7 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_vm2_j | 지훈 | 방송실 장비실… 거기 숨어 있었구나. 기다려, 민아. | voice/r_vm2_j.mp3 | 5.4 | 미참조 — 코드에서 부르지 않는 녹음 |
| r_vm2_s | 서연 | 방송실 장비실에 숨어 있었구나… 선배, 조금만 기다려. | voice/r_vm2_s.mp3 | 5.1 | 미참조 — 코드에서 부르지 않는 녹음 |
| l_m_main_j | 지훈 | 본관… 불이 다 꺼져 있네. 민아, 여기 어딘가에 있는 거지? | voice/l_m_main_j.mp3 | 5.3 | OK |
| l_m_annex_j | 지훈 | 별관은 더 오래된 냄새가 나… 발소리 줄이자. | voice/l_m_annex_j.mp3 | 4.2 | OK |
| l_m_b1_j | 지훈 | 지하… 물 냄새. 그날 밤 하늘이가 여기 있었던 거야. | voice/l_m_b1_j.mp3 | 5.3 | OK |
| l_m_roof_j | 지훈 | 옥상이다. 바람 때문에 소리가 잘 안 들려. | voice/l_m_roof_j.mp3 | 3.9 | OK |
| l_m_gym_j | 지훈 | 체육관… 너무 넓어서 내 숨소리가 울려. | voice/l_m_gym_j.mp3 | 4.3 | OK |
| l_m_pool_j | 지훈 | 수영장 물 냄새… 바닥이 미끄러워, 조심해야 돼. | voice/l_m_pool_j.mp3 | 4.4 | OK |
| l_m_cafe_j | 지훈 | 급식실… 의자들이 그날 그대로 놓여 있어. | voice/l_m_cafe_j.mp3 | 4.0 | OK |
| l_m_class_j | 지훈 | 교실… 칠판에 그날 날짜가 아직 남아 있어. | voice/l_m_class_j.mp3 | 4.5 | OK |
| l_m_staff_j | 지훈 | 교무실이다. 여기서부터 기록을 찾아보자. | voice/l_m_staff_j.mp3 | 3.3 | OK |
| l_m_bcast_j | 지훈 | 방송실… 하늘이가 마지막으로 서려던 곳이야. | voice/l_m_bcast_j.mp3 | 4.2 | OK |
| l_m_battery_j | 지훈 | 건전지다. 손전등 아직 버틸 수 있겠어. | voice/l_m_battery_j.mp3 | 3.8 | OK |
| l_m_medkit_j | 지훈 | 구급상자… 혹시 모르니까 챙겨 두자. | voice/l_m_medkit_j.mp3 | 3.6 | OK |
| l_m_note_j | 지훈 | 누가 남긴 쪽지야… 글씨가 떨려 있어. | voice/l_m_note_j.mp3 | 3.9 | OK |
| l_m_photo_j | 지훈 | 사진이다… 그날 찍은 거야. | voice/l_m_photo_j.mp3 | 2.9 | OK |
| l_m_evidence_j | 지훈 | 이거야. 학교가 숨긴 증거. | voice/l_m_evidence_j.mp3 | 2.8 | OK |
| l_m_lowbat_j | 지훈 | 손전등이 깜빡여… 건전지 찾아야 해. | voice/l_m_lowbat_j.mp3 | 3.4 | OK |
| l_m_dark_j | 지훈 | 불이 꺼졌어… 아무것도 안 보여. | voice/l_m_dark_j.mp3 | 3.3 | OK |
| l_m_locked_j | 지훈 | 잠겨 있어. 다른 길을 찾자. | voice/l_m_locked_j.mp3 | 2.6 | OK |
| l_m_tired_j | 지훈 | 하아… 숨이 차. 잠깐만 쉬자. | voice/l_m_tired_j.mp3 | 3.4 | OK |
| l_m_hide_j | 지훈 | 쉿… 여기 숨어 있자. | voice/l_m_hide_j.mp3 | 2.3 | OK |
| l_m_night_j | 지훈 | 완전히 어두워졌어. 이제부터 더 조심해야 돼. | voice/l_m_night_j.mp3 | 4.0 | OK |
| l_m_elev_j | 지훈 | 엘리베이터가 아직 움직여? 이상하네. | voice/l_m_elev_j.mp3 | 2.9 | OK |
| l_m_hurt_j | 지훈 | 윽… 괜찮아, 아직 움직일 수 있어. | voice/l_m_hurt_j.mp3 | 3.6 | OK |
| l_m_main_s | 서연 | 본관 안이야… 너무 조용해. 선배, 여기 어딘가 있는 거죠? | voice/l_m_main_s.mp3 | 6.1 | OK |
| l_m_annex_s | 서연 | 별관이다… 여긴 공기가 더 차가워. 조용히 가자. | voice/l_m_annex_s.mp3 | 5.0 | OK |
| l_m_b1_s | 서연 | 지하야… 축축하고 숨이 막혀. 하늘 선배가… 여기 갇혀 있었던 거구나. | voice/l_m_b1_s.mp3 | 7.2 | OK |
| l_m_roof_s | 서연 | 옥상… 바람이 세다. 여기선 학교가 다 보이네. | voice/l_m_roof_s.mp3 | 5.6 | OK |
| l_m_gym_s | 서연 | 체육관 안은 소리가 다 울려… 천천히 걷자. | voice/l_m_gym_s.mp3 | 4.4 | OK |
| l_m_pool_s | 서연 | 수영장이다. 바닥 미끄러우니까 조심… | voice/l_m_pool_s.mp3 | 4.0 | OK |
| l_m_cafe_s | 서연 | 급식실… 식판이 아직도 쌓여 있어. 시간이 멈춘 것 같아. | voice/l_m_cafe_s.mp3 | 5.5 | OK |
| l_m_class_s | 서연 | 교실이다… 책상마다 이름표가 그대로야. | voice/l_m_class_s.mp3 | 4.1 | OK |
| l_m_staff_s | 서연 | 교무실… 선생님들이 숨긴 게 여기 있을 거야. | voice/l_m_staff_s.mp3 | 4.4 | OK |
| l_m_bcast_s | 서연 | 방송실이야… 하늘 선배가 그날 방송하려던 곳. | voice/l_m_bcast_s.mp3 | 4.8 | OK |
| l_m_battery_s | 서연 | 건전지! 다행이다, 손전등 좀 더 쓸 수 있겠다. | voice/l_m_battery_s.mp3 | 4.5 | OK |
| l_m_medkit_s | 서연 | 구급상자다. 이건 꼭 챙겨야지. | voice/l_m_medkit_s.mp3 | 3.1 | OK |
| l_m_note_s | 서연 | 쪽지다… 급하게 쓴 글씨 같아. | voice/l_m_note_s.mp3 | 3.5 | OK |
| l_m_photo_s | 서연 | 이 사진… 그날 밤 찍힌 거야. | voice/l_m_photo_s.mp3 | 3.5 | OK |
| l_m_evidence_s | 서연 | 찾았다… 이게 학교가 숨긴 증거야. | voice/l_m_evidence_s.mp3 | 3.7 | OK |
| l_m_lowbat_s | 서연 | 손전등이 약해지고 있어… 건전지 어디 없나. | voice/l_m_lowbat_s.mp3 | 4.5 | OK |
| l_m_dark_s | 서연 | 꺼졌어… 아무것도 안 보여, 침착하자. | voice/l_m_dark_s.mp3 | 4.1 | OK |
| l_m_locked_s | 서연 | 잠겼네… 열쇠가 필요해. | voice/l_m_locked_s.mp3 | 3.2 | OK |
| l_m_tired_s | 서연 | 하아, 하아… 숨 좀 고르자. | voice/l_m_tired_s.mp3 | 3.6 | OK |
| l_m_hide_s | 서연 | 조용히… 여기서 잠깐만 숨자. | voice/l_m_hide_s.mp3 | 3.6 | OK |
| l_m_night_s | 서연 | 밤이 됐어… 이제 진짜 조심해야 해. | voice/l_m_night_s.mp3 | 3.9 | OK |
| l_m_elev_s | 서연 | 엘리베이터가 아직 작동해…? | voice/l_m_elev_s.mp3 | 2.8 | OK |
| l_m_hurt_s | 서연 | 아… 아파. 그래도 아직 괜찮아. | voice/l_m_hurt_s.mp3 | 4.1 | OK |
| l_eqLocked_j | 지훈 | 안 열려… 안에서 뭔가 쓰러지는 소리가 났어. 꼬리표엔 예비 열쇠가 경비실에 있다고 적혀 있어. | voice/l_eqLocked_j.mp3 | 7.5 | OK |
| l_eqKeyGot_j | 지훈 | 방송실 장비실 예비 열쇠… 이거다. 빨리 4층으로 돌아가자. | voice/l_eqKeyGot_j.mp3 | 5.0 | OK |
| l_eqOpen_j | 지훈 | 열렸다… 민아야, 거기 있어? | voice/l_eqOpen_j.mp3 | 3.6 | OK |
| l_bcRead_j | 지훈 | 하늘아, 네가 못 한 방송… 이제 내가 대신 읽을게. | voice/l_bcRead_j.mp3 | 5.1 | OK |
| l_eqLocked_s | 서연 | 문이 잠겼어… 안에 누가 있는 것 같아. 예비 열쇠는 경비실 열쇠함에 있대. | voice/l_eqLocked_s.mp3 | 6.7 | OK |
| l_eqKeyGot_s | 서연 | 찾았다, 장비실 예비 열쇠. 선배, 조금만 기다려요. | voice/l_eqKeyGot_s.mp3 | 4.7 | OK |
| l_eqOpen_s | 서연 | 열렸어… 선배! 민아 선배, 들려요? | voice/l_eqOpen_s.mp3 | 4.4 | OK |
| l_bcRead_s | 서연 | 하늘 선배… 선배가 끝내지 못한 방송, 제가 읽을게요. | voice/l_bcRead_s.mp3 | 5.4 | OK |
| mc_start_m | 민아 | 응… 너희가 와 줘서 다행이야. 혼자였으면 못 나갔을 거야. | voice/mc_start_m.mp3 | 5.5 | OK |
| mc_stairs_m | 민아 | 고마워… 사흘 동안 이 계단을 몇 번이나 오르내렸는지 몰라. | voice/mc_stairs_m.mp3 | 5.1 | OK |
| mc_eqroom_m | 민아 | 장비실 문이 뒤에서 철컥 잠겼을 때… 진짜 끝인 줄 알았어. | voice/mc_eqroom_m.mp3 | 5.4 | OK |
| mc_ghost_m | 민아 | 뒤돌아보지 마. 그냥 계속 걸어. | voice/mc_ghost_m.mp3 | 2.8 | OK |
| mc_idle_m | 민아 | …방금 무슨 소리 들리지 않았어? | voice/mc_idle_m.mp3 | 3.0 | OK |
| mc_bcast_m | 민아 | 아까 그 방송… 하늘 언니 목소리, 언니가 말하던 그대로였어. | voice/mc_bcast_m.mp3 | 5.5 | OK |
| mc_outdoor_m | 민아 | 십 년 동안 언니는 이 문을 못 나갔어. 우리가 대신 나가는 거야. | voice/mc_outdoor_m.mp3 | 5.3 | OK |
| mc_gate_m | 민아 | 나가면 제일 먼저 언니한테 전화할 거야. 다 끝났다고. | voice/mc_gate_m.mp3 | 4.9 | OK |
| mc_start_j | 지훈 | 발목은 괜찮아? 천천히 가도 돼. | voice/mc_start_j.mp3 | 3.3 | OK |
| mc_stairs_j | 지훈 | 계단이야. 내 어깨 잡아. | voice/mc_stairs_j.mp3 | 2.4 | OK |
| mc_eqroom_j | 지훈 | 이제 괜찮아. 내가 열쇠 찾아왔잖아. | voice/mc_eqroom_j.mp3 | 3.4 | OK |
| mc_ghost_j | 지훈 | 알았어… 손 놓지 마. | voice/mc_ghost_j.mp3 | 2.5 | OK |
| mc_idle_j | 지훈 | 아니… 바람 소리일 거야. 가자. | voice/mc_idle_j.mp3 | 3.4 | OK |
| mc_bcast_j | 지훈 | 응. 이번엔 끝까지 나갔어. | voice/mc_bcast_j.mp3 | 2.9 | OK |
| mc_outdoor_j | 지훈 | 밖이다. 공기가 다르네. | voice/mc_outdoor_j.mp3 | 2.8 | OK |
| mc_gate_j | 지훈 | 정문까지 조금만 더. | voice/mc_gate_j.mp3 | 2.3 | OK |
| mc_start_s | 서연 | 선배, 발목 괜찮아요? 천천히 가요. | voice/mc_start_s.mp3 | 4.0 | OK |
| mc_stairs_s | 서연 | 계단이에요. 제 어깨 잡으세요. | voice/mc_stairs_s.mp3 | 3.2 | OK |
| mc_eqroom_s | 서연 | 이제 괜찮아요. 제가 열쇠 찾아왔잖아요. | voice/mc_eqroom_s.mp3 | 3.9 | OK |
| mc_ghost_s | 서연 | 네… 선배, 손 놓지 마세요. | voice/mc_ghost_s.mp3 | 3.5 | OK |
| mc_idle_s | 서연 | 아무것도요… 바람 소리일 거예요. 가요. | voice/mc_idle_s.mp3 | 4.0 | OK |
| mc_bcast_s | 서연 | 네. 이번엔 끝까지 나갔어요. | voice/mc_bcast_s.mp3 | 3.2 | OK |
| mc_outdoor_s | 서연 | 밖이에요… 공기가 달라요. | voice/mc_outdoor_s.mp3 | 3.2 | OK |
| mc_gate_s | 서연 | 정문까지 조금만 더요. | voice/mc_gate_s.mp3 | 2.6 | OK |
| cue_check | 민아 | 마이크 체크… 들려? 내가 손 들면 시작이야. | voice/cue_check.mp3 | 4.1 | OK |
| cue_count | 민아 | 스탠바이… 다섯, 넷, 셋… | voice/cue_count.mp3 | 3.8 | OK |
| cue_go | 민아 | 큐! | voice/cue_go.mp3 | 1.1 | OK |
| cue_done | 민아 | 잘했어… 끝까지 나갔어. 언니가 들었을 거야. | voice/cue_done.mp3 | 4.4 | OK |
| mn_hint_ch1_vague | 민아 | 내 캠코더… 1학년 교실 쪽 어딘가에 두고 왔던 것 같아. | voice/mn_hint_ch1_vague.mp3 | 5.6 | OK |
| mn_hint_ch1_how | 민아 | 1학년 1반 교실이야. 영상 안에 내가 본 게 다 남아 있을 거야. | voice/mn_hint_ch1_how.mp3 | 5.0 | OK |
| mn_hint_ch2_vague | 민아 | 교무실은 밤에도 서류 냄새가 나. 오래된 회의록 같은 거 말이야. | voice/mn_hint_ch2_vague.mp3 | 5.3 | OK |
| mn_hint_ch2_how | 민아 | 금고 번호 같은 건 보통 잊으면 안 되는 날로 정하지. 기록에 자꾸 나오는 날짜를 잘 봐. | voice/mn_hint_ch2_how.mp3 | 6.9 | OK |
| mn_hint_ch3_vague | 민아 | 이 학교는 선생님마다 숨겨 둔 게 하나씩 있다는 소문이 있어. | voice/mn_hint_ch3_vague.mp3 | 4.8 | OK |
| mn_hint_ch3_how | 민아 | 손이 안 닿는 데 있는 물건이면 주변 물건을 엮어서 도구를 만들어 봐. 소지품 창에서 합칠 수 있잖아. | voice/mn_hint_ch3_how.mp3 | 7.6 | OK |
| mn_hint_ch4_vague | 민아 | 교장 선생님 방은 늘 잠겨 있었어. 수첩을 꼭 들고 다니셨지. | voice/mn_hint_ch4_vague.mp3 | 5.8 | OK |
| mn_hint_ch4_how | 민아 | 별관 보안 기록하고 CCTV는 경비실 장비랑 이어져 있어. 녹화가 남아 있을지도 몰라. | voice/mn_hint_ch4_how.mp3 | 6.8 | OK |
| mn_hint_ch5_vague | 민아 | 모은 걸 늘어놓기만 해서는 소용없어. 하나로 묶어야 이야기가 되지. | voice/mn_hint_ch5_vague.mp3 | 5.6 | OK |
| mn_hint_ch5_how | 민아 | 소지품 창에서 조각들을 한데 합쳐 봐. 기록부처럼 엮일 거야. | voice/mn_hint_ch5_how.mp3 | 5.1 | OK |
| mn_hint_ch6_vague | 민아 | 4층 방송실 장비는 아직 살아 있어. 전기만 들어오면 말이야. | voice/mn_hint_ch6_vague.mp3 | 5.3 | OK |
| mn_hint_ch6_how | 민아 | 방송을 하려면 전력부터 살려야 해. 지하 전기실 차단기 쪽을 먼저 봐. | voice/mn_hint_ch6_how.mp3 | 5.6 | OK |
| mn_greet_0 | 민아 | …발소리, 우리 둘 것만 맞지? | voice/mn_greet_0.mp3 | 3.0 | OK |
| mn_greet_1 | 민아 | 조금만 천천히 가. 숨이 차. | voice/mn_greet_1.mp3 | 3.2 | OK |
| mn_greet_2 | 민아 | 손전등 꺼지면 말해. 내 거 아직 남았어. | voice/mn_greet_2.mp3 | 4.0 | OK |
| mn_situ_dark_0 | 민아 | 불이 나갔네… 차단기가 내려간 거 아닐까? | voice/mn_situ_dark_0.mp3 | 3.9 | OK |
| mn_situ_dark_1 | 민아 | 층마다 계단 근처에 철제 분전반이 있어. 거기 차단기를 확인해 봐. | voice/mn_situ_dark_1.mp3 | 6.0 | OK |
| mn_situ_late_0 | 민아 | 밤이 꽤 깊었네… 그래도 너랑 같이라 덜 무서워. | voice/mn_situ_late_0.mp3 | 4.9 | OK |
| mn_situ_keys_0 | 민아 | 그거, 잃어버리면 안 돼. 하나하나가 그날 밤의 증거야. | voice/mn_situ_keys_0.mp3 | 5.4 | OK |
| mn_situ_battery_0 | 민아 | 손전등 깜빡거린다. 건전지 남았어? | voice/mn_situ_battery_0.mp3 | 4.0 | OK |
| mn_situ_exploreFew_0 | 민아 | 별관은 2층 구름다리로 건너가면 돼. 거기도 한번 둘러봐. | voice/mn_situ_exploreFew_0.mp3 | 4.8 | OK |
| mn_situ_exploreMany_0 | 민아 | 학교 안 다 돌아봤구나. 나보다 더 잘 알겠다. | voice/mn_situ_exploreMany_0.mp3 | 4.4 | OK |
| mn_react_lightsOut_0 | 민아 | 어? 불 나갔어… 내 옆에 붙어 있어. | voice/mn_react_lightsOut_0.mp3 | 3.8 | OK |
| mn_react_lightsOut_1 | 민아 | 또 정전이야. 분전반부터 보자. | voice/mn_react_lightsOut_1.mp3 | 3.4 | OK |
| mn_react_lightsFixed_0 | 민아 | 불 들어왔다… 이제 좀 살 것 같아. | voice/mn_react_lightsFixed_0.mp3 | 3.2 | OK |
| mn_react_key_0 | 민아 | 찾았다… 하나 더 모였어. | voice/mn_react_key_0.mp3 | 2.8 | OK |
| mn_react_key_1 | 민아 | 이것도 그날 밤 기록이야. 잘 챙겨. | voice/mn_react_key_1.mp3 | 3.4 | OK |
| mn_react_run_0 | 민아 | 같이 가… 너무 빨라! | voice/mn_react_run_0.mp3 | 2.7 | OK |
| mn_react_stairs_0 | 민아 | 계단은 천천히. 그날 밤에도 여기서 미끄러졌었어. | voice/mn_react_stairs_0.mp3 | 5.3 | OK |
| mn_stuck_0 | 민아 | 계속 같은 데서 맴도는 것 같아. 내가 기억나는 걸 말해 줄게. | voice/mn_stuck_0.mp3 | 5.3 | OK |
| mn_stuck_fail | 민아 | 잠깐, 억지로 맞추지 말고 단서를 다시 보자. | voice/mn_stuck_fail.mp3 | 4.0 | OK |
| mn_emo_calm | 민아 | …괜찮아. 천천히 가자. | voice/mn_emo_calm.mp3 | 2.4 | OK |
| mn_emo_uneasy | 민아 | 어두우니까 자꾸 그날 생각이 나… 멀리 가지 마. | voice/mn_emo_uneasy.mp3 | 4.8 | OK |
| mn_emo_curious | 민아 | 이상하다… 저건 그날 밤엔 없었던 것 같은데. | voice/mn_emo_curious.mp3 | 4.5 | OK |
| mn_emo_relieved | 민아 | 휴… 조금은 숨 쉴 것 같아. 고마워. | voice/mn_emo_relieved.mp3 | 3.9 | OK |
| mn_radio_call_j | 지훈 | …들려? 나야. | voice/mn_radio_call_j.mp3 | 2.0 | OK |
| mn_radio_call_s | 서연 | …들려? 나야. | voice/mn_radio_call_s.mp3 | 2.0 | OK |
| mn_radio_open_0_j | 지훈 | 응, 듣고 있어. 무슨 일이야? | voice/mn_radio_open_0_j.mp3 | 3.0 | OK |
| mn_radio_open_0_s | 서연 | 응, 듣고 있어. 무슨 일이야? | voice/mn_radio_open_0_s.mp3 | 3.2 | OK |
| mn_radio_open_1_j | 지훈 | 여기 있어. 천천히 말해. | voice/mn_radio_open_1_j.mp3 | 2.6 | OK |
| mn_radio_open_1_s | 서연 | 여기 있어. 천천히 말해. | voice/mn_radio_open_1_s.mp3 | 2.5 | OK |
| mn_radio_open_2_j | 지훈 | 응, 잘 들려. 거긴 어때? | voice/mn_radio_open_2_j.mp3 | 2.7 | OK |
| mn_radio_open_2_s | 서연 | 응, 잘 들려. 거긴 어때? | voice/mn_radio_open_2_s.mp3 | 2.8 | OK |
| mn_radio_ch1_vague_j | 지훈 | 민아 선배 마지막 메시지에 1학년 교실 얘기가 있었어. | voice/mn_radio_ch1_vague_j.mp3 | 4.4 | OK |
| mn_radio_ch1_vague_s | 서연 | 민아 선배 마지막 메시지에 1학년 교실 얘기가 있었어. | voice/mn_radio_ch1_vague_s.mp3 | 4.8 | OK |
| mn_radio_ch1_how_j | 지훈 | 1학년 1반이야. 선배 캠코더가 거기 있을지도 몰라. | voice/mn_radio_ch1_how_j.mp3 | 4.1 | OK |
| mn_radio_ch1_how_s | 서연 | 1학년 1반이야. 선배 캠코더가 거기 있을지도 몰라. | voice/mn_radio_ch1_how_s.mp3 | 4.4 | OK |
| mn_radio_ch2_vague_j | 지훈 | 그날 밤 기록은 교무실 쪽에 몰려 있을 거야. 회의록 같은 거. | voice/mn_radio_ch2_vague_j.mp3 | 4.8 | OK |
| mn_radio_ch2_vague_s | 서연 | 그날 밤 기록은 교무실 쪽에 몰려 있을 거야. 회의록 같은 거. | voice/mn_radio_ch2_vague_s.mp3 | 5.3 | OK |
| mn_radio_ch2_how_j | 지훈 | 번호로 잠긴 거면, 기록마다 되풀이되는 날짜가 열쇠일 거야. | voice/mn_radio_ch2_how_j.mp3 | 4.7 | OK |
| mn_radio_ch2_how_s | 서연 | 번호로 잠긴 거면, 기록마다 되풀이되는 날짜가 열쇠일 거야. | voice/mn_radio_ch2_how_s.mp3 | 5.3 | OK |
| mn_radio_ch3_vague_j | 지훈 | 교직원 다섯 명, 각자 숨긴 게 있어. 방마다 하나씩. | voice/mn_radio_ch3_vague_j.mp3 | 4.3 | OK |
| mn_radio_ch3_vague_s | 서연 | 교직원 다섯 명, 각자 숨긴 게 있어. 방마다 하나씩. | voice/mn_radio_ch3_vague_s.mp3 | 4.7 | OK |
| mn_radio_ch3_how_j | 지훈 | 손이 안 닿으면 도구를 만들어. 소지품에서 둘을 합칠 수 있잖아. | voice/mn_radio_ch3_how_j.mp3 | 5.1 | OK |
| mn_radio_ch3_how_s | 서연 | 손이 안 닿으면 도구를 만들어. 소지품에서 둘을 합칠 수 있잖아. | voice/mn_radio_ch3_how_s.mp3 | 5.6 | OK |
| mn_radio_ch4_vague_j | 지훈 | 교장이 끝까지 쥐고 있던 게 있어. 수첩부터 봐. | voice/mn_radio_ch4_vague_j.mp3 | 4.1 | OK |
| mn_radio_ch4_vague_s | 서연 | 교장이 끝까지 쥐고 있던 게 있어. 수첩부터 봐. | voice/mn_radio_ch4_vague_s.mp3 | 4.4 | OK |
| mn_radio_ch4_how_j | 지훈 | 별관 보안 기록하고 CCTV, 경비실 장비랑 이어져 있대. 녹화를 찾아봐. | voice/mn_radio_ch4_how_j.mp3 | 5.6 | OK |
| mn_radio_ch4_how_s | 서연 | 별관 보안 기록하고 CCTV, 경비실 장비랑 이어져 있대. 녹화를 찾아봐. | voice/mn_radio_ch4_how_s.mp3 | 6.0 | OK |
| mn_radio_ch5_vague_j | 지훈 | 모은 증거, 따로 두면 그냥 종이야. 하나로 엮어야 해. | voice/mn_radio_ch5_vague_j.mp3 | 5.0 | OK |
| mn_radio_ch5_vague_s | 서연 | 모은 증거, 따로 두면 그냥 종이야. 하나로 엮어야 해. | voice/mn_radio_ch5_vague_s.mp3 | 5.1 | OK |
| mn_radio_ch5_how_j | 지훈 | 소지품 창에서 조각들이랑 직인을 합쳐 봐. | voice/mn_radio_ch5_how_j.mp3 | 3.4 | OK |
| mn_radio_ch5_how_s | 서연 | 소지품 창에서 조각들이랑 직인을 합쳐 봐. | voice/mn_radio_ch5_how_s.mp3 | 3.8 | OK |
| mn_radio_ch6_vague_j | 지훈 | 방송실 장비만 살아나면 돼. 전기가 문제야. | voice/mn_radio_ch6_vague_j.mp3 | 3.8 | OK |
| mn_radio_ch6_vague_s | 서연 | 방송실 장비만 살아나면 돼. 전기가 문제야. | voice/mn_radio_ch6_vague_s.mp3 | 4.0 | OK |
| mn_radio_ch6_how_j | 지훈 | 지하 전기실 예비 퓨즈하고 차단기부터. 그다음 방송실로. | voice/mn_radio_ch6_how_j.mp3 | 5.1 | OK |
| mn_radio_ch6_how_s | 서연 | 지하 전기실 예비 퓨즈하고 차단기부터. 그다음 방송실로. | voice/mn_radio_ch6_how_s.mp3 | 5.4 | OK |
| mn_radio_check_0_j | 지훈 | …들려? 괜찮은지만 말해 줘. | voice/mn_radio_check_0_j.mp3 | 2.5 | OK |
| mn_radio_check_0_s | 서연 | …들려? 괜찮은지만 말해 줘. | voice/mn_radio_check_0_s.mp3 | 2.9 | OK |
| mn_radio_check_1_j | 지훈 | 무전 확인. 거기 조용해? | voice/mn_radio_check_1_j.mp3 | 2.7 | OK |
| mn_radio_check_1_s | 서연 | 무전 확인. 거기 조용해? | voice/mn_radio_check_1_s.mp3 | 2.8 | OK |
| mn_radio_check_2_j | 지훈 | 한참 연락이 없어서. 별일 없지? | voice/mn_radio_check_2_j.mp3 | 3.6 | OK |
| mn_radio_check_2_s | 서연 | 한참 연락이 없어서. 별일 없지? | voice/mn_radio_check_2_s.mp3 | 3.8 | OK |
| mn_radio_stuck_j | 지훈 | 한참 같은 데 있는 것 같아. 내가 아는 거 하나 말해 줄게. | voice/mn_radio_stuck_j.mp3 | 4.4 | OK |
| mn_radio_stuck_s | 서연 | 한참 같은 데 있는 것 같아. 내가 아는 거 하나 말해 줄게. | voice/mn_radio_stuck_s.mp3 | 4.8 | OK |
| intro1_s | 내레이션 | 2008년 10월 12일, 일요일. 저녁 다섯 시 오십 분. 십 년 전 그 사고를 덮어 버린 서린고등학교 너머로… 검붉은 해… | voice/intro1n.mp3 | 11.5 | OK |
| intro2_s | 내레이션 | 사흘 전, 방송부 선배 민아는 1998년 그날 밤 학교가 숨긴 진실을 파헤치겠다며 혼자 밤의 학교로 숨어 들어갔다. 그 뒤로… | voice/intro2n.mp3 | 20.5 | OK |
| intro3_s | 민아 | 나야, 민아. 이 메시지가 언제 들어갈지 모르겠어… 여기 신호가 이상해. 십 년 전 그날 밤, 학교는 사고를 그냥 실종으로 … | voice/intro3n.mp3 | 20.6 | OK |
| intro4_s | 서연 | 선배… 사흘 동안 문자 하나 없더니, 이런 메시지만 남기면 어떡해요. 선배가 찾던 거, 제가 끝까지 찾아낼게요. 그리고 선배… | voice/intro4n_s.mp3 | 10.8 | OK |
| intro1_j | 내레이션 | 2008년 10월 12일, 일요일. 저녁 다섯 시 오십 분. 십 년 전 그 사고를 덮어 버린 서린고등학교 너머로… 검붉은 해… | voice/intro1n.mp3 | 11.5 | OK |
| intro2_j | 내레이션 | 사흘 전, 방송부 선배 민아는 1998년 그날 밤 학교가 숨긴 진실을 파헤치겠다며 혼자 밤의 학교로 숨어 들어갔다. 그 뒤로… | voice/intro2n.mp3 | 20.5 | OK |
| intro3_j | 민아 | 나야, 민아. 이 메시지가 언제 들어갈지 모르겠어… 여기 신호가 이상해. 십 년 전 그날 밤, 학교는 사고를 그냥 실종으로 … | voice/intro3n.mp3 | 20.6 | OK |
| intro4_j | 지훈 | 사흘째 연락 두절에… 음성 메시지 하나. 민아 너, 진짜 혼자서 이 학교를 파헤치러 들어간 거야? 기다려. 네가 찾던 진실,… | voice/intro4n_j.mp3 | 12.0 | OK |
| newspaper_reporter | 기자 한진우 | 서린일보 사회부 한진우입니다. 어젯밤 열한 시 이십 분경, 서린고 본관 정전 직후 3학년 윤하늘 양이 실종됐습니다. 학교 측… | voice/news_rep.mp3 | 19.2 | OK |
| tape_homeroom | 담임 정은수 | 교감은 출석부에 결석이라고 적으라더군요. 저는 끝까지 쓰지 않았어요. 삼 년 내내, 아침마다 제일 먼저 등교하던 아이였으니까… | voice/vo_homeroom_tape.mp3 | 12.4 | OK |
| tape_science | 과학부장 | 예비 퓨즈를 찾느라 과학 준비실에 있었습니다. 펌프 소리가 끊기는 걸 들었어요. 아이가 아래 있다는 말을 듣고도, 전기부터 … | voice/vo_astro_log.mp3 | 14.3 | OK |
| tape_pe | 체육부장 | 체육관 기록석, 강태식이다. 그날 밤 나는 관람석 불을 끄고 있었다. 지하에서 쿵쿵거리는 소리를 들었지. 배관 소리인 줄 알… | voice/vo_pe_tape.mp3 | 15.4 | OK |
| tape_librarian | 서다은 | 하늘이가 안에서 그만하라고 했는데도… 우린 웃었어요. 정전이 나니까 다 도망쳤고요. 누구라도 이걸 들으면, 그 목소리를 밖으… | voice/vo_dorm_student.mp3 | 12.0 | OK |
| tape_counselor | 상담교사 | 상담을 마치고 나오는데, 하늘이가 방송 원고를 보여 줬어요. 자기가 꼭 하겠다고. 지하에서 두드리는 소리, 저도 들었어요. … | voice/vo_lib_confess.mp3 | 12.1 | OK |
| tape_guard_patrol | 경비원 박종철 | 순찰 일지, 밤 열한 시 사십 분. 정전 직전에 펌프실 쪽에서 문 두드리는 소리가 났어유. 열쇠는 교무부장이 가져갔다고 혔고… | voice/mtape_2.mp3 | 15.2 | OK |
| vo_guard_logbook | 경비원 박종철 | 경비 일지를 넘길 때마다 그날이 생각나. 교무부장은 열쇠를 쥐고 정문만 잠그라 혔고, 나는 시키는 대로 혔지. 그게 평생 걸… | voice/vo_guard_log.mp3 | 12.3 | OK |
| tape_principal_secret | 교장 | 만년필을 내려놓네. 학교 이름이 신문에 나는 게 두려웠어. 그 아이 부모에게조차 정전 얘기는 하지 말라고 했지. 그게 내가 … | voice/vo_principal_nb.mp3 | 11.2 | OK |
| vo_principal_notebook | 교장 | 새벽 네 시. 교육청에 올릴 보고서를 세 번 고쳐 썼네. 정전도, 펌프실도, 전부 지워 버렸지. 마지막 장에 그 아이 이름을… | voice/vo_principal_dawn.mp3 | 13.5 | OK |
| newspaper_read_j | 지훈 | 집에 가다 사라졌다면서, 펌프실 철문은 밖에서 잠겨 있었다… 이건 사고가 아니라 은폐야. 좋아, 가설을 세워 보자. 하나씩 … | voice/news_j.mp3 | 11.0 | OK |
| newspaper_read_s | 서연 | 귀가 중 실종인데… 펌프실 문은 밖에서 잠겨 있었다고? 말이 안 맞아. 선배도 여기서부터 의심했던 거야. 가설부터 세워 보자… | voice/news_s.mp3 | 13.9 | OK |
| vo_newspaper | 기자 한진우 | 기사에 인용된 녹취를 그대로 옮깁니다. "정전은 단순 사고, 학생은 귀가 중 실종이다. 펌프실 얘기는 이 방을 나가는 순간 … | voice/news_quote.mp3 | 15.1 | OK |
| vo_dorm2f_student | 서다은 | 정독실 불 끄고 몰래 빠져나왔어요. 수아 언니가… 하늘 언니 펌프실에 잠깐만 가둬서 겁만 주자고 했어요. 저는 계단에서 망만… | voice/vo_dorm_lookout.mp3 | 17.9 | OK |
| vo_dorm2f_loop | 민아 | 민아의 취재 녹음. 열두 개의 명찰이 있어. 그날 밤 학교에 남아 있던 열두 명 거야. 명찰 주인들의 증언을 다 모으면, 학… | voice/mtape_6.mp3 | 18.6 | OK |
| note_n_guard_diary | 경비원 박종철 | [1998년 10월 12일 당직 경비원 박종철 순찰 일지] • 22:45 — 본관 지하 B1 배수 펌프실 환기구 쪽에서 둔탁… | voice/nd_n_guard_diary.mp3 | 38.0 | 미사용 — 문서는 nv_n_guard_diary 로 낭독 |
| note_n_principal_tape | 교장 | [1998년 10월 12일 23:10 교장실 극비 녹취록 — 제9대 교장] “지하 배전반 노후 합선과 펌프실 감금 사고가 경… | voice/nd_n_principal_tape.mp3 | 41.9 | 미사용 — 문서는 nv_n_principal_tape 로 낭독 |
| note_n_seomun_ilbo | 기자 한진우 | [서린일보 특별 호외 — 제4102호 (1998년 10월 13일 화요일)] “서린고 3학년 윤하늘 양 심야 실종… 지하 펌프… | voice/news_rep.mp3 | 19.2 | 미사용 — 문서는 news_rep 로 낭독 |
| note_n_bunker_audit | 교무부장 | [1998 재단 특별감사 기밀문서 — 지하 방공호 보존서고] 1. 지하 펌프실 배전반 노후 및 외부 잠금 방치로 인한 안전사… | voice/nd_n_bunker_audit.mp3 | 17.7 | 미사용 — 문서는 nv_n_bunker_audit 로 낭독 |
| note_n_dorm2f_diary | 사감 | [청운학사 2층 204호 사생 일기 — 1998. 10. 12] 2층 심야 정독실 창문 너머로 본관 전체가 꺼지는 걸 봤다.… | voice/nd_n_dorm2f_diary.mp3 | 21.2 | 미사용 — 문서는 nv_n_dorm2f_diary 로 낭독 |
| note_n_timer | 내레이션 | 민아가 갇혀 있던 방송실 장비실 선반 — 먼지 하나 없는 카세트 데크와 기계식 예약 타이머가 23:40에 맞춰져 있다. 타이… | — | — | 녹음 없음 |
| note_nx_ups | 내레이션 | [한빛전기 — 작업 확인서 No. 98-0417] 현장: 서린고 본관 4층 방송실 · 작업일 1998. 9. 28 내용: 방… | — | — | 녹음 없음 |
| note_nx_diary98 | 내레이션 | [1998년 10월 12일 밤 — 수아] 10시 반. 겁만 주자고 한 건 나였다. 준호 선배가 문을 잠그고, 열쇠를 들고 교… | — | — | 녹음 없음 |
| note_nx_slip | 내레이션 | 공책을 찢어 접은 쪽지. 펌프실 철문 아래 틈에 끼어 물에 번져 있다. 「하늘아, 딱 10분만! 준호 선배가 금방 열어 줄 … | — | — | 녹음 없음 |
| note_nx_paper08 | 내레이션 | [서현고 소식 제87호 · 2008년 9월 22일 — 방송부 기획 연재 ①] 「폐교된 서린고, 해마다 10월 12일 밤 11… | — | — | 녹음 없음 |
| note_nx_memo08 | 내레이션 | [2008. 10. 8 — 서현고 방송부 지도교사 → 민아] 서린고 취재 기획안은 반려한다. 폐교 건물은 교육청 관리 구역이… | — | — | 녹음 없음 |
| note_nx_cam1 | 내레이션 | [REC ● 2008.10.09 23:38:12 — 화면 녹취] 손전등 빛이 흔들리는 복도. 민아의 숨소리. “지금 23시 … | — | — | 녹음 없음 |
| note_nx_cam2 | 내레이션 | [REC ● 2008.10.09 23:51:47 — 화면 녹취] 방송실 문 유리창에 렌즈를 댄다. 안쪽 장비실, 카세트 데크… | — | — | 녹음 없음 |
| note_nx_guard98 | 내레이션 | [경비 수첩 — 1998. 10. 12 야간 · 볼펜 메모] 23:05 본관 지하 쪽 학생 소리 — 무전 1회. 응답 없음.… | — | — | 녹음 없음 |
| sg_sg_class | 출처 불명 방송 | 다들... 여기 있어... 내 자리 지우지 마... | — | — | 녹음 없음 |
| sg_sg_corr | 출처 불명 방송 | 집에 갈 시간이 지났는데... | — | — | 녹음 없음 |
| sg_sg_toilet | 출처 불명 방송 | 거울 속에... 내가 안 보여... | — | — | 녹음 없음 |
| sg_sg_stairs | 출처 불명 방송 | 위층엔... 아무도 없어... | — | — | 녹음 없음 |
| sg_sg_art | 출처 불명 방송 | 빨간색이... 아직 부족해... | — | — | 녹음 없음 |
| sg_sg_music | 출처 불명 방송 | 피아노... 같이 칠래...? | — | — | 녹음 없음 |
| sg_sg_gym | 출처 불명 방송 | 체육 시간... 끝났어...? | — | — | 녹음 없음 |
| sg_sg_roof | 출처 불명 방송 | 아래에서... 누가 내 이름을 불렀어... | — | — | 녹음 없음 |
| sg_sg_pool | 출처 불명 방송 | 물이... 아직도 차가워... | — | — | 녹음 없음 |
<!-- VO-TABLE:END -->
