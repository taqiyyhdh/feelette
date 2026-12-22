const BASE = "http://feelette.invalid";

// tujuan yang tidak boleh dipakai sebagai "next": kembali ke sana hanya membuat putaran
const LOOP_PATHS = ["/kunci", "/pin/buat", "/masuk"];

// Parameter "next" dari URL hanya boleh path di aplikasi ini. Diurai dengan URL parser
// (bukan cek awalan) karena browser membaca "//host", "/\host", dan tab/baris baru
// sebagai alamat situs lain.
export function safeNextPath(next: unknown, fallback = "/"): string {
  if (typeof next !== "string" || !next.startsWith("/")) return fallback;
  try {
    const url = new URL(next, BASE);
    if (url.origin !== BASE || LOOP_PATHS.includes(url.pathname)) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
