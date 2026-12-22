import "server-only";
import { requireUnlockedUser } from "@/lib/session";

// semua tag milik pengguna untuk panel mood & tag (MOOD-5)
export async function getTags() {
  const { supabase } = await requireUnlockedUser();
  const { data, error } = await supabase.from("tags").select("id, name").order("name");
  if (error) throw new Error("gagal memuat tag");
  return data;
}

export type Tag = Awaited<ReturnType<typeof getTags>>[number];
