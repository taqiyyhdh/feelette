import { describe, expect, it } from "vitest";
import { parsePublicEnv, parseServerEnv, validateEnv } from "@/lib/env";

// nilai fiktif
const PUBLIC = {
  NEXT_PUBLIC_SUPABASE_URL: "https://contohrefproyek12345.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_contoh",
  NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
};
const SERVER = {
  ALLOWED_EMAILS: " Pemilik@Contoh.test , kedua@contoh.test ",
  PIN_COOKIE_SECRET: "x".repeat(40),
};

describe("parsePublicEnv", () => {
  it("menerima env lengkap", () => {
    expect(parsePublicEnv(PUBLIC)).toEqual(PUBLIC);
  });

  it("menolak variabel kosong dengan menyebut namanya", () => {
    expect(() => parsePublicEnv({ ...PUBLIC, NEXT_PUBLIC_SUPABASE_URL: "" })).toThrow(
      /NEXT_PUBLIC_SUPABASE_URL: belum diisi/,
    );
  });

  it("menolak secret key yang tertukar ke variabel publik", () => {
    expect(() =>
      parsePublicEnv({ ...PUBLIC, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_secret_contoh" }),
    ).toThrow(/NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY/);
  });

  it("menolak URL bukan http/https", () => {
    expect(() =>
      parsePublicEnv({ ...PUBLIC, NEXT_PUBLIC_SITE_URL: "javascript:alert(1)" }),
    ).toThrow(/NEXT_PUBLIC_SITE_URL/);
  });
});

describe("parseServerEnv", () => {
  it("menormalkan ALLOWED_EMAILS dan memberi bawaan opsional", () => {
    expect(parseServerEnv(SERVER)).toEqual({
      ALLOWED_EMAILS: ["pemilik@contoh.test", "kedua@contoh.test"],
      PIN_COOKIE_SECRET: SERVER.PIN_COOKIE_SECRET,
      SUPABASE_SECRET_KEY: undefined,
      CRON_SECRET: undefined,
      E2E_PASSWORD: undefined,
      DEMO_ENABLED: false,
    });
  });

  it("tidak pernah menampilkan nilai variabel di pesan galat", () => {
    const secret = "rahasia-terlalu-pendek";
    let message = "";
    try {
      parseServerEnv({ ...SERVER, PIN_COOKIE_SECRET: secret });
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toContain("PIN_COOKIE_SECRET");
    expect(message).not.toContain(secret);
  });

  it("menolak email yang tidak sah", () => {
    expect(() => parseServerEnv({ ...SERVER, ALLOWED_EMAILS: "bukan-email" })).toThrow(
      /ALLOWED_EMAILS/,
    );
  });

  it("memeriksa awalan secret key bila diisi, dan DEMO_ENABLED", () => {
    expect(() => parseServerEnv({ ...SERVER, SUPABASE_SECRET_KEY: "sb_publishable_x" })).toThrow(
      /SUPABASE_SECRET_KEY/,
    );
    expect(parseServerEnv({ ...SERVER, DEMO_ENABLED: "true" }).DEMO_ENABLED).toBe(true);
    expect(() => parseServerEnv({ ...SERVER, DEMO_ENABLED: "ya" })).toThrow(/DEMO_ENABLED/);
  });
});

describe("validateEnv", () => {
  it("lolos bila semua variabel wajib ada", () => {
    expect(() => validateEnv({ ...PUBLIC, ...SERVER })).not.toThrow();
  });

  it("mengumpulkan semua variabel yang kurang dalam satu pesan", () => {
    expect(() => validateEnv({})).toThrow(
      /NEXT_PUBLIC_SUPABASE_URL[\s\S]*NEXT_PUBLIC_SITE_URL[\s\S]*ALLOWED_EMAILS[\s\S]*PIN_COOKIE_SECRET/,
    );
  });
});
