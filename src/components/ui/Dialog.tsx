"use client";

import { useId, type ReactNode } from "react";
import { cx } from "@/lib/cx";
import { useModalDialog } from "./useModalDialog";

type DialogProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  // ikon di atas judul, mis. tempat sampah untuk dialog hapus
  icon?: ReactNode;
  // alertdialog untuk konfirmasi yang tidak bisa dibatalkan (hapus permanen)
  alert?: boolean;
  actions?: ReactNode;
  children?: ReactNode;
};

export function Dialog({ open, onClose, title, icon, alert, actions, children }: DialogProps) {
  const titleId = useId();
  const dialog = useModalDialog(open, onClose);

  return (
    <dialog
      {...dialog}
      role={alert ? "alertdialog" : undefined}
      aria-labelledby={titleId}
      className={cx(
        "m-auto w-[calc(100%-56px)] max-w-[360px] rounded-[24px] border-[1.5px] border-line bg-card p-0 text-ink",
        "backdrop:bg-scrim",
      )}
    >
      <div className="flex flex-col items-center gap-2.5 px-5 pt-6 pb-5 text-center">
        {icon && (
          <span className="flex size-[60px] items-center justify-center rounded-full border-[1.5px] border-line bg-danger-soft text-danger-ink">
            {icon}
          </span>
        )}
        <h2 id={titleId} className="mt-1 font-hand text-[30px] leading-tight">
          {title}
        </h2>
        {children && <div className="text-sm leading-relaxed text-body">{children}</div>}
        {actions && <div className="mt-2.5 grid w-full grid-cols-2 gap-2.5">{actions}</div>}
      </div>
    </dialog>
  );
}
