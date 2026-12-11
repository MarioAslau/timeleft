import { StyleSheet, Text, View } from 'react-native';

import type { EventStatus } from '../domain/types';
import { colors, radius, spacing, type } from '../theme/tokens';

const BADGE_HEIGHT = 24;

const BADGE: Record<'live' | 'past' | 'cancelled', { label: string; background: string; text: string; dot: string }> = {
  live: { label: 'Live', background: colors.live, text: colors.ink, dot: colors.ink },
  past: { label: 'Past', background: colors.surfaceMuted, text: colors.inkSubtle, dot: colors.pastDot },
  cancelled: { label: 'Cancelled', background: colors.cancelledBg, text: colors.cancelledText, dot: colors.cancelledDot },
};

type Props = {
  status: EventStatus;
};

export function StatusBadge({ status }: Props) {
  if (status === 'upcoming') return null;
  const badge = BADGE[status];
  return (
    <View style={[styles.badge, { backgroundColor: badge.background }]} testID="status-badge">
      <View style={[styles.dot, { backgroundColor: badge.dot }]} />
      <Text style={[styles.label, { color: badge.text }]}>{badge.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    minHeight: BADGE_HEIGHT,
    borderRadius: radius.chip,
    paddingHorizontal: spacing.two,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.one,
  },
  dot: {
    width: spacing.two,
    height: spacing.two,
    borderRadius: radius.chip,
  },
  label: {
    fontFamily: type.label.fontFamily,
    fontSize: type.label.fontSize,
    fontWeight: '600',
  },
});
