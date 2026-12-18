export const CLAUDE_NAMES = ['Designoia', 'CEO OS', 'COL'] as const;
export type ClaudeName = (typeof CLAUDE_NAMES)[number];

export interface GiveResult {
  ok: boolean;
  error?: string;
  needsReconnect?: boolean;
}

/** Adds a row to the "For Claude" tab (Status = New). */
export async function giveToClaudeRequest(task: string, claude: ClaudeName, date: string): Promise<GiveResult> {
  try {
    const res = await fetch('/api/for-claude', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ task, claude, date }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: data.error || 'Could not add to the sheet', needsReconnect: !!data.needsReconnect };
    return { ok: true };
  } catch {
    return { ok: false, error: 'Network problem — try again' };
  }
}
