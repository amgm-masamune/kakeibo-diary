// data.jsx — Sample data for the Kamakura day prototype

const PROJECTS = {
  kamakura: {
    id: 'kamakura',
    name: '鎌倉観光',
    year: '2026',
    color: '#E07A5F',
    softColor: '#FBE5DC',
    icon: 'K',
  },
  life: {
    id: 'life',
    name: '生活',
    color: '#4FA08A',
    softColor: '#DCEDE6',
    icon: '生',
  },
  home: {
    id: 'home',
    name: '家を良くする計画',
    color: '#8B7DBE',
    softColor: '#E5E1F0',
    icon: 'H',
  },
  lecture: {
    id: 'lecture',
    name: 'ソフトウェアデザイン講義',
    color: '#5681C2',
    softColor: '#DEE7F4',
    icon: 'S',
  },
};

const KIND_STYLES = {
  meal:    { label: '食事',     color: 'var(--kind-meal)',    soft: 'var(--kind-meal-soft)' },
  move:    { label: '移動',     color: 'var(--kind-move)',    soft: 'var(--kind-move-soft)' },
  pay:     { label: '支払い',   color: 'var(--kind-pay)',     soft: 'var(--kind-pay-soft)' },
  sight:   { label: '観光',     color: 'var(--kind-sight)',   soft: 'var(--kind-sight-soft)' },
  routine: { label: 'ルーティン', color: 'var(--kind-routine)', soft: 'var(--kind-routine-soft)' },
  task:    { label: '課題',     color: 'var(--kind-task)',    soft: 'var(--kind-task-soft)' },
  onsen:   { label: '温泉',     color: 'var(--kind-onsen)',   soft: 'var(--kind-onsen-soft)' },
  sleep:   { label: '睡眠',     color: 'var(--kind-sleep)',   soft: 'var(--kind-sleep-soft)' },
  rest:    { label: '休憩',     color: 'var(--kind-rest)',    soft: 'var(--kind-rest-soft)' },
  morning: { label: '朝食',     color: 'var(--kind-meal)',    soft: 'var(--kind-meal-soft)' },
  lunch:   { label: '昼食',     color: 'var(--kind-meal)',    soft: 'var(--kind-meal-soft)' },
  dinner:  { label: '夕食',     color: 'var(--kind-meal)',    soft: 'var(--kind-meal-soft)' },
};

// Flat list with `parent` field. Order encodes depth-first traversal.
const ACTIVITIES = [
  // Routine group
  {
    id: 'morning-routine', parent: null, depth: 0,
    title: '朝のルーティン (洗濯あり)',
    start: '06:50', end: '09:00',
    kind: 'routine', importance: 'medium',
    projects: [],
    tags: [],
    note: '今日は鎌倉に出るので少し早めに動く。',
  },
  {
    id: 'laundry', parent: 'morning-routine', depth: 1,
    title: '洗濯物回しはじめ',
    start: '07:55', end: '08:00',
    kind: 'routine', importance: 'low',
    projects: ['life'],
    tags: ['#家事'],
  },
  {
    id: 'breakfast', parent: 'morning-routine', depth: 1,
    title: '朝食',
    start: '08:00', end: '08:25',
    kind: 'morning', importance: 'medium',
    projects: ['life'],
    tags: ['#自炊'],
    payment: null,
  },
  {
    id: 'brush', parent: 'morning-routine', depth: 1,
    title: '歯磨き',
    start: '08:25', end: '08:30',
    kind: 'routine', importance: 'low',
    projects: ['life'],
    tags: [],
  },
  {
    id: 'dry', parent: 'morning-routine', depth: 1,
    title: '洗濯物干し',
    start: '08:30', end: '08:40',
    kind: 'routine', importance: 'low',
    projects: ['life'],
    tags: [],
  },

  // Kamakura header is rendered separately as a project heading
  {
    id: 'move-kamakura', parent: null, depth: 0,
    title: '移動（鎌倉へ）',
    start: '09:00', end: '10:00',
    kind: 'move', importance: 'medium',
    projects: ['kamakura'],
    tags: [],
    projectHead: 'kamakura',
  },
  {
    id: 'home-to-st', parent: 'move-kamakura', depth: 1,
    title: '家→最寄り駅',
    start: '09:00', end: '09:15',
    kind: 'move', importance: 'low',
    projects: ['kamakura'],
    tags: [],
  },
  {
    id: 'st-to-kamakura', parent: 'move-kamakura', depth: 1,
    title: '最寄り駅→鎌倉駅',
    start: '09:15', end: '10:00',
    kind: 'move', importance: 'medium',
    projects: ['kamakura'],
    tags: ['#JR', '#横須賀線'],
    payment: { items: [
      { label: '交通費', amount: 1200 },
      { label: '飲み物代', amount: 130 },
    ] },
  },

  {
    id: 'shotengai', parent: null, depth: 0,
    title: '駅前商店街観光',
    start: '10:00', end: '13:00',
    kind: 'sight', importance: 'high',
    projects: ['kamakura'],
    tags: ['#小町通り'],
  },
  {
    id: 'bonsai', parent: 'shotengai', depth: 1,
    title: 'ミニ盆栽購入',
    start: '11:00', end: '11:30',
    kind: 'pay', importance: 'high',
    projects: ['kamakura', 'home'],
    tags: ['#インテリア', '#またやりたい'],
    payment: { items: [{ label: 'インテリア', amount: 3500 }] },
    note: '玄関の左の棚に置く。日当たり良いし水やりは週1で済むらしい。',
  },
  {
    id: 'lunch', parent: 'shotengai', depth: 1,
    title: '○○レストランで昼食',
    start: '12:00', end: '13:00',
    kind: 'lunch', importance: 'medium',
    projects: ['kamakura'],
    tags: ['#外食', '#しらす丼'],
    payment: { items: [{ label: '食費', amount: 1500 }] },
  },

  {
    id: 'move-daibutsu', parent: null, depth: 0,
    title: '移動（商店街→大仏）',
    start: '13:00', end: '13:30',
    kind: 'move', importance: 'low',
    projects: ['kamakura'],
    tags: [],
  },
  {
    id: 'move-daibutsu-sub', parent: 'move-daibutsu', depth: 1,
    title: '商店街→大仏',
    start: '13:00', end: '13:30',
    kind: 'move', importance: 'low',
    projects: ['kamakura'],
    tags: ['#江ノ電'],
  },

  {
    id: 'daibutsu', parent: null, depth: 0,
    title: '大仏観光',
    start: '13:30', end: '14:30',
    kind: 'sight', importance: 'high',
    projects: ['kamakura'],
    tags: ['#長谷', '#ハイライト'],
    payment: { items: [{ label: '娯楽', amount: 600 }] },
    note: '想像より大きかった。胎内拝観もできるらしい。',
  },

  {
    id: 'hotel-1', parent: null, depth: 0,
    title: 'ホテル',
    start: '17:00', end: '20:00',
    kind: 'rest', importance: 'medium',
    projects: ['kamakura'],
    tags: [],
  },
  {
    id: 'unpack', parent: 'hotel-1', depth: 1,
    title: '荷ほどき・ホテル内散策',
    start: '17:00', end: '18:00',
    kind: 'rest', importance: 'low',
    projects: ['kamakura'],
    tags: [],
  },
  {
    id: 'dinner', parent: 'hotel-1', depth: 1,
    title: '夕食',
    start: '18:00', end: '19:30',
    kind: 'dinner', importance: 'medium',
    projects: ['kamakura'],
    tags: ['#ホテル飯'],
  },
  {
    id: 'rest-1', parent: 'hotel-1', depth: 1,
    title: '食後の休憩',
    start: '19:30', end: '20:00',
    kind: 'rest', importance: 'low',
    projects: ['kamakura'],
    tags: [],
  },

  {
    id: 'walk-around', parent: null, depth: 0,
    title: 'ホテル周辺散策',
    start: '20:00', end: '21:00',
    kind: 'sight', importance: 'medium',
    projects: ['kamakura'],
    tags: ['#夜歩き'],
  },

  {
    id: 'hotel-2', parent: null, depth: 0,
    title: 'ホテル',
    start: '21:00', end: '24:30',
    kind: 'rest', importance: 'medium',
    projects: ['kamakura'],
    tags: [],
  },
  {
    id: 'homework', parent: 'hotel-2', depth: 1,
    title: '急遽課題提出',
    start: '21:00', end: '22:00',
    kind: 'task', importance: 'high',
    projects: ['lecture'],
    tags: ['#締切ギリ'],
    note: '出発前に出しておくべきだった……',
  },
  {
    id: 'onsen', parent: 'hotel-2', depth: 1,
    title: '温泉',
    start: '22:00', end: '23:30',
    kind: 'onsen', importance: 'high',
    projects: ['kamakura'],
    tags: ['#露天', '#またやりたい'],
  },
  {
    id: 'milk', parent: 'hotel-2', depth: 1,
    title: '温泉後のミルク',
    start: '23:30', end: '23:40',
    kind: 'pay', importance: 'low',
    projects: ['kamakura'],
    tags: ['#瓶牛乳'],
    payment: { items: [{ label: '飲み物代', amount: 200 }] },
  },
];

const DAILY = {
  date: { y: 2026, m: 5, d: 1, dow: 'FRI', dowJP: '金' },
  wake: '06:50',
  sleep: '25:00', // = 翌1:00
  note: '鎌倉旅行1日目。曇りのち晴れ。歩き疲れたけど、温泉でリセット。',
  weather: { icon: 'cloud', temp: '21°' },
};

// Calendar — 2026/5 with dots indicating activity density per day
const CAL_MONTH = (() => {
  const days = [];
  // 2026-05-01 is a Friday
  const startDow = 5; // 0=Sun
  const total = 31;
  for (let i = 0; i < startDow; i++) days.push({ pad: true });
  for (let d = 1; d <= total; d++) {
    days.push({
      d, dow: (startDow + d - 1) % 7,
      today: d === 1,
      dots: dotsForDay(d),
    });
  }
  // trailing
  while (days.length % 7 !== 0) days.push({ pad: true });
  return days;
})();

function dotsForDay(d) {
  // Sprinkle activity dots — varied to feel real
  const seeds = [1, 4, 7, 8, 11, 14, 15, 18, 21, 22, 25, 28];
  if (d === 1) return ['#E07A5F', '#4FA08A', '#5681C2'];
  if (seeds.includes(d)) return ['#4FA08A', '#E0A12F'];
  if (d % 5 === 0) return ['#5681C2'];
  if (d % 3 === 0) return ['#4FA08A'];
  return [];
}

window.PROJECTS = PROJECTS;
window.KIND_STYLES = KIND_STYLES;
window.ACTIVITIES = ACTIVITIES;
window.DAILY = DAILY;
window.CAL_MONTH = CAL_MONTH;
