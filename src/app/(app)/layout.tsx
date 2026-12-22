import { AutoLock } from "@/features/pin/components/AutoLock";
import { getProfile } from "@/features/settings/queries";
import { getUnlockTtl } from "@/lib/session";

// kerangka semua halaman privat; sesi dan kunci PIN dijaga src/proxy.ts,
// kunci otomatis saat tidak aktif dijaga AutoLock (AUTH-4).
// data-font-size: ukuran huruf isi entri dari pengaturan (SET-1, variabel di tokens.css)
export default async function AppLayout({ children }: LayoutProps<"/">) {
  const [ttlSeconds, profile] = await Promise.all([getUnlockTtl(), getProfile()]);

  return (
    <div data-font-size={profile.fontSize} className="mx-auto min-h-dvh w-full max-w-[480px]">
      <AutoLock ttlSeconds={ttlSeconds} />
      {children}
    </div>
  );
}
