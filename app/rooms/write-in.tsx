import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { bakehouse } from '../kit/bakehouse';
import { useChange, useClosures, useFare, useHouse, useRegulars } from '../kit/larder';
import { basketTotal, dollars, num } from '../kit/reckon';
import { inWords, longDay, nextMarkets, shortDay, soonest, todayIso } from '../kit/calendar';
import { pictureOf } from '../kit/pictures';
import { COURSES, HOW, courseName, type Bake, type Course, type How, type Regular } from '../kit/shapes';
import { plainly } from '../kit/wire';
import { face, gap, ink, smallCaps } from '../kit/ink';
import { Paper } from '../kit/ui/Paper';
import { Field } from '../kit/ui/Field';
import { DayPicker, Sheet } from '../kit/ui/Sheet';
import { Heading, Quiet, Segments, Slip, Snap, Tally } from '../kit/ui/Bits';
import { Quill, Stamp } from '../kit/ui/Stamp';

type Page = 'basket' | 'particulars';
const HOWS: How[] = ['pickup', 'delivery', 'shipping'];

// An order taken in person or on the phone. First the bread, then who it is
// for and when; putting it in the book opens it, as if it had come from the
// website.
export default function WriteIn() {
  const router = useRouter();
  const bottom = useSafeAreaInsets().bottom;
  const fare = useFare();
  const house = useHouse().data?.settings;
  const closures = useClosures().data;
  const people = useRegulars().data;
  const writeIn = useChange(bakehouse.book.writeIn, 'book', 'regulars');

  const [page, setPage] = useState<Page>('basket');
  const [course, setCourse] = useState<Course | null>(null);
  const [basket, setBasket] = useState<Record<number, number>>({});
  const [looking, setLooking] = useState<Bake | null>(null);

  const [find, setFind] = useState('');
  const [known, setKnown] = useState<Regular | null>(null);
  const [newcomer, setNewcomer] = useState(false);
  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [how, setHow] = useState<How>('pickup');
  const [day, setDay] = useState<string | null>(null);
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [wrong, setWrong] = useState<string | null>(null);

  const today = todayIso();
  const bakes = fare.data?.items ?? [];
  const notice = Math.max(0, Math.round(num(house?.min_notice_days)));
  // She can write in anything on the bill of fare, even a bake that is
  // switched off for the website this week.
  const courses = COURSES.filter((c) => bakes.some((b) => b.course === c.key));
  const showing = course && courses.some((c) => c.key === course) ? course : courses[0]?.key;
  const shown = bakes.filter((b) => b.course === showing);

  const picked = Object.entries(basket).filter(([, q]) => q > 0).map(([id, quantity]) => ({ id: Number(id), quantity }));
  const count = picked.reduce((n, p) => n + p.quantity, 0);
  // Shipping is flat and only on shipped orders: the server's own rule, so
  // the figure here is the one the order will carry.
  const shipping = how === 'shipping' ? num(house?.shipping_fee) : 0;
  const total = basketTotal(basket, bakes) + shipping;

  const markets = useMemo(() => nextMarkets(today, notice, closures ?? []), [today, notice, closures]);
  const matches = useMemo(() => {
    const q = find.trim().toLowerCase();
    if (!q || known) return [];
    return (people ?? [])
      .filter((r) => `${r.first_name} ${r.last_name} ${r.email ?? ''} ${r.phone ?? ''}`.toLowerCase().includes(q))
      .slice(0, 5);
  }, [people, find, known]);

  const setCount = (id: number, n: number) => setBasket((b) => ({ ...b, [id]: Math.max(0, n) }));
  const choose = (r: Regular) => {
    setKnown(r);
    setFirst(r.first_name);
    setLast(r.last_name);
    setEmail(r.email ?? '');
    setPhone(r.phone ?? '');
    setFind('');
    setNewcomer(false);
  };
  const unchoose = () => {
    setKnown(null);
    setFirst('');
    setLast('');
    setEmail('');
    setPhone('');
  };

  const putInBook = async () => {
    setWrong(null);
    if (!picked.length) return setWrong('Add at least one bake.');
    if (!first.trim() || !last.trim()) return setWrong('A first and a last name, please.');
    if (!email.trim() && !phone.trim()) return setWrong('It needs an email address or a phone number.');
    if (!day) return setWrong('Which day do they want it?');
    if (how !== 'pickup' && !address.trim()) return setWrong('Delivery and shipping need an address.');
    try {
      const made = await writeIn.mutateAsync({
        firstName: first.trim(),
        lastName: last.trim(),
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
        fulfillment: how,
        neededDate: day,
        address: address.trim() || undefined,
        notes: notes.trim() || undefined,
        items: picked,
      });
      // The App Review account gets no order back, so it goes to the book.
      if (made?.id) router.replace(`/ticket/${made.id}`);
      else router.replace({ pathname: '/book', params: { added: '1' } });
    } catch (err) {
      setWrong(plainly(err));
    }
  };

  return (
    <Paper
      back
      kicker={`Taken by hand · ${page === 'basket' ? 'first the bread' : 'then the particulars'}`}
      title={page === 'basket' ? 'The bread' : 'Who and when'}
    >
      {page === 'basket' ? (
        <>
          <View style={s.courses}>
            <Segments
              scroll
              options={courses.map((c) => ({ key: c.key, word: c.chip }))}
              value={showing ?? 'savory'}
              onChange={setCourse}
            />
          </View>
          <ScrollView contentContainerStyle={s.list}>
            {fare.isLoading ? <Quiet kind="wait" line="Reading the bill of fare…" /> : null}
            {fare.error ? <Quiet kind="trouble" line={plainly(fare.error)} onRetry={fare.refetch} /> : null}
            {shown.map((b) => (
              <View key={b.id} style={s.bake}>
                <Pressable
                  onPress={() => setLooking(b)}
                  accessibilityRole="button"
                  accessibilityLabel={`${b.name}: see what is in it`}
                  style={s.bakeOpen}
                >
                  <Snap uri={pictureOf(b.image)} size={66} />
                  <View style={s.flex}>
                    <Text style={s.bakeName}>{b.name}</Text>
                    {b.available ? (
                      b.description ? <Text style={s.bakeWords} numberOfLines={2}>{b.description}</Text> : null
                    ) : (
                      <Text style={s.bakeOff}>Off the website this week; you can still take it.</Text>
                    )}
                    <Text style={s.bakePrice}>{b.price === null ? 'Price on request' : dollars(b.price)}</Text>
                  </View>
                </Pressable>
                <Tally value={basket[b.id] ?? 0} onChange={(n) => setCount(b.id, n)} />
              </View>
            ))}
          </ScrollView>
        </>
      ) : (
        <ScrollView contentContainerStyle={s.form} keyboardShouldPersistTaps="handled">
          {wrong ? <Slip tone="bad">{wrong}</Slip> : null}

          <Heading>Who</Heading>
          {known ? (
            <Pressable onPress={unchoose} accessibilityRole="button" accessibilityLabel="Choose someone else" style={s.known}>
              <View style={s.flex}>
                <Text style={s.knownName}>
                  {known.first_name} {known.last_name}
                </Text>
                <Text style={s.knownLine}>
                  {known.order_count} order{known.order_count === 1 ? '' : 's'} before, the last {shortDay(known.last_order_at)}
                </Text>
              </View>
              <Text style={s.knownChange}>Someone else</Text>
            </Pressable>
          ) : (
            <>
              <Field placeholder="Someone she has baked for before?" value={find} onChangeText={setFind} autoCapitalize="words" wrap={s.tight} />
              {matches.map((r) => (
                <Pressable key={r.customer_key} onPress={() => choose(r)} accessibilityRole="button" style={s.match}>
                  <Text style={s.matchName}>
                    {r.first_name} {r.last_name}
                  </Text>
                  <Text style={s.matchLine}>{r.email ?? r.phone ?? ''}</Text>
                </Pressable>
              ))}
              {newcomer ? null : (
                <View style={s.newcomer}>
                  <Quill label="Someone new" onPress={() => setNewcomer(true)} />
                </View>
              )}
            </>
          )}
          {known || newcomer ? (
            <View style={s.spaced}>
              <Field label="First name" value={first} onChangeText={setFirst} />
              <Field label="Last name" value={last} onChangeText={setLast} />
              <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
              <Field
                label="Phone"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                hint={email.trim() ? 'They are sent the thank-you straight away.' : 'With no email nothing is sent; a phone number is enough for the book.'}
              />
            </View>
          ) : null}

          <Heading>How</Heading>
          <Segments options={HOWS.map((h) => ({ key: h, word: HOW[h].short }))} value={how} onChange={setHow} />
          {how === 'pickup' ? (
            <View style={s.market}>
              <Feather name="map-pin" size={18} color={ink.olive} />
              <View style={s.flex}>
                <Text style={s.marketName}>Brookings-Harbor Farmers Market</Text>
                <Text style={s.marketLine}>{house?.pickup_note?.trim() || 'Wednesdays and Saturdays, early.'}</Text>
              </View>
            </View>
          ) : (
            <Field label="Address" value={address} onChangeText={setAddress} multiline wrap={s.spaced} />
          )}
          {shipping > 0 ? <Text style={s.aside}>Shipping puts a flat {dollars(shipping)} on the total.</Text> : null}

          <Heading>When</Heading>
          <View style={s.days}>
            {markets.map((d) => {
              const on = day === d;
              return (
                <Pressable key={d} onPress={() => setDay(d)} accessibilityRole="button" accessibilityState={{ selected: on }} style={[s.dayChip, on && s.dayChipOn]}>
                  <Text style={[s.dayChipSmall, on && s.dayChipOnWord]}>Market day</Text>
                  <Text style={[s.dayChipWord, on && s.dayChipOnWord]}>{longDay(d).replace(/, \d{4}$/, '')}</Text>
                </Pressable>
              );
            })}
          </View>
          <DayPicker
            label="Or another day"
            value={day && !markets.includes(day) ? day : null}
            onChange={setDay}
            from={soonest(today, notice)}
            empty="Choose from the calendar"
          />
          {notice > 0 ? (
            <Text style={s.aside}>
              You ask for {inWords(notice)} day{notice === 1 ? '' : 's'}' notice; here you can promise any day you choose.
            </Text>
          ) : null}

          <Heading>Notes</Heading>
          <Field value={notes} onChangeText={setNotes} multiline placeholder="Anything they asked for" />
        </ScrollView>
      )}

      <View style={[s.dock, { paddingBottom: Math.max(bottom, gap.lg) }]}>
        <View style={s.dockLine}>
          <Text style={s.dockCount} numberOfLines={1}>
            {count ? `${count} in the basket` : 'The basket is empty'}
            {page === 'particulars' && first.trim() ? ` · for ${first.trim()}` : ''}
          </Text>
          <Text style={s.dockTotal}>{dollars(total)}</Text>
        </View>
        {page === 'basket' ? (
          <Stamp label="Who and when" onPress={() => setPage('particulars')} off={!count} />
        ) : (
          <View style={s.dockRow}>
            <Stamp label="The bread" tone="plain" onPress={() => setPage('basket')} style={s.dockBack} />
            <Stamp label="Put it in the book" onPress={putInBook} busy={writeIn.isPending} style={s.flex} />
          </View>
        )}
      </View>

      <LookCloser
        bake={looking}
        count={looking ? basket[looking.id] ?? 0 : 0}
        notice={notice}
        today={today}
        onCount={(n) => looking && setCount(looking.id, n)}
        onClose={() => setLooking(null)}
      />
    </Paper>
  );
}

// One bake, large: its photograph, what is in it, and how many.
function LookCloser({
  bake, count, notice, today, onCount, onClose,
}: {
  bake: Bake | null;
  count: number;
  notice: number;
  today: string;
  onCount: (n: number) => void;
  onClose: () => void;
}) {
  const photo = bake ? pictureOf(bake.image) : null;
  const each = bake?.price == null ? null : num(bake.price);
  return (
    <Sheet
      open={!!bake}
      onClose={onClose}
      kicker={bake ? courseName(bake.course) : undefined}
      title={bake?.name}
      top={photo ? <Image source={{ uri: photo }} style={s.photo} resizeMode="cover" accessible={false} /> : undefined}
    >
      {bake ? (
        <>
          {bake.description ? <Text style={s.lookWords}>{bake.description}</Text> : null}
          {!bake.available ? <Text style={s.bakeOff}>Off the website this week.</Text> : null}
          <View style={s.lookRow}>
            <View>
              <Text style={s.lookLabel}>Each</Text>
              <Text style={s.lookPrice}>{each === null ? 'On request' : dollars(each)}</Text>
            </View>
            <Tally value={count} onChange={onCount} big />
          </View>
          {notice > 0 ? (
            <Text style={s.aside}>
              With {inWords(notice)} day{notice === 1 ? '' : 's'}' notice, the soonest you can promise it is{' '}
              {longDay(soonest(today, notice))}.
            </Text>
          ) : null}
          <Stamp
            label={count ? `${count} in the basket${each === null ? '' : ` · ${dollars(each * count)}`}` : 'Put one in the basket'}
            onPress={() => {
              if (!count) onCount(1);
              onClose();
            }}
            style={s.spaced}
          />
        </>
      ) : null}
    </Sheet>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  tight: { marginBottom: gap.sm },
  spaced: { marginTop: gap.md },
  courses: { paddingHorizontal: gap.gutter },
  list: { paddingHorizontal: gap.gutter, paddingBottom: gap.xl },
  bake: { flexDirection: 'row', alignItems: 'center', gap: gap.md, paddingVertical: gap.md, borderBottomWidth: 1, borderBottomColor: ink.hairline },
  bakeOpen: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: gap.md },
  bakeName: { fontFamily: face.title, fontSize: 17, color: ink.text },
  bakeWords: { fontFamily: face.read, fontSize: 14.5, lineHeight: 19, color: ink.soft },
  bakeOff: { fontFamily: face.read, fontSize: 14.5, lineHeight: 19, color: ink.wine, fontStyle: 'italic' },
  bakePrice: { fontFamily: face.title, fontSize: 15, color: ink.brassText, marginTop: 2 },

  form: { paddingHorizontal: gap.gutter, paddingBottom: gap.xl },
  known: { flexDirection: 'row', alignItems: 'center', gap: gap.md, borderLeftWidth: 3, borderLeftColor: ink.olive, backgroundColor: ink.olivePale, padding: gap.md },
  knownName: { fontFamily: face.title, fontSize: 17, color: ink.oliveDeep },
  knownLine: { fontFamily: face.read, fontSize: 14.5, color: ink.olive },
  knownChange: { fontFamily: face.readMid, fontSize: 15, color: ink.oliveDeep, textDecorationLine: 'underline' },
  match: { paddingVertical: gap.sm, borderBottomWidth: 1, borderBottomColor: ink.hairline },
  matchName: { fontFamily: face.readStrong, fontSize: 17, color: ink.text },
  matchLine: { fontFamily: face.read, fontSize: 14.5, color: ink.soft },
  newcomer: { marginTop: gap.md, alignItems: 'flex-start' },

  market: { flexDirection: 'row', gap: gap.md, paddingVertical: gap.md },
  marketName: { fontFamily: face.readStrong, fontSize: 16.5, color: ink.text },
  marketLine: { fontFamily: face.read, fontSize: 15, lineHeight: 20, color: ink.soft },
  aside: { fontFamily: face.read, fontSize: 15, lineHeight: 20, color: ink.soft, fontStyle: 'italic', marginBottom: gap.sm },

  days: { flexDirection: 'row', gap: gap.sm, marginBottom: gap.lg },
  dayChip: { flex: 1, borderWidth: 1, borderColor: ink.rule, paddingVertical: gap.sm, paddingHorizontal: gap.sm, backgroundColor: ink.sheet },
  dayChipOn: { borderColor: ink.wine, backgroundColor: ink.wine },
  dayChipSmall: { ...smallCaps, fontSize: 8.5, color: ink.olive },
  dayChipWord: { fontFamily: face.title, fontSize: 15.5, color: ink.text },
  dayChipOnWord: { color: ink.onDark },

  dock: { backgroundColor: ink.sheet, borderTopWidth: 2, borderTopColor: ink.text, paddingTop: gap.md, paddingHorizontal: gap.gutter },
  dockLine: { flexDirection: 'row', alignItems: 'baseline', gap: gap.md, marginBottom: gap.sm },
  dockCount: { flex: 1, fontFamily: face.read, fontSize: 16, color: ink.soft },
  dockTotal: { fontFamily: face.titleBold, fontSize: 21, color: ink.text },
  dockRow: { flexDirection: 'row', gap: gap.sm },
  dockBack: { paddingHorizontal: gap.lg },

  photo: { width: '100%', height: 240 },
  lookWords: { fontFamily: face.read, fontSize: 18, lineHeight: 25, color: ink.soft, marginBottom: gap.md },
  lookRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderBottomWidth: 1, borderColor: ink.hairline, paddingVertical: gap.md, marginBottom: gap.md },
  lookLabel: { ...smallCaps, color: ink.soft },
  lookPrice: { fontFamily: face.titleBold, fontSize: 24, color: ink.text },
});
