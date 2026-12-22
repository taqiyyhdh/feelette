import "server-only";
import { requireUnlockedUser } from "@/lib/session";
import type { ExportEntryRow, ExportTagRow } from "./format";

// batas baris per permintaan PostgREST (bawaan Supabase: 1000)
const PAGE_SIZE = 1000;

const ENTRY_COLUMNS =
  "id, date_key, entry_at, mood, title, content, content_text, word_count, weather, prompt_text, created_at, updated_at, entry_tags(tags(name))";

// SET-4: semua entri dan tag milik pengguna (RLS). null bila pembacaan gagal
export async function getExportRows(): Promise<{
  entries: ExportEntryRow[];
  tags: ExportTagRow[];
} | null> {
  const { supabase } = await requireUnlockedUser();

  const entries: ExportEntryRow[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("entries")
      .select(ENTRY_COLUMNS)
      .order("entry_at")
      .order("id")
      .range(from, from + PAGE_SIZE - 1);
    if (error) return null;
    entries.push(...data);
    if (data.length < PAGE_SIZE) break;
  }

  const tags: ExportTagRow[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("tags")
      .select("name, created_at")
      .order("name")
      .range(from, from + PAGE_SIZE - 1);
    if (error) return null;
    tags.push(...data);
    if (data.length < PAGE_SIZE) break;
  }

  return { entries, tags };
}
