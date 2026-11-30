import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useRegulars } from '../../kit/larder';
import { dollars } from '../../kit/reckon';
import { moment } from '../../kit/calendar';
import type { Regular } from '../../kit/shapes';
import { plainly } from '../../kit/wire';
import { face, gap, ink } from '../../kit/ink';
import { Paper } from '../../kit/ui/Paper';
import { Field } from '../../kit/ui/Field';
import { Quiet } from '../../kit/ui/Bits';

type Group = { title: string; data: Regular[] };

// Everyone who has ordered, by surname, the way an address book runs.
export default function Regulars() {
  const router = useRouter();
  const people = useRegulars();
  const [find, setFind] = useState('');

  const groups = useMemo<Group[]>(() => {
    const q = find.trim().toLowerCase();
    const kept = (people.data ?? [])
      .filter((r) => !q || `${r.first_name} ${r.last_name} ${r.email ?? ''} ${r.phone ?? ''}`.toLowerCase().includes(q))
      .sort((a, b) => a.last_name.localeCompare(b.last_name) || a.first_name.localeCompare(b.first_name));
    const by = new Map<string, Regular[]>();
    for (const r of kept) {
      const letter = (r.last_name || r.first_name || '#').charAt(0).toUpperCase();
      by.set(letter, [...(by.get(letter) ?? []), r]);
    }
    return [...by.entries()].map(([title, data]) => ({ title, data }));
  }, [people.data, find]);

  const count = people.data?.length ?? 0;
  const best = (people.data ?? []).reduce<Regular | null>((top, r) => (!top || r.order_count > top.order_count ? r : top), null);

  return (
    <Paper title="Customers" kicker={count ? `${count} people have ordered` : 'Who keeps coming back'}>
      <SectionList
        sections={groups}
        keyExtractor={(r) => r.customer_key}
        contentContainerStyle={s.list}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={people.isRefetching} onRefresh={people.refetch} tintColor={ink.wine} />}
        ListHeaderComponent={
          <View>
            <Field
              placeholder="Find someone"
              value={find}
              onChangeText={setFind}
              autoCorrect={false}
              clearButtonMode="while-editing"
              wrap={s.find}
            />
            {best && best.order_count > 1 && !find ? (
              <Text style={s.best}>
                {best.first_name} {best.last_name} has ordered the most: {best.order_count} times.
              </Text>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          people.isLoading ? (
            <Quiet kind="wait" />
          ) : people.error ? (
            <Quiet kind="trouble" line={plainly(people.error)} onRetry={people.refetch} />
          ) : (
            <Quiet
              kind="empty"
              title={find ? 'Nobody by that name' : 'No customers yet'}
              line={find ? undefined : 'Everyone who orders is gathered here, by their email or phone.'}
            />
          )
        }
        renderSectionHeader={({ section }) => <Text style={s.letter}>{section.title}</Text>}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push(`/regular/${encodeURIComponent(item.customer_key)}`)}
            accessibilityRole="button"
            style={({ pressed }) => [s.row, pressed && s.pressed]}
          >
            <View style={s.flex}>
              <Text style={s.name}>
                {item.last_name}
                {item.first_name ? `, ${item.first_name}` : ''}
              </Text>
              <Text style={s.since}>Last ordered {moment(item.last_order_at)}</Text>
            </View>
            <View style={s.right}>
              <Text style={s.spent}>{dollars(item.total_spent)}</Text>
              <Text style={s.times}>
                {item.order_count} order{item.order_count === 1 ? '' : 's'}
              </Text>
            </View>
          </Pressable>
        )}
      />
    </Paper>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  list: { paddingHorizontal: gap.gutter, paddingBottom: gap.xxl },
  find: { marginTop: gap.sm, marginBottom: gap.sm },
  best: { fontFamily: face.read, fontSize: 15.5, color: ink.soft, fontStyle: 'italic', marginBottom: gap.sm },
  letter: { fontFamily: face.hand, fontSize: 34, lineHeight: 38, color: ink.wine, marginTop: gap.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: gap.md, paddingVertical: gap.md, borderBottomWidth: 1, borderBottomColor: ink.hairline },
  pressed: { backgroundColor: ink.shade },
  name: { fontFamily: face.title, fontSize: 17.5, color: ink.text },
  since: { fontFamily: face.read, fontSize: 14.5, color: ink.faint },
  right: { alignItems: 'flex-end' },
  spent: { fontFamily: face.titleBold, fontSize: 16, color: ink.wine },
  times: { fontFamily: face.read, fontSize: 14, color: ink.soft },
});
