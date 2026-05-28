import type {
  Activity,
  ActivityId,
  BoundaryRef,
  Daily,
  DailySeparator,
  DailySeparatorId,
  ResolvedDaily,
} from "./types";

export interface ResolveDailyContext {
  sleepActivitiesById: Map<string, Activity>;
  separatorsById: Map<string, DailySeparator>;
  /** ISO 日時 — 次のデイリーの startedAt（睡眠なしデイリーの endedAt 計算に使用）。 */
  nextDailyStartedAt: string | null;
  /** 前のデイリーの日付（YYYY-MM-DD）— 現在のデイリーが進行中（endBoundary なし）の場合のみ使用。 */
  previousDailyDate?: string;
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

export interface DateInput {
  startedAt: string;
  sleepStartAt?: string;
  endedAt?: string;
}

/** §2.1 に従い Daily.date を計算する。 */
export function computeDailyDate(input: DateInput): string {
  const startMs = Date.parse(input.startedAt);
  const otherIso = input.sleepStartAt ?? input.endedAt;
  if (!otherIso) return dateOfIso(input.startedAt);
  const otherMs = Date.parse(otherIso);
  const midMs = Math.floor((startMs + otherMs) / 2);
  const mid = new Date(midMs);
  // 深夜0時ちょうどの場合 → 前日扱い
  if (
    mid.getUTCHours() === 0 &&
    mid.getUTCMinutes() === 0 &&
    mid.getUTCSeconds() === 0 &&
    mid.getUTCMilliseconds() === 0
  ) {
    const prev = new Date(midMs - 1);
    return dateOfIso(prev.toISOString());
  }
  return dateOfIso(mid.toISOString());
}

export function resolveDaily(daily: Daily, ctx: ResolveDailyContext): ResolvedDaily {
  const startedAt = boundaryToInstant(daily.startBoundary, ctx);
  if (!startedAt) throw new Error(`Daily ${daily.id} startBoundary not resolvable`);

  const endedAt: string | null = daily.endBoundary
    ? endBoundaryToInstant(daily.endBoundary, ctx)
    : null;

  // 日付計算用に当デイリー内の Sleep.startedAt を特定する（睡眠あり）。
  let sleepStartAtForDate: string | undefined;
  // end boundary と対応する Sleep（kind=wake の場合）が対象。
  if (daily.endBoundary?.kind === "wake") {
    const a = ctx.sleepActivitiesById.get(daily.endBoundary.refId);
    sleepStartAtForDate = a?.startedAt;
  }

  let date: string;
  if (endedAt === null) {
    // §2.2 — in-progress Daily, use previousDailyDate + 1
    if (ctx.previousDailyDate) {
      const d = new Date(ctx.previousDailyDate + "T00:00:00.000Z");
      d.setUTCDate(d.getUTCDate() + 1);
      date = d.toISOString().slice(0, 10);
    } else {
      date = dateOfIso(startedAt);
    }
  } else if (sleepStartAtForDate) {
    date = computeDailyDate({ startedAt, sleepStartAt: sleepStartAtForDate });
  } else {
    date = computeDailyDate({ startedAt, endedAt });
  }

  return {
    ...daily,
    startedAt,
    endedAt,
    startKind: daily.startBoundary.kind,
    endKind: daily.endBoundary?.kind ?? null,
    date,
  };
}

/** デイリーのリストを時系列順に解決する。 */
export function resolveAllDailies(
  dailies: Daily[],
  ctxBase: Omit<ResolveDailyContext, "nextDailyStartedAt" | "previousDailyDate">,
): ResolvedDaily[] {
  // 第1パス — すべてのデイリーの startedAt を収集し、ペアリングに備える。
  const startInstants = dailies.map((d) => {
    const start =
      d.startBoundary.kind === "wake"
        ? ctxBase.sleepActivitiesById.get(d.startBoundary.refId)?.endedAt
        : ctxBase.separatorsById.get(d.startBoundary.refId)?.at;
    return start ?? "";
  });
  // 開始時刻でソートする
  const indexed = dailies.map((d, i) => ({ d, start: startInstants[i] }));
  indexed.sort((a, b) => a.start.localeCompare(b.start));

  const resolved: ResolvedDaily[] = [];
  for (let i = 0; i < indexed.length; i++) {
    const cur = indexed[i].d;
    const next = indexed[i + 1];
    const prev = resolved[i - 1];
    resolved.push(
      resolveDaily(cur, {
        ...ctxBase,
        nextDailyStartedAt: next?.start ?? null,
        previousDailyDate: prev?.date,
      }),
    );
  }
  return resolved;
}
