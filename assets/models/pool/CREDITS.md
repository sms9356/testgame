# 수영장 물 (assets/models/pool) — 출처 · 라이선스

외부 텍스처는 쓰지 않았다. 모두 이 저장소의 스크립트가 만든 원본(프로젝트 라이선스)이다. 건물과 기구는 v562 에서 새로 지었다(assets/models/fac, tools/tex/hall_shell.py · sport_kit.py).

| 파일 | 만든 방법 | 스크립트 |
|---|---|---|
| pool_caustic | 물결 그림자 16프레임 (물결 높이장 굴절 → 빛 다발 누적 · 반복 타일 · 시간 순환) | tools/pool/mk_pool_tex.py |
| pool_water_n | 물결 법선 (정수 파수 사인 합 · 반복) | tools/pool/mk_pool_tex.py |
| pool_env | 수면에 비치는 실내 파노라마 (Blender Cycles) | tools/pool/mk_pool_bake.py |
