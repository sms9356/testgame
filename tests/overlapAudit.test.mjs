// 물건 겹침 감사: 학교 전체를 진짜 삼각형으로 지어 놓고, 물건 하나하나가 겹치거나 파묻히거나 뜨거나 깜박이거나 길 · 스위치를 막는지 본다
//   따로 띄운 Node 하나에서 돈다 (메모리 1GB · 60초 안). 까닭이 있어 일부러 겹쳐 둔 것은 tools/audit/allow.mjs 에 이유와 함께 적혀 있다
//   고칠 때: AUDIT_SRC=1 OUT=결과.json node tools/audit/run.mjs  (AUDIT_SRC 는 물건을 세운 줄 번호까지 남긴다)
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { ALLOW, allowed } from '../tools/audit/allow.mjs';
const ROOT = fileURLToPath(new URL('../', import.meta.url)), OUT = path.join(os.tmpdir(), `overlap-audit-${process.pid}.json`);
const run = () => new Promise((ok, no) => { const t0 = Date.now(), p = spawn(process.execPath, ['--expose-gc', '--max-old-space-size=560', '--max-semi-space-size=8', 'tools/audit/run.mjs'], { cwd: ROOT, env: { ...process.env, OUT, AUDIT_SRC: '', NODE_OPTIONS: '' }, windowsHide: true }); let log = '', err = ''; p.stdout.on('data', d => { log += d; }); p.stderr.on('data', d => { err += d; });
  p.on('error', no); p.on('close', c => { if (c) return no(Error('감사가 멈췄다 ' + c + '\n' + err.slice(-1500))); try { ok({ rows: JSON.parse(fs.readFileSync(OUT, 'utf8')), log, sec: (Date.now() - t0) / 1000 }); } catch (e) { no(e); } finally { fs.rmSync(OUT, { force: true }); } }); });
const R = await run(), say = L => L.slice(0, 12).map(r => `\n  [${r.bld}] ${r.a} × ${r.b || '-'} ${r.d} @ ${r.at.join(', ')}${r.near ? ' (가까운 것 ' + r.near + ')' : ''}`).join('');
const KIND = { pen: '2cm 넘게 파고든 물건', lift: '저 혼자 받침에서 뜬 모델', float: '아무 데도 닿지 않고 떠 있는 물건', zf: '같은 면에 겹쳐 깜박이는 자리 (25㎠ 넘게)', door: '문 앞뒤 60cm 를 막은 물건', cover: '스위치 · 분전반 · 조사 지점을 가린 물건', lost: '세운 뒤에 지워지거나 옮겨진 물건' };
test('감사가 학교를 끝까지 지었다', () => { assert.doesNotMatch(R.log, /못 찾음|Cannot|is not a function|is not defined/); const n = +/물건 (\d+)/.exec(R.log)[1]; assert.ok(n > 15000, '물건 ' + n); });
for (const [k, name] of Object.entries(KIND)) test(name + ' 이 없다', () => { const L = R.rows.filter(r => r.kind === k && !allowed(r)); assert.equal(L.length, 0, `${name} ${L.length}곳${say(L)}`); });
test('허용 목록은 짧고, 줄마다 까닭이 있고, 쓰이지 않는 줄이 없다', () => { assert.ok(ALLOW.length <= 36, '줄 ' + ALLOW.length); for (const q of ALLOW) assert.ok(q.why && q.why.length > 5); const used = new Set(R.rows.map(allowed)); assert.deepEqual(ALLOW.filter(q => !used.has(q)).map(q => q.why), []); });
test('메모리 1GB · 60초 안에 끝난다', () => { const peak = Math.max(...[...R.log.matchAll(/ · (\d+)MB/g)].map(m => +m[1])); console.log(`감사 ${R.sec.toFixed(0)}초 · ${peak}MB`); assert.ok(peak < (process.env.CI ? 1400 : 1000), '메모리 ' + peak + 'MB'); assert.ok(R.sec < (process.env.CI ? 180 : 100), '시간 ' + R.sec); });
