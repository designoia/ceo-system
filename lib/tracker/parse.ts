/** Turns a "rows = items, columns = dates" sheet into a clean grid. Tolerant of date formats. */
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const pad = (n: number) => String(n).padStart(2, '0');
const iso = (y: number, m: number, d: number) => {
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d ? `${y}-${pad(m)}-${pad(d)}` : null;
};

/** Parse one header cell as a date. Day-first (dd/mm) like India. A missing year means the year nearest to `today`. */
export function parseSheetDate(raw: string, today: string): string | null {
  const s = (raw ?? '').toString().trim().replace(/\s+/g, ' ');
  if (!s) return null;
  const [ty, tm, td] = today.split('-').map(Number);
  const todayMs = Date.UTC(ty, tm - 1, td);
  const withYear = (m: number, d: number) => {
    let best: string | null = null;
    let bestDiff = Infinity;
    for (const y of [ty - 1, ty, ty + 1]) {
      const c = iso(y, m, d);
      if (!c) continue;
      const diff = Math.abs(Date.parse(c) - todayMs);
      if (diff < bestDiff) { best = c; bestDiff = diff; }
    }
    return best;
  };
  const fullYear = (y: number) => (y < 100 ? 2000 + y : y);
  let m: RegExpExecArray | null;
  if ((m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(s))) return iso(+m[1], +m[2], +m[3]);
  if ((m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/.exec(s))) return iso(fullYear(+m[3]), +m[2], +m[1]);
  if ((m = /^(\d{1,2})[-/.](\d{1,2})$/.exec(s))) return withYear(+m[2], +m[1]);
  if ((m = /^(?:[A-Za-z]{3,9},? )?(\d{1,2})(?:st|nd|rd|th)?[ -]([A-Za-z]{3,9})(?:,? (\d{2,4}))?$/.exec(s))) {
    const mi = MONTHS.indexOf(m[2].slice(0, 3).toLowerCase());
    if (mi < 0) return null;
    return m[3] ? iso(fullYear(+m[3]), mi + 1, +m[1]) : withYear(mi + 1, +m[1]);
  }
  if ((m = /^([A-Za-z]{3,9}) (\d{1,2})(?:st|nd|rd|th)?(?:,? (\d{2,4}))?$/.exec(s))) {
    const mi = MONTHS.indexOf(m[1].slice(0, 3).toLowerCase());
    if (mi < 0) return null;
    return m[3] ? iso(fullYear(+m[3]), mi + 1, +m[2]) : withYear(mi + 1, +m[2]);
  }
  return null;
}

export interface ParsedGrid {
  /** Dates found in the header, oldest → newest. */
  dates: string[];
  rows: { name: string; cells: Record<string, string> }[];
}

export function parseGrid(values: string[][], today: string): ParsedGrid {
  // Header row = the first of the top 6 rows with at least 3 date-looking cells.
  let headerIdx = -1;
  for (let i = 0; i < Math.min(6, values.length); i++) {
    if ((values[i] ?? []).filter((c) => parseSheetDate(c, today)).length >= 3) { headerIdx = i; break; }
  }
  if (headerIdx < 0) return { dates: [], rows: [] };
  const header = values[headerIdx];
  const dateCols: { col: number; date: string }[] = [];
  header.forEach((c, col) => {
    const d = parseSheetDate(c, today);
    if (d) dateCols.push({ col, date: d });
  });
  const firstDateCol = Math.min(...dateCols.map((d) => d.col));
  const labelCol = firstDateCol > 0 ? 0 : -1;
  const rows = values
    .slice(headerIdx + 1)
    .map((r) => ({
      name: labelCol >= 0 ? (r[labelCol] ?? '').toString().trim() : '',
      cells: Object.fromEntries(dateCols.map(({ col, date }) => [date, (r[col] ?? '').toString().trim()])),
    }))
    .filter((r) => r.name);
  const dates = Array.from(new Set(dateCols.map((d) => d.date))).sort();
  return { dates, rows };
}
