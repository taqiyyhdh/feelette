import { z } from "zod";
import { toDateKeyWIB } from "@/lib/date";
import type { TablesInsert } from "@/lib/supabase/types";
import { MOODS } from "@/features/mood/constants";
import { countWords, extractText, type TipTapNode } from "./content-text";

// batas entri (SYSTEM_DESIGN §5); judul juga dibatasi varchar(160) di database
export const MAX_TITLE = 160;
export const MAX_TEXT = 50_000;
export const MAX_TAGS = 10;
export const MAX_PROMPT = 200;

export const moodSchema = z.enum(MOODS);

const attrsSchema = z.record(z.string(), z.json());

const nodeSchema: z.ZodType<TipTapNode> = z.lazy(() =>
  z.object({
    type: z.string().min(1).max(40),
    text: z.string().optional(),
    attrs: attrsSchema.optional(),
    marks: z
      .array(z.object({ type: z.string().min(1).max(40), attrs: attrsSchema.optional() }))
      .optional(),
    content: z.array(nodeSchema).optional(),
  }),
);

export const entryContentSchema = nodeSchema
  .refine((doc) => doc.type === "doc")
  .refine((doc) => extractText(doc).length <= MAX_TEXT);

export const createEntrySchema = z.object({
  mood: moodSchema,
  title: z.string().trim().max(MAX_TITLE).optional(),
  content: entryContentSchema.optional(),
  tagIds: z.array(z.uuid()).max(MAX_TAGS).optional(),
  entryAt: z.iso.datetime({ offset: true }).optional(),
  // prompt yang tampil saat entri dibuat, ikut disimpan agar tetap terbaca di editor (ENT-2)
  promptText: z.string().trim().max(MAX_PROMPT).optional(),
});

export type CreateEntryInput = z.input<typeof createEntrySchema>;

export const setEntryMoodSchema = z.object({ id: z.uuid(), mood: moodSchema });

const EMPTY_DOC: TipTapNode = { type: "doc", content: [] };

// baris baru untuk tabel entries. user_id sengaja tidak ada: diisi auth.uid() (AGENTS aturan 3)
export function toEntryInsert(
  data: z.output<typeof createEntrySchema>,
  now: Date,
): TablesInsert<"entries"> {
  const content = data.content ?? EMPTY_DOC;
  const contentText = extractText(content);
  const entryAt = data.entryAt ?? now.toISOString();

  return {
    mood: data.mood,
    title: data.title || null,
    content,
    content_text: contentText,
    word_count: countWords(contentText),
    entry_at: entryAt,
    date_key: toDateKeyWIB(entryAt),
    prompt_text: data.promptText || null,
  };
}
