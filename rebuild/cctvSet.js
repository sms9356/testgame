// 새 CCTV 세트 (한 종류로 통일): 새 본관 · 별관 복도 양 끝 · 계단실 앞 · 현관 · 구름다리 천장 돔 + 정문 · 주차장 기둥형 불릿
//   rebuildGame.js 의 R.cctvFeeds 가 부른다. 반환: { feeds: [{ id, label, floor, outdoor, position, target }], leds, setPower(on) }
//   GATE_Z: 정문 담장 선 (world.js GATE_Z)
export function buildCctvSet({ THREE, group, MAIN, ANX, BRX, BRZ1, BRZ2, FHB, CAMPUS_GATE_Z = 70 }) {
  const out = [], V = (b, lx, y, lz) => { const [x, z] = b.toWorld(lx, lz); return [x, y, z]; };
  // 한 종류로 통일한 새 CCTV 세트 (옛 본관 · 별관 · 운동장의 예전 카메라는 game.js 가 모두 걷어낸다):
  //   천장 돔(복도 양 끝 · 계단실 앞 · 현관 · 구름다리) + 기둥형 불릿(정문 · 주차장 — 땅에서 올라온 기둥에 달아 떠 있지 않다)
  //   카메라마다 상태 LED: 전원이 있으면 초록(녹화), 정전 · 꺼짐이면 꺼진다 — R.setCctvPower(on)
  const domeM = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: .15, metalness: .4 }), baseM = new THREE.MeshStandardMaterial({ color: 0xe8e6e0, roughness: .6 });
  const ledOn = new THREE.MeshBasicMaterial({ color: 0x3dff6a }), ledOff = new THREE.MeshBasicMaterial({ color: 0x1a1d1a }), leds = [];
  const led = (parent, x, y, z) => { const l = new THREE.Mesh(new THREE.SphereGeometry(.008, 6, 4), ledOn); l.position.set(x, y, z); l.name = 'CCTV_LED'; parent.add(l); leds.push(l); };
  const dome = ([x, y, z]) => { const g = new THREE.Group(); g.name = 'CCTV_DOME'; g.userData.cctv = true; g.position.set(x, y + .2, z);   // 천장 부착형 돔 (Ø140): 받침 윗면이 천장면에 닿는다
    const bm = new THREE.Mesh(new THREE.CylinderGeometry(.08, .085, .04, 20), baseM); g.add(bm); const dm = new THREE.Mesh(new THREE.SphereGeometry(.065, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), domeM); dm.position.y = -.02; g.add(dm);
    led(g, .07, -.02, 0); group.add(g); return g; };
  const poleM = new THREE.MeshStandardMaterial({ color: 0x8a8f94, roughness: .5, metalness: .6 });
  const pole = (x, z, h, tgt) => {   // 기둥형 불릿: 바닥(0)에서 h 까지 기둥 + 위에 카메라 몸체(목표를 향함)
    const g = new THREE.Group(); g.name = 'CCTV_POLE'; g.userData.cctv = true; g.position.set(x, 0, z);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, h, 10), poleM); p.position.y = h / 2; g.add(p);
    const head = new THREE.Group(); head.position.y = h + .02; head.rotation.y = Math.atan2(tgt[0] - x, tgt[2] - z); g.add(head);
    const body = new THREE.Mesh(new THREE.BoxGeometry(.12, .11, .3), baseM); body.position.set(0, .06, .1); head.add(body);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(.14, .015, .34), baseM); hood.position.set(0, .12, .11); head.add(hood);
    led(head, .05, .03, .26); group.add(g); return [x, h + .08, z]; };
  const add = (id, label, pos, tgt, o = {}) => { if (!o.mounted) dome(pos); out.push({ id, label, floor: 0, outdoor: !!o.outdoor, position: o.mounted ? pos : [pos[0], pos[1] - .1, pos[2]], target: tgt }); };
  for (const b of [MAIN, ANX]) { const L = b.layout.L, zN = b.layout.zN, FH = b.spec.FH, CEIL = b.spec.CEIL || 2.7, zc = zN / 2, nm = b === MAIN ? '본관' : '별관';
    for (let f = 0; f < b.spec.floors; f++) { const y = f * FH + CEIL - .22;
      for (const sd of [-1, 1]) { const p = V(b, sd * (L / 2 - 1), y, zN + .4); add(`rb_${b.name}_${f}_${sd}`, `${b.name} ${f + 1}F · 복도 ${p[0] < b.toWorld(0, 0)[0] ? '서쪽' : '동쪽'} 끝`, p, V(b, -sd * (L / 2 - 8), f * FH + .9, zc)); }
      b.layout.rooms.filter(r => r.kind === 'stair' || r.kind === 'cstair').forEach((r, i) => { const cx = (r.x1 + r.x2) / 2, p = V(b, cx + (cx < 0 ? 1.2 : -1.2), y, zN + .4);   // 계단실 문 앞 복도 천장 → 계단 입구를 본다
        add(`rb_${b.name}_st${i}_${f}`, `${nm} ${f + 1}F · 계단실 ${cx < 0 ? '서쪽' : cx > 0 ? '동쪽' : '중앙'}`, p, V(b, cx, f * FH + .9, zN / 2)); }); } }
  for (const b of [MAIN, ANX]) { const core = b.layout.rooms.find(r => r.kind === 'core'); if (core) add(b === MAIN ? 'rb_entrance' : 'rb_anx_entrance', b === MAIN ? '본관 1F · 중앙 현관' : '별관 1F · 현관', V(b, core.x2 - .4, (b.spec.CEIL || 2.7) - .22, b.layout.zS - .6), V(b, core.x1 + .5, .9, b.layout.zN / 2)); }
  add('rb_bridge', '2F · 본관 ↔ 별관 구름다리', [BRX + 1.4, FHB + 2.55, BRZ2 - .6], [BRX, FHB + .9, BRZ1 + 1]);
  // 바깥: 정문 (안쪽 양옆 기둥 · 정문 쪽을 본다) · 교직원 주차장 (동쪽 끝 기둥 · 주차줄 전체)
  // 동쪽 기둥: x 6.2 는 경비실 안(책상 옆)을 뚫고 서 있었다 → 경비실 서쪽 벽 바깥 모퉁이
  for (const sd of [-1, 1]) add(`rb_gate_${sd < 0 ? 'w' : 'e'}`, `정문 · ${sd < 0 ? '서쪽' : '동쪽'}`, pole(sd < 0 ? -6.2 : 4.4, CAMPUS_GATE_Z - 2.3, 3.2, [0, 1.2, CAMPUS_GATE_Z]), [-sd * 1.5, 1.2, CAMPUS_GATE_Z + 1], { outdoor: true, mounted: true });
  add('rb_parking', '교직원 주차장', pole(46.2, 66.8, 3.4, [31, 1, 64]), [29, .8, 64.2], { outdoor: true, mounted: true });
  let powered = true;
  return { feeds: out, leds, setPower(on) { on = !!on; if (on === powered) return false; powered = on; for (const l of leds) l.material = on ? ledOn : ledOff; return true; }, get powered() { return powered; } };
}
