import { redirect } from "next/navigation";
import { UnlockForm } from "@/features/pin/components/UnlockForm";
import { safeNextPath } from "@/lib/safe-path";
import { requireUser } from "@/lib/session";

export const metadata = { title: "terkunci · feelette" };

export default async function LockPage({ searchParams }: PageProps<"/kunci">) {
  const { supabase } = await requireUser();
  // belum punya PIN (mis. setelah lupa PIN): buat dulu; null = gagal cek, tetap tampilkan kunci
  const { data: hasPin } = await supabase.rpc("has_pin");
  if (hasPin === false) redirect("/pin/buat");

  const { next } = await searchParams;
  return <UnlockForm next={safeNextPath(next)} />;
}
