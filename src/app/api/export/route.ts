import { NextResponse } from "next/server";
import { buildExport, exportFileName } from "@/features/export/format";
import { getExportRows } from "@/features/export/queries";
import { todayWIB } from "@/lib/date";

// SET-4: unduh semua entri sebagai JSON. Sesi dan PIN dijaga proxy dan requireUnlockedUser
// (di getExportRows). Isi diary tidak pernah ditulis ke log
export async function GET() {
  const rows = await getExportRows();
  if (!rows) {
    return NextResponse.json(
      { error: "ekspor gagal. coba lagi, ya." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }

  const now = new Date();
  const body = JSON.stringify(buildExport(rows.entries, rows.tags, now), null, 2);
  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${exportFileName(todayWIB(now))}"`,
      "Cache-Control": "no-store",
    },
  });
}
