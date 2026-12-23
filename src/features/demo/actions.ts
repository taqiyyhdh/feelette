"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";
import { insertDemoData } from "./seed";

// DEMO-2, DEMO-3. Dipanggil tombol "coba demo" tepat setelah signInAnonymously.
// requireUser sudah menolak tamu bila DEMO_ENABLED mati; tidak ada input dari klien
export async function seedDemo(): Promise<{ error: "failed" }> {
  const { supabase, user } = await requireUser();
  // akun pemilik tidak pernah diisi data contoh
  if (!user.isGuest) return { error: "failed" };

  // PIN sudah ada = seed sudah lengkap (mis. tombol diklik dua kali)
  const { data: hasPin, error } = await supabase.rpc("has_pin");
  if (error) return { error: "failed" };
  if (!hasPin && !(await insertDemoData(supabase, user.id, new Date()))) {
    return { error: "failed" };
  }

  redirect("/kunci");
}
