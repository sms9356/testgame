import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { field, spotAt, badText, fakeDom, shell } from './hallWalk.mjs';

// 역사관 · 과학천문관 재건축 (v574): 설계 histPlan · astroPlan → 시공 *Build → 상호작용 *Life · 전기 · 소방 · 하늘 계산
fakeDom();
const THREE = await import('../vendor/three.module.js'), { elecPlan, brkOf } = await import('../unionBuild.js'), { kitItem } = await import('../dormBuild.js'), { MODEL_BOUNDS } = await import('../modelBounds.js'), SKY = await import('../astroSky.js');
const HP = await import('../histPlan.js'), HB = await import('../histBuild.js'), HL = await import('../histLife.js'), AP = await import('../astroPlan.js'), AB = await import('../astroBuild.js'), AL = await import('../astroLife.js');
const read = f => readFile(new URL('../' + f, import.meta.url), 'utf8');
const SITES = { hist: { PLAN: HP, BUILD: HB, LIFE: HL, cols: HB.histCols(), install: HL.installHistLife, Z: { cx: -10, cz: 40, W: 15.6, D: 10.6 }, n: 60, kinds: 32 }, astro: { PLAN: AP, BUILD: AB, LIFE: AL, cols: AB.astroCols(), install: AL.installAstroLife, Z: { cx: 30, cz: -20, W: 20, D: 16 }, n: 80, kinds: 40 } };
const G = .05, R = .27, STEP = .34, short = m => m.replace(/^fac\/SM_FAC_/, '');
// 실제 충돌 상자로 현관 밖에서 걸어 들어간다 (game.js 충돌 규칙과 같은 식): [x, z, 발높이]
function walkIn(cols, x0, z0, FH, box) {
  const C = cols.map(([x1, x2, z1, z2, o]) => { const l = o.lvl || 0, r = { x1: Math.min(x1, x2), x2: Math.max(x1, x2), z1: Math.min(z1, z2), z2: Math.max(z1, z2) }; if (o.h != null) r.h = l * FH + o.h; if (!o.wall) { if (l === 0) { if (o.h == null) r.maxY = o.maxY ?? FH - .2; } else r.y0 = l * FH - .1; } return r; }), near = field(C).near, seen = new Map(), key = (i, j, f) => i + ',' + j + ',' + Math.round(f * 20), q = [[Math.round(x0 / G), Math.round(z0 / G), 0]];
  const ground = (x, z, f) => { let g = 0; for (const c of near(x, z)) if (c.h != null && c.h <= f + STEP && x > c.x1 - .1 && x < c.x2 + .1 && z > c.z1 - .1 && z < c.z2 + .1 && c.h > g) g = c.h; return g; }, free = (x, z, f) => !near(x, z).some(c => !((c.h != null && c.h <= f + STEP) || (c.y0 != null && f + 1.5 < c.y0) || (c.maxY != null && f > c.maxY)) && x > c.x1 - R && x < c.x2 + R && z > c.z1 - R && z < c.z2 + R);
  while (q.length) { const [i, j, f] = q.pop(); for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) { const x = a * G, z = b * G; if (Math.abs(x) > box[0] || Math.abs(z) > box[1] || !free(x, z, f)) continue; const g = ground(x, z, f), k = key(a, b, g); if (seen.has(k)) continue; seen.set(k, [x, z, g]); q.push([a, b, g]); } }
  return [...seen.values()];
}
for (const S of Object.values(SITES)) { S.KIT = S.PLAN.KIT.filter(k => k.m !== 'COL'); S.REACH = walkIn(S.cols, 0, S.PLAN.D.D / 2 + 1.6, S.PLAN.D.FH, [S.PLAN.D.W / 2 + 2, S.PLAN.D.D / 2 + 3]); }
const each = (name, fn) => { for (const [id, S] of Object.entries(SITES)) test(`${id === 'hist' ? '역사관' : '천문관'} · ${name}`, () => fn(S, id)); };
const extent = (k, b) => { const v = k.v || [1, 1, 1], c = Math.cos(k.ry), s = Math.sin(k.ry), xs = [], zs = []; for (const x of [b[0] * v[0], b[3] * v[0]]) for (const z of [b[2] * v[2], b[5] * v[2]]) { xs.push(x * c + z * s); zs.push(z * c - x * s); } return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]; };

each('동선: 현관에서 걸어 들어가 계단으로 2층까지, 모든 방에 닿는다', ({ PLAN, REACH }) => {
  const { ROOMS, D } = PLAN; assert.ok(REACH.some(p => p[2] > 3.55), '2층'); for (const r of ROOMS) { const n = REACH.filter(p => p[2] >= r.lvl * D.FH - .01 && p[2] < r.lvl * D.FH + 1.7 && p[0] > r.x1 && p[0] < r.x2 && p[1] > r.z1 && p[1] < r.z2).length * G * G; assert.ok(n > 1.2, `${r.name} ${n.toFixed(2)}㎡`); }
  assert.ok(Math.abs(PLAN.ST.N * 2 * PLAN.ST.RISE - D.FH) < 1e-9 && PLAN.ST.RISE <= .1801 && PLAN.ST.RUN >= .26);
});
each('조사: 기존 증거와 모든 상호작용 자리에 손이 닿는다', ({ PLAN, LIFE, REACH }) => {
  const at = (x, z, y, r) => REACH.some(p => Math.hypot(p[0] - x, p[1] - z) < r && y - p[2] > -.2 && y - p[2] < 2.3); for (const [k, [x, z, y, l]] of Object.entries(PLAN.ANCHORS)) assert.ok(at(x, z, l * PLAN.D.FH + y, .9), k);
  const bad = LIFE.spots().filter(s => { const [x, z, y] = spotAt(s); return !at(x, z, s.k.f * PLAN.D.FH + y, s.r + .05); }).map(s => `${s.k.t} ${s.kind}`); assert.deepEqual(bad, []);
});
each('배치: 벽을 뚫거나 천장에 닿지 않고, 충돌 상자가 모델과 같은 쪽을 향한다', ({ PLAN, KIT }) => {
  const bad = []; for (const k of KIT) { const b = MODEL_BOUNDS[k.m]; if (!b) { bad.push('크기 없음 ' + k.m); continue; } const m = extent(k, b), r = PLAN.ROOMS.concat(PLAN.CORRS).find(r => r.lvl === k.f && k.x >= r.x1 - .01 && k.x <= r.x2 + .01 && k.z >= r.z1 - .01 && k.z <= r.z2 + .01); if (!r) { bad.push('방 밖 ' + short(k.m) + ' ' + [k.f, k.x, k.z]); continue; }
    const v = k.v || [1, 1, 1], top = k.y + b[4] * v[1], ce = r.ceil || PLAN.D.CEIL; if (!/_EXL[DLR]/.test(k.m) && (k.x + m[0] < r.x1 - .05 || k.x + m[1] > r.x2 + .05 || k.z + m[2] < r.z1 - .05 || k.z + m[3] > r.z2 + .05 || top > ce + .02)) bad.push(['벽', short(k.m), r.id, (k.x + m[0] - r.x1).toFixed(2), (r.x2 - k.x - m[1]).toFixed(2), (k.z + m[2] - r.z1).toFixed(2), (r.z2 - k.z - m[3]).toFixed(2), top.toFixed(2)].join(' '));
    if (k.c) { const X = k.cx || 0, W = k.cz || 0, q = [X - k.c[0], X + k.c[0], W - k.c[1], W + k.c[1]]; if (m.some((a, i) => Math.abs(a - q[i]) > .25)) bad.push(`충돌 ${short(k.m)} ${m.map(a => a.toFixed(2))} / ${q.map(a => a.toFixed(2))}`); } }
  assert.deepEqual(bad, []);
});
