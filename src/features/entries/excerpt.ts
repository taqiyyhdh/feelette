// potongan isi untuk kartu (arsip, setahun lalu): dipotong di server supaya data yang
// dikirim ke browser tidak lebih banyak dari yang ditampilkan
export function excerpt(text: string, max = 200): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}
