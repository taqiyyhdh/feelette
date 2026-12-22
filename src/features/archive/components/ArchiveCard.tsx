import Link from "next/link";
import { Motif } from "@/features/mood/components/Motif";
import { formatWIB } from "@/lib/date";
import type { ArchiveEntry } from "../queries";

// VIEW-5: kotak tanggal berwarna mood + judul, potongan isi, mood dan tag
export function ArchiveCard({ entry }: { entry: ArchiveEntry }) {
  const meta = [entry.mood, entry.tags.map((tag) => `#${tag.name}`).join(" ")]
    .filter(Boolean)
    .join(" · ");

  return (
    <Link
      href={`/entri/${entry.id}`}
      data-mood={entry.mood}
      className="flex gap-3 rounded-[18px] border-[1.5px] border-line bg-card px-3.5 py-3 text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line"
    >
      <span className="flex w-[52px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-[14px] bg-mood-note py-1.5">
        <Motif mood={entry.mood} size={20} />
        <span className="font-hand text-2xl leading-none">{Number(entry.date_key.slice(8))}</span>
        <span className="text-[11px] text-body">{formatWIB(entry.entry_at, "EEE")}</span>
      </span>
      <span className="flex min-w-0 flex-col gap-[3px]">
        {entry.title && <span className="font-serif text-base font-semibold">{entry.title}</span>}
        <span className="line-clamp-2 text-[13px] leading-[1.45] text-sub">
          {entry.content_text || "catatan mood saja, tanpa tulisan."}
        </span>
        <span className="font-hand text-[15px] text-mood-accent">{meta}</span>
      </span>
    </Link>
  );
}
