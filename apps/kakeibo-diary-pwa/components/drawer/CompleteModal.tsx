"use client";
import { useEffect, useState } from "react";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { Icon } from "@/components/icons/Icon";
import { Modal } from "@/components/ui/Modal";
import { completeActivity } from "@/lib/db/activities";
import { completeModalOpenAtom, drawerActivityAtom } from "@/state/ui";

/**
 * Modal launched from the drawer when finishing an in-progress activity.
 * Pre-fills now() but lets the user nudge it by ±5 minutes.
 */
export function CompleteModal() {
  const [open, setOpen] = useAtom(completeModalOpenAtom);
  const activity = useAtomValue(drawerActivityAtom);
  const setDrawer = useSetAtom(drawerActivityAtom);
  const [hour, setHour] = useState(0);
  const [minute, setMinute] = useState(0);

  useEffect(() => {
    if (open) {
      const n = new Date();
      setHour(n.getHours());
      setMinute(n.getMinutes());
    }
  }, [open]);

  const pad = (n: number) => n.toString().padStart(2, "0");
  const dateLabel = new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

  async function confirm() {
    if (!activity) return;
    const end = new Date();
    end.setHours(hour, minute, 0, 0);
    await completeActivity(activity.id, end.toISOString());
    setOpen(false);
    setDrawer(null);
  }

  return (
    <Modal open={open} onClose={() => setOpen(false)} ariaLabel="アクティビティを完了">
      <div className="p-5">
        <h3 className="font-display text-[18px] font-semibold text-ink-1">アクティビティを完了</h3>
        <p className="text-[13px] text-ink-3 mt-1">
          終了日時を確認してください。現在時刻がプリセットされています。
        </p>
        <div className="my-4 rounded-md border border-divider bg-surface-2 px-3 py-4 text-center">
          <div className="font-en text-[36px] font-bold text-ink-1 leading-none">{pad(hour)}:{pad(minute)}</div>
          <div className="font-en text-[10px] tracking-[0.18em] font-bold text-ink-3 mt-2">TODAY · {dateLabel}</div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setMinute((m) => Math.max(0, m - 5))}
            className="rounded-md border border-divider bg-surface py-2.5 text-[13px] font-semibold"
          >
            −5分
          </button>
          <button
            type="button"
            onClick={() => setMinute((m) => Math.min(59, m + 5))}
            className="rounded-md border border-divider bg-surface py-2.5 text-[13px] font-semibold"
          >
            +5分
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2 mt-3">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-md border border-divider bg-surface py-2.5 text-[13px]"
          >
            キャンセル
          </button>
          <button
            type="button"
            onClick={confirm}
            className="rounded-md bg-accent-500 text-white py-2.5 text-[13px] font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <Icon name="check" size={14} />
            完了
          </button>
        </div>
      </div>
    </Modal>
  );
}
