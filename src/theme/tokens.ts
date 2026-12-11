export const colors = {
  bg: '#F7F3ED',
  surfaceMuted: '#EFE8DE',
  surface: '#FFFFFF',
  skeleton: '#E8DFD2',
  border: '#E6DED2',
  borderStrong: '#D8CFC2',
  ink: '#111111',
  inkMuted: '#666362',
  inkSubtle: '#4A4745',
  live: '#FFCA2C',
  upcomingDot: '#C8C65A',
  upcomingBg: '#ECEBC6',
  upcomingText: '#4F4E05',
  almostFullFill: '#F08A74',
  almostFullText: '#9C3B2B',
  cancelledBg: '#FDE3DE',
  cancelledText: '#8A2E1F',
  cancelledDot: '#FCA89B',
  pastFill: '#8A8682',
  pastDot: '#8A8682',
} as const;

export const spacing = {
  one: 4,
  two: 8,
  headerBlock: 12,
  screenList: 16,
  screenDetail: 20,
  cardGap: 10,
} as const;

export const radius = {
  card: 16,
  section: 16,
  tile: 14,
  input: 12,
  button: 14,
  chip: 22,
} as const;

const family = 'Inter';

export const type = {
  title: {
    fontFamily: family,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '700',
  },
  cardTitle: {
    fontFamily: family,
    fontSize: 16,
    fontWeight: '600',
  },
  body: {
    fontFamily: family,
    fontSize: 15,
  },
  bodySmall: {
    fontFamily: family,
    fontSize: 14,
  },
  caption: {
    fontFamily: family,
    fontSize: 13,
  },
  label: {
    fontFamily: family,
    fontSize: 12,
  },
  sectionLabel: {
    fontFamily: family,
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
} as const;
