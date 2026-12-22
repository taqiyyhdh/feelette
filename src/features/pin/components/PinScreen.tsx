import type { ReactNode } from "react";

type PinScreenProps = {
  // di atas judul: penanda langkah atau ikon bulan
  top: ReactNode;
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
  // tombol kembali di pojok kiri atas (ganti PIN)
  back?: ReactNode;
};

// kerangka bersama layar buat PIN, kunci, dan ganti PIN (mockup pin-buat, kunci, ganti-pin)
export function PinScreen({ top, title, subtitle, children, footer, back }: PinScreenProps) {
  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-[480px] flex-col items-center px-7 pt-[104px] pb-10">
      {back && <div className="absolute top-[50px] left-4">{back}</div>}
      {top}
      <h1 className="mt-3.5 mb-1.5 text-center font-hand text-[38px] leading-[normal]">{title}</h1>
      <p className="text-center text-sm text-sub">{subtitle}</p>
      {children}
      {footer && <div className="mt-auto pt-8">{footer}</div>}
    </main>
  );
}
