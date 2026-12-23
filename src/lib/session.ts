import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { hasAccess } from "@/lib/allowlist";
import { getServerEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { themeCookie } from "@/lib/theme";
import {
  createUnlockCookie,
  readUnlock,
  UNLOCK_COOKIE,
  verifyUnlockToken,
} from "@/lib/unlock-cookie";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

// dipanggil di awal Server Action PIN; action lain memakai requireUnlockedUser
export async function requireUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;

  if (!claims) redirect("/masuk");

  // lapis kedua bila pengecekan di /auth/callback terlewat (SYSTEM_DESIGN §4.1).
  // di Server Component cookie tidak bisa dihapus, tapi data tidak pernah dikembalikan
  // dan token tetap dicabut di Supabase
  if (!hasAccess(claims, getServerEnv())) {
    await supabase.auth.signOut({ scope: "local" });
    redirect("/masuk?galat=akses");
  }

  // tamu demo (DEMO-1): selalu dari JWT, bukan profiles.is_demo yang bisa diubah pemiliknya
  const isGuest = claims.is_anonymous === true;
  return { supabase, user: { id: claims.sub, email: claims.email, isGuest } };
}

// AGENTS aturan 2: Server Action yang menyentuh isi diary wajib diary sudah dibuka dengan PIN.
// proxy.ts sudah memeriksa, tapi action tetap dicek ulang di sini (lapis kedua)
export async function requireUnlockedUser() {
  const session = await requireUser();
  if (!(await readUnlockCookie(session.user.id))) redirect("/kunci");
  return session;
}

async function readUnlockCookie(uid: string) {
  const token = (await cookies()).get(UNLOCK_COOKIE)?.value;
  return readUnlock(token, getServerEnv().PIN_COOKIE_SECRET, uid);
}

// lama kunci otomatis (detik) untuk timer klien; 60 bila cookie tidak terbaca.
// halaman (app) sudah melewati proxy, jadi cookie di sini sudah diperiksa pemiliknya
export async function getUnlockTtl(): Promise<number> {
  const token = (await cookies()).get(UNLOCK_COOKIE)?.value;
  const unlock = await verifyUnlockToken(token, getServerEnv().PIN_COOKIE_SECRET);
  return unlock?.ttl ?? 60;
}

// sliding expiry untuk Server Action (proxy hanya memperpanjang saat navigasi halaman)
export async function renewUnlockCookie(uid: string): Promise<boolean> {
  const unlock = await readUnlockCookie(uid);
  if (!unlock) return false;
  const cookie = await createUnlockCookie(uid, unlock.ttl, getServerEnv().PIN_COOKIE_SECRET);
  (await cookies()).set(cookie.name, cookie.value, cookie.options);
  return true;
}

// dipanggil setelah PIN benar; lama berlakunya mengikuti pengaturan kunci otomatis (AUTH-4).
// Cookie tema ikut disalin dari profil, supaya pilihan tema terbawa ke perangkat lain (MOOD-4)
export async function setUnlockCookie(supabase: SupabaseClient, uid: string) {
  const { data } = await supabase
    .from("profiles")
    .select("auto_lock_minutes, theme_mode")
    .maybeSingle();
  const ttl = (data?.auto_lock_minutes ?? 1) * 60;
  const cookie = await createUnlockCookie(uid, ttl, getServerEnv().PIN_COOKIE_SECRET);
  const store = await cookies();
  store.set(cookie.name, cookie.value, cookie.options);
  if (data) {
    const theme = themeCookie(data.theme_mode);
    store.set(theme.name, theme.value, theme.options);
  }
}

export async function clearUnlockCookie() {
  (await cookies()).delete(UNLOCK_COOKIE);
}

// AUTH-6: penanda "lupa PIN" yang bertahan melewati login Google. Dibaca sekali di
// /auth/callback; PIN lama baru dihapus setelah pengguna benar-benar masuk ulang
const FORGOT_PIN_COOKIE = "fl_lupa_pin";

export async function markForgotPin() {
  (await cookies()).set(FORGOT_PIN_COOKIE, "1", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    // lax: ikut terkirim saat Google/Supabase mengarahkan balik ke /auth/callback
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });
}

// true sekali saja: penanda langsung dihapus
export async function takeForgotPin(): Promise<boolean> {
  const store = await cookies();
  if (store.get(FORGOT_PIN_COOKIE)?.value !== "1") return false;
  store.delete(FORGOT_PIN_COOKIE);
  return true;
}
