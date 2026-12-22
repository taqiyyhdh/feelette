import "server-only";
import { requireUnlockedUser } from "@/lib/session";

// pengaturan yang memengaruhi tampilan; profil dibuat trigger saat akun dibuat,
// nilai bawaan dipakai bila barisnya belum terbaca
export async function getProfile() {
  const { supabase } = await requireUnlockedUser();
  const { data } = await supabase
    .from("profiles")
    .select("prompt_enabled, mood_theme")
    .maybeSingle();
  return { promptEnabled: data?.prompt_enabled ?? true, moodTheme: data?.mood_theme ?? true };
}
