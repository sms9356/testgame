// 옛 '뒤지기' 자리 33곳의 글 (v564). 열쇠 = mainBuilding.js · bcastBuild.js 의 라벨 원문 그대로, 값 = 네 언어 [ko, en, ja, zh]
//   생활 문구 7 : 치운 흔적 3. 새 단서는 만들지 않는다. 같은 방 가구의 MSG 와 겹치지 않게 썼다
const SEARCH = {
  // ── 본관 1층
  '교무실 서류함 뒤지기': [
    ['결재판이 색깔별로 서 있다. 빨간 것만 모서리가 다 해졌다.', 'Approval folders stand sorted by colour. Only the red ones are worn through at the corners.', '決裁ばさみが色別に立ててある。赤いものだけ角がすり切れている。', '签批夹按颜色排着，只有红色的磨破了边角。'],
    ['남은 가정통신문을 학년별로 묶어 두었다. 뒷면은 메모지로 쓴다.', 'Leftover letters to parents, bundled by grade. The backs get used as scrap paper.', '余った保護者向けのお便りが学年ごとに束ねてある。裏はメモ用紙に使う。', '剩下的家长通知按年级捆着，背面留作便条纸。'],
    ['「10월」 칸막이가 앞으로 밀려 있다. 그 뒤의 서류철은 서로 비스듬히 기대어 있다.', 'The "October" divider has been pushed forward. The files behind it lean against one another.', '「10月」の仕切りが前にずれている。後ろのファイルは互いに斜めに寄りかかっている。', '“10月”的隔板被推到了前面，后面的文件夹歪歪斜斜地靠在一起。']],
  '행정실 장부 확인': [
    ['전기, 수도, 급식비. 달마다 같은 글씨로 합계를 내고 도장을 찍었다.', 'Electricity, water, school lunches. Each month is totalled in the same hand and stamped.', '電気、水道、給食費。月ごとに同じ字で合計を出し、判が押してある。', '电费、水费、伙食费。每个月都用同样的笔迹算出合计，盖了章。'],
    ['영수증을 풀로 붙인 쪽이 두꺼워 장부가 다 덮이지 않는다.', 'The pages with receipts pasted in are so thick that the ledger will not close.', '領収書を貼ったページが分厚く、帳簿が閉じきらない。', '贴了收据的那几页太厚，账簿合不严。'],
    ['고친 숫자마다 작은 도장이 찍혀 있다. 10월 쪽에 가장 많다.', 'Every corrected figure has a small stamp beside it. October has the most.', '直した数字ごとに小さな訂正印がある。10月のページがいちばん多い。', '每个改过的数字旁都盖着小章，十月那页最多。']],
  '보건실 약품장 열기': [
    ['소화제 통이 앞줄에 나와 있다. 가장 많이 찾는 약이다.', 'The indigestion tablets sit at the front. They are what people ask for most.', '胃腸薬の瓶が前の列に出ている。いちばんよく出る薬だ。', '消化药放在最前排，来要的人最多。'],
    ['날짜가 지난 연고를 작은 상자에 따로 모았다. 뚜껑에 「버릴 것」이라고 적혀 있다.', 'Expired ointments are set apart in a small box. The lid says "To throw away."', '期限の切れた軟膏が小箱に分けてある。ふたに「捨てる分」とある。', '过期的药膏单独收在小盒里，盖子上写着“待扔”。'],
    ['파스 상자 옆에 면봉과 얼음주머니 마개. 운동부가 다녀가면 이 칸부터 빈다.', 'Pain patches, cotton swabs, caps for the ice bags. The sports teams empty this shelf first.', '湿布の箱の横に綿棒と氷のうのふた。運動部が来るとこの段から空く。', '膏药盒旁是棉签和冰袋盖。运动队一来，先空的就是这一格。']],

  // ── 본관 2층
  '교장실 트로피 · 서적장 살펴보기': [
    ['컵마다 리본이 달려 있다. 가장 큰 컵은 우승이 아니라 준우승이다.', 'Every cup has a ribbon. The largest one is for second place, not first.', 'どのカップにもリボンが付いている。いちばん大きいのは優勝ではなく準優勝だ。', '每个奖杯都系着缎带。最大的那个不是冠军，是亚军。'],
    ['전집의 책갈피 끈이 처음 접힌 모양 그대로다. 펴 본 사람이 없다.', 'The ribbon markers in the collected works are still folded as they came. No one has opened them.', '全集のしおりひもが買った時の折り目のままだ。開いた人はいない。', '全集的书签带还是出厂时折好的样子，没有人翻开过。'],
    ['컵 하나가 둥근 먼지 자국에서 손가락 한 마디쯤 비켜 있다.', 'One cup stands a finger joint away from its own ring of dust.', 'カップが一つ、丸いほこりの跡から指一節ぶんずれている。', '有个奖杯偏离了灰尘上的圆印，差了一个指节。']],
  '교장실 수납장 열기': [
    ['손님용 찻잔 상자와 학교 이름을 새긴 볼펜 묶음이 들어 있다.', 'A box of teacups for guests and a bundle of pens printed with the school name.', '来客用の湯のみの箱と、校名入りのボールペンの束が入っている。', '里面是待客用的茶杯盒，还有一捆印着校名的圆珠笔。'],
    ['경조사 봉투가 종류별로 묶여 있다. 흰 봉투가 가장 많이 줄었다.', 'Envelopes for weddings and funerals, bundled by kind. The plain white ones have run lowest.', '慶弔の封筒が種類ごとに束ねてある。白い封筒がいちばん減っている。', '红白事用的信封分类捆好，白信封用掉得最多。'],
    ['아래 칸은 비어 있다. 바닥에 깐 종이에 서류철 눌린 자국이 줄지어 있다.', 'The lower shelf is empty. The lining paper still shows a row of marks where files stood.', '下の段は空だ。敷いた紙に、ファイルの跡が並んで残っている。', '下层是空的，垫纸上还留着一排文件夹压出的印子。']],
  '교사회의실 유리 수납장 살펴보기': [
    ['교육과정 책자가 학년별로 꽂혀 있다. 절반은 비닐도 뜯지 않았다.', 'Curriculum booklets, shelved by grade. Half of them are still in their plastic wrap.', '教育課程の冊子が学年ごとに並んでいる。半分はビニールも破っていない。', '课程手册按年级排着，一半连塑料膜都没拆。'],
    ['행사 때 쓰는 명패가 포개져 있다. 이름 종이를 뒤집으면 다른 이름이 나온다.', 'Name stands for school events, stacked together. Turn a card over and there is another name on the back.', '行事で使う名札立てが重ねてある。名前の紙を裏返すと別の名前が出てくる。', '活动用的名牌叠在一起。把名字纸翻过来，背面是另一个名字。'],
    ['유리문 한 짝이 덜 닫혔다. 책 몇 권이 선반 끝까지 나와 있다.', 'One glass door is not quite shut. A few books have been left jutting out to the edge.', 'ガラス戸が片方閉まりきっていない。本が何冊か縁まで出ている。', '一扇玻璃门没关严，几本书露到了柜边。']],
  '회의 안건 화이트보드 읽기': [
    ['「교직원 회의 10. 13.(월) 16:40」. 서린제 연기, 중간고사 결과, 자율학습 감독 배정, 기타.', '"Staff meeting, Mon Oct 13, 16:40." Festival postponed, midterm results, evening study duty, other business.', '「職員会議 10. 13.(月) 16:40」。ソリン祭の延期、中間試験の結果、夜間自習の監督割り当て、その他。', '“教职工会议 10.13（周一）16:40”。瑞林节延期、期中考试结果、晚自习值班安排、其他。'],
    ['맨 아래만 붉은 글씨다. 「외부 문의는 교무부로」. 다른 줄보다 힘주어 썼다.', 'Only the last line is in red. "Refer outside inquiries to Academic Affairs." It was written with a heavier hand.', '一番下だけ赤い字だ。「外部からの問い合わせは教務部へ」。ほかの行より力が入っている。', '只有最下面一行是红字：“外部询问一律转教务处”。写得比别的行用力。'],
    ['왼쪽 절반은 지우개로 문질렀다. 「10월 12일 당직 보고, 09:00 전까지」가 옅게 비친다.', 'The left half has been wiped. "October 12 duty report, before 09:00" still shows faintly.', '左半分は消してある。「10月12日 当直報告、09:00まで」がうっすら透けている。', '左半边擦过了，还隐约透出“10月12日值班报告，09:00前”。']],
  '대출 데스크 서랍': [
    ['책등에 붙이는 번호 딱지와 고무줄, 눈금이 지워진 자. 칸칸이 나뉘어 들어 있다.', 'Spine labels, rubber bands, a ruler with its marks worn off. Everything has its own compartment.', '背に貼る番号ラベル、輪ゴム、目盛りの消えた定規。きちんと仕切って入れてある。', '书脊号码标签、橡皮筋、刻度磨没的尺子，一格一格分开放着。'],
    ['돌려받은 책에서 나온 것을 모은 봉투가 있다. 버스표, 은행잎, 급식 메뉴표.', 'An envelope of things found in returned books. A bus ticket, a ginkgo leaf, a lunch menu.', '返ってきた本に挟まっていた物を集めた封筒がある。バスの切符、いちょうの葉、給食の献立表。', '有个信封，装着还回来的书里夹的东西：公交车票、银杏叶、午餐菜单。'],
    ['연체 안내 쪽지가 한 묶음 남았다. 이름 칸은 모두 비어 있다.', 'A stack of overdue slips is left. Every name line is blank.', '延滞のお知らせが一束残っている。名前の欄はどれも空だ。', '还剩一叠逾期通知。姓名栏全空着。']],

  // ── 본관 3층
  '진학 자료 책장 살펴보기': [
    ['모집 요강이 지역별로 꽂혀 있다. 서울 칸이 가장 헐겁다.', 'Admission guides, shelved by region. The Seoul section has the most gaps.', '募集要項が地域別に並んでいる。ソウルの段がいちばんすかすかだ。', '招生简章按地区排着，首尔那一格最松。'],
    ['지난 학년도 자료 묶음에 「참고만」이라고 쓴 쪽지가 붙어 있다. 그래도 가장 많이 넘겨 본 것이다.', 'A note on last year\'s bundle says "For reference only." It is still the most thumbed of all.', '前年度の資料の束に「参考まで」とメモが付いている。それでもいちばん読まれている。', '上一学年的资料上贴着“仅供参考”，却是被翻得最多的一捆。']],
  '자율학습실 서가 살펴보기': [
    ['교과서, 기출문제, 영어 사전. 책등마다 「자율학습실」 도장이 찍혀 있다.', 'Textbooks, past exams, English dictionaries. Every spine is stamped "Study Hall."', '教科書、過去問、英語の辞書。どの背にも「自習室」の印が押してある。', '课本、历年试题、英语词典。每本书脊上都盖着“自习室”的章。'],
    ['영어 사전 옆면에 손때가 계단처럼 층져 있다. S 자리가 가장 까맣다.', 'Thumb marks step down the edge of an English dictionary. The letter S is the darkest.', '英語の辞書の小口に、手あかが階段のように付いている。Sの所がいちばん黒い。', '英语词典的切口上，手印像台阶一样一级级排着。字母S那一格最黑。'],
    ['맨 위 칸은 졸업생이 두고 간 참고서다. 겉장 안쪽에 이름 대신 「잘 썼음」이라고 적혀 있다.', 'The top shelf holds workbooks left by graduates. Inside one cover, in place of a name, it says "Put to good use."', '一番上の段は卒業生が置いていった参考書だ。表紙の裏に、名前の代わりに「よく使いました」とある。', '最上层是毕业生留下的参考书。封面内页没写名字，只写着“用得很好”。']],
  '교사 데스크 서랍 열기': [
    ['마른 보드마카 세 자루와 두통약. 감독 교사들이 돌아가며 쓰는 서랍이다.', 'Three dried-out markers and some headache pills. The teachers on duty share this drawer.', 'かすれたマーカーが三本と頭痛薬。監督の先生たちが交代で使う引き出しだ。', '三支写干的白板笔和头痛药。值班老师们轮流用这个抽屉。'],
    ['거둬 둔 만화책 두 권에 반과 번호가 붙어 있다. 「시험 끝나면 돌려줌」.', 'Two confiscated comics, each tagged with a class and number. "To be returned after exams."', '取り上げた漫画が二冊、組と番号の札が付いている。「試験が終わったら返す」。', '没收的两本漫画贴着班级和学号：“考完试再还”。']],
  '학생회 회의록 철': [
    ['9월 회의는 축제 이야기뿐이다. 「솜사탕 기계 빌리기 — 담당 미정」.', 'The September meetings are all about the festival. "Borrow cotton candy machine — not assigned yet."', '9月の会議は文化祭の話ばかりだ。「綿あめ機を借りる — 担当未定」。', '九月的会议全在谈瑞林节。“借棉花糖机——负责人未定。”'],
    ['결석한 사람은 괄호 안에 이름을 적었다. 같은 이름이 네 번 나온다.', 'Absent members are listed in brackets. The same name comes up four times.', '欠席者の名前は括弧に入れてある。同じ名前が四回出てくる。', '缺席的人写在括号里，同一个名字出现了四次。'],
    ['10월 10일 회의는 제목만 적혀 있다. 월요일에 마저 적을 생각이었던 모양이다.', 'The October 10 meeting has only a heading. Someone must have meant to finish it on Monday.', '10月10日の会議は題だけ書いてある。月曜に続きを書くつもりだったようだ。', '10月10日的会议只写了标题，大概是想等周一再补完。']],

  // ── 본관 4층
  '마스터 테이프 보관장 뒤지기': [
    ['테이프마다 녹음 방지 탭을 떼어 놓았다. 덮어쓰지 말라는 뜻이다.', 'The record tab is snapped off every tape, so nothing can be recorded over.', 'どのテープもツメが折ってある。上書きさせないためだ。', '每盘带子的防录片都掰掉了，免得被人覆盖。'],
    ['상자 등에 색 점을 붙여 나누었다. 파랑은 행사, 노랑은 하교 방송이다.', 'Coloured dots on the spines sort the boxes. Blue for events, yellow for the dismissal broadcast.', '箱の背に色の丸シールが貼ってある。青は行事、黄は下校放送だ。', '盒脊上贴着彩色圆点来分类：蓝色是活动，黄色是放学广播。'],
    ['반출표에 볼펜이 끈으로 매달려 있다. 잉크가 끊겨 눌러쓴 자국만 있는 줄도 있다.', 'A pen hangs from the sign-out sheet by a string. In places it ran dry and left only dents.', '持ち出し表にボールペンがひもで下げてある。インクが切れて、筆圧の跡だけの行もある。', '借出表上用绳子拴着圆珠笔。有几行没出墨，只剩压痕。']],
  '영상 편집석 서랍 열기': [
    ['청소용 테이프와 이어폰 한 짝, 뚜껑 없는 형광펜이 들어 있다.', 'A head-cleaning tape, half a pair of earphones, a highlighter with no cap.', 'ヘッドクリーニングテープと片方だけのイヤホン、ふたのない蛍光ペンが入っている。', '里面有清洗带、一只耳机，还有没盖的荧光笔。'],
    ['자막에 넣을 이름을 적은 종이가 있다. 틀린 글자를 빨간 펜으로 두 번 고쳤다.', 'A list of names for the captions. One misspelling has been corrected twice in red.', '字幕に入れる名前を書いた紙がある。誤字を赤ペンで二度直してある。', '有张写着字幕人名的纸，错字用红笔改了两回。']],
  '스튜디오 소품장 열기': [
    ['탁상시계에 종이로 오린 바늘을 붙여 놓았다. 화면 속 시각이 바뀌지 않게 하려는 것이다.', 'The desk clock has paper hands glued on. That way the time never changes on screen.', '置き時計の針は紙を貼ったものだ。画面の中で時刻が変わらないようにしてある。', '台钟的指针是纸贴的，这样画面里的时间就不会变。'],
    ['넥타이 세 개가 매듭진 채 걸려 있다. 목에 걸고 조이기만 하면 된다.', 'Three neckties hang already knotted. Just slip one on and tighten it.', 'ネクタイが三本、結んだまま掛けてある。首に通して締めるだけでいい。', '三条领带打好了结挂着，套上脖子拉紧就行。'],
    ['분장용 기름종이와 실핀, 반쯤 쓴 먼지 제거 테이프가 한 바구니에 담겨 있다.', 'Blotting paper, hairpins and a half-used lint roller share one basket.', 'あぶらとり紙とヘアピン、使いかけの粘着ローラーが一つのかごに入っている。', '吸油纸、发卡和用了一半的粘毛滚筒装在一个篮子里。']],
  '장비실 선반 뒤지기': [
    ['건전지 통이 둘이다. 「새것」과 「조금 남음」으로 나누어 놓았다.', 'There are two battery tins, marked "New" and "Some left."', '電池の缶が二つある。「新品」と「少し残り」に分けてある。', '电池盒有两个，分别写着“新的”和“还剩一点”。'],
    ['변환 잭이 사탕 통에 담겨 있다. 뚜껑에 「쓰고 제자리」라고 적혀 있다.', 'Adapter plugs are kept in a candy tin. The lid says "Put it back when you are done."', '変換プラグが飴の缶に入っている。ふたに「使ったら元の場所へ」とある。', '转接头装在糖果罐里，盖子上写着“用完放回原处”。'],
    ['사용 설명서가 비닐 봉투째 고무줄에 묶여 있다. 정작 여기 있는 기계와 맞는 것은 몇 권 안 된다.', 'Manuals still in their plastic sleeves, held by a rubber band. Few match the machines that are here.', '説明書がビニール袋ごと輪ゴムで束ねてある。今ある機械のものは数冊しかない。', '说明书连着塑料袋用橡皮筋捆着，和现有机器对得上的没几本。']],
  '창고 상자 뒤지기': [
    ['헌 교과서와 쓰다 남은 공책이 뒤섞여 있다. 나프탈렌 하나가 바닥에서 굴러 나온다.', 'Old textbooks and half-used notebooks, all mixed together. A mothball rolls out from the bottom.', '古い教科書と使いかけのノートがごちゃ混ぜだ。底からナフタリンが一つ転がり出る。', '旧课本和用剩的本子混在一起。一颗樟脑丸从底下滚了出来。'],
    ['「체육대회 머리띠」라고 적힌 상자에 색 끈만 엉켜 있다.', 'The box says "Sports day headbands". There is only a tangle of coloured string.', '「体育祭 はちまき」と書いた箱に、色ひもだけが絡まっている。', '写着“运动会头带”的箱子里，只有缠成一团的彩绳。'],
    ['맨 밑 상자는 바닥이 눅눅하다. 위에 쌓인 무게에 귀퉁이가 터졌다.', 'The bottom box is damp underneath. Its corners have split under the weight.', '一番下の箱は底が湿っている。重みで角が裂けている。', '最底下的箱子底部发潮，压得边角都裂开了。']],
  '교사용 PC 켜 보기': [
    ['단추를 눌러도 화면은 어둡다. 모니터에 붙은 쪽지대로 전원선이 뽑혀 있다.', 'I press the button and the screen stays dark. The power cord has been pulled, just as the note on the monitor says.', 'ボタンを押しても画面は暗い。モニターに貼ったメモのとおり、電源コードが抜いてある。', '按了开关，屏幕还是黑的。电源线照着显示器上便条说的拔掉了。'],
    ['모니터 옆에 「실습 ③」이라고 쓴 시디가 놓여 있다. 지문이 겹겹이 찍혔다.', 'A disc marked "Practice 3" lies beside the monitor, covered in overlapping fingerprints.', 'モニターの横に「実習③」と書いたCDが置いてある。指紋が幾重にも付いている。', '显示器旁放着写有“实习③”的光盘，上面叠着一层层指纹。']],
  '시청각실 VHS 장': [
    ['과학 다큐멘터리와 흑백 영화 몇 편. 케이스마다 상영 시간과 관련 단원을 적어 두었다.', 'Science documentaries and a few black-and-white films. Each case lists the running time and the lesson it goes with.', '科学ドキュメンタリーと白黒映画が何本か。ケースごとに上映時間と合う単元が書いてある。', '科学纪录片和几部黑白电影。盒子上写着片长和对应的单元。'],
    ['깨진 케이스는 투명 테이프로 붙여 놓았다. 그 테이프도 끝이 말려 올라왔다.', 'The cracked cases are mended with clear tape. The tape itself is curling at the ends.', '割れたケースは透明テープで留めてある。そのテープも端がめくれている。', '裂开的盒子用透明胶带粘着，胶带的边也卷起来了。'],
    ['「수업 후 바로 반납」. 그 밑에 다른 글씨로 「네」라고 적혀 있다.', '"Return straight after class." Below it, in another hand, someone has written "Yes."', '「授業後すぐ返却」。その下に別の字で「はい」と書いてある。', '“下课后立即归还”。下面有人用另一种字迹写了“好的”。']],
  '「2008 학사 기록」 상자': [
    ['9월까지는 서류가 두껍다. 10월 칸막이 뒤에는 종이가 몇 장 없다.', 'The files are thick up to September. Behind the October divider there are only a few sheets.', '9月までは書類が厚い。10月の仕切りの後ろには紙が数枚しかない。', '到九月为止文件都很厚，十月隔板后面只有薄薄几张。'],
    ['출석부 사본이 반별로 묶여 있다. 3학년 2반 묶음만 고무줄이 새것이다.', 'Copies of the attendance books, bundled by class. Only the 3-2 bundle has a new rubber band.', '出席簿の写しがクラスごとに束ねてある。3年2組の束だけ輪ゴムが新しい。', '出勤簿复印件按班级捆好，只有3年2班那捆的橡皮筋是新的。'],
    ['시간표와 수업 일수 계산표다. 연필로 센 날짜가 여백에 바를 정(正) 자로 남아 있다.', 'Timetables and a tally of school days. The count is kept in the margin in pencilled strokes of five.', '時間割と授業日数の計算表だ。鉛筆で数えた日が余白に正の字で残っている。', '课程表和上课天数统计表，空白处用铅笔画着一个个“正”字。']],
  '교사 개인 사물함': [
    ['열린 칸에 슬리퍼와 접는 우산, 반쯤 쓴 치약이 들어 있다.', 'In an unlocked one: slippers, a folding umbrella, a half-used tube of toothpaste.', '開いている扉の中にスリッパと折りたたみ傘、使いかけの歯磨き粉が入っている。', '没锁的一格里有拖鞋、折叠伞和用了一半的牙膏。'],
    ['문 안쪽에 아이가 그린 그림이 붙어 있다. 넥타이를 맨 사람이 웃고 있다.', 'A child\'s drawing is taped inside a door. A person in a necktie is smiling.', '扉の内側に子どもの描いた絵が貼ってある。ネクタイをした人が笑っている。', '柜门里贴着孩子画的画，一个系领带的人在笑。'],
    ['이름표를 뗀 칸이 하나 있다. 안에는 옷걸이 두 개만 남았다.', 'One locker has had its name tag taken off. Only two hangers are left inside.', '名札を外した扉が一つある。中にはハンガーが二本残っているだけだ。', '有一格的名牌被取下了，里面只剩两个衣架。']],
  '현상 안 된 필름 통': [
    ['통마다 반창고를 붙여 반과 이름을 적었다. 현상할 차례를 기다리던 것들이다.', 'Each canister has a strip of medical tape with a class and a name. They were waiting their turn to be developed.', 'どの筒にもばんそうこうを貼り、組と名前が書いてある。現像の順番を待っていたものだ。', '每个胶卷盒上都贴着胶布，写着班级和姓名，都在排队等冲洗。'],
    ['흔들면 안에서 감개가 달그락거린다. 밝은 데서는 열지 않는다.', 'Shake one and the spool rattles inside. It should not be opened in the light.', '振ると中でリールがかたかた鳴る。明るい所では開けない。', '摇一摇，里面的卷轴咔嗒作响。不能在亮处打开。']],

  // ── 별관 1층
  '미술실 이젤 뒤 살펴보기': [
    ['부러진 목탄 조각과 접은 신문지. 벽 아래쪽에 붓을 턴 물감 점이 흩어져 있다.', 'Broken charcoal and folded newspaper. The lower wall is spotted where brushes were flicked clean.', '折れた木炭と畳んだ新聞紙。壁の下の方に、筆を振った絵の具の点が散っている。', '断掉的炭条和叠起的报纸。墙脚散着甩画笔留下的颜料点。'],
    ['떡지우개 하나가 이젤 다리 옆에 떨어져 있다. 먼지가 묻어 까맣게 뭉쳤다.', 'A kneaded eraser has dropped by the easel leg. It has gone black with dust.', '練り消しが一つイーゼルの脚元に落ちている。ほこりを吸って黒く固まっている。', '一块可塑橡皮掉在画架脚边，沾满灰尘，黑成一团。'],
    ['그림을 벽 쪽으로 돌려 놓은 화판이 있다. 뒷면에 「보지 마」라고 적혀 있다.', 'A drawing board has been turned to face the wall. "Don\'t look" is written on the back.', '絵を壁側に向けた画板がある。裏に「見るな」と書いてある。', '有块画板把画朝着墙放，背面写着“别看”。']],
  '공구함': [
    ['드라이버가 크기대로 꽂혀 있다. 십자 하나만 끝이 뭉개졌다.', 'Screwdrivers, slotted in by size. One Phillips has a chewed tip.', 'ドライバーが大きさ順に挿してある。プラスが一本だけ先がつぶれている。', '螺丝刀按大小插着，只有一把十字的刀头磨秃了。'],
    ['줄자와 목공 연필, 이가 빠진 톱날. 뚜껑 안쪽에 「마지막 조가 닦아 넣기」라고 적혀 있다.', 'A tape measure, a carpenter\'s pencil, a saw blade missing teeth. Inside the lid: "Last group wipes and puts away."', '巻き尺と大工用鉛筆、歯の欠けたのこ刃。ふたの裏に「最後の班が拭いてしまう」とある。', '卷尺、木工铅笔、缺齿的锯条。盖子内侧写着“最后一组擦净收好”。']],
  '가정실 찬장 열기': [
    ['접시가 조별로 포개져 있다. 이 빠진 것은 맨 밑에 두었다.', 'Plates are stacked by group. The chipped ones have been put at the bottom.', '皿が班ごとに重ねてある。縁の欠けたものは一番下だ。', '盘子按小组叠着，有缺口的压在最下面。'],
    ['밀가루 봉지를 빨래집게로 집어 놓았다. 「월요일 실습」이라는 쪽지가 그대로 붙어 있다.', 'A bag of flour is clipped shut with a clothes peg. The note on it still says "For Monday\'s class."', '小麦粉の袋が洗濯ばさみで留めてある。「月曜の実習用」のメモがそのまま付いている。', '面粉袋用晾衣夹夹着，上面还贴着“周一实习用”的条子。'],
    ['양념 통마다 이름을 적었는데 소금과 설탕만 크게 다시 썼다.', 'Every seasoning jar is labelled. Only the salt and the sugar have been rewritten in large letters.', '調味料の容器ごとに名前がある。塩と砂糖だけ大きく書き直してある。', '调料罐都写了名字，只有盐和糖又用大字重写了一遍。']],

  // ── 별관 2층
  '과학실 약품장': [
    ['황산구리 병 둘레에 파란 가루가 조금 떨어져 있다. 뚜껑은 꼭 닫혀 있다.', 'A little blue powder has spilled around the copper sulfate. The lid is on tight.', '硫酸銅の瓶のまわりに青い粉が少しこぼれている。ふたは固く閉まっている。', '硫酸铜瓶周围洒了一点蓝色粉末，盖子拧得很紧。'],
    ['거름종이와 리트머스 종이가 맨 앞에 있다. 수업마다 가장 먼저 꺼내는 것들이다.', 'Filter paper and litmus strips are at the front. They are the first things out in every lesson.', 'ろ紙とリトマス紙が一番手前にある。授業のたびに最初に出すものだ。', '滤纸和石蕊试纸放在最前面，每节课最先拿的就是它们。'],
    ['유리문에 보드마카로 「손 씻기」라고 적어 두었다. 「손」 자는 소매에 쓸려 반쯤 지워졌다.', '"Wash your hands" is written on the glass in whiteboard marker. Passing sleeves have rubbed away half the first word.', 'ガラス戸にホワイトボードマーカーで「手を洗う」と書いてある。「手」の字は袖でこすれて半分消えている。', '玻璃柜门上用白板笔写着“洗手”，“洗”字被袖子蹭掉了一半。']],
  '잠긴 약품장': [
    ['손잡이가 돌아가지 않는다. 유리 너머로 갈색 병이 줄지어 서 있다.', 'The handle will not turn. Brown bottles stand in rows behind the glass.', '取っ手が回らない。ガラスの向こうに茶色の瓶が並んでいる。', '把手拧不动。玻璃后面排着一列列棕色药瓶。'],
    ['문에 「두 사람이 함께 열 것」이라고 적혀 있다. 밑에 서명 칸도 둘이다.', 'A sign on the door says "Two people must be present to open." There are two signature lines below.', '扉に「必ず二人で開けること」とある。下の署名欄も二つだ。', '门上写着“须两人同时在场方可开启”，下面的签名栏也是两个。'],
    ['안쪽 선반에 사용 대장이 펼쳐져 있다. 지우개로 문지른 줄만 종이가 희다.', 'The usage log lies open on a shelf inside. The paper is whiter along one line that has been rubbed out.', '中の棚に使用台帳が開いてある。消しゴムでこすった行だけ紙が白い。', '里面的架子上摊着使用登记簿，只有橡皮擦过的那一行纸色发白。']],
  '원어민 교사 책상': [
    ['한글을 따라 쓴 공책이 있다. 「ㄹ」만 세 줄을 다시 썼다.', 'A notebook of Hangul practice. The letter ㄹ alone fills three extra lines.', 'ハングルを書き写したノートがある。「ㄹ」だけ三行も書き直している。', '有本练习韩文字母的本子，光是“ㄹ”就重写了三行。'],
    ['학생들이 준 쪽지가 책상 깔개 밑에 모여 있다. 틀린 철자는 고치지 않고 두었다.', 'Notes from students are tucked under the desk mat. The spelling mistakes have been left alone.', '生徒たちがくれた手紙がデスクマットの下にたまっている。つづりの間違いは直さずにある。', '学生写的小纸条都压在桌垫下，拼错的地方没有改。'],
    ['탁상 달력에 집에 전화하는 날이 표시되어 있다. 옆에 시차를 계산한 시각이 적혀 있다.', 'The desk calendar marks the days to call home. The time difference is worked out beside each one.', '卓上カレンダーに家へ電話する日の印がある。横に時差を計算した時刻が書いてある。', '台历上标着给家里打电话的日子，旁边写着换算过时差的钟点。']],
  '수학 경시대회 답안지 묶음': [
    ['답안지가 반별로 집게에 물려 있다. 빨간 채점은 묶음 중간에서 멈췄다.', 'Answer sheets are clipped together by class. The red marking stops halfway through the pile.', '答案用紙がクラスごとにクリップで留めてある。赤い採点は束の途中で止まっている。', '答卷按班级夹好，红笔批改到一半就停了。'],
    ['맨 위 답안지는 식만 빼곡하고 답 자리가 비어 있다.', 'The top sheet is crammed with working. The space for the answer is empty.', '一番上の答案は式ばかりびっしりで、答えの欄が空いている。', '最上面那份写满了算式，答案栏却空着。'],
    ['틀린 답 옆에 부분 점수를 주고 작게 「아깝다」라고 적었다.', 'A wrong answer has been given part marks, with a tiny "So close" beside it.', '間違えた答えの横に部分点を付け、小さく「おしい」と書いてある。', '答错的地方给了步骤分，旁边小小地写着“可惜”。']],

  // ── 별관 3층
  '음향 앰프 서랍': [
    ['연습곡 시디에 반 이름이 적혀 있다. 한 장에는 「앞 8초 넘기기」라고 덧붙여 놓았다.', 'Practice CDs, each marked with a class. One has an added note: "Skip the first 8 seconds."', '練習曲のCDにクラス名が書いてある。一枚には「最初の8秒は飛ばす」と書き足してある。', '练习曲光盘上写着班级，其中一张还加了一句“跳过前8秒”。'],
    ['발목에 감는 테이프가 심만 남았다. 옆에 여분 건전지가 비닐째 들어 있다.', 'The roll of ankle tape is down to its core. Spare batteries lie beside it, still in plastic.', '足首に巻くテープは芯だけ残っている。横に予備の電池がビニールのまま入っている。', '缠脚踝的胶布只剩纸芯，旁边是没拆封的备用电池。']],
  '밴드부 합주 녹음 카세트': [
    ['이름표에 「합주 3 — 박자 빠름」이라고 적혀 있다. 「빠름」에 동그라미를 두 번 쳤다.', 'The label reads "Rehearsal 3 — too fast." "Too fast" is circled twice.', 'ラベルに「合奏3 — テンポ速い」とある。「速い」に丸が二重に付いている。', '标签上写着“合奏3——节奏偏快”，“偏快”两个字画了两圈。'],
    ['되감기 단추의 그림만 닳아 없어졌다. 같은 데를 몇 번이고 다시 들은 모양이다.', 'Only the symbol on the rewind button has worn away. They must have played the same part over and over.', '巻き戻しボタンの印だけすり減っている。同じ所を何度も聞き直したようだ。', '只有倒带键上的图案磨没了，看来同一段反复听了很多遍。'],
    ['빈 케이스 안쪽에 부원들이 매긴 별점이 있다. 가장 높은 것이 별 셋이다.', 'Inside the empty case the band has rated each take in stars. The best got three.', '空のケースの内側に部員が付けた星がある。いちばん高いもので星三つだ。', '空盒内侧有社员们打的星级，最高的也只有三颗星。']],
  '2008년 빈 액자 뒤': [
    ['액자를 조금 들어 뒤를 본다. 못 둘에 철사를 걸고 종이를 접어 수평을 맞췄다.', 'I tilt the frame and look behind it. A wire over two nails, with folded paper to keep it level.', '額を少し持ち上げて裏を見る。釘二本に針金を掛け、折った紙で水平を取ってある。', '把相框稍稍抬起看看背面。铁丝挂在两颗钉子上，垫了折纸来找平。'],
    ['뒤판 집게가 모두 풀려 있다. 관람객이 뽑은 사진을 바로 끼우려던 것이다.', 'The clips on the backing are all undone, ready for the photo the visitors chose.', '裏板の留め具がすべて外してある。来場者が選んだ写真をすぐ入れるつもりだったのだ。', '背板的卡扣全松开着，是准备把观众选出的照片直接装进去。'],
    ['뒷면에 연필로 「17일 오후, 두 명이 걸기」라고 적혀 있다. 그날 전시실은 열리지 않았다.', 'Pencilled on the back: "17th, afternoon. Two people to hang." The gallery did not open that day.', '裏に鉛筆で「17日午後、二人で掛ける」とある。その日、展示室は開かなかった。', '背面用铅笔写着“17日下午，两个人来挂”。那天展厅没有开放。']],
  '자판기 반환구': [
    ['덮개 가장자리가 손때로 반질반질하다. 다들 한 번씩 손가락을 넣어 본 모양이다.', 'The edge of the flap is worn shiny. Everyone must have stuck a finger in at some point.', 'ふたの縁が手あかでてかてかしている。みんな一度は指を入れてみたらしい。', '挡板边缘被摸得发亮，看来人人都伸手指试过。'],
    ['덮개를 밀었다 놓으면 딱 소리가 나며 닫힌다. 안쪽 모서리에 껌이 눌어붙어 있다.', 'Push the flap and let go, and it snaps shut. Gum is stuck in the inside corner.', 'ふたを押して離すと、ぱちんと閉まる。内側の隅にガムがこびりついている。', '推一下挡板再松手，啪地就合上了。里面的角落粘着口香糖。']],
};
const SEARCH_L = {
  '교무실 서류함 뒤지기': ['교무실 서류함 뒤지기', 'Search the staff room filing cabinet', '職員室の書類棚を探る', '翻找教务处的文件柜'],
  '행정실 장부 확인': ['행정실 장부 확인', 'Check the admin office ledger', '行政室の帳簿を確認する', '查看行政室账簿'],
  '보건실 약품장 열기': ['보건실 약품장 열기', "Open the nurse's medicine cabinet", '保健室の薬品棚を開ける', '打开医务室的药品柜'],
  '교장실 트로피 · 서적장 살펴보기': ['교장실 트로피 · 서적장 살펴보기', "Look over the principal's trophies and books", '校長室のトロフィーと書棚を見る', '查看校长室的奖杯和书柜'],
  '교장실 수납장 열기': ['교장실 수납장 열기', "Open the principal's cupboard", '校長室の収納棚を開ける', '打开校长室的储物柜'],
  '교사회의실 유리 수납장 살펴보기': ['교사회의실 유리 수납장 살펴보기', "Look in the meeting room's glass cabinet", '会議室のガラス戸棚を見る', '查看会议室的玻璃柜'],
  '회의 안건 화이트보드 읽기': ['회의 안건 화이트보드 읽기', 'Read the meeting agenda on the whiteboard', 'ホワイトボードの会議議題を読む', '查看白板上的会议议程'],
  '대출 데스크 서랍': ['대출 데스크 서랍', 'Loan desk drawer', '貸出デスクの引き出し', '借阅台抽屉'],
  '진학 자료 책장 살펴보기': ['진학 자료 책장 살펴보기', 'Look over the college guide shelves', '進学資料の本棚を見る', '查看升学资料书架'],
  '자율학습실 서가 살펴보기': ['자율학습실 서가 살펴보기', 'Look over the study hall shelves', '自習室の書架を見る', '查看自习室的书架'],
  '교사 데스크 서랍 열기': ['교사 데스크 서랍 열기', "Open the teacher's desk drawer", '監督机の引き出しを開ける', '拉开监督桌的抽屉'],
  '학생회 회의록 철': ['학생회 회의록 철', 'Student council minutes', '生徒会議事録の綴り', '学生会会议记录'],
  '마스터 테이프 보관장 뒤지기': ['마스터 테이프 보관장 뒤지기', 'Search the master tape cabinet', 'マスターテープの保管棚を探る', '翻找母带保管柜'],
  '영상 편집석 서랍 열기': ['영상 편집석 서랍 열기', 'Open the video-editing desk drawer', '映像編集席の引き出しを開ける', '打开视频剪辑台的抽屉'],
  '스튜디오 소품장 열기': ['스튜디오 소품장 열기', 'Open the studio prop cabinet', 'スタジオの小道具棚を開ける', '打开演播室的道具柜'],
  '장비실 선반 뒤지기': ['장비실 선반 뒤지기', 'Search the equipment room shelves', '機材室の棚を探る', '翻找器材室的架子'],
  '창고 상자 뒤지기': ['창고 상자 뒤지기', 'Search the storage boxes', '倉庫の箱を探る', '翻找仓库的箱子'],
  '교사용 PC 켜 보기': ['교사용 PC 켜 보기', "Try the teacher's computer", '教師用パソコンをつけてみる', '试着打开教师电脑'],
  '시청각실 VHS 장': ['시청각실 VHS 장', 'AV room VHS cabinet', '視聴覚室のVHS棚', '视听教室的录像带柜'],
  '「2008 학사 기록」 상자': ['「2008 학사 기록」 상자', '"2008 Academic Records" box', '「2008 学事記録」の箱', '“2008 教务记录”箱'],
  '교사 개인 사물함': ['교사 개인 사물함', "Teachers' personal lockers", '教師の個人ロッカー', '教师个人储物柜'],
  '현상 안 된 필름 통': ['현상 안 된 필름 통', 'Undeveloped film canisters', '現像していないフィルムの筒', '未冲洗的胶卷盒'],
  '미술실 이젤 뒤 살펴보기': ['미술실 이젤 뒤 살펴보기', 'Look behind the art room easel', '美術室のイーゼルの裏を見る', '查看美术教室的画架后面'],
  '공구함': ['공구함', 'Toolbox', '工具箱', '工具箱'],
  '가정실 찬장 열기': ['가정실 찬장 열기', 'Open the home-ec room cupboard', '家庭科室の食器棚を開ける', '打开家政教室的橱柜'],
  '과학실 약품장': ['과학실 약품장', 'Science lab chemical cabinet', '理科室の薬品棚', '科学教室的药品柜'],
  '잠긴 약품장': ['잠긴 약품장', 'Locked chemical cabinet', '鍵のかかった薬品棚', '上锁的药品柜'],
  '원어민 교사 책상': ['원어민 교사 책상', "Native English teacher's desk", 'ネイティブ教師の机', '外教的办公桌'],
  '수학 경시대회 답안지 묶음': ['수학 경시대회 답안지 묶음', 'Bundle of math contest answer sheets', '数学コンテストの答案の束', '一沓数学竞赛答卷'],
  '음향 앰프 서랍': ['음향 앰프 서랍', 'Drawer under the sound amp', '音響アンプの引き出し', '音响功放下的抽屉'],
  '밴드부 합주 녹음 카세트': ['밴드부 합주 녹음 카세트', 'Band rehearsal cassette', 'バンド部の合奏録音カセット', '乐队社合奏录音带'],
  '2008년 빈 액자 뒤': ['전시실 벽 액자 뒤 살펴보기', 'Look behind the frame on the gallery wall', '展示室の壁の額の裏を見る', '查看展厅墙上的相框后面'],
  '자판기 반환구': ['자판기 반환구', 'Vending machine coin return', '自販機の返却口', '自动售货机退币口'],
};
export default { ROOMS: {}, SEARCH, SEARCH_L };
