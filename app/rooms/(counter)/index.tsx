import { useMemo } from 'react';
import { Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBook, useFare, useLookOnly } from '../../kit/larder';
import { onTheBench } from '../../kit/bench';
import { bakeFor, pictureForLine, pictureOf } from '../../kit/pictures';
import { dollars, owing } from '../../kit/reckon';
import { daysFrom, howSoon, inWords, longDay, shortDay, todayIso } from '../../kit/calendar';
import { HOW, type Ticket } from '../../kit/shapes';
import { plainly } from '../../kit/wire';
import { face, gap, ink, smallCaps } from '../../kit/ink';
import { Paper } from '../../kit/ui/Paper';
import { CrestLine } from '../../kit/ui/Crest';
import { Veil } from '../../kit/ui/Veil';
import { Heading, Mark, Quiet, Snap } from '../../kit/ui/Bits';
import { Stamp } from '../../kit/ui/Stamp';

const EMBLEM = require('../../assets/logo.webp');
const AHEAD_DAYS = 30;

function who(t: Ticket) {
  return `${t.first_name} ${t.last_name}`.trim();
}

function lineOf(t: Ticket) {
  return t.items.map((l) => (l.quantity > 1 ? `${l.name} ×${l.quantity}` : l.name)).join(', ');
}

// The first page: what is on the bench, what needs her, what is coming.
export default function Today() {
  const router = useRouter();
  const top = useSafeAreaInsets().top;
  const book = useBook();
  const fare = useFare().data?.items;
  const lookOnly = useLookOnly();

  const day = todayIso();
  const page = useMemo(() => {
    const all = book.data ?? [];
    const waiting = all.filter((t) => t.status === 'pending');
    const accepted = all.filter((t) => t.status === 'accepted');
    const owed = accepted.reduce((sum, t) => sum + (owing(t) ?? 0), 0);
    const wantedToday = all.filter(
      (t) => t.needed_date.slice(0, 10) === day && (t.status === 'accepted' || t.status === 'pending' || t.status === 'completed'),
    );
    // First anything she has not answered, then anything she is still owed on.
    const needsHer = [...waiting, ...accepted.filter((t) => (owing(t) ?? 0) > 0)].slice(0, 6);

    // The month ahead, a run of days, each with its orders under it.
    const days = new Map<string, Ticket[]>();
    for (const t of accepted
      .filter((t) => {
        const n = daysFrom(day, t.needed_date);
        return n >= 0 && n <= AHEAD_DAYS;
      })
      .sort((a, b) => a.needed_date.localeCompare(b.needed_date))) {
      const d = t.needed_date.slice(0, 10);
      days.set(d, [...(days.get(d) ?? []), t]);
    }

    return { waiting, owed, wantedToday, needsHer, days: [...days.entries()], bench: onTheBench(all, day) };
  }, [book.data, day]);

  const bench = page.bench;
  const heroUri = bench ? pictureForLine(bench.line, fare) : null;
  const verb = bench && bakeFor(bench.line, fare)?.course === 'art' ? 'paint' : 'bake';
  const kicker = !bench ? 'The order book' : bench.today ? 'On the bench today' : `Next on the bench · ${longDay(bench.day)}`;
  const headline = bench ? `${bench.line.name}, ${inWords(bench.count)} to ${verb}` : 'Nothing in the book yet';

  return (
    <Paper bare>
      <ScrollView
        contentContainerStyle={s.scroll}
        refreshControl={<RefreshControl refreshing={book.isRefetching} onRefresh={book.refetch} tintColor={ink.wine} />}
      >
        <View style={s.hero}>
          <Image
            source={heroUri ? { uri: heroUri } : EMBLEM}
            style={[StyleSheet.absoluteFill, !heroUri && s.heroEmblem]}
            resizeMode={heroUri ? 'cover' : 'contain'}
            accessibilityLabel={bench ? bench.line.name : 'Oh! You Fancy Focaccia'}
          />
          <Veil />
          <View style={[s.heroTop, { top: top + gap.sm }]}>
            <CrestLine light />
          </View>
          <View style={s.heroFoot}>
            <Text style={s.heroKicker}>{kicker}</Text>
            <Text style={s.heroLine}>{headline}</Text>
          </View>
        </View>

        <View style={s.tally}>
          <Figure n={page.waiting.length} word="waiting" />
          <View style={s.tallyRule} />
          <Figure n={page.wantedToday.length} word="wanted today" />
          <View style={s.tallyRule} />
          <Figure n={dollars(page.owed)} word="still owed" />
        </View>

        <View style={s.body}>
          {book.isLoading ? (
            <Quiet kind="wait" line="Opening the order book…" />
          ) : book.error ? (
            <Quiet kind="trouble" line={plainly(book.error)} onRetry={book.refetch} />
          ) : (
            <>
              {lookOnly ? null : <Stamp label="Take an order" onPress={() => router.push('/write-in')} />}

              <Heading>Needs you</Heading>
              {page.needsHer.length ? (
                page.needsHer.map((t) => {
                  const left = owing(t);
                  return (
                    <Pressable
                      key={t.id}
                      onPress={() => router.push(`/ticket/${t.id}`)}
                      accessibilityRole="button"
                      style={({ pressed }) => [s.need, pressed && s.pressed]}
                    >
                      <Snap uri={t.items[0] ? pictureForLine(t.items[0], fare) : null} size={58} />
                      <View style={s.flex}>
                        <Text style={s.needName} numberOfLines={1}>{who(t)}</Text>
                        {t.status === 'pending' ? (
                          <Text style={s.needLine} numberOfLines={2}>
                            Wants {lineOf(t) || 'something'} for {shortDay(t.needed_date)}
                          </Text>
                        ) : (
                          <Text style={[s.needLine, s.needOwed]}>{dollars(left)} still to come</Text>
                        )}
                      </View>
                      {t.status === 'pending' ? <Mark state="pending" /> : null}
                    </Pressable>
                  );
                })
              ) : (
                <Text style={s.calm}>Nothing is waiting. Every request has its answer and every total is settled.</Text>
              )}

              <Heading>The month ahead</Heading>
              {page.days.length ? (
                page.days.map(([d, ts]) => (
                  <View key={d} style={s.day}>
                    <View style={s.dayHead}>
                      <Text style={s.dayName}>{longDay(d)}</Text>
                      <Text style={s.daySoon}>{howSoon(day, d)}</Text>
                    </View>
                    {ts.map((t) => (
                      <Pressable
                        key={t.id}
                        onPress={() => router.push(`/ticket/${t.id}`)}
                        accessibilityRole="button"
                        style={({ pressed }) => [s.dayRow, pressed && s.pressed]}
                      >
                        <Text style={s.dayWho} numberOfLines={1}>{who(t)}</Text>
                        <Text style={s.dayWhat} numberOfLines={1}>
                          {HOW[t.fulfillment].short} · {lineOf(t)}
                        </Text>
                        <Text style={s.dayMoney}>{dollars(t.amount)}</Text>
                      </Pressable>
                    ))}
                  </View>
                ))
              ) : (
                <Text style={s.calm}>No accepted orders in the next thirty days.</Text>
              )}
            </>
          )}
        </View>
      </ScrollView>
    </Paper>
  );
}

function Figure({ n, word }: { n: number | string; word: string }) {
  return (
    <View style={s.figure}>
      <Text style={s.figureN} numberOfLines={1} adjustsFontSizeToFit>{n}</Text>
      <Text style={s.figureWord}>{word}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { paddingBottom: gap.xxl },
  pressed: { backgroundColor: ink.shade },

  hero: { height: 360, backgroundColor: ink.wineDark },
  heroEmblem: { opacity: 0.3, margin: 60 },
  heroTop: { position: 'absolute', left: gap.gutter, right: gap.gutter },
  heroFoot: { position: 'absolute', left: gap.gutter, right: gap.gutter, bottom: gap.xl },
  heroKicker: { ...smallCaps, color: ink.brassPale },
  heroLine: { fontFamily: face.hand, fontSize: 50, lineHeight: 54, color: ink.onDark, marginTop: 2 },

  tally: { flexDirection: 'row', alignItems: 'stretch', backgroundColor: ink.sheet, borderBottomWidth: 1, borderBottomColor: ink.rule },
  tallyRule: { width: 1, backgroundColor: ink.hairline, marginVertical: gap.md },
  figure: { flex: 1, alignItems: 'center', paddingVertical: gap.md, paddingHorizontal: gap.xs },
  figureN: { fontFamily: face.titleBold, fontSize: 26, color: ink.wine },
  figureWord: { fontFamily: face.read, fontSize: 14, color: ink.soft, marginTop: -2 },

  body: { paddingHorizontal: gap.gutter, paddingTop: gap.xl },

  need: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: gap.md,
    paddingVertical: gap.md,
    borderBottomWidth: 1,
    borderBottomColor: ink.hairline,
  },
  needName: { fontFamily: face.title, fontSize: 18, color: ink.text },
  needLine: { fontFamily: face.read, fontSize: 15.5, lineHeight: 20, color: ink.soft },
  needOwed: { color: ink.wine },
  calm: { fontFamily: face.read, fontSize: 17, lineHeight: 23, color: ink.soft, fontStyle: 'italic' },

  day: { marginBottom: gap.md },
  dayHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: ink.text, paddingBottom: 3 },
  dayName: { fontFamily: face.title, fontSize: 16, color: ink.text },
  daySoon: { ...smallCaps, fontSize: 9.5, color: ink.olive },
  dayRow: { paddingVertical: gap.sm, borderBottomWidth: 1, borderBottomColor: ink.hairline },
  dayWho: { fontFamily: face.readStrong, fontSize: 17, color: ink.text, paddingRight: 70 },
  dayWhat: { fontFamily: face.read, fontSize: 15, color: ink.soft, paddingRight: 70 },
  dayMoney: { position: 'absolute', right: 0, top: gap.sm, fontFamily: face.title, fontSize: 15, color: ink.text },
});
