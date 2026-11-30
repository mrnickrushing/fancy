import { useDeferredValue, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useBook, useLookOnly } from '../../kit/larder';
import { ARRANGEMENTS, SHELVINGS, countOn, sift, type Arrange, type Shelving } from '../../kit/sift';
import { dollars, owing, pieces } from '../../kit/reckon';
import { stubOf } from '../../kit/calendar';
import { HOW, type Ticket } from '../../kit/shapes';
import { plainly } from '../../kit/wire';
import { face, gap, ink, smallCaps } from '../../kit/ink';
import { Paper } from '../../kit/ui/Paper';
import { Field } from '../../kit/ui/Field';
import { Mark, Quiet, Segments, Slip } from '../../kit/ui/Bits';
import { Stamp } from '../../kit/ui/Stamp';

// The whole order book, newest questions first by default.
export default function Book() {
  const router = useRouter();
  const { added } = useLocalSearchParams<{ added?: string }>();
  const book = useBook();
  const lookOnly = useLookOnly();

  const [shelf, setShelf] = useState<Shelving>('all');
  const [search, setSearch] = useState('');
  const [arrange, setArrange] = useState<Arrange>('soonest');
  // Typing stays quick even with a long book: the list catches up after.
  const typed = useDeferredValue(search);

  const all = book.data ?? [];
  const rows = useMemo(() => sift(all, shelf, typed, arrange), [all, shelf, typed, arrange]);
  const nextArrange = () => {
    const i = ARRANGEMENTS.findIndex((a) => a.key === arrange);
    setArrange(ARRANGEMENTS[(i + 1) % ARRANGEMENTS.length].key);
  };

  return (
    <Paper
      title="Orders"
      kicker={`${countOn(all, 'pending')} waiting · ${countOn(all, 'accepted')} accepted`}
      aside={
        lookOnly ? null : (
          <Pressable onPress={() => router.push('/write-in')} hitSlop={12} accessibilityRole="button" accessibilityLabel="Write an order in" style={s.add}>
            <Feather name="plus" size={24} color={ink.wine} />
          </Pressable>
        )
      }
    >
      <FlatList
        data={rows}
        keyExtractor={(t) => String(t.id)}
        contentContainerStyle={s.list}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={book.isRefetching} onRefresh={book.refetch} tintColor={ink.wine} />}
        ListHeaderComponent={
          <View>
            {added ? <Slip tone="good">That order is in the book.</Slip> : null}
            <Field
              placeholder="Search a name, a bake, a note"
              value={search}
              onChangeText={setSearch}
              autoCorrect={false}
              clearButtonMode="while-editing"
              returnKeyType="search"
              wrap={s.search}
            />
            <Segments
              scroll
              options={SHELVINGS.map((o) => ({ ...o, count: countOn(all, o.key) }))}
              value={shelf}
              onChange={setShelf}
            />
            <Pressable onPress={nextArrange} hitSlop={8} accessibilityRole="button" style={s.arrange}>
              <Feather name="shuffle" size={13} color={ink.soft} />
              <Text style={s.arrangeWord}>
                In order of: {ARRANGEMENTS.find((a) => a.key === arrange)?.word.toLowerCase()}
              </Text>
            </Pressable>
          </View>
        }
        ListEmptyComponent={
          book.isLoading ? (
            <Quiet kind="wait" line="Opening the order book…" />
          ) : book.error ? (
            <Quiet kind="trouble" line={plainly(book.error)} onRetry={book.refetch} />
          ) : (
            <Quiet
              kind="empty"
              title={search ? 'Nothing matches that' : 'No orders on this shelf'}
              line={search ? 'Try fewer letters.' : 'Website orders arrive here the moment they are placed.'}
            />
          )
        }
        renderItem={({ item }) => <Entry t={item} onPress={() => router.push(`/ticket/${item.id}`)} />}
      />
      {lookOnly || all.length ? null : (
        <View style={s.foot}>
          <Stamp label="Write an order in" tone="olive" onPress={() => router.push('/write-in')} />
        </View>
      )}
    </Paper>
  );
}

// One order in the book: the day it is wanted as a stub at the left, the
// person and the bread, and on the right the money and where it stands.
function Entry({ t, onPress }: { t: Ticket; onPress: () => void }) {
  const stub = stubOf(t.needed_date);
  const left = owing(t);
  const n = pieces(t);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [s.entry, pressed && s.pressed]}>
      <View style={[s.stub, t.status === 'pending' && s.stubWaiting]}>
        <Text style={s.stubSmall}>{stub.weekday}</Text>
        <Text style={s.stubDay}>{stub.day}</Text>
        <Text style={s.stubSmall}>{stub.month}</Text>
      </View>
      <View style={s.flex}>
        <Text style={s.who} numberOfLines={1}>
          {t.first_name} {t.last_name}
        </Text>
        <Text style={s.what} numberOfLines={1}>
          {t.items.map((l) => l.name).join(', ') || `${n} pieces`}
        </Text>
        <Text style={s.how} numberOfLines={1}>
          {HOW[t.fulfillment].short}
          {t.is_gift ? ' · a gift' : ''} · No. {t.id}
        </Text>
      </View>
      <View style={s.right}>
        <Text style={s.money}>{dollars(t.amount)}</Text>
        {left !== null && left > 0 && t.status === 'accepted' ? (
          <Text style={s.owed}>{dollars(left)} owed</Text>
        ) : null}
        <Mark state={t.status} />
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  add: { paddingBottom: 12 },
  list: { paddingHorizontal: gap.gutter, paddingBottom: gap.xxl },
  search: { marginTop: gap.sm, marginBottom: gap.sm },
  arrange: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: gap.md },
  arrangeWord: { fontFamily: face.read, fontSize: 15, color: ink.soft, fontStyle: 'italic' },
  pressed: { backgroundColor: ink.shade },

  entry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: gap.md,
    paddingVertical: gap.md,
    borderBottomWidth: 1,
    borderBottomColor: ink.hairline,
  },
  stub: {
    width: 52,
    paddingVertical: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: ink.rule,
    borderStyle: 'dashed',
    backgroundColor: ink.sheet,
  },
  stubWaiting: { borderColor: ink.brass, borderStyle: 'solid', backgroundColor: ink.brassPale },
  stubSmall: { ...smallCaps, fontSize: 8.5, letterSpacing: 1.1, color: ink.soft },
  stubDay: { fontFamily: face.titleBold, fontSize: 22, lineHeight: 26, color: ink.text },
  who: { fontFamily: face.title, fontSize: 18, color: ink.text },
  what: { fontFamily: face.read, fontSize: 15.5, color: ink.soft },
  how: { fontFamily: face.read, fontSize: 13.5, color: ink.faint },
  right: { alignItems: 'flex-end', gap: 4 },
  money: { fontFamily: face.title, fontSize: 16, color: ink.text },
  owed: { fontFamily: face.read, fontSize: 13.5, color: ink.wine },
  foot: { padding: gap.gutter },
});
