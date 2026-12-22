import { z } from "zod";

// Validasi env (ARCHITECTURE §6). Tanpa "server-only" karena dipakai juga oleh
// lib/supabase/client.ts dan next.config.ts. Pesan galat hanya berisi nama variabel
// dan aturannya, tidak pernah nilainya (AGENTS aturan 4 & 9).

type Source = Record<string, string | undefined>;

// baris kosong di .env dianggap belum diisi
const blankToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const required = (rule: string) => ({
  error: (issue: { input?: unknown }) => (issue.input === undefined ? "belum diisi" : rule),
});

const httpUrl = (rule: string) =>
  z.preprocess(blankToUndefined, z.url({ protocol: /^https?$/, ...required(rule) }));

const publicSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: httpUrl("harus URL, mis. https://<ref>.supabase.co"),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.preprocess(
    blankToUndefined,
    z
      .string(required("harus teks"))
      // mencegah kunci secret tertukar ke variabel yang ikut terkirim ke browser
      .startsWith("sb_publishable_", { error: "harus publishable key (sb_publishable_...)" }),
  ),
  NEXT_PUBLIC_SITE_URL: httpUrl("harus URL, mis. http://localhost:3000"),
});

const serverSchema = z.object({
  ALLOWED_EMAILS: z.preprocess(
    (value) =>
      typeof value === "string"
        ? value
            .split(",")
            .map((email) => email.trim().toLowerCase())
            .filter(Boolean)
        : value,
    z
      .array(z.email({ error: "berisi alamat yang bukan email" }), required("harus daftar email"))
      .min(1, { error: "belum diisi" }),
  ),
  PIN_COOKIE_SECRET: z.preprocess(
    blankToUndefined,
    z.string(required("harus teks")).min(32, { error: "minimal 32 karakter acak" }),
  ),
  // hanya dibutuhkan klien admin (cron fase 7 dan skrip); diperiksa saat klien dibuat
  SUPABASE_SECRET_KEY: z.preprocess(
    blankToUndefined,
    z.string().startsWith("sb_secret_", { error: "harus secret key (sb_secret_...)" }).optional(),
  ),
  CRON_SECRET: z.preprocess(blankToUndefined, z.string().optional()),
  // hanya dipakai Playwright (tests/e2e/helpers/auth.ts), tidak dibaca aplikasi
  E2E_PASSWORD: z.preprocess(blankToUndefined, z.string().optional()),
  DEMO_ENABLED: z.preprocess(
    blankToUndefined,
    z
      .enum(["true", "false"], { error: 'harus "true" atau "false"' })
      .default("false")
      .transform((value) => value === "true"),
  ),
});

export type PublicEnv = z.infer<typeof publicSchema>;
export type ServerEnv = z.infer<typeof serverSchema>;

function issues(error: z.ZodError): string[] {
  return error.issues.map((issue) => `- ${String(issue.path[0] ?? "?")}: ${issue.message}`);
}

function fail(lines: string[]): never {
  throw new Error(`env tidak valid (lihat .env.example):\n${lines.join("\n")}`);
}

export function parsePublicEnv(source: Source): PublicEnv {
  const result = publicSchema.safeParse(source);
  return result.success ? result.data : fail(issues(result.error));
}

export function parseServerEnv(source: Source): ServerEnv {
  const result = serverSchema.safeParse(source);
  return result.success ? result.data : fail(issues(result.error));
}

let publicCache: PublicEnv | undefined;
let serverCache: ServerEnv | undefined;

export function getPublicEnv(): PublicEnv {
  // referensi eksplisit: Next hanya menyisipkan NEXT_PUBLIC_* yang ditulis lengkap ke bundle klien
  publicCache ??= parsePublicEnv({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  });
  return publicCache;
}

export function getServerEnv(): ServerEnv {
  if (typeof window !== "undefined") {
    throw new Error("getServerEnv hanya boleh dipanggil di server");
  }
  serverCache ??= parseServerEnv(process.env);
  return serverCache;
}

// dipanggil next.config.ts: dev, build, dan typecheck gagal bila env wajib kurang
export function validateEnv(source: Source = process.env): void {
  const lines = [publicSchema.safeParse(source), serverSchema.safeParse(source)].flatMap(
    (result) => (result.success ? [] : issues(result.error)),
  );
  if (lines.length > 0) fail(lines);
}
