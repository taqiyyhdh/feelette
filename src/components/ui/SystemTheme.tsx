"use client";

import { useEffect } from "react";

// Tema "ikuti sistem": mengikuti perubahan preferensi perangkat selama halaman terbuka,
// dan memasang tema lagi saat pengguna baru beralih ke "ikuti sistem" tanpa muat ulang.
// Pemasangan pertama dilakukan skrip inline di <head> (src/lib/theme.ts)
export function SystemTheme({ active }: { active: boolean }) {
  useEffect(() => {
    if (!active) return;
    const root = document.documentElement;
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      root.dataset.theme = query.matches ? "dark" : "light";
    };
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, [active]);

  return null;
}
