"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { cx } from "@/lib/cx";
import { formatWIB } from "@/lib/date";
import { clearDraft } from "@/features/editor/draft";
import { deleteEntry } from "../actions";

type DeleteEntryButtonProps = {
  id: string;
  title: string | null;
  entryAt: string;
  className: string;
};

function TrashIcon({ size }: { size: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={size > 20 ? 1.8 : 2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
    </svg>
  );
}

// ENT-9: tombol tong sampah di halaman baca + dialog konfirmasi hapus permanen
export function DeleteEntryButton({ id, title, entryAt, className }: DeleteEntryButtonProps) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  const day = formatWIB(entryAt, "d MMM");

  function confirm() {
    setFailed(false);
    startTransition(async () => {
      // draf di perangkat ikut dibuang; berhasil = redirect ke /arsip dari server
      clearDraft(localStorage, id);
      const result = await deleteEntry({ id }).catch(() => ({ error: "failed" as const }));
      if (result?.error) setFailed(true);
    });
  }

  return (
    <>
      <button
        type="button"
        aria-label="hapus entri"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={cx(className)}
      >
        <TrashIcon size={18} />
      </button>
      <Dialog
        open={open}
        onClose={() => !pending && setOpen(false)}
        alert
        title="hapus entri ini?"
        icon={<TrashIcon size={26} />}
        actions={
          <>
            <Button variant="secondary" size="md" disabled={pending} onClick={() => setOpen(false)}>
              batal
            </Button>
            <Button variant="danger" size="md" disabled={pending} onClick={confirm}>
              hapus
            </Button>
          </>
        }
      >
        <p>
          {title ? (
            <>
              entri <strong className="font-semibold text-ink">“{title}”</strong> ({day})
            </>
          ) : (
            <>entri tanggal {day}</>
          )}{" "}
          akan dihapus permanen dan tidak bisa dikembalikan.
        </p>
        {failed && (
          <p role="alert" className="mt-2 font-semibold text-danger">
            entri belum bisa dihapus. coba lagi, ya.
          </p>
        )}
      </Dialog>
    </>
  );
}
