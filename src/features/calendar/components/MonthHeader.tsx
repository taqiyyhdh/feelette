import Link from "next/link";
import type { ReactNode } from "react";
import { IconButton } from "@/components/ui/IconButton";
import { formatMonthTitle, shiftMonth } from "../month";

const roundLink =
  "inline-flex size-11 shrink-0 items-center justify-center rounded-full border-[1.5px] border-line bg-card text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line";

function Chevron({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

// navigasi bulan; bulan depan belum punya entri, jadi tombolnya mati di bulan berjalan
export function MonthHeader({ month, current }: { month: string; current: string }) {
  const next = shiftMonth(month, 1);

  return (
    <div className="flex items-center justify-between gap-2">
      <Link
        href={`/kalender?bulan=${shiftMonth(month, -1)}`}
        aria-label="bulan sebelumnya"
        className={roundLink}
      >
        <Chevron>
          <path d="M15 5l-7 7 7 7" />
        </Chevron>
      </Link>
      <h1 className="font-hand text-[36px] leading-tight">
        <span className="sr-only">kalender </span>
        {formatMonthTitle(month)}
      </h1>
      {month < current ? (
        <Link href={`/kalender?bulan=${next}`} aria-label="bulan berikutnya" className={roundLink}>
          <Chevron>
            <path d="M9 5l7 7-7 7" />
          </Chevron>
        </Link>
      ) : (
        <IconButton label="bulan berikutnya" disabled>
          <Chevron>
            <path d="M9 5l7 7-7 7" />
          </Chevron>
        </IconButton>
      )}
    </div>
  );
}
