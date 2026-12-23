"use client";

import type { Editor } from "@tiptap/react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { cx } from "@/lib/cx";
import { formatTimeWIB } from "@/lib/date";
import { countWords, extractText } from "@/features/entries/content-text";
import type { EntryDetail } from "@/features/entries/queries";
import { MoodSheet } from "@/features/entries/components/MoodSheet";
import { MAX_TITLE } from "@/features/entries/limits";
import type { Mood } from "@/features/mood/constants";
import { setEntryTags } from "@/features/tags/actions";
import type { Tag } from "@/features/tags/queries";
import { clearDraft } from "../draft";
import { useAutosave, type SaveStatus } from "../hooks/useAutosave";
import { EntryMetaChips } from "./EntryMetaChips";
import RichEditor from "./RichEditor";
import { Toolbar } from "./Toolbar";

function StatusText({ status, onRetry }: { status: SaveStatus; onRetry: () => void }) {
  if (status.kind === "error") {
    return (
      <button
        type="button"
        onClick={onRetry}
        className="min-h-11 truncate font-hand text-base text-danger focus-visible:outline-2 focus-visible:outline-line"
      >
        belum tersimpan · coba lagi
      </button>
    );
  }
  const text = {
    saved: status.kind === "saved" ? `✦ tersimpan · ${formatTimeWIB(status.at)}` : "",
    saving: "menyimpan…",
    conflict: "ada versi lain",
  }[status.kind];
  return <span className="truncate font-hand text-base text-sub">{text}</span>;
}

// layar menulis penuh (ENT-5 – ENT-8): kartu kertas bergaris margin, toolbar format di bawah.
// Dirender hanya di klien (EditorLoader) karena draf dibaca dari localStorage saat mulai
export function EditorScreen({ entry, allTags }: { entry: EntryDetail; allTags: Tag[] }) {
  const router = useRouter();
  const [editor, setEditor] = useState<Editor | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [tags, setTags] = useState(entry.tags);
  const [sheetKey, setSheetKey] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [tagsFailed, setTagsFailed] = useState(false);
  const [applying, startApplying] = useTransition();
  const { fields, status, update, flush, retry, overwrite } = useAutosave({
    id: entry.id,
    updatedAt: entry.updated_at,
    initial: {
      mood: entry.mood,
      title: entry.title ?? "",
      content: entry.content,
      weather: entry.weather ?? "",
      entryAt: entry.entry_at,
    },
  });
  // isi awal editor dibaca sekali (bisa berasal dari draf yang dipulihkan)
  const [initialContent] = useState(fields.content);
  const words = useMemo(() => countWords(extractText(fields.content)), [fields.content]);

  function openSheet() {
    setTagsFailed(false);
    setSheetKey((key) => key + 1);
    setSheetOpen(true);
  }

  // MOOD-5: mood ikut simpan otomatis; tag disimpan langsung (tabel terpisah, tanpa draf)
  function applySheet({ mood, tags: chosen }: { mood: Mood; tags: Tag[] }) {
    if (mood !== fields.mood) update({ mood });
    const ids = chosen.map((tag) => tag.id);
    const same = ids.length === tags.length && tags.every((tag) => ids.includes(tag.id));
    if (same) return setSheetOpen(false);
    setTagsFailed(false);
    startApplying(async () => {
      const result = await setEntryTags({ id: entry.id, tagIds: ids }).catch(() => null);
      if (!result || "error" in result) return setTagsFailed(true);
      setTags(chosen);
      setSheetOpen(false);
    });
  }

  // "selesai" hanya pergi bila semua sudah tersimpan; "kembali" selalu pergi (draf aman)
  async function leave(requireSaved: boolean, href: string) {
    setLeaving(true);
    const saved = await flush();
    if (requireSaved && !saved) return setLeaving(false);
    router.push(href);
  }

  return (
    <div className="flex h-[calc(100dvh-var(--demo-banner-h,0px))] flex-col">
      <header className="flex items-center justify-between gap-3 px-3.5 pt-[50px] pb-2.5">
        <button
          type="button"
          aria-label="kembali ke beranda"
          onClick={() => leave(false, "/")}
          className="flex size-11 shrink-0 items-center justify-center rounded-full border-[1.5px] border-line bg-card text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line"
        >
          <svg
            aria-hidden="true"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>
        <div role="status" className="flex min-w-0 justify-center">
          <StatusText status={status} onRetry={retry} />
        </div>
        <button
          type="button"
          onClick={() => leave(true, `/entri/${entry.id}`)}
          disabled={leaving || status.kind === "conflict"}
          className={cx(buttonClasses({ size: "md" }), "h-10 px-[18px] text-[19px]")}
        >
          selesai
        </button>
      </header>

      {status.kind === "conflict" && (
        <div
          role="alert"
          className="mx-3 mb-2 flex flex-col gap-2 rounded-[18px] border-[1.5px] border-line bg-card px-4 py-3"
        >
          <p className="text-sm text-body">
            entri ini sudah diubah di tempat lain. pilih versi yang mau dipakai.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                clearDraft(localStorage, entry.id);
                window.location.reload();
              }}
              className={cx(
                buttonClasses({ variant: "secondary", size: "md" }),
                "h-11 grow text-lg",
              )}
            >
              muat versi terbaru
            </button>
            <button
              type="button"
              onClick={overwrite}
              className={cx(buttonClasses({ size: "md" }), "h-11 grow text-lg")}
            >
              timpa
            </button>
          </div>
        </div>
      )}

      <div className="mx-3 flex-1 overflow-y-auto rounded-t-[22px] border-[1.5px] border-b-0 border-line bg-notebook">
        <div className="relative min-h-full px-5 pt-4">
          <div aria-hidden="true" className="absolute inset-y-0 left-10 w-[1.5px] bg-margin-line" />
          <div className="relative flex flex-col gap-3 pl-7">
            <EntryMetaChips
              entryAt={fields.entryAt}
              mood={fields.mood}
              weather={fields.weather}
              onMoodClick={openSheet}
              onEntryAtChange={(entryAt) => update({ entryAt })}
              onWeatherChange={(weather) => update({ weather })}
            />
            {entry.prompt_text && (
              <p className="font-hand text-[17px] leading-snug text-accent">{entry.prompt_text}</p>
            )}
            <textarea
              aria-label="judul entri"
              placeholder="judul (boleh kosong)"
              rows={1}
              maxLength={MAX_TITLE}
              value={fields.title}
              onChange={(event) => update({ title: event.target.value.replace(/\n/g, " ") })}
              onKeyDown={(event) => {
                // enter di judul pindah ke isi, bukan baris baru
                if (event.key === "Enter") {
                  event.preventDefault();
                  editor?.commands.focus("start");
                }
              }}
              className="field-sizing-content resize-none bg-transparent font-serif text-[28px] leading-[1.15] font-semibold text-ink outline-none placeholder:text-sub"
            />
            <RichEditor
              initialContent={initialContent}
              onChange={(content) => update({ content })}
              onReady={setEditor}
            />
          </div>
        </div>
      </div>

      <div className="mx-3 flex min-h-11 items-center justify-between gap-3 rounded-b-[22px] border-[1.5px] border-t-2 [border-top-style:dashed] border-line bg-card px-[18px] py-2">
        <ul aria-label="tag entri" className="flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <li
              key={tag.id}
              data-mood={fields.mood}
              className="rounded-full bg-mood-bg px-3 py-0.5 font-hand text-[15px] text-on-mood"
            >
              #{tag.name}
            </li>
          ))}
        </ul>
        <span className="shrink-0 text-xs text-sub">{words} kata</span>
      </div>

      <Toolbar editor={editor} onTags={openSheet} />

      <MoodSheet
        key={sheetKey}
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        initialMood={fields.mood}
        initialTagIds={tags.map((tag) => tag.id)}
        tags={allTags}
        pending={applying}
        error={tagsFailed ? "tag belum tersimpan. coba lagi, ya." : null}
        onApply={applySheet}
      />
    </div>
  );
}
