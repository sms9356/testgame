// 브라우저 회귀 테스트 (Playwright) — 조사 지점 · 저장/복원 · 추리 보드 · 동행 · 테스트 세이브 분리 (결말까지의 진행은 playthrough.mjs)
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

async function newRun(char) {
  const p = await page();
  await E(p, c => { localStorage.clear(); localStorage.setItem('haegyo_char', c); }, char); await reloadP(p); await ready(p);
  await E(p, () => __g.newGame()); await started(p); await skipIntro(p); await p.waitForFunction(() => __g.state === 'note', null, { timeout: 20000 }).catch(() => {}); await closeNote(p); await W(p, 300);
  await E(p, () => { __g.ghost.active = false; window.__outroCards = []; });
  ok(await E(p, () => __g.CHAR) === char, `주인공 ${char}`);
  return p;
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
  // 새 수영장: 물이 찬 동안 수조 바닥(배수구)은 막혀 있다 — 배수구 조사 지점은 데크에 있고, 물이 빠지면 내려간다 (poolRemodel.test.mjs 가 퍼즐을 돌려 본다)
  // 소프트웨어 GL: 게임 화면에선 매 프레임 전체 장면을 그려 모델 작업(프레임당 하나)이 30초에 하나꼴로 느려진다 → 가벼운 타이틀 화면에서 먼저 다 받는다
  await p.waitForFunction(() => window.__modelsDone, null, { timeout: 180000 });
  await E(p, () => { localStorage.clear(); __g.newGame(); }); await started(p); await skipIntro(p); await W(p, 600);
  // 소품 모델이 다 들어와야 묻힌 아이템 옮기기(itemUnbury)가 끝난다 — 이어하기는 기다리지 않으므로 여기서 기다린다
  await p.waitForFunction(() => window.__modelsDone, null, { timeout: 180000 }); await W(p, 500);
  const bad = await E(p, () => {
    const g = __g, out = []; g.ghost.active = false; g.state = 'playing'; if (window.__rbRel) window.__rbRel();   // 새 건물: 방금 생긴 조사 지점까지 옮긴 뒤 점검
    g.world.doorList.forEach(d => { if (d.rect) d.rect.off = true; }); (g.world.facDoors || []).forEach(D => { D.t = D.target = 1; D.open = true; D.sync(); });   // 캠퍼스 시설 실내 문도 연다
    g.floors.forEach(F => F && F.col.forEach(c => { if (c.gate) c.off = true; }));   // 미션으로 여는 문(옥상 녹슨 철문 등)도 열린 것으로
    const SEEDS = { 0: [[0.8, -11.2]], 4: [[18, -16], [1.5, .95], [28.65, -13]] };   // B1: 계단실 방화문 앞 · 공동구(사다리로만 들어간다)   // 순간이동 문으로만 들어가는 공간 (본관 ↔ 별관 실내 연결복도)
    const S = .2, r = .3, FF = {};
    const AREA = { 0: [-100, 100, -100, 90, [0, 40]], 1: [-36, 36, -10, 10, [4, 0]], 2: [-36, 36, -10, 10, [4, 0]], 3: [-36, 36, -10, 10, [0, -6]], 4: [-36, 41, -44, 10, [4, 0]], 8: [-21, 21, -10, 10, [-15.2, -5.2]], 9: [-21, 21, -10, 10, [-15.2, -5.2]], 10: [-21, 21, -10, 10, [-15.2, -5.2]] };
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

// E2E_ONLY=reach,extras … 처럼 일부만 돌릴 수 있다
const ONLY = (process.env.E2E_ONLY || '').split(',').filter(Boolean);
// 처음부터 결말까지 이어 가는 시험은 tests/playthrough.mjs (이야기 v3 의 선택 · 고발 · 결말)
const run = async (k, f) => { if (ONLY.length && ![].concat(k).some(x => ONLY.includes(x))) return; try { await f(); } catch (e) { ok(false, `구역 중단: ${e.message.split('\n')[0]}`); } secDone(); };   // 한 구역이 죽어도 나머지는 돈다
await run('extras', extrasRun);
await run('reach', reachAudit);
await run('save', saveEdgeCases);
await run('board', boardRun);
await run('companion', companionRun);
for (const S of SEC) console.log(`  ${S.f ? '✘' : '✔'} ${S.p + S.f}건 (실패 ${S.f}) — ${S.t}`);
console.log(`\n결과: 통과 ${pass} · 실패 ${fail} · 저장/복원 ${restores}회`);
await b.close();
process.exit(fail ? 1 : 0);
