"use client";

import type { Editor } from "@tiptap/react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { cx } from "@/lib/cx";
import { formatEntryChipWIB } from "@/lib/date";
import { updateEntry } from "@/features/entries/actions";
import { countWords, extractText, type TipTapNode } from "@/features/entries/content-text";
import type { EntryDetail } from "@/features/entries/queries";
import { MAX_TITLE } from "@/features/entries/schema";
import { Toolbar } from "./Toolbar";

// TipTap tidak dirender di server; kerangka kartu tampil selama modul editor diunduh
const RichEditor = dynamic(() => import("./RichEditor"), {
  ssr: false,
  loading: () => (
    <div aria-hidden="true" className="flex flex-col gap-3 pt-1">
      <div className="h-4 w-11/12 rounded-full bg-soft" />
      <div className="h-4 w-4/5 rounded-full bg-soft" />
      <div className="h-4 w-2/3 rounded-full bg-soft" />
    </div>
  ),
});

// layar menulis penuh (ENT-5): kartu kertas bergaris margin, toolbar format di bawah
export function EditorScreen({ entry }: { entry: EntryDetail }) {
  const router = useRouter();
  const [editor, setEditor] = useState<Editor | null>(null);
  const [title, setTitle] = useState(entry.title ?? "");
  const [content, setContent] = useState<TipTapNode>(entry.content);
  const [failed, setFailed] = useState(false);
  const [saving, startSaving] = useTransition();
  // isi awal hanya dibaca sekali saat editor dibuat
  const [initialContent] = useState(entry.content);
  const words = useMemo(() => countWords(extractText(content)), [content]);

  function finish() {
    setFailed(false);
    startSaving(async () => {
      const result = await updateEntry({ id: entry.id, title, content });
      if ("error" in result) return setFailed(true);
      // sementara ke beranda; halaman baca entri dibuat di langkah 3.6
      router.push("/");
    });
  }

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex items-center justify-between gap-3 px-3.5 pt-[50px] pb-2.5">
        <Link
          href="/"
          aria-label="kembali ke beranda"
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
        </Link>
        <p role="status" className="truncate font-hand text-base text-sub">
          {saving ? "menyimpan…" : failed ? "belum tersimpan · coba lagi" : ""}
        </p>
        <button
          type="button"
          onClick={finish}
          disabled={saving}
          className={cx(buttonClasses({ size: "md" }), "h-10 px-[18px] text-[19px]")}
        >
          selesai
        </button>
      </header>

      <div className="mx-3 flex-1 overflow-y-auto rounded-t-[22px] border-[1.5px] border-b-0 border-line bg-notebook">
        <div className="relative min-h-full px-5 pt-4">
          <div aria-hidden="true" className="absolute inset-y-0 left-10 w-[1.5px] bg-margin-line" />
          <div className="relative flex flex-col gap-3 pl-7">
            <div className="flex flex-wrap gap-1.5">
              <span className="flex h-[30px] items-center rounded-full bg-soft px-3 text-xs text-ink">
                {formatEntryChipWIB(entry.entry_at)}
              </span>
              <span
                data-mood={entry.mood}
                className="flex h-[30px] items-center rounded-full border-[1.5px] border-line bg-mood-dot px-3 font-hand text-base text-on-mood"
              >
                {entry.mood}
              </span>
              {entry.weather && (
                <span className="flex h-[30px] items-center rounded-full bg-weather-bg px-3 text-xs text-weather-ink">
                  {entry.weather}
                </span>
              )}
            </div>
            {entry.prompt_text && (
              <p className="font-hand text-[17px] leading-snug text-accent">{entry.prompt_text}</p>
            )}
            <textarea
              aria-label="judul entri"
              placeholder="judul (boleh kosong)"
              rows={1}
              maxLength={MAX_TITLE}
              value={title}
              onChange={(event) => setTitle(event.target.value.replace(/\n/g, " "))}
              onKeyDown={(event) => {
                // enter di judul pindah ke isi, bukan baris baru
                if (event.key === "Enter") {
                  event.preventDefault();
                  editor?.commands.focus("start");
                }
              }}
              className="field-sizing-content resize-none bg-transparent font-serif text-[28px] leading-[1.15] font-semibold text-ink outline-none placeholder:text-sub"
            />
            <RichEditor initialContent={initialContent} onChange={setContent} onReady={setEditor} />
          </div>
        </div>
      </div>

      <div className="mx-3 flex min-h-11 items-center justify-between gap-3 rounded-b-[22px] border-[1.5px] border-t-2 [border-top-style:dashed] border-line bg-card px-[18px] py-2">
        <div className="flex flex-wrap gap-1.5">
          {entry.tags.map((tag) => (
            <span
              key={tag.id}
              data-mood={entry.mood}
              className="rounded-full bg-mood-bg px-3 py-0.5 font-hand text-[15px] text-on-mood"
            >
              #{tag.name}
            </span>
          ))}
        </div>
        <span className="shrink-0 text-xs text-sub">{words} kata</span>
      </div>

      <Toolbar editor={editor} />
    </div>
  );
}
