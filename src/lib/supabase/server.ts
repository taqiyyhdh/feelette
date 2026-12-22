import "server-only";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { getPublicEnv } from "@/lib/env";
import type { Database } from "./types";

// klien untuk Server Component, Server Action, dan Route Handler: membawa sesi pengguna
// dari cookie, jadi semua query tunduk pada RLS
export async function createClient() {
  const cookieStore = await cookies();
  const env = getPublicEnv();

  return createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Server Component tidak boleh menulis cookie; sesi di-refresh oleh
            // src/proxy.ts (createProxyClient) sebelum halaman dirender
          }
        },
      },
    },
  );
}

type PendingCookie = { name: string; value: string; options: CookieOptions };

// klien untuk src/proxy.ts: memperbarui token yang hampir kedaluwarsa supaya Server Component
// (yang tidak bisa menulis cookie) selalu menerima sesi segar. response() dibaca setelah
// semua panggilan auth selesai, karena objeknya dibuat ulang setiap kali cookie berubah.
export function createProxyClient(request: NextRequest) {
  const env = getPublicEnv();
  // dikumpulkan lintas panggilan setAll (mis. refresh lalu signOut); header anti-cache
  // hanya dikirim Supabase di panggilan pertama
  const pendingCookies = new Map<string, PendingCookie>();
  const pendingHeaders = new Headers();
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          for (const cookie of cookiesToSet) {
            // ke request: render di request yang sama ikut membaca token baru
            request.cookies.set(cookie.name, cookie.value);
            pendingCookies.set(cookie.name, cookie);
          }
          for (const [key, value] of Object.entries(headers)) {
            pendingHeaders.set(key, value);
          }

          response = NextResponse.next({ request });
          // ke respons: browser menyimpan token baru; respons berisi token tidak boleh di-cache
          for (const { name, value, options } of pendingCookies.values()) {
            response.cookies.set(name, value, options);
          }
          pendingHeaders.forEach((value, key) => response.headers.set(key, value));
        },
      },
    },
  );

  return { supabase, response: () => response };
}
