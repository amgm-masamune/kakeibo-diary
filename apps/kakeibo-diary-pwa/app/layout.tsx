import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";
import { PWARegister } from "@/components/pwa-register";
import { DbInit } from "@/components/db-init";
import { BottomNav } from "@/components/nav/bottom-nav";

export const metadata: Metadata = {
  title: "Kakeibo Diary",
  description: "情報を整理しながら記録する、丁寧な日記アプリ",
  manifest: "/manifest.json",
  applicationName: "Kakeibo Diary",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Kakeibo Diary" },
  icons: {
    icon: "/icon.svg",
    shortcut: "/icon.svg",
    apple: "/icon.svg",
  },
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
      <body className="min-h-screen pb-[88px]">
        <Providers>
          <DbInit />
          <main className="max-w-[760px] mx-auto">{children}</main>
          <BottomNav />
          <PWARegister />
        </Providers>
      </body>
    </html>
  );
}
