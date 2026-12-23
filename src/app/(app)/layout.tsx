import { DemoBanner } from "@/features/demo/components/DemoBanner";
import { AutoLock } from "@/features/pin/components/AutoLock";
import { getProfile } from "@/features/settings/queries";
import { cx } from "@/lib/cx";
import { getUnlockTtl, requireUser } from "@/lib/session";

// kerangka semua halaman privat; sesi dan kunci PIN dijaga src/proxy.ts,
// kunci otomatis saat tidak aktif dijaga AutoLock (AUTH-4).
// data-font-size: ukuran huruf isi entri dari pengaturan (SET-1, variabel di tokens.css)
export default async function AppLayout({ children }: LayoutProps<"/">) {
  const [ttlSeconds, profile, { user }] = await Promise.all([
    getUnlockTtl(),
    getProfile(),
    requireUser(),
  ]);

  return (
    <div
      data-font-size={profile.fontSize}
      // layar setinggi layar (tab, editor) mengurangi tinggi spanduk demo lewat variabel ini
      className={cx(
        "mx-auto min-h-dvh w-full max-w-[480px]",
        user.isGuest && "[--demo-banner-h:2rem]",
      )}
    >
      {user.isGuest && <DemoBanner />}
      <AutoLock ttlSeconds={ttlSeconds} />
      {children}
    </div>
  );
}
