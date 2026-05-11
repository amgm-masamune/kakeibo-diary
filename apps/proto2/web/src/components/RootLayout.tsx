import { Outlet } from "@tanstack/react-router";
import { BottomNav } from "./BottomNav";
import { Toaster } from "./ui/Toaster";

export function RootLayout() {
  return (
    <div className="flex flex-col min-h-screen max-w-lg mx-auto bg-white shadow-sm">
      <main className="flex-1 overflow-auto pb-16">
        <Outlet />
      </main>
      <BottomNav />
      <Toaster />
    </div>
  );
}
