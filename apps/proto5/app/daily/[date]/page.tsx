import { DailyPageClient } from './client';

export default async function Page({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  return <DailyPageClient dateStr={date} />;
}
