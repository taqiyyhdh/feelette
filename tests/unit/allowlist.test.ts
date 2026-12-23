import { describe, expect, it } from "vitest";
import { hasAccess, isAllowedEmail } from "@/lib/allowlist";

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

describe("hasAccess", () => {
  const demoOff = { ALLOWED_EMAILS: ALLOWED, DEMO_ENABLED: false };
  const demoOn = { ALLOWED_EMAILS: ALLOWED, DEMO_ENABLED: true };

  it("akun biasa mengikuti daftar izin, apa pun DEMO_ENABLED", () => {
    for (const env of [demoOff, demoOn]) {
      expect(hasAccess({ email: "kamu@gmail.com", is_anonymous: false }, env)).toBe(true);
      expect(hasAccess({ email: "kamu@gmail.com" }, env)).toBe(true);
      expect(hasAccess({ email: "orang-lain@gmail.com", is_anonymous: false }, env)).toBe(false);
    }
  });

  it("tamu anonim hanya diterima selama DEMO_ENABLED", () => {
    expect(hasAccess({ email: "", is_anonymous: true }, demoOn)).toBe(true);
    expect(hasAccess({ email: "", is_anonymous: true }, demoOff)).toBe(false);
  });

  it("tamu tetap ditolak saat demo mati walau membawa email yang diizinkan", () => {
    expect(hasAccess({ email: "kamu@gmail.com", is_anonymous: true }, demoOff)).toBe(false);
  });

  it("akun tanpa email dan bukan tamu ditolak walau demo aktif", () => {
    expect(hasAccess({ is_anonymous: false }, demoOn)).toBe(false);
    expect(hasAccess({}, demoOn)).toBe(false);
  });
});
