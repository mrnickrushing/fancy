import { useMemo, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { bakehouse } from '../../kit/bakehouse';
import { useChange, useClosures, useLookOnly } from '../../kit/larder';
import { daysFrom, longDay, todayIso } from '../../kit/calendar';
import { plainly } from '../../kit/wire';
import { face, gap, ink } from '../../kit/ink';
import { Paper } from '../../kit/ui/Paper';
import { Field } from '../../kit/ui/Field';
import { DayPicker } from '../../kit/ui/Sheet';
import { Heading, Quiet, Slip } from '../../kit/ui/Bits';
import { Quill, Stamp } from '../../kit/ui/Stamp';

// Days the bakery is shut. A closed stretch disappears from the website's
// order form, so nobody asks for bread on a day she is not baking.
export default function Closed() {
  const spans = useClosures();
  const lookOnly = useLookOnly();
  const add = useChange((a: { from: string; to: string; why?: string }) => bakehouse.closures.add(a.from, a.to, a.why), 'closures');
  const reopen = useChange((id: number) => bakehouse.closures.scrap(id), 'closures');

  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);
  const [why, setWhy] = useState('');
  const [news, setNews] = useState<{ tone: 'good' | 'bad'; text: string } | null>(null);

  const today = todayIso();
  const [ahead, past] = useMemo(() => {
    const all = [...(spans.data ?? [])].sort((a, b) => a.start_date.localeCompare(b.start_date));
    return [all.filter((c) => c.end_date.slice(0, 10) >= today), all.filter((c) => c.end_date.slice(0, 10) < today)];
  }, [spans.data, today]);

  const shut = async () => {
    setNews(null);
    if (lookOnly) return setNews({ tone: 'bad', text: 'The App Review account can look, but not change anything.' });
    if (!from) return setNews({ tone: 'bad', text: 'Choose the first day you are closed.' });
    const last = to ?? from;
    if (last < from) return setNews({ tone: 'bad', text: 'The last day cannot come before the first.' });
    try {
      await add.mutateAsync({ from, to: last, why: why.trim() || undefined });
      setFrom(null);
      setTo(null);
      setWhy('');
      setNews({ tone: 'good', text: 'Closed. The order form will not offer those days.' });
    } catch (err) {
      setNews({ tone: 'bad', text: plainly(err) });
    }
  };

  const open = (id: number, said: string) =>
    Alert.alert('Open these days again?', `${said}\n\nCustomers will be able to choose them on the website.`, [
      { text: 'Keep them closed', style: 'cancel' },
      {
        text: 'Open them',
        onPress: () => reopen.mutateAsync(id).catch((err) => setNews({ tone: 'bad', text: plainly(err) })),
      },
    ]);

  const spanWords = (a: string, b: string) => (a.slice(0, 10) === b.slice(0, 10) ? longDay(a) : `${longDay(a)} to ${longDay(b)}`);

  return (
    <Paper title="Days off" kicker="When the oven is cold">
      <ScrollView
        contentContainerStyle={s.body}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={spans.isRefetching} onRefresh={spans.refetch} tintColor={ink.wine} />}
      >
        {news ? <Slip tone={news.tone}>{news.text}</Slip> : null}

        {lookOnly ? null : (
          <View style={s.form}>
            <DayPicker label="First day closed" value={from} onChange={setFrom} from={today} />
            <DayPicker label="Last day closed" value={to} onChange={setTo} from={from ?? today} empty="The same day" />
            <Field label="Why, if you like" value={why} onChangeText={setWhy} placeholder="Away, family, a rest" />
            <Stamp label="Close these days" onPress={shut} busy={add.isPending} />
          </View>
        )}

        <Heading>Coming up</Heading>
        {spans.isLoading ? (
          <Quiet kind="wait" />
        ) : spans.error ? (
          <Quiet kind="trouble" line={plainly(spans.error)} onRetry={spans.refetch} />
        ) : ahead.length ? (
          ahead.map((c) => {
            const said = spanWords(c.start_date, c.end_date);
            const n = daysFrom(c.start_date, c.end_date) + 1;
            return (
              <View key={c.id} style={s.row}>
                <View style={s.flex}>
                  <Text style={s.span}>{said}</Text>
                  <Text style={s.why}>
                    {n} day{n === 1 ? '' : 's'}
                    {c.reason ? ` · ${c.reason}` : ''}
                  </Text>
                </View>
                {lookOnly ? null : <Quill label="Open" onPress={() => open(c.id, said)} />}
              </View>
            );
          })
        ) : (
          <Text style={s.calm}>Nothing is closed. The order form offers every day past your notice.</Text>
        )}

        {past.length ? (
          <>
            <Heading>Already past</Heading>
            {past.slice(-5).reverse().map((c) => (
              <View key={c.id} style={s.row}>
                <Text style={[s.why, s.flex]}>
                  {spanWords(c.start_date, c.end_date)}
                  {c.reason ? ` · ${c.reason}` : ''}
                </Text>
              </View>
            ))}
          </>
        ) : null}
      </ScrollView>
    </Paper>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  body: { paddingHorizontal: gap.gutter, paddingTop: gap.md, paddingBottom: gap.xxl },
  form: { marginBottom: gap.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: gap.md, paddingVertical: gap.md, borderBottomWidth: 1, borderBottomColor: ink.hairline },
  span: { fontFamily: face.title, fontSize: 16.5, color: ink.text },
  why: { fontFamily: face.read, fontSize: 15, color: ink.soft },
  calm: { fontFamily: face.read, fontSize: 17, lineHeight: 23, color: ink.soft, fontStyle: 'italic' },
});
