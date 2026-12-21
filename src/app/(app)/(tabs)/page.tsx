// sementara: diganti beranda "tulis hari ini" di langkah 3.2
export const metadata = { title: "hari ini · feelette" };

export default function TodayPage() {
  return (
    <div className="flex flex-col gap-2">
      <h1 className="font-hand text-[44px] leading-[1.1]">hari ini</h1>
      <p className="text-sm text-sub">tempat menulis cerita hari ini. sebentar lagi siap.</p>
    </div>
  );
}
