// gaya isi entri, dipakai bersama editor (3.3) dan halaman baca (3.6) supaya tampil sama
export const ENTRY_PROSE = [
  // ukuran mengikuti pengaturan ukuran huruf (data-font-size di layout (app), tokens.css)
  "font-serif text-(length:--entry-text) leading-(--entry-leading) text-body",
  "[&_p]:my-2.5 [&_p:first-child]:mt-0 [&_ul]:my-2.5 [&_ul]:list-disc [&_ul]:pl-5",
  "[&_li_p]:my-0 [&_li]:my-1",
  "[&_strong]:rounded-[4px] [&_strong]:bg-mark-bg [&_strong]:box-decoration-clone [&_strong]:px-[3px] [&_strong]:font-semibold [&_strong]:text-on-mood",
  "[&_[data-handwriting]]:font-hand [&_[data-handwriting]]:text-[19px] [&_[data-handwriting]]:text-accent",
].join(" ");
