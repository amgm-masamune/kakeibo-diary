import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Timeline } from "./Timeline";
import { FAB } from "./FAB";
import { RecordDrawer } from "./RecordDrawer";
import { formatDateShort, formatDateParam } from "@/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Route } from "@/routes/daily.$date";
import { addDays, subDays, parseISO } from "date-fns";

export function DailyPage() {
  const { date } = Route.useParams();
  const navigate = useNavigate();

  const [drawerState, setDrawerState] = useState<{
    open: boolean;
    mode: "view" | "edit" | "create";
    recordId?: string;
    initialDailyId?: string;
    initialParentId?: string;
    initialTagIds?: string[];
  }>({ open: false, mode: "create" });

  const { data: daily, isLoading, refetch } = trpc.daily.getByDate.useQuery({ date });

  const startDailyMutation = trpc.daily.start.useMutation({
    onSuccess: () => refetch(),
  });

  const currentDate = parseISO(date);

  function goPrev() {
    navigate({ to: "/daily/$date", params: { date: formatDateParam(subDays(currentDate, 1)) } });
  }
  function goNext() {
    navigate({ to: "/daily/$date", params: { date: formatDateParam(addDays(currentDate, 1)) } });
  }

  function openCreate(opts?: { parentId?: string; tagIds?: string[] }) {
    setDrawerState({
      open: true,
      mode: "create",
      initialDailyId: daily?.id,
      initialParentId: opts?.parentId,
      initialTagIds: opts?.tagIds,
    });
  }

  function openView(recordId: string) {
    setDrawerState({ open: true, mode: "view", recordId });
  }

  function handleStartDaily() {
    startDailyMutation.mutate({
      date: new Date(date + "T00:00:00").toISOString(),
      closePrevAt: new Date().toISOString(),
    });
  }

  return (
    <div className="flex flex-col h-full">
      {/* Date navigation header */}
      <div className="sticky top-0 bg-background border-b z-10">
        <div className="flex items-center justify-between px-4 py-3">
          <Button variant="ghost" size="icon" onClick={goPrev}>
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-base font-semibold">{formatDateShort(currentDate)}</h1>
          <Button variant="ghost" size="icon" onClick={goNext}>
            <ChevronRight className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Timeline area */}
      <div className="flex-1 overflow-auto relative">
        {isLoading ? (
          <div className="flex items-center justify-center py-12 text-muted-foreground">
            読み込み中...
          </div>
        ) : !daily ? (
          <div className="flex flex-col items-center justify-center py-16 gap-4">
            <p className="text-muted-foreground">この日のデイリーがまだ開始されていません</p>
            <Button
              onClick={handleStartDaily}
              disabled={startDailyMutation.isPending}
            >
              ＋ デイリーを開始
            </Button>
          </div>
        ) : (
          <Timeline
            daily={daily}
            onActivityClick={openView}
          />
        )}
      </div>

      {/* FAB */}
      {daily && (
        <FAB
          onCreateNew={() => openCreate()}
          onCreateWithParent={(parentId) => openCreate({ parentId })}
          onCreateWithTags={(tagIds) => openCreate({ tagIds })}
        />
      )}

      {/* Bottom drawer */}
      <RecordDrawer
        state={drawerState}
        onClose={() => setDrawerState((s) => ({ ...s, open: false }))}
        onEdit={(id) => setDrawerState({ open: true, mode: "edit", recordId: id })}
        onSaved={() => { refetch(); setDrawerState((s) => ({ ...s, open: false })); }}
      />
    </div>
  );
}
