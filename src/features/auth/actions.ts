"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";

// AUTH-8. requireUser (bukan requireUnlockedUser): keluar harus tetap bisa saat diary
// terkunci, mis. alur "lupa PIN" (AUTH-6)
export async function signOut() {
  const { supabase } = await requireUser();
  // scope local: cookie dihapus sebelum menghubungi Supabase, jadi keluar tetap berhasil
  // walau jaringan gagal; hanya sesi perangkat ini yang dicabut
  await supabase.auth.signOut({ scope: "local" });
  // langkah 2.4: hapus juga cookie fl_unlock di sini (SYSTEM_DESIGN §3.1)
  redirect("/masuk");
}
