import { notFound } from "next/navigation";
import { EditorScreen } from "@/features/editor/components/EditorScreen";
import { getEntry } from "@/features/entries/queries";

export const metadata = { title: "menulis · feelette" };

// ENT-5: layar penuh tanpa navigasi bawah; entri lain atau milik orang lain → 404
export default async function EditEntryPage({ params }: PageProps<"/entri/[id]/edit">) {
  const { id } = await params;
  const entry = await getEntry(id);
  if (!entry) notFound();

  return <EditorScreen key={entry.id} entry={entry} />;
}
