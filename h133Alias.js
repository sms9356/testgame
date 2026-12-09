// 트래픽: 사용자 소품 팩(h133) 가운데 바이트까지 같은 GLB 58개 — 받는 파일만 대표 ID 로 바꾼다 (재질은 원래 ID 로 고르므로 화면은 같다)
// tests/perfDedupe.test.mjs 가 같은 바이트인지 확인한다
export const H133_SAME = { 'BRO-006':'ART-002', 'OFF-001':'ART-002', 'SCI-001':'ART-002', 'CLS-002':'ART-003', 'CLS-004':'ART-003', 'GYM-001':'ART-003', 'MUS-002':'ART-003', 'OFF-002':'ART-003', 'OFF-009':'ART-003', 'SCI-002':'ART-003', 'CLS-008':'ART-005', 'COR-015':'ART-005', 'COR-017':'ART-005', 'MUS-005':'ART-005', 'STO-008':'ART-005', 'COR-011':'BRO-001', 'COR-014':'BRO-001', 'GYM-006':'BRO-001', 'MUS-004':'BRO-001', 'SAF-008':'BRO-001', 'BRO-005':'BRO-002', 'GYM-005':'BRO-003', 'MUS-003':'BRO-003', 'CLS-010':'BRO-008', 'BSM-008':'BSM-007', 'OFF-010':'BSM-007', 'SAF-002':'BSM-007', 'SAF-006':'BSM-007', 'SAF-007':'BSM-007', 'CLS-012':'BSM-009', 'COR-010':'BSM-010', 'EXT-006':'BSM-010', 'SAF-010':'BSM-010', 'COR-007':'CLS-009', 'COR-013':'CLS-011', 'OFF-008':'CLS-015', 'COR-002':'COR-001', 'DR-001':'COR-001', 'DR-005':'COR-001', 'WC-005':'COR-001', 'COR-004':'COR-003', 'WIN-001':'COR-003', 'WIN-002':'COR-003', 'WIN-004':'COR-003', 'WIN-005':'COR-003', 'STO-001':'COR-005', 'EXT-004':'COR-006', 'GYM-002':'COR-006', 'SAF-001':'COR-008', 'WC-007':'COR-016', 'DR-003':'DR-002', 'DR-004':'DR-002', 'DR-006':'DR-002', 'SAF-004':'SAF-003', 'WC-001':'SCI-004', 'STO-005':'STO-002', 'STO-007':'STO-003', 'WC-003':'WC-002' };
export const h133File = id => H133_SAME[id] || id;
// 같은 파일을 여러 ID 가 동시에 요청해도 한 번만 받고 결과(파싱된 glTF)를 나눠 준다 — 쓰는 쪽은 메시를 복제해 쓰고 원본을 바꾸지 않는다
const shared = new Map();
export function loadShared(loader, url, onLoad, onProgress, onError) {
  let e = shared.get(url);
  if (!e) { e = { ok: [], err: [], res: null, fail: null }; shared.set(url, e);
    loader.load(url, g => { e.res = g; e.ok.splice(0).forEach(f => f(g)); e.err.length = 0; }, onProgress, er => { e.fail = er || new Error(url); e.err.splice(0).forEach(f => f(e.fail)); e.ok.length = 0; }); }
  if (e.res) { queueMicrotask(() => onLoad(e.res)); return; }
  if (e.fail) { queueMicrotask(() => onError && onError(e.fail)); return; }
  e.ok.push(onLoad); e.err.push(er => onError && onError(er));
}
