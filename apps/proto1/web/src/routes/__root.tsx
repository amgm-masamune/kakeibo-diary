import { createRootRoute, Link, Outlet } from "@tanstack/react-router";
import { Toaster } from "@/components/ui/toaster";
import { BookOpen, CalendarDays, List } from "lucide-react";
import { cn } from "@/lib/utils";
import { todayParam } from "@/lib/utils";

function RootLayout() {
  return (
    <div className="flex flex-col min-h-svh bg-background">
      {/* Main content */}
      <main className="flex-1 overflow-auto pb-16">
        <Outlet />
      </main>

      {/* Bottom navigation */}
      <nav className="fixed bottom-0 inset-x-0 bg-background border-t flex justify-around items-center h-16 z-40 safe-area-inset-bottom">
        <Link
          to="/daily/$date"
          params={{ date: todayParam() }}
          className="flex flex-col items-center gap-1 px-4 py-2 text-xs"
          activeProps={{ className: "text-primary" }}
          inactiveProps={{ className: "text-muted-foreground" }}
        >
          <CalendarDays className="h-5 w-5" />
          <span>デイリー</span>
        </Link>
        <Link
          to="/records"
          className="flex flex-col items-center gap-1 px-4 py-2 text-xs"
          activeProps={{ className: "text-primary" }}
          inactiveProps={{ className: "text-muted-foreground" }}
        >
          <List className="h-5 w-5" />
          <span>レコード</span>
        </Link>
      </nav>

      <Toaster />
    </div>
  );
}

export const Route = createRootRoute({
  component: RootLayout,
});
