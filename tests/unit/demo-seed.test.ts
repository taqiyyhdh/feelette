import { describe, expect, it } from "vitest";
import { buildDemoEntries, DEMO_PIN, DEMO_TAGS } from "@/features/demo/seed";
import { createEntrySchema, MAX_TAGS } from "@/features/entries/schema";
import { MOODS } from "@/features/mood/constants";
import { isWeakPin } from "@/features/pin/weak-pin";
import { tagNameSchema } from "@/features/tags/schema";
import { todayWIB } from "@/lib/date";

// 23 des 2026, 21.00 WIB
const NOW = new Date("2026-12-23T14:00:00Z");
const DAY = 86_400_000;

describe("buildDemoEntries", () => {
  const rows = buildDemoEntries(NOW);
  const keys = rows.map((row) => row.insert.date_key);

  it("±20 entri dalam 60 hari terakhir dan satu entri tepat setahun lalu", () => {
    const recent = keys.filter((key) => key >= "2026-10-24" && key <= "2026-12-23");
    expect(recent.length).toBeGreaterThanOrEqual(18);
    expect(recent.length).toBeLessThanOrEqual(22);
    expect(keys.filter((key) => key === "2025-12-23")).toHaveLength(1);
    expect(recent.length + 1).toBe(rows.length);
  });

  it("memuat kesembilan mood", () => {
    expect(new Set(rows.map((row) => row.insert.mood))).toEqual(new Set(MOODS));
  });

  it("setiap entri lolos validasi yang sama dengan createEntry", () => {
    for (const { insert, tags } of rows) {
      expect(
        createEntrySchema.safeParse({
          mood: insert.mood,
          title: insert.title,
          content: insert.content,
          entryAt: insert.entry_at,
        }).success,
      ).toBe(true);
      expect(insert.content_text?.length).toBeGreaterThan(0);
      expect(insert.word_count).toBeGreaterThan(0);
      expect(tags.length).toBeLessThanOrEqual(MAX_TAGS);
      for (const tag of tags) expect(DEMO_TAGS).toContain(tag);
    }
    // user_id diisi auth.uid() di database (AGENTS aturan 3)
    expect(rows.every((row) => !("user_id" in row.insert))).toBe(true);
  });

  it("semua tag valid dan dipakai", () => {
    expect(DEMO_TAGS.length).toBeGreaterThanOrEqual(4);
    for (const tag of DEMO_TAGS) expect(tagNameSchema.parse(tag)).toBe(tag);
  });

  it("id entri unik", () => {
    expect(new Set(rows.map((row) => row.insert.id)).size).toBe(rows.length);
  });

  it("tidak ada entri di masa depan, dan bulan berjalan selalu punya data", () => {
    // termasuk tepat setelah tengah malam di tanggal 1 (WIB)
    for (const now of [NOW, new Date("2026-11-30T17:30:00Z")]) {
      const built = buildDemoEntries(now);
      const month = todayWIB(now).slice(0, 7);
      for (const row of built) {
        expect(new Date(row.insert.entry_at ?? "").getTime()).toBeLessThanOrEqual(now.getTime());
      }
      expect(built.some((row) => row.insert.date_key.startsWith(month))).toBe(true);
    }
  });

  it("entri hari ini tercatat di tanggal WIB hari ini", () => {
    const today = rows.filter((row) => row.insert.date_key === "2026-12-23");
    expect(today).toHaveLength(1);
    expect(NOW.getTime() - new Date(today[0]?.insert.entry_at ?? "").getTime()).toBeLessThan(DAY);
  });

  it("29 februari: entri setahun lalu jatuh di 28 februari", () => {
    const leap = buildDemoEntries(new Date("2028-02-29T05:00:00Z"));
    expect(leap.map((row) => row.insert.date_key)).toContain("2027-02-28");
  });
});

describe("DEMO_PIN", () => {
  it("4 digit dan bukan PIN lemah", () => {
    expect(DEMO_PIN).toMatch(/^\d{4}$/);
    expect(isWeakPin(DEMO_PIN)).toBe(false);
  });
});
