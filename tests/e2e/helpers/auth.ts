import type { BrowserContext } from "@playwright/test";
import { createServerClient } from "@supabase/ssr";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { parsePublicEnv } from "@/lib/env";
import { createUnlockCookie } from "@/lib/unlock-cookie";

// akun fiktif khusus E2E, dibuat manual di dashboard feelette-dev (lihat .env.example)
export const E2E_EMAIL = "e2e@feelette.test";

// Masuk tanpa Google: login email/password di proses test, lalu pasang cookie sesi ke
// browser. Klien dibuat di sini karena src/lib/supabase/server.ts memakai server-only dan
// next/headers; createServerClient asli menjamin format cookie sama persis dengan aplikasi.
// Bawaannya diary juga langsung terbuka (cookie fl_unlock ditandatangani dengan
// PIN_COOKIE_SECRET), supaya test di luar pin.spec.ts tidak bergantung pada PIN akun e2e.
export async function signIn(
  context: BrowserContext,
  baseURL: string | undefined,
  { unlocked = true }: { unlocked?: boolean } = {},
) {
  const password = process.env.E2E_PASSWORD;
  if (!password) throw new Error("E2E_PASSWORD belum diisi di .env.local");
  if (!baseURL) throw new Error("baseURL Playwright belum diatur");

  const env = parsePublicEnv(process.env);
  const jar = new Map<string, string>();
  const supabase = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll: () => [...jar].map(([name, value]) => ({ name, value })),
        setAll: (cookies) => {
          for (const { name, value } of cookies) {
            if (value) jar.set(name, value);
            else jar.delete(name);
          }
        },
      },
    },
  );

  const credentials = { email: E2E_EMAIL, password };
  let { data, error } = await supabase.auth.signInWithPassword(credentials);
  // koneksi pertama ke Supabase kadang timeout di jaringan lokal; ulangi sekali
  if (isAuthRetryableFetchError(error)) {
    ({ data, error } = await supabase.auth.signInWithPassword(credentials));
  }
  // hanya kode galat: email dan password tidak boleh muncul di keluaran test
  if (error) throw new Error(`login e2e gagal: ${error.code ?? error.name}`);
  const userId = data.user?.id;
  if (jar.size === 0 || !userId) throw new Error("login e2e tidak menghasilkan sesi");

  await context.addCookies([...jar].map(([name, value]) => ({ name, value, url: baseURL })));
  if (unlocked) await unlock(context, baseURL, userId);
  // klien ini memakai sesi akun e2e (tunduk RLS), mis. untuk rpc('reset_pin') di test PIN
  return { supabase, userId };
}

// memasang cookie buka kunci yang sah tanpa mengetik PIN (berlaku 1 menit, seperti bawaan).
// now di masa lalu menghasilkan cookie yang sudah kedaluwarsa di server
export async function unlock(
  context: BrowserContext,
  baseURL: string,
  userId: string,
  { now = Date.now() }: { now?: number } = {},
) {
  const secret = process.env.PIN_COOKIE_SECRET;
  if (!secret) throw new Error("PIN_COOKIE_SECRET belum diisi di .env.local");
  const cookie = await createUnlockCookie(userId, 60, secret, now);
  await context.addCookies([
    { name: cookie.name, value: cookie.value, url: baseURL, httpOnly: true },
  ]);
}
