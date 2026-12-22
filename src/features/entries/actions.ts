"use server";

import { revalidatePath } from "next/cache";
import { requireUnlockedUser } from "@/lib/session";
import type { Mood } from "@/features/mood/constants";
import {
  createEntrySchema,
  setEntryMoodSchema,
  toEntryInsert,
  toEntryPatch,
  updateEntrySchema,
  type UpdateEntryInput,
  type CreateEntryInput,
} from "./schema";

// hanya kode; isi entri tidak pernah masuk log atau pesan galat (AGENTS aturan 4)
export type EntryActionError = { error: "invalid" | "notFound" | "failed" };

// ENT-4. dipanggil saat mood dipilih atau mulai mengetik, supaya autosave selalu punya id
export async function createEntry(
  input: CreateEntryInput,
): Promise<{ id: string } | EntryActionError> {
  const { supabase } = await requireUnlockedUser();
  const parsed = createEntrySchema.safeParse(input);
  if (!parsed.success) return { error: "invalid" };

  const { data, error } = await supabase
    .from("entries")
    .insert(toEntryInsert(parsed.data, new Date()))
    .select("id")
    .single();
  if (error) return { error: "failed" };

  const tagIds = parsed.data.tagIds ?? [];
  if (tagIds.length > 0) {
    // RLS menolak tag milik orang lain; entri dibatalkan supaya tidak tersimpan setengah
    const { error: tagError } = await supabase
      .from("entry_tags")
      .insert(tagIds.map((tagId) => ({ entry_id: data.id, tag_id: tagId })));
    if (tagError) {
      await supabase.from("entries").delete().eq("id", data.id);
      return { error: "failed" };
    }
  }

  revalidatePath("/");
  return { id: data.id };
}

export async function setEntryMood(input: {
  id: string;
  mood: Mood;
}): Promise<{ mood: Mood } | EntryActionError> {
  const { supabase } = await requireUnlockedUser();
  const parsed = setEntryMoodSchema.safeParse(input);
  if (!parsed.success) return { error: "invalid" };

  const { data, error } = await supabase
    .from("entries")
    .update({ mood: parsed.data.mood })
    .eq("id", parsed.data.id)
    .select("mood")
    .maybeSingle();
  if (error) return { error: "failed" };
  // entri tidak ada dan milik orang lain terlihat sama karena RLS (AGENTS aturan 5)
  if (!data) return { error: "notFound" };

  revalidatePath("/");
  revalidatePath(`/entri/${parsed.data.id}`);
  return { mood: data.mood };
}

// ENT-6: simpan otomatis. Hanya berhasil bila entri belum diubah tab lain sejak updatedAt,
// kecuali force ("timpa"). Konflik dan "tidak ada" dibedakan dengan satu query tambahan
export async function updateEntry(
  input: UpdateEntryInput,
): Promise<{ updatedAt: string } | { conflict: true } | EntryActionError> {
  const { supabase } = await requireUnlockedUser();
  const parsed = updateEntrySchema.safeParse(input);
  if (!parsed.success) return { error: "invalid" };
  const { id, updatedAt, force } = parsed.data;

  let query = supabase.from("entries").update(toEntryPatch(parsed.data)).eq("id", id);
  if (!force) query = query.eq("updated_at", updatedAt);
  const { data, error } = await query.select("updated_at").maybeSingle();
  if (error) return { error: "failed" };

  if (!data) {
    const { data: exists } = await supabase.from("entries").select("id").eq("id", id).maybeSingle();
    return exists ? { conflict: true } : { error: "notFound" };
  }

  revalidatePath("/");
  revalidatePath(`/entri/${id}`);
  return { updatedAt: data.updated_at };
}
