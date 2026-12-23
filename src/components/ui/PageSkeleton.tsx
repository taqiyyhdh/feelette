import { cx } from "@/lib/cx";
import { Stitch } from "./Stitch";

type PageSkeletonProps = {
  // halaman di luar layout tab (rekap, setahun lalu, entri) belum punya garis jahitan atas
  standalone?: boolean;
  cards?: number;
  // false bila judul halaman sudah tampil (bagian halaman yang masih memuat data)
  heading?: boolean;
};

// Status muat bertema (docs/design/README.md): kerangka kartu --card dengan garis jahitan,
// tanpa spinner berputar. Dipakai loading.tsx selama data halaman dimuat di server
export function PageSkeleton({ standalone = false, cards = 3, heading = true }: PageSkeletonProps) {
  return (
    <div role="status" className={cx(standalone && "min-h-dvh")}>
      <span className="sr-only">sedang memuat...</span>
      {standalone && <Stitch className="mx-4 mt-11" />}
      <div
        aria-hidden="true"
        className={cx("flex flex-col gap-3.5 motion-safe:animate-pulse", standalone && "px-4 pt-4")}
      >
        {heading && <div className="h-11 w-44 rounded-full bg-card" />}
        {Array.from({ length: cards }, (_, index) => (
          <div
            key={index}
            className="flex flex-col gap-3 rounded-[18px] border-[1.5px] border-line bg-card p-4"
          >
            <div className="h-4 w-1/2 rounded-full bg-soft" />
            <Stitch variant="divider" />
            <div className="h-3.5 w-5/6 rounded-full bg-soft" />
            <div className="h-3.5 w-2/3 rounded-full bg-soft" />
          </div>
        ))}
      </div>
    </div>
  );
}
