import { notFound } from "next/navigation";
import { EditorLoader } from "@/features/editor/components/EditorLoader";
import { getEntry } from "@/features/entries/queries";

export const metadata = { title: "menulis · feelette" };

// ENT-5: layar penuh tanpa navigasi bawah; entri lain atau milik orang lain → 404
export default async function EditEntryPage({ params }: PageProps<"/entri/[id]/edit">) {
  const { id } = await params;
  const entry = await getEntry(id);
  if (!entry) notFound();

  return <EditorLoader key={entry.id} entry={entry} />;
}
