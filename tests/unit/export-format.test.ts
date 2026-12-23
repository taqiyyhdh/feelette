import { describe, expect, it } from "vitest";
import { buildExport, type ExportEntryRow, exportFileName } from "@/features/export/format";

function entry(id: string, entryAt: string, tags: (string | null)[] = []): ExportEntryRow {
  return {
    id,
    date_key: entryAt.slice(0, 10),
    entry_at: entryAt,
    mood: "senang",
    title: `entri ${id}`,
    content: { type: "doc", content: [] },
    content_text: "isi fiktif",
    word_count: 2,
    weather: null,
    prompt_text: null,
    created_at: entryAt,
    updated_at: entryAt,
    entry_tags: tags.map((name) => ({ tags: name ? { name } : null })),
  };
}

describe("buildExport", () => {
  const exportedAt = new Date("2026-12-22T10:00:00Z");

  it("menulis kepala berkas, entri lama ke baru, dan nama tag", () => {
    const result = buildExport(
      [
        entry("b", "2026-12-02T01:00:00Z", ["syukur", null, "belajar"]),
        entry("a", "2026-11-30T01:00:00Z"),
      ],
      [
        { name: "syukur", created_at: "2026-11-01T00:00:00Z" },
        { name: "belajar", created_at: "2026-11-02T00:00:00Z" },
      ],
      exportedAt,
    );

    expect(result.app).toBe("feelette");
    expect(result.version).toBe(1);
    expect(result.exportedAt).toBe("2026-12-22T10:00:00.000Z");
    expect(result.entries.map((e) => e.id)).toEqual(["a", "b"]);
    expect(result.entries[1].tags).toEqual(["belajar", "syukur"]);
    expect(result.entries[0].tags).toEqual([]);
    expect(result.tags.map((t) => t.name)).toEqual(["belajar", "syukur"]);
  });

  it("tidak membawa kolom relasi mentah ke berkas", () => {
    const [first] = buildExport([entry("a", "2026-12-01T00:00:00Z")], [], exportedAt).entries;
    expect(first).not.toHaveProperty("entry_tags");
    expect(first).not.toHaveProperty("user_id");
  });

  it("berkas kosong tetap valid", () => {
    expect(buildExport([], [], exportedAt)).toMatchObject({ entries: [], tags: [] });
  });
});

describe("exportFileName", () => {
  it("memakai tanggal WIB", () => {
    expect(exportFileName("2026-12-22")).toBe("feelette-2026-12-22.json");
  });
});
