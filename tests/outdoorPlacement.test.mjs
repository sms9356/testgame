// 야외 배치 감사(2차): 인도 위 물건 · 펜스에 걸친 가로등 · 건물 속 나무 · 문 없는 펜스에서 끝나는 길
// 모듈을 불러오면 three · DOM 이 필요해서, 원본을 글자로 읽어 배열 · 상수만 꺼낸다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import { NET, LAMPS as LP } from '../streetPlan.js';
import { SITE } from '../cafePlan.js';
import { CLOCK } from '../outdoorPlan.js';
import { SITE as GYM_SITE } from '../gymPlan.js';
import { SITE as POOL_SITE } from '../poolPlan.js';
import { SITE as AUD_SITE } from '../audPlan.js';

const LAMPS = LP.filter(l => l[4] !== 'canopy').map(l => [l[0], l[1]]);
const src = async f => (await (process.env.OUTDOOR_SRC_DIR ? readFile(process.env.OUTDOOR_SRC_DIR + '/' + f, 'utf8') : readFile(new URL('../' + f, import.meta.url), 'utf8'))).replace(/\r/g, '');
const [mega, world, fac] = await Promise.all(['megaCampus15000.js', 'world.js', 'facilityRebuild.js'].map(src));
const lit = (s, start, end) => { const i = s.indexOf(start); assert.ok(i >= 0, start); const a = s.indexOf(end[0], i), b = s.indexOf(end[1], a); return new Function('CAFE_SITE', 'GYM_SITE', 'POOL_SITE', 'AUD_SITE', 'return ' + s.slice(a, b + end[1].length))(SITE, GYM_SITE, POOL_SITE, AUD_SITE); };
const ZONES = lit(fac, 'export const ZONES = {', ['{', '\n};']);
import { ROOF as GUARD } from '../guardPlan.js';
const num = (s, re) => { const m = s.match(re); assert.ok(m, String(re)); return +m[1]; };
const overlap = (a, b) => a[0] < b[1] && a[1] > b[0] && a[2] < b[3] && a[3] > b[2];
const onPath = r => NET.filter(p => overlap(r, p));

test('운동장 펜스(동 x 24.7 · 서 x -26.9) 위에 가로등 기초(반지름 .3)를 세우지 않는다', () => {
  for (const [x, z] of LAMPS) if (z > 18 && z < 56) for (const fx of [24.7, -26.9]) assert.ok(Math.abs(x - fx) > .36, `가로등 (${x}, ${z}) 이 펜스 x ${fx} 에 걸침`);
});

test('정문 옆 벚나무(고정 6그루)는 인도 · 시설 건물 밖에 선다', () => {
  const tpos = lit(world, 'const treeM = [], tpos = ', ['[', ']];']);
  assert.equal(tpos.length, 6);
  for (const [x, z] of tpos) {
    assert.deepEqual(onPath([x - .35, x + .35, z - .35, z + .35]), [], `벚나무 (${x}, ${z}) 줄기(충돌 .35) 가 인도 위`);
    assert.ok(Math.hypot(Math.max(GUARD.x1 - x, 0, x - GUARD.x2), Math.max(GUARD.z1 - z, 0, z - GUARD.z2)) > 3.5, `벚나무 (${x}, ${z}) 수관이 경비실 지붕을 뚫음`);
    assert.ok(!Object.values(ZONES).some(Z => Math.abs(x - Z.cx) < Z.W / 2 + 1 && Math.abs(z - Z.cz) < Z.D / 2 + 1), `벚나무 (${x}, ${z}) 가 시설 건물 속`);
  }
});

test('무작위 나무는 시설 건물 · 인도 위에 서면 숨긴다 (난수 호출은 그대로)', () => {
  const m = world.match(/const treeClear = \(x, z\) => ([^\r\n]*?);\r?\n\s*tpos\.forEach\(\(\[x, z, inside\], i\) => \{ const s2 = rr\(\.8, 1\.4\), ry = rnd\(\) \* 6, sy = rr\(\.9, 1\.25\), hide = inMegaZone\(x, z\) \|\| \(i >= 6 && treeClear\(x, z\)\);/);
  assert.ok(m, 'treeClear 숨김 규칙');
  const clear = new Function('FAC_ZONES', 'CAMPUS_NET', 'x', 'z', 'return ' + m[1]).bind(null, ZONES, NET);
  assert.equal(clear(91.51, -51.64), true);    // 실측: 체육관 북쪽 벽 1.6m 앞 나무 (수관이 벽을 뚫었다)
  assert.equal(clear(0, 60.5), true);          // 운동장 남쪽 산책로 위
  assert.equal(clear(-40, -60), false);        // 빈 잔디
});

test('구관 종각 · 시계탑 기단이 인도를 막지 않는다', () => {
  const bx = num(mega, /const bxB = ([\d.]+), bzB = -8\.5;/), half = 1.35;
  assert.deepEqual(onPath([bx - half, bx + half, -8.5 - half, -8.5 + half]), [], '종각이 동편 대로 위 (예전 x 72)');
  assert.ok(bx + half < 69.3 || bx - half > 71.7, '종각 ↔ 동편 대로');
  const r = CLOCK.ring.r; assert.deepEqual(onPath([CLOCK.x - r, CLOCK.x + r, CLOCK.z - r, CLOCK.z + r]), [], '새 시계탑의 둥근 턱 (outdoorPlan.js)'); assert.doesNotMatch(mega, /chunk_parking2|east_incinerator|cz = -1\.6/);
});

test('야구장 · 테니스장 진입로는 펜스 출입문까지 이어지고 문 없는 펜스에서 끝나지 않는다', () => {
  const has = r => NET.some(p => p.every((v, i) => Math.abs(v - r[i]) < 1e-6));
  assert.ok(!has([71.7, 72.6, 6.5, 9.5]), '옛 야구장 진입로 (서쪽 펜스, 문 없음)');
  assert.ok(!has([71.7, 73.8, -16.5, -13.5]), '옛 테니스 진입로 (서쪽 펜스, 문 없음)');
  // 야구장 북쪽 관람 출입문 x 88.2~90.2 (z ≈ -6) · 옮긴 테니스장의 동쪽 출입문 x 65 (z 36.6~38.2) 앞을 인도가 지난다
  assert.ok(NET.some(p => p[0] <= 88.2 && p[1] >= 90.2 && p[2] <= -6 && p[3] >= -6.5), '야구장 출입문 진입로');
  assert.ok(NET.some(p => p[0] <= 65 && p[1] >= 67.5 && p[2] <= 36.6 && p[3] >= 38.2), '테니스장 출입문 진입로');
});

// 학우매점 정면 동쪽: 분리수거함 · 동쪽 파라솔 충돌이 1.45m 지그재그 틈만 남기고, 분리수거함이 동편 대로를 20cm 침범하던 것
const rdBin = f => (process.env.OUTDOOR_SRC_DIR ? readFile(process.env.OUTDOOR_SRC_DIR + '/' + f) : readFile(new URL('../' + f, import.meta.url)));
// GLB → 덩어리(연결 성분)별 게임 좌표 상자 (매점 원점 63.5, 0, 18 · 노드 변환 없음)
async function glbParts(f) {
  const { plainGlb } = await import('../tools/glb_plain.mjs'), b = plainGlb(await rdBin(f)), jl = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + jl)), bin = b.subarray(20 + jl + 8), out = [];
  const view = (i, T, n) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView]; return new T(bin.buffer.slice(bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0), bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0) + a.count * n * T.BYTES_PER_ELEMENT)); };
  for (const nd of j.nodes) {
    if (nd.mesh == null) continue;
    assert.ok(!nd.translation && !nd.rotation && !nd.scale && !nd.matrix, f + ' 노드 변환 ' + nd.name);
    for (const pr of j.meshes[nd.mesh].primitives) {
      const P = view(pr.attributes.POSITION, Float32Array, 3), ia = j.accessors[pr.indices], I = view(pr.indices, { 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }[ia.componentType], 1), n = P.length / 3;
      const par = Int32Array.from({ length: n }, (_, i) => i), fd = i => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; }, un = (a, c) => { a = fd(a); c = fd(c); if (a !== c) par[a] = c; };
      const key = new Map(); for (let i = 0; i < n; i++) { const k = P[i * 3].toFixed(4) + ',' + P[i * 3 + 1].toFixed(4) + ',' + P[i * 3 + 2].toFixed(4); if (key.has(k)) un(i, key.get(k)); else key.set(k, i); }
      for (let i = 0; i < I.length; i += 3) { un(I[i], I[i + 1]); un(I[i], I[i + 2]); }
      const C = new Map(); for (let i = 0; i < n; i++) { const r = fd(i); let c = C.get(r); if (!c) C.set(r, c = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9]); const x = P[i * 3] + 63.5, y = P[i * 3 + 1], z = P[i * 3 + 2] + 18; c[0] = Math.min(c[0], x); c[1] = Math.max(c[1], x); c[2] = Math.min(c[2], z); c[3] = Math.max(c[3], z); c[4] = Math.min(c[4], y); c[5] = Math.max(c[5], y); }
      for (const c of C.values()) out.push({ node: nd.name, r: c.slice(0, 4), y: c.slice(4) });
    }
  }
  return out;
}

test('학우매점 출입문 → 동편 대로: 곧은 통로 ≥ 2.0m 가 비어 있고, 매점 충돌 · 모델은 대로(x 69.3)에 닿지 않는다', async () => {
  const store = await src('storeRebuild.js');
  const yard = lit(store, 'const YARD = [', ['[', '\n];']), walls = lit(store, 'const WALLS = [', ['[', '\n];']);
  const W = lit(store, 'export const STORE_WALKWAY =', ['{', '}']), w = [W.x1, W.x2, W.z1, W.z2];
  const box = c => [c.x1, c.x2, c.z1, c.z2], k = n => yard.find(c => c.k === n);
  const avenue = NET.find(p => p[0] === 69.3 && p[1] === 71.7 && p[2] < 18 && p[3] > 25), approach = NET.find(p => p[1] === 69.3 && p[2] <= 21.2 && p[3] >= 23.6 && p[0] <= 64.3);
  assert.ok(avenue && approach, '동편 대로 · 매점 진입로');
  // 통로 = 문 칸 동쪽 끝(64.3) ~ 대로 · 앞벽 바깥면(21.44) ~ 진입로 남쪽 끝
  assert.deepEqual([W.x1, W.x2, W.z2], [64.3, avenue[0], approach[3]]);
  assert.ok(W.z1 === Math.max(...walls.filter(c => c.x2 > 64.3 && c.z1 >= 21.2).map(c => c.z2)), '앞벽 바깥면');
  assert.ok(W.z2 - W.z1 >= 2.0, '통로 폭 ' + (W.z2 - W.z1).toFixed(2));
  for (const c of yard) {
    assert.ok(!overlap(box(c), w), `${c.k} 충돌 상자가 매점 앞 통로 위`);
    assert.ok(c.x2 <= avenue[0], `${c.k} 충돌 상자가 동편 대로 위 (x2 ${c.x2})`);
  }
  // 분리수거함은 예전 자리 (68.5~69.5 · 21.65~22.15) 로 돌아가지 않는다
  assert.ok(!overlap(box(k('bins')), [68.5, 69.5, 21.65, 22.15]), '분리수거함 예전 자리');
  // 모델도 충돌과 같은 자리: 통로 위 (허리 위 2m 아래) 덩어리 없음 · 대로 위 덩어리 없음 · 분리수거함 · 파라솔 상판이 충돌 상자 안
  const yardParts = await glbParts('assets/models/store/store_yard.glb'), props = await glbParts('assets/models/store/store_props.glb');
  for (const p of [...yardParts, ...props]) {
    if (/glow/.test(p.node)) continue;   // 빛 번짐 판 (충돌 없음)
    const inner = [p.r[0] + .01, p.r[1] - .01, p.r[2] + .01, p.r[3] - .01];
    assert.ok(!(overlap(inner, w) && p.y[0] < 2.0), `${p.node} 덩어리 ${p.r.map(v => v.toFixed(2))} 가 매점 앞 통로 위`);
    assert.ok(p.r[1] <= avenue[0], `${p.node} 덩어리 x ${p.r[1].toFixed(2)} 가 동편 대로 위`);
  }
  const inside = (r, c) => r[0] >= c.x1 - .03 && r[1] <= c.x2 + .03 && r[2] >= c.z1 - .03 && r[3] <= c.z2 + .03;
  const bins = yardParts.filter(p => p.node === 'yard__plain' && p.y[1] < .8 && p.y[1] > .7 && p.r[1] - p.r[0] > .45 && p.r[3] - p.r[2] > .45 && p.r[1] - p.r[0] < .55);
  assert.ok(bins.length >= 4 && bins.filter(p => inside(p.r, k('bins'))).length === 4, '분리수거함 몸통 · 뚜껑 4개가 bins 충돌 안');
  assert.ok(yardParts.some(p => p.node === 'yard__plain' && Math.abs(p.r[1] - p.r[0] - 1.2) < .02 && inside(p.r, k('parasolE'))), '동쪽 파라솔 상판이 parasolE 충돌 안');
});
