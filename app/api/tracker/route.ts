import { NextRequest, NextResponse } from 'next/server';
import { runSheets, sheetsFetch } from '@/lib/for-claude/sheet';
import { trackerById } from '@/lib/tracker/config';
import { parseGrid } from '@/lib/tracker/parse';

export const dynamic = 'force-dynamic';

/** Read-only: one tracker's grid from its Google Sheet. Only trackers listed in the config can be read. */
export async function GET(req: NextRequest) {
  const t = trackerById(req.nextUrl.searchParams.get('id') ?? '');
  if (!t || t.kind !== 'sheet') return NextResponse.json({ error: 'Unknown tracker' }, { status: 404 });
  const today = req.nextUrl.searchParams.get('today') || new Date().toISOString().slice(0, 10);
  return runSheets(
    req,
    async (token) => {
      const data = await sheetsFetch(
        token,
        `/values/${encodeURIComponent(`'${t.tab}'!A1:ZZ500`)}?valueRenderOption=FORMATTED_VALUE`,
        undefined,
        t.sheetId,
      );
      return parseGrid((data.values as string[][]) || [], /^\d{4}-\d{2}-\d{2}$/.test(today) ? today : new Date().toISOString().slice(0, 10));
    },
    (grid) => NextResponse.json({ ...grid, dates: grid.dates.slice(-31) }),
  );
}
