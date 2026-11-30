import { HOW, type Ticket } from './shapes';
import { dollars, num, owing } from './reckon';
import { longDay, moment } from './calendar';

// An order goes through four stages, drawn as a track across the top of the
// order page. A stage is reached, half reached (a deposit), still ahead, or
// will now never be reached (declined, cancelled, refunded).
export type Reach = 'reached' | 'half' | 'ahead' | 'never';
export type Stage = { name: string; reach: Reach };

export type Journey = {
  stages: Stage[];
  // One sentence for where the order stands, under the track.
  where: string;
};

export function journeyOf(t: Ticket): Journey {
  const asked: Stage = { name: 'Asked', reach: 'reached' };
  const came = t.source === 'manual' ? 'Written in by you' : 'From the website';

  if (t.status === 'declined' || t.status === 'cancelled') {
    const word = t.status === 'declined' ? 'Declined' : 'Cancelled';
    return {
      stages: [asked, { name: word, reach: 'never' }],
      where:
        t.status === 'declined'
          ? `${came}, ${moment(t.created_at)}. Declined, and they were told.`
          : `${came}, ${moment(t.created_at)}. Cancelled; it stays in the book.`,
    };
  }

  const answered: Stage = { name: 'Accepted', reach: t.status === 'pending' ? 'ahead' : 'reached' };

  const paidSoFar = num(t.paid_amount);
  const left = owing(t);
  let paid: Stage;
  if (t.payment_status === 'paid') paid = { name: 'Paid', reach: 'reached' };
  else if (t.payment_status === 'refunded') paid = { name: 'Refunded', reach: 'never' };
  else if (paidSoFar > 0) paid = { name: 'Deposit', reach: 'half' };
  else paid = { name: 'Paid', reach: 'ahead' };

  const handed: Stage = { name: 'Done', reach: t.status === 'completed' ? 'reached' : 'ahead' };

  const when = `${longDay(t.needed_date)}, ${HOW[t.fulfillment].short.toLowerCase()}`;
  let where: string;
  if (t.status === 'pending') where = `${came}, ${moment(t.created_at)}. It is waiting for your answer.`;
  else if (t.status === 'completed') where = `Handed over: ${when}.`;
  else if (t.payment_status === 'refunded') where = `${dollars(paidSoFar)} went back to them. Wanted ${when}.`;
  else if (t.amount === null) where = `Accepted, with no total set yet. Wanted ${when}.`;
  else if (left !== null && left > 0)
    where = `${dollars(paidSoFar)} of ${dollars(t.amount)} paid, ${dollars(left)} to come. Wanted ${when}.`;
  else where = `Paid in full. Wanted ${when}.`;

  return { stages: [asked, answered, paid, handed], where };
}

// The one thing the order wants from her next, or null when it wants
// nothing: settled and handed over, or closed.
export type Move = 'answer' | 'collect' | 'handOver';

export function nextMove(t: Ticket): Move | null {
  if (t.status === 'pending') return 'answer';
  if (t.status !== 'accepted') return null;
  const left = owing(t);
  return left !== null && left > 0 ? 'collect' : 'handOver';
}
