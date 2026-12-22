// 교무실 생활 상호작용 (2008): 냉장고 · 철제 캐비닛 문 · 책상 서랍 · 교사 PC · 복합기 · 탕비대 수도 — 눈에 보이게 움직인다
//   · 기존 'look' 조사 시스템(world.props · E 키 · 프롬프트)을 그대로 쓴다. 단서 · 퍼즐 · 세이브는 건드리지 않는다 (새 판이면 모두 닫힌 채)
//   · 메시는 처음 만질 때 만든다. 닫힌 모델(InstancedMesh 한 칸)을 감추고 「속이 빈 몸통 + 문짝」으로 바꿔 끼운다 — 모델을 못 불러오면 닫힌 모습 그대로 글만 나온다
//   · 전기가 필요한 것(냉장고 불 · PC · 복합기)은 전력 상태를 따른다. 새 조명 0 (빛은 가산 혼합 판)
//   · 교무실 모델이 없는 저사양 · ?nostaff3d 에서는 아무것도 만들지 않는다
const LI = { ko: 0, en: 1, ja: 2, zh: 3 };
export const TXT = {
  fridge: ['냉장고 열기', 'Open the fridge', '冷蔵庫を開ける', '打开冰箱'], fridgeC: ['냉장고 닫기', 'Close the fridge', '冷蔵庫を閉める', '关上冰箱'],
  cab: ['캐비닛 열기', 'Open the cabinet', 'キャビネットを開ける', '打开铁皮柜'], cabC: ['캐비닛 닫기', 'Close the cabinet', 'キャビネットを閉める', '关上铁皮柜'],
  drw: ['책상 서랍 열기', 'Open the desk drawer', '机の引き出しを開ける', '拉开书桌抽屉'], drwC: ['책상 서랍 닫기', 'Close the desk drawer', '机の引き出しを閉める', '推回书桌抽屉'],
  pc: ['교사 PC 켜기', 'Turn on the PC', '職員PCをつける', '打开教师电脑'], pcC: ['교사 PC 끄기', 'Turn off the PC', '職員PCを消す', '关掉教师电脑'],
  copy: ['복합기 복사 버튼 누르기', 'Press the copy button', '複合機のコピーボタンを押す', '按下复印键'], tap: ['탕비대 수도 틀기', 'Run the tap', '給湯室の蛇口をひねる', '拧开茶水台水龙头'], tapC: ['탕비대 수도 잠그기', 'Turn off the tap', '蛇口を閉める', '关上水龙头'],
};
export const MSG = {
  fridgeOn: ['웅— 불이 켜진다. 보리차 두 병, 우유 세 갑, 이름표 붙은 반찬통. 일주일 전에 넣은 것들이다.', 'It hums and lights up. Two bottles of barley tea, three milk cartons, labelled lunch boxes. All a week old.', 'ブーンと明かりがつく。麦茶二本、牛乳三パック、名札付きのおかず容器。一週間前のものだ。', '嗡——灯亮了。两瓶大麦茶、三盒牛奶、贴着名字的饭盒。都是一周前放的。'],
  fridgeOff: ['불이 들어오지 않는다. 미지근한 공기와 쉰 김치 냄새만 밀려 나온다.', 'No light. Only lukewarm air and the smell of sour kimchi.', '明かりがつかない。ぬるい空気と酸っぱいキムチの匂いだけが漏れてくる。', '灯没亮。只有温吞的空气和发酸的泡菜味涌出来。'],
  cab: [
    ['서류철과 갱지 묶음, 체육대회 때 쓰던 줄넘기 바구니. 문 안쪽에 비품 목록표가 붙어 있다.', 'Binders, bundles of newsprint, a basket of jump ropes from sports day. An inventory list is taped inside the door.', 'ファイルとわら半紙の束、体育大会の縄跳びのかご。扉の内側に備品リストが貼ってある。', '文件夹、草纸捆、运动会用的跳绳筐。门内侧贴着备品清单。'],
    ['보존 상자마다 연도가 적혀 있다. 먼지가 고르게 앉은 걸 보니 한동안 아무도 열지 않았다.', 'Each archive box is marked with a year. The dust is even; nobody has opened this in a while.', '保存箱ごとに年度が書いてある。埃が均一だ。しばらく誰も開けていない。', '档案箱上都写着年份。灰尘落得很匀，好一阵没人打开过了。']],
  drw: [
    ['빨간 사인펜, 도장 세 개, 계산기. 채점하다 만 쪽지시험지가 깔려 있다.', 'Red pens, three stamps, a calculator. Half-graded quizzes line the bottom.', '赤ペン、印鑑三つ、電卓。採点途中の小テストが敷いてある。', '红笔、三枚印章、计算器。底下铺着批到一半的小测卷。'],
    ['목캔디 껍질과 분필 토막. 결재 도장 옆에 “수업 중 조용히” 라고 쓴 쪽지.', 'Cough drop wrappers and chalk stubs. Beside the stamp, a note: "Quiet during class".', 'のど飴の包みとチョークのかけら。印鑑の横に「授業中は静かに」のメモ。', '润喉糖纸和粉笔头。印章旁有张纸条：“上课请安静”。'],
    ['가지런한 서랍. 볼펜이 길이 순서대로 놓여 있다.', 'A tidy drawer. The pens are lined up by length.', '整った引き出し。ペンが長さ順に並んでいる。', '整齐的抽屉。圆珠笔按长短排好。'],
    ['스탬프대 뚜껑이 열린 채 말라붙었다. 급하게 자리를 뜬 모양이다.', 'The ink pad was left open and has dried out. Someone left in a hurry.', 'スタンプ台の蓋が開いたまま乾いている。急いで席を立ったようだ。', '印台没盖，已经干透。看来是匆忙离开的。'],
    ['연습지 뒷면에 야간 자율학습 감독 순번을 적어 두었다.', 'The night-study duty roster is scribbled on the back of a worksheet.', 'プリントの裏に夜間自習の監督当番が書いてある。', '练习纸背面记着晚自习值班顺序。'],
    ['클립 한 움큼, 지우개, 다 쓴 수정테이프. 별다른 것은 없다.', 'A handful of clips, an eraser, used-up correction tape. Nothing special.', 'クリップ一握り、消しゴム、使い切った修正テープ。特に何もない。', '一把回形针、橡皮、用完的修正带。没什么特别的。']],
  pcOn: ['본체 팬이 돌고 화면이 켜졌다. 교무업무 로그인 창 — 비밀번호를 모르면 더는 들어갈 수 없다.', 'The fan spins up and the screen lights: a staff login window. No password, no entry.', 'ファンが回り画面がついた。校務ログイン画面 — パスワードがなければ入れない。', '主机风扇转起，屏幕亮了：教务登录窗口。没有密码进不去。'],
  pcOff: ['본체 전원 단추가 헛딸깍거린다. 전기가 들어오지 않는다.', 'The power button clicks uselessly. There is no electricity.', '電源ボタンが空しくカチッと鳴る。電気が来ていない。', '电源键空响了一声。没有电。'], pcBye: ['화면이 꺼지고 팬 소리가 잦아든다.', 'The screen goes dark and the fan winds down.', '画面が消え、ファンの音が静まる。', '屏幕熄灭，风扇声渐渐停了。'],
  copyOn: ['위이잉— 유리판 아래로 빛이 지나간다. 누가 덮어 둔 수업 시간표가 한 장 복사돼 나왔다.', 'Whirr— light sweeps under the glass. A copy of the timetable someone left inside slides out.', 'ウィーン—ガラスの下を光が走る。誰かが置いたままの時間割が一枚コピーされた。', '嗡——光从玻璃下扫过。有人落在里面的课程表被复印了一张。'],
  copyFull: ['용지 없음 표시가 깜빡인다. 급지함이 비었다.', 'The "no paper" lamp blinks. The tray is empty.', '「用紙なし」が点滅している。トレイは空だ。', '“缺纸”灯在闪。纸盒空了。'],
  copyOff: ['복사 버튼을 눌러도 불빛 하나 들어오지 않는다.', 'The copy button does nothing. Not a single lamp lights.', 'コピーボタンを押してもランプ一つつかない。', '按下复印键，一盏灯都没亮。'],
  tapOn: ['수도관이 한 번 덜컹하더니 찬물이 쏟아진다. 손을 적시자 정신이 조금 든다.', 'The pipe knocks once and cold water pours out. Wetting my hands clears my head a little.', '水道管が一度ガタンと鳴り、冷たい水が出る。手を濡らすと少し落ち着いた。', '水管咯噔一响，冷水涌出。湿了湿手，清醒了些。'],
  tapOff: ['수도를 잠갔다. 개수대 바닥으로 물방울이 떨어진다.', 'I turn it off. Drops fall into the sink.', '蛇口を閉めた。流しに水滴が落ちる。', '关上水龙头，水滴落进水槽。'],
};
const M = n => 'staff/SM_STF_' + n;
// 어디에 무엇을: 닫힌 모델 목록 → 상호작용 자리 [종류, 모델, 지역 좌표(모델 앞), 높이]. notes = 단서 쪽지 자리(그 책상은 비워 둔다)
export function planStaff(models, notes = []) {
  const out = [], of = n => (models || []).filter(m => m.name === M(n)), at = (m, x, z) => { const c = Math.cos(m.ry || 0), s = Math.sin(m.ry || 0); return [m.x + x * c + z * s, m.z - x * s + z * c]; };
  const push = (kind, m, x, z, h, r) => { const [lx, lz] = at(m, x, z); out.push({ kind, m, lx, lz, h, r }); };
  of('FRIDGE').forEach(m => push('fridge', m, 0, .42, 1.0, 1.25)); of('COPIER').forEach(m => push('copy', m, .1, .45, 1.0, 1.25)); of('SINK').forEach(m => push('tap', m, -.37, .36, 1.0, 1.2));
  of('CABS').forEach((m, i) => { if (i !== 1) push('cab', m, 0, .36, 1.05, 1.15); });   // 가운데 칸은 원래 있던 「서류함 뒤지기」 자리
  const pcs = of('PC');
  of('DESK').forEach((d, i) => {
    if (notes.some(n => Math.abs(n.x - d.x) < .62 && Math.abs(n.z - d.z) < .4)) return;
    if (i % 2 === (i >> 2) % 2) push('drw', d, -.375, .50, .72, 1.05);
    else { const p = pcs.find(q => Math.abs(q.x - d.x) < .3 && Math.abs(q.z - d.z) < .4); if (p) push('pc', p, 0, .55, .95, 1.05); }
  });
  return out;
}
export const ease = (v, to, dt, k = 7) => { const n = v + (to - v) * Math.min(1, dt * k); return Math.abs(n - to) < .002 ? to : n; };

export function installStaffLife({ THREE, scene, world, RBG, sfx = {}, P, power = () => false, lang = () => 'ko', cloneModel, raf = typeof requestAnimationFrame !== 'undefined' ? requestAnimationFrame : null }) {
  if (!RBG || !RBG.BLD) return 0;
  const t4 = a => a[LI[lang()] ?? 0] ?? a[0], snd = (n, ...a) => { try { sfx[n] && sfx[n](...a); } catch (e) { /* 소리 없음 */ } };
  const get = n => cloneModel ? cloneModel(M(n)) : import('./rebuild/models.js?v=550').then(R => R.cloneModel(M(n)));
  const anims = new Set(); let last = 0, running = false;
  const tick = now => { const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; for (const f of [...anims]) if (f(dt, now) === false) anims.delete(f); if (anims.size) raf(tick); else running = false; };
  const run = f => { anims.add(f); if (!running && raf) { running = true; last = 0; raf(tick); } };
  let shared = null, count = 0;
  const mats = () => shared ||= { glow: new THREE.MeshBasicMaterial({ color: 0xfff2d0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide }), beam: new THREE.MeshBasicMaterial({ color: 0xc8ffe0, transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false }),
    lcd: new THREE.MeshBasicMaterial({ map: canvas(180, 90, (q, w, h) => { q.fillStyle = '#9fc7a4'; q.fillRect(0, 0, w, h); q.fillStyle = '#17301c'; q.font = 'bold 22px sans-serif'; q.fillText('복사 중', 14, 36); q.font = '16px sans-serif'; q.fillText('A4   1매', 14, 66); q.fillRect(110, 52, 52, 14); }) }), water: new THREE.MeshBasicMaterial({ color: 0xbfd6de, transparent: true, opacity: .34, depthWrite: false }), post: screen(0), login: screen(1), sheet: new THREE.MeshStandardMaterial({ map: canvas(148, 210, timetable), roughness: .9 }) };
  function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
  function timetable(q, w, h) { q.fillStyle = '#e9e6dc'; q.fillRect(0, 0, w, h); q.strokeStyle = '#555'; q.fillStyle = '#444'; q.font = 'bold 12px sans-serif'; q.fillText('수업 시간표', 40, 20); for (let r = 0; r < 8; r++) for (let c = 0; c < 6; c++) { q.strokeRect(10 + c * 21, 30 + r * 21, 21, 21); if (r && c) q.fillRect(14 + c * 21, 39 + r * 21, 8 + ((r * 3 + c * 5) % 6), 2); } }
  function screen(login) { return new THREE.MeshBasicMaterial({ map: canvas(400, 300, (q, w, h) => { if (!login) { q.fillStyle = '#050607'; q.fillRect(0, 0, w, h); q.fillStyle = '#b8bcc0'; q.font = '13px monospace'; ['Memory Test :  1048576K OK', '', 'Primary Master   : 160GB', 'Secondary Master : DVD-ROM', '', 'Starting system ...'].forEach((l, i) => q.fillText(l, 16, 30 + i * 20)); return; }
      const g = q.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2c5a86'); g.addColorStop(1, '#16314d'); q.fillStyle = g; q.fillRect(0, 0, w, h); q.fillStyle = '#e8eaec'; q.fillRect(80, 80, 240, 140); q.fillStyle = '#3a6ea5'; q.fillRect(80, 80, 240, 24); q.fillStyle = '#fff'; q.font = 'bold 13px sans-serif'; q.fillText('교무업무 로그인', 90, 97);
      q.fillStyle = '#222'; q.font = '13px sans-serif'; q.fillText('사용자', 96, 134); q.fillText('비밀번호', 96, 164); q.fillStyle = '#fff'; q.fillRect(160, 120, 140, 20); q.fillRect(160, 150, 140, 20); q.strokeStyle = '#888'; q.strokeRect(160, 120, 140, 20); q.strokeRect(160, 150, 140, 20); q.fillStyle = '#d0d4d8'; q.fillRect(232, 184, 68, 22); q.strokeRect(232, 184, 68, 22); q.fillStyle = '#222'; q.fillText('확인', 252, 200); }) }); }
  // 모델 자리에 겹쳐 놓는 그룹 (좌표 = 모델 지역 좌표)
  function rig(b, m, kind) { const [x, z] = b.toWorld(m.x, m.z), [fx, fz] = b.toWorld(m.x + Math.sin(m.ry || 0), m.z + Math.cos(m.ry || 0)), g = new THREE.Group(); g.position.set(x, m.y, z); g.rotation.y = Math.atan2(fx - x, fz - z); g.scale.setScalar(m.s || 1); g.name = 'LIFE_' + kind; g.userData.rbKeep = true; g.userData.dynamic = true; scene.add(g); return g; }
  // 닫힌 모델(InstancedMesh 의 한 칸)을 감춘다 — 거리 컬링(perfStabilizer)이 따로 쥔 원본 행렬(src)도 함께 (그것만 남으면 다음 컬링 때 되살아난다)
  function hide(b, m) { let n = 0; (b.root || scene).traverse(o => { if (!o.isInstancedMesh || o.name !== 'RBM_' + m.name) return;
      const wipe = (a, cnt) => { let k = 0; for (let i = 0; i < cnt; i++) { const j = i * 16; if (Math.abs(a[j + 12] - m.x) < .02 && Math.abs(a[j + 14] - m.z) < .02 && Math.abs(a[j + 13] - m.y) < .3) { for (let q = 0; q < 11; q++) a[j + q] = 0; k++; } } return k; };   // 자리는 두고 크기만 0
      const e = typeof window !== 'undefined' && window.__perfInst && window.__perfInst(o); n += Math.max(wipe(o.instanceMatrix.array, o.count), e && e.src ? wipe(e.src, e.n) : 0); o.instanceMatrix.needsUpdate = true; }); return n; }
  const box = (g, mt, x1, x2, y1, y2, z1, z2) => { const me = new THREE.Mesh(new THREE.BoxGeometry(x2 - x1, y2 - y1, z2 - z1), mt); me.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2); g.add(me); return me; };

  const KIND = {
    fridge(s, b) {   // 냉장실 문: 왼쪽 경첩 · 전기가 들어오면 안쪽이 밝다
      s.label = () => s.open ? TXT.fridgeC : TXT.fridge;
      const go = () => run(dt => { s.a = ease(s.a || 0, s.open ? 1.62 : 0, dt, s.open ? 5 : 8); if (s.door) s.door.rotation.y = -s.a; if (s.glow) { s.glow.visible = s.a > .06 && power(); s.glow.material.opacity = .22 * Math.min(1, s.a * 2); } return s.a !== (s.open ? 1.62 : 0); });
      return () => { s.open = !s.open; snd(s.open ? 'slide' : 'clank', .25);
        if (!s.rig) { s.rig = true; Promise.all([get('FRB'), get('FRD')]).then(([body, door]) => { const g = rig(b, s.m, 'fridge'); door.position.set(-.30, 0, .248); g.add(body, door); s.door = door; s.glow = box(g, mats().glow, -.262, .262, .105, 1.015, -.235, .236); s.glow.visible = false; hide(b, s.m); go(); }).catch(e => console.warn('[교무실] 냉장고', e && e.message)); } else go();
        return s.open ? t4(power() ? MSG.fridgeOn : MSG.fridgeOff) : ''; };
    },
    cab(s, b) {   // 양문 캐비닛
      s.label = () => s.open ? TXT.cabC : TXT.cab;
      const go = () => run(dt => { const to = s.open ? 1.85 : 0; s.a = ease(s.a || 0, to, dt, s.open ? 5 : 8); if (s.L) { s.L.rotation.y = -Math.max(0, s.a * 1.12 - .22); s.R.rotation.y = s.a; } return s.a !== to; });   // 손잡이 달린 오른쪽이 먼저 열린다
      return () => { s.open = !s.open; snd('locker');
        if (!s.rig) { s.rig = true; Promise.all([get('CABO'), get('CABL'), get('CABR')]).then(([body, L, R]) => { const g = rig(b, s.m, 'cab'); L.position.set(-.399, 0, .207); R.position.set(.399, 0, .207); g.add(body, L, R); s.L = L; s.R = R; hide(b, s.m); go(); }).catch(e => console.warn('[교무실] 캐비닛', e && e.message)); } else go();
        return s.open ? t4(MSG.cab[s.i % MSG.cab.length]) : ''; };
    },
    drw(s, b) {   // 맨 위 서랍이 앞으로 빠져나온다
      s.label = () => s.open ? TXT.drwC : TXT.drw;
      const go = () => run(dt => { const to = s.open ? 1 : 0; s.a = ease(s.a || 0, to, dt, 7); if (s.box) { s.box.position.z = .3306 + s.a * .298; s.box.visible = s.a > 0; } return s.a !== to; });
      return () => { s.open = !s.open; snd('slide'); if (!s.open) setTimeout(() => snd('clank', .12), 260);
        if (!s.rig) { s.rig = true; get('DRW').then(d => { const g = rig(b, s.m, 'drw'); d.position.set(-.375, .531, .3306); g.add(d); s.box = d; go(); }).catch(e => console.warn('[교무실] 서랍', e && e.message)); } else go();
        return s.open ? t4(MSG.drw[s.i % MSG.drw.length]) : ''; };
    },
    pc(s, b) {   // 모니터: 부팅 글자 → 로그인 창. 정전이면 꺼진다
      s.label = () => s.on ? TXT.pcC : TXT.pc;
      const off = () => { s.on = false; if (s.scr) s.scr.visible = false; };
      return () => { snd('click'); if (s.on) { off(); return t4(MSG.pcBye); } if (!power()) return t4(MSG.pcOff);
        s.on = true; if (!s.scr) { const g = rig(b, s.m, 'pc'); s.scr = new THREE.Mesh(new THREE.PlaneGeometry(.378, .288), mats().post); s.scr.position.set(0, .2540, .0092); s.scr.rotation.x = -.07; g.add(s.scr); }
        s.scr.visible = true; s.scr.material = mats().post; let t = 0; run(dt => { t += dt; if (!s.on) return false; if (!power()) { off(); return false; } if (t > 1.8 && s.scr.material !== shared.login) { s.scr.material = shared.login; snd('click'); } return true; });
        return t4(MSG.pcOn); };
    },
    copy(s, b) {   // 스캔 빛이 지나가고 종이가 가운데 배지 칸으로 나온다 (여덟 장까지)
      s.label = () => TXT.copy; s.k = 0;
      return () => { if (s.busy) return ''; snd('click'); if (!power()) return t4(MSG.copyOff); if (s.k >= 8) return t4(MSG.copyFull);
        const g = s.g ||= rig(b, s.m, 'copy'), bar = s.bar ||= box(g, mats().beam, -.03, .03, .9305, .9385, .24, .3035); s.halo ||= box(g, mats().beam, -.09, .09, .9390, .9840, .3005, .3015);   // 덮개 틈으로 새는 빛
        if (!s.lcd) { s.lcd = new THREE.Mesh(new THREE.PlaneGeometry(.176, .086), mats().lcd); s.lcd.rotation.x = -Math.PI / 2 + .22; s.lcd.position.set(-.13, .9282, .3835); g.add(s.lcd); }   // 조작판 액정
        const sh = new THREE.Mesh(s.geo ||= new THREE.BoxGeometry(.21, .0009, .28), mats().sheet); sh.receiveShadow = true; sh.rotation.y = ((s.k * 37) % 9 - 4) * .012; sh.position.set(.004 * (s.k % 3), .6485 + s.k * .0011, -.21); sh.visible = false; g.add(sh); s.k++; s.busy = true; snd('copier'); let t = 0;
        run(dt => { t += dt; const u = Math.min(1, t / 1.5), x = u < .5 ? -.27 + u * 2 * .52 : .25 - (u - .5) * 2 * .52; bar.visible = s.halo.visible = u < 1; s.lcd.visible = true; bar.position.x = s.halo.position.x = x; if (t > 1.7) { sh.visible = true; sh.position.z = -.21 + .425 * Math.min(1, (t - 1.7) / .9); } if (t > 3.2) { s.busy = false; s.lcd.visible = false; snd('paper'); return false; } return true; });
        return t4(MSG.copyOn); };
    },
    tap(s, b) {   // 물줄기 + 개수통 바닥의 물결. 7초 뒤에는 저절로 잠긴다 (켜 둔 채 떠나도 조용해지게)
      s.label = () => s.on ? TXT.tapC : TXT.tap;
      return () => { if (s.on) { s.on = false; snd('drip'); return t4(MSG.tapOff); }
        s.on = true; snd('faucet', 6); if (P && !(s.cd > Date.now())) { s.cd = Date.now() + 30000; P.fear = Math.max(0, (P.fear || 0) - .05); }
        if (!s.w) { const g = rig(b, s.m, 'tap'); s.w = new THREE.Mesh(new THREE.CylinderGeometry(.0065, .0085, .40, 8, 1, true), mats().water); s.w.position.set(-.37, .905, -.072); s.r = [0, 1].map(() => { const r = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 20), mats().water); r.rotation.x = -Math.PI / 2; r.position.set(-.37, .7035, -.072); g.add(r); return r; }); g.add(s.w); }
        s.w.visible = true; let t = 0; run((dt, now) => { t += dt; const on = s.on && t < 7; const f = Math.min(1, t * 6); s.w.scale.set(1 + Math.sin(now * .05) * .12, f, 1 + Math.cos(now * .043) * .12); s.w.position.y = 1.105 - .2 * f; s.r.forEach((r, i) => { const u = (t * 1.6 + i * .5) % 1; r.visible = on && f === 1; r.scale.setScalar(.012 + u * .055); });
          if (!on) { s.on = false; s.w.visible = false; return false; } return true; });
        return t4(MSG.tapOn); };
    },
  };
  for (const b of RBG.BLD) {
    if (!b.models || !b.toWorld) continue; const FH = (b.spec && b.spec.FH) || 3.6;
    const notes = (b.props || []).filter(p => /^n\d+$/.test(p.id || p.clue || '')).map(p => ({ x: p.x, z: p.z })), idx = {};
    for (const q of planStaff(b.models, notes)) {
      const s = { m: q.m, i: idx[q.kind] = (idx[q.kind] ?? -1) + 1 }, fn = KIND[q.kind](s, b), [x, z] = b.toWorld(q.lx, q.lz), y0 = Math.floor((q.m.y + .3) / FH) * FH;
      const p = { kind: 'look', floor: 0, rbY: y0, x, z, y: y0 + q.h, r: q.r, fn, n: 0, _rb: true, _rf: true, _eq: true, life: q.kind };   // _rf · _eq: 옛 조사 지점을 방 이름 · 「PC」 라벨로 다른 가구에 옮겨 붙이는 보정(rebuildGame)에서 뺀다
      Object.defineProperty(p, 'label', { enumerable: true, configurable: true, get: () => t4(s.label()), set() {} });
      world.props.push(p); count++;
    }
  }
  return count;
}
