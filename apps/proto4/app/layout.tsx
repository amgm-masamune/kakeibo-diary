import type { Metadata } from 'next';
import './globals.css';
import { AppProvider } from '@/lib/store';
import { NavBar } from '@/components/ui/NavBar';
import { BottomDrawer } from '@/components/drawer/BottomDrawer';

export const metadata: Metadata = {
  title: 'Kakeibo Diary',
  description: '家計簿日記 - プロトタイプ v4',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body>
        <AppProvider>
          <div className="app-container">
            <main className="pb-16" style={{ minHeight: '100dvh' }}>
              {children}
            </main>
            <NavBar />
            <BottomDrawer />
          </div>
        </AppProvider>
      </body>
    </html>
  );
}
