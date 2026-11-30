import { useState } from 'react';
import { StyleProp, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import { face, gap, ink, smallCaps } from '../ink';

type Props = TextInputProps & {
  label?: string;
  hint?: string;
  wrap?: StyleProp<ViewStyle>;
};

// Written on a line, like a form filled in by hand. The line darkens to wine
// while she is writing on it.
export function Field({ label, hint, wrap, style, onFocus, onBlur, multiline, ...rest }: Props) {
  const [on, setOn] = useState(false);
  return (
    <View style={[s.wrap, wrap]}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={ink.faint}
        multiline={multiline}
        onFocus={(e) => {
          setOn(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setOn(false);
          onBlur?.(e);
        }}
        style={[s.input, multiline && s.many, on && s.on, style]}
        {...rest}
      />
      {hint ? <Text style={s.hint}>{hint}</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { marginBottom: gap.lg },
  label: { ...smallCaps, color: ink.soft, marginBottom: 2 },
  input: {
    minHeight: 44,
    paddingVertical: gap.sm,
    paddingHorizontal: 0,
    borderBottomWidth: 1,
    borderBottomColor: ink.rule,
    fontFamily: face.read,
    fontSize: 19,
    color: ink.text,
  },
  many: {
    minHeight: 96,
    textAlignVertical: 'top',
    paddingHorizontal: gap.sm,
    marginTop: gap.xs,
    backgroundColor: ink.sheet,
    borderWidth: 1,
    borderColor: ink.hairline,
  },
  on: { borderBottomColor: ink.wine, borderBottomWidth: 2 },
  hint: { fontFamily: face.read, fontSize: 14, lineHeight: 19, color: ink.faint, marginTop: gap.xs },
});
