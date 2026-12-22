"use client";

import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import { useEffect } from "react";
import { cx } from "@/lib/cx";
import type { TipTapNode } from "@/features/entries/content-text";
import { ENTRY_PROSE } from "@/features/entries/prose";
import { ENTRY_EXTENSIONS } from "../extensions";

type RichEditorProps = {
  initialContent: TipTapNode;
  onChange: (content: TipTapNode) => void;
  // instance editor untuk toolbar di luar kartu
  onReady: (editor: Editor | null) => void;
};

// bagian dari EditorScreen yang dimuat lewat next/dynamic (ssr: false): TipTap hanya diunduh
// di halaman editor
export default function RichEditor({ initialContent, onChange, onReady }: RichEditorProps) {
  const editor = useEditor({
    extensions: ENTRY_EXTENSIONS,
    // entri baru berisi doc tanpa blok; TipTap butuh minimal satu paragraf
    content: initialContent.content?.length ? initialContent : "",
    immediatelyRender: false,
    editorProps: {
      attributes: {
        "aria-label": "isi entri",
        class: cx(ENTRY_PROSE, "min-h-48 pb-6 outline-none"),
      },
    },
    onUpdate: ({ editor }) => onChange(editor.getJSON() as TipTapNode),
  });

  useEffect(() => {
    onReady(editor);
    return () => onReady(null);
  }, [editor, onReady]);

  return <EditorContent editor={editor} className="entry-editor" />;
}
