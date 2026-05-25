"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { db } from "@/lib/db";
import { updateDailyBody } from "@/lib/db/dailies";
import type { Daily } from "@/lib/domain/types";

export default function DailyEditPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [daily, setDaily] = useState<Daily | null>(null);
  const [body, setBody] = useState("");

  useEffect(() => {
    db().dailies.get(params.id).then((d) => {
      setDaily(d ?? null);
      setBody(d?.body ?? "");
    });
  }, [params.id]);

  if (!daily) return <div className="p-4 text-text-tertiary">読み込み中…</div>;

  async function handleSave() {
    if (!daily) return;
    await updateDailyBody(daily.id, body);
    router.back();
  }

  return (
    <div className="max-w-md mx-auto pb-24">
      <header className="glass-header sticky top-0 z-30 px-4 py-3 flex items-center gap-2">
        <button onClick={() => router.back()} type="button" className="text-accent-600">戻る</button>
        <h1 className="flex-1 text-heading-md font-semibold">デイリー編集</h1>
        <button onClick={handleSave} type="button" className="px-4 py-1.5 rounded-md bg-gradient-primary text-white font-semibold">保存</button>
      </header>
      <div className="px-4 space-y-3">
        <label className="block">
          <span className="text-caption text-text-secondary">1日のメモ</span>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="mt-1 w-full px-3 py-2 rounded-md border border-border bg-surface min-h-[180px]"
          />
        </label>
        <div className="text-caption text-text-tertiary">
          注: 起床/就寝時刻の変更は、対応する Sleep アクティビティを直接編集してください。
        </div>
      </div>
    </div>
  );
}
