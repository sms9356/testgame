// 효과를 놓는 자리 (v570): 문 먼지 · 물 새는 곳 · 증기 · 합선. 입자 자체는 fxKit.js, 소리 · 이야기는 game.js 가 그대로 가진다 (새 소리 · 새 조명 0)
//   키트가 꺼져 있으면(낮음 · ?nofxkit) 모든 함수가 false 를 돌려주고 아무것도 하지 않는다 → 부르는 쪽이 예전 입자를 쓴다
export function createFxScenes({ fx, P, y0, rng = Math.random, outside = () => false }) {
  const kit = () => fx.kit && fx.kit.on() ? fx.kit : null, feet = () => y0(P.floor) + (P.sh || 0) + (P.jy || 0);   // 재건축 건물은 모두 0층이고 위층은 P.sh 로 오른다
  const S = { on: () => !!kit(), kit };

  /* 문: 움직이기 시작할 때 윗틀에서, 닫히면 문턱에서. 같은 문은 두 번째부터 거의 안 난다. d = 기억을 적어 둘 문, v = 열린 정도 0..1, G() = { x, z, F 바닥 높이, ax [문틀 방향], w 폭 } (가까울 때만 부른다) */
  //   먼지는 벽 두께 속이 아니라 보는 사람 쪽 벽면에서 떨어진다
  const move = (d, v, target, G, heavy = false, slam = false) => {
    const was = d._fxO; d._fxO = v; if (was == null || v === was || Math.abs(v - was) > .5) return 0; const K = kit(); if (slam && target < .5) d._fxS = true;   // 불러오기로 한 번에 바뀐 문은 조용히
    const opening = was <= .03 && v > .03 && target > .5, shut = v <= 0 && was > 0; if (!K || !opening && !shut) return 0; const g = G(); if (Math.hypot(g.x - P.x, g.z - P.z) > 11 || Math.abs(g.F - feet()) > 1.9) return 0;
    const { x, z, F, ax } = g, w = Math.min(1.7, Math.max(.75, g.w)) * .45, side = Math.sign((x - P.x) * -ax[1] + (z - P.z) * ax[0]) || 1, away = [-ax[1] * side, 0, ax[0] * side], c = Math.abs(ax[0]), s = Math.abs(ax[1]), box = (h, t) => [w * c + t * s, h, w * s + t * c], top = F + (g.h || (heavy ? 2.1 : 2.05));
    if (opening) { const first = !d._fxN; d._fxN = (d._fxN || 0) + 1; K.burst('doorDust', x - away[0] * .12, top, z - away[2] * .12, { n: first ? heavy ? 1.6 : 1 : .35, a: first ? 1 : .6, box: box(.015, .03), floorY: F }); if (heavy) K.burst('slamDust', x, F + .03, z, { n: first ? .75 : .4, a: .8, box: box(.01, .05), dir: away });
      if (P.sprinting && !d._fxP && Math.hypot(g.x - P.x, g.z - P.z) < 2.6) { d._fxP = true; const out = [1.4, -1.4].some(k => outside(x + away[0] * k, z + away[2] * k, F)); if (out) K.burst('leaf', x + away[0] * .35, F + .02, z + away[2] * .35, { dir: away, box: box(0, .15), floorY: F }); else if (P.floor !== 4 && rng() < .5) K.burst('paper', x + away[0] * .4, F + .02, z + away[2] * .4, { dir: away, box: box(0, .1), floorY: F }); }   // 뛰어들며 벌컥 열 때만: 바깥문은 낙엽, 방은 종이 한두 장
      return 1; }
    const hard = !!d._fxS; d._fxS = false; if (!hard && !heavy && d._fxC) return 0; d._fxC = true;   // 살살 닫은 가벼운 문은 처음 한 번만
    K.burst('slamDust', x - away[0] * .12, F + .03, z - away[2] * .12, { n: hard ? 1.25 : heavy ? .9 : .5, a: hard ? 1 : .75, k: hard ? 1.2 : .7, box: box(.01, .03), dir: away.map(q => -q) }); if (hard || heavy) K.burst('doorDust', x - away[0] * .12, top, z - away[2] * .12, { n: hard ? .9 : .5, box: box(.015, .03), floorY: F }); return 2;
  };
  // 세 갈래 문: 층별 문(world.doorList) · 재건축 본관 별관(rebuild/mainBuilding.js) · 시설 건물(world.facDoors)
  S.door = d => d.open === d._fxO ? 0 : move(d, d.open, d.target, () => { const r = d.rect, a = r.x2 - r.x1 >= r.z2 - r.z1; return { x: (r.x1 + r.x2) / 2, z: (r.z1 + r.z2) / 2, F: d.floor === P.floor ? y0(d.floor) : 1e9, ax: a ? [1, 0] : [0, 1], w: a ? r.x2 - r.x1 : r.z2 - r.z1 }; }, !!d.b1, !!d.slam);
  S.bldDoors = (b, F = 0) => { if (P.floor !== 0 || !b || !b.doors) return 0; let n = 0; for (const d of b.doors) if (d.t01 !== d._fxO && move(d, d.t01, d.target, () => { const cx = (d.cx1 + d.cx2) / 2, cz = (d.cz1 + d.cz2) / 2, [x, z] = b.toWorld(cx, cz), [p, q] = b.toWorld(cx + (d.axisZ ? 0 : 1), cz + (d.axisZ ? 1 : 0)); return { x, z, F: F + d.py, ax: [p - x, q - z], w: d.w, h: d.h }; }, d.mat === 'steelG')) n++; return n; };
  //   시설 문의 충돌 상자는 문짝을 따라 돈다 → 문틀 자리는 잠깐 닫아 보고 읽는다 (냉동실 문 · 저장에서 열린 채 온 문은 처음부터 열려 있다)
  const shutRect = ({ col: c }) => [(c.x1 + c.x2) / 2, (c.z1 + c.z2) / 2, c.x2 - c.x1, c.z2 - c.z1], doorway = D => { const t = D.t; D.t = 0; D.sync(); const r = shutRect(D); D.t = t; D.sync(); return r; };
  S.facDoor = D => D.t === D._fxO ? 0 : (D._fx0 ||= doorway(D), move(D, D.t, D.target, () => { const [x, z, a, b] = D._fx0, e = D.pivot && D.pivot.matrixWorld.elements; return { x, z, F: P.floor !== 0 ? 1e9 : e ? e[13] : 0, ax: a >= b ? [1, 0] : [0, 1], w: Math.max(a, b) }; }));
  // 방화문 · 정문 · 지하 철문: 길게 끌리는 바닥 먼지. half = [x, z] 반폭
  S.heavy = (f, x, z, half, o = {}) => { const K = kit(); if (!K || P.floor !== f || Math.hypot(P.x - x, P.z - z) > (o.r || 16)) return false; const F = o.F ?? y0(f); K.burst('slamDust', x, F + .03, z, { n: 1.8, scale: 1.25, box: [half[0], .015, half[1]], dir: o.dir }); if (o.top) K.burst('doorDust', x, F + o.top, z, { n: 1.3, box: [half[0], .015, half[1]], floorY: F }); return true; };

  // 사물함 · 청소함: 처음 열 때 위 칸에서 조금
  S.locker = (x, y, z, first) => { const K = kit(); if (!K) return false; K.burst('doorDust', x, y, z, { n: first ? .5 : .2, a: .8, scale: .8, box: [.13, .02, .13], floorY: y - 1.7 }); return true; };
  // 본 게임의 사물함: d = 처음인지 적어 둘 것, s = 철제 문짝 자리(없으면 조사 지점 = 문 앞). 먼지는 사람 쪽 문짝 앞에서
  S.lockerAt = (d, s) => { const q = s || d, dx = P.x - q.x, dz = P.z - q.z, l = Math.hypot(dx, dz) || 1, k = s ? Math.min(.3, l * .5) : 0, first = !d._fxN; d._fxN = 1; return S.locker(q.x + dx / l * k, feet() + 1.74, q.z + dz / l * k, first); };

  /* 합선 · 차단기: 자리를 알 때 fault, 사람이 만진 판이면 panel (조사 지점은 벽 앞에 떠 있으므로 사람 → 지점 쪽으로 조금 더) */
  S.fault = (x, y, z, o = {}) => { const K = kit(); if (!K || ![x, y, z].every(Number.isFinite)) return false; const F = feet(); K.fault(x, y, z, { floorY: y > F ? F : undefined, ...o }); return true; };
  S.panel = (p, o = {}) => { const d = Math.hypot(p.x - P.x, p.z - P.z), c = d > .25 ? [(p.x - P.x) / d, (p.z - P.z) / d] : [-Math.sin(P.yaw), -Math.cos(P.yaw)], k = d > .25 ? .3 : .75 - d; return S.fault(p.x + c[0] * k, feet() + (o.h ?? 1.35), p.z + c[1] * k, { dir: [-c[0], 0, -c[1]], ...o }); };

  S.near = (f, x, z, F, r = 12) => P.floor === f && Math.hypot(P.x - x, P.z - z) < r && Math.abs(F - feet()) < 1.9;
  // 냉동실 문: 찬 공기가 바닥으로 흘러나온다
  S.cold = (x, z, F, sec = 5) => { const K = kit(); if (!K) return false; K.stream('floorMist', { x, y: F + .14, z, rate: 9, sec, a: .9, k: t => Math.min(1, (sec - t) / 2) }); return true; };

  /* 연결 통로 증기: 고압 심 + 구름 + 바닥 안개 (밸브가 도는 동안). F = 통로 바닥 높이 · s = 밸브가 붙은 벽에서 방 안쪽(x) */
  let steam = null;
  S.steam = (x, z, F = 0, s = 1) => { const K = kit(); if (!K) { S.steamOff(); return false; } if (!steam || steam[0].dead) steam = [K.stream('steamJet', { x, y: F + 2.5, z, dir: [.97 * s, -.20, .03], rate: 42 }), K.stream('steam', { x: x + 1.05 * s, y: F + 2.25, z, dir: [.9 * s, -.05, .1], rate: 14, scale: 1.25 }), K.stream('floorMist', { x: x + 1.3 * s, y: F + .24, z, rate: 4 })]; return true; };
  S.steamOff = () => { if (steam) steam.forEach(e => e.stop()); steam = null; };
  // 관 · 보일러 이음매에서 새는 김: sec 초 동안 세게 나오다 잦아든다
  S.leak = (x, y, z, dir, sec = 2.2, o = {}) => { const K = kit(); if (!K) return false; const w = o.wait || 0; K.stream('steamPuff', { x, y, z, dir, rate: 22, sec: sec + w, k: t => t < w ? 0 : Math.min(1, (sec + w - t) / (sec * .5)), ...o }); return true; };

  /* 물 새는 곳: 층 · x · z · 떨어지는 높이 · 닿는 높이(둘 다 세계 좌표) · 간격(초) · 크기 · 고리(고인 물이 있는 바닥만). 가까운 두 곳만 떨어진다. 소리는 없다 */
  const D = []; S.drips = D; S.addDrip = (f, x, z, from, to, every = [1.6, 3.4], big = 1, ring = true) => { const q = { f, x, z, from, to, every, big, ring, t: every[0] * rng() }; D.push(q); return q; };
  S.dripTick = dt => { const K = kit(); if (!K || !D.length) return 0; let a = null, b = null, da = 7.5, db = 7.5; const H = feet() + .8; for (const q of D) { if (q.f !== P.floor || Math.abs(q.to - H) > 2.6) continue; const d = Math.hypot(q.x - P.x, q.z - P.z); if (d < da) { b = a; db = da; a = q; da = d; } else if (d < db) { b = q; db = d; } }
    let n = 0; for (const q of [a, b]) if (q && (q.t -= dt) <= 0) { q.t = q.every[0] + rng() * (q.every[1] - q.every[0]); K.drip(q.x, q.from, q.z, q.to, { big: q.big, ring: q.ring }); n++; } return n; };

  // 발: 달리기 · 착지만 먼지가 인다. 물은 걸어도 조금 튄다
  const GROUND = { dirt: [.46, .37, .27], track: [.44, .32, .24], gravel: [.52, .49, .43] };   // 땅 색보다 조금만 밝게
  S.step = (s, x, y, z, mode) => { const K = kit(); if (!K) return false; const hard = mode === 'run' || mode === 'land', g = GROUND[s];
    if (s === 'wet' || s === 'puddle') K.burst('splash', x, y + .008, z, { n: (s === 'puddle' ? 1 : .45) * (hard ? 1.4 : .7), k: hard ? 1 : .6, scale: s === 'puddle' ? 1.2 : .8, floorY: y });
    else if (hard && s === 'leaves') K.burst('leaf', x, y + .02, z, { n: .6, k: .7, floorY: y });
    else if (hard && s !== 'grass' && s !== 'carpet') K.burst('footDust', x, y + .02, z, { n: mode === 'land' ? 1.7 : 1, a: g ? .8 : .55, col: g });
    return true; };

  // 생활 상호작용(lifeKit.js): 모델 자리 기준으로 켜고 끈다
  S.life = { on: () => !!kit(), burst: (n, x, y, z, o) => { const K = kit(); return K ? K.burst(n, x, y, z, o) : 0; }, stream: (n, o) => { const K = kit(); return K ? K.stream(n, o) : null; }, locker: (x, y, z, first) => S.locker(x, y, z, first) };
  return S;
}
