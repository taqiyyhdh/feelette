import Link from "next/link";
import { Toggle } from "@/components/ui/Toggle";
import { SignOutButton } from "@/features/auth/components/SignOutButton";
import { ReminderSetting } from "@/features/settings/components/ReminderSetting";
import { SettingChoice } from "@/features/settings/components/SettingChoice";
import {
  SETTING_ROW,
  SettingsSection,
  SettingText,
  SettingValue,
} from "@/features/settings/components/SettingsSection";
import { SettingToggle } from "@/features/settings/components/SettingToggle";
import { getProfile } from "@/features/settings/queries";
import { AUTO_LOCK_OPTIONS, FONT_SIZE_OPTIONS, THEME_OPTIONS } from "@/features/settings/schema";
import { requireUnlockedUser } from "@/lib/session";

export const metadata = { title: "pengaturan · feelette" };

// SET-1, SET-2, SET-3, SET-5. Beda dari mockup (docs/design/README.md): "tema malam" menjadi
// pilihan terang/malam/ikuti sistem, dan baris "kunci dengan PIN" tidak ada karena PIN wajib
export default async function SettingsPage({ searchParams }: PageProps<"/pengaturan">) {
  // hanya kode yang dikenal; isi query tidak pernah ditampilkan
  const { pin } = await searchParams;
  const [{ user }, profile] = await Promise.all([requireUnlockedUser(), getProfile()]);

  return (
    <div className="flex flex-col gap-3.5">
      <h1 className="font-hand text-[44px] leading-[1.1]">pengaturan</h1>
      {pin === "diganti" && (
        <p role="status" className="text-sm font-semibold text-accent">
          PIN sudah diganti.
        </p>
      )}

      <SettingsSection id="pengaturan-tampilan" title="tampilan">
        <SettingToggle
          name="moodTheme"
          label="tema ikut mood"
          description="9 tema berganti sesuai mood entri"
          initial={profile.moodTheme}
        />
        <SettingChoice
          name="themeMode"
          label="tema"
          description="terang, malam, atau ikuti perangkat"
          options={THEME_OPTIONS}
          initial={profile.themeMode}
        />
        <SettingChoice
          name="fontSize"
          label="ukuran huruf"
          description="untuk layar baca dan tulis"
          options={FONT_SIZE_OPTIONS}
          initial={profile.fontSize}
        />
      </SettingsSection>

      <SettingsSection id="pengaturan-keamanan" title="keamanan">
        <Link href="/pengaturan/ganti-pin" className={SETTING_ROW}>
          <SettingText label="ganti PIN" />
          <SettingValue>{null}</SettingValue>
        </Link>
        <SettingChoice
          name="autoLockMinutes"
          label="kunci otomatis"
          description="saat aplikasi ditinggalkan"
          options={AUTO_LOCK_OPTIONS}
          initial={profile.autoLockMinutes}
        />
        <div className="flex min-h-14 items-center px-3.5 py-2">
          {/* WebAuthn di luar MVP; tampil nonaktif sesuai catatan desain */}
          <Toggle className="w-full" disabled description="segera hadir">
            sidik jari
          </Toggle>
        </div>
      </SettingsSection>

      <SettingsSection id="pengaturan-menulis" title="menulis">
        <ReminderSetting initial={profile.reminderTime} />
        <SettingToggle
          name="promptEnabled"
          label="prompt harian"
          description="pertanyaan pemantik di layar tulis"
          initial={profile.promptEnabled}
        />
      </SettingsSection>

      <SettingsSection id="pengaturan-akun" title="akun">
        <div className={SETTING_ROW}>
          {user.isGuest ? (
            <SettingText
              label="akun demo"
              description="data contoh, dihapus otomatis setelah 3 hari"
            />
          ) : (
            <SettingText label="akun google" description={user.email} />
          )}
        </div>
        {/* SET-4: <a> biasa (bukan Link) supaya berkas diunduh, bukan dinavigasi.
            Tidak untuk tamu (DEMO-3); /api/export juga menolaknya */}
        {!user.isGuest && (
          <a href="/api/export" download className={SETTING_ROW}>
            <SettingText label="ekspor diary" description="unduh semua entri" />
            <SettingValue>JSON</SettingValue>
          </a>
        )}
        <SignOutButton />
      </SettingsSection>
    </div>
  );
}
