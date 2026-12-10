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
