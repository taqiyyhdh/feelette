"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUnlockedUser } from "@/lib/session";
import {
  createEntrySchema,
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

const deleteEntrySchema = z.object({ id: z.uuid() });

// ENT-9: hapus permanen; entry_tags ikut terhapus lewat on delete cascade. Berhasil = ke /arsip
export async function deleteEntry(input: { id: string }): Promise<EntryActionError> {
  const { supabase } = await requireUnlockedUser();
  const parsed = deleteEntrySchema.safeParse(input);
  if (!parsed.success) return { error: "invalid" };

  const { data, error } = await supabase
    .from("entries")
    .delete()
    .eq("id", parsed.data.id)
    .select("id");
  if (error) return { error: "failed" };
  if (data.length === 0) return { error: "notFound" };

  revalidatePath("/");
  revalidatePath("/arsip");
  redirect("/arsip");
}
