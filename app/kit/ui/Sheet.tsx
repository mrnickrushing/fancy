import { ReactNode, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dayOf, isoOf, longDay } from '../calendar';
import { face, gap, ink, smallCaps } from '../ink';
import { Stamp } from './Stamp';

// A sheet of paper slid up over the page: for editing one thing without
// leaving the place she was in.
export function Sheet({
  open, onClose, title, kicker, top, children,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  kicker?: string;
  // Drawn flush to the sheet's top edge, above the padded body: a photograph.
  top?: ReactNode;
  children: ReactNode;
}) {
  const bottom = useSafeAreaInsets().bottom;
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={s.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={s.dim} onPress={onClose} accessibilityLabel="Close" />
        <View style={s.sheet}>
          {top}
          <View style={s.grip} />
          <ScrollView contentContainerStyle={[s.body, { paddingBottom: bottom + gap.xl }]} keyboardShouldPersistTaps="handled">
            {title ? (
              <View style={s.head}>
                <View style={s.fill}>
                  {kicker ? <Text style={s.kicker}>{kicker}</Text> : null}
                  <Text style={s.title}>{title}</Text>
                </View>
                <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close">
                  <Feather name="x" size={22} color={ink.soft} />
                </Pressable>
              </View>
            ) : null}
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// A day, chosen from the phone's own calendar. On iOS the calendar opens in
// a sheet with a Done; Android shows its own dialog.
export function DayPicker({
  label, value, onChange, from, empty = 'Choose a day',
}: {
  label: string;
  value: string | null;
  onChange: (iso: string) => void;
  // The day the calendar opens on when nothing is chosen yet.
  from?: string;
  empty?: string;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Date>(dayOf(value ?? from ?? isoOf(new Date())));

  const show = () => {
    setDraft(dayOf(value ?? from ?? isoOf(new Date())));
    setOpen(true);
  };

  const onAndroid = (e: DateTimePickerEvent, d?: Date) => {
    setOpen(false);
    if (e.type === 'set' && d) onChange(isoOf(d));
  };

  return (
    <View style={s.pickWrap}>
      <Text style={s.pickLabel}>{label}</Text>
      <Pressable onPress={show} style={s.pick} accessibilityRole="button" accessibilityLabel={`${label}: ${value ? longDay(value) : empty}`}>
        <Text style={value ? s.pickValue : s.pickEmpty}>{value ? longDay(value) : empty}</Text>
        <Feather name="calendar" size={18} color={ink.soft} />
      </Pressable>

      {open && Platform.OS === 'android' ? (
        <DateTimePicker value={draft} mode="date" display="calendar" onChange={onAndroid} />
      ) : null}

      {Platform.OS !== 'android' ? (
        <Sheet open={open} onClose={() => setOpen(false)} title={label}>
          <DateTimePicker
            value={draft}
            mode="date"
            display="inline"
            themeVariant="light"
            accentColor={ink.wine}
            onChange={(_e, d) => d && setDraft(d)}
          />
          <Stamp
            label="Use this day"
            onPress={() => {
              onChange(isoOf(draft));
              setOpen(false);
            }}
            style={s.pickDone}
          />
        </Sheet>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  dim: { ...StyleSheet.absoluteFill, backgroundColor: ink.dim },
  sheet: {
    marginTop: 'auto',
    maxHeight: '90%',
    backgroundColor: ink.paper,
    borderTopWidth: 3,
    borderTopColor: ink.wine,
    overflow: 'hidden',
  },
  grip: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: ink.rule, marginTop: gap.sm },
  body: { paddingHorizontal: gap.gutter, paddingTop: gap.md },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: gap.md, marginBottom: gap.lg },
  kicker: { ...smallCaps, color: ink.olive },
  title: { fontFamily: face.title, fontSize: 26, lineHeight: 31, color: ink.text },

  pickWrap: { marginBottom: gap.lg },
  pickLabel: { ...smallCaps, color: ink.soft, marginBottom: 2 },
  pick: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: ink.rule,
  },
  pickValue: { fontFamily: face.read, fontSize: 19, color: ink.text },
  pickEmpty: { fontFamily: face.read, fontSize: 19, color: ink.faint },
  pickDone: { marginTop: gap.md },
});
