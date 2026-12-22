import { z } from "zod";
import { toDateKeyWIB } from "@/lib/date";
import type { TablesInsert, TablesUpdate } from "@/lib/supabase/types";
import { MOODS } from "@/features/mood/constants";
import { countWords, extractText, type TipTapNode } from "./content-text";

// batas entri (SYSTEM_DESIGN §5); judul juga dibatasi varchar(160) di database
export const MAX_TITLE = 160;
export const MAX_TEXT = 50_000;
export const MAX_TAGS = 10;
export const MAX_PROMPT = 200;
export const MAX_WEATHER = 40;

// hanya node dan mark yang diaktifkan di editor (ENT-5); selain ini ditolak server,
// jadi renderer halaman baca cukup mengenal daftar ini
export const ENTRY_NODE_TYPES = [
  "doc",
  "paragraph",
  "text",
  "hardBreak",
  "bulletList",
  "listItem",
] as const;
export const ENTRY_MARK_TYPES = ["bold", "italic", "handwriting"] as const;

export const moodSchema = z.enum(MOODS);

const attrsSchema = z.record(z.string(), z.json());

const nodeSchema: z.ZodType<TipTapNode> = z.lazy(() =>
  z.object({
    type: z.enum(ENTRY_NODE_TYPES),
    text: z.string().optional(),
    attrs: attrsSchema.optional(),
    marks: z
      .array(z.object({ type: z.enum(ENTRY_MARK_TYPES), attrs: attrsSchema.optional() }))
      .optional(),
    content: z.array(nodeSchema).optional(),
  }),
);

export const entryContentSchema = nodeSchema
  .refine((doc) => doc.type === "doc")
  .refine((doc) => extractText(doc).length <= MAX_TEXT);

const titleSchema = z.string().trim().max(MAX_TITLE);

export const createEntrySchema = z.object({
  mood: moodSchema,
  title: titleSchema.optional(),
  content: entryContentSchema.optional(),
  tagIds: z.array(z.uuid()).max(MAX_TAGS).optional(),
  entryAt: z.iso.datetime({ offset: true }).optional(),
  // prompt yang tampil saat entri dibuat, ikut disimpan agar tetap terbaca di editor (ENT-2)
  promptText: z.string().trim().max(MAX_PROMPT).optional(),
});

export type CreateEntryInput = z.input<typeof createEntrySchema>;

export const setEntryMoodSchema = z.object({ id: z.uuid(), mood: moodSchema });

// simpan otomatis (ENT-6): updatedAt = versi yang terakhir dilihat editor; force = "timpa"
// saat konflik antar-tab. Field yang tidak dikirim tidak berubah
export const updateEntrySchema = z.object({
  id: z.uuid(),
  updatedAt: z.string().min(1),
  force: z.boolean().optional(),
  title: titleSchema.optional(),
  content: entryContentSchema.optional(),
  weather: z.string().trim().max(MAX_WEATHER).optional(),
  entryAt: z.iso.datetime({ offset: true }).optional(),
});

export type UpdateEntryInput = z.input<typeof updateEntrySchema>;

const EMPTY_DOC: TipTapNode = { type: "doc", content: [] };

// content_text dan word_count selalu diturunkan dari isi di server (SYSTEM_DESIGN §4.3)
function contentFields(content: TipTapNode) {
  const contentText = extractText(content);
  return { content, content_text: contentText, word_count: countWords(contentText) };
}

// baris baru untuk tabel entries. user_id sengaja tidak ada: diisi auth.uid() (AGENTS aturan 3)
export function toEntryInsert(
  data: z.output<typeof createEntrySchema>,
  now: Date,
): TablesInsert<"entries"> {
  const entryAt = data.entryAt ?? now.toISOString();

  return {
    mood: data.mood,
    title: data.title || null,
    ...contentFields(data.content ?? EMPTY_DOC),
    entry_at: entryAt,
    date_key: toDateKeyWIB(entryAt),
    prompt_text: data.promptText || null,
  };
}

export function toEntryPatch(data: z.output<typeof updateEntrySchema>): TablesUpdate<"entries"> {
  return {
    ...(data.title !== undefined && { title: data.title || null }),
    ...(data.content && contentFields(data.content)),
    ...(data.weather !== undefined && { weather: data.weather || null }),
    ...(data.entryAt && { entry_at: data.entryAt, date_key: toDateKeyWIB(data.entryAt) }),
  };
}
