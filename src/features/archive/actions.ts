"use server";

import { requireUnlockedUser } from "@/lib/session";
import { searchEntries, type ArchivePage } from "./queries";
import { searchArchiveSchema, type SearchArchiveInput } from "./schema";

// VIEW-5: pencarian kata dan "muat lebih banyak". Lewat action (bukan query string) supaya
// kata yang dicari tidak masuk URL, riwayat browser, atau log server (AGENTS aturan 4)
export async function searchArchive(
  input: SearchArchiveInput,
): Promise<ArchivePage | { error: "invalid" | "failed" }> {
  await requireUnlockedUser();
  const parsed = searchArchiveSchema.safeParse(input);
  if (!parsed.success) return { error: "invalid" };
  try {
    return await searchEntries(parsed.data);
  } catch {
    return { error: "failed" };
  }
}
