import type { Metadata } from "next";
import { Fraunces, Gochi_Hand, Plus_Jakarta_Sans } from "next/font/google";
import "@/styles/globals.css";

const gochiHand = Gochi_Hand({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  variable: "--font-gochi",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  axes: ["opsz"],
  display: "swap",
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
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const fontVariables = `${gochiHand.variable} ${fraunces.variable} ${plusJakartaSans.variable}`;

  return (
    // data-theme masih tetap; dibaca dari cookie fl_theme di langkah 5.2
    <html lang="id" data-theme="light" className={fontVariables}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
