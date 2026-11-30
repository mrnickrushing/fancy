// The look of the bakery's own website, carried onto the phone: the same
// paper, the same wine-red, the same three typefaces (design/_build.py and
// public/style.css hold the originals). The layout is the phone's own: a
// printed bill of fare, with ruled lines rather than boxes.

export const ink = {
  paper: '#F4EFE2',
  sheet: '#FBF8EF',
  shade: '#EAE1CB',
  deepShade: '#DED2B4',
  rule: '#CBBB97',
  hairline: '#DED2B4',

  text: '#33190F',
  soft: '#6E4432',
  // For the small print a phone needs: times, hints, counts.
  faint: '#A08770',
  onDark: '#FBF8EF',

  wine: '#8E1B1B',
  wineDeep: '#4A0E0E',
  wineDark: '#2A0B0B',
  blush: '#F0DAD6',

  olive: '#4E6023',
  oliveDeep: '#33401A',
  olivePale: '#E4E7D0',

  // Brass is for ornament only: on paper it is too pale to read. brassText
  // is the same colour, dark enough for words.
  brass: '#B8862F',
  brassPale: '#EFE0BE',
  brassText: '#8A6420',

  white: '#FFFFFF',
  dim: 'rgba(42,11,11,0.5)',
} as const;

// What colour the little mark beside a state is, and what it says.
export const MARKS: Record<string, { dot: string; word: string }> = {
  pending: { dot: ink.brass, word: 'Waiting' },
  accepted: { dot: ink.olive, word: 'Accepted' },
  completed: { dot: ink.oliveDeep, word: 'Handed over' },
  declined: { dot: ink.wine, word: 'Declined' },
  cancelled: { dot: ink.faint, word: 'Cancelled' },
  approved: { dot: ink.olive, word: 'On the site' },
  rejected: { dot: ink.faint, word: 'Hidden' },
  unpaid: { dot: ink.faint, word: 'Unpaid' },
  deposit_paid: { dot: ink.brass, word: 'Deposit in' },
  paid: { dot: ink.olive, word: 'Paid' },
  refunded: { dot: ink.wine, word: 'Refunded' },
};

// Bodoni Moda announces, EB Garamond is read, Italianno signs.
export const face = {
  title: 'BodoniModa_600SemiBold',
  titleBold: 'BodoniModa_700Bold',
  titleLight: 'BodoniModa_400Regular',
  read: 'EBGaramond_400Regular',
  readMid: 'EBGaramond_500Medium',
  readStrong: 'EBGaramond_600SemiBold',
  hand: 'Italianno_400Regular',
} as const;

// The small spaced capitals the website sets its labels in.
export const smallCaps = {
  fontFamily: face.title,
  fontSize: 10.5,
  letterSpacing: 1.7,
  textTransform: 'uppercase',
} as const;

// Distances, in points. `gutter` is the page's side margin.
export const gap = { hair: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 36, gutter: 22 } as const;
