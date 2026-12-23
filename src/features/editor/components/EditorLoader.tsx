"use client";

import dynamic from "next/dynamic";
import type { EntryDetail } from "@/features/entries/queries";
import type { Tag } from "@/features/tags/queries";

// TipTap dan draf localStorage hanya ada di browser: editor tidak dirender di server.
// Kerangka kartu kertas tampil selama modul editor diunduh (design README: status muat)
const EditorScreen = dynamic(() => import("./EditorScreen").then((m) => m.EditorScreen), {
  ssr: false,
  loading: () => (
    <div aria-hidden="true" className="flex h-[calc(100dvh-var(--demo-banner-h,0px))] flex-col">
      <div className="h-[104px]" />
      <div className="mx-3 flex flex-1 flex-col gap-3 rounded-[22px] border-[1.5px] border-line bg-notebook px-12 pt-5">
        <div className="h-[30px] w-40 rounded-full bg-soft" />
        <div className="mt-2 h-7 w-3/4 rounded-full bg-soft" />
        <div className="h-4 w-11/12 rounded-full bg-soft" />
        <div className="h-4 w-4/5 rounded-full bg-soft" />
      </div>
      <div className="h-[72px]" />
    </div>
  ),
});

export function EditorLoader({ entry, allTags }: { entry: EntryDetail; allTags: Tag[] }) {
  return <EditorScreen entry={entry} allTags={allTags} />;
}
