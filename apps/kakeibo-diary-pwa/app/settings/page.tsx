import Link from "next/link";
import { BoundaryModeSetting } from "./boundary-mode-setting";
import { WeekStartSetting } from "./week-start-setting";

export default function SettingsPage() {
  const items = [
    { href: "/settings/activity-types", label: "種類 (ActivityType)" },
    { href: "/settings/categories", label: "カテゴリ (ProjectCategory)" },
    { href: "/settings/payment-labels", label: "支払いラベル (PaymentLabel)" },
  ];
  return (
    <div className="max-w-md mx-auto pb-24">
      <header className="glass-header sticky top-0 z-30 px-4 py-3">
        <h1 className="text-heading-md font-semibold">設定</h1>
      </header>

      {/* デイリー境界モード設定（TC-DBM-01） */}
      <div className="mt-4 mx-4 rounded-md border border-border bg-surface overflow-hidden">
        <BoundaryModeSetting />
      </div>

      {/* 週の開始曜日設定 */}
      <div className="mt-4 mx-4 rounded-md border border-border bg-surface overflow-hidden">
        <WeekStartSetting />
      </div>

      <ul className="px-4 space-y-2 mt-4">
        {items.map((it) => (
          <li key={it.href}>
            <Link href={it.href} className="block rounded-md border border-border bg-surface px-3 py-3">
              {it.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
