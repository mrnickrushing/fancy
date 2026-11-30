import { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import { face, gap, ink } from '../kit/ink';
import { Paper } from '../kit/ui/Paper';
import { Heading, Leader, Slip } from '../kit/ui/Bits';
import { Stamp } from '../kit/ui/Stamp';

// Which version this is, and a way to fetch a newer one by hand.
export default function Fresh() {
  const [busy, setBusy] = useState(false);
  const [news, setNews] = useState<{ tone: 'good' | 'bad' | 'plain'; text: string } | null>(null);

  const look = async () => {
    setNews(null);
    setBusy(true);
    try {
      const found = await Updates.checkForUpdateAsync();
      if (!found.isAvailable) return setNews({ tone: 'good', text: 'This is the newest version.' });
      setNews({ tone: 'plain', text: 'Fetching it…' });
      await Updates.fetchUpdateAsync();
      await Updates.reloadAsync();
    } catch (err) {
      setNews({ tone: 'bad', text: err instanceof Error ? err.message : 'The check did not go through.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Paper back title="This app" kicker="Bread Lady">
      <ScrollView contentContainerStyle={s.body}>
        {news ? <Slip tone={news.tone}>{news.text}</Slip> : null}
        <Heading>Version</Heading>
        <Leader left="Version" right={Constants.expoConfig?.version ?? '—'} />
        <Leader left="Updates" right={Updates.isEnabled ? 'On' : 'Off'} />
        {Updates.isEnabled ? (
          <>
            <Leader left="Channel" right={Updates.channel ?? '—'} />
            <Leader left="Runtime" right={Updates.runtimeVersion ?? '—'} />
            <Leader left="Running" right={Updates.updateId ? Updates.updateId.slice(0, 8) : 'as installed'} />
          </>
        ) : null}
        {Updates.isEnabled ? (
          <Stamp label="Look for an update" onPress={look} busy={busy} style={s.spaced} />
        ) : (
          <Text style={s.line}>
            This copy does not take updates over the air, so it only changes when a new build is installed.
          </Text>
        )}
      </ScrollView>
    </Paper>
  );
}

const s = StyleSheet.create({
  body: { paddingHorizontal: gap.gutter, paddingBottom: gap.xxl },
  spaced: { marginTop: gap.xl },
  line: { fontFamily: face.read, fontSize: 16, lineHeight: 22, color: ink.soft, marginTop: gap.lg, fontStyle: 'italic' },
});
