import { describe, expect, it } from "vitest";
import {
  createUnlockCookie,
  readUnlock,
  signUnlock,
  UNLOCK_COOKIE,
  verifyUnlockToken,
} from "@/lib/unlock-cookie";

// rahasia dan id fiktif khusus test
const SECRET = "rahasia-test-yang-panjangnya-lebih-dari-32-karakter";
const UID = "11111111-1111-1111-1111-111111111111";
const OTHER_UID = "22222222-2222-2222-2222-222222222222";
const NOW = Date.UTC(2026, 11, 22, 10, 0, 0);
const nowSeconds = NOW / 1000;

describe("readUnlock", () => {
  it("menerima cookie sah yang belum kedaluwarsa", async () => {
    const token = await signUnlock({ uid: UID, exp: nowSeconds + 60, ttl: 60 }, SECRET);
    expect(await readUnlock(token, SECRET, UID, NOW)).toEqual({
      uid: UID,
      exp: nowSeconds + 60,
      ttl: 60,
    });
  });

  it("menolak cookie yang sudah kedaluwarsa", async () => {
    const token = await signUnlock({ uid: UID, exp: nowSeconds, ttl: 60 }, SECRET);
    expect(await readUnlock(token, SECRET, UID, NOW)).toBeNull();
  });

  it("menolak cookie milik akun lain", async () => {
    const token = await signUnlock({ uid: OTHER_UID, exp: nowSeconds + 60, ttl: 60 }, SECRET);
    expect(await readUnlock(token, SECRET, UID, NOW)).toBeNull();
  });

  it("menolak cookie yang ditandatangani rahasia lain", async () => {
    const token = await signUnlock({ uid: UID, exp: nowSeconds + 60, ttl: 60 }, `${SECRET}-lain`);
    expect(await readUnlock(token, SECRET, UID, NOW)).toBeNull();
  });

  it("menolak isi yang diubah tanpa tanda tangan baru", async () => {
    const token = await signUnlock({ uid: UID, exp: nowSeconds + 60, ttl: 60 }, SECRET);
    const [, signature] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ uid: UID, exp: nowSeconds + 9999, ttl: 60 }))
      .toString("base64url")
      .concat(".", signature);
    expect(await readUnlock(forged, SECRET, UID, NOW)).toBeNull();
  });

  it.each([undefined, "", "abc", "a.b.c", "!!!.???", "eyJ1aWQiOjF9.AAAA"])(
    "menolak token rusak %j",
    async (token) => {
      expect(await readUnlock(token, SECRET, UID, NOW)).toBeNull();
    },
  );
});

describe("createUnlockCookie", () => {
  it("membuat cookie httpOnly yang berlaku ttl detik", async () => {
    const cookie = await createUnlockCookie(UID, 300, SECRET, NOW);
    expect(cookie.name).toBe(UNLOCK_COOKIE);
    expect(cookie.options).toMatchObject({
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 300,
    });
    expect(await readUnlock(cookie.value, SECRET, UID, NOW)).toEqual({
      uid: UID,
      exp: nowSeconds + 300,
      ttl: 300,
    });
    expect(await readUnlock(cookie.value, SECRET, UID, NOW + 300_000)).toBeNull();
  });
});

describe("verifyUnlockToken", () => {
  it("memeriksa tanda tangan dan masa berlaku tanpa cek pemilik", async () => {
    const token = await signUnlock({ uid: OTHER_UID, exp: nowSeconds + 60, ttl: 300 }, SECRET);
    expect((await verifyUnlockToken(token, SECRET, NOW))?.ttl).toBe(300);
    expect(await verifyUnlockToken(token, `${SECRET}-lain`, NOW)).toBeNull();
    expect(await verifyUnlockToken(token, SECRET, NOW + 60_000)).toBeNull();
  });
});
