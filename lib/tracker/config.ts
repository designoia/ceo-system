/**
 * Trackers shown on the Tracker screen. To add one, add an entry here: name, sheet id, tab,
 * and what each cell value means (green / yellow / red / grey). Nothing else needs to change.
 */
export type TrackerColor = 'green' | 'yellow' | 'red' | 'grey';

export interface SheetTracker {
  kind: 'sheet';
  id: string;
  name: string;
  sheetId: string;
  tab: string;
  /** Cell text (case-insensitive) → colour. */
  valueMap: Record<string, TrackerColor>;
  /** Colours that count as a problem for "only problems". */
  problemColors: TrackerColor[];
  /** Counts toward the red badge on the Tracker nav item. */
  badge: boolean;
  /** Text shown in the legend. */
  legend: Partial<Record<TrackerColor, string>>;
}

export interface HabitsTracker {
  kind: 'habits';
  id: string;
  name: string;
}

export type TrackerConfig = SheetTracker | HabitsTracker;

export const TRACKERS: TrackerConfig[] = [
  {
    kind: 'sheet',
    id: 'automations',
    name: 'Automations',
    sheetId: '11bvfzZPRwapgQ7BsHdT-eqeeosWHL8iOJXbR4-2Mw4U',
    tab: 'Daily Grid',
    valueMap: { OK: 'green', FIX: 'red', PAUSED: 'grey' },
    problemColors: ['red'],
    badge: true,
    legend: { green: 'OK', red: 'FIX', grey: 'PAUSED' },
  },
  {
    kind: 'sheet',
    id: 'seo',
    name: 'SEO and systems',
    sheetId: '1RNJrwJk5KzbXazcEsz_WPHQyRr2vwtBLWfL_emhYRWg',
    tab: 'Summary',
    valueMap: { G: 'green', Y: 'yellow', R: 'red' },
    problemColors: ['red', 'yellow'],
    badge: true,
    legend: { green: 'G', yellow: 'Y', red: 'R' },
  },
  { kind: 'habits', id: 'habits', name: 'My habits' },
];

export const sheetTrackers = () => TRACKERS.filter((t): t is SheetTracker => t.kind === 'sheet');
export const trackerById = (id: string) => TRACKERS.find((t) => t.id === id);
export const openSheetUrl = (t: SheetTracker) => `https://docs.google.com/spreadsheets/d/${t.sheetId}/edit`;

export function colorOf(t: SheetTracker, raw: string | undefined): TrackerColor | 'none' {
  const v = (raw ?? '').trim().toUpperCase();
  if (!v) return 'none';
  return t.valueMap[v] ?? t.valueMap[Object.keys(t.valueMap).find((k) => k.toUpperCase() === v) ?? ''] ?? 'none';
}
