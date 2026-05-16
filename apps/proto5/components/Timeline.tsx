'use client';

import { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import {
  KIND_SLEEP,
  activitiesOfDaily,
  buildActivityIndex,
  collectDirectPayments,
} from '@/lib/domain';
import type { Activity, Daily, Payment, Project } from '@/lib/domain';
import { useApp } from '@/lib/store/store';
import { KindChip } from './KindChip';
import { Yen } from './Yen';

interface TimelineItem {
  kind: 'hour' | 'project-open' | 'project-close' | 'activity';
  // for activity
  activity?: Activity;
  depth?: number;
  isFirstSibling?: boolean;
  isLastSibling?: boolean;
  // for hour
  hourLabel?: string;
  // for project header
  project?: Project;
}

function fmtHM(d: Date) {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function Timeline({ dateStr }: { dateStr: string }) {
  const activities = useApp((s) => s.activities);
  const projects = useApp((s) => s.projects);
  const payments = useApp((s) => s.payments);
  const editMode = useApp((s) => s.editMode);
  const openDrawer = useApp((s) => s.openDrawer);

  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);

  const daily: Daily = useMemo(() => {
    const [y, m, d] = dateStr.split('-').map(Number);
    const noon = new Date(y, (m ?? 1) - 1, d ?? 1, 12, 0, 0, 0);
    const wakeUps = activities
      .filter((a) => a.kindIds.includes(KIND_SLEEP) && !!a.endAt)
      .map((a) => ({ id: a.id, t: new Date(a.endAt!).getTime() }))
      .sort((x, yy) => x.t - yy.t);
    const at = noon.getTime();
    const startW = [...wakeUps].reverse().find((w) => w.t <= at);
    const endW = wakeUps.find((w) => w.t > at);
    const startIso = startW
      ? new Date(startW.t).toISOString()
      : new Date(y, (m ?? 1) - 1, (d ?? 1), 0, 0, 0).toISOString();
    return { start: startIso, end: endW ? new Date(endW.t).toISOString() : undefined };
  }, [activities, dateStr]);

  // 該当デイリーのアクティビティ群
  const items = useMemo(() => activitiesOfDaily(daily, activities), [daily, activities]);

  // 階層的に並べる（DFS）
  const rendered = useMemo(() => buildItems(items, projects), [items, projects]);

  const projectsById = useMemo(() => {
    const m = new Map<string, Project>();
    for (const p of projects) m.set(p.id, p);
    return m;
  }, [projects]);

  const isNowInDaily = (() => {
    if (!now) return false;
    const t = now.getTime();
    const s = new Date(daily.start).getTime();
    const e = daily.end ? new Date(daily.end).getTime() : t + 3600_000;
    return t >= s && t <= e;
  })();

  return (
    <section className="px-5 mt-5 pb-32 relative">
      <div className="flex items-baseline gap-3 pb-2">
        <div className="text-[0.62rem] tracking-wider3 text-sumi-mute font-display">
          帳　面
        </div>
        <div className="flex-1 chapter-rule" />
        <div className="text-[0.6rem] tracking-wider2 text-sumi-faint font-display">
          {rendered.activityCount}件
        </div>
      </div>

      {rendered.entries.length === 0 && (
        <EmptyState />
      )}

      <ol className="relative pt-1">
        {rendered.entries.map((entry, i) => {
          if (entry.kind === 'hour') {
            const isNowHour =
              now &&
              entry.hourLabel === `${String(now.getHours()).padStart(2, '0')}:00` &&
              isNowInDaily;
            return (
              <li
                key={`h-${i}`}
                className="relative pl-14 mt-3 mb-1 animate-fade-up"
                style={{ animationDelay: `${i * 16}ms` }}
              >
                <div className="flex items-center gap-2 -ml-14">
                  <span
                    className={clsx(
                      'font-num text-[0.66rem] tabular-nums w-12 text-right',
                      isNowHour ? 'text-shu' : 'text-sumi-faint',
                    )}
                  >
                    {entry.hourLabel}
                  </span>
                  <div
                    className={clsx(
                      'flex-1 h-px',
                      isNowHour ? 'bg-shu/50' : 'bg-sumi/10',
                    )}
                  />
                  {isNowHour && (
                    <span className="text-[0.55rem] tracking-wider2 text-shu font-display animate-pulse-slow">
                      ▼ いま
                    </span>
                  )}
                </div>
              </li>
            );
          }

          if (entry.kind === 'project-open') {
            const p = entry.project!;
            return (
              <li
                key={`po-${i}`}
                className="mt-2 mb-1 pl-14 animate-fade-up"
                style={{ animationDelay: `${i * 16}ms` }}
              >
                <div className="flex items-center gap-2 -ml-14">
                  <span className="font-num text-[0.55rem] text-shu/70 w-12 text-right tabular-nums">
                    ▼
                  </span>
                  <div className="flex-1 flex items-baseline gap-2">
                    <span className="font-display text-[0.78rem] tracking-wider2 text-shu-deep">
                      {p.title}
                    </span>
                    <div className="flex-1 h-px bg-shu/20" />
                    <button className="text-[0.6rem] tracking-wider2 text-shu/70 hover:text-shu font-display border border-shu/25 px-1.5 rounded-sm">
                      ＋兄弟追加
                    </button>
                  </div>
                </div>
              </li>
            );
          }
          if (entry.kind === 'project-close') {
            return (
              <li key={`pc-${i}`} className="pl-14 mb-2">
                <div className="-ml-14 flex items-center gap-2">
                  <span className="w-12" />
                  <span className="font-num text-[0.55rem] text-shu/40 w-3">▲</span>
                  <div className="flex-1 h-px bg-shu/10" />
                </div>
              </li>
            );
          }

          const a = entry.activity!;
          const depth = entry.depth ?? 0;
          const directPays = collectDirectPayments(a.id, payments);
          const sumPay = directPays.reduce((s, p) => s + p.amount, 0);
          const isSleep = a.kindIds.includes(KIND_SLEEP);
          const startD = new Date(a.startAt);
          const endD = a.endAt ? new Date(a.endAt) : null;
          const isOngoing = !endD;

          return (
            <li
              key={a.id}
              className="relative pl-14 group animate-fade-up"
              style={{ animationDelay: `${Math.min(i * 22, 600)}ms` }}
            >
              {/* 時刻 column */}
              <div className="absolute left-0 top-1.5 w-12 text-right font-num text-[0.66rem] tabular-nums leading-tight">
                <div className={clsx('text-sumi-soft', isOngoing && 'text-shu')}>
                  {fmtHM(startD)}
                </div>
                {endD ? (
                  <div className="text-sumi-faint text-[0.6rem] mt-0.5">
                    {fmtHM(endD)}
                  </div>
                ) : (
                  <div className="text-shu/70 text-[0.6rem] mt-0.5 animate-pulse-slow">
                    継続
                  </div>
                )}
              </div>

              {/* 階層インデント＋朱の括弧 */}
              <div
                className="relative py-2 pl-3 my-1"
                style={{ marginLeft: `${depth * 14}px` }}
              >
                {/* 朱の括弧（depth>0 のとき） */}
                {depth > 0 && (
                  <>
                    <span
                      className="absolute left-0 top-2 bottom-2 w-px"
                      style={{ background: 'rgba(200, 57, 46, 0.35)' }}
                    />
                    <span
                      className="absolute left-0 top-3 h-px w-2"
                      style={{ background: 'rgba(200, 57, 46, 0.35)' }}
                    />
                  </>
                )}

                <button
                  className="w-full text-left"
                  onClick={() => openDrawer(a.id)}
                >
                  <div className="flex items-start gap-2 flex-wrap">
                    {a.kindIds.map((kid) => (
                      <KindChip key={kid} kindId={kid} />
                    ))}
                    <h3
                      className={clsx(
                        'font-display text-[1.02rem] leading-tight tracking-wide',
                        isSleep ? 'text-aizome italic' : 'text-sumi',
                        !a.isPrimary && 'opacity-50',
                      )}
                    >
                      {a.title}
                    </h3>
                    {sumPay > 0 && (
                      <span className="ml-auto inline-flex items-baseline gap-1 text-shu-deep">
                        <Yen amount={sumPay} size="md" />
                      </span>
                    )}
                  </div>

                  {a.body && (
                    <p className="mt-1 text-[0.74rem] text-sumi-soft leading-relaxed font-sans">
                      {a.body}
                    </p>
                  )}

                  {/* 補足：所属プロジェクト */}
                  {a.projectIds.length > 0 && (
                    <div className="mt-1 text-[0.62rem] text-sumi-mute tracking-wider2 font-display">
                      {a.projectIds.map((pid, idx) => {
                        const p = projectsById.get(pid);
                        if (!p) return null;
                        return (
                          <span key={pid}>
                            {idx > 0 && <span className="text-sumi-faint">　·　</span>}
                            <span>{p.title}</span>
                          </span>
                        );
                      })}
                    </div>
                  )}
                </button>

                {/* 編集モード時のSNS風ボタン群 */}
                {editMode && (
                  <div className="mt-2 flex items-center gap-1 opacity-90">
                    <SnsBtn label="＋次" />
                    <SnsBtn label="＋下" />
                    <SnsBtn label="編集" />
                    <span className="flex-1" />
                    <HierBtn label="←" />
                    <HierBtn label="→" />
                    {entry.isFirstSibling && <HierBtn label="↑" />}
                    {entry.isLastSibling && <HierBtn label="↓" />}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function SnsBtn({ label }: { label: string }) {
  return (
    <button className="px-2 h-6 text-[0.65rem] tracking-wider2 font-display text-sumi-soft border border-sumi/20 rounded-sm hover:bg-washi-deep transition-colors">
      {label}
    </button>
  );
}

function HierBtn({ label }: { label: string }) {
  return (
    <button className="w-6 h-6 text-[0.7rem] font-num text-shu/70 border border-shu/30 rounded-sm hover:bg-shu/10 hover:text-shu transition-colors">
      {label}
    </button>
  );
}

function EmptyState() {
  return (
    <div className="mt-8 text-center font-display text-sumi-mute py-12">
      <div className="text-xs tracking-wider3">この日 記すことなし</div>
      <div className="mt-3 text-[0.65rem] text-sumi-faint tracking-wider2">
        ＋ボタンで筆を取る
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────
// 描画用のフラットなエントリ列を構築する
// ──────────────────────────────────────────────────────────────
function buildItems(items: Activity[], projects: Project[]): { entries: TimelineItem[]; activityCount: number } {
  const projectsById = new Map<string, Project>();
  for (const p of projects) projectsById.set(p.id, p);

  // 親子DFSフラット化
  const byParent = new Map<string | null, Activity[]>();
  for (const a of items) {
    const k = a.parentActivityId ?? null;
    const arr = byParent.get(k) ?? [];
    arr.push(a);
    byParent.set(k, arr);
  }
  for (const arr of byParent.values()) {
    arr.sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());
  }

  type Flat = { a: Activity; depth: number; isFirst: boolean; isLast: boolean };
  const flat: Flat[] = [];
  function dfs(parentKey: string | null, depth: number) {
    const arr = byParent.get(parentKey) ?? [];
    arr.forEach((a, i) => {
      flat.push({ a, depth, isFirst: i === 0, isLast: i === arr.length - 1 });
      dfs(a.id, depth + 1);
    });
  }
  dfs(null, 0);

  // hour markers と project group の挿入
  const entries: TimelineItem[] = [];
  let prevHour: number | null = null;
  let currentGroup: { projectId: string; depth: number } | null = null;

  for (const { a, depth, isFirst, isLast } of flat) {
    const d = new Date(a.startAt);
    const h = d.getHours();
    if (prevHour === null || h !== prevHour) {
      entries.push({ kind: 'hour', hourLabel: `${String(h).padStart(2, '0')}:00` });
      prevHour = h;
    }

    // 直接プロジェクトの判定（最初の projectId のみグループ化対象とする）
    // 親アクティビティから来たプロジェクトは「直接」ではない
    const directProjectId = depth === 0 ? a.projectIds[0] : undefined;
    if (directProjectId) {
      if (!currentGroup || currentGroup.projectId !== directProjectId) {
        if (currentGroup) entries.push({ kind: 'project-close' });
        const p = projectsById.get(directProjectId);
        if (p) {
          entries.push({ kind: 'project-open', project: p });
          currentGroup = { projectId: directProjectId, depth };
        }
      }
    } else if (depth === 0 && currentGroup) {
      entries.push({ kind: 'project-close' });
      currentGroup = null;
    }

    entries.push({
      kind: 'activity',
      activity: a,
      depth,
      isFirstSibling: isFirst,
      isLastSibling: isLast,
    });
  }
  if (currentGroup) entries.push({ kind: 'project-close' });

  return { entries, activityCount: flat.length };
}
