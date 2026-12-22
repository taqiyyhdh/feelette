import { describe, expect, it } from "vitest";
import { isAllowedEmail } from "@/lib/allowlist";

// alamat fiktif; daftar sudah huruf kecil seperti hasil src/lib/env.ts
const ALLOWED = ["kamu@gmail.com", "teman@contoh.id"];

describe("isAllowedEmail", () => {
  it("menerima email yang ada di daftar", () => {
    expect(isAllowedEmail("kamu@gmail.com", ALLOWED)).toBe(true);
    expect(isAllowedEmail("teman@contoh.id", ALLOWED)).toBe(true);
  });

  it("tidak peka huruf besar dan spasi di tepi", () => {
    expect(isAllowedEmail("Kamu@Gmail.COM", ALLOWED)).toBe(true);
    expect(isAllowedEmail("  kamu@gmail.com ", ALLOWED)).toBe(true);
  });

  it("menolak email yang tidak ada di daftar", () => {
    expect(isAllowedEmail("orang-lain@gmail.com", ALLOWED)).toBe(false);
  });

  it("menolak email yang hanya mirip", () => {
    expect(isAllowedEmail("kamu@gmail.com.evil", ALLOWED)).toBe(false);
    expect(isAllowedEmail("x-kamu@gmail.com", ALLOWED)).toBe(false);
    expect(isAllowedEmail("kamu@gmail.co", ALLOWED)).toBe(false);
  });

  it("menolak email kosong atau tidak ada", () => {
    expect(isAllowedEmail(undefined, ALLOWED)).toBe(false);
    expect(isAllowedEmail(null, ALLOWED)).toBe(false);
    expect(isAllowedEmail("", ALLOWED)).toBe(false);
    expect(isAllowedEmail("   ", ALLOWED)).toBe(false);
  });

  it("menolak semua email bila daftar kosong", () => {
    expect(isAllowedEmail("kamu@gmail.com", [])).toBe(false);
  });
});
