import { AutoLock } from "@/features/pin/components/AutoLock";
import { getUnlockTtl } from "@/lib/session";

// kerangka semua halaman privat; sesi dan kunci PIN dijaga src/proxy.ts,
// kunci otomatis saat tidak aktif dijaga AutoLock (AUTH-4)
export default async function AppLayout({ children }: LayoutProps<"/">) {
  const ttlSeconds = await getUnlockTtl();

  return (
    <div className="mx-auto min-h-dvh w-full max-w-[480px]">
      <AutoLock ttlSeconds={ttlSeconds} />
      {children}
    </div>
  );
}
