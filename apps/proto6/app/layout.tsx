import type { Metadata, Viewport } from "next";
import "./globals.css";
import { BottomNav } from "@/components/nav/BottomNav";
import { PWARegister } from "@/components/PWARegister";

export const metadata: Metadata = {
  title: "Kakeibo Diary",
  description: "情報を整理しながら記録する、丁寧な日記アプリ",
  manifest: "/manifest.json",
  applicationName: "Kakeibo Diary",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Kakeibo Diary" },
};

export const viewport: Viewport = {
  themeColor: "#2E8FCB",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body className="min-h-screen pb-24">
        <main>{children}</main>
        <BottomNav />
        <PWARegister />
      </body>
    </html>
  );
}
