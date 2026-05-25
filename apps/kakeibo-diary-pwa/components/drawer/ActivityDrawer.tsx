"use client";
import { useMemo } from "react";
import { useAtom, useSetAtom } from "jotai";
import { useRouter } from "next/navigation";
import { completeActivity } from "@/lib/db/activities";
import { sumAmounts } from "@/lib/domain/payment-aggregation";
import { durationShort, formatTime, formatYen, minutesBetween } from "@/lib/formatters";
import type {
  Activity,
  ActivityType,
  PaymentLabel,
  Project,
  Tag,
} from "@/lib/domain/types";
import { KIND_STYLES, inferKind } from "@/lib/domain/kind";
import { Icon } from "@/components/icons/Icon";
import { Pill } from "@/components/ui/Pill";
import { Sheet } from "@/components/ui/Sheet";
import { completeModalOpenAtom, drawerActivityAtom } from "@/state/ui";
import { CompleteModal } from "./CompleteModal";

export interface ActivityDrawerProps {
  /** Maps used to resolve names/colors for the activity in focus. */
  activityTypesById: Map<string, ActivityType>;
  projectsById: Map<string, Project>;
  tagsById?: Map<string, Tag>;
  paymentLabelsById?: Map<string, PaymentLabel>;
}

export function ActivityDrawer({
  activityTypesById,
  projectsById,
  tagsById,
  paymentLabelsById,
}: ActivityDrawerProps) {
  const [activity, setActivity] = useAtom(drawerActivityAtom);
  const setCompleteOpen = useSetAtom(completeModalOpenAtom);

  return (
    <>
      <Sheet
        open={activity !== null}
        onClose={() => setActivity(null)}
        ariaLabel="アクティビティ詳細"
      >
        {activity && (
          <DrawerBody
            activity={activity}
            activityTypesById={activityTypesById}
            projectsById={projectsById}
            tagsById={tagsById}
            paymentLabelsById={paymentLabelsById}
            onComplete={() => setCompleteOpen(true)}
            onClose={() => setActivity(null)}
          />
        )}
      </Sheet>
      <CompleteModal />
    </>
  );
}

interface BodyProps extends ActivityDrawerProps {
  activity: Activity;
  onComplete: () => void;
  onClose: () => void;
}

function DrawerBody({
  activity,
  activityTypesById,
  projectsById,
  tagsById,
  paymentLabelsById,
  onComplete,
  onClose,
}: BodyProps) {
  const router = useRouter();
  const type = activity.typeId ? activityTypesById.get(activity.typeId) : undefined;
  const kind = inferKind(type?.name);
  const style = KIND_STYLES[kind];
  const dur = minutesBetween(activity.startedAt, activity.endedAt);
  const pay = sumAmounts(activity.payments);
  const incomplete = activity.endedAt === null;
  const projects = activity.projectIds
    .map((id) => projectsById.get(id))
    .filter((p): p is Project => p !== undefined);
  const tags = tagsById
    ? activity.tagIds.map((id) => tagsById.get(id)).filter((t): t is Tag => t !== undefined)
    : [];
  const payLabels = paymentLabelsById
    ? activity.payments
        .map((p) => (p.labelId ? paymentLabelsById.get(p.labelId)?.name : undefined))
        .filter((n): n is string => !!n)
    : [];

  const arc = useMemo(() => buildDialArc(activity.startedAt, activity.endedAt), [activity.startedAt, activity.endedAt]);

  return (
    <div className="px-4 pb-6 max-h-[78vh] overflow-y-auto">
      <div className="flex flex-wrap items-center gap-1.5">
        <Pill background={style.color} color="white">
          <Icon name={style.icon} size={11} />
          <span>{style.label}</span>
        </Pill>
        {tags.map((t) => (
          <Pill key={t.id}>#{t.name}</Pill>
        ))}
        <Pill className="ml-auto" background={importanceBg(activity.importance)} color="#A55F1B">
          ● {activity.importance.toUpperCase()}
        </Pill>
      </div>

      <h2 className="mt-2 font-display text-[22px] leading-tight text-ink-1">
        {activity.title || "（無題）"}
      </h2>

      <div className="mt-3 flex items-center gap-4 rounded-md border border-divider bg-surface-2 px-3 py-3">
        <svg className="w-20 h-20 shrink-0" viewBox="0 0 100 100" aria-hidden>
          <circle cx="50" cy="50" r="38" fill="none" stroke="var(--divider)" strokeWidth="4" />
          <path d={arc} fill="none" stroke={style.color} strokeWidth="6" strokeLinecap="round" />
          <circle cx="50" cy="50" r="2" fill="var(--ink-3)" />
          <line x1="50" y1="8" x2="50" y2="13" stroke="var(--ink-4)" strokeWidth="1" />
          <line x1="92" y1="50" x2="87" y2="50" stroke="var(--ink-4)" strokeWidth="1" />
          <line x1="50" y1="92" x2="50" y2="87" stroke="var(--ink-4)" strokeWidth="1" />
          <line x1="8" y1="50" x2="13" y2="50" stroke="var(--ink-4)" strokeWidth="1" />
        </svg>
        <div>
          <div className="font-en font-semibold text-ink-1 text-[15px]">
            {formatTime(activity.startedAt)}
            <span className="mx-1 text-ink-4 font-bold">→</span>
            {activity.endedAt ? formatTime(activity.endedAt) : "いま"}
          </div>
          <div className="text-[12px] text-ink-3 mt-0.5">経過時間 {durationShort(dur)}</div>
        </div>
      </div>

      {activity.body && (
        <div className="mt-3 rounded-md border border-divider bg-surface px-3 py-2.5 text-[13px] leading-relaxed text-ink-2 whitespace-pre-wrap">
          {activity.body}
        </div>
      )}

      {pay > 0 && (
        <div className="mt-3 flex items-center justify-between rounded-md border border-divider bg-surface px-3 py-2.5">
          <div>
            <div className="font-en text-[10px] tracking-[0.18em] font-bold text-ink-4">PAYMENT</div>
            <div className="text-[12px] font-semibold text-ink-3 mt-0.5">{payLabels.join(" / ")}</div>
          </div>
          <div className="font-en text-[18px] font-bold text-ink-1">{formatYen(pay)}</div>
        </div>
      )}

      {projects.map((p) => (
        <button
          key={p.id}
          type="button"
          onClick={() => router.push(`/projects/${p.id}`)}
          className="mt-2 w-full flex items-center gap-2 rounded-md border border-divider bg-surface px-3 py-2 text-left hover:bg-surface-2"
        >
          <span
            aria-hidden
            className="w-6 h-6 rounded-md font-en text-white text-[11px] font-bold inline-flex items-center justify-center"
            style={{ background: p.color }}
          >
            {p.icon ?? p.title.slice(0, 1)}
          </span>
          <span className="font-semibold text-ink-1">{p.title}</span>
          <Icon name="chev-right" size={16} className="ml-auto text-ink-4" />
        </button>
      ))}

      <div className="mt-4 grid grid-cols-2 gap-2">
        {incomplete && (
          <button
            type="button"
            onClick={onComplete}
            className="col-span-2 inline-flex items-center justify-center gap-2 bg-accent-500 text-white font-semibold rounded-md py-3 shadow-sm hover:bg-accent-600"
          >
            <Icon name="check" size={16} />
            完了する
          </button>
        )}
        <button
          type="button"
          onClick={() => router.push(`/activities/${activity.id}`)}
          className="inline-flex items-center justify-center gap-1.5 rounded-md border border-divider bg-surface px-3 py-2.5 text-[13px] font-semibold"
        >
          <Icon name="list" size={14} />
          詳細
        </button>
        <button
          type="button"
          onClick={() => router.push(`/activities/${activity.id}/edit`)}
          className="inline-flex items-center justify-center gap-1.5 rounded-md border border-divider bg-surface px-3 py-2.5 text-[13px] font-semibold"
        >
          <Icon name="pencil" size={14} />
          編集
        </button>
        <button
          type="button"
          onClick={onClose}
          className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-md border border-divider bg-surface px-3 py-2 text-[13px] text-ink-3"
        >
          閉じる
        </button>
      </div>
    </div>
  );
}

function importanceBg(imp: Activity["importance"]): string {
  switch (imp) {
    case "high": return "var(--imp-high)";
    case "low":  return "var(--imp-low)";
    default:     return "var(--surface-2)";
  }
}

function buildDialArc(startIso: string, endIso: string | null): string {
  const startMin = isoToMinuteOfDay(startIso);
  const endMin = endIso ? isoToMinuteOfDay(endIso) : startMin + 1;
  const startA = (startMin / (24 * 60)) * 360 - 90;
  const endA = (endMin / (24 * 60)) * 360 - 90;
  const polar = (a: number, r: number): [number, number] => [
    50 + r * Math.cos((a * Math.PI) / 180),
    50 + r * Math.sin((a * Math.PI) / 180),
  ];
  const [sx, sy] = polar(startA, 38);
  const [ex, ey] = polar(endA, 38);
  const large = endA - startA > 180 ? 1 : 0;
  return `M ${sx} ${sy} A 38 38 0 ${large} 1 ${ex} ${ey}`;
}

function isoToMinuteOfDay(iso: string): number {
  const d = new Date(iso);
  return d.getHours() * 60 + d.getMinutes();
}

export async function handleCompleteFromDrawer(activityId: string): Promise<void> {
  await completeActivity(activityId as Activity["id"], new Date().toISOString());
}
