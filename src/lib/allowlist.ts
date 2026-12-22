// daftar izin email (AUTH-2). `allowed` sudah huruf kecil dari src/lib/env.ts;
// email dari Google dinormalkan di sini supaya perbandingan tidak peka huruf besar
export function isAllowedEmail(
  email: string | null | undefined,
  allowed: readonly string[],
): email is string {
  const normalized = email?.trim().toLowerCase();
  return !!normalized && allowed.includes(normalized);
}
