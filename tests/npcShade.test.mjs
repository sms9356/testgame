// 인물 셰이더 V3 (v569): 끼우는 자리가 지금 three(r186) 조각에 있고, 펼친 결과가 문법상 온전하며, 낮음 · ?nochar3 는 셰이더를 건드리지 않는다
//   GLSL 컴파일은 하지 않는다 — 실제 컴파일은 ?shadercheck 로 본다. 작업 폴더에서: NPC_MOD · THREE_MOD · GAME_JS 로 불러올 곳을 바꾼다
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const THREE = await import(process.env.THREE_MOD || '../vendor/three.module.js');
// 가짜 캔버스: 캔버스마다 그린 순서를 적어 둔다 (눈 그림이 예전과 같은지 견주려고)
const canvas = () => { const cv = { width: 1, height: 1, style: {}, ops: [] }, st = {}, g = new Proxy(st, { get: (t, k) => k in t ? t[k] : (...a) => { if (/^(arc|drawImage|putImageData)$/.test(String(k))) cv.ops.push([k, k === 'putImageData' ? Buffer.from(a[0].data.buffer).toString('base64') : k === 'drawImage' ? a[0].ops : a.join(), st.fillStyle]); return /ImageData/.test(String(k)) ? { data: new Uint8ClampedArray((a[2] || a[0] || 1) * (a[3] || a[1] || 1) * 4), width: a[2] || a[0], height: a[3] || a[1] } : { width: 1, addColorStop() {} }; }, set: (t, k, v) => { t[k] = v; return true; } }); cv.getContext = () => g; return cv; };
globalThis.document ||= { createElement: canvas, createElementNS: () => ({ style: {}, addEventListener() {} }) };
const { createNPCVisuals } = await import(process.env.NPC_MOD || '../npcVisuals.js');
const PHYS = THREE.ShaderLib.physical, KINDS = { skin: 'Mina_Body', eye: 'Mina_Eyes', cloth: 'Mina_Suit' }, KEY = { skin: 'skinV3', eye: 'eyeV1', cloth: 'clothV1' }, MARK = { skin: 'RE_Direct_NpcSkin', eye: 'RE_Direct_NpcEye', cloth: 'uWeave.y * npcRib' };
const flatOps = t => t.image.ops.flatMap(o => o[0] === 'drawImage' ? o[1] : [o]), arcs = t => flatOps(t).filter(o => o[0] === 'arc').length;   // 베껴 온 그림은 원본이 그린 순서로 펼친다

function person() {
  const root = new THREE.Group(), bone = new THREE.Bone(); root.add(bone);
  for (const [n, mt] of [['Mina_Body', 'Mina_Skin'], ['Mina_Eyes', 'Mina_Eye'], ['Mina_Teeth', 'Mina_Teeth'], ['Mina_Suit', 'Mina_Uniform'], ['Mina_RibbonBow', 'Mina_Ribbon'], ['Mina_RibbonTail_L', 'Mina_RibbonT'], ['Mina_Hair', 'Mina_Hair']]) {
    const g = new THREE.BoxGeometry(.2, .2, .2).translate(0, 1.4, 0), c = g.attributes.position.count; if (/Ribbon/.test(n)) g.deleteAttribute('uv');
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(c * 4), 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Float32Array(c * 4).map((_, i) => i % 4 ? 0 : 1), 4));
    const o = new THREE.SkinnedMesh(g, new THREE.MeshStandardMaterial({ name: mt, map: /Ribbon/.test(n) ? null : new THREE.Texture() })); o.name = n; root.add(o); o.bind(new THREE.Skeleton([bone]));
  } return root;
}
function made(opt = {}) { const npc = createNPCVisuals({ THREE, GLTFLoader: class {}, ...opt }), m = person(); npc.enhanceCharacterMaterials(m, 'mina'); return { npc, mat: k => m.getObjectByName(KINDS[k] || k).material }; }
let OLD = null; const oldOne = () => OLD ||= made({ char3: false });   // 견줄 예전 모습은 한 번만 만든다 (노멀맵 계산이 1초 남짓)
function compile(mat) { const sh = { uniforms: {}, vertexShader: PHYS.vertexShader, fragmentShader: PHYS.fragmentShader }; mat.onBeforeCompile(sh, null); return sh; }

// three 와 같은 순서(조각 펼치기 → 등 수 → 고리 풀기) 뒤에 #if 를 계산해 실제로 남는 글자만 돌려준다
const N = { NUM_SUN_LIGHTS: 0, NUM_SUN_LIGHT_SHADOWS: 0, NUM_DIR_LIGHTS: 1, NUM_DIR_LIGHT_SHADOWS: 1, NUM_POINT_LIGHTS: 3, NUM_POINT_LIGHT_SHADOWS: 0, NUM_SPOT_LIGHTS: 2, NUM_SPOT_LIGHT_SHADOWS: 1, NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS: 1, NUM_SPOT_LIGHT_MAPS: 1, NUM_SPOT_LIGHT_COORDS: 1, NUM_RECT_AREA_LIGHTS: 0, NUM_HEMI_LIGHTS: 1, NUM_CLIPPING_PLANES: 0, UNION_CLIPPING_PLANES: 0 };
const LIGHTS = N.NUM_DIR_LIGHTS + N.NUM_POINT_LIGHTS + N.NUM_SPOT_LIGHTS;
const expand = s => { for (let i = 0; i < 9 && /^[ \t]*#include +<[\w./]+>/m.test(s); i++) s = s.replace(/^[ \t]*#include +<([\w./]+)>/gm, (_, k) => { assert.ok(THREE.ShaderChunk[k] !== undefined, '없는 조각 ' + k); return THREE.ShaderChunk[k]; }); return s; };
function preprocess(src, defs) {
  let s = expand(src).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  for (const k of Object.keys(N).sort((a, b) => b.length - a.length)) s = s.replace(new RegExp('\\b' + k + '\\b', 'g'), N[k]);
  s = s.replace(/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g, (_, a, b, body) => { let r = ''; for (let i = +a; i < +b; i++) r += body.replace(/\[\s*i\s*\]/g, '[ ' + i + ' ]').replace(/UNROLLED_LOOP_INDEX/g, i); return r; });
  const D = new Map(Object.entries(defs)), out = [], st = [], live = () => st.every(x => x.on);
  const val = e => { let v = e.replace(/defined\s*\(\s*(\w+)\s*\)/g, (_, k) => D.has(k) ? '1' : '0').replace(/defined\s+(\w+)/g, (_, k) => D.has(k) ? '1' : '0'); for (let i = 0; i < 6; i++) v = v.replace(/\b[A-Za-z_]\w*\b/g, k => D.has(k) ? '(' + (D.get(k) || 0) + ')' : '0'); return !!Function('return (' + v + ')')(); };
  for (const l of s.split('\n')) {
    const m = l.match(/^\s*#\s*(\w+)\s*(.*)$/);
    if (!m) { if (live()) out.push(l.replace(/\bRE_Direct\b/g, () => D.get('RE_Direct') || 'RE_Direct')); continue; }
    const [, d, r] = m;
    if (d === 'if' || d === 'ifdef' || d === 'ifndef') { const on = live() && (d === 'if' ? val(r) : D.has(r.trim()) === (d === 'ifdef')); st.push({ on, hit: on, up: live() }); }
    else if (d === 'elif') { const t = st.at(-1); t.on = t.up && !t.hit && val(r); t.hit ||= t.on; }
    else if (d === 'else') { const t = st.at(-1); t.on = t.up && !t.hit; t.hit = true; }
    else if (d === 'endif') { assert.ok(st.pop(), '#endif 짝'); }
    else if (live() && d === 'define') { const q = r.match(/^(\w+)(\([^)]*\))?\s*(.*)$/); D.set(q[1], q[3].trim()); }
    else if (live() && d === 'undef') D.delete(r.trim());
  }
  assert.equal(st.length, 0, '#if 짝'); return out.join('\n');
}
const BASE = { PHYSICAL: '', USE_MAP: '', USE_UV: '', USE_NORMALMAP: '', USE_NORMALMAP_TANGENTSPACE: '', USE_ENVMAP: '', ENVMAP_TYPE_CUBE_UV: '', USE_SHADOWMAP: '', SHADOWMAP_TYPE_PCF: '', USE_SKINNING: '', USE_FOG: '', DOUBLE_SIDED: '', HIGH_PRECISION: '' };
const DEFS = { skin: { ...BASE, USE_SHEEN: '' }, eye: (({ USE_NORMALMAP, USE_NORMALMAP_TANGENTSPACE, ...r }) => ({ ...r, USE_CLEARCOAT: '' }))(BASE), cloth: { ...BASE, USE_SHEEN: '' } };
function balanced(s, tag) { const st = [], P = { ')': '(', ']': '[', '}': '{' }; for (const c of s) { if ('([{'.includes(c)) st.push(c); else if (P[c]) assert.equal(st.pop(), P[c], tag); } assert.equal(st.length, 0, tag); }

test('처음과 낮음 · igpu · WebGPU: 셰이더 글자와 키가 예전 그대로다', () => {
  const { npc, mat } = made(), old = oldOne();
  const same = why => { for (const k in KINDS) { const a = compile(mat(k)), b = compile(old.mat(k)); assert.equal(a.fragmentShader, b.fragmentShader, why + k); assert.equal(a.vertexShader, b.vertexShader, why + k); assert.equal(mat(k).customProgramCacheKey(), old.mat(k).customProgramCacheKey(), why + k); }
    const e = mat('eye').map, o = old.mat('eye').map; assert.equal(arcs(e), 2, why + '눈 하이라이트 그림'); assert.deepEqual(flatOps(e), flatOps(o), why + '눈 그림'); for (const p of ['flipY', 'anisotropy', 'colorSpace', 'wrapS', 'minFilter', 'channel']) assert.equal(e[p], o[p], why + p); };
  same('처음 '); npc.setQuality('low'); same('자동 낮음 '); npc.setQuality('low', { fixed: true }); same('낮음 '); npc.setQuality('mid'); npc.setQuality('igpu'); same('igpu '); npc.setQuality('mid'); npc.setQuality('high', { webgpu: true }); same('webgpu ');
  for (const k of ['eye', 'cloth']) assert.equal(compile(mat(k)).fragmentShader, PHYS.fragmentShader, k);
});
test('?nochar3: 어느 등급에서도 바뀌지 않고, 눈의 옛 하이라이트 그림만 되돌아온다', () => {
  const { npc, mat } = made({ char3: false }), eye0 = mat('eye').map; assert.equal(arcs(eye0), 2);
  for (const q of ['low', 'mid', 'high', 'ultra']) { assert.equal(npc.setQuality(q), 0); for (const k of ['eye', 'cloth']) assert.ok(!Object.hasOwn(mat(k), 'onBeforeCompile'), k); const f = compile(mat('skin')).fragmentShader; assert.doesNotMatch(f, /npc|uCQ/); assert.equal(mat('skin').customProgramCacheKey(), 'skinScatterFace3'); assert.equal(mat('eye').map, eye0); }
  npc.warmAs('high')(); assert.equal(mat('skin').customProgramCacheKey(), 'skinScatterFace3');
});
test('눈 그림: 각막 셰이더가 켜질 때만 그려 넣은 하이라이트를 뺀다 · 그림만 바꾸고 셰이더는 다시 만들지 않는다', () => {
  const { npc, mat } = made(), m = mat('eye'), lit = m.map; npc.setQuality('mid'); const clean = m.map; assert.notEqual(clean, lit); assert.equal(arcs(clean), 0); assert.deepEqual(flatOps(clean), flatOps(lit).slice(0, 1), '하이라이트 말고는 같은 그림');
  npc.setQuality('high'); assert.equal(m.map, clean); const v = m.version; npc.setQuality('low'); assert.equal(m.map, lit); assert.equal(m.version, v); npc.setQuality('mid'); assert.equal(m.map, clean); assert.equal(m.version, v);
  const late = person(); npc.enhanceCharacterMaterials(late, 'seoyeon'); assert.equal(late.getObjectByName('Mina_Eyes').material.map, clean, '켜진 뒤에 온 사람'); npc.setQuality('low', { fixed: true }); assert.equal(late.getObjectByName('Mina_Eyes').material.map, lit);
  const b = made(); b.npc.setQuality('mid'); const n2 = person(); b.npc.enhanceCharacterMaterials(n2, 'jihun'); b.npc.setQuality('low'); assert.equal(arcs(n2.getObjectByName('Mina_Eyes').material.map), 2);
});
test('바꿔 끼우는 자리가 모두 r186 물리 셰이더에 있다', () => {
  const { npc, mat } = made(); npc.setQuality('high'); const seen = new Set(), rep = String.prototype.replace;
  String.prototype.replace = function (a, b) { if (typeof a === 'string' && /^#include </.test(a)) { seen.add(a); if (!String(this).includes(a)) seen.add('없음 ' + a); } return rep.call(this, a, b); };
  try { for (const k in KINDS) compile(mat(k)); compile(mat('Mina_RibbonTail_L')); } finally { String.prototype.replace = rep; }
  assert.ok(seen.size >= 9, [...seen].join()); for (const a of seen) { assert.ok(!a.startsWith('없음'), a); assert.ok((PHYS.fragmentShader + PHYS.vertexShader).includes(a), a); assert.ok(THREE.ShaderChunk[a.slice(10, -1)], a); }
});
test('켜면 코드가 들어가고, 펼친 뒤 괄호 · 선언 · 유니폼이 온전하다', () => {
  const { npc, mat } = made(); assert.equal(npc.setQuality('mid'), 1);
  for (const v of Object.values(THREE.ShaderChunk)) assert.doesNotMatch(v, /\bnpc[A-Z0-9]|\bu(CQ|Sss|Lobe|Eye|Weave)\b/);   // three 이름과 겹치지 않는다
  for (const k in KINDS) {
    const sh = compile(mat(k)), src = preprocess(sh.fragmentShader, DEFS[k]); assert.ok(sh.fragmentShader.includes(MARK[k]), k); balanced(src, k); balanced(preprocess(sh.vertexShader, DEFS[k]), k + ' vertex');
    for (const m of src.matchAll(/\buniform\s+\w+\s+(u[A-Z]\w*)\s*;/g)) assert.ok(sh.uniforms[m[1]], k + ' 유니폼 ' + m[1]);
    for (const id of new Set(src.match(/\b(npc[A-Z]\w*|u(CQ|Sss|Lobe|Eye|Weave|Face|Mouth|Cheek|Warm)|vBindP|fLip)\b/g))) {   // 처음 나온 곳이 선언이어야 한다
      const at = src.search(new RegExp('\\b' + id + '\\b')), stmt = src.slice(Math.max(src.lastIndexOf(';', at), src.lastIndexOf('{', at), src.lastIndexOf('}', at)) + 1, at); assert.match(stmt, /^\s*((uniform|varying)\s+)?(float|vec[234]|PhysicalMaterial)\s/, k + ' 선언 없이 쓰임: ' + id); }
    // main 바로 아래(깊이 1)에서 같은 이름을 두 번 선언하지 않는다
    const main = src.slice(src.indexOf('void main()')), top = []; let d = 0, flat = ''; for (const c of main) { if (c === '{') d++; if (d === 1 && c !== '{') flat += c; if (c === '}') { d--; if (d === 1) flat += ';'; } }
    for (const m of flat.matchAll(/(?:^|;)\s*(?:float|int|bool|vec[234]|mat[34]|\w+Light|PhysicalMaterial|\w+Shadow)\s+(\w+)\s*[=;]/g)) top.push(m[1]); assert.ok(top.length > 10); assert.equal(new Set(top).size, top.length, k + ' 중복 선언 ' + top.filter((x, i) => top.indexOf(x) !== i));
    const calls = (main.match(/\bRE_Direct_\w+\s*\(/g) || []), want = k === 'cloth' ? 'RE_Direct_Physical' : MARK[k]; assert.equal(calls.length, LIGHTS); for (const c of calls) assert.ok(c.startsWith(want), c);   // 등마다 바뀐 함수를 부른다
  }
});
test('더하는 빛은 모두 받은 빛에 곱해진다: 빛이 0 이면 0', () => {
  const { npc, mat } = made(); npc.setQuality('high');
  for (const k of ['skin', 'eye']) { const f = compile(mat(k)).fragmentShader, b = f.slice(f.indexOf('void ' + MARK[k]), f.indexOf('#undef RE_Direct')); assert.match(b, /if \( uCQ > 0\.5 && max3\( directLight\.color \) > 0\.0 \) \{/);
    for (const l of b.split('\n').filter(l => /reflectedLight\.directDiffuse =|vec3 npcTight =|vec3 npcWet =/.test(l))) assert.match(l, /\* directLight\.color \*/, l); assert.doesNotMatch(b, /totalEmissiveRadiance|indirect\w+ \+=/); }
  assert.doesNotMatch(compile(mat('cloth')).fragmentShader, /(directDiffuse|directSpecular|totalEmissiveRadiance|outgoingLight) \+= [^;]*(npc|uWeave)/);
});
test('재질 종류마다 새 키는 하나 · 등급은 유니폼만 바꾼다', () => {
  const { npc, mat } = made(), keys = () => Object.keys(KINDS).map(k => mat(k).customProgramCacheKey()); npc.setQuality('mid'); assert.deepEqual(keys(), Object.values(KEY));
  const v = mat('skin').version, u = compile(mat('skin')).uniforms.uCQ; assert.equal(u.value, 1); npc.setQuality('high'); assert.equal(u.value, 2); npc.setQuality('ultra'); assert.equal(u.value, 2); npc.setQuality('low'); assert.equal(u.value, 0);
  assert.deepEqual(keys(), Object.values(KEY)); assert.equal(mat('skin').version, v, '미리 만들지 못한 자동 조정은 다시 컴파일하지 않는다'); npc.setQuality('low', { fixed: true }); assert.ok(mat('skin').version > v);
  const a = Object.keys(compile(mat('skin')).uniforms).sort(); npc.setQuality('mid'); assert.deepEqual(Object.keys(compile(mat('skin')).uniforms).sort(), a, '켜짐 · 꺼짐의 유니폼 표가 같다');
});
test('자동 낮음: 예전 셰이더를 미리 만들어 두었으면(warmAs) 그것으로 갈아끼운다 → 비용 0', () => {
  const { npc, mat } = made(), old = oldOne(), key = () => mat('skin').customProgramCacheKey(); npc.setQuality('mid'); const v = mat('skin').version;
  let back = npc.warmAs('low'); assert.equal(key(), 'skinScatterFace3'); assert.equal(compile(mat('skin')).fragmentShader, compile(old.mat('skin')).fragmentShader); back(); assert.equal(key(), 'skinV3', '준비하는 동안 화면은 V3 그대로'); assert.equal(mat('skin').version, v);
  npc.setQuality('low'); for (const k in KINDS) { assert.equal(mat(k).customProgramCacheKey(), old.mat(k).customProgramCacheKey()); assert.equal(compile(mat(k)).fragmentShader, compile(old.mat(k)).fragmentShader); } assert.ok(mat('skin').version > v);
  back = npc.warmAs('mid'); assert.equal(key(), 'skinV3'); back(); assert.equal(key(), 'skinScatterFace3'); npc.setQuality('mid'); assert.equal(key(), 'skinV3'); npc.setQuality('low'); assert.equal(key(), 'skinV3', '준비 표시는 한 번만 쓴다');
  npc.warmAs('high', { webgpu: true })(); npc.setQuality('low', { fixed: true }); npc.warmAs('high', { webgpu: true }); assert.equal(key(), 'skinScatterFace3');
});
test('uCQ = 0: 끼운 계산은 모두 uCQ 분기 안에 있다', () => {
  const { npc, mat } = made(), old = oldOne(); npc.setQuality('high');
  for (const k in KINDS) {
    let f = compile(mat(k)).fragmentShader; for (let i; (i = f.search(/if \( uCQ > 0\.5[^{;]*\{/)) >= 0;) { let j = f.indexOf('{', i), d = 0; do { if (f[j] === '{') d++; if (f[j] === '}') d--; j++; } while (d); f = f.slice(0, i) + f.slice(j); }
    f = f.replace(/if \( uCQ > 0\.5 \) [^;{]+;/g, '');
    const was = new Set(compile(old.mat(k)).fragmentShader.split('\n').map(l => l.trim())), rest = f.split('\n').map(l => l.trim()).filter(l => l && !was.has(l) && !l.startsWith('#') && l !== '}');
    for (const l of rest) assert.ok(/^(uniform |vec3 npcSoftN = vec3|void RE_Direct_Npc|RE_Direct_Physical\(|vec3 npc[SC]0 = [\w.]+;$)/.test(l) || (/ - npcAdd, lw\)/.test(l) && was.has(l.replace(' - npcAdd', ''))), k + ' 분기 밖: ' + l);
  }
});
test('피부 번짐: 셰이더 식 그대로 셈해 받은 빛보다 밝지 않고, 경계에 빨간 띠가 서지 않는다', () => {
  const { npc, mat } = made(); npc.setQuality('high'); const sh = compile(mat('skin')), f = sh.fragmentShader, s = sh.uniforms.uSss.value, W = [s.x, s.y, s.z];
  const ex = n => { const m = f.match(new RegExp('vec3 ' + n + ' = ([^;]+);')); assert.ok(m, n); return m[1]; }, wrapOf = Function('npcX', 'npcW', 'clamp', 'max', 'vec3', 'const npcT = ' + ex('npcT') + '; return ' + ex('npcWrap'));   // 색마다 따로 노는 식이라 한 색씩 숫자로 셈한다
  const wrap = (x, w) => wrapOf(x, w, (v, a, b) => Math.min(b, Math.max(a, v)), Math.max, v => v);
  for (const k of [1, s.w]) for (const w0 of W) { const w = w0 * k; let E = 0, last = 0; const n = 20000; for (let i = 0; i < n; i++) E += wrap(-1 + 2 * (i + .5) / n, w) * 2 / n; assert.ok(Math.abs(E - .5) < 1e-4, '공 전체에서 램버트와 같은 빛 ' + E);
    assert.equal(wrap(-w - .001, w), 0); for (let x = -1; x <= 1; x += .001) { const v = wrap(x, w); assert.ok(v >= last - 1e-12 && v - last < .0011, '끊김 없이 는다 ' + x); last = v; } assert.ok(wrap(1, w) > .96); }
  const A = [.6, .35, .26], rg = x => (wrap(x, W[0]) * A[0]) / (wrap(x, W[1]) * A[1]); assert.ok(rg(0) < 2.6, 'R/G ' + rg(0)); assert.ok(rg(-.1) < 3.2, 'R/G ' + rg(-.1)); assert.ok(wrap(-.2, W[0]) < .012, '붉은 끝은 거의 어둡다');
  assert.match(f, /dot\(reflectedLight\.directDiffuse \+ reflectedLight\.indirectDiffuse - npcAdd, lw\)/, '온기는 번짐을 두 번 세지 않는다');
  const e = compile(mat('eye')); assert.match(e.fragmentShader, /npcC0 \+ mix\( clearcoatSpecularDirect - npcC0, npcWet, uEye\.w \) \* npcLid;/); assert.ok(e.uniforms.uEye.value.w > 0 && e.uniforms.uEye.value.w <= .5);
});
const GAME = process.env.GAME_JS || new URL('../game.js', import.meta.url);
test('game.js 가 품질을 넘긴다 (빠지면 V3 는 한 번도 켜지지 않는다)', { skip: !fs.existsSync(GAME) && 'game.js 가 옆에 없다 (작업 폴더)' }, () => {
  const g = fs.readFileSync(GAME, 'utf8'), a = g.slice(g.indexOf('function applyQuality(q)'), g.indexOf('let qPending = null'));
  assert.match(a, /npcVisuals\.setQuality\(ig \? 'igpu' : q, \{ fixed: SET\.quality !== 'auto', webgpu: !!ENGINE\.webgpu \}\);/); const w = g.slice(g.indexOf('let qPending = null'), g.indexOf('function perfTick(dt)')); assert.match(w, /npcVisuals\.warmAs\(f\.to\)/);
});
test('흔들리는 리본(sway2)과 겹쳐도 둘 다 산다 · uv 없는 리본은 결을 넣지 않는다', async () => {
  const model = person(); class L { loadAsync() { return Promise.resolve({ scene: model, animations: [] }); } } const npc = createNPCVisuals({ THREE, GLTFLoader: L }), r = await npc.load('mina', new THREE.Group()); assert.ok(r.ok, r.error); npc.setQuality('mid');
  const m = model.getObjectByName('Mina_RibbonTail_L').material, sh = compile(m); assert.equal(m.customProgramCacheKey(), 'clothV1sway2'); assert.match(sh.vertexShader, /uSwayP/); assert.match(sh.fragmentShader, /uWeave/); assert.equal(sh.uniforms.uWeave.value.x, 0);
  const w = compile(model.getObjectByName('Mina_Suit').material).uniforms.uWeave.value.x, rp = model.getObjectByName('Mina_Suit').material.normalMap.repeat.x; assert.ok(Math.abs(w * rp - .2 / .0032) < 1e-3, 'uv 1 = 20cm 상자 → 3.2mm 골 ' + w);
});
