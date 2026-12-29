import { useEffect } from 'react';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { bakehouse } from './bakehouse';

// A new website order rings the phone while the app is open, too.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

async function askForToken(): Promise<string | null> {
  // iOS asks once. After a "no" it will not ask again, and that answer stands.
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') ({ status } = await Notifications.requestPermissionsAsync());
  if (status !== 'granted') return null;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('new-orders', {
      name: 'New orders',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }

  const projectId = (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId;
  if (!projectId) return null;
  return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
}

// The token the server was given for this phone, if it was given one.
let rung: string | null = null;

async function ring(t: string) {
  rung = t;
  await bakehouse.bell.ring(t);
}

// Takes the token back. Called while the password is still held, because the
// server only listens to a phone that is signed in, and given a few seconds at
// most, because a phone without signal must still be able to sign out.
export async function hush(): Promise<void> {
  const t = rung;
  rung = null;
  if (!t) return;
  await Promise.race([
    bakehouse.bell.silence(t).catch((err) => console.warn('Order alerts could not be stopped:', err)),
    new Promise((done) => setTimeout(done, 5000)),
  ]);
}

// Changing the password makes the server forget every phone. This one is
// still signed in, so it asks to be remembered.
export async function ringAgain(): Promise<void> {
  if (rung) await ring(rung).catch((err) => console.warn('Order alerts could not be restarted:', err));
}

// Signed in: hand the server this phone's token (every launch, which the
// server counts as a sign of life). A phone that cannot get a token still does
// everything else, so failures only log.
export function useBells(signedIn: boolean) {
  const router = useRouter();

  useEffect(() => {
    let gone = false;
    if (signedIn) {
      askForToken()
        .then(async (t) => {
          if (!t || gone) return;
          await ring(t);
        })
        .catch((err) => console.warn('This phone could not sign up for order alerts:', err));
    }
    return () => {
      gone = true;
    };
  }, [signedIn]);

  // Tapping the alert opens that order.
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      const data = r.notification.request.content.data as { type?: string; orderId?: number } | undefined;
      if (data?.type !== 'order') return;
      if (typeof data.orderId === 'number') router.push(`/ticket/${data.orderId}`);
      else router.push('/book');
    });
    return () => sub.remove();
  }, [router]);
}
