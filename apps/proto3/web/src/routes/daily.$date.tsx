import { createFileRoute } from "@tanstack/react-router";
import * as React from "react";
import { trpc } from "../lib/trpc";
import { DateNav } from "../components/daily/DateNav";
import { Timeline } from "../components/daily/Timeline";
import { FAB } from "../components/daily/FAB";
import { RecordDrawer } from "../components/daily/RecordDrawer";
import { Button } from "../components/ui/Button";
import type { DrawerState, RecordWithRelations } from "../components/daily/types";
import { formatDateTime } from "../lib/utils";

export const Route = createFileRoute("/daily/$date")({
  component: DailyPage,
});

function DailyPage() {
  const { date } = Route.useParams();
  const utils = trpc.useUtils();
  const { data } = trpc.daily.getByDate.useQuery({ date });
  const startMut = trpc.daily.start.useMutation({
    onSuccess: () => utils.daily.getByDate.invalidate(),
  });

  const [editMode, setEditMode] = React.useState(false);
  const [drawer, setDrawer] = React.useState<DrawerState>({ mode: "closed" });

  const daily = data?.daily ?? null;
  const activities = (data?.activities ?? []) as RecordWithRelations[];

  const openNewActivity = (preset?: {
    parentId?: string;
    parentTitle?: string | null;
    startAt?: string;
    endAt?: string | null;
  }) => {
    const startAt = preset?.startAt ?? new Date().toISOString();
    setDrawer({
      mode: "create",
      preset: {
        type: "ACTIVITY",
        title: "",
        body: "",
        parentId: preset?.parentId ?? null,
        parentTitle: preset?.parentTitle ?? null,
        tagIds: [],
        startAt,
        endAt: preset?.endAt ?? startAt,
        isPrimary: true,
      },
    });
  };

  return (
    <div className="relative">
      <DateNav date={date} />

      {/* Daily detail */}
      <div className="border-b border-slate-200 px-3 py-2">
        {daily ? (
          <button
            className="w-full text-left"
            onClick={() =>
              setDrawer({
                mode: "view",
                target: daily as unknown as RecordWithRelations,
                goEdit: () =>
                  setDrawer({
                    mode: "edit",
                    target: daily as unknown as RecordWithRelations,
                  }),
              })
            }
          >
            <div className="text-xs text-slate-500">デイリー</div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">{daily.title}</span>
              <span className="text-[10px] text-slate-400">
                {formatDateTime(daily.startAt)}
                {daily.endAt ? ` 〜 ${formatDateTime(daily.endAt)}` : " 〜 進行中"}
              </span>
            </div>
          </button>
        ) : (
          <div className="flex flex-col items-stretch gap-2">
            <div className="text-sm text-slate-500">
              この日のデイリーはまだ作成されていません。
            </div>
            <Button
              onClick={() => startMut.mutate({ date })}
              disabled={startMut.isPending}
              size="sm"
            >
              + デイリーを開始
            </Button>
          </div>
        )}
      </div>

      <Timeline
        activities={activities}
        dailyId={daily?.id ?? null}
        editMode={editMode}
        onSelect={(r) =>
          setDrawer({
            mode: "view",
            target: r,
            goEdit: () => setDrawer({ mode: "edit", target: r }),
          })
        }
        onAddChild={(parent) =>
          openNewActivity({
            parentId: parent.id,
            parentTitle: parent.title,
            startAt: (parent.endAt ?? new Date()).toISOString(),
          })
        }
        onAddNext={(after) =>
          openNewActivity({
            parentId: after.parent?.id,
            parentTitle: after.parent?.title ?? null,
            startAt: (after.endAt ?? new Date()).toISOString(),
          })
        }
        onAddRoot={() =>
          openNewActivity({
            parentId: daily?.id,
            parentTitle: daily?.title,
          })
        }
      />

      <FAB
        editMode={editMode}
        onToggle={() => setEditMode((v) => !v)}
        onNew={() =>
          openNewActivity({ parentId: daily?.id, parentTitle: daily?.title })
        }
        onFromParent={() =>
          openNewActivity({ parentId: daily?.id, parentTitle: daily?.title })
        }
        onFromTag={() => openNewActivity()}
      />

      <RecordDrawer
        state={drawer}
        onClose={() => setDrawer({ mode: "closed" })}
      />
    </div>
  );
}
