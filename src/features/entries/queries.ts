import "server-only";
import { z } from "zod";
import { todayWIB } from "@/lib/date";
import { requireUnlockedUser } from "@/lib/session";
import type { TipTapNode } from "./content-text";

type TagRow = { id: string; name: string };

function tagsOf(rows: { tags: TagRow | null }[]): TagRow[] {
  return rows
    .flatMap(({ tags }) => (tags ? [tags] : []))
    .sort((a, b) => a.name.localeCompare(b.name));
}

// ENT-1, ENT-3: semua entri hari ini (WIB), terbaru dulu
export async function getTodayEntries() {
  const { supabase } = await requireUnlockedUser();
  const { data, error } = await supabase
    .from("entries")
    .select("id, title, content_text, mood, entry_at, entry_tags(tags(id, name))")
    .eq("date_key", todayWIB())
    .order("entry_at", { ascending: false });
  if (error) throw new Error("gagal memuat entri hari ini");

  return data.map(({ entry_tags, ...entry }) => ({ ...entry, tags: tagsOf(entry_tags) }));
}

export type TodayEntry = Awaited<ReturnType<typeof getTodayEntries>>[number];

const idSchema = z.uuid();

// entri untuk editor dan halaman baca; null = tidak ada atau milik orang lain (RLS) → 404
export async function getEntry(id: string) {
  if (!idSchema.safeParse(id).success) return null;
  const { supabase } = await requireUnlockedUser();
  const { data, error } = await supabase
    .from("entries")
    .select(
      "id, title, content, mood, weather, prompt_text, entry_at, updated_at, entry_tags(tags(id, name))",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("gagal memuat entri");
  if (!data) return null;

  const { entry_tags, content, ...entry } = data;
  // isi sudah divalidasi entryContentSchema setiap kali ditulis lewat action
  return { ...entry, content: content as TipTapNode, tags: tagsOf(entry_tags) };
}

export type EntryDetail = NonNullable<Awaited<ReturnType<typeof getEntry>>>;

// VIEW-6: entri sebelum dan sesudah berdasarkan entry_at, untuk navigasi di halaman baca
export async function getEntryNeighbors(entryAt: string) {
  const { supabase } = await requireUnlockedUser();
  const columns = "id, title, mood, entry_at";
  const [prev, next] = await Promise.all([
    supabase
      .from("entries")
      .select(columns)
      .lt("entry_at", entryAt)
      .order("entry_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("entries")
      .select(columns)
      .gt("entry_at", entryAt)
      .order("entry_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
  ]);
  if (prev.error || next.error) throw new Error("gagal memuat entri sekitar");
  return { prev: prev.data, next: next.data };
}

export type EntryNeighbor = NonNullable<Awaited<ReturnType<typeof getEntryNeighbors>>["prev"]>;
