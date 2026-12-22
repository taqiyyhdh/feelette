import type { ReactNode } from "react";

type StatusCardProps = {
  // ilustrasi di atas judul, mis. motif bulan sabit
  icon: ReactNode;
  title: string;
  children: ReactNode;
  action: ReactNode;
};

// kartu satu layar untuk error, 404, dan tampilan kosong (docs/design/README.md)
export function StatusCard({ icon, title, children, action }: StatusCardProps) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] items-center px-5 py-10">
      <section className="flex w-full flex-col items-center gap-3 rounded-[22px] border-[1.5px] border-line bg-card px-6 pt-8 pb-6 text-center">
        {icon}
        <h1 className="font-hand text-[34px] leading-tight">{title}</h1>
        <p className="text-sm leading-relaxed text-body">{children}</p>
        <div className="mt-2 w-full">{action}</div>
      </section>
    </main>
  );
}
