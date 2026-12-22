import "server-only";
import { redirect } from "next/navigation";
import { isAllowedEmail } from "@/lib/allowlist";
import { getServerEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

// dipanggil di awal Server Action PIN; requireUnlockedUser (fase 2) dibangun di atasnya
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
