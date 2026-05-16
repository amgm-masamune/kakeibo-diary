import * as React from "react";
import { trpc } from "../../lib/trpc";
import { Badge } from "../ui/Badge";
import { SYSTEM_TAG_NAMES } from "@kakeibo/proto3-domain";

interface Props {
  value: string[];
  onChange: (next: string[]) => void;
  /** Exclude these tag names from the picker (default: special types like デイリー when not relevant). */
  excludeNames?: string[];
}

export const TagMultiSelect: React.FC<Props> = ({
  value,
  onChange,
  excludeNames = [
    SYSTEM_TAG_NAMES.DAILY,
    SYSTEM_TAG_NAMES.MONTHLY,
    SYSTEM_TAG_NAMES.YEARLY,
  ],
}) => {
  const { data = [] } = trpc.tag.list.useQuery();
  const visible = data.filter((t) => !excludeNames.includes(t.name));

  const toggle = (id: string) => {
    onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  };

  return (
    <div className="flex flex-wrap gap-1">
      {visible.map((t) => {
        const on = value.includes(t.id);
        return (
          <button
            type="button"
            key={t.id}
            onClick={() => toggle(t.id)}
            className={`rounded-full border px-2 py-0.5 text-xs ${
              on
                ? "border-slate-900 bg-slate-900 text-white"
                : "border-slate-300 bg-white text-slate-700"
            }`}
            style={
              on && t.color
                ? { backgroundColor: t.color, borderColor: t.color }
                : undefined
            }
          >
            {t.name}
          </button>
        );
      })}
    </div>
  );
};

export const TagBadges: React.FC<{ tags: { name: string; color: string | null }[] }> = ({
  tags,
}) => (
  <div className="flex flex-wrap gap-1">
    {tags.map((t) => (
      <Badge key={t.name} color={t.color}>
        {t.name}
      </Badge>
    ))}
  </div>
);
