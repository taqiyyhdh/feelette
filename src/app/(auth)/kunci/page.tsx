import { redirect } from "next/navigation";
import { DemoBanner } from "@/features/demo/components/DemoBanner";
import { DEMO_PIN } from "@/features/demo/seed";
import { UnlockForm } from "@/features/pin/components/UnlockForm";
import { safeNextPath } from "@/lib/safe-path";
import { requireUser } from "@/lib/session";

export const metadata = { title: "terkunci · feelette" };

export default async function LockPage({ searchParams }: PageProps<"/kunci">) {
  const { supabase, user } = await requireUser();
  // belum punya PIN (mis. setelah lupa PIN): buat dulu; null = gagal cek, tetap tampilkan kunci
  const { data: hasPin } = await supabase.rpc("has_pin");
  if (hasPin === false) redirect("/pin/buat");

  const { next } = await searchParams;
  // DEMO-3: tamu melihat PIN demo dan tidak punya "lupa PIN" (tidak ada akun Google untuk masuk ulang)
  return (
    <>
      {user.isGuest && <DemoBanner />}
      <UnlockForm next={safeNextPath(next)} demoPin={user.isGuest ? DEMO_PIN : undefined} />
    </>
  );
}
