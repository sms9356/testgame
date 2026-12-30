// 경비실 생활 상호작용 (2008): 장비 함 · 서류 캐비닛 · 책상 스탠드 · 전기 난로 · 벽걸이 선풍기 · 냉장고 · 라디오 · 인터폰 · 민원 창구 · TV · 순찰 시계 · 무인경비 조작기 · 방문증 · 근무 수칙 · 화재 수신기 · 이부자리 · 근무복 · 열쇠 걸이판 · 확성기 · 무전기 충전대 + 경비원 사물함 문
//   · 새 경비실에서 더한 것: 블라인드 · 수도 · 우편함 덮개 · 계기판 채널 단추 · 바깥 등 · 뒷방 등 · 숙직실 등 · 자전거 종 · 회전의자 · 냉난방기 · 보온병 · 실내화
//   · 자리는 guardPlan.js 의 ANCHORS(옛 id) 와 아래 MORE 한 곳. 움직임은 lifeKit.js
//   · 기존 조사 지점(CCTV · 녹화 테이프 · 장부 · 보관함 · 일지 …) · 단서 · 퍼즐 · 세이브는 건드리지 않는다 · 전기가 필요한 것은 경비실 전력을 따른다 · 새 조명 0
import { makeLife, ease } from './lifeKit.js?v=577';
import { GUARD_KIT, kit, kitId, isLite } from './guardKit.js?v=577';
import { ANCHORS, FIRE } from './guardPlan.js?v=577';
export const TXT = {
  rack: ['장비 함 문 열기', 'Open the equipment rack', '機器ラックを開ける', '打开设备柜'], rackC: ['장비 함 문 닫기', 'Close the equipment rack', '機器ラックを閉める', '关上设备柜'],
  cab: ['서류 캐비닛 열기', 'Open the filing cabinet', '書類棚を開ける', '打开文件柜'], cabC: ['서류 캐비닛 닫기', 'Close the filing cabinet', '書類棚を閉める', '关上文件柜'],
  lamp: ['책상 스탠드 켜기', 'Turn on the desk lamp', 'デスクライトをつける', '打开台灯'], lampC: ['책상 스탠드 끄기', 'Turn off the desk lamp', 'デスクライトを消す', '关掉台灯'],
  heat: ['전기 난로 켜기', 'Turn on the heater', '電気ストーブをつける', '打开电暖器'], heatC: ['전기 난로 끄기', 'Turn off the heater', '電気ストーブを消す', '关掉电暖器'],
  fan: ['벽걸이 선풍기 끈 당기기', 'Pull the wall-fan cord', '壁掛け扇風機のひもを引く', '拉壁扇的拉绳'],
  fridge: ['소형 냉장고 열기', 'Open the mini fridge', '小型冷蔵庫を開ける', '打开小冰箱'], fridgeC: ['소형 냉장고 닫기', 'Close the mini fridge', '小型冷蔵庫を閉める', '关上小冰箱'],
  radio: ['카세트 라디오 켜기', 'Turn on the radio', 'ラジカセをつける', '打开收音机'], radioC: ['카세트 라디오 끄기', 'Turn off the radio', 'ラジカセを消す', '关掉收音机'],
  intp: ['인터폰 수화기 들기', 'Pick up the intercom', 'インターホンの受話器を取る', '拿起内线话筒'],
  win: ['접수창 열기', 'Slide the service window open', '受付窓を開ける', '拉开接待窗'], winC: ['접수창 닫기', 'Slide the service window shut', '受付窓を閉める', '关上接待窗'],
  cot: ['이부자리에 잠깐 앉기', 'Sit on the bedding for a moment', '布団に少し腰を下ろす', '在被褥上坐一会儿'],
  unif: ['경비 근무복 살펴보기', 'Look at the guard uniform', '警備の制服を調べる', '查看保安制服'],
  keys: ['열쇠 걸이판 훑어보기', 'Look over the key board', '鍵掛けボードを見る', '看看钥匙挂板'],
  mega: ['확성기 눌러 보기', 'Squeeze the megaphone', '拡声器を鳴らしてみる', '按一下扩音器'],
  chg: ['무전기 충전대 살펴보기', 'Check the radio charger', '無線機の充電台を見る', '查看对讲机充电座'],
  tv: ['텔레비전 켜기', 'Turn on the TV', 'テレビをつける', '打开电视'], tvC: ['텔레비전 끄기', 'Turn off the TV', 'テレビを消す', '关掉电视'],
  ptck: ['순찰 시계 살펴보기', 'Examine the watchman clock', '巡回時計を調べる', '查看巡更钟'],
  alrm: ['무인경비 조작기 눌러 보기', 'Try the alarm keypad', '機械警備の操作器を押す', '按一下安防操作器'],
  vstr: ['방문증 살펴보기', 'Look at the visitor passes', '来校者証を見る', '查看访客证'],
  rule: ['근무 수칙 읽기', 'Read the duty rules', '勤務規則を読む', '阅读值班守则'],
  blind: ['블라인드 끝까지 내리기', 'Lower the blinds all the way', 'ブラインドを下まで下ろす', '把百叶窗放到底'], blindC: ['블라인드 걷어 올리기', 'Pull the blinds back up', 'ブラインドを上げる', '把百叶窗拉起来'],
  tap: ['수도 틀기', 'Turn on the tap', '蛇口をひねる', '打开水龙头'], tapC: ['수도 잠그기', 'Turn off the tap', '蛇口を閉める', '关上水龙头'],
  post: ['우편함 덮개 들춰 보기', 'Lift the mail slot flap', '郵便受けのふたを持ち上げる', '掀开信箱盖看看'],
  chan: ['계기판 채널 단추 누르기', 'Press a channel button on the panel', '操作盤のチャンネルボタンを押す', '按下控制台的频道键'],
  out: ['바깥 등 끄기', 'Turn off the outside lamps', '外灯を消す', '关掉屋外的灯'], outC: ['바깥 등 켜기', 'Turn on the outside lamps', '外灯をつける', '打开屋外的灯'],
  sw2: ['뒷방 전등 끄기', 'Turn off the back-room light', '奥の部屋の明かりを消す', '关掉里屋的灯'], sw2C: ['뒷방 전등 켜기', 'Turn on the back-room light', '奥の部屋の明かりをつける', '打开里屋的灯'],
  sw3: ['숙직실 전등 끄기', 'Turn off the night-duty room light', '宿直室の明かりを消す', '关掉值宿室的灯'], sw3C: ['숙직실 전등 켜기', 'Turn on the night-duty room light', '宿直室の明かりをつける', '打开值宿室的灯'],
  bell: ['자전거 종 울려 보기', 'Ring the bicycle bell', '自転車のベルを鳴らす', '按一下自行车铃'],
  spin: ['회전의자 돌려 보기', 'Spin the swivel chair', '回転椅子を回してみる', '转一下转椅'],
  air: ['냉난방기 켜기', 'Turn on the air conditioner', 'エアコンをつける', '打开空调'], airC: ['냉난방기 끄기', 'Turn off the air conditioner', 'エアコンを消す', '关掉空调'],
  flask: ['보온병 열어 보기', 'Open the thermos', '魔法瓶を開けてみる', '打开保温瓶看看'],
  slpr: ['실내화 가지런히 놓기', 'Line up the slippers', '上履きをそろえる', '把室内鞋摆整齐'],
  fire: ['화재 수신기 확인하기', 'Check the fire alarm panel', '火災受信機を確かめる', '查看火灾报警主机'],
};
export const MSG = {
  blindOn: ['차르륵. 날개가 창을 덮자 바깥의 어둠이 실금으로 잘린다.', 'The slats rattle down and cut the dark outside into thin lines.', 'シャラッ。羽根が窓を覆い、外の闇が細い線に刻まれる。', '哗啦一声，叶片遮住窗户，把外面的黑暗切成细线。'], blindOff: ['줄을 당기자 광장이 다시 보인다. 아무도 없다.', 'I pull the cord and the plaza comes back into view. No one is there.', 'ひもを引くと広場がまた見える。誰もいない。', '拉起绳子，广场又出现在眼前。一个人也没有。'],
  tapOn: ['관이 한 번 떨더니 찬물이 쏟아진다. 손을 적시자 정신이 조금 든다.', 'The pipe shudders and cold water pours out. Wetting my hands clears my head a little.', '管が一度震えて冷たい水が出る。手を濡らすと少し頭がはっきりした。', '水管抖了一下，冷水涌出来。湿了湿手，清醒了些。'], tapOff: ['수도를 잠갔다. 노란 고무관 끝에서 물방울이 몇 번 더 떨어진다.', 'I turn it off. A few last drops fall from the yellow hose.', '蛇口を閉めた。黄色いホースの先から滴がもう少し落ちる。', '关上水龙头。黄色软管口又滴了几滴水。'],
  post: [['“교무실” 칸. 안쪽에 가정통신문 묶음이 비스듬히 걸려 있다.', 'The "Staff Room" box. A bundle of school notices is caught at an angle inside.', '「職員室」の受け口。中に家庭通信の束が斜めに引っかかっている。', '“教务室”的格子。里面斜卡着一沓家长通知。'], ['손을 떼자 덮개가 탁, 탁 흔들리다 멎는다. 빈 통에서 쇳소리가 길게 난다.', 'I let go and the flap claps twice and settles. The empty box rings for a while.', '手を離すとふたがカタ、カタと揺れて止まる。空の箱に金属の音が長く残る。', '一松手，盖子啪嗒啪嗒晃了几下停住。空箱子里回响着金属声。']],
  chan: ['단추에 불이 들어오고 첫 모니터가 바뀐다. 지금 보이는 곳: ', 'The button lights up and the first monitor changes. Now showing: ', 'ボタンが灯り、最初のモニターが切り替わる。今映っている場所: ', '按键亮起，第一台监视器切换了。现在显示：'], chanNo: ['단추가 눌리기만 한다. 계기판에 전기가 없다.', 'The button only clicks. The panel has no power.', 'ボタンは押せるだけだ。操作盤に電気が来ていない。', '按键只是陷了下去。控制台没有电。'], chanStay: ['딸깍. 단추에 불이 들어왔다 꺼진다.', 'Click. The button lights up and goes dark.', 'カチッ。ボタンが灯って消える。', '咔嗒。按键亮了一下又灭了。'],
  outOff: ['문 위 둥근 등이 꺼진다. 창밖이 한결 가까워진 것 같다.', 'The round lamp over the door goes out. The dark outside feels closer.', '扉の上の丸い灯りが消える。窓の外が近づいた気がした。', '门上的圆灯灭了。窗外的黑暗仿佛近了一些。'], outOn: ['문 앞 바닥에 노란 불빛이 다시 고인다.', 'Yellow light pools on the ground before the door again.', '扉の前の地面にまた黄色い光が落ちる。', '门前的地上又落下一片黄光。'],
  swOff: ['딸깍. 뒷방이 어둠에 잠긴다.', 'Click. The back room sinks into darkness.', 'カチッ。奥の部屋が闇に沈む。', '咔嗒。里屋沉入黑暗。'], swOn: ['형광등이 두어 번 떨다가 켜진다.', 'The fluorescent tube flickers twice and comes on.', '蛍光灯が二、三度またたいて点く。', '日光灯闪了两下，亮了。'],
  bell: [['따르릉— 텅 빈 주차장까지 맑은 소리가 굴러간다.', 'Brrring— the clear sound rolls out across the empty car park.', 'チリリン—澄んだ音が空の駐車場まで転がっていく。', '叮铃铃——清脆的声音一直滚到空荡荡的停车场。'], ['짐받이에 고무줄이 감겨 있다. 안장은 아직 삐걱거린다.', 'Rubber cord is wound round the rack. The saddle still creaks.', '荷台にゴムひもが巻いてある。サドルはまだきしむ。', '货架上缠着橡皮绳。车座还在吱呀作响。']],
  spin: [['의자가 두 바퀴를 돌고 나를 향해 멈춘다.', 'The chair turns twice and stops facing me.', '椅子は二回転して、こちらを向いて止まる。', '椅子转了两圈，正对着我停下。'], ['바퀴 하나에 머리카락이 엉켜 있다. 의자는 천천히 멎는다.', 'Hair is tangled in one of the casters. The chair slowly comes to rest.', 'キャスターの一つに髪の毛が絡んでいる。椅子はゆっくり止まる。', '有个轮子缠着头发。椅子慢慢停了下来。']],
  airOn: ['삑. 날개가 열리고 먼지 냄새 섞인 바람이 내려온다.', 'Beep. The louver opens and dusty air drifts down.', 'ピッ。羽根が開き、埃の匂いのする風が降りてくる。', '哔。导风板打开，吹下一股带着灰尘味的风。'], airOff: ['삑. 날개가 천천히 닫힌다.', 'Beep. The louver slowly closes.', 'ピッ。羽根がゆっくり閉じる。', '哔。导风板慢慢合上。'],
  flask: [['뚜껑을 열자 김이 피어오른다. 보리차가 아직 뜨겁다. 누가 부어 두었을까.', 'Steam rises as I open it. The barley tea is still hot. Who filled it?', 'ふたを開けると湯気が立つ。麦茶はまだ熱い。誰が入れたのだろう。', '一打开就冒出热气。大麦茶还是烫的。是谁倒进去的？'], ['김이 한 줄기 더 오르다 흩어진다. 마시지는 않기로 한다.', 'One more thread of steam rises and fades. I decide not to drink it.', '湯気がもう一筋立って消える。飲むのはやめておく。', '又升起一缕热气，散开了。还是不喝为好。']],
  slpr: [['실내화를 가지런히 놓았다. 안쪽이 닳아 반질반질하다.', 'I line up the slippers. The insides are worn smooth.', '上履きをそろえた。内側が擦り切れて光っている。', '把室内鞋摆整齐了。鞋里磨得发亮。'], ['발끝에 스쳐 한 짝이 다시 비뚤어진다.', 'My toe brushes them and they go crooked again.', '足先が触れて、また曲がってしまった。', '脚尖一碰，又歪了。']],
  tvOn: [['치이익— 화면 가득 눈발이 날린다. 안테나선이 반쯤 빠져 있다.', 'Hiss— The screen fills with snow. The antenna lead is half out.', 'ザーッ— 画面いっぱいの砂嵐だ。アンテナ線が半分抜けている。', '嘶——满屏雪花。天线插头松脱了一半。'], ['잡음 사이로 뉴스 앵커 목소리가 스치다 끊긴다.', 'A newsreader\'s voice brushes past in the static and cuts out.', '雑音の間をニュースキャスターの声がかすめて切れる。', '杂音里掠过一句新闻主播的声音，又断了。'], ['안테나선을 만지자 화면이 한순간 맑아졌다. 일기예보 지도가 떴다가 사라진다.', 'I touch the lead and the picture clears for a second. A weather map appears and is gone.', 'アンテナ線に触れると画面が一瞬澄んだ。天気予報の地図が出て消えた。', '碰了碰天线，画面清楚了一瞬。天气预报地图闪了一下就没了。']],
  tvNo: ['전원 단추만 헛돈다. 화면은 까맣다.', 'The power button clicks for nothing. The screen stays black.', '電源ボタンが空振りする。画面は黒いままだ。', '电源键按了也没用。屏幕一片漆黑。'],
  ptck: [['순찰 자리마다 걸린 열쇠를 꽂아 돌리면 안쪽 종이에 시각이 찍힌다. 태엽이 아직 감겨 있다.', 'Turn the key hung at each checkpoint and it stamps the time on the paper inside. It is still wound.', '巡回場所ごとの鍵を差して回すと、中の紙に時刻が打たれる。ぜんまいはまだ巻かれている。', '把每个巡逻点的钥匙插进去一转，里面的纸上就会打出时间。发条还是上紧的。'], ['귀에 대 보니 째깍 소리가 난다. 가죽 끈에 손때가 반질반질하다.', 'I hold it to my ear. It ticks. The leather strap is polished by years of hands.', '耳に当てるとカチカチ鳴る。革ひもは手あかで光っている。', '贴到耳边，滴答作响。皮带被手磨得发亮。']],
  alrm: [['삑. 표시창에 “해제”가 뜬다. 카드를 대라는 불이 한 번 깜빡인다.', 'Beep. The display reads "disarmed". The card light blinks once.', 'ピッ。表示窓に「解除」と出る。カードをかざせと灯りが一度点滅する。', '哔。显示屏上出现“已解除”。刷卡提示灯闪了一下。'], ['삑, 삑. 비밀번호가 틀렸다는 빨간 불. 더 누르지 않는 편이 낫겠다.', 'Beep, beep. A red light for the wrong code. Better leave it alone.', 'ピッ、ピッ。暗証番号違いの赤い灯り。これ以上は押さない方がいい。', '哔、哔。密码错误的红灯亮了。还是别再按了。']],
  alrmNo: ['표시창이 꺼져 있다. 예비 전지도 다 닳은 모양이다.', 'The display is dark. The backup battery must be dead too.', '表示窓が消えている。予備電池も切れたようだ。', '显示屏是黑的。备用电池大概也耗尽了。'],
  vstr: [['학부모는 파란색, 공사 업체는 빨간색. 번호 순서대로 꽂혀 있다.', 'Blue for parents, red for contractors. They stand in number order.', '保護者は青、工事業者は赤。番号順に差してある。', '家长是蓝色，施工人员是红色。按编号插着。'], ['땡— 종소리가 빈 방에 오래 남는다.', 'Ding— the bell hangs in the empty room for a long time.', 'チーン—鈴の音が空の部屋に長く残る。', '叮——铃声在空房间里久久不散。']],
  rule: ['“야간 순찰은 2시간마다 한다. 순찰 시계는 정해진 자리에서 찍는다.” 유리에 먼지가 얇게 앉았다.', '"Night patrol every two hours. Stamp the clock at each fixed point." A thin layer of dust lies on the glass.', '「夜間巡回は2時間ごと。巡回時計は決められた場所で打つ。」ガラスに薄く埃が積もっている。', '“夜间每两小时巡逻一次。在规定地点打巡更钟。”玻璃上落了薄薄一层灰。'],
  fire: [['교류전원 표시등만 초록으로 켜져 있다. 불이 난 구역은 없다.', 'Only the AC power light glows green. No zone is reporting a fire.', '交流電源の灯りだけが緑。火災を示す区域はない。', '只有交流电源灯亮着绿光。没有区域报火警。'], ['시험 단추를 누르자 수신기 안에서 계전기가 딸깍거린다.', 'I press the test button and a relay clicks inside the panel.', '試験ボタンを押すと、中で継電器がカチッと鳴る。', '按下测试键，主机里的继电器咔嗒一响。']],
  fireNo: ['교류전원 불은 꺼지고 예비전원으로 버티고 있다. 구역 표시는 조용하다.', 'The AC light is out; it is holding on backup power. The zone lights are quiet.', '交流電源の灯りは消え、予備電源で持ちこたえている。区域灯は静かだ。', '交流电源灯灭了，靠备用电源撑着。区域灯没有动静。'],
  rackOn: ['문을 열자 더운 바람이 훅 끼친다. 녹화기 네 대가 쉬지 않고 돌아간다. 학교는 지금도 찍히고 있다.', 'Warm air rolls out. Four recorders are spinning without rest. The school is still being filmed.', '開けると熱い風が漏れる。録画機が四台、休まず回っている。学校は今も撮られている。', '一打开就涌出一股热气。四台录像机不停地转着。学校此刻仍在被拍摄。'],
  rackNo: ['장비 함이 죽은 듯 조용하다. 표시등이 모두 꺼졌다.', 'The rack is dead silent. Every indicator light is out.', 'ラックは死んだように静かだ。ランプは全部消えている。', '设备柜死一般寂静。指示灯全都灭了。'],
  cab: [['순찰 일지 철이 연도별로 꽂혀 있다. 맨 끝 한 권만 등이 구겨져 있다.', 'Patrol logs filed by year. Only the last one has a crumpled spine.', '巡回日誌が年ごとに並ぶ。最後の一冊だけ背が折れている。', '巡逻日志按年份排着。只有最后一本书脊皱了。'], ['인수인계 서류에 밑줄이 그어져 있다. “야간 순찰은 전 층을 돈다.” 옆에 연필로 “B1 제외?”', 'A line in the handover papers is underlined. "Night patrol covers every floor." Pencilled beside it: "except B1?"', '引き継ぎ書類に下線が引いてある。「夜間巡回は全階を回る」。横に鉛筆で「B1除外？」。', '交接文件上有划线。“夜间巡逻覆盖所有楼层。”旁边用铅笔写着“B1除外？”']],
  lampOn: ['딸깍. 노란 불빛이 녹색 고무판 위에 동그랗게 고인다.', 'Click. Yellow light pools on the green desk mat.', 'カチッ。黄色い光が緑のマットに丸く落ちる。', '咔嗒。黄色的光圆圆地落在绿色桌垫上。'], lampNo: ['스위치만 딸깍거린다. 전기가 들어오지 않는다.', 'The switch only clicks. No power.', 'スイッチが鳴るだけだ。電気が来ていない。', '开关只是咔嗒作响。没有电。'],
  heatOn: ['석영관이 천천히 붉어진다. 먼지 타는 냄새. 언 손끝이 조금 녹는다.', 'The quartz tubes slowly redden. A smell of burning dust. My numb fingertips thaw a little.', '石英管がゆっくり赤くなる。埃の焦げる匂い。かじかんだ指先が少しほぐれる。', '石英管慢慢变红。有股灰尘烧焦的味道。冻僵的指尖暖和了一些。'], heatOff: ['붉은 빛이 사그라든다. 금속이 식으며 틱, 틱 소리를 낸다.', 'The red glow fades. The metal ticks as it cools.', '赤い光が消えていく。金属が冷えてチッ、チッと鳴る。', '红光渐渐熄灭。金属冷却时发出嘀、嘀的声音。'],
  fanOn: ['10월인데도 아직 떼지 않은 선풍기다. 날개가 마른 소리를 내며 돈다.', 'October, and no one has taken the fan down. The blades turn with a dry rattle.', '10月なのに外されていない扇風機。羽根が乾いた音を立てて回る。', '都十月了，风扇还没拆。叶片干涩地转着。'], fanOff: ['끈을 한 번 더 당기자 날개가 느려진다.', 'Another tug on the cord and the blades slow down.', 'もう一度ひもを引くと羽根が遅くなる。', '再拉一次绳，叶片慢了下来。'],
  fridgeOn: ['노란 불이 켜진다. 보리차 병과 반찬통 하나. 뚜껑에 “야간조 것”이라고 적혀 있다.', 'A yellow light. Bottles of barley tea and one lunch box, marked "night shift".', '黄色い明かり。麦茶の瓶とおかず入れが一つ。蓋に「夜勤の分」とある。', '黄灯亮了。几瓶大麦茶和一个饭盒，盖上写着“夜班的”。'], fridgeNo: ['불이 켜지지 않는다. 미지근한 냄새만 새어 나온다.', 'No light. Only a lukewarm smell drifts out.', '明かりがつかない。ぬるい匂いだけが漏れる。', '灯没亮。只飘出一股温吞的气味。'],
  radio: [['지직— “…오늘 밤 곳곳에 짙은 안개가…” 말끝이 잡음에 묻힌다.', 'Crackle— "...thick fog in places tonight..." The rest drowns in static.', 'ジジッ—「…今夜は所々で濃い霧が…」語尾が雑音に埋もれる。', '嗞啦——“……今晚局部有浓雾……”话尾淹没在杂音里。'], ['지직— 발라드 한 소절. 테이프 칸 옆에 “10/12 근무”라고 적은 빈 케이스가 있다.', 'Crackle— A line of a ballad. Beside the tape slot is an empty case marked "10/12 shift".', 'ジジッ— バラードの一節。テープの差し込み口の横に「10/12 勤務」と書いた空のケースがある。', '滋滋——一句抒情歌。磁带仓旁有个空盒，写着“10/12 值班”。'], ['지직— 시보가 울린다. 책상 시계보다 1분 늦다.', 'Crackle— The time signal sounds. It is one minute behind the desk clock.', 'ジジッ— 時報が鳴る。机の時計より1分遅い。', '滋滋——报时响了。比桌上的钟慢一分钟。']],
  radioNo: ['건전지 칸이 비어 있고 콘센트에도 전기가 없다.', 'No batteries inside, and the socket is dead.', '電池入れは空で、コンセントにも電気がない。', '电池仓是空的，插座也没电。'],
  intp: [['교무실 단추를 눌렀다. 신호음만 길게 이어진다. 아무도 받지 않는다.', 'I press the staff-room button. It rings on and on. No one answers.', '職員室のボタンを押した。呼び出し音だけが長く続く。誰も出ない。', '按下教务室的按钮。只有长长的铃声，没人接。'], ['방송실 단추. 신호가 두 번 가고 딸깍 끊겼다. 저쪽에서 수화기를 들었다 놓았다.', 'The broadcast room button. Two rings, then a click. Someone at the other end lifted the receiver and put it back.', '放送室のボタン。呼び出しが二回鳴り、カチャッと切れた。向こうで受話器を取って置いたのだ。', '按了广播室的键。响了两声，咔哒断了。那头有人拿起听筒又放下了。'], ['수화기에서 내 목소리가 조금 늦게 돌아온다. 어딘가 수화기 하나가 잘못 놓여 있다.', 'My own voice comes back a little late. Somewhere a receiver is off its hook.', '受話器から自分の声が少し遅れて返ってくる。どこかの受話器が外れている。', '听筒里我的声音慢半拍传回来。某处有只听筒没放好。']],
  intpNo: ['수화기에서 아무 소리도 나지 않는다.', 'Not a sound from the handset.', '受話器からは何の音もしない。', '话筒里一点声音也没有。'],
  winOn: ['접수창을 밀자 찬 밤공기가 들어온다. 창턱에 볼펜 자국이 빼곡하다.', 'The pane slides and cold night air comes in. The sill is covered in pen marks.', '窓を滑らせると冷たい夜気が入る。窓台はペンの跡だらけだ。', '推开窗，冰凉的夜气钻进来。窗台上满是圆珠笔印。'], winOff: ['창을 닫았다. 바람 소리가 한 겹 멀어진다.', 'I shut it. The wind moves one layer away.', '窓を閉めた。風の音が一枚遠のく。', '关上窗。风声隔远了一层。'],
  cot: ['이불 위에 잠깐 걸터앉았다. 요가 푹 꺼진다. 숨이 조금 가라앉는다.', 'I sit on the quilt for a moment and the mattress sinks under me. My breathing settles a little.', '布団に少し腰を下ろすと、敷布団が沈む。息が少し落ち着く。', '在被子上坐了一会儿，褥子陷了下去。呼吸平稳了一些。'], cotN: ['더 앉아 있으면 잠들 것 같다. 일어나야 한다.', 'If I stay any longer I will fall asleep. I have to get up.', 'これ以上座っていたら眠ってしまう。立たないと。', '再坐下去就要睡着了。得起来了。'],
  unif: [['경비 근무복이다. 왼쪽 주머니의 호루라기 끈이 닳아 반질반질하다.', 'The guard uniform. The whistle cord in the left pocket is worn shiny.', '警備の制服。左ポケットの笛のひもが擦れて光っている。', '保安制服。左边口袋里的哨子绳磨得发亮。'], ['우의에서 눅눅한 비 냄새가 난다. 안감에 낙엽 한 장이 붙어 있다.', 'The raincoat smells of damp rain. A dead leaf clings to the lining.', '雨合羽から湿った雨の匂い。裏地に落ち葉が一枚ついている。', '雨衣有股潮湿的雨味。衬里粘着一片落叶。']],
  keys: [['꼬리표마다 방 이름이 적혀 있다. 빈 고리가 몇 개 보인다.', 'Every tag has a room name. A few hooks are empty.', '札ごとに部屋の名前。空のフックがいくつかある。', '每个牌子上都写着房间名。有几个挂钩空着。'], ['손끝이 스치자 열쇠들이 한꺼번에 흔들린다. 「B1 펌프실」 고리에는 꼬리표만 걸려 있다.', 'My fingers brush the keys and they all swing. On the "B1 pump room" hook there is only a tag.', '指先が触れると鍵が一斉に揺れる。「B1 ポンプ室」のフックには札だけが掛かっている。', '指尖一碰，钥匙一齐晃动。“B1泵房”的挂钩上只有一个标牌。']],
  mega: [['삐이익— 소리가 운동장까지 굴러갔다가 돌아온다. 온 학교가 들었을 것이다.', 'A squeal rolls out to the field and back. The whole school must have heard.', 'ピーッ—音が校庭まで転がって返ってくる。学校中に聞こえただろう。', '哔——声音滚到操场又滚了回来。整个学校都该听见了。'], ['방아쇠에서 손을 떼자 뚝 끊긴다. 손잡이에 종이테이프, “충전 10/11”.', 'I let go of the trigger and it cuts out. Tape on the grip: "charged 10/11".', '引き金から手を離すとぷつりと切れる。持ち手に紙テープ、「充電 10/11」。', '松开扳机，声音戛然而止。把手上贴着纸胶带：“充电 10/11”。']],
  chg: [['무전기 세 대. 두 대는 초록 불, 한 대는 빨간 불이다. 빨간 쪽에서 낮은 잡음이 샌다.', 'Three radios. Two green lights, one red. A low hiss leaks from the red one.', '無線機が三台。二台は緑、一台は赤。赤い方から低い雑音が漏れる。', '三台对讲机。两台亮绿灯，一台亮红灯。红灯那台漏出低低的杂音。'], ['충전대가 따뜻하다. 맨 끝 무전기에 종이테이프가 붙어 있다. “10/12 야간”.', 'The charger is warm. There is tape on the last radio: "10/12 night".', '充電台が温かい。一番端の無線機に紙テープが貼ってある。「10/12 夜間」。', '充电座是温的。最边上的对讲机贴着纸胶带：“10/12 夜班”。']],
};
// 종류 → [기준 모델, 조사 지점 x, z, 높이, 반경] — 옛 id 의 자리는 guardPlan.js ANCHORS
const at = (m, id) => { const a = ANCHORS[id]; return [m, a.x, a.z, a.y, a.r]; };
export const SPOTS = {
  rack: ['RKD', 'rack'], lamp: ['LAMP', 'lamp'], heat: ['HEAT', 'heat'], fan: ['WFAN', 'fan'], fridge: ['MFD', 'fridge'], radio: ['RDIO', 'radio'], intp: ['INTP', 'intp'], win: ['SASH', 'win'], cot: ['BEDD', 'cot'], unif: ['UNIF', 'unif'], keys: ['KPNL', 'keys'], mega: ['GEARA', 'mega'], chg: ['RCHG', 'chg'],
  tv: ['TVST', 'tv'], ptck: ['PTCK', 'ptck'], alrm: ['ALRM', 'alrm'], vstr: ['VSTR', 'vstr'], rule: ['RULF', 'rule'],
};
for (const k of Object.keys(SPOTS)) SPOTS[k] = at(...SPOTS[k]);
// 새 경비실에서 더한 것 (모델 null = 모델이 없는 스위치 · 이름 = GUARD_KIT 의 id)
export const MORE = {
  blind: ['BLND', 5.62, 63.72, 1.95, 1.7], tap: ['SINK', 10.27, 62.80, 1.02, 1.3], post: ['MAIL', 10.40, 67.14, 1.22, 1.5], chan: ['CPNL', 8.98, 62.98, 1.00, 1.4], out: [null, 9.06, 66.62, 1.42, 1.2], sw2: [null, 9.70, 64.50, 1.20, 1.1], sw3: [null, 9.70, 65.19, 1.20, 1.1],
  bell: ['BICY', 14.44, 63.95, .95, 1.6], spin: ['cchair', 8.35, 63.72, .62, 1.3], air: ['ac', 9.55, 65.10, 2.25, 1.9], flask: ['KETL', 11.26, 62.76, 1.06, 1.2], slpr: ['SLPR', 10.76, 65.72, .10, 1.2],
};

export function installGuardLife({ THREE, scene, world, sfx = {}, P, power = () => true, cctv = power, lang = () => 'ko', channel = () => '', cloneModel, raf, every = typeof setInterval !== 'undefined' ? setInterval : null }) {
  const root = world.guardAnnex && world.guardAnnex.k3 && world.guardAnnex.group; if (!root) return null;
  const K = makeLife({ THREE, scene, world, sfx, lang, cloneModel, raf }), { t4, snd, run, canvas, rig, hide, box, plane, glow, mat } = K, b = { root, toWorld: (x, z) => [x, z] };
  const get = n => K.get('guard/SM_GRD_' + n), cycle = (s, l) => t4(l[s.k = ((s.k ?? -1) + 1) % l.length]); let S1 = null;
  const soft = () => S1 ||= canvas(64, 64, (q, w, h) => { const g = q.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, '#fff'); g.addColorStop(.45, '#777'); g.addColorStop(1, '#000'); q.fillStyle = g; q.fillRect(0, 0, w, h); });
  // 따로 놓인 문짝 · 날개 하나를 움직이는 복제품으로 바꾼다 (처음 만질 때 한 번)
  const part = (s, m, n, then) => { if (s.d) return then(); if (s.wait) return; s.wait = true; get(n).then(d => { const g = rig(b, m, s.kind); s.g = g; s.d = d; g.add(d); hide(b, m); then(); }).catch(e => K.fail(s.kind, e)); };
  const hinge = (s, ang, slide) => () => run(dt => { const to = s.open ? 1 : 0; s.a = ease(s.a || 0, to, dt, s.open ? 5 : 8); slide ? s.d.position.x = s.a * slide : s.d.rotation.y = -s.a * ang; return s.a !== to; });
  // 매달린 것이 흔들리다 멎는다 (원점 = 매단 자리)
  const sway = (s, a, w) => () => { s.t = 0; if (s.sw) return; s.sw = true; run(dt => { s.t += dt; const k = Math.exp(-s.t * 1.7); s.d.rotation.z = Math.sin(s.t * w) * a * k; if (k > .03) return true; s.d.rotation.z = 0; s.sw = false; return false; }); };
  const GA = world.guardAnnex, water = () => mat('water', () => new THREE.MeshStandardMaterial({ color: 0xc4d8de, roughness: .06, transparent: true, opacity: .5, depthWrite: false }));
  // 벽 스위치: 등은 guardAnnex 가 켜고 끈다 (전기가 없으면 딸깍 소리만)
  const wallSw = (s, k, off, on, mOff, mOn) => { s.label = () => GA.sw && GA.sw[k] === false ? on : off; return () => { snd('click'); if (!GA.toggle) return ''; const v = GA.toggle(k); if (!power()) return t4(MSG.lampNo); if (v) snd('tubeBuzz'); return t4(v ? mOn : mOff); }; };
  const KIND = {
    blind(s) { const L = GUARD_KIT.filter(m => m.name === s.m.name && Math.abs(m.x - s.m.x) < .01); s.label = () => s.open ? TXT.blindC : TXT.blind;
      const go = () => run(dt => { const to = s.open ? 1 : 0; s.a = ease(s.a || 0, to, dt, 3.2); s.ds.forEach((d, i) => { d.scale.y = L[i].v[1] + (1.88 - L[i].v[1]) * s.a; }); return s.a !== to; });
      return () => { s.open = !s.open; snd('rattle', 9); if (s.ds) go(); else if (!s.wait) { s.wait = true; Promise.all(L.map(() => get('BLND'))).then(ds => { let mt = null; root.traverse(o => { if (o.isInstancedMesh && o.name === 'RBM_' + s.m.name) mt = o.material; }); s.ds = ds; ds.forEach((d, i) => { const g = rig(b, { ...L[i], v: null }, 'blind'); d.scale.set(...L[i].v); if (mt) d.traverse(o => { if (o.isMesh) o.material = mt; }); g.add(d); hide(b, L[i]); }); go(); }).catch(e => K.fail('blind', e)); } return t4(s.open ? MSG.blindOn : MSG.blindOff); }; },
    tap(s) { s.label = () => s.on ? TXT.tapC : TXT.tap; const X = -.036, Z = -.042, Y = .862, L = .215;
      return () => { if (s.on) { s.on = false; snd('drip'); return t4(MSG.tapOff); } s.on = true; snd('faucet', 6); if (P && !(s.cd > Date.now())) { s.cd = Date.now() + 30000; P.fear = Math.max(0, (P.fear || 0) - .05); }
        if (!s.w) { const g = s.g = rig(b, s.m, 'tap'); s.w = new THREE.Mesh(new THREE.CylinderGeometry(.0062, .0082, L, 10, 1, true), water()); s.w.position.set(X, Y - L / 2, Z); g.add(s.w); s.r = [0, 1].map(() => { const r = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 24), water()); r.rotation.x = -HALF; r.position.set(X, Y - L + .006, Z); g.add(r); return r; }); }
        s.g.visible = true; let t = 0; run(dt => { t += dt; if (t > 25) s.on = false; if (!s.on) { s.g.visible = false; return false; } s.w.scale.x = s.w.scale.z = 1 + Math.sin(t * 31) * .07; s.r.forEach((r, i) => { const q = (t * 1.6 + i * .5) % 1; r.scale.setScalar(.014 + q * .075); r.position.y = Y - L + .006 + i * .0006; }); return true; }); return t4(MSG.tapOn); }; },
    post(s) { s.label = () => TXT.post; const go = () => { s.t = 0; if (s.run) return; s.run = true; run(dt => { s.t += dt; const t = s.t, a = t < .35 ? t / .35 : t < 1.5 ? 1 : Math.exp(-(t - 1.5) * 2.6) * Math.abs(Math.cos((t - 1.5) * 7)); s.f.rotation.x = -2.25 * a; if (t < 3.6) return true; s.f.rotation.x = 0; s.run = false; return false; }); };
      return () => { snd('hook'); setTimeout(() => snd('clank', .22), 1650); if (!s.f) { const g = rig(b, s.m, 'post'); box(g, mat('slot', () => new THREE.MeshStandardMaterial({ color: 0x050605, roughness: .95 })), -.118, .118, .047, .108, .1545, .1560); const fl = s.f = new THREE.Group(); fl.position.set(0, .1105, .1585); box(fl, mat('flap', () => new THREE.MeshStandardMaterial({ color: 0x7e8680, roughness: .42, metalness: .55 })), -.1215, .1215, -.066, 0, 0, .0022); box(fl, mat('flap'), -.1215, .1215, -.066, -.0625, .0022, .0052); const pa = mat('mailp', () => new THREE.MeshStandardMaterial({ color: 0xe8e2d2, roughness: .9 })); box(g, pa, -.09, .07, .050, .0565, .1562, .1580); g.add(fl); } go(); return cycle(s, MSG.post); }; },
    chan(s) { s.label = () => TXT.chan; const cols = [0xff5040, 0xffa030, 0x40e070, 0xffe060];
      return () => { snd('click'); if (!cctv()) return t4(MSG.chanNo); snd('beep'); if (!s.l) { const g = rig(b, s.m, 'chan'); s.l = new THREE.Group(); s.l.position.set(0, .014, .118); s.l.rotation.x = -.52; s.o = glow(0xff5040, .9); s.p = plane(s.l, s.o, .021, .019, 0, 0, .0072); s.q = plane(s.l, glow(0xffffff, .5, { map: soft() }), .085, .085, 0, 0, .009); g.add(s.l); }
        const i = s.i = ((s.i ?? -1) + 1) % 4, u = [159, 242, 325, 408][i] / 1344 * .52 - .26, v = .292 * (1 - 150 / 756); s.p.position.x = s.q.position.x = u; s.p.position.y = s.q.position.y = v; s.o.color.setHex(cols[i]); s.q.material.color.setHex(cols[i]); s.l.visible = true; let t = 0; const me = s.n = (s.n || 0) + 1; run(dt => { t += dt; if (me !== s.n) return false; if (t > 6 || !cctv()) { s.l.visible = false; return false; } return true; });
        const n = channel(1); return n ? t4(MSG.chan) + n : t4(MSG.chanStay); }; },
    out(s) { const g = rig(b, s.m, 'out'), cream = mat('swp', () => new THREE.MeshStandardMaterial({ color: 0xd9d2bd, roughness: .55 })), rk = new THREE.Group(), f = wallSw(s, 'OUT', TXT.out, TXT.outC, MSG.outOff, MSG.outOn); box(g, cream, -.035, .035, -.06, .06, 0, .008); box(rk, cream, -.016, .016, -.028, .028, -.004, .006); rk.position.z = .009; g.add(rk); (GA.zones ? GA.zones.small : scene).add(g);
      const tilt = () => { rk.rotation.x = GA.sw && GA.sw.OUT === false ? -.13 : .13; }; tilt(); return () => { const r = f(); tilt(); return r; }; },
    sw2: s => wallSw(s, 'SW2', TXT.sw2, TXT.sw2C, MSG.swOff, MSG.swOn), sw3: s => wallSw(s, 'SW3', TXT.sw3, TXT.sw3C, MSG.swOff, MSG.swOn),
    bell(s) { s.label = () => TXT.bell; const go = () => { s.t = 0; if (s.run) return; s.run = true; run(dt => { s.t += dt; const k = Math.exp(-s.t * 2.1); s.d.rotation.x = Math.sin(s.t * 13) * .022 * k; if (k > .03) return true; s.d.rotation.x = 0; s.run = false; return false; }); };
      return () => { for (let i = 0; i < 9; i++) setTimeout(() => snd('note', i % 2 ? 2349 : 2637), i * 62); part(s, s.m, 'BICY', go); return cycle(s, MSG.bell); }; },
    spin(s) { s.label = () => TXT.spin; const go = () => { s.v = 9.6; if (s.run) return; s.run = true; run(dt => { s.d.rotation.y += s.v * dt; s.v -= dt * (2.4 + s.v * .35); if (s.v > 0) return true; s.run = false; return false; }); };
      return () => { snd('chairScrape'); if (s.d) go(); else if (!s.wait) { s.wait = true; K.get(s.m.name).then(d => { s.d = d; rig(b, s.m, 'spin').add(d); hide(b, s.m); go(); }).catch(e => K.fail('spin', e)); } return cycle(s, MSG.spin); }; },
    air(s) { s.label = () => s.on ? TXT.airC : TXT.air;
      return () => { snd('beep'); if (s.on) { s.on = false; return t4(MSG.airOff); } if (!power()) return t4(MSG.lampNo); s.on = true; setTimeout(() => snd('wind'), 600);
        if (!s.l) { const g = rig(b, s.m, 'air'); s.l = new THREE.Group(); s.l.position.set(0, .046, .196); box(s.l, mat('louver', () => new THREE.MeshStandardMaterial({ color: 0xd9d8d0, roughness: .5 })), -.36, .36, -.003, .003, 0, .062); s.i = box(g, glow(0x40ff80, .9), .345, .353, .070, .078, .2215, .2235); s.f = [0, 1, 2, 3, 4].map(i => { const r = plane(g, glow(0xcfe4ee, .0, { map: soft(), side: THREE.DoubleSide }), .10, .42, -.28 + i * .14, -.2, .32); r.rotation.x = -.45; return r; }); g.add(s.l); }
        if (!s.run) { s.run = true; let t = 0; run(dt => { t += dt; if (s.on && (!power() || t > 90)) s.on = false; s.v = ease(s.v || 0, s.on ? 1 : 0, dt, 2); s.i.visible = !!s.on; s.l.rotation.x = 1.45 - s.v * (.85 + Math.sin(t * .8) * .22); s.f.forEach((r, i) => { const q = (t * .55 + i * .37) % 1; r.position.y = -.08 - q * .5; r.position.z = .26 + q * .24; r.material.opacity = s.v * .055 * Math.sin(q * Math.PI); }); if (s.on || s.v > 0) return true; s.run = false; return false; }); }
        return t4(MSG.airOn); }; },
    flask(s) { s.label = () => TXT.flask; return () => { snd('hook'); if (!s.f) { const g = rig(b, s.m, 'flask'); s.f = [0, 1, 2, 3, 4, 5].map(() => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft(), color: 0xdfe8ea, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); g.add(o); return o; }); }
      s.t = 0; if (!s.run) { s.run = true; run(dt => { s.t += dt; const k = Math.min(1, s.t * 2) * Math.max(0, Math.min(1, (7 - s.t) / 2)); s.f.forEach((o, i) => { const q = (s.t * .42 + i / 6) % 1; o.position.set(.13 + Math.sin(q * 5 + i) * .018, .30 + q * .30, -.06 + Math.cos(q * 4 + i * 2) * .012); o.scale.setScalar(.05 + q * .13); o.material.opacity = k * .20 * Math.sin(Math.PI * Math.min(1, q * 1.15)); }); if (s.t < 7) return true; s.run = false; return false; }); } return cycle(s, MSG.flask); }; },
    slpr(s) { s.label = () => TXT.slpr; const go = () => run(dt => { const to = s.open ? 1 : 0; s.a = ease(s.a || 0, to, dt, 6); s.d.rotation.y = -.42 * (1 - s.a) + .42; s.d.position.z = .05 * s.a; return s.a !== to; }); return () => { s.open = !s.open; snd('tissue'); part(s, s.m, 'SLPR', go); return cycle(s, MSG.slpr); }; },
    rack(s) { s.label = () => s.open ? TXT.rackC : TXT.rack; const go = hinge(s, 1.85); return () => { s.open = !s.open; snd(s.open ? 'locker' : 'lockerShut', .5); part(s, s.m, 'RKD', go); return s.open ? t4(cctv() ? MSG.rackOn : MSG.rackNo) : ''; }; },
    lamp(s) { s.label = () => s.on ? TXT.lampC : TXT.lamp; const off = () => { s.on = false; if (s.l) s.l.visible = false; };
      return () => { snd('click'); if (s.on) { off(); return ''; } if (!power()) return t4(MSG.lampNo); s.on = true;
        if (!s.l) { const g = rig(b, s.m, 'lamp'); s.l = new THREE.Group(); const bulb = new THREE.Mesh(new THREE.SphereGeometry(.021, 12, 8), mat('bulb', () => new THREE.MeshBasicMaterial({ color: 0xffe6b0 }))); bulb.position.set(0, .345, .083); s.l.add(bulb);
          plane(s.l, mat('lampPool', () => glow(0xffd490, .42, { map: soft() })), .86, .66, 0, .006, .20, -HALF).renderOrder = 2; g.add(s.l); }
        s.l.visible = true; run(() => { if (!s.on) return false; if (!power()) { off(); return false; } return true; }); return t4(MSG.lampOn); }; },
    heat(s) { s.label = () => s.on ? TXT.heatC : TXT.heat;
      return () => { snd('click'); if (s.on) { s.on = false; return t4(MSG.heatOff); } if (!power()) return t4(MSG.lampNo); s.on = true;
        if (!s.l) { const g = rig(b, s.m, 'heat'); s.l = new THREE.Group(); const el = s.el = glow(0xff5a18, 0), fl = s.fl = glow(0xff4a12, 0, { map: soft() }); for (const y of [.20, .355]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.0095, .0095, .286, 10), el); c.rotation.z = HALF; c.position.set(0, y, .050); s.l.add(c); plane(s.l, fl, .36, .22, 0, y, .040); } plane(s.l, fl, 1.15, .95, 0, .006, .34, -HALF).renderOrder = 2; g.add(s.l); }
        if (P && !(s.cd > Date.now())) { s.cd = Date.now() + 60000; P.fear = Math.max(0, (P.fear || 0) - .06); } let t = 0;
        if (!s.run) { s.run = true; run(dt => { t += dt; if (s.on && !power()) s.on = false; s.v = ease(s.v || 0, s.on ? 1 : 0, dt, .9); const f = s.v * (1 + Math.sin(t * 7) * .02); s.el.opacity = .95 * f; s.fl.opacity = .30 * f; if (!s.on && s.v === 0) { s.run = false; return false; } return true; }); }
        return t4(MSG.heatOn); }; },
    fan(s) { s.label = () => TXT.fan; const m = kit('WFANB');
      const go = () => { if (s.run) return; s.run = true; run(dt => { if (s.on && !power()) s.on = false; s.v = ease(s.v || 0, s.on ? 1 : 0, dt, s.on ? 1.4 : .7); s.d.rotation.z -= dt * 26 * s.v; if (!s.on && s.v === 0) { s.run = false; return false; } return true; }); };
      return () => { snd('click'); if (s.on) { s.on = false; return t4(MSG.fanOff); } if (!power()) return t4(MSG.lampNo); s.on = true; snd('tubeBuzz'); part(s, m, 'WFANB', go); return t4(MSG.fanOn); }; },
    fridge(s) { s.label = () => s.open ? TXT.fridgeC : TXT.fridge; const h = hinge(s, 1.65), body = kit('MFB');
      const go = () => { if (!s.l) { s.l = box(rig(b, body, 'fridge'), mat('fridge', () => glow(0xffe2a0, .16)), -.236, .236, .08, .60, -.24, .20); s.l.visible = false; } h(); run(() => { s.l.visible = !!s.open && power(); return !!s.open || s.a > 0; }); };
      return () => { s.open = !s.open; snd(s.open ? 'slide' : 'clank', .25); part(s, s.m, 'MFD', go); return s.open ? t4(power() ? MSG.fridgeOn : MSG.fridgeNo) : ''; }; },
    radio(s) { s.label = () => s.on ? TXT.radioC : TXT.radio; const off = () => { s.on = false; if (s.l) s.l.visible = false; };
      return () => { snd('click'); if (s.on) { off(); return ''; } if (!power()) return t4(MSG.radioNo); s.on = true; if (!s.l) { const g = rig(b, s.m, 'radio'); s.l = box(g, mat('dial', () => glow(0xffb040, .55)), -.153, .128, .144, .170, .0532, .0536); } s.l.visible = true;
        let t = 0, n = 0; run(dt => { t += dt; if (!s.on) return false; if (!power() || t > 40) { off(); return false; } if (t > n * 4.2) { n++; snd('staticNoise', n === 1 ? 1.4 : .5); if (n % 3 === 2) [523, 494, 440].forEach((f, i) => setTimeout(() => snd('note', f), i * 320)); } return true; });
        return cycle(s, MSG.radio); }; },
    intp(s) { s.label = () => TXT.intp; return () => { snd('pickupClick'); if (!power()) return t4(MSG.intpNo); const r = cycle(s, MSG.intp); if (s.k === 0) snd('ringback', 2); else setTimeout(() => snd(s.k === 1 ? 'hangClick' : 'breath'), 700); return r; }; },
    win(s) { s.label = () => s.open ? TXT.winC : TXT.win; const go = hinge(s, 0, -.90); return () => { s.open = !s.open; snd('doorSlide', .6); if (s.open) setTimeout(() => snd('wind'), 350); part(s, s.m, 'SASH', go); return t4(s.open ? MSG.winOn : MSG.winOff); }; },
    cot(s) { s.label = () => TXT.cot; const sink = () => { let t = 0; run(dt => { t += dt; const q = Math.min(1, t * 4) * (t < 2.2 ? 1 : Math.max(0, 1 - (t - 2.2) * 1.4)); s.d.scale.y = 1 - .26 * q; return t < 3.2; }); };
      return () => { snd('tissue'); part(s, s.m, 'BEDD', sink); if (s.cd > Date.now()) return t4(MSG.cotN); s.cd = Date.now() + 90000; snd('breathCalm'); if (P) P.fear = Math.max(0, (P.fear || 0) - .12); return t4(MSG.cot); }; },
    unif(s) { s.label = () => TXT.unif; const go = sway(s, .075, 3.4); return () => { snd('tissue'); part(s, s.m, 'UNIF', go); return cycle(s, MSG.unif); }; },
    keys(s) { s.label = () => TXT.keys; const go = sway(s, .035, 11); return () => { snd('rattle', 10); part(s, s.m, 'KPNL', go); return cycle(s, MSG.keys); }; },
    mega(s) { s.label = () => TXT.mega; const go = sway(s, .03, 26); return () => { part(s, s.m, 'GEARA', go); const r = cycle(s, MSG.mega); snd(s.k ? 'breath' : 'buzz'); if (!s.k) { setTimeout(() => snd('screech'), 120); if (P) P.fear = Math.min(1, (P.fear || 0) + .04); } return r; }; },
    chg(s) { s.label = () => TXT.chg; return () => { const r = cycle(s, MSG.chg); if (!s.k) snd('staticNoise', .5); else snd('click'); return r; }; },
    tv(s) { s.label = () => s.on ? TXT.tvC : TXT.tv; const off = () => { s.on = false; if (s.l) s.l.visible = false; };
      return () => { snd('click'); if (s.on) { off(); return ''; } if (!power()) return t4(MSG.tvNo); s.on = true;
        if (!s.l) { const g = rig(b, s.m, 'tv'), tx = s.tx = canvas(128, 96, (q, w, h) => { for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 2) { const v = Math.random() ** 1.6 * 200 | 0; q.fillStyle = `rgb(${v},${v + 4},${v + 12})`; q.fillRect(x, y, 2, 1); } }); tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
          s.l = new THREE.Group(); plane(s.l, new THREE.MeshBasicMaterial({ map: tx }), .285, .212, 0, .735, .1625); plane(s.l, glow(0x9fb4d8, .10, { map: soft() }), .9, .7, 0, .72, .24); g.add(s.l); }
        s.l.visible = true; let t = 0, n = 0, k = 0; run(dt => { t += dt; if (!s.on) return false; if (!power() || t > 45) { off(); return false; } if (t > k * .06) { k++; s.tx.offset.set(Math.random(), Math.random()); } if (t > n * 6) { n++; snd('staticNoise', n === 1 ? 1.2 : .35); } return true; });
        return cycle(s, MSG.tvOn); }; },
    ptck(s) { s.label = () => TXT.ptck; return () => { const r = cycle(s, MSG.ptck); snd(s.k ? 'tick' : 'click'); if (s.k) for (let i = 1; i < 4; i++) setTimeout(() => snd('tick'), i * 500); return r; }; },
    alrm(s) { s.label = () => TXT.alrm; return () => { if (!power()) { snd('click'); return t4(MSG.alrmNo); } const r = cycle(s, MSG.alrm); snd('beep'); if (s.k) setTimeout(() => snd('beep'), 170);
      if (!s.l) { const g = rig(b, s.m, 'alrm'); s.o = glow(0x40ff80, .85); s.l = new THREE.Group(); box(s.l, s.o, -.040, .040, .048, .070, .0276, .0280); g.add(s.l); } s.o.color.setHex(s.k ? 0xff3020 : 0x40ff80); s.l.visible = true; let t = 0; if (!s.run) { s.run = true; run(dt => { t += dt; if (t > 3 || !power()) { s.l.visible = false; s.run = false; return false; } return true; }); } return r; }; },
    vstr(s) { s.label = () => TXT.vstr; return () => { const r = cycle(s, MSG.vstr); s.k ? snd('note', 2093) : snd('paper'); return r; }; },
    rule(s) { s.label = () => TXT.rule; return () => t4(MSG.rule); },
    fire(s) { s.label = () => TXT.fire; return () => { snd('click'); if (!power()) return t4(MSG.fireNo); return cycle(s, MSG.fire); }; },
    cab(s) { s.label = () => s.open ? TXT.cabC : TXT.cab; const go = () => run(dt => { const to = s.open ? 1.6 : 0; s.a = ease(s.a || 0, to, dt, s.open ? 5 : 8); if (s.L) { s.L.rotation.y = -Math.max(0, s.a * 1.12 - .19); s.R.rotation.y = s.a; } return s.a !== to; }), st = n => K.get('staff/SM_STF_' + n);
      return () => { s.open = !s.open; snd(s.open ? 'locker' : 'lockerShut', .6); if (!s.rig) { s.rig = true; Promise.all([st('CABO'), st('CABL'), st('CABR')]).then(([o, L, R]) => { const g = rig(b, s.m, 'cab'); L.position.set(-.399, 0, .207); R.position.set(.399, 0, .207); g.add(o, L, R); s.L = L; s.R = R; hide(b, s.m); go(); }).catch(e => K.fail('cab', e)); } else go(); return s.open ? cycle(s, MSG.cab) : ''; }; },
  };
  const HALF = Math.PI / 2, reg = (kind, m, x, z, h, r) => { const s = { m, kind }, fn = KIND[kind](s), p = K.add(b, { kind, m, lx: x, lz: z, h, r, y0: 0 }, s, fn); p.rbY = null; if (kind === 'radio') p.prio = .05; return s; };   // rbY 없음 = 바깥 0층 규칙(높이까지 겨눠 고른다)
  let count = 0; for (const [kind, [n, x, z, h, r]] of Object.entries(SPOTS)) { reg(kind, kit(n), x, z, h, r); count++; }
  for (const [kind, [n, x, z, h, r]] of Object.entries(MORE)) { const m = n === null ? { name: '', x, y: h, z: z + .08, ry: Math.PI } : kitId(n) || kit(n); if (m.deco && isLite()) continue; reg(kind, m, x, z, h, r); count++; }
  { const A = ANCHORS.cab, F = ANCHORS.fire, f = FIRE.receiver; reg('cab', kitId('cab'), A.x, A.z, A.y, A.r);
    reg('fire', { name: 'FIRE_receiver', x: f.x, y: f.y, z: f.z, ry: f.ry }, F.x, F.z, F.y, F.r); count += 2; }   // 화재 수신기 (rebuild/fireLife.js 모형)
  // 장비 함 표시등: 녹화기 줄마다 초록 · 호박색 점. 가까이 있을 때만 깜빡인다
  const led = (() => { const m = kit('RKB'), g = rig(b, m, 'led'), rows = [.410, .510, .610, 1.250], im = new THREE.InstancedMesh(new THREE.PlaneGeometry(.0065, .0065), new THREE.MeshBasicMaterial({ color: 0xffffff }), rows.length * 8 + 12), q = new THREE.Matrix4(), c = new THREE.Color(), n = im.count; let i = 0;
    for (const y of rows) for (let k = 0; k < 8; k++) im.setMatrixAt(i++, q.makeTranslation(.03 + k * .022, y, .2032)); for (let k = 0; k < 12; k++) im.setMatrixAt(i++, q.makeTranslation(-.19 + k * .027, .784, .2028));
    const paint = () => { const on = cctv(); for (let k = 0; k < n; k++) im.setColorAt(k, c.setHex(!on ? 0x0a0c0a : Math.random() < .72 ? (k % 8 === 7 ? 0xffa020 : 0x38ff70) : 0x0c2a14)); im.instanceColor.needsUpdate = true; }; paint(); g.add(im); im.frustumCulled = true; im.computeBoundingSphere(); return { im, paint }; })();
  if (every) every(() => { if (P && P.floor === 0 && Math.abs(P.x - 9.7) < 6 && Math.abs(P.z - 64.6) < 5) led.paint(); }, 420);
  // 경비원 사물함: 기존 조사(근무복 · 사직서 쪽지)에 문이 열리는 움직임만 얹는다 — 12초 뒤 저절로 닫힌다
  const lk = { kind: 'glocker' }, lm = kit('GLKD'), lgo = hinge(lk, 1.05); let lt = 0;
  const locker = () => { lk.open = true; part(lk, lm, 'GLKD', lgo); clearTimeout(lt); lt = setTimeout(() => { lk.open = false; snd('lockerShut', .35); if (lk.d) lgo(); }, 12000); };
  return { count, locker, led };
}
