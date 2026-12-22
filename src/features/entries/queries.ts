import "server-only";
import { todayWIB } from "@/lib/date";
import { requireUnlockedUser } from "@/lib/session";

// ENT-1, ENT-3: semua entri hari ini (WIB), terbaru dulu
export async function getTodayEntries() {
  const { supabase } = await requireUnlockedUser();
  const { data, error } = await supabase
    .from("entries")
    .select("id, title, content_text, mood, entry_at, entry_tags(tags(id, name))")
    .eq("date_key", todayWIB())
    .order("entry_at", { ascending: false });
  if (error) throw new Error("gagal memuat entri hari ini");

  return data.map(({ entry_tags, ...entry }) => ({
    ...entry,
    tags: entry_tags
      .flatMap(({ tags }) => (tags ? [tags] : []))
      .sort((a, b) => a.name.localeCompare(b.name)),
  }));
}

export type TodayEntry = Awaited<ReturnType<typeof getTodayEntries>>[number];
