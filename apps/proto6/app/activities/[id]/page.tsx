"use client";

import { use, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/lib/store";
import { Header } from "@/components/common/Header";
import { Button } from "@/components/common/Button";
import { TagChip } from "@/components/common/TagChip";
import { PaymentBar } from "@/components/common/PaymentBar";
import { TimelineView } from "@/components/timeline/TimelineView";
import { ActivityDrawer } from "@/components/drawer/ActivityDrawer";
import {
  formatDuration,
  formatTime,
  weekdayJP,
  ymdString,
  startOfDayJST,
} from "@/lib/formatters";

export default function ActivityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();

  const activities = useAppStore((s) => s.activities);
  const types = useAppStore((s) => s.activityTypes);
  const projects = useAppStore((s) => s.projects);
  const tags = useAppStore((s) => s.tags);
  const completeActivity = useAppStore((s) => s.completeActivity);
  const moveActivityIndent = useAppStore((s) => s.moveActivityIndent);
  const deleteActivity = useAppStore((s) => s.deleteActivity);

  const [drawerId, setDrawerId] = useState<string | null>(null);

  const activity = activities.find((a) => a.id === id);
  const children = useMemo(
    () =>
      activities
        .filter((a) => a.parentId === id)
        .sort(
          (a, b) =>
            new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime()
        ),
    [activities, id]
  );

  // Include the activity itself + descendants in the sub-timeline scope
  const scope = useMemo(() => {
    if (!activity) return [];
    const seen = new Set<string>();
    const visit = (curId: string) => {
      if (seen.has(curId)) return;
      seen.add(curId);
      activities
        .filter((a) => a.parentId === curId)
        .forEach((a) => visit(a.id));
    };
    visit(activity.id);
    return activities.filter((a) => seen.has(a.id) && a.id !== activity.id);
  }, [activities, activity]);

  if (!activity) {
    return (
      <>
        <Header title="アクティビティ" back />
        <div className="mx-auto max-w-[680px] px-3 py-10 text-center text-text-secondary">
          見つかりませんでした。
        </div>
      </>
    );
  }

  const type = activity.typeId ? types.find((t) => t.id === activity.typeId) : undefined;
  const projs = projects.filter((p) => activity.projectIds.includes(p.id));
  const tagList = tags.filter((t) => activity.tagIds.includes(t.id));
  const isOngoing = !activity.endedAt;
  const datePart = ymdString(activity.startedAt);
  const dateDate = startOfDayJST(datePart);

  return (
    <>
      <Header
        title="アクティビティ"
        back
        right={
          <Link
            href={`/activities/${id}/edit`}
            className="rounded-md px-2 py-1 text-[13px] font-medium text-accent-600 hover:bg-accent-50"
          >
            編集
          </Link>
        }
      />
      <div className="mx-auto max-w-[680px] space-y-4 px-3 py-3">
        {/* Date link */}
        <Link
          href={`/daily/${datePart}`}
          className="inline-flex items-center gap-1 rounded-pill bg-bg/60 px-3 py-1 text-[11px] font-medium text-text-secondary hover:bg-accent-50 hover:text-accent-600"
        >
          📅 {dateDate.getFullYear()}/{dateDate.getMonth() + 1}/{dateDate.getDate()} ({weekdayJP(activity.startedAt)})
        </Link>

        {/* Title block */}
        <section className="rounded-md border border-border bg-surface p-4 shadow-sm">
          <div className="flex flex-wrap items-center gap-1">
            {type && (
              <span
                className="rounded-pill px-2 py-px text-[11px] font-semibold uppercase tracking-wider text-white"
                style={{ backgroundColor: type.color }}
              >
                {type.name}
              </span>
            )}
            {isOngoing && (
              <span className="rounded-pill bg-[#F0AD4E] px-2 py-px text-[11px] font-semibold text-white">
                未完了
              </span>
            )}
            <span
              className="rounded-pill px-2 py-px text-[10px] font-semibold uppercase tracking-wider"
              style={{
                backgroundColor:
                  activity.importance === "High"
                    ? "#FFE5E1"
                    : activity.importance === "Low"
                    ? "#E5E7EB"
                    : "#D6ECF9",
                color:
                  activity.importance === "High"
                    ? "#B83A2C"
                    : activity.importance === "Low"
                    ? "#3F4248"
                    : "#185D8C",
              }}
            >
              {activity.importance}
            </span>
          </div>
          <h1 className="mt-2 font-display text-[28px] font-bold leading-tight">
            {activity.title}
          </h1>

          {/* Time bar */}
          <div className="mt-3 rounded-md border border-border bg-bg/40 px-3 py-3">
            <div className="flex items-center justify-between font-mono-num text-[16px]">
              <span className="font-semibold">{formatTime(activity.startedAt)}</span>
              <span className="text-text-tertiary">→</span>
              <span className="font-semibold">
                {activity.endedAt ? formatTime(activity.endedAt) : "進行中"}
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-pill bg-accent-100">
              <div
                className="h-full bg-gradient-primary"
                style={{ width: isOngoing ? "60%" : "100%" }}
              />
            </div>
            <div className="mt-1 text-center text-[12px] text-text-secondary">
              {formatDuration(activity.startedAt, activity.endedAt)}
            </div>
          </div>

          {activity.body && (
            <p className="mt-3 whitespace-pre-wrap text-[15px] leading-relaxed text-text-primary">
              {activity.body}
            </p>
          )}

          {(projs.length > 0 || tagList.length > 0) && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {projs.map((p) => (
                <Link
                  key={p.id}
                  href={`/projects/${p.id}`}
                  className="inline-flex items-center gap-1 rounded-pill px-2 py-0.5 text-[12px] font-medium"
                  style={{ backgroundColor: `${p.color}22`, color: p.color }}
                >
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-sm"
                    style={{ backgroundColor: p.color }}
                  />
                  {p.title}
                </Link>
              ))}
              {tagList.map((t) => (
                <TagChip key={t.id} name={`#${t.name}`} color={t.color} />
              ))}
            </div>
          )}

          <div className="mt-4 flex gap-2">
            {isOngoing && (
              <Button
                variant="primary"
                onClick={() =>
                  completeActivity(activity.id, new Date().toISOString())
                }
              >
                ✓ いま完了
              </Button>
            )}
            <Button variant="secondary">
              <Link href={`/activities/${activity.id}/edit`}>編集</Link>
            </Button>
            <div className="flex-1" />
            <Button
              variant="danger"
              onClick={() => {
                if (confirm("削除しますか？")) {
                  deleteActivity(activity.id);
                  router.back();
                }
              }}
            >
              削除
            </Button>
          </div>
        </section>

        {/* Payment summary */}
        <section className="rounded-md border border-border bg-surface p-4 shadow-sm">
          <h2 className="mb-2 font-display text-[16px] font-semibold">支払い</h2>
          <PaymentBar payments={activity.payments} />
        </section>

        {/* Sub-timeline */}
        <section className="rounded-md border border-border bg-surface p-4 shadow-sm">
          <h2 className="mb-2 font-display text-[16px] font-semibold">
            紐づくアクティビティ ({scope.length})
          </h2>
          {scope.length > 0 ? (
            <TimelineView
              activities={scope}
              activityTypes={types}
              projects={projects}
              tags={tags}
              onOpenDrawer={(aid) => setDrawerId(aid)}
              onAddNext={(aid) =>
                router.push(`/activities/new?prev=${encodeURIComponent(aid)}`)
              }
              onAddChild={(aid) =>
                router.push(`/activities/new?parent=${encodeURIComponent(aid)}`)
              }
              onIndentIn={(aid) => moveActivityIndent(aid, "in")}
              onIndentOut={(aid) => moveActivityIndent(aid, "out")}
              onComplete={(aid) =>
                completeActivity(aid, new Date().toISOString())
              }
            />
          ) : (
            <p className="text-[13px] text-text-tertiary">
              子アクティビティはありません。
            </p>
          )}
        </section>
      </div>

      <ActivityDrawer
        open={drawerId !== null}
        activity={activities.find((a) => a.id === drawerId) ?? null}
        activityTypes={types}
        projects={projects}
        tags={tags}
        onClose={() => setDrawerId(null)}
        onComplete={(aid, end) => {
          completeActivity(aid, end);
          setDrawerId(null);
        }}
      />
    </>
  );
}
