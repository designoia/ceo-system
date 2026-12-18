import { NextRequest, NextResponse } from 'next/server';
import { TAB, colLetter, readTab, runSheets, sheetsFetch } from '@/lib/for-claude/sheet';

export const dynamic = 'force-dynamic';

const ALLOWED = ['Approve', 'Reject', 'Change needed'];

/** Write Approve / Reject / Change needed into the "Mohit's decision" cell of a row. */
export async function POST(req: NextRequest) {
  const { row, decision } = await req.json().catch(() => ({}));
  if (!Number.isInteger(row) || row < 2) return NextResponse.json({ error: 'Bad row' }, { status: 400 });
  if (!ALLOWED.includes(decision)) return NextResponse.json({ error: 'Bad decision' }, { status: 400 });
  return runSheets(
    req,
    async (token) => {
      const { cols } = await readTab(token);
      if (cols.decision < 0) throw Object.assign(new Error("No \"Mohit's decision\" column found"), { status: 500 });
      await sheetsFetch(token, `/values/${encodeURIComponent(`'${TAB}'!${colLetter(cols.decision)}${row}`)}?valueInputOption=USER_ENTERED`, {
        method: 'PUT',
        body: JSON.stringify({ values: [[decision]] }),
      });
    },
    () => NextResponse.json({ ok: true }),
  );
}
