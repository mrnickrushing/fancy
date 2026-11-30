import { useMemo, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { bakehouse } from '../../kit/bakehouse';
import { useBook, useChange, useLookOnly, useRegulars } from '../../kit/larder';
import { dollars } from '../../kit/reckon';
import { longDay, moment } from '../../kit/calendar';
import { HOW } from '../../kit/shapes';
import { plainly } from '../../kit/wire';
import { face, gap, ink, smallCaps } from '../../kit/ink';
import { Paper } from '../../kit/ui/Paper';
import { Heading, Mark, Quiet, Rule, Slip } from '../../kit/ui/Bits';
import { Quill } from '../../kit/ui/Stamp';

// One customer: what they have spent, how to reach them, every order.
export default function RegularPage() {
  const router = useRouter();
  // Expo Router has already decoded it; decoding again would break a "+".
  const { key } = useLocalSearchParams<{ key: string }>();
  const people = useRegulars();
  const book = useBook();
  const lookOnly = useLookOnly();
  const scrap = useChange((k: string) => bakehouse.regulars.scrap(k), 'regulars', 'book');
  const [trouble, setTrouble] = useState<string | null>(null);

  const person = people.data?.find((r) => r.customer_key === key);
  // An order belongs to whoever has its email, or its phone when it has none:
  // the server's own rule for grouping.
  const theirs = useMemo(
    () =>
      (book.data ?? [])
        .filter((t) => (t.email || t.phone) === key)
        .sort((a, b) => b.needed_date.localeCompare(a.needed_date)),
    [book.data, key],
  );

  if (people.isLoading || book.isLoading) {
    return (
      <Paper back title="A customer">
        <Quiet kind="wait" />
      </Paper>
    );
  }
  if (!person) {
    return (
      <Paper back title="A customer">
        <Quiet kind="empty" title="Not in the book" line="They may have been deleted." />
      </Paper>
    );
  }

  const name = `${person.first_name} ${person.last_name}`.trim();
  const forget = () =>
    Alert.alert(
      `Delete ${name}?`,
      'Their orders go too: a customer is only their orders, gathered up. It cannot be undone.',
      [
        { text: 'Keep them', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            if (lookOnly) return setTrouble('The App Review account can look, but not change anything.');
            try {
              await scrap.mutateAsync(person.customer_key);
              router.back();
            } catch (err) {
              setTrouble(plainly(err));
            }
          },
        },
      ],
    );

  return (
    <Paper back kicker="A customer" title={name}>
      <ScrollView contentContainerStyle={s.body}>
        {trouble ? <Slip tone="bad">{trouble}</Slip> : null}
        <View style={s.figures}>
          <View style={s.figure}>
            <Text style={s.figureN}>{dollars(person.total_spent)}</Text>
            <Text style={s.figureWord}>spent in all</Text>
          </View>
          <View style={s.figure}>
            <Text style={s.figureN}>{person.order_count}</Text>
            <Text style={s.figureWord}>order{person.order_count === 1 ? '' : 's'}</Text>
          </View>
        </View>
        <Text style={s.since}>Last ordered {moment(person.last_order_at)}</Text>

        <View style={s.reach}>
          {person.email ? (
            <View>
              <Text style={s.label}>Email</Text>
              <Quill label={person.email} onPress={() => Linking.openURL(`mailto:${person.email}`)} />
            </View>
          ) : null}
          {person.phone ? (
            <View>
              <Text style={s.label}>Phone</Text>
              <View style={s.phoneRow}>
                <Quill label={person.phone} onPress={() => Linking.openURL(`tel:${person.phone}`)} />
                <Quill label="Text" onPress={() => Linking.openURL(`sms:${person.phone}`)} />
              </View>
            </View>
          ) : null}
        </View>

        <Heading>Their orders</Heading>
        {theirs.map((t) => (
          <Pressable
            key={t.id}
            onPress={() => router.push(`/ticket/${t.id}`)}
            accessibilityRole="button"
            style={({ pressed }) => [s.row, pressed && s.pressed]}
          >
            <View style={s.flex}>
              <Text style={s.rowDay}>{longDay(t.needed_date)}</Text>
              <Text style={s.rowWhat} numberOfLines={1}>
                {HOW[t.fulfillment].short} · {t.items.map((l) => l.name).join(', ')}
              </Text>
            </View>
            <View style={s.rowRight}>
              <Text style={s.rowMoney}>{dollars(t.amount)}</Text>
              <Mark state={t.status} />
            </View>
          </Pressable>
        ))}

        {lookOnly ? null : (
          <>
            <Rule space={gap.xl} />
            <Quill label={`Delete ${person.first_name || 'them'} and their orders`} danger onPress={forget} />
          </>
        )}
      </ScrollView>
    </Paper>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  body: { paddingHorizontal: gap.gutter, paddingTop: gap.md, paddingBottom: gap.xxl * 2 },
  figures: { flexDirection: 'row', gap: gap.xxl },
  figure: {},
  figureN: { fontFamily: face.titleBold, fontSize: 30, color: ink.wine },
  figureWord: { fontFamily: face.read, fontSize: 15, color: ink.soft, marginTop: -2 },
  since: { fontFamily: face.read, fontSize: 15, color: ink.faint, marginTop: gap.sm },
  reach: { marginTop: gap.lg, gap: gap.md },
  label: { ...smallCaps, color: ink.soft, marginBottom: 2 },
  phoneRow: { flexDirection: 'row', gap: gap.xl },
  row: { flexDirection: 'row', alignItems: 'center', gap: gap.md, paddingVertical: gap.md, borderBottomWidth: 1, borderBottomColor: ink.hairline },
  pressed: { backgroundColor: ink.shade },
  rowDay: { fontFamily: face.title, fontSize: 16.5, color: ink.text },
  rowWhat: { fontFamily: face.read, fontSize: 15, color: ink.soft },
  rowRight: { alignItems: 'flex-end', gap: 4 },
  rowMoney: { fontFamily: face.title, fontSize: 15.5, color: ink.text },
});
