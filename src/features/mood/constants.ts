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

// grup tidak disimpan di database; rekap menghitungnya di TS dari jumlah per mood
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

// catatan penyemangat di halaman baca entri (MOOD-3). Positif dan berat dari mockup;
// netral tidak ada di mockup, nadanya disamakan
export const ENCOURAGEMENT: Record<MoodGroup, string> = {
  positif: "hal kecil juga layak dirayakan.",
  netral: "hari biasa juga bagian dari cerita.",
  berat: "hari berat juga bagian dari cerita. besok coba lagi, pelan-pelan.",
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
