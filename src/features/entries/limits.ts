// batas entri (SYSTEM_DESIGN §5); judul juga dibatasi varchar(160) di database.
// Terpisah dari schema.ts (zod) supaya komponen klien bisa memakainya tanpa ikut memuat zod
export const MAX_TITLE = 160;
export const MAX_TEXT = 50_000;
export const MAX_TAGS = 10;
export const MAX_PROMPT = 200;
export const MAX_WEATHER = 40;
