import Link from "next/link";
import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

export const ROUND_LINK =
  "inline-flex size-11 shrink-0 items-center justify-center rounded-full border-[1.5px] border-line bg-card text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line";

export function Chevron({ direction }: { direction: "left" | "right" }) {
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
      <path d={direction === "left" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
    </svg>
  );
}

// kepala halaman tanpa navigasi bawah (rekap, setahun lalu): tombol kembali + judul + jahitan
export function PageHeader({
  backHref,
  title,
  compact = false,
  children,
}: {
  backHref: string;
  title: string;
  // judul panjang (setahun lalu) sedikit lebih kecil supaya muat satu baris
  compact?: boolean;
  // subjudul kecil di bawah judul
  children?: ReactNode;
}) {
  return (
    <>
      <header className="flex items-center gap-3 px-4 pt-[50px] pb-2">
        <Link href={backHref} aria-label="kembali ke kalender" className={ROUND_LINK}>
          <Chevron direction="left" />
        </Link>
        <div className="flex flex-col">
          <h1 className={cx("font-hand leading-[1.1]", compact ? "text-[32px]" : "text-[34px]")}>
            {title}
          </h1>
          {children && <p className="text-xs text-sub">{children}</p>}
        </div>
      </header>
      <div aria-hidden="true" className="mx-4 border-t-2 border-dashed border-line opacity-55" />
    </>
  );
}
