import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// tujuan sementara selalu "/"; daftar izin email (1.3) dan arah PIN (fase 2) menyusul.
// tujuan tidak diambil dari query supaya tidak bisa dipakai untuk open redirect
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL("/", request.url));
  }

  // dibatalkan di Google, kode kedaluwarsa, atau verifier PKCE hilang: kembali ke layar masuk.
  // code dan isi error tidak dicatat (AGENTS aturan 4)
  return NextResponse.redirect(new URL("/masuk", request.url));
}
