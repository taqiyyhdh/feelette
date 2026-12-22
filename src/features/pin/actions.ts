"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { safeNextPath } from "@/lib/safe-path";
import { clearUnlockCookie, renewUnlockCookie, requireUser, setUnlockCookie } from "@/lib/session";
import { createPinSchema, pinSchema } from "./schema";

// Hanya kode; teksnya dipilih di klien. PIN tidak pernah masuk log atau pesan galat.
// locked: sedang dijeda karena terlalu sering salah, retryAfter = sisa detik (AUTH-5)
export type PinActionError =
  { error: "weak" | "wrong" | "failed" } | { error: "locked"; retryAfter: number };

// AUTH-3. requireUser: PIN pertama dibuat sebelum diary pernah dibuka
export async function createPin(input: { pin: string; confirm: string }): Promise<PinActionError> {
  const { supabase, user } = await requireUser();
  const parsed = createPinSchema.safeParse(input);
  if (!parsed.success) return { error: "weak" };

  const { error } = await supabase.rpc("set_pin", { pin: parsed.data.pin });
  // 23505: PIN sudah ada (set_pin tidak pernah menimpa); beranda lalu mengarah ke /kunci
  if (error?.code === "23505") redirect("/");
  if (error) return { error: error.code === "22023" ? "weak" : "failed" };

  // PIN baru saja dibuat, jadi diary langsung terbuka
  await setUnlockCookie(supabase, user.id);
  redirect("/");
}

const unlockSchema = z.object({ pin: pinSchema, next: z.string() });

// AUTH-4. requireUser: justru dipanggil saat diary terkunci
export async function unlockWithPin(input: { pin: string; next: string }): Promise<PinActionError> {
  const { supabase, user } = await requireUser();
  const parsed = unlockSchema.safeParse(input);
  if (!parsed.success) return { error: "wrong" };

  const { data, error } = await supabase.rpc("verify_pin", { pin: parsed.data.pin });
  // P0002: belum punya PIN
  if (error?.code === "P0002") redirect("/pin/buat");
  if (error) return { error: "failed" };

  // verify_pin selalu mengembalikan satu baris; retry_after null bila tidak dijeda
  const result = data?.[0];
  if (!result?.ok) {
    const retryAfter = result?.retry_after;
    return retryAfter ? { error: "locked", retryAfter } : { error: "wrong" };
  }

  await setUnlockCookie(supabase, user.id);
  redirect(safeNextPath(parsed.data.next));
}

// AUTH-4, dipanggil useAutoLock selama pengguna aktif (menggulir, mengetik) tanpa pindah
// halaman, supaya membaca lama tidak dianggap tidak aktif. false = sudah terkunci
export async function keepUnlocked(): Promise<{ unlocked: boolean }> {
  const { user } = await requireUser();
  return { unlocked: await renewUnlockCookie(user.id) };
}

// AUTH-4, dipanggil useAutoLock saat batas tidak aktif terlewati
export async function lockDiary(next: string) {
  await requireUser();
  await clearUnlockCookie();
  redirect(`/kunci?next=${encodeURIComponent(safeNextPath(next))}`);
}
