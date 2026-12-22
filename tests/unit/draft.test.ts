import { describe, expect, it } from "vitest";
import {
  clearAllDrafts,
  clearDraft,
  draftKey,
  readDraft,
  restoreDecision,
  writeDraft,
  type Draft,
  type EntryFields,
} from "@/features/editor/draft";

function memoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    key: (i) => [...map.keys()][i] ?? null,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, String(v)),
    removeItem: (k) => void map.delete(k),
    clear: () => map.clear(),
  };
}

const ID = "3f2b8c1e-6a4d-4f7e-9b1a-2c5d8e0f1a2b";
const fields: EntryFields = {
  mood: "senang",
  title: "sore",
  content: {
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text: "teh" }] }],
  },
  weather: "",
  entryAt: "2026-12-22T08:00:00+00:00",
};
const draft: Draft = { ...fields, baseUpdatedAt: "v1" };

describe("penyimpanan draf", () => {
  it("menulis dan membaca kembali dengan kunci fl-draft-<id>", () => {
    const storage = memoryStorage();
    writeDraft(storage, ID, draft);
    expect(storage.getItem(`fl-draft-${ID}`)).not.toBeNull();
    expect(draftKey(ID)).toBe(`fl-draft-${ID}`);
    expect(readDraft(storage, ID)).toEqual(draft);
  });

  it("draf rusak atau tidak lengkap diabaikan", () => {
    const storage = memoryStorage();
    storage.setItem(draftKey(ID), "{bukan json");
    expect(readDraft(storage, ID)).toBeNull();
    storage.setItem(draftKey(ID), JSON.stringify({ title: "x" }));
    expect(readDraft(storage, ID)).toBeNull();
  });

  it("clearDraft hanya menghapus draf entri itu", () => {
    const storage = memoryStorage();
    writeDraft(storage, ID, draft);
    writeDraft(storage, "lain", draft);
    clearDraft(storage, ID);
    expect(readDraft(storage, ID)).toBeNull();
    expect(readDraft(storage, "lain")).not.toBeNull();
  });

  it("clearAllDrafts menghapus semua draf, data lain tetap", () => {
    const storage = memoryStorage();
    writeDraft(storage, "a", draft);
    writeDraft(storage, "b", draft);
    storage.setItem("pengaturan-lain", "1");
    clearAllDrafts(storage);
    expect(storage.length).toBe(1);
    expect(storage.getItem("pengaturan-lain")).toBe("1");
  });

  it("penyimpanan yang melempar galat tidak merusak editor", () => {
    const broken = {
      ...memoryStorage(),
      setItem: () => {
        throw new Error("penuh");
      },
    };
    expect(() => writeDraft(broken, ID, draft)).not.toThrow();
  });
});

describe("restoreDecision", () => {
  const server = { ...fields, updatedAt: "v1" };

  it("tanpa draf atau draf sama dengan server: tidak ada yang dipulihkan", () => {
    expect(restoreDecision(null, server)).toBe("none");
    expect(restoreDecision(draft, server)).toBe("none");
  });

  it("draf dari versi lama tanpa mood diabaikan", () => {
    const storage = memoryStorage();
    const old: Partial<Draft> = { ...draft };
    delete old.mood;
    storage.setItem(draftKey(ID), JSON.stringify(old));
    expect(readDraft(storage, ID)).toBeNull();
  });

  it("draf berbeda dan server belum berubah: draf dipakai lalu dikirim", () => {
    expect(restoreDecision({ ...draft, title: "sore hujan" }, server)).toBe("apply");
    expect(restoreDecision({ ...draft, mood: "lelah" }, server)).toBe("apply");
  });

  it("draf berbeda tapi server sudah berubah di tempat lain: konflik", () => {
    expect(restoreDecision({ ...draft, title: "sore hujan" }, { ...server, updatedAt: "v2" })).toBe(
      "conflict",
    );
  });
});
