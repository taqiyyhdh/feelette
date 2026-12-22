import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { IconButton } from "@/components/ui/IconButton";
import { Stitch } from "@/components/ui/Stitch";
import { Toggle } from "@/components/ui/Toggle";
import { MOOD_GROUP, MOODS } from "@/features/mood/constants";
import { Motif } from "@/features/mood/components/Motif";
import { OverlayDemo } from "./OverlayDemo";
import { PinDemo } from "./PinDemo";

// halaman uji khusus pengembangan; tidak tersedia di produksi
export const metadata = { title: "feelette · uji ui" };

const THEMES = [
  { key: "terang", label: "tema terang", value: "light" },
  { key: "malam", label: "tema malam", value: "dark" },
] as const;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold text-sub">{title}</h2>
      {children}
    </section>
  );
}

export default async function DevUiPage({ searchParams }: PageProps<"/dev/ui">) {
  if (process.env.NODE_ENV === "production") notFound();

  const { tema } = await searchParams;
  const active = THEMES.find((t) => t.key === tema) ?? THEMES[0];

  return (
    // data-theme di pembungkus supaya tema bisa diganti lewat URL tanpa JS
    <div data-theme={active.value} className="min-h-dvh bg-paper text-ink">
      <main className="mx-auto flex max-w-[480px] flex-col gap-6 px-5 pt-6 pb-12">
        <Stitch />
        <header className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-3">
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
          </div>
          <IconButton label="kunci diary">
            <svg
              aria-hidden="true"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="5" y="11" width="14" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
          </IconButton>
        </header>

        <Section title="9 mood & motif">
          <ul className="grid grid-cols-3 gap-2.5">
            {MOODS.map((mood) => (
              <li
                key={mood}
                data-mood={mood}
                data-testid={`mood-${mood}`}
                className="flex flex-col gap-2.5 rounded-[20px] border-[1.5px] border-mood-line bg-mood-surface p-3"
              >
                <div className="flex items-center justify-between">
                  <Motif mood={mood} size={32} />
                  <span
                    aria-hidden="true"
                    className="size-6 rounded-full border-[1.5px] border-line bg-mood-dot"
                  />
                </div>
                <span className="font-hand text-xl leading-none">{mood}</span>
                <span className="text-[11px] font-semibold text-mood-accent">
                  {MOOD_GROUP[mood]}
                </span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="tombol">
          <Button fullWidth>simpan entri</Button>
          <div className="grid grid-cols-2 gap-2.5">
            <Button variant="secondary" size="md">
              batal
            </Button>
            <Button variant="danger" size="md">
              hapus
            </Button>
          </div>
        </Section>

        <Section title="chip tag">
          <div className="flex flex-wrap gap-2">
            <Chip selected mood="senang">
              #syukur
            </Chip>
            <Chip selected mood="sedih">
              #belajar
            </Chip>
            <Chip>#keluarga</Chip>
            <Chip>#refleksi</Chip>
            <Chip variant="add">+ tag baru</Chip>
          </div>
        </Section>

        <Section title="toggle & garis pembatas">
          <div className="overflow-hidden rounded-[22px] border-[1.5px] border-line bg-card">
            <Toggle
              className="flex w-full px-3.5 py-2"
              description="9 tema berganti sesuai mood entri"
              defaultChecked
            >
              tema ikut mood
            </Toggle>
            <Stitch variant="divider" />
            <Toggle className="flex w-full px-3.5 py-2" description="langit gelap berbintang">
              tema malam
            </Toggle>
            <Stitch variant="divider" />
            <Toggle className="flex w-full px-3.5 py-2" description="segera hadir" disabled>
              sidik jari
            </Toggle>
          </div>
        </Section>

        <Section title="tipografi">
          <div className="flex flex-col gap-1.5 rounded-[20px] border-[1.5px] border-line bg-card p-4">
            <span className="font-hand text-[26px] leading-none">Gochi Hand · judul dan label</span>
            <span className="font-serif text-[17px] text-body">Fraunces · isi tulisan diary</span>
            <span className="text-sm text-sub">Plus Jakarta Sans · teks antarmuka kecil</span>
          </div>
        </Section>

        <Section title="panel & dialog">
          <OverlayDemo />
        </Section>

        <Section title="keypad PIN">
          <PinDemo />
        </Section>

        <Stitch />
      </main>
    </div>
  );
}
