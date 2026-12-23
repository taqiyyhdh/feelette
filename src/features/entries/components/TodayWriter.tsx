"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { randomPrompt } from "@/content/prompts";
import type { Mood } from "@/features/mood/constants";
import type { Tag } from "@/features/tags/queries";
import { createEntry } from "../actions";
import { MoodGrid } from "./MoodGrid";
import { PromptCard } from "./PromptCard";

// 5.6: panel mood (dan tag) baru dibutuhkan setelah mood dipilih; tidak ikut dihidrasi saat
// beranda dibuka. Modulnya diunduh saat browser senggang (lihat useEffect di bawah)
const loadMoodSheet = () => import("./MoodSheet").then((m) => m.MoodSheet);
const MoodSheet = dynamic(loadMoodSheet, { ssr: false });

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

  useEffect(() => {
    // unduh lebih awal supaya panel langsung terbuka saat mood pertama dipilih.
    // Safari iOS belum punya requestIdleCallback, jadi memakai jeda singkat
    if ("requestIdleCallback" in window) {
      const id = requestIdleCallback(() => void loadMoodSheet());
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(() => void loadMoodSheet(), 1500);
    return () => clearTimeout(id);
  }, []);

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
      {sheetKey > 0 && (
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
      )}
    </>
  );
}
