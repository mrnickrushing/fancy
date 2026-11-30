import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { bakehouse } from '../../kit/bakehouse';
import { useChange, useHouse, useLookOnly } from '../../kit/larder';
import { changeWord, leave, useDoor } from '../../kit/keyring';
import type { HouseReply } from '../../kit/shapes';
import { HOME, plainly } from '../../kit/wire';
import { face, gap, ink } from '../../kit/ink';
import { Paper } from '../../kit/ui/Paper';
import { Field } from '../../kit/ui/Field';
import { Heading, Leader, Quiet, Slip, Toggle } from '../../kit/ui/Bits';
import { Quill, Stamp } from '../../kit/ui/Stamp';

type News = { tone: 'good' | 'bad'; text: string } | null;

// How the bakery takes orders, the mail it sends, and her password.
export default function House() {
  const house = useHouse();
  const { user } = useDoor();

  return (
    <Paper back title="Settings" kicker="The bakery">
      <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
        {house.isLoading ? (
          <Quiet kind="wait" line="Reading your settings…" />
        ) : house.error || !house.data ? (
          <Quiet kind="trouble" line={plainly(house.error)} onRetry={house.refetch} />
        ) : (
          <>
            <Post reply={house.data} />
            {/* Keyed on the reply, so fresh settings from the server refill the
                fields without an effect copying them in. */}
            <Taking key={JSON.stringify(house.data.settings)} reply={house.data} />
          </>
        )}
        <Password />
        <Heading>This phone</Heading>
        <Leader left="Signed in as" right={user ?? '—'} />
        <Leader left="Talking to" right={HOME.replace(/^https?:\/\//, '')} />
        <View style={s.leave}>
          <Quill
            label="Sign out of this phone"
            danger
            onPress={() =>
              Alert.alert('Sign out?', 'You will need the password again on this phone.', [
                { text: 'Stay signed in', style: 'cancel' },
                { text: 'Sign out', style: 'destructive', onPress: () => leave() },
              ])
            }
          />
        </View>
      </ScrollView>
    </Paper>
  );
}

function Post({ reply }: { reply: HouseReply }) {
  const resend = useChange(() => bakehouse.house.resend(), 'house');
  const box = reply.emailOutbox;
  const failed = (box.failed ?? 0) + (box.dead ?? 0);
  const queued = (box.pending ?? 0) + (box.sending ?? 0);
  const plural = (n: number) => `${n} email${n === 1 ? '' : 's'}`;
  return (
    <>
      <Heading>Email</Heading>
      <Text style={s.line}>
        {!reply.emailConfigured
          ? 'Email is not switched on: orders are still saved, but nothing is sent. The mail service key is missing on the server.'
          : failed
            ? `${plural(failed)} could not be sent.`
            : queued
              ? `${plural(queued)} waiting to go out.`
              : 'Everything has gone out.'}
      </Text>
      {failed ? <Stamp label="Send them again" tone="plain" slim onPress={() => resend.mutate(undefined)} busy={resend.isPending} style={s.spaced} /> : null}
    </>
  );
}

function Taking({ reply }: { reply: HouseReply }) {
  const lookOnly = useLookOnly();
  const st = reply.settings;
  const [notice, setNotice] = useState(st.min_notice_days);
  const [deposit, setDeposit] = useState(st.deposit_percent);
  const [ship, setShip] = useState(st.shipping_fee);
  const [paying, setPaying] = useState(st.payment_instructions);
  const [venmo, setVenmo] = useState(st.venmo_handle || '');
  const [applePay, setApplePay] = useState(st.apple_pay_accepted === '1');
  const [pickup, setPickup] = useState(st.pickup_note);
  const [news, setNews] = useState<News>(null);
  const write = useChange((c: Partial<HouseReply['settings']>) => bakehouse.house.write(c), 'house');

  const save = async () => {
    setNews(null);
    if (lookOnly) return setNews({ tone: 'bad', text: 'The App Review account can look, but not change anything.' });
    try {
      await write.mutateAsync({
        min_notice_days: notice.trim(),
        deposit_percent: deposit.trim(),
        shipping_fee: ship.trim(),
        payment_instructions: paying.trim(),
        venmo_handle: venmo.trim(),
        apple_pay_accepted: applePay ? '1' : '',
        pickup_note: pickup.trim(),
      });
      setNews({ tone: 'good', text: 'Saved. The website has it too.' });
    } catch (err) {
      setNews({ tone: 'bad', text: plainly(err) });
    }
  };

  return (
    <>
      <Heading>Taking orders</Heading>
      {news ? <Slip tone={news.tone}>{news.text}</Slip> : null}
      <Field label="Days of notice" value={notice} onChangeText={setNotice} keyboardType="number-pad" hint="How far ahead someone must order." />
      <Field label="Deposit, as a percent" value={deposit} onChangeText={setDeposit} keyboardType="number-pad" hint="0 if you take no deposit." />
      <Field
        label="Shipping, flat"
        value={ship}
        onChangeText={setShip}
        keyboardType="decimal-pad"
        hint="Added to each shipped order. Orders already in keep the fee they were given."
      />
      <Field label="What you tell people about paying" value={paying} onChangeText={setPaying} multiline />
      <Field
        label="Venmo"
        value={venmo}
        onChangeText={setVenmo}
        autoCapitalize="none"
        placeholder="@handle"
        hint="Printed at the foot of customer emails. Empty leaves it out."
      />
      <Toggle label="Apple Pay" line="The emails say you take Apple Pay as well." value={applePay} onChange={setApplePay} />
      <Field label="Where and when to collect" value={pickup} onChangeText={setPickup} multiline />
      <Stamp label="Save" onPress={save} busy={write.isPending} />
    </>
  );
}

function Password() {
  const lookOnly = useLookOnly();
  const [now, setNow] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [busy, setBusy] = useState(false);
  const [news, setNews] = useState<News>(null);

  const change = async () => {
    setNews(null);
    if (lookOnly) return setNews({ tone: 'bad', text: 'The App Review account can look, but not change anything.' });
    if (next.length < 8) return setNews({ tone: 'bad', text: 'The new one needs eight characters or more.' });
    if (next !== again) return setNews({ tone: 'bad', text: 'The two new ones are not the same.' });
    setBusy(true);
    try {
      await changeWord(now, next);
      setNow('');
      setNext('');
      setAgain('');
      setNews({ tone: 'good', text: 'Changed, on this phone and on the website.' });
    } catch (err) {
      setNews({ tone: 'bad', text: plainly(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Heading>Your password</Heading>
      {news ? <Slip tone={news.tone}>{news.text}</Slip> : null}
      <Field label="The one you use now" value={now} onChangeText={setNow} secureTextEntry autoCapitalize="none" textContentType="password" />
      <Field label="A new one" value={next} onChangeText={setNext} secureTextEntry autoCapitalize="none" textContentType="newPassword" />
      <Field label="The new one again" value={again} onChangeText={setAgain} secureTextEntry autoCapitalize="none" textContentType="newPassword" />
      <Stamp label="Change it" tone="plain" onPress={change} busy={busy} />
    </>
  );
}

const s = StyleSheet.create({
  body: { paddingHorizontal: gap.gutter, paddingTop: gap.xs, paddingBottom: gap.xxl * 2 },
  line: { fontFamily: face.read, fontSize: 17, lineHeight: 23, color: ink.text },
  spaced: { marginTop: gap.md },
  leave: { marginTop: gap.xl, alignItems: 'flex-start' },
});
