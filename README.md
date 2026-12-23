# feelette ✦

**palet perasaanmu.** Diary pribadi yang tampilannya ikut berubah sesuai mood.

[![CI](https://github.com/taqiyyhdh/feelette/actions/workflows/ci.yml/badge.svg)](https://github.com/taqiyyhdh/feelette/actions/workflows/ci.yml)
· live: [feelette.vercel.app](https://feelette.vercel.app)
· **[coba demo](https://feelette.vercel.app/masuk)** tanpa akun

<p align="center">
  <img src="docs/media/writing-flow.gif" width="300" alt="alur menulis: pilih mood, pilih tag, tulis entri, lalu baca entri dengan tema mood bersyukur" />
</p>

## Tentang

feelette (_feel_ + _palette_, dibaca "fii-LET") adalah aplikasi diary harian berbasis web: mobile-first dan bisa dipasang sebagai PWA. Setiap entri punya satu dari 9 mood. Warna, motif, dan kalimat penyemangat di layar baca ikut mood itu, jadi hari yang berat terasa ditemani, tidak dipaksa ceria.

Aplikasi ini dipakai satu orang (pemiliknya) dan sekaligus menjadi proyek portofolio fullstack. Karena itu, yang dijaga bukan hanya fitur, tapi juga privasi, kerapian kode, test, dan dokumentasi.

> **Coba tanpa akun:** buka [feelette.vercel.app/masuk](https://feelette.vercel.app/masuk) lalu ketuk **coba demo**. Kamu masuk sebagai tamu dengan ±20 entri contoh fiktif dan PIN demo `2468` (tertulis di layar kunci). Semua fitur bisa dicoba kecuali ekspor, dan akun tamu beserta datanya dihapus otomatis setelah 3 hari. Akun Google hanya untuk email yang terdaftar di daftar izin.

## Tangkapan layar

|            | beranda                                                                        | baca entri                                                                                     | kalender mood                                                                            | rekap bulanan                                                                         |
| ---------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| **terang** | <img src="docs/media/light-home.png" width="180" alt="beranda, tema terang" /> | <img src="docs/media/light-entry.png" width="180" alt="baca entri mood senang, tema terang" /> | <img src="docs/media/light-calendar.png" width="180" alt="kalender mood, tema terang" /> | <img src="docs/media/light-recap.png" width="180" alt="rekap bulanan, tema terang" /> |
| **malam**  | <img src="docs/media/dark-home.png" width="180" alt="beranda, tema malam" />   | <img src="docs/media/dark-entry.png" width="180" alt="baca entri mood senang, tema malam" />   | <img src="docs/media/dark-calendar.png" width="180" alt="kalender mood, tema malam" />   | <img src="docs/media/dark-recap.png" width="180" alt="rekap bulanan, tema malam" />   |

Semua isi entri di atas adalah data fiktif.

## Fitur

- **9 mood dalam 3 kelompok.** Positif (bahagia, senang, bersyukur), netral (biasa, lelah), dan berat (cemas, kesal, sedih, berat). Setiap mood punya warna dan motif sendiri: bintang kilau, bunga daisy, awan, cangkir teh, spiral, zigzag, bulan sabit, bulan + rintik.
- **Menulis tanpa repot.** Memilih mood langsung membuat entri baru. Ada prompt refleksi harian, editor rich text (tebal, miring, daftar, dan gaya tulisan tangan "Aa"), simpan otomatis 1,5 detik setelah berhenti mengetik, draf disimpan di perangkat saat offline, dan penghitung kata.
- **Melihat kembali.** Kalender mood bulanan, rekap bulanan (jumlah entri, hari beruntun, mood terbanyak, tag teratas), "hari ini, setahun lalu", serta arsip dengan pencarian kata dan filter mood/tag.
- **Privasi.** Masuk hanya dengan Google untuk email yang diizinkan, kunci PIN 4 digit, kunci otomatis setelah 1/5/15 menit tidak aktif, dan jeda bertingkat setelah salah PIN 5 kali.
- **Tampilan.** Tema terang, tema malam, atau ikuti sistem. Tema bisa ikut mood atau tidak, dan ukuran huruf bisa dipilih. Di tema malam, warna mood tampil lewat garis tepi, motif, dan aksen.
- **Lainnya.** Ekspor semua entri ke JSON, bisa dipasang ke layar utama (PWA), dan semua "hari" dihitung dalam WIB.

## Stack

| Lapisan     | Pilihan                                                                                          |
| ----------- | ------------------------------------------------------------------------------------------------ |
| Framework   | Next.js (App Router, Server Components, Server Actions) + TypeScript strict                      |
| Styling     | Tailwind CSS v4 + CSS variables untuk token tema (terang/malam × 9 mood)                         |
| Editor      | TipTap (StarterKit + mark `handwriting`), disimpan sebagai JSON                                  |
| Backend     | Supabase: Postgres, Row Level Security, Auth Google, lewat `@supabase/ssr`                       |
| Validasi    | Zod                                                                                              |
| Tanggal     | date-fns + `@date-fns/tz` (Asia/Jakarta)                                                         |
| Test        | Vitest (unit), pgTAP (database), Playwright + axe-core (E2E dan aksesibilitas, viewport 390×844) |
| CI & deploy | GitHub Actions (lint, typecheck, unit test) · Vercel (region `sin1`)                             |

### Keputusan teknis yang menarik

- **RLS di setiap tabel.** Setiap tabel punya policy `user_id = auth.uid()` dan grant eksplisit, ditulis di migrasi yang sama dengan pembuatan tabelnya. `user_id` tidak pernah dikirim dari klien; nilainya diisi database. Akses lintas pengguna diuji dengan pgTAP.
- **PIN hanya lewat fungsi SQL.** `set_pin`, `verify_pin`, dan `change_pin` berjalan sebagai `security definer`, menyimpan hash bcrypt, dan menghitung jeda salah PIN di database. Aplikasi tidak pernah membaca tabel PIN.
- **Cookie buka kunci bertanda tangan HMAC** (Web Crypto), diperiksa di `src/proxy.ts` untuk setiap route privat. Masa berlakunya diperpanjang selama pengguna aktif.
- **Server-first.** Data dibaca di Server Components dan diubah lewat Server Actions. Setiap action diawali pengecekan sesi + PIN, lalu validasi Zod.
- **Tanpa `dangerouslySetInnerHTML`.** Isi entri dirender dari JSON TipTap, dan teks polosnya disimpan terpisah untuk pencarian full-text.
- **Env divalidasi saat build.** `src/lib/env.ts` menghentikan dev, build, dan typecheck bila variabel wajib kurang, dan pesan galatnya tidak pernah memuat nilai rahasia.

## Cara menjalankan di lokal

Panduan ini memakai proyek **Supabase cloud** (paket gratis cukup), jadi Docker tidak diperlukan.

### 1. Prasyarat

- Node.js versi di [`.nvmrc`](.nvmrc) (24) dan **npm**. Repo ini hanya memakai npm.
- Akun [Supabase](https://supabase.com) dan akses ke [Google Cloud Console](https://console.cloud.google.com) untuk membuat OAuth client.
- Semua perintah berjalan di Windows, macOS, dan Linux.

### 2. Kode dan dependensi

```bash
git clone https://github.com/taqiyyhdh/feelette.git
cd feelette
npm install
```

### 3. Proyek Supabase

1. Buat proyek baru di dashboard Supabase. Region Singapore paling dekat dengan WIB.
2. Hubungkan CLI ke proyek itu, lalu terapkan migrasi. Supabase CLI sudah ikut terpasang sebagai devDependency, jadi dipanggil lewat `npx`:

   ```bash
   npx supabase login                         # login CLI ke akun Supabase (membuka browser)
   npx supabase link --project-ref <ref>      # <ref> = ID proyek, bagian awal URL <ref>.supabase.co
   npx supabase db push --remote              # membuat tabel, RLS, fungsi PIN, dan view dari supabase/migrations
   ```

   Jika `link` meminta _database password_, masukkan password yang dibuat saat membuat proyek. Flag `--remote` wajib dipakai: tanpa flag itu, Supabase CLI v3 mengarah ke Supabase lokal (Docker).

### 4. Login Google

1. **Google Cloud Console** → APIs & Services → Credentials → _Create OAuth client ID_ (Web application). Isi _Authorized redirect URI_ dengan `https://<ref>.supabase.co/auth/v1/callback`. Scope `email` dan `profile` sudah cukup.
2. **Supabase** → Authentication → Sign In / Providers → **Google**: aktifkan, lalu isi Client ID dan Client Secret dari langkah sebelumnya.
3. **Supabase** → Authentication → URL Configuration: isi _Site URL_ dengan `http://localhost:3000`, lalu tambahkan `http://localhost:3000/auth/callback` ke _Redirect URLs_.

### 5. Env

Salin `.env.example` menjadi `.env.local`, lalu isi:

| Variabel                               | Isi                                                                                                        |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | `https://<ref>.supabase.co` (Project Settings → Data API)                                                  |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | kunci `sb_publishable_...` (Project Settings → API Keys). Jangan isi dengan kunci secret                   |
| `NEXT_PUBLIC_SITE_URL`                 | `http://localhost:3000`                                                                                    |
| `ALLOWED_EMAILS`                       | email Google yang boleh masuk, dipisah koma                                                                |
| `PIN_COOKIE_SECRET`                    | minimal 32 karakter acak: `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"` |

Variabel lain di `.env.example` boleh dikosongkan. `E2E_PASSWORD` hanya dibutuhkan untuk test E2E (lihat di bawah).

### 6. Jalankan

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) → **masuk dengan Google** memakai email dari `ALLOWED_EMAILS` → buat PIN 4 digit → pilih mood dan mulai menulis.

Setelah akunmu terdaftar, kamu bisa mematikan _Allow new users to sign up_ di Supabase (Authentication → Sign In / Providers) supaya tidak ada akun baru yang dibuat.

## Perintah

| Perintah            | Fungsi                                                                                      |
| ------------------- | ------------------------------------------------------------------------------------------- |
| `npm run dev`       | server pengembangan di `http://localhost:3000`                                              |
| `npm run build`     | build produksi (`npm run start` untuk menjalankannya)                                       |
| `npm run lint`      | ESLint                                                                                      |
| `npm run typecheck` | `next typegen` + `tsc --noEmit` (butuh `.env.local`)                                        |
| `npm run test`      | unit test Vitest                                                                            |
| `npm run test:e2e`  | test E2E Playwright di viewport 390×844 (menyalakan `npm run dev` sendiri bila belum jalan) |
| `npm run test:db`   | test pgTAP ke proyek yang di-link; semua data uji dibatalkan di akhir                       |
| `npm run db:types`  | generate ulang `src/lib/supabase/types.ts` dari proyek yang di-link                         |
| `npm run format`    | Prettier                                                                                    |

### Menyiapkan test E2E

Test E2E masuk lewat email dan password akun fiktif, bukan Google. Karena itu, **pakai proyek Supabase khusus pengembangan**, jangan proyek produksi.

1. Jalankan `npx playwright install chromium` sekali untuk mengunduh browser test.
2. Di Supabase → Authentication → Sign In / Providers, pastikan provider **Email** aktif.
3. Authentication → Users → _Add user_: email `e2e@feelette.test`, isi password, lalu centang _Auto Confirm User_.
4. Di `.env.local`, isi `E2E_PASSWORD` dengan password itu, lalu tambahkan `e2e@feelette.test` ke `ALLOWED_EMAILS`.
5. Untuk test mode demo, nyalakan juga _Allow anonymous sign-ins_ dan _Allow new users to sign up_ di Authentication → Sign In / Providers. Akun Google di luar `ALLOWED_EMAILS` tetap ditolak aplikasi.
6. Jalankan `npm run test:e2e`. Test akan menghapus dan mengisi ulang data akun e2e ini, dan membuat akun tamu demo (dihapus otomatis setelah 3 hari). Playwright menyalakan server dengan `DEMO_ENABLED=true`; bila `npm run dev` sudah jalan sendiri, server itu yang dipakai, jadi isi juga `DEMO_ENABLED=true` di `.env.local`.

## Struktur

```
src/
├─ app/                 # route dan layout saja; halaman privat di app/(app)/
├─ features/<domain>/   # queries.ts (baca), actions.ts (Server Actions), components/
├─ components/ui/       # komponen generik (Stitch, Sheet, Dialog, ...), tanpa impor dari features/
├─ lib/                 # klien Supabase, env, tanggal WIB, cookie buka kunci
├─ styles/tokens.css    # token warna terang/malam dan 9 mood
└─ proxy.ts             # cek sesi + PIN untuk setiap route privat
supabase/
├─ migrations/          # SQL: tabel, RLS, grant, fungsi PIN, view rekap
└─ tests/               # pgTAP
tests/
├─ unit/                # Vitest
└─ e2e/                 # Playwright + axe-core
```

## Deploy

Produksi berjalan di Vercel (branch `main`) dengan proyek Supabase terpisah dari pengembangan. Ringkasnya:

1. Terapkan migrasi ke proyek produksi dengan `npx supabase db push --remote=<ref-produksi>`.
2. Isi env di Vercel untuk Production dan Preview.
3. Daftarkan URL produksi di Supabase dan Google.

Langkah lengkapnya, termasuk jebakan yang pernah ditemui, ada di [ARCHITECTURE §7](docs/ARCHITECTURE.md#7-lingkungan--deployment).

## Dokumentasi

| Dokumen                                   | Isi                                                          |
| ----------------------------------------- | ------------------------------------------------------------ |
| [PRD](docs/PRD.md)                        | tujuan, fitur, dan ID kebutuhan (AUTH-1, ENT-6, ...)         |
| [SYSTEM_DESIGN](docs/SYSTEM_DESIGN.md)    | skema SQL, RLS, fungsi PIN, Server Actions, alur, token tema |
| [ARCHITECTURE](docs/ARCHITECTURE.md)      | stack, struktur folder, aturan lapisan, env, deployment      |
| [ROADMAP](docs/ROADMAP.md)                | fase dan langkah pengerjaan, satu langkah satu commit        |
| [Referensi desain](docs/design/README.md) | mockup setiap layar (PNG + HTML), tema terang dan malam      |
| [AGENTS](AGENTS.md)                       | aturan kerja untuk AI coding agent di repo ini               |
