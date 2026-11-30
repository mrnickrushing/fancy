import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { useBook, useFare, useHouse, usePraise } from '../../kit/larder';
import { face, gap, ink } from '../../kit/ink';
import { Paper } from '../../kit/ui/Paper';

type Door = { to: Href; name: string; line: string; glyph: keyof typeof Feather.glyphMap };

// The rest of the shop: the pages the tab bar has no room for.
export default function Pantry() {
  const router = useRouter();
  const fare = useFare().data?.items ?? [];
  const praise = usePraise().data ?? [];
  const house = useHouse().data;
  const book = useBook().data ?? [];

  const off = fare.filter((b) => !b.available).length;
  const waiting = praise.filter((p) => p.status === 'pending').length;
  const failed = (house?.emailOutbox.failed ?? 0) + (house?.emailOutbox.dead ?? 0);

  const doors: Door[] = [
    {
      to: '/fare',
      name: 'Bill of fare',
      glyph: 'list',
      line: fare.length
        ? `${fare.length} bakes${off ? `, ${off} off the website` : ', all on the website'}`
        : 'What the website offers, and for how much',
    },
    {
      to: '/praise',
      name: 'Reviews',
      glyph: 'feather',
      line: waiting ? `${waiting} waiting for your say` : 'Nothing goes on the website until you approve it',
    },
    {
      to: '/house',
      name: 'Settings',
      glyph: 'sliders',
      line: failed ? `${failed} email${failed === 1 ? '' : 's'} could not be sent` : 'Notice, deposit, paying, your password',
    },
    { to: '/fresh', name: 'This app', glyph: 'smartphone', line: 'Version, and checking for an update' },
  ];

  return (
    <Paper title="More" kicker={`${book.length} orders in the book`}>
      <ScrollView contentContainerStyle={s.body}>
        {doors.map((d) => (
          <Pressable
            key={d.name}
            onPress={() => router.push(d.to)}
            accessibilityRole="button"
            style={({ pressed }) => [s.row, pressed && s.pressed]}
          >
            <Feather name={d.glyph} size={20} color={ink.wine} style={s.glyph} />
            <View style={s.words}>
              <Text style={s.name}>{d.name}</Text>
              <Text style={s.line}>{d.line}</Text>
            </View>
            <Feather name="chevron-right" size={18} color={ink.rule} />
          </Pressable>
        ))}
      </ScrollView>
    </Paper>
  );
}

const s = StyleSheet.create({
  body: { paddingHorizontal: gap.gutter, paddingBottom: gap.xxl },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: gap.lg,
    paddingVertical: gap.lg,
    borderBottomWidth: 1,
    borderBottomColor: ink.hairline,
  },
  pressed: { backgroundColor: ink.shade },
  glyph: { width: 24 },
  words: { flex: 1 },
  name: { fontFamily: face.title, fontSize: 19, color: ink.text },
  line: { fontFamily: face.read, fontSize: 15.5, lineHeight: 20, color: ink.soft, marginTop: 2 },
});
