// daftar izin email (AUTH-2). `allowed` sudah huruf kecil dari src/lib/env.ts;
// email dari Google dinormalkan di sini supaya perbandingan tidak peka huruf besar
export function isAllowedEmail(
  email: string | null | undefined,
  allowed: readonly string[],
): email is string {
  const normalized = email?.trim().toLowerCase();
  return !!normalized && allowed.includes(normalized);
}

type AccessUser = { email?: string | null; is_anonymous?: boolean };
type AccessEnv = { ALLOWED_EMAILS: readonly string[]; DEMO_ENABLED: boolean };

// tamu demo (DEMO-1) dikenali dari is_anonymous di JWT, bukan dari kolom profil yang bisa
// diubah pemiliknya. Tamu hanya diterima selama DEMO_ENABLED; akun lain wajib ada di daftar izin
export function hasAccess(user: AccessUser, env: AccessEnv): boolean {
  if (user.is_anonymous === true) return env.DEMO_ENABLED;
  return isAllowedEmail(user.email, env.ALLOWED_EMAILS);
}
