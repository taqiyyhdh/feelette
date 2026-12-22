import { cx } from "@/lib/cx";

type StepsProps = {
  steps: string[];
  // indeks langkah aktif; langkah sebelumnya ditandai selesai
  current: number;
};

// penanda langkah di layar buat PIN dan ganti PIN
export function Steps({ steps, current }: StepsProps) {
  return (
    <ol aria-label="langkah" className="flex flex-wrap justify-center gap-2">
      {steps.map((label, i) => (
        <li
          key={label}
          aria-current={i === current ? "step" : undefined}
          className={cx(
            // border transparan di langkah aktif supaya tinggi semua pil sama
            "rounded-full border-[1.5px] px-3 py-1 font-hand text-[15px] leading-normal",
            i === current ? "border-transparent bg-btn text-btn-text" : "border-dash text-sub",
          )}
        >
          {label}
          {i < current && (
            <>
              {/* svg: glif ✓ di Gochi Hand terlihat seperti √ */}
              <svg
                aria-hidden="true"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="ml-1 inline-block align-[-1px]"
              >
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
              <span className="sr-only"> (selesai)</span>
            </>
          )}
        </li>
      ))}
    </ol>
  );
}
