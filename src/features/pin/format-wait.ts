// sisa jeda PIN dalam kalimat pendek: "45 detik", "2 menit 30 detik", "1 jam 4 menit"
export function formatWait(totalSeconds: number): string {
  const seconds = Math.max(0, Math.ceil(totalSeconds));
  if (seconds <= 60) return `${seconds} detik`;

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  // di atas satu jam, detik tidak lagi penting
  const parts =
    hours > 0
      ? [`${hours} jam`, minutes > 0 && `${minutes} menit`]
      : [`${minutes} menit`, rest > 0 && `${rest} detik`];
  return parts.filter(Boolean).join(" ");
}
