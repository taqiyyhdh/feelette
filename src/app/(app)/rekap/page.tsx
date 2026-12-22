import type { ReactNode } from "react";
import { PageHeader } from "@/features/calendar/components/PageHeader";
import { currentMonthWIB, monthName, parseMonthParam } from "@/features/calendar/month";
import { getMonthlyRecap } from "@/features/calendar/queries";
import { longestStreak, topMood } from "@/features/calendar/recap";
import { EmptyState } from "@/features/mood/components/EmptyState";
import { Motif } from "@/features/mood/components/Motif";
import { MOODS, type Mood } from "@/features/mood/constants";
import { cx } from "@/lib/cx";

export const metadata = { title: "rekap · feelette" };

// warna chip tag bergiliran seperti mockup (tag tidak punya mood)
const TAG_COLORS: Mood[] = ["sedih", "senang", "bersyukur"];

function Stat({ value, label, mood }: { value: ReactNode; label: string; mood?: Mood }) {
  return (
    <div
      data-mood={mood}
      className={cx(
        "flex flex-col rounded-2xl border-[1.5px] border-line px-3 py-2.5",
        mood ? "bg-mood-dot text-mood-on-dot" : "bg-card",
      )}
    >
      <span className={cx("font-hand leading-[1.1]", mood ? "text-[26px]" : "text-[30px]")}>
        {value}
      </span>
      <span className={cx("text-xs", mood ? "text-mood-on-dot" : "text-sub")}>{label}</span>
    </div>
  );
}

const card = "flex flex-col rounded-[20px] border-[1.5px] border-line bg-card px-4 py-3.5";

// VIEW-3: rekap bulanan (?bulan=yyyy-MM, bawaannya bulan berjalan WIB)
export default async function RecapPage({ searchParams }: PageProps<"/rekap">) {
  const current = currentMonthWIB();
  const month = parseMonthParam((await searchParams).bulan, current);
  const recap = await getMonthlyRecap(month);
  const top = topMood(recap.moodCounts);
  const max = Math.max(...MOODS.map((mood) => recap.moodCounts[mood]));
  const sameYear = month.slice(0, 4) === current.slice(0, 4);

  return (
    <>
      <PageHeader
        backHref={`/kalender?bulan=${month}`}
        title={`rekap ${monthName(month)}${sameYear ? "" : ` ${month.slice(0, 4)}`}`}
      />
      <div className="flex flex-col gap-3 px-4 pt-3.5 pb-6">
        <div className="grid grid-cols-3 gap-2">
          <Stat value={recap.total} label="entri" />
          <Stat value={longestStreak(recap.dateKeys)} label="hari beruntun" />
          {top ? (
            <Stat value={top} label="mood terbanyak" mood={top} />
          ) : (
            <Stat value="–" label="mood terbanyak" />
          )}
        </div>

        {recap.total === 0 ? (
          <EmptyState>
            belum ada cerita di bulan ini. rekapnya muncul setelah kamu menulis.
          </EmptyState>
        ) : (
          <>
            <section aria-labelledby="rekap-mood" className={cx(card, "gap-1")}>
              <h2 id="rekap-mood" className="pb-1 font-hand text-[21px]">
                mood bulan ini
              </h2>
              <ul className="flex flex-col gap-1">
                {MOODS.map((mood) => {
                  const count = recap.moodCounts[mood];
                  return (
                    <li key={mood} data-mood={mood} className="flex h-[34px] items-center gap-2.5">
                      <Motif mood={mood} size={22} />
                      <span className="w-[76px] shrink-0 font-hand text-[17px]">{mood}</span>
                      <span aria-hidden="true" className="h-3 grow rounded-md bg-track">
                        {count > 0 && (
                          <span
                            className="block h-3 rounded-md border border-line bg-mood-dot"
                            style={{ width: `${(count / max) * 100}%` }}
                          />
                        )}
                      </span>
                      <span className="w-5 text-right text-[13px] font-bold">{count}</span>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section aria-labelledby="rekap-tag" className={cx(card, "gap-2.5")}>
              <h2 id="rekap-tag" className="font-hand text-[21px]">
                tag paling sering
              </h2>
              {recap.topTags.length > 0 ? (
                <ul className="flex flex-wrap gap-2">
                  {recap.topTags.map((tag, index) => (
                    <li
                      key={tag.name}
                      data-mood={TAG_COLORS[index % TAG_COLORS.length]}
                      className="rounded-full border-[1.5px] border-line bg-mood-bg px-3 py-0.5 font-hand text-[15px] text-on-mood"
                    >
                      #{tag.name} · {tag.count}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-sub">belum ada tag di bulan ini.</p>
              )}
            </section>
          </>
        )}
      </div>
    </>
  );
}
