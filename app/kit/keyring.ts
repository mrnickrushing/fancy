import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { bakehouse } from './bakehouse';
import { hush, ringAgain } from './bells';
import { gate, send } from './wire';

// The password has to travel with every request, so it has to be kept, and
// the keychain is the only place it is kept.
const SLOT = 'breadlady.keyring.v1';

type Kept = { user: string; word: string };

// A browser has no keychain. The web build exists only to look at the pages
// on a desk, so there the sign-in lasts as long as the tab does.
const vault = Platform.OS === 'web'
  ? {
      getItemAsync: async (k: string) => globalThis.sessionStorage?.getItem(k) ?? null,
      setItemAsync: async (k: string, v: string) => globalThis.sessionStorage?.setItem(k, v),
      deleteItemAsync: async (k: string) => globalThis.sessionStorage?.removeItem(k),
    }
  : SecureStore;

export type Door = {
  user: string | null;
  open: boolean;
  // True from launch until the keychain has been read, behind the splash.
  waking: boolean;
  // Why the phone is back at the sign-in page, when it was not her choice.
  note: string | null;
};

let door: Door = { user: null, open: false, waking: true, note: null };
const listeners = new Set<() => void>();

function shift(change: Partial<Door>) {
  door = { ...door, ...change };
  listeners.forEach((l) => l());
}

function listen(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function useDoor(): Door {
  return useSyncExternalStore(listen, () => door, () => door);
}

async function keep(k: Kept) {
  await vault.setItemAsync(SLOT, JSON.stringify(k));
}

async function drop() {
  gate.forget();
  await vault.deleteItemAsync(SLOT);
}

// Runs once at launch. A keychain that cannot be read is not a crash: she
// signs in again, and the reason goes to the log.
export async function wake(): Promise<void> {
  try {
    const raw = await vault.getItemAsync(SLOT);
    const k = raw ? (JSON.parse(raw) as Kept) : null;
    if (k?.user && typeof k.word === 'string') {
      gate.admit(k.user, k.word);
      shift({ user: k.user, open: true });
    }
  } catch (err) {
    console.warn('The saved sign-in could not be read:', err);
    await vault.deleteItemAsync(SLOT).catch(() => {});
  } finally {
    shift({ waking: false });
  }
}

// There is no sign-in endpoint for the phone. Asking who is signed in, with
// the pass attached, is the check: it answers or it 401s.
export async function enter(user: string, word: string): Promise<void> {
  gate.admit(user, word);
  try {
    await send('GET', '/api/admin/session', undefined, { probe: true });
  } catch (err) {
    gate.forget();
    throw err;
  }
  await keep({ user, word });
  shift({ user, open: true, note: null });
}

export async function leave(): Promise<void> {
  await hush();
  await drop();
  shift({ user: null, open: false, note: null });
}

export async function turnedAway(): Promise<void> {
  await drop();
  shift({ user: null, open: false, note: 'The password was changed somewhere else. Sign in again with the new one.' });
}

export function clearNote() {
  if (door.note) shift({ note: null });
}

// The new password is kept straight away, or the phone would go on sending
// the old one and be turned away by the next request.
export async function changeWord(current: string, next: string): Promise<void> {
  const user = door.user;
  if (!user) throw new Error('Not signed in.');
  await bakehouse.house.password(current, next);
  gate.admit(user, next);
  await keep({ user, word: next });
  await ringAgain();
}
