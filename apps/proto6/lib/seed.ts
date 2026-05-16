import type {
  Activity,
  ActivityType,
  Daily,
  Project,
  ProjectCategory,
  Tag,
} from "./types";

// Sample data is anchored to today's date 2026-05-17 (Sunday) from the requirements.
// But to make the prototype always show "today" sensibly, we anchor sample data to today's date at runtime.
// Here we just keep a fixed anchor and rely on the daily view to render whatever is in the store.
const ANCHOR_DATE = "2026-05-17"; // a Sunday — see requirements memo

function iso(date: string, hh: number, mm: number, dayOffset = 0): string {
  const d = new Date(`${date}T00:00:00+09:00`);
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hh, mm, 0, 0);
  return d.toISOString();
}

// --- Project Categories ---
export const seedCategories: ProjectCategory[] = [
  { id: "cat-travel", name: "旅行" },
  { id: "cat-univ", name: "大学生活" },
  { id: "cat-lecture", name: "講義" },
  { id: "cat-life", name: "生活" },
];

// --- Activity Types ---
export const seedActivityTypes: ActivityType[] = [
  { id: "type-life", name: "生活", parentId: null, color: "#9DBF6E" },
  { id: "type-sleep", name: "就寝", parentId: "type-life", color: "#7A8FE0", isSleep: true },
  { id: "type-breakfast", name: "朝食", parentId: "type-life", color: "#FFA76B" },
  { id: "type-lunch", name: "昼食", parentId: "type-life", color: "#F5C242" },
  { id: "type-dinner", name: "夕食", parentId: "type-life", color: "#FF7A6B" },
  { id: "type-routine", name: "ルーティーン", parentId: null, color: "#6BAF92" },
  { id: "type-move", name: "移動", parentId: null, color: "#6BB6E8" },
  { id: "type-payment", name: "支払い", parentId: null, color: "#A285D8", isPayment: true },
];

// --- Projects ---
export const seedProjects: Project[] = [
  {
    id: "proj-life",
    title: "生活",
    body: "日々の暮らしの記録",
    parentId: null,
    categoryId: "cat-life",
    tagIds: [],
    color: "#9DBF6E",
    icon: "🏠",
    isArchived: false,
  },
  {
    id: "proj-kamakura",
    title: "鎌倉観光(2026)",
    body: "5月の鎌倉観光。商店街・大仏・ホテルを巡る。",
    parentId: null,
    categoryId: "cat-travel",
    tagIds: [],
    color: "#5FC8B7",
    icon: "⛩️",
    isArchived: false,
  },
  {
    id: "proj-univ",
    title: "芝浦工業大学生活",
    body: "大学関連すべて",
    parentId: null,
    categoryId: "cat-univ",
    tagIds: [],
    color: "#7A8FE0",
    icon: "🎓",
    isArchived: false,
  },
  {
    id: "proj-lecture-sd",
    title: "ソフトウェアデザイン講義",
    body: "ソフトウェア設計論。隔週で課題提出あり。",
    parentId: "proj-univ",
    categoryId: "cat-lecture",
    tagIds: [],
    color: "#A285D8",
    icon: "📘",
    isArchived: false,
  },
  {
    id: "proj-home-plan",
    title: "家を良くする計画",
    body: "家具・インテリアなどの購入記録",
    parentId: null,
    categoryId: null,
    tagIds: [],
    color: "#FFA76B",
    icon: "🪴",
    isArchived: false,
  },
];

// --- Tags ---
export const seedTags: Tag[] = [
  {
    id: "tag-self-cook",
    name: "自炊",
    color: "#9DBF6E",
    presetProjectIds: [],
    presetChildTemplates: [],
  },
  {
    id: "tag-eat-out",
    name: "外食",
    color: "#FFA76B",
    presetProjectIds: [],
    presetChildTemplates: [],
  },
  {
    id: "tag-morning",
    name: "朝のルーティーン",
    color: "#5FC8B7",
    presetTypeId: "type-routine",
    presetProjectIds: ["proj-life"],
    presetChildTemplates: [
      { title: "洗濯物回しはじめ", projectIds: ["proj-life"], tagIds: [], offsetStartMinutes: 65, durationMinutes: 5 },
      { title: "朝食", typeId: "type-breakfast", projectIds: ["proj-life"], tagIds: ["tag-self-cook"], offsetStartMinutes: 70, durationMinutes: 25 },
      { title: "歯磨き", projectIds: ["proj-life"], tagIds: [], offsetStartMinutes: 95, durationMinutes: 5 },
      { title: "洗濯物干し", projectIds: ["proj-life"], tagIds: [], offsetStartMinutes: 100, durationMinutes: 10 },
    ],
  },
];

// --- Activities (鎌倉旅行 2026-05-17) ---
// Anchored to ANCHOR_DATE
const D = ANCHOR_DATE;

function payment(amount: number, label: string, atIso: string) {
  return {
    id: `pay-${Math.random().toString(36).slice(2, 8)}`,
    amount,
    label,
    paidAt: atIso,
    appliedFrom: atIso,
    appliedUntil: atIso,
  };
}

export const seedActivities: Activity[] = [
  // Sleep marking the start of the day
  {
    id: "act-sleep-prev",
    title: "睡眠",
    startedAt: iso(D, 25, 0, -1), // prev day 25:00 = today 01:00
    endedAt: iso(D, 6, 50),
    typeId: "type-sleep",
    importance: "Medium",
    parentId: null,
    projectIds: ["proj-life"],
    tagIds: [],
    payments: [],
  },
  // Morning routine
  {
    id: "act-morning",
    title: "朝のルーティーン(洗濯あり)",
    startedAt: iso(D, 6, 50),
    endedAt: iso(D, 9, 0),
    typeId: "type-routine",
    importance: "Medium",
    parentId: null,
    projectIds: [],
    tagIds: ["tag-morning"],
    payments: [],
  },
  {
    id: "act-laundry-start",
    title: "洗濯物回しはじめ",
    startedAt: iso(D, 7, 55),
    endedAt: iso(D, 8, 0),
    importance: "Low",
    parentId: "act-morning",
    projectIds: ["proj-life"],
    tagIds: [],
    payments: [],
  },
  {
    id: "act-breakfast",
    title: "朝食",
    startedAt: iso(D, 8, 0),
    endedAt: iso(D, 8, 25),
    typeId: "type-breakfast",
    importance: "Medium",
    parentId: "act-morning",
    projectIds: ["proj-life"],
    tagIds: ["tag-self-cook"],
    payments: [],
  },
  {
    id: "act-brush",
    title: "歯磨き",
    startedAt: iso(D, 8, 25),
    endedAt: iso(D, 8, 30),
    importance: "Low",
    parentId: "act-morning",
    projectIds: ["proj-life"],
    tagIds: [],
    payments: [],
  },
  {
    id: "act-laundry-dry",
    title: "洗濯物干し",
    startedAt: iso(D, 8, 30),
    endedAt: iso(D, 8, 40),
    importance: "Low",
    parentId: "act-morning",
    projectIds: ["proj-life"],
    tagIds: [],
    payments: [],
  },
  // Move to Kamakura
  {
    id: "act-move-to-kamakura",
    title: "移動（鎌倉へ）",
    startedAt: iso(D, 9, 0),
    endedAt: iso(D, 10, 0),
    typeId: "type-move",
    importance: "Medium",
    parentId: null,
    projectIds: ["proj-kamakura"],
    tagIds: [],
    payments: [],
  },
  {
    id: "act-home-to-station",
    title: "家→最寄り駅",
    startedAt: iso(D, 9, 0),
    endedAt: iso(D, 9, 15),
    importance: "Low",
    parentId: "act-move-to-kamakura",
    projectIds: ["proj-kamakura"],
    tagIds: [],
    payments: [],
  },
  {
    id: "act-station-to-kamakura",
    title: "最寄り駅→鎌倉駅",
    startedAt: iso(D, 9, 15),
    endedAt: iso(D, 10, 0),
    typeId: "type-move",
    importance: "Medium",
    parentId: "act-move-to-kamakura",
    projectIds: ["proj-kamakura"],
    tagIds: [],
    payments: [
      payment(1200, "交通費", iso(D, 9, 15)),
      payment(130, "飲み物代", iso(D, 9, 20)),
    ],
  },
  // Shopping street
  {
    id: "act-shoten",
    title: "駅前商店街観光",
    startedAt: iso(D, 10, 0),
    endedAt: iso(D, 13, 0),
    importance: "High",
    parentId: null,
    projectIds: ["proj-kamakura"],
    tagIds: [],
    payments: [],
  },
  {
    id: "act-bonsai",
    title: "ミニ盆栽購入",
    startedAt: iso(D, 11, 0),
    endedAt: iso(D, 11, 30),
    importance: "Medium",
    parentId: "act-shoten",
    projectIds: ["proj-kamakura", "proj-home-plan"],
    tagIds: [],
    payments: [payment(3500, "インテリア", iso(D, 11, 15))],
  },
  {
    id: "act-lunch",
    title: "○○レストランで昼食",
    startedAt: iso(D, 12, 0),
    endedAt: iso(D, 13, 0),
    typeId: "type-lunch",
    importance: "High",
    parentId: "act-shoten",
    projectIds: ["proj-kamakura"],
    tagIds: ["tag-eat-out"],
    payments: [payment(1500, "食費", iso(D, 12, 45))],
  },
  // Move to Daibutsu
  {
    id: "act-move-daibutsu",
    title: "移動（商店街→大仏）",
    startedAt: iso(D, 13, 0),
    endedAt: iso(D, 13, 30),
    typeId: "type-move",
    importance: "Low",
    parentId: null,
    projectIds: ["proj-kamakura"],
    tagIds: [],
    payments: [],
  },
  {
    id: "act-shoten-to-daibutsu",
    title: "商店街→大仏",
    startedAt: iso(D, 13, 0),
    endedAt: iso(D, 13, 30),
    typeId: "type-move",
    importance: "Low",
    parentId: "act-move-daibutsu",
    projectIds: ["proj-kamakura"],
    tagIds: [],
    payments: [],
  },
  // Daibutsu
  {
    id: "act-daibutsu",
    title: "大仏観光",
    startedAt: iso(D, 13, 30),
    endedAt: iso(D, 14, 30),
    importance: "High",
    parentId: null,
    projectIds: ["proj-kamakura"],
    tagIds: [],
    payments: [payment(600, "娯楽", iso(D, 13, 35))],
  },
  // Hotel evening
  {
    id: "act-hotel-eve",
    title: "ホテル",
    startedAt: iso(D, 17, 0),
    endedAt: iso(D, 20, 0),
    importance: "Medium",
    parentId: null,
    projectIds: ["proj-kamakura"],
    tagIds: [],
    payments: [],
  },
  {
    id: "act-checkin",
    title: "荷ほどき・ホテル内散策",
    startedAt: iso(D, 17, 0),
    endedAt: iso(D, 18, 0),
    importance: "Low",
    parentId: "act-hotel-eve",
    projectIds: ["proj-kamakura"],
    tagIds: [],
    payments: [],
  },
  {
    id: "act-dinner",
    title: "夕食",
    startedAt: iso(D, 18, 0),
    endedAt: iso(D, 19, 30),
    typeId: "type-dinner",
    importance: "High",
    parentId: "act-hotel-eve",
    projectIds: ["proj-kamakura"],
    tagIds: [],
    payments: [],
  },
  {
    id: "act-rest-after-dinner",
    title: "食後の休憩",
    startedAt: iso(D, 19, 30),
    endedAt: iso(D, 20, 0),
    importance: "Low",
    parentId: "act-hotel-eve",
    projectIds: ["proj-kamakura"],
    tagIds: [],
    payments: [],
  },
  // Walk around hotel
  {
    id: "act-walk",
    title: "ホテル周辺散策",
    startedAt: iso(D, 20, 0),
    endedAt: iso(D, 21, 0),
    importance: "Medium",
    parentId: null,
    projectIds: ["proj-kamakura"],
    tagIds: [],
    payments: [],
  },
  // Hotel late
  {
    id: "act-hotel-late",
    title: "ホテル",
    startedAt: iso(D, 21, 0),
    endedAt: iso(D, 24, 30),
    importance: "Medium",
    parentId: null,
    projectIds: ["proj-kamakura"],
    tagIds: [],
    payments: [],
  },
  {
    id: "act-homework",
    title: "急遽課題提出",
    startedAt: iso(D, 21, 0),
    endedAt: iso(D, 22, 0),
    importance: "High",
    parentId: "act-hotel-late",
    projectIds: ["proj-lecture-sd"],
    tagIds: [],
    payments: [],
  },
  {
    id: "act-onsen",
    title: "温泉",
    startedAt: iso(D, 22, 0),
    endedAt: iso(D, 23, 30),
    importance: "High",
    parentId: "act-hotel-late",
    projectIds: ["proj-kamakura"],
    tagIds: [],
    payments: [],
  },
  {
    id: "act-milk",
    title: "温泉後のミルク",
    startedAt: iso(D, 23, 30),
    endedAt: iso(D, 23, 40),
    importance: "Low",
    parentId: "act-hotel-late",
    projectIds: ["proj-kamakura"],
    tagIds: [],
    payments: [payment(200, "飲み物代", iso(D, 23, 32))],
  },
  // Sleep marking the end of the day
  {
    id: "act-sleep-next",
    title: "睡眠",
    startedAt: iso(D, 25, 0), // = next day 01:00
    endedAt: iso(D, 6, 50, 1),
    typeId: "type-sleep",
    importance: "Medium",
    parentId: null,
    projectIds: ["proj-life"],
    tagIds: [],
    payments: [],
  },
];

// --- Dailies ---
export const seedDailies: Daily[] = [
  {
    id: ANCHOR_DATE,
    body: "鎌倉旅行の1日目。商店街と大仏を巡り、ホテルでゆっくり。温泉に入り、思いがけず課題提出に追われる。",
    tagIds: [],
  },
];

export const ANCHOR = ANCHOR_DATE;
