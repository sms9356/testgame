# 텍스처 출처 · 라이선스

| 세트 (assets/tex) | 원본 | 출처 | 라이선스 | 가공 | 쓰는 곳 |
|---|---|---|---|---|---|
| terrazzo_{map,normal,rough}.webp | terrazzo_tiles (1K) | https://polyhaven.com/a/terrazzo_tiles | CC0 | 채도 0.35 (회백 도끼다시 쪽으로), webp | 본관 · 별관 복도 바닥 `terr` |
| plaster_{map,normal,rough}.webp | plastered_wall_02 (1K) | https://polyhaven.com/a/plastered_wall_02 | CC0 | 채도 0.6 · 밝기 1.08, 아이보리 틴트는 재질 색 | 벽 `wall` |
| wtile_{map,normal,rough}.webp | long_white_tiles (1K) | https://polyhaven.com/a/long_white_tiles | CC0 | webp 변환만 | 화장실 벽 타일 `tileW` · `tileD` (베이지 틴트) |

Poly Haven 원본은 이미 이음매 없이 반복되는(tileable) 텍스처라, 별도의 Blender 이음매 처리는 하지 않았다. 노멀은 OpenGL(nor_gl) 기준이다.
그 밖의 기존 세트는 assets/tex/CREDITS.md 를 본다.

## 2차 (천장 · 걸레받이 · 외벽 · 지하 배관 · 아스팔트)

| 세트 | 원본 | 출처 | 라이선스 | 가공 | 쓰는 곳 |
|---|---|---|---|---|---|
| acoustic_* | OfficeCeiling001 (1K-JPG) | https://ambientcg.com/view?id=OfficeCeiling001 | CC0 | NormalGL · Roughness, webp | 천장 `ceil` (본관 · 별관) |
| wainpc_* | painted_concrete (1K) | https://polyhaven.com/a/painted_concrete | CC0 | webp | 녹색 유성 페인트 걸레받이 `wain` |
| extconc_* | painted_concrete_02 (1K) | https://polyhaven.com/a/painted_concrete_02 | CC0 | 채도 0.7, 미색 틴트는 재질 색 | 외벽 `brick` |
| rust_* (교체) | rusty_metal_02 (1K, 이전 512) | https://polyhaven.com/a/rusty_metal_02 | CC0 | webp | 지하 · 배관 녹슨 철 (world.js mRust) |
| asphalt_{normal,rough} | asphalt_02 (1K) | https://polyhaven.com/a/asphalt_02 | CC0 | 색 맵 미사용 | 교직원 주차장 요철 · 거칠기 (campusGrounds2008.js) |

facilityRebuild.js 복도 인조석 `TERR` 도 terrazzo_* 실사 세트로 바꿨다.
