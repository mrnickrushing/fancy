import { Component, ReactNode } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { face, gap, ink } from '../ink';
import { Stamp } from './Stamp';

const EMBLEM = require('../../assets/logo.webp');

// The bakery's emblem, with the name set beneath it the way the shop sign
// has it: "Oh! You Fancy" in Italianno over FOCACCIA in spaced capitals.
export function Crest({ size = 96, light = false, named = true }: { size?: number; light?: boolean; named?: boolean }) {
  return (
    <View style={s.crest}>
      <Image source={EMBLEM} style={{ width: size, height: size }} resizeMode="contain" accessibilityLabel="Oh! You Fancy Focaccia" />
      {named ? (
        <>
          <Text style={[s.hand, { fontSize: size * 0.56, lineHeight: size * 0.62 }, light && { color: ink.onDark }]}>
            Oh! You Fancy
          </Text>
          <Text style={[s.caps, { fontSize: Math.max(11, size * 0.15) }, light && { color: ink.brassPale }]}>Focaccia</Text>
        </>
      ) : null}
    </View>
  );
}

// The emblem and the shop's name on one line, small, for over a photograph.
export function CrestLine({ light = false }: { light?: boolean }) {
  return (
    <View style={s.line}>
      <Image source={EMBLEM} style={s.lineEmblem} resizeMode="contain" accessible={false} />
      <Text style={[s.lineHand, light && { color: ink.onDark }]}>Oh! You Fancy</Text>
    </View>
  );
}

// Something in a page failed to draw. Rather than a white screen at the
// market, say so and offer to draw it again.
export class Mishap extends Component<{ children: ReactNode }, { failed: Error | null }> {
  state = { failed: null as Error | null };

  static getDerivedStateFromError(failed: Error) {
    return { failed };
  }

  componentDidCatch(err: Error) {
    console.error('A page could not be drawn:', err);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <View style={s.mishap}>
        <Text style={s.mishapHand}>Oh dear</Text>
        <Text style={s.mishapLine}>Something on this page went wrong. Nothing in the order book has changed.</Text>
        <Text style={s.mishapSmall}>{this.state.failed.message}</Text>
        <Stamp label="Draw it again" onPress={() => this.setState({ failed: null })} style={s.mishapStamp} />
      </View>
    );
  }
}

const s = StyleSheet.create({
  crest: { alignItems: 'center' },
  hand: { fontFamily: face.hand, color: ink.wine, marginTop: gap.sm },
  caps: { fontFamily: face.titleBold, letterSpacing: 7, textTransform: 'uppercase', color: ink.text },
  line: { flexDirection: 'row', alignItems: 'center', gap: gap.sm },
  lineEmblem: { width: 30, height: 30 },
  lineHand: { fontFamily: face.hand, fontSize: 30, lineHeight: 34, color: ink.wine },
  mishap: { flex: 1, backgroundColor: ink.paper, justifyContent: 'center', padding: gap.xxl, gap: gap.md },
  mishapHand: { fontFamily: face.hand, fontSize: 56, color: ink.wine, textAlign: 'center' },
  mishapLine: { fontFamily: face.read, fontSize: 18, lineHeight: 25, color: ink.text, textAlign: 'center' },
  mishapSmall: { fontFamily: face.read, fontSize: 14, color: ink.faint, textAlign: 'center' },
  mishapStamp: { marginTop: gap.lg },
});
