import { MotifGlyph, type MotifPaint } from "@/features/mood/components/Motif";

const SPARKLE_PAINT: MotifPaint = { fill: "fill-card", dot: "fill-accent", solid: "fill-accent" };

// DEMO-4: penanda mode demo di setiap halaman tamu. Hanya dirender untuk tamu
// (is_anonymous di JWT); halaman memutuskan sendiri lewat requireUser().user.isGuest
export function DemoBanner() {
  return (
    <p
      role="note"
      // tinggi tetap 2rem: layout (app) memakai nilai yang sama (--demo-banner-h) untuk layar h-dvh
      className="flex h-8 items-center justify-center gap-1.5 border-b-[1.5px] border-dashed border-dash-strong bg-card px-4 text-center text-xs font-semibold text-body"
    >
      <MotifGlyph name="sparkle" size={14} paint={SPARKLE_PAINT} className="stroke-accent" />
      mode demo · data akan dihapus otomatis
    </p>
  );
}
