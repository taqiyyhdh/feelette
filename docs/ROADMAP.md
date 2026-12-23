# Roadmap — Feelette

Panduan kerja per **fase → langkah → commit** untuk pemilik proyek maupun AI agent.
Kebutuhan lengkap ada di `PRD.md`, desain teknis di `SYSTEM_DESIGN.md` dan `ARCHITECTURE.md`.

---

## Cara memakai dokumen ini

1. Kerjakan fase **berurutan**. Jangan mulai fase berikutnya sebelum bagian "Fase selesai bila" terpenuhi.
2. Untuk langkah yang menyentuh UI, buka dulu layar terkait di `docs/design/` (PNG + HTML, terang & malam). Tabel di `docs/design/README.md` memetakan setiap layar ke nomor langkahnya.
3. **Satu langkah = satu commit.** Pesan commit sudah disiapkan di tiap langkah dan boleh disesuaikan sedikit.
4. Setiap fase dikerjakan di branch sendiri (`fase-0-fondasi`, `fase-1-auth`, dst.), lalu di-merge ke `main` lewat PR.
5. Setelah commit, centang langkahnya: `- [ ]` → `- [x]`. Perubahan centang ini ikut di commit berikutnya.
6. Sebelum setiap commit, jalankan:
   ```bash
   npm run lint && npm run typecheck && npm run test
   ```
7. Jika sebuah langkah ternyata terlalu besar, pecah jadi beberapa commit dengan awalan yang sama (`feat(editor): ... (1/2)`).
8. Pesan commit **tanpa** baris `Co-Authored-By` atau atribusi AI.

### Format setiap langkah

```
- [ ] **<nomor>** `<pesan commit>`
  - Kerjakan: apa yang dibuat/diubah (file utama)
  - Selesai bila: kriteria yang bisa dicek
```

### Format pesan commit

`<tipe>(<area>): <ringkasan huruf kecil> (<ID PRD jika ada>)`

Tipe: `feat` fitur · `fix` perbaikan · `chore` setup/konfigurasi · `docs` dokumen · `test` pengujian · `refactor` rapikan kode tanpa ubah perilaku · `perf` peningkatan performa · `style` format/tampilan tanpa ubah logika.

---

## Fase 0 — Fondasi

**Tujuan:** proyek berjalan, sistem tema siap, database dan RLS terpasang.
**Branch:** `fase-0-fondasi`

**Persiapan (sebelum 0.1, tidak dihitung sebagai langkah):**
1. `git init -b main`
2. Commit awal `docs: dokumen perencanaan awal` yang hanya berisi `CLAUDE.md`, `AGENTS.md`, `.claude/`, dan `docs/`
3. Buat branch `fase-0-fondasi`

- [x] **0.1** `chore: inisialisasi proyek next.js typescript tailwind`
  - Kerjakan: `create-next-app` (App Router, TS, Tailwind, ESLint, `src/`) di folder sementara, lalu pindahkan hasilnya ke root repo tanpa menimpa `CLAUDE.md`, `AGENTS.md`, `.claude/`, dan `docs/`. Jika `create-next-app` membuat `AGENTS.md`/`CLAUDE.md` sendiri, buang versi bawaannya. Tambahkan Prettier, `.editorconfig`, `.env.example`
  - Selesai bila: `npm run dev` menampilkan halaman awal; `npm run lint` lulus; dokumen proyek (`CLAUDE.md`, `AGENTS.md`, `.claude/`, `docs/`) tidak berubah
- [x] **0.2** `chore: siapkan vitest dan playwright`
  - Kerjakan: Vitest + `tests/unit/sanity.test.ts`; Playwright dengan proyek viewport 390×844; script `test`, `test:e2e`, `typecheck` di `package.json`
  - Selesai bila: `npm run test` dan `npm run test:e2e` lulus
- [x] **0.3** `feat(ui): token tema terang malam dan 9 mood`
  - Kerjakan: `src/styles/tokens.css`, `@theme inline` di `globals.css`, font via `next/font` (Gochi Hand, Fraunces, Plus Jakarta Sans), atribut `data-theme` di `<html>`
  - Selesai bila: halaman uji menampilkan 9 kartu mood yang benar di mode terang dan malam
- [x] **0.4** `feat(ui): komponen dasar dan motif mood`
  - Kerjakan: `components/ui/` (Button, IconButton, Stitch, Chip, Toggle, Sheet, Dialog), `features/mood/constants.ts`, `features/mood/components/Motif.tsx` (8 motif SVG)
  - Selesai bila: semua komponen tampil di `/dev/ui` (route khusus dev, tidak ada di build produksi)
- [x] **0.5** `feat(layout): kerangka aplikasi dan navigasi bawah`
  - Kerjakan: `app/(app)/layout.tsx` (garis jahitan, nav 4 menu, kolom maks. 480 px), `app/error.tsx`, `app/not-found.tsx` bertema
  - Selesai bila: berpindah antar halaman kosong lewat nav berjalan; tampil benar di 390×844
- [x] **0.6** `feat(db): skema awal dengan row level security`
  - Kerjakan: `supabase init`, `supabase migration new init` → `<timestamp>_init.sql` berisi enum, `profiles`, `entries`, `tags`, `entry_tags`, index, trigger `updated_at`, trigger buat `profiles` saat user baru, **dan** RLS + semua policy (SYSTEM_DESIGN §2.3) dalam satu migrasi; generate `src/lib/supabase/types.ts`
  - Selesai bila: `supabase db reset` (lokal) atau `supabase db push` (dev) berhasil; RLS aktif di semua tabel; `types.ts` ter-generate
- [x] **0.7** `test(db): test pgtap untuk row level security`
  - Kerjakan: test pgTAP `supabase/tests/rls.test.sql`
  - Selesai bila: `supabase test db` lulus; user B tidak bisa SELECT/INSERT/UPDATE/DELETE data user A di setiap tabel, termasuk `entry_tags`
- [x] **0.8** `chore(db): klien supabase dan tipe database`
  - Kerjakan: `lib/supabase/{server,client,admin}.ts`, `lib/env.ts` (validasi Zod), `lib/date.ts` + unit test WIB
  - Selesai bila: test `toDateKeyWIB` lulus, termasuk kasus jam 23.30 WIB yang masih di hari yang sama

**Fase selesai bila:** layout terang/malam tampil, migrasi + RLS lulus test, CI lokal hijau.

---

## Fase 1 — Autentikasi (Google)

**Tujuan:** hanya email yang diizinkan bisa masuk.
**Branch:** `fase-1-auth`
**Persiapan manual:** buat OAuth Client di Google Cloud Console, aktifkan provider Google di Supabase, daftarkan redirect URL (ARCHITECTURE §7.2).

- [x] **1.1** `feat(auth): halaman masuk dengan tombol google (AUTH-1)`
  - Kerjakan: `app/(auth)/masuk/page.tsx` sesuai mockup, `signInWithOAuth({ provider: 'google', redirectTo })`
  - Selesai bila: klik tombol membuka layar pilih akun Google
- [x] **1.2** `feat(auth): callback oauth dan sesi supabase (AUTH-1)`
  - Kerjakan: `app/auth/callback/route.ts` (`exchangeCodeForSession`), `src/proxy.ts` untuk refresh sesi
  - Selesai bila: setelah memilih akun, cookie sesi terpasang dan diarahkan ke `/`
- [x] **1.3** `feat(auth): batasi akses dengan daftar email (AUTH-2)`
  - Kerjakan: cek `ALLOWED_EMAILS` di callback dan di `requireUser()`; pesan galat di `/masuk?galat=akses`; unit test fungsi `isAllowedEmail`
  - Selesai bila: akun Google lain ditolak dan sesinya dihapus
- [x] **1.4** `feat(auth): lindungi route aplikasi`
  - Kerjakan: `proxy.ts` mengarahkan pengguna tanpa sesi ke `/masuk`; matcher mengecualikan aset, `/auth/callback`, `/api/health`
  - Selesai bila: membuka `/kalender` tanpa login diarahkan ke `/masuk`
- [x] **1.5** `feat(auth): keluar dari akun (AUTH-8)`
  - Kerjakan: Server Action `signOut` + tombol sementara di halaman pengaturan
  - Selesai bila: setelah keluar, semua route kembali ke `/masuk`
- [x] **1.6** `chore(auth): akun e2e lokal dan test alur masuk`
  - Kerjakan: provider email hanya di lokal, akun `e2e@feelette.test` di `seed.sql`, helper login Playwright
  - Selesai bila: E2E bisa login tanpa Google di lingkungan lokal
  - Catatan: dikerjakan sebelum 1.4 (keputusan pemilik, 2026-12-22) karena test navigasi butuh login setelah route dilindungi. Dengan cloud `feelette-dev`, akun e2e dibuat manual di dashboard (bukan `seed.sql`) dan password-nya di `E2E_PASSWORD`

**Fase selesai bila:** login Google berjalan, email lain ditolak, route terlindungi. **Setelah merge:** login sekali dengan akun pemilik, lalu matikan pendaftaran pengguna baru di Supabase.

---

## Fase 2 — PIN & kunci otomatis

**Tujuan:** isi diary selalu terlindungi PIN.
**Branch:** `fase-2-pin`

- [x] **2.1** `feat(db): tabel user_pins dan fungsi pin`
  - Kerjakan: migrasi `<timestamp>_pin.sql`: `user_pins` (RLS aktif, tanpa policy), fungsi `set_pin`, `verify_pin`, `change_pin`, `has_pin`, `reset_pin` (pgcrypto); test pgTAP untuk lockout
  - Selesai bila: salah 5× → `retry_after` terisi; tabel tidak bisa di-SELECT dari klien
- [x] **2.2** `feat(pin): komponen keypad dan titik pin`
  - Kerjakan: `features/pin/components/{Keypad,PinDots,Steps}.tsx`, versi terang & malam sesuai mockup, input keyboard fisik juga bisa
  - Selesai bila: mengetik 4 angka mengisi titik; tombol hapus berfungsi
- [x] **2.3** `feat(pin): halaman buat pin pertama kali (AUTH-3)`
  - Kerjakan: `/pin/buat` (masukkan → ulangi), validasi PIN lemah, callback mengarahkan ke sini jika `has_pin()` false
  - Selesai bila: PIN tersimpan dan pengguna diarahkan ke `/`
- [x] **2.4** `feat(pin): cookie buka kunci dan halaman kunci (AUTH-4)`
  - Kerjakan: `lib/unlock-cookie.ts` (HMAC Web Crypto), `/kunci`, Server Action `unlockWithPin`, `proxy.ts` mengecek `fl_unlock` + parameter `next`
  - Selesai bila: tanpa cookie, setiap route `(app)` diarahkan ke `/kunci`; PIN benar membuka kembali ke halaman asal
- [x] **2.5** `feat(pin): batas percobaan dan hitung mundur (AUTH-5)`
  - Kerjakan: tampilkan sisa waktu dari `retry_after`, keypad dinonaktifkan selama jeda
  - Selesai bila: salah 5× menampilkan hitung mundur 60 detik
- [x] **2.6** `feat(pin): kunci otomatis saat tidak aktif (AUTH-4)`
  - Kerjakan: sliding expiry di `proxy.ts`, hook `useAutoLock` (visibilitychange + timer)
  - Selesai bila: aplikasi di latar belakang > 1 menit → kembali ke `/kunci`
- [x] **2.7** `feat(pin): ganti pin dan lupa pin (AUTH-6, AUTH-7)`
  - Kerjakan: `/pengaturan/ganti-pin` (3 langkah), tautan "lupa PIN?" → keluar → login → `reset_pin` → `/pin/buat`
  - Selesai bila: kedua alur berjalan; E2E untuk ganti PIN lulus

**Fase selesai bila:** semua route `(app)` butuh PIN; E2E "buat PIN → kunci → buka" lulus.

---

## Fase 3 — Menulis

**Tujuan:** bisa menulis, menyimpan, membaca, dan menghapus entri bertema mood.
**Branch:** `fase-3-menulis`

- [x] **3.1** `feat(entries): skema zod dan action buat entri (ENT-4)`
  - Kerjakan: `features/entries/schema.ts`, `createEntry`, `setEntryMood`, util `extractText(content)` + unit test
  - Selesai bila: unit test lulus; entri tersimpan dengan `date_key` WIB yang benar
- [x] **3.2** `feat(home): beranda tulis hari ini dan prompt (ENT-1, ENT-2)`
  - Kerjakan: `app/(app)/page.tsx`, `content/prompts.ts` (±60 prompt), `MoodGrid` 3×3, kartu pratinjau entri hari ini
  - Selesai bila: memilih mood membuat entri baru; prompt sama sepanjang hari dan ↻ menggantinya
- [x] **3.3** `feat(editor): editor tiptap dan format teks (ENT-5)`
  - Kerjakan: `features/editor/` (StarterKit, mark `handwriting`, toolbar), halaman `/entri/[id]/edit` sesuai mockup, lazy-load. `/entri/baru` tidak dibuat (keputusan pemilik, 2026-12-22): entri sudah dibuat saat mood dipilih
  - Selesai bila: tebal, miring, daftar, dan "Aa" berfungsi dan tersimpan
- [x] **3.4** `feat(editor): simpan otomatis dan draf offline (ENT-6, ENT-7, ENT-8)`
  - Kerjakan: `updateEntry` dengan cek `updatedAt`, debounce 1,5 detik, status "tersimpan · HH.MM", draf `localStorage`, hitung kata
  - Selesai bila: mematikan jaringan lalu menyalakannya lagi tidak menghilangkan tulisan
- [x] **3.5** `feat(tags): panel pilih mood dan tag (MOOD-5)`
  - Kerjakan: `MoodSheet` (bottom sheet), `createTag`, `setEntryTags`, pilih dari editor dan beranda
  - Selesai bila: tag baru langsung bisa dipakai; maks. 10 tag per entri
- [x] **3.6** `feat(entries): halaman baca entri bertema mood (MOOD-3, VIEW-6)`
  - Kerjakan: `/entri/[id]` dengan `data-mood`, catatan penyemangat per grup mood, navigasi sebelumnya/berikutnya
  - Selesai bila: 9 mood tampil sesuai SYSTEM_DESIGN §6 di mode terang dan malam
- [x] **3.7** `feat(entries): dialog hapus entri permanen (ENT-9)`
  - Kerjakan: `DeleteDialog`, `deleteEntry`
  - Selesai bila: setelah dihapus, diarahkan ke `/arsip` dan entri tidak bisa dibuka (404)
- [x] **3.8** `test(e2e): alur tulis baca hapus`
  - Kerjakan: E2E: pilih mood → tulis → selesai → baca → hapus
  - Selesai bila: E2E lulus di mode terang dan malam

**Fase selesai bila:** alur menulis lengkap berjalan di HP; E2E lulus.

---

## Fase 4 — Melihat kembali

**Tujuan:** kalender, rekap, kenangan, dan arsip.
**Branch:** `fase-4-melihat-kembali`

- [x] **4.1** `feat(db): fungsi kalender dan rekap bulanan`
  - Kerjakan: migrasi `<timestamp>_views.sql` (`calendar_month`, `monthly_recap`, `security invoker`) + test pgTAP
  - Selesai bila: fungsi hanya mengembalikan data milik pemanggil
- [x] **4.2** `feat(calendar): kalender mood bulanan (VIEW-1, VIEW-2)`
  - Kerjakan: `/kalender?bulan=`, sel per tanggal, cincin hari ini, legenda 9 mood, kartu rekap positif/netral/berat, navigasi bulan
  - Selesai bila: ketuk tanggal membuka entri hari itu; bulan tanpa entri tampil rapi
- [x] **4.3** `feat(recap): halaman rekap bulanan (VIEW-3)`
  - Kerjakan: `/rekap?bulan=`, statistik, bar per mood, 3 tag teratas, util `longestStreak` + unit test
  - Selesai bila: angka cocok dengan data uji
- [x] **4.4** `feat(memories): hari ini setahun lalu (VIEW-4)`
  - Kerjakan: `/setahun-lalu`, kartu bertema mood, tampilan kosong yang hangat
  - Selesai bila: entri 16 Des tahun-tahun sebelumnya muncul pada 16 Des
- [x] **4.5** `feat(archive): arsip dengan pencarian dan filter (VIEW-5)`
  - Kerjakan: `/arsip` (kelompok per bulan, paginasi kursor 20), pencarian `textSearch` + filter mood/tag lewat query string
  - Selesai bila: mencari satu kata dari isi entri menemukan entri tersebut
- [x] **4.6** `test(e2e): kalender rekap dan arsip`
  - Selesai bila: E2E lulus dengan data seed

**Fase selesai bila:** semua halaman MVP ada dan terhubung lewat navigasi.

---

## Fase 5 — Pengaturan & poles

**Tujuan:** pengaturan lengkap, tema malam, PWA, dan aksesibilitas.
**Branch:** `fase-5-poles`

- [x] **5.1** `feat(settings): halaman pengaturan (SET-1, SET-2, SET-3, SET-5)`
  - Kerjakan: `/pengaturan` sesuai mockup, `updateSettings`, cookie `fl_theme`
  - Selesai bila: setiap toggle tersimpan dan bertahan setelah muat ulang
- [x] **5.2** `feat(theme): tema malam dan ikuti sistem (MOOD-4)`
  - Kerjakan: skrip inline anti-kedip, `data-theme` dari cookie, ukuran huruf lewat variabel CSS
  - Selesai bila: tidak ada kedipan tema saat halaman dibuka
- [x] **5.3** `feat(export): ekspor semua entri ke json (SET-4)` · *Should*
  - Kerjakan: `/api/export`, tombol di pengaturan
  - Selesai bila: file JSON berisi semua entri + tag terunduh
- [x] **5.4** `feat(pwa): manifest ikon dan service worker`
  - Kerjakan: `manifest.webmanifest`, ikon 192/512 + maskable, `theme_color` mengikuti tema, cache aset statis saja (bukan data entri)
  - Selesai bila: aplikasi bisa dipasang di Android/iOS
- [x] **5.5** `fix(a11y): audit aksesibilitas dan kontras`
  - Kerjakan: `@axe-core/playwright` di semua halaman (terang & malam), perbaiki temuan, `aria-label` tombol ikon
  - Selesai bila: 0 pelanggaran serius; Lighthouse Accessibility ≥ 90
- [x] **5.6** `perf: optimasi performa halaman`
  - Kerjakan: cek bundle, lazy-load editor, `loading.tsx` bertema
  - Selesai bila: Lighthouse Performance (mobile) ≥ 90
  - Catatan (2026-12-23): 9 dari 10 halaman ≥ 90 (median 3 run, build produksi): masuk 93, beranda 94, kalender 95, rekap 98, setahun lalu 94, arsip 92, pengaturan 96, ganti PIN 98, baca entri 92. **Pengecualian: edit entri 89**, karena layar editor menunggu modul TipTap (±133 KB gzip). Target tidak diubah; pengecualian diterima pemilik.

**Fase selesai bila:** semua kebutuhan **M** di PRD terpenuhi.

---

## Fase 6 — Rilis

**Tujuan:** aplikasi live dan siap ditautkan di CV.
**Branch:** `fase-6-rilis`

- [x] **6.1** `chore(deploy): konfigurasi vercel dan supabase produksi`
  - Kerjakan: `vercel.json` (region `sin1`), env Production, `supabase db push` ke proyek produksi, redirect URL produksi di Supabase & Google
  - Selesai bila: login Google di URL produksi berhasil
- [x] **6.2** `chore(ci): github actions lint typecheck test`
  - Kerjakan: `.github/workflows/ci.yml` berjalan di setiap PR
  - Selesai bila: badge CI hijau
- [x] **6.3** `docs: readme dengan screenshot dan cara menjalankan`
  - Kerjakan: README (deskripsi, fitur, screenshot terang & malam, stack, cara setup lokal, tautan docs), GIF singkat alur menulis
  - Selesai bila: orang lain bisa menjalankan proyek hanya dengan membaca README
- [x] **6.4** `chore(release): v1.0.0`
  - Kerjakan: `git tag v1.0.0`, catatan rilis di GitHub
  - Selesai bila: tag dan rilis tersedia

**Fase selesai bila:** demo live, repo publik rapi, tautan siap dimasukkan ke CV.

---

## Fase 7 — Mode demo (setelah rilis)

**Tujuan:** HRD bisa mencoba aplikasi tanpa akun.
**Branch:** `fase-7-demo`
**Persiapan manual:** aktifkan *Anonymous sign-ins* **dan** *Allow new users to sign up* di Supabase (`feelette-dev` dan produksi); tanpa sign up, login tamu ditolak `signup_disabled` (SYSTEM_DESIGN §4.1). Isi `DEMO_ENABLED=true` di env Vercel saat demo siap dibuka.
**Versi sederhana (keputusan pemilik, 2026-12-23):** tanpa CAPTCHA (cukup batas bawaan Supabase per IP; CAPTCHA ditambahkan bila ada penyalahgunaan), tanpa kolom baru (tamu dikenali dari `is_anonymous` di JWT), tanpa batas jumlah entri, dan pembersihan lewat `pg_cron` di database, bukan route cron + secret key.

- [x] **7.1** `feat(demo): tombol coba demo dan login tamu (DEMO-1)`
  - Kerjakan: tombol di `/masuk` (muncul jika `DEMO_ENABLED`); `signInAnonymously` dipanggil dari browser supaya batas per IP berlaku per pengunjung; tamu (`is_anonymous` di JWT) dikecualikan dari cek `ALLOWED_EMAILS` di `/auth/callback`, `proxy.ts`, dan `requireUser()`, hanya selama `DEMO_ENABLED`
  - Selesai bila: klik "coba demo" membuat sesi tamu; dengan `DEMO_ENABLED=false` sesi tamu ditolak
- [x] **7.2** `feat(demo): isi data contoh untuk tamu (DEMO-2, DEMO-3)`
  - Kerjakan: `features/demo/seed.ts` (±20 entri, 9 mood, 2 bulan terakhir, beberapa tag, satu entri "setahun lalu") ditulis dengan sesi tamu sendiri (tunduk RLS, tanpa secret key); PIN `2468` lewat `set_pin` dan ditampilkan di `/kunci`; "lupa PIN" disembunyikan untuk tamu
  - Selesai bila: kalender dan rekap tamu langsung terisi
- [ ] **7.3** `feat(demo): spanduk, pembatasan, dan pembersihan tamu (DEMO-4, DEMO-5)`
  - Kerjakan: `DemoBanner` di semua halaman tamu; ekspor dimatikan untuk tamu (tombol disembunyikan dan `/api/export` menolak); migrasi fungsi `cleanup_demo_users()` (tidak bisa dipanggil klien) yang menghapus auth user anonim > 3 hari, dijadwalkan harian dengan `pg_cron`; `CRON_SECRET` dihapus dari `.env.example` dan `env.ts`; test pgTAP pembersihan
  - Selesai bila: spanduk tampil di semua halaman tamu, dan tamu > 3 hari terhapus beserta datanya (dibuktikan test pgTAP)
- [ ] **7.4** `test(demo): tamu tidak bisa mengakses data pemilik (DEMO-6)`
  - Kerjakan: test pgTAP + E2E sesi tamu (masuk → kunci → beranda berisi data contoh, ekspor tidak ada); tautan "coba demo" di README
  - Selesai bila: test lulus dan README menampilkan tautan "coba demo"

**Fase selesai bila:** pengunjung bisa mencoba semua fitur inti dalam < 30 detik tanpa akun.
