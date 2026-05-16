"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";

const items = [
  { href: "/", label: "デイリー", icon: "📔" },
  { href: "/projects", label: "プロジェクト", icon: "🗂" },
  { href: "/tags", label: "タグ", icon: "🏷" },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" || pathname.startsWith("/daily") : pathname.startsWith(href);

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-border bg-surface/90 backdrop-blur-md"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto flex max-w-[680px] items-stretch justify-around">
        {items.map((it) => (
          <li key={it.href} className="flex-1">
            <Link
              href={it.href}
              className={clsx(
                "flex flex-col items-center justify-center gap-0.5 py-3 transition-colors",
                isActive(it.href)
                  ? "text-accent-600"
                  : "text-text-tertiary hover:text-text-secondary"
              )}
            >
              <span className="text-lg leading-none">{it.icon}</span>
              <span className="text-[11px] font-medium">{it.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
