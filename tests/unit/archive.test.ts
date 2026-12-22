import { describe, expect, it } from "vitest";
import { groupByMonth } from "@/features/archive/group";
import { archiveHref, parseArchiveFilters, searchArchiveSchema } from "@/features/archive/schema";

const TAG = "3f1c2a8e-4b5d-4e6f-9a7b-1c2d3e4f5a6b";

describe("parseArchiveFilters", () => {
  it("menerima mood dan tag yang sah", () => {
    expect(parseArchiveFilters({ mood: "cemas", tag: TAG })).toEqual({ mood: "cemas", tag: TAG });
  });

  it("nilai tidak sah diabaikan satu per satu", () => {
    expect(parseArchiveFilters({ mood: "marah", tag: TAG })).toEqual({ tag: TAG });
    expect(parseArchiveFilters({ mood: "sedih", tag: "bukan-uuid" })).toEqual({ mood: "sedih" });
    expect(parseArchiveFilters({ mood: ["sedih"], tag: undefined })).toEqual({});
  });
});

describe("archiveHref", () => {
  it("tanpa filter kembali ke /arsip", () => {
    expect(archiveHref({})).toBe("/arsip");
  });

  it("menggabungkan mood dan tag", () => {
    expect(archiveHref({ mood: "senang", tag: TAG })).toBe(`/arsip?mood=senang&tag=${TAG}`);
  });
});

describe("searchArchiveSchema", () => {
  it("merapikan spasi kata yang dicari", () => {
    expect(searchArchiveSchema.parse({ q: "  pelangi " }).q).toBe("pelangi");
  });

  it("menolak kata yang terlalu panjang dan kursor yang rusak", () => {
    expect(searchArchiveSchema.safeParse({ q: "a".repeat(101) }).success).toBe(false);
    expect(
      searchArchiveSchema.safeParse({ q: "", cursor: { at: "kemarin", id: TAG } }).success,
    ).toBe(false);
  });

  it("menerima kursor dari entry_at Supabase", () => {
    const cursor = { at: "2026-11-26T05:00:00+00:00", id: TAG };
    expect(searchArchiveSchema.parse({ q: "", cursor }).cursor).toEqual(cursor);
  });
});

describe("groupByMonth", () => {
  it("mengelompokkan entri berurutan per bulan WIB (date_key)", () => {
    const groups = groupByMonth([
      { id: "a", date_key: "2026-12-01" },
      { id: "b", date_key: "2026-11-30" },
      { id: "c", date_key: "2026-11-02" },
      { id: "d", date_key: "2025-12-16" },
    ]);
    expect(groups.map((g) => [g.month, g.entries.map((e) => e.id)])).toEqual([
      ["2026-12", ["a"]],
      ["2026-11", ["b", "c"]],
      ["2025-12", ["d"]],
    ]);
  });

  it("daftar kosong menghasilkan tanpa kelompok", () => {
    expect(groupByMonth([])).toEqual([]);
  });
});
