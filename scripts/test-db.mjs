// Menjalankan test pgTAP di supabase/tests/ ke proyek Supabase yang di-link, tanpa Docker.
//
// `supabase test db --remote` butuh Docker (pg_prove berjalan di container), sedangkan
// `supabase db query` hanya mengembalikan hasil pernyataan terakhir. Jadi pernyataan tiap
// file (tanpa begin/rollback) dijalankan satu per satu di dalam fungsi sementara: keluaran
// TAP ditampung, lalu sebuah exception membatalkan semua perubahan (pgTAP, data uji)
// sebelum keluarannya dikembalikan. File test tetap format pgTAP standar, jadi tetap bisa
// dijalankan dengan `supabase test db` bila ada Docker.
//
// Pakai: npm run test:db            (runner menanyakan konfirmasi dulu)
//        npm run test:db -- --yes   (lewati konfirmasi, mis. untuk CI)

import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline/promises";

const TEST_DIR = "supabase/tests";
const ROLLBACK_MARKER = "feelette_test_rollback";

const confirmed = process.argv.slice(2).includes("--yes");

// pecah SQL per ";" dengan memperhatikan string, identifier, dollar-quote, dan komentar
function splitStatements(sql) {
  const statements = [];
  let current = "";
  let i = 0;
  while (i < sql.length) {
    const ch = sql[i];
    const next = sql[i + 1];
    if (ch === "-" && next === "-") {
      const end = sql.indexOf("\n", i);
      i = end === -1 ? sql.length : end;
      continue;
    }
    if (ch === "/" && next === "*") {
      const end = sql.indexOf("*/", i + 2);
      i = end === -1 ? sql.length : end + 2;
      continue;
    }
    if (ch === "'" || ch === '"') {
      let j = i + 1;
      while (j < sql.length) {
        if (sql[j] === ch) {
          if (sql[j + 1] === ch) {
            j += 2;
            continue;
          }
          break;
        }
        j++;
      }
      current += sql.slice(i, j + 1);
      i = j + 1;
      continue;
    }
    if (ch === "$") {
      const tag = /^\$[A-Za-z_]*\$/.exec(sql.slice(i))?.[0];
      if (tag) {
        const end = sql.indexOf(tag, i + tag.length);
        const j = end === -1 ? sql.length : end + tag.length;
        current += sql.slice(i, j);
        i = j;
        continue;
      }
    }
    if (ch === ";") {
      if (current.trim()) statements.push(current.trim());
      current = "";
      i++;
      continue;
    }
    current += ch;
    i++;
  }
  if (current.trim()) statements.push(current.trim());
  return statements;
}

function buildRunner(sql, file) {
  const statements = splitStatements(sql);
  if (statements[0]?.toLowerCase() !== "begin" || statements.at(-1)?.toLowerCase() !== "rollback") {
    throw new Error(`${file}: harus diawali "begin;" dan diakhiri "rollback;"`);
  }
  // transaksi diganti fungsi di bawah yang selalu dibatalkan
  const body = statements.slice(1, -1);
  const literals = body.map((statement, n) => {
    const tag = `$feelette_s${n}$`;
    if (statement.includes(tag) || statement.includes("$feelette_run$")) {
      throw new Error(`${file}: memakai tag dollar-quote yang dicadangkan runner`);
    }
    return `${tag}${statement}${tag}`;
  });

  return `
create function pg_temp.feelette_run_tap()
returns setof text
language plpgsql
as $feelette_run$
declare
  statements text[] := array[${literals.join(",\n    ")}];
  stmt text;
  line text;
  lines text[] := '{}';
begin
  begin
    foreach stmt in array statements loop
      if stmt ~* '^\\s*select\\s' then
        -- simpan keluaran tiap select (baris TAP dari pgTAP)
        for line in execute 'select (t.c)::text from (' || stmt || ') as t(c)' loop
          lines := lines || line;
        end loop;
      else
        execute stmt;
      end if;
    end loop;
    -- batalkan semua perubahan test; keluaran tetap tersimpan di variabel
    raise exception '${ROLLBACK_MARKER}';
  exception when others then
    if sqlerrm <> '${ROLLBACK_MARKER}' then
      raise;
    end if;
  end;
  return query select unnest(lines);
end;
$feelette_run$;

select line from pg_temp.feelette_run_tap() as tap(line);
`;
}

function runFile(file) {
  const sql = buildRunner(readFileSync(join(TEST_DIR, file), "utf8"), file);
  const dir = mkdtempSync(join(tmpdir(), "feelette-test-db-"));
  const sqlPath = join(dir, "run.sql");
  writeFileSync(sqlPath, sql);

  try {
    // CLI tidak bisa bertanya saat keluarannya JSON, jadi --yes selalu dikirim
    // setelah pengguna mengonfirmasi di runner ini. --agent no: CLI mengubah bentuk
    // keluaran bila mendeteksi agent AI; dipaksa ke mode manusia supaya selalu sama.
    const command = `npx supabase db query --remote -o json --yes --agent no --file "${sqlPath}"`;
    const result = spawnSync(command, {
      shell: true,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "inherit"],
    });
    const out = (result.stdout ?? "").trim();
    const parsed = parseJson(out);
    // mode manusia: array baris; mode agent: { rows } atau { error }
    const rows = Array.isArray(parsed) ? parsed : parsed?.rows;
    if (result.status !== 0 || !Array.isArray(rows)) {
      const reason =
        parsed?.error?.message ??
        (out || `perintah supabase gagal (kode ${result.status}), lihat pesan di atas`);
      console.error(`\n# ${file}\n# gagal dijalankan: ${reason}`);
      return 1;
    }
    return report(
      file,
      rows.map((row) => row.line),
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function report(file, output) {
  // hanya baris TAP; hasil select lain (mis. set_config) diabaikan
  const lines = output
    .flatMap((text) => (text ?? "").split("\n"))
    .filter((line) => /^(ok |not ok |#|1\.\.)/.test(line));

  console.log(`\n# ${file}`);
  for (const line of lines) console.log(line);

  const planned = Number(/^1\.\.(\d+)/m.exec(lines.join("\n"))?.[1] ?? 0);
  const ran = lines.filter((line) => /^(ok|not ok) \d+/.test(line)).length;
  const failed = lines.filter((line) => line.startsWith("not ok")).length;

  if (failed === 0 && ran === planned && planned > 0) {
    console.log(`# lulus: ${ran}/${planned}`);
    return 0;
  }
  console.log(`# gagal: ${failed} dari ${ran} (rencana ${planned})`);
  return 1;
}

const files = readdirSync(TEST_DIR)
  .filter((name) => name.endsWith(".test.sql"))
  .sort();

if (files.length === 0) {
  console.error(`tidak ada file *.test.sql di ${TEST_DIR}`);
  process.exit(1);
}

if (!confirmed) {
  if (!process.stdin.isTTY) {
    console.error(
      "tidak bisa bertanya di terminal non-interaktif; jalankan: npm run test:db -- --yes",
    );
    process.exit(1);
  }
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question(
    `Jalankan ${files.length} file test pgTAP ke proyek Supabase yang di-link?\n` +
      "Data uji dibuat lalu dibatalkan di akhir; tidak ada yang tertinggal. [y/N] ",
  );
  rl.close();
  if (!/^y(a|es)?$/i.test(answer.trim())) {
    console.log("dibatalkan, tidak ada yang dijalankan.");
    process.exit(1);
  }
}

let failures = 0;
for (const file of files) failures += runFile(file);
process.exit(failures === 0 ? 0 : 1);
