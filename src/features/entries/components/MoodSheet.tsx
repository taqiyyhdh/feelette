"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Sheet } from "@/components/ui/Sheet";
import { MOODS, type Mood } from "@/features/mood/constants";
import { Motif } from "@/features/mood/components/Motif";
import { createTag } from "@/features/tags/actions";
import { MAX_TAG_LENGTH } from "@/features/tags/limits";
import type { Tag } from "@/features/tags/queries";
import { MAX_TAGS } from "../limits";

type MoodSheetProps = {
  open: boolean;
  onClose: () => void;
  initialMood: Mood;
  initialTagIds: string[];
  tags: Tag[];
  pending: boolean;
  // pesan galat dari pemanggil, mis. entri belum bisa dibuat
  error: string | null;
  onApply: (choice: { mood: Mood; tags: Tag[] }) => void;
};

const TAG_ERROR = {
  invalid: "tag hanya boleh huruf kecil, angka, dan tanda -.",
  notFound: "tag belum bisa dibuat. coba lagi, ya.",
  failed: "tag belum bisa dibuat. coba lagi, ya.",
};

// MOOD-5: panel bawah berisi grid 3×3 mood dan tag; tag baru bisa dibuat langsung di sini.
// Dipasang ulang (key) setiap dibuka, jadi pilihan awal selalu dari props
export function MoodSheet({
  open,
  onClose,
  initialMood,
  initialTagIds,
  tags: initialTags,
  pending,
  error,
  onApply,
}: MoodSheetProps) {
  const [mood, setMood] = useState(initialMood);
  const [tags, setTags] = useState(initialTags);
  const [selected, setSelected] = useState(initialTagIds);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [tagError, setTagError] = useState<string | null>(null);
  const [creating, startCreating] = useTransition();
  const full = selected.length >= MAX_TAGS;

  function toggle(id: string) {
    setSelected((current) =>
      current.includes(id) ? current.filter((tagId) => tagId !== id) : [...current, id],
    );
  }

  function addTag(event: FormEvent) {
    event.preventDefault();
    setTagError(null);
    startCreating(async () => {
      const result = await createTag({ name: newName });
      if ("error" in result) return setTagError(TAG_ERROR[result.error]);
      setTags((current) =>
        current.some((tag) => tag.id === result.id)
          ? current
          : [...current, result].sort((a, b) => a.name.localeCompare(b.name)),
      );
      setSelected((current) => (current.includes(result.id) ? current : [...current, result.id]));
      setNewName("");
      setAdding(false);
    });
  }

  return (
    <Sheet open={open} onClose={onClose} title="pilih mood" aside="tema ikut berubah">
      <div role="radiogroup" aria-label="mood" className="grid grid-cols-3 gap-2.5">
        {MOODS.map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={m === mood}
            data-mood={m}
            onClick={() => setMood(m)}
            className="flex h-[92px] flex-col items-center justify-center gap-1 rounded-[18px] border-[1.5px] border-line bg-mood-bg text-on-mood ring-line ring-offset-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line aria-checked:ring-2 aria-checked:ring-offset-3"
          >
            <Motif mood={m} size={28} onPastel />
            <span className="font-hand text-lg leading-none">{m}</span>
          </button>
        ))}
      </div>

      <h3 id="mood-sheet-tags" className="pt-1 font-hand text-xl leading-none">
        tag
      </h3>
      <div role="group" aria-labelledby="mood-sheet-tags" className="flex flex-wrap gap-2">
        {tags.map((tag) => {
          const isSelected = selected.includes(tag.id);
          return (
            <Chip
              key={tag.id}
              mood={mood}
              selected={isSelected}
              disabled={full && !isSelected}
              onClick={() => toggle(tag.id)}
              className="disabled:opacity-50"
            >
              #{tag.name}
            </Chip>
          );
        })}
        {!adding && (
          <Chip
            variant="add"
            disabled={full}
            onClick={() => setAdding(true)}
            className="disabled:opacity-50"
          >
            + tag baru
          </Chip>
        )}
      </div>

      {adding && (
        <form onSubmit={addTag} className="flex items-center gap-2">
          <input
            autoFocus
            aria-label="nama tag baru"
            placeholder="mis. jalan-jalan"
            maxLength={MAX_TAG_LENGTH + 1}
            value={newName}
            onChange={(event) => setNewName(event.target.value)}
            className="h-11 min-w-0 grow rounded-full border-[1.5px] border-dash bg-card px-4 font-hand text-lg text-ink outline-none placeholder:text-sub focus-visible:border-line"
          />
          <Button
            type="submit"
            variant="secondary"
            size="md"
            disabled={creating || !newName.trim()}
          >
            tambah
          </Button>
        </form>
      )}

      {full && <p className="text-xs text-sub">maks. {MAX_TAGS} tag per entri.</p>}
      {(tagError ?? error) && (
        <p role="alert" className="text-sm font-semibold text-danger">
          {tagError ?? error}
        </p>
      )}

      <Button
        fullWidth
        className="mt-1"
        disabled={pending}
        onClick={() => onApply({ mood, tags: tags.filter((tag) => selected.includes(tag.id)) })}
      >
        pakai
      </Button>
    </Sheet>
  );
}
