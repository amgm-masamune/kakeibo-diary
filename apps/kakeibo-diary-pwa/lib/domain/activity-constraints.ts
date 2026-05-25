import type { Activity, ActivityId } from "./types";

export interface TimeUpdate {
  startedAt?: string;
  endedAt?: string | null;
}

export interface ConstraintError {
  kind: "sibling-zero-length";
  message: string;
  activityId: ActivityId;
}

export interface ConstraintResult {
  /** Map<ActivityId, TimeUpdate> — partial time updates per activity (including the target). */
  updates: Map<string, TimeUpdate>;
  errors: ConstraintError[];
}

export interface ResolveInput {
  target: Activity;
  /** Sibling activities under the same parent, sorted by orderIndex ascending. */
  siblings: Activity[];
  /** Ancestor chain: ancestors[0] = direct parent, ancestors[1] = grandparent, ... */
  ancestors: Activity[];
}

/**
 * Resolves §4.1 (parent enclosure) and §4.2 (sibling collision) for one targeted edit.
 *
 * Returns the set of time updates required for `target`, its ancestors, and previous siblings.
 * Caller is responsible for persisting them in a single transaction.
 */
export function resolveTimeConstraints(input: ResolveInput): ConstraintResult {
  const { target, siblings, ancestors } = input;
  const updates = new Map<string, TimeUpdate>();
  const errors: ConstraintError[] = [];

  let { startedAt: ts, endedAt: te } = target;

  // §4.1 — propagate child range to ancestors
  let currentStart = ts;
  let currentEnd = te;
  for (const ancestor of ancestors) {
    const aStart = updates.get(ancestor.id)?.startedAt ?? ancestor.startedAt;
    const aEnd = updates.get(ancestor.id)?.endedAt ?? ancestor.endedAt;

    let nextStart = aStart;
    let nextEnd = aEnd;
    if (currentStart < aStart) nextStart = currentStart;
    if (currentEnd !== null && (aEnd === null || currentEnd > aEnd)) nextEnd = currentEnd;

    if (nextStart !== aStart || nextEnd !== aEnd) {
      updates.set(ancestor.id, { startedAt: nextStart, endedAt: nextEnd });
    }
    currentStart = nextStart;
    currentEnd = nextEnd;
  }

  // §4.2 — sibling collision with the immediate previous sibling
  const sorted = [...siblings].sort((a, b) => a.orderIndex - b.orderIndex);
  const prev = sorted.filter((s) => s.orderIndex < target.orderIndex).pop();
  if (prev) {
    const prevEnd = prev.endedAt;
    if (prevEnd !== null && prevEnd > ts) {
      const newEnd = ts;
      if (newEnd <= prev.startedAt) {
        errors.push({
          kind: "sibling-zero-length",
          message: "直前のアクティビティの長さが0以下になります。",
          activityId: prev.id,
        });
      } else {
        updates.set(prev.id, { endedAt: newEnd });
      }
    }
  }

  return { updates, errors };
}

// ====== Conflict detection (UI hinting) ======
export type Conflict =
  | { kind: "parent-overrun"; parentId: ActivityId }
  | { kind: "sibling-overlap"; siblingId: ActivityId };

export interface DetectInput {
  draft: Activity;
  siblings: Activity[];
  ancestors: Activity[];
}

export function detectConflicts(input: DetectInput): Conflict[] {
  const out: Conflict[] = [];
  const direct = input.ancestors[0];
  if (direct) {
    if (input.draft.startedAt < direct.startedAt) out.push({ kind: "parent-overrun", parentId: direct.id });
    if (
      input.draft.endedAt !== null &&
      direct.endedAt !== null &&
      input.draft.endedAt > direct.endedAt
    ) {
      out.push({ kind: "parent-overrun", parentId: direct.id });
    }
  }
  const sorted = [...input.siblings].sort((a, b) => a.orderIndex - b.orderIndex);
  const prev = sorted.filter((s) => s.orderIndex < input.draft.orderIndex).pop();
  if (prev && prev.endedAt !== null && prev.endedAt > input.draft.startedAt) {
    out.push({ kind: "sibling-overlap", siblingId: prev.id });
  }
  return out;
}
