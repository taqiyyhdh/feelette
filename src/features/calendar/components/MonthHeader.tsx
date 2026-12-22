import Link from "next/link";
import { IconButton } from "@/components/ui/IconButton";
import { formatMonthTitle, shiftMonth } from "../month";
import { Chevron, ROUND_LINK } from "./PageHeader";

// navigasi bulan; bulan depan belum punya entri, jadi tombolnya mati di bulan berjalan
export function MonthHeader({ month, current }: { month: string; current: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <Link
        href={`/kalender?bulan=${shiftMonth(month, -1)}`}
        aria-label="bulan sebelumnya"
        className={ROUND_LINK}
      >
        <Chevron direction="left" />
      </Link>
      <h1 className="font-hand text-[36px] leading-tight">
        <span className="sr-only">kalender </span>
        {formatMonthTitle(month)}
      </h1>
      {month < current ? (
        <Link
          href={`/kalender?bulan=${shiftMonth(month, 1)}`}
          aria-label="bulan berikutnya"
          className={ROUND_LINK}
        >
          <Chevron direction="right" />
        </Link>
      ) : (
        <IconButton label="bulan berikutnya" disabled>
          <Chevron direction="right" />
        </IconButton>
      )}
    </div>
  );
}
