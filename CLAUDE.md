# CLAUDE.md — feelette

Semua aturan kerja untuk agent ada di AGENTS.md. Baca dan ikuti file itu sepenuhnya.

@AGENTS.md

## Khusus Claude Code

- Untuk langkah yang menyentuh lebih dari 3 file, buat rencana dulu (plan mode) sebelum mengubah kode.
- Satu sesi = satu langkah ROADMAP. Setelah laporan langkah selesai, pemilik akan menjalankan `/clear` sebelum langkah berikutnya.
- Pesan commit tanpa `Co-Authored-By` atau "Generated with Claude Code". Setelah commit, cek dengan `git log -1` dan perbaiki jika baris itu masih muncul.
