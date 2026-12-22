import { describe, expect, it } from "vitest";
import { MOOD_GROUP, MOOD_MOTIF, MOODS } from "@/features/mood/constants";

describe("konstanta mood", () => {
  it("berisi 9 mood unik", () => {
    expect(MOODS).toHaveLength(9);
    expect(new Set(MOODS).size).toBe(9);
  });

  it("setiap mood punya grup sesuai SYSTEM_DESIGN §6.2", () => {
    const count = (group: string) => MOODS.filter((m) => MOOD_GROUP[m] === group).length;
    expect(count("positif")).toBe(3);
    expect(count("netral")).toBe(2);
    expect(count("berat")).toBe(4);
  });

  it("memakai 8 motif, bahagia dan senang berbagi bintang kilau", () => {
    expect(new Set(MOODS.map((m) => MOOD_MOTIF[m])).size).toBe(8);
    expect(MOOD_MOTIF.bahagia).toBe("sparkle");
    expect(MOOD_MOTIF.senang).toBe("sparkle");
  });
});
