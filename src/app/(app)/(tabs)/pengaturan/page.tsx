import Link from "next/link";
import { SignOutButton } from "@/features/auth/components/SignOutButton";

// sementara: diganti halaman pengaturan di langkah 5.1; kartu keamanan dan akun sudah
// mengikuti mockup
export const metadata = { title: "pengaturan · feelette" };

export default async function SettingsPage({ searchParams }: PageProps<"/pengaturan">) {
  // hanya kode yang dikenal; isi query tidak pernah ditampilkan
  const { pin } = await searchParams;

  return (
    <div className="flex flex-col gap-2">
      <h1 className="font-hand text-[44px] leading-[1.1]">pengaturan</h1>
      <p className="text-sm text-sub">tampilan dan kunci otomatis akan diatur di sini.</p>
      {pin === "diganti" && (
        <p role="status" className="text-sm font-semibold text-accent">
          PIN sudah diganti.
        </p>
      )}

      <section aria-labelledby="pengaturan-keamanan" className="mt-4 flex flex-col gap-1.5">
        <h2 id="pengaturan-keamanan" className="pl-1 font-hand text-[19px] text-sub">
          keamanan
        </h2>
        <div className="rounded-[18px] border-[1.5px] border-line bg-card">
          <Link
            href="/pengaturan/ganti-pin"
            className="flex min-h-14 items-center gap-3 rounded-[16px] px-3.5 py-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-line"
          >
            <span className="grow text-sm font-semibold">ganti PIN</span>
            <span aria-hidden="true" className="font-hand text-[17px] text-accent">
              ›
            </span>
          </Link>
        </div>
      </section>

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
