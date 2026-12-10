// 소리 참조 점검: 코드가 부르는 효과음 이름 · 녹음 파일 · 대사와 녹음 글의 일치
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sfx } from '../audio.js';
import { VO, LINES } from '../story.js';

const R = new URL('../', import.meta.url);
const man = JSON.parse(fs.readFileSync(new URL('voice/manifest.json', R), 'utf8'));
const js = fs.readdirSync(R).filter(f => f.endsWith('.js'));

test('코드가 부르는 sfx.이름() 은 모두 audio.js 에 있다', () => {
  const miss = new Set();
  for (const f of js) for (const m of fs.readFileSync(new URL(f, R), 'utf8').matchAll(/\bsfx\.(\w+)\s*(?:&&\s*sfx\.\w+\s*)?\(/g)) if (typeof sfx[m[1]] !== 'function') miss.add(`${m[1]} (${f})`);
  assert.deepEqual([...miss], []);
});

test('manifest 의 녹음 파일이 모두 있고 비어 있지 않다', () => {
  const bad = [];
  for (const [id, v] of Object.entries(man)) { if (v.nofile) continue; const u = new URL(`voice/${v.audioFile || id}.mp3`, R); if (!fs.existsSync(u) || fs.statSync(u).size < 1000) bad.push(id); }
  assert.deepEqual(bad, []);
});

// 자막만 고치고 아직 다시 녹음하지 않은 줄 (재녹음 목록 — 녹음이 들어오면 여기서 지운다)
const REDUB = new Set([]);
const norm = t => String(t || '').replace(/<[^>]+>/g, '').replace(/[\s.,…!?~“”"'·—\-()]/g, '');
test('자막 글과 녹음 글이 같다 (재녹음 목록 제외)', () => {
  const bad = [];
  for (const [id, v] of Object.entries(VO)) { const m = man[v.audioId || id]; if (m && !m.nofile && v.text && norm(v.text) !== norm(m.text) && !REDUB.has(id)) bad.push(id); }
  for (const [k, v] of Object.entries(LINES)) for (const c of ['j', 's']) { const id = `l_${k}_${c}`, m = man[id]; if (m && !m.nofile && v[c] && norm(v[c]) !== norm(m.text) && !REDUB.has(id)) bad.push(id); }
  assert.deepEqual(bad, []);
});

test('혼잣말 더빙은 앞 목소리를 2.5초만 기다리고 버리지 않는다', () => {
  const src = fs.readFileSync(new URL('voice.js', R), 'utf8');
  assert.match(src, /story \? 15000 : 10000/);
  assert.match(src, /myShort !== shortReq/);
});

test('동행 반응 · 혼잣말 녹음(cp_*)은 지금 자막 글과 같고, 동행이 더빙을 부른다', async () => {
  const { REACTIONS, REMARKS } = await import('../companion.js');
  const cur = {};
  for (const [k, r] of Object.entries(REACTIONS)) { cur[`cp_r_${k}_s`] = r.s; cur[`cp_r_${k}_j`] = r.j; }
  for (const r of REMARKS) { cur[`cp_m_${r.id}_s`] = r.s; cur[`cp_m_${r.id}_j`] = r.j; }
  const ids = Object.keys(man).filter(id => id.startsWith('cp_'));
  assert.ok(ids.length >= 52);
  const undubbed = Object.keys(cur).filter(id => !man[id]);   // 자막만 나오는 동행 대사가 없어야 한다
  assert.deepEqual(undubbed, []);
  for (const id of ids) { assert.equal(man[id].text, cur[id], id); assert.equal(man[id].spk, id.endsWith('_j') ? 'jihun' : 'seoyeon', id); }
  const c = fs.readFileSync(new URL('companion.js', R), 'utf8'), g = fs.readFileSync(new URL('game.js', R), 'utf8');
  assert.match(c, /ctx\.voice\?\.\(`cp_r_/); assert.match(c, /ctx\.voice\?\.\(`cp_m_/); assert.match(g, /voice: id => \{ if \(lineInfo\(id\)\) speak\(id\); \}/);
});

test('출처 미상으로 뺀 효과음 샘플(flicker · heartbeat · wind · piano-c4)은 파일도 참조도 없다', () => {
  const gone = ['sfx-flicker', 'sfx-heartbeat', 'sfx-wind', 'sfx-piano-c4'];
  for (const n of gone) assert.equal(fs.existsSync(new URL(`assets/sfx/${n}.mp3`, R)), false, n);
  const re = new RegExp(gone.join('|'));
  for (const f of js) assert.doesNotMatch(fs.readFileSync(new URL(f, R), 'utf8').replace(/\/\/.*$/gm, ''), re, f);
  for (const f of fs.readdirSync(new URL('assets/sfx/', R)).filter(f => f.endsWith('.mp3'))) assert.ok(!gone.includes(f.replace('.mp3', '')), f);
});

test('audio.js 가 불러오는 효과음 샘플 파일이 모두 있다', () => {
  const a = fs.readFileSync(new URL('audio.js', R), 'utf8');
  const list = a.match(/\[([^\]]*)\]\.forEach\(name => loadVoice\(`assets\/sfx\//);
  assert.ok(list, '효과음 샘플 목록을 못 찾음');
  const names = [...list[1].matchAll(/'([\w-]+)'/g)].map(m => m[1]);
  assert.ok(names.length > 0);
  for (const n of new Set(names)) assert.ok(fs.existsSync(new URL(`assets/sfx/${n}.mp3`, R)), n);
});
