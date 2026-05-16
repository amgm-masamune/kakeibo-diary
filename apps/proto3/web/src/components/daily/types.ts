import type { RecordType } from "@kakeibo/proto3-domain";

export interface RecordWithRelations {
  id: string;
  type: RecordType;
  title: string;
  body: string | null;
  isPrimary: boolean;
  startAt: Date | null;
  endAt: Date | null;
  parent?: { id: string; title: string; type: RecordType } | null;
  recordTags: { tag: { id: string; name: string; color: string | null } }[];
  payments: { id: string; amount: number; category: string }[];
}

/** Date or ISO string → "YYYY-MM-DDTHH:mm" for datetime-local inputs */
export const toDatetimeLocal = (d: Date | string | null | undefined): string => {
  if (!d) return "";
  const date = d instanceof Date ? d : new Date(d);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}T${p(date.getHours())}:${p(date.getMinutes())}`;
};

export const fromDatetimeLocal = (v: string): string | null =>
  v ? new Date(v).toISOString() : null;

export interface RecordDraft {
  type: RecordType;
  title: string;
  body: string;
  parentId: string | null;
  parentTitle: string | null;
  tagIds: string[];
  startAt: string | null;
  endAt: string | null;
  isPrimary: boolean;
}

export type DrawerState =
  | { mode: "closed" }
  | {
      mode: "view";
      target: RecordWithRelations;
      goEdit?: () => void;
    }
  | {
      mode: "edit";
      target: RecordWithRelations;
    }
  | {
      mode: "create";
      preset?: Partial<RecordDraft>;
    };
