import { MonthGrid } from "@/features/calendar/components/MonthGrid";
import { MonthHeader } from "@/features/calendar/components/MonthHeader";
import { RecapCard } from "@/features/calendar/components/RecapCard";
import { currentMonthWIB, parseMonthParam } from "@/features/calendar/month";
import { getCalendar, getMonthlyRecap } from "@/features/calendar/queries";
import { todayWIB } from "@/lib/date";

export const metadata = { title: "kalender · feelette" };

// VIEW-1, VIEW-2: kalender mood bulanan (?bulan=yyyy-MM, bawaannya bulan berjalan WIB)
export default async function CalendarPage({ searchParams }: PageProps<"/kalender">) {
  const now = new Date();
  const current = currentMonthWIB(now);
  const month = parseMonthParam((await searchParams).bulan, current);
  const [days, recap] = await Promise.all([getCalendar(month), getMonthlyRecap(month)]);

  return (
    <div className="flex flex-col gap-3">
      <MonthHeader month={month} current={current} />
      <MonthGrid month={month} days={days} today={todayWIB(now)} />
      <RecapCard moodCounts={recap.moodCounts} href={`/rekap?bulan=${month}`} />
    </div>
  );
}
