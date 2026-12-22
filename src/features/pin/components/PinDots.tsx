import { cx } from "@/lib/cx";
import { PIN_LENGTH } from "../constants";

// angka PIN tidak pernah ditampilkan, hanya jumlah yang sudah terisi
export function PinDots({ filled }: { filled: number }) {
  return (
    <div
      role="img"
      aria-label={`${filled} dari ${PIN_LENGTH} angka terisi`}
      className="flex justify-center gap-[18px]"
    >
      {Array.from({ length: PIN_LENGTH }, (_, i) => (
        <span
          key={i}
          className={cx(
            "block size-4 rounded-full border-[1.5px]",
            i < filled ? "border-line bg-pin-dot" : "border-pin-dot-empty",
          )}
        />
      ))}
    </div>
  );
}
