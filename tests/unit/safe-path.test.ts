import { describe, expect, it } from "vitest";
import { safeNextPath } from "@/lib/safe-path";

describe("safeNextPath", () => {
  it.each([
    ["/", "/"],
    ["/kalender", "/kalender"],
    ["/arsip?q=hujan&mood=sedih", "/arsip?q=hujan&mood=sedih"],
    ["/entri/abc#akhir", "/entri/abc#akhir"],
  ])("mempertahankan path internal %s", (next, expected) => {
    expect(safeNextPath(next)).toBe(expected);
  });

  it.each([
    undefined,
    null,
    ["/kalender"],
    "",
    "kalender",
    "https://contoh.invalid/curi",
    "//contoh.invalid",
    "/\\contoh.invalid",
    "/\t/contoh.invalid",
    "javascript:alert(1)",
  ])("menolak %j", (next) => {
    expect(safeNextPath(next)).toBe("/");
  });

  it.each(["/kunci", "/kunci?next=/", "/pin/buat", "/masuk"])(
    "tidak kembali ke layar kunci atau masuk (%s)",
    (next) => {
      expect(safeNextPath(next)).toBe("/");
    },
  );
});
