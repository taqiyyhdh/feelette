import { z } from "zod";
export {
  AUTO_LOCK_OPTIONS,
  type AutoLockMinutes,
  FONT_SIZE_OPTIONS,
  type FontSize,
  formatReminder,
  THEME_OPTIONS,
} from "./options";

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
