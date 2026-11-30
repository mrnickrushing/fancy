import { useMemo, useState } from 'react';
import { Alert, Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { bakehouse } from '../../kit/bakehouse';
import { useChange, useFare, useLookOnly } from '../../kit/larder';
import { dollars, readFigure } from '../../kit/reckon';
import { pictureOf } from '../../kit/pictures';
import { COURSES, courseName, type Bake, type BakeDraft, type Course } from '../../kit/shapes';
import { plainly } from '../../kit/wire';
import { face, gap, ink, smallCaps } from '../../kit/ink';
import { Paper } from '../../kit/ui/Paper';
import { Field } from '../../kit/ui/Field';
import { Sheet } from '../../kit/ui/Sheet';
import { Quiet, Slip, Toggle } from '../../kit/ui/Bits';
import { Quill, Stamp } from '../../kit/ui/Stamp';

type Draft = { name: string; description: string; price: string; course: Course; available: boolean };
const BLANK: Draft = { name: '', description: '', price: '', course: 'savory', available: true };

// The bill of fare, set out the way the website prints it: each course under
// its name, each bake a line with its price at the end of a row of dots.
// Tapping a bake opens it on a sheet to change.
export default function Fare() {
  const fare = useFare();
  const lookOnly = useLookOnly();
  const [open, setOpen] = useState<Bake | 'new' | null>(null);
  const [news, setNews] = useState<{ tone: 'good' | 'bad'; text: string } | null>(null);
  const flip = useChange((b: Bake) => bakehouse.fare.amend(b.id, { available: !b.available }), 'fare');

  const courses = useMemo(() => {
    const all = fare.data?.items ?? [];
    return COURSES.map((c) => ({ ...c, bakes: all.filter((b) => b.course === c.key) })).filter((c) => c.bakes.length);
  }, [fare.data]);
  const count = fare.data?.items.length ?? 0;
  const off = fare.data?.items.filter((b) => !b.available).length ?? 0;

  return (
    <Paper
      back
      title="Bill of fare"
      kicker={count ? `${count} bakes · ${off ? `${off} off the website` : 'all on the website'}` : 'What you are selling'}
      aside={
        lookOnly ? null : (
          <Pressable onPress={() => setOpen('new')} hitSlop={12} accessibilityRole="button" accessibilityLabel="Add a bake" style={s.add}>
            <Feather name="plus" size={24} color={ink.wine} />
          </Pressable>
        )
      }
    >
      <ScrollView
        contentContainerStyle={s.body}
        refreshControl={<RefreshControl refreshing={fare.isRefetching} onRefresh={fare.refetch} tintColor={ink.wine} />}
      >
        {news ? <Slip tone={news.tone}>{news.text}</Slip> : null}
        <Text style={s.lead}>Switching a bake off takes it off the website's order form and keeps it here.</Text>

        {fare.isLoading ? (
          <Quiet kind="wait" line="Reading the bill of fare…" />
        ) : fare.error ? (
          <Quiet kind="trouble" line={plainly(fare.error)} onRetry={fare.refetch} />
        ) : courses.length ? (
          courses.map((c) => (
            <View key={c.key} style={s.course}>
              <Text style={s.courseName}>{c.name}</Text>
              <View style={s.courseRule} />
              {c.bakes.map((b) => (
                <Pressable
                  key={b.id}
                  onPress={() => (lookOnly ? null : setOpen(b))}
                  onLongPress={() => (lookOnly ? null : flip.mutate(b))}
                  accessibilityRole="button"
                  accessibilityHint="Opens it to change. Press and hold to switch it on or off."
                  style={({ pressed }) => [s.bake, pressed && s.pressed, !b.available && s.bakeOff]}
                >
                  <View style={s.bakeTop}>
                    <Text style={s.bakeName}>{b.name}</Text>
                    <Text style={s.dots} numberOfLines={1} ellipsizeMode="clip" accessible={false}>
                      {' . '.repeat(60)}
                    </Text>
                    <Text style={s.bakePrice}>{b.price === null ? 'on request' : dollars(b.price)}</Text>
                  </View>
                  {b.description ? <Text style={s.bakeWords} numberOfLines={2}>{b.description}</Text> : null}
                  {!b.available ? <Text style={s.offWord}>Off the website</Text> : null}
                </Pressable>
              ))}
            </View>
          ))
        ) : (
          <Quiet kind="empty" title="The bill of fare is empty" line="Add the first bake and it appears on the website." />
        )}
      </ScrollView>

      <BakeSheet
        bake={open}
        onClose={() => setOpen(null)}
        onDone={(text) => {
          setOpen(null);
          setNews({ tone: 'good', text });
        }}
      />
    </Paper>
  );
}

function draftOf(b: Bake | 'new' | null): Draft {
  if (!b || b === 'new') return BLANK;
  return { name: b.name, description: b.description ?? '', price: b.price ?? '', course: b.course, available: b.available };
}

function BakeSheet({ bake, onClose, onDone }: { bake: Bake | 'new' | null; onClose: () => void; onDone: (text: string) => void }) {
  const fresh = bake === 'new';
  const [draft, setDraft] = useState<Draft>(BLANK);
  const [seen, setSeen] = useState<Bake | 'new' | null>(null);
  const [wrong, setWrong] = useState<string | null>(null);
  // A new bake to edit resets the sheet, without an effect.
  if (bake !== seen) {
    setSeen(bake);
    setDraft(draftOf(bake));
    setWrong(null);
  }

  const add = useChange((d: BakeDraft) => bakehouse.fare.add(d), 'fare');
  const amend = useChange((a: { id: number; d: Partial<BakeDraft> }) => bakehouse.fare.amend(a.id, a.d), 'fare');
  const scrap = useChange((id: number) => bakehouse.fare.scrap(id), 'fare');
  const put = (c: Partial<Draft>) => setDraft((d) => ({ ...d, ...c }));

  const save = async () => {
    // An empty price is allowed: it is a bake priced on request.
    const price = readFigure(draft.price);
    if (!draft.name.trim()) return setWrong('It needs a name.');
    if (Number.isNaN(price)) return setWrong('That price is not a figure.');
    const d: BakeDraft = {
      course: draft.course,
      name: draft.name.trim(),
      description: draft.description.trim() || (fresh ? undefined : ''),
      price,
      available: draft.available,
    };
    try {
      if (fresh) await add.mutateAsync(d);
      else if (bake) await amend.mutateAsync({ id: bake.id, d });
      onDone(fresh ? `${d.name} is on the bill of fare.` : 'Saved.');
    } catch (err) {
      setWrong(plainly(err));
    }
  };

  const remove = () => {
    if (!bake || bake === 'new') return;
    Alert.alert(`Take ${bake.name} off for good?`, 'Orders already taken keep their own copy of its name and price.', [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Take it off',
        style: 'destructive',
        onPress: () =>
          scrap
            .mutateAsync(bake.id)
            .then(() => onDone(`${bake.name} is gone from the bill of fare.`))
            .catch((err) => setWrong(plainly(err))),
      },
    ]);
  };

  const photo = bake && bake !== 'new' ? pictureOf(bake.image) : null;

  return (
    <Sheet
      open={bake !== null}
      onClose={onClose}
      kicker={fresh ? 'A new bake' : courseName(draft.course)}
      title={fresh ? 'Add a bake' : draft.name || 'A bake'}
      top={photo ? <Image source={{ uri: photo }} style={s.photo} resizeMode="cover" accessible={false} /> : undefined}
    >
      {wrong ? <Slip tone="bad">{wrong}</Slip> : null}
      <Field label="Name" value={draft.name} onChangeText={(v) => put({ name: v })} />
      <Field label="What is in it" value={draft.description} onChangeText={(v) => put({ description: v })} multiline />
      <Field
        label="Price"
        value={draft.price}
        onChangeText={(v) => put({ price: v })}
        keyboardType="decimal-pad"
        hint="Leave it empty for a bake priced on request."
      />
      <Text style={s.label}>Course</Text>
      <View style={s.choices}>
        {COURSES.map((c) => (
          <Quill key={c.key} label={draft.course === c.key ? `${c.chip} ✓` : c.chip} onPress={() => put({ course: c.key })} />
        ))}
      </View>
      <Toggle
        label="On the website"
        line="Off keeps it here but takes it off the order form."
        value={draft.available}
        onChange={(v) => put({ available: v })}
      />
      <Stamp label={fresh ? 'Add it' : 'Save'} onPress={save} busy={add.isPending || amend.isPending} />
      {fresh ? null : (
        <View style={s.remove}>
          <Quill label="Take it off the bill of fare" danger onPress={remove} />
        </View>
      )}
    </Sheet>
  );
}

const s = StyleSheet.create({
  add: { paddingBottom: 12 },
  body: { paddingHorizontal: gap.gutter, paddingTop: gap.md, paddingBottom: gap.xxl },
  lead: { fontFamily: face.read, fontSize: 15.5, lineHeight: 21, color: ink.soft, fontStyle: 'italic' },
  pressed: { backgroundColor: ink.shade },
  course: { marginTop: gap.xl },
  courseName: { fontFamily: face.hand, fontSize: 38, lineHeight: 42, color: ink.wine, textAlign: 'center' },
  courseRule: { alignSelf: 'center', width: 60, height: 1, backgroundColor: ink.brass, marginBottom: gap.sm },
  bake: { paddingVertical: gap.md, borderBottomWidth: 1, borderBottomColor: ink.hairline },
  bakeOff: { opacity: 0.55 },
  bakeTop: { flexDirection: 'row', alignItems: 'baseline' },
  bakeName: { fontFamily: face.title, fontSize: 17, color: ink.text, flexShrink: 1 },
  dots: { flex: 1, minWidth: 16, color: ink.rule, fontSize: 13, marginHorizontal: 4 },
  bakePrice: { fontFamily: face.title, fontSize: 16, color: ink.brassText },
  bakeWords: { fontFamily: face.read, fontSize: 15, lineHeight: 20, color: ink.soft, marginTop: 2 },
  offWord: { ...smallCaps, fontSize: 9.5, color: ink.wine, marginTop: 4 },
  photo: { width: '100%', height: 200 },
  label: { ...smallCaps, color: ink.soft, marginBottom: gap.sm },
  choices: { flexDirection: 'row', flexWrap: 'wrap', columnGap: gap.xl, rowGap: gap.md, marginBottom: gap.lg },
  remove: { alignItems: 'center', marginTop: gap.xl },
});
