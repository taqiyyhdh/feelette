import Link from "next/link";
import { MotifGlyph } from "@/features/mood/components/Motif";
import { Chevron } from "./PageHeader";

// pintu ke "hari ini, setahun lalu" di kalender; selalu tampil, termasuk saat belum ada kenangan
export function MemoryLink({ count, dayMonth }: { count: number; dayMonth: string }) {
  return (
    <Link
      href="/setahun-lalu"
      className="flex items-center gap-3 rounded-[18px] border-[1.5px] border-dashed border-memory-line bg-memory-bg px-4 py-3 text-memory-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line"
    >
      <MotifGlyph
        name="crescent"
        size={28}
        paint={{ fill: "fill-memory-bg", dot: "fill-memory-ink", solid: "fill-memory-ink" }}
        className="stroke-memory-ink"
      />
      <span className="flex grow flex-col gap-0.5">
        <span className="font-hand text-[19px] leading-tight">hari ini, setahun lalu</span>
        <span className="text-xs">
          {count > 0
            ? `${count} kenangan di tanggal ${dayMonth}`
            : `belum ada kenangan di tanggal ${dayMonth}`}
        </span>
      </span>
      <Chevron direction="right" />
    </Link>
  );
}
