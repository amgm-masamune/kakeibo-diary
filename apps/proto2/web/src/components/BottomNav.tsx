import { Link, useRouterState } from "@tanstack/react-router";
import { CalendarDays, List, Wallet, Settings } from "lucide-react";
import { todayParam } from "../lib/utils";
import { cn } from "../lib/utils";

const navItems = [
  { label: "デイリー", icon: CalendarDays, to: "/daily/$date" as const, params: { date: todayParam() } },
  { label: "レコード", icon: List, to: "/records" as const },
  { label: "支払い", icon: Wallet, to: "/payments" as const },
  { label: "設定", icon: Settings, to: "/settings" as const },
] as const;

export function BottomNav() {
  const { location } = useRouterState();
  const pathname = location.pathname;

  return (
    <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-lg h-16 bg-white border-t border-gray-200 z-40 flex items-center">
      {navItems.map((item) => {
        const { label, icon: Icon, to } = item;
        const params = "params" in item ? item.params : undefined;
        const isActive =
          to === "/daily/$date"
            ? pathname.startsWith("/daily/")
            : to === "/records"
            ? pathname.startsWith("/records")
            : to === "/settings"
            ? pathname.startsWith("/settings")
            : pathname === to;

        return (
          <Link
            key={to}
            to={to}
            params={params as Record<string, string>}
            className={cn(
              "flex flex-col items-center justify-center flex-1 h-full gap-0.5 text-xs",
              isActive ? "text-blue-600" : "text-gray-500"
            )}
          >
            <Icon size={20} />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
