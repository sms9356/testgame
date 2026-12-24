# assets/models/{fac,bcast}/credits.json 갱신 (모델을 새로 구운 뒤 한 번): python -X utf8 tools/fac_credits.py
import json, glob, os
R = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')) + '/'; D = R + 'assets/models/fac/'; PH = 'https://polyhaven.com/a/'
T = lambda n, s, l, u: dict(name=n, source=s, license=l, use=u); AI = 'AI 로 생성한 그림 (Google Flow) — 상표 · 글씨 없음'
j = {"title": "부속 건물(기숙사 · 학생회관) 건물 본체 · 가구 · 설비 (2008)", "author": "sms9356 (FreeCAD · Blender bpy 로 직접 제작)", "license": "original", "generator": "tools/cad/*.py (FreeCAD) · tools/tex/fac_kit.py · dorm_kit.py · dorm_shell.py · room_kit.py · kitlib.py (Blender 5.3, Cycles 굽기)", "date": "2026-12-22",
     "textures": [T("oak_veneer_01 (assets/tex/fac_oak)", PH + "oak_veneer_01", "CC0", "나뭇결"), T("green_metal_rust (assets/tex/greymetal)", PH + "green_metal_rust", "CC0", "도장 철판 흠집"), T("Metal009 (assets/tex/cafe_steel)", "https://ambientcg.com/a/Metal009", "CC0", "스테인리스"), T("rough_linen", PH + "rough_linen", "CC0", "이불 · 빨래 · 수건 천"),
                  T("quilt_mink · quilt_plaid · quilt_dots (tools/tex/src)", AI, "original", "이불 무늬"), T("dorm_posters (assets/tex)", AI, "original", "호실 벽 포스터"),
                  T("tools/tex/src/b1 · b1_stain · b1_poster · b1_floor (assets/tex)", AI, "original", "본관 지하 설비 정면 · 재질 · 얼룩 · 포스터 · 바닥")],
     "notes": "상표 · 실제 학교 이름 없음 · 글씨는 모델에 굽지 않음", "assets": [os.path.basename(f)[:-4] for f in sorted(glob.glob(D + '*.glb'))]}
open(D + 'credits.json', 'wb').write((json.dumps(j, ensure_ascii=False, indent=1) + '\n').encode()); print(len(j['assets']))
B = R + 'assets/models/bcast/'   # 본관 4층 방송실 (v560)
j = {"title": "본관 4층 방송실 가구 · 방송 장비 (2008)", "author": "sms9356 (Blender bpy 로 직접 제작)", "license": "original", "generator": "tools/tex/bcast_kit.py · kitlib.py (Blender 5.3, Cycles 굽기) · 장비 앞판 치수 bcastPlan.js", "date": "2026-12-23",
     "textures": [T("walnut_veneer (assets/tex/fac_walnut)", PH + "walnut_veneer", "CC0", "나뭇결"), T("green_metal_rust (assets/tex/greymetal)", PH + "green_metal_rust", "CC0", "도장 철판 흠집"), T("rough_linen", PH + "rough_linen", "CC0", "천 · 카펫 짜임"), T("tools/tex/src/bcast/aerial.webp", "이 게임 화면을 직접 찍은 것", "original", "세트 배경 사진")],
     "notes": "상표 · 실제 학교 이름 없음 · 글씨는 모델에 굽지 않음", "assets": [os.path.basename(f)[:-4] for f in sorted(glob.glob(B + '*.glb'))]}
open(B + 'credits.json', 'wb').write((json.dumps(j, ensure_ascii=False, indent=1) + '\n').encode()); print('bcast', len(j['assets']))
