import { MemoryCard } from "@/features/calendar/components/MemoryCard";
import { PageHeader } from "@/features/calendar/components/PageHeader";
import { formatDayMonth } from "@/features/calendar/month";
import { getOnThisDay } from "@/features/calendar/queries";
import { EmptyState } from "@/features/mood/components/EmptyState";
import { MotifGlyph } from "@/features/mood/components/Motif";
import { todayWIB } from "@/lib/date";

export const metadata = { title: "setahun lalu · feelette" };

// VIEW-4: entri di tanggal yang sama pada tahun-tahun sebelumnya (WIB)
export default async function OnThisDayPage() {
  const today = todayWIB();
  const memories = await getOnThisDay(today);

  return (
    <>
      <PageHeader backHref="/kalender" title="hari ini, setahun lalu" compact>
        kenangan di tanggal {formatDayMonth(today)}
      </PageHeader>
      <div className="flex flex-col gap-3.5 px-4 pt-4 pb-6">
        {memories.length === 0 ? (
          <EmptyState>
            belum ada kenangan di tanggal ini. cerita yang kamu tulis hari ini akan menyapamu di
            sini tahun depan.
          </EmptyState>
        ) : (
          <>
            {memories.map((entry) => (
              <MemoryCard key={entry.id} entry={entry} />
            ))}
            <aside className="flex items-center gap-3 rounded-[18px] border-[1.5px] border-dashed border-dash-strong px-4 py-3.5">
              <MotifGlyph
                name="cloud"
                size={30}
                paint={{ fill: "fill-card", dot: "fill-accent", solid: "fill-accent" }}
                className="stroke-accent"
              />
              <p className="text-[13px] leading-normal text-body">
                semakin lama kamu menulis, semakin banyak kenangan yang muncul di sini setiap
                tahunnya.
              </p>
            </aside>
          </>
        )}
      </div>
    </>
  );
}
