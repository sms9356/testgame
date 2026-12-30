// 야외 시설 자리표 (v578): 동상 셋 · 공중전화 · 시계탑 · 등나무 쉼터 · 빈 곳 채우기 · 치울 것 — 좌표와 치수는 여기 한 곳에만 있다
//   (모형 · 심기 outdoorBuild.js · 충돌 · 조사 지점 · 길 streetPlan.js · 지도 map.js · 도면 tools/cad/outdoor_cad.py · 시험 tests/outdoorPlan.test.mjs)
//   놓는 원칙
//   · 세종대왕상 = 본관 앞마당과 운동장 사이, 조회대 서쪽. 정문에서 본관으로 걸어오면 조회대와 나란히 보인다 (동쪽 짝은 관중석)
//   · 이순신 장군상 = 대강당 현관 옆 잔디. 운동장 서쪽 산책로를 보고 서서 세종대왕상과 한눈에 겹치지 않는다
//   · 책 읽는 소녀상 = 도서관 북쪽 잔디, 느티나무 아래
//   · 공중전화 = 하나만, 매점 서쪽 벽 옆 포장 위. 이야기 · 녹음이 모두 "매점 옆 공중전화"라고 말한다
//   · 시계탑 = 본관 앞마당 동쪽 끝과 운동장 동쪽 산책로가 만나는 모퉁이. 본관 현관 · 운동장 · 정문에서 보인다
//   단위 m · x = 동 · z = 남 · y = 위 · ry 0 = 남쪽(+z)을 본다. DOM · three 를 쓰지 않는다 (node 시험 · 도면에서도 읽는다)
const F = Object.freeze, AF = a => F(a.map(q => (Array.isArray(q) ? AF(q) : q))), PI = Math.PI, r3 = v => Math.round(v * 1000) / 1000;

// ── 1. 세종대왕상 ── 화강석 턱 반원 화단 · 회양목 울타리 · 국화 · 둥근 향나무 둘 · 돌 의자 둘 (od_sejong_sheet + od_statue_site)
export const SEJONG = F({
  id: 'od_sejong', x: -14, z: 17.35, ry: 0, base: F({ steps: AF([[2.4, .16], [2.0, .34], [1.66, .52]]), die: F([1.34, 1.24]), cap: F([1.46, .16]), H: 1.4 }),   // steps [한 변, 윗면 높이] · die 몸돌 [한 변, 윗면] · cap 갓돌 [한 변, 두께]
  fig: F({ H: 1.5, W: .88, D: .92 }), bed: F({ x: -14, zN: 15.95, a: 4.2, b: 4.85, kerb: .2, h: .18 }), gap: .75,   // 반원 화단: 북쪽 곧은 변 zN, 반지름 a(동서) · b(남북)
  junipers: AF([[-17.2, 16.75, .66], [-10.8, 16.75, .66]]), benches: AF([[-19.0, 17.9, PI / 2], [-9.0, 17.9, -PI / 2]]), steps: AF([[-14, 20.35], [-14, 19.85], [-14, 19.35], [-14, 18.9]]),
});
// ── 2. 이순신 장군상 ── 네모 화강석 턱 화단 (od_admiral_sheet)
export const ADMIRAL = F({ id: 'od_admiral', x: -31.5, z: 32, ry: PI / 2, base: F({ foot: F([1.14, .2]), die: F([.92, 1.5]), cap: F([1.12, .2]), H: 1.7 }), fig: F({ H: 1.9, W: .78, D: .69 }), bed: F({ x1: -33.1, x2: -29.9, z1: 30.1, z2: 33.9, kerb: .2, h: .18 }) });
// ── 3. 책 읽는 소녀상 ── 벽돌 턱 화단 · 느티나무 · 나무 의자 둘 (od_girl_sheet + od_girl_site)
export const GIRL = F({ id: 'od_girl', x: 76.15, z: 25.2, ry: -PI / 2, base: F({ W: .62, D: .66, H: .8 }), fig: F({ H: 1.0, W: .39, D: .44 }), bed: F({ x1: 75.2, x2: 79.8, z1: 23.6, z2: 26.8, h: .16 }), tree: F(['zelkova', 78.75, 25.55, 1.0]), benches: AF([[73.4, 27.5, PI], [73.4, 22.9, 0]]) });
// ── 4. 공중전화 부스 ── 앞(트인 쪽) = 서쪽 (od_booth_*)
export const BOOTH = F({ id: 'od_booth', x: 57.8, z: 18.75, ry: -PI / 2, W: .95, D: .95, H: 2.35, roof: .33, band: .2, post: .07, sill: .84, phone: F({ side: .24, y: 1.0, W: .26, H: .46, D: .2 }), shelf: .98, light: 2.0 });
// ── 5. 시계탑 ── 명판은 북쪽(앞마당 쪽) (od_clock_c)
export const CLOCK = F({ id: 'od_clock', x: 33, z: 15.75, ry: PI, H: 6.5, ring: F({ r: 1.95, cap: .3, h: .45 }), foot: F({ bot: 1.72, top: 1.4, y1: .30, y2: 1.0 }), shaft: 1.2, post: .3, bands: AF([[2.25, .11], [3.45, .11]]), box: F({ y1: 4.65, y2: 6.05, W: 1.26 }), dial: F({ y: 5.38, r: .47 }), roof: F({ W: 1.62, t: .2 }) });
// ── 6. 등나무 쉼터 ── 두 곳 같은 모형. 옛 나무 그늘막을 대신한다 (od_arbor)
const ARB = F({ W: 5.6, D: 3.4, px: F([-2.4, 0, 2.4]), pz: F([-1.32, 1.32]), r: .15, hPost: 2.3, beam: F([.18, .28]), slat: F({ w: .1, h: .16, gap: .43 }), top: 2.74, vines: AF([[-2.4, -1.0], [0, 1.02]]), table: F({ x: 1.35, z: 0, r: .42, h: .72 }), stools: AF([[.55, 0], [1.75, -.68], [1.75, .68]]), stoolR: .19, benches: AF([[-1.15, -.86, 0], [-1.15, .86, PI]]) });
export const ARBOR = ARB, ARBORS = F([F({ id: 'od_arbor_e', x: 40, z: 41.5 }), F({ id: 'od_arbor_w', x: -51.6, z: -18.2 })]);

// ── 7. 빈 곳 채우기 (od_garden) ──  [종류, x, z, ry, 덧붙임]
export const FILL = AF([
  ['motto', -20, 64, PI, 'motto'],                 // 교훈석: 길(북쪽)을 본다 — 옛 돌은 글씨가 담장 쪽(남쪽)이라 걸어오는 사람이 못 읽었다
  ['name', -9.2, 68.3, PI, 'name'],                // 교명석: 같은 돌을 0.8 배 · 정문 안쪽을 본다
  ['board', -43.5, -25.2, 0, 'plazaboard'],        // 서북 쉼터 유리 게시판 (옛 것은 화면에서 숨겨져 조사 지점만 떠 있었다)
  ['tap', -43.5, -20.5, 0, 'plazawater'],          // 서북 쉼터 타일 수돗가
  ['kerbBed', -43.5, -30, 0, [3.0, 1.8]],          // 서북 쉼터 화단 (옛 흉상 터)
  ['stoneBench', -43.5, -28.25, 0],
  ['bikeRack', -52.4, -28.5, 0, 3], ['bikeRack', -50.6, -28.5, 0, 3],   // 서북 자전거 보관소: 상자 자전거 대신 거치대 + 진짜 자전거 모형
  ['stoneBench', 67.1, -1.7, PI / 2],              // 옛 시계탑 터 (농구장 북동 모서리)
  ['pots', -8.6, 10.95, 0, 6],                     // 본관 현관 서쪽 화분 줄
  ['pots', -84.3, 49.45, 0, 5],                    // 학생회관 현관 동쪽 화분 줄
  ['bikeRack', -82.4, 52.4, 0, 6],                 // 학생회관 앞 자전거 거치대
  ['hose', 78.6, 29.5, PI, null],                  // 도서관 북쪽 벽 호스 걸이 (소녀상 화단 물 주기)
  ['kerbBed', -87.6, -27.2, 0, [3.6, 1.8]], ['stoneBench', -87.6, -25.35, 0],   // 청운학사 ↔ 역사관
  ['kerbBed', -84.4, -2.4, 0, [2.6, 2.0]], ['stoneBench', -86.9, -2.4, PI / 2], ['stoneBench', -81.9, -2.4, -PI / 2],       // 역사관 ↔ 과학천문관
  ['kerbBed', -88.4, 28.9, 0, [4.2, 1.8]], ['stoneBench', -84.9, 29.6, PI / 2],     // 과학천문관 ↔ 학생회관
  ['kerbBed', 82, 55.4, 0, [4.2, 2.0]], ['stoneBench', 79.0, 55.4, PI / 2], ['stoneBench', 85.0, 55.4, -PI / 2],   // 도서관 남쪽 빈 잔디
]);
// 새 나무 [종, x, z, 배율] — vegModels.js 의 실물 모형 (새 파일 없음)
export const TREES = AF([
  ['zelkova', 78.75, 25.55, 1.0],
  ['cherry', 76.4, 52.8, 1.05], ['zelkova', 88.6, 58.2, 1.0], ['cherry', 95.2, 53.4, 1.0], ['ginkgo', 104.5, 57.5, 1.0], ['zelkova', 93.0, 63.2, .95],
  ['ginkgo', 101.5, 2, 1.0], ['ginkgo', 102.0, 13.5, .95], ['ginkgo', 101.5, 25.5, 1.0], ['ginkgo', 102.2, 37.5, .95],
  ['zelkova', -106, -44, 1.0], ['ginkgo', -105.5, -30, 1.0], ['zelkova', -106.4, -14, .95], ['ginkgo', -105.6, 0, 1.0], ['zelkova', -106, 14, 1.0], ['ginkgo', -105.5, 28, .95], ['zelkova', -106.2, 42, 1.0],
  ['cherry', -94, -26.4, 1.0], ['cherry', -79.6, -28.4, 1.05], ['cherry', -91.6, -.6, 1.0], ['zelkova', -77.6, .4, .95], ['ginkgo', -80.2, 30.6, .95], ['cherry', -95.2, 30.4, 1.0],
]);
export const TRUNK = .24;   // 나무 충돌 반 너비
// 나무 이름표 [x, z, ry, 글 열쇠] — 서 있는 나무 옆 땅에 꽂은 작은 표
export const TREE_TAGS = AF([[77.95, 26.35, -PI / 2, 'tag_zelkova'], [100.8, 2.7, -PI / 2, 'tag_ginkgo'], [-91.0, .1, 0, 'tag_cherry'], [-79.0, -27.7, 0, 'tag_cherry']]);

// ── 새 포장 ── streetPlan.js NET 에 덧붙인다 [x1, x2, z1, z2, 종류]
export const PAVE = AF([
  [56.6, 58.6, 17.4, 21.5, 'walk'],                 // 공중전화 · 자판기 앞 (매점 길 끝에서 이어진다)
  [71.7, 75.0, 23.4, 27.0, 'walk'],                 // 소녀상 앞 작은 마당
  [-47.6, -45.8, -24.9, -15.9, 'walk'], [-53.1, -47.6, -22.6, -21.0, 'walk'], [-45.8, -41.9, -24.9, -23.3, 'walk'], [-45.8, -41.9, -20.1, -18.5, 'walk'],   // 서북 쉼터: 게시판 · 분리수거 · 수돗가
]);
// 디딤돌: 동쪽 산책로(x 30) → 동쪽 등나무 쉼터
export const STONES = F({ z: 41.5, x1: 30.6, x2: 36.6, step: .75 });
export const DONOR = F({ x: 36.6, z: 39.2 });   // 기증 표석

// ── 조사 지점 ── old: true = 옛 이름 그대로(이야기 · 저장에 쓰인다). 새 이름은 od_ 로 시작한다
export const PROPS = F([
  { k: 'east_payphone', t: 'mega15k', old: true, x: 57.9, z: 18.9, y: 1.25, r: 1.9, label: '매점 옆 공중전화 살펴보기' },
  { k: 'plazaboard', t: 'plaza', old: true, x: -43.5, z: -24.35, y: 1.5, r: 2.0, label: '야외 학사 게시판 대자보 읽기' },
  { k: 'plazawater', t: 'plaza', old: true, x: -43.5, z: -19.55, y: 1.0, r: 2.0, label: '야외 수돗가 수도꼭지 틀기' },
  { k: 'plazarecycle', t: 'plaza', old: true, keep: true, x: -51.5, z: -22.15, y: .8, r: 2.0, label: '분리수거함 살펴보기' },
  { k: 'od_sejong', t: 'od', x: -14, z: 18.9, y: 1.0, r: 2.3, label: '세종대왕상 명판 읽기', text: 'sejong' },
  { k: 'od_admiral', t: 'od', x: -30.6, z: 32, y: 1.15, r: 1.9, label: '이순신 장군상 명판 읽기', text: 'admiral' },
  { k: 'od_girl', t: 'od', x: 75.35, z: 25.45, y: .7, r: 1.9, label: '책 읽는 소녀상 명판 읽기', text: 'girl' },
  { k: 'od_clock', t: 'od', x: 33, z: 14.3, y: .8, r: 1.9, label: '시계탑 명판 읽기', text: 'clock' },
  { k: 'od_motto', t: 'od', x: -20, z: 62.7, y: .9, r: 2.0, label: '교훈석 읽기', text: 'motto' },
  { k: 'od_donor', t: 'od', x: 36.6, z: 39.5, y: .4, r: 1.7, label: '기증 표석 읽기', text: 'donor' },
].map(p => F({ kind: 'robj', floor: 0, ...p })));

// ── 새긴 글 ── [한국어, 영어, 일본어, 중국어] — plate: 명판에 그리는 줄 · say: 읽었을 때 나오는 말
export const TEXT = F({
  sejong: { plate: [['세종대왕', '1397 – 1450', '1980. 10. 9. 제10회 졸업생 일동 세움'], ['King Sejong the Great', '1397 – 1450', 'Erected Oct. 9, 1980 by the 10th graduating class'], ['世宗大王', '1397 – 1450', '1980. 10. 9. 第10回卒業生一同 建立'], ['世宗大王', '1397 – 1450', '1980. 10. 9. 第10届毕业生 敬立']],
    say: ['「세종대왕. 훈민정음을 만든 임금.」 청동 책장 사이에 빗물이 고였다.', '"King Sejong the Great, who created the Korean alphabet." Rainwater has pooled between the bronze pages.', '「世宗大王。訓民正音を作った王。」青銅のページのあいだに雨水がたまっている。', '“世宗大王，创制训民正音的君主。”青铜书页之间积着雨水。'] },
  admiral: { plate: [['충무공 이순신', '1545 – 1598', '신에게는 아직 열두 척의 배가 있습니다'], ['Admiral Yi Sun-sin', '1545 – 1598', 'I still have twelve ships'], ['忠武公 李舜臣', '1545 – 1598', '臣にはまだ十二隻の船があります'], ['忠武公 李舜臣', '1545 – 1598', '臣尚有战船十二艘']],
    say: ['「신에게는 아직 열두 척의 배가 있습니다.」 받침돌 턱에 누가 동전 하나를 올려 두었다.', '"I still have twelve ships." Someone has left a single coin on the ledge of the pedestal.', '「臣にはまだ十二隻の船があります。」台座の段に、誰かが硬貨を一枚置いていった。', '“臣尚有战船十二艘。”有人在底座的台阶上放了一枚硬币。'] },
  girl: { plate: [['책 읽는 소녀', '1979. 5.'], ['Girl Reading', 'May 1979'], ['本を読む少女', '1979. 5.'], ['读书少女', '1979. 5.']],
    say: ['「책 읽는 소녀, 1979. 5.」 무릎 위 돌 책에 젖은 느티나무 잎이 붙어 있다.', '"Girl Reading, May 1979." Wet zelkova leaves cling to the stone book in her lap.', '「本を読む少女、1979. 5.」膝の上の石の本に、ぬれたケヤキの葉が張りついている。', '“读书少女，1979. 5.”膝上的石书贴着湿漉漉的榉树叶。'] },
  clock: { plate: [['개교 40주년 기념 시계탑', '1968 – 2008'], ['40th Anniversary Clock Tower', '1968 – 2008'], ['開校40周年記念時計塔', '1968 – 2008'], ['建校40周年纪念钟楼', '1968 – 2008']],   // 북쪽 한가운데는 비운다 (명판을 가리지 않게)
    say: ['「개교 40주년 기념 시계탑, 1968 – 2008.」 네 면의 바늘이 모두 같은 시각을 가리킨다.', '"40th Anniversary Clock Tower, 1968 – 2008." The hands on all four faces show the same time.', '「開校40周年記念 時計塔、1968 – 2008。」四面の針がすべて同じ時刻を指している。', '“建校40周年纪念钟楼，1968 – 2008。”四面的指针都指着同一时刻。'] },
  motto: { plate: [['성실 · 창의 · 봉사'], ['Sincerity · Creativity · Service'], ['誠実 · 創意 · 奉仕'], ['诚实 · 创意 · 奉献']],
    say: ['「성실 · 창의 · 봉사.」 돌에 새긴 글씨 홈에 이끼가 끼었다.', '"Sincerity · Creativity · Service." Moss has filled the carved letters.', '「誠実 · 創意 · 奉仕。」彫られた文字の溝に苔がついている。', '“诚实 · 创意 · 奉献。”石刻字的凹槽里长了青苔。'] },
  donor: { plate: [['등나무 쉼터', '제20회 졸업생 일동 기증'], ['Wisteria Arbour', 'Gift of the 20th graduating class'], ['藤棚', '第20回卒業生一同 寄贈'], ['紫藤花架', '第20届毕业生 敬赠']],
    say: ['「등나무 쉼터. 제20회 졸업생 일동 기증.」 돌 아래쪽에 사탕 껍질 하나가 끼워져 있다.', '"Wisteria Arbour. Gift of the 20th graduating class." A candy wrapper is tucked under the stone.', '「藤棚。第20回卒業生一同 寄贈。」石の下に、飴の包み紙が挟まっている。', '“紫藤花架。第20届毕业生敬赠。”石头底下塞着一张糖纸。'] },
  name: { plate: [['서린고등학교', '誠實 · 創意 · 奉仕'], ['Seorin High School', '誠實 · 創意 · 奉仕'], ['ソリン高等学校', '誠實 · 創意 · 奉仕'], ['瑞林高中', '誠實 · 創意 · 奉仕']] },
  tag_zelkova: { plate: [['느티나무'], ['Zelkova'], ['ケヤキ'], ['榉树']] }, tag_ginkgo: { plate: [['은행나무'], ['Ginkgo'], ['イチョウ'], ['银杏']] }, tag_cherry: { plate: [['벚나무'], ['Cherry'], ['サクラ'], ['樱花树']] },
});
// 지도 이름표 [글, x, z]
export const LABELS = AF([['세종대왕상', -14, 17.4], ['이순신 장군상', -31.5, 32], ['책 읽는 소녀상', 76.2, 25.2], ['시계탑', 33, 15.75], ['공중전화', 57.8, 18.75], ['등나무 쉼터', 40, 41.5]]);

// ── 채우는 물건 크기 [동서, 남북, 높이] (ry 0 일 때) · 충돌 높이 ──
export const SIZE = F({ motto: F([2.7, 1.5, 1.75]), name: F([2.2, 1.2, 1.4]), board: F([3.1, .5, 2.3]), tap: F([3.3, .76, 1.05]), stoneBench: F([1.5, .42, .42]), pots: F([.42, .42, .75]), bikeRack: F([.55, 1.1, .5]), hose: F([.6, .4, .8]), kerbBed: F([3, 1.8, .18]) });
// 향나무 (가이즈카 전정): 잎 뭉치 [x, y, z, 반지름] — 먼 모습은 campusGrounds2008.js 의 덩어리, 가까이서는 plantBeds.js 가 같은 자리에 잎을 덧심는다
export const JUNIPER = AF([[0, .585, 0, .60], [.30, .86, .12, .42], [-.28, .98, -.16, .42], [.04, 1.30, .24, .42], [.10, 1.58, -.18, .42], [-.14, 1.94, .06, .38], [.10, 2.28, .04, .32], [-.02, 2.62, -.03, .26], [.02, 2.94, 0, .17]]);
export const POT_GAP = .46, RACK_GAP = .55;
// 세워 둔 자전거 [x, z, ry]: 앞바퀴를 거치대 살 사이(칸 가운데에서 3 cm)에 밀어 넣는다. 앞 = -z, 길이 1.70. 칸마다 있거나 비어 있다
const hs = (x, z, k) => { const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
export const BIKES = AF(FILL.filter(f => f[0] === 'bikeRack').flatMap(([, x, z, , q]) => Array.from({ length: q }, (_, i) => i).filter(i => hs(x + i, z, 7) > .42).map(i => [r3(x + (i - (q - 1) / 2) * RACK_GAP + .0325), r3(z + .41 + hs(i, x, 2) * .05), PI / 2 + (hs(i, z, 5) - .5) * .02])));
const turned = ry => Math.abs(Math.sin(ry)) > .7;
export function fillRect([k, x, z, ry, q]) {   // 채우는 물건이 차지하는 바닥 [x1, x2, z1, z2]
  let [w, d] = SIZE[k]; if (k === 'kerbBed') [w, d] = q; else if (k === 'pots') w = (q - 1) * POT_GAP + w; else if (k === 'bikeRack') w = q * RACK_GAP;
  if (turned(ry)) [w, d] = [d, w]; return [x - w / 2, x + w / 2, z - d / 2, z + d / 2].map(r3);
}
const sq = (x, z, a, b = a) => [x - a / 2, x + a / 2, z - b / 2, z + b / 2].map(r3), BN = [1.72, .52];   // 나무 의자(out08 bench) 바닥
// 물건마다 차지하는 바닥 (둘레 화단 포함) [이름, x1, x2, z1, z2]
export function footprints() {
  const S = SEJONG, B = S.bed, A = ADMIRAL.bed, G = GIRL.bed, L = [
    ['od_sejong', B.x - B.a, B.x + B.a, B.zN, B.zN + B.b], ...S.benches.map(([x, z], i) => ['od_sejong_bench' + i, ...sq(x, z, .42, 1.5)]),
    ['od_admiral', A.x1, A.x2, A.z1, A.z2], ['od_girl', G.x1, G.x2, G.z1, G.z2], ...GIRL.benches.map(([x, z], i) => ['od_girl_bench' + i, ...sq(x, z, ...BN)]),
    ['od_booth', ...sq(BOOTH.x, BOOTH.z, BOOTH.W, BOOTH.D)], ['od_clock', ...sq(CLOCK.x, CLOCK.z, CLOCK.ring.r * 2)], ...ARBORS.map(a => [a.id, ...sq(a.x, a.z, ARB.W, ARB.D)]),
    ...FILL.map((f, i) => ['fill_' + f[0] + i, ...fillRect(f)]), ...TREES.slice(1).map(([k, x, z], i) => ['tree' + i, ...sq(x, z, TRUNK * 2)])];
  return AF(L);
}
// 길 까는 일 · 거리 시설(벤치 · 휴지통) · 심기 · 풀 · 웅덩이가 비켜 갈 곳 [x1, x2, z1, z2]
export const KEEP = AF(footprints().filter(f => !/^tree|bikeRack|pots/.test(f[0])).map(([, a, b, c, d]) => [r3(a - .1), r3(b + .1), r3(c - .1), r3(d + .1)]));
export const inOutdoorFoot = (x, z, m = 0) => KEEP.some(([a, b, c, d]) => x > a - m && x < b + m && z > c - m && z < d + m);

// ── 심을 것 ── 식물 모형은 plantModels.js 그대로 쓴다
// 세종상 회양목 한 칸 1 m: 반원을 따라 돌다가 가운데 디딤돌 길에서 안으로 꺾인다 → [x, z, ry, 길이 배율]
export function sejongHedge() {
  const B = SEJONG.bed, a = B.a - .72, b = B.b - .72, n = 5, L = [], g = SEJONG.gap + .3;
  for (const s of [-1, 1]) { const pt = t => [B.x + s * a * Math.cos(t), B.zN + b * Math.sin(t)], t0 = .30, t1 = Math.acos(g / a), P = [...Array(n + 1)].map((_, i) => pt(t0 + (t1 - t0) * i / n)); P.push([B.x + s * g, P[n][1] - 1.0]);
    for (let i = 0; i < P.length - 1; i++) { const [p, q] = [P[i], P[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]); L.push([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, -Math.atan2(q[1] - p[1], q[0] - p[0]), l + .06].map(r3)); } }
  return L;
}
const mums = (cx, cz, n, rx, rz, skip) => { const L = []; for (let i = 0; i < n; i++) { const a = i * 2.39996, r = Math.sqrt((i + .5) / n), x = cx + Math.cos(a) * rx * r, z = cz + Math.sin(a) * rz * r; if (!skip(x, z)) L.push([i % 5 < 3 ? 'mum' : i % 5 === 3 ? 'marigold' : 'salvia', r3(x), r3(z)]); } return L; };
export const FLOWERS = () => ({
  sejong: [-1, 1].flatMap(s => mums(SEJONG.x + s * 2.05, 17.75, 16, .75, 1.0, (x, z) => Math.abs(x - SEJONG.x) < 1.3)),
  admiral: mums(ADMIRAL.x, ADMIRAL.z, 34, 1.22, 1.5, (x, z) => Math.abs(x - ADMIRAL.x) < .82 && Math.abs(z - ADMIRAL.z) < .82),
  // 소녀상: 왼쪽 코스모스 두 줄 · 앞 턱을 따라 메리골드(명판 앞은 비운다) · 뒤 철쭉 · 오른쪽 국화
  girl: [...[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => ['cosmos', r3(75.95 + i * .42), i % 2 ? 24.0 : 24.38]), ...[23.98, 24.3, 24.6, 25.82, 26.12, 26.42].map((z, i) => [i % 3 === 1 ? 'salvia' : 'marigold', i % 2 ? 75.62 : 75.5, z]), ['azalea', 77.35, 25.1], ['azalea', 77.75, 25.75], ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => [i % 4 === 3 ? 'marigold' : 'mum', r3(76.1 + i * .4), i % 2 ? 26.42 : 26.0])],
  clock: [...[0, 1, 2, 3, 5].map(i => ['azalea', r3(CLOCK.x + Math.cos(i * PI / 3 + PI / 6) * 1.32), r3(CLOCK.z + Math.sin(i * PI / 3 + PI / 6) * 1.32)]), ...[0, 2, 3, 5].map(i => ['mum', r3(CLOCK.x + Math.cos(i * PI / 3) * 1.4), r3(CLOCK.z + Math.sin(i * PI / 3) * 1.4)])],   // 북쪽 한가운데는 비운다 (명판을 가리지 않게)
});

// ── 충돌 상자 ── { x1, x2, z1, z2, h: 윗면 | null = 벽처럼 막음 }. 턱 · 의자는 걸어 오르는 한계(.34)보다 높게 적어 밟고 지나가지 않는다 (yardPlan.js 와 같은 규칙)
export function outdoorColliders() {
  const C = [], a = (r, h = null) => C.push({ x1: r[0], x2: r[1], z1: r[2], z2: r[3], h, od: true, facKeep: true, _rl: true }), S = SEJONG, B = S.bed;
  // 세종상: 울타리 칸마다 상자 + 받침 + 향나무 + 의자. 가운데 디딤돌 길은 열려 있다
  for (const [x, z, ry, l] of sejongHedge()) { const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)), w = l * c / 2 + .2 * s, d = l * s / 2 + .2 * c; a([x - w, x + w, z - d, z + d].map(r3), .62); }
  a([B.x - B.a + .1, B.x - S.base.steps[0][0] / 2, B.zN, B.zN + 1.5].map(r3), .5); a([B.x + S.base.steps[0][0] / 2, B.x + B.a - .1, B.zN, B.zN + 1.5].map(r3), .5); a(sq(S.x, S.z, S.base.steps[0][0]));
  for (const [x, z] of S.benches) a(sq(x, z, .42, 1.5), .42);
  a([ADMIRAL.bed.x1, ADMIRAL.bed.x2, ADMIRAL.bed.z1, ADMIRAL.bed.z2], .5); a(sq(ADMIRAL.x, ADMIRAL.z, ADMIRAL.base.foot[0]));
  const G = GIRL.bed; a([G.x1, G.x2, G.z1, G.z2], .5); a(sq(GIRL.x, GIRL.z, GIRL.base.D, GIRL.base.W)); for (const [x, z] of GIRL.benches) a(sq(x, z, ...BN), .8);
  // 부스: 뒤 · 양옆 유리만 막고 서쪽 앞은 열려 있다. 전화기 앞면이 깊이 가운데라 문턱에 서서 수화기를 든다 (몸 반지름 .32)
  const Q = BOOTH, w = Q.W / 2, t = .07; a([Q.x + w - t, Q.x + w, Q.z - w, Q.z + w].map(r3)); a([Q.x - w, Q.x + w, Q.z - w, Q.z - w + t].map(r3)); a([Q.x - w, Q.x + w, Q.z + w - t, Q.z + w].map(r3)); a([Q.x - .08, Q.x + w, Q.z + .16, Q.z + w].map(r3));   // 전화기 · 세로 판 (들어서서 오른쪽)
 
  // 시계탑: 둥근 턱을 상자 셋으로
  const K = CLOCK, R = K.ring.r; for (const [p, q] of [[1, .42], [.82, .72], [.52, .98]]) a([K.x - R * p, K.x + R * p, K.z - R * q, K.z + R * q].map(r3), .5); a(sq(K.x, K.z, K.foot.bot));
  for (const { x, z } of ARBORS) { for (const px of ARB.px) for (const pz of ARB.pz) a(sq(x + px, z + pz, ARB.r * 2)); a(sq(x + ARB.table.x, z + ARB.table.z, ARB.table.r * 1.8), ARB.table.h); for (const [sx, sz] of ARB.stools) a(sq(x + sx, z + sz, ARB.stoolR * 2), .44); for (const [bx, bz] of ARB.benches) a(sq(x + bx, z + bz, ...BN), .8); for (const [vx, vz] of ARB.vines) a(sq(x + vx, z + vz, .3)); }
  for (const [x, z] of BIKES) a([x - .20, x + .20, z - .82, z + .82].map(r3), .9);
  for (const f of FILL) { const k = f[0]; a(fillRect(f), k === 'board' || k === 'motto' || k === 'name' ? null : Math.max(.45, SIZE[k][2])); }
  for (const [, x, z] of TREES) a(sq(x, z, TRUNK * 2)); a(sq(DONOR.x, DONOR.z, .9, .4), .5);
  return C;
}

// ── 치울 것 ── file · 찾는 글 · 자리 · 까닭. 증거 번호 · 이야기 · 저장 이름은 하나도 지우지 않는다 (keepProp = 조사 지점은 새 물건으로 옮긴다 · nocol = 지금 충돌 상자가 없다)
export const REMOVE = F([
  { id: 'booths', file: 'megaCampus15000.js', find: '[10.24, 11.84].forEach', at: [74.0, 75.2, 9.7, 12.4], what: '야구장 1루 덕아웃에 붙은 상자 부스 두 동', keepProp: 'east_payphone' },
  { id: 'clock', file: 'megaCampus15000.js', find: 'const cx = 67.3, cz = -1.6', at: [66.0, 68.6, -2.9, -.3], what: '벽돌 상자 시계탑 (농구장 북동 모서리)' },
  { id: 'platforms', nocol: true, file: 'megaCampus15000.js', find: '[15.2, 19.2].forEach((pz, idx)', at: [75.6, 78, 14.3, 20.1], what: '야구장 안 평상 · 파라솔 — 짓고 나서 곧바로 지워지는 코드' },
  { id: 'recycle', nocol: true, file: 'megaCampus15000.js', find: 'const rx0 = 78.5, rx1 = 94.5', at: [78.5, 94.5, 10, 21], what: '분리수거장 · 소각장 건물 — 짓고 나서 곧바로 지워지는 코드 (조사 지점도 이미 없고 테이프는 수돗가 옆에 있다)' },
  { id: 'eastbikes', nocol: true, file: 'megaCampus15000.js', find: "k: 'east_bikes'", at: [51.4, 64.6, -7.4, -1.8], what: '옛 자전거 보관소 — 짓고 나서 곧바로 지워지는 코드 (지금 보관대는 campusGrounds2008.js)' },
  { id: 'parking2', nocol: true, file: 'megaCampus15000.js', find: 'chunk_parking2', at: [-99.5, -52.5, 60.6, 70.2], what: '제2주차장 — 짓고 나서 곧바로 지워지는 코드' },
  { id: 'gates', nocol: true, file: 'megaCampus15000.js', find: 'sf_anim_parking_gate', at: [15.2, 15.2, 58.2, 58.2], what: '없어진 주차장의 차단기 두 대', asset: 'assets/models/sf/sf_anim_parking_gate.glb' },
  { id: 'barricade', file: 'megaCampus15000.js', find: 'sf_broken_desk_barricade', at: [96.5, 98.5, 49.7, 51.4], what: '도서관 동남쪽 잔디에 버려진 부서진 책상 더미', asset: 'assets/models/sf/sf_broken_desk_barricade.glb' },
  { id: 'lockers', nocol: true, file: 'megaCampus15000.js', find: 'sf_dented_locker_set', at: [-78.5, -78.5, -48.5, -48.5], what: '새 건물 속에 묻힌 찌그러진 사물함', asset: 'assets/models/sf/sf_dented_locker_set.glb' },
  { id: 'rubble', nocol: true, file: 'megaCampus15000.js', find: 'sf_rubble_concrete_blocks', at: [-74, -74, -49.5, -49.5], what: '새 건물 옆 · 속의 콘크리트 부스러기', asset: 'assets/models/sf/sf_rubble_concrete_blocks.glb' },
  { id: 'orrery', nocol: true, file: 'megaCampus15000.js', find: 'sf_anim_orrery_planetarium', at: [84, 84, -34, -34], what: '새로 지은 체육관 안 자리라 놓이지 않는 옛 행성 모형 (받기만 한다)', asset: 'assets/models/sf/sf_anim_orrery_planetarium.glb' },
  { id: 'trophyclock', nocol: true, file: 'megaCampus15000.js', find: 'sf_anim_trophy_clock', at: [75.2, 75.2, 31.2, 31.2], what: '새 건물 속 자리라 보이지 않는 옛 괘종시계 세 대', asset: 'assets/models/sf/sf_anim_trophy_clock.glb' },
  { id: 'firebulletin', nocol: true, file: 'megaCampus15000.js', find: 'sf_horror_fire_bulletin', at: [80, 80, 30.4, 30.4], what: '새 건물 속 자리라 보이지 않는 옛 소화전 · 게시판 네 벌', asset: 'assets/models/sf/sf_horror_fire_bulletin.glb' },
  { id: 'gymstrip', nocol: true, file: 'world.js', find: '// 체육관 · 수영장 · 급식실 외관: 기단 · 수직 리브 · 처마 홈통', at: [27.8, 48.2, 12.3, 34.7], what: '헐린 옛 체육관의 기초 띠: 앞마당과 산책로를 가로지르는 높이 0.5 m 회색 줄 (부딪히지 않고 뚫고 지나간다)' },
  { id: 'plazabust', file: 'game.js', find: '화강암 면학 흉상', at: [-44.7, -42.3, -31.2, -28.8], what: '화면에는 없고 부딪히기만 하는 흉상 자리' },
  { id: 'plazakiosk', file: 'game.js', find: '캠퍼스 방향 안내 키오스크', at: [-42.5, -40.5, -36.7, -36.3], what: '화면에는 없고 부딪히기만 하는 안내판 자리 (안내가 가리키는 방향도 옛 배치)' },
  { id: 'plazaboard', file: 'game.js', find: 'plaza-board-wood', at: [-45.2, -41.8, -25.7, -24.7], what: '화면에는 없고 조사 지점만 떠 있는 나무 게시판', keepProp: 'plazaboard' },
  { id: 'plazawater', file: 'game.js', find: '서편 야외 타일 수돗가', at: [-45.2, -41.8, -21, -20], what: '화면에는 없고 조사 지점만 떠 있는 수돗가', keepProp: 'plazawater' },
  { id: 'plazapergola', file: 'game.js', find: 'plaza-pergola-wood', at: [-53.1, -49.9, -18.7, -16.3], what: '어른 어깨너비 네 기둥의 나무 그늘막 → 등나무 쉼터' },
  { id: 'plazabikes', file: 'game.js', find: 'bx0 = kx - 1.3 + b * .65', at: [-53.6, -49.4, -29.7, -27.3], what: '상자로 만든 자전거 다섯 대 (지붕 · 기둥은 둔다)' },
  { id: 'pergola', file: 'campusGrounds2008.js', find: 'pergola-wood', at: [37, 43, 39.7, 43.4], what: '각목 그늘막 → 등나무 쉼터' },
  { id: 'nameStone', file: 'campusGrounds2008.js', find: '誠實 · 勤勉 · 創意', at: [-10.8, -7.6, 67.7, 68.9], what: '다면체 교명석 — 교훈도 다른 곳(성실 · 창의 · 봉사)과 달랐다' },
  { id: 'mottoStone', file: 'world.js', find: '// 교훈 표지석: 납작한 화강암', at: [-22.3, -17.7, 62.6, 65.4], what: '다면체 교훈석 — 글씨가 담장 쪽을 보고 있었다' },
  { id: 'arches', nocol: true, file: 'megaCampus15000.js', find: '섹션 게이트 아치', at: [-53, -5, -65, -30], what: '갈림길에 선 상자 문 두 개: 기둥이 자전거 보관소에 붙어 있고 몸이 뚫고 지나갔다 (동쪽 둘은 먼저 치웠다)' },
].map(F));
