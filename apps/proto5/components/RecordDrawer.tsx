'use client';

import { useEffect } from 'react';
import clsx from 'clsx';
import { useApp } from '@/lib/store/store';
import { collectDirectPayments, isActivity, isProject } from '@/lib/domain';
import { KindChip } from './KindChip';
import { TagChip } from './TagChip';
import { Yen } from './Yen';

function fmtDT(iso: string) {
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function RecordDrawer() {
  const drawer = useApp((s) => s.drawer);
  const close = useApp((s) => s.closeDrawer);
  const activities = useApp((s) => s.activities);
  const projects = useApp((s) => s.projects);
  const payments = useApp((s) => s.payments);
  const tags = useApp((s) => s.tags);

  const isOpen = drawer.mode !== 'closed';

  useEffect(() => {
    if (!isOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [isOpen, close]);

  const record = drawer.targetId
    ? [...activities, ...projects].find((r) => r.id === drawer.targetId)
    : null;

  const directPays = record && isActivity(record) ? collectDirectPayments(record.id, payments) : [];
  const sumPay = directPays.reduce((s, p) => s + p.amount, 0);

  const parent =
    record && isActivity(record) && record.parentActivityId
      ? activities.find((a) => a.id === record.parentActivityId)
      : null;

  const recProjects =
    record && isActivity(record)
      ? record.projectIds
          .map((pid) => projects.find((p) => p.id === pid))
          .filter(Boolean)
      : [];

  const recTags = record
    ? record.tagIds.map((tid) => tags.find((t) => t.id === tid)).filter(Boolean)
    : [];

  return (
    <>
      {/* backdrop */}
      <div
        onClick={close}
        className={clsx(
          'fixed inset-0 z-40 transition-opacity duration-300',
          isOpen ? 'opacity-100 bg-sumi/20 backdrop-blur-sm' : 'opacity-0 pointer-events-none',
        )}
      />
      {/* sheet */}
      <div
        className={clsx(
          'fixed left-1/2 -translate-x-1/2 bottom-0 w-full max-w-[430px] z-50 sheet rounded-t-md',
          'transition-transform duration-400 ease-[cubic-bezier(0.22,0.61,0.36,1)]',
          isOpen ? 'translate-y-0' : 'translate-y-full',
        )}
        style={{ maxHeight: '80dvh' }}
      >
        {/* handle */}
        <div className="pt-2 flex justify-center">
          <div className="w-9 h-1 rounded-full bg-sumi/25" />
        </div>

        {!record && (
          <div className="p-8 text-center font-display text-sumi-mute">
            記録が見つかりません
          </div>
        )}

        {record && (
          <div className="px-5 pt-4 pb-8 overflow-y-auto" style={{ maxHeight: 'calc(80dvh - 20px)' }}>
            {/* タイトル */}
            <div className="flex items-baseline gap-2">
              <div className="text-[0.6rem] tracking-wider3 text-sumi-mute font-display">
                {isActivity(record) ? '活' : '志'}
              </div>
              <h2 className="font-display text-[1.4rem] leading-tight text-sumi flex-1">
                {record.title}
              </h2>
              <button onClick={close} className="btn-ghost w-8 h-8 text-xl">
                ×
              </button>
            </div>

            <div className="chapter-rule mt-3 mb-4" />

            {/* メタ情報 */}
            <dl className="space-y-3 text-[0.78rem]">
              {record.kindIds.length > 0 && (
                <Row label="種類">
                  <div className="flex flex-wrap gap-1.5">
                    {record.kindIds.map((kid) => (
                      <KindChip key={kid} kindId={kid} />
                    ))}
                  </div>
                </Row>
              )}
              {recTags.length > 0 && (
                <Row label="札">
                  <div className="flex flex-wrap gap-2">
                    {recTags.map((t) => t && <TagChip key={t.id} tag={t} />)}
                  </div>
                </Row>
              )}
              {parent && (
                <Row label="親">
                  <span className="font-display text-sumi">{parent.title}</span>
                </Row>
              )}
              {recProjects.length > 0 && (
                <Row label="系統">
                  <ul className="space-y-0.5">
                    {recProjects.map(
                      (p) =>
                        p && (
                          <li key={p.id} className="font-display text-sumi-soft">
                            <span className="text-shu/70 mr-1">·</span>
                            {p.title}
                          </li>
                        ),
                    )}
                  </ul>
                </Row>
              )}
              {isActivity(record) && (
                <Row label="刻">
                  <div className="font-num tabular-nums text-sumi">
                    {fmtDT(record.startAt)}
                    <span className="text-sumi-faint mx-2">—</span>
                    {record.endAt ? (
                      fmtDT(record.endAt)
                    ) : (
                      <span className="text-shu italic font-display">継続中</span>
                    )}
                  </div>
                </Row>
              )}
              {sumPay > 0 && (
                <Row label="合計">
                  <span className="text-shu-deep">
                    <Yen amount={sumPay} size="lg" />
                  </span>
                </Row>
              )}
              {isProject(record) && (
                <Row label="状態">
                  <span className="font-display text-sumi-soft">
                    {record.isArchived ? 'アーカイブ済' : '活動中'}
                  </span>
                </Row>
              )}
            </dl>

            {record.body && (
              <div className="mt-5 px-4 py-3 bg-washi border-l-2 border-shu/50">
                <div className="text-[0.6rem] tracking-wider3 text-sumi-mute font-display mb-1">
                  記
                </div>
                <p className="text-[0.82rem] text-sumi-soft leading-relaxed">
                  {record.body}
                </p>
              </div>
            )}

            {/* 支払い詳細 */}
            {directPays.length > 0 && (
              <div className="mt-5">
                <div className="flex items-baseline gap-3">
                  <span className="text-[0.62rem] tracking-wider3 text-sumi-mute font-display">
                    会 計
                  </span>
                  <div className="flex-1 chapter-rule" />
                </div>
                <ul className="mt-2 space-y-1.5">
                  {directPays.map((p) => (
                    <li
                      key={p.id}
                      className="flex items-baseline gap-3 py-1.5 border-b border-sumi/8"
                    >
                      <span className="text-[0.65rem] tracking-wider2 text-sumi-mute font-display min-w-[3.5rem]">
                        {p.category}
                      </span>
                      <span className="font-num text-[0.7rem] text-sumi-faint tabular-nums">
                        {fmtDT(p.paidAt)}
                      </span>
                      <span className="ml-auto text-shu-deep">
                        <Yen amount={p.amount} />
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-7 flex gap-2">
              <button className="flex-1 h-11 font-display tracking-wider2 text-[0.8rem] text-washi-light bg-sumi rounded-sm hover:bg-sumi-soft transition-colors">
                編　集
              </button>
              <button className="flex-1 h-11 font-display tracking-wider2 text-[0.8rem] text-sumi border border-sumi/25 rounded-sm hover:bg-washi-deep transition-colors">
                全画面で開く
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <dt className="text-[0.6rem] tracking-wider3 text-sumi-mute font-display min-w-[2.4rem] pt-1">
        {label}
      </dt>
      <dd className="flex-1">{children}</dd>
    </div>
  );
}
