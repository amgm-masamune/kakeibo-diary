"use client";

import { clsx } from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconCalendar, IconFolder, IconStack, IconCog } from "@/components/icons/icon";

type NavTabId = "home" | "projects" | "records" | "settings";

interface NavItem {
  id: NavTabId;
  label: string;
  Icon: (props: { size?: number }) => React.ReactElement | null;
  href: string;
}

const NAV_ITEMS: readonly NavItem[] = [
  { id: "home",     label: "デイリー",       Icon: IconCalendar, href: "/" },
  { id: "projects", label: "プロジェクト",   Icon: IconFolder,   href: "/projects" },
  { id: "records",  label: "アクティビティ", Icon: IconStack,    href: "/tags" },
  { id: "settings", label: "設定",           Icon: IconCog,      href: "/settings" },
] as const;

/**
 * パスネームをナビタブ ID にマッピングする。
 * 一致しない場合は "home" にフォールバックする。
 */
function resolveActiveTab(pathname: string): NavTabId {
  if (pathname === "/") return "home";
  if (pathname.startsWith("/projects")) return "projects";
  if (pathname.startsWith("/tags")) return "records";
  if (pathname.startsWith("/settings")) return "settings";
  return "home";
}

/**
 * 画面下部に固定されるナビゲーションバー。
 * `usePathname` でアクティブタブを自動判定する。
 */
export function BottomNav(): React.ReactElement {
  const pathname = usePathname();
  const activeTab = resolveActiveTab(pathname);

  return (
    <nav
      className="fixed left-0 right-0 bottom-0 flex justify-center pointer-events-none z-20"
      style={{ paddingBottom: "max(env(safe-area-inset-bottom), 8px)" }}
      aria-label="メインナビゲーション"
    >
      <div
        className="pointer-events-auto mx-4 min-w-[300px] max-w-lg w-full p-1 grid grid-cols-4 gap-px rounded-2xl"
        style={{
          background: "rgba(255,255,255,0.92)",
          backdropFilter: "blur(20px) saturate(180%)",
          WebkitBackdropFilter: "blur(20px) saturate(180%)",
          border: "1px solid rgba(180,200,220,.5)",
          boxShadow: "0 18px 40px rgba(48,80,128,.18), 0 4px 14px rgba(48,80,128,.10)",
        }}
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <Link
              key={item.id}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={clsx(
                "flex flex-col items-center gap-0.5 py-1 px-0.5 pb-1 rounded-xl no-underline",
                "transition-colors duration-[150ms]",
                isActive ? "text-accent-600" : "text-text-tertiary",
              )}
            >
              <span
                className={clsx(
                  "w-9 h-6 rounded-lg inline-flex items-center justify-center",
                  "transition-colors duration-[150ms]",
                  isActive ? "bg-accent-50" : "bg-transparent",
                )}
              >
                <item.Icon size={16} />
              </span>
              <span
                className={clsx(
                  "text-xs leading-none",
                  isActive ? "font-semibold" : "font-medium",
                )}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
