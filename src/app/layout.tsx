import type { Metadata, Viewport } from "next";
import { Fraunces, Gochi_Hand, Plus_Jakarta_Sans } from "next/font/google";
import { cookies } from "next/headers";
import { ServiceWorker } from "@/components/ui/ServiceWorker";
import { SystemTheme, ThemeScript } from "@/components/ui/SystemTheme";
import {
  parseThemeMode,
  SYSTEM_THEME_SCRIPT,
  THEME_COLOR,
  THEME_COOKIE,
  type ThemeMode,
} from "@/lib/theme";
import "@/styles/globals.css";

const gochiHand = Gochi_Hand({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  variable: "--font-gochi",
});

// tidak di-preload (5.6): hanya dipakai isi entri dan kartu prompt, bukan elemen LCP
// (judul tulisan tangan); berkas variable dengan sumbu opsz ±66 KB
const fraunces = Fraunces({
  subsets: ["latin"],
  axes: ["opsz"],
  display: "swap",
  preload: false,
  variable: "--font-fraunces",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jakarta",
});

export const metadata: Metadata = {
  title: "feelette",
  description: "palet perasaanmu",
  // PWA: bisa dipasang ke layar utama (manifest + public/sw.js)
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "feelette", statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

async function readThemeMode(): Promise<ThemeMode> {
  return parseThemeMode((await cookies()).get(THEME_COOKIE)?.value);
}

// warna bilah browser mengikuti tema; "ikuti sistem" memakai media query
export async function generateViewport(): Promise<Viewport> {
  const mode = await readThemeMode();
  if (mode !== "system") return { themeColor: THEME_COLOR[mode] };
  return {
    themeColor: [
      { media: "(prefers-color-scheme: light)", color: THEME_COLOR.light },
      { media: "(prefers-color-scheme: dark)", color: THEME_COLOR.dark },
    ],
  };
}

// MOOD-4: data-theme dari cookie fl_theme dirender server (tanpa kedipan). Untuk "ikuti sistem"
// atribut dipasang skrip inline sebelum halaman tampil, jadi <html> berbeda dari hasil server:
// suppressHydrationWarning hanya berlaku untuk atribut elemen ini
export default async function RootLayout({ children }: LayoutProps<"/">) {
  const fontVariables = `${gochiHand.variable} ${fraunces.variable} ${plusJakartaSans.variable}`;
  const mode = await readThemeMode();
  const system = mode === "system";

  return (
    <html
      lang="id"
      data-theme={system ? undefined : mode}
      data-theme-mode={mode}
      className={fontVariables}
      suppressHydrationWarning
    >
      <head>
        {/* selalu dirender; skripnya sendiri memeriksa mode */}
        <ThemeScript code={SYSTEM_THEME_SCRIPT} />
      </head>
      <body className="min-h-dvh">
        <SystemTheme active={system} />
        <ServiceWorker />
        {children}
      </body>
    </html>
  );
}
