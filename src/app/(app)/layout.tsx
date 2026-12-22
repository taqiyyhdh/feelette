// kerangka semua halaman privat; proteksi sesi + PIN lewat src/proxy.ts menyusul di fase 1–2
export default function AppLayout({ children }: LayoutProps<"/">) {
  return <div className="mx-auto min-h-dvh w-full max-w-[480px]">{children}</div>;
}
