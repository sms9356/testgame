// 교실 · 특별실 생활 상호작용 (2008): 사물함 · 청소함 · 교탁 서랍 · 분리수거함 · 커튼 · TV · PC / 개수대 · 가스레인지 · 골격 모형 · 전자레인지 · 드릴 · 드럼 · 기타 · 독서실 등 · 책 …
//   · assets/models/room 모델(rebuild/mainBuilding.js 의 rm)이 놓인 방에만 생긴다 — 저사양 · ?noroom3d 는 예전 글 상호작용 그대로
//   · 움직임 · 조사 지점은 lifeKit.js. 단서 · 퍼즐 · 세이브는 건드리지 않는다 · 전기가 필요한 것은 전력 상태를 따른다 · 새 조명 0
import { makeLife, ease, localAt } from './lifeKit.js?v=574';
export const TXT = {
  lock: ['사물함 열기', 'Open the locker', 'ロッカーを開ける', '打开储物柜'], lockC: ['사물함 닫기', 'Close the locker', 'ロッカーを閉める', '关上储物柜'],
  broom: ['청소함 열기', 'Open the broom closet', '掃除用具入れを開ける', '打开清洁柜'], broomC: ['청소함 닫기', 'Close the broom closet', '掃除用具入れを閉める', '关上清洁柜'],
  ldrw: ['교탁 서랍 열기', 'Open the lectern drawer', '教卓の引き出しを開ける', '拉开讲台抽屉'], ldrwC: ['교탁 서랍 닫기', 'Close the lectern drawer', '教卓の引き出しを閉める', '推回讲台抽屉'],
  bin: ['분리수거함 들여다보기', 'Look into the recycling bin', '分別ごみ箱をのぞく', '看看分类垃圾桶'],
  curt: ['커튼 치기', 'Draw the curtains', 'カーテンを閉める', '拉上窗帘'], curtC: ['커튼 걷기', 'Open the curtains', 'カーテンを開ける', '拉开窗帘'],
  tv: ['교실 TV 켜기', 'Turn on the TV', '教室のテレビをつける', '打开教室电视'], tvC: ['교실 TV 끄기', 'Turn off the TV', '教室のテレビを消す', '关掉教室电视'],
  tvR: ['TV 켜기', 'Turn on the TV', 'テレビをつける', '打开电视'], tvRC: ['TV 끄기', 'Turn off the TV', 'テレビを消す', '关掉电视'],
  pc: ['PC 켜기', 'Turn on the PC', 'PCをつける', '打开电脑'], pcC: ['PC 끄기', 'Turn off the PC', 'PCを消す', '关掉电脑'],
  tap: ['수도 틀기', 'Run the tap', '蛇口をひねる', '拧开水龙头'], tapC: ['수도 잠그기', 'Turn off the tap', '蛇口を閉める', '关上水龙头'],
  stove: ['가스레인지 켜기', 'Light the gas stove', 'ガスコンロをつける', '打开煤气灶'], stoveC: ['가스레인지 끄기', 'Turn off the stove', 'ガスコンロを消す', '关掉煤气灶'],
  skel: ['골격 모형 건드리기', 'Touch the skeleton model', '骨格模型に触れる', '碰一下骨骼模型'], mw: ['전자레인지 돌리기', 'Run the microwave', '電子レンジを回す', '启动微波炉'],
  drill: ['드릴 프레스 켜기', 'Start the drill press', 'ボール盤を回す', '启动台钻'], drillC: ['드릴 프레스 끄기', 'Stop the drill press', 'ボール盤を止める', '关掉台钻'],
  drum: ['드럼 쳐 보기', 'Tap the drums', 'ドラムを叩いてみる', '敲一下架子鼓'], gtr: ['기타 줄 튕기기', 'Pluck the guitar', 'ギターの弦を弾く', '拨一下吉他弦'],
  lamp: ['책상 형광등 켜기', 'Turn on the desk light', '机の蛍光灯をつける', '打开书桌灯'], lampC: ['책상 형광등 끄기', 'Turn off the desk light', '机の蛍光灯を消す', '关掉书桌灯'],
  book: ['책 꺼내 보기', 'Take out a book', '本を取り出す', '抽出一本书'], bed: ['침대 커튼 걷기', 'Pull back the bed curtain', 'ベッドのカーテンを開ける', '拉开床帘'], bedC: ['침대 커튼 치기', 'Draw the bed curtain', 'ベッドのカーテンを閉める', '拉上床帘'],
};
export const MSG = {
  lock: [
    ['교과서 줄 옆에 실내화 한 켤레. 문 안쪽에 쪽지가 붙어 있다. “10/13 교복 검사”.', 'Indoor shoes beside a row of textbooks. A note inside the door: "10/13 uniform check".', '教科書の列の横に上履きが一足。扉の内側にメモ。「10/13 制服検査」。', '一排课本旁放着一双室内鞋。门内侧贴着纸条：“10/13 校服检查”。'],
    ['이름표가 없는 칸이다. 공책 표지마다 이름 자리만 칼로 도려냈다.', 'No name tag on this one. On every notebook the name has been cut out with a blade.', '名札のないロッカー。ノートの表紙はどれも名前の所だけ切り抜かれている。', '没有名牌的一格。每本笔记本封面上，写名字的地方都被刀挖掉了。'],
    ['시간표 옆에 “10/11 야자 끝나고 같이 가기”라고 적힌 분홍 쪽지. 답장은 없다.', 'Beside the timetable, a pink note: "10/11 walk home together after night study". No reply.', '時間割の横にピンクのメモ。「10/11 夜自習のあと一緒に帰ろう」。返事はない。', '课程表旁贴着粉色便条：“10/11 晚自习后一起回家”。没有回复。'],
    ['체육복에서 섬유유연제 냄새가 난다. 며칠 전까지 누가 쓰던 칸이다.', 'The gym clothes still smell of fabric softener. Someone was using this days ago.', '体操着から柔軟剤の匂いがする。数日前まで誰かが使っていた。', '运动服上还有柔顺剂的味道。几天前还有人在用。'],
    ['문제집 사이에 끼운 급식표. 먹은 날마다 표시했다. 13일 칸부터는 비어 있다.', 'A lunch menu tucked into a workbook. Each day eaten is ticked. From the 13th on it is blank.', '問題集に挟んだ給食の献立表。食べた日に印がある。13日の欄からは空白だ。', '夹在习题集里的供餐表。吃过的日子都打了勾。从13日那格起就空了。']],
  ldrw: [
    ['출석부 겉장만 남아 있다. 속지 자리에 “교무실 회수”라고 적은 종이가 끼워져 있다.', 'Only the cover of the attendance book is left. In place of the pages, a slip: "Collected by the staff room."', '出席簿は表紙だけ残っている。中身の代わりに“職員室回収”と書いた紙がはさんである。', '点名册只剩封皮。内页的位置夹着一张纸，写着“教务室收回”。'],
    ['분필 반 토막, 빨간 사인펜, 압수한 만화책 한 권. 책갈피로 10월 13일 조회 전달 사항이 꽂혀 있다. “질문은 받지 말 것.”', 'Half a stick of chalk, a red pen, one confiscated comic. Its bookmark is the October 13 assembly memo: "Take no questions."', 'チョークの半かけ、赤いサインペン、没収した漫画が一冊。しおり代わりに10月13日の朝礼連絡がはさんである。“質問は受けないこと。”', '半截粉笔、红色签字笔、一本没收的漫画。里面夹着10月13日集会的通知当书签：“不要接受提问。”'],
    ['서랍이 뻑뻑하다. 당겨 보니 비어 있다. 바닥에 압정 하나가 굴러다닌다.', 'The drawer sticks. Empty when it gives. One thumbtack rolls around the bottom.', '引き出しが固い。引いてみると空だ。底で画鋲が一つ転がる。', '抽屉很紧。拉开来是空的，只有一枚图钉在底下滚。']],
  binX: [
    ['구겨진 조회 원고. “학생은 귀가하던 중”에 빨간 줄이 두 번 그어져 있다.', 'A crumpled assembly script. "The student was on the way home" is underlined twice in red.', 'くしゃくしゃの朝礼原稿。“生徒は帰宅途中”に赤線が二本引いてある。', '揉皱的集会讲稿。“学生在回家途中”下面划了两道红线。'],
    ['찢어진 신문 조각. “서린고 3학년 학생 연락 두절”까지만 남아 있다.', 'A torn strip of newspaper. All that is left: "Seorin High senior out of contact."', '破れた新聞の切れ端。“ソリン高3年生 連絡途絶”までしか残っていない。', '撕碎的报纸一角。只剩下“瑞林高中三年级学生失联”。'],
    ['빈 우유팩과 매점 빵 봉지뿐이다.', 'Just empty milk cartons and snack-bar bread wrappers.', '空の牛乳パックと購買のパンの袋だけだ。', '只有空牛奶盒和小卖部的面包袋。'],
    ['종이류 칸에 가정통신문 한 묶음. “별도 안내가 있을 때까지 휴교합니다.”', 'A bundle of letters home in the paper bin: "School is closed until further notice."', '紙類の所に保護者向けプリントの束。“別途お知らせするまで休校します。”', '废纸格里有一叠家长通知：“停课至另行通知为止。”']],
  broomX: ['빗자루 · 쓰레받기 · 걸레 · 분무기. 철문 안쪽에 매직으로 “방송부는 오늘 청소 빼 주기”라고 적혀 있다.', 'Broom, dustpan, rags, spray bottle. Inside the door in felt pen: "Broadcast club is off cleaning today."', 'ほうき・ちりとり・雑巾・霧吹き。扉の内側にマジックで“放送部は今日の掃除免除”と書いてある。', '扫帚、簸箕、抹布、喷壶。铁门内侧用记号笔写着“广播社今天免打扫”。'],
  curtOn: ['레일이 드르륵 울리며 커튼이 닫혔다. 바깥 불빛이 가려지자 교실이 더 어두워졌다.', 'The rail rattles and the curtains close. With the outside light gone the room feels darker.', 'レールが鳴ってカーテンが閉まった。外の明かりが消え、教室がさらに暗くなった。', '轨道哗啦一响，窗帘合上了。外面的光被挡住，教室更暗了。'],
  curtOff: ['커튼을 걷었다. 창 너머로 운동장이 보인다.', 'I pull the curtains open. The schoolyard lies beyond the glass.', 'カーテンを開けた。窓の向こうに校庭が見える。', '拉开窗帘，窗外是操场。'],
  tvOn: ['지지직— 화면 조정 색띠가 떴다. 교내 방송이 나오지 않을 때 뜨는 화면이다.', 'Bzzt— Color bars. It is what shows when the school channel is off the air.', 'ジジッ— 画面調整のカラーバーが出た。校内放送が流れていないときの画面だ。', '滋滋——出现了彩条。校内广播停播时就是这个画面。'],
  tvOff: ['전원 단추를 눌러도 대기등이 들어오지 않는다. 검은 화면에 손전등 불빛만 비친다.', 'The standby lamp stays dark. The black screen only reflects my flashlight.', '電源を押しても待機ランプがつかない。黒い画面に懐中電灯の光だけが映る。', '按下电源，指示灯也不亮。黑屏上只映着手电的光。'],
  tvBye: ['화면이 가운데 점 하나로 오그라들다 꺼졌다.', 'The picture shrinks to a dot and dies.', '画面が中央の一点に縮んで消えた。', '画面缩成一个点，熄灭了。'],
  pcOn: ['팬이 돌고 화면이 켜졌다. 로그인 창 — 비밀번호를 모르면 더는 들어갈 수 없다.', 'The fan spins up and the screen lights: a login window. No password, no entry.', 'ファンが回り画面がついた。ログイン画面 — パスワードがなければ入れない。', '风扇转起，屏幕亮了：登录窗口。没有密码进不去。'],
  pcOff: ['전원 단추가 헛딸깍거린다. 전기가 들어오지 않는다.', 'The power button clicks uselessly. No electricity.', '電源ボタンが空しく鳴る。電気が来ていない。', '电源键空响了一声。没有电。'], pcBye: ['화면이 꺼지고 팬 소리가 잦아든다.', 'The screen goes dark and the fan winds down.', '画面が消え、ファンの音が静まる。', '屏幕熄灭，风扇声渐渐停了。'],
  tapOn: ['수도관이 덜컹하더니 찬물이 쏟아진다. 손을 적시자 정신이 조금 든다.', 'The pipe knocks and cold water pours out. Wetting my hands clears my head a little.', '水道管がガタンと鳴り、冷たい水が出る。手を濡らすと少し落ち着いた。', '水管咯噔一响，冷水涌出。湿了湿手，清醒了些。'], tapOff: ['수도를 잠갔다. 배수구로 마지막 물이 꾸르륵 빠져나간다.', 'I turn it off. The last of the water gurgles down the drain.', '蛇口を閉めた。最後の水が排水口へ流れていく。', '关上水龙头，最后一点水咕噜噜流走了。'],
  stoveOn: ['딱, 딱— 파란 불꽃이 둥글게 올라왔다. 문틈 바람에 불꽃이 한쪽으로 눕는다.', 'Click, click— Blue flames rise in a ring. A draft under the door bends them to one side.', 'カチ、カチ— 青い炎が輪になって上がった。戸のすき間風で炎が片側へ傾く。', '嗒、嗒——蓝色火苗围成一圈燃起。门缝的风把火苗吹向一边。'], stoveOff: ['불을 껐다. 삼발이가 식으며 톡톡 소리를 낸다.', 'I turn it off. The grate ticks as it cools.', '火を消した。五徳が冷めてチリチリ鳴る。', '关了火，炉架冷却时发出轻轻的噼啪声。'],
  skel: [
    ['손끝이 닿자 뼈마디가 달그락거리며 흔들린다. 나사 하나가 빠져 있다.', 'At my touch the joints clatter and sway. One of the screws is missing.', '指が触れると骨がカタカタ揺れる。ねじが一本抜けている。', '指尖一碰，骨节咔嗒作响地晃动。少了一颗螺丝。'],
    ['흔들림이 멎는 데 한참 걸린다. 받침대 바퀴가 헐겁다.', 'It takes a while to stop swaying. The casters on the stand are loose.', '揺れが止まるまで長くかかる。台の車輪がゆるい。', '晃了好一会儿才停。底座的轮子松了。'],
    ['이번에는 흔들리지 않는다. 목 나사가 풀려 고개만 건드린 쪽으로 돌아온다.', 'It does not sway this time. The neck screw is loose, and only the head turns toward my hand.', '今度は揺れない。首のねじがゆるんでいて、頭だけが触れた側へ回る。', '这次没有晃。脖子的螺丝松了，只有头朝碰它的一边转过来。']],
  mwOn: ['웅— 노란 불이 켜지고 빈 접시가 돈다. 유리문에 “사용 후 닦을 것” 쪽지.', 'Hum— A yellow light comes on and the empty plate turns. A note on the door: "Wipe after use".', 'ブーン— 黄色い明かりがつき、空の皿が回る。ガラス戸に「使用後は拭くこと」のメモ。', '嗡——黄灯亮起，空盘子转着。玻璃门上贴着“用后请擦净”。'], mwOff: ['단추를 눌러도 표시창이 깜깜하다.', 'The display stays dark.', 'ボタンを押しても表示は真っ暗だ。', '按了按钮，显示屏还是黑的。'],
  drillOn: ['모터가 돈다. 받침에 누런 쇳가루가 남아 있다. 열쇠를 깎은 가루다.', 'The motor turns. Yellow filings lie on the base. They come from cutting a key.', 'モーターが回る。台に黄色い金属粉が残っている。鍵を削った粉だ。', '电机转起来。底座上留着黄色的金属屑，是磨钥匙磨出来的。'], drillOff: ['벨트가 헐겁게 돌다 멈췄다.', 'The belt slackens and stops.', 'ベルトが緩く回って止まった。', '皮带松松地转了几圈，停了。'], drillNo: ['스위치가 헛돈다. 전기가 없다.', 'The switch does nothing. No power.', 'スイッチが空回りする。電気がない。', '开关空转，没有电。'],
  drum: [['둥— 하고 울린 소리가 방음벽에 먹혀 금세 사라졌다.', 'A thud, swallowed at once by the soundproof walls.', 'ドン—という音は防音壁に吸われてすぐ消えた。', '咚——声音立刻被隔音墙吞掉了。'], ['심벌이 길게 떨린다. 손으로 잡자 멎는다.', 'The cymbal rings on. It stops when I hold it.', 'シンバルが長く震える。手でつかむと止まった。', '镲片震了很久。用手一捏就停了。']],
  gtr: [['쨍— 줄 하나가 반음쯤 내려앉아 있다.', 'Twang — one string has dropped about a semitone.', 'ビーン—弦が一本、半音ほど下がっている。', '铮——有一根弦低了约半个音。'], ['앰프가 꺼져 있는데 울림이 오래 남는다.', 'The amp is off, yet the note hangs in the air.', 'アンプは切れているのに、余韻が長く残る。', '音箱没开，余音却久久不散。']],
  lampOn: ['깜빡, 깜빡— 형광등이 켜졌다. 칸막이 안쪽에 “집중!”이라고 쓴 쪽지가 붙어 있다.', 'Flicker, flicker — the tube lights up. A note inside the partition says "Focus!".', 'チカ、チカ—蛍光灯がついた。仕切りの内側に「集中！」のメモ。', '闪了两下，灯管亮了。隔板里贴着“专心！”的纸条。'], lampNo: ['스위치를 올려도 켜지지 않는다.', 'I flip the switch. Nothing.', 'スイッチを入れてもつかない。', '拨了开关，没亮。'],
  book: [
    ['『한국 현대 단편선』. 대출 카드 마지막 줄: 2008. 10. 10. 반납 도장이 없다.', '"Modern Korean Short Stories". Last line on the card: 2008. 10. 10. No return stamp.', '『韓国現代短編選』。貸出カードの最後の行：2008. 10. 10。返却印がない。', '《韩国现代短篇选》。借书卡最后一行：2008. 10. 10。没有归还章。'],
    ['『수학의 기초』. 여백마다 연필로 그린 방송실 마이크. 귀퉁이에 “3-2”.', '"Foundations of Mathematics". A broadcast mic pencilled in every margin. "3-2" in one corner.', '『数学の基礎』。余白ごとに鉛筆で描いた放送室のマイク。隅に「3-2」。', '《数学基础》。每页空白处都用铅笔画着广播室的麦克风。角上写着“3-2”。'],
    ['『별자리 이야기』. 책갈피 대신 끼운 네잎클로버가 바싹 말랐다.', '"Stories of the Constellations". A four-leaf clover used as a bookmark has dried to paper.', '『星座の話』。しおり代わりの四つ葉のクローバーがからからに乾いている。', '《星座的故事》。当书签的四叶草已经干透了。'],
    ['백과사전 한 권이 거꾸로 꽂혀 있었다. 바로 꽂았더니 옆 책이 툭, 앞으로 나온다.', 'One encyclopedia was upside down. I set it right, and the next book nudges itself forward.', '百科事典が一冊逆さまだった。直すと、隣の本がコトッと前に出てきた。', '有一本百科全书插反了。我把它插正，旁边那本却啪地往外冒了一截。']],
  bedOn: ['커튼을 걷었다. 구겨진 시트에 누군가 누웠던 자국이 남아 있다.', 'I pull the curtain back. The creased sheet still holds the shape of someone.', 'カーテンを開けた。しわの寄ったシーツに誰かが寝ていた跡が残っている。', '拉开床帘。皱巴巴的床单上还留着有人躺过的痕迹。'], bedOff: ['커튼을 쳤다. 고리 하나가 빠져 끝자락이 늘어진다.', 'I draw the curtain. One hook is missing, and the end sags.', 'カーテンを引いた。フックが一つ外れて端が垂れている。', '拉上了帘子。掉了一个挂钩，边上垂了下来。'],
};
const R = n => 'room/SM_RM_' + n;
const hash = (a, b, k = 0) => { const v = Math.sin(a * 12.9898 + b * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
// 종류별 자리: 모델 이름 → [종류, 서는 곳(모델 지역 x, z), 높이, 반경, 방마다 최대 수]
const SITE = {
  LOCK: ['lock', -.179, .52, 1.0, 1.0, 2], BROOM: ['broom', 0, .52, 1.0, 1.1, 1], LECT: ['ldrw', .22, -.62, .9, 1.05, 1], TV: ['tv', 0, .95, 1.5, 1.4, 1], LCD: ['pc', 0, .62, .95, 1.05, 5],
  LABT: ['tap', 0, .86, 1.0, 1.05, 2, { x: 0, z: -.01, y0: .69, y1: 1.14 }], LABD: ['tap', -.70, -.75, 1.0, 1.05, 1, { x: -.70, z: -.04, y0: .72, y1: 1.165 }], SINKU: ['tap', 0, .60, 1.0, 1.0, 1, { x: 0, z: -.03, y0: .675, y1: 1.094 }],
  COOK: ['stove', -.46, .78, .95, 1.0, 3], COOK2: ['tap', .46, .78, 1.0, 1.0, 2, { x: .46, z: -.09, y0: .665, y1: 1.084 }], CRTC: ['tv', .2, .72, 1.0, 1.2, 1], COOKD: ['stove', -.61, .78, .95, 1.0, 1], SKEL: ['skel', 0, .55, 1.3, 1.15, 1], MWV: ['mw', 0, .75, 1.0, 1.05, 1], DRLP: ['drill', 0, .60, 1.1, 1.1, 1],
  DSET: ['drum', 0, 1.0, .9, 1.3, 1], GTR: ['gtr', 0, .55, .9, 1.0, 1], CARR: ['lamp', 0, .62, 1.0, .95, 6], BKS1: ['book', 0, .52, 1.2, 1.0, 3], BKS2: ['book', 0, .52, 1.2, 1.0, 2], NCUR: ['bed', .55, -.45, 1.2, 1.1, 2],
};
export function planRooms(b) {
  const out = [], FH = (b.spec && b.spec.FH) || 3.6, rooms = (b.props || []).filter(p => p.kind === 'room' && p.x1 != null), used = {};
  const free = (x, z, y0) => !(b.col || []).some(k => x > k.x1 - .1 && x < k.x2 + .1 && z > k.z1 - .1 && z < k.z2 + .1 && (k.y1 ?? 0) < y0 + 1.3 && (k.y2 ?? 9) > y0 + .3);
  const busy = (b.props || []).filter(p => p.x != null && /^(note|tape|search|piano|principalSpot)$/.test(p.kind));
  const list = (b.models || []).filter(m => m.name.startsWith('room/') && !m.bc && !m.set && SITE[m.name.slice(11)]).flatMap(m => SITE[m.name.slice(11) + '2'] && m.name.endsWith('COOK') ? [[m, hash(m.x, m.z, 5), 'COOK'], [m, hash(m.x, m.z, 6), 'COOK2']] : [[m, hash(m.x, m.z, 5), m.name.slice(11)]]).sort((p, q) => (q[0].life ? 1 : 0) - (p[0].life ? 1 : 0) || p[1] - q[1]);
  for (const [m, , site] of list) {
    const [kind, x, z, h, r, max, at] = SITE[site], y0 = Math.floor((m.y + .3) / FH) * FH, f = Math.round(y0 / FH); if (kind === 'lock' && !m.life) continue;
    const [ix, iz] = localAt(m, 0, .3), rm = rooms.find(q => q.floor === f && ix > q.x1 - .02 && ix < q.x2 + .02 && iz > q.z1 - .02 && iz < q.z2 + .02); if (!rm) continue; const key = kind + '|' + rm.floor + '|' + rm.x1; if ((used[key] || 0) >= max) continue;
    const spots = site === 'TV' ? [[0, .95], [.75, 1.0], [-.75, 1.0], [0, 1.45], [.6, 1.5], [-.6, 1.5], [0, 1.9]] : kind === 'pc' && rm.type === 'class' ? [[.95, -.1], [-.95, -.1], [0, .8]] : [[x, z], [x + .25, z + .06], [x - .25, z + .06], [x, z + .18], ...(kind === 'tap' && m.name.endsWith('LABT') ? [[1.15, 0], [-1.15, 0], [0, -.86]] : [])];   // 앞이 막혔으면 옆에서
    const s = spots.map(([a, c]) => localAt(m, a, c)).find(([lx, lz]) => lx > rm.x1 + .1 && lx < rm.x2 - .1 && lz > rm.z1 + .1 && lz < rm.z2 - .1 && free(lx, lz, y0)); if (!s) continue;
    if (busy.some(p => Math.abs((p.y ?? 0) - y0 - 1) < 1.3 && Math.hypot(p.x - s[0], p.z - s[1]) < .5) || out.some(q => q.y0 === y0 && Math.hypot(q.lx - s[0], q.lz - s[1]) < .55)) continue;
    used[key] = (used[key] || 0) + 1; out.push({ kind, m, lx: s[0], lz: s[1], h, r, y0, at, room: rm });
  }
  for (const rm of rooms.filter(q => q.type === 'class')) {   // 방 단위: 분리수거함(가운데 통) · 커튼
    const y0 = rm.floor * FH, near = (m, n) => m.name === R(n) && Math.abs(m.y - y0 - 1) < 1.5 && m.x > rm.x1 - .1 && m.x < rm.x2 + .1 && m.z > rm.z1 - .1 && m.z < rm.z2 + .1, bf = (b.models || []).filter(m => near(m, 'BINF')), cu = (b.models || []).filter(m => near(m, 'CURT'));
    if (bf.length === 3) out.push({ kind: 'bin', m: bf[1], lx: bf[1].x, lz: bf[1].z - .45, h: .8, r: 1.2, y0, room: rm });
    if (cu.length) out.push({ kind: 'curt', m: cu[0], all: cu, lx: (rm.x1 + rm.x2) / 2, lz: rm.z2 - .55, h: 1.6, r: 1.4, y0, room: rm });
  }
  return out;
}

export function installRoomLife({ THREE, scene, world, RBG, sfx = {}, P, power = () => false, lang = () => 'ko', cloneModel, raf }) {
  if (!RBG || !RBG.BLD) return 0;
  const K = makeLife({ THREE, scene, world, sfx, lang, cloneModel, raf }), { t4, snd, run, canvas, rig, hide, show, box, plane, glow, mat, pcScreen } = K, get = n => K.get(R(n)); let count = 0;
  const add3 = (src, dst, x, y, z) => { src.position.set(x, y, z); dst.add(src); return src; };
  // 예전 글 상호작용(interactionsPlus.js)의 같은 자리 지점을 이어받는다 — 글은 그대로 쓰고 움직임만 얹는다
  const take = (label, x, z, y0) => { const i = world.props.findIndex(p => p.plus && p.label === label && Math.abs(p.rbY - y0) < .1 && Math.hypot(p.x - x, p.z - z) < 1.6); return i < 0 ? null : world.props.splice(i, 1)[0]; };
  // 문 하나(왼쪽 경첩): 닫힌 모델 → 몸통 + 문짝
  const door = (s, b, parts, at, ang, sound = 'locker') => { const go = () => run(dt => { const to = s.open ? ang : 0; s.a = ease(s.a || 0, to, dt, s.open ? 5 : 8); if (s.d) s.d.rotation.y = -s.a; return s.a !== to; });
    return () => { s.open = !s.open; if (s.open) { K.puff(b, s.m, [at[0] * .5, 1.72, .1], 'doorDust', { n: s.dust ? .2 : .5, a: .8, scale: .8, box: [.13, .02, .1] }); s.dust = 1; } snd(s.open ? sound : 'lockerShut', .6); if (!s.rig) { s.rig = true; Promise.all(parts.map(get)).then(([body, leaf]) => { const g = rig(b, s.m, s.kind); g.add(body); s.d = add3(leaf, g, ...at); (s.onRig || (() => {}))(g); hide(b, s.m); go(); }).catch(e => K.fail(s.kind, e)); } else go(); }; };
  const water = () => mat('water', () => new THREE.MeshStandardMaterial({ color: 0xc4d8de, roughness: .06, transparent: true, opacity: .46, depthWrite: false }));
  const soft = () => S1 ||= canvas(64, 64, (q, w, h) => { const g = q.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, '#fff'); g.addColorStop(.45, '#777'); g.addColorStop(1, '#000'); q.fillStyle = g; q.fillRect(0, 0, w, h); }); let S1 = null;   // 가산 빛 번짐 (가장자리가 스러진다)
  const bars = () => mat('bars', () => new THREE.MeshBasicMaterial({ map: canvas(256, 144, (q, w, h) => { ['#c8c8c0', '#c0b820', '#20b0b8', '#28a838', '#b030a8', '#b02820', '#2030a8'].forEach((c, i) => { q.fillStyle = c; q.fillRect(i * w / 7, 0, w / 7 + 1, h * .72); }); q.fillStyle = '#101010'; q.fillRect(0, h * .72, w, h); for (let i = 0; i < 5; i++) { q.fillStyle = ['#081028', '#e8e8e0', '#200838', '#101010', '#282828'][i]; q.fillRect(i * w / 5, h * .74, w / 5, h * .26); } q.fillStyle = 'rgba(16,16,20,.85)'; q.fillRect(w * .19, h * .37, w * .62, h * .17); q.fillStyle = '#e8e8e0'; q.font = 'bold 15px sans-serif'; q.textAlign = 'center'; q.fillText('방송 시간이 아닙니다', w / 2, h * .485); }), color: 0xb8b8b8 }));

  const KIND = {
    lock(s, b) { s.label = () => s.open ? TXT.lockC : TXT.lock; const f = door(s, b, ['LOCKO', 'LOCKD'], [-.35769, .8, .196], 1.75); return () => { f(); return s.open ? t4(MSG.lock[s.i % MSG.lock.length]) : ''; }; },
    broom(s, b) { s.label = () => s.open ? TXT.broomC : TXT.broom; take('청소함 열어 보기', ...b.toWorld(s.q.lx, s.q.lz), s.q.y0);
      s.onRig = g => { let tag = null; const w = new THREE.Vector3(); (b.root || scene).traverse(o => { if (o.name === 'RB_cleanLabel' && Math.hypot(o.getWorldPosition(w).x - g.position.x, w.z - g.position.z) < .5 && Math.abs(w.y - g.position.y - 1.35) < .3) tag = o; }); if (tag) { g.updateMatrixWorld(true); s.d.updateMatrixWorld(true); s.d.attach(tag); } };   // 「청소함」 명패도 문을 따라 돈다
      const f = door(s, b, ['BROOMO', 'BROOMD'], [-.275, 0, .233], 1.9); return () => { f(); return s.open ? t4(MSG.broomX) : ''; }; },
    ldrw(s, b) { s.label = () => s.open ? TXT.ldrwC : TXT.ldrw; take('교탁 서랍 열어 보기', ...b.toWorld(s.q.lx, s.q.lz), s.q.y0);
      const go = () => run(dt => { const to = s.open ? 1 : 0; s.a = ease(s.a || 0, to, dt, 7); if (s.d) { s.d.position.z = -.293 - s.a * .235; s.d.visible = s.a > 0; } return s.a !== to; });
      return () => { s.open = !s.open; if (s.open) { K.puff(b, s.m, [.219, .84, -.42], 'chalk', { n: s.dust ? .3 : .7, box: [.12, .01, .08] }); s.dust = 1; }   // 서랍 안 분필 가루
        snd('slide'); if (!s.rig) { s.rig = true; get('LDRW').then(d => { const g = rig(b, s.m, 'ldrw'); d.rotation.y = Math.PI; s.d = add3(d, g, .219, .795, -.293); go(); }).catch(e => K.fail('ldrw', e)); } else go();
        return s.open ? t4(MSG.ldrw[(s.i + (s.k = (s.k ?? -1) + 1)) % 3]) : ''; }; },
    bin(s, b) { s.label = () => TXT.bin; take('분리수거함 들여다보기', ...b.toWorld(s.q.lx, s.q.lz), s.q.y0);
      return () => { const go = () => { s.t = 0; if (!s.on) { s.on = true; run(dt => { s.t += dt; const e = Math.exp(-2.4 * s.t); s.f.rotation.x = -.66 + .95 * e * Math.cos(s.t * 7); if (e < .01) { s.f.rotation.x = -.66; s.on = false; return false; } return true; }); } };
        if (!s.rig) { s.rig = true; get('BINF').then(f => { const g = rig(b, s.m, 'bin'); f.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.set(s.m.tint ?? 0xffffff); } }); g.add(f); s.f = f; hide(b, s.m); go(); }).catch(e => K.fail('bin', e)); } else if (s.f) go();
        snd('clank', .4); return t4(MSG.binX[(s.i + (s.k = (s.k ?? -1) + 1)) % 4]); }; },
    curt(s, b) { s.label = () => s.open ? TXT.curtC : TXT.curt; take('커튼 치기', ...b.toWorld(s.q.lx, s.q.lz), s.q.y0); const { x1, x2, z2 } = s.q.room, W = (x2 - x1 - 1.1) / 2;   // open = 친 상태
      return () => { s.open = !s.open; snd('slide'); setTimeout(() => snd('slide'), 160);
        if (!s.p) { const g = rig(b, { x: (x1 + x2) / 2 + .1, y: s.q.y0 + 1.72, z: z2 - .15, ry: Math.PI }, 'curt'), mt = new THREE.MeshStandardMaterial({ color: 0xa89a78, roughness: .95, side: THREE.DoubleSide }), geo = new THREE.PlaneGeometry(W, 1.55, 64, 1), p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) + W / 2) * 26) * .028); geo.computeVertexNormals();
          s.p = [-1, 1].map(q => { const h = new THREE.Group(), me = new THREE.Mesh(geo, mt); me.position.x = -q * W / 2; me.receiveShadow = true; h.position.x = q * W; h.add(me); g.add(h); return h; }); s.g = g; }   // 양 끝에서 가운데로 두 폭
        if (s.open) { s.g.visible = true; s.q.all.forEach(m => hide(b, m)); }
        run(dt => { const to = s.open ? 1 : .1; s.a = ease(s.a ?? .1, to, dt, 4); s.p.forEach(h => { h.scale.x = s.a; }); if (s.a === to) { if (!s.open) { s.g.visible = false; s.q.all.forEach(m => show(b, m)); } return false; } return true; });
        return t4(s.open ? MSG.curtOn : MSG.curtOff); }; },
    tv(s, b) { const T = s.q.room.type === 'class' ? [TXT.tv, TXT.tvC] : [TXT.tvR, TXT.tvRC]; s.label = () => T[s.on ? 1 : 0]; const off = () => { s.on = false; if (s.scr) s.scr.visible = false; };
      return () => { snd('click'); if (s.on) { off(); return t4(MSG.tvBye); } if (!power()) return t4(MSG.tvOff);
        s.on = true; snd('staticNoise', .8); if (!s.scr) { const crt = s.m.name.endsWith('CRTC'), g = rig(b, s.m, 'tv'), h = new THREE.Group(); if (crt) h.position.set(-.035, .7775, .1395); else { h.position.set(0, 0, .17); h.rotation.x = .10; } g.add(h); s.scr = plane(h, bars(), crt ? .455 : .866, crt ? .28 : .486, 0, .030, .0774); s.sh = plane(h, new THREE.MeshBasicMaterial({ color: 0x050508, transparent: true, opacity: .4, depthWrite: false }), .13, .36, 0, .06, .0779); s.scr.attach(s.sh); }
        s.scr.visible = true; let t = 0; run((dt, now) => { t += dt; if (!s.on) return false; if (!power()) { off(); return false; } const j = t < .5 ? Math.random() : 1; s.scr.scale.y = .9 + .1 * j; s.sh.visible = false; if (t > 45) { off(); return false; } return true; });
        return t4(MSG.tvOn); }; },
    pc(s, b) { s.label = () => s.on ? TXT.pcC : TXT.pc; const off = () => { s.on = false; if (s.scr) s.scr.visible = false; }, title = s.q.room.type === 'computer' ? '컴퓨터실 로그온' : '학급 PC 로그인';
      return () => { snd('click'); if (s.on) { off(); return t4(MSG.pcBye); } if (!power()) return t4(MSG.pcOff);
        s.on = true; if (!s.scr) s.scr = plane(rig(b, s.m, 'pc'), pcScreen(title, 0), .378, .288, 0, .2540, .0092, -.07); s.scr.visible = true; s.scr.material = pcScreen(title, 0); let t = 0;
        run(dt => { t += dt; if (!s.on) return false; if (!power()) { off(); return false; } if (t > 1.8 && s.scr.material !== pcScreen(title, 1)) { s.scr.material = pcScreen(title, 1); snd('click'); } return true; }); return t4(MSG.pcOn); }; },
    tap(s, b) { const { x, z, y0, y1 } = s.q.at, L = y1 - y0; s.label = () => s.on ? TXT.tapC : TXT.tap;   // 물줄기 + 바닥 물결 · 7초 뒤 저절로 잠긴다
      return () => { if (s.on) { s.on = false; snd('drip'); return t4(MSG.tapOff); } s.on = true; snd('faucet', 6); if (P && !(s.cd > Date.now())) { s.cd = Date.now() + 30000; P.fear = Math.max(0, (P.fear || 0) - .05); }
        if (!s.w) { const g = rig(b, s.m, 'tap'); s.w = new THREE.Mesh(new THREE.CylinderGeometry(.0065, .0085, L, 8, 1, true), water()); s.w.position.set(x, y0 + L / 2, z); g.add(s.w); s.r = [0, 1].map(() => { const r = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 20), water()); r.rotation.x = -Math.PI / 2; r.position.set(x, y0 + .004, z); g.add(r); return r; }); }
        s.w.visible = true; let t = 0; run((dt, now) => { t += dt; const on = s.on && t < 7, f = Math.min(1, t * 6); s.w.scale.set(1 + Math.sin(now * .05) * .12, f, 1 + Math.cos(now * .043) * .12); s.w.position.y = y1 - L / 2 * f; s.r.forEach((r, i) => { const u = (t * 1.6 + i * .5) % 1; r.visible = on && f === 1; r.scale.setScalar(.012 + u * .055); });
          if (!on) { s.on = false; s.w.visible = false; return false; } return true; }); return t4(MSG.tapOn); }; },
    stove(s, b) { s.label = () => s.on ? TXT.stoveC : TXT.stove; const X = s.m.name.endsWith('COOKD') ? -.61 : -.46;   // 파란 불꽃 (화구 하나 · 가산 혼합) · 20초 뒤 저절로 꺼진다
      return () => { if (s.on) { s.on = false; snd('click'); return t4(MSG.stoveOff); } s.on = true; snd('spark'); setTimeout(() => snd('wind'), 260);
        if (!s.f) { const g = rig(b, s.m, 'stove'); s.f = new THREE.Group(); s.f.position.set(X - .15, .876, .125); const bl = mat('fl1', () => glow(0x2a6cff, .75, { side: THREE.DoubleSide })), wh = mat('fl2', () => glow(0x9fd0ff, .55, { side: THREE.DoubleSide })), cone = new THREE.ConeGeometry(.006, .034, 6, 1, true); cone.translate(0, .017, 0);
          for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, m = new THREE.Mesh(cone, k % 2 ? bl : wh); m.position.set(Math.cos(a) * .040, 0, Math.sin(a) * .040); s.f.add(m); } const halo = new THREE.Mesh(new THREE.CircleGeometry(.11, 24), mat('fl3', () => glow(0x1f4fd0, .20, { map: soft() }))); halo.rotation.x = -Math.PI / 2; halo.position.y = -.002; s.f.add(halo); g.add(s.f); }
        s.f.visible = true; let t = 0; run((dt, now) => { t += dt; const lean = Math.min(1, Math.max(0, t - 1.2)) * .55; s.f.children.forEach((m, k) => { if (k > 15) return; m.scale.y = Math.min(1, t * 3) * (.85 + .25 * Math.sin(now * .021 + k * 1.7) + .12 * Math.sin(now * .057 + k)); m.rotation.z = lean; }); if (!s.on || t > 20) { s.on = false; s.f.visible = false; return false; } return true; }); return t4(MSG.stoveOn); }; },
    skel(s, b) { s.label = () => TXT.skel; s.k = 0;   // 흔들흔들 → 세 번째에는 천천히 이쪽을 돌아본다
      return () => { const k = Math.min(2, s.k++); snd('rattle', k === 2 ? 4 : 10); if (k === 2 && P) P.fear = Math.min(1, (P.fear || 0) + .06);
        const go = () => { let t = 0; const g = s.g, y = s.y0, to = P ? Math.atan2(P.x - g.position.x, P.z - g.position.z) : y, d = Math.atan2(Math.sin(to - g.rotation.y), Math.cos(to - g.rotation.y)), from = g.rotation.y; s.run = (s.run || 0) + 1; const id = s.run;
          run(dt => { t += dt; if (id !== s.run) return false; if (k === 2) { const u = Math.min(1, t / 3.2); g.rotation.y = from + d * u * u * (3 - 2 * u); return u < 1; } const e = Math.exp(-.9 * t); g.rotation.y = from + .42 * e * Math.sin(t * 4.2); g.rotation.z = .035 * e * Math.sin(t * 6.1); if (e < .02) { g.rotation.y = from; g.rotation.z = 0; return false; } return true; }); };
        if (!s.rig) { s.rig = true; get('SKEL').then(m => { s.g = rig(b, s.m, 'skel'); s.y0 = s.g.rotation.y; s.g.add(m); hide(b, s.m); go(); }).catch(e => K.fail('skel', e)); } else if (s.g) go(); return t4(MSG.skel[k]); }; },
    mw(s, b) { s.label = () => TXT.mw; return () => { if (s.on) return ''; snd('beep'); if (!power()) return t4(MSG.mwOff); s.on = true; if (!s.w) { const g = rig(b, s.m, 'mw'); s.w = plane(g, mat('mw', () => glow(0xffc060, .5)), .27, .19, -.065, .163, .2072); s.pl = new THREE.Mesh(new THREE.CylinderGeometry(.075, .06, .012, 20), mat('mwp', () => new THREE.MeshBasicMaterial({ color: 0x6a5a40 }))); s.pl.scale.z = .22; s.pl.position.set(-.065, .10, .2080); g.add(s.pl); }
        s.w.visible = s.pl.visible = true; snd('copier'); let t = 0; run(dt => { t += dt; s.pl.rotation.y += dt * 2; if (t > 5 || !power()) { if (power()) snd('ding'); s.w.visible = s.pl.visible = s.on = false; return false; } return true; }); return t4(MSG.mwOn); }; },
    drill(s, b) { s.label = () => s.on ? TXT.drillC : TXT.drill;
      return () => { snd('click'); if (s.on) { s.on = false; return t4(MSG.drillOff); } if (!power()) return t4(MSG.drillNo); s.on = true; snd('genChug', .5); if (P) P.fear = Math.min(1, (P.fear || 0) + .03);
        if (!s.d) { const g = rig(b, s.m, 'drill'); s.d = new THREE.Group(); s.d.position.set(0, .985, .11); const mt = mat('bit', () => new THREE.MeshStandardMaterial({ color: 0x9a9ea2, metalness: .8, roughness: .35 })); for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.018, .012, .005), mt); m.position.y = .05 - k * .014; m.rotation.y = k * .7; s.d.add(m); } g.add(s.d); }
        let t = 0, n = 0; run(dt => { t += dt; const on = s.on && power() && t < 6; s.v = ease(s.v || 0, on ? 1 : 0, dt, 3); s.d.rotation.y += dt * 60 * s.v; if (on && t > (n + 1) * 1.1) { n++; snd('genChug', .4); } if (!on) s.on = false; return on || s.v > 0; }); return t4(MSG.drillOn); }; },
    drum(s, b) { s.label = () => TXT.drum; s.k = 0; return () => { const k = s.k++ % 2; k ? (snd('clank', .7), snd('thump', 1)) : snd('thump', 2); if (!s.c) { const g = rig(b, s.m, 'drum'); s.c = new THREE.Mesh(new THREE.CylinderGeometry(.242, .242, .002, 28), mat('cym', () => new THREE.MeshStandardMaterial({ color: 0xb08a3a, metalness: .9, roughness: .3 }))); s.c.position.set(.55, 1.084, .16); g.add(s.c); }
        let t = 0; run(dt => { t += dt; const e = Math.exp(-1.6 * t); s.c.rotation.z = .16 * e * Math.sin(t * 16); s.c.rotation.x = .10 * e * Math.sin(t * 13); if (e < .02) { s.c.rotation.set(0, 0, 0); return false; } return true; }); return t4(MSG.drum[k]); }; },
    gtr(s) { s.label = () => TXT.gtr; s.k = 0; return () => { [82.4, 110, 146.8, 185, 246.9, 311.1].forEach((f, i) => setTimeout(() => snd('note', f), i * 70)); return t4(MSG.gtr[s.k++ % 2]); }; },
    lamp(s, b) { s.label = () => s.on ? TXT.lampC : TXT.lamp; const off = () => { s.on = false; if (s.l) s.l.visible = false; };   // 선반 밑 형광등 (빛은 발광판 + 책상 위 가산 판)
      return () => { snd('click'); if (s.on) { off(); return ''; } if (!power()) return t4(MSG.lampNo); s.on = true; snd('tubeBuzz'); if (!s.l) { const g = rig(b, s.m, 'lamp'); s.l = new THREE.Group(); box(s.l, mat('tube', () => new THREE.MeshBasicMaterial({ color: 0xf2f8f0 })), -.40, .40, .951, .981, -.156, -.124); const pool = plane(s.l, mat('pool', () => glow(0xdfeee0, .17, { map: soft() })), 1.10, .62, 0, .7535, -.02, -Math.PI / 2); plane(s.l, mat('pool2', () => glow(0xdfeee0, .11, { map: soft() })), .92, .24, 0, .87, -.272); pool.renderOrder = 2; g.add(s.l); }
        let t = 0; run(dt => { t += dt; if (!s.on) return false; if (!power()) { off(); return false; } s.l.visible = t > .9 || Math.sin(t * 40) > .3; return true; }); return t4(MSG.lampOn); }; },
    book(s, b) { s.label = () => TXT.book; return () => { if (s.busy) return ''; s.busy = true; snd('paper'); if (!s.bk) { const g = rig(b, s.m, 'book'), c = [0x2f4f8a, 0x8a2f2f, 0x2f7a4a, 0x7a5a2a][s.i % 4]; s.bk = new THREE.Group(); box(s.bk, new THREE.MeshStandardMaterial({ color: c, roughness: .7 }), -.016, .016, 0, .235, -.17, 0); box(s.bk, mat('pg', () => new THREE.MeshStandardMaterial({ color: 0xe8e2d0, roughness: .95 })), -.013, .013, .004, .2355, -.168, -.004); s.bk.position.set(.06, 1.27, .10); g.add(s.bk); }
        s.bk.visible = true; let t = 0; run(dt => { t += dt; const u = t < .7 ? t / .7 : t < 3.4 ? 1 : Math.max(0, 1 - (t - 3.4) / .7), e = u * u * (3 - 2 * u); s.bk.position.z = .10 + e * .24; s.bk.rotation.y = e * .9; s.bk.rotation.x = -e * .25; if (t > 4.1) { s.bk.visible = false; s.busy = false; snd('slide'); return false; } return true; }); return t4(MSG.book[(s.i + (s.k = (s.k ?? -1) + 1)) % MSG.book.length]); }; },
    bed(s, b) { s.label = () => s.open ? TXT.bedC : TXT.bed; return () => { s.open = !s.open; snd('slide'); const go = () => run(dt => { const to = s.open ? .22 : 1; s.a = ease(s.a ?? 1, to, dt, 4); if (s.c) s.c.scale.x = s.a; return s.a !== to; });   // 레일을 따라 벽 쪽으로 모인다
        if (!s.rig) { s.rig = true; get('NCUR').then(m => { const g = rig(b, s.m, 'bed'), h = new THREE.Group(); h.position.x = -.95; m.position.x = .95; h.add(m); g.add(h); s.c = h; hide(b, s.m); go(); }).catch(e => K.fail('bed', e)); } else go(); return t4(s.open ? MSG.bedOn : MSG.bedOff); }; },
  };
  for (const b of RBG.BLD) {
    if (!b.models || !b.toWorld) continue; const idx = {};
    for (const q of planRooms(b)) { const s = { m: q.m, q, kind: q.kind, i: idx[q.kind] = (idx[q.kind] ?? -1) + 1 }, fn = KIND[q.kind](s, b); K.add(b, q, s, fn); count++; }
  }
  return count;
}
