# AGENTS.md — feelette

Panduan untuk AI coding agent (Claude Code, Codex, Cursor, dan sejenisnya) yang bekerja di repo ini. Baca file ini sampai habis sebelum mengubah kode.

## Tentang proyek

**feelette** (*feel* + *palette*, "palet perasaanmu") adalah aplikasi diary pribadi: single-user, mobile-first, PWA. Tampilannya mengikuti 9 mood dan tersedia dalam mode terang dan malam. Proyek ini juga portofolio fullstack, jadi kerapian kode dan konsistensi desain sama pentingnya dengan fitur.

| Dokumen | Isi |
| --- | --- |
| `docs/ROADMAP.md` | **Mulai dari sini.** Fase, langkah, dan pesan commit yang harus dikerjakan |
| `docs/design/README.md` | **Acuan visual.** PNG + HTML setiap layar (terang & malam), dipetakan ke route dan langkah |
| `docs/PRD.md` | Fitur, prioritas, ID kebutuhan (AUTH-1, ENT-6, dst.) |
| `docs/SYSTEM_DESIGN.md` | Skema SQL, RLS, fungsi PIN, Server Actions, alur, token tema |
| `docs/ARCHITECTURE.md` | Stack, struktur folder, aturan lapisan, env, deployment |

Jika permintaan bertentangan dengan dokumen di atas, **tanyakan dulu**. Jangan memilih sendiri secara diam-diam.

## Cara bekerja

1. Buka `docs/ROADMAP.md`, cari langkah pertama yang belum dicentang di fase yang sedang berjalan.
2. Jika langkah itu menyentuh UI, buka `docs/design/README.md`, lalu PNG **dan** HTML layar terkait, dalam versi terang **dan** malam.
3. Kerjakan **hanya** langkah itu. Jangan mengerjakan langkah lain atau fitur di luar cakupan.
4. Jalankan pemeriksaan (lihat **Perintah**), lalu buat **satu commit** dengan pesan dari roadmap.
5. Centang langkah di `ROADMAP.md`.
6. Tulis laporan singkat dengan format di bagian **Format laporan**.

### Berhenti dan tanyakan dulu jika

- butuh tindakan manual di Google Cloud Console, dashboard Supabase, atau Vercel. Jelaskan langkahnya untuk pemilik proyek;
- ingin menambah **library baru**. Sebutkan nama, alasan, ukuran, dan alternatifnya;
- perlu mengubah skema yang sudah di-push, menghapus data, atau melakukan perubahan destruktif lainnya;
- test masih gagal setelah **2 kali** percobaan perbaikan;
- desain di `docs/design/` bertentangan dengan PRD atau SYSTEM_DESIGN;
- langkah ternyata jauh lebih besar dari perkiraan dan perlu dipecah.

### Format laporan (setelah setiap langkah)

```
langkah: <nomor> — <pesan commit>
dibuat/diubah: <daftar file penting>
cara mengecek: <perintah atau langkah klik di browser>
tindakan manual: <yang harus dilakukan pemilik proyek, atau "tidak ada">
berikutnya: <nomor + judul langkah berikutnya>
```

## Lingkungan kerja

- **Node.js LTS** sesuai `.nvmrc`. **Hanya npm.** Jangan membuat `pnpm-lock.yaml` atau `yarn.lock`.
- Laptop pemilik memakai **Windows**. Script di `package.json` harus jalan di Windows dan Linux: hindari `rm -rf`, `export`, `&&` yang bergantung pada bash. Pakai paket lintas platform (`rimraf`, `cross-env`) atau script Node.
- Supabase lokal (`npx supabase start`) butuh **Docker**. Docker belum terpasang di laptop pemilik, jadi dev memakai proyek cloud `feelette-dev` (sudah di-link). Supabase CLI v3 mengarah ke stack lokal secara bawaan: perintah ke cloud wajib memakai `--remote`.
- Setiap kali meminta pemilik menjalankan perintah terminal, **jelaskan fungsi perintah itu dan tujuannya**, termasuk arti flag penting.

## Perintah

```bash
npm install
npm run dev                    # http://localhost:3000
npm run lint
npm run typecheck              # next typegen + tsc --noEmit (butuh .env.local)
npm run test                   # vitest
npm run test:e2e               # playwright (viewport 390x844)

# Supabase CLI v3 lewat npx; dev memakai proyek cloud feelette-dev (Docker belum ada)
npx supabase migration new <nama>  # buat file migrasi SQL baru
npx supabase db push --remote      # terapkan migrasi ke feelette-dev
npm run db:types                   # generate src/lib/supabase/types.ts dari feelette-dev
npm run test:db                    # test pgTAP ke feelette-dev; data uji dibatalkan di akhir
```

Sebelum commit, wajib lulus: `npm run lint && npm run typecheck && npm run test`. Jika menyentuh SQL, jalankan juga `npm run test:db`.

## Stack singkat

Next.js App Router + TypeScript (strict) · Tailwind CSS v4 + CSS variables · Supabase (Postgres + RLS, Auth Google) via `@supabase/ssr` · TipTap · Zod · date-fns + `@date-fns/tz` · Vitest · pgTAP · Playwright · deploy di Vercel.

## Struktur & aturan lapisan

- `src/app/` hanya untuk route dan layout. Query lewat `src/features/<domain>/queries.ts`, mutasi lewat `src/features/<domain>/actions.ts` (`"use server"`).
- `src/components/ui/` berisi komponen generik dan **tidak boleh** mengimpor dari `src/features/`.
- Klien Supabase **hanya** dibuat lewat `src/lib/supabase/{server,client,admin}.ts`.
- `src/lib/supabase/admin.ts` (secret key) hanya boleh diimpor oleh `src/app/api/cron/*` dan `scripts/`, dan wajib memakai `import "server-only"`.
- Halaman privat diletakkan di dalam `src/app/(app)/` supaya otomatis terlindungi sesi + PIN oleh `src/proxy.ts`.
- **Default Server Component.** Tambahkan `"use client"` hanya untuk komponen yang butuh state, event, atau API browser, dan letakkan sedalam mungkin di pohon komponen.

## Konvensi kode

| Hal | Aturan |
| --- | --- |
| Bahasa kode | Nama variabel, fungsi, tipe, dan file dalam **bahasa Inggris** (`createEntry`, `MoodSheet`) |
| Bahasa UI | Teks yang dilihat pengguna dalam **bahasa Indonesia, huruf kecil** |
| Komentar | Bahasa Indonesia, singkat, hanya untuk menjelaskan *kenapa*, bukan *apa* |
| File komponen | `PascalCase.tsx` (`MoodGrid.tsx`) |
| Hook | `useNama.ts` (`useAutoLock.ts`) |
| File lain | `kebab-case.ts` (`unlock-cookie.ts`) |
| Ekspor | Named export, kecuali `page.tsx`, `layout.tsx`, dan file yang mewajibkan default export |
| TypeScript | Strict; tidak boleh `any` tanpa komentar alasan; gunakan tipe dari `src/lib/supabase/types.ts` |

## Glosarium istilah UI

Gunakan istilah ini secara konsisten di seluruh antarmuka:

| Pakai | Jangan pakai |
| --- | --- |
| entri | catatan, postingan, tulisan |
| mood (9 nama: bahagia, senang, bersyukur, biasa, lelah, cemas, kesal, sedih, berat) | emosi, perasaan (sebagai nama fitur) |
| tag | label, kategori |
| kunci / terkunci | lock, gembok |
| PIN | sandi, kode |
| tema terang / tema malam | light mode, dark mode |
| arsip | riwayat, history |
| rekap | statistik, laporan |
| simpan entri | submit, kirim |
| hapus | delete, buang |
| masuk / keluar | login / logout |

## Aturan wajib (keamanan & privasi)

1. **Setiap tabel baru wajib RLS + policy + `grant` eksplisit untuk `authenticated` di migrasi yang sama** dengan pembuatan tabelnya. Jangan bergantung pada pengaturan "auto expose new tables" proyek Supabase (produksi tidak memakainya). Test pgTAP yang membuktikan pengguna lain tidak bisa mengaksesnya boleh di commit terpisah, tapi harus lulus sebelum tabel dipakai kode aplikasi.
2. Server Action selalu dimulai dengan `requireUnlockedUser()` (atau `requireUser()` untuk action PIN), lalu memvalidasi input dengan Zod.
3. **Jangan pernah mengirim `user_id` dari klien.** Kolom ini diisi `auth.uid()` di database.
4. **Jangan mencatat isi entri, judul, query pencarian, PIN, token, atau email** ke log, pesan error, URL, atau analytics.
5. Entri yang tidak ditemukan atau milik orang lain menghasilkan **404**.
6. PIN hanya diproses lewat fungsi SQL (`set_pin`, `verify_pin`, `change_pin`). Jangan membaca tabel `user_pins` dari aplikasi.
7. Jangan menonaktifkan RLS, membuat policy `using (true)`, atau memakai secret key untuk melewati RLS di request pengguna.
8. **Cegah XSS.** Isi entri ditampilkan dari JSON TipTap memakai renderer TipTap/React. **Dilarang** `dangerouslySetInnerHTML` untuk konten dari pengguna.
9. Rahasia hanya di `.env.local` dan env Vercel. Variabel baru wajib ditambahkan ke `.env.example` dan `src/lib/env.ts`. Jangan mencetak isi `.env` ke terminal atau log.
10. Jangan mengubah pengaturan cookie (`httpOnly`, `secure`, `sameSite`) atau daftar izin email tanpa diminta.

## Tanggal & waktu

- "Hari" selalu dihitung dalam **Asia/Jakarta**. Gunakan `todayWIB()` dan `toDateKeyWIB()` dari `src/lib/date.ts`. Jangan memakai `new Date().toISOString().slice(0, 10)`.
- `entry_at` disimpan sebagai `timestamptz`; `date_key` (`date`) dihitung dalam WIB.

## Database & migrasi

- Perubahan skema hanya lewat file baru di `supabase/migrations/`. **Jangan mengedit migrasi yang sudah di-push.**
- Nama migrasi deskriptif dengan snake_case (`add_font_size_to_profiles`).
- Buat file migrasi hanya lewat `npx supabase migration new <nama>`, yang memberi awalan timestamp otomatis (`<timestamp>_init.sql`). Jangan menamai manual dengan nomor urut (`0001_init.sql`).
- Migrasi harus kompatibel ke belakang: tambah dulu, hapus belakangan.
- Setelah migrasi, generate ulang `src/lib/supabase/types.ts` di commit yang sama.
- **Data seed, fixture, dan test harus fiktif.** Jangan pernah memakai isi diary asli pemilik.

## Desain & UI

- **Acuan visual ada di `docs/design/`.** PNG untuk tampilan keseluruhan, HTML untuk nilai persis. Jangan menyalin HTML mentah; susun ulang sebagai komponen dengan token.
- **Warna hanya dari token** (`bg-card`, `text-ink`, `border-ink`, `bg-mood-bg`, `text-mood-accent`, dst.). Dilarang menulis hex di komponen. Token baru wajib ditambahkan di `src/styles/tokens.css` untuk mode terang **dan** malam.
- Font:
  - `font-hand` (Gochi Hand): judul halaman, label mood, tombol utama, navigasi
  - `font-serif` (Fraunces): judul dan isi entri
  - `font-sans` (Plus Jakarta Sans): metadata dan teks kecil
- Teks antarmuka berbahasa **Indonesia, huruf kecil, nada hangat** ("simpan entri", "hari berat juga bagian dari cerita"). Jangan menghakimi. Ikuti glosarium.
- Ciri visual: garis jahitan putus-putus (`<Stitch />`), garis tepi 1.5 px, sudut 18–22 px, motif SVG per mood (`<Motif mood="cemas" />`).
- **Jangan memakai motif hati.** Motif yang dipakai: bintang kilau, bunga daisy, awan, cangkir teh, spiral, zigzag, bulan sabit, bulan + rintik.
- Jangan menambahkan aset, judul, logo, atau tulisan milik album/artis mana pun. Inspirasinya hanya suasana.
- Di mode malam, warna mood tampil lewat garis tepi, motif, dan aksen, bukan latar penuh.
- Bagian yang tidak ada di mockup (loading, kosong, error) mengikuti panduan di `docs/design/README.md`.
- Aksesibilitas: target sentuh ≥ 44 px, `aria-label` pada tombol ikon, kontras ≥ 4.5:1 di kedua mode, mood tidak dibedakan hanya lewat warna.
- Uji setiap layar di viewport **390×844**, mode terang **dan** malam, lalu bandingkan dengan PNG di `docs/design/`.

## Pengujian

- Logika murni (tanggal WIB, streak, grup mood, ekstraksi teks TipTap, daftar izin email) wajib punya unit test.
- Setiap tabel/fungsi SQL baru wajib punya test pgTAP untuk akses lintas pengguna.
- Alur utama dijaga E2E. Jangan menghapus atau melewati (`skip`) test yang gagal; perbaiki penyebabnya.
- E2E login memakai akun `e2e@feelette.test` lewat helper `tests/e2e/helpers/auth.ts` (provider email hanya aktif di lokal dan `feelette-dev`; akun dibuat manual di dashboard, password di `E2E_PASSWORD`). Jangan mengaktifkan provider email di produksi.

## Git & commit

- Satu langkah roadmap = satu commit. Gunakan pesan dari `docs/ROADMAP.md`.
- Format: `<tipe>(<area>): <ringkasan huruf kecil> (<ID PRD>)`, contoh:
  - `feat(editor): simpan otomatis dan draf offline (ENT-6, ENT-7, ENT-8)`
  - `fix(pin): reset hitungan salah setelah pin benar (AUTH-5)`
- **Jangan menambahkan baris `Co-Authored-By` atau atribusi AI apa pun di pesan commit.**
- Branch per fase: `fase-<n>-<nama>`.
- Jangan commit `.env*` (kecuali `.env.example`), atau dump database.
- **Jangan `git push --force`, `rebase`, atau `commit --amend` pada commit yang sudah di-push.**
- Jangan push, merge, atau membuat PR kecuali diminta.

## Definisi selesai (per langkah)

- [ ] Kriteria "Selesai bila" di ROADMAP terpenuhi
- [ ] Lint, typecheck, test (dan `npm run test:db` jika ada SQL) lulus
- [ ] Untuk UI: cocok dengan PNG di `docs/design/` dan tampil benar di 390×844, terang dan malam
- [ ] Tidak ada hex di komponen, tidak ada data pribadi di log, tidak ada `dangerouslySetInnerHTML` untuk konten pengguna
- [ ] Dokumen di `docs/` diperbarui jika perilaku atau skema berubah
- [ ] Langkah dicentang di ROADMAP dan laporan ditulis

## Di luar cakupan (jangan dikerjakan tanpa diminta)

Multi-user publik, fitur sosial atau berbagi, enkripsi isi entri, notifikasi push, login sidik jari (WebAuthn), dan aplikasi **Langkah** (life planner). Mode demo baru dikerjakan di fase 7.
