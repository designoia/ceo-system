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

export async function sheetsFetch(token: string, path: string, init?: RequestInit, sheetId: string = SHEET_ID) {
  const r = await fetch(`${API}/${sheetId}${path}`, {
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

export type SheetsErrorCode = 'reconnect' | 'api_disabled' | 'no_access' | 'error';

/** Turn a Sheets API failure into an honest message. Only a real auth/scope problem asks to reconnect. */
export function errorResponse(err: unknown) {
  const e = err as { status?: number; message?: string };
  const msg = e.message || 'Something went wrong';
  const lower = msg.toLowerCase();
  let code: SheetsErrorCode = 'error';
  let status = 500;
  let message = msg;
  // A refresh token Google no longer accepts (revoked, or expired: apps in "Testing" mode lose it after 7 days).
  const deadGrant = lower.includes('invalid_grant') || lower.includes('failed to refresh token');
  if (e.status === 401 || deadGrant || lower.includes('insufficient authentication scopes') || lower.includes('scope')) {
    code = 'reconnect'; status = 401;
    message = deadGrant
      ? 'Your Google sign-in has expired. Reconnect Google to continue.'
      : 'Google needs to be reconnected so it can use Google Sheets.';
  } else if (lower.includes('has not been used') || lower.includes('is disabled') || lower.includes('api has not')) {
    code = 'api_disabled'; status = 503;
    message = 'The Google Sheets API is not enabled in the Google Cloud project. Enable it, then try again.';
  } else if (e.status === 403 || e.status === 404) {
    code = 'no_access'; status = 403;
    message = 'The signed-in Google account cannot open this Google Sheet. Sign in with the account that has access to it.';
  }
  const res = NextResponse.json({ error: message, code, needsReconnect: code === 'reconnect', detail: msg }, { status });
  // Forget the dead tokens so every screen asks to reconnect instead of retrying them.
  if (deadGrant) {
    res.cookies.delete('ceo_google_access_token');
    res.cookies.delete('ceo_google_refresh_token');
  }
  return res;
}

/**
 * Run a Sheets call with the signed-in user's token. If the token was rejected (expired/revoked),
 * refresh it once from the refresh cookie and retry.
 */
export async function runSheets<T>(req: NextRequest, fn: (token: string) => Promise<T>, ok: (v: T) => NextResponse) {
  try {
    const auth = await getToken(req);
    if (!auth) {
      return NextResponse.json({ error: 'Google is not connected on this device.', code: 'reconnect', needsReconnect: true }, { status: 401 });
    }
    try {
      return withCookie(ok(await fn(auth.token)), auth.refreshed);
    } catch (err) {
      const refresh = req.cookies.get('ceo_google_refresh_token')?.value;
      if ((err as { status?: number }).status === 401 && refresh && !auth.refreshed) {
        const t = await refreshAccessToken(refresh);
        const fresh = { token: t.access_token, maxAge: t.expires_in || 3600 };
        return withCookie(ok(await fn(fresh.token)), fresh);
      }
      throw err;
    }
  } catch (err) {
    return errorResponse(err);
  }
}
