// VIEW-5: entri terbaru dulu dikelompokkan per bulan (date_key sudah tanggal WIB)
export function groupByMonth<T extends { date_key: string }>(
  entries: readonly T[],
): { month: string; entries: T[] }[] {
  const groups: { month: string; entries: T[] }[] = [];
  for (const entry of entries) {
    const month = entry.date_key.slice(0, 7);
    const last = groups.at(-1);
    if (last?.month === month) last.entries.push(entry);
    else groups.push({ month, entries: [entry] });
  }
  return groups;
}
