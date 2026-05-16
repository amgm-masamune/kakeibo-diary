import { AppHeader } from '@/components/AppHeader';
import { BottomNav } from '@/components/BottomNav';

export default function RecordsPage() {
  return (
    <>
      <AppHeader />
      <section className="px-5 mt-8 pb-32">
        <div className="flex items-baseline gap-3 pb-2">
          <div className="text-[0.62rem] tracking-wider3 text-sumi-mute font-display">
            帖 一 覧
          </div>
          <div className="flex-1 chapter-rule" />
        </div>
        <div className="mt-12 text-center font-display text-sumi-mute">
          <div className="text-xs tracking-wider3">次帖にて 編纂中</div>
          <div className="mt-2 text-[0.6rem] tracking-wider2 text-sumi-faint">
            v5.1 で実装予定
          </div>
        </div>
      </section>
      <BottomNav />
    </>
  );
}
