import { z } from "zod";
import type { ThemeMode } from "@/lib/theme";
import type { Database } from "@/lib/supabase/types";

export type FontSize = Database["public"]["Enums"]["font_size"];

type Option<T> = { value: T; label: string };

// SET-1 / MOOD-4: label pilihan di layar pengaturan
export const THEME_OPTIONS: Option<ThemeMode>[] = [
  { value: "light", label: "terang" },
  { value: "dark", label: "malam" },
  { value: "system", label: "ikuti sistem" },
];

export const FONT_SIZE_OPTIONS: Option<FontSize>[] = [
  { value: "small", label: "kecil" },
  { value: "medium", label: "sedang" },
  { value: "large", label: "besar" },
];

// SET-2 / AUTH-4: sama dengan check constraint profiles.auto_lock_minutes
export type AutoLockMinutes = 1 | 5 | 15;

export const AUTO_LOCK_OPTIONS: Option<AutoLockMinutes>[] = [
  { value: 1, label: "1 menit" },
  { value: 5, label: "5 menit" },
  { value: 15, label: "15 menit" },
];

// jam pengingat WIB "HH:MM"; null = pengingat mati
export const reminderTimeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
  .nullable();

// updateSettings menerima sebagian pengaturan; kunci asing ditolak supaya kolom lain
// (mis. is_demo) tidak bisa ikut diubah dari klien
export const settingsSchema = z
  .object({
    moodTheme: z.boolean(),
    themeMode: z.enum(["light", "dark", "system"]),
    fontSize: z.enum(["small", "medium", "large"]),
    promptEnabled: z.boolean(),
    reminderTime: reminderTimeSchema,
    autoLockMinutes: z.union([z.literal(1), z.literal(5), z.literal(15)]),
  })
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0);

export type SettingsInput = z.input<typeof settingsSchema>;

// "21:00" → "21.00" (penulisan jam Indonesia)
export function formatReminder(time: string | null): string {
  return time ? time.replace(":", ".") : "mati";
}
