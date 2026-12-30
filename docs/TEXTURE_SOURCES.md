# 텍스처 출처 · 라이선스

| 세트 (assets/tex) | 원본 | 출처 | 라이선스 | 가공 | 쓰는 곳 |
|---|---|---|---|---|---|
| terrazzo_{map,normal,rough}.webp | terrazzo_tiles (1K) | https://polyhaven.com/a/terrazzo_tiles | CC0 | 채도 0.35 (회백 도끼다시 쪽으로), webp | 본관 · 별관 복도 바닥 `terr` |
| plaster_{map,normal,rough}.webp | plastered_wall_02 (1K) | https://polyhaven.com/a/plastered_wall_02 | CC0 | 채도 0.6 · 밝기 1.08, 아이보리 틴트는 재질 색 | 벽 `wall` |

Poly Haven 원본은 이미 이음매 없이 반복되는(tileable) 텍스처라, 별도의 Blender 이음매 처리는 하지 않았다. 노멀은 OpenGL(nor_gl) 기준이다.
그 밖의 기존 세트는 assets/tex/CREDITS.md 를 본다.

## 2차 (천장 · 걸레받이 · 외벽 · 지하 배관 · 아스팔트)

| 세트 | 원본 | 출처 | 라이선스 | 가공 | 쓰는 곳 |
|---|---|---|---|---|---|
| wainpc_{normal,rough} | painted_concrete (1K) | https://polyhaven.com/a/painted_concrete | CC0 | 색 맵 미사용 (얼룩이 위장무늬처럼 보여 절차 녹색 유지) | 걸레받이 `wain` 요철 |
| extconc_* | painted_concrete_02 (1K) | https://polyhaven.com/a/painted_concrete_02 | CC0 | 채도 0.7, 미색 틴트는 재질 색 | 외벽 `brick` |
| rust_* (교체) | rusty_metal_02 (1K, 이전 512) | https://polyhaven.com/a/rusty_metal_02 | CC0 | webp | 지하 · 배관 녹슨 철 (world.js mRust) |
| asphalt_{normal,rough} | asphalt_02 (1K) | https://polyhaven.com/a/asphalt_02 | CC0 | 색 맵 미사용 | 교직원 주차장 요철 · 거칠기 (campusGrounds2008.js) |

facilityRebuild.js 복도 인조석 `TERR` 도 terrazzo_* 실사 세트로 바꿨다.

천장: OfficeCeiling001 을 시험했으나 600각 줄눈이 안 보이고 손전등 아래 하얗게 날아가 절차 텍스로 되돌렸다.
화장실 타일: long_white_tiles 를 시험했으나 1.2m 반복에서 줄눈이 거의 안 보여 절차 200각 타일로 되돌렸다.
녹슨 철: 구운 d2_tex_rust_* 를 rusty_metal_02 실사 세트로 다시 만들었다 (게임은 구운 파일을 먼저 쓴다).

## 3차 (체육관 개선 10건)

| 세트 | 원본 | 출처 | 라이선스 | 가공 | 쓰는 곳 |
|---|---|---|---|---|---|
| gym_floor_map.webp (1024) | wood_floor_worn (1K diff) | https://polyhaven.com/a/wood_floor_worn | CC0 | Blender 5.3 에서 19.4 × 21.4m 코트 한 장으로 구움: 바니시 호박색 틴트(.95, .74, .50) · 코트선(흰 농구 · 노랑 배구 · 초록 배드민턴, 예전 makeCourt 배치) · 고무 밑창 자국 260개(옅게). 검은 얼룩 없음 | 체육관 바닥 `mCourt` (world.js buildGym) |
| gym_apron_map.webp (512 × 282) | brown_planks_05 (1K diff) | https://polyhaven.com/a/brown_planks_05 | CC0 | Blender 에서 2 × 1.1m 한 칸으로 구움, 가로 반복 | 무대 앞판 `apron` (facilityDetail2.js gym) |
| gym_wire_map.webp (256, 알파) | 직접 그림 (Blender 절차 마름모 철망) | — | CC0 (자체 제작) | 0.6m 반복 · 반투명 섞기(밉맵에서 철사가 사라지지 않게) | 창 보호 철망 `wire` (facilityDetail2.js gym) |

참고로 내려받은 painted_plaster_wall · velour_velvet · blue_painted_planks(Poly Haven CC0)는 시안 비교에만 썼고 게임에는 넣지 않았다.

## 4차 (바깥 캠퍼스 실사 — outdoorTex.js)

모두 Blender 5.3 라이브 창에서 게임 UV 한 칸(미터)에 맞춰 원본을 정수 번 반복해 이음매 없이 다시 구웠다 (색은 Standard, 노멀 · 거칠기는 Raw 로 그대로).
재질만 바꿨고 메시 · 위치 · 충돌은 그대로다 (새 드로우콜 없음).

| 세트 (assets/tex) | 원본 | 출처 | 라이선스 | 가공 | 쓰는 곳 |
|---|---|---|---|---|---|
| track_{map,normal,rough} (교체, 1K) | rubberized_track | https://polyhaven.com/a/rubberized_track | CC0 | 4m 한 칸 = 원본 2m × 2, 조금 바랜 붉은색 (.9, .86, .84) | 운동장 우레탄 트랙 (world.js PB('track')) — campusGrounds2008.js 의 마사토 덮어쓰기는 뺐다 |
| masato_{map,normal} (1K) | baseball_playground | https://polyhaven.com/a/baseball_playground | CC0 | 2m 한 칸 (원본 3m 한 장), 밝고 누렇게 (1.04, 1.0, .9) | 트랙 안 마사토 운동장 · 옛 터 흙 (campusVisuals.js turfMaterial) |
| lawn_map (2K) · lawn_normal (1K) | sparse_grass | https://polyhaven.com/a/sparse_grass | CC0 | 8m 한 칸 = 원본 2m × 4, 10월 저녁 누런 잔디 (.86, .9, .74) | 캠퍼스 지면 (world.js groundMat) |
| paver_{map,normal} (1K) | concrete_pavers | https://polyhaven.com/a/concrete_pavers | CC0 | 4m 한 칸 = 원본 1.92m × 2, 회색 쪽 (.92, .93, .95) | I형 인터로킹 보도블록 (world.js pave · 서쪽 교차로 · rebuildGame 연결 보도) |
| asph_{map,normal} (1K) | worn_asphalt | https://polyhaven.com/a/worn_asphalt | CC0 | 8m 한 칸 = 원본 2m × 4, 어둡게 (.78, .78, .8) + 예전 절차 텍스처와 같은 자리의 노란 중앙 점선 | 남쪽 대로 · 서쪽 교차로 (world.js asph) |
| curb_{map,normal} (512) | concrete_floor_worn_001 | https://polyhaven.com/a/concrete_floor_worn_001 | CC0 | 2m 한 칸 (원본 3m 한 장) | 인도 연석 · 모래밭 연석 |
| wallbrick_{map,normal} (1K) | brick_wall_10 | https://polyhaven.com/a/brick_wall_10 | CC0 | boxMesh UV 1 = 4m = 원본 1.9m × 2, 붉게 (1.1, .92, .86) | 남쪽 외곽 담장 (campusGrounds2008.js, 예전 캔버스 brickTex) |
| bark_{map,normal} (512) | tree_bark_03 | https://polyhaven.com/a/tree_bark_03 | CC0 | 1.2m 한 칸, 채도 .18 로 이끼를 빼 회갈색 | 은행나무 줄기 |
| ginkgo_leaf_map (1K) | LeafSet009 | https://ambientcg.com/a/LeafSet009 | CC0 | 잎 1700장을 회색으로 뺀 뒤 노랑 · 금색 · 연두 · 초록으로 물들여 어두운 바탕에 흩뿌림, 1.6m 한 칸 (가장자리는 반대편에 한 번 더) | 은행나무 수관 |
| chainlink_map (1K, 알파) | Fence006 | https://ambientcg.com/a/Fence006 | CC0 | Color + Opacity 를 알파 한 장으로, 아연도 회색 (.72, .74, .74), 0.6m 한 칸 | 운동장 · 테니스장 펜스 (megaCampus15000.js, 월드 좌표 UV) · 담장 위 철망 |

운동장 트랙은 사용자 결정으로 붉은 우레탄을 되살렸다(흰 레인 선 그대로), 안쪽 운동장만 마사토.
외벽(facade · extconc · brick)은 이미 CC0 실사 세트라 그대로 두었다.
거칠기 맵은 트랙(PBR 세트라 세 장 필요)만 두고, 나머지는 구운 결과가 거의 한 값이라 평균값(OUT_ROUGH)으로 대신했다.

## 5차 (바깥 소품 모델 — outdoorModels.js · assets/models/out08/out08.glb)

8차 감사 후속. 모델은 Blender 5.3 라이브 창에서 bpy 로 직접 만들었다 (외부 모델 없음 · 이미지 없이 모양 · UV · 재질 이름만 GLB 로).
게임은 재질 이름(wood · paint · grey · iron · conc · lens · leaf · signs)으로 아래 CC0 텍스처 재질을 입히고, 모델 · 재질마다 InstancedMesh 하나로 그린다.
자리 · 방향은 예전 배치 그대로 (streetV2 는 기존 인스턴스 행렬을 그대로 옮겨 쓴다). 가로등 빛만 새 렌즈 아래로 옮겼다.

| 세트 (assets/tex) | 원본 | 출처 | 라이선스 | 가공 | 쓰는 곳 |
|---|---|---|---|---|---|
| timber_map (1K) · timber_normal (512) | rough_wood | https://polyhaven.com/a/rough_wood | CC0 | 1m 한 칸, 회색 풍화 원목 → 오일스테인 갈색 (1.18, .74, .44) · 채도 .55 | 파고라 기둥 · 보 · 살대 · 평상, 벤치 살, 야외 게시판 (결 = 긴 축) |
| paintmetal_map (1K) · paintmetal_normal (512) | green_metal_rust | https://polyhaven.com/a/green_metal_rust | CC0 | 1m 한 칸, 원본 초록 그대로 (녹 흘러내림) | 휴지통 · 분리수거장 가림막 · 파고라 철 기둥 · 정문 철문 · 농구장 기둥 · 펜스 틀 |
| greymetal_map (1K) | green_metal_rust | https://polyhaven.com/a/green_metal_rust | CC0 | 같은 원본을 채도 .12 · 밝게 (녹 자국만 남은 회색 도장) | 코브라 가로등 · 자판기 옆판 · 주철 벤치 다리(어둡게) · 자전거 보관소 틀 · 도서관 철제 서류함 |
| shutter_map (512) · shutter_normal (512) | painted_metal_shutter | https://polyhaven.com/a/painted_metal_shutter | CC0 | 512 로 줄임 | 동네 상가 닫힌 가게 롤러 셔터 (neighborhood2008.js 간판 아틀라스) · 자전거 보관소 골진 폴리카보네이트 지붕 법선 |
| vine_leaf_map (1K, 알파) | LeafSet009 | https://ambientcg.com/a/LeafSet009 | CC0 | 줄기 9가닥에 잎을 늘어뜨린 등나무 카드 (10월: 초록 · 연두 · 노란 잎), 위쪽은 시렁 위 잎 무더기 | 파고라 덩굴 묶음 (out08 vine) |
| books_map (1024 × 768) | (직접 그림) | Blender 절차 생성 | — | 2 × 2 칸, 한 칸 = 0.4 × 0.3m 책 묶음 (두께 · 높이 · 색 · 금박 띠 · 라벨 · 청구기호 스티커 무작위) | 대도서관 서가 (megaCampus15000.js) |
| signs08_map (1K) · signs08_em (512) | (직접 그림) | Blender 절차 생성 · 글꼴 맑은 고딕 (Windows 시스템 글꼴로 글자를 그림) | — | 왼쪽 절반 = 2008 음료 자판기 앞판 (캔 3단 6열 · 가격 · 동전부 · 꺼내는 곳) · 오른쪽 = 분리수거장 현판 + 분류 라벨 4 · 남는 칸 교명 동판, 발광 맵은 진열창 · 버튼만 | 자판기 · 분리수거장 (out08 vending · recycle_station) |

| 모델 (out08.glb 노드) | 삼각형 | 재질 | 자리 (예전 것) |
|---|---|---|---|
| lamp_cobra — 2008 나트륨 코브라 가로등 (콘크리트 기초 · 앵커 볼트 · 팔각 받침 · 테이퍼 기둥 · 굽은 팔 · 물방울 등갓 · 볼록 렌즈) | 1028 | conc · grey · iron · lens | streetV2 가로등 (기둥 · 받침 · 팔 · 등갓 상자) · campusVisuals 캠퍼스 가로등 14 |
| bench — 주철 다리 목재 벤치 (좌판 살 4 · 등받이 살 3 · 팔걸이) | 588 | iron · wood | streetV2 벤치 (좌판 · 등받이 · 다리 상자) |
| bin — 원통 도장 철판 휴지통 (돔 뚜껑 · 투입구 · 띠) | 504 | paint · iron | streetV2 휴지통 (원통 · 뚜껑) |
| recycle_station — 분리수거장 (초록 철판 가림막 · 현판 · 뚜껑 달린 분류함 4 · 라벨) | 796 | paint · signs · iron | game.js 서편 광장 (E) 분리수거함 (상자 · 판) |
| vending — 2008 음료 자판기 (진열창 발광) | 168 | grey · iron · signs | megaCampus15000.js 발광 자판기 GLB 3곳 (옛 모형은 v578 에서 지움) |
| gate_leaf — 정문 철문 한 짝 (창날 창살 19 · 고리 띠 · 아래 철판) | 1278 | paint | world.js 정문 철문 두 짝 (막대 상자) |
| vine — 등나무 덩굴 묶음 (세로 카드 3 + 시렁 위 카드) | 8 | leaf | game.js 서편 광장 파고라 (F) 6 (등나무 쉼터 둘은 v578 부터 outdoorBuild.js 의 줄기 · 잎 모종) |

같은 차수에 재질만 바꾼 것: 농구장 펜스 = 초록 피복 철망 (chainlink_map · 월드 UV), 코트 = 닳은 콘크리트(curb) 위 도장, 기둥 · 틀 = paint, 백보드 = 투명 아크릴 (흰 바탕만 비침 · 선은 불투명),
본관 정면 층 띠 · 캐노피 = 노출 콘크리트(curb) + 알루미늄 앞판 · 교명판 = 화강석 위 청동 글씨 (2048 캔버스), 동네 상가 간판 아틀라스 2배 (2048 · 라이트박스 · 알루미늄 새시 · 셔터).

## 6차 (급식실 리모델 — cafeModels.js · assets/models/cafe09/cafe09.glb)

> v558: 급식실을 철거하고 다시 지으면서 cafe09.glb 와 cafe_*_map 텍스처는 뺐다. 새 건물은 `cafePlan.js` → CAD(`tools/cad/cafe_cad.py`) → `tools/tex/cafe_shell.py` · `cafe_kit.py` 로 만들고 출처는 assets/models/fac/credits.json 에 있다. cafe_steel_map 만 가구 굽기 원본으로 `tools/tex/src/` 에 남겼다. 아래 표는 기록용이다.

참고 시안대로 같은 방 크기(18 × 17.4m) 안에서: 일체형 식탁(스테인리스 상판 · 주황 원형 의자 고정) · 데코타일 바닥 · 기둥 파랑/흰 타일 징두리 · 큰 서편 창 · 배식대(유리 가림막 · 웰 6 · 오늘의 급식 메뉴판) · 식판/수저 · 퇴식구 회수 카트 · 자판기 · 분리수거함 · 포스터 · 시계 · 화분 · 매입 형광등 격자 · 기둥 TV · 현수막.
모델은 Blender 5.3 headless(bpy 스크립트, GUI 창 미사용)로 지어 모든 모서리 베벨(3.5mm · 2단) + 가중 법선(Weighted Normal)으로 다듬고, 두 번째 UV(UV2)에 Cycles(OptiX GPU) AO 를 구워 모양 · UV · UV2 · 재질 이름만 GLB 로 내보내고, 게임이 재질 이름으로 재질을 입혀 모델 × 재질마다 InstancedMesh 하나로 그린다.
글자(메뉴판 · 포스터 · 현수막 · 분리수거 라벨 · 시계 · 자판기 앞판)는 모두 게임 안 캔버스에 OFL 글꼴(vendor/fonts — Noto Sans KR · Nanum Gothic Coding)로 그린다. 상표 · 실제 업체 이름 없음.

| 세트 (assets/tex) | 원본 | 출처 | 라이선스 | 가공 | 쓰는 곳 |
|---|---|---|---|---|---|
| cafe_floor_map (1K) · cafe_floor_normal (512) · cafe_floor_rough (512) | floor_tiles_06 | https://polyhaven.com/a/floor_tiles_06 | CC0 | 3m 원본(75cm 체커) → 1.6m 한 장(40cm 데코타일 4 × 4), 채도 .35 · 칸 대비 .55 · 밝은 회베이지 | 급식실 식사 공간 바닥 (가벽 남쪽 · facilityRebuild F01 덮개 제외). 거칠기 맵(줄눈 거칠 · 칸마다 편차) + envMap 1.4 로 반사 |
| cafe_steel_map (1K) · cafe_steel_normal (512) · cafe_steel_rough (512) | Metal009 (Brushed Metal) | https://ambientcg.com/a/Metal009 | CC0 | 0.6m 한 장, 채도 0 · 밝기 맞춤 | 헤어라인 스테인리스 (식탁 상판 · 배식대 · 식판 · 카트 · 국솥 · 후드 · 덕트) |
| cafe_paint_normal (512) · cafe_paint_rough (512) | Metal012 (Painted Metal) | https://ambientcg.com/a/Metal012 | CC0 | 색 맵은 버리고 노멀 · 거칠기만 | 식탁 철 프레임 · 의자 다리 도장 |
| cafe09_ao_<모델>_map (512, 식탁 · 배식대 1K) × 9 | (직접 구움) | 자체 제작 — Blender Cycles AO 베이크 (UV2, OptiX GPU) | CC0 (자체 제작) | 흐림 1px · webp | 모델마다 aoMap (channel 1) |
| cafe_floor_ao_map (2048 × 1024) | (직접 구움) | 자체 제작 — Blender Cycles AO 베이크 (식당 바닥 + 식탁 · 배식대 · 벽 · 기둥 배치 그대로) | CC0 (자체 제작) | 곱하기 블렌드 판으로 직접광 아래도 접촉 그림자 | 식당 바닥 (x −47.7 ~ −30.3 · z 12.4 ~ 21.7) |
| cafe_wain_map (512) · cafe_wain_normal (256) | (직접 그림) | 자체 제작 — Python 절차 생성 (10cm 유약 타일 8 × 8 · 줄눈 · 칸마다 색 편차) | CC0 (자체 제작) | 0.8m 한 장, 파란 띠는 같은 맵 × 파랑 재질 색 | 식당 기둥 징두리 (흰 1.2m + 위 · 아래 파란 띠) |
| (게임 캔버스) cafe09 아틀라스 1024 · 메뉴판 · 포스터 2 · 현수막 · 자판기 앞판 | (직접 그림) | cafeModels.js 캔버스 | — | 음식 6가지 결 · 플라스틱 색 · 라벨 · 시계 문자판 · 캔 진열창 (상표 없음) | 아래 모델 · 판 |

| 모델 (cafe09.glb 노드) | 삼각형 | 재질 | 자리 (예전 것) |
|---|---|---|---|
| cafe_table — 일체형 식탁 1.8 × .75 (스테인리스 상판 · 회색 철 프레임 · 주황 원형 의자 6 고정) × 12 | 6146 | steel · steel_dk · frame · atlas | 식탁 상자 + 다리 + 합판 의자 72 (같은 자리 · 충돌 · 상판 .74) |
| serve_line — 배식대 7.2m (하부장 · 웰 6 = 쌀밥 · 제육볶음 · 미역국 · 계란말이 · 김치 · 샐러드 · 기울어진 유리 가림막 · 위 선반 · 둥근 봉 식판 레일) | 17082 | steel · steel_dk · glass · atlas | 배식대 상자 · 웰 판 · 유리 판 (충돌 그대로) |
| tray_stack — 식판 24장 · 수저통 2 (배식대 서쪽 끝) | 7048 | steel · atlas | 새로 |
| tray_cart — 식판 회수 카트 (레일 10단 · 바퀴) × 2 | 5652 | steel · atlas | 새로 (퇴식구 반납대 앞) |
| bin_set — 분리수거함 3 (일반 · 음식물 · 재활용, 투입구 · 라벨) | 1296 | atlas | 스테인리스 상자 3 + 간판 |
| tv — 2008 벽걸이 LCD (기둥 남쪽 면) | 432 | atlas | 새로 |
| clock — 벽시계 (가벽 식당 면) | 284 | atlas | 새로 |
| plant — 고무나무 화분 × 2 | 228 | atlas | 새로 |
| vending — 음료 자판기 × 2 (남벽 동쪽, 진열창 발광) | 792 | atlas · vend | 새로 (남벽 x −34 창 그림 자리) |
| kettle — 국솥 (원통 솥 · 뚜껑 · 손잡이 · 다리 · 기울임 축) × 3 | 3324 | steel · steel_dk · frame | 원통 솥 (같은 자리 · 충돌) |
| hood — 후드 (경사 갓 · 테두리 · 필터) × 2 (국솥 줄은 늘려 씀 · 가스레인지) | 1096 | steel · steel_dk | 상자 후드 (소화 노즐 그대로) |
| duct — 배기 덕트 × 2 | 456 | steel · steel_dk | 상자 덕트 |

같은 차수: 식당 9등을 매입 형광등 격자(등마다 4장 = 36장)로 — 광원 · 스위치 · 전원 · 깜빡임은 등 9개 그대로 (발광판 InstancedMesh 가 등의 mesh). 서편 식당 창 2.4 × 1.6 → 2.8 × 2.0m.

## 나무 · 관목 실물 모델 (vegModels.js · assets/models/veg09/veg09.glb)

예전 저폴리 덩어리(캠퍼스 수관 Icosahedron 4덩이 · 동네 가로수 Icosahedron · 광장 · 화단 · 화분 Dodecahedron)를 실물 모델로 바꿨다.
모델은 Blender 5.3 headless(bpy 스크립트, GUI 창 미사용)로 지었다:
- 나무: 줄기 + 가지는 평행 이동 틀 원통 메시이고, 잎은 알파 잎 뭉치 카드다.
- 잎 카드: 양면은 뒤집은 삼각형으로 만든다. 법선은 수관 바깥쪽을 향하고, 정점색으로 AO(수관 속 · 아래쪽일수록 어둡게)를 넣는다.
- 종 3 (은행 · 느티 · 벚) × LOD 2, 관목 2 (회양목 · 철쭉), 화분 1 (고무나무).
- GLB 에는 모양 · UV · 정점색 · 법선 · 재질 이름만 넣고, 이미지는 넣지 않는다.

게임은 모델 × LOD × 재질마다 InstancedMesh 하나로 그린다:
- 카메라 거리로 LOD0(42m) / LOD1(300m) / 안 그림을 고른다. 동네는 250m, 저사양은 150m.
- 잎에만 개체 색(instanceColor)을 쓴다. 가을 재채색(campusGrounds2008)은 그대로다.
- 캠퍼스 나무 120그루는 예전 수관 InstancedMesh 를 숨김 원본으로 남긴다. 재배치 · 담장 밖 숨김 · 가을 재채색(전역 난수 소비)이 예전처럼 그 원본에 일어나고, 종은 색으로 고른다 (붉은 단풍 = 벚 · 노랑 = 은행 · 그 밖 = 느티).
- 자리 · 난수 순서는 바꾸지 않았다.

| 세트 (assets/tex) | 원본 | 출처 | 라이선스 | 가공 | 쓰는 곳 |
|---|---|---|---|---|---|
| veg_leaf_map (2048 × 1024, 4 × 2 칸) | LeafSet001 · LeafSet015 · LeafSet007 · LeafSet002 · LeafSet013 · LeafSet018 | https://ambientcg.com/a/LeafSet001 · https://ambientcg.com/a/LeafSet015 · https://ambientcg.com/a/LeafSet007 · https://ambientcg.com/a/LeafSet002 · https://ambientcg.com/a/LeafSet013 · https://ambientcg.com/a/LeafSet018 | CC0 | 잎 낱장을 떼어(연결 성분) 가지 + 잎 뭉치 카드로 다시 배치. 은행잎은 LeafSet007 노란 잎 결을 부채꼴(가운데 홈 · 잎맥)로 오려 만든다. 채도 .42 · 평균 밝기 .6 (색은 개체 색이 준다) | 칸: 은행 · 느티(001) · 벚(015 붉은 단풍) · 회양목(002) · 철쭉(013) · 고무나무(018) · 먼 거리 은행 · 먼 거리 느티/벚 |
| veg_bark_ginkgo_map · _normal (512) | bark_brown_01 | https://polyhaven.com/a/bark_brown_01 | CC0 | 1K → 512 webp | 은행 줄기 · 가지 |
| veg_bark_zelkova_map · _normal (512) | japanese_zelkova_bark | https://polyhaven.com/a/japanese_zelkova_bark | CC0 | 1K → 512 webp | 느티 줄기 · 가지 |
| veg_bark_cherry_map · _normal (512) | sakura_bark | https://polyhaven.com/a/sakura_bark | CC0 | 1K → 512 webp | 벚 줄기 · 가지 |

| 모델 (veg09.glb 노드) | 삼각형 LOD0 / LOD1 | 재질 | 크기 (배율 1) | 쓰는 곳 |
|---|---|---|---|---|
| ginkgo — 곧은 원줄기 + 위로 비스듬한 곁가지 13 (원뿔 수관) | 2388 / 580 | bark_ginkgo · leaf | 높이 7.0 · 폭 4.5 | 캠퍼스 노란 단풍 나무 · 동네 은행나무 가로수 · 필로티 기념 식수 · 운동장 가장자리 · 담장 밑 은행 (campusGrounds2008) |
| zelkova — 짧은 줄기 → 6 갈래 꽃병 수관 | 2278 / 524 | bark_zelkova · leaf | 높이 6.8 · 폭 7.1 | 캠퍼스 나머지 · 동네 플라타너스 가로수 자리 · 광장 조경수 · 호수 공원 외곽 수목 (megaCampus15000) |
| cherry — 기운 줄기 → 굵은 가지 4 · 끝이 처지는 둥글넓적 수관 | 1642 / 488 | bark_cherry · leaf | 높이 4.8 · 폭 7.2 | 정문 옆 벚나무 6 · 호수 공원 외곽 벚나무 |
| shrub_box — 회양목 공 | 500 / 176 | core · leaf | 1.0 × 1.5 | 광장 · 매점 앞 화단 |
| shrub_azalea — 철쭉 둔덕 | 460 / 176 | core · leaf | .9 × 1.85 | 광장 화단 · 퍼걸러 덩굴 · 음악당 화단 |
| potted — 토분 + 고무나무 | 302 / 177 | pot · soil · stem · leaf | 높이 .95 | 생태온실 재배대 화분 10 |
## 수영장 리모델 (assets/models/pool)

외부 CC0 원본 없음 — 타일 · 데칼 · 코스틱 · 물결 법선은 tools/pool/mk_pool_tex.py 가 절차로 만든 원본, 표지 글꼴은 vendor/fonts 의 OFL 글꼴(Noto Sans KR · Nanum Gothic Coding), AO · 조명맵 · 반사 파노라마는 Blender Cycles 굽기. 자세한 표: assets/models/pool/CREDITS.md

## 소품 닳음 · 화분 · 관목 속 (Blender 절차적 굽기)

외부 원본 없음 — tools/tex/bake_tile_tex.py 가 Blender(Cycles Emission 굽기)에서 4D 노이즈 · 보로노이를 토러스로 감아 만든 이음매 없는 512px 타일. 법선은 높이 굽기에서 numpy 로 계산(OpenGL +Y).
`blender -b --factory-startup --python tools/tex/bake_tile_tex.py -- <출력 폴더> [wear,pot,soil,core]` → PNG → webp.

| 파일 | 내용 | 쓰는 곳 |
|---|---|---|
| detail_wear_map / _normal | 회색 닳음 배수(평균 .9) · 얼룩 · 잔 결 | decorKit clutterKit · 본관 잡동사니(clutter) — 상자 투영 UV(boxUV) |
| veg_pot_map / _normal | 테라코타 + 물레 자국 + 백화 | veg09 화분(pot) |
| veg_soil_map / _normal | 흙 + 자갈 + 펄라이트 | veg09 흙(soil) — 상자 투영 UV |
| veg_core_map / _normal | 어두운 잎 덩어리(잎 칸 · 틈 그늘) | veg09 관목 속(core) — 상자 투영 UV |

## 학생회관 교지편집부실 v545 (assets/models/sf/sf_magazine_room08.glb)

- 학생회관 1층 매점은 게임 설정과 맞지 않아 없앴다(매점은 야외 학우매점 하나). 그 방을 교지편집부실로 바꾸고 매점 모델(sf_store_fridge08 · shelf08 · freezer08 · sf_snack_counter_v2)은 지웠다.
- 시안: Google Flow(Nano Banana 3)로 평면도 · 배치도 · 실내 구상도와 교지 표지 16장(covers.webp) · 교정지 4장(proof.webp)을 만들었다. 가구 배치는 배치도를 따른다.
- 글씨: 제호 「서린」 · 연도 · 책등 · 쪽지 · 제작 일정표는 PIL(OFL 글꼴)로 얹었다. 교정지의 자리 채움 글자는 읽히지 않게 흐렸다. 실제 상표 · 로고 없음.
- 텍스처: `python tools/tex/mag/mag_atlas.py` → mag_atlas.jpg(2048) · mag_wood.jpg(합판 결, 절차 생성).
- 모델: `blender -b --factory-startup --python tools/tex/mag_room.py -- <tools/tex/mag 절대 경로> <출력.glb>`. 책상 2 · CRT PC 2 · 의자 2 · 프린터 수납장 · 서류함 2 · 책장 2 · 라이트 테이블 · 게시판 · 일정표 · 교지 묶음.

## 학우매점(야외) 리모델 v543 — 포장 사진 · 테라조 바닥 · 천장 선풍기

- 설계: Google Flow(Nano Banana 3)로 지금 배치 그대로의 도면(평면도 9.2 × 6.4m) · 배치도 · 실내 구상도 · 외관 구상도를 만들어 보고 정했다. 위치 · 벽 · 충돌 상자 · 조사 지점은 바꾸지 않았다.
- 포장 사진: Flow로 글자 없는 포장 그림 28장(과자 봉지 16 · 캔 라벨 8 · 컵라면 띠 4)을 만들어 tools/store/src/pkg/pk_00~27.webp(512px)에 두었다. mk_store_tex.py 가 라벨 아틀라스의 같은 칸(0~27)에 붙이고 상품명 · 용량은 PIL(OFL 글꼴)로 얹는다. 실제 상표 · 로고 없음. 칸 위치 · UV 는 그대로라 GLB 는 안 바뀐다.
  - 용량 때문에 labels_4096 은 WebP 품질 76, labels_2048 은 80 으로 낮췄다(mk_atlas.py).
- v544: 우유 팩 3종(칸 28~30)과 호빵 온장고 판(칸 31)도 Flow 포장 그림(pk_28~31)으로 바꿨다.
- 바닥: 매점 바닥 묶음(tx_tfloor_map)의 그림만 회색 테라조(terrazzo_map · _normal · _rough, 기존 텍스처)로 바꿨다(storeRebuild.js TX_SRC).
- 천장 선풍기 2대: Blender(MCP)에서 지은 모델(assets/models/store/store_remodel.glb, 노드 sales__ph_fan · sales__ph_fanbladeA/B). 날개는 게임에서 허브 중심으로 돌고, 매점 전등 회로가 꺼지면(정전) 멈춘다.
- v544: 냉장고 뒷줄 캔 판 6장 · 컵라면 선반 뒷줄 판 4장의 좌우 반전 UV 를 tools/store/fix_mirror_labels.py 로 바로잡았다(GLB 를 다시 내보내지 않고 u 좌표만 수정).

같은 v545 에서 벽시계 · 달력은 옆벽 창문을 피해 걸고(onWin), 시설 건물 4동의 방 이름표는 벽 속에 묻혀 있던 것을 겉면으로 뺐다(.14 → .195m).

## 건물 마감 재질 · 옥상 v546

`tools/tex/building_mats.py <Poly Haven 2K 원본 폴더> <출력 폴더>` 가 시설 건물 · 본관 · 별관 공용 마감(assets/tex/fac_*)을 굽는다. 모든 원본은 Poly Haven CC0 (https://polyhaven.com/a/<이름>).

| 세트 | 원본 | 쓰는 곳 |
|---|---|---|
| fac_ceil · fac_vinyl · fac_wtile · fac_ftile · fac_checker · fac_roof | 직접 제작 (mm 단위 높이맵) | 600각 천장 텍스 · 300각 비닐 타일 · 벽 200각 · 바닥 100각 타일 · 무늬강판 · 옥상 우레탄 방수 도막 |
| fac_wall | painted_plaster_wall | 실내 수성페인트 벽 |
| fac_stucco | white_stucco | 외벽 미색 뿜칠 (시설 · 본관 · 별관) |
| fac_brick | red_brick | 치장벽돌 띠 · 기둥 피복 |
| fac_granite | granite_tile_03 | 기단 · 디딤판 |
| fac_conc · fac_cfloor | concrete_wall_008 · concrete_floor_worn_001 | 노출 콘크리트 · 설비실 바닥 |
| fac_hallwood · fac_oak · fac_walnut | laminate_floor_03 · oak_veneer_01 · walnut_veneer | 강당 마루 · 가구 · 문 |

예전 fac_f01 · f03 · f04 · f05 · w01 · w04 · w05 · metal 은 지웠다. 누수 얼룩은 텍스처에 넣지 않는다 (반복돼 보인다 — surfaceMacro 가 불규칙하게 얹는다).
surfaceMacro: 천장의 요철은 끄고 벽은 .3 배로 줄였다 (손전등 아래 구겨진 은박처럼 보이던 원인).

옥상 설비 모델: `tools/tex/roof_kit.py` (Blender) → assets/models/sf/sf_roof_{ac,tank,vent,mast,flood,drain,planter,pipe,gen}.glb. 텍스처(tools/tex/roofkit/*.jpg)는 building_mats.py 가 만든 직접 제작물이다.

## 교무실 가구 (assets/models/staff · tools/tex/staff_kit.py)

모델은 Blender bpy 로 직접 만들고, 아래 CC0 사진을 상자 투영해 색 · 거칠기 · 노멀로 구웠다. 상표 · 글씨 없음.

| 원본 | 출처 | 라이선스 | 쓰는 곳 |
|---|---|---|---|
| rough_linen (1K diff) | https://polyhaven.com/a/rough_linen | CC0 | 의자 · 칸막이 천 |
| oak_veneer_01 (fac_oak) · walnut_veneer (fac_walnut) | https://polyhaven.com/a/oak_veneer_01 · https://polyhaven.com/a/walnut_veneer | CC0 | 회의 탁자 · 행정실 책상 · 교실과 특별실 목재 가구 (`assets/models/room`) |
| green_metal_rust (greymetal) | https://polyhaven.com/a/green_metal_rust | CC0 | 도장 철판 흠집 (교무실 · 사물함 · 청소함 · 실험실) |
| Metal009 (cafe_steel) | https://ambientcg.com/a/Metal009 | CC0 | 탕비대 · 개수대 스테인리스 |

## 인도 · 가로등 (v558 · streetPlan.js)

앞마당 판석 · 점자블록 무늬는 campusPaths.js 가 캔버스로 그린 자체 제작물이고, 보도블록 · 아스팔트 · 화강석 노멀은 위의 표(paver · asph · fac_granite)를 다시 쓴다. 가로등 두 모델(SM_FAC_COBR · SM_FAC_PLMP)은 `tools/tex/street_kit.py` 로 직접 만들었다. 상표 · 글씨 없음.

## 구역별 환경맵 (v569 · assets/env · envZones.js · tools/build_env.py)

모두 Poly Haven HDRI 1K, CC0 (https://polyhaven.com/license). `tools/build_env.py` 가 평균의 20배에서 밝은 곳을 자르고, 채도를 낮추고(×.6, dusk ×.8), 512×256 으로 줄여 평균 밝기 1 로 맞춘 뒤 RGBM webp 로 굽는다. `narrow_moonlit_road` 는 달이 게임의 달과 같은 방향(방위 · 높이 35°)에 오도록 하늘을 옮겼다. `school_hall` 의 발코니 글자와 `suburban_football_field` 담장의 낙서는 지웠다.

| 파일 | 원본 | 출처 | 라이선스 | 쓰는 곳 |
|---|---|---|---|---|
| moon.webp | narrow_moonlit_road | https://polyhaven.com/a/narrow_moonlit_road | CC0 | 달밤 바깥 |
| dusk.webp | suburban_football_field | https://polyhaven.com/a/suburban_football_field | CC0 | 늦은 오후 바깥 |
| dark.webp | debris_basement_corridor | https://polyhaven.com/a/debris_basement_corridor | CC0 | 불 꺼진 복도 · 지하 |
| class.webp | small_empty_room_2 | https://polyhaven.com/a/small_empty_room_2 | CC0 | 불 켠 실내 |
| gym.webp | squash_court | https://polyhaven.com/a/squash_court | CC0 | 체육관 |
| hall.webp | school_hall | https://polyhaven.com/a/school_hall | CC0 | 대강당 |

## 복도 재설계 재질 (v571 · rebuild/corridor08.js · tools/tex/corr08_tex.py)

`python tools/tex/corr08_tex.py` 하나로 굽는다 (씨앗 고정 — 다시 돌려도 같은 그림). 참고 사진(논문 · 카탈로그)은 모양만 보았고 텍스처에 쓰지 않았다. 상표 · 읽히는 글씨 없음.

| 세트 (assets/tex) | 원본 | 라이선스 | 가공 | 쓰는 곳 |
|---|---|---|---|---|
| terrazzo08_{map,rough} (1024 · 512) | 직접 제작 (numpy 계산) | 자체 제작 | 2.4 m 이음매 없는 인조석 물갈기: 깨진 돌 네 크기(3~28 mm) · 백시멘트 바탕 · 1.2 m 간격 폭 4.7 mm 황동 줄눈, 평균색 #c5c0b0 | 본관 복도 바닥 `terrC` |
| wain08_{map,normal} (512) | 직접 제작 (numpy 계산) | 자체 제작 | 세로 붓 자국을 획마다 겹쳐 칠함, 무채색 (색은 재질 색: 본관 #9fb8ae · 별관 #8fb0bd) | 복도 하부벽 `wainC` |
| locker08_{map,normal} (1024 · 512) | fac_oak = oak_veneer_01, https://polyhaven.com/a/oak_veneer_01 | CC0 | 나뭇결을 주황 갈색으로 물들이고 문 틈 · 모서리 띠 · 자물쇠 · 이름표 · 손때 · 긁힘은 계산으로 그림 | 복도 나뭇결 2단 사물함 `lockerC` |

실명판 글씨(`signC`)는 게임이 시작할 때 캔버스에 그린다 (파일 없음). 상자로 짓는 문틀 · 문짝 `timberM` · `filmA` 는 fac_oak(CC0)에 색만 입힌다.

엘리베이터(`rebuild/elevator08.js`)의 스테인리스 붓 자국 · 버튼판과 점자 · 안내문 · 스티커 · 바닥 타일과 칸 환경맵은 파일 없이 게임이 시작할 때 캔버스와 계산으로 그린다 (직접 제작, 실제 회사 이름 없음).

## 앞마당 · 화단 · 연못 재질 (v573 · yardStand.js · plantModels.js · pondWater.js · tools/yard)

참고 그림은 이 게임을 위해 새로 만든 구상 그림이다 (상표 · 읽히는 글씨 · 실제 학교 없음). 도면은 docs/floorplans/yard (SVG · DXF).

| 파일/세트 | 원본 | 라이선스 | 가공 | 쓰는 곳 |
|---|---|---|---|---|
| yard_conc_{map,normal} · yard_trim_{map,normal} · yard_kit_{map,normal,rough} | 직접 제작 (`tools/yard/mk_yard_tex.py`, 씨앗 고정) | 자체 제작 | 거푸집 자국 · 빗물 때 콘크리트 / 테라초 디딤 · 연석 · 페인트 띠 / 배관 · 골강판 · 널 · 스피커를 한 장에 (자리표 strips.json = yardStand.js STRIP) | 조회대 · 관중석 · 깃대 `MI_YARD_*` |
| fac_oak_{map,rough} · timber_normal | 이미 쓰던 텍스처 (위 표의 출처 그대로) | 위와 같음 | 새 파일 없음 | 조회대 교탁 `MI_YARD_Oak` |
| plant_leaf_map (1024 · 알파) | 자체 구상 그림에서 잎 · 꽃을 오려냄 (`tools/yard/mk_plant_tex.py`) | 자체 제작 | 칸 자리 cells.json = plantModels.js CELL · 투명한 자리는 가장자리 색으로 채움 | 잎 · 꽃 · 수련 · 창포 · 낙엽 `MI_PLANT_Leaf` |
| plant_base_{map,normal} (1024 · 512) | 위와 같음 | 자체 제작 | 잎 속 무늬 3 · 흙 · 벽돌 · 껍질 · 줄기 · 돌 · 이끼 · 진흙 | 덤불 속 · 줄기 · 벽돌 테두리 · 호안 돌 `MI_PLANT_Base` |
| pond_bed_map (512) | 직접 제작 (`tools/yard/mk_pond_tex.py`, 씨앗 고정) | 자체 제작 | 1.6 m 이음매 없는 진흙 · 자갈 · 가라앉은 잎 | 연못 바닥 (물 셰이더가 굴절해 읽는다) |
| pond_bank_{map,normal} (512) | plant_base 의 흙 · 이끼 칸 | 자체 제작 | 1.6 m 이음매 없이 엮음 | 물가 둑 `MI_POND_Bank` |

연못 물결은 수영장 `pool_water_n`, 데크 · 난간 · 정자는 `timber`, 정자 지붕은 `roofmetal`, 산책로는 `masato`, 둘레는 `lawn` 을 같이 쓴다.

## 역사관 · 과학천문관 (v574 · histBuild.js · astroBuild.js · tools/tex/museum_kit.py)

자체 구상 그림을 보고 잰 치수를 histPlan.js · astroPlan.js 에 적고, FreeCAD 도면 → 블렌더 본체 · 전시물 → 게임 순서로 만들었다. 밖에서 받은 새 텍스처 · 모델은 없다.

| 파일 | 원본 | 라이선스 | 가공 | 쓰는 곳 |
|---|---|---|---|---|
| hist_ao · astro_ao (2048) | 직접 구움 (`tools/tex/dorm_shell.py`, Cycles AO · 가구를 놓은 채) | 자체 제작 | 잡티 고르기 · webp | 본체 그늘 (UV2) |
| SM_FAC_* 전시물 · 관측 장비 46종 (512 · 큰 것 1024) | fac_oak · fac_walnut · rough_linen · fac_conc (위 표의 출처 그대로) + 절차 재질 | 자체 제작 (바탕 CC0) | 손때 · 녹 · 긁힘을 얹어 색 · 거칠기 · 금속 · 법선으로 구움 | 연표판 · 진열장 · 우승컵 · 풍금 · 옛 책걸상 · 난로 · 학교 모형 · 별자리판 · 돔 · 망원경 … |
| 연표 · 칠판 글씨 · 별자리판 · 별자리 액자 · 투영실 밤하늘 · 접안렌즈 화면 | 게임 안에서 캔버스로 그림 (histBuild.js · astroSky.js · 별 자리는 2008년 10월 19일 밤 하늘을 계산) | 자체 제작 | 파일 없음 | 역사관 · 천문관 벽 · 돔 |
| 액자 속 학교 사진 | assets/art 의 자체 제작 사진 | 자체 제작 | 새 파일 없음 | 연표 · 지역역사 · 기획전 액자 |

## 손대 보는 물건 (moreLife.js · moreYard.js)

새 텍스처 · 모델 파일은 없다. 이미 있는 모델에서 움직일 부품만 떼어 쓰고, 탁상 달력 · 교탁 메모 · 칠판 글씨는 실행 중 캔버스로, 자전거 · 수도꼭지 · 스위치 상자 같은 작은 물건은 코드로 만든다 (자체 제작).
## 담장 밖 동네 아틀라스 (v574 · townKit.js · townBuild.js · townStreet.js · tools/tex/town_tex.py)

`python tools/tex/town_tex.py <참고 그림 폴더>` 하나로 굽는다 (씨앗 고정). 그림 한 장 + 자리표 `townAtlas.js` 가 같이 나온다. 참고 그림은 이 게임을 위해 새로 만든 구상 그림이다 (상표 · 읽히는 글씨 · 실제 건물 없음).

| 파일 | 원본 | 라이선스 | 가공 | 쓰는 곳 |
|---|---|---|---|---|
| town_atlas.webp (2048 × 4096, 저사양은 게임이 절반으로 올린다) | 자체 구상 그림에서 타일 · 벽돌 · 콘크리트 · 화강석 · 창 · 가게 앞 · 셔터 · 아파트 정면을 오려 폄 | 자체 제작 | 위쪽 = 32 m 마다 이어지는 외벽 · 난간벽 · 지붕 · 바닥 띠 19줄(물자국 · 금 · 얼룩은 계산), 아래쪽 = 창 · 가게 · 아파트의 낮/밤 칸, 간판 · 번호판 · 실외기 | 동네 전부 (재질 하나) |
| 아스팔트 · 보도블록 띠 | 이미 쓰던 asph_map · paver_map (위 표의 출처 그대로) | 위와 같음 | 색을 맞추고 땜질 자국 · 기름 얼룩을 더함 | 담 밖 차도 · 보도 |
| 간판 글씨 | 지어낸 가게 이름을 PC 글꼴로 그려 그림으로 굳힘 (글꼴 파일은 넣지 않는다) | 자체 제작 | 아크릴 판 이음 · 때 | 상가 간판 · 돌출간판 · 정류장 표지 |

예전에 게임이 시작할 때 캔버스로 그리던 외벽 · 간판 그림 다섯 장(약 39 MB)은 없앴다.

## 경비실 새 건물

| 세트 | 원본 | 라이선스 | 가공 | 쓰는 곳 |
|---|---|---|---|---|
| guard_trim_{map,normal,orm} | 코드로 그린 아틀라스 한 장 (장판 · 장판지 · 꽃무늬 벽지 · 천장 텍스 · 타일 · 화강석 · 새시 · 물자국) — tools/tex/guard_tex.py | 자체 제작 | webp, map 의 알파 = 물자국 | SM_GRD_SHELL ex:TRIM · in:TRIM · ex:STAIN |
| guard_ao | 건물과 가구의 그늘을 블렌더로 구움 — tools/tex/guard_shell.py | 자체 제작 | webp 1K | SM_GRD_SHELL 둘째 UV |
| tools/tex/src/guard/* | 이 게임을 위해 만든 구상 그림(생성 이미지)에서 물건만 잘라 냄 — tools/tex/guard_src.py | 자체 제작 | 글씨로 보일 자국 없음 | 바깥문 · 열쇠보관함 · 우편함 · 계기판 앞면 |
| brick · fac_stucco · fac_wall | 이미 쓰던 세트 | 위 표와 CREDITS.md 의 출처 그대로 | 그대로 | SM_GRD_SHELL ex:BRICK · ex:STUCCO · in:WALL |

## 바깥 동상 셋 (assets/models/outdoor · tools/tex/statue · tools/outdoor_pack.mjs)
| 파일 | 만든 방법 | 라이선스 | 변환 | 쓰임 |
| --- | --- | --- | --- | --- |
| SM_OUT_SEJONG · SM_OUT_ADMIRAL · SM_OUT_GIRL (가까운 것 + _L 먼 것) | 네 쪽 도면(이 게임을 위해 만든 구상 그림)을 재어 코드로 조각하고 블렌더로 줄여 구움 — tools/tex/statue | 자체 제작 | meshopt + webp | 동상 몸 재질 MI_OUT_SEJONG · ADMIRAL · GIRL (색 · 법선 · 가림거칠기금속 1024) |
| 얼굴 · 손의 바탕 형태 | MakeHuman 기본 인체 (CC0) 를 도면의 얼굴 자리에 맞춰 고침 — mh.py · face.py | CC0 | 형태만 | 세 동상의 머리와 손 |
| granite · pebble 타일 | 코드로 그린 512 이어 붙는 무늬 — tools/tex/statue/tile.py | 자체 제작 | GLB 안에 넣음 | MI_OUT_Granite (.6 m) · MI_OUT_Pebble (.5 m), 빗물 자국 · 이끼 · 줄눈은 꼭짓점 색 |
명판은 비어 있다. 글은 게임이 얇은 판에 그려 얹는다.

## 바깥 시설 (assets/models/outdoor · tools/tex/outdoor_kit.py · clock_kit.py · outdoor_src.py)
| 파일 | 만든 방법 | 라이선스 | 변환 | 쓰임 |
| --- | --- | --- | --- | --- |
| SM_OUT_BOOTH · PHONE · HANDSET | 블렌더 스크립트로 모형, 앞면 그림은 이 게임을 위해 만든 구상 그림에서 물건만 잘라 글자 자국을 지움 | 자체 제작 | meshopt + webp | 공중전화 부스 · 전화기 · 수화기(따로 움직임). 글자는 게임이 그린다 |
| SM_OUT_CLOCK | 블렌더 스크립트 (기둥 · 문자판 · 시침 · 분침 따로) | 자체 제작 | 위와 같음 | 동편 시계탑. 문자판은 스스로 빛나는 재질 |
| SM_OUT_ARBOR · GARDA · GARDB | 블렌더 스크립트 + 이미 쓰던 돌 · 나무 결 | 자체 제작 | 위와 같음 | 등나무 쉼터 둘 · 돌 의자 · 화분 · 이름표 같은 작은 것 |
| assets/tex/od_glass.webp | 코드로 그린 긁힘 · 먼지 · 물 얼룩 | 자체 제작 | webp | 부스 유리 (왼쪽 반 = 위 칸, 오른쪽 반 = 아래 칸) |
