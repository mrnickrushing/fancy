import { useState } from 'react';
import { Alert, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { bakehouse, isGiftHold } from '../../kit/bakehouse';
import { useChange, useFare, useLookOnly, useTicket } from '../../kit/larder';
import { journeyOf, nextMove, type Move, type Reach, type Stage } from '../../kit/journey';
import { dollars, linesTotal, num, owing, readFigure } from '../../kit/reckon';
import { longDay, moment } from '../../kit/calendar';
import { pictureForLine } from '../../kit/pictures';
import { HOW, PAID_WORDS, type Amendment, type How, type PaidState, type Ticket } from '../../kit/shapes';
import { plainly } from '../../kit/wire';
import { face, gap, ink, smallCaps } from '../../kit/ink';
import { Paper } from '../../kit/ui/Paper';
import { Field } from '../../kit/ui/Field';
import { DayPicker } from '../../kit/ui/Sheet';
import { Heading, Leader, Mark, Quiet, Rule, Segments, Slip, Snap, Toggle } from '../../kit/ui/Bits';
import { Quill, Stamp } from '../../kit/ui/Stamp';

type Part = 'bread' | 'money' | 'letters' | 'details';
const PARTS: { key: Part; word: string }[] = [
  { key: 'bread', word: 'Bread' },
  { key: 'money', word: 'Money' },
  { key: 'letters', word: 'Letters' },
  { key: 'details', word: 'Details' },
];

const MOVE_WORDS: Record<Move, string> = {
  answer: 'Accept this order',
  collect: 'Take a payment',
  handOver: 'It has been handed over',
};

const LOOK_ONLY = 'The App Review account can look, but not change anything.';
const BOOK_AND_PEOPLE = ['book', 'regulars'] as const;

// One order, all the way through: where it stands, the one thing it wants
// next, and four parts below for the bread, the money, the letters and the
// particulars.
export default function TicketPage() {
  const router = useRouter();
  const { number } = useLocalSearchParams<{ number: string }>();
  const n = Number(number);
  const { ticket, looking } = useTicket(n);
  const fare = useFare().data?.items;
  const lookOnly = useLookOnly();

  const [part, setPart] = useState<Part>('bread');
  const [news, setNews] = useState<{ tone: 'good' | 'bad'; text: string } | null>(null);

  const answer = useChange((a: 'accept' | 'decline') => bakehouse.book.answer(n, a), ...BOOK_AND_PEOPLE);
  const mark = useChange((st: Ticket['status']) => bakehouse.book.mark(n, st), ...BOOK_AND_PEOPLE);

  if (looking) {
    return (
      <Paper back title="An order">
        <Quiet kind="wait" />
      </Paper>
    );
  }
  if (!ticket) {
    return (
      <Paper back title="An order">
        <Quiet kind="empty" title="That order is not in the book" line="It may have been deleted." />
      </Paper>
    );
  }

  // Runs a change and says how it went. A gift order's email is refused by
  // the server; she is asked whether to send it anyway rather than stopped.
  const act = async (run: () => Promise<unknown>, done: string, anyway?: () => Promise<unknown>) => {
    setNews(null);
    if (lookOnly) return setNews({ tone: 'bad', text: LOOK_ONLY });
    try {
      await run();
      setNews({ tone: 'good', text: done });
    } catch (err) {
      if (anyway && isGiftHold(err)) {
        Alert.alert('This order is a gift', `${plainly(err)}\n\nSend it anyway?`, [
          { text: 'Keep the surprise', style: 'cancel' },
          {
            text: 'Send it anyway',
            style: 'destructive',
            onPress: () => {
              anyway()
                .then(() => setNews({ tone: 'good', text: done }))
                .catch((e) => setNews({ tone: 'bad', text: plainly(e) }));
            },
          },
        ]);
        return;
      }
      setNews({ tone: 'bad', text: plainly(err) });
    }
  };

  const move = nextMove(ticket);
  const journey = journeyOf(ticket);
  const handOver = () => act(() => mark.mutateAsync('completed'), 'Marked as handed over.');
  const decline = () =>
    Alert.alert('Decline this order?', 'They are told by email, and it stays in the book.', [
      { text: 'Keep it', style: 'cancel' },
      { text: 'Decline', style: 'destructive', onPress: () => act(() => answer.mutateAsync('decline'), 'Declined.') },
    ]);

  const doMove = () => {
    if (move === 'answer') return act(() => answer.mutateAsync('accept'), 'Accepted. The confirmation is on its way.');
    if (move === 'collect') return setPart('money');
    if (move === 'handOver') return handOver();
  };

  return (
    <Paper
      back
      kicker={`No. ${ticket.id} · ${HOW[ticket.fulfillment].short}`}
      title={`${ticket.first_name} ${ticket.last_name}`}
    >
      <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
        {news ? <Slip tone={news.tone}>{news.text}</Slip> : null}

        <Track stages={journey.stages} />
        <Text style={s.where}>{journey.where}</Text>

        {ticket.is_gift ? (
          <View style={s.gift}>
            <Feather name="gift" size={20} color={ink.oliveDeep} />
            <View style={s.flex}>
              <Text style={s.giftTitle}>A gift</Text>
              <Text style={s.giftLine}>
                Nothing is emailed to {ticket.email || 'the address on it'}, which may be the person it is for. Speak to
                the buyer instead.
              </Text>
              <Quill
                label="It is no longer a surprise"
                onPress={() =>
                  act(() => bakehouse.book.amend(n, { isGift: false }), 'Emails go out as usual now.')
                }
              />
            </View>
          </View>
        ) : null}

        {move ? (
          <View style={s.move}>
            <Stamp
              label={MOVE_WORDS[move]}
              tone={move === 'answer' ? 'wine' : 'olive'}
              onPress={doMove}
              busy={answer.isPending || mark.isPending}
            />
            <View style={s.moveAlso}>
              {move === 'answer' ? <Quill label="Decline it" onPress={decline} /> : null}
              {move === 'collect' ? <Quill label="Handed over already" onPress={handOver} /> : null}
            </View>
          </View>
        ) : null}

        <Reach t={ticket} />

        <View style={s.parts}>
          <Segments options={PARTS} value={part} onChange={setPart} />
        </View>

        {part === 'bread' ? <BreadPart t={ticket} fare={fare} /> : null}
        {part === 'money' ? <MoneyPart t={ticket} act={act} /> : null}
        {part === 'letters' ? <LettersPart t={ticket} act={act} /> : null}
        {part === 'details' ? (
          <DetailsPart
            t={ticket}
            act={act}
            onDeleted={() => router.back()}
            lookOnly={lookOnly}
            setNews={setNews}
          />
        ) : null}
      </ScrollView>
    </Paper>
  );
}

type Act = (run: () => Promise<unknown>, done: string, anyway?: () => Promise<unknown>) => Promise<void>;

// Asked, Accepted, Paid, Handed over: four stations joined by a line.
const REACH_LOOK: Record<Reach, { fill: string; edge: string; word: string }> = {
  reached: { fill: ink.olive, edge: ink.olive, word: ink.text },
  half: { fill: ink.brassPale, edge: ink.brass, word: ink.brassText },
  ahead: { fill: ink.paper, edge: ink.rule, word: ink.faint },
  never: { fill: ink.wine, edge: ink.wine, word: ink.wine },
};

function Track({ stages }: { stages: Stage[] }) {
  return (
    <View style={s.track} accessibilityLabel={stages.map((st) => `${st.name}: ${st.reach}`).join(', ')}>
      <View style={s.trackLine} />
      {stages.map((st) => {
        const look = REACH_LOOK[st.reach];
        return (
          <View key={st.name} style={s.station}>
            <View style={[s.stop, { backgroundColor: look.fill, borderColor: look.edge }]}>
              {st.reach === 'reached' ? <Feather name="check" size={11} color={ink.onDark} /> : null}
              {st.reach === 'never' ? <Feather name="x" size={11} color={ink.onDark} /> : null}
            </View>
            <Text style={[s.stationWord, { color: look.word }]} numberOfLines={1}>
              {st.name}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

// Email, call or text the customer: what she does most after answering.
function Reach({ t }: { t: Ticket }) {
  if (!t.email && !t.phone) return null;
  return (
    <View style={s.reach}>
      {t.email ? <Quill label="Email" onPress={() => Linking.openURL(`mailto:${t.email}`)} /> : null}
      {t.phone ? <Quill label="Call" onPress={() => Linking.openURL(`tel:${t.phone}`)} /> : null}
      {t.phone ? <Quill label="Text" onPress={() => Linking.openURL(`sms:${t.phone}`)} /> : null}
    </View>
  );
}

function BreadPart({ t, fare }: { t: Ticket; fare: Parameters<typeof pictureForLine>[1] }) {
  const ship = num(t.shipping_fee);
  const lines = linesTotal(t);
  const worked = lines !== null && t.amount !== null && num(t.amount) === lines + ship;
  return (
    <View>
      {t.items.map((l) => (
        <View key={l.id} style={s.line}>
          <Snap uri={pictureForLine(l, fare)} size={52} />
          <View style={s.flex}>
            <Text style={s.lineName}>{l.name}</Text>
            <Text style={s.lineEach}>
              {l.quantity} at {l.unit_price === null ? 'a price on request' : dollars(l.unit_price)}
            </Text>
          </View>
          <Text style={s.linePrice}>{l.unit_price === null ? '—' : dollars(num(l.unit_price) * l.quantity)}</Text>
        </View>
      ))}
      <View style={s.sums}>
        {ship > 0 ? <Leader left="Shipping" right={dollars(ship)} /> : null}
        <Leader left="Total" right={dollars(t.amount)} strong />
      </View>
      {lines !== null && !worked ? (
        <Text style={s.aside}>
          At the bill of fare's prices{ship > 0 ? ', with shipping,' : ''} it comes to {dollars(lines + ship)}.
        </Text>
      ) : null}
      {t.notes ? (
        <>
          <Heading>Their note</Heading>
          <Text style={s.note}>“{t.notes}”</Text>
        </>
      ) : null}
    </View>
  );
}

const PAID_STATES: PaidState[] = ['unpaid', 'deposit_paid', 'paid', 'refunded'];

function MoneyPart({ t, act }: { t: Ticket; act: Act }) {
  const n = t.id;
  const left = owing(t);
  const ship = num(t.shipping_fee);
  const lines = linesTotal(t);
  const worked = lines !== null && t.amount !== null && num(t.amount) === lines + ship;

  const [total, setTotal] = useState('');
  const [took, setTook] = useState(left !== null && left > 0 ? left.toFixed(2) : '');
  const [note, setNote] = useState('');

  const setT = useChange((v: number | null) => bakehouse.book.total(n, v), 'book', 'regulars');
  const take = useChange((a: { amount: number; note?: string }) => bakehouse.book.takePayment(n, a.amount, a.note), 'book', 'regulars');
  const drop = useChange((id: number) => bakehouse.book.dropPayment(id), 'book', 'regulars');
  const paid = useChange((p: PaidState) => bakehouse.book.paid(n, p), 'book', 'regulars');

  const saveTotal = () => {
    const v = readFigure(total);
    if (Number.isNaN(v)) return act(() => Promise.reject(new Error('The total has to be a figure, nought or more.')), '');
    return act(() => setT.mutateAsync(v), v === null ? 'Back to the worked-out total.' : 'Total set.').then(() => setTotal(''));
  };

  const takeIt = () => {
    const v = readFigure(took);
    if (v === null || Number.isNaN(v) || v <= 0) return act(() => Promise.reject(new Error('Put in what you were paid.')), '');
    return act(
      () => take.mutateAsync({ amount: v, note: note.trim() || undefined }),
      `${dollars(v)} taken.`,
    ).then(() => {
      setTook('');
      setNote('');
    });
  };

  return (
    <View>
      <View style={s.sums}>
        <Leader left="Total" right={dollars(t.amount)} strong />
        {ship > 0 ? <Leader left="of which shipping" right={dollars(ship)} /> : null}
        <Leader left="Paid so far" right={dollars(t.paid_amount)} />
        {left !== null ? <Leader left="Still to come" right={dollars(left)} tint={left > 0 ? ink.wine : undefined} /> : null}
      </View>
      <View style={s.markRow}>
        <Mark state={t.payment_status} word={PAID_WORDS[t.payment_status]} />
      </View>

      <Heading>Take a payment</Heading>
      <Field label="How much" value={took} onChangeText={setTook} keyboardType="decimal-pad" placeholder="0.00" />
      <Field label="A note, if any" value={note} onChangeText={setNote} placeholder="Deposit, cash at the stall" />
      <Stamp label="Take it" tone="olive" slim onPress={takeIt} busy={take.isPending} />

      <Heading>Payments in</Heading>
      {t.payments.length ? (
        t.payments.map((p) => (
          <View key={p.id} style={s.payment}>
            <View style={s.flex}>
              <Text style={s.paymentAmount}>{dollars(p.amount)}</Text>
              <Text style={s.paymentWhen}>
                {moment(p.received_at)}
                {p.note ? ` · ${p.note}` : ''}
              </Text>
            </View>
            <Quill
              label="Take back"
              danger
              onPress={() =>
                Alert.alert('Take this payment back out?', 'The totals go back to what they were before it.', [
                  { text: 'Leave it', style: 'cancel' },
                  { text: 'Take it back', style: 'destructive', onPress: () => act(() => drop.mutateAsync(p.id), 'Payment taken back out.') },
                ])
              }
            />
          </View>
        ))
      ) : (
        <Text style={s.aside}>Nothing paid yet.</Text>
      )}

      <Heading>The total</Heading>
      <Field
        label="Set it by hand"
        value={total}
        onChangeText={setTotal}
        keyboardType="decimal-pad"
        placeholder={t.amount ?? 'Not set yet'}
        hint={
          worked
            ? `Worked out from the bill of fare${ship > 0 ? ' and shipping' : ''}. Change it only if you need to.`
            : t.amount === null
              ? 'Something on it is priced on request, so the total is yours to set.'
              : 'Save it empty to go back to the worked-out total.'
        }
      />
      <Stamp label="Save the total" tone="plain" slim onPress={saveTotal} busy={setT.isPending} />

      <Heading>When the payments do not tell it</Heading>
      <Text style={s.aside}>This follows the payments on its own. Set it here for the odd case, a refund mostly.</Text>
      <View style={s.choices}>
        {PAID_STATES.map((p) => (
          <Quill
            key={p}
            label={t.payment_status === p ? `${PAID_WORDS[p]} ✓` : PAID_WORDS[p]}
            off={t.payment_status === p}
            onPress={() => act(() => paid.mutateAsync(p), `Marked ${PAID_WORDS[p].toLowerCase()}.`)}
          />
        ))}
      </View>
    </View>
  );
}

function LettersPart({ t, act }: { t: Ticket; act: Act }) {
  const n = t.id;
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);

  const send = async () => {
    if (!subject.trim() || !body.trim()) {
      return act(() => Promise.reject(new Error('It needs a subject and a message.')), '');
    }
    setBusy(true);
    await act(() => bakehouse.book.letter(n, subject.trim(), body.trim()), 'Sent.');
    setBusy(false);
    setSubject('');
    setBody('');
  };

  if (!t.email) {
    return <Text style={s.aside}>There is no email address on this order, so nothing can be sent. Call or text instead.</Text>;
  }

  return (
    <View>
      <Text style={s.aside}>Everything goes to {t.email}.</Text>
      <View style={s.letterRow}>
        <Stamp
          label="Confirmation"
          tone="plain"
          slim
          style={s.flex}
          onPress={() =>
            act(() => bakehouse.book.confirm(n), 'The confirmation is sent.', () => bakehouse.book.confirm(n, true))
          }
        />
        <Stamp
          label="Receipt"
          tone="plain"
          slim
          style={s.flex}
          onPress={() => act(() => bakehouse.book.receipt(n), 'The receipt is sent.', () => bakehouse.book.receipt(n, true))}
        />
      </View>
      <Heading>Or write to them</Heading>
      <Field label="Subject" value={subject} onChangeText={setSubject} />
      <Field label="Message" value={body} onChangeText={setBody} multiline />
      <Stamp label="Send it" slim onPress={send} busy={busy} />
    </View>
  );
}

const HOWS: How[] = ['pickup', 'delivery', 'shipping'];

function DetailsPart({
  t, act, onDeleted, lookOnly, setNews,
}: {
  t: Ticket;
  act: Act;
  onDeleted: () => void;
  lookOnly: boolean;
  setNews: (n: { tone: 'good' | 'bad'; text: string } | null) => void;
}) {
  const n = t.id;
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Amendment>({});
  const amend = useChange((c: Amendment) => bakehouse.book.amend(n, c), 'book', 'regulars');
  const mark = useChange((st: Ticket['status']) => bakehouse.book.mark(n, st), 'book', 'regulars');
  const scrap = useChange(() => bakehouse.book.scrap(n), 'book', 'regulars');

  const edit = () => {
    setForm({
      firstName: t.first_name,
      lastName: t.last_name,
      email: t.email ?? '',
      phone: t.phone ?? '',
      fulfillment: t.fulfillment,
      neededDate: t.needed_date.slice(0, 10),
      address: t.address ?? '',
      notes: t.notes ?? '',
      isGift: t.is_gift,
    });
    setEditing(true);
  };
  const put = (change: Partial<Amendment>) => setForm((f) => ({ ...f, ...change }));

  if (editing) {
    return (
      <View>
        <Field label="First name" value={form.firstName} onChangeText={(v) => put({ firstName: v })} />
        <Field label="Last name" value={form.lastName} onChangeText={(v) => put({ lastName: v })} />
        <Field label="Email" value={form.email} onChangeText={(v) => put({ email: v })} autoCapitalize="none" keyboardType="email-address" />
        <Field label="Phone" value={form.phone} onChangeText={(v) => put({ phone: v })} keyboardType="phone-pad" />
        <DayPicker label="Wanted on" value={form.neededDate ?? null} onChange={(d) => put({ neededDate: d })} />
        <Text style={s.label}>How it reaches them</Text>
        <View style={s.choices}>
          {HOWS.map((h) => (
            <Quill key={h} label={form.fulfillment === h ? `${HOW[h].short} ✓` : HOW[h].short} onPress={() => put({ fulfillment: h })} />
          ))}
        </View>
        <Field label="Address" value={form.address} onChangeText={(v) => put({ address: v })} multiline />
        <Field label="Notes" value={form.notes} onChangeText={(v) => put({ notes: v })} multiline />
        {/* Customers tick this on the website; here it is for the order taken
            by phone or at the stall, when the buyer says so. */}
        <Toggle
          label="This is a gift"
          line="While it is on, nothing is emailed to the address on the order."
          value={form.isGift ?? false}
          onChange={(v) => put({ isGift: v })}
        />
        <View style={s.letterRow}>
          <Stamp label="Leave it" tone="plain" slim style={s.flex} onPress={() => setEditing(false)} />
          <Stamp
            label="Save"
            slim
            style={s.flex}
            busy={amend.isPending}
            onPress={async () => {
              await act(() => amend.mutateAsync(form), 'Saved.');
              setEditing(false);
            }}
          />
        </View>
      </View>
    );
  }

  return (
    <View>
      <View style={s.sums}>
        <Leader left="Wanted on" right={longDay(t.needed_date)} />
        <Leader left="How" right={HOW[t.fulfillment].short} />
        {t.email ? <Leader left="Email" right={t.email} /> : null}
        {t.phone ? <Leader left="Phone" right={t.phone} /> : null}
        <Leader left="Came in" right={moment(t.created_at)} />
        <Leader left="By way of" right={t.source === 'manual' ? 'Written in by you' : 'The website'} />
      </View>
      {t.address ? (
        <>
          <Heading>Address</Heading>
          <Text style={s.address}>{t.address}</Text>
        </>
      ) : null}
      <Text style={s.howLong}>{HOW[t.fulfillment].long}</Text>
      {lookOnly ? null : <Stamp label="Change the details" tone="plain" slim onPress={edit} style={s.spaced} />}

      <Rule space={gap.xl} />
      <View style={s.ends}>
        {t.status === 'accepted' ? (
          <Quill label="Mark it handed over" onPress={() => act(() => mark.mutateAsync('completed'), 'Marked as handed over.')} />
        ) : null}
        {t.status !== 'cancelled' && t.status !== 'completed' && t.status !== 'declined' ? (
          <Quill
            label="Cancel the order"
            onPress={() =>
              Alert.alert('Cancel this order?', 'It stays in the book, marked cancelled.', [
                { text: 'Keep it', style: 'cancel' },
                { text: 'Cancel it', style: 'destructive', onPress: () => act(() => mark.mutateAsync('cancelled'), 'Cancelled.') },
              ])
            }
          />
        ) : null}
        <Quill
          label="Delete it from the book"
          danger
          onPress={() =>
            Alert.alert('Delete this order for good?', 'The order and its payments go, and cannot be brought back.', [
              { text: 'Keep it', style: 'cancel' },
              {
                text: 'Delete',
                style: 'destructive',
                onPress: async () => {
                  if (lookOnly) return setNews({ tone: 'bad', text: LOOK_ONLY });
                  try {
                    await scrap.mutateAsync(undefined);
                    onDeleted();
                  } catch (err) {
                    setNews({ tone: 'bad', text: plainly(err) });
                  }
                },
              },
            ])
          }
        />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  body: { paddingHorizontal: gap.gutter, paddingTop: gap.md, paddingBottom: gap.xxl * 2 },
  where: { fontFamily: face.read, fontSize: 16.5, lineHeight: 22, color: ink.soft, marginTop: gap.md, fontStyle: 'italic' },

  track: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: gap.sm },
  trackLine: { position: 'absolute', top: gap.sm + 10, left: 30, right: 30, height: 1, backgroundColor: ink.rule },
  station: { alignItems: 'center', width: 76, gap: 6 },
  stop: { width: 21, height: 21, borderRadius: 11, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  stationWord: { ...smallCaps, fontSize: 9, letterSpacing: 1 },

  gift: {
    flexDirection: 'row',
    gap: gap.md,
    backgroundColor: ink.olivePale,
    borderLeftWidth: 3,
    borderLeftColor: ink.olive,
    padding: gap.md,
    marginTop: gap.lg,
  },
  giftTitle: { fontFamily: face.title, fontSize: 17, color: ink.oliveDeep },
  giftLine: { fontFamily: face.read, fontSize: 15.5, lineHeight: 21, color: ink.oliveDeep, marginBottom: gap.sm },

  move: { marginTop: gap.lg, gap: gap.md },
  moveAlso: { flexDirection: 'row', justifyContent: 'center', gap: gap.xl },
  reach: { flexDirection: 'row', justifyContent: 'center', gap: gap.xl, marginTop: gap.lg },
  parts: { marginTop: gap.xl, marginBottom: gap.md },

  line: { flexDirection: 'row', alignItems: 'center', gap: gap.md, paddingVertical: gap.sm, borderBottomWidth: 1, borderBottomColor: ink.hairline },
  lineName: { fontFamily: face.readStrong, fontSize: 17, color: ink.text },
  lineEach: { fontFamily: face.read, fontSize: 14.5, color: ink.soft },
  linePrice: { fontFamily: face.title, fontSize: 15.5, color: ink.text },
  sums: { marginTop: gap.sm },
  aside: { fontFamily: face.read, fontSize: 15.5, lineHeight: 21, color: ink.soft, fontStyle: 'italic', marginBottom: gap.sm },
  note: { fontFamily: face.read, fontSize: 18, lineHeight: 25, color: ink.text, fontStyle: 'italic' },
  markRow: { marginTop: gap.sm },

  payment: { flexDirection: 'row', alignItems: 'center', gap: gap.md, paddingVertical: gap.sm, borderBottomWidth: 1, borderBottomColor: ink.hairline },
  paymentAmount: { fontFamily: face.title, fontSize: 17, color: ink.text },
  paymentWhen: { fontFamily: face.read, fontSize: 14.5, color: ink.soft },
  choices: { flexDirection: 'row', flexWrap: 'wrap', columnGap: gap.xl, rowGap: gap.md, marginBottom: gap.lg },

  letterRow: { flexDirection: 'row', gap: gap.sm, marginTop: gap.sm },
  label: { ...smallCaps, color: ink.soft, marginBottom: gap.sm },
  address: { fontFamily: face.read, fontSize: 17, lineHeight: 23, color: ink.text },
  howLong: { fontFamily: face.read, fontSize: 15, color: ink.faint, marginTop: gap.md },
  spaced: { marginTop: gap.lg },
  ends: { gap: gap.lg, alignItems: 'flex-start' },
});
