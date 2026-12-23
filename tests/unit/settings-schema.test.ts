import { describe, expect, it } from "vitest";
import { formatReminder, settingsSchema } from "@/features/settings/schema";
import { parseThemeMode } from "@/lib/theme";

describe("settingsSchema", () => {
  it("menerima sebagian pengaturan", () => {
    expect(settingsSchema.parse({ themeMode: "dark" })).toEqual({ themeMode: "dark" });
    expect(settingsSchema.parse({ fontSize: "large", promptEnabled: false })).toEqual({
      fontSize: "large",
      promptEnabled: false,
    });
    expect(settingsSchema.parse({ autoLockMinutes: 15 })).toEqual({ autoLockMinutes: 15 });
  });

  it("menerima jam pengingat HH:MM dan null (pengingat mati)", () => {
    expect(settingsSchema.parse({ reminderTime: "21:00" })).toEqual({ reminderTime: "21:00" });
    expect(settingsSchema.parse({ reminderTime: "00:05" })).toEqual({ reminderTime: "00:05" });
    expect(settingsSchema.parse({ reminderTime: null })).toEqual({ reminderTime: null });
  });

  it.each([
    [{}],
    [{ themeMode: "sepia" }],
    [{ fontSize: "raksasa" }],
    [{ autoLockMinutes: 3 }],
    [{ autoLockMinutes: "5" }],
    [{ reminderTime: "24:00" }],
    [{ reminderTime: "21.00" }],
    [{ reminderTime: "9:00" }],
    [{ moodTheme: "ya" }],
    // kolom lain tidak boleh ikut diubah dari klien
    [{ isDemo: true }],
    [{ themeMode: "dark", user_id: "x" }],
  ])("menolak %j", (input) => {
    expect(settingsSchema.safeParse(input).success).toBe(false);
  });
});

describe("formatReminder", () => {
  it("memakai titik untuk jam dan 'mati' bila kosong", () => {
    expect(formatReminder("21:00")).toBe("21.00");
    expect(formatReminder(null)).toBe("mati");
  });
});

describe("parseThemeMode", () => {
  it.each([
    ["light", "light"],
    ["dark", "dark"],
    ["system", "system"],
    [undefined, "system"],
    ["", "system"],
    ["malam", "system"],
  ])("%j → %j", (input, expected) => {
    expect(parseThemeMode(input)).toBe(expected);
  });
});
