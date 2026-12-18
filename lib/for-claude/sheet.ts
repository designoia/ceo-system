import { NextRequest, NextResponse } from 'next/server';
import { refreshAccessToken } from '@/lib/integrations/google/auth';

export const SHEET_ID = '1tjL6EAK6OmwF1R2cpNLHMbyY1cH52T5GhmO0cWMqUfg';
export const TAB = 'For Claude';
export const CLAUDES = ['Designoia', 'CEO OS', 'COL'] as const;
const API = 'https://sheets.googleapis.com/v4/spreadsheets';

/** Column letter for a 0-based index (A..Z is plenty here). */
export const colLetter = (i: number) => String.fromCharCode(65 + i);

export interface ForClaudeRow {
  row: number; // 1-based sheet row
  dateAdded: string;
  task: string;
  whichClaude: string;
  status: string;
  approvalNeeded: string;
  whatToApprove: string;
  decision: string;
  whatsLeft: string;
}

/** Access token from the sign-in cookies; refreshes silently when it has expired. */
export async function getToken(req: NextRequest): Promise<{ token: string; refreshed?: { token: string; maxAge: number } } | null> {
  const access = req.cookies.get('ceo_google_access_token')?.value;
  if (access) return { token: access };
  const refresh = req.cookies.get('ceo_google_refresh_token')?.value;
  if (!refresh) return null;
  const t = await refreshAccessToken(refresh);
  return { token: t.access_token, refreshed: { token: t.access_token, maxAge: t.expires_in || 3600 } };
}

export function withCookie(res: NextResponse, refreshed?: { token: string; maxAge: number }) {
  if (refreshed) {
    res.cookies.set('ceo_google_access_token', refreshed.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: refreshed.maxAge,
    });
  }
  return res;
}

export async function sheetsFetch(token: string, path: string, init?: RequestInit) {
  const r = await fetch(`${API}/${SHEET_ID}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(init?.headers || {}) },
  });
  const text = await r.text();
  let json: any = {};
  try { json = text ? JSON.parse(text) : {}; } catch { /* keep empty */ }
  if (!r.ok) {
    const err: any = new Error(json?.error?.message || `Sheets API ${r.status}`);
    err.status = r.status;
    throw err;
  }
  return json;
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Read the tab and map columns by header name, so reordering columns keeps working. */
export async function readTab(token: string) {
  const data = await sheetsFetch(token, `/values/${encodeURIComponent(`'${TAB}'!A1:Z`)}`);
  const values: string[][] = data.values || [];
  const headers = (values[0] || []).map(norm);
  const idx = (name: string) => headers.indexOf(norm(name));
  const cols = {
    dateAdded: idx('Date added'),
    task: idx('Task'),
    whichClaude: idx('Which Claude'),
    status: idx('Status'),
    approvalNeeded: idx('Approval needed?'),
    whatToApprove: idx('What to approve'),
    decision: idx("Mohit's decision"),
    whatsLeft: idx("What's left"),
  };
  const get = (r: string[], i: number) => (i >= 0 ? (r[i] ?? '').toString().trim() : '');
  const rows: ForClaudeRow[] = values.slice(1).map((r, n) => ({
    row: n + 2,
    dateAdded: get(r, cols.dateAdded),
    task: get(r, cols.task),
    whichClaude: get(r, cols.whichClaude),
    status: get(r, cols.status),
    approvalNeeded: get(r, cols.approvalNeeded),
    whatToApprove: get(r, cols.whatToApprove),
    decision: get(r, cols.decision),
    whatsLeft: get(r, cols.whatsLeft),
  })).filter((r) => r.task || r.whatToApprove);
  return { rows, cols, headerCount: headers.length };
}

export function errorResponse(err: unknown) {
  const e = err as { status?: number; message?: string };
  const status = e.status === 401 || e.status === 403 ? 401 : 500;
  return NextResponse.json({ error: e.message || 'Something went wrong', needsReconnect: status === 401 }, { status });
}
