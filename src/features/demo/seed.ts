import type { SupabaseClient } from "@supabase/supabase-js";
import { format, isValid, parseISO, subDays } from "date-fns";
import type { TipTapNode } from "@/features/entries/content-text";
import { createEntrySchema, toEntryInsert } from "@/features/entries/schema";
import type { Mood } from "@/features/mood/constants";
import { fromDateTimeInputWIB, todayWIB } from "@/lib/date";
import type { Database, TablesInsert } from "@/lib/supabase/types";

// DEMO-3: PIN tamu ditampilkan di layar kunci; lolos aturan PIN lemah (pin/weak-pin.ts)
export const DEMO_PIN = "2468";

type DemoEntry = {
  // 0 = hari ini (beberapa menit lalu), supaya bulan berjalan selalu punya data rekap
  daysAgo: number;
  time: string; // HH:mm WIB, tidak dipakai untuk hari ini
  mood: Mood;
  title: string;
  paragraphs: string[];
  tags: string[];
};

// semua isi fiktif (AGENTS: data seed harus fiktif). 9 mood, rentang ±2 bulan, rapat di
// minggu terakhir supaya kalender bulan ini dan rekap langsung terisi (DEMO-2)
const ENTRIES: DemoEntry[] = [
  {
    daysAgo: 0,
    time: "",
    mood: "senang",
    title: "kopi susu di teras",
    paragraphs: [
      "hari ini cerah. aku duduk di teras dengan kopi susu dan menulis daftar kecil.",
      "rasanya ringan, seperti tidak ada yang perlu dikejar.",
    ],
    tags: [],
  },
  {
    daysAgo: 1,
    time: "21:10",
    mood: "lelah",
    title: "rapat yang tidak selesai-selesai",
    paragraphs: ["tiga rapat berturut-turut. pulang langsung rebahan, belum sempat makan malam."],
    tags: ["kerja"],
  },
  {
    daysAgo: 2,
    time: "19:30",
    mood: "bersyukur",
    title: "makan malam bersama ibu",
    paragraphs: [
      "ibu masak sop ayam. kami ngobrol lama soal masa kecilku yang suka kabur ke rumah tetangga.",
    ],
    tags: ["keluarga"],
  },
  {
    daysAgo: 3,
    time: "07:45",
    mood: "biasa",
    title: "hari selasa biasa",
    paragraphs: [
      "bangun, kerja, makan siang di warung dekat kantor. tidak ada yang istimewa, dan itu juga tidak apa-apa.",
    ],
    tags: [],
  },
  {
    daysAgo: 4,
    time: "22:05",
    mood: "cemas",
    title: "presentasi besok",
    paragraphs: [
      "slide sudah jadi, tapi kepalaku terus memutar skenario terburuk.",
      "catatan untuk diri sendiri: tarik napas, kamu sudah latihan dua kali.",
    ],
    tags: ["kerja"],
  },
  {
    daysAgo: 6,
    time: "18:20",
    mood: "bahagia",
    title: "presentasinya lancar!",
    paragraphs: ["ternyata semua baik-baik saja. tim mentraktir es teh manis untuk merayakan."],
    tags: ["kerja", "teman"],
  },
  {
    daysAgo: 8,
    time: "20:40",
    mood: "kesal",
    title: "kereta terlambat lagi",
    paragraphs: ["empat puluh menit berdiri di peron. besok coba berangkat lebih pagi."],
    tags: [],
  },
  {
    daysAgo: 10,
    time: "06:30",
    mood: "senang",
    title: "lari pagi 3 km",
    paragraphs: ["pertama kali lari tanpa berhenti. udara pagi enak sekali."],
    tags: ["olahraga"],
  },
  {
    daysAgo: 12,
    time: "21:50",
    mood: "sedih",
    title: "kangen nenek",
    paragraphs: [
      "lewat toko kue langganan nenek dan tiba-tiba mataku panas.",
      "aku beli satu kue lapis, dimakan pelan-pelan sambil mengingat ceritanya.",
    ],
    tags: ["keluarga"],
  },
  {
    daysAgo: 15,
    time: "16:15",
    mood: "bersyukur",
    title: "hujan sore dan buku baru",
    paragraphs: ["hujan turun pas aku membuka halaman pertama novel baru. waktu yang pas."],
    tags: ["buku"],
  },
  {
    daysAgo: 18,
    time: "20:00",
    mood: "berat",
    title: "minggu yang panjang",
    paragraphs: [
      "rasanya semua datang bersamaan. aku menulis ini supaya tidak semuanya tinggal di kepala.",
      "besok pelan-pelan saja.",
    ],
    tags: ["kerja"],
  },
  {
    daysAgo: 21,
    time: "09:10",
    mood: "bahagia",
    title: "jalan-jalan ke kebun raya",
    paragraphs: ["piknik kecil di bawah pohon besar. kami tertawa sampai perut sakit."],
    tags: ["jalan-jalan", "teman"],
  },
  {
    daysAgo: 24,
    time: "23:30",
    mood: "lelah",
    title: "begadang menyelesaikan laporan",
    paragraphs: ["laporan selesai jam sebelas malam. besok tidur siang, janji."],
    tags: ["kerja"],
  },
  {
    daysAgo: 28,
    time: "19:00",
    mood: "biasa",
    title: "masak sayur asem",
    paragraphs: ["mencoba resep ibu. rasanya hampir sama, kurang sedikit asam."],
    tags: ["keluarga"],
  },
  {
    daysAgo: 32,
    time: "07:20",
    mood: "senang",
    title: "sepeda pagi keliling kompleks",
    paragraphs: ["ketemu kucing oranye yang ikut berlari di samping sepeda."],
    tags: ["olahraga"],
  },
  {
    daysAgo: 36,
    time: "21:15",
    mood: "cemas",
    title: "menunggu kabar",
    paragraphs: [
      "sudah seminggu belum ada jawaban. aku coba sibukkan diri dengan merapikan lemari.",
    ],
    tags: [],
  },
  {
    daysAgo: 41,
    time: "20:45",
    mood: "bersyukur",
    title: "teman lama menelepon",
    paragraphs: [
      "dua jam mengobrol seperti tidak pernah berpisah. lain kali harus ketemu langsung.",
    ],
    tags: ["teman"],
  },
  {
    daysAgo: 46,
    time: "15:30",
    mood: "sedih",
    title: "film yang bikin menangis",
    paragraphs: [
      "akhirnya menonton film yang direkomendasikan semua orang. ternyata memang sedih.",
    ],
    tags: [],
  },
  {
    daysAgo: 51,
    time: "18:40",
    mood: "kesal",
    title: "salah paham kecil",
    paragraphs: [
      "pesanku dibaca dengan nada yang berbeda dari maksudku.",
      "sudah diluruskan, tapi masih sedikit mengganjal.",
    ],
    tags: ["teman"],
  },
  {
    daysAgo: 55,
    time: "10:00",
    mood: "bahagia",
    title: "pantai dan es kelapa",
    paragraphs: ["ombaknya tenang. adik membangun istana pasir yang langsung disapu ombak."],
    tags: ["jalan-jalan", "keluarga"],
  },
];

// untuk halaman "hari ini, setahun lalu" (VIEW-4)
const YEAR_AGO: Omit<DemoEntry, "daysAgo"> = {
  time: "20:00",
  mood: "senang",
  title: "hari pertama menulis di sini",
  paragraphs: [
    "aku mau mencoba menulis sedikit setiap hari. semoga tahun depan aku membaca ini sambil tersenyum.",
  ],
  tags: ["buku"],
};

export const DEMO_TAGS = [...new Set([...ENTRIES, YEAR_AGO].flatMap((entry) => entry.tags))];

function toDoc(paragraphs: string[]): TipTapNode {
  return {
    type: "doc",
    content: paragraphs.map((text) => ({ type: "paragraph", content: [{ type: "text", text }] })),
  };
}

// hitungan kalender pada kunci tanggal WIB, bukan pada jam: tidak terpengaruh zona waktu server
function daysBefore(dateKey: string, days: number): string {
  return format(subDays(parseISO(dateKey), days), "yyyy-MM-dd");
}

// 29 februari tahun lalu tidak ada; pakai 28 februari
function yearBefore(dateKey: string): string {
  const key = `${Number(dateKey.slice(0, 4)) - 1}${dateKey.slice(4)}`;
  return isValid(parseISO(key)) ? key : key.replace(/-29$/, "-28");
}

export type DemoRow = { insert: TablesInsert<"entries"> & { id: string }; tags: string[] };

// DEMO-2. Murni (tanpa database) supaya bisa diuji; baris dibentuk lewat toEntryInsert yang sama
// dengan createEntry, jadi date_key, content_text, dan word_count konsisten dengan entri asli
export function buildDemoEntries(now: Date): DemoRow[] {
  const today = todayWIB(now);
  const items = [
    ...ENTRIES.map((entry) => ({ ...entry, dateKey: daysBefore(today, entry.daysAgo) })),
    { ...YEAR_AGO, daysAgo: -1, dateKey: yearBefore(today) },
  ];

  return items.map((item) => {
    const entryAt =
      item.daysAgo === 0
        ? new Date(now.getTime() - 2 * 60_000).toISOString()
        : fromDateTimeInputWIB(`${item.dateKey}T${item.time}`);
    if (!entryAt) throw new Error("jam contoh demo tidak valid");

    const data = createEntrySchema.parse({
      mood: item.mood,
      title: item.title,
      content: toDoc(item.paragraphs),
      entryAt,
    });
    return { insert: { id: crypto.randomUUID(), ...toEntryInsert(data, now) }, tags: item.tags };
  });
}

// Ditulis dengan sesi tamu sendiri, jadi tunduk RLS (tanpa secret key). Hanya dipanggil
// seedDemo untuk tamu yang belum punya PIN: tamu itu belum pernah bisa membuka diary, jadi
// semua barisnya pasti sisa seed yang gagal dan aman dihapus sebelum mengulang.
// set_pin paling akhir: has_pin = true berarti seed sudah lengkap
export async function insertDemoData(
  supabase: SupabaseClient<Database>,
  userId: string,
  now: Date,
): Promise<boolean> {
  // filter user_id hanya untuk klausa WHERE (PostgREST menolak delete tanpa filter); RLS tetap berlaku
  const cleared = await Promise.all([
    supabase.from("entries").delete().eq("user_id", userId),
    supabase.from("tags").delete().eq("user_id", userId),
  ]);
  if (cleared.some((result) => result.error)) return false;

  const { data: tags, error: tagError } = await supabase
    .from("tags")
    .insert(DEMO_TAGS.map((name) => ({ name })))
    .select("id, name");
  if (tagError) return false;
  const tagId = new Map(tags.map((tag) => [tag.name, tag.id]));

  const rows = buildDemoEntries(now);
  const { error: entryError } = await supabase
    .from("entries")
    .insert(rows.map((row) => row.insert));
  if (entryError) return false;

  const links = rows.flatMap((row) =>
    row.tags.map((name) => ({ entry_id: row.insert.id, tag_id: tagId.get(name) ?? "" })),
  );
  const { error: linkError } = await supabase.from("entry_tags").insert(links);
  if (linkError) return false;

  // penanda data saja; pengecekan tamu tetap memakai is_anonymous di JWT (SYSTEM_DESIGN §4.5)
  const { error: profileError } = await supabase
    .from("profiles")
    .update({ is_demo: true })
    .eq("user_id", userId);
  if (profileError) return false;

  const { error: pinError } = await supabase.rpc("set_pin", { pin: DEMO_PIN });
  return !pinError;
}
