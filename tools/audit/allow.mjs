// 일부러 겹쳐 둔 것들 [종류, 두 물건 이름, 허용 깊이(m) 또는 넓이(㎡), 까닭] — 줄이 짧을수록 좋다. 새로 겹친 물건은 여기에 더하지 말고 자리를 옮긴다
const A = (k, a, b, d, why) => ({ k, a: new RegExp(a), b: new RegExp(b), d, why });
export const ALLOW = [
  A('pen', 'RBL_leaf|_SDOR|_KDOR|_BLDR|_DDOR|_[MA]FRM|_AWNH|_MWNH', 'RB_wall|RB_timberM|_[MA]FRM|_FRAME|in_SS$|in_BLACK|^Mesh', .12, '문짝 · 문틀 · 창틀: 문틀 홈과 벽 속 주머니에 물려 있다'),
  A('pen', '_STSP|_STLF|_SHWB|_SHOE', 'in_TRIM|in_PVC', .07, '칸막이 · 낮은 장은 창대와 벽 배관 자리를 따내고 벽에 붙는다'),
  A('pen', '_KDWS|_KLPG|_BOLR|_WTNK|_CYLB|_FPMP|_SUMP|_PHTX|_LPIP', 'in_PVC|HDPE_|in_ALU|PIPE_R|RB_ceil', .065, '배관 끝이 설비에 꽂히거나 천장을 뚫고 지나간다'),
  A('pen', '_KRTN|_KSLN', 'in_W05|in_SASH', .23, '배식대 · 퇴식대는 벽 개구부를 끼고 두 방에 걸쳐 있다'),
  A('pen', '_EXST', '_(TRIM|BAND|CONC|PAINT|GRILLE)$', .055, '바깥 철제 비상계단은 외벽 띠에 앵커로 물린다'),
  A('pen', '_VNTY', '_VNTY', .05, '두 칸짜리 세면대 둘을 이어 세 칸으로 쓴다'),
  A('pen', '_BIN$', '_BINF', .07, '흔들 뚜껑은 통 속으로 기운다'),
  A('pen', '_PCHR', '_PCHR', .03, '포개어 쌓은 의자'),
  A('pen', '_GMLP', 'gym_in_FRAME', .075, '체육관 등의 걸이쇠가 트러스 아랫줄을 문다'),
  A('pen', '_MIXR|_FANS', '_CNSL|RB_frost', .035, '콘솔에 파묻는 믹서 · 선풍기에 씌운 비닐'),
  A('pen', 'BRIDGE_SHELL|BRIDGE_SUPPORT|REBUILD_WALKWAY', 'RB_|REBUILD_|CAMPUS_PATHS', .08, '구름다리 뼈대는 두 건물 벽과 제 바닥판에 물리고, 기둥은 연석을 지나 땅에 선다'),
  A('pen', 'CAMPUS_PATHS', 'Mesh|inst|chunk_', .09, '연석(8cm)은 문기둥 · 울타리 기둥 밑동과 풀 포기를 감싸고 지나간다'),
  A('pen', 'roof_mast|roof_pipe|_ORRB', 'RB_lamp|roof_drain|^Mesh', .08, '항공등 · 배수 깔때기 · 태양 구슬은 기둥에 꽂혀 있다'),
  A('pen', 'vine_leaf', 'pergola', .24, '등나무 잎은 시렁을 감고 자란다'),
  A('pen', 'chunk_lake|chunk_east_plaza', '^Mesh|chunk_sports', .11, '호안석은 땅에 반쯤 묻히고, 부스 받침은 바닥 포장 위에 앉는다'),
  A('pen', '^CCTV', 'GUARD_ANNEX', .065, '카메라 팔은 벽 속 앙카에 물린다'),
  A('pen', '^Mesh', 'out08-paint', .15, '교문 문짝의 경첩은 문기둥에 박혀 있다'),
  A('pen', '^Mesh', '^Mesh', .036, '지하 2층 비상등: 등갓을 두른 보호망'),
  A('pen', 'b1st_dark', 'b1_in_FRAME', .031, '계단실 문 뒤 어둠 상자는 문틀 안쪽에 물린다'),
];
export const allowed = r => ALLOW.find(q => q.k === r.kind && r.d <= q.d && ((q.a.test(r.a) && q.b.test(r.b)) || (q.a.test(r.b) && q.b.test(r.a))));
