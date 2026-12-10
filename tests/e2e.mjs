// 브라우저 회귀 테스트 (Playwright) — 엔딩까지의 진행 · 저장/복원 · 캐릭터 · 테스트 세이브 분리
// 실행: python3 -m http.server 8765  (다른 터미널)
//       PW_CORE=<playwright-core 경로> CHROME=<chromium 실행 파일> node tests/e2e.mjs
// 미니게임 조작 자체는 MG.win() 으로 성공 처리하고, 그 결과(보상 · 진행 플래그 · 저장)를 검증한다.
const pw = await import(process.env.PW_CORE || 'playwright-core');
const URL = process.env.GAME_URL || 'http://localhost:8765/index.html';
const b = await pw.chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
let pass = 0, fail = 0, restores = 0;
const out = m => process.stdout.write(m + '\n');
const secDone = () => { const S = SEC[SEC.length - 1]; if (S && !S.done) { S.done = 1; out(`  ⇒ 구역 결과: ${S.f ? '✘' : '✔'} 통과 ${S.p} · 실패 ${S.f} — ${S.t}`); } };
const SEC = [], sec = t => { secDone(); SEC.push({ t, p: 0, f: 0 }); out('\n■ ' + t); };   // 구역별 집계 — 구역이 조용히 빠지면 결과 표에서 바로 보인다
const ok = (cond, msg) => { const S = SEC[SEC.length - 1]; if (cond) { pass++; if (S) S.p++; out('  ✔ ' + msg); } else { fail++; if (S) S.f++; out('  ✘ ' + msg); } };

async function page(qs = process.env.GAME_QS || '?debug') {   // 새 건물 점검: GAME_QS='?debug&rb&norender'
  const ctx = await b.newContext({ viewport: { width: 480, height: 270 } });
  // 외부 요청(구글 웹폰트 등)은 막는다: 샌드박스 프록시에서 응답 없이 매달린 폰트 요청이 'load' · 새로고침을 수 분씩 붙잡았다 — 글꼴은 대체 글꼴로 그려지고 게임 동작과는 무관
  if (!process.env.E2E_NET) await ctx.route(u => !/^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(u.href), r => r.abort());
  // 샌드박스 CPU · 메모리 수가 작게 잡히면 저사양 경로로 빠진다 → 일반 PC 값(8)으로 고정 (E2E_HW=0 이면 그대로)
  if (process.env.E2E_HW !== '0') await ctx.addInitScript(n => { Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => n }); Object.defineProperty(navigator, 'deviceMemory', { get: () => n }); }, +(process.env.E2E_HW || 8));
  const p = await ctx.newPage();
  p.close = () => ctx.close().catch(() => {});   // 구역마다 컨텍스트째 닫아 GPU · 메모리를 돌려준다
  // waitForFunction 기본 polling 은 requestAnimationFrame — 소프트웨어 GL 에서 한 프레임이 수 초 · 무거운 장면에선 rAF 가 한참 멎어 조건이 참인데도 시간 초과가 났다 → 시간 간격 polling
  const wff = p.waitForFunction.bind(p); p.waitForFunction = (f, arg, o = {}) => wff(f, arg, { polling: 250, ...o });
  p.setDefaultNavigationTimeout(180000); p.setDefaultTimeout(60000);
  p.errors = 0; p.on('pageerror', e => { p.errors++; console.log('   [pageerror]', e.message, (e.stack || '').split('\n')[1] || ''); });
  await p.goto(URL + qs, { timeout: 180000 }); await p.waitForFunction(() => window.__loadTimes, null, { timeout: 180000 });
  return p;
}
const E = (p, f, a) => p.evaluate(f, a);
// 새로고침: 샌드박스에서 reload 가 180초 넘게 commit 되지 않는 일이 있었다 → 60초 안에 안 되면 같은 주소로 다시 연다(localStorage 는 유지)
async function reloadP(p) {
  try { await p.reload({ waitUntil: 'commit', timeout: 60000 }); }
  catch (e) { out('   [reload 지연 → goto 재시도] ' + e.message.split('\n')[0]); await p.goto(p.url() && p.url() !== 'about:blank' ? p.url() : URL, { waitUntil: 'commit', timeout: 180000 }).catch(e => out('   [goto: 늦게 시작된 reload 와 겹침 — 그쪽을 기다림] ' + e.message.split('\n')[0])); }
  await p.waitForFunction(() => window.__loadTimes, null, { timeout: 180000 });
}
// 정문을 연 뒤 마지막 선택(EV-23): 선택지가 뜨면 고른다
async function finalChoice(p, i) {
  await p.waitForFunction(() => document.getElementById('choice').classList.contains('show'), null, { timeout: 90000 });
  await p.evaluate(i => document.querySelectorAll('#choiceBtns button')[i].click(), i);
  // 결말 자료(뉴스 · 경찰 · 학교) 세 장을 넘긴다
  // 넘긴 카드 종류(news · police · sms · letter · shot · credits · stinger)와 제목을 __outroCards 에 남긴다 — 크레딧 · 쿠키 · 자료 문구 검사용
  await p.waitForFunction(() => { const o = document.getElementById('outro'); const c = o.querySelector('.card.on'); if (o.classList.contains('show') && c) { (window.__outroCards ||= []).push({ t: [...c.classList].find(k => k !== 'card' && k !== 'on'), head: (c.querySelector('.head') || {}).textContent || '', text: c.textContent }); o.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); window.__outroN = (window.__outroN || 0) + 1; } return document.getElementById('win').classList.contains('show'); }, null, { timeout: 120000, polling: 900 });
}
const W = (p, t) => p.waitForTimeout(t);
// 새 게임 · 이어하기: 로딩 화면(whenAssetsReady — 소품 모델은 상한 시간 뒤 플레이 중 계속 들어옴)과 타이틀이 닫힐 때까지 기다린다
const started = p => p.waitForFunction(() => !document.getElementById('loading').classList.contains('show') && !document.getElementById('title').classList.contains('show'), null, { timeout: 180000 }).then(() => W(p, 700));
// 인트로 건너뛰기: 시작 1.5초 동안은 Space · Enter 를 무시한다(introSkippable) → 그 뒤에 눌러야 실제로 넘어간다
const skipIntro = async p => { await p.waitForFunction(() => __g.state !== 'intro' || __g.introSkippable(), null, { timeout: 10000, polling: 100 }).catch(() => W(p, 1600)); await p.keyboard.press('Space'); };
async function ready(p) { await E(p, () => __g.applyQuality('low')); }
// 아이템 줍기 / 장치 사용 (위치로 이동 → 상호작용)
const take = (p, kind, id) => E(p, ([k, id]) => { const it = __g.world.items.find(i => i.kind === k && (id == null || i.id === id || i.idx === id) && !i.taken); if (!it || it.locked) return it ? 'locked' : 'none'; __g.state = 'playing'; __g.P.floor = it.floor; __g.P.x = it.pos.x; __g.P.z = it.pos.z + .8; __g.P.sh = it.rbY ?? __g.P.sh; __g.setTarget({ type: 'item', it, label: '' }); __g.interact(); return 'ok'; }, [kind, id]);
const use = (p, kind, i = 0) => E(p, ([k, i]) => { const s = __g.world.props.filter(q => q.kind === k)[i]; __g.state = 'playing'; __g.P.floor = s.floor; __g.P.x = s.x; __g.P.z = s.z + .9; __g.P.sh = s.rbY ?? __g.P.sh; __g.useProp(s); return s.label; }, [kind, i]);
const winMini = async p => { for (let i = 0; i < 20 && !(await E(p, () => __g.MG.active)); i++) await W(p, 150); await E(p, () => __g.MG.win()); await W(p, 1000); await E(p, () => { if (__g.state === 'note' || __g.state === 'ui') __g.state = 'playing'; }); };
const closeNote = p => E(p, () => { if (__g.state === 'note') { document.getElementById('noteBox').click(); } __g.state = 'playing'; });
// 새로고침은 'load' 이벤트가 아니라 __loadTimes 를 기다린다: 소프트웨어 GL 에서 프레임 하나가 2초 · 셰이더 동기 컴파일이 수십 초라 'load' 대기가 180초를 넘기곤 했다
async function saveReload(p, label) {
  await E(p, () => { __g.state = 'playing'; __g.save(); });
  await reloadP(p); await ready(p);
  await E(p, () => __g.continueGame()); await started(p); await E(p, () => { __g.state = 'playing'; });
  restores++; return label;
}

async function normalRun(char) {
  sec(`${char} — 처음부터 NORMAL 엔딩 (+ 저장/복원)`);
  const p = await page();
  await E(p, c => { localStorage.clear(); localStorage.setItem('haegyo_char', c); }, char); await reloadP(p); await ready(p);
  await E(p, () => __g.newGame()); await started(p); await skipIntro(p); await W(p, 500);
  ok(await E(p, () => __g.CHAR) === char, `주인공 ${char}`);
  await E(p, () => { __g.P.z = -1; });
  ok(await take(p, 'camcorder') === 'ok', '캠코더 획득'); await W(p, 300);
  await saveReload(p, '캠코더 후'); ok(await E(p, () => __g.FL.cam) && await E(p, () => __g.CHAR) === char, '복원: 캠코더 · 캐릭터 유지');
  await take(p, 'note', 'n3'); await closeNote(p);
  // 금고: 연 직후(열쇠 줍기 전) 저장 → 복원 → 줍기 (P0)
  await use(p, 'safe'); await W(p, 300); for (const k of '1012') await p.keyboard.press('Digit' + k);
  // 금고가 열리면 1.4초 뒤 열쇠를 저절로 집는다 → 열린 바로 그 프레임에 저장해야 '열쇠 줍기 전' 세이브가 된다 (W 300 뒤 저장은 느린 실행에서 이미 집은 뒤였다)
  await p.waitForFunction(() => { const s = __g.world.props.find(q => q.kind === 'safe'); if (s.done && __g.state === 'playing' && !s.key.taken) { __g.save(); return true; } return false; }, null, { timeout: 20000, polling: 30 }).catch(() => {});
  await reloadP(p); await ready(p); await E(p, () => __g.continueGame()); await started(p); await E(p, () => { __g.state = 'playing'; }); restores++;
  ok(await E(p, () => { const k = __g.world.items.find(i => i.kind === 'key' && i.idx === 0); return k.taken ? __g.P.keys === 1 : !k.locked && k.mesh.visible; }), '복원: 금고 안 열쇠가 잠기지 않고 보임 (P0)');
  await take(p, 'key', 0); await p.waitForFunction(() => __g.P.keys === 1, null, { timeout: 8000 }).catch(() => {});   // 복원 3초 뒤 저절로 집을 수도 있다
  ok(await E(p, () => __g.P.keys === 1 && __g.world.items.find(i => i.kind === 'key' && i.idx === 0).taken), '첫 열쇠 조각 획득');
  await E(p, () => { __g.ghost.active = false; });
  await saveReload(p, '첫 조각 후'); ok(await E(p, () => __g.P.keys) === 1 && await E(p, () => __g.docs.some(d => d.id === 'n3')), '복원: 조각 1 · 문서');
  // 도서실: 머리핀 → 자물쇠 따기
  ok(await take(p, 'hairpin') === 'ok', '머리핀 획득');
  await use(p, 'lock', 0); await winMini(p); ok(await take(p, 'key', 1) === 'ok', '도서실 조각 (자물쇠 따기)');
  await saveReload(p, '도서실 후'); ok(await E(p, () => __g.world.props.filter(q => q.kind === 'lock')[0].done), '복원: 보관함 열린 상태');
  // 과학실 · 체육관: 다이얼
  await use(p, 'lock', 1); await winMini(p); ok(await take(p, 'key', 2) === 'ok', '과학실 조각 (다이얼)');
  await use(p, 'lock', 2); await winMini(p); ok(await take(p, 'key', 3) === 'ok', '체육관 조각 (다이얼)');
  // 수영장: 자루 + 철사 → 갈고리 → 낚기
  await take(p, 'mop'); await take(p, 'wire');
  await saveReload(p, '재료 수집 후'); ok(await E(p, () => __g.FL.mop && __g.FL.wire), '복원: 대걸레 자루 · 철사');
  await E(p, () => { __g.openInv('keys'); }); await W(p, 200);
  await E(p, () => { const cells = [...document.querySelectorAll('#invGrid .cell:not(.empty)')]; cells.find(c => c.innerHTML.includes('🦯')).click(); });
  await p.keyboard.press('KeyC'); await E(p, () => { [...document.querySelectorAll('#invGrid .cell:not(.empty)')].find(c => c.innerHTML.includes('➰')).click(); }); await W(p, 300);
  ok(await E(p, () => __g.FL.hook), '조합: 갈고리 장대'); await p.keyboard.press('Tab'); await W(p, 200);
  // 수영장은 먼저 물을 빼야 한다 (수질관리실 밸브 → FL.poolDrained)
  await E(p, () => { const s = __g.world.props.find(q => q.kind === 'mspot' && q.m && q.m.id === 'poolValve'); __g.state = 'playing'; __g.P.floor = s.floor; __g.P.x = s.x; __g.P.z = s.z + .9; __g.P.sh = s.rbY ?? __g.P.sh; __g.useProp(s); });
  await winMini(p); ok(await E(p, () => __g.FL.poolDrained), '수영장 배수 (수질관리실 밸브)');
  await use(p, 'drain'); await winMini(p); ok(await E(p, () => __g.P.keys) === 5, '수영장 조각 (낚기) — 5/5');
  await saveReload(p, '조각 5개'); ok(await E(p, () => __g.P.keys) === 5 && await E(p, () => __g.objective().ch) === 4, '복원: 조각 5 · 제4장');
  // 제4장 · 열쇠의 머리: 머리 없이는 조합 불가 → 교장실 → 별관 머릿돌 → 분전반(배선) → 보안 PC(사진 맞추기) → 진열장(0302)
  await E(p, () => __g.makeGateKey()); ok(!(await E(p, () => __g.FL.gatekey)), '열쇠 머리 없이는 정문 열쇠를 만들 수 없음');
  const hd = async k => { await E(p, k => { const q = __g.world.props.find(o => o.uid === `sq:head:${k}`); __g.state = 'playing'; __g.ghost.active = false; __g.tp(q.x, q.z + (q.z > 0 ? -1 : 1), q.floor, 0, 0); __g.P.sh = q.rbY ?? __g.P.sh; __g.useHead(q); }, k); };
  await hd(0); await W(p, 600); await closeNote(p); await hd(1); await W(p, 600); await closeNote(p);
  await saveReload(p, '제4장 중간'); ok(await E(p, () => __g.sqStep('head')) === 2 && await E(p, () => __g.objective().ch) === 4, '복원: 제4장 진행 (교장 수첩 · 머릿돌)');
  await hd(2); await winMini(p); await closeNote(p); ok(await E(p, () => __g.FL.anPow), '별관 분전반 → 별관 전원');
  await hd(3); await winMini(p); await closeNote(p);
  await hd(4); await p.waitForFunction(() => document.getElementById('keypad').classList.contains('show'), null, { timeout: 60000 }); await W(p, 300); for (const k of '0302') await p.keyboard.press('Digit' + k); await W(p, 1500); await E(p, () => { __g.ghost.active = false; }); await closeNote(p);
  ok(await E(p, () => __g.FL.keyhead) && await E(p, () => __g.objective().ch) === 5 && await E(p, () => ['h1', 'h2', 'h3', 'h4', 'h5'].every(id => __g.docs.some(d => d.id === id))), '진열장(0302) → 열쇠 머리 · 제5장 · 문서 5종');
  await saveReload(p, '열쇠 머리 후'); ok(await E(p, () => __g.FL.keyhead && __g.objective().ch === 5), '복원: 열쇠 머리');
  await E(p, () => __g.makeGateKey()); await W(p, 2500); await E(p, () => { __g.ghost.active = false; __g.ghost.enraged = false; });
  await saveReload(p, '정문 열쇠 후'); ok(await E(p, () => __g.FL.gatekey) && await E(p, () => __g.objective().ch) === 6, '복원: 정문 열쇠 · 제6장');
  await E(p, () => { __g.ghost.active = false; __g.state = 'playing'; __g.P.floor = 0; __g.P.x = 0; __g.P.z = 67; __g.P.yaw = Math.PI; });
  await p.evaluate(s => new Promise(r => { const t0 = __g.tNow; const f = () => { if (__g.tNow - t0 >= s) r(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }), .4);
  await p.keyboard.press('KeyE'); await finalChoice(p, 1);
  ok(await E(p, () => __g.state) === 'won' && (await E(p, () => document.getElementById('endTag').textContent)) === 'NORMAL END', 'NORMAL 엔딩 도달');
  ok(await E(p, () => __g.FL.final) === 'B0' && (await E(p, () => document.getElementById('winText').textContent)).includes('END B?'), '마지막 선택 B (혼자 떠남) 후일담');
  ok(p.errors === 0, '콘솔 오류 없음'); await p.close();
}

async function trueRun() {
  sec('TRUE 엔딩 경로 (명찰 → 퓨즈 · 차단기 → 마지막 방송 → 민아)');
  const p = await page();
  await E(p, () => { localStorage.clear(); localStorage.setItem('haegyo_char', 'seoyeon'); }); await reloadP(p); await ready(p);
  await E(p, () => __g.newGame()); await started(p); await skipIntro(p); await W(p, 500);
  await take(p, 'nametag'); ok(await E(p, () => __g.FL.tag), '명찰');
  await saveReload(p, '명찰 후'); ok(await E(p, () => __g.FL.tag && __g.FL.opt), '복원: 명찰 · 특별 목표');
  await use(p, 'breaker'); ok(!(await E(p, () => __g.power)), '퓨즈 없이 차단기 불가');
  await take(p, 'fuse'); await use(p, 'breaker'); await winMini(p); ok(await E(p, () => __g.power), '퓨즈 + 배선 → 전력 복구');
  await saveReload(p, '전력 후'); ok(await E(p, () => __g.power) && await E(p, () => __g.world.props.find(q => q.kind === 'breaker').on), '복원: 차단기 켜짐');
  // 장비실 철문: 경비실 열쇠함 → 예비 열쇠 → 철문 → 민아 구출 → 앵커석 대본 낭독 (큐 대사 ~25초 뒤 방송 미니게임)
  await p.waitForFunction(() => __g.world.props.some(q => q.kind === 'eqKeyBox'), null, { timeout: 30000 });
  await use(p, 'mina'); ok(!(await E(p, () => __g.FL.eqOpen || __g.FL.mina)), '열쇠 없이 장비실 철문 불가');
  await use(p, 'eqKeyBox'); await W(p, 300); await use(p, 'eqDoor'); ok(await E(p, () => __g.FL.eqOpen), '경비실 예비 열쇠 → 장비실 철문');
  await use(p, 'mina'); await W(p, 4000); ok(await E(p, () => __g.FL.mina), '민아 깨우기');
  await saveReload(p, '민아 후'); ok(await E(p, () => __g.FL.mina && __g.FL.eqOpen) && await E(p, () => __g.minaF.on && __g.mina.visible), '복원: 민아 구출 · 동행 유지');
  await use(p, 'console'); await E(p, () => { __g.state = 'playing'; __g.bcAuto(); });
  await p.waitForFunction(() => __g.MG.active, null, { timeout: 60000 }); await winMini(p); ok(await E(p, () => __g.FL.tapesDone), '마지막 방송: 녹음 순서 복원');
  await W(p, 16000); ok(await E(p, () => __g.FL.calm && !__g.ghost.active), '하교 방송 → 그것이 사라짐');
  await saveReload(p, '방송 후'); ok(await E(p, () => __g.FL.calm && !__g.ghost.active), '복원: 방송 완료 · 그것 비활성');
  // 의뢰(서브 퀘스트): '집으로 가는 길'(조건 없음) · '민아가 여기 온 이유'(민아 구출 후) — 진행 · 아이템 주고받기 · 저장/복원
  const sq = async (id, k) => { await E(p, ([id, k]) => { const q = __g.world.props.find(o => o.uid === `sq:${id}:${k}`); __g.state = 'playing'; __g.tp(q.x, q.z + .8, q.floor, 0, 0); __g.useSideQuest(q); }, [id, k]); await W(p, 2600); await E(p, () => { if (__g.state === 'note' || __g.state === 'ui') __g.state = 'playing'; }); };
  ok(await E(p, () => __g.world.props.filter(o => o.kind === 'sq' && !o.main).length) === 20 && await E(p, () => __g.world.props.filter(o => o.kind === 'sq' && o.main).length) === 5, '의뢰 조사 지점 20곳 · 제4장 지점 5곳 배치');
  await sq('book', 0); ok(await E(p, () => __g.sqStep('book') === 1 && __g.FL.qi.bookHome), '의뢰: 책을 집음 (퀘스트 아이템)');
  await sq('book', 1); ok(await E(p, () => __g.sqStep('book') === 2 && !__g.FL.qi.bookHome && __g.docs.some(d => d.id === 'q8b')), '의뢰 완료: 반납 (아이템 소모 · 문서)');
  for (const k of [0, 1, 2]) await sq('mina', k);
  ok(await E(p, () => __g.sqStep('mina') === 3 && __g.sqDoneCount() === 2), '의뢰 완료: 민아가 여기 온 이유 (민아 조건)');
  await saveReload(p, '의뢰 후'); ok(await E(p, () => __g.sqStep('book') === 2 && __g.sqStep('mina') === 3 && __g.world.props.filter(o => o.kind === 'sq' && !o.done).length === 6), '복원: 의뢰 진행 · 남은 의뢰 6건의 첫 지점');
  await E(p, () => { __g.world.items.filter(i => i.kind === 'key').forEach(i => { if (!i.taken) { i.locked = false; __g.setTarget({ type: 'item', it: i }); __g.state = 'playing'; __g.interact(); } }); __g.FL.keyhead = true; __g.makeGateKey(); });
  await W(p, 2500); ok(!(await E(p, () => __g.ghost.enraged)), '방송 후엔 최종 추격 없음');
  await E(p, () => { __g.state = 'playing'; __g.P.floor = 0; __g.P.x = 0; __g.P.z = 67; __g.P.yaw = Math.PI; });
  await p.evaluate(s => new Promise(r => { const t0 = __g.tNow; const f = () => { if (__g.tNow - t0 >= s) r(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }), .4);
  await p.keyboard.press('KeyE'); await finalChoice(p, 1);
  ok((await E(p, () => document.getElementById('endTag').textContent)) === 'TRUE END', 'TRUE 엔딩 도달');
  ok(await E(p, () => __g.FL.final) === 'B', '마지막 선택 B (민아와 함께) 후일담');
  await endScreen(p, { end: 'true', title: '폭로 방송', has: ['민아를 부축해', '— END B · 함께 떠난다'], outro: '실종 신고 취소 — 박민아(17)' });
  ok(p.errors === 0, '콘솔 오류 없음'); await p.close();
}

// 엔딩 화면 공통 검사: 태그 · 제목 · 본문 문구 · 결말 자료(+ 크레딧 카드) · 엔딩 기록 · 초자연/오타 문구 없음
const BAD_TEXT = ['서민아', '아무것도 기억하지 못했다', '아무도 오지 않던', '유족', '영혼', 'undefined', 'null'];
async function endScreen(p, { end, title, has = [], not = [], outro, stinger = false }) {
  const r = await E(p, () => ({ tag: document.getElementById('endTag').textContent, title: document.getElementById('endTitle').textContent, text: document.getElementById('winText').textContent, stats: document.getElementById('endStats').textContent, cards: window.__outroCards || [], ends: JSON.parse(localStorage.getItem('haegyo_endings') || '[]'), won: __g.state === 'won', slot: !!localStorage.getItem('haegyo_save_v5') }));
  const TAG = { true: 'TRUE END', normal: 'NORMAL END', cover: 'COVER-UP END' }[end];
  ok(r.won && r.tag === TAG && r.title === title, `엔딩 화면: ${TAG} 「${title}」` + (r.tag === TAG && r.title === title ? '' : ` — 실제 ${r.tag} 「${r.title}」`));
  const miss = has.filter(s => !r.text.includes(s)), bad = [...not, ...BAD_TEXT].filter(s => (r.text + r.cards.map(c => c.text).join(' ')).includes(s));
  ok(!miss.length && !bad.length && /END [A-C]/.test(r.stats), '엔딩 본문 · 후일담 문구' + (miss.length ? ' — 빠짐: ' + miss.join(' / ') : '') + (bad.length ? ' — 있으면 안 되는 문구: ' + bad.join(' / ') : ''));
  const ty = r.cards.map(c => c.t);
  ok(ty.length >= 5 && ty.includes('credits') && ty.includes('shot') && (!outro || r.cards.some(c => c.head.includes(outro) || c.text.includes(outro))) && ty.includes('stinger') === stinger, `결말 자료 · 마지막 장면 · 크레딧${stinger ? ' · 쿠키' : ''} (${ty.join(' → ')})`);
  ok(r.ends.includes(end) && !r.slot, `엔딩 기록에 ${end} 저장 · 이어하기 슬롯 비움`);
}
// 정문 열쇠를 갖춘 뒤(남은 증거 · 직인 코어는 바로 채움) 정문에서 E → 마지막 선택
async function gateEnding(p, choice, cover) {
  await E(p, () => { __g.world.items.filter(i => i.kind === 'key').forEach(i => { if (!i.taken) { i.locked = false; __g.setTarget({ type: 'item', it: i }); __g.state = 'playing'; __g.interact(); } }); __g.FL.keyhead = true; __g.makeGateKey(); });
  await W(p, 2500); await E(p, () => { __g.ghost.active = false; __g.ghost.enraged = false; __g.state = 'playing'; __g.P.floor = 0; __g.P.x = 0; __g.P.z = 67; __g.P.yaw = Math.PI; });
  ok(await E(p, () => __g.FL.gatekey), '정문 열쇠(진상 규명 기록부) 완성');
  await p.evaluate(s => new Promise(r => { const t0 = __g.tNow; const f = () => { if (__g.tNow - t0 >= s) r(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }), .4);
  await p.keyboard.press('KeyE');
  if (cover == null) return finalChoice(p, choice);
  await p.waitForFunction(() => document.getElementById('choice').classList.contains('show'), null, { timeout: 90000 });
  await E(p, () => document.querySelectorAll('#choiceBtns button')[2].click()); await W(p, 600); await finalChoice(p, cover);
}
const fzUseId = (p, id) => E(p, id => { const q = __g.world.props.find(o => o.kind === 'fz' && o.uid === 'fz:' + id); if (!q) return 'none'; __g.state = 'playing'; __g.ghost.active = false; __g.tp(q.x, q.z + .9, q.floor, 0, 0); __g.useProp(q); return 'ok'; }, id);
async function newRun(char) {
  const p = await page();
  await E(p, c => { localStorage.clear(); localStorage.setItem('haegyo_char', c); }, char); await reloadP(p); await ready(p);
  await E(p, () => __g.newGame()); await started(p); await skipIntro(p); await p.waitForFunction(() => __g.state === 'note', null, { timeout: 20000 }).catch(() => {}); await closeNote(p); await W(p, 300);
  await E(p, () => { __g.ghost.active = false; window.__outroCards = []; });
  ok(await E(p, () => __g.CHAR) === char, `주인공 ${char}`);
  return p;
}

// TRUE 조건 ②: 옥상 구조 문자 (과학실 부식액 → 옥상 철문 → 안테나) — 민아 · 방송 없이, 마지막 선택 B(혼자)
async function trueSosRun(char = 'jihun') {
  sec(`${char} — TRUE 엔딩: 옥상 구조 문자 (방송 · 민아 구출 없이)`);
  const p = await newRun(char);
  ok(await fzUseId(p, 'rooftop_rusted_door') === 'ok' && !(await E(p, () => __g.FL.fz.rooftopDoorMelted)), '부식액 없이는 옥상 철문 불가');
  await fzUseId(p, 'science_acid_craft'); ok(await E(p, () => __g.FL.fz.scienceAcidCrafted), '과학실 실험대: 강산성 부식액');
  await saveReload(p, '부식액 후'); ok(await E(p, () => __g.FL.fz.scienceAcidCrafted && !__g.FL.fz.rooftopDoorMelted), '복원: 부식액 보유 · 철문 그대로');
  await fzUseId(p, 'rooftop_rusted_door'); ok(await E(p, () => __g.FL.fz.rooftopDoorMelted), '옥상 철문 녹이기');
  await fzUseId(p, 'rooftop_antenna_signal'); await W(p, 2000); ok(await E(p, () => __g.FL.sos && __g.FL.fz.rooftopSignalSent), '옥상 안테나 → 구조 문자 (FL.sos)');
  await saveReload(p, '구조 문자 후'); ok(await E(p, () => __g.FL.sos && __g.FL.fz.rooftopSignalSent && !__g.FL.mina && !__g.FL.calm), '복원: 구조 문자 유지 (민아 · 방송 없음)');
  await E(p, () => { window.__outroCards = []; });
  await gateEnding(p, 1);
  ok(await E(p, () => __g.FL.final) === 'B0', '마지막 선택 B — 민아 없이 혼자 (END B0)');
  await endScreen(p, { end: 'true', title: '옥상의 구조 신호', has: ['옥상에서 보낸 단 한 통의 문자', '탈진한 학생 한 명', '— END B? · 혼자 떠난다'], not: ['민아를 부축해', '찾습니다 —'], outro: '구조 기록 — 박민아(17)' });
  ok(p.errors === 0, '콘솔 오류 없음'); await p.close();
}

// TRUE 조건 ③: 그 밤의 학생 명찰 12개 (사건 기록 수집품) — 마지막 선택 A
async function trueTagsRun(char = 'seoyeon') {
  sec(`${char} — TRUE 엔딩: 명찰 12개 (방송 · 민아 구출 없이)`);
  const p = await newRun(char);
  const ids = await E(p, () => __g.world.props.filter(o => o.kind === 'fz' && o.mega && /^mega_collect_tag_/.test(o.fz.id)).map(o => o.fz.id.replace('mega_collect_', '')));
  ok(ids.length === 12 && new Set(ids).size === 12, `명찰 조사 지점 12곳 배치 (${ids.length})`);
  for (const id of ids.slice(0, 6)) await fzUseId(p, 'mega_collect_' + id);
  ok(await E(p, () => __g.FL.mega.tags.length) === 6, '명찰 6개 수집');
  await saveReload(p, '명찰 6개'); ok(await E(p, ids => __g.FL.mega.tags.length === 6 && ids.every(id => __g.world.props.find(o => o.uid === 'fz:mega_collect_' + id).done), ids.slice(0, 6)), '복원: 명찰 6개 · 주운 지점 비활성');
  for (const id of ids.slice(6)) await fzUseId(p, 'mega_collect_' + id);
  ok(await E(p, () => __g.FL.mega.tags.length) === 12 && !(await E(p, () => __g.FL.mina || __g.FL.sos)), '명찰 12개 수집 (민아 · 구조 문자 없음)');
  await E(p, () => { window.__outroCards = []; });
  await gateEnding(p, 0);
  ok(/^A/.test(await E(p, () => __g.FL.final)), '마지막 선택 A (폭로)');
  await endScreen(p, { end: 'true', title: '열두 개의 이름', has: ['열두 개의 명찰', '명찰 열두 개를 받은 경찰'], not: ['민아를 부축해', '민아는 그날 밤의 녹화 파일'] });
  ok(p.errors === 0, '콘솔 오류 없음'); await p.close();
}

async function extrasRun() {
  sec('사물함 수색 · 수집품 · 소모품 · 방 미니게임 · 초자연 현상');
  const p = await page();
  await E(p, () => { localStorage.clear(); localStorage.setItem('haegyo_char', 'jihun'); }); await reloadP(p); await ready(p);
  await E(p, () => __g.newGame()); await started(p); await skipIntro(p); await W(p, 500); await E(p, () => { __g.ghost.active = false; });
  ok(await E(p, () => __g.world.props.filter(q => q.kind === 'search').length) >= 40 && await E(p, () => __g.world.props.filter(q => q.kind === 'mspot').length) >= 10, '수색 지점 40곳 이상 · 방 미니게임 10곳 이상');
  // 수집품이 든 사물함 3곳을 실제로 뒤진다 (가만히 1.1초) — 진행은 프레임마다: 소프트웨어 GL 게임 화면은 한 프레임이 수십 초라 넉넉히 기다린다
  const n = await E(p, async () => { let k = 0; for (const q of __g.world.props.filter(q => q.kind === 'search' && q.loot && q.loot.col).slice(0, 3)) { __g.state = 'playing'; __g.tp(q.x, q.z + (q.where === '복도' ? .7 : q.z < 0 ? -.5 : .5), q.floor, 0, 0); __g.startSearch(q); if (__g.XT.search) __g.XT.search.t = 1.09; const t0 = performance.now(); while (__g.XT.search && performance.now() - t0 < 120000) await new Promise(r => setTimeout(r, 50)); if (q.done) k++; } return k; });
  ok(n === 3 && await E(p, () => Object.keys(__g.FL.col || {}).length) === 3, '사물함 수색 → 수집품 3개');
  await E(p, () => { const q = __g.world.props.find(o => o.uid === 'ms:lab'); __g.state = 'playing'; __g.tp(q.x, q.z + 1.2, q.floor, 0, 0); __g.useMiniSpot(q); }); await winMini(p);
  ok(await E(p, () => __g.FL.ms && __g.FL.ms.lab === 1 && __g.inv.medkit >= 1 && __g.FL.col.c27 === 1), '과학실 미니게임(시약 적정) → 구급상자 · 형광 시약병(c27)');
  await E(p, () => { const q = __g.world.props.find(o => o.uid === 'ms:music'); __g.state = 'playing'; __g.tp(q.x, q.z + 1.2, q.floor, 0, 0); __g.useMiniSpot(q); }); await winMini(p);
  ok(await E(p, () => __g.FL.col.c07 === 1), '음악실 미니게임(순서 따라 하기) → 수집품');
  // 칠판 질문(kind 'chalk')은 조사 지점 · 질문 목록(CHALK_QA) · useProp 연결이 모두 없어 게임에서 열 수 없다 — 예전의 조건부 검사는 늘 조용히 건너뛰었으므로 뺐다
  ok(await E(p, () => { __g.state = 'playing'; const i = __g.inv; i.medkit = 1; i.sedative = 1; __g.tryCombine('medkit', 'sedative'); __g.P.hp = 40; __g.useFirstAid(); return i.firstaid === 0 && __g.P.hp === 100; }), '조합 (CraftingSystem: 응급 처치 키트)');
  ok(await E(p, () => { __g.state = 'playing'; __g.camMode(true); const on = __g.CAM.on && __g.camera.layers.isEnabled(2); __g.P.pbat = 100; const b0 = __g.P.pbat; __g.camShoot(); const shot = __g.P.pbat <= b0 - 19.9; const ov = document.body.classList.contains('ghost-cam-active'); __g.camMode(false); return on && ov && shot && !__g.camera.layers.isEnabled(2) && __g.CAM.clues.length > 50 && __g.ghostCam.hiddenClues.length === 3; }), '심령 카메라 (GhostCameraSystem: 숨은 단서 레이어 · 플래시 촬영)');
  ok(await E(p, () => { __g.state = 'playing'; __g.setBreaker(0, true); const on = __g.BRK[0].on; __g.setBreaker(0, false); __g.schoolPower.chimeTimer = 0; return on && __g.world.props.filter(q => q.kind === 'cbreaker').length === 7 && __g.schoolPower.powerBoxes.length === 7; }), '배전반 7곳 (SchoolPowerEventSystem) · 차임벨');
  ok(await E(p, () => { __g.state = 'playing'; const W = __g.world, sinks = W.props.filter(q => q.kind === 'sink'), fl = W.props.filter(q => q.kind === 'flush'), st = W.lockers.filter(l => l.stallDoor), lk = W.doorList.filter(d => d.locked);
    const s0 = sinks.find(q => q.floor === 0); __g.P.fear = .5; __g.useSink(s0); __g.useSink(s0); __g.useSink(s0); const f3 = __g.P.fear; __g.useFlush(fl[0]);
    const l = st.find(o => o.floor === 0); __g.enterLocker(l); const closed = l.stallDoor.target === 0; __g.leaveLocker(true); const reopened = l.stallDoor.target === 1;
    return sinks.length >= 18 && fl.length > 10 && st.length === fl.length && lk.length >= 3 && closed && reopened && s0.sinkObj.uses === 3 && Math.abs(f3 - .5) > .01; }), '남/녀 화장실 (RestroomSystem 세면대 · 변기 물 내리기 · 칸막이 은신 · 잠긴 3번 칸)');
  ok(await E(p, () => { __g.state = 'playing'; __g.inv.charm = 1; __g.P.invuln = 0; __g.ghost.active = true; __g.ghost.floor = __g.P.floor; __g.ghost.x = __g.P.x + 1; __g.ghost.z = __g.P.z; const hp = __g.P.hp; __g.hit(); const r = __g.P.hp === hp && __g.inv.charm === 1; __g.ghost.active = false; return r; }), '유령 접촉은 체력과 부적을 소모하지 않음');
  const bf = await E(p, () => JSON.stringify([Object.keys(__g.FL.col), __g.world.props.filter(q => q.kind === 'search' && q.done).map(q => q.uid || q.x), __g.FL.ms]));
  await saveReload(p, '수색 후'); const af = await E(p, () => JSON.stringify([Object.keys(__g.FL.col), __g.world.props.filter(q => q.kind === 'search' && q.done).map(q => q.uid || q.x), __g.FL.ms]));
  ok(bf === af && await E(p, () => Object.keys(__g.FL.col).length === 5 && __g.FL.col.c27 === 1 && __g.world.props.filter(q => q.kind === 'search' && q.done).length === 3 && __g.FL.ms.lab === 1), '복원: 수집품 · 뒤진 사물함 · 미니게임 보답' + (bf === af ? '' : ` — 전 ${bf} / 후 ${af}`));
  ok(p.errors === 0, '콘솔 오류 없음'); await p.close();
}


// 도달성 감사: 모든 문을 연 상태에서 바닥을 격자로 채워(플레이어 반지름 0.3m · 0.4m 이하 단은 올라섬) 복도에서 걸어갈 수 있는 곳을 구하고,
// 모든 아이템 · 장치 · 의뢰 · 수색 · 미니게임 · 칠판 · 숨는 사물함을 '걸어갈 수 있는 자리에서 바라보고 E' 로 고를 수 있는지 확인한다.
// 예외: 잠긴 보관함 · 금고 · 서랍 속 물건(먼저 열어야 함), 철제 덮개로만 들어가는 비밀 자료실
async function reachAudit() {
  sec('도달성 감사 (막힌 통로 · 가려진 조사 지점)');
  const p = await page();
  // 소프트웨어 GL: 게임 화면에선 매 프레임 전체 장면을 그려 모델 작업(프레임당 하나)이 30초에 하나꼴로 느려진다 → 가벼운 타이틀 화면에서 먼저 다 받는다
  await p.waitForFunction(() => window.__modelsDone, null, { timeout: 180000 });
  await E(p, () => { localStorage.clear(); __g.newGame(); }); await started(p); await skipIntro(p); await W(p, 600);
  // 소품 모델이 다 들어와야 묻힌 아이템 옮기기(itemUnbury)가 끝난다 — 이어하기는 기다리지 않으므로 여기서 기다린다
  await p.waitForFunction(() => window.__modelsDone, null, { timeout: 180000 }); await W(p, 500);
  const bad = await E(p, () => {
    const g = __g, out = []; g.ghost.active = false; g.state = 'playing'; if (window.__rbRel) window.__rbRel();   // 새 건물: 방금 생긴 조사 지점까지 옮긴 뒤 점검
    g.world.doorList.forEach(d => { if (d.rect) d.rect.off = true; }); (g.world.facDoors || []).forEach(D => { D.t = D.target = 1; D.open = true; D.sync(); });   // 캠퍼스 시설 실내 문도 연다
    g.floors.forEach(F => F && F.col.forEach(c => { if (c.gate) c.off = true; }));   // 미션으로 여는 문(옥상 녹슨 철문 등)도 열린 것으로
    const SEEDS = { 0: [[0.8, -11.2]], 4: [[18, -16], [0.8, -5.2]] };   // B1: 계단으로 내려온 자리(철문 안쪽)   // 순간이동 문으로만 들어가는 공간 (본관 ↔ 별관 실내 연결복도)
    const S = .2, r = .3, FF = {};
    const AREA = { 0: [-100, 100, -100, 90, [0, 40]], 1: [-36, 36, -10, 10, [4, 0]], 2: [-36, 36, -10, 10, [4, 0]], 3: [-36, 36, -10, 10, [0, -6]], 4: [-36, 36, -36, 10, [4, 0]], 5: [15, 52, 5, 33, [38, 27]], 6: [-60, -28, 16, 60, [-35.5, 38]], 7: [-49, -29, 7, 23, [-39, 20]], 8: [-21, 21, -10, 10, [-15.2, -5.2]], 9: [-21, 21, -10, 10, [-15.2, -5.2]], 10: [-21, 21, -10, 10, [-15.2, -5.2]] };
    const flood = f => { if (FF[f]) return FF[f]; const F = g.floors[f]; const [x0, x1, z0, z1, [sx, sz]] = AREA[f]; const nx = Math.round((x1 - x0) / S), nz = Math.round((z1 - z0) / S);
      // 높이를 따라 걷는다(게임의 STEP_UP 처럼): 발 높이 + 0.4m 이하 윗면은 올라서고(관람석 · 무대 계단을 한 단씩), 그보다 높은 것만 막는다
      const blocked = (x, z, ft = 0) => F.col.some(c => !c.off && !(c.h != null && c.h <= ft + .4) && !(c.y0 != null && c.y0 > ft + 1.5) && x > c.x1 - r && x < c.x2 + r && z > c.z1 - r && z < c.z2 + r);
      const supAt = (x, z, ft) => F.col.reduce((s, c) => !c.off && c.h != null && c.h <= ft + .4 && c.h > s && x > c.x1 - .1 && x < c.x2 + .1 && z > c.z1 - .1 && z < c.z2 + .1 ? c.h : s, 0);
      const seen = new Uint8Array(nx * nz), hh = new Float32Array(nx * nz), q = [];
      for (const [ax, az] of [[sx, sz], ...(SEEDS[f] || [])]) { let si = Math.round((ax - x0) / S), sk = Math.round((az - z0) / S);
      outer: for (let d = 0; d < 20; d++) for (let a = -d; a <= d; a++) for (const [i, k] of [[si + a, sk - d], [si + a, sk + d], [si - d, sk + a], [si + d, sk + a]]) if (i >= 0 && k >= 0 && i < nx && k < nz && !blocked(x0 + i * S, z0 + k * S)) { si = i; sk = k; break outer; }
      seen[sk * nx + si] = 1; q.push([si, sk]); }
      while (q.length) { const [i, k] = q.pop(), ft = hh[k * nx + i]; for (const [di, dk] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, c = k + dk; if (a < 0 || c < 0 || a >= nx || c >= nz) continue; const id = c * nx + a; if (seen[id] === 1) continue; const x = x0 + a * S, z = z0 + c * S; if (blocked(x, z, ft)) { seen[id] = 2; continue; } seen[id] = 1; hh[id] = supAt(x, z, ft); q.push([a, c]); } }
      const at = (x, z) => { const i = Math.round((x - x0) / S), k = Math.round((z - z0) / S); return i >= 0 && k >= 0 && i < nx && k < nz && seen[k * nx + i] === 1 ? k * nx + i : -1; };
      const fn = (x, z) => at(x, z) >= 0; fn.h = (x, z) => hh[at(x, z)] || 0; return FF[f] = fn; };
    const T = [];
    g.world.items.forEach(it => { if (!it.taken && it.kind !== 'key' && it.id !== 'n27') T.push({ o: it, f: it.floor, x: it.pos.x, z: it.pos.z, id: it.kind + ':' + (it.id ?? '') }); });
    g.world.props.forEach(q => { if (q.kind !== 'switch' && q.minSh == null && !q.after && !(q.kind === 'tape' && q.id === 'tape5')) T.push({ o: q, f: q.floor, x: q.x, z: q.z, id: q.kind + ':' + (q.uid || q.k || '') }); });
    g.world.lockers.forEach((l, i) => { if (!l.noPick && l.stallDoor) T.push({ o: l, f: l.floor, x: l.x, z: l.z, id: 'locker:' + i, l: true }); });   // noPick: 국솥 · 청소도구함은 자기 조사 지점으로 숨는다
    for (const t of T) {
      if (!AREA[t.f]) continue;
      if (window.__rbg && [1, 2, 8, 9, 10].includes(t.f)) continue;   // 새 건물: 예전 층에 남겨 둔(쓰지 않는) 장치는 점검 대상 아님
      // 새 건물(기본): 옮긴 대상은 그 층 높이(rbY)에서 — 바닥이 그 높이이고 막히지 않은 자리 (층 사이 연결은 rebuild 보행 감사가 따로 본다)
      const up2 = t.f === 0 && t.o.rbY == null && (t.o.y ?? 0) > 3.2 && [[-86, -42, 22, 14], [-88, 42, 22, 14], [-88, 14, 20, 16], [-88, -16, 15.6, 10.6]].some(([cx, cz, w, d]) => Math.abs(t.x - cx) < w / 2 + .1 && Math.abs(t.z - cz) < d / 2 + .1);   // 2층 시설(청운학사 · 학생회관 · 과학천문관 · 역사관) 2층: 바닥 격자는 1층만 보므로 2층 물건은 그 높이에서 고르기만 본다
      const R = window.__rbg, hy = t.o.rbY, ok2 = up2 ? (() => true) : hy != null && R ? ((px, pz) => { const gg = R.groundAt(px, pz, hy + .1); return gg != null && Math.abs(gg - hy) < .3 && !R.blocked(px, pz, hy, .3); }) : flood(t.f), wd = t.o.done, wl = t.o.locked; if (!t.l) { t.o.done = false; t.o.locked = false; }
      let ok = false;
      for (const rr of [.5, .7, .9, 1.1, 1.3, 1.6]) { for (let a = 0; a < 24 && !ok; a++) { const an = a / 24 * Math.PI * 2, px = t.x + Math.cos(an) * rr, pz = t.z + Math.sin(an) * rr; if (!ok2(px, pz)) continue;
        g.P.floor = t.f; g.P.x = px; g.P.z = pz; g.P.sh = hy ?? 0; g.P.jy = up2 ? 3.85 : ok2.h ? ok2.h(px, pz) : 0; g.P.yaw = Math.atan2(-(t.x - px), -(t.z - pz)); const h = g.findInteract(); if (h && (h.it === t.o || h.p === t.o || h.l === t.o)) ok = true; } if (ok) break; }
      if (!t.l) { t.o.done = wd; t.o.locked = wl; }
      if (!ok) { let why = 'no-floor';   // 진단: 다가설 자리가 없나 · 있는데 다른 것이 골라지나
        for (const rr of [.5, .9, 1.3]) for (let a = 0; a < 24; a++) { const an = a / 24 * Math.PI * 2, px = t.x + Math.cos(an) * rr, pz = t.z + Math.sin(an) * rr; if (!ok2(px, pz)) continue; g.P.floor = t.f; g.P.x = px; g.P.z = pz; g.P.sh = hy ?? 0; g.P.jy = up2 ? 3.85 : ok2.h ? ok2.h(px, pz) : 0; g.P.yaw = Math.atan2(-(t.x - px), -(t.z - pz)); const h = g.findInteract(); why = h ? 'other:' + (h.label || h.type).slice(0, 18) : 'none'; break; }
        out.push(`${t.id} (${t.f}: ${t.x.toFixed(1)}, ${t.z.toFixed(1)}) [${why}]`); }
    }
    return out;
  });
  ok(bad.length === 0, `조사 대상 전부 걸어가서 고를 수 있음${bad.length ? ' — 문제: ' + bad.join(' · ') : ''}`);
  await p.close();
}

async function saveEdgeCases() {
  sec('저장 예외: 캐릭터 유지 · 손상 세이브 백업 복구 · 테스트 세이브 분리');
  const p = await page();
  await E(p, () => { localStorage.clear(); localStorage.setItem('haegyo_char', 'jihun'); }); await reloadP(p); await ready(p);
  await E(p, () => __g.newGame()); await started(p); await skipIntro(p); await W(p, 400);
  await E(p, () => { __g.state = 'playing'; __g.P.hp = 77; __g.save(); __g.P.hp = 55; __g.save(); localStorage.setItem('haegyo_char', 'seoyeon'); });
  await reloadP(p); await ready(p);
  await E(p, () => __g.continueGame()); await started(p);
  ok(await E(p, () => __g.CHAR) === 'jihun', '메뉴에서 서연을 골라도 이어하기는 저장된 지훈'); restores++;
  await E(p, () => localStorage.setItem('haegyo_save_v5', '{손상된 데이터'));
  await reloadP(p); await ready(p);
  await E(p, () => __g.continueGame()); await started(p);
  ok(await E(p, () => __g.P.hp) === 77, '본 세이브 손상 → 백업 세이브(이전 저장)로 복구'); restores++;
  await p.close();
  const t = await page('?debug&test');
  await E(t, () => { localStorage.removeItem('haegyo_save_v5'); __g.start(); }); await W(t, 600);
  await E(t, () => { __g.state = 'playing'; __g.save(); });
  ok(await E(t, () => !!localStorage.getItem('haegyo_test_save_v5') && !localStorage.getItem('haegyo_save_v5')), '테스트 모드 세이브는 별도 키 (실제 세이브 오염 없음)');
  await t.close();
}

// 은폐 엔딩: 마지막 선택 C → 교장실 전화 → 거래 · 혼자 묻기
// 지훈: 캠코더 · 회의록 → 저장/복원 → 정문 → C → 혼자 묻기 / 서연: 옥상 구조 문자(TRUE 조건) → 저장/복원 → 정문 → C → 거래
// (구조 문자만으론 방송이 나가지 않았으므로 '폭로 방송은 이미 나갔다' 문구가 없어야 한다)
async function coverRun() {
  for (const [char, k, title, fin, sos] of [['jihun', 0, '침묵의 서약', 'C', false], ['seoyeon', 1, '교장실의 거래', 'C2', true]]) {
    sec(`${char} — COVER-UP 엔딩 「${title}」 (마지막 선택 C → 교장실의 전화${sos ? ' · 구조 문자 보낸 뒤' : ''})`);
    const p = await newRun(char);
    if (sos) { for (const id of ['science_acid_craft', 'rooftop_rusted_door', 'rooftop_antenna_signal']) await fzUseId(p, id); await W(p, 1500); ok(await E(p, () => __g.FL.sos), '옥상 구조 문자 (TRUE 조건)'); }
    else { await E(p, () => { __g.P.z = -1; }); ok(await take(p, 'camcorder') === 'ok', '캠코더 획득'); await take(p, 'note', 'n3'); await closeNote(p); }
    await saveReload(p, '은폐 전'); ok(await E(p, s => s ? __g.FL.sos : __g.FL.cam && __g.docs.some(d => d.id === 'n3'), sos) && await E(p, () => __g.CHAR) === char, '복원: 진행 · 캐릭터 유지');
    await E(p, () => { window.__outroCards = []; });
    await gateEnding(p, 2, k);
    ok(await E(p, () => __g.FL.final) === fin, `END ${fin}`);
    await endScreen(p, { end: 'cover', title, has: ['아무것도 보지 못한 사람이 되기로 했다', fin === 'C2' ? '— END C · 거래' : '— END C · 은폐', '진실을 밝히는 다른 결말'], not: ['폭로 방송은 이미', '민아는 끝까지 아무 말도'], outro: fin === 'C2' ? '특별 장학생 선발 통지' : '본관 뒤 배수로 매립 공사' });
    ok(p.errors === 0, '콘솔 오류 없음'); await p.close();
  }
}

// 추리 보드 (E2E_ONLY=board): 단서 수집 → L 키로 열기(일시정지) → 틀린 실 · 맞는 실(탭-탭 · 끌기) → 추리 질문(틀림 · 맞음 → 보답) → 저장/복원
async function boardRun() {
  sec('추리 보드 — 단서 카드 · 빨간 실 · 추리 질문 · 보답 · 저장/복원');
  const p = await newRun('jihun');
  await p.setViewportSize({ width: 1280, height: 720 });
  await E(p, () => { __g.P.z = -1; }); ok(await take(p, 'camcorder') === 'ok', '캠코더 획득 (제2장)');
  const got = [];
  for (const id of ['n3', 'n21', 'n7', 'n2', 'n8', 'n24']) { if (await take(p, 'note', id) === 'ok') got.push(id); await closeNote(p); }
  out('   주운 문서: ' + got.join(' '));
  // 아직 못 찾은 시간표 문서는 문서 목록에 직접 넣는다 (배치가 바뀌어도 이 구역은 보드만 검사)
  await E(p, ids => { for (const id of ids) if (!__g.docs.some(d => d.id === id)) __g.docs.push({ id, kind: 'note', title: id }); __g.ghost.active = false; __g.state = 'playing'; }, ['n21', 'n7', 'n2', 'n8']);
  await p.keyboard.press('KeyL'); await W(p, 1500);
  ok(await E(p, () => __g.state === 'ui' && document.getElementById('boardOv').classList.contains('show')), 'L 키로 추리 보드 열림 · 게임 일시정지(ui)');
  const cards = await E(p, () => [...document.querySelectorAll('#boardOv .bdCard')].map(e => e.dataset.c));
  ok(cards.includes('cam') && cards.includes('n7') && cards.includes('l_pump') && !cards.includes('h1') && !cards.includes('core'), `찾은 것만 카드 (${cards.length}장 · 교장 수첩 · 직인 코어 없음)`);
  ok(await E(p, () => !document.getElementById('bdDed').textContent.includes('직인 코어') && document.getElementById('bdDed').textContent.includes('그날 밤의 순서')), '추리 질문: 열린 것만 질문이 보이고 뒤 장 질문은 가려짐');
  const click = (id) => p.locator(`#boardOv .bdCard[data-c="${id}"]`).click();
  await click('n7'); await click('n2'); await W(p, 200);
  ok(await E(p, () => (__g.FL.board.links || []).length === 0 && document.getElementById('bdMsg').classList.contains('soft')), '틀린 실: 저장 안 됨 · 부드러운 안내 (벌칙 없음)');
  const inv0 = await E(p, () => ({ b: __g.inv.battery, m: __g.inv.medkit }));
  await click('n7'); await click('l_pump'); await W(p, 200);
  ok(await E(p, () => __g.FL.board.links.includes('l_pump|n7') && document.getElementById('bdMsg').textContent.includes('지금 할 일')), '맞는 실 (탭-탭): 저장 · 지금 목표 힌트');
  // 끌기: 카드 → 카드
  const bx = id => p.locator(`#boardOv .bdCard[data-c="${id}"]`).boundingBox();
  await p.locator('#boardOv .bdCard[data-c="n8"]').scrollIntoViewIfNeeded();
  const A = await bx('n2'), B = await bx('n8');
  await p.mouse.move(A.x + 50, A.y + 70); await p.mouse.down(); await p.mouse.move(A.x + 90, A.y + 90, { steps: 4 }); await p.mouse.move(B.x + 50, B.y + 70, { steps: 6 }); await p.mouse.up(); await W(p, 200);
  ok(await E(p, () => __g.FL.board.links.includes('n2|n8')), '맞는 실 (끌어서 놓기)');
  ok(await E(p, () => document.querySelectorAll('#bdStr path.bdS').length) === 2, '빨간 실 2가닥이 SVG 로 그려짐');
  // 추리 질문 '그날 밤의 순서': 먼저 틀리게 → 보답 없음, 다음 맞게 → 응급 밴드 +1
  const fill = async ids => { for (let i = 0; i < ids.length; i++) { await p.locator(`#bdDed .bdSlot[data-d="night"][data-i="${i}"]`).click(); await click(ids[i]); } await p.locator('#bdDed .bdGo[data-go="night"]').click(); await W(p, 200); };
  await fill(['n21', 'n2', 'n7', 'n8']);
  ok(await E(p, inv0 => !(__g.FL.board.solved || []).length && __g.inv.medkit === inv0.m && document.getElementById('bdMsg').textContent.includes('2/4'), inv0), '틀린 추리: 맞은 칸 2/4 안내 · 보답 없음');
  await fill(['n21', 'n7', 'n2', 'n8']);
  ok(await E(p, inv0 => __g.FL.board.solved.includes('night') && __g.inv.medkit === inv0.m + 1 && document.querySelector('#bdDed .bdQ.done') != null, inv0), '맞는 추리: 해결 · 보답 응급 밴드 +1');
  await W(p, 300); await p.screenshot({ path: (process.env.SHOT_DIR || '/tmp') + '/board_e2e.png' }).catch(() => {});
  await p.keyboard.press('KeyL'); await W(p, 400);
  ok(await E(p, () => __g.state === 'playing' && !document.getElementById('boardOv').classList.contains('show')), 'L 키로 닫기 → 게임 재개');
  await saveReload(p, '추리 보드 후');
  ok(await E(p, () => __g.FL.board && __g.FL.board.links.length === 2 && __g.FL.board.solved.includes('night')), '복원: 실 2가닥 · 해결한 추리');
  await E(p, () => __g.openBoard()); await W(p, 800);
  ok(await E(p, () => document.querySelectorAll('#bdStr path.bdS').length === 2 && !!document.querySelector('#bdDed .bdQ.done') && !document.querySelector('#boardOv .bdNew')), '복원 뒤 보드: 실 · 해결 표시 · 새 카드 표시 없음');
  await E(p, () => __g.closeUI());
  // 옛 세이브(FL.board 없음)도 빈 보드로 열린다
  await E(p, () => { delete __g.FL.board; __g.state = 'playing'; __g.save(); });
  await reloadP(p); await ready(p); await E(p, () => __g.continueGame()); await started(p); await E(p, () => { __g.state = 'playing'; __g.openBoard(); }); restores++; await W(p, 600);
  ok(await E(p, () => __g.state === 'ui' && document.querySelectorAll('#bdStr path.bdS').length === 0 && document.querySelectorAll('#boardOv .bdCard').length > 0), '옛 세이브(보드 없음) 호환: 빈 실 · 카드는 그대로');
  ok(p.errors === 0, '콘솔 오류 없음'); await p.close();
}
// 동행 주인공(companion.js): 긴 길(층 · 별관 · 바깥)을 플레이어가 걸을 때 동행이 벽 · 가구 속에 들어가는지 · 멀어지는지 · 보이는 순간이동 · 대화하기
async function companionRun() {
  sec('동행 주인공 — 충돌 · 따라가기 · 대화하기');
  const p = await page('?debug&norender');
  await E(p, () => { localStorage.clear(); localStorage.setItem('haegyo_char', 'jihun'); }); await reloadP(p); await ready(p);
  await E(p, () => __g.newGame()); await started(p); await skipIntro(p); await W(p, 800);
  await E(p, () => { __g.closeUI(); __g.state = 'playing'; __g.ghost.active = false; __g.tp(0.8, 30, 0, 0); });
  await p.waitForFunction(() => __g.comp() && __g.comp().stats.mode === 'nav', null, { timeout: 180000 });
  ok(await E(p, () => __g.comp().who()) === 'seoyeon', '지훈 플레이 → 동행은 서연');
  const route = await E(p, async () => {
    const M = await import('./npcAI.js?v=481'); const A = __g.npcAI(), G = A.grids, env = Object.assign(Object.create(null), A.env, { player: { on: false, x: 0, z: 0, f: -9 }, event() {}, door() { return false; } });
    const n = M.createNPC({ id: 'probe', tasks: [{ f: 0, x: 0, z: 0, act: 'wait', dur: .1 }], speed: 2.8 }); n.opened = [];
    const st = A.playerLayer(), g0 = G[st], c0 = M.nearestFree(g0, __g.P.x, __g.P.z, 3); n.f = st; n.x = g0.x0 + (c0 % g0.nx + .5) * g0.cell; n.z = g0.z0 + (((c0 / g0.nx) | 0) + .5) * g0.cell;
    const pick = (f, fx, fz) => { const g = G[f]; let b = -1, bs = -1e9; for (let c = 0; c < g.w.length; c += 7) { if (!g.w[c]) continue; const x = g.x0 + (c % g.nx + .5) * g.cell, z = g.z0 + (((c / g.nx) | 0) + .5) * g.cell, sc = x * fx + z * fz; if (sc > bs) { bs = sc; b = c; } } return { f, x: g.x0 + (b % g.nx + .5) * g.cell, z: g.z0 + (((b / g.nx) | 0) + .5) * g.cell }; };
    const goals = [pick(0, 1, 0), pick(1, -1, 0), pick(2, 0, -1), pick(0, -1, 0)]; if (G[A.OUT]) goals.push(pick(A.OUT, 0, 1));
    const pts = []; const floorsSeen = new Set();
    for (const tk of goals) { M.startTask(n, { ...tk, act: 'wait', dur: .1 }, env); for (let i = 0; i < 4000 && /walk|stair|yield/.test(n.state); i++) { M.stepNPC(n, 1 / 30, env); floorsSeen.add(n.f); if (i % 2 === 0) pts.push([n.state === 'stair' && n.hop ? n.y : A.layerY(n.f), n.x, n.z]); } }
    return { pts, floors: floorsSeen.size };
  });
  ok(route.pts.length > 300 && route.floors >= 2, `긴 길: 점 ${route.pts.length}개 · 층(구역) ${route.floors}곳`);
  // 길 위에서 플레이어 자신도 벽 판정인 자리(탐색용 길이 닫힌 문을 지나감): 발자취를 그대로 밟는 쪽은 이 자리를 위반으로 세지 않는다
  const badSpots = await E(p, pts => { const R = __g.rbg(); return pts.filter(([y, x, z]) => R.inBuilding(x, z) && R.blocked(x, z, y, .12)).map(([y, x, z]) => [x, z]); }, route.pts);
  out(`   (길 위 플레이어 자신도 벽 판정인 점 ${badSpots.length}개 — 그 0.4m 안의 위반은 제외)`);
  const drive = naive => E(p, async ([pts, naive, bad]) => {
    const atBad = (x, z) => bad.some(([bx, bz]) => Math.hypot(bx - x, bz - z) < .4);
    const c = __g.comp(), P = __g.P; c.naive = naive; if (!naive) { c.state.mode = 'off'; c.state.placed = false; }
    P.floor = 0; P.x = pts[0][1]; P.z = pts[0][2]; P.sh = pts[0][0]; await new Promise(r => setTimeout(r, 2500));
    const f0 = c.stats.frames, m0 = c.stats.ms; let viol = 0, far = 0, n = 0, seen = 0, lx = null, lz = null, i = 0;
    await new Promise(res => { const iv = setInterval(() => { __g.state = 'playing'; i++; if (i >= pts.length) { clearInterval(iv); res(); return; }
      const [y, x, z] = pts[i], dx = x - P.x, dz = z - P.z; if (dx * dx + dz * dz > 1e-6) P.yaw = Math.atan2(-dx, -dz); P.x = x; P.z = z; P.sh = y;
      const s = c.state; n++; if (c.violation() && !atBad(s.x, s.z)) viol++; const d = s.f === P.floor ? Math.hypot(s.x - P.x, s.z - P.z) : 99; if (d > 12) far++;
      if (lx != null && s.vis && Math.hypot(s.x - lx, s.z - lz) > 2.5) seen++; lx = s.x; lz = s.z; }, 66); });
    await new Promise(r => setTimeout(r, 4000));
    return { log: (c.stats.violLog || []).slice(-6), viol, far, n, seen, avg: (c.stats.ms - m0) / Math.max(1, c.stats.frames - f0), mode: c.stats.mode };
  }, [route.pts, naive, badSpots]);
  const before = await drive(true), after = await drive(false);
  out(`   예전 방식: 벽 · 가구 속 ${before.viol}/${before.n} · 12m 넘게 떨어짐 ${before.far} · 보이는 순간이동 ${before.seen}`);
  out(`   새 동행:   벽 · 가구 속 ${after.viol}/${after.n} · 12m 넘게 떨어짐 ${after.far} · 보이는 순간이동 ${after.seen} · 평균 ${after.avg.toFixed(3)}ms/프레임`);
  if (after.viol) out('   위반 자리: ' + JSON.stringify(after.log));
  ok(after.viol === 0, `새 동행은 벽 · 가구 속에 들어가지 않는다 (${after.viol})`);
  ok(after.viol <= before.viol, `예전 방식보다 위반이 적다 (${before.viol} → ${after.viol})`);
  ok(after.far <= after.n * .1, `따라가기 범위 유지 (12m 넘게 떨어진 표본 ${after.far}/${after.n})`);
  ok(after.seen <= 2, `보이는 순간이동 거의 없음 (${after.seen})`);
  ok(after.avg < .5, `프레임당 평균 ${after.avg.toFixed(3)}ms < 0.5ms`);
  // 대화하기
  const talk = await E(p, async () => {
    const c = __g.comp(), P = __g.P, s = c.state; P.x = s.x; P.z = s.z + 1.4; P.yaw = 0; __g.state = 'playing'; await new Promise(r => setTimeout(r, 600));
    const t = __g.findInteract(); if (!t || t.type !== 'comp') return { label: t && t.label };
    __g.setTarget(t); __g.interact(); await new Promise(r => setTimeout(r, 400));
    const box = () => document.getElementById('choice'), btns = () => [...document.querySelectorAll('#choiceBtns button')].map(b => b.textContent);
    const res = { label: t.label, open: box().classList.contains('show'), title: document.getElementById('choiceTitle').textContent, choices: btns(), answers: {} };
    for (const k of [0, 1, 2, 3, 4]) { document.querySelectorAll('#choiceBtns button')[k].click(); await new Promise(r => setTimeout(r, 300)); res.answers[k] = document.getElementById('choiceText').textContent; }
    document.querySelectorAll('#choiceBtns button')[5].click(); await new Promise(r => setTimeout(r, 300)); res.closed = !box().classList.contains('show'); res.state = __g.state; return res;
  });
  ok(talk.label === '서연과 대화하기', `[E] 프롬프트: ${talk.label}`);
  ok(talk.open && talk.title === '서연과 대화' && talk.choices.length === 6, `대화 창 · 선택지 ${talk.choices && talk.choices.length}개`);
  ok(talk.answers && Object.values(talk.answers).every(a => a && a.length > 5), '선택지마다 대답이 나온다');
  ok(/1학년 1반/.test(talk.answers[3] || '') && !/다섯|1998/.test(talk.answers[3] || ''), '민아 얘기: 1장 내용만 (스포일러 없음)');
  ok(talk.closed && talk.state === 'playing', '대화 닫으면 게임으로 돌아온다');
  // 동행 모드의 무전 장면: 옆에서 하는 말 (📻 · 무전 HUD 없음 · 같은 장면 이름)
  const ipScene = await E(p, async () => { __g.state = 'playing'; __g.FL.prDone = ['start', 'inside', 'cam', 'mina', 'battery', 'ch3', 'ch4', 'ch5', 'ch6']; await __pr.play('ch2'); const L = __pr.last(); return { mode: __pr.compMode(), ip: L.ip, lines: L.lines, done: __g.FL.prDone.includes('ch2') }; });
  ok(ipScene.mode && ipScene.ip && ipScene.lines.length === 2 && ipScene.lines.every(l => !l.radio && !/무전/.test(l.text)), `동행 켬: 무전 장면 → 옆에서 하는 말 (${ipScene.lines.map(l => l.text).join(' / ')})`);
  ok(ipScene.done, '들은 장면 기록(FL.prDone)은 같은 이름');
  // 민아: 격자 밖 따라가기(발자취) — 같은 긴 길에서 벽 · 가구 속 위반 (예전 방식 → 새 방식)
  const minaDrive = naive => E(p, async ([pts, naive, bad]) => {
    const atBad = (x, z) => bad.some(([bx, bz]) => Math.hypot(bx - x, bz - z) < .4);
    const P = __g.P, M = __g.minaF, TR = __g.minaTR, m = __g.minaDbg.mina; __g.FL.mina = true; if (!M.on) __g.minaDbg.follow(); M.hold = false;
    __g.npcAI().setEnabled(false); M.naive = naive; TR.on = false; TR.T.pts.length = 0; TR.T.s = 0;   // 격자 따라가기 끔 → 격자 밖 분기만
    P.floor = 0; P.x = pts[0][1]; P.z = pts[0][2]; P.sh = pts[0][0]; TR.f = 0; TR.y = P.sh; m.position.set(P.x, P.sh, P.z + .01); await new Promise(r => setTimeout(r, 1500));
    let viol = 0, far = 0, n = 0, seen = 0, lx = null, lz = null, lv = false, i = 0; const log = [];
    await new Promise(res => { const iv = setInterval(() => { __g.state = 'playing'; i++; if (i >= pts.length) { clearInterval(iv); res(); return; }
      const [y, x, z] = pts[i], dx = x - P.x, dz = z - P.z; if (dx * dx + dz * dz > 1e-6) P.yaw = Math.atan2(-dx, -dz); P.x = x; P.z = z; P.sh = y;
      n++; if (__g.minaViol() && !atBad(m.position.x, m.position.z)) { viol++; if (log.length < 6) log.push([+m.position.x.toFixed(2), +m.position.z.toFixed(2), +m.position.y.toFixed(2)]); }
      const d = m.visible ? Math.hypot(m.position.x - P.x, m.position.z - P.z) : 99; if (d > 12) far++;
      if (lx != null && lv && m.visible && Math.hypot(m.position.x - lx, m.position.z - lz) > 2.5) seen++; lx = m.position.x; lz = m.position.z; lv = m.visible; }, 66); });
    await new Promise(r => setTimeout(r, 3000));
    return { viol, far, n, seen, log, st: { ...TR.stats } };
  }, [route.pts, naive, badSpots]);
  const mBefore = await minaDrive(true), mAfter = await minaDrive(false);
  out(`   민아 예전 방식(격자 밖 분기): 벽 · 가구 속 ${mBefore.viol}/${mBefore.n} · 12m 넘게 떨어짐 ${mBefore.far} · 보이는 순간이동 ${mBefore.seen}`);
  out(`   민아 새 방식(발자취):        벽 · 가구 속 ${mAfter.viol}/${mAfter.n} · 12m 넘게 떨어짐 ${mAfter.far} · 보이는 순간이동 ${mAfter.seen} · ${JSON.stringify(mAfter.st)}`);
  if (mAfter.viol) out('   민아 위반 자리: ' + JSON.stringify(mAfter.log));
  ok(mAfter.viol === 0, `민아(격자 밖)는 벽 · 가구 속에 들어가지 않는다 (${mBefore.viol} → ${mAfter.viol})`);
  ok(mAfter.seen <= 2, `민아 보이는 순간이동 거의 없음 (${mBefore.seen} → ${mAfter.seen})`);
  ok(mAfter.far <= mAfter.n * .15, `민아 따라오기 범위 유지 (12m 넘게 떨어진 표본 ${mAfter.far}/${mAfter.n})`);
  // 민아와 대화하기 (격자 밖)
  const mtalk = await E(p, async () => {
    const P = __g.P, m = __g.minaDbg.mina; P.x = m.position.x; P.z = m.position.z + 1.4; P.yaw = 0; __g.state = 'playing'; await new Promise(r => setTimeout(r, 300));
    const t = __g.findInteract(); if (!t || t.type !== 'minaTalk') return { label: t && t.label, type: t && t.type };
    __g.setTarget(t); __g.interact(); await new Promise(r => setTimeout(r, 400));
    const res = { label: t.label, title: document.getElementById('choiceTitle').textContent, n: document.querySelectorAll('#choiceBtns button').length, answers: [] };
    for (const k of [0, 1, 2]) { document.querySelectorAll('#choiceBtns button')[k].click(); await new Promise(r => setTimeout(r, 300)); res.answers.push(document.getElementById('choiceText').textContent); }
    document.querySelectorAll('#choiceBtns button')[3].click(); await new Promise(r => setTimeout(r, 300)); res.closed = !document.getElementById('choice').classList.contains('show'); return res;
  });
  ok(mtalk.label === '민아와 대화하기' && mtalk.title === '민아와 대화' && mtalk.n === 4, `민아와 대화하기 (격자 밖): ${mtalk.label} · 선택지 ${mtalk.n}`);
  ok(mtalk.answers && mtalk.answers.every(a => a && a.length > 5) && mtalk.closed, '민아 대답 · 닫기');
  await E(p, () => { __g.minaF.naive = false; __g.npcAI().setEnabled(true); __g.state = 'playing'; });
  // 설정 '동행 캐릭터' 끄기: 동행 사라짐 · 무전은 예전 그대로 · 다시 켜면 나타남
  const off = await E(p, async () => {
    const cb = document.getElementById('setCompanion'), was = __g.compOn(); cb.checked = false; cb.dispatchEvent(new Event('change')); __g.state = 'playing';
    await new Promise(r => setTimeout(r, 1200)); const c = __g.comp();
    const saved = JSON.parse(localStorage.getItem('haegyo_set') || '{}').companion;
    __g.FL.prDone = (__g.FL.prDone || []).filter(s => s !== 'cam'); await __pr.play('cam'); const L = __pr.last();
    return { was, mode: c.stats.mode, vis: c.holder.visible, saved, compMode: __pr.compMode(), ip: L.ip, lines: L.lines, label: document.getElementById('radioBtn2').textContent };
  });
  ok(off.was === true, '동행 캐릭터 기본값: 켬');
  ok(off.mode === 'off' && !off.vis && off.saved === false, `끄면 동행이 사라지고 설정에 저장 (mode ${off.mode} · 저장 ${off.saved})`);
  ok(!off.compMode && !off.ip && off.lines.some(l => l.radio) && off.lines[0].text.startsWith('서연아, 민아 캠코더야. 1학년 1반에') && off.lines.find(l => l.radio).text === '선배가 그걸 두고 갔을 리가 없어… 영상 확인해 봐, 지훈아.', `동행 끔: 무전 장면은 예전 그대로 (${off.lines.map(l => (l.radio ? '📻 ' : '') + l.text).join(' / ')})`);
  const on = await E(p, async () => {
    const cb = document.getElementById('setCompanion'); cb.checked = true; cb.dispatchEvent(new Event('change')); __g.state = 'playing';
    for (let i = 0; i < 40 && __g.comp().stats.mode === 'off'; i++) await new Promise(r => setTimeout(r, 250));
    return { mode: __g.comp().stats.mode, compMode: __pr.compMode(), saved: JSON.parse(localStorage.getItem('haegyo_set') || '{}').companion };
  });
  ok(on.mode !== 'off' && on.compMode && on.saved === true, `다시 켜면 동행이 나타난다 (mode ${on.mode})`);
  ok(p.errors === 0, '콘솔 오류 없음'); await p.close();
}

// 오디오 (E2E_ONLY=audio): 등록된 더빙 전 줄 · 효과음 전부 · BGM 이 실제로 재생되는지 — 참조하는 녹음 파일이 없거나(404) 디코딩 · 재생이 안 되면 실패.
//   녹음이 없는 줄은 docs/vo_redub.json(재녹음 목록)에 올라 있어야 한다(새 대사를 녹음 없이 넣으면 여기서 걸린다).
//   AUDIO_DUMP=<경로> 를 주면 줄별 결과(화면 글 · 녹음 대본 · 파일 · 길이 · 재생 여부)를 JSON 으로 남긴다 → node tools/vo-audit.mjs <경로> 가 docs/AUDIO_2008.md · docs/vo_redub.json 을 만든다
async function audioRun() {
  sec('오디오 — 더빙 전 줄 · 효과음 · BGM 실제 재생');
  const fs = await import('node:fs');
  const redub = JSON.parse(fs.readFileSync(new globalThis.URL('../docs/vo_redub.json', import.meta.url), 'utf8'));
  const sfxFiles = fs.readdirSync(new globalThis.URL('../assets/sfx/', import.meta.url))   /* 이 파일의 URL 은 게임 주소 문자열이다 */.filter(f => /\.(mp3|ogg|wav)$/.test(f));
  const p = await page('?debug&norender');
  const bad = [], isAudio = u => /\.(mp3|ogg|wav)(\?|$)/.test(u);
  p.on('response', r => { if (r.status() >= 400 && isAudio(r.url())) bad.push(r.status() + ' ' + r.url().replace(/^https?:\/\/[^/]+\//, '')); });
  p.on('requestfailed', r => { if (isAudio(r.url())) bad.push('failed ' + r.url().replace(/^https?:\/\/[^/]+\//, '')); });
  await E(p, () => { localStorage.clear(); localStorage.setItem('haegyo_char', 'jihun'); }); await reloadP(p); await ready(p);
  // 재생 계측: 버퍼 소스(더빙 · 녹음 효과음) · 오실레이터(합성 효과음) 시작, <audio>.play() 결과(BGM)
  await E(p, () => {
    const A = window.__A = { buf: [], osc: 0, play: [], els: [] };
    const s0 = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { A.buf.push({ d: this.buffer ? this.buffer.duration : -1, loop: this.loop }); return s0.apply(this, a); };
    const o0 = OscillatorNode.prototype.start; OscillatorNode.prototype.start = function (...a) { A.osc++; return o0.apply(this, a); };
    const p0 = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { const r = p0.apply(this, arguments), e = { src: this.currentSrc || this.src, ok: null }; A.play.push(e); A.els.push(this); r.then(() => { e.ok = true; }, x => { e.ok = false; e.err = String(x); }); return r; };
    window.__mods = async () => { const v = document.querySelector('script[src*="net.js?v="]').src.match(/v=(\d+)/)[1]; return { V: await import(`./voice.js?v=${v}`), AU: await import(`./audio.js?v=${v}`) }; };   // 게임과 같은 주소 = 같은 모듈 인스턴스
  });
  await E(p, () => __g.newGame()); await started(p); await skipIntro(p); await p.waitForFunction(() => __g.state === 'note', null, { timeout: 20000 }).catch(() => {}); await closeNote(p);
  await E(p, () => { __g.ghost.active = false; __g.FL.prDone = ['start', 'inside', 'cam', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6', 'mina', 'battery']; });   // 2인 대화 장면이 점검 중에 끼어들지 않게(들은 것으로)
  await W(p, 2500);
  const base = await E(p, async () => { const { V, AU } = await __mods(); V.stopSpeak(); const el = __A.els[__A.els.length - 1], t1 = el ? el.currentTime : -1; await new Promise(r => setTimeout(r, 2500));
    return { vol: AU.getVolumes(), dub: V.VS.dub, engine: V.engineLabel(), play: __A.play.map(x => ({ src: x.src.split('/').pop(), ok: x.ok, err: x.err })), bgm: el ? { paused: el.paused, adv: el.currentTime - t1 } : null, comp: __g.comp() ? __g.comp().stats.mode : null }; });
  ok(['master', 'sfx', 'voice', 'amb', 'music'].every(k => base.vol[k] > .05) && base.dub && base.engine === '내장 성우 더빙', `기본 설정: 볼륨 0 없음 · 더빙 켬 · 내장 성우 더빙 (${JSON.stringify(base.vol)})`);
  ok(base.play.some(x => /bgm_shadow\.mp3/.test(x.src) && x.ok) && base.bgm && !base.bgm.paused && base.bgm.adv > 1, `BGM 스트리밍 재생 중 (play() 성공 · 2.5초에 ${base.bgm ? base.bgm.adv.toFixed(1) : '?'}초 진행)`);
  // ① 더빙: 등록된 모든 줄을 speak() 로 — 그 녹음 길이의 버퍼가 실제로 시작돼야 한다
  const vo = await E(p, async () => {
    const { V } = await __mods(); await V.loadManifest();
    const raw = await (await fetch('voice/manifest.json')).json(), all = V.allLines(), wait = ms => new Promise(r => setTimeout(r, ms)), out = [];
    __g.state = 'note';   // 진행을 멈춰 둔다(혼잣말 · 잡담이 끼어들지 않게)
    for (const id of Object.keys(all)) {
      const info = all[id], file = info.nofile && !info.audioFile ? null : (info.audioFile || id);
      const row = { id, spk: info.spk, text: info.text, parts: info.parts || null, file, recText: file && raw[file] ? raw[file].text : null, voiceId: file && raw[file] && raw[file].generation ? raw[file].generation.voice_id : null, dur: file && raw[file] ? raw[file].dur : null, played: false };
      for (let k = 0; file && k < 2 && !row.played; k++) { V.stopSpeak(); const n0 = __A.buf.length; const sec = await Promise.race([V.speak(id, 'none', true), wait(10000).then(() => -1)]); row.sec = sec; row.played = __A.buf.slice(n0).some(x => !x.loop && Math.abs(x.d - info.dur) < .3); }
      out.push(row);
    }
    V.stopSpeak(); __g.state = 'playing'; return out;
  });
  const recorded = vo.filter(x => x.file), silent = recorded.filter(x => !x.played), norec = vo.filter(x => !x.file);
  const allowed = new Set(redub.filter(x => x.reason === 'never_recorded').map(x => x.id)), unlisted = norec.filter(x => !allowed.has(x.id));
  ok(recorded.length >= 740 && silent.length === 0, `녹음이 있는 더빙 ${recorded.length}줄 전부 재생 시작 (실패 ${silent.length}${silent.length ? ': ' + silent.slice(0, 8).map(x => x.id).join(' ') : ''})`);
  ok(unlisted.length === 0, `녹음 없는 줄 ${norec.length}개는 모두 docs/vo_redub.json 에 있음${unlisted.length ? ' — 빠진 줄: ' + unlisted.slice(0, 8).map(x => x.id).join(' ') : ''}`);
  // ② 문서 낭독 · 고정 id: 게임이 부르는 더빙 id 가 등록돼 있는가
  const notes = await E(p, async () => { const { V } = await __mods(); const S = await import('./story.js?v=' + document.querySelector('script[src*="net.js?v="]').src.match(/v=(\d+)/)[1]); return Object.keys(S.NOTES).filter(k => S.NOTES[k].text).map(k => { const nv = __g.noteVoiceFor(k), info = V.lineInfo(nv.id); return { note: k, id: nv.id, known: !!info, file: info ? (info.nofile && !info.audioFile ? null : (info.audioFile || nv.id)) : null }; }); });
  const lost = notes.filter(n => !n.known);
  ok(notes.length >= 60 && lost.length === 0, `문서 ${notes.length}개의 낭독 id 가 모두 등록됨 (녹음 있음 ${notes.filter(n => n.file).length} · 글로만 ${notes.filter(n => n.known && !n.file).length})${lost.length ? ' — 없는 id: ' + lost.map(n => n.id).join(' ') : ''}`);
  // ③ 주인공 대사 순번: 잇달아 부른 두 줄 · 이야기 대사 중에 부른 줄도 (기다렸다가) 목소리가 나온다
  const q = await E(p, async () => {
    const { V } = await __mods(), wait = ms => new Promise(r => setTimeout(r, ms)), all = V.allLines(), dOf = id => all[id].dur, hit = (n0, id) => __A.buf.slice(n0).some(x => !x.loop && Math.abs(x.d - dOf(id)) < .05);
    V.stopSpeak(); __g.state = 'playing'; await wait(300);
    let n0 = __A.buf.length; __g.talk('m_main'); await wait(250); __g.talk('m_locked'); await wait((dOf('l_m_main_j') + 1.5) * 1000);
    const back = { first: hit(n0, 'l_m_main_j'), second: hit(n0, 'l_m_locked_j') };
    V.stopSpeak(); await wait(400); n0 = __A.buf.length;
    const story = Object.keys(all).find(id => /^pr_/.test(id) && all[id].dur > 3 && all[id].dur < 5.5); V.line(story); await wait(600); __g.talk('m_note'); await wait((dOf(story) + 2) * 1000);
    const during = { story, storyPlayed: hit(n0, story), talkPlayed: hit(n0, 'l_m_note_j') };
    V.stopSpeak(); return { back, during };
  });
  ok(q.back.first && q.back.second, '잇달아 부른 주인공 대사 두 줄 모두 목소리가 나온다 (뒤 줄은 앞 줄이 끝난 뒤)');
  ok(q.during.storyPlayed && q.during.talkPlayed, `이야기 대사(${q.during.story}) 중에 부른 주인공 대사도 끝난 뒤 목소리가 나온다`);
  // ④ 효과음: sfx 함수 전부 — 소리 노드(녹음 버퍼 · 합성)가 하나라도 시작돼야 한다. 귀신 소리 6종 + whisper 는 설정상 빈 함수
  const fxr = await E(p, async files => {
    const { V, AU } = await __mods(), wait = ms => new Promise(r => setTimeout(r, ms)); V.stopSpeak(); await wait(400);
    const samples = []; for (const f of files) samples.push({ f, ok: !!(await AU.loadVoice('assets/sfx/' + f)) });
    const ARGS = { note: [261.7], ghostStep: [3, 0], dtmf: ['5'] }, out = [];
    const QUIET = ['whisper', 'ghostLaugh', 'ghostGiggle', 'ghostSob', 'ghostWhisper', 'ghostDrag', 'ghostBreath'], keys = Object.keys(AU.sfx);
    // 무음 7종은 맨 뒤에, 앞 효과음의 늦은 꼬리(setTimeout)가 다 지난 다음에 잰다
    for (const k of [...keys.filter(k => !QUIET.includes(k)), ...keys.filter(k => QUIET.includes(k))]) { if (typeof AU.sfx[k] !== 'function') continue; if (k === QUIET.find(q => keys.includes(q))) await wait(6000); const b0 = __A.buf.length, o0 = __A.osc; let err = null; try { AU.sfx[k](...(ARGS[k] || [])); } catch (e) { err = String(e); } await wait(620); out.push({ k, n: __A.buf.length - b0 + __A.osc - o0, err }); }
    return { samples, out };
  }, sfxFiles);
  const MUTED = ['whisper', 'ghostLaugh', 'ghostGiggle', 'ghostSob', 'ghostWhisper', 'ghostDrag', 'ghostBreath'];
  const dead = fxr.out.filter(x => !MUTED.includes(x.k) && (x.n === 0 || x.err)), badSmp = fxr.samples.filter(x => !x.ok);
  ok(fxr.samples.length >= 19 && badSmp.length === 0, `녹음 효과음 파일 ${fxr.samples.length}개 전부 받아서 디코딩${badSmp.length ? ' — 실패: ' + badSmp.map(x => x.f).join(' ') : ''}`);
  ok(fxr.out.length >= 100 && dead.length === 0, `효과음 ${fxr.out.length}종 중 ${fxr.out.length - MUTED.length}종 소리 남 (설정상 무음 ${MUTED.length}종 제외)${dead.length ? ' — 무음/오류: ' + dead.map(x => x.k + (x.err ? '!' : '')).join(' ') : ''}`);
  ok(fxr.out.filter(x => MUTED.includes(x.k)).every(x => x.n === 0), '폐기된 귀신 효과음 7종은 소리가 나지 않는다 (설정)');
  ok(bad.length === 0, `오디오 요청 404 · 실패 없음${bad.length ? ' — ' + bad.slice(0, 6).join(' · ') : ''}`);
  if (process.env.AUDIO_DUMP) fs.writeFileSync(process.env.AUDIO_DUMP, JSON.stringify({ base, vo, notes, sfx: fxr, bad }, null, 1));
  ok(p.errors === 0, '콘솔 오류 없음'); await p.close();
}

// E2E_ONLY=reach,extras … 처럼 일부만 돌릴 수 있다
const ONLY = (process.env.E2E_ONLY || '').split(',').filter(Boolean);
// 구역 이름은 여러 개일 수 있다: 'true' 는 TRUE 세 갈래(민아 · 구조 문자 · 명찰) 전부, 'truesos' · 'truetags' 는 하나만. 'coverup' 은 'cover' 와 같다
const run = async (k, f) => { if (ONLY.length && ![].concat(k).some(x => ONLY.includes(x))) return; try { await f(); } catch (e) { ok(false, `구역 중단: ${e.message.split('\n')[0]}`); } secDone(); };   // 한 구역이 죽어도 나머지는 돈다
await run('normal', () => normalRun('jihun'));
await run('normal', () => normalRun('seoyeon'));
await run(['true', 'truemina'], trueRun);
await run(['true', 'truesos'], () => trueSosRun('jihun'));
await run(['true', 'truetags'], () => trueTagsRun('seoyeon'));
await run(['cover', 'coverup'], coverRun);
await run('extras', extrasRun);
await run('reach', reachAudit);
await run('save', saveEdgeCases);
await run('board', boardRun);
await run('companion', companionRun);
await run('audio', audioRun);
for (const S of SEC) console.log(`  ${S.f ? '✘' : '✔'} ${S.p + S.f}건 (실패 ${S.f}) — ${S.t}`);
console.log(`\n결과: 통과 ${pass} · 실패 ${fail} · 저장/복원 ${restores}회`);
await b.close();
process.exit(fail ? 1 : 0);
