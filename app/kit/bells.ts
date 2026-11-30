import { useEffect, useRef } from 'react';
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

// Signed in: hand the server this phone's token (every launch, which the
// server counts as a sign of life). Signed out: take it back. A phone that
// cannot get a token still does everything else, so failures only log.
export function useBells(signedIn: boolean) {
  const router = useRouter();
  const token = useRef<string | null>(null);

  useEffect(() => {
    let gone = false;
    if (signedIn) {
      askForToken()
        .then(async (t) => {
          if (!t || gone) return;
          token.current = t;
          await bakehouse.bell.ring(t);
        })
        .catch((err) => console.warn('This phone could not sign up for order alerts:', err));
    } else if (token.current) {
      const t = token.current;
      token.current = null;
      bakehouse.bell.silence(t).catch(() => {});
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
