import { describe, expect, it } from "vitest";
import { createTagSchema, normalizeTagName, tagNameSchema } from "@/features/tags/schema";

describe("normalizeTagName", () => {
  it.each([
    ["syukur", "syukur"],
    ["#Syukur", "syukur"],
    ["  ##belajar  ", "belajar"],
    ["Jalan Jalan", "jalan-jalan"],
    ["# hari   libur", "hari-libur"],
  ])("%j → %j", (input, expected) => {
    expect(normalizeTagName(input)).toBe(expected);
  });
});

describe("tagNameSchema", () => {
  it("menerima huruf kecil, angka, dan tanda - sampai 40 karakter", () => {
    expect(tagNameSchema.parse("#Kanji-2026")).toBe("kanji-2026");
    expect(tagNameSchema.safeParse("a".repeat(40)).success).toBe(true);
  });

  it.each(["", "#", "   ", "a".repeat(41), "kopi☕", "café", "tag_baru", "a/b"])(
    "menolak %j",
    (name) => {
      expect(tagNameSchema.safeParse(name).success).toBe(false);
    },
  );

  it("createTagSchema mengembalikan nama yang sudah dinormalisasi", () => {
    expect(createTagSchema.parse({ name: " #Refleksi " })).toEqual({ name: "refleksi" });
  });
});
