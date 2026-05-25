import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { BottomNav } from "@/components/nav/BottomNav";
import { PWARegister } from "@/components/PWARegister";
import { DbInit } from "@/components/DbInit";

export const metadata: Metadata = {
  title: "Kakeibo Diary",
  description: "情報を整理しながら記録する、丁寧な日記アプリ",
  manifest: "/manifest.json",
  applicationName: "Kakeibo Diary",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Kakeibo Diary" },
};

export const viewport: Viewport = {
  themeColor: "#E07A5F",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body className="min-h-screen pb-[88px]">
        <Providers>
          <DbInit />
          <main className="max-w-md mx-auto">{children}</main>
          <BottomNav />
          <PWARegister />
        </Providers>
      </body>
    </html>
  );
}
