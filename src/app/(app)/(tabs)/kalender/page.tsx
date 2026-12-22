import { MemoryLink } from "@/features/calendar/components/MemoryLink";
import { MonthGrid } from "@/features/calendar/components/MonthGrid";
import { MonthHeader } from "@/features/calendar/components/MonthHeader";
import { RecapCard } from "@/features/calendar/components/RecapCard";
import { currentMonthWIB, formatDayMonth, parseMonthParam } from "@/features/calendar/month";
import { getCalendar, getMonthlyRecap, getOnThisDay } from "@/features/calendar/queries";
import { todayWIB } from "@/lib/date";

export const metadata = { title: "kalender · feelette" };

// VIEW-1, VIEW-2, VIEW-4: kalender mood bulanan (?bulan=yyyy-MM, bawaannya bulan berjalan WIB)
export default async function CalendarPage({ searchParams }: PageProps<"/kalender">) {
  const now = new Date();
  const current = currentMonthWIB(now);
  const month = parseMonthParam((await searchParams).bulan, current);
  const today = todayWIB(now);
  const [days, recap, memories] = await Promise.all([
    getCalendar(month),
    getMonthlyRecap(month),
    getOnThisDay(today),
  ]);

  return (
    <div className="flex flex-col gap-3">
      <MonthHeader month={month} current={current} />
      <MonthGrid month={month} days={days} today={today} />
      <RecapCard moodCounts={recap.moodCounts} href={`/rekap?bulan=${month}`} />
      <MemoryLink count={memories.length} dayMonth={formatDayMonth(today)} />
    </div>
  );
}
