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
  /** ISO datetime — the startedAt of the next Daily (used as this Daily's endedAt for Sleep-less Daily computation). */
  nextDailyStartedAt: string | null;
  /** Previous Daily's date (YYYY-MM-DD) — used only when current Daily is in-progress (no endBoundary). */
  previousDailyDate?: string;
}

function boundaryToInstant(b: BoundaryRef, ctx: ResolveDailyContext): string | null {
  if (b.kind === "wake") {
    const a = ctx.sleepActivitiesById.get(b.refId);
    return a?.endedAt ?? null;
  }
  // separator (startBoundary)
  const s = ctx.separatorsById.get(b.refId);
  return s?.at ?? null;
}

function endBoundaryToInstant(b: BoundaryRef, ctx: ResolveDailyContext): string | null {
  if (b.kind === "wake") {
    // end boundary "wake" means the *next* sleep — so the Daily ends at that sleep's startedAt.
    const a = ctx.sleepActivitiesById.get(b.refId);
    return a?.startedAt ?? null;
  }
  const s = ctx.separatorsById.get(b.refId);
  return s?.at ?? null;
}

/** Returns YYYY-MM-DD for the given local-equivalent ISO datetime. */
function dateOfIso(iso: string): string {
  return iso.slice(0, 10);
}

export interface DateInput {
  startedAt: string;
  sleepStartAt?: string;
  endedAt?: string;
}

/** Compute Daily.date per §2.1. */
export function computeDailyDate(input: DateInput): string {
  const startMs = Date.parse(input.startedAt);
  const otherIso = input.sleepStartAt ?? input.endedAt;
  if (!otherIso) return dateOfIso(input.startedAt);
  const otherMs = Date.parse(otherIso);
  const midMs = Math.floor((startMs + otherMs) / 2);
  const mid = new Date(midMs);
  // If midnight exactly → previous day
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

  // Find Sleep.startedAt inside this Daily for date computation (Sleep-containing case).
  let sleepStartAtForDate: string | undefined;
  // The Sleep aligned with the *end* boundary (if kind=wake) is the one we want.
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

/** Resolve a list of Dailies in chronological order. */
export function resolveAllDailies(
  dailies: Daily[],
  ctxBase: Omit<ResolveDailyContext, "nextDailyStartedAt" | "previousDailyDate">,
): ResolvedDaily[] {
  // First pass — collect startedAt of every Daily so we can pair them.
  const startInstants = dailies.map((d) => {
    const start =
      d.startBoundary.kind === "wake"
        ? ctxBase.sleepActivitiesById.get(d.startBoundary.refId)?.endedAt
        : ctxBase.separatorsById.get(d.startBoundary.refId)?.at;
    return start ?? "";
  });
  // Sort by start instant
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
