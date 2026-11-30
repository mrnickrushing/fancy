import { StyleSheet, View } from 'react-native';

// Darkens a photograph where words sit on it: a band across the top for the
// shop's name, a deeper one up from the foot for the headline, and the bake
// itself left clear between them. Built from thin strips, so no gradient
// library is needed.
function band(height: `${number}%`, from: number, to: number, strips: number, at: 'top' | 'bottom') {
  return (
    <View style={[s.band, { height }, at === 'top' ? s.top : s.bottom]}>
      {Array.from({ length: strips }, (_, i) => {
        const k = strips === 1 ? 0 : i / (strips - 1);
        const a = from + (to - from) * k;
        return <View key={i} style={[s.strip, { backgroundColor: `rgba(42,11,11,${a.toFixed(3)})` }]} />;
      })}
    </View>
  );
}

export function Veil() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {band('34%', 0.6, 0, 40, 'top')}
      {band('58%', 0, 0.86, 64, 'bottom')}
    </View>
  );
}

const s = StyleSheet.create({
  band: { position: 'absolute', left: 0, right: 0 },
  top: { top: 0 },
  bottom: { bottom: 0 },
  strip: { flex: 1 },
});
