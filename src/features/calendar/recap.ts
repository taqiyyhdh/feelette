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

const DAY_MS = 24 * 60 * 60 * 1000;

// VIEW-3: deret tanggal berurutan terpanjang dari daftar date_key (yyyy-MM-dd)
export function longestStreak(dateKeys: readonly string[]): number {
  // hanya hitungan kalender, jadi UTC aman dipakai
  const days = [...new Set(dateKeys)]
    .map((key) => Date.parse(`${key}T00:00:00Z`))
    .sort((a, b) => a - b);
  let longest = 0;
  let run = 0;
  days.forEach((day, index) => {
    run = index > 0 && day - days[index - 1] === DAY_MS ? run + 1 : 1;
    longest = Math.max(longest, run);
  });
  return longest;
}

// mood terbanyak; seri dipecah memakai urutan MOODS, null bila bulan kosong
export function topMood(counts: MoodCounts): Mood | null {
  let top: Mood | null = null;
  for (const mood of MOODS) {
    if (counts[mood] > 0 && (top === null || counts[mood] > counts[top])) top = mood;
  }
  return top;
}
