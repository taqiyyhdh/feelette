import "server-only";
import { createServerClient } from "@supabase/ssr";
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
            // updateSession di src/proxy.ts sebelum halaman dirender
          }
        },
      },
    },
  );
}

// dipanggil src/proxy.ts di setiap request: memperbarui token yang hampir kedaluwarsa
// supaya Server Component (yang tidak bisa menulis cookie) selalu menerima sesi segar
export async function updateSession(request: NextRequest): Promise<NextResponse> {
  const env = getPublicEnv();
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
          // ke request: render di request yang sama ikut membaca token baru
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          // ke respons: browser menyimpan token baru
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
          // respons berisi token tidak boleh di-cache CDN
          for (const [key, value] of Object.entries(headers)) {
            response.headers.set(key, value);
          }
        },
      },
    },
  );

  // harus langsung setelah klien dibuat: refresh token terjadi di sini, sebelum respons dibuat
  await supabase.auth.getClaims();

  return response;
}
