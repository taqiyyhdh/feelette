import { describe, expect, it } from "vitest";
import {
  currentMonthWIB,
  formatDayMonth,
  formatMonthTitle,
  monthGrid,
  parseMonthParam,
  sameDayInPastYears,
  shiftMonth,
} from "@/features/calendar/month";

describe("currentMonthWIB", () => {
  it("memakai bulan WIB, bukan UTC", () => {
    // 30 nov 17.30 UTC = 1 des 00.30 WIB
    expect(currentMonthWIB(new Date("2026-11-30T17:30:00Z"))).toBe("2026-12");
  });
});

describe("parseMonthParam", () => {
  const current = "2026-12";

  it("menerima bulan yang sah", () => {
    expect(parseMonthParam("2026-11", current)).toBe("2026-11");
    expect(parseMonthParam("2019-01", current)).toBe("2019-01");
  });

  it("nilai tidak sah atau kosong jatuh ke bulan berjalan", () => {
    for (const value of [
      undefined,
      "",
      "2026-13",
      "2026-1",
      "november",
      ["2026-11"],
      "2026-11-01",
    ]) {
      expect(parseMonthParam(value, current)).toBe(current);
    }
  });

  it("bulan di masa depan jatuh ke bulan berjalan", () => {
    expect(parseMonthParam("2027-01", current)).toBe(current);
  });
});

describe("shiftMonth", () => {
  it("melewati batas tahun", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftMonth("2026-06", -18)).toBe("2024-12");
  });
});

describe("formatMonthTitle", () => {
  it("nama bulan huruf kecil + tahun", () => {
    expect(formatMonthTitle("2026-12")).toBe("desember 2026");
    expect(formatMonthTitle("2025-01")).toBe("januari 2025");
  });
});

describe("monthGrid", () => {
  it("desember 2026 dimulai hari selasa: satu sel kosong", () => {
    const grid = monthGrid("2026-12");
    expect(grid.slice(0, 2)).toEqual([null, "2026-12-01"]);
    expect(grid.filter(Boolean)).toHaveLength(31);
    expect(grid.at(-1)).toBe("2026-12-31");
  });

  it("bulan yang dimulai hari senin tanpa sel kosong", () => {
    expect(monthGrid("2026-06")[0]).toBe("2026-06-01");
  });

  it("bulan yang dimulai hari minggu: enam sel kosong", () => {
    expect(monthGrid("2026-11").indexOf("2026-11-01")).toBe(6);
  });

  it("februari kabisat punya 29 hari", () => {
    expect(monthGrid("2028-02").filter(Boolean)).toHaveLength(29);
    expect(monthGrid("2027-02").filter(Boolean)).toHaveLength(28);
  });
});

describe("sameDayInPastYears", () => {
  it("tanggal yang sama dari tahun lalu sampai tahun tertua, terbaru dulu", () => {
    expect(sameDayInPastYears("2026-12-16", 2023)).toEqual([
      "2025-12-16",
      "2024-12-16",
      "2023-12-16",
    ]);
  });

  it("tahun ini tidak ikut; kosong bila entri tertua dari tahun ini", () => {
    expect(sameDayInPastYears("2026-12-16", 2026)).toEqual([]);
  });

  it("29 februari hanya cocok dengan tahun kabisat", () => {
    expect(sameDayInPastYears("2028-02-29", 2019)).toEqual(["2024-02-29", "2020-02-29"]);
    expect(sameDayInPastYears("2028-02-28", 2027)).toEqual(["2027-02-28"]);
  });
});

describe("formatDayMonth", () => {
  it("tanggal tanpa nol di depan + nama bulan", () => {
    expect(formatDayMonth("2026-12-16")).toBe("16 desember");
    expect(formatDayMonth("2026-03-05")).toBe("5 maret");
  });
});
