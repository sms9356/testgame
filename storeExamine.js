// 학우매점(리디자인) 조사 대사 · 주변 소리 — 시나리오/음향팀
//   기준점은 3D팀의 storeRebuild.js 가 내보내는 STORE_ANCHORS 를 쓴다:
//     { clock, ledger, steamer, fridgeDoor, priceDigit, staffRadio } 각각 { x, y, z, r } (y = 바닥에서 높이)
//     선택: broth(컵라면 국물통) · shutter(반쯤 내린 창 셔터) — 없으면 주변 소리만 기본 자리를 쓴다
//   STORE_ANCHORS 가 없거나 비어 있으면 아무것도 하지 않는다 (조사 지점도 소리도 없음)

// 조사 대사 (ko — lang/en·ja·zh.json 에 같은 문장 키로 번역이 있다)
export const STORE_EXAMINE = {
  clock: { label: '멈춘 벽시계', lines: ['아홉 시 사십 분에 멈춰 있다. 장부의 마지막 외상 시각과 같다.'] },
  ledger: { label: '외상 장부', lines: ['2008년 10월 외상 장부. 마지막 줄 — 「10/12 3-2 윤하늘 바나나우유 1 · 밤 9:40」', '‘내일 갚을게요.’ 그 줄만 붉은 동그라미가 몇 겹이나 둘러져 있다.'] },
  steamer: { label: '호빵 온장고', lines: ['전원이 아직 들어와 있다. 김 서린 유리 너머 호빵이 일주일째 쪼그라들고 있다.'] },
  fridgeDoor: { label: '덜 닫힌 냉장고 문', lines: ['문이 손가락 하나만큼 떠 있다. 누가 급히 하나 꺼내 간 것처럼.'] },
  priceDigit: { label: '가격판', lines: ['‘바나나우유 700’ — 7자 하나가 바닥에 떨어져 있다.'] },
  staffRadio: { label: '직원실 라디오', lines: ['주파수가 학교 방송 대역에 맞춰져 있다.'] },
};
export const STORE_KEYS = Object.keys(STORE_EXAMINE);
export const allStoreStrings = () => Object.values(STORE_EXAMINE).flatMap(e => [e.label, ...e.lines]);

const okAnchor = a => a && [a.x, a.y, a.z].every(Number.isFinite);

// 조사 지점: 기준점이 있는 것만 robj 로 만든다 (k = 'store_' + 키)
export function storeExamineProps(A) {
  if (!A || typeof A !== 'object') return [];
  return STORE_KEYS.filter(key => okAnchor(A[key])).map(key => {
    const a = A[key];
    return { kind: 'robj', k: 'store_' + key, storeKey: key, t: 'campus', floor: 0, x: a.x, z: a.z, y: a.y, r: Number.isFinite(a.r) && a.r > 0 ? a.r : 1.0, label: STORE_EXAMINE[key].label };
  });
}

// 조사: n 번째로 볼 때의 문장 (마지막 문장을 계속 반복). 소리 이름도 같이 돌려준다
export function storeExamineLine(key, n = 0) {
  const e = STORE_EXAMINE[key]; if (!e) return null;
  const text = e.lines[Math.min(n, e.lines.length - 1)];
  const sound = key === 'staffRadio' ? 'radioVoice' : key === 'ledger' ? 'paper' : key === 'fridgeDoor' ? 'click' : null;
  return { text, sound };
}

// 주변 소리: 12m 안에서만, 기존 합성 효과음을 기준점 자리에서 낸다
export const STORE_AMBIENT_RANGE = 12;
const AMB = [
  { key: 'fridgeDoor', every: [3, 5], play: (s, v) => s.tubeBuzz(.3 * v) },            // 냉장고 웅 소리
  { key: 'fridgeDoor', every: [24, 40], play: s => s.click() },                         // 압축기 켜짐 · 꺼짐
  { key: 'steamer', every: [8, 15], play: s => s.tissue() },                            // 온장고 김 새는 쉿 소리
  { key: 'broth', every: [9, 18], play: s => s.drip(), fallback: { x: 67.8, y: 1.05, z: 16.8 } },   // 컵라면 국물통
  { key: 'shutter', every: [20, 45], play: s => s.rattle(6), fallback: { x: 61.2, y: 1.3, z: 21.3 } }, // 바람에 떠는 셔터
];
export function createStoreAmbience(A) {
  if (!A || typeof A !== 'object' || !STORE_KEYS.some(k => okAnchor(A[k]))) return null;
  const src = AMB.map(m => ({ ...m, pos: okAnchor(A[m.key]) ? A[m.key] : m.fallback, t: m.every[0] * Math.random() })).filter(m => okAnchor(m.pos));
  // tick(dt, 플레이어 {x, z, floor, sh}, at(x, y, z) → 위치를 가진 sfx)
  return {
    sources: src,
    tick(dt, P, at) {
      if (!P || (P.floor | 0) !== 0 || (P.sh || 0) > 2.5) return 0;
      let n = 0;
      for (const m of src) {
        const d = Math.hypot(m.pos.x - P.x, m.pos.z - P.z);
        if (d > STORE_AMBIENT_RANGE) continue;
        if ((m.t -= dt) > 0) continue;
        m.t = m.every[0] + Math.random() * (m.every[1] - m.every[0]);
        try { m.play(at(m.pos.x, m.pos.y, m.pos.z), 1 - d / STORE_AMBIENT_RANGE); n++; } catch (e) { /* 소리 실패는 무시 */ }
      }
      return n;
    },
  };
}

// storeRebuild.js 가 아직 없거나 STORE_ANCHORS 를 내보내지 않으면 null
export async function loadStoreAnchors(importer) {
  try { const m = await importer(); const A = m && m.STORE_ANCHORS; return A && typeof A === 'object' ? A : null; }
  catch (e) { return null; }
}
