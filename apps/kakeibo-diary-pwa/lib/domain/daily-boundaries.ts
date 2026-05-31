import type {
  Activity,
  BoundaryRef,
  Daily,
  DailySeparator,
  ResolvedDaily,
} from "./types";

export interface ResolveDailyContext {
  sleepActivitiesById: Map<string, Activity>;
  separatorsById: Map<string, DailySeparator>;
}

function boundaryToInstant(b: BoundaryRef, ctx: ResolveDailyContext): string | null {
  if (b.kind === "wake") {
    const a = ctx.sleepActivitiesById.get(b.refId);
    return a?.endedAt ?? null;
  }
  // セパレーター（startBoundary の場合）
  const s = ctx.separatorsById.get(b.refId);
  return s?.at ?? null;
}

function endBoundaryToInstant(b: BoundaryRef, ctx: ResolveDailyContext): string | null {
  if (b.kind === "wake") {
    // end boundary の "wake" は次の睡眠を意味する — デイリーはその睡眠の startedAt で終了する。
    const a = ctx.sleepActivitiesById.get(b.refId);
    return a?.startedAt ?? null;
  }
  const s = ctx.separatorsById.get(b.refId);
  return s?.at ?? null;
}

/** ISO 日時に対応するローカル日付の YYYY-MM-DD を返す。 */
function dateOfIso(iso: string): string {
  return iso.slice(0, 10);
}

export function resolveDaily(daily: Daily, ctx: ResolveDailyContext): ResolvedDaily {
  const startedAt = boundaryToInstant(daily.startBoundary, ctx);
  if (!startedAt) throw new Error(`Daily ${daily.id} startBoundary not resolvable`);

  const endedAt: string | null = daily.endBoundary
    ? endBoundaryToInstant(daily.endBoundary, ctx)
    : null;

  // 表示日付範囲の開始日を代表日とする（design-01 §6.2 中点ルール廃止）。
  // displayStartDate が未設定の既存行は createdAt の日付、最終フォールバックは startedAt の日付。
  const resolvedDate = daily.displayStartDate ?? daily.createdAt?.slice(0, 10) ?? dateOfIso(startedAt);

  return {
    ...daily,
    startedAt,
    endedAt,
    startKind: daily.startBoundary.kind,
    endKind: daily.endBoundary?.kind ?? null,
    date: resolvedDate,
  };
}

/** デイリーのリストを時系列順に解決する。解決できないデイリーはスキップする。 */
export function resolveAllDailies(
  dailies: Daily[],
  ctxBase: ResolveDailyContext,
): ResolvedDaily[] {
  // 第1パス — すべてのデイリーの startedAt を収集し、時系列ソートに備える。
  const startInstants = dailies.map((d) => {
    const start =
      d.startBoundary.kind === "wake"
        ? ctxBase.sleepActivitiesById.get(d.startBoundary.refId)?.endedAt
        : ctxBase.separatorsById.get(d.startBoundary.refId)?.at;
    return start ?? "";
  });
  const indexed = dailies.map((d, i) => ({ d, start: startInstants[i] }));
  indexed.sort((a, b) => a.start.localeCompare(b.start));

  const resolved: ResolvedDaily[] = [];
  for (const { d } of indexed) {
    try {
      resolved.push(resolveDaily(d, ctxBase));
    } catch {
      // startBoundary が解決できないデイリー（参照先が削除済み等）はスキップする
    }
  }
  return resolved;
}
