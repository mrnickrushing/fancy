import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { clearNote, enter, useDoor } from '../kit/keyring';
import { plainly } from '../kit/wire';
import { face, gap, ink, smallCaps } from '../kit/ink';
import { Crest } from '../kit/ui/Crest';
import { Field } from '../kit/ui/Field';
import { Slip } from '../kit/ui/Bits';
import { Stamp } from '../kit/ui/Stamp';

// The way in. The same name and password as the admin page on the website.
export default function Door() {
  const { note } = useDoor();
  const [user, setUser] = useState('');
  const [word, setWord] = useState('');
  const [wrong, setWrong] = useState<string | null>(null);
  const [trying, setTrying] = useState(false);

  const knock = async () => {
    if (!user.trim() || !word) return setWrong('Your name and your password, please.');
    setWrong(null);
    clearNote();
    setTrying(true);
    try {
      await enter(user.trim(), word);
    } catch (err) {
      setWrong(plainly(err, 'That name and password did not open the book.'));
    } finally {
      setTrying(false);
    }
  };

  return (
    <KeyboardAvoidingView style={s.page} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
        <Crest size={104} />

        <View style={s.form}>
          <Text style={s.kicker}>The order book</Text>
          <View style={s.rule} />
          {note ? <Slip>{note}</Slip> : null}
          {wrong ? <Slip tone="bad">{wrong}</Slip> : null}
          <Field
            label="Name"
            value={user}
            onChangeText={setUser}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username"
            textContentType="username"
            returnKeyType="next"
          />
          <Field
            label="Password"
            value={word}
            onChangeText={setWord}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={knock}
          />
          <Stamp label="Open the book" onPress={knock} busy={trying} />
        </View>

        <Text style={s.small}>The same name and password as the admin page on the website.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: ink.paper },
  body: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: gap.gutter + gap.md, paddingVertical: gap.xxl },
  form: { marginTop: gap.xxl },
  kicker: { ...smallCaps, color: ink.olive, textAlign: 'center' },
  rule: { height: 1, backgroundColor: ink.rule, marginTop: gap.sm, marginBottom: gap.xl },
  small: { fontFamily: face.read, fontSize: 15, lineHeight: 20, color: ink.faint, textAlign: 'center', marginTop: gap.xl },
});
