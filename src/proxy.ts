import { NextResponse, type NextRequest } from "next/server";
import { isAllowedEmail } from "@/lib/allowlist";
import { getServerEnv } from "@/lib/env";
import { createProxyClient } from "@/lib/supabase/server";
import { createUnlockCookie, readUnlock, UNLOCK_COOKIE } from "@/lib/unlock-cookie";

// rute tanpa sesi; rute lain wajib sesi
function isPublicPath(pathname: string): boolean {
  if (pathname === "/masuk") return true;
  // halaman uji komponen; di produksi halaman ini sudah 404
  return (
    process.env.NODE_ENV !== "production" && (pathname === "/dev" || pathname.startsWith("/dev/"))
  );
}

// wajib sesi, tapi tidak wajib PIN: di sinilah PIN dibuat dan dimasukkan
const PIN_PATHS = ["/kunci", "/pin/buat"];

// Server Action dikirim lewat fetch (POST + header next-action)
function isServerAction(request: NextRequest): boolean {
  return request.method === "POST" && request.headers.has("next-action");
}

// Redirect ikut membawa cookie (mis. sesi basi yang dihapus) dan header anti-cache.
// Klien Next tidak bisa memakai redirect HTTP untuk Server Action (fetch mengikutinya lalu
// action gagal), jadi untuk action dikirim header x-action-redirect: klien lalu pindah
// halaman penuh ke tujuan. Action tidak dijalankan sama sekali (fail-closed).
function redirectTo(path: string, request: NextRequest, from: NextResponse): NextResponse {
  const redirect = isServerAction(request)
    ? new NextResponse(null, { headers: { "x-action-redirect": `${path};replace` } })
    : NextResponse.redirect(new URL(path, request.url));
  for (const cookie of from.cookies.getAll()) redirect.cookies.set(cookie);
  for (const header of ["cache-control", "expires", "pragma"]) {
    const value = from.headers.get(header);
    if (value) redirect.headers.set(header, value);
  }
  return redirect;
}

export async function proxy(request: NextRequest) {
  const { supabase, response } = createProxyClient(request);
  // harus langsung setelah klien dibuat: refresh token terjadi di sini
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const isPublic = isPublicPath(request.nextUrl.pathname);

  // lapis daftar izin ketiga (SYSTEM_DESIGN §4.1): di proxy cookie bisa dihapus,
  // tidak seperti requireUser() yang dipanggil dari Server Component
  if (claims && !isAllowedEmail(claims.email, getServerEnv().ALLOWED_EMAILS)) {
    await supabase.auth.signOut({ scope: "local" });
    return isPublic ? response() : redirectTo("/masuk?galat=akses", request, response());
  }

  // tanpa sesi, termasuk verifikasi yang gagal karena jaringan: fail-closed ke layar masuk
  if (!claims) return isPublic ? response() : redirectTo("/masuk", request, response());
  if (isPublic || PIN_PATHS.includes(request.nextUrl.pathname)) return response();

  // lapis PIN (AUTH-4): cookie fl_unlock harus sah, milik akun ini, dan belum kedaluwarsa
  const secret = getServerEnv().PIN_COOKIE_SECRET;
  const unlock = await readUnlock(request.cookies.get(UNLOCK_COOKIE)?.value, secret, claims.sub);
  if (!unlock) {
    const next = request.nextUrl.pathname + request.nextUrl.search;
    const locked = response();
    // cookie kedaluwarsa atau rusak tidak perlu disimpan browser
    if (request.cookies.has(UNLOCK_COOKIE)) locked.cookies.delete(UNLOCK_COOKIE);
    return redirectTo(`/kunci?next=${encodeURIComponent(next)}`, request, locked);
  }

  // sliding expiry (AUTH-4): setiap navigasi memperpanjang batas kunci otomatis. Tidak untuk
  // prefetch (tanpa sentuhan pengguna) dan Server Action (yang mengatur fl_unlock sendiri,
  // mis. keepUnlocked dan lockDiary; dua Set-Cookie untuk nama yang sama saling menimpa)
  const result = response();
  if (!request.headers.has("next-router-prefetch") && !isServerAction(request)) {
    const renewed = await createUnlockCookie(claims.sub, unlock.ttl, secret);
    result.cookies.set(renewed.name, renewed.value, renewed.options);
  }
  return result;
}

export const config = {
  matcher: [
    // semua route kecuali aset Next, callback OAuth, health check, service worker PWA, dan
    // file statis (manifest dan ikon dipakai sebelum login, mis. saat memasang aplikasi)
    "/((?!_next/|auth/callback$|api/health$|sw\\.js$|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|webmanifest)$).*)",
  ],
};
