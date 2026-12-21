"use client";

import { Button } from "@/components/ui/Button";
import { StatusCard } from "@/components/ui/StatusCard";
import { Motif } from "@/features/mood/components/Motif";

// error tidak ditampilkan atau dicatat: pesannya bisa berisi isi entri (AGENTS aturan 4)
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <StatusCard
      icon={<Motif mood="sedih" size={56} />}
      title="ada yang tersendat"
      action={
        <Button size="md" fullWidth onClick={() => retry()}>
          coba lagi
        </Button>
      }
    >
      halaman ini gagal dimuat. coba lagi sebentar, ya.
    </StatusCard>
  );
}
