import { NextResponse, type NextRequest } from "next/server";
import { isAllowedEmail } from "@/lib/allowlist";
import { getServerEnv } from "@/lib/env";
import { takeForgotPin } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";

// tujuan ditentukan server (bukan dari query) supaya tidak bisa dipakai untuk open redirect
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      if (isAllowedEmail(data.user.email, getServerEnv().ALLOWED_EMAILS)) {
        // lupa PIN (AUTH-6): baru sekarang PIN lama dihapus, setelah masuk ulang dengan Google
        if (await takeForgotPin()) {
          await supabase.rpc("reset_pin");
          return NextResponse.redirect(new URL("/pin/buat", request.url));
        }
        // belum punya PIN → buat dulu (AUTH-3); selain itu buka dengan PIN (AUTH-4).
        // bila pengecekan gagal (null), /kunci sendiri mengarahkan ke /pin/buat bila perlu
        const { data: hasPin } = await supabase.rpc("has_pin");
        return NextResponse.redirect(
          new URL(hasPin === false ? "/pin/buat" : "/kunci", request.url),
        );
      }
      // akun Google lain (AUTH-2): scope local menghapus cookie sesi sebelum request
      // pencabutan token, jadi sesi tetap hilang walau jaringan gagal
      await supabase.auth.signOut({ scope: "local" });
      return NextResponse.redirect(new URL("/masuk?galat=akses", request.url));
    }
  }

  // dibatalkan di Google, kode kedaluwarsa, atau verifier PKCE hilang: kembali ke layar masuk.
  // code, email, dan isi error tidak dicatat (AGENTS aturan 4)
  return NextResponse.redirect(new URL("/masuk", request.url));
}
