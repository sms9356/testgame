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
