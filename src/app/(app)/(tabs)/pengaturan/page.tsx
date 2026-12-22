import { SignOutButton } from "@/features/auth/components/SignOutButton";

// sementara: diganti halaman pengaturan di langkah 5.1; kartu akun sudah mengikuti mockup
export const metadata = { title: "pengaturan · feelette" };

export default function SettingsPage() {
  return (
    <div className="flex flex-col gap-2">
      <h1 className="font-hand text-[44px] leading-[1.1]">pengaturan</h1>
      <p className="text-sm text-sub">tampilan dan PIN akan diatur di sini.</p>

      <section aria-labelledby="pengaturan-akun" className="mt-4 flex flex-col gap-1.5">
        <h2 id="pengaturan-akun" className="pl-1 font-hand text-[19px] text-sub">
          akun
        </h2>
        <div className="rounded-[18px] border-[1.5px] border-line bg-card">
          <SignOutButton />
        </div>
      </section>
    </div>
  );
}
