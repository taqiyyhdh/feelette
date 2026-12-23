import type { ReactNode } from "react";

// baris di kartu pengaturan (mockup: min 56 px, garis putus antar baris dari kartu)
export const SETTING_ROW =
  "flex min-h-14 w-full items-center gap-3 px-3.5 py-2 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-line";

type SettingsSectionProps = { id: string; title: string; children: ReactNode };

// satu kelompok pengaturan: judul tulisan tangan + kartu berisi baris
export function SettingsSection({ id, title, children }: SettingsSectionProps) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-1.5">
      <h2 id={id} className="pl-1 font-hand text-[19px] text-sub">
        {title}
      </h2>
      {/* overflow-hidden: garis fokus baris pertama/terakhir mengikuti sudut kartu */}
      <div className="divide-y-[1.5px] divide-dashed divide-divider overflow-hidden rounded-[18px] border-[1.5px] border-line bg-card">
        {children}
      </div>
    </section>
  );
}

export function SettingText({ label, description }: { label: string; description?: string }) {
  return (
    <span className="flex grow flex-col gap-px">
      <span className="text-sm font-semibold">{label}</span>
      {description && <span className="text-xs text-sub">{description}</span>}
    </span>
  );
}

// nilai di kanan baris, mis. "sedang ›"
export function SettingValue({ children }: { children: ReactNode }) {
  return (
    <span className="shrink-0 font-hand text-[17px] text-accent">
      {children}
      <span aria-hidden="true"> ›</span>
    </span>
  );
}

export function SettingError({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <p role="alert" className="px-3.5 pb-2 text-xs font-semibold text-danger">
      belum tersimpan. coba lagi, ya.
    </p>
  );
}
