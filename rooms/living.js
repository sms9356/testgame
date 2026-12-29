// 생활 소품 (v566): 이미 짜 둔 방 배치 위에 손때 묻은 물건을 얹는다 — 팩시밀리 · 축하 난 · 서류함 · 지우개 털이 · 무릎담요 · 어항 · 코팅기 · 석유난로 · 작두 재단기 · 환등기 · 필통 · 분리수거함 · 지구본 · 쓰레기봉투 · 의자 방석
//   모델은 tools/tex/living_kit.py (fac/SM_FAC_*). 단서 · 퍼즐 · 세이브와 무관 · 새 조명 0. 저사양에서는 배치표를 쓰지 않으므로 함께 빠진다
//   PLACE['방 종류'] = [모델, x, z, 방향, 바닥에서 높이, 이름표] — 건물 로컬 좌표 (가구 윗면 자리는 각 방의 plan 을 따른다)
const PI = Math.PI, HP = PI / 2;
export const LIV_SZ = { FAXM: [.44, .40, .17], ORCH: [.62, .62, .57], STRY: [.28, .36, .25], ERCL: [.30, .24, .23], BLNK: [.38, .30, .10], AQUA: [.52, .29, .42], LAMI: [.49, .27, .12], OILH: [.49, .34, .55], GUIL: [.39, .52, .20], SLPJ: [.36, .36, .19], PNCS: [.22, .20, .06], RECY: [1.02, .35, .92], GLOB: [.26, .24, .39], TRBG: [.80, .40, .56], CUSH: [.46, .41, .05] };
export const PLACE = {
  'main:principal': [['ORCH', -7.93, 2.75, -HP, .93, 'lvOrch'], ['ORCH', -11.20, 9.56, PI, .76], ['GLOB', -13.90, 9.58, PI, .76, 'lvGlob1']],
  'main:counsel': [['ORCH', 22.68, .43, 0, .90, 'lvOrch'], ['BLNK', 21.66, 3.02, HP, .45, 'lvBlnk1']],
  'main:career': [['GLOB', -16.22, 5.87, HP, .85, 'lvGlob2'], ['LAMI', -12.04, .28, 0, .85, 'lvLami'], ['FAXM', -12.70, 9.56, PI, .90, 'lvFaxm']],
  'main:meeting': [['FAXM', 11.32, 9.57, PI, .93, 'lvFaxm']],
  'main:teacher': [['AQUA', 25.85, 2.45, HP, .90, 'lvAqua'], ['STRY', 25.86, 3.35, HP, .90, 'lvStry1'], ['CUSH', 31.78, 3.40, 3.6, .458], ['CUSH', 30.27, 3.09, 2.5, .458], ['CUSH', 30.74, 5.57, 1.5, .458], ['CUSH', 32.46, 5.60, -1.9, .458]],
  'main:library': [['GLOB', 20.56, 9.84, PI, .85, 'lvGlob3'], ['LAMI', 25.17, 1.62, -HP, .90, 'lvLami']],
  'main:council': [['GUIL', 41.72, 8.32, PI, .77, 'lvGuil'], ['LAMI', 40.29, .35, 0, .93, 'lvLami']],
  'main:storage': [['SLPJ', -25.02, 5.32, HP, .74, 'lvSlpj1'], ['OILH', -21.40, 9.60, PI, .012, 'lvOilh']],
  'main:avroom': [['SLPJ', 16.15, 3.05, -HP, .93, 'lvSlpj2']],
  'main:archive': [['STRY', 25.15, 7.44, -HP, .93, 'lvStry2']],
  'main:study': [['BLNK', 9.96, .35, 0, .90, 'lvBlnk2'], ['PNCS', 8.05, 4.50, HP, .75, 'lvPncs'], ['PNCS', 10.20, 6.70, -HP, .75], ['PNCS', 11.07, 7.60, HP, .75]],
  'main:club': [['SLPJ', 39.83, .36, 0, .90, 'lvSlpj3']],
  'annex:lounge': [['PNCS', 18.75, 3.30, .7, .75]],
  'annex:math': [['STRY', 22.14, 2.12, -HP, .90, 'lvStry1'], ['ERCL', 22.15, 3.93, -HP, .90, 'lvErcl']],
  'annex:english': [['GLOB', 8.62, .30, .3, 1.20, 'lvGlob2']],
  'annex:prep': [['GLOB', -11.58, 9.74, PI, .90, 'lvGlob3'], ['AQUA', -10.68, 9.75, PI, .90, 'lvAqua2']],
  'annex:tech': [['GUIL', 11.02, 8.50, PI, .74, 'lvGuil']],
  'annex:art': [['GUIL', -10.45, 3.92, 0, .78, 'lvGuil']],
  'annex:music': [['STRY', -20.60, 9.72, PI, .93, 'lvStry1']],
  'annex:band': [['BLNK', -5.20, 3.62, -HP, .45, 'lvBlnk1']],
};
// 복도: 층마다 [모델, x, z, 방향, 높이, 이름표]
export const HALL = { main: { 0: [['RECY', 15.45, -3.39, 0, .012, 'lvRecy'], ['TRBG', 16.50, -3.36, .06, .012, 'lvTrbg']], 1: [['ERCL', -12.45, -.34, PI, .91, 'lvErcl']] }, annex: { 1: [['RECY', -14.60, -3.39, 0, .012, 'lvRecy']], 2: [['TRBG', 19.75, -.36, PI, .012, 'lvTrbg']] } };
const FLOOR = { OILH: 1, RECY: 1, TRBG: 1 };   // 바닥에 놓여 몸이 부딪히는 것 (나머지는 가구 위)
const lay = (k, L) => { for (const [n, x, z, ry, y, t] of L) { const s = LIV_SZ[n], side = Math.abs(Math.sin(ry)) > .7; k.put(k.Fa(n), x, z, ry, { y, ...(t ? { t } : {}), ...(FLOOR[n] ? { c: side ? [s[1] / 2, s[0] / 2, s[2]] : [s[0] / 2, s[1] / 2, s[2]] } : {}) }); } };
export const addLiving = (key, plan) => { const L = PLACE[key], H = HALL[key.split(':')[0]]; if (/:corridor$/.test(key) && H) return (k, R) => { plan(k, R); lay(k, (H[R.f] || []).map(e => (R.corr8 && e[1] === 19.75 ? [e[0], 19.40, ...e.slice(2)] : e))); }; return L ? (k, R) => { plan(k, R); lay(k, L); } : plan; };
export const KEYS = [...Object.keys(PLACE), 'main:corridor', 'annex:corridor'];

const RULES = [[/^lvFaxm/, 'lvFaxm', .5, .12, 1.05], [/^lvOilh/, 'lvOilh', .55, .4, 1.0], [/^lvRecy/, 'lvRecy', .6, .8, 1.05], [/^lvTrbg/, 'lvTrbg', .6, .35, 1.0], [/^lvOrch/, 'lvOrch', .55, .25, 1.05], [/^lvGlob/, 'lvGlob', .45, .2, 1.05], [/^lvBlnk/, 'lvBlnk', .4, .1, 1.05], [/^lvLami/, 'lvLami', .5, .1, 1.05], [/^lvAqua/, 'lvAqua', .45, .2, 1.1], [/^lvStry/, 'lvStry', .45, .12, 1.05], [/^lvGuil/, 'lvGuil', .45, .1, 1.05], [/^lvSlpj/, 'lvSlpj', .45, .1, 1.05], [/^lvPncs/, 'lvPncs', .4, .05, 1.0], [/^lvErcl/, 'lvErcl', .45, .12, 1.05]];
const TXT = {
  lvFaxm: ['팩시밀리 살펴보기', 'Look at the fax machine', 'ファクシミリを見る', '看看传真机'], lvOilh: ['석유난로 살펴보기', 'Look at the oil heater', '石油ストーブを見る', '看看煤油炉'], lvRecy: ['분리수거함 들여다보기', 'Look into the recycling bins', '分別ごみ箱をのぞく', '看看分类回收箱'], lvTrbg: ['묶어 둔 쓰레기봉투 살펴보기', 'Look at the tied rubbish bags', '縛ったごみ袋を見る', '看看扎好的垃圾袋'],
  lvOrch: ['축하 난 화분 살펴보기', 'Look at the gift orchid', '祝いの蘭の鉢を見る', '看看贺礼兰花'], lvGlob: ['지구본 돌려 보기', 'Spin the globe', '地球儀を回す', '转动地球仪'], lvBlnk: ['개어 둔 담요 살펴보기', 'Look at the folded blanket', '畳んだひざ掛けを見る', '看看叠好的毯子'],
  lvLami: ['코팅기 살펴보기', 'Look at the laminator', 'ラミネーターを見る', '看看塑封机'], lvAqua: ['어항 들여다보기', 'Look into the fish tank', '水槽をのぞく', '看看鱼缸'], lvStry: ['서류함 넘겨 보기', 'Go through the letter trays', '書類トレーをめくる', '翻翻文件盘'],
  lvGuil: ['재단기 살펴보기', 'Look at the paper cutter', '裁断機を見る', '看看裁纸刀'], lvSlpj: ['환등기 살펴보기', 'Look at the slide projector', 'スライド映写機を見る', '看看幻灯机'], lvPncs: ['두고 간 필통 살펴보기', 'Look at the pencil case left behind', '置き忘れの筆箱を見る', '看看落下的笔袋'], lvErcl: ['칠판지우개 털이 켜기', 'Switch on the eraser cleaner', '黒板消しクリーナーを動かす', '打开黑板擦清洁器'],
};
const MSG = {
  lvFaxm: [['빈 종이가 반쯤 나오다 멈춰 있다. 아무것도 찍히지 않았다.', 'A blank sheet has stopped halfway out. Nothing is printed on it.', '白紙が半分出たところで止まっている。何も印字されていない。', '一张白纸吐到一半停住了，上面什么都没印。'], ['위 덮개가 살짝 들려 있다. 걸린 종이를 억지로 빼려 했던 것 같다.', 'The top cover is slightly up, as if someone tried to pull out a jammed sheet.', '上のふたが少し浮いている。詰まった紙を無理に引き抜こうとしたらしい。', '上盖微微翘着，像是有人想把卡住的纸硬拽出来。']],
  lvOilh: [['겨울에 쓰던 석유난로다. 기름통은 비었는데 냄새는 아직 남아 있다.', 'A paraffin heater for winter. The tank is empty but the smell lingers.', '冬に使う石油ストーブ。タンクは空だが匂いはまだ残っている。', '冬天用的煤油炉。油箱空了，气味还在。'], ['심지 손잡이가 끝까지 내려가 있다. 철망에 그을음이 묻어난다.', 'The wick knob is turned all the way down. Soot comes off the guard.', '芯のつまみは一番下まで下げてある。金網からすすが付く。', '灯芯旋钮拧到了底，铁网上蹭下些黑灰。']],
  lvRecy: [['종이 칸만 넘친다. 구겨진 시험지와 프린트가 대부분이다.', 'Only the paper bin overflows, mostly crumpled tests and handouts.', '紙の箱だけがあふれている。丸めた答案とプリントばかりだ。', '只有纸类那格满了，大多是揉皱的试卷和讲义。'], ['캔 칸에서 달그락 소리가 난다. 분리는 꽤 잘 되어 있다.', 'Something rattles among the cans. They sort things well here.', '缶の箱でからんと鳴る。分別はきちんとしている。', '罐子那格咔啦响了一声。分类倒做得不错。']],
  lvTrbg: [['주번이 묶어 둔 봉투다. 월요일 아침에 내다 버릴 모양이다.', 'Tied up by the class monitors, to go out on Monday morning.', '日直が縛った袋だ。月曜の朝に出すつもりらしい。', '值日生扎好的袋子，大概星期一早上再拿去扔。'], ['겉으로 만져 보니 종이와 먼지뿐이다. 풀어 볼 필요는 없겠다.', 'It feels like paper and dust. No need to open it.', '外から触ると紙とほこりだけ。開けるまでもない。', '摸上去只有纸和灰，没必要打开。']],
  lvOrch: [['붉은 리본에 보낸 사람 이름은 없다. 잎 끝이 누렇게 말랐다.', 'No name on the red ribbon. The leaf tips have dried yellow.', '赤いリボンに贈り主の名はない。葉先が黄色く枯れている。', '红丝带上没有写赠送人。叶尖已经枯黄。'], ['흙이 바싹 말랐다. 일주일쯤 아무도 물을 주지 않은 것 같다.', 'The soil is completely dry. No one has watered it for about a week.', '土がからからだ。一週間ほど誰も水をやっていないらしい。', '土干透了，大概有一周没人浇水。']],
  lvGlob1: [['손끝으로 밀자 천천히 한 바퀴 돈다. 창가 쪽만 색이 바랬다.', 'One push and it turns slowly. Only the side facing the window has faded.', '指で押すとゆっくり一回りする。窓側だけ色があせている。', '用指尖一推，慢慢转了一圈。只有靠窗的一面褪了色。'], ['받침 밑에 먼지가 둥글게 남아 있다. 최근에 자리를 옮겼다.', 'There is a ring of dust beside the base. It was moved not long ago.', '台座の横に丸いほこりの跡。最近動かしたようだ。', '底座旁有一圈灰尘的痕迹，最近被挪动过。']],
  lvGlob2: [['우리나라 위가 손때로 반들거린다. 다들 여기부터 짚는 모양이다.', 'Korea is worn shiny. Everyone must point there first.', '韓国のあたりが手あかで光っている。みんなまずここを指すのだろう。', '韩国那一块被摸得发亮，大家大概都先指这里。'], ['축에서 끼익 소리가 난다. 조용한 방이라 더 크게 들린다.', 'The axis squeaks. In this quiet room it sounds louder than it should.', '軸がきいと鳴る。静かな部屋ではやけに大きい。', '转轴吱呀一声，在安静的房间里格外响。']],
  lvGlob3: [['누군가 바다 한가운데에 연필로 작은 섬을 그려 놓았다.', 'Someone has pencilled a tiny island into the middle of the sea.', '誰かが海の真ん中に鉛筆で小さな島を描いている。', '有人用铅笔在大海中央画了座小岛。'], ['돌리다 놓으면 늘 같은 쪽에서 멈춘다. 한쪽이 조금 무겁다.', 'Let go and it always stops at the same side. It is slightly heavier there.', '手を放すといつも同じ側で止まる。片側が少し重い。', '一松手总停在同一面，那边稍重一些。']],
  lvBlnk1: [['네 귀를 맞춰 반듯하게 개어 놓았다. 만져 보니 차갑다.', 'Folded with all four corners matched. It is cold to the touch.', '四隅をそろえてきちんと畳んである。触ると冷たい。', '四角对齐，叠得整整齐齐。摸上去凉凉的。'], ['가장자리에 이름표를 꿰맸던 실밥이 남아 있다.', 'Loose threads show where a name tag used to be sewn on.', '端に名札を縫い付けていた糸くずが残っている。', '边上还留着缝过名牌的线头。']],
  lvBlnk2: [['야자 때 덮던 담요다. 지우개 가루가 떨어진다.', 'A blanket for evening study. Eraser crumbs fall out of it.', '夜の自習で使うひざ掛けだ。消しゴムのかすが落ちる。', '晚自习时盖的毯子，抖下些橡皮屑。'], ['두 장이 있어야 할 자리에 한 장뿐이다. 선반에 눌린 자국이 하나 더 있다.', 'There is room for two but only one is here. The shelf shows a second dent.', '二枚分の場所に一枚だけ。棚にもう一つへこみがある。', '本该有两条，却只剩一条。架子上还有另一个压痕。']],
  lvLami: [['다이얼이 「열」 쪽에 돌려져 있다. 전원은 꺼져 있다.', 'The dial is still turned to heat. The power is off.', 'ダイヤルは加熱のまま。電源は切れている。', '旋钮还拧在加热挡，电源已关。'], ['입구에 비닐 조각이 끼어 있다. 급하게 잡아 뺐던 것 같다.', 'A scrap of film is caught in the slot, as if pulled out in a hurry.', '差し込み口にフィルムの切れ端が挟まっている。急いで引き抜いたようだ。', '入口卡着一小片塑料膜，像是匆忙扯出来的。']],
  lvAqua: [['금붕어 몇 마리가 천천히 돈다. 손가락을 대자 모여든다.', 'A few goldfish circle slowly. They gather when I touch the glass.', '金魚が数匹ゆっくり回っている。指を当てると寄ってくる。', '几条金鱼慢慢游着，手指一靠近就聚了过来。'], ['먹이통 뚜껑이 열려 있다. 바닥에 불은 먹이가 가라앉아 있다.', 'The food tin is open. Swollen flakes have settled on the gravel.', 'えさの缶のふたが開いている。ふやけたえさが底に沈んでいる。', '鱼食罐开着盖，泡胀的鱼食沉在底部。']],
  lvAqua2: [['관찰용 어항이다. 옆에 물갈이 날짜를 적던 종이가 붙어 있었던 자국이 있다.', 'A tank for observation. Tape marks show where the water-change chart used to hang.', '観察用の水槽だ。横に水換え表を貼っていたテープの跡がある。', '观察用的鱼缸。旁边还留着贴换水表的胶带印。'], ['기포기에서 작은 물방울이 올라온다. 방에서 움직이는 건 이것뿐이다.', 'Small bubbles rise from the filter. Nothing else in the room moves.', 'ろ過器から小さな泡が上がる。この部屋で動くのはこれだけだ。', '过滤器冒着小气泡。整个房间里只有它在动。']],
  lvStry1: [['맨 위 칸은 아직 결재를 받지 못한 서류다. 월요일 날짜가 많다.', 'The top tray holds papers still waiting for approval. Many are dated Monday.', '一番上はまだ決裁待ちの書類。月曜の日付が多い。', '最上层是还没批的文件，很多写着星期一的日期。'], ['가운데 칸의 종이만 가지런하다. 누군가 한 번 꺼냈다 다시 맞춰 넣었다.', 'Only the middle stack is squared off. Someone took it out and put it back.', '真ん中の段だけ紙がそろっている。誰かが一度出して戻したのだ。', '只有中间一层码得很齐，有人拿出来过又放了回去。']],
  lvStry2: [['보존 기간이 지난 서류를 따로 모아 두었다. 버리는 날은 정해지지 않았다.', 'Papers past their retention date, set aside. No disposal day has been fixed.', '保存期限の過ぎた書類がまとめてある。捨てる日は決まっていない。', '过了保存期限的文件另放着，销毁日期还没定。'], ['아래 칸에 빈 서류 봉투가 접힌 채 쌓여 있다. 겉에 적힌 글씨는 지워졌다.', 'Empty envelopes are stacked in the bottom tray. The writing on them has been rubbed out.', '下の段に空の封筒が積んである。表書きは消されている。', '下层叠着空文件袋，封面上的字被擦掉了。']],
  lvGuil: [['칼날이 안전 고리에 걸려 있다. 눈금 위에 종이 가루가 얇게 앉았다.', 'The blade is hooked down. Fine paper dust covers the ruler.', '刃は安全フックで留めてある。目盛りの上に紙の粉が薄く積もっている。', '刀刃扣在安全钩上，刻度上落着薄薄的纸屑。'], ['판 한쪽이 많이 패였다. 늘 같은 크기로 잘랐던 모양이다.', 'One spot on the board is worn deep. They must always have cut the same size.', '板の一か所が深く削れている。いつも同じ大きさに切っていたらしい。', '木板有一处磨得很深，看来总是裁同样的尺寸。']],
  lvSlpj1: [['렌즈 덮개가 없다. 고장 나서 창고로 온 물건 같다.', 'The lens cap is missing. It probably broke and ended up in storage.', 'レンズキャップがない。壊れて倉庫に来たのだろう。', '镜头盖不见了，大概是坏了才送进仓库的。'], ['둥근 틀에 필름이 세 장 남아 있다. 모두 소풍 사진이다.', 'Three slides are still in the tray. All of them are from a school picnic.', '丸いトレーにスライドが三枚。どれも遠足の写真だ。', '圆盘里还剩三张幻灯片，都是郊游的照片。']],
  lvSlpj2: [['단추를 누르면 찰칵 하고 다음 칸으로 넘어간다. 빈 화면만 이어진다.', 'It clicks to the next slot when pressed. Only blank frames follow.', 'ボタンを押すとかちりと次へ進む。空のコマばかり続く。', '一按按钮就咔嗒转到下一格，全是空白。'], ['몸통에 「시청각실 밖으로 가져가지 말 것」이라고 적혀 있다.', 'A label on the side says "Do not take out of the AV room".', '本体に「視聴覚室から持ち出さないこと」と書いてある。', '机身上写着“请勿带出视听室”。']],
  lvSlpj3: [['사진부가 전시회 때 쓰던 환등기다. 필름 틀에 번호가 매겨져 있다.', 'The photo club used it for exhibitions. The slide mounts are numbered.', '写真部が展示会で使った映写機だ。マウントに番号が振ってある。', '摄影社办展用的幻灯机，片框上都编了号。'], ['7번 칸만 비어 있다. 먼지가 없는 걸 보니 뺀 지 얼마 안 됐다.', 'Only slot seven is empty. There is no dust in it, so it was taken recently.', '七番だけ空いている。ほこりがないから、抜かれて間もない。', '只有七号格空着，里面没有灰尘，刚取走不久。']],
  lvPncs: [['지퍼가 반쯤 열린 필통이다. 형광펜 뚜껑이 덜 닫혔다.', 'A pencil case, half unzipped. The highlighter cap is not on properly.', 'ファスナーが半分開いた筆箱。蛍光ペンのふたがきちんと閉まっていない。', '拉链半开的笔袋，荧光笔盖没盖好。'], ['지우개에 작게 별이 그려져 있다. 주인은 찾으러 오지 않았다.', 'A small star is drawn on the eraser. Its owner never came back for it.', '消しゴムに小さな星が描いてある。持ち主は取りに来なかった。', '橡皮上画着小星星，主人一直没来取。']],
  lvErcl: [['솔이 윙 하고 돌다 멎는다. 하얀 가루가 훅 올라온다.', 'The brushes whirr and stop. A puff of white dust rises.', 'ブラシがうなって止まる。白い粉がふわりと上がる。', '刷子嗡嗡转了一阵停下，扬起一股白灰。'], ['가루받이 서랍이 가득 찼다. 주번이 비우는 걸 잊었다.', 'The dust drawer is full. The class monitor forgot to empty it.', '粉受けの引き出しがいっぱいだ。日直が捨て忘れた。', '粉尘抽屉满了，值日生忘了倒。'], 0],
  lvErclNo: ['스위치를 올려도 돌지 않는다. 전기가 들어오지 않는다.', 'I flip the switch but nothing turns. There is no power.', 'スイッチを入れても回らない。電気が来ていない。', '拨了开关也不转，没有电。'],
};
MSG.lvErcl.pop();
const more = ({ THREE, K, b, T, M, cyc, power, o }) => {
  const key = s => String(s.m.k.t).split('#')[0], pick = s => M[key(s)] || M[s.kind], say = snd => s => { s.label = () => T[s.kind]; return () => { K.snd(snd); return cyc(s, pick(s)); }; };
  return {
    lvFaxm: say('click'), lvOilh: say('click'), lvRecy: say('rattle'), lvTrbg: say('tissue'), lvOrch: say('tissue'), lvBlnk: say('tissue'), lvLami: say('click'), lvAqua: say('drip'), lvStry: say('paper'), lvGuil: say('click'), lvSlpj: say('click'), lvPncs: say('rattle'),
    // 지구본: 통째로 돌리지 않고 그 자리에서 흔들리듯 한 바퀴 (받침이 둥글어 함께 돌아도 어색하지 않다)
    lvGlob(s) { s.label = () => T.lvGlob; let v = 0, a = 0; return () => { K.snd('creak'); v = 5.2; const go = () => K.run(dt => { a += v * dt; v *= Math.exp(-dt * .9); if (s.g) s.g.rotation.y = s.g0 + a; if (v < .04) { v = 0; return false; } return true; });
      if (!s.rig) { s.rig = true; K.get('fac/SM_FAC_GLOB').then(m => { const g = K.rig(b, s.m, 'globe'); g.add(m); s.g = g; s.g0 = g.rotation.y; K.hide(b, s.m); go(); }).catch(e => K.fail('globe', e)); } else go(); return cyc(s, pick(s)); }; },
    // 지우개 털이: 전기가 있으면 돌고 분필 가루가 인다
    lvErcl(s) { s.label = () => T.lvErcl; return () => { K.snd('click'); if (!power(s)) return K.t4(M.lvErclNo); K.snd('buzz', 1.2); const f = o && o.fx, [x, z] = b.toWorld ? b.toWorld(s.m.x, s.m.z) : [s.m.x, s.m.z]; if (f && f.dust) setTimeout(() => f.dust(x, (s.m.y || 0) + .30, z, 14), 260); return cyc(s, pick(s)); }; },
  };
};
export default { ROOMS: {}, SZ: {}, NEW: LIV_SZ, RULES, TXT, MSG, more };
