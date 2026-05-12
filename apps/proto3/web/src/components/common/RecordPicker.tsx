import * as React from "react";
import { trpc } from "../../lib/trpc";
import { Input } from "../ui/Input";
import { Button } from "../ui/Button";

interface Props {
  value: { id: string; title: string } | null;
  onChange: (next: { id: string; title: string } | null) => void;
  placeholder?: string;
  /** Pass true when the parent is allowed to be created on the fly as a PROJECT. */
  allowCreate?: boolean;
}

/**
 * 親レコード選択コンボボックス。
 * - 検索 → 候補から選択
 * - 候補に無ければ「『XX』を新規プロジェクトとして作成」を選択可能（allowCreate=true 時）
 */
export const RecordPicker: React.FC<Props> = ({
  value,
  onChange,
  placeholder = "親レコードを検索...",
  allowCreate = true,
}) => {
  const [q, setQ] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const { data = [] } = trpc.record.search.useQuery({ q }, { enabled: open });
  const createMut = trpc.record.create.useMutation();
  const utils = trpc.useUtils();

  const handleCreate = async () => {
    if (!q.trim()) return;
    const created = await createMut.mutateAsync({
      type: "PROJECT",
      title: q.trim(),
    });
    onChange({ id: created.id, title: created.title });
    setOpen(false);
    setQ("");
    utils.record.search.invalidate();
  };

  return (
    <div className="relative">
      {value ? (
        <div className="flex items-center gap-2">
          <span className="rounded bg-slate-100 px-2 py-1 text-sm">
            {value.title}
          </span>
          <button
            type="button"
            className="text-xs text-slate-500 hover:text-slate-700"
            onClick={() => onChange(null)}
          >
            クリア
          </button>
        </div>
      ) : (
        <>
          <Input
            value={q}
            placeholder={placeholder}
            onChange={(e) => setQ(e.target.value)}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
          />
          {open && (
            <div className="absolute z-20 mt-1 w-full max-h-60 overflow-y-auto rounded-md border border-slate-200 bg-white shadow">
              {data.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className="block w-full px-3 py-2 text-left text-sm hover:bg-slate-100"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onChange({ id: r.id, title: r.title });
                    setOpen(false);
                    setQ("");
                  }}
                >
                  <span className="text-xs text-slate-500 mr-1">[{r.type}]</span>
                  {r.title}
                </button>
              ))}
              {allowCreate && q.trim().length > 0 && (
                <button
                  type="button"
                  className="block w-full border-t border-slate-200 px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleCreate();
                  }}
                >
                  「{q}」を新規プロジェクトとして作成
                </button>
              )}
              {data.length === 0 && !allowCreate && (
                <div className="px-3 py-2 text-sm text-slate-500">
                  該当するレコードがありません
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export const RecordPickerInline: React.FC<{
  onPick: (next: { id: string; title: string }) => void;
}> = ({ onPick }) => {
  const [value, setValue] = React.useState<{ id: string; title: string } | null>(null);
  React.useEffect(() => {
    if (value) onPick(value);
  }, [value, onPick]);
  return <RecordPicker value={value} onChange={setValue} />;
};
