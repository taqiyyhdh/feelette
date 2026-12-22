import Link from "next/link";
import { MotifGlyph } from "@/features/mood/components/Motif";
import type { TodayEntry } from "../queries";

// pratinjau entri terakhir hari ini; kosong = ajakan menulis (design README: tampilan kosong)
export function TodayCard({ entry }: { entry: TodayEntry | undefined }) {
  if (!entry) {
    return (
      <section
        aria-label="entri hari ini"
        className="flex grow flex-col items-center justify-center gap-3 rounded-[18px] border-[1.5px] border-line bg-card px-6 py-8 text-center"
      >
        <MotifGlyph
          name="cloud"
          size={56}
          paint={{ fill: "fill-soft", dot: "fill-dash", solid: "fill-sub" }}
          className="stroke-sub"
        />
        <p className="font-hand text-xl leading-snug text-body">
          belum ada cerita hari ini. pilih mood untuk mulai menulis.
        </p>
      </section>
    );
  }

  return (
    <section
      aria-label="entri hari ini"
      className="flex min-h-48 grow flex-col gap-2 rounded-[18px] border-[1.5px] border-line bg-card px-4 py-3.5"
    >
      {entry.title && <h2 className="font-serif text-[19px] font-semibold">{entry.title}</h2>}
      {entry.content_text ? (
        <p className="line-clamp-6 grow font-serif text-[15px] leading-[1.65] whitespace-pre-line text-body">
          {entry.content_text}
        </p>
      ) : (
        <p className="grow text-sm text-sub">
          mood <span className="font-hand text-base">{entry.mood}</span> sudah tercatat. mau menulis
          sedikit?
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {entry.tags.map((tag) => (
          <span
            key={tag.id}
            data-mood={entry.mood}
            className="rounded-full bg-mood-bg px-3 py-0.5 font-hand text-[15px] text-on-mood"
          >
            #{tag.name}
          </span>
        ))}
        <Link
          href={`/entri/${entry.id}/edit`}
          className="ml-auto inline-flex min-h-11 items-center text-xs font-semibold text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line"
        >
          layar penuh ↗
        </Link>
      </div>
    </section>
  );
}
