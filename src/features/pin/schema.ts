import { z } from "zod";

// aturan PIN (SYSTEM_DESIGN §5); fungsi SQL set_pin dan change_pin memeriksa aturan yang sama
export function isWeakPin(pin: string): boolean {
  return pin === "1234" || /^(\d)\1{3}$/.test(pin);
}

export const pinSchema = z.string().regex(/^\d{4}$/);

const newPinSchema = pinSchema.refine((pin) => !isWeakPin(pin));

export const createPinSchema = z
  .object({ pin: newPinSchema, confirm: z.string() })
  .refine(({ pin, confirm }) => pin === confirm);
