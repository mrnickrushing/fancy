import { Refusal, send } from './wire';
import type {
  Amendment, Bake, BakeDraft, Closure, FareReply, House, HouseReply, PaidState, Payment,
  Praise, Regular, Ticket, TicketState, Who, WriteIn,
} from './shapes';

// Every call the app makes to the bakery's server, in one place, grouped by
// what it touches. Each one is a single request.
const A = '/api/admin';

export const bakehouse = {
  who: () => send<Who>('GET', `${A}/session`),

  // Every order comes back with its lines and its payments already attached.
  book: {
    all: async () => (await send<{ orders: Ticket[] }>('GET', `${A}/orders`)).orders,
    writeIn: async (input: WriteIn) =>
      (await send<{ order?: Ticket }>('POST', `${A}/orders`, input)).order,
    amend: async (n: number, change: Amendment) =>
      (await send<{ order: Ticket }>('PATCH', `${A}/orders/${n}`, change)).order,
    // Only while the order is still waiting for an answer.
    answer: (n: number, action: 'accept' | 'decline') => send('POST', `${A}/orders/${n}/respond`, { action }),
    mark: (n: number, status: TicketState) => send('POST', `${A}/orders/${n}/status`, { status }),
    scrap: (n: number) => send('DELETE', `${A}/orders/${n}`),
    // null goes back to the total worked out from the bill of fare.
    total: (n: number, amount: number | null) => send('POST', `${A}/orders/${n}/amount`, { amount }),
    payments: async (n: number) =>
      (await send<{ payments: Payment[] }>('GET', `${A}/orders/${n}/payments`)).payments,
    takePayment: (n: number, amount: number, note?: string) =>
      send('POST', `${A}/orders/${n}/payments`, { amount, note }),
    dropPayment: (paymentId: number) => send('DELETE', `${A}/payments/${paymentId}`),
    // For the odd case the payments do not explain, a refund mostly.
    paid: (n: number, paymentStatus: PaidState) => send('POST', `${A}/orders/${n}/payment`, { paymentStatus }),
    // `anyway` pushes an email through on a gift order, once she has said so.
    confirm: (n: number, anyway = false) =>
      send('POST', `${A}/orders/${n}/confirmation`, anyway ? { sendAnyway: true } : {}),
    receipt: (n: number, anyway = false) =>
      send('POST', `${A}/orders/${n}/receipt`, anyway ? { sendAnyway: true } : {}),
    letter: (n: number, subject: string, message: string) =>
      send('POST', `${A}/orders/${n}/email`, { subject, message }),
  },

  // The admin menu includes the bakes switched off for the website.
  fare: {
    all: () => send<FareReply>('GET', `${A}/menu`),
    add: async (draft: BakeDraft) => (await send<{ item: Bake }>('POST', `${A}/menu`, draft)).item,
    amend: async (id: number, change: Partial<BakeDraft>) =>
      (await send<{ item: Bake }>('PATCH', `${A}/menu/${id}`, change)).item,
    scrap: (id: number) => send('DELETE', `${A}/menu/${id}`),
  },

  closures: {
    all: async () => (await send<{ blocks: Closure[] }>('GET', `${A}/blocks`)).blocks,
    add: (startDate: string, endDate: string, reason?: string) =>
      send('POST', `${A}/blocks`, { startDate, endDate, reason }),
    scrap: (id: number) => send('DELETE', `${A}/blocks/${id}`),
  },

  regulars: {
    all: async () => (await send<{ customers: Regular[] }>('GET', `${A}/customers`)).customers,
    // Takes their orders with them: a customer is only their orders, grouped.
    scrap: (key: string) => send('DELETE', `${A}/customers/${encodeURIComponent(key)}`),
  },

  praise: {
    all: async () => (await send<{ reviews: Praise[] }>('GET', `${A}/reviews`)).reviews,
    approve: (id: number) => send('POST', `${A}/reviews/${id}/approve`),
    hide: (id: number) => send('POST', `${A}/reviews/${id}/reject`),
    scrap: (id: number) => send('DELETE', `${A}/reviews/${id}`),
  },

  house: {
    read: () => send<HouseReply>('GET', `${A}/settings`),
    write: (change: Partial<House>) => send('PUT', `${A}/settings`, change),
    // Puts every email the mail service refused back in the queue.
    resend: () => send('POST', `${A}/email-outbox/retry`),
    password: (currentPassword: string, newPassword: string) =>
      send('POST', `${A}/password`, { currentPassword, newPassword }),
  },

  bell: {
    ring: (token: string) => send('POST', `${A}/push-token`, { token }),
    silence: (token: string) => send('DELETE', `${A}/push-token`, { token }),
  },
};

// The server will not email a gift order's address unless told to. That is
// the one refusal the order screen can offer to override.
export function isGiftHold(err: unknown): boolean {
  return err instanceof Refusal && err.status === 409 && err.body?.isGift === true;
}
