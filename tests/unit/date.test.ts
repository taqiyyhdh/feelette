import { afterEach, describe, expect, it } from "vitest";
import { formatLongDateWIB, toDateKeyWIB, todayWIB } from "@/lib/date";

describe("toDateKeyWIB", () => {
  it("jam 23.30 WIB masih di hari yang sama", () => {
    // 16.30 UTC = 23.30 WIB
    expect(toDateKeyWIB(new Date("2026-12-21T16:30:00Z"))).toBe("2026-12-21");
  });

  it("detik terakhir sebelum tengah malam WIB tetap di hari yang sama", () => {
    expect(toDateKeyWIB(new Date("2026-12-21T16:59:59.999Z"))).toBe("2026-12-21");
  });

  // kasus yang salah bila memakai toISOString().slice(0, 10): di UTC masih tanggal 21
  it("tengah malam WIB sudah hari berikutnya, walau di UTC masih kemarin", () => {
    expect(toDateKeyWIB(new Date("2026-12-21T17:00:00Z"))).toBe("2026-12-22");
    expect(toDateKeyWIB(new Date("2026-12-21T17:30:00Z"))).toBe("2026-12-22");
  });

  it("pagi hari WIB", () => {
    expect(toDateKeyWIB(new Date("2026-12-21T00:30:00Z"))).toBe("2026-12-21");
  });

  it("pergantian tahun mengikuti WIB", () => {
    expect(toDateKeyWIB(new Date("2026-12-31T16:59:00Z"))).toBe("2026-12-31");
    expect(toDateKeyWIB(new Date("2026-12-31T17:00:00Z"))).toBe("2027-01-01");
  });

  it("menerima string ISO ber-offset dan angka milidetik", () => {
    expect(toDateKeyWIB("2026-12-21T23:30:00+07:00")).toBe("2026-12-21");
    expect(toDateKeyWIB(Date.UTC(2026, 11, 21, 17, 0))).toBe("2026-12-22");
  });

  describe("tidak bergantung zona waktu mesin", () => {
    const originalTz = process.env.TZ;
    afterEach(() => {
      process.env.TZ = originalTz;
    });

    it.each(["UTC", "America/Los_Angeles", "Asia/Tokyo"])("TZ=%s", (zone) => {
      process.env.TZ = zone;
      expect(toDateKeyWIB(new Date("2026-12-21T16:30:00Z"))).toBe("2026-12-21");
      expect(toDateKeyWIB(new Date("2026-12-21T17:00:00Z"))).toBe("2026-12-22");
    });
  });
});

describe("todayWIB", () => {
  it("memakai waktu yang diberikan", () => {
    expect(todayWIB(new Date("2026-12-21T16:30:00Z"))).toBe("2026-12-21");
  });

  it("tanpa argumen memakai waktu sekarang dalam format yyyy-MM-dd", () => {
    expect(todayWIB()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("formatLongDateWIB", () => {
  it("nama hari dan bulan bahasa Indonesia, huruf kecil, dalam WIB", () => {
    expect(formatLongDateWIB(new Date("2026-12-16T05:00:00Z"))).toBe("rabu, 16 desember 2026");
  });

  it("00.30 WIB sudah tanggal berikutnya", () => {
    expect(formatLongDateWIB(new Date("2026-12-16T17:30:00Z"))).toBe("kamis, 17 desember 2026");
  });
});
