import { useState } from "react";
import { useParams, useNavigate } from "@tanstack/react-router";
import { Plus, X, FileText, Tag as TagIcon } from "lucide-react";
import { trpc, type RouterOutputs } from "../lib/trpc";
import { formatTime, formatAmount, formatDateParam } from "../lib/utils";
import { parseISO } from "date-fns";
import { Button } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import { RecordDrawer } from "../components/RecordDrawer";
import { WeekCalendar } from "../components/WeekCalendar";

type DrawerState =
  | { open: false }
  | { open: true; mode: "view" | "edit"; recordId: string; dailyId: string }
  | { open: true; mode: "create"; dailyId: string; tagId?: string; parentId?: string };

type DailyData = NonNullable<RouterOutputs["daily"]["getByDate"]>;
type OwnedActivity = DailyData["ownedActivities"][number];

export function DailyPage() {
  const { date } = useParams({ from: "/daily/$date" });
  const navigate = useNavigate();
  const [drawer, setDrawer] = useState<DrawerState>({ open: false });
  const [fabOpen, setFabOpen] = useState(false);

  const { data: daily, refetch } = trpc.daily.getByDate.useQuery({ date });
  const startMutation = trpc.daily.startToday.useMutation({
    onSuccess: () => refetch(),
  });
  const { data: tags } = trpc.tag.list.useQuery();

  function navigateToDate(d: string) {
    navigate({ to: "/daily/$date", params: { date: d } });
  }

  const totalPayment =
    daily?.ownedActivities.reduce(
      (sum, a) => sum + a.payments.reduce((s, p) => s + p.amount, 0),
      0
    ) ?? 0;

  const topLevelActivities = (daily?.ownedActivities ?? []).filter(
    (a) => !a.parentId || a.parentId === daily?.id
  );

  const timelineEntries = buildTimeline(topLevelActivities);

  return (
    <div className="min-h-full">
      {/* Week/Month Calendar - sticky */}
      <div className="sticky top-0 z-10">
        <WeekCalendar selectedDate={date} onSelectDate={navigateToDate} />
      </div>

      {!daily ? (
        <div className="flex flex-col items-center justify-center py-12 gap-4">
          <p className="text-gray-500 text-sm">この日のデイリーがありません</p>
          <Button
            onClick={() => startMutation.mutate({ closePrevAt: undefined })}
            disabled={startMutation.isPending}
          >
            デイリーを開始
          </Button>
        </div>
      ) : (
        <>
          {/* Daily Activity Header */}
          <div
            className="mx-4 mt-3 mb-2 p-3 bg-blue-50 rounded-lg cursor-pointer border border-blue-100"
            onClick={() =>
              setDrawer({ open: true, mode: "view", recordId: daily.id, dailyId: daily.id })
            }
          >
            <div className="flex justify-between items-start">
              <div>
                <p className="font-semibold text-sm">{daily.title}</p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {formatTime(daily.startAt!)} 〜{" "}
                  {daily.endAt ? formatTime(daily.endAt) : "進行中"}
                </p>
              </div>
              {totalPayment > 0 && (
                <span className="text-sm font-medium text-blue-700">
                  {formatAmount(totalPayment)}
                </span>
              )}
            </div>
          </div>

          {/* Timeline */}
          <div className="px-4 pb-24">
            {topLevelActivities.length === 0 ? (
              <p className="text-center text-gray-400 text-sm py-8">
                アクティビティがありません
              </p>
            ) : (
              <div>
                {timelineEntries.map((entry, i) =>
                  entry.type === "hour" ? (
                    <HourDivider key={`hour-${entry.hour}-${i}`} hour={entry.hour} />
                  ) : (
                    <ActivityRow
                      key={entry.activity.id}
                      activity={entry.activity}
                      dailyId={daily.id}
                      onOpen={(id) =>
                        setDrawer({ open: true, mode: "view", recordId: id, dailyId: daily.id })
                      }
                    />
                  )
                )}
              </div>
            )}
          </div>

          {/* FAB */}
          <div className="fixed bottom-20 right-4 flex flex-col items-end gap-2 z-30">
            {fabOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setFabOpen(false)}
                />
                <div className="relative z-30 flex flex-col items-end gap-2">
                  <FabMenuItem
                    label="新規作成"
                    icon={<FileText size={16} />}
                    onClick={() => {
                      setFabOpen(false);
                      setDrawer({ open: true, mode: "create", dailyId: daily.id });
                    }}
                  />
                  {tags
                    ?.filter((t) => !["デイリー"].includes(t.name))
                    .slice(0, 3)
                    .map((tag) => (
                      <FabMenuItem
                        key={tag.id}
                        label={tag.name + "から作成"}
                        icon={<TagIcon size={16} />}
                        onClick={() => {
                          setFabOpen(false);
                          setDrawer({
                            open: true,
                            mode: "create",
                            dailyId: daily.id,
                            tagId: tag.id,
                          });
                        }}
                      />
                    ))}
                </div>
              </>
            )}
            <button
              className="w-14 h-14 bg-blue-600 text-white rounded-full shadow-lg flex items-center justify-center z-30"
              onClick={() => setFabOpen((v) => !v)}
            >
              {fabOpen ? <X size={24} /> : <Plus size={24} />}
            </button>
          </div>
        </>
      )}

      {drawer.open && (
        <RecordDrawer
          state={drawer}
          onClose={() => setDrawer({ open: false })}
          onSaved={() => {
            refetch();
            setDrawer({ open: false });
          }}
          onOpenRecord={(id) =>
            setDrawer({
              open: true,
              mode: "view",
              recordId: id,
              dailyId: drawer.dailyId,
            })
          }
        />
      )}
    </div>
  );
}

// ---- Timeline helpers ----

type TimelineEntry =
  | { type: "hour"; hour: number }
  | { type: "activity"; activity: OwnedActivity };

function buildTimeline(activities: OwnedActivity[]): TimelineEntry[] {
  const entries: TimelineEntry[] = [];
  let lastHour = -1;
  for (const act of activities) {
    if (act.startAt) {
      const hour = new Date(act.startAt).getHours();
      if (hour !== lastHour) {
        entries.push({ type: "hour", hour });
        lastHour = hour;
      }
    }
    entries.push({ type: "activity", activity: act });
  }
  return entries;
}

function HourDivider({ hour }: { hour: number }) {
  return (
    <div className="flex items-center gap-2 py-1.5 first:pt-0">
      <span className="text-xs text-gray-400 w-10 text-right shrink-0">
        {String(hour).padStart(2, "0")}:00
      </span>
      <div className="flex-1 border-t border-gray-200" />
    </div>
  );
}

function ActivityRow({
  activity,
  dailyId,
  onOpen,
}: {
  activity: OwnedActivity;
  dailyId: string;
  onOpen: (id: string) => void;
}) {
  const children = activity.children ?? [];

  return (
    <div className="mb-1">
      <div
        className="flex items-start gap-2 pl-12 pr-3 py-2 bg-white rounded-lg border border-gray-200 cursor-pointer hover:bg-gray-50"
        onClick={() => onOpen(activity.id)}
      >
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm truncate">{activity.title}</p>
          <p className="text-xs text-gray-500 mt-0.5">
            {activity.startAt ? formatTime(activity.startAt) : ""}
            {" 〜 "}
            {activity.endAt ? formatTime(activity.endAt) : "..."}
          </p>
          {activity.recordTags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-1">
              {activity.recordTags.map((rt) => (
                <Badge key={rt.tagId} color={rt.tag.color}>
                  {rt.tag.name}
                </Badge>
              ))}
            </div>
          )}
        </div>
        {activity.payments.length > 0 && (
          <span className="text-xs text-gray-600 whitespace-nowrap shrink-0">
            {formatAmount(activity.payments.reduce((s, p) => s + p.amount, 0))}
          </span>
        )}
      </div>

      {/* Sub-activities */}
      {children.length > 0 && (
        <div className="ml-12 mt-0.5 pl-3 border-l-2 border-gray-100 space-y-0.5">
          {children.map((child) => (
            <div
              key={child.id}
              className="flex items-start gap-2 pr-3 py-1.5 bg-gray-50 rounded-lg border border-gray-100 cursor-pointer hover:bg-gray-100"
              onClick={() => onOpen(child.id)}
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm truncate">{child.title}</p>
                <p className="text-xs text-gray-500">
                  {child.startAt ? formatTime(child.startAt) : ""}
                  {" 〜 "}
                  {child.endAt ? formatTime(child.endAt) : "..."}
                </p>
                {child.recordTags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-0.5">
                    {child.recordTags.map((rt) => (
                      <Badge key={rt.tagId} color={rt.tag.color}>
                        {rt.tag.name}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
              {child.payments.length > 0 && (
                <span className="text-xs text-gray-600 whitespace-nowrap shrink-0">
                  {formatAmount(child.payments.reduce((s, p) => s + p.amount, 0))}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function FabMenuItem({
  label,
  icon,
  onClick,
}: {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-2 bg-white rounded-full px-4 py-2 shadow-md text-sm font-medium border border-gray-200 hover:bg-gray-50 z-30"
    >
      {icon}
      {label}
    </button>
  );
}
