import type { TipTapNode } from "@/features/entries/content-text";
import { MOODS, type Mood } from "@/features/mood/constants";

// isi editor yang disimpan otomatis (ENT-6) dan disalin ke perangkat saat belum terkirim (ENT-7)
export type EntryFields = {
  mood: Mood;
  title: string;
  content: TipTapNode;
  weather: string;
  entryAt: string;
};

export type Draft = EntryFields & {
  // updated_at server saat draf mulai ditulis; dipakai mendeteksi perubahan dari tab lain
  baseUpdatedAt: string;
};

type DraftStorage = Pick<Storage, "getItem" | "setItem" | "removeItem" | "key" | "length">;

const PREFIX = "fl-draft-";

export const draftKey = (id: string) => `${PREFIX}${id}`;

export function writeDraft(storage: DraftStorage, id: string, draft: Draft) {
  try {
    storage.setItem(draftKey(id), JSON.stringify(draft));
  } catch {
    // penyimpanan penuh atau diblokir: autosave ke server tetap berjalan
  }
}

export function readDraft(storage: DraftStorage, id: string): Draft | null {
  try {
    const raw = storage.getItem(draftKey(id));
    if (!raw) return null;
    const draft = JSON.parse(raw) as Partial<Draft>;
    const valid =
      MOODS.includes(draft.mood as Mood) &&
      typeof draft.title === "string" &&
      typeof draft.weather === "string" &&
      typeof draft.entryAt === "string" &&
      typeof draft.baseUpdatedAt === "string" &&
      draft.content?.type === "doc";
    return valid ? (draft as Draft) : null;
  } catch {
    return null;
  }
}

export function clearDraft(storage: DraftStorage, id: string) {
  try {
    storage.removeItem(draftKey(id));
  } catch {
    // tidak ada yang perlu dibersihkan
  }
}

// dipanggil saat keluar akun: isi diary tidak boleh tertinggal di perangkat
export function clearAllDrafts(storage: DraftStorage) {
  try {
    const keys: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (key?.startsWith(PREFIX)) keys.push(key);
    }
    for (const key of keys) storage.removeItem(key);
  } catch {
    // penyimpanan diblokir: tidak ada draf
  }
}

export function sameFields(a: EntryFields, b: EntryFields): boolean {
  return (
    a.mood === b.mood &&
    a.title === b.title &&
    a.weather === b.weather &&
    a.entryAt === b.entryAt &&
    JSON.stringify(a.content) === JSON.stringify(b.content)
  );
}

// saat editor dibuka: draf yang belum terkirim dipakai bila server belum berubah sejak draf
// ditulis; bila server sudah berubah (tab/perangkat lain), pengguna memilih (SYSTEM_DESIGN §4.3)
export function restoreDecision(
  draft: Draft | null,
  server: EntryFields & { updatedAt: string },
): "none" | "apply" | "conflict" {
  if (!draft || sameFields(draft, server)) return "none";
  return draft.baseUpdatedAt === server.updatedAt ? "apply" : "conflict";
}
