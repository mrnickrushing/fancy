import { ReactNode } from 'react';
import { ActivityIndicator, Image, Pressable, StyleProp, StyleSheet, Switch, Text, View, ViewStyle } from 'react-native';
import { face, gap, ink, MARKS, smallCaps } from '../ink';

// A state, as a coloured dot and a word: "● Waiting".
export function Mark({ state, word }: { state: string; word?: string }) {
  const m = MARKS[state] ?? { dot: ink.faint, word: state };
  return (
    <View style={s.mark} accessibilityLabel={word ?? m.word}>
      <View style={[s.dot, { backgroundColor: m.dot }]} />
      <Text style={[s.markWord, { color: m.dot === ink.faint ? ink.soft : m.dot }]}>{word ?? m.word}</Text>
    </View>
  );
}

// "Total . . . . . . . $40.00" — a menu line, the name joined to its figure by
// a row of dots.
export function Leader({ left, right, strong = false, tint }: { left: string; right: string; strong?: boolean; tint?: string }) {
  return (
    <View style={s.leader}>
      <Text style={[s.leaderLeft, strong && s.leaderStrong]}>{left}</Text>
      <Text style={s.dots} numberOfLines={1} ellipsizeMode="clip" accessible={false}>
        {' . '.repeat(60)}
      </Text>
      <Text style={[s.leaderRight, strong && s.leaderStrong, tint ? { color: tint } : null]}>{right}</Text>
    </View>
  );
}

// A section heading inside a page: spaced capitals with a short brass rule.
export function Heading({ children, aside }: { children: string; aside?: ReactNode }) {
  return (
    <View style={s.heading}>
      <View style={s.headingTick} />
      <Text style={s.headingText}>{children}</Text>
      <View style={s.flex} />
      {aside}
    </View>
  );
}

type SlipTone = 'good' | 'bad' | 'plain';
const SLIP: Record<SlipTone, string> = { good: ink.olive, bad: ink.wine, plain: ink.brass };

// A line of news after something was done, or why it could not be.
export function Slip({ tone = 'plain', children }: { tone?: SlipTone; children: string }) {
  return (
    <View style={[s.slip, { borderLeftColor: SLIP[tone] }]} accessibilityLiveRegion="polite">
      <Text style={[s.slipText, tone === 'bad' && { color: ink.wineDeep }]}>{children}</Text>
    </View>
  );
}

// One of a few choices, set out as words in a row; the chosen one underlined.
export function Segments<K extends string>({
  options, value, onChange, scroll = false,
}: {
  options: { key: K; word: string; count?: number }[];
  value: K;
  onChange: (k: K) => void;
  scroll?: boolean;
}) {
  return (
    <View style={[s.segments, scroll && s.segmentsWrap]}>
      {options.map((o) => {
        const on = o.key === value;
        return (
          <Pressable
            key={o.key}
            onPress={() => onChange(o.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={[s.segment, !scroll && s.flex, on && s.segmentOn]}
          >
            <Text style={[s.segmentWord, on && s.segmentWordOn]} numberOfLines={1}>
              {o.word}
              {o.count !== undefined ? <Text style={s.segmentCount}>{`  ${o.count}`}</Text> : null}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// How many of a bake. Nothing yet: a single round plus. Some: minus, the
// count, plus, in one capsule.
export function Tally({ value, onChange, most = 60, big = false }: { value: number; onChange: (n: number) => void; most?: number; big?: boolean }) {
  const size = big ? 44 : 36;
  if (value === 0) {
    return (
      <Pressable
        onPress={() => onChange(1)}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Add one"
        style={[s.addOne, { width: size, height: size, borderRadius: size / 2 }]}
      >
        <Text style={[s.tallySign, s.addSign]}>+</Text>
      </Pressable>
    );
  }
  return (
    <View style={[s.capsule, { height: size, borderRadius: size / 2 }]}>
      <Pressable onPress={() => onChange(value - 1)} hitSlop={8} accessibilityRole="button" accessibilityLabel="One fewer" style={[s.tallyEnd, { width: size }]}>
        <Text style={s.tallySign}>−</Text>
      </Pressable>
      <Text style={[s.tallyCount, big && { fontSize: 20 }]} accessibilityLabel={`${value}`}>{value}</Text>
      <Pressable onPress={() => onChange(Math.min(most, value + 1))} hitSlop={8} accessibilityRole="button" accessibilityLabel="One more" style={[s.tallyEnd, { width: size }]}>
        <Text style={s.tallySign}>+</Text>
      </Pressable>
    </View>
  );
}

// A bake's photograph, square. With none, the square stays, in plain paper,
// so a row without a photograph lines up with the rest.
export function Snap({ uri, size, style }: { uri: string | null; size: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[s.snap, { width: size, height: size }, style]}>
      {uri ? <Image source={{ uri }} style={s.fill} resizeMode="cover" accessible={false} /> : null}
    </View>
  );
}

// Waiting on the server, nothing to show, or something went wrong.
export function Quiet({
  kind, title, line, onRetry,
}: { kind: 'wait' | 'empty' | 'trouble'; title?: string; line?: string; onRetry?: () => void }) {
  return (
    <View style={s.quiet}>
      {kind === 'wait' ? <ActivityIndicator color={ink.wine} /> : <Text style={s.quietFleuron}>❧</Text>}
      {title || kind !== 'wait' ? (
        <Text style={s.quietTitle}>{title ?? (kind === 'trouble' ? 'The book would not open' : 'Nothing here')}</Text>
      ) : null}
      {line ? <Text style={s.quietLine}>{line}</Text> : null}
      {onRetry ? (
        <Pressable onPress={onRetry} hitSlop={10} accessibilityRole="button">
          <Text style={s.quietRetry}>Try again</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

// A yes-or-no setting, with a line saying what it does.
export function Toggle({ label, line, value, onChange }: { label: string; line?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={s.toggle}>
      <View style={s.flex}>
        <Text style={s.toggleLabel}>{label}</Text>
        {line ? <Text style={s.toggleLine}>{line}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ true: ink.olive, false: ink.deepShade }}
        thumbColor={ink.sheet}
        accessibilityLabel={label}
      />
    </View>
  );
}

export function Rule({ space = gap.lg }: { space?: number }) {
  return <View style={[s.rule, { marginVertical: space }]} />;
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  fill: { width: '100%', height: '100%' },

  mark: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  markWord: { ...smallCaps, fontSize: 9.5, letterSpacing: 1.4 },

  leader: { flexDirection: 'row', alignItems: 'baseline', paddingVertical: 5 },
  leaderLeft: { fontFamily: face.read, fontSize: 17, color: ink.soft },
  leaderRight: { fontFamily: face.title, fontSize: 15.5, color: ink.text },
  leaderStrong: { color: ink.text, fontFamily: face.titleBold, fontSize: 17 },
  dots: { flex: 1, color: ink.rule, fontSize: 13, marginHorizontal: 4 },

  heading: { flexDirection: 'row', alignItems: 'center', gap: gap.sm, marginTop: gap.xl, marginBottom: gap.sm },
  headingTick: { width: 14, height: 2, backgroundColor: ink.brass },
  headingText: { ...smallCaps, color: ink.olive, fontSize: 11 },

  slip: { borderLeftWidth: 3, backgroundColor: ink.sheet, paddingVertical: gap.sm, paddingHorizontal: gap.md, marginBottom: gap.md },
  slipText: { fontFamily: face.read, fontSize: 16, lineHeight: 21, color: ink.text },

  segments: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: ink.hairline },
  segmentsWrap: { flexWrap: 'wrap', columnGap: gap.lg },
  segment: { paddingVertical: 10, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent', marginBottom: -1 },
  segmentOn: { borderBottomColor: ink.wine },
  segmentWord: { ...smallCaps, fontSize: 10.5, color: ink.faint },
  segmentWordOn: { color: ink.wine },
  segmentCount: { fontFamily: face.read, letterSpacing: 0, fontSize: 12, textTransform: 'none' },

  addOne: { backgroundColor: ink.wine, alignItems: 'center', justifyContent: 'center' },
  addSign: { color: ink.onDark },
  capsule: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: ink.wine, backgroundColor: ink.sheet },
  tallyEnd: { height: '100%', alignItems: 'center', justifyContent: 'center' },
  tallySign: { fontFamily: face.title, fontSize: 20, lineHeight: 24, color: ink.wine },
  tallyCount: { minWidth: 20, textAlign: 'center', fontFamily: face.titleBold, fontSize: 17, color: ink.text },

  snap: { backgroundColor: ink.shade, borderWidth: 1, borderColor: ink.hairline, overflow: 'hidden' },

  quiet: { alignItems: 'center', paddingVertical: gap.xxl + gap.md, paddingHorizontal: gap.xl, gap: gap.sm },
  quietFleuron: { fontFamily: face.read, fontSize: 28, color: ink.brass },
  quietTitle: { fontFamily: face.title, fontSize: 19, color: ink.text, textAlign: 'center' },
  quietLine: { fontFamily: face.read, fontSize: 16, lineHeight: 22, color: ink.soft, textAlign: 'center' },
  quietRetry: { fontFamily: face.readMid, fontSize: 16, color: ink.wine, textDecorationLine: 'underline', marginTop: gap.sm },

  toggle: { flexDirection: 'row', alignItems: 'center', gap: gap.lg, paddingVertical: gap.sm, marginBottom: gap.md },
  toggleLabel: { fontFamily: face.readStrong, fontSize: 17, color: ink.text },
  toggleLine: { fontFamily: face.read, fontSize: 14.5, lineHeight: 19, color: ink.soft, marginTop: 1 },

  rule: { height: 1, backgroundColor: ink.hairline },
});
