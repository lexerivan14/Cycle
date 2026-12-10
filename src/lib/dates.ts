// Date helpers that work on local calendar days as 'YYYY-MM-DD' strings.
// Never use toISOString for "today": it returns the UTC date.

export type DateKey = string;

export function toKey(d: Date): DateKey {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Parse 'YYYY-MM-DD' as a local date (new Date('YYYY-MM-DD') would be UTC). */
export function fromKey(k: DateKey): Date {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function todayKey(): DateKey {
  return toKey(new Date());
}

export function addDays(k: DateKey, n: number): DateKey {
  const d = fromKey(k);
  d.setDate(d.getDate() + n);
  return toKey(d);
}

/** Whole days from a to b (b - a). Uses noon to avoid DST off-by-one. */
export function diffDays(a: DateKey, b: DateKey): number {
  const da = fromKey(a);
  const db = fromKey(b);
  da.setHours(12);
  db.setHours(12);
  return Math.round((db.getTime() - da.getTime()) / 86_400_000);
}

export function formatShort(k: DateKey): string {
  return fromKey(k).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function formatLong(k: DateKey): string {
  return fromKey(k).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
}
