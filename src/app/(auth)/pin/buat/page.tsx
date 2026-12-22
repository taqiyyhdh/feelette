import { redirect } from "next/navigation";
import { CreatePinForm } from "@/features/pin/components/CreatePinForm";
import { requireUser } from "@/lib/session";

export const metadata = { title: "buat PIN · feelette" };

export default async function CreatePinPage() {
  const { supabase } = await requireUser();
  // PIN yang sudah ada hanya bisa diganti lewat ganti PIN atau lupa PIN
  const { data: hasPin } = await supabase.rpc("has_pin");
  if (hasPin) redirect("/");

  return <CreatePinForm />;
}
