import { z } from "zod";

import { MAX_TAG_LENGTH } from "./limits";

export { MAX_TAG_LENGTH };

// "#Jalan Jalan " → "jalan-jalan": tag disimpan tanpa #, huruf kecil, spasi jadi "-"
export function normalizeTagName(input: string): string {
  return input.trim().replace(/^#+/, "").trim().toLowerCase().replace(/\s+/g, "-");
}

// SYSTEM_DESIGN §5; database memeriksa pola yang sama (check constraint tags.name)
export const tagNameSchema = z
  .string()
  .transform(normalizeTagName)
  .pipe(z.string().regex(new RegExp(`^[a-z0-9-]{1,${MAX_TAG_LENGTH}}$`)));

export const createTagSchema = z.object({ name: tagNameSchema });
