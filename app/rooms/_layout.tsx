import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as SplashScreen from 'expo-splash-screen';
import * as Updates from 'expo-updates';
import { useFonts } from 'expo-font';
import { BodoniModa_400Regular, BodoniModa_600SemiBold, BodoniModa_700Bold } from '@expo-google-fonts/bodoni-moda';
import { EBGaramond_400Regular, EBGaramond_500Medium, EBGaramond_600SemiBold } from '@expo-google-fonts/eb-garamond';
import { Italianno_400Regular } from '@expo-google-fonts/italianno';
import { useBells } from '../kit/bells';
import { turnedAway, useDoor, wake } from '../kit/keyring';
import { gate } from '../kit/wire';
import { ink } from '../kit/ink';
import { Mishap } from '../kit/ui/Crest';
import { NewEdition, useNewEdition } from '../kit/ui/NewEdition';

SplashScreen.preventAutoHideAsync().catch(() => {});

const larder = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
});

// Signed out, every page but the door leads to the door; signed in, the door
// leads to the counter. Done as a redirect so an alert tapped while the phone
// is still waking can still name the order it is about.
function Rooms() {
  const { open } = useDoor();
  const where = useSegments();
  const router = useRouter();
  useBells(open);

  useEffect(() => {
    const atDoor = where[0] === 'door';
    if (!open && !atDoor) router.replace('/door');
    if (open && atDoor) router.replace('/');
  }, [open, where, router]);

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: ink.paper } }}>
      <Stack.Screen name="door" options={{ animation: 'fade' }} />
      <Stack.Screen name="(counter)" />
      <Stack.Screen name="ticket/[number]" />
      <Stack.Screen name="regular/[key]" />
      <Stack.Screen name="write-in" options={{ animation: 'slide_from_bottom' }} />
      <Stack.Screen name="fresh" />
    </Stack>
  );
}

// An update published since this build is fetched and applied at launch.
// Off in development and in builds without an update channel.
async function takeUpdate() {
  if (__DEV__ || !Updates.isEnabled) return;
  try {
    const found = await Updates.checkForUpdateAsync();
    if (!found.isAvailable) return;
    await Updates.fetchUpdateAsync();
    await Updates.reloadAsync();
  } catch {
    // No signal at the market is no reason to stop her working.
  }
}

export default function Root() {
  const [faces] = useFonts({
    BodoniModa_400Regular,
    BodoniModa_600SemiBold,
    BodoniModa_700Bold,
    EBGaramond_400Regular,
    EBGaramond_500Medium,
    EBGaramond_600SemiBold,
    Italianno_400Regular,
  });
  const { waking } = useDoor();
  const behind = useNewEdition();

  useEffect(() => {
    wake();
    takeUpdate();
    gate.onTurnedAway(() => {
      turnedAway();
    });
    return () => gate.onTurnedAway(null);
  }, []);

  const ready = faces && !waking;
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  // The splash stays up until the keychain is read, so a phone that is
  // already signed in never flashes the door.
  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={larder}>
        <Mishap>
          <StatusBar style="dark" />
          {behind ? <NewEdition /> : <Rooms />}
        </Mishap>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
