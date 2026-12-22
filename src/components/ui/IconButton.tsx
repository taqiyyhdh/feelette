import type { ComponentPropsWithoutRef } from "react";
import { cx } from "@/lib/cx";

type IconButtonProps = Omit<ComponentPropsWithoutRef<"button">, "aria-label"> & {
  // wajib: tombol ikon tidak punya teks yang bisa dibaca pembaca layar
  label: string;
};

export function IconButton({ label, className, type = "button", ...props }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      className={cx(
        "inline-flex size-11 shrink-0 items-center justify-center rounded-full",
        "border-[1.5px] border-line bg-card text-ink transition-opacity hover:opacity-85",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
