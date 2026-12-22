import Link from "next/link";
import { cx } from "@/lib/cx";
import { MOODS } from "@/features/mood/constants";
import { monthGrid, monthName, WEEKDAYS } from "../month";
import type { CalendarDay } from "../queries";

const cell =
  "relative flex size-10 items-center justify-center rounded-full border-[1.5px] text-xs font-semibold";
// cincin hari ini: celah warna kartu lalu garis
const todayRing = "shadow-[0_0_0_3px_var(--color-card),0_0_0_5px_var(--color-line)]";

// VIEW-1: satu sel per tanggal berwarna mood entri terakhir; ketuk = buka entri itu.
// Nama mood ada di aria-label, jadi pembaca layar tidak bergantung pada warna
export function MonthGrid({
  month,
  days,
  today,
}: {
  month: string;
  days: CalendarDay[];
  today: string;
}) {
  const byDate = new Map(days.map((day) => [day.date_key, day]));
  const name = monthName(month);

  return (
    <section
      aria-label="kalender mood"
      className="flex flex-col gap-2 rounded-[22px] border-[1.5px] border-line bg-card px-2.5 py-3"
    >
      <div
        aria-hidden="true"
        className="grid grid-cols-7 text-center font-hand text-[15px] text-sub"
      >
        {WEEKDAYS.map((weekday) => (
          <span key={weekday}>{weekday}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 justify-items-center gap-y-[7px]">
        {monthGrid(month).map((dateKey, index) => {
          if (!dateKey) return <span key={`kosong-${index}`} />;
          const day = Number(dateKey.slice(8));
          const entry = byDate.get(dateKey);
          const isToday = dateKey === today;

          if (!entry) {
            return (
              <span
                key={dateKey}
                aria-current={isToday ? "date" : undefined}
                className={cx(cell, "border-dashed border-dash text-sub", isToday && todayRing)}
              >
                {day}
              </span>
            );
          }
          return (
            <Link
              key={dateKey}
              href={`/entri/${entry.entry_id}`}
              aria-label={`${day} ${name}, ${entry.mood}`}
              aria-current={isToday ? "date" : undefined}
              data-mood={entry.mood}
              className={cx(
                cell,
                "border-line bg-mood-dot text-mood-on-dot",
                // area sentuh 44px tanpa mengubah ukuran lingkaran
                "before:absolute before:-inset-0.5 before:rounded-full",
                "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-line",
                isToday && todayRing,
              )}
            >
              {day}
            </Link>
          );
        })}
      </div>
      <ul
        aria-label="keterangan mood"
        className="grid grid-cols-3 gap-x-2 gap-y-1 border-t-[1.5px] border-dashed border-divider px-2 pt-1.5"
      >
        {MOODS.map((mood) => (
          <li key={mood} className="flex items-center gap-1.5 font-hand text-[15px] text-body">
            <span
              aria-hidden="true"
              data-mood={mood}
              className="size-3 rounded-full border border-line bg-mood-dot"
            />
            {mood}
          </li>
        ))}
      </ul>
    </section>
  );
}
