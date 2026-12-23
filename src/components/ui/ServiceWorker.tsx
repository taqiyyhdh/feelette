"use client";

import { useEffect } from "react";

// PWA: daftarkan public/sw.js (cache aset statis saja). Hanya di produksi: di dev, berkas
// Next berubah terus dan cache justru membingungkan
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    // gagal mendaftar tidak mengganggu aplikasi; hanya tidak bisa dipasang/lebih lambat
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => undefined);
  }, []);

  return null;
}
