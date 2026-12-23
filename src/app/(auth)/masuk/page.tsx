import { Stitch } from "@/components/ui/Stitch";
import { GoogleSignInButton } from "@/features/auth/components/GoogleSignInButton";
import { DemoSignInButton } from "@/features/demo/components/DemoSignInButton";
import { MotifGlyph, type MotifPaint } from "@/features/mood/components/Motif";
import { getServerEnv } from "@/lib/env";

export const metadata = { title: "masuk · feelette" };

const LOGO_PAINT: MotifPaint = { fill: "fill-card", dot: "fill-card", solid: "fill-logo-line" };
const MOON_PAINT: MotifPaint = { ...LOGO_PAINT, fill: "fill-logo-moon" };

export default async function SignInPage({ searchParams }: PageProps<"/masuk">) {
  // hanya kode galat yang dikenal; isi query tidak pernah ditampilkan
  const { galat, lupa } = await searchParams;
  const deniedAccess = galat === "akses";
  // datang dari "lupa PIN?" (AUTH-6)
  const forgotPin = lupa === "1";

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col px-7">
      <Stitch className="-mx-3 mt-11" />

      <div className="mt-[70px] flex flex-col items-center gap-1.5 text-center">
        <div className="flex items-end gap-1.5">
          <MotifGlyph name="sparkle" size={30} paint={LOGO_PAINT} className="stroke-logo-line" />
          <MotifGlyph name="cloud" size={36} paint={LOGO_PAINT} className="stroke-logo-line" />
          <MotifGlyph name="crescent" size={28} paint={MOON_PAINT} className="stroke-logo-line" />
        </div>
        <h1 className="font-hand text-[64px] leading-none">feelette</h1>
        <p className="font-serif text-base leading-[normal] font-medium text-body">
          diary kecil yang ikut merasakan harimu
        </p>
      </div>

      <div className="mt-14 flex flex-col gap-3.5">
        {forgotPin && (
          <p role="status" className="text-center text-sm font-semibold text-body">
            masuk lagi dengan Google, lalu buat PIN baru.
          </p>
        )}
        <GoogleSignInButton />
        {/* DEMO-1: tombol sekunder di bawah tombol Google (docs/design/README.md) */}
        {getServerEnv().DEMO_ENABLED && <DemoSignInButton />}
        {deniedAccess && (
          <p role="alert" className="text-center text-sm text-danger">
            akun ini tidak punya akses ke feelette.
          </p>
        )}
        <p className="text-center text-xs leading-normal text-sub">
          hanya akun yang sudah diizinkan yang bisa masuk.
          <br />
          isi diary tetap dikunci dengan PIN.
        </p>
      </div>

      <p className="mt-auto mb-10 text-center font-hand text-[17px] leading-[normal] text-sub">
        palet perasaanmu ✦
      </p>
    </main>
  );
}
