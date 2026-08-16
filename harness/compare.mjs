import { readFileSync, readdirSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { canonicalizeMatrixCsv } from "./normalize.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const canonicalDir = resolve(root, "golden/canonical");

const reimplDir = resolve(root, process.argv[2] || "implementation/matrices");

if (!existsSync(canonicalDir)) {
  console.error("No golden canonical directory. Run: node harness/generate-golden.mjs");
  process.exit(1);
}

const goldenNames = readdirSync(canonicalDir)
  .filter((f) => f.endsWith(".json"))
  .map((f) => f.replace(/\.json$/, ""))
  .sort();

if (!existsSync(reimplDir)) {
  console.error(`Reimplementation matrix directory not found: ${reimplDir}`);
  console.error("Your tool must produce matrix-<name>.csv files in that directory.");
  console.error("Usage: node harness/compare.mjs <matrix-dir>");
  process.exit(1);
}

function sortedDiff(golden, reimpl) {
  return {
    missing: golden.filter((x) => !reimpl.includes(x)),
    extra: reimpl.filter((x) => !golden.includes(x)),
  };
}

let failures = 0;
for (const name of goldenNames) {
  const golden = JSON.parse(readFileSync(resolve(canonicalDir, `${name}.json`), "utf8"));
  const reimplCsvPath = resolve(reimplDir, `matrix-${name}.csv`);
  if (!existsSync(reimplCsvPath)) {
    console.log(`FAIL ${name}: missing matrix-${name}.csv`);
    failures++;
    continue;
  }
  const reimpl = canonicalizeMatrixCsv(readFileSync(reimplCsvPath, "utf8"), name);

  const problems = [];

  const rowDiff = sortedDiff(golden.rows, reimpl.rows);
  if (rowDiff.missing.length || rowDiff.extra.length) {
    problems.push(
      `rows: missing ${rowDiff.missing.length} (${rowDiff.missing.join(", ") || "—"}), ` +
        `extra ${rowDiff.extra.length} (${rowDiff.extra.join(", ") || "—"})`,
    );
  }

  const colDiff = sortedDiff(golden.columns, reimpl.columns);
  if (colDiff.missing.length || colDiff.extra.length) {
    problems.push(`columns: missing [${colDiff.missing.join(", ") || "—"}], extra [${colDiff.extra.join(", ") || "—"}]`);
  }

  const key = (t) => t.join("\u0000");
  const gKeys = new Set(golden.covered.map(key));
  const rKeys = new Set(reimpl.covered.map(key));
  const covMissing = golden.covered.filter((t) => !rKeys.has(key(t)));
  const covExtra = reimpl.covered.filter((t) => !gKeys.has(key(t)));
  if (covMissing.length || covExtra.length) {
    problems.push(`coverage: missing ${covMissing.length}, extra ${covExtra.length}`);
    if (covMissing.length) console.log(`    missing coverage: ${covMissing.map((t) => t.join(" → ")).join("; ")}`);
    if (covExtra.length) console.log(`    extra coverage:   ${covExtra.map((t) => t.join(" → ")).join("; ")}`);
  }

  if (problems.length === 0) {
    console.log(`PASS ${name} (${golden.rows.length} rows, ${golden.columns.length} cols, ${golden.covered.length} covered)`);
  } else {
    console.log(`FAIL ${name}: ${problems.join("; ")}`);
    failures++;
  }
}

console.log(failures === 0 ? "\nALL MATRICES PASS" : `\n${failures}/${goldenNames.length} matrix(es) FAILED`);
process.exit(failures === 0 ? 0 : 1);
