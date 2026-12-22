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

// Skrip inline tema "ikuti sistem" (isinya string tetap dari kode sendiri, bukan isi pengguna;
// AGENTS aturan 8). Hasil render server dieksekusi browser sebelum halaman tampil. Bila React
// membuat ulang elemen ini di klien, type "text/plain" membuatnya jadi blok data: tidak
// dieksekusi (SystemTheme yang mengurus) dan React tidak memberi peringatan tag script
export function ThemeScript({ code }: { code: string }) {
  return (
    <script
      type={typeof window === "undefined" ? undefined : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: code }}
    />
  );
}
