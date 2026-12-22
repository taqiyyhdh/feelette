import "server-only";
import { excerpt } from "@/features/entries/excerpt";
import { shiftMonth } from "@/features/calendar/month";
import type { Mood } from "@/features/mood/constants";
import { requireUnlockedUser } from "@/lib/session";
import { ARCHIVE_PAGE_SIZE, type ArchiveCursor, type ArchiveFilters } from "./schema";

type SearchParams = ArchiveFilters & { q?: string; cursor?: ArchiveCursor };

// filter yang sama untuk daftar dan hitungan per bulan
type Filterable<B> = {
  eq(column: string, value: string): B;
  textSearch(column: string, query: string, options: { type: "websearch"; config: string }): B;
};

function applyFilters<B extends Filterable<B>>(builder: B, { mood, tag, q }: SearchParams): B {
  let result = builder;
  if (mood) result = result.eq("mood", mood);
  // "filter" = embed entry_tags kedua (inner join) khusus penyaring, tag yang tampil tetap lengkap
  if (tag) result = result.eq("filter.tag_id", tag);
  // 'simple' seperti kolom search; websearch aman untuk masukan bebas (tanda kutip, minus, or)
  if (q) result = result.textSearch("search", q, { type: "websearch", config: "simple" });
  return result;
}

type TagRow = { id: string; name: string };

// select dengan embed bersyarat tidak bisa disimpulkan otomatis oleh supabase-js
type EntryRow = {
  id: string;
  title: string | null;
  content_text: string;
  mood: Mood;
  entry_at: string;
  date_key: string;
  entry_tags: { tags: TagRow | null }[];
};

export type ArchiveEntry = Omit<EntryRow, "entry_tags"> & { tags: TagRow[] };

function tagsOf(rows: { tags: TagRow | null }[]): TagRow[] {
  return rows
    .flatMap(({ tags }) => (tags ? [tags] : []))
    .sort((a, b) => a.name.localeCompare(b.name));
}

// VIEW-5: satu halaman arsip (20 entri) + jumlah entri per bulan yang tampil.
// Pesan galat tidak pernah memuat kata yang dicari (AGENTS aturan 4)
export async function searchEntries(params: SearchParams) {
  const { supabase } = await requireUnlockedUser();
  const filterEmbed = params.tag ? ", filter:entry_tags!inner(tag_id)" : "";

  let query = applyFilters(
    supabase
      .from("entries")
      .select(
        `id, title, content_text, mood, entry_at, date_key, entry_tags(tags(id, name))${filterEmbed}`,
      ),
    params,
  );
  if (params.cursor) {
    const { at, id } = params.cursor;
    // nilai dikutip karena tanggal ISO memuat ":" dan "+"
    query = query.or(`entry_at.lt."${at}",and(entry_at.eq."${at}",id.lt.${id})`);
  }
  const { data, error } = await query
    .order("entry_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(ARCHIVE_PAGE_SIZE + 1)
    .overrideTypes<EntryRow[], { merge: false }>();
  if (error) throw new Error("gagal memuat arsip");

  const page = data.slice(0, ARCHIVE_PAGE_SIZE);
  const entries: ArchiveEntry[] = page.map(({ entry_tags, content_text, ...entry }) => ({
    ...entry,
    content_text: excerpt(content_text, 160),
    tags: tagsOf(entry_tags),
  }));
  const last = page.at(-1);
  const nextCursor =
    data.length > ARCHIVE_PAGE_SIZE && last ? { at: last.entry_at, id: last.id } : null;

  // jumlah per bulan untuk judul "desember 2026 · 14 entri", dengan filter yang sama
  const months = [...new Set(entries.map((entry) => entry.date_key.slice(0, 7)))];
  const counts = await Promise.all(
    months.map(async (month) => {
      const { count, error: countError } = await applyFilters(
        supabase
          .from("entries")
          .select(`id${filterEmbed}`, { count: "exact", head: true })
          .gte("date_key", `${month}-01`)
          .lt("date_key", `${shiftMonth(month, 1)}-01`),
        params,
      );
      if (countError) throw new Error("gagal memuat arsip");
      return [month, count ?? 0] as const;
    }),
  );

  return { entries, nextCursor, monthCounts: Object.fromEntries(counts) as Record<string, number> };
}

export type ArchivePage = Awaited<ReturnType<typeof searchEntries>>;
