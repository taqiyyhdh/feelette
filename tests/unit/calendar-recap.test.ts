import { describe, expect, it } from "vitest";
import { groupCounts, toMoodCounts } from "@/features/calendar/recap";

describe("toMoodCounts", () => {
  it("mengisi 9 mood, yang tidak ada bernilai 0", () => {
    const counts = toMoodCounts({ senang: 2, sedih: 1 });
    expect(Object.keys(counts)).toHaveLength(9);
    expect(counts.senang).toBe(2);
    expect(counts.berat).toBe(0);
  });

  it("mengabaikan kunci asing dan nilai bukan angka", () => {
    const counts = toMoodCounts({ marah: 5, biasa: "3", lelah: -1 });
    expect(Object.values(counts).every((n) => n === 0)).toBe(true);
  });

  it("nilai bukan objek menghasilkan semua 0", () => {
    expect(toMoodCounts(null).senang).toBe(0);
    expect(toMoodCounts([1, 2]).senang).toBe(0);
  });
});

describe("groupCounts", () => {
  it("menjumlahkan mood per grup (contoh mockup kalender)", () => {
    const counts = toMoodCounts({
      bahagia: 3,
      senang: 4,
      bersyukur: 1,
      biasa: 1,
      lelah: 1,
      cemas: 1,
      kesal: 1,
      sedih: 1,
      berat: 1,
    });
    expect(groupCounts(counts)).toEqual({ positif: 8, netral: 2, berat: 4 });
  });

  it("bulan kosong: semua grup 0", () => {
    expect(groupCounts(toMoodCounts({}))).toEqual({ positif: 0, netral: 0, berat: 0 });
  });
});
