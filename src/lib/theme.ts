// Cookie fl_theme: salinan profiles.theme_mode supaya <html data-theme> bisa ditentukan
// server tanpa query ke database (SYSTEM_DESIGN §4.4). Tanpa "server-only": nilainya
// juga dipakai helper E2E.

export const THEME_COOKIE = "fl_theme";

export type ThemeMode = "light" | "dark" | "system";

const THEME_MODES: readonly string[] = ["light", "dark", "system"];

// cookie kosong atau rusak dianggap "system", sama dengan bawaan profiles.theme_mode
export function parseThemeMode(value: string | undefined): ThemeMode {
  return value && THEME_MODES.includes(value) ? (value as ThemeMode) : "system";
}

export function themeCookie(mode: ThemeMode) {
  return {
    name: THEME_COOKIE,
    value: mode,
    options: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      path: "/",
      // pilihan tema bertahan lama; disinkronkan lagi dari profil setiap PIN benar
      maxAge: 60 * 60 * 24 * 365,
    },
  };
}
