import { Badge } from "@/components/ui/badge";
import { formatTime, formatAmount } from "@/lib/utils";
import type { DailyRecord } from "@/lib/types";

type ActivityChild = DailyRecord["ownedActivities"][number];

interface TimelineItemProps {
  activity: ActivityChild;
  onClick: () => void;
}

export function TimelineItem({ activity, onClick }: TimelineItemProps) {
  const totalPayment = activity.payments.reduce((s: number, p: { amount: number }) => s + p.amount, 0);
  const tags = activity.recordTags.map((rt: { tag: { id: string; name: string } }) => rt.tag);

  return (
    <button
      className="w-full h-full text-left rounded-md border bg-card hover:bg-accent/50 transition-colors shadow-sm overflow-hidden px-2 py-1 flex flex-col"
      onClick={onClick}
    >
      <div className="flex items-start justify-between gap-1 min-w-0">
        <span className="text-xs font-medium truncate flex-1">{activity.title}</span>
        {totalPayment > 0 && (
          <span className="text-xs text-primary font-semibold shrink-0">{formatAmount(totalPayment)}</span>
        )}
      </div>
      <div className="text-xs text-muted-foreground mt-0.5">
        {formatTime(activity.startAt!)}
        {activity.endAt && ` 〜 ${formatTime(activity.endAt)}`}
      </div>
      {tags.length > 0 && (
        <div className="flex gap-1 mt-1 flex-wrap">
          {tags.map((tag) => (
            <Badge key={tag.id} variant="secondary" className="text-[10px] px-1 py-0">
              {tag.name}
            </Badge>
          ))}
        </div>
      )}
    </button>
  );
}
