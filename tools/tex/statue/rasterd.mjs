// 오래 켜 두는 삼각형 채우기: 표준 입력으로 [총바이트 i32][w,h,nv,nt i32][XY f64][Z f64][T i32] 를 받아 tid i32 + bary f32×3 + z f64 를 돌려준다
let buf = [], len = 0, need = -1;
process.stdin.on('data', d => { buf.push(d); len += d.length; for (;;) { if (need < 0) { if (len < 4) return; const a = Buffer.concat(buf); need = a.readInt32LE(0); buf = [a.subarray(4)]; len -= 4; } if (len < need) return; const a = Buffer.concat(buf), m = a.subarray(0, need); buf = [a.subarray(need)]; len -= need; need = -1; go(m); } });
process.stdin.on('end', () => process.exit(0));
function go(b) { const ab = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), [w, h, nv, nt] = new Int32Array(ab, 0, 4); let q = 16;
  const XY = new Float64Array(ab, q, nv * 2); q += nv * 16; const Z = new Float64Array(ab, q, nv); q += nv * 8; const T = new Int32Array(ab, q, nt * 3);
  const tid = new Int32Array(w * h).fill(-1), bc = new Float32Array(w * h * 3), zb = new Float64Array(w * h).fill(1e9);
  for (let t = 0; t < nt; t++) { const a = T[t * 3], c1 = T[t * 3 + 1], c2 = T[t * 3 + 2], ax = XY[a * 2], ay = XY[a * 2 + 1], bx = XY[c1 * 2], by = XY[c1 * 2 + 1], cx = XY[c2 * 2], cy = XY[c2 * 2 + 1], ar = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (Math.abs(ar) < 1e-12 || !(ar === ar)) continue; const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx) - .5)), x1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx))), y0 = Math.max(0, Math.floor(Math.min(ay, by, cy) - .5)), y1 = Math.min(h - 1, Math.ceil(Math.max(ay, by, cy)));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const X = x + .5, Y = y + .5, u = ((bx - X) * (cy - Y) - (by - Y) * (cx - X)) / ar, v = ((cx - X) * (ay - Y) - (cy - Y) * (ax - X)) / ar, s = 1 - u - v;
      if (u < -1e-6 || v < -1e-6 || s < -1e-6) continue; const z = Z[a] * u + Z[c1] * v + Z[c2] * s, k = y * w + x; if (z < zb[k]) { zb[k] = z; tid[k] = t; bc[k * 3] = u; bc[k * 3 + 1] = v; bc[k * 3 + 2] = s; } } }
  process.stdout.write(Buffer.concat([tid, bc, zb].map(a => Buffer.from(a.buffer)))); }
