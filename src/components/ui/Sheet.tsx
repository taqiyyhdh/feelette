"use client";

import { useId, type ReactNode } from "react";
import { cx } from "@/lib/cx";
import { useModalDialog } from "./useModalDialog";

type SheetProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  // keterangan kecil di kanan judul, mis. "tema ikut berubah"
  aside?: ReactNode;
  children: ReactNode;
};

export function Sheet({ open, onClose, title, aside, children }: SheetProps) {
  const titleId = useId();
  const dialog = useModalDialog(open, onClose);

  return (
    <dialog
      {...dialog}
      aria-labelledby={titleId}
      className={cx(
        // menempel di bawah layar, lebar mengikuti kolom aplikasi
        "mx-auto mt-auto mb-0 max-h-[90dvh] w-full max-w-[480px] overflow-y-auto",
        "rounded-t-[28px] border-0 border-t-[1.5px] border-line bg-card p-0 text-ink",
        "backdrop:bg-scrim",
      )}
    >
      <div className="flex flex-col gap-3.5 px-5 pt-3 pb-[max(28px,env(safe-area-inset-bottom))]">
        <span aria-hidden="true" className="h-[5px] w-11 self-center rounded-full bg-dash" />
        <div className="flex items-baseline justify-between gap-3">
          <h2 id={titleId} className="font-hand text-[30px] leading-none">
            {title}
          </h2>
          {aside && <span className="text-xs text-sub">{aside}</span>}
        </div>
        {children}
      </div>
    </dialog>
  );
}
