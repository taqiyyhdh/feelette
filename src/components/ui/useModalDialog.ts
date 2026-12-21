"use client";

import { useEffect, useRef, type MouseEvent } from "react";

// menyelaraskan prop `open` dengan <dialog> bawaan (showModal/close).
// Escape dan klik di luar kartu memanggil onClose.
export function useModalDialog(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return {
    ref,
    // event "close" juga muncul saat ditutup dengan Escape
    onClose,
    // klik pada latar (::backdrop) mengenai elemen <dialog> itu sendiri
    onClick: (event: MouseEvent<HTMLDialogElement>) => {
      if (event.target === event.currentTarget) onClose();
    },
  };
}
