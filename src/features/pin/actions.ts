"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { safeNextPath } from "@/lib/safe-path";
import {
  clearUnlockCookie,
  markForgotPin,
  renewUnlockCookie,
  requireUnlockedUser,
  requireUser,
  setUnlockCookie,
} from "@/lib/session";
import { changePinSchema, createPinSchema, pinSchema } from "./schema";

// Hanya kode; teksnya dipilih di klien. PIN tidak pernah masuk log atau pesan galat.
// locked: sedang dijeda karena terlalu sering salah, retryAfter = sisa detik (AUTH-5)
export type PinActionError =
  { error: "weak" | "wrong" | "failed" } | { error: "locked"; retryAfter: number };

// hasil verify_pin / change_pin: selalu satu baris; retry_after null bila tidak dijeda
// (tipe hasil generate menulisnya number, padahal bisa null)
function checkResult(rows: { ok: boolean; retry_after: number | null }[] | null) {
  const row = rows?.[0];
  if (row?.ok) return null;
  const retryAfter = row?.retry_after;
  return retryAfter ? ({ error: "locked", retryAfter } as const) : ({ error: "wrong" } as const);
}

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

  const failed = checkResult(data);
  if (failed) return failed;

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

// AUTH-7 langkah 1: PIN lama diperiksa dulu supaya langkah berikutnya bisa ditandai ✓.
// Ikut batas percobaan yang sama dengan layar kunci (verify_pin)
export async function checkPin(input: { pin: string }): Promise<PinActionError | null> {
  const { supabase } = await requireUnlockedUser();
  const parsed = pinSchema.safeParse(input.pin);
  if (!parsed.success) return { error: "wrong" };

  const { data, error } = await supabase.rpc("verify_pin", { pin: parsed.data });
  if (error) return { error: "failed" };
  return checkResult(data);
}

// AUTH-7. change_pin memeriksa PIN lama sekali lagi, jadi langkah 1 tidak bisa dilewati
export async function changePin(input: {
  oldPin: string;
  newPin: string;
  confirm: string;
}): Promise<PinActionError> {
  const { supabase } = await requireUnlockedUser();
  const parsed = changePinSchema.safeParse(input);
  if (!parsed.success) return { error: "weak" };

  const { data, error } = await supabase.rpc("change_pin", {
    old_pin: parsed.data.oldPin,
    new_pin: parsed.data.newPin,
  });
  if (error) return { error: error.code === "22023" ? "weak" : "failed" };

  const failed = checkResult(data);
  if (failed) return failed;
  redirect("/pengaturan?pin=diganti");
}

// AUTH-6: keluar dulu; PIN lama dihapus di /auth/callback setelah masuk ulang dengan Google
export async function forgotPin() {
  const { supabase } = await requireUser();
  await supabase.auth.signOut({ scope: "local" });
  await clearUnlockCookie();
  await markForgotPin();
  redirect("/masuk?lupa=1");
}
