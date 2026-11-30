import type { Bake, Ticket } from './shapes';

type Money = number | string | null | undefined;

// A number from whatever the server sent, or 0 when there is none.
export function num(v: Money): number {
  const n = Number(v);
  return v === null || v === undefined || v === '' || !Number.isFinite(n) ? 0 : n;
}

// "$12.50", or a dash when there is no figure at all. An unpriced bake is
// "—", not "$0.00": it has no price yet, which is not the same as free.
export function dollars(v: Money): string {
  if (v === null || v === undefined || v === '') return '—';
  const n = Number(v);
  return Number.isFinite(n) ? `$${n.toFixed(2)}` : '—';
}

// Read a figure she typed: "$12", "12.5", " 12 ". null for an empty box;
// NaN for something that is not a figure.
export function readFigure(text: string): number | null {
  const t = text.trim().replace(/^\$\s*/, '');
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? n : NaN;
}

// What is left to pay, or null when there is nothing to owe against yet:
// an order with no total is unpriced, not settled.
export function owing(t: Pick<Ticket, 'amount' | 'paid_amount' | 'payment_status'>): number | null {
  if (t.payment_status === 'paid') return 0;
  if (t.amount === null || t.amount === '') return null;
  const total = num(t.amount);
  if (total <= 0) return null;
  return Math.max(0, total - num(t.paid_amount));
}

// The lines at the prices they were sold at, before shipping. null when not
// one line has a price, because a quote-on-request order has no sum.
export function linesTotal(t: Pick<Ticket, 'items'>): number | null {
  const priced = t.items.filter((l) => l.unit_price !== null);
  if (!priced.length) return null;
  return priced.reduce((sum, l) => sum + num(l.unit_price) * l.quantity, 0);
}

export function pieces(t: Pick<Ticket, 'items'>): number {
  return t.items.reduce((n, l) => n + l.quantity, 0);
}

// "3 loaves" style counts read better as plain words on a phone.
export function piecesWord(n: number): string {
  return `${n} ${n === 1 ? 'piece' : 'pieces'}`;
}

// A basket on the write-in page: bake id to how many.
export function basketTotal(basket: Record<number, number>, fare: Bake[]): number {
  let sum = 0;
  for (const [id, qty] of Object.entries(basket)) {
    const bake = fare.find((b) => b.id === Number(id));
    if (bake?.price != null && qty > 0) sum += num(bake.price) * qty;
  }
  return sum;
}

export function starsOf(rating: number): string {
  const full = Math.max(0, Math.min(5, Math.round(rating)));
  return '★'.repeat(full) + '☆'.repeat(5 - full);
}
