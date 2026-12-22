import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import { MOOD_MOTIF, type Mood, type MotifName } from "../constants";

// kelas isian: warna pucat, titik mood, dan warna garis (untuk bentuk padat kecil)
export type MotifPaint = { fill: string; dot: string; solid: string };

// bentuk dari docs/design/terang/panduan-tema.html (viewBox 24×24)
const SHAPES: Record<MotifName, (p: MotifPaint) => ReactNode> = {
  sparkle: (p) => (
    <>
      <path
        className={p.fill}
        d="M11 2.5c.8 5 2 6.3 7.5 7.5-5.5 1.2-6.7 2.5-7.5 7.5-.8-5-2-6.3-7.5-7.5 5.5-1.2 6.7-2.5 7.5-7.5z"
      />
      <path d="M19 15.5c.3 1.5.7 1.9 2.2 2.2-1.5.3-1.9.7-2.2 2.2-.3-1.5-.7-1.9-2.2-2.2 1.5-.3 1.9-.7 2.2-2.2z" />
    </>
  ),
  daisy: (p) => (
    <>
      <circle className={p.fill} cx="12" cy="5.5" r="3.2" />
      <circle className={p.fill} cx="12" cy="18.5" r="3.2" />
      <circle className={p.fill} cx="5.5" cy="12" r="3.2" />
      <circle className={p.fill} cx="18.5" cy="12" r="3.2" />
      <circle className={p.dot} cx="12" cy="12" r="2.6" />
    </>
  ),
  cloud: (p) => (
    <path
      className={p.fill}
      d="M7 18h10a4 4 0 0 0 .5-8 5.5 5.5 0 0 0-10.6-1.2A4.6 4.6 0 0 0 7 18z"
    />
  ),
  teacup: (p) => (
    <>
      <path className={p.fill} d="M5 10h11v4a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z" />
      <path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16M8.5 3.5c0 1.5 1 1.5 1 3M12.5 3.5c0 1.5 1 1.5 1 3" />
    </>
  ),
  spiral: () => (
    <path d="M12 12a1.5 1.5 0 1 1 3 0 3 3 0 1 1-6 0 4.5 4.5 0 1 1 9 0 6 6 0 1 1-12 0 7.5 7.5 0 1 1 15 0" />
  ),
  zigzag: () => <path d="M2.5 15l3-6 3 8 3-9 3 8 3-7 3 5" />,
  crescent: (p) => (
    <>
      <path className={p.fill} d="M14.5 3.2A9 9 0 1 0 20.8 14.5 7 7 0 0 1 14.5 3.2z" />
      <circle className={cx(p.solid, "stroke-0")} cx="19" cy="5" r="0.9" />
    </>
  ),
  moonRain: (p) => (
    <>
      <path className={p.fill} d="M13.5 2.5A7 7 0 1 0 19 11.5 5.5 5.5 0 0 1 13.5 2.5z" />
      <path d="M7 18.5l-1 3M11 18.5l-1 3M15 18.5l-1 3" />
    </>
  ),
};

type MotifGlyphProps = {
  name: MotifName;
  size: number;
  paint: MotifPaint;
  // wajib memuat kelas stroke-*
  className: string;
  mood?: Mood;
};

// bentuk motif dengan warna bebas; dipakai juga logo di layar masuk
export function MotifGlyph({ name, size, paint, className, mood }: MotifGlyphProps) {
  return (
    <svg
      aria-hidden="true"
      data-mood={mood}
      data-motif={name}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cx("shrink-0", className)}
    >
      {SHAPES[name](paint)}
    </svg>
  );
}

type MotifProps = {
  mood: Mood;
  size?: number;
  // ubin berlatar pastel: motif memakai aksen gelap di kedua tema
  onPastel?: boolean;
  className?: string;
};

export function Motif({ mood, size = 40, onPastel = false, className }: MotifProps) {
  const paint: MotifPaint = onPastel
    ? { fill: "fill-mood-tint", dot: "fill-mood-dot", solid: "fill-mood-deep" }
    : { fill: "fill-mood-motif-fill", dot: "fill-mood-dot", solid: "fill-mood-accent" };

  return (
    <MotifGlyph
      name={MOOD_MOTIF[mood]}
      mood={mood}
      size={size}
      paint={paint}
      className={cx(onPastel ? "stroke-mood-deep" : "stroke-mood-accent", className)}
    />
  );
}
