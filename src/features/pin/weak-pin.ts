// aturan PIN (SYSTEM_DESIGN §5); fungsi SQL set_pin dan change_pin memeriksa aturan yang sama.
// Terpisah dari schema.ts (zod) supaya form PIN di klien tidak ikut memuat zod
export function isWeakPin(pin: string): boolean {
  return pin === "1234" || /^(\d)\1{3}$/.test(pin);
}
