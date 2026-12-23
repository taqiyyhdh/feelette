import "server-only";
import { cache } from "react";
import { requireUnlockedUser } from "@/lib/session";
import type { ThemeMode } from "@/lib/theme";
import type { AutoLockMinutes, FontSize } from "./schema";

export type Profile = {
  moodTheme: boolean;
  themeMode: ThemeMode;
  fontSize: FontSize;
  promptEnabled: boolean;
  // "HH:MM" WIB, null = pengingat mati
  reminderTime: string | null;
  autoLockMinutes: AutoLockMinutes;
};

// semua pengaturan pengguna; profil dibuat trigger saat akun dibuat, nilai bawaan dipakai
// bila barisnya belum terbaca. cache(): layout dan halaman memakai satu query per request
export const getProfile = cache(async (): Promise<Profile> => {
  const { supabase } = await requireUnlockedUser();
  const { data } = await supabase
    .from("profiles")
    .select("mood_theme, theme_mode, font_size, prompt_enabled, reminder_time, auto_lock_minutes")
    .maybeSingle();
  return {
    moodTheme: data?.mood_theme ?? true,
    themeMode: data?.theme_mode ?? "system",
    fontSize: data?.font_size ?? "medium",
    promptEnabled: data?.prompt_enabled ?? true,
    reminderTime: data?.reminder_time ? data.reminder_time.slice(0, 5) : null,
    // check constraint profiles.auto_lock_minutes in (1,5,15)
    autoLockMinutes: (data?.auto_lock_minutes ?? 1) as AutoLockMinutes,
  };
});
