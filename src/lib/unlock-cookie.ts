// Cookie fl_unlock: bukti diary sudah dibuka dengan PIN (SYSTEM_DESIGN §4.2).
// Isinya { uid, exp, ttl } yang ditandatangani HMAC-SHA256. Memakai Web Crypto supaya sama
// di proxy, Server Action, dan helper E2E. Tanpa "server-only": modul ini tidak memuat
// rahasia; secret selalu dikirim pemanggil dari env server.

export const UNLOCK_COOKIE = "fl_unlock";

export type UnlockPayload = {
  uid: string;
  // detik epoch; lewat dari ini diary terkunci lagi
  exp: number;
  // lama kunci otomatis dalam detik (profiles.auto_lock_minutes), dipakai memperpanjang exp
  ttl: number;
};

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> | null {
  if (!/^[A-Za-z0-9_-]+$/.test(text)) return null;
  try {
    const binary = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(binary, (char) => char.charCodeAt(0));
  } catch {
    return null;
  }
}

function hmacKey(secret: string) {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

export async function signUnlock(payload: UnlockPayload, secret: string): Promise<string> {
  const body = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const signature = await crypto.subtle.sign("HMAC", await hmacKey(secret), encoder.encode(body));
  return `${body}.${toBase64Url(new Uint8Array(signature))}`;
}

function isPayload(value: unknown): value is UnlockPayload {
  if (typeof value !== "object" || value === null) return false;
  const { uid, exp, ttl } = value as Record<string, unknown>;
  return typeof uid === "string" && Number.isFinite(exp) && Number.isFinite(ttl);
}

// null bila tidak ada, rusak, dipalsukan, milik akun lain, atau kedaluwarsa
export async function readUnlock(
  token: string | undefined,
  secret: string,
  uid: string,
  now = Date.now(),
): Promise<UnlockPayload | null> {
  const payload = await verifyUnlockToken(token, secret, now);
  return payload?.uid === uid ? payload : null;
}

// hanya tanda tangan dan masa berlaku, tanpa cek pemilik; untuk keputusan akses selalu
// pakai readUnlock. Dipakai layout untuk membaca ttl bagi timer kunci otomatis
export async function verifyUnlockToken(
  token: string | undefined,
  secret: string,
  now = Date.now(),
): Promise<UnlockPayload | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, signatureText] = parts;
  const signature = fromBase64Url(signatureText);
  const bodyBytes = fromBase64Url(body);
  if (!signature || !bodyBytes) return null;

  // verify (bukan membandingkan string) supaya waktu pengecekan tidak membocorkan tanda tangan
  const valid = await crypto.subtle.verify(
    "HMAC",
    await hmacKey(secret),
    signature,
    encoder.encode(body),
  );
  if (!valid) return null;

  let payload: unknown;
  try {
    payload = JSON.parse(decoder.decode(bodyBytes));
  } catch {
    return null;
  }
  if (!isPayload(payload) || payload.exp * 1000 <= now) return null;
  return payload;
}

// cookie baru (atau perpanjangan) yang berlaku ttl detik sejak now
export async function createUnlockCookie(
  uid: string,
  ttl: number,
  secret: string,
  now = Date.now(),
) {
  const value = await signUnlock({ uid, ttl, exp: Math.floor(now / 1000) + ttl }, secret);
  return {
    name: UNLOCK_COOKIE,
    value,
    options: {
      httpOnly: true,
      // dev memakai http://localhost atau IP jaringan lokal
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      path: "/",
      maxAge: ttl,
    },
  };
}
