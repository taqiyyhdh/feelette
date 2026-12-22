import { MOOD_GROUP, MOODS, type Mood, type MoodGroup } from "@/features/mood/constants";

export type MoodCounts = Record<Mood, number>;

// jumlah per mood dari jsonb monthly_recap; kunci asing atau nilai bukan angka diabaikan
export function toMoodCounts(value: unknown): MoodCounts {
  const source = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  return Object.fromEntries(
    MOODS.map((mood) => {
      const count = source[mood];
      return [mood, typeof count === "number" && count > 0 ? count : 0];
    }),
  ) as MoodCounts;
}

// VIEW-2: positif / netral / berat untuk kartu rekap di kalender
export function groupCounts(counts: MoodCounts): Record<MoodGroup, number> {
  const groups: Record<MoodGroup, number> = { positif: 0, netral: 0, berat: 0 };
  for (const mood of MOODS) groups[MOOD_GROUP[mood]] += counts[mood];
  return groups;
}
