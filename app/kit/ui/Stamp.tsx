import { ActivityIndicator, Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { face, gap, ink } from '../ink';

type Tone = 'wine' | 'olive' | 'plain' | 'grave';

type Props = {
  label: string;
  onPress: () => void;
  tone?: Tone;
  slim?: boolean;
  busy?: boolean;
  off?: boolean;
  style?: StyleProp<ViewStyle>;
};

const FILL: Record<Tone, { bg: string; edge: string; text: string; inner: string | null }> = {
  wine: { bg: ink.wine, edge: ink.wine, text: ink.onDark, inner: 'rgba(251,248,239,0.38)' },
  olive: { bg: ink.olive, edge: ink.olive, text: ink.onDark, inner: 'rgba(251,248,239,0.38)' },
  grave: { bg: ink.wineDark, edge: ink.wineDark, text: ink.onDark, inner: 'rgba(251,248,239,0.25)' },
  plain: { bg: 'transparent', edge: ink.text, text: ink.text, inner: null },
};

// A button pressed like a rubber stamp: square, spaced capitals, and a fine
// line set just inside the edge of the filled ones.
export function Stamp({ label, onPress, tone = 'wine', slim = false, busy = false, off = false, style }: Props) {
  const f = FILL[tone];
  const blocked = off || busy;
  return (
    <Pressable
      onPress={onPress}
      disabled={blocked}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: blocked, busy }}
      style={({ pressed }) => [
        s.stamp,
        slim && s.slim,
        { backgroundColor: f.bg, borderColor: f.edge },
        pressed && !blocked && s.pressed,
        blocked && s.blocked,
        style,
      ]}
    >
      {f.inner ? <View pointerEvents="none" style={[s.inner, { borderColor: f.inner }]} /> : null}
      {busy ? (
        <ActivityIndicator size="small" color={f.text} />
      ) : (
        <Text style={[s.label, slim && s.slimLabel, { color: f.text }]} numberOfLines={1} adjustsFontSizeToFit>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

// A quieter action: underlined words, for the things beside the main one.
export function Quill({ label, onPress, danger = false, off = false }: { label: string; onPress: () => void; danger?: boolean; off?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={off} hitSlop={10} accessibilityRole="button" style={off && s.blocked}>
      <Text style={[s.quill, danger && s.quillDanger]}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  stamp: {
    minHeight: 54,
    paddingHorizontal: gap.xl,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slim: { minHeight: 42, paddingHorizontal: gap.lg },
  inner: { position: 'absolute', top: 3, left: 3, right: 3, bottom: 3, borderWidth: 1 },
  pressed: { transform: [{ scale: 0.985 }], opacity: 0.92 },
  blocked: { opacity: 0.45 },
  label: { fontFamily: face.title, fontSize: 12.5, letterSpacing: 2.4, textTransform: 'uppercase', textAlign: 'center' },
  slimLabel: { fontSize: 11, letterSpacing: 1.8 },
  quill: {
    fontFamily: face.readMid,
    fontSize: 16,
    color: ink.wine,
    textDecorationLine: 'underline',
    textDecorationColor: ink.rule,
  },
  quillDanger: { color: ink.wineDeep },
});
