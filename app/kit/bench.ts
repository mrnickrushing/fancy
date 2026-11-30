import type { Line, Ticket } from './shapes';

export type OnTheBench = {
  // A line of that bake, kept so its photograph is found like any other's.
  line: Line;
  count: number;
  day: string;
  today: boolean;
};

// The bake most wanted on the next day there is anything to make: the
// photograph and the headline on the first page. Worked out, never picked,
// so the page says something true without her setting it each morning.
//
// Orders still waiting for an answer count, because that day is the one she
// is about to be asked about. Declined, cancelled and handed-over ones do not.
export function onTheBench(book: Ticket[], today: string): OnTheBench | null {
  const ahead = book.filter(
    (t) => (t.status === 'pending' || t.status === 'accepted') && t.needed_date.slice(0, 10) >= today,
  );
  if (!ahead.length) return null;

  const day = ahead.map((t) => t.needed_date.slice(0, 10)).sort()[0];
  const counts = new Map<string, OnTheBench>();
  for (const t of ahead) {
    if (t.needed_date.slice(0, 10) !== day) continue;
    for (const line of t.items) {
      const seen = counts.get(line.name);
      if (seen) seen.count += line.quantity;
      else counts.set(line.name, { line, count: line.quantity, day, today: day === today });
    }
  }
  // Ties go to the name, so two equal bakes do not swap places on refresh.
  const ranked = [...counts.values()].sort((a, b) => b.count - a.count || a.line.name.localeCompare(b.line.name));
  return ranked[0] ?? null;
}
