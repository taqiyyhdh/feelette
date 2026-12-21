import type { ComponentPropsWithoutRef } from "react";
import { cx } from "@/lib/cx";

type ChipProps = ComponentPropsWithoutRef<"button"> & {
  // tag: bisa dipilih · add: aksi "+ tag baru"
  variant?: "tag" | "add";
  selected?: boolean;
  // nama mood untuk warna chip terpilih; komponen ui tidak bergantung pada daftar mood
  mood?: string;
};

export function Chip({
  variant = "tag",
  selected = false,
  mood = "senang",
  className,
  children,
  type = "button",
  ...props
}: ChipProps) {
  const isSelected = variant === "tag" && selected;

  return (
    <button
      type={type}
      aria-pressed={variant === "tag" ? selected : undefined}
      data-mood={isSelected ? mood : undefined}
      className={cx(
        "relative inline-flex h-[30px] items-center gap-1 rounded-full border-[1.5px] px-3 font-hand text-[15px] leading-none",
        // area sentuh 44px tanpa mengubah ukuran chip
        "before:absolute before:inset-x-0 before:-inset-y-[7px]",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line",
        isSelected && "border-line bg-mood-bg text-on-mood",
        variant === "tag" && !selected && "border-dash text-sub",
        variant === "add" && "border-dash text-accent",
        className,
      )}
      {...props}
    >
      {children}
      {isSelected && <span aria-hidden="true">✓</span>}
    </button>
  );
}
