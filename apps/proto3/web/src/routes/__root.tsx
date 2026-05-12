import { Outlet, Link, createRootRoute, useRouterState } from "@tanstack/react-router";
import { formatYMD, today } from "../lib/utils";

export const Route = createRootRoute({
  component: RootComponent,
});

function RootComponent() {
  const { location } = useRouterState();
  const path = location.pathname;
  const todayYmd = formatYMD(today());

  const tab = (href: string, label: string, match: (p: string) => boolean) => (
    <Link
      to={href}
      className={`flex-1 py-2 text-center text-sm ${
        match(path)
          ? "text-slate-900 font-medium"
          : "text-slate-500 hover:text-slate-700"
      }`}
    >
      {label}
    </Link>
  );

  return (
    <div className="mx-auto flex h-full max-w-md flex-col bg-white shadow-sm">
      <header className="border-b border-slate-200 px-4 py-3 text-base font-semibold">
        家計簿日記
      </header>
      <main className="flex-1 overflow-y-auto pb-16">
        <Outlet />
      </main>
      <nav className="fixed bottom-0 left-1/2 z-30 flex w-full max-w-md -translate-x-1/2 border-t border-slate-200 bg-white">
        {tab(`/daily/${todayYmd}`, "デイリー", (p) => p.startsWith("/daily"))}
        {tab("/records", "レコード", (p) => p === "/records" || p.startsWith("/records/"))}
        {tab("/tags", "タグ", (p) => p.startsWith("/tags"))}
      </nav>
    </div>
  );
}
