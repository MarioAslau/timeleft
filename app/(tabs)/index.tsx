import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, type } from '@/src/theme/tokens';

const SAO_PAULO_SPIKE = new Date('2027-03-28T00:30:00Z');

function formatSaoPauloSpike(): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'America/Sao_Paulo',
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).format(SAO_PAULO_SPIKE);
  } catch (error) {
    return error instanceof Error ? error.message : 'Intl timeZone failed';
  }
}

export default function EventsScreen() {
  return (
    <View testID="events-screen" style={styles.screen}>
      <Text style={styles.title}>Events</Text>
      <Text style={styles.spike}>{formatSaoPauloSpike()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
    padding: spacing.screenList,
    justifyContent: 'center',
  },
  title: {
    color: colors.ink,
    fontSize: type.title.fontSize,
    lineHeight: type.title.lineHeight,
    fontWeight: type.title.fontWeight,
  },
  spike: {
    marginTop: spacing.headerBlock,
    color: colors.inkMuted,
    fontSize: type.body.fontSize,
  },
});
