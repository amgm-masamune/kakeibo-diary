import { AnyRecord, Tag } from './types';

export const SAMPLE_TAGS: Tag[] = [
  { id: 'daily',   name: 'デイリー', isDeletable: false, color: '#5C6BC0', bgColor: '#E8EAF6' },
  { id: 'sleep',   name: '睡眠',     isDeletable: false, color: '#7E57C2', bgColor: '#EDE7F6' },
  { id: 'payment', name: '支払い',   isDeletable: false, color: '#EF5350', bgColor: '#FFEBEE' },
  { id: 'meal',    name: '食事',     isDeletable: true,  color: '#43A047', bgColor: '#E8F5E9' },
  { id: 'move',    name: '移動',     isDeletable: true,  color: '#1E88E5', bgColor: '#E3F2FD' },
];

export const SAMPLE_RECORDS: AnyRecord[] = [
  // ─── 年間・月間アクティビティ ──────────────────────────────────────
  {
    id: 'year-2026', kind: 'activity', title: '2026年',
    isMain: true, tagIds: [],
    startTime: '2026-01-01T06:00:00',
  },
  {
    id: 'month-2026-05', kind: 'activity', title: '2026年5月',
    isMain: true, tagIds: [],
    startTime: '2026-05-01T06:00:00',
    parentId: 'year-2026',
  },

  // ─── デイリーアクティビティ ───────────────────────────────────────
  {
    id: 'daily-05-09', kind: 'activity',
    title: '5月9日(金) デイリー',
    isMain: true, tagIds: ['daily'],
    startTime: '2026-05-09T06:00:00',
    endTime:   '2026-05-09T23:30:00',
    parentId: 'month-2026-05',
  },
  {
    id: 'daily-05-10', kind: 'activity',
    title: '5月10日(土) デイリー',
    isMain: true, tagIds: ['daily'],
    startTime: '2026-05-09T23:30:00',
    endTime:   '2026-05-10T23:00:00',
    parentId: 'month-2026-05',
  },
  {
    id: 'daily-05-11', kind: 'activity',
    title: '5月11日(日) デイリー',
    isMain: true, tagIds: ['daily'],
    startTime: '2026-05-10T23:00:00',
    endTime:   '2026-05-11T23:30:00',
    parentId: 'month-2026-05',
  },
  {
    id: 'daily-05-12', kind: 'activity',
    title: '5月12日(月) デイリー',
    isMain: true, tagIds: ['daily'],
    startTime: '2026-05-11T23:30:00',
    endTime:   '2026-05-12T23:45:00',
    parentId: 'month-2026-05',
  },
  {
    id: 'daily-05-13', kind: 'activity',
    title: '5月13日(火) デイリー',
    isMain: true, tagIds: ['daily'],
    startTime: '2026-05-12T23:45:00',
    // endTime なし = 継続中
    parentId: 'month-2026-05',
  },

  // ─── プロジェクト ─────────────────────────────────────────────────
  {
    id: 'proj-kamakura', kind: 'project',
    title: '鎌倉旅行(2026年5月)',
    isMain: true, tagIds: [],
    body: '2026年5月10日に行った鎌倉旅行のプロジェクト',
  },
  {
    id: 'proj-kamakura-prep', kind: 'project',
    title: '鎌倉旅行(2026年5月)準備',
    isMain: true, tagIds: [],
    body: '鎌倉旅行の事前準備',
    parentId: 'proj-kamakura',
  },
  {
    id: 'proj-kamakura-day1', kind: 'project',
    title: '鎌倉旅行(2026年5月)当日(1日目)',
    isMain: true, tagIds: [],
    body: '鎌倉旅行当日の活動',
    parentId: 'proj-kamakura',
  },

  // ─── 2026-05-09 のアクティビティ ─────────────────────────────────
  {
    id: 'act-0901', kind: 'activity',
    title: '朝食', isMain: true, tagIds: ['meal'],
    startTime: '2026-05-09T07:00:00', endTime: '2026-05-09T07:30:00',
    dailyActivityId: 'daily-05-09',
  },
  {
    id: 'act-0902', kind: 'activity',
    title: '仕事', isMain: true, tagIds: [],
    startTime: '2026-05-09T09:00:00', endTime: '2026-05-09T18:00:00',
    dailyActivityId: 'daily-05-09',
  },
  {
    id: 'act-0903', kind: 'activity',
    title: 'ミーティング', isMain: false, tagIds: [],
    startTime: '2026-05-09T10:00:00', endTime: '2026-05-09T11:30:00',
    parentId: 'act-0902', dailyActivityId: 'daily-05-09',
  },
  {
    id: 'act-0904', kind: 'activity',
    title: 'コーディング', isMain: false, tagIds: [],
    startTime: '2026-05-09T13:00:00', endTime: '2026-05-09T17:00:00',
    parentId: 'act-0902', dailyActivityId: 'daily-05-09',
  },
  {
    id: 'act-0905', kind: 'activity',
    title: '昼食', isMain: true, tagIds: ['meal'],
    startTime: '2026-05-09T12:00:00', endTime: '2026-05-09T12:30:00',
    dailyActivityId: 'daily-05-09',
  },
  {
    id: 'act-0906', kind: 'activity',
    title: '夕食', isMain: true, tagIds: ['meal'],
    startTime: '2026-05-09T19:00:00', endTime: '2026-05-09T19:30:00',
    dailyActivityId: 'daily-05-09',
  },
  {
    id: 'act-0907', kind: 'activity',
    title: '読書', isMain: false, tagIds: [],
    startTime: '2026-05-09T20:00:00', endTime: '2026-05-09T22:00:00',
    dailyActivityId: 'daily-05-09',
  },

  // ─── 2026-05-10 のアクティビティ（鎌倉旅行） ─────────────────────
  {
    id: 'act-1001', kind: 'activity',
    title: '朝食', isMain: true, tagIds: ['meal'],
    startTime: '2026-05-10T07:00:00', endTime: '2026-05-10T07:30:00',
    dailyActivityId: 'daily-05-10',
  },
  {
    id: 'act-1002', kind: 'activity',
    title: '自宅→鎌倉 移動', isMain: true, tagIds: ['move'],
    startTime: '2026-05-10T08:00:00', endTime: '2026-05-10T10:00:00',
    parentId: 'proj-kamakura-day1', dailyActivityId: 'daily-05-10',
  },
  {
    id: 'act-1003', kind: 'activity',
    title: '鎌倉商店街観光', isMain: true, tagIds: [],
    startTime: '2026-05-10T10:00:00', endTime: '2026-05-10T13:00:00',
    parentId: 'proj-kamakura-day1', dailyActivityId: 'daily-05-10',
  },
  {
    id: 'act-1004', kind: 'activity',
    title: '○○レストラン 昼食', isMain: true, tagIds: ['meal'],
    startTime: '2026-05-10T12:00:00', endTime: '2026-05-10T13:00:00',
    parentId: 'act-1003', dailyActivityId: 'daily-05-10',
  },
  {
    id: 'act-1005', kind: 'activity',
    title: 'カフェでひと休み', isMain: false, tagIds: [],
    startTime: '2026-05-10T13:30:00', endTime: '2026-05-10T14:30:00',
    parentId: 'proj-kamakura-day1', dailyActivityId: 'daily-05-10',
  },
  {
    id: 'act-1006', kind: 'activity',
    title: '鎌倉→自宅 移動', isMain: true, tagIds: ['move'],
    startTime: '2026-05-10T15:00:00', endTime: '2026-05-10T17:00:00',
    parentId: 'proj-kamakura-day1', dailyActivityId: 'daily-05-10',
  },
  {
    id: 'act-1007', kind: 'activity',
    title: '夕食', isMain: true, tagIds: ['meal'],
    startTime: '2026-05-10T18:30:00', endTime: '2026-05-10T19:00:00',
    dailyActivityId: 'daily-05-10',
  },

  // ─── 2026-05-11 のアクティビティ ─────────────────────────────────
  {
    id: 'act-1101', kind: 'activity',
    title: '朝食', isMain: true, tagIds: ['meal'],
    startTime: '2026-05-11T08:00:00', endTime: '2026-05-11T08:30:00',
    dailyActivityId: 'daily-05-11',
  },
  {
    id: 'act-1102', kind: 'activity',
    title: '読書', isMain: true, tagIds: [],
    startTime: '2026-05-11T10:00:00', endTime: '2026-05-11T12:00:00',
    dailyActivityId: 'daily-05-11',
  },
  {
    id: 'act-1103', kind: 'activity',
    title: '昼食', isMain: true, tagIds: ['meal'],
    startTime: '2026-05-11T12:00:00', endTime: '2026-05-11T12:30:00',
    dailyActivityId: 'daily-05-11',
  },
  {
    id: 'act-1104', kind: 'activity',
    title: '買い物', isMain: true, tagIds: ['payment'],
    startTime: '2026-05-11T15:00:00', endTime: '2026-05-11T16:00:00',
    dailyActivityId: 'daily-05-11',
  },
  {
    id: 'act-1105', kind: 'activity',
    title: '夕食', isMain: true, tagIds: ['meal'],
    startTime: '2026-05-11T19:00:00', endTime: '2026-05-11T19:30:00',
    dailyActivityId: 'daily-05-11',
  },

  // ─── 2026-05-12 のアクティビティ ─────────────────────────────────
  {
    id: 'act-1201', kind: 'activity',
    title: '朝食', isMain: true, tagIds: ['meal'],
    startTime: '2026-05-12T07:00:00', endTime: '2026-05-12T07:30:00',
    dailyActivityId: 'daily-05-12',
  },
  {
    id: 'act-1202', kind: 'activity',
    title: '仕事', isMain: true, tagIds: [],
    startTime: '2026-05-12T09:00:00', endTime: '2026-05-12T18:00:00',
    dailyActivityId: 'daily-05-12',
  },
  {
    id: 'act-1203', kind: 'activity',
    title: 'コードレビュー', isMain: false, tagIds: [],
    startTime: '2026-05-12T10:00:00', endTime: '2026-05-12T11:00:00',
    parentId: 'act-1202', dailyActivityId: 'daily-05-12',
  },
  {
    id: 'act-1204', kind: 'activity',
    title: '仕様書作成', isMain: false, tagIds: [],
    startTime: '2026-05-12T14:00:00', endTime: '2026-05-12T16:00:00',
    parentId: 'act-1202', dailyActivityId: 'daily-05-12',
  },
  {
    id: 'act-1205', kind: 'activity',
    title: '昼食', isMain: true, tagIds: ['meal'],
    startTime: '2026-05-12T12:00:00', endTime: '2026-05-12T12:30:00',
    dailyActivityId: 'daily-05-12',
  },
  {
    id: 'act-1206', kind: 'activity',
    title: '夕食', isMain: true, tagIds: ['meal'],
    startTime: '2026-05-12T19:00:00', endTime: '2026-05-12T19:30:00',
    dailyActivityId: 'daily-05-12',
  },

  // ─── 2026-05-13 のアクティビティ（今日・継続中） ──────────────────
  {
    id: 'act-1301', kind: 'activity',
    title: '朝食', isMain: true, tagIds: ['meal'],
    startTime: '2026-05-13T07:00:00', endTime: '2026-05-13T07:30:00',
    dailyActivityId: 'daily-05-13',
  },
  {
    id: 'act-1302', kind: 'activity',
    title: '仕事', isMain: true, tagIds: [],
    startTime: '2026-05-13T09:00:00',
    // endTime なし = 継続中
    dailyActivityId: 'daily-05-13',
  },
  {
    id: 'act-1303', kind: 'activity',
    title: '設計作業', isMain: false, tagIds: [],
    startTime: '2026-05-13T09:00:00', endTime: '2026-05-13T11:30:00',
    parentId: 'act-1302', dailyActivityId: 'daily-05-13',
  },

  // ─── 鎌倉旅行の準備アクティビティ（4月分） ───────────────────────
  {
    id: 'act-kamakura-prep-1', kind: 'activity',
    title: '鎌倉旅行の宿を予約', isMain: true, tagIds: ['payment'],
    startTime: '2026-04-20T20:00:00', endTime: '2026-04-20T21:00:00',
    parentId: 'proj-kamakura-prep',
  },
  {
    id: 'act-kamakura-prep-2', kind: 'activity',
    title: '鎌倉旅行の旅程を考える', isMain: true, tagIds: [],
    startTime: '2026-04-25T19:00:00', endTime: '2026-04-25T20:30:00',
    parentId: 'proj-kamakura-prep',
  },
];
