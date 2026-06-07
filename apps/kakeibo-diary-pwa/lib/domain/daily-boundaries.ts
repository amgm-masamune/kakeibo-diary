import type { Activity, Daily, ResolvedDaily, Separator } from "./types";

export interface ResolveDailyContext {
  separatorsById: Map<string, Separator>;
  /** soft-bound 計算のために渡す。省略可（テスト等） */
  sleepActivitiesById?: Map<string, Activity>;
}

/**
 * デイリーを解決して ResolvedDaily を返す。
 * startedAt = startSeparator.at、endedAt = endSeparator?.at ?? null。
 * 開始境界が解決できない場合は Error を投げる。
 */
export function resolveDaily(daily: Daily, ctx: ResolveDailyContext): ResolvedDaily {
  const startSep = ctx.separatorsById.get(daily.startSeparatorId);
  if (!startSep) throw new Error(`Daily ${daily.id}: startSeparator ${daily.startSeparatorId} not found`);

  const endSep = daily.endSeparatorId ? ctx.separatorsById.get(daily.endSeparatorId) : undefined;
  const endedAt = endSep?.at ?? null;

  // 代表日付は displayStartDate を使う（design-01 §6.2 中点ルール廃止）
  const date = daily.displayStartDate ?? daily.createdAt?.slice(0, 10) ?? startSep.at.slice(0, 10);

  return {
    ...daily,
    startedAt: startSep.at,
    endedAt,
    date,
  };
}

/** 対象デイリーの時系列上の隣接デイリー（前・次）。 */
export interface DailyAdjacency {
  /** 開始時刻が対象より前で最も近いデイリー。無ければ null（＝一番最初）。 */
  prev: ResolvedDaily | null;
  /** 開始時刻が対象より後で最も近いデイリー。無ければ null（＝一番最後）。 */
  next: ResolvedDaily | null;
}

/**
 * 対象デイリーの前後（隣接）デイリーを開始時刻順で求める。
 * デイリードロワーの境界セレクタ（共有/連動・新規/detach）の表示判定に使う。
 */
export function findAdjacentDailies(
  target: ResolvedDaily,
  all: ResolvedDaily[],
): DailyAdjacency {
  const sorted = [...all].sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  const idx = sorted.findIndex((d) => d.id === target.id);
  if (idx === -1) return { prev: null, next: null };
  return {
    prev: idx > 0 ? sorted[idx - 1] : null,
    next: idx < sorted.length - 1 ? sorted[idx + 1] : null,
  };
}

/**
 * デイリーのリストを時系列順に解決して返す。
 * 開始境界が解決できないデイリーはスキップする。
 */
export function resolveAllDailies(
  dailies: Daily[],
  ctx: ResolveDailyContext,
): ResolvedDaily[] {
  const withStart = dailies.map((d) => ({
    d,
    start: ctx.separatorsById.get(d.startSeparatorId)?.at ?? "",
  }));
  withStart.sort((a, b) => a.start.localeCompare(b.start));

  const resolved: ResolvedDaily[] = [];
  for (const { d } of withStart) {
    try {
      resolved.push(resolveDaily(d, ctx));
    } catch {
      // 開始境界が解決できないデイリーはスキップ（参照先が削除済み等）
    }
  }
  return resolved;
}
