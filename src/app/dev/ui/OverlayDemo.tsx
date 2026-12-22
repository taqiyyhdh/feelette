"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Dialog } from "@/components/ui/Dialog";
import { Sheet } from "@/components/ui/Sheet";
import { MOODS, type Mood } from "@/features/mood/constants";
import { Motif } from "@/features/mood/components/Motif";

// data contoh fiktif untuk halaman uji
const SAMPLE_TAGS = [
  { name: "syukur", mood: "senang" },
  { name: "belajar", mood: "sedih" },
  { name: "keluarga", mood: "bersyukur" },
  { name: "jalan-jalan", mood: "lelah" },
];

export function OverlayDemo() {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [mood, setMood] = useState<Mood>("senang");
  const [tags, setTags] = useState<string[]>(["syukur", "belajar"]);

  const toggleTag = (name: string) =>
    setTags((current) =>
      current.includes(name) ? current.filter((t) => t !== name) : [...current, name],
    );

  return (
    <div className="grid grid-cols-2 gap-2.5">
      <Button variant="secondary" size="md" onClick={() => setSheetOpen(true)}>
        buka panel
      </Button>
      <Button variant="danger" size="md" onClick={() => setDialogOpen(true)}>
        buka dialog
      </Button>

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="pilih mood"
        aside="tema ikut berubah"
      >
        <div className="grid grid-cols-3 gap-2.5">
          {MOODS.map((m) => (
            <button
              key={m}
              type="button"
              data-mood={m}
              aria-pressed={m === mood}
              onClick={() => setMood(m)}
              className="flex h-[92px] flex-col items-center justify-center gap-1 rounded-[18px] border-[1.5px] border-line bg-mood-bg text-on-mood ring-line ring-offset-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line aria-pressed:ring-2 aria-pressed:ring-offset-3"
            >
              <Motif mood={m} size={28} onPastel />
              <span className="font-hand text-lg leading-none">{m}</span>
            </button>
          ))}
        </div>

        <span className="pt-1 font-hand text-xl leading-none">tag</span>
        <div className="flex flex-wrap gap-2">
          {SAMPLE_TAGS.map((tag) => (
            <Chip
              key={tag.name}
              mood={tag.mood}
              selected={tags.includes(tag.name)}
              onClick={() => toggleTag(tag.name)}
            >
              #{tag.name}
            </Chip>
          ))}
          <Chip variant="add">+ tag baru</Chip>
        </div>

        <Button fullWidth className="mt-1" onClick={() => setSheetOpen(false)}>
          pakai
        </Button>
      </Sheet>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        alert
        title="hapus entri ini?"
        icon={
          <svg
            aria-hidden="true"
            width="26"
            height="26"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
          </svg>
        }
        actions={
          <>
            <Button variant="secondary" size="md" onClick={() => setDialogOpen(false)}>
              batal
            </Button>
            <Button variant="danger" size="md" onClick={() => setDialogOpen(false)}>
              hapus
            </Button>
          </>
        }
      >
        Entri <strong>“contoh entri”</strong> (1 jan) akan dihapus permanen dan tidak bisa
        dikembalikan.
      </Dialog>
    </div>
  );
}
