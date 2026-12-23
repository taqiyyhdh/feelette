"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { requireUnlockedUser, setUnlockCookie } from "@/lib/session";
import type { TablesUpdate } from "@/lib/supabase/types";
import { themeCookie } from "@/lib/theme";
import { settingsSchema, type SettingsInput } from "./schema";

export type SettingsResult = { ok: true } | { error: "invalid" | "failed" };

// SET-1, SET-2, SET-3: simpan sebagian pengaturan. user_id diambil dari sesi, bukan dari klien
export async function updateSettings(input: SettingsInput): Promise<SettingsResult> {
  const { supabase, user } = await requireUnlockedUser();
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return { error: "invalid" };
  const settings = parsed.data;

  const row: TablesUpdate<"profiles"> = {
    mood_theme: settings.moodTheme,
    theme_mode: settings.themeMode,
    font_size: settings.fontSize,
    prompt_enabled: settings.promptEnabled,
    reminder_time: settings.reminderTime,
    auto_lock_minutes: settings.autoLockMinutes,
  };
  const { error } = await supabase.from("profiles").update(row).eq("user_id", user.id);
  if (error) return { error: "failed" };

  if (settings.themeMode) {
    const cookie = themeCookie(settings.themeMode);
    (await cookies()).set(cookie.name, cookie.value, cookie.options);
  }
  // ttl fl_unlock (dan timer kunci otomatis) langsung memakai nilai baru
  if (settings.autoLockMinutes) await setUnlockCookie(supabase, user.id);

  revalidatePath("/", "layout");
  return { ok: true };
}
