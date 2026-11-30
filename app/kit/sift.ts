import type { Ticket, TicketState } from './shapes';

export type Shelving = 'all' | TicketState;
export type Arrange = 'soonest' | 'newest' | 'surname';

export const SHELVINGS: { key: Shelving; word: string }[] = [
  { key: 'all', word: 'All' },
  { key: 'pending', word: 'Waiting' },
  { key: 'accepted', word: 'Accepted' },
  { key: 'completed', word: 'Handed over' },
  { key: 'declined', word: 'Declined' },
  { key: 'cancelled', word: 'Cancelled' },
];

export const ARRANGEMENTS: { key: Arrange; word: string }[] = [
  { key: 'soonest', word: 'Soonest wanted' },
  { key: 'newest', word: 'Newest in' },
  { key: 'surname', word: 'Surname' },
];

// Everything a search can match on an order: who, how to reach them, the
// note, and what they asked for, so "sourdough" finds the sourdough orders.
function words(t: Ticket): string {
  return [t.first_name, t.last_name, t.email, t.phone, t.notes, ...t.items.map((l) => l.name)]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

export function sift(book: Ticket[], shelf: Shelving, search: string, arrange: Arrange): Ticket[] {
  const q = search.trim().toLowerCase();
  const kept = book.filter((t) => (shelf === 'all' || t.status === shelf) && (!q || words(t).includes(q)));
  const by: Record<Arrange, (a: Ticket, b: Ticket) => number> = {
    soonest: (a, b) => a.needed_date.localeCompare(b.needed_date) || a.id - b.id,
    newest: (a, b) => b.created_at.localeCompare(a.created_at),
    surname: (a, b) =>
      a.last_name.localeCompare(b.last_name) || a.first_name.localeCompare(b.first_name),
  };
  return kept.sort(by[arrange]);
}

export function countOn(book: Ticket[], shelf: Shelving): number {
  return shelf === 'all' ? book.length : book.filter((t) => t.status === shelf).length;
}
