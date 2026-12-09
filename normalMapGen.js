// 인물 노멀맵 5장(피부 · 직물 · 가죽 · 머리카락 · 교복 몸판)의 픽셀 계산 — DOM 없이 순수 계산이라 워커(normalMapWorker.js)와 메인 스레드가 같이 쓴다
//   npcVisuals.js 에 있던 식 그대로 (같은 입력 → 같은 바이트). 결과: { 이름: { size, rep, data: Uint8ClampedArray(RGBA) } }
export const NORMAL_MAP_SPECS = ['skinNormal', 'fabricNormal', 'leatherNormal', 'hairNormal', 'fabricFoldNormal'];
export function genNormalMaps() {
  const buildNormal = (size, rep, amp, heightFn) => {
    const hBuf = new Float32Array(size * size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) hBuf[y * size + x] = heightFn(x, y, size);
    }
    const d = new Uint8ClampedArray(size * size * 4);
    for (let y = 0; y < size; y++) {
      const ym = (y - 1 + size) % size, yp = (y + 1) % size;
      for (let x = 0; x < size; x++) {
        const xm = (x - 1 + size) % size, xp = (x + 1) % size;
        const dx = (hBuf[y * size + xm] - hBuf[y * size + xp]) * amp;
        const dy = (hBuf[ym * size + x] - hBuf[yp * size + x]) * amp;
        const dz = 1.0;
        const inv = 1 / Math.hypot(dx, dy, dz);
        const idx = (y * size + x) * 4;
        d[idx]     = Math.max(0, Math.min(255, Math.round((dx * inv * 0.5 + 0.5) * 255)));
        d[idx + 1] = Math.max(0, Math.min(255, Math.round((dy * inv * 0.5 + 0.5) * 255)));
        d[idx + 2] = Math.max(0, Math.min(255, Math.round((dz * inv * 0.5 + 0.5) * 255)));
        d[idx + 3] = 255;
      }
    }
    return { size, rep, data: d };
  };
  // 격자 정수 좌표(0..511)의 해시는 처음 한 번만 계산해 표에 둔다 (값은 같다)
  const HT = new Float64Array(512 * 512).fill(NaN);
  const hash = (x, y) => {
    // 정수 좌표만 표에 (셀 48 처럼 size/cell 이 정수가 아니면 좌표가 소수라 직접 계산)
    const tab = (x | 0) === x && (y | 0) === y && x >= 0 && x < 512 && y >= 0 && y < 512, k = x * 512 + y;
    if (tab) { const v = HT[k]; if (v === v) return v; }
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453, r = s - Math.floor(s);
    if (tab) HT[k] = r; return r;
  };
  // 부드러운 값 노이즈 (타일링): 저주파 사인 항은 8비트 양자화에서 등고선 무늬(얼굴·재킷의 물결 줄)를 만들어서 쓰지 않는다
  const vnoise = (x, y, cell, size) => {
    const n = size / cell, gx = x / cell, gy = y / cell, x0 = Math.floor(gx), y0 = Math.floor(gy);
    const fx = gx - x0, fy = gy - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const h = (i, j) => hash(((i % n) + n) % n, ((j % n) + n) % n);
    return (h(x0, y0) * (1 - sx) + h(x0 + 1, y0) * sx) * (1 - sy) + (h(x0, y0 + 1) * (1 - sx) + h(x0 + 1, y0 + 1) * sx) * sy;
  };
  // ① 피부 모공 · 잔결: 고주파 노이즈 + 드문 모공 (낮은 세기로 쓴다)
  const skinNormal = buildNormal(256, 22, 1.6, (x, y, s) => {
    const fine = vnoise(x, y, 2, s) * 0.35 + vnoise(x, y, 4, s) * 0.25;
    const p = hash(x, y); return fine - (p > 0.93 ? (p - 0.93) * 6 : 0);
  });
  // ② 교복·경비복 울 능직(트윌): 대각 골 + 실 굵기 노이즈
  const fabricNormal = buildNormal(256, 24, 2.2, (x, y, s) => {
    const twill = Math.abs(((x + y) % 4) - 2) / 2;
    return twill * 0.5 + vnoise(x, y, 2, s) * 0.3 + vnoise(x, y, 8, s) * 0.2;
  });
  // ③ 가죽 페블 그레인
  const leatherNormal = buildNormal(256, 10, 2.0, (x, y, s) => vnoise(x, y, 4, s) * 0.6 + vnoise(x, y, 2, s) * 0.3);
  // ④ 머리카락 결: 세로(v) 방향으로 길게 늘인 노이즈
  const hairNormal = buildNormal(256, 6, 2.4, (x, y, s) => vnoise(x, 0, 2, s) * 0.6 + vnoise(x, 0, 1, s) * 0.2 + vnoise(x, y, 16, s) * 0.2);
  // ⑤ 교복 몸판: 큰 주름(세로로 늘인 저주파 골 · 팔꿈치 · 허리 구김) + 능직 결을 한 장에
  const fabricFoldNormal = buildNormal(512, 5, 2.0, (x, y, s) => {
    const twill = Math.abs(((x + y) % 4) - 2) / 2;
    const fold = vnoise(x, Math.floor(y / 3) * 3, 64, s) * 0.55 + vnoise(x, y, 32, s) * 0.35;   // 세로 방향 처짐 주름
    const crease = Math.pow(1 - Math.abs(vnoise(x, y, 48, s) * 2 - 1), 6) * 0.35;                // 접힌 자국 (날카로운 능선)
    return fold * 2.4 + crease * 1.6 + twill * 0.16 + vnoise(x, y, 2, s) * 0.08;
  });
  return { skinNormal, fabricNormal, leatherNormal, hairNormal, fabricFoldNormal };
}
