// Shared fixtures used by Storybook stories. Kept in a non-page directory so
// they're never bundled into the app, only the Storybook build.
import type {
  Activity,
  ActivityId,
  ActivityType,
  ActivityTypeId,
  PaymentLabel,
  PaymentLabelId,
  Project,
  ProjectId,
  Tag,
  TagId,
} from "@/lib/domain/types";

const id = <T extends string>(v: string) => v as unknown as T;

export const FX_PROJECTS: Record<string, Project> = {
  kamakura: {
    id: id<ProjectId>("p-kamakura"),
    title: "鎌倉観光",
    body: null,
    parentId: null,
    categoryId: null,
    color: "#E07A5F",
    icon: "K",
    isArchived: false,
    createdAt: "2026-04-01T00:00:00Z",
    updatedAt: "2026-04-01T00:00:00Z",
  },
  life: {
    id: id<ProjectId>("p-life"),
    title: "生活",
    body: null,
    parentId: null,
    categoryId: null,
    color: "#4FA08A",
    icon: "生",
    isArchived: false,
    createdAt: "2026-04-01T00:00:00Z",
    updatedAt: "2026-04-01T00:00:00Z",
  },
  home: {
    id: id<ProjectId>("p-home"),
    title: "家を良くする計画",
    body: null,
    parentId: null,
    categoryId: null,
    color: "#8B7DBE",
    icon: "H",
    isArchived: false,
    createdAt: "2026-04-01T00:00:00Z",
    updatedAt: "2026-04-01T00:00:00Z",
  },
};

export const FX_TYPES: Record<string, ActivityType> = {
  routine: { id: id<ActivityTypeId>("t-routine"), name: "ルーティーン", parentId: null, color: "#4FA08A", icon: null, isSleep: false, isPayment: false, isUserDefined: false },
  morning: { id: id<ActivityTypeId>("t-morning"), name: "朝食", parentId: null, color: "#E0A12F", icon: null, isSleep: false, isPayment: false, isUserDefined: false },
  lunch:   { id: id<ActivityTypeId>("t-lunch"),   name: "昼食", parentId: null, color: "#E0A12F", icon: null, isSleep: false, isPayment: false, isUserDefined: false },
  dinner:  { id: id<ActivityTypeId>("t-dinner"),  name: "夕食", parentId: null, color: "#E0A12F", icon: null, isSleep: false, isPayment: false, isUserDefined: false },
  move:    { id: id<ActivityTypeId>("t-move"),    name: "移動", parentId: null, color: "#5681C2", icon: null, isSleep: false, isPayment: false, isUserDefined: false },
  pay:     { id: id<ActivityTypeId>("t-pay"),     name: "支払い", parentId: null, color: "#B07AB2", icon: null, isSleep: false, isPayment: true, isUserDefined: false },
  sight:   { id: id<ActivityTypeId>("t-sight"),   name: "観光", parentId: null, color: "#E07A5F", icon: null, isSleep: false, isPayment: false, isUserDefined: false },
  task:    { id: id<ActivityTypeId>("t-task"),    name: "課題", parentId: null, color: "#C26B6B", icon: null, isSleep: false, isPayment: false, isUserDefined: false },
  onsen:   { id: id<ActivityTypeId>("t-onsen"),   name: "温泉", parentId: null, color: "#2EA0A8", icon: null, isSleep: false, isPayment: false, isUserDefined: false },
  rest:    { id: id<ActivityTypeId>("t-rest"),    name: "休憩", parentId: null, color: "#8B8071", icon: null, isSleep: false, isPayment: false, isUserDefined: false },
};

export const FX_LABELS: Record<string, PaymentLabel> = {
  food:     { id: id<PaymentLabelId>("l-food"),     name: "食費",       parentId: null, color: "#E0A12F", isUserDefined: false },
  transit:  { id: id<PaymentLabelId>("l-transit"),  name: "交通費",     parentId: null, color: "#4A90E2", isUserDefined: false },
  drinks:   { id: id<PaymentLabelId>("l-drinks"),   name: "飲み物代",   parentId: null, color: "#7B6FB5", isUserDefined: false },
  interior: { id: id<PaymentLabelId>("l-interior"), name: "インテリア", parentId: null, color: "#8B7DBE", isUserDefined: false },
  leisure:  { id: id<PaymentLabelId>("l-leisure"),  name: "娯楽",       parentId: null, color: "#E07A5F", isUserDefined: false },
};

export const FX_TAGS: Record<string, Tag> = {
  travel: { id: id<TagId>("tag-travel"), name: "旅行", presetProjectIds: [], presetTypeId: null, presetImportance: null, presetTagIds: [], presetChildTemplates: [] },
  kamakura: { id: id<TagId>("tag-kamakura"), name: "鎌倉", presetProjectIds: [], presetTypeId: null, presetImportance: null, presetTagIds: [], presetChildTemplates: [] },
  again: { id: id<TagId>("tag-again"), name: "またやりたい", presetProjectIds: [], presetTypeId: null, presetImportance: null, presetTagIds: [], presetChildTemplates: [] },
};

function isoOnMay1(h: number, m: number = 0): string {
  return new Date(Date.UTC(2026, 4, 1, h - 9, m)).toISOString();
}

export const FX_DAY_DATE = "2026-05-01";

export const FX_ACTIVITIES: Activity[] = [
  {
    id: id<ActivityId>("a-routine"), title: "朝のルーティン (洗濯あり)",
    body: "今日は鎌倉に出るので少し早めに動く。",
    startedAt: isoOnMay1(6, 50), endedAt: isoOnMay1(9, 0),
    typeId: FX_TYPES.routine.id, importance: "medium", parentId: null,
    projectIds: [], tagIds: [], payments: [], orderIndex: 0,
    createdAt: "", updatedAt: "",
  },
  {
    id: id<ActivityId>("a-move-1"), title: "移動（鎌倉へ）",
    body: null,
    startedAt: isoOnMay1(9, 0), endedAt: isoOnMay1(10, 0),
    typeId: FX_TYPES.move.id, importance: "medium", parentId: null,
    projectIds: [FX_PROJECTS.kamakura.id], tagIds: [], payments: [
      { amount: 1200, labelId: FX_LABELS.transit.id, paidAt: FX_DAY_DATE, appliedFrom: FX_DAY_DATE, appliedUntil: FX_DAY_DATE },
      { amount: 130,  labelId: FX_LABELS.drinks.id,  paidAt: FX_DAY_DATE, appliedFrom: FX_DAY_DATE, appliedUntil: FX_DAY_DATE },
    ], orderIndex: 0, createdAt: "", updatedAt: "",
  },
  {
    id: id<ActivityId>("a-shotengai"), title: "駅前商店街観光",
    body: null,
    startedAt: isoOnMay1(10, 0), endedAt: isoOnMay1(13, 0),
    typeId: FX_TYPES.sight.id, importance: "high", parentId: null,
    projectIds: [FX_PROJECTS.kamakura.id], tagIds: [FX_TAGS.kamakura.id], payments: [],
    orderIndex: 0, createdAt: "", updatedAt: "",
  },
  {
    id: id<ActivityId>("a-bonsai"), title: "ミニ盆栽購入",
    body: "玄関の左の棚に置く。日当たり良いし水やりは週1で済むらしい。",
    startedAt: isoOnMay1(11, 0), endedAt: isoOnMay1(11, 30),
    typeId: FX_TYPES.pay.id, importance: "high",
    parentId: id<ActivityId>("a-shotengai"),
    projectIds: [FX_PROJECTS.kamakura.id, FX_PROJECTS.home.id],
    tagIds: [FX_TAGS.again.id], payments: [
      { amount: 3500, labelId: FX_LABELS.interior.id, paidAt: FX_DAY_DATE, appliedFrom: FX_DAY_DATE, appliedUntil: FX_DAY_DATE },
    ], orderIndex: 0, createdAt: "", updatedAt: "",
  },
  {
    id: id<ActivityId>("a-lunch"), title: "○○レストランで昼食",
    body: null,
    startedAt: isoOnMay1(12, 0), endedAt: isoOnMay1(13, 0),
    typeId: FX_TYPES.lunch.id, importance: "medium",
    parentId: id<ActivityId>("a-shotengai"),
    projectIds: [FX_PROJECTS.kamakura.id], tagIds: [], payments: [
      { amount: 1500, labelId: FX_LABELS.food.id, paidAt: FX_DAY_DATE, appliedFrom: FX_DAY_DATE, appliedUntil: FX_DAY_DATE },
    ], orderIndex: 1, createdAt: "", updatedAt: "",
  },
  {
    id: id<ActivityId>("a-daibutsu"), title: "大仏観光",
    body: "想像より大きかった。胎内拝観もできるらしい。",
    startedAt: isoOnMay1(13, 30), endedAt: isoOnMay1(14, 30),
    typeId: FX_TYPES.sight.id, importance: "high", parentId: null,
    projectIds: [FX_PROJECTS.kamakura.id], tagIds: [], payments: [
      { amount: 600, labelId: FX_LABELS.leisure.id, paidAt: FX_DAY_DATE, appliedFrom: FX_DAY_DATE, appliedUntil: FX_DAY_DATE },
    ], orderIndex: 0, createdAt: "", updatedAt: "",
  },
  {
    id: id<ActivityId>("a-hotel-1"), title: "ホテル",
    body: null,
    startedAt: isoOnMay1(17, 0), endedAt: isoOnMay1(20, 0),
    typeId: FX_TYPES.rest.id, importance: "medium", parentId: null,
    projectIds: [FX_PROJECTS.kamakura.id], tagIds: [], payments: [],
    orderIndex: 0, createdAt: "", updatedAt: "",
  },
  {
    id: id<ActivityId>("a-walk"), title: "ホテル周辺散策",
    body: null,
    startedAt: isoOnMay1(20, 0), endedAt: isoOnMay1(21, 0),
    typeId: FX_TYPES.sight.id, importance: "medium", parentId: null,
    projectIds: [FX_PROJECTS.kamakura.id], tagIds: [], payments: [],
    orderIndex: 0, createdAt: "", updatedAt: "",
  },
  {
    id: id<ActivityId>("a-onsen"), title: "温泉",
    body: null,
    startedAt: isoOnMay1(22, 0), endedAt: isoOnMay1(23, 30),
    typeId: FX_TYPES.onsen.id, importance: "high", parentId: null,
    projectIds: [FX_PROJECTS.kamakura.id], tagIds: [FX_TAGS.again.id], payments: [],
    orderIndex: 0, createdAt: "", updatedAt: "",
  },
];

export const FX_TYPE_MAP = new Map(Object.values(FX_TYPES).map((t) => [t.id, t]));
export const FX_PROJECT_MAP = new Map(Object.values(FX_PROJECTS).map((p) => [p.id, p]));
export const FX_LABEL_MAP = new Map(Object.values(FX_LABELS).map((l) => [l.id, l]));
export const FX_TAG_MAP = new Map(Object.values(FX_TAGS).map((t) => [t.id, t]));
