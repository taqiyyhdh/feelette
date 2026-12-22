"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";
import { createPinSchema } from "./schema";

// hanya kode; teksnya dipilih di klien. PIN tidak pernah masuk log atau pesan galat
export type PinActionError = "weak" | "failed";

// AUTH-3. requireUser: PIN pertama dibuat sebelum diary pernah dibuka
export async function createPin(input: {
  pin: string;
  confirm: string;
}): Promise<{ error: PinActionError }> {
  const { supabase } = await requireUser();
  const parsed = createPinSchema.safeParse(input);
  if (!parsed.success) return { error: "weak" };

  const { error } = await supabase.rpc("set_pin", { pin: parsed.data.pin });
  // 23505: PIN sudah ada (set_pin tidak pernah menimpa), jadi cukup arahkan ke beranda
  if (error && error.code !== "23505") {
    return { error: error.code === "22023" ? "weak" : "failed" };
  }
  redirect("/");
}
