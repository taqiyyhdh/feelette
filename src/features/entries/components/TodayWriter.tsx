"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { randomPrompt } from "@/content/prompts";
import type { Mood } from "@/features/mood/constants";
import { createEntry } from "../actions";
import { MoodGrid } from "./MoodGrid";
import { PromptCard } from "./PromptCard";

type TodayWriterProps = {
  // null: prompt harian dimatikan di pengaturan
  initialPrompt: string | null;
  currentMood: Mood | null;
};

// prompt + grid mood: memilih mood langsung membuat entri lalu membuka editor (ENT-1, ENT-2)
export function TodayWriter({ initialPrompt, currentMood }: TodayWriterProps) {
  const router = useRouter();
  const [prompt, setPrompt] = useState(initialPrompt);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  function pick(mood: Mood) {
    setFailed(false);
    startTransition(async () => {
      const result = await createEntry({ mood, promptText: prompt ?? undefined });
      if ("id" in result) router.push(`/entri/${result.id}/edit`);
      else setFailed(true);
    });
  }

  return (
    <>
      {prompt && <PromptCard prompt={prompt} onRefresh={() => setPrompt(randomPrompt(prompt))} />}
      <MoodGrid current={currentMood} disabled={pending} onPick={pick} />
      {failed && (
        <p role="alert" className="-mt-1 text-sm font-semibold text-danger">
          entri belum bisa dibuat. coba pilih lagi, ya.
        </p>
      )}
    </>
  );
}
