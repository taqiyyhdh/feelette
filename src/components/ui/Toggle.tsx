import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cx } from "@/lib/cx";

type ToggleProps = Omit<ComponentPropsWithoutRef<"input">, "type" | "role"> & {
  children: ReactNode;
  // keterangan kecil di bawah label, mis. "langit gelap berbintang"
  description?: ReactNode;
  hideLabel?: boolean;
};

// checkbox asli dengan role switch: jalan tanpa JS dan bisa dikirim lewat form Server Action
export function Toggle({
  children,
  description,
  hideLabel = false,
  className,
  ...props
}: ToggleProps) {
  return (
    <label
      className={cx(
        "inline-flex min-h-11 cursor-pointer items-center gap-3 has-disabled:cursor-not-allowed",
        className,
      )}
    >
      <span className={hideLabel ? "sr-only" : "flex flex-1 flex-col gap-px"}>
        <span className="text-sm font-semibold">{children}</span>
        {description && <span className="text-xs text-sub">{description}</span>}
      </span>
      <input type="checkbox" role="switch" className="peer sr-only" {...props} />
      <span
        aria-hidden="true"
        className={cx(
          "relative h-[30px] w-[50px] shrink-0 rounded-full border-[1.5px] border-line bg-switch-off transition-colors",
          "peer-checked:bg-switch-on peer-disabled:opacity-50",
          "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-line",
          // jempol toggle
          "after:absolute after:top-[3px] after:left-[3px] after:size-[21px] after:rounded-full",
          "after:border-[1.5px] after:border-line after:bg-switch-thumb after:transition-transform",
          "peer-checked:after:translate-x-[19px] motion-reduce:after:transition-none",
        )}
      />
    </label>
  );
}
