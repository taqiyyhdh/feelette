import { cx } from "@/lib/cx";

type StitchProps = {
  // seam: garis jahitan atas/bawah layar · divider: pembatas antar baris dalam kartu
  variant?: "seam" | "divider";
  className?: string;
};

export function Stitch({ variant = "seam", className }: StitchProps) {
  return (
    <div
      aria-hidden="true"
      className={cx(
        "w-full border-dashed",
        variant === "seam"
          ? "border-t-2 border-line opacity-55"
          : "border-t-[1.5px] border-divider",
        className,
      )}
    />
  );
}
