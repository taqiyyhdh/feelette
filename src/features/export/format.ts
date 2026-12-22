import type { Json } from "@/lib/supabase/types";

// baris entri seperti dibaca dari database untuk ekspor (tanpa user_id dan kolom search)
export type ExportEntryRow = {
  id: string;
  date_key: string;
  entry_at: string;
  mood: string;
  title: string | null;
  content: Json;
  content_text: string;
  word_count: number;
  weather: string | null;
  prompt_text: string | null;
  created_at: string;
  updated_at: string;
  entry_tags: { tags: { name: string } | null }[];
};

export type ExportTagRow = { name: string; created_at: string };

// versi format berkas; dinaikkan bila bentuknya berubah supaya impor di masa depan bisa membedakan
export const EXPORT_VERSION = 1;

// SET-4: berkas JSON berisi semua entri (lama ke baru) + tag. Tag entri ditulis sebagai nama,
// supaya berkasnya bisa dibaca tanpa mencocokkan id
export function buildExport(entries: ExportEntryRow[], tags: ExportTagRow[], exportedAt: Date) {
  return {
    app: "feelette",
    version: EXPORT_VERSION,
    exportedAt: exportedAt.toISOString(),
    entries: [...entries]
      .sort((a, b) => a.entry_at.localeCompare(b.entry_at) || a.id.localeCompare(b.id))
      .map(({ entry_tags, ...entry }) => ({
        ...entry,
        tags: entry_tags
          .flatMap(({ tags: tag }) => (tag ? [tag.name] : []))
          .sort((a, b) => a.localeCompare(b)),
      })),
    tags: [...tags].sort((a, b) => a.name.localeCompare(b.name)),
  };
}

export function exportFileName(dateKey: string): string {
  return `feelette-${dateKey}.json`;
}
