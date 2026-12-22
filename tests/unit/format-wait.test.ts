import { describe, expect, it } from "vitest";
import { formatWait } from "@/features/pin/format-wait";

describe("formatWait", () => {
  it.each([
    [60, "60 detik"],
    [59, "59 detik"],
    [1, "1 detik"],
    [0.2, "1 detik"],
    [0, "0 detik"],
    [-3, "0 detik"],
    [61, "1 menit 1 detik"],
    [120, "2 menit"],
    [150, "2 menit 30 detik"],
    [3600, "1 jam"],
    [3840, "1 jam 4 menit"],
    [86400, "24 jam"],
  ])("%d detik → %s", (seconds, expected) => {
    expect(formatWait(seconds)).toBe(expected);
  });
});
