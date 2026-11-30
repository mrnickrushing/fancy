import { toBase64 } from './b64';

// Where the bakery's server lives. Expo writes EXPO_PUBLIC_API_URL into the
// bundle when it is built, so a build aimed at a laptop says so; a build told
// nothing talks to the real order book.
export const HOME = (process.env.EXPO_PUBLIC_API_URL || 'https://ohyoufancyfocaccia.com').replace(/\/+$/, '');

// Anything the server turned down, or could not be reached for. `body` keeps
// the server's own reply, because one refusal (a gift order) carries a flag
// the order screen acts on.
export class Refusal extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly body: Record<string, unknown> | null,
  ) {
    super(message);
    this.name = 'Refusal';
  }
}

type Verb = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

let pass: string | null = null;
let turnedAway: (() => void) | null = null;

// The server holds no session for the phone: it checks Basic on every admin
// request, so the pass goes out with each one.
export const gate = {
  admit(user: string, word: string) {
    pass = `Basic ${toBase64(`${user}:${word}`)}`;
  },
  forget() {
    pass = null;
  },
  get admitted() {
    return pass !== null;
  },
  // Called when a request that carried the pass comes back 401: the password
  // was changed somewhere else, so the phone has to ask for it again.
  onTurnedAway(fn: (() => void) | null) {
    turnedAway = fn;
  },
};

const PATIENCE_MS = 20000;

// `probe` marks the sign-in check itself, whose 401 means "wrong password",
// to be said on the form, not "your sign-in ran out".
export async function send<T = unknown>(
  verb: Verb,
  path: string,
  body?: unknown,
  { probe = false }: { probe?: boolean } = {},
): Promise<T> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), PATIENCE_MS);
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (pass) headers.Authorization = pass;

  let res: Response;
  try {
    res = await fetch(HOME + path, {
      method: verb,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: stop.signal,
    });
  } catch {
    throw new Refusal(
      0,
      stop.signal.aborted
        ? 'The bakery took too long to answer. Try again in a moment.'
        : 'The bakery could not be reached. Check the signal and try again.',
      null,
    );
  } finally {
    clearTimeout(timer);
  }

  const raw = await res.text();
  let data: unknown = null;
  if (raw) {
    try {
      data = JSON.parse(raw);
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    const reply = data && typeof data === 'object' ? (data as Record<string, unknown>) : null;
    if (res.status === 401 && pass && !probe) turnedAway?.();
    const said = typeof reply?.error === 'string' ? reply.error : `The bakery turned that down (${res.status}).`;
    throw new Refusal(res.status, said, reply);
  }
  return data as T;
}

// What to show for a failure: the server's own sentence when it gave one.
export function plainly(err: unknown, otherwise = 'That did not go through.'): string {
  return err instanceof Error && err.message ? err.message : otherwise;
}
