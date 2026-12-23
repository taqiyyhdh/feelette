import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getPublicEnv, getServerEnv } from "@/lib/env";
import type { Database } from "./types";

// Kunci secret MELEWATI RLS. Hanya boleh diimpor oleh scripts/ (pembersihan tamu demo
// berjalan di database lewat pg_cron, bukan route cron),
// tidak pernah dari request pengguna (AGENTS aturan 7). Skrip Node yang memakainya
// dijalankan dengan `node --conditions=react-server` karena impor "server-only" di atas.
export function createAdminClient() {
  const secretKey = getServerEnv().SUPABASE_SECRET_KEY;
  if (!secretKey) {
    throw new Error("SUPABASE_SECRET_KEY belum diisi; klien admin hanya untuk cron dan skrip");
  }

  return createClient<Database>(getPublicEnv().NEXT_PUBLIC_SUPABASE_URL, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
