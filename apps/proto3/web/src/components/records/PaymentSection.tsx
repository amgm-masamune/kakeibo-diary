import * as React from "react";
import { trpc } from "../../lib/trpc";
import { Button } from "../ui/Button";
import { Input, Label } from "../ui/Input";
import { yen } from "../../lib/utils";

interface Props {
  recordId: string;
  payments: { id: string; amount: number; category: string; note?: string | null }[];
}

export const PaymentSection: React.FC<Props> = ({ recordId, payments }) => {
  const utils = trpc.useUtils();
  const [openForm, setOpenForm] = React.useState(false);
  const [category, setCategory] = React.useState("食費");
  const [amount, setAmount] = React.useState("");
  const [note, setNote] = React.useState("");

  const createMut = trpc.payment.create.useMutation({
    onSuccess: () => {
      utils.record.getById.invalidate();
      setOpenForm(false);
      setAmount("");
      setNote("");
    },
  });
  const deleteMut = trpc.payment.delete.useMutation({
    onSuccess: () => utils.record.getById.invalidate(),
  });

  return (
    <div className="rounded border border-slate-200 bg-white p-2">
      <div className="mb-1 flex items-center justify-between">
        <div className="text-xs font-medium text-slate-600">支払い</div>
        <button
          onClick={() => setOpenForm((v) => !v)}
          className="text-xs text-slate-500 hover:text-slate-700"
        >
          {openForm ? "閉じる" : "+ 追加"}
        </button>
      </div>
      {payments.length === 0 ? (
        <div className="text-xs text-slate-500">直接の支払いはありません。</div>
      ) : (
        <ul className="space-y-1">
          {payments.map((p) => (
            <li
              key={p.id}
              className="flex items-center justify-between text-sm"
            >
              <span>
                <span className="text-[10px] text-slate-500">{p.category}</span>{" "}
                {p.note && (
                  <span className="text-[10px] text-slate-400">({p.note})</span>
                )}
              </span>
              <span className="flex items-center gap-2">
                <span className="text-amber-700">{yen(p.amount)}</span>
                <button
                  onClick={() => deleteMut.mutate({ id: p.id })}
                  className="text-xs text-slate-400 hover:text-red-600"
                >
                  削除
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {openForm && (
        <div className="mt-2 space-y-2 border-t border-slate-100 pt-2">
          <div>
            <Label>カテゴリ</Label>
            <Input value={category} onChange={(e) => setCategory(e.target.value)} />
          </div>
          <div>
            <Label>金額</Label>
            <Input
              type="number"
              value={amount}
              min={0}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div>
            <Label>メモ</Label>
            <Input value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <Button
            size="sm"
            disabled={!amount || createMut.isPending}
            onClick={() =>
              createMut.mutate({
                recordId,
                category,
                amount: Number(amount),
                note: note || null,
              })
            }
          >
            追加
          </Button>
        </div>
      )}
    </div>
  );
};
