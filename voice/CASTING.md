# Korean recast — casting sheet (eleven_v4)

Source of truth for the plan: `tools/recast_plan.py` (cast table + per-line audio-tag direction + priority order);
`tools/recast_apply.py` downloads a finished take, loudness-normalises it exactly like `tools/redub_korean.py`
(`highpass=65, loudnorm I=-19 / -23 whisper, TP -2, LRA 11`, mono 44.1 kHz 128k) and updates `voice/manifest.json`.

Voice design (`creative_design_voice`) refuses descriptions of 17–18-year-old characters, so all
teen roles are cast from the Korean voice library instead.

| speaker | voice_id | voice | why |
|---|---|---|---|
| jihun (지훈, 남 17) | HrAPO433QYkPmU4F4CHw | Jun Ho – Friendly & Drama Actor | young male, natural conversational tone, built for K-drama dialogue with wide emotional range |
| seoyeon (서연, 여 17) | O2KReOFLpoR65nz6C9Se | Aria – Bright & Youthful Korean | youngest-sounding expressive female voice in the library, clear standard accent |
| mina (선배 박민아, 여 18) | 5I7B1di44aCL15NkP0jn | Kanna – Calm & Friendly | slightly older, softer “friend/senior” timbre; carries worried, tired phone messages |
| haneul (윤하늘, 2008 리허설 테이프) | 1BZBO072RKJTzZcDjRox | Sora – Warm Korean Storyteller | breathy, gentle K-drama voice for the lost girl’s rehearsal tapes |
| narrator | 8G6jifm9f1BhHXadvwOt | Kang – Calm, Deep Korean Storyteller | 40s deep male made for mystery/audio-drama narration; unifies the two narrator voices used before |
| guard (경비원 박종철, 60대) | UmYoqGlufKxhJ6NCx5Mv | Jang ho 장호 | old, husky male — matches the 60-something guard better than the previous middle-aged voice |
| headTeacher / teacher (교무부장) | 4JJwo477JUAx3HV0T7n7 | Yohan Koo – Confident authority | cold, precise authority for the man who held the key |
| principal / witness_principal (교장) | kiVK4omWhBQ9AzwcaRq7 | Hyeonwoo | refined mid-50s voice, kept; direction changed to [regretful] |
| scienceTeacher / witness_science | l6fNdLYgoqjfTIPUeFc9 | MJ – Calm, Clear, Versatile | thoughtful, expressive without theatrics |
| junho (이준호, 남 18 — 3학년 방송부장) | wTXdkXzGU9ms1BO1l9Vj | 한동균 | 2008 개편 재캐스팅 (버전 512). 평범한 또래 남학생 톤의 한국어 라이브러리 목소리. Taehyung(m3gJBS8OofDJfycyA2Ip) · LIJ 는 이미 반장(classRep cr_1_1 · cr_1_3)이 써서 겹치지 않게 골랐다. 옛 taemin(Ir7oQcBXWiq4oFGROCfj, 20대) 대신. 글이 안 바뀐 나머지 9줄(nv_n14 · nv_q4a · call_jh1 · call_jh2 · call_jh4 · nd_n23 · nd_q4a · nd_n14 · ts_auditor)도 버전 513 에서 같은 목소리로 재녹음 — 이준호 13줄 전부 한동균 |
| mother (하늘 어머니) | tbMC7ogaglVnkFQgUOta | Anisia – Calm, natural, warm | middle-aged warm female for grief lines |
| cook, dormMother | 0oqpliV6dVSr9XomngOW | Jini – Warm & Intelligent | middle-aged female |
| mom (주인공 엄마) | 9cino9hfS3ougiPeFvp1 | 수진 – 밝고 친근한 여성 | late-30s natural mother voice |
| reporter, pa, peTeacher, homeroom, nurse, librarian, counselor, friend, friend2, snackLady, paramedic, vicePrincipal, electrician, musicTeacher, artTeacher, janitor, dispatcher, police, classRep | (unchanged) | current library voices | already age/role-appropriate; re-performed with new per-line tags only |

## Status (2026-11-16)

* Applied with the new cast: 83 / 648 lines — all intro lines, cam1, pa1, ghThanks, news_s and the first
  70 main-story `l_*` lines (jihun/seoyeon, through `l_findMina_*`).
* Remaining: 565 lines (≈ 44,000 chars ≈ 55,000 credits at ~1.25 credits/char), including the 10 lines that
  failed on quota last time (`bc_*`, `mw_*`, `news_rep`, `news_j`, `news_quote`, `endTrue/Normal/Bad`).
* Until the rest is done, jihun/seoyeon/mina switch between new and old voices mid-game.
* Resume: progress lives in the scratchpad `recast/progress.json`; `rc.py next N` lists the next pending lines in
  priority order, `rc.py start id=session…` records started generations, and `ap.sh` applies finished takes
  (`tools/recast_apply.py`) — applied lines are never regenerated.

## v579 (2026-12-30): 글로만 나오던 말 211줄
* `mn_*` 민아 혼잣말 · 소지품 · 무전 잡담, `tk_*` 동행과 대화하기, `tm_*` 민아와 대화하기, `ip_*` · `pip_*` 동행이 옆에 있을 때의 말, `bd_*` 거드는 한마디, `elv_powercut` · `elv_recover` 승강기 정전 안내. 새 인물은 없어 기존 배역 그대로 (민아 84 · 서연 63 · 지훈 62 · 안내 2), eleven_v4, 한 줄에 한 번, 약 4,164 크레딧.
* 이름이 끼어드는 틀(`{}`)이 있는 줄은 녹음하지 않고 자막만. 글 ↔ 녹음 대조는 `talkVoice.js` · `tests/talkVoice.test.mjs`.
