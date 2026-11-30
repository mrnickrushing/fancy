import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useLookOnly } from '../larder';
import { face, gap, ink, smallCaps } from '../ink';

type Props = {
  children: ReactNode;
  // The page's name, written in the script face, and the line above it.
  title?: string;
  kicker?: string;
  // Something for the right of the masthead: a count, a button.
  aside?: ReactNode;
  back?: boolean;
  // The page draws its own top edge (the first page's photograph does).
  bare?: boolean;
};

// Every page sits on the same paper: a masthead with the page's name in
// Italianno over a double rule, the way the bill of fare is printed.
export function Paper({ children, title, kicker, aside, back = false, bare = false }: Props) {
  const top = useSafeAreaInsets().top;
  const router = useRouter();
  const lookOnly = useLookOnly();

  return (
    <View style={s.page}>
      {bare ? null : (
        <View style={[s.mast, { paddingTop: top + gap.sm }]}>
          <View style={s.mastRow}>
            {back ? (
              <Pressable
                onPress={() => router.back()}
                hitSlop={14}
                accessibilityRole="button"
                accessibilityLabel="Back"
                style={s.back}
              >
                <Feather name="arrow-left" size={22} color={ink.wine} />
              </Pressable>
            ) : null}
            <View style={s.mastWords}>
              {kicker ? <Text style={s.kicker}>{kicker}</Text> : null}
              {title ? (
                <Text style={s.title} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                  {title}
                </Text>
              ) : null}
            </View>
            {aside}
          </View>
          <View style={s.ruleThick} />
          <View style={s.ruleThin} />
        </View>
      )}
      {lookOnly ? (
        <View style={[s.review, bare && { paddingTop: top + gap.xs }]}>
          <Text style={s.reviewText}>App Review account · sample orders · nothing can be changed</Text>
        </View>
      ) : null}
      {children}
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: ink.paper },
  mast: { paddingHorizontal: gap.gutter, backgroundColor: ink.paper },
  mastRow: { flexDirection: 'row', alignItems: 'flex-end', gap: gap.md, paddingBottom: gap.xs },
  back: { paddingBottom: 10 },
  mastWords: { flex: 1 },
  kicker: { ...smallCaps, color: ink.brassText },
  title: { fontFamily: face.hand, fontSize: 46, lineHeight: 52, color: ink.wine, marginBottom: -6 },
  ruleThick: { height: 2, backgroundColor: ink.text, marginTop: gap.xs },
  ruleThin: { height: 1, backgroundColor: ink.text, marginTop: 2, marginBottom: gap.xs, opacity: 0.6 },
  review: { backgroundColor: ink.brassPale, paddingVertical: 6, paddingHorizontal: gap.gutter },
  reviewText: { ...smallCaps, fontSize: 9.5, color: ink.brassText, textAlign: 'center' },
});
