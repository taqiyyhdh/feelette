import { Mark, mergeAttributes } from "@tiptap/react";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    handwriting: { toggleHandwriting: () => ReturnType };
  }
}

// ENT-5 "Aa": gaya tulisan tangan (Gochi Hand). Disimpan sebagai mark, tampilannya dari
// ENTRY_PROSE lewat atribut data-handwriting
export const Handwriting = Mark.create({
  name: "handwriting",

  parseHTML() {
    return [{ tag: "span[data-handwriting]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["span", mergeAttributes(HTMLAttributes, { "data-handwriting": "" }), 0];
  },

  addCommands() {
    return {
      toggleHandwriting:
        () =>
        ({ commands }) =>
          commands.toggleMark(this.name),
    };
  },
});
