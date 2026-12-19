import { NextRequest, NextResponse } from 'next/server';
import { CLAUDES, TAB, colLetter, readTab, runSheets, sheetsFetch } from '@/lib/for-claude/sheet';

export const dynamic = 'force-dynamic';

/** Home screen data: rows needing approval + rows left to do. */
export async function GET(req: NextRequest) {
  const isYes = (s: string) => s.trim().toLowerCase() === 'yes';
  return runSheets(
    req,
    async (token) => (await readTab(token)).rows,
    (rows) =>
      NextResponse.json({
        needsApproval: rows.filter((r) => isYes(r.approvalNeeded) && !r.decision),
        leftToDo: rows.filter((r) => r.status.toLowerCase() !== 'done'),
        all: rows,
      }),
  );
}

/** "Give to Claude": append a row (Date added, Task, Which Claude, Status = New). */
export async function POST(req: NextRequest) {
  const { task, claude, date, unique } = await req.json().catch(() => ({}));
  if (!task || typeof task !== 'string') return NextResponse.json({ error: 'Task is required' }, { status: 400 });
  if (!CLAUDES.includes(claude)) return NextResponse.json({ error: 'Pick Designoia, CEO OS or COL' }, { status: 400 });
  return runSheets(
    req,
    async (token) => {
      const { cols, rows } = await readTab(token);
      // Repeating tasks: never a second row for the same task + date.
      if (unique && rows.some((r) => r.task === task)) return { duplicate: true };
      const width = Math.max(...Object.values(cols), 3) + 1;
      const row: string[] = Array(width).fill('');
      if (cols.dateAdded >= 0) row[cols.dateAdded] = typeof date === 'string' && date ? date : new Date().toISOString().slice(0, 10);
      if (cols.task >= 0) row[cols.task] = task.slice(0, 2000);
      if (cols.whichClaude >= 0) row[cols.whichClaude] = claude;
      if (cols.status >= 0) row[cols.status] = 'New';
      await sheetsFetch(token, `/values/${encodeURIComponent(`'${TAB}'!A:${colLetter(width - 1)}`)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`, {
        method: 'POST',
        body: JSON.stringify({ values: [row] }),
      });
      return { duplicate: false };
    },
    (r) => NextResponse.json({ ok: true, duplicate: !!(r as { duplicate?: boolean })?.duplicate }),
  );
}
