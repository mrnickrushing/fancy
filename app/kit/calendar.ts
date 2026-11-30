// Order dates are bakery days, not instants. "2026-09-16" read as UTC
// midnight would be the 15th in Oregon, so a day is always read at noon.
export function dayOf(value: string | Date): Date {
  if (value instanceof Date) return value;
  return new Date(`${String(value).slice(0, 10)}T12:00:00`);
}

export function isoOf(d: Date): string {
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function todayIso(): string {
  return isoOf(new Date());
}

export function addDays(iso: string, n: number): string {
  const d = dayOf(iso);
  d.setDate(d.getDate() + n);
  return isoOf(d);
}

// Whole days from one bakery day to another; negative when it has passed.
export function daysFrom(fromIso: string, toIso: string): number {
  return Math.round((dayOf(toIso).getTime() - dayOf(fromIso).getTime()) / 86400000);
}

// "Wed, Sep 16, 2026"
export function longDay(value: string | Date | null | undefined): string {
  if (!value) return '—';
  return dayOf(value).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

// "Sep 16"
export function shortDay(value: string | Date): string {
  return dayOf(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// "WED", "SEP", "16" for the date stub on an order row.
export function stubOf(value: string): { weekday: string; month: string; day: string } {
  const d = dayOf(value);
  return {
    weekday: d.toLocaleDateString('en-US', { weekday: 'short' }),
    month: d.toLocaleDateString('en-US', { month: 'short' }),
    day: String(d.getDate()),
  };
}

// A real moment (when an order came in), shown in the phone's own zone.
export function moment(value: string | null | undefined): string {
  if (!value) return '—';
  return new Date(value).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit',
  });
}

// "In 3 days", "Tomorrow", "Today", "2 days ago".
export function howSoon(fromIso: string, toIso: string): string {
  const n = daysFrom(fromIso, toIso);
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  if (n === -1) return 'Yesterday';
  return n > 0 ? `In ${n} days` : `${-n} days ago`;
}

// Wednesday and Saturday, the days the stall is at the market.
export const MARKET_WEEKDAYS = [3, 6];

type Span = { start_date: string; end_date: string };

export function isClosed(iso: string, spans: Span[]): boolean {
  return spans.some((s) => iso >= s.start_date.slice(0, 10) && iso <= s.end_date.slice(0, 10));
}

// The soonest day she can promise anything, given the notice she asks for.
export function soonest(today: string, noticeDays: number): string {
  return addDays(today, Math.max(0, Math.floor(noticeDays)));
}

// The next market days she could promise: past the notice, and not in a
// stretch she has closed. Offered first on the write-in page, never enforced.
export function nextMarkets(today: string, noticeDays: number, spans: Span[] = [], want = 2): string[] {
  const found: string[] = [];
  let day = soonest(today, noticeDays);
  for (let tries = 0; tries < 120 && found.length < want; tries += 1) {
    if (MARKET_WEEKDAYS.includes(dayOf(day).getDay()) && !isClosed(day, spans)) found.push(day);
    day = addDays(day, 1);
  }
  return found;
}

const WORDS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

// Small counts in words, the way she would say them: "three days' notice".
export function inWords(n: number): string {
  return Number.isInteger(n) && n >= 1 && n <= WORDS.length ? WORDS[n - 1] : String(n);
}
