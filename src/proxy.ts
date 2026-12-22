import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/server";

// sementara hanya memperbarui sesi; pengalihan tanpa sesi (1.4) dan cek PIN (fase 2) menyusul
export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    // semua route kecuali aset statis
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|webmanifest)$).*)",
  ],
};
