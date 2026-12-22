import Link from "next/link";
import { buttonClasses } from "@/components/ui/Button";
import { StatusCard } from "@/components/ui/StatusCard";
import { Motif } from "@/features/mood/components/Motif";

export const metadata = { title: "tidak ditemukan · feelette" };

export default function NotFound() {
  return (
    <StatusCard
      icon={<Motif mood="sedih" size={56} />}
      title="halaman tidak ditemukan"
      action={
        <Link href="/" className={buttonClasses({ size: "md", fullWidth: true })}>
          kembali
        </Link>
      }
    >
      mungkin alamatnya keliru, atau entrinya sudah dihapus.
    </StatusCard>
  );
}
