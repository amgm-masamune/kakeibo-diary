"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  completeActivity,
  deleteActivity,
  getActivity,
  listChildren,
} from "@/lib/db/activities";
import { listActivityTypes, listProjects, listPaymentLabels } from "@/lib/db/masters";
import type {
  Activity,
  ActivityId,
  ActivityType,
  PaymentLabel,
  Project,
} from "@/lib/domain/types";
import { durationLabel, formatTime, formatYen } from "@/lib/formatters";
import { sumAmounts } from "@/lib/domain/payment-aggregation";

export default function ActivityDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [activity, setActivity] = useState<Activity | null>(null);
  const [children, setChildren] = useState<Activity[]>([]);
  const [types, setTypes] = useState<ActivityType[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [labels, setLabels] = useState<PaymentLabel[]>([]);

  async function reload() {
    const a = await getActivity(params.id as ActivityId);
    setActivity(a ?? null);
    if (a) {
      setChildren(await listChildren(a.id));
    }
    setTypes(await listActivityTypes());
    setProjects(await listProjects(true));
    setLabels(await listPaymentLabels());
  }

  useEffect(() => {
    reload();
  }, [params.id]);

  if (!activity) return <div className="p-4 text-text-tertiary">読み込み中…</div>;

  const typesById = new Map(types.map((t) => [t.id, t]));
  const projectsById = new Map(projects.map((p) => [p.id, p]));
  const labelsById = new Map(labels.map((l) => [l.id, l]));
  const type = activity.typeId ? typesById.get(activity.typeId) : undefined;
  const myProjects = activity.projectIds.map((pid) => projectsById.get(pid)).filter(Boolean) as Project[];
  const total = sumAmounts(activity.payments);

  async function handleComplete() {
    if (!activity) return;
    await completeActivity(activity.id, new Date().toISOString());
    await reload();
  }
  async function handleDelete() {
    if (!activity) return;
    if (!confirm("削除しますか？")) return;
    await deleteActivity(activity.id);
    router.push("/");
  }

  return (
    <div className="max-w-md mx-auto pb-24">
      <header className="glass-header sticky top-0 z-30 px-4 py-3 flex items-center gap-2">
        <button type="button" onClick={() => router.back()} className="text-accent-600">
          戻る
        </button>
        <h1 className="flex-1 text-heading-md font-semibold truncate">{activity.title || "（無題）"}</h1>
        <Link href={`/activities/${activity.id}/edit`} className="text-accent-600">
          編集
        </Link>
      </header>

      <section className="px-4 pt-2 space-y-3">
        <div className="rounded-md border border-border bg-surface p-3">
          <div className="flex items-center gap-2 mb-2">
            {type && <span className="w-3 h-3 rounded-sm" style={{ background: type.color }} />}
            <span className="text-caption text-text-secondary">{type?.name ?? "種類なし"}</span>
          </div>
          <div className="text-body-md font-mono-num">
            {formatTime(activity.startedAt)}
            {activity.endedAt ? <> 〜 {formatTime(activity.endedAt)}</> : <span className="ml-2 text-warning">進行中</span>}
            <span className="ml-2 text-text-secondary">{durationLabel(activity.startedAt, activity.endedAt)}</span>
          </div>
          {activity.body && (
            <div className="mt-3 text-body-md whitespace-pre-wrap">{activity.body}</div>
          )}
        </div>

        {myProjects.length > 0 && (
          <div>
            <div className="text-caption text-text-secondary mb-1">所属プロジェクト</div>
            <div className="flex flex-wrap gap-1.5">
              {myProjects.map((p) => (
                <Link
                  key={p.id}
                  href={`/projects/${p.id}`}
                  className="text-caption px-2 py-0.5 rounded-pill"
                  style={{ background: p.color + "33" }}
                >
                  {p.title}
                </Link>
              ))}
            </div>
          </div>
        )}

        <div className="rounded-md border border-border bg-surface p-3">
          <div className="flex items-center justify-between mb-2">
            <div className="text-body-md font-semibold">支払いサマリ</div>
            <div className="font-mono-num text-body-md">{formatYen(total)}</div>
          </div>
          {activity.payments.length === 0 ? (
            <div className="text-caption text-text-tertiary">支払いはありません</div>
          ) : (
            <ul className="space-y-1">
              {activity.payments.map((p, idx) => {
                const label = p.labelId ? labelsById.get(p.labelId) : null;
                return (
                  <li key={idx} className="flex items-center justify-between text-caption">
                    <span>{label?.name ?? "未分類"}</span>
                    <span className="font-mono-num">{formatYen(p.amount)}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {children.length > 0 && (
          <div>
            <div className="text-caption text-text-secondary mb-1">サブアクティビティ</div>
            <ul className="space-y-1.5">
              {children.map((c) => (
                <li key={c.id}>
                  <Link href={`/activities/${c.id}`} className="block rounded-md border border-border bg-surface px-3 py-2 text-body-md">
                    <div className="font-semibold">{c.title}</div>
                    <div className="text-caption text-text-secondary font-mono-num">
                      {formatTime(c.startedAt)}{c.endedAt && <> 〜 {formatTime(c.endedAt)}</>}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        {activity.endedAt === null && (
          <button
            type="button"
            onClick={handleComplete}
            className="w-full py-3 rounded-md bg-gradient-primary text-white font-semibold shadow-accent"
          >
            完了 (現在時刻でセット)
          </button>
        )}

        <button
          type="button"
          onClick={handleDelete}
          className="w-full py-2 rounded-md border border-danger text-danger"
        >
          削除
        </button>
      </section>
    </div>
  );
}
