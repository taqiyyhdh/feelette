import type { SupabaseClient } from "@supabase/supabase-js";
import { todayWIB } from "@/lib/date";

// Data fiktif untuk E2E kalender, rekap, setahun lalu, dan arsip (akun e2e, lewat RLS).
// Semua tanggal sebelum hari ini, jadi tidak bentrok dengan entry.spec.ts yang hanya
// memakai dan membersihkan entri mulai hari ini (keduanya berjalan paralel).

export const LOOK_BACK_MONTH = "2026-11";
const TAG_PREFIX = "lb-";

type SeedEntry = {
  day: number;
  mood: string;
  title: string;
  text: string;
  tags?: string[];
  // jam WIB; bawaannya 12.00
  hour?: number;
};

// 21 entri november 2026 (1 nov = minggu). Hitungan yang diuji E2E:
// senang 7, bahagia 3, biasa/bersyukur/lelah/sedih 2, cemas/kesal/berat 1
// → positif 12, netral 4, berat 5; streak terpanjang 7 (20–26 nov);
// tag: lb-belajar 5, lb-syukur 4, lb-keluarga 3, lb-refleksi 1
export const NOVEMBER: SeedEntry[] = [
  {
    day: 1,
    mood: "senang",
    title: "minggu santai",
    text: "bangun siang lalu menyiram tanaman.",
    tags: ["syukur"],
  },
  {
    day: 2,
    mood: "bahagia",
    title: "kabar baik",
    text: "adik diterima di sekolah impiannya.",
    tags: ["keluarga"],
  },
  { day: 3, mood: "biasa", title: "hari kerja", text: "rapat pagi, makan siang, pulang." },
  {
    day: 4,
    mood: "senang",
    title: "kelas baru",
    text: "mulai belajar menggambar dengan cat air.",
    tags: ["belajar"],
  },
  {
    day: 5,
    mood: "bersyukur",
    title: "teh sore",
    text: "teh hangat dan hujan rintik di luar.",
    tags: ["syukur"],
  },
  { day: 6, mood: "lelah", title: "lembur", text: "laporan akhir bulan belum selesai." },
  {
    day: 9,
    mood: "cemas",
    title: "menunggu hasil",
    text: "deg-degan menunggu hasil ujian.",
    tags: ["belajar"],
  },
  {
    day: 10,
    mood: "kesal",
    title: "macet dan hujan",
    text: "macet panjang, payung pelangi tertinggal di kantor.",
    tags: ["belajar"],
  },
  { day: 11, mood: "sedih", title: "pamit", text: "teman dekat pindah ke kota lain." },
  { day: 12, mood: "sedih", title: "pagi mendung", text: "masih kepikiran soal kemarin.", hour: 9 },
  {
    day: 12,
    mood: "senang",
    title: "malam yang hangat",
    text: "ditelepon teman lama sampai larut.",
    hour: 20,
  },
  {
    day: 13,
    mood: "berat",
    title: "capek",
    text: "semua terasa berat hari ini.",
    tags: ["refleksi"],
  },
  {
    day: 16,
    mood: "senang",
    title: "nilai keluar",
    text: "ujian kemarin ternyata lulus.",
    tags: ["belajar"],
  },
  {
    day: 17,
    mood: "bahagia",
    title: "makan bersama",
    text: "makan malam satu keluarga.",
    tags: ["keluarga"],
  },
  { day: 20, mood: "senang", title: "jalan pagi", text: "jalan kaki keliling kompleks." },
  {
    day: 21,
    mood: "biasa",
    title: "belanja mingguan",
    text: "belanja sayur di pasar.",
    tags: ["belajar"],
  },
  {
    day: 22,
    mood: "bersyukur",
    title: "sehat",
    text: "badan terasa segar lagi.",
    tags: ["syukur"],
  },
  { day: 23, mood: "senang", title: "buku baru", text: "menamatkan novel dalam dua hari." },
  { day: 24, mood: "lelah", title: "pindahan meja", text: "merapikan kamar seharian." },
  {
    day: 25,
    mood: "bahagia",
    title: "ulang tahun ibu",
    text: "kue buatan sendiri berhasil.",
    tags: ["keluarga"],
  },
  {
    day: 26,
    mood: "senang",
    title: "akhir pekan",
    text: "piknik kecil di taman kota.",
    tags: ["syukur"],
  },
];

// tanggal hari ini (WIB) di tahun-tahun lalu; 29 feb hanya ada di tahun kabisat
export function pastYearDates(today = todayWIB()): [string, string] {
  const year = Number(today.slice(0, 4));
  const [first, second] = today.endsWith("-02-29") ? [4, 8] : [1, 2];
  return [`${year - first}${today.slice(4)}`, `${year - second}${today.slice(4)}`];
}

function doc(text: string) {
  return { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] };
}

function row(dateKey: string, entry: Omit<SeedEntry, "day">) {
  const hour = entry.hour ?? 12;
  return {
    mood: entry.mood,
    title: entry.title,
    content: doc(entry.text),
    content_text: entry.text,
    word_count: entry.text.split(/\s+/).length,
    date_key: dateKey,
    // jam WIB → UTC
    entry_at: new Date(`${dateKey}T${String(hour).padStart(2, "0")}:00:00+07:00`).toISOString(),
  };
}

export async function clearLookBack(supabase: SupabaseClient, today = todayWIB()) {
  // entry_tags ikut terhapus lewat cascade
  await supabase.from("entries").delete().lt("date_key", today);
  await supabase.from("tags").delete().like("name", `${TAG_PREFIX}%`);
}

export async function seedLookBack(supabase: SupabaseClient, today = todayWIB()) {
  await clearLookBack(supabase, today);

  const names = [...new Set(NOVEMBER.flatMap((entry) => entry.tags ?? []))];
  const { data: tags, error: tagError } = await supabase
    .from("tags")
    .insert(names.map((name) => ({ name: `${TAG_PREFIX}${name}` })))
    .select("id, name");
  if (tagError || !tags) throw new Error(`gagal membuat tag uji: ${tagError?.code}`);
  const tagId = new Map(tags.map((tag) => [tag.name.slice(TAG_PREFIX.length), tag.id as string]));

  const [lastYear, twoYearsAgo] = pastYearDates(today);
  const rows = [
    ...NOVEMBER.map(({ day, ...entry }) =>
      row(`${LOOK_BACK_MONTH}-${String(day).padStart(2, "0")}`, entry),
    ),
    row(lastYear, {
      mood: "bersyukur",
      title: "kenangan tahun lalu",
      text: "hari yang penuh syukur.",
    }),
    row(twoYearsAgo, {
      mood: "cemas",
      title: "kenangan dua tahun lalu",
      text: "hari yang membuat cemas.",
    }),
  ];
  const { data: entries, error } = await supabase.from("entries").insert(rows).select("id");
  if (error || !entries) throw new Error(`gagal membuat entri uji: ${error?.code}`);

  const links = NOVEMBER.flatMap((entry, index) =>
    (entry.tags ?? []).map((name) => ({ entry_id: entries[index].id, tag_id: tagId.get(name) })),
  );
  const { error: linkError } = await supabase.from("entry_tags").insert(links);
  if (linkError) throw new Error(`gagal menempel tag uji: ${linkError.code}`);

  return { ids: entries.map((entry) => entry.id as string), lastYear, twoYearsAgo };
}
