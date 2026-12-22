import StarterKit from "@tiptap/starter-kit";
import { Handwriting } from "./handwriting";

// hanya format ENT-5 (tebal, miring, daftar berpoin, Aa); sisanya dimatikan supaya isi yang
// tersimpan cocok dengan ENTRY_NODE_TYPES / ENTRY_MARK_TYPES di features/entries/schema.ts
export const ENTRY_EXTENSIONS = [
  StarterKit.configure({
    heading: false,
    code: false,
    codeBlock: false,
    blockquote: false,
    strike: false,
    underline: false,
    link: false,
    orderedList: false,
    horizontalRule: false,
  }),
  Handwriting,
];
