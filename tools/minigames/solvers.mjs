// 놀이마다 '진짜 입력 이벤트로 이기는 법' — 키보드 · 마우스를 사람처럼 누른다 (MG.win 같은 지름길은 쓰지 않는다)
const same = (a, b) => a === b, mask = m => m & 15, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// 3×3 밀기: 완성에서 거꾸로 모두 펼친 표
let SL = null;
export function slideTable() {
  if (SL) return SL; const goal = '012345678', prev = new Map([[goal, null]]), q = [goal];
  for (let h = 0; h < q.length; h++) { const s = q[h], e = s.indexOf('8'); for (const j of [e - 3, e + 3, e % 3 ? e - 1 : -1, (e + 1) % 3 ? e + 1 : -1]) { if (j < 0 || j > 8) continue; const a = s.split(''); a[e] = a[j]; a[j] = '8'; const n = a.join(''); if (!prev.has(n)) { prev.set(n, s); q.push(n); } } }
  return SL = prev;
}
// 풀다가 먼저 이어지면(그 순간 이긴다) 키가 더는 듣지 않으므로 횟수를 정해 둔다
const moveTo = (env, cur, y, x) => { for (let k = 0; k < 9 && cur.y !== y; k++) env.tap(cur.y < y ? 'ArrowDown' : 'ArrowUp'); for (let k = 0; k < 9 && cur.x !== x; k++) env.tap(cur.x < x ? 'ArrowRight' : 'ArrowLeft'); };
export const grid = (env, H) => { // 칸을 돌려 맞추는 배선 · 배관
  for (let y = 0; y < H.R; y++) for (let x = 0; x < H.C; x++) { moveTo(env, H.cur, y, x);
    for (let k = 0; k < 4 && H.grid[y][x] !== H.sol[y][x]; k++) env.tap('Space'); } };
export function ringPath(off, target, N) { const k = o => o.join(), from = new Map([[k(off), null]]), q = [off], turn = (o, i, d) => { o = o.slice(); o[i] = (o[i] + d + N) % N; if (i === 2) o[1] = (o[1] + d + N) % N; if (i === 0) o[2] = (o[2] - d + N) % N; return o; };
  for (let h = 0; h < q.length; h++) { const c = q[h]; if (k(c) === target.join()) { const out = []; for (let n = k(c); from.get(n); n = from.get(n)[0]) out.unshift(from.get(n).slice(1)); return out; } for (let i = 0; i < 3; i++) for (const d of [1, -1]) { const n = turn(c, i, d); if (!from.has(k(n))) { from.set(k(n), [k(c), i, d]); q.push(n); } } } return null; }
export function fusePress(on) { // 16~25칸 뒤집기: 첫 줄을 모두 넣어 보고 아래로 쫓아 내려간다 → 가장 적게 누르는 답
  const N = on.length; let best = null;
  for (let m = 0; m < 1 << N; m++) { const g = on.map(r => r.map(v => v ? 0 : 1)), out = [], hit = (y, x) => { out.push([y, x]); [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => { if (g[y + a] && g[y + a][x + b] !== undefined) g[y + a][x + b] ^= 1; }); };
    for (let x = 0; x < N; x++) if (m >> x & 1) hit(0, x); for (let y = 1; y < N; y++) for (let x = 0; x < N; x++) if (g[y - 1][x]) hit(y, x); if (g[N - 1].every(v => !v) && (!best || out.length < best.length)) best = out; }
  return best; }
export function valvePath(psi) { const S = [[12, -7, 0], [-4, 11, -8], [-6, 0, 13]], ok = p => p.every(v => v >= 42 && v <= 58), k = p => p.join(), from = new Map([[k(psi), null]]), q = [psi];
  for (let h = 0; h < q.length; h++) { const c = q[h]; if (ok(c)) { const out = []; for (let n = k(c); from.get(n); n = from.get(n)[0]) out.unshift(from.get(n).slice(1)); return out; } S.forEach((v, i) => [1, -1].forEach(d => { const n = c.map((a, j) => clamp(a + v[j] * d, 10, 90)); if (!from.has(k(n))) { from.set(k(n), [k(c), i, d]); q.push(n); } })); } return null; }
export function mazePath(wall, a, b) { const k = p => p.join(), from = new Map([[k(a), null]]), q = [a]; for (let h = 0; h < q.length; h++) { const c = q[h]; if (k(c) === k(b)) { const out = []; for (let n = c; n; n = from.get(k(n))) out.unshift(n); return out; } for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = [c[0] + dx, c[1] + dy]; if (wall[n[1]] && wall[n[1]][n[0]] === 0 && !from.has(k(n))) { from.set(k(n), c); q.push(n); } } } return null; }
const until = (env, fps, fn, max = 20000, dt = 0) => { const s = dt || 1000 / fps; for (let t = 0; t < max; t += s) { if (fn()) return true; env.step(s, fps); } return false; };
const holdTo = (env, fps, get, target, tol, lo, hi) => { const d = target - get(); if (Math.abs(d) <= tol) return; const c = d > 0 ? hi : lo; env.key(c); until(env, fps, () => d > 0 ? get() >= target - tol : get() <= target + tol, 8000); env.keyUp(c); };

export const SOLVE = {
  lockpick(env, st, fps) { const H = env.MG.lp, at = i => { for (let k = 0; k < 6; k++) env.tap('KeyA'); for (let k = 0; k < i; k++) env.tap('KeyD'); }; for (const i of H.order) { at(i); env.step(300, fps); env.key('Space'); until(env, fps, () => H.set[i], 6000); env.keyUp('Space'); env.step(300, fps); } },
  dial(env, st, fps, o) { const code = o.code; if (code.length % 2) { for (const d of code) env.tap('Digit' + d); env.tap('Enter'); return; } for (let i = 0; i < code.length; i += 2) { env.tap('Digit' + code[i]); env.tap('Digit' + code[i + 1]); env.tap('Space'); } env.tap('Enter'); },
  circuit(env) { grid(env, env.MG.ci); }, pipes(env) { grid(env, env.MG.pp); },
  piano(env, st, fps, o) { o.melody.forEach(n => { env.tap('Digit' + (n + 1)); env.step(250, fps); }); },
  slide(env, st, fps) { const T = slideTable(); let s = env.MG.sl.t.join(''); while (T.get(s)) { const n = T.get(s), e = s.indexOf('8'), t = n.indexOf('8'); env.tap(t === e + 3 ? 'ArrowUp' : t === e - 3 ? 'ArrowDown' : t === e + 1 ? 'ArrowLeft' : 'ArrowRight'); const now = env.MG.sl.t.join(''); if (now !== n) throw new Error('밀기 방향이 다르다 ' + s + ' → ' + now); s = now; env.step(30, fps); } },
  fishing(env, st, fps) { const H = env.MG.fh, down = new Set(), set = (c, on) => { if (on && !down.has(c)) { down.add(c); env.key(c); } if (!on && down.has(c)) { down.delete(c); env.keyUp(c); } };
    until(env, fps, () => { if (st.done) return true; if (H.hooked) { ['KeyA', 'KeyD', 'KeyW', 'KeyS'].forEach(c => set(c, false)); set('Space', down.has('Space') ? H.tension < .8 : H.tension < .25); return false; } set('Space', false);
      const s = H.s, L = Math.hypot(s.rx - s.AX, s.ry - s.AY), a = Math.atan2(s.rx - s.AX, s.ry - s.AY), u = (a - s.ang) * 6 - s.av * 3; set('KeyW', s.len > L + 3); set('KeyS', s.len < L - 3); set('KeyD', u > .25); set('KeyA', u < -.25); return false; }, 90000); [...down].forEach(c => set(c, false)); },
  order(env) { const H = env.MG.od; let kc = 0; const go = i => { while (kc < i) { env.tap('ArrowDown'); kc++; } while (kc > i) { env.tap('ArrowUp'); kc--; } }; for (let i = 0; i < H.cur.length; i++) { const j = H.cur.indexOf(i); if (j !== i) { go(i); env.tap('Space'); go(j); env.tap('Space'); } } env.tap('Enter'); },
  memory(env, st, fps) { const D = env.MG.mm.deck, cols = D.length > 12 ? 5 : 4; let kc = 0; const go = i => { for (let k = 0; k < 20; k++) env.tap('ArrowLeft'); kc = 0; while (kc < i) { env.tap('ArrowRight'); kc++; } env.tap('Space'); }; for (let i = 0; i < D.length; i++) if (!D[i].done) { const j = D.findIndex((d, k) => k > i && d.ic === D[i].ic); go(i); env.step(200, fps); go(j); env.step(200, fps); } },
  tune(env, st, fps) { const s = () => env.MG.tn.s; holdTo(env, fps, () => s().f, s().targetF, .006, 'KeyA', 'KeyD'); holdTo(env, fps, () => s().gain, s().targetG, .02, 'KeyS', 'KeyW'); env.tap('Space'); },
  simon(env, st, fps) { const H = env.MG.sm; until(env, fps, () => { if (st.done) return true; if (!H.busy) { const q = H.seq; q.forEach((v, i) => { env.tap('Digit' + (v + 1)); env.step(180, fps); }); } return false; }, 60000, 100); },
  timing(env, st, fps) { const H = env.MG.tm; until(env, fps, () => { if (st.done) return true; if (Math.abs(H.pos - H.zone) < H.w * .4) { env.tap('Space'); env.step(400, fps); } return false; }, 30000); },
  ouija(env, st, fps) { env.tap('Digit1'); env.step(3000, fps); env.key('Space'); until(env, fps, () => st.done, 30000); env.keyUp('Space'); },
  maze(env, st, fps, o, log) { const H = env.MG.mz, down = new Set(), set = (c, on) => { if (on && !down.has(c)) { down.add(c); env.key(c); } if (!on && down.has(c)) { down.delete(c); env.keyUp(c); } };
    until(env, fps, () => { if (st.done) return true; const me = [H.pl.x | 0, H.pl.y | 0], to = H.has ? H.exit : H.key, p = mazePath(H.wall, me, to); if (!p) throw new Error('길이 없다'); const n = p[1] || p[0], ex = n[0] + .5 - H.pl.x, ey = n[1] + .5 - H.pl.y, near = Math.hypot(H.gh.x - H.pl.x, H.gh.y - H.pl.y) < 6.2;
      set('ShiftLeft', near); const ax = Math.abs(ex) > .06, ay = Math.abs(ey) > .06; set('KeyD', ax && ex > 0); set('KeyA', ax && ex < 0); set('KeyS', ay && ey > 0); set('KeyW', ay && ey < 0); return false; }, 120000, 1000 / Math.max(fps, 60)); [...down].forEach(c => set(c, false)); },
  rings(env, st, fps) { const H = env.MG.rg; ringPath(H.off, H.target, H.N).forEach(([i, d]) => { env.tap('Digit' + (i + 1)); env.tap(d > 0 ? 'ArrowRight' : 'ArrowLeft'); env.step(60, fps); }); },
  fuse(env, st, fps) { const H = env.MG.fu; fusePress(H.on).forEach(([y, x]) => { moveTo(env, H.cur, y, x); env.tap('Space'); env.step(60, fps); }); },
  oscilloscope(env, st, fps) { const s = () => env.MG.os.s; holdTo(env, fps, () => s().uf, s().tf, .05, 'KeyA', 'KeyD'); holdTo(env, fps, () => s().ua, s().ta, 2, 'KeyS', 'KeyW'); holdTo(env, fps, () => s().up, s().tp, .1, 'KeyQ', 'KeyE'); env.step(1500, fps); },
  chemMix(env, st, fps) { const s = () => env.MG.cx.s; for (let k = 0; k < 40; k++) { const { ph, temp } = s(); if (ph >= 7 && ph <= 7.4 && temp <= 40) break; env.tap(temp > 60 || (temp > 40 && Math.abs(ph - 7.2) < .5) || Math.abs(ph - 7.2) < .35 ? 'Digit3' : ph > 7.2 ? 'Digit1' : 'Digit2'); env.step(250, fps); } env.tap('Space'); },
  hoopShot(env, st, fps) { let good = 0; const H = env.MG.hp; for (let i = 0; i < 60 && !st.done; i++) { const T = good || 250 + (i * 37) % 900, g0 = H.s.goals; env.key('Space'); env.step(T, fps); env.keyUp('Space'); until(env, fps, () => st.done || !H.s.ball, 6000); if (H.s.goals > g0) good = T; else if (good === T) good = 0; env.step(120, fps); } },
  filmFocus(env, st, fps) { const s = () => env.MG.ff.s; holdTo(env, fps, () => s().uf, s().tf, .02, 'KeyA', 'KeyD'); holdTo(env, fps, () => s().ut, s().tt, .02, 'KeyW', 'KeyS'); env.tap('Space'); },
  valveBalance(env, st, fps) { valvePath(env.MG.vb.psi).forEach(([i, d]) => { env.tap(d > 0 ? 'Digit' + (i + 1) : ['KeyQ', 'KeyW', 'KeyE'][i]); env.step(80, fps); }); env.tap('Space'); },
  stampApprove(env, st, fps) { env.tap('KeyF'); env.tap('KeyS'); env.tap('KeyS'); env.tap('KeyF'); env.tap('KeyS'); env.tap('KeyF'); for (let k = 0; k < 4; k++) env.tap('KeyD'); env.tap('KeyE'); env.key('Space'); env.step(780, fps); env.keyUp('Space'); },
  omrGrade(env, st, fps) { const ans = [3, 1, 5, 2, 4], marks = [[2], [1], [4], [5], [4]]; for (let k = 0; k < 6; k++) env.tap('KeyD'); let q = 0, c = 2; const go = (Q, C) => { while (q < Q) { env.tap('ArrowDown'); q++; } while (q > Q) { env.tap('ArrowUp'); q--; } while (c < C) { env.tap('ArrowRight'); c++; } while (c > C) { env.tap('ArrowLeft'); c--; } }; ans.forEach((a, i) => { if (marks[i][0] === a) return; env.tap('Digit1'); go(i, marks[i][0]); env.tap('KeyF'); env.tap('Digit2'); go(i, a); env.tap('KeyF'); }); env.tap('Space'); env.step(3000, fps); },
  timetableRestore(env) { for (let i = 0; i < 4; i++) { env.tap('Digit' + (i + 1)); if (i) env.tap('KeyS'); env.tap('KeyF'); } env.tap('Space'); },
  libraryCatalog(env, st, fps) { const cv = env.doc.querySelector('canvas.mgCanvas:not([data-own3d])'), B = env.MG.lc.books, ORD = [100, 300, 400, 800, 900]; ORD.forEach((v, i) => { const j = B.findIndex(b => b.code === v); if (j !== i) { env.click(cv, 60 + i * 88, 100); env.click(cv, 60 + j * 88, 100); } }); B.forEach((b, i) => { while (b.tagLv < 1) env.click(cv, 46 + i * 88 + 50, 230); while (b.tagLv > 1) env.click(cv, 46 + i * 88 + 15, 230); }); env.click(cv, 200, 300); },
  cassetteSplice(env, st, fps) { for (let k = 0; k < 3; k++) { env.tap('KeyF'); env.step(200, fps); } const s = () => env.MG.cs.s; holdTo(env, fps, () => s().az, s().targetAz, .006, 'KeyA', 'KeyD'); env.tap('Space'); },
  microscopeSlide(env, st, fps) { env.tap('Digit3'); for (let k = 0; k < 5; k++) env.tap('KeyA'); for (let k = 0; k < 4; k++) env.tap('KeyS'); for (let k = 0; k < 7; k++) env.tap('KeyE'); for (let k = 0; k < 5; k++) env.tap('KeyC'); env.step(200, fps); env.tap('Space'); },
  sketchLine(env, st, fps) { for (let k = 0; k < 5; k++) { env.tap('Space'); env.step(80, fps); } },
  voltageSync(env, st, fps) { const s = () => env.MG.vs.s; ['Digit1', 'Digit2', 'Digit3'].forEach((c, i) => { for (let k = 0; k < 12 && Math.abs(s().volts[i] - 220) > 0; k++) env.tap(c); }); until(env, fps, () => { const a = ((s().syncAng % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2); return Math.abs(a - Math.PI * 1.5) < .3; }, 6000); env.tap('Space'); },
  gacha3D(env, st, fps) { env.tap('KeyC'); env.step(900, fps); for (let k = 0; k < 12; k++) { env.tap('KeyD'); env.step(60, fps); } env.step(1500, fps); env.tap('Enter'); until(env, fps, () => st.done, 6000); },
  gachaCrank(env, st, fps) { env.tap('Space'); env.step(200, fps); for (let k = 0; k < 4; k++) { env.tap('Space'); env.step(120, fps); } },
};
export { until };
