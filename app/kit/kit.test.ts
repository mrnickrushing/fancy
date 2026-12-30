import { describe, expect, it } from 'vitest';
import { toBase64 } from './b64';
import { basketTotal, dollars, linesTotal, num, owing, pieces, readFigure, starsOf } from './reckon';
import {
  addDays, daysFrom, dayOf, howSoon, inWords, isClosed, isoOf, nextMarkets, soonest,
} from './calendar';
import { journeyOf, nextMove } from './journey';
import { onTheBench } from './bench';
import { countOn, sift } from './sift';
import { isBehind } from './edition';
import type { Bake, Line, Ticket } from './shapes';

let nextLine = 1;
function line(name: string, quantity = 1, unit_price: string | null = '10.00', menu_item_id: number | null = null): Line {
  return { id: nextLine++, name, quantity, unit_price, menu_item_id };
}

function ticket(over: Partial<Ticket> = {}): Ticket {
  return {
    id: 1,
    first_name: 'Rosa',
    last_name: 'Vale',
    email: 'rosa@example.com',
    phone: null,
    fulfillment: 'pickup',
    needed_date: '2026-12-02',
    address: null,
    notes: null,
    status: 'accepted',
    amount: '20.00',
    payment_status: 'unpaid',
    paid_amount: '0',
    shipping_fee: '0',
    is_gift: false,
    source: 'web',
    respond_token: 't',
    created_at: '2026-11-20T18:00:00Z',
    items: [line('Rosemary', 2)],
    payments: [],
    ...over,
  };
}

describe('toBase64', () => {
  it('encodes the UTF-8 bytes, padded, as base64 does', () => {
    const known: [string, string][] = [
      ['', ''],
      ['a', 'YQ=='],
      ['ab', 'YWI='],
      ['abc', 'YWJj'],
      ['amanda:hunter2', 'YW1hbmRhOmh1bnRlcjI='],
      ['café:pässwörd', 'Y2Fmw6k6cMOkc3N3w7ZyZA=='],
      ['emoji🍞:x', 'ZW1vamnwn42eOng='],
    ];
    for (const [plain, coded] of known) expect(toBase64(plain)).toBe(coded);
  });
});

describe('reckon', () => {
  it('reads money that arrives as text', () => {
    expect(num('12.50')).toBe(12.5);
    expect(num(null)).toBe(0);
    expect(num('')).toBe(0);
    expect(num('x')).toBe(0);
  });

  it('shows a dash, not $0.00, when there is no figure', () => {
    expect(dollars('7')).toBe('$7.00');
    expect(dollars(null)).toBe('—');
    expect(dollars('')).toBe('—');
    expect(dollars(0)).toBe('$0.00');
  });

  it('reads what she types into a money box', () => {
    expect(readFigure(' $12 ')).toBe(12);
    expect(readFigure('')).toBeNull();
    expect(readFigure('lots')).toBeNaN();
    expect(readFigure('-3')).toBeNaN();
  });

  it('says nothing is owed on an unpriced order, rather than zero', () => {
    expect(owing({ amount: null, paid_amount: '0', payment_status: 'unpaid' })).toBeNull();
    expect(owing({ amount: '30', paid_amount: '10', payment_status: 'deposit_paid' })).toBe(20);
    expect(owing({ amount: '30', paid_amount: '40', payment_status: 'deposit_paid' })).toBe(0);
    expect(owing({ amount: '30', paid_amount: '0', payment_status: 'paid' })).toBe(0);
  });

  it('adds up only the priced lines', () => {
    expect(linesTotal({ items: [line('A', 2, '5'), line('B', 1, null)] })).toBe(10);
    expect(linesTotal({ items: [line('B', 1, null)] })).toBeNull();
    expect(pieces({ items: [line('A', 2), line('B', 3)] })).toBe(5);
  });

  it('prices a basket from the bill of fare', () => {
    const fare = [{ id: 1, price: '4.00' }, { id: 2, price: null }] as Bake[];
    expect(basketTotal({ 1: 3, 2: 1, 9: 4 }, fare)).toBe(12);
  });

  it('draws five stars, filled to the rating', () => {
    expect(starsOf(3)).toBe('★★★☆☆');
    expect(starsOf(9)).toBe('★★★★★');
  });
});

describe('calendar', () => {
  it('reads a bakery day at noon, so it never slips a day west of UTC', () => {
    expect(isoOf(dayOf('2026-09-16'))).toBe('2026-09-16');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(daysFrom('2026-11-29', '2026-12-02')).toBe(3);
    expect(howSoon('2026-11-29', '2026-11-30')).toBe('Tomorrow');
    expect(howSoon('2026-11-29', '2026-11-27')).toBe('2 days ago');
  });

  it('finds the next market days past her notice, skipping closed ones', () => {
    // Sunday 29 November 2026; market days are Wednesday and Saturday.
    expect(nextMarkets('2026-11-29', 0)).toEqual(['2026-12-02', '2026-12-05']);
    expect(nextMarkets('2026-11-29', 4)).toEqual(['2026-12-05', '2026-12-09']);
    const shut = [{ start_date: '2026-12-01', end_date: '2026-12-06' }];
    expect(nextMarkets('2026-11-29', 0, shut)).toEqual(['2026-12-09', '2026-12-12']);
    expect(isClosed('2026-12-06', shut)).toBe(true);
    expect(soonest('2026-11-29', 3)).toBe('2026-12-02');
  });

  it('says small numbers in words', () => {
    expect(inWords(3)).toBe('three');
    expect(inWords(20)).toBe('20');
  });
});

describe('journey', () => {
  it('waits on her answer first', () => {
    const t = ticket({ status: 'pending' });
    expect(journeyOf(t).stages.map((s) => s.reach)).toEqual(['reached', 'ahead', 'ahead', 'ahead']);
    expect(nextMove(t)).toBe('answer');
  });

  it('half-reaches payment on a deposit, and asks for the rest', () => {
    const t = ticket({ payment_status: 'deposit_paid', paid_amount: '5' });
    expect(journeyOf(t).stages[2]).toEqual({ name: 'Deposit', reach: 'half' });
    expect(nextMove(t)).toBe('collect');
  });

  it('asks for the handover once it is paid, or has no total', () => {
    expect(nextMove(ticket({ payment_status: 'paid', paid_amount: '20' }))).toBe('handOver');
    expect(nextMove(ticket({ amount: null }))).toBe('handOver');
  });

  it('stops where a declined order stopped', () => {
    const j = journeyOf(ticket({ status: 'declined' }));
    expect(j.stages.map((s) => s.reach)).toEqual(['reached', 'never']);
    expect(nextMove(ticket({ status: 'declined' }))).toBeNull();
    expect(nextMove(ticket({ status: 'completed' }))).toBeNull();
  });
});

describe('onTheBench', () => {
  it('picks the most-wanted bake on the next day with work', () => {
    const book = [
      ticket({ id: 1, needed_date: '2026-12-05', items: [line('Olive', 5)] }),
      ticket({ id: 2, needed_date: '2026-12-02', items: [line('Rosemary', 2), line('Fig', 1)] }),
      ticket({ id: 3, needed_date: '2026-12-02', status: 'pending', items: [line('Fig', 2)] }),
      ticket({ id: 4, needed_date: '2026-12-02', status: 'cancelled', items: [line('Olive', 9)] }),
    ];
    const b = onTheBench(book, '2026-11-29');
    expect(b?.line.name).toBe('Fig');
    expect(b?.count).toBe(3);
    expect(b?.day).toBe('2026-12-02');
    expect(b?.today).toBe(false);
  });

  it('settles a tie by name, and finds nothing in an empty book', () => {
    const book = [ticket({ items: [line('Sage', 2), line('Basil', 2)] })];
    expect(onTheBench(book, '2026-11-29')?.line.name).toBe('Basil');
    expect(onTheBench([], '2026-11-29')).toBeNull();
  });
});

describe('sift', () => {
  const book = [
    ticket({ id: 1, last_name: 'Zane', needed_date: '2026-12-09', created_at: '2026-11-01T00:00:00Z' }),
    ticket({ id: 2, last_name: 'Abel', needed_date: '2026-12-02', status: 'pending', created_at: '2026-11-03T00:00:00Z', items: [line('Sourdough round')] }),
    ticket({ id: 3, last_name: 'Moss', needed_date: '2026-12-05', created_at: '2026-11-02T00:00:00Z' }),
  ];

  it('finds an order by what was in it', () => {
    expect(sift(book, 'all', 'sourdough', 'soonest').map((t) => t.id)).toEqual([2]);
  });

  it('keeps to one shelf, and counts each', () => {
    expect(sift(book, 'pending', '', 'soonest').map((t) => t.id)).toEqual([2]);
    expect(countOn(book, 'accepted')).toBe(2);
    expect(countOn(book, 'all')).toBe(3);
  });

  it('arranges by day wanted, by arrival, or by surname', () => {
    expect(sift(book, 'all', '', 'soonest').map((t) => t.id)).toEqual([2, 3, 1]);
    expect(sift(book, 'all', '', 'newest').map((t) => t.id)).toEqual([2, 3, 1]);
    expect(sift(book, 'all', '', 'surname').map((t) => t.id)).toEqual([2, 3, 1]);
  });
});

describe('a newer edition in the App Store', () => {
  it('asks only a phone that is behind the App Store', () => {
    expect(isBehind('1.0.0', '1.0.1')).toBe(true);
    expect(isBehind('1.9', '1.10')).toBe(true);
    expect(isBehind('1.9.9', '2.0')).toBe(true);
    expect(isBehind('1.0', '1.0.0')).toBe(false);
    expect(isBehind('1.0.1', '1.0.1')).toBe(false);
    expect(isBehind('2.0', '1.9.9')).toBe(false);
  });

  it('lets the app open when the answer makes no sense', () => {
    for (const odd of [null, undefined, '', 'soon', '1.x', '2.0.0.0', 2]) expect(isBehind('1.0.0', odd)).toBe(false);
    expect(isBehind(undefined, '1.0.1')).toBe(false);
  });
});
