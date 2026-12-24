// 본관 지하 계단실 시공 · 움직임 · 상호작용 (v560) — 설계 b1Stair.js → CAD(tools/cad/b1stair_cad.py) → 블렌더 본체(SM_FAC_B1ST.glb) 를 본관(REBUILD 묶음) 안에 세운다
//   · 1층 바닥(y 0)에서 지하 1층 바닥(−3.6m)까지 진짜로 이어진 계단이다. 보행면 · 충돌은 rebuild/mainBuilding.js 가 같은 설계에서 읽는다
//   · 재질은 본관 것을 그대로 물려 쓴다(그늘만 덧곱함) → 위층 계단과 같은 벽 · 바닥. 지하 1층(4번 층)과는 전실 방화문에서 이어진다 (문짝은 양쪽에 한 벌씩, 여닫는 건 game.js passFireDoor)
//   · 등 둘은 비상 회로: 방 스위치 · 차단기와 상관없이 희미하게 켜져 있고, 정전이면 축전지로 더 어둡게 버틴다
import * as THREE from './vendor/three.module.js';
import { GLTFLoader } from './vendor/addons/loaders/GLTFLoader.js';
import * as ST from './b1Stair.js?v=561';
import { STAIN_UV, STAIR_DOOR } from './b1Plan.js?v=561';
import { signAtlas } from './dormBuild.js?v=561';
import { cloneModel, placeModels } from './rebuild/models.js?v=561';
import { makeLife, ease } from './lifeKit.js?v=561';
const { S, DOOR, GATE, GATE_COL, LAMPS, KIT, SIGNS, LEVEL, STAINS, META, OFF } = ST, PI = Math.PI, HP = PI / 2, FA = 'fac/SM_FAC_', LEAF_OPEN = 1.32;

// 본체 재질: 본관 재질을 베껴 구운 그늘(AO)을 곱한다. 본관에 없는 것만 여기서 만든다 [색, 거칠기, 금속]
const AOK = new Set(['wall', 'wain', 'terr', 'conc', 'skirt']);
const OWN = { trim: [0x2f4a3c, .55, .08], soil: [0x1b1c1e, .66, .45], cond: [0xa2a6a4, .45, .6], FRAME: [0x3d464b, .5, .5], BLACK: [0x000000, 1, 0], GRANITE: [0x8f8a82, .5, 0], white: [0xe4e3dc, .5, .1] };
function materials(M) {   // 부르는 즉시 만든다: 나중에 질감 보강 코드가 본관 재질을 고쳐도 표시(userData)만 옮겨 오는 일이 없게
  const ao = new THREE.TextureLoader().load(`assets/tex/${META.ao}.webp`); ao.flipY = false; ao.channel = 1; ao.anisotropy = 4; const out = {};
  for (const n of ['wall', 'wain', 'terr', 'conc', 'skirt', 'nonslip', 'deskLeg', ...Object.keys(OWN)]) { const o = OWN[n], m = out[n] = o ? new THREE.MeshStandardMaterial({ color: o[0], roughness: o[1], metalness: o[2] }) : (M[n] || M.wall).clone(); if (AOK.has(n)) { m.aoMap = ao; m.aoMapIntensity = 1.15; } }
  return out;
}

// 얼룩: 벽 · 천장 · 바닥 네모 조각 (면에서 4mm) — [가운데, 가로 방향, 세로 방향, 면 방향]
const FACE = { N: u => [[u[0], u[1], S.zN], [1, 0, 0], [0, 1, 0], [0, 0, 1]], S: u => [[u[0], u[1], S.zS], [-1, 0, 0], [0, 1, 0], [0, 0, -1]], W: u => [[S.x1, u[1], u[0]], [0, 0, -1], [0, 1, 0], [1, 0, 0]], E: u => [[S.x2, u[1], u[0]], [0, 0, 1], [0, 1, 0], [-1, 0, 0]],
  PE: u => [[S.p2 + .004, u[1], u[0]], [0, 0, -1], [0, 1, 0], [1, 0, 0]], PW: u => [[S.p1 - .004, u[1], u[0]], [0, 0, 1], [0, 1, 0], [-1, 0, 0]], store: u => [[u[0], u[1], S.zA - .004], [-1, 0, 0], [0, 1, 0], [0, 0, -1]],
  C: (u, a) => [[a[0], -S.SLAB - .005, a[1]], [1, 0, 0], [0, 0, 1], [0, -1, 0]], F: (u, a) => [[a[0], u[1], a[1]], [1, 0, 0], [0, 0, -1], [0, 1, 0]] };
export const stainQuads = () => STAINS.map(([k, f, a, y, w, h, flip], i) => { const [c, u, v, n] = FACE[f]([a, y], a), e = .004 + (i % 3) * .0006, t = STAIN_UV[k].map(q => q / 1024); return { k, f, c: c.map((q, j) => q + n[j] * e), u, v, n, w, h, uv: flip ? [t[0] + t[2], t[1], -t[2], t[3]] : t }; });
function stainMesh() {
  const pos = [], nor = [], uv = [], idx = [];
  for (const q of stainQuads()) { const n = pos.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(...[0, 1, 2].map(i => q.c[i] + q.u[i] * a * q.w / 2 + q.v[i] * b * q.h / 2)); nor.push(...q.n); uv.push(q.uv[0] + q.uv[2] * (a + 1) / 2, q.uv[1] + q.uv[3] * (1 - (b + 1) / 2)); } idx.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, visible: false });
  new THREE.TextureLoader().load('assets/tex/b1_stain.webp', t => { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; m.map = t; m.visible = true; m.needsUpdate = true; });
  const o = new THREE.Mesh(g, m); o.name = 'b1st_stains'; o.renderOrder = 1; o.receiveShadow = true; return o;
}
function levelBoard() {   // 계단참 층 안내판: 위층 계단참 것과 같은 그림
  const c = document.createElement('canvas'); c.width = 512; c.height = 384; const g = c.getContext('2d'); g.fillStyle = '#f2f0e8'; g.fillRect(0, 0, 512, 384); g.strokeStyle = '#1f5a3a'; g.lineWidth = 14; g.strokeRect(7, 7, 498, 370);
  g.fillStyle = '#1f2a24'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 120px sans-serif'; g.fillText(LEVEL.up, 282, 112); g.font = 'bold 88px sans-serif'; g.fillText(LEVEL.dn, 292, 276, 360); g.fillStyle = '#1f5a3a'; g.font = 'bold 70px sans-serif'; g.fillText('▲', 70, 112); g.fillText('▼', 70, 276); g.fillRect(40, 190, 432, 6);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.0, .75), new THREE.MeshStandardMaterial({ map: t, roughness: .6 })); m.position.set(LEVEL.x, LEVEL.y, LEVEL.z); m.rotation.y = PI; m.name = 'b1st_level'; return m;
}

export function buildB1Stair({ group, MAIN, LITE = false, b1Root = null, flash = () => false }) {
  const g = new THREE.Group(); g.name = 'B1_STAIR'; Object.assign(g.userData, { rbKeep: true, noBatch: true, dynamic: true, facDone: true }); group.add(g);
  const B = { o: { id: 'b1st' }, g, wx: x => x, wz: z => z }, mat = materials(MAIN.mats), own = o => { o.userData.dynamic = true; o.userData.facDone = true; return o; };
  const ready = new Promise(res => new GLTFLoader().load(`assets/models/fac/${META.file}.glb`, q => { const L = []; q.scene.traverse(o => { if (o.isMesh) L.push(o); });
    for (const o of L) { const n = o.material.name.split(':')[1]; o.material.dispose(); const m = own(new THREE.Mesh(o.geometry, mat[n] || mat.wall)); m.name = 'b1st_' + n; m.receiveShadow = true; g.add(m); } res(L.length); }, undefined, e => { console.warn('[지하 계단실] 본체', e && e.message); res(0); }));
  const jobs = [ready, placeModels(g, KIT.filter(k => !LITE || k.c || k.t).map(k => ({ name: k.m, x: k.x, y: k.y, z: k.z, ry: k.ry, s: 1 })), { shadows: false })];
  const put = (name, parent) => cloneModel(name).then(o => parent.add(o)).catch(e => console.warn('[지하 계단실]', name, e && e.message));
  const pivot = (x, y, z, ry, parent = g) => { const p = own(new THREE.Group()); p.position.set(x, y, z); p.rotation.y = ry; parent.add(p); return p; };

  // ── 쇠창살 문 (1층 첫 단 앞): 고정 창살 · 여닫는 문짝 · 사슬 + 자물쇠 ──
  const frame = pivot(GATE.cx, 0, GATE.z, PI), leaf = pivot(GATE.hx, 0, GATE.z, PI), chain = pivot(GATE.lx, GATE.lockY, GATE.z, PI); leaf.name = 'b1gate_door'; chain.name = 'b1gate_chain';
  jobs.push(put(FA + 'GATF', frame), put(FA + 'GATL', leaf), put(FA + 'GATK', chain));
  const shut = GATE_COL.closed.map(c => ({ ...c, b1: 'gate' })), wide = GATE_COL.open.map(c => ({ ...c, b1: 'gate', off: true })); MAIN.col.push(...shut, ...wide);
  const gate = { t: 0, to: 0, get open() { return this.to > 0; },
    set(open, now = false) { this.to = open ? 1 : 0; for (const c of shut) c.off = !!open; for (const c of wide) c.off = !open; chain.position.set(open ? GATE.hangX : GATE.lx, open ? GATE.hangY : GATE.lockY, GATE.z); if (now) { this.t = this.to; leaf.rotation.y = PI + GATE.open * this.t; } } };

  // ── 방화문 문짝: 전실 쪽(이 묶음) · 지하 복도 쪽(4번 층 묶음) 한 벌씩. 둘 다 계단실 쪽으로 열린다 ──
  const pair = (parent, x, y, z) => { const half = DOOR.w / 2 - .065, out = [-1, 1].map(s => { const p = pivot(x + s * half, y + .012, z, 0, parent); p.scale.x = -s; p.name = 'b1fire_door'; jobs.push(put(DOOR.m, p)); return { p, s }; }); return { t: 0, to: 0, leaves: out, draw() { for (const { p, s } of out) p.rotation.y = s * LEAF_OPEN * this.t; } }; };
  const doors = { hall: pair(g, DOOR.x, S.BOT, DOOR.z) };
  if (b1Root) { const q = own(new THREE.Group()); q.name = 'B1_STAIR_DOOR'; Object.assign(q.userData, { rbKeep: true, noBatch: true }); b1Root.add(q); doors.corr = pair(q, STAIR_DOOR.x, 0, STAIR_DOOR.z);
    const k = own(new THREE.Mesh(new THREE.BoxGeometry(DOOR.w, DOOR.h, .9), new THREE.MeshBasicMaterial({ color: 0x050606, side: THREE.BackSide }))); k.position.set(STAIR_DOOR.x, DOOR.h / 2, STAIR_DOOR.z + .46); k.name = 'b1st_dark'; q.add(k); }   // 열린 문 뒤의 어둠: 앞이 트인 상자 (계단실은 다른 층 좌표에 있다)
  const swing = (side, open, now = false) => { const d = doors[side]; if (!d) return; d.to = open ? 1 : 0; if (now) { d.t = d.to; d.draw(); } };

  // ── 등: 계단참 철망등 · 전실 형광등 ──
  const lamps = LAMPS.map(q => { const cage = q.k === 'cage', M = own(new THREE.Mesh(cage ? new THREE.SphereGeometry(.076, 18, 9, 0, PI * 2, 0, HP) : new THREE.CylinderGeometry(.013, .013, q.len - .05, 12), new THREE.MeshStandardMaterial({ color: cage ? 0xd8cdb4 : 0xe8ece6, emissive: cage ? 0xffc27a : 0xeef4ea, emissiveIntensity: 0, roughness: .4 })));
    if (cage) { M.rotation.x = -HP; M.position.set(q.x, q.y + .11, q.z - .022); M.scale.y = 1.02; } else { M.rotation.z = HP; M.position.set(q.x, q.y - .066, q.z); } M.name = 'b1st_lamp_' + q.id; g.add(M);
    const p = new THREE.PointLight(cage ? 0xffc48a : 0xe4eee2, 0, cage ? 8 : 6.5, 1.6); p.position.set(q.lx, q.ly, q.lz); p.userData.on = true; g.add(p); return { q, M, p, full: cage ? 1.5 : 1.35, glow: cage ? 1.9 : 1.6, k: 1, on: true, T: 0 }; });
  // 빛 세기: 정전이면 축전지(.3). 전실 등은 1층 바닥 바로 밑이라 계단에 들어선 뒤에만 켠다 (벽을 뚫고 위층 복도 벽 밑동을 비추지 않게) — 1층에서는 전실이 보이지 않는다
  let T = 0;
  function light(dt, P, pk) {
    T += dt; const inW = P.floor === 0 && ST.inWell(P.x, P.z), sh = P.sh || 0, base = pk == null ? 1 : pk > 0 ? Math.max(.7, Math.min(1.1, pk)) : .3;
    for (const l of lamps) { let v = l.on ? base : 0;
      if (l.q.id === 'hall') { v *= inW ? Math.min(1, Math.max(0, (-sh - .5) / .7)) : 0; if (!flash()) { if ((l.T -= dt) < 0) { l.T = l.k < 1 ? 3 + Math.random() * 9 : .06 + Math.random() * .16; l.k = l.k < 1 ? 1 : .35 + Math.random() * .4; } v *= l.k; } }   // 낡은 안정기: 몇 초에 한 번 짧게 꺼질 듯
      else v *= .96 + .04 * Math.sin(T * 7.3);
      l.p.intensity = l.full * v; l.p.userData.bias = sh < -.05 ? 0 : 2.5; l.M.material.emissiveIntensity = l.glow * v; l.v = v; }
  }
  if (!LITE) g.add(own(stainMesh())); g.add(own(levelBoard()));
  signAtlas(B, SIGNS.map(([t, s, w, h, x, y, z, ry, bg, fg]) => ({ t, s, w, h, x, y, z, ry, bg, fg })), 1000);
  const API = { group: g, gate, swing, doors, lamps, ready: Promise.all(jobs), colliders: { shut, wide },
    tick(dt, P, pk) { const d = Math.min(.1, dt || 0); if (gate.t !== gate.to) { gate.t = ease(gate.t, gate.to, d, 3.2); leaf.rotation.y = PI + GATE.open * gate.t; } for (const k in doors) { const q = doors[k]; if (q.t !== q.to) { q.t = ease(q.t, q.to, d, q.to ? 5 : 8); q.draw(); } } light(d, P, pk); } };
  gate.set(false, true); API.tick(0, { floor: 0, x: 0, z: 0, sh: 0 }, 1); return API;
}

// ── 상호작용 (글은 네 나라 말) ── 단서 · 퍼즐 · 세이브는 건드리지 않는다
const TXT = { sw: ['전실 형광등 끄기', 'Turn off the lobby light', '前室の蛍光灯を消す', '关掉前室日光灯'], swC: ['전실 형광등 켜기', 'Turn on the lobby light', '前室の蛍光灯をつける', '打开前室日光灯'], store: ['계단 밑 창고 문 당겨 보기', 'Try the door under the stairs', '階段下の倉庫の扉を引いてみる', '拉一拉楼梯下储藏室的门'], mops: ['걸레 통 살펴보기', 'Look at the mop bucket', 'モップのバケツを見る', '查看拖把桶'], cab: ['비품 캐비닛 살펴보기', 'Look in the supply cabinet', '備品キャビネットを見る', '查看备品柜'], drain: ['바닥 배수구 들여다보기', 'Look into the floor drain', '床の排水口をのぞく', '看看地面排水口'], board: ['층 안내판 보기', 'Read the floor sign', '階の案内板を見る', '看楼层指示牌'] };
const MSG = { store: [['문이 잠겨 있다. 문틈으로 왁스와 젖은 걸레 냄새가 난다.', 'Locked. A smell of floor wax and wet mops comes through the gap.', '鍵がかかっている。すき間からワックスと濡れたモップの匂いがする。', '锁着。门缝里透出地板蜡和湿拖把的味道。'], ['손잡이를 흔들자 안에서 빗자루 하나가 넘어지는 소리가 났다.', 'You rattle the handle and hear a broom fall over inside.', '取っ手を揺らすと、中でほうきが一本倒れる音がした。', '晃了晃把手，里面传来一把扫帚倒下的声音。'], ['경첩에 녹이 앉았다. 한참 열지 않은 문이다.', 'The hinges are rusted. Nobody has opened this door in a long while.', '蝶番がさびている。長いあいだ開けていない扉だ。', '合页生了锈，这扇门很久没人开过了。']],
  mops: [['파란 양동이에 마대 걸레 둘. 바닥에 고인 물은 다 말랐다.', 'Two string mops in a blue bucket. The water at the bottom has dried up.', '青いバケツにモップが二本。底の水はもう乾いている。', '蓝色水桶里插着两把拖把，桶底的水已经干了。'], ['걸레 자루에 「지하 복도」라고 적힌 종이테이프가 감겨 있다.', 'Paper tape on the handle reads "Basement corridor".', '柄に「地下廊下」と書いた紙テープが巻いてある。', '拖把杆上缠着写有“地下走廊”的纸胶带。']],
  cab: [['형광등 두 개, 퓨즈 한 통, 손때 묻은 목장갑. 맨 아래 칸에는 바닥 왁스 통이 있다.', 'Two fluorescent tubes, a box of fuses, worn work gloves. A can of floor wax sits on the bottom shelf.', '蛍光灯が二本、ヒューズが一箱、使い込んだ軍手。一番下の段には床用ワックスの缶がある。', '两根日光灯管、一盒保险丝、磨旧的线手套，最下层放着一罐地板蜡。'], ['문 안쪽에 청소 당번표가 붙어 있다. 마지막 확인 도장은 10월 10일이다.', 'A cleaning rota is taped inside the door. The last stamp is dated October 10.', '扉の内側に掃除当番表が貼ってある。最後の確認印は10月10日だ。', '柜门内侧贴着值日表，最后一个确认章是10月10日。']],
  drain: [['쇠 덮개 아래로 물 흐르는 소리가 난다. 펌프실 쪽이다.', 'Water runs somewhere below the iron cover, toward the pump room.', '鉄のふたの下で水の流れる音がする。ポンプ室の方だ。', '铁盖下面传来流水声，是水泵房那边。'], ['차가운 바람이 올라온다. 오래된 물비린내가 섞여 있다.', 'Cold air rises, carrying the smell of old water.', '冷たい風が上がってくる。古い水の匂いが混じっている。', '一股冷风升上来，夹着陈水的腥味。']],
  board: [['위로는 1층, 아래로는 지하 1층. 화살표 옆 페인트가 벗겨져 있다.', 'First floor above, basement below. The paint by the arrows is peeling.', '上は1階、下は地下1階。矢印の横のペンキがはがれている。', '往上是1楼，往下是地下1层。箭头旁边的油漆剥落了。']],
  swOn: ['안정기가 웅 하고 울더니 관 끝부터 불이 들어왔다.', 'The ballast hums and the tube lights up from its ends.', '安定器がうなり、管の端から明かりがついた。', '镇流器嗡地一响，灯管从两端亮了起来。'], swOff: ['전실이 어두워졌다. 계단참 등만 남았다.', 'The lobby goes dark. Only the landing lamp is left.', '前室が暗くなった。踊り場の明かりだけが残った。', '前室暗了下来，只剩楼梯平台的灯。'] };
// 자리 [종류, x, z, 바닥 높이, 높이, 반경]
export const SPOTS = [['sw', 4.98, S.zN + .42, S.BOT, 1.2, .8], ['store', 5.36, S.zA - .52, S.BOT, 1.0, .8], ['mops', 6.44, S.zA - .62, S.BOT, .5, .7], ['cab', S.x2 - .72, -.46, S.BOT, 1.2, .8], ['drain', 3.0, -.55, S.BOT, .1, .8], ['board', LEVEL.x, S.zS - .50, S.LAND, 1.35, .9]];
export function installB1StairLife({ scene, world, sfx = {}, lang = () => 'ko', S: ctl, raf }) {
  const K = makeLife({ THREE, scene, world, sfx, lang, raf }), { t4, snd, add } = K, b = { toWorld: (x, z) => [x, z], fl: 0 }, hall = ctl.lamps.find(l => l.q.id === 'hall'), cyc = k => { let i = 0; return () => t4(MSG[k][i++ % MSG[k].length]); }, later = (f, ms) => setTimeout(f, ms)?.unref?.();
  const say = { store: 'lockerRattle', mops: 'chairScrape', cab: 'locker', drain: 'drip', board: 'click' };
  for (const [kind, x, z, y0, h, r] of SPOTS) { const s = { label: () => kind === 'sw' ? (hall.on ? TXT.sw : TXT.swC) : TXT[kind] }, tell = kind === 'sw' ? null : cyc(kind);
    add(b, { lx: x, lz: z, y0, h, r, kind: 'b1st_' + kind }, s, kind === 'sw' ? () => { snd('click'); hall.on = !hall.on; if (hall.on) { hall.k = .4; hall.T = .5; later(() => snd('tubeBuzz', .6), 120); } return t4(hall.on ? MSG.swOn : MSG.swOff); } : () => { snd(say[kind]); return tell(); }); }
  return SPOTS.length;
}
export const doorStand = side => side === 'hall' ? { floor: 0, x: DOOR.x, z: ST.PASS.hall.z, yaw: ST.PASS.hall.yaw, sh: S.BOT } : { floor: 4, x: DOOR.x - OFF.x, z: ST.PASS.corr.z, yaw: ST.PASS.corr.yaw };   // 방화문을 지난 뒤 서는 자리
