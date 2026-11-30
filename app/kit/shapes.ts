// What the bakery's server sends back, field for field. Money arrives as text
// (Postgres NUMERIC), and is kept as text until the moment it is added up.

export type Course = 'savory' | 'sourdough' | 'sweet' | 'small' | 'art';
export type How = 'pickup' | 'delivery' | 'shipping';
export type TicketState = 'pending' | 'accepted' | 'declined' | 'cancelled' | 'completed';
export type PaidState = 'unpaid' | 'deposit_paid' | 'paid' | 'refunded';
export type PraiseState = 'pending' | 'approved' | 'rejected';

// In the order the website lists them. `chip` is the short name used where a
// whole course name will not fit.
export const COURSES: { key: Course; name: string; chip: string }[] = [
  { key: 'savory', name: 'Savory', chip: 'Savory' },
  { key: 'sourdough', name: 'Sourdough', chip: 'Sourdough' },
  { key: 'sweet', name: 'Sweet', chip: 'Sweet' },
  { key: 'small', name: 'Focaccia Muffins', chip: 'Muffins' },
  { key: 'art', name: 'Focaccia Art', chip: 'Art' },
];

export function courseName(key: Course): string {
  return COURSES.find((c) => c.key === key)?.name ?? key;
}

// The long names are the ones the emails use, so the phone and the inbox agree.
export const HOW: Record<How, { long: string; short: string }> = {
  pickup: { long: 'Pickup at the Brookings-Harbor Farmers Market', short: 'Market pickup' },
  delivery: { long: 'Local delivery (Brookings / Harbor)', short: 'Local delivery' },
  shipping: { long: 'Shipping', short: 'Shipping' },
};

export const PAID_WORDS: Record<PaidState, string> = {
  unpaid: 'Unpaid',
  deposit_paid: 'Deposit in',
  paid: 'Paid',
  refunded: 'Refunded',
};

export type Line = {
  id: number;
  menu_item_id: number | null;
  name: string;
  unit_price: string | null;
  quantity: number;
};

export type Payment = {
  id: number;
  amount: string;
  note: string | null;
  received_at: string;
};

export type Ticket = {
  id: number;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  fulfillment: How;
  needed_date: string;
  address: string | null;
  notes: string | null;
  status: TicketState;
  amount: string | null;
  payment_status: PaidState;
  paid_amount: string;
  // Taken from the settings when the order came in; "0" unless it ships.
  shipping_fee: string;
  // Nothing is emailed to the address on a gift: it may be the recipient's.
  is_gift: boolean;
  source: string;
  respond_token: string;
  created_at: string;
  items: Line[];
  payments: Payment[];
};

export type Bake = {
  id: number;
  course: Course;
  name: string;
  description: string | null;
  price: string | null;
  available: boolean;
  sort_order: number;
  image: string | null;
};

export type Closure = {
  id: number;
  start_date: string;
  end_date: string;
  reason: string | null;
  created_at: string;
};

// The server groups orders into people by email, or by phone without one.
export type Regular = {
  customer_key: string;
  email: string | null;
  first_name: string;
  last_name: string;
  phone: string | null;
  order_count: number;
  total_spent: string;
  last_order_at: string;
};

export type Praise = {
  id: number;
  name: string;
  rating: number;
  review: string;
  status: PraiseState;
  created_at: string;
};

export type House = {
  deposit_percent: string;
  shipping_fee: string;
  venmo_handle: string;
  // '1' when Apple Pay is mentioned in the emails, '' when not.
  apple_pay_accepted: string;
  payment_instructions: string;
  pickup_note: string;
  min_notice_days: string;
};

export type HouseReply = {
  settings: House;
  emailConfigured: boolean;
  // How many emails sit in each state: { pending: 2, failed: 1 }.
  emailOutbox: Record<string, number>;
};

export type Who = { username: string | null; readOnly: boolean };

export type FareReply = { courses: Record<Course, string>; items: Bake[] };

export type WriteIn = {
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  fulfillment: How;
  neededDate: string;
  address?: string;
  notes?: string;
  items: { id: number; quantity: number }[];
};

export type Amendment = Partial<Omit<WriteIn, 'items'>> & { isGift?: boolean };

export type BakeDraft = {
  course: Course;
  name: string;
  description?: string;
  price?: string | number | null;
  image?: string | null;
  available?: boolean;
};
