// 공동구 (v562): 본관 지하 펌프실 ↔ 수영장 기계실을 잇는 배관 통로 — 지하층(4번 층) 로컬 좌표 (m). THREE 를 쓰지 않는다
//   펌프실 서쪽 벽 사다리로 올라와 북쪽으로 32m, 동쪽으로 10m 걸으면 수영장 기계실 바닥 뚜껑 밑이다. 폭 1.8 · 높이 2.2m (방공호 x 12 ~ 24 와 떨어져 있다)
//   이야기: 펌프실로 들어가는 문은 두 개였다 → 이 길이 두 번째 문이다. 쇠창살문은 펌프실 쪽 끝에 있다
export const T = Object.freeze({ x1: 27.75, x2: 29.55, z0: -10.6, z1: -42.9, z2: -41.1, x3: 39.6, H: 2.2, th: .25 });
export const LADDER = Object.freeze({ pump: [28.65, -11.05], pool: [39.15, -42.0] });          // 사다리 두 곳
export const STAND = Object.freeze({ pump: [28.65, -12.0], pool: [38.2, -42.0] });             // 올라온 · 내려온 사람이 서는 자리
export const GATE = Object.freeze({ z: -14.2, hinge: 27.80, w: 1.66, open: 1.52 });             // 쇠창살문 (열려 있다)
export const RIBS = Array.from({ length: 10 }, (_, i) => -13 - i * 3), RIBX = [32.6, 35.6, 38.4];   // 거푸집 이음 · 보강 턱
export const LAMPS = [[28.65, -13.0, 1], [28.65, -19.0, 0], [28.65, -25.0, 1], [28.65, -31.0, 1], [28.65, -37.0, 0], [31.0, -42.0, 1], [37.2, -42.0, 1]];   // [x, z, 켜짐] 방폭 전구
export const inTunnel = (x, z, m = 0) => (x > T.x1 - m && x < T.x2 + m && z > T.z1 - m && z < T.z0 + m) || (x > T.x1 - m && x < T.x3 + m && z > T.z1 - m && z < T.z2 + m);
// 충돌 [x1, x2, z1, z2, 옵션]
export function tunnelCols() {
  const { x1, x2, x3, z0, z1, z2, th } = T, w = { wall: 1 };
  return [[x1 - th, x1, z1 - th, z0 + th, w], [x2, x2 + th, z2, z0 + th, w], [x1, x2, z0, z0 + th, w], [x1, x3 + th, z1 - th, z1, w], [x2, x3 + th, z2, z2 + th, w], [x3, x3 + th, z1, z2, w],
    [x1, x1 + .22, z2, -14.6, { h: 2 }], [x1 + .22, x3 - 1.3, z1, z1 + .22, { h: 2 }], [GATE.hinge - .05, GATE.hinge + .14, GATE.z, GATE.z + GATE.w, { h: 2 }]];   // 서쪽 · 북쪽 벽 배관 줄 · 열린 창살문
}
// 살펴보는 자리: [종류, x, z, 높이, 반경]
export const SPOTS = [['tgate', 28.0, -14.3, 1.1, .95], ['tpipe', 28.05, -27.4, 1.2, .95], ['tmark', 29.4, -33.2, .5, .95], ['tcab', 34.0, -41.25, 1.6, 1.0]];
export const TXT = { tgate: ['쇠창살문 살펴보기', 'Look at the barred gate', '鉄格子の扉を見る', '看看铁栅门'], tpipe: ['배관에 귀 대기', 'Listen to the pipe', '配管に耳を当てる', '把耳朵贴在管道上'], tmark: ['벽의 물 자국 보기', 'Look at the waterline on the wall', '壁の水の跡を見る', '看墙上的水痕'], tcab: ['전선 선반 살펴보기', 'Look at the cable tray', 'ケーブル棚を見る', '看看电缆架'] };
export const MSG = {
  tgate: [['문은 활짝 열려 있고 자물쇠는 고리에 걸린 채다. 누가 급히 지나갔다.', 'The gate stands wide open, its padlock hanging from the hasp. Someone went through in a hurry.', '扉は開け放たれ、南京錠は掛け金に下がったままだ。誰かが急いで通った。', '门大开着，挂锁还吊在扣环上。有人匆忙经过。'], ['창살 안쪽에 긁힌 자국이 있다. 손이 닿는 높이다.', 'There are scratches on the inner side of the bars, at hand height.', '格子の内側にひっかいた跡がある。手の届く高さだ。', '栅栏内侧有刮痕，正好在手够得到的高度。']],
  tpipe: [['물이 지나간다. 그 사이로 쇠를 두드리는 소리가 두 번. 숨을 멈추자 멎었다.', 'Water goes by. In it, two knocks on metal. I hold my breath and they stop.', '水が流れる。その間に金属を叩く音が二度。息を止めると止んだ。', '水流过。其间有两下敲铁的声音。我屏住呼吸，它就停了。'], ['이 관은 본관에서 수영장까지 이어진다. 한쪽 끝에서 두드리면 다른 쪽 끝에서 들린다.', 'This pipe runs from the main building to the pool. Knock at one end and you would hear it at the other.', 'この管は本館からプールまで続く。片端で叩けばもう片端で聞こえる。', '这根管道从主楼一直通到泳池。在一头敲，另一头就能听见。']],
  tmark: ['발목 높이까지 물이 찼던 자국이다. 마른 지 며칠 되지 않았다.', 'Water stood ankle deep here. It dried only days ago.', '足首の高さまで水が溜まった跡だ。乾いてまだ数日しか経っていない。', '这里曾积水到脚踝，干了没几天。'], tcab: ['전선마다 이름표가 달렸다. “펌프실 비상등”이라고 적힌 줄만 잘려 있다.', 'Every cable is tagged. Only the one marked "pump room emergency light" has been cut.', 'ケーブルごとに札がある。「ポンプ室非常灯」と書かれた一本だけが切られている。', '每根电缆都挂着标签。只有写着“泵房应急灯”的那根被剪断了。'],
};
