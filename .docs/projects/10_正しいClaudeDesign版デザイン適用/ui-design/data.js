// src/data.js  ─ sample data for 鎌倉観光(2026) 1日目, 2026-05-17 (Sun)
// Per memo/concept.promt.md, kinds (種類) are OPTIONAL and may be MULTIPLE.
// Most activities have no kind at all; some have one; a few have two or three.

window.PROJECTS = [
  { id:'p-life',     title:'生活',                 color:'life',   icon:'home',
    body:'日々の生活全般。睡眠・食事・洗濯などの基本ルーティーンを記録する。' },
  { id:'p-kamakura', title:'鎌倉観光(2026)',       color:'kam',    icon:'torii',
    body:'2026年5月の鎌倉旅行。商店街・大仏・宿泊先での過ごし方。' },
  { id:'p-home',     title:'家を良くする計画',     color:'home',   icon:'sparkle',
    body:'インテリア・収納・植物など、部屋の快適性をすこしずつ上げていく。' },
  { id:'p-univ',     title:'芝浦工業大学生活',     color:'univ',   icon:'cap',
    body:'授業・課題・サークルなどの大学関連活動。' },
  { id:'p-sd',       title:'ソフトウェアデザイン講義', color:'sd', icon:'cap',
    parentId:'p-univ',
    body:'2026年春学期の選択科目。週1で課題提出あり。' },
];

// 種類 (kinds). 設計：必須ではなく、0個〜複数つけられる。
window.KINDS = {
  breakfast: { label:'朝食',       color:'breakfast' },
  lunch:     { label:'昼食',       color:'lunch' },
  dinner:    { label:'夕食',       color:'dinner' },
  eatout:    { label:'外食',       color:'eatout' },
  cook:      { label:'自炊',       color:'cook' },
  routine:   { label:'ルーティーン', color:'routine' },
  transit:   { label:'移動',       color:'transit' },
  shopping:  { label:'買い物',     color:'shopping' },
  sightsee:  { label:'観光',       color:'sightsee' },
  study:     { label:'課題',       color:'study' },
  bath:      { label:'入浴',       color:'bath' },
  walk:      { label:'散歩',       color:'walk' },
  rest:      { label:'休憩',       color:'rest' },
  lodging:   { label:'滞在',       color:'lodging' },
  pay:       { label:'支払い',     color:'pay' },
};

const min = (h, m=0) => h * 60 + m;

window.DAILY = {
  id:'d-2026-05-17', date:'2026-05-17', weekday:'日',
  wakeAt: min(6, 50), sleepAt: min(25, 0),
  prevSleepAt: min(23, 30),         // 前日就寝時刻
  prevSleepProjectId: 'p-life',     // 睡眠のプロジェクト（あれば）
  body: '鎌倉旅行1日目。長年行きたかった商店街と大仏を一気に。夜に課題提出が滑り込みで入ってきたけど、温泉で挽回。',
};

// kindIds[] : empty for most, single/multiple for some
window.ACTIVITIES = [
  // 起床イベント
  { id:'a-wake', title:'起床', start:min(6,50), end:min(6,50),
    importance:'low', projectIds:[], kindIds:[], isEvent:'wake' },

  { id:'a-morning', title:'朝のルーティーン(洗濯あり)',
    start:min(6,50), end:min(9,0),
    importance:'med', projectIds:[], kindIds:['routine'],
    children:[
      { id:'a-wash-start', title:'洗濯物回しはじめ',
        start:min(7,55), end:min(8,0), importance:'low',
        projectIds:['p-life'], kindIds:[] },
      { id:'a-breakfast',  title:'朝食',
        start:min(8,0), end:min(8,25), importance:'med',
        projectIds:['p-life'], kindIds:['breakfast','cook'] },
      { id:'a-teeth',      title:'歯磨き',
        start:min(8,25), end:min(8,30), importance:'low',
        projectIds:['p-life'], kindIds:[] },
      { id:'a-wash-dry',   title:'洗濯物干し',
        start:min(8,30), end:min(8,40), importance:'low',
        projectIds:['p-life'], kindIds:[] },
    ] },

  { id:'a-move-1', title:'移動（鎌倉へ）',
    start:min(9,0), end:min(10,0),
    importance:'med', projectIds:['p-kamakura'], kindIds:[],
    children:[
      { id:'a-move-1-1', title:'家→最寄り駅',
        start:min(9,0), end:min(9,15), importance:'low',
        projectIds:['p-kamakura'], kindIds:[] },
      { id:'a-move-1-2', title:'最寄り駅→鎌倉駅',
        start:min(9,15), end:min(10,0), importance:'med',
        projectIds:['p-kamakura'], kindIds:['transit','pay'],
        payments:[
          { label:'交通費', amount:1200 },
          { label:'飲み物代', amount:130 },
        ] },
    ] },

  { id:'a-shotengai', title:'駅前商店街観光',
    start:min(10,0), end:min(13,0),
    importance:'high', projectIds:['p-kamakura'], kindIds:[],
    note:'桜散ったあとの瑞々しさ。観光客は思ったより少なかった。',
    children:[
      { id:'a-bonsai', title:'ミニ盆栽購入',
        start:min(11,0), end:min(11,30),
        importance:'med', projectIds:['p-kamakura','p-home'],
        kindIds:['pay'],
        payments:[{ label:'インテリア', amount:3500 }] },
      { id:'a-lunch', title:'○○レストランで昼食',
        start:min(12,0), end:min(13,0),
        importance:'med', projectIds:['p-kamakura'],
        kindIds:['lunch','eatout','pay'],
        payments:[{ label:'食費', amount:1500 }] },
    ] },

  { id:'a-move-2', title:'移動（商店街→大仏）',
    start:min(13,0), end:min(13,30),
    importance:'low', projectIds:['p-kamakura'], kindIds:['transit'],
    children:[
      { id:'a-move-2-1', title:'商店街→大仏',
        start:min(13,0), end:min(13,30),
        importance:'low', projectIds:['p-kamakura'], kindIds:['transit'] },
    ] },

  { id:'a-daibutsu', title:'大仏観光',
    start:min(13,30), end:min(14,30),
    importance:'high', projectIds:['p-kamakura'], kindIds:['pay'],
    payments:[{ label:'娯楽', amount:600 }],
    note:'スケール感は写真の3倍。' },

  { id:'a-hotel-1', title:'ホテル',
    start:min(17,0), end:min(20,0),
    importance:'med', projectIds:['p-kamakura'], kindIds:[],
    children:[
      { id:'a-hotel-arrive', title:'荷ほどき・ホテル内散策',
        start:min(17,0), end:min(18,0), importance:'low',
        projectIds:['p-kamakura'], kindIds:[] },
      { id:'a-dinner', title:'夕食',
        start:min(18,0), end:min(19,30), importance:'med',
        projectIds:['p-kamakura'], kindIds:[] },
      { id:'a-after-dinner', title:'食後の休憩',
        start:min(19,30), end:min(20,0), importance:'low',
        projectIds:['p-kamakura'], kindIds:[] },
    ] },

  { id:'a-walk', title:'ホテル周辺散策',
    start:min(20,0), end:min(21,0),
    importance:'med', projectIds:['p-kamakura'], kindIds:[] },

  { id:'a-hotel-2', title:'ホテル',
    start:min(21,0), end:min(24,30),
    importance:'med', projectIds:['p-kamakura'], kindIds:[],
    children:[
      { id:'a-study', title:'急遽課題提出',
        start:min(21,0), end:min(22,0),
        importance:'high', projectIds:['p-sd'], kindIds:[],
        note:'危なかった。提出ボタンを押した瞬間に温泉行く決意' },
      { id:'a-onsen', title:'温泉',
        start:min(22,0), end:min(23,30),
        importance:'high', projectIds:['p-kamakura'], kindIds:[] },
      { id:'a-milk', title:'温泉後のミルク',
        start:min(23,30), end:min(23,40),
        importance:'low', projectIds:['p-kamakura'],
        kindIds:['pay'],
        payments:[{ label:'飲み物代', amount:200 }] },
    ] },

  { id:'a-sleep', title:'就寝', start:min(25,0), end:min(25,0),
    importance:'low', projectIds:[], kindIds:[], isEvent:'sleep' },
];

window.WEEK = [
  { date:'2026-05-17', weekday:'日', d:17, today:true,  entries:5 },
  { date:'2026-05-18', weekday:'月', d:18, entries:9 },
  { date:'2026-05-19', weekday:'火', d:19, entries:0 },
  { date:'2026-05-20', weekday:'水', d:20, entries:2 },
  { date:'2026-05-21', weekday:'木', d:21, entries:0 },
  { date:'2026-05-22', weekday:'金', d:22, entries:1 },
  { date:'2026-05-23', weekday:'土', d:23, entries:4 },
];

// ── 2日目: 2026-05-18 (月) 鎌倉旅行2日目 ──────────────────
const DAILY_D2 = {
  id:'d-2026-05-18', date:'2026-05-18', weekday:'月',
  wakeAt: min(7,30), sleepAt: min(23,30),
  prevSleepAt: min(25,0),          // 前日就寝 = 1:00 AM
  prevSleepProjectId: 'p-kamakura',
  body: '鎌倉旅行2日目。北鎌倉の円覚寺と明月院をじっくり巡った。帰りのお土産選びで想定外の時間を使いすぎ、帰宅後は疲れつつも旅行記録を書き始めた。',
};

const ACTIVITIES_D2 = [
  // ── 起床 ──────────────────────────────────────────────
  { id:'a2-wake', title:'起床', start:min(7,30), end:min(7,30),
    importance:'low', projectIds:[], kindIds:[], isEvent:'wake' },

  // ── ホテル（朝）: 7:30～9:00 ─────────────────────────
  { id:'a2-hotel-morning', title:'ホテル（朝・チェックアウト）',
    start:min(7,30), end:min(9,0),
    importance:'med', projectIds:['p-kamakura'], kindIds:['lodging'],
    children:[
      { id:'a2-breakfast', title:'ホテルの朝食',
        start:min(7,30), end:min(8,20),
        importance:'med', projectIds:['p-kamakura'],
        kindIds:['breakfast'] },
      { id:'a2-checkout-prep', title:'チェックアウト準備・荷まとめ',
        start:min(8,20), end:min(8,50),
        importance:'low', projectIds:['p-kamakura'], kindIds:[] },
      { id:'a2-checkout', title:'チェックアウト',
        start:min(8,50), end:min(9,0),
        importance:'low', projectIds:['p-kamakura'],
        kindIds:['pay','lodging'],
        payments:[{ label:'宿泊費', amount:9800 }] },
    ] },

  // ── 移動（ホテル→北鎌倉駅）: 9:00～9:15 ─────────────
  { id:'a2-move-kitakamakura', title:'移動（ホテル→北鎌倉駅）',
    start:min(9,0), end:min(9,15),
    importance:'low', projectIds:['p-kamakura'], kindIds:['transit'] },

  // ── 北鎌倉エリア散策: 9:15～11:45 ───────────────────
  // ★ 時間境界を複数またぐ: 10:00, 11:00 を越える子アクティビティあり
  { id:'a2-kitakamakura', title:'北鎌倉エリア散策',
    start:min(9,15), end:min(11,45),
    importance:'high', projectIds:['p-kamakura'], kindIds:['sightsee','walk'],
    note:'梅雨前の爽やかな晴れ。観光客が少なくじっくり回れた。苔の緑が深かった。',
    children:[
      // 9:15～10:45: 10:00 をまたぐ
      { id:'a2-engakuji', title:'円覚寺参拝',
        start:min(9,15), end:min(10,45),
        importance:'high', projectIds:['p-kamakura'],
        kindIds:['sightsee','pay'],
        payments:[{ label:'拝観料', amount:500 }],
        note:'境内が広くて見ごたえ十分。山門の彫刻が圧巻だった。' },
      // 10:45～11:30: 11:00 をまたぐ
      { id:'a2-meigetu', title:'明月院（紫陽花寺）',
        start:min(10,45), end:min(11,30),
        importance:'high', projectIds:['p-kamakura'],
        kindIds:['sightsee','walk','pay'],
        payments:[{ label:'拝観料', amount:500 }],
        note:'まだ紫陽花の季節には少し早かったが、丸窓越しの庭が美しかった。' },
      { id:'a2-rest-1', title:'カフェで小休憩',
        start:min(11,30), end:min(11,45),
        importance:'low', projectIds:['p-kamakura'],
        kindIds:['rest'] },
    ] },

  // ── 昼食: 12:20～13:20 (13:00 をまたぐ) ─────────────
  { id:'a2-lunch', title:'古民家カフェでランチ',
    start:min(12,20), end:min(13,20),
    importance:'med', projectIds:['p-kamakura'],
    kindIds:['lunch','eatout','pay'],
    payments:[{ label:'食費', amount:1650 }] },

  // ── お土産購入: 13:20～13:50 ─────────────────────────
  { id:'a2-omiyage', title:'お土産購入',
    start:min(13,20), end:min(13,50),
    importance:'med', projectIds:['p-kamakura'],
    kindIds:['shopping','pay'],
    payments:[{ label:'土産代', amount:3200 }] },

  // ── 帰宅移動: 13:50～15:10 (14:00・15:00 をまたぐ) ──
  // ★ ユーザー指定の時間帯
  { id:'a2-move-home', title:'帰宅移動',
    start:min(13,50), end:min(15,10),
    importance:'med', projectIds:['p-kamakura'], kindIds:['transit'],
    children:[
      // 13:50～14:40: 14:00 をまたぐ
      { id:'a2-move-home-1', title:'鎌倉駅→乗換駅（横浜）',
        start:min(13,50), end:min(14,40),
        importance:'low', projectIds:['p-kamakura'], kindIds:['transit'] },
      // 14:40～15:10: 15:00 をまたぐ
      { id:'a2-move-home-2', title:'横浜→最寄り駅',
        start:min(14,40), end:min(15,10),
        importance:'low', projectIds:['p-kamakura'],
        kindIds:['transit','pay'],
        payments:[{ label:'交通費（帰路）', amount:1200 }] },
    ] },

  // ── 帰宅後の片づけ: 15:10～17:00 ────────────────────
  { id:'a2-home-arrival', title:'帰宅後の片づけ',
    start:min(15,10), end:min(17,0),
    importance:'low', projectIds:['p-life'], kindIds:['routine'],
    children:[
      { id:'a2-unpack', title:'荷ほどき',
        start:min(15,10), end:min(15,40),
        importance:'low', projectIds:['p-life'], kindIds:[] },
      { id:'a2-laundry', title:'洗濯物を回す・干す',
        start:min(15,40), end:min(15,55),
        importance:'low', projectIds:['p-life'], kindIds:[] },
      { id:'a2-nap', title:'帰宅後の休憩（仮眠）',
        start:min(15,55), end:min(17,0),
        importance:'low', projectIds:['p-life'], kindIds:['rest'] },
    ] },

  // ── 課題作業: 17:00～18:30 (18:00 をまたぐ) ──────────
  { id:'a2-study', title:'授業課題の作業',
    start:min(17,0), end:min(18,30),
    importance:'high', projectIds:['p-sd'], kindIds:['study'],
    note:'旅行中に溜まった課題読み込みと設計メモ。集中できた。' },

  // ── 夕食: 19:00～19:45 ───────────────────────────────
  { id:'a2-dinner', title:'夕食（自炊）',
    start:min(19,0), end:min(19,45),
    importance:'med', projectIds:['p-life'],
    kindIds:['dinner','cook'] },

  // ── 入浴: 20:00～20:40 ───────────────────────────────
  { id:'a2-bath', title:'入浴',
    start:min(20,0), end:min(20,40),
    importance:'low', projectIds:['p-life'], kindIds:['bath'] },

  // ── 鎌倉旅行の記録まとめ: 21:00～ (未完了) ───────────
  // ★ 子アクティビティは完了しない（end: null）
  { id:'a2-trip-record', title:'鎌倉旅行の記録まとめ',
    start:min(21,0), end:null,
    importance:'med', projectIds:['p-kamakura'], kindIds:[],
    note:'写真の選別と旅行メモを残しておきたい。明日中にはまとめたい。',
    children:[
      { id:'a2-photos', title:'写真の選別・整理',
        start:min(21,0), end:null,   // 未完了
        importance:'med', projectIds:['p-kamakura'], kindIds:[] },
      { id:'a2-memo', title:'旅行メモのまとめ',
        start:min(21,30), end:null,  // 未完了
        importance:'low', projectIds:['p-kamakura'], kindIds:[] },
    ] },

  // ── 就寝 ──────────────────────────────────────────────
  { id:'a2-sleep', title:'就寝', start:min(23,30), end:min(23,30),
    importance:'low', projectIds:[], kindIds:[], isEvent:'sleep' },
];

// ── 全日データの参照マップ ────────────────────────────────
window.ALL_DAYS = {
  '2026-05-17': { daily: window.DAILY, activities: window.ACTIVITIES },
  '2026-05-18': { daily: DAILY_D2,     activities: ACTIVITIES_D2 },
};
