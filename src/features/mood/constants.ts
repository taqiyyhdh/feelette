// urutan mengikuti panduan tema dan grid pilih mood (3×3)
export const MOODS = [
  "bahagia",
  "senang",
  "bersyukur",
  "biasa",
  "lelah",
  "cemas",
  "kesal",
  "sedih",
  "berat",
] as const;

export type Mood = (typeof MOODS)[number];

export type MoodGroup = "positif" | "netral" | "berat";

// grup tidak disimpan di database; fungsi SQL rekap memakai pemetaan yang sama
export const MOOD_GROUP: Record<Mood, MoodGroup> = {
  bahagia: "positif",
  senang: "positif",
  bersyukur: "positif",
  biasa: "netral",
  lelah: "netral",
  cemas: "berat",
  kesal: "berat",
  sedih: "berat",
  berat: "berat",
};

export type MotifName =
  "sparkle" | "daisy" | "cloud" | "teacup" | "spiral" | "zigzag" | "crescent" | "moonRain";

export const MOOD_MOTIF: Record<Mood, MotifName> = {
  bahagia: "sparkle",
  senang: "sparkle",
  bersyukur: "daisy",
  biasa: "cloud",
  lelah: "teacup",
  cemas: "spiral",
  kesal: "zigzag",
  sedih: "crescent",
  berat: "moonRain",
};
