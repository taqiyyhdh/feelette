import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isAllowedEmail } from "@/lib/allowlist";
import { getServerEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { createUnlockCookie, readUnlock, UNLOCK_COOKIE } from "@/lib/unlock-cookie";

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
  if (!isAllowedEmail(claims.email, getServerEnv().ALLOWED_EMAILS)) {
    await supabase.auth.signOut({ scope: "local" });
    redirect("/masuk?galat=akses");
  }

  return { supabase, user: { id: claims.sub, email: claims.email } };
}

// AGENTS aturan 2: Server Action yang menyentuh isi diary wajib diary sudah dibuka dengan PIN.
// proxy.ts sudah memeriksa halaman, tapi action dipanggil lewat POST yang tetap dicek ulang
export async function requireUnlockedUser() {
  const session = await requireUser();
  const token = (await cookies()).get(UNLOCK_COOKIE)?.value;
  const unlock = await readUnlock(token, getServerEnv().PIN_COOKIE_SECRET, session.user.id);
  if (!unlock) redirect("/kunci");
  return session;
}

// dipanggil setelah PIN benar; lama berlakunya mengikuti pengaturan kunci otomatis (AUTH-4)
export async function setUnlockCookie(supabase: SupabaseClient, uid: string) {
  const { data } = await supabase.from("profiles").select("auto_lock_minutes").maybeSingle();
  const ttl = (data?.auto_lock_minutes ?? 1) * 60;
  const cookie = await createUnlockCookie(uid, ttl, getServerEnv().PIN_COOKIE_SECRET);
  (await cookies()).set(cookie.name, cookie.value, cookie.options);
}

export async function clearUnlockCookie() {
  (await cookies()).delete(UNLOCK_COOKIE);
}
