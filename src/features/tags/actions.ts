"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUnlockedUser } from "@/lib/session";
import { MAX_TAGS } from "@/features/entries/schema";
import { createTagSchema } from "./schema";

export type TagActionError = { error: "invalid" | "notFound" | "failed" };

// MOOD-5: tag baru dari panel. Idempoten per nama: nama yang sudah ada mengembalikan tag lama
export async function createTag(input: {
  name: string;
}): Promise<{ id: string; name: string } | TagActionError> {
  const { supabase } = await requireUnlockedUser();
  const parsed = createTagSchema.safeParse(input);
  if (!parsed.success) return { error: "invalid" };
  const { name } = parsed.data;

  const { data, error } = await supabase.from("tags").insert({ name }).select("id, name").single();
  if (!error) return data;
  // 23505: nama sudah dipakai (unique user_id, name)
  if (error.code !== "23505") return { error: "failed" };

  const { data: existing } = await supabase
    .from("tags")
    .select("id, name")
    .eq("name", name)
    .maybeSingle();
  return existing ?? { error: "failed" };
}

const setEntryTagsSchema = z.object({
  id: z.uuid(),
  tagIds: z.array(z.uuid()).max(MAX_TAGS),
});

// MOOD-5: ganti tag entri dengan daftar baru (maks. 10). RLS menolak tag milik orang lain
export async function setEntryTags(input: {
  id: string;
  tagIds: string[];
}): Promise<{ tagIds: string[] } | TagActionError> {
  const { supabase } = await requireUnlockedUser();
  const parsed = setEntryTagsSchema.safeParse(input);
  if (!parsed.success) return { error: "invalid" };
  const id = parsed.data.id;
  const tagIds = [...new Set(parsed.data.tagIds)];

  const { data: entry } = await supabase.from("entries").select("id").eq("id", id).maybeSingle();
  if (!entry) return { error: "notFound" };

  let remove = supabase.from("entry_tags").delete().eq("entry_id", id);
  if (tagIds.length > 0) remove = remove.not("tag_id", "in", `(${tagIds.join(",")})`);
  const { error: removeError } = await remove;
  if (removeError) return { error: "failed" };

  if (tagIds.length > 0) {
    const { error } = await supabase.from("entry_tags").upsert(
      tagIds.map((tagId) => ({ entry_id: id, tag_id: tagId })),
      { ignoreDuplicates: true },
    );
    if (error) return { error: "failed" };
  }

  revalidatePath("/");
  revalidatePath(`/entri/${id}`);
  return { tagIds };
}
