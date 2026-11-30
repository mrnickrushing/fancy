import { useMemo, useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { bakehouse } from '../../kit/bakehouse';
import { useChange, useLookOnly, usePraise } from '../../kit/larder';
import { starsOf } from '../../kit/reckon';
import { moment } from '../../kit/calendar';
import type { Praise, PraiseState } from '../../kit/shapes';
import { plainly } from '../../kit/wire';
import { face, gap, ink } from '../../kit/ink';
import { Paper } from '../../kit/ui/Paper';
import { Mark, Quiet, Segments, Slip } from '../../kit/ui/Bits';
import { Quill } from '../../kit/ui/Stamp';

type Shelf = PraiseState | 'all';

// What customers have written. None of it reaches the website until she
// says yes, so the waiting ones come first.
export default function PraisePage() {
  const praise = usePraise();
  const lookOnly = useLookOnly();
  const [shelf, setShelf] = useState<Shelf>('pending');
  const [news, setNews] = useState<{ tone: 'good' | 'bad'; text: string } | null>(null);

  const approve = useChange((id: number) => bakehouse.praise.approve(id), 'praise');
  const hide = useChange((id: number) => bakehouse.praise.hide(id), 'praise');
  const scrap = useChange((id: number) => bakehouse.praise.scrap(id), 'praise');

  const all = praise.data ?? [];
  const rows = useMemo(() => all.filter((p) => shelf === 'all' || p.status === shelf), [all, shelf]);
  const count = (k: Shelf) => (k === 'all' ? all.length : all.filter((p) => p.status === k).length);

  const say = (run: () => Promise<unknown>, done: string) => {
    setNews(null);
    run()
      .then(() => setNews({ tone: 'good', text: done }))
      .catch((err) => setNews({ tone: 'bad', text: plainly(err) }));
  };

  const forget = (p: Praise) =>
    Alert.alert(`Delete ${p.name}'s review?`, 'It is gone for good, from here and from the website.', [
      { text: 'Keep it', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => say(() => scrap.mutateAsync(p.id), 'Deleted.') },
    ]);

  return (
    <Paper back title="Reviews" kicker="What people are saying">
      <FlatList
        data={rows}
        keyExtractor={(p) => String(p.id)}
        contentContainerStyle={s.list}
        refreshControl={<RefreshControl refreshing={praise.isRefetching} onRefresh={praise.refetch} tintColor={ink.wine} />}
        ListHeaderComponent={
          <View>
            {news ? <Slip tone={news.tone}>{news.text}</Slip> : null}
            <Segments
              options={[
                { key: 'pending' as Shelf, word: 'Waiting', count: count('pending') },
                { key: 'approved' as Shelf, word: 'On the site', count: count('approved') },
                { key: 'rejected' as Shelf, word: 'Hidden', count: count('rejected') },
                { key: 'all' as Shelf, word: 'All' },
              ]}
              value={shelf}
              onChange={setShelf}
            />
          </View>
        }
        ListEmptyComponent={
          praise.isLoading ? (
            <Quiet kind="wait" />
          ) : praise.error ? (
            <Quiet kind="trouble" line={plainly(praise.error)} onRetry={praise.refetch} />
          ) : (
            <Quiet
              kind="empty"
              title={shelf === 'pending' ? 'Nothing waiting' : 'None here'}
              line={shelf === 'pending' ? 'Every review has had your answer.' : undefined}
            />
          )
        }
        renderItem={({ item }) => (
          <View style={s.review}>
            <Text style={s.quote} accessible={false}>“</Text>
            <Text style={s.words}>{item.review}</Text>
            <Text style={s.by}>
              — {item.name}, <Text style={s.stars}>{starsOf(item.rating)}</Text>
            </Text>
            <View style={s.foot}>
              <Mark state={item.status} />
              <Text style={s.when}>{moment(item.created_at)}</Text>
            </View>
            {lookOnly ? null : (
              <View style={s.acts}>
                {item.status !== 'approved' ? (
                  <Quill label="Put it on the site" onPress={() => say(() => approve.mutateAsync(item.id), 'It is on the website now.')} />
                ) : null}
                {item.status !== 'rejected' ? (
                  <Quill label="Hide it" onPress={() => say(() => hide.mutateAsync(item.id), 'Hidden from the website.')} />
                ) : null}
                <Quill label="Delete" danger onPress={() => forget(item)} />
              </View>
            )}
          </View>
        )}
      />
    </Paper>
  );
}

const s = StyleSheet.create({
  list: { paddingHorizontal: gap.gutter, paddingBottom: gap.xxl },
  review: { paddingVertical: gap.xl, borderBottomWidth: 1, borderBottomColor: ink.hairline },
  quote: { fontFamily: face.titleBold, fontSize: 54, lineHeight: 54, color: ink.brass, marginBottom: -24 },
  words: { fontFamily: face.read, fontSize: 18.5, lineHeight: 26, color: ink.text, fontStyle: 'italic', paddingLeft: gap.xl },
  by: { fontFamily: face.readStrong, fontSize: 16, color: ink.soft, paddingLeft: gap.xl, marginTop: gap.sm },
  stars: { color: ink.brass, letterSpacing: 1.5 },
  foot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingLeft: gap.xl, marginTop: gap.md },
  when: { fontFamily: face.read, fontSize: 13.5, color: ink.faint },
  acts: { flexDirection: 'row', flexWrap: 'wrap', columnGap: gap.xl, rowGap: gap.sm, paddingLeft: gap.xl, marginTop: gap.md },
});
