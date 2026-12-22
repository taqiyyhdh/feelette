"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { randomPrompt } from "@/content/prompts";
import type { Mood } from "@/features/mood/constants";
import type { Tag } from "@/features/tags/queries";
import { createEntry } from "../actions";
import { MoodGrid } from "./MoodGrid";
import { MoodSheet } from "./MoodSheet";
import { PromptCard } from "./PromptCard";

type TodayWriterProps = {
  // null: prompt harian dimatikan di pengaturan
  initialPrompt: string | null;
  currentMood: Mood | null;
  tags: Tag[];
};

// prompt + grid mood. Memilih mood membuka panel mood & tag; "pakai" membuat entri lalu
// membuka editor (ENT-1, ENT-2, MOOD-5)
export function TodayWriter({ initialPrompt, currentMood, tags }: TodayWriterProps) {
  const router = useRouter();
  const [prompt, setPrompt] = useState(initialPrompt);
  const [picked, setPicked] = useState<Mood | null>(null);
  // naik setiap panel dibuka supaya pilihan di panel mulai dari awal
  const [sheetKey, setSheetKey] = useState(0);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  function open(mood: Mood) {
    setFailed(false);
    setPicked(mood);
    setSheetKey((key) => key + 1);
  }

  function apply({ mood, tags: chosen }: { mood: Mood; tags: Tag[] }) {
    setFailed(false);
    startTransition(async () => {
      const result = await createEntry({
        mood,
        tagIds: chosen.map((tag) => tag.id),
        promptText: prompt ?? undefined,
      });
      if ("id" in result) router.push(`/entri/${result.id}/edit`);
      else setFailed(true);
    });
  }

  return (
    <>
      {prompt && <PromptCard prompt={prompt} onRefresh={() => setPrompt(randomPrompt(prompt))} />}
      <MoodGrid current={currentMood} disabled={pending} onPick={open} />
      <MoodSheet
        key={sheetKey}
        open={picked !== null}
        onClose={() => setPicked(null)}
        initialMood={picked ?? "senang"}
        initialTagIds={[]}
        tags={tags}
        pending={pending}
        error={failed ? "entri belum bisa dibuat. coba lagi, ya." : null}
        onApply={apply}
      />
    </>
  );
}
