// 매점 앞 동쪽 재배치 (배치 감사 후속): 출입문 → 동편 대로 사이를 곧은 2m+ 통로로 비운다.
//   · 분리수거함 2개 (몸통 + 뚜껑): 정면 모서리 (68.5~69.5, 21.65~22.15 — 대로 20cm 침범) → 동쪽 벽 옆 (68.40~68.92, 19.98~21.00), 90° 돌림
//   · 동쪽 파라솔 (상판 · 우산 · 기둥 · 받침) + 의자 2개 (LOD0 · LOD1): z +1.05 → 상판 z 23.75~24.95
//   · 쌓아 둔 의자 4개 (통로 한가운데 66.3~67.0, 22.4~23.1): z +1.37 → 23.75~24.46
// GLB 를 Blender 없이 그대로 고친다 (위치 · 법선만, 나머지 바이트는 그대로). 원래 자리에 있는 덩어리만 옮기므로 두 번 돌려도 같다.
// 사용: node tools/store/move_yard_east.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const DIR = new URL('../../assets/models/store/', import.meta.url);
const O = { x: 63.5, z: 18 };   // GLB 좌표 + O = 게임 좌표
const E = .035;
const box = (x1, x2, z1, z2, y2 = 99) => ({ x1: x1 - E, x2: x2 + E, z1: z1 - E, z2: z2 + E, y2 });
const shift = dz => (p, n) => [[p[0], p[1], p[2] + dz], n];
// 게임 좌표 Ry(+90°): (dx, dz) → (dz, -dx) · 중심 c → c2
const turn = (c, c2) => (p, n) => [[c2.x + (p[2] - c.z), p[1], c2.z - (p[0] - c.x)], [n[2], n[1], -n[0]]];

const JOBS = {
  'store_yard.glb': [
    { name: 'bins', box: box(68.49, 69.51, 21.64, 22.16, .8), want: 4, f: turn({ x: 69.0, z: 21.9 }, { x: 68.66, z: 20.49 }) },
    { name: 'parasolE', box: box(67.10, 68.30, 22.70, 23.90), want: 7, f: shift(1.05) },
  ],
  'store_props.glb': [
    { name: 'chairE', box: box(68.07, 68.84, 23.30, 24.04), want: 68 + 36, f: shift(1.05) },
    { name: 'chairS', box: box(66.96, 67.70, 23.67, 24.45), want: 68 + 36, f: shift(1.05) },
    { name: 'stack', box: box(66.23, 66.99, 22.37, 23.09), want: 280 + 144, f: shift(1.37) },
  ],
};

for (const [file, jobs] of Object.entries(JOBS)) {
  const url = new URL(file, DIR), b = readFileSync(url), jl = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + jl).toString());
  const binOff = 20 + jl + 8, bin = b.subarray(binOff);
  const f32 = acc => { const a = j.accessors[acc], v = j.bufferViews[a.bufferView]; if (a.componentType !== 5126 || v.byteStride) throw Error('fmt ' + file); return new Float32Array(bin.buffer, bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0), a.count * 3); };
  const idx = acc => { const a = j.accessors[acc], v = j.bufferViews[a.bufferView], T = { 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }[a.componentType];
    return new T(bin.buffer.slice(bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0), bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0) + a.count * T.BYTES_PER_ELEMENT)); };
  const got = Object.fromEntries(jobs.map(k => [k.name, 0]));
  for (const nd of j.nodes) {
    if (nd.mesh == null) continue;
    if (nd.translation || nd.rotation || nd.scale || nd.matrix) throw Error('node transform ' + nd.name);
    for (const pr of j.meshes[nd.mesh].primitives) {
      const P = f32(pr.attributes.POSITION), N = pr.attributes.NORMAL != null ? f32(pr.attributes.NORMAL) : null, I = idx(pr.indices), n = P.length / 3;
      const par = Int32Array.from({ length: n }, (_, i) => i), fd = i => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; }, un = (a, c) => { a = fd(a); c = fd(c); if (a !== c) par[a] = c; };
      const key = new Map(); for (let i = 0; i < n; i++) { const k = P[i * 3].toFixed(4) + ',' + P[i * 3 + 1].toFixed(4) + ',' + P[i * 3 + 2].toFixed(4); if (key.has(k)) un(i, key.get(k)); else key.set(k, i); }
      for (let i = 0; i < I.length; i += 3) { un(I[i], I[i + 1]); un(I[i], I[i + 2]); }
      const C = new Map(); for (let i = 0; i < n; i++) { const r = fd(i); let c = C.get(r); if (!c) C.set(r, c = { mn: [1e9, 1e9, 1e9], mx: [-1e9, -1e9, -1e9], v: [] }); c.v.push(i); for (let k = 0; k < 3; k++) { c.mn[k] = Math.min(c.mn[k], P[i * 3 + k]); c.mx[k] = Math.max(c.mx[k], P[i * 3 + k]); } }
      let moved = false;
      for (const c of C.values()) {
        const x1 = c.mn[0] + O.x, x2 = c.mx[0] + O.x, z1 = c.mn[2] + O.z, z2 = c.mx[2] + O.z;
        const job = jobs.find(k => x1 >= k.box.x1 && x2 <= k.box.x2 && z1 >= k.box.z1 && z2 <= k.box.z2 && c.mx[1] <= k.box.y2);
        if (!job) continue;
        got[job.name]++; moved = true;
        for (const i of c.v) {
          const [p, nn] = job.f([P[i * 3] + O.x, P[i * 3 + 1], P[i * 3 + 2] + O.z], N ? [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]] : [0, 1, 0]);
          P[i * 3] = p[0] - O.x; P[i * 3 + 1] = p[1]; P[i * 3 + 2] = p[2] - O.z;
          if (N) { N[i * 3] = nn[0]; N[i * 3 + 1] = nn[1]; N[i * 3 + 2] = nn[2]; }
        }
      }
      if (moved) { const a = j.accessors[pr.attributes.POSITION]; a.min = [0, 1, 2].map(k => { let m = 1e9; for (let i = k; i < P.length; i += 3) m = Math.min(m, P[i]); return m; }); a.max = [0, 1, 2].map(k => { let m = -1e9; for (let i = k; i < P.length; i += 3) m = Math.max(m, P[i]); return m; }); }
    }
  }
  const done = jobs.every(k => got[k.name] === 0);
  if (done) { console.log(file, '이미 옮김 (원래 자리에 덩어리 없음)'); continue; }
  for (const k of jobs) if (got[k.name] !== k.want) throw Error(`${file} ${k.name}: ${got[k.name]} 덩어리 (예상 ${k.want}) — 아무것도 쓰지 않음`);
  let js = Buffer.from(JSON.stringify(j)); const pad = (4 - js.length % 4) % 4; js = Buffer.concat([js, Buffer.alloc(pad, 0x20)]);
  const head = Buffer.alloc(12), jh = Buffer.alloc(8); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); jh.writeUInt32LE(js.length, 0); jh.writeUInt32LE(0x4e4f534a, 4);
  const rest = b.subarray(20 + jl); head.writeUInt32LE(12 + 8 + js.length + rest.length, 8);
  writeFileSync(url, Buffer.concat([head, jh, js, rest]));
  console.log(file, JSON.stringify(got));
}
