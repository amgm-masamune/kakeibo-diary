"use client";

import { useState } from "react";
import type { Daily, Tag } from "@/lib/types";
import type { DailyRange } from "@/lib/daily";
import { formatAmount, formatTime, weekdayJP, startOfDayJST } from "@/lib/formatters";
import { TagChip } from "@/components/common/TagChip";
import { Button } from "@/components/common/Button";

interface Props {
  daily?: Daily;
  range?: DailyRange;
  totalPay: number;
  tags: Tag[];
  onSave: (body: string, tagIds: string[]) => void;
}

export function DailySummaryCard({
  daily,
  range,
  totalPay,
  tags,
  onSave,
}: Props) {
  const [editing, setEditing] = useState(false);
  const [body, setBody] = useState(daily?.body ?? "");
  const [tagIds, setTagIds] = useState<string[]>(daily?.tagIds ?? []);

  const dateLabel = (() => {
    if (!range) return "—";
    const d = startOfDayJST(range.id);
    return `${d.getMonth() + 1}/${d.getDate()}`;
  })();

  return (
    <section className="overflow-hidden rounded-md border border-border bg-surface shadow-sm">
      <div className="px-4 py-3" style={{ background: "var(--gradient-hero)" }}>
        <div className="flex items-baseline gap-3">
          <div className="font-display text-display-lg font-bold leading-none text-text-primary">
            {dateLabel}
          </div>
          {range && (
            <div className="text-[13px] font-semibold text-text-secondary">
              {weekdayJP(range.wakeAt)}曜日
            </div>
          )}
        </div>
        {range && (
          <div className="mt-2 flex items-center gap-2 font-mono-num text-[13px] text-text-secondary">
            <span className="font-semibold text-text-primary">
              {formatTime(range.wakeAt)}
            </span>
            <span className="text-text-tertiary">起床</span>
            <span className="text-text-tertiary">—</span>
            {range.bedAt ? (
              <>
                <span className="font-semibold text-text-primary">
                  {formatTime(range.bedAt)}
                </span>
                <span className="text-text-tertiary">就寝</span>
              </>
            ) : (
              <span className="text-text-tertiary italic">就寝未記録</span>
            )}
            {range.nextWakeAt && (
              <>
                <span className="text-text-tertiary">—</span>
                <span className="font-semibold text-text-primary">
                  {formatTime(range.nextWakeAt)}
                </span>
                <span className="text-text-tertiary">起床</span>
              </>
            )}
          </div>
        )}
      </div>

      <div className="border-t border-border px-4 py-3">
        {!editing ? (
          <button
            onClick={() => setEditing(true)}
            className="block w-full text-left"
            aria-label="本文を編集"
          >
            {daily?.body ? (
              <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-text-primary">
                {daily.body}
              </p>
            ) : (
              <p className="text-[13px] italic text-text-tertiary">
                タップしてこの日の本文を書く
              </p>
            )}
            {tagIds.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {tags
                  .filter((t) => tagIds.includes(t.id))
                  .map((t) => (
                    <TagChip key={t.id} name={`#${t.name}`} color={t.color} />
                  ))}
              </div>
            )}
          </button>
        ) : (
          <div className="space-y-2">
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="min-h-24 w-full resize-y rounded-md border border-border bg-surface px-3 py-2 text-[14px] focus:border-accent-500 focus:outline-none"
              placeholder="今日の本文を書く"
            />
            <div>
              <div className="mb-1 text-[11px] font-medium uppercase tracking-wider text-text-tertiary">
                タグ
              </div>
              <div className="flex flex-wrap gap-1.5">
                {tags.map((t) => (
                  <TagChip
                    key={t.id}
                    name={`#${t.name}`}
                    color={t.color}
                    selected={tagIds.includes(t.id)}
                    onClick={() =>
                      setTagIds((ids) =>
                        ids.includes(t.id)
                          ? ids.filter((x) => x !== t.id)
                          : [...ids, t.id]
                      )
                    }
                  />
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button
                variant="ghost"
                onClick={() => {
                  setEditing(false);
                  setBody(daily?.body ?? "");
                  setTagIds(daily?.tagIds ?? []);
                }}
              >
                キャンセル
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  onSave(body, tagIds);
                  setEditing(false);
                }}
              >
                保存
              </Button>
            </div>
          </div>
        )}
      </div>

      {totalPay > 0 && (
        <div className="flex items-center justify-between border-t border-border px-4 py-2.5">
          <span className="text-[11px] font-medium uppercase tracking-wider text-text-tertiary">
            この日の支払い合計
          </span>
          <span className="font-mono-num text-[18px] font-bold text-accent-700">
            {formatAmount(totalPay)}
          </span>
        </div>
      )}
    </section>
  );
}
