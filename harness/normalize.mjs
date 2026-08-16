/**
 * Canonicalization shared between golden generation and comparison.
 *
 * Converts a matrix CSV (reference or reimplementation) into a canonical,
 * order-independent form so two different implementations can be diffed on
 * content rather than on byte layout.
 */

/** Minimal CSV parser handling quoted fields (titles may contain commas). */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n") {
      row.push(field);
      field = "";
      if (row.some((v) => v !== "")) rows.push(row);
      row = [];
    } else if (c !== "\r") {
      field += c;
    }
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

/** Extract the leading item ID from a cell value (e.g. "ARC-017: ARC-017 — Title"). */
export function extractCoveringId(cell) {
  const t = (cell || "").trim();
  if (!t) return "";
  const m = t.match(/^([A-Za-z0-9][A-Za-z0-9_-]*)/);
  return m ? m[1] : t;
}

/**
 * @param {string} csvText raw matrix CSV
 * @param {string} matrixName matrix name for the canonical record
 * @returns {{name: string, rows: string[], columns: string[], covered: string[][]}}
 *   rows/columns in document order; covered is a list of [rowId, colRole, coveringId].
 */
export function canonicalizeMatrixCsv(csvText, matrixName) {
  const rows = parseCsv(csvText);
  if (rows.length === 0) throw new Error(`matrix ${matrixName}: empty CSV`);
  const header = rows[0];
  const columns = header.slice(2);
  const rowIds = [];
  const covered = [];
  for (const row of rows.slice(1)) {
    const rowId = (row[0] || "").trim();
    if (!rowId || rowId.startsWith("Total")) continue;
    rowIds.push(rowId);
    columns.forEach((col, i) => {
      const covering = extractCoveringId(row[2 + i]);
      if (covering) covered.push([rowId, col, covering]);
    });
  }
  return { name: matrixName, rows: rowIds, columns, covered };
}
