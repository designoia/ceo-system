import { NextRequest, NextResponse } from 'next/server';
import { TAB, colLetter, errorResponse, getToken, readTab, sheetsFetch, withCookie } from '@/lib/for-claude/sheet';

export const dynamic = 'force-dynamic';

const ALLOWED = ['Approve', 'Reject', 'Change needed'];

/** Write Approve / Reject / Change needed into the "Mohit's decision" cell of a row. */
export async function POST(req: NextRequest) {
  try {
    const auth = await getToken(req);
    if (!auth) return NextResponse.json({ error: 'Not signed in to Google', needsReconnect: true }, { status: 401 });
    const { row, decision } = await req.json();
    if (!Number.isInteger(row) || row < 2) return NextResponse.json({ error: 'Bad row' }, { status: 400 });
    if (!ALLOWED.includes(decision)) return NextResponse.json({ error: 'Bad decision' }, { status: 400 });
    const { cols } = await readTab(auth.token);
    if (cols.decision < 0) return NextResponse.json({ error: "No \"Mohit's decision\" column found" }, { status: 500 });
    await sheetsFetch(auth.token, `/values/${encodeURIComponent(`'${TAB}'!${colLetter(cols.decision)}${row}`)}?valueInputOption=USER_ENTERED`, {
      method: 'PUT',
      body: JSON.stringify({ values: [[decision]] }),
    });
    return withCookie(NextResponse.json({ ok: true }), auth.refreshed);
  } catch (err) {
    return errorResponse(err);
  }
}
