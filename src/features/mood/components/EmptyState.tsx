import type { ReactNode } from "react";
import { MotifGlyph } from "./Motif";

// tampilan kosong (docs/design/README.md): satu motif awan besar + kalimat hangat
export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <section className="flex flex-col items-center gap-3 rounded-[20px] border-[1.5px] border-line bg-card px-6 py-8 text-center">
      <MotifGlyph
        name="cloud"
        size={56}
        paint={{ fill: "fill-soft", dot: "fill-dash", solid: "fill-sub" }}
        className="stroke-sub"
      />
      <div className="font-hand text-xl leading-snug text-body">{children}</div>
    </section>
  );
}
