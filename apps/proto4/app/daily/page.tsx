'use client';

import { useAppContext } from '@/lib/store';
import { DateNavigator } from '@/components/daily/DateNavigator';
import { DailyHeader } from '@/components/daily/DailyHeader';
import { Timeline } from '@/components/daily/Timeline';
import { FAB } from '@/components/daily/FAB';

export default function DailyPage() {
  const { state } = useAppContext();
  const { selectedDate } = state;

  return (
    <div className="flex flex-col h-full">
      <DateNavigator />
      <div className="overflow-y-auto flex-1" style={{ paddingBottom: '5rem' }}>
        <DailyHeader dateKey={selectedDate} />
        <Timeline dateKey={selectedDate} />
      </div>
      <FAB />
    </div>
  );
}
