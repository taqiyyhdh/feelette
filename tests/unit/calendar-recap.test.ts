import { describe, expect, it } from "vitest";
import { groupCounts, longestStreak, toMoodCounts, topMood } from "@/features/calendar/recap";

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

describe("longestStreak", () => {
  it("kosong = 0, satu hari = 1", () => {
    expect(longestStreak([])).toBe(0);
    expect(longestStreak(["2026-11-05"])).toBe(1);
  });

  it("mencari deret berurutan terpanjang", () => {
    expect(
      longestStreak(["2026-11-01", "2026-11-02", "2026-11-03", "2026-11-05", "2026-11-06"]),
    ).toBe(3);
  });

  it("tanggal ganda dan urutan acak tidak mengubah hasil", () => {
    expect(longestStreak(["2026-11-12", "2026-11-10", "2026-11-11", "2026-11-11"])).toBe(3);
  });

  it("melewati akhir bulan dan akhir tahun", () => {
    expect(longestStreak(["2026-02-28", "2026-03-01"])).toBe(2);
    expect(longestStreak(["2026-12-31", "2027-01-01"])).toBe(2);
    expect(longestStreak(["2028-02-28", "2028-03-01"])).toBe(1);
  });
});

describe("topMood", () => {
  it("mood dengan jumlah terbanyak", () => {
    expect(topMood(toMoodCounts({ senang: 4, bahagia: 3, sedih: 1 }))).toBe("senang");
  });

  it("seri dipecah memakai urutan MOODS", () => {
    expect(topMood(toMoodCounts({ sedih: 2, biasa: 2 }))).toBe("biasa");
  });

  it("bulan kosong = null", () => {
    expect(topMood(toMoodCounts({}))).toBeNull();
  });
});
