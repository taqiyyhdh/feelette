// sementara: diganti halaman pengaturan di langkah 5.1
export const metadata = { title: "pengaturan · feelette" };

export default function SettingsPage() {
  return (
    <div className="flex flex-col gap-2">
      <h1 className="font-hand text-[44px] leading-[1.1]">pengaturan</h1>
      <p className="text-sm text-sub">tampilan, PIN, dan akun akan diatur di sini.</p>
    </div>
  );
}
