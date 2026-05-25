"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { Icon, type IconName } from "@/components/icons/Icon";

interface NavItem {
  href: string;
  /** Short uppercase label, English-feeling. */
  label: string;
  icon: IconName;
  /** Path predicate to highlight this tab. */
  match: (pathname: string) => boolean;
}

const ITEMS: NavItem[] = [
  { href: "/",         label: "DAY",  icon: "sun",    match: (p) => p === "/" || p.startsWith("/daily") },
  { href: "/projects", label: "PROJ", icon: "folder", match: (p) => p.startsWith("/projects") },
  { href: "/tags",     label: "TAG",  icon: "tag",    match: (p) => p.startsWith("/tags") },
  { href: "/stats",    label: "STAT", icon: "graph",  match: (p) => p.startsWith("/stats") || p.startsWith("/settings") },
];

export function BottomNav() {
  const pathname = usePathname() ?? "/";
  return (
    <nav
      aria-label="メインメニュー"
      className="fixed bottom-0 inset-x-0 z-40 border-t border-divider bg-surface/90 backdrop-blur-md"
      style={{ paddingBottom: "var(--safe-bottom)" }}
    >
      <ul className="grid grid-cols-4 max-w-md mx-auto px-2 pt-2 pb-2">
        {ITEMS.map((it) => {
          const active = it.match(pathname);
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                className={clsx(
                  "flex flex-col items-center gap-1 py-1 rounded-md",
                  active ? "text-accent-500" : "text-ink-4",
                )}
              >
                <Icon name={it.icon} size={18} />
                <span className="font-en text-[10px] tracking-[0.14em] font-bold">{it.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
