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

// warna bilah browser/PWA (<meta name="theme-color">) = --page di tokens.css. Meta tag tidak
// bisa membaca variabel CSS, jadi disalin di sini; tests/unit/theme.test.ts menjaga kesamaannya
export const THEME_COLOR = { light: "#f9d5e0", dark: "#1f2140" } as const;

// Tema "ikuti sistem": server tidak tahu preferensi perangkat, jadi <html> dirender tanpa
// data-theme dan skrip ini memasangnya sebelum halaman tampil (tanpa kedipan). Perubahan
// preferensi setelah itu diikuti komponen SystemTheme. String tetap, bukan isi pengguna.
export const SYSTEM_THEME_SCRIPT = `(function(){var d=document.documentElement;if(d.dataset.themeMode!=="system")return;d.dataset.theme=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"})()`;
