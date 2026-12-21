import Link from "next/link";
import { notFound } from "next/navigation";

// halaman uji khusus pengembangan; tidak tersedia di produksi
export const metadata = { title: "feelette · uji ui" };

// sementara: daftar resmi dipindah ke features/mood/constants.ts di langkah 0.4
const MOODS = [
  { name: "bahagia", group: "positif" },
  { name: "senang", group: "positif" },
  { name: "bersyukur", group: "positif" },
  { name: "biasa", group: "netral" },
  { name: "lelah", group: "netral" },
  { name: "cemas", group: "berat" },
  { name: "kesal", group: "berat" },
  { name: "sedih", group: "berat" },
  { name: "berat", group: "berat" },
] as const;

const THEMES = [
  { key: "terang", label: "tema terang", value: "light" },
  { key: "malam", label: "tema malam", value: "dark" },
] as const;

export default async function DevUiPage({ searchParams }: PageProps<"/dev/ui">) {
  if (process.env.NODE_ENV === "production") notFound();

  const { tema } = await searchParams;
  const active = THEMES.find((t) => t.key === tema) ?? THEMES[0];

  return (
    // data-theme di pembungkus supaya tema bisa diganti lewat URL tanpa JS
    <div data-theme={active.value} className="min-h-dvh bg-paper text-ink">
      <main className="mx-auto flex max-w-[480px] flex-col gap-5 px-5 pt-10 pb-12">
        <header className="flex flex-col gap-3 border-b-2 border-dashed border-line pb-3">
          <h1 className="font-hand text-[40px] leading-none">sistem tema feelette</h1>
          <nav aria-label="pilih tema" className="flex gap-2">
            {THEMES.map((t) => (
              <Link
                key={t.key}
                href={`/dev/ui?tema=${t.key}`}
                aria-current={t.key === active.key ? "page" : undefined}
                className="flex min-h-11 items-center rounded-full border-[1.5px] border-line px-4 font-hand text-lg aria-[current=page]:bg-btn aria-[current=page]:text-btn-text"
              >
                {t.label}
              </Link>
            ))}
          </nav>
        </header>

        <section aria-labelledby="judul-mood" className="flex flex-col gap-3">
          <h2 id="judul-mood" className="text-sm font-semibold text-sub">
            9 mood
          </h2>
          <ul className="grid grid-cols-3 gap-2.5">
            {MOODS.map((mood) => (
              <li
                key={mood.name}
                data-mood={mood.name}
                data-testid={`mood-${mood.name}`}
                className="flex flex-col gap-3 rounded-[20px] border-[1.5px] border-mood-line bg-mood-surface p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-mood-accent">{mood.group}</span>
                  <span
                    aria-hidden="true"
                    className="size-[30px] rounded-full border-[1.5px] border-line bg-mood-dot"
                  />
                </div>
                <span className="font-hand text-xl leading-none">{mood.name}</span>
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-label="tipografi"
          className="flex flex-col gap-1.5 rounded-[20px] border-[1.5px] border-line bg-card px-4 py-4"
        >
          <span className="font-hand text-[26px] leading-none">Gochi Hand · judul dan label</span>
          <span className="font-serif text-[17px] text-body">Fraunces · isi tulisan diary</span>
          <span className="text-sm text-sub">Plus Jakarta Sans · teks antarmuka kecil</span>
        </section>

        <section
          aria-label="warna dasar"
          className="flex flex-wrap gap-2 rounded-[20px] border-[1.5px] border-dashed border-dash bg-card p-4"
        >
          <span className="rounded-full bg-btn px-4 py-2 font-hand text-lg text-btn-text">
            simpan entri
          </span>
          <span className="rounded-full border-[1.5px] border-accent px-4 py-2 font-hand text-lg text-accent">
            aksen
          </span>
          <span className="rounded-full border-[1.5px] border-danger px-4 py-2 font-hand text-lg text-danger">
            hapus
          </span>
        </section>
      </main>
    </div>
  );
}
