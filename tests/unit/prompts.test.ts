import { describe, expect, it } from "vitest";
import { PROMPTS, promptForDate, randomPrompt } from "@/content/prompts";

describe("PROMPTS", () => {
  it("sekitar 60 prompt, unik, huruf kecil, muat di kolom prompt_text", () => {
    expect(PROMPTS.length).toBeGreaterThanOrEqual(55);
    expect(new Set(PROMPTS).size).toBe(PROMPTS.length);
    for (const prompt of PROMPTS) {
      expect(prompt).toBe(prompt.toLowerCase());
      expect(prompt.length).toBeLessThanOrEqual(200);
    }
  });
});

describe("promptForDate", () => {
  it("sama sepanjang hari yang sama", () => {
    expect(promptForDate("2026-12-22")).toBe(promptForDate("2026-12-22"));
  });

  it("berganti di hari berikutnya", () => {
    expect(promptForDate("2026-12-23")).not.toBe(promptForDate("2026-12-22"));
    expect(promptForDate("2027-01-01")).not.toBe(promptForDate("2026-12-31"));
  });

  it("selalu dari daftar, termasuk tanggal sebelum 1970", () => {
    for (const key of ["1969-07-20", "2026-02-28", "2028-02-29"]) {
      expect(PROMPTS).toContain(promptForDate(key));
    }
  });
});

describe("randomPrompt", () => {
  it("tidak pernah mengembalikan prompt yang sedang tampil", () => {
    const current = PROMPTS[0];
    for (const r of [0, 0.25, 0.5, 0.999999]) {
      const next = randomPrompt(current, () => r);
      expect(next).not.toBe(current);
      expect(PROMPTS).toContain(next);
    }
  });
});
