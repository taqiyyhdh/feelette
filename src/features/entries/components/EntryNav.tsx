import Link from "next/link";
import { cx } from "@/lib/cx";
import { formatWIB } from "@/lib/date";
import type { EntryNeighbor } from "../queries";

const card =
  "flex h-[50px] min-w-0 flex-col justify-center rounded-2xl border-[1.5px] border-line bg-mood-card px-3.5 text-ink";

function NavCard({ entry, side }: { entry: EntryNeighbor | null; side: "prev" | "next" }) {
  const label = side === "prev" ? "‹ sebelumnya" : "berikutnya ›";
  const align = side === "next" && "items-end text-right";
  const name = entry && `${formatWIB(entry.entry_at, "d MMM")} · ${entry.title || entry.mood}`;

  if (!entry) {
    return (
      <div className={cx(card, align)}>
        <span className="text-[11px] text-sub">{label}</span>
        <span className="text-[13px] font-semibold">belum ada</span>
      </div>
    );
  }
  return (
    <Link
      href={`/entri/${entry.id}`}
      className={cx(
        card,
        align,
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line",
      )}
    >
      <span className="text-[11px] text-sub">{label}</span>
      <span className="w-full truncate text-[13px] font-semibold">{name}</span>
    </Link>
  );
}

// VIEW-6: navigasi ke entri sebelum dan sesudah (berdasarkan waktu entri)
export function EntryNav({
  prev,
  next,
}: {
  prev: EntryNeighbor | null;
  next: EntryNeighbor | null;
}) {
  return (
    <nav aria-label="entri lain" className="grid grid-cols-2 gap-2.5">
      <NavCard entry={prev} side="prev" />
      <NavCard entry={next} side="next" />
    </nav>
  );
}
