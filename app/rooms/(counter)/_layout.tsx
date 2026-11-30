import { Tabs } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { face, ink } from '../../kit/ink';

type Glyph = keyof typeof Feather.glyphMap;

// A tab is a word with a fine glyph over it; the open one is in wine, with a
// short rule under its word, like a ribbon marking a page.
function Tab({ glyph, word, on }: { glyph: Glyph; word: string; on: boolean }) {
  return (
    <View style={s.tab}>
      <Feather name={glyph} size={19} color={on ? ink.wine : ink.faint} />
      <Text style={[s.word, on && s.wordOn]} numberOfLines={1}>
        {word}
      </Text>
      <View style={[s.ribbon, on && s.ribbonOn]} />
    </View>
  );
}

const SHOWN: { name: string; word: string; glyph: Glyph }[] = [
  { name: 'index', word: 'Today', glyph: 'sun' },
  { name: 'book', word: 'Orders', glyph: 'book-open' },
  { name: 'regulars', word: 'Customers', glyph: 'users' },
  { name: 'closed', word: 'Days off', glyph: 'calendar' },
  { name: 'pantry', word: 'More', glyph: 'menu' },
];

// The bill of fare, reviews and settings are pages of this group too, opened
// from More, so the bar keeps to five.
const UNSHOWN = ['fare', 'praise', 'house'];

export default function Counter() {
  const bottom = useSafeAreaInsets().bottom;
  return (
    <Tabs
      backBehavior="history"
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: [s.bar, { height: 58 + bottom, paddingBottom: bottom }],
        tabBarItemStyle: s.item,
      }}
    >
      {SHOWN.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.word,
            tabBarAccessibilityLabel: t.word,
            tabBarIcon: ({ focused }) => <Tab glyph={t.glyph} word={t.word} on={focused} />,
          }}
        />
      ))}
      {UNSHOWN.map((name) => (
        <Tabs.Screen key={name} name={name} options={{ href: null }} />
      ))}
    </Tabs>
  );
}

const s = StyleSheet.create({
  bar: { backgroundColor: ink.sheet, borderTopWidth: 1, borderTopColor: ink.rule, paddingTop: 0 },
  item: { paddingTop: 0 },
  tab: { alignItems: 'center', justifyContent: 'center', width: 76, height: 50, gap: 3 },
  ribbon: { width: 22, height: 2, backgroundColor: 'transparent' },
  ribbonOn: { backgroundColor: ink.wine },
  word: { fontFamily: face.title, fontSize: 10.5, letterSpacing: 0.4, color: ink.faint },
  wordOn: { color: ink.wine },
});
