import { useEffect, useState } from 'react';
import { AppState, Linking, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { isBehind } from '../edition';
import { face, gap, ink } from '../ink';
import { send } from '../wire';
import { Crest } from './Crest';
import { Stamp } from './Stamp';

const SHOP = 'https://apps.apple.com/app/id6811223231';
const HOUR = 60 * 60 * 1000;

// Asked at launch, and again on coming back to an app left open for an hour or
// more. No signal, no answer: the app opens as usual and asks next time.
export function useNewEdition(): boolean {
  const [behind, setBehind] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    let asked = 0;
    const ask = async () => {
      if (Date.now() - asked < HOUR) return;
      asked = Date.now();
      try {
        const { ios } = await send<{ ios: string | null }>('GET', '/api/app-version');
        setBehind(isBehind(Constants.expoConfig?.version, ios));
      } catch {
        asked = 0;
      }
    };
    ask();
    const back = AppState.addEventListener('change', (now) => {
      if (now === 'active') ask();
    });
    return () => back.remove();
  }, []);
  return behind;
}

// The whole page, with no way round it: the book opens again once the app has
// been updated.
export function NewEdition() {
  return (
    <ScrollView style={s.page} contentContainerStyle={s.body}>
      <Crest size={132} named={false} />
      <View style={s.rule} />
      <Text style={s.title} accessibilityRole="header">There’s an update!</Text>
      <Text style={s.line}>A new version of Bread Lady is ready in the App Store. Update it to open the order book.</Text>
      <Stamp label="Update now" onPress={() => Linking.openURL(SHOP).catch(() => {})} style={s.stamp} />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: ink.paper },
  body: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: gap.gutter + gap.md, paddingVertical: gap.xxl },
  rule: { height: 1, backgroundColor: ink.rule, marginVertical: gap.xl },
  title: { fontFamily: face.titleBold, fontSize: 32, lineHeight: 40, color: ink.wine, textAlign: 'center' },
  line: { fontFamily: face.read, fontSize: 20, lineHeight: 28, color: ink.text, textAlign: 'center', marginTop: gap.md },
  stamp: { marginTop: gap.xxl },
});
