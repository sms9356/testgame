# 수영장 리모델 (assets/models/pool) — 출처 · 라이선스

외부 텍스처 · 모델은 쓰지 않았다. 모두 이 저장소의 스크립트가 만든 원본(프로젝트 라이선스)이다.

| 파일 | 만든 방법 | 스크립트 |
|---|---|---|
| pool.glb | Blender 5.3 절차 모델링 (베벨 · 가중 법선 · 둘째 UV) — 데크 · 수조 · 벽 타일 · 스테인리스 · 도장 소품 · 레인 줄 · 표지 · 데칼 · 알파 테스트 · 수중등 10묶음 | tools/pool/build_pool.py |
| pool_deck / pool_basin / pool_wain (+ _n · _r) | numpy 절차 타일 (20cm 미끄럼방지 · 5cm 모자이크 · 15cm 유약 타일) · 반복 노이즈(FFT) · 높이 → 법선 | tools/pool/mk_pool_tex.py |
| pool_grime (+ _n) | 절차 때 맵 (정점색 소품) | tools/pool/mk_pool_tex.py |
| pool_decal | 레인 선 · T · 표적 · 물때 · 녹물 · 젖은 얼룩 · 금 · 이끼 · 망입유리 · 데크 수심 표시 | tools/pool/mk_pool_tex.py |
| pool_sign | 표지판 · 페이스 시계 · 벽시계 · 전광판 · 킥보드 · 문 — 글꼴: Noto Sans KR · Nanum Gothic Coding (SIL OFL 1.1, vendor/fonts) | tools/pool/mk_pool_tex.py (+ tools/store/ofl.py) |
| pool_cut | 배수로 그레이팅 · 창 보호 그물 (알파 테스트) | tools/pool/mk_pool_tex.py |
| pool_caustic | 코스틱 16프레임 (물결 높이장 굴절 → 빛 다발 누적 · 반복 타일 · 시간 순환) | tools/pool/mk_pool_tex.py |
| pool_water_n | 물결 법선 (정수 파수 사인 합 · 반복) | tools/pool/mk_pool_tex.py |
| pool_ao · pool_lm · pool_env · pool_bake.json | Blender Cycles (OptiX) 굽기: AO · 수중등/달빛 조명맵 (둘째 UV) · 수면 반사 파노라마 | build_pool.py → tools/pool/mk_pool_bake.py |
