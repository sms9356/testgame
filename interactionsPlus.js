// 생활 상호작용 보강 (2008 공립 고교 본관 · 별관): 기존 'look' 조사 시스템(world.props · E 키 · 프롬프트)을 그대로 쓴다.
//   교실: 분리수거함 들여다보기 · 청소함 열어 보기 · 창밖 내다보기 · 커튼 치기/걷기 · 뒤쪽 학급 게시판 자세히 읽기
//   교무실: 수동 차임(수업 종) 울리기 — 벽걸이 차임 스위치함
//   방송실 조정실: 카세트 데크에 꽂힌 테이프 틀기 (「학교종」 반주 — 늘어진 카세트 소리)
//   새 건물 실사 모델: 정수기 물 마시기 · 벽시계 보기 · 소화기 · 화분
// 메시는 처음 쓸 때만 만든다(커튼) — 평소 그리기 비용은 차임 스위치함 하나뿐. 전등 스위치는 전기팀 담당이라 손대지 않는다.
import { SPOT as BC_SPOT } from './bcastPlan.js?v=574'; import { lifeFx } from './lifeKit.js?v=574';
export function installInteractionsPlus({ THREE, scene, world, RBG, sfx, showNote, P, FL, giveItem }) {
  const wallDeco = o => { o.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(o); if (!bb.isEmpty()) (RBG.wallDeco ||= []).push({ id: o.name, x1: bb.min.x, x2: bb.max.x, z1: bb.min.z, z2: bb.max.z, y1: bb.min.y, y2: bb.max.y }); };   // 벽 장식 등록 — 벽걸이 장치가 피한다
  if (!RBG || !RBG.BLD || installInteractionsPlus.done) return 0; installInteractionsPlus.done = true;
  const pk = a => a[Math.floor(Math.random() * a.length)];
  let n = 0;
  const DESK = ['책상 모서리에 볼펜으로 적은 시간표. 10월 13일 칸은 통째로 검게 칠해져 있다.', '샤프로 쓴 낙서. “조회 때 교감이 한 말 그대로: 교내 이상 없음.”', '지우다 만 하트와 이름 두 개. 한 이름 위에는 볼펜으로 줄이 그어져 있다.', '서랍 안쪽에 접힌 쪽지. “종이에 이름 쓰고 나왔어. 무슨 종이인지는 말하지 말래.”', '“담임이 교무실에서 소리 지르는 거 처음 들었다. 13일 아침.”'];
  const POD = ['출석부 겉장만 남아 있다. 속지 자리에 “교무실 회수”라고 적은 종이가 끼워져 있다.', '분필 반 토막, 빨간 사인펜, 압수한 만화책 한 권. 책갈피로 10월 13일 조회 전달 사항이 꽂혀 있다. “질문은 받지 말 것.”', '서랍이 뻑뻑하다. 당겨 보니 비어 있다. 바닥에 압정 하나가 굴러다닌다.'];
  const GRADE_BOARD = {   // 학년별 뒷벽 게시물 (mainBuilding.js backBoardDraw 와 같은 내용)
    '1': '<b>[10월 전국연합 학력평가]</b><br>10. 14 (화) 1~4교시 · 언어 · 수리 · 외국어 · 사회/과학 탐구<br>※ 컴퓨터용 사인펜 · 수정테이프 지참',
    '2': '<b>[2학년 수학여행 안내]</b><br>10. 28 (화) ~ 30 (목) 2박 3일 · 경주 · 부산<br>※ 참가 동의서 10. 17 (금) 까지 담임 선생님께',
    '3': '<b>[2009학년도 수능 D-34]</b><br>2008. 11. 13 (목) — 지금 자면 꿈을 꾸지만, 지금 공부하면 꿈을 이룬다' };
  const add = (b, lx, lz, y0, h, label, fn, r = 1.3) => { const [x, z] = b.toWorld(lx, lz); world.props.push({ kind: 'look', floor: 0, rbY: y0, x, z, y: y0 + h, r, label, fn, n: 0, _rb: true, _eq: true, plus: true }); n++; };
  for (const b of RBG.BLD) {
    if (!b.props || !b.spec) continue; const FH = b.spec.FH || 3.6;
    const rooms = b.props.filter(p => p.kind === 'room' && p.label);
    for (const r of rooms) {
      const y0 = r.floor * FH, { x1, x2, z1, z2 } = r;
      if (r.type === 'class') {
        // 청소함 (교단 옆 창가 구석, 문은 교실 쪽 +x)
        add(b, x1 + .75, z2 - .62, y0, 1.0, '청소함 열어 보기', p => { sfx.locker(); return p.n++ % 2 ? '대걸레 두 자루, 물기 마른 양동이. 문 안쪽 당번표는 10월 10일까지만 표시가 되어 있다.' : '빗자루 · 쓰레받기 · 걸레 · 분무기. 철문 안쪽에 매직으로 “방송부는 오늘 청소 빼 주기”라고 적혀 있다.'; });
        // 창밖 (가운데 분단 창가 통로) — 운동장 쪽으로 몸을 돌려 바깥을 본다
        add(b, x2 - 2.0, z2 - .55, y0, 1.4, '창밖 내다보기', () => { const [ax, az] = b.toWorld(x2 - 2.0, z2 - .55), [bx, bz] = b.toWorld(x2 - 2.0, z2 + 5); P.yaw = Math.atan2(-(bx - ax), -(bz - az)); P.pitch = -.08; sfx.click();
          return pk(['운동장 저편 가로등 하나만 깜빡인다. 철봉 아래에는 아무도 없다.', '교문이 보인다. 쇠사슬이 새것이라 불빛에 번들거린다.', '창틀에 먼지가 얇게 앉았다. 창문 고리에 새 테이프가 감겨 있다.', '주차장이 보인다. 한 칸만 낙엽이 쌓이지 않았다.']); });
        // 커튼 치기/걷기 (창 전체를 가리는 커튼 한 장 — 처음 칠 때 만든다)
        { let cur = null; add(b, (x1 + x2) / 2, z2 - .55, y0, 1.6, '커튼 치기', p => { sfx.slide();
          if (!cur) { const w = x2 - x1 - .9, g = new THREE.PlaneGeometry(w, 1.5, 24, 1), pos = g.attributes.position; for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) * 9) * .025);   // 주름
            g.computeVertexNormals(); cur = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x8a9a78, roughness: .95, side: THREE.DoubleSide })); const [cx, cz] = b.toWorld((x1 + x2) / 2 + .1, z2 - .16); cur.position.set(cx, y0 + 1.72, cz); cur.name = 'PLUS_curtain'; cur.userData.rbKeep = true; scene.add(cur); cur.visible = false; }
          cur.visible = !cur.visible; p.label = cur.visible ? '커튼 걷기' : '커튼 치기';
          return cur.visible ? '레일이 드르륵 울리며 커튼이 닫혔다. 바깥 불빛이 가려지자 교실이 더 어두워졌다.' : '커튼을 걷었다. 창 너머로 운동장이 보인다.'; }, 1.4); }
        // 뒤쪽 학급 게시판 (급식 식단표 · 청소 당번표 · 학년별 게시물 — 수능 D-day 는 3학년 교실에만)
        add(b, x2 - .75, z1 + 2.4, y0, 1.7, '학급 게시판 자세히 보기', () => { sfx.paper(); showNote({ title: `${r.label} 학급 게시판`, text: '<b>[10월 급식 식단표]</b><br>6(월) 쌀밥 · 된장국 · 불고기 / 7(화) 잡곡밥 · 김치찌개 · 계란말이 / 8(수) 카레라이스 · 깍두기 · 요구르트<br><br><b>[청소 당번표]</b><br>교실 바닥 1~6번 · 칠판 7~9번 · 복도 · 창틀 10~15번 · 화장실 16~20번 · 분리수거 21~24번<br>※ 매주 월요일 교대 · 대걸레는 빨아서 널 것<br><br>' + GRADE_BOARD[(/^(\d)학년/.exec(r.label) || [0, '1'])[1]] }); return ''; }, 1.5);
        // 책상 낙서 (교실 가운데 분단) — 읽을 때마다 다른 줄이 보인다
        add(b, (x1 + x2) / 2, (z1 + z2) / 2, y0, 1.0, '책상 낙서 읽어 보기', p => { sfx.paper(); return DESK[p.n++ % DESK.length]; }, 1.6);
        // 교탁 서랍 (칠판 쪽 앞자리)
        add(b, x1 + 1.9, (z1 + z2) / 2, y0, 1.0, '교탁 서랍 열어 보기', p => { if (lifeFx.kit) lifeFx.kit.burst('chalk', p.x, y0 + .84, p.z, { n: p.n ? .3 : .7, box: [.12, .01, .08] }); sfx.locker(); return POD[p.n++ % POD.length]; }, 1.3);
      }
      if (r.type === 'office' || /^교무실/.test(r.label)) {
        // 수동 차임(수업 종) 스위치함: 교무실 앞문 서쪽 벽(x1~x1+.6)의 복도 쪽 면 · 복도를 본다 — 동쪽 벽은 열린 미닫이문이 밀려 들어가는 자리라 문짝에 가린다 (예전 x1+.9 는 앞문(x1+.6~1.6) 한가운데라 문 앞 허공에 떠 있었다) — 회색 철함 · 빨간 누름단추 · 「수업 종」 라벨
        const lx = x1 + .3, lz = z1 - .21, [wx, wz] = b.toWorld(lx, lz), [fx, fz] = b.toWorld(lx, lz - 1), grp = new THREE.Group(); grp.position.set(wx, y0 + 1.45, wz); grp.rotation.y = Math.atan2(fx - wx, fz - wz); grp.name = 'PLUS_chime'; grp.userData.rbKeep = true;   // 복도 쪽 벽면(z1 - 벽 두께 .2 - 마감 .01)에 붙여 복도를 본다
        const boxM = new THREE.MeshStandardMaterial({ color: 0x9aa0a4, roughness: .5, metalness: .4 }), red = new THREE.MeshStandardMaterial({ color: 0xc02020, roughness: .4 });
        const bx = new THREE.Mesh(new THREE.BoxGeometry(.22, .3, .06), boxM); bx.position.z = .03; grp.add(bx);
        const bt = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .025, 14), red); bt.rotation.x = Math.PI / 2; bt.position.set(0, -.04, .07); grp.add(bt);
        const c = document.createElement('canvas'); c.width = 128; c.height = 48; const q = c.getContext('2d'); q.fillStyle = '#f4f0e2'; q.fillRect(0, 0, 128, 48); q.fillStyle = '#222'; q.font = 'bold 26px sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('수업 종', 64, 25);
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const lb = new THREE.Mesh(new THREE.PlaneGeometry(.16, .06), new THREE.MeshStandardMaterial({ map: t, roughness: .7 })); lb.position.set(0, .08, .061); grp.add(lb);
        scene.add(grp); wallDeco(grp);
        // 교무실 일정 칠판 (반대편 벽)
        { const bw = 2.0, bh = 1.0, cx = x2 - 1.5, [wx2, wz2] = b.toWorld(cx, z1 + .02), [ix, iz] = b.toWorld(cx, z1 + 1), sg = new THREE.Group(); sg.position.set(wx2, y0 + 1.5, wz2); sg.rotation.y = Math.atan2(ix - wx2, iz - wz2); sg.name = 'PLUS_schedBoard'; sg.userData.rbKeep = true;   // 칠판 몸체 (예전엔 조사 지점만 있고 칠판이 없었다): 복도 쪽 벽 · 뒷문 동쪽 통벽
          const c2 = document.createElement('canvas'); c2.width = 512; c2.height = 256; const q2 = c2.getContext('2d'); q2.fillStyle = '#23402f'; q2.fillRect(0, 0, 512, 256); q2.fillStyle = '#e8e8dc'; q2.font = 'bold 30px sans-serif'; q2.fillText('10월 행사 일정', 24, 46); q2.font = '22px sans-serif';
          ['12(일) 방송부 30주년 기념방송 리허설', '14(화) 전국연합 학력평가', '15(수)~17(금) 제41회 서린제 (무기한 연기)'].forEach((l, i) => q2.fillText(l, 30, 96 + i * 38)); q2.fillStyle = '#e05a4a'; q2.font = 'italic 22px sans-serif'; q2.fillText('13(월) 09:00 이사장님 방문', 190, 226);
          const t2 = new THREE.CanvasTexture(c2); t2.colorSpace = THREE.SRGBColorSpace; const bd = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), new THREE.MeshStandardMaterial({ map: t2, roughness: .9 })); bd.position.z = .03; sg.add(bd);
          const fm = new THREE.MeshStandardMaterial({ color: 0x8a6a44, roughness: .6 }); [[0, bh / 2 + .02, bw + .08, .04], [0, -bh / 2 - .02, bw + .08, .04], [bw / 2 + .02, 0, .04, bh], [-bw / 2 - .02, 0, .04, bh]].forEach(([x, y, w, h]) => { const f2 = new THREE.Mesh(new THREE.BoxGeometry(w, h, .05), fm); f2.position.set(x, y, .025); sg.add(f2); });
          scene.add(sg); wallDeco(sg); }
        add(b, x2 - 1.5, z1 + .9, y0, 1.5, '교무실 일정 칠판 읽기', p => { if (lifeFx.kit && !p.n++) { const [x, z] = b.toWorld(x2 - 1.5, z1 + .09); lifeFx.kit.burst('chalk', x, y0 + 1.02, z, { n: .8, box: [.6, .01, .02] }); } sfx.paper(); showNote({ title: '교무실 일정 칠판', text: '<b>10월 행사 일정</b><br>12(일) 방송부 30주년 기념방송 리허설 · 대강당 19:00~21:00<br>14(화) 전국연합 학력평가<br>15(수)~17(금) 제41회 서린제 (무기한 연기)<br><br>칠판 구석에 빨간 분필로 덧쓴 줄이 있다. “13(월) 09:00 이사장님 방문.”' }); return ''; }, 1.5);
        add(b, lx, lz - .7, y0, 1.45, '수업 종 울리기 (차임 스위치)', p => { if (p.cd && performance.now() - p.cd < 8000) return '스위치가 아직 뜨겁다. 조금 있다가.'; p.cd = performance.now(); sfx.classBell();
          return p.n++ ? '빈 학교에 종소리가 퍼진다.' : '빈 복도마다 종이 울린다. 스위치함 아래에 “10.13 07:40 긴급 조회”라고 적은 종이가 붙어 있다.'; }, 1.2);
      }
    }
    // 교실 분리수거함 (mainBuilding classBins 가 남긴 자리)
    for (const q of b.props.filter(p => p.kind === 'binLook')) add(b, q.x, q.z, q.y - .8, .8, '분리수거함 들여다보기', p => { sfx.clank(.4); return pk(['구겨진 조회 원고. “학생은 귀가하던 중”에 빨간 줄이 두 번 그어져 있다.', '찢어진 신문 조각. “서린고 3학년 학생 연락 두절”까지만 남아 있다.', '빈 우유팩과 매점 빵 봉지뿐이다.', '종이류 칸에 가정통신문 한 묶음. “별도 안내가 있을 때까지 휴교합니다.”']); }, 1.3);
    // 방송실 조정실: 콘솔 왼쪽에 놓인 은색 카세트 데크(「학교종」 반주 테이프) · 콘솔 위 큐시트 — 자리는 설계(bcastPlan.js)
    const bc = rooms.find(r => r.type === 'bcast');
    if (bc) { const y0 = bc.floor * FH, [dx, dz] = BC_SPOT.deck, [cx, cz] = BC_SPOT.cue; add(b, bc.x1 + dx, dz, y0, .95, '카세트 데크 재생', p => { if (p.playing) return '테이프가 돌아가고 있다.'; p.playing = true; sfx.tape(); playTape(() => { p.playing = false; });
      return p.n++ ? '늘어진 반주가 다시 흐른다.' : '데크에 꽂혀 있던 테이프가 돈다. 늘어진 「학교종」 반주. 라벨에 “기념방송 리허설 08.10.12”라고 적혀 있다.'; }, .85);
      add(b, bc.x1 + cx, cz, y0, .95, '방송 큐시트 읽기', () => { sfx.paper(); showNote({ title: '방송 큐시트 — 30주년 기념방송 리허설', text: '19:00 시그널<br>19:05 교장 인사말(녹음)<br>19:10 교가<br>19:20 방송부 30년 사진<br>20:50 마무리 원고 — 윤하늘<br>21:00 종료<br><br>마지막 줄만 펜 색이 다르다. “마무리 원고 바뀜. 교무부 확인 안 받음.”' }); return ''; }, .85); }
    // 새 건물 실사 모델: 정수기 · 자판기 · 소파
    for (const m of b.models || []) { if (m.set) continue;   // v564 배치표 방은 제 상호작용(roomSet.js)이 있다
      const y0 = Math.floor(((m.y || 0) + .2) / FH) * FH;
      if (/sf_vending/.test(m.name)) { const key = 'vend' + Math.round(m.x) + '_' + Math.round(m.z) + '_' + Math.round(y0); add(b, m.x - .9, m.z, y0, 1.2, '자판기 살펴보기', p => { sfx.clank(.3); if (FL && giveItem && !(FL.plus ||= {})[key]) { FL.plus[key] = 1; giveItem('candy', 1); return '반환구에 사탕이 한 알 들어 있다. 누가 넣어 두고 잊은 모양이다.'; } return pk(['전원이 꺼진 자판기. 안쪽 칸에 캔이 몇 개 남아 있다.', '버튼마다 “품절” 딱지가 붙어 있다. 급하게 붙였는지 하나는 거꾸로다.', '반환구를 더듬었지만 먼지뿐이다.']); }, 1.4); }
      if (/sf_sofa/.test(m.name)) add(b, m.x, m.z, y0, .7, '소파에 앉아 잠깐 쉬기', p => { if (p.cd && performance.now() - p.cd < 15000) return '방금 쉬었다. 그만 일어나자.'; p.cd = performance.now(); sfx.slide(); P.stamina = 100; P.tired = false; P.fear = Math.max(0, (P.fear || 0) - .1); return p.n++ ? '쿠션에 기대 숨을 골랐다.' : '가죽 소파에 앉았다. 누가 누워 있었는지 쿠션 한쪽이 눌려 있다.'; }, 1.4);
      if (/sf_water_cooler/.test(m.name)) add(b, m.x, m.z, y0, 1.0, '정수기에서 물 마시기', p => { sfx.sip ? sfx.sip() : sfx.drip(); P.stamina = 100; P.tired = false; P.fear = Math.max(0, (P.fear || 0) - .06); return p.n++ ? '종이컵에 미지근한 물이 반쯤 찬다.' : '종이컵을 뽑아 물을 받았다. 옆 휴지통에 같은 컵이 여러 개 버려져 있다.'; }, 1.4);
    }
  }
  // 카세트 테이프 반주 (Web Audio — 늘어진 사각파 + 와우 · 히스). 「학교종」 첫 두 소절
  function playTape(done) {
    let ac; try { ac = playTape.ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { done(); return; }
    const notes = [67, 67, 69, 69, 67, 67, 64, 0, 67, 67, 64, 64, 62, 0, 0, 0, 67, 67, 69, 69, 67, 67, 64, 0, 67, 64, 62, 64, 60], dt = .42, t0 = ac.currentTime + .35, out = ac.createGain(); out.gain.value = .07;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800; out.connect(lp); lp.connect(ac.destination);
    const wow = ac.createOscillator(), wg = ac.createGain(); wow.frequency.value = .7; wg.gain.value = 6; wow.connect(wg); wow.start(t0); wow.stop(t0 + notes.length * dt + .5);
    notes.forEach((m, i) => { if (!m) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = 440 * Math.pow(2, (m - 69) / 12) * .985; wg.connect(o.detune); const t = t0 + i * dt;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + .02); g.gain.exponentialRampToValueAtTime(.01, t + dt * .95); o.connect(g); g.connect(out); o.start(t); o.stop(t + dt); });
    const len = notes.length * dt + .4, nb = ac.createBuffer(1, Math.ceil(ac.sampleRate * len), ac.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * .05;
    const ns = ac.createBufferSource(); ns.buffer = nb; ns.connect(out); ns.start(t0 - .3);
    setTimeout(() => { try { sfx.tape(); } catch (e) {} done(); }, (len + .4) * 1000);
  }
  return n;
}
