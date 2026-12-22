// kerangka semua halaman privat; sesi dijaga src/proxy.ts, kunci PIN menyusul di fase 2
export default function AppLayout({ children }: LayoutProps<"/">) {
  return <div className="mx-auto min-h-dvh w-full max-w-[480px]">{children}</div>;
}
