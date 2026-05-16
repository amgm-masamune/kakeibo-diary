import {
  asActivityId,
  asPaymentId,
  asProjectId,
  asRecordId,
  asTagId,
  KIND_MEAL,
  KIND_MOVE,
  KIND_PAYMENT,
  KIND_SLEEP,
} from '@/lib/domain';
import type { Activity, Payment, Project, Tag, TagKindMapping } from '@/lib/domain';

/**
 * シナリオ：今日「鎌倉観光」の1日。前日23:00 就寝〜今朝6:50 起床〜今夜は未確定。
 * 画面に表示される「今日」は、現在の実時間に追従するように datestamp を組み立てる。
 */

function isoLocal(date: Date): string {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString();
}

function atToday(now: Date, h: number, m: number, dayOffset = 0): string {
  const d = new Date(now);
  d.setDate(d.getDate() + dayOffset);
  d.setHours(h, m, 0, 0);
  return isoLocal(d);
}

export interface SeedBundle {
  projects: Project[];
  activities: Activity[];
  payments: Payment[];
  tags: Tag[];
  tagKindMappings: TagKindMapping[];
}

export function buildSeed(now = new Date()): SeedBundle {
  const TAG_TRAVEL = asTagId('tag-travel');
  const TAG_TRAIN = asTagId('tag-train');
  const TAG_SUBSC = asTagId('tag-subsc');

  const tags: Tag[] = [
    { id: TAG_TRAVEL, name: '旅行', color: '#A87C3D' },
    { id: TAG_TRAIN, name: '電車移動', color: '#2E4A6B' },
    { id: TAG_SUBSC, name: 'サブスク', color: '#6B7F4E' },
  ];

  const tagKindMappings: TagKindMapping[] = [
    { tagId: TAG_TRAIN, kindIds: [KIND_MOVE, KIND_PAYMENT] },
    { tagId: TAG_SUBSC, kindIds: [KIND_PAYMENT] },
  ];

  // ─ Projects ─
  const PJ_YEAR = asProjectId('pj-year-2026');
  const PJ_KAMA = asProjectId('pj-kamakura-2026');
  const PJ_HOME = asProjectId('pj-home-improve');

  const projects: Project[] = [
    mkProject(PJ_YEAR, '2026年の予定', [], { tagIds: [] }),
    mkProject(PJ_KAMA, '鎌倉観光(2026)', [PJ_YEAR], { tagIds: [TAG_TRAVEL] }),
    mkProject(PJ_HOME, '家を良くする計画', [], { tagIds: [] }),
  ];

  // ─ Activities ─
  // 前日夜の就寝
  const A_SLEEP_PREV = asActivityId('a-sleep-prev');
  // 今朝
  const A_BREAKFAST = asActivityId('a-breakfast');
  // 朝の鎌倉移動
  const A_TRAIN1 = asActivityId('a-train-go');
  // 商店街観光
  const A_SHOTEN = asActivityId('a-shoten');
  const A_BONSAI = asActivityId('a-bonsai-buy');
  const A_COFFEE = asActivityId('a-coffee');
  // 移動・大仏
  const A_MOVE2 = asActivityId('a-move-daibutsu');
  const A_DAIBUTSU = asActivityId('a-daibutsu');
  // 夕食
  const A_DINNER = asActivityId('a-dinner');
  // 帰りの移動
  const A_TRAIN2 = asActivityId('a-train-back');

  const activities: Activity[] = [
    // 前夜の睡眠（起床 = 今朝06:50）。これでデイリーが「今朝06:50〜未確定」になる。
    mkActivity(A_SLEEP_PREV, '睡眠', atToday(now, 23, 0, -1), atToday(now, 6, 50), {
      kindIds: [KIND_SLEEP],
      tagIds: [],
      projectIds: [],
      isPrimary: false,
    }),

    // 朝食 7:30 - 8:00
    mkActivity(A_BREAKFAST, '朝食', atToday(now, 7, 30), atToday(now, 8, 0), {
      kindIds: [KIND_MEAL],
      tagIds: [],
      projectIds: [],
    }),

    // 鎌倉移動 9:00 - 10:00（鎌倉観光に所属）
    mkActivity(A_TRAIN1, '自宅→鎌倉駅', atToday(now, 9, 0), atToday(now, 10, 0), {
      kindIds: [KIND_MOVE, KIND_PAYMENT],
      tagIds: [TAG_TRAIN],
      projectIds: [PJ_KAMA],
    }),

    // 商店街観光（親） 10:00 - 13:00
    mkActivity(A_SHOTEN, '駅前商店街観光', atToday(now, 10, 0), atToday(now, 13, 0), {
      kindIds: [],
      tagIds: [],
      projectIds: [PJ_KAMA],
    }),
    // 子：ミニ盆栽購入（鎌倉観光 + 家を良くする計画）
    mkActivity(A_BONSAI, 'ミニ盆栽購入', atToday(now, 11, 0), atToday(now, 11, 30), {
      kindIds: [KIND_PAYMENT],
      tagIds: [],
      projectIds: [PJ_KAMA, PJ_HOME],
      parentActivityId: A_SHOTEN,
    }),
    // 子：休憩
    mkActivity(A_COFFEE, '珈琲休憩', atToday(now, 12, 0), atToday(now, 12, 30), {
      kindIds: [KIND_MEAL, KIND_PAYMENT],
      tagIds: [],
      projectIds: [PJ_KAMA],
      parentActivityId: A_SHOTEN,
    }),

    // 大仏移動
    mkActivity(A_MOVE2, '移動', atToday(now, 13, 0), atToday(now, 13, 30), {
      kindIds: [KIND_MOVE],
      tagIds: [],
      projectIds: [PJ_KAMA],
    }),
    mkActivity(A_DAIBUTSU, '大仏観光', atToday(now, 13, 30), atToday(now, 14, 30), {
      kindIds: [KIND_PAYMENT],
      tagIds: [],
      projectIds: [PJ_KAMA],
    }),

    // 夕食
    mkActivity(A_DINNER, '小町通りで夕食', atToday(now, 18, 30), atToday(now, 19, 45), {
      kindIds: [KIND_MEAL, KIND_PAYMENT],
      tagIds: [],
      projectIds: [PJ_KAMA],
    }),

    // 帰り
    mkActivity(A_TRAIN2, '鎌倉駅→自宅', atToday(now, 20, 0), atToday(now, 21, 0), {
      kindIds: [KIND_MOVE, KIND_PAYMENT],
      tagIds: [TAG_TRAIN],
      projectIds: [PJ_KAMA],
    }),
  ];

  // ─ Payments ─
  const payments: Payment[] = [
    mkPayment(A_TRAIN1, 'インテリア', 0, atToday(now, 9, 0), {
      // 電車代
      category: '交通費',
      amount: 1200,
    }),
    mkPayment(A_BONSAI, 'インテリア', 3500, atToday(now, 11, 0), {
      category: 'インテリア',
      amount: 3500,
    }),
    mkPayment(A_COFFEE, '飲食', 720, atToday(now, 12, 15), {
      category: 'カフェ',
      amount: 720,
    }),
    mkPayment(A_DAIBUTSU, '観光', 600, atToday(now, 13, 30), {
      category: '観光',
      amount: 600,
    }),
    mkPayment(A_DINNER, '飲食', 4200, atToday(now, 19, 30), {
      category: '飲食',
      amount: 4200,
    }),
    mkPayment(A_TRAIN2, '交通', 1200, atToday(now, 20, 30), {
      category: '交通費',
      amount: 1200,
    }),
  ];

  return { projects, activities, payments, tags, tagKindMappings };
}

// ─── helpers ────────────────────────────────────────────────────────────

function mkProject(
  id: ReturnType<typeof asProjectId>,
  title: string,
  parents: ReturnType<typeof asProjectId>[],
  opts: { tagIds: ReturnType<typeof asTagId>[]; isArchived?: boolean } = { tagIds: [] },
): Project {
  return {
    type: 'project',
    id: asRecordId(id as unknown as string),
    title,
    isPrimary: true,
    kindIds: [],
    tagIds: opts.tagIds,
    parentProjectIds: parents,
    isArchived: opts.isArchived ?? false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  } as unknown as Project;
}

function mkActivity(
  id: ReturnType<typeof asActivityId>,
  title: string,
  startAt: string,
  endAt: string | undefined,
  opts: {
    kindIds: ReturnType<typeof import('@/lib/domain').asKindId>[];
    tagIds: ReturnType<typeof asTagId>[];
    projectIds: ReturnType<typeof asProjectId>[];
    parentActivityId?: ReturnType<typeof asActivityId>;
    isPrimary?: boolean;
  },
): Activity {
  return {
    type: 'activity',
    id: asRecordId(id as unknown as string),
    title,
    isPrimary: opts.isPrimary ?? true,
    kindIds: opts.kindIds,
    tagIds: opts.tagIds,
    startAt,
    endAt,
    parentActivityId: opts.parentActivityId,
    projectIds: opts.projectIds,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  } as unknown as Activity;
}

function mkPayment(
  activityId: ReturnType<typeof asActivityId>,
  _category: string,
  _amount: number,
  paidAt: string,
  opts: { category: string; amount: number; note?: string },
): Payment {
  return {
    id: asPaymentId(`p-${activityId}-${Math.random().toString(36).slice(2, 6)}`),
    activityId,
    category: opts.category,
    amount: opts.amount,
    paidAt,
    appliedRange: { from: paidAt, to: paidAt },
    note: opts.note,
  };
}
