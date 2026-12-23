import Link from "next/link";
import { Motif } from "@/features/mood/components/Motif";
import { formatWIB } from "@/lib/date";
import type { Memory } from "../queries";

// VIEW-4: kartu kenangan memakai tema mood entri itu (terang: latar pastel; malam: garis mood)
export function MemoryCard({ entry }: { entry: Memory }) {
  return (
    <Link
      href={`/entri/${entry.id}`}
      data-mood={entry.mood}
      className="flex flex-col gap-2 rounded-[20px] border-[1.5px] border-mood-line bg-mood-surface p-4 text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line"
    >
      <span className="flex items-center gap-2.5">
        <Motif mood={entry.mood} size={26} />
        <span className="grow font-hand text-[26px] leading-tight">
          {formatWIB(entry.entry_at, "d MMM yyyy")}
        </span>
        <span className="inline-flex items-center rounded-full border-[1.5px] border-line bg-mood-dot px-3 py-[3px] font-hand text-[15px] text-mood-on-dot">
          {entry.mood}
        </span>
      </span>
      {entry.title && <span className="font-serif text-lg font-semibold">{entry.title}</span>}
      <span className="line-clamp-3 text-[13px] leading-[1.55] text-body">
        {entry.content_text || "hari itu cukup mood-nya saja yang dicatat."}
      </span>
      <span className="text-xs font-bold text-mood-accent">baca lagi →</span>
    </Link>
  );
}
