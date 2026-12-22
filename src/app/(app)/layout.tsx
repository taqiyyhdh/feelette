// kerangka semua halaman privat; sesi dan kunci PIN dijaga src/proxy.ts
export default function AppLayout({ children }: LayoutProps<"/">) {
  return <div className="mx-auto min-h-dvh w-full max-w-[480px]">{children}</div>;
}
