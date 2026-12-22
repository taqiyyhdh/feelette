import { describe, expect, it } from "vitest";
import { excerpt } from "@/features/entries/excerpt";

describe("excerpt", () => {
  it("teks pendek tidak berubah, spasi dan baris baru dirapikan", () => {
    expect(excerpt("  hari ini\nhafal kosakata  baru ")).toBe("hari ini hafal kosakata baru");
  });

  it("teks panjang dipotong di batas kata lalu diberi elipsis", () => {
    const result = excerpt("kata ".repeat(60), 50);
    expect(result.endsWith("kata…")).toBe(true);
    expect(result.length).toBeLessThanOrEqual(51);
  });

  it("satu kata sangat panjang tetap dipotong tepat di batas", () => {
    expect(excerpt("a".repeat(80), 50)).toBe(`${"a".repeat(50)}…`);
  });
});
