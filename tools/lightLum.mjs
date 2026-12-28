// 눈의 적응(자동 노출) 숫자표 — 게임 없이 Node 로 본관을 짓고, 실제 perfStabilizer 조명 풀에 등을 넣어 envLum 과 노출을 옛 값 / 새 값으로 찍는다
//   node tools/lightLum.mjs [vis] : 자리마다 envLum · 노출.  vis 를 붙이면 perfStabilizer 의 LUM_K · LUM_HALL · LUM_ROOM 근거(셰이더 조도 비 · 벽 너머로 보이는 비율)도 잰다 (약 15초)
import { pathToFileURL } from 'node:url';
import { build } from './rooms/plan.mjs';
const V = '?v=' + (await import('../version.js')).VERSION, THREE = await import('../vendor/three.module.js'), PS = await import('../perfStabilizer.js' + V), { tagLampRooms } = await import('../rebuildGame.js' + V), { expTarget } = await import('../fx.js' + V);
const { LIGHTS, D: B1D, Y0 } = await import('../b1Plan.js' + V), { LAMPS } = await import('../streetPlan.js' + V);
const H = 3.6, OLD = lum => Math.min(1.35, Math.max(.8, 1.12 / Math.pow(.25 + lum, .22)));   // v568 의 노출 식
const E = (d, I, D, k) => d < D ? I * Math.max(d, .01) ** -k * (1 - (d / D) ** 4) ** 2 : 0;   // three getDistanceAttenuation (decay · 거리 창)

// 본관 등을 실제 풀에 넣는다. on(등 자리) → 켜짐. pool: 보통 3칸 · 높음 6칸
export function makeSite(pool = 6) {
  const B = build('main'), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(), g = new THREE.Group(); scene.add(cam, g);
  const lamps = B.lights.map(l => { const [x, z] = B.toWorld(l.x, l.z), p = new THREE.PointLight(0xf2f4ff, 0, 9, 1.6); p.position.set(x, l.y, z); g.add(p); return p; }); tagLampRooms([B], lamps); scene.updateMatrixWorld(true);
  const C = PS.installPerf({ THREE, scene, camera: cam, renderer: { info: { programs: [] }, extensions: { has: () => false } }, floors: [{ interior: g }], world: { OUT: new THREE.Group() }, poolSize: pool });
  const at = (x, y, z, on) => { for (const l of lamps) l.intensity = on(l.position, l.userData.room) ? 1.6 : 0; cam.position.set(x, y, z); cam.updateMatrixWorld(true); PS.perfJump(); for (let i = 0; i < 4; i++) PS.perfTick(1 / 60, true); return PS.poolLum(x, y, z); };
  return { B, C, lamps, at };
}
// 층 등(지하 · 가로등) 네 칸: game.js 의 고르는 순서와 식 그대로
export const floorL = (list, I, x, y, z) => list.map(l => [Math.hypot(l.x - x, l.z - z, (l.y - y - .6) * .75), l]).filter(q => q[0] < 16).sort((a, b) => a[0] - b[0]).slice(0, 4).reduce((s, [, l]) => s + I / (1 + (l.x - x) ** 2 + (l.y - y) ** 2 + (l.z - z) ** 2), 0);
const b1L = LIGHTS.flatMap(q => q.lamps.map(([x, z]) => ({ x, y: Y0 + B1D.CEIL - .1, z }))), street = LAMPS.map(([x, z, dx, dz, k]) => k === 'cobra' ? { x: x + dx * 1.15, y: 4.6, z: z + dz * 1.15 } : { x: x + dx * .25, y: k === 'post' ? 3.3 : 2.72, z: z + dz * .25 });
const inC = (p, f, x1, x2) => p.y > f * H && p.y < f * H + H && p.x > x1 && p.x < x2 && p.z > 0 && p.z < 10, inH = (p, f) => p.y > f * H + 2.4 && p.y < f * H + H && p.z < 0 && p.z > -3.6, y1 = H + 1.6;
// [자리, 눈 x y z, 본관에서 켜진 등, 옛 식의 L(층 등 + 바깥 .6)]. 2층 2학년 2반 = x -34.4 ~ -25.6
export const PLACES = [
  ['불 꺼진 복도 (2층)', -30, y1, -1.8, () => false, 0],
  ['불 켠 교실 안 (가운데)', -30, y1, 5, p => inC(p, 1, -34.4, -25.6), 0],
  ['불 켠 교실 안 (뒷문 옆)', -26.6, y1, 1, p => inC(p, 1, -34.4, -25.6), 0],
  ['불 켠 교실 앞 복도', -30, y1, -1.8, p => inC(p, 1, -34.4, -25.6), 0],
  ['불 켠 복도 (등 밑)', -28.5, y1, -1.8, p => inH(p, 1), 0],
  ['불 꺼진 교실 · 옆 교실만 켬', -24.6, y1, 5, p => inC(p, 1, -34.4, -25.6), 0],
  ['불 꺼진 교실 · 아래층만 켬', -30, y1, 5, p => inC(p, 0, -34.4, -25.6), 0],
  ['불 꺼진 교실 · 위층만 켬', -30, y1, 5, p => inC(p, 2, -34.4, -25.6), 0],
  ['지하 복도 (불 꺼짐 · 위 1층 켬)', 0, Y0 + 1.6, 0, p => p.y < H, 0],
  ['지하 (등 바로 밑)', b1L[0].x, Y0 + 1.6, b1L[0].z, () => false, (x, y, z) => floorL(b1L, 7, x, y, z)],
  ['바깥 밤 (가로등 없는 곳)', 0, 1.6, 200, () => false, .6],
  ['바깥 밤 (가로등 밑)', street[0].x, 1.6, street[0].z, () => false, (x, y, z) => .6 + floorL(street, 22, x, y, z)],
  ['바깥 밤 · 불 켠 1층 교실 창 앞', -30, 1.6, 12, p => inC(p, 0, -34.4, -25.6), .6],
];
export function table(pool) { const S = makeSite(pool); return PLACES.map(([n, x, y, z, on, L]) => { const l0 = typeof L === 'function' ? L(x, y, z) : L, l1 = l0 + S.at(x, y, z, on); return { n, lumOld: l0, lumNew: l1, expOld: OLD(l0), expNew: expTarget(l1) }; }); }

function measure() {
  console.log('\nLUM_K 근거: 실제 셰이더 조도 E ÷ I/(1+d²)  (층 등 7·12m·1.7 / 본관 등 1.6·9m·1.6)'); let s = 0, n = 0;
  for (const d of [1.4, 1.7, 2, 2.5, 3, 4, 5, 6]) { const a = E(d, 7, 12, 1.7) * (1 + d * d) / 7, b = E(d, 1.6, 9, 1.6) * (1 + d * d) / 1.6; if (d <= 5) { s += b / a; n++; } console.log(`  ${d}m  ${a.toFixed(2)}  ${b.toFixed(2)}  비 ${(b / a).toFixed(2)}`); } console.log('  1.4 ~ 5m 평균 비 ' + (s / n).toFixed(3));
  const B = build('main'), T = [], v = new THREE.Vector3(); B.root.updateMatrixWorld(true);
  B.root.traverse(o => { if (!o.isMesh || o.isInstancedMesh) return; const m = [].concat(o.material)[0]; if (!m || m.transparent || m.alphaTest > 0) return; const p = o.geometry.attributes.position, ix = o.geometry.index, c = []; for (let i = 0, N = ix ? ix.count : p.count; i < N; i++) { v.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(o.matrixWorld); c.push(v.x, v.y, v.z); if (c.length === 9) T.push(c.splice(0)); } });
  const near = (x1, x2, y0, y2) => new Float64Array(T.filter(t => Math.max(t[0], t[3], t[6]) > x1 && Math.min(t[0], t[3], t[6]) < x2 && Math.max(t[1], t[4], t[7]) > y0 && Math.min(t[1], t[4], t[7]) < y2 && Math.max(t[2], t[5], t[8]) > -3.8 && Math.min(t[2], t[5], t[8]) < 10.2).flat());
  const hit = (S, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; for (let i = 0; i < S.length; i += 9) { const ax = S[i + 3] - S[i], ay = S[i + 4] - S[i + 1], az = S[i + 5] - S[i + 2], bx = S[i + 6] - S[i], by = S[i + 7] - S[i + 1], bz = S[i + 8] - S[i + 2], px = dy * bz - dz * by, py = dz * bx - dx * bz, pz = dx * by - dy * bx, q = ax * px + ay * py + az * pz; if (Math.abs(q) < 1e-12) continue;
    const tx = a[0] - S[i], ty = a[1] - S[i + 1], tz = a[2] - S[i + 2], u = (tx * px + ty * py + tz * pz) / q; if (u < 0 || u > 1) continue; const qx = ty * az - tz * ay, qy = tz * ax - tx * az, qz = tx * ay - ty * ax, w = (dx * qx + dy * qy + dz * qz) / q; if (w < 0 || u + w > 1) continue; const t = (bx * qx + by * qy + bz * qz) / q; if (t > .001 && t < .97) return true; } return false; };
  const grid = (x1, x2, z1, z2, y) => { const o = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) o.push([x1 + (i + .5) / 5 * (x2 - x1), y, z1 + (j + .5) / 4 * (z2 - z1)]); return o; };
  console.log('\n벽 근거: 조도 가운데 등이 실제로 보이는 몫 (유리는 통과 · 문은 닫힘)');
  for (const [n, f, x1, x2] of [['1층 1학년 2반', 0, -34.4, -25.6], ['2층 2학년 2반', 1, -34.4, -25.6], ['2층 회의실', 1, 7.6, 16.4]]) { const y = f * H + 1.6, S = near(x1 - 10, x2 + 10, f * H - 1.2, f * H + H + 1.2), sel = q => B.lights.filter(q);
    const fr = (P, Ls) => { let a = 0, t = 0; for (const p of P) for (const l of Ls) { const w = E(Math.hypot(l.x - p[0], l.y - p[1], l.z - p[2]), 1.6, 9, 1.6); if (!w) continue; t += w; if (!hit(S, p, [l.x, l.y, l.z])) a += w; } return (a / t).toFixed(2); }, IN = grid(x1 + .5, x2 - .5, .8, 9.2, y), CO = grid(x1, x2, -3.2, -.4, y);
    console.log(`  ${n}: 복도→방 등 ${fr(CO, sel(p => inC(p, f, x1, x2)))} · 방→복도 등 ${fr(IN, sel(p => inH(p, f)))} · 방→옆방 등 ${fr(IN, sel(p => inC(p, f, x2 + .2, x2 + 9)))} · 방→위층 등 ${fr(IN, sel(p => inC(p, f + 1, x1, x2)))}`); }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const pool of [6, 3]) { console.log(`\n조명 풀 ${pool}칸 (${pool === 6 ? '높음 · 최고' : '보통 이하'})   envLum 옛 → 새 | 노출 옛 → 새`); for (const r of table(pool)) console.log(`  ${r.n.padEnd(22)} ${r.lumOld.toFixed(2)} → ${r.lumNew.toFixed(2)} | ${r.expOld.toFixed(3)} → ${r.expNew.toFixed(3)}  (${((r.expNew / r.expOld - 1) * 100).toFixed(0)}%)${r.expNew > r.expOld + 1e-9 ? '  밝아짐!' : ''}`); }
  if (process.argv.includes('vis')) measure(); process.exit(0);
}
