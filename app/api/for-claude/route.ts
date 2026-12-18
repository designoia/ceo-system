import { NextRequest, NextResponse } from 'next/server';
import { CLAUDES, TAB, colLetter, errorResponse, getToken, readTab, sheetsFetch, withCookie } from '@/lib/for-claude/sheet';

export const dynamic = 'force-dynamic';

/** Home screen data: rows needing approval + rows left to do. */
export async function GET(req: NextRequest) {
  try {
    const auth = await getToken(req);
    if (!auth) return NextResponse.json({ error: 'Not signed in to Google', needsReconnect: true }, { status: 401 });
    const { rows } = await readTab(auth.token);
    const isYes = (s: string) => s.trim().toLowerCase() === 'yes';
    const needsApproval = rows.filter((r) => isYes(r.approvalNeeded) && !r.decision);
    const leftToDo = rows.filter((r) => r.status.toLowerCase() !== 'done');
    return withCookie(NextResponse.json({ needsApproval, leftToDo }), auth.refreshed);
  } catch (err) {
    return errorResponse(err);
  }
}

/** "Give to Claude": append a row (Date added, Task, Which Claude, Status = New). */
export async function POST(req: NextRequest) {
  try {
    const auth = await getToken(req);
    if (!auth) return NextResponse.json({ error: 'Not signed in to Google', needsReconnect: true }, { status: 401 });
    const { task, claude, date } = await req.json();
    if (!task || typeof task !== 'string') return NextResponse.json({ error: 'Task is required' }, { status: 400 });
    if (!CLAUDES.includes(claude)) return NextResponse.json({ error: 'Pick Designoia, CEO OS or COL' }, { status: 400 });
    const { cols } = await readTab(auth.token);
    const width = Math.max(...Object.values(cols), 3) + 1;
    const row: string[] = Array(width).fill('');
    if (cols.dateAdded >= 0) row[cols.dateAdded] = typeof date === 'string' && date ? date : new Date().toISOString().slice(0, 10);
    if (cols.task >= 0) row[cols.task] = task.slice(0, 2000);
    if (cols.whichClaude >= 0) row[cols.whichClaude] = claude;
    if (cols.status >= 0) row[cols.status] = 'New';
    await sheetsFetch(auth.token, `/values/${encodeURIComponent(`'${TAB}'!A:${colLetter(width - 1)}`)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`, {
      method: 'POST',
      body: JSON.stringify({ values: [row] }),
    });
    return withCookie(NextResponse.json({ ok: true }), auth.refreshed);
  } catch (err) {
    return errorResponse(err);
  }
}
