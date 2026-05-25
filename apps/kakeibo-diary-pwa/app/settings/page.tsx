import Link from "next/link";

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
      <ul className="px-4 space-y-2">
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
