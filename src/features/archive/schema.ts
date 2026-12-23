import { z } from "zod";
import { MOODS, type Mood } from "@/features/mood/constants";

import { ARCHIVE_PAGE_SIZE, MAX_QUERY } from "./limits";

export { ARCHIVE_PAGE_SIZE, MAX_QUERY };

// kursor paginasi: entri terakhir yang sudah tampil (urutan entry_at, lalu id)
export const archiveCursorSchema = z.object({
  at: z.iso.datetime({ offset: true }),
  id: z.uuid(),
});

export type ArchiveCursor = z.infer<typeof archiveCursorSchema>;

export const archiveFiltersSchema = z.object({
  mood: z.enum(MOODS).optional(),
  tag: z.uuid().optional(),
});

export type ArchiveFilters = { mood?: Mood; tag?: string };

// input action pencarian; kata yang dicari tidak pernah masuk URL (AGENTS aturan 4)
export const searchArchiveSchema = archiveFiltersSchema.extend({
  q: z.string().trim().max(MAX_QUERY),
  cursor: archiveCursorSchema.optional(),
});

export type SearchArchiveInput = z.input<typeof searchArchiveSchema>;

// filter dari query string (?mood=&tag=): nilai yang tidak sah diabaikan satu per satu
export function parseArchiveFilters(params: { mood?: unknown; tag?: unknown }): ArchiveFilters {
  const mood = archiveFiltersSchema.shape.mood.safeParse(params.mood);
  const tag = archiveFiltersSchema.shape.tag.safeParse(params.tag);
  return {
    ...(mood.success && mood.data ? { mood: mood.data } : {}),
    ...(tag.success && tag.data ? { tag: tag.data } : {}),
  };
}

// alamat chip filter: mengganti satu filter, filter lain tetap
export function archiveHref(filters: ArchiveFilters): string {
  const params = new URLSearchParams();
  if (filters.mood) params.set("mood", filters.mood);
  if (filters.tag) params.set("tag", filters.tag);
  const query = params.toString();
  return query ? `/arsip?${query}` : "/arsip";
}
